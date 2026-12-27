/* PlayLearn V5.3 · 少儿编程乐园可视化舞台、积木拖拽与单步调试 UI */
(function () {
  const Engine = window.CodingParkEngine;
  const Data = window.CodingParkData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const storage = window.localStorage;

  if (!Engine || !Data) return;
  if (UI && UI.trackCurrentGame) UI.trackCurrentGame('coding-park', '少儿编程乐园', 'games/coding-park/');

  const game = new Engine(storage);
  const blockMeta = Object.fromEntries(Data.BLOCK_CATALOG.map(b => [b.type, b]));

  let activeStageId = Data.STAGES[0].id;
  let mainBlocks = [];
  let skillBlocks = [];
  let activeTarget = 'main'; // 'main' | 'skill' | repeatBlockId
  let nextBlockUid = 1;

  let lastRun = null;
  let playIdx = 0;
  let playTimer = null;
  let highlightBlockId = null;

  const canvas = document.getElementById('robot-canvas');
  const ctx = canvas.getContext('2d');
  const execMsg = document.getElementById('exec-msg');

  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function makeBlock(type) {
    const def = blockMeta[type];
    const b = { id: 'blk-' + (nextBlockUid++), type };
    if (def && def.hasCount) b.count = def.defaultCount || 3;
    if (def && def.hasBody) b.body = [];
    return b;
  }

  function getStage() {
    return game.getStage(activeStageId);
  }

  function stopPlayback() {
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = null;
    }
  }

  function resetSimulationState() {
    stopPlayback();
    lastRun = null;
    playIdx = 0;
    highlightBlockId = null;
    execMsg.className = 'exec-msg';
    execMsg.textContent = `当前关卡：${getStage().hint}`;
    renderWorkspaces();
    drawStageFrame(null);
  }

  function refreshHud() {
    const profile = Profile.loadProfile(storage);
    document.getElementById('hud-coins').textContent = `🪙 ${(profile.islandHome && profile.islandHome.coins) || 0}`;
    const cleared = Object.keys(game.saveData.clearedStages || {}).length;
    document.getElementById('hud-progress').textContent = `已通关 ${cleared}/${Data.STAGES.length} · ⭐ ${game.saveData.totalStars || 0}`;

    document.getElementById('stage-strip').innerHTML = Data.STAGES.map(s => {
      const rec = game.saveData.clearedStages[s.id];
      const active = s.id === activeStageId;
      return `<button type="button" class="stage-pill${active ? ' is-active' : ''}${rec ? ' is-cleared' : ''}" data-stage-id="${s.id}">
        ${s.index}. ${escapeHtml(s.concept)} ${rec ? '★'.repeat(rec.stars || 1) : ''}
      </button>`;
    }).join('');
  }

  function renderPalette() {
    const stage = getStage();
    const allowed = new Set(stage.allowedBlocks || []);
    document.getElementById('block-palette').innerHTML = Data.BLOCK_CATALOG
      .filter(b => allowed.has(b.type))
      .map(b => `<button type="button" class="pal-block" draggable="true" data-add-block="${b.type}" style="background:${b.color}">
        ${b.icon} ${escapeHtml(b.label)}
      </button>`).join('');

    const usesSkill = Boolean(stage.usesSkill);
    document.getElementById('target-toggle').hidden = !usesSkill;
    document.getElementById('skill-workspace-wrap').hidden = !usesSkill;
    if (!usesSkill && activeTarget === 'skill') activeTarget = 'main';
  }

  function renderBlockListHtml(blocks, listKind, parentId) {
    if (!blocks || blocks.length === 0) {
      return '<div style="font-size:12px;color:var(--pl-muted);text-align:center;padding:12px">点击上方积木块或拖拽到这里拼接程序</div>';
    }
    return blocks.map((b, idx) => {
      const meta = blockMeta[b.type] || { icon: '🧩', label: b.type, color: '#fff' };
      const running = highlightBlockId && b.id === highlightBlockId;
      const countCtrl = meta.hasCount
        ? `<button type="button" class="ws-mini" data-cnt-delta="-1" data-bid="${b.id}">－</button>
           <span>${b.count} 次</span>
           <button type="button" class="ws-mini" data-cnt-delta="1" data-bid="${b.id}">＋</button>`
        : '';
      const insideBtn = meta.hasBody
        ? `<button type="button" class="ws-mini" data-focus-repeat="${b.id}">${activeTarget === b.id ? '✓ 正添加到循环内' : '＋ 往里加积木'}</button>`
        : '';
      const bodyHtml = meta.hasBody
        ? `<div class="repeat-body">${renderBlockListHtml(b.body || [], 'repeat', b.id)}</div>`
        : '';

      return `<div class="ws-block${running ? ' is-running' : ''}" style="background:${meta.color}" data-block-id="${b.id}">
        <div class="ws-block-row">
          <span>${meta.icon} ${escapeHtml(meta.label)}</span>
          <div class="ws-block-actions">
            ${countCtrl}
            ${insideBtn}
            ${idx > 0 ? `<button type="button" class="ws-mini" data-move-dir="-1" data-list="${listKind}" data-parent="${parentId || ''}" data-idx="${idx}" aria-label="上移">↑</button>` : ''}
            ${idx < blocks.length - 1 ? `<button type="button" class="ws-mini" data-move-dir="1" data-list="${listKind}" data-parent="${parentId || ''}" data-idx="${idx}" aria-label="下移">↓</button>` : ''}
            <button type="button" class="ws-mini" data-del-block="${b.id}" aria-label="删除积木">✕</button>
          </div>
        </div>
        ${bodyHtml}
      </div>`;
    }).join('');
  }

  function renderWorkspaces() {
    document.getElementById('main-workspace').innerHTML = renderBlockListHtml(mainBlocks, 'main', '');
    document.getElementById('skill-workspace').innerHTML = renderBlockListHtml(skillBlocks, 'skill', '');
    const stage = getStage();
    const total = mainBlocks.length + skillBlocks.length;
    document.getElementById('ws-budget').textContent = `当前主/函数积木：${total} · 三星参考 ≤ ${stage.parBlocks + 1} 块`;

    document.querySelectorAll('[data-ws-target]').forEach(btn => {
      btn.classList.toggle('is-target', btn.dataset.wsTarget === activeTarget);
    });
  }

  function findBlockAndParent(list, id) {
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === id) return { list, idx: i, block: list[i] };
      if (Array.isArray(list[i].body)) {
        const sub = findBlockAndParent(list[i].body, id);
        if (sub) return sub;
      }
    }
    return null;
  }

  function addBlockToActiveTarget(type, forcedZone) {
    const newB = makeBlock(type);
    const target = forcedZone || activeTarget;
    if (target === 'skill') {
      skillBlocks.push(newB);
    } else if (target === 'main') {
      mainBlocks.push(newB);
    } else {
      const found = findBlockAndParent(mainBlocks, target) || findBlockAndParent(skillBlocks, target);
      if (found && Array.isArray(found.block.body) && type !== 'repeat') {
        found.block.body.push(newB);
      } else {
        mainBlocks.push(newB);
      }
    }
    if (Audio) Audio.play('place');
    renderWorkspaces();
  }

  function drawStageFrame(frame) {
    const stage = getStage();
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const pad = 28;
    const cellW = Math.floor((w - pad * 2) / stage.cols);
    const cellH = Math.floor((h - pad * 2) / stage.rows);
    const cell = Math.min(cellW, cellH);
    const ox = Math.floor((w - cell * stage.cols) / 2);
    const oy = Math.floor((h - cell * stage.rows) / 2);

    const walls = new Set(stage.walls || []);
    const obstacles = new Set(stage.obstacles || []);
    const gems = new Set(stage.gems || []);
    const batteries = new Set(stage.batteries || []);
    const gates = new Set(stage.gates || []);
    const opened = new Set((frame && frame.openedGates) || []);

    // Draw grid cells
    for (let gy = 0; gy < stage.rows; gy++) {
      for (let gx = 0; gx < stage.cols; gx++) {
        const px = ox + gx * cell;
        const py = oy + gy * cell;
        const k = `${gx},${gy}`;
        ctx.fillStyle = walls.has(k) ? '#465273' : ((gx + gy) % 2 === 0 ? '#ffffff' : '#eef5ff');
        ctx.fillRect(px, py, cell, cell);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px, py, cell, cell);

        if (walls.has(k)) {
          ctx.fillStyle = '#333d59';
          ctx.fillRect(px + 4, py + 4, cell - 8, cell - 8);
        }
        if (obstacles.has(k)) {
          ctx.fillStyle = '#e85d3f';
          ctx.beginPath();
          ctx.moveTo(px + cell * 0.5, py + cell * 0.18);
          ctx.lineTo(px + cell * 0.82, py + cell * 0.82);
          ctx.lineTo(px + cell * 0.18, py + cell * 0.82);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#202b4c';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        if (batteries.has(k)) {
          ctx.font = `${Math.round(cell * 0.48)}px system-ui`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🔋', px + cell / 2, py + cell / 2);
        }
        if (gates.has(k) && !opened.has(k)) {
          ctx.fillStyle = '#ff9f43';
          ctx.fillRect(px + 8, py + 8, cell - 16, cell - 16);
          ctx.strokeStyle = '#202b4c';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 8, py + 8, cell - 16, cell - 16);
          ctx.font = `${Math.round(cell * 0.42)}px system-ui`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🚪', px + cell / 2, py + cell / 2);
        }
        if (gems.has(k)) {
          ctx.font = `${Math.round(cell * 0.44)}px system-ui`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('💎', px + cell / 2, py + cell / 2);
        }
        if (gx === stage.goal.x && gy === stage.goal.y) {
          ctx.fillStyle = 'rgba(127, 228, 205, 0.45)';
          ctx.fillRect(px + 3, py + 3, cell - 6, cell - 6);
          ctx.font = `${Math.round(cell * 0.5)}px system-ui`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🏁', px + cell / 2, py + cell / 2);
        }
      }
    }

    // Draw robot trail
    if (lastRun && playIdx > 0) {
      ctx.save();
      ctx.strokeStyle = '#6651ce';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= Math.min(playIdx, lastRun.trace.length - 1); i++) {
        const pt = lastRun.trace[i];
        const cx = ox + pt.x * cell + cell / 2;
        const cy = oy + pt.y * cell + cell / 2;
        if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Draw original XiaoZhi Robot
    const rx = frame ? frame.x : stage.start.x;
    const ry = frame ? frame.y : stage.start.y;
    const rdir = frame ? frame.dir : stage.start.dir;
    const cx = ox + rx * cell + cell / 2;
    const cy = oy + ry * cell + cell / 2;
    const r = cell * 0.34;

    ctx.save();
    ctx.translate(cx, cy);
    // Body
    ctx.fillStyle = '#6651ce';
    ctx.strokeStyle = '#202b4c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-r, -r, r * 2, r * 2, 10);
    ctx.fill();
    ctx.stroke();
    // Glowing eyes
    ctx.fillStyle = '#7fe4cd';
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.1, 4, 0, Math.PI * 2);
    ctx.arc(r * 0.35, -r * 0.1, 4, 0, Math.PI * 2);
    ctx.fill();
    // Direction arrow nose
    const angles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
    ctx.rotate(angles[rdir] || 0);
    ctx.fillStyle = '#ffce53';
    ctx.beginPath();
    ctx.moveTo(r + 8, 0);
    ctx.lineTo(r - 2, -6);
    ctx.lineTo(r - 2, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Update watch pills
    document.getElementById('watch-pos').textContent = `位置 (${rx},${ry})`;
    document.getElementById('watch-energy').textContent = `🔋 energy = ${frame ? frame.energy : 0}`;
    document.getElementById('watch-gems').textContent = `💎 宝石 ${frame ? frame.gems : 0}/${stage.gems.length}`;
    document.getElementById('watch-steps').textContent = `步数 ${frame ? frame.step : 0}`;
  }

  function finalizePlaybackOutcome() {
    if (!lastRun) return;
    if (lastRun.success) {
      execMsg.className = 'exec-msg is-ok';
      const starTxt = '★'.repeat(lastRun.stars) + '☆'.repeat(3 - lastRun.stars);
      execMsg.textContent = `🎉 通关成功！${starTxt} · 共执行 ${lastRun.stepsExecuted} 步！`;
      if (Audio) Audio.play('victory');
      if (UI && lastRun.reward && !lastRun.reward.duplicate) {
        UI.celebrateReward(`🤖 ${lastRun.stage.concept}通关！`, `+${lastRun.reward.addedCoins} 金币 · +${lastRun.reward.addedXp} XP`);
      }
      refreshHud();
    } else {
      execMsg.className = 'exec-msg is-error';
      execMsg.textContent = `⚠️ ${lastRun.failReason}`;
      if (Audio) Audio.play('wrong');
    }
  }

  function showTraceStep(idx) {
    if (!lastRun) return;
    const clamped = Math.max(0, Math.min(lastRun.trace.length - 1, idx));
    playIdx = clamped;
    const frame = lastRun.trace[clamped];
    highlightBlockId = frame.blockId;
    execMsg.className = 'exec-msg';
    execMsg.textContent = `第 ${frame.step} 步：${frame.msg}`;
    if (Audio && clamped > 0) Audio.play('step');
    renderWorkspaces();
    drawStageFrame(frame);
    if (clamped >= lastRun.trace.length - 1) {
      stopPlayback();
      finalizePlaybackOutcome();
    }
  }

  function loadStage(stageId) {
    activeStageId = stageId;
    mainBlocks = [];
    skillBlocks = [];
    activeTarget = 'main';
    const stage = getStage();
    document.getElementById('stage-title').textContent = stage.title;
    document.getElementById('stage-desc').textContent = stage.desc;
    refreshHud();
    renderPalette();
    resetSimulationState();
  }

  document.getElementById('stage-strip').addEventListener('click', e => {
    const btn = e.target.closest('[data-stage-id]');
    if (!btn) return;
    if (Audio) Audio.play('click');
    loadStage(btn.dataset.stageId);
  });

  document.getElementById('target-toggle').addEventListener('click', e => {
    const btn = e.target.closest('[data-ws-target]');
    if (!btn) return;
    activeTarget = btn.dataset.wsTarget;
    renderWorkspaces();
  });

  // Palette click & drag
  document.getElementById('block-palette').addEventListener('click', e => {
    const btn = e.target.closest('[data-add-block]');
    if (!btn) return;
    addBlockToActiveTarget(btn.dataset.addBlock);
  });

  document.getElementById('block-palette').addEventListener('dragstart', e => {
    const btn = e.target.closest('[data-add-block]');
    if (!btn || !e.dataTransfer) return;
    e.dataTransfer.setData('text/plain', btn.dataset.addBlock);
  });

  document.querySelectorAll('[data-drop-zone]').forEach(zone => {
    zone.addEventListener('dragover', e => {
      e.preventDefault();
      zone.classList.add('is-drag-over');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('is-drag-over'));
    zone.addEventListener('drop', e => {
      e.preventDefault();
      zone.classList.remove('is-drag-over');
      const type = e.dataTransfer && e.dataTransfer.getData('text/plain');
      if (type && blockMeta[type]) {
        addBlockToActiveTarget(type, zone.dataset.dropZone);
      }
    });
  });

  // Workspace item actions
  document.querySelector('.editor-card').addEventListener('click', e => {
    const del = e.target.closest('[data-del-block]');
    if (del) {
      const f = findBlockAndParent(mainBlocks, del.dataset.delBlock) || findBlockAndParent(skillBlocks, del.dataset.delBlock);
      if (f) {
        f.list.splice(f.idx, 1);
        if (activeTarget === del.dataset.delBlock) activeTarget = 'main';
        renderWorkspaces();
      }
      return;
    }
    const cntBtn = e.target.closest('[data-cnt-delta]');
    if (cntBtn) {
      const f = findBlockAndParent(mainBlocks, cntBtn.dataset.bid) || findBlockAndParent(skillBlocks, cntBtn.dataset.bid);
      if (f && f.block) {
        f.block.count = Math.max(1, Math.min(10, (f.block.count || 2) + Number(cntBtn.dataset.cntDelta)));
        renderWorkspaces();
      }
      return;
    }
    const focusRep = e.target.closest('[data-focus-repeat]');
    if (focusRep) {
      activeTarget = activeTarget === focusRep.dataset.focusRepeat ? 'main' : focusRep.dataset.focusRepeat;
      renderWorkspaces();
      return;
    }
    const mv = e.target.closest('[data-move-dir]');
    if (mv) {
      const dir = Number(mv.dataset.moveDir);
      const idx = Number(mv.dataset.idx);
      let list = mv.dataset.list === 'skill' ? skillBlocks : mainBlocks;
      if (mv.dataset.list === 'repeat' && mv.dataset.parent) {
        const f = findBlockAndParent(mainBlocks, mv.dataset.parent) || findBlockAndParent(skillBlocks, mv.dataset.parent);
        if (f && f.block && Array.isArray(f.block.body)) list = f.block.body;
      }
      const nextIdx = idx + dir;
      if (nextIdx >= 0 && nextIdx < list.length) {
        const tmp = list[idx];
        list[idx] = list[nextIdx];
        list[nextIdx] = tmp;
        renderWorkspaces();
      }
    }
  });

  document.getElementById('btn-hint').addEventListener('click', () => {
    const stage = getStage();
    mainBlocks = JSON.parse(JSON.stringify(stage.starterHintProgram || []));
    skillBlocks = JSON.parse(JSON.stringify(stage.starterHintSkill || []));
    activeTarget = 'main';
    if (UI) UI.showToast('已载入示范思路，点「▶ 运行程序」或「⏭ 逐步执行」观察效果！', { icon: '💡' });
    resetSimulationState();
  });

  document.getElementById('btn-run').addEventListener('click', () => {
    stopPlayback();
    lastRun = game.runStage(activeStageId, mainBlocks, skillBlocks);
    playIdx = 0;
    showTraceStep(0);
    const delay = (UI && UI.isReducedMotion && UI.isReducedMotion()) ? 120 : 340;
    playTimer = setInterval(() => {
      if (!lastRun || playIdx >= lastRun.trace.length - 1) {
        stopPlayback();
        return;
      }
      showTraceStep(playIdx + 1);
    }, delay);
  });

  document.getElementById('btn-step').addEventListener('click', () => {
    stopPlayback();
    if (!lastRun) {
      lastRun = game.runStage(activeStageId, mainBlocks, skillBlocks);
      playIdx = 0;
    }
    if (playIdx < lastRun.trace.length - 1) {
      showTraceStep(playIdx + 1);
    } else {
      finalizePlaybackOutcome();
    }
  });

  document.getElementById('btn-reset').addEventListener('click', resetSimulationState);
  document.getElementById('btn-clear').addEventListener('click', () => {
    mainBlocks = [];
    skillBlocks = [];
    activeTarget = 'main';
    resetSimulationState();
  });

  loadStage(Data.STAGES[0].id);
})();
