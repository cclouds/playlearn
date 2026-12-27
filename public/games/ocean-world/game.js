/* PlayLearn V6.7 · 海底大世界引擎（深海潜艇分层探险 / 16种海洋生物图鉴 / 生态水族馆经营 / 海洋环保行动） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Profile);
  } else {
    const api = factory(root.PlayLearnProfile);
    root.OceanWorldEngine = api.OceanWorldEngine;
    root.OceanWorldData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
  const SAVE_KEY = 'playlearn-ocean-world-v1';

  const DEPTH_ZONES = [
    { id: 'sunlight', name: '☀️ 阳光珊瑚层', minM: 0, maxM: 200, colorTop: '#38bdf8', colorBot: '#0284c7', desc: '阳光充足，珊瑚礁与热带鱼类繁盛，全球海洋 90% 的已知生物栖息于此。' },
    { id: 'twilight', name: '🌆 暮光中层带', minM: 200, maxM: 1000, colorTop: '#0369a1', colorBot: '#1e3a8a', desc: '光线微弱，许多海洋生物演化出生物发光器官与超大眼睛。' },
    { id: 'midnight', name: '🌑 午夜深海带', minM: 1000, maxM: 4000, colorTop: '#1e3a8a', colorBot: '#0f172a', desc: '终年漆黑寒冷、水压高达数百倍大气压，热液喷口孕育奇特生命。' },
    { id: 'abyss', name: '🌌 深渊海沟带', minM: 4000, maxM: 6500, colorTop: '#0f172a', colorBot: '#020617', desc: '极高压深海海沟，只有耐压奇异生物在此安家。' }
  ];

  const CREATURES = [
    { id: 'clownfish', name: '小丑鱼', icon: '🐠', zone: 'sunlight', fact: '与海葵互利共生，体表黏液能保护它不被海葵刺细胞蛰伤。' },
    { id: 'sea-turtle', name: '绿海龟', icon: '🐢', zone: 'sunlight', fact: '肺呼吸的海洋爬行动物，能借助地球磁场跨越上千公里回到出生地产卵。' },
    { id: 'coral-polyp', name: '造礁珊瑚', icon: '🪸', zone: 'sunlight', fact: '看似植物实为微小刺胞动物群体，与虫黄藻共生形成海洋热带雨林。' },
    { id: 'dolphin', name: '宽吻海豚', icon: '🐬', zone: 'sunlight', fact: '利用回声定位声呐在海中探测猎物，是聪明的海洋哺乳动物。' },
    { id: 'manta', name: '魔鬼鱼（蝠鲼）', icon: '🐟', zone: 'twilight', fact: '双翼展可达数米，张开大口温和滤食海洋浮游生物。' },
    { id: 'lanternfish', name: '灯笼鱼', icon: '✨', zone: 'twilight', fact: '腹部排列着发光器，既能寻找同伴也能伪装成上方海面的微光。' },
    { id: 'octopus', name: '玻璃章鱼', icon: '🐙', zone: 'twilight', fact: '身体近乎完全透明，只隐约可见视神经与消化道，是极佳的深海隐身术。' },
    { id: 'nautilus', name: '鹦鹉螺', icon: '🐚', zone: 'twilight', fact: '地球存活超 4 亿年的活化石，通过调节壳内气体升降浮沉。' },
    { id: 'anglerfish', name: '深海鮟鱇鱼', icon: '🐡', zone: 'midnight', fact: '头顶自带由发光细菌照亮的“小钓竿”，在漆黑深海吸引猎物。' },
    { id: 'giant-squid', name: '大王乌贼', icon: '🦑', zone: 'midnight', fact: '拥有足球大小的巨大眼睛，可在微弱生物光下察觉抹香鲸靠近。' },
    { id: 'vampire-squid', name: '幽灵蛸', icon: '🪼', zone: 'midnight', fact: '温和的深海食腐生物，遇到危险会喷射发光黏液云迷惑天敌。' },
    { id: 'tube-worm', name: '热液管虫', icon: '🪱', zone: 'midnight', fact: '不靠阳光，依靠体内化能合成细菌把深海热液硫化物转化为养分。' },
    { id: 'dumbo-octopus', name: '小飞象章鱼', icon: '🐙', zone: 'abyss', fact: '因头顶一对像小象耳朵的鳍而得名，优雅滑翔在 4000 米以下深渊。' },
    { id: 'snailfish', name: '深渊狮子鱼', icon: '🐟', zone: 'abyss', fact: '凝胶状身体与柔韧骨骼使其能承受超过 600 倍大气压的深海压力。' },
    { id: 'sea-pig', name: '深海海猪', icon: '🐷', zone: 'abyss', fact: '其实是一种深海海参，成群在海底泥沙上清扫沉降的有机碎屑。' },
    { id: 'biolum-jelly', name: '深渊星光水母', icon: '🪼', zone: 'abyss', fact: '触手闪烁蓝绿色冷光，在极端深海几乎不消耗热量即可发光。' }
  ];

  const CONSERVATION_MISSIONS = [
    {
      id: 'eco-plastic',
      name: '♻️ 海洋塑料清理行动',
      desc: '减少一次性塑料垃圾流入大海，防止海龟与海鸟误食塑料袋。',
      quiz: { id: 'oc-eco1', subject: 'science', tag: '海洋保护', prompt: '漂浮在海里的透明塑料袋最容易被海龟误当成什么食物？', options: ['水母', '海藻礁石', '铁锚', '沙粒'], answer: 0, explain: '塑料袋在水中漂浮形态极像水母，因此减少塑料污染对保护海龟至关重要。' }
    },
    {
      id: 'eco-coral',
      name: '🪸 珊瑚礁降温修复计划',
      desc: '节能减碳缓解海水变暖，保护珊瑚虫与共生藻类的绚丽家园。',
      quiz: { id: 'oc-eco2', subject: 'science', tag: '珊瑚生态', prompt: '当海水温度持续过高导致珊瑚失去共生虫黄藻时，会出现什么现象？', options: ['珊瑚白化', '珊瑚变成冰块', '珊瑚飞上天空', '珊瑚变成金属'], answer: 0, explain: '海水变暖会迫使珊瑚排出共生藻，出现白化危机。' }
    },
    {
      id: 'eco-net',
      name: '🐢 解救幽灵渔网行动',
      desc: '回收废弃渔网，防止海洋哺乳动物与海龟被缠绕无法浮出水面换气。',
      quiz: { id: 'oc-eco3', subject: 'science', tag: '海洋哺乳动物', prompt: '海豚和鲸鱼虽然生活在海里，但它们需要定期浮出水面做什么？', options: ['用肺呼吸空气', '晒干翅膀', '喝淡水果汁', '给电池充电'], answer: 0, explain: '海豚和鲸鱼是哺乳动物，必须浮出水面用肺呼吸。' }
    },
    {
      id: 'eco-pressure',
      name: '🔬 深海水压科普守护',
      desc: '理解海洋每下潜 10 米大约增加 1 个大气压的科学规律，科学探索深海。',
      quiz: { id: 'oc-eco4', subject: 'science', tag: '深海物理', prompt: '在海水中大约每下潜多少米，水压就会增加约 1 个标准大气压？', options: ['约 10 米', '约 1000 米', '约 1 厘米', '水压不会随深度变化'], answer: 0, explain: '海水密度约 1025 kg/m³，每下潜约 10 米压强增加约 1 atm。' }
    }
  ];

  function getZoneForDepth(depthM) {
    for (const z of DEPTH_ZONES) {
      if (depthM >= z.minM && depthM <= z.maxM) return z;
    }
    return DEPTH_ZONES[DEPTH_ZONES.length - 1];
  }

  class OceanWorldEngine {
    constructor(storage, opts) {
      this.storage = storage !== undefined ? storage : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.rng = (opts && opts.rng) || Math.random;
      this.saveData = this.loadSave();
      this.depthM = 60;
      this.subX = 380;
      this.logs = ['潜艇就绪！调整下潜深度并使用「声呐扫描」探索四大海洋深度带。'];
    }

    getSaveKey() {
      return Profile && typeof Profile.getScopedStorageKey === 'function'
        ? Profile.getScopedStorageKey(this.storage, SAVE_KEY)
        : SAVE_KEY;
    }

    loadSave() {
      const fallback = {
        maxDepthM: 60,
        discovered: [],
        aquarium: [],
        waterQuality: 85,
        oxygen: 85,
        happiness: 80,
        conservationCleared: []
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

    changeDepth(deltaM) {
      this.depthM = Math.max(10, Math.min(6200, Math.round(this.depthM + deltaM)));
      if (this.depthM > this.saveData.maxDepthM) {
        this.saveData.maxDepthM = this.depthM;
        this.persist();
      }
      return { depthM: this.depthM, pressureAtm: Number((1 + this.depthM / 10).toFixed(1)), zone: getZoneForDepth(this.depthM) };
    }

    sonarScan() {
      const zone = getZoneForDepth(this.depthM);
      const pool = CREATURES.filter(c => c.zone === zone.id);
      const undiscovered = pool.filter(c => !this.saveData.discovered.includes(c.id));
      const pickList = undiscovered.length > 0 ? undiscovered : pool;
      const found = pickList[Math.floor(this.rng() * pickList.length)];
      const isNew = !this.saveData.discovered.includes(found.id);
      if (isNew) {
        this.saveData.discovered.push(found.id);
        if (this.saveData.aquarium.length < 6 && !this.saveData.aquarium.includes(found.id)) {
          this.saveData.aquarium.push(found.id);
        }
        if (Profile && this.storage) {
          Profile.grantIslandCoins(this.storage, 12, `ocean:find:${found.id}`);
        }
        this.persist();
      }
      this.logs.unshift(`📡 [${this.depthM}m ${zone.name}] 扫描发现 ${found.icon} ${found.name}${isNew ? '（新图鉴！）' : ''}：${found.fact}`);
      this.logs = this.logs.slice(0, 12);
      return { ok: true, creature: found, isNew, zone };
    }

    toggleAquariumCreature(creatureId) {
      if (!this.saveData.discovered.includes(creatureId)) return { ok: false, error: '需先在深海探险中发现该生物' };
      const idx = this.saveData.aquarium.indexOf(creatureId);
      if (idx >= 0) {
        this.saveData.aquarium.splice(idx, 1);
      } else {
        if (this.saveData.aquarium.length >= 8) return { ok: false, error: '水族馆生态容量上限为 8 种，保持宽敞更健康！' };
        this.saveData.aquarium.push(creatureId);
      }
      this.persist();
      return { ok: true, aquarium: this.saveData.aquarium };
    }

    careAquarium(action) {
      if (action === 'feed') {
        this.saveData.happiness = Math.min(100, (this.saveData.happiness || 70) + 15);
        this.saveData.waterQuality = Math.max(40, (this.saveData.waterQuality || 80) - 5);
      } else if (action === 'clean') {
        this.saveData.waterQuality = Math.min(100, (this.saveData.waterQuality || 70) + 20);
        this.saveData.oxygen = Math.min(100, (this.saveData.oxygen || 75) + 18);
      }
      this.persist();
      return {
        ok: true,
        waterQuality: this.saveData.waterQuality,
        oxygen: this.saveData.oxygen,
        happiness: this.saveData.happiness
      };
    }

    completeConservation(missionId, optIndex) {
      const m = CONSERVATION_MISSIONS.find(x => x.id === missionId);
      if (!m) return { ok: false, error: '未知环保任务' };
      const isCorrect = Number(optIndex) === m.quiz.answer;
      if (Profile && this.storage) {
        Profile.recordAnswer(this.storage, { question: m.quiz, isCorrect, game: 'ocean-world' });
      }
      if (isCorrect && !this.saveData.conservationCleared.includes(m.id)) {
        this.saveData.conservationCleared.push(m.id);
        if (Profile && this.storage) {
          Profile.grantIslandCoins(this.storage, 20, `ocean:eco:${m.id}`);
        }
        this.persist();
      }
      return { ok: true, isCorrect, explain: m.quiz.explain };
    }
  }

  return { SAVE_KEY, DEPTH_ZONES, CREATURES, CONSERVATION_MISSIONS, getZoneForDepth, OceanWorldEngine };
});
