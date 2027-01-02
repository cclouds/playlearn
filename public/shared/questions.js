/* 精灵岛冒险 · 三年级全科题库（语文/数学/英语/科学）+ 数学动态出题 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlayLearnQuestions = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const BUILTIN_QUESTIONS = {
    chinese: [
      {
        id: 'ch-q1', subject: 'chinese', tag: '古诗',
        prompt: '《山行》中“停车坐爱枫林晚”的下一句是什么？',
        options: ['霜叶红于二月花', '白云生处有人家', '荷尽已无擎雨盖', '碧水东流至此回'],
        answer: 0,
        explain: '杜牧《山行》：停车坐爱枫林晚，霜叶红于二月花。'
      },
      {
        id: 'ch-q2', subject: 'chinese', tag: '古诗',
        prompt: '“两岸青山相对出，孤帆一片日边来”描写的是哪座山？',
        options: ['天门山', '庐山', '泰山', '敬亭山'],
        answer: 0,
        explain: '出自李白《望天门山》，描写天门山的雄奇景色。'
      },
      {
        id: 'ch-q3', subject: 'chinese', tag: '古诗',
        prompt: '“爆竹声中一岁除，春风送暖入屠苏”描写的是哪个传统节日？',
        options: ['春节', '清明节', '端午节', '中秋节'],
        answer: 0,
        explain: '出自王安石《元日》，描写古代农历正月初一春节的热闹景象。'
      },
      {
        id: 'ch-q4', subject: 'chinese', tag: '古诗',
        prompt: '“泥融飞燕子，沙暖睡鸳鸯”描写的是什么季节？',
        options: ['春季', '夏季', '秋季', '冬季'],
        answer: 0,
        explain: '出自杜甫《绝句》，冰雪融化、燕子飞来，是明丽的春天。'
      },
      {
        id: 'ch-q5', subject: 'chinese', tag: '古诗',
        prompt: '“欲把西湖比西子，淡妆浓抹总相宜”的作者是谁？',
        options: ['苏轼', '李白', '杜甫', '白居易'],
        answer: 0,
        explain: '出自苏轼《饮湖上初晴后雨》。'
      },
      {
        id: 'ch-q6', subject: 'chinese', tag: '成语',
        prompt: '形容秋天树林被染成五颜六色的成语是？',
        options: ['层林尽染', '春暖花开', '冰天雪地', '烈日炎炎'],
        answer: 0,
        explain: '“层林尽染”形容山上一层层的树林像染过一样，常用来描写秋景。'
      },
      {
        id: 'ch-q7', subject: 'chinese', tag: '寓言成语',
        prompt: '宋国农夫捡到一只撞死在树桩上的兔子，从此不耕地天天等兔子，这个寓言叫？',
        options: ['守株待兔', '掩耳盗铃', '刻舟求剑', '画蛇添足'],
        answer: 0,
        explain: '《守株待兔》告诉我们不能心存侥幸，要靠踏实努力。'
      },
      {
        id: 'ch-q8', subject: 'chinese', tag: '词语',
        prompt: '下列哪个词语与“五谷丰登”一样，都是描写秋天的？',
        options: ['金桂飘香', '莺歌燕舞', '骄阳似火', '鹅毛大雪'],
        answer: 0,
        explain: '桂花在秋天开放，“金桂飘香”是描写秋天的四字词语。'
      },
      {
        id: 'ch-q9', subject: 'chinese', tag: '近反义词',
        prompt: '“谦虚”的反义词是哪一个？',
        options: ['骄傲', '虚心', '认真', '勇敢'],
        answer: 0,
        explain: '谦虚的反义词是骄傲。'
      },
      {
        id: 'ch-q10', subject: 'chinese', tag: '修辞',
        prompt: '“星星是夜空的纽扣。”这句话运用了什么修辞手法？',
        options: ['比喻', '拟人', '排比', '夸张'],
        answer: 0,
        explain: '把“星星”比作“纽扣”，这是比喻句。'
      },
      {
        id: 'ch-q11', subject: 'chinese', tag: '词语积累',
        prompt: '下面哪个成语和身体部位无关？',
        options: ['秋高气爽', '提心吊胆', '手忙脚乱', '面红耳赤'],
        answer: 0,
        explain: '提心吊胆、手忙脚乱、面红耳赤都含有人体部位字，秋高气爽没有。'
      },
      {
        id: 'ch-q12', subject: 'chinese', tag: '病句修改',
        prompt: '下面哪句话没有语病？',
        options: [
          '他穿着一件蓝色的上衣，戴着一顶红色的帽子。',
          '他穿着一件蓝色的上衣和一顶红色的帽子。',
          '我估计他今天一定不会来。',
          '菜园里种着西红柿、黄瓜、西瓜和茄子等蔬菜。'
        ],
        answer: 0,
        explain: '帽子不能用“穿”，要搭配“戴”；“估计”和“一定”矛盾；西瓜是水果不是蔬菜。'
      },
      {
        id: 'ch-q13', subject: 'chinese', tag: '字音字形',
        prompt: '“假日”的“假”和下面哪个词里的“假”读音相同？',
        options: ['放假', '真假', '假如', '假山'],
        answer: 0,
        explain: '“假日”和“放假”都读 jià；真假、假如、假山读 jiǎ。'
      },
      {
        id: 'ch-q14', subject: 'chinese', tag: '古诗',
        prompt: '“竹外桃花三两枝，春江水暖鸭先知”出自苏轼的哪首诗？',
        options: ['《惠崇春江晚景》', '《清明》', '《九月九日忆山东兄弟》', '《绝句》'],
        answer: 0,
        explain: '这首题画诗是苏轼写的《惠崇春江晚景》。'
      },
      {
        id: 'ch-q15', subject: 'chinese', tag: '成语',
        prompt: '“井底之蛙”这个成语用来比喻什么样的人？',
        options: ['见识短浅的人', '游泳很厉害的人', '力气很大的人', '说话很快的人'],
        answer: 0,
        explain: '青蛙坐在井底只看见井口那么大的天，比喻目光短浅、见识狭窄。'
      },
      {
        id: 'ch-q16', subject: 'chinese', tag: '传统文化',
        prompt: '“独在异乡为异客，每逢佳节倍思亲”中的“佳节”指的是？',
        options: ['重阳节', '元宵节', '端午节', '中秋节'],
        answer: 0,
        explain: '王维《九月九日忆山东兄弟》中农历九月初九是重阳节。'
      },
      {
        id: 'ch-q17', subject: 'chinese', tag: '古诗', level: 1,
        prompt: '“朝辞白帝彩云间，千里江陵一日还”出自李白的哪首诗？',
        options: ['《早发白帝城》', '《望天门山》', '《望庐山瀑布》', '《静夜思》'],
        answer: 0,
        explain: '出自李白《早发白帝城》，表现船行长江三峡的轻快与诗人喜悦的心情。',
        hints: ['诗句开头提到了“白帝”和早晨出发（朝辞）。', '诗名里有“白帝城”。']
      },
      {
        id: 'ch-q18', subject: 'chinese', tag: '修辞', level: 1,
        prompt: '“风儿轻轻地抚摸着小草的脸庞。”这句话运用了什么修辞手法？',
        options: ['拟人', '比喻', '反问', '夸张'],
        answer: 0,
        explain: '把风和小草当成人来写，“抚摸”“脸庞”赋予了它们人的动作和特征，属于拟人。',
        hints: ['风会“抚摸”，小草有“脸庞”，像谁一样？', '把事物当成人来写。']
      },
      {
        id: 'ch-q19', subject: 'chinese', tag: '传统文化', level: 1,
        prompt: '我国古代的“文房四宝”指的是笔、墨、纸和什么？',
        options: ['砚', '书', '画', '印'],
        answer: 0,
        explain: '文房四宝指毛笔、墨、宣纸、砚台，是中国传统书画书写工具。',
        hints: ['用来研墨的石头器皿。', '读音是 yàn。']
      },
      {
        id: 'ch-q20', subject: 'chinese', tag: '寓言成语', level: 2,
        prompt: '《陶罐和铁罐》的故事告诉我们一个什么道理？',
        options: ['每个人都有长处和短处，要善于看到别人的长处', '铁罐比陶罐更坚硬所以最厉害', '东西越贵越好', '陶罐永远不会碎'],
        answer: 0,
        explain: '骄傲的铁罐最终氧化消失，谦虚的陶罐却保存下来，说明要正视自己的短处、尊重他人长处。',
        hints: ['铁罐总是嘲笑陶罐易碎，最后结果怎样？', '尺有所短，寸有所长。']
      }
    ],

    math: [
      {
        id: 'ma-q1', subject: 'math', tag: '时间换算',
        prompt: '小明 8:35 开始写作业，经过 40 分钟写完，写完时是几点几分？',
        options: ['9:15', '9:05', '9:25', '8:75'],
        answer: 0,
        explain: '35 分 + 40 分 = 75 分 = 1 小时 15 分，8 时 + 1 小时 15 分 = 9:15。'
      },
      {
        id: 'ma-q2', subject: 'math', tag: '周长',
        prompt: '一个长方形花坛长 12 米，宽 8 米，绕花坛走一圈是多少米？',
        options: ['40 米', '20 米', '96 米', '32 米'],
        answer: 0,
        explain: '长方形周长 = (长 + 宽) × 2 = (12 + 8) × 2 = 40 米。'
      },
      {
        id: 'ma-q3', subject: 'math', tag: '面积',
        prompt: '一张正方形手工纸的边长是 9 厘米，它的面积是多少平方厘米？',
        options: ['81 平方厘米', '36 平方厘米', '18 平方厘米', '72 平方厘米'],
        answer: 0,
        explain: '正方形面积 = 边长 × 边长 = 9 × 9 = 81 平方厘米。'
      },
      {
        id: 'ma-q4', subject: 'math', tag: '单位换算',
        prompt: '3 千米 500 米合起来是多少米？',
        options: ['3500 米', '3050 米', '350 米', '800 米'],
        answer: 0,
        explain: '1 千米 = 1000 米，3 千米 = 3000 米，再加 500 米就是 3500 米。'
      },
      {
        id: 'ma-q5', subject: 'math', tag: '分数初步',
        prompt: '把一个披萨平均分成 8 块，小刚吃了 3 块，还剩下这个披萨的几分之几？',
        options: ['5/8', '3/8', '5/3', '1/8'],
        answer: 0,
        explain: '一共 8 块，吃了 3 块，还剩 8 - 3 = 5 块，即 5/8。'
      },
      {
        id: 'ma-q6', subject: 'math', tag: '两步应用题',
        prompt: '每盒彩笔 15 元，买 4 盒彩笔，付给收银员 100 元，应找回多少元？',
        options: ['40 元', '60 元', '45 元', '35 元'],
        answer: 0,
        explain: '4 盒共 15 × 4 = 60 元，100 - 60 = 40 元。'
      },
      {
        id: 'ma-q7', subject: 'math', tag: '倍数问题',
        prompt: '动物园里有 9 只猴子，小鸟的数量是猴子的 6 倍，猴子和小鸟一共有多少只？',
        options: ['63 只', '54 只', '45 只', '15 只'],
        answer: 0,
        explain: '小鸟有 9 × 6 = 54 只，一共 54 + 9 = 63 只。'
      },
      {
        id: 'ma-q8', subject: 'math', tag: '有余数除法',
        prompt: '29 个苹果，每 4 个装一袋，至少需要多少个袋子才能全部装完？',
        options: ['8 个', '7 个', '6 个', '9 个'],
        answer: 0,
        explain: '29 ÷ 4 = 7 袋余 1 个，剩下的 1 个也需要 1 个袋子，共 8 个袋子。'
      },
      {
        id: 'ma-q9', subject: 'math', tag: '年月日',
        prompt: '下面哪个月份有 31 天？',
        options: ['8 月', '4 月', '6 月', '9 月'],
        answer: 0,
        explain: '1、3、5、7、8、10、12 月都是大月，各有 31 天。'
      },
      {
        id: 'ma-q10', subject: 'math', tag: '方向与位置',
        prompt: '面向太阳升起的东方站立，你的左手边是什么方向？',
        options: ['北方', '南方', '西方', '东南方'],
        answer: 0,
        explain: '面东背西，左北右南。'
      },
      {
        id: 'ma-q11', subject: 'math', tag: '小数初步',
        prompt: '一支铅笔 0.8 元，一块橡皮 1.5 元，买这两样一共花多少元？',
        options: ['2.3 元', '1.3 元', '2.2 元', '2.5 元'],
        answer: 0,
        explain: '0.8 + 1.5 = 2.3 元（8 角 + 1 元 5 角 = 2 元 3 角）。'
      },
      {
        id: 'ma-q12', subject: 'math', tag: '周长反推',
        prompt: '用一根 36 厘米长的铁丝围成一个正方形，这个正方形的边长是多少厘米？',
        options: ['9 厘米', '6 厘米', '12 厘米', '18 厘米'],
        answer: 0,
        explain: '正方形四条边相等，边长 = 36 ÷ 4 = 9 厘米。'
      },
      {
        id: 'ma-q13', subject: 'math', tag: '质量单位', level: 0,
        prompt: '一头大象约重 4 吨，4 吨等于多少千克？',
        options: ['4000 千克', '400 千克', '40 千克', '40000 千克'],
        answer: 0,
        explain: '1 吨 = 1000 千克，所以 4 吨 = 4000 千克。',
        hints: ['1 吨是多少千克？', '在 4 后面添三个 0。']
      },
      {
        id: 'ma-q14', subject: 'math', tag: '两位数乘法', level: 1,
        prompt: '学校报告厅每排有 25 个座位，一共有 12 排，报告厅能坐多少人？',
        options: ['300 人', '250 人', '325 人', '275 人'],
        answer: 0,
        explain: '25 × 12 = 25 × 4 × 3 = 100 × 3 = 300（人）。',
        hints: ['把 12 拆成 4 × 3，先算 25 × 4 = 100。', '100 再乘 3。']
      },
      {
        id: 'ma-q15', subject: 'math', tag: '平年闰年', level: 1,
        prompt: '下面哪一年是闰年（2 月有 29 天）？',
        options: ['2024 年', '2023 年', '2025 年', '2026 年'],
        answer: 0,
        explain: '公历年份是 4 的倍数（非整百年）就是闰年，2024 ÷ 4 = 506 没有余数。',
        hints: ['四年一闰，看看哪一年能被 4 整除。', '24 除以 4 正好除尽。']
      },
      {
        id: 'ma-q16', subject: 'math', tag: '24 时计时法', level: 1,
        prompt: '下午 3 时 45 分用 24 时计时法表示是？',
        options: ['15:45', '13:45', '3:45', '16:45'],
        answer: 0,
        explain: '下午时间换算成 24 时计时法要加 12 小时：3 + 12 = 15，即 15:45。',
        hints: ['下午时间在小时上加 12。', '3 加 12 等于 15。']
      },
      {
        id: 'ma-q17', subject: 'math', tag: '面积单位换算', level: 2,
        prompt: '3 平方米等于多少平方分米？',
        options: ['300 平方分米', '30 平方分米', '3000 平方分米', '30000 平方分米'],
        answer: 0,
        explain: '相邻两个常用面积单位之间的进率是 100，1 平方米 = 100 平方分米，3 平方米 = 300 平方分米。',
        hints: ['1 米 = 10 分米，10 × 10 = 100。', '面积单位进率是 100 哦。']
      },
      {
        id: 'ma-q18', subject: 'math', tag: '三位数除以一位数', level: 1,
        prompt: '把 248 本图书平均分给 4 个班，每个班分到多少本？',
        options: ['62 本', '64 本', '52 本', '61 本'],
        answer: 0,
        explain: '240 ÷ 4 = 60，8 ÷ 4 = 2，合起来 60 + 2 = 62（本）。',
        hints: ['把 248 拆成 240 和 8 分别除以 4。', '60 加 2 等于多少？']
      },
      {
        id: 'ma-q19', subject: 'math', tag: '分数加减', level: 1,
        prompt: '计算 3/7 + 2/7 = ？',
        options: ['5/7', '5/14', '1/7', '6/7'],
        answer: 0,
        explain: '同分母分数相加，分母不变，分子相加：(3 + 2)/7 = 5/7。',
        hints: ['分母 7 保持不变。', '只把分子 3 和 2 加起来。']
      },
      {
        id: 'ma-q20', subject: 'math', tag: '集合重叠', level: 2,
        prompt: '三（1）班参加绘画组的有 12 人，参加书法组的有 10 人，两项都参加的有 4 人，参加这两项的一共有多少人？',
        options: ['18 人', '22 人', '14 人', '26 人'],
        answer: 0,
        explain: '12 + 10 - 4 = 18（人），两项都参加的 4 人被算了两次，要减去 4。',
        hints: ['把 12 和 10 加起来后，有 4 个人被重复数了。', '22 减去重复的 4 人。']
      }
    ],

    english: [
      {
        id: 'en-q1', subject: 'english', tag: '单词 · 动物', speakText: 'elephant',
        prompt: '单词 "elephant" 的中文意思是什么？',
        options: ['大象', '长颈鹿', '老虎', '熊猫'],
        answer: 0,
        explain: 'elephant 表示“大象”。'
      },
      {
        id: 'en-q2', subject: 'english', tag: '单词 · 颜色', speakText: 'orange',
        prompt: '下面哪个单词表示“橙色 / 橙子”？',
        options: ['orange', 'purple', 'brown', 'yellow'],
        answer: 0,
        explain: 'orange 既可以表示橙色，也可以表示橙子。'
      },
      {
        id: 'en-q3', subject: 'english', tag: '单词 · 文具', speakText: 'eraser',
        prompt: '你想向同学借一块“橡皮”，应该说哪个单词？',
        options: ['eraser', 'ruler', 'pencil', 'crayon'],
        answer: 0,
        explain: 'eraser 橡皮，ruler 尺子，pencil 铅笔，crayon 蜡笔。'
      },
      {
        id: 'en-q4', subject: 'english', tag: '日常对话', speakText: 'Nice to meet you!',
        prompt: '别人对你说 "Nice to meet you!"，你最礼貌的回答是？',
        options: ['Nice to meet you, too!', 'Good night!', 'I am ten.', 'Here you are.'],
        answer: 0,
        explain: '初次见面说“很高兴见到你”，回答“我也很高兴见到你！”。'
      },
      {
        id: 'en-q5', subject: 'english', tag: '单词 · 家庭', speakText: 'grandmother',
        prompt: '"grandmother" 指的是家里的哪位亲人？',
        options: ['奶奶 / 外婆', '爷爷 / 外公', '阿姨 / 姑姑', '姐姐'],
        answer: 0,
        explain: 'grandmother（也可简称 grandma）指奶奶或外婆。'
      },
      {
        id: 'en-q6', subject: 'english', tag: '单词 · 水果', speakText: 'strawberry',
        prompt: '"strawberry" 是哪种好吃的水果？',
        options: ['草莓', '西瓜', '葡萄', '香蕉'],
        answer: 0,
        explain: 'strawberry 草莓，watermelon 西瓜，grape 葡萄，banana 香蕉。'
      },
      {
        id: 'en-q7', subject: 'english', tag: '句型', speakText: 'How many kites do you see?',
        prompt: '想问“你看见了多少只风筝？”，横线上该填：____ kites do you see?',
        options: ['How many', 'How old', 'What colour', 'Where is'],
        answer: 0,
        explain: '询问可数名词的数量用 How many。'
      },
      {
        id: 'en-q8', subject: 'english', tag: '方位词', speakText: 'under the desk',
        prompt: '书包在“课桌下面”，英文怎么说？',
        options: ['under the desk', 'on the desk', 'in the desk', 'behind the desk'],
        answer: 0,
        explain: 'under 在……下面，on 在……上面，in 在……里面。'
      },
      {
        id: 'en-q9', subject: 'english', tag: '数字', speakText: 'fifteen',
        prompt: '英语数字 "fifteen" 是多少？',
        options: ['15', '14', '50', '5'],
        answer: 0,
        explain: 'fifteen 是 15，fourteen 是 14，fifty 是 50。'
      },
      {
        id: 'en-q10', subject: 'english', tag: '反义词', speakText: 'tall and short',
        prompt: '形容长颈鹿很高用 "tall"，它的反义词（矮的）是？',
        options: ['short', 'long', 'thin', 'big'],
        answer: 0,
        explain: 'tall（高的）的反义词是 short（矮的）。'
      },
      {
        id: 'en-q11', subject: 'english', tag: '单词 · 食物', speakText: 'Can I have some water, please?',
        prompt: '口渴了说 "Can I have some water, please?"，其中 "water" 是什么？',
        options: ['水', '牛奶', '果汁', '面包'],
        answer: 0,
        explain: 'water 水，milk 牛奶，juice 果汁，bread 面包。'
      },
      {
        id: 'en-q12', subject: 'english', tag: '日常对话', speakText: 'Where are you from?',
        prompt: '别人问 "Where are you from?"，你应该怎么回答？',
        options: ["I'm from China.", "I'm fine, thank you.", 'I like apples.', 'It is a cat.'],
        answer: 0,
        explain: 'Where are you from? 问“你来自哪里？”，回答 I\'m from China.。'
      },
      {
        id: 'en-q13', subject: 'english', tag: '单词 · 身体', speakText: 'Touch your nose',
        prompt: '老师说 "Touch your nose!"，你应该摸哪里？',
        options: ['鼻子', '耳朵', '嘴巴', '眼睛'],
        answer: 0,
        explain: 'nose 鼻子，ear 耳朵，mouth 嘴巴，eye 眼睛。'
      },
      {
        id: 'en-q14', subject: 'english', tag: '单词 · 动物', speakText: 'giraffe',
        prompt: '脖子长长的动物 "giraffe" 是什么？',
        options: ['长颈鹿', '斑马', '猴子', '熊'],
        answer: 0,
        explain: 'giraffe 是长颈鹿，It is so tall!'
      },
      {
        id: 'en-q15', subject: 'english', tag: '单词 · 数字', level: 0, speakText: 'twenty',
        prompt: '英文数字 "twenty" 表示多少？',
        options: ['20', '12', '2', '30'],
        answer: 0,
        explain: 'twelve 是 12，twenty 是 20，thirty 是 30。',
        hints: ['以 -ty 结尾表示整十数。', '比 nineteen 多 1。']
      },
      {
        id: 'en-q16', subject: 'english', tag: '单词 · 食物', level: 0, speakText: 'watermelon',
        prompt: '夏天冰冰凉凉的水果 "watermelon" 是什么？',
        options: ['西瓜', '菠萝', '芒果', '樱桃'],
        answer: 0,
        explain: 'water（水）+ melon（瓜）= watermelon（西瓜）。',
        hints: ['前面是 water（水），后面是 melon（瓜）。', '水分很足的绿色大圆瓜。']
      },
      {
        id: 'en-q17', subject: 'english', tag: '日常对话', level: 1, speakText: 'Happy birthday!',
        prompt: '好朋友过生日，你对他说 "Happy birthday!"，他通常会回答？',
        options: ['Thank you!', 'You are welcome.', 'See you!', 'Good morning!'],
        answer: 0,
        explain: '收到别人的生日祝福时，礼貌的回应是 Thank you!（谢谢你！）。',
        hints: ['别人祝你生日快乐，你要表示感谢。', '谢谢的英文怎么说？']
      },
      {
        id: 'en-q18', subject: 'english', tag: '动词短语', level: 1, speakText: 'Open your book',
        prompt: '上课时老师说 "Open your book!"，意思是？',
        options: ['打开你的书', '合上你的书', '背上书包', '站起来'],
        answer: 0,
        explain: 'open 打开，book 书；合上书是 Close your book。',
        hints: ['open 和 close 是一对反义词。', '准备看书时要先做什么动作？']
      },
      {
        id: 'en-q19', subject: 'english', tag: '形容词', level: 1, speakText: 'fat and thin',
        prompt: '形容小猪胖乎乎的用 "fat"，它的反义词（瘦的）是？',
        options: ['thin', 'tall', 'long', 'small'],
        answer: 0,
        explain: 'fat（胖的）的反义词是 thin（瘦的）。',
        hints: ['以 th- 开头。', '和 fat 是一对反义词。']
      },
      {
        id: 'en-q20', subject: 'english', tag: '句型', level: 2, speakText: 'Do you like pears?',
        prompt: '别人问 "Do you like pears?"，如果你喜欢，应该怎么回答？',
        options: ['Yes, I do.', 'Yes, I am.', 'No, I am not.', 'Yes, it is.'],
        answer: 0,
        explain: 'Do you ...? 开头的一般疑问句，肯定回答用 Yes, I do.，否定回答用 No, I don\'t.。',
        hints: ['问句是用 Do 开头的。', '用什么助动词问，就用什么助动词答。']
      }
    ],

    science: [
      {
        id: 'sc-q1', subject: 'science', tag: '水的三态',
        prompt: '在标准大气压下，水烧开沸腾时的温度大约是多少摄氏度？',
        options: ['100℃', '0℃', '50℃', '37℃'],
        answer: 0,
        explain: '水在 0℃ 结冰，在 100℃ 沸腾变成大量水蒸气。'
      },
      {
        id: 'sc-q2', subject: 'science', tag: '磁铁性质',
        prompt: '把两块磁铁的 N 极和 N 极互相靠近，会发生什么现象？',
        options: ['互相排斥', '互相吸引', '没有任何反应', '失去磁性'],
        answer: 0,
        explain: '磁铁的规律是：同极相斥，异极相吸。'
      },
      {
        id: 'sc-q3', subject: 'science', tag: '空气',
        prompt: '热气球能飞上天空，主要是利用了空气的什么特点？',
        options: ['热空气比冷空气轻，会上升', '热空气更重，会下沉', '空气有颜色', '空气不能被压缩'],
        answer: 0,
        explain: '加热气球内的空气后，热空气变轻产生向上的升力。'
      },
      {
        id: 'sc-q4', subject: 'science', tag: '动物生命周期',
        prompt: '蚕的一生要经历四个阶段，正确的顺序是？',
        options: ['卵 → 幼虫 → 蛹 → 成虫', '卵 → 蛹 → 幼虫 → 成虫', '幼虫 → 卵 → 蛹 → 成虫', '卵 → 成虫 → 蛹 → 幼虫'],
        answer: 0,
        explain: '蚕是完全变态发育昆虫：卵 → 幼虫（蚕宝宝）→ 蛹（蚕茧里）→ 成虫（蚕蛾）。'
      },
      {
        id: 'sc-q5', subject: 'science', tag: '溶解',
        prompt: '下面哪种物质放入水中搅拌后，能够均匀溶解？',
        options: ['食盐', '沙子', '食用油', '小石子'],
        answer: 0,
        explain: '食盐和白糖能溶解在水中，沙子、石子和食用油不溶于水。'
      },
      {
        id: 'sc-q6', subject: 'science', tag: '植物生长',
        prompt: '绿色植物的哪一部分主要负责从土壤中吸收水分和养料？',
        options: ['根', '花', '果实', '种子'],
        answer: 0,
        explain: '植物的根用来固定植株，并从土壤中吸收水分和矿物质。'
      },
      {
        id: 'sc-q7', subject: 'science', tag: '太阳与影子',
        prompt: '晴天从早晨到中午，操场上旗杆的影子长度会怎么变化？',
        options: ['由长变短', '由短变长', '一直不变', '先变长再消失'],
        answer: 0,
        explain: '早晨太阳低、影子长；中午太阳高、影子最短；傍晚又变长。'
      },
      {
        id: 'sc-q8', subject: 'science', tag: '天气观测',
        prompt: '风向标箭头指向“北”时，说明现在刮的是什么风？',
        options: ['北风', '南风', '东风', '西风'],
        answer: 0,
        explain: '风向是指风吹来的方向，风向标的箭头指向风吹来的方向。'
      },
      {
        id: 'sc-q9', subject: 'science', tag: '地球与月球',
        prompt: '我们在夜晚看到明亮的月亮，月光其实是从哪里来的？',
        options: ['月球反射太阳的光', '月球自己像灯泡一样发光', '星星照亮了地球', '云层发出的光'],
        answer: 0,
        explain: '月球本身不发光，我们看到的月光是它反射的太阳光。'
      },
      {
        id: 'sc-q10', subject: 'science', tag: '水蒸气凝结',
        prompt: '夏天从冰箱拿出冰镇饮料，瓶子外壁很快出现小水珠，这些小水珠来自？',
        options: ['空气中的水蒸气遇冷凝结', '饮料从瓶子里漏出来了', '冰块直接穿过了瓶壁', '手上的汗水'],
        answer: 0,
        explain: '空气中看不见的水蒸气遇到冰冷的瓶壁，凝结成小水珠。'
      },
      {
        id: 'sc-q11', subject: 'science', tag: '磁铁应用',
        prompt: '指南针能指示南北方向，是因为地球本身就像一块巨大的什么？',
        options: ['磁铁', '电池', '透镜', '海绵'],
        answer: 0,
        explain: '地球有地磁场，磁针会受地磁场作用指示南北方向。'
      },
      {
        id: 'sc-q12', subject: 'science', tag: '物体运动',
        prompt: '把一个小木块放在斜面上，让斜面坡度变大，木块滑下来的速度会？',
        options: ['变快', '变慢', '不变', '向上滑'],
        answer: 0,
        explain: '斜面坡度越大，物体在斜面上向下滑动或滚动的速度越快。'
      },
      {
        id: 'sc-q13', subject: 'science', tag: '蒸发', level: 0,
        prompt: '把湿衣服晾在有风、有太阳的地方干得更快，这是因为水分发生了什么现象？',
        options: ['蒸发', '结冰', '融化', '凝结'],
        answer: 0,
        explain: '液态水变成气态水蒸气散发到空气中的过程叫蒸发，温度高、通风好会加快蒸发。',
        hints: ['水变成了看不见的水蒸气跑到空气里去了。', '雨后地面变干也是同一个现象。']
      },
      {
        id: 'sc-q14', subject: 'science', tag: '动物分类', level: 1,
        prompt: '下面哪种动物属于哺乳动物（胎生、用乳汁哺育幼崽）？',
        options: ['海豚', '金鱼', '企鹅', '青蛙'],
        answer: 0,
        explain: '海豚虽然生活在海里，但用肺呼吸、胎生哺乳，属于哺乳动物；金鱼是鱼类，企鹅是鸟类，青蛙是两栖动物。',
        hints: ['它生活在海里，却要浮出水面用肺呼吸。', '不是鱼类哦。']
      },
      {
        id: 'sc-q15', subject: 'science', tag: '昆虫特征', level: 1,
        prompt: '蚂蚁、蝴蝶、蜜蜂等昆虫的身体通常分成头、胸、腹三部分，它们一共有几条腿？',
        options: ['6 条', '4 条', '8 条', '2 条'],
        answer: 0,
        explain: '昆虫的共同特征是身体分头、胸、腹三部分，胸部有三对（6 条）足。蜘蛛有 8 条腿，不属于昆虫。',
        hints: ['胸部有 3 对足。', '3 乘以 2 等于几？']
      },
      {
        id: 'sc-q16', subject: 'science', tag: '月相变化', level: 1,
        prompt: '农历每个月十五、十六的夜晚，我们通常能看到的月相是？',
        options: ['满月（圆月）', '新月（看不见）', '上弦月（半圆）', '蛾眉月（弯弯的）'],
        answer: 0,
        explain: '农历十五、十六地球位于太阳和月球之间，月球亮面正对地球，看到的是满月。',
        hints: ['中秋节就是农历八月十五。', '月亮又大又圆。']
      },
      {
        id: 'sc-q17', subject: 'science', tag: '水资源', level: 1,
        prompt: '地球表面大部分被海洋覆盖，海洋面积大约占地球表面积的百分之多少？',
        options: ['约 70%（七分海洋三分陆地）', '约 30%', '约 10%', '约 50%'],
        answer: 0,
        explain: '地球表面约 71% 是海洋、29% 是陆地，所以从太空看地球是一颗美丽的蓝色星球。',
        hints: ['常说“七分海洋，三分陆地”。', '海洋面积远远大于陆地。']
      },
      {
        id: 'sc-q18', subject: 'science', tag: '空气质量', level: 2,
        prompt: '把一个瘪篮球充满气后放到天平上称，它的重量会比没充气时？',
        options: ['更重一些', '更轻一些', '完全一样', '飞起来称不到'],
        answer: 0,
        explain: '空气虽然看不见摸不着，但它也是有质量的，充进大量压缩空气后篮球会变重。',
        hints: ['空气有质量吗？', '充进去的空气也算在总重量里。']
      },
      {
        id: 'sc-q19', subject: 'science', tag: '测量工具', level: 0,
        prompt: '气象站用来测量一天下了多少毫米雨的工具叫做？',
        options: ['雨量器', '温度计', '风向标', '指南针'],
        answer: 0,
        explain: '雨量器用直筒收集雨水并读取刻度，以毫米为单位衡量降雨量。',
        hints: ['名字里直接带有“雨量”两个字。', '温度计测温度，风向标测风向。']
      },
      {
        id: 'sc-q20', subject: 'science', tag: '加快溶解', level: 2,
        prompt: '想让一杯水里的冰糖最快溶解，下面哪种方法效果最好？',
        options: ['把冰糖碾碎放进热水里不停搅拌', '整块放进冷水里不动', '整块放进温水里不动', '碾碎后放进冷水里不动'],
        answer: 0,
        explain: '碾碎（增大接触面积）、用热水（升高温度）和搅拌三种方法同时使用，溶解速度最快。',
        hints: ['加快溶解有三大法宝：切碎、加热、搅拌。', '三个法宝同时用最快。']
      }
    ]
  };

  function randInt(min, max, rng) {
    const r = typeof rng === 'function' ? rng() : Math.random();
    return min + Math.floor(r * (max - min + 1));
  }

  function shuffleOptions(question, rng) {
    const pairs = question.options.map((text, idx) => ({
      text,
      isCorrect: idx === question.answer
    }));
    // Fisher-Yates shuffle
    for (let i = pairs.length - 1; i > 0; i--) {
      const r = typeof rng === 'function' ? rng() : Math.random();
      const j = Math.floor(r * (i + 1));
      const tmp = pairs[i];
      pairs[i] = pairs[j];
      pairs[j] = tmp;
    }
    return Object.assign({}, question, {
      options: pairs.map(p => p.text),
      answer: pairs.findIndex(p => p.isCorrect)
    });
  }

  // 根据当前启用的题库包推断目标年级（1..6，默认 3）
  function inferGradeFromPacks(enabledPackIds) {
    if (!Array.isArray(enabledPackIds) || enabledPackIds.length === 0) return 3;
    const nums = [];
    for (const id of enabledPackIds) {
      const pack = QUESTION_PACKS.get(id);
      if (pack && pack.category === 'grade' && Number.isInteger(pack.gradeNum) && pack.gradeNum >= 1 && pack.gradeNum <= 6) {
        nums.push(pack.gradeNum);
      }
    }
    if (nums.length === 0) return 3;
    // 多选年级时取最高年级以匹配挑战需求
    return Math.max(...nums);
  }

  function makeNumericDistractors(ans, candidates) {
    const set = new Set();
    for (const c of candidates) {
      if (Number.isFinite(c) && c >= 0 && c !== ans) set.add(c);
      if (set.size === 3) break;
    }
    let step = 1;
    while (set.size < 3) {
      const cand = ans + step;
      if (cand !== ans) set.add(cand);
      step++;
    }
    return Array.from(set).map(String);
  }

  function generateGrade1Math(rng) {
    const kind = randInt(0, 2, rng);
    if (kind === 0) {
      // 20 以内进位加法
      const a = randInt(6, 9, rng);
      const b = randInt(4, 9, rng);
      const ans = a + b;
      const d = makeNumericDistractors(ans, [ans + 1, ans - 1, ans + 2]);
      return {
        id: `ma-dyn-g1-add-${a}+${b}`,
        subject: 'math', tag: '一年级 · 20以内加法', inputMode: 'numeric', numericAnswer: String(ans),
        prompt: `算一算：${a} + ${b} = ?`,
        options: [String(ans), d[0], d[1], d[2]], answer: 0,
        explain: `用凑十法：${a} + ${b} = ${ans}。`,
        hints: [`想一想 ${a} 加几等于 10。`, `把 ${b} 拆开凑成 10 再加剩下的数。`]
      };
    }
    if (kind === 1) {
      // 20 以内退位减法
      const b = randInt(4, 9, rng);
      const ans = randInt(3, 9, rng);
      const a = b + ans;
      const d = makeNumericDistractors(ans, [ans + 1, ans - 1, ans + 2]);
      return {
        id: `ma-dyn-g1-sub-${a}-${b}`,
        subject: 'math', tag: '一年级 · 20以内减法', inputMode: 'numeric', numericAnswer: String(ans),
        prompt: `算一算：${a} - ${b} = ?`,
        options: [String(ans), d[0], d[1], d[2]], answer: 0,
        explain: `因为 ${b} + ${ans} = ${a}，所以 ${a} - ${b} = ${ans}。`,
        hints: [`想加法算减法：${b} 加几等于 ${a}？`, `先从 10 里减去 ${b}，再加上个位上的数。`]
      };
    }
    // 整十数加一位数
    const tens = randInt(1, 8, rng) * 10;
    const ones = randInt(1, 9, rng);
    const ans = tens + ones;
    const d = makeNumericDistractors(ans, [ans + 10, ans - 1, ans + 1]);
    return {
      id: `ma-dyn-g1-ten-${tens}+${ones}`,
      subject: 'math', tag: '一年级 · 整十加法', inputMode: 'numeric', numericAnswer: String(ans),
      prompt: `算一算：${tens} + ${ones} = ?`,
      options: [String(ans), d[0], d[1], d[2]], answer: 0,
      explain: `${tens / 10} 个十和 ${ones} 个一合起来是 ${ans}。`,
      hints: [`十位上是 ${tens / 10}，个位上是 ${ones}。`, '直接把十位和个位合起来读。']
    };
  }

  function generateGrade2Math(rng) {
    const kind = randInt(0, 2, rng);
    if (kind === 0) {
      // 表内乘法
      const a = randInt(3, 9, rng);
      const b = randInt(3, 9, rng);
      const ans = a * b;
      const d = makeNumericDistractors(ans, [ans + a, ans - a, ans + b]);
      return {
        id: `ma-dyn-g2-mul-${a}x${b}`,
        subject: 'math', tag: '二年级 · 表内乘法', inputMode: 'numeric', numericAnswer: String(ans),
        prompt: `算一算：${a} × ${b} = ?`,
        options: [String(ans), d[0], d[1], d[2]], answer: 0,
        explain: `根据乘法口诀，${a} × ${b} = ${ans}。`,
        hints: [`背一背 ${Math.min(a, b)} 的乘法口诀。`, `${a} 个 ${b} 相加是多少？`]
      };
    }
    if (kind === 1) {
      // 表内除法
      const divisor = randInt(2, 9, rng);
      const quotient = randInt(2, 9, rng);
      const dividend = divisor * quotient;
      const d = makeNumericDistractors(quotient, [quotient + 1, quotient - 1, quotient + 2]);
      return {
        id: `ma-dyn-g2-div-${dividend}d${divisor}`,
        subject: 'math', tag: '二年级 · 表内除法', inputMode: 'numeric', numericAnswer: String(quotient),
        prompt: `算一算：${dividend} ÷ ${divisor} = ?`,
        options: [String(quotient), d[0], d[1], d[2]], answer: 0,
        explain: `因为 ${divisor} × ${quotient} = ${dividend}，所以结果是 ${quotient}。`,
        hints: [`想乘法口诀：${divisor} 乘几等于 ${dividend}？`, '用乘法口诀反推商。']
      };
    }
    // 100 以内两位数加减
    const a = randInt(35, 88, rng);
    const b = randInt(12, Math.min(34, a - 5), rng);
    const isAdd = randInt(0, 1, rng) === 0 && a + b <= 99;
    const ans = isAdd ? a + b : a - b;
    const op = isAdd ? '+' : '-';
    const d = makeNumericDistractors(ans, [ans + 10, Math.max(0, ans - 10), ans + 1]);
    return {
      id: `ma-dyn-g2-pm-${a}${op}${b}`,
      subject: 'math', tag: '二年级 · 百以内加减', inputMode: 'numeric', numericAnswer: String(ans),
      prompt: `算一算：${a} ${op} ${b} = ?`,
      options: [String(ans), d[0], d[1], d[2]], answer: 0,
      explain: `${a} ${op} ${b} = ${ans}，相同数位对齐计算。`,
      hints: ['先算个位，再算十位。', `注意有没有进位或退位哦！`]
    };
  }

  function generateGrade5Math(rng) {
    const kind = randInt(0, 2, rng);
    if (kind === 0) {
      // 简易方程 ax + b = c
      const a = randInt(2, 6, rng);
      const x = randInt(3, 12, rng);
      const b = randInt(4, 18, rng);
      const c = a * x + b;
      const d = makeNumericDistractors(x, [x + 1, x - 1, x + 2]);
      return {
        id: `ma-dyn-g5-eq-${a}x+${b}=${c}`,
        subject: 'math', tag: '五年级 · 简易方程', inputMode: 'numeric', numericAnswer: String(x),
        prompt: `解方程：${a}x + ${b} = ${c}，x 等于多少？`,
        options: [String(x), d[0], d[1], d[2]], answer: 0,
        explain: `两边减 ${b} 得 ${a}x = ${c - b}，再除以 ${a} 得 x = ${x}。`,
        hints: [`先算 ${c} - ${b} = ${c - b}。`, `再把 ${c - b} 除以 ${a}。`]
      };
    }
    if (kind === 1) {
      // 三角形面积
      const base = randInt(4, 12, rng) * 2;
      const h = randInt(4, 11, rng);
      const ans = (base * h) / 2;
      const d = makeNumericDistractors(ans, [base * h, ans + h, ans + base]);
      return {
        id: `ma-dyn-g5-tri-${base}x${h}`,
        subject: 'math', tag: '五年级 · 三角形面积', inputMode: 'numeric', numericAnswer: String(ans),
        prompt: `一个三角形底是 ${base} 厘米、高是 ${h} 厘米，面积是多少平方厘米？`,
        options: [String(ans), d[0], d[1], d[2]], answer: 0,
        explain: `三角形面积 = 底 × 高 ÷ 2 = ${base} × ${h} ÷ 2 = ${ans}（平方厘米）。`,
        hints: ['三角形面积公式：底 × 高 ÷ 2。', '别忘了除以 2！']
      };
    }
    // 小数乘法巧算（结果为整数）
    const k = randInt(2, 12, rng);
    const ans = k;
    const n = k * 4;
    const d = makeNumericDistractors(ans, [ans * 10, ans + 2, ans + 4]);
    return {
      id: `ma-dyn-g5-dec-025x${n}`,
      subject: 'math', tag: '五年级 · 小数巧算', inputMode: 'numeric', numericAnswer: String(ans),
      prompt: `巧算：0.25 × ${n} = ?`,
      options: [String(ans), d[0], d[1], d[2]], answer: 0,
      explain: `0.25 × 4 = 1，把 ${n} 拆成 4 × ${k}，所以 0.25 × ${n} = ${ans}。`,
      hints: ['记住好朋友：0.25 × 4 = 1。', `看看 ${n} 里有几个 4。`]
    };
  }

  function generateGrade6Math(rng) {
    const kind = randInt(0, 2, rng);
    if (kind === 0) {
      // 百分数打折
      const price = randInt(2, 9, rng) * 50; // 100..450
      const discount = randInt(5, 9, rng); // 5折..9折
      const ans = (price * discount) / 10;
      const d = makeNumericDistractors(ans, [price - ans, ans + 20, ans + 10]);
      return {
        id: `ma-dyn-g6-pct-${price}x${discount}`,
        subject: 'math', tag: '六年级 · 百分数打折', inputMode: 'numeric', numericAnswer: String(ans),
        prompt: `一件原价 ${price} 元的科普套装打 ${discount} 折（${discount * 10}%），现价多少元？`,
        options: [String(ans), d[0], d[1], d[2]], answer: 0,
        explain: `${price} × ${discount * 10}% = ${ans}（元）。`,
        hints: [`打 ${discount} 折就是原价乘以 0.${discount}。`, `先算 ${price / 10} × ${discount}。`]
      };
    }
    if (kind === 1) {
      // 圆的周长（π取3.14）
      const diam = randInt(2, 9, rng) * 2; // 4..18
      const ans = Number((3.14 * diam).toFixed(2));
      const d1 = Number((3.14 * (diam / 2)).toFixed(2));
      const d2 = Number((3.14 * (diam + 2)).toFixed(2));
      const d3 = Number((3.14 * (diam / 2) * (diam / 2)).toFixed(2));
      const opts = Array.from(new Set([`${ans} 厘米`, `${d1} 厘米`, `${d2} 厘米`, `${d3} 厘米`, `${Number((ans + 3.14).toFixed(2))} 厘米`])).slice(0, 4);
      return {
        id: `ma-dyn-g6-cir-${diam}`,
        subject: 'math', tag: '六年级 · 圆的周长',
        prompt: `一个圆的直径是 ${diam} 厘米（π 取 3.14），它的周长是多少厘米？`,
        options: opts, answer: 0,
        explain: `圆的周长 C = πd = 3.14 × ${diam} = ${ans}（厘米）。`,
        hints: ['圆的周长公式 C = π × 直径。', `计算 3.14 × ${diam}。`]
      };
    }
    // 最简整数比
    const a = randInt(2, 5, rng);
    const b = a + randInt(1, 4, rng);
    const g = (x, y) => (y === 0 ? x : g(y, x % y));
    const gcd = g(a, b);
    const sa = a / gcd;
    const sb = b / gcd;
    const factor = randInt(3, 7, rng);
    const ansStr = `${sa} : ${sb}`;
    return {
      id: `ma-dyn-g6-ratio-${sa * factor}-${sb * factor}`,
      subject: 'math', tag: '六年级 · 化简比',
      prompt: `把 ${sa * factor} : ${sb * factor} 化成最简整数比是？`,
      options: [ansStr, `${sb} : ${sa}`, `${sa * 2} : ${sb * 2}`, `${sa + 1} : ${sb + 1}`], answer: 0,
      explain: `前后项同时除以最大公因数 ${factor}，得到最简整数比 ${ansStr}。`,
      hints: ['找前后两个数的最大公因数。', `试试同时除以 ${factor}。`]
    };
  }

  // 动态生成 1–6 年级自适应数学题（默认 3 年级，兼容所有既有调用）
  function generateDynamicMath(rng, level = 1, grade = 3) {
    if (grade === 1) return generateGrade1Math(rng);
    if (grade === 2) return generateGrade2Math(rng);
    if (grade === 5) return generateGrade5Math(rng);
    if (grade === 6) return generateGrade6Math(rng);
    const safeLevel = level === 0 || level === 2 ? level : 1;
    const kind = randInt(0, 7, rng);
    if (kind === 0) {
      // 两位数乘一位数（支持数字键盘口算）
      const a = randInt(12, [19, 39, 89][safeLevel], rng);
      const b = randInt(2, [3, 6, 9][safeLevel], rng);
      const ans = a * b;
      const distractors = [ans + b, ans - b, ans + 10];
      return {
        id: `ma-dyn-mul-${a}x${b}`,
        subject: 'math',
        tag: '口算 · 乘法',
        inputMode: 'numeric',
        numericAnswer: String(ans),
        hints: [`把 ${a} 拆成 ${a - a % 10} 和 ${a % 10}，分别乘 ${b}。`,
          `把 ${(a - a % 10) * b} 和 ${a % 10 * b} 加起来。`],
        prompt: `算一算：${a} × ${b} = ?`,
        options: [String(ans), String(distractors[0]), String(distractors[1]), String(distractors[2])],
        answer: 0,
        explain: `把 ${a} 拆成 ${Math.floor(a / 10) * 10} + ${a % 10}，分别乘 ${b} 再相加，得 ${ans}。`
      };
    }
    if (kind === 1) {
      // 三位数加减法（支持数字键盘口算）
      const a = randInt(140, [199, 480, 750][safeLevel], rng);
      const b = randInt(20, Math.min(a, [59, 220, 249][safeLevel]), rng);
      const isAdd = randInt(0, 1, rng) === 0;
      const ans = isAdd ? a + b : a - b;
      const op = isAdd ? '+' : '-';
      const d2 = ans >= 10 ? ans - 10 : (ans === 1 ? 2 : ans + 1);
      const distractors = [ans + 10, d2, ans + 100];
      return {
        id: `ma-dyn-add-${a}${op}${b}`,
        subject: 'math',
        tag: '口算 · 加减',
        inputMode: 'numeric',
        numericAnswer: String(ans),
        hints: ['把相同数位对齐，从个位算起。', `先算 ${a} ${op} ${b - b % 10}，再算 ${op} ${b % 10}。`],
        prompt: `算一算：${a} ${op} ${b} = ?`,
        options: [String(ans), String(distractors[0]), String(distractors[1]), String(distractors[2])],
        answer: 0,
        explain: `${a} ${op} ${b} = ${ans}，注意进位和退位哦！`
      };
    }
    if (kind === 2) {
      // 整除两位数除以一位数（支持数字键盘口算）
      const divisor = randInt(2, 8, rng);
      const quotient = randInt(11, [14, 24, 45][safeLevel], rng);
      const dividend = divisor * quotient;
      const distractors = [quotient + 1, quotient - 1, quotient + 2];
      return {
        id: `ma-dyn-div-${dividend}d${divisor}`,
        subject: 'math',
        tag: '口算 · 除法',
        inputMode: 'numeric',
        numericAnswer: String(quotient),
        hints: [`想一想，几乘 ${divisor} 等于 ${dividend}？`, `先分出 ${10 * divisor}，剩下的 ${dividend - 10 * divisor} 再除以 ${divisor}，最后加上 10。`],
        prompt: `算一算：${dividend} ÷ ${divisor} = ?`,
        options: [String(quotient), String(distractors[0]), String(distractors[1]), String(distractors[2])],
        answer: 0,
        explain: `因为 ${quotient} × ${divisor} = ${dividend}，所以结果是 ${quotient}。`
      };
    }
    if (kind === 3) {
      // 长方形周长动态题
      const w = randInt(4, 10, rng);
      const l = w + randInt(2, 8, rng);
      const ans = (l + w) * 2;
      return {
        hints: ['周长是沿草坪走一圈的长度。', `先算一长一宽共多少米，再把 ${l + w} 米乘 2。`],
        id: `ma-dyn-peri-${l}x${w}`,
        subject: 'math',
        tag: '几何 · 周长',
        prompt: `一块长方形草坪长 ${l} 米、宽 ${w} 米，它的周长是多少米？`,
        options: [`${ans} 米`, `${l + w} 米`, `${l * w} 米`, `${ans + 4} 米`],
        answer: 0,
        explain: `长方形周长 = (${l} + ${w}) × 2 = ${ans} 米。`
      };
    }
    if (kind === 4) {
      // 有余数的除法
      const divisor = randInt(3, 9, rng);
      const quotient = randInt(3, [6, 9, 12][safeLevel], rng);
      const rem = randInt(1, divisor - 1, rng);
      const dividend = divisor * quotient + rem;
      const wrong1 = `${quotient} …… ${rem === divisor - 1 ? 1 : rem + 1}`;
      const wrong2 = `${quotient - 1} …… ${rem + divisor}`;
      const wrong3 = `${quotient + 1} …… ${rem}`;
      return {
        id: `ma-dyn-rem-${dividend}d${divisor}`,
        subject: 'math',
        tag: '有余数除法',
        hints: ['余数一定要比除数小。', `先想 ${divisor} 乘几最接近 ${dividend} 且不超过它。`],
        prompt: `算一算：${dividend} ÷ ${divisor} 的商和余数是？`,
        options: [`${quotient} …… ${rem}`, wrong1, wrong2, wrong3],
        answer: 0,
        explain: `${divisor} × ${quotient} = ${divisor * quotient}，${dividend} - ${divisor * quotient} = ${rem}，余数 ${rem} 小于除数 ${divisor}。`
      };
    }
    if (kind === 5) {
      // 时间推算
      const startH = randInt(8, 15, rng);
      const startM = randInt(0, 11, rng) * 5;
      const addM = randInt(4, [8, 11, 15][safeLevel], rng) * 5; // 20~75 分钟
      const totalM = startH * 60 + startM + addM;
      const endH = Math.floor(totalM / 60);
      const endM = totalM % 60;
      const fmt = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
      const ansStr = fmt(endH, endM);
      const d1 = fmt(endH, (endM + 10) % 60);
      const d2 = fmt(endH + 1, endM);
      const d3 = fmt(endH, (endM + 55) % 60);
      return {
        id: `ma-dyn-time-${startH}m${startM}p${addM}`,
        subject: 'math',
        tag: '时间推算',
        hints: ['满 60 分钟要向小时进 1。', `先算 ${startM} 分加 ${addM} 分一共是多少分钟。`],
        prompt: `读书活动从 ${fmt(startH, startM)} 开始，进行了 ${addM} 分钟，结束时间是？`,
        options: [ansStr, d1, d2, d3],
        answer: 0,
        explain: `${fmt(startH, startM)} 经过 ${addM} 分钟，满 60 分进 1 小时，结束时间是 ${ansStr}。`
      };
    }
    if (kind === 6) {
      // 长方形/正方形面积（支持数字键盘口算）
      const sideA = randInt(4, [8, 11, 14][safeLevel], rng);
      const sideB = randInt(3, [7, 9, 12][safeLevel], rng);
      const ans = sideA * sideB;
      const peri = (sideA + sideB) * 2;
      const d1 = peri !== ans ? peri : ans + 6;
      const d2 = ans + sideA;
      const d3 = Math.max(1, ans - sideB);
      const uniqueD = Array.from(new Set([d1, d2, d3, ans + 10, ans + 2])).filter(v => v !== ans).slice(0, 3);
      return {
        id: `ma-dyn-area-${sideA}x${sideB}`,
        subject: 'math',
        tag: '几何 · 面积',
        inputMode: 'numeric',
        numericAnswer: String(ans),
        hints: ['长方形面积 = 长 × 宽，注意不要算成周长。', `计算 ${sideA} × ${sideB}。`],
        prompt: `一张长 ${sideA} 厘米、宽 ${sideB} 厘米的卡片，面积是多少平方厘米？`,
        options: [String(ans), String(uniqueD[0]), String(uniqueD[1]), String(uniqueD[2])],
        answer: 0,
        explain: `长方形面积 = 长 × 宽 = ${sideA} × ${sideB} = ${ans}（平方厘米）。`
      };
    }
    // kind === 7：同分母或同分子分数比较
    const sameDenom = randInt(0, 1, rng) === 0;
    if (sameDenom) {
      const denom = randInt(5, 12, rng);
      const n1 = randInt(1, denom - 2, rng);
      const n2 = randInt(n1 + 1, denom - 1, rng);
      return {
        id: `ma-dyn-frac-sd-${n1}-${n2}-${denom}`,
        subject: 'math',
        tag: '分数比较',
        hints: ['分母相同，表示平均分成的总份数一样。', '分子越大，取的份数越多，分数就越大。'],
        prompt: `比较分数大小：${n2}/${denom} 和 ${n1}/${denom}，哪一个更大？`,
        options: [`${n2}/${denom} 更大`, `${n1}/${denom} 更大`, '一样大', '无法比较'],
        answer: 0,
        explain: `分母相同比分子，因为 ${n2} > ${n1}，所以 ${n2}/${denom} > ${n1}/${denom}。`
      };
    }
    const d1 = randInt(2, 6, rng);
    const d2 = randInt(d1 + 1, 9, rng);
    return {
      id: `ma-dyn-frac-sn-${d1}-${d2}`,
      subject: 'math',
      tag: '分数比较',
      hints: ['同一个西瓜，平均分成的份数越多，每一份反而越小。', '分子都是 1 时，分母越小分数越大。'],
      prompt: `比较分数大小：1/${d1} 和 1/${d2}，哪一个更大？`,
      options: [`1/${d1} 更大`, `1/${d2} 更大`, '一样大', '无法比较'],
      answer: 0,
      explain: `分子相同比分母，分母越小每一份越大，因为 ${d1} < ${d2}，所以 1/${d1} > 1/${d2}。`
    };
  }

  // 英语听音选词动态题库（配合 speechSynthesis 练听力，36 个高频词）
  const LISTENING_WORDS = [
    ['elephant', '大象'], ['giraffe', '长颈鹿'], ['rabbit', '兔子'], ['panda', '熊猫'],
    ['tiger', '老虎'], ['monkey', '猴子'], ['dolphin', '海豚'], ['penguin', '企鹅'],
    ['apple', '苹果'], ['banana', '香蕉'], ['strawberry', '草莓'], ['watermelon', '西瓜'],
    ['orange', '橙子'], ['grape', '葡萄'], ['peach', '桃子'], ['tomato', '西红柿'],
    ['eraser', '橡皮'], ['pencil', '铅笔'], ['ruler', '尺子'], ['schoolbag', '书包'],
    ['notebook', '笔记本'], ['crayon', '蜡笔'], ['library', '图书馆'], ['playground', '操场'],
    ['classroom', '教室'], ['hospital', '医院'], ['museum', '博物馆'], ['bookstore', '书店'],
    ['sunny', '晴朗的'], ['rainy', '下雨的'], ['windy', '有风的'], ['snowy', '下雪的'],
    ['spring', '春天'], ['summer', '夏天'], ['autumn', '秋天'], ['winter', '冬天']
  ];

  function generateDynamicListening(rng) {
    const idx = randInt(0, LISTENING_WORDS.length - 1, rng);
    const [word, meaning] = LISTENING_WORDS[idx];
    const distractors = [];
    const used = new Set([idx]);
    for (let step = 0; step < LISTENING_WORDS.length && distractors.length < 3; step++) {
      const cand = (randInt(0, LISTENING_WORDS.length - 1, rng) + step) % LISTENING_WORDS.length;
      if (!used.has(cand)) {
        used.add(cand);
        distractors.push(LISTENING_WORDS[cand][1]);
      }
    }
    return {
      id: `en-dyn-listen-${word}`,
      subject: 'english',
      tag: '听音选词',
      inputMode: 'audio-choice',
      speakText: word,
      prompt: '🎧 仔细听英语发音，选出听到的单词的中文意思！',
      options: [meaning, distractors[0], distractors[1], distractors[2]],
      answer: 0,
      explain: `刚才朗读的单词是 “${word}”，意思是「${meaning}」。`,
      hints: ['点击「慢速朗读」仔细听清开头的音节。', `这个词的中文意思和「${meaning.slice(0, 1)}」有关。`]
    };
  }

  // 语文古诗/名句字块拼图题库（24 首经典公版古诗，1-6 年级通用）
  const POETRY_TILE_BANK = [
    { id: 'po-1', poem: '《咏鹅》', lead: '鹅，鹅，鹅，曲项向天歌。', line: '白毛浮绿水', extra: ['清', '红'] },
    { id: 'po-2', poem: '《静夜思》', lead: '举头望明月，', line: '低头思故乡', extra: ['明', '家'] },
    { id: 'po-3', poem: '《春晓》', lead: '春眠不觉晓，', line: '处处闻啼鸟', extra: ['花', '声'] },
    { id: 'po-4', poem: '《悯农》', lead: '谁知盘中餐，', line: '粒粒皆辛苦', extra: ['米', '农'] },
    { id: 'po-5', poem: '《登鹳雀楼》', lead: '欲穷千里目，', line: '更上一层楼', extra: ['高', '山'] },
    { id: 'po-6', poem: '《山行》', lead: '停车坐爱枫林晚，', line: '霜叶红于二月花', extra: ['秋', '风'] },
    { id: 'po-7', poem: '《望天门山》', lead: '两岸青山相对出，', line: '孤帆一片日边来', extra: ['江', '云'] },
    { id: 'po-8', poem: '《绝句》', lead: '迟日江山丽，', line: '春风花草香', extra: ['绿', '燕'] },
    { id: 'po-9', poem: '《望庐山瀑布》', lead: '飞流直下三千尺，', line: '疑是银河落九天', extra: ['水', '云'] },
    { id: 'po-10', poem: '《小池》', lead: '小荷才露尖尖角，', line: '早有蜻蜓立上头', extra: ['池', '夏'] },
    { id: 'po-11', poem: '《泊船瓜洲》', lead: '春风又绿江南岸，', line: '明月何时照我还', extra: ['家', '风'] },
    { id: 'po-12', poem: '《竹石》', lead: '咬定青山不放松，', line: '立根原在破岩中', extra: ['竹', '风'] },
    { id: 'po-13', poem: '《梅花》', lead: '墙角数枝梅，', line: '凌寒独自开', extra: ['雪', '香'] },
    { id: 'po-14', poem: '《回乡偶书》', lead: '少小离家老大回，', line: '乡音无改鬓毛衰', extra: ['童', '老'] },
    { id: 'po-15', poem: '《赠汪伦》', lead: '桃花潭水深千尺，', line: '不及汪伦送我情', extra: ['友', '舟'] },
    { id: 'po-16', poem: '《游子吟》', lead: '谁言寸草心，', line: '报得三春晖', extra: ['母', '暖'] },
    { id: 'po-17', poem: '《草》', lead: '野火烧不尽，', line: '春风吹又生', extra: ['绿', '芽'] },
    { id: 'po-18', poem: '《咏柳》', lead: '不知细叶谁裁出，', line: '二月春风似剪刀', extra: ['绿', '丝'] },
    { id: 'po-19', poem: '《晓出净慈寺送林子方》', lead: '接天莲叶无穷碧，', line: '映日荷花别样红', extra: ['湖', '夏'] },
    { id: 'po-20', poem: '《元日》', lead: '爆竹声中一岁除，', line: '春风送暖入屠苏', extra: ['年', '桃'] },
    { id: 'po-21', poem: '《惠崇春江晚景》', lead: '竹外桃花三两枝，', line: '春江水暖鸭先知', extra: ['河', '风'] },
    { id: 'po-22', poem: '《题西林壁》', lead: '不识庐山真面目，', line: '只缘身在此山中', extra: ['云', '峰'] },
    { id: 'po-23', poem: '《枫桥夜泊》', lead: '姑苏城外寒山寺，', line: '夜半钟声到客船', extra: ['月', '江'] },
    { id: 'po-24', poem: '《春夜喜雨》', lead: '随风潜入夜，', line: '润物细无声', extra: ['春', '雨'] }
  ];

  function shuffleArray(arr, rng) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const r = typeof rng === 'function' ? rng() : Math.random();
      const j = Math.floor(r * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function generateDynamicPoetryTile(rng) {
    const idx = randInt(0, POETRY_TILE_BANK.length - 1, rng);
    const entry = POETRY_TILE_BANK[idx];
    const chars = Array.from(entry.line);
    const tiles = shuffleArray(chars.concat(entry.extra.slice(0, 2)), rng);

    // 生成 3 个其他诗句作为选择题保底选项（有界步进，兼容固定常量 rng）
    const distractors = [];
    const used = new Set([idx]);
    for (let step = 0; step < POETRY_TILE_BANK.length && distractors.length < 3; step++) {
      const cand = (randInt(0, POETRY_TILE_BANK.length - 1, rng) + step) % POETRY_TILE_BANK.length;
      if (!used.has(cand)) {
        used.add(cand);
        distractors.push(POETRY_TILE_BANK[cand].line);
      }
    }

    return {
      id: `ch-dyn-tile-${entry.id}`,
      subject: 'chinese',
      tag: '古诗拼图',
      inputMode: 'tile-order',
      tileAnswer: entry.line,
      tiles,
      prompt: `🧩 请按顺序点选字块，拼出${entry.poem}中「${entry.lead}」的下一句：`,
      options: [entry.line, distractors[0], distractors[1], distractors[2]],
      answer: 0,
      explain: `${entry.poem}：${entry.lead}${entry.line}。`,
      hints: [`这句诗一共有 ${chars.length} 个字，开头是「${chars[0]}」。`, `结尾两个字是「${chars.slice(-2).join('')}」。`]
    };
  }

  // 英语听音拼词题库（28 个 4~7 字母高频核心词）
  const SPELLING_WORDS = [
    ['apple', '苹果'], ['panda', '熊猫'], ['tiger', '老虎'], ['water', '水'],
    ['green', '绿色'], ['ruler', '尺子'], ['book', '书'], ['sunny', '晴朗的'],
    ['happy', '开心的'], ['music', '音乐'], ['bread', '面包'], ['river', '河流'],
    ['rabbit', '兔子'], ['monkey', '猴子'], ['flower', '花朵'], ['school', '学校'],
    ['friend', '朋友'], ['family', '家庭'], ['winter', '冬天'], ['summer', '夏天'],
    ['spring', '春天'], ['autumn', '秋天'], ['planet', '行星'], ['forest', '森林'],
    ['bridge', '桥梁'], ['window', '窗户'], ['pencil', '铅笔'], ['eraser', '橡皮']
  ];

  function generateDynamicSpelling(rng) {
    const idx = randInt(0, SPELLING_WORDS.length - 1, rng);
    const [word, meaning] = SPELLING_WORDS[idx];
    const letters = Array.from(word);
    const alphabet = 'aeiorstnldcmupbg';
    const extras = [];
    for (let step = 0; step < alphabet.length && extras.length < 2; step++) {
      const ch = alphabet[(randInt(0, alphabet.length - 1, rng) + step) % alphabet.length];
      if (!letters.includes(ch) && !extras.includes(ch)) extras.push(ch);
    }
    const letterBank = shuffleArray(letters.concat(extras), rng);

    // 构造 3 个拼写近似干扰项（保底选择题）
    const d1 = word.slice(0, -1) + (word.endsWith('e') ? 'a' : 'e');
    const d2 = word.length >= 3 ? word[0] + word[2] + word[1] + word.slice(3) : word + 's';
    const d3 = word + 's';
    const uniqueOpts = Array.from(new Set([word, d1, d2, d3, word + 'e', word + 'y'])).slice(0, 4);

    return {
      id: `en-dyn-spell-${word}`,
      subject: 'english',
      tag: '听音拼词',
      inputMode: 'spell',
      speakText: word,
      spellAnswer: word,
      letterBank,
      prompt: `✍️ 听发音，拼出「${meaning}」的英文单词（共 ${word.length} 个字母）：`,
      options: uniqueOpts,
      answer: 0,
      explain: `「${meaning}」的英文拼写是 ${word}。`,
      hints: [`首字母是 ${word[0].toUpperCase()}，共 ${word.length} 个字母。`, `前两个字母是 ${word.slice(0, 2)}。`]
    };
  }

  // 各科按题号对应基础、常规和挑战三个层次。
  const levels = {
    chinese: [1,1,0,0,2,0,0,1,0,1,1,2,2,2,1,2],
    math: [2,1,0,1,1,2,2,2,0,0,1,0],
    english: [0,0,0,1,0,1,2,2,0,1,1,2,1,0],
    science: [0,0,1,1,0,0,1,2,1,2,1,2]
  };
  const clues = {
    chinese: [
      '诗人停车，是为了看什么景色？|找写秋叶颜色的那一句。',
      '把诗句和诗题连起来背。|这首李白的诗题以“望”开头，山名里有“门”。',
      '“一岁除”是旧的一年过去了。|想一想，哪个节日迎接新年？',
      '留意燕子飞回和泥土解冻。|冰雪刚融化，天气开始变暖。',
      '这位诗人也写过《题西林壁》。|他的号是东坡居士。',
      '先找表示树林的字。|想象一层层树叶像被染过颜色。',
      '故事里，农夫在树桩旁等什么？|成语里的“株”指树桩。',
      '想想秋天会闻到什么花香。|中秋前后，桂花开了。',
      '反义词的意思要相反。|觉得自己了不起、不愿听别人意见，会怎样形容？',
      '星星能扣住衣服吗？|句子把星星说成了另一种东西。',
      '题目问的是“无关”。|划掉带心、胆、手、脚、面、耳的选项。',
      '检查动作和物品搭配得对不对。|衣服用“穿”，帽子用“戴”。',
      '先把“假日”读出来。|这里的“假”读第四声，跟休息有关。',
      '找出诗句里的季节和地点。|题目中有春天的江景。',
      '青蛙从井底能看见多大的天？|它看得少，却以为世界只有那么大。',
      '回想诗题《九月九日忆山东兄弟》。|农历九月初九有登高的习俗。'
    ],
    math: [
      '先看看离 9 点还差多久。|到 9 点用了 25 分钟，再算剩下的时间。',
      '绕一圈要走几条边？|两条长加两条宽，先算 12 加 8。',
      '问的是面积，单位是平方厘米。|每行 9 格，一共有 9 行。',
      '先把千米换成米。|1 千米是 1000 米，换完再加 500 米。',
      '总份数不变。|分母用 8，分子算 8 减 3。',
      '先算 4 盒彩笔花多少钱。|用 100 减去 15 乘 4 的积。',
      '问题里有“一共”两个字。|先算 9 乘 6，再加上猴子的数量。',
      '先算能装满几袋。|7 袋装了 28 个，剩下的苹果怎么办？',
      '用拳头上的凸起数大月。|七月和紧挨着它的下一个月都是大月。',
      '想象地图上方是北，右边是东。|把自己转向地图右边，看左手指向哪边。',
      '把元换成角再相加。|先算 8 角加 15 角，满 10 角换 1 元。',
      '正方形的四条边一样长。|把 36 厘米平均分成 4 份。'
    ],
    english: [
      '想一想这种动物的样子。|它有长鼻子和大耳朵。','这个词既是水果也是颜色。|它以字母 o 开头。',
      '想一想擦掉铅笔字的动作。|这个词以 e 开头，和 erase 有关。',
      '对方是在初次见面时问好。|用表示“我也一样”的词回应。',
      '看看单词后半部分 mother。|这是比妈妈高一辈的女性长辈。',
      'berry 常出现在浆果名字里。|这种红色水果表面有小籽。',
      '问题问的是数量。|kites 可以数，找表示“多少个”的问法。',
      '想象书包和桌面的位置。|排除里面、上面和后面。',
      '区分 -teen 和 -ty。|这是十几，个位与 five 有关。',
      '题目问的是相反的意思。|这个词也可以表示“短的”。',
      '注意口渴时想喝什么。|它无色无味，可以解渴。',
      'from 表示来自哪里。|回答中要出现地名或国家名。',
      'Touch 是摸一摸。|找能闻到花香的身体部位。',
      '想想哪种动物能吃到树顶的叶子。|它的脖子特别长，身上有斑纹。'
    ],
    science: [
      '想想温度计上水的沸点。|标准气压下，沸点比冰点高一百摄氏度。',
      '两个磁极的字母相同。|想想同极靠近时，手会感受到推力还是拉力。',
      '想想气球里的火焰有什么作用。|同样体积的空气，加热后会变轻。',
      '先找蚕宝宝从哪里来。|蚕宝宝结茧后先变成蛹，再变成蛾。',
      '想想厨房里调味时会发生什么。|这种白色颗粒会让整杯水都有咸味。',
      '哪一部分和土壤直接接触？|找通常埋在地下、能吸水的部分。',
      '想想太阳在天空中的位置。|太阳越高，影子越短。',
      '风向指风吹来的方向。|箭头迎着风，看看它指向哪边。',
      '月球自己会发光吗？|想想阳光照到月球后会去哪里。',
      '小水珠在瓶子外面。|空气里也有看不见的水蒸气。',
      '想想指南针的指针是什么做的。|地球周围有磁场。',
      '想象在两个不同坡度的滑梯上往下滑。|从静止开始滑相同距离，陡坡用时更短。'
    ]
  };
  for (const [subject, bank] of Object.entries(BUILTIN_QUESTIONS)) {
    bank.forEach((q, i) => {
      if (q.level === undefined && levels[subject][i] !== undefined) {
        q.level = levels[subject][i];
      }
      if (!q.hints && clues[subject][i]) {
        q.hints = clues[subject][i].split('|');
      }
    });
  }

  const DEFAULT_PACK_ID = 'grade3-core';
  const QUESTION_PACKS = new Map();

  function registerPack(pack) {
    if (!pack || typeof pack.id !== 'string' || !Array.isArray(pack.questions)) return false;
    const subjects = Array.from(new Set(pack.questions.map(q => q.subject).filter(Boolean)));
    QUESTION_PACKS.set(pack.id, {
      id: pack.id,
      name: pack.name || pack.id,
      category: pack.category === 'topic' ? 'topic' : 'grade',
      grade: pack.grade || '通用',
      gradeNum: Number.isInteger(pack.gradeNum) ? pack.gradeNum : 99,
      desc: pack.desc || '',
      defaultEnabled: Boolean(pack.defaultEnabled),
      subjects,
      questions: pack.questions
    });
    return true;
  }

  registerPack({
    id: DEFAULT_PACK_ID,
    name: '三年级全科基础包',
    category: 'grade',
    grade: '三年级',
    gradeNum: 3,
    desc: '内置语数英科 80 道经典题 + 动态数学题，覆盖三年级核心知识点。',
    defaultEnabled: true,
    questions: Object.values(BUILTIN_QUESTIONS).flat()
  });

  if (typeof require === 'function' && typeof module === 'object' && module.exports) {
    for (const rel of [
      './packs/grade1-starter.js',
      './packs/grade2-bridge.js',
      './packs/grade4-preview.js',
      './packs/grade5-advance.js',
      './packs/grade6-sprint.js',
      './packs/poetry-idiom.js',
      './packs/math-thinking.js'
    ]) {
      try {
        registerPack(require(rel));
      } catch (_) {}
    }
  }

  function listPacks() {
    return Array.from(QUESTION_PACKS.values())
      .sort((a, b) => (a.category === b.category ? a.gradeNum - b.gradeNum : (a.category === 'grade' ? -1 : 1)))
      .map(pack => ({
        id: pack.id,
        name: pack.name,
        category: pack.category,
        grade: pack.grade,
        gradeNum: pack.gradeNum,
        desc: pack.desc,
        defaultEnabled: pack.defaultEnabled,
        subjects: pack.subjects.slice(),
        count: pack.questions.length
      }));
  }

  function getActivePool(subject, enabledPackIds) {
    const ids = Array.isArray(enabledPackIds) && enabledPackIds.length > 0
      ? enabledPackIds
      : [DEFAULT_PACK_ID];
    const pool = [];
    const seen = new Set();
    for (const id of ids) {
      const pack = QUESTION_PACKS.get(id);
      if (!pack) continue;
      for (const q of pack.questions) {
        if (q.subject === subject && !seen.has(q.id)) {
          seen.add(q.id);
          pool.push(q);
        }
      }
    }
    if (pool.length > 0) return pool;
    return (BUILTIN_QUESTIONS[subject] || BUILTIN_QUESTIONS.chinese).slice();
  }

  // 用同一知识点的不同参数出题。题号随算式固定，方便错题复习。
  function courseVariants(tag, level) {
    const lvl = Number.isInteger(level) ? level : 1;
    const out = [];
    for (let i = 1; i <= 8; i++) {
      const a = i + 1, b = 10 - i, x = 11 + i, y = i + 3;
      const bigA = (lvl === 0 ? 120 : (lvl === 1 ? 340 : 1450)) + i * 37;
      const bigB = (lvl === 0 ? 60 : (lvl === 1 ? 185 : 675)) + i * 19;
      const mins = i + 1;
      const km = i + 1;
      const dm = i + 2;
      const specs = {
        '20以内加法': [a, '+', i, a + i, '先凑十，再加剩下的数。'],
        '20以内减法': [x, '−', b, x - b, '用加法验算差。'],
        '表内乘法': [a, '×', b, a * b, '用乘法口诀检查。'],
        '表内除法': [a * b, '÷', a, b, '想一想除数乘几等于被除数。'],
        '两位数乘法': [x, '×', y, x * y, '把第一个数拆成十位和个位，分别相乘再相加。'],
        '多位数乘一位数': [(105 + i * 18), '×', (i % 5 + 3), (105 + i * 18) * (i % 5 + 3), '从个位乘起，满几十向前一位进几。'],
        '万以内加减': i % 2 === 1
          ? [bigA, '+', bigB, bigA + bigB, '相同数位对齐，满十向前一位进 1。']
          : [bigA + bigB, '−', bigB, bigA, '相同数位对齐，不够减时向前一位借 1 当 10。'],
        '加减运算': [bigA, '+', bigB, bigA + bigB, '相同数位对齐，从个位加起。'],
        '时间换算': [mins, '小时等于多少分钟', '', 60 * mins, '1 小时有 60 分钟。'],
        '认识时间': [mins, '分钟等于多少秒', '', 60 * mins, '1 分钟有 60 秒。'],
        '测量': [dm, '分米等于多少厘米', '', 10 * dm, '1 分米等于 10 厘米。'],
        '单位换算': [km, '千米等于多少米', '', 1000 * km, '1 千米等于 1000 米。'],
        '质量单位': [km, '吨等于多少千克', '', 1000 * km, '1 吨等于 1000 千克。'],
        '倍数问题': ['红球有 ' + a + ' 个，蓝球是红球的 ' + (i + 2) + ' 倍，蓝球有多少个', '', '', a * (i + 2), '求一个数的几倍用乘法。'],
        '周长': ['长方形长 ' + x + ' 厘米，宽', y, '厘米，周长是多少厘米', 2 * (x + y), '周长是长与宽的和的两倍。'],
        '周长反推': ['正方形周长 ' + (4 * (i + 4)) + ' 厘米，边长是多少厘米', '', '', i + 4, '正方形边长等于周长除以 4。'],
        '面积': ['长方形长 ' + x + ' 厘米，宽', y, '厘米，面积是多少平方厘米', x * y, '长方形面积等于长乘宽。']
      };
      if (!Object.hasOwn(specs, tag)) return [];
      const [left, op, right, answer, rule] = specs[tag];
      const suffix = typeof left === 'number' && right !== '' ? ' = ?' : '？';
      const prompt = [left, op, right].join(' ').trim() + suffix;
      const gap = (tag === '时间换算' || tag === '认识时间' || tag === '测量') ? 10
        : ((tag === '单位换算' || tag === '质量单位') ? 100 : 1);
      const isLegacyUnit = [
        '20以内加法', '20以内减法', '表内乘法', '表内除法',
        '两位数乘法', '时间换算', '周长', '面积'
      ].includes(tag);
      out.push({
        id: (isLegacyUnit ? 'unit-' : 'curr-') + tag + '-' + i, subject: 'math', tag, level: lvl, prompt,
        options: [answer, answer + gap, Math.max(0, answer - gap), answer + gap * 2].map(String),
        answer: 0, hints: [rule], explain: rule + ' 结果为 ' + answer + '。'
      });
    }
    return out;
  }

  function coursePool(course, level) {
    const tagsList = Array.isArray(course?.tags) ? course.tags : [];
    const pool = getActivePool(course.subject, [course.pack]).filter(q => tagsList.includes(q.tag));
    if (course.subject !== 'math') return pool;
    const allTags = new Set(tagsList.concat(pool.map(q => q.tag)));
    const variants = [...allTags].flatMap(t => courseVariants(t, level));
    const seen = new Set();
    const out = [];
    for (const q of pool.concat(variants)) {
      if (!seen.has(q.id)) {
        seen.add(q.id);
        out.push(q);
      }
    }
    return out;
  }

  // 根据学科、启用题库包、错题池、自定义题库与 AI 实时缓存抽取 1 道题
  function pickQuestion(subject, opts) {
    const options = opts || {};
    const rng = options.rng || Math.random;
    const customQuestions = Array.isArray(options.customQuestions)
      ? options.customQuestions.filter(q => q.subject === subject)
      : [];
    const wrongQueue = Array.isArray(options.wrongQueue)
      ? options.wrongQueue.filter(q => q.subject === subject)
      : [];
    const recentIds = new Set(options.recentIds || []);
    const targetGrade = inferGradeFromPacks(options.enabledPacks);
    const profileApi = (typeof globalThis !== 'undefined' && globalThis.PlayLearnProfile)
      || (typeof require === 'function' && typeof module === 'object' && module.exports ? (() => { try { return require('./profile.js'); } catch (_) { return null; } })() : null);
    let effectiveLevel = options.level;
    if (effectiveLevel === undefined && profileApi && options.storage && typeof profileApi.getAdaptiveDifficulty === 'function') {
      const ad = profileApi.getAdaptiveDifficulty(options.storage, subject);
      if (ad && Number.isInteger(ad.level)) effectiveLevel = ad.level;
    }
    const course = options.storage && profileApi?.loadProfile?.(options.storage).study?.course;
    if (course?.enabled && course.subject === subject && options.useCourse !== false && Array.isArray(course.tags)) {
      const pool = coursePool(course, effectiveLevel).filter(q => !options.blocked?.has(q.id));
      const due = wrongQueue.filter(w => pool.some(q => q.id === w.id) && (w.nextReviewAt || 0) <= Number(options.now ?? Date.now())
        && !options.blocked?.has(w.id) && !recentIds.has(w.id));
      if (due.length && rng() < 0.45) {
        return shuffleOptions({ ...due[0], isWrongReview: true }, rng);
      }
      const fresh = pool.filter(q => !recentIds.has(q.id));
      const choices = fresh.length ? fresh : pool;
      if (choices.length) return shuffleOptions(choices[Math.floor(rng() * choices.length)], rng);
    }

    // 0. 读取 AI 实时缓存题池，并在配置了大模型且开启自动补题时静默后台预取新题
    const aiApi = (typeof globalThis !== 'undefined' && globalThis.PlayLearnAI) || null;
    const aiQuestions = Array.isArray(options.aiQuestions)
      ? options.aiQuestions.filter(q => q && q.subject === subject)
      : (aiApi && options.storage ? aiApi.getCachedQuestions(options.storage, subject) : []);
    if (aiApi && options.storage && options.autoRefill !== false && typeof aiApi.maybeAutoRefill === 'function') {
      aiApi.maybeAutoRefill({
        storage: options.storage,
        subject,
        grade: targetGrade,
        recentIds: options.recentIds,
        weakTags: options.weakTags
      }).catch(() => {});
    }

    const nowMs = options.now instanceof Date
      ? options.now.getTime()
      : (typeof options.now === 'number' ? options.now : Date.now());
    const dueWrongQueue = wrongQueue
      .filter(w => (Number(w.nextReviewAt) || 0) <= nowMs)
      .sort((a, b) => (a.nextReviewAt || 0) - (b.nextReviewAt || 0) || (b.wrongCount || 1) - (a.wrongCount || 1));

    // 1. 优先 45% 概率复现已到期的“错题间隔复习”题目（未到期错题不频繁打扰）
    if (dueWrongQueue.length > 0 && rng() < 0.45) {
      const idx = Math.floor(rng() * Math.min(3, dueWrongQueue.length));
      const picked = Object.assign({}, dueWrongQueue[idx], { isWrongReview: true });
      return shuffleOptions(picked, rng);
    }

    // 1.5 若有未做过的 AI 新题缓存，优先以 55% 概率抽取，显著降低重复感
    const aiFresh = aiQuestions.filter(q => !options.blocked?.has(q.id) && !recentIds.has(q.id));
    if (aiFresh.length > 0 && rng() < 0.55) {
      const pickedAi = aiFresh[Math.floor(rng() * aiFresh.length)];
      return shuffleOptions(pickedAi, rng);
    }

    // 2. 动态互动题：数学 40% 按年级动态出题；语文 28% 古诗字块拼图；英语 20% 听音选词 + 20% 听音拼词
    if (subject === 'math' && rng() < 0.4) {
      const dynamic = generateDynamicMath(rng, effectiveLevel, targetGrade);
      dynamic.level = effectiveLevel ?? 1;
      if (!options.blocked?.has(dynamic.id) && !recentIds.has(dynamic.id)) {
        return shuffleOptions(dynamic, rng);
      }
    }
    if (subject === 'chinese' && rng() < 0.28) {
      const poetryTile = generateDynamicPoetryTile(rng);
      poetryTile.level = effectiveLevel ?? 1;
      if (!options.blocked?.has(poetryTile.id) && !recentIds.has(poetryTile.id)) {
        return shuffleOptions(poetryTile, rng);
      }
    }
    if (subject === 'english') {
      const roll = rng();
      if (roll < 0.2) {
        const listening = generateDynamicListening(rng);
        listening.level = effectiveLevel ?? 1;
        if (!options.blocked?.has(listening.id) && !recentIds.has(listening.id)) {
          return shuffleOptions(listening, rng);
        }
      } else if (roll < 0.4) {
        const spelling = generateDynamicSpelling(rng);
        spelling.level = effectiveLevel ?? 1;
        if (!options.blocked?.has(spelling.id) && !recentIds.has(spelling.id)) {
          return shuffleOptions(spelling, rng);
        }
      }
    }

    // 3. 合并已启用题库包 + 家长自定义题库 + AI 缓存，优先避开最近刚做过的题
    const pool = getActivePool(subject, options.enabledPacks).concat(customQuestions, aiQuestions);
    const available = pool.filter(q => !options.blocked?.has(q.id));
    const fresh = available.filter(q => !recentIds.has(q.id));
    const choices = fresh.length ? fresh : available;
    const matched = choices.filter(q => (q.level ?? 1) === effectiveLevel ||
      (effectiveLevel !== undefined && q.id.startsWith('custom-')));
    const candidates = matched.length ? matched : choices;
    const picked = candidates[Math.floor(rng() * candidates.length)];
    return shuffleOptions(picked, rng);
  }

  return {
    BUILTIN_QUESTIONS,
    DEFAULT_PACK_ID,
    QUESTION_PACKS,
    registerPack,
    listPacks,
    getActivePool,
    coursePool,
    inferGradeFromPacks,
    generateDynamicMath,
    generateDynamicListening,
    generateDynamicPoetryTile,
    generateDynamicSpelling,
    pickQuestion,
    shuffleOptions
  };
});
