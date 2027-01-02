/* PlayLearn V4.5 · AI 私人学习教练引擎（基于真实错题与学情生成每日计划 / 苏格拉底引导式讲题 / 无模型本地可用方案） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const AIEngine = require('../../shared/ai-engine.js');
    module.exports = factory(Profile, AIEngine);
  } else {
    const api = factory(root.PlayLearnProfile, root.PlayLearnAI);
    root.AICoachEngine = api.AICoachEngine;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, AIEngine) {
  const SUBJECT_GAME_HREF = {
    chinese: '../poetry-jianghu/',
    math: '../math-td/',
    english: '../speaking-adventure/',
    science: '../science-lab/'
  };

  function formatDateKey(now) {
    const d = now instanceof Date ? now : new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function buildLocalDailyPlan(storage, now) {
    const summary = Profile.getSummary(storage, now);
    const dueWrong = Profile.getDueWrongPool(storage, null, now);
    const allWrong = Profile.getWrongPool(storage, null, now);
    const weakPoints = Profile.getWeakKnowledgePoints(storage, now);
    const weekly = Profile.getWeeklyReport(storage, now);

    const steps = [];

    // 步骤 1：间隔复习到期错题
    if (dueWrong.length > 0) {
      const sample = dueWrong[0];
      steps.push({
        id: 'step-wrong',
        icon: '🧹',
        minutes: 5,
        title: `先攻克 ${Math.min(3, dueWrong.length)} 道到期错题`,
        reason: `当前错题本有 ${dueWrong.length} 道到期题（例如：${Profile.SUBJECT_LABELS[sample.subject] || sample.subject}·${sample.tag}），趁记忆黄金期复查最有效。`,
        href: '../meteor-quiz/?mode=wrong',
        actionLabel: '去错题突击 →'
      });
    } else if (allWrong.length > 0) {
      steps.push({
        id: 'step-wrong',
        icon: '📝',
        minutes: 4,
        title: '用下方「引导式讲题」精读 1 道历史错题',
        reason: `错题本共有 ${allWrong.length} 道题，提前巩固思路可以大幅提升首次正确率。`,
        href: '#socratic-section',
        actionLabel: '开始引导讲题 ↓'
      });
    } else {
      steps.push({
        id: 'step-wrong',
        icon: '✨',
        minutes: 4,
        title: '热身 5 题激活大脑',
        reason: '目前错题本已清空！来一局快速热身保持手感吧。',
        href: '../meteor-quiz/',
        actionLabel: '开启知识流星雨 →'
      });
    }

    // 步骤 2：最薄弱知识点定向突破
    if (weakPoints.length > 0) {
      const top = weakPoints[0];
      steps.push({
        id: 'step-weak',
        icon: '🎯',
        minutes: 8,
        title: `重点巩固「${top.subjectLabel} · ${top.tag}」`,
        reason: `该知识点当前首次正确率为 ${top.firstTryRate}%（${top.firstTryCorrect}/${top.firstTryTotal}），属于优先提升项。`,
        href: SUBJECT_GAME_HREF[top.subject] || `../meteor-quiz/?subject=${top.subject}`,
        actionLabel: `前往${top.subjectLabel}专项 →`
      });
    } else {
      // 选累计题量最少的学科均衡补齐
      const least = ['chinese', 'math', 'english', 'science']
        .map(s => ({ s, total: (summary.subjects?.[s]?.total) || 0 }))
        .sort((a, b) => a.total - b.total)[0];
      const label = Profile.SUBJECT_LABELS[least.s];
      steps.push({
        id: 'step-weak',
        icon: '📚',
        minutes: 8,
        title: `学科均衡补充：${label}实战练习`,
        reason: `近期${label}练习量相对最少（累计 ${least.total} 题），建议今天优先补齐。`,
        href: SUBJECT_GAME_HREF[least.s] || '../island-adventure/',
        actionLabel: `去练${label} →`
      });
    }

    // 步骤 3：跨学科兴趣探索与复习收尾
    const remaining = Math.max(0, summary.dailyGoal - summary.dailyTotal);
    steps.push({
      id: 'step-goal',
      icon: '🚀',
      minutes: 6,
      title: remaining > 0 ? `完成今日剩余 ${remaining} 道有效答题目标` : '今日目标已达标！自由探索科学实验或精灵进化',
      reason: `近 7 天有效答题 ${weekly.effectiveTotal} 题，首次正确率 ${weekly.firstTryRate !== null ? weekly.firstTryRate + '%' : '待建立'}。`,
      href: remaining > 0 ? '../adventure-world/' : '../science-lab/',
      actionLabel: remaining > 0 ? '去冒险大世界 →' : '去科学实验室 →'
    });

    const headline = weakPoints.length > 0
      ? `今天重点突破「${weakPoints[0].subjectLabel}·${weakPoints[0].tag}」，再消灭 ${dueWrong.length} 道到期错题！`
      : `今天保持全科均衡节奏，目标完成 ${summary.dailyGoal} 道独立有效答题！`;

    return {
      date: formatDateKey(now),
      source: 'local-coach',
      headline,
      estimatedMinutes: steps.reduce((sum, s) => sum + s.minutes, 0),
      metrics: {
        dailyTotal: summary.dailyTotal,
        dailyGoal: summary.dailyGoal,
        dueWrongCount: dueWrong.length,
        weakCount: weakPoints.length,
        weeklyFirstTryRate: weekly.firstTryRate
      },
      steps
    };
  }

  function analyzeErrorCause(question, profile) {
    const q = question || {};
    const tag = String(q.tag || '综合');
    const subj = q.subject || 'math';
    const tagStat = profile?.tagStats?.[`${subj}::${tag}`];
    const recent = tagStat?.recentResults || [];
    const recentRate = recent.length ? Math.round((recent.filter(Boolean).length / recent.length) * 100) : null;
    const telemetry = (profile?.answerTelemetry || []).filter(e => e.subject === subj && e.tag === tag);
    const speeds = telemetry.map(e => e.responseMs).filter(v => Number.isFinite(v) && v > 0);
    const avgSec = speeds.length ? Math.round(speeds.reduce((a, b) => a + b, 0) / speeds.length / 100) / 10 : null;

    let category = '概念与审题巩固';
    let cause = `「${tag}」题型仍处于巩固阶段，建议放慢圈画题干关键词的速度。`;
    let tip = '先口述题目问什么，再用排除法检查干扰项。';
    if (/时间|钟表|计时/.test(tag)) {
      category = '时间 60 进制进退位';
      cause = '时间不是 10 进制而是 60 进制，容易把 1 小时误算成 100 分钟或忘记分钟满 60 进 1。';
      tip = '画一条时间轴：先凑满整点，再加剩下的分钟。';
    } else if (/加减|口算|找零|利润/.test(tag)) {
      category = '数位对齐与进退位';
      cause = '多位数加减或元角分计算时，容易漏掉进位 1 或退位借 1。';
      tip = '做完后立刻用逆运算验算（加法用减法验，减法用加法验）。';
    } else if (/乘|除|倍数|综合/.test(tag)) {
      category = '运算顺序或倍数关系';
      cause = '混合运算中容易先算加减忘记先算乘除，或倍数应用题漏加“本身 1 份”。';
      tip = '遇到“一共多少”先画线段图：1 份 + 几份 = 总份数。';
    } else if (/测量|单位|质量|周长|面积/.test(tag)) {
      category = '单位倍率或几何公式混淆';
      cause = '1千米=1000米、1分米=10厘米等倍率记混，或把周长和面积公式用反。';
      tip = '先统一单位再计算；周长绕一圈求和，面积铺格子求积。';
    } else if (/分数|小数/.test(tag)) {
      category = '分数含义或小数点对齐';
      cause = '同分母分数相加时容易误把分母也相加，或小数点未对齐。';
      tip = '分母代表平均分成的总份数，同分母加减分母永远不变。';
    } else if (subj === 'chinese') {
      category = '语境理解与关键字辨析';
      cause = '容易只看字面而忽略古诗季节画面、成语典故或主谓搭配。';
      tip = '把句子轻声读一遍，结合画面想象词义是否自然贴切。';
    } else if (subj === 'english') {
      category = '词义记忆与拼读混淆';
      cause = '形近词或字母顺序容易记混，需要结合发音分音节记忆。';
      tip = '先朗读 2 遍，按音节拆分拼写再核对首尾字母。';
    } else if (subj === 'science') {
      category = '实验原理与因果推理';
      cause = '生活直觉与科学规律产生偏差（如热空气上升、磁铁同极相斥）。';
      tip = '回想实验里的变量变化，找出真正引起结果的物理/自然原因。';
    }

    if (avgSec !== null && avgSec < 3.5) {
      cause += `（监测到本题型平均作答仅 ${avgSec} 秒，可能存在抢答粗心倾向。）`;
    } else if (avgSec !== null && avgSec > 14) {
      cause += `（本题型平均耗时 ${avgSec} 秒，说明思路提取还不够熟练。）`;
    }
    return {
      category,
      cause,
      tip,
      recentRate,
      avgSec
    };
  }

  function buildPersonalizedExplanation(question, profile) {
    const q = question || {};
    const subj = q.subject || 'math';
    const ad = profile?.adaptiveDifficulty?.[subj];
    const level = Number.isInteger(ad?.level) ? ad.level : 1;
    const correctText = Array.isArray(q.options) ? (q.options[q.answer] || '') : '';
    const baseExplain = q.explain || `正确答案是「${correctText}」。`;
    if (level === 0) {
      return `🌱【基础生动讲解】别着急，我们像讲故事一样看这题：${baseExplain} 记住一个小口诀：一步只算一件事，做完回头看单位！`;
    }
    if (level === 2) {
      return `🚀【进阶思维点拨】你的基础已经很稳啦！${baseExplain} 举一反三：如果题目把其中一个数字翻倍或把问题倒过来问，你也可以用同样规律秒解！`;
    }
    return `📘【清晰分步讲解】${baseExplain} 下次遇到「${q.tag || '这类'}」题，按“找条件 → 选规律 → 验算”三步走就能一次做对！`;
  }

  function buildLocalSocraticSteps(question, profile) {
    const q = question || {};
    const subj = Profile.SUBJECT_LABELS[q.subject] || '全科';
    const tag = q.tag || '核心知识点';
    const opts = Array.isArray(q.options) ? q.options : [];
    const correctText = opts[q.answer] || '';
    const wrongSample = opts.find((_, idx) => idx !== q.answer) || '';

    let step1 = `第 1 步（审题抓关键）：先大声读一遍题目，找找「${subj} · ${tag}」里的关键数字、限定词或问题核心是什么？`;
    let step2 = `第 2 步（思路引导）：先别急着背答案！看看选项里有没有明显不合常理的干扰项${wrongSample ? `（比如「${wrongSample}」为什么可能不对？）` : ''}，试着用排除法缩小范围。`;
    if (q.subject === 'math') {
      step1 = `第 1 步（列出已知条件）：把题干里的数字和单位圈出来，想一想这道「${tag}」题要用到加减、乘除、周长/面积还是运算顺序？`;
      step2 = `第 2 步（估算检验）：先心算或估算结果的范围（大概几十还是几百？），排除明显过大或过小的干扰项。`;
    } else if (q.subject === 'chinese') {
      step1 = `第 1 步（语境理解）：联系古诗画面或成语背后的小故事，想一想这句话描写的是什么季节、人物或道理？`;
      step2 = `第 2 步（字词辨析）：对照每个选项的关键字，检查意思、读音或搭配是否顺口准确。`;
    } else if (q.subject === 'english') {
      step1 = `第 1 步（词义与语境）：先认出句子里你熟悉的英语单词，猜一猜整句话在说什么场景？`;
      step2 = `第 2 步（自然拼读与语法）：注意拼写特征、单复数或常用礼貌句型，把干扰选项先划掉。`;
    } else if (q.subject === 'science') {
      step1 = `第 1 步（生活观察）：回想一下大自然或科学实验里看到的现象，想想背后的原理（光、电、力、物态变化等）。`;
      step2 = `第 2 步（因果推理）：对比选项里的说法，哪一个符合真实实验规律？`;
    }

    return [
      { stage: 1, title: '🔍 第一步：圈画关键词', content: step1 },
      { stage: 2, title: '💡 第二步：思路与排除法提示', content: step2 },
      { stage: 3, title: '✍️ 第三步：动手试答验证', content: '现在根据前面两步的线索，自己选出你认为最合理的答案吧！' },
      { stage: 4, title: '🌟 第四步：深度解析与举一反三', content: `正确答案是「${correctText}」。解析：${q.explain || '记住这个知识点规律，下次遇到同类型题一定能一次做对！'}` }
    ];
  }

  class AICoachEngine {
    constructor(opts) {
      const o = opts || {};
      this.storage = o.storage !== undefined
        ? o.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.activeTutor = null;
    }

    getState(now) {
      const profile = Profile.loadProfile(this.storage, now);
      const cs = profile.coachState || Profile.createEmptyCoachState();
      const today = formatDateKey(now);
      const plan = (cs.dailyPlan && cs.dailyPlanDate === today)
        ? cs.dailyPlan
        : buildLocalDailyPlan(this.storage, now);
      const wrongPool = Profile.getWrongPool(this.storage, null, now);
      const weakPoints = Profile.getWeakKnowledgePoints(this.storage, now);
      const aiConfigured = Boolean(AIEngine && AIEngine.isConfigured(this.storage));
      return {
        plan,
        completedSteps: cs.completedSteps || {},
        socraticSessions: cs.socraticSessions || 0,
        parentAiConsent: Boolean(cs.parentAiConsent),
        wrongPool,
        weakPoints,
        aiConfigured,
        activeTutor: this.activeTutor
      };
    }

    setParentAiConsent(enabled, now) {
      const profile = Profile.loadProfile(this.storage, now);
      profile.coachState = profile.coachState || Profile.createEmptyCoachState();
      profile.coachState.parentAiConsent = Boolean(enabled);
      Profile.saveProfile(this.storage, profile);
      return { ok: true, parentAiConsent: profile.coachState.parentAiConsent };
    }

    async generateDailyPlan({ useAi = true, fetchImpl, now } = {}) {
      const localPlan = buildLocalDailyPlan(this.storage, now);
      let finalPlan = localPlan;

      if (useAi && AIEngine && AIEngine.isConfigured(this.storage)) {
        const cfg = AIEngine.loadConfig(this.storage);
        const summary = Profile.getSummary(this.storage, now);
        const weak = Profile.getWeakKnowledgePoints(this.storage, now).slice(0, 3);
        const due = Profile.getDueWrongPool(this.storage, null, now).slice(0, 3);
        const res = await AIEngine.callChatCompletion({
          config: cfg,
          messages: [
            {
              role: 'system',
              content: '你是温和专业的小学私人学习教练。请根据提供的真实学情，用 2 句鼓励孩子的中文给出今日学习总建议（不超过 90 字），绝不编造不存在的数据。'
            },
            {
              role: 'user',
              content: `今日已答 ${summary.dailyTotal}/${summary.dailyGoal} 题；到期错题 ${due.length} 道；薄弱知识点：${weak.map(w => `${w.subjectLabel}·${w.tag}(${w.firstTryRate}%)`).join('、') || '暂无'}。`
            }
          ],
          maxTokens: 180,
          temperature: 0.6,
          fetchImpl
        });
        if (res.ok && res.content.trim()) {
          finalPlan = {
            ...localPlan,
            source: 'ai-enhanced',
            headline: res.content.trim()
          };
        }
      }

      const profile = Profile.loadProfile(this.storage, now);
      profile.coachState = profile.coachState || Profile.createEmptyCoachState();
      profile.coachState.dailyPlanDate = finalPlan.date;
      profile.coachState.dailyPlan = finalPlan;
      Profile.saveProfile(this.storage, profile);
      return { ok: true, plan: finalPlan };
    }

    toggleStepDone(stepId, now) {
      const today = formatDateKey(now);
      const profile = Profile.loadProfile(this.storage, now);
      profile.coachState = profile.coachState || Profile.createEmptyCoachState();
      profile.coachState.completedSteps = profile.coachState.completedSteps || {};
      const key = `${today}:${stepId}`;
      profile.coachState.completedSteps[key] = !profile.coachState.completedSteps[key];
      Profile.saveProfile(this.storage, profile);
      return { ok: true, done: profile.coachState.completedSteps[key] };
    }

    startSocraticTutor(question) {
      if (!question || !question.prompt) {
        return { ok: false, reason: '请提供有效题目' };
      }
      const profile = Profile.loadProfile(this.storage);
      const steps = buildLocalSocraticSteps(question, profile);
      const diagnosis = analyzeErrorCause(question, profile);
      const personalizedExplain = buildPersonalizedExplanation(question, profile);
      this.activeTutor = {
        question,
        steps,
        diagnosis,
        personalizedExplain,
        revealedStage: 1,
        answered: false,
        userCorrect: null,
        aiFollowUp: ''
      };
      return { ok: true, tutor: this.activeTutor };
    }

    nextSocraticHint() {
      if (!this.activeTutor) return { ok: false, reason: '请先选择一道题开始引导讲题' };
      if (this.activeTutor.revealedStage < 3) {
        this.activeTutor.revealedStage += 1;
      }
      return { ok: true, revealedStage: this.activeTutor.revealedStage, tutor: this.activeTutor };
    }

    submitTutorTry(optionIndex, now) {
      if (!this.activeTutor) return { ok: false, reason: '请先选择一道题' };
      const q = this.activeTutor.question;
      const correct = optionIndex === q.answer;
      this.activeTutor.answered = true;
      this.activeTutor.userCorrect = correct;
      this.activeTutor.revealedStage = 4;

      const profile = Profile.loadProfile(this.storage, now);
      profile.coachState = profile.coachState || Profile.createEmptyCoachState();
      profile.coachState.socraticSessions = (profile.coachState.socraticSessions || 0) + 1;
      Profile.saveProfile(this.storage, profile);

      Profile.recordAnswer(this.storage, {
        question: q,
        isCorrect: correct,
        isFirstAttempt: false, // 引导讲题带提示，不虚增独立首次正确率
        hintUsed: true,
        game: 'ai-coach',
        now
      });
      return { ok: true, correct, tutor: this.activeTutor };
    }

    async askTutorFollowUp(userQuestion, { fetchImpl, requireConsent = false } = {}) {
      if (!this.activeTutor) return { ok: false, reason: '请先选择一道题' };
      const q = this.activeTutor.question;
      const ask = String(userQuestion || '').trim();
      if (!ask) return { ok: false, reason: '请输入你的疑问' };

      const profile = Profile.loadProfile(this.storage);
      const consentOk = !requireConsent || Boolean(profile.coachState?.parentAiConsent);
      if (!consentOk || !AIEngine || !AIEngine.isConfigured(this.storage)) {
        const diag = this.activeTutor.diagnosis || analyzeErrorCause(q, profile);
        const reasonTag = !consentOk ? '（未开启远端 AI 家长授权，已使用 100% 离线私人老师）' : '【离线私人老师引导】';
        const localHint = `${reasonTag}关于「${ask}」：核心错因多在「${diag.category}」——${diag.tip} ${this.activeTutor.personalizedExplain || q.explain || ''}`;
        this.activeTutor.aiFollowUp = localHint;
        return { ok: true, source: 'local-fallback', reply: localHint };
      }

      const cfg = AIEngine.loadConfig(this.storage);
      const res = await AIEngine.callChatCompletion({
        config: cfg,
        messages: [
          {
            role: 'system',
            content: '你是采用苏格拉底启发式教学的小学学习教练。用通俗温和的中文引导孩子自己想出思路，不要直接生硬甩结论，控制在 120 字以内。'
          },
          {
            role: 'user',
            content: `题目：${q.prompt}\n选项：${(q.options || []).join(' / ')}\n参考解析：${q.explain || ''}\n孩子的追问：${ask}`
          }
        ],
        maxTokens: 220,
        temperature: 0.6,
        fetchImpl
      });
      if (!res.ok) {
        const fb = `（AI 暂不可用，已切换本地引导）顺着线索想一想：${q.explain || '先排除明显不合理的选项哦！'}`;
        this.activeTutor.aiFollowUp = fb;
        return { ok: true, source: 'local-fallback', reply: fb };
      }
      this.activeTutor.aiFollowUp = res.content.trim();
      return { ok: true, source: 'ai', reply: this.activeTutor.aiFollowUp };
    }
  }

  return {
    AICoachEngine,
    buildLocalDailyPlan,
    buildLocalSocraticSteps,
    analyzeErrorCause,
    buildPersonalizedExplanation
  };
});
