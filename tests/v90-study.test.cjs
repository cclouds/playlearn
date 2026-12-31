const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const P = require('../public/shared/profile');
const Q = require('../public/shared/questions');
const B = require('../public/shared/backup');
const Sync = require('../public/shared/sync-client');
const U = require('../public/study/core');
function memory() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
}
test('All registered activities and their local scripts exist, grade packs have usable answers', () => {
  assert.equal(new Set(P.CATALOG_GAMES.map((x) => x.id)).size, 37);
  for (const game of P.CATALOG_GAMES) {
    const file = 'public/' + game.href + 'index.html';
    const html = fs.readFileSync(file, 'utf8');
    for (const [, src] of html.matchAll(/<script[^>]+src="([^"]+)"/g)) {
      assert.ok(fs.existsSync('public/' + game.href + src), file + ' ' + src);
    }
  }
  const ids = new Set();
  for (const pack of Q.QUESTION_PACKS.values()) {
    const prompts = new Set();
    for (const q of pack.questions) {
      assert.ok(q.id && !ids.has(q.id), q.id);
      ids.add(q.id);
      assert.ok(q.prompt.trim() && q.tag.trim() && P.SUBJECT_LABELS[q.subject], q.id);
      const key = q.prompt.trim() + JSON.stringify([...q.options].sort());
      assert.ok(!prompts.has(key), q.id);
      prompts.add(key);
      assert.ok(q.options[q.answer] && Number.isInteger(q.answer), q.id);
      assert.equal(new Set(q.options.map((o) => o.trim())).size, q.options.length, q.id);
      if (pack.category === 'grade') assert.ok(pack.gradeNum >= 1 && pack.gradeNum <= 6);
    }
  }
});
test('Course focus affects matching games only, respects blocked items, grade change and player boundaries', () => {
  const s = memory(),
    p = P.loadProfile(s);
  p.study = {
    course: { pack: 'grade3-core', subject: 'math', tags: ['时间换算'], enabled: true, updated: 10 },
  };
  P.saveProfile(s, p);
  const opts = { storage: s, rng: () => 0 };
  const q = Q.pickQuestion('math', opts);
  assert.equal(q.tag, '时间换算');
  assert.equal(Q.pickQuestion('english', opts).subject, 'english');
  assert.notEqual(Q.pickQuestion('math', { ...opts, blocked: new Set([q.id]) }).id, q.id);
  P.createProfile(s, { name: 'two' });
  assert.equal(P.loadProfile(s).study, undefined);
  P.switchProfile(s, 'default');
  P.selectGradePack(s, 'grade1-starter', ['grade1-starter', 'grade3-core']);
  assert.equal(P.loadProfile(s).study.course.enabled, false);
});
test('Due review, weak topics, prerequisite practice and duplicate-free exam', () => {
  const s = memory(),
    all = [...Q.QUESTION_PACKS.values()].flatMap((g) => g.questions);
  const q = all.find((x) => x.tag === '时间换算'),
    other = all.find((x) => x.tag === '周长');
  P.recordAnswer(s, { game: 'study', question: q, isCorrect: false });
  const p = P.loadProfile(s);
  const steps = U.next(
    p,
    [other, q, ...Q.coursePool({ subject: 'math', pack: 'grade3-core', tags: ['时间换算'] })],
    all,
  );
  assert.ok(!steps.at(-1).items.some((item) => item.id === q.id));
  assert.deepEqual(
    steps.map((x) => x.items[0].tag),
    ['时间换算', '认识时间', '时间换算'],
  );
  assert.deepEqual(
    U.paper([other, q, q], p, 10, true, () => 0),
    [q, other],
  );
  assert.equal(U.status(p, 'math', q.tag).right, 0);
});
test('Family tasks and rewards are single-use and survive backup, import and unrelated sync edits', () => {
  const f = {
    items: [
      { id: 1, kind: 'task', stars: 10, start: 3, goal: 2 },
      { id: 2, kind: 'reward', stars: 8 },
    ],
    balance: 0,
  };
  assert.equal(U.settle(f, 2, 'redeem', 0), false);
  assert.equal(U.settle(f, 1, 'approve', 4), false);
  assert.equal(U.settle(f, 1, 'approve', 5), true);
  assert.equal(U.settle(f, 1, 'approve', 6), false);
  assert.equal(U.settle(f, 2, 'redeem', 6), true);
  assert.equal(U.settle(f, 2, 'redeem', 6), false);
  const s = memory(),
    t = memory(),
    p = P.loadProfile(s);
  p.study = { family: { ...f, updated: 1 }, creations: { items: [], updated: 3 } };
  P.saveProfile(s, p);
  B.importBackup(t, JSON.stringify(B.exportBackup(s)));
  assert.equal(P.loadProfile(t).study.family.balance, 2);
  const p2 = P.loadProfile(t);
  p2.study.papers = { updated: 4, items: [] };
  P.saveProfile(t, p2);
  const merged = Sync.mergeBackupSnapshots(B.exportBackup(s), B.exportBackup(t));
  assert.equal(merged.data.profile.study.papers.updated, 4);
});
test('Workshop rejects broken paths, malformed imports and row wraparound', () => {
  const level = {
    name: 'one',
    story: '',
    mode: '赛车',
    pet: '火焰',
    rule: '开门',
    cells: Array(36).fill('·'),
    questions: [{ prompt: 'a', answer: 'b' }],
  };
  level.cells[2] = '题';
  assert.equal(U.validateLevel(level), true);
  assert.equal(U.neighbors(5).includes(6), false);
  level.cells[1] = level.cells[6] = '墙';
  assert.equal(U.validateLevel(level), false);
  assert.equal(U.validateLevel(null), false);
});

test('Course variants have stable IDs, unique answers and correct results', () => {
  const generated = new Map();
  for (const g of Q.listPacks().filter((g) => g.category === 'grade')) {
    const tags = Q.getActivePool('math', [g.id]).map((q) => q.tag);
    for (const q of Q.coursePool({ pack: g.id, subject: 'math', tags }).filter((q) =>
      q.id.startsWith('unit-'),
    )) {
      assert.equal(new Set(q.options).size, 4);
      const [a, b] = q.prompt.match(/\d+/g).map(Number);
      const expected = {
        时间换算: a * 60,
        面积: a * b,
        周长: 2 * (a + b),
        表内乘法: a * b,
        表内除法: a / b,
        两位数乘法: a * b,
        '20以内加法': a + b,
        '20以内减法': a - b,
      };
      assert.equal(Number(q.options[q.answer]), expected[q.tag]);
      generated.set(q.id, q);
    }
  }
  assert.equal(generated.size, 64);
});
