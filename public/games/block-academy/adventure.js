/* 方块学园 · 野外远征 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BlockExpedition = factory();
})(globalThis, function () {
  const size = 60,
    home = 30 * size + 30,
    daily = 28;
  const pets = {
    wolf: ['🐺', '松针狼', '近身撕咬 · 每拍 1 伤害'],
    fox: ['🦊', '炭尾狐', '每三拍喷火 · 范围伤害 2'],
    owl: ['🦉', '星羽鸮', '地图视野扩大 2 格'],
    turtle: ['🐢', '青岩龟', '入夜时核心恢复 2'],
    rabbit: ['🐰', '晶耳兔', '开采晶矿额外获得 1 钻'],
    dragon: ['🐲', '云翼龙', '每两拍对空穿甲 · 伤害 3']
  };
  const forms = {
    wolf: ['🐺✨', '霜刃狼王', '近身穿甲 · 每拍 2 伤害'],
    fox: ['🦊🔥', '焰冠灵狐', '每两拍喷火 · 范围伤害 3'],
    owl: ['🦉🌙', '月冕鸮', '地图视野扩大 4 格'],
    turtle: ['🐢💠', '翡翠巨龟', '入夜时核心恢复 4'],
    rabbit: ['🐰💎', '星钻兔', '开采晶矿额外获得 2 钻'],
    dragon: ['🐉', '苍穹龙', '每两拍对空穿甲 · 伤害 5']
  };
  const bondGoal = 3;
  const evolutionCost = { diamond: 2 };
  const gear = {
    blade: ['武器', '🗡️', '黑曜短剑', '普攻 +1'],
    spear: ['武器', '🔱', '风羽长枪', '普攻距离 +1'],
    helm: ['头盔', '🪖', '矿工头盔', '矿洞破岩免体力'],
    mail: ['护甲', '🛡️', '铜叶甲', '入夜时核心恢复 1'],
    boots: ['鞋子', '🥾', '轻风靴', '黎明体力 +4'],
    charm: ['饰品', '🔮', '萤光坠', '捕捉成功率提升到 100%']
  };
  const drops = Object.keys(gear);
  const recipes = {
    saber: ['blade', 'blade'],
    lance: ['spear', 'spear'],
    crown: ['helm', 'helm'],
    plate: ['mail', 'mail'],
    wings: ['boots', 'boots'],
    pendant: ['charm', 'charm'],
    halberd: ['blade', 'spear'],
    visor: ['helm', 'charm']
  };
  const forgeCost = { redstone: 4 };
  Object.assign(gear, {
    saber: ['武器', '⚔️', '熔岩双刃', '普攻 +2，矿洞守卫消耗 −2'],
    lance: ['武器', '🪄', '天风长矛', '普攻距离 +2，普攻可对空'],
    crown: ['头盔', '👑', '晶矿王冠', '破岩免费，开采晶矿额外 +1 钻'],
    plate: ['护甲', '🛡️', '日耀重甲', '入夜时核心恢复 3'],
    wings: ['鞋子', '🪽', '飞羽靴', '黎明体力 +10'],
    pendant: ['饰品', '📿', '星辉项链', '捕捉必得且不耗体力'],
    halberd: ['武器', '🪓', '破阵戟', '普攻 +1、距离 +1，穿甲'],
    visor: ['头盔', '🥽', '寻踪镜', '捕捉必得，地图视野扩大 1 格']
  });
  const biomes = [
    ['松露森林', '#44865e', '🌲'],
    ['雪晶高地', '#88b7cb', '🏔️'],
    ['落日沙原', '#ba8948', '🌵'],
    ['星辉沼泽', '#337c88', '🪷'],
    ['青草平原', '#659e50', '🌿'],
    ['紫晶谷', '#846bb0', '💎'],
    ['赤焰地心', '#a35043', '🌋'],
    ['琥珀林地', '#998441', '🍂'],
    ['浮云海', '#507eac', '☁️']
  ];
  const tiles = {
    home: ['🏰', '传送营地'],
    cave: ['⛏️', '地下矿洞'],
    ruin: ['🏛️', '符文遗迹'],
    ore: ['💎', '晶矿'],
    chest: ['🎁', '宝箱'],
    rock: ['🪨', '碎石'],
    guard: ['👾', '洞穴守卫'],
    exit: ['🪜', '出口']
  };
  const id = (x, y) => y * size + x;
  const xy = (n) => [n % size, Math.floor(n / size)];
  const biome = (n) => Math.floor(n / size / 20) * 3 + Math.floor((n % size) / 20);
  const choose = (arr, rng) => arr[Math.floor(rng() * arr.length)];
  const distance = (a, b) =>
    Math.abs((a % size) - (b % size)) + Math.abs(Math.floor(a / size) - Math.floor(b / size));
  const symbols = ['🌙', '☀️', '🌊', '🍃'];
  function makeSite(kind, rng) {
    if (kind === 'pet') return { kind, pet: choose(Object.keys(pets), rng), tries: 0 };
    if (kind === 'ruin')
      return { kind, code: Array.from({ length: 3 }, () => choose(symbols, rng)), progress: 0 };
    return { kind };
  }
  function world(rng) {
    const sites = { [home]: { kind: 'home' } };
    for (const [x, y, k] of [
      [33, 30, 'cave'],
      [28, 28, 'ruin'],
      [31, 32, 'pet'],
      [27, 31, 'chest']
    ])
      sites[id(x, y)] = makeSite(k, rng);
    for (let y = 0; y < size; y += 6)
      for (let x = 0; x < size; x += 6) {
        const n = id(x + 1 + Math.floor(rng() * 4), y + 1 + Math.floor(rng() * 4));
        if (distance(n, home) > 6)
          sites[n] = makeSite(choose(['pet', 'pet', 'chest', 'ruin', 'cave', 'ore'], rng), rng);
      }
    // 即使同一种生物重复出现，六种伙伴也都能找到。
    Object.keys(pets).forEach((pet, i) => {
      sites[id(6 + 9 * i, i % 2 ? 42 : 18)] = { kind: 'pet', pet, tries: 0 };
    });
    return {
      sites,
      seen: {},
      pos: home,
      energy: daily,
      portals: [home],
      owned: [],
      bag: {},
      open: true,
      message: '点亮起的格子移动，靠近图标寻找宝藏。',
      looted: 0
    };
  }
  // 奇数坐标是房间，随机生成一棵连通的通道树。
  function dungeon(rng) {
    const cells = { 61: 'exit' },
      stack = [61],
      rooms = [];
    while (stack.length) {
      const n = stack.at(-1);
      const options = [n - 2, n + 2, n - 120, n + 120].filter(
        (v) => v >= 61 && v % size >= 1 && v % size <= 9 && v < 8 * size && !cells[v]
      );
      if (!options.length) {
        stack.pop();
        continue;
      }
      const v = choose(options, rng);
      cells[(v + n) / 2] = 'floor';
      cells[v] = 'floor';
      stack.push(v);
      rooms.push(v);
    }
    for (const kind of ['chest', 'ore', 'ore', 'guard', 'guard', 'rock', 'rock', 'rock']) {
      const [n] = rooms.splice(Math.floor(rng() * rooms.length), 1);
      cells[n] = kind;
    }
    return { cells, pos: 61 };
  }
  class Expedition {
    constructor(engine) {
      this.game = engine;
    }
    get s() {
      return this.game.state;
    }
    get a() {
      return this.s.adventure;
    }
    get cave() {
      return this.a.inside ? this.a.sites[this.a.pos].dungeon : null;
    }
    get site() {
      return this.cave ? { kind: this.cave.cells[this.cave.pos] } : this.a.sites[this.a.pos];
    }
    get active() {
      return this.s.phase === 'day' && !this.s.quiz && !this.s.offers.length && this.a?.open;
    }
    equipped(key) {
      return this.s.players.filter((p) => p.gear?.[gear[key][0]] === key).length;
    }
    companion(key) {
      return this.s.players.some((p) => p.pet === key);
    }
    get canTrain() {
      return this.s.phase === 'day' && !this.s.quiz && !this.s.offers.length;
    }
    get collection() {
      return (this.s.collection ??= { pets: [], forms: [], gear: [] });
    }
    record(group, key) {
      const list = this.collection[group];
      if (!list.includes(key)) list.push(key);
    }
    restoreCollection() {
      if (!this.a) return;
      for (const k of this.a.owned) this.record('pets', k);
      for (const k of this.a.evolved || []) this.record('forms', k);
      for (const k of Object.keys(this.a.bag)) this.record('gear', k);
    }
    evolved(key) {
      return !!this.a?.evolved?.includes(key);
    }
    petInfo(key) {
      return this.evolved(key) ? forms[key] : pets[key];
    }
    bond(key) {
      return this.a?.bond?.[key] || 0;
    }
    grow() {
      if (!this.a) return;
      for (const { pet } of this.s.players) {
        if (!pet || this.evolved(pet) || this.bond(pet) >= bondGoal) continue;
        this.a.bond ??= {};
        this.a.bond[pet] = this.bond(pet) + 1;
        if (this.bond(pet) === bondGoal) this.game.addLog(pets[pet][1] + ' 亲密度已满，打开图鉴可进化');
      }
    }
    canEvolve(key) {
      return (
        this.canTrain &&
        this.a?.owned.includes(key) &&
        !this.evolved(key) &&
        this.bond(key) >= bondGoal &&
        this.game.hasCost(evolutionCost)
      );
    }
    evolve(key) {
      if (!this.canEvolve(key)) return false;
      this.game.spendCost(evolutionCost);
      (this.a.evolved ??= []).push(key);
      this.record('forms', key);
      if (key === 'owl') this.reveal();
      const msg = pets[key][1] + ' 进化为 ' + forms[key][1] + '！';
      this.game.addLog(msg);
      return this.save(msg);
    }
    ingredients(key) {
      const counts = {};
      for (const item of recipes[key]) counts[item] = (counts[item] || 0) + 1;
      return Object.entries(counts);
    }
    canForge(key) {
      return (
        this.canTrain &&
        this.a &&
        Object.hasOwn(recipes, key) &&
        (this.a.bag[key] || 0) < 2 &&
        this.game.hasCost(forgeCost) &&
        this.ingredients(key).every(([k, n]) => this.a.bag[k] >= n)
      );
    }
    // 优先使用背包闲置件，再用领取成品的队员身上的材料。
    forgePlan(key, recipient) {
      if (![0, 1].includes(recipient) || !this.canForge(key)) return null;
      const removals = [];
      for (const [item, count] of this.ingredients(key)) {
        let need = count - (this.a.bag[item] - this.equipped(item));
        const slot = gear[item][0];
        for (const i of [recipient, 1 - recipient]) {
          if (need > 0 && this.s.players[i].gear?.[slot] === item) {
            removals.push({ i, slot, item });
            need--;
          }
        }
      }
      return removals;
    }
    forge(key, recipient) {
      const removals = this.forgePlan(key, recipient);
      if (!removals) return false;
      this.game.spendCost(forgeCost);
      for (const { i, slot } of removals) delete this.s.players[i].gear[slot];
      const bag = this.a.bag;
      for (const [item, n] of this.ingredients(key)) {
        bag[item] -= n;
        if (!bag[item]) delete bag[item];
      }
      bag[key] = (bag[key] || 0) + 1;
      const p = this.s.players[recipient];
      (p.gear ??= {})[gear[key][0]] = key;
      this.record('gear', key);
      this.reveal();
      const msg = p.name + ' 已装备 ' + gear[key][2] + '！';
      this.game.addLog(msg);
      return this.save(msg);
    }
    get guaranteed() {
      return this.equipped('charm') || this.equipped('pendant') || this.equipped('visor');
    }
    dawn() {
      if (this.a) {
        this.grow();
        this.a.energy = daily + 4 * this.equipped('boots') + 10 * this.equipped('wings');
      }
    }
    reveal() {
      const a = this.a,
        [x, y] = xy(a.pos),
        r = 4 + (this.companion('owl') ? (this.evolved('owl') ? 4 : 2) : 0) + this.equipped('visor');
      for (let i = Math.max(0, y - r); i <= Math.min(59, y + r); i++)
        for (let j = Math.max(0, x - r); j <= Math.min(59, x + r); j++)
          if ((i - y) ** 2 + (j - x) ** 2 <= r * r) a.seen[id(j, i)] = true;
    }
    save(msg) {
      if (msg) this.a.message = msg;
      this.game.save();
      return true;
    }
    open() {
      if (this.s.phase !== 'day' || this.s.quiz || this.s.offers.length) return false;
      this.s.adventure ??= world(this.game.rng);
      this.a.open = true;
      this.reveal();
      return this.save();
    }
    leave() {
      if (!this.active) return false;
      this.a.open = false;
      return this.save();
    }
    move(n) {
      if (!this.active || !Number.isInteger(n) || n < 0 || n >= 3600) return false;
      const a = this.a,
        c = this.cave;
      if (c) {
        if (!c.cells[n] || distance(c.pos, n) !== 1) return false;
        if (['rock', 'guard'].includes(c.cells[c.pos]) && n !== c.previous) return false;
        c.previous = c.pos;
        c.pos = n;
      } else {
        const cost = distance(a.pos, n);
        if (!cost || !a.seen[n] || cost > a.energy) return false;
        a.energy -= cost;
        while (a.pos !== n) {
          a.pos +=
            a.pos % size !== n % size ? Math.sign((n % size) - (a.pos % size)) : 60 * Math.sign(n - a.pos);
          this.reveal();
        }
        if (['cave', 'ruin'].includes(this.site?.kind) && !a.portals.includes(n)) a.portals.push(n);
      }
      return this.save(
        this.site?.kind === 'pet'
          ? '发现野生伙伴，第二次捕捉必定成功。'
          : c
            ? '矿洞内移动免费，点相邻的通道前进。'
            : '脚下有标记时可互动。'
      );
    }
    warp(n) {
      if (!this.active || this.cave || !this.a.portals.includes(n)) return false;
      this.a.pos = n;
      this.reveal();
      return this.save('已传送，未消耗体力。');
    }
    equip(i, key) {
      if (!this.active || ![0, 1].includes(i)) return false;
      const p = this.s.players[i];
      if (this.a.owned.includes(key)) {
        if (p.pet === key) delete p.pet;
        else {
          if (this.s.players[1 - i].pet === key) delete this.s.players[1 - i].pet;
          p.pet = key;
        }
        this.reveal();
      } else if (this.a.bag[key]) {
        const slot = gear[key][0];
        p.gear ??= {};
        if (p.gear[slot] === key) delete p.gear[slot];
        else {
          if (this.equipped(key) >= this.a.bag[key]) delete this.s.players[1 - i].gear[slot];
          p.gear[slot] = key;
        }
      } else return false;
      if (key === 'visor') this.reveal();
      return this.save('已调整出战配置。');
    }
    loot() {
      const a = this.a,
        k = choose(drops, this.game.rng);
      a.looted++;
      this.record('gear', k);
      this.grow();
      this.game.gain({ diamond: 1, redstone: 2 });
      if (a.bag[k] === 2) {
        this.game.gain({ book: 1 });
        return '重复装备换成 1 本书，另得 1 钻、2 红石。';
      }
      a.bag[k] = (a.bag[k] || 0) + 1;
      const p = this.s.players.find((p) => !p.gear?.[gear[k][0]]);
      if (p) {
        p.gear ??= {};
        p.gear[gear[k][0]] = k;
      }
      const msg =
        '获得 ' + gear[k][2] + '、1 钻、2 红石' + (p ? ' · ' + p.name + ' 已穿戴' : ' · 已放入背包');
      this.game.addLog(msg);
      return msg;
    }
    act(command) {
      if (!this.active) return false;
      const a = this.a,
        c = this.cave,
        site = this.site;
      if (command === 'exit' && c) {
        a.inside = false;
        return this.save('已回到洞口，矿洞进度保留。');
      }
      if (!site || site.done) return false;
      const k = site.kind;
      if (k === 'cave' && command === 'enter') {
        site.dungeon ??= dungeon(this.game.rng);
        a.inside = true;
        return this.save('点相邻通道探索。遇到碎石或守卫，先清除或原路退回。');
      }
      if (k === 'ruin' && symbols.includes(command)) {
        if (site.code[site.progress] !== command) {
          site.progress = 0;
          return this.save('顺序不对，从第一个符文再试一次。');
        }
        if (++site.progress < 3) return this.save('符文已点亮，继续。');
        site.done = true;
        return this.save(this.loot());
      }
      if (k === 'pet' && command === 'pet') {
        const cost = this.cost(k);
        if (a.energy < cost) return false;
        a.energy -= cost;
        if (!this.guaranteed && !site.tries && this.game.rng() >= 0.65) {
          site.tries = 1;
          return this.save('它还在观察你。再试一次必定成功！');
        }
        site.done = true;
        const pet = site.pet;
        if (a.owned.includes(pet)) {
          this.game.gain({ book: 1 });
          return this.save('老朋友送来一本附魔书。');
        }
        a.owned.push(pet);
        this.record('pets', pet);
        const p = this.s.players.find((p) => !p.pet);
        if (p) p.pet = pet;
        this.reveal();
        const msg = pets[pet][1] + ' 加入小队' + (p ? ' · 跟随' + p.name : ' · 可在行囊中出战');
        this.game.addLog(msg);
        return this.save(msg);
      }
      if (command !== k || !['ore', 'rock', 'guard', 'chest'].includes(k)) return false;
      const cost = this.cost(k);
      if (a.energy < cost) return false;
      a.energy -= cost;
      if (c) c.cells[c.pos] = 'floor';
      else site.done = true;
      if (k === 'chest' || k === 'guard') return this.save(this.loot());
      if (k === 'ore') {
        const n =
          2 + (this.companion('rabbit') ? (this.evolved('rabbit') ? 2 : 1) : 0) + this.equipped('crown');
        this.game.gain({ diamond: n, stone: 4 });
        return this.save('开采晶矿 · +' + n + ' 钻 +4 石');
      }
      this.game.gain({ stone: 3 });
      return this.save('清理碎石 · +3 石');
    }
    cost(k) {
      if (k === 'rock') return this.equipped('helm') || this.equipped('crown') ? 0 : 1;
      if (k === 'guard')
        return Math.max(1, 5 - this.s.swordLevel - this.equipped('blade') - 2 * this.equipped('saber'));
      if (k === 'pet' && this.equipped('pendant')) return 0;
      return k === 'pet' || k === 'ore' ? 1 : 0;
    }
  }
  return {
    Expedition,
    pets,
    forms,
    bondGoal,
    evolutionCost,
    recipes,
    forgeCost,
    gear,
    tiles,
    biomes,
    biome,
    xy,
    id,
    size,
    symbols
  };
});
