const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Profile = require('../public/shared/profile.js');
const Questions = require('../public/shared/questions.js');
const Curriculum = require('../public/shared/curriculum.js');
const CurriculumRunner = require('../public/shared/curriculum-runner.js');
const MistakeDungeon = require('../public/shared/mistake-dungeon.js');
const DailyAdventure = require('../public/shared/daily-adventure.js');
const Updater = require('../public/shared/updater.js');
const Sync = require('../public/shared/sync-client.js');
const Backup = require('../public/shared/backup.js');

const { MathTDEngine, WAVES, HERO_SKILL_TREE } = require('../public/games/math-td/game.js');
const { KnowledgeRacingEngine } = require('../public/games/knowledge-racing/game.js');
const { LittleShopEngine } = require('../public/games/little-shop/game.js');
const { OpenWorldEngine, HIDDEN_ZONES } = require('../public/games/open-world/game.js');
const { VoxelSandboxEngine, BLUEPRINTS } = require('../public/games/voxel-sandbox/game.js');
const { WeeklyChallengeEngine } = require('../public/games/weekly-challenge/game.js');
const { SpriteDexEngine } = require('../public/games/sprite-dex/game.js');
const { AICoachEngine } = require('../public/games/ai-coach/game.js');
const { FamilyOnlineClient } = require('../public/games/family-online/game.js');
const { createFamilyHubServer } = require('../server/family-hub.cjs');

function createStore() {
  const map = new Map();
  return {
    get length() { return map.size; },
    key(i) { return Array.from(map.keys())[i] ?? null; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
    clear() { map.clear(); }
  };
}

test('V11.1 Math TD: 30 waves, hero skill tree, random maps & terrain, 6 enemy archetypes, snapshot resume', () => {
  const st = createStore();
  assert.equal(WAVES.length, 30, 'math-td must have 30 full waves');
  assert.equal(HERO_SKILL_TREE.length, 9, 'math-td must have 3 branches x 3 nodes hero skill tree');

  const td = new MathTDEngine({ storage: st, rng: () => 0.35 });
  // Hero skill tree prerequisite check & upgrade
  assert.equal(td.upgradeHeroSkill('blade-2').ok, false, 'tier 2 requires tier 1');
  assert.equal(td.upgradeHeroSkill('blade-1').ok, true);
  assert.equal(td.upgradeHeroSkill('blade-2').ok, true);
  assert.ok(td.getHeroBonuses().damageMult > 1.0);

  // Random map switching changes path & terrain
  const randState = td.switchMap('random-seed-42');
  assert.ok(randState.mapSeed === 'random-seed-42');
  assert.ok(Object.keys(randState.terrain).length >= 3);

  // Splitter enemy splits into 2 mini slimes on death
  td.resetRun('classic');
  td.state.wave = 3; // Next is wave 4 with splitter
  td.startNextWave();
  for (let i = 0; i < 40 && !td.state.enemies.some(e => e.splits); i++) td.tick(0.1);
  const splitter = td.state.enemies.find(e => e.splits);
  assert.ok(splitter, 'wave 4 should spawn splitter enemy');
  splitter.hp = 0;
  td.cleanupDeadEnemies();
  assert.equal(td.state.enemies.filter(e => e.isSplitChild).length, 2, 'splitter must spawn 2 mini slimes');

  // Snapshot round-trip
  td.placeTower(2, 2, 'arrow');
  const snap = td.exportSnapshot();
  assert.ok(snap && snap.towers.length === 1 && snap.wave === 4);
  const td2 = new MathTDEngine({ storage: st });
  assert.equal(td2.restoreSnapshot(snap).ok, true);
  assert.equal(td2.state.wave, 4);
  assert.equal(td2.state.towers.length, 1);
});

test('V11.1 Knowledge Racing: items & shield block, track physics, shortcuts, ghost trail & snapshot', () => {
  const st = createStore();
  const race = new KnowledgeRacingEngine(st, { rng: () => 0.3 });
  race.saveData.racesFinished = 2; // unlock snow track
  race.startRace('ghost', 'snow');
  assert.equal(race.race.physics.label, '冰面漂移');

  // Held item combat + shield block
  const p1 = race.race.racers[0];
  p1.heldItem = { id: 'rocket', name: '英语火箭推进', icon: '🚀' };
  const beforePos = p1.pos;
  assert.equal(race.useHeldItem('p1').ok, true);
  assert.ok(p1.pos > beforePos + 100);

  // Shortcut entry with boost/shield
  const sc = race.race.shortcuts[0];
  p1.pos = sc.pos - 5;
  p1.lane = sc.lane;
  p1.shield = true;
  p1.speed = 120;
  race.step(0.08);
  assert.equal(p1.shortcuts, 1, 'player should trigger hidden track shortcut');

  // Snapshot restore
  const snap = race.exportSnapshot();
  assert.ok(snap && snap.trackId === 'snow');
  const race2 = new KnowledgeRacingEngine(st, { rng: () => 0.3 });
  assert.equal(race2.restoreSnapshot(snap).ok, true);
  assert.equal(race2.race.track.id, 'snow');

  // Finish race saves ghost trail & prevents duplicate settlement
  for (let i = 0; i < 1500 && !race.race.finished; i++) race.step(0.1);
  assert.equal(race.race.finished, true);
  assert.ok(Array.isArray(race.saveData.ghostTrails.snow) && race.saveData.ghostTrails.snow.length > 0);
  assert.equal(race.finishRace(), null, 'second finishRace call must be blocked');
});

test('V11.1 Little Shop: perishables/spoilage, competitors, marketing campaigns, employee training & snapshot', () => {
  const st = createStore();
  const shop = new LittleShopEngine(st, { rng: () => 0.25 });
  assert.equal(shop.getCompetitorStatus().length, 2);
  assert.equal(shop.activateMarketing('flyer').ok, true);
  assert.equal(shop.saveData.today.marketingCost, 6);

  assert.equal(shop.trainEmployee('cashier').ok, true);
  assert.equal(shop.saveData.employees.cashier, 1);

  // Perishable shelf-life advances & spoils after 2 days
  const initialApple = shop.saveData.inventory.apple;
  assert.ok(initialApple > 0);
  const l1 = shop.getTodayLedger();
  assert.equal(shop.settleDayProfit(l1.netProfit).correct, true);
  assert.equal(shop.getPerishableSummary('apple').nearExpiry, initialApple, 'day 2 apples become near expiry');
  assert.equal(shop.applyClearanceDiscount('apple').ok, true);
  const l2 = shop.getTodayLedger();
  assert.equal(shop.settleDayProfit(l2.netProfit).correct, true);
  assert.equal(shop.saveData.inventory.apple, 0, 'unbought expired apples are removed on day 3');
  assert.ok(shop.saveData.today.spoilageLoss > 0, 'expired goods record real spoilage loss');

  // Snapshot
  shop.buyStock('pencil', 3);
  shop.generateCustomer();
  const snap = shop.exportSnapshot();
  const shop2 = new LittleShopEngine(st);
  shop2.restoreSnapshot(snap);
  assert.ok(shop2.currentCustomer && shop2.currentCustomer.id === snap.currentCustomer.id);
});

test('V11.1 Open World (Sprite Exploration): hidden zones, 3-member team synergy, turn-based combat & snapshot', () => {
  const st = createStore();
  const ow = new OpenWorldEngine({ storage: st, rng: () => 0.3 });
  assert.equal(HIDDEN_ZONES.length, 3);

  // Discover hidden mist forest at (10, 16)
  const moveRes = ow.moveTo(10, 16);
  assert.equal(moveRes.newlyHidden.length, 1);
  assert.equal(moveRes.newlyHidden[0].id, 'hidden-mist-forest');

  // 3-member team + synergy
  const state = ow.getState();
  assert.equal(state.team.length, 3);
  assert.ok(state.synergy.bonuses.length >= 1);

  // Start turn-based battle against hidden guardian
  const bt = ow.startTurnBattle({ hiddenZoneId: 'hidden-mist-forest' });
  assert.equal(bt.ok, true);
  assert.equal(ow.switchBattleMember(1).ok, true);
  assert.equal(ow.activeBattle.activeIndex, 1);
  assert.equal(ow.submitTurnAction('guard').ok, true);
  assert.ok(ow.activeBattle.shield >= 0);

  // Snapshot restore mid-battle
  const snap = ow.exportSnapshot();
  assert.ok(snap && snap.battle.turn === 2);
  const ow2 = new OpenWorldEngine({ storage: st });
  assert.equal(ow2.restoreSnapshot(snap).ok, true);
  assert.equal(ow2.activeBattle.turn, 2);

  // Finish battle by solving quiz skills
  for (let i = 0; i < 12 && ow.activeBattle.status === 'fighting'; i++) {
    ow.submitTurnAction('skill', ow.activeBattle.question.answer);
  }
  assert.equal(ow.activeBattle.status, 'victory');
});

test('V11.1 Voxel Sandbox: blueprints, resource gathering, automation network & offline share code', () => {
  const st = createStore();
  const vx = new VoxelSandboxEngine(st, { rng: () => 0.4 });
  assert.equal(BLUEPRINTS.length, 5);

  // Resource gathering + tool upgrade
  const gRes = vx.gatherResource('tech');
  assert.equal(gRes.ok, true);
  assert.ok(gRes.gained.power >= 1);

  // Build factory blueprint -> automation activates and produces materials
  vx.state.activeBlueprintId = 'bp-factory';
  const bp = BLUEPRINTS.find(b => b.id === 'bp-factory');
  for (const [coord, mat] of Object.entries(bp.blocks)) {
    const [x, y, z] = coord.split(',').map(Number);
    vx.placeBlock(x, y, z, mat, 0);
  }
  const prog = vx.getBlueprintProgress('bp-factory');
  assert.equal(prog.done, true);
  const claim = vx.claimBlueprintReward('bp-factory');
  assert.equal(claim.ok, true);
  assert.equal(claim.duplicate, false);
  assert.equal(vx.claimBlueprintReward('bp-factory').duplicate, true, 'blueprint reward is idempotent');

  const auto = vx.getAutomationState();
  assert.ok(auto.activeHarvesters >= 1 && auto.yieldPerCycle >= 1);
  const prod = vx.tickAutomation();
  assert.equal(prod.ok, true);
  assert.ok(prod.produced > 0);

  // Offline share code export/import + checksum rejection
  const code = vx.exportShareCode();
  assert.ok(code.startsWith('PLVX1-'));
  const imp = vx.importShareCode(code, '好友城堡');
  assert.equal(imp.ok, true);
  assert.equal(imp.work.name, '好友城堡');
  assert.equal(vx.importShareCode('PLVX1-badsum-e30=').ok, false, 'tampered share code must be rejected');
});

test('V11.2 Adaptive Difficulty: scales question difficulty & game challengeScale by firstTryRate, responseMs & missStreak', () => {
  const st = createStore();
  const q = { id: 'ad-1', subject: 'math', tag: '时间换算', prompt: '1时=?', options: ['60分', '100分'], answer: 0, explain: '60分' };
  // 2 consecutive fast correct -> level 2 (挑战)
  Profile.recordAnswer(st, { question: q, isCorrect: true, responseMs: 2500, game: 'math-td' });
  Profile.recordAnswer(st, { question: q, isCorrect: true, responseMs: 2800, game: 'math-td' });
  const high = Profile.getAdaptiveDifficulty(st, 'math');
  assert.equal(high.level, 2);
  assert.ok(high.challengeScale.enemyHpScale > 1.0);
  assert.ok(high.challengeScale.rewardMultiplier > 1.0);

  // Consecutive failures -> drops down to level 0 (基础)
  Profile.recordAnswer(st, { question: q, isCorrect: false, responseMs: 16000, game: 'math-td' });
  Profile.recordAnswer(st, { question: q, isCorrect: false, responseMs: 17000, game: 'math-td' });
  Profile.recordAnswer(st, { question: q, isCorrect: false, responseMs: 18000, game: 'math-td' });
  const low = Profile.getAdaptiveDifficulty(st, 'math');
  assert.equal(low.level, 0);
  assert.ok(low.challengeScale.enemyHpScale < 1.0);
  assert.equal(low.challengeScale.hintBudget, 3);
});

test('V11.3 Curriculum: real chapter-scoped play, honest scoring, non-curriculum & leak guards, reward parity & profile/chapter isolation', () => {
  const st = createStore();
  // Apply 三年级上册 第一单元 时、分、秒
  const applied = Curriculum.applyChapterPreset(st, 'g3-math-t1-u1', '人教版');
  assert.equal(applied.ok, true);
  assert.equal(applied.campaign.stages.length, 4);
  assert.ok(applied.campaign.boss.name.includes('时光沙漏'));

  // All exposed stage hrefs resolve cleanly with curriculum=1 & matching chapterKey
  for (const ch of Curriculum.listChapters()) {
    const tmp = createStore();
    const res = Curriculum.applyChapterPreset(tmp, ch.id, '人教版');
    for (const s of res.campaign.stages) {
      const qs = s.href.slice(s.href.indexOf('?'));
      const launch = Curriculum.resolveCurriculumLaunch(tmp, qs, s.gameId);
      assert.equal(launch.active, true, `expected ${ch.id} stage ${s.stageKey} (${s.gameId}) to activate`);
      assert.equal(launch.chapterKey, res.campaign.chapterKey);
    }
  }

  // 1) Ordinary (non-curriculum) Knowledge Racing & Math TD must NEVER advance curriculum progress
  const normalRace = new KnowledgeRacingEngine(st, { rng: () => 0.3 });
  normalRace.startRace('ai', 'forest');
  for (let i = 0; i < 1500 && !normalRace.race.finished; i++) normalRace.step(0.1);
  assert.equal(normalRace.race.finished, true);
  assert.equal(Curriculum.buildChapterCampaign(st).clearedCount, 0, 'ordinary race must not credit curriculum');

  const normalTd = new MathTDEngine({ storage: st, rng: () => 0.3 });
  normalTd.placeTower(2, 2, 'arrow');
  normalTd.placeTower(2, 4, 'arrow');
  normalTd.startNextWave();
  for (let i = 0; i < 400 && normalTd.state.status === 'playing'; i++) normalTd.tick(0.1);
  assert.equal(Curriculum.buildChapterCampaign(st).clearedCount, 0, 'ordinary TD run must not credit curriculum');

  // 2) Math TD in curriculum mode: 0 answers or leaked enemies must NOT clear stage/boss
  const bossStage = applied.campaign.stages.find(s => s.isBoss);
  const bossLaunch = Curriculum.resolveCurriculumLaunch(st, bossStage.href.slice(bossStage.href.indexOf('?')), 'math-td');
  assert.equal(bossLaunch.active, true);

  // 2a) Unanswered wave clear -> rejected
  const tdNoAns = new MathTDEngine({ storage: st, curriculumLaunch: bossLaunch, rng: () => 0.3 });
  tdNoAns.state.gold = 999;
  for (const [c, r, tp] of [[2, 2, 'frost'], [3, 2, 'tesla'], [4, 2, 'laser'], [5, 2, 'tesla'], [6, 2, 'laser']]) {
    const p = tdNoAns.placeTower(c, r, tp);
    if (p.ok) { tdNoAns.upgradeTower(p.tower.id); tdNoAns.upgradeTower(p.tower.id); }
  }
  tdNoAns.startNextWave();
  for (let i = 0; i < 600 && tdNoAns.state.status === 'playing'; i++) tdNoAns.tick(0.1);
  assert.equal(tdNoAns.state.lives, 12, 'defense cleared wave without leaks');
  assert.equal(tdNoAns.state.curriculumStats.settled, false, '0-answer wave clear must not settle curriculum boss');
  assert.equal(Curriculum.buildChapterCampaign(st).bossDefeated, false);

  // 2b) Answered questions + leaked enemy -> rejected
  const tdLeaked = new MathTDEngine({ storage: st, curriculumLaunch: bossLaunch, rng: () => 0.3 });
  for (let i = 0; i < 5; i++) {
    const qRes = tdLeaked.openMathQuiz('addsub');
    assert.ok(['时间换算', '认识时间'].includes(qRes.quiz.question.tag), `expected time tag, got ${qRes.quiz.question.tag}`);
    tdLeaked.submitMathQuiz(qRes.quiz.question.answer);
  }
  tdLeaked.startNextWave(); // no towers -> enemies leak
  for (let i = 0; i < 600 && tdLeaked.state.status === 'playing'; i++) tdLeaked.tick(0.1);
  assert.ok(tdLeaked.state.curriculumStats.livesLost > 0);
  assert.equal(tdLeaked.state.curriculumStats.settled, false, 'leaked wave must not settle curriculum boss');
  assert.equal(Curriculum.buildChapterCampaign(st).bossDefeated, false);

  // 2c) Real first-attempt answers (4/5 = 80%) + 0-leak defense -> passes with real accuracy 80 (never hardcoded 90) & exact reward (60 coins, 90 XP)
  const coinsBeforeBoss = Profile.loadProfile(st).islandHome.coins;
  const tdHonest = new MathTDEngine({ storage: st, curriculumLaunch: bossLaunch, rng: () => 0.3 });
  tdHonest.state.gold = 999;
  for (const [c, r, tp] of [[2, 2, 'frost'], [3, 2, 'tesla'], [4, 2, 'laser'], [5, 2, 'tesla'], [6, 2, 'laser']]) {
    const p = tdHonest.placeTower(c, r, tp);
    if (p.ok) { tdHonest.upgradeTower(p.tower.id); tdHonest.upgradeTower(p.tower.id); }
  }
  for (let i = 0; i < 5; i++) {
    const qRes = tdHonest.openMathQuiz('addsub');
    const q = qRes.quiz.question;
    // Deliberately answer 1 wrong and 4 right -> exact 80%
    const pick = i === 0 ? (q.answer + 1) % q.options.length : q.answer;
    tdHonest.submitMathQuiz(pick);
  }
  const coinsAfterQuiz = Profile.loadProfile(st).islandHome.coins;
  tdHonest.startNextWave();
  for (let i = 0; i < 600 && tdHonest.state.status === 'playing'; i++) tdHonest.tick(0.1);
  assert.equal(tdHonest.state.curriculumStats.settled, true);
  assert.equal(tdHonest.state.curriculumStats.lastSettlement.accuracy, 80, 'accuracy must be computed honestly from real answers');
  assert.equal(tdHonest.state.curriculumStats.lastSettlement.rewardCoins, bossStage.rewardCoins);
  assert.equal(tdHonest.state.curriculumStats.lastSettlement.rewardXp, bossStage.rewardXp);
  assert.equal(Profile.loadProfile(st).islandHome.coins - coinsAfterQuiz, bossStage.rewardCoins, 'exact boss coin reward granted');
  assert.ok(Profile.loadProfile(st).islandHome.coins >= coinsBeforeBoss + bossStage.rewardCoins);

  // Repeat settlement is deduped
  const dupRes = Curriculum.recordCurriculumStageResult(st, {
    chapterKey: bossLaunch.chapterKey,
    stageKey: bossLaunch.stageKey,
    isBoss: true,
    expectedProfileId: bossLaunch.ownerProfileId,
    firstAttemptTotal: 5,
    firstAttemptCorrect: 5
  });
  assert.equal(dupRes.reward.duplicate, true);

  // 3) Knowledge Racing in curriculum mode: 0 answers rejected; real chapter answers pass with real accuracy
  const raceStage = applied.campaign.stages.find(s => s.gameId === 'knowledge-racing' && !s.isBoss);
  assert.ok(raceStage, 'unit 1 must expose knowledge-racing stage');
  const raceLaunch = Curriculum.resolveCurriculumLaunch(st, raceStage.href.slice(raceStage.href.indexOf('?')), 'knowledge-racing');
  const currRaceEmpty = new KnowledgeRacingEngine(st, { curriculumLaunch: raceLaunch, rng: () => 0.3 });
  currRaceEmpty.startRace('solo', 'forest');
  for (let i = 0; i < 1500 && !currRaceEmpty.race.finished; i++) currRaceEmpty.step(0.1);
  assert.equal(currRaceEmpty.race.result.curriculumSettlement.passed, false, '0-answer curriculum race must fail');

  const currRaceReal = new KnowledgeRacingEngine(st, { curriculumLaunch: raceLaunch, rng: () => 0.3 });
  currRaceReal.startRace('solo', 'forest');
  for (let i = 0; i < 4; i++) {
    const q = currRaceReal.drawMathQuiz();
    assert.ok(['时间换算', '认识时间'].includes(q.tag));
    currRaceReal.answerMathBoost(i === 0 ? (q.answer + 1) % q.options.length : q.answer, 'p1');
  }
  for (let i = 0; i < 1500 && !currRaceReal.race.finished; i++) currRaceReal.step(0.1);
  assert.equal(currRaceReal.race.result.curriculumSettlement.passed, true);
  assert.equal(currRaceReal.race.result.curriculumSettlement.accuracy, 75, '3/4 real answers must yield 75%');

  // 4) Other exposed games via shared CurriculumStageSession (little-shop, voxel-sandbox, meteor-quiz) + chapter/profile isolation
  Curriculum.applyChapterPreset(st, 'g3-math-t1-u2', '人教版'); // 万以内加减 -> stage 2 is little-shop
  const u2Camp = Curriculum.buildChapterCampaign(st);
  const shopStage = u2Camp.stages.find(s => s.gameId === 'little-shop');
  assert.ok(shopStage, 'unit 2 must expose little-shop stage');
  const shopLaunch = Curriculum.resolveCurriculumLaunch(st, shopStage.href.slice(shopStage.href.indexOf('?')), 'little-shop');
  const shopSess = new CurriculumRunner.CurriculumStageSession(st, shopLaunch, { rng: () => 0.3 });
  for (let i = 0; i < shopStage.targetCorrect; i++) {
    const q = shopSess.drawNextQuestion();
    assert.ok(['万以内加减', '加减运算'].includes(q.tag));
    shopSess.submitChoice(q.answer);
  }
  assert.equal(shopSess.settled, true);
  assert.equal(shopSess.settlement.passed, true);
  assert.equal(shopSess.settlement.accuracy, 100);
  assert.equal(shopSess.settlement.rewardCoins, shopStage.rewardCoins);

  // Switching textbook chapter invalidates stale session & old snapshot
  const u3Applied = Curriculum.applyChapterPreset(st, 'g3-math-t1-u3', '人教版'); // 测量 -> stage 2 is voxel-sandbox
  const qMeas = Curriculum.pickCurriculumQuestion(st, 'math');
  assert.ok(['测量', '单位换算', '质量单位'].includes(qMeas.tag));

  const staleRes = Curriculum.recordCurriculumStageResult(st, {
    chapterKey: u2Camp.chapterKey,
    stageKey: shopStage.stageKey,
    expectedProfileId: shopLaunch.ownerProfileId,
    firstAttemptTotal: 4,
    firstAttemptCorrect: 4
  });
  assert.equal(staleRes.ok, false, 'stale chapter settlement must be blocked after chapter switch');

  // Old TD snapshot from chapter 1 must NOT carry chapter 1 curriculumStats into chapter 3
  const tdSnapOld = tdHonest.exportSnapshot();
  const u3TdStage = u3Applied.campaign.stages.find(s => s.gameId === 'math-td');
  const u3TdLaunch = Curriculum.resolveCurriculumLaunch(st, u3TdStage.href.slice(u3TdStage.href.indexOf('?')), 'math-td');
  const tdNewChap = new MathTDEngine({ storage: st, curriculumLaunch: u3TdLaunch, rng: () => 0.3 });
  tdNewChap.restoreSnapshot(tdSnapOld);
  assert.equal(tdNewChap.state.curriculumStats.firstAttemptTotal, 0, 'restoring old chapter snapshot must not inherit old curriculum answers');
  assert.equal(tdNewChap.state.curriculumStats.chapterKey, u3TdLaunch.chapterKey);

  // Switching profile blocks cross-profile settlement
  const voxelStage = u3Applied.campaign.stages.find(s => s.gameId === 'voxel-sandbox');
  const voxelLaunch = Curriculum.resolveCurriculumLaunch(st, voxelStage.href.slice(voxelStage.href.indexOf('?')), 'voxel-sandbox');
  const voxelSess = new CurriculumRunner.CurriculumStageSession(st, voxelLaunch, { rng: () => 0.3 });
  const createdProf = Profile.createProfile(st, { name: '二宝', avatar: '🐼' });
  assert.equal(createdProf.ok, true);
  Profile.switchProfile(st, createdProf.id || createdProf.profile?.id);
  const crossAttempt = voxelSess.recordQuestionAttempt(voxelSess.drawNextQuestion(), true);
  assert.equal(crossAttempt.ok, false);
  assert.equal(crossAttempt.stale, true, 'profile switch must prevent cross-profile curriculum recording');
});

test('V11.4 Mistake-to-Level Dungeon: generates variants, verifies mastery honestly, and respects SRS intervals', () => {
  const st = createStore();
  const t0 = new Date('2027-01-01T10:00:00Z');
  const wrongQ = {
    id: 'md-orig-1', subject: 'math', tag: '时间换算',
    prompt: '2 小时等于多少分钟？', options: ['120 分钟', '100 分钟', '60 分钟', '180 分钟'], answer: 0,
    explain: '1 小时 = 60 分钟，2 × 60 = 120 分钟。'
  };
  Profile.recordAnswer(st, { question: wrongQ, isCorrect: false, game: 'math-td', now: t0 });

  const built = MistakeDungeon.buildMistakeLevel(st, { now: t0, rng: () => 0.4 });
  assert.equal(built.ok, true);
  assert.equal(built.session.stages.length, 4);
  assert.notEqual(built.session.stages[1].question.prompt, wrongQ.prompt, 'variant must differ from original prompt');

  // Pass all 4 stages on first try without hints -> verifies mastery & advances due wrong item SRS stage 0 -> 1
  for (let i = 0; i < 4; i++) {
    const q = built.session.stages[i].question;
    const res = MistakeDungeon.submitMistakeStageAnswer(st, built.session, q.answer, { now: t0, responseMs: 3200 });
    assert.equal(res.ok, true);
    assert.equal(res.correct, true);
  }
  assert.equal(built.session.completed, true);
  assert.equal(built.session.masteryVerified, true);
  assert.equal(built.session.srsResult.type, 'advanced');
  assert.equal(built.session.srsResult.stage, 1);

  // Trying again immediately before due date must NOT skip SRS stage
  const built2 = MistakeDungeon.buildMistakeLevel(st, { wrongId: 'md-orig-1', now: new Date('2027-01-01T12:00:00Z') });
  for (let i = 0; i < 4; i++) {
    MistakeDungeon.submitMistakeStageAnswer(st, built2.session, built2.session.stages[i].question.answer, { now: new Date('2027-01-01T12:00:00Z') });
  }
  assert.equal(built2.session.srsResult.type, 'early-practice', 'non-due practice must not jump SRS stage');
});

test('V11.5–V11.8: Season & Decors, Sprite Skill Tree & Branches & Expeditions, AI Private Teacher Privacy, and LAN Parent Dungeon', async () => {
  const st = createStore();
  // V11.5 Season + limited home decor
  const wc = new WeeklyChallengeEngine({ storage: st });
  const profile = Profile.loadProfile(st);
  profile.weeklyChallenge.seasonPoints = 200;
  Profile.saveProfile(st, profile);
  const wState = wc.getState();
  assert.equal(wState.seasonRank.id, 'gold');
  const decClaim = wc.claimSeasonMilestone('decor-star-arch');
  assert.equal(decClaim.ok, true);
  assert.ok(Profile.loadProfile(st).islandHome.decorations.includes('decor-star-arch'));

  // V11.6 Sprite skill tree, squad synergy, evolution branch, expedition
  const sd = new SpriteDexEngine({ storage: st, rng: () => 0.2 });
  const prof2 = Profile.loadProfile(st);
  prof2.islandHome.coins = 300;
  prof2.spriteCodex.owned['sp-ch-01'] = { id: 'sp-ch-01', level: 4, exp: 0, stage: 2, skillLevel: 1, skillNodes: {}, branch: null, bond: 20, capturedAt: Date.now() };
  prof2.spriteCodex.owned['sp-ma-01'] = { id: 'sp-ma-01', level: 3, exp: 0, stage: 1, skillLevel: 1, skillNodes: {}, branch: null, bond: 20, capturedAt: Date.now() };
  prof2.spriteCodex.owned['sp-en-01'] = { id: 'sp-en-01', level: 3, exp: 0, stage: 1, skillLevel: 1, skillNodes: {}, branch: null, bond: 20, capturedAt: Date.now() };
  Profile.saveProfile(st, prof2);
  assert.equal(sd.upgradeSpriteSkillNode('sp-ch-01', 'atk-master').ok, true);
  assert.equal(sd.chooseEvolutionBranch('sp-ch-01', 'vanguard').ok, true);
  assert.equal(sd.toggleSquadMember('sp-ch-01').ok, true);
  assert.equal(sd.toggleSquadMember('sp-ma-01').ok, true);
  assert.equal(sd.toggleSquadMember('sp-en-01').ok, true);
  assert.ok(sd.getState().squadSynergy.length >= 1);
  const disp = sd.dispatchExpedition('sp-ma-01', 'exp-crystal');
  assert.equal(disp.ok, true);
  const qSample = Questions.BUILTIN_QUESTIONS.math[0];
  Profile.recordAnswer(st, { question: qSample, isCorrect: true, game: 'math-td' });
  Profile.recordAnswer(st, { question: qSample, isCorrect: true, game: 'math-td' });
  assert.equal(sd.claimExpedition(disp.expedition.id).ok, true);

  // V11.8 AI Private Teacher: error cause + offline personalized explanation + strict consent gate
  const coach = new AICoachEngine({ storage: st });
  const tut = coach.startSocraticTutor(qSample);
  assert.ok(tut.tutor.diagnosis && tut.tutor.diagnosis.category);
  assert.ok(tut.tutor.personalizedExplain);
  const offlineRes = await coach.askTutorFollowUp('为什么这样算？', { requireConsent: true });
  assert.equal(offlineRes.source, 'local-fallback');
  assert.equal(coach.setParentAiConsent(true).parentAiConsent, true);

  // V11.7 LAN Parent-Child Dungeon + Family Shared Quests on real local server
  const srv = createFamilyHubServer({});
  await new Promise(resolve => srv.listen(0, '127.0.0.1', resolve));
  try {
    const baseUrl = `http://127.0.0.1:${srv.address().port}`;
    const childClient = new FamilyOnlineClient({ storage: createStore(), serverUrl: baseUrl });
    const parentClient = new FamilyOnlineClient({ storage: createStore(), serverUrl: baseUrl });
    const created = await childClient.createRoom({ playerName: '小明', role: 'child', mode: 'parent-dungeon', subject: 'math' });
    assert.equal(created.ok, true);
    const joined = await parentClient.joinRoom({ roomCode: created.roomCode, playerName: '妈妈', role: 'parent' });
    assert.equal(joined.ok, true);
    await childClient.startMatch(4);
    const roomInternal = srv._internal.rooms.get(created.roomCode);
    const ansIdx = roomInternal.rounds[0].answer;
    await parentClient.submitAnswer(ansIdx);
    const childHit = await childClient.submitAnswer(ansIdx);
    assert.equal(childHit.ok, true);
    assert.equal(childHit.room.comboStrikes, 1, 'child + parent correct in same round triggers combo strike');

    const fq = await childClient.fetchFamilyQuests();
    assert.equal(fq.ok, true);
    assert.ok(fq.quests.find(q => q.id === 'fq-coop-answers').current >= 2);
  } finally {
    await new Promise(resolve => srv.close(resolve));
  }
});

test('V11.9 & V12.0: Parent Cockpit real metrics, Daily 15m Adventure 4-phase flow, Sync conflict merge & Version Updater preserving profiles', async () => {
  const st = createStore();
  const now = new Date('2027-01-02T09:00:00Z');
  const q1 = Questions.BUILTIN_QUESTIONS.math[0];
  const q2 = Questions.BUILTIN_QUESTIONS.chinese[0];

  // Record real mistakes & successes
  Profile.recordAnswer(st, { question: q1, isCorrect: false, responseMs: 12000, game: 'math-td', now: new Date('2026-12-30T09:00:00Z') });
  Profile.recordAnswer(st, { question: q1, isCorrect: false, responseMs: 11000, game: 'math-td', now: new Date('2026-12-31T09:00:00Z') });
  Profile.recordAnswer(st, { question: q2, isCorrect: true, responseMs: 4200, game: 'open-world', now });

  // V11.9 Parent Cockpit
  const cockpit = Profile.getParentCockpit(st, now);
  assert.equal(cockpit.masteryTrend14d.length, 14);
  assert.equal(cockpit.repeatedErrors.length, 1);
  assert.ok(cockpit.highRiskCount >= 1);
  assert.ok(cockpit.gameEfficiency.length >= 2);
  assert.ok(cockpit.nextWeekRecommendations.length >= 1);

  // V12.0 Daily 15m Learning Adventure (建议 3m review -> 5m curriculum -> 5m challenge -> 2m reward) with real textbook scope & progress linkage
  Curriculum.applyChapterPreset(st, 'g3-math-t1-u1', '人教版');
  const worldSnapBefore = DailyAdventure.getWorldLinkageSnapshot(st, now);
  assert.equal(worldSnapBefore.suggestedTotalMinutes, 15);
  assert.ok(worldSnapBefore.activeCourseSummary.includes('时、分、秒'));

  for (const ph of ['review', 'curriculum', 'challenge']) {
    const target = DailyAdventure.PHASES.find(p => p.id === ph).target;
    for (let i = 0; i < target; i++) {
      const q = DailyAdventure.drawPhaseQuestion(st, ph, { now });
      if (ph === 'curriculum') {
        assert.ok(['时间换算', '认识时间'].includes(q.tag), `daily adventure curriculum phase must respect active textbook chapter, got ${q.tag}`);
      }
      DailyAdventure.recordPhaseAnswer(st, ph, q, q.answer, { now, responseMs: 3500 });
    }
  }
  assert.equal(DailyAdventure.getTodayAdventure(st, now).phaseIndex, 3);
  assert.ok(Curriculum.buildChapterCampaign(st).clearedCount >= 1, 'completing daily adventure curriculum phase with 100% real answers should advance chapter stage 1');
  const wrap1 = DailyAdventure.completeRewardAndWrapUp(st, { now });
  assert.equal(wrap1.ok, true);
  assert.equal(wrap1.rewardGranted, true);
  assert.ok(wrap1.summary.restMessage.includes('休息'));
  const wrap2 = DailyAdventure.completeRewardAndWrapUp(st, { now });
  assert.equal(wrap2.rewardGranted, false, 'daily 15m adventure reward is idempotent');

  // Sync conflict merge preserves V12 fields from both devices
  const stB = createStore();
  Profile.recordAnswer(stB, { question: q2, isCorrect: true, game: 'knowledge-racing', now });
  const snapA = Backup.exportBackup(st);
  const snapB = Backup.exportBackup(stB);
  const merged = Sync.mergeBackupSnapshots(snapA, snapB);
  assert.equal(merged.data.profile.dailyAdventure.completed, true);

  // Version check & safe offline-preserving updater (never pre-deletes active caches, honest offline/up-to-date/error handling)
  const versionJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/version.json'), 'utf8'));
  assert.equal(versionJson.version, '12.0.0');
  const check = await Updater.checkForUpdate({
    currentVersion: '11.0.0',
    fetchImpl: async () => ({ ok: true, json: async () => versionJson })
  });
  assert.equal(check.ok, true);
  assert.equal(check.hasUpdate, true);
  assert.equal(check.latestVersion, '12.0.0');

  // 1) Offline click -> must NOT delete cache, must NOT reload, must NOT report success
  let reloadCount = 0;
  const offlineRes = await Updater.applyUpdatePreservingProfiles({
    storage: st,
    isOnline: false,
    reloadFn: () => { reloadCount += 1; }
  });
  assert.equal(offlineRes.ok, false);
  assert.equal(offlineRes.status, 'offline');
  assert.equal(offlineRes.updated, false);
  assert.equal(offlineRes.shouldReload, false);
  assert.equal(offlineRes.keptCache, true);
  assert.equal(offlineRes.profilesIntact, true);
  assert.equal(reloadCount, 0);

  // 2) Same version (up-to-date) -> must NOT reload or delete cache
  const upToDateRes = await Updater.applyUpdatePreservingProfiles({
    storage: st,
    currentVersion: '12.0.0',
    isOnline: true,
    fetchImpl: async () => ({ ok: true, json: async () => versionJson }),
    swContainer: { getRegistration: async () => ({ waiting: null, installing: null }) },
    reloadFn: () => { reloadCount += 1; }
  });
  assert.equal(upToDateRes.ok, true);
  assert.equal(upToDateRes.status, 'up-to-date');
  assert.equal(upToDateRes.updated, false);
  assert.equal(upToDateRes.shouldReload, false);
  assert.equal(upToDateRes.keptCache, true);
  assert.equal(reloadCount, 0);

  // 3) SW install failure (redundant / update throws) -> must NOT reload, must report error & keep cache
  const failRes = await Updater.applyUpdatePreservingProfiles({
    storage: st,
    currentVersion: '11.0.0',
    isOnline: true,
    fetchImpl: async () => ({ ok: true, json: async () => versionJson }),
    swContainer: {
      getRegistration: async () => ({
        waiting: null,
        installing: { state: 'redundant' },
        update: async () => {}
      })
    },
    reloadFn: () => { reloadCount += 1; }
  });
  assert.equal(failRes.ok, false);
  assert.equal(failRes.status, 'error');
  assert.equal(failRes.shouldReload, false);
  assert.equal(failRes.keptCache, true);
  assert.equal(reloadCount, 0);

  // 4) Real new version with waiting/installed SW -> sends SKIP_WAITING (SW activate cleans old cache), preserves profiles
  const postedMsgs = [];
  const updRes = await Updater.applyUpdatePreservingProfiles({
    storage: st,
    currentVersion: '11.0.0',
    isOnline: true,
    autoReload: false,
    fetchImpl: async () => ({ ok: true, json: async () => versionJson }),
    swContainer: {
      getRegistration: async () => ({
        waiting: { state: 'installed', postMessage: m => postedMsgs.push(m) },
        update: async () => {}
      })
    }
  });
  assert.equal(updRes.ok, true);
  assert.equal(updRes.status, 'updated');
  assert.equal(updRes.updated, true);
  assert.equal(updRes.shouldReload, true);
  assert.equal(updRes.swUpdated, true);
  assert.equal(updRes.keptCache, true);
  assert.equal(updRes.profilesIntact, true, 'all profiles must remain intact after one-click update');
  assert.deepEqual(postedMsgs, [{ type: 'SKIP_WAITING' }]);
  assert.equal(DailyAdventure.getTodayAdventure(st, now).completed, true, 'saved data intact after update');
});

test('启动台页脚、更新器和发布版本一致', () => {
  const { version } = require('../package.json');
  assert.equal(require('../public/version.json').version, version);
  assert.equal(Updater.CURRENT_VERSION, version);
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  const footerVersion = html.match(/<footer class="console-footer">[^<]*PlayLearn V([\d.]+)/);
  assert.equal(footerVersion?.[1], version.split('.').slice(0, 2).join('.'));
});
