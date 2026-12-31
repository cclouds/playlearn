/* PlayLearn V5.8 · 小小经营家引擎（进货采购 / 库存定价 / 收款找零实战 / 日结利润核算 / 店铺升级） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Profile);
  } else {
    const api = factory(root.PlayLearnProfile);
    root.LittleShopEngine = api.LittleShopEngine;
    root.LittleShopData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
  const SAVE_KEY = 'playlearn-little-shop-v1';

  const PRODUCTS = [
    { id: 'pencil', name: '彩虹铅笔', icon: '✏️', category: 'stationery', cost: 2, defaultPrice: 3.5, maxFair: 5 },
    { id: 'notebook', name: '星光笔记本', icon: '📓', category: 'stationery', cost: 4, defaultPrice: 6.5, maxFair: 9 },
    { id: 'apple', name: '脆甜苹果', icon: '🍎', category: 'fresh', cost: 3, defaultPrice: 5, maxFair: 7 },
    { id: 'milk', name: '纯鲜牛奶', icon: '🥛', category: 'drink', cost: 4.5, defaultPrice: 7, maxFair: 9.5 },
    { id: 'juice', name: '鲜榨橙汁', icon: '🍊', category: 'drink', cost: 5, defaultPrice: 8, maxFair: 11 },
    { id: 'sticker', name: '卡通贴纸', icon: '🌟', category: 'toy', cost: 2.5, defaultPrice: 4.5, maxFair: 6.5 },
    { id: 'storybook', name: '口袋绘本', icon: '📚', category: 'stationery', cost: 8, defaultPrice: 12, maxFair: 16 },
    { id: 'blocks', name: '创意积木盒', icon: '🧱', category: 'toy', cost: 10, defaultPrice: 15, maxFair: 20 }
  ];

  const PRODUCT_MAP = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));

  const MARKET_EVENTS = [
    { id: 'exam', title: '📝 校园测验周', hotCategory: 'stationery', desc: '文具与笔记本需求旺盛！' },
    { id: 'sports', title: '🏃 阳光运动会', hotCategory: 'drink', desc: '鲜牛奶与橙汁最受欢迎！' },
    { id: 'picnic', title: '🌤️ 晴朗春游日', hotCategory: 'fresh', desc: '新鲜苹果特别好卖！' },
    { id: 'weekend', title: '🎉 周末嘉年华', hotCategory: 'toy', desc: '贴纸和积木礼盒人气爆棚！' }
  ];

  const DENOMINATIONS = [50, 20, 10, 5, 1, 0.5];

  function roundMoney(v) {
    return Math.round(Number(v) * 100) / 100;
  }

  function createEmptySave() {
    const prices = {};
    const inventory = {};
    for (const p of PRODUCTS) {
      prices[p.id] = p.defaultPrice;
      inventory[p.id] = (p.id === 'pencil' || p.id === 'apple' || p.id === 'milk') ? 3 : 0;
    }
    return {
      version: 1,
      day: 1,
      cash: 80,
      totalRevenue: 0,
      totalProfit: 0,
      customersServed: 0,
      perfectChanges: 0,
      inventory,
      prices,
      rentPerDay: 8,
      today: {
        revenue: 0,
        cogs: 0,
        served: 0,
        closed: false
      }
    };
  }

  class LittleShopEngine {
    constructor(storage, options) {
      this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      this.rng = (options && options.rng) || Math.random;
      this.saveData = this.load();
      this.currentCustomer = null;
    }

    getScopedKey() {
      return Profile.getScopedStorageKey(this.storage, SAVE_KEY);
    }

    load() {
      if (!this.storage || typeof this.storage.getItem !== 'function') return createEmptySave();
      try {
        const raw = JSON.parse(this.storage.getItem(this.getScopedKey()) || 'null');
        if (!raw || typeof raw !== 'object') return createEmptySave();
        const base = createEmptySave();
        return {
          version: 1,
          branches: Math.min(3, Math.max(0, Math.floor(raw.branches) || 0)),
          staff: Boolean(raw.staff),
          day: Math.max(1, Number(raw.day) || 1),
          cash: roundMoney(raw.cash ?? base.cash),
          totalRevenue: roundMoney(raw.totalRevenue || 0),
          totalProfit: roundMoney(raw.totalProfit || 0),
          customersServed: Number(raw.customersServed) || 0,
          perfectChanges: Number(raw.perfectChanges) || 0,
          inventory: Object.assign(base.inventory, raw.inventory || {}),
          prices: Object.assign(base.prices, raw.prices || {}),
          rentPerDay: Number(raw.rentPerDay) || 8,
          today: Object.assign(base.today, raw.today || {})
        };
      } catch (_) {
        return createEmptySave();
      }
    }

    save() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return false;
      try {
        this.storage.setItem(this.getScopedKey(), JSON.stringify(this.saveData));
        return true;
      } catch (_) {
        return false;
      }
    }

    getTodayEvent() {
      return MARKET_EVENTS[(this.saveData.day - 1) % MARKET_EVENTS.length];
    }

    buyStock(productId, qty) {
      const prod = PRODUCT_MAP[productId];
      const count = Math.max(1, Math.min(20, Math.floor(Number(qty) || 1)));
      if (!prod) return { ok: false, error: '未知商品' };
      const totalCost = roundMoney(prod.cost * count);
      if (this.saveData.cash < totalCost) {
        return { ok: false, error: `店铺现金不足！需要 ¥${totalCost}，当前仅有 ¥${this.saveData.cash}` };
      }
      this.saveData.cash = roundMoney(this.saveData.cash - totalCost);
      this.saveData.inventory[productId] = (this.saveData.inventory[productId] || 0) + count;
      this.save();
      return { ok: true, spent: totalCost, stock: this.saveData.inventory[productId], cash: this.saveData.cash };
    }

    setPrice(productId, price) {
      const prod = PRODUCT_MAP[productId];
      if (!prod) return { ok: false, error: '未知商品' };
      const p = roundMoney(Math.max(prod.cost, Math.min(prod.cost * 3, Number(price) || prod.defaultPrice)));
      this.saveData.prices[productId] = p;
      this.save();
      const rating = p <= prod.defaultPrice ? '🔥 抢手实惠' : (p <= prod.maxFair ? '✅ 定价合理' : '⚠️ 超出预算');
      return { ok: true, price: p, margin: roundMoney(p - prod.cost), rating };
    }

    invest(kind) {
      if (!['branch','staff'].includes(kind)) return false;
      const s = this.saveData;
      const level = s.branches || 0;
      const cost = kind === 'staff' ? 35 : 60 * (level + 1);
      if (kind === 'staff' ? s.staff : level >= 3) return false;
      if (s.cash < cost) return false;
      s.cash = roundMoney(s.cash - cost);
      if (kind === 'staff') s.staff = true;
      else s.branches = level + 1;
      if (this.save()) return true;
      s.cash = roundMoney(s.cash + cost);
      if (kind === 'staff') s.staff = false;
      else s.branches = level;
      return false;
    }

    generateCustomer() {
      const available = PRODUCTS.filter(p => (this.saveData.inventory[p.id] || 0) > 0);
      if (available.length === 0) {
        this.currentCustomer = null;
        return { ok: false, error: '货架已空！请先去「进货采购」补货再接待顾客！' };
      }

      const event = this.getTodayEvent();
      const names = ['乐乐同学', '朵朵妈妈', '张老师', '小宇哥哥', '暖暖妹妹', '陈爷爷'];
      const customerName = names[Math.floor(this.rng() * names.length)];

      // Prefer reasonably priced & hot-category items
      const pool = available.filter(p => (this.saveData.prices[p.id] || p.defaultPrice) <= p.maxFair);

      if (!pool.length) {
        this.currentCustomer = null;
        return {ok:false, error:'顾客觉得太贵，空手离开了。请调低售价。'};
      }
      const bargain = this.rng() < 0.45;
      if (bargain) pool.sort((a,b) => this.saveData.prices[a.id]/a.defaultPrice - this.saveData.prices[b.id]/b.defaultPrice);
      const itemCount = Math.min(pool.length, 1 + (this.saveData.branches || 0) + (this.rng() > 0.45 ? 1 : 0));
      const chosen = [];
      const copy = pool.slice();
      for (let i = 0; i < itemCount; i++) {
        // Favor hot category
        if (!bargain) copy.sort((a, b) => (b.category === event.hotCategory ? 1 : 0) - (a.category === event.hotCategory ? 1 : 0));
        const pickIdx = Math.min(copy.length - 1, bargain ? 0 : Math.floor(this.rng() * Math.min(copy.length, 3)));
        const prod = copy.splice(pickIdx, 1)[0];
        const maxQ = Math.min(2, this.saveData.inventory[prod.id]);
        const qty = Math.max(1, Math.min(maxQ, 1 + (this.rng() > 0.65 ? 1 : 0)));
        chosen.push({
          productId: prod.id,
          name: prod.name,
          icon: prod.icon,
          qty,
          unitPrice: this.saveData.prices[prod.id] || prod.defaultPrice,
          unitCost: prod.cost
        });
      }

      const totalDue = roundMoney(chosen.reduce((s, it) => s + it.unitPrice * it.qty, 0));
      const totalCogs = roundMoney(chosen.reduce((s, it) => s + it.unitCost * it.qty, 0));

      // Customer pays with a realistic clean note larger than totalDue
      let paid = 10;
      if (totalDue <= 10) paid = 10;
      else if (totalDue <= 20) paid = 20;
      else if (totalDue <= 50) paid = 50;
      else paid = 100;
      if (paid === totalDue) paid = totalDue <= 10 ? 20 : (totalDue <= 20 ? 50 : 100);

      const expectedChange = roundMoney(paid - totalDue);
      this.currentCustomer = {
        id: 'cust-' + Date.now() + '-' + Math.floor(this.rng() * 1000),
        name: customerName + (bargain ? ' · 比价达人' : ' · 追赶潮流'),
        items: chosen,
        totalDue,
        totalCogs,
        paid,
        expectedChange
      };
      return { ok: true, customer: this.currentCustomer };
    }

    checkoutCustomer(givenChange) {
      const c = this.currentCustomer;
      if (!c) return { ok: false, error: '当前没有等待结账的顾客' };
      const change = roundMoney(givenChange);
      const exact = Math.abs(change - c.expectedChange) < 0.001;

      Profile.recordAnswer(this.storage, {
        game: 'little-shop',
        question: {
          id: `shop-chg-${c.id}`,
          subject: 'math',
          tag: '购物收款找零',
          prompt: `顾客消费 ¥${c.totalDue}，支付 ¥${c.paid}，应找零多少元？`,
          options: [`¥${c.expectedChange}`, `¥${roundMoney(c.expectedChange + 1)}`],
          answer: 0,
          explain: `${c.paid} − ${c.totalDue} = ${c.expectedChange} 元`
        },
        isCorrect: exact,
        isFirstAttempt: true
      });

      if (!exact) {
        return {
          ok: true,
          exact: false,
          givenChange: change,
          expectedChange: c.expectedChange,
          hint: `再算一算：支付 ¥${c.paid} − 合计 ¥${c.totalDue} = 应找零 ¥${c.expectedChange}`
        };
      }

      // Deduct inventory & add cash/revenue
      for (const it of c.items) {
        this.saveData.inventory[it.productId] = Math.max(0, (this.saveData.inventory[it.productId] || 0) - it.qty);
      }
      this.saveData.cash = roundMoney(this.saveData.cash + c.totalDue);
      this.saveData.today.revenue = roundMoney(this.saveData.today.revenue + c.totalDue);
      this.saveData.today.cogs = roundMoney(this.saveData.today.cogs + c.totalCogs);
      this.saveData.today.served += 1;
      this.saveData.totalRevenue = roundMoney(this.saveData.totalRevenue + c.totalDue);
      this.saveData.customersServed += 1;
      this.saveData.perfectChanges += 1;
      this.currentCustomer = null;
      this.save();

      Profile.grantIslandCoins(this.storage, 6);
      return {
        ok: true,
        exact: true,
        earned: c.totalDue,
        profitOnSale: roundMoney(c.totalDue - c.totalCogs),
        cash: this.saveData.cash
      };
    }

    getTodayLedger() {
      const revenue = roundMoney(this.saveData.today.revenue);
      const cogs = roundMoney(this.saveData.today.cogs);
      const rent = this.saveData.rentPerDay + (this.saveData.branches || 0) * 2;
      const netProfit = roundMoney(revenue - cogs - rent);
      return {
        day: this.saveData.day,
        served: this.saveData.today.served,
        revenue,
        cogs,
        rent,
        netProfit
      };
    }

    settleDayProfit(enteredProfit) {
      const ledger = this.getTodayLedger();
      const val = roundMoney(enteredProfit);
      const correct = Number.isFinite(val) && Math.abs(val - ledger.netProfit) < 0.01;

      Profile.recordAnswer(this.storage, {
        game: 'little-shop',
        question: {
          id: `shop-day-${ledger.day}`,
          subject: 'math',
          tag: '利润核算',
          prompt: `第 ${ledger.day} 天营业额 ¥${ledger.revenue}，成本 ¥${ledger.cogs}，租金 ¥${ledger.rent}，净利润是多少？`,
          options: [`¥${ledger.netProfit}`, `¥${roundMoney(ledger.netProfit + 5)}`],
          answer: 0,
          explain: `净利润 = 营业额 ${ledger.revenue} − 进货成本 ${ledger.cogs} − 租金 ${ledger.rent} = ${ledger.netProfit}`
        },
        isCorrect: correct,
        isFirstAttempt: true
      });

      if (!correct) {
        return {
          ok: true,
          correct: false,
          expectedProfit: ledger.netProfit,
          hint: `净利润 = 营业额 (${ledger.revenue}) − 售出成本 (${ledger.cogs}) − 租金 (${ledger.rent})`
        };
      }

      // Pay rent, record net profit, advance day
      this.saveData.cash = roundMoney(Math.max(15, this.saveData.cash - ledger.rent));
      this.saveData.totalProfit = roundMoney(this.saveData.totalProfit + ledger.netProfit);
      const settledDay = this.saveData.day;
      this.currentCustomer = null;
      this.saveData.day += 1;
      this.saveData.today = { revenue: 0, cogs: 0, served: 0, closed: false };
      if (this.saveData.staff) {
        const hot = PRODUCTS.find(p => p.category === this.getTodayEvent().hotCategory) || PRODUCTS[0];
        this.saveData.inventory[hot.id] += 2;
      }
      this.save();

      const reward = Profile.grantRewardOnce(this.storage, `shop-day-settle:${settledDay}`, {
        coins: 20,
        xp: 35,
        stars: 1
      });
      return {
        ok: true,
        correct: true,
        settledDay,
        netProfit: ledger.netProfit,
        nextDay: this.saveData.day,
        reward
      };
    }
  }

  return {
    SAVE_KEY,
    PRODUCTS,
    MARKET_EVENTS,
    DENOMINATIONS,
    LittleShopEngine
  };
});
