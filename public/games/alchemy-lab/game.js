/* PlayLearn V6.5 · 魔法炼金实验室引擎（元素收集 / 配方组合 / 化学启蒙与安全虚拟实验 / 明确区分幻想与真实科学） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Profile);
  } else {
    const api = factory(root.PlayLearnProfile);
    root.AlchemyLabEngine = api.AlchemyLabEngine;
    root.AlchemyLabData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
  const SAVE_KEY = 'playlearn-alchemy-lab-v1';

  const ELEMENTS = [
    { id: 'H', symbol: 'H₂', name: '氢气', icon: '💨', kind: 'real-science' },
    { id: 'O', symbol: 'O₂', name: '氧气', icon: '🫧', kind: 'real-science' },
    { id: 'H2O', symbol: 'H₂O', name: '纯净水', icon: '💧', kind: 'real-science' },
    { id: 'Na', symbol: 'Na', name: '钠元素', icon: '🧂', kind: 'real-science' },
    { id: 'Cl', symbol: 'Cl', name: '氯元素', icon: '🧪', kind: 'real-science' },
    { id: 'Fe', symbol: 'Fe', name: '铁元素', icon: '⚙️', kind: 'real-science' },
    { id: 'vinegar', symbol: 'CH₃COOH', name: '食用白醋', icon: '🍶', kind: 'real-science' },
    { id: 'soda', symbol: 'NaHCO₃', name: '小苏打', icon: '🥄', kind: 'real-science' },
    { id: 'sun-crystal', symbol: '☀', name: '日光晶', icon: '💎', kind: 'fantasy' },
    { id: 'star-dust', symbol: '✦', name: '星辰尘', icon: '✨', kind: 'fantasy' },
    { id: 'cloud-dew', symbol: '☁', name: '云絮露', icon: '☁️', kind: 'fantasy' }
  ];

  const RECIPES = [
    {
      id: 'water-synthesis',
      pair: ['H', 'O'],
      name: '水分子合成 (2H₂ + O₂ → 2H₂O)',
      icon: '💧',
      isRealScience: true,
      categoryLabel: '真实化学/科学',
      fact: '2 个氢分子与 1 个氧分子在点燃条件下化合生成水！现实中氢气易燃，仅可在专业实验室演示。'
    },
    {
      id: 'co2-fizz',
      pair: ['soda', 'vinegar'],
      name: '二氧化碳泡沫反应 (CO₂)',
      icon: '🌋',
      isRealScience: true,
      categoryLabel: '真实化学/科学',
      fact: '酸性的白醋与碱性的小苏打发生酸碱反应，快速释放大量无毒二氧化碳气体气泡，是经典家庭安全科普实验！'
    },
    {
      id: 'salt-crystal',
      pair: ['Cl', 'Na'],
      name: '氯化钠食盐晶体 (NaCl)',
      icon: '🧂',
      isRealScience: true,
      categoryLabel: '真实化学/科学',
      fact: '活泼金属钠与黄绿色氯气化合后会变成日常生活中安全的食盐（氯化钠）！现实中纯钠遇水剧烈反应，本实验仅作虚拟分子启蒙。'
    },
    {
      id: 'iron-oxide',
      pair: ['Fe', 'O'],
      name: '氧化铁红锈 (Fe₂O₃)',
      icon: '🟠',
      isRealScience: true,
      categoryLabel: '真实化学/科学',
      fact: '铁长期接触空气中的氧气和水分会被氧化生成红褐色的氧化铁（铁锈），涂漆防潮可以隔绝氧气防锈。'
    },
    {
      id: 'salt-solution',
      pair: ['H2O', 'soda'],
      name: '弱碱性小苏打溶液',
      icon: '🥤',
      isRealScience: true,
      categoryLabel: '真实化学/科学',
      fact: '小苏打（碳酸氢钠）易溶于水形成弱碱性溶液，常用于中和酸性污渍与烘焙发面。'
    },
    {
      id: 'rainbow-floatstone',
      pair: ['cloud-dew', 'sun-crystal'],
      name: '彩虹浮石',
      icon: '🌈',
      isRealScience: false,
      categoryLabel: '魔法幻想设定',
      fact: '【幻想说明】这是 PlayLearn 原创的奇幻炼金设定，现实世界不存在悬浮宝石；真实彩虹来自太阳光在水滴中的折射与反射。'
    },
    {
      id: 'starlight-potion',
      pair: ['H2O', 'star-dust'],
      name: '星辉荧光魔药',
      icon: '🧪',
      isRealScience: false,
      categoryLabel: '魔法幻想设定',
      fact: '【幻想说明】奇幻故事里的发光魔药！现实生活中类似发光现象来自生物荧光（如萤火虫）或化学荧光棒。'
    },
    {
      id: 'aurora-prism',
      pair: ['star-dust', 'sun-crystal'],
      name: '极光水晶棱镜',
      icon: '🔮',
      isRealScience: false,
      categoryLabel: '魔法幻想设定',
      fact: '【幻想说明】炼金奇幻造物！而真实极光是太阳风带电粒子撞击地球高层大气气体发光产生的壮丽天文现象。'
    }
  ];

  const SAFE_EXPERIMENTS = [
    {
      id: 'exp-ph',
      name: '🟣 紫甘蓝酸碱指示剂实验',
      safety: '使用食用紫甘蓝汁、白醋与小苏打水，安全无毒，实验后洗手。',
      observation: '紫甘蓝汁遇白醋变粉红（酸性），遇小苏打水变蓝绿（碱性）！',
      quiz: { id: 'alc-q1', subject: 'science', tag: '酸碱指示', prompt: '紫甘蓝汁滴入白醋后会变成什么颜色？', options: ['粉红色（酸性特征）', '纯黑色', '完全消失', '变成铁块'], answer: 0, explain: '紫甘蓝富含花青素，遇酸性物质变红、遇碱性物质变蓝绿。' }
    },
    {
      id: 'exp-volcano',
      name: '🌋 安全小苏打火山实验',
      safety: '在托盘内操作防止泡沫溢出，切勿揉眼睛。',
      observation: '小苏打与白醋混合瞬间涌出大量二氧化碳绵密气泡！',
      quiz: { id: 'alc-q2', subject: 'science', tag: '化学反应', prompt: '小苏打与白醋混合冒泡释放的主要气体是什么？', options: ['二氧化碳 (CO₂)', '黄金气体', '液态石头', '臭氧'], answer: 0, explain: '碳酸氢钠与醋酸反应生成二氧化碳气体。' }
    },
    {
      id: 'exp-crystal',
      name: '💎 饱和食盐结晶观察',
      safety: '温水由家长协助准备，耐心静置观察晶体析出。',
      observation: '随着水分蒸发，杯底与棉线上慢慢长出规整的正方体食盐小晶体！',
      quiz: { id: 'alc-q3', subject: 'science', tag: '结晶现象', prompt: '食盐水自然蒸发后析出的食盐晶体通常呈什么规则几何形状？', options: ['正方体小方块', '圆形泡泡', '细长弹簧', '五角星'], answer: 0, explain: '氯化钠的离子晶格呈立方体结构。' }
    },
    {
      id: 'exp-density',
      name: '🌈 液体密度彩虹塔',
      safety: '使用蜂蜜、清水和食用油，沿着杯壁缓慢倒入。',
      observation: '密度大的蜂蜜沉在最底，水在中间，密度最小的食用油浮在最上层，互不相溶！',
      quiz: { id: 'alc-q4', subject: 'science', tag: '密度分层', prompt: '在蜂蜜、清水、食用油三种液体中，哪种密度最小会浮在最上层？', options: ['食用油', '蜂蜜', '清水', '一样重'], answer: 0, explain: '食用油密度约 0.9 g/cm³，小于水（1.0）和蜂蜜（约 1.4），所以浮在最上面。' }
    }
  ];

  function pairKey(a, b) {
    return [String(a), String(b)].sort().join('+');
  }

  class AlchemyLabEngine {
    constructor(storage) {
      this.storage = storage !== undefined ? storage : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.saveData = this.loadSave();
    }

    getSaveKey() {
      return Profile && typeof Profile.getScopedStorageKey === 'function'
        ? Profile.getScopedStorageKey(this.storage, SAVE_KEY)
        : SAVE_KEY;
    }

    loadSave() {
      const fallback = {
        discoveredElements: ELEMENTS.map(e => e.id),
        discoveredRecipes: [],
        experimentsCleared: []
      };
      if (!this.storage || typeof this.storage.getItem !== 'function') return fallback;
      try {
        const parsed = JSON.parse(this.storage.getItem(this.getSaveKey()));
        return parsed && typeof parsed === 'object' ? Object.assign(fallback, parsed) : fallback;
      } catch (_) {
        return fallback;
      }
    }

    persist() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return;
      try { this.storage.setItem(this.getSaveKey(), JSON.stringify(this.saveData)); } catch (_) {}
    }

    combine(elA, elB) {
      if (!elA || !elB) return { ok: false, error: '请先在两个槽位各放入 1 种元素' };
      const key = pairKey(elA, elB);
      const match = RECIPES.find(r => pairKey(r.pair[0], r.pair[1]) === key);
      if (!match) {
        return {
          ok: true,
          matched: false,
          message: '这两种物质在常温虚拟条件下没有发生明显新合成，换一组搭配试试吧！（提示：试试 H₂+O₂、白醋+小苏打、Na+Cl 或 日光晶+云絮露）'
        };
      }
      const isNew = !this.saveData.discoveredRecipes.includes(match.id);
      if (isNew) {
        this.saveData.discoveredRecipes.push(match.id);
        if (Profile && this.storage) {
          Profile.grantIslandCoins(this.storage, 15, `alchemy:recipe:${match.id}`);
        }
        this.persist();
      }
      return { ok: true, matched: true, isNew, recipe: match };
    }

    completeExperimentQuiz(expId, optIndex) {
      const exp = SAFE_EXPERIMENTS.find(e => e.id === expId);
      if (!exp) return { ok: false, error: '未知实验' };
      const isCorrect = Number(optIndex) === exp.quiz.answer;
      if (Profile && this.storage) {
        Profile.recordAnswer(this.storage, { question: exp.quiz, isCorrect, game: 'alchemy-lab' });
      }
      if (isCorrect && !this.saveData.experimentsCleared.includes(exp.id)) {
        this.saveData.experimentsCleared.push(exp.id);
        if (Profile && this.storage) {
          Profile.grantIslandCoins(this.storage, 20, `alchemy:exp:${exp.id}`);
        }
        this.persist();
      }
      return { ok: true, isCorrect, explain: exp.quiz.explain, observation: exp.observation };
    }
  }

  return { SAVE_KEY, ELEMENTS, RECIPES, SAFE_EXPERIMENTS, AlchemyLabEngine };
});
