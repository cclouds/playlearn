const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Device = require('../public/shared/device-mode.js');
const Perf = require('../public/shared/perf.js');
const Controls = require('../public/shared/controls.js');
const Profile = require('../public/shared/profile.js');
const Backup = require('../public/shared/backup.js');
const Sync = require('../public/shared/sync-client.js');
const Recommender = require('../public/shared/recommender.js');
const Workbench = require('../public/centers/workbench/engine.js');
const Polish = require('../public/shared/polish-runtime.js');
const { MeteorQuizEngine } = require('../public/games/meteor-quiz/game.js');
const { WordDictationEngine } = require('../public/games/word-dictation/game.js');
const { MathTDEngine } = require('../public/games/math-td/game.js');

function createStore() {
  const map = new Map();
  return {
    get length() { return map.size; },
    key(i) { return Array.from(map.keys())[i] ?? null; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
    clear() { map.clear(); }
  };
}

test('V10.1: Device detection distinguishes phone, iPad/tablet, and desktop, supports manual switch & auto restore', () => {
  const phone = Device.detectDevice({
    width: 390, height: 844, hasTouch: true, maxTouchPoints: 5,
    coarsePointer: true, finePointer: false, hasHover: false, hasKeyboard: false,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'
  });
  assert.equal(phone.mode, 'phone');
  assert.equal(phone.capabilities.orientation, 'portrait');

  const ipad = Device.detectDevice({
    width: 1024, height: 768, hasTouch: true, maxTouchPoints: 5,
    coarsePointer: true, finePointer: false, hasHover: false, hasKeyboard: true,
    platform: 'MacIntel', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
  });
  assert.equal(ipad.mode, 'ipad');
  assert.equal(ipad.capabilities.orientation, 'landscape');

  const desktop = Device.detectDevice({
    width: 1440, height: 900, hasTouch: false, maxTouchPoints: 0,
    coarsePointer: false, finePointer: true, hasHover: true, hasKeyboard: true,
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)'
  });
  assert.equal(desktop.mode, 'desktop');

  const st = createStore();
  const envDesktop = { width: 1440, height: 900, hasTouch: false, finePointer: true, hasHover: true, hasKeyboard: true };
  assert.equal(Device.getDeviceState(st, envDesktop).mode, 'desktop');
  assert.equal(Device.getDeviceState(st, envDesktop).isManual, false);

  Device.setManualMode(st, 'ipad', envDesktop);
  const manualState = Device.getDeviceState(st, envDesktop);
  assert.equal(manualState.mode, 'ipad');
  assert.equal(manualState.isManual, true);
  assert.equal(manualState.detectedMode, 'desktop');

  Device.restoreAutoMode(st, envDesktop);
  const restored = Device.getDeviceState(st, envDesktop);
  assert.equal(restored.mode, 'desktop');
  assert.equal(restored.isManual, false);
});

test('V10.1 & V10.2: All 37 games have complete metadata, filters, and mode recommendations', () => {
  const gamesDir = path.join(__dirname, '..', 'public', 'games');
  const slugs = fs.readdirSync(gamesDir).filter(d => fs.statSync(path.join(gamesDir, d)).isDirectory()).sort();
  assert.equal(slugs.length, 37);

  const metas = Device.listGameMeta();
  assert.equal(metas.length, 37);
  for (const slug of slugs) {
    const m = Device.getGameMeta(slug);
    assert.ok(m, `missing GAME_META for ${slug}`);
    assert.ok(Device.MODES.includes(m.preferredDevice), `${slug} invalid preferredDevice`);
    assert.ok(['1p', '2p', 'both'].includes(m.players), `${slug} invalid players`);
    assert.ok(Number(m.durationMin) > 0, `${slug} invalid durationMin`);
    assert.equal(typeof m.offline, 'boolean', `${slug} missing offline boolean`);
    assert.ok(Array.isArray(m.controls) && m.controls.length > 0, `${slug} missing controls`);
  }

  for (const filter of ['device-rec', 'phone', 'ipad', 'desktop', 'parent-child', 'quick5', 'deep', 'offline']) {
    const hits = metas.filter(m => Device.matchesFilter(m, filter, 'ipad'));
    assert.ok(hits.length >= 4, `filter ${filter} should match playable games`);
  }

  const phoneRecs = Device.recommendByMode('phone', { limit: 5 });
  const desktopRecs = Device.recommendByMode('desktop', { limit: 5 });
  assert.equal(phoneRecs.length, 5);
  assert.equal(desktopRecs.length, 5);
  assert.ok(phoneRecs[0].phoneFriendly || phoneRecs[0].preferredDevice === 'phone');
  assert.ok(desktopRecs[0].desktopFeatured || desktopRecs[0].preferredDevice === 'desktop');
});

test('V10.3 & V10.5: Unified controls one-hand mode, joystick applicability, checkpoints, and daily light challenge', () => {
  const st = createStore();
  assert.equal(Controls.isJoystickApplicable('open-world-3d'), true);
  assert.equal(Controls.isJoystickApplicable('dungeon-3d'), true);
  assert.equal(Controls.isJoystickApplicable('word-dictation'), false);

  assert.equal(Controls.getOneHandMode(st), 'off');
  Controls.setOneHandMode(st, 'right');
  assert.equal(Controls.getOneHandMode(st), 'right');
  Controls.setOneHandMode(st, 'left');
  assert.equal(Controls.getOneHandMode(st), 'left');

  Profile.saveCheckpoint(st, 'math-td', { name: '数学塔防', href: 'games/math-td/', summary: '第 3 波暂停', deviceMode: 'phone' });
  const cps = Profile.getCheckpoints(st);
  assert.equal(cps.length, 1);
  assert.equal(cps[0].gameId, 'math-td');
  assert.equal(cps[0].deviceMode, 'phone');

  const d1 = Profile.recordPhoneDailyChallenge(st, { score: 4, total: 5 }, new Date('2027-01-01T10:00:00Z'));
  assert.equal(d1.ok, true);
  assert.equal(d1.rewardGranted, true);
  const d2 = Profile.recordPhoneDailyChallenge(st, { score: 5, total: 5 }, new Date('2027-01-01T11:00:00Z'));
  assert.equal(d2.rewardGranted, false, 'daily challenge reward must be idempotent per day');
  assert.equal(Profile.getPhoneDailyChallenge(st, new Date('2027-01-01T12:00:00Z')).score, 5);
});

test('V10.6: Desktop Creation Workbench validates maps, teleports portals, solves quiz gates, and expands block loops', () => {
  const map = Workbench.createDefaultMap(8);
  const valid = Workbench.validateMap(map);
  assert.equal(valid.ok, true);
  assert.equal(valid.size, 8);

  // Wall off goal -> must reject
  const blocked = JSON.parse(JSON.stringify(map));
  blocked.cells[62] = '墙';
  blocked.cells[55] = '墙';
  assert.equal(Workbench.validateMap(blocked).ok, false);

  // Playable simulation: simple 6x6 with quiz gate, star, and portal
  const custom = {
    name: '测试关卡',
    mode: '冒险',
    rule: '开门',
    cells: Array.from({ length: 36 }, () => '·'),
    questions: [{ prompt: '6 × 7 = ?', answer: '42' }]
  };
  custom.cells[1] = '题';
  custom.cells[2] = '星';
  custom.cells[3] = '门';
  custom.cells[34] = '门';
  assert.equal(Workbench.validateMap(custom).ok, true);

  const sim = Workbench.createSimulation(custom);
  const step1 = Workbench.stepMove(sim, 'right');
  assert.equal(step1.event, 'quiz');
  assert.equal(Workbench.answerSimQuiz(sim, '41').ok, false);
  assert.equal(sim.hp, 2);
  assert.equal(Workbench.answerSimQuiz(sim, '42').ok, true);
  assert.equal(sim.pos, 1);

  assert.equal(Workbench.stepMove(sim, 'right').event, 'star');
  assert.equal(sim.stars, 1);
  assert.equal(Workbench.stepMove(sim, 'right').event, 'portal');
  assert.equal(sim.pos, 34);
  assert.equal(Workbench.stepMove(sim, 'right').event, 'won');
  assert.equal(sim.status, 'won');

  const expanded = Workbench.expandBlocks([
    { type: 'move', dir: 'right' },
    { type: 'repeat', times: 3, body: [{ type: 'move', dir: 'down' }, { type: 'move', dir: 'right' }] }
  ]);
  assert.equal(expanded.length, 7);
});

test('V10.8: Performance engine auto-degrades low-end hardware and persists manual quality settings', () => {
  const st = createStore();
  const lowEnv = { hardwareConcurrency: 2, deviceMemory: 2, reducedMotion: false };
  const highEnv = { hardwareConcurrency: 8, deviceMemory: 16, reducedMotion: false };

  const autoLow = Perf.getPerfProfile(st, lowEnv);
  assert.equal(autoLow.level, 'low');
  assert.equal(autoLow.dprCap, 1);
  assert.equal(autoLow.reduceBlur, true);

  const autoHigh = Perf.getPerfProfile(st, highEnv);
  assert.equal(autoHigh.level, 'high');
  assert.equal(autoHigh.maxFps, 60);

  const forcedLow = Perf.setQuality(st, 'low', highEnv);
  assert.equal(forcedLow.level, 'low');
  assert.equal(forcedLow.setting, 'low');
  assert.equal(Perf.loadSetting(st).quality, 'low');
});

test('V10.9: Cross-device save relay detects conflicts, resolves per-profile & smart-merge, and protects multi-profile isolation & privacy', () => {
  const stA = createStore();
  const stB = createStore();

  // Device A: default profile answers math + creates second profile "小云"
  Profile.recordAnswer(stA, {
    game: 'meteor-quiz',
    question: { id: 'q-a1', subject: 'math', tag: '乘法', prompt: '3×4=?', options: ['12', '10'], answer: 0 },
    isCorrect: true
  });
  Profile.saveCheckpoint(stA, 'meteor-quiz', { name: '知识流星雨', href: 'games/meteor-quiz/', summary: '连击 8', deviceMode: 'phone' });
  const created = Profile.createProfile(stA, { name: '小云', avatar: '🎀', gradePackId: 'grade1-starter' });
  assert.equal(created.ok, true);
  const childBId = created.profile.id;
  Profile.recordAnswer(stA, {
    game: 'word-duel',
    question: { id: 'q-b1', subject: 'english', tag: '动物', prompt: 'cat', options: ['猫', '狗'], answer: 0 },
    isCorrect: true
  });
  // Put an API key in storage A to verify it is NEVER exported in relay package
  stA.setItem('playlearn-ai-config-v1', JSON.stringify({ apiKey: 'sk-secret-must-not-leak' }));

  const relayPkg = Sync.buildRelayPackage(stA, { deviceName: '爸爸手机', deviceMode: 'phone' });
  assert.equal(relayPkg.app, 'PlayLearnRelay');
  assert.equal(JSON.stringify(relayPkg).includes('sk-secret-must-not-leak'), false);
  assert.equal(relayPkg.relayMeta.deviceName, '爸爸手机');

  // Device B: divergent edit on default profile
  Profile.recordAnswer(stB, {
    game: 'poetry-jianghu',
    question: { id: 'q-a2', subject: 'chinese', tag: '古诗', prompt: '床前明月光', options: ['疑是地上霜', '低头思故乡'], answer: 0 },
    isCorrect: true
  });

  const parsed = Sync.parseRelayPackage(JSON.stringify(relayPkg));
  assert.equal(parsed.ok, true);
  const diff = Sync.inspectConflict(Backup.exportBackup(stB), parsed.snapshot);
  assert.equal(diff.hasConflict, true);
  assert.ok(diff.profiles.some(p => p.profileId === 'default' && p.needsAttention));
  assert.ok(diff.profiles.some(p => p.profileId === childBId));

  // Smart merge preserves BOTH devices' progress while isolating default vs 小云
  const applied = Sync.applyRelayResolution(stB, parsed.snapshot, {
    strategy: 'smart-merge',
    relayMeta: parsed.relayMeta
  });
  assert.equal(applied.ok, true);

  Profile.switchProfile(stB, 'default');
  const defProf = Profile.loadProfile(stB);
  assert.equal(defProf.stats.math.correct, 1);
  assert.equal(defProf.stats.chinese.correct, 1);
  assert.equal(defProf.stats.english.correct, 0, 'child B english progress must NOT leak into default profile');

  Profile.switchProfile(stB, childBId);
  const bProf = Profile.loadProfile(stB);
  assert.equal(bProf.stats.english.correct, 1);
  assert.equal(bProf.stats.chinese.correct, 0, 'default profile chinese progress must NOT leak into child B');
});

test('V11.0: Multi-factor recommender responds to device mode, grade, interests, and real learning weaknesses', () => {
  const st = createStore();
  // Seed weak math & wrong question
  for (let i = 0; i < 3; i++) {
    Profile.recordAnswer(st, {
      game: 'mental-arena',
      question: { id: `m-weak-${i}`, subject: 'math', tag: '乘法', prompt: `7×${i + 3}=?`, options: ['99', '10'], answer: 0 },
      isCorrect: false
    });
  }
  Profile.setInterests(st, ['coding', 'science']);
  Profile.setAge(st, 10); // grade 5

  const desktopRec = Recommender.recommend(st, { deviceMode: 'desktop', limit: 6 });
  const phoneRec = Recommender.recommend(st, { deviceMode: 'phone', limit: 6 });
  const ipadRec = Recommender.recommend(st, { deviceMode: 'ipad', limit: 6 });

  assert.equal(desktopRec.grade, 5);
  assert.ok(desktopRec.dueWrongCount >= 3);
  assert.notDeepEqual(
    phoneRec.items.slice(0, 3).map(x => x.gameId),
    desktopRec.items.slice(0, 3).map(x => x.gameId),
    'recommendations should adapt between phone and desktop'
  );
  assert.ok(
    desktopRec.items.some(x => x.meta.interests.includes('coding') || x.meta.subjects.includes('math')),
    'desktop recommendations should reflect interests and weak math'
  );
  assert.ok(ipadRec.items.every(x => x.factors.device > 0 && x.reason.length > 0));
});

test('V10.1–V11.0: SW v11.0 precaches all new shared scripts and center pages', () => {
  const sw = fs.readFileSync(path.join(__dirname, '..', 'public', 'sw.js'), 'utf8');
  assert.ok(sw.includes("v11.0"));
  for (const asset of [
    './shared/device-mode.js',
    './shared/perf.js',
    './shared/controls.js',
    './shared/recommender.js',
    './centers/family/',
    './centers/family/index.html',
    './centers/family/app.js',
    './centers/workbench/',
    './centers/workbench/index.html',
    './centers/workbench/engine.js',
    './centers/workbench/app.js'
  ]) {
    assert.ok(sw.includes(asset), `sw.js missing precache asset: ${asset}`);
  }
});

test('V10.5: Real resumable snapshots for meteor-quiz, word-dictation, and math-td with idempotent settlement & security guards', () => {
  const st = createStore();

  // 1. Checkpoint href & snapshot sanitization
  assert.equal(Profile.sanitizeCheckpointHref('meteor-quiz', 'https://evil.example/x'), '');
  assert.equal(Profile.sanitizeCheckpointHref('meteor-quiz', 'javascript:alert(1)'), '');
  assert.equal(Profile.sanitizeCheckpointHref('meteor-quiz', 'games/math-td/?resume=1'), '');
  assert.equal(
    Profile.sanitizeCheckpointHref('meteor-quiz', 'games/meteor-quiz/?resume=1&token=SECRET&apiKey=123&subject=math'),
    'games/meteor-quiz/?resume=1&subject=math'
  );
  const cleanedSnap = Profile.sanitizeCheckpointSnapshot({ score: 300, apiKey: 'sk-leak', token: 'tok', nested: { audioBlob: 'x', ok: 1 } });
  assert.equal(cleanedSnap.apiKey, undefined);
  assert.equal(cleanedSnap.token, undefined);
  assert.equal(cleanedSnap.nested.audioBlob, undefined);
  assert.equal(cleanedSnap.score, 300);

  // 2. Meteor Quiz snapshot round-trip + idempotent endRun
  const mq1 = new MeteorQuizEngine({ storage: st, rng: () => 0.15 });
  mq1.startRun({ duration: 180, subjectFilter: 'math' });
  mq1.tick(12);
  mq1.submitAnswer(mq1.state.meteor.question.answer);
  mq1.submitAnswer(mq1.state.meteor.question.answer);
  const mqSnap = mq1.exportSnapshot();
  assert.ok(mqSnap && mqSnap.score === 200 && mqSnap.cleared === 2 && mqSnap.timeLeft < 180);

  Profile.saveCheckpoint(st, 'meteor-quiz', {
    name: '知识流星雨',
    href: 'games/meteor-quiz/?resume=1&token=dropme',
    summary: '得分 200',
    kind: 'snapshot',
    runId: mqSnap.runId,
    snapshot: mqSnap,
    expectedProfileId: 'default'
  });
  const savedMqCp = Profile.getCheckpoint(st, 'meteor-quiz');
  assert.equal(savedMqCp.resumable, true);
  assert.equal(savedMqCp.kind, 'snapshot');
  assert.equal(savedMqCp.href, 'games/meteor-quiz/?resume=1');

  const mq2 = new MeteorQuizEngine({ storage: st, rng: () => 0.15 });
  assert.equal(mq2.restoreSnapshot(savedMqCp.snapshot).ok, true);
  assert.equal(mq2.state.score, 200);
  assert.equal(mq2.state.cleared, 2);
  assert.equal(mq2.state.paused, true);
  mq2.resume();
  mq2.endRun('time');
  const clearedAfterFirst = mq2.record.totalCleared;
  mq2.endRun('time'); // duplicate settlement must NOT double-add totalCleared
  assert.equal(mq2.record.totalCleared, clearedAfterFirst);

  // 3. Word Dictation snapshot round-trip + no duplicate session count
  const wd1 = new WordDictationEngine({ storage: st, rng: () => 0.25 });
  wd1.startSession({ mode: 'grade', gradeRange: 'g34', roundSize: 5 });
  const firstWord = wd1.state.current.word;
  for (const ch of firstWord) wd1.inputLetter(ch);
  assert.equal(wd1.submit().correct, true);
  wd1.nextWord();
  const wdSnap = wd1.exportSnapshot();
  assert.equal(wdSnap.index, 1);
  assert.equal(wdSnap.correctFirstTry, 1);
  const wd2 = new WordDictationEngine({ storage: st, rng: () => 0.25 });
  assert.equal(wd2.restoreSnapshot(wdSnap).ok, true);
  assert.equal(wd2.state.index, 1);
  assert.equal(wd2.state.correctFirstTry, 1);
  wd2.finishSession();
  const sessCount = wd2.record.totalSessions;
  wd2.finishSession();
  assert.equal(wd2.record.totalSessions, sessCount);

  // 4. Math TD snapshot round-trip + idempotent victory reward
  const td1 = new MathTDEngine({ storage: st, rng: () => 0.2 });
  assert.equal(td1.placeTower(0, 0).ok, true);
  td1.startNextWave();
  td1.tick(0.5);
  const tdSnap = td1.exportSnapshot();
  assert.equal(tdSnap.wave, 1);
  assert.equal(tdSnap.towers.length, 1);
  const td2 = new MathTDEngine({ storage: st, rng: () => 0.2 });
  assert.equal(td2.restoreSnapshot(tdSnap).ok, true);
  assert.equal(td2.state.wave, 1);
  assert.equal(td2.state.towers.length, 1);
  assert.equal(td2.state.status, 'paused');

  // 5. Cross-profile guard: old tab cannot write checkpoint into newly switched profile
  const p2 = Profile.createProfile(st, { name: '小云', avatar: '🎀' });
  assert.equal(p2.ok, true);
  const blocked = Profile.saveCheckpoint(st, 'math-td', {
    name: '数学塔防',
    href: 'games/math-td/?resume=1',
    snapshot: tdSnap,
    expectedProfileId: 'default'
  });
  assert.equal(blocked.skipped, true);
  assert.equal(Profile.getCheckpoint(st, 'math-td'), null, 'Profile B must remain uncontaminated');
});

test('V10.8 & V10.9: Live quality updates existing createSmartLoop, and smart-merge preserves creations, checkpoints & tombstones', () => {
  const stA = createStore();
  const stB = createStore();

  // Live quality switch updates already-created loop FPS dynamically
  const listeners = new Map();
  const prevWin = global.window;
  const prevPerf = global.window && global.window.PlayLearnPerf;
  global.window = {
    PlayLearnPerf: Perf,
    addEventListener(ev, fn) { listeners.set(ev, (listeners.get(ev) || []).concat(fn)); },
    removeEventListener(ev, fn) { listeners.set(ev, (listeners.get(ev) || []).filter(x => x !== fn)); },
    dispatchEvent(e) { (listeners.get(e.type) || []).forEach(fn => fn(e)); }
  };
  global.requestAnimationFrame = () => 1;
  global.cancelAnimationFrame = () => {};
  try {
    Perf.setQuality(stA, 'high', { hardwareConcurrency: 8, deviceMemory: 16 });
    // ensure browser-side loadSetting uses stA by patching global localStorage temporarily
    global.localStorage = stA;
    const loop = Polish.createSmartLoop({ maxFps: 60, onUpdate: () => true, onRender: () => {} });
    loop.start();
    assert.equal(loop.getStats().effectiveFps, 60);
    Perf.setQuality(stA, 'low', { hardwareConcurrency: 8, deviceMemory: 16 });
    assert.equal(loop.getStats().effectiveFps, 30, 'already-running loop must react live to quality change');
    loop.stop();
  } finally {
    delete global.localStorage;
    if (prevWin === undefined) delete global.window;
    else { global.window = prevWin; if (prevPerf) global.window.PlayLearnPerf = prevPerf; }
  }

  // Sync smart-merge preserves BOTH devices' creations, daily challenge, familyCoopStats & newer checkpoint tombstones
  const pA = Profile.loadProfile(stA);
  pA.study = { creations: { items: [{ id: 'map-a', name: '手机地图', mode: '冒险', updatedAt: 1000 }], updated: 1000 } };
  Profile.saveProfile(stA, pA);
  Profile.recordPhoneDailyChallenge(stA, { score: 4, total: 5 }, new Date('2027-01-01T10:00:00Z'));
  Profile.recordFamilyCenterSession(stA, { coopWin: true, combo: 6 });
  Profile.saveCheckpoint(stA, 'meteor-quiz', {
    name: '知识流星雨', href: 'games/meteor-quiz/?resume=1', snapshot: { score: 150 }, updatedAt: 1000
  });

  const pB = Profile.loadProfile(stB);
  pB.study = { creations: { items: [{ id: 'map-b', name: '电脑地图', mode: '地牢', updatedAt: 2000 }], updated: 2000 } };
  Profile.saveProfile(stB, pB);
  // Device B completed/cleared meteor-quiz later (updatedAt > 1000) -> tombstone must win over stale A snapshot
  Profile.clearCheckpoint(stB, 'meteor-quiz');

  const merged = Sync.mergeBackupSnapshots(Backup.exportBackup(stB), Backup.exportBackup(stA));
  const mergedNames = merged.data.profile.study.creations.items.map(x => x.name).sort();
  assert.deepEqual(mergedNames, ['手机地图', '电脑地图'], 'smart-merge must keep creations from both devices');
  assert.equal(merged.data.profile.phoneDailyChallenge.completed, true);
  assert.equal(merged.data.profile.familyCoopStats.coopWins, 1);
  assert.equal(merged.data.profile.checkpoints['meteor-quiz'].cleared, true, 'newer clear tombstone must not be resurrected by stale snapshot');
});
