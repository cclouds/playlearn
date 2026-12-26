const test = require('node:test');
const assert = require('node:assert/strict');
const Questions = require('../public/shared/questions.js');
const Profile = require('../public/shared/profile.js');
const { BlockAcademyEngine } = require('../public/games/block-academy/game.js');
const { GameEngine: IslandEngine } = require('../public/games/island-adventure/game.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('all registered question packs have unique IDs and valid options', () => {
  const packs = Questions.listPacks();
  assert.equal(packs.length, 8);
  const gradePacks = packs.filter(p => p.category === 'grade');
  assert.deepEqual(gradePacks.map(p => p.gradeNum), [1, 2, 3, 4, 5, 6]);
  const validSubjects = new Set(['chinese', 'math', 'english', 'science']);
  const ids = new Set();

  for (const meta of packs) {
    const pack = Questions.QUESTION_PACKS.get(meta.id);
    assert.ok(pack && pack.questions.length > 0, meta.id);
    for (const q of pack.questions) {
      assert.ok(validSubjects.has(q.subject), q.id);
      assert.ok(!ids.has(q.id), `duplicate id: ${q.id}`);
      ids.add(q.id);
      assert.ok(q.prompt && q.explain && Array.isArray(q.options) && q.options.length >= 2, q.id);
      assert.ok(Number.isInteger(q.answer) && q.options[q.answer], q.id);
      assert.equal(new Set(q.options).size, q.options.length, q.id);
    }
  }
  assert.equal(ids.size, 444);
  for (const id of ['grade1-starter', 'grade2-bridge', 'grade4-preview', 'grade5-advance', 'grade6-sprint']) {
    assert.equal(Questions.QUESTION_PACKS.get(id).questions.length, 60, id);
  }
  assert.equal(Questions.QUESTION_PACKS.get('grade3-core').questions.length, 80);
  assert.equal(Questions.QUESTION_PACKS.get('poetry-idiom').questions.length, 32);
  assert.equal(Questions.QUESTION_PACKS.get('math-thinking').questions.length, 32);
});

test('switching enabled packs changes questions drawn in both games and falls back safely', () => {
  const storage = createMemoryStorage();
  assert.equal(Profile.setEnabledPacks(storage, []).ok, false);

  // 切换到四年级进阶包
  const res = Profile.setEnabledPacks(storage, ['grade4-preview']);
  assert.equal(res.ok, true);

  const block = new BlockAcademyEngine({ rng: () => 0.5, storage });
  const qBlock = block.drawQuestion('science');
  assert.ok(qBlock.id.startsWith('g4-sc-'), qBlock.id);

  const island = new IslandEngine({ rng: () => 0.5, storage });
  const qIsland = island.drawQuestion('english');
  assert.ok(qIsland.id.startsWith('g4-en-'), qIsland.id);

  // 仅启用语文古诗专题包时：语文命中专题包，数学自动回退到三年级基础包不报错
  Profile.setEnabledPacks(storage, ['poetry-idiom']);
  const qPoetry = block.drawQuestion('chinese');
  assert.ok(qPoetry.id.startsWith('tp-'), qPoetry.id);

  const qMathFallback = block.drawQuestion('math');
  assert.equal(qMathFallback.subject, 'math');
  assert.ok(qMathFallback.prompt && qMathFallback.options.length >= 2);

  // selectGradePack 一键切换年级包（如切到六年级），同时自动保留已启用的专题包
  const allGradeIds = Questions.listPacks().filter(p => p.category === 'grade').map(p => p.id);
  Profile.setEnabledPacks(storage, ['grade1-starter', 'poetry-idiom']);
  const switched = Profile.selectGradePack(storage, 'grade6-sprint', allGradeIds);
  assert.equal(switched.ok, true);
  assert.deepEqual(switched.enabledPacks, ['grade6-sprint', 'poetry-idiom']);
  const qGrade6 = block.drawQuestion('science');
  assert.ok(qGrade6.id.startsWith('g6-sc-'), qGrade6.id);
});
