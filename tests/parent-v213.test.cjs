const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const AIEngine = require('../public/shared/ai-engine.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('V2.13: Weekly Learning Report aggregates 7-day metrics, week-over-week deltas, and actionable suggestions', () => {
  const storage = createMemoryStorage();
  const prevDay = new Date('2026-12-18T10:00:00.000Z'); // 上周
  const day1 = new Date('2026-12-25T10:00:00.000Z');
  const day2 = new Date('2026-12-27T10:00:00.000Z');

  // 上周答 2 题对 1 题 (50%)
  Profile.recordAnswer(storage, {
    question: { id: 'p-1', subject: 'math', tag: '乘法', prompt: '3×3=?', options: ['9', '6'], answer: 0 },
    isCorrect: true, game: 'meteor-quiz', now: prevDay
  });
  Profile.recordAnswer(storage, {
    question: { id: 'p-2', subject: 'math', tag: '乘法', prompt: '3×4=?', options: ['12', '10'], answer: 0 },
    isCorrect: false, game: 'meteor-quiz', now: prevDay
  });

  // 本周两天共答 4 题对 3 题 (75%，较上周 +25%)
  Profile.recordAnswer(storage, {
    question: { id: 'w-1', subject: 'math', tag: '除法', prompt: '12÷3=?', options: ['4', '3'], answer: 0 },
    isCorrect: true, game: 'block-academy', now: day1
  });
  Profile.recordAnswer(storage, {
    question: { id: 'w-2', subject: 'chinese', tag: '古诗', prompt: '静夜思', options: ['李白', '杜甫'], answer: 0 },
    isCorrect: true, game: 'island-adventure', now: day1
  });
  Profile.recordAnswer(storage, {
    question: { id: 'w-3', subject: 'english', tag: '单词·动物', prompt: 'panda', options: ['熊猫', '老虎'], answer: 0 },
    isCorrect: true, game: 'word-duel', now: day2
  });
  Profile.recordAnswer(storage, {
    question: { id: 'w-4', subject: 'math', tag: '面积', prompt: '面积题', options: ['16', '8'], answer: 0 },
    isCorrect: false, game: 'meteor-quiz', now: day2
  });

  const report = Profile.getWeeklyReport(storage, day2);
  assert.equal(report.activeDays, 2);
  assert.equal(report.totalAnswered, 4);
  assert.equal(report.effectiveTotal, 4);
  assert.equal(report.firstTryRate, 75);
  assert.equal(report.prevWeekTotal, 2);
  assert.equal(report.prevWeekFirstTryRate, 50);
  assert.equal(report.deltaTotal, 2);
  assert.equal(report.deltaFirstTryRate, 25);
  assert.equal(report.byDay.length, 7);
  assert.equal(report.byGame['word-duel'], 1);
  assert.ok(report.highlights.length >= 1);
  assert.ok(report.suggestions.length >= 1);
  assert.ok(report.textSummary.includes('每周学习报告'));
  assert.ok(report.textSummary.includes('75%'));
});

test('V2.13: Weak Knowledge Points classify mastery levels and provide direct practice links', () => {
  const storage = createMemoryStorage();
  const now = new Date('2026-12-27T10:00:00.000Z');

  // 1. 面积：连错 2 题 -> needs-work，带错题突击链接
  for (let i = 0; i < 2; i++) {
    Profile.recordAnswer(storage, {
      question: { id: `area-${i}`, subject: 'math', tag: '面积', prompt: `面积题${i}`, options: ['16', '8'], answer: 0 },
      isCorrect: false, game: 'meteor-quiz', now
    });
  }
  // 2. 古诗：连对 4 题 -> mastered
  for (let i = 0; i < 4; i++) {
    Profile.recordAnswer(storage, {
      question: { id: `poem-${i}`, subject: 'chinese', tag: '古诗', prompt: `古诗${i}`, options: ['A', 'B'], answer: 0 },
      isCorrect: true, game: 'island-adventure', now
    });
  }

  const weakList = Profile.getWeakKnowledgePoints(storage, now);
  assert.equal(weakList[0].tag, '面积');
  assert.equal(weakList[0].masteryLevel, 'needs-work');
  assert.equal(weakList[0].wrongInPool, 2);
  assert.equal(weakList[0].recommendedHref, 'games/meteor-quiz/?mode=wrong');

  const poem = weakList.find(w => w.tag === '古诗');
  assert.equal(poem.masteryLevel, 'mastered');
});

test('V2.13: AI Question Quality Gate catches wrong math arithmetic, duplicates, and malformed options', async () => {
  const storage = createMemoryStorage();
  AIEngine.saveConfig(storage, {
    provider: 'ollama',
    baseUrl: 'http://localhost:11434/v1',
    model: 'qwen2.5:7b',
    apiKey: ''
  });

  // 验证确定性小学四则验算器
  assert.equal(AIEngine.evaluateArithmeticExpression('(12 + 8) × 3'), 60);
  assert.equal(AIEngine.evaluateArithmeticExpression('96 ÷ 8'), 12);

  // 模拟大模型返回 4 题：1 题正确、1 题数学算错、1 题重复、1 题含占位符
  const mixedAiReply = JSON.stringify([
    {
      subject: 'math', tag: '乘法', prompt: '14 × 6 等于多少？',
      options: ['84', '74', '94', '82'], answer: 0, explain: '14×6=84'
    },
    {
      subject: 'math', tag: '乘法', prompt: '15 × 7 等于多少？',
      options: ['95', '105', '115', '85'], answer: 0, explain: 'AI 算错了！15×7 其实是 105'
    },
    {
      subject: 'math', tag: '乘法', prompt: '14 × 6 等于多少？',
      options: ['84', '74', '94', '82'], answer: 0, explain: '重复题目'
    },
    {
      subject: 'math', tag: '测试', prompt: '请计算 TBD 选项A',
      options: ['1', '2', '3', '4'], answer: 0, explain: '占位符'
    }
  ]);

  const fakeFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      model: 'qwen2.5:7b',
      choices: [{ message: { content: mixedAiReply } }]
    })
  });

  const res = await AIEngine.generateQuestions({
    storage,
    grade: '三年级',
    subject: 'math',
    count: 4,
    fetchImpl: fakeFetch,
    rng: () => 0.5
  });

  assert.equal(res.ok, true);
  assert.equal(res.questions.length, 1);
  assert.equal(res.questions[0].prompt, '14 × 6 等于多少？');
  assert.equal(res.qualityReport.totalRaw, 4);
  assert.equal(res.qualityReport.acceptedCount, 1);
  assert.equal(res.qualityReport.rejectedCount, 3);
  assert.ok(res.qualityReport.reasons.some(r => r.includes('验算不符')));
});
