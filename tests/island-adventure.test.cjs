const test = require('node:test');
const assert = require('node:assert/strict');
const { GameEngine } = require('../public/games/island-adventure/game.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('coop mode initializes 2 players and alternates turns', () => {
  const storage = createMemoryStorage();
  const engine = new GameEngine({ rng: () => 0, storage, mode: 'coop', childName: '乐乐', parentName: '爸爸' });
  assert.equal(engine.state.players.length, 2);
  assert.equal(engine.state.players[0].name, '乐乐');
  assert.equal(engine.state.players[1].name, '爸爸');

  // 固定 rng=0 掷出 1 点，落到第 1 格（语文野生精灵 竹叶芽）
  engine.rollDice();
  assert.equal(engine.state.players[0].pos, 1);
  assert.equal(engine.state.phase, 'encounter');
  assert.equal(engine.state.encounter.subject, 'chinese');

  // 答对收服
  const ans = engine.state.encounter.question.answer;
  const res = engine.submitAnswer(ans);
  assert.equal(res.correct, true);
  assert.equal(res.finished, true);
  assert.equal(engine.state.phase, 'end');
  assert.ok(engine.state.players[0].monsters.some(m => m.id === 'ch-01'));

  // 结束回合，切换到家长
  engine.endTurn();
  assert.equal(engine.state.currentPlayerIndex, 1);
  assert.equal(engine.state.phase, 'roll');
});

test('wrong answer enters wrongPool and clears after 2 correct answers', () => {
  const storage = createMemoryStorage();
  const engine = new GameEngine({ rng: () => 0, storage });
  engine.rollDice();
  const q = engine.state.encounter.question;
  const wrongIdx = (q.answer + 1) % q.options.length;

  const r1 = engine.submitAnswer(wrongIdx);
  assert.equal(r1.correct, false);
  assert.equal(engine.state.wrongPool.length, 1);
  assert.equal(engine.state.wrongPool[0].id, q.id);

  assert.equal(engine.state.encounter.question.id, q.id);
  assert.equal(engine.submitAnswer(wrongIdx), null);
  engine.submitAnswer(q.answer);
  assert.equal(engine.state.wrongPool[0].rightStreak, 0);
  assert.deepEqual(engine.state.stats.chinese, { total: 1, correct: 0 });
  for (let i = 0; i < 3; i++) {
    engine.startEncounter({ subject: 'chinese', kind: 'rocket', hp: 1, rewardCoins: 0 });
    const other = engine.state.encounter.question;
    assert.notEqual(other.id, q.id);
    engine.submitAnswer(other.answer);
  }
  assert.equal(engine.progress('chinese').level, 2);
  engine.startEncounter({ subject: 'chinese', kind: 'rocket', hp: 1, rewardCoins: 0 });
  const review = engine.state.encounter.question;
  assert.equal(review.id, q.id);
  engine.submitAnswer(review.answer);
  assert.equal(engine.state.wrongPool[0].reviewStage, 1);
  assert.equal(engine.state.wrongPool[0].intervalDays, 1);
  assert.notEqual(engine.drawQuestion('chinese').id, q.id);
  // 依次到期完成 3/7/14/30 天复查及毕业
  for (const expectedDays of [3, 7, 14, 30]) {
    engine.state.wrongPool[0].tomorrow = Date.now() - 1;
    engine.startEncounter({ subject: 'chinese', kind: 'rocket', hp: 1, rewardCoins: 0 });
    assert.equal(engine.state.encounter.question.id, q.id);
    engine.submitAnswer(engine.state.encounter.question.answer);
    assert.equal(engine.state.wrongPool[0].intervalDays, expectedDays);
  }
  engine.state.wrongPool[0].tomorrow = Date.now() - 1;
  engine.startEncounter({ subject: 'chinese', kind: 'rocket', hp: 1, rewardCoins: 0 });
  assert.equal(engine.state.encounter.question.id, q.id);
  engine.submitAnswer(engine.state.encounter.question.answer);
  assert.equal(engine.state.wrongPool.length, 0);
});

test('parent child-assist grants exp to both parent and child and evolves at Lv.3', () => {
  const storage = createMemoryStorage();
  const engine = new GameEngine({ rng: () => 0, storage, mode: 'coop' });
  engine.state.currentPlayerIndex = 1; // 家长回合
  engine.rollDice();
  assert.equal(engine.toggleChildAssist(), true);

  // 家长初始伙伴 ch-01 (Lv.1 exp=0)：收服同类 ch-01 得 +2 exp(升Lv.2)，亲子帮答再得 +2 exp(升Lv.3并进化)
  const parentMon = engine.state.players[1].monsters[0];
  parentMon.level = 1;
  parentMon.exp = 0;
  const childMonBefore = engine.state.players[0].monsters[0].exp;

  const ans = engine.state.encounter.question.answer;
  engine.submitAnswer(ans);
  assert.equal(parentMon.level, 3);
  assert.equal(parentMon.evolved, true);
  assert.equal(engine.state.players[0].monsters[0].exp, childMonBefore + 1);
});

test('hint eliminates 2 wrong options and save/load restores state', () => {
  const storage = createMemoryStorage();
  const engine = new GameEngine({ rng: () => 0, storage });
  engine.rollDice();
  const beforeHints = engine.state.players[0].hints;
  const hintRes = engine.useHint();
  assert.equal(hintRes.ok, true);
  assert.equal(hintRes.eliminatedOptions.length, 2);
  assert.equal(engine.state.players[0].hints, beforeHints - 1);

  const reloaded = new GameEngine({ rng: () => 0, storage });
  assert.equal(reloaded.loadSaved(), true);
  assert.equal(reloaded.state.players[0].pos, 1);
  assert.equal(reloaded.state.players[0].hints, beforeHints - 1);
});

test('custom question can be added and persisted', () => {
  const storage = createMemoryStorage();
  const engine = new GameEngine({ rng: () => 0, storage });
  const added = engine.addCustomQuestion({
    subject: 'english',
    tag: '本周听写',
    prompt: 'watermelon 是什么？',
    options: ['西瓜', '苹果', '香蕉'],
    explain: 'watermelon 是西瓜'
  });
  assert.equal(added.ok, true);

  const reloaded = new GameEngine({ rng: () => 0, storage });
  assert.equal(reloaded.customQuestions.length, 1);
  assert.equal(reloaded.customQuestions[0].prompt, 'watermelon 是什么？');
});

test('parent and child review separately, including assistance and mode changes', () => {
  const engine = new GameEngine({ rng: () => 0, storage: createMemoryStorage() });
  engine.rollDice();
  const q = engine.state.encounter.question;
  engine.submitAnswer((q.answer + 1) % 4);
  engine.submitAnswer(q.answer);
  engine.endTurn();
  engine.rollDice();
  const parentQuestion = engine.state.encounter.question;
  engine.toggleChildAssist();
  assert.notEqual(engine.state.encounter.question.id, q.id);
  engine.toggleChildAssist();
  assert.equal(engine.state.encounter.question.id, parentQuestion.id);
  engine.toggleChildAssist();
  const assist = engine.state.encounter.question;
  engine.submitAnswer((assist.answer + 1) % 4);
  assert.equal(engine.progress('chinese', 'child').level, 0);
  assert.equal(engine.progress('chinese', 'parent').total, 0);
  engine.restart({ mode: 'solo' });
  assert.equal(engine.state.wrongPool.length, 2);
  assert.equal(engine.drawQuestion('chinese').level, 0);
});

test('subtraction stays nonnegative with distinct options even near zero', () => {
  const { generateDynamicMath } = require('../public/shared/questions.js');
  for (const level of [0, 1, 2]) {
    for (let i = 0; i < 121; i++) {
      const draws = [0.3, 0, i / 121, 0.9];
      const q = generateDynamicMath(() => draws.shift(), level);
      assert.equal(new Set(q.options).size, 4);
      assert.ok(q.options.every(x => Number(x) >= 0));
    }
  }
});

test('legacy wrong answers remain available after loading', () => {
  const storage = createMemoryStorage();
  const engine = new GameEngine({ rng: () => 0, storage });
  engine.rollDice();
  const q = engine.state.encounter.question;
  engine.state.wrongPool = [{ ...q, wrongCount: 1, rightStreak: 1 }];
  delete engine.state.learning;
  engine.save();
  const restored = new GameEngine({ storage });
  assert.ok(restored.loadSaved());
  assert.equal(restored.state.wrongPool[0].role, 'child');
  assert.equal(restored.drawQuestion('chinese').id, q.id);
  assert.equal(restored.state.wrongPool[0].rightStreak, 1);
});

test('old subtraction encounters preserve the board and offer one correct choice', () => {
  const storage = createMemoryStorage();
  const engine = new GameEngine({ rng: () => 0, storage });
  engine.rollDice();
  engine.state.encounter.question = {
    subject: 'math', id: 'ma-dyn-add-140-220', options: ['-80', '-70', '1', '20'], answer: 0
  };
  engine.state.encounter.eliminatedOptions = [1, 2];
  engine.save();
  assert.ok(engine.loadSaved());
  const { question, eliminatedOptions } = engine.state.encounter;
  assert.equal(question.options[question.answer], '80');
  assert.equal(new Set(question.options).size, 4);
  assert.deepEqual(eliminatedOptions, []);
  assert.equal(engine.state.players[0].pos, 1);
});
