/* PlayLearn V4.9 · 多设备自动存档同步引擎（家长授权 / 家庭隔离 / 冲突智能合并 / 并发保护 / 离线恢复 / 绝不同步密钥与录音） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Backup = require('./backup.js');
    module.exports = factory(Backup);
  } else {
    root.PlayLearnSync = factory(root.PlayLearnBackup);
    if (typeof window !== 'undefined' && root.PlayLearnSync && typeof root.PlayLearnSync.attachAutoSync === 'function') {
      root.PlayLearnSync.attachAutoSync(window);
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Backup) {
  const SYNC_CONFIG_KEY = 'playlearn-sync-config-v1';
  const SYNC_PENDING_KEY = 'playlearn-sync-pending-v1';
  const RELAY_STATE_KEY = 'playlearn-relay-state-v1';

  const GAME_FIELDS = [
    'blockAcademy',
    'islandAdventure',
    'spiritAutochess',
    'meteorQuiz',
    'wordDuel',
    'wordDictation',
    'tugOfWar',
    'mathTd',
    'poetryJianghu',
    'speakingAdventure',
    'scienceLab',
    'familyOnline',
    'voxelSandbox',
    'knowledgeRacing',
    'codingPark',
    'chinaGeo',
    'mentalArena',
    'aiStorybook',
    'musicAcademy',
    'littleShop',
    'dreamCity',
    'dungeon3d',
    'spaceExplorer',
    'aiPet',
    'aiDiagnosis',
    'civilizationHistory',
    'alchemyLab',
    'sportsMeet',
    'oceanWorld',
    'openWorld3d'
  ];

  const FORBIDDEN_KEYS = new Set([
    'apiKey', 'apikey', 'api_key', 'playlearn-ai-config-v1',
    'audioBlob', 'recording', 'recordings', 'voiceData', 'rawAudio',
    'petChatHistory', 'chatHistory', 'chatLogs', 'privateChat', 'privateMessages', 'voiceTranscripts',
    'playlearn-ai-pet-chat-v1'
  ]);

  const TRACKED_STORAGE_PREFIXES = [
    'playlearn-profile-v1',
    'playlearn-profiles-meta-v1',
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
    'playlearn-open-world-3d-v1',
    'island-adventure-custom-questions-v1'
  ];

  // 并发与防循环状态（按 storage 实例隔离）
  const runtimeByStorage = new WeakMap();
  let globalApplyingDepth = 0;

  function getRuntime(storage) {
    if (!storage || typeof storage !== 'object') {
      return { inFlight: null, followUp: false, debounceTimer: null, lastAutoAt: 0 };
    }
    let rt = runtimeByStorage.get(storage);
    if (!rt) {
      rt = { inFlight: null, followUp: false, debounceTimer: null, lastAutoAt: 0 };
      runtimeByStorage.set(storage, rt);
    }
    return rt;
  }

  function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  function safeParse(raw) {
    if (typeof raw !== 'string' || !raw.trim()) return null;
    try { return JSON.parse(raw); } catch (_) { return null; }
  }

  function cloneDeep(obj) {
    return obj === undefined ? undefined : JSON.parse(JSON.stringify(obj));
  }

  function isTrackedDataKey(key) {
    if (typeof key !== 'string' || !key) return false;
    if (key === SYNC_CONFIG_KEY || key === SYNC_PENDING_KEY || key === 'playlearn-ai-config-v1') return false;
    return TRACKED_STORAGE_PREFIXES.some(prefix => key === prefix || key.startsWith(prefix + '::'));
  }

  function stripSensitiveData(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map(stripSensitiveData);
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      if (FORBIDDEN_KEYS.has(k)) continue;
      if (typeof v === 'string' && /^data:audio\//i.test(v)) continue;
      out[k] = stripSensitiveData(v);
    }
    return out;
  }

  // 确定性规范化序列化 + 轻量哈希（用于检测本地/远端是否有真实变化，杜绝无变化反复推送）
  const DIGEST_IGNORE_KEYS = new Set(['exportedAt', 'legacyMigrated', 'dailyPlan', 'bootstrapped']);

  function canonicalStringify(value) {
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return '[' + value.map(canonicalStringify).join(',') + ']';
    const keys = Object.keys(value).filter(k => !DIGEST_IGNORE_KEYS.has(k)).sort();
    return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalStringify(value[k])).join(',') + '}';
  }

  function computeDataDigest(snapshotOrData) {
    const data = isPlainObject(snapshotOrData) && isPlainObject(snapshotOrData.data)
      ? snapshotOrData.data
      : snapshotOrData;
    const str = canonicalStringify(stripSensitiveData(data || {}));
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= c + ((h1 >>> 16) & 0xff);
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    return ((h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0') + ':' + str.length);
  }

  function loadConfig(storage) {
    const fallback = {
      serverUrl: '',
      familyCode: '',
      token: '',
      deviceId: 'dev-' + Math.random().toString(36).slice(2, 8),
      deviceName: '本机设备',
      parentConsent: false,
      autoSync: false,
      lastRevision: 0,
      lastSyncedAt: null,
      lastSyncedDigest: ''
    };
    if (!storage || typeof storage.getItem !== 'function') return fallback;
    const saved = safeParse(storage.getItem(SYNC_CONFIG_KEY));
    if (!saved || typeof saved !== 'object') return fallback;
    return Object.assign(fallback, saved);
  }

  function saveConfig(storage, partial) {
    const next = Object.assign(loadConfig(storage), partial || {});
    next.serverUrl = String(next.serverUrl || '').trim().replace(/\/+$/, '');
    if (storage && typeof storage.setItem === 'function') {
      globalApplyingDepth += 1;
      try {
        storage.setItem(SYNC_CONFIG_KEY, JSON.stringify(next));
      } finally {
        globalApplyingDepth = Math.max(0, globalApplyingDepth - 1);
      }
    }
    return next;
  }

  function hasPendingOfflinePush(storage) {
    if (!storage || typeof storage.getItem !== 'function') return false;
    return Boolean(safeParse(storage.getItem(SYNC_PENDING_KEY)));
  }

  function markPendingOfflinePush(storage, reason) {
    if (storage && typeof storage.setItem === 'function') {
      globalApplyingDepth += 1;
      try {
        storage.setItem(SYNC_PENDING_KEY, JSON.stringify({ pendingAt: Date.now(), reason: String(reason || 'offline') }));
      } finally {
        globalApplyingDepth = Math.max(0, globalApplyingDepth - 1);
      }
    }
  }

  function clearPendingOfflinePush(storage) {
    if (storage && typeof storage.removeItem === 'function') {
      globalApplyingDepth += 1;
      try {
        storage.removeItem(SYNC_PENDING_KEY);
      } finally {
        globalApplyingDepth = Math.max(0, globalApplyingDepth - 1);
      }
    }
  }

  function isAutoSyncReady(storage) {
    const cfg = loadConfig(storage);
    return Boolean(cfg.parentConsent && cfg.autoSync && cfg.serverUrl && cfg.token);
  }

  function mergeArraysUnique(a, b) {
    return Array.from(new Set([].concat(Array.isArray(a) ? a : [], Array.isArray(b) ? b : [])));
  }

  function mergeQuestionsByIdOrPrompt(a, b) {
    const out = [];
    const seen = new Set();
    for (const q of [].concat(Array.isArray(a) ? a : [], Array.isArray(b) ? b : [])) {
      if (!q || !q.prompt) continue;
      const key = `${q.subject}::${q.prompt}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(q);
    }
    return out;
  }

  function maxNum(a, b) {
    return Math.max(Number(a) || 0, Number(b) || 0);
  }

  /**
   * 合并单款游戏存档：
   * - 绝不用空/null 覆盖远端已有存档！
   * - 累积记录型游戏做字段级单调最大值/集合并集合并。
   * - 局内回合制状态存档（如方块学园、精灵岛单局棋盘、精灵自走棋单局）若两端同时分叉，
   *   按进度权重选择更靠前或更新的一局（并合并发现物/错题集），平局优先保留本地新增。
   */
  function mergeGameSave(field, localSave, remoteSave) {
    const hasLocal = isPlainObject(localSave);
    const hasRemote = isPlainObject(remoteSave);
    if (!hasLocal && !hasRemote) return null;
    if (!hasLocal) return cloneDeep(remoteSave);
    if (!hasRemote) return cloneDeep(localSave);

    const l = cloneDeep(localSave);
    const r = cloneDeep(remoteSave);

    if (field === 'meteorQuiz') {
      return Object.assign({}, r, l, {
        highScore: maxNum(l.highScore, r.highScore),
        totalCleared: maxNum(l.totalCleared, r.totalCleared),
        bestStreak: maxNum(l.bestStreak, r.bestStreak),
        runs: maxNum(l.runs, r.runs)
      });
    }
    if (field === 'wordDuel') {
      return Object.assign({}, r, l, {
        bestStageCleared: maxNum(l.bestStageCleared, r.bestStageCleared),
        totalWins: maxNum(l.totalWins, r.totalWins),
        bestStreak: maxNum(l.bestStreak, r.bestStreak)
      });
    }
    if (field === 'wordDictation') {
      return Object.assign({}, r, l, {
        totalMastered: maxNum(l.totalMastered, r.totalMastered),
        bestStreak: maxNum(l.bestStreak, r.bestStreak),
        totalSessions: maxNum(l.totalSessions, r.totalSessions),
        masteredWords: mergeArraysUnique(l.masteredWords, r.masteredWords)
      });
    }
    if (field === 'tugOfWar') {
      return Object.assign({}, r, l, {
        matches: maxNum(l.matches, r.matches),
        p1Wins: maxNum(l.p1Wins, r.p1Wins),
        p2Wins: maxNum(l.p2Wins, r.p2Wins),
        ties: maxNum(l.ties, r.ties)
      });
    }
    if (field === 'mathTd') {
      return Object.assign({}, r, l, {
        bestWave: maxNum(l.bestWave, r.bestWave),
        totalCleared: maxNum(l.totalCleared, r.totalCleared),
        bestScore: maxNum(l.bestScore, r.bestScore),
        totalSolved: maxNum(l.totalSolved, r.totalSolved)
      });
    }
    if (field === 'poetryJianghu') {
      const modes = {};
      for (const m of ['feihua', 'chain', 'idiom', 'complete']) {
        modes[m] = maxNum(l.modeClears?.[m], r.modeClears?.[m]);
      }
      const totalSolved = maxNum(l.totalSolved, r.totalSolved);
      return Object.assign({}, r, l, {
        bestScore: maxNum(l.bestScore, r.bestScore),
        totalSolved,
        modeClears: modes,
        rankTitle: (Number(l.totalSolved) || 0) >= (Number(r.totalSolved) || 0) ? (l.rankTitle || r.rankTitle) : (r.rankTitle || l.rankTitle)
      });
    }
    if (field === 'speakingAdventure') {
      return Object.assign({}, r, l, {
        sessions: maxNum(l.sessions, r.sessions),
        wordsPracticed: maxNum(l.wordsPracticed, r.wordsPracticed),
        bestScore: maxNum(l.bestScore, r.bestScore)
      });
    }
    if (field === 'scienceLab') {
      const completedIds = mergeArraysUnique(l.completedIds, r.completedIds);
      return Object.assign({}, r, l, {
        completedIds,
        completedCount: completedIds.length
      });
    }
    if (field === 'familyOnline') {
      return Object.assign({}, r, l, {
        matches: maxNum(l.matches, r.matches),
        wins: maxNum(l.wins, r.wins),
        coopClears: maxNum(l.coopClears, r.coopClears)
      });
    }
    if (field === 'blockAcademy') {
      const lScore = (Number(l.chapter) || 1) * 1000 + (Number(l.night) || Number(l.day) || 1) * 20 + (Number(l.score) || 0) * 0.01;
      const rScore = (Number(r.chapter) || 1) * 1000 + (Number(r.night) || Number(r.day) || 1) * 20 + (Number(r.score) || 0) * 0.01;
      const chosen = lScore >= rScore ? l : r;
      const other = lScore >= rScore ? r : l;
      if (Array.isArray(chosen.discoveries) || Array.isArray(other.discoveries)) {
        chosen.discoveries = mergeArraysUnique(chosen.discoveries, other.discoveries);
      }
      return chosen;
    }
    if (field === 'islandAdventure') {
      const lScore = (Array.isArray(l.badges) ? l.badges.length : 0) * 1000 + (Number(l.round) || 1) * 20 + (Array.isArray(l.team) ? l.team.length : 0) * 10;
      const rScore = (Array.isArray(r.badges) ? r.badges.length : 0) * 1000 + (Number(r.round) || 1) * 20 + (Array.isArray(r.team) ? r.team.length : 0) * 10;
      return lScore >= rScore ? l : r;
    }
    if (field === 'spiritAutochess') {
      const lScore = (Number(l.round) || 1) * 100 + (Number(l.gold) || 0);
      const rScore = (Number(r.round) || 1) * 100 + (Number(r.gold) || 0);
      return lScore >= rScore ? l : r;
    }
    if (field === 'dungeon3d') {
      return Object.assign({}, r, l, {
        bestFloor: maxNum(l.bestFloor, r.bestFloor),
        bossesDefeated: maxNum(l.bossesDefeated, r.bossesDefeated),
        monstersDefeated: maxNum(l.monstersDefeated, r.monstersDefeated),
        chestsOpened: maxNum(l.chestsOpened, r.chestsOpened),
        secretRoomsFound: maxNum(l.secretRoomsFound, r.secretRoomsFound)
      });
    }
    if (field === 'spaceExplorer') {
      return Object.assign({}, r, l, {
        launches: maxNum(l.launches, r.launches),
        maxAltitudeKm: maxNum(l.maxAltitudeKm, r.maxAltitudeKm),
        lunarLandings: maxNum(l.lunarLandings, r.lunarLandings),
        marsSols: maxNum(l.marsSols, r.marsSols),
        exploredMoons: mergeArraysUnique(l.exploredMoons, r.exploredMoons),
        badges: mergeArraysUnique(l.badges, r.badges)
      });
    }
    if (field === 'aiPet') {
      const mergedPet = Object.assign({}, r, l, {
        level: maxNum(l.level, r.level),
        exp: maxNum(l.exp, r.exp),
        form: maxNum(l.form, r.form),
        skills: mergeArraysUnique(l.skills, r.skills),
        interactionsCount: maxNum(l.interactionsCount, r.interactionsCount),
        parentAiChatConsent: Boolean(l.parentAiChatConsent),
        parentCloudSpeechConsent: Boolean(l.parentCloudSpeechConsent)
      });
      delete mergedPet.chatHistory;
      delete mergedPet.petChatHistory;
      delete mergedPet.privateChat;
      return mergedPet;
    }
    if (field === 'aiDiagnosis') {
      return Object.assign({}, r, l, {
        reportsGenerated: maxNum(l.reportsGenerated, r.reportsGenerated),
        practiceCompleted: maxNum(l.practiceCompleted, r.practiceCompleted),
        parentAiConsent: Boolean(l.parentAiConsent)
      });
    }
    if (field === 'civilizationHistory') {
      return Object.assign({}, r, l, {
        eraIndex: maxNum(l.eraIndex, r.eraIndex),
        unlockedTechs: mergeArraysUnique(l.unlockedTechs, r.unlockedTechs),
        builtWonders: mergeArraysUnique(l.builtWonders, r.builtWonders),
        artifacts: mergeArraysUnique(l.artifacts, r.artifacts)
      });
    }
    if (field === 'alchemyLab') {
      return Object.assign({}, r, l, {
        discoveredElements: mergeArraysUnique(l.discoveredElements, r.discoveredElements),
        discoveredRecipes: mergeArraysUnique(l.discoveredRecipes, r.discoveredRecipes),
        experimentsCleared: mergeArraysUnique(l.experimentsCleared, r.experimentsCleared)
      });
    }
    if (field === 'sportsMeet') {
      return Object.assign({}, r, l, {
        matchesPlayed: maxNum(l.matchesPlayed, r.matchesPlayed),
        medals: mergeArraysUnique(l.medals, r.medals),
        soccerBest: maxNum(l.soccerBest, r.soccerBest),
        basketballBest: maxNum(l.basketballBest, r.basketballBest),
        pingPongBest: maxNum(l.pingPongBest, r.pingPongBest),
        relayBest: maxNum(l.relayBest, r.relayBest)
      });
    }
    if (field === 'oceanWorld') {
      return Object.assign({}, r, l, {
        maxDepthM: maxNum(l.maxDepthM, r.maxDepthM),
        discovered: mergeArraysUnique(l.discovered, r.discovered),
        aquarium: mergeArraysUnique(l.aquarium, r.aquarium),
        conservationCleared: mergeArraysUnique(l.conservationCleared, r.conservationCleared)
      });
    }
    if (field === 'openWorld3d') {
      return Object.assign({}, r, l, {
        discoveredLandmarks: mergeArraysUnique(l.discoveredLandmarks, r.discoveredLandmarks),
        npcTalked: mergeArraysUnique(l.npcTalked, r.npcTalked),
        completedQuests: Object.assign({}, r.completedQuests || {}, l.completedQuests || {}),
        claimedRewards: Object.assign({}, r.claimedRewards || {}, l.claimedRewards || {})
      });
    }
    return l;
  }

  function isEmptyBootstrapProfile(p) {
    if (!isPlainObject(p)) return true;
    const statsTotal = ['chinese', 'math', 'english', 'science']
      .reduce((sum, s) => sum + (Number(p.stats?.[s]?.total) || 0), 0);
    if (statsTotal > 0 || p.study) return false;
    if (Array.isArray(p.wrongPool) && p.wrongPool.length > 0) return false;
    if (Array.isArray(p.customQuestions) && p.customQuestions.length > 0) return false;
    if (Array.isArray(p.customPacks) && p.customPacks.length > 0) return false;
    if (Array.isArray(p.checkInDates) && p.checkInDates.length > 0) return false;
    if (Array.isArray(p.gamesPlayed) && p.gamesPlayed.length > 0) return false;
    if (p.growth && (Number(p.growth.xp) > 0 || Number(p.growth.stars) > 0)) return false;
    if (p.spriteCodex && Object.keys(p.spriteCodex.owned || {}).length > 0) return false;
    if (p.scienceLab && Object.keys(p.scienceLab.completedExperiments || {}).length > 0) return false;
    if (p.speakingProgress && Number(p.speakingProgress.totalSessions) > 0) return false;
    if (p.openWorld && (Object.keys(p.openWorld.dungeonClears || {}).length > 0 || Object.keys(p.openWorld.completedQuests || {}).length > 0)) return false;
    if (p.weeklyChallenge && (Object.keys(p.weeklyChallenge.familyContributions || {}).length > 0 || (p.weeklyChallenge.unlockedOutfits || []).length > 0)) return false;
    return true;
  }

  function mergeProfiles(localP, remoteP) {
    if (!isPlainObject(localP)) return isPlainObject(remoteP) ? cloneDeep(remoteP) : null;
    if (!isPlainObject(remoteP)) return cloneDeep(localP);
    // 若本机档案只是大厅首次打开时生成的零记录初始档案，直接采用远端档案（保留本机隐私勾选），避免把空 dailyPlan 污染回远端
    if (isEmptyBootstrapProfile(localP) && !isEmptyBootstrapProfile(remoteP)) {
      const adopted = cloneDeep(remoteP);
      if (localP.speakingProgress && adopted.speakingProgress) {
        adopted.speakingProgress.parentVoiceUploadConsent = Boolean(localP.speakingProgress.parentVoiceUploadConsent);
        adopted.speakingProgress.parentCloudSpeechConsent = Boolean(localP.speakingProgress.parentCloudSpeechConsent);
      }
      return adopted;
    }
    const merged = cloneDeep(localP);
    // Keep each workspace independently, so a new paper cannot replace a family task.
    if (remoteP.study) {
      merged.study = merged.study || {};
      if (remoteP.study.world) {
        const a = merged.study.world || {};
        const b = remoteP.study.world;
        const marks = { ...a.marks };
        for (const [id,n] of Object.entries(b.marks || {})) marks[id] = Math.max(marks[id] || 0,n);
        merged.study.world = { ...((a.updated || 0) > b.updated ? a : b), marks };
      }
      for (const key of ['course', 'family', 'papers', 'schedule']) {
        const incoming = remoteP.study[key];
        if (incoming && (!merged.study[key] || incoming.updated > merged.study[key].updated)) {
          merged.study[key] = cloneDeep(incoming);
        }
      }
      if (remoteP.study.creations) {
        const locItems = Array.isArray(merged.study.creations?.items) ? merged.study.creations.items : [];
        const remItems = Array.isArray(remoteP.study.creations.items) ? remoteP.study.creations.items : [];
        const byKey = new Map();
        const keyOf = item => String(item?.id || `${item?.name || ''}::${item?.mode || ''}`);
        for (const it of remItems.concat(locItems)) {
          if (!it || !it.name) continue;
          const k = keyOf(it);
          const prev = byKey.get(k);
          if (!prev || (Number(it.updatedAt) || 0) >= (Number(prev.updatedAt) || 0)) {
            byKey.set(k, cloneDeep(it));
          }
        }
        merged.study.creations = {
          items: Array.from(byKey.values()),
          updated: Math.max(Number(merged.study.creations?.updated) || 0, Number(remoteP.study.creations.updated) || 0)
        };
      }
    }

    merged.checkInDates = mergeArraysUnique(localP.checkInDates, remoteP.checkInDates).sort();
    merged.gamesPlayed = mergeArraysUnique(localP.gamesPlayed, remoteP.gamesPlayed);
    merged.totalWrongCleared = maxNum(localP.totalWrongCleared, remoteP.totalWrongCleared);
    merged.customQuestions = mergeQuestionsByIdOrPrompt(localP.customQuestions, remoteP.customQuestions);

    // 合并自定义题库包
    if (Array.isArray(remoteP.customPacks) || Array.isArray(localP.customPacks)) {
      const packMap = new Map();
      for (const pk of [].concat(remoteP.customPacks || [], localP.customPacks || [])) {
        if (!pk || !pk.id) continue;
        const prev = packMap.get(pk.id);
        if (!prev) packMap.set(pk.id, cloneDeep(pk));
        else prev.questions = mergeQuestionsByIdOrPrompt(prev.questions, pk.questions);
      }
      merged.customPacks = Array.from(packMap.values());
    }

    // 合并今日进度
    if (isPlainObject(remoteP.dailyProgress)) {
      if (!isPlainObject(merged.dailyProgress) || remoteP.dailyProgress.date > merged.dailyProgress.date) {
        merged.dailyProgress = cloneDeep(remoteP.dailyProgress);
      } else if (remoteP.dailyProgress.date === merged.dailyProgress.date) {
        for (const k of ['total', 'correct', 'firstTryTotal', 'firstTryCorrect', 'effectiveTotal', 'effectiveCorrect']) {
          merged.dailyProgress[k] = maxNum(merged.dailyProgress[k], remoteP.dailyProgress[k]);
        }
      }
    }

    // 合并每日历史 dailyHistory（保留双端跨天与同天各科/各游戏记录）
    if (isPlainObject(remoteP.dailyHistory) || isPlainObject(localP.dailyHistory)) {
      merged.dailyHistory = merged.dailyHistory || {};
      const allDates = mergeArraysUnique(Object.keys(localP.dailyHistory || {}), Object.keys(remoteP.dailyHistory || {}));
      for (const dk of allDates) {
        const lh = localP.dailyHistory?.[dk];
        const rh = remoteP.dailyHistory?.[dk];
        if (!lh) { merged.dailyHistory[dk] = cloneDeep(rh); continue; }
        if (!rh) { merged.dailyHistory[dk] = cloneDeep(lh); continue; }
        const games = Object.assign({}, rh.games || {});
        for (const [gid, cnt] of Object.entries(lh.games || {})) {
          games[gid] = maxNum(games[gid], cnt);
        }
        const subjects = {};
        for (const s of ['chinese', 'math', 'english', 'science']) {
          if (lh.subjects?.[s] || rh.subjects?.[s]) {
            subjects[s] = {
              total: maxNum(lh.subjects?.[s]?.total, rh.subjects?.[s]?.total),
              correct: maxNum(lh.subjects?.[s]?.correct, rh.subjects?.[s]?.correct),
              firstTryTotal: maxNum(lh.subjects?.[s]?.firstTryTotal, rh.subjects?.[s]?.firstTryTotal),
              firstTryCorrect: maxNum(lh.subjects?.[s]?.firstTryCorrect, rh.subjects?.[s]?.firstTryCorrect)
            };
          }
        }
        merged.dailyHistory[dk] = {
          total: maxNum(lh.total, rh.total),
          correct: maxNum(lh.correct, rh.correct),
          firstTryTotal: maxNum(lh.firstTryTotal, rh.firstTryTotal),
          firstTryCorrect: maxNum(lh.firstTryCorrect, rh.firstTryCorrect),
          effectiveTotal: maxNum(lh.effectiveTotal, rh.effectiveTotal),
          effectiveCorrect: maxNum(lh.effectiveCorrect, rh.effectiveCorrect),
          wrongCleared: maxNum(lh.wrongCleared, rh.wrongCleared),
          wrongReviewed: maxNum(lh.wrongReviewed, rh.wrongReviewed),
          games,
          subjects
        };
      }
    }

    // 合并 gameStats
    if (isPlainObject(remoteP.gameStats) || isPlainObject(localP.gameStats)) {
      merged.gameStats = merged.gameStats || {};
      const gids = mergeArraysUnique(Object.keys(localP.gameStats || {}), Object.keys(remoteP.gameStats || {}));
      for (const gid of gids) {
        const lg = localP.gameStats?.[gid];
        const rg = remoteP.gameStats?.[gid];
        if (!lg) { merged.gameStats[gid] = cloneDeep(rg); continue; }
        if (!rg) { merged.gameStats[gid] = cloneDeep(lg); continue; }
        merged.gameStats[gid] = {
          total: maxNum(lg.total, rg.total),
          correct: maxNum(lg.correct, rg.correct),
          firstTryTotal: maxNum(lg.firstTryTotal, rg.firstTryTotal),
          firstTryCorrect: maxNum(lg.firstTryCorrect, rg.firstTryCorrect),
          effectiveTotal: maxNum(lg.effectiveTotal, rg.effectiveTotal),
          effectiveCorrect: maxNum(lg.effectiveCorrect, rg.effectiveCorrect),
          lastPlayedAt: maxNum(lg.lastPlayedAt, rg.lastPlayedAt)
        };
      }
    }

    // 合并 tagStats
    if (isPlainObject(remoteP.tagStats) || isPlainObject(localP.tagStats)) {
      merged.tagStats = merged.tagStats || {};
      const tkeys = mergeArraysUnique(Object.keys(localP.tagStats || {}), Object.keys(remoteP.tagStats || {}));
      for (const tk of tkeys) {
        const lt = localP.tagStats?.[tk];
        const rt = remoteP.tagStats?.[tk];
        if (!lt) { merged.tagStats[tk] = cloneDeep(rt); continue; }
        if (!rt) { merged.tagStats[tk] = cloneDeep(lt); continue; }
        merged.tagStats[tk] = Object.assign({}, rt, lt, {
          total: maxNum(lt.total, rt.total),
          correct: maxNum(lt.correct, rt.correct),
          firstTryTotal: maxNum(lt.firstTryTotal, rt.firstTryTotal),
          firstTryCorrect: maxNum(lt.firstTryCorrect, rt.firstTryCorrect)
        });
      }
    }

    if (remoteP.growth) {
      merged.growth = merged.growth || { xp: 0, stars: 0, claimedMissions: {} };
      merged.growth.xp = maxNum(merged.growth.xp, remoteP.growth.xp);
      merged.growth.stars = maxNum(merged.growth.stars, remoteP.growth.stars);
      merged.growth.claimedMissions = Object.assign({}, remoteP.growth.claimedMissions || {}, merged.growth.claimedMissions || {});
    }

    if (remoteP.stats) {
      merged.stats = merged.stats || {};
      for (const s of ['chinese', 'math', 'english', 'science']) {
        const ls = merged.stats[s] || {};
        const rs = remoteP.stats[s] || {};
        merged.stats[s] = {
          total: maxNum(ls.total, rs.total),
          correct: maxNum(ls.correct, rs.correct),
          firstTryTotal: maxNum(ls.firstTryTotal, rs.firstTryTotal),
          firstTryCorrect: maxNum(ls.firstTryCorrect, rs.firstTryCorrect),
          effectiveTotal: maxNum(ls.effectiveTotal, rs.effectiveTotal),
          effectiveCorrect: maxNum(ls.effectiveCorrect, rs.effectiveCorrect)
        };
      }
    }

    const wrongMap = new Map();
    for (const w of [].concat(remoteP.wrongPool || [], localP.wrongPool || [])) {
      if (!w || !w.id) continue;
      const prev = wrongMap.get(w.id);
      if (!prev || (Number(w.updatedAt) || 0) >= (Number(prev.updatedAt) || 0)) {
        wrongMap.set(w.id, w);
      }
    }
    merged.wrongPool = Array.from(wrongMap.values());

    if (remoteP.islandHome) {
      merged.islandHome = merged.islandHome || { coins: 30, totalCoinsEarned: 30, buildings: { cottage: 1 }, pets: [], decorations: [], claimedRewards: {} };
      merged.islandHome.coins = maxNum(merged.islandHome.coins, remoteP.islandHome.coins);
      merged.islandHome.totalCoinsEarned = maxNum(merged.islandHome.totalCoinsEarned, remoteP.islandHome.totalCoinsEarned);
      merged.islandHome.decorations = mergeArraysUnique(merged.islandHome.decorations, remoteP.islandHome.decorations);
      merged.islandHome.claimedRewards = Object.assign({}, remoteP.islandHome.claimedRewards || {}, merged.islandHome.claimedRewards || {});
      for (const [bid, lvl] of Object.entries(remoteP.islandHome.buildings || {})) {
        merged.islandHome.buildings[bid] = maxNum(merged.islandHome.buildings[bid], lvl);
      }
      const petMap = new Map();
      for (const pet of [].concat(remoteP.islandHome.pets || [], merged.islandHome.pets || [])) {
        if (!pet || !pet.id) continue;
        const prev = petMap.get(pet.id);
        if (!prev || (pet.level || 1) > (prev.level || 1) || ((pet.level || 1) === (prev.level || 1) && (pet.exp || 0) >= (prev.exp || 0))) {
          petMap.set(pet.id, pet);
        }
      }
      merged.islandHome.pets = Array.from(petMap.values());
    }

    if (remoteP.adventureWorld) {
      merged.adventureWorld = merged.adventureWorld || { heroName: '', heroClass: 'explorer', equippedGear: [], unlockedGear: [], completedNodes: {}, claimedChests: [], activeExpedition: null };
      merged.adventureWorld.unlockedGear = mergeArraysUnique(merged.adventureWorld.unlockedGear, remoteP.adventureWorld.unlockedGear);
      merged.adventureWorld.equippedGear = mergeArraysUnique(merged.adventureWorld.equippedGear, remoteP.adventureWorld.equippedGear).slice(0, 3);
      merged.adventureWorld.claimedChests = mergeArraysUnique(merged.adventureWorld.claimedChests, remoteP.adventureWorld.claimedChests);
      merged.adventureWorld.completedNodes = merged.adventureWorld.completedNodes || {};
      for (const [nid, info] of Object.entries(remoteP.adventureWorld.completedNodes || {})) {
        const cur = merged.adventureWorld.completedNodes[nid];
        if (!cur || (info.stars || 0) > (cur.stars || 0) || (info.bestScore || 0) > (cur.bestScore || 0)) {
          merged.adventureWorld.completedNodes[nid] = info;
        }
      }
    }

    if (remoteP.spriteCodex) {
      merged.spriteCodex = merged.spriteCodex || { owned: {}, activePartnerId: null, battlesWon: 0, captures: 0 };
      merged.spriteCodex.owned = merged.spriteCodex.owned || {};
      for (const [sid, entry] of Object.entries(remoteP.spriteCodex.owned || {})) {
        const cur = merged.spriteCodex.owned[sid];
        if (!cur || entry.stage > cur.stage || entry.level > cur.level || entry.skillLevel > cur.skillLevel) {
          merged.spriteCodex.owned[sid] = entry;
        }
      }
      merged.spriteCodex.captures = Object.keys(merged.spriteCodex.owned).length;
      merged.spriteCodex.battlesWon = maxNum(merged.spriteCodex.battlesWon, remoteP.spriteCodex.battlesWon);
      if (!merged.spriteCodex.activePartnerId) merged.spriteCodex.activePartnerId = remoteP.spriteCodex.activePartnerId || null;
    }

    if (remoteP.weeklyChallenge) {
      merged.weeklyChallenge = merged.weeklyChallenge || { unlockedOutfits: [], claimedTasks: {}, familyContributions: {}, familyClaimed: {} };
      merged.weeklyChallenge.unlockedOutfits = mergeArraysUnique(merged.weeklyChallenge.unlockedOutfits, remoteP.weeklyChallenge.unlockedOutfits);
      merged.weeklyChallenge.claimedTasks = Object.assign({}, remoteP.weeklyChallenge.claimedTasks || {}, merged.weeklyChallenge.claimedTasks || {});
      merged.weeklyChallenge.familyClaimed = Object.assign({}, remoteP.weeklyChallenge.familyClaimed || {}, merged.weeklyChallenge.familyClaimed || {});
      merged.weeklyChallenge.familyContributions = merged.weeklyChallenge.familyContributions || {};
      for (const [wk, pts] of Object.entries(remoteP.weeklyChallenge.familyContributions || {})) {
        merged.weeklyChallenge.familyContributions[wk] = maxNum(merged.weeklyChallenge.familyContributions[wk], pts);
      }
    }

    if (remoteP.speakingProgress) {
      merged.speakingProgress = merged.speakingProgress || { totalSessions: 0, totalStars: 0, scenesCleared: {}, parentVoiceUploadConsent: false, parentCloudSpeechConsent: false, recentScores: [] };
      merged.speakingProgress.totalSessions = maxNum(merged.speakingProgress.totalSessions, remoteP.speakingProgress.totalSessions);
      merged.speakingProgress.scenesCleared = merged.speakingProgress.scenesCleared || {};
      for (const [scId, info] of Object.entries(remoteP.speakingProgress.scenesCleared || {})) {
        const cur = merged.speakingProgress.scenesCleared[scId];
        if (!cur || (info.stars || 0) > (cur.stars || 0) || (info.bestScore || 0) > (cur.bestScore || 0)) {
          merged.speakingProgress.scenesCleared[scId] = info;
        }
      }
      merged.speakingProgress.totalStars = Object.values(merged.speakingProgress.scenesCleared).reduce((sum, x) => sum + (Number(x.stars) || 0), 0);
      // 家长隐私授权严格保留本机选择，不从远端静默开启
    }

    if (remoteP.coachState) {
      merged.coachState = merged.coachState || { dailyPlanDate: '', dailyPlan: null, completedSteps: {}, socraticSessions: 0, parentAiConsent: false };
      merged.coachState.completedSteps = Object.assign({}, remoteP.coachState.completedSteps || {}, merged.coachState.completedSteps || {});
      merged.coachState.socraticSessions = maxNum(merged.coachState.socraticSessions, remoteP.coachState.socraticSessions);
      merged.coachState.parentAiConsent = Boolean(localP.coachState && localP.coachState.parentAiConsent);
      if (!merged.coachState.dailyPlan || (remoteP.coachState.dailyPlanDate || '') > (merged.coachState.dailyPlanDate || '')) {
        merged.coachState.dailyPlanDate = remoteP.coachState.dailyPlanDate || '';
        merged.coachState.dailyPlan = remoteP.coachState.dailyPlan || null;
      }
    }

    if (remoteP.scienceLab) {
      merged.scienceLab = merged.scienceLab || { completedExperiments: {}, badges: [] };
      merged.scienceLab.completedExperiments = Object.assign({}, remoteP.scienceLab.completedExperiments || {}, merged.scienceLab.completedExperiments || {});
      merged.scienceLab.badges = mergeArraysUnique(merged.scienceLab.badges, remoteP.scienceLab.badges);
    }

    if (remoteP.openWorld) {
      merged.openWorld = merged.openWorld || { discoveredZones: ['central-plaza'], hiddenZonesUnlocked: [], teamIds: [], completedQuests: {}, npcTalked: [], dungeonClears: {}, claimedWorldRewards: {} };
      merged.openWorld.discoveredZones = mergeArraysUnique(merged.openWorld.discoveredZones, remoteP.openWorld.discoveredZones);
      merged.openWorld.hiddenZonesUnlocked = mergeArraysUnique(merged.openWorld.hiddenZonesUnlocked, remoteP.openWorld.hiddenZonesUnlocked);
      if (!Array.isArray(merged.openWorld.teamIds) || merged.openWorld.teamIds.length === 0) {
        merged.openWorld.teamIds = Array.isArray(remoteP.openWorld.teamIds) ? remoteP.openWorld.teamIds.slice(0, 3) : [];
      }
      merged.openWorld.npcTalked = mergeArraysUnique(merged.openWorld.npcTalked, remoteP.openWorld.npcTalked);
      merged.openWorld.completedQuests = Object.assign({}, remoteP.openWorld.completedQuests || {}, merged.openWorld.completedQuests || {});
      merged.openWorld.claimedWorldRewards = Object.assign({}, remoteP.openWorld.claimedWorldRewards || {}, merged.openWorld.claimedWorldRewards || {});
      merged.openWorld.dungeonClears = merged.openWorld.dungeonClears || {};
      for (const [did, cnt] of Object.entries(remoteP.openWorld.dungeonClears || {})) {
        merged.openWorld.dungeonClears[did] = maxNum(merged.openWorld.dungeonClears[did], cnt);
      }
    }

    if (isPlainObject(remoteP.weeklyChallenge)) {
      merged.weeklyChallenge = merged.weeklyChallenge || {};
      merged.weeklyChallenge.seasonPoints = maxNum(merged.weeklyChallenge.seasonPoints, remoteP.weeklyChallenge.seasonPoints);
      merged.weeklyChallenge.unlockedDecors = mergeArraysUnique(merged.weeklyChallenge.unlockedDecors, remoteP.weeklyChallenge.unlockedDecors);
      merged.weeklyChallenge.seasonBadges = mergeArraysUnique(merged.weeklyChallenge.seasonBadges, remoteP.weeklyChallenge.seasonBadges);
      merged.weeklyChallenge.claimedSeasonMilestones = Object.assign(
        {},
        remoteP.weeklyChallenge.claimedSeasonMilestones || {},
        merged.weeklyChallenge.claimedSeasonMilestones || {}
      );
    }

    if (isPlainObject(remoteP.spriteCodex)) {
      merged.spriteCodex = merged.spriteCodex || { owned: {} };
      if (!Array.isArray(merged.spriteCodex.teamIds) || merged.spriteCodex.teamIds.length === 0) {
        merged.spriteCodex.teamIds = Array.isArray(remoteP.spriteCodex.teamIds) ? remoteP.spriteCodex.teamIds.slice(0, 3) : [];
      }
      if (isPlainObject(remoteP.spriteCodex.owned) && isPlainObject(merged.spriteCodex.owned)) {
        for (const [sid, rEntry] of Object.entries(remoteP.spriteCodex.owned)) {
          const lEntry = merged.spriteCodex.owned[sid];
          if (lEntry && isPlainObject(rEntry)) {
            if (!lEntry.branch && rEntry.branch) lEntry.branch = rEntry.branch;
            if (isPlainObject(rEntry.skillNodes)) {
              lEntry.skillNodes = lEntry.skillNodes || {};
              for (const [nid, lv] of Object.entries(rEntry.skillNodes)) {
                lEntry.skillNodes[nid] = maxNum(lEntry.skillNodes[nid], lv);
              }
            }
          }
        }
      }
    }

    if (isPlainObject(remoteP.dailyAdventure)) {
      const ld = String(merged.dailyAdventure?.date || '');
      const rd = String(remoteP.dailyAdventure.date || '');
      if (rd > ld) {
        merged.dailyAdventure = cloneDeep(remoteP.dailyAdventure);
      } else if (rd && rd === ld) {
        merged.dailyAdventure = {
          ...cloneDeep(remoteP.dailyAdventure),
          ...merged.dailyAdventure,
          phaseIndex: maxNum(merged.dailyAdventure?.phaseIndex, remoteP.dailyAdventure.phaseIndex),
          completed: Boolean(merged.dailyAdventure?.completed || remoteP.dailyAdventure.completed),
          totalSeconds: maxNum(merged.dailyAdventure?.totalSeconds, remoteP.dailyAdventure.totalSeconds)
        };
      }
    }

    if (isPlainObject(remoteP.study?.curriculumProgress)) {
      merged.study = merged.study || {};
      merged.study.curriculumProgress = merged.study.curriculumProgress || {};
      for (const [ck, rProg] of Object.entries(remoteP.study.curriculumProgress)) {
        if (!isPlainObject(rProg)) continue;
        const lProg = merged.study.curriculumProgress[ck] || { stagesCleared: {}, bossDefeated: false, bestBossAccuracy: 0 };
        merged.study.curriculumProgress[ck] = {
          stagesCleared: Object.assign({}, rProg.stagesCleared || {}, lProg.stagesCleared || {}),
          bossDefeated: Boolean(lProg.bossDefeated || rProg.bossDefeated),
          bestBossAccuracy: maxNum(lProg.bestBossAccuracy, rProg.bestBossAccuracy),
          updatedAt: maxNum(lProg.updatedAt, rProg.updatedAt)
        };
      }
    }

    if (remoteP.dreamCity) {
      merged.dreamCity = merged.dreamCity || { cityName: '星光梦想城', districtUpgrades: {}, decorations: [], claimedMilestones: {}, lastVisitedAt: 0 };
      merged.dreamCity.claimedMilestones = Object.assign({}, remoteP.dreamCity.claimedMilestones || {}, merged.dreamCity.claimedMilestones || {});
      merged.dreamCity.districtUpgrades = merged.dreamCity.districtUpgrades || {};
      for (const [did, lvl] of Object.entries(remoteP.dreamCity.districtUpgrades || {})) {
        merged.dreamCity.districtUpgrades[did] = maxNum(merged.dreamCity.districtUpgrades[did], lvl);
      }
      if ((!merged.dreamCity.decorations || merged.dreamCity.decorations.length === 0) && Array.isArray(remoteP.dreamCity.decorations)) {
        merged.dreamCity.decorations = cloneDeep(remoteP.dreamCity.decorations);
      }
    }

    if (remoteP.aiPet) {
      merged.aiPet = merged.aiPet || {};
      merged.aiPet.level = maxNum(merged.aiPet.level, remoteP.aiPet.level);
      merged.aiPet.exp = maxNum(merged.aiPet.exp, remoteP.aiPet.exp);
      merged.aiPet.form = maxNum(merged.aiPet.form, remoteP.aiPet.form);
      merged.aiPet.skills = mergeArraysUnique(merged.aiPet.skills, remoteP.aiPet.skills);
      merged.aiPet.interactionsCount = maxNum(merged.aiPet.interactionsCount, remoteP.aiPet.interactionsCount);
      // 家长隐私授权保留本机状态，绝不静默同步开启
      merged.aiPet.parentAiChatConsent = Boolean(localP.aiPet && localP.aiPet.parentAiChatConsent);
      merged.aiPet.parentCloudSpeechConsent = Boolean(localP.aiPet && localP.aiPet.parentCloudSpeechConsent);
    }

    if (remoteP.openWorld3d) {
      merged.openWorld3d = merged.openWorld3d || { discoveredLandmarks: ['central-star-plaza'], completedQuests: {}, npcTalked: [], claimedRewards: {} };
      merged.openWorld3d.discoveredLandmarks = mergeArraysUnique(merged.openWorld3d.discoveredLandmarks, remoteP.openWorld3d.discoveredLandmarks);
      merged.openWorld3d.npcTalked = mergeArraysUnique(merged.openWorld3d.npcTalked, remoteP.openWorld3d.npcTalked);
      merged.openWorld3d.completedQuests = Object.assign({}, remoteP.openWorld3d.completedQuests || {}, merged.openWorld3d.completedQuests || {});
      merged.openWorld3d.claimedRewards = Object.assign({}, remoteP.openWorld3d.claimedRewards || {}, merged.openWorld3d.claimedRewards || {});
    }

    if (isPlainObject(remoteP.onboardingDone)) {
      merged.onboardingDone = Object.assign({}, remoteP.onboardingDone, merged.onboardingDone || {});
    }

    if (Array.isArray(remoteP.favorites)) {
      merged.favorites = mergeArraysUnique(merged.favorites, remoteP.favorites);
    }
    if (Array.isArray(remoteP.interests)) {
      merged.interests = mergeArraysUnique(merged.interests, remoteP.interests);
    }
    if (!merged.age && remoteP.age) {
      merged.age = remoteP.age;
    }
    if (isPlainObject(remoteP.checkpoints)) {
      merged.checkpoints = isPlainObject(merged.checkpoints) ? merged.checkpoints : {};
      for (const [cid, rcp] of Object.entries(remoteP.checkpoints)) {
        if (!isPlainObject(rcp)) continue;
        const lcp = merged.checkpoints[cid];
        const rTs = Number(rcp.updatedAt) || Number(rcp.clearedAt) || 0;
        const lTs = Number(lcp?.updatedAt) || Number(lcp?.clearedAt) || 0;
        if (!lcp || rTs > lTs) {
          merged.checkpoints[cid] = stripSensitiveData(cloneDeep(rcp));
        }
      }
    }
    if (isPlainObject(remoteP.phoneDailyChallenge)) {
      const ld = String(merged.phoneDailyChallenge?.date || '');
      const rd = String(remoteP.phoneDailyChallenge.date || '');
      if (rd > ld) {
        merged.phoneDailyChallenge = cloneDeep(remoteP.phoneDailyChallenge);
      } else if (rd && rd === ld) {
        merged.phoneDailyChallenge = {
          date: rd,
          completed: Boolean(merged.phoneDailyChallenge?.completed || remoteP.phoneDailyChallenge.completed),
          score: maxNum(merged.phoneDailyChallenge?.score, remoteP.phoneDailyChallenge.score),
          total: maxNum(merged.phoneDailyChallenge?.total, remoteP.phoneDailyChallenge.total) || 5
        };
      }
    }
    if (isPlainObject(remoteP.familyCoopStats)) {
      merged.familyCoopStats = {
        matches: maxNum(merged.familyCoopStats?.matches, remoteP.familyCoopStats.matches),
        coopWins: maxNum(merged.familyCoopStats?.coopWins, remoteP.familyCoopStats.coopWins),
        bestCombo: maxNum(merged.familyCoopStats?.bestCombo, remoteP.familyCoopStats.bestCombo)
      };
    }
    if (isPlainObject(remoteP.claimedUniversalRewards)) {
      merged.claimedUniversalRewards = Object.assign({}, remoteP.claimedUniversalRewards, merged.claimedUniversalRewards || {});
    }
    if (isPlainObject(remoteP.lastPlayedGame)) {
      if (!merged.lastPlayedGame || (Number(remoteP.lastPlayedGame.playedAt) || 0) > (Number(merged.lastPlayedGame.playedAt) || 0)) {
        merged.lastPlayedGame = cloneDeep(remoteP.lastPlayedGame);
      }
    }

    return merged;
  }

  // 合并两份完整 PlayLearnBackup 快照（修复空/null 覆盖与 profileSaves 整档覆盖问题）
  function mergeBackupSnapshots(localSnap, remoteSnap) {
    if (!localSnap) return remoteSnap ? stripSensitiveData(cloneDeep(remoteSnap)) : null;
    if (!remoteSnap) return stripSensitiveData(cloneDeep(localSnap));
    const ld = localSnap.data || {};
    const rd = remoteSnap.data || {};
    const mergedData = {};

    // 1. 逐款游戏合并默认档案存档：绝不让新设备的 null 覆盖远端已有游戏进度！
    for (const field of GAME_FIELDS) {
      mergedData[field] = mergeGameSave(field, ld[field], rd[field]);
    }

    // 2. 自定义题库与默认档案统一学习数据合并
    mergedData.customQuestions = mergeQuestionsByIdOrPrompt(ld.customQuestions, rd.customQuestions);
    mergedData.profile = mergeProfiles(ld.profile, rd.profile);

    // 3. 合并多小玩家元数据
    const lp = (ld.profilesMeta && Array.isArray(ld.profilesMeta.profiles)) ? ld.profilesMeta.profiles : [];
    const rp = (rd.profilesMeta && Array.isArray(rd.profilesMeta.profiles)) ? rd.profilesMeta.profiles : [];
    if (lp.length > 0 || rp.length > 0) {
      const pMap = new Map();
      for (const p of rp.concat(lp)) {
        if (p && p.id) pMap.set(p.id, p);
      }
      mergedData.profilesMeta = {
        activeId: (ld.profilesMeta && ld.profilesMeta.activeId) || (rd.profilesMeta && rd.profilesMeta.activeId) || 'default',
        parentLock: Boolean((ld.profilesMeta && ld.profilesMeta.parentLock) || (rd.profilesMeta && rd.profilesMeta.parentLock)),
        profiles: Array.from(pMap.values()).slice(0, 4)
      };
    } else {
      mergedData.profilesMeta = null;
    }

    // 4. 合并非默认小玩家档案（extraProfiles）
    mergedData.extraProfiles = {};
    const extraIds = mergeArraysUnique(Object.keys(ld.extraProfiles || {}), Object.keys(rd.extraProfiles || {}));
    for (const pid of extraIds) {
      mergedData.extraProfiles[pid] = mergeProfiles(ld.extraProfiles?.[pid], rd.extraProfiles?.[pid]);
    }

    // 5. 逐档案、逐游戏合并 profileSaves（绝不整档覆盖！）
    mergedData.profileSaves = {};
    const savePids = mergeArraysUnique(Object.keys(ld.profileSaves || {}), Object.keys(rd.profileSaves || {}));
    for (const pid of savePids) {
      const lSaves = isPlainObject(ld.profileSaves?.[pid]) ? ld.profileSaves[pid] : {};
      const rSaves = isPlainObject(rd.profileSaves?.[pid]) ? rd.profileSaves[pid] : {};
      const combined = {};
      let anyNonNull = false;
      for (const field of GAME_FIELDS) {
        const res = mergeGameSave(field, lSaves[field], rSaves[field]);
        combined[field] = res;
        if (res) anyNonNull = true;
      }
      if (anyNonNull) mergedData.profileSaves[pid] = combined;
    }

    return stripSensitiveData({
      app: 'PlayLearn',
      schemaVersion: Backup.SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: mergedData
    });
  }

  function applySnapshotSafely(storage, snapshot) {
    globalApplyingDepth += 1;
    try {
      Backup.importBackup(storage, snapshot, { mode: 'replace' });
    } finally {
      globalApplyingDepth = Math.max(0, globalApplyingDepth - 1);
    }
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('playlearn:sync-applied', { detail: { at: Date.now() } }));
      } catch (_) {}
    }
  }

  async function registerFamily(storage, { serverUrl, action = 'create', familyCode = '', passcode, deviceName = '本机设备', fetchImpl } = {}) {
    const fetcher = fetchImpl || (typeof fetch === 'function' ? fetch : null);
    if (!fetcher) return { ok: false, error: '当前环境不支持网络请求' };
    const cfg = loadConfig(storage);
    const base = String(serverUrl || cfg.serverUrl || '').trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(base)) return { ok: false, error: '请先填写自托管同步服务器地址（如 http://192.168.1.10:8790）' };

    try {
      const resp = await fetcher(`${base}/api/sync/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, familyCode, passcode, deviceId: cfg.deviceId })
      });
      const json = await resp.json();
      if (!resp.ok || !json.ok) return { ok: false, error: json.error || `HTTP ${resp.status}` };
      const saved = saveConfig(storage, {
        serverUrl: base,
        familyCode: json.familyCode,
        token: json.token,
        deviceName,
        lastRevision: action === 'join' ? 0 : (Number(json.revision) || 0),
        lastSyncedDigest: ''
      });
      return { ok: true, config: saved, revision: json.revision };
    } catch (err) {
      return { ok: false, offline: true, error: `无法连接同步服务器：${err && err.message ? err.message : String(err)}` };
    }
  }

  async function runSyncOnce(storage, { strategy = 'smart-merge', reason = 'manual', fetchImpl } = {}) {
    const fetcher = fetchImpl || (typeof fetch === 'function' ? fetch : null);
    if (!fetcher) return { ok: false, error: '当前环境不支持网络请求' };
    const cfg = loadConfig(storage);
    if (!cfg.parentConsent) {
      return { ok: false, blockedByConsent: true, error: '多设备云端/局域网存档同步需先由家长勾选授权同意！' };
    }
    if (!cfg.serverUrl || !cfg.token) {
      return { ok: false, error: '尚未连接家庭同步空间，请先创建或加入家庭码！' };
    }

    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.token}`
    };

    try {
      const initialSnap = stripSensitiveData(Backup.exportBackup(storage));
      const initialDigest = computeDataDigest(initialSnap);
      const pendingOffline = hasPendingOfflinePush(storage);
      const localChangedSinceSync = !cfg.lastSyncedDigest || initialDigest !== cfg.lastSyncedDigest || pendingOffline;

      // 情况 A：新设备首次同步（lastRevision === 0）或本机无新变化（例如刚打开大厅/切回前台）-> 先拉取远端！
      if (cfg.lastRevision === 0 || !localChangedSinceSync) {
        const pullResp = await fetcher(`${cfg.serverUrl}/api/sync/pull`, { method: 'GET', headers });
        const pullJson = await pullResp.json();
        if (!pullResp.ok || !pullJson.ok) return { ok: false, error: pullJson.error || `HTTP ${pullResp.status}` };

        const remoteRev = Number(pullJson.revision) || 0;
        const remoteSnap = pullJson.snapshot ? stripSensitiveData(pullJson.snapshot) : null;

        // 远端版本没变，且本机也没有本地变更 -> 零推送直接返回 noop，避免无变化反复推送
        if (remoteRev === cfg.lastRevision && !localChangedSinceSync && remoteRev > 0) {
          return { ok: true, action: 'noop', revision: remoteRev };
        }

        if (remoteSnap && remoteRev > 0) {
          // 合并前再次读取最新本地数据，避免网络往返期间玩家的并发写入被丢弃！
          const freshLocal = stripSensitiveData(Backup.exportBackup(storage));
          const remoteDigest = computeDataDigest(remoteSnap);
          const resolved = strategy === 'keep-remote'
            ? remoteSnap
            : (strategy === 'keep-local' ? freshLocal : mergeBackupSnapshots(freshLocal, remoteSnap));
          const resolvedDigest = computeDataDigest(resolved);

          if (computeDataDigest(freshLocal) !== resolvedDigest) {
            applySnapshotSafely(storage, resolved);
          }

          // 若合并结果与远端语义一致（例如新设备刚加入拉取，或本机无新增改动），只更新本地版本与摘要不重复推回！
          if (resolvedDigest === remoteDigest || strategy === 'keep-remote') {
            clearPendingOfflinePush(storage);
            const postDigest = computeDataDigest(Backup.exportBackup(storage));
            saveConfig(storage, {
              lastRevision: remoteRev,
              lastSyncedAt: pullJson.updatedAt || new Date().toISOString(),
              lastSyncedDigest: postDigest
            });
            return { ok: true, action: 'pulled', revision: remoteRev, changed: computeDataDigest(freshLocal) !== resolvedDigest };
          }

          // 本地有新增内容且与远端合并后产生新快照 -> 以 remoteRev 为基准推回
          const pushResp = await fetcher(`${cfg.serverUrl}/api/sync/push`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ baseRevision: remoteRev, deviceId: cfg.deviceId, snapshot: resolved })
          });
          const pushJson = await pushResp.json();
          if (!pushResp.ok || !pushJson.ok) return { ok: false, error: pushJson.error || `HTTP ${pushResp.status}` };
          clearPendingOfflinePush(storage);
          saveConfig(storage, {
            lastRevision: pushJson.revision,
            lastSyncedAt: pushJson.updatedAt,
            lastSyncedDigest: resolvedDigest
          });
          return { ok: true, action: 'merged-and-pushed', revision: pushJson.revision };
        }
        // 如果远端尚为空（remoteRev === 0），继续往下首次推送本地数据
      }

      // 情况 B：本机有新变更 -> 带乐观锁 baseRevision 推送
      const snapToPush = stripSensitiveData(Backup.exportBackup(storage));
      const pushDigest = computeDataDigest(snapToPush);
      const pushResp = await fetcher(`${cfg.serverUrl}/api/sync/push`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ baseRevision: cfg.lastRevision, deviceId: cfg.deviceId, snapshot: snapToPush })
      });
      const pushJson = await pushResp.json();

      if (pushResp.status === 409 && pushJson.conflict) {
        // 发生跨设备并发冲突：重新读取此刻最新本地数据 + 远端数据，智能合并，绝不丢并发写入！
        const freshLocal = stripSensitiveData(Backup.exportBackup(storage));
        const remoteSnap = pushJson.remoteSnapshot ? stripSensitiveData(pushJson.remoteSnapshot) : null;
        const resolvedSnap = strategy === 'keep-remote'
          ? remoteSnap
          : (strategy === 'keep-local' ? freshLocal : mergeBackupSnapshots(freshLocal, remoteSnap));
        const resolvedDigest = computeDataDigest(resolvedSnap);
        applySnapshotSafely(storage, resolvedSnap);

        if (remoteSnap && resolvedDigest === computeDataDigest(remoteSnap)) {
          clearPendingOfflinePush(storage);
          saveConfig(storage, {
            lastRevision: pushJson.serverRevision,
            lastSyncedAt: pushJson.updatedAt || new Date().toISOString(),
            lastSyncedDigest: resolvedDigest
          });
          return { ok: true, action: 'conflict-resolved-pull', conflict: true, revision: pushJson.serverRevision };
        }

        const retryResp = await fetcher(`${cfg.serverUrl}/api/sync/push`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ baseRevision: pushJson.serverRevision, deviceId: cfg.deviceId, snapshot: resolvedSnap })
        });
        const retryJson = await retryResp.json();
        if (!retryResp.ok || !retryJson.ok) return { ok: false, error: retryJson.error || `HTTP ${retryResp.status}` };
        clearPendingOfflinePush(storage);
        saveConfig(storage, {
          lastRevision: retryJson.revision,
          lastSyncedAt: retryJson.updatedAt,
          lastSyncedDigest: resolvedDigest
        });
        return { ok: true, action: 'conflict-resolved', conflict: true, revision: retryJson.revision };
      }

      if (!pushResp.ok || !pushJson.ok) {
        return { ok: false, error: pushJson.error || `HTTP ${pushResp.status}` };
      }
      clearPendingOfflinePush(storage);
      saveConfig(storage, {
        lastRevision: pushJson.revision,
        lastSyncedAt: pushJson.updatedAt,
        lastSyncedDigest: pushDigest
      });
      return { ok: true, action: 'pushed', revision: pushJson.revision, reason };
    } catch (err) {
      markPendingOfflinePush(storage, err && err.message ? err.message : 'network-error');
      return { ok: false, offline: true, queuedOffline: true, error: '当前处于离线状态，进度已安全保存在本机并加入待同步队列，联网后可自动恢复同步！' };
    }
  }

  // 单飞串行化调度：避免并发请求竞争与丢失同步期间的新写入
  function syncNow(storage, opts) {
    const rt = getRuntime(storage);
    const options = opts || {};
    if (rt.inFlight) {
      rt.followUp = true;
      return rt.inFlight.then(() => {
        if (!rt.followUp) return { ok: true, action: 'coalesced' };
        rt.followUp = false;
        return syncNow(storage, options);
      });
    }
    const p = runSyncOnce(storage, options).finally(() => {
      rt.inFlight = null;
      if (rt.followUp && isAutoSyncReady(storage)) {
        rt.followUp = false;
        scheduleAutoSync(storage, { delayMs: 250, reason: 'follow-up', fetchImpl: options.fetchImpl });
      }
    });
    rt.inFlight = p;
    return p;
  }

  function scheduleAutoSync(storage, opts) {
    const o = opts || {};
    if (!isAutoSyncReady(storage)) return false;
    const rt = getRuntime(storage);
    if (rt.debounceTimer) clearTimeout(rt.debounceTimer);
    const delayMs = Number.isFinite(Number(o.delayMs)) ? Math.max(0, Number(o.delayMs)) : 350;
    rt.debounceTimer = setTimeout(() => {
      rt.debounceTimer = null;
      if (!isAutoSyncReady(storage)) return;
      syncNow(storage, { strategy: 'smart-merge', reason: o.reason || 'auto', fetchImpl: o.fetchImpl });
    }, delayMs);
    return true;
  }

  function attachAutoSync(win) {
    if (!win || win.__playlearnAutoSyncAttached) return false;
    const storage = win.localStorage;
    if (!storage) return false;
    win.__playlearnAutoSyncAttached = true;

    // 1. 监听真实游戏与学习档案保存（通过安全包裹 Storage.prototype.setItem，带防重入锁）
    try {
      const proto = Object.getPrototypeOf(storage);
      if (proto && typeof proto.setItem === 'function' && !proto.__playlearnWrapped) {
        const origSetItem = proto.setItem;
        proto.setItem = function (key, value) {
          const prev = this === storage ? this.getItem(key) : null;
          const res = origSetItem.call(this, key, value);
          if (this === storage && globalApplyingDepth === 0 && isTrackedDataKey(String(key)) && prev !== String(value)) {
            if (isAutoSyncReady(storage)) {
              const cfg = loadConfig(storage);
              const curDigest = computeDataDigest(Backup.exportBackup(storage));
              if (!cfg.lastSyncedDigest || curDigest !== cfg.lastSyncedDigest) {
                scheduleAutoSync(storage, { delayMs: 400, reason: 'local-save' });
              }
            }
          }
          return res;
        };
        proto.__playlearnWrapped = true;
      }
    } catch (_) {}

    // 2. 页面首次打开（大厅或任意游戏）自动拉取/补传
    if (isAutoSyncReady(storage)) {
      scheduleAutoSync(storage, { delayMs: 120, reason: 'page-open' });
    }

    // 3. 切回前台 / bfcache 恢复 / 断网重连自动同步
    if (typeof win.addEventListener === 'function') {
      win.addEventListener('online', () => {
        if (isAutoSyncReady(storage)) {
          scheduleAutoSync(storage, { delayMs: 150, reason: 'online-reconnect' });
        }
      });
      win.addEventListener('pageshow', ev => {
        if (ev && ev.persisted && isAutoSyncReady(storage)) {
          scheduleAutoSync(storage, { delayMs: 150, reason: 'pageshow' });
        }
      });
    }
    if (win.document && typeof win.document.addEventListener === 'function') {
      win.document.addEventListener('visibilitychange', () => {
        if (win.document.visibilityState === 'visible' && isAutoSyncReady(storage)) {
          scheduleAutoSync(storage, { delayMs: 150, reason: 'foreground' });
        }
      });
    }
    return true;
  }

  function summarizeProfileSnapshot(p) {
    if (!isPlainObject(p)) {
      return { totalAnswered: 0, coins: 0, xp: 0, lastGame: null, checkpointsCount: 0 };
    }
    const totalAnswered = ['chinese', 'math', 'english', 'science']
      .reduce((sum, s) => sum + (Number(p.stats?.[s]?.total) || 0), 0);
    return {
      totalAnswered,
      coins: Number(p.islandHome?.coins) || 0,
      xp: Number(p.growth?.xp) || 0,
      lastGame: p.lastPlayedGame ? { id: p.lastPlayedGame.id, name: p.lastPlayedGame.name, href: p.lastPlayedGame.href, playedAt: p.lastPlayedGame.playedAt || 0 } : null,
      checkpointsCount: isPlainObject(p.checkpoints) ? Object.keys(p.checkpoints).length : 0
    };
  }

  function buildRelayPackage(storage, opts) {
    const o = opts || {};
    const cfg = loadConfig(storage);
    const snapshot = stripSensitiveData(Backup.exportBackup(storage));
    const metaProfiles = snapshot.data?.profilesMeta?.profiles || [{ id: 'default', name: '小队长', avatar: '🧢' }];
    const activeId = snapshot.data?.profilesMeta?.activeId || 'default';
    const activeMeta = metaProfiles.find(p => p.id === activeId) || metaProfiles[0] || { id: 'default', name: '小队长' };
    const activeProfileData = activeId === 'default'
      ? snapshot.data?.profile
      : snapshot.data?.extraProfiles?.[activeId];
    const checkpoints = isPlainObject(activeProfileData?.checkpoints)
      ? Object.values(activeProfileData.checkpoints)
          .filter(cp => cp && !cp.cleared && cp.gameId !== 'family-sync')
          .sort((a, b) => {
            if (Boolean(b.resumable) !== Boolean(a.resumable)) return b.resumable ? 1 : -1;
            return (b.updatedAt || 0) - (a.updatedAt || 0);
          })
      : [];
    const latestCheckpoint = checkpoints[0] || null;
    const deviceMode = o.deviceMode || (typeof window !== 'undefined' && window.PlayLearnDevice ? window.PlayLearnDevice.getDeviceState(storage).mode : 'desktop');

    return {
      app: 'PlayLearnRelay',
      schemaVersion: 1,
      createdAt: new Date().toISOString(),
      digest: computeDataDigest(snapshot),
      relayMeta: {
        deviceId: cfg.deviceId,
        deviceName: String(o.deviceName || cfg.deviceName || '本机设备').slice(0, 28),
        deviceMode,
        activeProfileId: activeId,
        activeProfileName: activeMeta.name || '小队长',
        lastGame: latestCheckpoint
          ? {
              id: latestCheckpoint.gameId,
              name: latestCheckpoint.name,
              href: latestCheckpoint.href,
              summary: latestCheckpoint.summary,
              kind: latestCheckpoint.kind || 'recent',
              resumable: Boolean(latestCheckpoint.resumable)
            }
          : (activeProfileData?.lastPlayedGame
            ? {
                id: activeProfileData.lastPlayedGame.id,
                name: activeProfileData.lastPlayedGame.name,
                href: activeProfileData.lastPlayedGame.href,
                summary: '最近打开 · 返回游戏',
                kind: 'recent',
                resumable: false
              }
            : null)
      },
      snapshot
    };
  }

  function parseRelayPackage(input) {
    let raw = input;
    if (typeof raw === 'string') {
      raw = safeParse(raw);
    }
    if (!isPlainObject(raw)) {
      return { ok: false, error: '接力包不是有效的 JSON 格式' };
    }
    if (raw.app === 'PlayLearnRelay' && isPlainObject(raw.snapshot) && raw.snapshot.app === 'PlayLearn') {
      return {
        ok: true,
        relayMeta: isPlainObject(raw.relayMeta) ? raw.relayMeta : {},
        snapshot: stripSensitiveData(raw.snapshot),
        createdAt: raw.createdAt || raw.snapshot.exportedAt || ''
      };
    }
    if (raw.app === 'PlayLearn' && isPlainObject(raw.data)) {
      return {
        ok: true,
        relayMeta: {
          deviceName: '备份文件',
          activeProfileId: raw.data.profilesMeta?.activeId || 'default'
        },
        snapshot: stripSensitiveData(raw),
        createdAt: raw.exportedAt || ''
      };
    }
    return { ok: false, error: '未识别的 PlayLearn 存档接力包' };
  }

  function inspectConflict(localSnap, remoteSnap) {
    const ld = (localSnap && localSnap.data) || {};
    const rd = (remoteSnap && remoteSnap.data) || {};
    const localDigest = computeDataDigest(localSnap || {});
    const remoteDigest = computeDataDigest(remoteSnap || {});

    const nameMap = new Map();
    for (const p of (rd.profilesMeta?.profiles || [])) if (p && p.id) nameMap.set(p.id, p.name || p.id);
    for (const p of (ld.profilesMeta?.profiles || [])) if (p && p.id) nameMap.set(p.id, p.name || p.id);

    const allProfileIds = mergeArraysUnique(
      ['default'].concat(Object.keys(ld.extraProfiles || {})),
      ['default'].concat(Object.keys(rd.extraProfiles || {}))
    );

    const profiles = allProfileIds.map(pid => {
      const lp = pid === 'default' ? ld.profile : ld.extraProfiles?.[pid];
      const rp = pid === 'default' ? rd.profile : rd.extraProfiles?.[pid];
      const lSum = summarizeProfileSnapshot(lp);
      const rSum = summarizeProfileSnapshot(rp);
      const lDig = computeDataDigest(lp || {});
      const rDig = computeDataDigest(rp || {});
      const bothHaveData = lSum.totalAnswered > 0 && rSum.totalAnswered > 0;
      const diverged = lDig !== rDig;
      return {
        profileId: pid,
        name: nameMap.get(pid) || (pid === 'default' ? '小队长' : pid),
        local: lSum,
        remote: rSum,
        diverged,
        needsAttention: diverged && bothHaveData
      };
    });

    const divergentGames = [];
    for (const field of GAME_FIELDS) {
      if (ld[field] && rd[field] && computeDataDigest(ld[field]) !== computeDataDigest(rd[field])) {
        divergentGames.push(field);
      }
    }

    return {
      identical: localDigest === remoteDigest,
      hasConflict: profiles.some(p => p.needsAttention) || divergentGames.length > 0,
      localDigest,
      remoteDigest,
      profiles,
      divergentGames
    };
  }

  function applyRelayResolution(storage, incomingSnap, opts) {
    const o = opts || {};
    const strategy = o.strategy || 'smart-merge';
    const localSnap = stripSensitiveData(Backup.exportBackup(storage));
    const remoteSnap = stripSensitiveData(cloneDeep(incomingSnap));
    let resolved;

    if (strategy === 'keep-local') {
      resolved = localSnap;
    } else if (strategy === 'keep-remote') {
      resolved = remoteSnap;
    } else if (strategy === 'per-profile' && isPlainObject(o.profileChoices)) {
      resolved = mergeBackupSnapshots(localSnap, remoteSnap);
      const choices = o.profileChoices;
      const ld = localSnap.data || {};
      const rd = remoteSnap.data || {};
      for (const [pid, choice] of Object.entries(choices)) {
        if (choice === 'local') {
          if (pid === 'default') {
            resolved.data.profile = cloneDeep(ld.profile);
            for (const f of GAME_FIELDS) resolved.data[f] = cloneDeep(ld[f] || null);
          } else {
            if (ld.extraProfiles?.[pid]) resolved.data.extraProfiles[pid] = cloneDeep(ld.extraProfiles[pid]);
            if (ld.profileSaves?.[pid]) resolved.data.profileSaves[pid] = cloneDeep(ld.profileSaves[pid]);
          }
        } else if (choice === 'remote') {
          if (pid === 'default') {
            resolved.data.profile = cloneDeep(rd.profile);
            for (const f of GAME_FIELDS) resolved.data[f] = cloneDeep(rd[f] || null);
          } else {
            if (rd.extraProfiles?.[pid]) resolved.data.extraProfiles[pid] = cloneDeep(rd.extraProfiles[pid]);
            if (rd.profileSaves?.[pid]) resolved.data.profileSaves[pid] = cloneDeep(rd.profileSaves[pid]);
          }
        }
      }
    } else {
      resolved = mergeBackupSnapshots(localSnap, remoteSnap);
    }

    // 保留本机当前活跃档案或按选项切换，绝不混写多档案数据
    if (o.preserveActiveProfile && localSnap.data?.profilesMeta?.activeId && resolved.data?.profilesMeta) {
      const ids = (resolved.data.profilesMeta.profiles || []).map(p => p.id);
      if (ids.includes(localSnap.data.profilesMeta.activeId)) {
        resolved.data.profilesMeta.activeId = localSnap.data.profilesMeta.activeId;
      }
    }

    applySnapshotSafely(storage, resolved);
    if (o.relayMeta && storage && typeof storage.setItem === 'function') {
      try {
        storage.setItem(RELAY_STATE_KEY, JSON.stringify({
          fromDevice: o.relayMeta.deviceName || '另一台设备',
          fromMode: o.relayMeta.deviceMode || '',
          activeProfileId: o.relayMeta.activeProfileId || 'default',
          activeProfileName: o.relayMeta.activeProfileName || '小队长',
          lastGame: o.relayMeta.lastGame || null,
          appliedAt: Date.now(),
          strategy
        }));
      } catch (_) {}
    }
    return { ok: true, strategy, snapshot: resolved, digest: computeDataDigest(resolved) };
  }

  function getLastRelayState(storage) {
    if (!storage || typeof storage.getItem !== 'function') return null;
    return safeParse(storage.getItem(RELAY_STATE_KEY));
  }

  return {
    SYNC_CONFIG_KEY,
    SYNC_PENDING_KEY,
    RELAY_STATE_KEY,
    GAME_FIELDS,
    isTrackedDataKey,
    stripSensitiveData,
    computeDataDigest,
    loadConfig,
    saveConfig,
    isAutoSyncReady,
    hasPendingOfflinePush,
    markPendingOfflinePush,
    clearPendingOfflinePush,
    mergeGameSave,
    mergeBackupSnapshots,
    buildRelayPackage,
    parseRelayPackage,
    inspectConflict,
    applyRelayResolution,
    getLastRelayState,
    registerFamily,
    syncNow,
    scheduleAutoSync,
    attachAutoSync
  };
});
