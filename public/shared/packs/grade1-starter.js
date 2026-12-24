/* PlayLearn 题库包 · 一年级启蒙包（语数英科 16 题） */
(function (root, factory) {
  const pack = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = pack;
  } else if (root.PlayLearnQuestions && typeof root.PlayLearnQuestions.registerPack === 'function') {
    root.PlayLearnQuestions.registerPack(pack);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  return {
    id: 'grade1-starter',
    name: '一年级启蒙包',
    category: 'grade',
    grade: '一年级',
    gradeNum: 1,
    desc: '经典启蒙古诗、20 以内加减、认识图形与基础自然常识，轻松起步。',
    defaultEnabled: false,
    questions: [
      {
        id: 'g1-ch-1', subject: 'chinese', tag: '启蒙古诗', level: 0,
        prompt: '《咏鹅》中“鹅，鹅，鹅，曲项向天歌”的下一句是？',
        options: ['白毛浮绿水', '低头思故乡', '处处闻啼鸟', '春眠不觉晓'],
        answer: 0,
        explain: '骆宾王《咏鹅》：白毛浮绿水，红掌拨清波。',
        hints: ['想想白鹅游在绿色水面上。', '后面一句是“红掌拨清波”。']
      },
      {
        id: 'g1-ch-2', subject: 'chinese', tag: '反义词', level: 0,
        prompt: '“大”的反义词是哪一个？',
        options: ['小', '多', '高', '长'],
        answer: 0,
        explain: '“大”和“小”是一对反义词。',
        hints: ['大象很大，蚂蚁很……', '找和“大”意思相反的字。']
      },
      {
        id: 'g1-ch-3', subject: 'chinese', tag: '笔画笔顺', level: 0,
        prompt: '“口”字一共有几画？',
        options: ['3 画', '2 画', '4 画', '5 画'],
        answer: 0,
        explain: '“口”的笔顺是：竖、横折、横，共 3 画。',
        hints: ['伸出手指在空中写一遍“口”。', '先写左边的竖，再写横折，最后封口。']
      },
      {
        id: 'g1-ch-4', subject: 'chinese', tag: '量词', level: 1,
        prompt: '天上飞着一（  ）小鸟，括号里填哪个字最合适？',
        options: ['只', '本', '辆', '把'],
        answer: 0,
        explain: '小鸟常用量词“只”或“群”。',
        hints: ['书用“本”，汽车用“辆”。', '小动物常说“一只”。']
      },
      {
        id: 'g1-ma-1', subject: 'math', tag: '20以内加法', level: 0,
        prompt: '算一算：8 + 7 = ？',
        options: ['15', '14', '16', '13'],
        answer: 0,
        explain: '用凑十法：把 7 拆成 2 和 5，8 + 2 = 10，10 + 5 = 15。',
        hints: ['8 加 2 等于 10。', '7 拿走 2 还剩 5，10 加 5 等于几？']
      },
      {
        id: 'g1-ma-2', subject: 'math', tag: '20以内减法', level: 0,
        prompt: '盘子里有 14 个草莓，吃了 6 个，还剩几个？',
        options: ['8 个', '9 个', '7 个', '6 个'],
        answer: 0,
        explain: '14 - 6 = 8（个），因为 6 + 8 = 14。',
        hints: ['先从 10 里减去 6 剩 4。', '再把 4 和剩下的 4 加起来。']
      },
      {
        id: 'g1-ma-3', subject: 'math', tag: '认识图形', level: 0,
        prompt: '下面哪种物品的形状最接近“正方体”？',
        options: ['魔方', '足球', '易拉罐', '铅笔'],
        answer: 0,
        explain: '魔方有 6 个一样大的正方形面，是正方体；足球是球体。',
        hints: ['正方体每个面都是方方正正的。', '足球圆圆的是球体。']
      },
      {
        id: 'g1-ma-4', subject: 'math', tag: '数位认识', level: 1,
        prompt: '1 个十和 6 个一合起来是多少？',
        options: ['16', '61', '7', '10'],
        answer: 0,
        explain: '十位上是 1，个位上是 6，合起来就是 16。',
        hints: ['1 个十就是 10。', '10 再加上 6 等于多少？']
      },
      {
        id: 'g1-en-1', subject: 'english', tag: '日常问候', level: 0,
        prompt: '早晨见到老师，用英文打招呼可以说？',
        options: ['Good morning!', 'Good night!', 'Goodbye!', 'Thank you!'],
        answer: 0,
        explain: 'Good morning! 的意思是“早上好！”。',
        hints: ['morning 表示早晨。', 'Good night 是晚安。']
      },
      {
        id: 'g1-en-2', subject: 'english', tag: '动物词汇', level: 0,
        prompt: '英文单词 “cat” 是哪种小动物？',
        options: ['小猫', '小狗', '小鸟', '小鱼'],
        answer: 0,
        explain: 'cat 是猫，dog 是狗，bird 是鸟，fish 是鱼。',
        hints: ['它会“喵喵”叫。', '以字母 c 开头。']
      },
      {
        id: 'g1-en-3', subject: 'english', tag: '数字词汇', level: 0,
        prompt: '数字 5 的英文是哪一个？',
        options: ['five', 'four', 'six', 'three'],
        answer: 0,
        explain: 'three 是 3，four 是 4，five 是 5，six 是 6。',
        hints: ['数一数：one, two, three, four, ...', '排在 four 后面。']
      },
      {
        id: 'g1-en-4', subject: 'english', tag: '颜色词汇', level: 0,
        prompt: '红苹果的“红色”用英文怎么说？',
        options: ['red', 'blue', 'green', 'white'],
        answer: 0,
        explain: 'red 表示红色，blue 是蓝色，green 是绿色，white 是白色。',
        hints: ['只有三个字母，以 r 开头。', '红绿灯里的红就是这个词。']
      },
      {
        id: 'g1-sc-1', subject: 'science', tag: '四季常识', level: 0,
        prompt: '一年之中，通常最容易下雪、天气最寒冷的季节是？',
        options: ['冬季', '春季', '夏季', '秋季'],
        answer: 0,
        explain: '一年有春夏秋冬四季，冬季气温最低，北方常常下雪。',
        hints: ['我们要穿厚厚的羽绒服堆雪人。', '排在秋季之后的季节。']
      },
      {
        id: 'g1-sc-2', subject: 'science', tag: '感觉器官', level: 0,
        prompt: '我们主要用身体的哪个器官来闻花朵的香味？',
        options: ['鼻子', '耳朵', '眼睛', '皮肤'],
        answer: 0,
        explain: '鼻子是嗅觉器官，能帮我们分辨各种气味。',
        hints: ['眼睛看、耳朵听，那闻气味靠什么？', '长在脸的正中间。']
      },
      {
        id: 'g1-sc-3', subject: 'science', tag: '动物常识', level: 0,
        prompt: '下面哪种动物主要生活在水里，用鳃呼吸？',
        options: ['金鱼', '小鸡', '小兔', '山羊'],
        answer: 0,
        explain: '鱼类生活在水中，用鳃呼吸、用鳍游泳。',
        hints: ['它有鱼鳍和鱼尾。', '离开水就没法呼吸。']
      },
      {
        id: 'g1-sc-4', subject: 'science', tag: '生活科学', level: 1,
        prompt: '把冰块放在温暖的房间里过一会儿，冰块会变成？',
        options: ['水', '石头', '木头', '沙子'],
        answer: 0,
        explain: '冰是固态的水，受热后会融化成液态的水。',
        hints: ['冰本来就是水冻成的。', '融化后杯子里湿漉漉的。']
      }
    ]
  };
});
