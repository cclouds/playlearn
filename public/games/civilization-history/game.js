/* PlayLearn V6.4 · 文明发展史引擎（原始部落 → 科技城市 / 6大历史时代 / 资源建设 / 科技树问答 / 奇观文物） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Profile);
  } else {
    const api = factory(root.PlayLearnProfile);
    root.CivHistoryEngine = api.CivHistoryEngine;
    root.CivHistoryData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
  const SAVE_KEY = 'playlearn-civilization-history-v1';

  const ERAS = [
    { id: 'tribe', name: '原始部落', icon: '🔥', year: '约公元前 10000 年', sky: '#fde68a', ground: '#86efac', wonder: { id: 'stone-circle', name: '巨石观星阵', costMat: 25, desc: '先民观测四季与日月升落的巨石遗址' } },
    { id: 'agri', name: '农耕河谷', icon: '🌾', year: '约公元前 4000 年', sky: '#bae6fd', ground: '#4ade80', wonder: { id: 'canal', name: '大河水利渠', costMat: 40, desc: '引河水灌溉良田，孕育早期城邦' } },
    { id: 'bronze', name: '青铜古典', icon: '🏛️', year: '约公元前 1500 年', sky: '#93c5fd', ground: '#a3e635', wonder: { id: 'great-wall', name: '万里关城', costMat: 60, desc: '青铜与夯土建筑奇迹，守护丝绸之路' } },
    { id: 'maritime', name: '活字航海', icon: '⛵', year: '约公元 1100 年', sky: '#7dd3fc', ground: '#34d399', wonder: { id: 'print-house', name: '活字藏书阁', costMat: 80, desc: '活字印刷与指南针让知识跨越五大洲' } },
    { id: 'industrial', name: '工业蒸汽', icon: '🚂', year: '约公元 1780 年', sky: '#cbd5e1', ground: '#6ee7b7', wonder: { id: 'rail-bridge', name: '钢铁跨海大桥', costMat: 105, desc: '蒸汽机车与精密机械开启现代工业' } },
    { id: 'techcity', name: '信息科技城', icon: '🌆', year: '21 世纪未来', sky: '#6366f1', ground: '#2dd4bf', wonder: { id: 'star-tower', name: '星辰绿能智算塔', costMat: 130, desc: '清洁光伏、人工智能与航天探索和谐共生' } }
  ];

  const BUILDINGS = [
    { id: 'farm', name: '🌾 粮食基地', minEra: 0, costMat: 12, produces: { food: 10 }, desc: '每纪元产出 +10 粮食，支撑人口成长' },
    { id: 'quarry', name: '🪨 采集工坊', minEra: 0, costMat: 10, produces: { materials: 12 }, desc: '每纪元产出 +12 建材，用于扩建与奇观' },
    { id: 'academy', name: '📜 智慧书院', minEra: 1, costMat: 18, produces: { knowledge: 10 }, desc: '每纪元产出 +10 知识，推动科技突破' },
    { id: 'power', name: '⚡ 清洁能源站', minEra: 4, costMat: 26, produces: { energy: 14, materials: 6 }, desc: '每纪元产出 +14 能源与 +6 建材' }
  ];

  const TECHS = [
    {
      id: 'fire-tools', era: 0, name: '钻木取火与磨制石器', costKnow: 10, artifact: '打制燧石斧',
      quiz: { id: 'civ-q0', subject: 'science', tag: '人类起源', prompt: '学会使用火对原始人类最关键的作用是什么？', options: ['熟食取暖并驱赶野兽', '直接造出电脑', '发射太空火箭', '制造塑料袋'], answer: 0, explain: '熟食让人类更易吸收营养，火光也提供了照明与安全。' }
    },
    {
      id: 'agriculture', era: 1, name: '水稻粟作与陶器', costKnow: 16, artifact: '河姆渡彩陶盆',
      quiz: { id: 'civ-q1', subject: 'chinese', tag: '中华农耕', prompt: '中国长江流域距今约 7000 年的河姆渡先民主要种植哪种农作物？', options: ['水稻', '土豆', '玉米', '咖啡'], answer: 0, explain: '河姆渡遗址出土了大量人工栽培稻谷遗存。' }
    },
    {
      id: 'bronze-writing', era: 2, name: '青铜铸造与甲骨文', costKnow: 24, artifact: '司母戊青铜鼎',
      quiz: { id: 'civ-q2', subject: 'chinese', tag: '古代文字', prompt: '我国目前发现最早的成熟汉字，刻在龟甲和兽骨上，称为什么？', options: ['甲骨文', '印刷体', '摩斯码', '拉丁文'], answer: 0, explain: '商代甲骨文已经具备象形、指事、会意等造字方法。' }
    },
    {
      id: 'four-inventions', era: 3, name: '活字印刷与指南针', costKnow: 34, artifact: '毕昇泥活字印板',
      quiz: { id: 'civ-q3', subject: 'science', tag: '四大发明', prompt: '北宋时期发明泥活字印刷术的工匠是谁？', options: ['毕昇', '牛顿', '爱迪生', '伽利略'], answer: 0, explain: '毕昇发明的活字印刷极大加快了书籍传播速度。' }
    },
    {
      id: 'steam-electric', era: 4, name: '蒸汽机与电力革命', costKnow: 46, artifact: '瓦特改进蒸汽机模型',
      quiz: { id: 'civ-q4', subject: 'science', tag: '工业革命', prompt: '工业革命中，蒸汽机将煤炭燃烧产生的热能转化为了什么能量？', options: ['机械能（推动车轮与织机）', '核能', '重力势能', '声能'], answer: 0, explain: '蒸汽机通过水蒸气膨胀做功，将热能转化为机械能。' }
    },
    {
      id: 'internet-green', era: 5, name: '互联网与清洁能源', costKnow: 60, artifact: '光伏芯片卫星模型',
      quiz: { id: 'civ-q5', subject: 'science', tag: '现代科技', prompt: '下列哪一种属于可再生清洁能源？', options: ['太阳能与风能', '煤炭', '石油', '天然气'], answer: 0, explain: '太阳能与风能可持续补充且发电过程几乎无碳排放。' }
    }
  ];

  class CivHistoryEngine {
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
        civName: '星火中华文明',
        eraIndex: 0,
        turn: 1,
        population: 30,
        resources: { food: 35, materials: 35, knowledge: 20, energy: 10 },
        buildings: { farm: 1, quarry: 1, academy: 0, power: 0 },
        unlockedTechs: [],
        builtWonders: [],
        artifacts: []
      };
      if (!this.storage || typeof this.storage.getItem !== 'function') return fallback;
      try {
        const parsed = JSON.parse(this.storage.getItem(this.getSaveKey()));
        if (!parsed || typeof parsed !== 'object') return fallback;
        return Object.assign(fallback, parsed, {
          resources: Object.assign({}, fallback.resources, parsed.resources || {}),
          buildings: Object.assign({}, fallback.buildings, parsed.buildings || {})
        });
      } catch (_) {
        return fallback;
      }
    }

    persist() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return;
      try { this.storage.setItem(this.getSaveKey(), JSON.stringify(this.saveData)); } catch (_) {}
    }

    advanceTurn() {
      const s = this.saveData;
      s.turn += 1;
      for (const b of BUILDINGS) {
        const lvl = s.buildings[b.id] || 0;
        if (lvl <= 0) continue;
        for (const [k, v] of Object.entries(b.produces)) {
          s.resources[k] = (s.resources[k] || 0) + v * lvl;
        }
      }
      // 基础文明自然积累
      s.resources.knowledge += 6 + s.eraIndex * 3;
      if (s.resources.food >= 20) {
        s.population += 10 + s.eraIndex * 15;
      }
      this.persist();
      return { ok: true, turn: s.turn, resources: s.resources, population: s.population };
    }

    buildFacility(buildingId) {
      const b = BUILDINGS.find(x => x.id === buildingId);
      const s = this.saveData;
      if (!b) return { ok: false, error: '未知建筑' };
      if (s.eraIndex < b.minEra) return { ok: false, error: `需进入「${ERAS[b.minEra].name}」后解锁` };
      const lvl = s.buildings[b.id] || 0;
      const cost = Math.round(b.costMat * (1 + lvl * 0.45));
      if (s.resources.materials < cost) return { ok: false, error: `建材不足（需 ${cost}）` };
      s.resources.materials -= cost;
      s.buildings[b.id] = lvl + 1;
      this.persist();
      return { ok: true, level: s.buildings[b.id], cost };
    }

    answerTechQuiz(techId, optIndex) {
      const tech = TECHS.find(t => t.id === techId);
      const s = this.saveData;
      if (!tech) return { ok: false, error: '未知科技' };
      if (s.unlockedTechs.includes(tech.id)) return { ok: true, already: true };
      if (s.resources.knowledge < tech.costKnow) return { ok: false, error: `知识点数不足（需 ${tech.costKnow}）` };

      const isCorrect = Number(optIndex) === tech.quiz.answer;
      if (Profile && this.storage) {
        Profile.recordAnswer(this.storage, { question: tech.quiz, isCorrect, game: 'civilization-history' });
      }
      if (!isCorrect) {
        return { ok: true, isCorrect: false, explain: tech.quiz.explain };
      }

      s.resources.knowledge -= tech.costKnow;
      s.unlockedTechs.push(tech.id);
      if (!s.artifacts.includes(tech.artifact)) s.artifacts.push(tech.artifact);
      if (Profile && this.storage) {
        Profile.grantIslandCoins(this.storage, 20, `civ:tech:${tech.id}`);
      }
      this.persist();
      return { ok: true, isCorrect: true, artifact: tech.artifact, explain: tech.quiz.explain };
    }

    buildEraWonder(eraIdxOverride) {
      const idx = eraIdxOverride !== undefined ? eraIdxOverride : this.saveData.eraIndex;
      const era = ERAS[idx];
      if (!era) return { ok: false, error: '未知时代' };
      const w = era.wonder;
      if (this.saveData.builtWonders.includes(w.id)) return { ok: true, already: true };
      if (this.saveData.resources.materials < w.costMat) return { ok: false, error: `建材不足（需 ${w.costMat}）` };
      this.saveData.resources.materials -= w.costMat;
      this.saveData.builtWonders.push(w.id);
      this.saveData.population += 40;
      if (Profile && this.storage) {
        Profile.grantIslandCoins(this.storage, 25, `civ:wonder:${w.id}`);
      }
      this.persist();
      return { ok: true, wonder: w };
    }

    canAdvanceEra() {
      const idx = this.saveData.eraIndex;
      if (idx >= ERAS.length - 1) return false;
      const requiredTech = TECHS.find(t => t.era === idx);
      return !requiredTech || this.saveData.unlockedTechs.includes(requiredTech.id);
    }

    advanceEra() {
      if (!this.canAdvanceEra()) {
        const req = TECHS.find(t => t.era === this.saveData.eraIndex);
        return { ok: false, error: req ? `请先研发本时代关键科技「${req.name}」` : '已抵达最新科技城市时代！' };
      }
      this.saveData.eraIndex += 1;
      this.saveData.population += 80;
      this.saveData.resources.materials += 25;
      if (Profile && this.storage) {
        Profile.grantIslandCoins(this.storage, 30, `civ:era:${this.saveData.eraIndex}`);
      }
      this.persist();
      return { ok: true, era: ERAS[this.saveData.eraIndex] };
    }

    getState() {
      return {
        saveData: this.saveData,
        currentEra: ERAS[this.saveData.eraIndex],
        canAdvanceEra: this.canAdvanceEra()
      };
    }
  }

  return { SAVE_KEY, ERAS, BUILDINGS, TECHS, CivHistoryEngine };
});
