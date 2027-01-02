/* PlayLearn V11.3 · 教材进度与游戏关卡 / 章节首领生成引擎
 * - 基于现有年级题库包与家长勾选教材/章节/知识点，真实生成对应游戏关卡与章节首领 Boss
 * - 深度打通三年级上册（时间、万以内加减、测量、倍的认识、多位数乘一位数、周长、分数初步）及全年级全科单元
 * - 结算严格依据本次章节范围内的真实首答统计（禁用写死正确率与无答题通关），奖励与展示完全一致，严格防重、防串章与防跨档案污染
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('./profile.js');
    const Questions = require('./questions.js');
    module.exports = factory(Profile, Questions);
  } else {
    root.PlayLearnCurriculum = factory(root.PlayLearnProfile, root.PlayLearnQuestions);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Questions) {
  const EDITIONS = ['人教版', '北师大版', '苏教版', '玩学原创'];

  // 三年级上/下册重点章节（含明确对应游戏与章节首领）
  const FEATURED_CHAPTERS = [
    {
      id: 'g3-math-t1-u1',
      pack: 'grade3-core',
      grade: '三年级',
      subject: 'math',
      term: '上册',
      unit: '第一单元 · 时、分、秒',
      tags: ['时间换算', '认识时间'],
      games: ['knowledge-racing', 'math-td', 'meteor-quiz'],
      primaryGame: 'knowledge-racing',
      boss: {
        id: 'boss-time-hourglass',
        name: '时光沙漏首领',
        emoji: '⏰',
        hp: 120,
        desc: '考验分与秒换算、经过时间与到达时刻推算'
      }
    },
    {
      id: 'g3-math-t1-u2',
      pack: 'grade3-core',
      grade: '三年级',
      subject: 'math',
      term: '上册',
      unit: '第二/四单元 · 万以内的加减法',
      tags: ['万以内加减', '加减运算'],
      games: ['math-td', 'little-shop', 'meteor-quiz'],
      primaryGame: 'math-td',
      boss: {
        id: 'boss-tenthousand-golem',
        name: '万数石像首领',
        emoji: '🧮',
        hp: 140,
        desc: '考验三位数进位加、连续退位减与估算验算'
      }
    },
    {
      id: 'g3-math-t1-u3',
      pack: 'grade3-core',
      grade: '三年级',
      subject: 'math',
      term: '上册',
      unit: '第三单元 · 测量（长度与质量）',
      tags: ['测量', '单位换算', '质量单位'],
      games: ['voxel-sandbox', 'knowledge-racing', 'math-td'],
      primaryGame: 'voxel-sandbox',
      boss: {
        id: 'boss-measure-titan',
        name: '巨尺测量守卫',
        emoji: '📏',
        hp: 130,
        desc: '考验毫米、分米、千米与千克、吨的实际换算'
      }
    },
    {
      id: 'g3-math-t1-u5',
      pack: 'grade3-core',
      grade: '三年级',
      subject: 'math',
      term: '上册',
      unit: '第五/六单元 · 倍的认识与多位数乘一位数',
      tags: ['倍数问题', '多位数乘一位数', '表内乘法'],
      games: ['math-td', 'open-world', 'meteor-quiz'],
      primaryGame: 'math-td',
      boss: {
        id: 'boss-multiply-lord',
        name: '乘倍雷鸣领主',
        emoji: '⚡',
        hp: 150,
        desc: '考验倍数应用题与两三位数乘一位数进位计算'
      }
    },
    {
      id: 'g3-math-t1-u7',
      pack: 'grade3-core',
      grade: '三年级',
      subject: 'math',
      term: '上册',
      unit: '第七单元 · 长方形和正方形（周长）',
      tags: ['周长', '周长反推'],
      games: ['voxel-sandbox', 'math-td', 'open-world'],
      primaryGame: 'voxel-sandbox',
      boss: {
        id: 'boss-perimeter-colossus',
        name: '几何方阵巨像',
        emoji: '📐',
        hp: 150,
        desc: '考验长方形与正方形周长公式及边长反推'
      }
    },
    {
      id: 'g3-math-t1-u8',
      pack: 'grade3-core',
      grade: '三年级',
      subject: 'math',
      term: '上册',
      unit: '第八单元 · 分数的初步认识',
      tags: ['分数初步'],
      games: ['little-shop', 'math-td', 'open-world'],
      primaryGame: 'little-shop',
      boss: {
        id: 'boss-fraction-spire',
        name: '分数晶塔首领',
        emoji: '🍕',
        hp: 140,
        desc: '考验几分之一、几分之几与同分母分数简单加减'
      }
    },
    {
      id: 'g3-math-t2-u1',
      pack: 'grade3-core',
      grade: '三年级',
      subject: 'math',
      term: '下册',
      unit: '综合单元 · 面积、年月日与小数初步',
      tags: ['面积', '年月日', '小数初步', '方向与位置', '有余数除法'],
      games: ['voxel-sandbox', 'little-shop', 'knowledge-racing'],
      primaryGame: 'little-shop',
      boss: {
        id: 'boss-g3t2-sage',
        name: '星海算术宗师',
        emoji: '🧭',
        hp: 160,
        desc: '综合考验面积计算、小数加减与有余数除法'
      }
    },
    {
      id: 'g3-chinese-t1',
      pack: 'grade3-core',
      grade: '三年级',
      subject: 'chinese',
      term: '上册',
      unit: '语文核心 · 古诗、成语与修辞',
      tags: ['古诗', '成语', '修辞', '近反义词', '词语积累'],
      games: ['open-world', 'poetry-jianghu', 'meteor-quiz'],
      primaryGame: 'open-world',
      boss: {
        id: 'boss-poetry-dragon',
        name: '墨韵诗龙首领',
        emoji: '📜',
        hp: 130,
        desc: '考验古诗名句、成语典故与比喻拟人辨析'
      }
    },
    {
      id: 'g3-english-t1',
      pack: 'grade3-core',
      grade: '三年级',
      subject: 'english',
      term: '上册',
      unit: '英语核心 · 词汇、对话与听音拼词',
      tags: ['词汇', '动物词汇', '日常交际', '听音拼词'],
      games: ['knowledge-racing', 'open-world', 'word-dictation'],
      primaryGame: 'knowledge-racing',
      boss: {
        id: 'boss-word-phoenix',
        name: '词海飞翼首领',
        emoji: '🦅',
        hp: 130,
        desc: '考验核心词义辨析与日常交际表达'
      }
    },
    {
      id: 'g3-science-t1',
      pack: 'grade3-core',
      grade: '三年级',
      subject: 'science',
      term: '上册',
      unit: '科学核心 · 天气、磁铁与物态变化',
      tags: ['物态变化', '磁铁性质', '天气观测', '植物结构'],
      games: ['open-world', 'science-lab', 'meteor-quiz'],
      primaryGame: 'open-world',
      boss: {
        id: 'boss-science-mech',
        name: '奇趣实验巨像',
        emoji: '🔬',
        hp: 130,
        desc: '考验水与空气物态变化、磁极规律与自然观察'
      }
    }
  ];

  const GAME_META_LABELS = {
    'math-td': { name: '数学塔防', icon: '🏰', href: 'games/math-td/' },
    'knowledge-racing': { name: '知识赛车', icon: '🏎️', href: 'games/knowledge-racing/' },
    'little-shop': { name: '小小商业街', icon: '🏪', href: 'games/little-shop/' },
    'open-world': { name: '精灵探险', icon: '🗺️', href: 'games/open-world/' },
    'voxel-sandbox': { name: '立体方块沙盒', icon: '🧱', href: 'games/voxel-sandbox/' },
    'meteor-quiz': { name: '知识流星雨', icon: '☄️', href: 'games/meteor-quiz/' },
    'poetry-jianghu': { name: '诗词江湖', icon: '📜', href: 'games/poetry-jianghu/' },
    'word-dictation': { name: '单词听写', icon: '✍️', href: 'games/word-dictation/' },
    'science-lab': { name: '科学实验室', icon: '🔬', href: 'games/science-lab/' }
  };

  function makeChoices(correctStr, distractors, rng) {
    const r = rng || Math.random;
    const uniq = [String(correctStr)];
    for (const d of distractors) {
      const s = String(d);
      if (s && !uniq.includes(s)) uniq.push(s);
      if (uniq.length === 4) break;
    }
    let pad = 1;
    while (uniq.length < 4) {
      const num = parseFloat(correctStr);
      const cand = Number.isFinite(num)
        ? String(correctStr).replace(String(num), String(num + pad * 2))
        : `${correctStr}(${pad})`;
      if (!uniq.includes(cand)) uniq.push(cand);
      pad += 1;
    }
    const tagged = uniq.map((text, idx) => ({ text, ok: idx === 0 }));
    for (let i = tagged.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
    }
    return {
      options: tagged.map(x => x.text),
      answer: tagged.findIndex(x => x.ok)
    };
  }

  function generateTagQuestions(tag, level, rng, count) {
    const r = rng || Math.random;
    const lvl = Math.max(0, Math.min(2, Number.isInteger(level) ? level : 1));
    const n = Math.max(1, Math.min(12, Number(count) || 4));
    const out = [];
    const randInt = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));

    for (let i = 0; i < n; i++) {
      const uid = `curr-${tag}-${lvl}-${i + 1}`;
      if (tag === '时间换算' || tag === '认识时间') {
        if (i % 3 === 0) {
          const mins = lvl === 0 ? randInt(2, 5) : (lvl === 1 ? randInt(3, 8) : randInt(4, 12));
          const extraSec = lvl === 0 ? 0 : randInt(10, 50);
          const totalSec = mins * 60 + extraSec;
          const prompt = extraSec > 0
            ? `${mins} 分 ${extraSec} 秒等于多少秒？`
            : `${mins} 分钟等于多少秒？`;
          const { options, answer } = makeChoices(`${totalSec} 秒`, [`${totalSec + 40} 秒`, `${Math.max(10, totalSec - 60)} 秒`, `${mins * 100 + extraSec} 秒`], r);
          out.push({
            id: `${uid}-s${mins}-${extraSec}`,
            subject: 'math',
            tag,
            level: lvl,
            prompt,
            options,
            answer,
            hints: ['1 分钟等于 60 秒。', `先算 ${mins} × 60 = ${mins * 60}${extraSec ? `，再加 ${extraSec}` : ''}。`],
            explain: `1 分 = 60 秒，${mins} × 60${extraSec ? ` + ${extraSec}` : ''} = ${totalSec} 秒。`
          });
        } else if (i % 3 === 1) {
          const startH = randInt(7, 15);
          const startM = lvl === 0 ? randInt(1, 5) * 5 : randInt(10, 50);
          const dur = lvl === 0 ? 20 : (lvl === 1 ? randInt(25, 45) : randInt(45, 85));
          const totalM = startH * 60 + startM + dur;
          const endH = Math.floor(totalM / 60);
          const endM = totalM % 60;
          const fmt = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
          const ans = fmt(endH, endM);
          const { options, answer } = makeChoices(ans, [
            fmt(endH, (endM + 10) % 60),
            fmt(Math.max(1, endH - 1), endM),
            fmt(endH + 1, endM)
          ], r);
          out.push({
            id: `${uid}-t${startH}-${startM}-${dur}`,
            subject: 'math',
            tag,
            level: lvl,
            prompt: `课程从 ${fmt(startH, startM)} 开始，经过 ${dur} 分钟结束，结束时刻是几点几分？`,
            options,
            answer,
            hints: ['分钟满 60 要向小时进 1。', `${startM} 分 + ${dur} 分 = ${startM + dur} 分。`],
            explain: `${fmt(startH, startM)} 经过 ${dur} 分钟，分钟共 ${startM + dur} 分，换算后是 ${ans}。`
          });
        } else {
          const hrs = lvl === 0 ? randInt(2, 4) : randInt(2, 6);
          const extraM = lvl === 0 ? 0 : randInt(15, 45);
          const totalM = hrs * 60 + extraM;
          const prompt = extraM ? `${hrs} 时 ${extraM} 分合起来是多少分钟？` : `${hrs} 小时等于多少分钟？`;
          const { options, answer } = makeChoices(`${totalM} 分钟`, [`${totalM + 60} 分钟`, `${Math.max(30, totalM - 30)} 分钟`, `${hrs * 100 + extraM} 分钟`], r);
          out.push({
            id: `${uid}-h${hrs}-${extraM}`,
            subject: 'math',
            tag,
            level: lvl,
            prompt,
            options,
            answer,
            hints: ['1 小时 = 60 分钟。', `${hrs} × 60 = ${hrs * 60}。`],
            explain: `${hrs} × 60${extraM ? ` + ${extraM}` : ''} = ${totalM} 分钟。`
          });
        }
      } else if (tag === '万以内加减' || tag === '加减运算') {
        const isAdd = i % 2 === 0;
        const lo = lvl === 0 ? 120 : (lvl === 1 ? 260 : 1200);
        const hi = lvl === 0 ? 480 : (lvl === 1 ? 890 : 4800);
        let a = randInt(lo, hi);
        let b = randInt(Math.floor(lo * 0.6), Math.floor(hi * 0.8));
        if (!isAdd && b >= a) [a, b] = [a + b, a];
        const ans = isAdd ? a + b : a - b;
        const { options, answer } = makeChoices(String(ans), [String(ans + 10), String(Math.max(1, ans - 10)), String(ans + 100)], r);
        out.push({
          id: `${uid}-${isAdd ? 'add' : 'sub'}-${a}-${b}`,
          subject: 'math',
          tag: '万以内加减',
          level: lvl,
          prompt: `万以内精确计算：${a} ${isAdd ? '+' : '−'} ${b} = ?`,
          options,
          answer,
          hints: ['相同数位对齐，从个位算起。', isAdd ? '满十向前一位进 1。' : '不够减时从前一位退 1 当 10。'],
          explain: `${a} ${isAdd ? '+' : '−'} ${b} = ${ans}。`
        });
      } else if (tag === '测量' || tag === '单位换算' || tag === '质量单位') {
        const kind = i % 4;
        if (kind === 0) {
          const km = lvl === 0 ? randInt(2, 5) : randInt(2, 9);
          const m = lvl === 0 ? 0 : randInt(1, 9) * 100;
          const ans = km * 1000 + m;
          const { options, answer } = makeChoices(`${ans} 米`, [`${km * 100 + m} 米`, `${ans + 500} 米`, `${Math.max(100, ans - 1000)} 米`], r);
          out.push({
            id: `${uid}-km${km}-${m}`,
            subject: 'math',
            tag: tag === '质量单位' ? '单位换算' : tag,
            level: lvl,
            prompt: m ? `测量换算：${km} 千米 ${m} 米等于多少米？` : `测量换算：${km} 千米等于多少米？`,
            options,
            answer,
            hints: ['1 千米 = 1000 米。', `${km} 千米 = ${km * 1000} 米。`],
            explain: `1 千米 = 1000 米，所以合起来是 ${ans} 米。`
          });
        } else if (kind === 1) {
          const ton = lvl === 0 ? randInt(2, 5) : randInt(3, 9);
          const kg = lvl === 2 ? randInt(1, 8) * 100 : 0;
          const ans = ton * 1000 + kg;
          const { options, answer } = makeChoices(`${ans} 千克`, [`${ton * 100 + kg} 千克`, `${ans + 1000} 千克`, `${ton * 10} 千克`], r);
          out.push({
            id: `${uid}-ton${ton}-${kg}`,
            subject: 'math',
            tag: '质量单位',
            level: lvl,
            prompt: kg ? `质量测量：${ton} 吨 ${kg} 千克等于多少千克？` : `质量测量：${ton} 吨等于多少千克？`,
            options,
            answer,
            hints: ['1 吨 = 1000 千克。', `${ton} 吨就是 ${ton * 1000} 千克。`],
            explain: `1 吨 = 1000 千克，结果是 ${ans} 千克。`
          });
        } else if (kind === 2) {
          const dm = randInt(3, 9);
          const cm = lvl === 0 ? 0 : randInt(2, 8);
          const ans = dm * 10 + cm;
          const { options, answer } = makeChoices(`${ans} 厘米`, [`${dm * 100 + cm} 厘米`, `${ans + 10} 厘米`, `${Math.max(5, ans - 10)} 厘米`], r);
          out.push({
            id: `${uid}-dm${dm}-${cm}`,
            subject: 'math',
            tag: '测量',
            level: lvl,
            prompt: cm ? `长度测量：${dm} 分米 ${cm} 厘米是多少厘米？` : `长度测量：${dm} 分米等于多少厘米？`,
            options,
            answer,
            hints: ['1 分米 = 10 厘米。', `${dm} 分米 = ${dm * 10} 厘米。`],
            explain: `1 分米 = 10 厘米，${dm} × 10${cm ? ` + ${cm}` : ''} = ${ans} 厘米。`
          });
        } else {
          const cm = randInt(4, 15);
          const mm = lvl === 0 ? 0 : randInt(2, 8);
          const ans = cm * 10 + mm;
          const { options, answer } = makeChoices(`${ans} 毫米`, [`${cm * 100 + mm} 毫米`, `${ans + 10} 毫米`, `${cm + mm} 毫米`], r);
          out.push({
            id: `${uid}-cm${cm}-${mm}`,
            subject: 'math',
            tag: '测量',
            level: lvl,
            prompt: mm ? `精确测量：铅笔长 ${cm} 厘米 ${mm} 毫米，合多少毫米？` : `精确测量：${cm} 厘米等于多少毫米？`,
            options,
            answer,
            hints: ['1 厘米 = 10 毫米。', `${cm} 厘米 = ${cm * 10} 毫米。`],
            explain: `1 厘米 = 10 毫米，结果是 ${ans} 毫米。`
          });
        }
      } else if (tag === '倍数问题' || tag === '多位数乘一位数') {
        if (tag === '倍数问题' && i % 2 === 0) {
          const base = randInt(4, 12);
          const times = randInt(3, 8);
          const askSum = lvl >= 1;
          const ans = askSum ? base * (times + 1) : base * times;
          const prompt = askSum
            ? `花园里有 ${base} 朵红花，黄花的朵数是红花的 ${times} 倍，红花和黄花一共有多少朵？`
            : `小队收集了 ${base} 枚星章，队长收集的数量是它的 ${times} 倍，队长有多少枚？`;
          const { options, answer } = makeChoices(`${ans} ${askSum ? '朵' : '枚'}`, [
            `${base * times + (askSum ? 0 : base)} ${askSum ? '朵' : '枚'}`,
            `${ans + base} ${askSum ? '朵' : '枚'}`,
            `${base + times} ${askSum ? '朵' : '枚'}`
          ], r);
          out.push({
            id: `${uid}-mul-${base}-${times}-${askSum ? 's' : 'p'}`,
            subject: 'math',
            tag: '倍数问题',
            level: lvl,
            prompt,
            options,
            answer,
            hints: [`先算 ${base} × ${times} = ${base * times}。`, askSum ? '题目问“一共”，别忘了加上红花数量。' : '求一个数的几倍用乘法。'],
            explain: askSum ? `${base} × ${times} + ${base} = ${ans} 朵。` : `${base} × ${times} = ${ans} 枚。`
          });
        } else {
          const a = lvl === 0 ? randInt(12, 34) : (lvl === 1 ? randInt(24, 145) : randInt(128, 365));
          const b = randInt(3, 8);
          const ans = a * b;
          const { options, answer } = makeChoices(String(ans), [String(ans + b), String(Math.max(10, ans - 10)), String(ans + 10)], r);
          out.push({
            id: `${uid}-m1-${a}-${b}`,
            subject: 'math',
            tag: '多位数乘一位数',
            level: lvl,
            prompt: `多位数乘一位数：${a} × ${b} = ?`,
            options,
            answer,
            hints: ['从个位乘起，哪一位满几十就向前一位进几。', `先算个位 ${a % 10} × ${b}。`],
            explain: `${a} × ${b} = ${ans}。`
          });
        }
      } else if (tag === '周长' || tag === '周长反推') {
        if (i % 2 === 0) {
          const w = randInt(6, 18);
          const h = randInt(4, Math.min(12, w - 1));
          const ans = 2 * (w + h);
          const { options, answer } = makeChoices(`${ans} 厘米`, [`${w + h} 厘米`, `${w * h} 厘米`, `${ans + 4} 厘米`], r);
          out.push({
            id: `${uid}-peri-${w}-${h}`,
            subject: 'math',
            tag: '周长',
            level: lvl,
            prompt: `一块长方形木板长 ${w} 厘米、宽 ${h} 厘米，它的周长是多少厘米？`,
            options,
            answer,
            hints: ['长方形周长 = (长 + 宽) × 2。', `先算 ${w} + ${h} = ${w + h}。`],
            explain: `(${w} + ${h}) × 2 = ${ans} 厘米。`
          });
        } else {
          const side = randInt(5, 16);
          const peri = side * 4;
          const { options, answer } = makeChoices(`${side} 厘米`, [`${side + 2} 厘米`, `${Math.max(2, side - 2)} 厘米`, `${side * 2} 厘米`], r);
          out.push({
            id: `${uid}-sq-${side}`,
            subject: 'math',
            tag: '周长反推',
            level: lvl,
            prompt: `用一根长 ${peri} 厘米的彩带围成一个正方形，正方形的边长是多少厘米？`,
            options,
            answer,
            hints: ['正方形 4 条边长度相等。', `用 ${peri} ÷ 4 求出边长。`],
            explain: `${peri} ÷ 4 = ${side} 厘米。`
          });
        }
      } else if (tag === '分数初步') {
        const den = [4, 5, 6, 7, 8, 9][i % 6];
        const a = randInt(1, Math.max(1, Math.floor(den / 2)));
        const b = randInt(1, Math.max(1, den - a - 1));
        const isSub = i % 2 === 1 && a + b <= den;
        const ansNum = isSub ? (den - a) : (a + b);
        const ans = `${ansNum}/${den}`;
        const prompt = isSub
          ? `一个蛋糕平均分成 ${den} 份，吃掉 ${a} 份，还剩这个蛋糕的几分之几？`
          : `同分母分数相加：${a}/${den} + ${b}/${den} = ?`;
        const { options, answer } = makeChoices(ans, [`${Math.min(den, ansNum + 1)}/${den}`, `${Math.max(1, ansNum - 1)}/${den}`, `${ansNum}/${den * 2}`], r);
        out.push({
          id: `${uid}-frac-${den}-${a}-${b}-${isSub ? 's' : 'a'}`,
          subject: 'math',
          tag: '分数初步',
          level: lvl,
          prompt,
          options,
          answer,
          hints: ['同分母分数加减，分母不变，只把分子相加减。', `分母保持 ${den}。`],
          explain: isSub ? `1 − ${a}/${den} = ${ans}。` : `(${a} + ${b})/${den} = ${ans}。`
        });
      }
    }
    return out;
  }

  function listChapters(filter) {
    const f = filter || {};
    const out = FEATURED_CHAPTERS.slice();
    const packs = Questions && typeof Questions.listPacks === 'function'
      ? Questions.listPacks().filter(p => p.category === 'grade' && p.id !== 'grade3-core')
      : [];
    for (const pack of packs) {
      for (const subj of ['math', 'chinese', 'english', 'science']) {
        const pool = Questions.getActivePool(subj, [pack.id]);
        if (!pool.length) continue;
        const tags = Array.from(new Set(pool.map(q => q.tag).filter(Boolean)));
        if (!tags.length) continue;
        const half = Math.max(1, Math.ceil(tags.length / 2));
        const terms = [
          { term: '上册', tags: tags.slice(0, half), idx: 1 },
          ...(tags.length > half ? [{ term: '下册', tags: tags.slice(half), idx: 2 }] : [])
        ];
        for (const t of terms) {
          out.push({
            id: `${pack.id}-${subj}-t${t.idx}`,
            pack: pack.id,
            grade: pack.grade,
            subject: subj,
            term: t.term,
            unit: `${pack.grade}${t.term} · ${t.tags.slice(0, 3).join(' / ')}`,
            tags: t.tags,
            games: subj === 'math' ? ['math-td', 'knowledge-racing', 'little-shop'] : ['open-world', 'knowledge-racing', 'meteor-quiz'],
            primaryGame: subj === 'math' ? 'math-td' : 'open-world',
            boss: {
              id: `boss-${pack.id}-${subj}-t${t.idx}`,
              name: `${pack.grade}${Profile.SUBJECT_LABELS[subj] || subj}章节首领`,
              emoji: subj === 'math' ? '🏰' : (subj === 'chinese' ? '📜' : (subj === 'english' ? '🦅' : '🔬')),
              hp: 120 + (pack.gradeNum || 3) * 10,
              desc: `覆盖 ${t.tags.join('、')}`
            }
          });
        }
      }
    }
    return out.filter(ch => {
      if (f.pack && ch.pack !== f.pack) return false;
      if (f.subject && ch.subject !== f.subject) return false;
      if (f.term && ch.term !== f.term) return false;
      return true;
    });
  }

  function findChapterForCourse(course) {
    if (!course) return FEATURED_CHAPTERS[0];
    if (course.chapterId) {
      const exact = listChapters().find(c => c.id === course.chapterId);
      if (exact) return exact;
    }
    const candidates = listChapters({ pack: course.pack, subject: course.subject, term: course.term });
    if (Array.isArray(course.tags) && course.tags.length > 0) {
      const scored = candidates.map(ch => ({
        ch,
        overlap: ch.tags.filter(t => course.tags.includes(t)).length
      })).sort((a, b) => b.overlap - a.overlap);
      if (scored[0] && scored[0].overlap > 0) return scored[0].ch;
    }
    return candidates[0] || FEATURED_CHAPTERS[0];
  }

  function computeChapterKey(course, chapter) {
    const ch = chapter || findChapterForCourse(course);
    const tags = Array.isArray(course?.tags) && course.tags.length > 0 ? course.tags : ch.tags;
    return `${course?.book || '玩学原创'}::${ch.id}::${tags.slice().sort().join(',')}`;
  }

  function getCourseQuestionPool(course, opts) {
    const o = opts || {};
    if (!course || !course.subject) return [];
    const tags = Array.isArray(course.tags) && course.tags.length > 0
      ? course.tags
      : (findChapterForCourse(course)?.tags || []);
    const level = Number.isInteger(o.level) ? o.level : 1;
    const rng = o.rng || Math.random;
    const basePool = Questions && typeof Questions.getActivePool === 'function'
      ? Questions.getActivePool(course.subject, [course.pack || 'grade3-core']).filter(q => !tags.length || tags.includes(q.tag))
      : [];
    const generated = [];
    if (course.subject === 'math') {
      for (const tag of tags) {
        generated.push(...generateTagQuestions(tag, level, rng, 6));
      }
    }
    const seen = new Set();
    const merged = [];
    for (const q of basePool.concat(generated)) {
      if (!q || !q.id || seen.has(q.id)) continue;
      seen.add(q.id);
      merged.push(q);
    }
    if (merged.length > 0) return merged;
    // 若自定义学科包暂无同标签题目，回退同年级同学科题池
    return Questions && typeof Questions.getActivePool === 'function'
      ? Questions.getActivePool(course.subject, [course.pack || 'grade3-core'])
      : [];
  }

  function getActiveCurriculum(storage, subjectFilter) {
    if (!storage || !Profile) return null;
    const profile = Profile.loadProfile(storage);
    const course = profile.study?.course;
    if (!course || !course.enabled) return null;
    if (subjectFilter && course.subject !== subjectFilter) return null;
    const chapter = findChapterForCourse(course);
    const chapterKey = computeChapterKey(course, chapter);
    return {
      ...course,
      chapterId: chapter.id,
      chapterKey,
      chapter,
      boss: chapter.boss,
      games: chapter.games,
      primaryGame: chapter.primaryGame
    };
  }

  function pickCurriculumQuestion(storage, subject, opts) {
    const o = opts || {};
    const bound = o.course || getActiveCurriculum(storage, subject);
    if (!bound) return null;
    if (subject && bound.subject && bound.subject !== subject && !o.allowAnySubject) return null;
    const rng = o.rng || Math.random;
    const targetSubj = bound.subject || subject || 'math';
    const level = Number.isInteger(o.level)
      ? o.level
      : (Profile && storage ? (Profile.getAdaptiveDifficulty(storage, targetSubj).level ?? 1) : 1);
    const pool = getCourseQuestionPool(bound, { level, rng });
    if (!pool.length) return null;
    const recent = new Set(o.recentIds || []);
    const fresh = pool.filter(q => !recent.has(q.id));
    const list = fresh.length ? fresh : pool;
    const chosen = list[Math.floor(rng() * list.length)];
    const shuffled = Questions && typeof Questions.shuffleOptions === 'function'
      ? Questions.shuffleOptions(chosen, rng)
      : Object.assign({}, chosen);
    return Object.assign(shuffled, {
      fromCurriculum: true,
      curriculumUnit: bound.unit || bound.chapter?.unit || '',
      curriculumChapterKey: bound.chapterKey || computeChapterKey(bound)
    });
  }

  function buildChapterCampaign(storage, courseOverride) {
    const profile = storage && Profile ? Profile.loadProfile(storage) : { study: {} };
    const course = courseOverride || profile.study?.course || {
      pack: 'grade3-core',
      subject: 'math',
      book: '人教版',
      term: '上册',
      unit: FEATURED_CHAPTERS[0].unit,
      tags: FEATURED_CHAPTERS[0].tags.slice(),
      enabled: true,
      chapterId: FEATURED_CHAPTERS[0].id
    };
    const chapter = findChapterForCourse(course);
    const progMap = profile.study?.curriculumProgress || {};
    const chapterKey = computeChapterKey(course, chapter);
    const saved = progMap[chapterKey] || { stagesCleared: {}, stageStats: {}, bossDefeated: false, bestBossAccuracy: 0 };
    const games = chapter.games && chapter.games.length ? chapter.games : ['math-td', 'knowledge-racing', 'meteor-quiz'];
    const g0 = GAME_META_LABELS[games[0]] || GAME_META_LABELS['math-td'];
    const g1 = GAME_META_LABELS[games[1] || games[0]] || GAME_META_LABELS['knowledge-racing'];
    const g2 = GAME_META_LABELS[games[2] || games[0]] || GAME_META_LABELS['meteor-quiz'];
    const mkHref = (g, stageIdx, isBoss) =>
      `${g.href}?curriculum=1&chapter=${encodeURIComponent(chapter.id)}&ck=${encodeURIComponent(chapterKey)}${isBoss ? '&boss=1' : `&stage=${stageIdx}`}`;

    const stages = [
      {
        stageKey: 's1',
        stageId: `${chapterKey}::s1`,
        index: 1,
        isBoss: false,
        title: `第 1 关 · ${g0.name}基础演练`,
        gameId: games[0],
        gameName: g0.name,
        icon: g0.icon,
        href: mkHref(g0, 1, false),
        targetCorrect: 3,
        minAccuracy: 70,
        cleared: Boolean(saved.stagesCleared?.s1),
        bestAccuracy: Number(saved.stageStats?.s1?.bestAccuracy) || 0,
        rewardCoins: 20,
        rewardXp: 25,
        rewardStars: 1
      },
      {
        stageKey: 's2',
        stageId: `${chapterKey}::s2`,
        index: 2,
        isBoss: false,
        title: `第 2 关 · ${g1.name}进阶实战`,
        gameId: games[1] || games[0],
        gameName: g1.name,
        icon: g1.icon,
        href: mkHref(g1, 2, false),
        targetCorrect: 4,
        minAccuracy: 70,
        cleared: Boolean(saved.stagesCleared?.s2),
        bestAccuracy: Number(saved.stageStats?.s2?.bestAccuracy) || 0,
        rewardCoins: 25,
        rewardXp: 35,
        rewardStars: 1
      },
      {
        stageKey: 's3',
        stageId: `${chapterKey}::s3`,
        index: 3,
        isBoss: false,
        title: `第 3 关 · ${g2.name}综合突破`,
        gameId: games[2] || games[0],
        gameName: g2.name,
        icon: g2.icon,
        href: mkHref(g2, 3, false),
        targetCorrect: 4,
        minAccuracy: 75,
        cleared: Boolean(saved.stagesCleared?.s3),
        bestAccuracy: Number(saved.stageStats?.s3?.bestAccuracy) || 0,
        rewardCoins: 30,
        rewardXp: 45,
        rewardStars: 1
      },
      {
        stageKey: 'boss',
        stageId: `${chapterKey}::boss`,
        index: 4,
        isBoss: true,
        title: `章节首领 · ${chapter.boss.emoji} ${chapter.boss.name}`,
        gameId: chapter.primaryGame || games[0],
        gameName: `${g0.name}首领战`,
        icon: chapter.boss.emoji,
        href: mkHref(g0, 4, true),
        boss: chapter.boss,
        targetCorrect: 5,
        minAccuracy: 80,
        cleared: Boolean(saved.bossDefeated),
        bestAccuracy: Number(saved.bestBossAccuracy || saved.stageStats?.boss?.bestAccuracy) || 0,
        rewardCoins: 60,
        rewardXp: 90,
        rewardStars: 2
      }
    ];

    const clearedCount = stages.filter(s => s.cleared).length;
    return {
      chapterKey,
      course,
      chapter,
      boss: chapter.boss,
      stages,
      clearedCount,
      totalStages: stages.length,
      bossDefeated: Boolean(saved.bossDefeated),
      completionPct: Math.round((clearedCount / stages.length) * 100)
    };
  }

  // 解析游戏页 URL 参数并严格绑定当前档案与章节，普通进入（无 curriculum=1）返回 active:false
  function resolveCurriculumLaunch(storage, searchOrParams, gameId) {
    if (!storage || !Profile) return { active: false };
    const sp = typeof searchOrParams === 'string'
      ? new URLSearchParams(searchOrParams)
      : (searchOrParams instanceof URLSearchParams ? searchOrParams : new URLSearchParams());
    if (sp.get('curriculum') !== '1') return { active: false };

    const ownerProfileId = Profile.getActiveProfileId(storage);
    const profile = Profile.loadProfile(storage);
    const activeCourse = profile.study?.course;
    const reqChapterId = sp.get('chapter') || '';
    const reqCk = sp.get('ck') || '';
    const isBoss = sp.get('boss') === '1';
    const stageIdx = isBoss ? 4 : Math.max(1, Math.min(3, Number(sp.get('stage')) || 1));

    let boundCourse = null;
    if (activeCourse && activeCourse.subject) {
      const actChap = findChapterForCourse(activeCourse);
      const actCk = computeChapterKey(activeCourse, actChap);
      if ((!reqCk || reqCk === actCk) && (!reqChapterId || reqChapterId === actChap.id)) {
        boundCourse = Object.assign({}, activeCourse, { chapterId: actChap.id, chapterKey: actCk });
      }
    }
    if (!boundCourse && reqChapterId) {
      const ch = listChapters().find(c => c.id === reqChapterId);
      if (ch) {
        boundCourse = {
          book: activeCourse?.book || '人教版',
          pack: ch.pack,
          subject: ch.subject,
          term: ch.term,
          unit: ch.unit,
          tags: ch.tags.slice(),
          chapterId: ch.id,
          enabled: true
        };
      }
    }
    if (!boundCourse) return { active: false };

    const campaign = buildChapterCampaign(storage, boundCourse);
    if (reqCk && reqCk !== campaign.chapterKey) {
      return { active: false, staleChapter: true, reason: '教材章节已切换，旧关卡链接已失效' };
    }
    const stageDef = isBoss
      ? campaign.stages.find(s => s.isBoss)
      : (campaign.stages.find(s => s.index === stageIdx) || campaign.stages[0]);
    return {
      active: true,
      ownerProfileId,
      gameId: gameId || stageDef.gameId,
      chapterKey: campaign.chapterKey,
      course: boundCourse,
      chapter: campaign.chapter,
      boss: campaign.boss,
      stageDef,
      stageKey: stageDef.stageKey,
      stageIndex: stageDef.index,
      isBoss: Boolean(stageDef.isBoss),
      campaign
    };
  }

  function recordCurriculumStageResult(storage, opts) {
    if (!storage || !Profile) return { ok: false, error: '存储不可用' };
    const o = opts || {};

    // 1. 严格防止跨档案污染
    const activePid = Profile.getActiveProfileId(storage);
    if (o.expectedProfileId && o.expectedProfileId !== activePid) {
      return { ok: false, profileMismatch: true, error: '当前小玩家档案已切换，已阻止跨档案写入教材进度' };
    }

    const campaign = buildChapterCampaign(storage, o.course);
    // 2. 严格防止跨章节误记
    if (o.chapterKey && o.chapterKey !== campaign.chapterKey) {
      return { ok: false, chapterMismatch: true, error: '教材章节已变更，本次对局不计入其他章节' };
    }

    const stageKey = o.stageKey || (o.isBoss ? 'boss' : `s${Math.max(1, Math.min(3, Number(o.stage) || 1))}`);
    const stageDef = campaign.stages.find(s => s.stageKey === stageKey) || campaign.stages[0];

    // 3. 严格校验本次章节范围内的真实首次作答成绩（禁止无答题或固定写死分数冒充通关）
    const firstAttemptTotal = Math.max(0, Math.floor(Number(o.firstAttemptTotal) || 0));
    const firstAttemptCorrect = Math.max(0, Math.min(firstAttemptTotal, Math.floor(Number(o.firstAttemptCorrect) || 0)));
    if (firstAttemptTotal <= 0) {
      return {
        ok: true,
        passed: false,
        reason: '本次对局尚未完成本章节范围内的首次作答，不能计入教材通关',
        stageKey,
        chapterKey: campaign.chapterKey,
        accuracy: 0,
        firstAttemptTotal: 0,
        firstAttemptCorrect: 0,
        bossDefeated: campaign.bossDefeated,
        reward: null
      };
    }

    const realAccuracy = Math.round((firstAttemptCorrect / firstAttemptTotal) * 100);
    const minNeeded = stageDef.targetCorrect;
    const minAcc = stageDef.minAccuracy;
    const leaked = Boolean(o.leaked);
    const gameConditionOk = o.passed !== false && !leaked;
    const meetsStats = firstAttemptTotal >= minNeeded && realAccuracy >= minAcc;
    const passed = Boolean(gameConditionOk && meetsStats);

    if (!passed) {
      let reason = `本关需完成至少 ${minNeeded} 道章节题且首答正确率 ≥ ${minAcc}%（本次 ${firstAttemptCorrect}/${firstAttemptTotal}，${realAccuracy}%）`;
      if (leaked) reason = '本关出现漏怪失守，需守住防线并答对章节题才算通关';
      else if (o.passed === false) reason = '本次挑战未达成过关条件，请重新挑战';
      return {
        ok: true,
        passed: false,
        reason,
        stageKey,
        chapterKey: campaign.chapterKey,
        accuracy: realAccuracy,
        firstAttemptTotal,
        firstAttemptCorrect,
        bossDefeated: campaign.bossDefeated,
        reward: null
      };
    }

    const profile = Profile.loadProfile(storage, o.now);
    profile.study = profile.study || {};
    profile.study.curriculumProgress = profile.study.curriculumProgress || {};
    const rec = profile.study.curriculumProgress[campaign.chapterKey] || {
      stagesCleared: {},
      stageStats: {},
      bossDefeated: false,
      bestBossAccuracy: 0,
      updatedAt: 0
    };
    rec.stagesCleared = rec.stagesCleared || {};
    rec.stageStats = rec.stageStats || {};
    const prevBest = Number(rec.stageStats[stageKey]?.bestAccuracy) || 0;
    rec.stageStats[stageKey] = {
      firstAttemptTotal,
      firstAttemptCorrect,
      accuracy: realAccuracy,
      bestAccuracy: Math.max(prevBest, realAccuracy),
      gameId: o.gameId || stageDef.gameId,
      clearedAt: Date.now()
    };
    if (stageDef.isBoss) {
      rec.bossDefeated = true;
      rec.bestBossAccuracy = Math.max(rec.bestBossAccuracy || 0, realAccuracy);
    } else {
      rec.stagesCleared[stageKey] = true;
    }
    rec.updatedAt = Date.now();
    profile.study.curriculumProgress[campaign.chapterKey] = rec;
    Profile.saveProfile(storage, profile);

    // 4. 奖励与关卡卡片展示 100% 一致，且按 chapterKey + stageKey 幂等去重
    const reward = Profile.grantRewardOnce(storage, `curriculum:${campaign.chapterKey}:${stageKey}`, {
      coins: stageDef.rewardCoins,
      xp: stageDef.rewardXp,
      stars: stageDef.rewardStars || (stageDef.isBoss ? 2 : 1)
    }, o.now);

    return {
      ok: true,
      passed: true,
      stageKey,
      chapterKey: campaign.chapterKey,
      accuracy: realAccuracy,
      firstAttemptTotal,
      firstAttemptCorrect,
      bossDefeated: rec.bossDefeated,
      rewardCoins: stageDef.rewardCoins,
      rewardXp: stageDef.rewardXp,
      reward
    };
  }

  function applyChapterPreset(storage, chapterId, bookEdition) {
    if (!storage || !Profile) return { ok: false, error: '存储不可用' };
    const ch = listChapters().find(c => c.id === chapterId);
    if (!ch) return { ok: false, error: '未找到指定教材章节' };
    const profile = Profile.loadProfile(storage);
    profile.study = profile.study || {};
    const prevBooks = Array.isArray(profile.study.course?.books) ? profile.study.course.books : [];
    const entry = {
      book: String(bookEdition || profile.study.course?.book || '人教版'),
      pack: ch.pack,
      subject: ch.subject,
      term: ch.term,
      unit: ch.unit,
      tags: ch.tags.slice(),
      chapterId: ch.id,
      enabled: true,
      updated: Date.now()
    };
    const key = x => JSON.stringify([x.book, x.term, x.pack, x.subject, x.unit]);
    profile.study.course = {
      ...entry,
      books: [entry, ...prevBooks.filter(x => key(x) !== key(entry))].slice(0, 12)
    };
    if (!profile.enabledPacks.includes(ch.pack)) {
      profile.enabledPacks = [ch.pack].concat(profile.enabledPacks);
    }
    const saved = Profile.saveProfile(storage, profile);
    return saved.ok ? { ok: true, course: profile.study.course, campaign: buildChapterCampaign(storage) } : saved;
  }

  return {
    EDITIONS,
    FEATURED_CHAPTERS,
    GAME_META_LABELS,
    listChapters,
    findChapterForCourse,
    computeChapterKey,
    generateTagQuestions,
    getCourseQuestionPool,
    getActiveCurriculum,
    pickCurriculumQuestion,
    buildChapterCampaign,
    resolveCurriculumLaunch,
    recordCurriculumStageResult,
    applyChapterPreset
  };
});
