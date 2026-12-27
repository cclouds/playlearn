/* PlayLearn V6.4 · 文明发展史全景演化渲染与交互 */
(function () {
  const Engine = window.CivHistoryEngine;
  const Data = window.CivHistoryData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const storage = window.localStorage;

  if (!Engine || !Data) return;

  const game = new Engine(storage);
  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  const canvas = document.getElementById('civ-canvas');
  const ctx = canvas.getContext('2d');
  const quizDlg = document.getElementById('civ-quiz-dialog');
  let activeTechId = null;

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function drawCivPanorama() {
    const { saveData, currentEra } = game.getState();
    const w = canvas.width, h = canvas.height;
    const era = saveData.eraIndex;

    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.7);
    sky.addColorStop(0, currentEra.sky);
    sky.addColorStop(1, '#fffdf5');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 远山与大河
    ctx.fillStyle = era >= 4 ? '#94a3b8' : '#86efac';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.68);
    ctx.quadraticCurveTo(w * 0.25, h * 0.42, w * 0.5, h * 0.64);
    ctx.quadraticCurveTo(w * 0.78, h * 0.45, w, h * 0.66);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = currentEra.ground;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, h * 0.84, w, 24);

    // 随时代真实演变的地标建筑群
    ctx.strokeStyle = '#202b4c';
    ctx.lineWidth = 2.5;
    if (era === 0) {
      // 原始茅屋与篝火
      for (let i = 0; i < 3; i++) {
        const bx = 130 + i * 180;
        ctx.fillStyle = '#b45309';
        ctx.beginPath(); ctx.moveTo(bx - 36, 232); ctx.lineTo(bx, 178); ctx.lineTo(bx + 36, 232); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.font = '32px sans-serif'; ctx.fillText('🔥', 360, 230);
    } else if (era === 1) {
      // 梯田与泥砖城邦
      ctx.fillStyle = '#eab308';
      ctx.fillRect(60, 234, 200, 32);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(340, 165, 110, 68); ctx.strokeRect(340, 165, 110, 68);
      ctx.fillRect(480, 180, 90, 53); ctx.strokeRect(480, 180, 90, 53);
    } else if (era === 2) {
      // 青铜宫殿与城墙
      ctx.fillStyle = '#b45309';
      ctx.fillRect(90, 195, 580, 38); ctx.strokeRect(90, 195, 580, 38);
      ctx.fillStyle = '#991b1b';
      ctx.beginPath(); ctx.moveTo(280, 195); ctx.lineTo(380, 130); ctx.lineTo(480, 195); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (era === 3) {
      // 书院与大航海帆船
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(120, 155, 160, 78); ctx.strokeRect(120, 155, 160, 78);
      ctx.font = '46px sans-serif'; ctx.fillText('⛵', 460, 294); ctx.fillText('⛵', 580, 292);
    } else if (era === 4) {
      // 蒸汽工坊与铁路
      ctx.fillStyle = '#475569';
      ctx.fillRect(140, 130, 140, 102); ctx.strokeRect(140, 130, 140, 102);
      ctx.fillRect(320, 108, 34, 124); ctx.strokeRect(320, 108, 34, 124);
      ctx.font = '42px sans-serif'; ctx.fillText('🚂', 470, 230);
    } else {
      // 未来生态科技城
      const towers = [[120, 115, 64], [210, 80, 76], [320, 58, 92], [440, 96, 72], [540, 125, 68]];
      for (const [tx, ty, tw] of towers) {
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(tx, ty, tw, 232 - ty); ctx.strokeRect(tx, ty, tw, 232 - ty);
        ctx.fillStyle = '#ffce53';
        for (let wy = ty + 14; wy < 214; wy += 20) {
          ctx.fillRect(tx + 12, wy, tw - 24, 8);
        }
      }
      ctx.font = '32px sans-serif'; ctx.fillText('🛰️', 630, 68);
    }

    ctx.fillStyle = '#202b4c';
    ctx.font = '900 15px sans-serif';
    ctx.fillText(`${currentEra.icon} ${currentEra.name}（${currentEra.year}） · 人口 ${saveData.population} · 奇观 ${saveData.builtWonders.length}/6`, 16, 28);
  }

  function render() {
    const { saveData, currentEra, canAdvanceEra } = game.getState();
    const profile = Profile ? Profile.loadProfile(storage) : null;

    document.getElementById('hud-era').textContent = `时代 ${saveData.eraIndex + 1}/6 · ${currentEra.name}`;
    document.getElementById('hud-coins').textContent = `🪙 ${(profile && profile.islandHome && profile.islandHome.coins) || 0}`;
    document.getElementById('civ-title').textContent = `${currentEra.icon} ${currentEra.name} · 第 ${saveData.turn} 纪元`;
    document.getElementById('civ-year').textContent = `${currentEra.year} · 人口 ${saveData.population} · 已收藏文物 ${saveData.artifacts.length} 件`;

    document.getElementById('era-timeline').innerHTML = Data.ERAS.map((e, i) => `
      <span class="era-pill${i < saveData.eraIndex ? ' is-done' : (i === saveData.eraIndex ? ' is-current' : '')}">
        ${e.icon} ${i + 1}. ${e.name}
      </span>
    `).join('');

    const r = saveData.resources;
    document.getElementById('res-strip').innerHTML = `
      <span class="pl-pill">🌾 粮食 ${r.food}</span>
      <span class="pl-pill pl-pill-gold">🧱 建材 ${r.materials}</span>
      <span class="pl-pill pl-pill-purple">💡 知识 ${r.knowledge}</span>
      <span class="pl-pill pl-pill-mint">⚡ 能源 ${r.energy}</span>
      <span class="pl-pill">👥 人口 ${saveData.population}</span>
    `;

    const advBtn = document.getElementById('btn-era-advance');
    advBtn.disabled = !canAdvanceEra;
    advBtn.textContent = saveData.eraIndex >= Data.ERAS.length - 1 ? '🌟 已达科技城市巅峰' : '🌟 跨入下一时代';

    document.getElementById('build-grid').innerHTML = Data.BUILDINGS.map(b => {
      const lvl = saveData.buildings[b.id] || 0;
      const cost = Math.round(b.costMat * (1 + lvl * 0.45));
      const locked = saveData.eraIndex < b.minEra;
      return `<div class="civ-card">
        <div>${b.name} · Lv.${lvl}</div>
        <small style="color:#51607a">${b.desc}</small>
        <button type="button" class="pl-btn pl-btn-sm pl-btn-primary" data-build="${b.id}" ${locked || r.materials < cost ? 'disabled' : ''}>
          ${locked ? `需 ${Data.ERAS[b.minEra].name}` : `建造 (建材 ${cost})`}
        </button>
      </div>`;
    }).join('');

    document.getElementById('tech-list').innerHTML = Data.TECHS.map(t => {
      const done = saveData.unlockedTechs.includes(t.id);
      const locked = t.era > saveData.eraIndex;
      return `<div class="civ-card${done ? ' is-unlocked' : ''}">
        <div>${Data.ERAS[t.era].icon} ${esc(t.name)} ${done ? '✅' : ''}</div>
        <small style="color:#51607a">解锁文物：🏺 ${esc(t.artifact)} · 需知识 ${t.costKnow}</small>
        ${done ? '' : `<button type="button" class="pl-btn pl-btn-sm pl-btn-purple" data-tech="${t.id}" ${locked || r.knowledge < t.costKnow ? 'disabled' : ''}>${locked ? '后续时代' : '答题研发'}</button>`}
      </div>`;
    }).join('');

    const w = currentEra.wonder;
    const wBuilt = saveData.builtWonders.includes(w.id);
    document.getElementById('wonder-box').innerHTML = `
      <div class="civ-card${wBuilt ? ' is-unlocked' : ''}">
        <div>🏛️ 本时代奇观：${esc(w.name)} ${wBuilt ? '✅ 已建成' : ''}</div>
        <small style="color:#51607a">${esc(w.desc)}</small>
        ${wBuilt ? '' : `<button type="button" class="pl-btn pl-btn-sm pl-btn-primary" id="btn-build-wonder" ${r.materials < w.costMat ? 'disabled' : ''}>建造奇观 (建材 ${w.costMat})</button>`}
      </div>
      <div class="civ-card">
        <div>🏺 文明文物馆 (${saveData.artifacts.length}/${Data.TECHS.length})</div>
        <small style="color:#51607a">${saveData.artifacts.length > 0 ? saveData.artifacts.join(' · ') : '研发时代科技即可收藏珍贵文物！'}</small>
      </div>
    `;

    const wb = document.getElementById('btn-build-wonder');
    if (wb) {
      wb.addEventListener('click', () => {
        const res = game.buildEraWonder();
        if (Audio) Audio.play(res.ok ? 'victory' : 'wrong');
        if (res.ok && UI) UI.celebrateReward(`奇观落成：${res.wonder.name}`, '人口 +40 · 金币 +25');
        render();
      });
    }

    drawCivPanorama();
  }

  document.getElementById('btn-next-turn').addEventListener('click', () => {
    game.advanceTurn();
    if (Audio) Audio.play('click');
    render();
  });

  document.getElementById('btn-era-advance').addEventListener('click', () => {
    const res = game.advanceEra();
    if (res.ok) {
      if (Audio) Audio.play('levelup');
      if (UI) UI.celebrateReward(`文明飞跃：进入${res.era.name}！`, '奖励金币 +30');
    } else if (UI) {
      UI.showToast(res.error, { type: 'error' });
    }
    render();
  });

  document.getElementById('build-grid').addEventListener('click', e => {
    const btn = e.target.closest('[data-build]');
    if (!btn) return;
    const res = game.buildFacility(btn.dataset.build);
    if (Audio) Audio.play(res.ok ? 'build' : 'wrong');
    render();
  });

  document.getElementById('tech-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-tech]');
    if (!btn) return;
    const tech = Data.TECHS.find(t => t.id === btn.dataset.tech);
    if (!tech) return;
    activeTechId = tech.id;
    document.getElementById('cq-title').textContent = `🔬 研发科技：${tech.name}`;
    document.getElementById('cq-prompt').textContent = tech.quiz.prompt;
    document.getElementById('cq-options').innerHTML = tech.quiz.options.map((o, i) => `
      <button type="button" class="pl-btn pl-btn-sm" data-copt="${i}">${esc(o)}</button>
    `).join('');
    quizDlg.showModal();
  });

  document.getElementById('cq-close').addEventListener('click', () => quizDlg.close());
  document.getElementById('cq-options').addEventListener('click', e => {
    const btn = e.target.closest('[data-copt]');
    if (!btn || !activeTechId) return;
    const res = game.answerTechQuiz(activeTechId, Number(btn.dataset.copt));
    quizDlg.close();
    if (res.isCorrect) {
      if (Audio) Audio.play('correct');
      if (UI) UI.celebrateReward(`科技研发成功！`, `收藏文物「${res.artifact}」`);
    } else {
      if (Audio) Audio.play('wrong');
      if (UI) UI.showToast(`研发暂停：${res.explain}`, { type: 'error' });
    }
    render();
  });

  render();
})();
