const test = require('node:test');
const assert = require('node:assert/strict');
const { MathTDEngine } = require('../public/games/math-td/game.js');
const { KnowledgeRacingEngine } = require('../public/games/knowledge-racing/game.js');
const { LittleShopEngine, PRODUCTS } = require('../public/games/little-shop/game.js');
const { SpriteDexEngine } = require('../public/games/sprite-dex/game.js');

function store() {
  const data = new Map();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  };
}

test('守卫战每波一次破盾，奖励不能重复领取', () => {
  const game = new MathTDEngine({ storage: store() });
  game.startNextWave();
  for (let i = 0; i < 12 && !game.state.enemies.length; i++) game.tick(0.1);
  const enemy = game.state.enemies[0];
  enemy.shield = 30;
  assert.equal(game.castRune(2), false);
  assert.equal(game.castRune(5), true);
  assert.equal(enemy.hp, 27);
  assert.equal(enemy.shield, 0);
  assert.equal(game.castRune(3), false);
  for (let i = 0; i < 600 && game.state.status === 'playing'; i++) game.tick(0.2);
  assert.equal(new Set(game.state.offers).size, 3);
  const perk = game.state.offers[0];
  assert.equal(game.choosePerk(perk), true);
  assert.equal(game.choosePerk(perk), false);
  game.startNextWave();
  assert.ok(game.state.heroReady);
});

test('四站杯赛独立计分，进入正确车道可获得护盾', () => {
  const game = new KnowledgeRacingEngine(store(), { rng: () => 0.2 });
  game.startCup();
  const pilot = game.race.racers[0];
  pilot.pos = game.race.gates[0].pos - 1;
  pilot.lane = -0.5;
  pilot.speed = 100;
  game.step(0.05);
  assert.equal(pilot.gates, 1);
  assert.ok(pilot.shield);
  const tracks = new Set();
  for (let i = 0; i < 4; i++) {
    if (i) game.nextRound();
    tracks.add(game.race.track.id);
    for (let j = 0; j < 1600 && !game.race.finished; j++) game.step(0.1);
    assert.ok(game.race.finished);
    assert.equal(game.finishRace(), null);
  }
  assert.equal(tracks.size, 4);
  assert.ok(game.cup.done);
  assert.equal(
    Object.values(game.cup.points).reduce((a, b) => a + b, 0),
    44
  );
  game.startRace('ai', 'forest');
  assert.equal(game.cup, null);
});

test('超出预算的顾客离店，店员补货和分店租金跨重开保留', () => {
  const storage = store();
  const game = new LittleShopEngine(storage);
  for (const p of PRODUCTS) game.setPrice(p.id, p.cost * 3);
  assert.equal(game.generateCustomer().ok, false);
  assert.equal(game.currentCustomer, null);
  assert.ok(game.invest('staff'));
  assert.equal(game.invest('staff'), false);
  assert.ok(!game.invest('branch'));
  const before = game.saveData.inventory.milk;
  game.settleDayProfit(-8);
  const next = new LittleShopEngine(storage);
  assert.equal(next.saveData.inventory.milk, before + 2);
  next.saveData.cash = 100;
  assert.ok(next.invest('branch'));
  assert.equal(new LittleShopEngine(storage).getTodayLedger().rent, 10);
});

test('远征阻止跨行移动，格挡重击后释放爆发', () => {
  const game = new SpriteDexEngine({ storage: store() });
  const trail = game.startTrail();
  for (const i of [7, 2, 1, 0]) assert.ok(game.walk(i));
  assert.equal(game.walk(1), false);
  const id = game.getState().ownedList[0]?.id || 'sp-ch-01';
  assert.equal(game.trailAction(id, 'burst'), false);
  game.trailAction(id, 'hit');
  game.trailAction(id, 'guard');
  assert.equal(trail.hp, 85);
  game.trailAction(id, 'burst');
  assert.equal(trail.focus, 0);
  for (let i = 0; i < 8 && trail.foe; i++) game.trailAction(id, 'hit');
  assert.deepEqual(trail.cleared, [0]);
  assert.ok(game.walk(5));
  assert.equal(game.walk(4), false);
});
