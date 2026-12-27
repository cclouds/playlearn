/* PlayLearn V4.5 · AI 私人学习教练交互 */
(function () {
  const Questions = window.PlayLearnQuestions;
  const Audio = window.PlayLearnAudio;
  const engine = new window.AICoachEngine();

  function esc(t) {
    return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function render() {
    const st = engine.getState();
    document.getElementById('coach-mode-badge').textContent = st.aiConfigured
      ? `🤖 已连接家长中心大模型（离线自动回退本地教练） · 已完成引导讲题 ${st.socraticSessions} 次`
      : `🛡️ 本地智能教练模式（未配置大模型也能完整规划与分步讲题） · 已完成引导讲题 ${st.socraticSessions} 次`;

    document.getElementById('plan-headline').textContent = st.plan.headline;
    const stepsEl = document.getElementById('plan-steps');
    stepsEl.innerHTML = st.plan.steps.map(step => {
      const done = Boolean(st.completedSteps[`${st.plan.date}:${step.id}`]);
      return `
        <article class="plan-step${done ? ' is-done' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>${step.icon} ${esc(step.title)}</strong>
            <small style="color:#5a6585">约 ${step.minutes} 分钟</small>
          </div>
          <small style="color:#5a6585">${esc(step.reason)}</small>
          <div style="display:flex;gap:8px;margin-top:auto;flex-wrap:wrap">
            <a class="pill-btn" href="${step.href}">${esc(step.actionLabel)}</a>
            <button type="button" class="pill-btn${done ? ' gold' : ''}" data-toggle-step="${step.id}">${done ? '✅ 已完成' : '标记完成'}</button>
          </div>
        </article>
      `;
    }).join('');
    stepsEl.querySelectorAll('[data-toggle-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        engine.toggleStepDone(btn.dataset.toggleStep);
        render();
      });
    });

    const wrongEl = document.getElementById('coach-wrong-list');
    if (st.wrongPool.length === 0) {
      wrongEl.innerHTML = '<div style="color:#5a6585;font-size:13px;font-weight:700">🎉 错题本目前空空如也！可以点右上角「抽一道示范题练手」体验引导式讲题。</div>';
    } else {
      wrongEl.innerHTML = st.wrongPool.slice(0, 8).map((w, idx) => `
        <div class="wrong-item">
          <div>
            <small style="font-weight:800;color:#6651ce">${esc(w.tag || '错题')}</small>
            <div style="font-weight:800">${esc(w.prompt)}</div>
          </div>
          <button type="button" class="pill-btn primary" data-tutor-wrong="${idx}">💡 引导讲题</button>
        </div>
      `).join('');
      wrongEl.querySelectorAll('[data-tutor-wrong]').forEach(btn => {
        btn.addEventListener('click', () => {
          const q = st.wrongPool[Number(btn.dataset.tutorWrong)];
          engine.startSocraticTutor(q);
          render();
        });
      });
    }

    renderTutor(st.activeTutor);
  }

  function renderTutor(tutor) {
    const box = document.getElementById('tutor-box');
    if (!tutor) {
      box.innerHTML = '';
      return;
    }
    const q = tutor.question;
    box.innerHTML = `
      <div style="border-top:2px dashed #c9d9f5;padding-top:12px">
        <strong style="font-size:16px">📌 当前讲题：${esc(q.prompt)}</strong>
        ${tutor.steps.filter(s => s.stage <= tutor.revealedStage).map(s => `
          <div class="socratic-step${s.stage === 4 ? ' is-final' : ''}">
            <div>${esc(s.title)}</div>
            <div style="font-weight:600;margin-top:4px">${esc(s.content)}</div>
          </div>
        `).join('')}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
          ${tutor.revealedStage < 3 ? `<button type="button" class="pill-btn gold" id="btn-next-hint">👉 看下一步启发提示 (${tutor.revealedStage}/3)</button>` : ''}
        </div>
        ${!tutor.answered ? `
          <div class="opts">
            ${(q.options || []).map((opt, idx) => `<button type="button" class="opt-btn" data-try-opt="${idx}">${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`).join('')}
          </div>
        ` : `<div style="margin-top:8px;font-weight:900;color:${tutor.userCorrect ? '#16766b' : '#b83b3b'}">${tutor.userCorrect ? '🎉 顺着思路选对啦！你已经掌握解题方法！' : '💪 没关系，结合第四步解析再理解一遍就彻底懂了！'}</div>`}
        <form id="tutor-ask-form" style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
          <input id="tutor-ask-input" type="text" placeholder="还有不懂的地方？向教练追问（如：为什么不是另一个选项？）" style="flex:1;min-width:220px;padding:10px 12px;border-radius:12px;border:2px solid #202b4c;font:700 14px/1 inherit">
          <button type="submit" class="pill-btn primary">💬 追问教练</button>
        </form>
        ${tutor.aiFollowUp ? `<div class="socratic-step" style="background:#fffdf2;border-color:#e0b354">${esc(tutor.aiFollowUp)}</div>` : ''}
      </div>
    `;

    const hintBtn = document.getElementById('btn-next-hint');
    if (hintBtn) hintBtn.addEventListener('click', () => {
      engine.nextSocraticHint();
      render();
    });
    box.querySelectorAll('[data-try-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = engine.submitTutorTry(Number(btn.dataset.tryOpt));
        if (Audio) Audio.play(res.correct ? 'correct' : 'wrong');
        render();
      });
    });
    const askForm = document.getElementById('tutor-ask-form');
    if (askForm) askForm.addEventListener('submit', async ev => {
      ev.preventDefault();
      const val = document.getElementById('tutor-ask-input').value.trim();
      if (!val) return;
      await engine.askTutorFollowUp(val);
      render();
    });
  }

  document.getElementById('btn-refresh-plan').addEventListener('click', async () => {
    const btn = document.getElementById('btn-refresh-plan');
    btn.disabled = true;
    btn.textContent = '⏳ 正在分析学情…';
    await engine.generateDailyPlan({ useAi: true });
    btn.disabled = false;
    btn.textContent = '✨ 重新生成今日计划';
    render();
  });

  document.getElementById('btn-sample-tutor').addEventListener('click', () => {
    const q = Questions.pickQuestion('math', { enabledPacks: ['grade3-core'] });
    engine.startSocraticTutor(q);
    render();
  });

  document.getElementById('btn-audio').addEventListener('click', () => {
    if (Audio) Audio.toggleMuted();
    document.getElementById('btn-audio').textContent = Audio && Audio.isMuted() ? '🔇 静音' : '🔊 音效';
  });

  render();
})();
