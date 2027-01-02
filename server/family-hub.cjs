#!/usr/bin/env node
/* PlayLearn V4.6 & V4.9 · 可选自托管家庭联机与多设备存档同步服务（纯 Node.js 22 内置库，零外部依赖）
 *
 * 安全设计：
 * - 仅在用户主动自托管运行时启动；现有 GitHub Pages 纯静态与离线模式完全不受影响。
 * - 默认仅监听 127.0.0.1（家庭局域网共享时需显式传入 --host 0.0.0.0）。
 * - 家庭口令采用随机盐 + scrypt 派生哈希存储，校验使用 timingSafeEqual；设备令牌采用 HMAC-SHA256 签名。
 * - 严格按 familyId 隔离，不同家庭之间完全不可互相读写。
 * - 强制拒绝并剔除任何 API Key、录音/音频数据，坚持最少数据原则。
 */
'use strict';

const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const Questions = require('../public/shared/questions.js');

const MAX_BODY_BYTES = 1024 * 1024; // 1MB
const FORBIDDEN_SECRET_KEYS = new Set([
  'apiKey', 'apikey', 'api_key', 'playlearn-ai-config-v1',
  'audioBlob', 'recording', 'recordings', 'voiceData', 'rawAudio'
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

function sanitizeSnapshot(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeSnapshot);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (FORBIDDEN_SECRET_KEYS.has(k)) continue;
    if (typeof v === 'string' && /^data:audio\//i.test(v)) continue;
    out[k] = sanitizeSnapshot(v);
  }
  return out;
}

function hashPasscode(passcode, saltHex) {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(passcode), salt, 32).toString('hex');
  return { salt, hash: derived };
}

function verifyPasscode(passcode, salt, expectedHash) {
  const derived = crypto.scryptSync(String(passcode), salt, 32);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function createFamilyHubServer(options) {
  const opts = options || {};
  const dataDir = opts.dataDir || null;
  const staticDir = opts.staticDir || null;
  const serverSecret = crypto.randomBytes(32);

  // familyId -> { familyId, familyCode, salt, hash, revision, updatedAt, updatedBy, snapshot }
  const families = new Map();
  // familyCode -> familyId
  const familyCodeIndex = new Map();
  // roomCode -> roomState
  const rooms = new Map();
  // roomCode -> Set<http.ServerResponse>
  const roomStreams = new Map();
  // scopeKey (familyId or room:CODE) -> shared family quests state
  const familyQuests = new Map();

  function getOrInitQuests(scopeKey) {
    if (!familyQuests.has(scopeKey)) {
      familyQuests.set(scopeKey, {
        scopeKey,
        updatedAt: Date.now(),
        quests: [
          { id: 'fq-coop-answers', title: '全家共同答对 6 道知识题', icon: '🎯', target: 6, current: 0, rewardCoins: 40, contributors: {}, claimed: false },
          { id: 'fq-parent-dungeon', title: '通关 1 次局域网亲子副本', icon: '🐉', target: 1, current: 0, rewardCoins: 60, contributors: {}, claimed: false },
          { id: 'fq-combo-strike', title: '触发 2 次亲子合击大招', icon: '⚡', target: 2, current: 0, rewardCoins: 50, contributors: {}, claimed: false }
        ]
      });
    }
    return familyQuests.get(scopeKey);
  }

  const storeFile = dataDir ? path.join(dataDir, 'families-sync-store.json') : null;
  if (storeFile && fs.existsSync(storeFile)) {
    try {
      const loaded = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      if (loaded && Array.isArray(loaded.families)) {
        for (const f of loaded.families) {
          if (f && f.familyId && f.familyCode && f.salt && f.hash) {
            families.set(f.familyId, f);
            familyCodeIndex.set(f.familyCode, f.familyId);
          }
        }
      }
    } catch (_) {}
  }

  function persistFamilies() {
    if (!storeFile) return;
    try {
      fs.mkdirSync(path.dirname(storeFile), { recursive: true });
      const payload = { version: 1, families: Array.from(families.values()) };
      const tmp = storeFile + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), 'utf8');
      fs.renameSync(tmp, storeFile);
    } catch (_) {}
  }

  function signToken(familyId, deviceId) {
    const payload = Buffer.from(JSON.stringify({ f: familyId, d: deviceId, iat: Date.now() })).toString('base64url');
    const sig = crypto.createHmac('sha256', serverSecret).update(payload).digest('base64url');
    return `${payload}.${sig}`;
  }

  function verifyToken(authHeader) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const expected = crypto.createHmac('sha256', serverSecret).update(payload).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
      const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      if (!parsed.f || !families.has(parsed.f)) return null;
      return { familyId: parsed.f, deviceId: parsed.d || 'unknown' };
    } catch (_) {
      return null;
    }
  }

  function setCors(res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }

  function sendJson(res, status, data) {
    setCors(res);
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(data));
  }

  function readJsonBody(req) {
    return new Promise((resolve, reject) => {
      let total = 0;
      const chunks = [];
      req.on('data', chunk => {
        total += chunk.length;
        if (total > MAX_BODY_BYTES) {
          reject(new Error('请求体过大（超过 1MB 限制）'));
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        if (!raw.trim()) return resolve({});
        try {
          resolve(JSON.parse(raw));
        } catch (_) {
          reject(new Error('请求体不是有效的 JSON'));
        }
      });
      req.on('error', reject);
    });
  }

  function randomCode(len) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    const bytes = crypto.randomBytes(len);
    for (let i = 0; i < len; i++) {
      out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
  }

  function broadcastRoom(code) {
    const room = rooms.get(code);
    const listeners = roomStreams.get(code);
    if (!room || !listeners) return;
    const payload = `event: room_update\ndata: ${JSON.stringify(publicRoomView(room))}\n\n`;
    for (const res of Array.from(listeners)) {
      try {
        res.write(payload);
      } catch (_) {
        listeners.delete(res);
      }
    }
  }

  function publicRoomView(room) {
    const curRound = room.status === 'playing' && room.rounds[room.roundIndex]
      ? {
          index: room.roundIndex,
          total: room.rounds.length,
          question: {
            id: room.rounds[room.roundIndex].id,
            subject: room.rounds[room.roundIndex].subject,
            tag: room.rounds[room.roundIndex].tag,
            prompt: room.rounds[room.roundIndex].prompt,
            options: room.rounds[room.roundIndex].options
          },
          solvedBy: room.rounds[room.roundIndex].solvedBy || null,
          answeredPlayers: Object.keys(room.rounds[room.roundIndex].answers || {}),
          explain: room.rounds[room.roundIndex].revealed ? room.rounds[room.roundIndex].explain : null,
          correctOption: room.rounds[room.roundIndex].revealed ? room.rounds[room.roundIndex].options[room.rounds[room.roundIndex].answer] : null
        }
      : null;

    return {
      code: room.code,
      mode: room.mode,
      subject: room.subject,
      status: room.status,
      hostId: room.hostId,
      roundIndex: room.roundIndex,
      totalRounds: room.rounds.length,
      bossHp: room.bossHp,
      bossMaxHp: room.bossMaxHp,
      bossShield: room.bossShield || 0,
      bossPhase: room.bossPhase || 1,
      comboStrikes: room.comboStrikes || 0,
      teamShield: room.teamShield,
      players: room.players.map(p => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        role: p.role || 'child',
        score: p.score,
        correct: p.correct,
        isHost: p.id === room.hostId
      })),
      currentRound: curRound,
      log: room.log.slice(0, 8),
      updatedAt: room.updatedAt
    };
  }

  function buildRoomQuestions(subject, count) {
    const subjects = subject === 'all' ? ['chinese', 'math', 'english', 'science'] : [subject];
    const used = [];
    const rounds = [];
    for (let i = 0; i < count; i++) {
      const s = subjects[i % subjects.length];
      const q = Questions.pickQuestion(s, { recentIds: used, enabledPacks: ['grade3-core'] });
      used.push(q.id);
      rounds.push({
        ...q,
        answers: {},
        solvedBy: null,
        revealed: false
      });
    }
    return rounds;
  }

  function serveStatic(req, res, pathname) {
    if (!staticDir) return false;
    let rel = pathname === '/' ? '/index.html' : pathname;
    if (rel.endsWith('/')) rel += 'index.html';
    const full = path.resolve(staticDir, '.' + rel);
    if (!full.startsWith(path.resolve(staticDir))) {
      res.writeHead(403);
      res.end('Forbidden');
      return true;
    }
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) return false;
    const ext = path.extname(full);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
    return true;
  }

  const server = http.createServer(async (req, res) => {
    setCors(res);
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
    const pathname = url.pathname;

    try {
      // 1. 健康检查与版本检测
      if (req.method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, { ok: true, service: 'PlayLearn Family Hub', version: '12.0.0' });
      }
      if (req.method === 'GET' && pathname === '/api/version') {
        return sendJson(res, 200, { ok: true, version: '12.0.0', service: 'PlayLearn Family Hub' });
      }

      // 1.5 V11.7 家庭共同任务（支持家庭空间 Token 或局域网房间码 room=...）
      if (pathname === '/api/family/quests' && req.method === 'GET') {
        const auth = verifyToken(req.headers.authorization);
        const roomParam = String(url.searchParams.get('room') || '').trim().toUpperCase();
        const scopeKey = auth ? `fam:${auth.familyId}` : (roomParam ? `room:${roomParam}` : 'lan:default');
        return sendJson(res, 200, { ok: true, ...getOrInitQuests(scopeKey) });
      }
      if (pathname === '/api/family/quests/contribute' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const auth = verifyToken(req.headers.authorization);
        const roomParam = String(body.roomCode || '').trim().toUpperCase();
        const scopeKey = auth ? `fam:${auth.familyId}` : (roomParam ? `room:${roomParam}` : 'lan:default');
        const store = getOrInitQuests(scopeKey);
        const q = store.quests.find(x => x.id === body.questId);
        if (!q) return sendJson(res, 404, { ok: false, error: '未找到指定家庭共同任务' });
        const delta = Math.max(1, Math.min(20, Number(body.delta) || 1));
        const member = String(body.memberName || '家庭成员').trim().slice(0, 16) || '家庭成员';
        q.current = Math.min(q.target, q.current + delta);
        q.contributors[member] = (q.contributors[member] || 0) + delta;
        store.updatedAt = Date.now();
        return sendJson(res, 200, { ok: true, quest: q, quests: store.quests });
      }
      if (pathname === '/api/family/quests/claim' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const auth = verifyToken(req.headers.authorization);
        const roomParam = String(body.roomCode || '').trim().toUpperCase();
        const scopeKey = auth ? `fam:${auth.familyId}` : (roomParam ? `room:${roomParam}` : 'lan:default');
        const store = getOrInitQuests(scopeKey);
        const q = store.quests.find(x => x.id === body.questId);
        if (!q) return sendJson(res, 404, { ok: false, error: '未找到指定家庭共同任务' });
        if (q.current < q.target) return sendJson(res, 400, { ok: false, error: '任务尚未完成' });
        if (q.claimed) return sendJson(res, 409, { ok: false, duplicate: true, error: '该家庭共同任务奖励已被领取' });
        q.claimed = true;
        store.updatedAt = Date.now();
        return sendJson(res, 200, { ok: true, rewardCoins: q.rewardCoins, quest: q, quests: store.quests });
      }

      // 2. V4.9 家庭同步：创建或加入家庭空间
      if (req.method === 'POST' && pathname === '/api/sync/register') {
        const body = await readJsonBody(req);
        const action = body.action === 'join' ? 'join' : 'create';
        const passcode = String(body.passcode || '').trim();
        const deviceId = String(body.deviceId || 'device-' + randomCode(4)).trim().slice(0, 32);
        if (passcode.length < 4) {
          return sendJson(res, 400, { ok: false, error: '家庭同步口令至少需要 4 位字符' });
        }

        if (action === 'create') {
          let code = String(body.familyCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
          if (code.length < 4) code = randomCode(6);
          if (familyCodeIndex.has(code)) {
            return sendJson(res, 409, { ok: false, error: '该家庭码已被使用，请换一个或选择「加入已有家庭」' });
          }
          const familyId = 'fam-' + crypto.randomBytes(8).toString('hex');
          const { salt, hash } = hashPasscode(passcode);
          const rec = {
            familyId,
            familyCode: code,
            salt,
            hash,
            revision: 0,
            updatedAt: null,
            updatedBy: null,
            snapshot: null
          };
          families.set(familyId, rec);
          familyCodeIndex.set(code, familyId);
          persistFamilies();
          const token = signToken(familyId, deviceId);
          return sendJson(res, 201, { ok: true, familyId, familyCode: code, token, revision: 0 });
        }

        // join 已有家庭
        const code = String(body.familyCode || '').trim().toUpperCase();
        const familyId = familyCodeIndex.get(code);
        const fam = familyId ? families.get(familyId) : null;
        if (!fam || !verifyPasscode(passcode, fam.salt, fam.hash)) {
          return sendJson(res, 401, { ok: false, error: '家庭码或口令不正确' });
        }
        const token = signToken(fam.familyId, deviceId);
        return sendJson(res, 200, {
          ok: true,
          familyId: fam.familyId,
          familyCode: fam.familyCode,
          token,
          revision: fam.revision,
          updatedAt: fam.updatedAt
        });
      }

      // 3. V4.9 家庭同步：拉取快照
      if (req.method === 'GET' && pathname === '/api/sync/pull') {
        const auth = verifyToken(req.headers.authorization);
        if (!auth) return sendJson(res, 401, { ok: false, error: '未授权或同步会话已失效，请重新验证家庭码' });
        const fam = families.get(auth.familyId);
        return sendJson(res, 200, {
          ok: true,
          familyCode: fam.familyCode,
          revision: fam.revision,
          updatedAt: fam.updatedAt,
          updatedBy: fam.updatedBy,
          snapshot: fam.snapshot
        });
      }

      // 4. V4.9 家庭同步：乐观锁推送快照（处理并发冲突）
      if (req.method === 'POST' && pathname === '/api/sync/push') {
        const auth = verifyToken(req.headers.authorization);
        if (!auth) return sendJson(res, 401, { ok: false, error: '未授权或同步会话已失效' });
        const body = await readJsonBody(req);
        const fam = families.get(auth.familyId);
        const baseRevision = Number(body.baseRevision);
        if (!Number.isInteger(baseRevision) || baseRevision < 0) {
          return sendJson(res, 400, { ok: false, error: '缺少有效的 baseRevision 版本号' });
        }
        if (!body.snapshot || typeof body.snapshot !== 'object') {
          return sendJson(res, 400, { ok: false, error: '缺少有效的存档快照 snapshot' });
        }
        if (baseRevision !== fam.revision) {
          return sendJson(res, 409, {
            ok: false,
            conflict: true,
            error: '检测到另一台设备已更新存档，请合并后再同步',
            serverRevision: fam.revision,
            updatedAt: fam.updatedAt,
            updatedBy: fam.updatedBy,
            remoteSnapshot: fam.snapshot
          });
        }
        const cleaned = sanitizeSnapshot(body.snapshot);
        fam.revision += 1;
        fam.updatedAt = new Date().toISOString();
        fam.updatedBy = String(body.deviceId || auth.deviceId).slice(0, 32);
        fam.snapshot = cleaned;
        persistFamilies();
        return sendJson(res, 200, {
          ok: true,
          revision: fam.revision,
          updatedAt: fam.updatedAt,
          updatedBy: fam.updatedBy
        });
      }

      // 5. V4.6 家庭联机对战：创建房间
      if (req.method === 'POST' && pathname === '/api/rooms') {
        const body = await readJsonBody(req);
        const hostName = String(body.playerName || '小队长').trim().slice(0, 12) || '小队长';
        const avatar = String(body.avatar || '🧢').slice(0, 4);
        const mode = ['coop', 'parent-dungeon'].includes(body.mode) ? body.mode : 'buzzer';
        const role = body.role === 'parent' ? 'parent' : 'child';
        const subject = ['all', 'chinese', 'math', 'english', 'science'].includes(body.subject) ? body.subject : 'all';
        const code = randomCode(6);
        const hostId = 'p-' + randomCode(6);
        const modeLabel = mode === 'parent-dungeon' ? '亲子协作副本' : (mode === 'coop' ? '合作闯关' : '多人抢答');
        const room = {
          code,
          mode,
          subject,
          status: 'lobby', // lobby | playing | finished
          hostId,
          players: [{ id: hostId, name: hostName, avatar, role, score: 0, correct: 0 }],
          rounds: [],
          roundIndex: 0,
          bossMaxHp: mode === 'parent-dungeon' ? 160 : 120,
          bossHp: mode === 'parent-dungeon' ? 160 : 120,
          bossShield: mode === 'parent-dungeon' ? 40 : 0,
          bossPhase: 1,
          comboStrikes: 0,
          teamShield: 3,
          log: [`${avatar} ${hostName} 创建了${modeLabel}房间 ${code}！`],
          updatedAt: Date.now()
        };
        rooms.set(code, room);
        roomStreams.set(code, new Set());
        return sendJson(res, 201, { ok: true, roomCode: code, playerId: hostId, room: publicRoomView(room) });
      }

      // 房间子路由
      const roomMatch = pathname.match(/^\/api\/rooms\/([A-Z0-9]{4,8})\/(join|state|events|start|answer|next)$/i);
      if (roomMatch) {
        const code = roomMatch[1].toUpperCase();
        const sub = roomMatch[2];
        const room = rooms.get(code);
        if (!room) return sendJson(res, 404, { ok: false, error: `房间 ${code} 不存在或已过期` });

        if (req.method === 'GET' && sub === 'state') {
          return sendJson(res, 200, { ok: true, room: publicRoomView(room) });
        }

        if (req.method === 'GET' && sub === 'events') {
          setCors(res);
          res.writeHead(200, {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache',
            Connection: 'keep-alive'
          });
          res.write(`event: room_update\ndata: ${JSON.stringify(publicRoomView(room))}\n\n`);
          const set = roomStreams.get(code) || new Set();
          set.add(res);
          roomStreams.set(code, set);
          const ping = setInterval(() => {
            try { res.write(': ping\n\n'); } catch (_) {}
          }, 15000);
          req.on('close', () => {
            clearInterval(ping);
            set.delete(res);
          });
          return;
        }

        if (req.method === 'POST' && sub === 'join') {
          const body = await readJsonBody(req);
          if (room.players.length >= 6) return sendJson(res, 400, { ok: false, error: '房间最多支持 6 位家庭成员' });
          const name = String(body.playerName || `队员${room.players.length + 1}`).trim().slice(0, 12);
          const avatar = String(body.avatar || '🐼').slice(0, 4);
          const role = body.role === 'child' ? 'child' : (body.role === 'parent' ? 'parent' : (room.players.length === 1 ? 'parent' : 'child'));
          const playerId = 'p-' + randomCode(6);
          room.players.push({ id: playerId, name, avatar, role, score: 0, correct: 0 });
          room.log.unshift(`${avatar} ${name} 扫码加入了房间！`);
          room.updatedAt = Date.now();
          broadcastRoom(code);
          return sendJson(res, 200, { ok: true, roomCode: code, playerId, room: publicRoomView(room) });
        }

        if (req.method === 'POST' && sub === 'start') {
          const body = await readJsonBody(req);
          const roundCount = Math.min(10, Math.max(3, Number(body.rounds) || 5));
          room.rounds = buildRoomQuestions(room.subject, roundCount);
          room.roundIndex = 0;
          room.status = 'playing';
          room.bossMaxHp = room.mode === 'parent-dungeon' ? roundCount * 32 : roundCount * 25;
          room.bossHp = room.bossMaxHp;
          room.bossShield = room.mode === 'parent-dungeon' ? 40 : 0;
          room.bossPhase = 1;
          room.comboStrikes = 0;
          room.teamShield = 3;
          for (const p of room.players) { p.score = 0; p.correct = 0; }
          const mLabel = room.mode === 'parent-dungeon' ? '亲子双角色副本' : (room.mode === 'coop' ? '合作打 Boss' : '极速抢答');
          room.log.unshift(`🚀 比赛开始！共 ${roundCount} 轮${mLabel}！`);
          room.updatedAt = Date.now();
          broadcastRoom(code);
          return sendJson(res, 200, { ok: true, room: publicRoomView(room) });
        }

        if (req.method === 'POST' && sub === 'answer') {
          const body = await readJsonBody(req);
          const player = room.players.find(p => p.id === body.playerId);
          if (!player) return sendJson(res, 403, { ok: false, error: '你不在当前房间中' });
          if (room.status !== 'playing') return sendJson(res, 400, { ok: false, error: '当前不在答题状态' });
          const round = room.rounds[room.roundIndex];
          if (!round) return sendJson(res, 400, { ok: false, error: '题目不存在' });
          if (round.answers[player.id] !== undefined) {
            return sendJson(res, 409, { ok: false, duplicate: true, error: '本轮你已经作答过了！' });
          }

          const optIdx = Number(body.optionIndex);
          const correct = optIdx === round.answer;
          round.answers[player.id] = { optIdx, correct, at: Date.now() };

          if (room.mode === 'buzzer') {
            if (correct && !round.solvedBy) {
              round.solvedBy = player.id;
              round.revealed = true;
              player.score += 100;
              player.correct += 1;
              room.log.unshift(`⚡ ${player.avatar} ${player.name} 抢答成功！+100 分！`);
            } else if (correct) {
              player.score += 40;
              player.correct += 1;
              room.log.unshift(`✅ ${player.avatar} ${player.name} 也答对了！+40 分`);
            } else {
              room.log.unshift(`❌ ${player.avatar} ${player.name} 本轮答错`);
            }
            if (Object.keys(round.answers).length >= room.players.length) {
              round.revealed = true;
            }
          } else if (room.mode === 'parent-dungeon') {
            // V11.7 亲子副本：家长破盾护航、孩子主攻输出、同轮双对触发亲子合击大招！
            const qStore = getOrInitQuests(`room:${code}`);
            if (correct) {
              player.correct += 1;
              const qAns = qStore.quests.find(x => x.id === 'fq-coop-answers');
              if (qAns) {
                qAns.current = Math.min(qAns.target, qAns.current + 1);
                qAns.contributors[player.name] = (qAns.contributors[player.name] || 0) + 1;
              }
              if (player.role === 'parent') {
                const shieldBreak = Math.min(room.bossShield, 25);
                room.bossShield -= shieldBreak;
                const dmg = 20 + (shieldBreak === 0 ? 10 : 0);
                room.bossHp = Math.max(0, room.bossHp - dmg);
                room.teamShield = Math.min(5, room.teamShield + 1);
                player.score += 65;
                room.log.unshift(`🛡️ ${player.avatar} ${player.name}（家长辅助）破盾 -${shieldBreak}、团队护盾+1 并命中 -${dmg} HP！`);
              } else {
                const rawDmg = room.bossShield > 0 ? 22 : 38;
                room.bossHp = Math.max(0, room.bossHp - rawDmg);
                player.score += 80;
                room.log.unshift(`⚔️ ${player.avatar} ${player.name}（孩子主攻）重击首领 -${rawDmg} HP！`);
              }
              // 判定亲子合击大招（同一轮内孩子与家长均答对）
              const ansList = Object.entries(round.answers).filter(([, a]) => a.correct);
              const rolesHit = new Set(ansList.map(([pid]) => room.players.find(p => p.id === pid)?.role));
              if (!round.comboTriggered && rolesHit.has('child') && rolesHit.has('parent')) {
                round.comboTriggered = true;
                room.comboStrikes = (room.comboStrikes || 0) + 1;
                room.bossShield = 0;
                room.bossHp = Math.max(0, room.bossHp - 35);
                const qCombo = qStore.quests.find(x => x.id === 'fq-combo-strike');
                if (qCombo) {
                  qCombo.current = Math.min(qCombo.target, qCombo.current + 1);
                  qCombo.contributors['亲子合击'] = (qCombo.contributors['亲子合击'] || 0) + 1;
                }
                room.log.unshift('⚡ 亲子合击大招触发！震碎首领护盾并追加 -35 HP 伤害！');
              }
              if (room.bossPhase === 1 && room.bossHp <= room.bossMaxHp * 0.5 && room.bossHp > 0) {
                room.bossPhase = 2;
                room.bossShield = 30;
                room.log.unshift('🔥 首领进入二阶段狂暴，展开 30 点护盾！请家长协助破盾！');
              }
            } else {
              room.teamShield = Math.max(0, room.teamShield - 1);
              room.log.unshift(`🛡️ ${player.avatar} ${player.name} 本轮答错，团队护盾 -1（剩余 ${room.teamShield}）`);
            }
            if (room.bossHp <= 0) {
              round.revealed = true;
              room.status = 'finished';
              const qDung = qStore.quests.find(x => x.id === 'fq-parent-dungeon');
              if (qDung) qDung.current = Math.min(qDung.target, qDung.current + 1);
              room.log.unshift('🏆 亲子齐心击败二阶段副本首领！家庭共同任务已推进！');
            } else if (Object.keys(round.answers).length >= room.players.length) {
              round.revealed = true;
            }
          } else {
            // coop 合作闯关打 Boss
            if (correct) {
              const dmg = 25;
              room.bossHp = Math.max(0, room.bossHp - dmg);
              player.score += 60;
              player.correct += 1;
              room.log.unshift(`⚔️ ${player.avatar} ${player.name} 命中 Boss -${dmg} HP！`);
            } else {
              room.teamShield = Math.max(0, room.teamShield - 1);
              room.log.unshift(`🛡️ ${player.avatar} ${player.name} 答错，团队护盾 -1（剩余 ${room.teamShield}）`);
            }
            if (room.bossHp <= 0) {
              round.revealed = true;
              room.status = 'finished';
              room.log.unshift('🎉 全家合力击败知识 Boss，合作闯关胜利！');
            } else if (Object.keys(round.answers).length >= room.players.length) {
              round.revealed = true;
            }
          }

          room.updatedAt = Date.now();
          broadcastRoom(code);
          return sendJson(res, 200, { ok: true, correct, room: publicRoomView(room) });
        }

        if (req.method === 'POST' && sub === 'next') {
          if (room.status !== 'playing') return sendJson(res, 400, { ok: false, error: '当前不在比赛中' });
          if (room.roundIndex + 1 >= room.rounds.length) {
            room.status = 'finished';
            room.log.unshift('🏆 全部题目已完成，查看全家战绩排行榜吧！');
          } else {
            room.roundIndex += 1;
            room.log.unshift(`➡️ 进入第 ${room.roundIndex + 1}/${room.rounds.length} 题！`);
          }
          room.updatedAt = Date.now();
          broadcastRoom(code);
          return sendJson(res, 200, { ok: true, room: publicRoomView(room) });
        }
      }

      // 6. 可选静态文件服务
      if (req.method === 'GET' && serveStatic(req, res, pathname)) {
        return;
      }

      sendJson(res, 404, { ok: false, error: 'Not Found' });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err && err.message ? err.message : 'Bad Request' });
    }
  });

  server._internal = { families, rooms };
  return server;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const getArg = (flag, fallback) => {
    const idx = args.indexOf(flag);
    return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
  };
  const port = Number(getArg('--port', process.env.PORT || 8790));
  const host = getArg('--host', process.env.HOST || '127.0.0.1');
  const dataDir = getArg('--data-dir', path.join(__dirname, 'data'));
  const servePublic = !args.includes('--api-only');
  const staticDir = servePublic ? path.resolve(__dirname, '../public') : null;

  const srv = createFamilyHubServer({ dataDir, staticDir });
  srv.listen(port, host, () => {
    console.log(`[PlayLearn Family Hub] Listening on http://${host}:${port}`);
    console.log(`[PlayLearn Family Hub] Static UI: ${staticDir ? 'enabled' : 'disabled'} | Data dir: ${dataDir}`);
    console.log(`[PlayLearn Family Hub] LAN tip: pass --host 0.0.0.0 so phone & iPad on same Wi-Fi can scan QR to join.`);
  });
}

module.exports = { createFamilyHubServer, sanitizeSnapshot, hashPasscode, verifyPasscode };
