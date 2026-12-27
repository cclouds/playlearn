/* PlayLearn 大厅交互：家长中心、错题打印、批量录题与 JSON 备份恢复 */
(function () {
  const Questions = window.PlayLearnQuestions;
  const Profile = window.PlayLearnProfile;
  const Backup = window.PlayLearnBackup;
  const AIEngine = window.PlayLearnAI;
  const storage = window.localStorage;

  const helpDialog = document.getElementById('help-dialog');
  const backupDialog = document.getElementById('backup-dialog');
  const parentDialog = document.getElementById('parent-dialog');
  const profileDialog = document.getElementById('profile-dialog');
  const lockDialog = document.getElementById('lock-dialog');
  const backupStatusEl = document.getElementById('backup-status');
  const parentStatusEl = document.getElementById('parent-status');
  const packStatusEl = document.getElementById('pack-status');
  const profileStatusEl = document.getElementById('profile-status');
  const lockStatusEl = document.getElementById('lock-status');
  const fileInput = document.getElementById('import-file-input');
  let pendingParentTab = 'overview';
  let currentLockChallenge = null;

  const GAME_LABELS = {
    'block-academy': '方块学园',
    'island-adventure': '精灵岛冒险',
    'spirit-autochess': '精灵自走棋',
    'meteor-quiz': '知识流星雨',
    'word-duel': '单词大战',
    shared: '跨游戏'
  };

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function setStatus(el, message, isError) {
    el.textContent = message || '';
    el.className = 'backup-status' + (isError ? ' is-error' : message ? ' is-ok' : '');
  }

  function renderProfileButton() {
    const btn = document.getElementById('open-profile-btn');
    if (!btn || typeof Profile.listProfiles !== 'function') return;
    const { activeProfile } = Profile.listProfiles(storage);
    btn.textContent = `${activeProfile.avatar} ${activeProfile.name} ▾`;
  }

  function renderProfileDialog() {
    const listEl = document.getElementById('profile-list');
    if (!listEl || typeof Profile.listProfiles !== 'function') return;
    const { activeId, profiles } = Profile.listProfiles(storage);
    listEl.innerHTML = profiles.map(p => {
      const isCurrent = p.id === activeId;
      return `
        <div class="profile-item${isCurrent ? ' is-active' : ''}">
          <span class="profile-item-main">${escapeHtml(p.avatar)} ${escapeHtml(p.name)}${isCurrent ? ' <small style="color:#16766b">· 当前</small>' : ''}</span>
          <div class="profile-item-actions">
            ${isCurrent ? '' : `<button type="button" class="mini-btn" data-switch-profile="${escapeHtml(p.id)}">切换</button>`}
            ${profiles.length > 1 ? `<button type="button" class="mini-btn" data-delete-profile="${escapeHtml(p.id)}">删除</button>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  function renderGradeBar() {
    const bar = document.getElementById('grade-bar');
    if (!bar || !Questions || typeof Questions.listPacks !== 'function') return;
    const gradePacks = Questions.listPacks().filter(p => p.category === 'grade');
    const enabledSet = new Set(Profile.getEnabledPacks(storage));
    const allGradeIds = gradePacks.map(p => p.id);

    bar.innerHTML = `<span class="grade-label">🎓 选择年级：</span>` + gradePacks.map(p => {
      const active = enabledSet.has(p.id);
      return `<button type="button" class="grade-pill${active ? ' is-active' : ''}" data-grade-pack="${escapeHtml(p.id)}" aria-pressed="${active}" title="${escapeHtml(p.name)}（${p.count} 题）">${escapeHtml(p.grade)}</button>`;
    }).join('');

    bar.querySelectorAll('[data-grade-pack]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = Profile.selectGradePack(storage, btn.dataset.gradePack, allGradeIds);
        if (res.ok) {
          if (window.PlayLearnAudio) window.PlayLearnAudio.play('click');
          renderGradeBar();
          refreshHallStrip();
          if (parentDialog.open) renderParentCenter();
        }
      });
    });
  }

  function refreshHallStrip() {
    const summary = Profile.getSummary(storage);
    document.getElementById('strip-daily').textContent =
      `今日目标 ${summary.dailyTotal} / ${summary.dailyGoal} 题${summary.goalReached ? ' 🎉' : ''}`;
    document.getElementById('strip-streak').textContent = `🔥 连续打卡 ${summary.streak} 天`;
    document.getElementById('strip-badges').textContent = `🏅 勋章 ${summary.unlockedBadgeCount}/${summary.totalBadgeCount}`;
    document.getElementById('strip-packs').textContent = `题库包 ${summary.enabledPackCount} 个`;
    document.getElementById('strip-wrong').textContent = `共享错题 ${summary.wrongCount} 道`;
    document.getElementById('strip-custom').textContent = `自定义题 ${summary.customCount} 道`;

    const badge = document.getElementById('hall-wrong-badge');
    if (summary.wrongCount > 0) {
      badge.hidden = false;
      badge.textContent = String(summary.wrongCount);
    } else {
      badge.hidden = true;
    }
  }

  function refreshBackupSummary() {
    const summary = Backup.getBackupSummary(storage);
    document.getElementById('sum-block').textContent = summary.blockSummary;
    document.getElementById('sum-island').textContent = summary.islandSummary;
    const autoEl = document.getElementById('sum-autochess');
    if (autoEl) autoEl.textContent = summary.autochessSummary;
    document.getElementById('sum-custom').textContent = summary.customQuestionCount + ' 题';
  }

  function renderParentCenter() {
    const summary = Profile.getSummary(storage);
    const wrongPool = Profile.getWrongPool(storage);
    const customQuestions = Profile.getStandaloneCustomQuestions
      ? Profile.getStandaloneCustomQuestions(storage)
      : Profile.getCustomQuestions(storage);
    const customPacks = Profile.getCustomPacks ? Profile.getCustomPacks(storage) : [];

    document.getElementById('tab-badge-count').textContent = `${summary.unlockedBadgeCount}/${summary.totalBadgeCount}`;
    document.getElementById('tab-pack-count').textContent = String(summary.enabledPackCount);
    document.getElementById('tab-wrong-count').textContent = String(wrongPool.length);
    document.getElementById('tab-custom-count').textContent = String(customQuestions.length);

    // 打卡与成就勋章墙
    document.getElementById('checkin-streak-text').textContent = `🔥 当前连续打卡 ${summary.streak} 天`;
    document.getElementById('checkin-meta').textContent =
      `历史最长 ${summary.bestStreak} 天 · 累计达标 ${summary.totalCheckInDays} 天`;
    document.getElementById('checkin-week-row').innerHTML = summary.last7Days.map(d => `
      <div class="day-dot${d.done ? ' is-done' : ''}${d.isToday ? ' is-today' : ''}" title="${d.date}">
        <span>周${d.label}</span>
        <span>${d.done ? '✓' : (d.isToday ? '今日' : '·')}</span>
      </div>
    `).join('');

    document.getElementById('badge-wall-list').innerHTML = summary.achievements.map(a => `
      <div class="badge-card${a.unlocked ? ' is-unlocked' : ''}">
        <span class="badge-icon">${a.icon}</span>
        <div class="badge-body">
          <strong>${escapeHtml(a.name)}</strong>
          <small>${escapeHtml(a.desc)}</small>
          <span class="badge-prog">${a.unlocked ? '✓ 已解锁' : `进度 ${a.current} / ${a.target}`}</span>
        </div>
      </div>
    `).join('');

    // 0. 题库包列表
    if (Questions && typeof Questions.listPacks === 'function') {
      const enabledSet = new Set(summary.enabledPacks);
      const packs = Questions.listPacks();
      const renderPackCard = pack => {
        const checked = enabledSet.has(pack.id);
        const subjectText = pack.subjects.map(s => Profile.SUBJECT_LABELS[s] || s).join(' / ');
        return `
          <label class="pack-card${checked ? ' is-enabled' : ''}">
            <div class="pack-card-head">
              <span class="pack-card-title">
                <input type="checkbox" data-pack-id="${escapeHtml(pack.id)}"${checked ? ' checked' : ''}>
                ${escapeHtml(pack.name)}
              </span>
              <span class="pack-count">${pack.count} 题</span>
            </div>
            <p class="pack-desc">${escapeHtml(pack.desc)}</p>
            <span class="pack-meta">${escapeHtml(pack.grade)} · ${escapeHtml(subjectText)}</span>
          </label>
        `;
      };
      document.getElementById('grade-pack-list').innerHTML =
        packs.filter(p => p.category === 'grade').map(renderPackCard).join('');
      document.getElementById('topic-pack-list').innerHTML =
        packs.filter(p => p.category === 'topic').map(renderPackCard).join('');

      const customPackListEl = document.getElementById('custom-pack-list');
      if (customPacks.length === 0) {
        customPackListEl.innerHTML = '<div class="empty-hint" style="grid-column:1/-1">暂无自定义题库包。可在「共享题库」批量导入时填写包名保存，或点右上角导入别人分享的 .json 包。</div>';
      } else {
        customPackListEl.innerHTML = customPacks.map(pack => {
          const checked = enabledSet.has(pack.id);
          const subjectText = pack.subjects.map(s => Profile.SUBJECT_LABELS[s] || s).join(' / ');
          return `
            <div class="pack-card${checked ? ' is-enabled' : ''}">
              <div class="pack-card-head">
                <label class="pack-card-title">
                  <input type="checkbox" data-pack-id="${escapeHtml(pack.id)}"${checked ? ' checked' : ''}>
                  ${escapeHtml(pack.name)}
                </label>
                <span class="pack-count">${pack.count} 题</span>
              </div>
              <p class="pack-desc">${escapeHtml(pack.desc)}</p>
              <span class="pack-meta">自定义包 · ${escapeHtml(subjectText)}</span>
              <div class="pack-card-actions">
                <button type="button" class="mini-btn" data-export-pack="${escapeHtml(pack.id)}">📤 导出分享</button>
                <button type="button" class="mini-btn" data-delete-pack="${escapeHtml(pack.id)}">删除</button>
              </div>
            </div>
          `;
        }).join('');
      }
    }

    // 1. 学情概览
    document.getElementById('overview-daily-text').textContent =
      `今日已答 ${summary.dailyTotal} / ${summary.dailyGoal} 题（答对 ${summary.dailyCorrect} 题）`;
    document.getElementById('overview-daily-sub').textContent = summary.goalReached
      ? '今日学习目标已达成，太棒了！'
      : `再答 ${Math.max(0, summary.dailyGoal - summary.dailyTotal)} 题就能完成今日目标。`;
    const goalSelect = document.getElementById('daily-goal-select');
    if (Array.from(goalSelect.options).some(opt => Number(opt.value) === summary.dailyGoal)) {
      goalSelect.value = String(summary.dailyGoal);
    }

    const statsEl = document.getElementById('subject-stats-list');
    statsEl.innerHTML = summary.subjects.map(s => {
      const rateText = s.rate === null ? '暂未作答' : `${s.rate}% (${s.correct}/${s.total})`;
      const width = s.rate === null ? 0 : s.rate;
      return `
        <div class="subject-card">
          <div class="subject-card-head">
            <span>${escapeHtml(s.label)}</span>
            <span>${escapeHtml(rateText)}</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${width}%"></div></div>
        </div>
      `;
    }).join('');

    const weakEl = document.getElementById('weak-tags-list');
    if (summary.weakTags.length === 0) {
      weakEl.innerHTML = '<span class="sub-note">目前还没有明显薄弱标签，继续保持！</span>';
    } else {
      weakEl.innerHTML = summary.weakTags.map(t =>
        `<span class="tag-pill">${escapeHtml(t.subjectLabel)} · ${escapeHtml(t.tag)}（正确率 ${t.rate}%）</span>`
      ).join('');
    }

    const lockToggle = document.getElementById('parent-lock-toggle');
    if (lockToggle && typeof Profile.isParentLockEnabled === 'function') {
      lockToggle.checked = Profile.isParentLockEnabled(storage);
    }

    // 2. 共享错题本
    const blitzBtn = document.getElementById('blitz-wrong-btn');
    if (blitzBtn) blitzBtn.disabled = wrongPool.length === 0;
    const wrongEl = document.getElementById('wrong-pool-list');
    if (wrongPool.length === 0) {
      wrongEl.innerHTML = '<div class="empty-hint">太棒了！目前没有待复习的错题。</div>';
    } else {
      wrongEl.innerHTML = wrongPool.map(w => {
        const subjectLabel = Profile.SUBJECT_LABELS[w.subject] || w.subject;
        const sourceLabel = GAME_LABELS[w.sourceGame] || '跨游戏';
        const correctOpt = w.options && w.options[w.answer] ? w.options[w.answer] : '';
        return `
          <div class="list-card">
            <div class="list-card-head">
              <span class="list-card-meta">${escapeHtml(subjectLabel)} · ${escapeHtml(w.tag || '巩固')} · 来自${escapeHtml(sourceLabel)} · 错 ${w.wrongCount} 次 · 连对 ${w.rightStreak || 0}/2</span>
              <button type="button" class="mini-btn" data-master-id="${escapeHtml(w.id)}">已掌握</button>
            </div>
            <div class="list-card-prompt">${escapeHtml(w.prompt)}</div>
            <div class="list-card-ans">正确答案：${escapeHtml(correctOpt)}</div>
            <div class="list-card-exp">${escapeHtml(w.explain || '')}</div>
          </div>
        `;
      }).join('');
    }

    // 同步 AI 出题助手的默认年级与配置面板状态
    if (Questions && typeof Questions.inferGradeFromPacks === 'function') {
      const gNum = Questions.inferGradeFromPacks(summary.enabledPacks);
      const gradeNames = ['', '一年级', '二年级', '三年级', '四年级', '五年级', '六年级'];
      const aiGradeEl = document.getElementById('ai-grade');
      if (aiGradeEl && gradeNames[gNum]) aiGradeEl.value = gradeNames[gNum];
    }
    renderAiConfigPanel();

    // 3. 共享题库列表
    const customEl = document.getElementById('custom-q-list');
    if (customQuestions.length === 0) {
      customEl.innerHTML = '<div class="empty-hint">还没有家长自定义题目，可在上方单题添加或批量导入。</div>';
    } else {
      customEl.innerHTML = customQuestions.slice().reverse().map(q => {
        const subjectLabel = Profile.SUBJECT_LABELS[q.subject] || q.subject;
        const correctOpt = q.options && q.options[q.answer] ? q.options[q.answer] : '';
        return `
          <div class="list-card">
            <div class="list-card-head">
              <span class="list-card-meta">${escapeHtml(subjectLabel)} · ${escapeHtml(q.tag || '家长出题')}</span>
              <button type="button" class="mini-btn" data-remove-q="${escapeHtml(q.id)}">删除</button>
            </div>
            <div class="list-card-prompt">${escapeHtml(q.prompt)}</div>
            <div class="list-card-ans">正确答案：${escapeHtml(correctOpt)}</div>
          </div>
        `;
      }).join('');
    }
  }

  function openParentCenterDirect(tabName) {
    renderParentCenter();
    setStatus(parentStatusEl, '', false);
    setStatus(packStatusEl, '', false);
    if (tabName) switchTab(tabName);
    parentDialog.showModal();
  }

  function openParentCenter(tabName) {
    if (typeof Profile.isParentLockEnabled === 'function' && Profile.isParentLockEnabled(storage)) {
      pendingParentTab = tabName || 'overview';
      currentLockChallenge = Profile.createParentChallenge();
      document.getElementById('lock-prompt').textContent = currentLockChallenge.prompt;
      const ansInput = document.getElementById('lock-answer-input');
      ansInput.value = '';
      setStatus(lockStatusEl, '', false);
      lockDialog.showModal();
      ansInput.focus();
      return;
    }
    openParentCenterDirect(tabName);
  }

  function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    document.getElementById('panel-overview').hidden = tabName !== 'overview';
    document.getElementById('panel-badges').hidden = tabName !== 'badges';
    document.getElementById('panel-packs').hidden = tabName !== 'packs';
    document.getElementById('panel-wrong').hidden = tabName !== 'wrong';
    document.getElementById('panel-questions').hidden = tabName !== 'questions';
  }

  function buildPrintSheet() {
    const wrongPool = Profile.getWrongPool(storage);
    const sheet = document.getElementById('print-wrong-sheet');
    if (wrongPool.length === 0) {
      setStatus(parentStatusEl, '当前没有错题可打印。', true);
      return false;
    }
    const today = new Date().toISOString().slice(0, 10);
    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    const questionsHtml = wrongPool.map((w, idx) => {
      const subjectLabel = Profile.SUBJECT_LABELS[w.subject] || w.subject;
      const optsHtml = (w.options || []).map((opt, i) =>
        `<span>${letters[i] || i + 1}. ${escapeHtml(opt)}</span>`
      ).join('');
      return `
        <div class="print-q">
          <p><b>${idx + 1}. [${escapeHtml(subjectLabel)}]</b> ${escapeHtml(w.prompt)}</p>
          <div class="print-opts">${optsHtml}</div>
        </div>
      `;
    }).join('');
    const answersHtml = wrongPool.map((w, idx) => {
      const ans = w.options && w.options[w.answer] ? w.options[w.answer] : '';
      return `${idx + 1}. ${escapeHtml(ans)}`;
    }).join('　｜　');

    sheet.innerHTML = `
      <h1>PlayLearn 玩学园 · 错题巩固练习单</h1>
      <p class="print-meta">打印日期：${today}　·　共 ${wrongPool.length} 题</p>
      ${questionsHtml}
      <div class="print-answers"><b>参考答案：</b>${answersHtml}</div>
    `;
    return true;
  }

  // 事件绑定：顶部入口
  document.getElementById('open-help-btn').addEventListener('click', () => helpDialog.showModal());
  document.getElementById('open-profile-btn').addEventListener('click', () => {
    renderProfileDialog();
    setStatus(profileStatusEl, '', false);
    profileDialog.showModal();
  });
  document.getElementById('close-profile-btn').addEventListener('click', () => profileDialog.close());
  document.getElementById('close-lock-btn').addEventListener('click', () => lockDialog.close());

  document.getElementById('profile-list').addEventListener('click', e => {
    const swBtn = e.target.closest('[data-switch-profile]');
    if (swBtn) {
      const res = Profile.switchProfile(storage, swBtn.dataset.switchProfile);
      if (res.ok) {
        if (window.PlayLearnAudio) window.PlayLearnAudio.play('click');
        renderProfileButton();
        renderProfileDialog();
        renderGradeBar();
        refreshHallStrip();
        setStatus(profileStatusEl, '已切换小玩家档案！年级题库与打卡进度已同步更新。', false);
      }
      return;
    }
    const delBtn = e.target.closest('[data-delete-profile]');
    if (delBtn) {
      const res = Profile.deleteProfile(storage, delBtn.dataset.deleteProfile);
      if (!res.ok) {
        setStatus(profileStatusEl, res.error, true);
        return;
      }
      renderProfileButton();
      renderProfileDialog();
      renderGradeBar();
      refreshHallStrip();
      setStatus(profileStatusEl, '已删除该小玩家档案。', false);
    }
  });

  document.getElementById('add-profile-form').addEventListener('submit', e => {
    e.preventDefault();
    const res = Profile.createProfile(storage, {
      name: document.getElementById('new-profile-name').value,
      avatar: document.getElementById('new-profile-avatar').value,
      gradePackId: document.getElementById('new-profile-grade').value
    });
    if (!res.ok) {
      setStatus(profileStatusEl, res.error, true);
      return;
    }
    e.target.reset();
    if (window.PlayLearnAudio) window.PlayLearnAudio.play('victory');
    renderProfileButton();
    renderProfileDialog();
    renderGradeBar();
    refreshHallStrip();
    setStatus(profileStatusEl, `已创建并切换到「${res.profile.avatar} ${res.profile.name}」！`, false);
  });

  document.getElementById('parent-lock-toggle').addEventListener('change', e => {
    const enabled = Profile.setParentLockEnabled(storage, e.target.checked);
    setStatus(parentStatusEl, enabled ? '已开启家长锁：下次进入家长中心需验证算术题。' : '已关闭家长锁。', false);
  });

  document.getElementById('lock-form').addEventListener('submit', e => {
    e.preventDefault();
    const val = document.getElementById('lock-answer-input').value.trim();
    if (!currentLockChallenge || val !== currentLockChallenge.answer) {
      setStatus(lockStatusEl, '答案不对，请再算一遍哦。', true);
      return;
    }
    lockDialog.close();
    openParentCenterDirect(pendingParentTab);
  });

  document.getElementById('open-parent-btn').addEventListener('click', () => openParentCenter('overview'));
  document.getElementById('study-strip').addEventListener('click', () => openParentCenter('overview'));
  document.getElementById('close-parent-btn').addEventListener('click', () => parentDialog.close());

  document.getElementById('open-backup-btn').addEventListener('click', () => {
    refreshBackupSummary();
    setStatus(backupStatusEl, '', false);
    fileInput.value = '';
    backupDialog.showModal();
  });
  document.getElementById('close-backup-btn').addEventListener('click', () => backupDialog.close());

  // 家长中心 Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // 题库包勾选切换
  document.getElementById('panel-packs').addEventListener('change', e => {
    const input = e.target.closest('input[data-pack-id]');
    if (!input) return;
    const selected = Array.from(
      document.querySelectorAll('#panel-packs input[data-pack-id]:checked')
    ).map(el => el.dataset.packId);
    const res = Profile.setEnabledPacks(storage, selected);
    if (!res.ok) {
      input.checked = true;
      setStatus(packStatusEl, res.error, true);
      return;
    }
    renderGradeBar();
    renderParentCenter();
    refreshHallStrip();
    setStatus(packStatusEl, `已启用 ${res.enabledPacks.length} 个题库包，四款游戏将立即生效。`, false);
  });

  // 修改每日目标
  document.getElementById('daily-goal-select').addEventListener('change', e => {
    Profile.setDailyGoal(storage, Number(e.target.value));
    renderParentCenter();
    refreshHallStrip();
  });

  // 错题本标记已掌握 / 题库删除
  document.getElementById('wrong-pool-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-master-id]');
    if (!btn) return;
    Profile.markWrongMastered(storage, btn.dataset.masterId);
    renderParentCenter();
    refreshHallStrip();
  });

  document.getElementById('custom-q-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-remove-q]');
    if (!btn) return;
    Profile.removeCustomQuestion(storage, btn.dataset.removeQ);
    renderParentCenter();
    refreshHallStrip();
    setStatus(parentStatusEl, '已删除该题目。', false);
  });

  // 自定义题库包：导出分享 & 删除
  document.getElementById('custom-pack-list').addEventListener('click', e => {
    const expBtn = e.target.closest('[data-export-pack]');
    if (expBtn) {
      const payload = Profile.exportCustomPack(storage, expBtn.dataset.exportPack);
      if (!payload) return;
      const safeName = payload.pack.name.replace(/[^\w\u4e00-\u9fa5-]+/g, '-');
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `playlearn-pack-${safeName}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setStatus(packStatusEl, `已导出分享包：${link.download}`, false);
      return;
    }
    const delBtn = e.target.closest('[data-delete-pack]');
    if (delBtn) {
      Profile.deleteCustomPack(storage, delBtn.dataset.deletePack);
      renderParentCenter();
      refreshHallStrip();
      setStatus(packStatusEl, '已删除该自定义题库包。', false);
    }
  });

  // 导入分享题库包 (.json)
  document.getElementById('import-pack-input').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = Profile.importCustomPack(storage, String(reader.result || ''));
      e.target.value = '';
      if (!res.ok) {
        setStatus(packStatusEl, '导入失败：' + res.error, true);
        return;
      }
      renderParentCenter();
      refreshHallStrip();
      setStatus(packStatusEl, `已导入并启用自定义题库包「${res.pack.name}」（共 ${res.count} 题）！`, false);
    };
    reader.readAsText(file, 'utf-8');
  });

  // 一键错题突击
  document.getElementById('blitz-wrong-btn').addEventListener('click', () => {
    if (Profile.getWrongPool(storage).length === 0) return;
    window.location.href = 'games/meteor-quiz/?mode=wrong';
  });

  // 打印错题本
  document.getElementById('print-wrong-btn').addEventListener('click', () => {
    if (buildPrintSheet()) {
      window.print();
    }
  });

  // 单题添加
  document.getElementById('add-question-form').addEventListener('submit', e => {
    e.preventDefault();
    const options = [
      document.getElementById('q-correct').value,
      document.getElementById('q-wrong1').value,
      document.getElementById('q-wrong2').value,
      document.getElementById('q-wrong3').value
    ].map(s => s.trim()).filter(Boolean);

    const res = Profile.addCustomQuestion(storage, {
      subject: document.getElementById('q-subject').value,
      tag: document.getElementById('q-tag').value || '家长出题',
      prompt: document.getElementById('q-prompt').value,
      options,
      answer: 0,
      explain: document.getElementById('q-explain').value
    });

    if (!res.ok) {
      setStatus(parentStatusEl, res.error, true);
      return;
    }
    e.target.reset();
    renderParentCenter();
    refreshHallStrip();
    setStatus(parentStatusEl, '已添加到共享题库，两款游戏均可直接抽到！', false);
  });

  // AI 自动出题引擎：配置面板渲染与事件
  const aiConfigStatusEl = document.getElementById('ai-config-status');
  function renderAiConfigPanel() {
    if (!AIEngine) return;
    const cfg = AIEngine.loadConfig(storage);
    const providerEl = document.getElementById('ai-provider');
    const urlEl = document.getElementById('ai-base-url');
    const modelEl = document.getElementById('ai-model');
    const keyEl = document.getElementById('ai-api-key');
    const autoEl = document.getElementById('ai-auto-refill');
    const badgeEl = document.getElementById('ai-cache-badge');
    if (providerEl) providerEl.value = cfg.provider;
    if (urlEl) urlEl.value = cfg.baseUrl;
    if (modelEl) modelEl.value = cfg.model;
    if (keyEl) keyEl.value = cfg.apiKey;
    if (autoEl) autoEl.checked = cfg.autoRefill;
    if (badgeEl) {
      const cached = AIEngine.getCachedQuestions(storage).length;
      const ready = AIEngine.isConfigured(storage, cfg);
      badgeEl.textContent = ready
        ? `已连接 ${cfg.model} · 缓存 ${cached} 题`
        : `未配置 API · 缓存 ${cached} 题`;
    }
  }

  function readAiFormConfig() {
    return {
      provider: document.getElementById('ai-provider').value,
      baseUrl: document.getElementById('ai-base-url').value.trim(),
      model: document.getElementById('ai-model').value.trim(),
      apiKey: document.getElementById('ai-api-key').value.trim(),
      autoRefill: document.getElementById('ai-auto-refill').checked
    };
  }

  document.getElementById('ai-provider').addEventListener('change', e => {
    if (!AIEngine) return;
    const preset = AIEngine.getProviderPreset(e.target.value);
    if (preset && preset.id !== 'custom') {
      document.getElementById('ai-base-url').value = preset.baseUrl;
      document.getElementById('ai-model').value = preset.model;
      setStatus(aiConfigStatusEl, `已切换预设：${preset.name}（${preset.note}）`, false);
    }
  });

  document.getElementById('ai-save-cfg-btn').addEventListener('click', () => {
    if (!AIEngine) return;
    const saved = AIEngine.saveConfig(storage, readAiFormConfig());
    renderAiConfigPanel();
    const ready = AIEngine.isConfigured(storage, saved);
    setStatus(
      aiConfigStatusEl,
      ready ? '✅ AI 出题配置已保存到本机浏览器！现在可一键生成或在游戏内自动补题。' : '已保存，但请补全接口地址、模型名或 API Key。',
      !ready
    );
  });

  document.getElementById('ai-test-btn').addEventListener('click', async e => {
    if (!AIEngine) return;
    const btn = e.currentTarget;
    const cfg = AIEngine.saveConfig(storage, readAiFormConfig());
    btn.disabled = true;
    btn.textContent = '🔌 测试中…';
    setStatus(aiConfigStatusEl, '正在连接大模型接口…', false);
    const res = await AIEngine.testConnection({ config: cfg });
    btn.disabled = false;
    btn.textContent = '🔌 测试连接';
    renderAiConfigPanel();
    if (res.ok) {
      setStatus(aiConfigStatusEl, `✅ 连接成功！（${res.model}，耗时 ${res.latencyMs}ms）`, false);
    } else {
      setStatus(aiConfigStatusEl, `❌ 连接失败：${res.error}`, true);
    }
  });

  document.getElementById('ai-clear-cache-btn').addEventListener('click', () => {
    if (!AIEngine) return;
    AIEngine.clearCachedQuestions(storage);
    renderAiConfigPanel();
    setStatus(aiConfigStatusEl, '已清空本地 AI 实时缓存题目。', false);
  });

  async function runDirectAiGeneration({ variantMode }) {
    if (!AIEngine) return;
    const cfg = AIEngine.saveConfig(storage, readAiFormConfig());
    if (!AIEngine.isConfigured(storage, cfg)) {
      const details = document.getElementById('ai-config-details');
      if (details) details.open = true;
      setStatus(parentStatusEl, '请先在上方「⚙️ 配置大模型接口」填入 API Key（或选择本地 Ollama）后再一键生成。', true);
      return;
    }

    const grade = document.getElementById('ai-grade').value;
    const subject = document.getElementById('ai-subject').value;
    const count = Number(document.getElementById('ai-count').value) || 10;
    const topicInput = document.getElementById('ai-topic').value.trim();
    const wrongPool = Profile.getWrongPool(storage);
    const summary = Profile.getSummary(storage);

    if (variantMode && wrongPool.length === 0 && summary.weakTags.length === 0) {
      setStatus(parentStatusEl, '当前还没有错题记录，先玩一局游戏积累错题，或直接点击「⚡ 立即 AI 生成题库包」吧！', true);
      return;
    }

    const genBtn = document.getElementById('ai-generate-btn');
    const varBtn = document.getElementById('ai-wrong-variant-btn');
    genBtn.disabled = true;
    varBtn.disabled = true;
    setStatus(parentStatusEl, `🤖 正在调用 ${cfg.model} 生成 ${count} 道新题，请稍候（约 5–15 秒）…`, false);

    const res = await AIEngine.generateQuestions({
      config: cfg,
      grade,
      subject: variantMode ? 'all' : subject,
      count,
      topic: variantMode ? '错题举一反三专项巩固' : (topicInput || '单元综合复习'),
      weakTags: summary.weakTags.map(t => `${t.subjectLabel}-${t.tag}`),
      wrongSamples: variantMode ? wrongPool.slice(0, 5).map(w => w.prompt) : [],
      existingPrompts: AIEngine.getCachedQuestions(storage).slice(-12).map(q => q.prompt)
    });

    genBtn.disabled = false;
    varBtn.disabled = false;

    if (!res.ok) {
      setStatus(parentStatusEl, `AI 生成失败：${res.error}`, true);
      return;
    }

    // 同步存入 AI 实时缓存 + 命名自定义题库包（立即启用）
    AIEngine.appendCachedQuestions(storage, res.questions);
    const packTitle = (variantMode ? `AI错题变式·${grade}` : `AI·${grade}·${topicInput || '综合'}`).slice(0, 24);
    const created = Profile.createCustomPack(storage, {
      name: packTitle,
      text: JSON.stringify(res.questions)
    });
    if (window.PlayLearnAudio) window.PlayLearnAudio.play('win');
    renderParentCenter();
    refreshHallStrip();
    setStatus(
      parentStatusEl,
      created.ok
        ? `🎉 AI 成功生成 ${res.questions.length} 道新题！已保存为题库包「${created.pack.name}」并立即启用，四款游戏马上可抽到。`
        : `🎉 AI 成功生成 ${res.questions.length} 道新题并加入实时缓存！`,
      false
    );
  }

  document.getElementById('ai-generate-btn').addEventListener('click', () => runDirectAiGeneration({ variantMode: false }));
  document.getElementById('ai-wrong-variant-btn').addEventListener('click', () => runDirectAiGeneration({ variantMode: true }));

  // AI 出题助手：一键生成并复制标准化出题指令，同时预填推荐题库包名
  document.getElementById('ai-copy-btn').addEventListener('click', async () => {
    const grade = document.getElementById('ai-grade').value;
    const subject = document.getElementById('ai-subject').value;
    const count = Number(document.getElementById('ai-count').value) || 10;
    const topic = document.getElementById('ai-topic').value.trim() || '单元综合复习';

    const prompt = Profile.buildAiPrompt({ grade, subject, topic, count });
    const preview = document.getElementById('ai-prompt-preview');
    preview.value = prompt;
    preview.hidden = false;

    const packNameEl = document.getElementById('batch-pack-name');
    if (packNameEl && !packNameEl.value.trim()) {
      packNameEl.value = `${grade}·${topic}`.slice(0, 24);
    }

    let copied = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(prompt);
        copied = true;
      } catch (_) {}
    }
    if (window.PlayLearnAudio) window.PlayLearnAudio.play('click');
    setStatus(
      parentStatusEl,
      copied
        ? '已复制 AI 出题指令！发给任意 AI 后，把回复粘贴到下方导入框即可一键建包。'
        : '已生成 AI 出题指令（请全选下方预览框复制），发给 AI 后将回复粘贴到导入框即可。',
      false
    );
  });

  // 批量导入题目（若填了包名则存为独立命名题库包）
  document.getElementById('batch-import-btn').addEventListener('click', () => {
    const input = document.getElementById('batch-input');
    const packNameEl = document.getElementById('batch-pack-name');
    const packName = packNameEl ? packNameEl.value.trim() : '';

    if (packName) {
      const res = Profile.createCustomPack(storage, { name: packName, text: input.value });
      if (!res.ok) {
        setStatus(parentStatusEl, '创建题库包失败：' + res.error, true);
        return;
      }
      input.value = '';
      packNameEl.value = '';
      renderParentCenter();
      refreshHallStrip();
      setStatus(parentStatusEl, `已创建并启用题库包「${res.pack.name}」（共 ${res.count} 题），可在「题库包」面板随时开关或导出分享！`, false);
      return;
    }

    const res = Profile.importBatchQuestions(storage, input.value);
    if (!res.ok) {
      setStatus(parentStatusEl, '导入失败：' + (res.errors[0] || '格式不正确'), true);
      return;
    }
    input.value = '';
    renderParentCenter();
    refreshHallStrip();
    const msg = `批量导入成功：新增 ${res.added} 题` +
      (res.skipped ? `，跳过重复 ${res.skipped} 题` : '') +
      (res.errors.length ? `，忽略异常行 ${res.errors.length} 条` : '') +
      `，当前共 ${res.total} 题。`;
    setStatus(parentStatusEl, msg, false);
  });

  // JSON 备份导出/导入
  document.getElementById('export-backup-btn').addEventListener('click', () => {
    try {
      const payload = Backup.exportBackup(storage);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = Backup.formatBackupFilename();
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setStatus(backupStatusEl, '已导出备份文件：' + link.download, false);
    } catch (err) {
      setStatus(backupStatusEl, '导出失败：' + (err && err.message ? err.message : '未知错误'), true);
    }
  });

  document.getElementById('import-backup-btn').addEventListener('click', () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) {
      setStatus(backupStatusEl, '请先选择一个 PlayLearn 导出的 .json 文件。', true);
      return;
    }
    const modeInput = document.querySelector('input[name="import-mode"]:checked');
    const mode = modeInput ? modeInput.value : 'replace';
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const res = Backup.importBackup(storage, String(reader.result || ''), { mode });
        refreshBackupSummary();
        refreshHallStrip();
        if (mode === 'questions-only') {
          setStatus(backupStatusEl, `导入完成：新增 ${res.addedQuestions} 道自定义题，当前共 ${res.totalQuestions} 题。`, false);
        } else {
          const parts = [];
          if (res.restoredBlock) parts.push('方块学园');
          if (res.restoredIsland) parts.push('精灵岛冒险');
          if (res.restoredAutochess) parts.push('精灵自走棋');
          parts.push(res.totalQuestions + ' 道自定义题');
          setStatus(backupStatusEl, '恢复成功：已导入 ' + parts.join('、') + '。', false);
        }
      } catch (err) {
        setStatus(backupStatusEl, '导入失败：' + (err && err.message ? err.message : '文件格式有误'), true);
      }
    };
    reader.onerror = () => setStatus(backupStatusEl, '读取文件失败，请重试。', true);
    reader.readAsText(file, 'utf-8');
  });

  // 音效开关绑定
  if (window.PlayLearnAudio) {
    window.PlayLearnAudio.bindToggleButton(document.getElementById('btn-audio'));
  }

  // PWA Service Worker 注册与一键安装按钮
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  let deferredInstallPrompt = null;
  const installBtn = document.getElementById('install-pwa-btn');
  const iosInstallDialog = document.getElementById('ios-install-dialog');
  const closeIosInstallBtn = document.getElementById('close-ios-install-btn');
  const iosInstallOkBtn = document.getElementById('ios-install-ok-btn');

  function isStandaloneMode() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
      || window.navigator.standalone === true;
  }

  function isIosOrIpadDevice() {
    const ua = navigator.userAgent || '';
    const isIpadDesktopUa = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    return /iPhone|iPad|iPod/i.test(ua) || isIpadDesktopUa;
  }

  if (installBtn && isIosOrIpadDevice() && !isStandaloneMode()) {
    installBtn.textContent = '📲 添加到主屏幕';
    installBtn.hidden = false;
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (installBtn) {
      installBtn.textContent = '📲 安装应用';
      installBtn.hidden = false;
    }
  });
  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        try {
          await deferredInstallPrompt.userChoice;
        } catch (_) {}
        deferredInstallPrompt = null;
        installBtn.hidden = true;
        return;
      }
      if (iosInstallDialog) {
        if (window.PlayLearnAudio) window.PlayLearnAudio.play('click');
        iosInstallDialog.showModal();
      }
    });
  }
  if (closeIosInstallBtn && iosInstallDialog) {
    closeIosInstallBtn.addEventListener('click', () => iosInstallDialog.close());
  }
  if (iosInstallOkBtn && iosInstallDialog) {
    iosInstallOkBtn.addEventListener('click', () => iosInstallDialog.close());
  }
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    if (installBtn) installBtn.hidden = true;
  });

  // 初始化大厅玩家按钮、年级条与状态条
  renderProfileButton();
  renderGradeBar();
  refreshHallStrip();
})();
