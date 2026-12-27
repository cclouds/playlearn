/* PlayLearn V4.0 · 学习冒险大世界引擎（五款原游戏统一地图 / 真实游玩驱动进度与解锁 / 角色养成） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Profile);
  } else {
    root.AdventureWorldEngine = factory(root.PlayLearnProfile).AdventureWorldEngine;
    root.AdventureWorldData = factory(root.PlayLearnProfile);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
  const HERO_CLASSES = [
    { id: 'explorer', name: '星光探险家', icon: '🧭', bonus: '全科均衡探索', color: '#6651ce' },
    { id: 'mage', name: '智星小法师', icon: '🧙', bonus: '擅长语文与科学推演', color: '#2b7de9' },
    { id: 'knight', name: '守护小骑士', icon: '🛡️', bonus: '擅长数学守城与逻辑', color: '#16766b' },
    { id: 'ranger', name: '词风小游侠', icon: '🏹', bonus: '擅长英语词锋与快刷', color: '#e67e22' }
  ];

  const GEAR_CATALOG = [
    { id: 'gear-block-shield', name: '方块守护盾', icon: '🛡️', desc: '通关方块防线第 1 关解锁', unlockNode: 'node-block-1' },
    { id: 'gear-island-compass', name: '精灵岛罗盘', icon: '🧭', desc: '通关精灵群岛第 1 关解锁', unlockNode: 'node-island-1' },
    { id: 'gear-chess-crown', name: '星灵羁绊冠', icon: '👑', desc: '通关星灵棋盘第 1 关解锁', unlockNode: 'node-chess-1' },
    { id: 'gear-meteor-visor', name: '流星激光镜', icon: '🕶️', desc: '通关流星观测站第 1 关解锁', unlockNode: 'node-meteor-1' },
    { id: 'gear-word-blade', name: '词锋星辰剑', icon: '⚔️', desc: '通关词锋峡谷第 1 关解锁', unlockNode: 'node-word-1' },
    { id: 'gear-grand-cape', name: '全域星辰披风', icon: '🌟', desc: '通关全部 5 大区域初阶关卡解锁', unlockNode: 'ALL_STAGE1' }
  ];

  // 五款原游戏融入统一冒险地图：每区 2 关，共 10 个地图节点
  const WORLD_NODES = [
    {
      id: 'node-block-1', regionId: 'block-academy', regionName: '方块防线', gameId: 'block-academy',
      gameName: '方块学园', icon: '🏰', title: '1-1 守城启程',
      desc: '前往《方块学园》完成至少 1 次答题补给或守城知识挑战。',
      href: '../block-academy/', x: 13, y: 72,
      requires: [],
      targetCorrect: 1, expeditionDelta: 1, starThresholds: [1, 3, 5],
      rewardXp: 35, rewardCoins: 30, rewardGear: 'gear-block-shield'
    },
    {
      id: 'node-block-2', regionId: 'block-academy', regionName: '方块防线', gameId: 'block-academy',
      gameName: '方块学园', icon: '🧱', title: '1-2 智慧堡垒',
      desc: '在《方块学园》累计答对 4 题，筑起坚不可摧的知识防线。',
      href: '../block-academy/', x: 22, y: 46,
      requires: ['node-block-1'],
      targetCorrect: 4, expeditionDelta: 2, starThresholds: [4, 6, 9],
      rewardXp: 55, rewardCoins: 45, rewardGear: null
    },
    {
      id: 'node-island-1', regionId: 'island-adventure', regionName: '精灵群岛', gameId: 'island-adventure',
      gameName: '精灵岛冒险', icon: '🏝️', title: '2-1 初登精灵岛',
      desc: '前往《精灵岛冒险》掷骰探险并答对至少 1 道学堂题。',
      href: '../island-adventure/', x: 35, y: 66,
      requires: ['node-block-1'],
      targetCorrect: 1, expeditionDelta: 1, starThresholds: [1, 3, 5],
      rewardXp: 35, rewardCoins: 30, rewardGear: 'gear-island-compass'
    },
    {
      id: 'node-island-2', regionId: 'island-adventure', regionName: '精灵群岛', gameId: 'island-adventure',
      gameName: '精灵岛冒险', icon: '🦋', title: '2-2 徽章试炼',
      desc: '在《精灵岛冒险》累计答对 4 题，收服更多学科精灵！',
      href: '../island-adventure/', x: 42, y: 36,
      requires: ['node-island-1'],
      targetCorrect: 4, expeditionDelta: 2, starThresholds: [4, 6, 9],
      rewardXp: 55, rewardCoins: 45, rewardGear: null
    },
    {
      id: 'node-chess-1', regionId: 'spirit-autochess', regionName: '星灵棋盘', gameId: 'spirit-autochess',
      gameName: '精灵自走棋', icon: '♟️', title: '3-1 棋盘招募令',
      desc: '前往《精灵自走棋》通过知识补给答对至少 1 题招募强力精灵。',
      href: '../spirit-autochess/', x: 54, y: 68,
      requires: ['node-island-1'],
      targetCorrect: 1, expeditionDelta: 1, starThresholds: [1, 3, 5],
      rewardXp: 40, rewardCoins: 35, rewardGear: 'gear-chess-crown'
    },
    {
      id: 'node-chess-2', regionId: 'spirit-autochess', regionName: '星灵棋盘', gameId: 'spirit-autochess',
      gameName: '精灵自走棋', icon: '⚡', title: '3-2 羁绊指挥官',
      desc: '在《精灵自走棋》累计答对 3 题，点亮高阶元素羁绊。',
      href: '../spirit-autochess/', x: 60, y: 38,
      requires: ['node-chess-1'],
      targetCorrect: 3, expeditionDelta: 2, starThresholds: [3, 5, 8],
      rewardXp: 60, rewardCoins: 50, rewardGear: null
    },
    {
      id: 'node-meteor-1', regionId: 'meteor-quiz', regionName: '流星观测站', gameId: 'meteor-quiz',
      gameName: '知识流星雨', icon: '☄️', title: '4-1 流星拦截战',
      desc: '前往《知识流星雨》击碎至少 2 颗知识流星！',
      href: '../meteor-quiz/', x: 72, y: 66,
      requires: ['node-chess-1'],
      targetCorrect: 2, expeditionDelta: 2, starThresholds: [2, 5, 8],
      rewardXp: 40, rewardCoins: 35, rewardGear: 'gear-meteor-visor'
    },
    {
      id: 'node-meteor-2', regionId: 'meteor-quiz', regionName: '流星观测站', gameId: 'meteor-quiz',
      gameName: '知识流星雨', icon: '🌈', title: '4-2 彩虹脉冲',
      desc: '在《知识流星雨》累计答对 6 题，守护星际基地。',
      href: '../meteor-quiz/', x: 76, y: 34,
      requires: ['node-meteor-1'],
      targetCorrect: 6, expeditionDelta: 4, starThresholds: [6, 10, 15],
      rewardXp: 65, rewardCoins: 55, rewardGear: null
    },
    {
      id: 'node-word-1', regionId: 'word-duel', regionName: '词锋峡谷', gameId: 'word-duel',
      gameName: '单词大战', icon: '⚔️', title: '5-1 词锋初试',
      desc: '前往《单词大战》答对至少 2 个分级核心词，解锁高能武器！',
      href: '../word-duel/', x: 88, y: 62,
      requires: ['node-meteor-1'],
      targetCorrect: 2, expeditionDelta: 2, starThresholds: [2, 6, 10],
      rewardXp: 45, rewardCoins: 40, rewardGear: 'gear-word-blade'
    },
    {
      id: 'node-word-2', regionId: 'word-duel', regionName: '词锋峡谷', gameId: 'word-duel',
      gameName: '单词大战', icon: '👑', title: '5-2 星辰词王',
      desc: '在《单词大战》累计答对 6 个词，征服学习冒险大世界最终关！',
      href: '../word-duel/', x: 90, y: 28,
      requires: ['node-word-1'],
      targetCorrect: 6, expeditionDelta: 4, starThresholds: [6, 12, 20],
      rewardXp: 80, rewardCoins: 70, rewardGear: null
    }
  ];

  const STAGE1_NODE_IDS = [
    'node-block-1', 'node-island-1', 'node-chess-1', 'node-meteor-1', 'node-word-1'
  ];

  function calcStars(correctCount, thresholds) {
    if (correctCount >= thresholds[2]) return 3;
    if (correctCount >= thresholds[1]) return 2;
    return 1;
  }

  class AdventureWorldEngine {
    constructor(opts) {
      const o = opts || {};
      this.storage = o.storage !== undefined
        ? o.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
    }

    getNodeById(nodeId) {
      return WORLD_NODES.find(n => n.id === nodeId) || null;
    }

    syncFromProfile(now) {
      const profile = Profile.loadProfile(this.storage, now);
      const aw = profile.adventureWorld || Profile.createEmptyAdventureWorld();
      profile.adventureWorld = aw;
      aw.completedNodes = aw.completedNodes || {};
      aw.unlockedGear = Array.isArray(aw.unlockedGear) ? aw.unlockedGear : [];
      aw.equippedGear = Array.isArray(aw.equippedGear) ? aw.equippedGear : [];
      aw.claimedChests = Array.isArray(aw.claimedChests) ? aw.claimedChests : [];
      profile.islandHome = profile.islandHome || Profile.createEmptyIslandHome();
      profile.islandHome.claimedRewards = profile.islandHome.claimedRewards || {};

      let changed = false;
      const newlyCompleted = [];
      let totalRewardXp = 0;
      let totalRewardCoins = 0;

      // 多轮评估以支持级联解锁（若玩家已有真实游玩记录，依次解锁相邻区域）
      for (let pass = 0; pass < WORLD_NODES.length; pass++) {
        let progressedThisPass = false;
        for (const node of WORLD_NODES) {
          const unlocked = node.requires.every(reqId => Boolean(aw.completedNodes[reqId]));
          if (!unlocked) continue;

          const gs = profile.gameStats && profile.gameStats[node.gameId]
            ? profile.gameStats[node.gameId]
            : { total: 0, correct: 0 };
          const totalCorrect = Number(gs.correct) || 0;

          let expeditionDone = false;
          if (aw.activeExpedition && aw.activeExpedition.nodeId === node.id) {
            const delta = totalCorrect - (Number(aw.activeExpedition.startCorrect) || 0);
            if (delta >= node.expeditionDelta) expeditionDone = true;
          }

          if (totalCorrect >= node.targetCorrect || expeditionDone) {
            const stars = calcStars(totalCorrect, node.starThresholds);
            const prev = aw.completedNodes[node.id];
            if (!prev) {
              aw.completedNodes[node.id] = {
                stars,
                completedAt: (now instanceof Date ? now : new Date()).getTime(),
                bestScore: totalCorrect
              };
              const rewardKey = `world-node:${node.id}`;
              if (!profile.islandHome.claimedRewards[rewardKey]) {
                profile.islandHome.claimedRewards[rewardKey] = true;
                profile.growth.xp = (profile.growth.xp || 0) + node.rewardXp;
                profile.growth.stars = (profile.growth.stars || 0) + 1;
                profile.islandHome.coins = (profile.islandHome.coins || 0) + node.rewardCoins;
                profile.islandHome.totalCoinsEarned = (profile.islandHome.totalCoinsEarned || 0) + node.rewardCoins;
                totalRewardXp += node.rewardXp;
                totalRewardCoins += node.rewardCoins;
              }
              if (node.rewardGear && !aw.unlockedGear.includes(node.rewardGear)) {
                aw.unlockedGear.push(node.rewardGear);
              }
              if (aw.activeExpedition && aw.activeExpedition.nodeId === node.id) {
                aw.activeExpedition = null;
              }
              newlyCompleted.push({ node, stars });
              changed = true;
              progressedThisPass = true;
            } else if (stars > prev.stars || totalCorrect > (prev.bestScore || 0)) {
              prev.stars = Math.max(prev.stars, stars);
              prev.bestScore = Math.max(prev.bestScore || 0, totalCorrect);
              if (aw.activeExpedition && aw.activeExpedition.nodeId === node.id && expeditionDone) {
                aw.activeExpedition = null;
              }
              changed = true;
            }
          }
        }
        if (!progressedThisPass) break;
      }

      // 若全部 5 大区域初阶关卡均完成，自动解锁「全域星辰披风」
      const allStage1Done = STAGE1_NODE_IDS.every(id => Boolean(aw.completedNodes[id]));
      if (allStage1Done && !aw.unlockedGear.includes('gear-grand-cape')) {
        aw.unlockedGear.push('gear-grand-cape');
        changed = true;
      }

      if (changed) {
        Profile.saveProfile(this.storage, profile);
      }

      return {
        newlyCompleted,
        totalRewardXp,
        totalRewardCoins,
        state: this.buildSnapshot(profile, now)
      };
    }

    buildSnapshot(profile, now) {
      const aw = profile.adventureWorld || Profile.createEmptyAdventureWorld();
      const growth = Profile.getGrowthProfile(this.storage, now);
      const { activeProfile } = Profile.listProfiles(this.storage);
      const heroClassDef = HERO_CLASSES.find(c => c.id === aw.heroClass) || HERO_CLASSES[0];

      const nodes = WORLD_NODES.map(node => {
        const completed = aw.completedNodes[node.id] || null;
        const unlocked = node.requires.every(reqId => Boolean(aw.completedNodes[reqId]));
        const gs = profile.gameStats && profile.gameStats[node.gameId]
          ? profile.gameStats[node.gameId]
          : { total: 0, correct: 0 };
        const currentCorrect = Number(gs.correct) || 0;
        const isActiveExpedition = Boolean(aw.activeExpedition && aw.activeExpedition.nodeId === node.id);
        return {
          ...node,
          unlocked,
          completed: Boolean(completed),
          stars: completed ? completed.stars : 0,
          currentCorrect,
          isActiveExpedition,
          launchUrl: `${node.href}?from=world&worldNode=${encodeURIComponent(node.id)}`
        };
      });

      const attributes = {
        chinese: 10 + (profile.stats?.chinese?.correct || 0) * 3,
        math: 10 + (profile.stats?.math?.correct || 0) * 3,
        english: 10 + (profile.stats?.english?.correct || 0) * 3,
        science: 10 + (profile.stats?.science?.correct || 0) * 3
      };

      const gear = GEAR_CATALOG.map(g => ({
        ...g,
        unlocked: (aw.unlockedGear || []).includes(g.id),
        equipped: (aw.equippedGear || []).includes(g.id)
      }));

      const totalStars = nodes.reduce((s, n) => s + n.stars, 0);
      const maxStars = nodes.length * 3;
      const completedCount = nodes.filter(n => n.completed).length;
      const stage1CompleteCount = STAGE1_NODE_IDS.filter(id => Boolean(aw.completedNodes[id])).length;
      const grandChestClaimed = (aw.claimedChests || []).includes('grand-stage1');

      return {
        hero: {
          name: aw.heroName || activeProfile.name || '小队长',
          avatar: activeProfile.avatar || '🧢',
          classId: heroClassDef.id,
          className: heroClassDef.name,
          classIcon: heroClassDef.icon,
          classBonus: heroClassDef.bonus,
          level: growth.level,
          title: growth.title,
          xp: growth.xp,
          xpToNext: growth.xpToNext,
          progressPct: growth.progressPct,
          stars: growth.stars,
          coins: profile.islandHome ? profile.islandHome.coins : 0,
          attributes
        },
        nodes,
        gear,
        totalStars,
        maxStars,
        completedCount,
        totalNodes: nodes.length,
        stage1CompleteCount,
        canClaimGrandChest: stage1CompleteCount >= STAGE1_NODE_IDS.length && !grandChestClaimed,
        grandChestClaimed,
        activeExpedition: aw.activeExpedition || null
      };
    }

    getState(now) {
      return this.syncFromProfile(now).state;
    }

    startExpedition(nodeId, now) {
      const node = this.getNodeById(nodeId);
      if (!node) return { ok: false, reason: '关卡不存在' };
      const profile = Profile.loadProfile(this.storage, now);
      const aw = profile.adventureWorld || Profile.createEmptyAdventureWorld();
      const unlocked = node.requires.every(reqId => Boolean(aw.completedNodes?.[reqId]));
      if (!unlocked) {
        return { ok: false, reason: '请先通关前置区域关卡，即可解锁此关！' };
      }
      const gs = profile.gameStats && profile.gameStats[node.gameId]
        ? profile.gameStats[node.gameId]
        : { total: 0, correct: 0 };
      aw.activeExpedition = {
        nodeId: node.id,
        gameId: node.gameId,
        nodeTitle: node.title,
        regionName: node.regionName,
        startCorrect: Number(gs.correct) || 0,
        startTotal: Number(gs.total) || 0,
        targetCorrect: node.targetCorrect,
        expeditionDelta: node.expeditionDelta,
        startedAt: (now instanceof Date ? now : new Date()).getTime()
      };
      profile.adventureWorld = aw;
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return {
        ok: true,
        expedition: aw.activeExpedition,
        launchUrl: `${node.href}?from=world&worldNode=${encodeURIComponent(node.id)}`
      };
    }

    setHeroClass(classId, now) {
      const def = HERO_CLASSES.find(c => c.id === classId);
      if (!def) return { ok: false, reason: '职业不存在' };
      const profile = Profile.loadProfile(this.storage, now);
      profile.adventureWorld = profile.adventureWorld || Profile.createEmptyAdventureWorld();
      profile.adventureWorld.heroClass = def.id;
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return { ok: true, heroClass: def };
    }

    toggleEquipGear(gearId, now) {
      const def = GEAR_CATALOG.find(g => g.id === gearId);
      if (!def) return { ok: false, reason: '装备不存在' };
      const profile = Profile.loadProfile(this.storage, now);
      const aw = profile.adventureWorld || Profile.createEmptyAdventureWorld();
      if (!(aw.unlockedGear || []).includes(gearId)) {
        return { ok: false, reason: `尚未解锁「${def.name}」：${def.desc}` };
      }
      aw.equippedGear = Array.isArray(aw.equippedGear) ? aw.equippedGear : [];
      const idx = aw.equippedGear.indexOf(gearId);
      if (idx >= 0) {
        aw.equippedGear.splice(idx, 1);
      } else {
        if (aw.equippedGear.length >= 3) {
          aw.equippedGear.shift();
        }
        aw.equippedGear.push(gearId);
      }
      profile.adventureWorld = aw;
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return { ok: true, equippedGear: aw.equippedGear.slice() };
    }

    claimGrandChest(now) {
      const profile = Profile.loadProfile(this.storage, now);
      const aw = profile.adventureWorld || Profile.createEmptyAdventureWorld();
      const allStage1Done = STAGE1_NODE_IDS.every(id => Boolean(aw.completedNodes?.[id]));
      if (!allStage1Done) {
        return { ok: false, reason: '通关全部 5 大区域的第 1 关后即可开启星辰总宝箱！' };
      }
      if ((aw.claimedChests || []).includes('grand-stage1')) {
        return { ok: false, duplicate: true, reason: '已经领取过星辰总宝箱啦！' };
      }
      aw.claimedChests = (aw.claimedChests || []).concat('grand-stage1');
      profile.growth.xp = (profile.growth.xp || 0) + 120;
      profile.growth.stars = (profile.growth.stars || 0) + 3;
      profile.islandHome = profile.islandHome || Profile.createEmptyIslandHome();
      profile.islandHome.coins = (profile.islandHome.coins || 0) + 100;
      profile.islandHome.totalCoinsEarned = (profile.islandHome.totalCoinsEarned || 0) + 100;
      profile.adventureWorld = aw;
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return { ok: true, xp: 120, stars: 3, coins: 100 };
    }
  }

  return {
    AdventureWorldEngine,
    HERO_CLASSES,
    GEAR_CATALOG,
    WORLD_NODES,
    STAGE1_NODE_IDS
  };
});
