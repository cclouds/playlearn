/* PlayLearn 题库包 · 六年级冲刺包（语数英科 16 题） */
(function (root, factory) {
  const pack = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = pack;
  } else if (root.PlayLearnQuestions && typeof root.PlayLearnQuestions.registerPack === 'function') {
    root.PlayLearnQuestions.registerPack(pack);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  return {
    id: 'grade6-sprint',
    name: '六年级冲刺包',
    category: 'grade',
    grade: '六年级',
    gradeNum: 6,
    desc: '文言诗词、分数百分数、圆与比例、英语过去式及简单机械与宇宙科学。',
    defaultEnabled: false,
    questions: [
      {
        id: 'g6-ch-1', subject: 'chinese', tag: '文言常识', level: 2,
        prompt: '成语“高山流水”最早用来形容伯牙与锺子期之间的什么关系？',
        options: ['知音难觅的深厚情谊', '势均力敌的赛场对手', '师徒相承的武艺传承', '远行游子的思乡之情'],
        answer: 0,
        explain: '伯牙善鼓琴，锺子期善听，“高山流水”由此成为知音的代称。',
        hints: ['伯牙弹琴，只有锺子期能听懂琴声里的志向。', '常说“高山流水遇知音”。']
      },
      {
        id: 'g6-ch-2', subject: 'chinese', tag: '古诗名句', level: 1,
        prompt: '“粉骨碎身浑不怕，要留清白在人间”出自于谦的哪首咏物诗？',
        options: ['《石灰吟》', '《墨梅》', '《马诗》', '《竹石》'],
        answer: 0,
        explain: '明代于谦《石灰吟》借石灰烧制过程表达坚守高洁情操的志向。',
        hints: ['诗中描写了石头在烈火中烧制的过程。', '这种建筑材料是白色的。']
      },
      {
        id: 'g6-ch-3', subject: 'chinese', tag: '修辞辨析', level: 2,
        prompt: '“难道我们不应该珍惜宝贵的光阴吗？”这句话运用了什么修辞手法？',
        options: ['反问', '设问', '排比', '借代'],
        answer: 0,
        explain: '用疑问形式表达确定的肯定意思，只问不答，属于反问。',
        hints: ['句子里有“难道……吗？”。', '答案已经明明白白藏在问题里了。']
      },
      {
        id: 'g6-ch-4', subject: 'chinese', tag: '文学常识', level: 2,
        prompt: '中国古典四大名著中，以“草船借箭”“三顾茅庐”等故事闻名的是？',
        options: ['《三国演义》', '《水浒传》', '《西游记》', '《红楼梦》'],
        answer: 0,
        explain: '“草船借箭”“三顾茅庐”都是《三国演义》中诸葛亮的经典故事。',
        hints: ['故事里有刘备、诸葛亮、曹操等人物。', '描写魏蜀吴三国争雄。']
      },
      {
        id: 'g6-ma-1', subject: 'math', tag: '百分数', level: 1,
        prompt: '一件商品原价 200 元，打八折（按原价的 80%）出售，现价是多少元？',
        options: ['160 元', '180 元', '120 元', '40 元'],
        answer: 0,
        explain: '200 × 80% = 200 × 0.8 = 160（元）。',
        hints: ['打八折就是原价乘 0.8。', '先算 200 × 8 = 1600，再去掉一个 0。']
      },
      {
        id: 'g6-ma-2', subject: 'math', tag: '圆的周长', level: 2,
        prompt: '一个圆的直径是 10 厘米，圆周率 π 取 3.14，它的周长是多少厘米？',
        options: ['31.4 厘米', '62.8 厘米', '78.5 厘米', '15.7 厘米'],
        answer: 0,
        explain: '圆的周长 C = πd = 3.14 × 10 = 31.4（厘米）。',
        hints: ['圆的周长 = π × 直径。', '3.14 乘以 10 小数点向右移一位。']
      },
      {
        id: 'g6-ma-3', subject: 'math', tag: '比与比例', level: 2,
        prompt: '把 12 : 18 化成最简整数比是？',
        options: ['2 : 3', '3 : 4', '4 : 6', '6 : 9'],
        answer: 0,
        explain: '12 和 18 的最大公因数是 6，前后项同时除以 6 得 2 : 3。',
        hints: ['找 12 和 18 都能除以的最大数。', '同时除以 6。']
      },
      {
        id: 'g6-ma-4', subject: 'math', tag: '分数除法', level: 2,
        prompt: '算一算：3/4 ÷ 3/8 = ？',
        options: ['2', '1/2', '9/32', '4'],
        answer: 0,
        explain: '除以一个不为 0 的数等于乘它的倒数：3/4 × 8/3 = 2。',
        hints: ['把除法变成乘以 3/8 的倒数 8/3。', '分子分母先约分。']
      },
      {
        id: 'g6-en-1', subject: 'english', tag: '一般过去时', level: 1,
        prompt: 'I ______ to the science museum with my family yesterday.',
        options: ['went', 'go', 'going', 'goes'],
        answer: 0,
        explain: 'yesterday 表示“昨天”，动词要用一般过去式，go 的过去式是 went。',
        hints: ['时间词是 yesterday（昨天）。', 'go 的过去式是不规则变化。']
      },
      {
        id: 'g6-en-2', subject: 'english', tag: '比较级', level: 1,
        prompt: 'An elephant is much ______ than a rabbit.',
        options: ['bigger', 'big', 'biggest', 'small'],
        answer: 0,
        explain: '句子中有 than（比），要用形容词比较级 bigger。',
        hints: ['看到 than 表示两者比较。', 'big 双写 g 加 er。']
      },
      {
        id: 'g6-en-3', subject: 'english', tag: '一般将来时', level: 2,
        prompt: 'What are you going to do tomorrow? 最恰当的回答是？',
        options: ['I am going to visit my grandparents.', 'I visited the park yesterday.', 'I am reading now.', 'It was sunny.'],
        answer: 0,
        explain: 'be going to 询问明天的计划，回答也要用一般将来时。',
        hints: ['tomorrow 表示明天。', '找同样用 going to 回答将来的句子。']
      },
      {
        id: 'g6-en-4', subject: 'english', tag: '疑问词辨析', level: 2,
        prompt: '______ is your brother? — He is 1.65 meters tall.',
        options: ['How tall', 'How heavy', 'How old', 'How long'],
        answer: 0,
        explain: '回答是身高 1.65 米，提问身高用 How tall。',
        hints: ['tall 表示“高”。', 'heavy 问体重，old 问年龄。']
      },
      {
        id: 'g6-sc-1', subject: 'science', tag: '简单机械', level: 1,
        prompt: '用撬棍撬动大石头时，撬棍主要利用了哪种简单机械原理？',
        options: ['杠杆', '定滑轮', '磁铁', '电路'],
        answer: 0,
        explain: '撬棍有支点、用力点和阻力点，属于省力杠杆。',
        hints: ['阿基米德说过“给我一个支点”。', '跷跷板也是同一类机械。']
      },
      {
        id: 'g6-sc-2', subject: 'science', tag: '太阳系', level: 1,
        prompt: '太阳系八大行星中，体积最大的是哪一颗行星？',
        options: ['木星', '地球', '火星', '水星'],
        answer: 0,
        explain: '木星是太阳系中体积和质量最大的气态巨行星。',
        hints: ['它表面有著名的大红斑。', '名字里带“木”字。']
      },
      {
        id: 'g6-sc-3', subject: 'science', tag: '物质变化', level: 2,
        prompt: '下面哪种现象产生了新物质，属于化学变化？',
        options: ['铁钉生锈', '冰块融化', '把纸撕成碎片', '盐溶解在水中'],
        answer: 0,
        explain: '铁钉生锈生成了红褐色的氧化铁（新物质），属于化学变化；其余三种只有形态变化。',
        hints: ['化学变化一定生成了不同于原来的新物质。', '铁锈还能直接变回亮晶晶的铁钉吗？']
      },
      {
        id: 'g6-sc-4', subject: 'science', tag: '微生物', level: 2,
        prompt: '观察洋葱表皮细胞等微小结构时，实验室里通常使用的仪器是？',
        options: ['显微镜', '望远镜', '指南针', '温度计'],
        answer: 0,
        explain: '显微镜能将微小物体放大几十到上千倍，用于观察细胞和微生物。',
        hints: ['望远镜看远处，看极小的细胞用什么？', '名字里有“微”字。']
      }
    ]
  };
});
