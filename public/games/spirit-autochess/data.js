/* 精灵自走棋 · 原创四科精灵、羁绊与 10 关 PvE 波次数据 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SpiritAutochessData = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const BOARD_ROWS = 4; // 0-1 敌方，2-3 己方
  const BOARD_COLS = 5;
  const BENCH_SIZE = 6;
  const MAX_LEVEL = 6;
  const XP_PER_LEVEL = [0, 0, 0, 4, 6, 8, 999]; // 3人口升4需要4xp，4升5需要6xp，5升6需要8xp

  const ELEMENTS = {
    chinese: { id: 'chinese', name: '语文·森灵', icon: '🌿', color: '#2e8b57', beats: 'math' },
    math: { id: 'math', name: '数学·雷鸣', icon: '⚡', color: '#d98a00', beats: 'english' },
    english: { id: 'english', name: '英语·潮汐', icon: '💧', color: '#1e78c8', beats: 'science' },
    science: { id: 'science', name: '科学·烈焰', icon: '🔥', color: '#d63e3e', beats: 'chinese' }
  };

  const ROLES = {
    tank: { id: 'tank', name: '铁壁', icon: '🛡️' },
    carry: { id: 'carry', name: '强攻', icon: '⚔️' },
    support: { id: 'support', name: '秘术', icon: '✨' }
  };

  const TRAITS = {
    chinese: {
      id: 'chinese', name: '语文·森灵', icon: '🌿',
      tiers: [
        { count: 2, label: '全队生命 +15%', bonus: { hpPct: 0.15 } },
        { count: 3, label: '全队生命 +30% · 每拍回血', bonus: { hpPct: 0.3, regen: 6 } }
      ]
    },
    math: {
      id: 'math', name: '数学·雷鸣', icon: '⚡',
      tiers: [
        { count: 2, label: '全队 25% 暴击（1.6倍）', bonus: { crit: 0.25 } },
        { count: 3, label: '全队 45% 暴击（1.6倍）', bonus: { crit: 0.45 } }
      ]
    },
    english: {
      id: 'english', name: '英语·潮汐', icon: '💧',
      tiers: [
        { count: 2, label: '普攻额外回蓝 +10', bonus: { bonusMana: 10 } },
        { count: 3, label: '开场 +30 蓝 · 普攻额外回蓝 +20', bonus: { startMana: 30, bonusMana: 20 } }
      ]
    },
    science: {
      id: 'science', name: '科学·烈焰', icon: '🔥',
      tiers: [
        { count: 2, label: '全队攻击 +18%', bonus: { atkPct: 0.18 } },
        { count: 3, label: '全队攻击 +35%', bonus: { atkPct: 0.35 } }
      ]
    },
    tank: {
      id: 'tank', name: '铁壁', icon: '🛡️',
      tiers: [
        { count: 2, label: '全队减伤 15%', bonus: { dmgReduce: 0.15 } },
        { count: 3, label: '全队减伤 28%', bonus: { dmgReduce: 0.28 } }
      ]
    },
    carry: {
      id: 'carry', name: '强攻', icon: '⚔️',
      tiers: [
        { count: 2, label: '强攻单位攻击 +22%', bonus: { carryAtkPct: 0.22 } },
        { count: 3, label: '强攻单位攻击 +40%', bonus: { carryAtkPct: 0.4 } }
      ]
    }
  };

  // 12 只原创精灵（语数英科各 3 只，1~3 费）
  const UNITS = [
    // 语文·森灵
    {
      id: 'ch-sprout', name: '竹叶芽', evo2: '墨竹灵', evo3: '诗仙翠龙',
      icon: '🎋', element: 'chinese', role: 'tank', cost: 1,
      hp: 150, atk: 20, range: 1, maxMana: 50,
      skill: { name: '竹影护盾', kind: 'shield', value: 65, desc: '为自己套上厚实竹叶护盾' }
    },
    {
      id: 'ch-crane', name: '墨羽鹤', evo2: '云笺鹤', evo3: '青云诗鹤',
      icon: '🦢', element: 'chinese', role: 'support', cost: 2,
      hp: 120, atk: 24, range: 3, maxMana: 60,
      skill: { name: '春风化雨', kind: 'heal', value: 55, desc: '治疗生命最低的 2 名友军' }
    },
    {
      id: 'ch-panda', name: '书卷熊', evo2: '翰林熊', evo3: '文曲巨熊',
      icon: '🐼', element: 'chinese', role: 'tank', cost: 3,
      hp: 210, atk: 28, range: 1, maxMana: 60,
      skill: { name: '成语震地', kind: 'aoe', mult: 1.5, desc: '震击周围敌人并回复少量生命' }
    },

    // 数学·雷鸣
    {
      id: 'ma-fox', name: '算珠狐', evo2: '灵算狐', evo3: '九尾雷狐',
      icon: '🦊', element: 'math', role: 'carry', cost: 1,
      hp: 105, atk: 28, range: 2, maxMana: 50,
      skill: { name: '闪电连算', kind: 'strike', mult: 2.1, desc: '对目标发射高倍雷电光束' }
    },
    {
      id: 'ma-owl', name: '几何枭', evo2: '星盘枭', evo3: '穹顶雷枭',
      icon: '🦉', element: 'math', role: 'carry', cost: 2,
      hp: 125, atk: 34, range: 3, maxMana: 60,
      skill: { name: '三角雷阵', kind: 'aoe', mult: 1.45, desc: '召唤雷阵打击至多 3 名敌人' }
    },
    {
      id: 'ma-lion', name: '黄金狮', evo2: '雷霆狮', evo3: '数理雷王',
      icon: '🦁', element: 'math', role: 'tank', cost: 3,
      hp: 195, atk: 36, range: 1, maxMana: 55,
      skill: { name: '雷光猛扑', kind: 'strike', mult: 2.3, desc: '雷电重击并获得护盾' }
    },

    // 英语·潮汐
    {
      id: 'en-otter', name: '泡泡獭', evo2: '音标獭', evo3: '海韵水獭',
      icon: '🦦', element: 'english', role: 'tank', cost: 1,
      hp: 145, atk: 21, range: 1, maxMana: 50,
      skill: { name: '潮汐泡泡', kind: 'shield', value: 60, desc: '生成水泡护盾并溅射敌人' }
    },
    {
      id: 'en-dolphin', name: '韵律豚', evo2: '歌谣豚', evo3: '星海吟豚',
      icon: '🐬', element: 'english', role: 'support', cost: 2,
      hp: 120, atk: 25, range: 3, maxMana: 55,
      skill: { name: '旋律回响', kind: 'heal', value: 50, desc: '为友军回血并加速回蓝' }
    },
    {
      id: 'en-whale', name: '词海鲸', evo2: '苍澜鲸', evo3: '深蓝语鲸',
      icon: '🐳', element: 'english', role: 'carry', cost: 3,
      hp: 165, atk: 38, range: 3, maxMana: 65,
      skill: { name: '巨浪词潮', kind: 'aoe', mult: 1.6, desc: '掀起浪潮席卷敌方全场' }
    },

    // 科学·烈焰
    {
      id: 'sc-beetle', name: '磁铁虫', evo2: '赤焰甲', evo3: '熔核圣甲',
      icon: '🪲', element: 'science', role: 'tank', cost: 1,
      hp: 155, atk: 22, range: 1, maxMana: 55,
      skill: { name: '磁能护壳', kind: 'shield', value: 70, desc: '展开高温磁力护盾' }
    },
    {
      id: 'sc-salamander', name: '火晶蜥', evo2: '炎尾龙', evo3: '烈日星龙',
      icon: '🦎', element: 'science', role: 'carry', cost: 2,
      hp: 115, atk: 35, range: 2, maxMana: 50,
      skill: { name: '熔岩火球', kind: 'strike', mult: 2.2, desc: '投掷高热火球重创目标' }
    },
    {
      id: 'sc-phoenix', name: '赤焰雀', evo2: '日冕凰', evo3: '星火神凰',
      icon: '🦅', element: 'science', role: 'carry', cost: 3,
      hp: 150, atk: 42, range: 3, maxMana: 60,
      skill: { name: '日冕风暴', kind: 'aoe', mult: 1.65, desc: '释放炽热火焰风暴灼烧敌群' }
    }
  ];

  const UNIT_MAP = Object.fromEntries(UNITS.map(u => [u.id, u]));

  const QUIZ_REWARDS = {
    gold: { id: 'gold', name: '金币补给', icon: '🪙', desc: '答对 +5 金币' },
    reroll: { id: 'reroll', name: '免费刷店 +2经验', icon: '🔄', desc: '答对免费刷新并 +2 经验' },
    blessing: { id: 'blessing', name: '战前祝福 +装备', icon: '✨', desc: '答对激活战前祝福并获得 1 件基础装备' }
  };

  // 5 种关卡天气（敌我共享，按关卡轮换）
  const WEATHERS = [
    { id: 'sunny', name: '晴天', icon: '☀️', desc: '科学·烈焰单位攻击 +15%' },
    { id: 'rain', name: '暴雨', icon: '🌧️', desc: '英语·潮汐单位普攻额外回蓝 +8' },
    { id: 'storm', name: '雷暴', icon: '⚡', desc: '数学·雷鸣单位开场 +20 蓝' },
    { id: 'dew', name: '晨露', icon: '🌿', desc: '语文·森灵单位每拍回复 +5 生命' },
    { id: 'sand', name: '沙暴', icon: '🏜️', desc: '铁壁单位额外减伤 +10%' }
  ];
  const WEATHER_MAP = Object.fromEntries(WEATHERS.map(w => [w.id, w]));

  // 基础装备与二合一特殊装备
  const ITEMS = [
    { id: 'power_glove', name: '力量护腕', icon: '🥊', tier: 'base', desc: '攻击 +12', bonus: { atk: 12 } },
    { id: 'vital_orb', name: '生命宝珠', icon: '💚', tier: 'base', desc: '生命 +65', bonus: { hp: 65 } },
    { id: 'mana_crystal', name: '能量水晶', icon: '💎', tier: 'base', desc: '开场蓝 +20 · 普攻回蓝 +5', bonus: { startMana: 20, bonusMana: 5 } },
    { id: 'iron_shell', name: '坚硬甲壳', icon: '🐢', tier: 'base', desc: '开场护盾 +40 · 减伤 +10%', bonus: { shield: 40, dmgReduce: 0.1 } },

    { id: 'vamp_fang', name: '吸血之牙', icon: '🦷', tier: 'special', recipe: ['vital_orb', 'power_glove'], desc: '生命 +80 · 攻击 +16 · 普攻吸血 25%', bonus: { hp: 80, atk: 16, lifesteal: 0.25 } },
    { id: 'crit_eye', name: '暴击之眼', icon: '👁️', tier: 'special', recipe: ['power_glove', 'mana_crystal'], desc: '攻击 +18 · 开场蓝 +20 · 暴击 +25%', bonus: { atk: 18, startMana: 20, crit: 0.25 } },
    { id: 'aegis_shield', name: '守护圣盾', icon: '🛡️', tier: 'special', recipe: ['vital_orb', 'iron_shell'], desc: '生命 +90 · 开场护盾 +95 · 减伤 +15%', bonus: { hp: 90, shield: 95, dmgReduce: 0.15 } },
    { id: 'thorns_armor', name: '反伤铠甲', icon: '🌵', tier: 'special', recipe: ['iron_shell', 'power_glove'], desc: '攻击 +14 · 护盾 +50 · 反弹 20% 普攻伤害', bonus: { atk: 14, shield: 50, reflect: 0.2 } },
    { id: 'frost_orb', name: '冰冻宝珠', icon: '❄️', tier: 'special', recipe: ['mana_crystal', 'iron_shell'], desc: '开场蓝 +30 · 护盾 +45 · 技能伤害 +25%', bonus: { startMana: 30, shield: 45, skillPct: 0.25 } },
    { id: 'heal_gem', name: '治疗宝石', icon: '💖', tier: 'special', recipe: ['vital_orb', 'mana_crystal'], desc: '生命 +75 · 开场蓝 +25 · 每拍自愈 +10', bonus: { hp: 75, startMana: 25, regen: 10 } }
  ];
  const ITEM_MAP = Object.fromEntries(ITEMS.map(item => [item.id, item]));
  const BASE_ITEM_IDS = ITEMS.filter(i => i.tier === 'base').map(i => i.id);
  const SPECIAL_RECIPES = ITEMS.filter(i => i.tier === 'special');

  // 4 组学科双人合体技（每场各触发一次）
  const COMBO_SKILLS = [
    {
      id: 'combo-dew-tide',
      name: '润物无声',
      icon: '🌊',
      elements: ['chinese', 'english'],
      triggerTick: 2,
      desc: '语文+英语：全队 +45 护盾并 +20 蓝量'
    },
    {
      id: 'combo-storm-tide',
      name: '导电风暴',
      icon: '⛈️',
      elements: ['math', 'english'],
      triggerTick: 3,
      desc: '数学+英语：雷水打击至多 3 敌并削减蓝量'
    },
    {
      id: 'combo-flame-forest',
      name: '烈焰藤蔓',
      icon: '🌺',
      elements: ['science', 'chinese'],
      triggerTick: 4,
      desc: '科学+语文：全体敌军灼烧并回复我方 15% 生命'
    },
    {
      id: 'combo-thunder-core',
      name: '熔核雷霆',
      icon: '☄️',
      elements: ['math', 'science'],
      triggerTick: 5,
      desc: '数学+科学：锁定敌方最高血量施放超强重击'
    }
  ];

  // 10 关 PvE 关卡
  const WAVES = [
    {
      round: 1, title: '森林试炼', reward: 6,
      enemies: [
        { unitId: 'ch-sprout', star: 1, row: 1, col: 2 },
        { unitId: 'ma-fox', star: 1, row: 0, col: 3 }
      ]
    },
    {
      round: 2, title: '海湾巡逻', reward: 6,
      enemies: [
        { unitId: 'en-otter', star: 1, row: 1, col: 1 },
        { unitId: 'en-otter', star: 1, row: 1, col: 3 },
        { unitId: 'en-dolphin', star: 1, row: 0, col: 2 }
      ]
    },
    {
      round: 3, title: '雷电小队', reward: 7,
      enemies: [
        { unitId: 'sc-beetle', star: 1, row: 1, col: 2 },
        { unitId: 'ma-fox', star: 1, row: 0, col: 1 },
        { unitId: 'ma-owl', star: 1, row: 0, col: 3 }
      ]
    },
    {
      round: 4, title: '首领 · 熔岩守卫', boss: true, reward: 9,
      enemies: [
        { unitId: 'sc-beetle', star: 2, row: 1, col: 2 },
        { unitId: 'sc-salamander', star: 1, row: 0, col: 1 },
        { unitId: 'ch-crane', star: 1, row: 0, col: 3 }
      ]
    },
    {
      round: 5, title: '森灵协奏', reward: 8,
      enemies: [
        { unitId: 'ch-sprout', star: 2, row: 1, col: 1 },
        { unitId: 'ch-panda', star: 1, row: 1, col: 3 },
        { unitId: 'ch-crane', star: 1, row: 0, col: 2 },
        { unitId: 'ma-fox', star: 1, row: 0, col: 4 }
      ]
    },
    {
      round: 6, title: '潮汐涌动', reward: 8,
      enemies: [
        { unitId: 'en-otter', star: 2, row: 1, col: 1 },
        { unitId: 'sc-beetle', star: 2, row: 1, col: 3 },
        { unitId: 'en-dolphin', star: 1, row: 0, col: 1 },
        { unitId: 'en-whale', star: 1, row: 0, col: 3 }
      ]
    },
    {
      round: 7, title: '炎雷交锋', reward: 9,
      enemies: [
        { unitId: 'ma-lion', star: 2, row: 1, col: 2 },
        { unitId: 'sc-salamander', star: 2, row: 0, col: 1 },
        { unitId: 'ma-owl', star: 2, row: 0, col: 3 },
        { unitId: 'ch-crane', star: 1, row: 0, col: 0 }
      ]
    },
    {
      round: 8, title: '首领 · 雷暴龙灵', boss: true, reward: 11,
      enemies: [
        { unitId: 'ma-lion', star: 2, row: 1, col: 1 },
        { unitId: 'ch-panda', star: 2, row: 1, col: 3 },
        { unitId: 'ma-owl', star: 2, row: 0, col: 2 },
        { unitId: 'sc-phoenix', star: 1, row: 0, col: 4 },
        { unitId: 'en-dolphin', star: 2, row: 0, col: 0 }
      ]
    },
    {
      round: 9, title: '四科精英团', reward: 11,
      enemies: [
        { unitId: 'ch-panda', star: 2, row: 1, col: 1 },
        { unitId: 'ma-lion', star: 2, row: 1, col: 3 },
        { unitId: 'en-whale', star: 2, row: 0, col: 0 },
        { unitId: 'sc-phoenix', star: 2, row: 0, col: 2 },
        { unitId: 'ch-crane', star: 2, row: 0, col: 4 }
      ]
    },
    {
      round: 10, title: '终极首领 · 星庭领主', boss: true, reward: 15,
      enemies: [
        { unitId: 'ch-panda', star: 3, row: 1, col: 2 },
        { unitId: 'ma-lion', star: 2, row: 1, col: 0 },
        { unitId: 'sc-beetle', star: 2, row: 1, col: 4 },
        { unitId: 'sc-phoenix', star: 2, row: 0, col: 1 },
        { unitId: 'en-whale', star: 2, row: 0, col: 3 },
        { unitId: 'en-dolphin', star: 2, row: 0, col: 2 }
      ]
    }
  ];

  function getUnitById(id) {
    return UNIT_MAP[id] || UNITS[0];
  }

  function getDisplayName(unitId, star) {
    const spec = getUnitById(unitId);
    if (star >= 3) return spec.evo3;
    if (star === 2) return spec.evo2;
    return spec.name;
  }

  function getScaledStats(unitId, star) {
    const spec = getUnitById(unitId);
    const mult = star >= 3 ? 2.6 : star === 2 ? 1.7 : 1;
    return {
      maxHp: Math.round(spec.hp * mult),
      atk: Math.round(spec.atk * mult),
      range: spec.range,
      maxMana: spec.maxMana
    };
  }

  function getItemById(id) {
    return ITEM_MAP[id] || null;
  }

  function getWeatherById(id) {
    return WEATHER_MAP[id] || WEATHERS[0];
  }

  return {
    BOARD_ROWS,
    BOARD_COLS,
    BENCH_SIZE,
    MAX_LEVEL,
    XP_PER_LEVEL,
    ELEMENTS,
    ROLES,
    TRAITS,
    UNITS,
    QUIZ_REWARDS,
    WEATHERS,
    ITEMS,
    BASE_ITEM_IDS,
    SPECIAL_RECIPES,
    COMBO_SKILLS,
    WAVES,
    getUnitById,
    getItemById,
    getWeatherById,
    getDisplayName,
    getScaledStats
  };
});
