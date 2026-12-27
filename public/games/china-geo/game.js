/* PlayLearn V5.4 · 中国地理探险引擎（34 省级行政区拼图 / 城市定位 / 山川河流 / 历史名胜 / 公开科普资料来源与教学示意图说明） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Profile);
  } else {
    const api = factory(root.PlayLearnProfile);
    root.ChinaGeoEngine = api.ChinaGeoEngine;
    root.ChinaGeoData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
  const SAVE_KEY = 'playlearn-china-geo-v1';

  const DATA_SOURCES = [
    '中华人民共和国行政区划公开信息（34 个省级行政区：23 省、5 自治区、4 直辖市、2 特别行政区）',
    '教育部《义务教育地理课程标准（2022 年版）》公开科普要点',
    '自然资源部公开科普数据（含 2020 年公布珠穆朗玛峰雪面高程 8848.86 米、长江约 6300 余千米、黄河约 5464 千米）',
    'UNESCO 世界遗产名录公开信息（长城、故宫、兵马俑、莫高窟、西湖、都江堰、布达拉宫、苏州古典园林等）'
  ];

  const SCHEMATIC_NOTICE = '教学示意图说明：本页棋盘式方位图仅为帮助小学生记忆地理相对位置与知识的「趣味教学示意图」，非国家测绘标准地图。';

  // 全部 34 个省级行政区（按真实地理相对方位排布在 11x9 教学示意网格上）
  const PROVINCES = [
    { id: 'hlj', name: '黑龙江省', abbr: '黑', capital: '哈尔滨', region: '东北', gx: 9, gy: 0, color: '#a5d8ff', fact: '中国最北端和最东端所在省份，冬季冰雪文化闻名。' },
    { id: 'jl', name: '吉林省', abbr: '吉', capital: '长春', region: '东北', gx: 9, gy: 1, color: '#99d1ff', fact: '长白山天池位于吉林东南部，是中国重要汽车与粮食基地。' },
    { id: 'ln', name: '辽宁省', abbr: '辽', capital: '沈阳', region: '东北', gx: 8, gy: 2, color: '#8ac7ff', fact: '东北地区唯一既沿海又沿边的省份，沈阳故宫闻名中外。' },
    { id: 'nm', name: '内蒙古自治区', abbr: '内蒙古', capital: '呼和浩特', region: '华北', gx: 6, gy: 1, color: '#c5f0b8', fact: '东西跨度极大，拥有呼伦贝尔大草原与阴山山脉。' },
    { id: 'xj', name: '新疆维吾尔自治区', abbr: '新', capital: '乌鲁木齐', region: '西北', gx: 1, gy: 1, color: '#ffe0a3', fact: '中国陆地面积最大的省级行政区，呈现「三山夹两盆」地形。' },
    { id: 'gs', name: '甘肃省', abbr: '甘/陇', capital: '兰州', region: '西北', gx: 3, gy: 2, color: '#ffd48a', fact: '古丝绸之路河西走廊所在，敦煌莫高窟享誉世界。' },
    { id: 'nx', name: '宁夏回族自治区', abbr: '宁', capital: '银川', region: '西北', gx: 5, gy: 2, color: '#ffca75', fact: '黄河穿境而过，素有「塞上江南」之美称。' },
    { id: 'bj', name: '北京市', abbr: '京', capital: '北京', region: '华北', gx: 7, gy: 2, color: '#ff9aa2', fact: '中华人民共和国首都，拥有故宫、天坛、八达岭长城等世界遗产。' },
    { id: 'tj', name: '天津市', abbr: '津', capital: '天津', region: '华北', gx: 8, gy: 3, color: '#ffb3ba', fact: '北方重要直辖市与海河入海口港口城市。' },
    { id: 'he', name: '河北省', abbr: '冀', capital: '石家庄', region: '华北', gx: 7, gy: 3, color: '#d8f3c6', fact: '环绕京津，拥有承德避暑山庄与山海关。' },
    { id: 'sx', name: '山西省', abbr: '晋', capital: '太原', region: '华北', gx: 6, gy: 3, color: '#cbe8b8', fact: '地处太行山以西，拥有平遥古城与云冈石窟。' },
    { id: 'sn', name: '陕西省', abbr: '陕/秦', capital: '西安', region: '西北', gx: 5, gy: 3, color: '#ffd99c', fact: '西安是十三朝古都，秦始皇陵兵马俑被誉为世界第八大奇迹。' },
    { id: 'qh', name: '青海省', abbr: '青', capital: '西宁', region: '西北', gx: 3, gy: 3, color: '#ffe5b5', fact: '长江、黄河、澜沧江发源地「三江源」和青海湖所在地。' },
    { id: 'xz', name: '西藏自治区', abbr: '藏', capital: '拉萨', region: '西南', gx: 1, gy: 4, color: '#e3d4ff', fact: '地处青藏高原主体，拉萨布达拉宫与珠穆朗玛峰闻名世界。' },
    { id: 'sd', name: '山东省', abbr: '鲁', capital: '济南', region: '华东', gx: 8, gy: 4, color: '#b8f2e6', fact: '五岳之首泰山与孔子故里曲阜所在，黄河在此入渤海。' },
    { id: 'ha', name: '河南省', abbr: '豫', capital: '郑州', region: '华中', gx: 6, gy: 4, color: '#ffe8a3', fact: '地处中原腹地，拥有洛阳龙门石窟与安阳殷墟。' },
    { id: 'sc', name: '四川省', abbr: '川/蜀', capital: '成都', region: '西南', gx: 4, gy: 4, color: '#d9c6ff', fact: '素有「天府之国」之称，是大熊猫故乡与都江堰所在地。' },
    { id: 'cq', name: '重庆市', abbr: '渝', capital: '重庆', region: '西南', gx: 5, gy: 5, color: '#cbb4ff', fact: '长江与嘉陵江交汇的直辖市，被称为立体「山城」。' },
    { id: 'hb', name: '湖北省', abbr: '鄂', capital: '武汉', region: '华中', gx: 6, gy: 5, color: '#ffdf85', fact: '素称「千湖之省」，武汉黄鹤楼矗立长江之畔。' },
    { id: 'ah', name: '安徽省', abbr: '皖', capital: '合肥', region: '华东', gx: 7, gy: 5, color: '#9ee8d6', fact: '奇松怪石云海著称的黄山与徽派建筑发源地。' },
    { id: 'js', name: '江苏省', abbr: '苏', capital: '南京', region: '华东', gx: 8, gy: 5, color: '#8ee3d0', fact: '江南水乡，拥有苏州古典园林与六朝古都南京。' },
    { id: 'sh', name: '上海市', abbr: '沪', capital: '上海', region: '华东', gx: 9, gy: 5, color: '#ff9f80', fact: '长江入海口的国际化直辖市与经济金融中心。' },
    { id: 'zj', name: '浙江省', abbr: '浙', capital: '杭州', region: '华东', gx: 8, gy: 6, color: '#7fe4cd', fact: '杭州西湖风景名胜区与良渚古城遗址享誉世界。' },
    { id: 'jx', name: '江西省', abbr: '赣', capital: '南昌', region: '华东', gx: 7, gy: 6, color: '#a8efe0', fact: '中国最大淡水湖鄱阳湖、庐山与瓷都景德镇所在地。' },
    { id: 'hn', name: '湖南省', abbr: '湘', capital: '长沙', region: '华中', gx: 6, gy: 6, color: '#ffd466', fact: '洞庭湖以南，拥有岳阳楼与张家界武陵源奇峰。' },
    { id: 'gz', name: '贵州省', abbr: '贵/黔', capital: '贵阳', region: '西南', gx: 5, gy: 6, color: '#ceb8ff', fact: '喀斯特地貌典型省份，黄果树瀑布与中国天眼 FAST 位于此。' },
    { id: 'yn', name: '云南省', abbr: '云/滇', capital: '昆明', region: '西南', gx: 3, gy: 6, color: '#c0a6ff', fact: '动植物王国，昆明四季如春，丽江古城闻名中外。' },
    { id: 'fj', name: '福建省', abbr: '闽', capital: '福州', region: '华东', gx: 8, gy: 7, color: '#70d9c2', fact: '武夷山与福建土楼被列入世界遗产，隔台湾海峡与台湾相望。' },
    { id: 'tw', name: '台湾省', abbr: '台', capital: '台北', region: '华东', gx: 9, gy: 7, color: '#a5e8da', fact: '中国第一大岛，日月潭与阿里山风光秀丽，是中国神圣领土不可分割的一部分。' },
    { id: 'gd', name: '广东省', abbr: '粤', capital: '广州', region: '华南', gx: 7, gy: 7, color: '#ffc2d1', fact: '珠江三角洲核心，岭南文化与海上丝绸之路重要起点。' },
    { id: 'gx', name: '广西壮族自治区', abbr: '桂', capital: '南宁', region: '华南', gx: 5, gy: 7, color: '#ffb3c6', fact: '「桂林山水甲天下」，喀斯特峰林与漓江风光如画。' },
    { id: 'hk', name: '香港特别行政区', abbr: '港', capital: '香港', region: '华南', gx: 8, gy: 8, color: '#ffa3b8', fact: '珠江口东侧的国际金融与航运中心，维多利亚港闻名世界。' },
    { id: 'mo', name: '澳门特别行政区', abbr: '澳', capital: '澳门', region: '华南', gx: 7, gy: 8, color: '#ff94ad', fact: '珠江口西侧，澳门历史城区融合中西建筑文化。' },
    { id: 'hi', name: '海南省', abbr: '琼', capital: '海口', region: '华南', gx: 6, gy: 8, color: '#ff85a2', fact: '中国最南端的热带海岛省份，拥有三亚海湾与热带雨林。' }
  ];

  const PROVINCE_MAP = Object.fromEntries(PROVINCES.map(p => [p.id, p]));

  const CITY_CHALLENGES = [
    { id: 'city-bj', city: '北京', provinceId: 'bj', clue: '中华人民共和国首都，故宫与天安门广场所在地。' },
    { id: 'city-sh', city: '上海', provinceId: 'sh', clue: '位于长江入海口，外滩与东方明珠塔闻名世界。' },
    { id: 'city-cd', city: '成都', provinceId: 'sc', clue: '「天府之国」省会，大熊猫繁育研究基地在此。' },
    { id: 'city-xa', city: '西安', provinceId: 'sn', clue: '古称长安，古丝绸之路起点，兵马俑所在地。' },
    { id: 'city-ls', city: '拉萨', provinceId: 'xz', clue: '素有「日光城」之称，宏伟的布达拉宫矗立于此。' },
    { id: 'city-hrb', city: '哈尔滨', provinceId: 'hlj', clue: '东北「冰城」，松花江畔的冰雪大世界享誉全国。' },
    { id: 'city-hz', city: '杭州', provinceId: 'zj', clue: '「上有天堂，下有苏杭」，西湖十景诗画流传千年。' },
    { id: 'city-wh', city: '武汉', provinceId: 'hb', clue: '「九省通衢」，长江与汉江交汇，黄鹤楼在此。' },
    { id: 'city-gz', city: '广州', provinceId: 'gd', clue: '珠江畔的「花城」与千年商都，广府文化发源地。' },
    { id: 'city-tb', city: '台北', provinceId: 'tw', clue: '中国第一大岛台湾的中心城市。' }
  ];

  const NATURE_FEATURES = [
    {
      id: 'nat-changjiang',
      name: '长江',
      type: '河流',
      icon: '🌊',
      regionIds: ['qh', 'sc', 'cq', 'hb', 'jx', 'ah', 'js', 'sh'],
      summary: '中国第一长河、世界第三长河，发源于青藏高原唐古拉山脉，全长 6300 余千米，自西向东注入东海。',
      quiz: {
        prompt: '中国第一长河「长江」发源于青藏高原，最终注入哪个海？',
        options: ['东海', '渤海', '黄海', '南海'],
        answer: 0,
        explain: '长江在上海附近注入东海。'
      }
    },
    {
      id: 'nat-huanghe',
      name: '黄河',
      type: '河流',
      icon: '💛',
      regionIds: ['qh', 'gs', 'nx', 'nm', 'sn', 'sx', 'ha', 'sd'],
      summary: '中华民族母亲河，全长约 5464 千米，呈巨大「几」字形，流经黄土高原，在山东省注入渤海。',
      quiz: {
        prompt: '被称为中华民族「母亲河」的黄河，干流形状像哪个汉字？',
        options: ['「几」字形', '「十」字形', '「口」字形', '「人」字形'],
        answer: 0,
        explain: '黄河在河套地区北上再折向南流，整体呈巨大的「几」字形。'
      }
    },
    {
      id: 'nat-qomolangma',
      name: '珠穆朗玛峰（喜马拉雅山脉）',
      type: '山脉',
      icon: '🏔️',
      regionIds: ['xz'],
      summary: '世界海拔最高峰，位于中国西藏与尼泊尔边境的喜马拉雅山脉，2020 年中尼联合公布最新雪面高程为 8848.86 米。',
      quiz: {
        prompt: '2020 年中尼联合公布的世界最高峰珠穆朗玛峰最新雪面高程是多少？',
        options: ['8848.86 米', '6300 米', '5464 米', '9999 米'],
        answer: 0,
        explain: '2020 年 12 月公布珠穆朗玛峰最新高程为 8848.86 米。'
      }
    },
    {
      id: 'nat-qinling',
      name: '秦岭—淮河一线',
      type: '地理分界',
      icon: '⛰️',
      regionIds: ['sn', 'ha', 'ah', 'js'],
      summary: '中国重要的南北地理分界线，也是 1 月 0℃ 等温线和 800 毫米年等降水量线大致经过的地带。',
      quiz: {
        prompt: '划分中国南方地区与北方地区最重要的自然地理分界线是？',
        options: ['秦岭—淮河一线', '大兴安岭—阴山', '昆仑山—天山', '武夷山—南岭'],
        answer: 0,
        explain: '秦岭—淮河一线是中国南北方气候与耕作制度的重要分界线。'
      }
    },
    {
      id: 'nat-taishan',
      name: '泰山与黄山',
      type: '名山',
      icon: '🌲',
      regionIds: ['sd', 'ah'],
      summary: '山东泰山位列「五岳之首」；安徽黄山以奇松、怪石、云海、温泉「四绝」闻名天下。',
      quiz: {
        prompt: '被誉为「五岳之首」、杜甫曾写下「会当凌绝顶，一览众山小」的名山位于哪个省？',
        options: ['山东省', '安徽省', '四川省', '湖南省'],
        answer: 0,
        explain: '泰山位于山东省中部泰安市。'
      }
    },
    {
      id: 'nat-qingzang',
      name: '青藏高原',
      type: '高原',
      icon: '☁️',
      regionIds: ['xz', 'qh'],
      summary: '世界海拔最高的大高原，平均海拔 4000 米以上，被称为「世界屋脊」，孕育了长江、黄河、澜沧江等大河。',
      quiz: {
        prompt: '被称为「世界屋脊」、平均海拔在 4000 米以上的大高原是？',
        options: ['青藏高原', '内蒙古高原', '黄土高原', '云贵高原'],
        answer: 0,
        explain: '青藏高原位于中国地势第一级阶梯，被称为「世界屋脊」。'
      }
    }
  ];

  const LANDMARKS = [
    {
      id: 'lm-greatwall', name: '万里长城', provinceId: 'bj', era: '春秋战国至明代', icon: '🏯',
      desc: '中国古代宏伟的军事防御工程，绵延起伏于北方崇山峻岭之间，1987 年列入世界文化遗产。',
      quiz: { prompt: '「不到长城非好汉」中的八达岭长城位于哪个城市？', options: ['北京', '西安', '成都', '杭州'], answer: 0, explain: '八达岭长城位于北京市延庆区。' }
    },
    {
      id: 'lm-terracotta', name: '秦始皇陵兵马俑', provinceId: 'sn', era: '秦代', icon: '🗿',
      desc: '位于陕西西安临潼，数千尊神态各异的陶俑组成地下军阵，展现秦代高超雕塑工艺。',
      quiz: { prompt: '闻名世界的秦始皇陵兵马俑位于哪个省份？', options: ['陕西省', '山西省', '河南省', '甘肃省'], answer: 0, explain: '兵马俑位于陕西省西安市。' }
    },
    {
      id: 'lm-mogao', name: '敦煌莫高窟', provinceId: 'gs', era: '十六国至元代', icon: '🎨',
      desc: '位于甘肃敦煌河西走廊西端，以精美彩塑与飞天壁画著称，是丝绸之路文化交融的瑰宝。',
      quiz: { prompt: '以精美「飞天」壁画著称的莫高窟位于哪个省份？', options: ['甘肃省', '青海省', '浙江省', '福建省'], answer: 0, explain: '莫高窟坐落于甘肃省敦煌市。' }
    },
    {
      id: 'lm-dujiangyan', name: '都江堰水利工程', provinceId: 'sc', era: '战国秦昭王时期', icon: '💧',
      desc: '由李冰父子主持修建的无坝引水工程，两千多年来持续灌溉成都平原，成就「天府之国」。',
      quiz: { prompt: '战国时期李冰父子主持修建、至今仍在发挥作用的水利工程是？', options: ['都江堰', '大运河', '坎儿井', '灵渠'], answer: 0, explain: '都江堰位于四川成都平原西北岷江出山口处。' }
    },
    {
      id: 'lm-westlake', name: '杭州西湖', provinceId: 'zj', era: '历代人文胜景', icon: '🪷',
      desc: '苏轼赞叹「欲把西湖比西子，淡妆浓抹总相宜」，断桥残雪、三潭印月闻名海内外。',
      quiz: { prompt: '「欲把西湖比西子，淡妆浓抹总相宜」赞美的是哪座城市的名胜？', options: ['杭州', '苏州', '桂林', '昆明'], answer: 0, explain: '西湖位于浙江省杭州市。' }
    },
    {
      id: 'lm-potala', name: '布达拉宫', provinceId: 'xz', era: '吐蕃至清代', icon: '🏛️',
      desc: '矗立于西藏拉萨红山之巅，依山垒砌、红白宫相映，是藏式宫堡建筑的杰出代表。',
      quiz: { prompt: '坐落于拉萨红山之巅、代表藏族建筑艺术高峰的世界遗产是？', options: ['布达拉宫', '黄鹤楼', '岳阳楼', '滕王阁'], answer: 0, explain: '布达拉宫位于西藏自治区拉萨市。' }
    }
  ];

  function createEmptySave() {
    return {
      version: 1,
      masteredProvinces: [],
      masteredCities: [],
      masteredNature: [],
      masteredLandmarks: [],
      badges: []
    };
  }

  class ChinaGeoEngine {
    constructor(storage) {
      this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      this.saveData = this.load();
    }

    getScopedKey() {
      return Profile.getScopedStorageKey(this.storage, SAVE_KEY);
    }

    load() {
      if (!this.storage || typeof this.storage.getItem !== 'function') return createEmptySave();
      try {
        const raw = JSON.parse(this.storage.getItem(this.getScopedKey()) || 'null');
        if (!raw || typeof raw !== 'object') return createEmptySave();
        return {
          version: 1,
          masteredProvinces: Array.isArray(raw.masteredProvinces) ? Array.from(new Set(raw.masteredProvinces)) : [],
          masteredCities: Array.isArray(raw.masteredCities) ? Array.from(new Set(raw.masteredCities)) : [],
          masteredNature: Array.isArray(raw.masteredNature) ? Array.from(new Set(raw.masteredNature)) : [],
          masteredLandmarks: Array.isArray(raw.masteredLandmarks) ? Array.from(new Set(raw.masteredLandmarks)) : [],
          badges: Array.isArray(raw.badges) ? Array.from(new Set(raw.badges)) : []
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

    placeProvincePuzzle(provinceId, targetSlotId) {
      const prov = PROVINCE_MAP[provinceId];
      if (!prov) return { ok: false, error: '未知省份' };
      const correct = provinceId === targetSlotId;
      Profile.recordAnswer(this.storage, {
        game: 'china-geo',
        question: {
          id: `geo-prov-${prov.id}`,
          subject: 'science',
          tag: `中国地理·${prov.region}`,
          prompt: `请在示意图中找出「${prov.name}」（简称：${prov.abbr}，省会：${prov.capital}）`,
          options: [prov.name, (PROVINCE_MAP[targetSlotId] && PROVINCE_MAP[targetSlotId].name) || '其他省份'],
          answer: 0
        },
        isCorrect: correct,
        isFirstAttempt: true
      });

      let reward = null;
      if (correct) {
        if (!this.saveData.masteredProvinces.includes(prov.id)) {
          this.saveData.masteredProvinces.push(prov.id);
        }
        reward = Profile.grantRewardOnce(this.storage, `geo-prov:${prov.id}`, { coins: 6, xp: 10 });
        if (this.saveData.masteredProvinces.length >= 6 && !this.saveData.badges.includes('puzzle-scout')) {
          this.saveData.badges.push('puzzle-scout');
          Profile.grantRewardOnce(this.storage, 'geo-badge:puzzle-scout', { coins: 25, xp: 35, stars: 1 });
        }
        this.save();
      }
      return { ok: true, correct, province: prov, reward };
    }

    locateCity(cityId, clickedProvinceId) {
      const target = CITY_CHALLENGES.find(c => c.id === cityId);
      if (!target) return { ok: false, error: '未知城市' };
      const correct = target.provinceId === clickedProvinceId;
      const prov = PROVINCE_MAP[target.provinceId];
      Profile.recordAnswer(this.storage, {
        game: 'china-geo',
        question: {
          id: `geo-${target.id}`,
          subject: 'science',
          tag: '中国城市定位',
          prompt: `城市「${target.city}」位于哪个省级行政区？`,
          options: [prov.name, (PROVINCE_MAP[clickedProvinceId] && PROVINCE_MAP[clickedProvinceId].name) || '其他'],
          answer: 0
        },
        isCorrect: correct,
        isFirstAttempt: true
      });

      let reward = null;
      if (correct) {
        if (!this.saveData.masteredCities.includes(target.id)) {
          this.saveData.masteredCities.push(target.id);
        }
        reward = Profile.grantRewardOnce(this.storage, `geo-city:${target.id}`, { coins: 10, xp: 15 });
        this.save();
      }
      return { ok: true, correct, city: target, province: prov, reward };
    }

    answerNatureQuiz(featureId, choiceIdx) {
      const feat = NATURE_FEATURES.find(f => f.id === featureId);
      if (!feat) return { ok: false, error: '未知山川河流' };
      const correct = Number(choiceIdx) === feat.quiz.answer;
      Profile.recordAnswer(this.storage, {
        game: 'china-geo',
        question: Object.assign({ id: `geo-${feat.id}`, subject: 'science', tag: '山川河流' }, feat.quiz),
        isCorrect: correct,
        isFirstAttempt: true
      });

      let reward = null;
      if (correct) {
        if (!this.saveData.masteredNature.includes(feat.id)) {
          this.saveData.masteredNature.push(feat.id);
        }
        reward = Profile.grantRewardOnce(this.storage, `geo-nat:${feat.id}`, { coins: 12, xp: 18 });
        this.save();
      }
      return { ok: true, correct, feature: feat, explain: feat.quiz.explain, reward };
    }

    answerLandmarkQuiz(landmarkId, choiceIdx) {
      const lm = LANDMARKS.find(l => l.id === landmarkId);
      if (!lm) return { ok: false, error: '未知历史名胜' };
      const correct = Number(choiceIdx) === lm.quiz.answer;
      Profile.recordAnswer(this.storage, {
        game: 'china-geo',
        question: Object.assign({ id: `geo-${lm.id}`, subject: 'chinese', tag: '历史名胜' }, lm.quiz),
        isCorrect: correct,
        isFirstAttempt: true
      });

      let reward = null;
      if (correct) {
        if (!this.saveData.masteredLandmarks.includes(lm.id)) {
          this.saveData.masteredLandmarks.push(lm.id);
        }
        reward = Profile.grantRewardOnce(this.storage, `geo-lm:${lm.id}`, { coins: 12, xp: 18 });
        this.save();
      }
      return { ok: true, correct, landmark: lm, explain: lm.quiz.explain, reward };
    }

    getProgressSummary() {
      return {
        provincesCount: this.saveData.masteredProvinces.length,
        provincesTotal: PROVINCES.length,
        citiesCount: this.saveData.masteredCities.length,
        citiesTotal: CITY_CHALLENGES.length,
        natureCount: this.saveData.masteredNature.length,
        natureTotal: NATURE_FEATURES.length,
        landmarksCount: this.saveData.masteredLandmarks.length,
        landmarksTotal: LANDMARKS.length
      };
    }
  }

  return {
    SAVE_KEY,
    DATA_SOURCES,
    SCHEMATIC_NOTICE,
    PROVINCES,
    CITY_CHALLENGES,
    NATURE_FEATURES,
    LANDMARKS,
    ChinaGeoEngine
  };
});
