/* PlayLearn V7.0 · 3D 开放学习世界引擎
 * - 真实 3D 地形高度场与重力跳跃漫游 + 昼夜循环 + 晴/雨/雪/极光动态天气
 * - 9 大 3D 知识地标完整整合全站 37 款新旧玩法（含 V1-V6.0 全部经典与 V6.1-V6.8 新玩法）
 * - 真实游玩记录驱动各区 3D 建筑成长等级、解锁与跨游戏任务返回自动结算
 * - 6 位 3D NPC 互动任务 + 已有精灵/AI 萌宠伙伴跟随
 * - 保留旧入口（open-world / adventure-world / dream-city）与全部历史存档
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const Sprites = require('../../shared/sprites-60.js');
    module.exports = factory(Profile, Sprites);
  } else {
    const api = factory(root.PlayLearnProfile, root.PlayLearnSprites60);
    root.OpenWorld3DEngine = api.OpenWorld3DEngine;
    root.OpenWorld3DData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Sprites) {
  const SAVE_KEY = 'playlearn-open-world-3d-v1';

  const WEATHERS = [
    { id: 'sunny', label: '☀️ 晴空万里' },
    { id: 'rain', label: '🌧️ 细雨润物' },
    { id: 'snow', label: '❄️ 瑞雪纷飞' },
    { id: 'aurora', label: '🌌 星辰极光' }
  ];

  const TIME_PHASES = [
    { id: 'dawn', hour: 6, label: '🌅 黎明', skyTop: '#312e81', skyBot: '#fb923c', light: 0.72 },
    { id: 'morning', hour: 9, label: '🌤️ 清晨', skyTop: '#38bdf8', skyBot: '#e0f2fe', light: 1.0 },
    { id: 'noon', hour: 13, label: '☀️ 正午', skyTop: '#0284c7', skyBot: '#bae6fd', light: 1.05 },
    { id: 'sunset', hour: 18, label: '🌇 黄昏', skyTop: '#4c1d95', skyBot: '#f97316', light: 0.75 },
    { id: 'night', hour: 22, label: '🌙 星空夜', skyTop: '#020617', skyBot: '#1e1b4b', light: 0.42 }
  ];

  const LANDMARKS = [
    {
      id: 'central-star-plaza',
      name: '星辰成长广场',
      icon: '🏛️',
      x: 0, z: 0,
      color: '#6651ce', roof: '#ffce53',
      desc: '3D 开放世界的中心枢纽！连接 AI 诊断、萌宠伙伴、学习教练与梦想城市。',
      portals: [
        { id: 'ai-pet', label: '🦊 AI 萌宠伙伴 (V6.3)', href: '../ai-pet/' },
        { id: 'ai-diagnosis', label: '📊 AI 学习诊断中心 (V6.8)', href: '../ai-diagnosis/' },
        { id: 'ai-coach', label: '🎓 AI 私人学习教练', href: '../ai-coach/' },
        { id: 'dream-city', label: '🏙️ 我的梦想城市 (保留旧入口)', href: '../dream-city/' },
        { id: 'weekly-challenge', label: '🏆 每周冒险挑战', href: '../weekly-challenge/' }
      ]
    },
    {
      id: 'dungeon-citadel',
      name: '星辉地牢堡垒',
      icon: '🗡️',
      x: -24, z: -22,
      color: '#7c3aed', roof: '#f97316',
      desc: '通往 3D 地牢大冒险、方块学园、数学塔防与学习冒险大世界的勇者要塞！',
      portals: [
        { id: 'dungeon-3d', label: '🗡️ 3D 地牢大冒险 (V6.1)', href: '../dungeon-3d/' },
        { id: 'block-academy', label: '🛡️ 方块学园', href: '../block-academy/' },
        { id: 'math-td', label: '🏰 数学塔防', href: '../math-td/' },
        { id: 'adventure-world', label: '🌍 学习冒险大世界 (保留旧入口)', href: '../adventure-world/' }
      ]
    },
    {
      id: 'space-observatory',
      name: '星海航天发射港',
      icon: '🚀',
      x: 26, z: -24,
      color: '#1d4ed8', roof: '#38bdf8',
      desc: '高耸的太空探索基地，汇聚火箭发射、科学实验与少儿编程乐园！',
      portals: [
        { id: 'space-explorer', label: '🚀 太空探索计划 (V6.2)', href: '../space-explorer/' },
        { id: 'science-lab', label: '🔬 科学实验室', href: '../science-lab/' },
        { id: 'coding-park', label: '🤖 少儿编程乐园', href: '../coding-park/' },
        { id: 'family-sync', label: '☁️ 多设备存档同步', href: '../family-sync/' }
      ]
    },
    {
      id: 'civ-museum',
      name: '九州文明博物殿',
      icon: '🏺',
      x: -28, z: 8,
      color: '#b45309', roof: '#fde047',
      desc: '纵览人类文明演变、中国 34 省地理版图与语文诗词江湖！',
      portals: [
        { id: 'civilization-history', label: '🏛️ 文明发展史 (V6.4)', href: '../civilization-history/' },
        { id: 'china-geo', label: '🧭 中国地理探险', href: '../china-geo/' },
        { id: 'poetry-jianghu', label: '📜 语文诗词江湖', href: '../poetry-jianghu/' }
      ]
    },
    {
      id: 'alchemy-tower',
      name: '元素炼金奇境塔',
      icon: '⚗️',
      x: 28, z: 8,
      color: '#9333ea', roof: '#7fe4cd',
      desc: '元素合成与化学启蒙圣地，连通立体方块沙盒与小小经营家！',
      portals: [
        { id: 'alchemy-lab', label: '⚗️ 魔法炼金实验室 (V6.5)', href: '../alchemy-lab/' },
        { id: 'voxel-sandbox', label: '🧱 立体方块沙盒', href: '../voxel-sandbox/' },
        { id: 'little-shop', label: '🏪 小小经营家', href: '../little-shop/' }
      ]
    },
    {
      id: 'sports-stadium',
      name: '阳光亲子体育场',
      icon: '⚽',
      x: -18, z: 28,
      color: '#16a34a', roof: '#ffce53',
      desc: '亲子运动会主场！同时汇聚知识赛车、拔河、口算竞技场与家庭联机！',
      portals: [
        { id: 'sports-meet', label: '⚽ 亲子运动会 (V6.6)', href: '../sports-meet/' },
        { id: 'knowledge-racing', label: '🏎️ 知识赛车', href: '../knowledge-racing/' },
        { id: 'tug-of-war', label: '🪢 亲子知识拔河', href: '../tug-of-war/' },
        { id: 'mental-arena', label: '⚡ 口算竞技场', href: '../mental-arena/' },
        { id: 'family-online', label: '📡 家庭联机对战', href: '../family-online/' },
        { id: 'meteor-quiz', label: '☄️ 知识流星雨', href: '../meteor-quiz/' }
      ]
    },
    {
      id: 'ocean-bay',
      name: '蔚蓝海底探险湾',
      icon: '🐠',
      x: 22, z: 28,
      color: '#0284c7', roof: '#7fe4cd',
      desc: '深海科考潜艇码头！连接海底大世界、我的学习小岛、精灵岛冒险与精灵生态！',
      portals: [
        { id: 'ocean-world', label: '🐠 海底大世界 (V6.7)', href: '../ocean-world/' },
        { id: 'my-island', label: '🏡 我的学习小岛', href: '../my-island/' },
        { id: 'island-adventure', label: '🏝️ 精灵岛冒险', href: '../island-adventure/' },
        { id: 'sprite-dex', label: '🐾 精灵捕捉与进化', href: '../sprite-dex/' },
        { id: 'spirit-autochess', label: '♟️ 精灵自走棋', href: '../spirit-autochess/' },
        { id: 'open-world', label: '🗺️ 经典 2D 开放世界 (保留旧入口)', href: '../open-world/' }
      ]
    },
    {
      id: 'arts-pavilion',
      name: '双语艺术音乐馆',
      icon: '🎹',
      x: 0, z: -30,
      color: '#db2777', roof: '#fbcfe8',
      desc: '绘本创作、音乐启蒙、英语口语冒险、单词大战与听写殿堂！',
      portals: [
        { id: 'ai-storybook', label: '📖 AI 绘本工坊', href: '../ai-storybook/' },
        { id: 'music-academy', label: '🎹 音乐启蒙学院', href: '../music-academy/' },
        { id: 'speaking-adventure', label: '🗣️ AI 英语口语冒险', href: '../speaking-adventure/' },
        { id: 'word-duel', label: '⚔️ 单词大战', href: '../word-duel/' },
        { id: 'word-dictation', label: '🎧 单词听写训练', href: '../word-dictation/' }
      ]
    },
    {
      id: 'starlight-peak',
      name: '星辰瞭望巅峰',
      icon: '🌟',
      x: 0, z: 32,
      color: '#eab308', roof: '#ffffff',
      desc: '俯瞰整个 3D 开放学习世界的最高观景台，实时汇聚全站 37 款玩法总成长！',
      portals: [
        { id: 'open-world-3d', label: '🌐 3D 开放学习世界（当前）', href: './' }
      ]
    }
  ];

  const NPCS = [
    { id: 'npc-aria', name: '星辰向导艾莉', icon: '🧑‍🚀', x: 3, z: 3, landmarkId: 'central-star-plaza', greeting: '欢迎来到 PlayLearn V7.0 3D 开放世界！每个地标都连着真实玩法，游玩归来建筑就会长高！' },
    { id: 'npc-leo', name: '地牢铁匠雷欧', icon: '⚒️', x: -21, z: -19, landmarkId: 'dungeon-citadel', greeting: '听说 3D 地牢每 5 层藏着强大 Boss！去挑战一次回来找我领锻造奖励吧！' },
    { id: 'npc-noah', name: '航天指挥官诺亚', icon: '👨‍🚀', x: 23, z: -21, landmarkId: 'space-observatory', greeting: '拼装一枚推重比大于 1.05 的火箭升空吧，我会为你记录星海航程！' },
    { id: 'npc-mozi', name: '文明史学家墨子', icon: '📜', x: -24, z: 10, landmarkId: 'civ-museum', greeting: '从原始篝火到生态科技城，每一次历史科技问答都在点亮文明火炬！' },
    { id: 'npc-coral', name: '深海博士蓝鲸', icon: '🤿', x: 19, z: 25, landmarkId: 'ocean-bay', greeting: '乘潜艇潜入 4000 米深渊扫描海洋生物，守护珊瑚礁生态吧！' },
    { id: 'npc-coach', name: '运动会裁判闪电', icon: '🏅', x: -15, z: 25, landmarkId: 'sports-stadium', greeting: '叫上爸爸妈妈一起来一场亲子足球、篮球或知识接力赛吧！' }
  ];

  const CROSS_GAME_QUESTS = [
    { id: 'q-dungeon', title: '勇闯 3D 地牢', desc: '进入《3D 地牢大冒险》体验战斗或数学强攻后返回 3D 世界结算', targetGame: 'dungeon-3d', landmarkId: 'dungeon-citadel', rewardCoins: 30, rewardXp: 40 },
    { id: 'q-space', title: '星海火箭试飞', desc: '进入《太空探索计划》发射火箭或探索木星卫星后返回结算', targetGame: 'space-explorer', landmarkId: 'space-observatory', rewardCoins: 30, rewardXp: 40 },
    { id: 'q-pet', title: '拜访 AI 萌宠伙伴', desc: '去《AI 萌宠伙伴》互动一次并查看学情推荐后返回结算', targetGame: 'ai-pet', landmarkId: 'central-star-plaza', rewardCoins: 25, rewardXp: 35 },
    { id: 'q-ocean', title: '深海生物发现', desc: '去《海底大世界》使用声呐扫描发现海洋生物后返回结算', targetGame: 'ocean-world', landmarkId: 'ocean-bay', rewardCoins: 30, rewardXp: 40 },
    { id: 'q-classic', title: '经典玩法回归', desc: '任意游玩《知识流星雨》或《立体方块沙盒》并答对/建造后返回结算', targetGame: 'meteor-quiz', landmarkId: 'sports-stadium', rewardCoins: 25, rewardXp: 35 }
  ];

  function terrainHeight(x, z) {
    const dist = Math.hypot(x, z);
    if (dist < 10) return 0; // 平坦中心广场
    const hill = Math.sin(x * 0.08) * Math.cos(z * 0.08) * 1.4;
    const peak = Math.max(0, 1 - Math.hypot(x, z - 32) / 14) * 3.8;
    return Number((hill + peak).toFixed(2));
  }

  function safeParse(raw) {
    try { return raw ? JSON.parse(raw) : null; } catch (_) { return null; }
  }

  class OpenWorld3DEngine {
    constructor(storage) {
      this.storage = storage !== undefined ? storage : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.saveData = this.loadSave();
      this.player = {
        x: this.saveData.playerPos.x || 0,
        y: terrainHeight(this.saveData.playerPos.x || 0, this.saveData.playerPos.z || 0),
        z: this.saveData.playerPos.z || 6,
        vy: 0,
        yaw: 0,
        onGround: true
      };
      this.timeIndex = TIME_PHASES.findIndex(t => t.id === this.saveData.timePhase);
      if (this.timeIndex < 0) this.timeIndex = 1;
      this.weatherIndex = WEATHERS.findIndex(w => w.id === this.saveData.weather);
      if (this.weatherIndex < 0) this.weatherIndex = 0;
    }

    getSaveKey() {
      return Profile && typeof Profile.getScopedStorageKey === 'function'
        ? Profile.getScopedStorageKey(this.storage, SAVE_KEY)
        : SAVE_KEY;
    }

    loadSave() {
      const fallback = Profile && typeof Profile.createEmptyOpenWorld3d === 'function'
        ? Profile.createEmptyOpenWorld3d()
        : {
            playerPos: { x: 0, y: 0, z: 6 },
            weather: 'sunny',
            timePhase: 'morning',
            discoveredLandmarks: ['central-star-plaza'],
            completedQuests: {},
            activeQuest: null,
            npcTalked: [],
            claimedRewards: {}
          };
      if (!this.storage || typeof this.storage.getItem !== 'function') return fallback;
      const parsed = safeParse(this.storage.getItem(this.getSaveKey()));
      if (!parsed || typeof parsed !== 'object') return fallback;
      return Object.assign(fallback, parsed, {
        playerPos: Object.assign({ x: 0, y: 0, z: 6 }, parsed.playerPos || {})
      });
    }

    persist() {
      this.saveData.playerPos = {
        x: Number(this.player.x.toFixed(2)),
        y: Number(this.player.y.toFixed(2)),
        z: Number(this.player.z.toFixed(2))
      };
      this.saveData.timePhase = TIME_PHASES[this.timeIndex].id;
      this.saveData.weather = WEATHERS[this.weatherIndex].id;
      if (this.storage && typeof this.storage.setItem === 'function') {
        try { this.storage.setItem(this.getSaveKey(), JSON.stringify(this.saveData)); } catch (_) {}
      }
      if (Profile && this.storage) {
        const prof = Profile.loadProfile(this.storage);
        prof.openWorld3d = Object.assign({}, this.saveData);
        Profile.saveProfile(this.storage, prof);
      }
    }

    readGameProgressScore(gameId) {
      if (!this.storage || !Profile) return 0;
      const prof = Profile.loadProfile(this.storage);
      let pts = (prof.gameStats && prof.gameStats[gameId] ? (Number(prof.gameStats[gameId].total) || 0) : 0) * 3;
      const readScoped = key => safeParse(this.storage.getItem(Profile.getScopedStorageKey(this.storage, key)));
      if (gameId === 'dungeon-3d') {
        const d = readScoped('playlearn-dungeon-3d-v1');
        if (d) pts += (d.bestFloor || 0) * 4 + (d.monstersDefeated || 0) * 2 + (d.chestsOpened || 0) * 3;
      } else if (gameId === 'space-explorer') {
        const s = readScoped('playlearn-space-explorer-v1');
        if (s) pts += (s.launches || 0) * 5 + (s.lunarLandings || 0) * 10 + (s.exploredMoons || []).length * 4;
      } else if (gameId === 'ai-pet') {
        const p = readScoped('playlearn-ai-pet-v1');
        if (p) pts += (p.interactionsCount || 0) * 3 + (p.level || 1) * 2;
      } else if (gameId === 'ai-diagnosis') {
        const dg = readScoped('playlearn-ai-diagnosis-v1');
        if (dg) pts += (dg.reportsGenerated || 0) * 4 + (dg.practiceCompleted || 0) * 8;
      } else if (gameId === 'civilization-history') {
        const cv = readScoped('playlearn-civilization-history-v1');
        if (cv) pts += (cv.eraIndex || 0) * 10 + (cv.unlockedTechs || []).length * 6;
      } else if (gameId === 'alchemy-lab') {
        const al = readScoped('playlearn-alchemy-lab-v1');
        if (al) pts += (al.discoveredRecipes || []).length * 5 + (al.experimentsCleared || []).length * 6;
      } else if (gameId === 'sports-meet') {
        const sm = readScoped('playlearn-sports-meet-v1');
        if (sm) pts += (sm.matchesPlayed || 0) * 6 + (sm.medals || []).length * 10;
      } else if (gameId === 'ocean-world') {
        const oc = readScoped('playlearn-ocean-world-v1');
        if (oc) pts += (oc.discovered || []).length * 4 + (oc.conservationCleared || []).length * 8;
      } else if (gameId === 'voxel-sandbox') {
        const vx = readScoped('playlearn-voxel-sandbox-v1');
        if (vx) pts += (vx.totalPlaced || 0);
      } else if (gameId === 'meteor-quiz') {
        const mq = readScoped('playlearn-meteor-save-v1');
        if (mq) pts += (mq.totalCleared || 0) * 2;
      }
      return pts;
    }

    evaluateWorld() {
      const landmarks = LANDMARKS.map(lm => {
        const realPoints = lm.portals.reduce((sum, p) => sum + this.readGameProgressScore(p.id), 0);
        const tier = realPoints >= 40 ? 3 : (realPoints >= 15 ? 2 : (realPoints >= 3 ? 1 : 0));
        return {
          ...lm,
          discovered: this.saveData.discoveredLandmarks.includes(lm.id),
          realPoints,
          tier
        };
      });
      const totalProsperity = landmarks.reduce((s, l) => s + l.realPoints, 0);
      const worldLevel = 1 + Math.floor(totalProsperity / 25);
      return {
        landmarks,
        discoveredCount: this.saveData.discoveredLandmarks.length,
        totalProsperity,
        worldLevel,
        timePhase: TIME_PHASES[this.timeIndex],
        weather: WEATHERS[this.weatherIndex],
        quests: CROSS_GAME_QUESTS.map(q => ({
          ...q,
          completed: Boolean(this.saveData.completedQuests[q.id]),
          isActive: Boolean(this.saveData.activeQuest && this.saveData.activeQuest.questId === q.id)
        }))
      };
    }

    cycleTimePhase() {
      this.timeIndex = (this.timeIndex + 1) % TIME_PHASES.length;
      this.persist();
      return TIME_PHASES[this.timeIndex];
    }

    cycleWeather() {
      this.weatherIndex = (this.weatherIndex + 1) % WEATHERS.length;
      this.persist();
      return WEATHERS[this.weatherIndex];
    }

    jump() {
      if (!this.player.onGround) return false;
      this.player.vy = 9.5;
      this.player.onGround = false;
      return true;
    }

    stepPhysics(dt, moveForward, moveRight, rotDelta) {
      const stepDt = Math.min(0.06, Math.max(0.001, Number(dt) || 0.016));
      if (rotDelta) this.player.yaw += rotDelta * stepDt;

      const speed = 13;
      const sinY = Math.sin(this.player.yaw);
      const cosY = Math.cos(this.player.yaw);
      const vx = (sinY * moveForward + cosY * moveRight) * speed;
      const vz = (-cosY * moveForward + sinY * moveRight) * speed;

      this.player.x = Math.max(-44, Math.min(44, this.player.x + vx * stepDt));
      this.player.z = Math.max(-44, Math.min(44, this.player.z + vz * stepDt));

      const groundY = terrainHeight(this.player.x, this.player.z);
      this.player.vy -= 24 * stepDt;
      this.player.y += this.player.vy * stepDt;
      if (this.player.y <= groundY) {
        this.player.y = groundY;
        this.player.vy = 0;
        this.player.onGround = true;
      }

      // 自动发现靠近的 3D 地标
      const newlyDiscovered = [];
      for (const lm of LANDMARKS) {
        if (Math.hypot(this.player.x - lm.x, this.player.z - lm.z) <= 10.5) {
          if (!this.saveData.discoveredLandmarks.includes(lm.id)) {
            this.saveData.discoveredLandmarks.push(lm.id);
            newlyDiscovered.push(lm);
            if (Profile && this.storage) {
              Profile.grantIslandCoins(this.storage, 10, `world3d:discover:${lm.id}`);
            }
          }
        }
      }
      if (newlyDiscovered.length > 0) this.persist();
      return { newlyDiscovered };
    }

    teleportToLandmark(landmarkId) {
      const lm = LANDMARKS.find(x => x.id === landmarkId);
      if (!lm) return { ok: false };
      this.player.x = lm.x;
      this.player.z = lm.z + 5;
      this.player.y = terrainHeight(this.player.x, this.player.z);
      if (!this.saveData.discoveredLandmarks.includes(lm.id)) {
        this.saveData.discoveredLandmarks.push(lm.id);
      }
      this.persist();
      return { ok: true, landmark: lm };
    }

    findNearestLandmark() {
      let best = LANDMARKS[0], bestD = Infinity;
      for (const lm of LANDMARKS) {
        const d = Math.hypot(this.player.x - lm.x, this.player.z - lm.z);
        if (d < bestD) { bestD = d; best = lm; }
      }
      return { landmark: best, dist: bestD };
    }

    talkToNearestNpc() {
      let best = null, bestD = 12;
      for (const n of NPCS) {
        const d = Math.hypot(this.player.x - n.x, this.player.z - n.z);
        if (d < bestD) { bestD = d; best = n; }
      }
      if (!best) return { ok: false, error: '附近没有 NPC，靠近任意地标旁的角色再按交互键！' };
      if (!this.saveData.npcTalked.includes(best.id)) {
        this.saveData.npcTalked.push(best.id);
        this.persist();
      }
      return { ok: true, npc: best };
    }

    // 跨游戏冒险任务：出发记录基线 -> 进入目标玩法 -> 返回时依据真实进度自动结算！
    startCrossGameQuest(questId) {
      const q = CROSS_GAME_QUESTS.find(x => x.id === questId);
      if (!q) return { ok: false, error: '未知任务' };
      const baseline = this.readGameProgressScore(q.targetGame);
      this.saveData.activeQuest = {
        questId: q.id,
        targetGame: q.targetGame,
        landmarkId: q.landmarkId,
        baselineScore: baseline,
        startedAt: Date.now()
      };
      this.persist();
      const lm = LANDMARKS.find(l => l.id === q.landmarkId);
      const portal = lm && lm.portals.find(p => p.id === q.targetGame);
      const baseHref = portal ? portal.href : `../${q.targetGame}/`;
      const sep = baseHref.includes('?') ? '&' : '?';
      return {
        ok: true,
        quest: q,
        launchHref: `${baseHref}${sep}from=world3d&zone=${encodeURIComponent(q.landmarkId)}&quest=${encodeURIComponent(q.id)}`
      };
    }

    settleReturnedExpedition(questIdOverride) {
      const active = this.saveData.activeQuest;
      const qId = questIdOverride || (active && active.questId);
      if (!qId) return { settled: false };
      const q = CROSS_GAME_QUESTS.find(x => x.id === qId);
      if (!q) return { settled: false };
      if (this.saveData.completedQuests[q.id]) {
        return { settled: true, duplicate: true, quest: q, message: `任务「${q.title}」此前已结算过，奖励不会重复发放。` };
      }

      const baseline = active && active.questId === q.id ? (Number(active.baselineScore) || 0) : 0;
      const nowScore = this.readGameProgressScore(q.targetGame);
      if (nowScore > baseline) {
        this.saveData.completedQuests[q.id] = { completedAt: Date.now(), delta: nowScore - baseline };
        this.saveData.activeQuest = null;
        if (Profile && this.storage) {
          Profile.grantIslandCoins(this.storage, q.rewardCoins, `world3d:quest:${q.id}`);
          const prof = Profile.loadProfile(this.storage);
          prof.growth.xp = (prof.growth.xp || 0) + q.rewardXp;
          Profile.saveProfile(this.storage, prof);
        }
        this.persist();
        return {
          settled: true,
          completed: true,
          duplicate: false,
          quest: q,
          message: `🏆 跨游戏冒险任务【${q.title}】结算成功！已核实真实游玩成果，奖励 🪙+${q.rewardCoins} 金币与 ⭐+${q.rewardXp} XP！`
        };
      }

      return {
        settled: false,
        completed: false,
        quest: q,
        message: `🧭 已返回 3D 开放世界！任务【${q.title}】尚需在目标玩法中完成一次有效互动/答题/探索后再返回结算哦！`
      };
    }
  }

  return {
    SAVE_KEY,
    WEATHERS,
    TIME_PHASES,
    LANDMARKS,
    NPCS,
    CROSS_GAME_QUESTS,
    terrainHeight,
    OpenWorld3DEngine
  };
});
