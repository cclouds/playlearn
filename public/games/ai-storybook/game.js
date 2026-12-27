/* PlayLearn V5.6 · AI 绘本工坊引擎（角色设计 / 本地与AI双语故事创作 / 家长授权 / 原创插画场景 / 书架保存） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const AIEngine = require('../../shared/ai-engine.js');
    module.exports = factory(Profile, AIEngine);
  } else {
    const api = factory(root.PlayLearnProfile, root.PlayLearnAI);
    root.AIStorybookEngine = api.AIStorybookEngine;
    root.AIStorybookData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, AIEngine) {
  const SAVE_KEY = 'playlearn-ai-storybook-v1';

  const SPECIES = [
    { id: 'fox', name: '小狐狸', en: 'little fox', defaultColor: '#ff9f43' },
    { id: 'panda', name: '小熊猫', en: 'little panda', defaultColor: '#3b4252' },
    { id: 'astronaut', name: '小宇航员', en: 'young astronaut', defaultColor: '#6651ce' },
    { id: 'botcat', name: '机械猫', en: 'robot cat', defaultColor: '#3ca3e8' },
    { id: 'dragon', name: '星光小龙', en: 'starlight dragon', defaultColor: '#2eb872' }
  ];

  const ACCESSORIES = [
    { id: 'scarf', name: '红围巾', en: 'bright scarf' },
    { id: 'cape', name: '小披风', en: 'hero cape' },
    { id: 'glasses', name: '智慧眼镜', en: 'smart glasses' },
    { id: 'crown', name: '星星皇冠', en: 'star crown' }
  ];

  const THEMES = [
    { id: 'courage', name: '勇敢探索星光森林', en: 'Brave Forest Adventure', scenes: ['forest', 'river', 'mountain', 'castle'] },
    { id: 'space', name: '飞向银河泡泡星球', en: 'Journey to Bubble Planet', scenes: ['town', 'space', 'moon', 'home'] },
    { id: 'friendship', name: '寻找失落的彩虹音符', en: 'The Lost Rainbow Notes', scenes: ['town', 'forest', 'ocean', 'castle'] },
    { id: 'science', name: '奇趣发明家的一天', en: 'Day of the Little Inventor', scenes: ['town', 'lab', 'mountain', 'home'] }
  ];

  function buildLocalStory(params) {
    const p = params || {};
    const heroName = String(p.heroName || '小星').trim().slice(0, 12) || '小星';
    const sp = SPECIES.find(s => s.id === p.species) || SPECIES[0];
    const acc = ACCESSORIES.find(a => a.id === p.accessory) || ACCESSORIES[0];
    const theme = THEMES.find(t => t.id === p.themeId) || THEMES[0];
    const idea = String(p.customIdea || '').trim().slice(0, 40);
    const title = String(p.title || `${heroName}与${theme.name}`).trim().slice(0, 24);
    const ideaZh = idea ? `心里还藏着一个愿望：「${idea}」。` : '口袋里装着一本闪闪发亮的笔记本。';
    const ideaEn = idea ? `with a bright dream in mind.` : `carrying a shiny notebook.`;

    const pages = [
      {
        scene: theme.scenes[0],
        zh: `清晨的阳光洒在大地上，戴着${acc.name}的${sp.name}「${heroName}」准备出发去${theme.name}，${ideaZh}`,
        en: `In the warm morning sun, ${heroName} the ${sp.en} wearing a ${acc.en} sets off on "${theme.en}", ${ideaEn}`,
        vocab: [{ word: 'morning', meaning: '清晨' }, { word: 'adventure', meaning: '冒险' }]
      },
      {
        scene: theme.scenes[1],
        zh: `半路上出现了一道奇妙的谜题门！${heroName}没有慌张，先仔细观察周围的线索，又用学过的数学和科学规律解开了机关。`,
        en: `A glowing puzzle gate appeared on the path! ${heroName} stayed calm, watched the clues carefully, and solved it with smart thinking.`,
        vocab: [{ word: 'puzzle', meaning: '谜题' }, { word: 'calm', meaning: '冷静的' }]
      },
      {
        scene: theme.scenes[2],
        zh: `穿过谜题门后，${heroName}遇见了迷路的小伙伴。大家互相帮忙、分享勇气，一起翻越了高高的山丘与星河。`,
        en: `Beyond the gate, ${heroName} met a new friend who needed help. By working together, they crossed the hills with joy.`,
        vocab: [{ word: 'friend', meaning: '朋友' }, { word: 'together', meaning: '一起' }]
      },
      {
        scene: theme.scenes[3],
        zh: `当晚霞点亮天空，${heroName}圆满完成了这场奇妙旅程，明白了一个道理：好奇心、善良与坚持，就是最强大的魔法！`,
        en: `As sunset painted the sky, ${heroName} finished the journey and learned that curiosity, kindness, and courage are true magic!`,
        vocab: [{ word: 'kindness', meaning: '善良' }, { word: 'courage', meaning: '勇气' }]
      }
    ];

    return {
      id: 'book-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      title,
      source: 'local',
      createdAt: Date.now(),
      character: {
        name: heroName,
        species: sp.id,
        color: p.color || sp.defaultColor,
        accessory: acc.id
      },
      themeId: theme.id,
      pages
    };
  }

  function renderIllustrationSvg(page, character) {
    const scene = (page && page.scene) || 'forest';
    const ch = character || { name: '小星', species: 'fox', color: '#ff9f43', accessory: 'scarf' };
    const palettes = {
      forest: ['#c8f0ff', '#9be29e', '#5cb86f'],
      river: ['#bfeaff', '#a5e8b4', '#4eb8f7'],
      mountain: ['#ffe5c4', '#b4d6a8', '#7c9eb8'],
      castle: ['#f6e0ff', '#a8e6cf', '#6651ce'],
      space: ['#161c3d', '#282d63', '#ffce53'],
      moon: ['#1e254f', '#3d457c', '#e6e9f5'],
      ocean: ['#b5ecff', '#58c0f5', '#2a85c7'],
      town: ['#fff2cc', '#c4f0c2', '#e85d3f'],
      lab: ['#e7f0ff', '#d9f5ee', '#6651ce'],
      home: ['#ffebd6', '#a8e6b4', '#ff9f43']
    };
    const [bgTop, bgMid, accent] = palettes[scene] || palettes.forest;
    const isNight = scene === 'space' || scene === 'moon';

    const skyDecor = isNight
      ? `<circle cx="72" cy="46" r="18" fill="#ffce53" stroke="#202b4c" stroke-width="2.5"/>
         <circle cx="250" cy="36" r="4" fill="#fff"/><circle cx="290" cy="64" r="3" fill="#ffce53"/><circle cx="150" cy="32" r="3" fill="#fff"/>`
      : `<circle cx="288" cy="44" r="22" fill="#ffce53" stroke="#202b4c" stroke-width="3"/>
         <ellipse cx="90" cy="46" rx="28" ry="13" fill="#fff" opacity="0.9"/>
         <ellipse cx="114" cy="42" rx="22" ry="12" fill="#fff" opacity="0.9"/>`;

    const sceneProps = scene === 'castle'
      ? `<rect x="236" y="76" width="54" height="62" rx="6" fill="#d7c9ff" stroke="#202b4c" stroke-width="2.5"/>
         <polygon points="263,48 294,78 232,78" fill="#ffce53" stroke="#202b4c" stroke-width="2.5"/>`
      : scene === 'ocean'
        ? `<path d="M0 132 Q60 118 120 132 T240 132 T360 132 L360 200 L0 200 Z" fill="${accent}" stroke="#202b4c" stroke-width="2.5"/>`
        : scene === 'space' || scene === 'moon'
          ? `<circle cx="272" cy="108" r="26" fill="#7fe4cd" stroke="#202b4c" stroke-width="2.5"/>
             <ellipse cx="272" cy="108" rx="44" ry="10" fill="none" stroke="#ffce53" stroke-width="3"/>`
          : `<polygon points="240,148 272,82 304,148" fill="${accent}" stroke="#202b4c" stroke-width="2.5"/>
             <polygon points="274,148 302,94 330,148" fill="#3da35d" stroke="#202b4c" stroke-width="2.5"/>`;

    // Original Character Vector (fox / panda / astronaut / botcat / dragon)
    const c = ch.color || '#ff9f43';
    let ears = `<polygon points="122,94 132,70 144,88" fill="${c}" stroke="#202b4c" stroke-width="2.5"/>
                <polygon points="178,94 168,70 156,88" fill="${c}" stroke="#202b4c" stroke-width="2.5"/>`;
    if (ch.species === 'panda') {
      ears = `<circle cx="128" cy="86" r="11" fill="#202b4c"/><circle cx="172" cy="86" r="11" fill="#202b4c"/>`;
    } else if (ch.species === 'astronaut') {
      ears = `<circle cx="150" cy="112" r="34" fill="#d9f4ff" fill-opacity="0.55" stroke="#202b4c" stroke-width="3"/>`;
    } else if (ch.species === 'botcat') {
      ears = `<line x1="150" y1="84" x2="150" y2="66" stroke="#202b4c" stroke-width="3"/><circle cx="150" cy="64" r="5" fill="#ffce53" stroke="#202b4c" stroke-width="2"/>`;
    }

    const headFill = ch.species === 'panda' ? '#ffffff' : c;
    let accSvg = '';
    if (ch.accessory === 'scarf') {
      accSvg = `<rect x="128" y="132" width="44" height="10" rx="5" fill="#e85d3f" stroke="#202b4c" stroke-width="2"/>`;
    } else if (ch.accessory === 'crown') {
      accSvg = `<polygon points="134,82 140,66 150,76 160,66 166,82" fill="#ffce53" stroke="#202b4c" stroke-width="2"/>`;
    } else if (ch.accessory === 'glasses') {
      accSvg = `<circle cx="140" cy="112" r="7" fill="none" stroke="#202b4c" stroke-width="2.2"/><circle cx="160" cy="112" r="7" fill="none" stroke="#202b4c" stroke-width="2.2"/><line x1="147" y1="112" x2="153" y2="112" stroke="#202b4c" stroke-width="2.2"/>`;
    } else if (ch.accessory === 'cape') {
      accSvg = `<polygon points="124,136 176,136 190,174 110,174" fill="#e85d3f" stroke="#202b4c" stroke-width="2.5"/>`;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 200" role="img" aria-label="绘本原创插画">
      <rect width="360" height="200" rx="16" fill="${bgTop}"/>
      ${skyDecor}
      <path d="M0 144 Q110 122 220 144 T360 138 L360 200 L0 200 Z" fill="${bgMid}" stroke="#202b4c" stroke-width="2.5"/>
      ${sceneProps}
      ${ch.accessory === 'cape' ? accSvg : ''}
      <!-- Body -->
      <rect x="130" y="134" width="40" height="36" rx="14" fill="${c}" stroke="#202b4c" stroke-width="2.5"/>
      ${ears}
      <circle cx="150" cy="112" r="27" fill="${headFill}" stroke="#202b4c" stroke-width="2.8"/>
      <circle cx="140" cy="112" r="3.5" fill="#202b4c"/>
      <circle cx="160" cy="112" r="3.5" fill="#202b4c"/>
      <path d="M144 122 Q150 128 156 122" fill="none" stroke="#202b4c" stroke-width="2.2" stroke-linecap="round"/>
      ${ch.accessory !== 'cape' ? accSvg : ''}
    </svg>`;
  }

  function createEmptySave() {
    return {
      version: 1,
      parentAiConsent: false,
      books: [],
      pagesRead: 0
    };
  }

  class AIStorybookEngine {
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
          parentAiConsent: Boolean(raw.parentAiConsent),
          books: Array.isArray(raw.books) ? raw.books.slice(0, 20) : [],
          pagesRead: Number(raw.pagesRead) || 0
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

    setParentAiConsent(enabled) {
      this.saveData.parentAiConsent = Boolean(enabled);
      this.save();
      return this.saveData.parentAiConsent;
    }

    saveBook(book) {
      if (!book || !book.title || !Array.isArray(book.pages) || book.pages.length === 0) {
        return { ok: false, error: '绘本内容不完整' };
      }
      const idx = this.saveData.books.findIndex(b => b.id === book.id);
      if (idx >= 0) {
        this.saveData.books[idx] = book;
      } else {
        this.saveData.books.unshift(book);
        if (this.saveData.books.length > 20) this.saveData.books.pop();
      }
      this.save();

      const reward = Profile.grantRewardOnce(this.storage, `storybook-create:${book.id}`, {
        coins: 20,
        xp: 35,
        stars: 1
      });
      Profile.recordAnswer(this.storage, {
        game: 'ai-storybook',
        question: {
          id: `story-${book.id}`,
          subject: 'english',
          tag: '双语绘本创作',
          prompt: `创作双语绘本《${book.title}》`,
          options: ['完成创作', '未完成'],
          answer: 0
        },
        isCorrect: true,
        isFirstAttempt: true
      });
      return { ok: true, book, reward };
    }

    deleteBook(bookId) {
      const before = this.saveData.books.length;
      this.saveData.books = this.saveData.books.filter(b => b.id !== bookId);
      this.save();
      return this.saveData.books.length < before;
    }

    async generateStory(params, options) {
      const opts = options || {};
      const wantAi = Boolean(params && params.useAi);
      const localFallback = () => {
        const book = buildLocalStory(params);
        return { ok: true, book, usedAi: false };
      };

      if (!wantAi) return localFallback();

      if (!this.saveData.parentAiConsent) {
        return {
          ok: false,
          blockedByConsent: true,
          error: '使用外部大模型创作绘本前，需先由家长勾选「授权使用已配置的 AI 模型」；也可直接点击「本地离线创作」。'
        };
      }

      if (!AIEngine || typeof AIEngine.isConfigured !== 'function' || !AIEngine.isConfigured(this.storage)) {
        const res = localFallback();
        res.notice = '当前尚未在家长空间配置大模型接口，已自动使用本地双语绘本引擎为你创作！';
        return res;
      }

      const cfg = AIEngine.loadConfig(this.storage);
      const sp = SPECIES.find(s => s.id === params.species) || SPECIES[0];
      const theme = THEMES.find(t => t.id === params.themeId) || THEMES[0];
      const promptMsg = `请为小学生创作一个 4 页中英双语绘本故事，返回纯 JSON：{"title":"...","pages":[{"scene":"forest|river|mountain|castle|space|ocean|town|home","zh":"...","en":"...","vocab":[{"word":"...","meaning":"..."}]}]}。主角昵称：${params.heroName || '小星'}（${sp.name}），主题：${theme.name}，创意点子：${params.customIdea || '友谊与好奇心'}。请确保内容积极健康，不含任何隐私信息。`;

      try {
        const aiRes = await AIEngine.callChatCompletion({
          config: cfg,
          messages: [
            { role: 'system', content: '你是专业儿童双语绘本作家，仅输出合法 JSON，不输出多余解释。' },
            { role: 'user', content: promptMsg }
          ],
          fetchImpl: opts.fetchImpl
        });
        if (!aiRes || !aiRes.ok || !aiRes.content) {
          const fb = localFallback();
          fb.notice = `AI 接口暂不可用（${(aiRes && aiRes.error) || '网络异常'}），已自动切换为本地绘本创作！`;
          return fb;
        }
        const rawText = String(aiRes.content).replace(/```json|```/gi, '').trim();
        const parsed = JSON.parse(rawText);
        if (!parsed || !Array.isArray(parsed.pages) || parsed.pages.length === 0) {
          throw new Error('AI 绘本结构无效');
        }
        const book = {
          id: 'book-ai-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
          title: String(parsed.title || params.title || `${params.heroName || '小星'}的绘本`).slice(0, 24),
          source: 'ai',
          createdAt: Date.now(),
          character: {
            name: String(params.heroName || '小星').slice(0, 12),
            species: sp.id,
            color: params.color || sp.defaultColor,
            accessory: params.accessory || 'scarf'
          },
          themeId: theme.id,
          pages: parsed.pages.slice(0, 6).map((pg, idx) => ({
            scene: String(pg.scene || theme.scenes[idx % theme.scenes.length]),
            zh: String(pg.zh || '').trim() || '奇妙的故事正在发生！',
            en: String(pg.en || '').trim() || 'A wonderful story is happening!',
            vocab: Array.isArray(pg.vocab) ? pg.vocab.slice(0, 3) : []
          }))
        };
        return { ok: true, book, usedAi: true };
      } catch (_) {
        const fb = localFallback();
        fb.notice = 'AI 返回格式解析失败，已自动为你切换本地创作模式！';
        return fb;
      }
    }
  }

  return {
    SAVE_KEY,
    SPECIES,
    ACCESSORIES,
    THEMES,
    buildLocalStory,
    renderIllustrationSvg,
    AIStorybookEngine
  };
});
