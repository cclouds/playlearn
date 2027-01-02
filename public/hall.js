/* PlayLearn 大厅交互：家长中心、错题打印、批量录题与 JSON 备份恢复 */
(function () {
  const Questions = window.PlayLearnQuestions;
  const Profile = window.PlayLearnProfile;
  const Backup = window.PlayLearnBackup;
  let AIEngine = window.PlayLearnAI;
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
    'word-dictation': '单词听写训练',
    'my-island': '我的学习小岛',
    'tug-of-war': '亲子知识拔河',
    'adventure-world': '学习冒险大世界',
    'sprite-dex': '精灵捕捉与进化',
    'math-td': '数学塔防',
    'poetry-jianghu': '语文诗词江湖',
    'weekly-challenge': '每周冒险挑战',
    'speaking-adventure': 'AI 英语口语冒险',
    'ai-coach': 'AI 私人学习教练',
    'science-lab': '科学实验室',
    'family-online': '家庭联机对战',
    'open-world': '开放式学习世界',
    'voxel-sandbox': '立体方块沙盒',
    'knowledge-racing': '知识赛车',
    'coding-park': '少儿编程乐园',
    'china-geo': '中国地理探险',
    'mental-arena': '口算竞技场',
    'ai-storybook': 'AI 绘本工坊',
    'music-academy': '音乐启蒙学院',
    'little-shop': '小小经营家',
    'dream-city': '我的梦想城市',
    'dungeon-3d': '3D 地牢大冒险',
    'space-explorer': '太空探索计划',
    'ai-pet': 'AI 萌宠伙伴',
    'ai-diagnosis': 'AI 学习诊断中心',
    'civilization-history': '文明发展史',
    'alchemy-lab': '魔法炼金实验室',
    'sports-meet': '亲子运动会',
    'ocean-world': '海底大世界',
    'open-world-3d': '3D 开放学习世界',
    shared: '跨游戏'
  };
  const GAME_COVERS = {
    'open-world-3d': 'open-world-3d.svg', 'dungeon-3d': 'dungeon-3d.svg', 'space-explorer': 'space-explorer.svg',
    'ai-pet': 'ai-pet.svg', 'ai-diagnosis': 'ai-diagnosis.svg', 'civilization-history': 'civilization-history.svg',
    'alchemy-lab': 'alchemy-lab.svg', 'sports-meet': 'sports-meet.svg', 'ocean-world': 'ocean-world.svg',
    'dream-city': 'dream-city.svg', 'voxel-sandbox': 'voxel-sandbox.svg', 'knowledge-racing': 'knowledge-racing.svg',
    'coding-park': 'coding-park.svg', 'china-geo': 'china-geo.svg', 'mental-arena': 'mental-arena.svg',
    'ai-storybook': 'ai-storybook.svg', 'music-academy': 'music-academy.svg', 'little-shop': 'little-shop.svg',
    'open-world': 'open-world.svg', 'adventure-world': 'adventure-world.svg', 'sprite-dex': 'sprite-dex.svg',
    'math-td': 'math-td.svg', 'poetry-jianghu': 'poetry-jianghu.svg', 'weekly-challenge': 'weekly-challenge.svg',
    'speaking-adventure': 'speaking-adventure.svg', 'ai-coach': 'ai-coach.svg', 'science-lab': 'science-lab.svg',
    'family-online': 'family-online.svg', 'family-sync': 'family-sync.svg', 'block-academy': 'castle.svg',
    'island-adventure': 'island.svg', 'spirit-autochess': 'autochess.svg', 'meteor-quiz': 'meteor.svg',
    'word-duel': 'word-duel.svg', 'word-dictation': 'word-dictation.svg', 'my-island': 'my-island.svg',
    'tug-of-war': 'tug-of-war.svg'
  };
  let activeCategory = 'featured';
  let activeDeviceFilter = 'none';
  let activeConsoleTab = 'home';
  let searchQuery = '';
  let dailyRun = null;

  const Device = window.PlayLearnDevice;
  const Perf = window.PlayLearnPerf;
  const Controls = window.PlayLearnControls;
  const Recommender = window.PlayLearnRecommender;

  function hydrateIcons() {
    const Icons = window.PlayLearnIcons;
    if (!Icons) return;
    document.querySelectorAll('[data-icon]').forEach(el => {
      const name = el.dataset.icon;
      const sz = el.classList.contains('cnav-ico') ? 19 : 16;
      el.innerHTML = Icons.icon(name, { size: sz });
    });
  }

  function switchConsoleTab(tabName) {
    const valid = ['home', 'games', 'companion', 'me'];
    const target = valid.includes(tabName) ? tabName : 'home';
    activeConsoleTab = target;
    document.querySelectorAll('.console-view').forEach(sec => {
      sec.hidden = sec.dataset.view !== target;
    });
    document.querySelectorAll('[data-console-tab]').forEach(btn => {
      if (!btn.classList.contains('cnav-btn')) return;
      const active = btn.dataset.consoleTab === target;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    if (window.scrollTo) window.scrollTo({ top: 0, behavior: 'auto' });
  }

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
    btn.textContent = `${activeProfile.name} ▾`;
    const greetEl = document.getElementById('desktop-greeting');
    if (greetEl) {
      greetEl.innerHTML = `${escapeHtml(activeProfile.name)}的<span>玩学园</span>`;
    }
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
        } else {
          setStatus(packStatusEl, res.error || '切换年级失败，请检查存储空间。', true);
        }
      });
    });
  }

  function refreshHallStrip() {
    const summary = Profile.getSummary(storage);
    const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    setText('strip-daily', `今日目标 ${summary.dailyTotal} / ${summary.dailyGoal} 题${summary.goalReached ? ' ✓' : ''}`);
    setText('strip-streak', `连续打卡 ${summary.streak} 天`);
    setText('top-streak-val', `${summary.streak}天`);
    setText('strip-badges', `勋章 ${summary.unlockedBadgeCount}/${summary.totalBadgeCount}`);
    setText('strip-packs', `题库包 ${summary.enabledPackCount} 个`);
    setText('strip-wrong', summary.dueWrongCount > 0
      ? `待复习错题 ${summary.dueWrongCount}/${summary.wrongCount} 道`
      : `共享错题 ${summary.wrongCount} 道`);
    setText('strip-custom', `自定义题 ${summary.customCount} 道`);

    const badge = document.getElementById('hall-wrong-badge');
    if (badge) {
      if (summary.wrongCount > 0) {
        badge.hidden = false;
        badge.textContent = String(summary.wrongCount);
      } else {
        badge.hidden = true;
      }
    }
    renderGrowthAndMissions();
    renderDesktopDashboard();
  }

  function renderDesktopDashboard() {
    window.PlayWorld?.render();
    const profile = Profile.loadProfile(storage);
    const coinsEl = document.getElementById('desktop-coins-val');
    if (coinsEl) {
      coinsEl.textContent = String((profile.islandHome && profile.islandHome.coins) || 0);
    }

    // 1. V11.0 今日智能推荐（综合设备、年级/年龄、兴趣与学习表现）
    const recEl = document.getElementById('today-recommendations');
    const recFactorsEl = document.getElementById('rec-factors-bar');
    const recHintEl = document.getElementById('desktop-rec-hint');
    if (recEl) {
      const devState = Device ? Device.getDeviceState(storage) : { mode: 'desktop', shortLabel: '电脑' };
      let recs = [];
      if (Recommender && typeof Recommender.recommend === 'function') {
        const res = Recommender.recommend(storage, { deviceMode: devState.mode, limit: 3 });
        recs = res.items;
        if (recHintEl) {
          recHintEl.textContent = `按「${devState.shortLabel} · ${res.grade}年级 · ${res.interests.length ? res.interests.length + '项兴趣' : '全科探索'} · 实测学情」精选`;
        }
        if (recFactorsEl) {
          recFactorsEl.innerHTML = [
            `设备：${devState.shortLabel}`,
            `年级：${res.grade}年级`,
            res.dueWrongCount > 0 ? `到期错题：${res.dueWrongCount}道` : '学情：均衡巩固',
            res.interests.length > 0 ? `兴趣：${res.interests.slice(0, 2).map(id => Recommender.INTEREST_OPTIONS.find(x => x.id === id)?.label || id).join('/')}` : '兴趣：可在我的家园定制'
          ].map(t => `<span class="rec-factor-pill">${escapeHtml(t)}</span>`).join('');
        }
      } else if (typeof Profile.getRecommendedActivities === 'function') {
        recs = Profile.getRecommendedActivities(storage).slice(0, 3);
      }
      recEl.innerHTML = recs.map(r => {
        const cover = r.cover || GAME_COVERS[r.gameId] || 'open-world-3d.svg';
        return `
        <a class="rec-card" href="${escapeHtml(r.href)}" data-launch-game="${escapeHtml(r.gameId)}" data-launch-name="${escapeHtml(r.title)}">
          <div class="rec-cover-wrap">
            <img src="${escapeHtml(cover)}" alt="${escapeHtml(r.title)}" width="320" height="180">
            <span class="rec-badge">${escapeHtml(r.badge)}</span>
          </div>
          <div class="rec-body">
            <span class="rec-title">${escapeHtml(r.title)}</span>
            <p class="rec-reason">${escapeHtml(r.reason)}</p>
          </div>
        </a>
      `;
      }).join('');
    }

    // 2. Hero 继续上次冒险
    const last = typeof Profile.getLastPlayed === 'function' ? Profile.getLastPlayed(storage) : null;
    const lastTitleEl = document.getElementById('continue-last-title');
    const lastMetaEl = document.getElementById('continue-last-meta');
    const lastLinkEl = document.getElementById('continue-last-link');
    const lastThumbEl = document.getElementById('continue-last-thumb');
    if (last && lastTitleEl && lastMetaEl && lastLinkEl) {
      lastTitleEl.textContent = last.name;
      const d = new Date(last.playedAt || Date.now());
      lastMetaEl.textContent = `最近游玩 ${d.getMonth() + 1}月${d.getDate()}日 · 一键继续`;
      lastLinkEl.href = last.href;
      lastLinkEl.dataset.launchGame = last.id;
      lastLinkEl.dataset.launchName = last.name;
      if (lastThumbEl) lastThumbEl.src = GAME_COVERS[last.id] || 'open-world-3d.svg';
    } else if (lastTitleEl && lastMetaEl && lastLinkEl) {
      lastTitleEl.textContent = '3D 开放学习世界';
      lastMetaEl.textContent = '自由探索 3D 地形，直达全站 37 款玩法';
      lastLinkEl.href = 'games/open-world-3d/';
      lastLinkEl.dataset.launchGame = 'open-world-3d';
      lastLinkEl.dataset.launchName = '3D 开放学习世界';
      if (lastThumbEl) lastThumbEl.src = 'open-world-3d.svg';
    }

    // 3. 原创矢量精灵伙伴（贯通首页 Hero 与 伙伴页）
    const spriteBody = document.getElementById('desktop-sprite-body');
    const heroStage = document.getElementById('hero-sprite-stage');
    const heroPartnerName = document.getElementById('hero-partner-name');
    const heroPartnerSub = document.getElementById('hero-partner-sub');
    const codex = profile.spriteCodex || {};
    const ownedMap = codex.owned || {};
    const ownedCount = Object.keys(ownedMap).length;
    const partnerId = codex.activePartnerId || Object.keys(ownedMap)[0] || null;
    const Sprites = window.PlayLearnSprites60;
    const SpriteArt = window.PlayLearnSpriteArt;
    let displaySpriteId = 'sp-ch-01';
    let displayStage = 1;
    let partnerTitle = '星芽伙伴';
    let partnerSub = `已收集 ${ownedCount}/60 只 · 点击去收服`;

    if (partnerId && ownedMap[partnerId] && Sprites && typeof Sprites.getSpriteById === 'function') {
      const owned = ownedMap[partnerId];
      const def = Sprites.getSpriteById(owned.id);
      if (def) {
        const st = Sprites.getStageDisplay(def, owned.stage);
        displaySpriteId = def.id;
        displayStage = owned.stage || 1;
        partnerTitle = `${st.name} Lv.${owned.level}`;
        partnerSub = `${owned.stage}阶形态 · 图鉴 ${ownedCount}/60`;
      }
    }

    const svgBig = SpriteArt ? SpriteArt.renderSpriteSvg(displaySpriteId, { stage: displayStage, size: 80, animate: true }) : '';
    if (heroStage) heroStage.innerHTML = svgBig;
    if (heroPartnerName) heroPartnerName.textContent = partnerTitle;
    if (heroPartnerSub) heroPartnerSub.textContent = partnerSub;
    if (spriteBody) {
      spriteBody.innerHTML = `
        <span class="sprite-widget-avatar">${svgBig}</span>
        <div>
          <strong style="font-size:18px;display:block">${escapeHtml(partnerTitle)}</strong>
          <small style="color:var(--pl-muted);font-weight:700">${escapeHtml(partnerSub)} · 答题与探索会持续提升伙伴成长！</small>
        </div>
      `;
    }

    // 4. 最近在玩与收藏快捷架（1 次点击直达）
    const quickShelf = document.getElementById('quick-shelf');
    if (quickShelf) {
      const favIds = typeof Profile.getFavorites === 'function' ? Profile.getFavorites(storage) : [];
      const picked = [];
      const seen = new Set();
      const addItem = (gid, tag, isRecent) => {
        if (!gid || seen.has(gid) || !GAME_COVERS[gid]) return;
        seen.add(gid);
        picked.push({ id: gid, name: GAME_LABELS[gid] || gid, cover: GAME_COVERS[gid], href: `games/${gid}/`, tag, isRecent });
      };
      if (last && last.id) addItem(last.id, '最近', true);
      for (const fid of favIds) addItem(fid, '收藏', false);
      const defaults = ['open-world-3d', 'dungeon-3d', 'meteor-quiz', 'word-duel', 'mental-arena', 'dream-city', 'sprite-dex', 'space-explorer'];
      for (const d of defaults) {
        if (picked.length >= 6) break;
        addItem(d, '常玩', false);
      }
      quickShelf.innerHTML = picked.map(it => `
        <a class="quick-tile" href="${escapeHtml(it.href)}" data-launch-game="${escapeHtml(it.id)}" data-launch-name="${escapeHtml(it.name)}">
          <img src="${escapeHtml(it.cover)}" alt="${escapeHtml(it.name)}" loading="lazy" decoding="async" width="200" height="112">
          <div class="quick-tile-body">
            <strong>${escapeHtml(it.name)}</strong>
            <span class="quick-tile-tag${it.isRecent ? ' is-recent' : ''}">${escapeHtml(it.tag)}</span>
          </div>
        </a>
      `).join('');
    }

    renderWorksShowcase();
    renderDeviceModeUI();
    renderPhoneLightCenter();
    renderMePreferences();
    renderCategoriesAndFavorites();
  }

  function renderDeviceModeUI() {
    if (!Device) return;
    const state = Device.getDeviceState(storage);
    const chip = document.getElementById('device-mode-chip');
    const lbl = document.getElementById('device-detect-label');
    const icons = { phone: '📱', ipad: '📟', desktop: '💻' };
    if (chip) {
      chip.textContent = `${icons[state.mode] || '💻'} ${state.shortLabel}`;
      chip.title = state.reason;
    }
    if (lbl) {
      const orient = state.capabilities?.orientation === 'portrait' ? '竖屏' : '横屏';
      const touchTxt = state.capabilities?.hasTouch ? '触控' : '键鼠';
      lbl.textContent = `${icons[state.mode] || '💻'} ${state.label}（${orient} · ${touchTxt} · ${state.isManual ? '手动切换' : '自动识别'}）`;
    }
    document.querySelectorAll('[data-set-device]').forEach(btn => {
      const v = btn.dataset.setDevice;
      if (v === 'auto') {
        btn.classList.toggle('is-auto', !state.isManual);
        btn.setAttribute('aria-pressed', String(!state.isManual));
      } else {
        btn.classList.toggle('is-active', state.mode === v);
        btn.setAttribute('aria-pressed', String(state.mode === v));
      }
    });
  }

  function buildDailySeedQuestions() {
    const todayStr = new Date().toISOString().slice(0, 10);
    let seed = 0;
    for (let i = 0; i < todayStr.length; i++) seed = (seed * 31 + todayStr.charCodeAt(i)) >>> 0;
    const enabled = Profile.getEnabledPacks(storage);
    const subjects = ['math', 'chinese', 'english', 'science'];
    const pool = [];
    for (const s of subjects) {
      if (Questions && typeof Questions.getActivePool === 'function') {
        pool.push(...Questions.getActivePool(s, enabled));
      }
    }
    const picked = [];
    const seen = new Set();
    for (let i = 0; i < 5 && pool.length > 0; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      let idx = seed % pool.length;
      for (let t = 0; t < pool.length && seen.has(pool[idx].id); t++) idx = (idx + 1) % pool.length;
      const q = pool[idx];
      if (q && !seen.has(q.id)) {
        seen.add(q.id);
        picked.push(q);
      }
    }
    return picked;
  }

  function renderPhoneDailyStage() {
    const stage = document.getElementById('phone-daily-stage');
    const statusPill = document.getElementById('phone-daily-status');
    const descEl = document.getElementById('phone-daily-desc');
    if (!stage) return;

    const saved = typeof Profile.getPhoneDailyChallenge === 'function'
      ? Profile.getPhoneDailyChallenge(storage)
      : { completed: false, score: 0, total: 5 };

    if (statusPill) {
      statusPill.textContent = saved.completed ? `已完成 ${saved.score}/${saved.total}` : '未完成';
    }

    if (!dailyRun) {
      if (descEl) {
        descEl.textContent = saved.completed
          ? `今日 5 题轻挑战已达标（最佳 ${saved.score}/${saved.total}），可随时再刷热身！`
          : '3 分钟单手速答，完成奖励 +20 金币与成长星星。';
      }
      stage.innerHTML = `<button type="button" class="pl-btn pl-btn-sm pl-btn-primary" id="btn-start-phone-daily">${saved.completed ? '再练一轮轻挑战' : '开始今日轻挑战'}</button>`;
      return;
    }

    if (dailyRun.idx >= dailyRun.questions.length) {
      stage.innerHTML = `
        <div class="phone-daily-done">
          <strong>🎉 今日轻挑战完成：答对 ${dailyRun.score} / ${dailyRun.questions.length} 题！</strong>
          <small style="display:block;color:var(--pl-muted);margin:4px 0 8px">${dailyRun.rewardGranted ? '已发放 +20 金币与成长星星！' : '今日奖励已领取，坚持热身真棒！'}</small>
          <button type="button" class="pl-btn pl-btn-sm" id="btn-start-phone-daily">再来一轮</button>
        </div>
      `;
      return;
    }

    const q = dailyRun.questions[dailyRun.idx];
    const sLbl = Profile.SUBJECT_LABELS[q.subject] || q.subject;
    stage.innerHTML = `
      <div class="phone-daily-q">
        <small style="color:var(--pl-muted);font-weight:800">第 ${dailyRun.idx + 1}/${dailyRun.questions.length} 题 · ${escapeHtml(sLbl)}</small>
        <div style="font-weight:900;font-size:14px;margin:4px 0">${escapeHtml(q.prompt)}</div>
        <div class="phone-daily-opts">
          ${q.options.map((opt, oi) => `<button type="button" class="pl-btn pl-btn-sm" data-daily-opt="${oi}">${escapeHtml(opt)}</button>`).join('')}
        </div>
      </div>
    `;
  }

  function renderPhoneLightCenter() {
    const ohBtn = document.getElementById('btn-onehand-toggle');
    if (ohBtn && Controls) {
      const m = Controls.getOneHandMode(storage);
      const map = { off: '✋ 单手：关', right: '✋ 右手单手', left: '✋ 左手单手' };
      ohBtn.textContent = map[m] || map.off;
      ohBtn.setAttribute('aria-pressed', String(m !== 'off'));
    }

    renderPhoneDailyStage();

    const cpList = document.getElementById('checkpoint-list');
    const cpCount = document.getElementById('checkpoint-count');
    if (!cpList || typeof Profile.getCheckpoints !== 'function') return;
    const cps = Profile.getCheckpoints(storage);
    const resumableCount = cps.filter(c => c.resumable).length;
    if (cpCount) {
      cpCount.textContent = resumableCount > 0
        ? `${resumableCount} 个可续玩断点`
        : (cps.length ? `${cps.length} 个最近打开` : '支持局内断点与存档续玩');
    }
    if (cps.length === 0) {
      cpList.innerHTML = `<small class="sub-note">在流星雨、单词听写、数学塔防等支持局内续玩的玩法中暂停或离开，可在这里一键恢复同一局。</small>`;
      return;
    }
    cpList.innerHTML = cps.slice(0, 4).map(cp => {
      const devTxt = cp.deviceMode && Device ? (Device.MODE_SHORT[cp.deviceMode] || '') : '';
      const kindTag = cp.kind === 'snapshot'
        ? '⏯️ 对局断点'
        : (cp.kind === 'persistent-save' ? '💾 存档续玩' : '🕒 最近打开');
      const btnLabel = cp.kind === 'snapshot'
        ? '继续该局'
        : (cp.kind === 'persistent-save' ? '继续存档' : '返回游戏');
      const safeHref = typeof Profile.sanitizeCheckpointHref === 'function'
        ? Profile.sanitizeCheckpointHref(cp.gameId, cp.href)
        : cp.href;
      if (!safeHref) return '';
      return `
        <div class="checkpoint-item" data-cp-kind="${escapeHtml(cp.kind || 'recent')}" data-cp-game="${escapeHtml(cp.gameId)}">
          <div>
            <strong>${escapeHtml(cp.name)}${devTxt ? ` · ${escapeHtml(devTxt)}` : ''} <small style="color:var(--pl-primary)">${kindTag}</small></strong>
            <small>${escapeHtml(cp.summary)}</small>
          </div>
          <div style="display:flex;gap:4px">
            <a class="pl-btn pl-btn-sm ${cp.resumable ? 'pl-btn-mint' : ''}" href="${escapeHtml(safeHref)}" data-launch-game="${escapeHtml(cp.gameId)}" data-launch-name="${escapeHtml(cp.name)}">${btnLabel}</a>
            <button type="button" class="pl-btn pl-btn-sm" data-clear-cp="${escapeHtml(cp.gameId)}" aria-label="清除记录">✕</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderMePreferences() {
    if (Perf) {
      const qSel = document.getElementById('perf-quality-select');
      const qHint = document.getElementById('perf-quality-hint');
      const prof = Perf.getPerfProfile(storage);
      if (qSel) qSel.value = prof.setting;
      if (qHint) qHint.textContent = `当前生效：${prof.label}（${prof.maxFps}fps · ${prof.dprCap}x）· ${prof.reason}`;
    }
    if (Controls) {
      const ohSel = document.getElementById('me-onehand-select');
      if (ohSel) ohSel.value = Controls.getOneHandMode(storage);
    }
    const profile = Profile.loadProfile(storage);
    const ageSel = document.getElementById('me-age-select');
    if (ageSel) ageSel.value = profile.age ? String(profile.age) : '';

    const chipRow = document.getElementById('interest-chip-row');
    if (chipRow && Recommender) {
      const activeSet = new Set(profile.interests || []);
      chipRow.innerHTML = Recommender.INTEREST_OPTIONS.map(it => {
        const on = activeSet.has(it.id);
        return `<button type="button" class="interest-chip${on ? ' is-active' : ''}" data-interest-id="${escapeHtml(it.id)}" aria-pressed="${on}">${it.icon} ${escapeHtml(it.label)}</button>`;
      }).join('');
    }

    const relayStatus = document.getElementById('hall-relay-status');
    if (relayStatus && window.PlayLearnSync) {
      const cfg = window.PlayLearnSync.loadConfig(storage);
      const pending = window.PlayLearnSync.hasPendingOfflinePush(storage);
      relayStatus.textContent = cfg.familyCode
        ? `已连接家庭码 ${cfg.familyCode} · v${cfg.lastRevision || 0}${pending ? '（有离线待传变更）' : ''}`
        : '未连接同步服务器时，也可在同步页一键生成/导入离线跨设备接力包。';
    }
  }

  function renderWorksShowcase() {
    const grid = document.getElementById('works-showcase-grid');
    const stagePill = document.getElementById('progressive-stage-pill');
    const stageHint = document.getElementById('progressive-stage-hint');
    if (stagePill && typeof Profile.getProgressiveStageInfo === 'function') {
      const st = Profile.getProgressiveStageInfo(storage);
      stagePill.textContent = `${st.label} Lv.${st.stage}`;
      if (stageHint) stageHint.textContent = st.nextHint;
    }
    if (!grid || typeof Profile.collectWorksShowcase !== 'function') return;
    const works = Profile.collectWorksShowcase(storage);
    if (works.length === 0) {
      grid.innerHTML = `<div class="work-empty">✨ 在立体方块沙盒、AI 绘本、音乐学院、太空火箭、海底水族馆或 3D 地牢中留下你的第一件作品吧！</div>`;
      return;
    }
    grid.innerHTML = works.map(w => `
      <a class="work-card" href="${escapeHtml(w.href)}">
        <span class="work-icon">${w.icon}</span>
        <div>
          <strong>${escapeHtml(w.title)}</strong>
          <small>${escapeHtml(w.meta)}</small>
        </div>
      </a>
    `).join('');
  }

  function renderCategoriesAndFavorites() {
    const favorites = new Set(typeof Profile.getFavorites === 'function' ? Profile.getFavorites(storage) : []);
    const cards = Array.from(document.querySelectorAll('#games-grid .game-card-wrap'));

    // 同步每张卡片收藏按钮状态与 V10.1 设备/时长/单双人/离线元信息角标
    cards.forEach(wrap => {
      const gid = wrap.dataset.gameId;
      const btn = wrap.querySelector('[data-fav-game]');
      const isFav = favorites.has(gid);
      if (btn) {
        btn.textContent = isFav ? '★' : '☆';
        btn.classList.toggle('is-fav', isFav);
        btn.setAttribute('aria-pressed', String(isFav));
      }
      if (Device && Device.GAME_META && Device.GAME_META[gid]) {
        const meta = Device.GAME_META[gid];
        wrap.dataset.devicePref = meta.preferredDevice;
        wrap.dataset.players = meta.players;
        wrap.dataset.duration = String(meta.durationMin);
        wrap.dataset.offline = meta.offline ? '1' : '0';
        const body = wrap.querySelector('.game-card-body');
        if (body && !body.querySelector('.game-meta-row')) {
          const row = document.createElement('div');
          row.className = 'game-meta-row';
          row.innerHTML = Device.formatMetaBadges(meta)
            .map(b => `<span class="game-meta-pill">${escapeHtml(b)}</span>`)
            .join('');
          body.appendChild(row);
        }
      }
    });

    // V10.2 三端智能筛选条
    const devFilterBar = document.getElementById('device-filter-bar');
    const devState = Device ? Device.getDeviceState(storage) : { mode: 'desktop', shortLabel: '电脑' };
    const smartFilters = [
      { id: 'device-rec', label: `当前设备推荐(${devState.shortLabel})` },
      { id: 'phone', label: '📱 手机友好' },
      { id: 'ipad', label: '📟 iPad 精选' },
      { id: 'desktop', label: '💻 电脑精选' },
      { id: 'parent-child', label: '👨‍👩‍👧 亲子双人' },
      { id: 'quick5', label: '⏱️ 5分钟' },
      { id: 'deep', label: '🧭 深度探索' },
      { id: 'offline', label: '📴 离线可玩' }
    ];
    if (devFilterBar && Device) {
      devFilterBar.innerHTML = smartFilters.map(f => {
        const count = cards.filter(w => Device.matchesFilter(Device.GAME_META[w.dataset.gameId], f.id, devState.mode)).length;
        const active = activeDeviceFilter === f.id;
        return `<button type="button" class="dev-filter-chip${active ? ' is-active' : ''}" data-dev-filter="${escapeHtml(f.id)}" aria-pressed="${active}">${escapeHtml(f.label)} (${count})</button>`;
      }).join('');
    }

    // 渲染分类栏及实时数量（使用原创矢量图标）
    const tabsEl = document.getElementById('category-tabs');
    const Icons = window.PlayLearnIcons;
    const catIconMap = { all: 'games', favorites: 'starFilled', adventure: 'adventure', arena: 'arena', creative: 'creative', subject: 'book', lab: 'lab' };
    const groups = {
      featured: ['math-td','knowledge-racing','little-shop','sprite-dex','voxel-sandbox'],
      practice: ['word-dictation','mental-arena','word-duel','speaking-adventure','meteor-quiz','poetry-jianghu','ai-coach','ai-diagnosis'],
      family: ['family-sync','family-online','weekly-challenge','tug-of-war','sprite-dex','sports-meet'],
      tools: ['coding-park','block-academy','voxel-sandbox','music-academy','ai-storybook','science-lab']
    };
    const matches = (card, key) => groups[key]?.includes(card.dataset.gameId);
    const cats = [
      {id:'featured', label:'精品推荐'}, {id:'practice', label:'学习训练'},
      {id:'family', label:'亲子互动'}, {id:'tools', label:'创作工具'},
      { id: 'all', label: '全部' },
      { id: 'favorites', label: '收藏' }
    ];
    if (tabsEl) {
      tabsEl.innerHTML = cats.map(c => {
        const count = c.id === 'all'
          ? cards.length
          : c.id === 'favorites'
            ? cards.filter(w => favorites.has(w.dataset.gameId)).length
            : cards.filter(w => matches(w, c.id)).length;
        const active = activeCategory === c.id;
        const ico = Icons ? Icons.icon(catIconMap[c.id] || 'spark', { size: 14 }) : '';
        return `<button type="button" class="cat-tab${active ? ' is-active' : ''}" role="tab" aria-selected="${active}" data-cat-tab="${escapeHtml(c.id)}">${ico}<span>${escapeHtml(c.label)}</span><span class="cat-count">(${count})</span></button>`;
      }).join('');
    }

    // 过滤展示卡片（同时支持分类、V10.2 设备/场景筛选与全量搜索关键词）
    const q = searchQuery.trim().toLowerCase();
    let visibleCount = 0;
    cards.forEach(wrap => {
      const gid = wrap.dataset.gameId;
      const matchCat = activeDeviceFilter !== 'none' && Device
        ? Device.matchesFilter(Device.GAME_META[gid], activeDeviceFilter, devState.mode)
        : (activeCategory === 'all'
          ? true
          : activeCategory === 'favorites'
            ? favorites.has(gid)
            : matches(wrap, activeCategory));
      const haystack = `${wrap.textContent || ''} ${wrap.dataset.keywords || ''} ${gid}`.toLowerCase();
      const matchQuery = !q || haystack.includes(q);
      const show = matchCat && matchQuery;
      wrap.hidden = !show;
      if (show) visibleCount += 1;
    });
    const emptyHint = document.getElementById('category-empty-hint');
    if (emptyHint) emptyHint.hidden = visibleCount > 0;
  }

  function renderGrowthAndMissions() {
    if (typeof Profile.getGrowthProfile === 'function') {
      const growth = Profile.getGrowthProfile(storage);
      const iconEl = document.getElementById('growth-rank-icon');
      const titleEl = document.getElementById('growth-rank-title');
      const metaEl = document.getElementById('growth-rank-meta');
      const fillEl = document.getElementById('growth-xp-fill');
      const fpMiniEl = document.getElementById('growth-footprints-mini');
      if (iconEl) iconEl.textContent = growth.icon;
      if (titleEl) titleEl.textContent = `Lv.${growth.level} ${growth.title}`;
      if (metaEl) metaEl.textContent = `${growth.xp} XP · ⭐ ${growth.stars} 颗星 · 还差 ${growth.xpToNext} XP 升级`;
      if (fillEl) fillEl.style.width = `${growth.progressPct}%`;
      if (fpMiniEl) {
        fpMiniEl.innerHTML = growth.gameFootprints.map(g => {
          const stars = g.masteryStars > 0 ? ' ' + '★'.repeat(g.masteryStars) : '';
          return `<span class="fp-chip${g.played ? ' is-played' : ''}" title="${escapeHtml(g.name)}：已答 ${g.total} 题">${g.icon} ${escapeHtml(g.name)}${stars}</span>`;
        }).join('');
      }
    }

    if (typeof Profile.getDailyTasks === 'function') {
      const plan = Profile.getDailyTasks(storage);
      const pillEl = document.getElementById('mission-progress-pill');
      const hintEl = document.getElementById('mission-bonus-hint');
      const listEl = document.getElementById('daily-mission-list');
      if (pillEl) pillEl.textContent = `${plan.completedCount}/${plan.totalCount}`;
      if (hintEl) {
        hintEl.textContent = plan.allCompleted
          ? '🎉 今日 3 项专属任务全部达成！额外 +50 XP & ⭐+2 已到账！'
          : '全部完成额外奖 +50 XP & ⭐+2';
      }
      if (listEl) {
        listEl.innerHTML = plan.tasks.map(t => `
          <div class="mission-card${t.done ? ' is-done' : ''}">
            <div>
              <div class="mission-card-top">
                <span class="mission-card-title">${t.icon} ${escapeHtml(t.title)}</span>
                <span class="mission-reward">+${t.xpReward} XP</span>
              </div>
              <p class="mission-card-desc">${escapeHtml(t.desc)}</p>
            </div>
            <div class="mission-card-foot">
              <span class="mission-prog">${t.done ? '✅ 已完成' : `进度 ${t.current}/${t.target}`}</span>
              <a class="mission-go" href="${escapeHtml(t.href)}">${t.done ? '再玩一局' : '去完成 →'}</a>
            </div>
          </div>
        `).join('');
      }
    }
  }

  function refreshBackupSummary() {
    const summary = Backup.getBackupSummary(storage);
    const profCountEl = document.getElementById('sum-profiles');
    if (profCountEl) profCountEl.textContent = String(summary.profileCount || 1);
    const activeProfEl = document.getElementById('sum-active-profile');
    if (activeProfEl) activeProfEl.textContent = summary.activeProfileName || '小队长';
    document.getElementById('sum-block').textContent = summary.blockSummary;
    document.getElementById('sum-island').textContent = summary.islandSummary;
    const autoEl = document.getElementById('sum-autochess');
    if (autoEl) autoEl.textContent = summary.autochessSummary;
    const meteorEl = document.getElementById('sum-meteor');
    if (meteorEl) meteorEl.textContent = summary.meteorSummary;
    const wdEl = document.getElementById('sum-wordduel');
    if (wdEl) wdEl.textContent = summary.wordDuelSummary;
    const dictEl = document.getElementById('sum-dictation');
    if (dictEl) dictEl.textContent = summary.dictationSummary || '暂无记录';
    const tugEl = document.getElementById('sum-tug');
    if (tugEl) tugEl.textContent = summary.tugSummary || '暂无记录';
    const mtdEl = document.getElementById('sum-mathtd');
    if (mtdEl) mtdEl.textContent = summary.mathTdSummary || '暂无记录';
    const pjEl = document.getElementById('sum-poetry');
    if (pjEl) pjEl.textContent = summary.poetrySummary || '暂无记录';
    const spkEl = document.getElementById('sum-speaking');
    if (spkEl) spkEl.textContent = summary.speakingSummary || '暂无记录';
    const sciEl = document.getElementById('sum-science');
    if (sciEl) sciEl.textContent = summary.scienceSummary || '暂无记录';
    const fonEl = document.getElementById('sum-family-online');
    if (fonEl) fonEl.textContent = summary.familySummary || '暂无记录';
    const setSum = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val || '暂无记录'; };
    setSum('sum-voxel', summary.voxelSummary);
    setSum('sum-racing', summary.racingSummary);
    setSum('sum-coding', summary.codingSummary);
    setSum('sum-geo', summary.geoSummary);
    setSum('sum-mental', summary.mentalSummary);
    setSum('sum-storybook', summary.storybookSummary);
    setSum('sum-music', summary.musicSummary);
    setSum('sum-shop', summary.shopSummary);
    setSum('sum-city', summary.citySummary);
    setSum('sum-dungeon', summary.dungeonSummary);
    setSum('sum-space', summary.spaceSummary);
    setSum('sum-aipet', summary.petSummary);
    setSum('sum-aidiag', summary.diagnosisSummary);
    setSum('sum-civ', summary.civSummary);
    setSum('sum-alchemy', summary.alchemySummary);
    setSum('sum-sports', summary.sportsSummary);
    setSum('sum-ocean', summary.oceanSummary);
    setSum('sum-world3d', summary.world3dSummary);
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

    const fpListEl = document.getElementById('growth-footprints-list');
    if (fpListEl && typeof Profile.getGrowthProfile === 'function') {
      const growth = Profile.getGrowthProfile(storage);
      fpListEl.innerHTML = growth.gameFootprints.map(g => `
        <div class="footprint-card${g.played ? ' is-played' : ''}">
          <div>
            <strong>${g.icon} ${escapeHtml(g.name)}</strong>
            <small>${g.total > 0 ? `已答 ${g.total} 题 · 首对率 ${g.firstTryRate ?? 0}%` : '暂未探索'}</small>
          </div>
          <strong>${g.masteryStars > 0 ? '★'.repeat(g.masteryStars) + '☆'.repeat(3 - g.masteryStars) : '☆☆☆'}</strong>
        </div>
      `).join('');
    }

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
    const firstTryText = summary.overallFirstTryRate === null ? '—' : `${summary.overallFirstTryRate}%`;
    document.getElementById('overview-daily-text').textContent =
      `今日有效答题 ${summary.dailyEffectiveTotal} / ${summary.dailyGoal} 题（首次答对 ${summary.dailyFirstTryCorrect} 题）`;
    document.getElementById('overview-daily-sub').textContent = (summary.goalReached
      ? '今日学习目标已达成，太棒了！'
      : `再答 ${Math.max(0, summary.dailyGoal - summary.dailyTotal)} 题就能完成今日目标。`) +
      ` · 累计首次正确率 ${firstTryText} · 到期复习 ${summary.dueWrongCount} 题`;
    const goalSelect = document.getElementById('daily-goal-select');
    if (Array.from(goalSelect.options).some(opt => Number(opt.value) === summary.dailyGoal)) {
      goalSelect.value = String(summary.dailyGoal);
    }

    const statsEl = document.getElementById('subject-stats-list');
    const ringsEl = document.getElementById('parent-subject-rings');
    const diffMap = typeof Profile.getAdaptiveDifficulty === 'function'
      ? Profile.getAdaptiveDifficulty(storage)
      : {};
    const ringColors = { chinese: '#1fc79a', math: '#ff6b4a', english: '#38a8ff', science: '#7c5cff' };
    if (ringsEl) {
      ringsEl.innerHTML = summary.subjects.map(s => {
        const pct = s.firstTryRate === null ? 0 : Math.max(0, Math.min(100, s.firstTryRate));
        const r = 27;
        const circ = 2 * Math.PI * r;
        const dash = ((pct / 100) * circ).toFixed(1);
        const col = ringColors[s.id] || '#5b50e6';
        return `
          <div class="ring-card">
            <svg width="72" height="72" viewBox="0 0 72 72" aria-label="${escapeHtml(s.label)} 首次正确率 ${s.firstTryRate === null ? '暂无' : pct + '%'}">
              <circle cx="36" cy="36" r="${r}" fill="none" stroke="#eef1f8" stroke-width="7"/>
              <circle cx="36" cy="36" r="${r}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round"
                stroke-dasharray="${dash} ${circ.toFixed(1)}" transform="rotate(-90 36 36)"/>
              <text x="36" y="40" text-anchor="middle" font-size="13" font-weight="900" fill="#1d2747">${s.firstTryRate === null ? '—' : pct + '%'}</text>
            </svg>
            <strong>${escapeHtml(s.label)}</strong>
            <small>${s.effectiveTotal > 0 ? `有效 ${s.effectiveTotal} 题` : '暂无实测'}</small>
          </div>
        `;
      }).join('');
    }
    statsEl.innerHTML = summary.subjects.map(s => {
      const rateText = s.firstTryRate === null
        ? '暂未作答'
        : `首对 ${s.firstTryRate}% (${s.firstTryCorrect}/${s.firstTryTotal}) · 有效 ${s.effectiveTotal}题`;
      const width = s.firstTryRate === null ? 0 : s.firstTryRate;
      const diffLabel = diffMap[s.id] ? diffMap[s.id].label : '常规';
      return `
        <div class="subject-card">
          <div class="subject-card-head">
            <span>${escapeHtml(s.label)}<em class="diff-pill">难度：${escapeHtml(diffLabel)}</em></span>
            <span>${escapeHtml(rateText)}</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${width}%"></div></div>
        </div>
      `;
    }).join('');

    const weeklyBox = document.getElementById('weekly-report-box');
    if (weeklyBox && typeof Profile.getWeeklyReport === 'function') {
      const report = Profile.getWeeklyReport(storage);
      const maxDay = Math.max(summary.dailyGoal || 10, report.byDay.reduce((m, d) => Math.max(m, d.total), 0));
      const deltaFt = report.deltaFirstTryRate !== null
        ? ` (${report.deltaFirstTryRate >= 0 ? '+' : ''}${report.deltaFirstTryRate}%)`
        : '';
      const deltaTot = report.prevWeekTotal > 0
        ? ` (${report.deltaTotal >= 0 ? '+' : ''}${report.deltaTotal})`
        : '';
      const goalY = Math.round(108 - ((summary.dailyGoal || 20) / maxDay) * 86);
      const barsSvg = report.byDay.map((d, idx) => {
        const cx = 36 + idx * 68;
        const barH = d.total > 0 ? Math.max(8, Math.round((d.total / maxDay) * 86)) : 4;
        const y = 108 - barH;
        const fill = d.goalReached ? '#5b50e6' : (d.total > 0 ? '#7fb8ff' : '#e2e8f0');
        return `
          <g>
            <rect x="${cx - 16}" y="${y}" width="32" height="${barH}" rx="7" fill="${fill}"/>
            ${d.total > 0 ? `<text x="${cx}" y="${Math.max(14, y - 5)}" text-anchor="middle" font-size="11" font-weight="800" fill="#1d2747">${d.total}</text>` : ''}
            <text x="${cx}" y="126" text-anchor="middle" font-size="11" font-weight="700" fill="#5a6887">周${escapeHtml(d.label)}</text>
          </g>
        `;
      }).join('');
      weeklyBox.innerHTML = `
        <div class="weekly-metrics">
          <div class="weekly-metric"><small>学习天数</small><strong>${report.activeDays}/7 天</strong></div>
          <div class="weekly-metric"><small>有效答题</small><strong>${report.effectiveTotal} 题${escapeHtml(deltaTot)}</strong></div>
          <div class="weekly-metric"><small>首次正确率</small><strong>${report.firstTryRate !== null ? report.firstTryRate + '%' : '—'}${escapeHtml(deltaFt)}</strong></div>
          <div class="weekly-metric"><small>消灭错题</small><strong>${report.wrongCleared} 道</strong></div>
        </div>
        <div class="weekly-svg-wrap">
          <svg viewBox="0 0 480 134" width="100%" height="134" role="img" aria-label="近 7 天真实答题趋势柱状图">
            <line x1="12" y1="${goalY}" x2="468" y2="${goalY}" stroke="#1fc79a" stroke-width="1.6" stroke-dasharray="5 4"/>
            <text x="466" y="${Math.max(12, goalY - 4)}" text-anchor="end" font-size="10" font-weight="800" fill="#0f6853">每日目标 ${summary.dailyGoal}题</text>
            ${barsSvg}
          </svg>
        </div>
        <div class="weekly-notes">
          ${report.highlights.map(h => `<div>• ${escapeHtml(h)}</div>`).join('')}
          ${report.suggestions.map(s => `<div>• ${escapeHtml(s)}</div>`).join('')}
        </div>
      `;
    }

    // V11.9 家长学习驾驶舱（14天趋势 / 反复错误 / 遗忘预警 / 游戏效率 / 下周建议）
    const cockpitBox = document.getElementById('parent-cockpit-box');
    if (cockpitBox && typeof Profile.getParentCockpit === 'function') {
      const ck = Profile.getParentCockpit(storage);
      const pts = ck.masteryTrend14d;
      const trendDots = pts.map((d, i) => {
        const x = 18 + i * 33;
        const rate = d.firstTryRate !== null ? d.firstTryRate : 0;
        const y = d.firstTryRate !== null ? (92 - Math.round((rate / 100) * 74)) : 92;
        return `<g>
          <rect x="${x - 8}" y="${d.effectiveTotal ? Math.max(20, 92 - Math.min(70, d.effectiveTotal * 5)) : 88}" width="16" height="${d.effectiveTotal ? Math.min(70, d.effectiveTotal * 5) : 4}" rx="4" fill="${d.effectiveTotal ? '#dbeafe' : '#f1f5f9'}"/>
          ${d.firstTryRate !== null ? `<circle cx="${x}" cy="${y}" r="4.5" fill="${rate >= 80 ? '#16a34a' : (rate >= 60 ? '#f59e0b' : '#ef4444')}"/>` : ''}
          <text x="${x}" y="108" text-anchor="middle" font-size="9" fill="#64748b">${escapeHtml(d.shortDate.slice(3))}</text>
        </g>`;
      }).join('');
      const repHtml = ck.repeatedErrors.length
        ? ck.repeatedErrors.slice(0, 4).map(r => `<div style="font-size:12px;padding:4px 0;border-bottom:1px dashed #e2e8f0"><b>[${escapeHtml(r.subjectLabel)}·${escapeHtml(r.tag)}]</b> 错 ${r.wrongCount} 次 · ${escapeHtml(r.reason)}</div>`).join('')
        : '<div class="sub-note">暂无反复错误，继续保持！</div>';
      const forgHtml = ck.forgettingRisks.length
        ? ck.forgettingRisks.slice(0, 4).map(f => `<div style="font-size:12px;padding:4px 0;border-bottom:1px dashed #e2e8f0"><b>[${escapeHtml(f.subjectLabel)}·${escapeHtml(f.tag)}]</b> ${escapeHtml(f.riskLabel)}</div>`).join('')
        : '<div class="sub-note">当前无遗忘风险错题！</div>';
      const effHtml = ck.gameEfficiency.length
        ? ck.gameEfficiency.slice(0, 5).map(g => `<div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;border-bottom:1px dashed #e2e8f0"><span><b>${escapeHtml(g.gameName)}</b>（有效 ${g.effectiveTotal} 题）</span><span>首答 ${g.firstTryRate}%${g.avgResponseSec !== null ? ` · ${g.avgResponseSec}s` : ''} · 效率 <b>${g.efficiencyScore}</b></span></div>`).join('')
        : '<div class="sub-note">完成任意玩法答题后自动统计各游戏学习效率。</div>';
      const nextHtml = ck.nextWeekRecommendations.map(rec =>
        `<div style="font-size:12px;padding:5px 0"><strong>• ${escapeHtml(rec.title)}</strong>：${escapeHtml(rec.detail)}</div>`
      ).join('');

      cockpitBox.innerHTML = `
        <div class="weekly-metrics">
          <div class="weekly-metric"><small>总首答正确率</small><strong>${ck.overallFirstTryRate !== null ? ck.overallFirstTryRate + '%' : '—'}</strong></div>
          <div class="weekly-metric"><small>反复错题</small><strong>${ck.repeatedErrors.length} 道</strong></div>
          <div class="weekly-metric"><small>高遗忘风险</small><strong>${ck.highRiskCount} 道</strong></div>
          <div class="weekly-metric"><small>到期复习</small><strong>${ck.dueWrongCount} 道</strong></div>
        </div>
        <div class="weekly-svg-wrap" style="margin:8px 0">
          <svg viewBox="0 0 480 116" width="100%" height="116" role="img" aria-label="近14天掌握趋势与首答率">
            ${trendDots}
          </svg>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-top:8px">
          <div class="list-card"><strong>🔁 反复错误</strong>${repHtml}</div>
          <div class="list-card"><strong>⏰ 遗忘预警</strong>${forgHtml}</div>
          <div class="list-card"><strong>📊 各游戏学习效率</strong>${effHtml}</div>
          <div class="list-card"><strong>🧭 下周学习建议</strong>${nextHtml}</div>
        </div>
      `;
    }

    const weakEl = document.getElementById('weak-tags-list');
    const weakPoints = typeof Profile.getWeakKnowledgePoints === 'function'
      ? Profile.getWeakKnowledgePoints(storage).filter(w => w.masteryLevel !== 'mastered').slice(0, 6)
      : summary.weakTags;
    if (weakPoints.length === 0) {
      weakEl.innerHTML = '<span class="sub-note">目前还没有明显薄弱标签，继续保持！</span>';
    } else {
      weakEl.innerHTML = weakPoints.map(t => {
        const trendText = t.recentTrend === 'up' ? ' · ↗ 进步中' : t.recentTrend === 'down' ? ' · ↘ 需关注' : '';
        const wrongText = t.wrongInPool > 0 ? ` · 错题本 ${t.wrongInPool} 道` : '';
        return `
          <div class="weak-card${t.masteryLevel === 'improving' ? ' is-improving' : ''}">
            <div class="weak-card-main">
              <strong><span class="weak-badge">${escapeHtml(t.masteryLabel || '重点突破')}</span>${escapeHtml(t.subjectLabel)} · ${escapeHtml(t.tag)}</strong>
              <small>首次正确率 ${t.firstTryRate ?? t.rate}%（${t.firstTryCorrect ?? t.correct}/${t.firstTryTotal ?? t.total}）${wrongText}${trendText}</small>
            </div>
            <div class="wrong-actions">
              <a class="mini-btn" href="${escapeHtml(t.recommendedHref || `games/meteor-quiz/?subject=${t.subject}`)}" style="text-decoration:none;border:2px solid #202b4c;background:#ffce53;color:#202b4c;display:inline-flex;align-items:center">🎯 专项练题</a>
              <button type="button" class="mini-btn" data-ai-weak-subject="${escapeHtml(t.subject)}" data-ai-weak-topic="${escapeHtml(t.tag)}">🤖 AI 变式</button>
            </div>
          </div>
        `;
      }).join('');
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
      const nowMs = Date.now();
      wrongEl.innerHTML = wrongPool.map(w => {
        const subjectLabel = Profile.SUBJECT_LABELS[w.subject] || w.subject;
        const sourceLabel = GAME_LABELS[w.sourceGame] || '跨游戏';
        const correctOpt = w.options && w.options[w.answer] ? w.options[w.answer] : '';
        const srs = typeof Profile.formatSrsStatus === 'function'
          ? Profile.formatSrsStatus(w, nowMs)
          : { stage: w.reviewStage || 0, totalStages: 5, badge: (Number(w.nextReviewAt) || 0) <= nowMs ? '⏰ 待复习' : '📅 间隔复习中' };
        return `
          <div class="list-card">
            <div class="list-card-head">
              <span class="list-card-meta">${escapeHtml(subjectLabel)} · ${escapeHtml(w.tag || '巩固')} · 来自${escapeHtml(sourceLabel)} · 错 ${w.wrongCount} 次 · 记忆第 ${srs.stage}/${srs.totalStages} 阶 · ${escapeHtml(srs.badge)}</span>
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

  function ensureAIEngineLoaded() {
    if (window.PlayLearnAI) {
      AIEngine = window.PlayLearnAI;
      return Promise.resolve(AIEngine);
    }
    if (Perf && typeof Perf.loadModuleOnce === 'function') {
      return Perf.loadModuleOnce('shared/ai-engine.js').then(() => {
        AIEngine = window.PlayLearnAI || null;
        return AIEngine;
      });
    }
    return Promise.resolve(null);
  }

  function openParentCenterDirect(tabName) {
    renderParentCenter();
    setStatus(parentStatusEl, '', false);
    setStatus(packStatusEl, '', false);
    if (tabName) switchTab(tabName);
    parentDialog.showModal();
    if (!AIEngine) {
      ensureAIEngineLoaded().then(loaded => {
        if (loaded && parentDialog.open) renderAiConfigPanel();
      });
    }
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
    const photoPanel = document.getElementById('panel-photo');
    if (photoPanel) photoPanel.hidden = tabName !== 'photo';
    const devicesPanel = document.getElementById('panel-devices');
    if (devicesPanel) devicesPanel.hidden = tabName !== 'devices';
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
        setStatus(profileStatusEl, '已切换小玩家档案！年级题库、游戏存档与打卡进度已独立切换。', false);
      } else {
        setStatus(profileStatusEl, res.error || '切换档案失败', true);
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
    const targetVal = e.target.checked;
    const enabled = Profile.setParentLockEnabled(storage, targetVal);
    if (enabled !== targetVal) {
      e.target.checked = enabled;
      setStatus(parentStatusEl, Profile.getLastSaveError() || '保存家长锁设置失败。', true);
      return;
    }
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
  const meOpenParentBtn = document.getElementById('me-open-parent-btn');
  if (meOpenParentBtn) meOpenParentBtn.addEventListener('click', () => openParentCenter('overview'));
  const openPhotoBtn = document.getElementById('open-photo-btn');
  if (openPhotoBtn) openPhotoBtn.addEventListener('click', () => openParentCenter('photo'));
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
    const ok = Profile.setDailyGoal(storage, Number(e.target.value));
    if (!ok) {
      setStatus(parentStatusEl, Profile.getLastSaveError() || '保存每日目标失败。', true);
    }
    renderParentCenter();
    refreshHallStrip();
  });

  // 错题本标记已掌握 / 题库删除
  document.getElementById('wrong-pool-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-master-id]');
    if (!btn) return;
    const ok = Profile.markWrongMastered(storage, btn.dataset.masterId);
    if (!ok) {
      setStatus(parentStatusEl, Profile.getLastSaveError() || '标记已掌握失败，请重试。', true);
    }
    renderParentCenter();
    refreshHallStrip();
  });

  document.getElementById('custom-q-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-remove-q]');
    if (!btn) return;
    const ok = Profile.removeCustomQuestion(storage, btn.dataset.removeQ);
    renderParentCenter();
    refreshHallStrip();
    setStatus(parentStatusEl, ok ? '已删除该题目。' : (Profile.getLastSaveError() || '删除题目失败。'), !ok);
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
      const ok = Profile.deleteCustomPack(storage, delBtn.dataset.deletePack);
      renderParentCenter();
      refreshHallStrip();
      setStatus(packStatusEl, ok ? '已删除该自定义题库包。' : (Profile.getLastSaveError() || '删除题库包失败。'), !ok);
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

  // 复制 & 打印每周学习报告
  const copyWeeklyBtn = document.getElementById('copy-weekly-btn');
  if (copyWeeklyBtn) {
    copyWeeklyBtn.addEventListener('click', async () => {
      if (typeof Profile.getWeeklyReport !== 'function') return;
      const report = Profile.getWeeklyReport(storage);
      let copied = false;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(report.textSummary);
          copied = true;
        } catch (_) {}
      }
      setStatus(parentStatusEl, copied ? '📋 已复制本周学习报告，可直接发到家庭群！' : report.textSummary, false);
    });
  }
  const printWeeklyBtn = document.getElementById('print-weekly-btn');
  if (printWeeklyBtn) {
    printWeeklyBtn.addEventListener('click', () => {
      if (typeof Profile.getWeeklyReport !== 'function') return;
      const report = Profile.getWeeklyReport(storage);
      const sheet = document.getElementById('print-wrong-sheet');
      sheet.innerHTML = `
        <h1>PlayLearn 玩学园 · 每周学习报告（${escapeHtml(report.profileName)}）</h1>
        <p class="print-meta">统计周期：${report.startDate} ~ ${report.endDate} · 学习 ${report.activeDays}/7 天 · 达标 ${report.checkInDays} 天</p>
        <p><b>有效答题：</b>${report.effectiveTotal} 题　｜　<b>首次正确率：</b>${report.firstTryRate !== null ? report.firstTryRate + '%' : '暂无'}　｜　<b>消灭错题：</b>${report.wrongCleared} 道</p>
        <p><b>各科表现：</b>${report.bySubject.map(s => `${s.label} ${s.firstTryRate !== null ? s.firstTryRate + '% (' + s.firstTryCorrect + '/' + s.firstTryTotal + ')' : '未练'}`).join('　·　')}</p>
        <h3>本周亮点</h3>
        ${report.highlights.map(h => `<p>• ${escapeHtml(h)}</p>`).join('')}
        <h3>薄弱点与家长建议</h3>
        ${report.suggestions.map(s => `<p>• ${escapeHtml(s)}</p>`).join('')}
      `;
      window.print();
    });
  }

  // 薄弱知识点一键跳转 AI 变式巩固
  document.getElementById('weak-tags-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-ai-weak-subject]');
    if (!btn) return;
    const subj = btn.dataset.aiWeakSubject;
    const topic = btn.dataset.aiWeakTopic;
    switchTab('questions');
    const subjEl = document.getElementById('ai-subject');
    const topicEl = document.getElementById('ai-topic');
    if (subjEl) subjEl.value = subj;
    if (topicEl) topicEl.value = topic;
    setStatus(parentStatusEl, `已为你填好薄弱知识点「${topic}」，点「⚡ 立即 AI 生成题库包」或「📋 免 Key 复制指令」即可巩固！`, false);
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
    const visionModelEl = document.getElementById('ai-vision-model');
    const keyEl = document.getElementById('ai-api-key');
    const autoEl = document.getElementById('ai-auto-refill');
    const badgeEl = document.getElementById('ai-cache-badge');
    if (providerEl) providerEl.value = cfg.provider;
    if (urlEl) urlEl.value = cfg.baseUrl;
    if (modelEl) modelEl.value = cfg.model;
    if (visionModelEl) visionModelEl.value = cfg.visionModel || '';
    if (keyEl) keyEl.value = cfg.apiKey;
    if (autoEl) autoEl.checked = cfg.autoRefill;
    if (badgeEl) {
      const cached = AIEngine.getCachedQuestions(storage).length;
      const ready = AIEngine.isConfigured(storage, cfg);
      badgeEl.textContent = ready
        ? `已连接 ${cfg.model} · 缓存 ${cached} 题`
        : `未配置 API · 缓存 ${cached} 题`;
    }
    const photoStatusPill = document.getElementById('photo-vision-status');
    if (photoStatusPill && typeof AIEngine.checkVisionSupport === 'function') {
      const vs = AIEngine.checkVisionSupport(storage, cfg);
      photoStatusPill.textContent = vs.supported ? `✅ ${vs.reason}` : `⚠️ ${vs.code === 'vision-unsupported' ? '当前模型不支持识图' : '未配置识图模型'}`;
    }
    const photoGradeEl = document.getElementById('photo-grade');
    const aiGradeEl = document.getElementById('ai-grade');
    if (photoGradeEl && aiGradeEl) photoGradeEl.value = aiGradeEl.value;
  }

  function readAiFormConfig() {
    const visionEl = document.getElementById('ai-vision-model');
    return {
      provider: document.getElementById('ai-provider').value,
      baseUrl: document.getElementById('ai-base-url').value.trim(),
      model: document.getElementById('ai-model').value.trim(),
      visionModel: visionEl ? visionEl.value.trim() : '',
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
      const visionEl = document.getElementById('ai-vision-model');
      if (visionEl) visionEl.value = preset.visionModel || '';
      setStatus(aiConfigStatusEl, `已切换预设：${preset.name}（${preset.note}）`, false);
    }
  });

  document.getElementById('ai-save-cfg-btn').addEventListener('click', () => {
    if (!AIEngine) return;
    const saved = AIEngine.saveConfig(storage, readAiFormConfig());
    renderAiConfigPanel();
    if (saved.saveOk === false) {
      setStatus(aiConfigStatusEl, `❌ ${saved.saveError || '保存 AI 配置失败'}`, true);
      return;
    }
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

  let pendingAiReview = null;

  function renderAiReviewPanel() {
    const panel = document.getElementById('ai-review-panel');
    const listEl = document.getElementById('ai-review-list');
    const sumEl = document.getElementById('ai-review-summary');
    if (!panel || !listEl || !sumEl) return;
    if (!pendingAiReview || pendingAiReview.questions.length === 0) {
      panel.hidden = true;
      return;
    }
    const qr = pendingAiReview.qualityReport || {};
    const rejectText = qr.rejectedCount > 0
      ? ` · 自动拦截 ${qr.rejectedCount} 题（${(qr.reasons || []).join('，')}）`
      : ' · 全部通过自动验算';
    sumEl.textContent = `🛡️ 待审核 ${pendingAiReview.questions.length} 题${rejectText}`;
    listEl.innerHTML = pendingAiReview.questions.map((q, idx) => `
      <div class="list-card">
        <div class="list-card-head">
          <span class="list-card-meta">${escapeHtml(Profile.SUBJECT_LABELS[q.subject] || q.subject)} · ${escapeHtml(q.tag || 'AI出题')}</span>
          <button type="button" class="mini-btn" data-drop-ai-idx="${idx}">✕ 剔除</button>
        </div>
        <div class="list-card-prompt">${escapeHtml(q.prompt)}</div>
        <div class="list-card-ans">答案：${escapeHtml(q.options[q.answer])}（干扰项：${escapeHtml(q.options.filter((_, i) => i !== q.answer).join(' / '))}）</div>
        <div class="list-card-exp">${escapeHtml(q.explain || '')}</div>
      </div>
    `).join('');
    panel.hidden = false;
  }

  function commitAiGeneratedPack(packTitle, questions, qualityReport) {
    AIEngine.appendCachedQuestions(storage, questions);
    const created = Profile.createCustomPack(storage, {
      name: packTitle,
      questions
    });
    if (window.PlayLearnAudio) window.PlayLearnAudio.play('win');
    renderParentCenter();
    refreshHallStrip();
    const rejectInfo = qualityReport && qualityReport.rejectedCount > 0
      ? `（质量门禁自动拦截 ${qualityReport.rejectedCount} 道问题题）`
      : '';
    setStatus(
      parentStatusEl,
      created.ok
        ? `🎉 AI 题库包「${created.pack.name}」（共 ${questions.length} 题）已启用${rejectInfo}！`
        : `🎉 已将 ${questions.length} 道新题加入 AI 实时缓存${rejectInfo}！`,
      false
    );
  }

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
    setStatus(parentStatusEl, `🤖 正在调用 ${cfg.model} 生成 ${count} 道新题并执行质量校验，请稍候…`, false);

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

    const packTitle = (variantMode ? `AI错题变式·${grade}` : `AI·${grade}·${topicInput || '综合'}`).slice(0, 24);
    const reviewToggle = document.getElementById('ai-review-before-save');
    if (reviewToggle && reviewToggle.checked) {
      pendingAiReview = { packTitle, questions: res.questions.slice(), qualityReport: res.qualityReport };
      renderAiReviewPanel();
      setStatus(
        parentStatusEl,
        `🛡️ 已通过质量门禁 ${res.questions.length} 题${res.qualityReport && res.qualityReport.rejectedCount ? `（拦截 ${res.qualityReport.rejectedCount} 题）` : ''}，请在下方预览确认后入包。`,
        false
      );
      return;
    }

    commitAiGeneratedPack(packTitle, res.questions, res.qualityReport);
  }

  const aiReviewList = document.getElementById('ai-review-list');
  if (aiReviewList) {
    aiReviewList.addEventListener('click', e => {
      const btn = e.target.closest('[data-drop-ai-idx]');
      if (!btn || !pendingAiReview) return;
      const idx = Number(btn.dataset.dropAiIdx);
      if (idx >= 0 && idx < pendingAiReview.questions.length) {
        pendingAiReview.questions.splice(idx, 1);
        renderAiReviewPanel();
      }
    });
  }
  const aiReviewConfirm = document.getElementById('ai-review-confirm-btn');
  if (aiReviewConfirm) {
    aiReviewConfirm.addEventListener('click', () => {
      if (!pendingAiReview || pendingAiReview.questions.length === 0) return;
      const { packTitle, questions, qualityReport } = pendingAiReview;
      pendingAiReview = null;
      renderAiReviewPanel();
      commitAiGeneratedPack(packTitle, questions, qualityReport);
    });
  }
  const aiReviewCancel = document.getElementById('ai-review-cancel-btn');
  if (aiReviewCancel) {
    aiReviewCancel.addEventListener('click', () => {
      pendingAiReview = null;
      renderAiReviewPanel();
      setStatus(parentStatusEl, '已取消本次 AI 题目入包。', false);
    });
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
        renderProfileButton();
        renderGradeBar();
        refreshBackupSummary();
        refreshHallStrip();
        if (mode === 'questions-only') {
          setStatus(backupStatusEl, `导入完成：新增 ${res.addedQuestions} 道自定义题到当前档案，当前共 ${res.totalQuestions} 题。`, false);
        } else {
          const parts = [];
          if (res.restoredBlock) parts.push('方块学园');
          if (res.restoredIsland) parts.push('精灵岛冒险');
          if (res.restoredAutochess) parts.push('精灵自走棋');
          if (res.restoredMeteor) parts.push('知识流星雨');
          if (res.restoredWordDuel) parts.push('单词大战');
          if (res.restoredWordDictation) parts.push('单词听写训练');
          if (res.restoredTugOfWar) parts.push('亲子知识拔河');
          if (res.restoredProfiles > 1) parts.push(`${res.restoredProfiles} 个小玩家档案`);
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

  // ==================== V3.5 拍照生成题库（本地预览 + 隐私涂抹遮挡 + 明确确认上传 + 审核编辑入库） ====================
  const photoStatusEl = document.getElementById('photo-status');
  const photoCanvas = document.getElementById('photo-preview-canvas');
  const photoPreviewWrap = document.getElementById('photo-preview-wrap');
  const photoPreviewMeta = document.getElementById('photo-preview-meta');
  const photoPrivacyConfirm = document.getElementById('photo-privacy-confirm');
  const photoGenerateBtn = document.getElementById('photo-generate-btn');
  const photoMaskToggle = document.getElementById('photo-mask-toggle');
  const photoMaskReset = document.getElementById('photo-mask-reset');
  const photoClearBtn = document.getElementById('photo-clear-btn');
  const photoReviewPanel = document.getElementById('photo-review-panel');
  const photoReviewList = document.getElementById('photo-review-list');
  const photoReviewSummary = document.getElementById('photo-review-summary');
  const photoPackNameInput = document.getElementById('photo-pack-name');

  let photoLoadedImage = null;
  let photoHasImage = false;
  let photoMaskingEnabled = false;
  let photoDrawing = false;
  let pendingPhotoReview = null;

  function syncPhotoActionState() {
    if (photoMaskToggle) photoMaskToggle.disabled = !photoHasImage;
    if (photoMaskReset) photoMaskReset.disabled = !photoHasImage;
    if (photoClearBtn) photoClearBtn.disabled = !photoHasImage;
    if (photoGenerateBtn) {
      photoGenerateBtn.disabled = !(photoHasImage && photoPrivacyConfirm && photoPrivacyConfirm.checked);
    }
  }

  function drawPhotoToCanvas(img) {
    if (!photoCanvas || !img) return;
    const maxEdge = 1024;
    let w = img.naturalWidth || img.width || 640;
    let h = img.naturalHeight || img.height || 400;
    if (w > maxEdge || h > maxEdge) {
      const scale = maxEdge / Math.max(w, h);
      w = Math.round(w * scale);
      h = Math.round(h * scale);
    }
    photoCanvas.width = w;
    photoCanvas.height = h;
    const ctx = photoCanvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    if (photoPreviewWrap) photoPreviewWrap.hidden = false;
    if (photoPreviewMeta) {
      photoPreviewMeta.textContent = `本地预览尺寸：${w}×${h}px · 尚未上传（仅保存在浏览器内存中）`;
    }
  }

  function loadPhotoFile(file) {
    if (!file) return;
    if (!/^image\//i.test(file.type || '') && !/\.(png|jpe?g|webp)$/i.test(file.name || '')) {
      setStatus(photoStatusEl, '请选择有效的图片文件（JPG / PNG / WebP）。', true);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        photoLoadedImage = img;
        photoHasImage = true;
        photoMaskingEnabled = false;
        if (photoCanvas) photoCanvas.classList.remove('is-masking');
        if (photoMaskToggle) photoMaskToggle.textContent = '🖍️ 开启涂抹遮挡隐私';
        drawPhotoToCanvas(img);
        // 每次载入新照片都强制重置隐私确认勾选，确保必须明确确认后才上传
        if (photoPrivacyConfirm) photoPrivacyConfirm.checked = false;
        syncPhotoActionState();
        setStatus(photoStatusEl, '✅ 已完成本地预览（尚未上传）。请确认已遮挡姓名/学号等个人隐私，勾选下方确认后再点击上传识别。', false);
      };
      img.onerror = () => setStatus(photoStatusEl, '图片加载失败，请重新拍摄或换一张图片。', true);
      img.src = String(reader.result || '');
    };
    reader.onerror = () => setStatus(photoStatusEl, '读取图片失败，请重试。', true);
    reader.readAsDataURL(file);
  }

  const photoCameraInput = document.getElementById('photo-camera-input');
  const photoAlbumInput = document.getElementById('photo-album-input');
  if (photoCameraInput) {
    photoCameraInput.addEventListener('change', e => {
      loadPhotoFile(e.target.files && e.target.files[0]);
      e.target.value = '';
    });
  }
  if (photoAlbumInput) {
    photoAlbumInput.addEventListener('change', e => {
      loadPhotoFile(e.target.files && e.target.files[0]);
      e.target.value = '';
    });
  }

  if (photoCanvas) {
    const paintMask = e => {
      if (!photoMaskingEnabled || !photoDrawing) return;
      const rect = photoCanvas.getBoundingClientRect();
      const scaleX = photoCanvas.width / Math.max(1, rect.width);
      const scaleY = photoCanvas.height / Math.max(1, rect.height);
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;
      const ctx = photoCanvas.getContext('2d');
      ctx.fillStyle = '#202b4c';
      const brush = Math.max(18, Math.round(photoCanvas.width * 0.04));
      ctx.fillRect(x - brush / 2, y - brush / 2, brush, brush);
    };
    photoCanvas.addEventListener('pointerdown', e => {
      if (!photoMaskingEnabled) return;
      photoDrawing = true;
      photoCanvas.setPointerCapture && photoCanvas.setPointerCapture(e.pointerId);
      paintMask(e);
    });
    photoCanvas.addEventListener('pointermove', paintMask);
    photoCanvas.addEventListener('pointerup', () => { photoDrawing = false; });
    photoCanvas.addEventListener('pointercancel', () => { photoDrawing = false; });
  }

  if (photoMaskToggle) {
    photoMaskToggle.addEventListener('click', () => {
      photoMaskingEnabled = !photoMaskingEnabled;
      if (photoCanvas) photoCanvas.classList.toggle('is-masking', photoMaskingEnabled);
      photoMaskToggle.textContent = photoMaskingEnabled ? '✅ 涂抹中（手指/鼠标涂黑隐私）' : '🖍️ 开启涂抹遮挡隐私';
    });
  }
  if (photoMaskReset) {
    photoMaskReset.addEventListener('click', () => {
      if (photoLoadedImage) drawPhotoToCanvas(photoLoadedImage);
    });
  }
  if (photoClearBtn) {
    photoClearBtn.addEventListener('click', () => {
      photoLoadedImage = null;
      photoHasImage = false;
      photoMaskingEnabled = false;
      if (photoPreviewWrap) photoPreviewWrap.hidden = true;
      if (photoPrivacyConfirm) photoPrivacyConfirm.checked = false;
      syncPhotoActionState();
      setStatus(photoStatusEl, '已清除本地预览图片。', false);
    });
  }
  if (photoPrivacyConfirm) {
    photoPrivacyConfirm.addEventListener('change', syncPhotoActionState);
  }
  const photoGotoCfgBtn = document.getElementById('photo-goto-config-btn');
  if (photoGotoCfgBtn) {
    photoGotoCfgBtn.addEventListener('click', () => {
      switchTab('questions');
      const details = document.getElementById('ai-config-details');
      if (details) details.open = true;
      setStatus(parentStatusEl, '请在此配置支持识图的大模型（如通义千问 qwen-vl-plus / 智谱 glm-4v-flash / OpenAI gpt-4o-mini / Ollama qwen2.5vl:7b），保存后切回「📸 拍照出题」。', false);
    });
  }

  function renderPhotoReviewPanel() {
    if (!photoReviewPanel || !photoReviewList || !photoReviewSummary) return;
    if (!pendingPhotoReview || pendingPhotoReview.questions.length === 0) {
      photoReviewPanel.hidden = true;
      return;
    }
    const qr = pendingPhotoReview.qualityReport || {};
    const rejectText = qr.rejectedCount > 0
      ? ` · 质量门禁自动拦截 ${qr.rejectedCount} 题`
      : ' · 全部通过自动验算';
    photoReviewSummary.textContent = `🛡️ 待审核 ${pendingPhotoReview.questions.length} 题（可直接修改题干与选项后再入库）${rejectText}`;
    photoReviewList.innerHTML = pendingPhotoReview.questions.map((q, idx) => `
      <div class="photo-edit-card" data-photo-idx="${idx}">
        <div class="list-card-head">
          <strong>第 ${idx + 1} 题</strong>
          <button type="button" class="mini-btn" data-drop-photo-idx="${idx}">✕ 剔除</button>
        </div>
        <div class="photo-edit-grid">
          <select data-photo-field="subject" aria-label="学科">
            <option value="chinese"${q.subject === 'chinese' ? ' selected' : ''}>语文</option>
            <option value="math"${q.subject === 'math' ? ' selected' : ''}>数学</option>
            <option value="english"${q.subject === 'english' ? ' selected' : ''}>英语</option>
            <option value="science"${q.subject === 'science' ? ' selected' : ''}>科学</option>
          </select>
          <input type="text" data-photo-field="tag" value="${escapeHtml(q.tag || '拍照识图')}" placeholder="知识点标签">
        </div>
        <input type="text" data-photo-field="prompt" value="${escapeHtml(q.prompt)}" placeholder="题干">
        <div class="photo-edit-grid">
          ${(q.options || ['', '', '', '']).slice(0, 4).map((opt, oi) =>
            `<input type="text" data-photo-opt="${oi}" value="${escapeHtml(opt)}" placeholder="选项 ${oi + 1}${oi === q.answer ? '（正确答案）' : ''}">`
          ).join('')}
        </div>
        <div class="photo-edit-grid">
          <select data-photo-field="answer" aria-label="正确答案">
            ${[0, 1, 2, 3].map(oi => `<option value="${oi}"${q.answer === oi ? ' selected' : ''}>正确答案：选项 ${oi + 1}</option>`).join('')}
          </select>
          <input type="text" data-photo-field="explain" value="${escapeHtml(q.explain || '')}" placeholder="解题解析">
        </div>
      </div>
    `).join('');
    photoReviewPanel.hidden = false;
  }

  function readEditedPhotoQuestions() {
    if (!photoReviewList || !pendingPhotoReview) return [];
    const cards = Array.from(photoReviewList.querySelectorAll('.photo-edit-card'));
    return cards.map(card => {
      const subject = card.querySelector('[data-photo-field="subject"]').value;
      const tag = card.querySelector('[data-photo-field="tag"]').value.trim() || '拍照识图';
      const prompt = card.querySelector('[data-photo-field="prompt"]').value.trim();
      const options = [0, 1, 2, 3].map(i => card.querySelector(`[data-photo-opt="${i}"]`).value.trim());
      const answer = Number(card.querySelector('[data-photo-field="answer"]').value) || 0;
      const explain = card.querySelector('[data-photo-field="explain"]').value.trim() || '拍照识图巩固题，答对真棒！';
      return { subject, tag, prompt, options, answer, explain };
    });
  }

  if (photoReviewList) {
    photoReviewList.addEventListener('click', e => {
      const dropBtn = e.target.closest('[data-drop-photo-idx]');
      if (!dropBtn || !pendingPhotoReview) return;
      const edited = readEditedPhotoQuestions();
      const idx = Number(dropBtn.dataset.dropPhotoIdx);
      if (idx >= 0 && idx < edited.length) {
        edited.splice(idx, 1);
        pendingPhotoReview.questions = edited;
        renderPhotoReviewPanel();
      }
    });
  }

  if (photoGenerateBtn) {
    photoGenerateBtn.addEventListener('click', async () => {
      if (!AIEngine || typeof AIEngine.generateQuestionsFromPhoto !== 'function') return;
      if (!photoHasImage || !photoCanvas) {
        setStatus(photoStatusEl, '请先拍照或从相册选择图片。', true);
        return;
      }
      if (!photoPrivacyConfirm || !photoPrivacyConfirm.checked) {
        setStatus(photoStatusEl, '请先勾选隐私确认框后再上传识别。', true);
        return;
      }
      const cfg = AIEngine.loadConfig(storage);
      const support = AIEngine.checkVisionSupport(storage, cfg);
      if (!support.supported) {
        setStatus(photoStatusEl, `⚠️ ${support.reason}`, true);
        return;
      }

      photoGenerateBtn.disabled = true;
      photoGenerateBtn.textContent = '🔍 识图与质量校验中…';
      setStatus(photoStatusEl, `正在上传至已配置模型「${support.model}」识别并生成练习题…`, false);

      const imageDataUrl = photoCanvas.toDataURL('image/jpeg', 0.86);
      const sourceType = document.getElementById('photo-source-type').value;
      const grade = document.getElementById('photo-grade').value;
      const subject = document.getElementById('photo-subject').value;
      const count = Number(document.getElementById('photo-count').value) || 5;
      const note = document.getElementById('photo-note').value.trim();

      const res = await AIEngine.generateQuestionsFromPhoto({
        storage,
        config: cfg,
        imageDataUrl,
        confirmedUpload: true,
        sourceType,
        grade,
        subject,
        count,
        note,
        existingPrompts: Profile.getCustomQuestions(storage).slice(-20).map(q => q.prompt)
      });

      photoGenerateBtn.textContent = '🚀 确认上传并识图生成题目';
      syncPhotoActionState();

      if (!res.ok) {
        setStatus(photoStatusEl, `❌ 识图生成失败：${res.error}`, true);
        return;
      }

      const typeLabel = sourceType === 'wrong' ? '拍照错题' : (sourceType === 'paper' ? '拍照试卷' : '拍照课本');
      pendingPhotoReview = {
        questions: res.questions.slice(),
        qualityReport: res.qualityReport
      };
      if (photoPackNameInput) {
        photoPackNameInput.value = `${typeLabel}·${grade}`.slice(0, 24);
      }
      renderPhotoReviewPanel();
      setStatus(photoStatusEl, `🎉 已识别并生成 ${res.questions.length} 道题（模型：${res.model}），请在下方核对编辑后点击「✅ 确认入库并启用」。`, false);
    });
  }

  const photoSaveBtn = document.getElementById('photo-save-btn');
  if (photoSaveBtn) {
    photoSaveBtn.addEventListener('click', () => {
      if (!pendingPhotoReview) return;
      const edited = readEditedPhotoQuestions();
      const audited = AIEngine && typeof AIEngine.auditQuestionBatch === 'function'
        ? AIEngine.auditQuestionBatch(edited, {})
        : { accepted: edited, rejected: [] };
      if (audited.accepted.length === 0) {
        const reason = audited.rejected && audited.rejected[0] ? audited.rejected[0].reason : '题目格式不完整';
        setStatus(photoStatusEl, `入库校验未通过：${reason}，请修正后重试。`, true);
        return;
      }
      const packName = (photoPackNameInput && photoPackNameInput.value.trim()) || '拍照生成题库';
      const created = Profile.createCustomPack(storage, {
        name: packName,
        desc: '拍照识图审核入库',
        questions: audited.accepted
      });
      if (!created.ok) {
        setStatus(photoStatusEl, `入库失败：${created.error}`, true);
        return;
      }
      pendingPhotoReview = null;
      renderPhotoReviewPanel();
      if (window.PlayLearnAudio) window.PlayLearnAudio.play('victory');
      renderParentCenter();
      refreshHallStrip();
      const skipNote = audited.rejected.length > 0 ? `（跳过 ${audited.rejected.length} 道不合规题）` : '';
      setStatus(photoStatusEl, `✅ 已成功入库并启用「${created.pack.name}」（共 ${created.count} 题）${skipNote}！全站游戏即可抽到！`, false);
    });
  }

  const photoCancelBtn = document.getElementById('photo-cancel-btn');
  if (photoCancelBtn) {
    photoCancelBtn.addEventListener('click', () => {
      pendingPhotoReview = null;
      renderPhotoReviewPanel();
      setStatus(photoStatusEl, '已取消本次拍照题目入库。', false);
    });
  }

  // 初始化大厅玩家按钮、年级条与状态条
  if (window.PlayLearnUI && typeof window.PlayLearnUI.bindMotionButton === 'function') {
    window.PlayLearnUI.bindMotionButton(document.getElementById('btn-motion'));
  }

  // V5.9 & V10.2 分类筛选、三端智能筛选与玩家独立收藏交互
  const catTabsEl = document.getElementById('category-tabs');
  if (catTabsEl) {
    catTabsEl.addEventListener('click', e => {
      const btn = e.target.closest('[data-cat-tab]');
      if (!btn) return;
      activeCategory = btn.dataset.catTab || 'all';
      activeDeviceFilter = 'none';
      if (window.PlayLearnAudio) window.PlayLearnAudio.play('click');
      renderCategoriesAndFavorites();
    });
  }

  const devFilterBarEl = document.getElementById('device-filter-bar');
  if (devFilterBarEl) {
    devFilterBarEl.addEventListener('click', e => {
      const btn = e.target.closest('[data-dev-filter]');
      if (!btn) return;
      const fid = btn.dataset.devFilter;
      activeDeviceFilter = activeDeviceFilter === fid ? 'none' : fid;
      if (activeDeviceFilter !== 'none') activeCategory = 'all';
      if (window.PlayLearnAudio) window.PlayLearnAudio.play('click');
      renderCategoriesAndFavorites();
    });
  }

  // V10.1 三端设备切换与自动恢复
  const deviceChip = document.getElementById('device-mode-chip');
  if (deviceChip && Device) {
    deviceChip.addEventListener('click', () => {
      const order = ['phone', 'ipad', 'desktop'];
      const cur = Device.getDeviceState(storage).mode;
      const next = order[(order.indexOf(cur) + 1) % order.length];
      Device.setManualMode(storage, next);
      if (window.PlayLearnAudio) window.PlayLearnAudio.play('click');
      renderDesktopDashboard();
    });
  }

  document.addEventListener('click', e => {
    const devBtn = e.target.closest('[data-set-device]');
    if (devBtn && Device) {
      const target = devBtn.dataset.setDevice;
      if (target === 'auto') Device.restoreAutoMode(storage);
      else Device.setManualMode(storage, target);
      if (window.PlayLearnAudio) window.PlayLearnAudio.play('click');
      renderDesktopDashboard();
      return;
    }

    const centerBtn = e.target.closest('[data-center-action]');
    if (centerBtn) {
      const act = centerBtn.dataset.centerAction;
      if (act === 'games') {
        e.preventDefault();
        activeDeviceFilter = 'device-rec';
        activeCategory = 'all';
        switchConsoleTab('games');
        renderCategoriesAndFavorites();
        return;
      }
      if (act === 'home') {
        e.preventDefault();
        switchConsoleTab('me');
        return;
      }
    }

    if (e.target.closest('#btn-start-phone-daily')) {
      const qs = buildDailySeedQuestions();
      dailyRun = { questions: qs, idx: 0, score: 0, rewardGranted: false };
      renderPhoneDailyStage();
      return;
    }

    const dailyOpt = e.target.closest('[data-daily-opt]');
    if (dailyOpt && dailyRun) {
      const q = dailyRun.questions[dailyRun.idx];
      if (!q) return;
      const ok = Number(dailyOpt.dataset.dailyOpt) === q.answer;
      if (ok) dailyRun.score += 1;
      Profile.recordAnswer(storage, { game: 'phone-daily', question: q, isCorrect: ok });
      if (window.PlayLearnAudio) window.PlayLearnAudio.play(ok ? 'reward' : 'wrong');
      dailyRun.idx += 1;
      if (dailyRun.idx >= dailyRun.questions.length && typeof Profile.recordPhoneDailyChallenge === 'function') {
        const res = Profile.recordPhoneDailyChallenge(storage, { score: dailyRun.score, total: dailyRun.questions.length });
        dailyRun.rewardGranted = Boolean(res && res.rewardGranted);
        refreshHallStrip();
      }
      renderPhoneDailyStage();
      return;
    }

    if (e.target.closest('#btn-quick-start')) {
      const quickPool = Device
        ? Device.listGameMeta().filter(m => m.phoneFriendly && m.durationMin <= 5 && m.offline)
        : [{ id: 'meteor-quiz', name: '知识流星雨', href: 'games/meteor-quiz/' }];
      const chosen = quickPool[Math.floor(Math.random() * quickPool.length)] || quickPool[0];
      if (chosen) {
        Profile.recordLastPlayed(storage, { id: chosen.id, name: chosen.name, href: chosen.href });
        window.location.href = chosen.href;
      }
      return;
    }

    if (e.target.closest('#btn-onehand-toggle') && Controls) {
      const order = ['off', 'right', 'left'];
      const cur = Controls.getOneHandMode(storage);
      const next = order[(order.indexOf(cur) + 1) % order.length];
      Controls.setOneHandMode(storage, next);
      renderPhoneLightCenter();
      renderMePreferences();
      return;
    }

    const clearCpBtn = e.target.closest('[data-clear-cp]');
    if (clearCpBtn && typeof Profile.clearCheckpoint === 'function') {
      Profile.clearCheckpoint(storage, clearCpBtn.dataset.clearCp);
      renderPhoneLightCenter();
      return;
    }

    const interestBtn = e.target.closest('[data-interest-id]');
    if (interestBtn && typeof Profile.setInterests === 'function') {
      const id = interestBtn.dataset.interestId;
      const cur = new Set(Profile.getInterests(storage));
      if (cur.has(id)) cur.delete(id);
      else cur.add(id);
      Profile.setInterests(storage, Array.from(cur));
      if (window.PlayLearnAudio) window.PlayLearnAudio.play('click');
      renderDesktopDashboard();
      return;
    }
  });

  const perfSelect = document.getElementById('perf-quality-select');
  if (perfSelect && Perf) {
    perfSelect.addEventListener('change', () => {
      Perf.setQuality(storage, perfSelect.value);
      renderMePreferences();
    });
  }

  const meOneHandSelect = document.getElementById('me-onehand-select');
  if (meOneHandSelect && Controls) {
    meOneHandSelect.addEventListener('change', () => {
      Controls.setOneHandMode(storage, meOneHandSelect.value);
      renderPhoneLightCenter();
    });
  }

  const meAgeSelect = document.getElementById('me-age-select');
  if (meAgeSelect && typeof Profile.setAge === 'function') {
    meAgeSelect.addEventListener('change', () => {
      Profile.setAge(storage, meAgeSelect.value ? Number(meAgeSelect.value) : null);
      renderDesktopDashboard();
    });
  }

  window.addEventListener('playlearn:device-change', () => {
    renderDeviceModeUI();
    renderDesktopDashboard();
  });

  document.addEventListener('click', e => {
    const favBtn = e.target.closest('[data-fav-game]');
    if (favBtn) {
      e.preventDefault();
      e.stopPropagation();
      const gid = favBtn.dataset.favGame;
      const res = Profile.toggleFavorite(storage, gid);
      if (res.ok) {
        if (window.PlayLearnAudio) window.PlayLearnAudio.play(res.favorited ? 'reward' : 'click');
        if (window.PlayLearnUI) {
          window.PlayLearnUI.showToast(res.favorited ? '⭐ 已加入当前小玩家收藏夹！' : '已移出当前小玩家收藏夹', { icon: res.favorited ? '⭐' : '📌' });
        }
        renderDesktopDashboard();
      }
      return;
    }
    const launchLink = e.target.closest('[data-launch-game]');
    if (launchLink && typeof Profile.recordLastPlayed === 'function') {
      Profile.recordLastPlayed(storage, {
        id: launchLink.dataset.launchGame,
        name: launchLink.dataset.launchName || launchLink.dataset.launchGame,
        href: launchLink.getAttribute('href')
      });
    }
  });

  // 家长空间「设备与同步」面板快捷操作
  const parentOpenBackup = document.getElementById('parent-open-backup-btn');
  if (parentOpenBackup) {
    parentOpenBackup.addEventListener('click', () => {
      parentDialog.close();
      refreshBackupSummary();
      setStatus(backupStatusEl, '', false);
      fileInput.value = '';
      backupDialog.showModal();
    });
  }
  const parentOpenIos = document.getElementById('parent-open-ios-btn');
  if (parentOpenIos) {
    parentOpenIos.addEventListener('click', () => {
      parentDialog.close();
      const iosDlg = document.getElementById('ios-install-dialog');
      if (iosDlg) iosDlg.showModal();
    });
  }
  const parentToggleAudio = document.getElementById('parent-toggle-audio-btn');
  if (parentToggleAudio) {
    parentToggleAudio.addEventListener('click', () => {
      const btn = document.getElementById('btn-audio');
      if (btn) btn.click();
    });
  }
  const parentToggleMotion = document.getElementById('parent-toggle-motion-btn');
  if (parentToggleMotion) {
    parentToggleMotion.addEventListener('click', () => {
      const btn = document.getElementById('btn-motion');
      if (btn) btn.click();
    });
  }

  // V7.2 主机 4 导航切换与游戏库搜索
  document.addEventListener('click', e => {
    const tabTrigger = e.target.closest('[data-console-tab]');
    if (tabTrigger) {
      e.preventDefault();
      if (window.PlayLearnAudio) window.PlayLearnAudio.play('click');
      if (tabTrigger.id === 'btn-goto-all-games') {
        activeCategory = 'all';
        activeDeviceFilter = 'none';
        searchQuery = searchInput.value = '';
        searchClear.hidden = true;
        renderCategoriesAndFavorites();
      }
      switchConsoleTab(tabTrigger.dataset.consoleTab);
      return;
    }
  });

  const searchInput = document.getElementById('game-search-input');
  const searchClear = document.getElementById('game-search-clear');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value || '';
      if (searchQuery.trim()) {
        activeCategory = 'all';
        activeDeviceFilter = 'none';
      }
      if (searchClear) searchClear.hidden = !searchQuery;
      renderCategoriesAndFavorites();
    });
  }
  if (searchClear && searchInput) {
    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      searchQuery = '';
      searchClear.hidden = true;
      renderCategoriesAndFavorites();
      searchInput.focus();
    });
  }

  // V12.0 每日 15 分钟学习冒险与个性化冒险世界联动渲染
  let daCurrentQuestion = null;
  let daQuestionOpenedAt = 0;
  let daRecentIds = [];

  function renderDailyAdventureCard() {
    const host = document.getElementById('daily-adventure-card');
    const DA = window.PlayLearnDailyAdventure;
    if (!host || !DA) return;
    const snap = DA.getWorldLinkageSnapshot(storage);
    const adv = snap.adventure;
    const activePhase = DA.PHASES[Math.min(3, adv.phaseIndex)] || DA.PHASES[0];

    const phasePills = DA.PHASES.map((ph, idx) => {
      const pState = adv.phases[ph.id] || {};
      const done = Boolean(pState.done);
      const isCur = !adv.completed && idx === adv.phaseIndex;
      const prog = ph.id === 'reward' ? (done ? '已领' : '建议2m') : `${pState.answered || 0}/${ph.target}`;
      return `<span class="pl-pill ${done ? 'pl-pill-mint' : (isCur ? 'pl-pill-gold' : '')}" style="font-size:12px">${ph.icon} 建议${ph.minutes}m ${ph.title.split('·')[1].trim()} (${prog})</span>`;
    }).join('');

    let bodyHtml = '';
    if (adv.completed && adv.summary) {
      const s = adv.summary;
      bodyHtml = `
        <div style="padding:12px;border-radius:14px;background:#ecfdf5;border:1.5px solid #34d399;margin-top:8px">
          <strong>🌟 今日 15 分钟学习冒险已完成！</strong>
          <p style="margin:6px 0;font-size:13px">今日累计完成 <b>${s.totalAnswered}</b> 题，首答正确率 <b>${s.firstTryRate}%</b>；伙伴 <b>${escapeHtml(s.partnerName)}</b> +${s.spriteExp} 经验，家园获 +${s.homeCoins} 金币！</p>
          <p style="margin:4px 0 0;font-size:13px;color:#065f46;font-weight:700">👀 护眼提示：${escapeHtml(s.restMessage)}</p>
        </div>
      `;
    } else if (activePhase.id === 'reward') {
      bodyHtml = `
        <div style="padding:12px;border-radius:14px;background:#fffbeb;border:1.5px solid #f59e0b;margin-top:8px">
          <strong>🏡 最后 2 分钟 · 领取精灵成长与家园奖励</strong>
          <p style="margin:6px 0;font-size:13px">前三段挑战全部完成！点击下方按钮为出战精灵喂养 +35 经验、为家园领取 +45 金币与 +40 赛季积分，并生成今日学习总结！</p>
          <button type="button" class="pl-btn pl-btn-primary pl-btn-sm" id="btn-da-claim-reward">🎁 领取精灵/家园奖励并总结</button>
        </div>
      `;
    } else if (daCurrentQuestion) {
      bodyHtml = `
        <div style="padding:12px;border-radius:14px;background:#f8fafc;border:1.5px solid #cbd5e1;margin-top:8px">
          <div style="font-size:12px;font-weight:800;color:#5b50e6">${activePhase.icon} ${escapeHtml(activePhase.title)} · 知识点：${escapeHtml(daCurrentQuestion.tag || daCurrentQuestion.subject)}</div>
          <div style="font-size:15px;font-weight:800;margin:6px 0 8px">${escapeHtml(daCurrentQuestion.prompt)}</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:6px">
            ${(daCurrentQuestion.options || []).map((opt, idx) => `<button type="button" class="pl-btn pl-btn-sm" data-da-opt="${idx}">${String.fromCharCode(65 + idx)}. ${escapeHtml(opt)}</button>`).join('')}
          </div>
          <div id="da-answer-fb" class="sub-note" style="margin-top:6px"></div>
        </div>
      `;
    } else {
      bodyHtml = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px">
          <button type="button" class="pl-btn pl-btn-primary pl-btn-sm" id="btn-da-start">🚀 开始当前阶段：${escapeHtml(activePhase.title)}</button>
          <a class="pl-btn pl-btn-sm" href="study/#course">📘 教材章节 (${snap.campaign ? `${snap.campaign.clearedCount}/${snap.campaign.totalStages}` : '配置'})</a>
          <a class="pl-btn pl-btn-sm" href="games/weekly-challenge/">🏆 赛季 ${snap.seasonPoints}分</a>
          <a class="pl-btn pl-btn-sm" href="games/sprite-dex/">🐾 精灵 ${snap.spritesOwned}/60</a>
        </div>
      `;
    }

    const elapsedMin = Math.floor((adv.totalSeconds || 0) / 60);
    const elapsedSec = (adv.totalSeconds || 0) % 60;
    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <div>
          <span class="pl-pill pl-pill-purple">🌟 V12.0 个性化冒险世界</span>
          <strong style="margin-left:6px;font-size:16px">每日学习冒险（建议时长 15 分钟）</strong>
        </div>
        <small class="sub-note">实测已学 ${elapsedMin}分${elapsedSec}秒 · 精灵(${snap.spritesOwned}) · 家园(Lv.${snap.homeLevels}) · 成长(Lv.${snap.growth.level})</small>
      </div>
      <div class="sub-note" id="da-curriculum-scope" style="margin-top:4px">📘 教材范围：${escapeHtml(snap.activeCourseSummary)}${snap.campaign ? ` · 章节通关 ${snap.campaign.clearedCount}/${snap.campaign.totalStages}` : ''}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${phasePills}</div>
      ${bodyHtml}
    `;

    host.querySelector('#btn-da-start')?.addEventListener('click', () => {
      daCurrentQuestion = DA.drawPhaseQuestion(storage, activePhase.id, { recentIds: daRecentIds });
      daQuestionOpenedAt = Date.now();
      if (daCurrentQuestion?.id) daRecentIds.push(daCurrentQuestion.id);
      renderDailyAdventureCard();
    });

    host.querySelectorAll('[data-da-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!daCurrentQuestion) return;
        const res = DA.recordPhaseAnswer(storage, activePhase.id, daCurrentQuestion, Number(btn.dataset.daOpt), {
          responseMs: Math.max(300, Date.now() - daQuestionOpenedAt)
        });
        if (window.PlayLearnAudio) window.PlayLearnAudio.play(res.correct ? 'correct' : 'wrong');
        if (res.phaseDone) {
          daCurrentQuestion = null;
          window.PlayLearnUI?.showToast?.(`✅ 完成「${activePhase.title}」，进入下一阶段！`, { type: 'reward' });
        } else {
          daCurrentQuestion = DA.drawPhaseQuestion(storage, activePhase.id, { recentIds: daRecentIds });
          daQuestionOpenedAt = Date.now();
          if (daCurrentQuestion?.id) daRecentIds.push(daCurrentQuestion.id);
        }
        refreshHallStrip();
        renderDailyAdventureCard();
      });
    });

    host.querySelector('#btn-da-claim-reward')?.addEventListener('click', () => {
      const res = DA.completeRewardAndWrapUp(storage);
      if (res.ok) {
        window.PlayLearnUI?.celebrateReward?.('🌟 每日 15 分钟学习冒险圆满完成！', '+45 金币 · +35 精灵经验 · 请护眼休息');
        refreshHallStrip();
        renderDailyAdventureCard();
      }
    });
  }

  // V12.0 版本检测与一键更新（严格保留所有档案）
  const checkUpdateBtn = document.getElementById('btn-check-update');
  const applyUpdateBtn = document.getElementById('btn-apply-update');
  const updaterStatusEl = document.getElementById('updater-status-text');
  if (checkUpdateBtn && window.PlayLearnUpdater) {
    checkUpdateBtn.addEventListener('click', async () => {
      if (updaterStatusEl) updaterStatusEl.textContent = '正在检测版本…';
      const res = await window.PlayLearnUpdater.checkForUpdate({ url: 'version.json' });
      if (updaterStatusEl) {
        updaterStatusEl.textContent = res.ok
          ? (res.hasUpdate
            ? `✨ 发现新版本 v${res.latestVersion}（当前 v${res.currentVersion}），可点击一键更新且保留全部档案！`
            : `✅ 已是最新版本 v${res.currentVersion}（全部档案安全保存在本机）`)
          : res.error;
      }
    });
  }
  if (applyUpdateBtn && window.PlayLearnUpdater) {
    applyUpdateBtn.addEventListener('click', async () => {
      if (updaterStatusEl) updaterStatusEl.textContent = '正在检测新版本并安全安装离线缓存（保留现有缓存与全部档案）…';
      const res = await window.PlayLearnUpdater.applyUpdatePreservingProfiles({ autoReload: false });
      if (updaterStatusEl) {
        if (res.ok && res.updated) {
          updaterStatusEl.textContent = res.message || `✅ 新版本 v${res.latestVersion} 已就绪（完整保留 ${res.preservedProfileKeys} 项档案），即将刷新！`;
        } else if (res.ok && res.status === 'up-to-date') {
          updaterStatusEl.textContent = res.message || `✅ 当前已是最新版本 v${res.currentVersion}，已保留本地缓存与全部档案。`;
        } else {
          updaterStatusEl.textContent = `⚠️ ${res.error || '更新未执行，已保留本地离线缓存与全部档案。'}`;
        }
      }
      if (res.ok && res.updated && res.shouldReload) {
        setTimeout(() => window.location.reload(), 400);
      }
    });
  }

  hydrateIcons();
  switchConsoleTab((location.hash || '').replace('#', '') || 'home');
  renderProfileButton();
  renderGradeBar();
  refreshHallStrip();
  renderDailyAdventureCard();

  // V4.9：跨设备自动同步应用远端存档后，实时刷新大厅学情、成长与备份摘要
  window.addEventListener('playlearn:sync-applied', () => {
    renderProfileButton();
    renderGradeBar();
    refreshHallStrip();
    renderDailyAdventureCard();
    if (backupDialog && backupDialog.open) refreshBackupSummary();
    if (parentDialog && parentDialog.open) renderParentCenter();
  });
})();
