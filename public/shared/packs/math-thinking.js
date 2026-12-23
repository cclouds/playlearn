/* PlayLearn 题库包 · 专题：数学思维与应用题（数学 12 题） */
(function (root, factory) {
  const pack = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = pack;
  } else if (root.PlayLearnQuestions && typeof root.PlayLearnQuestions.registerPack === 'function') {
    root.PlayLearnQuestions.registerPack(pack);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  return {
    id: 'math-thinking',
    name: '专题：数学思维与应用题',
    category: 'topic',
    grade: '数学专题',
    desc: '巧算、植树间隔、周期规律、和差倍与图形推理，锻炼解题思路。',
    defaultEnabled: false,
    questions: [
      {
        id: 'tp-mt-1', subject: 'math', tag: '植树问题', level: 1,
        prompt: '在一条长 20 米的小路一旁种树，每隔 5 米种一棵，两端都种，一共要种几棵树？',
        options: ['5 棵', '4 棵', '6 棵', '3 棵'],
        answer: 0,
        explain: '共有 20 ÷ 5 = 4 个间隔，两端都种时棵数 = 间隔数 + 1 = 5 棵。',
        hints: ['先算 20 米里有几个 5 米的间隔。', '两端都种，树的棵数比间隔多 1。']
      },
      {
        id: 'tp-mt-2', subject: 'math', tag: '排队问题', level: 0,
        prompt: '同学们排成一队做操，乐乐从前往后数排第 5，从后往前数排第 6，这一队一共有多少人？',
        options: ['10 人', '11 人', '9 人', '12 人'],
        answer: 0,
        explain: '5 + 6 - 1 = 10（人），因为乐乐被数了两次，要减去 1。',
        hints: ['把 5 和 6 加起来后，乐乐被算了几次？', '重复算了 1 次，记得减 1。']
      },
      {
        id: 'tp-mt-3', subject: 'math', tag: '周期规律', level: 1,
        prompt: '彩灯按“红、黄、蓝、绿”的顺序循环排列，第 15 盏彩灯是什么颜色？',
        options: ['蓝色', '红色', '黄色', '绿色'],
        answer: 0,
        explain: '4 盏为一组，15 ÷ 4 = 3（组）……3（盏），第 3 种颜色是蓝色。',
        hints: ['先看每组有几盏灯。', '用 15 除以 4，看余数是几。']
      },
      {
        id: 'tp-mt-4', subject: 'math', tag: '巧算', level: 0,
        prompt: '算一算：99 + 99 + 2 = ？',
        options: ['200', '198', '199', '202'],
        answer: 0,
        explain: '把 2 拆成 1 + 1，分别凑给两个 99，变成 100 + 100 = 200。',
        hints: ['99 离 100 只差 1。', '把 2 分给两个 99 凑整。']
      },
      {
        id: 'tp-mt-5', subject: 'math', tag: '和倍问题', level: 2,
        prompt: '哥哥和弟弟共有 24 本绘本，哥哥的本数是弟弟的 3 倍，弟弟有几本？',
        options: ['6 本', '8 本', '9 本', '12 本'],
        answer: 0,
        explain: '把弟弟看作 1 份，哥哥是 3 份，一共 4 份，每份 24 ÷ 4 = 6（本）。',
        hints: ['弟弟 1 份，哥哥 3 份，加起来一共几份？', '用总数 24 除以总份数 4。']
      },
      {
        id: 'tp-mt-6', subject: 'math', tag: '锯木头问题', level: 1,
        prompt: '把一根木头锯成 4 段，每锯一次需要 3 分钟，一共需要几分钟？',
        options: ['9 分钟', '12 分钟', '6 分钟', '15 分钟'],
        answer: 0,
        explain: '锯成 4 段只需要锯 4 - 1 = 3 次，3 × 3 = 9（分钟）。',
        hints: ['锯 1 次可以分成 2 段，锯成 4 段要锯几次？', '次数比段数少 1。']
      },
      {
        id: 'tp-mt-7', subject: 'math', tag: '图形周长', level: 2,
        prompt: '用两个边长都是 4 厘米的正方形拼成一个长方形，这个长方形的周长是多少厘米？',
        options: ['24 厘米', '32 厘米', '16 厘米', '20 厘米'],
        answer: 0,
        explain: '拼成的长方形长 8 厘米、宽 4 厘米，周长 = (8 + 4) × 2 = 24 厘米（比原来少了 2 条贴合边）。',
        hints: ['拼好后长变成了 8 厘米，宽还是 4 厘米。', '长方形周长 = (长 + 宽) × 2。']
      },
      {
        id: 'tp-mt-8', subject: 'math', tag: '数列规律', level: 1,
        prompt: '找规律填数：2、4、8、16、（ ），括号里应填几？',
        options: ['32', '24', '20', '30'],
        answer: 0,
        explain: '后一个数都是前一个数的 2 倍，16 × 2 = 32。',
        hints: ['看看相邻两个数之间是加几还是乘几。', '每个数都乘以 2 得到下一个数。']
      },
      {
        id: 'tp-mt-9', subject: 'math', tag: '还原问题', level: 2,
        prompt: '一个数先乘 2，再加上 6，结果是 20，这个数原来是多少？',
        options: ['7', '10', '8', '14'],
        answer: 0,
        explain: '倒推法：(20 - 6) ÷ 2 = 14 ÷ 2 = 7。',
        hints: ['从结果 20 往回算。', '先减去 6，再除以 2。']
      },
      {
        id: 'tp-mt-10', subject: 'math', tag: '年龄问题', level: 1,
        prompt: '今年妈妈比小红大 26 岁，5 年后妈妈比小红大多少岁？',
        options: ['26 岁', '31 岁', '21 岁', '30 岁'],
        answer: 0,
        explain: '年龄差永远不变，5 年后两人都长 5 岁，依然相差 26 岁。',
        hints: ['5 年后小红长 5 岁，妈妈也长 5 岁。', '两人的年龄差会改变吗？']
      },
      {
        id: 'tp-mt-11', subject: 'math', tag: '等量代换', level: 2,
        prompt: '1 个西瓜的重量等于 4 个苹果，1 个苹果等于 2 个橘子，1 个西瓜等于几个橘子？',
        options: ['8 个', '6 个', '10 个', '4 个'],
        answer: 0,
        explain: '4 × 2 = 8（个），1 个西瓜等于 8 个橘子。',
        hints: ['把每个苹果都换成 2 个橘子。', '4 个苹果能换几个橘子？']
      },
      {
        id: 'tp-mt-12', subject: 'math', tag: '时间推算', level: 1,
        prompt: '一场科普电影 14:20 开演，片长 1 小时 30 分钟，什么时间结束？',
        options: ['15:50', '15:30', '16:00', '15:40'],
        answer: 0,
        explain: '14 时 20 分 + 1 小时 30 分 = 15 时 50 分。',
        hints: ['先加 1 小时到 15:20。', '再加 30 分钟。']
      }
    ]
  };
});
