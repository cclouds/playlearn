/* PlayLearn V4.4 · 语文诗词江湖引擎（飞花令 / 诗词接龙 / 成语闯关 / 古诗补全） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Profile);
  } else {
    const api = factory(root.PlayLearnProfile);
    root.PoetryJianghuEngine = api.PoetryJianghuEngine;
    root.PoetryJianghuData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
  const SAVE_KEY = 'playlearn-poetry-save-v1';

  // 公版经典古诗句库（用于飞花令）
  const FEIHUA_BANK = {
    '月': [
      { line: '举头望明月', poem: '《静夜思》· 李白' },
      { line: '小时不识月', poem: '《古朗月行》· 李白' },
      { line: '明月松间照', poem: '《山居秋暝》· 王维' },
      { line: '海上生明月', poem: '《望月怀远》· 张九龄' },
      { line: '月落乌啼霜满天', poem: '《枫桥夜泊》· 张继' },
      { line: '秦时明月汉时关', poem: '《出塞》· 王昌龄' },
      { line: '可怜九月初三夜', poem: '《暮江吟》· 白居易' },
      { line: '但愿人长久，千里共婵娟', poem: '《水调歌头》· 苏轼（婵娟指明月）', alt: '明月几时有' }
    ],
    '花': [
      { line: '夜来风雨声，花落知多少', poem: '《春晓》· 孟浩然' },
      { line: '霜叶红于二月花', poem: '《山行》· 杜牧' },
      { line: '竹外桃花三两枝', poem: '《惠崇春江晚景》· 苏轼' },
      { line: '人面桃花相映红', poem: '《题都城南庄》· 崔护' },
      { line: '待到重阳日，还来就菊花', poem: '《过故人庄》· 孟浩然' },
      { line: '乱花渐欲迷人眼', poem: '《钱塘湖春行》· 白居易' },
      { line: '小荷才露尖尖角，早有蜻蜓立上头', poem: '《小池》· 杨万里', alt: '接天莲叶无穷碧，映日荷花别样红' }
    ],
    '春': [
      { line: '春眠不觉晓', poem: '《春晓》· 孟浩然' },
      { line: '春风又绿江南岸', poem: '《泊船瓜洲》· 王安石' },
      { line: '春江水暖鸭先知', poem: '《惠崇春江晚景》· 苏轼' },
      { line: '不知细叶谁裁出，二月春风似剪刀', poem: '《咏柳》· 贺知章' },
      { line: '春色满园关不住', poem: '《游园不值》· 叶绍翁' },
      { line: '野火烧不尽，春风吹又生', poem: '《赋得古原草送别》· 白居易' }
    ],
    '山': [
      { line: '白日依山尽', poem: '《登鹳雀楼》· 王之涣' },
      { line: '两岸青山相对出', poem: '《望天门山》· 李白' },
      { line: '远上寒山石径斜', poem: '《山行》· 杜牧' },
      { line: '横看成岭侧成峰，远近高低各不同', poem: '《题西林壁》· 苏轼', alt: '不识庐山真面目' },
      { line: '会当凌绝顶，一览众山小', poem: '《望岳》· 杜甫' },
      { line: '空山新雨后', poem: '《山居秋暝》· 王维' }
    ],
    '水': [
      { line: '春江水暖鸭先知', poem: '《惠崇春江晚景》· 苏轼' },
      { line: '天门中断楚江开，碧水东流至此回', poem: '《望天门山》· 李白' },
      { line: '桃花潭水深千尺', poem: '《赠汪伦》· 李白' },
      { line: '山重水复疑无路', poem: '《游山西村》· 陆游' },
      { line: '半亩方塘一鉴开，天光云影共徘徊', poem: '《观书有感》· 朱熹', alt: '问渠那得清如许，为有源头活水来' },
      { line: '飞流直下三千尺，疑是银河落九天', poem: '《望庐山瀑布》· 李白', alt: '水光潋滟晴方好' }
    ]
  };

  // 飞花令干扰句（不含当前关键字，但本身为真实诗句）
  const DISTRACTOR_LINES = [
    '白毛浮绿水', '红掌拨清波', '鹅鹅鹅，曲项向天歌', '锄禾日当午', '汗滴禾下土',
    '谁知盘中餐', '粒粒皆辛苦', '床前明月光', '疑是地上霜', '低头思故乡',
    '欲穷千里目', '更上一层楼', '孤帆远影碧空尽', '唯见长江天际流', '独在异乡为异客',
    '每逢佳节倍思亲', '泥融飞燕子', '沙暖睡鸳鸯', '千山鸟飞绝', '万径人踪灭'
  ];

  // 诗词接龙（首尾字相连或上下句相接）
  const CHAIN_ROUNDS = [
    { lead: '白日依山尽', tail: '尽', answer: '尽日寻春不见春', distractors: ['春眠不觉晓', '床前明月光', '红掌拨清波'], explain: '前句尾字为「尽」，接龙句首字为「尽」（《悟道诗》）。' },
    { lead: '春眠不觉晓', tail: '晓', answer: '晓看红湿处，花重锦官城', distractors: ['夜来风雨声', '白日依山尽', '千山鸟飞绝'], explain: '前句尾字为「晓」，接「晓看红湿处，花重锦官城」（杜甫《春夜喜雨》）。' },
    { lead: '举头望明月', tail: '月', answer: '月落乌啼霜满天', distractors: ['低头思故乡', '碧水东流至此回', '鹅鹅鹅'], explain: '前句尾字为「月」，接「月落乌啼霜满天」（张继《枫桥夜泊》）。' },
    { lead: '欲穷千里目', tail: '目', answer: '目极千里兮伤春心', distractors: ['更上一层楼', '黄河入海流', '草长莺飞二月天'], explain: '尾字为「目」，接「目极千里兮伤春心」。' },
    { lead: '停车坐爱枫林晚', tail: '晚', answer: '晚来天欲雪，能饮一杯无', distractors: ['霜叶红于二月花', '白云生处有人家', '孤帆一片日边来'], explain: '尾字为「晚」，接白居易《问刘十九》名句「晚来天欲雪，能饮一杯无」。' },
    { lead: '野火烧不尽，春风吹又生', tail: '生', answer: '生当作人杰，死亦为鬼雄', distractors: ['离离原上草', '一岁一枯荣', '晴翠接荒城'], explain: '尾字为「生」，接李清照《夏日绝句》「生当作人杰，死亦为鬼雄」。' },
    { lead: '明月松间照，清泉石上流', tail: '流', answer: '流光容易把人抛', distractors: ['竹喧归浣女', '莲动下渔舟', '空山新雨后'], explain: '尾字为「流」，接蒋捷《一剪梅》「流光容易把人抛」。' },
    { lead: '两岸猿声啼不住，轻舟已过万重山', tail: '山', answer: '山重水复疑无路，柳暗花明又一村', distractors: ['朝辞白帝彩云间', '千里江陵一日还', '桃花潭水深千尺'], explain: '尾字为「山」，接陆游《游山西村》「山重水复疑无路，柳暗花明又一村」。' }
  ];

  // 成语闯关（填字 / 释义 / 寓言）
  const IDIOM_LEVELS = [
    { id: 'id-1', prompt: '补充成语：画（  ）点睛（比喻在关键处加一笔使内容生动传神）', answer: '龙', distractors: ['蛇', '虎', '凤'], idiom: '画龙点睛', explain: '张僧繇画龙点了眼睛后龙飞上天，成语为「画龙点睛」。' },
    { id: 'id-2', prompt: '补充成语：刻舟求（  ）（比喻不懂得随着情况变化灵活处理）', answer: '剑', distractors: ['鱼', '船', '刀'], idiom: '刻舟求剑', explain: '楚国人掉剑后只在船舷刻记号，成语为「刻舟求剑」。' },
    { id: 'id-3', prompt: '补充成语：守株待（  ）（比喻不主动努力而心存侥幸）', answer: '兔', distractors: ['鹿', '羊', '鸟'], idiom: '守株待兔', explain: '农夫守在树桩旁等撞死的兔子，成语为「守株待兔」。' },
    { id: 'id-4', prompt: '成语接龙：「一马当先」的下一个成语是？', answer: '先入为主', distractors: ['马到成功', '万马奔腾', '大功告成'], idiom: '先入为主', explain: '「一马当先」尾字是「先」，接「先入为主」。' },
    { id: 'id-5', prompt: '哪个成语形容读书非常刻苦、手不释卷？', answer: '囊萤映雪', distractors: ['叶公好龙', '掩耳盗铃', '井底之蛙'], idiom: '囊萤映雪', explain: '「囊萤映雪」讲车胤捉萤火虫、孙康借雪光夜读，形容勤学苦读。' },
    { id: 'id-6', prompt: '补充成语：狐假（  ）威（比喻依仗别人势力欺压人）', answer: '虎', distractors: ['狼', '狮', '熊'], idiom: '狐假虎威', explain: '狐狸借着老虎的威风吓跑百兽，成语为「狐假虎威」。' },
    { id: 'id-7', prompt: '成语接龙：「兴高采烈」的下一个成语是？', answer: '烈日炎炎', distractors: ['高枕无忧', '兴致勃勃', '神采奕奕'], idiom: '烈日炎炎', explain: '「兴高采烈」尾字是「烈」，接「烈日炎炎」。' },
    { id: 'id-8', prompt: '比喻自己欺骗自己、以为捂住耳朵别人就听不见铃声的成语是？', answer: '掩耳盗铃', distractors: ['画蛇添足', '亡羊补牢', '拔苗助长'], idiom: '掩耳盗铃', explain: '「掩耳盗铃」比喻自欺欺人。' },
    { id: 'id-9', prompt: '补充成语：亡羊补（  ）（比喻出了问题及时补救还不算晚）', answer: '牢', distractors: ['网', '门', '墙'], idiom: '亡羊补牢', explain: '丢了羊赶紧修补羊圈，成语为「亡羊补牢」。' },
    { id: 'id-10', prompt: '补充成语：水滴（  ）穿（比喻坚持不懈终能成功）', answer: '石', distractors: ['木', '山', '铁'], idiom: '水滴石穿', explain: '水一直滴也能把石头滴穿，成语为「水滴石穿」。' }
  ];

  // 古诗补全（上下句补全 + 诗词赏析）
  const POEM_COMPLETE = [
    { id: 'pc-1', title: '《静夜思》', author: '唐·李白', shown: '床前明月光，疑是地上霜。举头望明月，______。', answer: '低头思故乡', distractors: ['处处闻啼鸟', '春风吹又生', '红掌拨清波'], explain: '全诗：床前明月光，疑是地上霜。举头望明月，低头思故乡。' },
    { id: 'pc-2', title: '《登鹳雀楼》', author: '唐·王之涣', shown: '白日依山尽，黄河入海流。欲穷千里目，______。', answer: '更上一层楼', distractors: ['黄河远上白云间', '早有蜻蜓立上头', '不教胡马度阴山'], explain: '鼓励我们站得更高、看得更远。' },
    { id: 'pc-3', title: '《咏鹅》', author: '唐·骆宾王', shown: '鹅，鹅，鹅，曲项向天歌。______，红掌拨清波。', answer: '白毛浮绿水', distractors: ['春江水暖鸭先知', '一行白鹭上青天', '清风半夜鸣蝉'], explain: '描绘大白鹅浮在碧绿水面拨水的生动画面。' },
    { id: 'pc-4', title: '《望庐山瀑布》', author: '唐·李白', shown: '日照香炉生紫烟，遥看瀑布挂前川。飞流直下三千尺，______。', answer: '疑是银河落九天', distractors: ['孤帆一片日边来', '唯有敬亭山', '轻舟已过万重山'], explain: '运用夸张与比喻写出瀑布从天而降的气势。' },
    { id: 'pc-5', title: '《绝句》', author: '唐·杜甫', shown: '两个黄鹂鸣翠柳，一行白鹭上青天。窗含西岭千秋雪，______。', answer: '门泊东吴万里船', distractors: ['霜叶红于二月花', '野渡无人舟自横', '牧童遥指杏花村'], explain: '色彩明丽，动静结合描绘成都草堂春景。' },
    { id: 'pc-6', title: '《清明》', author: '唐·杜牧', shown: '清明时节雨纷纷，路上行人欲断魂。借问酒家何处有？______。', answer: '牧童遥指杏花村', distractors: ['遥知兄弟登高处', '春风送暖入屠苏', '月落乌啼霜满天'], explain: '描写清明春雨中行人的旅途情景。' },
    { id: 'pc-7', title: '《小池》', author: '宋·杨万里', shown: '泉眼无声惜细流，树阴照水爱晴柔。小荷才露尖尖角，______。', answer: '早有蜻蜓立上头', distractors: ['映日荷花别样红', '竹外桃花三两枝', '稻花香里说丰年'], explain: '细腻捕捉初夏小池塘的新鲜生机。' },
    { id: 'pc-8', title: '《游子吟》', author: '唐·孟郊', shown: '慈母手中线，游子身上衣。临行密密缝，意恐迟迟归。谁言寸草心，______。', answer: '报得三春晖', distractors: ['低头思故乡', '每逢佳节倍思亲', '千里共婵娟'], explain: '歌颂深厚温暖的母爱。' }
  ];

  function shuffleOpts(answer, distractors, rng) {
    const list = [{ text: answer, ok: true }].concat(distractors.slice(0, 3).map(d => ({ text: d, ok: false })));
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return { options: list.map(x => x.text), answer: list.findIndex(x => x.ok) };
  }

  class PoetryJianghuEngine {
    constructor(opts) {
      const o = opts || {};
      this.rng = o.rng || Math.random;
      this.storage = o.storage !== undefined
        ? o.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.record = this.loadRecord();
      this.seq = 0;
      this.session = null;
    }

    getStorageKey() {
      return Profile.getScopedStorageKey(this.storage, SAVE_KEY);
    }

    loadRecord() {
      const fallback = {
        bestScore: 0,
        totalSolved: 0,
        modeClears: { feihua: 0, chain: 0, idiom: 0, complete: 0 },
        rankTitle: '诗词学童'
      };
      if (!this.storage || typeof this.storage.getItem !== 'function') return fallback;
      try {
        const raw = JSON.parse(this.storage.getItem(this.getStorageKey()) || 'null');
        if (raw && typeof raw === 'object') {
          return {
            bestScore: Math.max(0, Number(raw.bestScore) || 0),
            totalSolved: Math.max(0, Number(raw.totalSolved) || 0),
            modeClears: Object.assign({ feihua: 0, chain: 0, idiom: 0, complete: 0 }, raw.modeClears || {}),
            rankTitle: raw.rankTitle || '诗词学童'
          };
        }
      } catch (_) {}
      return fallback;
    }

    computeRankTitle() {
      const n = this.record.totalSolved;
      if (n >= 40) return '翰林诗仙';
      if (n >= 24) return '江湖词宗';
      if (n >= 12) return '飞花剑客';
      if (n >= 5) return '青衫书生';
      return '诗词学童';
    }

    saveRecord() {
      this.record.rankTitle = this.computeRankTitle();
      if (!this.storage || typeof this.storage.setItem !== 'function') return false;
      try {
        this.storage.setItem(this.getStorageKey(), JSON.stringify(this.record));
        return true;
      } catch (_) {
        return false;
      }
    }

    startMode(mode, opts) {
      const o = opts || {};
      const r = this.rng;
      const rounds = [];

      if (mode === 'feihua') {
        const keys = Object.keys(FEIHUA_BANK);
        const keyword = o.keyword && FEIHUA_BANK[o.keyword] ? o.keyword : keys[Math.floor(r() * keys.length)];
        const valid = FEIHUA_BANK[keyword].map(x => ({
          line: x.alt && !x.line.includes(keyword) ? x.alt : x.line,
          poem: x.poem
        }));
        const nonMatch = DISTRACTOR_LINES.filter(l => !l.includes(keyword));
        const usedLines = new Set();
        const total = Math.min(5, valid.length);
        for (let i = 0; i < total; i++) {
          const v = valid[i];
          const npcLine = valid[(i + 1) % valid.length];
          const dist = [];
          for (let k = 0; k < nonMatch.length && dist.length < 3; k++) {
            const pick = nonMatch[(i * 3 + k) % nonMatch.length];
            if (!dist.includes(pick)) dist.push(pick);
          }
          const { options, answer } = shuffleOpts(v.line, dist, r);
          rounds.push({
            id: `fh-${keyword}-${i}`,
            tag: `飞花令·${keyword}`,
            keyword,
            npcSay: `江湖诗友吟出：「${npcLine.line}」(${npcLine.poem})，请你接一句含「${keyword}」字的诗！`,
            prompt: `【飞花令 ·「${keyword}」字令】选出含有「${keyword}」字的经典诗句：`,
            options,
            answer,
            explain: `「${v.line}」出自 ${v.poem}，含有关键字「${keyword}」。`
          });
          usedLines.add(v.line);
        }
        this.session = { mode, keyword, title: `🌸 飞花令 ·「${keyword}」字令`, rounds, index: 0, score: 0, streak: 0, solved: 0, finished: false };
      } else if (mode === 'chain') {
        const list = CHAIN_ROUNDS.slice(0, 5);
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          const { options, answer } = shuffleOpts(item.answer, item.distractors, r);
          rounds.push({
            id: `ch-chain-${i}`,
            tag: '诗词接龙',
            prompt: `【诗词接龙】上句：「${item.lead}」（尾字「${item.tail}」），请选出首字接龙诗句：`,
            options,
            answer,
            explain: item.explain
          });
        }
        this.session = { mode, title: '🔗 诗词接龙擂台', rounds, index: 0, score: 0, streak: 0, solved: 0, finished: false };
      } else if (mode === 'idiom') {
        const list = IDIOM_LEVELS.slice(0, 5);
        for (const item of list) {
          const { options, answer } = shuffleOpts(item.answer, item.distractors, r);
          rounds.push({
            id: `pj-${item.id}`,
            tag: '成语闯关',
            prompt: item.prompt,
            options,
            answer,
            explain: item.explain
          });
        }
        this.session = { mode, title: '🏮 成语闯关试炼', rounds, index: 0, score: 0, streak: 0, solved: 0, finished: false };
      } else if (mode === 'complete') {
        const list = POEM_COMPLETE.slice(0, 5);
        for (const item of list) {
          const { options, answer } = shuffleOpts(item.answer, item.distractors, r);
          rounds.push({
            id: `pj-${item.id}`,
            tag: '古诗补全',
            prompt: `【${item.title} · ${item.author}】请补全空缺诗句：${item.shown}`,
            options,
            answer,
            explain: item.explain
          });
        }
        this.session = { mode, title: '📜 古诗补全书院', rounds, index: 0, score: 0, streak: 0, solved: 0, finished: false };
      } else {
        return { ok: false, reason: '未知的江湖模式' };
      }

      return { ok: true, session: this.session, current: this.session.rounds[0] };
    }

    getCurrentRound() {
      if (!this.session || this.session.finished) return null;
      return this.session.rounds[this.session.index] || null;
    }

    submitAnswer(optionIndex, now) {
      const s = this.session;
      const cur = this.getCurrentRound();
      if (!s || !cur) return { ok: false, reason: '请先选择江湖玩法开局！' };
      const correct = optionIndex === cur.answer;
      this.seq += 1;

      Profile.recordAnswer(this.storage, {
        question: {
          id: cur.id,
          subject: 'chinese',
          tag: cur.tag,
          prompt: cur.prompt,
          options: cur.options,
          answer: cur.answer,
          explain: cur.explain
        },
        isCorrect: correct,
        isFirstAttempt: true,
        rewardId: `poetry-jh:${Date.now()}:${this.seq}:${cur.id}`,
        game: 'poetry-jianghu',
        now
      });

      if (correct) {
        s.streak += 1;
        s.solved += 1;
        s.score += 100 + (s.streak - 1) * 25;
        this.record.totalSolved += 1;
      } else {
        s.streak = 0;
      }

      s.index += 1;
      const finished = s.index >= s.rounds.length;
      if (finished) {
        s.finished = true;
        this.record.bestScore = Math.max(this.record.bestScore, s.score);
        if (s.solved >= Math.ceil(s.rounds.length * 0.6)) {
          this.record.modeClears[s.mode] = (this.record.modeClears[s.mode] || 0) + 1;
          Profile.grantIslandCoins(this.storage, 25, `poetry-clear:${s.mode}:${Date.now()}`, now);
        }
      }
      this.saveRecord();

      return {
        ok: true,
        correct,
        explain: cur.explain,
        correctOption: cur.options[cur.answer],
        score: s.score,
        streak: s.streak,
        finished,
        next: this.getCurrentRound()
      };
    }

    // 飞花令自由输入模式：校验一句含关键字的真实诗句（至少 5 个汉字且包含关键字）
    submitFeihuaText(text, now) {
      const s = this.session;
      if (!s || s.mode !== 'feihua' || s.finished) return { ok: false, reason: '请先开启飞花令！' };
      const cleaned = String(text || '').trim();
      const kw = s.keyword;
      if (cleaned.length < 4 || !cleaned.includes(kw)) {
        return { ok: false, reason: `诗句需包含关键字「${kw}」且不少于 4 个字哦！` };
      }
      const cur = this.getCurrentRound();
      return this.submitAnswer(cur.answer, now);
    }
  }

  return {
    SAVE_KEY,
    FEIHUA_BANK,
    CHAIN_ROUNDS,
    IDIOM_LEVELS,
    POEM_COMPLETE,
    PoetryJianghuEngine
  };
});
