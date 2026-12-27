/* PlayLearn V5.6 · AI 绘本工坊 UI（角色实时预览 / 可翻页双语绘本 / 语音朗读 / 书架持久化） */
(function () {
  const Engine = window.AIStorybookEngine;
  const Data = window.AIStorybookData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const storage = window.localStorage;

  if (!Engine || !Data) return;
  if (UI && UI.trackCurrentGame) UI.trackCurrentGame('ai-storybook', 'AI 绘本工坊', 'games/ai-storybook/');

  const game = new Engine(storage);
  let activeBook = game.saveData.books[0] || Data.buildLocalStory({ heroName: '小星', species: 'fox', accessory: 'scarf', themeId: 'courage' });
  let pageIdx = 0;
  let langMode = 'both';

  const statusEl = document.getElementById('studio-status');
  const consentBox = document.getElementById('parent-ai-consent');

  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function setStatus(msg, isErr) {
    statusEl.textContent = msg || '';
    statusEl.className = 'status-msg' + (isErr ? ' is-err' : '');
  }

  // Populate dropdowns
  document.getElementById('hero-species').innerHTML = Data.SPECIES.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
  document.getElementById('hero-accessory').innerHTML = Data.ACCESSORIES.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
  document.getElementById('story-theme').innerHTML = Data.THEMES.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
  consentBox.checked = Boolean(game.saveData.parentAiConsent);

  function readFormCharacter() {
    return {
      name: document.getElementById('hero-name').value.trim() || '小星',
      species: document.getElementById('hero-species').value,
      accessory: document.getElementById('hero-accessory').value,
      color: document.getElementById('hero-color').value
    };
  }

  function updateCharPreview() {
    const ch = readFormCharacter();
    document.getElementById('char-preview').innerHTML = Data.renderIllustrationSvg({ scene: 'forest' }, ch);
  }

  ['hero-name', 'hero-species', 'hero-accessory', 'hero-color'].forEach(id => {
    document.getElementById(id).addEventListener('input', updateCharPreview);
    document.getElementById(id).addEventListener('change', updateCharPreview);
  });

  consentBox.addEventListener('change', () => {
    game.setParentAiConsent(consentBox.checked);
    setStatus(consentBox.checked ? '已开启家长 AI 绘本创作授权。' : '已关闭外部 AI 授权，当前仅使用本地离线创作。', false);
  });

  function refreshHudAndShelf() {
    const profile = Profile.loadProfile(storage);
    document.getElementById('hud-coins').textContent = `🪙 ${(profile.islandHome && profile.islandHome.coins) || 0}`;
    document.getElementById('hud-books').textContent = `书架 ${game.saveData.books.length} 本`;

    const shelfEl = document.getElementById('bookshelf-list');
    if (game.saveData.books.length === 0) {
      shelfEl.innerHTML = '<div style="font-size:12px;color:var(--pl-muted);padding:8px">书架还空着，点击右侧「💾 保存到书架」收藏你的绘本吧！</div>';
    } else {
      shelfEl.innerHTML = game.saveData.books.map(b => `
        <div class="shelf-item">
          <div>
            <strong>📖 ${escapeHtml(b.title)}</strong>
            <div style="font-size:11px;color:var(--pl-muted)">${b.pages.length} 页 · ${b.source === 'ai' ? 'AI 创作' : '本地创作'}</div>
          </div>
          <div style="display:flex;gap:5px">
            <button type="button" class="pl-btn pl-btn-sm" data-open-book="${escapeHtml(b.id)}">翻阅</button>
            <button type="button" class="pl-btn pl-btn-sm pl-btn-coral" data-del-book="${escapeHtml(b.id)}">删除</button>
          </div>
        </div>
      `).join('');
    }
  }

  function renderBookPage() {
    if (!activeBook) return;
    pageIdx = Math.max(0, Math.min(activeBook.pages.length - 1, pageIdx));
    const pg = activeBook.pages[pageIdx];

    document.getElementById('book-title').textContent = `📖 《${activeBook.title}》`;
    document.getElementById('book-meta').textContent =
      `主角：${activeBook.character.name} · ${activeBook.source === 'ai' ? 'AI 双语生成' : '本地创意引擎'} · 共 ${activeBook.pages.length} 页`;
    document.getElementById('page-num-pill').textContent = `第 ${pageIdx + 1} / ${activeBook.pages.length} 页`;
    document.getElementById('page-art').innerHTML = Data.renderIllustrationSvg(pg, activeBook.character);

    const zhEl = document.getElementById('page-zh');
    const enEl = document.getElementById('page-en');
    zhEl.textContent = pg.zh;
    enEl.textContent = pg.en;
    zhEl.hidden = langMode === 'en';
    enEl.hidden = langMode === 'zh';

    const vocabEl = document.getElementById('page-vocab');
    vocabEl.innerHTML = (pg.vocab || []).map(v =>
      `<span class="pl-pill pl-pill-gold">✨ ${escapeHtml(v.word)} · ${escapeHtml(v.meaning)}</span>`
    ).join('');

    document.getElementById('page-dots').innerHTML = activeBook.pages.map((_, i) =>
      `<span class="page-dot${i === pageIdx ? ' is-active' : ''}"></span>`
    ).join('');

    document.getElementById('btn-prev-page').disabled = pageIdx <= 0;
    document.getElementById('btn-next-page').disabled = pageIdx >= activeBook.pages.length - 1;
    document.getElementById('edit-page-box').hidden = true;
  }

  async function createStory(useAi) {
    const ch = readFormCharacter();
    const params = {
      heroName: ch.name,
      species: ch.species,
      accessory: ch.accessory,
      color: ch.color,
      themeId: document.getElementById('story-theme').value,
      customIdea: document.getElementById('story-idea').value.trim(),
      useAi
    };
    setStatus(useAi ? '🤖 正在创作 AI 双语绘本…' : '✨ 正在生成本地原创双语绘本…', false);
    const res = await game.generateStory(params);
    if (!res.ok) {
      setStatus(res.error, true);
      if (UI) UI.showToast(res.error, { type: 'error' });
      return;
    }
    activeBook = res.book;
    pageIdx = 0;
    if (Audio) Audio.play('victory');
    setStatus(res.notice || `🎉 绘本《${activeBook.title}》创作完成！翻页阅读并保存到书架吧！`, false);
    renderBookPage();
  }

  document.getElementById('btn-create-local').addEventListener('click', () => createStory(false));
  document.getElementById('btn-create-ai').addEventListener('click', () => createStory(true));

  document.getElementById('btn-prev-page').addEventListener('click', () => {
    if (pageIdx > 0) { pageIdx -= 1; if (Audio) Audio.play('click'); renderBookPage(); }
  });
  document.getElementById('btn-next-page').addEventListener('click', () => {
    if (pageIdx < activeBook.pages.length - 1) { pageIdx += 1; if (Audio) Audio.play('click'); renderBookPage(); }
  });

  document.querySelectorAll('[data-lang]').forEach(btn => {
    btn.addEventListener('click', () => {
      langMode = btn.dataset.lang;
      document.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('is-selected', b === btn));
      renderBookPage();
    });
  });

  function speakText(text, lang) {
    if (Audio && Audio.isMuted && Audio.isMuted()) {
      if (UI) UI.showToast('当前处于全局静音状态，请先开启右上角音效再朗读！', { icon: '🔇' });
      return;
    }
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance !== 'function') {
      if (UI) UI.showToast('当前浏览器不支持语音合成，可直接亲子共读中英文字幕哦！', { icon: '📖' });
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = lang === 'en-US' ? 0.9 : 0.96;
      window.speechSynthesis.speak(u);
    } catch (_) {
      if (UI) UI.showToast('语音朗读启动失败，可继续翻页阅读。', { icon: '📖' });
    }
  }

  document.getElementById('btn-speak-zh').addEventListener('click', () => {
    if (activeBook && activeBook.pages[pageIdx]) speakText(activeBook.pages[pageIdx].zh, 'zh-CN');
  });
  document.getElementById('btn-speak-en').addEventListener('click', () => {
    if (activeBook && activeBook.pages[pageIdx]) speakText(activeBook.pages[pageIdx].en, 'en-US');
  });

  document.getElementById('btn-edit-page').addEventListener('click', () => {
    const pg = activeBook && activeBook.pages[pageIdx];
    if (!pg) return;
    document.getElementById('edit-zh').value = pg.zh;
    document.getElementById('edit-en').value = pg.en;
    document.getElementById('edit-page-box').hidden = false;
  });

  document.getElementById('btn-save-edit').addEventListener('click', () => {
    const pg = activeBook && activeBook.pages[pageIdx];
    if (!pg) return;
    pg.zh = document.getElementById('edit-zh').value.trim() || pg.zh;
    pg.en = document.getElementById('edit-en').value.trim() || pg.en;
    document.getElementById('edit-page-box').hidden = true;
    renderBookPage();
    if (UI) UI.showToast('已更新本页故事内容，记得点击「保存到书架」！', { icon: '✏️' });
  });

  document.getElementById('btn-save-book').addEventListener('click', () => {
    const res = game.saveBook(activeBook);
    if (res.ok) {
      if (UI && res.reward && !res.reward.duplicate) {
        UI.celebrateReward(`📖 已保存《${activeBook.title}》！`, `+${res.reward.addedCoins} 金币 · +${res.reward.addedXp} XP`);
      } else if (UI) {
        UI.showToast(`💾 绘本《${activeBook.title}》已更新到书架！`);
      }
      refreshHudAndShelf();
    }
  });

  document.getElementById('bookshelf-list').addEventListener('click', e => {
    const openBtn = e.target.closest('[data-open-book]');
    if (openBtn) {
      const found = game.saveData.books.find(b => b.id === openBtn.dataset.openBook);
      if (found) {
        activeBook = found;
        pageIdx = 0;
        renderBookPage();
      }
      return;
    }
    const delBtn = e.target.closest('[data-del-book]');
    if (delBtn) {
      game.deleteBook(delBtn.dataset.delBook);
      refreshHudAndShelf();
    }
  });

  updateCharPreview();
  refreshHudAndShelf();
  renderBookPage();
})();
