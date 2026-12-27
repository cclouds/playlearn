/* PlayLearn V4.0 · 学习冒险大世界交互界面 */
(function () {
  const EngineCtor = window.AdventureWorldEngine;
  const Data = window.AdventureWorldData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const storage = window.localStorage;

  const engine = new EngineCtor({ storage });
  const $ = id => document.getElementById(id);

  let selectedNodeId = 'node-block-1';

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg, isErr) {
    const el = $('world-toast');
    if (!el) return;
    el.hidden = !msg;
    el.textContent = msg || '';
    el.className = 'toast' + (isErr ? ' is-err' : '');
  }

  function render(syncResult) {
    const st = syncResult ? syncResult.state : engine.getState();

    // 英雄成长横幅
    $('hero-avatar').textContent = st.hero.classIcon;
    $('hero-name').textContent = `${st.hero.avatar} ${st.hero.name} · ${st.hero.className}`;
    $('hero-rank').textContent = `Lv.${st.hero.level} ${st.hero.title} · ${st.hero.xp} XP · ⭐ ${st.hero.stars} · 🪙 ${st.hero.coins} 金币`;
    $('hero-xp-fill').style.width = `${st.hero.progressPct}%`;
    $('attr-chinese').textContent = String(st.hero.attributes.chinese);
    $('attr-math').textContent = String(st.hero.attributes.math);
    $('attr-english').textContent = String(st.hero.attributes.english);
    $('attr-science').textContent = String(st.hero.attributes.science);

    $('map-progress-pill').textContent = `🗺️ 已通关 ${st.completedCount}/${st.totalNodes} 关 · ⭐ ${st.totalStars}/${st.maxStars}`;

    const chestBtn = $('btn-grand-chest');
    if (st.grandChestClaimed) {
      chestBtn.textContent = '✅ 星辰总宝箱已领取';
      chestBtn.disabled = true;
    } else if (st.canClaimGrandChest) {
      chestBtn.textContent = '🎁 开启 5 区总宝箱（+120 XP & 🪙100）';
      chestBtn.disabled = false;
    } else {
      chestBtn.textContent = `🔒 5 区总宝箱（${st.stage1CompleteCount}/5 区）`;
      chestBtn.disabled = true;
    }

    // 绘制路径连线 SVG
    const svg = $('world-paths-svg');
    const nodeById = new Map(st.nodes.map(n => [n.id, n]));
    let lines = '';
    for (const node of st.nodes) {
      for (const reqId of node.requires) {
        const from = nodeById.get(reqId);
        if (!from) continue;
        const done = from.completed && node.unlocked;
        lines += `<line x1="${from.x}%" y1="${from.y}%" x2="${node.x}%" y2="${node.y}%" stroke="${done ? '#16766b' : '#9aa3b2'}" stroke-width="4" stroke-dasharray="${done ? '0' : '8 6'}" stroke-linecap="round"/>`;
      }
    }
    svg.innerHTML = lines;

    // 地图节点
    const nodesLayer = $('world-nodes-layer');
    if (!nodeById.has(selectedNodeId)) selectedNodeId = st.nodes[0].id;
    nodesLayer.innerHTML = st.nodes.map(n => {
      const cls = [
        'map-node',
        !n.unlocked ? 'is-locked' : '',
        n.completed ? 'is-done' : '',
        n.id === selectedNodeId ? 'is-selected' : ''
      ].filter(Boolean).join(' ');
      const stars = n.completed
        ? '★'.repeat(n.stars) + '☆'.repeat(3 - n.stars)
        : (n.unlocked ? '可挑战' : '🔒 未解锁');
      return `
        <button type="button" class="${cls}" style="left:${n.x}%;top:${n.y}%" data-node-id="${n.id}" aria-label="${escapeHtml(n.regionName)} ${escapeHtml(n.title)}">
          <span class="node-icon">${n.icon}</span>
          <span class="node-title">${escapeHtml(n.title)}</span>
          <span class="node-stars">${stars}</span>
        </button>
      `;
    }).join('');

    // 当前选中节点详情
    const cur = nodeById.get(selectedNodeId) || st.nodes[0];
    $('detail-title').textContent = `${cur.icon} ${cur.regionName} · ${cur.title}（${cur.gameName}）`;
    $('detail-desc').textContent =
      `${cur.desc} · 真实战绩：已答对 ${cur.currentCorrect} 题（通关需 ≥ ${cur.targetCorrect} 题） · 奖励：+${cur.rewardXp} XP & 🪙+${cur.rewardCoins}`;
    const launchBtn = $('btn-launch-node');
    if (!cur.unlocked) {
      launchBtn.disabled = true;
      launchBtn.textContent = '🔒 请先通关前置关卡';
    } else {
      launchBtn.disabled = false;
      launchBtn.textContent = cur.completed ? `🔁 再次挑战《${cur.gameName}》冲 3★` : `⚔️ 出发挑战《${cur.gameName}》→`;
    }

    // 职业养成
    $('hero-class-list').innerHTML = Data.HERO_CLASSES.map(c => `
      <button type="button" class="choice-card${st.hero.classId === c.id ? ' is-active' : ''}" data-hero-class="${c.id}">
        <strong>${c.icon} ${escapeHtml(c.name)}</strong>
        <small style="color:#51607a">${escapeHtml(c.bonus)}</small>
      </button>
    `).join('');

    // 装备槽
    $('hero-gear-list').innerHTML = st.gear.map(g => `
      <button type="button" class="choice-card${g.equipped ? ' is-active' : ''}${!g.unlocked ? ' is-locked' : ''}" data-gear-id="${g.id}">
        <strong>${g.icon} ${escapeHtml(g.name)} ${g.equipped ? '· 已装备' : (g.unlocked ? '· 点击装备' : '· 🔒')}</strong>
        <small style="color:#51607a">${escapeHtml(g.desc)}</small>
      </button>
    `).join('');
  }

  $('world-nodes-layer').addEventListener('click', e => {
    const btn = e.target.closest('[data-node-id]');
    if (!btn) return;
    selectedNodeId = btn.dataset.nodeId;
    if (Audio) Audio.play('click');
    render();
  });

  $('btn-launch-node').addEventListener('click', () => {
    const res = engine.startExpedition(selectedNodeId);
    if (!res.ok) return showToast(res.reason, true);
    if (Audio) Audio.play('click');
    window.location.href = res.launchUrl;
  });

  $('btn-grand-chest').addEventListener('click', () => {
    const res = engine.claimGrandChest();
    if (!res.ok) return showToast(res.reason, true);
    if (Audio) Audio.play('victory');
    showToast(`🎉 开启 5 区星辰总宝箱！获得 +${res.xp} XP、⭐+${res.stars}、🪙+${res.coins} 金币！`, false);
    render();
  });

  $('hero-class-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-hero-class]');
    if (!btn) return;
    const res = engine.setHeroClass(btn.dataset.heroClass);
    if (!res.ok) return showToast(res.reason, true);
    if (Audio) Audio.play('click');
    showToast(`已切换冒险职业为「${res.heroClass.icon} ${res.heroClass.name}」！`, false);
    render();
  });

  $('hero-gear-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-gear-id]');
    if (!btn) return;
    const res = engine.toggleEquipGear(btn.dataset.gearId);
    if (!res.ok) return showToast(res.reason, true);
    if (Audio) Audio.play('click');
    render();
  });

  if (Audio) Audio.bindToggleButton($('btn-audio'));

  // 进入或从子游戏返回时同步真实游玩结果
  const params = new URLSearchParams(window.location.search);
  const returnedNode = params.get('node');
  if (returnedNode) selectedNodeId = returnedNode;

  const synced = engine.syncFromProfile();
  if (synced.newlyCompleted.length > 0) {
    const names = synced.newlyCompleted.map(x => `${x.node.icon} ${x.node.title}（${'★'.repeat(x.stars)}）`).join('、');
    showToast(`🎉 真实冒险战果结算！通关 ${names}，获得 +${synced.totalRewardXp} XP & 🪙+${synced.totalRewardCoins} 金币！`, false);
    if (Audio) Audio.play('victory');
  } else if (params.get('returned') === '1') {
    showToast('已返回冒险大世界！继续答题挑战即可点亮更多关卡与星级。', false);
  }
  render(synced);
})();
