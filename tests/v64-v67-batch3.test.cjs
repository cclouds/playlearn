const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const Backup = require('../public/shared/backup.js');
const Sync = require('../public/shared/sync-client.js');
const Civ = require('../public/games/civilization-history/game.js');
const Alchemy = require('../public/games/alchemy-lab/game.js');
const Sports = require('../public/games/sports-meet/game.js');
const Ocean = require('../public/games/ocean-world/game.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('V6.4: Civilization History progresses from Primitive Tribe to Tech City with resources, buildings, tech quizzes, wonders & backup', () => {
  const storage = createMemoryStorage();
  const civ = new Civ.CivHistoryEngine(storage);
  assert.equal(civ.saveData.eraIndex, 0);
  assert.equal(civ.canAdvanceEra(), false);

  assert.equal(civ.buildFacility('farm').ok, true);
  for (let i = 0; i < 6; i++) civ.advanceTurn();
  assert.ok(civ.saveData.resources.knowledge >= 30);

  // Unlock era 0 tech & advance to Era 1
  const t0 = Civ.TECHS[0];
  const r0 = civ.answerTechQuiz(t0.id, t0.quiz.answer);
  assert.equal(r0.isCorrect, true);
  assert.ok(civ.saveData.artifacts.includes(t0.artifact));
  assert.equal(civ.advanceEra().ok, true);
  assert.equal(civ.saveData.eraIndex, 1);

  // Build wonder
  civ.saveData.resources.materials = 100;
  assert.equal(civ.buildEraWonder().ok, true);
  assert.equal(civ.saveData.builtWonders.length, 1);

  const bkp = Backup.exportBackup(storage);
  assert.equal(bkp.data.civilizationHistory.eraIndex, 1);
});

test('V6.5: Alchemy Lab combines elements, clearly separates real science from fantasy recipes, runs safe experiments & isolates profiles', () => {
  const storage = createMemoryStorage();
  const lab = new Alchemy.AlchemyLabEngine(storage);

  // Real chemistry recipe (H + O -> H2O)
  const rReal = lab.combine('H', 'O');
  assert.equal(rReal.matched, true);
  assert.equal(rReal.recipe.isRealScience, true);
  assert.equal(rReal.recipe.categoryLabel, '真实化学/科学');

  // Fantasy recipe clearly labeled as fantasy
  const rFan = lab.combine('cloud-dew', 'sun-crystal');
  assert.equal(rFan.matched, true);
  assert.equal(rFan.recipe.isRealScience, false);
  assert.equal(rFan.recipe.categoryLabel, '魔法幻想设定');

  // Safe virtual experiments
  for (const ex of Alchemy.SAFE_EXPERIMENTS) {
    const res = lab.completeExperimentQuiz(ex.id, ex.quiz.answer);
    assert.equal(res.isCorrect, true);
  }
  assert.equal(lab.saveData.experimentsCleared.length, 4);

  // Profile isolation
  Profile.createProfile(storage, { name: '小红', avatar: '🎀' });
  const labP2 = new Alchemy.AlchemyLabEngine(storage);
  assert.equal(labP2.saveData.discoveredRecipes.length, 0);
});

test('V6.6: Family Sports Meet runs real physics for Soccer, Basketball, Ping-Pong & independent 2P Knowledge Relay', () => {
  const storage = createMemoryStorage();
  const sp = new Sports.SportsMeetEngine(storage, { rng: () => 0.3 });

  // Soccer kick & goal
  sp.soccer.keeperX = 560;
  sp.kickSoccer(270);
  for (let i = 0; i < 40 && sp.soccer.phase === 'flight'; i++) sp.stepSoccer(0.03);
  assert.equal(sp.soccer.p1Score, 1);

  // Basketball arc shot hits hoop at optimal power ~62
  sp.shootBasketball('p1', 62);
  let scored = false;
  for (let i = 0; i < 120; i++) {
    if (sp.stepBasketball(0.02) === 'score') scored = true;
  }
  assert.equal(scored, true, 'optimal arc shot should score');
  assert.equal(sp.basketball.p1Score, 2);

  // Ping-pong paddle rally & win
  sp.pingpong.p1Score = 6;
  sp.pingpong.ball = { x: 825, y: 210, vx: 300, vy: 0, r: 10 };
  sp.stepPingPong(0.05);
  assert.equal(sp.pingpong.winner, 'p1');
  assert.ok(sp.saveData.medals.includes('pingpong'));

  // 2P Knowledge Relay independent questions
  const rel = sp.resetRelay('grade1-starter', 'grade5-advance');
  const q2Before = rel.p2.question.id;
  const r1 = sp.answerRelay('p1', rel.p1.question.answer);
  assert.equal(r1.isCorrect, true);
  assert.ok(rel.p1.dist >= 60);
  assert.equal(rel.p2.question.id, q2Before, 'P1 answering must NEVER interrupt P2 question');
});

test('V6.7: Ocean World dives across 4 depth zones with real pressure, discovers creatures, manages aquarium & completes eco missions', () => {
  const storage = createMemoryStorage();
  const oc = new Ocean.OceanWorldEngine(storage, { rng: () => 0.2 });

  const d1 = oc.changeDepth(0);
  assert.equal(d1.zone.id, 'sunlight');
  assert.equal(d1.pressureAtm, 7);

  const s1 = oc.sonarScan();
  assert.equal(s1.isNew, true);
  assert.equal(s1.creature.zone, 'sunlight');

  // Dive to Abyssal Trench (>4000m)
  const d4 = oc.changeDepth(4500);
  assert.equal(d4.zone.id, 'abyss');
  assert.ok(d4.pressureAtm > 400);
  const s4 = oc.sonarScan();
  assert.equal(s4.creature.zone, 'abyss');

  // Aquarium care & creature management
  assert.ok(oc.saveData.aquarium.includes(s1.creature.id));
  const care = oc.careAquarium('clean');
  assert.ok(care.waterQuality >= 85);

  // Conservation mission
  const ecoRes = oc.completeConservation('eco-plastic', 0);
  assert.equal(ecoRes.isCorrect, true);
  assert.ok(oc.saveData.conservationCleared.includes('eco-plastic'));

  const bkp = Backup.exportBackup(storage);
  const merged = Sync.mergeBackupSnapshots(bkp, null);
  assert.equal(merged.data.oceanWorld.discovered.length, 2);
});
