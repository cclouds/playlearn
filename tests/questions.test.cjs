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
