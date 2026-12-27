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

test('V3.4: spaced repetition schedules 1/3/7/14/30-day reviews, blocks early stage jump, and regresses on failure', () => {
  const storage = createMemoryStorage();
  const DAY = 24 * 60 * 60 * 1000;
  const t0 = new Date('2026-12-27T10:00:00.000Z');
  const t1h = new Date(t0.getTime() + 60 * 60 * 1000);
  const q = {
    id: 'sr-math-1',
    subject: 'math',
    tag: '有余数除法',
    prompt: '29 ÷ 4 的余数是？',
    options: ['1', '2', '3', '0'],
    answer: 0,
    explain: '29 = 4×7 + 1'
  };

  // 答错后立即进入到期复习队列（stage 0）
  Profile.recordAnswer(storage, { question: q, isCorrect: false, game: 'meteor-quiz', now: t0 });
  assert.equal(Profile.getDueWrongPool(storage, 'math', t0).length, 1);

  // 第 1 次到期独立答对：进入第 1 阶（+1 天）
  Profile.recordAnswer(storage, { question: q, isCorrect: true, game: 'meteor-quiz', now: t0 });
  assert.equal(Profile.getWrongPool(storage, 'math', t1h).length, 1);
  assert.equal(Profile.getWrongPool(storage, 'math', t1h)[0].reviewStage, 1);
  assert.equal(Profile.getDueWrongPool(storage, 'math', t1h).length, 0);
  assert.equal(Profile.getSummary(storage, t1h).dueWrongCount, 0);
  assert.equal(Profile.getSummary(storage, t1h).scheduledWrongCount, 1);

  // 未到期重复作答不应跳级或移出
  Profile.recordAnswer(storage, { question: q, isCorrect: true, game: 'meteor-quiz', now: t1h });
  assert.equal(Profile.getWrongPool(storage, 'math', t1h).length, 1);
  assert.equal(Profile.getWrongPool(storage, 'math', t1h)[0].reviewStage, 1);

  // pickQuestion 在未到期时不会强行抽出该错题
  const pickedEarly = Questions.pickQuestion('math', {
    rng: () => 0,
    wrongQueue: Profile.getWrongPool(storage, 'math', t1h),
    now: t1h
  });
  assert.notEqual(pickedEarly.id, 'sr-math-1');

  // 依次走完 1d -> 3d -> 7d -> 14d -> 30d 间隔复习
  let cursor = new Date(t0.getTime() + DAY + 1000);
  const expectedDays = [3, 7, 14, 30];
  for (let i = 0; i < expectedDays.length; i++) {
    assert.equal(Profile.getDueWrongPool(storage, 'math', cursor).length, 1);
    const pickedDue = Questions.pickQuestion('math', {
      rng: () => 0,
      wrongQueue: Profile.getWrongPool(storage, 'math', cursor),
      now: cursor
    });
    assert.equal(pickedDue.id, 'sr-math-1');
    assert.equal(pickedDue.isWrongReview, true);
    Profile.recordAnswer(storage, { question: q, isCorrect: true, game: 'meteor-quiz', now: cursor });
    const item = Profile.getWrongPool(storage, 'math', cursor)[0];
    assert.equal(item.reviewStage, i + 2);
    assert.equal(item.intervalDays, expectedDays[i]);
    cursor = new Date(item.nextReviewAt + 1000);
  }

  // 30 天间隔到期后独立答对：彻底毕业移出错题本
  Profile.recordAnswer(storage, { question: q, isCorrect: true, game: 'meteor-quiz', now: cursor });
  assert.equal(Profile.getWrongPool(storage, 'math', cursor).length, 0);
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
