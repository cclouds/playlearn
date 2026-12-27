const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const Questions = require('../public/shared/questions.js');
const Backup = require('../public/shared/backup.js');
const AIEngine = require('../public/shared/ai-engine.js');
const { WordDictationEngine } = require('../public/games/word-dictation/game.js');
const { MyIslandEngine } = require('../public/games/my-island/game.js');
const { TugOfWarEngine } = require('../public/games/tug-of-war/game.js');
const { AdventureWorldEngine } = require('../public/games/adventure-world/game.js');
const { BlockAcademyEngine } = require('../public/games/block-academy/game.js');
const { GameEngine: IslandEngine } = require('../public/games/island-adventure/game.js');
const { SpiritAutochessEngine } = require('../public/games/spirit-autochess/game.js');
const { MeteorQuizEngine } = require('../public/games/meteor-quiz/game.js');
const { WordDuelEngine } = require('../public/games/word-duel/game.js');

function createMemoryStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('V3.1: Word Dictation supports independent spelling, wrong-word review, retry integrity, profile isolation, and backup', () => {
  const storage = createMemoryStorage();
  const t0 = new Date('2026-12-27T10:00:00.000Z');
  const engine = new WordDictationEngine({ rng: () => 0.2, storage });

  // 按年级开始听写
  const started = engine.startSession({ mode: 'grade', gradeRange: 'g12', roundSize: 4, now: t0 });
  assert.equal(started.ok, true);
  assert.equal(engine.state.queue.length, 4);

  const w1 = engine.state.current.word;
  // 第 1 词故意拼错：进入共享错题本
  for (const ch of 'zzz') engine.inputLetter(ch);
  const miss = engine.submit(t0);
  assert.equal(miss.ok, true);
  assert.equal(miss.correct, false);
  assert.equal(miss.isFirstAttempt, true);
  assert.equal(Profile.getWrongPool(storage, 'english', t0).length, 1);

  // 同词重拼正确：不虚增首次正确数，不清除错词本
  for (const ch of w1) engine.inputLetter(ch);
  const retryOk = engine.submit(t0);
  assert.equal(retryOk.correct, true);
  assert.equal(retryOk.isFirstAttempt, false);
  assert.equal(Profile.getSummary(storage, t0).dailyTotal, 1);
  assert.equal(Profile.getSummary(storage, t0).dailyFirstTryCorrect, 0);
  assert.equal(Profile.getWrongPool(storage, 'english', t0).length, 1);

  // 下一词直接独立拼对
  const w2 = engine.nextWord().word;
  for (const ch of w2) engine.inputLetter(ch);
  const ok2 = engine.submit(t0);
  assert.equal(ok2.correct, true);
  assert.equal(ok2.isFirstAttempt, true);
  assert.equal(engine.record.totalMastered, 1);

  // 切换到错词复习专场：精准抽出刚才拼错的 w1，答对后推进 V3.4 SRS 至第 1 阶（+1 天）
  const wrongRun = engine.startSession({ mode: 'wrong', roundSize: 5, now: t0 });
  assert.equal(wrongRun.ok, true);
  assert.equal(engine.state.current.word.toLowerCase(), w1.toLowerCase());
  assert.equal(engine.state.current.fromWrongPool, true);
  for (const ch of w1) engine.inputLetter(ch);
  const rev = engine.submit(t0);
  assert.equal(rev.correct, true);
  const wrongAfter = Profile.getWrongPool(storage, 'english', t0).find(x => (x.word || '').toLowerCase() === w1.toLowerCase());
  assert.equal(wrongAfter.reviewStage, 1);
  assert.equal(wrongAfter.intervalDays, 1);

  // 多档案隔离 + 备份恢复
  Profile.createProfile(storage, { name: '二宝', avatar: '🐼', gradePackId: 'grade1-starter' });
  const eng2 = new WordDictationEngine({ storage });
  assert.equal(eng2.record.totalMastered, 0);

  const exported = Backup.exportBackup(storage, t0);
  const reopened = createMemoryStorage();
  const imp = Backup.importBackup(reopened, JSON.stringify(exported), { mode: 'replace' });
  assert.equal(imp.restoredWordDictation, true);
  Profile.switchProfile(reopened, 'default');
  assert.equal(new WordDictationEngine({ storage: reopened }).record.totalMastered, 2);
});

test('V3.2: My Learning Island earns coins idempotently, unlocks buildings, raises pets, isolates profiles, and survives backup', () => {
  const storage = createMemoryStorage();
  const day = new Date('2026-12-27T11:00:00.000Z');
  const island = new MyIslandEngine({ rng: () => 0.1, storage });
  const initCoins = island.getState(day).coins;
  assert.equal(initCoins, 30);

  // 答题赚金币 + 重复提交同一题绝不重复给币
  const active = island.startQuiz('math', day);
  const r1 = island.submitQuizAnswer(active.question.answer, day);
  assert.equal(r1.ok, true);
  assert.equal(r1.correct, true);
  assert.ok(r1.earnedCoins >= 15);
  const coinsAfterFirst = island.getState(day).coins;
  const rDup = island.submitQuizAnswer(active.question.answer, day);
  assert.equal(rDup.ok, false);
  assert.equal(rDup.duplicate, true);
  assert.equal(island.getState(day).coins, coinsAfterFirst);

  // 显式 rewardKey 幂等防重复领取
  const g1 = Profile.grantIslandCoins(storage, 40, 'milestone-test-1', day);
  const g2 = Profile.grantIslandCoins(storage, 40, 'milestone-test-1', day);
  assert.equal(g1.added, 40);
  assert.equal(g2.duplicate, true);
  assert.equal(g2.added, 0);

  // 解锁建筑 + 领养/喂养/每日抚摸宠物（每日抚摸防刷）
  const up = island.upgradeBuilding('library', day);
  assert.equal(up.ok, true);
  assert.equal(up.action, 'unlock');
  assert.equal(up.level, 1);

  const adopt = island.adoptPet('cat-scroll', day);
  assert.equal(adopt.ok, true);
  const care1 = island.petDailyCare('cat-scroll', day);
  assert.equal(care1.ok, true);
  const care2 = island.petDailyCare('cat-scroll', day);
  assert.equal(care2.ok, false);
  assert.equal(care2.duplicate, true);

  // 喂食升级
  Profile.grantIslandCoins(storage, 50, 'feed-budget', day);
  const feed1 = island.feedPet('cat-scroll', day);
  const feed2 = island.feedPet('cat-scroll', day);
  assert.equal(feed1.ok, true);
  assert.equal(feed2.ok, true);
  assert.ok(feed2.pet.level >= 2);

  // 档案隔离 & 备份恢复
  Profile.createProfile(storage, { name: '妹妹', avatar: '🎀', gradePackId: 'grade2-bridge' });
  const sisterIsland = new MyIslandEngine({ storage }).getState(day);
  assert.equal(sisterIsland.unlockedBuildingCount, 1); // 仅初始小屋
  assert.equal(sisterIsland.ownedPetCount, 0);

  const exported = Backup.exportBackup(storage, day);
  const reopened = createMemoryStorage();
  Backup.importBackup(reopened, JSON.stringify(exported), { mode: 'replace' });
  Profile.switchProfile(reopened, 'default');
  const restored = new MyIslandEngine({ storage: reopened }).getState(day);
  assert.equal(restored.unlockedBuildingCount, 2);
  assert.equal(restored.ownedPetCount, 1);
  assert.ok(restored.pets.find(p => p.id === 'cat-scroll').level >= 2);
});

test('V3.3: Parent-Child Tug-of-War draws independently from different grades and never interferes across sides', () => {
  const storage = createMemoryStorage();
  const tug = new TugOfWarEngine({ rng: () => 0.9, storage });

  // 蓝方选一年级、红方选六年级，数学专场，验证双方各自抽到对应年级题目
  tug.startMatch({ p1Grade: 1, p2Grade: 6, subjectFilter: 'math', layout: 'face-to-face' });
  assert.equal(tug.state.p1.grade, 1);
  assert.equal(tug.state.p2.grade, 6);

  const g1Ids = new Set(Questions.getActivePool('math', ['grade1-starter']).map(q => q.id));
  const g6Ids = new Set(Questions.getActivePool('math', ['grade6-sprint']).map(q => q.id));
  const p1q0 = tug.state.p1.question;
  const p2q0 = tug.state.p2.question;
  assert.ok(g1Ids.has(p1q0.id) || p1q0.id.includes('g1'), `P1 should get grade 1 question, got ${p1q0.id}`);
  assert.ok(g6Ids.has(p2q0.id) || p2q0.id.includes('g6'), `P2 should get grade 6 question, got ${p2q0.id}`);

  // 蓝方答题：仅推进蓝方题目与绳索位置，红方正在查看的题目保持完全不变！
  const p2Before = tug.state.p2.question;
  const r1 = tug.submitAnswer('p1', p1q0.answer);
  assert.equal(r1.ok, true);
  assert.equal(r1.correct, true);
  assert.ok(tug.state.ropePos < 0);
  assert.equal(tug.state.p2.question, p2Before);

  // 红方答题：仅推进红方题目，蓝方题目保持不变，且不污染孩子档案每日答题数
  const p1Before = tug.state.p1.question;
  const dailyBeforeP2 = Profile.getSummary(storage).dailyTotal;
  const r2 = tug.submitAnswer('p2', p2Before.answer);
  assert.equal(r2.ok, true);
  assert.equal(tug.state.p1.question, p1Before);
  assert.equal(Profile.getSummary(storage).dailyTotal, dailyBeforeP2);

  // 持续拉赢比赛并验证战绩持久化与备份恢复
  while (tug.state.status === 'playing') {
    tug.submitAnswer('p1', tug.state.p1.question.answer);
  }
  assert.equal(tug.state.winner, 'p1');
  assert.equal(tug.record.p1Wins, 1);

  const exported = Backup.exportBackup(storage);
  const reopened = createMemoryStorage();
  const imp = Backup.importBackup(reopened, JSON.stringify(exported), { mode: 'replace' });
  assert.equal(imp.restoredTugOfWar, true);
  assert.equal(new TugOfWarEngine({ storage: reopened }).record.p1Wins, 1);
});

test('V3.4: Smart SRS handles legacy wrong items, failure regression, and adaptive difficulty adjustments', () => {
  const storage = createMemoryStorage();
  const DAY = 24 * 60 * 60 * 1000;
  const t0 = new Date('2026-12-27T08:00:00.000Z');

  // 注入旧版无 nextReviewAt / 无 reviewStage 的历史错题（仅有 rightStreak: 1）
  const legacyProfile = Profile.createEmptyProfile(t0);
  legacyProfile.wrongPool.push({
    id: 'legacy-q1',
    subject: 'science',
    tag: '磁铁',
    prompt: '磁铁同极相斥还是相吸？',
    options: ['相斥', '相吸', '不变', '消失'],
    answer: 0,
    wrongCount: 2,
    rightStreak: 1
  });
  Profile.saveProfile(storage, legacyProfile);

  // 兼容旧错题：应自动映射为 stage 1 且立即到期
  const due = Profile.getDueWrongPool(storage, 'science', t0);
  assert.equal(due.length, 1);
  assert.equal(due[0].reviewStage, 1);

  // 到期答对：升至 stage 2（+3 天），不再是旧版的“第 2 次直接清除”
  Profile.recordAnswer(storage, { question: due[0], isCorrect: true, game: 'meteor-quiz', now: t0 });
  let cur = Profile.getWrongPool(storage, 'science', t0)[0];
  assert.equal(cur.reviewStage, 2);
  assert.equal(cur.intervalDays, 3);

  // 3 天后到期时答错：失败回退（stage 2 -> stage 1），并立即到期
  const t3d = new Date(t0.getTime() + 3 * DAY + 1000);
  Profile.recordAnswer(storage, { question: cur, isCorrect: false, game: 'meteor-quiz', now: t3d });
  cur = Profile.getWrongPool(storage, 'science', t3d)[0];
  assert.equal(cur.reviewStage, 1);
  assert.equal(Profile.getDueWrongPool(storage, 'science', t3d).length, 1);

  // 动态难度调整：连对 3 题升至挑战（level 2），连错 2 题回落至常规（level 1）再连错 2 题降至基础（level 0）
  assert.equal(Profile.getAdaptiveDifficulty(storage, 'math', t0).level, 1);
  for (let i = 0; i < 3; i++) {
    Profile.recordAnswer(storage, {
      question: { id: `ad-ok-${i}`, subject: 'math', tag: '口算', prompt: `${i}+1=?`, options: [`${i + 1}`, '99'], answer: 0 },
      isCorrect: true, game: 'block-academy', now: t0
    });
  }
  assert.equal(Profile.getAdaptiveDifficulty(storage, 'math', t0).level, 2);

  for (let i = 0; i < 2; i++) {
    Profile.recordAnswer(storage, {
      question: { id: `ad-err-a-${i}`, subject: 'math', tag: '口算', prompt: `errA ${i}`, options: ['1', '2'], answer: 0 },
      isCorrect: false, game: 'block-academy', now: t0
    });
  }
  assert.equal(Profile.getAdaptiveDifficulty(storage, 'math', t0).level, 1);

  for (let i = 0; i < 2; i++) {
    Profile.recordAnswer(storage, {
      question: { id: `ad-err-b-${i}`, subject: 'math', tag: '口算', prompt: `errB ${i}`, options: ['1', '2'], answer: 0 },
      isCorrect: false, game: 'block-academy', now: t0
    });
  }
  assert.equal(Profile.getAdaptiveDifficulty(storage, 'math', t0).level, 0);
});

test('V3.5: Photo-to-Quiz enforces privacy confirmation, detects missing/non-vision models, sends multimodal payload, and audits quality', async () => {
  const storage = createMemoryStorage();
  const fakePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  let fetchCalls = 0;
  const fakeFetch = async (url, init) => {
    fetchCalls += 1;
    const body = JSON.parse(init.body);
    assert.ok(Array.isArray(body.messages[1].content));
    assert.equal(body.messages[1].content[1].type, 'image_url');
    assert.equal(body.messages[1].content[1].image_url.url, fakePng);
    return {
      ok: true,
      json: async () => ({
        model: body.model,
        choices: [{
          message: {
            content: JSON.stringify([
              {
                subject: 'math', tag: '乘法',
                prompt: '算一算：12 × 5 = ?',
                options: ['60', '55', '65', '50'],
                answer: 0, explain: '12 × 5 = 60'
              },
              {
                subject: 'math', tag: '错误算式测试',
                prompt: '算一算：8 × 7 = ?',
                options: ['54', '56', '48', '64'], // AI 算错，必须被质量门禁拦截！
                answer: 0, explain: '错算'
              }
            ])
          }
        }]
      })
    };
  };

  // 1. 未勾选确认绝不发起网络请求
  const unconfirmed = await AIEngine.generateQuestionsFromPhoto({
    storage, imageDataUrl: fakePng, confirmedUpload: false, fetchImpl: fakeFetch
  });
  assert.equal(unconfirmed.ok, false);
  assert.equal(unconfirmed.code, 'unconfirmed');
  assert.equal(fetchCalls, 0);

  // 2. 未配置模型时给出明确中文反馈，不发请求
  const unconfigured = await AIEngine.generateQuestionsFromPhoto({
    storage, imageDataUrl: fakePng, confirmedUpload: true, fetchImpl: fakeFetch
  });
  assert.equal(unconfigured.ok, false);
  assert.equal(unconfigured.code, 'unconfigured');
  assert.equal(fetchCalls, 0);

  // 3. 配置纯文本模型（如 deepseek-chat）时提前明确反馈不支持视觉
  AIEngine.saveConfig(storage, {
    provider: 'deepseek',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    visionModel: '',
    apiKey: 'test-only-placeholder'
  });
  const unsupported = await AIEngine.generateQuestionsFromPhoto({
    storage, imageDataUrl: fakePng, confirmedUpload: true, fetchImpl: fakeFetch
  });
  assert.equal(unsupported.ok, false);
  assert.equal(unsupported.code, 'vision-unsupported');
  assert.equal(fetchCalls, 0);

  // 4. 配置可识图模型（qwen-vl-plus），确认后发起真实多模态调用并通过质量门禁剔除错误算式
  AIEngine.saveConfig(storage, {
    provider: 'qwen',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: 'qwen-plus',
    visionModel: 'qwen-vl-plus',
    apiKey: 'test-only-placeholder'
  });
  const okRes = await AIEngine.generateQuestionsFromPhoto({
    storage, imageDataUrl: fakePng, confirmedUpload: true, sourceType: 'paper', grade: '三年级', fetchImpl: fakeFetch
  });
  assert.equal(okRes.ok, true);
  assert.equal(fetchCalls, 1);
  assert.equal(okRes.model, 'qwen-vl-plus');
  assert.equal(okRes.questions.length, 1);
  assert.equal(okRes.questions[0].prompt, '算一算：12 × 5 = ?');
  assert.equal(okRes.qualityReport.rejectedCount, 1);
});

test('V4.0: Learning Adventure World integrates all 5 original games, drives unlocks via real play, isolates profiles, and survives backup', () => {
  const storage = createMemoryStorage();
  const world = new AdventureWorldEngine({ storage });

  // 初始状态：仅第 1 关（方块防线 1-1）解锁，其余锁定
  const s0 = world.getState();
  assert.equal(s0.nodes.length, 10);
  assert.equal(s0.nodes.find(n => n.id === 'node-block-1').unlocked, true);
  assert.equal(s0.nodes.find(n => n.id === 'node-island-1').unlocked, false);

  // 试图挑战未解锁关卡被拦截
  assert.equal(world.startExpedition('node-island-1').ok, false);

  // 1. 从地图出征方块学园，真实游玩答对 1 题 -> 返回同步后解锁 1-2 与精灵群岛 2-1，获装备方块守护盾
  const exp1 = world.startExpedition('node-block-1');
  assert.equal(exp1.ok, true);
  assert.ok(exp1.launchUrl.includes('../block-academy/?from=world&worldNode=node-block-1'));
  const block = new BlockAcademyEngine({ rng: () => 0.1, storage });
  block.startBonus('chest', 'math');
  block.submitQuizAnswer(block.state.quiz.question.answer);

  const sync1 = world.syncFromProfile();
  assert.equal(sync1.newlyCompleted.length, 1);
  assert.equal(sync1.newlyCompleted[0].node.id, 'node-block-1');
  assert.equal(sync1.state.nodes.find(n => n.id === 'node-island-1').unlocked, true);
  assert.equal(sync1.state.gear.find(g => g.id === 'gear-block-shield').unlocked, true);

  // 2. 依次真实游玩精灵岛冒险、精灵自走棋、知识流星雨、单词大战，全部串联解锁！
  const island = new IslandEngine({ rng: () => 0, storage });
  island.rollDice();
  island.submitAnswer(island.state.encounter.question.answer);

  const chess = new SpiritAutochessEngine({ rng: () => 0.2, storage });
  const cq = chess.startQuiz('gold', 'science');
  chess.submitQuizAnswer(cq.quiz.question.answer);

  const meteor = new MeteorQuizEngine({ rng: () => 0.2, storage });
  meteor.startRun({ duration: 60, subjectFilter: 'chinese' });
  meteor.submitAnswer(meteor.state.meteor.question.answer);
  meteor.submitAnswer(meteor.state.meteor.question.answer);

  const wd = new WordDuelEngine({ rng: () => 0.2, storage });
  wd.startBattle({ mode: 'solo', stage: 1, gradeRange: 'g12' });
  wd.submitAnswer('p1', wd.state.p1.question.answer);
  wd.submitAnswer('p1', wd.state.p1.question.answer);

  const syncAll = world.syncFromProfile();
  assert.equal(syncAll.state.stage1CompleteCount, 5);
  assert.equal(syncAll.state.canClaimGrandChest, true);
  assert.equal(syncAll.state.gear.find(g => g.id === 'gear-grand-cape').unlocked, true);

  // 切换职业、装备装备、领取总宝箱（防重复领取）
  assert.equal(world.setHeroClass('mage').ok, true);
  assert.equal(world.toggleEquipGear('gear-block-shield').ok, true);
  const chest1 = world.claimGrandChest();
  assert.equal(chest1.ok, true);
  const chest2 = world.claimGrandChest();
  assert.equal(chest2.ok, false);
  assert.equal(chest2.duplicate, true);

  // 档案隔离 & 备份恢复
  Profile.createProfile(storage, { name: '小妹', avatar: '🦊', gradePackId: 'grade1-starter' });
  const sisterWorld = new AdventureWorldEngine({ storage }).getState();
  assert.equal(sisterWorld.completedCount, 0);
  assert.equal(sisterWorld.hero.classId, 'explorer');

  const exported = Backup.exportBackup(storage);
  const reopened = createMemoryStorage();
  Backup.importBackup(reopened, JSON.stringify(exported), { mode: 'replace' });
  Profile.switchProfile(reopened, 'default');
  const restoredWorld = new AdventureWorldEngine({ storage: reopened }).getState();
  assert.equal(restoredWorld.stage1CompleteCount, 5);
  assert.equal(restoredWorld.hero.classId, 'mage');
  assert.equal(restoredWorld.grandChestClaimed, true);
  assert.equal(restoredWorld.gear.find(g => g.id === 'gear-block-shield').equipped, true);
});
