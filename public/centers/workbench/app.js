/* PlayLearn V10.6 · 电脑创造工作台界面交互 */
(function () {
  const WB = window.PlayLearnWorkbench;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const storage = window.localStorage;
  const $ = id => document.getElementById(id);

  let activeTab = 'editor';
  let brush = '墙';
  let editingIndex = -1;
  let draft = WB.createDefaultMap(8);
  let sim = null;
  let program = [];

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function loadWorks() {
    const p = Profile.loadProfile(storage);
    return Array.isArray(p.study?.creations?.items) ? p.study.creations.items.slice() : [];
  }

  function saveWorks(items) {
    const p = Profile.loadProfile(storage);
    p.study = p.study || {};
    p.study.creations = { items, updated: Date.now() };
    const res = Profile.saveProfile(storage, p);
    refreshHeader();
    return res.ok;
  }

  function setStatus(id, msg, isErr) {
    const el = $(id);
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'wb-status' + (isErr ? ' is-err' : '');
  }

  function refreshHeader() {
    const { activeProfile } = Profile.listProfiles(storage);
    const works = loadWorks();
    $('wb-profile-pill').textContent = `${activeProfile.avatar} ${activeProfile.name}`;
    $('wb-works-count').textContent = `${works.length} 件地图作品`;
  }

  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll('[data-wb-tab]').forEach(btn => {
      const on = btn.dataset.wbTab === tab;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    $('wb-panel-editor').hidden = tab !== 'editor';
    $('wb-panel-playtest').hidden = tab !== 'playtest';
    $('wb-panel-works').hidden = tab !== 'works';
    if (tab === 'works') renderWorks();
    if (tab === 'playtest' && !sim) startPlaytest(draft);
  }

  function syncFormFromDraft() {
    const size = WB.inferGridSize(draft.cells) || 8;
    $('wb-size-select').value = String(size);
    $('wb-map-name').value = draft.name || '';
    $('wb-map-mode').value = draft.mode || '冒险';
    $('wb-map-rule').value = draft.rule || '开门';
    $('wb-map-story').value = draft.story || '';
    $('wb-map-questions').value = (draft.questions || []).map(q => `${q.prompt}|${q.answer}`).join('\n');
    renderEditorGrid();
  }

  function readDraftFromForm() {
    draft.name = $('wb-map-name').value.trim();
    draft.mode = $('wb-map-mode').value;
    draft.rule = $('wb-map-rule').value;
    draft.story = $('wb-map-story').value.trim();
    draft.questions = $('wb-map-questions').value
      .trim()
      .split('\n')
      .map(line => {
        const parts = line.split('|');
        return { prompt: (parts[0] || '').trim(), answer: (parts[1] || '').trim() };
      })
      .filter(q => q.prompt && q.answer);
    draft.updatedAt = Date.now();
  }

  function renderEditorGrid() {
    const size = WB.inferGridSize(draft.cells) || 8;
    const grid = $('wb-editor-grid');
    grid.style.gridTemplateColumns = `repeat(${size}, minmax(0, 1fr))`;
    const endIdx = size * size - 1;
    grid.innerHTML = draft.cells.map((tile, i) => {
      const label = i === 0 ? '起' : (i === endIdx ? '终' : tile);
      const cls = i === 0 ? 'wb-cell is-hero' : (i === endIdx ? 'wb-cell is-goal' : 'wb-cell');
      return `<button type="button" class="${cls}" data-cell-idx="${i}" data-tile="${esc(tile)}" ${i === 0 || i === endIdx ? 'disabled' : ''}>${esc(label)}</button>`;
    }).join('');
  }

  function saveDraft(andPlay) {
    readDraftFromForm();
    const check = WB.validateMap(draft);
    if (!check.ok) {
      setStatus('wb-editor-status', `⚠️ ${check.error}`, true);
      return false;
    }
    const items = loadWorks();
    const copy = JSON.parse(JSON.stringify(draft));
    if (editingIndex >= 0 && editingIndex < items.length) {
      items[editingIndex] = copy;
    } else {
      items.push(copy);
      editingIndex = items.length - 1;
    }
    if (!saveWorks(items)) {
      setStatus('wb-editor-status', '保存失败，请检查本地存储空间', true);
      return false;
    }
    setStatus('wb-editor-status', `✅ 作品「${copy.name}」已保存至当前小玩家作品架！`, false);
    if (Audio) Audio.play('reward');
    if (andPlay) {
      startPlaytest(copy);
      switchTab('playtest');
    }
    return true;
  }

  function startPlaytest(level) {
    sim = WB.createSimulation(level);
    $('wb-play-title').textContent = `试玩：${level.name}`;
    $('wb-play-meta').textContent = `${level.mode} · ${level.rule} · ${sim.size}×${sim.size}`;
    $('wb-quiz-box').hidden = true;
    setStatus('wb-play-status', '方向键 / WASD / 点击邻格或运行右侧积木程序开始闯关！', false);
    renderPlayGrid();
  }

  function renderPlayGrid() {
    if (!sim) return;
    const n = sim.size;
    const endIdx = n * n - 1;
    $('wb-play-hud').innerHTML = `
      <span class="pl-pill pl-pill-purple">步数 ${sim.moves}</span>
      <span class="pl-pill pl-pill-gold">⭐ 星星 ${sim.stars}</span>
      <span class="pl-pill pl-pill-mint">❓ 已答题 ${sim.solved}</span>
      <span class="pl-pill">❤️ 生命 ${sim.hp}</span>
      <span class="pl-pill">${sim.status === 'won' ? '🏆 已通关' : (sim.status === 'lost' ? '💥 失败' : '探险中')}</span>
    `;
    const grid = $('wb-play-grid');
    grid.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
    const adj = new Set(WB.neighbors(sim.pos, n));
    grid.innerHTML = sim.cells.map((tile, i) => {
      const isHero = i === sim.pos;
      const isGoal = i === endIdx;
      const label = isHero ? '🧭' : (isGoal ? '终' : tile);
      const cls = `wb-cell${isHero ? ' is-hero' : ''}${isGoal ? ' is-goal' : ''}`;
      const canClick = sim.status === 'playing' && !sim.pendingQuiz && adj.has(i) && tile !== '墙';
      return `<button type="button" class="${cls}" data-play-idx="${i}" data-tile="${esc(tile)}" ${canClick ? '' : 'disabled'}>${esc(label)}</button>`;
    }).join('');
  }

  function handleMoveDir(dir) {
    if (!sim || sim.status !== 'playing' || sim.pendingQuiz) return;
    const res = WB.stepMove(sim, dir);
    if (res.event === 'quiz') {
      $('wb-quiz-prompt').textContent = `❓ 答题门：${res.question.prompt}`;
      $('wb-quiz-input').value = '';
      $('wb-quiz-box').hidden = false;
      $('wb-quiz-input').focus();
      setStatus('wb-play-status', '答对即可打开答题门继续前行！', false);
    } else if (res.event === 'locked-goal') {
      setStatus('wb-play-status', '🔒 还有未完成的答题门，答完才能抵达终点！', true);
    } else if (res.event === 'portal') {
      setStatus('wb-play-status', '🌀 通过传送门瞬间跃迁！', false);
      if (Audio) Audio.play('boost');
    } else if (res.event === 'star') {
      setStatus('wb-play-status', '⭐ 收集到一颗星星！', false);
      if (Audio) Audio.play('reward');
    } else if (res.event === 'won') {
      setStatus('wb-play-status', `🏆 通关成功！共 ${sim.moves} 步，收集 ${sim.stars} 颗星！`, false);
      if (Audio) Audio.play('victory');
      if (Profile && typeof Profile.grantIslandCoins === 'function') {
        Profile.grantIslandCoins(storage, 10);
      }
    } else if (res.event === 'lost') {
      setStatus('wb-play-status', '💥 生命耗尽，点「重玩」再挑战一次！', true);
      if (Audio) Audio.play('wrong');
    }
    renderPlayGrid();
  }

  function renderProgramView() {
    const view = $('wb-program-view');
    if (program.length === 0) {
      view.textContent = '（点击上方积木编排指令）';
      return;
    }
    const sym = { up: '↑上', down: '↓下', left: '←左', right: '→右' };
    view.textContent = program.map(b =>
      b.type === 'repeat'
        ? `🔁×${b.times}[${b.body.map(x => sym[x.dir] || x.dir).join(' ')}]`
        : (sym[b.dir] || b.dir)
    ).join('  ➜  ');
  }

  function renderWorks() {
    const works = loadWorks();
    const listEl = $('wb-works-list');
    if (works.length === 0) {
      listEl.innerHTML = `<p class="sub-note">当前小玩家还没有保存的地图作品，点右上角「新建地图」开始创作吧！</p>`;
    } else {
      listEl.innerHTML = works.map((w, idx) => {
        const size = WB.inferGridSize(w.cells) || 6;
        return `
          <div class="wb-work-item">
            <div>
              <strong>${esc(w.name)}</strong>
              <small style="display:block;color:var(--pl-muted)">${esc(w.mode || '冒险')} · ${size}×${size} · ${(w.questions || []).length} 道自制题</small>
            </div>
            <div class="wb-btn-row">
              <button type="button" class="pl-btn pl-btn-sm pl-btn-primary" data-work-play="${idx}">▶ 试玩</button>
              <button type="button" class="pl-btn pl-btn-sm" data-work-edit="${idx}">✏️ 编辑</button>
              <button type="button" class="pl-btn pl-btn-sm" data-work-dup="${idx}">📋 复制</button>
              <button type="button" class="pl-btn pl-btn-sm" data-work-export="${idx}">📤 导出</button>
              <button type="button" class="pl-btn pl-btn-sm" data-work-del="${idx}">🗑 删除</button>
            </div>
          </div>
        `;
      }).join('');
    }

    const scEl = $('wb-showcase-list');
    const showcase = typeof Profile.collectWorksShowcase === 'function' ? Profile.collectWorksShowcase(storage) : [];
    if (showcase.length === 0) {
      scEl.innerHTML = `<p class="sub-note">去 3D 方块沙盒、AI 绘本、音乐启蒙学院或科学实验室创作后，作品会自动陈列在这里。</p>`;
    } else {
      scEl.innerHTML = showcase.map(w => `
        <a class="wb-work-item" href="../../${esc(w.href)}" style="text-decoration:none;color:inherit">
          <strong>${w.icon} ${esc(w.title)}</strong>
          <small style="color:var(--pl-muted)">${esc(w.meta)}</small>
        </a>
      `).join('');
    }
  }

  // 事件绑定
  $('wb-tabs').addEventListener('click', e => {
    const btn = e.target.closest('[data-wb-tab]');
    if (btn) switchTab(btn.dataset.wbTab);
  });

  $('wb-brushes').addEventListener('click', e => {
    const btn = e.target.closest('[data-brush]');
    if (!btn) return;
    brush = btn.dataset.brush;
    document.querySelectorAll('#wb-brushes .brush-btn').forEach(b => b.classList.toggle('is-active', b === btn));
  });

  $('wb-editor-grid').addEventListener('click', e => {
    const cell = e.target.closest('[data-cell-idx]');
    if (!cell || cell.disabled) return;
    const idx = Number(cell.dataset.cellIdx);
    draft.cells[idx] = brush;
    renderEditorGrid();
  });

  $('wb-size-select').addEventListener('change', () => {
    const size = Number($('wb-size-select').value) === 6 ? 6 : 8;
    draft = WB.createDefaultMap(size);
    editingIndex = -1;
    syncFormFromDraft();
  });

  $('wb-btn-new-map').addEventListener('click', () => {
    const size = Number($('wb-size-select').value) === 6 ? 6 : 8;
    draft = WB.createDefaultMap(size);
    editingIndex = -1;
    syncFormFromDraft();
    setStatus('wb-editor-status', '已创建新地图模板，自由布置吧！', false);
  });

  $('wb-save-play-btn').addEventListener('click', () => saveDraft(true));
  $('wb-save-only-btn').addEventListener('click', () => saveDraft(false));
  $('wb-play-restart').addEventListener('click', () => startPlaytest(draft));
  $('wb-back-editor').addEventListener('click', () => switchTab('editor'));

  $('wb-play-grid').addEventListener('click', e => {
    const cell = e.target.closest('[data-play-idx]');
    if (!cell || cell.disabled || !sim) return;
    const idx = Number(cell.dataset.playIdx);
    const diff = idx - sim.pos;
    if (diff === -sim.size) handleMoveDir('up');
    else if (diff === sim.size) handleMoveDir('down');
    else if (diff === -1) handleMoveDir('left');
    else if (diff === 1) handleMoveDir('right');
  });

  document.querySelectorAll('[data-move-dir]').forEach(btn => {
    btn.addEventListener('click', () => handleMoveDir(btn.dataset.moveDir));
  });

  $('wb-quiz-submit').addEventListener('click', () => {
    if (!sim || !sim.pendingQuiz) return;
    const res = WB.answerSimQuiz(sim, $('wb-quiz-input').value);
    if (res.ok) {
      $('wb-quiz-box').hidden = true;
      setStatus('wb-play-status', '✅ 答对了！答题门已开启！', false);
      if (Audio) Audio.play('reward');
    } else {
      setStatus('wb-play-status', res.status === 'lost' ? '💥 生命耗尽，请重玩！' : '❌ 再想一想，生命 -1', true);
      if (Audio) Audio.play('wrong');
    }
    renderPlayGrid();
  });

  document.querySelectorAll('[data-add-block]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (program.length >= 24) return;
      program.push({ type: 'move', dir: btn.dataset.addBlock });
      renderProgramView();
    });
  });

  $('wb-add-repeat').addEventListener('click', () => {
    if (program.length < 2) return;
    const lastTwo = program.splice(-2);
    program.push({ type: 'repeat', times: 2, body: lastTwo });
    renderProgramView();
  });

  $('wb-clear-program').addEventListener('click', () => {
    program = [];
    renderProgramView();
  });

  $('wb-run-program').addEventListener('click', () => {
    if (!sim || program.length === 0) return;
    const steps = WB.expandBlocks(program, 48);
    let executed = 0;
    for (const s of steps) {
      if (sim.status !== 'playing' || sim.pendingQuiz) break;
      const before = sim.pos;
      handleMoveDir(s.dir);
      executed += 1;
      if (sim.pendingQuiz || sim.status !== 'playing' || sim.pos === before) break;
    }
    if (!sim.pendingQuiz && sim.status === 'playing') {
      setStatus('wb-play-status', `🤖 积木程序执行了 ${executed} 步。`, false);
    }
  });

  $('wb-works-list').addEventListener('click', e => {
    const works = loadWorks();
    const playIdx = e.target.closest('[data-work-play]')?.dataset.workPlay;
    if (playIdx !== undefined && works[Number(playIdx)]) {
      draft = JSON.parse(JSON.stringify(works[Number(playIdx)]));
      editingIndex = Number(playIdx);
      startPlaytest(draft);
      switchTab('playtest');
      return;
    }
    const editIdx = e.target.closest('[data-work-edit]')?.dataset.workEdit;
    if (editIdx !== undefined && works[Number(editIdx)]) {
      draft = JSON.parse(JSON.stringify(works[Number(editIdx)]));
      editingIndex = Number(editIdx);
      syncFormFromDraft();
      switchTab('editor');
      return;
    }
    const dupIdx = e.target.closest('[data-work-dup]')?.dataset.workDup;
    if (dupIdx !== undefined && works[Number(dupIdx)]) {
      const copy = JSON.parse(JSON.stringify(works[Number(dupIdx)]));
      copy.name = `${copy.name}-副本`.slice(0, 32);
      copy.updatedAt = Date.now();
      works.push(copy);
      saveWorks(works);
      renderWorks();
      return;
    }
    const expIdx = e.target.closest('[data-work-export]')?.dataset.workExport;
    if (expIdx !== undefined && works[Number(expIdx)]) {
      const item = works[Number(expIdx)];
      const a = document.createElement('a');
      a.download = `${item.name || 'playlearn-map'}.json`;
      a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(item, null, 2));
      a.click();
      return;
    }
    const delIdx = e.target.closest('[data-work-del]')?.dataset.workDel;
    if (delIdx !== undefined && works[Number(delIdx)]) {
      works.splice(Number(delIdx), 1);
      saveWorks(works);
      renderWorks();
    }
  });

  $('wb-import-file').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const check = WB.validateMap(parsed);
      if (!check.ok) throw new Error(check.error);
      const works = loadWorks();
      works.push(parsed);
      saveWorks(works);
      draft = parsed;
      editingIndex = works.length - 1;
      syncFormFromDraft();
      renderWorks();
    } catch (err) {
      alert('导入失败：' + (err && err.message ? err.message : '作品格式无效'));
    }
    e.target.value = '';
  });

  $('wb-create-from-works').addEventListener('click', () => {
    draft = WB.createDefaultMap(8);
    editingIndex = -1;
    syncFormFromDraft();
    switchTab('editor');
  });

  window.addEventListener('keydown', e => {
    if (activeTab !== 'playtest') return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const map = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
    if (map[e.code]) {
      e.preventDefault();
      handleMoveDir(map[e.code]);
    }
  });

  refreshHeader();
  syncFormFromDraft();
})();
