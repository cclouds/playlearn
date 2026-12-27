/* PlayLearn V6.8 · AI 学习诊断中心引擎
 * - 年级/学科/知识点掌握地图（严格区分真实数据与空数据，绝不捏造）
 * - 基于真实历史与间隔复习（SRS）的艾宾浩斯遗忘预测（明确标注推算）
 * - 薄弱点智能组卷并支持现场互动练习（结果真实回写学习档案）
 * - 结合提示（usedHint）与答题速度（responseMs）的错因分析
 * - 7 / 30 / 90 天趋势序列与下一周 7 天具体可执行计划
 * - 复用家长中心 AI 配置，100% 支持完全离线使用
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const Questions = require('../../shared/questions.js');
    const AIEngine = require('../../shared/ai-engine.js');
    module.exports = factory(Profile, Questions, AIEngine);
  } else {
    const api = factory(root.PlayLearnProfile, root.PlayLearnQuestions, root.PlayLearnAI);
    root.AIDiagnosisEngine = api.AIDiagnosisEngine;
    root.AIDiagnosisData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Questions, AIEngine) {
  const SAVE_KEY = 'playlearn-ai-diagnosis-v1';
  const SUBJECTS = ['chinese', 'math', 'english', 'science'];
  const SUBJECT_LABELS = { chinese: '语文', math: '数学', english: '英语', science: '科学' };
  const SUBJECT_GAME = {
    chinese: { name: '语文诗词江湖', href: '../poetry-jianghu/' },
    math: { name: '口算竞技场 / 3D 地牢', href: '../mental-arena/' },
    english: { name: '单词听写 / 口语冒险', href: '../word-dictation/' },
    science: { name: '科学实验室 / 太空计划', href: '../science-lab/' }
  };
  const DAY_MS = 24 * 60 * 60 * 1000;

  function formatDateKey(d) {
    const dt = d instanceof Date ? d : new Date(d);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }

  class AIDiagnosisEngine {
    constructor(storage, opts) {
      this.storage = storage !== undefined ? storage : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.rng = (opts && opts.rng) || Math.random;
      this.saveData = this.loadSave();
      this.activePaper = null;
    }

    getSaveKey() {
      return Profile && typeof Profile.getScopedStorageKey === 'function'
        ? Profile.getScopedStorageKey(this.storage, SAVE_KEY)
        : SAVE_KEY;
    }

    loadSave() {
      const fallback = { reportsGenerated: 0, practiceCompleted: 0, parentAiConsent: false };
      if (!this.storage || typeof this.storage.getItem !== 'function') return fallback;
      try {
        const parsed = JSON.parse(this.storage.getItem(this.getSaveKey()));
        return parsed && typeof parsed === 'object' ? Object.assign(fallback, parsed) : fallback;
      } catch (_) {
        return fallback;
      }
    }

    persist() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return;
      try { this.storage.setItem(this.getSaveKey(), JSON.stringify(this.saveData)); } catch (_) {}
    }

    setParentAiConsent(flag) {
      this.saveData.parentAiConsent = Boolean(flag);
      this.persist();
      return this.saveData.parentAiConsent;
    }

    buildMasteryMap(now) {
      const profile = Profile.loadProfile(this.storage, now);
      const enabledPacks = Profile.getEnabledPacks(this.storage);
      const subjects = SUBJECTS.map(id => {
        const st = (profile.stats && profile.stats[id]) || { total: 0, correct: 0, firstTryTotal: 0, firstTryCorrect: 0, effectiveTotal: 0, effectiveCorrect: 0 };
        const hasData = st.total > 0;
        const firstTryRate = st.firstTryTotal > 0 ? Math.round((st.firstTryCorrect / st.firstTryTotal) * 100) : null;
        const diff = Profile.getAdaptiveDifficulty(this.storage, id, now);
        return {
          id,
          label: SUBJECT_LABELS[id],
          dataSource: hasData ? 'observed' : 'no-data',
          total: st.total,
          correct: st.correct,
          firstTryRate,
          effectiveTotal: st.effectiveTotal,
          difficultyLabel: diff.label,
          avgResponseMs: diff.avgResponseMs
        };
      });

      const tags = Object.values(profile.tagStats || {})
        .filter(t => t && t.total > 0)
        .map(t => {
          const rate = t.firstTryTotal > 0 ? Math.round((t.firstTryCorrect / t.firstTryTotal) * 100) : null;
          const level = rate === null ? 'empty' : (rate >= 80 ? 'high' : (rate >= 60 ? 'mid' : 'low'));
          return {
            subject: t.subject,
            subjectLabel: SUBJECT_LABELS[t.subject] || t.subject,
            tag: t.tag,
            total: t.total,
            firstTryCorrect: t.firstTryCorrect,
            firstTryTotal: t.firstTryTotal,
            firstTryRate: rate,
            level,
            dataSource: 'observed'
          };
        })
        .sort((a, b) => (a.firstTryRate ?? 999) - (b.firstTryRate ?? 999));

      const totalSamples = subjects.reduce((s, x) => s + x.total, 0);
      return { enabledPacks, subjects, tags, totalSamples };
    }

    predictForgetting(now) {
      const nowMs = now instanceof Date ? now.getTime() : (typeof now === 'number' ? now : Date.now());
      const wrongPool = Profile.getWrongPool(this.storage, null, now);
      return wrongPool.map(item => {
        const stage = Math.max(0, Number(item.reviewStage) || 0);
        const stabilityDays = Math.max(1, Profile.SRS_INTERVAL_DAYS[Math.min(stage, Profile.SRS_INTERVAL_DAYS.length - 1)] || 1);
        const lastAt = Number(item.lastReviewedAt || item.updatedAt) || nowMs;
        const elapsedDays = Math.max(0, (nowMs - lastAt) / DAY_MS);
        // 艾宾浩斯指数衰减推算模型 R = exp(-elapsed / (stability * 1.4))
        const estimatedRetentionPct = Math.max(5, Math.min(99, Math.round(Math.exp(-elapsedDays / (stabilityDays * 1.4)) * 100)));
        const isDue = (Number(item.nextReviewAt) || 0) <= nowMs;
        return {
          id: item.id,
          subject: item.subject,
          subjectLabel: SUBJECT_LABELS[item.subject] || item.subject,
          tag: item.tag || '综合',
          prompt: item.prompt,
          wrongCount: item.wrongCount || 1,
          reviewStage: stage,
          isDue,
          estimatedRetentionPct,
          dataSource: 'model-estimate',
          basis: `基于真实错误 ${item.wrongCount || 1} 次 · 第 ${stage} 阶 SRS 间隔推算`
        };
      }).sort((a, b) => a.estimatedRetentionPct - b.estimatedRetentionPct);
    }

    analyzeErrorCauses(now) {
      const profile = Profile.loadProfile(this.storage, now);
      const telemetry = Array.isArray(profile.answerTelemetry) ? profile.answerTelemetry : [];
      const totalObserved = SUBJECTS.reduce((s, k) => s + (Number(profile.stats?.[k]?.total) || 0), 0);

      if (totalObserved < 3) {
        return {
          hasEnoughData: false,
          observedCount: totalObserved,
          causes: [{
            id: 'insufficient',
            title: '暂无足够实测样本',
            dataSource: 'no-data',
            detail: `当前仅有 ${totalObserved} 条作答记录（需至少 3 条）。系统不会臆测错因，请先完成几道题后再来诊断！`
          }]
        };
      }

      const causes = [];
      // 1. 粗心抢答（快速作答且答错）
      const fastWrongs = telemetry.filter(e => !e.correct && e.responseMs !== null && e.responseMs <= 2600);
      if (fastWrongs.length > 0) {
        causes.push({
          id: 'rushed',
          title: '⚡ 审题偏快导致失误',
          dataSource: 'inferred-from-observed',
          detail: `在最近 ${telemetry.length} 条遥测中，发现 ${fastWrongs.length} 次在 2.6 秒内作答但答错。建议读完题干关键数字与限定词再点选。`
        });
      }

      // 2. 提示依赖（总题量 vs 独立有效题量差值 + hintUsed 统计）
      const totalFirst = SUBJECTS.reduce((s, k) => s + (Number(profile.stats?.[k]?.firstTryTotal) || 0), 0);
      const totalEff = SUBJECTS.reduce((s, k) => s + (Number(profile.stats?.[k]?.effectiveTotal) || 0), 0);
      const hintCount = Math.max(telemetry.filter(e => e.hintUsed).length, Math.max(0, totalFirst - totalEff));
      if (hintCount > 0) {
        const ratio = Math.round((hintCount / Math.max(1, totalFirst)) * 100);
        causes.push({
          id: 'hint-reliance',
          title: '💡 提示辅助占比偏高',
          dataSource: 'observed',
          detail: `实测 ${totalFirst} 次首次作答中有 ${hintCount} 次（${ratio}%）使用了提示或辅助。建议先尝试排除 1 个明显错误选项后再看提示。`
        });
      }

      // 3. 概念薄弱（低首次正确率标签）
      const weak = Profile.getWeakKnowledgePoints(this.storage, now);
      if (weak.length > 0) {
        causes.push({
          id: 'concept-gap',
          title: `🎯 概念待巩固：${weak.slice(0, 2).map(w => `${w.subjectLabel}·${w.tag}`).join('、')}`,
          dataSource: 'observed',
          detail: `实测「${weak[0].subjectLabel}·${weak[0].tag}」首次正确率为 ${weak[0].firstTryRate}%（${weak[0].firstTryCorrect}/${weak[0].firstTryTotal}），建议通过下方智能组卷集中突破。`
        });
      }

      // 4. 遗忘回退（错题本多次答错）
      const repeatedWrong = (profile.wrongPool || []).filter(w => (Number(w.wrongCount) || 1) >= 2);
      if (repeatedWrong.length > 0) {
        causes.push({
          id: 'forgetting-regression',
          title: '🔁 间隔遗忘回退',
          dataSource: 'observed',
          detail: `实测有 ${repeatedWrong.length} 道错题重复答错 2 次及以上，建议严格按 1/3/7 天间隔复习。`
        });
      }

      if (causes.length === 0) {
        causes.push({
          id: 'healthy',
          title: '🌟 当前作答节奏稳健',
          dataSource: 'observed',
          detail: `已完成 ${totalObserved} 道真实作答，未检测到明显粗心抢答或概念断层，可逐步向高阶挑战题过渡！`
        });
      }

      return { hasEnoughData: true, observedCount: totalObserved, causes };
    }

    getTrendSeries(days = 7, now) {
      const span = [7, 30, 90].includes(Number(days)) ? Number(days) : 7;
      const base = now instanceof Date ? new Date(now.getTime()) : new Date();
      const profile = Profile.loadProfile(this.storage, base);
      const history = profile.dailyHistory || {};
      const points = [];
      let totalAnswers = 0;
      let totalCorrect = 0;
      let activeDays = 0;

      for (let i = span - 1; i >= 0; i--) {
        const d = new Date(base.getTime() - i * DAY_MS);
        const key = formatDateKey(d);
        const h = history[key];
        const total = h ? (Number(h.total) || 0) : 0;
        const correct = h ? (Number(h.correct) || 0) : 0;
        if (total > 0) activeDays += 1;
        totalAnswers += total;
        totalCorrect += correct;
        points.push({
          date: key,
          label: key.slice(5),
          total,
          correct,
          accuracy: total > 0 ? Math.round((correct / total) * 100) : null
        });
      }
      return {
        days: span,
        points,
        activeDays,
        totalAnswers,
        overallAccuracy: totalAnswers > 0 ? Math.round((totalCorrect / totalAnswers) * 100) : null,
        dataSource: 'observed'
      };
    }

    buildNextWeekPlan(now) {
      const mastery = this.buildMasteryMap(now);
      const forgetting = this.predictForgetting(now);
      const weakTags = mastery.tags.filter(t => t.level === 'low' || t.level === 'mid');
      const sortedSubjects = mastery.subjects.slice().sort((a, b) => (a.firstTryRate ?? -1) - (b.firstTryRate ?? -1));

      const dayNames = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
      return dayNames.map((dayLabel, idx) => {
        if (idx === 0 && forgetting.length > 0) {
          return {
            day: `第 1 天 (${dayLabel})`,
            focus: `错题急救：${forgetting[0].subjectLabel}·${forgetting[0].tag}`,
            minutes: 10,
            reason: `遗忘预测保留率 ${forgetting[0].estimatedRetentionPct}%`,
            href: '../meteor-quiz/?mode=wrong',
            gameLabel: '知识流星雨错题模式'
          };
        }
        if (idx === 1 && weakTags.length > 0) {
          const wt = weakTags[0];
          const g = SUBJECT_GAME[wt.subject] || SUBJECT_GAME.math;
          return {
            day: `第 2 天 (${dayLabel})`,
            focus: `薄弱专项：${wt.subjectLabel}·${wt.tag}`,
            minutes: 12,
            reason: `当前首次正确率 ${wt.firstTryRate}%`,
            href: g.href,
            gameLabel: g.name
          };
        }
        if (idx === 6) {
          return {
            day: `第 7 天 (${dayLabel})`,
            focus: '周末复盘与 3D 开放世界综合闯关',
            minutes: 15,
            reason: '跨学科验收本周成果并领取成长奖励',
            href: '../open-world-3d/',
            gameLabel: '3D 开放学习世界'
          };
        }
        const subj = sortedSubjects[idx % sortedSubjects.length];
        const g = SUBJECT_GAME[subj.id];
        return {
          day: `第 ${idx + 1} 天 (${dayLabel})`,
          focus: `${subj.label}均衡巩固（10 题目标）`,
          minutes: 10,
          reason: subj.dataSource === 'no-data' ? '尚未建立该科实测记录，优先补齐' : `当前首次正确率 ${subj.firstTryRate}%`,
          href: g.href,
          gameLabel: g.name
        };
      });
    }

    buildSmartQuiz(count = 5, now) {
      const targetCount = Math.max(3, Math.min(8, Number(count) || 5));
      const questions = [];
      const seenIds = new Set();

      // 1. 优先收入真实到期/高危错题
      const forgetting = this.predictForgetting(now);
      const wrongPool = Profile.getWrongPool(this.storage, null, now);
      for (const f of forgetting) {
        if (questions.length >= Math.min(3, targetCount)) break;
        const orig = wrongPool.find(w => w.id === f.id);
        if (orig && !seenIds.has(orig.id)) {
          seenIds.add(orig.id);
          questions.push({ ...orig, _reason: `遗忘预测 ${f.estimatedRetentionPct}%` });
        }
      }

      // 2. 按最薄弱学科从共享题库补齐
      const mastery = this.buildMasteryMap(now);
      const order = mastery.subjects.slice().sort((a, b) => (a.firstTryRate ?? 50) - (b.firstTryRate ?? 50));
      const packs = Profile.getEnabledPacks(this.storage);
      const custom = Profile.getCustomQuestions(this.storage);

      let guard = 0;
      while (questions.length < targetCount && guard < 40) {
        guard += 1;
        const subj = order[guard % order.length].id;
        const q = Questions && typeof Questions.pickQuestion === 'function'
          ? Questions.pickQuestion(subj, { enabledPacks: packs, customQuestions: custom, recentIds: Array.from(seenIds), storage: this.storage, rng: this.rng })
          : null;
        if (q && !seenIds.has(q.id)) {
          seenIds.add(q.id);
          questions.push({ ...q, _reason: `${SUBJECT_LABELS[subj]}薄弱定向` });
        }
      }

      this.activePaper = {
        questions,
        index: 0,
        correct: 0,
        answered: 0,
        questionStartedAt: Date.now(),
        questionPausedMs: 0,
        usedHintCurrent: false,
        finished: false
      };
      return this.activePaper;
    }

    useHintOnCurrent() {
      if (!this.activePaper || this.activePaper.finished) return null;
      this.activePaper.usedHintCurrent = true;
      const q = this.activePaper.questions[this.activePaper.index];
      return q ? (q.explain || `提示：这道题考查「${q.tag || '核心概念'}」，先排除明显不合理的选项。`) : null;
    }

    submitPaperAnswer(optionIndex, now, opts) {
      if (!this.activePaper || this.activePaper.finished) return { ok: false, error: '当前没有进行中的智能试卷' };
      const q = this.activePaper.questions[this.activePaper.index];
      const isCorrect = Number(optionIndex) === Number(q.answer);
      const rawMs = opts && Number.isFinite(Number(opts.responseMs))
        ? Number(opts.responseMs)
        : Math.max(400, Date.now() - this.activePaper.questionStartedAt - (this.activePaper.questionPausedMs || 0));
      const responseMs = this.activePaper.usedHintCurrent ? undefined : Math.max(200, Math.min(120000, Math.round(rawMs)));

      Profile.recordAnswer(this.storage, {
        question: q,
        isCorrect,
        usedHint: this.activePaper.usedHintCurrent,
        game: 'ai-diagnosis',
        responseMs,
        now
      });

      this.activePaper.answered += 1;
      if (isCorrect) this.activePaper.correct += 1;
      this.activePaper.index += 1;
      this.activePaper.usedHintCurrent = false;
      this.activePaper.questionStartedAt = Date.now();

      if (this.activePaper.index >= this.activePaper.questions.length) {
        this.activePaper.finished = true;
        this.saveData.practiceCompleted += 1;
        Profile.grantIslandCoins(this.storage, 20, `diagnosis:paper:${this.saveData.practiceCompleted}`);
        this.persist();
      }
      return {
        ok: true,
        isCorrect,
        correctText: q.options[q.answer],
        explain: q.explain || '',
        finished: this.activePaper.finished,
        score: `${this.activePaper.correct}/${this.activePaper.questions.length}`
      };
    }

    async generateDiagnosticNarrative({ useAi = false, fetchImpl, now } = {}) {
      const mastery = this.buildMasteryMap(now);
      const causes = this.analyzeErrorCauses(now);
      const trend7 = this.getTrendSeries(7, now);
      this.saveData.reportsGenerated += 1;
      this.persist();

      const localText = mastery.totalSamples === 0
        ? '【离线本地诊断】当前档案尚无真实答题记录，无法计算学科掌握率。建议先完成下方 5 题薄弱摸底卷，系统将立刻为你绘制真实学情地图！'
        : `【离线本地诊断】已统计 ${mastery.totalSamples} 道真实作答（近 7 天 ${trend7.totalAnswers} 题，活跃 ${trend7.activeDays} 天）。` +
          `各科情况：${mastery.subjects.map(s => `${s.label}${s.firstTryRate !== null ? ` ${s.firstTryRate}%` : ' 暂无数据'}`).join('，')}。` +
          `重点发现：${causes.causes[0].title}——${causes.causes[0].detail}`;

      if (useAi && this.saveData.parentAiConsent && AIEngine && AIEngine.isConfigured(this.storage)) {
        const cfg = AIEngine.loadConfig(this.storage);
        // 仅发送匿名聚合统计，严禁发送个人姓名/隐私
        const res = await AIEngine.callChatCompletion({
          config: cfg,
          fetchImpl,
          messages: [
            { role: 'system', content: '你是严谨的小学学习诊断老师。严格依据提供的真实统计输出不超过 140 字的中文建议，区分真实数据与建议推测，绝不编造未提供的数据。' },
            { role: 'user', content: JSON.stringify({ totalSamples: mastery.totalSamples, subjects: mastery.subjects.map(s => ({ label: s.label, total: s.total, firstTryRate: s.firstTryRate })), topCause: causes.causes[0].title }) }
          ]
        });
        if (res && res.ok && res.content) {
          return { ok: true, source: 'parent-ai', text: String(res.content).trim() };
        }
      }

      return { ok: true, source: 'local-offline', text: localText };
    }
  }

  return {
    SAVE_KEY,
    SUBJECT_LABELS,
    AIDiagnosisEngine
  };
});
