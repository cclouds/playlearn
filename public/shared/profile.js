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
    'playlearn-word-duel-v2-save'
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

  function createEmptyStats() {
    return {
      chinese: { total: 0, correct: 0 },
      math: { total: 0, correct: 0 },
      english: { total: 0, correct: 0 },
      science: { total: 0, correct: 0 }
    };
  }

  const DEFAULT_ENABLED_PACKS = ['grade3-core'];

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

  function createEmptyProfile(now) {
    return {
      version: 1,
      dailyGoal: 20,
      enabledPacks: DEFAULT_ENABLED_PACKS.slice(),
      dailyProgress: {
        date: formatDateKey(now),
        total: 0,
        correct: 0
      },
      checkInDates: [],
      gamesPlayed: [],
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
    return {
      ...base,
      wrongCount: Math.max(1, Number(w.wrongCount) || 1),
      rightStreak: Math.max(0, Number(w.rightStreak) || 0),
      sourceGame: typeof w.sourceGame === 'string' ? w.sourceGame : (fallbackGame || 'shared'),
      updatedAt: Number(w.updatedAt) || Date.now()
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
      profile.dailyProgress = {
        date: today,
        total: Math.max(0, Number(raw.dailyProgress.total) || 0),
        correct: Math.max(0, Number(raw.dailyProgress.correct) || 0)
      };
    }

    if (isPlainObject(raw.stats)) {
      for (const subject of SUBJECTS) {
        if (isPlainObject(raw.stats[subject])) {
          profile.stats[subject] = {
            total: Math.max(0, Number(raw.stats[subject].total) || 0),
            correct: Math.max(0, Number(raw.stats[subject].correct) || 0)
          };
        }
      }
    }

    if (isPlainObject(raw.tagStats)) {
      for (const [key, val] of Object.entries(raw.tagStats)) {
        if (!isPlainObject(val) || !SUBJECTS.includes(val.subject)) continue;
        profile.tagStats[key] = {
          subject: val.subject,
          tag: String(val.tag || '综合').trim() || '综合',
          total: Math.max(0, Number(val.total) || 0),
          correct: Math.max(0, Number(val.correct) || 0)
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
    const isCorrect = Boolean(opts.isCorrect);
    const game = typeof opts.game === 'string' && opts.game.trim()
      ? opts.game.trim()
      : (typeof opts.gameId === 'string' && opts.gameId.trim() ? opts.gameId.trim() : 'shared');
    const profile = loadProfile(storage, now);

    // 1. 学科统计
    profile.stats[subject].total += 1;
    if (isCorrect) profile.stats[subject].correct += 1;

    // 2. 今日目标进度与自动打卡
    const today = formatDateKey(now);
    if (profile.dailyProgress.date !== today) {
      profile.dailyProgress = { date: today, total: 0, correct: 0 };
    }
    profile.dailyProgress.total += 1;
    if (isCorrect) profile.dailyProgress.correct += 1;
    if (profile.dailyProgress.total >= profile.dailyGoal && !profile.checkInDates.includes(today)) {
      profile.checkInDates.push(today);
      profile.checkInDates = Array.from(new Set(profile.checkInDates)).sort().slice(-90);
    }

    // 记录体验过的游戏
    if (game && game !== 'shared' && !profile.gamesPlayed.includes(game)) {
      profile.gamesPlayed.push(game);
    }

    // 3. 知识点标签统计
    const tag = String(q.tag || '综合').trim() || '综合';
    const tagKey = `${subject}::${tag}`;
    if (!profile.tagStats[tagKey]) {
      profile.tagStats[tagKey] = { subject, tag, total: 0, correct: 0 };
    }
    profile.tagStats[tagKey].total += 1;
    if (isCorrect) profile.tagStats[tagKey].correct += 1;

    // 4. 跨游戏共享错题本
    const idx = profile.wrongPool.findIndex(item => item.id === q.id);
    if (isCorrect) {
      if (idx >= 0) {
        profile.wrongPool[idx].rightStreak = (profile.wrongPool[idx].rightStreak || 0) + 1;
        profile.wrongPool[idx].updatedAt = now.getTime();
        if (profile.wrongPool[idx].rightStreak >= 2) {
          profile.wrongPool.splice(idx, 1);
          profile.totalWrongCleared = (profile.totalWrongCleared || 0) + 1;
        }
      }
    } else {
      if (idx >= 0) {
        profile.wrongPool[idx].wrongCount += 1;
        profile.wrongPool[idx].rightStreak = 0;
        profile.wrongPool[idx].sourceGame = game;
        profile.wrongPool[idx].updatedAt = now.getTime();
      } else {
        const entry = normalizeWrongItem({ ...q, wrongCount: 1, rightStreak: 0, sourceGame: game, updatedAt: now.getTime() }, game);
        if (entry) profile.wrongPool.push(entry);
      }
    }

    const saveRes = saveProfile(storage, profile);
    profile._saveOk = saveRes.ok;
    profile._saveError = saveRes.error || null;
    return profile;
  }

  function getWrongPool(storage, subject, now) {
    const profile = loadProfile(storage, now);
    if (!subject) return profile.wrongPool.slice();
    return profile.wrongPool.filter(item => item.subject === subject);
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
    const subjects = SUBJECTS.map(id => {
      const s = profile.stats[id];
      const rate = s.total > 0 ? Math.round((s.correct / s.total) * 100) : null;
      return {
        id,
        label: SUBJECT_LABELS[id],
        total: s.total,
        correct: s.correct,
        rate
      };
    });

    const weakTags = Object.values(profile.tagStats)
      .filter(t => t.total > 0 && t.correct < t.total)
      .map(t => ({
        subject: t.subject,
        subjectLabel: SUBJECT_LABELS[t.subject] || t.subject,
        tag: t.tag,
        total: t.total,
        correct: t.correct,
        wrong: t.total - t.correct,
        rate: Math.round((t.correct / t.total) * 100)
      }))
      .sort((a, b) => a.rate - b.rate || b.wrong - a.wrong)
      .slice(0, 6);

    return {
      dailyGoal: profile.dailyGoal,
      dailyTotal: profile.dailyProgress.total,
      dailyCorrect: profile.dailyProgress.correct,
      goalReached: profile.dailyProgress.total >= profile.dailyGoal,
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
      customCount: profile.customQuestions.length,
      customPackCount: (profile.customPacks || []).length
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
    ACHIEVEMENTS,
    createEmptyProfile,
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
    getWrongPool,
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
    getSummary
  };
});
