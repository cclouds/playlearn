const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const Backup = require('../public/shared/backup.js');
const Sync = require('../public/shared/sync-client.js');
const Dungeon = require('../public/games/dungeon-3d/game.js');
const Space = require('../public/games/space-explorer/game.js');
const Ocean = require('../public/games/ocean-world/game.js');
const World3D = require('../public/games/open-world-3d/game.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('V7.0: 3D Open Learning World integrates ALL 37 new & old games, drives landmark growth from real play, settles cross-game return quests idempotently, preserves old entries & survives backup/sync', () => {
  const storage = createMemoryStorage();
  const world = new World3D.OpenWorld3DEngine(storage);

  // Verify all 37 PlayLearn games (28 legacy + 9 new) are integrated as 3D World portals!
  const snap0 = world.evaluateWorld();
  assert.equal(snap0.landmarks.length, 9);
  const allPortalIds = new Set(snap0.landmarks.flatMap(l => l.portals.map(p => p.id)));
  for (const gid of Profile.CATALOG_GAMES.map(g => g.id)) {
    assert.ok(allPortalIds.has(gid), `3D Open World missing portal for ${gid}`);
  }

  // Day/night + dynamic weather + 3D physics jump & movement
  const t1 = world.cycleTimePhase();
  assert.ok(t1 && t1.id);
  const w1 = world.cycleWeather();
  assert.equal(w1.id, 'rain');
  assert.equal(world.jump(), true);
  world.stepPhysics(0.05, 1, 0, 0.2);
  assert.ok(world.player.y > World3D.terrainHeight(world.player.x, world.player.z));

  // Teleport & NPC dialogue
  world.teleportToLandmark('dungeon-citadel');
  const npcRes = world.talkToNearestNpc();
  assert.equal(npcRes.ok, true);
  assert.equal(npcRes.npc.id, 'npc-leo');

  // Cross-game quest round-trip: start quest -> real gameplay in Dungeon 3D -> return & settle!
  const startQ = world.startCrossGameQuest('q-dungeon');
  assert.equal(startQ.ok, true);
  assert.ok(startQ.launchHref.includes('from=world3d'));

  // Returning without real progress must NOT settle reward
  const earlyReturn = world.settleReturnedExpedition('q-dungeon');
  assert.equal(earlyReturn.completed, false);

  // Perform real gameplay in Dungeon 3D + Space Explorer + Ocean World
  const dng = new Dungeon.Dungeon3DEngine(storage);
  const mq = dng.drawQuiz('math');
  dng.answerQuiz(mq.question.answer);

  const sp = new Space.SpaceExplorerEngine(storage);
  sp.startLaunch('星辰七号');

  const oc = new Ocean.OceanWorldEngine(storage);
  oc.sonarScan();

  // Now return & settle: verified real play awards coins/XP idempotently!
  const coinsBefore = Profile.loadProfile(storage).islandHome.coins;
  const settled1 = world.settleReturnedExpedition('q-dungeon');
  assert.equal(settled1.settled, true);
  assert.equal(settled1.completed, true);
  assert.equal(settled1.duplicate, false);
  const coinsAfter = Profile.loadProfile(storage).islandHome.coins;
  assert.equal(coinsAfter, coinsBefore + 30);

  // Duplicate settlement attempt is idempotent
  const settled2 = world.settleReturnedExpedition('q-dungeon');
  assert.equal(settled2.duplicate, true);
  assert.equal(Profile.loadProfile(storage).islandHome.coins, coinsAfter);

  // Landmark growth reflects real gameplay
  const snap1 = world.evaluateWorld();
  assert.ok(snap1.totalProsperity > snap0.totalProsperity);
  assert.ok(snap1.landmarks.find(l => l.id === 'dungeon-citadel').realPoints > 0);
  assert.ok(snap1.landmarks.find(l => l.id === 'space-observatory').realPoints > 0);
  assert.ok(snap1.landmarks.find(l => l.id === 'ocean-bay').realPoints > 0);

  // Profile isolation + Backup + Sync merge
  Profile.createProfile(storage, { name: '小妹', avatar: '🐼' });
  const worldP2 = new World3D.OpenWorld3DEngine(storage);
  assert.equal(Object.keys(worldP2.saveData.completedQuests).length, 0);

  Profile.switchProfile(storage, 'default');
  const bkp = Backup.exportBackup(storage);
  assert.ok(bkp.data.openWorld3d.completedQuests['q-dungeon']);

  const clean = createMemoryStorage();
  Backup.importBackup(clean, bkp, { mode: 'replace' });
  const restored = new World3D.OpenWorld3DEngine(clean);
  assert.ok(restored.saveData.completedQuests['q-dungeon']);

  const merged = Sync.mergeBackupSnapshots(bkp, null);
  assert.ok(merged.data.openWorld3d.completedQuests['q-dungeon']);
});

test('V7.0 Backward Compatibility: importing a legacy V6.0 backup without V6.1-V7.0 fields succeeds cleanly', () => {
  const storage = createMemoryStorage();
  const legacyV6 = {
    app: 'PlayLearn',
    schemaVersion: 1,
    exportedAt: '2026-12-27T00:00:00.000Z',
    data: {
      blockAcademy: { chapter: 3, night: 2 },
      voxelSandbox: { totalPlaced: 12, works: [{ id: 'w1', name: '旧塔', blocks: [] }] },
      dreamCity: { cityName: '旧梦想城', decorations: ['fountain'] },
      customQuestions: [],
      profile: {
        version: 1,
        dailyGoal: 20,
        stats: {
          chinese: { total: 2, correct: 2, firstTryTotal: 2, firstTryCorrect: 2, effectiveTotal: 2, effectiveCorrect: 2 },
          math: { total: 4, correct: 3, firstTryTotal: 4, firstTryCorrect: 3, effectiveTotal: 4, effectiveCorrect: 3 },
          english: { total: 0, correct: 0, firstTryTotal: 0, firstTryCorrect: 0, effectiveTotal: 0, effectiveCorrect: 0 },
          science: { total: 0, correct: 0, firstTryTotal: 0, firstTryCorrect: 0, effectiveTotal: 0, effectiveCorrect: 0 }
        }
      }
    }
  };
  const imported = Backup.importBackup(storage, legacyV6, { mode: 'replace' });
  assert.equal(imported.restoredDreamCity, true);
  assert.equal(imported.restoredVoxelSandbox, true);
  const prof = Profile.loadProfile(storage);
  assert.ok(prof.aiPet && prof.aiPet.name);
  assert.ok(prof.openWorld3d && Array.isArray(prof.openWorld3d.discoveredLandmarks));
});
