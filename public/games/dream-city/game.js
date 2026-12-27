/* PlayLearn V6.0 · 我的梦想城市引擎（整合全部新旧游戏 / 真实学习与游戏成果推动 8 大城区建筑成长 / 城市建设装扮 / 返回联动） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const Sprites = require('../../shared/sprites-60.js');
    module.exports = factory(Profile, Sprites);
  } else {
    const api = factory(root.PlayLearnProfile, root.PlayLearnSprites60);
    root.DreamCityEngine = api.DreamCityEngine;
    root.DreamCityData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Sprites) {
  const SAVE_KEY = 'playlearn-dream-city-v1';

  const TIER_NAMES = ['规划蓝图', '初具规模', '繁荣城区', '梦幻地标'];

  const DISTRICTS = [
    {
      id: 'civic',
      name: '市政成长广场',
      icon: '🏛️',
      gx: 3, gy: 2,
      color: '#6651ce',
      roof: '#ffce53',
      desc: '城市的心脏！全站累计成长经验、每日打卡与每周挑战推动星辰市政厅不断拔节升空。',
      portals: [
        { id: 'ai-coach', label: '🎓 AI 私人学习教练', href: '../ai-coach/' },
        { id: 'weekly-challenge', label: '🏆 每周冒险挑战', href: '../weekly-challenge/' }
      ],
      computePoints(ctx) {
        const xp = Number(ctx.profile.growth && ctx.profile.growth.xp) || 0;
        const checkins = (ctx.profile.checkInDates || []).length;
        const totalAns = ['chinese', 'math', 'english', 'science'].reduce((s, k) => s + (ctx.profile.stats?.[k]?.correct || 0), 0);
        return Math.floor(xp / 25) + checkins * 4 + totalAns;
      }
    },
    {
      id: 'creator',
      name: '创意建筑工坊',
      icon: '🧱',
      gx: 1, gy: 1,
      color: '#e87a45',
      roof: '#ffd166',
      desc: '由《立体方块沙盒》的空间任务、作品方块与《方块学园》守城进度驱动成长！',
      portals: [
        { id: 'voxel-sandbox', label: '🧱 立体方块沙盒 (V5.1)', href: '../voxel-sandbox/' },
        { id: 'block-academy', label: '🛡️ 方块学园', href: '../block-academy/' }
      ],
      computePoints(ctx) {
        const vs = ctx.saves.voxelSandbox || {};
        const tasks = vs.completedTasks ? Object.keys(vs.completedTasks).length : 0;
        const placed = Number(vs.totalPlaced) || 0;
        const works = Array.isArray(vs.works) ? vs.works.length : 0;
        const ba = ctx.saves.blockAcademy || {};
        const baScore = ba.chapter ? (Number(ba.chapter) * 4 + (Number(ba.night) || 0)) : 0;
        const gs = (ctx.profile.gameStats?.['voxel-sandbox']?.correct || 0) + (ctx.profile.gameStats?.['block-academy']?.correct || 0);
        return tasks * 10 + Math.min(20, placed) + Math.max(0, works - 1) * 4 + baScore + gs * 2;
      }
    },
    {
      id: 'speedway',
      name: '知识极速赛道园',
      icon: '🏎️',
      gx: 5, gy: 1,
      color: '#e85d3f',
      roof: '#ffce53',
      desc: '由《知识赛车》完赛夺冠、错题修车改装与《知识流星雨》街机成绩共同推动！',
      portals: [
        { id: 'knowledge-racing', label: '🏎️ 知识赛车 (V5.2)', href: '../knowledge-racing/' },
        { id: 'meteor-quiz', label: '☄️ 知识流星雨', href: '../meteor-quiz/' }
      ],
      computePoints(ctx) {
        const kr = ctx.saves.knowledgeRacing || {};
        const races = Number(kr.racesFinished) || 0;
        const wins = Number(kr.wins) || 0;
        const repairs = Number(kr.totalRepairs) || 0;
        const mq = ctx.saves.meteorQuiz || {};
        const cleared = Number(mq.totalCleared) || 0;
        const gs = (ctx.profile.gameStats?.['knowledge-racing']?.correct || 0) + (ctx.profile.gameStats?.['meteor-quiz']?.correct || 0);
        return races * 8 + wins * 8 + repairs * 4 + Math.floor(cleared / 5) + gs * 2;
      }
    },
    {
      id: 'tech',
      name: '智慧科技园区',
      icon: '🤖',
      gx: 5, gy: 3,
      color: '#3ca3e8',
      roof: '#7fe4cd',
      desc: '由《少儿编程乐园》闯关星数、《科学实验室》徽章与《数学塔防》防线战绩驱动！',
      portals: [
        { id: 'coding-park', label: '🤖 少儿编程乐园 (V5.3)', href: '../coding-park/' },
        { id: 'science-lab', label: '🔬 科学实验室', href: '../science-lab/' },
        { id: 'math-td', label: '🏰 数学塔防', href: '../math-td/' }
      ],
      computePoints(ctx) {
        const cp = ctx.saves.codingPark || {};
        const stages = cp.clearedStages ? Object.keys(cp.clearedStages).length : 0;
        const stars = Number(cp.totalStars) || 0;
        const sci = ctx.profile.scienceLab && ctx.profile.scienceLab.completedExperiments
          ? Object.keys(ctx.profile.scienceLab.completedExperiments).length
          : 0;
        const mtd = ctx.saves.mathTd ? (Number(ctx.saves.mathTd.bestWave) || 0) : 0;
        return stages * 8 + stars * 2 + sci * 6 + mtd * 2;
      }
    },
    {
      id: 'culture',
      name: '九州文化博物园',
      icon: '🧭',
      gx: 1, gy: 3,
      color: '#16766b',
      roof: '#9ee8d6',
      desc: '由《中国地理探险》34 省区/城市/山河/名胜探索与《语文诗词江湖》吟诗成就驱动！',
      portals: [
        { id: 'china-geo', label: '🧭 中国地理探险 (V5.4)', href: '../china-geo/' },
        { id: 'poetry-jianghu', label: '📜 语文诗词江湖', href: '../poetry-jianghu/' }
      ],
      computePoints(ctx) {
        const cg = ctx.saves.chinaGeo || {};
        const p = Array.isArray(cg.masteredProvinces) ? cg.masteredProvinces.length : 0;
        const c = Array.isArray(cg.masteredCities) ? cg.masteredCities.length : 0;
        const n = Array.isArray(cg.masteredNature) ? cg.masteredNature.length : 0;
        const l = Array.isArray(cg.masteredLandmarks) ? cg.masteredLandmarks.length : 0;
        const pj = ctx.saves.poetryJianghu ? (Number(ctx.saves.poetryJianghu.totalSolved) || 0) : 0;
        return p * 3 + c * 4 + n * 5 + l * 5 + pj * 3;
      }
    },
    {
      id: 'arts',
      name: '绘本音乐艺术馆',
      icon: '📖',
      gx: 3, gy: 4,
      color: '#9b5de5',
      roof: '#ffb3c6',
      desc: '由《AI 绘本工坊》双语绘本、《音乐启蒙学院》原创乐曲与英语口语/单词战绩驱动！',
      portals: [
        { id: 'ai-storybook', label: '📖 AI 绘本工坊 (V5.6)', href: '../ai-storybook/' },
        { id: 'music-academy', label: '🎹 音乐启蒙学院 (V5.7)', href: '../music-academy/' },
        { id: 'speaking-adventure', label: '🗣️ 英语口语冒险', href: '../speaking-adventure/' },
        { id: 'word-duel', label: '⚔️ 单词大战', href: '../word-duel/' },
        { id: 'word-dictation', label: '🎧 单词听写', href: '../word-dictation/' }
      ],
      computePoints(ctx) {
        const sb = ctx.saves.aiStorybook || {};
        const books = Array.isArray(sb.books) ? sb.books.length : 0;
        const ma = ctx.saves.musicAcademy || {};
        const songs = Array.isArray(ma.compositions) ? ma.compositions.length : 0;
        const ear = Number(ma.earCorrect) || 0;
        const rhy = ma.rhythmCleared ? Object.keys(ma.rhythmCleared).length : 0;
        const eng = Number(ctx.profile.stats?.english?.correct) || 0;
        return books * 10 + songs * 8 + ear * 3 + rhy * 6 + Math.min(20, eng);
      }
    },
    {
      id: 'market',
      name: '阳光商业与竞技街',
      icon: '🏪',
      gx: 5, gy: 5,
      color: '#f59e0b',
      roof: '#ffe47a',
      desc: '由《小小经营家》店铺经营利润、《口算竞技场》极速/竖式/每日挑战与亲子拔河联机驱动！',
      portals: [
        { id: 'little-shop', label: '🏪 小小经营家 (V5.8)', href: '../little-shop/' },
        { id: 'mental-arena', label: '⚡ 口算竞技场 (V5.5)', href: '../mental-arena/' },
        { id: 'tug-of-war', label: '🪢 亲子知识拔河', href: '../tug-of-war/' },
        { id: 'family-online', label: '📡 家庭联机对战', href: '../family-online/' }
      ],
      computePoints(ctx) {
        const ls = ctx.saves.littleShop || {};
        const days = Math.max(0, (Number(ls.day) || 1) - 1);
        const served = Number(ls.customersServed) || 0;
        const ma = ctx.saves.mentalArena || {};
        const daily = ma.dailyCompleted ? Object.keys(ma.dailyCompleted).length : 0;
        const vert = Number(ma.verticalSolved) || 0;
        const best = Number(ma.bestSpeedScore) || 0;
        return days * 10 + served * 4 + daily * 10 + vert * 5 + Math.floor(best / 20);
      }
    },
    {
      id: 'harbor',
      name: '精灵生态岛港',
      icon: '🐾',
      gx: 1, gy: 5,
      color: '#2eb872',
      roof: '#a5d8ff',
      desc: '连接 60 只原创精灵图鉴、《我的学习小岛》、《精灵岛冒险》、《自走棋》与《开放世界》！',
      portals: [
        { id: 'sprite-dex', label: '🐾 精灵捕捉与进化', href: '../sprite-dex/' },
        { id: 'open-world', label: '🗺️ 开放式学习世界', href: '../open-world/' },
        { id: 'adventure-world', label: '🌍 学习冒险大世界', href: '../adventure-world/' },
        { id: 'my-island', label: '🏝️ 我的学习小岛', href: '../my-island/' },
        { id: 'island-adventure', label: '🎲 精灵岛冒险', href: '../island-adventure/' },
        { id: 'spirit-autochess', label: '♟️ 精灵自走棋', href: '../spirit-autochess/' }
      ],
      computePoints(ctx) {
        const owned = ctx.profile.spriteCodex && ctx.profile.spriteCodex.owned
          ? Object.keys(ctx.profile.spriteCodex.owned).length
          : 0;
        const owZones = ctx.profile.openWorld && Array.isArray(ctx.profile.openWorld.discoveredZones)
          ? ctx.profile.openWorld.discoveredZones.length
          : 1;
        const islandB = ctx.profile.islandHome && ctx.profile.islandHome.buildings
          ? Object.keys(ctx.profile.islandHome.buildings).length
          : 1;
        return owned * 6 + Math.max(0, owZones - 1) * 4 + Math.max(0, islandB - 1) * 5;
      }
    }
  ];

  const DECORATIONS = [
    { id: 'fountain', name: '音乐喷泉', icon: '⛲', cost: 20, prosperity: 12, gx: 3, gy: 0 },
    { id: 'ferris', name: '星光摩天轮', icon: '🎡', cost: 35, prosperity: 20, gx: 6, gy: 2 },
    { id: 'park', name: '樱花微风公园', icon: '🌸', cost: 18, prosperity: 10, gx: 0, gy: 2 },
    { id: 'balloon', name: '梦想热气球坪', icon: '🎈', cost: 30, prosperity: 16, gx: 3, gy: 5 },
    { id: 'bridge', name: '彩虹步行桥', icon: '🌈', cost: 25, prosperity: 14, gx: 2, gy: 2 },
    { id: 'observatory', name: '少年天文台', icon: '🔭', cost: 45, prosperity: 24, gx: 4, gy: 2 }
  ];

  const MILESTONES = [
    { id: 'city-first-tier', title: '🌱 梦想奠基者', desc: '任意 2 个城区达到 Lv.1 初具规模', check: s => s.districts.filter(d => d.tier >= 1).length >= 2, coins: 25, xp: 40 },
    { id: 'city-decorator', title: '🎨 城市美容师', desc: '使用学习金币建造至少 1 处城市景观装扮', check: s => s.decorations.length >= 1, coins: 20, xp: 30 },
    { id: 'city-prosper-80', title: '✨ 繁荣新星城', desc: '梦想城市总繁荣度达到 80', check: s => s.prosperity >= 80, coins: 40, xp: 60 },
    { id: 'city-all-active', title: '🏙️ 全域大市长', desc: '至少 5 个城区建筑拔地而起 (Lv.1+)', check: s => s.districts.filter(d => d.tier >= 1).length >= 5, coins: 60, xp: 100 }
  ];

  function readScopedJson(storage, baseKey) {
    if (!storage || typeof storage.getItem !== 'function') return null;
    try {
      const k = Profile.getScopedStorageKey(storage, baseKey);
      return JSON.parse(storage.getItem(k) || 'null');
    } catch (_) {
      return null;
    }
  }

  function createEmptySave() {
    return {
      version: 1,
      cityName: '星光梦想城',
      decorations: [],
      districtBoosts: {},
      claimedMilestones: {},
      visits: 0
    };
  }

  class DreamCityEngine {
    constructor(storage) {
      this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      this.saveData = this.load();
    }

    getScopedKey() {
      return Profile.getScopedStorageKey(this.storage, SAVE_KEY);
    }

    load() {
      if (!this.storage || typeof this.storage.getItem !== 'function') return createEmptySave();
      try {
        const raw = JSON.parse(this.storage.getItem(this.getScopedKey()) || 'null');
        const profile = Profile.loadProfile(this.storage);
        const pdc = profile.dreamCity || {};
        if (!raw || typeof raw !== 'object') {
          return {
            version: 1,
            cityName: pdc.cityName || '星光梦想城',
            decorations: Array.isArray(pdc.decorations) ? pdc.decorations.slice() : [],
            districtBoosts: pdc.districtUpgrades && typeof pdc.districtUpgrades === 'object' ? Object.assign({}, pdc.districtUpgrades) : {},
            claimedMilestones: pdc.claimedMilestones && typeof pdc.claimedMilestones === 'object' ? Object.assign({}, pdc.claimedMilestones) : {},
            visits: 0
          };
        }
        return {
          version: 1,
          cityName: String(raw.cityName || pdc.cityName || '星光梦想城').trim().slice(0, 16) || '星光梦想城',
          decorations: Array.isArray(raw.decorations) ? Array.from(new Set(raw.decorations)) : [],
          districtBoosts: raw.districtBoosts && typeof raw.districtBoosts === 'object' ? Object.assign({}, raw.districtBoosts) : {},
          claimedMilestones: raw.claimedMilestones && typeof raw.claimedMilestones === 'object' ? Object.assign({}, raw.claimedMilestones) : {},
          visits: Number(raw.visits) || 0
        };
      } catch (_) {
        return createEmptySave();
      }
    }

    save() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return false;
      try {
        this.storage.setItem(this.getScopedKey(), JSON.stringify(this.saveData));
        // 同步摘要到 profile.dreamCity 便于多设备合并与大厅展示
        const profile = Profile.loadProfile(this.storage);
        profile.dreamCity = {
          cityName: this.saveData.cityName,
          districtUpgrades: Object.assign({}, this.saveData.districtBoosts),
          decorations: this.saveData.decorations.slice(),
          claimedMilestones: Object.assign({}, this.saveData.claimedMilestones),
          lastVisitedAt: Date.now()
        };
        Profile.saveProfile(this.storage, profile);
        return true;
      } catch (_) {
        return false;
      }
    }

    renameCity(name) {
      const clean = String(name || '').trim().slice(0, 16);
      if (!clean) return { ok: false, error: '城市名称不能为空' };
      this.saveData.cityName = clean;
      this.save();
      return { ok: true, cityName: clean };
    }

    buildDecoration(decoId) {
      const def = DECORATIONS.find(d => d.id === decoId);
      if (!def) return { ok: false, error: '未知城市景观' };
      if (this.saveData.decorations.includes(decoId)) {
        return { ok: false, error: `「${def.name}」已经建成啦！` };
      }
      const spend = Profile.spendIslandCoins(this.storage, def.cost);
      if (!spend.ok) return { ok: false, error: spend.error || '学习金币不足', coins: spend.coins };
      this.saveData.decorations.push(decoId);
      this.save();
      return { ok: true, decoration: def, coins: spend.coins };
    }

    investDistrict(districtId) {
      const dist = DISTRICTS.find(d => d.id === districtId);
      if (!dist) return { ok: false, error: '未知城区' };
      const curBoost = Number(this.saveData.districtBoosts[districtId]) || 0;
      if (curBoost >= 3) return { ok: false, error: '该城区市政建设已满级，快去对应玩法继续成长吧！' };
      const cost = 15 + curBoost * 10;
      const spend = Profile.spendIslandCoins(this.storage, cost);
      if (!spend.ok) return { ok: false, error: spend.error || '学习金币不足' };
      this.saveData.districtBoosts[districtId] = curBoost + 1;
      this.save();
      return { ok: true, boostLevel: curBoost + 1, spent: cost, coins: spend.coins };
    }

    evaluateCity() {
      const profile = Profile.loadProfile(this.storage);
      const saves = {
        voxelSandbox: readScopedJson(this.storage, 'playlearn-voxel-sandbox-v1'),
        knowledgeRacing: readScopedJson(this.storage, 'playlearn-knowledge-racing-v1'),
        codingPark: readScopedJson(this.storage, 'playlearn-coding-park-v1'),
        chinaGeo: readScopedJson(this.storage, 'playlearn-china-geo-v1'),
        mentalArena: readScopedJson(this.storage, 'playlearn-mental-arena-v1'),
        aiStorybook: readScopedJson(this.storage, 'playlearn-ai-storybook-v1'),
        musicAcademy: readScopedJson(this.storage, 'playlearn-music-academy-v1'),
        littleShop: readScopedJson(this.storage, 'playlearn-little-shop-v1'),
        blockAcademy: readScopedJson(this.storage, 'playlearn-block-save-v1'),
        meteorQuiz: readScopedJson(this.storage, 'playlearn-meteor-save-v1'),
        mathTd: readScopedJson(this.storage, 'playlearn-math-td-save-v1'),
        poetryJianghu: readScopedJson(this.storage, 'playlearn-poetry-save-v1')
      };

      const ctx = { profile, saves };
      const districts = DISTRICTS.map(d => {
        const learningPoints = Math.max(0, Number(d.computePoints(ctx)) || 0);
        const boost = Number(this.saveData.districtBoosts[d.id]) || 0;
        const points = learningPoints + boost * 8;
        const tier = points >= 45 ? 3 : (points >= 20 ? 2 : (points >= 4 ? 1 : 0));
        const nextThreshold = tier === 0 ? 4 : (tier === 1 ? 20 : (tier === 2 ? 45 : 45));
        return {
          id: d.id,
          name: d.name,
          icon: d.icon,
          gx: d.gx,
          gy: d.gy,
          color: d.color,
          roof: d.roof,
          desc: d.desc,
          portals: d.portals,
          learningPoints,
          boost,
          points,
          tier,
          tierName: TIER_NAMES[tier],
          nextThreshold
        };
      });

      const decoProsperity = this.saveData.decorations.reduce((sum, id) => {
        const def = DECORATIONS.find(x => x.id === id);
        return sum + (def ? def.prosperity : 0);
      }, 0);
      const districtProsperity = districts.reduce((sum, d) => sum + d.points, 0);
      const prosperity = districtProsperity + decoProsperity;
      const cityLevel = 1 + Math.floor(prosperity / 35);
      const population = 120 + prosperity * 18;

      let partner = null;
      const codex = profile.spriteCodex || {};
      const pid = codex.activePartnerId || (codex.owned ? Object.keys(codex.owned)[0] : null);
      if (pid && codex.owned && codex.owned[pid] && Sprites && typeof Sprites.getSpriteById === 'function') {
        const def = Sprites.getSpriteById(pid);
        if (def) {
          const st = Sprites.getStageDisplay(def, codex.owned[pid].stage);
          partner = { name: st.name, emoji: st.emoji, level: codex.owned[pid].level };
        }
      }

      const snapshot = {
        cityName: this.saveData.cityName,
        cityLevel,
        prosperity,
        population,
        coins: (profile.islandHome && profile.islandHome.coins) || 0,
        districts,
        decorations: this.saveData.decorations.slice(),
        partner
      };

      snapshot.milestones = MILESTONES.map(m => ({
        id: m.id,
        title: m.title,
        desc: m.desc,
        coins: m.coins,
        xp: m.xp,
        done: Boolean(m.check(snapshot)),
        claimed: Boolean(this.saveData.claimedMilestones[m.id])
      }));

      return snapshot;
    }

    claimMilestone(milestoneId) {
      const def = MILESTONES.find(m => m.id === milestoneId);
      if (!def) return { ok: false, error: '未知城市里程碑' };
      const snap = this.evaluateCity();
      const target = snap.milestones.find(m => m.id === milestoneId);
      if (!target || !target.done) return { ok: false, error: '尚未达到该城市里程碑条件！' };
      if (this.saveData.claimedMilestones[milestoneId]) {
        return { ok: true, duplicate: true, addedCoins: 0, addedXp: 0 };
      }
      const reward = Profile.grantRewardOnce(this.storage, `dream-city-ms:${milestoneId}`, {
        coins: def.coins,
        xp: def.xp,
        stars: 1
      });
      this.saveData.claimedMilestones[milestoneId] = { claimedAt: Date.now() };
      this.save();
      return {
        ok: true,
        duplicate: Boolean(reward.duplicate),
        addedCoins: reward.addedCoins || 0,
        addedXp: reward.addedXp || 0
      };
    }
  }

  return {
    SAVE_KEY,
    TIER_NAMES,
    DISTRICTS,
    DECORATIONS,
    MILESTONES,
    DreamCityEngine
  };
});
