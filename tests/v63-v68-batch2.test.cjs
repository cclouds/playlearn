const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const AIEngine = require('../public/shared/ai-engine.js');
const Backup = require('../public/shared/backup.js');
const Sync = require('../public/shared/sync-client.js');
const AIPet = require('../public/games/ai-pet/game.js');
const AIDiag = require('../public/games/ai-diagnosis/game.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('V6.3: AI Pet links sprites, grows forms, recommends games from real weak data, enforces separate AI & cloud speech consents, clears chat, and never syncs private chats/keys/audio', async () => {
  const storage = createMemoryStorage();

  // Seed real sprite & real wrong question so recommendations are data-driven
  const prof = Profile.loadProfile(storage);
  prof.spriteCodex.owned['sp-ch-01'] = { id: 'sp-ch-01', level: 4, exp: 30, stage: 1, skillLevel: 2, bond: 30, capturedAt: Date.now() };
  Profile.saveProfile(storage, prof);
  Profile.recordAnswer(storage, {
    question: { id: 'w-math-1', subject: 'math', tag: '分数加减', prompt: '1/2 + 1/4 = ?', options: ['3/4', '2/6', '1/3', '1/2'], answer: 0 },
    isCorrect: false,
    game: 'mental-arena',
    responseMs: 1800
  });

  const pet = new AIPet.AIPetEngine(storage);
  const linkable = pet.listLinkableCompanions();
  assert.ok(linkable.some(c => c.id === 'sprite:sp-ch-01'), 'should link owned Sprite Codex partner');

  pet.customize({ name: '糯米团', species: 'cloud-dragon', personality: 'gentle', linkedSpriteId: 'sprite:sp-ch-01' });
  assert.equal(pet.pet.name, '糯米团');

  // Proactive recommendations grounded in real wrong pool & weak tag
  const recs = pet.buildProactiveRecommendations();
  assert.ok(recs.some(r => r.id === 'rec-due-wrong'), 'should proactively recommend due wrong pool');
  assert.ok(recs.some(r => r.title.includes('分数加减')), 'should proactively recommend real weak knowledge point');

  // Offline local interaction works without any AI config
  const offRes = await pet.sendMessage('今天该玩什么好呢？', { useExternalAi: false });
  assert.equal(offRes.ok, true);
  assert.equal(offRes.source, 'local-offline');

  // External AI blocked without explicit parent consent even when AI is configured
  AIEngine.saveConfig(storage, { provider: 'custom', baseUrl: 'https://mock.local/v1', model: 'mock-gpt', apiKey: 'sk-test-secret' });
  let fetchCalled = false;
  const mockFetch = async () => {
    fetchCalled = true;
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '模拟 AI 萌宠暖心回复！' } }] }) };
  };
  const blockedRes = await pet.sendMessage('你好呀', { useExternalAi: true, fetchImpl: mockFetch });
  assert.equal(blockedRes.blockedByConsent, true);
  assert.equal(fetchCalled, false, 'external AI must NOT be called without explicit parent consent');

  // After explicit parent AI consent, mocked AI works
  pet.setParentConsents({ aiChatConsent: true });
  const aiRes = await pet.sendMessage('陪我复习数学', { useExternalAi: true, fetchImpl: mockFetch });
  assert.equal(fetchCalled, true);
  assert.equal(aiRes.source, 'external-ai');
  assert.ok(aiRes.reply.text.includes('模拟 AI 萌宠'));

  // Cloud SpeechRecognition blocked without separate cloud speech consent; local-capable passes with processLocally=true
  function CloudOnlySR() {}
  const srBlocked = pet.prepareVoiceRecognition(CloudOnlySR, 'zh-CN');
  assert.equal(srBlocked.ok, false);
  assert.equal(srBlocked.blockedByConsent, true);

  function LocalCapableSR() {}
  LocalCapableSR.prototype.processLocally = false;
  const srLocal = pet.prepareVoiceRecognition(LocalCapableSR, 'zh-CN');
  assert.equal(srLocal.ok, true);
  assert.equal(srLocal.recognition.processLocally, true);

  // Sync & Backup must NEVER contain private chat history, API key, or raw audio
  const bkp = Backup.exportBackup(storage);
  const bkpJson = JSON.stringify(bkp);
  assert.equal(bkpJson.includes('sk-test-secret'), false);
  assert.equal(bkpJson.includes('陪我复习数学'), false, 'private chat must NOT enter backup');
  const dirtySnap = JSON.parse(JSON.stringify(bkp));
  dirtySnap.data.aiPet.petChatHistory = [{ text: 'secret chat' }];
  dirtySnap.data.aiPet.audioBlob = 'data:audio/webm;base64,AAAA';
  const synced = Sync.mergeBackupSnapshots(dirtySnap, null);
  assert.equal(synced.data.aiPet.petChatHistory, undefined);
  assert.equal(synced.data.aiPet.audioBlob, undefined);

  // Clear chat history completely removes local chat records
  assert.ok(pet.chatHistory.length > 0);
  pet.clearChatHistory();
  assert.equal(pet.chatHistory.length, 0);
  assert.equal(storage.getItem(pet.getChatKey()), null);
});

test('V6.8: AI Diagnosis Center distinguishes real data vs model estimates, never fabricates empty stats, predicts forgetting, builds playable smart paper, analyzes hints/speed causes, renders 7/30/90d trends, and works offline/mocked AI', async () => {
  const storage = createMemoryStorage();
  const diag = new AIDiag.AIDiagnosisEngine(storage);

  // 1. Empty profile: must NEVER fabricate scores
  const emptyMap = diag.buildMasteryMap();
  assert.equal(emptyMap.totalSamples, 0);
  assert.ok(emptyMap.subjects.every(s => s.dataSource === 'no-data' && s.firstTryRate === null));
  assert.equal(diag.analyzeErrorCauses().hasEnoughData, false);

  // 2. Seed real telemetry: fast wrong + hint used + slow correct across days
  const now = new Date('2026-12-27T10:00:00Z');
  const q1 = { id: 'd-q1', subject: 'math', tag: '植树问题', prompt: '10米路每2米种1棵两端都种共几棵？', options: ['5', '6', '4', '7'], answer: 1 };
  const q2 = { id: 'd-q2', subject: 'math', tag: '植树问题', prompt: '12米路每3米种1棵两端都种共几棵？', options: ['4', '5', '3', '6'], answer: 1 };
  const q3 = { id: 'd-q3', subject: 'english', tag: '动物词汇', prompt: 'elephant 的意思？', options: ['大象', '老虎', '企鹅', '海豚'], answer: 0 };
  Profile.recordAnswer(storage, { question: q1, isCorrect: false, responseMs: 1500, game: 'mental-arena', now });
  Profile.recordAnswer(storage, { question: q2, isCorrect: true, usedHint: true, responseMs: 8200, game: 'mental-arena', now });
  Profile.recordAnswer(storage, { question: q3, isCorrect: true, responseMs: 3200, game: 'word-duel', now });

  const map = diag.buildMasteryMap(now);
  assert.equal(map.totalSamples, 3);
  assert.equal(map.subjects.find(s => s.id === 'math').dataSource, 'observed');
  assert.equal(map.subjects.find(s => s.id === 'chinese').dataSource, 'no-data');

  const forget = diag.predictForgetting(now);
  assert.equal(forget.length, 1);
  assert.equal(forget[0].dataSource, 'model-estimate');
  assert.ok(forget[0].estimatedRetentionPct >= 5 && forget[0].estimatedRetentionPct <= 99);

  const causes = diag.analyzeErrorCauses(now);
  assert.equal(causes.hasEnoughData, true);
  assert.ok(causes.causes.some(c => c.id === 'rushed'), 'should detect fast wrong answer');
  assert.ok(causes.causes.some(c => c.id === 'hint-reliance'), 'should detect hint reliance');

  // 7 / 30 / 90 day trends
  assert.equal(diag.getTrendSeries(7, now).points.length, 7);
  assert.equal(diag.getTrendSeries(30, now).points.length, 30);
  assert.equal(diag.getTrendSeries(90, now).points.length, 90);
  assert.equal(diag.getTrendSeries(7, now).totalAnswers, 3);

  // Next week 7-day concrete plan
  const plan = diag.buildNextWeekPlan(now);
  assert.equal(plan.length, 7);
  assert.ok(plan[0].focus.includes('植树问题'));

  // Smart paper build & live practice updates real profile
  const paper = diag.buildSmartQuiz(4, now);
  assert.equal(paper.questions.length, 4);
  assert.equal(paper.questions[0].id, 'd-q1', 'should prioritize high-risk due wrong item first');
  const ansRes = diag.submitPaperAnswer(paper.questions[0].answer, now);
  assert.equal(ansRes.ok, true);
  assert.equal(ansRes.isCorrect, true);

  // Offline narrative + mocked parent AI narrative
  const offNarr = await diag.generateDiagnosticNarrative({ useAi: false, now });
  assert.equal(offNarr.source, 'local-offline');
  assert.ok(offNarr.text.includes('离线本地诊断'));

  AIEngine.saveConfig(storage, { provider: 'custom', baseUrl: 'https://mock.local/v1', model: 'mock-gpt', apiKey: 'sk-mock' });
  diag.setParentAiConsent(true);
  const aiNarr = await diag.generateDiagnosticNarrative({
    useAi: true,
    now,
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'AI 诊断建议：重点复习植树问题。' } }] }) })
  });
  assert.equal(aiNarr.source, 'parent-ai');
  assert.ok(aiNarr.text.includes('植树问题'));
});
