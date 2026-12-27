const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const Backup = require('../public/shared/backup.js');
const AIEngine = require('../public/shared/ai-engine.js');
const { BlockAcademyEngine } = require('../public/games/block-academy/game.js');
const { GameEngine: IslandEngine } = require('../public/games/island-adventure/game.js');
const { SpiritAutochessEngine } = require('../public/games/spirit-autochess/game.js');
const { MeteorQuizEngine } = require('../public/games/meteor-quiz/game.js');
const { WordDuelEngine } = require('../public/games/word-duel/game.js');

function createMemoryStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    _map: map,
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

function createFailingStorage(initial, failPredicate) {
  const base = createMemoryStorage(initial);
  return {
    _map: base._map,
    getItem: k => base.getItem(k),
    removeItem: k => base.removeItem(k),
    setItem: (k, v) => {
      if (failPredicate(k, v)) {
        throw new Error('QuotaExceededError');
      }
      base.setItem(k, v);
    }
  };
}

test('V2.10: custom questions never bleed across profiles via legacy key', () => {
  const storage = createMemoryStorage();
  // 默认档案此时没有自定义题，保存一次以建立默认档案
  Profile.setDailyGoal(storage, 15);
  assert.equal(Profile.getCustomQuestions(storage).length, 0);

  // 创建二宝档案并添加专属自定义题
  const p2 = Profile.createProfile(storage, { name: '二宝', avatar: '🎀', gradePackId: 'grade1-starter' });
  assert.equal(p2.ok, true);
  const added = Profile.addCustomQuestion(storage, {
    subject: 'math',
    prompt: '二宝专属题：2 + 3 = ?',
    options: ['5', '4', '6', '7'],
    answer: 0
  });
  assert.equal(added.ok, true);
  assert.equal(Profile.getCustomQuestions(storage).length, 1);

  // 切回默认档案：绝不能通过 LEGACY_CUSTOM_Q_KEY 串入二宝的题目！
  assert.equal(Profile.switchProfile(storage, 'default').ok, true);
  assert.equal(Profile.getCustomQuestions(storage).length, 0);

  // 切回二宝：二宝的题目仍在
  assert.equal(Profile.switchProfile(storage, p2.profile.id).ok, true);
  assert.equal(Profile.getCustomQuestions(storage).length, 1);
  assert.equal(Profile.getCustomQuestions(storage)[0].prompt, '二宝专属题：2 + 3 = ?');
});

test('V2.10: all 5 games and AI cache are isolated per player profile and survive full backup/restore', () => {
  const storage = createMemoryStorage();

  // 玩家 1（默认档案）游玩 5 款游戏并写入 AI 缓存
  const block1 = new BlockAcademyEngine({ rng: () => 0.1, storage });
  block1.state.score = 111;
  block1.save();

  const island1 = new IslandEngine({ rng: () => 0.1, storage });
  island1.state.round = 3;
  island1.save();

  const chess1 = new SpiritAutochessEngine({ rng: () => 0.1, storage });
  chess1.state.round = 4;
  chess1.save();

  const meteor1 = new MeteorQuizEngine({ rng: () => 0.1, storage });
  meteor1.record.highScore = 900;
  meteor1.record.totalCleared = 12;
  meteor1.saveRecord();

  const wd1 = new WordDuelEngine({ rng: () => 0.1, storage });
  wd1.state.bestStageCleared = 2;
  wd1.saveProgress();

  AIEngine.appendCachedQuestions(storage, [{
    id: 'ai-p1-1', subject: 'math', prompt: 'P1 AI题：3×5=?', options: ['15', '12', '18', '20'], answer: 0
  }]);

  // 切换到玩家 2
  const p2 = Profile.createProfile(storage, { name: '妹妹', avatar: '🦁', gradePackId: 'grade2-bridge' });
  assert.equal(p2.ok, true);

  // 玩家 2 加载 5 款游戏与 AI 缓存：全部为全新状态，绝不读到玩家 1 的进度
  assert.equal(new BlockAcademyEngine({ storage }).loadSaved(), false);
  assert.equal(new IslandEngine({ storage }).loadSaved(), false);
  assert.equal(new SpiritAutochessEngine({ storage }).loadSaved(), false);
  assert.equal(new MeteorQuizEngine({ storage }).record.highScore, 0);
  assert.equal(new WordDuelEngine({ storage }).state.bestStageCleared, 0);
  assert.equal(AIEngine.getCachedQuestions(storage).length, 0);

  // 玩家 2 写入自己的流星雨、单词大战与自定义题
  const meteor2 = new MeteorQuizEngine({ storage });
  meteor2.record.highScore = 2500;
  meteor2.saveRecord();
  const wd2 = new WordDuelEngine({ storage });
  wd2.state.bestStageCleared = 5;
  wd2.saveProgress();
  Profile.addCustomQuestion(storage, {
    subject: 'english', prompt: '妹妹的自定义词：cat', options: ['猫', '狗'], answer: 0
  });
  AIEngine.appendCachedQuestions(storage, [{
    id: 'ai-p2-1', subject: 'math', prompt: 'P2 AI题：1+1=?', options: ['2', '3', '4', '5'], answer: 0
  }]);

  // 摘要应反映当前活跃玩家（妹妹）的 5 款游戏与自定义题
  const sumP2 = Backup.getBackupSummary(storage);
  assert.equal(sumP2.activeProfileName, '妹妹');
  assert.equal(sumP2.profileCount, 2);
  assert.equal(sumP2.hasMeteorQuiz, true);
  assert.equal(sumP2.hasWordDuel, true);
  assert.equal(sumP2.hasBlockAcademy, false);
  assert.equal(sumP2.customQuestionCount, 1);
  assert.ok(sumP2.meteorSummary.includes('2500'));
  assert.ok(sumP2.wordDuelSummary.includes('5/5'));

  // 完整导出并恢复到全新浏览器存储
  const exported = Backup.exportBackup(storage);
  const target = createMemoryStorage();
  const restored = Backup.importBackup(target, JSON.stringify(exported), { mode: 'replace' });
  assert.equal(restored.restoredBlock, true);
  assert.equal(restored.restoredIsland, true);
  assert.equal(restored.restoredAutochess, true);
  assert.equal(restored.restoredMeteor, true);
  assert.equal(restored.restoredWordDuel, true);
  assert.equal(restored.restoredProfiles, 2);

  // 恢复后当前仍为妹妹，流星雨 2500、单词大战 5 关均完好
  assert.equal(Profile.listProfiles(target).activeProfile.name, '妹妹');
  assert.equal(new MeteorQuizEngine({ storage: target }).record.highScore, 2500);
  assert.equal(new WordDuelEngine({ storage: target }).state.bestStageCleared, 5);
  assert.equal(Profile.getCustomQuestions(target).length, 1);

  // 切回默认档案：玩家 1 的 5 款游戏进度全部完好，未混入妹妹数据
  Profile.switchProfile(target, 'default');
  const reloadedBlock1 = new BlockAcademyEngine({ storage: target });
  assert.equal(reloadedBlock1.loadSaved(), true);
  assert.equal(reloadedBlock1.state.score, 111);
  assert.equal(new MeteorQuizEngine({ storage: target }).record.highScore, 900);
  assert.equal(new WordDuelEngine({ storage: target }).state.bestStageCleared, 2);
  assert.equal(Profile.getCustomQuestions(target).length, 0);

  // 删除非默认档案时一并清理该档案的隔离游戏键与 AI 缓存
  Profile.deleteProfile(storage, p2.profile.id);
  assert.equal(storage.getItem(`${MeteorQuizEngine.SAVE_KEY || 'playlearn-meteor-save-v1'}::${p2.profile.id}`), null);
  assert.equal(storage.getItem(`${AIEngine.AI_CACHE_KEY}::${p2.profile.id}`), null);
});

test('V2.10: questions-only backup import merges into active non-default profile without polluting default', () => {
  const storage = createMemoryStorage();
  Profile.setDailyGoal(storage, 20);
  const p2 = Profile.createProfile(storage, { name: '弟弟', avatar: '🐼', gradePackId: 'grade1-starter' });
  assert.equal(p2.ok, true);

  const legacyBackup = {
    app: 'PlayLearn',
    schemaVersion: 1,
    exportedAt: '2026-12-20T00:00:00.000Z',
    data: {
      blockAcademy: { chapter: 1, night: 1 },
      islandAdventure: null,
      customQuestions: [
        { id: 'imp-1', subject: 'math', prompt: '导入题 5+5=?', options: ['10', '9'], answer: 0 }
      ]
    }
  };

  const res = Backup.importBackup(storage, legacyBackup, { mode: 'questions-only' });
  assert.equal(res.addedQuestions, 1);
  assert.equal(Profile.getCustomQuestions(storage).length, 1);

  // 默认档案未被污染
  Profile.switchProfile(storage, 'default');
  assert.equal(Profile.getCustomQuestions(storage).length, 0);
});

test('V2.10: backup restore rolls back atomically when storage write fails mid-restore', () => {
  const initialMeteor = JSON.stringify({ highScore: 777, bestCombo: 5, totalCleared: 10 });
  const initialBlock = JSON.stringify({ chapter: 2, day: 6 });
  let writes = 0;
  const storage = createFailingStorage(
    {
      [Backup.STORAGE_KEYS.blockAcademy]: initialBlock,
      [Backup.STORAGE_KEYS.meteorQuiz]: initialMeteor
    },
    () => {
      writes += 1;
      return writes === 2; // 第 2 次写入抛 QuotaExceededError
    }
  );

  const incoming = {
    app: 'PlayLearn',
    schemaVersion: 1,
    data: {
      blockAcademy: { chapter: 5, day: 24 },
      islandAdventure: { round: 9, badges: ['math'] },
      meteorQuiz: { highScore: 9999, bestCombo: 99, totalCleared: 500 },
      customQuestions: []
    }
  };

  assert.throws(() => Backup.importBackup(storage, incoming, { mode: 'replace' }), /回滚/);
  // 回滚后原有数据完好无损，没有出现半写入状态
  assert.equal(storage.getItem(Backup.STORAGE_KEYS.blockAcademy), initialBlock);
  assert.equal(storage.getItem(Backup.STORAGE_KEYS.meteorQuiz), initialMeteor);
  assert.equal(storage.getItem(Backup.STORAGE_KEYS.islandAdventure), null);
});

test('V2.10: storage write failures never report false success across profile, AI engine, and games', () => {
  const readonlyStorage = createFailingStorage({}, () => true);

  assert.equal(Profile.addCustomQuestion(readonlyStorage, {
    subject: 'math', prompt: '1+2=?', options: ['3', '4'], answer: 0
  }).ok, false);
  assert.equal(Profile.setDailyGoal(readonlyStorage, 30), false);
  assert.equal(Profile.setEnabledPacks(readonlyStorage, ['grade1-starter']).ok, false);
  assert.equal(Profile.createProfile(readonlyStorage, { name: '测试' }).ok, false);
  assert.ok(Profile.getLastSaveError());

  const aiSave = AIEngine.saveConfig(readonlyStorage, { provider: 'deepseek', apiKey: 'sk-1' });
  assert.equal(aiSave.saveOk, false);
  assert.ok(aiSave.saveError);
  const aiCache = AIEngine.appendCachedQuestions(readonlyStorage, [
    { subject: 'math', prompt: '2+2=?', options: ['4', '5'], answer: 0 }
  ]);
  assert.equal(aiCache.ok, false);

  const meteor = new MeteorQuizEngine({ storage: readonlyStorage });
  assert.equal(meteor.saveRecord().ok, false);
  const wd = new WordDuelEngine({ storage: readonlyStorage });
  assert.equal(wd.saveProgress().ok, false);
  const block = new BlockAcademyEngine({ storage: readonlyStorage });
  assert.equal(block.save().ok, false);
});

test('V2.10: Word Duel records game="word-duel" in profile and abortBattle blocks post-exit submissions', () => {
  const storage = createMemoryStorage();
  const engine = new WordDuelEngine({ rng: () => 0.1, storage });
  engine.startBattle({ mode: 'solo', stage: 1, gradeRange: 'g12' });

  // 答错一题：应将 sourceGame 记为 word-duel 且 gamesPlayed 包含 word-duel
  const q = engine.state.p1.question;
  engine.submitAnswer('p1', (q.answer + 1) % 4);
  const loaded = Profile.loadProfile(storage);
  assert.ok(loaded.gamesPlayed.includes('word-duel'));
  assert.equal(loaded.wrongPool.length, 1);
  assert.equal(loaded.wrongPool[0].sourceGame, 'word-duel');

  // 退出战斗后，任何后续提交都被拒绝，不再改变分数或档案
  const totalBefore = Profile.getSummary(storage).dailyTotal;
  engine.abortBattle();
  assert.equal(engine.state.status, 'idle');
  const afterAbort = engine.submitAnswer('p1', 0);
  assert.equal(afterAbort.ok, false);
  assert.equal(Profile.getSummary(storage).dailyTotal, totalBefore);
});
