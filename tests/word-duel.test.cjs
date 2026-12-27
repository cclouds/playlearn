const test = require('node:test');
const assert = require('node:assert/strict');
const Words = require('../public/games/word-duel/words.js');
const { WordDuelEngine, AI_RIVALS } = require('../public/games/word-duel/game.js');
const Profile = require('../public/shared/profile.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('WordDuel word bank has 180 unique elementary English words across grades 1-6', () => {
  assert.equal(Words.WORD_BANK.length, 180);
  const seenWords = new Set();
  for (let g = 1; g <= 6; g++) {
    const list = Words.WORD_BANK.filter(w => w.grade === g);
    assert.equal(list.length, 30, `grade ${g} should have 30 words`);
  }
  for (const w of Words.WORD_BANK) {
    assert.ok(w.word && w.zh && w.theme, w.word);
    assert.ok(!seenWords.has(w.word), `duplicate word: ${w.word}`);
    seenWords.add(w.word);
  }
  assert.equal(Words.getWordsForRange('g12').length, 60);
  assert.equal(Words.getWordsForRange('g34').length, 60);
  assert.equal(Words.getWordsForRange('g56').length, 60);
});

test('Solo campaign handles combo crits, ultimate strike, stage clear persistence, and wrongPool sync', () => {
  const storage = createMemoryStorage();
  const engine = new WordDuelEngine({ rng: () => 0.2, storage });
  engine.startSolo({ stage: 1, gradeRange: 'g12' });

  assert.equal(engine.state.status, 'playing');
  assert.equal(engine.state.p2.hp, AI_RIVALS[0].hp);
  assert.equal(engine.state.currentQuestion.options.length, 4);
  assert.equal(new Set(engine.state.currentQuestion.options).size, 4);

  // 答错 1 题：记录到共享错题本并受反伤
  const wrongIdx = (engine.state.currentQuestion.answer + 1) % 4;
  const rWrong = engine.submitAnswer('p1', wrongIdx);
  assert.equal(rWrong.ok, true);
  assert.equal(rWrong.event.isCorrect, false);
  assert.equal(engine.state.p1.hp, 92);
  assert.equal(Profile.getWrongPool(storage, 'english').length, 1);

  // 连续答对 4 题触发暴击与满能大招击败第 1 关（80 HP）
  let sawCrit = false;
  let sawUltimate = false;
  for (let i = 0; i < 6 && engine.state.status === 'playing'; i++) {
    const res = engine.submitAnswer('p1', engine.state.currentQuestion.answer);
    if (res.event.isCrit) sawCrit = true;
    if (res.event.isUltimate) sawUltimate = true;
  }
  assert.equal(sawCrit, true);
  assert.equal(sawUltimate, true);
  assert.equal(engine.state.status, 'stage-clear');
  assert.equal(engine.state.bestStageCleared, 1);

  // 重建引擎应保留通关进度
  const reloaded = new WordDuelEngine({ rng: () => 0.2, storage });
  assert.equal(reloaded.state.bestStageCleared, 1);
});

test('2-Player PK supports simultaneous buzzer race, kid handicap, recoil without skip, and KO victory', () => {
  const storage = createMemoryStorage();
  const engine = new WordDuelEngine({ rng: () => 0.5, storage });
  engine.startPk({ gradeRange: 'g34', handicapForKid: true, maxRounds: 12 });

  const qBefore = engine.state.currentQuestion;
  // 家长（p2）抢答点错：受 12 点反伤，不换题，孩子仍可抢答本题
  const p2Wrong = engine.submitAnswer('p2', (qBefore.answer + 1) % 4);
  assert.equal(p2Wrong.event.isCorrect, false);
  assert.equal(p2Wrong.event.damage, 12);
  assert.equal(engine.state.p2.hp, 88);
  assert.equal(engine.state.currentQuestion.id, qBefore.id);

  // 孩子（p1）答对：享受 1.2x 伤害加成（round(18 * 1.2) = 22）
  const p1Hit = engine.submitAnswer('p1', qBefore.answer);
  assert.equal(p1Hit.event.isCorrect, true);
  assert.equal(p1Hit.event.damage, 22);
  assert.equal(engine.state.p2.hp, 66);

  // 持续答对直到 KO
  while (engine.state.status === 'playing') {
    engine.submitAnswer('p1', engine.state.currentQuestion.answer);
  }
  assert.equal(engine.state.status, 'pk-over');
  assert.equal(engine.state.winner, 'p1');
});
