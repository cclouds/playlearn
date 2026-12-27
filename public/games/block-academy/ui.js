/* 方块学园 · 2.5D 立体方块渲染器与亲子双人交互 */
(function () {
  const {
    GRID_W,
    GRID_H,
    SUBJECT_INFO,
    BUILD_ITEMS,
    events,
    upgrades,
    perks,
    skills,
    chapters,
    powers,
    jobs,
    traits,
    BlockAcademyEngine
  } = window.BlockAcademyGame;

  const engine = new BlockAcademyEngine();
  engine.loadSaved();
  window.blockAcademyGame = engine;

  const $ = (id) => document.getElementById(id);
  const canvas = $('world-canvas');
  const ctx = canvas.getContext('2d');

  const TILE_W = canvas.width / GRID_W; // 60
  const TILE_H = canvas.height / GRID_H; // 60
  const DEPTH = 14; // 2.5D 立体厚度

  let activeLasers = [];
  let toastTimer = null;

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2600);
  }

  function speakEnglish(text) {
    if (!text || typeof window.speechSynthesis === 'undefined') return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.9;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  // 画一个 2.5D 立体方块（顶面 + 正面厚度 + 高光边）
  function drawCube(gx, gy, topColor, frontColor, heightPx, accentDots) {
    const x = gx * TILE_W + 3;
    const y = gy * TILE_H + 3;
    const w = TILE_W - 6;
    const h = TILE_H - 6;
    const lift = heightPx || DEPTH;

    // 底部阴影
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x + 3, y + 6, w, h);

    // 正面（立面）
    ctx.fillStyle = frontColor;
    ctx.fillRect(x, y + h - lift, w, lift);

    // 顶面（抬升）
    ctx.fillStyle = topColor;
    ctx.fillRect(x, y - lift + 6, w, h - 6);

    // 顶面高光边框
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.75, y - lift + 6.75, w - 1.5, h - 7.5);

    // 矿点/像素装饰
    if (accentDots) {
      ctx.fillStyle = accentDots;
      ctx.fillRect(x + 10, y - lift + 15, 7, 7);
      ctx.fillRect(x + w - 18, y - lift + 22, 6, 6);
      ctx.fillRect(x + 18, y - lift + 30, 8, 6);
    }
  }

  let selected = null,
    hover = null,
    preview = null;
  const units = { wood: '木', stone: '石', redstone: '红', book: '书', diamond: '钻' };
  const costText = (cost) =>
    Object.entries(cost)
      .map(([k, v]) => v + units[k])
      .join(' ');
  function drawPlan() {
    const st = engine.state;
    if (st.phase !== 'day') return;
    ctx.save();
    if ($('routes').ariaPressed === 'true') {
      for (const m of engine.wave()) {
        ctx.strokeStyle = m.type === 'boss' ? '#ff6d61' : '#ffdf84';
        ctx.fillStyle = ctx.strokeStyle;
        ctx.lineWidth = m.type === 'boss' ? 5 : 3;
        ctx.setLineDash([7, 8]);
        ctx.beginPath();
        let pos = m;
        ctx.moveTo(pos.x * 60 + 30, pos.y * 60 + 30);
        while (pos.x !== 7 || pos.y !== 5) {
          pos = engine.nextCell(pos);
          ctx.lineTo(pos.x * 60 + 30, pos.y * 60 + 30);
        }
        ctx.stroke();
        ctx.font = '22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(m.emoji, m.x * 60 + 30, m.y * 60 + 38);
      }
    }
    const cell = preview || selected || hover;
    if (cell) {
      const block = cell.block || { type: st.selectedTool };
      if (BUILD_ITEMS[block.type]?.tower) {
        const range = engine.range(block);
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(100,232,255,.27)';
        ctx.strokeStyle = '#a5f3fc';
        ctx.lineWidth = 1.5;
        for (const row of st.grid)
          for (const { x, y } of row) {
            if (Math.abs(x - cell.x) + Math.abs(y - cell.y) > range) continue;
            ctx.fillRect(x * 60, y * 60, 60, 60);
            ctx.strokeRect(x * 60 + 2, y * 60 + 2, 56, 56);
          }
      }
      if (selected || preview) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 4;
        ctx.setLineDash([]);
        ctx.strokeRect(cell.x * 60 + 2, cell.y * 60 + 2, 56, 56);
      }
    }
    ctx.restore();
  }

  function drawWorld() {
    const st = engine.state;
    const isNight = st.phase === 'night';
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. 地面草坪/群系网格
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const cell = st.grid[y][x];
        const checker = (x + y) % 2 === 0;
        let fill = chapters[engine.chapter - 1][checker ? 3 : 4];
        if (cell.biome === 'forest') fill = checker ? '#408c47' : '#398040';
        else if (cell.biome === 'mine') fill = checker ? '#6e7681' : '#636b75';
        else if (cell.biome === 'bay') fill = checker ? '#3a86b7' : '#3279a8';
        else if (cell.biome === 'ruins') fill = checker ? '#7c6558' : '#6f594d';

        ctx.fillStyle = fill;
        ctx.fillRect(x * TILE_W, y * TILE_H, TILE_W, TILE_H);
        ctx.strokeStyle = 'rgba(0,0,0,0.08)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x * TILE_W, y * TILE_H, TILE_W, TILE_H);
      }
    }

    drawPlan();
    // 2. 从上到下画 2.5D 方块、角色和怪物（保证前后遮挡正确）
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const blk = st.grid[y][x].block;
        if (!blk) continue;

        if (blk.type === 'core') {
          drawCube(x, y, '#fbbf24', '#b45309', 18, '#fef3c7');
          ctx.font = '24px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🔥', x * TILE_W + TILE_W / 2, y * TILE_H + 26);
        } else if (blk.type === 'wood_wall') {
          drawCube(x, y, '#b07d4f', '#78502d', 14);
        } else if (blk.type === 'stone_wall') {
          drawCube(x, y, '#94a3b8', '#475569', 16, '#cbd5e1');
        } else if (blk.type === 'diamond_wall') {
          drawCube(x, y, '#38bdf8', '#0369a1', 18, '#e0f2fe');
        } else if (BUILD_ITEMS[blk.type]) {
          drawCube(x, y, '#94a3b8', '#475569', 18, '#ef4444');
          ctx.font = '22px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(
            blk.type === 'nest' && isNight ? '🐲' : BUILD_ITEMS[blk.type].icon,
            x * TILE_W + TILE_W / 2,
            y * TILE_H + 25
          );
        } else if (blk.type === 'resource') {
          if (blk.kind === 'tree') {
            drawCube(x, y, '#2f9e44', '#1b5e20', 20, '#69db7c');
            ctx.font = '20px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🌲', x * TILE_W + TILE_W / 2, y * TILE_H + 24);
          } else if (blk.kind === 'diamond_ore') {
            drawCube(x, y, '#64748b', '#334155', 16, '#38bdf8');
            ctx.font = '18px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('💎', x * TILE_W + TILE_W / 2, y * TILE_H + 25);
          } else if (blk.kind === 'chest') {
            drawCube(x, y, '#d97706', '#92400e', 14, '#fef08a');
            ctx.font = '18px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('📘', x * TILE_W + TILE_W / 2, y * TILE_H + 25);
          } else if (blk.kind === 'redstone_ore') {
            drawCube(x, y, '#64748b', '#334155', 16, '#ef4444');
            ctx.font = '18px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⚡', x * TILE_W + TILE_W / 2, y * TILE_H + 25);
          }
        }
        if (blk.level) {
          ctx.fillStyle = '#12263e';
          ctx.fillRect(x * 60 + 37, y * 60, 21, 17);
          ctx.fillStyle = '#fde68a';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(blk.level === 2 ? 'II' : 'III', x * 60 + 47, y * 60 + 13);
        }
        if (BUILD_ITEMS[blk.type] && blk.hp < blk.maxHp) {
          ctx.fillStyle = '#431407';
          ctx.fillRect(x * TILE_W + 10, y * TILE_H + 46, 40, 4);
          ctx.fillStyle = '#fb923c';
          ctx.fillRect(x * TILE_W + 10, y * TILE_H + 46, (40 * blk.hp) / blk.maxHp, 4);
        }
      }

      // 画该行的玩家（像素方块人）
      st.players.forEach((p) => {
        if (p.y !== y) return;
        const cx = p.x * TILE_W + TILE_W / 2;
        const cy = p.y * TILE_H + TILE_H / 2;
        // 阴影
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 16, 15, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        // 身体
        ctx.fillStyle = p.shirt;
        ctx.fillRect(cx - 11, cy - 2, 22, 18);
        // 方块头
        ctx.fillStyle = '#f3c6a5';
        ctx.fillRect(cx - 10, cy - 22, 20, 20);
        // 头发/帽檐
        ctx.fillStyle = p.color;
        ctx.fillRect(cx - 10, cy - 22, 20, 6);
        // 眼睛
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(cx - 6, cy - 13, 3, 3);
        ctx.fillRect(cx + 3, cy - 13, 3, 3);
        if (p.pet) {
          ctx.font = engine.expedition.evolved(p.pet) ? '14px sans-serif' : '19px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(engine.expedition.petInfo(p.pet)[0], cx + 18, cy + 16);
        }
        // 名字牌
        ctx.fillStyle = 'rgba(15,23,42,0.78)';
        ctx.fillRect(cx - 26, cy - 39, 52, 14);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.name.slice(0, 4), cx, cy - 29);
      });

      // 画该行的夜晚怪物
      st.mobs.forEach((m) => {
        if (m.y !== y) return;
        const cx = m.x * TILE_W + TILE_W / 2;
        const cy = m.y * TILE_H + TILE_H / 2;
        drawCube(m.x, m.y, '#166534', '#14532d', 14, '#4ade80');
        // 靠近核心时加红色警报框
        if (Math.abs(m.x - 7) + Math.abs(m.y - 5) <= 2) {
          ctx.strokeStyle = '#f87171';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(m.x * TILE_W + 2, m.y * TILE_H - 10, TILE_W - 4, TILE_H + 8);
        }
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(m.emoji, cx, cy + 2);
        // 血条
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx - 18, cy - 24, 36, 6);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cx - 17, cy - 23, Math.max(0, 34 * (m.hp / m.maxHp)), 4);
        // 顶行的怪物标签放在脚下
        ctx.fillStyle = 'rgba(185, 28, 28, 0.9)';
        const labelY = m.y === 0 ? cy + 12 : cy - 40;
        ctx.fillRect(cx - 22, labelY, 44, 14);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText(m.shield ? '盾 ' + m.shield : m.name, cx, labelY + 10);
      });
    }

    // 3. 箭塔射箭特效
    activeLasers.forEach((s) => {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s.fromX * TILE_W + TILE_W / 2, s.fromY * TILE_H + TILE_H / 2);
      ctx.lineTo(s.toX * TILE_W + TILE_W / 2, s.toY * TILE_H + TILE_H / 2);
      ctx.stroke();
    });

    // 4. 夜晚蓝黑氛围滤镜 + 中央基地暖光
    if (isNight) {
      ctx.fillStyle = 'rgba(12, 18, 42, 0.36)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const grd = ctx.createRadialGradient(7.5 * TILE_W, 5.5 * TILE_H, 20, 7.5 * TILE_W, 5.5 * TILE_H, 180);
      grd.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
      grd.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  for (const i of [0, 1]) {
    const select = $('job' + i);
    for (const [job, [title]] of Object.entries(jobs)) select.add(new Option(title, job));
    select.onchange = () => {
      engine.setJob(i, select.value);
      select.blur();
      renderAll();
    };
  }
  for (const subject of Object.values(SUBJECT_INFO)) $('subject').add(new Option(subject.name, subject.id));
  $('subject').onchange = () => $('subject').blur();
  $('powers').onclick = (e) => {
    if (!e.target.dataset.power) return;
    engine.startBonus(e.target.dataset.power, $('subject').value);
    renderAll();
  };

  function resetSelection() {
    selected = hover = preview = null;
  }
  $('routes').onclick = () => {
    $('routes').ariaPressed = String($('routes').ariaPressed !== 'true');
    $('routes').textContent = $('routes').ariaPressed === 'true' ? '隐藏进攻路线' : '显示进攻路线';
    drawWorld();
  };
  function action(text, fn) {
    const b = document.createElement('button');
    b.textContent = text;
    b.onclick = fn;
    return b;
  }
  function inspect() {
    const box = $('inspect');
    box.hidden = !selected && !preview;
    if (box.hidden) return;
    const { x, y, block } = selected || preview;
    const b = block || { type: engine.state.selectedTool },
      item = BUILD_ITEMS[b.type];
    const title = document.createElement('strong');
    title.textContent =
      item.name +
      (b.branch ? ' · ' + upgrades[b.branch][0] : '') +
      (block ? ' · 耐久 ' + b.hp + '/' + b.maxHp : ' · ' + costText(engine.cost(item))) +
      (item.tower ? ' · 射程 ' + engine.range(b) : '');
    box.replaceChildren(
      title,
      action('关闭', () => {
        resetSelection();
        renderAll();
      })
    );
    if (preview) {
      box.append(
        action('确认建造', () => {
          const res = engine.placeBlock(x, y, b.type);
          if (!res.ok) showToast(res.reason);
          else {
            if (window.PlayLearnAudio) window.PlayLearnAudio.play('build');
            resetSelection();
          }
          renderAll();
        })
      );
      return;
    }
    for (const id of engine.upgradeOptions(block)) {
      const [name, desc, cost] = upgrades[id];
      const button = action(name + ' · ' + desc + ' ｜ ' + costText(cost), () => {
        if (engine.upgrade(x, y, id)) {
          if (window.PlayLearnAudio) window.PlayLearnAudio.play('victory');
          showToast(name + ' · 耐久已回满');
        }
        renderAll();
      });
      button.dataset.upgrade = id;
      button.disabled = !engine.hasCost(cost);
      if (button.disabled) button.textContent += '（材料不足）';
      box.append(button);
    }
  }
  function cast(i) {
    if (!engine.castSkill(i)) showToast('没有可用目标，技能已保留');
    else showToast(engine.state.players[i].name + ' · ' + skills[engine.state.players[i].job][0]);
    renderAll();
  }
  function renderCombat(st) {
    $('event').textContent = events[st.plan.event];
    $('routes').hidden = st.phase !== 'day';
    $('routes').textContent = $('routes').ariaPressed === 'true' ? '隐藏进攻路线' : '显示进攻路线';
    $('skills').hidden = st.phase !== 'night';
    st.players.forEach((p, i) => {
      const btn = $('skill' + i),
        [name, desc] = skills[p.job];
      const used = st.cast?.includes(i);
      btn.textContent = (i ? '家长 L' : '队长 Q') + ' · ' + name + ' ｜ ' + (used ? '本夜已用' : desc);
      btn.disabled = used || !!st.paused;
      btn.onclick = () => cast(i);
    });
    $('traits').querySelector('summary').textContent =
      '小队强化 · ' + st.perks.length + ' 项 ｜ 每 3 夜三选一';
    $('traits').querySelector('div').textContent =
      st.perks.map((k) => perks[k].join(' · ')).join('\n') || '守住第 3 夜后获得首次强化';
    if (st.offers.length && !$('draft').open) {
      $('choices').replaceChildren(
        ...st.offers.map((k) => {
          const btn = action(perks[k].join(' ｜ '), () => {
            if (engine.choosePerk(k)) $('draft').close();
            renderAll();
          });
          btn.dataset.perk = k;
          return btn;
        })
      );
      $('draft').showModal();
    }
    const r = st.report;
    $('report').hidden = !r;
    $('diagnosis').textContent = '';
    if (!r) return;
    const total = $('totals').checked;
    $('report-title').textContent = total
      ? st.partialStats
        ? '更新后累计'
        : '整局战报'
      : '第 ' + r.day + ' 夜战报 · 消灭 ' + r.kills;
    const rows = Object.entries(total ? st.totalDamage : r.damage).sort((a, b) => b[1] - a[1]);
    $('damage').replaceChildren(
      ...rows.map(([name, n]) => {
        const row = document.createElement('div');
        row.style.setProperty('--share', (100 * n) / rows[0][1] + '%');
        row.textContent = name + '  ' + n;
        return row;
      })
    );
    const loss = Object.entries(total ? st.totalLoss : r.loss).sort((a, b) => b[1] - a[1]);
    $('loss').textContent =
      (loss.length ? '核心失血 · ' + loss.map(([k, v]) => k + ' −' + v).join(' / ') : '核心未受伤') +
      (!total && r.repairs ? ' · 抢修 +' + r.repairs : '') +
      (!total && r.blocked ? ' · 已抵挡首击' : '');
    if (r.fatal) {
      const [main, n] = Object.entries(st.totalLoss).sort((a, b) => b[1] - a[1])[0];
      const tip =
        {
          飞翼兽: '让游侠和箭塔负责对空',
          远射骷髅: '在外围布塔，提前集火骷髅',
          爆破怪: '把外墙移到离核心三格以外',
          重甲兵: '建雷电塔或升级重弩穿甲',
          翻墙蛛: '在核心附近留战士拦截'
        }[main] || '集中火力拦截，保留技能应对近身敌人';
      $('diagnosis').textContent =
        r.fatal +
        ' 击破核心。' +
        (st.partialStats ? '更新后' : '本局') +
        main +
        ' 对核心累计伤害最高（' +
        n +
        ' 点）。' +
        tip +
        '。';
    }
  }
  $('totals').onchange = () => renderCombat(engine.state);
  $('draft').oncancel = (e) => e.preventDefault();
  function renderHud() {
    const st = engine.state;
    const phasePill = $('phase-pill');
    if (st.phase === 'day') {
      phasePill.className = 'pill day';
      phasePill.textContent = `☀️ 第 ${st.day} 天 · 白天（余 ${st.dayActionsLeft} 采矿）`;
    } else if (st.phase === 'night') {
      phasePill.className = 'pill night';
      phasePill.textContent = `🌙 第 ${st.day} 夜 · 剩 ${st.mobs.length} 怪`;
    } else {
      phasePill.className = 'pill core';
      phasePill.textContent = `🏆 守住 ${st.day - 1} 夜 · 冒险结束`;
    }

    $('core-pill').textContent = `❤️ 基地 ${st.coreHp}/${st.maxCoreHp}`;
    const swordNames = ['木剑 Lv.1', '锋利铁剑 Lv.2', '附魔钻石剑 Lv.3'];
    $('sword-pill').textContent = `🗡️ ${swordNames[st.swordLevel - 1]}`;
    const day = st.phase === 'day',
      night = st.phase === 'night';
    const paused = night && st.paused;
    $('btn-night').disabled = !day && !night;
    $('btn-night').textContent = day ? '🌙 入夜迎战' : paused ? '▶ 继续守城' : night ? 'Ⅱ 暂停' : '冒险结束';
    const chapter = engine.chapter;
    const [region, boss] = chapters[chapter - 1];
    $('chapter').textContent = '第 ' + chapter + ' 章 · ' + region + '  ' + (((st.day - 1) % 5) + 1) + '/5';
    const wave = day ? engine.wave() : st.mobs;
    const leader = wave.find((m) => m.type === 'boss');
    $('wave').textContent =
      (day ? '今晚 ' : '') +
      [...new Set(wave.map((m) => m.emoji))].join(' ') +
      (leader
        ? ' ' + leader.name + ' ♥' + leader.hp + ' 盾' + leader.shield
        : ' · 第 ' + chapter * 5 + ' 夜 ' + boss);
    for (const [i, p] of st.players.entries()) {
      $('job' + i).value = p.job;
      $('job' + i).disabled = !day;
    }
    const towers = engine.buildings().filter((c) => BUILD_ITEMS[c.block.type].tower).length;
    $('tower-count').textContent = '防御塔 ' + towers + '/' + (2 + chapter);
    $('strategy').textContent = paused
      ? '已暂停 · 可调整站位，点继续守城恢复'
      : leader
        ? leader.name + ' · ' + traits[chapter - 1] + '，半血狂暴。普通攻击也能破盾。'
        : wave.some((m) => m.type === 'air')
          ? '飞翼兽越墙，游侠、箭塔、雷塔和幼龙可对空。'
          : wave.some((m) => m.type === 'bomb')
            ? '爆破怪碰墙爆炸，别把塔贴在外墙边。'
            : '先在核心上方建箭塔，再点空地让小队回防。';
    $('day-tip').textContent = day
      ? st.dayActionsLeft
        ? '点四角采矿，剩 ' + st.dayActionsLeft + ' 次 · 选建筑后点空地'
        : '采矿结束 · 仍可建造、换职业或入夜'
      : '双人自动攻击 · 点击怪物指定目标';
    const away = st.players.filter((p) => Math.abs(p.x - 7) + Math.abs(p.y - 5) > 6);
    if (day && away.length) {
      $('day-tip').textContent += '。' + away.map((p) => p.name).join('、') + '离核心较远，入夜前可选采集并点核心旁空地回防。';
    }
    $('charges').textContent =
      '今日剩 ' +
      (2 - st.used.length) +
      ' 次' +
      (st.discount ? ' · 建造折扣生效' : '') +
      (st.boost ? ' · 增伤中' : '');
    $('powers').replaceChildren(
      ...engine.availablePowers().map((k) => {
        const button = document.createElement('button');
        button.dataset.power = k;
        button.textContent = powers[k] + (k === 'double' ? ' · ' + SUBJECT_INFO[st.lastMine].name : '');
        return button;
      })
    );
    renderCombat(st);
    inspect();
    const slots = [
      {
        id: 'pickaxe',
        icon: '⛏️',
        name: '采集',
        cost: '移动',
        desc: '点矿采集 · 点空地移动 · 点建筑查看射程与升级'
      },
      ...Object.values(BUILD_ITEMS)
        .filter((b) => !b.chapter || b.chapter <= chapter)
        .map((b) => ({
          ...b,
          cost: Object.entries(engine.cost(b))
            .map(([k, v]) => v + units[k])
            .join(' ')
        })),
      {
        id: 'remove',
        icon: '🛠️',
        name: '拆除',
        cost: st.perks.includes('salvage') ? '返还一半' : '不返还',
        desc: '点已有建筑直接拆除'
      }
    ];
    $('tool-tip').textContent = day ? slots.find((b) => b.id === st.selectedTool)?.desc : '';
    document.querySelector('.hotbar-wrap').hidden = !day;
    $('hotbar').innerHTML = slots
      .map(
        (s) => `
      <button class="slot ${st.selectedTool === s.id ? 'active' : ''}" title="${s.desc}" data-tool="${s.id}" type="button">
        <span class="slot-icon">${s.icon}</span>
        <span class="slot-name">${s.name}</span>
        <span class="slot-cost">${s.cost}</span>
      </button>
    `
      )
      .join('');
    $('hotbar')
      .querySelectorAll('.slot')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          resetSelection();
          engine.selectTool(btn.dataset.tool);
          renderAll();
        });
      });

    const craftBtn = $('btn-craft-sword');
    if (st.swordLevel === 1) {
      craftBtn.textContent = '⚒️ 合成铁剑 (3石2木)';
      craftBtn.disabled = !engine.hasCost({ stone: 3, wood: 2 });
    } else if (st.swordLevel === 2) {
      craftBtn.textContent = '⚒️ 附魔钻石剑 (2钻1书)';
      craftBtn.disabled = !engine.hasCost({ diamond: 2, book: 1 });
    } else {
      craftBtn.textContent = '✨ 满级附魔钻石剑';
      craftBtn.disabled = true;
    }

    // 背包
    const inv = st.inventory;
    const invList = [
      { icon: '🪵', val: inv.wood, label: '原木' },
      { icon: '🪨', val: inv.stone, label: '石头' },
      { icon: '💎', val: inv.diamond, label: '钻石' },
      { icon: '🔴', val: inv.redstone, label: '红石' },
      { icon: '📘', val: inv.book, label: '附魔书' }
    ];
    $('inventory-grid').innerHTML = invList
      .map(
        (i) => `
      <div class="inv-cell">
        <span>${i.icon}</span>
        <b>${i.val}</b>
        <small>${i.label}</small>
      </div>
    `
      )
      .join('');

    $('streak-badge').textContent = `🔥 连对 ${st.streak}`;
    $('wrong-count').textContent = `错题 ${st.wrongPool.length}`;
    $('score-badge').textContent = `积分 ${st.score}`;

    $('stats-row').innerHTML = Object.values(SUBJECT_INFO)
      .map((s) => {
        const stat = st.stats[s.id];
        return `<div class="stat-item"><span>${s.icon} ${s.name}</span><b>${stat.correct}/${stat.total}</b></div>`;
      })
      .join('');

    $('log-list').replaceChildren(
      ...st.logs.map((text) => {
        const line = document.createElement('div');
        line.className = 'log-line';
        line.textContent = text;
        return line;
      })
    );

    $('btn-ctrl-p0').classList.toggle('active', st.activePointerPlayer === 0);
    $('btn-ctrl-p1').classList.toggle('active', st.activePointerPlayer === 1);

    // 夜晚警报条 & 战败结算遮罩
    $('night-banner').hidden = st.phase !== 'night';
    const over = $('gameover-overlay');
    if (st.phase === 'gameover' || st.phase === 'victory') {
      over.querySelector('h3').textContent =
        st.phase === 'victory' ? '🏆 五章通关！守住了 25 夜' : '💥 基地核心被攻破了！';
      phasePill.textContent = st.phase === 'victory' ? '🏆 五章通关' : phasePill.textContent;
      const right = Object.values(st.stats).reduce((a, s) => a + s.correct, 0);
      const total = Object.values(st.stats).reduce((a, s) => a + s.total, 0);
      $('gameover-summary').textContent =
        `坚持到第 ${st.day} 天，共消灭 ${st.defeatedMobs} 只怪物。` +
        (total ? `答对 ${right}/${total} 道知识题。` : '');
      over.hidden = false;
    } else {
      over.hidden = true;
    }
  }

  let activeQuizRef = null;
  let activeQuizTimer = null;

  function syncQuizDialog() {
    const dlg = $('dialog-quiz');
    const quiz = engine.state.quiz;
    if (!quiz) {
      if (activeQuizTimer) { activeQuizTimer.dispose(); activeQuizTimer = null; }
      activeQuizRef = null;
      if (dlg.open) dlg.close();
      return;
    }
    if (quiz !== activeQuizRef) {
      if (activeQuizTimer) activeQuizTimer.dispose();
      activeQuizRef = quiz;
      activeQuizTimer = window.PlayLearnQuizUI && window.PlayLearnQuizUI.createQuestionTimer
        ? window.PlayLearnQuizUI.createQuestionTimer()
        : null;
    }
    const q = quiz.question;
    const subj = SUBJECT_INFO[quiz.subject];
    $('quiz-title').textContent = quiz.title;
    $('quiz-tag').textContent = `${subj.icon} ${subj.name} · ${q.tag || ''}`;
    $('quiz-prompt').textContent = q.prompt;

    const speakBtn = $('quiz-speak');
    const isAudioTask = q.inputMode === 'audio-choice' || q.inputMode === 'spell';
    const canSpeak = q.speakText && (isAudioTask || q.prompt.includes(q.speakText));
    if (canSpeak) {
      speakBtn.hidden = false;
      speakBtn.textContent = isAudioTask ? '🔊 再听发音（慢速再点一次）' : '🔊 听英语发音';
      let slowNext = false;
      speakBtn.onclick = () => {
        if (window.PlayLearnQuizUI) window.PlayLearnQuizUI.speak(q.speakText, slowNext ? 0.7 : 0.95);
        else speakEnglish(q.speakText);
        if (isAudioTask) slowNext = !slowNext;
      };
      if (isAudioTask && !dlg.open && window.PlayLearnQuizUI) {
        window.PlayLearnQuizUI.speak(q.speakText, 0.92);
      }
    } else {
      speakBtn.hidden = true;
    }

    const letters = ['A', 'B', 'C', 'D'];
    const handleAnswer = (optIdx) => {
      const responseMs = activeQuizTimer ? activeQuizTimer.consumeFirstAttemptMs() : null;
      const res = engine.submitQuizAnswer(optIdx, { responseMs });
      if (res) {
        if (window.PlayLearnAudio) window.PlayLearnAudio.play(res.correct ? 'correct' : 'wrong');
        showToast(res.correct ? `✅ ${res.msg}` : `💡 ${res.msg}（${res.explain}）`);
      }
      renderAll();
    };

    const renderChoices = () => {
      $('quiz-options').innerHTML = q.options
        .map(
          (opt, idx) => `
        <button class="quiz-opt" data-opt="${idx}" type="button">
          <span>${letters[idx]}.</span>
          <span>${opt}</span>
        </button>
      `
        )
        .join('');

      $('quiz-options')
        .querySelectorAll('.quiz-opt')
        .forEach((btn) => {
          btn.addEventListener('click', () => handleAnswer(Number(btn.dataset.opt)));
        });
    };

    if (!(window.PlayLearnQuizUI && window.PlayLearnQuizUI.renderInteractiveInput($('quiz-options'), q, handleAnswer, renderChoices))) {
      renderChoices();
    }

    if (!dlg.open) dlg.showModal();
  }

  const renderVillage = window.setupVillage(engine, renderAll);
  const renderExpedition = window.setupExpedition(engine, renderAll);

  function renderAll() {
    const active = selected || preview;
    if (engine.state.phase !== 'day' || (active && engine.state.grid[active.y][active.x] !== active))
      resetSelection();
    drawWorld();
    renderHud();
    syncQuizDialog();
    renderExpedition();
    renderVillage();
  }

  // 点击 2.5D 地图交互（支持鼠标与 iPad 触控）
  let touch = false;
  canvas.onpointerdown = (e) => {
    touch = e.pointerType === 'touch';
  };
  canvas.onpointermove = (e) => {
    if (e.pointerType === 'touch' || engine.state.phase !== 'day' || selected || preview) return;
    const cell =
      engine.state.grid[Math.floor((e.offsetY * GRID_H) / canvas.clientHeight)]?.[
        Math.floor((e.offsetX * GRID_W) / canvas.clientWidth)
      ];
    if (cell !== hover) {
      hover = cell;
      drawWorld();
    }
  };
  canvas.onpointerleave = () => {
    hover = null;
    drawWorld();
  };
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const gx = Math.floor(((e.clientX - rect.left) * scaleX) / TILE_W);
    const gy = Math.floor(((e.clientY - rect.top) * scaleY) / TILE_H);
    const st = engine.state,
      cell = st.grid[gy]?.[gx];
    resetSelection();
    if (st.phase === 'day' && BUILD_ITEMS[cell?.block?.type] && st.selectedTool !== 'remove') {
      selected = cell;
      renderAll();
      return;
    }
    if (st.phase === 'day' && cell && !cell.block && touch && BUILD_ITEMS[st.selectedTool]?.tower) {
      preview = cell;
      renderAll();
      return;
    }
    const res = engine.interactAt(gx, gy);
    if (!res.ok && res.reason) {
      showToast(res.reason);
    }
    renderAll();
  });

  // 亲子双人同屏键盘控制：P1 WASD，P2 方向键
  window.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;

    const key = e.key.toLowerCase();
    if (key === 'p' && engine.state.phase === 'night' && !e.repeat) {
      e.preventDefault();
      engine.togglePause();
      renderAll();
      return;
    }
    if (e.key === 'Tab' && !e.repeat) {
      e.preventDefault();
      engine.setActivePointerPlayer(engine.state.activePointerPlayer === 0 ? 1 : 0);
      renderAll();
      return;
    }
    if ((key === 'q' || key === 'l') && engine.state.phase === 'night') {
      const i = key === 'q' ? 0 : 1;
      if (!e.repeat && !$('skill' + i).disabled) cast(i);
      return;
    }
    let handled = false;
    if (key === 'w') handled = engine.movePlayer(0, 0, -1);
    else if (key === 's') handled = engine.movePlayer(0, 0, 1);
    else if (key === 'a') handled = engine.movePlayer(0, -1, 0);
    else if (key === 'd') handled = engine.movePlayer(0, 1, 0);
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      handled = engine.movePlayer(1, 0, -1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      handled = engine.movePlayer(1, 0, 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handled = engine.movePlayer(1, -1, 0);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handled = engine.movePlayer(1, 1, 0);
    }

    if (handled) renderAll();
  });

  $('btn-night').addEventListener('click', () => {
    if (engine.state.phase === 'night') {
      engine.togglePause();
    } else engine.startNight();
    renderAll();
  });

  $('btn-craft-sword').addEventListener('click', () => {
    const res = engine.craftSwordUpgrade();
    showToast(res.ok ? '⚒️ 武器升级成功！' : res.reason);
    renderAll();
  });

  $('btn-ctrl-p0').addEventListener('click', () => {
    engine.setActivePointerPlayer(0);
    renderAll();
  });
  $('btn-ctrl-p1').addEventListener('click', () => {
    engine.setActivePointerPlayer(1);
    renderAll();
  });

  $('dialog-quiz').addEventListener('cancel', (e) => {
    e.preventDefault();
    engine.cancelQuiz();
    renderAll();
  });
  $('quiz-cancel').addEventListener('click', () => {
    engine.cancelQuiz();
    renderAll();
  });

  $('btn-restart').addEventListener('click', () => $('dialog-restart').showModal());
  $('restart-cancel').addEventListener('click', () => $('dialog-restart').close());
  $('restart-confirm').addEventListener('click', () => {
    engine.restart({ keepWrong: true });
    $('dialog-restart').close();
    renderAll();
  });
  $('btn-gameover-retry').addEventListener('click', () => {
    engine.restart({ keepWrong: true });
    renderAll();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && engine.state.phase === 'night' && !engine.state.paused) {
      engine.togglePause();
      renderAll();
    }
  });

  // 夜晚每 1.5 秒推进一次箭塔与怪物行动（答题弹窗打开时自动暂停，不催孩子！）
  setInterval(() => {
    if (
      engine.state.phase === 'night' &&
      !engine.state.paused &&
      !document.hidden &&
      !engine.state.quiz &&
      !$('dialog-restart').open
    ) {
      const { turretShots } = engine.stepMobs();
      activeLasers = turretShots || [];
      renderAll();
      if (activeLasers.length > 0) {
        setTimeout(() => {
          activeLasers = [];
          drawWorld();
        }, 350);
      }
    }
  }, 1500);

  if (window.PlayLearnAudio) {
    window.PlayLearnAudio.bindToggleButton($('btn-audio'));
  }

  renderAll();
})();
