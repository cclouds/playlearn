const test = require('node:test');
const assert = require('node:assert/strict');
const { WordDuelEngine } = require('../public/games/word-duel/game.js');
const { MeteorQuizEngine } = require('../public/games/meteor-quiz/game.js');
const { SpiritAutochessEngine } = require('../public/games/spirit-autochess/game.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('V2.12: Word Duel supports listen, spell, and 4-stage ladder progression', () => {
  const storage = createMemoryStorage();
  let tick = 1;
  const rng = () => ((tick++ * 29) % 97) / 100;
  const engine = new WordDuelEngine({ rng, storage });

  // 1. 听音辨词模式不直接泄露英文单词，带自动朗读标记
  engine.startBattle({ mode: 'solo', direction: 'listen', gradeRange: 'g12' });
  const qListen = engine.state.p1.question;
  assert.equal(qListen.qType, 'listen');
  assert.equal(qListen.autoSpeak, true);
  assert.equal(qListen.headline.includes(qListen.word), false);
  assert.equal(qListen.options[qListen.answer], qListen.zh);

  // 2. 拼写辨析模式给出首尾提示和 4 个互不重复的拼写近似选项
  engine.startBattle({ mode: 'solo', direction: 'spell', gradeRange: 'g34' });
  const qSpell = engine.state.p1.question;
  assert.equal(qSpell.qType, 'spell');
  assert.equal(qSpell.headline, qSpell.zh);
  assert.equal(qSpell.options[qSpell.answer], qSpell.word);
  assert.equal(new Set(qSpell.options.map(s => s.toLowerCase())).size, 4);

  // 3. 多阶段进阶模式：连对 0->3->6->9 依次推进 认读->听辨->回译->拼写
  engine.startBattle({ mode: 'pk', direction: 'ladder', gradeRange: 'g12' });
  assert.equal(engine.state.p1.question.stageIndex, 1);
  assert.equal(engine.state.p1.question.qType, 'en2zh');

  for (let i = 0; i < 3; i++) {
    engine.submitAnswer('p1', engine.state.p1.question.answer);
  }
  assert.equal(engine.state.p1.question.stageIndex, 2);
  assert.equal(engine.state.p1.question.qType, 'listen');

  for (let i = 0; i < 3; i++) {
    engine.submitAnswer('p1', engine.state.p1.question.answer);
  }
  assert.equal(engine.state.p1.question.stageIndex, 3);
  assert.equal(engine.state.p1.question.qType, 'zh2en');

  for (let i = 0; i < 3; i++) {
    engine.submitAnswer('p1', engine.state.p1.question.answer);
  }
  assert.equal(engine.state.p1.question.stageIndex, 4);
  assert.equal(engine.state.p1.question.qType, 'spell');
});

test('V2.12: Word Duel, Meteor Quiz, and Spirit Autochess support safe pause and resume', () => {
  const storage = createMemoryStorage();

  // 1. 单词大战暂停与恢复
  const wd = new WordDuelEngine({ rng: () => 0.2, storage });
  wd.startBattle({ mode: 'solo', stage: 1, gradeRange: 'g12' });
  assert.equal(wd.pause().ok, true);
  assert.equal(wd.state.status, 'paused');
  assert.equal(wd.submitAnswer('p1', wd.state.p1.question.answer).ok, false);
  assert.equal(wd.stepAiTurn().ok, false);
  assert.equal(wd.resume().ok, true);
  assert.equal(wd.state.status, 'playing');
  assert.equal(wd.submitAnswer('p1', wd.state.p1.question.answer).ok, true);

  // 2. 知识流星雨暂停与恢复
  const mq = new MeteorQuizEngine({ rng: () => 0.2, storage });
  mq.startRun({ duration: 180, subjectFilter: 'math' });
  const timeBefore = mq.state.timeLeft;
  assert.equal(mq.pause().ok, true);
  assert.equal(mq.tick(10), null);
  assert.equal(mq.state.timeLeft, timeBefore);
  assert.equal(mq.submitAnswer(0), null);
  assert.equal(mq.useRainbowPulse().ok, false);
  assert.equal(mq.resume().ok, true);
  assert.ok(mq.tick(2));
  assert.equal(mq.state.timeLeft, timeBefore - 2);

  // 3. 精灵自走棋战斗暂停与恢复
  const ac = new SpiritAutochessEngine({ rng: () => 0.2, storage });
  ac.startBattle();
  assert.equal(ac.pauseBattle().ok, true);
  assert.equal(ac.stepBattle(), null);
  assert.equal(ac.state.battle.tick, 0);
  assert.equal(ac.resumeBattle().ok, true);
  assert.ok(ac.stepBattle());
  assert.equal(ac.state.battle.tick, 1);
});
