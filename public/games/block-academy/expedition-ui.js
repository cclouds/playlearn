window.setupExpedition = function (engine, renderAll) {
  const {
    gear,
    pets,
    forms,
    recipes,
    forgeCost,
    evolutionCost,
    bondGoal,
    tiles,
    biomes,
    biome,
    id,
    xy,
    symbols
  } = window.BlockExpedition;
  const $ = (id) => document.getElementById(id);
  const exp = engine.expedition,
    dlg = $('expedition'),
    land = $('land'),
    atlas = $('atlas');
  const ctx = land.getContext('2d'),
    mini = atlas.getContext('2d');
  let camera = null,
    left,
    top,
    step;
  const location = (n) => xy(n).join(', ');
  const button = (text, fn) => {
    const b = document.createElement('button');
    b.textContent = text;
    b.onclick = fn;
    return b;
  };
  const marker = (site) => (site.kind === 'pet' ? pets[site.pet] : tiles[site.kind]);
  const visible = (n) => exp.a.seen[n] && exp.a.sites[n] && !exp.a.sites[n].done;
  function tile(x, y, color, icon) {
    const X = x * step,
      Y = y * step;
    ctx.fillStyle = color;
    ctx.fillRect(X + 1, Y + 1, step - 2, step - 2);
    ctx.fillStyle = '#08182844';
    ctx.fillRect(X + 1, Y + step - 7, step - 2, 6);
    ctx.fillStyle = '#fff2';
    ctx.fillRect(X + 2, Y + 1, step - 4, 3);
    if (!icon && color !== '#1b2b41' && color !== '#20324b') {
      const t = (x * 47 + y * 17) % 31;
      ctx.fillStyle = '#ffffff24';
      ctx.fillRect(X + 9 + t, Y + 11 + t, 5, 3);
      ctx.fillRect(X + 5 + t, Y + 6 + t, 3, 4);
      ctx.fillStyle = '#12283b33';
      ctx.fillRect(X + 14 + t, Y + 13 + t, 5, 3);
    }
    if (icon) {
      ctx.font = Math.round(step * 0.52) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(icon, X + step * 0.5, Y + step * 0.45);
    }
  }
  function draw() {
    const a = exp.a,
      c = exp.cave;
    const [cx, cy] = xy(camera ?? a.pos);
    left = c ? 0 : Math.min(45, Math.max(0, cx - 7));
    top = c ? 0 : Math.min(49, Math.max(0, cy - 5));
    step = c ? 80 : 60;
    if (land.width !== (c ? 880 : 900)) {
      land.width = c ? 880 : 900;
      land.height = c ? 720 : 660;
    }
    ctx.fillStyle = '#0b1524';
    ctx.fillRect(0, 0, land.width, land.height);
    for (let y = 0; y < (c ? 9 : 11); y++)
      for (let x = 0; x < (c ? 11 : 15); x++) {
        const n = id(x + left, y + top);
        const hash = (n * 71 + Math.floor(n / 60) * 43) % 101;
        const here = (c ? c.pos : a.pos) === n;
        if (c) {
          const k = c.cells[n];
          tile(x, y, k ? '#887868' : hash % 3 ? '#344057' : '#3b4960', tiles[k]?.[0]);
          if (!k && hash % 5 === 0) tile(x, y, '#394964', '✦');
        } else if (!a.seen[n]) {
          tile(x, y, hash % 3 ? '#1b2b41' : '#20324b', hash % 11 === 0 ? '·' : '');
        } else {
          const [, color, tree] = biomes[biome(n)];
          tile(x, y, color, visible(n) ? marker(a.sites[n])[0] : hash % 7 === 0 ? tree : '');
        }
        if (here) {
          ctx.strokeStyle = '#ffe68c';
          ctx.lineWidth = 4;
          ctx.strokeRect(x * step + 3, y * step + 3, step - 6, step - 6);
          ctx.fillStyle = '#112640';
          ctx.beginPath();
          ctx.arc((x + 0.5) * step, (y + 0.5) * step, step * 0.36, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = step * 0.47 + 'px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🧭', (x + 0.5) * step, (y + 0.5) * step);
          engine.state.players.forEach((p, i) => {
            if (!p.pet) return;
            ctx.font = '20px sans-serif';
            ctx.fillText(exp.petInfo(p.pet)[0], x * step + (i ? 0.83 : 0.17) * step, (y + 0.78) * step);
          });
        }
      }
    mini.fillStyle = '#0c192a';
    mini.fillRect(0, 0, 240, 240);
    for (const key in a.seen) {
      const n = Number(key),
        [x, y] = xy(n);
      mini.fillStyle = visible(n) ? '#ffe89b' : biomes[biome(n)][1];
      mini.fillRect(x * 4, y * 4, 4, 4);
    }
    if (!c) {
      mini.strokeStyle = '#c2edff';
      mini.strokeRect(left * 4 + 0.5, top * 4 + 0.5, 59, 43);
    }
    const [x, y] = xy(a.pos);
    mini.fillStyle = '#fff';
    mini.fillRect(x * 4 - 2, y * 4 - 2, 8, 8);
  }
  function walk(n) {
    if (!exp.move(n)) {
      $('discovery').textContent = exp.cave
        ? '走向相邻通道，遇到障碍请先清理或后退。'
        : '只能前往已照亮且体力足够的格子。';
      return;
    }
    camera = null;
    render();
  }
  function cellAt(e, cols, rows) {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      Math.floor(((e.clientX - r.left) * cols) / r.width),
      Math.floor(((e.clientY - r.top) * rows) / r.height)
    ];
  }
  land.onclick = (e) => {
    const [x, y] = cellAt(e, exp.cave ? 11 : 15, exp.cave ? 9 : 11);
    const n = id(x + left, y + top);
    if (n !== (exp.cave?.pos ?? exp.a.pos)) walk(n);
  };
  atlas.onclick = (e) => {
    if (exp.cave) return;
    camera = id(...cellAt(e, 60, 60));
    draw();
  };
  $('recenter').onclick = () => {
    camera = null;
    draw();
  };
  $('portal').onchange = (e) => {
    if (exp.warp(Number(e.target.value))) {
      camera = null;
      render();
    }
    e.target.blur();
  };
  window.addEventListener('keydown', (e) => {
    if (
      !dlg.open ||
      $('collection').open ||
      e.target.tagName === 'SELECT' ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    const key = e.key.toLowerCase();
    const direction = {
      w: -60,
      a: -1,
      s: 60,
      d: 1,
      arrowup: -60,
      arrowleft: -1,
      arrowdown: 60,
      arrowright: 1
    }[key];
    if (!direction) return;
    e.preventDefault();
    const pos = exp.cave?.pos ?? exp.a.pos;
    if ((pos % 60 === 0 && direction === -1) || (pos % 60 === 59 && direction === 1)) return;
    walk(pos + direction);
  });
  function close() {
    exp.leave();
    camera = null;
    dlg.close();
    renderAll();
  }
  $('return-home').onclick = close;
  dlg.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  $('explore').onclick = () => {
    if (exp.open()) render();
  };
  function actions() {
    const c = exp.cave,
      site = exp.site,
      box = $('site-actions');
    box.replaceChildren();
    const add = (label, cmd, cost = 0) => {
      const b = button(label + (cost ? ' · ' + cost + ' 体力' : ''), () => {
        if (exp.act(cmd)) {
          camera = null;
          render();
        }
      });
      b.disabled = exp.a.energy < cost;
      b.dataset.act = cmd;
      box.append(b);
    };
    if (site && !site.done) {
      const k = site.kind;
      if (k === 'ruin') {
        const code = document.createElement('strong');
        code.textContent = '按顺序触摸 ' + site.code.join(' ') + '  ' + site.progress + '/3';
        box.append(code);
        for (const icon of symbols) add(icon, icon);
      }
      if (k === 'cave') add('⛏️ 进入矿洞', 'enter');
      if (k === 'pet')
        add(
          '捕捉 ' + pets[site.pet][1] + ' · ' + (site.tries || exp.guaranteed ? '必得' : '65%'),
          k,
          exp.cost(k)
        );
      const labels = {
        chest: '🎁 打开宝箱',
        guard: '⚔️ 击退守卫并取宝',
        ore: '💎 开采晶矿',
        rock: '🪨 清理碎石'
      };
      if (labels[k]) add(labels[k], k, exp.cost(k));
    }
    if (c) add('返回洞口', 'exit');
    if (!box.children.length)
      box.textContent = site?.done ? '这里已经探索完毕。' : '点击标记前往目标，或沿亮格继续探索。';
  }
  const book = $('collection'),
    confirm = $('recipe-confirm');
  let tab = 'pets';
  const text = (tag, content) => {
    const el = document.createElement(tag);
    el.textContent = content;
    return el;
  };
  function ask(key, craft) {
    const output = craft ? gear[key].slice(1) : forms[key];
    $('recipe-name').textContent = output[0] + ' ' + output[1];
    $('recipient-label').hidden = !craft;
    $('recipe-cost').textContent = craft
      ? '消耗 ' + recipeText(key) + '。' + output[2] + '。'
      : '消耗 ' + evolutionCost.diamond + ' 钻石，' + pets[key][1] + ' 将进化。' + output[2] + '。';
    const recipient = $('recipient');
    recipient.value = '0';
    const update = () => {
      if (!craft) {
        $('recipe-notice').textContent = '进化持续到本局结束，出战位置不变。';
        return;
      }
      const i = Number(recipient.value),
        p = engine.state.players[i];
      const plan = exp.forgePlan(key, i);
      const worn = plan.map((r) => engine.state.players[r.i].name + '的' + gear[r.item][2]);
      const old = p.gear?.[gear[key][0]];
      const keep = old && !plan.some((r) => r.i === i && r.item === old);
      $('recipe-notice').textContent =
        (worn.length ? '将消耗已穿戴的装备，包括' + worn.join('、') + '。' : '材料均从背包取出。') +
        p.name +
        ' 将穿戴成品。' +
        (keep ? gear[old][2] + ' 会放回背包。' : '');
    };
    recipient.onchange = update;
    update();
    $('recipe-accept').textContent = craft ? '确认合成' : '确认进化';
    $('recipe-accept').onclick = () => {
      const ok = craft ? exp.forge(key, Number(recipient.value)) : exp.evolve(key);
      confirm.close();
      renderAll();
      drawBook(ok ? exp.a.message : '条件不足，材料未扣除。');
    };
    confirm.showModal();
  }
  $('recipe-cancel').onclick = () => confirm.close();
  const recipeText = (key) =>
    exp
      .ingredients(key)
      .map(([k, n]) => gear[k][2] + ' ×' + n)
      .join(' + ') +
    ' + ' +
    forgeCost.redstone +
    ' 红石';
  function petCard(k) {
    const a = exp.a,
      owned = a?.owned.includes(k),
      done = exp.evolved(k);
    const logged = exp.collection.pets.includes(k),
      unlocked = exp.collection.forms.includes(k);
    const sighting = a && Object.entries(a.sites).find(([n, v]) => v.pet === k && a.seen[n] && !v.done);
    const card = document.createElement('article');
    card.className = done ? 'gold' : owned ? 'ready' : '';
    const [icon, name, desc] = exp.petInfo(k);
    const status = done
      ? '本局已进化'
      : owned
        ? '本局已收服'
        : sighting
          ? '已发现 · ' + location(+sighting[0])
          : logged
            ? '曾收服'
            : '待发现';
    card.append(text('small', status), text('h3', icon + ' ' + name), text('p', desc));
    if (done) {
      card.append(text('b', pets[k][1] + ' → ' + name));
    } else {
      card.append(text('b', (unlocked ? '★ ' : '☆ ') + forms[k][1] + ' · ' + forms[k][2]));
      if (owned) {
        const bond = exp.bond(k);
        const bar = document.createElement('progress');
        bar.value = bond;
        bar.max = bondGoal;
        bar.setAttribute('aria-label', '亲密度');
        const btn = button(
          '亲密 ' + bond + '/' + bondGoal + ' · 进化需 ' + evolutionCost.diamond + ' 钻',
          () => ask(k, false)
        );
        btn.dataset.evolve = k;
        btn.disabled = !exp.canEvolve(k);
        card.append(bar, btn);
      } else card.append(text('p', sighting ? '前往标记坐标捕捉' : '探索野外，点亮迷雾寻找伙伴'));
    }
    return card;
  }
  function gearCard(key) {
    const [slot, icon, name, desc] = gear[key];
    const card = document.createElement('article'),
      owned = exp.a?.bag[key] || 0;
    const logged = exp.collection.gear.includes(key);
    card.className = owned ? 'gold' : exp.canForge(key) ? 'ready' : '';
    card.append(
      text('small', slot + ' · ' + (logged ? '★ 已收录' : '☆ 未收录') + ' · 本局 ' + owned + '/2'),
      text('h3', icon + ' ' + name),
      text('p', desc)
    );
    if (recipes[key]) {
      const missing = [];
      for (const [k, n] of exp.ingredients(key)) {
        const need = n - (exp.a?.bag[k] || 0);
        if (need > 0) missing.push(gear[k][2] + ' ×' + need);
      }
      const red = forgeCost.redstone - engine.state.inventory.redstone;
      if (red > 0) missing.push(red + ' 红石');
      const label =
        owned >= 2
          ? '已达上限'
          : missing.length
            ? '还缺 ' + missing.join('、')
            : exp.canTrain
              ? '选择穿戴者并合成'
              : '白天可合成';
      const btn = button(label, () => ask(key, true));
      btn.disabled = !exp.canForge(key);
      btn.dataset.forge = key;
      card.append(text('b', recipeText(key)), btn);
    } else card.append(text('b', '来源 · 宝箱、遗迹或矿洞守卫'));
    return card;
  }
  function drawBook(feedback = '') {
    const training = tab === 'pets',
      s = engine.state,
      log = exp.collection;
    $('pets-tab').ariaPressed = String(training);
    $('gear-tab').ariaPressed = String(!training);
    $('book-info').textContent = training
      ? '收服 ' +
        log.pets.length +
        '/6 · 进化 ' +
        log.forms.length +
        '/6 · 💎 ' +
        s.inventory.diamond +
        ' 钻石。出战伙伴每次取宝或守夜成功，亲密度 +1。'
      : '收录 ' +
        log.gear.length +
        '/' +
        Object.keys(gear).length +
        ' · 🔴 ' +
        s.inventory.redstone +
        ' 红石。优先消耗闲置件，穿戴中的材料也计入数量。';
    $('book-feedback').textContent = feedback;
    const keys = training ? Object.keys(pets) : Object.keys(gear);
    const priority = (k) =>
      training ? (exp.a?.owned.includes(k) ? 0 : 1) : exp.canForge(k) ? 0 : recipes[k] ? 1 : 2;
    keys.sort((a, b) => priority(a) - priority(b));
    $('book-cards').replaceChildren(...keys.map(training ? petCard : gearCard));
    book.scrollTop = 0;
  }
  $('pets-tab').onclick = () => {
    tab = 'pets';
    drawBook();
  };
  $('gear-tab').onclick = () => {
    tab = 'gear';
    drawBook();
  };
  $('base-book').onclick = $('field-book').onclick = () => {
    tab = 'pets';
    drawBook();
    book.showModal();
  };
  $('book-close').onclick = () => book.close();

  function roster() {
    const a = exp.a,
      box = $('roster');
    box.replaceChildren();
    for (const key of [...a.owned, ...Object.keys(a.bag)]) {
      const pet = pets[key] && exp.petInfo(key);
      const [icon, name, desc] = pet || gear[key].slice(1);
      const row = document.createElement('div'),
        label = document.createElement('span');
      label.textContent = icon + ' ' + name + (pet ? '' : ' ×' + a.bag[key]) + ' · ' + desc;
      if (pet && !exp.evolved(key)) label.textContent += ' · 亲密 ' + exp.bond(key) + '/' + bondGoal;
      row.append(label);
      engine.state.players.forEach((p, i) => {
        const active = pet ? p.pet === key : p.gear?.[gear[key][0]] === key;
        const b = button((active ? '✓ ' : '') + p.name, () => {
          exp.equip(i, key);
          render();
        });
        b.dataset.item = key;
        b.ariaPressed = String(active);
        row.append(b);
      });
      box.append(row);
    }
    if (!box.children.length) box.textContent = '寻找野生伙伴或打开宝箱，首次获得会自动出战。';
    else box.append('点击队员分配或卸下。同一件物品会转交，换装会替换原栏位。');
  }
  function render() {
    const a = exp.a,
      c = exp.cave;
    if (!dlg.open) dlg.showModal();
    $('coords').textContent = '第 ' + engine.state.day + ' 天  /  ' + location(a.pos) + '  /  60 × 60';
    $('area').textContent = c ? '地下矿洞' : biomes[biome(a.pos)][0];
    $('stamina').textContent = '⚡ ' + a.energy + ' 体力';
    $('discovery').textContent = a.energy ? a.message : a.message + ' 体力耗尽，回城守夜后恢复。';
    $('travel-tip').textContent = c
      ? '方向键或点相邻通道移动 · 随时可返回洞口'
      : '每格 1 体力 · 方向键或点地图移动 · 回城保留位置，黎明补充体力';
    $('survey').textContent = '已探索 ' + Object.keys(a.seen).length + ' 格';
    $('field-book').textContent = a.owned.some((k) => exp.canEvolve(k))
      ? '📖 图鉴与合成 · 可进化'
      : Object.keys(recipes).some((k) => exp.canForge(k))
        ? '📖 图鉴与合成 · 可合成'
        : '📖 图鉴与合成';
    $('legend').textContent = '伙伴 ' + a.owned.length + '/6 · 取宝 ' + a.looted + ' 次';
    $('portal-label').hidden = !!c;
    $('recenter').hidden = !!c;
    const portal = $('portal');
    portal.replaceChildren(new Option('选择已激活地点', ''));
    portal.options[0].disabled = true;
    for (const n of a.portals) portal.add(new Option(tiles[a.sites[n].kind][1] + ' · ' + location(n), n));
    const routes = $('route-list');
    routes.replaceChildren();
    if (!c) {
      const nearby = Object.keys(a.sites)
        .map(Number)
        .filter((n) => visible(n) && n !== a.pos && a.sites[n].kind !== 'home')
        .map((n) => ({
          n,
          cost: Math.abs((n % 60) - (a.pos % 60)) + Math.abs(Math.floor(n / 60) - Math.floor(a.pos / 60))
        }))
        .sort((l, r) => l.cost - r.cost)
        .slice(0, 5);
      for (const { n, cost } of nearby) {
        const site = a.sites[n],
          [icon, label] = marker(site);
        const b = button(icon + ' ' + label + ' · ' + cost + ' 格', () => walk(n));
        b.dataset.site = site.kind;
        b.disabled = cost > a.energy;
        routes.append(b);
      }
    }
    actions();
    roster();
    draw();
  }
  return () => {
    const s = engine.state,
      a = exp.a;
    $('base-book').hidden = s.phase === 'night';
    $('explore').hidden = s.phase !== 'day';
    $('explore').textContent = a ? '🧭 继续探险 · ' + a.energy : '🧭 出发探险';
    $('loadouts').textContent = s.players
      .map((p) => {
        const icons = [exp.petInfo(p.pet)?.[0], ...Object.values(p.gear || {}).map((k) => gear[k][1])].join(
          ''
        );
        return icons ? p.name + ' ' + icons : '';
      })
      .filter(Boolean)
      .join('  ·  ');
    if (exp.active) render();
  };
};
