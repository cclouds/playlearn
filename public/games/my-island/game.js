/* PlayLearn V3.2 · 我的学习小岛引擎（答题赚金币 / 建设家园 / 养宠物 / 解锁建筑 / 幂等防重复奖励） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const Questions = require('../../shared/questions.js');
    module.exports = factory(Profile, Questions);
  } else {
    root.MyIslandEngine = factory(root.PlayLearnProfile, root.PlayLearnQuestions).MyIslandEngine;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Questions) {
  const BUILDINGS = [
    {
      id: 'cottage', name: '知识小屋', icon: '🏡', maxLevel: 3,
      costs: [0, 40, 90], desc: '小岛的温馨起点，升级后家园更宽敞。',
      slot: { x: 46, y: 54 }
    },
    {
      id: 'library', name: '魔法书屋', icon: '📚', maxLevel: 3,
      costs: [35, 65, 110], desc: '收藏语文古诗与百科图鉴的书香小馆。',
      slot: { x: 22, y: 46 }
    },
    {
      id: 'orchard', name: '智慧果园', icon: '🌳', maxLevel: 3,
      costs: [45, 75, 120], desc: '种满苹果与星光果树，给宠物提供美味零食。',
      slot: { x: 74, y: 48 }
    },
    {
      id: 'observatory', name: '星空天文台', icon: '🔭', maxLevel: 3,
      costs: [60, 95, 150], desc: '观测数学星河与科学星座的瞭望高塔。',
      slot: { x: 64, y: 24 }
    },
    {
      id: 'ferris', name: '彩虹摩天轮', icon: '🎡', maxLevel: 3,
      costs: [80, 120, 180], desc: '小岛最受欢迎的乐园地标，旋转带来好心情！',
      slot: { x: 28, y: 22 }
    },
    {
      id: 'monument', name: '荣耀纪念碑', icon: '🏛️', maxLevel: 3,
      costs: [100, 150, 220], desc: '铭刻每日打卡与跨游戏成就的传奇丰碑。',
      slot: { x: 48, y: 20 }
    }
  ];

  const PETS = [
    {
      id: 'cat-scroll', name: '书卷小猫', icon: '🐱', evolvedIcon: '🦁',
      cost: 25, trait: '最爱听古诗朗读', foodIcon: '🐟'
    },
    {
      id: 'fox-math', name: '算术小狐', icon: '🦊', evolvedIcon: '🌟',
      cost: 35, trait: '口算速度飞快', foodIcon: '🍇'
    },
    {
      id: 'owl-word', name: '单词猫头鹰', icon: '🦉', evolvedIcon: '🦅',
      cost: 40, trait: '每天陪你背单词', foodIcon: '🫐'
    },
    {
      id: 'panda-star', name: '乐学熊猫', icon: '🐼', evolvedIcon: '👑',
      cost: 55, trait: '最会鼓励坚持打卡', foodIcon: '🎋'
    },
    {
      id: 'dragon-sci', name: '科学小龙', icon: '🐲', evolvedIcon: '🐉',
      cost: 75, trait: '探索自然与宇宙奥秘', foodIcon: '⚡'
    }
  ];

  const DECORATIONS = [
    { id: 'rainbow', name: '晴空彩虹', icon: '🌈', cost: 20, slot: { x: 48, y: 8 } },
    { id: 'flowers', name: '向日葵花田', icon: '🌻', cost: 20, slot: { x: 18, y: 72 } },
    { id: 'pond', name: '锦鲤许愿池', icon: '⛲', cost: 30, slot: { x: 78, y: 72 } },
    { id: 'balloon', name: '知识热气球', icon: '🎈', cost: 35, slot: { x: 84, y: 20 } }
  ];

  const FEED_COST = 10;

  function formatDateKey(now) {
    const d = now instanceof Date ? now : new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  class MyIslandEngine {
    constructor(opts) {
      const o = opts || {};
      this.rng = o.rng || Math.random;
      this.storage = o.storage !== undefined
        ? o.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.activeQuiz = null;
      this.recentQuestionIds = [];
      this.quizSeq = 0;
    }

    getState(now) {
      const profile = Profile.loadProfile(this.storage, now);
      const ih = profile.islandHome || Profile.createEmptyIslandHome();
      const buildings = BUILDINGS.map(b => {
        const level = Number(ih.buildings?.[b.id]) || 0;
        const unlocked = level > 0;
        const nextCost = level < b.maxLevel ? b.costs[level] : null;
        return { ...b, level, unlocked, nextCost, isMax: level >= b.maxLevel };
      });
      const pets = PETS.map(def => {
        const owned = (ih.pets || []).find(p => p.id === def.id) || null;
        const level = owned ? owned.level : 0;
        const displayIcon = owned && level >= 3 ? def.evolvedIcon : def.icon;
        const stageLabel = !owned ? '未领养' : (level >= 5 ? '超级伙伴' : (level >= 3 ? '进化形态' : '成长幼崽'));
        return {
          ...def,
          owned: Boolean(owned),
          level,
          exp: owned ? owned.exp : 0,
          mood: owned ? owned.mood : 0,
          fedToday: owned ? owned.fedToday : '',
          displayIcon,
          stageLabel
        };
      });
      const decorations = DECORATIONS.map(d => ({
        ...d,
        owned: (ih.decorations || []).includes(d.id)
      }));
      const prosperity = buildings.reduce((sum, b) => sum + b.level * 25, 0)
        + pets.filter(p => p.owned).reduce((sum, p) => sum + p.level * 15, 0)
        + decorations.filter(d => d.owned).length * 10;

      return {
        coins: ih.coins || 0,
        totalCoinsEarned: ih.totalCoinsEarned || 0,
        prosperity,
        buildings,
        pets,
        decorations,
        unlockedBuildingCount: buildings.filter(b => b.unlocked).length,
        ownedPetCount: pets.filter(p => p.owned).length
      };
    }

    upgradeBuilding(buildingId, now) {
      const def = BUILDINGS.find(b => b.id === buildingId);
      if (!def) return { ok: false, reason: '建筑不存在' };
      const profile = Profile.loadProfile(this.storage, now);
      const ih = profile.islandHome;
      const currentLevel = Number(ih.buildings?.[buildingId]) || 0;
      if (currentLevel >= def.maxLevel) {
        return { ok: false, reason: `「${def.name}」已升到满级啦！` };
      }
      const cost = def.costs[currentLevel];
      if ((ih.coins || 0) < cost) {
        return { ok: false, reason: `金币不足，需要 ${cost} 金币（当前 ${ih.coins || 0} 金币），快去答题赚金币吧！` };
      }
      ih.coins -= cost;
      ih.buildings[buildingId] = currentLevel + 1;
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return {
        ok: true,
        action: currentLevel === 0 ? 'unlock' : 'upgrade',
        building: def,
        level: currentLevel + 1,
        coinsLeft: ih.coins
      };
    }

    adoptPet(petId, now) {
      const def = PETS.find(p => p.id === petId);
      if (!def) return { ok: false, reason: '宠物不存在' };
      const profile = Profile.loadProfile(this.storage, now);
      const ih = profile.islandHome;
      if ((ih.pets || []).some(p => p.id === petId)) {
        return { ok: false, reason: `你已经领养「${def.name}」啦！` };
      }
      if ((ih.coins || 0) < def.cost) {
        return { ok: false, reason: `金币不足，领养「${def.name}」需要 ${def.cost} 金币！` };
      }
      ih.coins -= def.cost;
      ih.pets.push({
        id: def.id,
        name: def.name,
        level: 1,
        exp: 0,
        mood: 85,
        fedToday: '',
        adoptedAt: (now instanceof Date ? now : new Date()).getTime()
      });
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return { ok: true, pet: def, coinsLeft: ih.coins };
    }

    feedPet(petId, now) {
      const def = PETS.find(p => p.id === petId);
      if (!def) return { ok: false, reason: '宠物不存在' };
      const profile = Profile.loadProfile(this.storage, now);
      const ih = profile.islandHome;
      const pet = (ih.pets || []).find(p => p.id === petId);
      if (!pet) return { ok: false, reason: '还没有领养这只宠物哦' };
      if ((ih.coins || 0) < FEED_COST) {
        return { ok: false, reason: `喂食需要 ${FEED_COST} 金币，先答一道题赚金币吧！` };
      }
      ih.coins -= FEED_COST;
      pet.exp = (pet.exp || 0) + 25;
      pet.mood = Math.min(100, (pet.mood || 70) + 15);
      let leveledUp = false;
      while (pet.exp >= pet.level * 40 && pet.level < 6) {
        pet.exp -= pet.level * 40;
        pet.level += 1;
        leveledUp = true;
      }
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return {
        ok: true,
        pet: { ...pet },
        leveledUp,
        evolved: leveledUp && pet.level === 3,
        coinsLeft: ih.coins
      };
    }

    petDailyCare(petId, now) {
      const today = formatDateKey(now);
      const profile = Profile.loadProfile(this.storage, now);
      const ih = profile.islandHome;
      const pet = (ih.pets || []).find(p => p.id === petId);
      if (!pet) return { ok: false, reason: '还没有领养这只宠物哦' };
      const careKey = `pet-care:${petId}:${today}`;
      if (pet.fedToday === today || (ih.claimedRewards && ih.claimedRewards[careKey])) {
        return { ok: false, duplicate: true, reason: '今天已经抚摸互动过啦，明天再来陪它玩吧！' };
      }
      pet.fedToday = today;
      pet.mood = Math.min(100, (pet.mood || 75) + 10);
      pet.exp = (pet.exp || 0) + 10;
      ih.claimedRewards = ih.claimedRewards || {};
      ih.claimedRewards[careKey] = true;
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return { ok: true, pet: { ...pet } };
    }

    buyDecoration(decoId, now) {
      const def = DECORATIONS.find(d => d.id === decoId);
      if (!def) return { ok: false, reason: '装扮不存在' };
      const profile = Profile.loadProfile(this.storage, now);
      const ih = profile.islandHome;
      if ((ih.decorations || []).includes(decoId)) {
        return { ok: false, reason: `已经拥有「${def.name}」啦！` };
      }
      if ((ih.coins || 0) < def.cost) {
        return { ok: false, reason: `金币不足，需要 ${def.cost} 金币！` };
      }
      ih.coins -= def.cost;
      ih.decorations.push(decoId);
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return { ok: true, decoration: def, coinsLeft: ih.coins };
    }

    startQuiz(subject, now) {
      const subjects = ['chinese', 'math', 'english', 'science'];
      const chosen = subjects.includes(subject)
        ? subject
        : subjects[Math.floor(this.rng() * subjects.length)];
      const enabledPacks = Profile.getEnabledPacks(this.storage, now);
      const customQuestions = Profile.getCustomQuestions(this.storage, null, now);
      const wrongQueue = Profile.getDueWrongPool(this.storage, chosen, now);
      const q = Questions.pickQuestion(chosen, {
        rng: this.rng,
        storage: this.storage,
        enabledPacks,
        customQuestions,
        wrongQueue,
        recentIds: this.recentQuestionIds,
        now
      });
      this.recentQuestionIds.push(q.id);
      if (this.recentQuestionIds.length > 40) this.recentQuestionIds.shift();
      this.quizSeq += 1;
      const rewardId = `my-island-quiz:${Date.now()}:${this.quizSeq}:${q.id}`;
      this.activeQuiz = {
        question: q,
        rewardId,
        resolved: false
      };
      return this.activeQuiz;
    }

    submitQuizAnswer(optionIndex, now) {
      if (!this.activeQuiz || this.activeQuiz.resolved) {
        return { ok: false, duplicate: true, reason: '本题已结算，请抽下一题！' };
      }
      const { question: q, rewardId } = this.activeQuiz;
      this.activeQuiz.resolved = true;
      const correct = optionIndex === q.answer;
      const profileRes = Profile.recordAnswer(this.storage, {
        question: q,
        isCorrect: correct,
        isFirstAttempt: true,
        rewardId,
        game: 'my-island',
        now
      });
      const earnedCoins = profileRes ? (profileRes._earnedCoins || 0) : 0;
      return {
        ok: true,
        correct,
        earnedCoins,
        coins: profileRes && profileRes.islandHome ? profileRes.islandHome.coins : 0,
        answerText: q.options[q.answer],
        explain: q.explain
      };
    }
  }

  return {
    MyIslandEngine,
    BUILDINGS,
    PETS,
    DECORATIONS,
    FEED_COST
  };
});
