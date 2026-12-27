/* PlayLearn V5.4 · 中国地理探险交互 UI（教学示意图拼图 / 城市定位 / 山川河流 / 历史名胜） */
(function () {
  const Engine = window.ChinaGeoEngine;
  const Data = window.ChinaGeoData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const storage = window.localStorage;

  if (!Engine || !Data) return;
  if (UI && UI.trackCurrentGame) UI.trackCurrentGame('china-geo', '中国地理探险', 'games/china-geo/');

  const game = new Engine(storage);
  let activeTab = 'puzzle';
  let activeRegion = '全部';
  let selectedProvinceId = Data.PROVINCES[0].id;
  let activeCityIdx = 0;
  let highlightedProvinces = new Set();

  const feedbackEl = document.getElementById('geo-feedback');
  document.getElementById('schematic-notice').textContent = Data.SCHEMATIC_NOTICE;
  document.getElementById('source-list').innerHTML = Data.DATA_SOURCES.map(s => `<li>${s}</li>`).join('');

  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function setFeedback(text, kind) {
    feedbackEl.textContent = text;
    feedbackEl.className = 'geo-feedback' + (kind === 'ok' ? ' is-ok' : kind === 'err' ? ' is-err' : '');
  }

  function refreshHud() {
    const profile = Profile.loadProfile(storage);
    document.getElementById('hud-coins').textContent = `🪙 ${(profile.islandHome && profile.islandHome.coins) || 0}`;
    const sum = game.getProgressSummary();
    document.getElementById('hud-progress').textContent =
      `省区 ${sum.provincesCount}/${sum.provincesTotal} · 城市 ${sum.citiesCount}/${sum.citiesTotal} · 山河 ${sum.natureCount}/${sum.natureTotal} · 名胜 ${sum.landmarksCount}/${sum.landmarksTotal}`;
  }

  function renderRegionFilter() {
    const regions = ['全部', '华北', '东北', '华东', '华中', '华南', '西南', '西北'];
    document.getElementById('region-filter').innerHTML = regions.map(r =>
      `<button type="button" class="reg-chip${activeRegion === r ? ' is-active' : ''}" data-region="${r}">${r}</button>`
    ).join('');
  }

  function renderSchematicMap() {
    const mapEl = document.getElementById('schematic-map');
    const mastered = new Set(game.saveData.masteredProvinces);
    mapEl.innerHTML = Data.PROVINCES.map(p => {
      const placed = mastered.has(p.id);
      const isHighlighted = highlightedProvinces.has(p.id) || (activeRegion !== '全部' && p.region === activeRegion);
      const showLabel = activeTab === 'puzzle'
        ? (placed ? `${p.abbr}<br><small>${p.capital}</small>` : `${p.region}<br>${p.abbr}?`)
        : `${p.abbr}<br><small>${p.name.slice(0, 2)}</small>`;
      return `<button type="button" class="map-tile${activeTab === 'puzzle' && !placed ? ' is-unplaced' : ''}${isHighlighted ? ' is-highlight' : ''}"
        style="grid-column:${p.gx + 1};grid-row:${p.gy + 1};background:${p.color}"
        data-map-prov="${p.id}" title="${escapeHtml(p.name)} · 简称 ${escapeHtml(p.abbr)} · 省会 ${escapeHtml(p.capital)}">
        <span>${showLabel}</span>
      </button>`;
    }).join('');
  }

  function renderSidePanel() {
    const panel = document.getElementById('mode-panel');
    if (activeTab === 'puzzle') {
      const mastered = new Set(game.saveData.masteredProvinces);
      const list = activeRegion === '全部'
        ? Data.PROVINCES
        : Data.PROVINCES.filter(p => p.region === activeRegion);
      if (!list.some(p => p.id === selectedProvinceId) && list.length > 0) {
        selectedProvinceId = list.find(p => !mastered.has(p.id))?.id || list[0].id;
      }
      const cur = Data.PROVINCES.find(p => p.id === selectedProvinceId) || Data.PROVINCES[0];
      panel.innerHTML = `
        <h3 style="margin:0 0 6px">🧩 省份拼图（点击下方拼块，再到左侧示意图中点对位置）</h3>
        <div class="pl-card-soft" style="margin-bottom:8px">
          <strong>当前拼块：${escapeHtml(cur.name)}（简称：${escapeHtml(cur.abbr)}）</strong>
          <div style="font-size:12px;color:var(--pl-muted);margin-top:3px">大区：${escapeHtml(cur.region)} · 行政中心：${escapeHtml(cur.capital)}<br>${escapeHtml(cur.fact)}</div>
        </div>
        <div class="piece-grid">
          ${list.map(p => {
            const done = mastered.has(p.id);
            const sel = p.id === selectedProvinceId;
            return `<button type="button" class="piece-btn${sel ? ' is-selected' : ''}${done ? ' is-done' : ''}" data-pick-prov="${p.id}">
              ${done ? '✅ ' : '🧩 '}${escapeHtml(p.name)} <small>(${escapeHtml(p.abbr)})</small>
            </button>`;
          }).join('')}
        </div>
      `;
      return;
    }

    if (activeTab === 'city') {
      const city = Data.CITY_CHALLENGES[activeCityIdx % Data.CITY_CHALLENGES.length];
      const doneSet = new Set(game.saveData.masteredCities);
      panel.innerHTML = `
        <h3 style="margin:0 0 8px">📍 城市定位挑战</h3>
        <div class="pl-card-soft" style="margin-bottom:10px">
          <div style="font-size:18px;font-weight:900">目标城市：📍 ${escapeHtml(city.city)} ${doneSet.has(city.id) ? '✅' : ''}</div>
          <p style="margin:6px 0 0;font-size:13px;color:var(--pl-muted)">线索：${escapeHtml(city.clue)}</p>
          <p style="margin:6px 0 0;font-size:12px;font-weight:800;color:#6651ce">👉 请在左侧教学示意图中点击它所在的省级行政区！</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <button type="button" class="pl-btn pl-btn-sm pl-btn-primary" id="next-city-btn">切换下一座城市 →</button>
        </div>
        <div class="piece-grid">
          ${Data.CITY_CHALLENGES.map((c, idx) => `
            <button type="button" class="piece-btn${idx === activeCityIdx ? ' is-selected' : ''}${doneSet.has(c.id) ? ' is-done' : ''}" data-pick-city="${idx}">
              ${doneSet.has(c.id) ? '✅ ' : '📍 '}${escapeHtml(c.city)}
            </button>
          `).join('')}
        </div>
      `;
      return;
    }

    if (activeTab === 'nature') {
      const doneSet = new Set(game.saveData.masteredNature);
      panel.innerHTML = `
        <h3 style="margin:0 0 8px">🏔️ 中国山川河流探索与问答</h3>
        <div class="geo-card-list">
          ${Data.NATURE_FEATURES.map(f => `
            <div class="geo-item-card${doneSet.has(f.id) ? ' is-done' : ''}" data-hover-regions="${f.regionIds.join(',')}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong>${f.icon} ${escapeHtml(f.name)}</strong>
                <span class="pl-pill pl-pill-mint">${escapeHtml(f.type)} ${doneSet.has(f.id) ? '✅' : ''}</span>
              </div>
              <small style="color:var(--pl-muted)">${escapeHtml(f.summary)}</small>
              <strong style="font-size:13px">❓ ${escapeHtml(f.quiz.prompt)}</strong>
              <div class="geo-quiz-opts">
                ${f.quiz.options.map((opt, oi) =>
                  `<button type="button" class="pl-btn pl-btn-sm" data-nat-id="${f.id}" data-nat-opt="${oi}">${escapeHtml(opt)}</button>`
                ).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      `;
      return;
    }

    if (activeTab === 'landmark') {
      const doneSet = new Set(game.saveData.masteredLandmarks);
      panel.innerHTML = `
        <h3 style="margin:0 0 8px">🏛️ 中华历史名胜与世界遗产</h3>
        <div class="geo-card-list">
          ${Data.LANDMARKS.map(l => `
            <div class="geo-item-card${doneSet.has(l.id) ? ' is-done' : ''}" data-hover-regions="${l.provinceId}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong>${l.icon} ${escapeHtml(l.name)}</strong>
                <span class="pl-pill pl-pill-gold">${escapeHtml(l.era)} ${doneSet.has(l.id) ? '✅' : ''}</span>
              </div>
              <small style="color:var(--pl-muted)">${escapeHtml(l.desc)}</small>
              <strong style="font-size:13px">❓ ${escapeHtml(l.quiz.prompt)}</strong>
              <div class="geo-quiz-opts">
                ${l.quiz.options.map((opt, oi) =>
                  `<button type="button" class="pl-btn pl-btn-sm" data-lm-id="${l.id}" data-lm-opt="${oi}">${escapeHtml(opt)}</button>`
                ).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }
  }

  document.querySelectorAll('[data-geo-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.geoTab;
      highlightedProvinces = new Set();
      document.querySelectorAll('[data-geo-tab]').forEach(b => b.classList.toggle('is-active', b === btn));
      if (Audio) Audio.play('click');
      renderSchematicMap();
      renderSidePanel();
    });
  });

  document.getElementById('region-filter').addEventListener('click', e => {
    const btn = e.target.closest('[data-region]');
    if (!btn) return;
    activeRegion = btn.dataset.region;
    renderRegionFilter();
    renderSchematicMap();
    renderSidePanel();
  });

  document.getElementById('schematic-map').addEventListener('click', e => {
    const tile = e.target.closest('[data-map-prov]');
    if (!tile) return;
    const clickedId = tile.dataset.mapProv;

    if (activeTab === 'puzzle') {
      const res = game.placeProvincePuzzle(selectedProvinceId, clickedId);
      if (res.correct) {
        if (Audio) Audio.play('correct');
        setFeedback(`🎉 拼对啦！${res.province.name}（简称${res.province.abbr}，省会${res.province.capital}）· ${res.province.fact}`, 'ok');
        if (UI && res.reward && !res.reward.duplicate) {
          UI.showToast(`🧩 掌握 ${res.province.name}！+${res.reward.addedCoins} 金币`, { type: 'reward' });
        }
        // 自动切到下一个未掌握省区
        const mastered = new Set(game.saveData.masteredProvinces);
        const nextProv = Data.PROVINCES.find(p => !mastered.has(p.id));
        if (nextProv) selectedProvinceId = nextProv.id;
      } else {
        if (Audio) Audio.play('wrong');
        const clickedProv = Data.PROVINCES.find(p => p.id === clickedId);
        setFeedback(`💡 你点的是「${clickedProv ? clickedProv.region : ''}」方位格，提示：${res.province.name}在「${res.province.region}」哦！`, 'err');
      }
      refreshHud();
      renderSchematicMap();
      renderSidePanel();
      return;
    }

    if (activeTab === 'city') {
      const city = Data.CITY_CHALLENGES[activeCityIdx % Data.CITY_CHALLENGES.length];
      const res = game.locateCity(city.id, clickedId);
      if (res.correct) {
        if (Audio) Audio.play('correct');
        setFeedback(`🎉 定位准确！${city.city}位于「${res.province.name}」！`, 'ok');
        if (UI && res.reward && !res.reward.duplicate) {
          UI.celebrateReward(`📍 成功定位 ${city.city}`, `+${res.reward.addedCoins} 金币`);
        }
        activeCityIdx = (activeCityIdx + 1) % Data.CITY_CHALLENGES.length;
      } else {
        if (Audio) Audio.play('wrong');
        setFeedback(`不对哦！提示：${city.city}位于「${res.province.region}」地区。`, 'err');
      }
      refreshHud();
      renderSchematicMap();
      renderSidePanel();
      return;
    }

    // 在山川或名胜模式下点击地图显示省区资料卡
    const info = Data.PROVINCES.find(p => p.id === clickedId);
    if (info) {
      setFeedback(`🗺️ ${info.name}（简称：${info.abbr} · 行政中心：${info.capital} · ${info.region}）：${info.fact}`, '');
    }
  });

  document.getElementById('mode-panel').addEventListener('click', e => {
    const pickProv = e.target.closest('[data-pick-prov]');
    if (pickProv) {
      selectedProvinceId = pickProv.dataset.pickProv;
      renderSidePanel();
      return;
    }
    const pickCity = e.target.closest('[data-pick-city]');
    if (pickCity) {
      activeCityIdx = Number(pickCity.dataset.pickCity) || 0;
      renderSidePanel();
      return;
    }
    if (e.target.id === 'next-city-btn') {
      activeCityIdx = (activeCityIdx + 1) % Data.CITY_CHALLENGES.length;
      renderSidePanel();
      return;
    }
    const natBtn = e.target.closest('[data-nat-id]');
    if (natBtn) {
      const res = game.answerNatureQuiz(natBtn.dataset.natId, Number(natBtn.dataset.natOpt));
      highlightedProvinces = new Set(res.feature.regionIds || []);
      if (res.correct) {
        if (Audio) Audio.play('correct');
        setFeedback(`🎉 回答正确！${res.feature.name}：${res.explain}`, 'ok');
        if (UI && res.reward && !res.reward.duplicate) {
          UI.celebrateReward(`🏔️ 探索 ${res.feature.name}`, `+${res.reward.addedCoins} 金币`);
        }
      } else {
        if (Audio) Audio.play('wrong');
        setFeedback(`💡 再想想哦！提示：${res.explain}`, 'err');
      }
      refreshHud();
      renderSchematicMap();
      renderSidePanel();
      return;
    }
    const lmBtn = e.target.closest('[data-lm-id]');
    if (lmBtn) {
      const res = game.answerLandmarkQuiz(lmBtn.dataset.lmId, Number(lmBtn.dataset.lmOpt));
      highlightedProvinces = new Set([res.landmark.provinceId]);
      if (res.correct) {
        if (Audio) Audio.play('correct');
        setFeedback(`🎉 回答正确！${res.landmark.name}：${res.explain}`, 'ok');
        if (UI && res.reward && !res.reward.duplicate) {
          UI.celebrateReward(`🏛️ 打卡 ${res.landmark.name}`, `+${res.reward.addedCoins} 金币`);
        }
      } else {
        if (Audio) Audio.play('wrong');
        setFeedback(`💡 再想想哦！提示：${res.explain}`, 'err');
      }
      refreshHud();
      renderSchematicMap();
      renderSidePanel();
    }
  });

  refreshHud();
  renderRegionFilter();
  renderSchematicMap();
  renderSidePanel();
})();
