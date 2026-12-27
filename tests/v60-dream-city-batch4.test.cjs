const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const Backup = require('../public/shared/backup.js');
const Sync = require('../public/shared/sync-client.js');
const Voxel = require('../public/games/voxel-sandbox/game.js');
const Coding = require('../public/games/coding-park/game.js');
const Geo = require('../public/games/china-geo/game.js');
const Shop = require('../public/games/little-shop/game.js');
const DreamCity = require('../public/games/dream-city/game.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('V6.0: Dream City integrates real cross-game progress (new + old games), drives district tier growth, builds decorations, claims milestones idempotently, isolates profiles & survives backup/sync', () => {
  const storage = createMemoryStorage();
  const city = new DreamCity.DreamCityEngine(storage);

  // Initial state: 8 districts covering all PlayLearn games
  const snap0 = city.evaluateCity();
  assert.equal(snap0.districts.length, 8);
  const allPortalIds = snap0.districts.flatMap(d => d.portals.map(p => p.id));
  for (const requiredId of [
    'voxel-sandbox', 'knowledge-racing', 'coding-park', 'china-geo',
    'mental-arena', 'ai-storybook', 'music-academy', 'little-shop',
    'block-academy', 'island-adventure', 'spirit-autochess', 'meteor-quiz', 'word-duel', 'open-world'
  ]) {
    assert.ok(allPortalIds.includes(requiredId), `Dream City missing portal for ${requiredId}`);
  }

  // Real gameplay across V5.1 Voxel, V5.3 Coding, V5.4 Geo, V5.8 Little Shop
  const voxel = new Voxel.VoxelSandboxEngine(storage);
  for (let i = 0; i < 6; i++) voxel.placeBlock(i, 0, 0, 'wood', 0);

  const coding = new Coding.CodingParkEngine(storage);
  coding.runStage('stage-1-seq', Coding.STAGES[0].starterHintProgram, []);

  const geo = new Geo.ChinaGeoEngine(storage);
  geo.placeProvincePuzzle('bj', 'bj');
  geo.locateCity('city-bj', 'bj');

  const shop = new Shop.LittleShopEngine(storage, { rng: () => 0.2 });
  const c = shop.generateCustomer().customer;
  shop.checkoutCustomer(c.expectedChange);

  // Re-evaluate Dream City: real learning/play results raise district points & tiers!
  const snap1 = city.evaluateCity();
  assert.ok(snap1.prosperity > snap0.prosperity, 'real play should raise city prosperity');
  assert.ok(snap1.districts.find(d => d.id === 'creator').tier >= 1);
  assert.ok(snap1.districts.find(d => d.id === 'tech').tier >= 1);
  assert.ok(snap1.districts.find(d => d.id === 'culture').tier >= 1);

  // Build decoration + rename city
  Profile.grantIslandCoins(storage, 100);
  const decoRes = city.buildDecoration('fountain');
  assert.equal(decoRes.ok, true);
  assert.equal(city.renameCity('乐乐科创城').ok, true);

  // Claim milestone idempotently
  const m1 = city.claimMilestone('city-first-tier');
  assert.equal(m1.ok, true);
  assert.equal(m1.duplicate, false);
  const m2 = city.claimMilestone('city-first-tier');
  assert.equal(m2.duplicate, true);

  // Profile isolation
  Profile.createProfile(storage, { name: '弟弟', avatar: '🦁', gradePackId: 'grade1-starter' });
  const cityP2 = new DreamCity.DreamCityEngine(storage);
  assert.equal(cityP2.evaluateCity().decorations.length, 0);
  assert.equal(cityP2.evaluateCity().cityName, '星光梦想城');

  // Switch back and verify backup/restore + sync merge
  Profile.switchProfile(storage, 'default');
  const backup = Backup.exportBackup(storage);
  assert.equal(backup.data.dreamCity.cityName, '乐乐科创城');
  assert.ok(backup.data.dreamCity.decorations.includes('fountain'));

  const clean = createMemoryStorage();
  Backup.importBackup(clean, backup, { mode: 'replace' });
  const restoredCity = new DreamCity.DreamCityEngine(clean);
  assert.equal(restoredCity.evaluateCity().cityName, '乐乐科创城');
  assert.ok(restoredCity.evaluateCity().decorations.includes('fountain'));

  const merged = Sync.mergeBackupSnapshots(backup, null);
  assert.equal(merged.data.dreamCity.cityName, '乐乐科创城');
});

test('V6.0 Backward Compatibility: importing a legacy V5.0 backup without V5.1-V6.0 fields succeeds cleanly', () => {
  const storage = createMemoryStorage();
  const legacyV5Backup = {
    app: 'PlayLearn',
    schemaVersion: 1,
    exportedAt: '2026-12-27T00:00:00.000Z',
    data: {
      blockAcademy: { chapter: 2, night: 4 },
      islandAdventure: null,
      spiritAutochess: null,
      meteorQuiz: { highScore: 180, totalCleared: 15 },
      wordDuel: null,
      customQuestions: [],
      profile: {
        version: 1,
        dailyGoal: 20,
        stats: {
          chinese: { total: 4, correct: 4, firstTryTotal: 4, firstTryCorrect: 4, effectiveTotal: 4, effectiveCorrect: 4 },
          math: { total: 6, correct: 5, firstTryTotal: 6, firstTryCorrect: 5, effectiveTotal: 6, effectiveCorrect: 5 },
          english: { total: 0, correct: 0, firstTryTotal: 0, firstTryCorrect: 0, effectiveTotal: 0, effectiveCorrect: 0 },
          science: { total: 0, correct: 0, firstTryTotal: 0, firstTryCorrect: 0, effectiveTotal: 0, effectiveCorrect: 0 }
        }
      }
    }
  };
  const imported = Backup.importBackup(storage, legacyV5Backup, { mode: 'replace' });
  assert.equal(imported.restoredBlock, true);
  assert.equal(imported.restoredMeteor, true);

  const prof = Profile.loadProfile(storage);
  assert.deepEqual(prof.favorites, []);
  assert.ok(prof.dreamCity && prof.dreamCity.cityName);
  const city = new DreamCity.DreamCityEngine(storage);
  const snap = city.evaluateCity();
  assert.ok(snap.districts.find(d => d.id === 'creator').learningPoints > 0, 'legacy Block Academy progress should feed Dream City Creator Quarter');
});
