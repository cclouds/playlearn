/* PlayLearn V11.1 · 商业街 / 小小经营家 UI（商品保质期与临期促销 / 竞争店铺 / 营销策略 / 员工培养 / 找零收款 / 日结核算 / 局内快照） */
(function () {
  const Engine = window.LittleShopEngine;
  const Data = window.LittleShopData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const storage = window.localStorage;

  if (!Engine || !Data) return;
  if (UI && UI.trackCurrentGame) UI.trackCurrentGame('little-shop', '小小经营家', 'games/little-shop/');

  const game = new Engine(storage);
  let changeTray = 0;

  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function switchTab(tab) {
    document.querySelectorAll('[data-s-tab]').forEach(b => b.classList.toggle('is-active', b.dataset.sTab === tab));
    ['stock', 'cashier', 'ledger'].forEach(t => {
      document.getElementById(`panel-${t}`).hidden = t !== tab;
    });
    if (tab === 'cashier' && !game.currentCustomer) spawnCustomer();
    if (tab === 'ledger') renderLedger();
  }

  document.querySelectorAll('[data-s-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (Audio) Audio.play('click');
      switchTab(btn.dataset.sTab);
    });
  });

  document.getElementById('goto-cashier-btn').addEventListener('click', () => switchTab('cashier'));

  // 注入竞争店铺 + 营销策略 + 员工培养经营板
  const bizPanel = document.createElement('section');
  bizPanel.className = 'pl-card';
  bizPanel.id = 'biz-strategy-panel';
  bizPanel.style.marginBottom = '12px';
  document.getElementById('panel-stock').before(bizPanel);

  function renderBusinessStrategy() {
    const comps = game.getCompetitorStatus();
    const curCamp = game.saveData.today.campaignId || 'none';
    bizPanel.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px">
        <div>
          <strong style="font-size:14px">🏬 商业街竞争情报</strong>
          <div style="display:grid;gap:6px;margin-top:6px">
            ${comps.map(c => `
              <div style="padding:6px 8px;border:1.5px solid #dfd7c4;border-radius:10px;background:#faf7ef;font-size:12px">
                <div><b>${c.icon} ${escapeHtml(c.name)}</b> · ${escapeHtml(c.promoLabel)}</div>
                <div>主打「${escapeHtml(c.focusProduct)}」卖 <b>¥${c.compPrice}</b>（本店 ¥${c.myPrice} · ${c.pressure === 'high' ? '⚠️ 偏贵易流失' : '✅ 有优势'}）</div>
              </div>
            `).join('')}
          </div>
        </div>
        <div>
          <strong style="font-size:14px">📣 今日营销策略</strong>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
            ${Data.MARKETING_CAMPAIGNS.map(m => `
              <button type="button" class="pl-btn pl-btn-sm ${curCamp === m.id ? 'pl-btn-primary' : ''}" data-campaign="${m.id}" title="${escapeHtml(m.desc)}">
                ${m.icon} ${escapeHtml(m.name)}${m.cost ? ` ¥${m.cost}` : ''}
              </button>
            `).join('')}
          </div>
        </div>
        <div>
          <strong style="font-size:14px">👩‍🍳 员工培养团队</strong>
          <div style="display:grid;gap:6px;margin-top:6px">
            ${Data.EMPLOYEE_ROLES.map(r => {
              const lv = game.saveData.employees?.[r.id] || 0;
              const cost = r.baseCost * (lv + 1);
              return `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12px">
                <span title="${escapeHtml(r.desc)}">${r.icon} <b>${escapeHtml(r.name)}</b> Lv.${lv}/${r.maxLevel}</span>
                <button type="button" class="pl-btn pl-btn-sm pl-btn-mint" data-train-role="${r.id}" ${lv >= r.maxLevel ? 'disabled' : ''}>${lv >= r.maxLevel ? '满级' : `培养 ¥${cost}`}</button>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  bizPanel.addEventListener('click', e => {
    const campBtn = e.target.closest('[data-campaign]');
    if (campBtn) {
      const res = game.activateMarketing(campBtn.dataset.campaign);
      if (res.ok) {
        Audio?.play?.('reward');
        UI?.showToast?.(`已启动营销：${res.campaign.name}`, { type: 'reward' });
        refreshAll();
      } else {
        UI?.showToast?.(res.error, { type: 'error' });
      }
      return;
    }
    const roleBtn = e.target.closest('[data-train-role]');
    if (roleBtn) {
      const res = game.trainEmployee(roleBtn.dataset.trainRole);
      if (res.ok) {
        Audio?.play?.('levelup');
        UI?.showToast?.(`${res.role.name} 升至 Lv.${res.level}！`, { type: 'reward' });
        refreshAll();
      } else {
        UI?.showToast?.(res.error, { type: 'error' });
      }
    }
  });

  function refreshHud() {
    const profile = Profile.loadProfile(storage);
    const ev = game.getTodayEvent();
    document.getElementById('hud-coins').textContent = `🪙 ${(profile.islandHome && profile.islandHome.coins) || 0}`;
    document.getElementById('hud-shop').textContent =
      `第 ${game.saveData.day} 天 · 店铺现金 ¥${game.saveData.cash} · 累计利润 ¥${game.saveData.totalProfit}`;
    document.getElementById('market-banner').textContent =
      `📢 第 ${game.saveData.day} 天市场行情：${ev.title} — ${ev.desc}${game.saveData.today.spoilageLoss ? ` · 昨日过期报损 ¥${game.saveData.today.spoilageLoss}` : ''}`;
  }

  function renderProducts() {
    const ev = game.getTodayEvent();
    document.getElementById('product-grid').innerHTML = Data.PRODUCTS.map(p => {
      const stock = game.saveData.inventory[p.id] || 0;
      const price = game.saveData.prices[p.id] || p.defaultPrice;
      const margin = Math.round((price - p.cost) * 100) / 100;
      const isHot = p.category === ev.hotCategory;
      const rating = price <= p.defaultPrice ? '🔥 抢手' : (price <= p.maxFair ? '✅ 合理' : '⚠️ 偏贵');
      const perish = game.getPerishableSummary(p.id);
      const perishTag = perish
        ? (perish.nearExpiry > 0
          ? `<span class="pl-pill" style="background:#ffe4e6;color:#be123c">⏳ 临期 ${perish.nearExpiry} 件</span>`
          : `<span class="pl-pill" style="font-size:11px">🧊 保质 ${perish.minDaysLeft}天</span>`)
        : '';
      return `<div class="prod-card${isHot ? ' is-hot' : ''}">
        <div class="prod-top">
          <strong>${p.icon} ${escapeHtml(p.name)} ${isHot ? '<span class="pl-pill pl-pill-gold">今日热销</span>' : ''} ${perishTag}</strong>
          <span class="pl-pill">库存 ${stock}</span>
        </div>
        <div style="font-size:12px;color:var(--pl-muted)">
          批发价 ¥${p.cost} · 售价 <b>¥${price}</b>（每件赚 ¥${margin} · ${rating}）
        </div>
        <div class="prod-controls">
          <div style="display:flex;gap:4px;flex-wrap:wrap">
            <button type="button" class="pl-btn pl-btn-sm" data-price-pid="${p.id}" data-price-delta="-0.5">－¥0.5</button>
            <button type="button" class="pl-btn pl-btn-sm" data-price-pid="${p.id}" data-price-delta="0.5">＋¥0.5</button>
            ${perish && perish.nearExpiry > 0 ? `<button type="button" class="pl-btn pl-btn-sm" data-clearance-pid="${p.id}">🏷️ 临期清仓</button>` : ''}
          </div>
          <div style="display:flex;gap:4px">
            <button type="button" class="pl-btn pl-btn-sm pl-btn-mint" data-buy-pid="${p.id}" data-buy-qty="1">进货 +1</button>
            <button type="button" class="pl-btn pl-btn-sm pl-btn-primary" data-buy-pid="${p.id}" data-buy-qty="3">进货 +3</button>
          </div>
        </div>
      </div>`;
    }).join('');
  }

  document.getElementById('product-grid').addEventListener('click', e => {
    const clearBtn = e.target.closest('[data-clearance-pid]');
    if (clearBtn) {
      const res = game.applyClearanceDiscount(clearBtn.dataset.clearancePid);
      if (res.ok) {
        UI?.showToast?.(`已开启临期 8 折清仓价 ¥${res.price}`, { type: 'reward' });
        refreshAll();
      }
      return;
    }
    const buyBtn = e.target.closest('[data-buy-pid]');
    if (buyBtn) {
      const res = game.buyStock(buyBtn.dataset.buyPid, Number(buyBtn.dataset.buyQty));
      if (res.ok) {
        if (Audio) Audio.play('cash');
        refreshAll();
      } else if (UI) {
        UI.showToast(res.error, { type: 'error' });
      }
      return;
    }
    const priceBtn = e.target.closest('[data-price-pid]');
    if (priceBtn) {
      const pid = priceBtn.dataset.pricePid;
      const cur = game.saveData.prices[pid] || 5;
      game.setPrice(pid, cur + Number(priceBtn.dataset.priceDelta));
      if (Audio) Audio.play('click');
      renderProducts();
      renderBusinessStrategy();
    }
  });

  document.getElementById('denom-row').innerHTML = Data.DENOMINATIONS.map(d =>
    `<button type="button" class="denom-btn" data-denom="${d}">＋ ¥${d}</button>`
  ).join('');

  document.getElementById('denom-row').addEventListener('click', e => {
    const btn = e.target.closest('[data-denom]');
    if (!btn) return;
    changeTray = Math.round((changeTray + Number(btn.dataset.denom)) * 100) / 100;
    document.getElementById('tray-val').textContent = `¥${changeTray}`;
    if (Audio) Audio.play('click');
  });

  document.getElementById('btn-tray-clear').addEventListener('click', () => {
    changeTray = 0;
    document.getElementById('tray-val').textContent = '¥0';
  });

  function renderCustomer() {
    const stage = document.getElementById('customer-stage');
    const c = game.currentCustomer;
    if (!c) {
      stage.innerHTML = '<div style="text-align:center;padding:12px">点击右上角「👋 迎接下一位顾客」开始收银找零！（若货架为空请先去进货）</div>';
      return;
    }
    const cashierHint = (game.saveData.employees?.cashier || 0) >= 1
      ? `<div style="font-size:12px;color:#16766b;margin-top:4px">🧾 收银员提示：合计约 ¥${c.totalDue}，用 ¥${c.paid} 减去合计即可算出找零！</div>`
      : '';
    stage.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <strong style="font-size:17px">🛍️ 顾客：${escapeHtml(c.name)}</strong>
        <span class="pl-pill pl-pill-gold" style="font-size:15px">顾客付款：¥${c.paid}</span>
      </div>
      <div class="basket-list">
        ${c.items.map(it => `<div class="basket-item"><span>${it.icon} ${escapeHtml(it.name)} × ${it.qty}</span><span>单价 ¥${it.unitPrice}</span></div>`).join('')}
      </div>
      <div style="font-size:14px;font-weight:900;color:#6651ce">🧮 请计算购物总价与应找零金额，在下方点击人民币凑齐找零！</div>
      ${cashierHint}
    `;
  }

  function spawnCustomer() {
    changeTray = 0;
    document.getElementById('tray-val').textContent = '¥0';
    document.getElementById('cashier-fb').textContent = '';
    const res = game.generateCustomer();
    if (!res.ok) document.getElementById('cashier-fb').textContent = res.error;
    if (!res.ok && UI) UI.showToast(res.error, { type: 'error' });
    renderCustomer();
    window.PlayLearnShell?.saveCheckpoint?.('customer');
  }

  document.getElementById('btn-next-customer').addEventListener('click', spawnCustomer);

  document.getElementById('btn-checkout').addEventListener('click', () => {
    const res = game.checkoutCustomer(changeTray);
    const fb = document.getElementById('cashier-fb');
    if (!res.ok) {
      fb.textContent = res.error;
      return;
    }
    if (res.exact) {
      window.PlayWorld?.earn('little-shop', Math.min(6, game.saveData.customersServed));
      if (Audio) Audio.play('cash');
      UI?.triggerHitFeedback?.({ target: document.getElementById('customer-stage'), text: `+¥${res.earned}`, color: '#16766b' });
      fb.style.color = '#16766b';
      fb.textContent = `🎉 找零分毫不差！收款 ¥${res.earned}（本单毛利 ¥${res.profitOnSale}），奖励 🪙+${res.bonusCoins || 6} 学习金币！`;
      changeTray = 0;
      document.getElementById('tray-val').textContent = '¥0';
      window.PlayLearnShell?.saveCheckpoint?.('checkout');
      refreshAll();
    } else {
      if (Audio) Audio.play('wrong');
      fb.style.color = '#c0392b';
      fb.textContent = `❌ 找零金额不对哦！${res.hint}`;
    }
  });

  function renderLedger() {
    const l = game.getTodayLedger();
    document.getElementById('ledger-grid').innerHTML = `
      <div class="ledger-box"><small>今日接待顾客</small><strong>${l.served} 位</strong></div>
      <div class="ledger-box"><small>今日营业额</small><strong style="color:#16766b">¥${l.revenue}</strong></div>
      <div class="ledger-box"><small>售出商品进货成本</small><strong style="color:#c04c2b">¥${l.cogs}</strong></div>
      <div class="ledger-box"><small>今日小铺租金</small><strong style="color:#6651ce">¥${l.rent}</strong></div>
      ${l.marketingCost ? `<div class="ledger-box"><small>今日营销投入</small><strong style="color:#d97706">¥${l.marketingCost}</strong></div>` : ''}
      ${l.spoilageLoss ? `<div class="ledger-box"><small>生鲜过期报损</small><strong style="color:#be123c">¥${l.spoilageLoss}</strong></div>` : ''}
    `;
  }

  document.getElementById('btn-settle-day').addEventListener('click', () => {
    const val = document.getElementById('profit-input').value;
    if (val === '') return;
    const res = game.settleDayProfit(Number(val));
    const fb = document.getElementById('ledger-fb');
    if (res.correct) {
      if (Audio) Audio.play('victory');
      const spoilNote = res.spoilage?.spoiledCount ? `（隔夜有 ${res.spoilage.spoiledCount} 件生鲜过期，记入明日报损）` : '';
      fb.style.color = '#16766b';
      fb.textContent = `🎉 第 ${res.settledDay} 天日结精准！净利润 ¥${res.netProfit}，现已进入第 ${res.nextDay} 天！${spoilNote}`;
      document.getElementById('profit-input').value = '';
      if (UI && res.reward && !res.reward.duplicate) {
        UI.celebrateReward(`🏪 第 ${res.settledDay} 天经营日结达成！`, `+${res.reward.addedCoins} 学习金币`);
      }
      window.PlayLearnShell?.saveCheckpoint?.('day-settle');
      refreshAll();
    } else {
      if (Audio) Audio.play('wrong');
      fb.style.color = '#c0392b';
      fb.textContent = `算错啦！提示：${res.hint}`;
    }
  });

  const store = document.createElement('section');
  document.querySelector('main').prepend(store);
  store.onclick = e => {
    if (!e.target.dataset.buy) return;
    if (game.invest(e.target.dataset.buy)) refreshAll();
    else store.querySelector('small').textContent = '现金不足或保存失败，暂未扣费';
  };

  window.PlayLearnShell?.setHandlers?.({
    getCheckpoint() {
      const snap = game.exportSnapshot();
      return {
        active: true,
        runId: snap.runId,
        href: 'games/little-shop/?resume=1',
        summary: `第 ${game.saveData.day} 天 · 现金 ¥${game.saveData.cash} · 已接待 ${game.saveData.today.served} 位`,
        snapshot: snap
      };
    }
  });

  const savedShopCp = Profile?.getCheckpoint?.(storage, 'little-shop');
  if (savedShopCp && savedShopCp.kind === 'snapshot' && savedShopCp.snapshot) {
    game.restoreSnapshot(savedShopCp.snapshot);
  }

  function refreshAll() {
    const n = game.saveData.branches || 0;
    store.innerHTML = `<strong>商业街 · ${n + 1} 家店</strong>
      <button class="pl-btn" data-buy="branch" ${n >= 3 ? 'disabled' : ''}>${n >= 3 ? '已满级' : '开分店 ¥' + 60 * (n + 1)}</button>
      <button class="pl-btn" data-buy="staff" ${game.saveData.staff ? 'disabled' : ''}>${game.saveData.staff ? '店员在岗' : '雇店员 ¥35'}</button>
      <p>每家分店让顾客多选一种商品，日租 +¥2。店员每天补两件热门商品。</p><small role="status"></small>`;

    refreshHud();
    renderBusinessStrategy();
    renderProducts();
    renderCustomer();
    renderLedger();
  }

  refreshAll();
})();
