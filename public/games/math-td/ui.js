/* PlayLearn V4.3 · 数学塔防 Canvas 触控交互 */
(function () {
  const Data = window.MathTDData;
  const Audio = window.PlayLearnAudio;
  const engine = new window.MathTDEngine();
  function applyLevel() { engine.state.gold += ((window.PlayWorld?.level() || 1)-1)*5; }
  applyLevel();
  const canvas = document.getElementById('td-canvas');
  const ctx = canvas.getContext('2d');
  const quizDialog = document.getElementById('td-quiz-dialog');
  let inspectedTowerId = null;

  function esc(t) {
    return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  const powers = document.createElement('div');
  canvas.parentElement.before(powers);
  const perks = { gold:'金币 +65', range:'射程 +15%', power:'伤害 +25%', life:'生命 +3' };
  const runes = document.createElement('div');
  runes.innerHTML = `冰冻后雷击伤害翻倍 · 光塔打偶数 +12 · 已引爆 <strong>0</strong> 次<br>
    每波一次，选倍数破盾并减半生命 ${[2,3,5].map(n => `<button class="pill-btn" data-rune="${n}"></button>`).join('')}`;
  const choices = document.createElement('div');
  powers.append(runes, choices);
  const buttons = runes.querySelectorAll('button');
  const burstCount = runes.querySelector('strong');
  function renderPowers(s) {
    runes.hidden = s.offers.length > 0;
    choices.hidden = !runes.hidden;
    if (runes.hidden) {
      choices.innerHTML = '本波奖励 · 选一项 ' + s.offers.map(k =>
        `<button class="pill-btn teal" data-perk="${k}">${perks[k]}</button>`).join('');
      return;
    }
    for (const b of buttons) {
      const n = Number(b.dataset.rune);
      const count = s.enemies.filter(e => e.hp % n === 0).length;
      b.disabled = !s.heroReady || s.status !== 'playing' || !count;
      const text = `${n} 的倍数 · ${count}只`;
      if (b.textContent !== text) b.textContent = text;
    }
    if (burstCount.textContent !== String(s.bursts)) burstCount.textContent = s.bursts;
  }
  powers.onclick = e => {
    if (e.target.dataset.perk) { engine.choosePerk(e.target.dataset.perk); window.PlayLearnShell?.saveCheckpoint?.('perk'); }
    if (e.target.dataset.rune) { engine.castRune(Number(e.target.dataset.rune)); window.PlayLearnShell?.saveCheckpoint?.('rune'); }
    renderHud();
  };

  function renderHud() {
    renderPowers(engine.state);
    const s = engine.state;
    document.getElementById('td-hud').innerHTML = `
      <span class="hud-chip">🪙 金币 ${s.gold}</span>
      <span class="hud-chip">❤️ 生命 ${s.lives}</span>
      <span class="hud-chip">🌊 波次 ${s.wave}/${s.maxWaves}</span>
      <span class="hud-chip">🔋 乘除能量 ${Math.round(s.energy)}%</span>
      <span class="hud-chip">🍕 分数倍率 ×${s.damageMultiplier}</span>
      <span class="hud-chip">📐 几何射程 ×${s.rangeMultiplier}</span>
      <span class="hud-chip">🏆 积分 ${s.score}</span>
    `;
    const waveBtn = document.getElementById('btn-wave');
    waveBtn.disabled = s.offers.length > 0;
    if (s.offers.length) waveBtn.textContent = '先选本波奖励';
    else if (s.status === 'victory') waveBtn.textContent = '🎉 全部通关';
    else if (s.status === 'defeat') waveBtn.textContent = '💔 防线失守';
    else if (s.enemies.length > 0 || s.spawnQueue.length > 0) waveBtn.textContent = `⚔️ 第 ${s.wave} 波激战中`;
    else waveBtn.textContent = `🚀 开始第 ${Math.min(s.maxWaves, s.wave + 1)} 波`;

    document.getElementById('btn-pause').textContent = s.status === 'paused' ? '▶️ 继续' : '⏸️ 暂停';
    document.getElementById('td-log').innerHTML = s.log.map(x => `<div>• ${esc(x)}</div>`).join('');
  }

  function renderTowerPicker() {
    const el = document.getElementById('tower-picker');
    el.innerHTML = Object.values(Data.TOWER_TYPES).map(t => `
      <button type="button" class="tower-btn${engine.state.selectedTowerType === t.id ? ' is-active' : ''}" data-tower-type="${t.id}">
        <div style="font-size:20px">${t.icon}</div>
        <div>${esc(t.name)} (${t.cost}币)</div>
        <small style="color:#556280">${esc(t.desc)}</small>
      </button>
    `).join('');
    el.querySelectorAll('[data-tower-type]').forEach(btn => {
      btn.addEventListener('click', () => {
        engine.state.selectedTowerType = btn.dataset.towerType;
        inspectedTowerId = null;
        renderTowerPicker();
        renderSelectedTower();
      });
    });
  }

  function renderSelectedTower() {
    const bar = document.getElementById('selected-tower-bar');
    const t = inspectedTowerId ? engine.state.towers.find(x => x.id === inspectedTowerId) : null;
    if (!t) {
      bar.innerHTML = '👆 点击绿色草地建塔，点击已有防御塔可升级或拆除。';
      return;
    }
    const upCost = 35 * t.level;
    bar.innerHTML = `
      已选中 ${t.icon} ${esc(t.name)} Lv.${t.level}（攻 ${t.damage} · 射程 ${(t.range * engine.state.rangeMultiplier).toFixed(1)}）
      <button type="button" class="pill-btn gold" id="td-up-btn">${t.level >= 3 ? '已满级' : `⬆️ 升级(${upCost}币)`}</button>
      <button type="button" class="pill-btn" id="td-sell-btn">♻️ 拆除回收</button>
    `;
    const upBtn = document.getElementById('td-up-btn');
    if (upBtn) upBtn.addEventListener('click', () => {
      const res = engine.upgradeTower(t.id);
      if (!res.ok) engine.pushLog(res.reason);
      renderHud();
      renderSelectedTower();
    });
    const sellBtn = document.getElementById('td-sell-btn');
    if (sellBtn) sellBtn.addEventListener('click', () => {
      engine.sellTower(t.id);
      inspectedTowerId = null;
      renderHud();
      renderSelectedTower();
    });
  }

  function renderMathModes() {
    const grid = document.getElementById('math-mode-grid');
    grid.innerHTML = Object.values(Data.MATH_MODES).map(m => `
      <button type="button" class="math-btn" data-math-mode="${m.id}">
        <strong>${m.icon} ${esc(m.name)}</strong>
        <small>${esc(m.rewardLabel)}</small>
      </button>
    `).join('');
    grid.querySelectorAll('[data-math-mode]').forEach(btn => {
      btn.addEventListener('click', () => openQuiz(btn.dataset.mathMode));
    });
  }

  function openQuiz(mode) {
    const res = engine.openMathQuiz(mode);
    if (!res.ok) return;
    renderHud();
    const aq = res.quiz;
    document.getElementById('td-quiz-title').textContent = `⏸️ 战场已暂停 · ${aq.modeInfo.icon} ${aq.modeInfo.name}`;
    document.getElementById('td-quiz-reward').textContent = aq.modeInfo.rewardLabel;
    document.getElementById('td-quiz-prompt').textContent = aq.question.prompt;
    const opts = document.getElementById('td-quiz-opts');
    opts.innerHTML = aq.question.options.map((opt, idx) =>
      `<button type="button" class="opt-btn" data-qopt="${idx}">${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`
    ).join('');
    opts.querySelectorAll('[data-qopt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const r = engine.submitMathQuiz(Number(btn.dataset.qopt));
        if (Audio) Audio.play(r.correct ? 'correct' : 'wrong');
        if (quizDialog.open) quizDialog.close();
        window.PlayLearnShell?.saveCheckpoint?.('quiz');
        renderHud();
        renderSelectedTower();
      });
    });
    if (typeof quizDialog.showModal === 'function') quizDialog.showModal();
  }

  function drawBoard() {
    const cw = canvas.width / Data.GRID_COLS;
    const ch = canvas.height / Data.GRID_ROWS;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let r = 0; r < Data.GRID_ROWS; r++) {
      for (let c = 0; c < Data.GRID_COLS; c++) {
        const isPath = engine.isPathCell(c, r);
        ctx.fillStyle = isPath ? '#e9d8a6' : ((c + r) % 2 === 0 ? '#9bd67f' : '#90cc74');
        ctx.fillRect(c * cw, r * ch, cw, ch);
        ctx.strokeStyle = 'rgba(32,43,76,0.14)';
        ctx.strokeRect(c * cw, r * ch, cw, ch);
      }
    }

    // 起点与终点城堡
    const [sx, sy] = Data.PATH_CELLS[0];
    const [ex, ey] = Data.PATH_CELLS[Data.PATH_CELLS.length - 1];
    ctx.font = '42px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🚪', (sx + 0.5) * cw, (sy + 0.5) * ch);
    ctx.fillText('🏰', (ex + 0.5) * cw, (ey + 0.5) * ch);

    // 防御塔
    for (const t of engine.state.towers) {
      const x = (t.col + 0.5) * cw;
      const y = (t.row + 0.5) * ch;
      if (t.id === inspectedTowerId) {
        ctx.beginPath();
        ctx.arc(x, y, t.range * engine.state.rangeMultiplier * cw, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(102,81,206,0.14)';
        ctx.fill();
        ctx.strokeStyle = '#6651ce';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x, y, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#202b4c';
      ctx.stroke();
      ctx.font = '32px sans-serif';
      ctx.fillText(t.icon, x, y);
      ctx.font = 'bold 13px sans-serif';
      ctx.fillStyle = '#202b4c';
      ctx.fillText(`Lv.${t.level}`, x, y + 26);
    }

    // 攻击激光
    for (const sh of engine.state.shots) {
      ctx.beginPath();
      ctx.moveTo((sh.fromX + 0.5) * cw, (sh.fromY + 0.5) * ch);
      ctx.lineTo((sh.toX + 0.5) * cw, (sh.toY + 0.5) * ch);
      ctx.strokeStyle = sh.color || '#6651ce';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // 敌人与血条/Boss护盾
    for (const e of engine.state.enemies) {
      const x = (e.x + 0.5) * cw;
      const y = (e.y + 0.5) * ch;
      ctx.font = e.isBoss ? '46px sans-serif' : '32px sans-serif';
      ctx.fillText(e.emoji, x, y);
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = '#15244b';
      ctx.fillText(String(e.hp), x, y + 27);
      const bw = e.isBoss ? 72 : 46;
      const bx = x - bw / 2;
      const by = y - (e.isBoss ? 34 : 26);
      ctx.fillStyle = '#202b4c';
      ctx.fillRect(bx, by, bw, 8);
      ctx.fillStyle = e.slowTimer > 0 ? '#38bdf8' : '#ef4444';
      ctx.fillRect(bx + 1, by + 1, Math.max(0, (bw - 2) * (e.hp / e.maxHp)), 6);
      if (e.shield > 0) {
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(bx + 1, by - 5, Math.max(0, (bw - 2) * (e.shield / 120)), 4);
      }
    }
  }

  canvas.addEventListener('pointerdown', ev => {
    const rect = canvas.getBoundingClientRect();
    const col = Math.floor(((ev.clientX - rect.left) / rect.width) * Data.GRID_COLS);
    const row = Math.floor(((ev.clientY - rect.top) / rect.height) * Data.GRID_ROWS);
    const existing = engine.getTowerAt(col, row);
    if (existing) {
      inspectedTowerId = existing.id;
      renderSelectedTower();
      drawBoard();
      return;
    }
    const res = engine.placeTower(col, row);
    if (res.ok) {
      inspectedTowerId = res.tower.id;
      if (Audio) Audio.play('click');
      window.PlayLearnShell?.saveCheckpoint?.('tower');
    } else {
      engine.pushLog(res.reason);
    }
    renderHud();
    renderSelectedTower();
    drawBoard();
  });

  let pausedByMenu = false;
  window.PlayLearnShell?.setHandlers({
    getCheckpoint() {
      const s = engine.state;
      if (s.status === 'victory' || s.status === 'defeat') return { clear: true };
      const snap = engine.exportSnapshot();
      if (!snap) return null;
      return {
        active: true,
        runId: s.runId,
        href: 'games/math-td/?resume=1',
        summary: `第 ${s.wave}/${s.maxWaves} 波 · ${s.towers.length} 座塔 · 金币 ${s.gold} · 生命 ${s.lives}`,
        snapshot: snap
      };
    },
    onPauseChange(open) {
      if (open) {
        pausedByMenu = engine.state.status === 'playing';
        if (pausedByMenu) { engine.togglePause(); renderHud(); }
      } else if (pausedByMenu) {
        pausedByMenu = false;
        if (engine.state.status === 'paused') engine.togglePause(); renderHud();
      }
    }
  });

  document.getElementById('btn-wave').addEventListener('click', () => {
    const res = engine.startNextWave();
    if (!res.ok) engine.pushLog(res.reason);
    else window.PlayLearnShell?.saveCheckpoint?.('wave');
    renderHud();
  });
  document.getElementById('btn-pause').addEventListener('click', () => {
    engine.togglePause();
    if (engine.state.status === 'paused') window.PlayLearnShell?.saveCheckpoint?.('pause');
    renderHud();
  });
  document.getElementById('btn-reset').addEventListener('click', () => {
    inspectedTowerId = null;
    engine.resetRun();
    applyLevel();
    window.PlayLearnShell?.clearCheckpoint?.();
    renderHud();
    renderSelectedTower();
  });
  document.getElementById('btn-audio').addEventListener('click', () => {
    if (Audio) Audio.toggleMuted();
    document.getElementById('btn-audio').textContent = Audio && Audio.isMuted() ? '🔇 静音' : '🔊 音效';
  });

  let lastTs = performance.now();
  function loop(ts) {
    const dt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (engine.state.status === 'playing') {
      engine.tick(dt);
      if (['ready','victory'].includes(engine.state.status)) window.PlayWorld?.earn('math-td',engine.state.wave);
      if (engine.state.status === 'victory' || engine.state.status === 'defeat') {
        window.PlayLearnShell?.clearCheckpoint?.();
      } else if (engine.state.status === 'ready') {
        window.PlayLearnShell?.saveCheckpoint?.('wave-clear');
      }
      renderHud();
    }
    drawBoard();
    requestAnimationFrame(loop);
  }

  const savedTdCp = window.PlayLearnProfile && typeof window.PlayLearnProfile.getCheckpoint === 'function'
    ? window.PlayLearnProfile.getCheckpoint(window.localStorage, 'math-td')
    : null;
  if (savedTdCp && savedTdCp.kind === 'snapshot' && savedTdCp.snapshot && engine.restoreSnapshot(savedTdCp.snapshot).ok) {
    window.PlayLearnUI?.showToast?.('⏯️ 已恢复上次数学塔防阵型与波次', { duration: 2200 });
  }

  renderTowerPicker();
  renderMathModes();
  renderHud();
  renderSelectedTower();
  requestAnimationFrame(loop);
})();
