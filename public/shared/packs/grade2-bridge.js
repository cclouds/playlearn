/* PlayLearn 题库包 · 二年级衔接包（语数英科 16 题） */
(function (root, factory) {
  const pack = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = pack;
  } else if (root.PlayLearnQuestions && typeof root.PlayLearnQuestions.registerPack === 'function') {
    root.PlayLearnQuestions.registerPack(pack);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  return {
    id: 'grade2-bridge',
    name: '二年级衔接包',
    category: 'grade',
    grade: '二年级',
    gradeNum: 2,
    desc: '经典古诗、表内乘除、基础英语词汇与自然常识，适合低龄或基础巩固。',
    defaultEnabled: false,
    questions: [
      {
        id: 'g2-ch-1', subject: 'chinese', tag: '古诗', level: 0,
        prompt: '《静夜思》中“举头望明月”的下一句是什么？',
        options: ['低头思故乡', '疑是地上霜', '处处闻啼鸟', '红掌拨清波'],
        answer: 0,
        explain: '李白《静夜思》：举头望明月，低头思故乡。',
        hints: ['抬头看月亮后，诗人低下了头。', '表达了对家乡的思念。']
      },
      {
        id: 'g2-ch-2', subject: 'chinese', tag: '古诗', level: 0,
        prompt: '“白日依山尽，黄河入海流”出自哪首古诗？',
        options: ['《登鹳雀楼》', '《春晓》', '《咏鹅》', '《村居》'],
        answer: 0,
        explain: '王之涣《登鹳雀楼》：白日依山尽，黄河入海流。',
        hints: ['诗人在一座高楼上远望。', '诗名里有一种鸟的名字“鹳雀”。']
      },
      {
        id: 'g2-ch-3', subject: 'chinese', tag: '量词搭配', level: 0,
        prompt: '下面哪个量词搭配最恰当？',
        options: ['一幅画', '一条书', '一棵鱼', '一只树'],
        answer: 0,
        explain: '画常用“幅”作量词；书用“本”，鱼用“条”，树用“棵”。',
        hints: ['把每个短语小声读一遍，听听哪个顺口。', '挂在墙上的画通常说“一幅画”。']
      },
      {
        id: 'g2-ch-4', subject: 'chinese', tag: '反义词', level: 1,
        prompt: '“温暖”的反义词是哪一个？',
        options: ['寒冷', '炎热', '明亮', '柔软'],
        answer: 0,
        explain: '温暖的反义词是寒冷。',
        hints: ['想想冬天吹北风的感觉。', '和“暖和”完全相反的词。']
      },
      {
        id: 'g2-ma-1', subject: 'math', tag: '表内乘法', level: 0,
        prompt: '7 × 8 等于多少？',
        options: ['56', '54', '48', '63'],
        answer: 0,
        explain: '根据乘法口诀“七八五十六”，7 × 8 = 56。',
        hints: ['背一下 7 的乘法口诀。', '七七四十九，再加一个 7。']
      },
      {
        id: 'g2-ma-2', subject: 'math', tag: '表内除法', level: 0,
        prompt: '把 24 颗糖平均分给 6 个小朋友，每人分到几颗？',
        options: ['4 颗', '3 颗', '5 颗', '6 颗'],
        answer: 0,
        explain: '24 ÷ 6 = 4（颗），口诀“四六二十四”。',
        hints: ['平均分要用除法。', '想 6 乘几等于 24。']
      },
      {
        id: 'g2-ma-3', subject: 'math', tag: '长度单位', level: 1,
        prompt: '1 米等于多少厘米？',
        options: ['100 厘米', '10 厘米', '50 厘米', '1000 厘米'],
        answer: 0,
        explain: '1 米 = 100 厘米。',
        hints: ['想想教室里的米尺。', '米和厘米之间的进率是一百。']
      },
      {
        id: 'g2-ma-4', subject: 'math', tag: '认识时间', level: 1,
        prompt: '钟面上时针走 1 大格，分针正好走一圈，一共是多少分钟？',
        options: ['60 分钟', '30 分钟', '12 分钟', '100 分钟'],
        answer: 0,
        explain: '1 小时 = 60 分钟。',
        hints: ['钟面有 12 个大格，每大格 5 分钟。', '12 × 5 = 60。']
      },
      {
        id: 'g2-en-1', subject: 'english', tag: '动物词汇', level: 0,
        prompt: '英文单词 “rabbit” 是哪种小动物？',
        options: ['兔子', '小猫', '小狗', '鸭子'],
        answer: 0,
        explain: 'rabbit 的意思是兔子。',
        hints: ['它有长耳朵，爱吃胡萝卜。', 'cat 是猫，dog 是狗，duck 是鸭子。']
      },
      {
        id: 'g2-en-2', subject: 'english', tag: '颜色词汇', level: 0,
        prompt: '晴朗的天空通常是什么颜色（英文）？',
        options: ['blue', 'green', 'yellow', 'black'],
        answer: 0,
        explain: 'blue 表示蓝色。',
        hints: ['找表示“蓝色”的单词。', 'green 是绿色，yellow 是黄色。']
      },
      {
        id: 'g2-en-3', subject: 'english', tag: '数字表达', level: 0,
        prompt: '数字 12 的英文是哪一个？',
        options: ['twelve', 'twenty', 'eleven', 'ten'],
        answer: 0,
        explain: 'eleven 是 11，twelve 是 12，twenty 是 20。',
        hints: ['它排在 eleven 后面。', '以 tw- 开头，但不是二十。']
      },
      {
        id: 'g2-en-4', subject: 'english', tag: '日常礼貌', level: 1,
        prompt: '别人对你说 “Thank you!” 时，可以怎么礼貌回应？',
        options: ['You are welcome.', 'Good night.', 'See you.', 'I am hungry.'],
        answer: 0,
        explain: 'You are welcome. 表示“不客气”。',
        hints: ['别人道谢时，我们要说“不客气”。', 'welcome 常用来表示欢迎或不客气。']
      },
      {
        id: 'g2-sc-1', subject: 'science', tag: '自然现象', level: 0,
        prompt: '太阳每天从哪个方向升起？',
        options: ['东方', '西方', '南方', '北方'],
        answer: 0,
        explain: '由于地球自西向东自转，我们看到太阳每天东升西落。',
        hints: ['俗话说“东升西落”。', '早晨面向太阳，前面是东。']
      },
      {
        id: 'g2-sc-2', subject: 'science', tag: '植物生长', level: 0,
        prompt: '大多数绿色植物生长离不开阳光、空气和什么？',
        options: ['水分', '磁铁', '塑料', '玻璃'],
        answer: 0,
        explain: '植物生长需要阳光、空气、水分和适宜的温度。',
        hints: ['家里养花时，隔几天就要给花盆做什么？', '没有它会枯萎。']
      },
      {
        id: 'g2-sc-3', subject: 'science', tag: '物体浮沉', level: 1,
        prompt: '把下面哪种物品轻轻放进水里，最容易浮在水面上？',
        options: ['干燥的木块', '实心铁球', '鹅卵石', '铜钥匙'],
        answer: 0,
        explain: '干燥木块的密度小于水，容易浮在水面；铁、石头和铜更容易沉下去。',
        hints: ['想想古人用什么材料造小船。', '木头在水中通常会漂浮。']
      },
      {
        id: 'g2-sc-4', subject: 'science', tag: '天气常识', level: 1,
        prompt: '雨后天晴时，背对太阳看天空有时会出现七彩弧线，它叫什么？',
        options: ['彩虹', '流星', '极光', '日食'],
        answer: 0,
        explain: '阳光照在空气中的小水滴上发生折射和反射，形成彩虹。',
        hints: ['它由红橙黄绿青蓝紫七种颜色组成。', '经常在夏天的雷阵雨后出现。']
      }
    ]
  };
});
