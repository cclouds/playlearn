/* PlayLearn V11.1 · 商业街 / 小小经营家深度引擎（商品保质期与临期清仓 / 竞争店铺 / 营销策略 / 员工培养 / 收款找零与日结核算 / 真实局内快照） */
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
    { id: 'pencil', name: '彩虹铅笔', icon: '✏️', category: 'stationery', cost: 2, defaultPrice: 3.5, maxFair: 5, shelfLife: null },
    { id: 'notebook', name: '星光笔记本', icon: '📓', category: 'stationery', cost: 4, defaultPrice: 6.5, maxFair: 9, shelfLife: null },
    { id: 'apple', name: '脆甜苹果', icon: '🍎', category: 'fresh', cost: 3, defaultPrice: 5, maxFair: 7, shelfLife: 2 },
    { id: 'milk', name: '纯鲜牛奶', icon: '🥛', category: 'drink', cost: 4.5, defaultPrice: 7, maxFair: 9.5, shelfLife: 2 },
    { id: 'juice', name: '鲜榨橙汁', icon: '🍊', category: 'drink', cost: 5, defaultPrice: 8, maxFair: 11, shelfLife: 2 },
    { id: 'sticker', name: '卡通贴纸', icon: '🌟', category: 'toy', cost: 2.5, defaultPrice: 4.5, maxFair: 6.5, shelfLife: null },
    { id: 'storybook', name: '口袋绘本', icon: '📚', category: 'stationery', cost: 8, defaultPrice: 12, maxFair: 16, shelfLife: null },
    { id: 'blocks', name: '创意积木盒', icon: '🧱', category: 'toy', cost: 10, defaultPrice: 15, maxFair: 20, shelfLife: null }
  ];

  const PRODUCT_MAP = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));

  const MARKET_EVENTS = [
    { id: 'exam', title: '📝 校园测验周', hotCategory: 'stationery', desc: '文具与笔记本需求旺盛！' },
    { id: 'sports', title: '🏃 阳光运动会', hotCategory: 'drink', desc: '鲜牛奶与橙汁最受欢迎！' },
    { id: 'picnic', title: '🌤️ 晴朗春游日', hotCategory: 'fresh', desc: '新鲜苹果特别好卖！' },
    { id: 'weekend', title: '🎉 周末嘉年华', hotCategory: 'toy', desc: '贴纸和积木礼盒人气爆棚！' }
  ];

  const COMPETITORS = [
    { id: 'sunshine', name: '阳光便利屋', icon: '🏬', focus: 'fresh', baseFactor: 1.02 },
    { id: 'star-mart', name: '星辰文具社', icon: '🏪', focus: 'stationery', baseFactor: 1.04 }
  ];

  const MARKETING_CAMPAIGNS = [
    { id: 'none', name: '自然客流', icon: '🌿', cost: 0, extraItems: 0, priceTolerance: 0, desc: '无额外营销费用，靠口碑与定价吸引顾客' },
    { id: 'flyer', name: '街区彩印传单', icon: '📣', cost: 6, extraItems: 1, priceTolerance: 0.4, desc: '投入 ¥6，顾客选购件数 +1 并提升抗竞争吸引力' },
    { id: 'tasting', name: '鲜果饮品试吃', icon: '🍓', cost: 10, extraItems: 1, priceTolerance: 0.8, desc: '投入 ¥10，加速生鲜/饮品周转，大幅降低临期损耗' },
    { id: 'member', name: '小小会员日', icon: '👑', cost: 12, extraItems: 2, priceTolerance: 1.2, desc: '投入 ¥12，忠实顾客大幅提升客单价与溢价接受度' }
  ];

  const EMPLOYEE_ROLES = [
    { id: 'cashier', name: '金牌收银员', icon: '🧾', maxLevel: 3, baseCost: 22, desc: '提供精准找零心算提示，每级单笔奖励 +2 学习金币' },
    { id: 'stocker', name: '鲜品理货员', icon: '📦', maxLevel: 3, baseCost: 25, desc: '每日自动保鲜延寿 +1 天（高阶）并降低过期损耗' },
    { id: 'marketer', name: '街区推广员', icon: '🎯', maxLevel: 3, baseCost: 28, desc: '抵消竞争店铺价格战，提升顾客预算上限 +¥0.6/级' }
  ];

  const DENOMINATIONS = [50, 20, 10, 5, 1, 0.5];

  function roundMoney(v) {
    return Math.round(Number(v) * 100) / 100;
  }

  function createInitialBatches(inventory) {
    const batches = {};
    for (const p of PRODUCTS) {
      if (!p.shelfLife) continue;
      const qty = Math.max(0, Number(inventory[p.id]) || 0);
      batches[p.id] = qty > 0 ? [{ qty, daysLeft: p.shelfLife }] : [];
    }
    return batches;
  }

  function createEmptySave() {
    const prices = {};
    const inventory = {};
    for (const p of PRODUCTS) {
      prices[p.id] = p.defaultPrice;
      inventory[p.id] = (p.id === 'pencil' || p.id === 'apple' || p.id === 'milk') ? 3 : 0;
    }
    return {
      version: 2,
      branches: 0,
      staff: false,
      day: 1,
      cash: 80,
      totalRevenue: 0,
      totalProfit: 0,
      totalSpoiled: 0,
      customersServed: 0,
      perfectChanges: 0,
      inventory,
      batches: createInitialBatches(inventory),
      prices,
      rentPerDay: 8,
      employees: { cashier: 0, stocker: 0, marketer: 0 },
      today: {
        revenue: 0,
        cogs: 0,
        marketingCost: 0,
        spoilageLoss: 0,
        campaignId: 'none',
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
        const inventory = Object.assign(base.inventory, raw.inventory || {});
        const batches = raw.batches && typeof raw.batches === 'object'
          ? JSON.parse(JSON.stringify(raw.batches))
          : createInitialBatches(inventory);
        for (const p of PRODUCTS) {
          if (p.shelfLife && !Array.isArray(batches[p.id])) {
            batches[p.id] = inventory[p.id] > 0 ? [{ qty: inventory[p.id], daysLeft: p.shelfLife }] : [];
          }
        }
        return {
          version: 2,
          branches: Math.min(3, Math.max(0, Math.floor(raw.branches) || 0)),
          staff: Boolean(raw.staff),
          day: Math.max(1, Number(raw.day) || 1),
          cash: roundMoney(raw.cash ?? base.cash),
          totalRevenue: roundMoney(raw.totalRevenue || 0),
          totalProfit: roundMoney(raw.totalProfit || 0),
          totalSpoiled: Number(raw.totalSpoiled) || 0,
          customersServed: Number(raw.customersServed) || 0,
          perfectChanges: Number(raw.perfectChanges) || 0,
          inventory,
          batches,
          prices: Object.assign(base.prices, raw.prices || {}),
          rentPerDay: Number(raw.rentPerDay) || 8,
          employees: Object.assign(base.employees, raw.employees || {}),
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

    getCompetitorStatus() {
      const day = this.saveData.day;
      return COMPETITORS.map((comp, idx) => {
        const promoShift = ((day + idx) % 3 === 0) ? -0.1 : (((day + idx) % 3 === 1) ? 0.05 : 0);
        const sampleProd = PRODUCTS.find(p => p.category === comp.focus) || PRODUCTS[0];
        const compPrice = roundMoney(sampleProd.defaultPrice * (comp.baseFactor + promoShift));
        const myPrice = this.saveData.prices[sampleProd.id] || sampleProd.defaultPrice;
        const pressure = myPrice > compPrice + 0.5 ? 'high' : (myPrice <= compPrice ? 'winning' : 'balanced');
        return {
          ...comp,
          focusProduct: sampleProd.name,
          focusProductId: sampleProd.id,
          compPrice,
          myPrice,
          promoLabel: promoShift < 0 ? '🔥 正在打折促销' : '常规营业',
          pressure
        };
      });
    }

    getPerishableSummary(productId) {
      const prod = PRODUCT_MAP[productId];
      if (!prod || !prod.shelfLife) return null;
      const list = Array.isArray(this.saveData.batches?.[productId]) ? this.saveData.batches[productId] : [];
      let nearExpiry = 0;
      let minDays = Infinity;
      for (const b of list) {
        if (b.qty > 0) {
          if (b.daysLeft <= 1) nearExpiry += b.qty;
          if (b.daysLeft < minDays) minDays = b.daysLeft;
        }
      }
      return {
        shelfLife: prod.shelfLife,
        nearExpiry,
        minDaysLeft: Number.isFinite(minDays) ? minDays : prod.shelfLife
      };
    }

    applyClearanceDiscount(productId) {
      const prod = PRODUCT_MAP[productId];
      if (!prod) return { ok: false, error: '未知商品' };
      const salePrice = roundMoney(Math.max(prod.cost, prod.defaultPrice * 0.8));
      this.saveData.prices[productId] = salePrice;
      this.save();
      return { ok: true, price: salePrice };
    }

    activateMarketing(campaignId) {
      const camp = MARKETING_CAMPAIGNS.find(c => c.id === campaignId);
      if (!camp) return { ok: false, error: '未知营销方案' };
      if (this.saveData.today.campaignId === campaignId) {
        return { ok: false, error: `今日已启用「${camp.name}」` };
      }
      if (this.saveData.today.campaignId !== 'none' && camp.id !== 'none') {
        return { ok: false, error: '每天只能启用 1 项主打营销活动，明日可更换！' };
      }
      if (camp.cost > 0) {
        if (this.saveData.cash < camp.cost) {
          return { ok: false, error: `店铺现金不足，需要 ¥${camp.cost}` };
        }
        this.saveData.cash = roundMoney(this.saveData.cash - camp.cost);
        this.saveData.today.marketingCost = roundMoney((this.saveData.today.marketingCost || 0) + camp.cost);
      }
      this.saveData.today.campaignId = camp.id;
      this.save();
      return { ok: true, campaign: camp, cash: this.saveData.cash };
    }

    trainEmployee(roleId) {
      const role = EMPLOYEE_ROLES.find(r => r.id === roleId);
      if (!role) return { ok: false, error: '未知员工岗位' };
      const cur = Math.max(0, Number(this.saveData.employees?.[roleId]) || 0);
      if (cur >= role.maxLevel) return { ok: false, error: `${role.name}已达满级 Lv.${role.maxLevel}` };
      const cost = role.baseCost * (cur + 1);
      if (this.saveData.cash < cost) {
        return { ok: false, error: `店铺现金不足（培养需要 ¥${cost}，当前 ¥${this.saveData.cash}）` };
      }
      this.saveData.cash = roundMoney(this.saveData.cash - cost);
      this.saveData.employees = this.saveData.employees || { cashier: 0, stocker: 0, marketer: 0 };
      this.saveData.employees[roleId] = cur + 1;
      this.save();
      return { ok: true, role, level: cur + 1, cost, cash: this.saveData.cash };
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
      if (prod.shelfLife) {
        const extraDays = (this.saveData.employees?.stocker || 0) >= 2 ? 1 : 0;
        this.saveData.batches[productId] = Array.isArray(this.saveData.batches[productId]) ? this.saveData.batches[productId] : [];
        this.saveData.batches[productId].push({ qty: count, daysLeft: prod.shelfLife + extraDays });
      }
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
      if (!['branch', 'staff'].includes(kind)) return false;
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

    consumeBatchesFifo(productId, qty) {
      const list = this.saveData.batches?.[productId];
      if (!Array.isArray(list)) return;
      let left = qty;
      list.sort((a, b) => a.daysLeft - b.daysLeft);
      while (left > 0 && list.length > 0) {
        const take = Math.min(left, list[0].qty);
        list[0].qty -= take;
        left -= take;
        if (list[0].qty <= 0) list.shift();
      }
    }

    generateCustomer() {
      const available = PRODUCTS.filter(p => (this.saveData.inventory[p.id] || 0) > 0);
      if (available.length === 0) {
        this.currentCustomer = null;
        return { ok: false, error: '货架已空！请先去「进货采购」补货再接待顾客！' };
      }

      const event = this.getTodayEvent();
      const camp = MARKETING_CAMPAIGNS.find(c => c.id === this.saveData.today.campaignId) || MARKETING_CAMPAIGNS[0];
      const marketerLvl = this.saveData.employees?.marketer || 0;
      const priceBoost = camp.priceTolerance + marketerLvl * 0.6;
      const names = ['乐乐同学', '朵朵妈妈', '张老师', '小宇哥哥', '暖暖妹妹', '陈爷爷'];
      const customerName = names[Math.floor(this.rng() * names.length)];

      // 结合竞争店铺与营销/员工溢价容忍度筛选可成交商品
      const pool = available.filter(p => {
        const price = this.saveData.prices[p.id] || p.defaultPrice;
        return price <= roundMoney(p.maxFair + priceBoost);
      });

      if (!pool.length) {
        this.currentCustomer = null;
        return { ok: false, error: '顾客觉得太贵（转向了隔壁竞争店铺），空手离开了。请调低售价或开启营销！' };
      }
      const bargain = this.rng() < 0.45;
      if (bargain) pool.sort((a, b) => this.saveData.prices[a.id] / a.defaultPrice - this.saveData.prices[b.id] / b.defaultPrice);
      const itemCount = Math.min(
        pool.length,
        1 + (this.saveData.branches || 0) + (camp.extraItems || 0) + (this.rng() > 0.45 ? 1 : 0)
      );
      const chosen = [];
      const copy = pool.slice();
      for (let i = 0; i < itemCount; i++) {
        if (!bargain) {
          copy.sort((a, b) => {
            const aHot = (a.category === event.hotCategory ? 2 : 0) + (camp.id === 'tasting' && a.shelfLife ? 2 : 0);
            const bHot = (b.category === event.hotCategory ? 2 : 0) + (camp.id === 'tasting' && b.shelfLife ? 2 : 0);
            return bHot - aHot;
          });
        }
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
        expectedChange,
        openedAt: Date.now()
      };
      return { ok: true, customer: this.currentCustomer };
    }

    checkoutCustomer(givenChange) {
      const c = this.currentCustomer;
      if (!c) return { ok: false, error: '当前没有等待结账的顾客' };
      const change = roundMoney(givenChange);
      const exact = Math.abs(change - c.expectedChange) < 0.001;
      const responseMs = Math.max(400, Date.now() - (c.openedAt || Date.now()));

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
        isFirstAttempt: true,
        responseMs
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

      for (const it of c.items) {
        this.saveData.inventory[it.productId] = Math.max(0, (this.saveData.inventory[it.productId] || 0) - it.qty);
        this.consumeBatchesFifo(it.productId, it.qty);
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

      const bonusCoins = 6 + (this.saveData.employees?.cashier || 0) * 2;
      Profile.grantIslandCoins(this.storage, bonusCoins);
      return {
        ok: true,
        exact: true,
        earned: c.totalDue,
        profitOnSale: roundMoney(c.totalDue - c.totalCogs),
        bonusCoins,
        cash: this.saveData.cash
      };
    }

    getTodayLedger() {
      const revenue = roundMoney(this.saveData.today.revenue);
      const cogs = roundMoney(this.saveData.today.cogs);
      const rent = this.saveData.rentPerDay + (this.saveData.branches || 0) * 2;
      const marketingCost = roundMoney(this.saveData.today.marketingCost || 0);
      const spoilageLoss = roundMoney(this.saveData.today.spoilageLoss || 0);
      const netProfit = roundMoney(revenue - cogs - rent - marketingCost - spoilageLoss);
      return {
        day: this.saveData.day,
        served: this.saveData.today.served,
        revenue,
        cogs,
        rent,
        marketingCost,
        spoilageLoss,
        netProfit
      };
    }

    advancePerishables() {
      let spoiledCount = 0;
      let spoilageLoss = 0;
      const stockerLvl = this.saveData.employees?.stocker || 0;
      for (const p of PRODUCTS) {
        if (!p.shelfLife) continue;
        const list = Array.isArray(this.saveData.batches?.[p.id]) ? this.saveData.batches[p.id] : [];
        const kept = [];
        for (const b of list) {
          b.daysLeft -= 1;
          if (b.daysLeft <= 0) {
            // 理货员高阶可挽救部分临期货
            const savedQty = stockerLvl >= 3 ? Math.floor(b.qty / 2) : 0;
            const lostQty = b.qty - savedQty;
            if (lostQty > 0) {
              spoiledCount += lostQty;
              spoilageLoss = roundMoney(spoilageLoss + lostQty * p.cost);
            }
            if (savedQty > 0) kept.push({ qty: savedQty, daysLeft: 1 });
          } else {
            kept.push(b);
          }
        }
        this.saveData.batches[p.id] = kept;
        this.saveData.inventory[p.id] = kept.reduce((sum, b) => sum + b.qty, 0);
      }
      this.saveData.totalSpoiled = (this.saveData.totalSpoiled || 0) + spoiledCount;
      return { spoiledCount, spoilageLoss };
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
          prompt: `第 ${ledger.day} 天营业额 ¥${ledger.revenue}，成本 ¥${ledger.cogs}，租金 ¥${ledger.rent}${ledger.marketingCost ? `，营销 ¥${ledger.marketingCost}` : ''}${ledger.spoilageLoss ? `，报损 ¥${ledger.spoilageLoss}` : ''}，净利润是多少？`,
          options: [`¥${ledger.netProfit}`, `¥${roundMoney(ledger.netProfit + 5)}`],
          answer: 0,
          explain: `净利润 = ${ledger.revenue} − ${ledger.cogs} − ${ledger.rent}${ledger.marketingCost ? ` − ${ledger.marketingCost}` : ''}${ledger.spoilageLoss ? ` − ${ledger.spoilageLoss}` : ''} = ${ledger.netProfit}`
        },
        isCorrect: correct,
        isFirstAttempt: true
      });

      if (!correct) {
        return {
          ok: true,
          correct: false,
          expectedProfit: ledger.netProfit,
          hint: `净利润 = 营业额 (${ledger.revenue}) − 成本 (${ledger.cogs}) − 租金 (${ledger.rent})${ledger.marketingCost ? ` − 营销 (${ledger.marketingCost})` : ''}${ledger.spoilageLoss ? ` − 报损 (${ledger.spoilageLoss})` : ''}`
        };
      }

      this.saveData.cash = roundMoney(Math.max(15, this.saveData.cash - ledger.rent));
      this.saveData.totalProfit = roundMoney(this.saveData.totalProfit + ledger.netProfit);
      const settledDay = this.saveData.day;
      this.currentCustomer = null;
      const spoilage = this.advancePerishables();
      this.saveData.day += 1;
      this.saveData.today = {
        revenue: 0,
        cogs: 0,
        marketingCost: 0,
        spoilageLoss: spoilage.spoilageLoss,
        campaignId: 'none',
        served: 0,
        closed: false
      };
      if (this.saveData.staff) {
        const hot = PRODUCTS.find(p => p.category === this.getTodayEvent().hotCategory) || PRODUCTS[0];
        this.saveData.inventory[hot.id] = (this.saveData.inventory[hot.id] || 0) + 2;
        if (hot.shelfLife) {
          this.saveData.batches[hot.id] = this.saveData.batches[hot.id] || [];
          this.saveData.batches[hot.id].push({ qty: 2, daysLeft: hot.shelfLife });
        }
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
        spoilage,
        nextDay: this.saveData.day,
        reward
      };
    }

    exportSnapshot() {
      return {
        version: 1,
        runId: `shop-day-${this.saveData.day}`,
        day: this.saveData.day,
        cash: this.saveData.cash,
        currentCustomer: this.currentCustomer ? JSON.parse(JSON.stringify(this.currentCustomer)) : null
      };
    }

    restoreSnapshot(snap) {
      if (!snap || typeof snap !== 'object') return { ok: false };
      if (snap.currentCustomer && snap.day === this.saveData.day) {
        this.currentCustomer = JSON.parse(JSON.stringify(snap.currentCustomer));
      }
      return { ok: true };
    }
  }

  return {
    SAVE_KEY,
    PRODUCTS,
    MARKET_EVENTS,
    COMPETITORS,
    MARKETING_CAMPAIGNS,
    EMPLOYEE_ROLES,
    DENOMINATIONS,
    LittleShopEngine
  };
});
