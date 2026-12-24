/* PlayLearn · 存档与自定义题库备份/恢复（零外部依赖，兼容 V1.0 与 V1.1 统一档案） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlayLearnBackup = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const SCHEMA_VERSION = 1;
  const VALID_SUBJECTS = new Set(['chinese', 'math', 'english', 'science']);
  const STORAGE_KEYS = {
    blockAcademy: 'playlearn-block-save-v1',
    islandAdventure: 'playlearn-island-save-v1',
    spiritAutochess: 'playlearn-autochess-save-v1',
    customQuestions: 'island-adventure-custom-questions-v1',
    profile: 'playlearn-profile-v1',
    profilesMeta: 'playlearn-profiles-meta-v1'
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

  function isValidQuestion(q) {
    if (!isPlainObject(q)) return false;
    if (!VALID_SUBJECTS.has(q.subject)) return false;
    if (typeof q.prompt !== 'string' || !q.prompt.trim()) return false;
    if (!Array.isArray(q.options) || q.options.length < 2) return false;
    if (!q.options.every(opt => typeof opt === 'string' && opt.trim().length > 0)) return false;
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) return false;
    return true;
  }

  function mergeQuestions(existing, incoming) {
    const result = [];
    const seenIds = new Set();
    const seenPrompts = new Set();
    let added = 0;

    for (const q of existing) {
      if (!isValidQuestion(q)) continue;
      const key = `${q.subject}::${q.prompt.trim()}`;
      if (q.id) seenIds.add(q.id);
      seenPrompts.add(key);
      result.push(q);
    }

    for (const q of incoming) {
      if (!isValidQuestion(q)) continue;
      const key = `${q.subject}::${q.prompt.trim()}`;
      if ((q.id && seenIds.has(q.id)) || seenPrompts.has(key)) continue;
      if (q.id) seenIds.add(q.id);
      seenPrompts.add(key);
      result.push(q);
      added += 1;
    }

    return { merged: result, added };
  }

  function readStorageData(storage) {
    if (!storage || typeof storage.getItem !== 'function') {
      return { blockAcademy: null, islandAdventure: null, spiritAutochess: null, customQuestions: [], profile: null };
    }
    const blockRaw = safeParse(storage.getItem(STORAGE_KEYS.blockAcademy));
    const islandRaw = safeParse(storage.getItem(STORAGE_KEYS.islandAdventure));
    const autochessRaw = safeParse(storage.getItem(STORAGE_KEYS.spiritAutochess));
    const customRaw = safeParse(storage.getItem(STORAGE_KEYS.customQuestions));
    const profileRaw = safeParse(storage.getItem(STORAGE_KEYS.profile));
    const profilesMeta = safeParse(storage.getItem(STORAGE_KEYS.profilesMeta));
    const extraProfiles = {};
    if (isPlainObject(profilesMeta) && Array.isArray(profilesMeta.profiles)) {
      for (const p of profilesMeta.profiles) {
        if (p && p.id && p.id !== 'default') {
          const parsed = safeParse(storage.getItem(`${STORAGE_KEYS.profile}::${p.id}`));
          if (isPlainObject(parsed)) extraProfiles[p.id] = parsed;
        }
      }
    }

    const profileCustom = isPlainObject(profileRaw) && Array.isArray(profileRaw.customQuestions)
      ? profileRaw.customQuestions.filter(isValidQuestion)
      : [];
    const legacyCustom = Array.isArray(customRaw) ? customRaw.filter(isValidQuestion) : [];
    const customQuestions = mergeQuestions(profileCustom, legacyCustom).merged;

    return {
      blockAcademy: isPlainObject(blockRaw) ? blockRaw : null,
      islandAdventure: isPlainObject(islandRaw) ? islandRaw : null,
      spiritAutochess: isPlainObject(autochessRaw) ? autochessRaw : null,
      customQuestions,
      profile: isPlainObject(profileRaw) ? profileRaw : null,
      profilesMeta: isPlainObject(profilesMeta) ? profilesMeta : null,
      extraProfiles
    };
  }

  function getBackupSummary(storage) {
    const data = readStorageData(storage);
    let blockSummary = '暂无存档';
    if (data.blockAcademy) {
      const chapter = Number(data.blockAcademy.chapter) || 1;
      const night = Number(data.blockAcademy.night) || 1;
      blockSummary = `第 ${chapter} 章 · 第 ${night} 夜`;
    }

    let islandSummary = '暂无存档';
    if (data.islandAdventure) {
      const round = Number(data.islandAdventure.round) || 1;
      const badges = Array.isArray(data.islandAdventure.badges) ? data.islandAdventure.badges.length : 0;
      islandSummary = `第 ${round} 回合 · ${badges} 枚徽章`;
    }

    let autochessSummary = '暂无存档';
    if (data.spiritAutochess) {
      const round = Number(data.spiritAutochess.round) || 1;
      const lives = Number(data.spiritAutochess.lives) || 0;
      autochessSummary = `第 ${round} 关 · ❤️ ${lives}`;
    }

    return {
      hasBlockAcademy: Boolean(data.blockAcademy),
      hasIslandAdventure: Boolean(data.islandAdventure),
      hasSpiritAutochess: Boolean(data.spiritAutochess),
      blockSummary,
      islandSummary,
      autochessSummary,
      customQuestionCount: data.customQuestions.length
    };
  }

  function exportBackup(storage, now) {
    const date = now instanceof Date ? now : new Date();
    return {
      app: 'PlayLearn',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: date.toISOString(),
      data: readStorageData(storage)
    };
  }

  function validateBackup(input) {
    let payload = input;
    if (typeof input === 'string') {
      try {
        payload = JSON.parse(input);
      } catch (_) {
        throw new Error('文件不是有效的 JSON 格式');
      }
    }
    if (!isPlainObject(payload)) {
      throw new Error('备份文件内容格式不正确');
    }
    if (payload.app !== 'PlayLearn') {
      throw new Error('这不是 PlayLearn 导出的备份文件');
    }
    if (payload.schemaVersion !== SCHEMA_VERSION) {
      throw new Error(`不支持的备份版本：${String(payload.schemaVersion)}`);
    }
    if (!isPlainObject(payload.data)) {
      throw new Error('备份文件缺少 data 字段');
    }

    const {
      blockAcademy = null,
      islandAdventure = null,
      spiritAutochess = null,
      customQuestions = [],
      profile = null,
      profilesMeta = null,
      extraProfiles = {}
    } = payload.data;

    if (blockAcademy !== null && !isPlainObject(blockAcademy)) {
      throw new Error('方块学园存档格式无效');
    }
    if (islandAdventure !== null && !isPlainObject(islandAdventure)) {
      throw new Error('精灵岛冒险存档格式无效');
    }
    if (spiritAutochess !== null && !isPlainObject(spiritAutochess)) {
      throw new Error('精灵自走棋存档格式无效');
    }
    if (profile !== null && !isPlainObject(profile)) {
      throw new Error('统一学习档案格式无效');
    }
    if (!Array.isArray(customQuestions) || !customQuestions.every(isValidQuestion)) {
      throw new Error('自定义题库格式无效，请检查题干、选项和答案');
    }

    const profileCustom = profile && Array.isArray(profile.customQuestions)
      ? profile.customQuestions.filter(isValidQuestion)
      : [];
    const mergedCustom = mergeQuestions(customQuestions, profileCustom).merged;

    return {
      app: 'PlayLearn',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: typeof payload.exportedAt === 'string' ? payload.exportedAt : null,
      data: {
        blockAcademy,
        islandAdventure,
        spiritAutochess,
        customQuestions: mergedCustom,
        profile,
        profilesMeta: isPlainObject(profilesMeta) ? profilesMeta : null,
        extraProfiles: isPlainObject(extraProfiles) ? extraProfiles : {}
      }
    };
  }

  function importBackup(storage, input, options) {
    if (!storage || typeof storage.setItem !== 'function') {
      throw new Error('当前浏览器不支持本地存储');
    }
    const opts = options || {};
    const mode = opts.mode === 'questions-only' ? 'questions-only' : 'replace';
    const validated = validateBackup(input);
    const { blockAcademy, islandAdventure, spiritAutochess, customQuestions, profile, profilesMeta, extraProfiles } = validated.data;

    if (mode === 'questions-only') {
      const currentData = readStorageData(storage);
      const { merged, added } = mergeQuestions(currentData.customQuestions, customQuestions);
      storage.setItem(STORAGE_KEYS.customQuestions, JSON.stringify(merged));
      if (currentData.profile) {
        currentData.profile.customQuestions = merged;
        storage.setItem(STORAGE_KEYS.profile, JSON.stringify(currentData.profile));
      }
      return {
        mode,
        restoredBlock: false,
        restoredIsland: false,
        restoredAutochess: false,
        addedQuestions: added,
        totalQuestions: merged.length
      };
    }

    let restoredBlock = false;
    let restoredIsland = false;
    let restoredAutochess = false;
    if (blockAcademy) {
      storage.setItem(STORAGE_KEYS.blockAcademy, JSON.stringify(blockAcademy));
      restoredBlock = true;
    } else if (opts.clearMissing && typeof storage.removeItem === 'function') {
      storage.removeItem(STORAGE_KEYS.blockAcademy);
    }

    if (islandAdventure) {
      storage.setItem(STORAGE_KEYS.islandAdventure, JSON.stringify(islandAdventure));
      restoredIsland = true;
    } else if (opts.clearMissing && typeof storage.removeItem === 'function') {
      storage.removeItem(STORAGE_KEYS.islandAdventure);
    }

    if (spiritAutochess) {
      storage.setItem(STORAGE_KEYS.spiritAutochess, JSON.stringify(spiritAutochess));
      restoredAutochess = true;
    } else if (opts.clearMissing && typeof storage.removeItem === 'function') {
      storage.removeItem(STORAGE_KEYS.spiritAutochess);
    }

    storage.setItem(STORAGE_KEYS.customQuestions, JSON.stringify(customQuestions));
    if (profile) {
      const nextProfile = { ...profile, customQuestions };
      storage.setItem(STORAGE_KEYS.profile, JSON.stringify(nextProfile));
    } else if (typeof storage.removeItem === 'function') {
      storage.removeItem(STORAGE_KEYS.profile);
    }

    if (profilesMeta) {
      storage.setItem(STORAGE_KEYS.profilesMeta, JSON.stringify(profilesMeta));
      for (const [pid, pdata] of Object.entries(extraProfiles || {})) {
        if (isPlainObject(pdata)) {
          storage.setItem(`${STORAGE_KEYS.profile}::${pid}`, JSON.stringify(pdata));
        }
      }
    }

    return {
      mode,
      restoredBlock,
      restoredIsland,
      restoredAutochess,
      addedQuestions: customQuestions.length,
      totalQuestions: customQuestions.length
    };
  }

  function formatBackupFilename(now) {
    const date = now instanceof Date ? now : new Date();
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `playlearn-backup-${y}-${m}-${d}.json`;
  }

  return {
    SCHEMA_VERSION,
    STORAGE_KEYS,
    getBackupSummary,
    exportBackup,
    validateBackup,
    importBackup,
    formatBackupFilename
  };
});
