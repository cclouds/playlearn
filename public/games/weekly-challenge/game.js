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
    const theme = WEEKLY_THEMES[weekNo % WEEKLY_THEMES.length];
    return { weekKey, weekNo, dates, startDate: dates[0], endDate: dates[6], theme };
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

  function ensureWeekly(profile, weekKey) {
    if (!profile.weeklyChallenge || typeof profile.weeklyChallenge !== 'object') {
      profile.weeklyChallenge = Profile.createEmptyWeeklyChallenge();
    }
    const wc = profile.weeklyChallenge;
    wc.weekKey = weekKey;
    wc.claimedTasks = wc.claimedTasks || {};
    wc.familyContributions = wc.familyContributions || {};
    wc.familyClaimed = wc.familyClaimed || {};
    wc.unlockedOutfits = Array.isArray(wc.unlockedOutfits) ? wc.unlockedOutfits : [];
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
      const wc = ensureWeekly(profile, info.weekKey);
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

      return {
        weekKey: info.weekKey,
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
      const wc = ensureWeekly(profile, info.weekKey);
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
        const wc = ensureWeekly(profile, info.weekKey);
        wc.familyContributions[info.weekKey] = (Number(wc.familyContributions[info.weekKey]) || 0) + 2;
        Profile.saveProfile(this.storage, profile);
      }
      return { ok: true, correct, explain: q.explain, pointsAdded: correct ? 2 : 0 };
    }
  }

  return {
    OUTFITS,
    WEEKLY_THEMES,
    getWeekInfo,
    WeeklyChallengeEngine
  };
});
