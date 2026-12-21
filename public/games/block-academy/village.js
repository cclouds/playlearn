/* 家园的生产随守城日历结算。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BlockVillage = factory();
})(globalThis, function () {
  const crops = {
    wheat: { name: '麦穗', icon: '🌾', days: 1, yield: 2, price: 2 },
    carrot: { name: '胡萝卜', icon: '🥕', days: 2, yield: 3, price: 3 },
    pumpkin: { name: '南瓜', icon: '🎃', days: 3, yield: 3, price: 5 }
  };
  const people = [
    { name: '小禾', icon: '👩‍🌾', gift: 'gardener', bonus: '每块田多收 1 份', fee: 0 },
    { name: '阿岩', icon: '🧑‍🔧', gift: 'miner', bonus: '采集额外 +1', fee: 8 },
    { name: '米粒', icon: '👩‍🍳', gift: 'cook', bonus: '每批多做 1 份', fee: 14 }
  ];
  const jobs = {
    idle: '休息',
    gardener: '农夫 · 自动收种',
    miner: '矿工 · 自动采集',
    cook: '厨师 · 自动加工'
  };
  const resources = { wood: '原木', stone: '石头', redstone: '红石', diamond: '钻石', book: '附魔书' };
  const products = {
    bread: { icon: '🍞', name: '麦香面包', input: 'wheat', count: 2, price: 6, desc: '探险体力 +6' },
    soup: { icon: '🍲', name: '暖心汤', input: 'carrot', count: 2, price: 9, desc: '核心回血 +2' },
    pie: { icon: '🥧', name: '南瓜派', input: 'pumpkin', count: 2, price: 14, desc: '今日采矿 +2' }
  };
  const prices = { wood: [3, 4], stone: [3, 4], redstone: [2, 5], diamond: [1, 8], book: [1, 9] };
  const foods = { ...crops, ...products };
  function create() {
    return {
      coins: 4,
      stock: Object.fromEntries(Object.keys(foods).map((k) => [k, 0])),
      fields: [null, null, null],
      roles: ['gardener'],
      mine: 'stone',
      recipe: 'bread',
      orders: {},
      used: [],
      harvests: 0,
      delivery: [],
      notice: '选一块田播种，守过一夜就能看到变化。'
    };
  }
  class Village {
    constructor(game) {
      this.game = game;
    }
    get s() {
      return this.game.state;
    }
    get v() {
      return this.s.village;
    }
    get active() {
      return this.s.phase === 'day' && !this.s.quiz && !this.s.offers.length && !this.s.adventure?.open;
    }
    get plots() {
      const farm = this.game.buildings().find((c) => c.block.type === 'farm');
      return farm ? (farm.block.level >= 2 ? 3 : 2) : 1;
    }
    get factory() {
      return this.game.buildings().some((c) => c.block.type === 'factory');
    }
    specialist(job) {
      return people[this.v.roles.indexOf(job)]?.gift === job;
    }
    get order() {
      return Object.keys(crops)[(this.s.day - 1) % 3];
    }
    get sale() {
      return this.s.day % 2 ? 'wood' : 'stone';
    }
    get title() {
      return ['林间营地', '丰收小村', '繁星小镇'][this.v.roles.length - 1];
    }
    get miningYield() {
      return (this.v.mine === 'redstone' ? 1 : 2) + Number(this.specialist('miner')) + Number(this.factory);
    }
    commit(msg) {
      this.v.notice = msg;
      this.game.addLog('🏡 ' + msg);
      this.game.save();
      return true;
    }
    hire() {
      const person = people[this.v.roles.length];
      if (!this.active || !person || this.v.coins < person.fee) return false;
      this.v.coins -= person.fee;
      this.v.roles.push(this.v.roles.includes(person.gift) ? 'idle' : person.gift);
      return this.commit(person.name + ' 入住了' + this.title + '。');
    }
    assign(i, job) {
      const roles = this.v.roles;
      if (!this.active || !Number.isInteger(i) || !roles[i] || !Object.hasOwn(jobs, job) || roles[i] === job)
        return false;
      const other = roles.indexOf(job);
      if (job !== 'idle' && other >= 0) roles[other] = roles[i];
      roles[i] = job;
      return this.commit(people[i].name + ' · ' + jobs[job]);
    }
    setPlan(key, value) {
      if (!this.active) return false;
      if (key === 'mine' && ['wood', 'stone', 'redstone'].includes(value)) this.v.mine = value;
      else if (key === 'recipe' && Object.hasOwn(products, value)) this.v.recipe = value;
      else return false;
      return this.commit('下次黎明生产 ' + (resources[value] || products[value].name));
    }
    field(i, kind) {
      if (!this.active || !Number.isInteger(i) || i < 0 || i >= this.plots) return false;
      const field = this.v.fields[i];
      if (field) {
        if (field.left !== 0 || kind !== 'harvest') return false;
        return this.commit(this.collect(i, false));
      }
      if (!Object.hasOwn(crops, kind)) return false;
      this.v.fields[i] = { kind, left: crops[kind].days };
      return this.commit('种下' + crops[kind].name + '，' + crops[kind].days + ' 夜后成熟。');
    }
    collect(i, repeat) {
      const field = this.v.fields[i],
        crop = crops[field.kind];
      const n = crop.yield + Number(this.specialist('gardener'));
      this.v.stock[field.kind] += n;
      this.v.harvests += n;
      if (repeat) field.left = crop.days;
      else this.v.fields[i] = null;
      return crop.name + ' +' + n + (repeat ? '，已补种' : '，田地已腾空');
    }
    clear(i) {
      if (!this.active || !Number.isInteger(i) || i < 0 || i >= this.plots || !this.v.fields[i]?.left)
        return false;
      this.v.fields[i] = null;
      return this.commit('已清田，可重新播种。');
    }
    cook(key) {
      if (!this.active) return false;
      const msg = this.processFood(key, false);
      return msg ? this.commit(msg) : false;
    }
    processFood(key, auto) {
      if (!Object.hasOwn(products, key)) return false;
      const item = products[key],
        stock = this.v.stock;
      if (stock[item.input] < item.count) return false;
      const n = 1 + Number(auto && this.specialist('cook'));
      stock[item.input] -= item.count;
      stock[key] += n;
      const msg = crops[item.input].name + ' −' + item.count + '，' + item.name + ' +' + n;
      return msg;
    }
    usable(k) {
      if (!Object.hasOwn(products, k) || this.v.used.includes(k) || !this.v.stock[k]) return false;
      if (k === 'bread') return !!this.s.adventure;
      if (k === 'soup') return this.s.coreHp < this.s.maxCoreHp;
      return true;
    }
    eat(k) {
      if (!this.active || !this.usable(k)) return false;
      this.v.stock[k]--;
      this.v.used.push(k);
      if (k === 'bread') this.s.adventure.energy += 6;
      if (k === 'soup') this.s.coreHp = Math.min(this.s.maxCoreHp, this.s.coreHp + 2);
      if (k === 'pie') this.s.dayActionsLeft += 2;
      return this.commit(products[k].name + ' · ' + products[k].desc);
    }
    price(k) {
      return foods[k].price + (k === this.order && !this.v.orders.special ? 3 : 0);
    }
    trade(action, k) {
      if (!this.active) return false;
      const v = this.v;
      if (action === 'sell' && Object.hasOwn(foods, k) && v.stock[k] > 0) {
        const coins = this.price(k);
        if (k === this.order) v.orders.special = true;
        v.coins += coins;
        v.stock[k]--;
        return this.commit('售出' + foods[k].name + ' · 金币 +' + coins);
      }
      if (action === 'supply' && k === this.sale && !v.orders.supply && this.s.inventory[k] >= 5) {
        v.orders.supply = true;
        this.s.inventory[k] -= 5;
        v.coins += 4;
        return this.commit('交付 5 ' + resources[k] + ' · 金币 +4');
      }
      if (action !== 'buy' || !Object.hasOwn(prices, k) || v.orders[k]) return false;
      const [n, cost] = prices[k];
      if (v.coins < cost) return false;
      v.orders[k] = true;
      v.coins -= cost;
      this.s.inventory[k] += n;
      return this.commit(resources[k] + ' +' + n + ' · 金币 −' + cost);
    }
    dawn() {
      const v = this.v,
        lines = [];
      v.orders = {};
      v.used = [];
      const plots = this.plots;
      v.fields.forEach((f, i) => {
        if (!f) return;
        if (i >= plots) {
          lines.push('第 ' + (i + 1) + ' 块田停产，需恢复农场');
          return;
        }
        if (f.left > 0) f.left--;
        if (!f.left)
          lines.push(v.roles.includes('gardener') ? this.collect(i, true) : crops[f.kind].name + ' 待收获');
      });
      if (v.roles.includes('miner')) {
        const n = this.miningYield;
        this.s.inventory[v.mine] += n;
        lines.push(resources[v.mine] + ' +' + n);
      }
      if (v.roles.includes('cook')) {
        const recipe = products[v.recipe];
        lines.push(this.processFood(v.recipe, true) || '缺少' + crops[recipe.input].name + '，厨房停工');
      }
      v.delivery = lines;
      v.notice = lines.length ? '今天的收成已结算。' : '田里作物正在生长，空地可免费播种。';
      if (lines.length) this.game.addLog('🏡 ' + lines.join(' · '));
    }
  }
  return { Village, create, crops, people, jobs, products, resources, foods, prices };
});
