/* PlayLearn 题库包 · 一年级启蒙包（语数英科 60 题） */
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
    desc: '经典启蒙古诗、20 以内加减、认识图形与基础自然常识（语数英科 60 题）。',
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
      },
      // 一年级扩充：语文 +6
      {
        id: 'g1-ch-5', subject: 'chinese', tag: '启蒙古诗', level: 0,
        prompt: '《画》中“远看山有色”的下一句是？',
        options: ['近听水无声', '春去花还在', '人来鸟不惊', '红掌拨清波'],
        answer: 0,
        explain: '《画》：远看山有色，近听水无声。',
        hints: ['前一句是“远看”，后一句是“近听”。', '画里的水是没有声音的。']
      },
      {
        id: 'g1-ch-6', subject: 'chinese', tag: '反义词', level: 0,
        prompt: '“多”的反义词是哪一个？',
        options: ['少', '大', '高', '远'],
        answer: 0,
        explain: '“多”和“少”是一对反义词。',
        hints: ['糖果很多，吃完了就变……', '和“多”意思相反的字。']
      },
      {
        id: 'g1-ch-7', subject: 'chinese', tag: '反义词', level: 0,
        prompt: '“开关”里藏着一对反义词，“开”的反义词是？',
        options: ['关', '进', '出', '来'],
        answer: 0,
        explain: '“开”和“关”是一对反义词。',
        hints: ['题目里已经悄悄说出来了。', '出门要记得把灯……']
      },
      {
        id: 'g1-ch-8', subject: 'chinese', tag: '量词', level: 1,
        prompt: '天空中飘着一（  ）白云，括号里填哪个量词最合适？',
        options: ['朵', '棵', '辆', '双'],
        answer: 0,
        explain: '云彩和花朵常用量词“朵”。',
        hints: ['和花儿用同一个量词。', '我们常说“一朵白云”。']
      },
      {
        id: 'g1-ch-9', subject: 'chinese', tag: '笔画笔顺', level: 1,
        prompt: '“日”字一共有几画？',
        options: ['4 画', '3 画', '5 画', '6 画'],
        answer: 0,
        explain: '“日”的笔顺是：竖、横折、横、横，共 4 画。',
        hints: ['“口”是 3 画，“日”中间多了一横。', '3 加 1 等于 4。']
      },
      {
        id: 'g1-ch-10', subject: 'chinese', tag: '词语搭配', level: 1,
        prompt: '下面哪个词语是描写小草颜色的？',
        options: ['绿油油', '红彤彤', '白茫茫', '黑漆漆'],
        answer: 0,
        explain: '春天的小草是绿色的，常用“绿油油”形容。',
        hints: ['想想春天草地的颜色。', '找带“绿”字的词。']
      },
      {
        id: 'g1-ch-11', subject: 'chinese', tag: '启蒙古诗', level: 0,
        prompt: '《悯农》中“锄禾日当午”的下一句是？',
        options: ['汗滴禾下土', '粒粒皆辛苦', '低头思故乡', '处处闻啼鸟'],
        answer: 0,
        explain: '李绅《悯农》：锄禾日当午，汗滴禾下土。',
        hints: ['中午太阳很晒，农民伯伯流了很多汗。', '汗珠滴落到禾苗下的泥土里。']
      },
      {
        id: 'g1-ch-12', subject: 'chinese', tag: '反义词', level: 0,
        prompt: '“远”的反义词是哪一个？',
        options: ['近', '高', '快', '新'],
        answer: 0,
        explain: '“远”和“近”是一对反义词。',
        hints: ['《画》里说“远看山有色，近听水无声”。', '和“远”相反的字。']
      },
      {
        id: 'g1-ch-13', subject: 'chinese', tag: '量词', level: 0,
        prompt: '草地上有一（  ）牛，括号里填哪个量词最合适？',
        options: ['头', '条', '支', '朵'],
        answer: 0,
        explain: '大型动物如牛、大象常用量词“头”。',
        hints: ['我们常说“一头黄牛”“一头大象”。', '不是一条牛哦。']
      },
      {
        id: 'g1-ch-14', subject: 'chinese', tag: '偏旁识字', level: 1,
        prompt: '“花、草、莲、苹”都带有草字头（艹），它们大多和什么有关？',
        options: ['植物', '动物', '金属', '天气'],
        answer: 0,
        explain: '草字头（艹）的字大多与花草树木等植物有关。',
        hints: ['花和草都属于什么？', '偏旁名字叫“草字头”。']
      },
      {
        id: 'g1-ch-15', subject: 'chinese', tag: '笔画笔顺', level: 1,
        prompt: '“火”字一共有几画？',
        options: ['4 画', '3 画', '5 画', '6 画'],
        answer: 0,
        explain: '“火”的笔顺是：点、撇、撇、捺，共 4 画。',
        hints: ['先写两边的点和短撇，再写中间的“人”。', '2 加 2 等于 4。']
      },
      // 一年级扩充：数学 +6
      {
        id: 'g1-ma-5', subject: 'math', tag: '20以内加法', level: 0,
        prompt: '树上有 9 只小鸟，又飞来 5 只，现在一共有几只？',
        options: ['14 只', '13 只', '15 只', '12 只'],
        answer: 0,
        explain: '9 + 5 = 14（只），用凑十法 9 + 1 = 10，10 + 4 = 14。',
        hints: ['把 5 拆成 1 和 4。', '9 加 1 等于 10，再加 4。']
      },
      {
        id: 'g1-ma-6', subject: 'math', tag: '20以内减法', level: 0,
        prompt: '小明有 13 支铅笔，送给好朋友 5 支，还剩几支？',
        options: ['8 支', '7 支', '9 支', '6 支'],
        answer: 0,
        explain: '13 - 5 = 8（支）。',
        hints: ['想 5 加几等于 13。', '10 减 5 等于 5，5 加 3 等于 8。']
      },
      {
        id: 'g1-ma-7', subject: 'math', tag: '比较大小', level: 0,
        prompt: '下面四个数中，最大的是哪一个？',
        options: ['19', '16', '14', '9'],
        answer: 0,
        explain: '19 > 16 > 14 > 9，最大的是 19。',
        hints: ['十位相同比个位。', '9 比 6 和 4 都大。']
      },
      {
        id: 'g1-ma-8', subject: 'math', tag: '认识钟表', level: 1,
        prompt: '钟面上分针指向 12，时针指向 7，现在是几点？',
        options: ['7 时', '12 时', '6 时', '8 时'],
        answer: 0,
        explain: '分针指 12，时针指几就是几时整，所以是 7 时。',
        hints: ['分针指着 12 表示整点。', '看短针（时针）指着数字几。']
      },
      {
        id: 'g1-ma-9', subject: 'math', tag: '找规律', level: 1,
        prompt: '找规律填数：2、4、6、8、（  ），括号里应填几？',
        options: ['10', '9', '11', '12'],
        answer: 0,
        explain: '每次多 2，8 + 2 = 10。',
        hints: ['从 2 到 4 增加了 2。', '8 再加 2 等于几？']
      },
      {
        id: 'g1-ma-10', subject: 'math', tag: '元角分', level: 1,
        prompt: '1 元钱可以换几张 1 角？',
        options: ['10 张', '5 张', '2 张', '100 张'],
        answer: 0,
        explain: '1 元 = 10 角。',
        hints: ['十个 1 角合起来就是 1 元。', '1 元等于 10 角。']
      },
      {
        id: 'g1-ma-11', subject: 'math', tag: '20以内加法', level: 0,
        prompt: '算一算：7 + 6 = ？',
        options: ['13', '12', '14', '11'],
        answer: 0,
        explain: '凑十法：7 + 3 = 10，10 + 3 = 13。',
        hints: ['7 加 3 等于 10。', '6 拿走 3 还剩 3。']
      },
      {
        id: 'g1-ma-12', subject: 'math', tag: '20以内减法', level: 0,
        prompt: '算一算：15 - 8 = ？',
        options: ['7', '6', '8', '9'],
        answer: 0,
        explain: '10 - 8 = 2，2 + 5 = 7，所以 15 - 8 = 7。',
        hints: ['想 8 加几等于 15。', '10 减 8 剩 2，再加 5。']
      },
      {
        id: 'g1-ma-13', subject: 'math', tag: '整十加减', level: 1,
        prompt: '30 + 40 等于多少？',
        options: ['70', '60', '80', '10'],
        answer: 0,
        explain: '3 个十加 4 个十是 7 个十，也就是 70。',
        hints: ['先算 3 + 4 = 7。', '再在后面添一个 0。']
      },
      {
        id: 'g1-ma-14', subject: 'math', tag: '认识图形', level: 0,
        prompt: '红领巾的形状是下面哪一种平面图形？',
        options: ['三角形', '正方形', '圆形', '长方形'],
        answer: 0,
        explain: '红领巾有 3 条直边和 3 个角，是三角形。',
        hints: ['数一数红领巾有几个尖尖的角。', '有 3 条边。']
      },
      {
        id: 'g1-ma-15', subject: 'math', tag: '排队应用', level: 1,
        prompt: '小朋友排队领小红花，小红前面有 4 人，后面有 3 人，这一排一共有几人？',
        options: ['8 人', '7 人', '6 人', '9 人'],
        answer: 0,
        explain: '4 + 3 + 1（小红自己）= 8（人）。',
        hints: ['别忘了把小红自己也算进去哦！', '4 加 3 再加 1。']
      },
      // 一年级扩充：英语 +6
      {
        id: 'g1-en-5', subject: 'english', tag: '动物词汇', level: 0,
        prompt: '英文单词 “dog” 是哪种小动物？',
        options: ['小狗', '小猫', '小猪', '小鸡'],
        answer: 0,
        explain: 'dog 的意思是小狗。',
        hints: ['它会“汪汪”叫。', 'cat 是猫，dog 是狗。']
      },
      {
        id: 'g1-en-6', subject: 'english', tag: '水果词汇', level: 0,
        prompt: '英文单词 “apple” 是哪种水果？',
        options: ['苹果', '香蕉', '梨子', '桃子'],
        answer: 0,
        explain: 'apple 表示苹果。',
        hints: ['又红又脆的常见水果。', '以字母 a 开头。']
      },
      {
        id: 'g1-en-7', subject: 'english', tag: '颜色词汇', level: 0,
        prompt: '香蕉通常是黄色的，“黄色”的英文是？',
        options: ['yellow', 'red', 'black', 'pink'],
        answer: 0,
        explain: 'yellow 表示黄色。',
        hints: ['以字母 y 开头。', 'red 是红，black 是黑。']
      },
      {
        id: 'g1-en-8', subject: 'english', tag: '数字词汇', level: 0,
        prompt: '数字 10 的英文是哪一个？',
        options: ['ten', 'two', 'six', 'one'],
        answer: 0,
        explain: 'ten 表示 10。',
        hints: ['只有三个字母，以 t 开头。', 'one 是 1，two 是 2。']
      },
      {
        id: 'g1-en-9', subject: 'english', tag: '文具词汇', level: 1,
        prompt: '“一本书”里的“书”用英文怎么说？',
        options: ['book', 'pen', 'bag', 'desk'],
        answer: 0,
        explain: 'book 是书，pen 是钢笔，bag 是书包，desk 是课桌。',
        hints: ['中间有两个字母 o。', 'read a book 是看书。']
      },
      {
        id: 'g1-en-10', subject: 'english', tag: '日常交际', level: 1,
        prompt: '放学和同学说“再见”，用英文怎么说？',
        options: ['Goodbye!', 'Hello!', 'Good morning!', 'Sorry!'],
        answer: 0,
        explain: 'Goodbye! 或 Bye-bye! 表示再见。',
        hints: ['bye 就是再见的意思。', 'Hello 是你好。']
      },
      {
        id: 'g1-en-11', subject: 'english', tag: '动物词汇', level: 0,
        prompt: '英文单词 “bird” 是哪种小动物？',
        options: ['小鸟', '小鱼', '小马', '小鸭'],
        answer: 0,
        explain: 'bird 的意思是鸟。',
        hints: ['它有翅膀会在天上飞。', '以字母 b 开头。']
      },
      {
        id: 'g1-en-12', subject: 'english', tag: '动物词汇', level: 0,
        prompt: '英文单词 “fish” 是哪种小动物？',
        options: ['鱼', '猫', '狗', '猪'],
        answer: 0,
        explain: 'fish 的意思是鱼。',
        hints: ['生活在水里游来游去。', '以字母 f 开头。']
      },
      {
        id: 'g1-en-13', subject: 'english', tag: '颜色词汇', level: 0,
        prompt: '白雪的“白色”用英文怎么说？',
        options: ['white', 'black', 'red', 'green'],
        answer: 0,
        explain: 'white 表示白色，black 表示黑色。',
        hints: ['白雪公主叫 Snow White。', '以 wh- 开头。']
      },
      {
        id: 'g1-en-14', subject: 'english', tag: '数字词汇', level: 0,
        prompt: '数字 8 的英文是哪一个？',
        options: ['eight', 'seven', 'nine', 'six'],
        answer: 0,
        explain: 'six 是 6，seven 是 7，eight 是 8，nine 是 9。',
        hints: ['数一数：six, seven, ...', '排在 seven 后面。']
      },
      {
        id: 'g1-en-15', subject: 'english', tag: '身体部位', level: 1,
        prompt: '英文单词 “hand” 指的是身体的哪个部位？',
        options: ['手', '脚', '头', '脸'],
        answer: 0,
        explain: 'hand 是手，foot 是脚，head 是头，face 是脸。',
        hints: ['举手回答问题用它。', '洗手的英文是 wash hands。']
      },
      // 一年级扩充：科学 +6
      {
        id: 'g1-sc-5', subject: 'science', tag: '感觉器官', level: 0,
        prompt: '我们用身体的哪个器官来听美妙的音乐？',
        options: ['耳朵', '鼻子', '舌头', '眉毛'],
        answer: 0,
        explain: '耳朵是听觉器官，用来接收声音。',
        hints: ['长在头的左右两边。', '戴耳机要戴在哪里？']
      },
      {
        id: 'g1-sc-6', subject: 'science', tag: '植物常识', level: 0,
        prompt: '下面哪一种是植物的叶子？',
        options: ['菠菜叶', '胡萝卜', '土豆', '苹果'],
        answer: 0,
        explain: '我们吃菠菜主要吃它的叶片；胡萝卜是根，土豆是茎，苹果是果实。',
        hints: ['它绿绿的、薄薄的。', '胡萝卜长在土里是根。']
      },
      {
        id: 'g1-sc-7', subject: 'science', tag: '动物常识', level: 0,
        prompt: '下面哪种动物有翅膀，能在天空中飞翔？',
        options: ['麻雀', '乌龟', '蚯蚓', '青蛙'],
        answer: 0,
        explain: '麻雀是鸟类，长有羽毛和翅膀会飞。',
        hints: ['找一种鸟类小动物。', '乌龟和青蛙没有翅膀。']
      },
      {
        id: 'g1-sc-8', subject: 'science', tag: '生活科学', level: 0,
        prompt: '清水是什么颜色、什么气味的？',
        options: ['无色无味', '白色有香味', '蓝色有咸味', '黄色有甜味'],
        answer: 0,
        explain: '纯净的水是无色、无味、透明的液体。',
        hints: ['倒一杯白开水看看、闻闻。', '水既没有颜色也没有气味。']
      },
      {
        id: 'g1-sc-9', subject: 'science', tag: '天气常识', level: 1,
        prompt: '看见红旗向东飘扬，树叶沙沙作响，说明有看不见的什么在流动？',
        options: ['空气（风）', '阳光', '石头', '影子'],
        answer: 0,
        explain: '空气流动形成风，风吹动红旗和树叶。',
        hints: ['虽然看不见摸不着，但能吹动红旗。', '空气动起来就成了风。']
      },
      {
        id: 'g1-sc-10', subject: 'science', tag: '安全常识', level: 1,
        prompt: '观察陌生液体时，下面哪种做法最安全？',
        options: ['不要随便用嘴尝', '先喝一口尝味道', '凑很近用力猛吸气', '直接倒在手上揉搓'],
        answer: 0,
        explain: '科学观察时，未知物品不能随便尝或直接接触皮肤，应先看再用扇闻法。',
        hints: ['未知的东西可能有危险。', '千万不要随便放进嘴里。']
      },
      {
        id: 'g1-sc-11', subject: 'science', tag: '四季常识', level: 0,
        prompt: '桃树开花、柳树发芽、燕子飞回来，通常是在哪个季节？',
        options: ['春季', '夏季', '秋季', '冬季'],
        answer: 0,
        explain: '春季天气转暖，万物复苏，草木发芽开花。',
        hints: ['一年中的第一个季节。', '俗话说“春暖花开”。']
      },
      {
        id: 'g1-sc-12', subject: 'science', tag: '感觉器官', level: 0,
        prompt: '我们吃西瓜时，主要用哪个器官品尝出甜甜的味道？',
        options: ['舌头', '眼睛', '耳朵', '鼻子'],
        answer: 0,
        explain: '舌头上的味蕾能感受酸、甜、苦、咸等味道。',
        hints: ['长在嘴巴里面。', '味觉器官。']
      },
      {
        id: 'g1-sc-13', subject: 'science', tag: '生活科学', level: 0,
        prompt: '下面哪种物品是用木头（木材）做成的？',
        options: ['木铅笔杆', '玻璃杯', '铁锅', '矿泉水瓶'],
        answer: 0,
        explain: '普通铅笔杆通常用轻软的木材制作；玻璃杯是玻璃，铁锅是金属，水瓶是塑料。',
        hints: ['削铅笔时会削出木屑。', '找名字里或原料是木头的物品。']
      },
      {
        id: 'g1-sc-14', subject: 'science', tag: '动物常识', level: 1,
        prompt: '下面哪种小动物主要吃竹子？',
        options: ['大熊猫', '小猫', '老鹰', '青蛙'],
        answer: 0,
        explain: '大熊猫是我国国宝，最爱吃新鲜竹叶和竹笋。',
        hints: ['黑眼圈、胖乎乎的国宝。', '四川有很多。']
      },
      {
        id: 'g1-sc-15', subject: 'science', tag: '健康习惯', level: 1,
        prompt: '为了保护牙齿，每天早晚都应该坚持做什么？',
        options: ['认真刷牙', '多吃糖果', '咬硬核桃壳', '喝冰汽水'],
        answer: 0,
        explain: '早晚刷牙、饭后漱口能清除牙菌斑，有效预防蛀牙。',
        hints: ['用牙刷和牙膏。', '爱护牙齿的好习惯。']
      }
    ]
  };
});
