/* PlayLearn 题库包 · 五年级提高包（语数英科 60 题） */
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
    desc: '精选 60 题：经典古诗、说明方法、小数乘除、简易方程与多边形面积、光热生态科学。',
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
        id: 'g5-ch-5', subject: 'chinese', tag: '古诗名句', level: 1,
        prompt: '“明月松间照，清泉石上流”出自唐代诗人王维的哪首诗？',
        options: ['《山居秋暝》', '《送元二使安西》', '《九月九日忆山东兄弟》', '《鹿柴》'],
        answer: 0,
        explain: '出自王维《山居秋暝》，描绘雨后秋山清幽宁静的月夜景色。',
        hints: ['诗名里带有“山居”和“秋”字。', '首句是“空山新雨后，天气晚来秋”。']
      },
      {
        id: 'g5-ch-6', subject: 'chinese', tag: '说明方法', level: 2,
        prompt: '“约一百三十万个地球的体积才能抵得上一个太阳。”这句话主要运用了哪两种说明方法？',
        options: ['列数字、作比较', '打比方、举例子', '分类别、下定义', '摹状貌、作引用'],
        answer: 0,
        explain: '用具体数字“一百三十万个”是列数字，把太阳和地球的体积对比是作比较。',
        hints: ['既有具体数字，又拿地球和太阳比大小。', '数字 + 对比。']
      },
      {
        id: 'g5-ch-7', subject: 'chinese', tag: '民间故事', level: 1,
        prompt: '下面哪一个不属于中国古代“四大民间传说”？',
        options: ['《精卫填海》', '《牛郎织女》', '《孟姜女哭长城》', '《白蛇传》'],
        answer: 0,
        explain: '中国四大民间传说是《牛郎织女》《孟姜女》《梁山伯与祝英台》《白蛇传》；《精卫填海》是上古神话。',
        hints: ['四大民间传说中还有《梁山伯与祝英台》。', '有一个是出自《山海经》的神话故事。']
      },
      {
        id: 'g5-ch-8', subject: 'chinese', tag: '名言警句', level: 2,
        prompt: '“莫等闲，白了少年头，空悲切”是哪位爱国将领《满江红》中的名句？',
        options: ['岳飞', '文天祥', '辛弃疾', '戚继光'],
        answer: 0,
        explain: '南宋抗金名将岳飞在《满江红》中告诫人们珍惜青春时光、奋发有为。',
        hints: ['成语“精忠报国”就是形容他的。', '他是南宋抗金名将。']
      },
      {
        id: 'g5-ch-9', subject: 'chinese', tag: '字词辨析', level: 2,
        prompt: '下列词语中，感情色彩与其他三个不同（属于贬义词）的是？',
        options: ['诡计多端', '足智多谋', '呕心沥血', '精益求精'],
        answer: 0,
        explain: '“诡计多端”形容坏主意很多，是贬义词；足智多谋、呕心沥血都是褒义词。',
        hints: ['找一个用来形容坏人或不好行为的词。', '“诡计”通常指狡猾的坏主意。']
      },
      {
        id: 'g5-ch-10', subject: 'chinese', tag: '文学常识', level: 2,
        prompt: '被称为“史家之绝唱，无韵之离骚”的我国第一部纪传体通史是？',
        options: ['《史记》', '《资治通鉴》', '《汉书》', '《论语》'],
        answer: 0,
        explain: '西汉司马迁撰写的《史记》是我国第一部纪传体通史，鲁迅给予它极高评价。',
        hints: ['作者是西汉的司马迁。', '《将相和》《鸿门宴》等故事都出自这部书。']
      },
      {
        id: 'g5-ch-11', subject: 'chinese', tag: '古诗名句', level: 1,
        prompt: '“青箬笠，绿蓑衣，斜风细雨不须归”描写的是哪位渔翁的悠然生活，作者是？',
        options: ['张志和', '王维', '孟浩然', '杜牧'],
        answer: 0,
        explain: '出自唐代张志和《渔歌子》，前两句是“西塞山前白鹭飞，桃花流水鳜鱼肥”。',
        hints: ['词牌名是《渔歌子》。', '作者姓张，唐代词人。']
      },
      {
        id: 'g5-ch-12', subject: 'chinese', tag: '汉字演变', level: 1,
        prompt: '我国目前已发现的最早的成熟文字、刻在龟甲和兽骨上的是？',
        options: ['甲骨文', '小篆', '楷书', '行书'],
        answer: 0,
        explain: '商代甲骨文刻在龟甲与兽骨上，是汉字发展史上的重要源头。',
        hints: ['“甲”指龟甲，“骨”指兽骨。', '商朝用来占卜记事的文字。']
      },
      {
        id: 'g5-ch-13', subject: 'chinese', tag: '歇后语', level: 1,
        prompt: '歇后语“外甥打灯笼”的下半句是？',
        options: ['照旧（照舅）', '一清二白', '名声在外', '节节高'],
        answer: 0,
        explain: '利用谐音，“照舅”谐音“照旧”，表示和原来一样没有改变。',
        hints: ['外甥帮谁打灯笼？', '利用了谐音双关。']
      },
      {
        id: 'g5-ch-14', subject: 'chinese', tag: '名著常识', level: 2,
        prompt: '“景阳冈打虎”“倒拔垂杨柳”这些经典情节出自古典名著？',
        options: ['《水浒传》', '《三国演义》', '《西游记》', '《红楼梦》'],
        answer: 0,
        explain: '武松景阳冈打虎、鲁智深倒拔垂杨柳都是施耐庵《水浒传》的著名桥段。',
        hints: ['描写梁山一百零八位好汉的故事。', '人物有武松、鲁智深、宋江等。']
      },
      {
        id: 'g5-ch-15', subject: 'chinese', tag: '古诗名句', level: 2,
        prompt: '“遗民泪尽胡尘里，南望王师又一年”出自陆游的哪首诗？',
        options: ['《秋夜将晓出篱门迎凉有感》', '《示儿》', '《游山西村》', '《十一月四日风雨大作》'],
        answer: 0,
        explain: '陆游在这首诗中写北方沦陷区百姓年复一年盼望南宋军队收复失地的悲痛。',
        hints: ['前两句是“三万里河东入海，五千仞岳上摩天”。', '诗名很长，写于秋夜天快亮时。']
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
        id: 'g5-ma-5', subject: 'math', tag: '小数除法', level: 1,
        prompt: '计算 4.8 ÷ 0.6 的结果是多少？',
        options: ['8', '0.8', '80', '6'],
        answer: 0,
        explain: '被除数和除数同时扩大 10 倍变成 48 ÷ 6 = 8。',
        hints: ['把 0.6 变成 6，4.8 也要同步变成 48。', '48 除以 6 等于几？']
      },
      {
        id: 'g5-ma-6', subject: 'math', tag: '梯形面积', level: 2,
        prompt: '一个梯形的上底是 4 厘米，下底是 8 厘米，高是 5 厘米，它的面积是多少平方厘米？',
        options: ['30 平方厘米', '60 平方厘米', '40 平方厘米', '20 平方厘米'],
        answer: 0,
        explain: '梯形面积 = (上底 + 下底) × 高 ÷ 2 = (4 + 8) × 5 ÷ 2 = 30（平方厘米）。',
        hints: ['先算上底加下底：4 + 8 = 12。', '乘以高 5 后别忘了除以 2。']
      },
      {
        id: 'g5-ma-7', subject: 'math', tag: '长方体体积', level: 2,
        prompt: '一个长方体纸盒长 6 厘米、宽 4 厘米、高 5 厘米，它的体积是多少立方厘米？',
        options: ['120 立方厘米', '148 立方厘米', '60 立方厘米', '15 立方厘米'],
        answer: 0,
        explain: '长方体体积 = 长 × 宽 × 高 = 6 × 4 × 5 = 120（立方厘米）。',
        hints: ['体积公式是长乘宽乘高。', '可以先算 4 × 5 = 20，再乘 6。']
      },
      {
        id: 'g5-ma-8', subject: 'math', tag: '最大公因数', level: 2,
        prompt: '18 和 24 的最大公因数是多少？',
        options: ['6', '3', '12', '72'],
        answer: 0,
        explain: '18 的因数有 1,2,3,6,9,18；24 的因数有 1,2,3,4,6,8,12,24，最大公因数是 6。',
        hints: ['公因数必须同时能整除 18 和 24。', '12 不能整除 18，往下找 6。']
      },
      {
        id: 'g5-ma-9', subject: 'math', tag: '异分母分数加减', level: 2,
        prompt: '计算 1/2 + 1/3 的结果是多少？',
        options: ['5/6', '2/5', '1/6', '3/5'],
        answer: 0,
        explain: '先通分：1/2 = 3/6，1/3 = 2/6，相加得 3/6 + 2/6 = 5/6。',
        hints: ['分母 2 和 3 的最小公倍数是 6。', '把它们都化成以 6 为分母的分数再加。']
      },
      {
        id: 'g5-ma-10', subject: 'math', tag: '植树问题', level: 2,
        prompt: '在一条长 100 米的小路一旁栽树，每隔 10 米栽一棵，两端都栽，一共要栽多少棵树？',
        options: ['11 棵', '10 棵', '9 棵', '12 棵'],
        answer: 0,
        explain: '间隔数 = 100 ÷ 10 = 10（个），两端都栽时棵数 = 间隔数 + 1 = 11（棵）。',
        hints: ['先算一共有多少个 10 米的间隔。', '两端都栽，树比间隔多 1 棵。']
      },
      {
        id: 'g5-ma-11', subject: 'math', tag: '平行四边形面积', level: 1,
        prompt: '一个平行四边形的底是 12 厘米，对应的高是 7 厘米，它的面积是多少平方厘米？',
        options: ['84 平方厘米', '42 平方厘米', '38 平方厘米', '19 平方厘米'],
        answer: 0,
        explain: '平行四边形面积 = 底 × 高 = 12 × 7 = 84（平方厘米）。',
        hints: ['割补后可以拼成一个长 12 厘米、宽 7 厘米的长方形。', '直接用底乘高。']
      },
      {
        id: 'g5-ma-12', subject: 'math', tag: '最小公倍数', level: 2,
        prompt: '6 和 8 的最小公倍数是多少？',
        options: ['24', '12', '48', '16'],
        answer: 0,
        explain: '6 的倍数有 6,12,18,24…；8 的倍数有 8,16,24…，最小公倍数是 24。',
        hints: ['先列举 8 的倍数：8、16、24……', '看哪一个最早能被 6 整除。']
      },
      {
        id: 'g5-ma-13', subject: 'math', tag: '正方体表面积', level: 2,
        prompt: '一个正方体的棱长是 4 厘米，它的表面积是多少平方厘米？',
        options: ['96 平方厘米', '64 平方厘米', '48 平方厘米', '16 平方厘米'],
        answer: 0,
        explain: '正方体有 6 个完全相同的正方形面，表面积 = 4 × 4 × 6 = 96（平方厘米）。',
        hints: ['先算 1 个面的面积：4 × 4 = 16。', '正方体一共有 6 个面。']
      },
      {
        id: 'g5-ma-14', subject: 'math', tag: '3的倍数特征', level: 1,
        prompt: '下面哪一个数同时是 2、3、5 的倍数？',
        options: ['30', '25', '24', '45'],
        answer: 0,
        explain: '同时是 2 和 5 的倍数个位必须是 0，且各位数字之和能被 3 整除，只有 30 满足。',
        hints: ['同时是 2 和 5 的倍数，个位一定是几？', '30 ÷ 3 = 10。']
      },
      {
        id: 'g5-ma-15', subject: 'math', tag: '分数与小数', level: 1,
        prompt: '分数 3/4 化成小数是多少？',
        options: ['0.75', '0.34', '0.25', '0.8'],
        answer: 0,
        explain: '3 ÷ 4 = 0.75（记住常用互化：1/4=0.25，1/2=0.5，3/4=0.75）。',
        hints: ['用分子 3 除以分母 4。', '1/4 是 0.25，3 个 0.25 是多少？']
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
        id: 'g5-en-5', subject: 'english', tag: '序数词', level: 1,
        prompt: '英语中表示“第三”的序数词是哪一个？',
        options: ['third', 'three', 'thirteen', 'thirty'],
        answer: 0,
        explain: 'first 第一，second 第二，third 第三；three 是基数词“三”。',
        hints: ['基数词 three 对应的序数词是特殊变化。', '简写为 3rd。']
      },
      {
        id: 'g5-en-6', subject: 'english', tag: '情态动词', level: 1,
        prompt: '— Can you play the piano? — Yes, I ______.',
        options: ['can', 'do', 'am', 'is'],
        answer: 0,
        explain: '用 Can you ...? 提问，肯定回答用 Yes, I can.。',
        hints: ['问句开头的词是 Can。', '用什么词问，回答通常也用同一个词呼应。']
      },
      {
        id: 'g5-en-7', subject: 'english', tag: '名词性物主代词', level: 2,
        prompt: 'This blue schoolbag is not mine. It is ______ (她的).',
        options: ['hers', 'her', 'she', 'him'],
        answer: 0,
        explain: '句末没有名词，要用名词性物主代词 hers（= her schoolbag）。',
        hints: ['后面没有再接 schoolbag 了。', 'mine 对应 hers。']
      },
      {
        id: 'g5-en-8', subject: 'english', tag: '月份词汇', level: 1,
        prompt: '中国国庆节在十月一日，“十月”的英文单词是？',
        options: ['October', 'August', 'September', 'November'],
        answer: 0,
        explain: 'August 八月，September 九月，October 十月，November 十一月。',
        hints: ['缩写是 Oct.。', '以字母 O 开头。']
      },
      {
        id: 'g5-en-9', subject: 'english', tag: '频度副词', level: 2,
        prompt: 'Which word means “总是，一直” in English?',
        options: ['always', 'sometimes', 'never', 'seldom'],
        answer: 0,
        explain: 'always 总是，sometimes 有时，seldom 很少，never 从不。',
        hints: ['频度最高（100%）的副词。', '以 al- 开头。']
      },
      {
        id: 'g5-en-10', subject: 'english', tag: '祈使句', level: 2,
        prompt: '在图书馆里看到提示牌 “Keep quiet!”，它的意思是？',
        options: ['保持安静！', '靠右行走！', '排队等候！', '禁止饮食！'],
        answer: 0,
        explain: 'keep 保持，quiet 安静的，合起来是“保持安静”。',
        hints: ['quiet 的意思是“安静的”。', '图书馆最常见的规则提醒。']
      },
      {
        id: 'g5-en-11', subject: 'english', tag: '星期词汇', level: 1,
        prompt: '英语中表示“星期三”的单词是哪一个？',
        options: ['Wednesday', 'Tuesday', 'Thursday', 'Monday'],
        answer: 0,
        explain: 'Monday 周一，Tuesday 周二，Wednesday 周三，Thursday 周四。',
        hints: ['缩写是 Wed.。', '以字母 W 开头。']
      },
      {
        id: 'g5-en-12', subject: 'english', tag: 'There be 句型', level: 2,
        prompt: 'There ______ two tall trees in front of the house.',
        options: ['are', 'is', 'am', 'be'],
        answer: 0,
        explain: 'There be 句型遵循就近原则，后面 two tall trees 是复数，所以用 are。',
        hints: ['看看后面的名词 two tall trees 是单数还是复数。', '复数搭配 are。']
      },
      {
        id: 'g5-en-13', subject: 'english', tag: '食物味道', level: 1,
        prompt: '英文单词 “delicious” 常用来夸奖食物，它的意思是？',
        options: ['美味的', '酸的', '苦的', '冰冷的'],
        answer: 0,
        explain: 'delicious 表示“美味的、可口的”。',
        hints: ['吃到特别好吃的饭菜时会说 It is so delicious!。', '表示很好吃。']
      },
      {
        id: 'g5-en-14', subject: 'english', tag: '节日词汇', level: 1,
        prompt: '“Children\'s Day” 在中国是哪一天？',
        options: ['6 月 1 日', '10 月 1 日', '5 月 1 日', '9 月 10 日'],
        answer: 0,
        explain: 'Children\'s Day 是儿童节，中国的国际儿童节在 6 月 1 日（June 1st）。',
        hints: ['children 的意思是“孩子们”。', '属于小朋友自己的节日。']
      },
      {
        id: 'g5-en-15', subject: 'english', tag: '动词短语', level: 2,
        prompt: '“打扫房间”用英文短语表达最恰当的是？',
        options: ['clean the room', 'wash the clothes', 'cook dinner', 'watch TV'],
        answer: 0,
        explain: 'clean 打扫，room 房间；wash the clothes 洗衣服，cook dinner 做晚饭。',
        hints: ['room 是“房间”。', 'clean 表示清洁、打扫。']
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
      },
      {
        id: 'g5-sc-5', subject: 'science', tag: '光的反射', level: 1,
        prompt: '我们能在平静的湖面上看到岸边大树的倒影，这主要利用了光的什么现象？',
        options: ['光的反射', '光的色散', '光的直射', '光的吸收'],
        answer: 0,
        explain: '平静的水面像平面镜一样将大树的光反射到人眼中，形成清晰的倒影。',
        hints: ['照镜子也是同样的光学原理。', '光线碰到水面被“弹”了回来。']
      },
      {
        id: 'g5-sc-6', subject: 'science', tag: '种子发芽', level: 1,
        prompt: '绿豆种子发芽必须具备的外界条件是水分、适宜的温度和什么？',
        options: ['充足的空气', '强烈的阳光', '肥沃的土壤', '化肥'],
        answer: 0,
        explain: '种子发芽需要一定的水分、适宜的温度和充足的空气；光照和土壤不是发芽的必需条件。',
        hints: ['把种子完全泡在没氧气的深水里容易烂掉。', '和动物呼吸一样需要的气体。']
      },
      {
        id: 'g5-sc-7', subject: 'science', tag: '沉浮原理', level: 2,
        prompt: '一块实心橡皮泥放进水里会下沉，把它捏成空心小船后却能浮在水面，这是因为？',
        options: ['排开水的体积变大，受到的浮力增大', '橡皮泥变轻了', '水的重量增加了', '地球引力消失了'],
        answer: 0,
        explain: '做成船形后排开水的体积大大增加，获得的浮力大于重力，所以能浮起来。',
        hints: ['橡皮泥的质量没有变。', '船形占据了更大的水中空间，浮力变大了。']
      },
      {
        id: 'g5-sc-8', subject: 'science', tag: '人体健康', level: 1,
        prompt: '人体血液循环的动力器官，就像一台不停工作的“水泵”一样的是？',
        options: ['心脏', '肺', '胃', '肝脏'],
        answer: 0,
        explain: '心脏通过有节律的收缩和舒张，将血液泵送到全身各个器官。',
        hints: ['把手放在左胸口能感觉到它咚咚跳动。', '负责推动血液循环。']
      },
      {
        id: 'g5-sc-9', subject: 'science', tag: '水土保持', level: 2,
        prompt: '为了减少雨水对山坡土地的侵蚀、防止水土流失，最有效的做法是？',
        options: ['植树造林、保护植被', '把草木全部砍光', '把山坡修得更陡峭', '往河里倾倒垃圾'],
        answer: 0,
        explain: '植物的枝叶能减缓雨滴冲击，根系能牢牢抓住土壤，有效防止水土流失。',
        hints: ['树根像一张大网一样抓着泥土。', '多栽树种草。']
      },
      {
        id: 'g5-sc-10', subject: 'science', tag: '计时工具', level: 2,
        prompt: '我国古代利用太阳照射下物体影子方向和长短变化来计时的仪器是？',
        options: ['日晷', '水钟', '沙漏', '机械摆钟'],
        answer: 0,
        explain: '日晷（guǐ）通过太阳投影在刻度盘上的位置来判断时间，是我国古代重要的计时工具。',
        hints: ['名字里有一个“日”字。', '阴天或晚上没有太阳时它就不能用。']
      },
      {
        id: 'g5-sc-11', subject: 'science', tag: '光的折射', level: 2,
        prompt: '把一根直筷子斜插进盛满清水的玻璃杯里，从侧面看筷子好像在水面处“弯折”了，这是因为？',
        options: ['光的折射', '光的直线传播', '筷子真的弯了', '磁力作用'],
        answer: 0,
        explain: '光从水中斜射入空气时传播方向发生偏折，这种现象叫光的折射。',
        hints: ['光穿过水和空气两种不同介质的交界面。', '叫作“折射”。']
      },
      {
        id: 'g5-sc-12', subject: 'science', tag: '摆的规律', level: 2,
        prompt: '在单摆实验中，改变下面哪个因素会明显改变摆每分钟摆动的快慢？',
        options: ['摆绳的长度', '摆锤的轻重', '摆锤的颜色', '实验的时间'],
        answer: 0,
        explain: '单摆的摆动快慢只与摆绳长度有关：摆绳越短摆得越快，摆绳越长摆得越慢，与摆锤轻重无关。',
        hints: ['伽利略发现摆的等时性与摆锤重量无关。', '绳子越短，来回摆一趟越快。']
      },
      {
        id: 'g5-sc-13', subject: 'science', tag: '地形地貌', level: 1,
        prompt: '地球内部圈层从外到内依次分为地壳、地幔和什么？',
        options: ['地核', '大气层', '海洋', '岩石圈'],
        answer: 0,
        explain: '地球内部像煮熟的鸡蛋：最外层薄薄的蛋壳是地壳，蛋白是地幔，最里面的蛋黄是地核。',
        hints: ['最中心、温度最高的核心部分。', '名字里带“核”字。']
      },
      {
        id: 'g5-sc-14', subject: 'science', tag: '温室效应', level: 2,
        prompt: '为了减缓全球气候变暖、践行低碳生活，下面哪种做法值得提倡？',
        options: ['绿色出行、节约用电和垃圾分类', '夏天把空调开到最低且开着窗', '大量使用一次性塑料袋', '房间没人也一直开着灯'],
        answer: 0,
        explain: '节约能源、绿色出行和植树造林能减少二氧化碳排放，保护地球生态。',
        hints: ['减少不必要的能源浪费。', '选择环保低碳的行为。']
      },
      {
        id: 'g5-sc-15', subject: 'science', tag: '水的三态循环', level: 1,
        prompt: '江河湖海里的水变成水蒸气升到高空遇冷变成云，再落回地面成为雨雪，这个过程叫做？',
        options: ['自然界的水循环', '食物链', '地壳运动', '热传导'],
        answer: 0,
        explain: '在太阳辐射和重力作用下，水在陆地、海洋和大气之间不断蒸发、凝结、降水，形成水循环。',
        hints: ['水在天空和地面之间周而复始地流动。', '名字里有“水”和“循环”。']
      }
    ]
  };
});
