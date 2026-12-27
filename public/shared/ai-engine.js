/* PlayLearn · AI 自动出题引擎（纯前端零后端，直连 OpenAI 兼容接口 + 后台静默补题） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./profile.js'));
  } else {
    root.PlayLearnAI = factory(root.PlayLearnProfile);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
  const AI_CONFIG_KEY = 'playlearn-ai-config-v1';
  const AI_CACHE_KEY = 'playlearn-ai-cache-v1';
  const MAX_CACHED_QUESTIONS = 120;
  const REFILL_THRESHOLD = 4;
  const REFILL_COOLDOWN_MS = 45000;

  const PROVIDERS = [
    {
      id: 'deepseek',
      name: 'DeepSeek（深度求索）',
      baseUrl: 'https://api.deepseek.com/v1',
      model: 'deepseek-chat',
      visionModel: '',
      requiresKey: true,
      note: '文本出题性价比极高；拍照识图请改用通义千问 VL / 智谱 GLM-4V / OpenAI 4o'
    },
    {
      id: 'qwen',
      name: '通义千问（阿里云百炼）',
      baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      model: 'qwen-plus',
      visionModel: 'qwen-vl-plus',
      requiresKey: true,
      note: '支持 qwen-vl-plus 拍照识图，中文语文与小学数学表现优秀'
    },
    {
      id: 'zhipu',
      name: '智谱 GLM',
      baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
      model: 'glm-4-flash',
      visionModel: 'glm-4v-flash',
      requiresKey: true,
      note: '支持 glm-4v-flash 拍照识图，速度快成本低'
    },
    {
      id: 'kimi',
      name: 'Kimi（月之暗面）',
      baseUrl: 'https://api.moonshot.cn/v1',
      model: 'moonshot-v1-8k',
      visionModel: 'moonshot-v1-8k-vision-preview',
      requiresKey: true,
      note: '支持 vision-preview 拍照识图，中文解析详尽'
    },
    {
      id: 'openai',
      name: 'OpenAI',
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o-mini',
      visionModel: 'gpt-4o-mini',
      requiresKey: true,
      note: '原生多模态识图，英语与综合出题表现优异'
    },
    {
      id: 'ollama',
      name: '本地 Ollama（免费离线）',
      baseUrl: 'http://localhost:11434/v1',
      model: 'qwen2.5:7b',
      visionModel: 'qwen2.5vl:7b',
      requiresKey: false,
      note: '零费用本机运行，拍照识图需拉取 qwen2.5vl 或 llava 等视觉模型'
    },
    {
      id: 'custom',
      name: '自定义 OpenAI 兼容接口',
      baseUrl: '',
      model: '',
      visionModel: '',
      requiresKey: false,
      note: '支持任意代理/中转/自建 OpenAI 兼容多模态接口'
    }
  ];

  const SUBJECT_NAMES = {
    chinese: '语文',
    math: '数学',
    english: '英语',
    science: '科学'
  };

  const inFlightSubjects = new Set();
  const lastRefillTime = new Map();

  function getCacheKey(storage) {
    if (Profile && typeof Profile.getScopedStorageKey === 'function') {
      return Profile.getScopedStorageKey(storage, AI_CACHE_KEY);
    }
    return AI_CACHE_KEY;
  }

  function getRefillScopeKey(storage, subject) {
    const pid = Profile && typeof Profile.getActiveProfileId === 'function'
      ? Profile.getActiveProfileId(storage)
      : 'default';
    return `${pid}::${subject}`;
  }

  function safeParse(raw) {
    if (typeof raw !== 'string' || !raw.trim()) return null;
    try {
      return JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }

  function getProviderPreset(id) {
    return PROVIDERS.find(p => p.id === id) || PROVIDERS[0];
  }

  function isLocalUrl(url) {
    return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(String(url || '').trim());
  }

  function loadConfig(storage) {
    const fallback = {
      provider: 'deepseek',
      baseUrl: 'https://api.deepseek.com/v1',
      model: 'deepseek-chat',
      visionModel: '',
      apiKey: '',
      autoRefill: true
    };
    if (!storage || typeof storage.getItem !== 'function') return fallback;
    const saved = safeParse(storage.getItem(AI_CONFIG_KEY));
    if (!saved || typeof saved !== 'object') return fallback;
    return {
      provider: String(saved.provider || 'deepseek'),
      baseUrl: String(saved.baseUrl || '').trim(),
      model: String(saved.model || '').trim(),
      visionModel: String(saved.visionModel || '').trim(),
      apiKey: String(saved.apiKey || '').trim(),
      autoRefill: saved.autoRefill !== false
    };
  }

  function saveConfig(storage, partial) {
    const current = loadConfig(storage);
    const next = {
      provider: String(partial.provider ?? current.provider).trim() || 'custom',
      baseUrl: String(partial.baseUrl ?? current.baseUrl).trim().replace(/\/+$/, ''),
      model: String(partial.model ?? current.model).trim(),
      visionModel: String(partial.visionModel ?? current.visionModel ?? '').trim(),
      apiKey: String(partial.apiKey ?? current.apiKey).trim(),
      autoRefill: partial.autoRefill !== undefined ? Boolean(partial.autoRefill) : current.autoRefill
    };
    let saveOk = true;
    let saveError = null;
    if (storage && typeof storage.setItem === 'function') {
      try {
        storage.setItem(AI_CONFIG_KEY, JSON.stringify(next));
      } catch (err) {
        saveOk = false;
        saveError = `保存 AI 配置失败：${err && err.message ? err.message : '浏览器存储写入受限'}`;
      }
    } else {
      saveOk = false;
      saveError = '当前环境不支持本地存储';
    }
    return Object.assign({}, next, { saveOk, saveError });
  }

  function clearConfig(storage) {
    if (storage && typeof storage.removeItem === 'function') {
      try {
        storage.removeItem(AI_CONFIG_KEY);
      } catch (_) {}
    }
  }

  function isConfigured(storage, overrideCfg) {
    const cfg = overrideCfg || loadConfig(storage);
    if (!cfg.baseUrl || !cfg.model) return false;
    if (!/^https?:\/\//i.test(cfg.baseUrl)) return false;
    const preset = PROVIDERS.find(p => p.id === cfg.provider);
    const needKey = preset ? preset.requiresKey : !isLocalUrl(cfg.baseUrl);
    if (needKey && !cfg.apiKey) return false;
    return true;
  }

  function buildGenerationMessages(opts) {
    const o = opts || {};
    const grade = String(o.grade || '三年级').trim();
    const subject = o.subject || 'all';
    const subjectDesc = subject === 'all'
      ? '语文、数学、英语、科学四个学科均衡分布'
      : `仅「${SUBJECT_NAMES[subject] || subject}」学科`;
    const count = Math.min(25, Math.max(1, Number(o.count) || 10));
    const topic = String(o.topic || '').trim();
    const weakTags = Array.isArray(o.weakTags) ? o.weakTags.filter(Boolean).slice(0, 6) : [];
    const wrongSamples = Array.isArray(o.wrongSamples) ? o.wrongSamples.filter(Boolean).slice(0, 5) : [];
    const existingPrompts = Array.isArray(o.existingPrompts) ? o.existingPrompts.filter(Boolean).slice(-12) : [];

    const system = [
      '你是中国小学 1-6 年级全科教研出题专家，擅长编写有趣、严谨、准确、无错别字的原创单选题。',
      '请严格只输出一个 JSON 数组，不要输出任何开场白、Markdown 标题或额外解释。',
      '每个对象必须包含字段：subject("chinese"|"math"|"english"|"science"), tag(2-6字知识点标签), prompt(清晰题干), options(长度严格为4的字符串数组，且4个选项互不相同，第1项 options[0] 必须是唯一正确答案), answer(固定填0), explain(简明易懂的解题解析), hints(长度为2的字符串数组，由浅入深给孩子提示)。',
      '请确保数学计算结果 100% 准确、英语拼写与语法地道、古诗与科学常识严谨无误。'
    ].join('\n');

    const userLines = [
      `请为小学【${grade}】学生原创生成 ${count} 道单选题。`,
      `学科要求：${subjectDesc}。`
    ];
    if (topic) userLines.push(`考察主题/知识点：${topic}。`);
    if (weakTags.length > 0) {
      userLines.push(`请优先针对以下薄弱知识点加强出题：${weakTags.join('、')}。`);
    }
    if (wrongSamples.length > 0) {
      userLines.push('请参考以下错题，编写「举一反三」的同知识点新变式题（更换数字、语境或例句，不要照抄原题）：');
      wrongSamples.forEach((p, idx) => userLines.push(`${idx + 1}. ${p}`));
    }
    if (existingPrompts.length > 0) {
      userLines.push('避免与以下近期已出题目重复：');
      existingPrompts.forEach(p => userLines.push(`- ${String(p).slice(0, 48)}`));
    }
    userLines.push('再次强调：只输出纯 JSON 数组，确保 options[0] 是正确答案且 4 个选项互不重复。');

    return [
      { role: 'system', content: system },
      { role: 'user', content: userLines.join('\n') }
    ];
  }

  function extractContentFromResponse(data) {
    if (!data || typeof data !== 'object') return '';
    if (Array.isArray(data.choices) && data.choices[0]) {
      const msg = data.choices[0].message || data.choices[0].delta || {};
      if (typeof msg.content === 'string') return msg.content;
      if (typeof data.choices[0].text === 'string') return data.choices[0].text;
    }
    if (typeof data.output_text === 'string') return data.output_text;
    return '';
  }

  async function callChatCompletion({ config, messages, maxTokens = 2400, temperature = 0.85, timeoutMs = 40000, fetchImpl }) {
    const fetcher = fetchImpl || (typeof fetch === 'function' ? fetch : null);
    if (!fetcher) {
      return { ok: false, error: '当前运行环境不支持 fetch 网络请求' };
    }
    if (!isConfigured(null, config)) {
      return { ok: false, error: '请先填写完整的接口地址、模型名称与 API Key' };
    }

    const endpoint = `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`;
    const headers = { 'Content-Type': 'application/json' };
    if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;

    const body = JSON.stringify({
      model: config.model,
      messages,
      temperature,
      max_tokens: maxTokens
    });

    let controller = null;
    let timer = null;
    if (typeof AbortController === 'function' && timeoutMs > 0) {
      controller = new AbortController();
      timer = setTimeout(() => controller.abort(), timeoutMs);
    }

    const start = Date.now();
    try {
      const resp = await fetcher(endpoint, {
        method: 'POST',
        headers,
        body,
        signal: controller ? controller.signal : undefined
      });
      if (!resp.ok) {
        let detail = '';
        try {
          const errText = await resp.text();
          detail = errText.slice(0, 160);
        } catch (_) {}
        return {
          ok: false,
          status: resp.status,
          error: `接口返回 HTTP ${resp.status}${detail ? `：${detail}` : ''}`
        };
      }
      const data = await resp.json();
      const content = extractContentFromResponse(data);
      if (!content.trim()) {
        return { ok: false, error: '大模型返回内容为空，请检查模型名称或配额' };
      }
      return { ok: true, content, latencyMs: Date.now() - start, model: data.model || config.model };
    } catch (err) {
      const msg = err && err.name === 'AbortError'
        ? '请求超时，请检查网络或适当减少单次出题数量'
        : `网络请求失败（可能是跨域 CORS 限制、地址有误或未联网）：${err && err.message ? err.message : String(err)}`;
      return { ok: false, error: msg };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function testConnection(opts) {
    const o = opts || {};
    const config = o.config || loadConfig(o.storage);
    const res = await callChatCompletion({
      config,
      messages: [
        { role: 'system', content: '你是一个连接测试助手。' },
        { role: 'user', content: '请只回复 OK' }
      ],
      maxTokens: 16,
      temperature: 0,
      timeoutMs: o.timeoutMs || 15000,
      fetchImpl: o.fetchImpl
    });
    if (!res.ok) return res;
    return { ok: true, latencyMs: res.latencyMs, model: res.model, reply: res.content.trim().slice(0, 40) };
  }

  // 安全确定性小学四则算术验算器（零 eval，杜绝 AI 算错小学数学题）
  function evaluateArithmeticExpression(rawExpr) {
    const expr = String(rawExpr || '')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/（/g, '(')
      .replace(/）/g, ')')
      .replace(/\s+/g, '');
    if (!expr || !/^[0-9+\-*/().]+$/.test(expr) || !/[+\-*/]/.test(expr)) return null;

    const tokens = [];
    let i = 0;
    while (i < expr.length) {
      const ch = expr[i];
      if ((ch >= '0' && ch <= '9') || ch === '.') {
        let numStr = '';
        while (i < expr.length && ((expr[i] >= '0' && expr[i] <= '9') || expr[i] === '.')) {
          numStr += expr[i++];
        }
        const val = Number(numStr);
        if (!Number.isFinite(val)) return null;
        tokens.push({ type: 'num', value: val });
      } else if ('+-*/()'.includes(ch)) {
        tokens.push({ type: 'op', value: ch });
        i += 1;
      } else {
        return null;
      }
    }

    let pos = 0;
    function parseExpr() {
      let left = parseTerm();
      if (left === null) return null;
      while (pos < tokens.length && tokens[pos].type === 'op' && (tokens[pos].value === '+' || tokens[pos].value === '-')) {
        const op = tokens[pos++].value;
        const right = parseTerm();
        if (right === null) return null;
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }
    function parseTerm() {
      let left = parseFactor();
      if (left === null) return null;
      while (pos < tokens.length && tokens[pos].type === 'op' && (tokens[pos].value === '*' || tokens[pos].value === '/')) {
        const op = tokens[pos++].value;
        const right = parseFactor();
        if (right === null) return null;
        if (op === '/' && Math.abs(right) < 1e-12) return null;
        left = op === '*' ? left * right : left / right;
      }
      return left;
    }
    function parseFactor() {
      if (pos >= tokens.length) return null;
      const tok = tokens[pos];
      if (tok.type === 'num') {
        pos += 1;
        return tok.value;
      }
      if (tok.type === 'op' && tok.value === '(') {
        pos += 1;
        const val = parseExpr();
        if (val === null || pos >= tokens.length || tokens[pos].type !== 'op' || tokens[pos].value !== ')') {
          return null;
        }
        pos += 1;
        return val;
      }
      return null;
    }

    const result = parseExpr();
    if (result === null || pos !== tokens.length || !Number.isFinite(result)) return null;
    return result;
  }

  function extractPureArithmeticFromPrompt(prompt) {
    const cleaned = String(prompt || '')
      .trim()
      .replace(/^(?:请?计算|口算|算一算|求出|求值|下面算式)[：:\s]*/, '');
    const m = cleaned.match(/^([0-9.\s+\-×÷*/()（）]+?)\s*(?:=|等于多少|等于几|的结果是|是多少|等于)\s*[？?]*$/);
    if (!m) return null;
    const expr = m[1].trim();
    if (!/[+\-×÷*/]/.test(expr)) return null;
    return expr;
  }

  function validateGeneratedQuestion(q, opts) {
    const o = opts || {};
    if (!q || typeof q !== 'object') return { ok: false, reason: '题目对象无效' };
    if (!SUBJECT_NAMES[q.subject]) return { ok: false, reason: '学科不在语/数/英/科范围内' };
    if (o.subject && o.subject !== 'all' && q.subject !== o.subject) {
      return { ok: false, reason: '学科与请求不匹配' };
    }

    const prompt = String(q.prompt || '').trim();
    if (prompt.length < 4 || prompt.length > 240) {
      return { ok: false, reason: '题干过短或过长' };
    }
    if (/(?:TBD|待定|选项[ABCD]|正确答案是|答案[:：]\s*[A-D0-9])/i.test(prompt)) {
      return { ok: false, reason: '题干含占位符或泄露答案' };
    }

    if (!Array.isArray(q.options) || q.options.length !== 4) {
      return { ok: false, reason: '选项数量必须严格为 4 项' };
    }
    const normOpts = q.options.map(opt => String(opt || '').trim());
    if (normOpts.some(opt => !opt || opt.length > 80 || /^(?:TBD|无|待定|\.{3,})$/i.test(opt))) {
      return { ok: false, reason: '存在空选项或占位选项' };
    }
    if (new Set(normOpts.map(s => s.toLowerCase())).size !== 4) {
      return { ok: false, reason: '存在重复选项' };
    }
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= normOpts.length) {
      return { ok: false, reason: '正确答案索引越界' };
    }

    // 数学纯算式题目强制确定性验算
    if (q.subject === 'math') {
      const expr = extractPureArithmeticFromPrompt(prompt);
      if (expr) {
        const expected = evaluateArithmeticExpression(expr);
        if (expected !== null) {
          const ansText = normOpts[q.answer].replace(/[,，\s]/g, '');
          const ansNumMatch = ansText.match(/^-?\d+(?:\.\d+)?/);
          if (!ansNumMatch) {
            return { ok: false, reason: '数学算式答案非数值' };
          }
          const ansVal = Number(ansNumMatch[0]);
          if (Math.abs(ansVal - expected) > 1e-6) {
            return { ok: false, reason: `数学算式验算不符（应为 ${expected}，AI 给出 ${ansText}）` };
          }
        }
      }
    }

    const dedupeKey = `${q.subject}::${prompt.replace(/\s+/g, '').toLowerCase()}`;
    if (o.seenKeys && o.seenKeys.has(dedupeKey)) {
      return { ok: false, reason: '与已有题目重复' };
    }
    if (o.seenKeys) o.seenKeys.add(dedupeKey);

    return { ok: true };
  }

  function auditQuestionBatch(questions, opts) {
    const o = opts || {};
    const seenKeys = new Set(
      (Array.isArray(o.existingPrompts) ? o.existingPrompts : [])
        .map(p => `${o.subject && o.subject !== 'all' ? o.subject : '*'}::${String(p || '').replace(/\s+/g, '').toLowerCase()}`)
    );
    const promptOnlySet = new Set(
      (Array.isArray(o.existingPrompts) ? o.existingPrompts : [])
        .map(p => String(p || '').replace(/\s+/g, '').toLowerCase())
    );
    const accepted = [];
    const rejected = [];
    const reasonCounts = {};

    for (const q of Array.isArray(questions) ? questions : []) {
      const normPrompt = String(q && q.prompt ? q.prompt : '').replace(/\s+/g, '').toLowerCase();
      if (normPrompt && promptOnlySet.has(normPrompt)) {
        const reason = '与近期已有题目重复';
        rejected.push({ question: q, reason });
        reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;
        continue;
      }
      const check = validateGeneratedQuestion(q, { subject: o.subject, seenKeys });
      if (check.ok) {
        if (normPrompt) promptOnlySet.add(normPrompt);
        accepted.push(q);
      } else {
        rejected.push({ question: q, reason: check.reason });
        reasonCounts[check.reason] = (reasonCounts[check.reason] || 0) + 1;
      }
    }

    const totalRaw = (Array.isArray(questions) ? questions : []).length;
    return {
      accepted,
      rejected,
      qualityReport: {
        totalRaw,
        acceptedCount: accepted.length,
        rejectedCount: rejected.length,
        passRate: totalRaw > 0 ? Math.round((accepted.length / totalRaw) * 100) : 0,
        reasons: Object.entries(reasonCounts).map(([reason, count]) => `${reason} ×${count}`)
      }
    };
  }

  async function generateQuestions(opts) {
    const o = opts || {};
    const config = o.config || loadConfig(o.storage);
    const messages = buildGenerationMessages(o);
    const res = await callChatCompletion({
      config,
      messages,
      maxTokens: o.maxTokens || 2600,
      temperature: o.temperature ?? 0.85,
      timeoutMs: o.timeoutMs || 45000,
      fetchImpl: o.fetchImpl
    });
    if (!res.ok) return res;

    const parser = Profile && typeof Profile.parseBatchQuestions === 'function'
      ? Profile.parseBatchQuestions
      : null;
    if (!parser) {
      return { ok: false, error: '缺少题库解析模块 PlayLearnProfile' };
    }

    const parsed = parser(res.content, o.rng);
    const audited = auditQuestionBatch(parsed.items, {
      subject: o.subject,
      existingPrompts: o.existingPrompts
    });
    const filtered = audited.accepted.map((q, idx) => Object.assign({}, q, {
      id: `ai-${Date.now().toString(36)}-${idx}-${Math.floor((o.rng ? o.rng() : Math.random()) * 1e5)}`,
      tag: q.tag && q.tag !== '家长出题' ? q.tag : (o.topic ? String(o.topic).slice(0, 12) : 'AI出题'),
      source: 'ai'
    }));

    if (filtered.length === 0) {
      const rejectHint = audited.qualityReport.reasons.length > 0
        ? `（质量门禁拦截：${audited.qualityReport.reasons.join('，')}）`
        : '';
      return {
        ok: false,
        error: `大模型已响应，但未通过质量校验${rejectHint}，请重试或换一个模型。`,
        rawPreview: res.content.slice(0, 200),
        errors: parsed.errors,
        qualityReport: audited.qualityReport
      };
    }

    return {
      ok: true,
      questions: filtered,
      qualityReport: audited.qualityReport,
      latencyMs: res.latencyMs,
      model: res.model,
      errors: parsed.errors
    };
  }

  // V3.5 拍照识图出题：检测模型视觉能力、构造真实多模态请求并复用质量门禁
  const VISION_MODEL_PATTERN = /(?:^|[-_/:.])(?:vl|vision|4o|4\.1|4\.5|4v|4\.5v|gemini|claude-3|claude-4|llava|pixtral|minicpm-v|internvl|qwen2\.5vl|qwen2-vl|qwen-vl|kimi-vl|omni|multimodal|o1|o3|o4)/i;
  const TEXT_ONLY_MODEL_PATTERN = /^(?:deepseek-chat|deepseek-reasoner|deepseek-coder|gpt-3\.5-turbo|qwen-turbo|qwen-plus|qwen-max|glm-4-flash|glm-4-plus|glm-4-air|moonshot-v1-8k|moonshot-v1-32k|moonshot-v1-128k)$/i;

  function checkVisionSupport(storage, overrideCfg) {
    const cfg = overrideCfg || loadConfig(storage);
    if (!cfg.baseUrl || !/^https?:\/\//i.test(cfg.baseUrl)) {
      return {
        supported: false,
        code: 'unconfigured',
        model: '',
        reason: '尚未配置大模型接口。请先在家长中心「共享题库 → ⚙️ 配置大模型接口」填写 Base URL 与 API Key（或本地 Ollama）。'
      };
    }
    const preset = PROVIDERS.find(p => p.id === cfg.provider);
    const needKey = preset ? preset.requiresKey : !isLocalUrl(cfg.baseUrl);
    if (needKey && !cfg.apiKey) {
      return {
        supported: false,
        code: 'unconfigured',
        model: cfg.visionModel || cfg.model || '',
        reason: '缺少 API Key。请先在家长中心配置有效 API Key（仅保存在本机浏览器，不会随备份导出）。'
      };
    }

    const explicitVision = String(cfg.visionModel || '').trim();
    const baseModel = String(cfg.model || '').trim();
    const presetVision = preset && preset.visionModel ? preset.visionModel : '';
    const candidate = explicitVision || (VISION_MODEL_PATTERN.test(baseModel) ? baseModel : (presetVision || baseModel));

    if (!candidate) {
      return {
        supported: false,
        code: 'unconfigured',
        model: '',
        reason: '请填写支持识图的视觉模型名称（如 qwen-vl-plus / glm-4v-flash / gpt-4o-mini / qwen2.5vl:7b）。'
      };
    }

    // 明确已知纯文本模型且用户未单独指定识图模型时，提前拦截并给出清晰指引
    if (!explicitVision && TEXT_ONLY_MODEL_PATTERN.test(candidate)) {
      return {
        supported: false,
        code: 'vision-unsupported',
        model: candidate,
        reason: `当前模型「${candidate}」为纯文本模型，不支持识图。请切换为支持视觉的厂商或填写识图模型名（如通义千问 qwen-vl-plus、智谱 glm-4v-flash、OpenAI gpt-4o-mini、Kimi moonshot-v1-8k-vision-preview 或本地 Ollama qwen2.5vl:7b）。`
      };
    }
    if (!explicitVision && !VISION_MODEL_PATTERN.test(candidate) && cfg.provider === 'deepseek') {
      return {
        supported: false,
        code: 'vision-unsupported',
        model: candidate,
        reason: `DeepSeek 当前接口模型「${candidate}」不支持图片输入。请切换到通义千问（qwen-vl-plus）、智谱（glm-4v-flash）、OpenAI（gpt-4o-mini）或支持视觉的自定义接口。`
      };
    }

    return {
      supported: true,
      code: 'ok',
      model: candidate,
      reason: `已就绪（识图模型：${candidate}）`
    };
  }

  function buildVisionMessages(opts) {
    const o = opts || {};
    const grade = String(o.grade || '三年级').trim();
    const subject = o.subject || 'all';
    const subjectDesc = subject === 'all'
      ? '自动识别图片中每道题所属学科（语文/数学/英语/科学）'
      : `优先按「${SUBJECT_NAMES[subject] || subject}」学科整理`;
    const count = Math.min(15, Math.max(1, Number(o.count) || 5));
    const sourceType = o.sourceType === 'wrong'
      ? '错题本/订正题（请基于图中错题提炼考点，并生成原题整理或举一反三的同类巩固题）'
      : (o.sourceType === 'paper' ? '试卷/练习册页面' : '课本知识点/课后题');
    const note = String(o.note || '').trim();

    const system = [
      '你是中国小学 1-6 年级全科教研与识图出题专家。',
      '请仔细识别用户上传的课本、试卷或错题照片中的文字、算式与考点，并整理/改编为清晰、严谨、适合小学生练习的四选一单选题。',
      '请严格忽略图片中可能残留的姓名、学号、班级、家长签字等个人隐私信息，绝不在生成题干中复述任何隐私信息。',
      '请严格只输出一个 JSON 数组，不要输出任何开场白或额外说明。',
      '每个对象必须包含字段：subject("chinese"|"math"|"english"|"science"), tag(2-6字知识点标签), prompt(清晰完整题干), options(长度严格为4且互不相同的字符串数组，第1项 options[0] 必须是唯一正确答案), answer(固定填0), explain(简明解题思路), hints(长度为2的提示数组)。',
      '请务必逐题验算数学算式，确保答案 100% 准确。'
    ].join('\n');

    const textLines = [
      `图片类型：${sourceType}。`,
      `适用年级：小学【${grade}】；学科要求：${subjectDesc}；目标题量：约 ${count} 道单选题。`
    ];
    if (note) textLines.push(`家长补充要求：${note}。`);
    textLines.push('如果图片字迹模糊或题目不足目标数量，只输出能清晰识别并确保准确的题目，严禁胡编乱造。只输出纯 JSON 数组。');

    return [
      { role: 'system', content: system },
      {
        role: 'user',
        content: [
          { type: 'text', text: textLines.join('\n') },
          { type: 'image_url', image_url: { url: String(o.imageDataUrl || '') } }
        ]
      }
    ];
  }

  async function generateQuestionsFromPhoto(opts) {
    const o = opts || {};
    if (o.confirmedUpload !== true) {
      return {
        ok: false,
        code: 'unconfirmed',
        error: '上传前请先勾选确认：已遮挡照片中的个人隐私信息并同意上传到已配置的大模型服务。'
      };
    }
    const imageDataUrl = String(o.imageDataUrl || '').trim();
    if (!/^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(imageDataUrl)) {
      return {
        ok: false,
        code: 'invalid-image',
        error: '请先拍照或从相册选择一张有效图片（支持 JPG / PNG / WebP）。'
      };
    }

    const baseConfig = o.config || loadConfig(o.storage);
    const support = checkVisionSupport(o.storage, baseConfig);
    if (!support.supported) {
      return {
        ok: false,
        code: support.code,
        error: support.reason
      };
    }

    const effectiveConfig = Object.assign({}, baseConfig, { model: support.model });
    const messages = buildVisionMessages(o);
    const res = await callChatCompletion({
      config: effectiveConfig,
      messages,
      maxTokens: o.maxTokens || 2600,
      temperature: o.temperature ?? 0.4,
      timeoutMs: o.timeoutMs || 55000,
      fetchImpl: o.fetchImpl
    });

    if (!res.ok) {
      const errStr = String(res.error || '');
      if (/(?:image_url|vision|multimodal|not support|unknown variant|invalid.*content|does not exist|model.*not found)/i.test(errStr)) {
        return {
          ok: false,
          code: 'vision-unsupported',
          error: `已配置的模型「${support.model}」不支持识图或接口拒绝了图片输入（${errStr}）。请在家长中心切换支持视觉的模型（如 qwen-vl-plus / glm-4v-flash / gpt-4o-mini）。`
        };
      }
      return res;
    }

    const parser = Profile && typeof Profile.parseBatchQuestions === 'function'
      ? Profile.parseBatchQuestions
      : null;
    if (!parser) {
      return { ok: false, error: '缺少题库解析模块 PlayLearnProfile' };
    }

    const parsed = parser(res.content, o.rng);
    const audited = auditQuestionBatch(parsed.items, {
      subject: o.subject,
      existingPrompts: o.existingPrompts
    });
    const filtered = audited.accepted.map((q, idx) => Object.assign({}, q, {
      id: `photo-${Date.now().toString(36)}-${idx}-${Math.floor((o.rng ? o.rng() : Math.random()) * 1e5)}`,
      tag: q.tag && q.tag !== '家长出题' ? q.tag : '拍照识图',
      source: 'photo-ai'
    }));

    if (filtered.length === 0) {
      const rejectHint = audited.qualityReport.reasons.length > 0
        ? `（质量门禁拦截：${audited.qualityReport.reasons.join('，')}）`
        : '';
      return {
        ok: false,
        code: 'quality-rejected',
        error: `图片已识别，但生成的题目未通过质量审核${rejectHint}，建议拍摄更清晰的局部题目后重试。`,
        rawPreview: res.content.slice(0, 200),
        qualityReport: audited.qualityReport
      };
    }

    return {
      ok: true,
      questions: filtered,
      qualityReport: audited.qualityReport,
      latencyMs: res.latencyMs,
      model: res.model || support.model,
      errors: parsed.errors
    };
  }

  function getCachedQuestions(storage, subject) {
    if (!storage || typeof storage.getItem !== 'function') return [];
    const list = safeParse(storage.getItem(getCacheKey(storage)));
    if (!Array.isArray(list)) return [];
    const valid = list.filter(q => q && q.prompt && Array.isArray(q.options) && q.options.length >= 2);
    if (!subject || subject === 'all') return valid;
    return valid.filter(q => q.subject === subject);
  }

  function appendCachedQuestions(storage, incoming) {
    if (!storage || typeof storage.setItem !== 'function' || !Array.isArray(incoming)) {
      return { total: 0, added: 0, ok: false, error: '当前环境不支持本地存储' };
    }
    const existing = getCachedQuestions(storage);
    const seen = new Set(existing.map(q => `${q.subject}::${String(q.prompt).trim()}`));
    let added = 0;
    const merged = existing.slice();
    for (const q of incoming) {
      if (!q || !q.subject || !q.prompt || !Array.isArray(q.options) || q.options.length < 2) continue;
      const key = `${q.subject}::${String(q.prompt).trim()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(q);
      added += 1;
    }
    const trimmed = merged.length > MAX_CACHED_QUESTIONS
      ? merged.slice(merged.length - MAX_CACHED_QUESTIONS)
      : merged;
    try {
      storage.setItem(getCacheKey(storage), JSON.stringify(trimmed));
      return { total: trimmed.length, added, ok: true, error: null };
    } catch (err) {
      return {
        total: existing.length,
        added: 0,
        ok: false,
        error: `AI 缓存写入失败：${err && err.message ? err.message : '存储空间不足'}`
      };
    }
  }

  function clearCachedQuestions(storage) {
    if (storage && typeof storage.removeItem === 'function') {
      try {
        storage.removeItem(getCacheKey(storage));
        return true;
      } catch (_) {
        return false;
      }
    }
    return false;
  }

  async function maybeAutoRefill(opts) {
    const o = opts || {};
    const storage = o.storage;
    const subject = o.subject;
    if (!storage || !SUBJECT_NAMES[subject]) return { triggered: false, reason: 'invalid-args' };

    const cfg = loadConfig(storage);
    if (!cfg.autoRefill || !isConfigured(storage, cfg)) {
      return { triggered: false, reason: 'disabled-or-unconfigured' };
    }

    const recentSet = new Set(o.recentIds || []);
    const cached = getCachedQuestions(storage, subject);
    const freshCount = cached.filter(q => !recentSet.has(q.id)).length;
    if (freshCount >= (o.threshold ?? REFILL_THRESHOLD)) {
      return { triggered: false, reason: 'sufficient-cache', freshCount };
    }

    const scopeKey = getRefillScopeKey(storage, subject);
    const now = typeof o.now === 'number' ? o.now : Date.now();
    const lastTs = lastRefillTime.get(scopeKey) || 0;
    if (inFlightSubjects.has(scopeKey) || (!o.ignoreCooldown && now - lastTs < REFILL_COOLDOWN_MS)) {
      return { triggered: false, reason: 'cooldown-or-inflight' };
    }

    inFlightSubjects.add(scopeKey);
    lastRefillTime.set(scopeKey, now);
    try {
      const gradeNames = ['', '一年级', '二年级', '三年级', '四年级', '五年级', '六年级'];
      const gradeLabel = typeof o.grade === 'number' ? (gradeNames[o.grade] || '三年级') : (o.grade || '三年级');
      const res = await generateQuestions({
        config: cfg,
        grade: gradeLabel,
        subject,
        count: o.count || 8,
        weakTags: o.weakTags || [],
        existingPrompts: cached.slice(-10).map(q => q.prompt),
        fetchImpl: o.fetchImpl,
        rng: o.rng
      });
      if (!res.ok) return { triggered: true, ok: false, error: res.error };
      const saved = appendCachedQuestions(storage, res.questions);
      if (!saved.ok) return { triggered: true, ok: false, error: saved.error };
      return { triggered: true, ok: true, added: saved.added, total: saved.total };
    } finally {
      inFlightSubjects.delete(scopeKey);
    }
  }

  return {
    AI_CONFIG_KEY,
    AI_CACHE_KEY,
    PROVIDERS,
    getProviderPreset,
    loadConfig,
    saveConfig,
    clearConfig,
    isConfigured,
    buildGenerationMessages,
    buildVisionMessages,
    checkVisionSupport,
    evaluateArithmeticExpression,
    validateGeneratedQuestion,
    auditQuestionBatch,
    testConnection,
    callChatCompletion,
    generateQuestions,
    generateQuestionsFromPhoto,
    getCachedQuestions,
    appendCachedQuestions,
    clearCachedQuestions,
    maybeAutoRefill
  };
});
