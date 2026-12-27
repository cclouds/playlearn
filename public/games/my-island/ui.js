/* PlayLearn V3.2 · 我的学习小岛交互界面 */
(function () {
  const EngineCtor = window.MyIslandEngine;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const storage = window.localStorage;

  const engine = new EngineCtor({ storage });
  const $ = id => document.getElementById(id);
  let activeTab = 'buildings';

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg, isErr) {
    const el = $('island-toast');
    if (!el) return;
    el.hidden = !msg;
    el.textContent = msg || '';
    el.className = 'status-toast' + (isErr ? ' is-err' : '');
  }

  function renderProfileChip() {
    const chip = $('profile-chip');
    if (chip && Profile) {
      const { activeProfile } = Profile.listProfiles(storage);
      chip.textContent = `${activeProfile.avatar} ${activeProfile.name}`;
    }
  }

  function render() {
    const st = engine.getState();
    $('coin-balance').textContent = `🪙 ${st.coins} 金币`;
    $('hud-prosperity').textContent = `✨ 小岛繁荣度 ${st.prosperity}`;
    $('hud-counts').textContent = `🏡 建筑 ${st.unlockedBuildingCount}/${st.buildings.length} · 🐾 宠物 ${st.ownedPetCount}/${st.pets.length}`;

    // 渲染小岛视觉画布
    const stageItems = $('island-canvas-items');
    let canvasHtml = '';
    for (const b of st.buildings) {
      if (!b.unlocked) continue;
      canvasHtml += `
        <div class="map-item" style="left:${b.slot.x}%;top:${b.slot.y}%" title="${escapeHtml(b.name)} Lv.${b.level}">
          <span class="emoji">${b.icon}</span>
          <span class="tag">${escapeHtml(b.name)} Lv.${b.level}</span>
        </div>
      `;
    }
    for (const d of st.decorations) {
      if (!d.owned) continue;
      canvasHtml += `
        <div class="map-item" style="left:${d.slot.x}%;top:${d.slot.y}%" title="${escapeHtml(d.name)}">
          <span class="emoji" style="font-size:28px">${d.icon}</span>
        </div>
      `;
    }
    const ownedPets = st.pets.filter(p => p.owned);
    ownedPets.forEach((p, idx) => {
      const leftPct = 22 + idx * 14;
      canvasHtml += `
        <div class="map-pet" style="left:${leftPct}%;animation-delay:${idx * 0.35}s" title="${escapeHtml(p.name)} Lv.${p.level}">
          ${p.displayIcon}
        </div>
      `;
    });
    stageItems.innerHTML = canvasHtml;

    // 切换面板
    document.querySelectorAll('[data-tab]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.tab === activeTab);
    });
    $('panel-buildings').hidden = activeTab !== 'buildings';
    $('panel-pets').hidden = activeTab !== 'pets';
    $('panel-decorations').hidden = activeTab !== 'decorations';

    // 建筑列表
    $('panel-buildings').innerHTML = st.buildings.map(b => `
      <div class="card${b.unlocked ? ' is-owned' : ''}">
        <div class="card-head">
          <div>
            <span class="card-icon">${b.icon}</span>
            <strong>${escapeHtml(b.name)}</strong>
          </div>
          <span class="hud-chip">${b.unlocked ? `Lv.${b.level}/${b.maxLevel}` : '未解锁'}</span>
        </div>
        <p class="card-desc">${escapeHtml(b.desc)}</p>
        <button type="button" class="mini-btn" data-upgrade-building="${b.id}" ${b.isMax ? 'disabled' : ''}>
          ${b.isMax ? '✅ 已满级' : (b.unlocked ? `⬆️ 升级（🪙 ${b.nextCost}）` : `🔓 解锁建造（🪙 ${b.nextCost}）`)}
        </button>
      </div>
    `).join('');

    // 宠物列表
    $('panel-pets').innerHTML = st.pets.map(p => `
      <div class="card${p.owned ? ' is-owned' : ''}">
        <div class="card-head">
          <div>
            <span class="card-icon">${p.displayIcon}</span>
            <strong>${escapeHtml(p.name)}</strong>
          </div>
          <span class="hud-chip">${p.owned ? `Lv.${p.level} · ${p.stageLabel}` : `🪙 ${p.cost}`}</span>
        </div>
        <p class="card-desc">${escapeHtml(p.trait)}${p.owned ? ` · 心情 ${p.mood}/100 · 经验 ${p.exp}/${p.level * 40}` : ''}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${p.owned
            ? `<button type="button" class="mini-btn" data-feed-pet="${p.id}">${p.foodIcon} 喂食（🪙 10）</button>
               <button type="button" class="mini-btn is-alt" data-care-pet="${p.id}">💕 每日抚摸</button>`
            : `<button type="button" class="mini-btn" data-adopt-pet="${p.id}">🐾 领养伙伴（🪙 ${p.cost}）</button>`}
        </div>
      </div>
    `).join('');

    // 装扮列表
    $('panel-decorations').innerHTML = st.decorations.map(d => `
      <div class="card${d.owned ? ' is-owned' : ''}">
        <div class="card-head">
          <div><span class="card-icon">${d.icon}</span> <strong>${escapeHtml(d.name)}</strong></div>
          <span class="hud-chip">${d.owned ? '已布置' : `🪙 ${d.cost}`}</span>
        </div>
        <button type="button" class="mini-btn" data-buy-deco="${d.id}" ${d.owned ? 'disabled' : ''}>
          ${d.owned ? '✅ 已装扮在小岛' : `✨ 购买装扮（🪙 ${d.cost}）`}
        </button>
      </div>
    `).join('');
  }

  // 答题赚金币弹窗
  const quizDialog = $('quiz-dialog');
  function openQuiz(subject) {
    const active = engine.startQuiz(subject);
    const q = active.question;
    const subjLabel = Profile.SUBJECT_LABELS[q.subject] || q.subject;
    $('quiz-meta').textContent = `${subjLabel} · ${q.tag || '综合'}${q.isWrongReview ? ' · ⏰ 错题复习' : ''}`;
    $('quiz-prompt').textContent = q.prompt;
    $('quiz-feedback').textContent = '';
    $('quiz-next-btn').hidden = true;
    const optsEl = $('quiz-options');
    optsEl.innerHTML = q.options.map((opt, idx) =>
      `<button type="button" class="quiz-opt-btn" data-opt-idx="${idx}">${['A', 'B', 'C', 'D'][idx] || idx + 1}. ${escapeHtml(opt)}</button>`
    ).join('');
    if (!quizDialog.open) quizDialog.showModal();
  }

  $('quiz-options').addEventListener('click', e => {
    const btn = e.target.closest('[data-opt-idx]');
    if (!btn) return;
    const idx = Number(btn.dataset.optIdx);
    const res = engine.submitQuizAnswer(idx);
    if (!res.ok) return;
    $('quiz-options').querySelectorAll('button').forEach(b => { b.disabled = true; });
    if (Audio) Audio.play(res.correct ? 'correct' : 'wrong');
    $('quiz-feedback').textContent = res.correct
      ? `🎉 答对啦！获得 +${res.earnedCoins} 金币 🪙 · ${res.explain || ''}`
      : `💡 正确答案是「${res.answerText}」，鼓励奖励 +${res.earnedCoins} 金币 · ${res.explain || ''}`;
    $('quiz-next-btn').hidden = false;
    render();
  });

  $('btn-earn-coins').addEventListener('click', () => openQuiz($('quiz-subject-select').value));
  $('quiz-next-btn').addEventListener('click', () => openQuiz($('quiz-subject-select').value));
  $('quiz-close-btn').addEventListener('click', () => quizDialog.close());

  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      render();
    });
  });

  $('panel-buildings').addEventListener('click', e => {
    const btn = e.target.closest('[data-upgrade-building]');
    if (!btn) return;
    const res = engine.upgradeBuilding(btn.dataset.upgradeBuilding);
    if (!res.ok) {
      showToast(res.reason, true);
      return;
    }
    if (Audio) Audio.play('victory');
    showToast(`🎉 成功${res.action === 'unlock' ? '解锁建造' : '升级'}「${res.building.icon} ${res.building.name}」至 Lv.${res.level}！`, false);
    render();
  });

  $('panel-pets').addEventListener('click', e => {
    const adoptBtn = e.target.closest('[data-adopt-pet]');
    if (adoptBtn) {
      const res = engine.adoptPet(adoptBtn.dataset.adoptPet);
      if (!res.ok) return showToast(res.reason, true);
      if (Audio) Audio.play('victory');
      showToast(`🐾 欢迎新伙伴「${res.pet.icon} ${res.pet.name}」来到你的学习小岛！`, false);
      return render();
    }
    const feedBtn = e.target.closest('[data-feed-pet]');
    if (feedBtn) {
      const res = engine.feedPet(feedBtn.dataset.feedPet);
      if (!res.ok) return showToast(res.reason, true);
      if (Audio) Audio.play(res.leveledUp ? 'victory' : 'correct');
      showToast(res.evolved
        ? `🌟 太棒了！「${res.pet.name}」升到 Lv.3 并进化成超级形态！`
        : (res.leveledUp ? `⬆️ 「${res.pet.name}」升级到 Lv.${res.pet.level}！` : `😋 喂食成功，「${res.pet.name}」开心值满满！`), false);
      return render();
    }
    const careBtn = e.target.closest('[data-care-pet]');
    if (careBtn) {
      const res = engine.petDailyCare(careBtn.dataset.carePet);
      if (!res.ok) return showToast(res.reason, true);
      if (Audio) Audio.play('click');
      showToast(`💕 抚摸「${res.pet.name}」成功，心情 +10，经验 +10！`, false);
      return render();
    }
  });

  $('panel-decorations').addEventListener('click', e => {
    const btn = e.target.closest('[data-buy-deco]');
    if (!btn) return;
    const res = engine.buyDecoration(btn.dataset.buyDeco);
    if (!res.ok) return showToast(res.reason, true);
    if (Audio) Audio.play('victory');
    showToast(`✨ 已将「${res.decoration.icon} ${res.decoration.name}」布置在你的学习小岛！`, false);
    render();
  });

  if (Audio) Audio.bindToggleButton($('btn-audio'));
  renderProfileChip();
  render();
})();
