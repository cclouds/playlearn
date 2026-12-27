const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const Backup = require('../public/shared/backup.js');
const Sync = require('../public/shared/sync-client.js');
const { VoxelSandboxEngine, computeMetrics } = require('../public/games/voxel-sandbox/game.js');
const { KnowledgeRacingEngine } = require('../public/games/knowledge-racing/game.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('V5.9: Children Learning Desktop recommendations, lastPlayed, player-isolated favorites, and idempotent rewards', () => {
  const storage = createMemoryStorage();
  const recs = Profile.getRecommendedActivities(storage);
  assert.equal(recs.length, 3);
  assert.ok(recs.every(r => r.gameId && r.title && r.href));

  // Favorite isolation across profiles
  const fav1 = Profile.toggleFavorite(storage, 'voxel-sandbox');
  assert.equal(fav1.ok, true);
  assert.equal(fav1.favorited, true);
  assert.deepEqual(Profile.getFavorites(storage), ['voxel-sandbox']);

  Profile.recordLastPlayed(storage, { id: 'knowledge-racing', name: '知识赛车', href: 'games/knowledge-racing/' });
  assert.equal(Profile.getLastPlayed(storage).id, 'knowledge-racing');

  const p2 = Profile.createProfile(storage, { name: '妹妹', avatar: '🎀', gradePackId: 'grade2-bridge' });
  assert.equal(p2.ok, true);
  assert.deepEqual(Profile.getFavorites(storage), []);
  assert.equal(Profile.getLastPlayed(storage), null);

  // Idempotent universal rewards
  const r1 = Profile.grantRewardOnce(storage, 'test-once-v6', { coins: 25, xp: 40, stars: 1 });
  assert.equal(r1.ok, true);
  assert.equal(r1.duplicate, false);
  assert.equal(r1.addedCoins, 25);
  const r2 = Profile.grantRewardOnce(storage, 'test-once-v6', { coins: 25, xp: 40, stars: 1 });
  assert.equal(r2.duplicate, true);
  assert.equal(r2.addedCoins, 0);
});

test('V5.1: Voxel Sandbox places/removes/rotates blocks, earns materials via math quiz, verifies spatial tasks, isolates works & survives backup', () => {
  const storage = createMemoryStorage();
  const engine = new VoxelSandboxEngine(storage, { rng: () => 0.25 });

  // Place, rotate, remove
  const placed = engine.placeBlock(1, 0, 1, 'wood', 0);
  assert.equal(placed.ok, true);
  const rotated = engine.rotateBlock(1, 0, 1);
  assert.equal(rotated.ok, true);
  assert.equal(rotated.rot, 1);
  const removed = engine.removeBlock(1, 0, 1);
  assert.equal(removed.ok, true);

  // Math quiz earns materials + syncs to Profile
  const q = engine.drawMathQuiz();
  assert.ok(q && q.options.length >= 2);
  const ans = engine.answerMathQuiz(q.answer, 'grass');
  assert.equal(ans.ok, true);
  assert.equal(ans.correct, true);
  assert.equal(ans.granted.grass, 6);
  const prof = Profile.loadProfile(storage);
  assert.ok((prof.stats.math.correct || 0) >= 1);

  // Complete 12-tile grass area spatial task
  const w2 = engine.createWork('花园测试作品', false);
  assert.equal(w2.ok, true);
  for (let x = 0; x < 4; x++) {
    for (let z = 0; z < 3; z++) {
      assert.equal(engine.placeBlock(x, 0, z, 'grass', 0).ok, true);
    }
  }
  const metrics = computeMetrics(engine.getBlocks());
  assert.equal(metrics.groundGrassArea, 12);
  const evalRes = engine.evaluateTasks();
  const gardenTask = evalRes.tasks.find(t => t.id === 'area-garden');
  assert.equal(gardenTask.done, true);

  // Claim reward idempotently
  const claim1 = engine.claimTaskReward('area-garden');
  assert.equal(claim1.ok, true);
  assert.equal(claim1.duplicate, false);
  assert.equal(claim1.addedCoins, 20);
  const claim2 = engine.claimTaskReward('area-garden');
  assert.equal(claim2.duplicate, true);
  assert.equal(claim2.addedCoins, 0);

  // Backup and restore preserves multi-work creations
  const snap = Backup.exportBackup(storage);
  assert.ok(snap.data.voxelSandbox);
  assert.equal(snap.data.voxelSandbox.works.length, 2);
  const freshStorage = createMemoryStorage();
  Backup.importBackup(freshStorage, snap, { mode: 'replace' });
  const restored = new VoxelSandboxEngine(freshStorage);
  assert.equal(restored.state.works.length, 2);
  assert.equal(restored.getActiveWork().name, '花园测试作品');
});

test('V5.2: Knowledge Racing runs AI & 2P split-screen, drift boost, math streak sprint, English items, wrong-pool repair, track unlocks, and garage upgrades', () => {
  const storage = createMemoryStorage();
  // Seed a wrong question into wrongPool so pit repair pulls from wrongPool
  Profile.recordAnswer(storage, {
    game: 'meteor-quiz',
    question: { id: 'seed-wrong-1', subject: 'math', tag: '乘法', prompt: '6 × 7 = ?', options: ['36', '42', '48', '49'], answer: 1 },
    isCorrect: false,
    isFirstAttempt: true
  });

  const engine = new KnowledgeRacingEngine(storage, { rng: () => 0.1 });
  // Start 2P split screen race
  const splitRace = engine.startRace('split', 'forest');
  assert.equal(splitRace.racers.length, 2);
  assert.equal(splitRace.racers[1].isAI, false);

  // Drift charge & release mini-turbo
  const p1 = splitRace.racers[0];
  p1.steerInput = 1;
  p1.driftInput = true;
  for (let i = 0; i < 30; i++) engine.step(0.05);
  assert.ok(p1.driftCharge >= 35, 'drifting should charge drift gauge');
  p1.driftInput = false;
  engine.step(0.05);
  assert.ok(p1.boostTimer > 0, 'releasing drift charge should grant mini-turbo');

  // 3-streak mental math triggers super streak sprint
  for (let s = 0; s < 3; s++) {
    const mq = engine.currentMathQuiz;
    const res = engine.answerMathBoost(mq.answer, 'p1');
    assert.equal(res.correct, true);
    if (s === 2) assert.equal(res.streakSprint, true);
  }

  // English item battle
  const itemQuiz = engine.drawEnglishItemQuiz();
  const itemRes = engine.answerEnglishItem(itemQuiz.question.answer, 'p1');
  assert.equal(itemRes.ok, true);
  assert.equal(itemRes.correct, true);

  // Wrong-question pit repair
  p1.durability = 40;
  const repQuiz = engine.drawRepairQuiz();
  assert.equal(repQuiz.fromWrongPool, true);
  const repRes = engine.answerRepairQuiz(repQuiz.question.answer, 'p1');
  assert.equal(repRes.correct, true);
  assert.equal(repRes.durability, 90);

  // Finish race and verify desert track unlocks + garage upgrade spends coins
  splitRace.racers[0].pos = splitRace.track.length + 10;
  splitRace.racers[1].pos = splitRace.track.length + 10;
  engine.step(0.05);
  assert.equal(splitRace.finished, true);
  const tracks = engine.getTrackStatuses();
  assert.equal(tracks.find(t => t.id === 'desert').unlocked, true);

  const upRes = engine.buyUpgrade('engine');
  assert.equal(upRes.ok, true);
  assert.equal(upRes.level, 2);

  // Sync conflict merge retains racing save
  const snapA = Backup.exportBackup(storage);
  const merged = Sync.mergeBackupSnapshots(snapA, null);
  assert.equal(merged.data.knowledgeRacing.upgrades.engine, 2);
});
