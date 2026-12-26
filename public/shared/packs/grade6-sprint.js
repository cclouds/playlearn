/* PlayLearn 题库包 · 六年级冲刺包（语数英科 60 题） */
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
    desc: '精选 60 题：文言诗词、分数百分数、圆与比例、英语过去式及简单机械与宇宙科学。',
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
        id: 'g6-ch-5', subject: 'chinese', tag: '古诗名句', level: 1,
        prompt: '“千磨万击还坚劲，任尔东西南北风”赞美的是哪种植物？',
        options: ['竹子', '梅花', '菊花', '松树'],
        answer: 0,
        explain: '出自清代郑燮《竹石》，赞美扎根岩缝的竹子坚韧不拔的品格。',
        hints: ['诗名是《竹石》。', '它有节、中空、四季常青。']
      },
      {
        id: 'g6-ch-6', subject: 'chinese', tag: '文言实词', level: 2,
        prompt: '《两小儿辩日》中“孔子不能决也”里的“决”是什么意思？',
        options: ['判断、决断', '决定出发', '决堤', '绝对'],
        answer: 0,
        explain: '“不能决也”意思是孔子也无法判断谁对谁错，体现了实事求是的态度。',
        hints: ['两个小孩争论太阳什么时候离人近，请孔子裁判。', '指作出判断。']
      },
      {
        id: 'g6-ch-7', subject: 'chinese', tag: '古诗名句', level: 2,
        prompt: '“随风潜入夜，润物细无声”出自唐代诗人杜甫的哪首诗？',
        options: ['《春夜喜雨》', '《江畔独步寻花》', '《绝句》', '《闻官军收河南河北》'],
        answer: 0,
        explain: '杜甫《春夜喜雨》写春雨在夜间悄然落下、滋润万物的喜悦之情。',
        hints: ['第一句是“好雨知时节，当春乃发生”。', '描写春天的夜雨。']
      },
      {
        id: 'g6-ch-8', subject: 'chinese', tag: '成语典故', level: 2,
        prompt: '“司空见惯”形容某事常见不足为奇，这个成语最初与哪位唐代诗人的诗句有关？',
        options: ['刘禹锡', '王勃', '李商隐', '孟浩然'],
        answer: 0,
        explain: '唐代诗人刘禹锡在宴席上写下“司空见惯浑闲事”，由此衍生出成语“司空见惯”。',
        hints: ['他也写过《望洞庭》《陋室铭》。', '姓刘。']
      },
      {
        id: 'g6-ch-9', subject: 'chinese', tag: '词牌常识', level: 2,
        prompt: '在“西江月·夜行黄沙道中”这个词题里，“西江月”属于什么？',
        options: ['词牌名', '题目', '作者号', '地名'],
        answer: 0,
        explain: '宋词标题前半部分通常是词牌名（决定格律曲调），后半部分“夜行黄沙道中”才是词题。',
        hints: ['类似《满江红》《水调歌头》《清平乐》。', '它规定了这首词的字数和平仄格式。']
      },
      {
        id: 'g6-ch-10', subject: 'chinese', tag: '名句哲理', level: 2,
        prompt: '“穷则变，变则通，通则久”出自我国哪部古老典籍，意在告诉我们要善于变革创新？',
        options: ['《周易》', '《诗经》', '《山海经》', '《本草纲目》'],
        answer: 0,
        explain: '出自《周易·系辞下》，意思是事物发展到极点就要变化，变化才能通达长久。',
        hints: ['也常简称为《易经》。', '“易”本身就有变化的意思。']
      },
      {
        id: 'g6-ch-11', subject: 'chinese', tag: '古诗名句', level: 1,
        prompt: '“黑云翻墨未遮山，白雨跳珠乱入船”描写的是西湖什么时候的景色？',
        options: ['夏天突如其来的阵雨', '春天的绵绵细雨', '秋天的红叶满山', '冬天的漫天大雪'],
        answer: 0,
        explain: '出自苏轼《六月二十七日望湖楼醉书》，形象描绘夏日骤雨如珍珠乱跳入船的奇景。',
        hints: ['农历六月底正是盛夏。', '乌云翻滚、大雨点像珍珠一样跳进船里。']
      },
      {
        id: 'g6-ch-12', subject: 'chinese', tag: '古诗名句', level: 2,
        prompt: '“大漠沙如雪，燕山月似钩”出自唐代诗人李贺的哪首诗？',
        options: ['《马诗》', '《凉州词》', '《塞下曲》', '《出塞》'],
        answer: 0,
        explain: '李贺《马诗》借渴望披挂金络脑、驰骋沙场的战马表达建功立业的抱负。',
        hints: ['后两句是“何当金络脑，快走踏清秋”。', '诗名里有一种动物。']
      },
      {
        id: 'g6-ch-13', subject: 'chinese', tag: '文言常识', level: 2,
        prompt: '《学弈》中两个人同时向弈秋学下棋，结果截然不同，这说明学习最关键的是？',
        options: ['专心致志，不可三心二意', '只需要聪明不用练习', '老师教得不一样', '下棋全靠运气'],
        answer: 0,
        explain: '出自《孟子·告子上》，一人专心致志，另一人总想着拉弓射天鹅，说明态度决定成效。',
        hints: ['其中一个人听讲时一心以为有鸿鹄将至。', '强调专注的态度。']
      },
      {
        id: 'g6-ch-14', subject: 'chinese', tag: '名言积累', level: 2,
        prompt: '“位卑未敢忘忧国”是哪位宋代爱国诗人的名句？',
        options: ['陆游', '苏轼', '欧阳修', '范仲淹'],
        answer: 0,
        explain: '出自陆游《病起书怀》，意思是虽然职位低微，但从未敢忘记忧虑国家大事。',
        hints: ['他也写过《示儿》。', '南宋高产的爱国诗人。']
      },
      {
        id: 'g6-ch-15', subject: 'chinese', tag: '传统文化', level: 1,
        prompt: '中国古代的“五音”指的是宫、商、角、徵和哪一个音？',
        options: ['羽', '风', '雅', '颂'],
        answer: 0,
        explain: '中国传统五声音阶为宫、商、角、徵（zhǐ）、羽，对应简谱 1、2、3、5、6。',
        hints: ['常说“五音不全”。', '名字像鸟的羽毛。']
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
        id: 'g6-ma-5', subject: 'math', tag: '圆的面积', level: 2,
        prompt: '一个圆的半径是 5 厘米，圆周率 π 取 3.14，它的面积是多少平方厘米？',
        options: ['78.5 平方厘米', '31.4 平方厘米', '15.7 平方厘米', '157 平方厘米'],
        answer: 0,
        explain: '圆的面积 S = πr² = 3.14 × 5² = 3.14 × 25 = 78.5（平方厘米）。',
        hints: ['面积公式是 π 乘以半径的平方。', '先算 5 × 5 = 25，再乘 3.14。']
      },
      {
        id: 'g6-ma-6', subject: 'math', tag: '负数认识', level: 1,
        prompt: '某天北京最低气温是 -4℃，最高气温是 6℃，这一天的温差是多少摄氏度？',
        options: ['10℃', '2℃', '6℃', '4℃'],
        answer: 0,
        explain: '从 -4℃ 升到 0℃ 上升了 4℃，再升到 6℃ 又上升了 6℃，共相差 4 + 6 = 10℃。',
        hints: ['在温度计上数一数从零下 4 度到零上 6 度有几格。', '6 - (-4) = 10。']
      },
      {
        id: 'g6-ma-7', subject: 'math', tag: '圆柱与圆锥', level: 2,
        prompt: '一个圆柱和一个圆锥等底等高，如果圆柱的体积是 36 立方厘米，那么圆锥的体积是多少？',
        options: ['12 立方厘米', '18 立方厘米', '108 立方厘米', '9 立方厘米'],
        answer: 0,
        explain: '等底等高的圆锥体积是圆柱体积的 1/3，所以 36 ÷ 3 = 12（立方厘米）。',
        hints: ['圆锥体积是等底等高圆柱的三分之一。', '36 除以 3 等于多少？']
      },
      {
        id: 'g6-ma-8', subject: 'math', tag: '比例尺', level: 2,
        prompt: '一幅地图的比例尺是 1 : 500000，图上 2 厘米表示实际距离多少千米？',
        options: ['10 千米', '100 千米', '1 千米', '5 千米'],
        answer: 0,
        explain: '实际距离 = 2 × 500000 = 1000000 厘米 = 10000 米 = 10 千米。',
        hints: ['1 千米 = 100000 厘米，500000 厘米 = 5 千米。', '图上 1 厘米代表 5 千米，2 厘米代表多少？']
      },
      {
        id: 'g6-ma-9', subject: 'math', tag: '解比例', level: 2,
        prompt: '在比例 4 : 5 = x : 20 中，x 等于多少？',
        options: ['16', '15', '25', '12'],
        answer: 0,
        explain: '根据比例的基本性质，5x = 4 × 20 = 80，解得 x = 16。',
        hints: ['外项之积等于内项之积。', '5 扩大到 20 是 4 倍，4 也要扩大 4 倍。']
      },
      {
        id: 'g6-ma-10', subject: 'math', tag: '百分数应用', level: 2,
        prompt: '一批树苗栽了 50 棵，成活了 48 棵，这批树苗的成活率是多少？',
        options: ['96%', '98%', '48%', '92%'],
        answer: 0,
        explain: '成活率 = 48 ÷ 50 × 100% = 0.96 × 100% = 96%。',
        hints: ['把 48/50 化成以 100 为分母的分数。', '分子分母同时乘以 2。']
      },
      {
        id: 'g6-ma-11', subject: 'math', tag: '分数乘法', level: 1,
        prompt: '一根绳子长 15 米，用去了它的 2/5，用去了多少米？',
        options: ['6 米', '9 米', '3 米', '10 米'],
        answer: 0,
        explain: '15 × 2/5 = 3 × 2 = 6（米）。',
        hints: ['把 15 米平均分成 5 份，每份 3 米。', '取其中的 2 份。']
      },
      {
        id: 'g6-ma-12', subject: 'math', tag: '倒数认识', level: 1,
        prompt: '下面哪两个数互为倒数（乘积等于 1）？',
        options: ['0.25 和 4', '0.5 和 5', '0 和 1', '2/3 和 2/3'],
        answer: 0,
        explain: '乘积是 1 的两个数互为倒数，0.25 × 4 = 1；0 没有倒数。',
        hints: ['把两个选项相乘，看看哪一组等于 1。', '0.25 就是 1/4。']
      },
      {
        id: 'g6-ma-13', subject: 'math', tag: '正反比例', level: 2,
        prompt: '当总路程一定时，汽车行驶的速度和所需的时间成什么比例关系？',
        options: ['反比例', '正比例', '不成比例', '相等关系'],
        answer: 0,
        explain: '速度 × 时间 = 路程（乘积一定），速度越快时间越短，成反比例关系。',
        hints: ['开得越快，花的时间越长还是越短？', '两个量的乘积一定成反比例。']
      },
      {
        id: 'g6-ma-14', subject: 'math', tag: '圆柱侧面积', level: 2,
        prompt: '把一个圆柱的侧面沿高剪开并展平，通常会得到一个什么平面图形？',
        options: ['长方形（或正方形）', '三角形', '梯形', '圆形'],
        answer: 0,
        explain: '圆柱侧面沿高展开后是一个长方形，长等于底面周长，宽等于圆柱的高。',
        hints: ['想想把饮料瓶上的商标纸竖着剪开摊平。', '是一个矩形。']
      },
      {
        id: 'g6-ma-15', subject: 'math', tag: '统计图表', level: 1,
        prompt: '要清楚地表示出各项支出占家庭总支出的百分比，最适合选用哪种统计图？',
        options: ['扇形统计图', '折线统计图', '条形统计图', '点阵图'],
        answer: 0,
        explain: '扇形统计图最擅长反映部分与整体之间的百分比关系；折线图看增减变化，条形图看数量多少。',
        hints: ['像切大圆饼一样分成一块块比例。', '名字里有“扇形”。']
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
        id: 'g6-en-5', subject: 'english', tag: '一般过去时', level: 1,
        prompt: 'She ______ a great storybook last night.',
        options: ['read', 'reads', 'reading', 'is reading'],
        answer: 0,
        explain: 'last night 表示昨晚，read 的过去式拼写仍为 read（发音变为 /red/）。',
        hints: ['时间状语是 last night（昨晚）。', 'read 是不规则动词，过去式和原形拼写相同。']
      },
      {
        id: 'g6-en-6', subject: 'english', tag: '最高级', level: 2,
        prompt: 'Mount Qomolangma is the ______ mountain in the world.',
        options: ['highest', 'high', 'higher', 'tall'],
        answer: 0,
        explain: 'in the world 表示范围，前面有定冠词 the，要用最高级 highest。',
        hints: ['看到 the ... in the world 要用最高级。', '形容词最高级通常以 -est 结尾。']
      },
      {
        id: 'g6-en-7', subject: 'english', tag: '交通方式', level: 1,
        prompt: 'My father usually goes to work ______ subway.',
        options: ['by', 'on', 'in', 'with'],
        answer: 0,
        explain: '“by + 交通工具（不加冠词）”表示乘坐某种交通工具，如 by subway、by bus。',
        hints: ['by bus / by bike / by train 都用同一个介词。', '两个字母组成的介词。']
      },
      {
        id: 'g6-en-8', subject: 'english', tag: '动词短语', level: 2,
        prompt: 'Turn left at the bookstore, and you can see the hospital. 其中 “Turn left” 的意思是？',
        options: ['向左转', '向右转', '直走', '停下来'],
        answer: 0,
        explain: 'turn left 向左转，turn right 向右转，go straight 直走。',
        hints: ['left 表示“左边”。', '问路指路时最常用的表达。']
      },
      {
        id: 'g6-en-9', subject: 'english', tag: '职业词汇', level: 1,
        prompt: 'A person who flies a plane is called a ______.',
        options: ['pilot', 'coach', 'scientist', 'fisherman'],
        answer: 0,
        explain: 'pilot 飞行员，coach 教练，scientist 科学家，fisherman 渔民。',
        hints: ['flies a plane 意思是“驾驶飞机”。', '飞行员的英文单词。']
      },
      {
        id: 'g6-en-10', subject: 'english', tag: '连词用法', level: 2,
        prompt: 'I like summer ______ I can go swimming with my friends.',
        options: ['because', 'but', 'or', 'so'],
        answer: 0,
        explain: '后半句说明喜欢夏天的原因，所以用表示“因为”的连词 because。',
        hints: ['前后两句是因果关系，后面是原因。', '表示“因为”的英文词。']
      },
      {
        id: 'g6-en-11', subject: 'english', tag: '一般过去时', level: 1,
        prompt: '— Did you see a film last weekend? — No, I ______.',
        options: ["didn't", "don't", "wasn't", "can't"],
        answer: 0,
        explain: 'Did 开头的一般过去时疑问句，否定回答用 No, I didn\'t.。',
        hints: ['问句开头的助动词是 Did。', '过去时的否定缩写。']
      },
      {
        id: 'g6-en-12', subject: 'english', tag: '情绪形容词', level: 1,
        prompt: '看到坏人欺负小动物，你感到非常生气，“生气的”用英文怎么说？',
        options: ['angry', 'afraid', 'worried', 'excited'],
        answer: 0,
        explain: 'angry 生气的，afraid 害怕的，worried 担心的，excited 兴奋的。',
        hints: ['经典游戏《愤怒的小鸟》叫 Angry Birds。', '以字母 a 开头。']
      },
      {
        id: 'g6-en-13', subject: 'english', tag: '动名词用法', level: 2,
        prompt: 'My sister likes ______ pictures in her free time.',
        options: ['drawing', 'draw', 'draws', 'drew'],
        answer: 0,
        explain: 'like doing sth. 表示长期的兴趣爱好，动词要用 -ing 形式 drawing。',
        hints: ['like 后面表达爱好常接动词的 -ing 形式。', 'draw 加 ing。']
      },
      {
        id: 'g6-en-14', subject: 'english', tag: '比较级', level: 2,
        prompt: 'A whale is much ______ than a goldfish.',
        options: ['heavier', 'heavy', 'heaviest', 'lighter'],
        answer: 0,
        explain: 'than 表示比较，heavy 以“辅音字母 + y”结尾，变比较级要改 y 为 i 再加 er，即 heavier。',
        hints: ['鲸鱼比金鱼重得多。', 'heavy 变比较级要改 y 为 i 加 er。']
      },
      {
        id: 'g6-en-15', subject: 'english', tag: '生活短语', level: 1,
        prompt: '过马路时看到红灯亮了，交通规则提醒我们：Stop and ______ at a red light.',
        options: ['wait', 'go', 'run', 'jump'],
        answer: 0,
        explain: 'Stop and wait at a red light（红灯停并等待），Go at a green light（绿灯行）。',
        hints: ['红灯时要停下来做什么？', 'wait 表示“等待”。']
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
      },
      {
        id: 'g6-sc-5', subject: 'science', tag: '电磁铁', level: 2,
        prompt: '增加电磁铁线圈的缠绕匝数（电池数量不变），电磁铁的磁力会怎样变化？',
        options: ['磁力变大', '磁力变小', '磁力消失', '没有变化'],
        answer: 0,
        explain: '电磁铁的磁力大小与电流强弱（电池节数）和线圈匝数有关，匝数越多磁力越强。',
        hints: ['线圈绕得越多，产生的磁场越强。', '正向增强。']
      },
      {
        id: 'g6-sc-6', subject: 'science', tag: '能量转化', level: 1,
        prompt: '家庭中使用的电风扇通电转动时，主要是把电能转化成了什么能量？',
        options: ['机械能（动能）', '光能', '化学能', '核能'],
        answer: 0,
        explain: '电风扇的电动机将电能主要转化为扇叶转动的机械能。',
        hints: ['扇叶呼呼转起来，产生了运动。', '物体运动具有的能量。']
      },
      {
        id: 'g6-sc-7', subject: 'science', tag: '日食现象', level: 2,
        prompt: '发生日食时，太阳、地球、月球三者的位置关系是怎样的？',
        options: ['月球在太阳和地球之间', '地球在太阳和月球之间', '太阳在地球和月球之间', '三者呈直角排列'],
        answer: 0,
        explain: '月球运行到太阳和地球之间、三者成一条直线时，月球挡住太阳光，就形成日食。',
        hints: ['是谁挡住了我们看太阳的光？', '月球跑到中间去了。']
      },
      {
        id: 'g6-sc-8', subject: 'science', tag: '酸碱反应', level: 2,
        prompt: '把小苏打和白醋混合在一起会产生大量气泡，这种气体主要是？',
        options: ['二氧化碳', '氧气', '氢气', '氮气'],
        answer: 0,
        explain: '小苏打（碳酸氢钠）与白醋（醋酸）发生化学反应生成大量二氧化碳气体，能使燃着的火柴熄灭。',
        hints: ['它比空气重，不支持燃烧。', '汽水冒泡、呼出的气体里也有它。']
      },
      {
        id: 'g6-sc-9', subject: 'science', tag: '建筑结构', level: 1,
        prompt: '铁塔、桥梁支架中大量使用三角形框架，这是因为三角形具有什么特点？',
        options: ['稳定性最好，不易变形', '最省材料且可以随便折叠', '重量最轻', '能自动发电'],
        answer: 0,
        explain: '三角形三条边长度固定后形状唯一，具有极高的稳定性，是工程结构中最稳固的形状。',
        hints: ['四边形一推就歪，三角形推不动。', '最稳固的平面图形。']
      },
      {
        id: 'g6-sc-10', subject: 'science', tag: '生物多样性', level: 2,
        prompt: '绿色植物进行光合作用时，主要吸收空气中的二氧化碳，并释放出哪种气体？',
        options: ['氧气', '水蒸气', '一氧化碳', '甲烷'],
        answer: 0,
        explain: '绿色植物在阳光下通过光合作用吸收二氧化碳和水，制造有机物并释放氧气。',
        hints: ['这是人类和动物呼吸最离不开的气体。', '森林因此被称为“地球之肺”。']
      },
      {
        id: 'g6-sc-11', subject: 'science', tag: '滑轮原理', level: 2,
        prompt: '旗杆顶端安装的定滑轮，在升国旗时主要起什么作用？',
        options: ['改变用力的方向（向下拉使红旗向上升）', '省一半的力', '自动产生电能', '增加红旗重量'],
        answer: 0,
        explain: '定滑轮不省力也不费力，但能改变施力方向，让我们站在地面往下拉就能把旗升上去。',
        hints: ['升旗手是站在地面往下拉绳子的。', '定滑轮不省力，但很方便。']
      },
      {
        id: 'g6-sc-12', subject: 'science', tag: '星座常识', level: 1,
        prompt: '在北半球晴朗的夜空中，由七颗亮星组成、形状像一只大勺子的著名星群是？',
        options: ['北斗七星', '南十字星', '猎户座腰带', '仙后座'],
        answer: 0,
        explain: '北斗七星位于大熊座，顺着勺口两颗星延长约 5 倍距离就能找到北极星。',
        hints: ['利用它可以轻松找到北极星辨别北方。', '名字里有“斗”和“七”。']
      },
      {
        id: 'g6-sc-13', subject: 'science', tag: '清洁能源', level: 1,
        prompt: '下面哪一组能源全部属于可再生清洁能源？',
        options: ['太阳能、风能、水能', '煤炭、石油、天然气', '汽油、柴油、焦炭', '煤炭、风能、石油'],
        answer: 0,
        explain: '太阳能、风能、水能取之不尽且污染极小，属于可再生清洁能源；煤、石油、天然气是不可再生化石能源。',
        hints: ['排除煤炭和石油等化石燃料。', '阳光、风和流水每天都有。']
      },
      {
        id: 'g6-sc-14', subject: 'science', tag: '遗传与变异', level: 2,
        prompt: '俗话说“种瓜得瓜，种豆得豆”，这主要体现了生物的什么现象？',
        options: ['遗传现象', '变异现象', '冬眠现象', '光合作用'],
        answer: 0,
        explain: '子代与亲代之间保持相似的特征称为遗传；“一母生九子，连母十个样”则体现变异。',
        hints: ['后代和父代长得非常像。', '与“变异”相对的概念。']
      },
      {
        id: 'g6-sc-15', subject: 'science', tag: '微生物应用', level: 1,
        prompt: '蒸馒头、烤面包时面团会变得蓬松多孔，通常加入并发挥作用的微生物是？',
        options: ['酵母菌', '病毒', '草履虫', '变形虫'],
        answer: 0,
        explain: '酵母菌发酵产生二氧化碳气体，受热膨胀后使面团内部形成许多均匀的小气孔。',
        hints: ['厨房里发面用的“发酵粉”主要成分就是它。', '名字里带“酵”字。']
      }
    ]
  };
});
