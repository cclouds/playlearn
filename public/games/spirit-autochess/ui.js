/* 精灵自走棋 · 交互界面与自动战斗动画渲染 */
(function () {
  const Data = window.SpiritAutochessData;
  const { SpiritAutochessEngine, MAX_QUIZ_PER_ROUND } = window.SpiritAutochessGame;
  const Audio = window.PlayLearnAudio;

  const engine = new SpiritAutochessEngine();
  engine.loadSaved();

  const $ = id => document.getElementById(id);
  let selected = null; // { where: 'bench', index } | { where: 'board', row, col }
  let battleTimer = null;
  let speed = 1;
  let toastTimer = null;
  let comboBannerTimer = null;

  function showComboBanner(text) {
    const el = $('combo-banner');
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
    clearTimeout(comboBannerTimer);
    comboBannerTimer = setTimeout(() => { el.hidden = true; }, 1700);
  }

  function playSfx(kind) {
    if (Audio) Audio.play(kind);
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
  }

  function speakEnglish(text) {
    if (!text || typeof speechSynthesis === 'undefined') return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      speechSynthesis.speak(u);
    } catch (_) {}
  }

  function stopBattleLoop() {
    if (battleTimer) {
      clearInterval(battleTimer);
      battleTimer = null;
    }
  }

  function startBattleLoop() {
    stopBattleLoop();
    const interval = speed === 2 ? 320 : 620;
    battleTimer = setInterval(() => {
      if (engine.state.phase !== 'battle') {
        stopBattleLoop();
        return;
      }
      const step = engine.stepBattle();
      if (step && step.finished) {
        stopBattleLoop();
        playSfx(step.won ? 'victory' : 'wrong');
      } else if (step && step.events && step.events.some(e => e.type === 'combo')) {
        playSfx('victory');
        const comboEv = step.events.find(e => e.type === 'combo');
        if (comboEv) showComboBanner(`💥 合体技发动：${comboEv.text}`);
      } else if (step && step.events && step.events.some(e => e.type === 'skill')) {
        playSfx('click');
      }
      renderAll();
    }, interval);
  }

  function renderHud() {
    const s = engine.state;
    $('pill-round').textContent = `第 ${s.round} / ${s.maxRounds} 关`;
    $('pill-lives').textContent = `❤️ ${s.lives}/${s.maxLives}`;
    $('pill-gold').textContent = `🪙 ${s.gold}`;
    $('pill-pop').textContent = `👥 ${s.board.length}/${s.level}`;

    const wave = Data.WAVES[Math.min(s.round - 1, Data.WAVES.length - 1)];
    const weather = engine.getCurrentWeather();
    $('wave-title').textContent = `第 ${s.round} 关 · ${wave.title}`;
    $('weather-pill').textContent = `${weather.icon} ${weather.name} · ${weather.desc}`;
    $('blessing-badge').hidden = !s.blessingActive;
    const canStarterCraft = s.round === 1 && engine.getCraftableRecipes().some(r => r.canCraft);
    $('board-tip').textContent = s.phase === 'battle'
      ? '⚔️ 自动战斗中…'
      : canStarterCraft
        ? '💡 新手建议：先点右侧「⚒️ 合成 🦷 吸血之牙」，再点一只精灵穿戴！'
        : '上方为敌阵，点击备战席或己方精灵即可布阵换位';

    const banner = $('result-banner');
    if (s.lastResult && s.phase !== 'battle') {
      banner.hidden = false;
      banner.className = 'result-banner' + (s.lastResult.won ? '' : ' is-loss');
      banner.innerHTML = `<span>${s.lastResult.title}</span><small>${s.lastResult.desc}</small>`;
    } else {
      banner.hidden = true;
    }
  }

  function renderBoard() {
    const s = engine.state;
    const boardEl = $('chess-board');
    boardEl.innerHTML = '';

    // 预建棋盘格子映射
    const cellMap = new Map();
    const fxByUid = new Map();
    const castingUids = new Set();

    if (s.phase === 'battle' && s.battle) {
      for (const ev of s.battle.events || []) {
        fxByUid.set(ev.targetUid, ev);
        if (ev.type === 'skill' || ev.type === 'combo') castingUids.add(ev.actorUid);
      }
      for (const f of s.battle.fighters) {
        if (f.alive) cellMap.set(`${f.row},${f.col}`, { mode: 'battle', fighter: f });
      }
    } else {
      const wave = Data.WAVES[Math.min(s.round - 1, Data.WAVES.length - 1)];
      for (const e of wave.enemies) {
        cellMap.set(`${e.row},${e.col}`, { mode: 'enemy-preview', unit: e });
      }
      for (const u of s.board) {
        cellMap.set(`${u.row},${u.col}`, { mode: 'ally-prep', unit: u });
      }
    }

    for (let r = 0; r < Data.BOARD_ROWS; r++) {
      for (let c = 0; c < Data.BOARD_COLS; c++) {
        const cell = document.createElement('div');
        const isAllyZone = r >= 2;
        cell.className = `cell ${isAllyZone ? 'ally-zone' : 'enemy-zone'}`;
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);

        const item = cellMap.get(`${r},${c}`);
        if (selected && isAllyZone && s.phase === 'prep') {
          if (selected.where === 'board' && selected.row === r && selected.col === c) {
            cell.classList.add('is-selected');
          } else {
            cell.classList.add('is-target');
          }
        }

        if (item) {
          if (item.mode === 'battle') {
            const f = item.fighter;
            if (f.team === 'enemy') cell.classList.add('is-enemy-unit');
            const hpPct = Math.max(0, Math.round((f.hp / f.maxHp) * 100));
            const manaPct = Math.min(100, Math.round((f.mana / f.maxMana) * 100));
            const fx = fxByUid.get(f.uid);
            if (fx && (fx.type === 'attack' || fx.type === 'skill' || fx.type === 'combo')) {
              cell.classList.add('is-hit');
            }
            if (castingUids.has(f.uid)) {
              cell.classList.add('is-casting');
            }
            cell.innerHTML = `
              ${f.shield > 0 ? `<span class="shield-tag">🛡️${f.shield}</span>` : ''}
              <span class="unit-badge">${Data.ELEMENTS[f.element].icon}</span>
              <div class="unit-card">
                <span class="unit-stars">${'★'.repeat(f.star)}</span>
                <span class="unit-icon">${f.icon}</span>
                <span class="unit-name">${f.name}</span>
                <div class="bars">
                  <div class="bar"><div class="bar-hp" style="width:${hpPct}%"></div></div>
                  <div class="bar"><div class="bar-mana" style="width:${manaPct}%"></div></div>
                </div>
              </div>
              ${fx ? `<span class="float-fx ${fx.type}">${fx.text}</span>` : ''}
            `;
          } else {
            const u = item.unit;
            const spec = Data.getUnitById(u.unitId);
            const name = Data.getDisplayName(u.unitId, u.star);
            const itemIcons = (u.items || []).map(id => Data.getItemById(id)?.icon || '').join('');
            if (item.mode === 'enemy-preview') cell.classList.add('is-enemy-unit');
            cell.innerHTML = `
              <span class="unit-badge">${Data.ELEMENTS[spec.element].icon}</span>
              ${itemIcons ? `<span class="unit-items">${itemIcons}</span>` : ''}
              <div class="unit-card">
                <span class="unit-stars">${'★'.repeat(u.star)}</span>
                <span class="unit-icon">${spec.icon}</span>
                <span class="unit-name">${name}</span>
              </div>
            `;
          }
        }

        if (isAllyZone && s.phase === 'prep') {
          cell.addEventListener('click', () => handleBoardClick(r, c));
        }
        boardEl.appendChild(cell);
      }
    }
  }

  function renderBench() {
    const s = engine.state;
    $('bench-count').textContent = `(${s.bench.length}/${Data.BENCH_SIZE})`;
    const grid = $('bench-grid');
    grid.innerHTML = '';

    for (let i = 0; i < Data.BENCH_SIZE; i++) {
      const slot = document.createElement('button');
      slot.type = 'button';
      const u = s.bench[i];
      slot.className = 'bench-slot' + (u ? ' has-unit' : '') +
        (selected && selected.where === 'bench' && selected.index === i ? ' is-selected' : '');

      if (u) {
        const spec = Data.getUnitById(u.unitId);
        const name = Data.getDisplayName(u.unitId, u.star);
        const itemIcons = (u.items || []).map(id => Data.getItemById(id)?.icon || '').join('');
        slot.innerHTML = `
          <span class="unit-badge">${Data.ELEMENTS[spec.element].icon}</span>
          ${itemIcons ? `<span class="unit-items">${itemIcons}</span>` : ''}
          <span class="unit-stars">${'★'.repeat(u.star)}</span>
          <span class="unit-icon">${spec.icon}</span>
          <span class="unit-name">${name}</span>
        `;
      } else {
        slot.innerHTML = '<span class="hint">空位</span>';
      }

      slot.addEventListener('click', () => handleBenchClick(i));
      grid.appendChild(slot);
    }
  }

  function renderSelectionBar() {
    const bar = $('selection-bar');
    if (!selected || engine.state.phase !== 'prep') {
      bar.hidden = true;
      return;
    }
    let unit = null;
    if (selected.where === 'bench') unit = engine.state.bench[selected.index];
    else unit = engine.state.board.find(u => u.row === selected.row && u.col === selected.col);

    if (!unit) {
      selected = null;
      bar.hidden = true;
      return;
    }
    const spec = Data.getUnitById(unit.unitId);
    const stats = Data.getScaledStats(unit.unitId, unit.star);
    const name = Data.getDisplayName(unit.unitId, unit.star);
    const refund = unit.star === 1 ? spec.cost : unit.star === 2 ? spec.cost * 3 - 1 : spec.cost * 7;

    $('selection-info').textContent =
      `${spec.icon} ${name} ${'★'.repeat(unit.star)} · 血量 ${stats.maxHp} · 攻击 ${stats.atk} · 大招：${spec.skill.name}`;
    const itemsWrap = $('selection-items');
    itemsWrap.innerHTML = '';
    (unit.items || []).forEach((itemId, idx) => {
      const itemSpec = Data.getItemById(itemId);
      if (!itemSpec) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mini-btn';
      btn.textContent = `${itemSpec.icon} ${itemSpec.name} ✕`;
      btn.title = `点击卸下（${itemSpec.desc}）`;
      btn.addEventListener('click', () => {
        const targetPos = selected.where === 'bench' ? selected.index : { row: selected.row, col: selected.col };
        engine.unequipItem(selected.where, targetPos, idx);
        playSfx('click');
        renderAll();
      });
      itemsWrap.appendChild(btn);
    });
    $('btn-recall').hidden = selected.where !== 'board';
    $('btn-sell').textContent = `出售 (+${Math.max(1, refund)}🪙)`;
    bar.hidden = false;
  }

  function renderSidePanels() {
    const s = engine.state;
    const isPrep = s.phase === 'prep';

    // 羁绊 & 双人合体技
    const { list } = engine.getActiveTraits();
    const traitsEl = $('traits-list');
    if (list.length === 0) {
      traitsEl.innerHTML = '<span class="hint">上阵精灵后可查看羁绊</span>';
    } else {
      traitsEl.innerHTML = list.map(t => {
        const active = Boolean(t.activeTier);
        const title = active ? t.activeTier.label : `需 ${t.nextCount} 只激活`;
        return `<span class="trait-pill${active ? ' is-active' : ''}" title="${title}">${t.icon} ${t.name} ${t.count}/${t.nextCount}${active ? ` · ${t.activeTier.label}` : ''}</span>`;
      }).join('');
    }

    const combosEl = $('combos-list');
    const combos = engine.getReadyCombos();
    combosEl.innerHTML = combos.map(c =>
      `<span class="combo-pill${c.ready ? ' is-ready' : ''}" title="${c.desc}">${c.icon} ${c.name}${c.ready ? ' ✓已就绪' : ''}</span>`
    ).join('');

    // 装备背包与二合一合成
    const bag = s.bag || [];
    $('bag-count').textContent = `(${bag.length})`;
    const craftList = $('craft-list');
    craftList.innerHTML = '';
    const craftable = engine.getCraftableRecipes().filter(r => r.canCraft);
    craftable.forEach(recipe => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'craft-btn';
      btn.disabled = !isPrep;
      btn.title = recipe.desc;
      btn.textContent = `⚒️ 合成 ${recipe.icon} ${recipe.name}`;
      btn.addEventListener('click', () => {
        const res = engine.craftItem(recipe.id);
        if (!res.ok) showToast(res.reason);
        else {
          playSfx('victory');
          showToast(`⚒️ 合成了「${res.item.icon} ${res.item.name}」（${res.item.desc}）！`);
        }
        renderAll();
      });
      craftList.appendChild(btn);
    });

    const bagList = $('bag-list');
    bagList.innerHTML = '';
    if (bag.length === 0) {
      bagList.innerHTML = '<span class="hint">通关或答题「祝福+装备」可获得装备</span>';
    } else {
      bag.forEach((itemId, idx) => {
        const itemSpec = Data.getItemById(itemId);
        if (!itemSpec) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bag-item' + (itemSpec.tier === 'special' ? ' is-special' : '');
        btn.disabled = !isPrep;
        btn.title = itemSpec.desc;
        btn.textContent = `${itemSpec.icon} ${itemSpec.name}`;
        btn.addEventListener('click', () => {
          if (!selected) {
            showToast(`请先点击一只精灵，再点击「${itemSpec.name}」穿戴（${itemSpec.desc}）`);
            return;
          }
          const targetPos = selected.where === 'bench' ? selected.index : { row: selected.row, col: selected.col };
          const res = engine.equipItem(idx, selected.where, targetPos);
          if (!res.ok) showToast(res.reason);
          else {
            playSfx('build');
            showToast(`已穿戴「${itemSpec.icon} ${itemSpec.name}」！`);
          }
          renderAll();
        });
        bagList.appendChild(btn);
      });
    }

    // 知识补给
    const left = Math.max(0, MAX_QUIZ_PER_ROUND - s.quizUsedThisRound);
    $('quiz-left').textContent = `本关剩余 ${left}/${MAX_QUIZ_PER_ROUND} 次`;
    document.querySelectorAll('.quiz-btn').forEach(btn => {
      btn.disabled = !engine.canStartQuiz();
    });

    // 商店
    const xpNeed = Data.XP_PER_LEVEL[s.level];
    const xpBtn = $('btn-xp');
    xpBtn.disabled = !isPrep || s.level >= Data.MAX_LEVEL || s.gold < 4;
    xpBtn.textContent = s.level >= Data.MAX_LEVEL
      ? '👥 已满人口'
      : `⬆️ 升人口 (${s.xp}/${xpNeed} · 4🪙)`;
    $('btn-reroll').disabled = !isPrep || s.gold < 2;

    const shopGrid = $('shop-grid');
    shopGrid.innerHTML = '';
    s.shop.forEach((offer, idx) => {
      const spec = Data.getUnitById(offer.unitId);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shop-card' + (offer.sold ? ' is-sold' : '');
      btn.disabled = !isPrep || offer.sold || s.gold < spec.cost;
      btn.innerHTML = `
        <div class="shop-card-head">
          <span>${spec.icon} <b>${spec.name}</b></span>
          <span>${offer.sold ? '已售' : `${spec.cost} 🪙`}</span>
        </div>
        <span class="shop-card-meta">${Data.ELEMENTS[spec.element].name} · ${Data.ROLES[spec.role].name}</span>
        <span class="shop-card-meta">${spec.skill.name}：${spec.skill.desc}</span>
      `;
      btn.addEventListener('click', () => {
        const res = engine.buyFromShop(idx);
        if (!res.ok) {
          showToast(res.reason);
        } else if (res.evolved && res.evolved.length > 0) {
          playSfx('victory');
          showToast(`✨ 三合一进化！「${res.evolved[0].name}」升至 ${res.evolved[0].star}★！`);
        } else {
          playSfx('build');
        }
        renderAll();
      });
      shopGrid.appendChild(btn);
    });

    const fightBtn = $('btn-fight');
    if (s.phase === 'victory' || s.phase === 'gameover') {
      fightBtn.disabled = false;
      fightBtn.textContent = '↻ 再来一局';
    } else if (s.phase === 'battle') {
      fightBtn.disabled = false;
      fightBtn.textContent = s.battlePaused ? '▶ 继续战斗' : '⏸ 暂停战斗';
    } else {
      fightBtn.disabled = s.board.length === 0;
      fightBtn.textContent = `⚔️ 开始第 ${s.round} 关战斗`;
    }

    // 战报
    $('log-list').innerHTML = s.logs.map(line => `<li>${line}</li>`).join('');
  }

  function openQuizModal() {
    const quiz = engine.state.quiz;
    if (!quiz) return;
    const q = quiz.question;
    const subjLabels = { chinese: '语文', math: '数学', english: '英语', science: '科学' };
    $('quiz-title').textContent = `📚 ${quiz.rewardName}`;
    $('quiz-tag').textContent = `${subjLabels[q.subject] || q.subject} · ${q.tag || '巩固'}`;
    $('quiz-prompt').textContent = q.prompt;

    const speakBtn = $('quiz-speak');
    const isAudioTask = q.inputMode === 'audio-choice' || q.inputMode === 'spell';
    if (q.speakText && (isAudioTask || q.prompt.includes(q.speakText))) {
      speakBtn.hidden = false;
      speakBtn.textContent = isAudioTask ? '🔊 听发音 / 慢速切换' : '🔊 听英语发音';
      let slowNext = false;
      speakBtn.onclick = () => {
        if (window.PlayLearnQuizUI) window.PlayLearnQuizUI.speak(q.speakText, slowNext ? 0.7 : 0.95);
        else speakEnglish(q.speakText);
        if (isAudioTask) slowNext = !slowNext;
      };
      if (isAudioTask && window.PlayLearnQuizUI) {
        window.PlayLearnQuizUI.speak(q.speakText, 0.92);
      }
    } else {
      speakBtn.hidden = true;
    }

    const optsEl = $('quiz-options');
    const qTimer = window.PlayLearnQuizUI && window.PlayLearnQuizUI.createQuestionTimer
      ? window.PlayLearnQuizUI.createQuestionTimer()
      : null;
    const handleAnswer = (optIdx) => {
      const responseMs = qTimer ? qTimer.consumeFirstAttemptMs() : null;
      const res = engine.submitQuizAnswer(optIdx, { responseMs });
      $('dialog-quiz').close();
      if (res) {
        playSfx(res.correct ? 'correct' : 'wrong');
        showToast(res.correct ? res.rewardText : `💡 ${res.rewardText}（${res.explain}）`);
      }
      renderAll();
    };

    const renderChoices = () => {
      optsEl.innerHTML = '';
      q.options.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-opt';
        btn.textContent = `${['A', 'B', 'C', 'D'][i] || i + 1}. ${opt}`;
        btn.addEventListener('click', () => handleAnswer(i));
        optsEl.appendChild(btn);
      });
    };

    if (!(window.PlayLearnQuizUI && window.PlayLearnQuizUI.renderInteractiveInput(optsEl, q, handleAnswer, renderChoices))) {
      renderChoices();
    }

    const dlg = $('dialog-quiz');
    if (!dlg.open) dlg.showModal();
  }

  function handleBenchClick(index) {
    if (engine.state.phase !== 'prep') return;
    const unit = engine.state.bench[index];
    if (selected && selected.where === 'bench' && selected.index === index) {
      selected = null;
    } else if (unit) {
      selected = { where: 'bench', index };
      playSfx('click');
    } else if (selected && selected.where === 'board') {
      const res = engine.recallToBench(selected.row, selected.col);
      if (!res.ok) showToast(res.reason);
      else playSfx('click');
      selected = null;
    }
    renderAll();
  }

  function handleBoardClick(row, col) {
    if (engine.state.phase !== 'prep') return;
    const existing = engine.state.board.find(u => u.row === row && u.col === col);

    if (!selected) {
      if (existing) {
        selected = { where: 'board', row, col };
        playSfx('click');
        renderAll();
      }
      return;
    }

    if (selected.where === 'board' && selected.row === row && selected.col === col) {
      selected = null;
      renderAll();
      return;
    }

    if (selected.where === 'bench') {
      const res = engine.deployFromBench(selected.index, row, col);
      if (!res.ok) showToast(res.reason);
      else playSfx('build');
      selected = null;
      renderAll();
      return;
    }

    if (selected.where === 'board') {
      const res = engine.moveOnBoard(selected.row, selected.col, row, col);
      if (!res.ok) showToast(res.reason);
      else playSfx('click');
      selected = null;
      renderAll();
    }
  }

  function renderAll() {
    renderHud();
    renderBoard();
    renderBench();
    renderSelectionBar();
    renderSidePanels();
  }

  // 全局按钮绑定
  $('btn-reroll').addEventListener('click', () => {
    const res = engine.rerollShop(false);
    if (!res.ok) showToast(res.reason);
    else playSfx('dice');
    renderAll();
  });

  $('btn-xp').addEventListener('click', () => {
    const res = engine.buyXp(0);
    if (!res.ok) showToast(res.reason);
    else playSfx(res.leveledUp ? 'victory' : 'click');
    renderAll();
  });

  $('btn-fight').addEventListener('click', () => {
    if (engine.state.phase === 'victory' || engine.state.phase === 'gameover') {
      selected = null;
      engine.restart();
      renderAll();
      return;
    }
    if (engine.state.phase === 'battle') {
      engine.toggleBattlePause();
      playSfx('click');
      renderAll();
      return;
    }
    selected = null;
    const res = engine.startBattle();
    if (!res.ok) {
      showToast(res.reason);
      return;
    }
    playSfx('click');
    renderAll();
    startBattleLoop();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && engine.state.phase === 'battle' && !engine.state.battlePaused) {
      engine.pauseBattle();
      renderAll();
    }
  });

  $('btn-speed').addEventListener('click', () => {
    speed = speed === 1 ? 2 : 1;
    $('btn-speed').textContent = `⏩ ${speed}x`;
    if (engine.state.phase === 'battle') startBattleLoop();
  });

  $('btn-restart').addEventListener('click', () => {
    stopBattleLoop();
    selected = null;
    engine.restart();
    playSfx('click');
    renderAll();
  });

  $('btn-recall').addEventListener('click', () => {
    if (selected && selected.where === 'board') {
      const res = engine.recallToBench(selected.row, selected.col);
      if (!res.ok) showToast(res.reason);
      selected = null;
      renderAll();
    }
  });

  $('btn-sell').addEventListener('click', () => {
    if (!selected) return;
    const res = selected.where === 'bench'
      ? engine.sellUnit('bench', selected.index)
      : engine.sellUnit('board', { row: selected.row, col: selected.col });
    if (res.ok) playSfx('click');
    selected = null;
    renderAll();
  });

  $('btn-deselect').addEventListener('click', () => {
    selected = null;
    renderAll();
  });

  document.querySelectorAll('.quiz-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const res = engine.startQuiz(btn.dataset.reward);
      if (!res.ok) {
        showToast(res.reason);
        return;
      }
      openQuizModal();
    });
  });

  $('quiz-cancel').addEventListener('click', () => {
    engine.cancelQuiz();
    $('dialog-quiz').close();
  });

  if (Audio) {
    Audio.bindToggleButton($('btn-audio'));
  }

  renderAll();
})();
