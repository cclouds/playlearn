const test = require('node:test');
const assert = require('node:assert/strict');
const { MeteorQuizEngine } = require('../public/games/meteor-quiz/game.js');
const Profile = require('../public/shared/profile.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('correct answers build combo multiplier, charge rainbow pulse at 5 streak, and sync profile', () => {
  const storage = createMemoryStorage();
  const engine = new MeteorQuizEngine({ rng: () => 0.4, storage });
  engine.startRun({ duration: 180, subjectFilter: 'math' });
  assert.equal(engine.state.phase, 'playing');
  assert.equal(engine.state.pulses, 1);

  for (let i = 0; i < 5; i++) {
    const q = engine.state.meteor.question;
    assert.equal(q.subject, 'math');
    const res = engine.submitAnswer(q.answer);
    assert.equal(res.correct, true);
  }
  assert.equal(engine.state.combo, 5);
  assert.equal(engine.state.pulses, 2); // 连对 5 题充能 +1 达到上限 2
  assert.equal(engine.getMultiplier(), 2);
  assert.equal(Profile.getSummary(storage).dailyTotal, 5);
});

test('rainbow pulse clears current meteor safely without consuming shields', () => {
  const storage = createMemoryStorage();
  const engine = new MeteorQuizEngine({ rng: () => 0.2, storage });
  engine.startRun({ duration: 60, subjectFilter: 'chinese' });
  const prevUid = engine.state.meteor.uid;

  const res = engine.useRainbowPulse();
  assert.equal(res.ok, true);
  assert.equal(engine.state.pulses, 0);
  assert.equal(engine.state.shields, 3);
  assert.equal(engine.state.cleared, 1);
  assert.notEqual(engine.state.meteor.uid, prevUid);
});

test('meteor impact and wrong answers consume shields, record wrongPool, and persist highScore', () => {
  const storage = createMemoryStorage();
  const engine = new MeteorQuizEngine({ rng: () => 0.6, storage });
  engine.startRun({ duration: 60, subjectFilter: 'science' });

  // 先答对 1 题拿 100 分
  engine.submitAnswer(engine.state.meteor.question.answer);
  assert.equal(engine.state.score, 100);

  // 超时撞击扣 1 盾
  const impact = engine.tick(20);
  assert.equal(impact.impact, true);
  assert.equal(engine.state.shields, 2);
  assert.equal(engine.state.combo, 0);

  // 再连续答错 2 题耗尽护盾结束
  for (let i = 0; i < 2; i++) {
    const q = engine.state.meteor.question;
    engine.submitAnswer((q.answer + 1) % q.options.length);
  }
  assert.equal(engine.state.phase, 'ended');
  assert.equal(engine.state.isNewRecord, true);
  assert.equal(engine.record.highScore, 100);
  assert.ok(Profile.getWrongPool(storage, 'science').length >= 1);

  // 重新实例化可恢复历史最高分
  const reloaded = new MeteorQuizEngine({ storage });
  assert.equal(reloaded.record.highScore, 100);
});
