const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const Backup = require('../public/shared/backup.js');
const AIEngine = require('../public/shared/ai-engine.js');
const { SpeakingAdventureEngine, SCENES, evaluateUtterance } = require('../public/games/speaking-adventure/game.js');
const { AICoachEngine } = require('../public/games/ai-coach/game.js');
const {
  ScienceLabEngine,
  simulateCircuit,
  simulateOptics,
  simulatePhysics,
  simulateAstronomy
} = require('../public/games/science-lab/game.js');

function createMemoryStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('V4.2: Speaking Adventure reuses word bank & AI config, runs 5 global scenes, enforces parent voice consent, and never fakes pronunciation score', async () => {
  assert.equal(SCENES.length, 5);
  assert.deepEqual(SCENES.map(s => s.id), ['restaurant', 'supermarket', 'airport', 'school', 'hospital']);

  // 诚实评分检查：文字输入模式与语音转写模式都明确标注非声学音素级发音评分
  const textEval = evaluateUtterance({ target: 'I would like some noodles please', spoken: 'I would like some noodles please', keyWords: ['noodles', 'please'], inputMode: 'text-practice' });
  assert.equal(textEval.isPronunciationScore, false);
  assert.equal(textEval.assessmentKind, 'text-expression-only');
  assert.ok(textEval.honestyNotice.includes('文字练习'));

  const asrEval = evaluateUtterance({ target: 'I would like some noodles please', spoken: 'I would like some noodles please', keyWords: ['noodles', 'please'], inputMode: 'local-speech-recognition', confidence: 0.92 });
  assert.equal(asrEval.isPronunciationScore, false);
  assert.equal(asrEval.assessmentKind, 'local-asr-reference');
  assert.ok(asrEval.honestyNotice.includes('processLocally=true'));

  const cloudAsrEval = evaluateUtterance({ target: 'I would like some noodles please', spoken: 'I would like some noodles please', keyWords: ['noodles', 'please'], inputMode: 'cloud-speech-recognition', confidence: 0.9 });
  assert.equal(cloudAsrEval.isPronunciationScore, false);
  assert.equal(cloudAsrEval.assessmentKind, 'cloud-asr-reference');
  assert.ok(cloudAsrEval.honestyNotice.includes('家长单独授权'));

  const storage = createMemoryStorage();
  const t0 = new Date('2026-12-27T13:00:00.000Z');
  const spk = new SpeakingAdventureEngine({ rng: () => 0.1, storage });
  assert.ok(spk.getState(t0).wordBankCount >= 1600);
  const w = spk.pickReadAloudWord(1);
  assert.ok(w.word && w.zh);

  // 未经家长授权时，禁止上传语音识别内容给云端 AI
  AIEngine.saveConfig(storage, { provider: 'openai', baseUrl: 'https://mock.local/v1', model: 'mock-gpt', apiKey: 'sk-test-fake' });
  const blocked = await spk.requestAiCoachFeedback({ spoken: 'hello', target: 'hello', sceneName: '美食餐厅', isVoiceDerived: true, now: t0 });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.blockedByConsent, true);

  // 家长明确勾选授权后，可通过 mock fetch 获取 AI 反馈
  assert.equal(spk.setParentVoiceConsent(true, t0).parentVoiceUploadConsent, true);
  let fetchCalled = false;
  const mockFetch = async () => {
    fetchCalled = true;
    return { ok: true, json: async () => ({ choices: [{ message: { content: 'Great job! 表达非常礼貌！' } }] }) };
  };
  const aiRes = await spk.requestAiCoachFeedback({ spoken: 'I would like noodles please', target: 'I would like noodles please', sceneName: '美食餐厅', isVoiceDerived: true, fetchImpl: mockFetch, now: t0 });
  assert.equal(fetchCalled, true);
  assert.equal(aiRes.ok, true);
  assert.equal(aiRes.source, 'ai');

  // 完成一个完整情景 3 轮对话
  spk.startScene('restaurant');
  for (const turn of SCENES[0].turns) {
    const r = spk.submitSceneTurn({ spoken: turn.target, inputMode: 'text-practice', now: t0 });
    assert.equal(r.ok, true);
  }
  const st = spk.getState(t0);
  assert.equal(st.totalSessions, 1);
  assert.ok(st.totalStars >= 3);

  // 备份不包含 API Key，但保留口语进度
  const exported = Backup.exportBackup(storage, t0);
  assert.equal(JSON.stringify(exported).includes('sk-test-fake'), false);
  const reopened = createMemoryStorage();
  const imp = Backup.importBackup(reopened, JSON.stringify(exported), { mode: 'replace' });
  assert.equal(imp.restoredSpeakingAdventure, true);
  assert.equal(new SpeakingAdventureEngine({ storage: reopened }).getState(t0).totalSessions, 1);
});

test('V4.2: SpeechRecognition enforces processLocally=true by default and blocks cloud recognition without separate parent consent', async () => {
  const storage = createMemoryStorage();
  const t0 = new Date('2026-12-27T13:30:00.000Z');
  const spk = new SpeakingAdventureEngine({ storage });

  // 1. 模拟不支持 processLocally 的普通浏览器 SpeechRecognition（可能上传音频到浏览器云端）
  let cloudConstructed = 0;
  function CloudOnlySpeechRecognition() {
    cloudConstructed += 1;
    this.start = () => {};
  }

  // 即使家长勾选了「发给 AI 文本授权」，未单独勾选「浏览器联网语音识别授权」时，绝不能实例化或调用可能联网的识别！
  spk.setParentVoiceConsent(true, t0);
  const blocked = await spk.prepareSpeechRecognition({ SpeechRecognitionCtor: CloudOnlySpeechRecognition, lang: 'en-US', now: t0 });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.blockedByCloudSpeechConsent, true);
  assert.equal(cloudConstructed, 0, 'Must NOT construct or call cloud-capable SpeechRecognition without separate consent');

  // 2. 家长明确勾选独立的「浏览器联网语音识别授权」后，才允许启动
  spk.setParentCloudSpeechConsent(true, t0);
  const allowedCloud = await spk.prepareSpeechRecognition({ SpeechRecognitionCtor: CloudOnlySpeechRecognition, lang: 'en-US', now: t0 });
  assert.equal(allowedCloud.ok, true);
  assert.equal(allowedCloud.mode, 'cloud-consented');
  assert.equal(allowedCloud.inputMode, 'cloud-speech-recognition');
  assert.equal(cloudConstructed, 1);

  // 3. 模拟明确支持 processLocally=true 且本地语言包可用的端侧识别（无需联网识别授权，强制置位 processLocally=true）
  const storage2 = createMemoryStorage();
  const spk2 = new SpeakingAdventureEngine({ storage: storage2 });
  function LocalCapableSpeechRecognition() {
    this.processLocally = false;
  }
  LocalCapableSpeechRecognition.prototype.processLocally = false;
  LocalCapableSpeechRecognition.available = async opts => (opts && opts.processLocally ? 'available' : 'unavailable');

  const localRes = await spk2.prepareSpeechRecognition({ SpeechRecognitionCtor: LocalCapableSpeechRecognition, lang: 'en-US', now: t0 });
  assert.equal(localRes.ok, true);
  assert.equal(localRes.mode, 'local-on-device');
  assert.equal(localRes.inputMode, 'local-speech-recognition');
  assert.equal(localRes.recognition.processLocally, true);

  // 4. 若本地语言包 unavailable，未经单独联网授权同样必须阻止
  LocalCapableSpeechRecognition.available = async () => 'unavailable';
  const unavailBlocked = await spk2.prepareSpeechRecognition({ SpeechRecognitionCtor: LocalCapableSpeechRecognition, lang: 'en-US', now: t0 });
  assert.equal(unavailBlocked.ok, false);
  assert.equal(unavailBlocked.blockedByCloudSpeechConsent, true);
});

test('V4.5: AI Learning Coach builds real-data daily plan and Socratic tutoring both locally (without model) and with mocked AI', async () => {
  const storage = createMemoryStorage();
  const t0 = new Date('2026-12-27T14:00:00.000Z');
  const wrongQ = {
    id: 'coach-m1', subject: 'math', tag: '分数',
    prompt: '1/4 + 2/4 等于多少？', options: ['3/4', '3/8', '1/2', '2/8'], answer: 0,
    explain: '同分母分数相加，分子相加分母不变，得 3/4。'
  };
  Profile.recordAnswer(storage, { question: wrongQ, isCorrect: false, game: 'math-td', now: t0 });

  const coach = new AICoachEngine({ storage });
  // 无模型配置时，本地计划依然依据真实错题和薄弱点生成
  const localPlanRes = await coach.generateDailyPlan({ useAi: true, now: t0 });
  assert.equal(localPlanRes.ok, true);
  assert.equal(localPlanRes.plan.source, 'local-coach');
  assert.equal(localPlanRes.plan.metrics.dueWrongCount, 1);
  assert.ok(localPlanRes.plan.steps.some(s => s.title.includes('分数') || s.reason.includes('分数')));

  // 苏格拉底引导式讲题：先给第 1 步，不直接剧透第 4 步答案，逐步展开后再答题验证
  const tut = coach.startSocraticTutor(wrongQ);
  assert.equal(tut.ok, true);
  assert.equal(tut.tutor.revealedStage, 1);
  assert.equal(coach.nextSocraticHint().revealedStage, 2);
  const tryRes = coach.submitTutorTry(0, t0);
  assert.equal(tryRes.ok, true);
  assert.equal(tryRes.correct, true);
  assert.equal(tryRes.tutor.revealedStage, 4);

  // 无模型追问也提供本地可用回复
  const localAsk = await coach.askTutorFollowUp('为什么分母不用加？');
  assert.equal(localAsk.ok, true);
  assert.equal(localAsk.source, 'local-fallback');

  // 配置 mock AI 后可增强计划与追问
  AIEngine.saveConfig(storage, { provider: 'openai', baseUrl: 'https://mock.local/v1', model: 'mock-gpt', apiKey: 'sk-fake' });
  const mockFetch = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: '今天先复习分数错题，稳步前进！' } }] }) });
  const aiPlanRes = await coach.generateDailyPlan({ useAi: true, fetchImpl: mockFetch, now: t0 });
  assert.equal(aiPlanRes.plan.source, 'ai-enhanced');
  assert.ok(aiPlanRes.plan.headline.includes('分数'));
});

test('V4.7: Science Lab simulates Circuit, Optics, Physics, and Astronomy accurately and persists badges per profile', () => {
  // 1. 电路欧姆定律与短路检测
  const shortSim = simulateCircuit({ voltage: 3, switchClosed: true, bulbCount: 0, extraResistor: 0 });
  assert.equal(shortSim.shortCircuit, true);
  const seriesSim = simulateCircuit({ voltage: 6, switchClosed: true, bulbCount: 2, topology: 'series' });
  const parallelSim = simulateCircuit({ voltage: 6, switchClosed: true, bulbCount: 2, topology: 'parallel' });
  assert.ok(parallelSim.totalCurrent > seriesSim.totalCurrent);
  assert.ok(parallelSim.brightness > seriesSim.brightness);

  // 2. 光学反射、三棱镜色散、凸透镜成像
  assert.equal(simulateOptics({ mode: 'mirror', incidentAngle: 42 }).reflectedAngle, 42);
  assert.equal(simulateOptics({ mode: 'prism' }).spectrum.length, 7);
  const realImg = simulateOptics({ mode: 'lens', focalLength: 10, objectDistance: 25 });
  assert.ok(realImg.imageDistance > 0 && realImg.imageType.includes('缩小'));
  const virtImg = simulateOptics({ mode: 'lens', focalLength: 10, objectDistance: 6 });
  assert.ok(virtImg.imageDistance < 0 && virtImg.imageType.includes('虚像'));

  // 3. 物理杠杆平衡与浮力
  const phys = simulatePhysics({ leftMass: 4, leftArm: 3, rightMass: 6, rightArm: 2, objectId: 'wood', liquidDensity: 1.0 });
  assert.equal(phys.lever.balanced, true);
  assert.equal(phys.buoyancy.state, '漂浮');
  assert.equal(simulatePhysics({ objectId: 'iron', liquidDensity: 1.0 }).buoyancy.state, '下沉');

  // 4. 天文月相
  assert.ok(simulateAstronomy({ moonAngle: 180 }).phaseName.includes('满月'));
  assert.ok(simulateAstronomy({ moonAngle: 0 }).phaseName.includes('新月'));

  // 实验任务验证、档案隔离与备份恢复
  const storage = createMemoryStorage();
  const t0 = new Date('2026-12-27T15:00:00.000Z');
  const lab = new ScienceLabEngine({ storage });
  assert.equal(lab.verifyAndRecordExperiment('exp-circuit-parallel', { voltage: 4.5, switchClosed: true, bulbCount: 2, topology: 'series' }, t0).ok, false);
  assert.equal(lab.verifyAndRecordExperiment('exp-circuit-parallel', { voltage: 4.5, switchClosed: true, bulbCount: 2, topology: 'parallel' }, t0).ok, true);
  assert.equal(lab.verifyAndRecordExperiment('exp-optics-prism', { mode: 'prism' }, t0).ok, true);
  assert.equal(lab.verifyAndRecordExperiment('exp-physics-lever', { leftMass: 4, leftArm: 3, rightMass: 6, rightArm: 2 }, t0).ok, true);
  assert.equal(lab.verifyAndRecordExperiment('exp-astro-fullmoon', { moonAngle: 180, planetId: 'saturn' }, t0).ok, true);
  assert.equal(lab.getState(t0).completedCount, 4);

  Profile.createProfile(storage, { name: '二宝', avatar: '🦊', gradePackId: 'grade1-starter' });
  assert.equal(new ScienceLabEngine({ storage }).getState(t0).completedCount, 0);

  const exported = Backup.exportBackup(storage, t0);
  const reopened = createMemoryStorage();
  const imp = Backup.importBackup(reopened, JSON.stringify(exported), { mode: 'replace' });
  assert.equal(imp.restoredScienceLab, true);
  Profile.switchProfile(reopened, 'default');
  assert.equal(new ScienceLabEngine({ storage: reopened }).getState(t0).completedCount, 4);
});
