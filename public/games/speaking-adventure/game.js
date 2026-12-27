/* PlayLearn V4.2 · AI 英语口语冒险引擎（复用词库与 AI 配置 / 5大环球旅行情景 / 本地跟读与家长语音授权边界） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const AIEngine = require('../../shared/ai-engine.js');
    const Words = require('../word-duel/words.js');
    module.exports = factory(Profile, AIEngine, Words);
  } else {
    const api = factory(root.PlayLearnProfile, root.PlayLearnAI, root.WordDuelWords);
    root.SpeakingAdventureEngine = api.SpeakingAdventureEngine;
    root.SpeakingAdventureData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, AIEngine, Words) {
  const SAVE_KEY = 'playlearn-speaking-save-v1';

  const SCENES = [
    {
      id: 'restaurant',
      name: '美食餐厅',
      city: '伦敦 · London',
      icon: '🍽️',
      npcName: 'Chef Oliver',
      npcEmoji: '👨‍🍳',
      turns: [
        { npc: 'Welcome! What would you like to eat today?', zh: '欢迎光临！你今天想吃点什么？', target: 'I would like some noodles and juice please', keyWords: ['noodles', 'juice', 'please'], hint: '礼貌点餐：I would like some noodles and juice, please.' },
        { npc: 'Sure! Would you like an apple or a cake for dessert?', zh: '好的！甜点想要苹果还是蛋糕？', target: 'I would like a sweet apple thank you', keyWords: ['apple', 'thank'], hint: '选择并致谢：I would like a sweet apple, thank you!' },
        { npc: 'Here is your food. How is it?', zh: '你的餐点来了，味道怎么样？', target: 'It is very delicious thank you very much', keyWords: ['delicious', 'thank'], hint: '夸赞美食：It is very delicious, thank you very much!' }
      ]
    },
    {
      id: 'supermarket',
      name: '阳光超市',
      city: '悉尼 · Sydney',
      icon: '🛒',
      npcName: 'Clerk Mia',
      npcEmoji: '🧑‍💼',
      turns: [
        { npc: 'Hello! Can I help you find something?', zh: '你好！需要我帮你找什么东西吗？', target: 'Excuse me where is the milk and bread', keyWords: ['where', 'milk', 'bread'], hint: '询问商品位置：Excuse me, where is the milk and bread?' },
        { npc: 'Over there! How much is this banana?', zh: '在那边！也可以问问价格哦：这串香蕉多少钱？', target: 'How much are these yellow bananas', keyWords: ['how', 'much', 'bananas'], hint: '询问价格：How much are these yellow bananas?' },
        { npc: 'They are three dollars. Here is your bag!', zh: '三美元，这是你的购物袋！', target: 'Here is the money have a nice day', keyWords: ['money', 'nice', 'day'], hint: '付款告别：Here is the money. Have a nice day!' }
      ]
    },
    {
      id: 'airport',
      name: '国际机场',
      city: '纽约 · New York',
      icon: '✈️',
      npcName: 'Officer Leo',
      npcEmoji: '🧑‍✈️',
      turns: [
        { npc: 'Good morning! Where are you flying today?', zh: '早上好！你今天准备飞去哪里？', target: 'Good morning I am flying to Beijing', keyWords: ['morning', 'flying', 'beijing'], hint: '说明目的地：Good morning! I am flying to Beijing.' },
        { npc: 'May I see your boarding pass and passport?', zh: '我可以看一下你的登机牌和护照吗？', target: 'Sure here is my passport and ticket', keyWords: ['here', 'passport', 'ticket'], hint: '递交证件：Sure, here is my passport and ticket.' },
        { npc: 'Your gate is B5. Have a safe flight!', zh: '你的登机口是 B5，祝你旅途平安！', target: 'Thank you where is gate five', keyWords: ['thank', 'where', 'gate'], hint: '礼貌确认登机口：Thank you! Where is Gate Five?' }
      ]
    },
    {
      id: 'school',
      name: '友好校园',
      city: '多伦多 · Toronto',
      icon: '🏫',
      npcName: 'Classmate Emma',
      npcEmoji: '👧',
      turns: [
        { npc: 'Hi! Welcome to our school. What is your name?', zh: '嗨！欢迎来到我们学校，你叫什么名字？', target: 'Nice to meet you my favorite subject is science', keyWords: ['nice', 'meet', 'science'], hint: '自我介绍：Nice to meet you! My favorite subject is science.' },
        { npc: 'Cool! Do you want to go to the library after class?', zh: '太酷了！下课后你想去图书馆吗？', target: 'Yes let us read English books together', keyWords: ['yes', 'read', 'books', 'together'], hint: '回应邀请：Yes, let us read English books together!' },
        { npc: 'Great! See you on the playground!', zh: '太棒了！操场见！', target: 'See you later my new friend', keyWords: ['see', 'later', 'friend'], hint: '道别：See you later, my new friend!' }
      ]
    },
    {
      id: 'hospital',
      name: '温暖诊所',
      city: '东京 · Tokyo',
      icon: '🏥',
      npcName: 'Doctor Ken',
      npcEmoji: '👨‍⚕️',
      turns: [
        { npc: 'Hello little traveler. What is the matter?', zh: '你好小旅行家，哪里不舒服吗？', target: 'I have a small cold and a cough', keyWords: ['cold', 'cough'], hint: '表达症状：I have a small cold and a cough.' },
        { npc: 'Drink warm water and take a good rest.', zh: '多喝温水，好好休息哦。', target: 'Thank you doctor I will drink more water', keyWords: ['thank', 'doctor', 'water'], hint: '回应医嘱：Thank you, doctor. I will drink more water.' },
        { npc: 'You will feel better soon! Take care!', zh: '你很快就会好起来的，保重身体！', target: 'Thank you goodbye and stay healthy', keyWords: ['thank', 'goodbye', 'healthy'], hint: '道谢告别：Thank you! Goodbye and stay healthy!' }
      ]
    }
  ];

  function tokenize(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z'\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  }

  /**
   * 检测浏览器 Web Speech API 是否支持强制本机端侧识别（processLocally = true）
   */
  function detectSpeechRecognitionCapability(SpeechRecognitionCtor) {
    if (typeof SpeechRecognitionCtor !== 'function') {
      return { supported: false, supportsProcessLocally: false, hasAvailableCheck: false };
    }
    const proto = SpeechRecognitionCtor.prototype;
    const supportsProcessLocally = Boolean(
      (proto && 'processLocally' in proto) ||
      SpeechRecognitionCtor.supportsProcessLocally === true
    );
    const hasAvailableCheck = typeof SpeechRecognitionCtor.available === 'function';
    return { supported: true, supportsProcessLocally, hasAvailableCheck };
  }

  async function checkLocalSpeechAvailability(SpeechRecognitionCtor, lang) {
    const cap = detectSpeechRecognitionCapability(SpeechRecognitionCtor);
    if (!cap.supported) return { supported: false, localReady: false, reason: 'no-api' };
    if (!cap.supportsProcessLocally) return { supported: true, localReady: false, reason: 'no-processLocally' };
    if (cap.hasAvailableCheck) {
      try {
        const status = await SpeechRecognitionCtor.available({ langs: [lang || 'en-US'], processLocally: true });
        if (status === 'available') {
          return { supported: true, localReady: true, status };
        }
        return { supported: true, localReady: false, status: String(status || 'unavailable'), reason: 'local-pack-unavailable' };
      } catch (_) {
        return { supported: true, localReady: false, reason: 'available-check-failed' };
      }
    }
    return { supported: true, localReady: true, status: 'property-supported' };
  }

  /**
   * 诚实透明的口语/跟读评估：
   * - 绝不把纯文字匹配冒充「声学发音评分」！
   * - 明确区分 inputMode:
   *   1) 'local-speech-recognition': 浏览器端侧本地识别（processLocally=true）转写匹配参考
   *   2) 'cloud-speech-recognition' / 'speech-recognition': 经家长单独授权的浏览器语音识别转写匹配参考
   *   3) 'text-practice': 键盘文字输入练习（仅评估词汇覆盖与句型完整度，明确标注非发音评分）
   */
  function evaluateUtterance({ target, spoken, keyWords = [], inputMode = 'text-practice', confidence = null, audioMetrics = null }) {
    const targetTokens = tokenize(target);
    const spokenTokens = tokenize(spoken);
    const spokenSet = new Set(spokenTokens);

    const matchedWords = [];
    const missedWords = [];
    for (const w of targetTokens) {
      if (spokenSet.has(w)) matchedWords.push(w);
      else missedWords.push(w);
    }

    const coverageRatio = targetTokens.length > 0 ? matchedWords.length / targetTokens.length : 0;
    const keyMatched = keyWords.filter(kw => spokenSet.has(String(kw).toLowerCase())).length;
    const keyRatio = keyWords.length > 0 ? keyMatched / keyWords.length : coverageRatio;

    const textScore = Math.round((coverageRatio * 0.65 + keyRatio * 0.35) * 100);
    const isLocalAsr = inputMode === 'local-speech-recognition';
    const isCloudAsr = inputMode === 'cloud-speech-recognition' || inputMode === 'speech-recognition';
    const isVoiceRecognition = isLocalAsr || isCloudAsr;
    const hasConfidence = isVoiceRecognition && typeof confidence === 'number' && confidence > 0 && confidence <= 1;
    const hasAcousticSignal = isVoiceRecognition && audioMetrics && Number(audioMetrics.durationMs) >= 300;

    let finalScore = textScore;
    if (hasConfidence) {
      finalScore = Math.round(textScore * 0.7 + confidence * 100 * 0.3);
    }
    finalScore = Math.max(0, Math.min(100, finalScore));

    const stars = finalScore >= 85 ? 3 : (finalScore >= 60 ? 2 : (finalScore >= 30 ? 1 : 0));
    const assessmentKind = isLocalAsr
      ? 'local-asr-reference'
      : (isCloudAsr ? 'cloud-asr-reference' : 'text-expression-only');
    const honestyNotice = isLocalAsr
      ? '说明：本分数为「端侧本地语音识别（processLocally=true）转写匹配参考」，非专业声学音素级发音评分。'
      : (isCloudAsr
          ? '说明：本分数为「经家长单独授权的浏览器联网语音识别转写匹配参考」，非专业声学音素级发音评分。'
          : '说明：当前为键盘文字练习模式，仅评分英文词汇与句型表达，不代表真实口语发音评分。');

    const tips = [];
    if (missedWords.length > 0) {
      tips.push(`建议重点补练以下关键词：${Array.from(new Set(missedWords)).slice(0, 5).join(', ')}`);
    } else {
      tips.push('目标句子关键词已全部覆盖，表达很完整！');
    }
    if (hasAcousticSignal) {
      tips.push(`检测到语音时长 ${(audioMetrics.durationMs / 1000).toFixed(1)} 秒（PlayLearn 不会保存任何录音文件）。`);
    }

    return {
      score: finalScore,
      stars,
      passed: finalScore >= 60,
      assessmentKind,
      isPronunciationScore: false, // 明确诚实标志：不冒充专业声学音素评分
      honestyNotice,
      matchedWords: Array.from(new Set(matchedWords)),
      missedWords: Array.from(new Set(missedWords)),
      tips
    };
  }

  class SpeakingAdventureEngine {
    constructor(opts) {
      const o = opts || {};
      this.rng = o.rng || Math.random;
      this.storage = o.storage !== undefined
        ? o.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.record = this.loadRecord();
      this.activeScene = null;
      this.activeWord = null;
      this.seq = 0;
    }

    getStorageKey() {
      return Profile.getScopedStorageKey(this.storage, SAVE_KEY);
    }

    loadRecord() {
      const fallback = { sessions: 0, wordsPracticed: 0, bestScore: 0 };
      if (!this.storage || typeof this.storage.getItem !== 'function') return fallback;
      try {
        const raw = JSON.parse(this.storage.getItem(this.getStorageKey()) || 'null');
        if (raw && typeof raw === 'object') {
          return {
            sessions: Math.max(0, Number(raw.sessions) || 0),
            wordsPracticed: Math.max(0, Number(raw.wordsPracticed) || 0),
            bestScore: Math.max(0, Number(raw.bestScore) || 0)
          };
        }
      } catch (_) {}
      return fallback;
    }

    saveRecord() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return false;
      try {
        this.storage.setItem(this.getStorageKey(), JSON.stringify(this.record));
        return true;
      } catch (_) {
        return false;
      }
    }

    getParentVoiceConsent(now) {
      const p = Profile.loadProfile(this.storage, now);
      return Boolean(p.speakingProgress && p.speakingProgress.parentVoiceUploadConsent);
    }

    setParentVoiceConsent(allowed, now) {
      const p = Profile.loadProfile(this.storage, now);
      p.speakingProgress = p.speakingProgress || Profile.createEmptySpeakingProgress();
      p.speakingProgress.parentVoiceUploadConsent = Boolean(allowed);
      const saved = Profile.saveProfile(this.storage, p);
      return { ok: saved.ok, parentVoiceUploadConsent: p.speakingProgress.parentVoiceUploadConsent };
    }

    // 独立授权：允许浏览器可能联网的云端语音识别（与「发送识别文本给 AI 模型」严格分离，绝不混用）
    getParentCloudSpeechConsent(now) {
      const p = Profile.loadProfile(this.storage, now);
      return Boolean(p.speakingProgress && p.speakingProgress.parentCloudSpeechConsent);
    }

    setParentCloudSpeechConsent(allowed, now) {
      const p = Profile.loadProfile(this.storage, now);
      p.speakingProgress = p.speakingProgress || Profile.createEmptySpeakingProgress();
      p.speakingProgress.parentCloudSpeechConsent = Boolean(allowed);
      const saved = Profile.saveProfile(this.storage, p);
      return { ok: saved.ok, parentCloudSpeechConsent: p.speakingProgress.parentCloudSpeechConsent };
    }

    /**
     * 安全创建语音识别会话：
     * 1. 默认仅使用可明确强制本机处理的 SpeechRecognition（processLocally = true 且本地语言包可用）。
     * 2. 若浏览器不支持强制本机处理，未经家长单独勾选 parentCloudSpeechConsent，绝不实例化或启动可能联网的识别！
     */
    async prepareSpeechRecognition({ SpeechRecognitionCtor, lang = 'en-US', now } = {}) {
      const avail = await checkLocalSpeechAvailability(SpeechRecognitionCtor, lang);
      if (!avail.supported) {
        return {
          ok: false,
          mode: 'none',
          error: '当前浏览器不支持语音识别，请使用「🔊 听示范朗读」离线跟读与键盘文字练习。'
        };
      }
      if (avail.localReady) {
        const rec = new SpeechRecognitionCtor();
        rec.lang = lang;
        rec.processLocally = true;
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        if (rec.processLocally !== true) {
          return {
            ok: false,
            blockedByCloudSpeechConsent: true,
            mode: 'cloud-blocked',
            error: '浏览器未确认开启强制本地识别（processLocally=true），已阻止可能联网的语音识别。'
          };
        }
        return { ok: true, mode: 'local-on-device', inputMode: 'local-speech-recognition', recognition: rec };
      }

      // 不支持 processLocally=true：必须由家长单独明确同意「浏览器联网语音识别」，绝不能用 AI 文本授权代替！
      if (!this.getParentCloudSpeechConsent(now)) {
        return {
          ok: false,
          blockedByCloudSpeechConsent: true,
          mode: 'cloud-blocked',
          error: '当前浏览器不支持强制本地语音识别（processLocally=true），直接启动可能将儿童语音发送至浏览器云端。未经家长单独勾选同意「浏览器联网语音识别」，系统已阻止启动；可继续使用离线示范跟读与键盘文字练习。'
        };
      }

      const rec = new SpeechRecognitionCtor();
      rec.lang = lang;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      return { ok: true, mode: 'cloud-consented', inputMode: 'cloud-speech-recognition', recognition: rec };
    }

    getState(now) {
      const p = Profile.loadProfile(this.storage, now);
      const sp = p.speakingProgress || Profile.createEmptySpeakingProgress();
      const aiReady = Boolean(AIEngine && typeof AIEngine.isConfigured === 'function' && AIEngine.isConfigured(this.storage));
      return {
        scenes: SCENES.map(s => ({
          ...s,
          cleared: Boolean(sp.scenesCleared && sp.scenesCleared[s.id]),
          stars: sp.scenesCleared && sp.scenesCleared[s.id] ? sp.scenesCleared[s.id].stars : 0,
          bestScore: sp.scenesCleared && sp.scenesCleared[s.id] ? sp.scenesCleared[s.id].bestScore : 0
        })),
        totalSessions: sp.totalSessions || 0,
        totalStars: sp.totalStars || 0,
        parentVoiceUploadConsent: Boolean(sp.parentVoiceUploadConsent),
        parentCloudSpeechConsent: Boolean(sp.parentCloudSpeechConsent),
        aiConfigured: aiReady,
        activeScene: this.activeScene,
        activeWord: this.activeWord,
        wordBankCount: Words && Array.isArray(Words.WORD_BANK) ? Words.WORD_BANK.length : 0
      };
    }

    pickReadAloudWord(tier) {
      const list = Words && Array.isArray(Words.WORD_BANK) ? Words.WORD_BANK : [{ word: 'apple', zh: '苹果', tier: 1, theme: '水果' }];
      const pool = tier ? list.filter(w => w.tier === Number(tier)) : list;
      const src = pool.length > 0 ? pool : list;
      const picked = src[Math.floor(this.rng() * src.length)];
      this.activeWord = {
        word: picked.word,
        zh: picked.zh,
        theme: picked.theme || '词汇',
        sentence: `I like the ${picked.word}.`
      };
      return this.activeWord;
    }

    startScene(sceneId) {
      const def = SCENES.find(s => s.id === sceneId) || SCENES[0];
      this.activeScene = {
        scene: def,
        turnIndex: 0,
        scores: [],
        transcripts: [],
        finished: false
      };
      return { ok: true, activeScene: this.activeScene, turn: def.turns[0] };
    }

    submitSceneTurn({ spoken, inputMode = 'text-practice', confidence = null, audioMetrics = null, now } = {}) {
      if (!this.activeScene || this.activeScene.finished) {
        return { ok: false, reason: '请先选择一个环球旅行情景关卡！' };
      }
      const turn = this.activeScene.scene.turns[this.activeScene.turnIndex];
      const evalRes = evaluateUtterance({
        target: turn.target,
        spoken,
        keyWords: turn.keyWords,
        inputMode,
        confidence,
        audioMetrics
      });

      this.activeScene.scores.push(evalRes.score);
      this.activeScene.transcripts.push({
        npc: turn.npc,
        user: String(spoken || '').trim(),
        score: evalRes.score,
        assessmentKind: evalRes.assessmentKind
      });

      this.seq += 1;
      Profile.recordAnswer(this.storage, {
        question: {
          id: `spk-${this.activeScene.scene.id}-${this.activeScene.turnIndex}`,
          subject: 'english',
          tag: `口语·${this.activeScene.scene.name}`,
          prompt: `情景对话：${turn.npc}`,
          options: [turn.target, 'Not matched'],
          answer: 0,
          explain: turn.hint
        },
        isCorrect: evalRes.passed,
        isFirstAttempt: true,
        rewardId: `speaking:${Date.now()}:${this.seq}`,
        game: 'speaking-adventure',
        now
      });

      this.activeScene.turnIndex += 1;
      const finished = this.activeScene.turnIndex >= this.activeScene.scene.turns.length;
      let sceneSummary = null;
      if (finished) {
        this.activeScene.finished = true;
        const avg = Math.round(this.activeScene.scores.reduce((a, b) => a + b, 0) / Math.max(1, this.activeScene.scores.length));
        const stars = avg >= 85 ? 3 : (avg >= 60 ? 2 : 1);
        const profile = Profile.loadProfile(this.storage, now);
        const sp = profile.speakingProgress || Profile.createEmptySpeakingProgress();
        profile.speakingProgress = sp;
        sp.totalSessions += 1;
        const prev = sp.scenesCleared[this.activeScene.scene.id];
        const prevStars = prev ? prev.stars : 0;
        sp.scenesCleared[this.activeScene.scene.id] = {
          stars: Math.max(prevStars, stars),
          bestScore: Math.max(prev ? prev.bestScore : 0, avg),
          clears: (prev ? prev.clears : 0) + 1
        };
        sp.totalStars = Object.values(sp.scenesCleared).reduce((sum, x) => sum + (x.stars || 0), 0);
        Profile.saveProfile(this.storage, profile);
        this.record.sessions += 1;
        this.record.bestScore = Math.max(this.record.bestScore, avg);
        this.saveRecord();
        sceneSummary = { avgScore: avg, stars, sceneName: this.activeScene.scene.name };
      }

      return {
        ok: true,
        evaluation: evalRes,
        finished,
        sceneSummary,
        nextTurn: finished ? null : this.activeScene.scene.turns[this.activeScene.turnIndex]
      };
    }

    /**
     * 可选 AI 情景对话扩展反馈：
     * - 严格校验家长明确授权 parentVoiceUploadConsent === true，未经授权绝不上传语音或对话文本！
     * - 未配置大模型或未授权时，优雅返回本地情景辅导回复。
     */
    async requestAiCoachFeedback({ spoken, target, sceneName, isVoiceDerived = false, fetchImpl, now } = {}) {
      if (isVoiceDerived && !this.getParentVoiceConsent(now)) {
        return {
          ok: false,
          blockedByConsent: true,
          error: '语音内容上传需先由家长明确勾选授权同意！未授权前仅在本地完成练习。'
        };
      }
      if (!AIEngine || !AIEngine.isConfigured(this.storage)) {
        const localEval = evaluateUtterance({ target, spoken, inputMode: isVoiceDerived ? 'speech-recognition' : 'text-practice' });
        return {
          ok: true,
          source: 'local-fallback',
          reply: `【本地情景助教】在「${sceneName || '环球旅行'}」中，你可以这样流畅表达：“${target}”。${localEval.tips[0]}`
        };
      }
      const cfg = AIEngine.loadConfig(this.storage);
      const res = await AIEngine.callChatCompletion({
        config: cfg,
        messages: [
          {
            role: 'system',
            content: '你是温和鼓励中国小学生的英语口语旅行伙伴。请用 2 句简短中文 + 1 句自然英文回应孩子在情景对话中的表达，并给出温柔的改进建议。注意：不要声称听到了声学发音细节，仅就文字表达和用词给建议。'
          },
          {
            role: 'user',
            content: `场景：${sceneName}\n参考目标句：${target}\n孩子表达文本：${spoken}`
          }
        ],
        maxTokens: 200,
        temperature: 0.7,
        fetchImpl
      });
      if (!res.ok) {
        return {
          ok: true,
          source: 'local-fallback',
          reply: `（云端助教暂不可用：${res.error}）本地建议：多朗读几遍 “${target}” 会越来越顺口！`
        };
      }
      return { ok: true, source: 'ai', reply: res.content.trim() };
    }
  }

  return {
    SAVE_KEY,
    SCENES,
    detectSpeechRecognitionCapability,
    checkLocalSpeechAvailability,
    evaluateUtterance,
    SpeakingAdventureEngine
  };
});
