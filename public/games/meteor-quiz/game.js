/* 知识流星雨 · 3 分钟快节奏连击街机引擎（零外部依赖） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Questions = require('../../shared/questions.js');
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Questions, Profile);
  } else {
    root.MeteorQuizGame = factory(root.PlayLearnQuestions, root.PlayLearnProfile);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Questions, Profile) {
  const SAVE_KEY = 'playlearn-meteor-save-v1';
  const SUBJECTS = ['chinese', 'math', 'english', 'science'];
  const DEFAULT_DURATION = 180; // 3 分钟
  const METEOR_FALL_SECONDS = 18; // 每颗流星默认 18 秒落地

  function createEmptyRecord() {
    return {
      version: 1,
      highScore: 0,
      bestCombo: 0,
      totalCleared: 0,
      preferredDuration: DEFAULT_DURATION,
      preferredSubject: 'all'
    };
  }

  function createIdleState(record) {
    return {
      phase: 'ready', // 'ready' | 'playing' | 'ended'
      paused: false,
      duration: record.preferredDuration || DEFAULT_DURATION,
      subjectFilter: record.preferredSubject || 'all',
      timeLeft: record.preferredDuration || DEFAULT_DURATION,
      shields: 3,
      maxShields: 3,
      score: 0,
      combo: 0,
      bestCombo: 0,
      cleared: 0,
      missed: 0,
      pulses: 1, // 初始送 1 颗彩虹清屏脉冲，每连对 5 题 +1（上限 2）
      maxPulses: 2,
      meteor: null, // { id, question, progress (0..100), fallTime, elapsed }
      recentQuestionIds: [],
      lastFeedback: null,
      isNewRecord: false,
      runId: '',
      settled: false
    };
  }

  class MeteorQuizEngine {
    constructor(opts) {
      const options = opts || {};
      this.rng = options.rng || (() => Math.random());
      this.now = typeof options.now === 'function' ? options.now : () => Date.now();
      this.storage = options.storage !== undefined
        ? options.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.record = this.loadRecord();
      this.state = createIdleState(this.record);
    }

    getSaveKey() {
      return Profile && typeof Profile.getScopedStorageKey === 'function'
        ? Profile.getScopedStorageKey(this.storage, SAVE_KEY)
        : SAVE_KEY;
    }

    loadRecord() {
      if (!this.storage) return createEmptyRecord();
      try {
        const raw = this.storage.getItem(this.getSaveKey());
        if (!raw) return createEmptyRecord();
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return createEmptyRecord();
        return {
          ...createEmptyRecord(),
          highScore: Math.max(0, Number(parsed.highScore) || 0),
          bestCombo: Math.max(0, Number(parsed.bestCombo) || 0),
          totalCleared: Math.max(0, Number(parsed.totalCleared) || 0),
          preferredDuration: [60, 180, 300].includes(Number(parsed.preferredDuration))
            ? Number(parsed.preferredDuration)
            : DEFAULT_DURATION,
          preferredSubject: ['all', 'wrong', ...SUBJECTS].includes(parsed.preferredSubject)
            ? parsed.preferredSubject
            : 'all'
        };
      } catch (_) {
        return createEmptyRecord();
      }
    }

    saveRecord() {
      if (!this.storage || typeof this.storage.setItem !== 'function') {
        return { ok: false, error: '当前环境不支持本地存储' };
      }
      try {
        this.storage.setItem(this.getSaveKey(), JSON.stringify(this.record));
        this.lastSaveError = null;
        return { ok: true };
      } catch (err) {
        this.lastSaveError = `保存流星雨战绩失败：${err && err.message ? err.message : '存储空间不足'}`;
        return { ok: false, error: this.lastSaveError };
      }
    }

    setPreferences({ duration, subjectFilter }) {
      if ([60, 180, 300].includes(Number(duration))) {
        this.record.preferredDuration = Number(duration);
      }
      if (['all', 'wrong', ...SUBJECTS].includes(subjectFilter)) {
        this.record.preferredSubject = subjectFilter;
      }
      if (this.state.phase !== 'playing') {
        this.state.duration = this.record.preferredDuration;
        this.state.timeLeft = this.record.preferredDuration;
        this.state.subjectFilter = this.record.preferredSubject;
      }
      this.saveRecord();
    }

    getMultiplier() {
      return Math.min(4, 1 + Math.floor(this.state.combo / 3));
    }

    drawNextMeteor() {
      const filter = this.state.subjectFilter;
      let q = null;

      if (filter === 'wrong') {
        const wrongPool = Profile && this.storage ? Profile.getWrongPool(this.storage) : [];
        if (wrongPool.length === 0) {
          this.state.meteor = null;
          return null;
        }
        const duePool = Profile && this.storage && typeof Profile.getDueWrongPool === 'function'
          ? Profile.getDueWrongPool(this.storage)
          : wrongPool;
        // 若本局开始时存在到期错题，全部复习推进后即结算胜利（未到期题不强刷跳级）
        if (this.state.wrongRunHadDue && duePool.length === 0) {
          this.state.meteor = null;
          return null;
        }
        const practicedSet = this.state.earlyPracticedIds || (this.state.earlyPracticedIds = new Set());
        const activePool = duePool.length > 0
          ? duePool
          : wrongPool.filter(w => !practicedSet.has(w.id));
        if (activePool.length === 0) {
          this.state.meteor = null;
          return null;
        }
        const lastId = this.state.recentQuestionIds[this.state.recentQuestionIds.length - 1];
        const candidates = activePool.length > 1
          ? activePool.filter(w => w.id !== lastId)
          : activePool;
        const chosen = candidates[Math.floor(this.rng() * candidates.length)] || activePool[0];
        if (duePool.length === 0) practicedSet.add(chosen.id);
        q = Questions.shuffleOptions(Object.assign({}, chosen, { isWrongReview: true, isEarlyPractice: duePool.length === 0 }), this.rng);
      } else {
        const subject = filter === 'all'
          ? SUBJECTS[Math.floor(this.rng() * SUBJECTS.length)]
          : filter;

        const enabledPacks = Profile && this.storage ? Profile.getEnabledPacks(this.storage) : undefined;
        const customQuestions = Profile && this.storage ? Profile.getCustomQuestions(this.storage) : [];
        const wrongQueue = Profile && this.storage
          ? (Profile.getDueWrongPool ? Profile.getDueWrongPool(this.storage, subject) : Profile.getWrongPool(this.storage, subject))
          : [];

        q = Questions.pickQuestion(subject, {
          rng: this.rng,
          storage: this.storage,
          enabledPacks,
          customQuestions,
          wrongQueue,
          recentIds: this.state.recentQuestionIds
        });
      }

      this.state.recentQuestionIds.push(q.id);
      if (this.state.recentQuestionIds.length > 40) this.state.recentQuestionIds.shift();

      // 随着击碎数增多，流星下落速度略微加快（下限 11 秒）
      const fallTime = Math.max(11, METEOR_FALL_SECONDS - Math.floor(this.state.cleared / 6));
      this.meteorSeq = (this.meteorSeq || 0) + 1;
      const shownAt = this.now();
      this.state.meteor = {
        uid: 'm-' + this.meteorSeq,
        question: q,
        fallTime,
        elapsed: 0,
        progress: 0,
        shownAt,
        pausedMs: 0,
        pausedAt: this.state.paused ? shownAt : null
      };
      return this.state.meteor;
    }

    startRun(opts) {
      const options = opts || {};
      if (options.duration || options.subjectFilter) {
        this.setPreferences(options);
      }
      if (this.record.preferredSubject === 'wrong') {
        const wrongPool = Profile && this.storage ? Profile.getWrongPool(this.storage) : [];
        if (wrongPool.length === 0) {
          return { ok: false, reason: '当前没有待复习的错题，太棒了！请切换到其他学科挑战。' };
        }
      }
      this.state = createIdleState(this.record);
      this.state.phase = 'playing';
      this.state.runId = 'mq-' + this.now() + '-' + Math.floor(this.rng() * 10000);
      this.state.settled = false;
      if (this.record.preferredSubject === 'wrong' && Profile && this.storage && typeof Profile.getDueWrongPool === 'function') {
        this.state.wrongRunHadDue = Profile.getDueWrongPool(this.storage).length > 0;
        this.state.earlyPracticedIds = new Set();
      }
      this.drawNextMeteor();
      return this.state;
    }

    pause() {
      if (this.state.phase !== 'playing' || this.state.paused) return { ok: false };
      this.state.paused = true;
      if (this.state.meteor && this.state.meteor.pausedAt === null) {
        this.state.meteor.pausedAt = this.now();
      }
      return { ok: true, paused: true };
    }

    resume() {
      if (this.state.phase !== 'playing' || !this.state.paused) return { ok: false };
      this.state.paused = false;
      if (this.state.meteor && this.state.meteor.pausedAt !== null) {
        this.state.meteor.pausedMs += Math.max(0, this.now() - this.state.meteor.pausedAt);
        this.state.meteor.pausedAt = null;
      }
      return { ok: true, paused: false };
    }

    togglePause() {
      return this.state.paused ? this.resume() : this.pause();
    }

    tick(deltaSeconds) {
      if (this.state.phase !== 'playing' || this.state.paused || !this.state.meteor) return null;
      const dt = Math.max(0, Number(deltaSeconds) || 0);
      this.state.timeLeft = Math.max(0, Number((this.state.timeLeft - dt).toFixed(2)));
      if (this.state.timeLeft <= 0) {
        return this.endRun('time');
      }

      const m = this.state.meteor;
      m.elapsed += dt;
      m.progress = Math.min(100, Math.round((m.elapsed / m.fallTime) * 100));
      if (m.elapsed >= m.fallTime) {
        return this.handleMeteorImpact();
      }
      return { ended: false, impact: false, progress: m.progress };
    }

    handleMeteorImpact() {
      const q = this.state.meteor.question;
      this.state.shields = Math.max(0, this.state.shields - 1);
      this.state.combo = 0;
      this.state.missed += 1;

      if (Profile && this.storage) {
        Profile.recordAnswer(this.storage, { question: q, isCorrect: false, game: 'meteor-quiz' });
      }

      this.state.lastFeedback = {
        type: 'miss',
        text: `💥 流星撞击护盾！答案是「${q.options[q.answer]}」`,
        explain: q.explain
      };

      if (this.state.shields <= 0) {
        return this.endRun('shields');
      }
      this.drawNextMeteor();
      return { ended: false, impact: true, feedback: this.state.lastFeedback };
    }

    submitAnswer(optionIndex, opts) {
      if (this.state.phase !== 'playing' || this.state.paused || !this.state.meteor) return null;
      const m = this.state.meteor;
      const q = m.question;
      const correct = optionIndex === q.answer;
      const rawResponseMs = opts && Number.isFinite(Number(opts.responseMs))
        ? Number(opts.responseMs)
        : Math.max(200, Math.round(this.now() - (m.shownAt || this.now()) - (m.pausedMs || 0)));
      const responseMs = Math.max(200, Math.min(120000, rawResponseMs));

      if (Profile && this.storage) {
        Profile.recordAnswer(this.storage, { question: q, isCorrect: correct, game: 'meteor-quiz', responseMs });
      }

      if (correct) {
        this.state.combo += 1;
        this.state.bestCombo = Math.max(this.state.bestCombo, this.state.combo);
        this.state.cleared += 1;
        const mult = this.getMultiplier();
        const gained = 100 * mult;
        this.state.score += gained;

        let pulseGained = false;
        if (this.state.combo % 5 === 0 && this.state.pulses < this.state.maxPulses) {
          this.state.pulses += 1;
          pulseGained = true;
        }

        this.state.lastFeedback = {
          type: 'hit',
          text: `⚡ 击碎流星！+${gained} 分（${this.state.combo} 连击 · ${mult}x）${pulseGained ? ' · 🌈 脉冲 +1！' : ''}`,
          explain: q.explain
        };
        const nextMeteor = this.drawNextMeteor();
        if (!nextMeteor && this.state.subjectFilter === 'wrong') {
          const endRes = this.endRun('wrong-cleared');
          return { correct: true, gained, combo: this.state.combo, pulseGained, ended: true, endRes };
        }
        return { correct: true, gained, combo: this.state.combo, pulseGained, ended: false };
      }

      this.state.shields = Math.max(0, this.state.shields - 1);
      this.state.combo = 0;
      this.state.missed += 1;
      this.state.lastFeedback = {
        type: 'wrong',
        text: `💡 正确答案是「${q.options[q.answer]}」`,
        explain: q.explain
      };

      if (this.state.shields <= 0) {
        const endRes = this.endRun('shields');
        return { correct: false, ended: true, endRes };
      }
      this.drawNextMeteor();
      return { correct: false, ended: false, explain: q.explain };
    }

    useRainbowPulse() {
      if (this.state.phase !== 'playing' || this.state.paused || !this.state.meteor) return { ok: false, reason: '未在挑战中' };
      if (this.state.pulses <= 0) return { ok: false, reason: '脉冲能量不足（连对 5 题可充能）' };

      const q = this.state.meteor.question;
      this.state.pulses -= 1;
      this.state.cleared += 1;
      this.state.score += 50;
      this.state.lastFeedback = {
        type: 'pulse',
        text: `🌈 彩虹脉冲清屏！本题答案「${q.options[q.answer]}」`,
        explain: q.explain
      };
      this.drawNextMeteor();
      return { ok: true, answerText: q.options[q.answer], explain: q.explain };
    }

    endRun(reason) {
      if (this.state.settled) {
        return { ended: true, reason: this.state.endReason || reason, score: this.state.score, isNewRecord: this.state.isNewRecord, duplicate: true };
      }
      this.state.settled = true;
      this.state.phase = 'ended';
      this.state.paused = false;
      this.state.meteor = null;
      this.state.endReason = reason;
      this.record.totalCleared += this.state.cleared;
      if (this.state.score > this.record.highScore) {
        this.record.highScore = this.state.score;
        this.state.isNewRecord = true;
      }
      if (this.state.bestCombo > this.record.bestCombo) {
        this.record.bestCombo = this.state.bestCombo;
      }
      this.saveRecord();
      return { ended: true, reason, score: this.state.score, isNewRecord: this.state.isNewRecord };
    }

    exportSnapshot() {
      const s = this.state;
      if (s.phase !== 'playing' || !s.meteor || !s.meteor.question) return null;
      return {
        version: 1,
        runId: s.runId || ('mq-' + this.now()),
        duration: s.duration,
        subjectFilter: s.subjectFilter,
        timeLeft: s.timeLeft,
        shields: s.shields,
        maxShields: s.maxShields,
        score: s.score,
        combo: s.combo,
        bestCombo: s.bestCombo,
        cleared: s.cleared,
        missed: s.missed,
        pulses: s.pulses,
        maxPulses: s.maxPulses,
        recentQuestionIds: (s.recentQuestionIds || []).slice(-25),
        meteor: {
          uid: s.meteor.uid,
          question: s.meteor.question,
          fallTime: s.meteor.fallTime,
          elapsed: s.meteor.elapsed,
          progress: s.meteor.progress
        }
      };
    }

    restoreSnapshot(snap) {
      if (!snap || typeof snap !== 'object' || !snap.meteor || !snap.meteor.question) {
        return { ok: false, error: '无效流星雨快照' };
      }
      const base = createIdleState(this.record);
      const nowMs = this.now();
      this.state = Object.assign(base, {
        phase: 'playing',
        paused: true,
        runId: String(snap.runId || ('mq-' + nowMs)),
        settled: false,
        duration: Number(snap.duration) || base.duration,
        subjectFilter: ['all', 'wrong', ...SUBJECTS].includes(snap.subjectFilter) ? snap.subjectFilter : 'all',
        timeLeft: Math.max(1, Number(snap.timeLeft) || base.duration),
        shields: Math.max(1, Math.min(3, Number(snap.shields) || 3)),
        maxShields: Math.max(1, Number(snap.maxShields) || 3),
        score: Math.max(0, Number(snap.score) || 0),
        combo: Math.max(0, Number(snap.combo) || 0),
        bestCombo: Math.max(0, Number(snap.bestCombo) || 0),
        cleared: Math.max(0, Number(snap.cleared) || 0),
        missed: Math.max(0, Number(snap.missed) || 0),
        pulses: Math.max(0, Math.min(2, Number(snap.pulses) || 0)),
        maxPulses: Math.max(1, Number(snap.maxPulses) || 2),
        recentQuestionIds: Array.isArray(snap.recentQuestionIds) ? snap.recentQuestionIds.slice(-25) : [],
        meteor: {
          uid: String(snap.meteor.uid || ('m-restored-' + nowMs)),
          question: snap.meteor.question,
          fallTime: Math.max(8, Number(snap.meteor.fallTime) || METEOR_FALL_SECONDS),
          elapsed: Math.max(0, Number(snap.meteor.elapsed) || 0),
          progress: Math.max(0, Math.min(95, Number(snap.meteor.progress) || 0)),
          shownAt: nowMs,
          pausedMs: 0,
          pausedAt: nowMs
        },
        lastFeedback: { type: 'info', text: '⏯️ 已恢复上次对局进度，点击「继续」立即开打！' }
      });
      return { ok: true, state: this.state };
    }
  }

  return {
    SAVE_KEY,
    DEFAULT_DURATION,
    MeteorQuizEngine
  };
});
