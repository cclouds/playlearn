/* 精灵岛冒险 · 三年级全科亲子版 — 棋盘、属性与精灵图鉴数据 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.IslandAdventureData = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const SUBJECTS = {
    chinese: {
      id: 'chinese',
      name: '语文',
      element: '草系',
      region: '诗词森林',
      color: '#2e8b57',
      bg: '#eaf7ef',
      border: '#9fd8b6',
      icon: '🌿',
      badgeName: '青叶徽章'
    },
    math: {
      id: 'math',
      name: '数学',
      element: '火系',
      region: '算术火山',
      color: '#d9532f',
      bg: '#fff0ea',
      border: '#f3b7a3',
      icon: '🔥',
      badgeName: '烈焰徽章'
    },
    english: {
      id: 'english',
      name: '英语',
      element: '水系',
      region: '单词海湾',
      color: '#1e78c8',
      bg: '#eaf4ff',
      border: '#a1ccf5',
      icon: '💧',
      badgeName: '浪花徽章'
    },
    science: {
      id: 'science',
      name: '科学',
      element: '星电系',
      region: '奇趣实验室',
      color: '#8a4ec7',
      bg: '#f5eeff',
      border: '#cbb0ec',
      icon: '⚡',
      badgeName: '星光徽章'
    }
  };

  // 16 只原创精灵（每学科 4 只，均支持 2 阶进化，Lv.3 进化为高阶形态）
  const MONSTERS = [
    // 语文 · 草系
    {
      id: 'ch-01', subject: 'chinese', rarity: 'common', hp: 1, reward: 80,
      name: '竹叶芽', evoName: '青竹词侠', emoji: '🎋', evoEmoji: '🎍',
      skill: '诗韵提示', skillDesc: '语文题答对额外 +15 金币',
      dex: '喜欢在晨读时跟着背古诗，耳朵像两片嫩竹叶。'
    },
    {
      id: 'ch-02', subject: 'chinese', rarity: 'common', hp: 1, reward: 90,
      name: '墨点蛙', evoName: '妙笔书蛙', emoji: '🐸', evoEmoji: '🦚',
      skill: '成语连击', skillDesc: '连对时额外 +10 经验',
      dex: '肚皮上藏着一滴神奇墨水，最擅长记住成语故事。'
    },
    {
      id: 'ch-03', subject: 'chinese', rarity: 'rare', hp: 2, reward: 140,
      name: '云锦狐', evoName: '锦绣文狐', emoji: '🦊', evoEmoji: '🦌',
      skill: '火眼金睛', skillDesc: '答语文题首次可免费用一次提示',
      dex: '尾巴像展开的画卷，一眼就能揪出句子里的小病句。'
    },
    {
      id: 'ch-04', subject: 'chinese', rarity: 'epic', hp: 2, reward: 180,
      name: '古诗灵鹿', evoName: '盛唐诗圣鹿', emoji: '🦌', evoEmoji: '🐉',
      skill: '文曲护盾', skillDesc: '出战时答错不扣护盾（每场 1 次）',
      dex: '诗词森林的守护精灵，脚印落处会开出唐诗小花。'
    },

    // 数学 · 火系
    {
      id: 'ma-01', subject: 'math', rarity: 'common', hp: 1, reward: 80,
      name: '火花喵', evoName: '算术烈狮', emoji: '🐱', evoEmoji: '🦁',
      skill: '速算火花', skillDesc: '数学题答对额外 +15 金币',
      dex: '胡须会随着乘法口诀一闪一闪，口算又快又准。'
    },
    {
      id: 'ma-02', subject: 'math', rarity: 'common', hp: 1, reward: 90,
      name: '积木龙', evoName: '几何炎龙', emoji: '🦎', evoEmoji: '🦖',
      skill: '周长测量', skillDesc: '数学题经验 +10',
      dex: '背上的鳞片全是标准正方形，量周长和面积一把好手。'
    },
    {
      id: 'ma-03', subject: 'math', rarity: 'rare', hp: 2, reward: 140,
      name: '齿轮焰犬', evoName: '时计炎狼', emoji: '🐕', evoEmoji: '🐺',
      skill: '精准审题', skillDesc: '数学题首次可免费用一次提示',
      dex: '尾巴像钟表指针，最擅长解决时间换算和应用题。'
    },
    {
      id: 'ma-04', subject: 'math', rarity: 'epic', hp: 2, reward: 180,
      name: '赤金算凰', evoName: '九章烈焰凰', emoji: '🐥', evoEmoji: '🦅',
      skill: '烈焰暴击', skillDesc: '答对数学题直接额外扣敌方 1 点血（对 Boss 也生效）',
      dex: '算术火山的传说精灵，展翅时会洒下金色数字火花。'
    },

    // 英语 · 水系
    {
      id: 'en-01', subject: 'english', rarity: 'common', hp: 1, reward: 80,
      name: '泡泡豚', evoName: '单词海豚王', emoji: '🐬', evoEmoji: '🐳',
      skill: '自然拼读', skillDesc: '英语题答对额外 +15 金币',
      dex: '吐出的每个彩色泡泡里都藏着一个会发音的英语单词。'
    },
    {
      id: 'en-02', subject: 'english', rarity: 'common', hp: 1, reward: 90,
      name: '贝壳企鹅', evoName: '船长冰企鹅', emoji: '🐧', evoEmoji: '🦭',
      skill: '口语扬帆', skillDesc: '英语题经验 +10',
      dex: '总爱戴着小水手帽，见到谁都会礼貌地说 Nice to meet you!'
    },
    {
      id: 'en-03', subject: 'english', rarity: 'rare', hp: 2, reward: 140,
      name: '珊瑚水母', evoName: '星海语母', emoji: '🪼', evoEmoji: '🐙',
      skill: '词义感应', skillDesc: '英语题首次可免费用一次提示',
      dex: '触手发光时能把中英文意思连成彩虹桥。'
    },
    {
      id: 'en-04', subject: 'english', rarity: 'epic', hp: 2, reward: 180,
      name: '潮汐鲸灵', evoName: '环海译鲸', emoji: '🐋', evoEmoji: '🦈',
      skill: '碧波护航', skillDesc: '出战时答错不扣护盾（每场 1 次）',
      dex: '游遍单词海湾的温和巨兽，能听懂世界各地的问候。'
    },

    // 科学 · 星电系
    {
      id: 'sc-01', subject: 'science', rarity: 'common', hp: 1, reward: 80,
      name: '磁力鼠', evoName: '超导雷鼠', emoji: '🐹', evoEmoji: '⚡',
      skill: '南北极吸引', skillDesc: '科学题答对额外 +15 金币',
      dex: '两只小耳朵分别是 N 极和 S 极，能轻松吸起回形针。'
    },
    {
      id: 'sc-02', subject: 'science', rarity: 'common', hp: 1, reward: 90,
      name: '水滴云宝', evoName: '气象雷云兽', emoji: '☁️', evoEmoji: '🌩️',
      skill: '三态变身', skillDesc: '科学题经验 +10',
      dex: '天冷变冰晶，天热变水蒸气，最懂水的三态变化。'
    },
    {
      id: 'sc-03', subject: 'science', rarity: 'rare', hp: 2, reward: 140,
      name: '棱镜猫头鹰', evoName: '星光博士枭', emoji: '🦉', evoEmoji: '🦋',
      skill: '实验推理', skillDesc: '科学题首次可免费用一次提示',
      dex: '戴着放大镜般的眼睛，总爱把自然现象问个明白。'
    },
    {
      id: 'sc-04', subject: 'science', rarity: 'epic', hp: 2, reward: 180,
      name: '星核甲虫', evoName: '银河探索机甲', emoji: '🪲', evoEmoji: '🚀',
      skill: '星能充能', skillDesc: '答对科学题额外获得 1 颗普通星晶',
      dex: '奇趣实验室的神秘精灵，外壳刻着太阳系行星轨迹。'
    }
  ];

  // 24 格环形棋盘（7x7 外圈：顶 7 格 0..6，右 5 格 7..11，底 7 格 12..18，左 5 格 19..23）
  const BOARD_TILES = [
    { index: 0,  type: 'start',  name: '精灵学院',     desc: '出发与补给！经过或停留领 +100 金币与 +1 星晶', icon: '🏫' },
    { index: 1,  type: 'wild',   subject: 'chinese', monsterId: 'ch-01', name: '竹林晨读', icon: '🎋' },
    { index: 2,  type: 'wild',   subject: 'math',    monsterId: 'ma-01', name: '口算小径', icon: '🐱' },
    { index: 3,  type: 'event',  name: '奇遇草丛',   desc: '翻开一张趣味冒险卡！', icon: '🎁' },
    { index: 4,  type: 'wild',   subject: 'english', monsterId: 'en-01', name: '泡泡码头', icon: '🐬' },
    { index: 5,  type: 'wild',   subject: 'science', monsterId: 'sc-01', name: '磁铁工坊', icon: '🐹' },
    { index: 6,  type: 'gym',    subject: 'chinese', name: '诗词学堂', desc: '答对 2 道语文题赢得「青叶徽章」！', icon: '🏛️' },

    { index: 7,  type: 'wild',   subject: 'chinese', monsterId: 'ch-02', name: '成语荷塘', icon: '🐸' },
    { index: 8,  type: 'shop',   name: '精灵商店',   desc: '购买彩虹星晶、提示卡或进化糖果', icon: '🛍️' },
    { index: 9,  type: 'wild',   subject: 'math',    monsterId: 'ma-02', name: '积木广场', icon: '🦎' },
    { index: 10, type: 'wild',   subject: 'english', monsterId: 'en-02', name: '企鹅港湾', icon: '🐧' },
    { index: 11, type: 'wild',   subject: 'science', monsterId: 'sc-02', name: '气象云台', icon: '☁️' },

    { index: 12, type: 'gym',    subject: 'math',    name: '算术学堂', desc: '答对 2 道数学题赢得「烈焰徽章」！', icon: '🌋' },
    { index: 13, type: 'wild',   subject: 'chinese', monsterId: 'ch-03', name: '画卷山谷', icon: '🦊' },
    { index: 14, type: 'event',  name: '调皮团埋伏', desc: '遇到捣蛋事件或隐藏宝箱！', icon: '🎈' },
    { index: 15, type: 'wild',   subject: 'math',    monsterId: 'ma-03', name: '时钟高塔', icon: '🐕' },
    { index: 16, type: 'center', name: '岛屿驿站',   desc: '免费恢复护盾，并赠送 1 张提示卡！', icon: '🏥' },
    { index: 17, type: 'wild',   subject: 'english', monsterId: 'en-03', name: '珊瑚灯塔', icon: '🪼' },

    { index: 18, type: 'gym',    subject: 'english', name: '海湾学堂', desc: '答对 2 道英语题赢得「浪花徽章」！', icon: '⚓' },
    { index: 19, type: 'wild',   subject: 'science', monsterId: 'sc-03', name: '棱镜树屋', icon: '🦉' },
    { index: 20, type: 'wild',   subject: 'chinese', monsterId: 'ch-04', name: '唐诗秘境', icon: '🦌' },
    { index: 21, type: 'wild',   subject: 'math',    monsterId: 'ma-04', name: '九章峰顶', icon: '🐥' },
    { index: 22, type: 'wild',   subject: 'english', monsterId: 'en-04', name: '潮汐海峡', icon: '🐋' },
    { index: 23, type: 'gym',    subject: 'science', name: '星光学堂', desc: '答对 2 道科学题赢得「星光徽章」！', icon: '🔭' }
  ];

  // 7x7 网格坐标（1-indexed CSS grid row/col）
  const TILE_POSITIONS = [
    [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7],
    [2, 7], [3, 7], [4, 7], [5, 7], [6, 7],
    [7, 7], [7, 6], [7, 5], [7, 4], [7, 3], [7, 2],
    [7, 1], [6, 1], [5, 1], [4, 1], [3, 1], [2, 1]
  ];

  // 奇遇事件卡
  const EVENTS = [
    {
      id: 'ev-chest',
      title: '捡到闪亮宝箱！',
      desc: '草丛里藏着旅行家的宝箱，获得 +80 金币和 1 颗星晶！',
      effect: { coins: 80, balls: 1 }
    },
    {
      id: 'ev-candy',
      title: '发现神奇经验糖！',
      desc: '出战精灵开心吃下糖果，立刻获得 +2 级成长经验！',
      effect: { exp: 2 }
    },
    {
      id: 'ev-hint',
      title: '大木博士的锦囊',
      desc: '博士送来学习锦囊：获得 +2 张提示卡！',
      effect: { hints: 2 }
    },
    {
      id: 'ev-rocket',
      title: '调皮团来捣蛋！',
      desc: '快答对 1 道综合题把他们赶跑，还能反抢 +100 金币！',
      effect: { quizBonus: 100 }
    },
    {
      id: 'ev-tailwind',
      title: '顺风加速！',
      desc: '乘着比雕的顺风，额外前进 2 步并获得 +40 金币！',
      effect: { coins: 40, move: 2 }
    },
    {
      id: 'ev-team',
      title: '亲子默契时刻！',
      desc: '双方击掌一次！当前玩家和搭档各自获得 +50 金币！',
      effect: { allCoins: 50 }
    }
  ];

  const SHOP_ITEMS = [
    { id: 'ball',      name: '星晶 ×2',     price: 60,  icon: '🔴', desc: '补充 2 颗星晶，抓更多精灵' },
    { id: 'hint',      name: '提示卡 ×2',     price: 50,  icon: '💡', desc: '答题时排除 2 个错误选项' },
    { id: 'candy',     name: '进化经验糖',     price: 90,  icon: '🍬', desc: '让当前出战精灵立刻升 1 级（3 级进化！）' },
    { id: 'superball', name: '彩虹星晶',     price: 120, icon: '🟣', desc: '答对 1 题即可直接收服稀有/传说精灵' }
  ];

  function getMonsterById(id) {
    return MONSTERS.find(m => m.id === id) || MONSTERS[0];
  }

  return {
    SUBJECTS,
    MONSTERS,
    BOARD_TILES,
    TILE_POSITIONS,
    EVENTS,
    SHOP_ITEMS,
    getMonsterById
  };
});
