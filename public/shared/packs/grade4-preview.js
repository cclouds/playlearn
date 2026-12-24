/* PlayLearn 题库包 · 四年级进阶包（语数英科 16 题） */
(function (root, factory) {
  const pack = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = pack;
  } else if (root.PlayLearnQuestions && typeof root.PlayLearnQuestions.registerPack === 'function') {
    root.PlayLearnQuestions.registerPack(pack);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  return {
    id: 'grade4-preview',
    name: '四年级进阶包',
    category: 'grade',
    grade: '四年级',
    gradeNum: 4,
    desc: '大数读写、运算律、角与三角形、进阶古诗与电路科学，适合拔高挑战。',
    defaultEnabled: false,
    questions: [
      {
        id: 'g4-ch-1', subject: 'chinese', tag: '古诗', level: 1,
        prompt: '“不识庐山真面目，只缘身在此山中”出自哪位诗人的《题西林壁》？',
        options: ['苏轼', '王维', '李白', '陆游'],
        answer: 0,
        explain: '北宋诗人苏轼写下《题西林壁》，说明站在不同角度看问题会得到不同认识。',
        hints: ['他还写过《饮湖上初晴后雨》。', '北宋豪放派代表词人，号东坡居士。']
      },
      {
        id: 'g4-ch-2', subject: 'chinese', tag: '古诗', level: 2,
        prompt: '“莫愁前路无知己，天下谁人不识君”是一首什么类型的诗？',
        options: ['送别诗', '田园诗', '咏物诗', '边塞战诗'],
        answer: 0,
        explain: '出自高适《别董大》，是鼓励友人的豪迈送别诗。',
        hints: ['看看诗题里的“别”字。', '诗句在安慰即将远行的朋友。']
      },
      {
        id: 'g4-ch-3', subject: 'chinese', tag: '修辞手法', level: 1,
        prompt: '“风儿轻轻哼着歌，唤醒了沉睡的小草。”这句话主要运用了什么修辞？',
        options: ['拟人', '夸张', '反问', '设问'],
        answer: 0,
        explain: '赋予风和小草“哼歌”“沉睡”等人的动作与状态，这是拟人。',
        hints: ['风会唱歌吗？小草会睡觉吗？', '把事物当作人来写叫拟人。']
      },
      {
        id: 'g4-ch-4', subject: 'chinese', tag: '成语理解', level: 2,
        prompt: '“精卫填海”这个神话成语常用来赞美什么精神？',
        options: ['坚持不懈、不畏艰难', '聪明机智、随机应变', '乐于助人、舍己为人', '虚心好学、不耻下问'],
        answer: 0,
        explain: '精卫鸟衔木石填东海，象征意志坚定、持之以恒的精神。',
        hints: ['想想小鸟日复一日衔石子填大海的画面。', '强调的是长期坚持。']
      },
      {
        id: 'g4-ma-1', subject: 'math', tag: '运算律', level: 1,
        prompt: '用简便方法计算 25 × 36，下面哪种拆法最巧妙？',
        options: ['25 × 4 × 9', '25 × 30 + 6', '25 × 6 + 30', '20 × 36 + 5'],
        answer: 0,
        explain: '36 = 4 × 9，利用乘法结合律先算 25 × 4 = 100，再乘 9 得 900。',
        hints: ['看到 25，最喜欢找哪个数凑成 100？', '把 36 拆成 4 和 9 的乘积。']
      },
      {
        id: 'g4-ma-2', subject: 'math', tag: '角的度量', level: 1,
        prompt: '一个直角和一个锐角拼在一起，一定会拼成什么角？',
        options: ['钝角', '锐角', '平角', '周角'],
        answer: 0,
        explain: '直角是 90°，锐角大于 0° 小于 90°，相加在 90° 到 180° 之间，一定是钝角。',
        hints: ['直角是 90 度，再加一个小于 90 度的角。', '大于 90 度且小于 180 度叫钝角。']
      },
      {
        id: 'g4-ma-3', subject: 'math', tag: '三角形', level: 2,
        prompt: '任意一个三角形的三个内角之和是多少度？',
        options: ['180°', '90°', '270°', '360°'],
        answer: 0,
        explain: '三角形内角和恒等于 180°，正好是一个平角。',
        hints: ['把三角形三个角剪下来拼在一起，会成一条直线。', '平角是 180 度。']
      },
      {
        id: 'g4-ma-4', subject: 'math', tag: '大数的认识', level: 2,
        prompt: '10 个一万是多少？',
        options: ['十万', '一百万', '一千万', '一千'],
        answer: 0,
        explain: '相邻两个计数单位之间的进率是 10，10 个一万是十万。',
        hints: ['数位顺序：万位左面紧挨着哪一位？', '十进制里 10 个万就是十万。']
      },
      {
        id: 'g4-en-1', subject: 'english', tag: '时间表达', level: 1,
        prompt: '“该去上学了”用英文怎么说最合适？',
        options: ['It is time to go to school.', 'It is time for bed.', 'Where is my school?', 'I like my school.'],
        answer: 0,
        explain: 'It is time to do sth. 表示“到做某事的时间了”。',
        hints: ['go to school 表示去上学。', 'bed 是床，不是学校。']
      },
      {
        id: 'g4-en-2', subject: 'english', tag: '天气表达', level: 1,
        prompt: '想问“今天北京天气怎么样？”，应该用哪一句？',
        options: ['What is the weather like in Beijing?', 'Where is Beijing?', 'How old is Beijing?', 'Who is in Beijing?'],
        answer: 0,
        explain: 'What is the weather like ...? 是询问天气的常用句型。',
        hints: ['找包含“weather（天气）”的句子。', 'where 问地点，how old 问年龄。']
      },
      {
        id: 'g4-en-3', subject: 'english', tag: '动词短语', level: 2,
        prompt: '“read a book” 的中文意思是？',
        options: ['看书', '写信', '画画', '唱歌'],
        answer: 0,
        explain: 'read 是阅读，book 是书，合起来表示看书/读书。',
        hints: ['book 是“书”。', 'read 表示读。']
      },
      {
        id: 'g4-en-4', subject: 'english', tag: '购物交际', level: 2,
        prompt: '在商店想问一顶帽子多少钱，应该说？',
        options: ['How much is this hat?', 'How many is this hat?', 'What color is this hat?', 'Whose hat is this?'],
        answer: 0,
        explain: '询问价格用 How much ...?。',
        hints: ['How many 问数量，How much 问价格。', 'hat 是帽子。']
      },
      {
        id: 'g4-sc-1', subject: 'science', tag: '简单电路', level: 1,
        prompt: '要让小灯泡持续亮起来，电池、导线和灯泡必须组成什么？',
        options: ['闭合回路', '断路', '单根导线', '悬空电路'],
        answer: 0,
        explain: '电流必须从电池正极出发，经过用电器回到负极，形成闭合回路。',
        hints: ['电流需要一条完整不中断的路。', '开关断开时灯泡会熄灭。']
      },
      {
        id: 'g4-sc-2', subject: 'science', tag: '导体与绝缘体', level: 1,
        prompt: '下面哪种材料在常温下最容易导电（属于导体）？',
        options: ['铜丝', '干燥木棒', '塑料尺', '橡皮擦'],
        answer: 0,
        explain: '金属铜是良导体，电线芯常常用铜来做；干木、塑料、橡胶是绝缘体。',
        hints: ['想想剥开电线外皮后里面是什么材质。', '大多数金属都能导电。']
      },
      {
        id: 'g4-sc-3', subject: 'science', tag: '声音的产生', level: 2,
        prompt: '声音是由物体的什么运动产生的？',
        options: ['振动', '发光', '融化', '静止'],
        answer: 0,
        explain: '发声的物体都在振动，振动停止，发声也随之停止。',
        hints: ['说话时用手轻轻摸喉咙，会感觉到什么？', '敲响的音叉放进水里会溅起水花。']
      },
      {
        id: 'g4-sc-4', subject: 'science', tag: '营养与健康', level: 2,
        prompt: '为了均衡营养，下面哪种做法最科学？',
        options: ['荤素搭配、不挑食', '只吃肉不吃蔬菜', '每天把零食当正餐', '口渴只喝含糖饮料'],
        answer: 0,
        explain: '合理膳食要求食物多样、谷类为主、荤素搭配、少油少糖。',
        hints: ['身体需要多种营养素，不能只靠单一食物。', '挑食容易导致营养不均衡。']
      }
    ]
  };
});
