window.setupVillage = function (engine, renderAll) {
  const { crops, people, jobs, products, resources, foods, prices } = window.BlockVillage;
  const $ = (id) => document.getElementById(id),
    home = engine.village,
    dlg = $('village'),
    panel = $('home-panel');
  let page = 'fields',
    clearing = null;
  const node = (tag, text, cls = '') => {
    const element = document.createElement(tag);
    element.textContent = text;
    element.className = cls;
    return element;
  };
  function act(text, fn, disabled = false) {
    const b = node('button', text);
    b.disabled = disabled;
    b.onclick = () => {
      clearing = null;
      fn();
      renderAll();
    };
    return b;
  }
  function select(label, options, value, fn) {
    const el = node('select', '');
    el.setAttribute('aria-label', label);
    for (const [key, name] of Object.entries(options)) el.add(new Option(name, key));
    el.value = value;
    el.onchange = () => {
      fn(el.value);
      renderAll();
    };
    return el;
  }
  function card(title, note) {
    const el = node('article', '');
    el.append(node('h3', title), node('p', note));
    panel.append(el);
    return el;
  }
  function hint(text) {
    panel.append(node('p', text, 'home-hint'));
  }
  function fields(v) {
    const slots = home.plots;
    hint(
      v.roles.includes('gardener')
        ? '农夫已上岗，成熟时自动收获并补种。想换作物时可清田。'
        : '成熟后点收获，或安排农夫自动收种。'
    );
    v.fields.forEach((f, i) => {
      const locked = i >= slots,
        crop = crops[f?.kind];
      const el = card(
        '第 ' + (i + 1) + ' 块田 · ' + (crop?.name || '空地'),
        locked
          ? (i === 1 ? '在基地建造农场解锁' : '将农场升至 II 级解锁') + (f ? '，作物已保留' : '')
          : f
            ? (f.left ? '还需 ' + f.left + ' 夜' : '可以收获') +
              ' · 产量 ' +
              (crop.yield + Number(home.specialist('gardener')))
            : '免费播种 · 生长夜数 / 产量'
      );
      const field = node('div', '', 'field-view');
      const plant = f ? (f.left ? (f.left === crop.days ? '🌱' : '🌿') : crop.icon) : '';
      for (let n = 0; n < 6; n++) field.append(node('span', plant));
      el.prepend(field);
      if (locked) {
        el.classList.add('closed');
        return;
      }
      if (!f) {
        for (const [k, item] of Object.entries(crops)) {
          const btn = act(
            item.icon +
              ' ' +
              item.name +
              ' · ' +
              item.days +
              ' 夜 / ' +
              (item.yield + Number(home.specialist('gardener'))) +
              ' 份',
            () => home.field(i, k)
          );
          btn.dataset.sow = k;
          el.append(btn);
        }
      } else if (!f.left) {
        el.append(act('收获 ' + crop.icon, () => home.field(i, 'harvest')));
      } else if (clearing === i) {
        el.append(
          node('small', '清田会失去本次生长进度。'),
          act('确认清田', () => home.clear(i)),
          act('保留作物', () => {})
        );
      } else
        el.append(
          act('换作物', () => {
            clearing = i;
          })
        );
    });
    hint('累计收获 ' + v.harvests + ' 份 · 农场受损被毁时，扩建田暂停生长，重建后恢复。');
  }
  function residents(v) {
    hint('每个岗位仅限一人。选中已有人负责的岗位，两位村民会交换工作。');
    people.forEach((person, i) => {
      const role = v.roles[i];
      const el = card(
        person.icon + ' ' + person.name,
        jobs[person.gift].split(' · ')[0] + '特长 · ' + person.bonus
      );
      if (!role) {
        const next = i === v.roles.length;
        const b = act(
          next ? '邀请入住 · ' + person.fee + ' 金币' : '先邀请' + people[i - 1].name,
          () => home.hire(),
          !next || v.coins < person.fee
        );
        b.dataset.hire = i;
        el.append(b);
        return;
      }
      const sel = select(person.name + '的岗位', jobs, role, (k) => home.assign(i, k));
      sel.dataset.role = i;
      el.append(sel);
      if (role === person.gift) el.append(node('small', '★ 特长生效'));
      if (role === 'miner') {
        el.append(
          select('采集材料', { wood: '原木', stone: '石头', redstone: '红石' }, v.mine, (k) =>
            home.setPlan('mine', k)
          ),
          node(
            'p',
            '每晚 +' +
              home.miningYield +
              ' ' +
              resources[v.mine] +
              (home.factory ? '，含工厂加成' : '，建工厂可再 +1')
          )
        );
      }
      if (role === 'gardener') el.append(node('p', '自动收获全部成熟作物并补种。'));
      if (role === 'cook') {
        el.append(
          select(
            '自动加工',
            Object.fromEntries(Object.entries(products).map(([k, item]) => [k, item.name])),
            v.recipe,
            (k) => home.setPlan('recipe', k)
          )
        );
        const item = products[v.recipe];
        el.append(
          node(
            'p',
            '每晚用 ' +
              item.count +
              ' ' +
              crops[item.input].name +
              ' 做 ' +
              (home.specialist('cook') ? 2 : 1) +
              ' 份，缺料停工。'
          )
        );
      }
    });
  }
  function kitchen(v) {
    hint('手动每次做 1 份，或到村民页安排厨师。每种食物每天可用一次。');
    for (const [k, item] of Object.entries(products)) {
      const el = card(item.icon + ' ' + item.name + ' ×' + v.stock[k], item.desc);
      const btn = act(
        '制作 · ' + item.count + ' ' + crops[item.input].name,
        () => home.cook(k),
        v.stock[item.input] < item.count
      );
      btn.dataset.cook = k;
      const label = v.used.includes(k)
        ? '今天已用'
        : k === 'bread' && !engine.state.adventure
          ? '先出发探险'
          : k === 'soup' && engine.state.coreHp === engine.state.maxCoreHp
            ? '核心已满'
            : '使用一份';
      const use = act(label, () => home.eat(k), !home.usable(k));
      use.dataset.eat = k;
      el.append(btn, use);
    }
  }
  function market(v) {
    hint(
      '今日收购 · ' +
        crops[home.order].name +
        (v.orders.special ? ' 首份加价已领取' : ' 首份多得 3 金币') +
        '。商品每天各限购一组。'
    );
    hint(
      '共享背包 · ' +
        Object.entries(resources)
          .map(([key, name]) => name + ' ' + engine.state.inventory[key])
          .join(' / ')
    );
    const order = card('📦 村庄订单', '交付 5 ' + resources[home.sale] + ' 换 4 金币，每天一次。');
    const deliver = act(
      v.orders.supply ? '今日已交付' : '交付 · 库存 ' + engine.state.inventory[home.sale],
      () => home.trade('supply', home.sale),
      v.orders.supply || engine.state.inventory[home.sale] < 5
    );
    deliver.id = 'deliver';
    order.append(deliver);
    const sell = card('🧺 出售', '每次出售 1 份，价格单位为金币。');
    for (const [k, item] of Object.entries(foods)) {
      const b = act(
        item.icon + ' ' + item.name + '  +' + home.price(k),
        () => home.trade('sell', k),
        !v.stock[k]
      );
      b.dataset.sell = k;
      sell.append(b);
    }
    const buy = card('🏪 购入', '直接放入守城共享背包。');
    for (const [k, [n, price]] of Object.entries(prices)) {
      const b = act(
        resources[k] + ' ×' + n + (v.orders[k] ? ' · 已售完' : ' · ' + price + ' 金币'),
        () => home.trade('buy', k),
        v.orders[k] || v.coins < price
      );
      b.dataset.buy = k;
      buy.append(b);
    }
  }
  function draw() {
    const v = home.v;
    $('home-day').textContent = '第 ' + engine.state.day + ' 天 · ' + v.roles.length + ' 位村民';
    $('home-title').textContent = home.title;
    $('home-gold').textContent = '🪙 ' + v.coins + ' 金币';
    $('home-warehouse').replaceChildren(
      ...Object.entries(foods).map(([k, item]) => {
        const label = node('span', item.icon + ' ' + v.stock[k]);
        label.title = item.name;
        return label;
      })
    );
    for (const b of dlg.querySelectorAll('[data-home]')) b.ariaPressed = String(b.dataset.home === page);
    panel.replaceChildren();
    ({ fields, jobs: residents, kitchen, market })[page](v);
    $('home-notice').textContent =
      engine.state.day === 25 ? '最终夜后没有黎明。可使用现有库存支援决战。 ' + v.notice : v.notice;
    $('home-yesterday').textContent = v.delivery.length ? '今晨 · ' + v.delivery.join(' / ') : '';
  }
  for (const b of dlg.querySelectorAll('[data-home]'))
    b.onclick = () => {
      page = b.dataset.home;
      clearing = null;
      draw();
      dlg.scrollTop = 0;
    };
  $('home-open').onclick = () => {
    if (!home.active) return;
    page = 'fields';
    clearing = null;
    draw();
    dlg.showModal();
    dlg.scrollTop = 0;
  };
  $('home-close').onclick = () => dlg.close();
  return () => {
    const v = home.v;
    $('home-open').hidden = !home.active;
    $('home-open').textContent =
      '🏡 家园 · ' +
      v.coins +
      ' 金' +
      (v.fields.slice(0, home.plots).some((f) => f?.left === 0) ? ' 可收获' : '');
    if (dlg.open) draw();
  };
};
