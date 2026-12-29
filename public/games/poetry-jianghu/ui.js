/* PlayLearn V4.4 · 语文诗词江湖交互 */
(function () {
  const Audio = window.PlayLearnAudio;
  const engine = new window.PoetryJianghuEngine();
  let activeMode = 'feihua';
  let activeKw = '月';
  let feedback = '';
  let feedbackErr = false;

  function esc(t) {
    return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderStats() {
    const r = engine.record;
    document.getElementById('pj-stats').innerHTML = `
      <span class="chip">🎖️ 称号：${esc(r.rankTitle)}</span>
      <span class="chip">🏆 最高分 ${r.bestScore}</span>
      <span class="chip">✅ 累计答对 ${r.totalSolved} 题</span>
    `;
  }

  function renderStage() {
    renderStats();
    document.getElementById('feihua-kw-bar').hidden = activeMode !== 'feihua';
    const box = document.getElementById('stage-box');
    const s = engine.session;
    if (!s) return;
    if (s.finished) {
      box.innerHTML = `
        <h2>🏆 ${esc(s.title)} · 闯关完成！</h2>
        <div class="stats-row">
          <span class="chip">本场得分 ${s.score}</span>
          <span class="chip">答对 ${s.solved} / ${s.rounds.length} 题</span>
        </div>
        ${feedback ? `<div class="feedback${feedbackErr ? ' is-err' : ''}">${esc(feedback)}</div>` : ''}
        <div style="margin-top:12px">
          <button type="button" class="pill-btn" id="pj-replay-btn" style="background:#ffce53">🔁 再战一局</button>
        </div>
      `;
      document.getElementById('pj-replay-btn').addEventListener('click', () => start(activeMode, activeKw));
      if (window.PlayLearnShell && typeof window.PlayLearnShell.showResult === 'function') {
        const rate = s.rounds.length ? Math.round((s.solved / s.rounds.length) * 100) : 100;
        const stars = rate >= 90 ? 3 : (rate >= 60 ? 2 : 1);
        window.PlayLearnShell.showResult({
          title: `${s.title} · 闯关完成`,
          subtitle: feedback || '吟诗对句功力精进！',
          stars,
          stats: [
            { label: '本场得分', value: s.score },
            { label: '答对题数', value: `${s.solved}/${s.rounds.length}` },
            { label: '正确率', value: `${rate}%` }
          ],
          continueLabel: '切换其他擂台',
          onContinue: () => {},
          onReplay: () => start(activeMode, activeKw)
        });
      }
      return;
    }

    const cur = engine.getCurrentRound();
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <strong>${esc(s.title)} · 第 ${s.index + 1} / ${s.rounds.length} 关</strong>
        <span class="chip">得分 ${s.score} · 🔥 连对 ${s.streak}</span>
      </div>
      ${cur.npcSay ? `<div class="npc-bubble">🧙‍♂️ ${esc(cur.npcSay)}</div>` : ''}
      <h3 style="margin:10px 0">${esc(cur.prompt)}</h3>
      <div class="opts">
        ${cur.options.map((opt, idx) => `<button type="button" class="opt-btn" data-opt="${idx}">${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`).join('')}
      </div>
      ${s.mode === 'feihua' ? `
        <form id="feihua-text-form" style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
          <input id="feihua-text-input" type="text" placeholder="也可以直接输入一句含「${esc(s.keyword)}」字的古诗…" style="flex:1;min-width:200px;padding:10px 12px;border-radius:12px;border:2px solid #202b4c;font:700 14px/1 inherit">
          <button type="submit" class="pill-btn" style="background:#ffce53">✍️ 行令提交</button>
        </form>
      ` : ''}
      ${feedback ? `<div class="feedback${feedbackErr ? ' is-err' : ''}">${esc(feedback)}</div>` : ''}
    `;

    box.querySelectorAll('[data-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = engine.submitAnswer(Number(btn.dataset.opt));
        if (!res.ok) return;
        if (Audio) Audio.play(res.finished ? 'victory' : (res.correct ? 'correct' : 'wrong'));
        feedbackErr = !res.correct;
        feedback = res.correct
          ? `妙哉！${res.explain}`
          : `惜败一招！正确答案：${res.correctOption}（${res.explain}）`;
        renderStage();
      });
    });

    const textForm = document.getElementById('feihua-text-form');
    if (textForm) {
      textForm.addEventListener('submit', ev => {
        ev.preventDefault();
        const val = document.getElementById('feihua-text-input').value;
        const res = engine.submitFeihuaText(val);
        if (!res.ok) {
          feedbackErr = true;
          feedback = res.reason;
          renderStage();
          return;
        }
        if (Audio) Audio.play('correct');
        feedbackErr = false;
        feedback = `好诗！「${val.trim()}」成功接住飞花令！`;
        renderStage();
      });
    }
  }

  function start(mode, kw) {
    activeMode = mode;
    if (kw) activeKw = kw;
    feedback = '';
    feedbackErr = false;
    document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('is-active', b.dataset.mode === mode));
    document.querySelectorAll('[data-kw]').forEach(b => b.classList.toggle('is-active', b.dataset.kw === activeKw));
    engine.startMode(mode, { keyword: activeKw });
    renderStage();
  }

  document.querySelectorAll('[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => start(btn.dataset.mode, activeKw));
  });
  document.querySelectorAll('[data-kw]').forEach(btn => {
    btn.addEventListener('click', () => start('feihua', btn.dataset.kw));
  });
  document.getElementById('btn-audio').addEventListener('click', () => {
    if (Audio) Audio.toggleMuted();
    document.getElementById('btn-audio').textContent = Audio && Audio.isMuted() ? '🔇 静音' : '🔊 音效';
  });

  start('feihua', '月');
})();
