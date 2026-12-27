const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Profile = require('../public/shared/profile.js');
const Backup = require('../public/shared/backup.js');
const Polish = require('../public/shared/polish-runtime.js');
const QuizUI = require('../public/shared/quiz-ui.js');
const { MeteorQuizEngine } = require('../public/games/meteor-quiz/game.js');
const MentalArena = require('../public/games/mental-arena/game.js');
const { WordDuelEngine } = require('../public/games/word-duel/game.js');
const { GameEngine: IslandEngine } = require('../public/games/island-adventure/game.js');

function createMemoryStorage(opts) {
  const maxBytes = opts && Number.isFinite(opts.maxBytes) ? opts.maxBytes : Infinity;
  const map = new Map();
  const totalBytes = () => {
    let n = 0;
    for (const [k, v] of map.entries()) n += k.length + v.length;
    return n;
  };
  return {
    get length() { return map.size; },
    key: i => Array.from(map.keys())[i] ?? null,
    keys: () => Array.from(map.keys()),
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem(k, v) {
      const str = String(v);
      const prev = map.has(k) ? map.get(k).length : -k.length;
      const nextTotal = totalBytes() - (map.has(k) ? prev : 0) + (map.has(k) ? 0 : k.length) + str.length;
      if (nextTotal > maxBytes) {
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        throw err;
      }
      map.set(k, str);
    },
    removeItem: k => map.delete(k)
  };
}

test('V6.9: SafeStorage NEVER resurrects intentionally deleted saves, cleans shadows on removeItem & profile deletion, and preserves Backup rollback', () => {
  const storage = createMemoryStorage();
  const origGetRef = storage.getItem;
  Polish.installStorageGuard(storage);

  // Must NOT wrap getItem to JSON.parse on every global read
  assert.equal(storage.getItem, origGetRef, 'getItem must not be wrapped for global JSON.parse on every read');

  // Exact repro scenario: setItem -> removeItem -> verifyAndRecoverAll must NOT resurrect deleted save!
  storage.setItem('playlearn-island-save-v1', '{"turn":4}');
  assert.ok(storage.getItem(Polish.SHADOW_PREFIX + 'playlearn-island-save-v1'), 'shadow backup written for valid save');
  storage.removeItem('playlearn-island-save-v1');
  assert.equal(storage.getItem('playlearn-island-save-v1'), null);
  assert.equal(storage.getItem(Polish.SHADOW_PREFIX + 'playlearn-island-save-v1'), null, 'removeItem must also remove shadow');

  const rec = Polish.verifyAndRecoverAll(storage);
  assert.deepEqual(rec, []);
  assert.equal(storage.getItem('playlearn-island-save-v1'), null, 'verifyAndRecoverAll must never resurrect deleted key');

  // Even if an orphan shadow exists without a primary key, verifyAndRecoverAll deletes orphan shadow and never resurrects primary
  storage.setItem(Polish.SHADOW_PREFIX + 'playlearn-block-save-v1', '{"chapter":2}');
  assert.deepEqual(Polish.verifyAndRecoverAll(storage), []);
  assert.equal(storage.getItem('playlearn-block-save-v1'), null);
  assert.equal(storage.getItem(Polish.SHADOW_PREFIX + 'playlearn-block-save-v1'), null);

  // Deleting a child profile leaves no resurrected saves
  const created = Profile.createProfile(storage, { name: '临时玩家', avatar: '🦊' });
  const pid = created.profile.id;
  const scopedKey = Profile.getScopedStorageKey(storage, 'playlearn-island-save-v1', pid);
  storage.setItem(scopedKey, '{"round":5}');
  Profile.deleteProfile(storage, pid);
  assert.deepEqual(Polish.verifyAndRecoverAll(storage), []);
  assert.equal(storage.getItem(scopedKey), null);

  // Backup import with clearMissing does not resurrect cleared keys
  storage.setItem('playlearn-meteor-save-v1', '{"highScore":99}');
  const emptyBackup = { app: 'PlayLearn', schemaVersion: 1, data: { customQuestions: [] } };
  Backup.importBackup(storage, emptyBackup, { mode: 'replace', clearMissing: true });
  assert.deepEqual(Polish.verifyAndRecoverAll(storage), []);
  assert.equal(storage.getItem('playlearn-meteor-save-v1'), null);
});

test('V6.9: SafeStorage recovers ONLY existing corrupted saves, restricts allowlist, strips sensitive fields, and evicts shadows under quota pressure', () => {
  // 1. Existing corrupted save recovers cleanly
  const corruptStorage = createMemoryStorage();
  const original = { bestFloor: 7, hero: 'warrior', gold: 120 };
  Polish.writeShadowBackup(corruptStorage, 'playlearn-voxel-sandbox-v1', JSON.stringify(original));
  corruptStorage.setItem('playlearn-voxel-sandbox-v1', '{"bestFloor":7, CORRUPTED');
  const recovered = Polish.verifyAndRecoverAll(corruptStorage);
  assert.deepEqual(recovered, ['playlearn-voxel-sandbox-v1']);
  assert.deepEqual(JSON.parse(corruptStorage.getItem('playlearn-voxel-sandbox-v1')), original);

  // 2. Allowlist & sensitive field stripping
  assert.equal(Polish.isGuardedKey('playlearn-ai-config-v1'), false);
  assert.equal(Polish.isGuardedKey('playlearn-ai-pet-chat-v1'), false);
  assert.equal(Polish.isGuardedKey('playlearn-sync-config-v1'), false);
  assert.equal(Polish.isGuardedKey('playlearn-unknown-temp'), false);
  assert.equal(Polish.isGuardedKey('playlearn-island-save-v1'), true);
  assert.equal(Polish.isGuardedKey('playlearn-island-save-v1::p-123'), true);

  const sensStorage = createMemoryStorage();
  Polish.installStorageGuard(sensStorage);
  sensStorage.setItem('playlearn-ai-config-v1', '{"apiKey":"sk-secret"}');
  assert.equal(sensStorage.getItem(Polish.SHADOW_PREFIX + 'playlearn-ai-config-v1'), null);
  sensStorage.setItem('playlearn-ai-pet-v1', JSON.stringify({ name: '星芽', apiKey: 'sk-leak', petChatHistory: ['hi'], audioBlob: 'data:audio/wav;base64,AAA' }));
  const shadowPet = sensStorage.getItem(Polish.SHADOW_PREFIX + 'playlearn-ai-pet-v1');
  assert.ok(shadowPet && !shadowPet.includes('sk-leak') && !shadowPet.includes('petChatHistory') && !shadowPet.includes('audioBlob'));

  // 3. Quota pressure: shadows must be evicted so normal primary writes NEVER fail because of shadows!
  const tightStorage = createMemoryStorage({ maxBytes: 420 });
  Polish.installStorageGuard(tightStorage);
  const saveA = JSON.stringify({ payload: 'A'.repeat(110) });
  tightStorage.setItem('playlearn-block-save-v1', saveA);
  assert.ok(tightStorage.getItem(Polish.SHADOW_PREFIX + 'playlearn-block-save-v1'), 'shadow initially stored when room exists');
  // Now write a second primary save that fits ONLY if shadow is evicted
  const saveB = JSON.stringify({ payload: 'B'.repeat(180) });
  assert.doesNotThrow(() => tightStorage.setItem('playlearn-island-save-v1', saveB), 'primary write must succeed by evicting shadows');
  assert.equal(tightStorage.getItem('playlearn-island-save-v1'), saveB);
  assert.equal(tightStorage.getItem('playlearn-block-save-v1'), saveA);
});

test('V6.9: Real responseMs timing & adaptive difficulty work across Meteor Quiz, Mental Arena, Word Duel, and shared QuizUI while excluding pause/retry/parent', () => {
  // 1. Shared QuizUI timer excludes pause time and returns null on retry
  let fakeNow = 10000;
  const qt = QuizUI.createQuestionTimer({ now: () => fakeNow, trackVisibility: false });
  fakeNow += 1500;
  qt.pause();
  fakeNow += 30000; // 30s paused/backgrounded must NOT be counted!
  qt.resume();
  fakeNow += 800;
  const firstMs = qt.consumeFirstAttemptMs();
  assert.equal(firstMs, 2300);
  assert.equal(qt.consumeFirstAttemptMs(), null, 'retry must never report responseMs again');

  // 2. Meteor Quiz: real submitAnswer excludes pause, upgrades math difficulty, and drives real level-2 draw
  const stMeteor = createMemoryStorage();
  let tMeteor = 50000;
  const meteor = new MeteorQuizEngine({ storage: stMeteor, rng: () => 0.1, now: () => tMeteor });
  meteor.startRun({ subjectFilter: 'math' });
  tMeteor += 1200;
  meteor.pause();
  tMeteor += 25000; // paused 25s
  meteor.resume();
  tMeteor += 1000;
  meteor.submitAnswer(meteor.state.meteor.question.answer);
  tMeteor += 2100;
  meteor.submitAnswer(meteor.state.meteor.question.answer);
  const mathDiffM = Profile.getAdaptiveDifficulty(stMeteor, 'math');
  assert.equal(mathDiffM.level, 2, 'two fast accurate Meteor answers should raise math difficulty to level 2');
  assert.ok(mathDiffM.avgResponseMs <= 2500, `paused 25s must be excluded, got ${mathDiffM.avgResponseMs}`);
  assert.equal(meteor.state.meteor.question.level, 2, 'next drawn Meteor math question must reflect adaptive level 2');

  // 3. Mental Arena: fast accurate speed answers upgrade difficulty & alter generateAdaptiveProblem; vertical stays untimed
  const stArena = createMemoryStorage();
  const arena = new MentalArena.MentalArenaEngine(stArena, { rng: () => 0.25 });
  const p1 = arena.generateAdaptiveProblem(3);
  assert.equal(p1.difficultyLevel, 1);
  assert.equal(p1.grade, 3);
  arena.recordProblemAnswer(p1, p1.answer, '极速心算', { responseMs: 2200 });
  const p2 = arena.generateAdaptiveProblem(3);
  arena.recordProblemAnswer(p2, p2.answer, '极速心算', { responseMs: 2600 });
  const p3 = arena.generateAdaptiveProblem(3);
  assert.equal(p3.difficultyLevel, 2, 'fast accurate answers must push Mental Arena to level 2');
  assert.equal(p3.grade, 4, 'adaptive level 2 must genuinely escalate problem grade/complexity');
  // Vertical calculation does NOT record responseMs and retries do not double-count
  const vp = MentalArena.generateVerticalProblem('add', () => 0.3);
  const beforeVertTel = Profile.loadProfile(stArena).answerTelemetry.length;
  arena.checkVerticalProblem(vp, vp.ansDigits);
  arena.checkVerticalProblem(vp, vp.ansDigits); // retry ignored
  const afterVertTel = Profile.loadProfile(stArena).answerTelemetry;
  assert.equal(afterVertTel.length, beforeVertTel + 1, 'vertical retry must not create duplicate telemetry');
  assert.equal(afterVertTel[afterVertTel.length - 1].responseMs, null, 'vertical slow calculation must not report speed responseMs');

  // 4. Word Duel: P1 first attempt reports responseMs excluding pause, retry & P2 parent/AI never report, level 2 shifts real word selection
  const stWd = createMemoryStorage();
  let tWd = 80000;
  const wd = new WordDuelEngine({ storage: stWd, rng: () => 0.5, now: () => tWd });
  wd.startBattle({ mode: 'pk', gradeRange: 'all', direction: 'en2zh' });
  // P2 (parent/opponent) answers must NEVER record into child profile
  wd.submitAnswer('p2', wd.state.p2.question.answer);
  assert.equal(Profile.loadProfile(stWd).answerTelemetry.length, 0, 'P2 opponent must never write child telemetry');
  // P1 wrong first attempt, then retry: only first attempt recorded
  const q1 = wd.state.p1.question;
  tWd += 1800;
  wd.submitAnswer('p1', (q1.answer + 1) % q1.options.length);
  tWd += 900;
  wd.submitAnswer('p1', q1.answer); // retry on same word
  assert.equal(Profile.loadProfile(stWd).answerTelemetry.length, 1, 'retry must not record second telemetry entry');
  // Now 2 fast accurate P1 answers (with a 20s pause excluded) upgrade english difficulty -> level 2
  tWd += 1500;
  wd.pause();
  tWd += 20000;
  wd.resume();
  tWd += 1000;
  wd.submitAnswer('p1', wd.state.p1.question.answer);
  tWd += 2000;
  wd.submitAnswer('p1', wd.state.p1.question.answer);
  const engDiff = Profile.getAdaptiveDifficulty(stWd, 'english');
  assert.equal(engDiff.level, 2, 'fast accurate P1 Word Duel answers should upgrade english difficulty to level 2');
  assert.ok(engDiff.avgResponseMs <= 3000, `20s pause must be excluded, got ${engDiff.avgResponseMs}`);
  assert.equal(wd.state.p1.question.adaptiveLevel, 2, 'next P1 word draw must use adaptive level 2');

  // 5. Island Adventure: parent turn / hint / retry must NEVER record responseMs
  const stIsl = createMemoryStorage();
  const isl = new IslandEngine({ storage: stIsl, rng: () => 0, mode: 'coop' });
  isl.state.currentPlayerIndex = 1; // parent turn
  isl.rollDice();
  isl.submitAnswer(isl.state.encounter.question.answer, { responseMs: 1500 });
  const islTel = Profile.loadProfile(stIsl).answerTelemetry;
  assert.equal(islTel[islTel.length - 1].responseMs, null, 'parent turn in Island Adventure must not record child responseMs');
});

test('V6.9: Onboarding guide completion, progressive stages, Works Showcase & 28 legacy games wiring', () => {
  const storage = createMemoryStorage();
  assert.equal(Profile.isOnboardingDone(storage, 'voxel-sandbox'), false);
  Profile.markOnboardingDone(storage, 'voxel-sandbox');
  assert.equal(Profile.isOnboardingDone(storage, 'voxel-sandbox'), true);

  storage.setItem('playlearn-voxel-sandbox-v1', JSON.stringify({
    works: [{ id: 'w1', name: '星空城堡', blocks: [{ x: 0, y: 0, z: 0, type: 'wood' }] }]
  }));
  assert.ok(Profile.collectWorksShowcase(storage).some(w => w.title === '星空城堡'));

  const joy = new Polish.VirtualJoystick(null);
  joy.setSimulatedVector(3, 4);
  assert.ok(Math.abs(Math.hypot(joy.getVector().dx, joy.getVector().dy) - 1) < 1e-6);

  const gamesDir = path.join(__dirname, '..', 'public', 'games');
  const legacy28 = [
    'adventure-world', 'ai-coach', 'ai-storybook', 'block-academy', 'china-geo',
    'coding-park', 'dream-city', 'family-online', 'family-sync', 'island-adventure',
    'knowledge-racing', 'little-shop', 'math-td', 'mental-arena', 'meteor-quiz',
    'music-academy', 'my-island', 'open-world', 'poetry-jianghu', 'science-lab',
    'speaking-adventure', 'spirit-autochess', 'sprite-dex', 'tug-of-war', 'voxel-sandbox',
    'weekly-challenge', 'word-dictation', 'word-duel'
  ];
  for (const slug of legacy28) {
    assert.ok(Polish.GAME_GUIDES[slug], `missing V6.9 guide for ${slug}`);
    const html = fs.readFileSync(path.join(gamesDir, slug, 'index.html'), 'utf8');
    for (const dep of ['polish-runtime.css', 'polish-runtime.js', 'ui-effects.js', 'backup.js', 'sync-client.js', 'world-bridge.js']) {
      assert.ok(html.includes(dep), `${slug}/index.html missing ${dep}`);
    }
  }
});
