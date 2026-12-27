/* PlayLearn V6.0 · 我的梦想城市 3D 等距画布渲染、城区穿梭与成长联动 UI */
(function () {
  const Engine = window.DreamCityEngine;
  const Data = window.DreamCityData;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const storage = window.localStorage;

  if (!Engine || !Data) return;
  if (UI && UI.trackCurrentGame) UI.trackCurrentGame('dream-city', '我的梦想城市', 'games/dream-city/');

  const game = new Engine(storage);
  const canvas = document.getElementById('city-canvas');
  const ctx = canvas.getContext('2d');

  const params = new URLSearchParams(window.location.search);
  let activeDistrictId = params.get('district') || 'civic';
  if (!Data.DISTRICTS.some(d => d.id === activeDistrictId)) activeDistrictId = 'civic';

  let snapshot = null;
  let hitZones = [];
  let animTick = 0;

  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Isometric projection helper (7x7 city grid -> 840x520 canvas)
  function iso(gx, gy) {
    const cx = canvas.width * 0.5;
    const cy = 132;
    const tw = 56;
    const th = 29;
    return {
      x: cx + (gx - gy) * tw,
      y: cy + (gx + gy) * th
    };
  }

  function drawIsoBox(cx, cy, w, h, topColor, leftColor, rightColor) {
    const hw = w / 2;
    const hh = hw * 0.52;
    // Left face
    ctx.fillStyle = leftColor;
    ctx.beginPath();
    ctx.moveTo(cx - hw, cy - h);
    ctx.lineTo(cx, cy + hh - h);
    ctx.lineTo(cx, cy + hh);
    ctx.lineTo(cx - hw, cy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#202b4c';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Right face
    ctx.fillStyle = rightColor;
    ctx.beginPath();
    ctx.moveTo(cx, cy + hh - h);
    ctx.lineTo(cx + hw, cy - h);
    ctx.lineTo(cx + hw, cy);
    ctx.lineTo(cx, cy + hh);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top face
    ctx.fillStyle = topColor;
    ctx.beginPath();
    ctx.moveTo(cx, cy - hh - h);
    ctx.lineTo(cx + hw, cy - h);
    ctx.lineTo(cx, cy + hh - h);
    ctx.lineTo(cx - hw, cy - h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawCityCanvas() {
    if (!snapshot) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Sky + Sun + Clouds
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#c2ebff');
    sky.addColorStop(0.55, '#eafaf4');
    sky.addColorStop(1, '#fff6df');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#ffce53';
    ctx.beginPath();
    ctx.arc(w - 76, 56, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#202b4c';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Isometric island base platform
    const pN = iso(-0.4, -0.4);
    const pE = iso(6.6, -0.4);
    const pS = iso(6.6, 6.6);
    const pW = iso(-0.4, 6.6);
    // Island cliff thickness
    ctx.fillStyle = '#9b744f';
    ctx.beginPath();
    ctx.moveTo(pW.x, pW.y);
    ctx.lineTo(pS.x, pS.y);
    ctx.lineTo(pS.x, pS.y + 22);
    ctx.lineTo(pW.x, pW.y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7e5a3b';
    ctx.beginPath();
    ctx.moveTo(pS.x, pS.y);
    ctx.lineTo(pE.x, pE.y);
    ctx.lineTo(pE.x, pE.y + 22);
    ctx.lineTo(pS.x, pS.y + 22);
    ctx.closePath();
    ctx.fill();

    // Island grass top
    ctx.fillStyle = '#92e3a9';
    ctx.strokeStyle = '#202b4c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pN.x, pN.y);
    ctx.lineTo(pE.x, pE.y);
    ctx.lineTo(pS.x, pS.y);
    ctx.lineTo(pW.x, pW.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Scenic river ribbon & cross roads
    ctx.strokeStyle = '#5ec5ff';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    const rA = iso(0.2, 3.2), rB = iso(6.2, 3.2);
    ctx.beginPath();
    ctx.moveTo(rA.x, rA.y);
    ctx.lineTo(rB.x, rB.y);
    ctx.stroke();

    ctx.strokeStyle = '#606d8c';
    ctx.lineWidth = 14;
    const road1a = iso(3, 0.2), road1b = iso(3, 6.0);
    ctx.beginPath();
    ctx.moveTo(road1a.x, road1a.y);
    ctx.lineTo(road1b.x, road1b.y);
    ctx.stroke();

    // Animated little shuttle bus along central avenue
    const tCar = (Math.sin(animTick * 0.04) + 1) * 0.5;
    const carPt = iso(3, 0.8 + tCar * 4.2);
    ctx.fillStyle = '#ffce53';
    ctx.strokeStyle = '#202b4c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(carPt.x - 10, carPt.y - 8, 20, 12, 4);
    ctx.fill();
    ctx.stroke();

    // Sort districts + built decorations by isometric depth (gx + gy)
    const renderItems = [];
    for (const d of snapshot.districts) {
      renderItems.push({ kind: 'district', depth: d.gx + d.gy, data: d });
    }
    for (const decoId of snapshot.decorations) {
      const def = Data.DECORATIONS.find(x => x.id === decoId);
      if (def) renderItems.push({ kind: 'deco', depth: def.gx + def.gy - 0.1, data: def });
    }
    renderItems.sort((a, b) => a.depth - b.depth);

    hitZones = [];
    for (const item of renderItems) {
      if (item.kind === 'deco') {
        const pt = iso(item.data.gx, item.data.gy);
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#202b4c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y - 12, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = '22px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.data.icon, pt.x, pt.y - 11);
        continue;
      }

      const d = item.data;
      const pt = iso(d.gx, d.gy);
      const isSelected = d.id === activeDistrictId;
      const baseH = 22 + d.tier * 22;

      if (isSelected) {
        ctx.save();
        ctx.strokeStyle = '#ffce53';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y + 4, 44, 24, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw evolving 3D isometric building tower
      drawIsoBox(pt.x, pt.y, 64, baseH, d.roof, d.color, '#2d375a');
      if (d.tier >= 2) {
        drawIsoBox(pt.x, pt.y - baseH - 4, 40, 22, '#ffce53', d.roof, d.color);
      }
      if (d.tier >= 3) {
        // Landmark spire!
        ctx.fillStyle = '#ffce53';
        ctx.strokeStyle = '#202b4c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - baseH - 48);
        ctx.lineTo(pt.x + 12, pt.y - baseH - 24);
        ctx.lineTo(pt.x - 12, pt.y - baseH - 24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // District icon + label pill
      const badgeY = pt.y - baseH - (d.tier >= 3 ? 58 : (d.tier >= 2 ? 36 : 16));
      ctx.fillStyle = isSelected ? '#ffce53' : 'rgba(255,255,255,0.94)';
      ctx.strokeStyle = '#202b4c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(pt.x - 54, badgeY - 14, 108, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#202b4c';
      ctx.font = '900 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${d.icon} Lv.${d.tier} ${d.name.slice(0, 4)}`, pt.x, badgeY - 2);

      hitZones.push({ id: d.id, x: pt.x, y: pt.y - baseH * 0.5, r: 44 });
    }

    // Active Sprite Companion strolling in the central plaza
    if (snapshot.partner) {
      const bob = Math.sin(animTick * 0.12) * 3;
      const sp = iso(3, 2.7);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = '#202b4c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y - 14 + bob, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '20px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(snapshot.partner.emoji, sp.x, sp.y - 13 + bob);
    }
  }

  function renderPanels() {
    snapshot = game.evaluateCity();
    document.getElementById('city-title-top').textContent = snapshot.cityName;
    document.getElementById('city-heading').textContent = `🏙️ ${snapshot.cityName}`;
    const nameInput = document.getElementById('city-name-input');
    if (document.activeElement !== nameInput) nameInput.value = snapshot.cityName;
    document.getElementById('hud-coins').textContent = `🪙 ${snapshot.coins}`;
    document.getElementById('hud-prosper').textContent =
      `Lv.${snapshot.cityLevel} · 繁荣度 ${snapshot.prosperity} · 居民 ${snapshot.population}`;

    // District selector pills
    document.getElementById('district-pills').innerHTML = snapshot.districts.map(d => `
      <button type="button" class="dist-pill${d.id === activeDistrictId ? ' is-active' : ''}" data-dist-id="${d.id}">
        ${d.icon} ${escapeHtml(d.name)} (Lv.${d.tier})
      </button>
    `).join('');

    // Selected district detail & portals
    const dist = snapshot.districts.find(d => d.id === activeDistrictId) || snapshot.districts[0];
    const investCost = 15 + dist.boost * 10;
    const pct = Math.min(100, Math.round((dist.points / Math.max(1, dist.nextThreshold)) * 100));
    document.getElementById('district-detail').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <h2 style="margin:0;font-size:20px">${dist.icon} ${escapeHtml(dist.name)}</h2>
        <span class="pl-pill pl-pill-purple">Lv.${dist.tier} · ${escapeHtml(dist.tierName)}</span>
      </div>
      <p class="sub-txt">${escapeHtml(dist.desc)}</p>
      <div class="pl-card-soft">
        <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:800;margin-bottom:5px">
          <span>学习成长值 ${dist.learningPoints} + 市政建设 +${dist.boost * 8}</span>
          <span>${dist.points} / ${dist.nextThreshold}</span>
        </div>
        <div style="height:10px;border-radius:999px;background:#e4dec9;border:1.5px solid #202b4c;overflow:hidden">
          <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#6651ce,#7fe4cd)"></div>
        </div>
        <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <small style="color:var(--pl-muted)">前往下方联动玩法赚取成长值，或用金币扩建！</small>
          ${dist.boost < 3
            ? `<button type="button" class="pl-btn pl-btn-sm pl-btn-mint" id="btn-invest-dist">🏗️ 扩建城区 (🪙${investCost})</button>`
            : '<span class="pl-pill pl-pill-mint">市政扩建满级</span>'}
        </div>
      </div>
      <div>
        <strong style="font-size:13px;display:block;margin-bottom:6px">🚀 一键穿梭联动玩法（完成后可一键返回梦想城市）</strong>
        <div class="portal-list">
          ${dist.portals.map(p => `
            <a class="portal-link" href="${p.href}?from=city&district=${encodeURIComponent(dist.id)}">
              <span>${escapeHtml(p.label)}</span>
              <span>出发 →</span>
            </a>
          `).join('')}
        </div>
      </div>
    `;

    const investBtn = document.getElementById('btn-invest-dist');
    if (investBtn) {
      investBtn.addEventListener('click', () => {
        const res = game.investDistrict(dist.id);
        if (res.ok) {
          if (Audio) Audio.play('build');
          if (UI) UI.celebrateReward(`🏗️ ${dist.name}扩建成功！`, `市政建设升至 Lv.${res.boostLevel}`);
          renderPanels();
        } else if (UI) {
          UI.showToast(res.error, { type: 'error' });
        }
      });
    }

    // Decorations
    const builtSet = new Set(snapshot.decorations);
    document.getElementById('deco-grid').innerHTML = Data.DECORATIONS.map(d => {
      const built = builtSet.has(d.id);
      return `<button type="button" class="deco-btn${built ? ' is-built' : ''}" data-deco-id="${d.id}" ${built ? 'disabled' : ''}>
        <span>${d.icon} ${escapeHtml(d.name)} ${built ? '✅' : ''}</span>
        <small style="color:var(--pl-muted)">${built ? `已建成 · 繁荣 +${d.prosperity}` : `🪙${d.cost} · 繁荣 +${d.prosperity}`}</small>
      </button>`;
    }).join('');

    // Milestones
    document.getElementById('milestone-list').innerHTML = snapshot.milestones.map(m => `
      <div class="ms-item${m.done ? ' is-done' : ''}">
        <div>
          <strong style="font-size:13px">${escapeHtml(m.title)}</strong>
          <div style="font-size:12px;color:var(--pl-muted)">${escapeHtml(m.desc)}</div>
        </div>
        ${m.claimed
          ? '<span class="pl-pill pl-pill-mint">✅ 已领奖</span>'
          : (m.done
            ? `<button type="button" class="pl-btn pl-btn-sm pl-btn-primary" data-claim-ms="${m.id}">领 🪙${m.coins}</button>`
            : '<span class="pl-pill">成长中</span>')}
      </div>
    `).join('');

    drawCityCanvas();
  }

  canvas.addEventListener('click', e => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / Math.max(1, rect.width));
    const y = (e.clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
    let best = null;
    let bestDist = Infinity;
    for (const z of hitZones) {
      const dist = Math.hypot(x - z.x, y - z.y);
      if (dist <= z.r && dist < bestDist) {
        best = z;
        bestDist = dist;
      }
    }
    if (best) {
      activeDistrictId = best.id;
      if (Audio) Audio.play('click');
      renderPanels();
    }
  });

  document.getElementById('district-pills').addEventListener('click', e => {
    const btn = e.target.closest('[data-dist-id]');
    if (!btn) return;
    activeDistrictId = btn.dataset.distId;
    if (Audio) Audio.play('click');
    renderPanels();
  });

  document.getElementById('btn-rename-city').addEventListener('click', () => {
    const res = game.renameCity(document.getElementById('city-name-input').value);
    if (res.ok) {
      if (UI) UI.showToast(`🏙️ 城市已命名为「${res.cityName}」！`);
      renderPanels();
    } else if (UI) {
      UI.showToast(res.error, { type: 'error' });
    }
  });

  document.getElementById('deco-grid').addEventListener('click', e => {
    const btn = e.target.closest('[data-deco-id]');
    if (!btn || btn.disabled) return;
    const res = game.buildDecoration(btn.dataset.decoId);
    if (res.ok) {
      if (UI) UI.celebrateReward(`🏗️ 建成「${res.decoration.name}」！`, `城市繁荣度 +${res.decoration.prosperity}`);
      renderPanels();
    } else if (UI) {
      UI.showToast(res.error, { type: 'error' });
    }
  });

  document.getElementById('milestone-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-claim-ms]');
    if (!btn) return;
    const res = game.claimMilestone(btn.dataset.claimMs);
    if (res.ok && !res.duplicate) {
      if (UI) UI.celebrateReward('🏆 梦想城市里程碑达成！', `+${res.addedCoins} 金币 · +${res.addedXp} XP`);
      renderPanels();
    }
  });

  if (params.get('returned') === '1') {
    const banner = document.getElementById('return-toast');
    const dist = Data.DISTRICTS.find(d => d.id === activeDistrictId);
    banner.textContent = `🎉 欢迎回到梦想城市！已自动同步你在「${dist ? dist.name : '联动玩法'}」的最新学习与游戏成果！`;
    banner.hidden = false;
  }

  renderPanels();
  setInterval(() => {
    if (UI && UI.isReducedMotion && UI.isReducedMotion()) return;
    animTick += 1;
    drawCityCanvas();
  }, 160);
})();
