/* PlayLearn · 跨游戏统一学习档案层（共享题库 / 共享错题本 / 四科与知识点学情） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlayLearnProfile = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const PROFILE_KEY = 'playlearn-profile-v1';
  const PROFILES_META_KEY = 'playlearn-profiles-meta-v1';
  const DEFAULT_PROFILE_ID = 'default';
  const MAX_PROFILES = 4;
  const PROFILE_AVATARS = ['🧢', '🎀', '🦁', '🐼', '🦊', '🚀'];
  const LEGACY_CUSTOM_Q_KEY = 'island-adventure-custom-questions-v1';
  const LEGACY_BLOCK_SAVE_KEY = 'playlearn-block-save-v1';
  const LEGACY_ISLAND_SAVE_KEY = 'playlearn-island-save-v1';
  const GAME_SAVE_KEYS = [
    'playlearn-block-save-v1',
    'playlearn-island-save-v1',
    'playlearn-autochess-save-v1',
    'playlearn-meteor-save-v1',
    'playlearn-word-duel-v2-save',
    'playlearn-dictation-save-v1',
    'playlearn-tug-of-war-v1',
    'playlearn-math-td-save-v1',
    'playlearn-poetry-save-v1',
    'playlearn-speaking-save-v1',
    'playlearn-science-lab-v1',
    'playlearn-family-online-v1',
    'playlearn-voxel-sandbox-v1',
    'playlearn-knowledge-racing-v1',
    'playlearn-coding-park-v1',
    'playlearn-china-geo-v1',
    'playlearn-mental-arena-v1',
    'playlearn-ai-storybook-v1',
    'playlearn-music-academy-v1',
    'playlearn-little-shop-v1',
    'playlearn-dream-city-v1',
    'playlearn-dungeon-3d-v1',
    'playlearn-space-explorer-v1',
    'playlearn-ai-pet-v1',
    'playlearn-ai-diagnosis-v1',
    'playlearn-civilization-history-v1',
    'playlearn-alchemy-lab-v1',
    'playlearn-sports-meet-v1',
    'playlearn-ocean-world-v1',
    'playlearn-open-world-3d-v1'
  ];
  const AI_CACHE_BASE_KEY = 'playlearn-ai-cache-v1';
  const STORAGE_WRITE_ERROR = '浏览器本地存储写入失败（空间不足或受限），请清理空间或导出备份后重试';
  let lastSaveError = null;

  const SUBJECTS = ['chinese', 'math', 'english', 'science'];
  const SUBJECT_LABELS = {
    chinese: '语文',
    math: '数学',
    english: '英语',
    science: '科学'
  };
  const SUBJECT_ALIASES = {
    chinese: 'chinese', '语文': 'chinese', '语': 'chinese',
    math: 'math', '数学': 'math', '数': 'math',
    english: 'english', '英语': 'english', '英': 'english',
    science: 'science', '科学': 'science', '科': 'science'
  };

  function isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function safeParse(raw) {
    if (typeof raw !== 'string' || !raw.trim()) return null;
    try {
      return JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }

  function formatDateKey(now) {
    const d = now instanceof Date ? now : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  const DAY_MS = 24 * 60 * 60 * 1000;
  const REVIEW_INTERVAL_MS = DAY_MS;
  const SRS_INTERVAL_DAYS = [1, 3, 7, 14, 30];
  const DIFFICULTY_LABELS = ['基础', '常规', '挑战'];

  function createEmptyDifficultyState() {
    return {
      chinese: { level: 1, recent: [], recentSpeeds: [], streak: 0, missStreak: 0 },
      math: { level: 1, recent: [], recentSpeeds: [], streak: 0, missStreak: 0 },
      english: { level: 1, recent: [], recentSpeeds: [], streak: 0, missStreak: 0 },
      science: { level: 1, recent: [], recentSpeeds: [], streak: 0, missStreak: 0 }
    };
  }

  function createEmptyIslandHome() {
    return {
      coins: 30,
      totalCoinsEarned: 30,
      buildings: { cottage: 1 },
      pets: [],
      decorations: [],
      claimedRewards: {},
      bootstrapped: true
    };
  }

  function createEmptyAdventureWorld() {
    return {
      heroName: '',
      heroClass: 'explorer',
      equippedGear: [],
      unlockedGear: [],
      completedNodes: {},
      claimedChests: [],
      activeExpedition: null
    };
  }

  function createEmptySpriteCodex() {
    return {
      owned: {},
      activePartnerId: null,
      teamIds: [],
      expeditions: [],
      battlesWon: 0,
      captures: 0,
      parentBattles: 0
    };
  }

  function createEmptyWeeklyChallenge() {
    return {
      weekKey: '',
      seasonId: '',
      seasonPoints: 0,
      claimedTasks: {},
      familyContributions: {},
      familyClaimed: {},
      unlockedOutfits: [],
      unlockedDecors: [],
      claimedSeasonMilestones: {},
      seasonBadges: [],
      equippedOutfit: null
    };
  }

  function createEmptySpeakingProgress() {
    return {
      totalSessions: 0,
      totalStars: 0,
      scenesCleared: {},
      parentVoiceUploadConsent: false,
      parentCloudSpeechConsent: false,
      recentScores: []
    };
  }

  function createEmptyCoachState() {
    return {
      dailyPlanDate: '',
      dailyPlan: null,
      completedSteps: {},
      socraticSessions: 0,
      parentAiConsent: false
    };
  }

  function createEmptyScienceLab() {
    return {
      completedExperiments: {},
      badges: [],
      savedCircuits: []
    };
  }

  function createEmptyOpenWorld() {
    return {
      playerPos: { x: 50, y: 52 },
      discoveredZones: ['central-plaza'],
      hiddenZonesUnlocked: [],
      teamIds: [],
      completedQuests: {},
      npcTalked: [],
      dungeonClears: {},
      activeQuestId: 'quest-welcome',
      claimedWorldRewards: {}
    };
  }

  function createEmptyDreamCity() {
    return {
      cityName: '星光梦想城',
      districtUpgrades: {},
      decorations: [],
      claimedMilestones: {},
      lastVisitedAt: 0
    };
  }

  function createEmptyAiPet() {
    return {
      name: '星芽',
      species: 'star-fox',
      color: '#ffce53',
      accessory: 'star-scarf',
      personality: 'curious',
      linkedSpriteId: null,
      level: 1,
      exp: 0,
      form: 1,
      mood: 85,
      skills: ['cheer-spark'],
      interactionsCount: 0,
      parentAiChatConsent: false,
      parentCloudSpeechConsent: false
    };
  }

  function createEmptyOpenWorld3d() {
    return {
      playerPos: { x: 0, y: 0, z: 0 },
      weather: 'sunny',
      timePhase: 'morning',
      discoveredLandmarks: ['central-star-plaza'],
      completedQuests: {},
      activeQuest: null,
      npcTalked: [],
      claimedRewards: {}
    };
  }

  const GAME_CATEGORIES = [
    { id: 'all', label: '全部玩法', icon: '✨' },
    { id: 'favorites', label: '我的收藏', icon: '⭐' },
    { id: 'adventure', label: '冒险', icon: '🗺️' },
    { id: 'arena', label: '竞技', icon: '🏁' },
    { id: 'creative', label: '创造', icon: '🎨' },
    { id: 'subject', label: '学科', icon: '📚' },
    { id: 'lab', label: '实验', icon: '🔬' }
  ];

  const CATALOG_GAMES = [
    { id: 'open-world-3d', name: '3D 开放学习世界', icon: '🌐', category: 'adventure', href: 'games/open-world-3d/', version: 'V7.0' },
    { id: 'dungeon-3d', name: '3D 地牢大冒险', icon: '🗡️', category: 'adventure', href: 'games/dungeon-3d/', version: 'V6.1' },
    { id: 'space-explorer', name: '太空探索计划', icon: '🚀', category: 'lab', href: 'games/space-explorer/', version: 'V6.2' },
    { id: 'ai-pet', name: 'AI 萌宠伙伴', icon: '🦊', category: 'creative', href: 'games/ai-pet/', version: 'V6.3' },
    { id: 'civilization-history', name: '文明发展史', icon: '🏛️', category: 'subject', href: 'games/civilization-history/', version: 'V6.4' },
    { id: 'alchemy-lab', name: '魔法炼金实验室', icon: '⚗️', category: 'lab', href: 'games/alchemy-lab/', version: 'V6.5' },
    { id: 'sports-meet', name: '亲子运动会', icon: '⚽', category: 'arena', href: 'games/sports-meet/', version: 'V6.6' },
    { id: 'ocean-world', name: '海底大世界', icon: '🐠', category: 'adventure', href: 'games/ocean-world/', version: 'V6.7' },
    { id: 'ai-diagnosis', name: 'AI 学习诊断中心', icon: '📊', category: 'subject', href: 'games/ai-diagnosis/', version: 'V6.8' },
    { id: 'dream-city', name: '我的梦想城市', icon: '🏙️', category: 'adventure', href: 'games/dream-city/', version: 'V6.0' },
    { id: 'voxel-sandbox', name: '立体方块沙盒', icon: '🧱', category: 'creative', href: 'games/voxel-sandbox/', version: 'V5.1' },
    { id: 'knowledge-racing', name: '知识赛车', icon: '🏎️', category: 'arena', href: 'games/knowledge-racing/', version: 'V5.2' },
    { id: 'coding-park', name: '少儿编程乐园', icon: '🤖', category: 'lab', href: 'games/coding-park/', version: 'V5.3' },
    { id: 'china-geo', name: '中国地理探险', icon: '🧭', category: 'subject', href: 'games/china-geo/', version: 'V5.4' },
    { id: 'mental-arena', name: '口算竞技场', icon: '⚡', category: 'arena', href: 'games/mental-arena/', version: 'V5.5' },
    { id: 'ai-storybook', name: 'AI 绘本工坊', icon: '📖', category: 'creative', href: 'games/ai-storybook/', version: 'V5.6' },
    { id: 'music-academy', name: '音乐启蒙学院', icon: '🎹', category: 'creative', href: 'games/music-academy/', version: 'V5.7' },
    { id: 'little-shop', name: '小小经营家', icon: '🏪', category: 'lab', href: 'games/little-shop/', version: 'V5.8' },
    { id: 'open-world', name: '开放式学习世界', icon: '🗺️', category: 'adventure', href: 'games/open-world/', version: 'V5.0' },
    { id: 'adventure-world', name: '学习冒险大世界', icon: '🌍', category: 'adventure', href: 'games/adventure-world/', version: 'V4.0' },
    { id: 'sprite-dex', name: '精灵捕捉与进化', icon: '🐾', category: 'adventure', href: 'games/sprite-dex/', version: 'V4.1' },
    { id: 'math-td', name: '数学塔防', icon: '🏰', category: 'subject', href: 'games/math-td/', version: 'V4.3' },
    { id: 'poetry-jianghu', name: '语文诗词江湖', icon: '📜', category: 'subject', href: 'games/poetry-jianghu/', version: 'V4.4' },
    { id: 'weekly-challenge', name: '每周冒险挑战', icon: '🏆', category: 'adventure', href: 'games/weekly-challenge/', version: 'V4.8' },
    { id: 'speaking-adventure', name: 'AI 英语口语冒险', icon: '🗣️', category: 'subject', href: 'games/speaking-adventure/', version: 'V4.2' },
    { id: 'ai-coach', name: 'AI 私人学习教练', icon: '🎓', category: 'subject', href: 'games/ai-coach/', version: 'V4.5' },
    { id: 'science-lab', name: '科学实验室', icon: '🔬', category: 'lab', href: 'games/science-lab/', version: 'V4.7' },
    { id: 'family-online', name: '家庭联机对战', icon: '📡', category: 'arena', href: 'games/family-online/', version: 'V4.6' },
    { id: 'family-sync', name: '多设备存档同步', icon: '☁️', category: 'lab', href: 'games/family-sync/', version: 'V4.9' },
    { id: 'block-academy', name: '方块学园', icon: '🛡️', category: 'adventure', href: 'games/block-academy/', version: 'V1.0' },
    { id: 'island-adventure', name: '精灵岛冒险', icon: '🏝️', category: 'adventure', href: 'games/island-adventure/', version: 'V1.0' },
    { id: 'spirit-autochess', name: '精灵自走棋', icon: '♟️', category: 'arena', href: 'games/spirit-autochess/', version: 'V2.0' },
    { id: 'meteor-quiz', name: '知识流星雨', icon: '☄️', category: 'arena', href: 'games/meteor-quiz/', version: 'V2.2' },
    { id: 'word-duel', name: '单词大战', icon: '⚔️', category: 'arena', href: 'games/word-duel/', version: 'V2.8' },
    { id: 'word-dictation', name: '单词听写训练', icon: '🎧', category: 'subject', href: 'games/word-dictation/', version: 'V3.1' },
    { id: 'my-island', name: '我的学习小岛', icon: '🏡', category: 'creative', href: 'games/my-island/', version: 'V3.2' },
    { id: 'tug-of-war', name: '亲子知识拔河', icon: '🪢', category: 'arena', href: 'games/tug-of-war/', version: 'V3.3' }
  ];

  function formatSrsStatus(item, now) {
    const nowMs = now instanceof Date ? now.getTime() : (typeof now === 'number' ? now : Date.now());
    const stage = Math.max(0, Math.min(SRS_INTERVAL_DAYS.length, Number(item && item.reviewStage) || 0));
    const nextAt = Number(item && item.nextReviewAt) || 0;
    const isDue = nextAt <= nowMs;
    const nextIntervalDays = stage < SRS_INTERVAL_DAYS.length ? SRS_INTERVAL_DAYS[stage] : null;
    const remainDays = isDue ? 0 : Math.max(1, Math.ceil((nextAt - nowMs) / DAY_MS));
    let badge;
    if (isDue) {
      badge = stage === 0 ? '⏰ 待首次复习' : `⏰ 到期复习（第 ${stage}/${SRS_INTERVAL_DAYS.length} 阶）`;
    } else {
      badge = `📅 ${remainDays} 天后复查（${SRS_INTERVAL_DAYS[Math.max(0, stage - 1)]}天间隔）`;
    }
    return {
      stage,
      totalStages: SRS_INTERVAL_DAYS.length,
      isDue,
      remainDays,
      nextIntervalDays,
      badge
    };
  }

  function createEmptySubjectStat() {
    return {
      total: 0,
      correct: 0,
      firstTryTotal: 0,
      firstTryCorrect: 0,
      effectiveTotal: 0,
      effectiveCorrect: 0
    };
  }

  function createEmptyStats() {
    return {
      chinese: createEmptySubjectStat(),
      math: createEmptySubjectStat(),
      english: createEmptySubjectStat(),
      science: createEmptySubjectStat()
    };
  }

  const DEFAULT_ENABLED_PACKS = ['grade3-core'];

  const ALL_GAMES = [
    { id: 'block-academy', name: '方块学园', icon: '🏰', href: 'games/block-academy/' },
    { id: 'island-adventure', name: '精灵岛冒险', icon: '🏝️', href: 'games/island-adventure/' },
    { id: 'spirit-autochess', name: '精灵自走棋', icon: '♟️', href: 'games/spirit-autochess/' },
    { id: 'meteor-quiz', name: '知识流星雨', icon: '☄️', href: 'games/meteor-quiz/' },
    { id: 'word-duel', name: '单词大战', icon: '⚔️', href: 'games/word-duel/' }
  ];

  const GROWTH_RANKS = [
    { level: 1, minXp: 0, icon: '🌱', title: '见习小探险家' },
    { level: 2, minXp: 100, icon: '⭐', title: '星空小学徒' },
    { level: 3, minXp: 240, icon: '🛡️', title: '知识小骑士' },
    { level: 4, minXp: 420, icon: '🧭', title: '智慧探索家' },
    { level: 5, minXp: 650, icon: '👑', title: '博学指挥官' },
    { level: 6, minXp: 950, icon: '🔮', title: '传奇大学者' },
    { level: 7, minXp: 1300, icon: '🌟', title: '星辰大宗师' }
  ];

  function computeGrowthRank(xp) {
    const safeXp = Math.max(0, Math.floor(Number(xp) || 0));
    let current = GROWTH_RANKS[0];
    for (const rank of GROWTH_RANKS) {
      if (safeXp >= rank.minXp) current = rank;
    }
    let level = current.level;
    let currentMin = current.minXp;
    let nextMin = null;
    const idx = GROWTH_RANKS.findIndex(r => r.level === current.level);
    if (idx < GROWTH_RANKS.length - 1) {
      nextMin = GROWTH_RANKS[idx + 1].minXp;
    } else {
      const extraLevels = Math.floor((safeXp - current.minXp) / 400);
      level = current.level + extraLevels;
      currentMin = current.minXp + extraLevels * 400;
      nextMin = currentMin + 400;
    }
    const span = Math.max(1, nextMin - currentMin);
    const into = Math.max(0, safeXp - currentMin);
    return {
      xp: safeXp,
      level,
      icon: current.icon,
      title: current.title,
      currentLevelXp: currentMin,
      nextLevelXp: nextMin,
      xpToNext: Math.max(0, nextMin - safeXp),
      progressPct: Math.min(100, Math.round((into / span) * 100))
    };
  }

  function bootstrapGrowthFromLegacy(profile) {
    const correctSum = sumCorrect(profile);
    const totalSum = SUBJECTS.reduce((acc, s) => acc + (profile.stats?.[s]?.total || 0), 0);
    const wrongSum = Math.max(0, totalSum - correctSum);
    const xp = correctSum * 10 + wrongSum * 3 + (Number(profile.totalWrongCleared) || 0) * 15 + (profile.checkInDates || []).length * 30;
    const stars = (profile.checkInDates || []).length + Math.floor(xp / 120);
    return { xp, stars, claimedMissions: {} };
  }

  const ACHIEVEMENTS = [
    {
      id: 'first-answer', icon: '🌱', name: '初出茅庐', desc: '累计答对 1 道题',
      progress: p => ({ current: sumCorrect(p), target: 1 })
    },
    {
      id: 'daily-goal', icon: '🎯', name: '今日达标', desc: '首次完成每日答题目标',
      progress: p => ({ current: (p.checkInDates || []).length, target: 1 })
    },
    {
      id: 'streak-3', icon: '🔥', name: '坚持 3 天', desc: '连续 3 天完成每日目标',
      progress: (p, streakInfo) => ({ current: streakInfo.bestStreak, target: 3 })
    },
    {
      id: 'streak-7', icon: '🏆', name: '一周全勤王', desc: '连续 7 天完成每日目标',
      progress: (p, streakInfo) => ({ current: streakInfo.bestStreak, target: 7 })
    },
    {
      id: 'correct-100', icon: '📚', name: '百题小博士', desc: '跨游戏累计答对 100 道题',
      progress: p => ({ current: sumCorrect(p), target: 100 })
    },
    {
      id: 'all-subjects', icon: '🌈', name: '全科小达人', desc: '语/数/英/科每科各答对 3 题',
      progress: p => ({
        current: SUBJECTS.filter(s => (p.stats?.[s]?.correct || 0) >= 3).length,
        target: 4
      })
    },
    {
      id: 'wrong-master', icon: '🧹', name: '错题克星', desc: '累计消灭 5 道错题',
      progress: p => ({ current: Number(p.totalWrongCleared) || 0, target: 5 })
    },
    {
      id: 'all-games', icon: '🎮', name: '玩学大满贯', desc: '在至少 3 款游戏中完成答题',
      progress: p => ({ current: (p.gamesPlayed || []).length, target: 3 })
    },
    {
      id: 'word-duelist', icon: '⚔️', name: '单词神枪手', desc: '在《单词大战》累计答对 10 个词',
      progress: p => ({ current: Number(p.gameStats?.['word-duel']?.correct) || 0, target: 10 })
    },
    {
      id: 'five-game-explorer', icon: '🌟', name: '五游全能王', desc: '在全部 5 款学习游戏中完成答题',
      progress: p => ({ current: (p.gamesPlayed || []).length, target: 5 })
    }
  ];

  function sumCorrect(profile) {
    return SUBJECTS.reduce((acc, s) => acc + (profile.stats?.[s]?.correct || 0), 0);
  }

  function addDays(date, delta) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
    return d;
  }

  function computeStreakInfo(checkInDates, now) {
    const todayDate = now instanceof Date ? now : new Date();
    const todayKey = formatDateKey(todayDate);
    const yesterdayKey = formatDateKey(addDays(todayDate, -1));
    const dateSet = new Set(Array.isArray(checkInDates) ? checkInDates : []);

    // 计算当前连续打卡天数（今天已打从今天算，否则若昨天已打从昨天算）
    let streak = 0;
    let cursor = dateSet.has(todayKey) ? todayDate : (dateSet.has(yesterdayKey) ? addDays(todayDate, -1) : null);
    while (cursor && dateSet.has(formatDateKey(cursor))) {
      streak += 1;
      cursor = addDays(cursor, -1);
    }

    // 计算历史最长连续打卡
    const sorted = Array.from(dateSet).sort();
    let bestStreak = 0;
    let run = 0;
    let prevTime = null;
    for (const key of sorted) {
      const parts = key.split('-').map(Number);
      if (parts.length !== 3) continue;
      const curTime = Date.UTC(parts[0], parts[1] - 1, parts[2]);
      if (prevTime !== null && curTime - prevTime === 86400000) {
        run += 1;
      } else {
        run = 1;
      }
      if (run > bestStreak) bestStreak = run;
      prevTime = curTime;
    }

    const weekLabels = ['日', '一', '二', '三', '四', '五', '六'];
    const last7Days = [];
    for (let offset = -6; offset <= 0; offset++) {
      const d = addDays(todayDate, offset);
      const key = formatDateKey(d);
      last7Days.push({
        date: key,
        label: weekLabels[d.getDay()],
        done: dateSet.has(key),
        isToday: offset === 0
      });
    }

    return {
      streak,
      bestStreak: Math.max(bestStreak, streak),
      totalDays: dateSet.size,
      checkedInToday: dateSet.has(todayKey),
      last7Days
    };
  }

  function createEmptyDailyProgress(now) {
    return {
      date: formatDateKey(now),
      total: 0,
      correct: 0,
      firstTryTotal: 0,
      firstTryCorrect: 0,
      effectiveTotal: 0,
      effectiveCorrect: 0
    };
  }

  function createEmptyProfile(now) {
    return {
      version: 1,
      dailyGoal: 20,
      enabledPacks: DEFAULT_ENABLED_PACKS.slice(),
      dailyProgress: createEmptyDailyProgress(now),
      dailyHistory: {},
      checkInDates: [],
      gamesPlayed: [],
      gameStats: {},
      growth: { xp: 0, stars: 0, claimedMissions: {} },
      adaptiveDifficulty: createEmptyDifficultyState(),
      islandHome: createEmptyIslandHome(),
      adventureWorld: createEmptyAdventureWorld(),
      spriteCodex: createEmptySpriteCodex(),
      weeklyChallenge: createEmptyWeeklyChallenge(),
      speakingProgress: createEmptySpeakingProgress(),
      coachState: createEmptyCoachState(),
      scienceLab: createEmptyScienceLab(),
      openWorld: createEmptyOpenWorld(),
      dreamCity: createEmptyDreamCity(),
      aiPet: createEmptyAiPet(),
      openWorld3d: createEmptyOpenWorld3d(),
      onboardingDone: {},
      answerTelemetry: [],
      favorites: [],
      interests: [],
      age: null,
      checkpoints: {},
      phoneDailyChallenge: { date: '', completed: false, score: 0, total: 5 },
      familyCoopStats: { matches: 0, coopWins: 0, bestCombo: 0 },
      lastPlayedGame: null,
      claimedUniversalRewards: {},
      dailyPlan: null,
      totalWrongCleared: 0,
      stats: createEmptyStats(),
      tagStats: {},
      wrongPool: [],
      customQuestions: [],
      customPacks: []
    };
  }

  function normalizeQuestion(q, rng) {
    if (!isPlainObject(q)) return null;
    const subject = SUBJECT_ALIASES[String(q.subject || '').trim().toLowerCase()] ||
      SUBJECT_ALIASES[String(q.subject || '').trim()];
    if (!subject) return null;
    const prompt = String(q.prompt || '').trim();
    const options = Array.isArray(q.options)
      ? q.options.map(opt => String(opt || '').trim()).filter(Boolean)
      : [];
    if (!prompt || options.length < 2) return null;
    if (new Set(options).size !== options.length) return null;
    const answer = Number.isInteger(q.answer) ? q.answer : 0;
    if (answer < 0 || answer >= options.length) return null;
    const rand = typeof rng === 'function' ? rng : Math.random;
    const id = typeof q.id === 'string' && q.id.trim()
      ? q.id.trim()
      : 'custom-' + Date.now() + '-' + Math.floor(rand() * 100000);

    const item = {
      id,
      subject,
      tag: String(q.tag || '家长出题').trim() || '家长出题',
      prompt,
      options: options.slice(),
      answer,
      explain: String(q.explain || '家长自定义巩固题，答对真棒！').trim()
    };
    if (typeof q.speakText === 'string' && q.speakText.trim()) {
      item.speakText = q.speakText.trim();
    }
    return item;
  }

  function normalizeWrongItem(w, fallbackGame) {
    const base = normalizeQuestion(w);
    if (!base) return null;
    const rightStreak = Math.max(0, Number(w.rightStreak) || 0);
    const rawStage = Number.isInteger(w.reviewStage) ? w.reviewStage : rightStreak;
    const reviewStage = Math.max(0, Math.min(SRS_INTERVAL_DAYS.length, rawStage));
    const updatedAt = Number(w.updatedAt) || Date.now();
    // 旧数据没有 nextReviewAt 时默认设为 0（立即到期复习，不丢任何历史错题）
    const nextReviewAt = Number.isFinite(Number(w.nextReviewAt)) ? Number(w.nextReviewAt) : 0;
    const lastReviewedAt = Number.isFinite(Number(w.lastReviewedAt)) ? Number(w.lastReviewedAt) : updatedAt;
    const intervalDays = Number.isFinite(Number(w.intervalDays))
      ? Math.max(0, Number(w.intervalDays))
      : (reviewStage > 0 ? SRS_INTERVAL_DAYS[reviewStage - 1] : 0);
    const extra = {};
    if (typeof w.word === 'string' && w.word.trim()) extra.word = w.word.trim();
    if (typeof w.zh === 'string' && w.zh.trim()) extra.zh = w.zh.trim();
    if (typeof w.spellAnswer === 'string' && w.spellAnswer.trim()) extra.spellAnswer = w.spellAnswer.trim();
    return {
      ...base,
      ...extra,
      wrongCount: Math.max(1, Number(w.wrongCount) || 1),
      rightStreak,
      reviewStage,
      intervalDays,
      nextReviewAt,
      lastReviewedAt,
      sourceGame: typeof w.sourceGame === 'string' ? w.sourceGame : (fallbackGame || 'shared'),
      updatedAt
    };
  }

  function mergeQuestionLists(baseList, extraList) {
    const merged = [];
    const seenIds = new Set();
    const seenKeys = new Set();
    let added = 0;

    for (const q of baseList) {
      const item = normalizeQuestion(q);
      if (!item) continue;
      const key = `${item.subject}::${item.prompt}`;
      if (seenIds.has(item.id) || seenKeys.has(key)) continue;
      seenIds.add(item.id);
      seenKeys.add(key);
      merged.push(item);
    }

    for (const q of extraList) {
      const item = normalizeQuestion(q);
      if (!item) continue;
      const key = `${item.subject}::${item.prompt}`;
      if (seenIds.has(item.id) || seenKeys.has(key)) continue;
      seenIds.add(item.id);
      seenKeys.add(key);
      merged.push(item);
      added += 1;
    }

    return { merged, added };
  }

  function mergeWrongLists(baseList, extraList, fallbackGame) {
    const byId = new Map();
    for (const raw of baseList) {
      const item = normalizeWrongItem(raw, fallbackGame);
      if (item) byId.set(item.id, item);
    }
    for (const raw of extraList) {
      const item = normalizeWrongItem(raw, fallbackGame);
      if (!item) continue;
      if (!byId.has(item.id)) {
        byId.set(item.id, item);
      }
    }
    return Array.from(byId.values());
  }

  function migrateLegacyData(storage, profile) {
    if (!storage || typeof storage.getItem !== 'function') return false;
    let changed = false;

    const legacyCustom = safeParse(storage.getItem(LEGACY_CUSTOM_Q_KEY));
    if (Array.isArray(legacyCustom) && legacyCustom.length > 0) {
      const { merged, added } = mergeQuestionLists(profile.customQuestions, legacyCustom);
      if (added > 0) {
        profile.customQuestions = merged;
        changed = true;
      }
    }

    const legacyBlock = safeParse(storage.getItem(LEGACY_BLOCK_SAVE_KEY));
    if (isPlainObject(legacyBlock) && Array.isArray(legacyBlock.wrongPool) && legacyBlock.wrongPool.length > 0) {
      const before = profile.wrongPool.length;
      profile.wrongPool = mergeWrongLists(profile.wrongPool, legacyBlock.wrongPool, 'block-academy');
      if (profile.wrongPool.length !== before) changed = true;
    }

    const legacyIsland = safeParse(storage.getItem(LEGACY_ISLAND_SAVE_KEY));
    if (isPlainObject(legacyIsland) && Array.isArray(legacyIsland.wrongPool) && legacyIsland.wrongPool.length > 0) {
      const before = profile.wrongPool.length;
      profile.wrongPool = mergeWrongLists(profile.wrongPool, legacyIsland.wrongPool, 'island-adventure');
      if (profile.wrongPool.length !== before) changed = true;
    }

    return changed;
  }

  function normalizeProfile(raw, now) {
    const profile = createEmptyProfile(now);
    if (!isPlainObject(raw)) return profile;
    if (isPlainObject(raw.study)) profile.study = raw.study;

    if (Number.isInteger(raw.dailyGoal) && raw.dailyGoal >= 5 && raw.dailyGoal <= 200) {
      profile.dailyGoal = raw.dailyGoal;
    }

    if (Array.isArray(raw.enabledPacks)) {
      const cleaned = Array.from(new Set(
        raw.enabledPacks.map(id => String(id || '').trim()).filter(Boolean)
      ));
      if (cleaned.length > 0) profile.enabledPacks = cleaned;
    }

    const today = formatDateKey(now);
    if (isPlainObject(raw.dailyProgress) && raw.dailyProgress.date === today) {
      const total = Math.max(0, Number(raw.dailyProgress.total) || 0);
      const correct = Math.max(0, Number(raw.dailyProgress.correct) || 0);
      profile.dailyProgress = {
        date: today,
        total,
        correct,
        firstTryTotal: Math.max(0, Number(raw.dailyProgress.firstTryTotal ?? total) || 0),
        firstTryCorrect: Math.max(0, Number(raw.dailyProgress.firstTryCorrect ?? correct) || 0),
        effectiveTotal: Math.max(0, Number(raw.dailyProgress.effectiveTotal ?? total) || 0),
        effectiveCorrect: Math.max(0, Number(raw.dailyProgress.effectiveCorrect ?? correct) || 0)
      };
    }

    if (isPlainObject(raw.dailyHistory)) {
      const dateKeys = Object.keys(raw.dailyHistory)
        .filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && isPlainObject(raw.dailyHistory[k]))
        .sort()
        .slice(-90);
      for (const dk of dateKeys) {
        const entry = raw.dailyHistory[dk];
        const total = Math.max(0, Number(entry.total) || 0);
        const correct = Math.max(0, Number(entry.correct) || 0);
        const subjects = {};
        for (const s of SUBJECTS) {
          const se = isPlainObject(entry.subjects) && isPlainObject(entry.subjects[s]) ? entry.subjects[s] : null;
          if (se) {
            const st = Math.max(0, Number(se.total) || 0);
            const sc = Math.max(0, Number(se.correct) || 0);
            subjects[s] = {
              total: st,
              correct: sc,
              firstTryTotal: Math.max(0, Number(se.firstTryTotal ?? st) || 0),
              firstTryCorrect: Math.max(0, Number(se.firstTryCorrect ?? sc) || 0)
            };
          }
        }
        const games = {};
        if (isPlainObject(entry.games)) {
          for (const [gid, cnt] of Object.entries(entry.games)) {
            const n = Math.max(0, Number(cnt) || 0);
            if (gid && n > 0) games[gid] = n;
          }
        }
        profile.dailyHistory[dk] = {
          total,
          correct,
          firstTryTotal: Math.max(0, Number(entry.firstTryTotal ?? total) || 0),
          firstTryCorrect: Math.max(0, Number(entry.firstTryCorrect ?? correct) || 0),
          effectiveTotal: Math.max(0, Number(entry.effectiveTotal ?? total) || 0),
          effectiveCorrect: Math.max(0, Number(entry.effectiveCorrect ?? correct) || 0),
          wrongCleared: Math.max(0, Number(entry.wrongCleared) || 0),
          wrongReviewed: Math.max(0, Number(entry.wrongReviewed) || 0),
          games,
          subjects
        };
      }
    }

    if (isPlainObject(raw.stats)) {
      for (const subject of SUBJECTS) {
        if (isPlainObject(raw.stats[subject])) {
          const total = Math.max(0, Number(raw.stats[subject].total) || 0);
          const correct = Math.max(0, Number(raw.stats[subject].correct) || 0);
          profile.stats[subject] = {
            total,
            correct,
            firstTryTotal: Math.max(0, Number(raw.stats[subject].firstTryTotal ?? total) || 0),
            firstTryCorrect: Math.max(0, Number(raw.stats[subject].firstTryCorrect ?? correct) || 0),
            effectiveTotal: Math.max(0, Number(raw.stats[subject].effectiveTotal ?? total) || 0),
            effectiveCorrect: Math.max(0, Number(raw.stats[subject].effectiveCorrect ?? correct) || 0)
          };
        }
      }
    }

    if (isPlainObject(raw.gameStats)) {
      for (const [gid, val] of Object.entries(raw.gameStats)) {
        if (!gid || !isPlainObject(val)) continue;
        const total = Math.max(0, Number(val.total) || 0);
        const correct = Math.max(0, Number(val.correct) || 0);
        profile.gameStats[gid] = {
          total,
          correct,
          firstTryTotal: Math.max(0, Number(val.firstTryTotal ?? total) || 0),
          firstTryCorrect: Math.max(0, Number(val.firstTryCorrect ?? correct) || 0),
          effectiveTotal: Math.max(0, Number(val.effectiveTotal ?? total) || 0),
          effectiveCorrect: Math.max(0, Number(val.effectiveCorrect ?? correct) || 0),
          lastPlayedAt: Number(val.lastPlayedAt) || 0
        };
      }
    }

    if (isPlainObject(raw.tagStats)) {
      for (const [key, val] of Object.entries(raw.tagStats)) {
        if (!isPlainObject(val) || !SUBJECTS.includes(val.subject)) continue;
        const total = Math.max(0, Number(val.total) || 0);
        const correct = Math.max(0, Number(val.correct) || 0);
        profile.tagStats[key] = {
          subject: val.subject,
          tag: String(val.tag || '综合').trim() || '综合',
          total,
          correct,
          firstTryTotal: Math.max(0, Number(val.firstTryTotal ?? total) || 0),
          firstTryCorrect: Math.max(0, Number(val.firstTryCorrect ?? correct) || 0),
          recentResults: Array.isArray(val.recentResults)
            ? val.recentResults.slice(-10).map(Boolean)
            : []
        };
      }
    }

    if (Array.isArray(raw.wrongPool)) {
      profile.wrongPool = mergeWrongLists([], raw.wrongPool, 'shared');
    }

    if (Array.isArray(raw.customQuestions)) {
      profile.customQuestions = mergeQuestionLists([], raw.customQuestions).merged;
    }

    if (Array.isArray(raw.customPacks)) {
      const seenPackIds = new Set();
      profile.customPacks = raw.customPacks
        .filter(p => isPlainObject(p) && typeof p.id === 'string' && p.id.trim() && typeof p.name === 'string' && p.name.trim())
        .map(p => {
          const qs = Array.isArray(p.questions) ? mergeQuestionLists([], p.questions).merged : [];
          return {
            id: p.id.trim(),
            name: p.name.trim(),
            desc: String(p.desc || '家长自建题库包').trim(),
            questions: qs,
            createdAt: typeof p.createdAt === 'string' ? p.createdAt : new Date().toISOString()
          };
        })
        .filter(p => {
          if (p.questions.length === 0 || seenPackIds.has(p.id)) return false;
          seenPackIds.add(p.id);
          return true;
        });
    }

    if (Array.isArray(raw.checkInDates)) {
      profile.checkInDates = Array.from(new Set(
        raw.checkInDates.filter(d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
      )).sort().slice(-90);
    }

    if (Array.isArray(raw.gamesPlayed)) {
      profile.gamesPlayed = Array.from(new Set(
        raw.gamesPlayed.filter(g => typeof g === 'string' && g.trim())
      ));
    }

    if (Number.isFinite(Number(raw.totalWrongCleared))) {
      profile.totalWrongCleared = Math.max(0, Number(raw.totalWrongCleared));
    }

    if (isPlainObject(raw.growth)) {
      const claimedMissions = {};
      if (isPlainObject(raw.growth.claimedMissions)) {
        const keys = Object.keys(raw.growth.claimedMissions).sort().slice(-30);
        for (const k of keys) {
          const val = raw.growth.claimedMissions[k];
          if (isPlainObject(val)) {
            claimedMissions[k] = {
              tasks: Array.isArray(val.tasks) ? Array.from(new Set(val.tasks.map(String))) : [],
              allDoneBonus: Boolean(val.allDoneBonus)
            };
          }
        }
      }
      profile.growth = {
        xp: Math.max(0, Number(raw.growth.xp) || 0),
        stars: Math.max(0, Number(raw.growth.stars) || 0),
        claimedMissions
      };
    } else {
      profile.growth = bootstrapGrowthFromLegacy(profile);
    }

    if (isPlainObject(raw.dailyPlan) && raw.dailyPlan.date === today && Array.isArray(raw.dailyPlan.tasks)) {
      profile.dailyPlan = raw.dailyPlan;
    }

    if (isPlainObject(raw.adaptiveDifficulty)) {
      for (const s of SUBJECTS) {
        const d = raw.adaptiveDifficulty[s];
        if (isPlainObject(d)) {
          const lvl = Number.isInteger(d.level) ? Math.max(0, Math.min(2, d.level)) : 1;
          profile.adaptiveDifficulty[s] = {
            level: lvl,
            recent: Array.isArray(d.recent) ? d.recent.slice(-6).map(Boolean) : [],
            recentSpeeds: Array.isArray(d.recentSpeeds)
              ? d.recentSpeeds.slice(-8).map(v => Math.max(200, Math.min(120000, Math.round(Number(v) || 0)))).filter(v => v >= 200)
              : [],
            streak: Math.max(0, Number(d.streak) || 0),
            missStreak: Math.max(0, Number(d.missStreak) || 0)
          };
        }
      }
    }

    if (isPlainObject(raw.islandHome)) {
      const ih = raw.islandHome;
      const buildings = {};
      if (isPlainObject(ih.buildings)) {
        for (const [bid, lvl] of Object.entries(ih.buildings)) {
          const n = Math.max(0, Math.floor(Number(lvl) || 0));
          if (bid && n > 0) buildings[bid] = n;
        }
      }
      if (!buildings.cottage) buildings.cottage = 1;
      const pets = Array.isArray(ih.pets)
        ? ih.pets.filter(p => isPlainObject(p) && typeof p.id === 'string' && p.id.trim()).map(p => ({
            id: p.id.trim(),
            name: String(p.name || p.id).trim().slice(0, 16),
            level: Math.max(1, Math.floor(Number(p.level) || 1)),
            exp: Math.max(0, Math.floor(Number(p.exp) || 0)),
            mood: Math.max(0, Math.min(100, Math.floor(Number(p.mood ?? 80) || 80))),
            fedToday: typeof p.fedToday === 'string' ? p.fedToday : '',
            adoptedAt: Number(p.adoptedAt) || Date.now()
          }))
        : [];
      const claimedRewards = {};
      if (isPlainObject(ih.claimedRewards)) {
        const keys = Object.keys(ih.claimedRewards).slice(-200);
        for (const k of keys) {
          if (ih.claimedRewards[k]) claimedRewards[k] = true;
        }
      }
      profile.islandHome = {
        coins: Math.max(0, Math.floor(Number(ih.coins) || 0)),
        totalCoinsEarned: Math.max(0, Math.floor(Number(ih.totalCoinsEarned ?? ih.coins) || 0)),
        buildings,
        pets,
        decorations: Array.isArray(ih.decorations) ? Array.from(new Set(ih.decorations.map(String))) : [],
        claimedRewards,
        bootstrapped: true
      };
    } else {
      const legacyBonus = Math.min(300, sumCorrect(profile) * 5);
      profile.islandHome = {
        coins: 30 + legacyBonus,
        totalCoinsEarned: 30 + legacyBonus,
        buildings: { cottage: 1 },
        pets: [],
        decorations: [],
        claimedRewards: {},
        bootstrapped: true
      };
    }

    if (isPlainObject(raw.adventureWorld)) {
      const aw = raw.adventureWorld;
      const completedNodes = {};
      if (isPlainObject(aw.completedNodes)) {
        for (const [nid, info] of Object.entries(aw.completedNodes)) {
          if (!nid || !isPlainObject(info)) continue;
          completedNodes[nid] = {
            stars: Math.max(1, Math.min(3, Math.floor(Number(info.stars) || 1))),
            completedAt: Number(info.completedAt) || Date.now(),
            bestScore: Math.max(0, Number(info.bestScore) || 0)
          };
        }
      }
      profile.adventureWorld = {
        heroName: String(aw.heroName || '').trim().slice(0, 12),
        heroClass: String(aw.heroClass || 'explorer').trim() || 'explorer',
        equippedGear: Array.isArray(aw.equippedGear) ? Array.from(new Set(aw.equippedGear.map(String))) : [],
        unlockedGear: Array.isArray(aw.unlockedGear) ? Array.from(new Set(aw.unlockedGear.map(String))) : [],
        completedNodes,
        claimedChests: Array.isArray(aw.claimedChests) ? Array.from(new Set(aw.claimedChests.map(String))) : [],
        activeExpedition: isPlainObject(aw.activeExpedition) ? aw.activeExpedition : null
      };
    }

    if (isPlainObject(raw.spriteCodex)) {
      const sc = raw.spriteCodex;
      const owned = {};
      if (isPlainObject(sc.owned)) {
        for (const [sid, entry] of Object.entries(sc.owned)) {
          if (!sid || !isPlainObject(entry)) continue;
          owned[sid] = {
            id: sid,
            level: Math.max(1, Math.min(20, Math.floor(Number(entry.level) || 1))),
            exp: Math.max(0, Math.floor(Number(entry.exp) || 0)),
            stage: Math.max(1, Math.min(3, Math.floor(Number(entry.stage) || 1))),
            skillLevel: Math.max(1, Math.min(5, Math.floor(Number(entry.skillLevel) || 1))),
            skillNodes: isPlainObject(entry.skillNodes) ? Object.assign({}, entry.skillNodes) : {},
            branch: typeof entry.branch === 'string' && entry.branch.trim() ? entry.branch.trim().slice(0, 24) : null,
            bond: Math.max(0, Math.min(100, Math.floor(Number(entry.bond) || 10))),
            capturedAt: Number(entry.capturedAt) || Date.now()
          };
        }
      }
      const teamIds = Array.isArray(sc.teamIds)
        ? Array.from(new Set(sc.teamIds.map(String).filter(id => Boolean(owned[id])))).slice(0, 3)
        : [];
      const expeditions = Array.isArray(sc.expeditions)
        ? sc.expeditions.filter(e => isPlainObject(e) && e.id && e.spriteId).slice(-12)
        : [];
      profile.spriteCodex = {
        owned,
        activePartnerId: typeof sc.activePartnerId === 'string' && owned[sc.activePartnerId] ? sc.activePartnerId : null,
        teamIds,
        expeditions,
        battlesWon: Math.max(0, Math.floor(Number(sc.battlesWon) || 0)),
        captures: Math.max(Object.keys(owned).length, Math.floor(Number(sc.captures) || 0)),
        parentBattles: Math.max(0, Math.floor(Number(sc.parentBattles) || 0))
      };
    }

    if (isPlainObject(raw.weeklyChallenge)) {
      const wc = raw.weeklyChallenge;
      const claimedTasks = isPlainObject(wc.claimedTasks) ? Object.assign({}, wc.claimedTasks) : {};
      const familyContributions = isPlainObject(wc.familyContributions) ? Object.assign({}, wc.familyContributions) : {};
      const familyClaimed = isPlainObject(wc.familyClaimed) ? Object.assign({}, wc.familyClaimed) : {};
      const unlockedOutfits = Array.isArray(wc.unlockedOutfits) ? Array.from(new Set(wc.unlockedOutfits.map(String))) : [];
      const unlockedDecors = Array.isArray(wc.unlockedDecors) ? Array.from(new Set(wc.unlockedDecors.map(String))) : [];
      const claimedSeasonMilestones = isPlainObject(wc.claimedSeasonMilestones) ? Object.assign({}, wc.claimedSeasonMilestones) : {};
      const seasonBadges = Array.isArray(wc.seasonBadges) ? Array.from(new Set(wc.seasonBadges.map(String))) : [];
      profile.weeklyChallenge = {
        weekKey: typeof wc.weekKey === 'string' ? wc.weekKey : '',
        seasonId: typeof wc.seasonId === 'string' ? wc.seasonId : '',
        seasonPoints: Math.max(0, Math.floor(Number(wc.seasonPoints) || 0)),
        claimedTasks,
        familyContributions,
        familyClaimed,
        unlockedOutfits,
        unlockedDecors,
        claimedSeasonMilestones,
        seasonBadges,
        equippedOutfit: typeof wc.equippedOutfit === 'string' && unlockedOutfits.includes(wc.equippedOutfit) ? wc.equippedOutfit : null
      };
    }

    if (isPlainObject(raw.speakingProgress)) {
      const sp = raw.speakingProgress;
      const scenesCleared = {};
      if (isPlainObject(sp.scenesCleared)) {
        for (const [scId, info] of Object.entries(sp.scenesCleared)) {
          if (!scId || !isPlainObject(info)) continue;
          scenesCleared[scId] = {
            stars: Math.max(1, Math.min(3, Math.floor(Number(info.stars) || 1))),
            bestScore: Math.max(0, Math.min(100, Math.floor(Number(info.bestScore) || 0))),
            clears: Math.max(1, Math.floor(Number(info.clears) || 1))
          };
        }
      }
      profile.speakingProgress = {
        totalSessions: Math.max(0, Math.floor(Number(sp.totalSessions) || 0)),
        totalStars: Math.max(0, Math.floor(Number(sp.totalStars) || 0)),
        scenesCleared,
        parentVoiceUploadConsent: Boolean(sp.parentVoiceUploadConsent),
        parentCloudSpeechConsent: Boolean(sp.parentCloudSpeechConsent),
        recentScores: Array.isArray(sp.recentScores) ? sp.recentScores.slice(-20) : []
      };
    }

    if (isPlainObject(raw.coachState)) {
      const cs = raw.coachState;
      profile.coachState = {
        dailyPlanDate: typeof cs.dailyPlanDate === 'string' ? cs.dailyPlanDate : '',
        dailyPlan: isPlainObject(cs.dailyPlan) ? cs.dailyPlan : null,
        completedSteps: isPlainObject(cs.completedSteps) ? Object.assign({}, cs.completedSteps) : {},
        socraticSessions: Math.max(0, Math.floor(Number(cs.socraticSessions) || 0)),
        parentAiConsent: Boolean(cs.parentAiConsent)
      };
    }

    if (isPlainObject(raw.scienceLab)) {
      const sl = raw.scienceLab;
      profile.scienceLab = {
        completedExperiments: isPlainObject(sl.completedExperiments) ? Object.assign({}, sl.completedExperiments) : {},
        badges: Array.isArray(sl.badges) ? Array.from(new Set(sl.badges.map(String))) : [],
        savedCircuits: Array.isArray(sl.savedCircuits) ? sl.savedCircuits.slice(-10) : []
      };
    }

    if (isPlainObject(raw.openWorld)) {
      const ow = raw.openWorld;
      const pos = isPlainObject(ow.playerPos)
        ? {
            x: Math.max(4, Math.min(96, Number(ow.playerPos.x) || 50)),
            y: Math.max(4, Math.min(96, Number(ow.playerPos.y) || 52))
          }
        : { x: 50, y: 52 };
      const discoveredZones = Array.isArray(ow.discoveredZones) && ow.discoveredZones.length > 0
        ? Array.from(new Set(['central-plaza'].concat(ow.discoveredZones.map(String))))
        : ['central-plaza'];
      profile.openWorld = {
        playerPos: pos,
        discoveredZones,
        hiddenZonesUnlocked: Array.isArray(ow.hiddenZonesUnlocked) ? Array.from(new Set(ow.hiddenZonesUnlocked.map(String))) : [],
        teamIds: Array.isArray(ow.teamIds) ? Array.from(new Set(ow.teamIds.map(String))).slice(0, 3) : [],
        completedQuests: isPlainObject(ow.completedQuests) ? Object.assign({}, ow.completedQuests) : {},
        npcTalked: Array.isArray(ow.npcTalked) ? Array.from(new Set(ow.npcTalked.map(String))) : [],
        dungeonClears: isPlainObject(ow.dungeonClears) ? Object.assign({}, ow.dungeonClears) : {},
        activeQuestId: typeof ow.activeQuestId === 'string' ? ow.activeQuestId : 'quest-welcome',
        claimedWorldRewards: isPlainObject(ow.claimedWorldRewards) ? Object.assign({}, ow.claimedWorldRewards) : {}
      };
    }

    if (isPlainObject(raw.dreamCity)) {
      const dc = raw.dreamCity;
      profile.dreamCity = {
        cityName: String(dc.cityName || '星光梦想城').trim().slice(0, 16) || '星光梦想城',
        districtUpgrades: isPlainObject(dc.districtUpgrades) ? Object.assign({}, dc.districtUpgrades) : {},
        decorations: Array.isArray(dc.decorations) ? dc.decorations.slice(-60) : [],
        claimedMilestones: isPlainObject(dc.claimedMilestones) ? Object.assign({}, dc.claimedMilestones) : {},
        lastVisitedAt: Number(dc.lastVisitedAt) || 0
      };
    }

    if (isPlainObject(raw.aiPet)) {
      const ap = raw.aiPet;
      profile.aiPet = {
        name: String(ap.name || '星芽').trim().slice(0, 16) || '星芽',
        species: String(ap.species || 'star-fox').trim() || 'star-fox',
        color: String(ap.color || '#ffce53').trim() || '#ffce53',
        accessory: String(ap.accessory || 'star-scarf').trim() || 'star-scarf',
        personality: String(ap.personality || 'curious').trim() || 'curious',
        linkedSpriteId: typeof ap.linkedSpriteId === 'string' && ap.linkedSpriteId.trim() ? ap.linkedSpriteId.trim() : null,
        level: Math.max(1, Math.min(30, Math.floor(Number(ap.level) || 1))),
        exp: Math.max(0, Math.floor(Number(ap.exp) || 0)),
        form: Math.max(1, Math.min(4, Math.floor(Number(ap.form) || 1))),
        mood: Math.max(0, Math.min(100, Math.floor(Number(ap.mood ?? 85) || 85))),
        skills: Array.isArray(ap.skills) && ap.skills.length > 0 ? Array.from(new Set(ap.skills.map(String))) : ['cheer-spark'],
        interactionsCount: Math.max(0, Math.floor(Number(ap.interactionsCount) || 0)),
        parentAiChatConsent: Boolean(ap.parentAiChatConsent),
        parentCloudSpeechConsent: Boolean(ap.parentCloudSpeechConsent)
      };
    }

    if (isPlainObject(raw.openWorld3d)) {
      const ow3 = raw.openWorld3d;
      profile.openWorld3d = {
        playerPos: isPlainObject(ow3.playerPos)
          ? {
              x: Number.isFinite(Number(ow3.playerPos.x)) ? Math.max(-180, Math.min(180, Number(ow3.playerPos.x))) : 0,
              y: Number.isFinite(Number(ow3.playerPos.y)) ? Math.max(-10, Math.min(40, Number(ow3.playerPos.y))) : 0,
              z: Number.isFinite(Number(ow3.playerPos.z)) ? Math.max(-180, Math.min(180, Number(ow3.playerPos.z))) : 0
            }
          : { x: 0, y: 0, z: 0 },
        weather: ['sunny', 'rain', 'snow', 'aurora'].includes(ow3.weather) ? ow3.weather : 'sunny',
        timePhase: ['dawn', 'morning', 'noon', 'sunset', 'night'].includes(ow3.timePhase) ? ow3.timePhase : 'morning',
        discoveredLandmarks: Array.isArray(ow3.discoveredLandmarks) && ow3.discoveredLandmarks.length > 0
          ? Array.from(new Set(['central-star-plaza'].concat(ow3.discoveredLandmarks.map(String))))
          : ['central-star-plaza'],
        completedQuests: isPlainObject(ow3.completedQuests) ? Object.assign({}, ow3.completedQuests) : {},
        activeQuest: isPlainObject(ow3.activeQuest) ? ow3.activeQuest : null,
        npcTalked: Array.isArray(ow3.npcTalked) ? Array.from(new Set(ow3.npcTalked.map(String))) : [],
        claimedRewards: isPlainObject(ow3.claimedRewards) ? Object.assign({}, ow3.claimedRewards) : {}
      };
    }

    if (isPlainObject(raw.onboardingDone)) {
      const doneMap = {};
      for (const [gid, val] of Object.entries(raw.onboardingDone)) {
        if (gid && val) doneMap[gid] = true;
      }
      profile.onboardingDone = doneMap;
    }

    if (Array.isArray(raw.answerTelemetry)) {
      profile.answerTelemetry = raw.answerTelemetry
        .filter(e => isPlainObject(e) && SUBJECTS.includes(e.subject))
        .slice(-120)
        .map(e => ({
          ts: Number(e.ts) || Date.now(),
          subject: e.subject,
          tag: String(e.tag || '综合').slice(0, 24),
          game: String(e.game || 'shared').slice(0, 32),
          correct: Boolean(e.correct),
          firstTry: e.firstTry !== false,
          hintUsed: Boolean(e.hintUsed),
          responseMs: Number.isFinite(Number(e.responseMs)) && Number(e.responseMs) > 0
            ? Math.max(200, Math.min(120000, Math.round(Number(e.responseMs))))
            : null
        }));
    }

    if (Array.isArray(raw.favorites)) {
      profile.favorites = Array.from(new Set(raw.favorites.map(String).filter(Boolean))).slice(0, 40);
    }

    if (Array.isArray(raw.interests)) {
      profile.interests = Array.from(new Set(raw.interests.map(String).filter(Boolean))).slice(0, 12);
    }

    if (Number.isFinite(Number(raw.age)) && Number(raw.age) >= 4 && Number(raw.age) <= 15) {
      profile.age = Math.round(Number(raw.age));
    }

    if (isPlainObject(raw.checkpoints)) {
      const cps = {};
      for (const [cid, cp] of Object.entries(raw.checkpoints)) {
        if (!cid || !isPlainObject(cp)) continue;
        const gid = String(cp.gameId || cid);
        if (cp.cleared) {
          cps[gid] = {
            gameId: gid,
            cleared: true,
            clearedAt: Number(cp.clearedAt) || Number(cp.updatedAt) || Date.now(),
            updatedAt: Number(cp.updatedAt) || Number(cp.clearedAt) || Date.now()
          };
          continue;
        }
        const safeHref = sanitizeCheckpointHref(gid, cp.href);
        if (!safeHref) continue;
        const safeSnap = sanitizeCheckpointSnapshot(cp.snapshot);
        const kind = safeSnap
          ? 'snapshot'
          : (cp.kind === 'persistent-save' ? 'persistent-save' : 'recent');
        cps[gid] = {
          gameId: gid,
          name: String(cp.name || gid).slice(0, 32),
          href: safeHref,
          summary: String(cp.summary || (kind === 'recent' ? '最近打开 · 返回游戏' : '已保存进度，点击继续')).slice(0, 96),
          deviceMode: String(cp.deviceMode || '').slice(0, 16),
          kind,
          resumable: kind === 'snapshot' || kind === 'persistent-save',
          runId: cp.runId ? String(cp.runId).slice(0, 48) : '',
          snapshot: safeSnap,
          updatedAt: Number(cp.updatedAt) || Date.now()
        };
      }
      profile.checkpoints = cps;
    }

    if (isPlainObject(raw.phoneDailyChallenge)) {
      profile.phoneDailyChallenge = {
        date: String(raw.phoneDailyChallenge.date || ''),
        completed: Boolean(raw.phoneDailyChallenge.completed),
        score: Math.max(0, Number(raw.phoneDailyChallenge.score) || 0),
        total: Math.max(1, Number(raw.phoneDailyChallenge.total) || 5)
      };
    }

    if (isPlainObject(raw.familyCoopStats)) {
      profile.familyCoopStats = {
        matches: Math.max(0, Number(raw.familyCoopStats.matches) || 0),
        coopWins: Math.max(0, Number(raw.familyCoopStats.coopWins) || 0),
        bestCombo: Math.max(0, Number(raw.familyCoopStats.bestCombo) || 0)
      };
    }

    if (isPlainObject(raw.lastPlayedGame) && raw.lastPlayedGame.id && raw.lastPlayedGame.href) {
      profile.lastPlayedGame = {
        id: String(raw.lastPlayedGame.id),
        name: String(raw.lastPlayedGame.name || raw.lastPlayedGame.id).slice(0, 24),
        href: String(raw.lastPlayedGame.href),
        playedAt: Number(raw.lastPlayedGame.playedAt) || Date.now()
      };
    }

    if (isPlainObject(raw.dailyAdventure)) {
      const da = raw.dailyAdventure;
      profile.dailyAdventure = {
        date: typeof da.date === 'string' ? da.date : '',
        phaseIndex: Math.max(0, Math.min(4, Math.floor(Number(da.phaseIndex) || 0))),
        phases: isPlainObject(da.phases) ? JSON.parse(JSON.stringify(da.phases)) : {},
        completed: Boolean(da.completed),
        completedAt: Number(da.completedAt) || 0,
        totalSeconds: Math.max(0, Math.floor(Number(da.totalSeconds) || 0)),
        summary: isPlainObject(da.summary) ? Object.assign({}, da.summary) : null
      };
    }

    if (isPlainObject(raw.claimedUniversalRewards)) {
      const map = {};
      for (const [rk, rv] of Object.entries(raw.claimedUniversalRewards)) {
        if (rk && rv) map[rk] = true;
      }
      profile.claimedUniversalRewards = map;
    }

    return profile;
  }

  function getProfileStorageKey(profileId) {
    return !profileId || profileId === DEFAULT_PROFILE_ID
      ? PROFILE_KEY
      : `${PROFILE_KEY}::${profileId}`;
  }

  function getActiveProfileId(storage) {
    return loadProfilesMeta(storage).activeId || DEFAULT_PROFILE_ID;
  }

  function getScopedStorageKey(storage, baseKey, profileIdOverride) {
    const pid = profileIdOverride || getActiveProfileId(storage);
    return !pid || pid === DEFAULT_PROFILE_ID ? baseKey : `${baseKey}::${pid}`;
  }

  function getLastSaveError() {
    return lastSaveError;
  }

  function formatStorageError(err) {
    const detail = err && err.message ? `（${err.message}）` : '';
    return `${STORAGE_WRITE_ERROR}${detail}`;
  }

  function createDefaultMeta() {
    return {
      version: 1,
      activeId: DEFAULT_PROFILE_ID,
      parentLockEnabled: false,
      profiles: [{ id: DEFAULT_PROFILE_ID, name: '小队长', avatar: '🧢' }]
    };
  }

  function loadProfilesMeta(storage) {
    if (!storage || typeof storage.getItem !== 'function') return createDefaultMeta();
    const raw = safeParse(storage.getItem(PROFILES_META_KEY));
    if (!isPlainObject(raw) || !Array.isArray(raw.profiles) || raw.profiles.length === 0) {
      return createDefaultMeta();
    }
    const seen = new Set();
    const profiles = [];
    for (const p of raw.profiles) {
      if (!isPlainObject(p) || typeof p.id !== 'string' || !p.id.trim() || seen.has(p.id)) continue;
      seen.add(p.id);
      profiles.push({
        id: p.id.trim(),
        name: String(p.name || '小玩家').trim().slice(0, 12) || '小玩家',
        avatar: String(p.avatar || '🧢').trim() || '🧢'
      });
    }
    if (profiles.length === 0) return createDefaultMeta();
    const activeId = profiles.some(p => p.id === raw.activeId) ? raw.activeId : profiles[0].id;
    return {
      version: 1,
      activeId,
      parentLockEnabled: Boolean(raw.parentLockEnabled),
      profiles
    };
  }

  function saveProfilesMeta(storage, meta) {
    if (!storage || typeof storage.setItem !== 'function') {
      lastSaveError = STORAGE_WRITE_ERROR;
      return { ok: false, error: lastSaveError };
    }
    try {
      storage.setItem(PROFILES_META_KEY, JSON.stringify(meta));
      lastSaveError = null;
      return { ok: true };
    } catch (err) {
      lastSaveError = formatStorageError(err);
      return { ok: false, error: lastSaveError };
    }
  }

  function listProfiles(storage) {
    const meta = loadProfilesMeta(storage);
    const activeProfile = meta.profiles.find(p => p.id === meta.activeId) || meta.profiles[0];
    return {
      activeId: meta.activeId,
      activeProfile,
      parentLockEnabled: meta.parentLockEnabled,
      profiles: meta.profiles.slice()
    };
  }

  function switchProfile(storage, profileId) {
    const meta = loadProfilesMeta(storage);
    if (!meta.profiles.some(p => p.id === profileId)) {
      return { ok: false, error: '未找到该小玩家档案' };
    }
    meta.activeId = profileId;
    const saved = saveProfilesMeta(storage, meta);
    if (!saved.ok) {
      return { ok: false, error: saved.error };
    }
    return { ok: true, activeId: profileId };
  }

  function createProfile(storage, opts, rng) {
    const options = opts || {};
    const meta = loadProfilesMeta(storage);
    if (meta.profiles.length >= MAX_PROFILES) {
      return { ok: false, error: `最多支持创建 ${MAX_PROFILES} 个小玩家档案` };
    }
    const name = String(options.name || '').trim().slice(0, 12);
    if (!name) return { ok: false, error: '请填写小玩家昵称' };
    const avatar = String(options.avatar || PROFILE_AVATARS[meta.profiles.length % PROFILE_AVATARS.length]).trim() || '🧢';
    const rand = typeof rng === 'function' ? rng : Math.random;
    const id = 'p-' + Date.now() + '-' + Math.floor(rand() * 1000);
    const entry = { id, name, avatar };

    const initial = createEmptyProfile();
    if (typeof options.gradePackId === 'string' && options.gradePackId.trim()) {
      initial.enabledPacks = [options.gradePackId.trim()];
    }
    const savedProfile = saveProfile(storage, initial, id);
    if (!savedProfile.ok) {
      return { ok: false, error: savedProfile.error };
    }

    meta.profiles.push(entry);
    meta.activeId = id;
    const savedMeta = saveProfilesMeta(storage, meta);
    if (!savedMeta.ok) {
      if (storage && typeof storage.removeItem === 'function') {
        try { storage.removeItem(getProfileStorageKey(id)); } catch (_) {}
      }
      return { ok: false, error: savedMeta.error };
    }
    return { ok: true, profile: entry };
  }

  function renameProfile(storage, profileId, name, avatar) {
    const meta = loadProfilesMeta(storage);
    const target = meta.profiles.find(p => p.id === profileId);
    if (!target) return { ok: false, error: '未找到该小玩家档案' };
    const cleaned = String(name || '').trim().slice(0, 12);
    if (!cleaned) return { ok: false, error: '昵称不能为空' };
    target.name = cleaned;
    if (avatar) target.avatar = String(avatar).trim();
    const saved = saveProfilesMeta(storage, meta);
    if (!saved.ok) return { ok: false, error: saved.error };
    return { ok: true, profile: target };
  }

  function deleteProfile(storage, profileId) {
    const meta = loadProfilesMeta(storage);
    if (meta.profiles.length <= 1) {
      return { ok: false, error: '至少需要保留 1 个小玩家档案' };
    }
    const idx = meta.profiles.findIndex(p => p.id === profileId);
    if (idx < 0) return { ok: false, error: '未找到该小玩家档案' };
    meta.profiles.splice(idx, 1);
    if (meta.activeId === profileId) {
      meta.activeId = meta.profiles[0].id;
    }
    const saved = saveProfilesMeta(storage, meta);
    if (!saved.ok) return { ok: false, error: saved.error };

    if (storage && typeof storage.removeItem === 'function') {
      if (typeof indexedDB !== 'undefined' && storage === globalThis.localStorage) {
        indexedDB.deleteDatabase('playlearn-sketches-' + profileId);
      }
      const keysToClean = [
        getProfileStorageKey(profileId),
        getScopedStorageKey(storage, AI_CACHE_BASE_KEY, profileId),
        ...GAME_SAVE_KEYS.map(baseKey => getScopedStorageKey(storage, baseKey, profileId))
      ];
      if (profileId === DEFAULT_PROFILE_ID) {
        keysToClean.push(LEGACY_CUSTOM_Q_KEY);
      }
      for (const k of keysToClean) {
        try { storage.removeItem(k); } catch (_) {}
      }
    }
    return { ok: true, activeId: meta.activeId };
  }

  function isParentLockEnabled(storage) {
    return loadProfilesMeta(storage).parentLockEnabled;
  }

  function setParentLockEnabled(storage, enabled) {
    const meta = loadProfilesMeta(storage);
    const prev = meta.parentLockEnabled;
    meta.parentLockEnabled = Boolean(enabled);
    const saved = saveProfilesMeta(storage, meta);
    if (!saved.ok) return prev;
    return meta.parentLockEnabled;
  }

  function createParentChallenge(rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    const a = 12 + Math.floor(rand() * 14); // 12..25
    const b = 3 + Math.floor(rand() * 6); // 3..8
    return {
      prompt: `家长验证：${a} × ${b} = ?`,
      answer: String(a * b)
    };
  }

  function saveProfile(storage, profile, profileIdOverride) {
    if (!storage || typeof storage.setItem !== 'function') {
      lastSaveError = STORAGE_WRITE_ERROR;
      return { ok: false, error: lastSaveError };
    }
    const targetId = profileIdOverride || loadProfilesMeta(storage).activeId || DEFAULT_PROFILE_ID;
    const key = getProfileStorageKey(targetId);
    const toPersist = targetId === DEFAULT_PROFILE_ID
      ? Object.assign({}, profile, { legacyMigrated: true })
      : profile;
    try {
      storage.setItem(key, JSON.stringify(toPersist));
      // 仅默认档案单向镜像旧自定义题键，绝不跨小玩家写入旧键避免串档
      if (targetId === DEFAULT_PROFILE_ID) {
        try {
          storage.setItem(LEGACY_CUSTOM_Q_KEY, JSON.stringify(toPersist.customQuestions || []));
        } catch (_) {}
      }
      lastSaveError = null;
      return { ok: true };
    } catch (err) {
      lastSaveError = formatStorageError(err);
      return { ok: false, error: lastSaveError };
    }
  }

  function loadProfile(storage, now) {
    if (!storage || typeof storage.getItem !== 'function') {
      return createEmptyProfile(now);
    }
    const meta = loadProfilesMeta(storage);
    const key = getProfileStorageKey(meta.activeId);
    const raw = safeParse(storage.getItem(key));
    const profile = normalizeProfile(raw, now);
    if (raw && raw.legacyMigrated) {
      profile.legacyMigrated = true;
    }

    // 仅默认档案首次升级时迁移 V1.0 旧键数据，已迁移过的档案不再回灌旧键
    if (!raw && meta.activeId === DEFAULT_PROFILE_ID) {
      const migrated = migrateLegacyData(storage, profile);
      if (migrated) {
        profile.legacyMigrated = true;
        saveProfile(storage, profile, DEFAULT_PROFILE_ID);
      }
    } else if (raw && !raw.legacyMigrated && meta.activeId === DEFAULT_PROFILE_ID) {
      const legacyCustom = safeParse(storage.getItem(LEGACY_CUSTOM_Q_KEY));
      if (Array.isArray(legacyCustom) && legacyCustom.length > 0 && profile.customQuestions.length === 0) {
        const { merged, added } = mergeQuestionLists(profile.customQuestions, legacyCustom);
        if (added > 0) {
          profile.customQuestions = merged;
          profile.legacyMigrated = true;
          saveProfile(storage, profile, DEFAULT_PROFILE_ID);
        }
      }
    }
    return profile;
  }

  function recordAnswer(storage, opts) {
    if (!storage || !opts || !isPlainObject(opts.question)) return null;
    const q = opts.question;
    const subject = SUBJECTS.includes(q.subject) ? q.subject : null;
    if (!subject) return null;

    const now = opts.now instanceof Date ? opts.now : new Date();
    const nowMs = now.getTime();
    const isCorrect = Boolean(opts.isCorrect);
    const isFirstAttempt = opts.isFirstAttempt !== false;
    const usedHint = Boolean(opts.usedHint);
    const assisted = Boolean(opts.assisted);
    const isEffective = isFirstAttempt && !usedHint && !assisted;
    const game = typeof opts.game === 'string' && opts.game.trim()
      ? opts.game.trim()
      : (typeof opts.gameId === 'string' && opts.gameId.trim() ? opts.gameId.trim() : 'shared');
    const profile = loadProfile(storage, now);

    // 1. 学科与每日统计（同题答错后的当场重试不重复虚增题量与首次正确率）
    const today = formatDateKey(now);
    if (profile.dailyProgress.date !== today) {
      profile.dailyProgress = createEmptyDailyProgress(now);
    }
    if (!profile.dailyHistory[today]) {
      profile.dailyHistory[today] = {
        total: 0,
        correct: 0,
        firstTryTotal: 0,
        firstTryCorrect: 0,
        effectiveTotal: 0,
        effectiveCorrect: 0,
        wrongCleared: 0,
        wrongReviewed: 0,
        games: {},
        subjects: {}
      };
    }
    const dayLog = profile.dailyHistory[today];
    if (!dayLog.subjects[subject]) {
      dayLog.subjects[subject] = { total: 0, correct: 0, firstTryTotal: 0, firstTryCorrect: 0 };
    }
    if (!isPlainObject(profile.growth)) {
      profile.growth = bootstrapGrowthFromLegacy(profile);
    }

    if (!isPlainObject(profile.islandHome)) {
      profile.islandHome = createEmptyIslandHome();
    }
    if (!isPlainObject(profile.adaptiveDifficulty)) {
      profile.adaptiveDifficulty = createEmptyDifficultyState();
    }

    let earnedXp = 0;
    let earnedCoins = 0;
    const rewardId = typeof opts.rewardId === 'string' && opts.rewardId.trim() ? opts.rewardId.trim() : null;
    const rewardAlreadyClaimed = Boolean(rewardId && profile.islandHome.claimedRewards && profile.islandHome.claimedRewards[rewardId]);
    if (isFirstAttempt) {
      profile.stats[subject].total += 1;
      profile.stats[subject].firstTryTotal += 1;
      profile.dailyProgress.total += 1;
      profile.dailyProgress.firstTryTotal += 1;
      dayLog.total += 1;
      dayLog.firstTryTotal += 1;
      dayLog.subjects[subject].total += 1;
      dayLog.subjects[subject].firstTryTotal += 1;

      if (isCorrect) {
        profile.stats[subject].correct += 1;
        profile.stats[subject].firstTryCorrect += 1;
        profile.dailyProgress.correct += 1;
        profile.dailyProgress.firstTryCorrect += 1;
        dayLog.correct += 1;
        dayLog.firstTryCorrect += 1;
        dayLog.subjects[subject].correct += 1;
        dayLog.subjects[subject].firstTryCorrect += 1;
        earnedXp += isEffective ? 10 : 6;
        if (!rewardAlreadyClaimed) earnedCoins += isEffective ? 15 : 10;
      } else {
        earnedXp += 3;
        if (!rewardAlreadyClaimed) earnedCoins += 3;
      }
      if (rewardId && !rewardAlreadyClaimed) {
        profile.islandHome.claimedRewards = profile.islandHome.claimedRewards || {};
        profile.islandHome.claimedRewards[rewardId] = true;
      }

      if (isEffective) {
        profile.stats[subject].effectiveTotal += 1;
        profile.dailyProgress.effectiveTotal += 1;
        dayLog.effectiveTotal += 1;
        if (isCorrect) {
          profile.stats[subject].effectiveCorrect += 1;
          profile.dailyProgress.effectiveCorrect += 1;
          dayLog.effectiveCorrect += 1;
        }
      }

      // 动态难度调整（V6.9：综合正确率 + 完成速度 responseMs 平滑升降 0=基础 / 1=常规 / 2=挑战）
      const responseMs = Number.isFinite(Number(opts.responseMs)) && Number(opts.responseMs) > 0
        ? Math.max(200, Math.min(120000, Math.round(Number(opts.responseMs))))
        : null;
      const diff = profile.adaptiveDifficulty[subject] || { level: 1, recent: [], recentSpeeds: [], streak: 0, missStreak: 0 };
      diff.recent = (Array.isArray(diff.recent) ? diff.recent : []).concat(Boolean(isCorrect && isEffective)).slice(-6);
      diff.recentSpeeds = Array.isArray(diff.recentSpeeds) ? diff.recentSpeeds.slice(-7) : [];
      if (responseMs !== null) diff.recentSpeeds.push(responseMs);
      const avgSpeed = diff.recentSpeeds.length > 0
        ? Math.round(diff.recentSpeeds.reduce((a, b) => a + b, 0) / diff.recentSpeeds.length)
        : null;

      if (isCorrect && isEffective) {
        diff.streak = (diff.streak || 0) + 1;
        diff.missStreak = 0;
        const fastAndAccurate = diff.streak >= 2 && avgSpeed !== null && avgSpeed <= 5500 && diff.recent.slice(-2).every(Boolean);
        if (diff.level < 2 && (fastAndAccurate || diff.streak >= 3 || (diff.recent.length >= 4 && diff.recent.slice(-4).filter(Boolean).length >= 4))) {
          diff.level += 1;
          diff.streak = 0;
        }
      } else if (!isCorrect) {
        diff.streak = 0;
        diff.missStreak = (diff.missStreak || 0) + 1;
        const slowMissOnHigh = diff.level === 2 && responseMs !== null && responseMs >= 14000;
        if (diff.level > 0 && (slowMissOnHigh || diff.missStreak >= 2 || (diff.recent.length >= 4 && diff.recent.slice(-4).filter(Boolean).length <= 1))) {
          diff.level -= 1;
          diff.missStreak = 0;
        }
      }
      profile.adaptiveDifficulty[subject] = diff;

      // V6.8/V6.9 答题遥测（无个人隐私，用于错因分析与完成速度评估）
      if (!Array.isArray(profile.answerTelemetry)) profile.answerTelemetry = [];
      profile.answerTelemetry.push({
        ts: nowMs,
        subject,
        tag: String(q.tag || '综合').trim().slice(0, 24) || '综合',
        game,
        correct: isCorrect,
        firstTry: isFirstAttempt,
        hintUsed: usedHint,
        responseMs
      });
      if (profile.answerTelemetry.length > 120) {
        profile.answerTelemetry = profile.answerTelemetry.slice(-120);
      }

      if (profile.dailyProgress.total >= profile.dailyGoal && !profile.checkInDates.includes(today)) {
        profile.checkInDates.push(today);
        profile.checkInDates = Array.from(new Set(profile.checkInDates)).sort().slice(-90);
        earnedXp += 30;
        profile.growth.stars = (profile.growth.stars || 0) + 1;
        const ckKey = `checkin:${today}`;
        if (!profile.islandHome.claimedRewards[ckKey]) {
          profile.islandHome.claimedRewards[ckKey] = true;
          earnedCoins += 30;
        }
      }

      if (game && game !== 'shared') {
        if (!profile.gamesPlayed.includes(game)) {
          profile.gamesPlayed.push(game);
        }
        dayLog.games[game] = (dayLog.games[game] || 0) + 1;
        if (!profile.gameStats[game]) {
          profile.gameStats[game] = {
            total: 0,
            correct: 0,
            firstTryTotal: 0,
            firstTryCorrect: 0,
            effectiveTotal: 0,
            effectiveCorrect: 0,
            lastPlayedAt: 0
          };
        }
        profile.gameStats[game].total += 1;
        profile.gameStats[game].firstTryTotal += 1;
        if (isCorrect) {
          profile.gameStats[game].correct += 1;
          profile.gameStats[game].firstTryCorrect += 1;
        }
        if (isEffective) {
          profile.gameStats[game].effectiveTotal += 1;
          if (isCorrect) profile.gameStats[game].effectiveCorrect += 1;
        }
        profile.gameStats[game].lastPlayedAt = nowMs;
      }

      // 3. 知识点标签统计（仅计入首次独立尝试，避免重试稀释薄弱诊断）
      const tag = String(q.tag || '综合').trim() || '综合';
      const tagKey = `${subject}::${tag}`;
      if (!profile.tagStats[tagKey]) {
        profile.tagStats[tagKey] = {
          subject,
          tag,
          total: 0,
          correct: 0,
          firstTryTotal: 0,
          firstTryCorrect: 0,
          recentResults: []
        };
      }
      profile.tagStats[tagKey].total += 1;
      profile.tagStats[tagKey].firstTryTotal += 1;
      if (isCorrect) {
        profile.tagStats[tagKey].correct += 1;
        profile.tagStats[tagKey].firstTryCorrect += 1;
      }
      profile.tagStats[tagKey].recentResults = (profile.tagStats[tagKey].recentResults || [])
        .concat(Boolean(isCorrect && isEffective))
        .slice(-10);
    }

    // 保留最近 90 天历史
    const historyKeys = Object.keys(profile.dailyHistory).sort();
    if (historyKeys.length > 90) {
      for (const oldKey of historyKeys.slice(0, historyKeys.length - 90)) {
        delete profile.dailyHistory[oldKey];
      }
    }

    // 4. V3.4 智能间隔复习系统（1、3、7、14、30 天间隔；未到期重复作答不跳级；答错回退并立即到期；兼容旧错题）
    const idx = profile.wrongPool.findIndex(item => item.id === q.id);
    let srsEvent = null;
    if (isCorrect) {
      if (idx >= 0 && isEffective) {
        const item = profile.wrongPool[idx];
        const dueAt = Number(item.nextReviewAt) || 0;
        const isDue = dueAt <= nowMs;
        item.lastReviewedAt = nowMs;
        item.updatedAt = nowMs;
        if (!isDue) {
          // 未到期重复作答：允许巩固，但绝不跳级或提前移出
          srsEvent = { type: 'early-practice', stage: item.reviewStage, nextReviewAt: dueAt };
        } else {
          dayLog.wrongReviewed = (dayLog.wrongReviewed || 0) + 1;
          const nextStage = Math.max(0, Number(item.reviewStage) || 0) + 1;
          item.reviewStage = nextStage;
          item.rightStreak = (item.rightStreak || 0) + 1;
          if (nextStage > SRS_INTERVAL_DAYS.length) {
            profile.wrongPool.splice(idx, 1);
            profile.totalWrongCleared = (profile.totalWrongCleared || 0) + 1;
            dayLog.wrongCleared = (dayLog.wrongCleared || 0) + 1;
            earnedXp += 25;
            if (!rewardAlreadyClaimed) earnedCoins += 15;
            srsEvent = { type: 'mastered', stage: nextStage };
          } else {
            const days = SRS_INTERVAL_DAYS[nextStage - 1];
            item.intervalDays = days;
            item.nextReviewAt = nowMs + days * DAY_MS;
            earnedXp += 8;
            if (!rewardAlreadyClaimed) earnedCoins += 5;
            srsEvent = { type: 'advanced', stage: nextStage, intervalDays: days, nextReviewAt: item.nextReviewAt };
          }
        }
      }
    } else if (isFirstAttempt || idx < 0) {
      if (idx >= 0) {
        const item = profile.wrongPool[idx];
        const prevStage = Math.max(0, Number(item.reviewStage) || 0);
        const regressedStage = Math.max(0, prevStage - 1);
        item.wrongCount += 1;
        item.rightStreak = 0;
        item.reviewStage = regressedStage;
        item.intervalDays = 0;
        item.nextReviewAt = nowMs;
        item.lastReviewedAt = nowMs;
        item.sourceGame = game;
        item.updatedAt = nowMs;
        srsEvent = { type: 'regressed', prevStage, stage: regressedStage };
      } else {
        const entry = normalizeWrongItem({
          ...q,
          wrongCount: 1,
          rightStreak: 0,
          reviewStage: 0,
          intervalDays: 0,
          nextReviewAt: nowMs,
          lastReviewedAt: nowMs,
          sourceGame: game,
          updatedAt: nowMs
        }, game);
        if (entry) profile.wrongPool.push(entry);
        srsEvent = { type: 'enrolled', stage: 0 };
      }
    }

    // 5. 跨游戏成长 XP、学习小岛金币与个性化每日任务奖励自动结算
    profile.growth.xp = (profile.growth.xp || 0) + earnedXp;
    const settledPlan = evaluateAndSettleDailyTasks(profile, now);
    profile.dailyPlan = settledPlan.planRecord;
    const totalCoinsAdded = earnedCoins + (settledPlan.missionCoinsAwarded || 0);
    if (totalCoinsAdded > 0) {
      profile.islandHome.coins = (profile.islandHome.coins || 0) + totalCoinsAdded;
      profile.islandHome.totalCoinsEarned = (profile.islandHome.totalCoinsEarned || 0) + totalCoinsAdded;
    }

    const saveRes = saveProfile(storage, profile);
    profile._saveOk = saveRes.ok;
    profile._saveError = saveRes.error || null;
    profile._earnedXp = earnedXp + settledPlan.missionXpAwarded;
    profile._earnedCoins = totalCoinsAdded;
    profile._srsEvent = srsEvent;
    return profile;
  }

  const CHALLENGE_SCALES = [
    { enemyHpScale: 0.82, enemySpeedScale: 0.88, aiSpeedScale: 0.86, timeBonusSec: 6, hintBudget: 3, rewardMultiplier: 1.0 },
    { enemyHpScale: 1.0, enemySpeedScale: 1.0, aiSpeedScale: 1.0, timeBonusSec: 0, hintBudget: 2, rewardMultiplier: 1.0 },
    { enemyHpScale: 1.22, enemySpeedScale: 1.12, aiSpeedScale: 1.12, timeBonusSec: -2, hintBudget: 1, rewardMultiplier: 1.25 }
  ];

  function getAdaptiveDifficulty(storage, subject, now) {
    const profile = loadProfile(storage, now);
    const ad = profile.adaptiveDifficulty || createEmptyDifficultyState();
    const toInfo = s => {
      const entry = ad[s] || { level: 1, recent: [], recentSpeeds: [], streak: 0, missStreak: 0 };
      const level = Math.max(0, Math.min(2, Number.isInteger(entry.level) ? entry.level : 1));
      const recent = Array.isArray(entry.recent) ? entry.recent : [];
      const speeds = Array.isArray(entry.recentSpeeds) ? entry.recentSpeeds : [];
      const recentAccuracy = recent.length > 0
        ? Math.round((recent.filter(Boolean).length / recent.length) * 100)
        : null;
      const avgResponseMs = speeds.length > 0
        ? Math.round(speeds.reduce((a, b) => a + b, 0) / speeds.length)
        : null;
      const speedTier = avgResponseMs === null
        ? 'unknown'
        : (avgResponseMs <= 5500 ? 'fast' : (avgResponseMs <= 12000 ? 'steady' : 'careful'));
      const scale = Object.assign({}, CHALLENGE_SCALES[level] || CHALLENGE_SCALES[1]);
      let reason = '当前按常规节奏出题与平衡挑战';
      if (level === 0) {
        reason = (entry.missStreak || 0) >= 1 || (recentAccuracy !== null && recentAccuracy < 60)
          ? '检测到近期有连续失误，已温和下调题目与关卡挑战强度并增加提示次数'
          : '当前处于基础巩固档，稳步建立首答信心';
      } else if (level === 2) {
        reason = speedTier === 'fast'
          ? '首答准确率高且反应迅速，已提升至挑战档并解锁 +25% 额外奖励'
          : '连续首答稳定，已进入挑战档进阶锻炼';
      }
      return {
        subject: s,
        level,
        label: DIFFICULTY_LABELS[level] || '常规',
        streak: entry.streak || 0,
        missStreak: entry.missStreak || 0,
        consecutiveFails: entry.missStreak || 0,
        recentAccuracy,
        firstTryRate: recentAccuracy,
        avgResponseMs,
        speedTier,
        challengeScale: scale,
        reason
      };
    };
    if (subject && SUBJECTS.includes(subject)) return toInfo(subject);
    const all = {};
    for (const s of SUBJECTS) all[s] = toInfo(s);
    return all;
  }

  function grantIslandCoins(storage, amount, rewardKey, now) {
    const coins = Math.max(0, Math.floor(Number(amount) || 0));
    if (!storage || coins <= 0) return { ok: false, added: 0 };
    const profile = loadProfile(storage, now);
    profile.islandHome = profile.islandHome || createEmptyIslandHome();
    profile.islandHome.claimedRewards = profile.islandHome.claimedRewards || {};
    if (rewardKey) {
      const k = String(rewardKey).trim();
      if (profile.islandHome.claimedRewards[k]) {
        return { ok: true, duplicate: true, added: 0, coins: profile.islandHome.coins };
      }
      profile.islandHome.claimedRewards[k] = true;
    }
    profile.islandHome.coins += coins;
    profile.islandHome.totalCoinsEarned += coins;
    const saved = saveProfile(storage, profile);
    if (!saved.ok) return { ok: false, error: saved.error, added: 0 };
    return { ok: true, duplicate: false, added: coins, coins: profile.islandHome.coins };
  }

  function spendIslandCoins(storage, amount, now) {
    const cost = Math.max(0, Math.floor(Number(amount) || 0));
    if (!storage || cost <= 0) return { ok: false, error: '无效金币数额' };
    const profile = loadProfile(storage, now);
    profile.islandHome = profile.islandHome || createEmptyIslandHome();
    if (profile.islandHome.coins < cost) {
      return { ok: false, error: '学习金币不足', coins: profile.islandHome.coins };
    }
    profile.islandHome.coins -= cost;
    const saved = saveProfile(storage, profile);
    if (!saved.ok) return { ok: false, error: saved.error, coins: profile.islandHome.coins };
    return { ok: true, spent: cost, coins: profile.islandHome.coins };
  }

  function grantRewardOnce(storage, rewardKey, rewards, now) {
    if (!storage || !rewardKey) return { ok: false, duplicate: false, addedCoins: 0, addedXp: 0, addedStars: 0 };
    const key = String(rewardKey).trim();
    const r = rewards || {};
    const coins = Math.max(0, Math.floor(Number(r.coins) || 0));
    const xp = Math.max(0, Math.floor(Number(r.xp) || 0));
    const stars = Math.max(0, Math.floor(Number(r.stars) || 0));
    const profile = loadProfile(storage, now);
    profile.claimedUniversalRewards = profile.claimedUniversalRewards || {};
    profile.islandHome = profile.islandHome || createEmptyIslandHome();
    profile.growth = isPlainObject(profile.growth) ? profile.growth : bootstrapGrowthFromLegacy(profile);
    if (profile.claimedUniversalRewards[key]) {
      return {
        ok: true,
        duplicate: true,
        addedCoins: 0,
        addedXp: 0,
        addedStars: 0,
        coins: profile.islandHome.coins,
        xp: profile.growth.xp
      };
    }
    profile.claimedUniversalRewards[key] = true;
    if (coins > 0) {
      profile.islandHome.coins += coins;
      profile.islandHome.totalCoinsEarned += coins;
    }
    if (xp > 0) profile.growth.xp += xp;
    if (stars > 0) profile.growth.stars += stars;
    const saved = saveProfile(storage, profile);
    if (!saved.ok) return { ok: false, error: saved.error, duplicate: false, addedCoins: 0, addedXp: 0, addedStars: 0 };
    return {
      ok: true,
      duplicate: false,
      addedCoins: coins,
      addedXp: xp,
      addedStars: stars,
      coins: profile.islandHome.coins,
      xp: profile.growth.xp
    };
  }

  function getFavorites(storage, now) {
    const profile = loadProfile(storage, now);
    return Array.isArray(profile.favorites) ? profile.favorites.slice() : [];
  }

  function toggleFavorite(storage, gameId, now) {
    if (!storage || !gameId) return { ok: false, favorited: false, favorites: [] };
    const id = String(gameId).trim();
    const profile = loadProfile(storage, now);
    const set = new Set(Array.isArray(profile.favorites) ? profile.favorites : []);
    let favorited;
    if (set.has(id)) {
      set.delete(id);
      favorited = false;
    } else {
      set.add(id);
      favorited = true;
    }
    profile.favorites = Array.from(set);
    const saved = saveProfile(storage, profile);
    if (!saved.ok) return { ok: false, error: saved.error, favorited: !favorited, favorites: [] };
    return { ok: true, favorited, favorites: profile.favorites.slice() };
  }

  function recordLastPlayed(storage, info, now) {
    if (!storage || !info || !info.id) return { ok: false };
    const profile = loadProfile(storage, now);
    const meta = CATALOG_GAMES.find(g => g.id === info.id);
    profile.lastPlayedGame = {
      id: String(info.id),
      name: String(info.name || (meta && meta.name) || info.id).slice(0, 24),
      href: String(info.href || (meta && meta.href) || `games/${info.id}/`),
      playedAt: now instanceof Date ? now.getTime() : Date.now()
    };
    const saved = saveProfile(storage, profile);
    return { ok: saved.ok, lastPlayedGame: profile.lastPlayedGame };
  }

  function getLastPlayed(storage, now) {
    const profile = loadProfile(storage, now);
    return profile.lastPlayedGame || null;
  }

  function getRecommendedActivities(storage, now) {
    const profile = loadProfile(storage, now);
    const summary = getSummary(storage, now);
    const dueWrong = getDueWrongPool(storage, null, now);
    const weakPoints = getWeakKnowledgePoints(storage, now).filter(w => w.masteryLevel !== 'mastered');
    const recs = [];
    const usedIds = new Set();

    function pushRec(item) {
      if (!item || usedIds.has(item.gameId)) return;
      usedIds.add(item.gameId);
      recs.push(item);
    }

    // 推荐 1：基于错题本或薄弱学科
    if (dueWrong.length > 0) {
      pushRec({
        gameId: 'knowledge-racing',
        icon: '🏎️',
        badge: '错题修车冲刺',
        title: `知识赛车 · 清理 ${dueWrong.length} 道到期错题`,
        reason: '边飙车边用错题本修车加速，轻松记住易错点！',
        href: 'games/knowledge-racing/'
      });
    } else if (weakPoints.length > 0) {
      const wp = weakPoints[0];
      const subjectMap = {
        math: { gameId: 'mental-arena', icon: '⚡', href: 'games/mental-arena/', label: '口算竞技场' },
        chinese: { gameId: 'poetry-jianghu', icon: '📜', href: 'games/poetry-jianghu/', label: '语文诗词江湖' },
        english: { gameId: 'word-dictation', icon: '🎧', href: 'games/word-dictation/', label: '单词听写训练' },
        science: { gameId: 'china-geo', icon: '🧭', href: 'games/china-geo/', label: '中国地理探险' }
      };
      const target = subjectMap[wp.subject] || subjectMap.math;
      pushRec({
        gameId: target.gameId,
        icon: target.icon,
        badge: '薄弱突破',
        title: `${target.label} · 巩固「${wp.tag}」`,
        reason: `当前首次正确率 ${wp.firstTryRate}%，玩一局快速提分！`,
        href: target.href
      });
    } else {
      pushRec({
        gameId: 'mental-arena',
        icon: '⚡',
        badge: '每日热身',
        title: '口算竞技场 · 每日挑战',
        reason: `今日已完成 ${summary.dailyTotal}/${summary.dailyGoal} 题，3 分钟极速热身！`,
        href: 'games/mental-arena/'
      });
    }

    // 推荐 2：创造 / 思维探索（依据精灵或沙盒/编程）
    const spriteOwned = profile.spriteCodex && profile.spriteCodex.owned ? Object.keys(profile.spriteCodex.owned).length : 0;
    if (spriteOwned === 0) {
      pushRec({
        gameId: 'sprite-dex',
        icon: '🐾',
        badge: '结伴成长',
        title: '精灵捕捉与进化 · 收服首位伙伴',
        reason: '答题收服你的专属学科精灵，陪你逛梦想城市！',
        href: 'games/sprite-dex/'
      });
    } else {
      const creativePool = [
        { gameId: 'voxel-sandbox', icon: '🧱', badge: '空间创造', title: '立体方块沙盒 · 3D 建造挑战', reason: '数学答题换材料，亲手搭出立体建筑与花园！', href: 'games/voxel-sandbox/' },
        { gameId: 'coding-park', icon: '🤖', badge: '逻辑编程', title: '少儿编程乐园 · 机器人闯关', reason: '用积木编出循环与函数，指挥小智走迷宫！', href: 'games/coding-park/' },
        { gameId: 'ai-storybook', icon: '📖', badge: '双语创作', title: 'AI 绘本工坊 · 自创双语故事', reason: '设计专属主角，生成可翻页中英双语绘本！', href: 'games/ai-storybook/' }
      ];
      const dayIdx = (now instanceof Date ? now : new Date()).getDate() % creativePool.length;
      pushRec(creativePool[dayIdx]);
    }

    // 推荐 3：梦想城市综合联动或特色体验
    pushRec({
      gameId: 'dream-city',
      icon: '🏙️',
      badge: 'V6.0 成长家园',
      title: '我的梦想城市 · 查看城区升级',
      reason: '你的每次学习与通关都会真实推动城市地标成长！',
      href: 'games/dream-city/'
    });

    // 兜底补满 3 项
    const fallbacks = [
      { gameId: 'music-academy', icon: '🎹', badge: '艺术启蒙', title: '音乐启蒙学院 · 弹奏与创作', reason: '敲响虚拟钢琴，练节奏、听音辨音、保存旋律！', href: 'games/music-academy/' },
      { gameId: 'little-shop', icon: '🏪', badge: '财商实战', title: '小小经营家 · 开店算账模拟', reason: '进货定价、收款找零、算净利润，体验小店长！', href: 'games/little-shop/' }
    ];
    for (const fb of fallbacks) {
      if (recs.length >= 3) break;
      pushRec(fb);
    }
    return recs.slice(0, 3);
  }

  function getWrongPool(storage, subject, now) {
    const profile = loadProfile(storage, now);
    if (!subject) return profile.wrongPool.slice();
    return profile.wrongPool.filter(item => item.subject === subject);
  }

  function getDueWrongPool(storage, subject, now) {
    const nowMs = now instanceof Date ? now.getTime() : (typeof now === 'number' ? now : Date.now());
    return getWrongPool(storage, subject, now instanceof Date ? now : undefined)
      .filter(item => (Number(item.nextReviewAt) || 0) <= nowMs)
      .sort((a, b) => (a.nextReviewAt || 0) - (b.nextReviewAt || 0) || (b.wrongCount || 1) - (a.wrongCount || 1));
  }

  function markWrongMastered(storage, id, now) {
    if (!storage || !id) return false;
    const profile = loadProfile(storage, now);
    const before = profile.wrongPool.length;
    profile.wrongPool = profile.wrongPool.filter(item => item.id !== id);
    if (profile.wrongPool.length !== before) {
      profile.totalWrongCleared = (profile.totalWrongCleared || 0) + 1;
      const saveRes = saveProfile(storage, profile);
      if (!saveRes.ok) return false;
    }

    // 同步从当前档案的两款游戏各自存档的 wrongPool 中移除，避免重进游戏又冒出来
    const scopedKeys = [
      getScopedStorageKey(storage, LEGACY_BLOCK_SAVE_KEY),
      getScopedStorageKey(storage, LEGACY_ISLAND_SAVE_KEY)
    ];
    for (const key of scopedKeys) {
      const parsed = safeParse(storage.getItem(key));
      if (isPlainObject(parsed) && Array.isArray(parsed.wrongPool)) {
        const prevLen = parsed.wrongPool.length;
        parsed.wrongPool = parsed.wrongPool.filter(item => item && item.id !== id);
        if (parsed.wrongPool.length !== prevLen) {
          try {
            storage.setItem(key, JSON.stringify(parsed));
          } catch (_) {}
        }
      }
    }
    return profile.wrongPool.length !== before;
  }

  // 返回散装自定义题（供家长中心单题管理列表使用）
  function getStandaloneCustomQuestions(storage, subject, now) {
    const profile = loadProfile(storage, now);
    if (!subject) return profile.customQuestions.slice();
    return profile.customQuestions.filter(q => q.subject === subject);
  }

  // 返回对游戏生效的全部自定义题（散装自定义题 + 已启用的命名自定义题库包）
  function getCustomQuestions(storage, subject, now) {
    const profile = loadProfile(storage, now);
    const enabledSet = new Set(profile.enabledPacks || DEFAULT_ENABLED_PACKS);
    const packQuestions = [];
    for (const pack of profile.customPacks || []) {
      if (enabledSet.has(pack.id)) {
        packQuestions.push(...pack.questions);
      }
    }
    const all = mergeQuestionLists(profile.customQuestions, packQuestions).merged;
    if (!subject) return all;
    return all.filter(q => q.subject === subject);
  }

  function getCustomPacks(storage, now) {
    const profile = loadProfile(storage, now);
    return (profile.customPacks || []).map(pack => ({
      id: pack.id,
      name: pack.name,
      desc: pack.desc,
      category: 'custom',
      grade: '自定义包',
      subjects: Array.from(new Set(pack.questions.map(q => q.subject))),
      count: pack.questions.length,
      questions: pack.questions.slice(),
      createdAt: pack.createdAt
    }));
  }

  function createCustomPack(storage, opts, rng) {
    const options = opts || {};
    const name = String(options.name || '').trim();
    if (!name) return { ok: false, error: '请填写题库包名称（如：期中复习卷）' };

    let parsedItems = [];
    let errors = [];
    if (Array.isArray(options.questions)) {
      options.questions.forEach((q, idx) => {
        const norm = normalizeQuestion(q, rng);
        if (norm) parsedItems.push(norm);
        else errors.push(`第 ${idx + 1} 题格式无效`);
      });
    } else {
      const parsed = parseBatchQuestions(options.text || '', rng);
      parsedItems = parsed.items;
      errors = parsed.errors;
    }

    const deduped = mergeQuestionLists([], parsedItems).merged;
    if (deduped.length === 0) {
      return { ok: false, error: errors[0] || '未能解析出有效题目，请检查格式' };
    }

    const rand = typeof rng === 'function' ? rng : Math.random;
    const pack = {
      id: 'cpack-' + Date.now() + '-' + Math.floor(rand() * 10000),
      name,
      desc: String(options.desc || '家长自建专项题库包').trim(),
      questions: deduped,
      createdAt: new Date().toISOString()
    };

    const profile = loadProfile(storage);
    profile.customPacks = profile.customPacks || [];
    profile.customPacks.push(pack);
    if (!profile.enabledPacks.includes(pack.id)) {
      profile.enabledPacks.push(pack.id);
    }
    const saveRes = saveProfile(storage, profile);
    if (!saveRes.ok) return { ok: false, error: saveRes.error };
    return { ok: true, pack, count: deduped.length, errors };
  }

  function deleteCustomPack(storage, packId) {
    const profile = loadProfile(storage);
    const before = (profile.customPacks || []).length;
    profile.customPacks = (profile.customPacks || []).filter(p => p.id !== packId);
    if (profile.customPacks.length === before) return false;

    profile.enabledPacks = profile.enabledPacks.filter(id => id !== packId);
    if (profile.enabledPacks.length === 0) {
      profile.enabledPacks = DEFAULT_ENABLED_PACKS.slice();
    }
    const saveRes = saveProfile(storage, profile);
    return saveRes.ok;
  }

  function exportCustomPack(storage, packId) {
    const profile = loadProfile(storage);
    const pack = (profile.customPacks || []).find(p => p.id === packId);
    if (!pack) return null;
    return {
      app: 'PlayLearnPack',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      pack: {
        name: pack.name,
        desc: pack.desc,
        questions: pack.questions
      }
    };
  }

  function importCustomPack(storage, input, rng) {
    let payload = input;
    if (typeof input === 'string') {
      try {
        payload = JSON.parse(input);
      } catch (_) {
        return { ok: false, error: '文件不是有效的 JSON 格式' };
      }
    }
    if (!isPlainObject(payload) || payload.app !== 'PlayLearnPack' || !isPlainObject(payload.pack)) {
      return { ok: false, error: '这不是 PlayLearn 导出的题库包文件' };
    }
    return createCustomPack(storage, {
      name: payload.pack.name,
      desc: payload.pack.desc,
      questions: payload.pack.questions
    }, rng);
  }

  function addCustomQuestion(storage, q, rng) {
    const item = normalizeQuestion(q, rng);
    if (!item) {
      return { ok: false, error: '题目和至少两个不重复的选项不能为空' };
    }
    const profile = loadProfile(storage);
    const exists = profile.customQuestions.some(
      existing => existing.subject === item.subject && existing.prompt === item.prompt
    );
    if (exists) {
      return { ok: false, error: '题库中已经存在相同题干的题目' };
    }
    profile.customQuestions.push(item);
    const saveRes = saveProfile(storage, profile);
    if (!saveRes.ok) return { ok: false, error: saveRes.error };
    return { ok: true, question: item };
  }

  function removeCustomQuestion(storage, id) {
    const profile = loadProfile(storage);
    const before = profile.customQuestions.length;
    profile.customQuestions = profile.customQuestions.filter(q => q.id !== id);
    if (profile.customQuestions.length !== before) {
      const saveRes = saveProfile(storage, profile);
      return saveRes.ok;
    }
    return false;
  }

  function buildAiPrompt(opts) {
    const options = opts || {};
    const grade = String(options.grade || '三年级').trim() || '三年级';
    const subjectRaw = String(options.subject || 'all').trim();
    const subjectText = subjectRaw === 'all'
      ? '语文、数学、英语、科学四科均衡出题'
      : `仅出「${SUBJECT_LABELS[subjectRaw] || subjectRaw}」学科`;
    const topic = String(options.topic || '单元综合复习').trim() || '单元综合复习';
    const count = Math.min(30, Math.max(3, Number(options.count) || 10));

    return [
      `请你作为资深小学教研老师，为「${grade}」学生出 ${count} 道四选一选择题（${subjectText}，重点围绕：${topic}）。`,
      '请严格按照以下格式输出，每行一题，不要输出编号和多余解释：',
      '学科|题干|正确答案|干扰项1|干扰项2|干扰项3|简短解析',
      '',
      '要求：',
      '1. 学科只能填写：语文、数学、英语、科学 之一。',
      '2. 正确答案必须放在第 3 列，3 个干扰项与正确答案互不重复且贴近常见易错点。',
      '3. 难度适合小学生，解析一句话讲清思路，不要包含竖线符号“|”。',
      '4. 示例：数学|7 × 8 等于多少？|56|54|48|63|根据乘法口诀七八五十六，7 × 8 = 56。'
    ].join('\n');
  }

  function stripCodeFence(text) {
    const fenced = text.match(/```(?:json|txt|text|markdown)?\s*([\s\S]*?)```/i);
    return fenced ? fenced[1].trim() : text;
  }

  function parseBatchQuestions(text, rng) {
    const cleaned = stripCodeFence(String(text || '').trim());
    if (!cleaned) return { items: [], errors: ['输入内容为空'] };

    // 1. JSON 数组/对象模式（兼容 AI 在 JSON 前后附带说明文字）
    let jsonCandidate = null;
    if (cleaned.startsWith('[') || cleaned.startsWith('{')) {
      jsonCandidate = cleaned;
    } else {
      const firstBracket = cleaned.indexOf('[');
      const lastBracket = cleaned.lastIndexOf(']');
      if (firstBracket >= 0 && lastBracket > firstBracket && cleaned.slice(firstBracket, lastBracket + 1).includes('"prompt"')) {
        jsonCandidate = cleaned.slice(firstBracket, lastBracket + 1);
      }
    }

    if (jsonCandidate) {
      let parsed;
      try {
        parsed = JSON.parse(jsonCandidate);
      } catch (_) {
        return { items: [], errors: ['JSON 格式有误，请检查括号与引号'] };
      }
      const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [parsed]);
      const items = [];
      const errors = [];
      list.forEach((entry, idx) => {
        const item = normalizeQuestion(entry, rng);
        if (item) items.push(item);
        else errors.push(`第 ${idx + 1} 项题目格式无效`);
      });
      return { items, errors };
    }

    // 2. 简易文本行模式：自动剥离 AI 常见的序号/列表符与不含竖线的寒暄行
    const rawLines = cleaned.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'));
    const pipeLines = rawLines.filter(line => /[|｜]/.test(line));
    const targetLines = pipeLines.length > 0 ? pipeLines : rawLines;
    const items = [];
    const errors = [];
    targetLines.forEach((rawLine, idx) => {
      // 去掉行首如 "1. "、"1、"、"- "、"• "、"**" 等 AI 常见修饰符
      const line = rawLine.replace(/^\s*(?:\d+[.、)）]\s*|[-*•]\s*)/, '').replace(/\*\*/g, '').trim();
      const parts = line.split(/[|｜]/).map(s => s.trim());
      if (parts.length < 4) {
        errors.push(`第 ${idx + 1} 行字段不足（格式：学科|题干|正确答案|干扰项1|干扰项2|解析）`);
        return;
      }
      // 跳过表头行（如 "学科|题干|正确答案|..."）
      if (parts[0] === '学科' && parts[1] === '题干') return;
      const subject = SUBJECT_ALIASES[parts[0].toLowerCase()] || SUBJECT_ALIASES[parts[0]];
      if (!subject) {
        errors.push(`第 ${idx + 1} 行学科无效：「${parts[0]}」（请填语文/数学/英语/科学）`);
        return;
      }
      const prompt = parts[1];
      let options;
      let explain = '家长批量导入巩固题，答对真棒！';
      if (parts.length >= 7) {
        options = parts.slice(2, 6).filter(Boolean);
        explain = parts.slice(6).join('｜').trim() || explain;
      } else if (parts.length === 6) {
        options = parts.slice(2, 6).filter(Boolean);
      } else {
        options = parts.slice(2).filter(Boolean);
      }
      const item = normalizeQuestion({
        subject,
        tag: '批量导入',
        prompt,
        options,
        answer: 0,
        explain
      }, rng);
      if (item) items.push(item);
      else errors.push(`第 ${idx + 1} 行选项重复或为空`);
    });
    return { items, errors };
  }

  function importBatchQuestions(storage, text, rng) {
    const { items, errors } = parseBatchQuestions(text, rng);
    if (items.length === 0) {
      return { ok: false, added: 0, skipped: 0, total: getCustomQuestions(storage).length, errors };
    }
    const profile = loadProfile(storage);
    const { merged, added } = mergeQuestionLists(profile.customQuestions, items);
    profile.customQuestions = merged;
    const saveRes = saveProfile(storage, profile);
    if (!saveRes.ok) {
      return {
        ok: false,
        added: 0,
        skipped: 0,
        total: getCustomQuestions(storage).length,
        errors: [saveRes.error],
        error: saveRes.error
      };
    }
    return {
      ok: true,
      added,
      skipped: items.length - added,
      total: merged.length,
      errors
    };
  }

  function setDailyGoal(storage, goal, now) {
    const num = Number(goal);
    if (!Number.isInteger(num) || num < 5 || num > 200) return false;
    const profile = loadProfile(storage, now);
    profile.dailyGoal = num;
    const saveRes = saveProfile(storage, profile);
    return saveRes.ok;
  }

  function getEnabledPacks(storage, now) {
    return loadProfile(storage, now).enabledPacks.slice();
  }

  function setEnabledPacks(storage, packIds, now) {
    if (!Array.isArray(packIds)) return { ok: false, error: '题库包列表无效' };
    const cleaned = Array.from(new Set(packIds.map(id => String(id || '').trim()).filter(Boolean)));
    if (cleaned.length === 0) {
      return { ok: false, error: '至少需要保留 1 个启用中的题库包' };
    }
    const profile = loadProfile(storage, now);
    profile.enabledPacks = cleaned;
    if (profile.study?.course?.enabled && !cleaned.includes(profile.study.course.pack)) {
      profile.study.course.enabled = false;
      profile.study.course.updated = Date.now();
    }
    const saveRes = saveProfile(storage, profile);
    if (!saveRes.ok) return { ok: false, error: saveRes.error };
    return { ok: true, enabledPacks: cleaned };
  }

  // 一键切换单一年级题库包，同时自动保留已启用的专题强化包与家长自定义题库包
  function selectGradePack(storage, gradePackId, allGradePackIds, now) {
    const id = String(gradePackId || '').trim();
    if (!id) return { ok: false, error: '请选择有效的年级题库包' };
    const gradeSet = new Set(Array.isArray(allGradePackIds) ? allGradePackIds : []);
    const profile = loadProfile(storage, now);
    const preserved = (profile.enabledPacks || []).filter(pid => !gradeSet.has(pid));
    const next = Array.from(new Set([id, ...preserved]));
    profile.enabledPacks = next;
    if (profile.study?.course?.enabled && profile.study.course.pack !== id) {
      profile.study.course.enabled = false;
      profile.study.course.updated = Date.now();
    }
    const saveRes = saveProfile(storage, profile);
    if (!saveRes.ok) return { ok: false, error: saveRes.error };
    return { ok: true, enabledPacks: next };
  }

  function getAchievements(storage, now) {
    const profile = loadProfile(storage, now);
    const streakInfo = computeStreakInfo(profile.checkInDates, now);
    return ACHIEVEMENTS.map(a => {
      const { current, target } = a.progress(profile, streakInfo);
      const clamped = Math.min(target, Math.max(0, current));
      return {
        id: a.id,
        icon: a.icon,
        name: a.name,
        desc: a.desc,
        current: clamped,
        target,
        unlocked: clamped >= target
      };
    });
  }

  function getCheckInStatus(storage, now) {
    const profile = loadProfile(storage, now);
    return computeStreakInfo(profile.checkInDates, now);
  }

  function getSummary(storage, now) {
    const profile = loadProfile(storage, now);
    const streakInfo = computeStreakInfo(profile.checkInDates, now);
    const achievements = ACHIEVEMENTS.map(a => {
      const { current, target } = a.progress(profile, streakInfo);
      const clamped = Math.min(target, Math.max(0, current));
      return {
        id: a.id,
        icon: a.icon,
        name: a.name,
        desc: a.desc,
        current: clamped,
        target,
        unlocked: clamped >= target
      };
    });
    const unlockedBadgeCount = achievements.filter(a => a.unlocked).length;
    const nowMs = now instanceof Date ? now.getTime() : Date.now();
    const subjects = SUBJECTS.map(id => {
      const s = profile.stats[id];
      const rate = s.total > 0 ? Math.round((s.correct / s.total) * 100) : null;
      const firstTryRate = s.firstTryTotal > 0 ? Math.round((s.firstTryCorrect / s.firstTryTotal) * 100) : null;
      const effectiveRate = s.effectiveTotal > 0 ? Math.round((s.effectiveCorrect / s.effectiveTotal) * 100) : null;
      return {
        id,
        label: SUBJECT_LABELS[id],
        total: s.total,
        correct: s.correct,
        rate,
        firstTryTotal: s.firstTryTotal,
        firstTryCorrect: s.firstTryCorrect,
        firstTryRate,
        effectiveTotal: s.effectiveTotal,
        effectiveCorrect: s.effectiveCorrect,
        effectiveRate
      };
    });

    const overallTotal = subjects.reduce((acc, s) => acc + s.total, 0);
    const overallCorrect = subjects.reduce((acc, s) => acc + s.correct, 0);
    const overallFirstTryTotal = subjects.reduce((acc, s) => acc + s.firstTryTotal, 0);
    const overallFirstTryCorrect = subjects.reduce((acc, s) => acc + s.firstTryCorrect, 0);
    const overallEffectiveTotal = subjects.reduce((acc, s) => acc + s.effectiveTotal, 0);
    const overallEffectiveCorrect = subjects.reduce((acc, s) => acc + s.effectiveCorrect, 0);

    const dueWrongCount = profile.wrongPool.filter(item => (Number(item.nextReviewAt) || 0) <= nowMs).length;
    const scheduledWrongCount = Math.max(0, profile.wrongPool.length - dueWrongCount);

    const weakTags = Object.values(profile.tagStats)
      .filter(t => t.total > 0 && t.correct < t.total)
      .map(t => ({
        subject: t.subject,
        subjectLabel: SUBJECT_LABELS[t.subject] || t.subject,
        tag: t.tag,
        total: t.total,
        correct: t.correct,
        wrong: t.total - t.correct,
        rate: Math.round((t.correct / t.total) * 100),
        firstTryRate: t.firstTryTotal > 0 ? Math.round((t.firstTryCorrect / t.firstTryTotal) * 100) : Math.round((t.correct / t.total) * 100)
      }))
      .sort((a, b) => a.firstTryRate - b.firstTryRate || b.wrong - a.wrong)
      .slice(0, 6);

    return {
      dailyGoal: profile.dailyGoal,
      dailyTotal: profile.dailyProgress.total,
      dailyCorrect: profile.dailyProgress.correct,
      dailyFirstTryTotal: profile.dailyProgress.firstTryTotal,
      dailyFirstTryCorrect: profile.dailyProgress.firstTryCorrect,
      dailyEffectiveTotal: profile.dailyProgress.effectiveTotal,
      dailyEffectiveCorrect: profile.dailyProgress.effectiveCorrect,
      goalReached: profile.dailyProgress.total >= profile.dailyGoal,
      overallTotal,
      overallCorrect,
      overallFirstTryRate: overallFirstTryTotal > 0 ? Math.round((overallFirstTryCorrect / overallFirstTryTotal) * 100) : null,
      overallEffectiveTotal,
      overallEffectiveRate: overallEffectiveTotal > 0 ? Math.round((overallEffectiveCorrect / overallEffectiveTotal) * 100) : null,
      streak: streakInfo.streak,
      bestStreak: streakInfo.bestStreak,
      totalCheckInDays: streakInfo.totalDays,
      last7Days: streakInfo.last7Days,
      achievements,
      unlockedBadgeCount,
      totalBadgeCount: achievements.length,
      enabledPacks: profile.enabledPacks.slice(),
      enabledPackCount: profile.enabledPacks.length,
      subjects,
      weakTags,
      wrongCount: profile.wrongPool.length,
      dueWrongCount,
      scheduledWrongCount,
      customCount: profile.customQuestions.length,
      customPackCount: (profile.customPacks || []).length
    };
  }

  function getWeakKnowledgePoints(storage, now) {
    const profile = loadProfile(storage, now);
    const wrongByTag = new Map();
    for (const w of profile.wrongPool || []) {
      const tag = String(w.tag || '综合').trim() || '综合';
      const key = `${w.subject}::${tag}`;
      wrongByTag.set(key, (wrongByTag.get(key) || 0) + 1);
    }

    const combined = new Map();
    for (const [key, t] of Object.entries(profile.tagStats || {})) {
      if (!t || !SUBJECTS.includes(t.subject) || t.total <= 0) continue;
      combined.set(key, t);
    }
    for (const w of profile.wrongPool || []) {
      const tag = String(w.tag || '综合').trim() || '综合';
      const key = `${w.subject}::${tag}`;
      if (!combined.has(key) && SUBJECTS.includes(w.subject)) {
        combined.set(key, {
          subject: w.subject,
          tag,
          total: w.wrongCount || 1,
          correct: 0,
          firstTryTotal: w.wrongCount || 1,
          firstTryCorrect: 0,
          recentResults: [false]
        });
      }
    }

    const list = [];
    for (const [key, t] of combined.entries()) {
      const firstTotal = t.firstTryTotal > 0 ? t.firstTryTotal : t.total;
      const firstCorrect = t.firstTryTotal > 0 ? t.firstTryCorrect : t.correct;
      const firstTryRate = firstTotal > 0 ? Math.round((firstCorrect / firstTotal) * 100) : 0;
      const wrongInPool = wrongByTag.get(key) || 0;
      const recent = Array.isArray(t.recentResults) ? t.recentResults : [];
      let recentTrend = 'steady';
      if (recent.length >= 4) {
        const half = Math.floor(recent.length / 2);
        const earlyRate = recent.slice(0, half).filter(Boolean).length / half;
        const lateRate = recent.slice(half).filter(Boolean).length / (recent.length - half);
        if (lateRate - earlyRate >= 0.2) recentTrend = 'up';
        else if (earlyRate - lateRate >= 0.2) recentTrend = 'down';
      }

      let masteryLevel = 'mastered';
      let masteryLabel = '已掌握';
      if (firstTryRate < 70 || wrongInPool >= 2 || (wrongInPool > 0 && firstTryRate < 85)) {
        masteryLevel = 'needs-work';
        masteryLabel = '重点突破';
      } else if (firstTryRate < 85 || wrongInPool > 0 || t.total < 3) {
        masteryLevel = 'improving';
        masteryLabel = '巩固中';
      }

      list.push({
        subject: t.subject,
        subjectLabel: SUBJECT_LABELS[t.subject] || t.subject,
        tag: t.tag,
        total: t.total,
        correct: t.correct,
        wrong: Math.max(0, t.total - t.correct),
        firstTryTotal: firstTotal,
        firstTryCorrect: firstCorrect,
        firstTryRate,
        rate: t.total > 0 ? Math.round((t.correct / t.total) * 100) : firstTryRate,
        wrongInPool,
        masteryLevel,
        masteryLabel,
        recentTrend,
        recommendedHref: wrongInPool > 0
          ? 'games/meteor-quiz/?mode=wrong'
          : `games/meteor-quiz/?subject=${t.subject}`
      });
    }

    const rank = { 'needs-work': 0, improving: 1, mastered: 2 };
    return list.sort((a, b) =>
      rank[a.masteryLevel] - rank[b.masteryLevel] ||
      b.wrongInPool - a.wrongInPool ||
      a.firstTryRate - b.firstTryRate ||
      b.wrong - a.wrong
    );
  }

  function getWeeklyReport(storage, now) {
    const todayDate = now instanceof Date ? now : new Date();
    const profile = loadProfile(storage, todayDate);
    const meta = listProfiles(storage);
    const history = profile.dailyHistory || {};
    const checkInSet = new Set(profile.checkInDates || []);
    const weekLabels = ['日', '一', '二', '三', '四', '五', '六'];

    const aggregateWindow = (startOffset, endOffset) => {
      let total = 0;
      let correct = 0;
      let firstTryTotal = 0;
      let firstTryCorrect = 0;
      let effectiveTotal = 0;
      let effectiveCorrect = 0;
      let wrongCleared = 0;
      let activeDays = 0;
      let checkInDays = 0;
      const byDay = [];
      const bySubjectMap = {};
      const byGame = {};
      for (const s of SUBJECTS) {
        bySubjectMap[s] = { id: s, label: SUBJECT_LABELS[s], total: 0, correct: 0, firstTryTotal: 0, firstTryCorrect: 0 };
      }

      for (let offset = startOffset; offset <= endOffset; offset++) {
        const d = addDays(todayDate, offset);
        const key = formatDateKey(d);
        const log = history[key];
        const dayTotal = log ? log.total : 0;
        const dayCorrect = log ? log.correct : 0;
        const dayFtTotal = log ? log.firstTryTotal : 0;
        const dayFtCorrect = log ? log.firstTryCorrect : 0;
        const dayEffTotal = log ? log.effectiveTotal : 0;
        const dayEffCorrect = log ? log.effectiveCorrect : 0;
        const dayCleared = log ? (log.wrongCleared || 0) : 0;

        if (dayTotal > 0) activeDays += 1;
        const goalReached = checkInSet.has(key) || dayTotal >= profile.dailyGoal;
        if (goalReached) checkInDays += 1;

        total += dayTotal;
        correct += dayCorrect;
        firstTryTotal += dayFtTotal;
        firstTryCorrect += dayFtCorrect;
        effectiveTotal += dayEffTotal;
        effectiveCorrect += dayEffCorrect;
        wrongCleared += dayCleared;

        if (log && isPlainObject(log.subjects)) {
          for (const s of SUBJECTS) {
            const se = log.subjects[s];
            if (!se) continue;
            bySubjectMap[s].total += se.total || 0;
            bySubjectMap[s].correct += se.correct || 0;
            bySubjectMap[s].firstTryTotal += se.firstTryTotal || 0;
            bySubjectMap[s].firstTryCorrect += se.firstTryCorrect || 0;
          }
        }
        if (log && isPlainObject(log.games)) {
          for (const [gid, cnt] of Object.entries(log.games)) {
            byGame[gid] = (byGame[gid] || 0) + (Number(cnt) || 0);
          }
        }

        byDay.push({
          date: key,
          label: weekLabels[d.getDay()],
          total: dayTotal,
          correct: dayCorrect,
          effectiveTotal: dayEffTotal,
          firstTryRate: dayFtTotal > 0 ? Math.round((dayFtCorrect / dayFtTotal) * 100) : null,
          goalReached,
          isToday: offset === 0
        });
      }

      const bySubject = SUBJECTS.map(s => {
        const item = bySubjectMap[s];
        return {
          ...item,
          rate: item.total > 0 ? Math.round((item.correct / item.total) * 100) : null,
          firstTryRate: item.firstTryTotal > 0 ? Math.round((item.firstTryCorrect / item.firstTryTotal) * 100) : null
        };
      });

      return {
        startDate: byDay[0].date,
        endDate: byDay[byDay.length - 1].date,
        activeDays,
        checkInDays,
        totalAnswered: total,
        totalCorrect: correct,
        firstTryTotal,
        firstTryCorrect,
        effectiveTotal,
        effectiveCorrect,
        wrongCleared,
        accuracyRate: total > 0 ? Math.round((correct / total) * 100) : null,
        firstTryRate: firstTryTotal > 0 ? Math.round((firstTryCorrect / firstTryTotal) * 100) : null,
        effectiveRate: effectiveTotal > 0 ? Math.round((effectiveCorrect / effectiveTotal) * 100) : null,
        byDay,
        bySubject,
        byGame
      };
    };

    const current = aggregateWindow(-6, 0);
    const prev = aggregateWindow(-13, -7);
    const deltaTotal = current.totalAnswered - prev.totalAnswered;
    const deltaFirstTryRate = current.firstTryRate !== null && prev.firstTryRate !== null
      ? current.firstTryRate - prev.firstTryRate
      : null;

    const weakPoints = getWeakKnowledgePoints(storage, todayDate)
      .filter(w => w.masteryLevel !== 'mastered')
      .slice(0, 4);

    const highlights = [];
    if (current.totalAnswered === 0) {
      highlights.push('本周还没有作答记录，选一款孩子喜欢的游戏开启 3 分钟热身吧！');
    } else {
      highlights.push(
        `本周共学习 ${current.activeDays} 天（达标打卡 ${current.checkInDays} 天），有效独立答题 ${current.effectiveTotal} 题，首次正确率 ${current.firstTryRate ?? 0}%` +
        (deltaFirstTryRate !== null ? `（较上周 ${deltaFirstTryRate >= 0 ? '+' : ''}${deltaFirstTryRate}%）` : '') + '。'
      );
      if (current.wrongCleared > 0) {
        highlights.push(`本周成功通过间隔复习消灭了 ${current.wrongCleared} 道错题，记忆更牢固！`);
      }
      const bestSubj = current.bySubject
        .filter(s => s.total >= 2 && s.firstTryRate !== null)
        .sort((a, b) => b.firstTryRate - a.firstTryRate)[0];
      if (bestSubj) {
        highlights.push(`优势学科：${bestSubj.label}表现亮眼，首次正确率达到 ${bestSubj.firstTryRate}%！`);
      }
    }

    const suggestions = [];
    if (weakPoints.length > 0) {
      const top = weakPoints[0];
      suggestions.push(
        `优先巩固「${top.subjectLabel} · ${top.tag}」（首对率 ${top.firstTryRate}%${top.wrongInPool > 0 ? `，错题本还有 ${top.wrongInPool} 题` : ''}），建议用知识流星雨或 AI 变式题练 5 题。`
      );
    }
    const untouched = current.bySubject.filter(s => s.total === 0).map(s => s.label);
    if (untouched.length > 0 && untouched.length < 4) {
      suggestions.push(`本周尚未练习：${untouched.join('、')}，下一次冒险可顺手兼顾。`);
    }
    const dueWrong = getDueWrongPool(storage, null, todayDate).length;
    if (dueWrong > 0) {
      suggestions.push(`当前有 ${dueWrong} 道间隔复习到期错题，建议今天花 2 分钟完成「一键错题突击」。`);
    }
    if (suggestions.length === 0) {
      suggestions.push('四科均衡、状态很稳！可尝试在「题库包」开启专题强化包或更高年级预览。');
    }

    const textLines = [
      `📊 PlayLearn 每周学习报告（${meta.activeProfile.name} · ${current.startDate} ~ ${current.endDate}）`,
      `- 学习天数：${current.activeDays}/7 天（达标 ${current.checkInDays} 天）`,
      `- 有效答题：${current.effectiveTotal} 题（总计 ${current.totalAnswered} 题，首次正确率 ${current.firstTryRate !== null ? current.firstTryRate + '%' : '暂无'}）`,
      `- 消灭错题：${current.wrongCleared} 道`,
      `- 各科表现：${current.bySubject.map(s => `${s.label} ${s.firstTryRate !== null ? s.firstTryRate + '%(' + s.firstTryTotal + '题)' : '未练'}`).join(' / ')}`,
      weakPoints.length > 0
        ? `- 薄弱知识点：${weakPoints.map(w => `${w.subjectLabel}·${w.tag}(${w.firstTryRate}%)`).join('、')}`
        : '- 薄弱知识点：暂无明显薄弱项',
      `- 家长建议：${suggestions[0]}`
    ];

    return {
      ...current,
      profileName: meta.activeProfile.name,
      prevWeekTotal: prev.totalAnswered,
      prevWeekFirstTryRate: prev.firstTryRate,
      deltaTotal,
      deltaFirstTryRate,
      weakPoints,
      highlights,
      suggestions,
      textSummary: textLines.join('\n')
    };
  }

  function buildDailyPlanBlueprints(profile, now) {
    const today = formatDateKey(now);
    const nowMs = now instanceof Date ? now.getTime() : Date.now();
    if (isPlainObject(profile.dailyPlan) && profile.dailyPlan.date === today && Array.isArray(profile.dailyPlan.tasks) && profile.dailyPlan.tasks.length === 3) {
      return profile.dailyPlan.tasks;
    }

    const dueWrong = (profile.wrongPool || []).filter(w => (Number(w.nextReviewAt) || 0) <= nowMs);
    const weakEntries = Object.values(profile.tagStats || {})
      .filter(t => t && SUBJECTS.includes(t.subject) && t.total > 0 && t.correct < t.total)
      .sort((a, b) => (a.correct / a.total) - (b.correct / b.total));

    // 任务 1：根据到期错题 / 薄弱知识点 / 最少练习学科动态生成
    let task1;
    if (dueWrong.length > 0) {
      const target = Math.min(3, dueWrong.length);
      task1 = {
        id: 'mission-focus',
        kind: 'wrong-review',
        icon: '🧹',
        title: `消灭 ${target} 道到期错题`,
        desc: `当前有 ${dueWrong.length} 道间隔复习到期错题，打牢薄弱记忆`,
        target,
        xpReward: 35,
        starReward: 1,
        href: 'games/meteor-quiz/?mode=wrong'
      };
    } else if (weakEntries.length > 0) {
      const top = weakEntries[0];
      const sLabel = SUBJECT_LABELS[top.subject] || top.subject;
      task1 = {
        id: 'mission-focus',
        kind: 'subject-focus',
        subject: top.subject,
        icon: '🎯',
        title: `巩固「${sLabel} · ${top.tag}」`,
        desc: `在${sLabel}专场完成 3 道首次作答`,
        target: 3,
        xpReward: 35,
        starReward: 1,
        href: `games/meteor-quiz/?subject=${top.subject}`
      };
    } else {
      const leastSubj = SUBJECTS
        .map(id => ({ id, label: SUBJECT_LABELS[id], total: profile.stats?.[id]?.total || 0 }))
        .sort((a, b) => a.total - b.total)[0];
      task1 = {
        id: 'mission-focus',
        kind: 'subject-focus',
        subject: leastSubj.id,
        icon: '📚',
        title: `均衡练习：${leastSubj.label} 3 题`,
        desc: `今天给练习较少的${leastSubj.label}充充电`,
        target: 3,
        xpReward: 35,
        starReward: 1,
        href: `games/meteor-quiz/?subject=${leastSubj.id}`
      };
    }

    // 任务 2：独立有效答题（避免靠猜题重试凑数）
    const effTarget = Math.min(profile.dailyGoal || 20, Math.max(5, Math.round((profile.dailyGoal || 20) / 2)));
    const task2 = {
      id: 'mission-effective',
      kind: 'effective-answers',
      icon: '⚡',
      title: `独立有效答题 ${effTarget} 题`,
      desc: '任意游戏中独立思考首次作答，提升真实掌握率',
      target: effTarget,
      xpReward: 40,
      starReward: 1,
      href: 'games/island-adventure/'
    };

    // 任务 3：英语词汇热身或跨游戏双栖探索
    const wdTotal = Number(profile.gameStats?.['word-duel']?.total) || 0;
    const unplayedGame = ALL_GAMES.find(g => !(profile.gamesPlayed || []).includes(g.id)) || ALL_GAMES[0];
    const task3 = wdTotal < 15
      ? {
          id: 'mission-explore',
          kind: 'word-duel',
          icon: '⚔️',
          title: '单词大战 5 词热身',
          desc: '在《单词大战》中完成 5 道英语词汇对决',
          target: 5,
          xpReward: 35,
          starReward: 1,
          href: 'games/word-duel/'
        }
      : {
          id: 'mission-explore',
          kind: 'multi-game',
          icon: '🎮',
          title: '跨游戏双栖冒险',
          desc: `今日在至少 2 款不同游戏中完成答题（推荐：${unplayedGame.name}）`,
          target: 2,
          xpReward: 35,
          starReward: 1,
          href: unplayedGame.href
        };

    return [task1, task2, task3];
  }

  function computeTaskProgress(task, profile, today) {
    const dayLog = (profile.dailyHistory && profile.dailyHistory[today]) || {
      total: 0, effectiveTotal: 0, wrongReviewed: 0, wrongCleared: 0, games: {}, subjects: {}
    };
    if (task.kind === 'wrong-review') {
      return Math.max(Number(dayLog.wrongReviewed) || 0, Number(dayLog.wrongCleared) || 0);
    }
    if (task.kind === 'subject-focus') {
      return Number(dayLog.subjects?.[task.subject]?.total) || 0;
    }
    if (task.kind === 'effective-answers') {
      return Number(profile.dailyProgress?.date === today ? profile.dailyProgress.effectiveTotal : dayLog.effectiveTotal) || 0;
    }
    if (task.kind === 'word-duel') {
      return Number(dayLog.games?.['word-duel']) || 0;
    }
    if (task.kind === 'multi-game') {
      return Object.keys(dayLog.games || {}).length;
    }
    return 0;
  }

  function evaluateAndSettleDailyTasks(profile, now) {
    const todayDate = now instanceof Date ? now : new Date();
    const today = formatDateKey(todayDate);
    if (!isPlainObject(profile.growth)) {
      profile.growth = bootstrapGrowthFromLegacy(profile);
    }
    if (!isPlainObject(profile.growth.claimedMissions)) {
      profile.growth.claimedMissions = {};
    }
    if (!profile.growth.claimedMissions[today]) {
      profile.growth.claimedMissions[today] = { tasks: [], allDoneBonus: false };
    }
    const claimed = profile.growth.claimedMissions[today];
    const blueprints = buildDailyPlanBlueprints(profile, todayDate);

    let missionXpAwarded = 0;
    let missionStarsAwarded = 0;
    let missionCoinsAwarded = 0;
    const tasks = blueprints.map(bp => {
      const current = computeTaskProgress(bp, profile, today);
      const clamped = Math.min(bp.target, Math.max(0, current));
      const done = clamped >= bp.target;
      if (done && !claimed.tasks.includes(bp.id)) {
        claimed.tasks.push(bp.id);
        missionXpAwarded += bp.xpReward || 35;
        missionStarsAwarded += bp.starReward || 1;
        missionCoinsAwarded += bp.coinReward || 25;
      }
      return Object.assign({}, bp, {
        current: clamped,
        done,
        claimed: claimed.tasks.includes(bp.id)
      });
    });

    const allCompleted = tasks.every(t => t.done);
    if (allCompleted && !claimed.allDoneBonus) {
      claimed.allDoneBonus = true;
      missionXpAwarded += 50;
      missionStarsAwarded += 2;
      missionCoinsAwarded += 50;
    }

    if (missionXpAwarded > 0) {
      profile.growth.xp = (profile.growth.xp || 0) + missionXpAwarded;
    }
    if (missionStarsAwarded > 0) {
      profile.growth.stars = (profile.growth.stars || 0) + missionStarsAwarded;
    }

    // 保留最近 30 天领取记录
    const claimKeys = Object.keys(profile.growth.claimedMissions).sort();
    if (claimKeys.length > 30) {
      for (const old of claimKeys.slice(0, claimKeys.length - 30)) {
        delete profile.growth.claimedMissions[old];
      }
    }

    return {
      date: today,
      tasks,
      completedCount: tasks.filter(t => t.done).length,
      totalCount: tasks.length,
      allCompleted,
      bonusClaimed: claimed.allDoneBonus,
      missionXpAwarded,
      missionStarsAwarded,
      missionCoinsAwarded,
      planRecord: { date: today, tasks: blueprints }
    };
  }

  function getDailyTasks(storage, now) {
    const todayDate = now instanceof Date ? now : new Date();
    const profile = loadProfile(storage, todayDate);
    const hadPlan = isPlainObject(profile.dailyPlan) && profile.dailyPlan.date === formatDateKey(todayDate);
    const result = evaluateAndSettleDailyTasks(profile, todayDate);
    if (!hadPlan || result.missionXpAwarded > 0 || result.missionCoinsAwarded > 0) {
      profile.dailyPlan = result.planRecord;
      if (result.missionCoinsAwarded > 0) {
        profile.islandHome = profile.islandHome || createEmptyIslandHome();
        profile.islandHome.coins = (profile.islandHome.coins || 0) + result.missionCoinsAwarded;
        profile.islandHome.totalCoinsEarned = (profile.islandHome.totalCoinsEarned || 0) + result.missionCoinsAwarded;
      }
      if (storage && typeof storage.setItem === 'function') {
        saveProfile(storage, profile);
      }
    }
    return {
      date: result.date,
      tasks: result.tasks,
      completedCount: result.completedCount,
      totalCount: result.totalCount,
      allCompleted: result.allCompleted,
      bonusClaimed: result.bonusClaimed
    };
  }

  function getGrowthProfile(storage, now) {
    const todayDate = now instanceof Date ? now : new Date();
    const profile = loadProfile(storage, todayDate);
    const growth = isPlainObject(profile.growth) ? profile.growth : bootstrapGrowthFromLegacy(profile);
    const rank = computeGrowthRank(growth.xp);
    const gameFootprints = ALL_GAMES.map(g => {
      const gs = profile.gameStats && profile.gameStats[g.id] ? profile.gameStats[g.id] : null;
      const total = gs ? gs.total : 0;
      const correct = gs ? gs.correct : 0;
      const firstTryTotal = gs ? gs.firstTryTotal : 0;
      const firstTryCorrect = gs ? gs.firstTryCorrect : 0;
      const played = (profile.gamesPlayed || []).includes(g.id) || total > 0;
      const masteryStars = correct >= 30 ? 3 : (correct >= 10 ? 2 : (correct >= 1 ? 1 : 0));
      return {
        id: g.id,
        name: g.name,
        icon: g.icon,
        href: g.href,
        played,
        total,
        correct,
        effectiveTotal: gs ? gs.effectiveTotal : 0,
        firstTryRate: firstTryTotal > 0 ? Math.round((firstTryCorrect / firstTryTotal) * 100) : null,
        masteryStars
      };
    });

    return {
      ...rank,
      stars: Number(growth.stars) || 0,
      playedGameCount: gameFootprints.filter(g => g.played).length,
      totalGameCount: ALL_GAMES.length,
      gameFootprints
    };
  }

  function markOnboardingDone(storage, gameId) {
    if (!storage || !gameId) return false;
    const profile = loadProfile(storage);
    profile.onboardingDone = profile.onboardingDone || {};
    profile.onboardingDone[String(gameId)] = true;
    return saveProfile(storage, profile).ok;
  }

  function isOnboardingDone(storage, gameId) {
    if (!storage || !gameId) return false;
    const profile = loadProfile(storage);
    return Boolean(profile.onboardingDone && profile.onboardingDone[String(gameId)]);
  }

  function getProgressiveStageInfo(storage) {
    const profile = loadProfile(storage);
    const totalCorrect = SUBJECTS.reduce((sum, s) => sum + (Number(profile.stats?.[s]?.correct) || 0), 0);
    const playedCount = Array.isArray(profile.gamesPlayed) ? profile.gamesPlayed.length : 0;
    const stage = totalCorrect >= 30 || playedCount >= 6
      ? 3
      : (totalCorrect >= 8 || playedCount >= 2 ? 2 : 1);
    const labels = { 1: '启蒙启航', 2: '进阶探索', 3: '全站大师' };
    return {
      stage,
      label: labels[stage],
      totalCorrect,
      playedCount,
      nextHint: stage === 1
        ? `再答对 ${Math.max(0, 8 - totalCorrect)} 题或体验 2 款玩法，解锁「进阶探索」专属徽章！`
        : (stage === 2 ? `再答对 ${Math.max(0, 30 - totalCorrect)} 题或体验 6 款玩法，解锁「全站大师」荣誉！` : '已达成全站大师阶位！')
    };
  }

  function collectWorksShowcase(storage) {
    if (!storage || typeof storage.getItem !== 'function') return [];
    const works = [];
    const readScoped = baseKey => safeParse(storage.getItem(getScopedStorageKey(storage, baseKey)));
    const profile = loadProfile(storage);

    const voxel = readScoped('playlearn-voxel-sandbox-v1');
    if (voxel && Array.isArray(voxel.works)) {
      voxel.works.slice(-4).forEach((w, idx) => {
        const count = Array.isArray(w.blocks) ? w.blocks.length : (Number(w.blockCount) || 0);
        works.push({
          id: `voxel-${w.id || idx}`,
          gameId: 'voxel-sandbox',
          icon: '🧱',
          title: w.name || `立体方块作品 #${idx + 1}`,
          meta: `${count} 块立体方块`,
          href: 'games/voxel-sandbox/'
        });
      });
    }

    const storybook = readScoped('playlearn-ai-storybook-v1');
    if (storybook && Array.isArray(storybook.books)) {
      storybook.books.slice(-4).forEach((b, idx) => {
        works.push({
          id: `book-${b.id || idx}`,
          gameId: 'ai-storybook',
          icon: '📖',
          title: b.title || `双语绘本 #${idx + 1}`,
          meta: `${Array.isArray(b.pages) ? b.pages.length : 4} 页双语故事`,
          href: 'games/ai-storybook/'
        });
      });
    }

    const music = readScoped('playlearn-music-academy-v1');
    if (music && Array.isArray(music.compositions)) {
      music.compositions.slice(-4).forEach((c, idx) => {
        works.push({
          id: `song-${c.id || idx}`,
          gameId: 'music-academy',
          icon: '🎹',
          title: c.title || `原创旋律 #${idx + 1}`,
          meta: `${Array.isArray(c.notes) ? c.notes.length : 0} 个音符`,
          href: 'games/music-academy/'
        });
      });
    }

    if (profile.scienceLab && Array.isArray(profile.scienceLab.savedCircuits) && profile.scienceLab.savedCircuits.length > 0) {
      works.push({
        id: 'science-circuits',
        gameId: 'science-lab',
        icon: '🔬',
        title: '电路与科学实验档案',
        meta: `${profile.scienceLab.savedCircuits.length} 组保存电路 · ${(profile.scienceLab.badges || []).length} 枚实验徽章`,
        href: 'games/science-lab/'
      });
    }

    const space = readScoped('playlearn-space-explorer-v1');
    if (space && Array.isArray(space.rockets) && space.rockets.length > 0) {
      const latest = space.rockets[space.rockets.length - 1];
      works.push({
        id: 'space-rocket',
        gameId: 'space-explorer',
        icon: '🚀',
        title: latest.name || '原创探索号火箭',
        meta: `最高轨道 ${Math.round(Number(space.maxAltitudeKm) || 0)} km · 登月 ${Number(space.lunarLandings) || 0} 次`,
        href: 'games/space-explorer/'
      });
    }

    const ocean = readScoped('playlearn-ocean-world-v1');
    if (ocean && Array.isArray(ocean.aquarium) && ocean.aquarium.length > 0) {
      works.push({
        id: 'ocean-aquarium',
        gameId: 'ocean-world',
        icon: '🐠',
        title: '深海生态水族馆',
        meta: `展示 ${ocean.aquarium.length} 种海洋生物 · 图鉴 ${(ocean.discovered || []).length} 种`,
        href: 'games/ocean-world/'
      });
    }

    const civ = readScoped('playlearn-civilization-history-v1');
    if (civ && Number(civ.eraIndex) >= 0) {
      works.push({
        id: 'civ-empire',
        gameId: 'civilization-history',
        icon: '🏛️',
        title: civ.civName || '星火文明纪元',
        meta: `第 ${(Number(civ.eraIndex) || 0) + 1} 时代 · ${(civ.unlockedTechs || []).length} 项科技`,
        href: 'games/civilization-history/'
      });
    }

    const alchemy = readScoped('playlearn-alchemy-lab-v1');
    if (alchemy && Array.isArray(alchemy.discoveredRecipes) && alchemy.discoveredRecipes.length > 0) {
      works.push({
        id: 'alchemy-book',
        gameId: 'alchemy-lab',
        icon: '⚗️',
        title: '炼金与化学实验手账',
        meta: `已发现 ${alchemy.discoveredRecipes.length} 项配方`,
        href: 'games/alchemy-lab/'
      });
    }

    const dungeon = readScoped('playlearn-dungeon-3d-v1');
    if (dungeon && Number(dungeon.bestFloor) > 0) {
      works.push({
        id: 'dungeon-record',
        gameId: 'dungeon-3d',
        icon: '🗡️',
        title: '3D 地牢冒险战绩',
        meta: `最深第 ${dungeon.bestFloor} 层 · 击败 Boss ${Number(dungeon.bossesDefeated) || 0} 次`,
        href: 'games/dungeon-3d/'
      });
    }

    return works.slice(0, 12);
  }

  function getInterests(storage) {
    return (loadProfile(storage).interests || []).slice();
  }

  function setInterests(storage, tags) {
    if (!storage) return { ok: false, error: STORAGE_WRITE_ERROR };
    const profile = loadProfile(storage);
    profile.interests = Array.from(new Set((Array.isArray(tags) ? tags : []).map(String).filter(Boolean))).slice(0, 12);
    const res = saveProfile(storage, profile);
    return res.ok ? { ok: true, interests: profile.interests.slice() } : { ok: false, error: res.error };
  }

  function setAge(storage, age) {
    if (!storage) return { ok: false, error: STORAGE_WRITE_ERROR };
    const profile = loadProfile(storage);
    const n = Number(age);
    profile.age = Number.isFinite(n) && n >= 4 && n <= 15 ? Math.round(n) : null;
    const res = saveProfile(storage, profile);
    return res.ok ? { ok: true, age: profile.age } : { ok: false, error: res.error };
  }

  const VALID_CHECKPOINT_GAME_IDS = new Set(CATALOG_GAMES.map(g => g.id).filter(id => id !== 'family-sync'));
  const SAFE_QUERY_KEYS = new Set(['resume', 'subject', 'mode', 'layout', 'sport']);
  const FORBIDDEN_SNAPSHOT_KEYS = new Set([
    'apiKey', 'apikey', 'api_key', 'token', 'passcode', 'password', 'secret',
    'audioBlob', 'recording', 'recordings', 'voiceData', 'rawAudio',
    'petChatHistory', 'chatHistory', 'chatLogs', 'privateChat', 'privateMessages'
  ]);

  function sanitizeCheckpointHref(gameId, href) {
    const gid = String(gameId || '').trim();
    if (!VALID_CHECKPOINT_GAME_IDS.has(gid)) return '';
    const base = `games/${gid}/`;
    if (typeof href !== 'string' || !href.trim()) return base;
    const raw = href.trim();
    // 严格拒绝外链、协议相对、javascript:、路径穿越与非当前 gameId 的路径
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw) || raw.includes('..') || raw.includes('\\')) {
      return '';
    }
    const clean = raw.replace(/^\.?\//, '');
    const qIdx = clean.indexOf('?');
    const pathPart = (qIdx >= 0 ? clean.slice(0, qIdx) : clean).split('#')[0];
    if (pathPart !== base && pathPart !== `${base}index.html`) {
      return '';
    }
    if (qIdx < 0) return base;
    const qsRaw = clean.slice(qIdx + 1).split('#')[0];
    const safePairs = [];
    for (const part of qsRaw.split('&')) {
      if (!part) continue;
      const eq = part.indexOf('=');
      const k = decodeURIComponent(eq >= 0 ? part.slice(0, eq) : part);
      const v = eq >= 0 ? decodeURIComponent(part.slice(eq + 1)) : '';
      if (SAFE_QUERY_KEYS.has(k) && /^[a-zA-Z0-9_-]{1,24}$/.test(v)) {
        safePairs.push(`${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
      }
    }
    return safePairs.length > 0 ? `${base}?${safePairs.join('&')}` : base;
  }

  function stripSensitiveSnapshot(val, depth) {
    if (depth > 8 || val === null || val === undefined) return val === undefined ? null : val;
    if (typeof val === 'string') {
      if (/^data:audio\//i.test(val)) return '';
      return val.slice(0, 1200);
    }
    if (typeof val === 'number' || typeof val === 'boolean') return val;
    if (Array.isArray(val)) return val.slice(0, 80).map(item => stripSensitiveSnapshot(item, depth + 1));
    if (typeof val === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(val)) {
        if (FORBIDDEN_SNAPSHOT_KEYS.has(k)) continue;
        out[k] = stripSensitiveSnapshot(v, depth + 1);
      }
      return out;
    }
    return null;
  }

  function sanitizeCheckpointSnapshot(snapshot) {
    if (!isPlainObject(snapshot)) return null;
    try {
      const cleaned = stripSensitiveSnapshot(snapshot, 0);
      const serialized = JSON.stringify(cleaned);
      if (!serialized || serialized.length > 32000) return null;
      return JSON.parse(serialized);
    } catch (_) {
      return null;
    }
  }

  function saveCheckpoint(storage, gameId, data) {
    if (!storage || !gameId) return { ok: false, error: '无效断点' };
    const d = data || {};
    const gid = String(gameId).trim();
    if (!VALID_CHECKPOINT_GAME_IDS.has(gid)) {
      return { ok: false, error: '不支持记录该入口断点' };
    }
    // 跨档案隔离保护：若旧标签页后台触发写入时当前档案已切换，静默拒绝避免污染新档案
    if (d.expectedProfileId && getActiveProfileId(storage) !== d.expectedProfileId) {
      return { ok: false, skipped: true, reason: 'profile-switched' };
    }
    const safeHref = sanitizeCheckpointHref(gid, d.href || `games/${gid}/`);
    if (!safeHref) return { ok: false, error: '非法断点路径' };

    const safeSnap = sanitizeCheckpointSnapshot(d.snapshot);
    const kind = safeSnap
      ? 'snapshot'
      : (d.kind === 'persistent-save' ? 'persistent-save' : 'recent');
    const resumable = kind === 'snapshot' || kind === 'persistent-save';

    const profile = loadProfile(storage);
    profile.checkpoints = isPlainObject(profile.checkpoints) ? profile.checkpoints : {};
    profile.checkpoints[gid] = {
      gameId: gid,
      name: String(d.name || gid).slice(0, 32),
      href: safeHref,
      summary: String(d.summary || (resumable ? '已保存进度，点击继续' : '最近打开 · 返回游戏')).slice(0, 96),
      deviceMode: String(d.deviceMode || '').slice(0, 16),
      kind,
      resumable,
      runId: d.runId ? String(d.runId).slice(0, 48) : '',
      snapshot: safeSnap,
      updatedAt: Number(d.updatedAt) || Date.now()
    };
    const entries = Object.entries(profile.checkpoints)
      .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
      .slice(0, 16);
    profile.checkpoints = Object.fromEntries(entries);
    const res = saveProfile(storage, profile);
    return res.ok ? { ok: true, checkpoint: profile.checkpoints[gid] } : { ok: false, error: res.error };
  }

  function getCheckpoint(storage, gameId) {
    if (!storage || !gameId) return null;
    const cp = loadProfile(storage).checkpoints?.[String(gameId)];
    if (!cp || cp.cleared) return null;
    return cp;
  }

  function getCheckpoints(storage) {
    const cps = loadProfile(storage).checkpoints || {};
    return Object.values(cps)
      .filter(cp => cp && !cp.cleared && VALID_CHECKPOINT_GAME_IDS.has(cp.gameId))
      .sort((a, b) => {
        if (Boolean(b.resumable) !== Boolean(a.resumable)) return b.resumable ? 1 : -1;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });
  }

  function clearCheckpoint(storage, gameId, opts) {
    if (!storage || !gameId) return false;
    const o = opts || {};
    if (o.expectedProfileId && getActiveProfileId(storage) !== o.expectedProfileId) {
      return false;
    }
    const gid = String(gameId);
    const profile = loadProfile(storage);
    profile.checkpoints = isPlainObject(profile.checkpoints) ? profile.checkpoints : {};
    const nowMs = Date.now();
    profile.checkpoints[gid] = {
      gameId: gid,
      cleared: true,
      clearedAt: nowMs,
      updatedAt: nowMs
    };
    return saveProfile(storage, profile).ok;
  }

  function getPhoneDailyChallenge(storage, now) {
    const todayKey = formatDateKey(now);
    const profile = loadProfile(storage, now);
    const cur = profile.phoneDailyChallenge || {};
    if (cur.date !== todayKey) {
      return { date: todayKey, completed: false, score: 0, total: 5 };
    }
    return {
      date: todayKey,
      completed: Boolean(cur.completed),
      score: Math.max(0, Number(cur.score) || 0),
      total: Math.max(1, Number(cur.total) || 5)
    };
  }

  function recordPhoneDailyChallenge(storage, result, now) {
    if (!storage) return { ok: false, error: STORAGE_WRITE_ERROR };
    const todayKey = formatDateKey(now);
    const profile = loadProfile(storage, now);
    const score = Math.max(0, Number(result?.score) || 0);
    const total = Math.max(1, Number(result?.total) || 5);
    const prev = profile.phoneDailyChallenge || {};
    const alreadyDoneToday = prev.date === todayKey && prev.completed;
    profile.phoneDailyChallenge = {
      date: todayKey,
      completed: true,
      score: prev.date === todayKey ? Math.max(Number(prev.score) || 0, score) : score,
      total
    };
    let rewardGranted = false;
    if (!alreadyDoneToday) {
      profile.growth = isPlainObject(profile.growth) ? profile.growth : bootstrapGrowthFromLegacy(profile);
      profile.growth.xp = (profile.growth.xp || 0) + 25 + score * 4;
      profile.growth.stars = (profile.growth.stars || 0) + 1;
      profile.islandHome = isPlainObject(profile.islandHome) ? profile.islandHome : createEmptyIslandHome();
      profile.islandHome.coins = (profile.islandHome.coins || 0) + 20;
      profile.islandHome.totalCoinsEarned = (profile.islandHome.totalCoinsEarned || 0) + 20;
      rewardGranted = true;
    }
    const res = saveProfile(storage, profile);
    return res.ok ? { ok: true, rewardGranted, record: profile.phoneDailyChallenge } : { ok: false, error: res.error };
  }

  function recordFamilyCenterSession(storage, result) {
    if (!storage) return { ok: false, error: STORAGE_WRITE_ERROR };
    const profile = loadProfile(storage);
    profile.familyCoopStats = isPlainObject(profile.familyCoopStats)
      ? profile.familyCoopStats
      : { matches: 0, coopWins: 0, bestCombo: 0 };
    profile.familyCoopStats.matches += 1;
    if (result && result.coopWin) profile.familyCoopStats.coopWins += 1;
    if (result && Number(result.combo) > (profile.familyCoopStats.bestCombo || 0)) {
      profile.familyCoopStats.bestCombo = Number(result.combo);
    }
    profile.growth = isPlainObject(profile.growth) ? profile.growth : bootstrapGrowthFromLegacy(profile);
    profile.growth.xp = (profile.growth.xp || 0) + (result?.coopWin ? 30 : 15);
    if (result?.coopWin) profile.growth.stars = (profile.growth.stars || 0) + 1;
    profile.islandHome = isPlainObject(profile.islandHome) ? profile.islandHome : createEmptyIslandHome();
    profile.islandHome.coins = (profile.islandHome.coins || 0) + (result?.coopWin ? 20 : 10);
    profile.islandHome.totalCoinsEarned = (profile.islandHome.totalCoinsEarned || 0) + (result?.coopWin ? 20 : 10);
    const res = saveProfile(storage, profile);
    return res.ok ? { ok: true, stats: profile.familyCoopStats } : { ok: false, error: res.error };
  }

  function inferErrorReason(item) {
    if (!item) return '知识点尚未巩固';
    const tag = String(item.tag || '');
    if (/时间|钟表|计时/.test(tag)) return '60 进制时间进退位容易混淆';
    if (/加减|口算|收款|找零|利润/.test(tag)) return '多位数进退位或小数点对齐需放慢复核';
    if (/乘|除|倍数|综合/.test(tag)) return '运算顺序或乘法口诀应用不够熟练';
    if (/测量|单位|质量|周长|面积/.test(tag)) return '单位换算倍率或几何公式容易记混';
    if (/分数|小数/.test(tag)) return '分子分母含义或小数位值理解需巩固';
    if (/古诗|成语|修辞|病句|字音/.test(tag)) return '语境理解与关键字词辨析容易马虎';
    if (/拼词|听音|词汇|对话|句型/.test(tag)) return '单词拼读记忆与语境搭配需强化';
    return '建议通过同类变式与分步引导拆解思路';
  }

  function getParentCockpit(storage, now) {
    const todayDate = now instanceof Date ? now : new Date();
    const nowMs = todayDate.getTime();
    const profile = loadProfile(storage, todayDate);
    const weekly = getWeeklyReport(storage, todayDate);
    const history = profile.dailyHistory || {};
    const weekLabels = ['日', '一', '二', '三', '四', '五', '六'];

    const masteryTrend14d = [];
    for (let offset = -13; offset <= 0; offset++) {
      const d = addDays(todayDate, offset);
      const dk = formatDateKey(d);
      const log = history[dk];
      const ftTotal = log ? (Number(log.firstTryTotal) || 0) : 0;
      const ftCorrect = log ? (Number(log.firstTryCorrect) || 0) : 0;
      masteryTrend14d.push({
        date: dk,
        shortDate: dk.slice(5),
        weekday: weekLabels[d.getDay()],
        total: log ? (Number(log.total) || 0) : 0,
        effectiveTotal: log ? (Number(log.effectiveTotal) || 0) : 0,
        wrongCleared: log ? (Number(log.wrongCleared) || 0) : 0,
        firstTryRate: ftTotal > 0 ? Math.round((ftCorrect / ftTotal) * 100) : null
      });
    }

    const wrongPool = Array.isArray(profile.wrongPool) ? profile.wrongPool : [];
    const repeatedErrors = wrongPool
      .filter(w => (Number(w.wrongCount) || 1) >= 2)
      .sort((a, b) => (b.wrongCount || 1) - (a.wrongCount || 1) || (b.updatedAt || 0) - (a.updatedAt || 0))
      .map(w => ({
        id: w.id,
        subject: w.subject,
        subjectLabel: SUBJECT_LABELS[w.subject] || w.subject,
        tag: w.tag || '综合',
        prompt: w.prompt,
        wrongCount: Number(w.wrongCount) || 1,
        reviewStage: Number(w.reviewStage) || 0,
        reason: inferErrorReason(w)
      }));

    const forgettingRisks = wrongPool
      .map(w => {
        const dueAt = Number(w.nextReviewAt) || 0;
        const overdueMs = nowMs - dueAt;
        const overdueDays = overdueMs > 0 ? Math.max(0, Math.floor(overdueMs / DAY_MS)) : -Math.ceil(Math.abs(overdueMs) / DAY_MS);
        const stage = Number(w.reviewStage) || 0;
        let riskLevel = 'low';
        let riskLabel = '记忆稳定';
        if (overdueMs >= 2 * DAY_MS || (overdueMs >= 0 && (Number(w.wrongCount) || 1) >= 2)) {
          riskLevel = 'high';
          riskLabel = overdueDays > 0 ? `已超期 ${overdueDays} 天 · 高遗忘风险` : '今日到期 · 反复错题';
        } else if (overdueMs >= 0 || (overdueMs > -DAY_MS && stage <= 1)) {
          riskLevel = 'medium';
          riskLabel = overdueMs >= 0 ? '今日到期复习' : '24 小时内即将到期';
        }
        return {
          id: w.id,
          subject: w.subject,
          subjectLabel: SUBJECT_LABELS[w.subject] || w.subject,
          tag: w.tag || '综合',
          prompt: w.prompt,
          wrongCount: Number(w.wrongCount) || 1,
          reviewStage: stage,
          overdueDays,
          isDue: overdueMs >= 0,
          riskLevel,
          riskLabel,
          srsStatus: formatSrsStatus(w, todayDate)
        };
      })
      .sort((a, b) => {
        const rank = { high: 0, medium: 1, low: 2 };
        return rank[a.riskLevel] - rank[b.riskLevel] || b.overdueDays - a.overdueDays || b.wrongCount - a.wrongCount;
      });

    const telemetryByGame = new Map();
    for (const ev of profile.answerTelemetry || []) {
      if (!ev || !ev.game) continue;
      if (!telemetryByGame.has(ev.game)) telemetryByGame.set(ev.game, { speeds: [], total: 0 });
      const bucket = telemetryByGame.get(ev.game);
      bucket.total += 1;
      if (Number.isFinite(ev.responseMs) && ev.responseMs > 0) bucket.speeds.push(ev.responseMs);
    }
    const gameNameMap = Object.fromEntries(CATALOG_GAMES.map(g => [g.id, g.name]));
    gameNameMap['study'] = '学习中心专项';
    gameNameMap['mistake-dungeon'] = '错题变关卡';
    gameNameMap['daily-adventure'] = '每日15分钟冒险';
    gameNameMap['family-center'] = 'iPad 亲子中心';

    const gameEfficiency = Object.entries(profile.gameStats || {})
      .filter(([, st]) => st && (Number(st.firstTryTotal) || Number(st.total) || 0) > 0)
      .map(([gid, st]) => {
        const ftTotal = Number(st.firstTryTotal) || Number(st.total) || 0;
        const ftCorrect = Number(st.firstTryCorrect) || Number(st.correct) || 0;
        const effTotal = Number(st.effectiveTotal) || ftTotal;
        const firstTryRate = ftTotal > 0 ? Math.round((ftCorrect / ftTotal) * 100) : 0;
        const tel = telemetryByGame.get(gid);
        const avgMs = tel && tel.speeds.length > 0
          ? Math.round(tel.speeds.reduce((a, b) => a + b, 0) / tel.speeds.length)
          : null;
        const avgResponseSec = avgMs !== null ? Math.round(avgMs / 100) / 10 : null;
        const speedBonus = avgMs === null ? 0 : (avgMs <= 6000 ? 12 : (avgMs <= 12000 ? 6 : 0));
        const volumeBonus = Math.min(20, Math.round(Math.log2(effTotal + 1) * 5));
        const efficiencyScore = Math.min(100, Math.round(firstTryRate * 0.68 + volumeBonus + speedBonus));
        return {
          gameId: gid,
          gameName: gameNameMap[gid] || gid,
          total: Number(st.total) || ftTotal,
          effectiveTotal: effTotal,
          firstTryRate,
          avgResponseSec,
          efficiencyScore,
          lastPlayedAt: Number(st.lastPlayedAt) || 0
        };
      })
      .sort((a, b) => b.efficiencyScore - a.efficiencyScore || b.effectiveTotal - a.effectiveTotal);

    let totalFt = 0;
    let totalFtCorrect = 0;
    const adaptive = getAdaptiveDifficulty(storage, null, todayDate);
    const subjectBreakdown = SUBJECTS.map(s => {
      const st = profile.stats?.[s] || createEmptySubjectStat();
      const ft = Number(st.firstTryTotal) || Number(st.total) || 0;
      const fc = Number(st.firstTryCorrect) || Number(st.correct) || 0;
      totalFt += ft;
      totalFtCorrect += fc;
      return {
        subject: s,
        label: SUBJECT_LABELS[s],
        firstTryTotal: ft,
        firstTryCorrect: fc,
        firstTryRate: ft > 0 ? Math.round((fc / ft) * 100) : null,
        level: adaptive[s].level,
        levelLabel: adaptive[s].label
      };
    });
    const overallFirstTryRate = totalFt > 0 ? Math.round((totalFtCorrect / totalFt) * 100) : null;

    const nextWeekRecommendations = [];
    const highRiskCount = forgettingRisks.filter(r => r.riskLevel === 'high').length;
    if (highRiskCount > 0) {
      nextWeekRecommendations.push({
        priority: 'high',
        title: `优先清理 ${highRiskCount} 道高遗忘风险错题`,
        detail: `建议下周每天开机先用 3 分钟玩「错题变关卡」，先攻克「${forgettingRisks[0].subjectLabel}·${forgettingRisks[0].tag}」。`,
        actionHref: 'study/#today',
        actionLabel: '去错题变关卡'
      });
    }
    if (repeatedErrors.length > 0) {
      const top = repeatedErrors[0];
      nextWeekRecommendations.push({
        priority: 'high',
        title: `针对反复错题「${top.subjectLabel}·${top.tag}」做分步讲解`,
        detail: `该题已错 ${top.wrongCount} 次（${top.reason}），建议用 AI 私人老师分步引导拆解后再练同类变式。`,
        actionHref: 'games/ai-coach/',
        actionLabel: '去 AI 私人老师'
      });
    }
    const weakestSubj = subjectBreakdown
      .filter(s => s.firstTryTotal > 0 && s.firstTryRate !== null)
      .sort((a, b) => a.firstTryRate - b.firstTryRate)[0];
    if (weakestSubj && weakestSubj.firstTryRate < 80) {
      nextWeekRecommendations.push({
        priority: 'medium',
        title: `下周教材进度重点补齐「${weakestSubj.label}」`,
        detail: `${weakestSubj.label}累计首答正确率 ${weakestSubj.firstTryRate}%，建议勾选当前课本单元并在每日 15 分钟冒险中主攻。`,
        actionHref: 'study/#course',
        actionLabel: '配置教材章节'
      });
    }
    if (gameEfficiency.length >= 2) {
      const best = gameEfficiency[0];
      nextWeekRecommendations.push({
        priority: 'normal',
        title: `延续高效率玩法「${best.gameName}」`,
        detail: `孩子在「${best.gameName}」中学习效率分 ${best.efficiencyScore}（首答 ${best.firstTryRate}%），适合作为下周每日 5 分钟自由挑战主力。`,
        actionHref: best.gameId.includes('-') ? `games/${best.gameId}/` : 'study/',
        actionLabel: '前往该玩法'
      });
    }
    if (nextWeekRecommendations.length === 0) {
      nextWeekRecommendations.push({
        priority: 'normal',
        title: '开启每日 15 分钟学习冒险建立基线数据',
        detail: '下周保持每天 15 分钟四段节奏（3m复习 + 5m教材 + 5m挑战 + 2m奖励），系统会自动积累精准首答与效率曲线。',
        actionHref: '#daily-adventure-card',
        actionLabel: '开始今日 15 分钟冒险'
      });
    }

    return {
      generatedAt: nowMs,
      profileName: weekly.profileName,
      overallFirstTryRate,
      weeklyFirstTryRate: weekly.firstTryRate,
      deltaFirstTryRate: weekly.deltaFirstTryRate,
      weeklyEffectiveTotal: weekly.effectiveTotal,
      weeklyWrongCleared: weekly.wrongCleared,
      activeDays: weekly.activeDays,
      subjectBreakdown,
      masteryTrend14d,
      repeatedErrors: repeatedErrors.slice(0, 12),
      forgettingRisks: forgettingRisks.slice(0, 12),
      highRiskCount,
      dueWrongCount: forgettingRisks.filter(r => r.isDue).length,
      gameEfficiency: gameEfficiency.slice(0, 10),
      nextWeekRecommendations
    };
  }

  return {
    PROFILE_KEY,
    PROFILES_META_KEY,
    DEFAULT_PROFILE_ID,
    MAX_PROFILES,
    PROFILE_AVATARS,
    LEGACY_CUSTOM_Q_KEY,
    GAME_SAVE_KEYS,
    AI_CACHE_BASE_KEY,
    DEFAULT_ENABLED_PACKS,
    SUBJECT_LABELS,
    ALL_GAMES,
    GAME_CATEGORIES,
    CATALOG_GAMES,
    GROWTH_RANKS,
    ACHIEVEMENTS,
    SRS_INTERVAL_DAYS,
    DIFFICULTY_LABELS,
    formatSrsStatus,
    createEmptyProfile,
    createEmptyIslandHome,
    createEmptyAdventureWorld,
    createEmptySpriteCodex,
    createEmptyWeeklyChallenge,
    createEmptySpeakingProgress,
    createEmptyCoachState,
    createEmptyScienceLab,
    createEmptyOpenWorld,
    createEmptyDreamCity,
    createEmptyAiPet,
    createEmptyOpenWorld3d,
    markOnboardingDone,
    isOnboardingDone,
    getProgressiveStageInfo,
    collectWorksShowcase,
    getActiveProfileId,
    getScopedStorageKey,
    getLastSaveError,
    listProfiles,
    switchProfile,
    createProfile,
    renameProfile,
    deleteProfile,
    isParentLockEnabled,
    setParentLockEnabled,
    createParentChallenge,
    loadProfile,
    saveProfile,
    recordAnswer,
    getAdaptiveDifficulty,
    grantIslandCoins,
    spendIslandCoins,
    grantRewardOnce,
    getFavorites,
    toggleFavorite,
    getInterests,
    setInterests,
    setAge,
    sanitizeCheckpointHref,
    sanitizeCheckpointSnapshot,
    saveCheckpoint,
    getCheckpoint,
    getCheckpoints,
    clearCheckpoint,
    getPhoneDailyChallenge,
    recordPhoneDailyChallenge,
    recordFamilyCenterSession,
    recordLastPlayed,
    getLastPlayed,
    getRecommendedActivities,
    getWrongPool,
    getDueWrongPool,
    markWrongMastered,
    getStandaloneCustomQuestions,
    getCustomQuestions,
    getCustomPacks,
    createCustomPack,
    deleteCustomPack,
    exportCustomPack,
    importCustomPack,
    addCustomQuestion,
    removeCustomQuestion,
    buildAiPrompt,
    parseBatchQuestions,
    importBatchQuestions,
    setDailyGoal,
    getEnabledPacks,
    setEnabledPacks,
    selectGradePack,
    getCheckInStatus,
    getAchievements,
    getWeakKnowledgePoints,
    getWeeklyReport,
    getParentCockpit,
    getDailyTasks,
    getGrowthProfile,
    getSummary
  };
});
