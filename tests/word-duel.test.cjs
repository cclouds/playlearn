const test = require('node:test');
const assert = require('node:assert/strict');
const Words = require('../public/games/word-duel/words.js');
const { WordDuelEngine, MAX_HP, WEAPONS } = require('../public/games/word-duel/game.js');
const Profile = require('../public/shared/profile.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('WordDuel word bank has 1600+ unique graded English words across 4 tiers', () => {
  assert.ok(Words.WORD_BANK.length >= 1600, `expected >= 1600 words, got ${Words.WORD_BANK.length}`);
  const seenWords = new Set();
  for (const range of ['g12', 'g34', 'g56']) {
    const list = Words.getWordsForRange(range);
    assert.ok(list.length >= 200, `tier ${range} should have >= 200 words, got ${list.length}`);
  }
  assert.ok(Words.getWordsForRange('junior').length >= 1000, `junior should have >= 1000 words`);
  for (const w of Words.WORD_BANK) {
    assert.ok(w.word && w.zh && w.theme, w.word);
    const key = w.word.toLowerCase();
    assert.ok(!seenWords.has(key), `duplicate word: ${w.word}`);
    seenWords.add(key);
  }
});

test('Dual-track battle gives P1 and P2 independent questions, upgrades weapons on streaks, and never interrupts the other side', () => {
  const storage = createMemoryStorage();
  let tick = 0;
  const rng = () => ((tick++ * 37) % 97) / 100;
  const engine = new WordDuelEngine({ rng, storage });
  engine.startBattle({ mode: 'pk', gradeRange: 'g12', direction: 'en2zh' });

  assert.equal(engine.state.p1.hp, MAX_HP);
  assert.equal(engine.state.p2.hp, MAX_HP);
  assert.notEqual(engine.state.p1.question.word, engine.state.p2.question.word);

  const p2InitialQ = engine.state.p2.question.id;

  // 蓝方连对 3 题：第 1、2 题各打 50，第 3 题升级疾风步枪打 75，且橙方题目纹丝不动！
  const r1 = engine.submitAnswer('p1', engine.state.p1.question.answer);
  assert.equal(r1.event.damage, WEAPONS[0].damage);
  assert.equal(engine.state.p2.question.id, p2InitialQ);

  engine.submitAnswer('p1', engine.state.p1.question.answer);
  const r3 = engine.submitAnswer('p1', engine.state.p1.question.answer);
  assert.equal(r3.event.upgradedWeapon.level, 2);
  assert.equal(r3.event.damage, WEAPONS[1].damage);
  assert.equal(engine.state.p2.hp, MAX_HP - 50 - 50 - 75);
  assert.equal(engine.state.p2.question.id, p2InitialQ);

  // 橙方独立答对自己原来的题目，扣蓝方 50 血并只刷新橙方题目
  const p1BeforeP2Hit = engine.state.p1.question.id;
  const p2Hit = engine.submitAnswer('p2', engine.state.p2.question.answer);
  assert.equal(p2Hit.event.isCorrect, true);
  assert.equal(p2Hit.event.damage, 50);
  assert.equal(engine.state.p1.hp, MAX_HP - 50);
  assert.equal(engine.state.p1.question.id, p1BeforeP2Hit);
});

test('Solo AI battle tracks wrong words, resets streak on miss, and saves cleared stage on KO', () => {
  const storage = createMemoryStorage();
  const engine = new WordDuelEngine({ rng: () => 0.25, storage });
  engine.startBattle({ mode: 'solo', stage: 1, gradeRange: 'g34' });

  // 答错 1 题：不扣自己血，重置连对并记入共享错题本
  const wrongIdx = (engine.state.p1.question.answer + 1) % 4;
  const miss = engine.submitAnswer('p1', wrongIdx);
  assert.equal(miss.event.isCorrect, false);
  assert.equal(engine.state.p1.hp, MAX_HP);
  assert.equal(engine.state.p1.streak, 0);
  assert.equal(Profile.getWrongPool(storage, 'english').length, 1);

  // AI 开火一次
  const aiShot = engine.stepAiTurn();
  assert.equal(aiShot.ok, true);
  assert.equal(aiShot.event.isCorrect, true);
  assert.equal(engine.state.p1.hp, MAX_HP - 50);

  // 蓝方连答直到击倒橙方 1000 HP（中间应触发 Lv.4 星辰火箭炮）
  let maxWeaponLv = 1;
  while (engine.state.status === 'playing') {
    const res = engine.submitAnswer('p1', engine.state.p1.question.answer);
    if (res.event.weapon.level > maxWeaponLv) maxWeaponLv = res.event.weapon.level;
  }
  assert.equal(maxWeaponLv, 4);
  assert.equal(engine.state.winner, 'p1');
  assert.equal(engine.state.bestStageCleared, 1);

  const reloaded = new WordDuelEngine({ rng: () => 0.25, storage });
  assert.equal(reloaded.state.bestStageCleared, 1);
});
