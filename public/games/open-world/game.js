/* PlayLearn V5.0 · 开放式学习世界引擎（自由地图探索 / NPC对话 / 剧情任务 / 精灵伙伴跟随 / 跨学科副本 / 整合全站进度） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const Questions = require('../../shared/questions.js');
    const Sprites = require('../../shared/sprites-60.js');
    module.exports = factory(Profile, Questions, Sprites);
  } else {
    const api = factory(root.PlayLearnProfile, root.PlayLearnQuestions, root.PlayLearnSprites60);
    root.OpenWorldEngine = api.OpenWorldEngine;
    root.OpenWorldData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Questions, Sprites) {
  const ZONES = [
    { id: 'central-plaza', name: '星辰中央广场', icon: '🏛️', x: 50, y: 52, color: '#6651ce', portalHref: '../ai-coach/', portalLabel: '拜访 AI 私人学习教练', desc: '开放世界的中心起点，连接四方知识王国与每周挑战。' },
    { id: 'sprite-valley', name: '精灵栖息谷', icon: '🐾', x: 22, y: 30, color: '#2eb872', portalHref: '../sprite-dex/', portalLabel: '进入 60 精灵捕捉与进化', desc: '60 只原创学科精灵栖息于此，答对问题即可结伴同行。' },
    { id: 'math-bastion', name: '算术塔防城', icon: '🏰', x: 78, y: 28, color: '#d9532f', portalHref: '../math-td/', portalLabel: '进入数学塔防防线', desc: '用加减、乘除、分数与几何构筑坚不可摧的数字长城。' },
    { id: 'poetry-pavilion', name: '诗词竹林亭', icon: '📜', x: 20, y: 74, color: '#b83b3b', portalHref: '../poetry-jianghu/', portalLabel: '进入语文诗词江湖', desc: '青竹摇曳的江湖诗亭，飞花令与成语高手云集。' },
    { id: 'global-port', name: '环球口语港', icon: '✈️', x: 80, y: 74, color: '#1e78c8', portalHref: '../speaking-adventure/', portalLabel: '开启 AI 英语口语冒险', desc: '扬帆远航五大国际都市，用英语自信交流闯关。' },
    { id: 'science-tower', name: '奇趣科学塔', icon: '🔬', x: 50, y: 18, color: '#8a4ec7', portalHref: '../science-lab/', portalLabel: '进入科学实验室', desc: '点亮并联电路、分光彩虹、探索杠杆浮力与太阳系月相。' },
    { id: 'home-coast', name: '家园海岸线', icon: '🏝️', x: 50, y: 84, color: '#16766b', portalHref: '../my-island/', portalLabel: '返回我的学习小岛', desc: '眺望冒险大世界与温馨学习小岛，展示每周限定装扮。' },
    { id: 'dungeon-citadel', name: '星穹跨学科圣殿', icon: '🌌', x: 88, y: 50, color: '#f59e0b', portalHref: '#dungeon-section', portalLabel: '挑战跨学科联战副本', desc: '汇聚语数英科四科精华的星穹副本，带上精灵伙伴一起挑战！' }
  ];

  const NPCS = [
    {
      id: 'npc-elder', name: '星尘村长', emoji: '🧙‍♂️', zoneId: 'central-plaza', x: 46, y: 48,
      greeting: '欢迎来到 PlayLearn V5.0 开放式学习世界！你可以自由在地图上漫步，探索 8 大知识区域，也可以随时进入任何学习玩法。',
      questId: 'quest-welcome'
    },
    {
      id: 'npc-bamboo', name: '诗侠青竹', emoji: '🎋', zoneId: 'poetry-pavilion', x: 25, y: 70,
      greeting: '这位小侠风采不凡！去诗词竹林答对语文题目，或在星穹圣殿通过文理初试副本，我便赠你诗词宝箱！',
      questId: 'quest-poetry'
    },
    {
      id: 'npc-calc', name: '指挥官阿算', emoji: '🛡️', zoneId: 'math-bastion', x: 74, y: 32,
      greeting: '算术塔防城正需要智慧总司令！累计答对 3 道数学题，就能巩固防线并领取指挥官勋赏！',
      questId: 'quest-math'
    },
    {
      id: 'npc-sprite', name: '驯灵师小岚', emoji: '🦊', zoneId: 'sprite-valley', x: 26, y: 34,
      greeting: '快去精灵栖息谷收服一只原创精灵并设为跟随伙伴吧！它会在整个开放世界中一直跟着你哦！',
      questId: 'quest-sprite'
    },
    {
      id: 'npc-doc', name: '电光博士', emoji: '🔬', zoneId: 'science-tower', x: 54, y: 22,
      greeting: '科学不止在书本里，更在亲手实验中！去奇趣科学塔点亮至少 1 枚实验徽章，再来找我领星光奖励！',
      questId: 'quest-science'
    }
  ];

  const DUNGEONS = [
    {
      id: 'dung-lit-math',
      name: '🌿🔥 文理初试副本',
      desc: '语文 + 数学 4 关连战，考验诗词与算术双修实力',
      subjects: ['chinese', 'math', 'chinese', 'math'],
      bossName: '文理双面守卫',
      bossEmoji: '🗿',
      rewardXp: 60,
      rewardCoins: 45
    },
    {
      id: 'dung-eng-sci',
      name: '💧⚡ 环球星光副本',
      desc: '英语 + 科学 4 关连战，穿越大洋与星际实验室',
      subjects: ['english', 'science', 'english', 'science'],
      bossName: '星海实验巨像',
      bossEmoji: '🤖',
      rewardXp: 70,
      rewardCoins: 55
    },
    {
      id: 'dung-grand-v5',
      name: '🌟 星穹全科终极副本',
      desc: '语 / 数 / 英 / 科四科融合 Boss 战，发挥精灵伙伴属性加成！',
      subjects: ['chinese', 'math', 'english', 'science'],
      bossName: '全知星穹巨龙',
      bossEmoji: '🐉',
      rewardXp: 100,
      rewardCoins: 80
    }
  ];

  function ensureOpenWorld(profile) {
    if (!profile.openWorld || typeof profile.openWorld !== 'object') {
      profile.openWorld = Profile.createEmptyOpenWorld();
    }
    const ow = profile.openWorld;
    ow.playerPos = ow.playerPos || { x: 50, y: 52 };
    ow.discoveredZones = Array.isArray(ow.discoveredZones) && ow.discoveredZones.length > 0
      ? ow.discoveredZones
      : ['central-plaza'];
    ow.completedQuests = ow.completedQuests || {};
    ow.npcTalked = Array.isArray(ow.npcTalked) ? ow.npcTalked : [];
    ow.dungeonClears = ow.dungeonClears || {};
    ow.claimedWorldRewards = ow.claimedWorldRewards || {};
    return ow;
  }

  function evaluateQuests(profile) {
    const ow = ensureOpenWorld(profile);
    const spriteCount = profile.spriteCodex && profile.spriteCodex.owned ? Object.keys(profile.spriteCodex.owned).length : 0;
    const sciCount = profile.scienceLab && profile.scienceLab.completedExperiments ? Object.keys(profile.scienceLab.completedExperiments).length : 0;
    const chCorrect = Number(profile.stats?.chinese?.correct) || 0;
    const maCorrect = Number(profile.stats?.math?.correct) || 0;
    const totalClears = Object.keys(ow.dungeonClears || {}).length;

    const defs = [
      {
        id: 'quest-welcome',
        npcId: 'npc-elder',
        title: '初探开放世界',
        desc: '在地图上自由探索，发现至少 3 个知识区域',
        current: ow.discoveredZones.length,
        target: 3,
        rewardXp: 40,
        rewardCoins: 30
      },
      {
        id: 'quest-sprite',
        npcId: 'npc-sprite',
        title: '结识精灵伙伴',
        desc: '在 V4.1 精灵图鉴中至少收服 1 只学科精灵',
        current: spriteCount,
        target: 1,
        rewardXp: 50,
        rewardCoins: 35
      },
      {
        id: 'quest-poetry',
        npcId: 'npc-bamboo',
        title: '竹林诗侠试炼',
        desc: '跨游戏累计答对 3 道语文题（诗词江湖/副本/任意游戏均可）',
        current: chCorrect,
        target: 3,
        rewardXp: 50,
        rewardCoins: 35
      },
      {
        id: 'quest-math',
        npcId: 'npc-calc',
        title: '算术长城之光',
        desc: '跨游戏累计答对 3 道数学题（数学塔防/副本/任意游戏均可）',
        current: maCorrect,
        target: 3,
        rewardXp: 50,
        rewardCoins: 35
      },
      {
        id: 'quest-science',
        npcId: 'npc-doc',
        title: '点亮科学星辉',
        desc: '在 V4.7 科学实验室完成 1 项实验或通关 1 次跨学科副本',
        current: sciCount + totalClears,
        target: 1,
        rewardXp: 60,
        rewardCoins: 45
      }
    ];

    return defs.map(q => {
      const clamped = Math.min(q.target, q.current);
      const done = clamped >= q.target;
      const claimed = Boolean(ow.completedQuests[q.id]);
      return { ...q, current: clamped, done, claimed };
    });
  }

  class OpenWorldEngine {
    constructor(opts) {
      const o = opts || {};
      this.rng = o.rng || Math.random;
      this.storage = o.storage !== undefined
        ? o.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.activeDungeon = null;
      this.activeNpc = null;
      this.seq = 0;
    }

    getState(now) {
      const profile = Profile.loadProfile(this.storage, now);
      const ow = ensureOpenWorld(profile);
      const growth = Profile.getGrowthProfile(this.storage, now);
      const { activeProfile } = Profile.listProfiles(this.storage);
      const quests = evaluateQuests(profile);

      // 整合 V4.1 精灵伙伴
      let partner = null;
      if (profile.spriteCodex && profile.spriteCodex.activePartnerId && profile.spriteCodex.owned[profile.spriteCodex.activePartnerId]) {
        const entry = profile.spriteCodex.owned[profile.spriteCodex.activePartnerId];
        const def = Sprites.getSpriteById(entry.id);
        if (def) {
          const st = Sprites.getStageDisplay(def, entry.stage);
          partner = {
            id: def.id,
            name: st.name,
            emoji: st.emoji,
            subject: def.subject,
            level: entry.level,
            skillName: def.skillName
          };
        }
      }

      // 整合 V4.8 限定装扮
      const outfitId = profile.weeklyChallenge ? profile.weeklyChallenge.equippedOutfit : null;

      // 整合 V4.0 冒险大世界 + V3.2 小岛 + V4.7 科学实验室总进度
      const integratedProgress = {
        heroLevel: growth.level,
        heroTitle: growth.title,
        xp: growth.xp,
        coins: profile.islandHome ? profile.islandHome.coins : 0,
        spritesOwned: profile.spriteCodex ? Object.keys(profile.spriteCodex.owned || {}).length : 0,
        worldNodesCleared: profile.adventureWorld ? Object.keys(profile.adventureWorld.completedNodes || {}).length : 0,
        scienceExperiments: profile.scienceLab ? Object.keys(profile.scienceLab.completedExperiments || {}).length : 0,
        speakingScenes: profile.speakingProgress ? Object.keys(profile.speakingProgress.scenesCleared || {}).length : 0,
        dungeonsCleared: Object.keys(ow.dungeonClears || {}).length
      };

      const zones = ZONES.map(z => ({
        ...z,
        discovered: ow.discoveredZones.includes(z.id)
      }));

      const npcs = NPCS.map(n => ({
        ...n,
        talked: ow.npcTalked.includes(n.id),
        quest: quests.find(q => q.id === n.questId) || null
      }));

      const dungeons = DUNGEONS.map(d => ({
        ...d,
        clears: Number(ow.dungeonClears[d.id]) || 0
      }));

      return {
        playerName: activeProfile.name || '小队长',
        playerAvatar: activeProfile.avatar || '🧢',
        outfitId,
        playerPos: { ...ow.playerPos },
        partner,
        zones,
        npcs,
        quests,
        dungeons,
        integratedProgress,
        activeDungeon: this.activeDungeon,
        activeNpc: this.activeNpc
      };
    }

    moveTo(x, y, now) {
      const nx = Math.max(6, Math.min(94, Number(x) || 50));
      const ny = Math.max(8, Math.min(92, Number(y) || 52));
      const profile = Profile.loadProfile(this.storage, now);
      const ow = ensureOpenWorld(profile);
      ow.playerPos = { x: Math.round(nx), y: Math.round(ny) };

      const newlyDiscovered = [];
      let nearZone = null;
      for (const z of ZONES) {
        const dist = Math.hypot(z.x - nx, z.y - ny);
        if (dist <= 16) {
          nearZone = z;
          if (!ow.discoveredZones.includes(z.id)) {
            ow.discoveredZones.push(z.id);
            newlyDiscovered.push(z);
          }
        }
      }

      let nearNpc = null;
      for (const n of NPCS) {
        if (Math.hypot(n.x - nx, n.y - ny) <= 13) {
          nearNpc = n;
          break;
        }
      }

      Profile.saveProfile(this.storage, profile);
      return { ok: true, pos: ow.playerPos, nearZone, nearNpc, newlyDiscovered };
    }

    talkToNpc(npcId, now) {
      const npc = NPCS.find(n => n.id === npcId);
      if (!npc) return { ok: false, reason: '找不到该 NPC' };
      const profile = Profile.loadProfile(this.storage, now);
      const ow = ensureOpenWorld(profile);
      if (!ow.npcTalked.includes(npc.id)) ow.npcTalked.push(npc.id);
      ow.playerPos = { x: npc.x, y: npc.y };
      if (!ow.discoveredZones.includes(npc.zoneId)) ow.discoveredZones.push(npc.zoneId);
      Profile.saveProfile(this.storage, profile);
      const quest = evaluateQuests(profile).find(q => q.id === npc.questId) || null;
      this.activeNpc = { ...npc, quest };
      return { ok: true, npc: this.activeNpc };
    }

    claimQuestReward(questId, now) {
      const profile = Profile.loadProfile(this.storage, now);
      const ow = ensureOpenWorld(profile);
      const quest = evaluateQuests(profile).find(q => q.id === questId);
      if (!quest) return { ok: false, reason: '任务不存在' };
      if (!quest.done) return { ok: false, reason: `任务尚未完成（${quest.current}/${quest.target}）` };
      if (ow.completedQuests[questId]) return { ok: false, duplicate: true, reason: '该剧情任务奖励已领取！' };

      ow.completedQuests[questId] = { claimedAt: (now instanceof Date ? now : new Date()).getTime() };
      profile.growth.xp = (profile.growth.xp || 0) + quest.rewardXp;
      profile.islandHome.coins = (profile.islandHome.coins || 0) + quest.rewardCoins;
      profile.islandHome.totalCoinsEarned = (profile.islandHome.totalCoinsEarned || 0) + quest.rewardCoins;
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return { ok: true, xp: quest.rewardXp, coins: quest.rewardCoins, quest };
    }

    startDungeon(dungeonId, now) {
      const def = DUNGEONS.find(d => d.id === dungeonId);
      if (!def) return { ok: false, reason: '副本不存在' };
      const enabledPacks = Profile.getEnabledPacks(this.storage, now);
      const customQuestions = Profile.getCustomQuestions(this.storage, null, now);
      const used = [];
      const rounds = def.subjects.map(subj => {
        const q = Questions.pickQuestion(subj, {
          rng: this.rng,
          storage: this.storage,
          enabledPacks,
          customQuestions,
          recentIds: used,
          now
        });
        used.push(q.id);
        return q;
      });
      this.activeDungeon = {
        dungeon: def,
        rounds,
        index: 0,
        bossMaxHp: rounds.length * 30,
        bossHp: rounds.length * 30,
        playerShield: 3,
        correctCount: 0,
        status: 'fighting', // fighting | victory | defeat
        log: [`🌌 进入【${def.name}】！迎战 ${def.bossEmoji} ${def.bossName}！`]
      };
      return { ok: true, activeDungeon: this.activeDungeon };
    }

    submitDungeonAnswer(optionIndex, now) {
      const ad = this.activeDungeon;
      if (!ad || ad.status !== 'fighting') return { ok: false, reason: '当前没有进行中的副本战斗' };
      const q = ad.rounds[ad.index];
      const correct = optionIndex === q.answer;
      this.seq += 1;

      Profile.recordAnswer(this.storage, {
        question: q,
        isCorrect: correct,
        isFirstAttempt: true,
        rewardId: `open-world-dung:${Date.now()}:${this.seq}:${q.id}`,
        game: 'open-world',
        now
      });

      // 检查精灵伙伴是否同属性助战加成
      const profile = Profile.loadProfile(this.storage, now);
      let partnerBonus = 0;
      if (profile.spriteCodex && profile.spriteCodex.activePartnerId) {
        const pDef = Sprites.getSpriteById(profile.spriteCodex.activePartnerId);
        if (pDef && pDef.subject === q.subject) partnerBonus = 10;
      }

      if (correct) {
        const dmg = 30 + partnerBonus;
        ad.bossHp = Math.max(0, ad.bossHp - dmg);
        ad.correctCount += 1;
        ad.log.unshift(`✅ 答对命中 Boss -${dmg} HP${partnerBonus ? '（精灵伙伴同属性助战 +10！）' : '！'}`);
      } else {
        ad.playerShield = Math.max(0, ad.playerShield - 1);
        ad.log.unshift(`❌ 答错损失 1 点护盾（剩余 ${ad.playerShield}）。解析：${q.explain}`);
      }

      ad.index += 1;
      if (ad.bossHp <= 0 || ad.index >= ad.rounds.length) {
        if (ad.playerShield > 0 && ad.correctCount >= Math.ceil(ad.rounds.length * 0.5)) {
          ad.status = 'victory';
          const ow = ensureOpenWorld(profile);
          ow.dungeonClears[ad.dungeon.id] = (Number(ow.dungeonClears[ad.dungeon.id]) || 0) + 1;
          const rewardKey = `ow-dung-first:${ad.dungeon.id}`;
          const firstClear = !ow.claimedWorldRewards[rewardKey];
          if (firstClear) {
            ow.claimedWorldRewards[rewardKey] = true;
            profile.growth.xp = (profile.growth.xp || 0) + ad.dungeon.rewardXp;
            profile.islandHome.coins = (profile.islandHome.coins || 0) + ad.dungeon.rewardCoins;
            profile.islandHome.totalCoinsEarned = (profile.islandHome.totalCoinsEarned || 0) + ad.dungeon.rewardCoins;
          }
          Profile.saveProfile(this.storage, profile);
          ad.log.unshift(`🏆 通关【${ad.dungeon.name}】！${firstClear ? `首通奖励 +${ad.dungeon.rewardXp} XP & +${ad.dungeon.rewardCoins} 金币！` : '再次通关锻炼成功！'}`);
        } else {
          ad.status = 'defeat';
          ad.log.unshift('💔 护盾耗尽或答对数不足，重整旗鼓再战副本吧！');
        }
      }

      return { ok: true, correct, explain: q.explain, activeDungeon: ad };
    }
  }

  return { ZONES, NPCS, DUNGEONS, OpenWorldEngine };
});
