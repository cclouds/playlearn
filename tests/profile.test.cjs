const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const Backup = require('../public/shared/backup.js');
const { BlockAcademyEngine } = require('../public/games/block-academy/game.js');
const { GameEngine: IslandEngine } = require('../public/games/island-adventure/game.js');

function createMemoryStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('custom questions added in Island or Parent Center are shared with Block Academy', () => {
  const storage = createMemoryStorage();
  const island = new IslandEngine({ rng: () => 0.1, storage });
  const added = island.addCustomQuestion({
    subject: 'science',
    tag: '家庭实验',
    prompt: '冰块在室温下融化成水属于什么变化？',
    options: ['物理变化', '化学变化', '核变化', '没有变化'],
    explain: '水的状态改变但物质本身不变，属于物理变化。'
  });
  assert.equal(added.ok, true);
  assert.equal(Profile.getCustomQuestions(storage, 'science').length, 1);

  // 方块学园能读到共享题库并在抽题时命中
  const block = new BlockAcademyEngine({ rng: () => 0.9999, storage });
  const picked = block.drawQuestion('science');
  assert.equal(picked.id, added.question.id);
});

test('wrong answers sync across Island Adventure and Block Academy and follow V3.4 SRS intervals', () => {
  const storage = createMemoryStorage();
  const island = new IslandEngine({ rng: () => 0, storage });
  island.rollDice();
  const q = island.state.encounter.question;
  const wrongIdx = (q.answer + 1) % q.options.length;
  island.submitAnswer(wrongIdx);

  // 错题已写入统一档案
  const sharedWrong = Profile.getWrongPool(storage, q.subject);
  assert.equal(sharedWrong.length, 1);
  assert.equal(sharedWrong[0].id, q.id);

  // 方块学园抽题会优先命中跨游戏错题（rng=0 < 0.45 触发错题复现）
  const block = new BlockAcademyEngine({ rng: () => 0, storage });
  const picked = block.drawQuestion(q.subject);
  assert.equal(picked.id, q.id);
  assert.equal(picked.isWrongReview, true);

  // 在方块学园完成到期复习：升至第 1 阶（1 天后复查），未到期重复作答不跳级，走完全部 5 阶（1/3/7/14/30 天）后移出
  let t = new Date(Math.max(Date.now(), Date.parse('2026-12-27T12:00:00.000Z')) + 60000);
  Profile.recordAnswer(storage, { question: q, isCorrect: true, game: 'block-academy', now: t });
  let item = Profile.getWrongPool(storage, q.subject, t)[0];
  assert.equal(item.reviewStage, 1);
  assert.equal(item.intervalDays, 1);
  // 未到期不跳级
  Profile.recordAnswer(storage, { question: q, isCorrect: true, game: 'block-academy', now: new Date(t.getTime() + 1000) });
  assert.equal(Profile.getWrongPool(storage, q.subject, t)[0].reviewStage, 1);
  // 依次到期完成 3/7/14/30 天复查后移出
  for (let step = 0; step < 5; step++) {
    item = Profile.getWrongPool(storage, q.subject, t)[0];
    t = new Date(item.nextReviewAt + 1000);
    Profile.recordAnswer(storage, { question: q, isCorrect: true, game: 'block-academy', now: t });
  }
  assert.equal(Profile.getWrongPool(storage, q.subject, t).length, 0);
});

test('batch import supports pipe-delimited text and JSON arrays with deduplication', () => {
  const storage = createMemoryStorage();
  const text = [
    '# 注释行会被忽略',
    '数学|7 × 8 等于多少？|56|54|48|63|七八五十六',
    '语文|“春眠不觉晓”的下一句是？|处处闻啼鸟|花落知多少|低头思故乡|红掌拨清波|出自孟浩然《春晓》',
    '无效学科|题干|A|B'
  ].join('\n');

  const r1 = Profile.importBatchQuestions(storage, text);
  assert.equal(r1.ok, true);
  assert.equal(r1.added, 2);
  assert.equal(r1.errors.length, 1);

  const jsonPayload = JSON.stringify([
    { subject: 'math', prompt: '7 × 8 等于多少？', options: ['56', '54'], answer: 0 },
    { subject: 'english', prompt: '“苹果”的英文是？', options: ['apple', 'banana', 'pear'], answer: 0 }
  ]);
  const r2 = Profile.importBatchQuestions(storage, jsonPayload);
  assert.equal(r2.ok, true);
  assert.equal(r2.added, 1);
  assert.equal(r2.skipped, 1);
  assert.equal(r2.total, 3);
});

test('summary tracks daily goal, subject accuracy, weak tags, and manual mastery clears game saves', () => {
  const now = new Date('2026-12-23T08:00:00.000Z');
  const storage = createMemoryStorage({
    'playlearn-block-save-v1': JSON.stringify({
      chapter: 1,
      night: 2,
      wrongPool: [{ id: 'ch-q1', subject: 'chinese', tag: '古诗', prompt: 'p', options: ['a', 'b'], answer: 0 }]
    })
  });

  // 首次读取自动迁移旧存档中的错题
  assert.equal(Profile.getWrongPool(storage, 'chinese', now).length, 1);

  Profile.setDailyGoal(storage, 10, now);
  Profile.recordAnswer(storage, {
    question: { id: 'ma-1', subject: 'math', tag: '乘法', prompt: '2×3=?', options: ['6', '5'], answer: 0 },
    isCorrect: false,
    game: 'block-academy',
    now
  });
  Profile.recordAnswer(storage, {
    question: { id: 'ma-2', subject: 'math', tag: '乘法', prompt: '2×4=?', options: ['8', '7'], answer: 0 },
    isCorrect: true,
    game: 'island-adventure',
    now
  });

  const summary = Profile.getSummary(storage, now);
  assert.equal(summary.dailyGoal, 10);
  assert.equal(summary.dailyTotal, 2);
  assert.equal(summary.dailyCorrect, 1);
  assert.equal(summary.weakTags[0].tag, '乘法');
  assert.equal(summary.weakTags[0].rate, 50);

  // 手动标记已掌握会同步清理统一档案与游戏存档
  assert.equal(Profile.markWrongMastered(storage, 'ch-q1', now), true);
  assert.equal(Profile.getWrongPool(storage, 'chinese', now).length, 0);
  const blockSave = JSON.parse(storage.getItem('playlearn-block-save-v1'));
  assert.equal(blockSave.wrongPool.length, 0);

  // 备份导出包含 V1.1 profile，并可完整恢复
  const exported = Backup.exportBackup(storage, now);
  assert.ok(exported.data.profile);
  const target = createMemoryStorage();
  Backup.importBackup(target, JSON.stringify(exported), { mode: 'replace' });
  assert.equal(Profile.getSummary(target, now).dailyGoal, 10);
});

test('check-in streak and achievement badges unlock across days and games', () => {
  const storage = createMemoryStorage();
  const day1 = new Date('2026-12-21T10:00:00.000Z');
  const day2 = new Date('2026-12-22T10:00:00.000Z');
  const day3 = new Date('2026-12-23T10:00:00.000Z');
  Profile.setDailyGoal(storage, 5, day1);

  const sampleQ = (id, subject) => ({
    id, subject, tag: '综合', prompt: id, options: ['A', 'B'], answer: 0
  });

  // 连续 3 天各答对 5 题，跨 3 款游戏
  const games = ['block-academy', 'island-adventure', 'meteor-quiz'];
  [day1, day2, day3].forEach((d, dayIdx) => {
    for (let i = 0; i < 5; i++) {
      Profile.recordAnswer(storage, {
        question: sampleQ(`q-${dayIdx}-${i}`, ['chinese', 'math', 'english', 'science', 'math'][i]),
        isCorrect: true,
        game: games[dayIdx],
        now: d
      });
    }
  });

  const status = Profile.getCheckInStatus(storage, day3);
  assert.equal(status.streak, 3);
  assert.equal(status.bestStreak, 3);
  assert.equal(status.totalDays, 3);
  assert.equal(status.last7Days.length, 7);
  assert.equal(status.last7Days[6].done, true);

  const badges = Profile.getAchievements(storage, day3);
  const byId = Object.fromEntries(badges.map(b => [b.id, b]));
  assert.equal(byId['first-answer'].unlocked, true);
  assert.equal(byId['daily-goal'].unlocked, true);
  assert.equal(byId['streak-3'].unlocked, true);
  assert.equal(byId['all-subjects'].unlocked, true);
  assert.equal(byId['all-games'].unlocked, true);
  assert.equal(byId['streak-7'].unlocked, false);
});

test('named custom packs can be created, toggled, exported, imported, and deleted', () => {
  const storage = createMemoryStorage();
  const created = Profile.createCustomPack(storage, {
    name: '期中数学复习',
    text: '数学|6 × 7 = ?|42|36|48|49|六七四十二\n数学|8 × 9 = ?|72|64|81|63|八九七十二'
  });
  assert.equal(created.ok, true);
  assert.equal(created.count, 2);

  // 新建包自动启用，getCustomQuestions 可读到包内题目
  assert.equal(Profile.getCustomQuestions(storage, 'math').length, 2);

  // 取消勾选该自定义包后，游戏抽题不再包含该包题目
  assert.equal(Profile.setEnabledPacks(storage, ['grade3-core']).ok, true);
  assert.equal(Profile.getCustomQuestions(storage, 'math').length, 0);

  // 导出单包 JSON 并导入到另一台设备
  const exported = Profile.exportCustomPack(storage, created.pack.id);
  assert.equal(exported.app, 'PlayLearnPack');
  assert.equal(exported.pack.questions.length, 2);

  const otherStorage = createMemoryStorage();
  const imported = Profile.importCustomPack(otherStorage, JSON.stringify(exported));
  assert.equal(imported.ok, true);
  assert.equal(imported.pack.name, '期中数学复习');
  assert.equal(Profile.getCustomQuestions(otherStorage, 'math').length, 2);

  // 删除自定义包后若无启用包则自动回退到 grade3-core
  Profile.setEnabledPacks(otherStorage, [imported.pack.id]);
  assert.equal(Profile.deleteCustomPack(otherStorage, imported.pack.id), true);
  assert.deepEqual(Profile.getEnabledPacks(otherStorage), ['grade3-core']);
});

test('buildAiPrompt generates structured instructions and parser cleans dirty AI replies', () => {
  const prompt = Profile.buildAiPrompt({
    grade: '四年级',
    subject: 'math',
    topic: '乘法分配律',
    count: 10
  });
  assert.ok(prompt.includes('四年级'));
  assert.ok(prompt.includes('乘法分配律'));
  assert.ok(prompt.includes('10 道'));

  // 模拟带寒暄、序号、粗体和代码块围栏的 AI 文本回复
  const dirtyPipeReply = [
    '好的，为你整理了以下题目：',
    '```text',
    '学科|题干|正确答案|干扰项1|干扰项2|干扰项3|解析',
    '1. **数学**|25 × (4 + 8) 等于多少？|300|200|100|320|乘法分配律：25×4+25×8=300',
    '- 数学|125 × 8 等于多少？|1000|800|900|1200|记住经典凑整：125×8=1000',
    '```',
    '祝学习愉快！'
  ].join('\n');

  const p1 = Profile.parseBatchQuestions(dirtyPipeReply);
  assert.equal(p1.items.length, 2);
  assert.equal(p1.errors.length, 0);
  assert.equal(p1.items[0].subject, 'math');
  assert.equal(p1.items[0].options[0], '300');

  // 模拟带前后说明文字的 JSON 数组 AI 回复
  const dirtyJsonReply = '以下是生成的 JSON 题目：\n[{"subject":"english","prompt":"“太阳”的英文是？","options":["sun","moon","star","sky"],"answer":0,"explain":"sun 表示太阳"}]\n希望有帮助！';
  const p2 = Profile.parseBatchQuestions(dirtyJsonReply);
  assert.equal(p2.items.length, 1);
  assert.equal(p2.items[0].subject, 'english');
});

test('multi-player profiles isolate grades/wrongPool/stats, survive backup, and support parent lock', () => {
  const storage = createMemoryStorage();
  assert.equal(Profile.listProfiles(storage).profiles.length, 1);
  assert.equal(Profile.isParentLockEnabled(storage), false);

  // 默认档案（三年级）记一道错题
  Profile.recordAnswer(storage, {
    question: { id: 'p1-q', subject: 'math', tag: '乘法', prompt: '3×4=?', options: ['12', '10'], answer: 0 },
    isCorrect: false,
    game: 'meteor-quiz'
  });
  assert.equal(Profile.getWrongPool(storage).length, 1);

  // 创建二宝档案（一年级）并自动切换
  const created = Profile.createProfile(storage, { name: '妹妹', avatar: '🎀', gradePackId: 'grade1-starter' });
  assert.equal(created.ok, true);
  assert.equal(Profile.listProfiles(storage).activeProfile.name, '妹妹');
  assert.deepEqual(Profile.getEnabledPacks(storage), ['grade1-starter']);
  // 错题本与默认档案完全隔离
  assert.equal(Profile.getWrongPool(storage).length, 0);

  // 开启家长锁并验证算术挑战
  assert.equal(Profile.setParentLockEnabled(storage, true), true);
  const ch = Profile.createParentChallenge(() => 0);
  assert.ok(ch.prompt.includes('12 × 3'));
  assert.equal(ch.answer, '36');

  // 备份导出/导入完整保留多孩档案与家长锁状态
  const exported = Backup.exportBackup(storage);
  const target = createMemoryStorage();
  Backup.importBackup(target, JSON.stringify(exported), { mode: 'replace' });
  assert.equal(Profile.listProfiles(target).profiles.length, 2);
  assert.equal(Profile.listProfiles(target).activeProfile.name, '妹妹');
  assert.equal(Profile.isParentLockEnabled(target), true);

  // 切回默认档案，原有错题与三年级包完好无损
  assert.equal(Profile.switchProfile(target, 'default').ok, true);
  assert.equal(Profile.getWrongPool(target).length, 1);

  // 删除多余档案，剩 1 个时禁止再删
  assert.equal(Profile.deleteProfile(target, created.profile.id).ok, true);
  assert.equal(Profile.deleteProfile(target, 'default').ok, false);
});
