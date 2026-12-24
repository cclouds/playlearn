/* PlayLearn 题库包 · 五年级提高包（语数英科 16 题） */
(function (root, factory) {
  const pack = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = pack;
  } else if (root.PlayLearnQuestions && typeof root.PlayLearnQuestions.registerPack === 'function') {
    root.PlayLearnQuestions.registerPack(pack);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  return {
    id: 'grade5-advance',
    name: '五年级提高包',
    category: 'grade',
    grade: '五年级',
    gradeNum: 5,
    desc: '经典古诗、说明方法、小数乘除、简易方程与多边形面积、光热生态科学。',
    defaultEnabled: false,
    questions: [
      {
        id: 'g5-ch-1', subject: 'chinese', tag: '古诗名句', level: 1,
        prompt: '“月落乌啼霜满天，江枫渔火对愁眠”出自张继的哪首诗？',
        options: ['《枫桥夜泊》', '《泊船瓜洲》', '《山居秋暝》', '《长相思》'],
        answer: 0,
        explain: '唐代诗人张继《枫桥夜泊》写秋夜停船苏州枫桥时的所见所感。',
        hints: ['后两句提到了“姑苏城外寒山寺”。', '诗名里有一座“枫桥”。']
      },
      {
        id: 'g5-ch-2', subject: 'chinese', tag: '说明方法', level: 1,
        prompt: '“太阳离我们约有一亿五千万千米远。”这句话主要运用了什么说明方法？',
        options: ['列数字', '打比方', '作比较', '举例子'],
        answer: 0,
        explain: '用具体数据“一亿五千万千米”准确说明距离，属于列数字。',
        hints: ['句子里出现了一个具体的距离数字。', '用数据来说明事物特征的方法。']
      },
      {
        id: 'g5-ch-3', subject: 'chinese', tag: '成语典故', level: 2,
        prompt: '“负荆请罪”这个成语故事的主人公是廉颇和哪位大臣？',
        options: ['蔺相如', '诸葛亮', '周瑜', '岳飞'],
        answer: 0,
        explain: '战国时期赵国大将廉颇背着荆条向蔺相如请罪，成就将相和的佳话。',
        hints: ['故事出自《史记》，和“完璧归赵”是同一位人物。', '姓蔺。']
      },
      {
        id: 'g5-ch-4', subject: 'chinese', tag: '诗词理解', level: 2,
        prompt: '“王师北定中原日，家祭无忘告乃翁”表达了诗人陆游怎样的情感？',
        options: ['渴望祖国统一的爱国情怀', '思念远方好友的离愁', '赞美春天花草的喜悦', '隐居山林的悠闲心情'],
        answer: 0,
        explain: '出自陆游《示儿》，临终仍挂念收复失地、国家统一，爱国情深。',
        hints: ['“王师北定中原”指军队收复北方失地。', '这是陆游临终留给儿子的诗。']
      },
      {
        id: 'g5-ma-1', subject: 'math', tag: '小数乘法', level: 1,
        prompt: '计算 0.25 × 40 的结果是多少？',
        options: ['10', '1', '100', '0.1'],
        answer: 0,
        explain: '25 × 40 = 1000，因数共有两位小数，小数点左移两位得 10。',
        hints: ['先算 25 × 4 = 100。', '0.25 × 4 = 1，再乘 10。']
      },
      {
        id: 'g5-ma-2', subject: 'math', tag: '简易方程', level: 1,
        prompt: '方程 3x + 6 = 21 的解是 x = ？',
        options: ['5', '6', '7', '9'],
        answer: 0,
        explain: '两边同时减 6 得 3x = 15，再同时除以 3 得 x = 5。',
        hints: ['先把 6 移到右边：21 - 6 = 15。', '3 乘几等于 15？']
      },
      {
        id: 'g5-ma-3', subject: 'math', tag: '多边形面积', level: 2,
        prompt: '一个三角形的底是 10 厘米，高是 6 厘米，它的面积是多少平方厘米？',
        options: ['30 平方厘米', '60 平方厘米', '16 平方厘米', '20 平方厘米'],
        answer: 0,
        explain: '三角形面积 = 底 × 高 ÷ 2 = 10 × 6 ÷ 2 = 30（平方厘米）。',
        hints: ['两个完全一样的三角形可以拼成一个平行四边形。', '别忘了除以 2。']
      },
      {
        id: 'g5-ma-4', subject: 'math', tag: '因数与倍数', level: 2,
        prompt: '下面四个数中，哪一个是质数（素数）？',
        options: ['17', '15', '21', '27'],
        answer: 0,
        explain: '17 只有 1 和它本身两个因数，是质数；15=3×5、21=3×7、27=3×9 都是合数。',
        hints: ['质数只有 1 和它本身两个因数。', '看看哪个数不能被 3 整除。']
      },
      {
        id: 'g5-en-1', subject: 'english', tag: '星期与计划', level: 1,
        prompt: '“你周末经常做什么？”用英文怎么问？',
        options: ['What do you often do on the weekend?', 'Where is the weekend?', 'When do you get up?', 'How many weekends?'],
        answer: 0,
        explain: 'What do you often do on the weekend? 用于询问周末常做的活动。',
        hints: ['often 表示“经常”，weekend 表示“周末”。', '问“做什么”用 What。']
      },
      {
        id: 'g5-en-2', subject: 'english', tag: '季节表达', level: 1,
        prompt: '英文单词 “autumn” 对应一年中的哪个季节？',
        options: ['秋天', '春天', '夏天', '冬天'],
        answer: 0,
        explain: 'spring 春天，summer 夏天，autumn/fall 秋天，winter 冬天。',
        hints: ['树叶变黄落下的季节。', '美式英语也常说 fall。']
      },
      {
        id: 'g5-en-3', subject: 'english', tag: '现在进行时', level: 2,
        prompt: 'Look! The boys ______ football on the playground.',
        options: ['are playing', 'is playing', 'play', 'played'],
        answer: 0,
        explain: 'Look! 提示动作正在发生，主语 The boys 是复数，用 are playing。',
        hints: ['Look! 表示“看！正在发生”，要用 be + 动词ing。', 'The boys 是复数，be 动词用 are。']
      },
      {
        id: 'g5-en-4', subject: 'english', tag: '介词用法', level: 2,
        prompt: 'We have an English class ______ Monday morning.',
        options: ['on', 'in', 'at', 'for'],
        answer: 0,
        explain: '具体到某一天的上午/下午/晚上，时间介词要用 on。',
        hints: ['星期几前面通常用哪个介词？', 'on 用于具体某一天。']
      },
      {
        id: 'g5-sc-1', subject: 'science', tag: '光的传播', level: 1,
        prompt: '在同种均匀介质（如空气）中，光是沿着什么路线传播的？',
        options: ['直线', '曲线', '折线', '螺旋线'],
        answer: 0,
        explain: '光在同种均匀介质中沿直线传播，小孔成像和影子的形成都证明了这一点。',
        hints: ['想想手电筒照出的光柱。', '影子的形成说明光不会自己拐弯。']
      },
      {
        id: 'g5-sc-2', subject: 'science', tag: '热传递', level: 1,
        prompt: '把金属勺放进热汤里，过一会儿勺柄也烫手了，这种传热方式主要是？',
        options: ['热传导', '热辐射', '浮力', '磁感应'],
        answer: 0,
        explain: '热量沿着固体金属从高温一端直接传到低温一端，属于热传导。',
        hints: ['金属是热的良导体。', '热量顺着勺子本身一步步“传”上来。']
      },
      {
        id: 'g5-sc-3', subject: 'science', tag: '食物链', level: 2,
        prompt: '在“草 → 兔 → 狐狸”这条食物链中，绿色植物“草”属于什么角色？',
        options: ['生产者', '消费者', '分解者', '捕食者'],
        answer: 0,
        explain: '绿色植物能通过光合作用自己制造养分，是生态系统中的生产者。',
        hints: ['食物链的起点总是绿色植物。', '它能自己“生产”食物。']
      },
      {
        id: 'g5-sc-4', subject: 'science', tag: '地球自转', level: 2,
        prompt: '地球绕地轴自转一周大约需要多长时间，从而形成昼夜交替？',
        options: ['24 小时（1 天）', '30 天（1 个月）', '365 天（1 年）', '12 小时'],
        answer: 0,
        explain: '地球自转周期约为 24 小时，带来白昼与黑夜的交替；公转一周约 365 天带来四季变化。',
        hints: ['从今天日出到明天日出大约隔多久？', '一天有多少小时？']
      }
    ]
  };
});
