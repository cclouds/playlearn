const test = require('node:test');
const assert = require('node:assert/strict');
const AIEngine = require('../public/shared/ai-engine.js');
const Backup = require('../public/shared/backup.js');
const Questions = require('../public/shared/questions.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('AI config saves locally, validates presets, and is NEVER leaked in JSON backups', () => {
  const storage = createMemoryStorage();
  assert.equal(AIEngine.isConfigured(storage), false);

  // 云端预设需要 API Key
  AIEngine.saveConfig(storage, {
    provider: 'deepseek',
    baseUrl: 'https://api.deepseek.com/v1/',
    model: 'deepseek-chat',
    apiKey: 'sk-secret-test-key-12345',
    autoRefill: true
  });
  const cfg = AIEngine.loadConfig(storage);
  assert.equal(cfg.baseUrl, 'https://api.deepseek.com/v1');
  assert.equal(AIEngine.isConfigured(storage), true);

  // 安全红线：导出 JSON 备份绝不包含 API Key
  const exported = Backup.exportBackup(storage);
  const serialized = JSON.stringify(exported);
  assert.equal(serialized.includes('sk-secret-test-key-12345'), false);
  assert.equal(serialized.includes(AIEngine.AI_CONFIG_KEY), false);

  // 本地 Ollama 无需 API Key 即视为可用
  AIEngine.saveConfig(storage, {
    provider: 'ollama',
    baseUrl: 'http://localhost:11434/v1',
    model: 'qwen2.5:7b',
    apiKey: ''
  });
  assert.equal(AIEngine.isConfigured(storage), true);
});

test('testConnection and generateQuestions parse OpenAI-compatible responses cleanly', async () => {
  const storage = createMemoryStorage();
  AIEngine.saveConfig(storage, {
    provider: 'deepseek',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    apiKey: 'sk-mock-key'
  });

  const mockJsonReply = [
    '```json',
    JSON.stringify([
      {
        subject: 'math',
        tag: 'AI乘法',
        prompt: '14 × 6 等于多少？',
        options: ['84', '74', '94', '82'],
        answer: 0,
        explain: '10×6=60，4×6=24，60+24=84。',
        hints: ['把14拆成10和4', '60加24']
      },
      {
        subject: 'math',
        tag: 'AI除法',
        prompt: '96 ÷ 8 等于多少？',
        options: ['12', '11', '13', '14'],
        answer: 0,
        explain: '8×12=96。',
        hints: ['8乘10等于80', '还剩16除以8']
      }
    ]),
    '```'
  ].join('\n');

  let capturedBody = null;
  const fakeFetch = async (url, init) => {
    assert.equal(url, 'https://api.deepseek.com/v1/chat/completions');
    assert.equal(init.headers.Authorization, 'Bearer sk-mock-key');
    capturedBody = JSON.parse(init.body);
    const isPing = capturedBody.messages[1].content.includes('OK');
    return {
      ok: true,
      status: 200,
      json: async () => ({
        model: 'deepseek-chat',
        choices: [{ message: { content: isPing ? 'OK' : mockJsonReply } }]
      })
    };
  };

  const ping = await AIEngine.testConnection({ storage, fetchImpl: fakeFetch });
  assert.equal(ping.ok, true);
  assert.equal(ping.reply, 'OK');

  const gen = await AIEngine.generateQuestions({
    storage,
    grade: '三年级',
    subject: 'math',
    count: 2,
    weakTags: ['数学-两位数乘法'],
    wrongSamples: ['12 × 7 = ?'],
    fetchImpl: fakeFetch,
    rng: () => 0.42
  });
  assert.equal(gen.ok, true);
  assert.equal(gen.questions.length, 2);
  assert.ok(gen.questions[0].id.startsWith('ai-'));
  assert.equal(gen.questions[0].source, 'ai');
  assert.ok(capturedBody.messages[1].content.includes('举一反三'));
  assert.ok(capturedBody.messages[1].content.includes('数学-两位数乘法'));
});

test('maybeAutoRefill populates cache with cooldown and pickQuestion draws fresh AI questions', async () => {
  const storage = createMemoryStorage();
  AIEngine.saveConfig(storage, {
    provider: 'ollama',
    baseUrl: 'http://localhost:11434/v1',
    model: 'qwen2.5:7b',
    apiKey: '',
    autoRefill: true
  });

  let fetchCalls = 0;
  const fakeFetch = async () => {
    fetchCalls += 1;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        model: 'qwen2.5:7b',
        choices: [{
          message: {
            content: JSON.stringify([
              {
                subject: 'science',
                tag: 'AI天文',
                prompt: '太阳系中距离太阳最近的行星是哪一颗？',
                options: ['水星', '金星', '地球', '火星'],
                answer: 0,
                explain: '水星是离太阳最近的行星。',
                hints: ['名字和水有关', '比金星更靠近太阳']
              }
            ])
          }
        }]
      })
    };
  };

  const r1 = await AIEngine.maybeAutoRefill({
    storage,
    subject: 'science',
    grade: 4,
    now: 100000,
    fetchImpl: fakeFetch
  });
  assert.equal(r1.triggered, true);
  assert.equal(r1.ok, true);
  assert.equal(r1.added, 1);
  assert.equal(fetchCalls, 1);

  // 冷却期内不会重复调用接口
  const r2 = await AIEngine.maybeAutoRefill({
    storage,
    subject: 'science',
    grade: 4,
    now: 110000,
    fetchImpl: fakeFetch
  });
  assert.equal(r2.triggered, false);
  assert.equal(r2.reason, 'cooldown-or-inflight');
  assert.equal(fetchCalls, 1);

  // pickQuestion 优先抽到 AI 缓存新题
  const aiList = AIEngine.getCachedQuestions(storage, 'science');
  assert.equal(aiList.length, 1);
  const picked = Questions.pickQuestion('science', {
    rng: () => 0.1,
    aiQuestions: aiList,
    autoRefill: false
  });
  assert.equal(picked.id, aiList[0].id);
});
