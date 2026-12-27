const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const Backup = require('../public/shared/backup.js');
const Coding = require('../public/games/coding-park/game.js');
const Geo = require('../public/games/china-geo/game.js');
const Mental = require('../public/games/mental-arena/game.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('V5.3: Coding Park runs all 6 progressive stages, enforces bounded execution against infinite loops/recursion, awards idempotently, and survives backup', () => {
  const storage = createMemoryStorage();
  const engine = new Coding.CodingParkEngine(storage);
  assert.equal(Coding.STAGES.length, 6);

  // Verify every single stage's reference solution succeeds with >= 2 stars
  for (const stage of Coding.STAGES) {
    const res = engine.runStage(stage.id, stage.starterHintProgram, stage.starterHintSkill || []);
    assert.equal(res.success, true, `stage ${stage.id} failed: ${res.failReason}`);
    assert.ok(res.stars >= 2, `stage ${stage.id} should achieve >=2 stars`);
    assert.equal(res.reward.duplicate, false);

    // Re-running should be idempotent for stage clear reward
    const res2 = engine.runStage(stage.id, stage.starterHintProgram, stage.starterHintSkill || []);
    assert.equal(res2.reward.duplicate, true);
  }
  assert.equal(Object.keys(engine.saveData.clearedStages).length, 6);

  // Bounded execution: recursive self-calling skill must safely terminate
  const infRes = Coding.simulateProgram(
    Coding.STAGES[4],
    [{ id: 'c1', type: 'call_skill' }],
    [{ id: 's1', type: 'call_skill' }]
  );
  assert.equal(infRes.success, false);
  assert.ok(infRes.failReason.includes('上限'));

  // Bounded execution: excessive nested repeat must terminate cleanly at MAX_STEPS
  const loopRes = Coding.simulateProgram(
    Coding.STAGES[0],
    [{ id: 'r1', type: 'repeat', count: 20, body: [{ id: 'r2', type: 'repeat', count: 20, body: [{ id: 't1', type: 'turn_right' }] }] }],
    []
  );
  assert.equal(loopRes.success, false);
  assert.ok(loopRes.stepsExecuted <= Coding.MAX_STEPS);

  // Backup/restore preserves codingPark progress
  const snap = Backup.exportBackup(storage);
  assert.equal(Object.keys(snap.data.codingPark.clearedStages).length, 6);
});

test('V5.4: China Geo includes all 34 provincial divisions, explicit schematic notice & sources, and works across all 4 modes with profile sync', () => {
  assert.equal(Geo.PROVINCES.length, 34);
  assert.ok(Geo.SCHEMATIC_NOTICE.includes('教学示意图'));
  assert.ok(Geo.DATA_SOURCES.length >= 3);

  const storage = createMemoryStorage();
  const engine = new Geo.ChinaGeoEngine(storage);

  // 1. Province puzzle
  const pWrong = engine.placeProvincePuzzle('bj', 'sh');
  assert.equal(pWrong.correct, false);
  const pOk = engine.placeProvincePuzzle('bj', 'bj');
  assert.equal(pOk.correct, true);
  assert.equal(pOk.reward.duplicate, false);
  const pDup = engine.placeProvincePuzzle('bj', 'bj');
  assert.equal(pDup.reward.duplicate, true);

  // 2. City locator
  const cOk = engine.locateCity('city-cd', 'sc');
  assert.equal(cOk.correct, true);

  // 3. Nature quiz (Qomolangma 8848.86m)
  const nOk = engine.answerNatureQuiz('nat-qomolangma', 0);
  assert.equal(nOk.correct, true);

  // 4. Landmark quiz
  const lOk = engine.answerLandmarkQuiz('lm-dujiangyan', 0);
  assert.equal(lOk.correct, true);

  const sum = engine.getProgressSummary();
  assert.equal(sum.provincesCount, 1);
  assert.equal(sum.citiesCount, 1);
  assert.equal(sum.natureCount, 1);
  assert.equal(sum.landmarksCount, 1);

  const prof = Profile.loadProfile(storage);
  assert.ok((prof.stats.science.correct || 0) >= 3);
  assert.ok((prof.stats.chinese.correct || 0) >= 1);
});

test('V5.5: Mental Arena supports grades 1-6 speed math, vertical digit checking, deterministic daily challenge, and parent-child PK', () => {
  const storage = createMemoryStorage();
  const engine = new Mental.MentalArenaEngine(storage, { rng: () => 0.4 });

  // Grades 1-6 generation
  for (let g = 1; g <= 6; g++) {
    const prob = Mental.generateMentalProblem(g, () => 0.3);
    assert.equal(prob.grade, g);
    assert.ok(Number.isFinite(prob.answer));
  }

  // Vertical calculation (add, sub, mul)
  for (const op of ['add', 'sub', 'mul']) {
    const vp = Mental.generateVerticalProblem(op, () => 0.5);
    const checkOk = engine.checkVerticalProblem(vp, vp.ansDigits);
    assert.equal(checkOk.ok, true);
    const wrongDigits = vp.ansDigits.slice();
    wrongDigits[wrongDigits.length - 1] = (wrongDigits[wrongDigits.length - 1] + 1) % 10;
    const checkBad = engine.checkVerticalProblem(vp, wrongDigits);
    assert.equal(checkBad.ok, false);
  }
  assert.equal(engine.saveData.verticalSolved, 3);

  // Deterministic daily challenge
  const d1 = Mental.generateDailyChallenge('2026-12-27', 3);
  const d2 = Mental.generateDailyChallenge('2026-12-27', 3);
  assert.equal(d1.items.length, 10);
  assert.deepEqual(d1.items.map(x => x.expr), d2.items.map(x => x.expr));

  const done1 = engine.completeDailyChallenge('2026-12-27', 9, 10, 42);
  assert.equal(done1.reward.duplicate, false);
  const done2 = engine.completeDailyChallenge('2026-12-27', 10, 10, 35);
  assert.equal(done2.reward.duplicate, true);

  // PK match recording
  const pk = engine.recordPkMatch(6, 4);
  assert.equal(pk.pkMatches, 1);
  assert.equal(pk.pkChildWins, 1);

  // Backup roundtrip
  const snap = Backup.exportBackup(storage);
  assert.equal(snap.data.mentalArena.verticalSolved, 3);
});
