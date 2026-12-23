const test = require('node:test');
const assert = require('node:assert/strict');
const { SpiritAutochessEngine } = require('../public/games/spirit-autochess/game.js');
const Profile = require('../public/shared/profile.js');
const Backup = require('../public/shared/backup.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('buying three identical units triggers automatic 2-star evolution', () => {
  const storage = createMemoryStorage();
  const engine = new SpiritAutochessEngine({ rng: () => 0, storage });
  // 初始棋盘上已有 1 只 1★ ch-sprout，把商店前两格设为 ch-sprout 买齐 3 只
  engine.state.shop = [
    { unitId: 'ch-sprout', sold: false },
    { unitId: 'ch-sprout', sold: false },
    { unitId: 'ma-fox', sold: false },
    { unitId: 'en-otter', sold: false }
  ];

  const r1 = engine.buyFromShop(0);
  assert.equal(r1.ok, true);
  assert.equal(r1.evolved.length, 0);

  const r2 = engine.buyFromShop(1);
  assert.equal(r2.ok, true);
  assert.equal(r2.evolved.length, 1);
  assert.equal(r2.evolved[0].star, 2);

  // 进化优先保留在棋盘主位
  const evolvedOnBoard = engine.state.board.find(u => u.unitId === 'ch-sprout');
  assert.ok(evolvedOnBoard);
  assert.equal(evolvedOnBoard.star, 2);
  assert.equal(engine.state.bench.filter(u => u.unitId === 'ch-sprout').length, 0);
});

test('deploy, population cap, traits, and sell refund work properly', () => {
  const storage = createMemoryStorage();
  const engine = new SpiritAutochessEngine({ rng: () => 0.1, storage });
  engine.state.bench = [
    { uid: 'b1', unitId: 'ch-crane', star: 1 },
    { uid: 'b2', unitId: 'sc-beetle', star: 1 }
  ];

  // 初始 2/3 人口，可以再上阵 1 只
  assert.equal(engine.deployFromBench(0, 3, 0).ok, true);
  assert.equal(engine.state.board.length, 3);

  // 已满 3/3 人口，部署到空位应被拦截
  assert.equal(engine.deployFromBench(0, 3, 4).ok, false);

  // 语文森灵 2 只已激活羁绊
  const { list, aggregate } = engine.getActiveTraits();
  const chineseTrait = list.find(t => t.id === 'chinese');
  assert.ok(chineseTrait && chineseTrait.activeTier);
  assert.ok(aggregate.hpPct > 0);

  // 出售备战席单位退还金币
  const goldBefore = engine.state.gold;
  const sellRes = engine.sellUnit('bench', 0);
  assert.equal(sellRes.ok, true);
  assert.equal(engine.state.gold, goldBefore + sellRes.refund);
});

test('quiz rewards grant gold/blessing and sync answers with shared Profile', () => {
  const storage = createMemoryStorage();
  const engine = new SpiritAutochessEngine({ rng: () => 0.5, storage });
  const goldBefore = engine.state.gold;

  const q1 = engine.startQuiz('gold', 'math');
  assert.equal(q1.ok, true);
  const res1 = engine.submitQuizAnswer(q1.quiz.question.answer);
  assert.equal(res1.correct, true);
  assert.equal(engine.state.gold, goldBefore + 5);

  const q2 = engine.startQuiz('blessing', 'chinese');
  assert.equal(q2.ok, true);
  const wrongIdx = (q2.quiz.question.answer + 1) % q2.quiz.question.options.length;
  const res2 = engine.submitQuizAnswer(wrongIdx);
  assert.equal(res2.correct, false);

  // 本回合 2 次已用完
  assert.equal(engine.canStartQuiz(), false);
  // 错题已同步进入跨游戏共享错题本
  assert.equal(Profile.getWrongPool(storage, 'chinese').length, 1);
  assert.equal(Profile.getSummary(storage).dailyTotal, 2);
});

test('auto-battle resolves round, advances wave on win, and persists in backup', () => {
  const storage = createMemoryStorage();
  const engine = new SpiritAutochessEngine({ rng: () => 0.2, storage });
  // 给己方一支强力 2★ 小队确保稳赢第 1 关
  engine.state.board = [
    { uid: 'u1', unitId: 'ch-sprout', star: 2, row: 2, col: 2 },
    { uid: 'u2', unitId: 'ma-fox', star: 2, row: 3, col: 3 },
    { uid: 'u3', unitId: 'sc-salamander', star: 2, row: 3, col: 1 }
  ];

  const start = engine.startBattle();
  assert.equal(start.ok, true);
  assert.equal(engine.state.phase, 'battle');

  let finalStep = null;
  for (let i = 0; i < 60; i++) {
    finalStep = engine.stepBattle();
    if (finalStep.finished) break;
  }
  assert.ok(finalStep && finalStep.finished);
  assert.equal(finalStep.won, true);
  assert.equal(engine.state.round, 2);
  assert.equal(engine.state.phase, 'prep');

  // 备份摘要与导入恢复支持精灵自走棋
  const summary = Backup.getBackupSummary(storage);
  assert.equal(summary.hasSpiritAutochess, true);
  assert.ok(summary.autochessSummary.includes('第 2 关'));

  const exported = Backup.exportBackup(storage);
  const target = createMemoryStorage();
  const imported = Backup.importBackup(target, JSON.stringify(exported), { mode: 'replace' });
  assert.equal(imported.restoredAutochess, true);

  const reloaded = new SpiritAutochessEngine({ storage: target });
  assert.equal(reloaded.loadSaved(), true);
  assert.equal(reloaded.state.round, 2);
});

test('equipment crafting, equipping, unequipping, and evolution inheritance work', () => {
  const storage = createMemoryStorage();
  const engine = new SpiritAutochessEngine({ rng: () => 0.1, storage });
  // 开局自带 power_glove + vital_orb，可合成吸血之牙 vamp_fang
  const craftable = engine.getCraftableRecipes().filter(r => r.canCraft);
  assert.ok(craftable.some(r => r.id === 'vamp_fang'));

  const crafted = engine.craftItem('vamp_fang');
  assert.equal(crafted.ok, true);
  assert.deepEqual(engine.state.bag, ['vamp_fang']);

  // 穿戴到棋盘上的 ch-sprout (row 2, col 1)
  assert.equal(engine.equipItem(0, 'board', { row: 2, col: 1 }).ok, true);
  assert.equal(engine.state.bag.length, 0);
  assert.deepEqual(engine.state.board[0].items, ['vamp_fang']);

  // 三合一进化时保留装备并将同名重复特殊装退回背包
  engine.state.bench = [
    { uid: 'b1', unitId: 'ch-sprout', star: 1, items: ['vamp_fang', 'iron_shell'] },
    { uid: 'b2', unitId: 'ch-sprout', star: 1, items: ['mana_crystal'] }
  ];
  const evolved = engine.checkAutoCombine();
  assert.equal(evolved.length, 1);
  const hero = engine.state.board.find(u => u.unitId === 'ch-sprout');
  assert.equal(hero.star, 2);
  assert.equal(hero.items.length, 2);
  // 多出的重复 vamp_fang 和第 3 件 mana_crystal 退回背包
  assert.equal(engine.state.bag.length, 2);

  // 卸下装备回到背包
  assert.equal(engine.unequipItem('board', { row: hero.row, col: hero.col }, 0).ok, true);
  assert.equal(engine.state.bag.length, 3);
});

test('weather buffs fighters and dual-element combo skills trigger during battle', () => {
  const storage = createMemoryStorage();
  const engine = new SpiritAutochessEngine({ rng: () => 0.2, storage });
  engine.state.weatherOrder = ['storm', 'sunny', 'rain', 'dew', 'sand'];
  assert.equal(engine.getCurrentWeather().id, 'storm');

  // 放置语文 + 英语 + 数学三只精灵，同时满足「润物无声」(tick 2) 和雷暴天气 (+20 蓝)
  engine.state.board = [
    { uid: 'u1', unitId: 'ch-sprout', star: 2, row: 2, col: 1, items: [] },
    { uid: 'u2', unitId: 'en-otter', star: 2, row: 2, col: 3, items: [] },
    { uid: 'u3', unitId: 'ma-fox', star: 2, row: 3, col: 2, items: [] }
  ];

  const readyCombos = engine.getReadyCombos().filter(c => c.ready).map(c => c.id);
  assert.ok(readyCombos.includes('combo-dew-tide'));
  assert.ok(readyCombos.includes('combo-storm-tide'));

  engine.startBattle();
  const fox = engine.state.battle.fighters.find(f => f.uid === 'u3');
  assert.equal(fox.mana, 20); // 雷暴天气数学单位开场 +20 蓝

  engine.stepBattle(); // tick 1
  const step2 = engine.stepBattle(); // tick 2 触发「润物无声」
  assert.ok(engine.state.battle.triggeredCombos.includes('combo-dew-tide'));
  assert.ok(step2.events.some(e => e.type === 'combo'));
});
