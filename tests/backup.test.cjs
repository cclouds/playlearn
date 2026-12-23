const test = require('node:test');
const assert = require('node:assert/strict');
const Backup = require('../public/shared/backup.js');

function createMemoryStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

const sampleQuestionA = {
  id: 'custom-1',
  subject: 'math',
  tag: '家长出题',
  prompt: '3 × 9 等于多少？',
  options: ['27', '24', '21', '18'],
  answer: 0,
  explain: '三九二十七。'
};

const sampleQuestionB = {
  id: 'custom-2',
  subject: 'chinese',
  tag: '家长出题',
  prompt: '“举头望明月”的下一句是？',
  options: ['低头思故乡', '处处闻啼鸟', '红掌拨清波', '春风吹又生'],
  answer: 0,
  explain: '出自李白《静夜思》。'
};

test('exportBackup and getBackupSummary read all PlayLearn storage keys', () => {
  const storage = createMemoryStorage({
    [Backup.STORAGE_KEYS.blockAcademy]: JSON.stringify({ chapter: 2, night: 7 }),
    [Backup.STORAGE_KEYS.islandAdventure]: JSON.stringify({ round: 4, badges: ['chinese', 'math'] }),
    [Backup.STORAGE_KEYS.customQuestions]: JSON.stringify([sampleQuestionA])
  });

  const summary = Backup.getBackupSummary(storage);
  assert.equal(summary.hasBlockAcademy, true);
  assert.equal(summary.hasIslandAdventure, true);
  assert.equal(summary.blockSummary, '第 2 章 · 第 7 夜');
  assert.equal(summary.islandSummary, '第 4 回合 · 2 枚徽章');
  assert.equal(summary.customQuestionCount, 1);

  const exported = Backup.exportBackup(storage, new Date('2026-12-23T06:00:00.000Z'));
  assert.equal(exported.app, 'PlayLearn');
  assert.equal(exported.schemaVersion, 1);
  assert.equal(exported.exportedAt, '2026-12-23T06:00:00.000Z');
  assert.deepEqual(exported.data.blockAcademy, { chapter: 2, night: 7 });
  assert.deepEqual(exported.data.islandAdventure, { round: 4, badges: ['chinese', 'math'] });
  assert.equal(exported.data.customQuestions.length, 1);
});

test('importBackup replace mode restores saves and custom questions', () => {
  const source = createMemoryStorage({
    [Backup.STORAGE_KEYS.blockAcademy]: JSON.stringify({ chapter: 3, night: 12 }),
    [Backup.STORAGE_KEYS.islandAdventure]: JSON.stringify({ round: 8, badges: ['science'] }),
    [Backup.STORAGE_KEYS.customQuestions]: JSON.stringify([sampleQuestionA])
  });
  const payload = JSON.stringify(Backup.exportBackup(source));

  const target = createMemoryStorage();
  const res = Backup.importBackup(target, payload, { mode: 'replace' });
  assert.equal(res.restoredBlock, true);
  assert.equal(res.restoredIsland, true);
  assert.equal(res.totalQuestions, 1);

  const summary = Backup.getBackupSummary(target);
  assert.equal(summary.blockSummary, '第 3 章 · 第 12 夜');
  assert.equal(summary.islandSummary, '第 8 回合 · 1 枚徽章');
  assert.equal(summary.customQuestionCount, 1);
});

test('importBackup questions-only mode preserves existing saves and deduplicates questions', () => {
  const target = createMemoryStorage({
    [Backup.STORAGE_KEYS.blockAcademy]: JSON.stringify({ chapter: 4, night: 16 }),
    [Backup.STORAGE_KEYS.customQuestions]: JSON.stringify([sampleQuestionA])
  });

  const incoming = {
    app: 'PlayLearn',
    schemaVersion: 1,
    exportedAt: '2026-12-23T06:00:00.000Z',
    data: {
      blockAcademy: { chapter: 1, night: 1 },
      islandAdventure: { round: 1, badges: [] },
      customQuestions: [sampleQuestionA, sampleQuestionB]
    }
  };

  const res = Backup.importBackup(target, incoming, { mode: 'questions-only' });
  assert.equal(res.restoredBlock, false);
  assert.equal(res.restoredIsland, false);
  assert.equal(res.addedQuestions, 1);
  assert.equal(res.totalQuestions, 2);

  // 原有方块学园存档未被覆盖
  assert.equal(Backup.getBackupSummary(target).blockSummary, '第 4 章 · 第 16 夜');
  assert.equal(Backup.getBackupSummary(target).hasIslandAdventure, false);
});

test('validateBackup rejects invalid JSON, wrong app, bad version, and malformed questions', () => {
  assert.throws(() => Backup.validateBackup('{bad json'), /JSON/);
  assert.throws(() => Backup.validateBackup({ app: 'Other', schemaVersion: 1, data: {} }), /PlayLearn/);
  assert.throws(() => Backup.validateBackup({ app: 'PlayLearn', schemaVersion: 99, data: {} }), /版本/);
  assert.throws(() => Backup.validateBackup({
    app: 'PlayLearn',
    schemaVersion: 1,
    data: {
      blockAcademy: null,
      islandAdventure: null,
      customQuestions: [{ subject: 'unknown', prompt: 'x', options: ['a', 'b'], answer: 0 }]
    }
  }), /自定义题库/);
});
