const test = require('node:test');
const assert = require('node:assert/strict');
const { BlockAcademyEngine } = require('../public/games/block-academy/game.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

test('two players move independently and mining awards resources', () => {
  const storage = createMemoryStorage();
  const engine = new BlockAcademyEngine({ rng: () => 0, storage });
  assert.equal(engine.state.players.length, 2);

  // P1 向左移动一格，P2 向右移动一格
  assert.equal(engine.movePlayer(0, -1, 0), true);
  assert.equal(engine.movePlayer(1, 1, 0), true);
  assert.equal(engine.state.players[0].x, 5);
  assert.equal(engine.state.players[1].x, 9);

  // 点击左上语文树 (1,1) 直接获得木头
  const woodBefore = engine.state.inventory.wood;
  const inter = engine.interactAt(1, 1, 0);
  assert.equal(inter.ok, true);
  assert.equal(inter.action, 'mine');
  assert.equal(engine.state.quiz, null);
  assert.equal(engine.state.inventory.wood, woodBefore + 3);
  engine.startBonus('double');
  assert.equal(engine.state.quiz.subject, 'chinese');

  const ans = engine.state.quiz.question.answer;
  const res = engine.submitQuizAnswer(ans);
  assert.equal(res.correct, true);
  assert.equal(engine.state.inventory.wood, woodBefore + 6);
  assert.equal(engine.state.grid[1][1].block, null);
});

test('building turret consumes materials and fires at night mobs', () => {
  const storage = createMemoryStorage();
  const engine = new BlockAcademyEngine({ rng: () => 0, storage });

  // 初始有 4 木 2 红石，足够造 1 座红石箭塔
  engine.selectTool('turret');
  const build = engine.interactAt(7, 3, 0);
  assert.equal(build.ok, true);
  assert.equal(engine.state.grid[3][7].block.type, 'turret');
  assert.equal(engine.state.inventory.redstone, 0);

  engine.startNight();
  assert.equal(engine.state.phase, 'night');
  assert.ok(engine.state.mobs.length > 0);
  const beforeCount = engine.state.mobs.length;
  // 推进一回合，箭塔会射击距离 <=4 的上方怪物 (7,0)
  const step = engine.stepMobs();
  assert.ok(step.turretShots.length >= 1);
  assert.ok(engine.state.mobs.length <= beforeCount);
});

test('crafting sword upgrade and save/load persistence work', () => {
  const storage = createMemoryStorage();
  const engine = new BlockAcademyEngine({ rng: () => 0, storage });
  engine.state.inventory.stone = 3;
  engine.state.inventory.wood = 2;
  const up = engine.craftSwordUpgrade();
  assert.equal(up.ok, true);
  assert.equal(engine.state.swordLevel, 2);

  const reloaded = new BlockAcademyEngine({ rng: () => 0, storage });
  assert.equal(reloaded.loadSaved(), true);
  assert.equal(reloaded.state.swordLevel, 2);
});

test('boss shield, challenge pause and daily limit survive a reload', () => {
  const storage = createMemoryStorage();
  const engine = new BlockAcademyEngine({ storage });
  engine.state.day = 5;
  engine.startNight();
  engine.startBonus('breakShield', 'math');
  const restored = new BlockAcademyEngine({ storage });
  assert.ok(restored.loadSaved());
  const s = restored.state;
  restored.stepMobs();
  assert.equal(s.tick, 0);
  const boss = s.mobs.find((m) => m.type === 'boss');
  assert.ok(boss.shield > 0);
  restored.submitQuizAnswer(s.quiz.question.answer);
  assert.equal(boss.shield, 0);
  assert.equal(boss.hp, boss.maxHp - 10);
  restored.startBonus('burst', 'science');
  restored.submitQuizAnswer((s.quiz.question.answer + 1) % 2);
  assert.equal(s.wrongPool.length, 1);
  assert.equal(boss.hp, boss.maxHp - 10);
  assert.deepEqual(restored.availablePowers(), []);
  restored.stepMobs();
  assert.equal(s.tick, 1);
});

test('a failed placement preserves the discount and a successful one consumes it', () => {
  const engine = new BlockAcademyEngine();
  engine.startBonus('discount', 'english');
  engine.submitQuizAnswer(engine.state.quiz.question.answer);
  assert.equal(engine.placeBlock(7, 5, 'turret').ok, false);
  assert.equal(engine.state.discount, true);
  assert.equal(engine.placeBlock(7, 3, 'turret').ok, true);
  assert.equal(engine.state.inventory.wood, 3);
  assert.equal(engine.state.inventory.redstone, 1);
  assert.equal(engine.state.discount, false);
  assert.equal(engine.placeBlock(7, 2, 'turret').ok, false);
});

test('a mixed defense can finish five chapters without quizzes', () => {
  for (const mix of [false, true]) {
    const engine = new BlockAcademyEngine({ storage: null, rng: () => 0 }),
      s = engine.state;
    const place = (x, y, id) => {
      if (!s.grid[y][x].block) engine.placeBlock(x, y, id);
    };
    while (s.phase === 'day') {
      for (const [x, y] of [
        [1, 1],
        [13, 1],
        [13, 9],
        [12, 9],
        [1, 9],
        [12, 1]
      ])
        engine.interactAt(x, y);
      engine.interactAt(6, 5);
      engine.craftSwordUpgrade();
      place(7, 3, 'turret');
      place(5, 5, 'turret');
      place(9, 5, 'turret');
      place(4, 4, 'farm');
      if (mix) {
        place(4, 6, 'factory');
        place(10, 6, 'lab');
        place(10, 4, 'repair');
        place(3, 4, 'nest');
      }
      place(7, 7, mix ? 'fire' : 'turret');
      place(6, 4, mix ? 'ice' : 'turret');
      place(8, 6, mix ? 'bolt' : 'turret');
      place(8, 4, mix ? 'bolt' : 'turret');
      const day = s.day;
      if (s.offers.length) engine.choosePerk(s.offers[0]);
      engine.startNight();
      while (s.phase === 'night' && s.tick < 100) engine.stepMobs();
      assert.ok(s.tick < 100);
      assert.equal(s.quiz, null);
      if (s.phase === 'day') assert.equal(s.day, day + 1);
    }
    assert.equal(s.phase, mix ? 'victory' : 'gameover');
    if (mix) assert.equal(s.day, 25);
    assert.ok(Object.values(s.stats).every((stat) => stat.total === 0));
  }
});

test('weather, approach and a pending draft survive reload and can only be claimed once', () => {
  const storage = createMemoryStorage();
  const engine = new BlockAcademyEngine({ storage, rng: () => 0.25 });
  engine.state.day = 4;
  engine.planDay();
  engine.save();
  assert.equal(engine.state.plan.event, 'fog');
  const reload = new BlockAcademyEngine({ storage, rng: () => 0.99 });
  assert.ok(reload.loadSaved());
  assert.deepEqual(reload.wave(), engine.wave());
  assert.deepEqual(reload.state.offers, engine.state.offers);
  assert.equal(new Set(reload.state.offers).size, 3);
  assert.equal(reload.range({ type: 'turret' }), 3);
  reload.startNight();
  assert.equal(reload.state.phase, 'day');
  assert.ok(reload.choosePerk('scout'));
  assert.equal(reload.range({ type: 'turret' }), 4);
  assert.equal(reload.choosePerk('scout'), false);
  assert.ok(engine.loadSaved());
  assert.deepEqual(engine.state.perks, ['scout']);
});

test('skills preserve unused casts, cap overkill, and account for armor, shields and repairs', () => {
  const engine = new BlockAcademyEngine({ rng: () => 0 });
  const s = engine.state;
  engine.startNight();
  assert.equal(engine.castSkill(0), false);
  const m = s.mobs[0];
  Object.assign(m, { type: 'armor', shield: 2, hp: 2 });
  engine.hit(m, 5, false, '测试');
  assert.equal(s.report.damage['测试'], 3);
  assert.ok(engine.castSkill(1));
  assert.equal(s.report.damage['家长 · 箭雨'], 10);
  assert.equal(engine.castSkill(1), false);
  assert.equal(s.totalDamage['家长 · 箭雨'], 10);
  engine.restart();
  engine.setJob(0, 'builder');
  engine.setJob(1, 'mage');
  engine.startNight();
  assert.equal(engine.castSkill(0), false);
  engine.hurtCore(engine.state.mobs[0], 2);
  assert.ok(engine.castSkill(0));
  assert.equal(engine.state.report.repairs, 2);
  assert.ok(engine.castSkill(1));
  assert.ok(engine.state.mobs.every((m) => m.frozen));
  engine.restart();
  engine.startNight();
  Object.assign(engine.state.mobs[0], { x: 6, y: 4 });
  assert.ok(engine.castSkill(0));
  assert.equal(engine.state.report.kills, 1);
});

test('upgrade cost, branch lock, tower targeting and save data agree', () => {
  for (const id of ['sniper', 'volley', 'fort', 'spikes']) {
    const storage = createMemoryStorage();
    const engine = new BlockAcademyEngine({ rng: () => 0, storage });
    const s = engine.state,
      tower = ['sniper', 'volley'].includes(id);
    engine.placeBlock(7, 3, tower ? 'turret' : 'wood_wall');
    assert.equal(engine.upgrade(7, 3, 'level'), false);
    for (const key in s.inventory) s.inventory[key] = 40;
    assert.ok(engine.upgrade(7, 3, 'level'));
    assert.equal(s.inventory.stone, 32);
    assert.ok(engine.upgrade(7, 3, id));
    assert.equal(engine.upgrade(7, 3, id), false);
    assert.ok(engine.loadSaved());
    const b = engine.state.grid[3][7].block;
    assert.equal(b.branch, id);
    assert.equal(b.hp, b.maxHp);
    engine.startNight();
    const [m1, m2] = engine.state.mobs;
    Object.assign(m2, { x: 8, y: 0 });
    if (tower) {
      const shots = engine.stepMobs().turretShots.filter((a) => a.fromX === 7 && a.fromY === 3);
      assert.equal(shots.length, id === 'sniper' ? 1 : 2);
      assert.equal(engine.range(b), id === 'sniper' ? 6 : 4);
    } else {
      Object.assign(m1, { x: 7, y: 2, hp: 30 });
      engine.stepMobs();
      assert.equal(engine.state.report.damage['荆棘反击'] || 0, id === 'spikes' ? 4 : 0);
    }
  }
});

test('older night saves continue with a fresh report and retain their inventory', () => {
  const storage = createMemoryStorage();
  const engine = new BlockAcademyEngine({ storage, rng: () => 0 });
  engine.startNight();
  const s = engine.state;
  for (const k of ['plan', 'perks', 'offers', 'report', 'cast', 'totalDamage', 'totalLoss']) delete s[k];
  engine.save();
  assert.ok(engine.loadSaved());
  engine.stepMobs();
  assert.equal(engine.state.tick, 1);
  assert.equal(engine.state.partialStats, true);
  assert.deepEqual(engine.state.inventory, s.inventory);
});

test('wild map respects fog, capture retry, free recall and exhausted saves', () => {
  const storage = createMemoryStorage(),
    engine = new BlockAcademyEngine({ storage, rng: () => 0.99 });
  const e = engine.expedition;
  assert.ok(e.open());
  assert.equal(e.move(0), false);
  assert.equal(e.warp(1833), false);
  assert.ok(e.move(1951));
  assert.ok(e.act('pet'));
  assert.equal(e.a.owned.length, 0);
  assert.equal(e.a.energy, 24);
  assert.ok(engine.loadSaved());
  assert.ok(e.act('pet'));
  assert.equal(e.a.owned.length, 1);
  assert.equal(e.act('pet'), false);
  assert.equal(e.a.energy, 23);
  assert.ok(e.equip(1, e.a.owned[0]));
  assert.equal(engine.state.players[0].pet, undefined);
  assert.equal(engine.state.players[1].pet, e.a.owned[0]);
  for (let i = 0; i < 23; i++) assert.ok(e.move(e.a.pos + 1));
  assert.equal(e.move(e.a.pos - 1), false);
  engine.startNight();
  assert.equal(engine.state.phase, 'day');
  assert.ok(e.leave());
  assert.ok(engine.loadSaved());
  assert.equal(e.a.open, false);
  assert.equal(e.a.energy, 0);
  engine.startNight();
  assert.equal(e.open(), false);
  assert.equal(e.equip(1, e.a.owned[0]), false);
  engine.restart();
  assert.equal(e.a, undefined);
  assert.equal(engine.state.players[1].pet, undefined);
});

test('100 generated mine layouts connect every chamber and place one treasure', () => {
  let seed = 8712;
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const variants = new Set();
  for (let i = 0; i < 100; i++) {
    const e = new BlockAcademyEngine({ rng }).expedition;
    e.open();
    e.move(1833);
    e.act('enter');
    const cells = e.cave.cells;
    const reachable = new Set([61]);
    for (const n of reachable)
      for (const next of [n - 1, n + 1, n - 60, n + 60]) if (cells[next]) reachable.add(next);
    assert.equal(reachable.size, 39);
    assert.equal(Object.keys(cells).length, 39);
    assert.equal(Object.values(cells).filter((k) => k === 'chest').length, 1);
    variants.add(Object.keys(cells).join());
  }
  assert.ok(variants.size > 1);
});

test('mining costs, rock barriers, duplicate loot and equipment limits', () => {
  const engine = new BlockAcademyEngine({ rng: () => 0 }),
    e = engine.expedition;
  e.open();
  e.move(1833);
  e.act('enter');
  for (const n of [62, 63]) assert.ok(e.move(n));
  assert.ok(e.act('chest'));
  assert.equal(e.act('chest'), false);
  assert.equal(e.a.bag.blade, 1);
  e.equip(1, 'blade');
  assert.equal(engine.state.players[0].gear['武器'], undefined);
  assert.equal(engine.state.players[1].gear['武器'], 'blade');
  for (const n of [64, 65, 66, 67, 68, 69]) assert.ok(e.move(n));
  assert.equal(e.move(129), false);
  assert.ok(e.act('guard'));
  assert.equal(e.a.bag.blade, 2);
  assert.equal(e.a.energy, 22);
  for (const n of [129, 189]) assert.ok(e.move(n));
  assert.ok(e.act('guard'));
  assert.equal(e.a.bag.blade, 2);
  assert.equal(engine.state.inventory.book, 1);
  for (const n of [188, 187]) assert.ok(e.move(n));
  assert.equal(e.move(186), false);
  assert.ok(e.act('rock'));
  assert.equal(e.a.energy, 19);
  assert.ok(e.move(186));
});

test('equipped weapons and companions affect the night and dawn', () => {
  const engine = new BlockAcademyEngine({ rng: () => 0 }),
    e = engine.expedition,
    s = engine.state;
  e.open();
  e.a.bag = { blade: 1, boots: 1, mail: 1 };
  e.a.owned = ['turtle', 'wolf'];
  for (const key of Object.keys(e.a.bag)) e.equip(0, key);
  e.equip(0, 'wolf');
  e.equip(1, 'turtle');
  e.leave();
  s.coreHp = 4;
  engine.startNight();
  assert.equal(s.coreHp, 7);
  s.mobs = [{ ...s.mobs[0], x: 6, y: 4, hp: 6 }];
  engine.stepMobs();
  assert.equal(s.report.damage['松针狼'], 1);
  assert.equal(s.report.damage['小队长'], 5);
  assert.equal(s.day, 2);
  assert.equal(e.a.energy, 32);
});

test('V3.0 saves populate the collection and retain only discoveries on restart', () => {
  const storage = createMemoryStorage();
  const engine = new BlockAcademyEngine({ storage, rng: () => 0 });
  const e = engine.expedition;
  e.open();
  e.move(1951);
  e.act('pet');
  e.move(1887);
  e.act('chest');
  delete engine.state.collection;
  delete e.a.bond;
  engine.save();
  assert.ok(engine.loadSaved());
  assert.deepEqual(e.collection, { pets: ['wolf'], forms: [], gear: ['blade'] });
  assert.equal(e.bond('wolf'), 0);
  assert.equal(e.a.energy, 19);
  engine.restart();
  assert.ok(engine.loadSaved());
  assert.deepEqual(e.collection, { pets: ['wolf'], forms: [], gear: ['blade'] });
  assert.equal(e.a, undefined);
  assert.equal(e.forge('saber', 1), false);
  assert.equal(e.evolve('wolf'), false);
});

test('only deployed pets grow, and all six forms keep their identity after evolution', () => {
  const engine = new BlockAcademyEngine({ storage: createMemoryStorage() });
  const e = engine.expedition;
  e.open();
  e.a.owned = ['wolf', 'fox', 'dragon', 'owl', 'rabbit', 'turtle'];
  engine.state.inventory.diamond = 12;
  for (const k of e.a.owned) {
    assert.equal(e.bond(k), 0);
    assert.ok(e.equip(0, k));
    e.grow();
    e.dawn();
    assert.equal(e.evolve(k), false);
    e.grow();
    assert.ok(e.evolve(k));
    assert.equal(e.evolve(k), false);
    assert.equal(engine.state.players[0].pet, k);
    if (k === 'owl') assert.ok(e.a.seen[1838]);
    assert.ok(engine.loadSaved());
    assert.ok(e.evolved(k));
  }
  assert.equal(engine.state.inventory.diamond, 0);
  assert.equal(e.collection.forms.length, 6);
  assert.equal(e.a.owned.length, 6);
  engine.state.coreHp = 2;
  e.leave();
  engine.startNight();
  assert.equal(engine.state.coreHp, 6);
});

test('all eight recipes consume exactly the listed ingredients and do not enter the loot pool', () => {
  const { recipes, gear } = require('../public/games/block-academy/adventure.js');
  assert.equal(Object.keys(recipes).length, 8);
  for (const [product, items] of Object.entries(recipes)) {
    const engine = new BlockAcademyEngine({ storage: createMemoryStorage(), rng: () => 0.9999 });
    const e = engine.expedition;
    e.open();
    for (const k of items) e.a.bag[k] = (e.a.bag[k] || 0) + 1;
    e.equip(0, items[0]);
    e.equip(1, items[1]);
    engine.state.inventory.redstone = 3;
    const initial = JSON.stringify(engine.state);
    assert.equal(e.forge(product, 0), false);
    assert.equal(JSON.stringify(engine.state), initial);
    engine.state.inventory.redstone = 4;
    assert.ok(e.forge(product, 1));
    assert.ok(engine.loadSaved());
    assert.deepEqual(e.a.bag, { [product]: 1 });
    assert.equal(engine.state.inventory.redstone, 0);
    assert.equal(engine.state.players[1].gear[gear[product][0]], product);
    assert.equal(Object.keys(engine.state.players[0].gear).length, 0);
    assert.equal(e.forge(product, 0), false);
    e.loot();
    assert.equal(e.a.bag.charm, 1);
    assert.equal(e.a.bag[product], 1);
  }
});

test('mixed recipes prefer idle copies and leave other gear in the bag', () => {
  const engine = new BlockAcademyEngine(),
    e = engine.expedition;
  e.open();
  e.a.bag = { helm: 2, charm: 1, crown: 1 };
  engine.state.inventory.redstone = 8;
  e.equip(0, 'helm');
  e.equip(1, 'charm');
  e.equip(1, 'crown');
  assert.deepEqual(e.forgePlan('visor', 1), [{ i: 1, slot: '饰品', item: 'charm' }]);
  assert.ok(e.forge('visor', 1));
  assert.equal(e.equipped('helm'), 1);
  assert.equal(e.equipped('crown'), 0);
  assert.deepEqual(e.a.bag, { helm: 1, crown: 1, visor: 1 });
  assert.ok(e.guaranteed);
  e.a.bag = { ...e.a.bag, visor: 2, charm: 1 };
  assert.equal(e.forge('visor', 0), false);
  assert.equal(engine.state.inventory.redstone, 4);
});

test('evolved attacks, forged gear and expedition bonuses affect actual turns', () => {
  const engine = new BlockAcademyEngine({ rng: () => 0.99 }),
    e = engine.expedition,
    s = engine.state;
  e.open();
  e.a.owned = ['wolf', 'dragon', 'rabbit', 'fox'];
  e.a.evolved = e.a.owned.slice();
  e.a.bag = { plate: 1, pendant: 1, saber: 1, wings: 1, crown: 1 };
  for (const k of Object.keys(e.a.bag)) e.equip(0, k);
  assert.equal(e.cost('rock'), 0);
  assert.equal(e.cost('guard'), 2);
  e.move(1951);
  e.a.energy = 0;
  assert.ok(e.act('pet'));
  assert.equal(e.a.energy, 0);
  e.equip(0, 'rabbit');
  e.a.sites[e.a.pos] = { kind: 'ore' };
  e.a.energy = 1;
  assert.ok(e.act('ore'));
  assert.equal(s.inventory.diamond, 5);
  e.equip(0, 'wolf');
  e.equip(1, 'dragon');
  e.leave();
  s.coreHp = 4;
  engine.startNight();
  assert.equal(s.coreHp, 7);
  s.mobs = [{ ...s.mobs[0], type: 'armor', x: 6, y: 4, hp: 14 }];
  engine.stepMobs();
  assert.equal(s.report.damage['霜刃狼王'], 2);
  assert.equal(s.report.damage['小队长'], 6);
  engine.stepMobs();
  assert.equal(s.day, 2);
  assert.equal(e.a.energy, 38);
  e.open();
  e.equip(0, 'fox');
  e.leave();
  engine.startNight();
  s.tick = 1;
  s.mobs = [{ ...s.mobs[0], x: 6, y: 4, hp: 30 }];
  engine.stepMobs();
  assert.equal(s.report.damage['焰冠灵狐'], 3);
  assert.equal(s.report.damage['苍穹龙'], 5);
});

test('village upgrades reopen paused plots, preserving crops through lost buildings', () => {
  const game = new BlockAcademyEngine({ rng: () => 0 }),
    h = game.village;
  assert.equal(h.field(1, 'wheat'), false);
  assert.ok(game.placeBlock(4, 4, 'farm').ok);
  assert.equal(h.plots, 2);
  assert.ok(h.field(1, 'carrot'));
  game.gain({ wood: 5, stone: 8 });
  assert.ok(game.upgrade(4, 4, 'level'));
  assert.ok(h.field(2, 'pumpkin'));
  h.dawn();
  assert.equal(h.v.fields[1].left, 1);
  assert.equal(h.v.fields[2].left, 2);
  game.selectTool('remove');
  assert.ok(game.interactAt(4, 4).ok);
  h.dawn();
  assert.equal(h.v.fields[1].left, 1);
  assert.equal(h.v.fields[2].left, 2);
  assert.equal(h.clear(2), false);
  game.gain({ wood: 4, stone: 2 });
  assert.ok(game.placeBlock(4, 4, 'farm').ok);
  h.dawn();
  assert.equal(h.v.stock.carrot, 4);
  assert.equal(h.v.fields[2].left, 2);
  assert.ok(h.clear(1));
  assert.equal(h.v.fields[1], null);
});

test('specialists gather, replant and cook in order and only use available food', () => {
  const game = new BlockAcademyEngine({ rng: () => 0 }),
    h = game.village;
  assert.equal(h.hire(), false);
  h.v.coins = 22;
  assert.ok(h.hire());
  assert.ok(h.hire());
  assert.equal(h.hire(), false);
  assert.equal(h.v.coins, 0);
  assert.ok(h.setPlan('mine', 'redstone'));
  assert.ok(h.field(0, 'wheat'));
  game.startNight();
  assert.equal(h.assign(1, 'idle'), false);
  assert.equal(h.trade('sell', 'wheat'), false);
  game.state.mobs = [];
  game.settle();
  assert.equal(h.v.stock.bread, 2);
  assert.equal(h.v.stock.wheat, 1);
  assert.equal(h.v.fields[0].left, 1);
  assert.equal(game.state.inventory.redstone, 4);
  assert.ok(h.assign(2, 'gardener'));
  assert.deepEqual(h.v.roles, ['cook', 'miner', 'gardener']);
  assert.ok(h.setPlan('recipe', 'pie'));
  h.dawn();
  assert.equal(h.v.stock.pie, 0);
  assert.equal(h.v.stock.wheat, 3);
  assert.match(h.v.delivery.join(), /停工/);
  game.state.day = 6;
  game.gain({ stone: 4, book: 1 });
  assert.ok(game.placeBlock(4, 6, 'factory').ok);
  assert.equal(h.miningYield, 3);
});

test('market applies the daily premium once, daily purchase caps and meal effects', () => {
  const game = new BlockAcademyEngine({ storage: createMemoryStorage() }),
    h = game.village;
  h.v.stock.wheat = 8;
  assert.ok(h.trade('sell', 'wheat'));
  assert.equal(h.v.coins, 9);
  assert.ok(h.trade('sell', 'wheat'));
  assert.equal(h.v.coins, 11);
  assert.ok(h.trade('buy', 'diamond'));
  assert.ok(game.loadSaved());
  assert.equal(h.trade('buy', 'diamond'), false);
  assert.equal(h.trade('buy', 'book'), false);
  assert.equal(game.state.inventory.diamond, 1);
  assert.equal(h.v.coins, 3);
  assert.ok(h.cook('bread'));
  assert.equal(h.eat('bread'), false);
  assert.equal(h.v.stock.bread, 1);
  h.v.stock.carrot = 2;
  h.v.stock.pumpkin = 2;
  assert.ok(h.cook('soup'));
  assert.ok(h.cook('pie'));
  assert.equal(h.eat('soup'), false);
  game.state.coreHp = 9;
  assert.ok(h.eat('soup'));
  assert.equal(game.state.coreHp, 10);
  assert.ok(h.eat('pie'));
  assert.equal(game.state.dayActionsLeft, 8);
  game.expedition.open();
  assert.equal(h.eat('bread'), false);
  game.expedition.leave();
  assert.ok(h.eat('bread'));
  assert.equal(game.state.adventure.energy, 34);
  assert.ok(h.cook('bread'));
  assert.equal(h.eat('bread'), false);
  h.dawn();
  assert.ok(h.eat('bread'));
  assert.equal(h.v.orders.diamond, undefined);
});

test('V3.5 saves gain a starter village without changing their existing progress', () => {
  const game = new BlockAcademyEngine({ storage: createMemoryStorage(), rng: () => 0 });
  game.expedition.open();
  game.expedition.move(1951);
  game.expedition.act('pet');
  game.expedition.leave();
  game.startNight();
  delete game.state.village;
  game.save();
  const original = JSON.parse(JSON.stringify(game.state));
  assert.ok(game.loadSaved());
  const { village, ...rest } = game.state;
  assert.deepEqual(rest, original);
  assert.equal(village.coins, 4);
  assert.equal(game.village.field(0, 'wheat'), false);
  game.restart();
  assert.deepEqual(game.state.collection.pets, ['wolf']);
  assert.equal(game.village.plots, 1);
});
