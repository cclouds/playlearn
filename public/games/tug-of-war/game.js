/* PlayLearn V3.3 · 亲子知识拔河引擎（独立双年级抽题 + 双人互不干扰并发答题） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Questions = require('../../shared/questions.js');
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Questions, Profile);
  } else {
    root.TugOfWarEngine = factory(root.PlayLearnQuestions, root.PlayLearnProfile).TugOfWarEngine;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Questions, Profile) {
  const SAVE_KEY = 'playlearn-tug-of-war-v1';
  const SUBJECTS = ['chinese', 'math', 'english', 'science'];
  const GRADE_PACKS = [
    { grade: 1, id: 'grade1-starter', label: '一年级' },
    { grade: 2, id: 'grade2-bridge', label: '二年级' },
    { grade: 3, id: 'grade3-core', label: '三年级' },
    { grade: 4, id: 'grade4-preview', label: '四年级' },
    { grade: 5, id: 'grade5-advance', label: '五年级' },
    { grade: 6, id: 'grade6-sprint', label: '六年级' }
  ];

  function resolveGradePack(gradeOrId) {
    if (typeof gradeOrId === 'number') {
      return GRADE_PACKS.find(g => g.grade === gradeOrId) || GRADE_PACKS[2];
    }
    const str = String(gradeOrId || '').trim();
    return GRADE_PACKS.find(g => g.id === str || String(g.grade) === str) || GRADE_PACKS[2];
  }

  function inferActiveGradePack(storage) {
    if (!Profile || !storage) return GRADE_PACKS[2];
    const packs = Profile.getEnabledPacks(storage) || [];
    for (const gp of GRADE_PACKS) {
      if (packs.includes(gp.id)) return gp;
    }
    return GRADE_PACKS[2];
  }

  function createSideState(side, name, gradeInfo) {
    return {
      side,
      name,
      grade: gradeInfo.grade,
      gradePackId: gradeInfo.id,
      gradeLabel: gradeInfo.label,
      streak: 0,
      maxStreak: 0,
      correct: 0,
      wrong: 0,
      pulls: 0,
      question: null,
      recentIds: [],
      lastFeedback: null
    };
  }

  class TugOfWarEngine {
    constructor(opts) {
      const o = opts || {};
      this.rng = o.rng || Math.random;
      this.storage = o.storage !== undefined
        ? o.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.record = this.loadRecord();
      const childGrade = inferActiveGradePack(this.storage);
      const parentGrade = GRADE_PACKS[5]; // 默认红方（家长）六年级
      this.state = {
        status: 'idle', // 'idle' | 'playing' | 'paused' | 'over'
        layout: 'face-to-face', // 'face-to-face' | 'side-by-side'
        subjectFilter: 'all',
        duration: 90,
        timeLeft: 90,
        ropePos: 0, // -100 (p1 蓝方胜) .. +100 (p2 红方胜)
        winThreshold: 100,
        winner: null, // 'p1' | 'p2' | 'draw'
        p1: createSideState('p1', '蓝方（小队长）', childGrade),
        p2: createSideState('p2', '红方（家长/伙伴）', parentGrade)
      };
    }

    getSaveKey() {
      return Profile && typeof Profile.getScopedStorageKey === 'function'
        ? Profile.getScopedStorageKey(this.storage, SAVE_KEY)
        : SAVE_KEY;
    }

    loadRecord() {
      const empty = { p1Wins: 0, p2Wins: 0, draws: 0, matches: 0 };
      if (!this.storage || typeof this.storage.getItem !== 'function') return empty;
      try {
        const raw = this.storage.getItem(this.getSaveKey());
        if (!raw) return empty;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return empty;
        return {
          p1Wins: Math.max(0, Number(parsed.p1Wins) || 0),
          p2Wins: Math.max(0, Number(parsed.p2Wins) || 0),
          draws: Math.max(0, Number(parsed.draws) || 0),
          matches: Math.max(0, Number(parsed.matches) || 0)
        };
      } catch (_) {
        return empty;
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
        this.lastSaveError = `保存拔河战绩失败：${err && err.message ? err.message : '存储空间不足'}`;
        return { ok: false, error: this.lastSaveError };
      }
    }

    startMatch(opts) {
      const o = opts || {};
      const p1Grade = resolveGradePack(o.p1Grade !== undefined ? o.p1Grade : this.state.p1.gradePackId);
      const p2Grade = resolveGradePack(o.p2Grade !== undefined ? o.p2Grade : this.state.p2.gradePackId);
      const subjectFilter = ['all', ...SUBJECTS].includes(o.subjectFilter) ? o.subjectFilter : 'all';
      const duration = Math.max(30, Math.min(300, Number(o.duration) || 90));

      this.state.status = 'playing';
      this.state.layout = o.layout === 'side-by-side' ? 'side-by-side' : 'face-to-face';
      this.state.subjectFilter = subjectFilter;
      this.state.duration = duration;
      this.state.timeLeft = duration;
      this.state.ropePos = 0;
      this.state.winner = null;
      this.state.p1 = createSideState('p1', o.p1Name || '蓝方（小队长）', p1Grade);
      this.state.p2 = createSideState('p2', o.p2Name || '红方（家长/伙伴）', p2Grade);

      this.drawQuestionFor('p1');
      this.drawQuestionFor('p2');
      return this.state;
    }

    drawQuestionFor(side) {
      const player = side === 'p2' ? this.state.p2 : this.state.p1;
      const subject = this.state.subjectFilter === 'all'
        ? SUBJECTS[Math.floor(this.rng() * SUBJECTS.length)]
        : this.state.subjectFilter;

      // 严格按该方独立选择的年级包抽题（互不串年级）
      const q = Questions.pickQuestion(subject, {
        rng: this.rng,
        enabledPacks: [player.gradePackId],
        customQuestions: [],
        wrongQueue: [],
        aiQuestions: [],
        autoRefill: false,
        level: 1,
        recentIds: player.recentIds
      });

      player.recentIds.push(q.id);
      if (player.recentIds.length > 40) player.recentIds.shift();
      player.question = Object.assign({}, q, {
        assignedGrade: player.grade,
        assignedGradePackId: player.gradePackId
      });
      return player.question;
    }

    submitAnswer(side, optionIndex, nowOverride) {
      if (this.state.status !== 'playing') return { ok: false, reason: 'not-playing' };
      const player = side === 'p2' ? this.state.p2 : this.state.p1;
      const q = player.question;
      if (!q) return { ok: false, reason: 'no-question' };

      const correct = optionIndex === q.answer;
      const now = nowOverride instanceof Date ? nowOverride : new Date();

      // 蓝方（孩子）答题同步到统一学习档案、金币与错题本；红方不污染孩子档案
      if (side === 'p1' && Profile && this.storage) {
        Profile.recordAnswer(this.storage, {
          question: q,
          isCorrect: correct,
          isFirstAttempt: true,
          game: 'tug-of-war',
          now
        });
      }

      let pullDelta = 0;
      if (correct) {
        player.correct += 1;
        player.streak += 1;
        if (player.streak > player.maxStreak) player.maxStreak = player.streak;
        const power = 14 + Math.min(10, (player.streak - 1) * 2);
        player.pulls += power;
        pullDelta = side === 'p1' ? -power : power;
        this.state.ropePos = Math.max(-this.state.winThreshold, Math.min(this.state.winThreshold, this.state.ropePos + pullDelta));
        player.lastFeedback = {
          ok: true,
          text: `💪 猛拉 +${power}！${player.streak >= 2 ? `（${player.streak} 连击爆发）` : ''}`
        };
      } else {
        player.wrong += 1;
        player.streak = 0;
        const slip = 4;
        pullDelta = side === 'p1' ? slip : -slip;
        this.state.ropePos = Math.max(-this.state.winThreshold, Math.min(this.state.winThreshold, this.state.ropePos + pullDelta));
        player.lastFeedback = {
          ok: false,
          text: `😅 手滑了！答案：${q.options[q.answer]}`
        };
      }

      if (this.state.ropePos <= -this.state.winThreshold) {
        this.finishMatch('p1');
        return { ok: true, side, correct, pullDelta, ropePos: this.state.ropePos, ended: true, winner: 'p1' };
      }
      if (this.state.ropePos >= this.state.winThreshold) {
        this.finishMatch('p2');
        return { ok: true, side, correct, pullDelta, ropePos: this.state.ropePos, ended: true, winner: 'p2' };
      }

      // 仅刷新当前作答方的下一题，绝不干扰另一方正在阅读或点击的题目！
      this.drawQuestionFor(side);
      return {
        ok: true,
        side,
        correct,
        pullDelta,
        ropePos: this.state.ropePos,
        ended: false,
        nextQuestion: player.question
      };
    }

    tick(deltaSeconds) {
      if (this.state.status !== 'playing') return null;
      const dt = Math.max(0, Number(deltaSeconds) || 0);
      this.state.timeLeft = Math.max(0, Number((this.state.timeLeft - dt).toFixed(2)));
      if (this.state.timeLeft <= 0) {
        const winner = this.state.ropePos < 0 ? 'p1' : (this.state.ropePos > 0 ? 'p2' : 'draw');
        this.finishMatch(winner);
        return { ended: true, winner, ropePos: this.state.ropePos };
      }
      return { ended: false, timeLeft: this.state.timeLeft };
    }

    togglePause() {
      if (this.state.status === 'playing') {
        this.state.status = 'paused';
        return true;
      }
      if (this.state.status === 'paused') {
        this.state.status = 'playing';
        return false;
      }
      return false;
    }

    finishMatch(winner) {
      this.state.status = 'over';
      this.state.winner = winner;
      this.record.matches += 1;
      if (winner === 'p1') this.record.p1Wins += 1;
      else if (winner === 'p2') this.record.p2Wins += 1;
      else this.record.draws += 1;
      this.saveRecord();
      return this.state;
    }

    static get SAVE_KEY() {
      return SAVE_KEY;
    }
  }

  return {
    TugOfWarEngine,
    SAVE_KEY,
    GRADE_PACKS
  };
});
