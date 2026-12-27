/* PlayLearn V6.5 · 魔法炼金实验室交互界面 */
(function () {
  const Engine = window.AlchemyLabEngine;
  const Data = window.AlchemyLabData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const storage = window.localStorage;

  if (!Engine || !Data) return;

  const game = new Engine(storage);
  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  let slotA = null;
  let slotB = null;

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function findEl(id) {
    return Data.ELEMENTS.find(e => e.id === id);
  }

  function renderSlots() {
    const a = findEl(slotA);
    const b = findEl(slotB);
    document.getElementById('slot-a').textContent = a ? `${a.icon} ${a.name} (${a.symbol})` : '槽位 A：点击元素放入';
    document.getElementById('slot-b').textContent = b ? `${b.icon} ${b.name} (${b.symbol})` : '槽位 B：点击元素放入';
  }

  function render() {
    const profile = Profile ? Profile.loadProfile(storage) : null;
    document.getElementById('hud-coins').textContent = `🪙 ${(profile && profile.islandHome && profile.islandHome.coins) || 0}`;
    document.getElementById('hud-recipes').textContent = `📖 已发现 ${game.saveData.discoveredRecipes.length}/${Data.RECIPES.length} 配方`;

    document.getElementById('element-grid').innerHTML = Data.ELEMENTS.map(e => `
      <button type="button" class="el-btn${e.kind === 'fantasy' ? ' is-fantasy' : ''}" data-el="${e.id}">
        <span style="font-size:22px">${e.icon}</span>
        <span>${esc(e.name)}</span>
        <small style="color:#64748b">${esc(e.symbol)} · ${e.kind === 'fantasy' ? '幻想' : '真实'}</small>
      </button>
    `).join('');

    document.getElementById('exp-list').innerHTML = Data.SAFE_EXPERIMENTS.map(ex => {
      const done = game.saveData.experimentsCleared.includes(ex.id);
      return `<div class="exp-card${done ? ' is-done' : ''}">
        <div>${esc(ex.name)} ${done ? '✅ 已完成' : ''}</div>
        <small style="color:#115e54">🛡️ 安全守则：${esc(ex.safety)}</small>
        <small style="color:#334155">👀 虚拟现象：${esc(ex.observation)}</small>
        <div style="margin-top:4px;font-weight:900">问答：${esc(ex.quiz.prompt)}</div>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px">
          ${ex.quiz.options.map((o, i) => `<button type="button" class="pl-btn pl-btn-sm" data-exp="${ex.id}" data-opt="${i}">${esc(o)}</button>`).join('')}
        </div>
      </div>`;
    }).join('');

    document.getElementById('recipe-book').innerHTML = Data.RECIPES.map(r => {
      const found = game.saveData.discoveredRecipes.includes(r.id);
      return `<div class="exp-card${found ? ' is-done' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
          <span>${found ? `${r.icon} ${esc(r.name)}` : '❓ 未发现配方'}</span>
          <span class="${r.isRealScience ? 'badge-real' : 'badge-fantasy'}">${esc(r.categoryLabel)}</span>
        </div>
        <small style="color:#51607a">${found ? esc(r.fact) : `线索：尝试组合 2 种${r.isRealScience ? '真实化学材料' : '奇幻元素'}`}</small>
      </div>`;
    }).join('');

    renderSlots();
  }

  document.getElementById('element-grid').addEventListener('click', e => {
    const btn = e.target.closest('[data-el]');
    if (!btn) return;
    if (!slotA) slotA = btn.dataset.el;
    else if (!slotB) slotB = btn.dataset.el;
    else { slotA = btn.dataset.el; slotB = null; }
    if (Audio) Audio.play('bubble');
    renderSlots();
  });

  document.getElementById('btn-clear-slots').addEventListener('click', () => {
    slotA = null;
    slotB = null;
    document.getElementById('combine-result').hidden = true;
    renderSlots();
  });

  document.getElementById('btn-combine').addEventListener('click', () => {
    const res = game.combine(slotA, slotB);
    const box = document.getElementById('combine-result');
    box.hidden = false;
    if (!res.ok) {
      box.textContent = res.error;
      if (Audio) Audio.play('wrong');
      return;
    }
    if (!res.matched) {
      box.textContent = res.message;
      if (Audio) Audio.play('bubble');
      return;
    }
    const r = res.recipe;
    if (Audio) Audio.play('craft');
    if (res.isNew && UI) UI.celebrateReward(`新发现：${r.name}`, r.categoryLabel);
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
        <strong>${r.icon} ${esc(r.name)}</strong>
        <span class="${r.isRealScience ? 'badge-real' : 'badge-fantasy'}">${esc(r.categoryLabel)}</span>
      </div>
      <div>${esc(r.fact)}</div>
    `;
    render();
  });

  document.getElementById('exp-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-exp]');
    if (!btn) return;
    const res = game.completeExperimentQuiz(btn.dataset.exp, Number(btn.dataset.opt));
    if (Audio) Audio.play(res.isCorrect ? 'correct' : 'wrong');
    if (UI) UI.showToast(res.isCorrect ? `✅ 实验掌握！${res.explain}` : `💡 ${res.explain}`, { type: res.isCorrect ? 'reward' : 'error' });
    render();
  });

  render();
})();
