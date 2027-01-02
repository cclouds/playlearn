/* PlayLearn V5.1 · 立体方块沙盒 3D Canvas 渲染与触控/键盘交互 */
(function () {
  const Engine = window.VoxelSandboxEngine;
  const Data = window.VoxelSandboxData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const storage = window.localStorage;

  if (!Engine || !Data) return;
  if (UI && UI.trackCurrentGame) UI.trackCurrentGame('voxel-sandbox', '立体方块沙盒', 'games/voxel-sandbox/');

  const game = new Engine(storage);
  const canvas = document.getElementById('voxel-canvas');
  const ctx = canvas.getContext('2d');

  const cam = {
    yaw: Math.PI / 4,
    pitch: 0.62,
    distance: 19,
    zoom: 1.05,
    cx: Data.GRID_SIZE / 2,
    cy: 1.0,
    cz: Data.GRID_SIZE / 2,
    roamMode: false
  };

  let activeTool = 'place';
  let activeMaterial = 'wood';
  let buildLayer = 0;
  let renderedFaces = [];
  let hoveredHit = null;
  let dragging = false;
  let dragMoved = false;
  let lastPointer = { x: 0, y: 0 };
  let animTime = 0;

  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  const materialMap = Object.fromEntries(Data.MATERIALS.map(m => [m.id, m]));

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function pointInPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].sx, yi = pts[i].sy;
      const xj = pts[j].sx, yj = pts[j].sy;
      const intersect = ((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / ((yj - yi) || 0.0001) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function buildCubeFaces(x, y, z, block) {
    const mat = materialMap[block.type] || Data.MATERIALS[0];
    const w = canvas.width;
    const h = canvas.height;
    const p = (dx, dy, dz) => Data.project3D(x + dx, y + dy, z + dz, cam, w, h);

    // 8 corners of voxel [x,x+1] x [y,y+1] x [z,z+1]
    const c000 = p(0, 0, 0), c100 = p(1, 0, 0), c101 = p(1, 0, 1), c001 = p(0, 0, 1);
    const c010 = p(0, 1, 0), c110 = p(1, 1, 0), c111 = p(1, 1, 1), c011 = p(0, 1, 1);

    const faces = [
      { pts: [c010, c110, c111, c011], color: mat.top, normal: [0, 1, 0], shade: 'top' },
      { pts: [c001, c101, c111, c011], color: mat.left, normal: [0, 0, 1], shade: 'side' },
      { pts: [c100, c101, c111, c110], color: mat.right, normal: [1, 0, 0], shade: 'side' },
      { pts: [c000, c100, c110, c010], color: mat.left, normal: [0, 0, -1], shade: 'side' },
      { pts: [c000, c001, c011, c010], color: mat.right, normal: [-1, 0, 0], shade: 'side' }
    ];

    const visible = [];
    for (const f of faces) {
      // Backface culling in screen space (signed area) + depth sort
      const a = f.pts[0], b = f.pts[1], c = f.pts[2];
      const cross = (b.sx - a.sx) * (c.sy - a.sy) - (b.sy - a.sy) * (c.sx - a.sx);
      // Top face or outward facing side
      if (f.shade === 'top' || Math.abs(cross) > 4) {
        const avgDepth = (f.pts[0].depth + f.pts[1].depth + f.pts[2].depth + f.pts[3].depth) * 0.25;
        visible.push({
          kind: 'block',
          x, y, z,
          block,
          mat,
          normal: f.normal,
          shade: f.shade,
          color: f.color,
          pts: f.pts,
          depth: avgDepth
        });
      }
    }
    return visible;
  }

  function drawScene() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Sky gradient + sun
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#c6ecff');
    skyGrad.addColorStop(0.6, '#eaf8ff');
    skyGrad.addColorStop(1, '#fff6df');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#ffce53';
    ctx.beginPath();
    ctx.arc(w - 72, 58, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#202b4c';
    ctx.stroke();

    const drawList = [];

    // Ground grid cells at active buildLayer (or y=0)
    for (let gx = 0; gx < Data.GRID_SIZE; gx++) {
      for (let gz = 0; gz < Data.GRID_SIZE; gz++) {
        const p0 = Data.project3D(gx, buildLayer, gz, cam, w, h);
        const p1 = Data.project3D(gx + 1, buildLayer, gz, cam, w, h);
        const p2 = Data.project3D(gx + 1, buildLayer, gz + 1, cam, w, h);
        const p3 = Data.project3D(gx, buildLayer, gz + 1, cam, w, h);
        const depth = (p0.depth + p1.depth + p2.depth + p3.depth) * 0.25 + 0.08;
        drawList.push({
          kind: 'ground',
          x: gx,
          y: buildLayer,
          z: gz,
          normal: [0, 1, 0],
          pts: [p0, p1, p2, p3],
          depth
        });
      }
    }

    // All placed blocks
    const blocks = game.getBlocks();
    for (const [k, block] of Object.entries(blocks)) {
      const [bx, by, bz] = k.split(',').map(Number);
      const faces = buildCubeFaces(bx, by, bz, block);
      for (const f of faces) drawList.push(f);
    }

    // Sort far -> near (larger depth drawn first)
    drawList.sort((a, b) => b.depth - a.depth);
    renderedFaces = drawList;

    for (const item of drawList) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(item.pts[0].sx, item.pts[0].sy);
      for (let i = 1; i < item.pts.length; i++) ctx.lineTo(item.pts[i].sx, item.pts[i].sy);
      ctx.closePath();

      if (item.kind === 'ground') {
        const isChecker = (item.x + item.z) % 2 === 0;
        ctx.fillStyle = buildLayer === 0
          ? (isChecker ? 'rgba(182, 232, 168, 0.72)' : 'rgba(160, 220, 148, 0.72)')
          : 'rgba(102, 81, 206, 0.08)';
        ctx.fill();
        ctx.strokeStyle = buildLayer === 0 ? 'rgba(32, 43, 76, 0.22)' : 'rgba(102, 81, 206, 0.28)';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.globalAlpha = item.mat.alpha;
        ctx.fillStyle = item.color;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#202b4c';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Decorative procedural details on top face
        const cx = (item.pts[0].sx + item.pts[2].sx) * 0.5;
        const cy = (item.pts[0].sy + item.pts[2].sy) * 0.5;
        if (item.shade === 'top') {
          if (item.block.type === 'grass') {
            ctx.fillStyle = (item.x + item.z) % 2 === 0 ? '#ff82a9' : '#ffce53';
            ctx.beginPath();
            ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
            ctx.fill();
          } else if (item.block.type === 'water') {
            const wave = Math.sin(animTime * 3 + item.x + item.z) * 2.5;
            ctx.strokeStyle = 'rgba(255,255,255,0.75)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(cx - 6, cy + wave * 0.4);
            ctx.lineTo(cx + 6, cy - wave * 0.4);
            ctx.stroke();
          } else if (item.block.type === 'lantern') {
            ctx.fillStyle = 'rgba(255, 245, 175, 0.9)';
            ctx.beginPath();
            ctx.arc(cx, cy, 5, 0, Math.PI * 2);
            ctx.fill();
          } else if (item.block.type === 'wood' && (item.block.rot % 2 === 1)) {
            ctx.strokeStyle = 'rgba(110, 62, 18, 0.45)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(item.pts[0].sx, item.pts[0].sy);
            ctx.lineTo(item.pts[2].sx, item.pts[2].sy);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    // Highlight hovered target
    if (hoveredHit) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(hoveredHit.pts[0].sx, hoveredHit.pts[0].sy);
      for (let i = 1; i < hoveredHit.pts.length; i++) ctx.lineTo(hoveredHit.pts[i].sx, hoveredHit.pts[i].sy);
      ctx.closePath();
      ctx.fillStyle = activeTool === 'remove' ? 'rgba(232, 93, 63, 0.35)' : 'rgba(255, 206, 83, 0.45)';
      ctx.fill();
      ctx.strokeStyle = activeTool === 'remove' ? '#e85d3f' : '#6651ce';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.restore();
    }

    // Watermark badge in corner (also looks great in screenshots!)
    const work = game.getActiveWork();
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.strokeStyle = '#202b4c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(12, 12, 238, 32, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#202b4c';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(`🧱 ${work.name} (${cam.roamMode ? '自由漫游' : '轨道视角'})`, 22, 33);
    ctx.restore();
  }

  function hitTest(canvasX, canvasY) {
    // Check front-most first (reverse of painter drawList)
    for (let i = renderedFaces.length - 1; i >= 0; i--) {
      const f = renderedFaces[i];
      if (pointInPoly(canvasX, canvasY, f.pts)) return f;
    }
    return null;
  }

  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / Math.max(1, rect.width)),
      y: (e.clientY - rect.top) * (canvas.height / Math.max(1, rect.height))
    };
  }

  function handleCanvasClick(canvasX, canvasY, forceRemove) {
    const hit = hitTest(canvasX, canvasY);
    if (!hit) return;

    const tool = forceRemove ? 'remove' : activeTool;
    if (tool === 'remove') {
      if (hit.kind !== 'block') return;
      const res = game.removeBlock(hit.x, hit.y, hit.z);
      if (res.ok) {
        if (Audio) Audio.play('break');
        refreshUI();
      }
      return;
    }

    if (tool === 'rotate') {
      if (hit.kind !== 'block') return;
      const res = game.rotateBlock(hit.x, hit.y, hit.z);
      if (res.ok) {
        if (Audio) Audio.play('click');
        if (UI) UI.showToast(`已将方块旋转至朝向 ${res.rot * 90}°`, { icon: '🔄' });
        refreshUI();
      }
      return;
    }

    // place mode
    let tx = hit.x, ty = hit.y, tz = hit.z;
    if (hit.kind === 'block') {
      tx += hit.normal[0];
      ty += hit.normal[1];
      tz += hit.normal[2];
    }
    const res = game.placeBlock(tx, ty, tz, activeMaterial, 0);
    if (res.ok) {
      if (Audio) Audio.play('place');
      refreshUI();
    } else if (res.needQuiz) {
      if (UI) UI.showToast(res.error, { type: 'error' });
      openQuizDialog();
    } else if (res.error && UI) {
      UI.showToast(res.error, { type: 'error' });
    }
  }

  canvas.addEventListener('pointerdown', e => {
    dragging = true;
    dragMoved = false;
    lastPointer = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', e => {
    const pos = getCanvasPos(e);
    if (dragging) {
      const dx = e.clientX - lastPointer.x;
      const dy = e.clientY - lastPointer.y;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        dragMoved = true;
        cam.yaw += dx * 0.008;
        cam.pitch = Math.max(0.22, Math.min(1.22, cam.pitch + dy * 0.006));
        lastPointer = { x: e.clientX, y: e.clientY };
        drawScene();
      }
      return;
    }
    hoveredHit = hitTest(pos.x, pos.y);
    drawScene();
  });

  canvas.addEventListener('pointerup', e => {
    const pos = getCanvasPos(e);
    if (!dragMoved) {
      handleCanvasClick(pos.x, pos.y, e.button === 2);
    }
    dragging = false;
    dragMoved = false;
  });

  canvas.addEventListener('contextmenu', e => e.preventDefault());

  function moveRoam(dir) {
    const step = 0.85;
    const fx = Math.sin(cam.yaw);
    const fz = Math.cos(cam.yaw);
    if (dir === 'up') { cam.cx -= fx * step; cam.cz -= fz * step; }
    if (dir === 'down') { cam.cx += fx * step; cam.cz += fz * step; }
    if (dir === 'left') { cam.cx -= fz * step; cam.cz += fx * step; }
    if (dir === 'right') { cam.cx += fz * step; cam.cz -= fx * step; }
    cam.cx = Math.max(0, Math.min(Data.GRID_SIZE, cam.cx));
    cam.cz = Math.max(0, Math.min(Data.GRID_SIZE, cam.cz));
    drawScene();
  }

  document.querySelectorAll('[data-roam]').forEach(btn => {
    btn.addEventListener('click', () => moveRoam(btn.dataset.roam));
  });

  window.addEventListener('keydown', e => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') { moveRoam('up'); }
    else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') { moveRoam('down'); }
    else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') { moveRoam('left'); }
    else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') { moveRoam('right'); }
    else if (e.key === 'q' || e.key === 'Q') { cam.yaw -= 0.25; drawScene(); }
    else if (e.key === 'e' || e.key === 'E') { cam.yaw += 0.25; drawScene(); }
  });

  document.querySelectorAll('[data-tool]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeTool = btn.dataset.tool;
      document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('is-selected', b === btn));
      if (Audio) Audio.play('click');
    });
  });

  document.getElementById('cam-left').addEventListener('click', () => { cam.yaw -= Math.PI / 6; drawScene(); });
  document.getElementById('cam-right').addEventListener('click', () => { cam.yaw += Math.PI / 6; drawScene(); });
  document.getElementById('cam-pitch').addEventListener('click', () => {
    cam.pitch = cam.pitch > 0.8 ? 0.42 : 0.96;
    drawScene();
  });
  document.getElementById('cam-roam').addEventListener('click', e => {
    cam.roamMode = !cam.roamMode;
    cam.distance = cam.roamMode ? 10.5 : 19;
    cam.pitch = cam.roamMode ? 0.34 : 0.62;
    e.currentTarget.classList.toggle('is-selected', cam.roamMode);
    if (UI) UI.showToast(cam.roamMode ? '已进入近景自由漫游模式！用 WASD 或左下方向键穿行建筑' : '已切换回全局轨道俯瞰视角', { icon: '🚶' });
    drawScene();
  });
  document.getElementById('cam-reset').addEventListener('click', () => {
    cam.yaw = Math.PI / 4;
    cam.pitch = 0.62;
    cam.distance = 19;
    cam.cx = Data.GRID_SIZE / 2;
    cam.cy = 1.0;
    cam.cz = Data.GRID_SIZE / 2;
    cam.roamMode = false;
    document.getElementById('cam-roam').classList.remove('is-selected');
    drawScene();
  });

  document.getElementById('layer-down').addEventListener('click', () => {
    buildLayer = Math.max(0, buildLayer - 1);
    document.getElementById('layer-val').textContent = String(buildLayer);
    drawScene();
  });
  document.getElementById('layer-up').addEventListener('click', () => {
    buildLayer = Math.min(Data.MAX_HEIGHT - 1, buildLayer + 1);
    document.getElementById('layer-val').textContent = String(buildLayer);
    drawScene();
  });

  // Materials bar
  function renderMaterials() {
    const inv = game.getInventory();
    const bar = document.getElementById('material-bar');
    bar.innerHTML = Data.MATERIALS.map(m => {
      const cnt = Number(inv[m.id]) || 0;
      const active = m.id === activeMaterial;
      return `<button type="button" class="mat-btn${active ? ' is-active' : ''}" data-mat="${m.id}">
        <span>${m.icon} ${m.name}</span>
        <span class="mat-count${cnt <= 0 ? ' is-empty' : ''}">${cnt}</span>
      </button>`;
    }).join('');
  }

  document.getElementById('material-bar').addEventListener('click', e => {
    const btn = e.target.closest('[data-mat]');
    if (!btn) return;
    activeMaterial = btn.dataset.mat;
    activeTool = 'place';
    document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('is-selected', b.dataset.tool === 'place'));
    if (Audio) Audio.play('click');
    renderMaterials();
  });

  // Works list
  function renderWorks() {
    const active = game.getActiveWork();
    const nameInput = document.getElementById('work-name-input');
    if (nameInput && document.activeElement !== nameInput) {
      nameInput.value = active.name;
    }
    const listEl = document.getElementById('works-list');
    listEl.innerHTML = game.state.works.map(w => {
      const isCur = w.id === active.id;
      const cnt = Object.keys(w.blocks || {}).length;
      return `<div class="work-item${isCur ? ' is-active' : ''}">
        <div class="work-item-row">
          <strong>${isCur ? '📌 ' : ''}${escapeHtml(w.name)}</strong>
          <span class="pl-pill">${cnt} 块</span>
        </div>
        <div class="work-item-row">
          <small style="color:var(--pl-muted)">${isCur ? '当前正在编辑' : '已保存'}</small>
          <div style="display:flex;gap:6px">
            ${isCur ? '' : `<button type="button" class="pl-btn pl-btn-sm" data-load-work="${escapeHtml(w.id)}">打开</button>`}
            ${game.state.works.length > 1 ? `<button type="button" class="pl-btn pl-btn-sm pl-btn-coral" data-del-work="${escapeHtml(w.id)}">删除</button>` : ''}
          </div>
        </div>
      </div>`;
    }).join('');
  }

  document.getElementById('new-work-btn').addEventListener('click', () => {
    const res = game.createWork(`创意作品 #${game.state.works.length + 1}`, false);
    if (res.ok) {
      if (Audio) Audio.play('build');
      if (UI) UI.showToast(`已新建空白沙盒「${res.work.name}」`, { icon: '✨' });
      refreshUI();
    } else if (UI) {
      UI.showToast(res.error, { type: 'error' });
    }
  });

  document.getElementById('rename-work-btn').addEventListener('click', () => {
    const val = document.getElementById('work-name-input').value;
    const res = game.renameActiveWork(val);
    if (res.ok) {
      if (UI) UI.showToast(`作品已重命名为「${res.work.name}」`, { icon: '💾' });
      refreshUI();
    } else if (UI) {
      UI.showToast(res.error, { type: 'error' });
    }
  });

  document.getElementById('works-list').addEventListener('click', e => {
    const loadBtn = e.target.closest('[data-load-work]');
    if (loadBtn) {
      const res = game.switchWork(loadBtn.dataset.loadWork);
      if (res.ok) {
        if (Audio) Audio.play('click');
        refreshUI();
      }
      return;
    }
    const delBtn = e.target.closest('[data-del-work]');
    if (delBtn) {
      const res = game.deleteWork(delBtn.dataset.delWork);
      if (res.ok) refreshUI();
    }
  });

  // Spatial tasks
  function renderTasks() {
    const { metrics, tasks } = game.evaluateTasks();
    document.getElementById('hud-metrics').textContent =
      `方块 ${metrics.totalBlocks} · 面积 ${metrics.footprintArea} · 体积 ${metrics.boundingVolume}`;
    const doneCount = tasks.filter(t => t.claimed).length;
    document.getElementById('task-count-pill').textContent = `${doneCount}/${tasks.length}`;

    const listEl = document.getElementById('tasks-list');
    listEl.innerHTML = tasks.map(t => `
      <div class="task-item${t.done ? ' is-done' : ''}">
        <div class="task-head">
          <strong>${escapeHtml(t.title)}</strong>
          <span class="pl-pill pl-pill-gold">+${t.rewardCoins}🪙</span>
        </div>
        <p>${escapeHtml(t.desc)}</p>
        <div class="task-foot">
          <span>${escapeHtml(t.progress)}</span>
          ${t.claimed
            ? '<span style="color:#16766b">✅ 已领奖</span>'
            : (t.done
              ? `<button type="button" class="pl-btn pl-btn-sm pl-btn-primary" data-claim-task="${t.id}">领取奖励 🏆</button>`
              : '<span style="color:var(--pl-muted)">建造中…</span>')}
        </div>
      </div>
    `).join('');
  }

  document.getElementById('tasks-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-claim-task]');
    if (!btn) return;
    const res = game.claimTaskReward(btn.dataset.claimTask);
    if (res.ok && !res.duplicate) {
      window.PlayWorld?.earn('voxel-sandbox',game.evaluateTasks().tasks.filter(t=>t.claimed).length);
      if (UI) UI.celebrateReward('空间任务达成！', `+${res.addedCoins} 金币 · +${res.addedXp} XP · 全材料礼盒 +3`);
      refreshUI();
    } else if (res.duplicate && UI) {
      UI.showToast('该任务奖励已领取过啦！');
    }
  });

  // Math quiz modal
  const quizDialog = document.getElementById('quiz-dialog');
  const quizPrompt = document.getElementById('quiz-prompt');
  const quizOptions = document.getElementById('quiz-options');
  const quizFeedback = document.getElementById('quiz-feedback');
  const nextQuizBtn = document.getElementById('next-quiz-btn');

  function loadNextQuiz() {
    const q = game.drawMathQuiz();
    quizFeedback.textContent = '';
    nextQuizBtn.hidden = true;
    if (!q) {
      quizPrompt.textContent = '暂时没有可用数学题';
      quizOptions.innerHTML = '';
      return;
    }
    quizPrompt.textContent = q.prompt;
    quizOptions.innerHTML = q.options.map((opt, idx) =>
      `<button type="button" class="quiz-opt-btn" data-opt-idx="${idx}">${escapeHtml(opt)}</button>`
    ).join('');
  }

  function openQuizDialog() {
    loadNextQuiz();
    quizDialog.showModal();
  }

  document.getElementById('open-quiz-btn').addEventListener('click', openQuizDialog);
  document.getElementById('close-quiz-btn').addEventListener('click', () => quizDialog.close());
  nextQuizBtn.addEventListener('click', loadNextQuiz);

  quizOptions.addEventListener('click', e => {
    const btn = e.target.closest('[data-opt-idx]');
    if (!btn || btn.disabled) return;
    quizOptions.querySelectorAll('button').forEach(b => { b.disabled = true; });
    const res = game.answerMathQuiz(Number(btn.dataset.optIdx), activeMaterial);
    if (res.correct) {
      if (Audio) Audio.play('correct');
      const matNames = Object.entries(res.granted).map(([id, n]) => `${materialMap[id].icon}${materialMap[id].name}+${n}`).join('、');
      quizFeedback.style.color = '#16766b';
      quizFeedback.textContent = `🎉 答对啦！获得 ${matNames} 与 🪙+5 金币！`;
    } else {
      if (Audio) Audio.play('wrong');
      quizFeedback.style.color = '#c0392b';
      quizFeedback.textContent = `正确答案是「${res.correctText}」。${res.explain}`;
    }
    nextQuizBtn.hidden = false;
    refreshUI();
  });

  // Screenshot modal
  const shotDialog = document.getElementById('shot-dialog');
  document.getElementById('screenshot-btn').addEventListener('click', () => {
    hoveredHit = null;
    drawScene();
    const url = canvas.toDataURL('image/png');
    document.getElementById('shot-preview-img').src = url;
    const dl = document.getElementById('shot-download-link');
    dl.href = url;
    dl.download = `${game.getActiveWork().name || 'voxel-work'}.png`;
    if (Audio) Audio.play('victory');
    shotDialog.showModal();
  });
  document.getElementById('close-shot-btn').addEventListener('click', () => shotDialog.close());
  document.getElementById('shot-ok-btn').addEventListener('click', () => shotDialog.close());

  // V11.1 蓝图建造 + 资源采集 + 自动化机关 + 作品分享码面板
  const v11Panel = document.createElement('section');
  v11Panel.className = 'pl-card';
  v11Panel.id = 'voxel-v11-panel';
  v11Panel.style.cssText = 'margin-top:12px;display:grid;gap:12px';
  document.querySelector('main')?.appendChild(v11Panel);

  function renderV11Panel() {
    const bpProg = game.getBlueprintProgress();
    const auto = game.getAutomationState();
    v11Panel.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px">
        <div>
          <strong>📐 蓝图建造指引</strong>
          <div style="display:flex;flex-wrap:wrap;gap:4px;margin:6px 0">
            ${Data.BLUEPRINTS.map(bp => `
              <button type="button" class="pl-btn pl-btn-sm ${game.state.activeBlueprintId === bp.id ? 'pl-btn-primary' : ''}" data-select-bp="${bp.id}">${escapeHtml(bp.name.replace('蓝图', ''))}</button>
            `).join('')}
          </div>
          <div style="font-size:12px;color:var(--pl-muted)">${escapeHtml(bpProg.blueprint.desc)}</div>
          <div style="font-size:13px;font-weight:800;margin:4px 0">蓝图完成度：${bpProg.matched}/${bpProg.total}（${bpProg.pct}%）</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="pl-btn pl-btn-sm" id="btn-bp-place-one" ${bpProg.done ? 'disabled' : ''}>🧱 按蓝图搭下一块</button>
            <button type="button" class="pl-btn pl-btn-sm pl-btn-primary" id="btn-bp-claim" ${bpProg.done && !bpProg.claimed ? '' : 'disabled'}>${bpProg.claimed ? '✅ 已领蓝图奖' : `🏆 领取 +${bpProg.blueprint.rewardCoins}币`}</button>
          </div>
        </div>

        <div>
          <strong>⛏️ 资源采集与自动化机关</strong>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">
            ${Data.GATHER_NODES.map(n => `<button type="button" class="pl-btn pl-btn-sm pl-btn-mint" data-gather="${n.id}">${n.icon} 采集${escapeHtml(n.name)}</button>`).join('')}
            <button type="button" class="pl-btn pl-btn-sm" id="btn-tool-up">🔨 工具 Lv.${game.state.toolLevel || 1}${game.state.toolLevel >= 5 ? '(满)' : ` 升级🪙${15 * (game.state.toolLevel || 1)}`}</button>
          </div>
          <div style="font-size:12px;padding:6px 8px;border-radius:8px;background:#f8fafc;border:1.5px solid #cbd5e1">
            ⚡ 机关网络：已通电 <b>${auto.poweredKeys.length}</b> 格 · 运行采集机 <b>${auto.activeHarvesters}</b> 台 · 传送带 <b>${auto.activeConveyors}</b> 节 · 累计自动产出 <b>${game.state.autoProduced || 0}</b> 块
            <div style="margin-top:6px"><button type="button" class="pl-btn pl-btn-sm pl-btn-primary" id="btn-auto-collect" ${auto.yieldPerCycle > 0 ? '' : 'disabled'}>🤖 触发机关产出（+${auto.yieldPerCycle || 0}材）</button></div>
          </div>
        </div>

        <div>
          <strong>🔗 离线作品分享码</strong>
          <p style="font-size:12px;color:var(--pl-muted);margin:4px 0">把当前 3D 作品导出为离线分享码发给同学或家人，粘贴即可导入二次创作！</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">
            <button type="button" class="pl-btn pl-btn-sm pl-btn-primary" id="btn-export-share">📤 生成作品分享码</button>
            <button type="button" class="pl-btn pl-btn-sm" id="btn-import-share">📥 导入分享码</button>
          </div>
          <input id="voxel-share-input" type="text" placeholder="点击生成或在此粘贴 PLVX1-... 分享码" style="width:100%;padding:6px 8px;border:1.5px solid #cbd5e1;border-radius:8px;font-size:12px">
        </div>
      </div>
    `;

    v11Panel.querySelectorAll('[data-select-bp]').forEach(btn => {
      btn.addEventListener('click', () => {
        game.state.activeBlueprintId = btn.dataset.selectBp;
        game.save();
        refreshUI();
      });
    });
    v11Panel.querySelector('#btn-bp-place-one')?.addEventListener('click', () => {
      const p = game.getBlueprintProgress();
      if (!p.missing.length) return;
      const next = p.missing[0];
      const [x, y, z] = next.key.split(',').map(Number);
      const res = game.placeBlock(x, y, z, next.type, 0);
      if (res.ok) {
        Audio?.play?.('click');
        UI?.triggerHitFeedback?.({ target: canvas, text: '📐 蓝图+1', color: '#16a34a', shake: false });
        window.PlayLearnShell?.saveCheckpoint?.('blueprint');
        refreshUI();
      } else {
        UI?.showToast?.(res.error, { type: 'error' });
      }
    });
    v11Panel.querySelector('#btn-bp-claim')?.addEventListener('click', () => {
      const res = game.claimBlueprintReward();
      if (res.ok && !res.duplicate) {
        UI?.celebrateReward?.('📐 立体蓝图建造完工！', `+${res.addedCoins} 金币 · +${res.addedXp} XP`);
        refreshUI();
      }
    });
    v11Panel.querySelectorAll('[data-gather]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = game.gatherResource(btn.dataset.gather);
        if (res.ok) {
          Audio?.play?.('reward');
          const txt = Object.entries(res.gained).map(([k, v]) => `${materialMap[k]?.icon || ''}+${v}`).join(' ');
          UI?.showToast?.(`采集成功：${txt}`, { type: 'reward', duration: 1800 });
          refreshUI();
        }
      });
    });
    v11Panel.querySelector('#btn-tool-up')?.addEventListener('click', () => {
      const res = game.upgradeTool();
      if (res.ok) {
        Audio?.play?.('levelup');
        UI?.showToast?.(`工具升级至 Lv.${res.level}！`, { type: 'reward' });
        refreshUI();
      } else {
        UI?.showToast?.(res.error, { type: 'error' });
      }
    });
    v11Panel.querySelector('#btn-auto-collect')?.addEventListener('click', () => {
      const res = game.tickAutomation();
      if (res.ok) {
        Audio?.play?.('reward');
        UI?.showToast?.(`🤖 自动机关产出 +${res.produced} 方块材料！`, { type: 'reward' });
        refreshUI();
      }
    });
    v11Panel.querySelector('#btn-export-share')?.addEventListener('click', () => {
      const code = game.exportShareCode();
      const input = v11Panel.querySelector('#voxel-share-input');
      if (input) input.value = code;
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).catch(() => {});
      UI?.showToast?.('已生成并复制作品分享码！', { type: 'reward' });
    });
    v11Panel.querySelector('#btn-import-share')?.addEventListener('click', () => {
      const code = v11Panel.querySelector('#voxel-share-input')?.value || '';
      const res = game.importShareCode(code);
      if (res.ok) {
        Audio?.play?.('victory');
        UI?.showToast?.(`已导入作品「${res.work.name}」（${res.blockCount} 块）！`, { type: 'reward' });
        refreshUI();
      } else {
        UI?.showToast?.(res.error, { type: 'error' });
      }
    });
  }

  window.PlayLearnShell?.setHandlers?.({
    getCheckpoint() {
      const snap = game.exportSnapshot();
      return {
        active: true,
        runId: snap.runId,
        href: 'games/voxel-sandbox/?resume=1',
        summary: `作品「${game.getActiveWork().name}」· ${snap.blockCount} 块方块`,
        snapshot: snap
      };
    }
  });

  const savedVoxelCp = Profile?.getCheckpoint?.(storage, 'voxel-sandbox');
  if (savedVoxelCp && savedVoxelCp.kind === 'snapshot' && savedVoxelCp.snapshot) {
    game.restoreSnapshot(savedVoxelCp.snapshot);
  }

  function refreshUI() {
    const profile = Profile.loadProfile(storage);
    document.getElementById('hud-coins').textContent = `🪙 ${(profile.islandHome && profile.islandHome.coins) || 0}`;
    renderMaterials();
    renderWorks();
    renderTasks();
    renderV11Panel();
    drawScene();
  }

  refreshUI();
  // V6.9 按需重绘：切后台暂停、减弱动画时停帧、场景无水方块时跳过冗余重绘
  let skippedRedraws = 0;
  setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) {
      skippedRedraws += 1;
      return;
    }
    if (UI && UI.isReducedMotion && UI.isReducedMotion()) {
      skippedRedraws += 1;
      return;
    }
    const work = game.getActiveWork();
    const hasWater = work && Array.isArray(work.blocks) && work.blocks.some(b => b.type === 'water');
    if (!hasWater) {
      skippedRedraws += 1;
      return;
    }
    animTime += 0.16;
    drawScene();
  }, 220);
  window.__voxelPerfStats = () => ({ skippedRedraws });
})();
