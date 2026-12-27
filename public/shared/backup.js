/* PlayLearn · 存档与自定义题库备份/恢复（零外部依赖，完整覆盖 5 款游戏、多小玩家独立档案与原子回滚） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlayLearnBackup = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const SCHEMA_VERSION = 1;
  const DEFAULT_PROFILE_ID = 'default';
  const VALID_SUBJECTS = new Set(['chinese', 'math', 'english', 'science']);
  const STORAGE_KEYS = {
    blockAcademy: 'playlearn-block-save-v1',
    islandAdventure: 'playlearn-island-save-v1',
    spiritAutochess: 'playlearn-autochess-save-v1',
    meteorQuiz: 'playlearn-meteor-save-v1',
    wordDuel: 'playlearn-word-duel-v2-save',
    wordDictation: 'playlearn-dictation-save-v1',
    tugOfWar: 'playlearn-tug-of-war-v1',
    mathTd: 'playlearn-math-td-save-v1',
    poetryJianghu: 'playlearn-poetry-save-v1',
    speakingAdventure: 'playlearn-speaking-save-v1',
    scienceLab: 'playlearn-science-lab-v1',
    familyOnline: 'playlearn-family-online-v1',
    voxelSandbox: 'playlearn-voxel-sandbox-v1',
    knowledgeRacing: 'playlearn-knowledge-racing-v1',
    codingPark: 'playlearn-coding-park-v1',
    chinaGeo: 'playlearn-china-geo-v1',
    mentalArena: 'playlearn-mental-arena-v1',
    aiStorybook: 'playlearn-ai-storybook-v1',
    musicAcademy: 'playlearn-music-academy-v1',
    littleShop: 'playlearn-little-shop-v1',
    dreamCity: 'playlearn-dream-city-v1',
    dungeon3d: 'playlearn-dungeon-3d-v1',
    spaceExplorer: 'playlearn-space-explorer-v1',
    aiPet: 'playlearn-ai-pet-v1',
    aiDiagnosis: 'playlearn-ai-diagnosis-v1',
    civilizationHistory: 'playlearn-civilization-history-v1',
    alchemyLab: 'playlearn-alchemy-lab-v1',
    sportsMeet: 'playlearn-sports-meet-v1',
    oceanWorld: 'playlearn-ocean-world-v1',
    openWorld3d: 'playlearn-open-world-3d-v1',
    customQuestions: 'island-adventure-custom-questions-v1',
    profile: 'playlearn-profile-v1',
    profilesMeta: 'playlearn-profiles-meta-v1'
  };
  const GAME_FIELDS = [
    ['blockAcademy', STORAGE_KEYS.blockAcademy, '方块学园'],
    ['islandAdventure', STORAGE_KEYS.islandAdventure, '精灵岛冒险'],
    ['spiritAutochess', STORAGE_KEYS.spiritAutochess, '精灵自走棋'],
    ['meteorQuiz', STORAGE_KEYS.meteorQuiz, '知识流星雨'],
    ['wordDuel', STORAGE_KEYS.wordDuel, '单词大战'],
    ['wordDictation', STORAGE_KEYS.wordDictation, '单词听写训练'],
    ['tugOfWar', STORAGE_KEYS.tugOfWar, '亲子知识拔河'],
    ['mathTd', STORAGE_KEYS.mathTd, '数学塔防'],
    ['poetryJianghu', STORAGE_KEYS.poetryJianghu, '语文诗词江湖'],
    ['speakingAdventure', STORAGE_KEYS.speakingAdventure, '英语口语冒险'],
    ['scienceLab', STORAGE_KEYS.scienceLab, '科学实验室'],
    ['familyOnline', STORAGE_KEYS.familyOnline, '家庭联机对战'],
    ['voxelSandbox', STORAGE_KEYS.voxelSandbox, '立体方块沙盒'],
    ['knowledgeRacing', STORAGE_KEYS.knowledgeRacing, '知识赛车'],
    ['codingPark', STORAGE_KEYS.codingPark, '少儿编程乐园'],
    ['chinaGeo', STORAGE_KEYS.chinaGeo, '中国地理探险'],
    ['mentalArena', STORAGE_KEYS.mentalArena, '口算竞技场'],
    ['aiStorybook', STORAGE_KEYS.aiStorybook, 'AI 绘本工坊'],
    ['musicAcademy', STORAGE_KEYS.musicAcademy, '音乐启蒙学院'],
    ['littleShop', STORAGE_KEYS.littleShop, '小小经营家'],
    ['dreamCity', STORAGE_KEYS.dreamCity, '我的梦想城市'],
    ['dungeon3d', STORAGE_KEYS.dungeon3d, '3D 地牢大冒险'],
    ['spaceExplorer', STORAGE_KEYS.spaceExplorer, '太空探索计划'],
    ['aiPet', STORAGE_KEYS.aiPet, 'AI 萌宠伙伴'],
    ['aiDiagnosis', STORAGE_KEYS.aiDiagnosis, 'AI 学习诊断中心'],
    ['civilizationHistory', STORAGE_KEYS.civilizationHistory, '文明发展史'],
    ['alchemyLab', STORAGE_KEYS.alchemyLab, '魔法炼金实验室'],
    ['sportsMeet', STORAGE_KEYS.sportsMeet, '亲子运动会'],
    ['oceanWorld', STORAGE_KEYS.oceanWorld, '海底大世界'],
    ['openWorld3d', STORAGE_KEYS.openWorld3d, '3D 开放学习世界']
  ];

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

  function scopedKey(baseKey, profileId) {
    return !profileId || profileId === DEFAULT_PROFILE_ID ? baseKey : `${baseKey}::${profileId}`;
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

  function readGameSavesForProfile(storage, profileId) {
    const saves = {};
    for (const [field, baseKey] of GAME_FIELDS) {
      const parsed = safeParse(storage.getItem(scopedKey(baseKey, profileId)));
      saves[field] = isPlainObject(parsed) ? parsed : null;
    }
    return saves;
  }

  function readStorageData(storage) {
    if (!storage || typeof storage.getItem !== 'function') {
      return {
        blockAcademy: null,
        islandAdventure: null,
        spiritAutochess: null,
        meteorQuiz: null,
        wordDuel: null,
        wordDictation: null,
        tugOfWar: null,
        mathTd: null,
        poetryJianghu: null,
        speakingAdventure: null,
        scienceLab: null,
        familyOnline: null,
        voxelSandbox: null,
        knowledgeRacing: null,
        codingPark: null,
        chinaGeo: null,
        mentalArena: null,
        aiStorybook: null,
        musicAcademy: null,
        littleShop: null,
        dreamCity: null,
        dungeon3d: null,
        spaceExplorer: null,
        aiPet: null,
        aiDiagnosis: null,
        civilizationHistory: null,
        alchemyLab: null,
        sportsMeet: null,
        oceanWorld: null,
        openWorld3d: null,
        customQuestions: [],
        profile: null,
        profilesMeta: null,
        extraProfiles: {},
        profileSaves: {}
      };
    }

    const defaultSaves = readGameSavesForProfile(storage, DEFAULT_PROFILE_ID);
    const customRaw = safeParse(storage.getItem(STORAGE_KEYS.customQuestions));
    const profileRaw = safeParse(storage.getItem(STORAGE_KEYS.profile));
    const profilesMeta = safeParse(storage.getItem(STORAGE_KEYS.profilesMeta));

    const extraProfiles = {};
    const profileSaves = {};
    if (isPlainObject(profilesMeta) && Array.isArray(profilesMeta.profiles)) {
      for (const p of profilesMeta.profiles) {
        if (p && typeof p.id === 'string' && p.id.trim() && p.id !== DEFAULT_PROFILE_ID) {
          const parsedProfile = safeParse(storage.getItem(scopedKey(STORAGE_KEYS.profile, p.id)));
          if (isPlainObject(parsedProfile)) extraProfiles[p.id] = parsedProfile;
          const pSaves = readGameSavesForProfile(storage, p.id);
          if (Object.values(pSaves).some(Boolean)) {
            profileSaves[p.id] = pSaves;
          }
        }
      }
    }

    // 仅在默认档案未标记迁移或尚未建立统一档案时，兼容读取旧版散装自定义题键
    const profileCustom = isPlainObject(profileRaw) && Array.isArray(profileRaw.customQuestions)
      ? profileRaw.customQuestions.filter(isValidQuestion)
      : [];
    const legacyCustom = Array.isArray(customRaw) ? customRaw.filter(isValidQuestion) : [];
    const customQuestions = isPlainObject(profileRaw) && profileRaw.legacyMigrated
      ? profileCustom
      : mergeQuestions(profileCustom, legacyCustom).merged;

    return {
      blockAcademy: defaultSaves.blockAcademy,
      islandAdventure: defaultSaves.islandAdventure,
      spiritAutochess: defaultSaves.spiritAutochess,
      meteorQuiz: defaultSaves.meteorQuiz,
      wordDuel: defaultSaves.wordDuel,
      wordDictation: defaultSaves.wordDictation,
      tugOfWar: defaultSaves.tugOfWar,
      mathTd: defaultSaves.mathTd,
      poetryJianghu: defaultSaves.poetryJianghu,
      speakingAdventure: defaultSaves.speakingAdventure,
      scienceLab: defaultSaves.scienceLab,
      familyOnline: defaultSaves.familyOnline,
      voxelSandbox: defaultSaves.voxelSandbox,
      knowledgeRacing: defaultSaves.knowledgeRacing,
      codingPark: defaultSaves.codingPark,
      chinaGeo: defaultSaves.chinaGeo,
      mentalArena: defaultSaves.mentalArena,
      aiStorybook: defaultSaves.aiStorybook,
      musicAcademy: defaultSaves.musicAcademy,
      littleShop: defaultSaves.littleShop,
      dreamCity: defaultSaves.dreamCity,
      dungeon3d: defaultSaves.dungeon3d,
      spaceExplorer: defaultSaves.spaceExplorer,
      aiPet: defaultSaves.aiPet,
      aiDiagnosis: defaultSaves.aiDiagnosis,
      civilizationHistory: defaultSaves.civilizationHistory,
      alchemyLab: defaultSaves.alchemyLab,
      sportsMeet: defaultSaves.sportsMeet,
      oceanWorld: defaultSaves.oceanWorld,
      openWorld3d: defaultSaves.openWorld3d,
      customQuestions,
      profile: isPlainObject(profileRaw) ? profileRaw : null,
      profilesMeta: isPlainObject(profilesMeta) ? profilesMeta : null,
      extraProfiles,
      profileSaves
    };
  }

  function formatGameSummaries(saves) {
    let blockSummary = '暂无存档';
    if (saves.blockAcademy) {
      const chapter = Number(saves.blockAcademy.chapter) || 1;
      const night = Number(saves.blockAcademy.night) || Number(saves.blockAcademy.day) || 1;
      blockSummary = `第 ${chapter} 章 · 第 ${night} 夜`;
    }

    let islandSummary = '暂无存档';
    if (saves.islandAdventure) {
      const round = Number(saves.islandAdventure.round) || 1;
      const badges = Array.isArray(saves.islandAdventure.badges) ? saves.islandAdventure.badges.length : 0;
      islandSummary = `第 ${round} 回合 · ${badges} 枚徽章`;
    }

    let autochessSummary = '暂无存档';
    if (saves.spiritAutochess) {
      const round = Number(saves.spiritAutochess.round) || 1;
      const lives = Number(saves.spiritAutochess.lives) || 0;
      autochessSummary = `第 ${round} 关 · ❤️ ${lives}`;
    }

    let meteorSummary = '暂无记录';
    if (saves.meteorQuiz) {
      const high = Number(saves.meteorQuiz.highScore) || 0;
      const total = Number(saves.meteorQuiz.totalCleared) || 0;
      meteorSummary = `最高 ${high} 分 · 累计 ${total} 颗`;
    }

    let wordDuelSummary = '暂无记录';
    if (saves.wordDuel) {
      const best = Number(saves.wordDuel.bestStageCleared) || 0;
      wordDuelSummary = best > 0 ? `已通关第 ${best}/5 关` : '已开启战绩';
    }

    let dictationSummary = '暂无记录';
    if (saves.wordDictation) {
      const m = Number(saves.wordDictation.totalMastered) || 0;
      const bs = Number(saves.wordDictation.bestStreak) || 0;
      dictationSummary = `已掌握 ${m} 词 · 最佳 ${bs} 连对`;
    }

    let tugSummary = '暂无记录';
    if (saves.tugOfWar) {
      const matches = Number(saves.tugOfWar.matches) || 0;
      const p1w = Number(saves.tugOfWar.p1Wins) || 0;
      tugSummary = `共 ${matches} 场 · 蓝方胜 ${p1w} 场`;
    }

    let mathTdSummary = '暂无记录';
    if (saves.mathTd) {
      const bw = Number(saves.mathTd.bestWave) || 0;
      const cl = Number(saves.mathTd.totalCleared) || 0;
      mathTdSummary = `最高第 ${bw} 波 · 通关 ${cl} 次`;
    }

    let poetrySummary = '暂无记录';
    if (saves.poetryJianghu) {
      const sc = Number(saves.poetryJianghu.bestScore) || 0;
      const clr = Number(saves.poetryJianghu.totalSolved) || 0;
      poetrySummary = `最高 ${sc} 分 · 累计 ${clr} 关`;
    }

    let speakingSummary = '暂无记录';
    if (saves.speakingAdventure) {
      const cnt = Number(saves.speakingAdventure.sessions) || 0;
      speakingSummary = `完成 ${cnt} 次口语冒险`;
    }

    let scienceSummary = '暂无记录';
    if (saves.scienceLab) {
      const done = Number(saves.scienceLab.completedCount) || 0;
      scienceSummary = `完成 ${done} 项科学实验`;
    }

    let familySummary = '暂无记录';
    if (saves.familyOnline) {
      const m = Number(saves.familyOnline.matches) || 0;
      familySummary = `参与 ${m} 场家庭联机`;
    }

    let voxelSummary = '暂无作品';
    if (saves.voxelSandbox) {
      const works = Array.isArray(saves.voxelSandbox.works) ? saves.voxelSandbox.works.length : 0;
      const tasks = saves.voxelSandbox.completedTasks ? Object.keys(saves.voxelSandbox.completedTasks).length : 0;
      voxelSummary = `${works} 个作品 · ${tasks} 项空间任务`;
    }

    let racingSummary = '暂无记录';
    if (saves.knowledgeRacing) {
      const races = Number(saves.knowledgeRacing.racesFinished) || 0;
      const wins = Number(saves.knowledgeRacing.wins) || 0;
      racingSummary = `完赛 ${races} 场 · 冠军 ${wins} 次`;
    }

    let codingSummary = '暂无记录';
    if (saves.codingPark) {
      const cleared = saves.codingPark.clearedStages ? Object.keys(saves.codingPark.clearedStages).length : 0;
      codingSummary = `通关 ${cleared}/6 阶段`;
    }

    let geoSummary = '暂无记录';
    if (saves.chinaGeo) {
      const placed = Array.isArray(saves.chinaGeo.masteredProvinces) ? saves.chinaGeo.masteredProvinces.length : 0;
      geoSummary = `掌握 ${placed} 个省级行政区`;
    }

    let mentalSummary = '暂无记录';
    if (saves.mentalArena) {
      const best = Number(saves.mentalArena.bestSpeedScore) || 0;
      const daily = saves.mentalArena.dailyCompleted ? Object.keys(saves.mentalArena.dailyCompleted).length : 0;
      mentalSummary = `极速最高 ${best} 分 · 每日 ${daily} 次`;
    }

    let storybookSummary = '暂无绘本';
    if (saves.aiStorybook) {
      const books = Array.isArray(saves.aiStorybook.books) ? saves.aiStorybook.books.length : 0;
      storybookSummary = `已创作 ${books} 本绘本`;
    }

    let musicSummary = '暂无作品';
    if (saves.musicAcademy) {
      const songs = Array.isArray(saves.musicAcademy.compositions) ? saves.musicAcademy.compositions.length : 0;
      const ear = Number(saves.musicAcademy.earCorrect) || 0;
      musicSummary = `${songs} 首作品 · 辨音 ${ear} 次`;
    }

    let shopSummary = '暂无记录';
    if (saves.littleShop) {
      const day = Number(saves.littleShop.day) || 1;
      const profit = Number(saves.littleShop.totalProfit) || 0;
      shopSummary = `第 ${day} 天 · 累计利润 ¥${profit.toFixed(1)}`;
    }

    let citySummary = '暂无记录';
    if (saves.dreamCity) {
      const decs = Array.isArray(saves.dreamCity.decorations) ? saves.dreamCity.decorations.length : 0;
      citySummary = `${saves.dreamCity.cityName || '梦想城'} · ${decs} 处装扮`;
    }

    let dungeonSummary = '暂无记录';
    if (saves.dungeon3d) {
      dungeonSummary = `最深第 ${Number(saves.dungeon3d.bestFloor) || 1} 层 · Boss ${Number(saves.dungeon3d.bossesDefeated) || 0} 次`;
    }
    let spaceSummary = '暂无记录';
    if (saves.spaceExplorer) {
      spaceSummary = `发射 ${Number(saves.spaceExplorer.launches) || 0} 次 · 登月 ${Number(saves.spaceExplorer.lunarLandings) || 0} 次`;
    }
    let petSummary = '暂无记录';
    if (saves.aiPet) {
      petSummary = `${saves.aiPet.name || '萌宠'} Lv.${Number(saves.aiPet.level) || 1}`;
    }
    let diagnosisSummary = '暂无记录';
    if (saves.aiDiagnosis) {
      diagnosisSummary = `诊断 ${Number(saves.aiDiagnosis.reportsGenerated) || 0} 次`;
    }
    let civSummary = '暂无记录';
    if (saves.civilizationHistory) {
      civSummary = `第 ${(Number(saves.civilizationHistory.eraIndex) || 0) + 1} 时代`;
    }
    let alchemySummary = '暂无记录';
    if (saves.alchemyLab) {
      alchemySummary = `发现 ${(saves.alchemyLab.discoveredRecipes || []).length} 配方`;
    }
    let sportsSummary = '暂无记录';
    if (saves.sportsMeet) {
      sportsSummary = `奖牌 ${(saves.sportsMeet.medals || []).length} 枚`;
    }
    let oceanSummary = '暂无记录';
    if (saves.oceanWorld) {
      oceanSummary = `图鉴 ${(saves.oceanWorld.discovered || []).length} 种`;
    }
    let world3dSummary = '暂无记录';
    if (saves.openWorld3d) {
      world3dSummary = `地标 ${(saves.openWorld3d.discoveredLandmarks || []).length} 处`;
    }

    return {
      hasBlockAcademy: Boolean(saves.blockAcademy),
      hasIslandAdventure: Boolean(saves.islandAdventure),
      hasSpiritAutochess: Boolean(saves.spiritAutochess),
      hasMeteorQuiz: Boolean(saves.meteorQuiz),
      hasWordDuel: Boolean(saves.wordDuel),
      hasWordDictation: Boolean(saves.wordDictation),
      hasTugOfWar: Boolean(saves.tugOfWar),
      hasMathTd: Boolean(saves.mathTd),
      hasPoetryJianghu: Boolean(saves.poetryJianghu),
      hasSpeakingAdventure: Boolean(saves.speakingAdventure),
      hasScienceLab: Boolean(saves.scienceLab),
      hasFamilyOnline: Boolean(saves.familyOnline),
      hasVoxelSandbox: Boolean(saves.voxelSandbox),
      hasKnowledgeRacing: Boolean(saves.knowledgeRacing),
      hasCodingPark: Boolean(saves.codingPark),
      hasChinaGeo: Boolean(saves.chinaGeo),
      hasMentalArena: Boolean(saves.mentalArena),
      hasAiStorybook: Boolean(saves.aiStorybook),
      hasMusicAcademy: Boolean(saves.musicAcademy),
      hasLittleShop: Boolean(saves.littleShop),
      hasDreamCity: Boolean(saves.dreamCity),
      hasDungeon3d: Boolean(saves.dungeon3d),
      hasSpaceExplorer: Boolean(saves.spaceExplorer),
      hasAiPet: Boolean(saves.aiPet),
      hasAiDiagnosis: Boolean(saves.aiDiagnosis),
      hasCivilizationHistory: Boolean(saves.civilizationHistory),
      hasAlchemyLab: Boolean(saves.alchemyLab),
      hasSportsMeet: Boolean(saves.sportsMeet),
      hasOceanWorld: Boolean(saves.oceanWorld),
      hasOpenWorld3d: Boolean(saves.openWorld3d),
      blockSummary,
      islandSummary,
      autochessSummary,
      meteorSummary,
      wordDuelSummary,
      dictationSummary,
      tugSummary,
      mathTdSummary,
      poetrySummary,
      speakingSummary,
      scienceSummary,
      familySummary,
      voxelSummary,
      racingSummary,
      codingSummary,
      geoSummary,
      mentalSummary,
      storybookSummary,
      musicSummary,
      shopSummary,
      citySummary,
      dungeonSummary,
      spaceSummary,
      petSummary,
      diagnosisSummary,
      civSummary,
      alchemySummary,
      sportsSummary,
      oceanSummary,
      world3dSummary
    };
  }

  function getBackupSummary(storage) {
    const data = readStorageData(storage);
    const profiles = isPlainObject(data.profilesMeta) && Array.isArray(data.profilesMeta.profiles) && data.profilesMeta.profiles.length > 0
      ? data.profilesMeta.profiles
      : [{ id: DEFAULT_PROFILE_ID, name: '小队长', avatar: '🧢' }];
    const activeId = isPlainObject(data.profilesMeta) && profiles.some(p => p.id === data.profilesMeta.activeId)
      ? data.profilesMeta.activeId
      : profiles[0].id;
    const activeMeta = profiles.find(p => p.id === activeId) || profiles[0];

    const activeSaves = activeId === DEFAULT_PROFILE_ID
      ? {
          blockAcademy: data.blockAcademy,
          islandAdventure: data.islandAdventure,
          spiritAutochess: data.spiritAutochess,
          meteorQuiz: data.meteorQuiz,
          wordDuel: data.wordDuel,
          wordDictation: data.wordDictation,
          tugOfWar: data.tugOfWar,
          mathTd: data.mathTd,
          poetryJianghu: data.poetryJianghu,
          speakingAdventure: data.speakingAdventure,
          scienceLab: data.scienceLab,
          familyOnline: data.familyOnline,
          voxelSandbox: data.voxelSandbox,
          knowledgeRacing: data.knowledgeRacing,
          codingPark: data.codingPark,
          chinaGeo: data.chinaGeo,
          mentalArena: data.mentalArena,
          aiStorybook: data.aiStorybook,
          musicAcademy: data.musicAcademy,
          littleShop: data.littleShop,
          dreamCity: data.dreamCity,
          dungeon3d: data.dungeon3d,
          spaceExplorer: data.spaceExplorer,
          aiPet: data.aiPet,
          aiDiagnosis: data.aiDiagnosis,
          civilizationHistory: data.civilizationHistory,
          alchemyLab: data.alchemyLab,
          sportsMeet: data.sportsMeet,
          oceanWorld: data.oceanWorld,
          openWorld3d: data.openWorld3d
        }
      : (data.profileSaves[activeId] || {
          blockAcademy: null,
          islandAdventure: null,
          spiritAutochess: null,
          meteorQuiz: null,
          wordDuel: null,
          wordDictation: null,
          tugOfWar: null,
          mathTd: null,
          poetryJianghu: null,
          speakingAdventure: null,
          scienceLab: null,
          familyOnline: null,
          voxelSandbox: null,
          knowledgeRacing: null,
          codingPark: null,
          chinaGeo: null,
          mentalArena: null,
          aiStorybook: null,
          musicAcademy: null,
          littleShop: null,
          dreamCity: null,
          dungeon3d: null,
          spaceExplorer: null,
          aiPet: null,
          aiDiagnosis: null,
          civilizationHistory: null,
          alchemyLab: null,
          sportsMeet: null,
          oceanWorld: null,
          openWorld3d: null
        });

    let customQuestionCount = 0;
    if (activeId === DEFAULT_PROFILE_ID) {
      customQuestionCount = data.customQuestions.length;
    } else {
      const p = data.extraProfiles[activeId];
      customQuestionCount = isPlainObject(p) && Array.isArray(p.customQuestions)
        ? p.customQuestions.filter(isValidQuestion).length
        : 0;
    }

    return Object.assign(formatGameSummaries(activeSaves), {
      customQuestionCount,
      profileCount: profiles.length,
      activeProfileId: activeId,
      activeProfileName: activeMeta.name || '小队长'
    });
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

  function validateGameSavesMap(saves, labelPrefix) {
    const cleaned = {};
    for (const [field, , label] of GAME_FIELDS) {
      const val = saves[field] ?? null;
      if (val !== null && !isPlainObject(val)) {
        throw new Error(`${labelPrefix}${label}存档格式无效`);
      }
      cleaned[field] = val;
    }
    return cleaned;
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

    const defaultSaves = validateGameSavesMap(payload.data, '');
    const {
      customQuestions = [],
      profile = null,
      profilesMeta = null,
      extraProfiles = {},
      profileSaves = {}
    } = payload.data;

    if (profile !== null && !isPlainObject(profile)) {
      throw new Error('统一学习档案格式无效');
    }
    if (profilesMeta !== null && (!isPlainObject(profilesMeta) || !Array.isArray(profilesMeta.profiles))) {
      throw new Error('多小玩家元数据格式无效');
    }
    if (!isPlainObject(extraProfiles)) {
      throw new Error('扩展小玩家档案格式无效');
    }
    if (!isPlainObject(profileSaves)) {
      throw new Error('多小玩家游戏存档格式无效');
    }
    if (!Array.isArray(customQuestions) || !customQuestions.every(isValidQuestion)) {
      throw new Error('自定义题库格式无效，请检查题干、选项和答案');
    }

    const cleanedExtraProfiles = {};
    for (const [pid, pdata] of Object.entries(extraProfiles)) {
      if (!pid || pid === DEFAULT_PROFILE_ID) continue;
      if (!isPlainObject(pdata)) {
        throw new Error(`档案 ${pid} 数据格式无效`);
      }
      cleanedExtraProfiles[pid] = pdata;
    }

    const cleanedProfileSaves = {};
    for (const [pid, savesObj] of Object.entries(profileSaves)) {
      if (!pid || pid === DEFAULT_PROFILE_ID) continue;
      if (!isPlainObject(savesObj)) {
        throw new Error(`档案 ${pid} 游戏存档格式无效`);
      }
      cleanedProfileSaves[pid] = validateGameSavesMap(savesObj, `档案 ${pid} `);
    }

    // 保留默认档案独立题库，仅在旧备份缺少 profile.customQuestions 时用 customQuestions 补齐
    const profileCustom = profile && Array.isArray(profile.customQuestions)
      ? profile.customQuestions.filter(isValidQuestion)
      : [];
    const mergedCustom = profile && profile.legacyMigrated
      ? profileCustom
      : mergeQuestions(customQuestions, profileCustom).merged;

    return {
      app: 'PlayLearn',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: typeof payload.exportedAt === 'string' ? payload.exportedAt : null,
      data: {
        blockAcademy: defaultSaves.blockAcademy,
        islandAdventure: defaultSaves.islandAdventure,
        spiritAutochess: defaultSaves.spiritAutochess,
        meteorQuiz: defaultSaves.meteorQuiz,
        wordDuel: defaultSaves.wordDuel,
        wordDictation: defaultSaves.wordDictation,
        tugOfWar: defaultSaves.tugOfWar,
        mathTd: defaultSaves.mathTd,
        poetryJianghu: defaultSaves.poetryJianghu,
        speakingAdventure: defaultSaves.speakingAdventure,
        scienceLab: defaultSaves.scienceLab,
        familyOnline: defaultSaves.familyOnline,
        voxelSandbox: defaultSaves.voxelSandbox,
        knowledgeRacing: defaultSaves.knowledgeRacing,
        codingPark: defaultSaves.codingPark,
        chinaGeo: defaultSaves.chinaGeo,
        mentalArena: defaultSaves.mentalArena,
        aiStorybook: defaultSaves.aiStorybook,
        musicAcademy: defaultSaves.musicAcademy,
        littleShop: defaultSaves.littleShop,
        dreamCity: defaultSaves.dreamCity,
        dungeon3d: defaultSaves.dungeon3d,
        spaceExplorer: defaultSaves.spaceExplorer,
        aiPet: defaultSaves.aiPet,
        aiDiagnosis: defaultSaves.aiDiagnosis,
        civilizationHistory: defaultSaves.civilizationHistory,
        alchemyLab: defaultSaves.alchemyLab,
        sportsMeet: defaultSaves.sportsMeet,
        oceanWorld: defaultSaves.oceanWorld,
        openWorld3d: defaultSaves.openWorld3d,
        customQuestions: mergedCustom,
        profile,
        profilesMeta: isPlainObject(profilesMeta) ? profilesMeta : null,
        extraProfiles: cleanedExtraProfiles,
        profileSaves: cleanedProfileSaves
      }
    };
  }

  function collectSnapshotKeys(storage, incoming) {
    const keys = new Set(Object.values(STORAGE_KEYS));
    const currentMeta = safeParse(storage.getItem(STORAGE_KEYS.profilesMeta));
    const addProfileKeys = pid => {
      if (!pid || pid === DEFAULT_PROFILE_ID) return;
      keys.add(scopedKey(STORAGE_KEYS.profile, pid));
      for (const [, baseKey] of GAME_FIELDS) {
        keys.add(scopedKey(baseKey, pid));
      }
    };

    if (isPlainObject(currentMeta) && Array.isArray(currentMeta.profiles)) {
      for (const p of currentMeta.profiles) {
        if (p && p.id) addProfileKeys(p.id);
      }
    }
    if (incoming.profilesMeta && Array.isArray(incoming.profilesMeta.profiles)) {
      for (const p of incoming.profilesMeta.profiles) {
        if (p && p.id) addProfileKeys(p.id);
      }
    }
    for (const pid of Object.keys(incoming.extraProfiles || {})) addProfileKeys(pid);
    for (const pid of Object.keys(incoming.profileSaves || {})) addProfileKeys(pid);
    return Array.from(keys);
  }

  function restoreSnapshot(storage, snapshot) {
    for (const [k, val] of snapshot.entries()) {
      try {
        if (val === null) {
          if (typeof storage.removeItem === 'function') storage.removeItem(k);
        } else {
          storage.setItem(k, val);
        }
      } catch (_) {}
    }
  }

  function importBackup(storage, input, options) {
    if (!storage || typeof storage.setItem !== 'function') {
      throw new Error('当前浏览器不支持本地存储');
    }
    const opts = options || {};
    const mode = opts.mode === 'questions-only' ? 'questions-only' : 'replace';
    const validated = validateBackup(input);
    const data = validated.data;

    // 事务保护：写入前对所有可能涉及的键做快照，任一写入失败自动回滚
    const keysToSnapshot = collectSnapshotKeys(storage, data);
    const snapshot = new Map();
    for (const k of keysToSnapshot) {
      snapshot.set(k, storage.getItem(k));
    }

    try {
      if (mode === 'questions-only') {
        const currentMeta = safeParse(storage.getItem(STORAGE_KEYS.profilesMeta));
        const activeId = isPlainObject(currentMeta) && typeof currentMeta.activeId === 'string' && currentMeta.activeId
          ? currentMeta.activeId
          : DEFAULT_PROFILE_ID;

        // 收集备份中的有效自定义题（若备份里活跃非默认档有题，也仅按目标合并避免混入无关档）
        let incomingQuestions = data.customQuestions.slice();
        if (incomingQuestions.length === 0 && data.profilesMeta && data.profilesMeta.activeId && data.profilesMeta.activeId !== DEFAULT_PROFILE_ID) {
          const srcProfile = data.extraProfiles[data.profilesMeta.activeId];
          if (isPlainObject(srcProfile) && Array.isArray(srcProfile.customQuestions)) {
            incomingQuestions = srcProfile.customQuestions.filter(isValidQuestion);
          }
        }

        if (activeId === DEFAULT_PROFILE_ID) {
          const currentData = readStorageData(storage);
          const { merged, added } = mergeQuestions(currentData.customQuestions, incomingQuestions);
          storage.setItem(STORAGE_KEYS.customQuestions, JSON.stringify(merged));
          if (currentData.profile) {
            const nextProfile = Object.assign({}, currentData.profile, {
              customQuestions: merged,
              legacyMigrated: true
            });
            storage.setItem(STORAGE_KEYS.profile, JSON.stringify(nextProfile));
          }
          return {
            mode,
            restoredBlock: false,
            restoredIsland: false,
            restoredAutochess: false,
            restoredMeteor: false,
            restoredWordDuel: false,
            addedQuestions: added,
            totalQuestions: merged.length
          };
        }

        // 当前活跃为非默认档案：仅合并到该档案，绝不污染默认档案或旧题库键！
        const targetProfileKey = scopedKey(STORAGE_KEYS.profile, activeId);
        const existingProfile = safeParse(storage.getItem(targetProfileKey)) || {
          version: 1,
          customQuestions: []
        };
        const existingQs = Array.isArray(existingProfile.customQuestions)
          ? existingProfile.customQuestions.filter(isValidQuestion)
          : [];
        const { merged, added } = mergeQuestions(existingQs, incomingQuestions);
        const nextProfile = Object.assign({}, existingProfile, { customQuestions: merged });
        storage.setItem(targetProfileKey, JSON.stringify(nextProfile));
        return {
          mode,
          restoredBlock: false,
          restoredIsland: false,
          restoredAutochess: false,
          restoredMeteor: false,
          restoredWordDuel: false,
          addedQuestions: added,
          totalQuestions: merged.length
        };
      }

      // replace 模式：先清理当前多余的非默认档案键，防止旧档案残留串档
      const currentMeta = safeParse(storage.getItem(STORAGE_KEYS.profilesMeta));
      if (isPlainObject(currentMeta) && Array.isArray(currentMeta.profiles) && typeof storage.removeItem === 'function') {
        for (const p of currentMeta.profiles) {
          if (p && p.id && p.id !== DEFAULT_PROFILE_ID) {
            storage.removeItem(scopedKey(STORAGE_KEYS.profile, p.id));
            for (const [, baseKey] of GAME_FIELDS) {
              storage.removeItem(scopedKey(baseKey, p.id));
            }
          }
        }
      }

      const restoredFlags = {
        blockAcademy: false,
        islandAdventure: false,
        spiritAutochess: false,
        meteorQuiz: false,
        wordDuel: false,
        wordDictation: false,
        tugOfWar: false,
        mathTd: false,
        poetryJianghu: false,
        speakingAdventure: false,
        scienceLab: false,
        familyOnline: false,
        voxelSandbox: false,
        knowledgeRacing: false,
        codingPark: false,
        chinaGeo: false,
        mentalArena: false,
        aiStorybook: false,
        musicAcademy: false,
        littleShop: false,
        dreamCity: false,
        dungeon3d: false,
        spaceExplorer: false,
        aiPet: false,
        aiDiagnosis: false,
        civilizationHistory: false,
        alchemyLab: false,
        sportsMeet: false,
        oceanWorld: false,
        openWorld3d: false
      };

      for (const [field, baseKey] of GAME_FIELDS) {
        if (data[field]) {
          storage.setItem(baseKey, JSON.stringify(data[field]));
          restoredFlags[field] = true;
        } else if (opts.clearMissing && typeof storage.removeItem === 'function') {
          storage.removeItem(baseKey);
        }
      }

      storage.setItem(STORAGE_KEYS.customQuestions, JSON.stringify(data.customQuestions));
      if (data.profile) {
        const nextProfile = Object.assign({}, data.profile, {
          customQuestions: data.customQuestions,
          legacyMigrated: true
        });
        storage.setItem(STORAGE_KEYS.profile, JSON.stringify(nextProfile));
      } else if (typeof storage.removeItem === 'function') {
        storage.removeItem(STORAGE_KEYS.profile);
      }

      let restoredProfiles = 1;
      if (data.profilesMeta) {
        storage.setItem(STORAGE_KEYS.profilesMeta, JSON.stringify(data.profilesMeta));
        restoredProfiles = data.profilesMeta.profiles.length;
        for (const [pid, pdata] of Object.entries(data.extraProfiles || {})) {
          if (isPlainObject(pdata)) {
            storage.setItem(scopedKey(STORAGE_KEYS.profile, pid), JSON.stringify(pdata));
          }
        }
        for (const [pid, savesObj] of Object.entries(data.profileSaves || {})) {
          if (!isPlainObject(savesObj)) continue;
          for (const [field, baseKey] of GAME_FIELDS) {
            if (isPlainObject(savesObj[field])) {
              storage.setItem(scopedKey(baseKey, pid), JSON.stringify(savesObj[field]));
              restoredFlags[field] = true;
            }
          }
        }
      } else if (typeof storage.removeItem === 'function') {
        storage.removeItem(STORAGE_KEYS.profilesMeta);
      }

      return {
        mode,
        restoredBlock: restoredFlags.blockAcademy,
        restoredIsland: restoredFlags.islandAdventure,
        restoredAutochess: restoredFlags.spiritAutochess,
        restoredMeteor: restoredFlags.meteorQuiz,
        restoredWordDuel: restoredFlags.wordDuel,
        restoredWordDictation: restoredFlags.wordDictation,
        restoredTugOfWar: restoredFlags.tugOfWar,
        restoredMathTd: restoredFlags.mathTd,
        restoredPoetryJianghu: restoredFlags.poetryJianghu,
        restoredSpeakingAdventure: restoredFlags.speakingAdventure,
        restoredScienceLab: restoredFlags.scienceLab,
        restoredFamilyOnline: restoredFlags.familyOnline,
        restoredVoxelSandbox: restoredFlags.voxelSandbox,
        restoredKnowledgeRacing: restoredFlags.knowledgeRacing,
        restoredCodingPark: restoredFlags.codingPark,
        restoredChinaGeo: restoredFlags.chinaGeo,
        restoredMentalArena: restoredFlags.mentalArena,
        restoredAiStorybook: restoredFlags.aiStorybook,
        restoredMusicAcademy: restoredFlags.musicAcademy,
        restoredLittleShop: restoredFlags.littleShop,
        restoredDreamCity: restoredFlags.dreamCity,
        restoredDungeon3d: restoredFlags.dungeon3d,
        restoredSpaceExplorer: restoredFlags.spaceExplorer,
        restoredAiPet: restoredFlags.aiPet,
        restoredAiDiagnosis: restoredFlags.aiDiagnosis,
        restoredCivilizationHistory: restoredFlags.civilizationHistory,
        restoredAlchemyLab: restoredFlags.alchemyLab,
        restoredSportsMeet: restoredFlags.sportsMeet,
        restoredOceanWorld: restoredFlags.oceanWorld,
        restoredOpenWorld3d: restoredFlags.openWorld3d,
        restoredProfiles,
        addedQuestions: data.customQuestions.length,
        totalQuestions: data.customQuestions.length
      };
    } catch (err) {
      restoreSnapshot(storage, snapshot);
      throw new Error(`恢复失败：浏览器本地存储写入异常，已自动回滚原数据（${err && err.message ? err.message : '未知错误'}）`);
    }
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
