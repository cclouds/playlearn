/* PlayLearn V4.8 · 每周冒险挑战引擎（每周主题任务 / 限定装扮 / 家庭协作目标 / 真实进度与幂等奖励） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const Questions = require('../../shared/questions.js');
    module.exports = factory(Profile, Questions);
  } else {
    const api = factory(root.PlayLearnProfile, root.PlayLearnQuestions);
    root.WeeklyChallengeEngine = api.WeeklyChallengeEngine;
    root.WeeklyChallengeData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Questions) {
  const SEASON_RANKS = [
    { id: 'bronze', name: '青铜探险家', icon: '🥉', minPoints: 0 },
    { id: 'silver', name: '白银星航员', icon: '🥈', minPoints: 80 },
    { id: 'gold', name: '黄金学者', icon: '🥇', minPoints: 180 },
    { id: 'star', name: '星辰领航员', icon: '🌟', minPoints: 320 },
    { id: 'legend', name: '传说冒险王', icon: '👑', minPoints: 500 }
  ];

  const SEASON_DECORS = [
    { id: 'decor-star-arch', name: '星河拱门（家园限定装饰）', icon: '🌈', needPoints: 60, coins: 30, desc: '赛季 60 分解锁，自动放入我的家园装饰库' },
    { id: 'decor-moon-fountain', name: '月光喷泉（家园限定装饰）', icon: '⛲', needPoints: 150, coins: 50, desc: '赛季 150 分解锁，点亮星海小岛广场' },
    { id: 'decor-trophy-tower', name: '冠军星塔（家园限定装饰）', icon: '🗼', needPoints: 280, coins: 80, desc: '赛季 280 分解锁，展示全科荣耀' }
  ];

  function computeSeasonRank(points) {
    let cur = SEASON_RANKS[0];
    for (const r of SEASON_RANKS) {
      if (points >= r.minPoints) cur = r;
    }
    const nextIdx = SEASON_RANKS.findIndex(r => r.id === cur.id) + 1;
    const next = SEASON_RANKS[nextIdx] || null;
    return { current: cur, next };
  }

  function evaluateGrowthMedals(profile, myStats, seasonPoints) {
    const streak = Profile.getCheckInStatus ? Profile.getCheckInStatus : null;
    const distinctGames = (profile.gamesPlayed || []).length;
    const wrongCleared = Number(profile.totalWrongCleared) || 0;
    const sprites = Object.keys(profile.spriteCodex?.owned || {}).length;
    return [
      { id: 'medal-season-starter', icon: '🏅', name: '赛季启航勋章', desc: '赛季积分达到 50 分', done: seasonPoints >= 50, progress: `${Math.min(50, seasonPoints)}/50` },
      { id: 'medal-all-rounder', icon: '🧭', name: '全域探索勋章', desc: '体验至少 5 款不同学习玩法', done: distinctGames >= 5, progress: `${Math.min(5, distinctGames)}/5` },
      { id: 'medal-wrong-buster', icon: '🧹', name: '错题克星勋章', desc: '通过间隔复习消灭至少 3 道错题', done: wrongCleared >= 3, progress: `${Math.min(3, wrongCleared)}/3` },
      { id: 'medal-sprite-friend', icon: '🐾', name: '精灵羁绊勋章', desc: '图鉴收服至少 3 只学科精灵', done: sprites >= 3, progress: `${Math.min(3, sprites)}/3` },
      { id: 'medal-week-streak', icon: '🔥', name: '一周坚持勋章', desc: '本周活跃学习达到 3 天', done: myStats.activeDays >= 3, progress: `${Math.min(3, myStats.activeDays)}/3` },
      { id: 'medal-season-gold', icon: '👑', name: '黄金赛季勋章', desc: '赛季积分达到 180 分晋升黄金段位', done: seasonPoints >= 180, progress: `${Math.min(180, seasonPoints)}/180` }
    ];
  }

  const OUTFITS = [
    { id: 'outfit-star-cape', name: '星河探险披风', icon: '🌟', desc: '本周全科冒险限定装扮', rarity: '周限定' },
    { id: 'outfit-bamboo-hat', name: '青竹诗侠斗笠', icon: '🎋', desc: '诗词主题周限定装扮', rarity: '周限定' },
    { id: 'outfit-math-goggles', name: '几何算术护目镜', icon: '🥽', desc: '数学守城周限定装扮', rarity: '周限定' },
    { id: 'outfit-cosmos-wings', name: '星辰探索光翼', icon: '🪽', desc: '家庭协作终极限定装扮', rarity: '家庭限定' }
  ];

  const WEEKLY_THEMES = [
    {
      id: 'theme-poetry-stars',
      title: '诗词星河冒险周',
      icon: '📜',
      banner: '与家人一起吟诗闯关、拓展多学科足迹，赢取限定「青竹诗侠斗笠」！',
      focusSubject: 'chinese',
      focusSubjectLabel: '语文',
      outfitId: 'outfit-bamboo-hat',
      href: '../poetry-jianghu/'
    },
    {
      id: 'theme-math-fortress',
      title: '算术筑城守护周',
      icon: '🏰',
      banner: '挑战数学塔防与综合计算，解锁本周限定「几何算术护目镜」！',
      focusSubject: 'math',
      focusSubjectLabel: '数学',
      outfitId: 'outfit-math-goggles',
      href: '../math-td/'
    },
    {
      id: 'theme-globe-voyage',
      title: '环球词海远航周',
      icon: '✈️',
      banner: '开口说英语、畅游词海，集齐本周探索进度赢限定「星河探险披风」！',
      focusSubject: 'english',
      focusSubjectLabel: '英语',
      outfitId: 'outfit-star-cape',
      href: '../speaking-adventure/'
    },
    {
      id: 'theme-science-cosmos',
      title: '奇趣科学探索周',
      icon: '🔭',
      banner: '点亮电路、探索星辰，解锁本周限定「星河探险披风」！',
      focusSubject: 'science',
      focusSubjectLabel: '科学',
      outfitId: 'outfit-star-cape',
      href: '../science-lab/'
    }
  ];

  function getWeekInfo(now) {
    const d = now instanceof Date ? new Date(now.getTime()) : new Date();
    // 以周一为一周起点（本地日期）
    const local = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dayOfWeek = local.getDay(); // 0=周日 .. 6=周六
    const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(local.getFullYear(), local.getMonth(), local.getDate() + diffToMon);
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const cur = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      dates.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`);
    }
    // 计算 ISO 周序号用于稳定轮换主题
    const utc = new Date(Date.UTC(monday.getFullYear(), monday.getMonth(), monday.getDate()));
    const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
    const weekKey = `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
    const seasonNo = Math.ceil(weekNo / 4);
    const seasonId = `${utc.getUTCFullYear()}-S${String(seasonNo).padStart(2, '0')}`;
    const theme = WEEKLY_THEMES[weekNo % WEEKLY_THEMES.length];
    return { weekKey, weekNo, seasonId, seasonNo, dates, startDate: dates[0], endDate: dates[6], theme };
  }

  function sumProfileWeekStats(profile, dates) {
    const hist = (profile && profile.dailyHistory) || {};
    let effectiveTotal = 0;
    let totalAnswered = 0;
    let wrongCleared = 0;
    const subjects = { chinese: 0, math: 0, english: 0, science: 0 };
    const games = new Set();
    let activeDays = 0;

    for (const dk of dates) {
      const entry = hist[dk];
      if (!entry) continue;
      if ((entry.total || 0) > 0) activeDays += 1;
      effectiveTotal += Number(entry.effectiveTotal) || 0;
      totalAnswered += Number(entry.total) || 0;
      wrongCleared += Number(entry.wrongCleared) || 0;
      for (const s of Object.keys(subjects)) {
        subjects[s] += Number(entry.subjects?.[s]?.total) || 0;
      }
      if (entry.games && typeof entry.games === 'object') {
        for (const [gid, cnt] of Object.entries(entry.games)) {
          if (Number(cnt) > 0) games.add(gid);
        }
      }
    }

    return {
      effectiveTotal,
      totalAnswered,
      wrongCleared,
      subjects,
      distinctGames: games.size,
      activeDays
    };
  }

  function ensureWeekly(profile, weekKey, seasonId) {
    if (!profile.weeklyChallenge || typeof profile.weeklyChallenge !== 'object') {
      profile.weeklyChallenge = Profile.createEmptyWeeklyChallenge();
    }
    const wc = profile.weeklyChallenge;
    wc.weekKey = weekKey;
    if (seasonId && wc.seasonId !== seasonId) {
      wc.seasonId = seasonId;
    }
    wc.seasonPoints = Math.max(0, Number(wc.seasonPoints) || 0);
    wc.claimedTasks = wc.claimedTasks || {};
    wc.familyContributions = wc.familyContributions || {};
    wc.familyClaimed = wc.familyClaimed || {};
    wc.unlockedOutfits = Array.isArray(wc.unlockedOutfits) ? wc.unlockedOutfits : [];
    wc.unlockedDecors = Array.isArray(wc.unlockedDecors) ? wc.unlockedDecors : [];
    wc.claimedSeasonMilestones = wc.claimedSeasonMilestones || {};
    wc.seasonBadges = Array.isArray(wc.seasonBadges) ? wc.seasonBadges : [];
    return wc;
  }

  class WeeklyChallengeEngine {
    constructor(opts) {
      const o = opts || {};
      this.rng = o.rng || Math.random;
      this.storage = o.storage !== undefined
        ? o.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.parentCoopQuiz = null;
      this.seq = 0;
    }

    getState(now) {
      const info = getWeekInfo(now);
      const profile = Profile.loadProfile(this.storage, now);
      const wc = ensureWeekly(profile, info.weekKey, info.seasonId);
      const myStats = sumProfileWeekStats(profile, info.dates);

      const tasks = [
        {
          id: 'wk-theme-subject',
          icon: info.theme.icon,
          title: `主题学科：本周完成 5 道${info.theme.focusSubjectLabel}题`,
          desc: `前往${info.theme.focusSubjectLabel}玩法或任意游戏完成${info.theme.focusSubjectLabel}有效答题`,
          current: myStats.subjects[info.theme.focusSubject] || 0,
          target: 5,
          rewardCoins: 40,
          rewardXp: 50,
          rewardOutfitId: null,
          href: info.theme.href
        },
        {
          id: 'wk-effective',
          icon: '⚡',
          title: '本周累计独立有效答题 12 题',
          desc: '所有游戏中的首次独立思考作答均会计入本周挑战',
          current: myStats.effectiveTotal,
          target: 12,
          rewardCoins: 55,
          rewardXp: 70,
          rewardOutfitId: info.theme.outfitId,
          href: '../adventure-world/'
        },
        {
          id: 'wk-multi-game',
          icon: '🎮',
          title: '本周探索 2 款不同学习玩法',
          desc: '体验跨学科游戏组合，均衡发展',
          current: myStats.distinctGames,
          target: 2,
          rewardCoins: 35,
          rewardXp: 45,
          rewardOutfitId: null,
          href: '../../'
        }
      ].map(t => {
        const claimKey = `${info.weekKey}:${t.id}`;
        const claimed = Boolean(wc.claimedTasks[claimKey]);
        const clamped = Math.min(t.target, t.current);
        return {
          ...t,
          current: clamped,
          done: clamped >= t.target,
          claimed,
          claimKey
        };
      });

      // 家庭协作目标：真实汇总全部小玩家档案本周有效答题 + 家长亲子协力答题贡献
      const { profiles } = Profile.listProfiles(this.storage);
      let familyTotal = 0;
      const memberBreakdown = [];
      for (const meta of profiles) {
        const key = meta.id === Profile.DEFAULT_PROFILE_ID
          ? Profile.PROFILE_KEY
          : `${Profile.PROFILE_KEY}::${meta.id}`;
        let pData = null;
        if (this.storage && typeof this.storage.getItem === 'function') {
          try { pData = JSON.parse(this.storage.getItem(key) || 'null'); } catch (_) {}
        }
        const st = sumProfileWeekStats(pData, info.dates);
        familyTotal += st.effectiveTotal;
        memberBreakdown.push({
          id: meta.id,
          name: meta.name,
          avatar: meta.avatar,
          points: st.effectiveTotal
        });
      }
      const parentBonus = Math.max(0, Number(wc.familyContributions[info.weekKey]) || 0);
      familyTotal += parentBonus;
      if (parentBonus > 0) {
        memberBreakdown.push({ id: 'parent-coop', name: '家长协力答题', avatar: '👪', points: parentBonus });
      }

      const familyTarget = 20;
      const familyClaimKey = `${info.weekKey}:family-goal`;
      const familyGoal = {
        current: Math.min(familyTarget, familyTotal),
        rawTotal: familyTotal,
        target: familyTarget,
        done: familyTotal >= familyTarget,
        claimed: Boolean(wc.familyClaimed[familyClaimKey]),
        claimKey: familyClaimKey,
        rewardCoins: 80,
        rewardXp: 100,
        rewardOutfitId: 'outfit-cosmos-wings',
        members: memberBreakdown
      };

      const outfits = OUTFITS.map(o => ({
        ...o,
        unlocked: wc.unlockedOutfits.includes(o.id),
        equipped: wc.equippedOutfit === o.id
      }));

      const liveSeasonPoints = Math.max(
        wc.seasonPoints || 0,
        myStats.effectiveTotal * 5 + Object.keys(wc.claimedTasks).length * 30
      );
      const rankInfo = computeSeasonRank(liveSeasonPoints);
      const seasonMilestones = SEASON_DECORS.map(d => {
        const key = `${info.seasonId}:${d.id}`;
        return {
          ...d,
          claimKey: key,
          unlocked: liveSeasonPoints >= d.needPoints,
          claimed: Boolean(wc.claimedSeasonMilestones[key])
        };
      });
      const medals = evaluateGrowthMedals(profile, myStats, liveSeasonPoints);

      return {
        weekKey: info.weekKey,
        seasonId: info.seasonId,
        seasonPoints: liveSeasonPoints,
        seasonRank: rankInfo.current,
        nextSeasonRank: rankInfo.next,
        seasonMilestones,
        medals,
        startDate: info.startDate,
        endDate: info.endDate,
        theme: info.theme,
        myStats,
        tasks,
        familyGoal,
        outfits,
        equippedOutfit: outfits.find(o => o.equipped) || null
      };
    }

    claimSeasonMilestone(decorId, now) {
      const state = this.getState(now);
      const ms = state.seasonMilestones.find(m => m.id === decorId);
      if (!ms) return { ok: false, reason: '未找到该赛季限定装饰' };
      if (!ms.unlocked) return { ok: false, reason: `赛季积分需达到 ${ms.needPoints} 分（当前 ${state.seasonPoints} 分）` };
      const profile = Profile.loadProfile(this.storage, now);
      const wc = ensureWeekly(profile, state.weekKey, state.seasonId);
      if (wc.claimedSeasonMilestones[ms.claimKey]) {
        return { ok: false, duplicate: true, reason: '该赛季限定装饰已领取！' };
      }
      wc.claimedSeasonMilestones[ms.claimKey] = true;
      if (!wc.unlockedDecors.includes(ms.id)) wc.unlockedDecors.push(ms.id);
      profile.islandHome = profile.islandHome || Profile.createEmptyIslandHome();
      profile.islandHome.decorations = Array.isArray(profile.islandHome.decorations) ? profile.islandHome.decorations : [];
      if (!profile.islandHome.decorations.includes(ms.id)) {
        profile.islandHome.decorations.push(ms.id);
      }
      profile.islandHome.coins = (profile.islandHome.coins || 0) + ms.coins;
      profile.islandHome.totalCoinsEarned = (profile.islandHome.totalCoinsEarned || 0) + ms.coins;
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return { ok: true, decor: ms, coins: ms.coins };
    }

    claimTaskReward(taskId, now) {
      const state = this.getState(now);
      const task = state.tasks.find(t => t.id === taskId);
      if (!task) return { ok: false, reason: '任务不存在' };
      if (!task.done) return { ok: false, reason: `任务尚未完成（${task.current}/${task.target}），继续学习后再领奖吧！` };

      const profile = Profile.loadProfile(this.storage, now);
      const wc = ensureWeekly(profile, state.weekKey);
      if (wc.claimedTasks[task.claimKey]) {
        return { ok: false, duplicate: true, reason: '本周该任务奖励已领取，不能重复领取哦！' };
      }

      wc.claimedTasks[task.claimKey] = true;
      wc.seasonPoints = (wc.seasonPoints || 0) + 45;
      profile.islandHome.coins = (profile.islandHome.coins || 0) + task.rewardCoins;
      profile.islandHome.totalCoinsEarned = (profile.islandHome.totalCoinsEarned || 0) + task.rewardCoins;
      profile.growth.xp = (profile.growth.xp || 0) + task.rewardXp;
      let unlockedOutfit = null;
      if (task.rewardOutfitId && !wc.unlockedOutfits.includes(task.rewardOutfitId)) {
        wc.unlockedOutfits.push(task.rewardOutfitId);
        if (!wc.equippedOutfit) wc.equippedOutfit = task.rewardOutfitId;
        unlockedOutfit = OUTFITS.find(o => o.id === task.rewardOutfitId) || null;
      }

      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return { ok: true, coins: task.rewardCoins, xp: task.rewardXp, unlockedOutfit };
    }

    claimFamilyReward(now) {
      const state = this.getState(now);
      const fg = state.familyGoal;
      if (!fg.done) return { ok: false, reason: `家庭协作进度还差 ${fg.target - fg.current} 点，全家人一起加油！` };

      const profile = Profile.loadProfile(this.storage, now);
      const wc = ensureWeekly(profile, state.weekKey);
      if (wc.familyClaimed[fg.claimKey]) {
        return { ok: false, duplicate: true, reason: '本周家庭协作大奖已领取！' };
      }

      wc.familyClaimed[fg.claimKey] = true;
      wc.seasonPoints = (wc.seasonPoints || 0) + 75;
      profile.islandHome.coins = (profile.islandHome.coins || 0) + fg.rewardCoins;
      profile.islandHome.totalCoinsEarned = (profile.islandHome.totalCoinsEarned || 0) + fg.rewardCoins;
      profile.growth.xp = (profile.growth.xp || 0) + fg.rewardXp;
      if (!wc.unlockedOutfits.includes(fg.rewardOutfitId)) {
        wc.unlockedOutfits.push(fg.rewardOutfitId);
      }
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return {
        ok: true,
        coins: fg.rewardCoins,
        xp: fg.rewardXp,
        unlockedOutfit: OUTFITS.find(o => o.id === fg.rewardOutfitId) || null
      };
    }

    equipOutfit(outfitId, now) {
      const profile = Profile.loadProfile(this.storage, now);
      const info = getWeekInfo(now);
      const wc = ensureWeekly(profile, info.weekKey, info.seasonId);
      if (outfitId && !wc.unlockedOutfits.includes(outfitId)) {
        return { ok: false, reason: '请先完成每周挑战解锁该限定装扮！' };
      }
      wc.equippedOutfit = outfitId || null;
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return { ok: true, equippedOutfit: wc.equippedOutfit };
    }

    // 家长协力答题：答对直接为本周家庭协作目标 +2 点（不污染孩子个人错题或个人正确率）
    startParentCoopQuestion(now) {
      const subjects = ['chinese', 'math', 'english', 'science'];
      const subj = subjects[Math.floor(this.rng() * subjects.length)];
      const q = Questions.pickQuestion(subj, { rng: this.rng, enabledPacks: ['grade5-advance', 'grade6-sprint'], now });
      this.seq += 1;
      this.parentCoopQuiz = { id: `pcoop-${this.seq}`, question: q, resolved: false };
      return this.parentCoopQuiz;
    }

    submitParentCoopAnswer(optionIndex, now) {
      if (!this.parentCoopQuiz || this.parentCoopQuiz.resolved) {
        return { ok: false, reason: '请先抽取家长协力题！' };
      }
      const q = this.parentCoopQuiz.question;
      this.parentCoopQuiz.resolved = true;
      const correct = optionIndex === q.answer;
      if (correct) {
        const info = getWeekInfo(now);
        const profile = Profile.loadProfile(this.storage, now);
        const wc = ensureWeekly(profile, info.weekKey, info.seasonId);
        wc.familyContributions[info.weekKey] = (Number(wc.familyContributions[info.weekKey]) || 0) + 2;
        Profile.saveProfile(this.storage, profile);
      }
      return { ok: true, correct, explain: q.explain, pointsAdded: correct ? 2 : 0 };
    }
  }

  return {
    OUTFITS,
    WEEKLY_THEMES,
    SEASON_RANKS,
    SEASON_DECORS,
    getWeekInfo,
    WeeklyChallengeEngine
  };
});
