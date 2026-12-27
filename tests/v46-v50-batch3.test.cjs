const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const Backup = require('../public/shared/backup.js');
const AIEngine = require('../public/shared/ai-engine.js');
const QR = require('../public/shared/qrcode-svg.js');
const SyncClient = require('../public/shared/sync-client.js');
const { createFamilyHubServer } = require('../server/family-hub.cjs');
const { FamilyOnlineClient } = require('../public/games/family-online/game.js');
const { SpriteDexEngine } = require('../public/games/sprite-dex/game.js');
const { ScienceLabEngine } = require('../public/games/science-lab/game.js');
const { OpenWorldEngine } = require('../public/games/open-world/game.js');

function createMemoryStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

function listenEphemeral(server) {
  return new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve(`http://127.0.0.1:${addr.port}`);
    });
    server.on('error', reject);
  });
}

function closeServer(server) {
  return new Promise(resolve => server.close(() => resolve()));
}

test('V4.6: QR SVG generator + real two-client network multiplayer (buzzer & coop Boss) over Family Hub server', async () => {
  const svg = QR.renderSvg('http://127.0.0.1:8790/games/family-online/?room=ABC123');
  assert.ok(svg.startsWith('<svg ') && svg.includes('<rect') && svg.includes('</svg>'));

  const server = createFamilyHubServer();
  const baseUrl = await listenEphemeral(server);
  try {
    const storageHost = createMemoryStorage();
    const storageGuest = createMemoryStorage();

    // 1. 多人抢答模式（两台独立客户端通过真实 HTTP 网络组队抢答）
    const host = new FamilyOnlineClient({ serverUrl: baseUrl, storage: storageHost });
    const guest = new FamilyOnlineClient({ serverUrl: baseUrl, storage: storageGuest });

    const health = await host.checkServer();
    assert.equal(health.ok, true);

    const created = await host.createRoom({ playerName: 'iPad小队长', mode: 'buzzer', subject: 'math' });
    assert.equal(created.ok, true);
    assert.equal(created.roomCode.length, 6);
    assert.ok(host.buildJoinUrl().includes(`room=${created.roomCode}`));

    const joined = await guest.joinRoom({ roomCode: created.roomCode, playerName: '手机爸爸' });
    assert.equal(joined.ok, true);
    assert.equal(joined.room.players.length, 2);

    const started = await host.startMatch(3);
    assert.equal(started.ok, true);
    assert.equal(started.room.status, 'playing');

    // 从服务端内部取本题正确答案模拟抢答（测试竞态与重复防刷）
    const roomInternal = server._internal.rooms.get(created.roomCode);
    const ans0 = roomInternal.rounds[0].answer;
    const gAns = await guest.submitAnswer(ans0);
    assert.equal(gAns.ok, true);
    assert.equal(gAns.correct, true);
    // 同一玩家同题重复提交应返回 409 duplicate
    const gDup = await guest.submitAnswer(ans0);
    assert.equal(gDup.ok, false);
    assert.equal(gDup.duplicate, true);

    // 房主后答对拿次席分（+40），抢答者拿 +100
    const hAns = await host.submitAnswer(ans0);
    assert.equal(hAns.ok, true);
    const guestPlayer = hAns.room.players.find(p => p.id === guest.playerId);
    const hostPlayer = hAns.room.players.find(p => p.id === host.playerId);
    assert.equal(guestPlayer.score, 100);
    assert.equal(hostPlayer.score, 40);

    // 2. 家庭合作闯关打 Boss 模式
    const coopHost = new FamilyOnlineClient({ serverUrl: baseUrl, storage: storageHost });
    const coopGuest = new FamilyOnlineClient({ serverUrl: baseUrl, storage: storageGuest });
    const cRoom = await coopHost.createRoom({ playerName: '小队长', mode: 'coop', subject: 'chinese' });
    await coopGuest.joinRoom({ roomCode: cRoom.roomCode, playerName: '妈妈' });
    await coopHost.startMatch(3); // Boss HP = 75
    const coopInternal = server._internal.rooms.get(cRoom.roomCode);

    // 第 1 轮两人齐心答对各打 25 血 -> Boss 剩 25 HP
    await coopHost.submitAnswer(coopInternal.rounds[0].answer);
    const afterRound1 = await coopGuest.submitAnswer(coopInternal.rounds[0].answer);
    assert.equal(afterRound1.room.bossHp, 25);

    // 第 2 轮击杀 Boss -> 直接进入 finished 胜利
    await coopHost.nextRound();
    const kill = await coopHost.submitAnswer(coopInternal.rounds[1].answer);
    assert.equal(kill.room.bossHp, 0);
    assert.equal(kill.room.status, 'finished');
    assert.equal(coopHost.record.coopClears, 1);
  } finally {
    await closeServer(server);
  }
});

test('V4.9: Multi-device Sync enforces parent consent, family isolation, secret/audio stripping, conflict merge, and offline recovery', async () => {
  const server = createFamilyHubServer();
  const baseUrl = await listenEphemeral(server);
  try {
    const devA = createMemoryStorage();
    const devB = createMemoryStorage();
    const otherFam = createMemoryStorage();

    // 设备 A 写入学习进度 + AI API Key（密钥绝不能同步）
    Profile.recordAnswer(devA, {
      question: { id: 'sync-q-a', subject: 'math', tag: '乘法', prompt: '3×4=?', options: ['12', '10'], answer: 0 },
      isCorrect: true, game: 'math-td'
    });
    AIEngine.saveConfig(devA, { provider: 'openai', baseUrl: 'https://mock.local/v1', model: 'gpt-4o-mini', apiKey: 'sk-SUPER-SECRET-NEVER-SYNC' });

    // 1. 未经家长授权，阻止同步
    const regA = await SyncClient.registerFamily(devA, { serverUrl: baseUrl, action: 'create', passcode: 'home1234', deviceName: '客厅iPad' });
    assert.equal(regA.ok, true);
    const blocked = await SyncClient.syncNow(devA);
    assert.equal(blocked.ok, false);
    assert.equal(blocked.blockedByConsent, true);

    // 2. 家长勾选授权后推送成功，且服务端不含任何 API Key
    SyncClient.saveConfig(devA, { parentConsent: true });
    const push1 = await SyncClient.syncNow(devA);
    assert.equal(push1.ok, true);
    assert.equal(push1.revision, 1);
    const famRecord = Array.from(server._internal.families.values())[0];
    assert.equal(JSON.stringify(famRecord.snapshot).includes('sk-SUPER-SECRET-NEVER-SYNC'), false);

    // 3. 家庭隔离：错误口令无法加入；另一家庭 B 无法读到家庭 A 的数据
    const badJoin = await SyncClient.registerFamily(otherFam, { serverUrl: baseUrl, action: 'join', familyCode: regA.config.familyCode, passcode: 'wrongpass' });
    assert.equal(badJoin.ok, false);
    const regOther = await SyncClient.registerFamily(otherFam, { serverUrl: baseUrl, action: 'create', passcode: 'other9999' });
    assert.equal(regOther.ok, true);
    SyncClient.saveConfig(otherFam, { parentConsent: true });
    const otherSync = await SyncClient.syncNow(otherFam);
    assert.equal(otherSync.ok, true);
    assert.equal(Profile.loadProfile(otherFam).stats.math.correct, 0);

    // 4. 设备 B 加入同一家庭，同步获得设备 A 的进度
    const regB = await SyncClient.registerFamily(devB, { serverUrl: baseUrl, action: 'join', familyCode: regA.config.familyCode, passcode: 'home1234', deviceName: '爸爸手机' });
    assert.equal(regB.ok, true);
    SyncClient.saveConfig(devB, { parentConsent: true });
    const syncB1 = await SyncClient.syncNow(devB, { strategy: 'smart-merge' });
    assert.equal(syncB1.ok, true);
    assert.equal(Profile.loadProfile(devB).stats.math.correct, 1);

    // 5. 制造跨设备并发冲突：A 和 B 各自离线答不同学科的题，A 先推，B 再推触发 409 并智能合并双端成果
    Profile.recordAnswer(devA, {
      question: { id: 'sync-q-a2', subject: 'chinese', tag: '古诗', prompt: '静夜思作者', options: ['李白', '杜甫'], answer: 0 },
      isCorrect: true, game: 'poetry-jianghu'
    });
    Profile.recordAnswer(devB, {
      question: { id: 'sync-q-b2', subject: 'science', tag: '电路', prompt: '并联电路', options: ['各支路独立', '全灭'], answer: 0 },
      isCorrect: true, game: 'science-lab'
    });

    // A 先推（注意 A 此时基于旧版本也会安全合并，再把 B 的 lastRevision 设为旧值触发真实 409）
    const pushA2 = await SyncClient.syncNow(devA, { strategy: 'smart-merge' });
    assert.equal(pushA2.ok, true);
    const pushBConflict = await SyncClient.syncNow(devB, { strategy: 'smart-merge' });
    assert.equal(pushBConflict.ok, true);
    assert.equal(pushBConflict.conflict, true);
    // 合并后设备 B 同时拥有语文（来自 A）和科学（来自 B）
    assert.ok(Profile.loadProfile(devB).stats.chinese.correct >= 1);
    assert.ok(Profile.loadProfile(devB).stats.science.correct >= 1);

    // 6. 离线恢复队列：断网时标记待同步，恢复网络后清空队列并成功同步
    const offlineRes = await SyncClient.syncNow(devB, {
      fetchImpl: async () => { throw new Error('ECONNREFUSED'); }
    });
    assert.equal(offlineRes.ok, false);
    assert.equal(offlineRes.queuedOffline, true);
    assert.equal(SyncClient.hasPendingOfflinePush(devB), true);

    const recovered = await SyncClient.syncNow(devB);
    assert.equal(recovered.ok, true);
    assert.equal(SyncClient.hasPendingOfflinePush(devB), false);
  } finally {
    await closeServer(server);
  }
});

test('V4.9: mergeBackupSnapshots never overwrites remote game saves with null or wipes profileSaves; auto-sync skips no-op pushes and preserves concurrent writes', async () => {
  // 1. 直接回归：新设备空/null 存档绝不覆盖远端旧游戏存档，多档案 profileSaves 逐游戏合并绝不整档覆盖
  const remoteSnap = {
    app: 'PlayLearn',
    schemaVersion: 1,
    data: {
      blockAcademy: { chapter: 3, night: 12, score: 880 },
      islandAdventure: { round: 6, badges: ['chinese', 'math'] },
      meteorQuiz: { highScore: 1500, totalCleared: 24 },
      mathTd: null,
      profile: { stats: { math: { total: 5, correct: 4 } }, wrongPool: [], customQuestions: [] },
      profilesMeta: { activeId: 'default', profiles: [{ id: 'default', name: '大宝', avatar: '🧢' }, { id: 'p2', name: '二宝', avatar: '🐼' }] },
      extraProfiles: { p2: { stats: { chinese: { total: 3, correct: 3 } }, wrongPool: [], customQuestions: [] } },
      profileSaves: {
        p2: {
          blockAcademy: { chapter: 2, night: 6 },
          mathTd: { bestWave: 4, totalCleared: 1, bestScore: 420, totalSolved: 9 },
          poetryJianghu: null
        }
      }
    }
  };
  const localNewDeviceSnap = {
    app: 'PlayLearn',
    schemaVersion: 1,
    data: {
      blockAcademy: null,
      islandAdventure: null,
      meteorQuiz: null,
      mathTd: { bestWave: 2, totalCleared: 0, bestScore: 160, totalSolved: 3 },
      profile: { stats: { science: { total: 2, correct: 2 } }, wrongPool: [], customQuestions: [] },
      profilesMeta: { activeId: 'default', profiles: [{ id: 'default', name: '大宝', avatar: '🧢' }, { id: 'p2', name: '二宝', avatar: '🐼' }] },
      extraProfiles: { p2: { stats: { english: { total: 2, correct: 2 } }, wrongPool: [], customQuestions: [] } },
      profileSaves: {
        p2: {
          blockAcademy: null,
          mathTd: null,
          poetryJianghu: { bestScore: 320, totalSolved: 5, modeClears: { feihua: 1, chain: 0, idiom: 0, complete: 0 } }
        }
      }
    }
  };

  const merged = SyncClient.mergeBackupSnapshots(localNewDeviceSnap, remoteSnap);
  assert.deepEqual(merged.data.blockAcademy, { chapter: 3, night: 12, score: 880 });
  assert.deepEqual(merged.data.islandAdventure, { round: 6, badges: ['chinese', 'math'] });
  assert.equal(merged.data.meteorQuiz.highScore, 1500);
  assert.equal(merged.data.mathTd.bestWave, 2);
  // 非默认档案 p2 同时保留远端 blockAcademy/mathTd 与本地新增 poetryJianghu
  assert.deepEqual(merged.data.profileSaves.p2.blockAcademy, { chapter: 2, night: 6 });
  assert.equal(merged.data.profileSaves.p2.mathTd.bestWave, 4);
  assert.equal(merged.data.profileSaves.p2.poetryJianghu.bestScore, 320);

  // 2. 服务端联调：新设备加入拉取旧游戏进度不回写覆盖、无变化二次同步不重复推送（noop）、并发写入不丢进度
  const server = createFamilyHubServer();
  const baseUrl = await listenEphemeral(server);
  try {
    const devA = createMemoryStorage({
      [Backup.STORAGE_KEYS.blockAcademy]: JSON.stringify({ chapter: 4, night: 15, score: 1200 }),
      [Backup.STORAGE_KEYS.meteorQuiz]: JSON.stringify({ highScore: 2200, totalCleared: 30 })
    });
    const devB = createMemoryStorage();

    // 未开启 autoSync 时，scheduleAutoSync 拒绝自动传输
    const regA = await SyncClient.registerFamily(devA, { serverUrl: baseUrl, action: 'create', passcode: 'sync9876' });
    SyncClient.saveConfig(devA, { parentConsent: true, autoSync: false });
    assert.equal(SyncClient.scheduleAutoSync(devA), false);

    // 开启 autoSync 后首次推送
    SyncClient.saveConfig(devA, { parentConsent: true, autoSync: true });
    const p1 = await SyncClient.syncNow(devA);
    assert.equal(p1.ok, true);
    assert.equal(p1.revision, 1);

    // 无变化再次同步 -> 必须 noop，不递增 revision！
    const pNoop = await SyncClient.syncNow(devA);
    assert.equal(pNoop.ok, true);
    assert.equal(pNoop.action, 'noop');
    assert.equal(pNoop.revision, 1);

    // 全新设备 B 加入并自动同步 -> 拉取到 A 的方块学园与流星雨旧游戏存档，且不把服务端改写为 null，也不无故递增 revision！
    await SyncClient.registerFamily(devB, { serverUrl: baseUrl, action: 'join', familyCode: regA.config.familyCode, passcode: 'sync9876' });
    SyncClient.saveConfig(devB, { parentConsent: true, autoSync: true });
    const bPull = await SyncClient.syncNow(devB);
    assert.equal(bPull.ok, true);
    assert.equal(bPull.action, 'pulled');
    assert.equal(bPull.revision, 1);
    assert.equal(JSON.parse(devB.getItem(Backup.STORAGE_KEYS.blockAcademy)).chapter, 4);
    assert.equal(JSON.parse(devB.getItem(Backup.STORAGE_KEYS.meteorQuiz)).highScore, 2200);

    // 模拟网络拉取期间的并发本地写入：在 pull 响应返回前写入一道本地新答对的题，合并后必须保留！
    const devC = createMemoryStorage();
    await SyncClient.registerFamily(devC, { serverUrl: baseUrl, action: 'join', familyCode: regA.config.familyCode, passcode: 'sync9876' });
    SyncClient.saveConfig(devC, { parentConsent: true, autoSync: true });
    const delayedFetch = async (url, init) => {
      const resp = await fetch(url, init);
      if (String(url).includes('/api/sync/pull')) {
        // 模拟玩家在拉取往返期间刚答完一题
        Profile.recordAnswer(devC, {
          question: { id: 'inflight-q1', subject: 'english', tag: '词汇', prompt: 'apple', options: ['苹果', '梨'], answer: 0 },
          isCorrect: true, game: 'word-duel'
        });
      }
      return resp;
    };
    const cSync = await SyncClient.syncNow(devC, { fetchImpl: delayedFetch });
    assert.equal(cSync.ok, true);
    assert.equal(Profile.loadProfile(devC).stats.english.correct, 1);
    assert.equal(JSON.parse(devC.getItem(Backup.STORAGE_KEYS.blockAcademy)).chapter, 4);
  } finally {
    await closeServer(server);
  }
});

test('V5.0: Open Learning World integrates map exploration, NPCs, story quests, V4.1 sprite companion, V4.7 lab, and cross-subject dungeons', () => {
  const storage = createMemoryStorage();
  const t0 = new Date('2026-12-27T16:00:00.000Z');

  // 前置跨系统真实进度：捕捉 1 只语文精灵 + 完成 1 个科学实验
  const dex = new SpriteDexEngine({ rng: () => 0.1, storage });
  const enc = dex.startEncounter('chinese', t0, 'sp-ch-01');
  dex.submitCaptureAnswer(enc.encounter.question.answer, t0);
  dex.setPartner('sp-ch-01', t0);

  const lab = new ScienceLabEngine({ storage });
  lab.verifyAndRecordExperiment('exp-optics-prism', { mode: 'prism' }, t0);

  const world = new OpenWorldEngine({ rng: () => 0.2, storage });
  const init = world.getState(t0);
  assert.equal(init.partner.id, 'sp-ch-01');
  assert.equal(init.integratedProgress.spritesOwned, 1);
  assert.equal(init.integratedProgress.scienceExperiments, 1);

  // 自由移动发现 3 个区域 + NPC 对话
  world.moveTo(22, 30, t0); // 精灵栖息谷
  world.moveTo(78, 28, t0); // 算术塔防城
  const talk = world.talkToNpc('npc-elder', t0);
  assert.equal(talk.ok, true);
  assert.equal(talk.npc.quest.done, true);

  // 幂等领取剧情任务奖励
  const claim1 = world.claimQuestReward('quest-welcome', t0);
  assert.equal(claim1.ok, true);
  assert.equal(world.claimQuestReward('quest-welcome', t0).duplicate, true);
  assert.equal(world.claimQuestReward('quest-sprite', t0).ok, true);
  assert.equal(world.claimQuestReward('quest-science', t0).ok, true);

  // 挑战跨学科终极副本（语/数/英/科 4 关连战）
  const dStart = world.startDungeon('dung-grand-v5', t0);
  assert.equal(dStart.ok, true);
  while (world.activeDungeon.status === 'fighting') {
    const q = world.activeDungeon.rounds[world.activeDungeon.index];
    world.submitDungeonAnswer(q.answer, t0);
  }
  assert.equal(world.activeDungeon.status, 'victory');
  assert.equal(world.getState(t0).integratedProgress.dungeonsCleared, 1);

  // 档案隔离 & 备份恢复
  Profile.createProfile(storage, { name: '二宝', avatar: '🐼', gradePackId: 'grade1-starter' });
  assert.equal(new OpenWorldEngine({ storage }).getState(t0).integratedProgress.dungeonsCleared, 0);

  const exported = Backup.exportBackup(storage, t0);
  const reopened = createMemoryStorage();
  Backup.importBackup(reopened, JSON.stringify(exported), { mode: 'replace' });
  Profile.switchProfile(reopened, 'default');
  const restored = new OpenWorldEngine({ storage: reopened }).getState(t0);
  assert.equal(restored.integratedProgress.dungeonsCleared, 1);
  assert.equal(restored.partner.id, 'sp-ch-01');
});
