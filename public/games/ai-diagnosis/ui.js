/* PlayLearn V6.8 · AI 学习诊断中心交互界面与 7/30/90 天趋势画布 */
(function () {
  const Engine = window.AIDiagnosisEngine;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const storage = window.localStorage;

  if (!Engine) return;

  const engine = new Engine(storage);
  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  let activeDays = 7;
  const trendCanvas = document.getElementById('trend-canvas');
  const tctx = trendCanvas.getContext('2d');

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function drawTrendChart(series) {
    const w = trendCanvas.width, h = trendCanvas.height;
    tctx.clearRect(0, 0, w, h);
    tctx.fillStyle = '#fffdf8';
    tctx.fillRect(0, 0, w, h);

    const padL = 38, padR = 16, padT = 18, padB = 30;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const maxVal = Math.max(5, ...series.points.map(p => p.total));

    // 参考网格
    tctx.strokeStyle = '#e2e8f0';
    tctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (plotH * i) / 4;
      tctx.beginPath();
      tctx.moveTo(padL, y);
      tctx.lineTo(w - padR, y);
      tctx.stroke();
    }

    const n = series.points.length;
    const barW = Math.max(3, Math.floor((plotW / n) * 0.65));
    const stepX = plotW / Math.max(1, n);

    series.points.forEach((pt, idx) => {
      const x = padL + idx * stepX + (stepX - barW) / 2;
      const bh = (pt.total / maxVal) * plotH;
      const y = padT + plotH - bh;
      tctx.fillStyle = pt.total > 0 ? '#6651ce' : '#e2e8f0';
      tctx.fillRect(x, pt.total > 0 ? y : padT + plotH - 2, barW, pt.total > 0 ? bh : 2);

      // 日期刻度稀疏显示
      const stride = n <= 7 ? 1 : (n <= 30 ? 5 : 15);
      if (idx % stride === 0 || idx === n - 1) {
        tctx.fillStyle = '#51607a';
        tctx.font = '700 10px sans-serif';
        tctx.textAlign = 'center';
        tctx.fillText(pt.label, x + barW / 2, h - 10);
      }
    });

    tctx.fillStyle = '#51607a';
    tctx.font = '800 10px sans-serif';
    tctx.textAlign = 'right';
    tctx.fillText(String(maxVal), padL - 6, padT + 6);
    tctx.fillText('0', padL - 6, padT + plotH + 4);
  }

  function renderPaper() {
    if (!engine.activePaper) engine.buildSmartQuiz(5);
    const p = engine.activePaper;
    const host = document.getElementById('paper-area');
    if (p.questions.length === 0) {
      host.innerHTML = '<p class="mini-note">题库暂未加载完成，请刷新重试。</p>';
      return;
    }
    if (p.finished) {
      host.innerHTML = `
        <div class="paper-q">
          <h3>🏆 本轮智能组卷已完成！</h3>
          <p style="font-weight:800">真实成绩：${p.correct} / ${p.questions.length}（已自动写入学习档案并奖励金币）</p>
          <button type="button" class="pl-btn pl-btn-sm pl-btn-primary" id="btn-paper-again">再来一组针对练习</button>
        </div>
      `;
      host.querySelector('#btn-paper-again').addEventListener('click', () => {
        engine.buildSmartQuiz(5);
        renderPaper();
      });
      return;
    }
    const q = p.questions[p.index];
    host.innerHTML = `
      <div class="paper-q">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
          <span class="pl-pill pl-pill-purple">第 ${p.index + 1}/${p.questions.length} 题 · ${esc(q._reason || q.tag)}</span>
          <button type="button" class="pl-btn pl-btn-sm" id="btn-paper-hint">💡 看思路提示</button>
        </div>
        <div style="font-size:15px;font-weight:900;margin:8px 0">${esc(q.prompt)}</div>
        <div id="paper-hint-box" class="mini-note" hidden></div>
        <div class="paper-opts">
          ${q.options.map((o, i) => `<button type="button" class="pl-btn pl-btn-sm" data-popt="${i}">${esc(o)}</button>`).join('')}
        </div>
      </div>
    `;
    host.querySelector('#btn-paper-hint').addEventListener('click', () => {
      const hint = engine.useHintOnCurrent();
      const hb = host.querySelector('#paper-hint-box');
      hb.hidden = false;
      hb.textContent = `💡 ${hint}`;
    });
    host.querySelectorAll('[data-popt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = engine.submitPaperAnswer(Number(btn.dataset.popt));
        if (Audio) Audio.play(res.isCorrect ? 'correct' : 'wrong');
        if (UI) UI.showToast(res.isCorrect ? '✅ 答对啦！薄弱点掌握度提升！' : `正确答案：${res.correctText}`, { type: res.isCorrect ? 'reward' : 'error' });
        renderAll();
      });
    });
  }

  function renderAll() {
    const mastery = engine.buildMasteryMap();
    document.getElementById('hud-grade').textContent = `题包：${mastery.enabledPacks.join(' / ')}`;
    document.getElementById('hud-samples').textContent = `真实样本 ${mastery.totalSamples} 题`;
    document.getElementById('chk-diag-ai').checked = Boolean(engine.saveData.parentAiConsent);

    document.getElementById('subject-cards').innerHTML = mastery.subjects.map(s => `
      <div class="subj-card">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>${s.label}</span>
          <span class="${s.dataSource === 'observed' ? 'tag-real' : 'tag-empty'}">${s.dataSource === 'observed' ? '实测' : '暂无数据'}</span>
        </div>
        <div class="subj-rate">${s.firstTryRate !== null ? `${s.firstTryRate}%` : '—'}</div>
        <small style="color:#51607a">累计 ${s.total} 题 · 动态难度 ${s.difficultyLabel}${s.avgResponseMs ? ` · 均速 ${(s.avgResponseMs / 1000).toFixed(1)}s` : ''}</small>
      </div>
    `).join('');

    document.getElementById('tag-matrix').innerHTML = mastery.tags.length === 0
      ? '<span class="tag-empty">尚无知识点实测记录，完成任意答题或下方智能组卷后将自动点亮掌握地图。</span>'
      : mastery.tags.map(t => `
          <span class="tag-chip level-${t.level}">
            ${esc(t.subjectLabel)}·${esc(t.tag)}：${t.firstTryRate}% (${t.firstTryCorrect}/${t.firstTryTotal})
          </span>
        `).join('');

    const series = engine.getTrendSeries(activeDays);
    drawTrendChart(series);
    document.getElementById('trend-summary').textContent =
      `近 ${series.days} 天真实累计作答 ${series.totalAnswers} 题 · 活跃 ${series.activeDays} 天 · 综合正确率 ${series.overallAccuracy !== null ? series.overallAccuracy + '%' : '暂无实测'}`;

    const causes = engine.analyzeErrorCauses();
    document.getElementById('error-causes').innerHTML = causes.causes.map(c => `
      <div class="info-row">
        <div style="margin-bottom:4px">
          <strong>${esc(c.title)}</strong>
          <span class="${c.dataSource === 'observed' ? 'tag-real' : (c.dataSource === 'no-data' ? 'tag-empty' : 'tag-est')}">
            ${c.dataSource === 'observed' ? '真实观察' : (c.dataSource === 'no-data' ? '样本不足' : '基于数据推算')}
          </span>
        </div>
        <div>${esc(c.detail)}</div>
      </div>
    `).join('');

    const forgetting = engine.predictForgetting();
    document.getElementById('forgetting-list').innerHTML = forgetting.length === 0
      ? '<div class="info-row">🎉 当前错题本为空，无待复习遗忘风险项！</div>'
      : forgetting.slice(0, 6).map(f => `
          <div class="info-row">
            <div style="display:flex;justify-content:space-between;gap:6px">
              <strong>${esc(f.subjectLabel)} · ${esc(f.tag)}</strong>
              <span class="tag-est">推算保留率 ${f.estimatedRetentionPct}% ${f.isDue ? '· ⏰ 已到期' : ''}</span>
            </div>
            <div style="margin-top:4px">${esc(f.prompt)}</div>
            <small style="color:#51607a">${esc(f.basis)}</small>
          </div>
        `).join('');

    const weekPlan = engine.buildNextWeekPlan();
    document.getElementById('week-plan-grid').innerHTML = weekPlan.map(d => `
      <div class="day-card">
        <div>${esc(d.day)} · ⏱️ ${d.minutes} 分钟</div>
        <div style="color:#432ea3">${esc(d.focus)}</div>
        <small style="color:#51607a">${esc(d.reason)}</small>
        <a class="pl-btn pl-btn-sm" href="${esc(d.href)}">${esc(d.gameLabel)} →</a>
      </div>
    `).join('');

    renderPaper();
  }

  document.getElementById('trend-tabs').addEventListener('click', e => {
    const btn = e.target.closest('[data-days]');
    if (!btn) return;
    activeDays = Number(btn.dataset.days) || 7;
    document.querySelectorAll('#trend-tabs .pl-tab').forEach(b => b.classList.toggle('is-active', b === btn));
    if (Audio) Audio.play('click');
    renderAll();
  });

  document.getElementById('chk-diag-ai').addEventListener('change', e => {
    engine.setParentAiConsent(e.target.checked);
  });

  document.getElementById('btn-ai-summary').addEventListener('click', async () => {
    const box = document.getElementById('ai-narrative-box');
    box.hidden = false;
    box.textContent = '正在分析真实学习档案…';
    const res = await engine.generateDiagnosticNarrative({ useAi: engine.saveData.parentAiConsent });
    box.textContent = res.text;
    if (Audio) Audio.play('chime');
  });

  document.getElementById('btn-gen-paper').addEventListener('click', () => {
    engine.buildSmartQuiz(5);
    if (Audio) Audio.play('click');
    renderPaper();
  });

  renderAll();
})();
