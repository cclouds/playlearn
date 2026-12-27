const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const Backup = require('../public/shared/backup.js');
const Sync = require('../public/shared/sync-client.js');
const Dungeon = require('../public/games/dungeon-3d/game.js');
const Space = require('../public/games/space-explorer/game.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('V6.1: 3D Dungeon generates solvable floors, supports 3 classes, secret room, 4-rarity gear, math attack, english heal, 5F Boss, and sprite companion assist', () => {
  const storage = createMemoryStorage();
  // Activate a Sprite Codex companion to verify real cross-game assist
  const prof = Profile.loadProfile(storage);
  prof.spriteCodex.owned['sp-ch-01'] = { id: 'sp-ch-01', level: 5, exp: 50, stage: 2, skillLevel: 3, bond: 40, capturedAt: Date.now() };
  prof.spriteCodex.activePartnerId = 'sp-ch-01';
  Profile.saveProfile(storage, prof);

  // Verify 20 random floors are all BFS solvable
  for (let f = 1; f <= 20; f++) {
    const fl = Dungeon.generateFloor(f, () => ((f * 37) % 100) / 100);
    assert.equal(fl.solvable, true, `floor ${f} must be solvable`);
    if (f % 5 === 0) {
      assert.equal(fl.isBossFloor, true);
      assert.ok(fl.monsters.some(m => m.isBoss), `floor ${f} must spawn a Boss`);
    }
  }

  const eng = new Dungeon.Dungeon3DEngine(storage, { rng: () => 0.35 });
  assert.ok(eng.getActiveSpriteCompanion(), 'existing sprite companion should follow and assist');

  // Switch among 3 classes
  assert.equal(eng.selectClass('mage').ok, true);
  assert.equal(eng.selectClass('archer').ok, true);
  assert.equal(eng.selectClass('warrior').ok, true);

  // Math quiz attack deals 3.2x damage and records to profile (must draw math subject!)
  const mq = eng.drawQuiz('math');
  assert.equal(mq.question.subject, 'math', 'math attack must draw a math question');
  const mRes = eng.answerQuiz(mq.question.answer);
  assert.equal(mRes.isCorrect, true);
  assert.ok(mRes.damage > eng.hero.atk * 2);

  // English quiz heal restores HP & records to profile (must draw english subject!)
  eng.hero.hp = 40;
  const eq = eng.drawQuiz('english');
  assert.equal(eq.question.subject, 'english', 'english heal must draw an english question');
  const eRes = eng.answerQuiz(eq.question.answer);
  assert.equal(eRes.isCorrect, true);
  assert.ok(eng.hero.hp > 40);

  // Discover secret room & open secret chest
  eng.hero.x = eng.floorState.crackedWall.x - 0.5;
  eng.hero.y = eng.floorState.crackedWall.y + 0.5;
  const secRes = eng.interactNearby();
  assert.equal(secRes.ok, true);
  assert.equal(secRes.type, 'secret-room');
  assert.equal(eng.floorState.secretUnlocked, true);

  const secretChest = eng.floorState.chests.find(c => c.isSecret);
  eng.hero.x = secretChest.x + 0.5;
  eng.hero.y = secretChest.y + 0.5;
  const chestRes = eng.interactNearby();
  assert.equal(chestRes.ok, true);
  assert.equal(chestRes.type, 'chest');
  assert.ok(['common', 'rare', 'epic', 'legendary'].includes(chestRes.loot.rarity));

  // Equip dropped item
  assert.equal(eng.equipItem(chestRes.loot.id).ok, true);

  // Floor 5 Boss fight
  eng.startNewRun('warrior', 5);
  assert.equal(eng.floorState.isBossFloor, true);
  assert.equal(eng.canDescend(), false, 'cannot descend until Boss is defeated');
  const boss = eng.floorState.monsters[0];
  eng.damageMonster(boss, 9999, 'test');
  assert.equal(eng.canDescend(), true);
  assert.equal(eng.saveData.bossesDefeated, 1);

  // Backup & profile isolation
  const bkp = Backup.exportBackup(storage);
  assert.equal(bkp.data.dungeon3d.bossesDefeated, 1);
  Profile.createProfile(storage, { name: '小妹', avatar: '🎀' });
  const engP2 = new Dungeon.Dungeon3DEngine(storage);
  assert.equal(engP2.saveData.bossesDefeated, 0);
});

test('V6.2: Space Explorer simulates rocket physics, lunar landing inertia, Mars base energy, Jupiter moons, and distance scale', () => {
  const storage = createMemoryStorage();
  const space = new Space.SpaceExplorerEngine(storage, { rng: () => 0.4 });

  // Rocket physics: heavy tank + weak engine fails liftoff (TWR < 1.05)
  space.setRocketPart('capsule', 'lander');
  space.setRocketPart('tank', 'super');
  space.setRocketPart('engine', 'spark');
  space.setRocketPart('booster', 'none');
  const weakSpecs = space.getRocketSpecs();
  assert.equal(weakSpecs.canLiftOff, false);
  assert.equal(space.startLaunch('超重试飞').ok, false);

  // Strong configuration achieves orbit (>= 200km)
  space.setRocketPart('capsule', 'probe');
  space.setRocketPart('tank', 'heavy');
  space.setRocketPart('engine', 'titan');
  space.setRocketPart('booster', 'quad');
  const strongSpecs = space.getRocketSpecs();
  assert.equal(strongSpecs.canLiftOff, true);
  assert.ok(strongSpecs.deltaV > 4000);
  assert.equal(space.startLaunch('星海探索号').ok, true);
  for (let i = 0; i < 200 && space.launchState.phase === 'flying'; i++) {
    space.stepLaunch(0.1);
  }
  assert.equal(space.launchState.phase, 'orbit');
  assert.ok(space.saveData.badges.includes('orbit-achieved'));

  // Lunar deceleration soft landing
  space.startLunar();
  space.lunarState.x = space.lunarState.padX;
  space.lunarState.vx = 0;
  space.lunarState.y = space.lunarState.groundY - 4;
  space.lunarState.vy = 10; // gentle descent ~1.8 m/s <= 4.0 m/s
  for (let i = 0; i < 15 && space.lunarState.phase === 'descending'; i++) {
    space.stepLunar(0.05, { thrust: false });
  }
  assert.equal(space.lunarState.phase, 'landed');
  assert.equal(space.saveData.lunarLandings, 1);

  // Mars base energy & resource cycle with dust storm
  assert.equal(space.upgradeMarsModule('solar').ok, true);
  for (let s = 0; s < 5; s++) space.advanceMarsSol();
  assert.ok(space.marsState.sol >= 6);
  assert.ok(space.saveData.badges.includes('mars-pioneer'));

  // Jupiter moons + solar system quizzes + scale calculator
  for (const moon of Space.JUPITER_MOONS) {
    const r = space.answerMoonQuiz(moon.id, moon.quiz.answer);
    assert.equal(r.isCorrect, true);
  }
  assert.equal(space.saveData.exploredMoons.length, 4);
  assert.ok(space.saveData.badges.includes('jupiter-explorer'));

  const scaleLight = Space.computeDistanceScale('light');
  const sunRow = scaleLight.find(x => x.id === 'sun');
  assert.ok(sunRow && Math.abs(sunRow.au - 1) < 0.01);
  assert.ok(sunRow.timeLabel.includes('分钟'));

  // Backup + sync merge
  const bkp = Backup.exportBackup(storage);
  assert.equal(bkp.data.spaceExplorer.lunarLandings, 1);
  const merged = Sync.mergeBackupSnapshots(bkp, null);
  assert.equal(merged.data.spaceExplorer.exploredMoons.length, 4);
});
