/* PlayLearn V11.3 · 共享教材关卡与章节首领实战组件（可复用于全部暴露的教材游戏入口）
 * - 仅在 URL 明确携带 ?curriculum=1 时激活，绝不把普通对局计入教材进度
 * - 严格锁定启动时的档案 ID 与 chapterKey，防止跨档案或切换教材后串章误记
 * - 真实追踪本次章节范围内的首次答题（不写死正确率、不跳过作答），支持游戏原生答题回传 + 站内章节实战栏，结算与奖励与教材页展示完全一致
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('./profile.js');
    const Curriculum = require('./curriculum.js');
    module.exports = factory(Profile, Curriculum);
  } else {
    root.PlayLearnCurriculumRunner = factory(root.PlayLearnProfile, root.PlayLearnCurriculum);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Curriculum) {
  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  class CurriculumStageSession {
    constructor(storage, launchContext, opts) {
      this.storage = storage;
      this.ctx = launchContext;
      this.rng = (opts && opts.rng) || Math.random;
      this.answeredIds = new Set();
      this.recentIds = [];
      this.firstAttemptTotal = 0;
      this.firstAttemptCorrect = 0;
      this.bossMaxHp = launchContext.isBoss ? (launchContext.boss?.hp || 120) : 0;
      this.bossHp = this.bossMaxHp;
      this.playerShields = 3;
      this.settled = false;
      this.settlement = null;
      this.currentQuestion = null;
      this.questionOpenedAt = 0;
      this.lastFeedback = '';
    }

    isOwnerAndChapterValid() {
      if (!Profile || !this.storage) return false;
      if (Profile.getActiveProfileId(this.storage) !== this.ctx.ownerProfileId) return false;
      const activeCourse = Profile.loadProfile(this.storage).study?.course;
      if (activeCourse && activeCourse.enabled) {
        const curKey = Curriculum.computeChapterKey(activeCourse);
        if (curKey !== this.ctx.chapterKey) return false;
      }
      return true;
    }

    drawNextQuestion() {
      const q = Curriculum.pickCurriculumQuestion(this.storage, this.ctx.course.subject, {
        course: this.ctx.course,
        rng: this.rng,
        recentIds: this.recentIds,
        allowAnySubject: true
      });
      this.currentQuestion = q;
      this.questionOpenedAt = Date.now();
      if (q && q.id) this.recentIds.push(q.id);
      return q;
    }

    // 供原生游戏答题（如数学塔防/知识赛车/流星雨）或共享挑战条统一上报真实首答
    recordQuestionAttempt(question, isCorrect, opts) {
      if (!question || this.settled) return { ok: false, reason: '当前关卡已结算' };
      const o = opts || {};
      if (!this.isOwnerAndChapterValid()) {
        return { ok: false, stale: true, reason: '档案或教材章节已切换，本次作答不再计入旧章节关卡' };
      }
      const qid = String(question.id || question.prompt || '');
      const isFirstAttempt = o.isFirstAttempt !== false && !this.answeredIds.has(qid);
      if (o.recordToProfile !== false) {
        Profile.recordAnswer(this.storage, {
          game: this.ctx.gameId || 'curriculum',
          question,
          isCorrect: Boolean(isCorrect),
          isFirstAttempt,
          usedHint: Boolean(o.usedHint),
          responseMs: o.responseMs || Math.max(300, Date.now() - (this.questionOpenedAt || Date.now())),
          rewardId: `curr-q:${this.ctx.chapterKey}:${this.ctx.stageKey}:${this.firstAttemptTotal}:${qid}`,
          now: o.now
        });
      }
      if (isFirstAttempt) {
        this.answeredIds.add(qid);
        this.firstAttemptTotal += 1;
        if (isCorrect && !o.usedHint) {
          this.firstAttemptCorrect += 1;
          if (this.ctx.isBoss) {
            const perHit = Math.ceil(this.bossMaxHp / Math.max(1, this.ctx.stageDef.targetCorrect));
            this.bossHp = Math.max(0, this.bossHp - perHit);
          }
          this.lastFeedback = `✅ 首答正确！(${this.firstAttemptCorrect}/${this.firstAttemptTotal})`;
        } else {
          if (this.ctx.isBoss) this.playerShields = Math.max(0, this.playerShields - 1);
          this.lastFeedback = `❌ 本题答错：${question.explain || '请留意知识点规律'}`;
        }
      }
      return {
        ok: true,
        isFirstAttempt,
        correct: Boolean(isCorrect),
        firstAttemptTotal: this.firstAttemptTotal,
        firstAttemptCorrect: this.firstAttemptCorrect,
        accuracy: this.firstAttemptTotal > 0 ? Math.round((this.firstAttemptCorrect / this.firstAttemptTotal) * 100) : 0,
        targetCorrect: this.ctx.stageDef.targetCorrect,
        readyToSettle: this.firstAttemptTotal >= this.ctx.stageDef.targetCorrect || (this.ctx.isBoss && this.playerShields <= 0)
      };
    }

    submitChoice(optionIndex, opts) {
      if (!this.currentQuestion) return { ok: false, reason: '请先开始挑战抽取题目' };
      const q = this.currentQuestion;
      const correct = Number(optionIndex) === q.answer;
      const res = this.recordQuestionAttempt(q, correct, opts);
      this.currentQuestion = null;
      if (res.ok && res.readyToSettle && !(opts && opts.deferSettle)) {
        const settleRes = this.settle({
          passed: !this.ctx.isBoss || this.playerShields > 0,
          now: opts && opts.now
        });
        return { ...res, settled: true, settlement: settleRes };
      }
      return res;
    }

    settle(extra) {
      if (this.settled) return this.settlement;
      const e = extra || {};
      if (!this.isOwnerAndChapterValid()) {
        this.settlement = { ok: false, stale: true, passed: false, reason: '档案或教材章节已切换，已阻止串档/串章结算' };
        return this.settlement;
      }
      const res = Curriculum.recordCurriculumStageResult(this.storage, {
        course: this.ctx.course,
        chapterKey: this.ctx.chapterKey,
        stageKey: this.ctx.stageKey,
        isBoss: this.ctx.isBoss,
        stage: this.ctx.stageIndex,
        gameId: this.ctx.gameId,
        expectedProfileId: this.ctx.ownerProfileId,
        firstAttemptTotal: this.firstAttemptTotal,
        firstAttemptCorrect: this.firstAttemptCorrect,
        leaked: Boolean(e.leaked),
        passed: e.passed !== false,
        now: e.now
      });
      this.settled = true;
      this.settlement = res;
      return res;
    }

    resetForRetry() {
      this.answeredIds.clear();
      this.firstAttemptTotal = 0;
      this.firstAttemptCorrect = 0;
      this.bossHp = this.bossMaxHp;
      this.playerShields = 3;
      this.settled = false;
      this.settlement = null;
      this.currentQuestion = null;
      this.lastFeedback = '';
    }
  }

  let activeSession = null;

  function detectGameId() {
    if (typeof window === 'undefined' || !window.location) return '';
    const m = window.location.pathname.match(/\/games\/([^/]+)\//);
    return m ? m[1] : '';
  }

  function mountInGame(opts) {
    if (typeof window === 'undefined' || typeof document === 'undefined' || !Curriculum) return null;
    const o = opts || {};
    const storage = o.storage || window.localStorage;
    const gameId = o.gameId || detectGameId();
    const launch = Curriculum.resolveCurriculumLaunch(storage, window.location.search, gameId);
    if (!launch.active) {
      if (launch.staleChapter && window.PlayLearnUI?.showToast) {
        window.PlayLearnUI.showToast(launch.reason, { type: 'error' });
      }
      return null;
    }

    const session = new CurriculumStageSession(storage, launch);
    activeSession = session;

    let bar = document.getElementById('pl-curriculum-runner');
    if (!bar) {
      bar = document.createElement('section');
      bar.id = 'pl-curriculum-runner';
      bar.setAttribute('aria-label', '教材关卡挑战栏');
      bar.style.cssText =
        'margin:10px auto;max-width:1120px;padding:12px 14px;border-radius:16px;' +
        'background:linear-gradient(135deg,#eef2ff,#f0fdf4);border:2px solid #5b50e6;' +
        'color:#1d2747;font-family:system-ui,-apple-system,sans-serif;box-shadow:0 4px 12px rgba(91,80,230,.12);';
      const mainEl = document.querySelector('main');
      if (mainEl) mainEl.prepend(bar);
      else document.body.prepend(bar);
    }

    function renderBar() {
      const sd = launch.stageDef;
      const acc = session.firstAttemptTotal > 0
        ? Math.round((session.firstAttemptCorrect / session.firstAttemptTotal) * 100)
        : 0;
      const bossHtml = launch.isBoss
        ? `<span style="font-weight:800;color:#b91c1c">${launch.boss.emoji} ${esc(launch.boss.name)} HP ${session.bossHp}/${session.bossMaxHp} · 🛡️ ${session.playerShields}</span>`
        : '';

      let bodyHtml = '';
      if (session.settled && session.settlement) {
        const sr = session.settlement;
        if (sr.passed) {
          const dupNote = sr.reward?.duplicate ? '（本关首通奖励此前已领取，本次记录刷新成绩）' : `（实得 +${sr.rewardCoins} 金币 · +${sr.rewardXp} XP）`;
          bodyHtml = `
            <div style="margin-top:8px;padding:10px;border-radius:12px;background:#dcfce7;border:1.5px solid #16a34a">
              <strong id="pl-curr-result">🏆 教材关卡已通关！实测首答 ${sr.firstAttemptCorrect}/${sr.firstAttemptTotal}（${sr.accuracy}%）${esc(dupNote)}</strong>
              <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">
                <a class="pl-btn pl-btn-sm pl-btn-primary" id="pl-curr-return-link" href="../../study/#course" style="text-decoration:none">📘 返回教材进度查看通关 →</a>
              </div>
            </div>
          `;
        } else {
          bodyHtml = `
            <div style="margin-top:8px;padding:10px;border-radius:12px;background:#fee2e2;border:1.5px solid #dc2626">
              <strong id="pl-curr-result">💔 本次未通过：${esc(sr.reason || '未达到首答正确率要求')}</strong>
              <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="pl-btn pl-btn-sm pl-btn-primary" id="pl-curr-retry-btn">🔁 重新挑战本关</button>
                <a class="pl-btn pl-btn-sm" id="pl-curr-return-link" href="../../study/#course" style="text-decoration:none">← 返回教材进度</a>
              </div>
            </div>
          `;
        }
      } else if (session.currentQuestion) {
        const q = session.currentQuestion;
        bodyHtml = `
          <div style="margin-top:8px;padding:10px;border-radius:12px;background:#fff;border:1.5px solid #c7d2fe">
            <div style="font-size:12px;font-weight:800;color:#5b50e6">章节题目 ${session.firstAttemptTotal + 1}/${sd.targetCorrect} · 知识点：${esc(q.tag || q.subject)}</div>
            <div id="pl-curr-q-prompt" style="font-size:15px;font-weight:800;margin:6px 0 8px">${esc(q.prompt)}</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:6px">
              ${(q.options || []).map((opt, idx) =>
                `<button type="button" class="pl-btn pl-btn-sm" data-curr-opt="${idx}">${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`
              ).join('')}
            </div>
          </div>
        `;
      } else if (o.deferNativeSettle && session.firstAttemptTotal >= sd.targetCorrect) {
        bodyHtml = `
          <div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:#fef3c7;border:1.5px solid #f59e0b;font-size:13px;font-weight:800">
            🏰 章节首答已完成（${session.firstAttemptCorrect}/${session.firstAttemptTotal}，${acc}%），请继续守住本波防线且不漏怪完成通关！
            <a class="pl-btn pl-btn-sm" id="pl-curr-return-link" href="../../study/#course" style="margin-left:8px;text-decoration:none">← 返回教材进度</a>
          </div>
        `;
      } else {
        bodyHtml = `
          <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <button type="button" class="pl-btn pl-btn-sm pl-btn-primary" id="pl-curr-draw-btn">
              ${session.firstAttemptTotal === 0 ? `🎯 开始本关教材答题（需完成 ${sd.targetCorrect} 题，首答 ≥${sd.minAccuracy}%）` : `➡️ 继续下一道章节题（${session.firstAttemptTotal}/${sd.targetCorrect}）`}
            </button>
            <a class="pl-btn pl-btn-sm" id="pl-curr-return-link" href="../../study/#course" style="text-decoration:none">← 返回教材进度</a>
          </div>
        `;
      }

      bar.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <span style="font-size:12px;font-weight:900;color:#5b50e6">📘 教材关卡模式 · ${esc(launch.course.book || '人教版')} · ${esc(launch.chapter.unit)}</span>
            <div style="font-size:15px;font-weight:900;margin-top:2px">${esc(sd.title)} <small style="font-weight:700;color:#0f766e">（通关奖励 +${sd.rewardCoins}币 +${sd.rewardXp}XP）</small></div>
          </div>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:13px">
            ${bossHtml}
            <span id="pl-curr-progress" style="font-weight:800">首答进度 ${session.firstAttemptCorrect}/${session.firstAttemptTotal}（目标 ${sd.targetCorrect} 题 · ${acc}%）</span>
          </div>
        </div>
        ${session.lastFeedback ? `<div style="font-size:12px;margin-top:4px;color:#334155">${esc(session.lastFeedback)}</div>` : ''}
        ${bodyHtml}
      `;

      bar.querySelector('#pl-curr-draw-btn')?.addEventListener('click', () => {
        session.drawNextQuestion();
        renderBar();
      });
      bar.querySelector('#pl-curr-retry-btn')?.addEventListener('click', () => {
        session.resetForRetry();
        session.drawNextQuestion();
        renderBar();
      });
      bar.querySelectorAll('[data-curr-opt]').forEach(btn => {
        btn.addEventListener('click', () => {
          const r = session.submitChoice(Number(btn.dataset.currOpt), {
            deferSettle: o.deferNativeSettle === true
          });
          if (window.PlayLearnAudio) window.PlayLearnAudio.play(r.correct ? 'correct' : 'wrong');
          if (r.settled && r.settlement?.passed) {
            window.PlayLearnUI?.celebrateReward?.('📘 教材关卡已通关！', `+${r.settlement.rewardCoins} 金币 · +${r.settlement.rewardXp} XP`);
          }
          renderBar();
        });
      });
    }

    session._render = renderBar;
    renderBar();
    return session;
  }

  function getActiveSession() {
    return activeSession;
  }

  return {
    CurriculumStageSession,
    mountInGame,
    getActiveSession
  };
});
