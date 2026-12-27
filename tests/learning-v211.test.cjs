const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const Questions = require('../public/shared/questions.js');
const { WordDuelEngine } = require('../public/games/word-duel/game.js');
const { GameEngine: IslandEngine } = require('../public/games/island-adventure/game.js');

function createMemoryStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('V2.11: spaced repetition schedules wrong question for +24h after 1st correct review and clears on 2nd', () => {
  const storage = createMemoryStorage();
  const t0 = new Date('2026-12-27T10:00:00.000Z');
  const t1h = new Date('2026-12-27T11:00:00.000Z');
  const t25h = new Date('2026-12-28T11:00:00.000Z');
  const q = {
    id: 'sr-math-1',
    subject: 'math',
    tag: '有余数除法',
    prompt: '29 ÷ 4 的余数是？',
    options: ['1', '2', '3', '0'],
    answer: 0,
    explain: '29 = 4×7 + 1'
  };

  // 答错后立即进入到期复习队列
  Profile.recordAnswer(storage, { question: q, isCorrect: false, game: 'meteor-quiz', now: t0 });
  assert.equal(Profile.getDueWrongPool(storage, 'math', t0).length, 1);

  // 第 1 次独立答对：仍在 wrongPool，但进入 24 小时后间隔复习（1 小时后不重复打扰）
  Profile.recordAnswer(storage, { question: q, isCorrect: true, game: 'meteor-quiz', now: t0 });
  assert.equal(Profile.getWrongPool(storage, 'math', t1h).length, 1);
  assert.equal(Profile.getDueWrongPool(storage, 'math', t1h).length, 0);
  assert.equal(Profile.getSummary(storage, t1h).dueWrongCount, 0);
  assert.equal(Profile.getSummary(storage, t1h).scheduledWrongCount, 1);

  // pickQuestion 在未到期时不会强行抽出该错题
  const pickedEarly = Questions.pickQuestion('math', {
    rng: () => 0,
    wrongQueue: Profile.getWrongPool(storage, 'math', t1h),
    now: t1h
  });
  assert.notEqual(pickedEarly.id, 'sr-math-1');

  // 25 小时后重新到期，pickQuestion 优先抽中复习
  assert.equal(Profile.getDueWrongPool(storage, 'math', t25h).length, 1);
  const pickedDue = Questions.pickQuestion('math', {
    rng: () => 0,
    wrongQueue: Profile.getWrongPool(storage, 'math', t25h),
    now: t25h
  });
  assert.equal(pickedDue.id, 'sr-math-1');
  assert.equal(pickedDue.isWrongReview, true);

  // 第 2 次独立答对：彻底移出错题本
  Profile.recordAnswer(storage, { question: q, isCorrect: true, game: 'meteor-quiz', now: t25h });
  assert.equal(Profile.getWrongPool(storage, 'math', t25h).length, 0);
});

test('V2.11: Word Duel same-question retry does not inflate daily count, first-try accuracy, or clear wrongPool', () => {
  const storage = createMemoryStorage();
  const engine = new WordDuelEngine({ rng: () => 0.3, storage });
  engine.startBattle({ mode: 'solo', stage: 1, gradeRange: 'g12' });

  const q = engine.state.p1.question;
  const wrongIdx = (q.answer + 1) % 4;

  // 第 1 次点错该词
  engine.submitAnswer('p1', wrongIdx);
  // 紧接着第 2 次在同一题上点对
  engine.submitAnswer('p1', q.answer);

  const summary = Profile.getSummary(storage);
  // 同一词的错后重试只计 1 道题，首次正确率为 0%，且错题本中 rightStreak 保持 0
  assert.equal(summary.dailyTotal, 1);
  assert.equal(summary.dailyFirstTryTotal, 1);
  assert.equal(summary.dailyFirstTryCorrect, 0);
  assert.equal(summary.overallFirstTryRate, 0);
  const wrongItem = Profile.getWrongPool(storage, 'english').find(w => w.id === q.id);
  assert.ok(wrongItem);
  assert.equal(wrongItem.rightStreak, 0);

  // 下一道新词一次答对 -> 累计 2 题，首次正确率 50%
  const q2 = engine.state.p1.question;
  engine.submitAnswer('p1', q2.answer);
  const summary2 = Profile.getSummary(storage);
  assert.equal(summary2.dailyTotal, 2);
  assert.equal(summary2.dailyFirstTryCorrect, 1);
  assert.equal(summary2.dailyEffectiveCorrect, 1);
  assert.equal(summary2.overallFirstTryRate, 50);
});

test('V2.11: Island Adventure hint-assisted answer counts toward total but not independent effective answers', () => {
  const storage = createMemoryStorage();
  const engine = new IslandEngine({ rng: () => 0, storage });
  engine.rollDice();
  engine.useHint();
  const q = engine.state.encounter.question;
  engine.submitAnswer(q.answer);

  const summary = Profile.getSummary(storage);
  assert.equal(summary.dailyTotal, 1);
  assert.equal(summary.dailyEffectiveTotal, 0);
});
