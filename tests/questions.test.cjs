const test = require('node:test');
const assert = require('node:assert/strict');
const { BUILTIN_QUESTIONS } = require('../public/shared/questions');

test('shared question IDs are unique and each answer identifies one option', () => {
  const ids = new Set();
  for (const [subject, questions] of Object.entries(BUILTIN_QUESTIONS)) {
    for (const q of questions) {
      assert.equal(q.subject, subject);
      assert.ok(!ids.has(q.id), q.id);
      ids.add(q.id);
      assert.ok(q.prompt && q.explain && q.options.length >= 2, q.id);
      assert.ok(Number.isInteger(q.answer) && q.options[q.answer], q.id);
      assert.equal(new Set(q.options).size, q.options.length, q.id);
    }
  }
  assert.equal(ids.size, 54);
});

const Questions = require('../public/shared/questions');
const QuizUI = require('../public/shared/quiz-ui');

test('generateDynamicMath covers all 8 kinds with distinct options and valid numeric answers', () => {
  const seenKinds = new Set();
  for (let k = 0; k < 8; k++) {
    let calls = 0;
    // 第 1 次 randInt 决定 kind (0..7)，后续用确定序列
    const rng = () => {
      const idx = calls++;
      if (idx === 0) return (k + 0.05) / 8;
      return ((idx * 37) % 97) / 100;
    };
    const q = Questions.generateDynamicMath(rng, 1);
    assert.equal(q.subject, 'math');
    assert.equal(q.options.length, 4, q.id);
    assert.equal(new Set(q.options).size, 4, `duplicate options in ${q.id}: ${q.options.join(', ')}`);
    assert.ok(q.prompt && q.explain && Array.isArray(q.hints) && q.hints.length >= 2, q.id);
    if (q.inputMode === 'numeric') {
      assert.equal(q.numericAnswer, q.options[q.answer], q.id);
      assert.equal(QuizUI.resolveNumericOptionIndex(q, q.numericAnswer), q.answer);
      assert.notEqual(QuizUI.resolveNumericOptionIndex(q, '999999'), q.answer);
    }
    seenKinds.add(q.tag);
  }
  assert.ok(seenKinds.size >= 7, `expected at least 7 distinct dynamic math tags, got ${seenKinds.size}`);
});

test('generateDynamicListening produces audio-choice English questions without leaking word in prompt', () => {
  for (let i = 0; i < 16; i++) {
    let calls = 0;
    const rng = () => {
      const idx = calls++;
      if (idx === 0) return (i + 0.01) / 16;
      return ((idx * 29 + i * 7) % 100) / 100;
    };
    const q = Questions.generateDynamicListening(rng);
    assert.equal(q.subject, 'english');
    assert.equal(q.inputMode, 'audio-choice');
    assert.ok(q.speakText && !q.prompt.includes(q.speakText), q.id);
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4, q.id);
    assert.ok(q.options[q.answer]);
  }
});
