/* PlayLearn V6.9 · 全站精品化共享运行时
 * - 存档校验与损坏自动恢复（SafeStorage Shadow Guard）
 * - 切后台自动暂停 RAF/循环 & 降冗余渲染（VisibilityGuard + SmartLoop）
 * - 触屏虚拟摇杆（多指 pointerId 隔离）& 拖拽手感（VirtualJoystick + bindPointerDrag）
 * - HiDPI 画布与光影粒子特效（setupHiDpiCanvas + CanvasFX，自动尊重减弱动画）
 * - 首次引导、分阶段解锁、动态难度提示与全站按需加载（GAME_GUIDES + loadScriptOnce）
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./profile.js'));
  } else {
    root.PlayLearnPolish = factory(root.PlayLearnProfile);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
  const SHADOW_PREFIX = 'playlearn-shadow::';
  const MAX_SHADOW_BYTES = 180000;
  const FORBIDDEN_SHADOW_FIELDS = new Set([
    'apiKey', 'apikey', 'api_key',
    'audioBlob', 'recording', 'recordings', 'voiceData', 'rawAudio',
    'petChatHistory', 'chatHistory', 'chatLogs', 'privateChat', 'privateMessages', 'voiceTranscripts'
  ]);
  const GUARDED_SAVE_BASE_KEYS = new Set(
    [
      'playlearn-profile-v1',
      'playlearn-profiles-meta-v1'
    ].concat(
      Profile && Array.isArray(Profile.GAME_SAVE_KEYS)
        ? Profile.GAME_SAVE_KEYS
        : [
            'playlearn-block-save-v1',
            'playlearn-island-save-v1',
            'playlearn-autochess-save-v1',
            'playlearn-meteor-save-v1',
            'playlearn-word-duel-v2-save'
          ]
    )
  );

  const metrics = {
    recoveries: [],
    shadowWrites: 0,
    shadowEvictions: 0,
    backgroundPauses: 0,
    pausedFrameSkips: 0,
    lazyScriptsLoaded: []
  };

  function isGuardedKey(key) {
    if (typeof key !== 'string' || !key || key.startsWith(SHADOW_PREFIX)) return false;
    const base = key.split('::')[0];
    return GUARDED_SAVE_BASE_KEYS.has(base);
  }

  function stripSensitiveForShadow(val) {
    if (val === null || typeof val !== 'object') return val;
    if (Array.isArray(val)) return val.map(stripSensitiveForShadow);
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (FORBIDDEN_SHADOW_FIELDS.has(k)) continue;
      if (typeof v === 'string' && /^data:audio\//i.test(v)) continue;
      out[k] = stripSensitiveForShadow(v);
    }
    return out;
  }

  function listStorageKeys(storage) {
    const keys = [];
    if (!storage) return keys;
    if (typeof storage.length === 'number' && typeof storage.key === 'function') {
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (k) keys.push(k);
      }
    } else if (typeof storage.keys === 'function') {
      for (const k of storage.keys()) keys.push(k);
    }
    return keys;
  }

  function evictShadowCopies(storage, rawRemoveItem) {
    const removeFn = rawRemoveItem ? k => rawRemoveItem.call(storage, k) : k => storage.removeItem(k);
    if (!storage || (typeof storage.removeItem !== 'function' && !rawRemoveItem)) return 0;
    let evicted = 0;
    for (const k of listStorageKeys(storage)) {
      if (k.startsWith(SHADOW_PREFIX)) {
        try {
          removeFn(k);
          evicted += 1;
        } catch (_) {}
      }
    }
    metrics.shadowEvictions += evicted;
    return evicted;
  }

  function writeShadowBackup(storage, key, rawValue, rawSetItem) {
    if (!storage || !isGuardedKey(key) || typeof rawValue !== 'string') return false;
    if (rawValue.length > MAX_SHADOW_BYTES) return false;
    let parsed;
    try {
      parsed = JSON.parse(rawValue);
    } catch (_) {
      return false;
    }
    const sanitized = JSON.stringify(stripSensitiveForShadow(parsed));
    if (sanitized.length > MAX_SHADOW_BYTES) return false;
    try {
      if (rawSetItem) rawSetItem.call(storage, SHADOW_PREFIX + key, sanitized);
      else storage.setItem(SHADOW_PREFIX + key, sanitized);
      metrics.shadowWrites += 1;
      return true;
    } catch (_) {
      // 配额紧张时静默放弃副本，绝不影响主存档写入
      return false;
    }
  }

  // 仅在主存档存在且 JSON 损坏时才从副本恢复；绝不复活已主动删除的键
  function recoverKeyFromShadow(storage, key, rawGetItem, rawSetItem) {
    if (!storage || !isGuardedKey(key)) return { recovered: false, value: null };
    const getFn = rawGetItem ? k => rawGetItem.call(storage, k) : k => storage.getItem(k);
    const setFn = rawSetItem ? (k, v) => rawSetItem.call(storage, k, v) : (k, v) => storage.setItem(k, v);
    const primary = getFn(key);
    if (primary === null || primary === undefined) {
      return { recovered: false, value: null };
    }
    try {
      JSON.parse(primary);
      return { recovered: false, value: primary };
    } catch (_) {
      // 主存档已存在但 JSON 损坏，尝试从副本恢复
    }
    const shadowRaw = getFn(SHADOW_PREFIX + key);
    if (!shadowRaw) return { recovered: false, value: primary };
    try {
      const parsed = JSON.parse(shadowRaw);
      const safeStr = JSON.stringify(stripSensitiveForShadow(parsed));
      setFn(key, safeStr);
      metrics.recoveries.push({ key, at: Date.now(), bytes: safeStr.length });
      return { recovered: true, value: safeStr };
    } catch (_) {
      return { recovered: false, value: primary };
    }
  }

  function verifyAndRecoverAll(storage, rawGetItem, rawSetItem, rawRemoveItem) {
    const recoveredKeys = [];
    if (!storage) return recoveredKeys;
    const getFn = rawGetItem ? k => rawGetItem.call(storage, k) : k => storage.getItem(k);
    const removeFn = rawRemoveItem
      ? k => rawRemoveItem.call(storage, k)
      : (typeof storage.removeItem === 'function' ? k => storage.removeItem(k) : null);

    const keys = listStorageKeys(storage);
    for (const k of keys) {
      if (isGuardedKey(k)) {
        const res = recoverKeyFromShadow(storage, k, rawGetItem, rawSetItem);
        if (res.recovered) recoveredKeys.push(k);
      } else if (k.startsWith(SHADOW_PREFIX) && removeFn) {
        const primaryKey = k.slice(SHADOW_PREFIX.length);
        // 清理失去主存档或不在保护白名单中的孤立副本，避免占位与复活已删数据
        if (!isGuardedKey(primaryKey) || getFn(primaryKey) === null) {
          try { removeFn(k); } catch (_) {}
        }
      }
    }
    return recoveredKeys;
  }

  const guardedStorages = new WeakSet();
  let guardDepth = 0;

  function installStorageGuard(storageObj) {
    const target = storageObj || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!target || guardedStorages.has(target)) return { installed: false, recovered: [] };
    const proto = typeof Storage !== 'undefined' && target instanceof Storage ? Storage.prototype : target;
    const origSet = proto.setItem;
    const origGet = proto.getItem;
    const origRemove = proto.removeItem;
    if (typeof origSet !== 'function' || typeof origGet !== 'function') {
      return { installed: false, recovered: [] };
    }

    guardedStorages.add(target);
    guardDepth += 1;
    let recovered = [];
    try {
      recovered = verifyAndRecoverAll(target, origGet, origSet, origRemove);
    } finally {
      guardDepth = Math.max(0, guardDepth - 1);
    }

    // 仅拦截写入与删除：不在全局每次 getItem 重复 JSON.parse；删除主存档时同步清理副本；配额不足先淘汰副本保障主存档写入
    const wrappedSet = function (k, v) {
      let res;
      try {
        res = origSet.call(this, k, v);
      } catch (err) {
        if (guardDepth === 0 && typeof origRemove === 'function') {
          guardDepth += 1;
          let freed = 0;
          try {
            freed = evictShadowCopies(this, origRemove);
          } finally {
            guardDepth = Math.max(0, guardDepth - 1);
          }
          if (freed > 0) {
            res = origSet.call(this, k, v);
          } else {
            throw err;
          }
        } else {
          throw err;
        }
      }
      if (guardDepth === 0 && isGuardedKey(k)) {
        guardDepth += 1;
        try {
          writeShadowBackup(this, k, String(v), origSet);
        } finally {
          guardDepth = Math.max(0, guardDepth - 1);
        }
      }
      return res;
    };

    const wrappedRemove = typeof origRemove === 'function'
      ? function (k) {
          const res = origRemove.call(this, k);
          if (guardDepth === 0 && isGuardedKey(k)) {
            guardDepth += 1;
            try {
              origRemove.call(this, SHADOW_PREFIX + k);
            } catch (_) {
            } finally {
              guardDepth = Math.max(0, guardDepth - 1);
            }
          }
          return res;
        }
      : null;

    try {
      proto.setItem = wrappedSet;
      if (wrappedRemove) proto.removeItem = wrappedRemove;
    } catch (_) {
      try {
        target.setItem = wrappedSet;
        if (wrappedRemove) target.removeItem = wrappedRemove;
      } catch (__) {}
    }

    return { installed: true, recovered };
  }

  // 全站 37 款玩法的首次引导手册（28 款存量 + 9 款 V6.1-V7.0 新玩法）
  const GAME_GUIDES = {
    'block-academy': { title: '方块学园', steps: ['白天探索采集木材与矿石，建造城墙与防御塔。', '夜晚守城与答对学科题目可释放强力技能与补给。', '支持双人协作或单人挑战，进度自动存档保护。'] },
    'island-adventure': { title: '精灵岛冒险', steps: ['掷骰子在精灵岛棋盘前进，触发问答、宝箱与精灵事件。', '答对语文/数学/英语/科学题收集徽章并进化伙伴。', '支持亲子协作与自定义题库，随时可保存继续。'] },
    'spirit-autochess': { title: '精灵自走棋', steps: ['购买并拖放精灵上阵，凑齐同属性羁绊与三合一升星。', '答题赢取金币刷新商店，观察天气与元素克制。', '点击开始战斗后自动对决，点击暂停可随时休息。'] },
    'meteor-quiz': { title: '知识流星雨', steps: ['流星坠落前快速选出正确答案即可击碎流星。', '连续答对积攒彩虹脉冲清屏，支持专项错题突击。', '答题速度与正确率会自动调节你的专属动态难度！'] },
    'word-duel': { title: '单词大战', steps: ['单人闯关或亲子同屏双人对决，看义选词或听音拼写。', '连对可升级武器火力，答错的单词自动加入错题复习。', '按 ESC 或暂停键随时休整，支持 3100+ 分级词汇。'] },
    'word-dictation': { title: '单词听写训练', steps: ['点击喇叭听取英文朗读，用键盘或屏幕字母独立拼写。', '答错后提供提示巩固，并按间隔复习规律安排重测。', '所有拼写进度按小玩家档案独立隔离保存。'] },
    'my-island': { title: '我的学习小岛', steps: ['全站答题赢得的学习金币可在这里建造小屋与景观。', '领养并喂养学习宠物，提升好感与小岛繁荣等级。', '你的精灵图鉴伙伴也会来到小岛陪伴你！'] },
    'tug-of-war': { title: '亲子知识拔河', steps: ['家长与孩子各自独立选择年级题库，公平同屏拔河。', '每方答对即可拉动绳索，互不干扰对方出题节奏。', '键盘与触屏均支持双人同时点击作答！'] },
    'adventure-world': { title: '学习冒险大世界', steps: ['在大世界地图选择关卡节点，出征对应的经典学科玩法。', '达成目标后通过顶部返回条回到地图领取星级与装备。', '支持更换英雄职业并装备解锁的徽章与道具。'] },
    'sprite-dex': { title: '精灵捕捉与进化', steps: ['探索 60 只原创四学科精灵，答题削弱并捕捉心仪伙伴。', '持续学习积累经验让精灵三阶进化并升级专属技能。', '设为跟随伙伴后，它将陪伴你闯荡 3D 地牢与开放世界！'] },
    'math-td': { title: '数学塔防', steps: ['自由在地图空位放置口算/应用/几何等数学防御塔。', '波次间隙或暂停答题获取金币，升级塔防迎战 Boss。', '涵盖 6 种数学专项模式，边玩塔防边练心算。'] },
    'poetry-jianghu': { title: '语文诗词江湖', steps: ['挑战飞花令、诗词接龙、成语闯关与名句补全四大模式。', '闯关得分自动同步档案，助你积累古诗文与成语底蕴。', '遇到生疏诗句可查看典故解析并加入复习。'] },
    'weekly-challenge': { title: '每周冒险挑战', steps: ['完成本周跨游戏学习任务领取限定装扮与金币。', '全家多小玩家共同贡献家庭目标进度，合力领大奖。', '所有奖励具备幂等防重复领取保护。'] },
    'speaking-adventure': { title: 'AI 英语口语冒险', steps: ['畅游 5 大国际旅行情景，听示范跟读或键盘表达练习。', '默认严格本机端侧识别，绝不上传录音或捏造发音分。', '联网语音识别需由家长单独勾选授权。'] },
    'ai-coach': { title: 'AI 私人学习教练', steps: ['基于你真实的错题与薄弱点自动生成今日学习计划。', '点击任意错题体验 4 步苏格拉底引导讲题，不直接泄答案。', '无模型配置也可 100% 离线使用本地教练引擎。'] },
    'science-lab': { title: '科学实验室', steps: ['亲手操作电路连接、光学折射、力学平衡与天文观测实验。', '完成科学挑战解锁实验徽章，并可保存你的原创电路图。', '作品会自动收录到首页「我的作品展馆」！'] },
    'family-online': { title: '家庭联机对战', steps: ['同一局域网扫码或输入房间码，与家人多设备联机抢答。', '支持抢答赛与亲子合力讨伐 Boss 两种联机玩法。', '离线时也可开启本地模拟体验。'] },
    'family-sync': { title: '多设备存档同步', steps: ['家长授权后连接自托管同步服务，手机/iPad/电脑进度互通。', '自动合并多端成长与游戏存档，绝不同步密钥、录音与私人聊天。', '断网后自动排队待同步，恢复联网自动补传。'] },
    'open-world': { title: '开放式学习世界', steps: ['用虚拟摇杆或方向键漫游奇幻地图，与 NPC 对话接任务。', '探索区域并进入跨学科副本，跟随精灵并肩前行。', '所有任务与发现均与档案深度联动。'] },
    'voxel-sandbox': { title: '立体方块沙盒', steps: ['拖动旋转 3D 视角，点击放置/拆除方块自由创作立体建筑。', '材料不足时答对数学题即可补给，还可挑战空间思维任务。', '保存的作品将展示在首页「我的作品展馆」！'] },
    'knowledge-racing': { title: '知识赛车', steps: ['支持单人 AI 与双人同屏分屏竞速，左右转向与漂移氮气加速。', '连对数学题冲刺提速，答错题修车恢复车况，解锁新赛道。', '触屏左右键与键盘方向键/WASD 均可流畅操控。'] },
    'coding-park': { title: '少儿编程乐园', steps: ['拖拽顺序、循环、条件与函数积木，指挥小智机器人闯 6 大关。', '内置死循环保护与实时步进回放，安全建立计算思维。', '每关三星通关奖励自动计入学习档案。'] },
    'china-geo': { title: '中国地理探险', steps: ['覆盖全国 34 个省级行政区，包含拼图、城市、山河与名胜 4 模式。', '附带教学示意图说明与地理知识卡片，边玩边记版图。', '探索成果自动驱动梦想城市与 3D 开放世界成长。'] },
    'mental-arena': { title: '口算竞技场', steps: ['覆盖 1-6 年级极速心算、竖式逐位批改、每日挑战与亲子 PK。', '极速心算与蓝队孩子作答会结合首次正确率与速度调节出题难度；竖式计算不计速度，专注准确率。', '每日挑战全站同题，记录你的个人最佳战绩。'] },
    'ai-storybook': { title: 'AI 绘本工坊', steps: ['输入主题离线生成原创中英双语插画绘本，支持朗读翻页。', '配置家长授权模型后还可定制更多故事篇章。', '保存的绘本自动收录至「我的作品展馆」！'] },
    'music-academy': { title: '音乐启蒙学院', steps: ['零依赖纯 Web Audio 钢琴音阶、节奏节拍器与听音辨高训练。', '自由创作并回放保存你的原创小乐曲，绝无强制背景噪音。', '作品可在首页作品展馆随时回顾。'] },
    'little-shop': { title: '小小经营家', steps: ['模拟批发进货、合理定价、精准找零与每日利润账本结算。', '在趣味收银中熟练掌握小数加减、预算与财商思维。', '每天营业收益同步成长徽章与梦想城市繁荣度。'] },
    'dream-city': { title: '我的梦想城市', steps: ['点击等距 3D 城区查看全站学习如何驱动 8 大地标拔节生长。', '花学习金币建造景观装饰并自定义城市名称。', '通过城区传送门前往任意玩法，返回即可验收成长！'] },
    'dungeon-3d': { title: '3D 地牢大冒险', steps: ['选择战士/法师/弓箭手，用左侧摇杆或 WASD 在 3D 地牢移动。', '靠近敌人自动攻击，点击数学答题强攻、英语答题回血与职业技能！', '搜寻宝箱与裂缝隐藏房，每 5 层迎战 Boss，携带精灵协同作战！'] },
    'space-explorer': { title: '太空探索计划', steps: ['自由拼接火箭舱段与引擎，实时观测推重比、燃料与 Δv 模拟发射。', '体验真实月球低重力减速着陆、火星基地能源管理与木星卫星探险。', '完成太阳系天文挑战，探索星际距离与光速时间比例！'] },
    'ai-pet': { title: 'AI 萌宠伙伴', steps: ['定制外观、性格与名字，或绑定你的精灵图鉴伙伴共同成长！', '离线即可文字/本地互动，萌宠会根据真实错题主动推荐最适合的玩法。', '外部 AI 对话与联网语音均需家长独立授权，私人聊天绝不同步。'] },
    'civilization-history': { title: '文明发展史', steps: ['从原始部落一路演进至科技城市，统筹粮食、建材、知识与能源。', '答题研发关键科技、建造历史奇观并收集文明文物图鉴。', '真实历史脉络清晰呈现每个时代的飞跃！'] },
    'alchemy-lab': { title: '魔法炼金实验室', steps: ['收集元素拖入炼金台合成配方，清晰标注「真实化学」与「魔法幻想」。', '亲手操作酸碱中和、结晶与密度塔等安全虚拟实验并阅读安全守则。', '边探索元素反应边掌握严谨的科学启蒙知识！'] },
    'sports-meet': { title: '亲子运动会', steps: ['足球射门、篮球投篮、乒乓球与知识接力 4 大项目任选。', '支持单人挑战 AI 或双人同屏（触屏分区 + 键盘 WASD / 方向键）。', '知识接力支持家长和孩子独立设置年级题库！'] },
    'ocean-world': { title: '海底大世界', steps: ['驾驶潜艇潜入阳光层至深渊海沟，声呐扫描发现 24 种海洋生物。', '布置并照料你的专属生态水族馆，维持含氧与水质平衡。', '参与海洋环保净滩与珊瑚修复任务，赢取生态守护徽章！'] },
    'ai-diagnosis': { title: 'AI 学习诊断中心', steps: ['一图看清四科与知识点掌握度，严格区分真实记录与模型推算。', '基于间隔复习预测遗忘曲线，一键智能组卷现场巩固薄弱点。', '结合提示与答题速度分析错因，生成下一周可执行学习计划。'] },
    'open-world-3d': { title: '3D 开放学习世界', steps: ['真实 3D 自由漫游！用摇杆或 WASD 移动、空格跳跃、拖动旋转视角。', '体验昼夜更替与晴/雨/雪/极光天气，与 NPC 接取跨游戏冒险任务。', '走进任意 3D 地标传送门游玩全站 37 款玩法，返回自动结算奖励！'] }
  };

  function detectGameIdFromLocation() {
    if (typeof window === 'undefined' || !window.location) return null;
    const m = window.location.pathname.match(/\/games\/([^/]+)\//);
    return m ? m[1] : null;
  }

  // 切后台自动暂停 RAF 控制层（零侵入保护所有 Canvas 动画游戏）
  let visibilityInstalled = false;
  let isBackgroundPaused = false;
  const deferredRafQueue = [];
  const pauseListeners = new Set();

  function onVisibilityPauseChange(fn) {
    if (typeof fn === 'function') pauseListeners.add(fn);
    return () => pauseListeners.delete(fn);
  }

  function installVisibilityPauseGuard() {
    if (visibilityInstalled || typeof window === 'undefined' || typeof document === 'undefined') {
      return false;
    }
    visibilityInstalled = true;
    const origRaf = window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : null;
    if (!origRaf) return false;

    const flushDeferred = () => {
      if (isBackgroundPaused || deferredRafQueue.length === 0) return;
      const items = deferredRafQueue.splice(0, deferredRafQueue.length);
      for (const item of items) {
        if (!item.cancelled) {
          origRaf(ts => {
            if (!item.cancelled) item.cb(ts);
          });
        }
      }
    };

    const updateHidden = () => {
      const hidden = Boolean(document.hidden);
      if (hidden === isBackgroundPaused) return;
      isBackgroundPaused = hidden;
      if (hidden) {
        metrics.backgroundPauses += 1;
      } else {
        flushDeferred();
      }
      for (const fn of pauseListeners) {
        try { fn(hidden); } catch (_) {}
      }
    };

    document.addEventListener('visibilitychange', updateHidden);
    window.addEventListener('pagehide', () => {
      if (!isBackgroundPaused) {
        isBackgroundPaused = true;
        metrics.backgroundPauses += 1;
      }
    });

    let fakeId = 900000;
    const pendingById = new Map();
    const origCancel = window.cancelAnimationFrame ? window.cancelAnimationFrame.bind(window) : () => {};

    window.requestAnimationFrame = function (cb) {
      if (isBackgroundPaused) {
        metrics.pausedFrameSkips += 1;
        const id = ++fakeId;
        const entry = { id, cb, cancelled: false };
        deferredRafQueue.push(entry);
        pendingById.set(id, entry);
        return id;
      }
      return origRaf(cb);
    };

    window.cancelAnimationFrame = function (id) {
      const entry = pendingById.get(id);
      if (entry) {
        entry.cancelled = true;
        pendingById.delete(id);
        return;
      }
      return origCancel(id);
    };

    return true;
  }

  /**
   * 节流与脏标记智能渲染循环（减少重复渲染、切后台自动停帧、dt 安全钳位）
   */
  function createSmartLoop({ onUpdate, onRender, maxFps = 60, dirtyOnly = false } = {}) {
    let running = false;
    let rafId = null;
    let lastTs = 0;
    let dirty = true;
    let framesRendered = 0;
    let framesSkipped = 0;
    const requestedFps = Math.max(10, Math.min(60, Number(maxFps) || 60));

    function computeEffectiveFps() {
      const perfCap = (typeof window !== 'undefined' && window.PlayLearnPerf && typeof window.PlayLearnPerf.getPerfProfile === 'function')
        ? window.PlayLearnPerf.getPerfProfile().maxFps
        : 60;
      return Math.max(10, Math.min(60, Math.min(requestedFps, perfCap || 60)));
    }

    let effectiveFps = computeEffectiveFps();
    let minInterval = 1000 / effectiveFps;

    function onPerfChange() {
      effectiveFps = computeEffectiveFps();
      minInterval = 1000 / effectiveFps;
      dirty = true;
    }

    function markDirty() {
      dirty = true;
    }

    function step(ts) {
      if (!running) return;
      if (typeof document !== 'undefined' && document.hidden) {
        framesSkipped += 1;
        rafId = requestAnimationFrame(step);
        return;
      }
      if (!lastTs) lastTs = ts;
      const elapsed = ts - lastTs;
      if (elapsed < minInterval - 1) {
        framesSkipped += 1;
        rafId = requestAnimationFrame(step);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, elapsed / 1000));
      lastTs = ts;
      let changed = true;
      if (typeof onUpdate === 'function') {
        const res = onUpdate(dt, ts);
        if (res === false) changed = false;
      }
      if (!dirtyOnly || dirty || changed) {
        if (typeof onRender === 'function') onRender(dt, ts);
        dirty = false;
        framesRendered += 1;
      } else {
        framesSkipped += 1;
      }
      rafId = requestAnimationFrame(step);
    }

    return {
      start() {
        if (running) return;
        running = true;
        lastTs = 0;
        dirty = true;
        onPerfChange();
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
          window.addEventListener('playlearn:perf-change', onPerfChange);
        }
        rafId = requestAnimationFrame(step);
      },
      stop() {
        running = false;
        if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
          window.removeEventListener('playlearn:perf-change', onPerfChange);
        }
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = null;
      },
      markDirty,
      getStats() {
        return { running, framesRendered, framesSkipped, effectiveFps, minInterval: Math.round(minInterval * 10) / 10 };
      }
    };
  }

  /**
   * 触屏虚拟摇杆（严格按 pointerId 隔离，支持左手摇杆 + 右手技能同时多指触控）
   */
  class VirtualJoystick {
    constructor(container, opts) {
      this.el = container;
      this.opts = Object.assign({ maxRadius: 38, deadzone: 0.12, onChange: null }, opts || {});
      this.dx = 0;
      this.dy = 0;
      this.mag = 0;
      this.angle = 0;
      this.active = false;
      this.pointerId = null;
      this.knob = null;

      if (this.el) {
        this.el.classList.add('pl-joystick');
        this.knob = this.el.querySelector('.pl-joystick-knob');
        if (!this.knob) {
          this.knob = document.createElement('div');
          this.knob.className = 'pl-joystick-knob';
          this.el.appendChild(this.knob);
        }
        this._bindEvents();
      }
    }

    _updateFromPoint(clientX, clientY) {
      if (!this.el) return;
      const rect = this.el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const rawX = clientX - cx;
      const rawY = clientY - cy;
      const dist = Math.hypot(rawX, rawY);
      const maxR = this.opts.maxRadius;
      const clamped = Math.min(maxR, dist);
      const ang = Math.atan2(rawY, rawX);
      const px = Math.cos(ang) * clamped;
      const py = Math.sin(ang) * clamped;
      const normMag = maxR > 0 ? clamped / maxR : 0;

      if (normMag < this.opts.deadzone) {
        this.dx = 0;
        this.dy = 0;
        this.mag = 0;
      } else {
        this.dx = px / maxR;
        this.dy = py / maxR;
        this.mag = normMag;
        this.angle = ang;
      }

      if (this.knob) {
        this.knob.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
      }
      if (typeof this.opts.onChange === 'function') {
        this.opts.onChange(this.getVector());
      }
    }

    _reset() {
      this.active = false;
      this.pointerId = null;
      this.dx = 0;
      this.dy = 0;
      this.mag = 0;
      if (this.el) this.el.classList.remove('is-active');
      if (this.knob) this.knob.style.transform = 'translate(0px, 0px)';
      if (typeof this.opts.onChange === 'function') {
        this.opts.onChange(this.getVector());
      }
    }

    _bindEvents() {
      this.el.addEventListener('pointerdown', e => {
        if (this.pointerId !== null) return;
        this.pointerId = e.pointerId;
        this.active = true;
        this.el.classList.add('is-active');
        try { this.el.setPointerCapture(e.pointerId); } catch (_) {}
        this._updateFromPoint(e.clientX, e.clientY);
      });
      this.el.addEventListener('pointermove', e => {
        if (e.pointerId !== this.pointerId) return;
        this._updateFromPoint(e.clientX, e.clientY);
      });
      const endFn = e => {
        if (e.pointerId !== this.pointerId) return;
        this._reset();
      };
      this.el.addEventListener('pointerup', endFn);
      this.el.addEventListener('pointercancel', endFn);
    }

    setSimulatedVector(dx, dy) {
      const m = Math.hypot(dx, dy);
      if (m > 1) {
        this.dx = dx / m;
        this.dy = dy / m;
        this.mag = 1;
      } else {
        this.dx = dx;
        this.dy = dy;
        this.mag = m;
      }
      this.active = this.mag > 0;
      this.angle = Math.atan2(this.dy, this.dx);
      if (typeof this.opts.onChange === 'function') this.opts.onChange(this.getVector());
    }

    getVector() {
      return { dx: this.dx, dy: this.dy, mag: this.mag, angle: this.angle, active: this.active };
    }
  }

  /**
   * 多指友好拖拽手感助手（支持 pointer capture 与防滚动冲突）
   */
  function bindPointerDrag(el, { onStart, onMove, onEnd } = {}) {
    if (!el) return () => {};
    el.style.touchAction = 'none';
    let activeId = null;
    let lastX = 0;
    let lastY = 0;

    const down = e => {
      if (activeId !== null) return;
      activeId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      if (onStart) onStart({ x: e.clientX, y: e.clientY, pointerId: e.pointerId, event: e });
    };
    const move = e => {
      if (e.pointerId !== activeId) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      if (onMove) onMove({ x: e.clientX, y: e.clientY, dx, dy, pointerId: e.pointerId, event: e });
    };
    const up = e => {
      if (e.pointerId !== activeId) return;
      activeId = null;
      if (onEnd) onEnd({ x: e.clientX, y: e.clientY, pointerId: e.pointerId, event: e });
    };

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }

  /**
   * HiDPI 清晰画布适配（兼容 iPad Retina 与低功耗上限 dpr <= 2）
   */
  const activeHiDpiCanvases = new Set();
  let hiDpiPerfBound = false;

  function applyHiDpiToCanvas(entry) {
    const { canvas, logicalW, logicalH } = entry;
    const perfCap = (typeof window !== 'undefined' && window.PlayLearnPerf && typeof window.PlayLearnPerf.getPerfProfile === 'function')
      ? window.PlayLearnPerf.getPerfProfile().dprCap
      : 2;
    const dpr = Math.min(perfCap || 2, Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1));
    const w = Number(logicalW) || canvas.width || 640;
    const h = Number(logicalH) || canvas.height || 400;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (ctx && typeof ctx.setTransform === 'function') {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return { ctx, dpr, width: w, height: h };
  }

  function setupHiDpiCanvas(canvas, logicalW, logicalH) {
    if (!canvas) return { ctx: null, dpr: 1, width: logicalW, height: logicalH };
    const entry = { canvas, logicalW, logicalH };
    for (const old of activeHiDpiCanvases) {
      if (old.canvas === canvas) activeHiDpiCanvases.delete(old);
    }
    activeHiDpiCanvases.add(entry);
    if (!hiDpiPerfBound && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      hiDpiPerfBound = true;
      window.addEventListener('playlearn:perf-change', () => {
        for (const item of activeHiDpiCanvases) {
          if (item.canvas && item.canvas.isConnected === false) {
            activeHiDpiCanvases.delete(item);
            continue;
          }
          try { applyHiDpiToCanvas(item); } catch (_) {}
        }
      });
    }
    return applyHiDpiToCanvas(entry);
  }

  /**
   * 轻量光影粒子与漂浮数字系统（自动遵守减弱动画设置）
   */
  class CanvasFX {
    constructor() {
      this.particles = [];
      this.floatTexts = [];
    }

    isReduced() {
      return typeof window !== 'undefined' && window.PlayLearnUI && window.PlayLearnUI.isReducedMotion();
    }

    burst(x, y, color = '#ffce53', count = 14, speed = 130) {
      if (this.isReduced()) return;
      const scale = (typeof window !== 'undefined' && window.PlayLearnPerf && typeof window.PlayLearnPerf.getPerfProfile === 'function')
        ? window.PlayLearnPerf.getPerfProfile().particleScale
        : 1;
      if (scale <= 0) return;
      const n = Math.min(24, Math.max(3, Math.round(count * scale)));
      for (let i = 0; i < n; i++) {
        const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.4;
        const spd = speed * (0.45 + Math.random() * 0.75);
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          r: 2.5 + Math.random() * 3,
          color
        });
      }
      if (this.particles.length > 160) this.particles.splice(0, this.particles.length - 160);
    }

    floatText(x, y, text, color = '#ffffff') {
      this.floatTexts.push({
        x, y,
        text: String(text),
        color,
        life: 0.9,
        maxLife: 0.9
      });
      if (this.floatTexts.length > 24) this.floatTexts.shift();
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 180 * dt;
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const f = this.floatTexts[i];
        f.life -= dt;
        if (f.life <= 0) {
          this.floatTexts.splice(i, 1);
          continue;
        }
        f.y -= 36 * dt;
      }
    }

    draw(ctx) {
      if (!ctx) return;
      ctx.save();
      for (const p of this.particles) {
        const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.5 + alpha * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.font = '900 14px "PingFang SC", system-ui, sans-serif';
      ctx.textAlign = 'center';
      for (const f of this.floatTexts) {
        const alpha = Math.max(0, Math.min(1, f.life / f.maxLife));
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = 'rgba(20,27,50,0.85)';
        ctx.lineWidth = 3;
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.restore();
    }
  }

  // 按需懒加载脚本（防重复请求）
  const loadedScriptPromises = new Map();
  function loadScriptOnce(src) {
    if (typeof document === 'undefined' || !src) return Promise.resolve(false);
    if (loadedScriptPromises.has(src)) return loadedScriptPromises.get(src);
    const p = new Promise(resolve => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => {
        metrics.lazyScriptsLoaded.push(src);
        resolve(true);
      };
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
    loadedScriptPromises.set(src, p);
    return p;
  }

  function showOnboardingModal(gameId, storage) {
    if (typeof document === 'undefined') return;
    const guide = GAME_GUIDES[gameId];
    if (!guide) return;
    const existing = document.getElementById('pl-guide-backdrop');
    if (existing) existing.remove();

    const st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    const stageInfo = Profile && typeof Profile.getProgressiveStageInfo === 'function'
      ? Profile.getProgressiveStageInfo(st)
      : { stage: 1, label: '启蒙启航', nextHint: '' };
    const diffAll = Profile && typeof Profile.getAdaptiveDifficulty === 'function'
      ? Profile.getAdaptiveDifficulty(st)
      : null;
    const mathDiff = diffAll && diffAll.math ? diffAll.math.label : '常规';

    const backdrop = document.createElement('div');
    backdrop.id = 'pl-guide-backdrop';
    backdrop.className = 'pl-guide-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', `${guide.title} 玩法引导`);

    const stepsHtml = guide.steps.map((txt, idx) => `
      <div class="pl-guide-step">
        <span class="pl-guide-step-num">${idx + 1}</span>
        <span>${txt}</span>
      </div>
    `).join('');

    backdrop.innerHTML = `
      <div class="pl-guide-modal">
        <div class="pl-guide-head">
          <h2 class="pl-guide-title">✨ ${guide.title} · 玩法引导</h2>
          <button type="button" class="pl-polish-btn" id="pl-guide-close" aria-label="关闭引导">✕</button>
        </div>
        <div class="pl-guide-meta">
          <span class="pl-polish-badge">🎯 阶段：${stageInfo.label} (Lv.${stageInfo.stage})</span>
          <span class="pl-polish-badge">📈 动态难度：${mathDiff}</span>
          <span class="pl-polish-badge is-safe">🛡️ 存档保护已开启</span>
        </div>
        <div class="pl-guide-steps">${stepsHtml}</div>
        ${stageInfo.nextHint ? `<p style="margin:0 0 12px;font-size:12px;color:#51607a;font-weight:700">💡 ${stageInfo.nextHint}</p>` : ''}
        <div class="pl-guide-actions">
          <button type="button" class="pl-polish-btn" id="pl-guide-ok" style="background:#ffce53;padding:8px 16px;font-size:13px">我知道了，开始探索！</button>
        </div>
      </div>
    `;

    const close = () => {
      if (Profile && typeof Profile.markOnboardingDone === 'function' && st) {
        Profile.markOnboardingDone(st, gameId);
      }
      const btn = document.getElementById('pl-polish-guide-btn');
      if (btn) btn.classList.remove('is-pulse');
      backdrop.remove();
    };

    backdrop.addEventListener('click', e => {
      if (e.target === backdrop) close();
    });
    document.body.appendChild(backdrop);
    backdrop.querySelector('#pl-guide-close').addEventListener('click', close);
    backdrop.querySelector('#pl-guide-ok').addEventListener('click', close);
  }

  function mountPolishDock(gameId, storage) {
    if (typeof document === 'undefined' || !gameId || !GAME_GUIDES[gameId]) return;
    if (document.getElementById('pl-polish-dock')) return;

    const st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    const done = Profile && typeof Profile.isOnboardingDone === 'function' ? Profile.isOnboardingDone(st, gameId) : true;
    const SUBJECT_BY_GAME = {
      'word-duel': 'english',
      'word-dictation': 'english',
      'speaking-adventure': 'english',
      'poetry-jianghu': 'chinese',
      'science-lab': 'science',
      'space-explorer': 'science',
      'alchemy-lab': 'science',
      'ocean-world': 'science'
    };
    const badgeSubject = SUBJECT_BY_GAME[gameId] || 'math';
    const diff = Profile && typeof Profile.getAdaptiveDifficulty === 'function' ? Profile.getAdaptiveDifficulty(st, badgeSubject) : null;
    const diffLabel = diff ? diff.label : '常规';

    const dock = document.createElement('div');
    dock.id = 'pl-polish-dock';
    dock.className = 'pl-polish-dock';
    dock.setAttribute('aria-label', '精品化辅助栏');

    const guideBtn = document.createElement('button');
    guideBtn.type = 'button';
    guideBtn.id = 'pl-polish-guide-btn';
    guideBtn.className = 'pl-polish-btn' + (done ? '' : ' is-pulse');
    guideBtn.textContent = done ? '❓ 引导' : '✨ 新手引导';
    guideBtn.title = '查看本玩法操作指南与进阶提示';
    guideBtn.addEventListener('click', () => {
      if (typeof window !== 'undefined' && window.PlayLearnAudio) window.PlayLearnAudio.play('click');
      showOnboardingModal(gameId, st);
    });
    dock.appendChild(guideBtn);

    const diffBadge = document.createElement('span');
    diffBadge.className = 'pl-polish-badge is-hide-sm';
    diffBadge.id = 'pl-polish-diff';
    diffBadge.textContent = `⚡ 难度:${diffLabel}`;
    diffBadge.title = '快答/竞速玩法结合正确率与首次作答速度调节难度；慢思考与探索玩法仅按正确率调节';
    dock.appendChild(diffBadge);

    if (Profile && typeof Profile.recordAnswer === 'function' && typeof Profile.getAdaptiveDifficulty === 'function') {
      const prevRec = Profile.recordAnswer;
      Profile.recordAnswer = function () {
        const out = prevRec.apply(this, arguments);
        try {
          const subjArg = arguments[1] && arguments[1].question && arguments[1].question.subject;
          const next = Profile.getAdaptiveDifficulty(st, subjArg || badgeSubject);
          if (next && diffBadge) diffBadge.textContent = `⚡ 难度:${next.label}`;
        } catch (_) {}
        return out;
      };
    }

    const safeBadge = document.createElement('span');
    safeBadge.className = 'pl-polish-badge is-safe is-hide-sm';
    safeBadge.textContent = '🛡️ 存档保护';
    safeBadge.title = '主存档损坏时自动从本机副本恢复（删除同步清理，不占用关键配额，不含敏感字段）';
    dock.appendChild(safeBadge);

    // 若该页面尚未内置减弱动画开关，自动补充便捷开关
    if (!document.getElementById('btn-motion') && typeof window !== 'undefined' && window.PlayLearnUI) {
      const mBtn = document.createElement('button');
      mBtn.type = 'button';
      mBtn.className = 'pl-polish-btn';
      window.PlayLearnUI.bindMotionButton(mBtn, st);
      dock.appendChild(mBtn);
    }

    document.body.appendChild(dock);
  }

  function autoBootstrapBrowser() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const st = typeof localStorage !== 'undefined' ? localStorage : null;
    const guardRes = installStorageGuard(st);
    installVisibilityPauseGuard();

    if (guardRes.recovered && guardRes.recovered.length > 0 && window.PlayLearnUI) {
      window.PlayLearnUI.showToast(`🛡️ 已自动恢复 ${guardRes.recovered.length} 项损坏的本地存档`, { type: 'reward', icon: '🛡️' });
    }

    const gameId = detectGameIdFromLocation();
    if (gameId && GAME_GUIDES[gameId]) {
      const onReady = () => {
        if (window.PlayLearnUI && typeof window.PlayLearnUI.trackCurrentGame === 'function') {
          window.PlayLearnUI.trackCurrentGame(gameId, GAME_GUIDES[gameId].title, `games/${gameId}/`);
        }
        mountPolishDock(gameId, st);
      };
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', onReady);
      } else {
        onReady();
      }
    }
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    autoBootstrapBrowser();
  }

  return {
    SHADOW_PREFIX,
    GUARDED_SAVE_BASE_KEYS,
    GAME_GUIDES,
    metrics,
    isGuardedKey,
    evictShadowCopies,
    writeShadowBackup,
    recoverKeyFromShadow,
    verifyAndRecoverAll,
    installStorageGuard,
    installVisibilityPauseGuard,
    onVisibilityPauseChange,
    createSmartLoop,
    VirtualJoystick,
    bindPointerDrag,
    setupHiDpiCanvas,
    CanvasFX,
    loadScriptOnce,
    showOnboardingModal,
    mountPolishDock
  };
});
