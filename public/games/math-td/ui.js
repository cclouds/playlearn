/* PlayLearn V11.1 · 数学塔防 Canvas 触控交互（30 关 / 英雄技能树 / 随机地图与地形 / 多机制敌人 / 打击反馈 / 局内快照） */
(function () {
  const Data = window.MathTDData;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const sp = new URLSearchParams(window.location.search);
  const currLaunch = window.PlayLearnCurriculum
    ? window.PlayLearnCurriculum.resolveCurriculumLaunch(window.localStorage, sp, 'math-td')
    : { active: false };
  const engine = new window.MathTDEngine({
    curriculumLaunch: currLaunch.active ? currLaunch : null
  });
  function applyLevel() { engine.state.gold += ((window.PlayWorld?.level() || 1) - 1) * 5; }
  applyLevel();
  const canvas = document.getElementById('td-canvas');
  const ctx = canvas.getContext('2d');
  const quizDialog = document.getElementById('td-quiz-dialog');
  let inspectedTowerId = null;

  function esc(t) {
    return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // V11.1 随机地图与动态难度/教材状态条
  const toolbar = document.createElement('div');
  toolbar.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0';
  toolbar.innerHTML = `
    <span id="td-map-label" class="hud-chip" style="font-size:12px">🗺️ 经典算术长城</span>
    <button type="button" class="pill-btn" data-map-seed="classic">经典图</button>
    <button type="button" class="pill-btn" data-map-seed="zigzag">折光峡谷</button>
    <button type="button" class="pill-btn" data-map-seed="spiral">星环回廊</button>
    <button type="button" class="pill-btn gold" data-map-seed="random">🎲 随机地图</button>
    <span id="td-diff-pill" class="hud-chip" style="font-size:12px">⚖️ 动态难度</span>
  `;
  canvas.parentElement.before(toolbar);

  toolbar.addEventListener('click', e => {
    const seed = e.target?.dataset?.mapSeed;
    if (!seed) return;
    inspectedTowerId = null;
    engine.switchMap(seed);
    applyLevel();
    window.PlayLearnShell?.clearCheckpoint?.();
    renderHud();
    renderSelectedTower();
    drawBoard();
    UI?.showToast?.(`已切换地图：${engine.state.mapName}`, { duration: 1800 });
  });

  const powers = document.createElement('div');
  canvas.parentElement.before(powers);
  const perks = { gold: '金币 +65', range: '射程 +15%', power: '伤害 +25%', life: '生命 +3' };
  const runes = document.createElement('div');
  runes.innerHTML = `冰冻后雷击伤害翻倍 · 光塔显隐身且打偶数 +12 · 已引爆 <strong>0</strong> 次<br>
    每波一次，选倍数破盾并减半生命 ${[2, 3, 5].map(n => `<button class="pill-btn" data-rune="${n}"></button>`).join('')}`;
  const choices = document.createElement('div');
  powers.append(runes, choices);
  const buttons = runes.querySelectorAll('button');
  const burstCount = runes.querySelector('strong');

  // V11.1 英雄技能树面板（注入右侧面板）
  const aside = document.querySelector('aside.card');
  const skillBox = document.createElement('div');
  skillBox.id = 'td-skill-tree';
  skillBox.style.cssText = 'margin-top:12px;padding-top:10px;border-top:2px dashed #e5dfd0';
  aside.appendChild(skillBox);

  function renderSkillTree() {
    const pts = engine.record.skillPoints || 0;
    const branches = ['blade', 'frost', 'econ'];
    skillBox.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <strong>🌟 英雄技能树（30 关成长）</strong>
        <span class="hud-chip" style="font-size:12px">可用点数：${pts}</span>
      </div>
      <div style="display:grid;gap:6px">
        ${branches.map(br => {
          const nodes = Data.HERO_SKILL_TREE.filter(n => n.branch === br);
          return `<div style="background:#faf7ef;border:1.5px solid #dfd7c4;border-radius:10px;padding:6px 8px">
            <div style="font-size:12px;font-weight:900;margin-bottom:4px">${esc(nodes[0].branchName)}</div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px">
              ${nodes.map(n => {
                const lv = engine.getSkillLevel(n.id);
                const reqOk = !n.requires || engine.getSkillLevel(n.requires) >= 1;
                const canUp = reqOk && lv < n.maxLevel && pts >= n.cost;
                return `<button type="button" class="pill-btn" data-hero-skill="${n.id}" ${canUp ? '' : 'disabled'} style="font-size:11px;padding:4px 5px;line-height:1.25;text-align:left" title="${esc(n.desc)}">
                  <div><b>${esc(n.name)}</b> ${lv}/${n.maxLevel}</div>
                  <small style="opacity:.8">${lv >= n.maxLevel ? '已满级' : `${n.cost}点`}</small>
                </button>`;
              }).join('')}
            </div>
          </div>`;
        }).join('')}
      </div>
    `;
  }

  skillBox.addEventListener('click', e => {
    const btn = e.target.closest('[data-hero-skill]');
    if (!btn) return;
    const res = engine.upgradeHeroSkill(btn.dataset.heroSkill);
    if (res.ok) {
      Audio?.play?.('reward');
      UI?.triggerHitFeedback?.({ target: btn, text: `Lv.${res.level}!`, color: '#16a34a' });
    } else {
      UI?.showToast?.(res.reason, { type: 'error', duration: 2000 });
    }
    renderSkillTree();
    renderTowerPicker();
    renderHud();
  });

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
      const count = s.enemies.filter(e => Math.round(e.hp) % n === 0).length;
      b.disabled = !s.heroReady || s.status !== 'playing' || !count;
      const text = `${n} 的倍数 · ${count}只`;
      if (b.textContent !== text) b.textContent = text;
    }
    if (burstCount.textContent !== String(s.bursts)) burstCount.textContent = s.bursts;
  }

  powers.onclick = e => {
    if (e.target.dataset.perk) {
      engine.choosePerk(e.target.dataset.perk);
      UI?.triggerHitFeedback?.({ target: canvas, text: perks[e.target.dataset.perk], color: '#0d9488', sound: 'reward' });
      window.PlayLearnShell?.saveCheckpoint?.('perk');
    }
    if (e.target.dataset.rune) {
      if (engine.castRune(Number(e.target.dataset.rune))) {
        UI?.triggerHitFeedback?.({ target: canvas, text: '⚡ 倍数破盾斩！', color: '#f59e0b', intensity: 6, sound: 'victory' });
      }
      window.PlayLearnShell?.saveCheckpoint?.('rune');
    }
    renderHud();
  };

  function renderHud() {
    renderPowers(engine.state);
    const s = engine.state;
    const ad = window.PlayLearnProfile?.getAdaptiveDifficulty?.(window.localStorage, 'math');
    const diffEl = document.getElementById('td-diff-pill');
    if (diffEl && ad) {
      diffEl.textContent = `⚖️ ${ad.label}档 · 敌血×${ad.challengeScale?.enemyHpScale || 1}${s.curriculumUnit ? ` · 📘${s.curriculumUnit}` : ''}`;
    }
    const mapEl = document.getElementById('td-map-label');
    if (mapEl) mapEl.textContent = `🗺️ ${s.mapName}`;

    document.getElementById('td-hud').innerHTML = `
      <span class="hud-chip">🪙 金币 ${s.gold}</span>
      <span class="hud-chip">❤️ 生命 ${s.lives}</span>
      <span class="hud-chip">🌊 关卡 ${s.wave}/${s.maxWaves}</span>
      <span class="hud-chip">🔋 能量 ${Math.round(s.energy)}%</span>
      <span class="hud-chip">🍕 倍率 ×${s.damageMultiplier}</span>
      <span class="hud-chip">📐 射程 ×${s.rangeMultiplier}</span>
      <span class="hud-chip">🏆 积分 ${s.score}</span>
    `;
    const waveBtn = document.getElementById('btn-wave');
    waveBtn.disabled = s.offers.length > 0;
    if (s.offers.length) waveBtn.textContent = '先选本波奖励';
    else if (s.status === 'victory') waveBtn.textContent = '🎉 30 关全通';
    else if (s.status === 'defeat') waveBtn.textContent = '💔 防线失守';
    else if (s.enemies.length > 0 || s.spawnQueue.length > 0) waveBtn.textContent = `⚔️ 第 ${s.wave} 关激战中`;
    else waveBtn.textContent = `🚀 开始第 ${Math.min(s.maxWaves, s.wave + 1)} 关`;

    document.getElementById('btn-pause').textContent = s.status === 'paused' ? '▶️ 继续' : '⏸️ 暂停';
    document.getElementById('td-log').innerHTML = s.log.map(x => `<div>• ${esc(x)}</div>`).join('');
  }

  function renderTowerPicker() {
    const el = document.getElementById('tower-picker');
    const disc = engine.getHeroBonuses().costDiscount;
    el.innerHTML = Object.values(Data.TOWER_TYPES).map(t => {
      const cost = Math.max(15, Math.round(t.cost * disc));
      return `
      <button type="button" class="tower-btn${engine.state.selectedTowerType === t.id ? ' is-active' : ''}" data-tower-type="${t.id}">
        <div style="font-size:20px">${t.icon}</div>
        <div>${esc(t.name)} (${cost}币)</div>
        <small style="color:#556280">${esc(t.desc)}</small>
      </button>
    `;
    }).join('');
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
      bar.innerHTML = '👆 点击草地建塔（⛰️高地+20%射程 · 💎金矿+25%金币 · 💧冰泉强减速），点击已有塔可升级。';
      return;
    }
    const upCost = Math.max(15, Math.round(35 * t.level * engine.getHeroBonuses().costDiscount));
    bar.innerHTML = `
      已选中 ${t.icon} ${esc(t.name)} Lv.${t.level}（攻 ${t.damage} · 射程 ${(t.range * engine.state.rangeMultiplier * engine.getHeroBonuses().rangeMult).toFixed(1)}）
      <button type="button" class="pill-btn gold" id="td-up-btn">${t.level >= 3 ? '已满级' : `⬆️ 升级(${upCost}币)`}</button>
      <button type="button" class="pill-btn" id="td-sell-btn">♻️ 拆除回收</button>
    `;
    const upBtn = document.getElementById('td-up-btn');
    if (upBtn) upBtn.addEventListener('click', () => {
      const res = engine.upgradeTower(t.id);
      if (!res.ok) engine.pushLog(res.reason);
      else UI?.triggerHitFeedback?.({ target: canvas, text: `⬆️ Lv.${t.level}`, color: '#f59e0b', sound: 'reward' });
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
        if (r.correct) UI?.triggerHitFeedback?.({ target: canvas, text: aq.modeInfo.rewardLabel, color: '#16a34a' });
        const runner = window.PlayLearnCurriculumRunner?.getActiveSession?.();
        if (runner && aq.question?.fromCurriculum) {
          runner.recordQuestionAttempt(aq.question, r.correct, { recordToProfile: false });
          if (typeof runner._render === 'function') runner._render();
        }
        if (quizDialog.open) quizDialog.close();
        window.PlayLearnShell?.saveCheckpoint?.('quiz');
        renderSkillTree();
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
        const terr = engine.getTerrainAt(c, r);
        if (isPath) ctx.fillStyle = '#e9d8a6';
        else if (terr && Data.TERRAIN_INFO[terr]) ctx.fillStyle = Data.TERRAIN_INFO[terr].color;
        else ctx.fillStyle = (c + r) % 2 === 0 ? '#9bd67f' : '#90cc74';
        ctx.fillRect(c * cw, r * ch, cw, ch);
        ctx.strokeStyle = 'rgba(32,43,76,0.14)';
        ctx.strokeRect(c * cw, r * ch, cw, ch);
        if (!isPath && terr && Data.TERRAIN_INFO[terr] && !engine.getTowerAt(c, r)) {
          ctx.font = '20px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(Data.TERRAIN_INFO[terr].icon, (c + 0.5) * cw, (r + 0.5) * ch);
        }
      }
    }

    const [sx, sy] = engine.pathCells[0];
    const [ex, ey] = engine.pathCells[engine.pathCells.length - 1];
    ctx.font = '42px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🚪', (sx + 0.5) * cw, (sy + 0.5) * ch);
    ctx.fillText('🏰', (ex + 0.5) * cw, (ey + 0.5) * ch);

    const hero = engine.getHeroBonuses();
    for (const t of engine.state.towers) {
      const x = (t.col + 0.5) * cw;
      const y = (t.row + 0.5) * ch;
      if (t.id === inspectedTowerId) {
        ctx.beginPath();
        ctx.arc(x, y, t.range * engine.state.rangeMultiplier * hero.rangeMult * cw, 0, Math.PI * 2);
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

    for (const sh of engine.state.shots) {
      ctx.beginPath();
      ctx.moveTo((sh.fromX + 0.5) * cw, (sh.fromY + 0.5) * ch);
      ctx.lineTo((sh.toX + 0.5) * cw, (sh.toY + 0.5) * ch);
      ctx.strokeStyle = sh.crit ? '#ef4444' : (sh.color || '#6651ce');
      ctx.lineWidth = sh.crit ? 6 : 4;
      ctx.stroke();
    }

    for (const e of engine.state.enemies) {
      const x = (e.x + 0.5) * cw;
      const y = (e.y + 0.5) * ch;
      ctx.save();
      if (e.stealth && !e.revealed) ctx.globalAlpha = 0.42;
      ctx.font = e.isBoss ? '46px sans-serif' : '32px sans-serif';
      ctx.fillText(e.emoji, x, y);
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = '#15244b';
      ctx.fillText(String(Math.ceil(e.hp)), x, y + 27);
      const bw = e.isBoss ? 72 : 46;
      const bx = x - bw / 2;
      const by = y - (e.isBoss ? 34 : 26);
      ctx.fillStyle = '#202b4c';
      ctx.fillRect(bx, by, bw, 8);
      ctx.fillStyle = e.slowTimer > 0 ? '#38bdf8' : (e.regenPerSec > 0 ? '#22c55e' : '#ef4444');
      ctx.fillRect(bx + 1, by + 1, Math.max(0, (bw - 2) * (e.hp / e.maxHp)), 6);
      if (e.shield > 0) {
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(bx + 1, by - 5, Math.max(0, (bw - 2) * (e.shield / Math.max(1, e.maxShield || 120))), 4);
      }
      ctx.restore();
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
      UI?.triggerHitFeedback?.({ target: canvas, text: `${res.tower.icon} 建塔!`, color: '#2563eb', shake: false });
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
        summary: `第 ${s.wave}/${s.maxWaves} 关 · ${s.towers.length} 座塔 · 金币 ${s.gold} · 生命 ${s.lives}`,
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
    engine.resetRun(engine.state.mapSeed);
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
      if (['ready', 'victory'].includes(engine.state.status)) {
        window.PlayWorld?.earn('math-td', Math.min(6, engine.state.wave));
        renderSkillTree();
      }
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
  const canRestoreTdCp = savedTdCp && savedTdCp.kind === 'snapshot' && savedTdCp.snapshot && (
    currLaunch.active
      ? (savedTdCp.snapshot.curriculumChapterKey === currLaunch.chapterKey && savedTdCp.snapshot.curriculumStats?.stageKey === currLaunch.stageKey)
      : !savedTdCp.snapshot.curriculumChapterKey
  );
  if (canRestoreTdCp && engine.restoreSnapshot(savedTdCp.snapshot).ok) {
    window.PlayLearnUI?.showToast?.('⏯️ 已恢复上次数学塔防阵型与关卡', { duration: 2200 });
  }

  renderTowerPicker();
  renderMathModes();
  renderSkillTree();
  renderHud();
  renderSelectedTower();
  requestAnimationFrame(loop);
})();
