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
  assert.equal(ids.size, 80);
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
  const seen = new Set();
  for (let i = 0; i < 36; i++) {
    let calls = 0;
    const rng = () => {
      const idx = calls++;
      if (idx === 0) return (i + 0.01) / 36;
      return ((idx * 29 + i * 7) % 100) / 100;
    };
    const q = Questions.generateDynamicListening(rng);
    assert.equal(q.subject, 'english');
    assert.equal(q.inputMode, 'audio-choice');
    assert.ok(q.speakText && !q.prompt.includes(q.speakText), q.id);
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4, q.id);
    assert.ok(q.options[q.answer]);
    seen.add(q.speakText);
  }
  assert.equal(seen.size, 36);
});

test('generateDynamicMath adapts difficulty across grades 1, 2, 5, and 6', () => {
  assert.equal(Questions.inferGradeFromPacks(['grade1-starter']), 1);
  assert.equal(Questions.inferGradeFromPacks(['grade2-bridge', 'poetry-idiom']), 2);
  assert.equal(Questions.inferGradeFromPacks(['grade5-advance']), 5);
  assert.equal(Questions.inferGradeFromPacks(['grade6-sprint']), 6);

  for (const grade of [1, 2, 5, 6]) {
    for (let k = 0; k < 3; k++) {
      let calls = 0;
      const rng = () => {
        const idx = calls++;
        if (idx === 0) return (k + 0.05) / 3;
        return ((idx * 31 + grade * 7) % 97) / 100;
      };
      const q = Questions.generateDynamicMath(rng, 1, grade);
      assert.equal(q.subject, 'math');
      assert.equal(q.options.length, 4, q.id);
      assert.equal(new Set(q.options).size, 4, `duplicate options in ${q.id}: ${q.options.join(', ')}`);
      assert.ok(q.id.startsWith(`ma-dyn-g${grade}-`), `expected grade ${grade} id, got ${q.id}`);
      if (q.inputMode === 'numeric') {
        assert.equal(q.numericAnswer, q.options[q.answer], q.id);
      }
    }
  }
});

test('generateDynamicPoetryTile and generateDynamicSpelling produce valid interactive questions', () => {
  const seenPoetry = new Set();
  for (let i = 0; i < 24; i++) {
    let c1 = 0;
    const rng1 = () => (c1++ === 0 ? (i + 0.01) / 24 : ((c1 * 23 + i * 11) % 97) / 100);
    const pq = Questions.generateDynamicPoetryTile(rng1);
    assert.equal(pq.subject, 'chinese');
    assert.equal(pq.inputMode, 'tile-order');
    assert.ok(pq.tileAnswer && pq.tiles.length >= Array.from(pq.tileAnswer).length, pq.id);
    assert.equal(new Set(pq.options).size, 4, pq.id);
    assert.equal(QuizUI.resolveTileOptionIndex(pq, pq.tileAnswer), pq.answer);
    assert.notEqual(QuizUI.resolveTileOptionIndex(pq, '错误诗句'), pq.answer);
    seenPoetry.add(pq.id);
  }
  assert.equal(seenPoetry.size, 24);

  const seenSpell = new Set();
  for (let i = 0; i < 28; i++) {
    let c2 = 0;
    const rng2 = () => (c2++ === 0 ? (i + 0.01) / 28 : ((c2 * 19 + i * 13) % 97) / 100);
    const sq = Questions.generateDynamicSpelling(rng2);
    assert.equal(sq.subject, 'english');
    assert.equal(sq.inputMode, 'spell');
    assert.ok(sq.speakText && sq.spellAnswer === sq.speakText, sq.id);
    assert.ok(sq.letterBank.length >= sq.spellAnswer.length, sq.id);
    assert.equal(new Set(sq.options).size, 4, sq.id);
    assert.equal(QuizUI.resolveSpellOptionIndex(sq, sq.spellAnswer.toUpperCase()), sq.answer);
    assert.notEqual(QuizUI.resolveSpellOptionIndex(sq, 'zzzzz'), sq.answer);
    seenSpell.add(sq.spellAnswer);
  }
  assert.equal(seenSpell.size, 28);
});
