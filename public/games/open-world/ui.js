/* PlayLearn V5.0 · 开放式学习世界 Canvas 交互与全域联动 */
(function () {
  const Audio = window.PlayLearnAudio;
  const engine = new window.OpenWorldEngine();
  const canvas = document.getElementById('ow-canvas');
  const ctx = canvas.getContext('2d');
  let nearZone = null;

  function esc(t) {
    return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function showMsg(msg) {
    const el = document.getElementById('ow-feedback');
    el.hidden = !msg;
    el.textContent = msg || '';
  }

  function drawMap(st) {
    const w = canvas.width, h = canvas.height;
    // 地形背景
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#c7f0b8');
    grad.addColorStop(0.55, '#b6e6c9');
    grad.addColorStop(1, '#a9def9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 连接道路（中央广场连接周边 7 大知识区域）
    const center = st.zones.find(z => z.id === 'central-plaza');
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 10;
    ctx.setLineDash([14, 10]);
    for (const z of st.zones) {
      if (z.id === 'central-plaza') continue;
      ctx.beginPath();
      ctx.moveTo((center.x / 100) * w, (center.y / 100) * h);
      ctx.lineTo((z.x / 100) * w, (z.y / 100) * h);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 绘制 8 大区域地标
    for (const z of st.zones) {
      const zx = (z.x / 100) * w;
      const zy = (z.y / 100) * h;
      ctx.beginPath();
      ctx.arc(zx, zy, 36, 0, Math.PI * 2);
      ctx.fillStyle = z.discovered ? '#ffffff' : 'rgba(255,255,255,0.6)';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = z.discovered ? z.color : '#94a3b8';
      ctx.stroke();
      ctx.font = '30px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(z.icon, zx, zy);
      ctx.font = 'bold 14px sans-serif';
      ctx.fillStyle = '#202b4c';
      ctx.fillText(z.name, zx, zy + 48);
    }

    // 绘制 3 处隐藏区域
    for (const hz of st.hiddenZones || []) {
      const zx = (hz.x / 100) * w;
      const zy = (hz.y / 100) * h;
      ctx.save();
      ctx.globalAlpha = hz.unlocked ? 1 : 0.42;
      ctx.beginPath();
      ctx.arc(zx, zy, 28, 0, Math.PI * 2);
      ctx.fillStyle = hz.unlocked ? '#fef3c7' : 'rgba(255,255,255,0.4)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.setLineDash(hz.unlocked ? [] : [5, 4]);
      ctx.strokeStyle = hz.color;
      ctx.stroke();
      ctx.font = '24px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hz.unlocked ? hz.icon : '❓', zx, zy);
      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = '#202b4c';
      ctx.fillText(hz.unlocked ? hz.name : '神秘隐藏区', zx, zy + 38);
      ctx.restore();
    }

    // 绘制 5 位 NPC
    for (const n of st.npcs) {
      const nx = (n.x / 100) * w;
      const ny = (n.y / 100) * h;
      ctx.font = '24px sans-serif';
      ctx.fillText(n.emoji, nx, ny - 26);
    }

    // 绘制玩家角色与跟随精灵伙伴
    const px = (st.playerPos.x / 100) * w;
    const py = (st.playerPos.y / 100) * h;
    ctx.beginPath();
    ctx.arc(px, py, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#ffce53';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#202b4c';
    ctx.stroke();
    ctx.font = '26px sans-serif';
    ctx.fillText(st.playerAvatar, px, py);

    if (st.partner) {
      ctx.beginPath();
      ctx.arc(px - 34, py + 12, 17, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#6651ce';
      ctx.stroke();
      ctx.font = '20px sans-serif';
      ctx.fillText(st.partner.emoji, px - 34, py + 12);
    }
  }

  function render() {
    const st = engine.getState();
    const p = st.integratedProgress;
    document.getElementById('ow-integrated-hud').innerHTML = `
      <span class="chip">${st.playerAvatar} ${esc(st.playerName)} · Lv.${p.heroLevel} ${esc(p.heroTitle)}</span>
      <span class="chip">🪙 金币 ${p.coins}</span>
      <span class="chip">🗺️ 已发现 ${st.zones.filter(z => z.discovered).length}/${st.zones.length} 区</span>
      <span class="chip">🐾 图鉴 ${p.spritesOwned}/60</span>
      <span class="chip">🔬 科学徽章 ${p.scienceExperiments}/4</span>
      <span class="chip">🗣️ 口语城邦 ${p.speakingScenes}/5</span>
      <span class="chip">🌌 副本通关 ${p.dungeonsCleared}</span>
      <span class="chip">${st.partner ? `🤝 伙伴：${st.partner.emoji} ${esc(st.partner.name)}` : '🤝 尚未携伴'}</span>
    `;

    drawMap(st);

    const nearEl = document.getElementById('ow-near-zone');
    if (nearZone) {
      nearEl.innerHTML = `当前区域：${nearZone.icon} ${esc(nearZone.name)} <a class="pill-btn gold" href="${nearZone.portalHref}">${esc(nearZone.portalLabel)} →</a>`;
    } else {
      nearEl.textContent = `当前坐标 (${st.playerPos.x}, ${st.playerPos.y})`;
    }

    const npcPanel = document.getElementById('ow-npc-panel');
    if (st.activeNpc) {
      npcPanel.innerHTML = `
        <div class="npc-card">
          <strong>${st.activeNpc.emoji} ${esc(st.activeNpc.name)}</strong>
          <p style="margin:6px 0;font-size:13px">${esc(st.activeNpc.greeting)}</p>
        </div>
      `;
    } else {
      npcPanel.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
        ${st.npcs.map(n => `<button type="button" class="pill-btn" data-talk="${n.id}">${n.emoji} ${esc(n.name)}</button>`).join('')}
      </div>`;
      npcPanel.querySelectorAll('[data-talk]').forEach(btn => {
        btn.addEventListener('click', () => {
          const r = engine.talkToNpc(btn.dataset.talk);
          if (r.ok) showMsg(`💬 与 ${r.npc.name} 对话中`);
          render();
        });
      });
    }

    const qList = document.getElementById('ow-quest-list');
    qList.innerHTML = st.quests.map(q => `
      <div class="quest-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
          <strong>${esc(q.title)}（${q.current}/${q.target}）</strong>
          <button type="button" class="pill-btn gold" data-claim-q="${q.id}" ${q.done && !q.claimed ? '' : 'disabled'}>
            ${q.claimed ? '✅ 已完成' : (q.done ? '🎁 领奖' : '进行中')}
          </button>
        </div>
        <small style="color:#5a6585">${esc(q.desc)} · 奖励 +${q.rewardXp}XP +${q.rewardCoins}币</small>
      </div>
    `).join('');
    qList.querySelectorAll('[data-claim-q]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = engine.claimQuestReward(btn.dataset.claimQ);
        if (res.ok) {
          if (Audio) Audio.play('victory');
          showMsg(`🎉 剧情任务【${res.quest.title}】完成！获得 +${res.xp} XP & +${res.coins} 金币！`);
        } else {
          showMsg(res.reason);
        }
        render();
      });
    });

    const dList = document.getElementById('ow-dungeon-list');
    dList.innerHTML = st.dungeons.map(d => `
      <div class="dung-card">
        <strong>${esc(d.name)}</strong>
        <p style="font-size:12px;color:#5a6585;margin:4px 0">${esc(d.desc)}</p>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <small style="font-weight:800">通关 ${d.clears} 次</small>
          <button type="button" class="pill-btn primary" data-dung="${d.id}">⚔️ 挑战副本</button>
        </div>
      </div>
    `).join('');
    dList.querySelectorAll('[data-dung]').forEach(btn => {
      btn.addEventListener('click', () => {
        engine.startDungeon(btn.dataset.dung);
        render();
      });
    });

    renderDungeon(st.activeDungeon);
    renderPartyAndBattle(st);
  }

  const battleSection = document.createElement('section');
  battleSection.className = 'card';
  battleSection.id = 'ow-team-battle-section';
  document.getElementById('dungeon-section').before(battleSection);

  function renderPartyAndBattle(st) {
    const teamHtml = (st.team || []).map(m =>
      `<span class="chip">${m.emoji} ${esc(m.name)} Lv.${m.level}（战力 ${m.power}）</span>`
    ).join('');
    const synHtml = st.synergy?.bonuses?.length
      ? st.synergy.bonuses.map(b => `<span class="chip" style="background:#fef3c7">${esc(b)}</span>`).join('')
      : '<span class="chip">搭配不同或相同属性激活羁绊</span>';

    const hiddenHtml = (st.hiddenZones || []).map(hz => `
      <div class="dung-card" style="background:${hz.unlocked ? '#fffbeb' : '#f8fafc'}">
        <strong>${hz.icon} ${esc(hz.name)} ${hz.cleared ? '🏅 已通关' : (hz.unlocked ? '✨ 已发现' : '🔒 未发现')}</strong>
        <p style="font-size:12px;color:#5a6585;margin:4px 0">${hz.unlocked ? `守卫：${hz.guardianEmoji} ${hz.guardianName}（HP ${hz.guardianHp}）` : esc(hz.hint)}</p>
        ${hz.unlocked
          ? `<button type="button" class="pill-btn primary" data-start-tb="${hz.id}">⚔️ 挑战隐藏守卫</button>`
          : `<button type="button" class="pill-btn" data-goto-hidden="${hz.x},${hz.y}">🧭 导航探索</button>`}
      </div>
    `).join('');

    let battleHtml = '';
    const b = st.activeBattle;
    if (b) {
      const actor = b.party[b.activeIndex] || b.party[0];
      if (b.status !== 'fighting') {
        battleHtml = `
          <div class="dung-card" style="margin-top:10px;background:#f0fdf4">
            <h3>${b.status === 'victory' ? '🏆 三人小队回合战斗胜利！' : '💔 小队撤退，整备再战！'}</h3>
            <div style="font-size:13px">${b.log.slice(0, 4).map(l => `<div>• ${esc(l)}</div>`).join('')}</div>
            <button type="button" class="pill-btn primary" id="ow-tb-close" style="margin-top:8px">返回大地图</button>
          </div>
        `;
      } else {
        battleHtml = `
          <div class="dung-card" style="margin-top:10px;background:#fffdf6">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center">
              <strong>第 ${b.turn} 回合 · ${b.enemy.emoji} ${esc(b.enemy.name)} HP ${b.enemy.hp}/${b.enemy.maxHp}（下回合：${b.enemy.nextIntent === 'heavy' ? '⚠️ 蓄力重击' : '普通攻击'}）</strong>
              <span>🛡️ 队伍护盾 ${b.shield} · ⚡ 能量 ${b.energy}/3</span>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">
              ${b.party.map((m, i) => `
                <button type="button" class="pill-btn ${i === b.activeIndex ? 'primary' : ''}" data-tb-switch="${i}" ${m.hp <= 0 ? 'disabled' : ''}>
                  ${m.emoji} ${esc(m.name)} HP ${m.hp}/${m.maxHp}${i === b.activeIndex ? ' ★出战' : ''}
                </button>
              `).join('')}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">
              <button type="button" class="pill-btn" data-tb-act="attack">⚔️ 普通攻击</button>
              <button type="button" class="pill-btn gold" data-tb-act="guard">🛡️ 防御蓄盾</button>
            </div>
            <div style="padding:8px;border:1.5px dashed #6651ce;border-radius:10px">
              <div style="font-size:12px;font-weight:800;color:#6651ce">✨ 答题释放【${esc(actor.skillName)}】超级技能（答对造成高额属性克制伤害）：</div>
              <div style="font-weight:800;margin:6px 0">${esc(b.question.prompt)}</div>
              <div class="opts">
                ${b.question.options.map((opt, idx) => `<button type="button" class="opt-btn" data-tb-skill="${idx}">${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`).join('')}
              </div>
            </div>
            <div style="font-size:12px;color:#5a6585;margin-top:8px">${b.log.slice(0, 3).map(l => `<div>• ${esc(l)}</div>`).join('')}</div>
          </div>
        `;
      }
    }

    battleSection.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <strong>🐾 三人精灵小队 · 隐藏区域与回合制战斗</strong>
        <button type="button" class="pill-btn primary" id="ow-wild-battle-btn">⚔️ 开启野外遭遇战</button>
      </div>
      <div class="stats-row" style="margin:8px 0">${teamHtml} ${synHtml}</div>
      <div class="dung-grid">${hiddenHtml}</div>
      ${battleHtml}
    `;

    battleSection.querySelector('#ow-wild-battle-btn')?.addEventListener('click', () => {
      engine.startTurnBattle({});
      window.PlayLearnShell?.saveCheckpoint?.('tb-start');
      render();
    });
    battleSection.querySelector('#ow-tb-close')?.addEventListener('click', () => {
      engine.activeBattle = null;
      window.PlayLearnShell?.clearCheckpoint?.();
      render();
    });
    battleSection.querySelectorAll('[data-goto-hidden]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [hx, hy] = btn.dataset.gotoHidden.split(',').map(Number);
        stepMove(hx, hy);
      });
    });
    battleSection.querySelectorAll('[data-start-tb]').forEach(btn => {
      btn.addEventListener('click', () => {
        engine.startTurnBattle({ hiddenZoneId: btn.dataset.startTb });
        window.PlayLearnShell?.saveCheckpoint?.('tb-hidden');
        render();
      });
    });
    battleSection.querySelectorAll('[data-tb-switch]').forEach(btn => {
      btn.addEventListener('click', () => {
        engine.switchBattleMember(Number(btn.dataset.tbSwitch));
        window.PlayLearnShell?.saveCheckpoint?.('tb-switch');
        render();
      });
    });
    battleSection.querySelectorAll('[data-tb-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        engine.submitTurnAction(btn.dataset.tbAct);
        if (engine.activeBattle?.status !== 'fighting') window.PlayLearnShell?.clearCheckpoint?.();
        else window.PlayLearnShell?.saveCheckpoint?.('tb-act');
        window.PlayLearnUI?.triggerHitFeedback?.({ target: battleSection, text: btn.dataset.tbAct === 'guard' ? '🛡️ 护盾!' : '⚔️ 命中!', color: '#f59e0b' });
        render();
      });
    });
    battleSection.querySelectorAll('[data-tb-skill]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = engine.submitTurnAction('skill', Number(btn.dataset.tbSkill));
        if (Audio) Audio.play(res.quizCorrect ? 'victory' : 'wrong');
        if (res.quizCorrect) window.PlayLearnUI?.triggerHitFeedback?.({ target: battleSection, text: '✨ 属性绝技!', color: '#6651ce' });
        if (engine.activeBattle?.status !== 'fighting') window.PlayLearnShell?.clearCheckpoint?.();
        else window.PlayLearnShell?.saveCheckpoint?.('tb-skill');
        render();
      });
    });
  }

  function renderDungeon(ad) {
    const box = document.getElementById('ow-dungeon-stage');
    if (!ad) { box.innerHTML = ''; return; }
    if (ad.status !== 'fighting') {
      box.innerHTML = `
        <div class="dung-card">
          <h3>${ad.status === 'victory' ? '🏆 跨学科副本通关成功！' : '💔 挑战失败，再来一局！'}</h3>
          <div>${ad.log.map(l => `<div>• ${esc(l)}</div>`).join('')}</div>
        </div>
      `;
      return;
    }
    const q = ad.rounds[ad.index];
    box.innerHTML = `
      <div class="dung-card" style="background:#fffdf6">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px">
          <strong>${ad.dungeon.bossEmoji} ${esc(ad.dungeon.bossName)} HP: ${ad.bossHp}/${ad.bossMaxHp}</strong>
          <span>🛡️ 护盾 ${ad.playerShield} · 第 ${ad.index + 1}/${ad.rounds.length} 关（${esc(q.tag || q.subject)}）</span>
        </div>
        <h3 style="margin:8px 0">${esc(q.prompt)}</h3>
        <div class="opts">
          ${q.options.map((opt, idx) => `<button type="button" class="opt-btn" data-dopt="${idx}">${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`).join('')}
        </div>
        <div style="font-size:12px;color:#5a6585;margin-top:8px">${ad.log.slice(0, 3).map(l => `<div>• ${esc(l)}</div>`).join('')}</div>
      </div>
    `;
    box.querySelectorAll('[data-dopt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = engine.submitDungeonAnswer(Number(btn.dataset.dopt));
        if (Audio && res.ok) Audio.play(res.correct ? 'correct' : 'wrong');
        render();
      });
    });
  }

  function stepMove(x, y) {
    const res = engine.moveTo(x, y);
    nearZone = res.nearZone;
    if (res.newlyHidden && res.newlyHidden.length > 0) {
      if (Audio) Audio.play('victory');
      showMsg(`✨ 发现隐藏秘境：${res.newlyHidden.map(z => z.icon + z.name).join('、')}！已奖励探索金币！`);
    } else if (res.newlyDiscovered.length > 0) {
      if (Audio) Audio.play('victory');
      showMsg(`🧭 发现新区域：${res.newlyDiscovered.map(z => z.icon + z.name).join('、')}！`);
    }
    if (res.nearNpc) {
      engine.talkToNpc(res.nearNpc.id);
    } else {
      engine.activeNpc = null;
    }
    render();
  }

  canvas.addEventListener('pointerdown', ev => {
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * 100;
    const y = ((ev.clientY - rect.top) / rect.height) * 100;
    stepMove(x, y);
  });

  document.querySelectorAll('[data-step]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [dx, dy] = btn.dataset.step.split(',').map(Number);
      const cur = engine.getState().playerPos;
      stepMove(cur.x + dx, cur.y + dy);
    });
  });

  window.addEventListener('keydown', ev => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    const cur = engine.getState().playerPos;
    if (ev.key === 'ArrowUp' || ev.key === 'w' || ev.key === 'W') stepMove(cur.x, cur.y - 8);
    else if (ev.key === 'ArrowDown' || ev.key === 's' || ev.key === 'S') stepMove(cur.x, cur.y + 8);
    else if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') stepMove(cur.x - 8, cur.y);
    else if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') stepMove(cur.x + 8, cur.y);
  });

  // V6.9 触屏虚拟摇杆平滑移动接入
  if (window.PlayLearnPolish && window.PlayLearnPolish.VirtualJoystick && canvas.parentElement) {
    const joyHost = document.createElement('div');
    joyHost.id = 'ow-virtual-joystick';
    joyHost.style.cssText = 'position:absolute;left:16px;bottom:16px;z-index:20;';
    if (getComputedStyle(canvas.parentElement).position === 'static') {
      canvas.parentElement.style.position = 'relative';
    }
    canvas.parentElement.appendChild(joyHost);
    let joyTick = null;
    const joy = new window.PlayLearnPolish.VirtualJoystick(joyHost, {
      onChange(vec) {
        if (vec.active && !joyTick) {
          joyTick = setInterval(() => {
            if (document.hidden) return;
            const v = joy.getVector();
            if (!v.active) return;
            const cur = engine.getState().playerPos;
            stepMove(cur.x + v.dx * 3.5, cur.y + v.dy * 3.5);
          }, 90);
        } else if (!vec.active && joyTick) {
          clearInterval(joyTick);
          joyTick = null;
        }
      }
    });
  }

  document.getElementById('btn-audio').addEventListener('click', () => {
    if (Audio) Audio.toggleMuted();
    document.getElementById('btn-audio').textContent = Audio && Audio.isMuted() ? '🔇 静音' : '🔊 音效';
  });

  window.PlayLearnShell?.setHandlers?.({
    getCheckpoint() {
      const snap = engine.exportSnapshot();
      if (!snap) return null;
      return {
        active: true,
        runId: snap.runId,
        href: 'games/open-world/?resume=1',
        summary: `三人小队回合战 · 第 ${snap.battle.turn} 回合 · 敌血 ${snap.battle.enemy.hp}/${snap.battle.enemy.maxHp}`,
        snapshot: snap
      };
    }
  });

  const savedOwCp = window.PlayLearnProfile?.getCheckpoint?.(window.localStorage, 'open-world');
  if (savedOwCp && savedOwCp.kind === 'snapshot' && savedOwCp.snapshot) {
    engine.restoreSnapshot(savedOwCp.snapshot);
  }

  render();
})();
