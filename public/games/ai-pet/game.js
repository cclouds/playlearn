/* PlayLearn V6.3 · AI 萌宠伙伴引擎
 * - 贯通已有精灵图鉴（spriteCodex）与学习小岛宠物（islandHome.pets）
 * - 外观/名字/性格定制 + 四阶成长形态与技能
 * - 基于真实学习进度与错题主动推荐玩法
 * - 100% 离线本地互动 + 家长分别独立授权外部 AI 对话与联网语音识别
 * - 私人互动记录仅本机隔离存储（绝不随多设备同步/备份泄露），支持一键清除
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const AIEngine = require('../../shared/ai-engine.js');
    const Sprites = require('../../shared/sprites-60.js');
    module.exports = factory(Profile, AIEngine, Sprites);
  } else {
    const api = factory(root.PlayLearnProfile, root.PlayLearnAI, root.PlayLearnSprites60);
    root.AIPetEngine = api.AIPetEngine;
    root.AIPetData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, AIEngine, Sprites) {
  const SAVE_KEY = 'playlearn-ai-pet-v1';
  // 私人聊天记录单独存放，绝不纳入 Backup 或 Sync 白名单！
  const CHAT_LOCAL_ONLY_KEY = 'playlearn-ai-pet-chat-v1';

  const SPECIES = [
    { id: 'star-fox', name: '星光小狐', emoji: '🦊', earShape: 'pointed' },
    { id: 'cloud-dragon', name: '云朵小龙', emoji: '🐲', earShape: 'horns' },
    { id: 'sprout-owl', name: '新芽猫头鹰', emoji: '🦉', earShape: 'tufts' },
    { id: 'tide-otter', name: '浪花水獭', emoji: '🦦', earShape: 'round' }
  ];

  const COLORS = [
    { id: '#ffce53', name: '暖阳金' },
    { id: '#a78bfa', name: '星云紫' },
    { id: '#7fe4cd', name: '薄荷青' },
    { id: '#fda4af', name: '樱花粉' },
    { id: '#93c5fd', name: '晴空蓝' }
  ];

  const ACCESSORIES = [
    { id: 'star-scarf', name: '✨ 星辰围巾' },
    { id: 'scholar-hat', name: '🎓 小博士帽' },
    { id: 'explorer-goggles', name: '🥽 探险护目镜' },
    { id: 'rainbow-bow', name: '🎀 彩虹蝴蝶结' }
  ];

  const PERSONALITIES = [
    { id: 'curious', name: '好奇探索型', opener: '哇！今天又有什么神奇知识等着我们去发现呀？', tone: '热爱提问与科普探索' },
    { id: 'gentle', name: '温柔鼓励型', opener: '慢慢来也没关系，我会一直陪着你一起进步哦！', tone: '温暖耐心、注重情绪鼓励' },
    { id: 'challenger', name: '机智挑战型', opener: '准备好刷新你的连对和通关新纪录了吗？冲呀！', tone: '干劲十足、爱发小挑战' },
    { id: 'humorous', name: '幽默搞笑型', opener: '哈哈！听说答对一题大脑就会冒出一朵彩虹棉花糖！', tone: '俏皮风趣、爱讲学习冷笑话' }
  ];

  const GROWTH_FORMS = [
    { form: 1, minLevel: 1, title: '幼崽期', badge: '🌱', aura: 0 },
    { form: 2, minLevel: 4, title: '活力成长体', badge: '⭐', aura: 1 },
    { form: 3, minLevel: 8, title: '辉耀守护体', badge: '🌟', aura: 2 },
    { form: 4, minLevel: 13, title: '星辰传奇体', badge: '👑', aura: 3 }
  ];

  const PET_SKILLS = [
    { id: 'cheer-spark', unlockLevel: 1, icon: '✨', name: '元气鼓舞', desc: '互动即可提升心情与成长经验' },
    { id: 'wrong-radar', unlockLevel: 2, icon: '🧭', name: '错题雷达', desc: '精准识别到期错题并推荐专项玩法' },
    { id: 'speed-muse', unlockLevel: 5, icon: '⚡', name: '灵感速记', desc: '离线出题热身与口诀启发' },
    { id: 'star-shield', unlockLevel: 9, icon: '🛡️', name: '星辉羁绊', desc: '与精灵图鉴伙伴协同展示守护光环' }
  ];

  const SUBJECT_RECOMMEND_GAMES = {
    chinese: { id: 'poetry-jianghu', name: '语文诗词江湖', icon: '📜', href: '../poetry-jianghu/' },
    math: { id: 'dungeon-3d', name: '3D 地牢大冒险（数学强攻）', icon: '🗡️', href: '../dungeon-3d/' },
    english: { id: 'speaking-adventure', name: 'AI 英语口语冒险', icon: '🗣️', href: '../speaking-adventure/' },
    science: { id: 'space-explorer', name: '太空探索计划', icon: '🚀', href: '../space-explorer/' }
  };

  function computeFormForLevel(level) {
    let cur = GROWTH_FORMS[0];
    for (const f of GROWTH_FORMS) {
      if (level >= f.minLevel) cur = f;
    }
    return cur;
  }

  function computeUnlockedSkills(level) {
    return PET_SKILLS.filter(s => level >= s.unlockLevel).map(s => s.id);
  }

  function detectSpeechCapability(SpeechRecognitionCtor) {
    if (typeof SpeechRecognitionCtor !== 'function') {
      return { supported: false, supportsProcessLocally: false };
    }
    const proto = SpeechRecognitionCtor.prototype;
    return {
      supported: true,
      supportsProcessLocally: Boolean((proto && 'processLocally' in proto) || SpeechRecognitionCtor.supportsProcessLocally === true)
    };
  }

  class AIPetEngine {
    constructor(storage, opts) {
      this.storage = storage !== undefined ? storage : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.rng = (opts && opts.rng) || Math.random;
      this.pet = this.loadPet();
      this.chatHistory = this.loadChatHistory();
      this.syncGrowthFromRealProfile();
    }

    getSaveKey() {
      return Profile && typeof Profile.getScopedStorageKey === 'function'
        ? Profile.getScopedStorageKey(this.storage, SAVE_KEY)
        : SAVE_KEY;
    }

    getChatKey() {
      return Profile && typeof Profile.getScopedStorageKey === 'function'
        ? Profile.getScopedStorageKey(this.storage, CHAT_LOCAL_ONLY_KEY)
        : CHAT_LOCAL_ONLY_KEY;
    }

    loadPet() {
      const defaults = Profile && typeof Profile.createEmptyAiPet === 'function'
        ? Profile.createEmptyAiPet()
        : {
            name: '星芽', species: 'star-fox', color: '#ffce53', accessory: 'star-scarf',
            personality: 'curious', linkedSpriteId: null, level: 1, exp: 0, form: 1,
            mood: 85, skills: ['cheer-spark'], interactionsCount: 0,
            parentAiChatConsent: false, parentCloudSpeechConsent: false
          };
      let saved = null;
      if (this.storage && typeof this.storage.getItem === 'function') {
        try { saved = JSON.parse(this.storage.getItem(this.getSaveKey())); } catch (_) {}
      }
      const merged = Object.assign({}, defaults, saved || {});
      // 从统一档案同步已有设定
      if (Profile && this.storage) {
        const prof = Profile.loadProfile(this.storage);
        if (prof.aiPet) {
          merged.level = Math.max(merged.level, prof.aiPet.level || 1);
          merged.exp = Math.max(merged.exp, prof.aiPet.exp || 0);
        }
      }
      merged.form = computeFormForLevel(merged.level).form;
      merged.skills = computeUnlockedSkills(merged.level);
      return merged;
    }

    persistPet() {
      // 安全存储：明确剥离任何聊天字段，绝不进入存档与同步
      const safe = Object.assign({}, this.pet);
      delete safe.chatHistory;
      delete safe.petChatHistory;
      delete safe.privateChat;
      if (this.storage && typeof this.storage.setItem === 'function') {
        try { this.storage.setItem(this.getSaveKey(), JSON.stringify(safe)); } catch (_) {}
      }
      if (Profile && this.storage) {
        const prof = Profile.loadProfile(this.storage);
        prof.aiPet = safe;
        Profile.saveProfile(this.storage, prof);
      }
    }

    loadChatHistory() {
      if (!this.storage || typeof this.storage.getItem !== 'function') return [];
      try {
        const arr = JSON.parse(this.storage.getItem(this.getChatKey()));
        return Array.isArray(arr) ? arr.slice(-40) : [];
      } catch (_) {
        return [];
      }
    }

    persistChatHistory() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return;
      try {
        this.storage.setItem(this.getChatKey(), JSON.stringify(this.chatHistory.slice(-40)));
      } catch (_) {}
    }

    clearChatHistory() {
      this.chatHistory = [];
      if (this.storage && typeof this.storage.removeItem === 'function') {
        try { this.storage.removeItem(this.getChatKey()); } catch (_) {}
      }
      return { ok: true, cleared: true };
    }

    syncGrowthFromRealProfile() {
      if (!Profile || !this.storage) return;
      const prof = Profile.loadProfile(this.storage);
      const realXp = Number(prof.growth && prof.growth.xp) || 0;
      const derivedLevel = Math.max(1, Math.min(30, 1 + Math.floor((realXp + this.pet.exp) / 80)));
      if (derivedLevel > this.pet.level) {
        this.pet.level = derivedLevel;
      }
      this.pet.form = computeFormForLevel(this.pet.level).form;
      this.pet.skills = computeUnlockedSkills(this.pet.level);
      this.persistPet();
    }

    listLinkableCompanions() {
      const options = [{ id: '', label: '仅使用独立原创萌宠形态' }];
      if (!Profile || !this.storage) return options;
      const prof = Profile.loadProfile(this.storage);
      if (prof.spriteCodex && prof.spriteCodex.owned && Sprites) {
        for (const owned of Object.values(prof.spriteCodex.owned)) {
          const def = Sprites.getSpriteById(owned.id);
          if (!def) continue;
          const st = Sprites.getStageDisplay(def, owned.stage);
          options.push({ id: `sprite:${owned.id}`, label: `🐾 精灵图鉴：${st.emoji} ${st.name} Lv.${owned.level}` });
        }
      }
      if (prof.islandHome && Array.isArray(prof.islandHome.pets)) {
        for (const p of prof.islandHome.pets) {
          options.push({ id: `island:${p.id}`, label: `🏝️ 学习小岛：${p.name} Lv.${p.level}` });
        }
      }
      return options;
    }

    customize(partial) {
      const p = partial || {};
      if (typeof p.name === 'string' && p.name.trim()) {
        this.pet.name = p.name.trim().slice(0, 16);
      }
      if (p.species && SPECIES.some(s => s.id === p.species)) this.pet.species = p.species;
      if (p.color && COLORS.some(c => c.id === p.color)) this.pet.color = p.color;
      if (p.accessory && ACCESSORIES.some(a => a.id === p.accessory)) this.pet.accessory = p.accessory;
      if (p.personality && PERSONALITIES.some(x => x.id === p.personality)) this.pet.personality = p.personality;
      if (p.linkedSpriteId !== undefined) this.pet.linkedSpriteId = p.linkedSpriteId || null;
      this.persistPet();
      return { ok: true, pet: this.pet };
    }

    setParentConsents({ aiChatConsent, cloudSpeechConsent } = {}) {
      if (aiChatConsent !== undefined) this.pet.parentAiChatConsent = Boolean(aiChatConsent);
      if (cloudSpeechConsent !== undefined) this.pet.parentCloudSpeechConsent = Boolean(cloudSpeechConsent);
      this.persistPet();
      return {
        parentAiChatConsent: this.pet.parentAiChatConsent,
        parentCloudSpeechConsent: this.pet.parentCloudSpeechConsent
      };
    }

    careInteract(kind = 'feed') {
      const expGain = kind === 'feed' ? 18 : 12;
      this.pet.exp += expGain;
      this.pet.mood = Math.min(100, (this.pet.mood || 80) + (kind === 'feed' ? 10 : 7));
      this.pet.interactionsCount += 1;
      this.syncGrowthFromRealProfile();
      if (Profile && this.storage) {
        Profile.grantIslandCoins(this.storage, 5, `aipet:care:${new Date().toISOString().slice(0, 10)}:${kind}`);
      }
      this.persistPet();
      return { ok: true, expGain, level: this.pet.level, form: this.pet.form, mood: this.pet.mood };
    }

    buildProactiveRecommendations(now) {
      const recs = [];
      if (!Profile || !this.storage) return recs;
      const dueWrong = Profile.getDueWrongPool(this.storage, null, now);
      const weakPoints = Profile.getWeakKnowledgePoints(this.storage, now);
      const summary = Profile.getSummary(this.storage, now);

      if (dueWrong.length > 0) {
        const first = dueWrong[0];
        recs.push({
          id: 'rec-due-wrong',
          icon: '☄️',
          title: `先去消灭 ${dueWrong.length} 道到期错题`,
          reason: `间隔复习提醒：「${Profile.SUBJECT_LABELS[first.subject] || first.subject} · ${first.tag}」正好到期，趁现在复习记忆最牢！`,
          href: '../meteor-quiz/?mode=wrong',
          actionLabel: '错题突击 →'
        });
      }

      if (weakPoints.length > 0) {
        const w = weakPoints[0];
        const target = SUBJECT_RECOMMEND_GAMES[w.subject] || SUBJECT_RECOMMEND_GAMES.math;
        recs.push({
          id: 'rec-weak-tag',
          icon: target.icon,
          title: `巩固薄弱点：${w.subjectLabel} · ${w.tag}`,
          reason: `真实记录显示该知识点首次正确率为 ${w.firstTryRate}%（${w.firstTryCorrect}/${w.firstTryTotal}），去《${target.name}》边玩边攻克！`,
          href: target.href,
          actionLabel: '立即挑战 →'
        });
      }

      // 若近期某学科练得最少，主动推荐对应新玩法
      const least = ['math', 'science', 'english', 'chinese']
        .map(s => ({ s, total: (summary.subjects && summary.subjects[s] && summary.subjects[s].total) || 0 }))
        .sort((a, b) => a.total - b.total)[0];
      const leastGame = SUBJECT_RECOMMEND_GAMES[least.s];
      recs.push({
        id: 'rec-balance',
        icon: leastGame.icon,
        title: `学科均衡探索：${leastGame.name}`,
        reason: `你目前${Profile.SUBJECT_LABELS[least.s]}累计作答 ${least.total} 题，${this.pet.name}陪你一起拓展这项本领！`,
        href: leastGame.href,
        actionLabel: '一起出发 →'
      });

      recs.push({
        id: 'rec-diagnosis',
        icon: '📊',
        title: '查看 AI 学习诊断中心',
        reason: `今日已完成 ${summary.dailyTotal}/${summary.dailyGoal} 题，可以去查看知识点地图与下周计划。`,
        href: '../ai-diagnosis/',
        actionLabel: '打开诊断 →'
      });

      return recs.slice(0, 4);
    }

    buildLocalReply(userText, now) {
      const txt = String(userText || '').trim();
      const pers = PERSONALITIES.find(p => p.id === this.pet.personality) || PERSONALITIES[0];
      const recs = this.buildProactiveRecommendations(now);
      const summary = Profile && this.storage ? Profile.getSummary(this.storage, now) : { dailyTotal: 0, dailyGoal: 20 };

      if (/推荐|玩什么|游戏|学什么/.test(txt)) {
        const top = recs[0];
        return top
          ? `${this.pet.name}帮你查了真实学习记录！我最推荐你先去【${top.title}】——${top.reason}`
          : `${this.pet.name}推荐你去试试《3D 地牢大冒险》或《太空探索计划》，边玩边学超有趣！`;
      }
      if (/问答|急转弯|出题|挑战/.test(txt)) {
        const riddles = [
          '小挑战来啦：太阳光跑到地球大约要 8 分 20 秒，如果坐高铁去月球（38 万千米），你猜要几天？答案超过 50 天哦！去《太空探索计划》试试比例尺吧！',
          '速算热身：7 × 8 + 14 等于多少？没错，是 70！答完可以去《3D 地牢大冒险》用数学强攻打败地牢 Boss！',
          '英语小考：单词 "compass" 是什么意思？它是「指南针」！探索海洋和开放世界都少不了它！'
        ];
        return riddles[Math.floor(this.rng() * riddles.length)];
      }
      if (/进步|成绩|统计|报告/.test(txt)) {
        return `根据你真实的学习档案：今天已完成 ${summary.dailyTotal}/${summary.dailyGoal} 题，我已经升到 Lv.${this.pet.level}（${computeFormForLevel(this.pet.level).title}）啦！坚持每天打卡我们一起进化！`;
      }
      return `${pers.opener}（${this.pet.name}听到了「${txt.slice(0, 30)}」，你可以随时让我推荐游戏、出小问答，或者陪你去 3D 世界冒险！）`;
    }

    async sendMessage(text, { useExternalAi = false, fetchImpl, now } = {}) {
      const cleaned = String(text || '').trim().slice(0, 120);
      if (!cleaned) return { ok: false, error: '请输入想对萌宠说的话' };

      const userEntry = { role: 'user', text: cleaned, at: Date.now(), source: 'local' };
      this.chatHistory.push(userEntry);

      let replyText = this.buildLocalReply(cleaned, now);
      let source = 'local-offline';
      let blockedByConsent = false;

      if (useExternalAi) {
        if (!this.pet.parentAiChatConsent) {
          blockedByConsent = true;
          source = 'local-offline-consent-required';
        } else if (AIEngine && AIEngine.isConfigured(this.storage)) {
          const cfg = AIEngine.loadConfig(this.storage);
          const recs = this.buildProactiveRecommendations(now);
          const pers = PERSONALITIES.find(p => p.id === this.pet.personality) || PERSONALITIES[0];
          // 严格不含儿童真实姓名、设备信息或 API 密钥
          const res = await AIEngine.callChatCompletion({
            config: cfg,
            fetchImpl,
            messages: [
              {
                role: 'system',
                content: `你是面向小学儿童的友善学习萌宠伙伴，性格为「${pers.name}（${pers.tone}）」。请用温暖、简短、积极的中文回复（不超过 90 字），可结合推荐方向：${recs[0] ? recs[0].title : '均衡学习'}。严禁索要任何个人隐私信息。`
              },
              { role: 'user', content: cleaned }
            ]
          });
          if (res && res.ok && res.content) {
            replyText = String(res.content).trim().slice(0, 260);
            source = 'external-ai';
          }
        }
      }

      const petEntry = { role: 'pet', text: replyText, at: Date.now(), source };
      this.chatHistory.push(petEntry);
      this.pet.interactionsCount += 1;
      this.pet.exp += 6;
      this.syncGrowthFromRealProfile();
      this.persistChatHistory();
      this.persistPet();

      return { ok: true, reply: petEntry, source, blockedByConsent };
    }

    /**
     * 语音识别启动契约：默认强制 processLocally=true；
     * 若浏览器不支持本地识别，未勾选家长单独授权时严禁回退联网识别！
     */
    prepareVoiceRecognition(SpeechRecognitionCtor, lang = 'zh-CN') {
      const cap = detectSpeechCapability(SpeechRecognitionCtor);
      if (!cap.supported) {
        return { ok: false, mode: 'unsupported', error: '当前浏览器不支持语音识别，可直接使用文字或离线快捷按钮互动！' };
      }
      if (!cap.supportsProcessLocally && !this.pet.parentCloudSpeechConsent) {
        return {
          ok: false,
          blockedByConsent: true,
          mode: 'blocked-cloud',
          error: '当前浏览器不支持端侧本地语音识别；如需启用联网语音识别，请先由家长勾选「联网语音识别」独立授权。'
        };
      }
      const rec = new SpeechRecognitionCtor();
      rec.lang = lang;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      if (cap.supportsProcessLocally) {
        rec.processLocally = true;
        return { ok: true, mode: 'local-speech', recognition: rec };
      }
      return { ok: true, mode: 'cloud-speech-consented', recognition: rec };
    }

    getState(now) {
      const formInfo = computeFormForLevel(this.pet.level);
      const speciesInfo = SPECIES.find(s => s.id === this.pet.species) || SPECIES[0];
      const personalityInfo = PERSONALITIES.find(p => p.id === this.pet.personality) || PERSONALITIES[0];
      return {
        pet: this.pet,
        formInfo,
        speciesInfo,
        personalityInfo,
        skills: PET_SKILLS.map(s => ({ ...s, unlocked: this.pet.skills.includes(s.id) })),
        recommendations: this.buildProactiveRecommendations(now),
        linkableCompanions: this.listLinkableCompanions(),
        chatHistory: this.chatHistory,
        aiConfigured: Boolean(AIEngine && AIEngine.isConfigured(this.storage))
      };
    }
  }

  return {
    SAVE_KEY,
    CHAT_LOCAL_ONLY_KEY,
    SPECIES,
    COLORS,
    ACCESSORIES,
    PERSONALITIES,
    GROWTH_FORMS,
    PET_SKILLS,
    detectSpeechCapability,
    AIPetEngine
  };
});
