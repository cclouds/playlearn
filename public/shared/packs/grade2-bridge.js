/* PlayLearn 题库包 · 二年级衔接包（语数英科 60 题） */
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
    desc: '经典古诗、表内乘除、基础英语词汇与自然常识（语数英科 60 题）。',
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
      },
      // 二年级扩充：语文 +6
      {
        id: 'g2-ch-5', subject: 'chinese', tag: '古诗', level: 0,
        prompt: '“野火烧不尽，春风吹又生”描写的是哪种植物？',
        options: ['小草', '梅花', '柳树', '松树'],
        answer: 0,
        explain: '出自白居易《赋得古原草送别》，赞美小草顽强的生命力。',
        hints: ['诗题里有“原草”二字。', '春天来了，草地又变绿了。']
      },
      {
        id: 'g2-ch-6', subject: 'chinese', tag: '古诗', level: 1,
        prompt: '“不知细叶谁裁出”的下一句是什么？',
        options: ['二月春风似剪刀', '万条垂下绿丝绦', '碧玉妆成一树高', '春江水暖鸭先知'],
        answer: 0,
        explain: '贺知章《咏柳》：不知细叶谁裁出，二月春风似剪刀。',
        hints: ['把春风比作裁剪树叶的工具。', '一种用来剪纸的工具叫剪刀。']
      },
      {
        id: 'g2-ch-7', subject: 'chinese', tag: '成语', level: 0,
        prompt: '“坐井观天”里的青蛙一直坐在哪里看天？',
        options: ['井底', '山顶', '树梢', '海边'],
        answer: 0,
        explain: '青蛙坐在井底看天，以为天只有井口那么大。',
        hints: ['成语里有个“井”字。', '它在水井的底部。']
      },
      {
        id: 'g2-ch-8', subject: 'chinese', tag: '近义词', level: 0,
        prompt: '“开心”的近义词是哪一个？',
        options: ['快乐', '难过', '生气', '着急'],
        answer: 0,
        explain: '开心和快乐都表示心情愉悦。',
        hints: ['近义词意思是相近的。', '找同样表示高兴的词。']
      },
      {
        id: 'g2-ch-9', subject: 'chinese', tag: '标点符号', level: 1,
        prompt: '“今天天气真好啊（  ）”句末最适合填哪个标点？',
        options: ['感叹号 ！', '问号 ？', '逗号 ，', '顿号 、'],
        answer: 0,
        explain: '表达赞叹和强烈感情的感叹句，句末用感叹号。',
        hints: ['句子里有语气词“真……啊”。', '表达感叹用感叹号。']
      },
      {
        id: 'g2-ch-10', subject: 'chinese', tag: '部首查字', level: 1,
        prompt: '“江、河、湖、海”四个字都带有“氵”，它们大多和什么有关？',
        options: ['水', '火', '木头', '石头'],
        answer: 0,
        explain: '三点水（氵）旁通常表示与水或液体有关。',
        hints: ['江河湖海里面都是什么？', '这个偏旁叫“三点水”。']
      },
      {
        id: 'g2-ch-11', subject: 'chinese', tag: '古诗', level: 0,
        prompt: '《村居》中“儿童散学归来早，忙趁东风放纸鸢”里的“纸鸢”是什么？',
        options: ['风筝', '纸船', '灯笼', '纸飞机'],
        answer: 0,
        explain: '“纸鸢”是古代对风筝的称呼，春天放学后孩子们趁着东风放风筝。',
        hints: ['趁着春风放到天上去的玩具。', '用细线牵着在天上飞。']
      },
      {
        id: 'g2-ch-12', subject: 'chinese', tag: '反义词', level: 0,
        prompt: '“细心”的反义词是哪一个？',
        options: ['粗心', '认真', '用心', '耐心'],
        answer: 0,
        explain: '细心的反义词是粗心（马虎）。',
        hints: ['“细”的反义词是“粗”。', '做题老看错数常被说成什么？']
      },
      {
        id: 'g2-ch-13', subject: 'chinese', tag: '传统节日', level: 1,
        prompt: '农历五月初五，人们吃粽子、赛龙舟，这是哪个传统节日？',
        options: ['端午节', '中秋节', '春节', '清明节'],
        answer: 0,
        explain: '端午节在农历五月初五，习俗有吃粽子、赛龙舟、挂艾草等。',
        hints: ['也是为了纪念古代诗人屈原的节日。', '农历五月初五。']
      },
      {
        id: 'g2-ch-14', subject: 'chinese', tag: '量词搭配', level: 1,
        prompt: '一（  ）小溪欢快地流向远方，括号里填哪个量词最合适？',
        options: ['条', '座', '棵', '片'],
        answer: 0,
        explain: '细长弯曲的水流（小溪、河流）常用量词“条”。',
        hints: ['大山用“座”，大树用“棵”。', '弯弯长长的小溪用“条”。']
      },
      {
        id: 'g2-ch-15', subject: 'chinese', tag: '词语积累', level: 1,
        prompt: '下面哪个四字词语是描写春天的？',
        options: ['春暖花开', '冰天雪地', '烈日炎炎', '大雪纷飞'],
        answer: 0,
        explain: '“春暖花开”形容春天气候温暖、百花盛开。',
        hints: ['词语里直接带有一个“春”字。', '其他三个分别描写冬天和夏天。']
      },
      // 二年级扩充：数学 +6
      {
        id: 'g2-ma-5', subject: 'math', tag: '表内乘法', level: 0,
        prompt: '6 × 9 等于多少？',
        options: ['54', '45', '56', '63'],
        answer: 0,
        explain: '口诀“六九五十四”，6 × 9 = 54。',
        hints: ['6 × 10 = 60，再减去一个 6。', '口诀：六九五十四。']
      },
      {
        id: 'g2-ma-6', subject: 'math', tag: '表内除法', level: 0,
        prompt: '36 ÷ 4 等于多少？',
        options: ['9', '8', '7', '6'],
        answer: 0,
        explain: '因为四九三十六，所以 36 ÷ 4 = 9。',
        hints: ['想 4 乘几等于 36。', '口诀：四九三十六。']
      },
      {
        id: 'g2-ma-7', subject: 'math', tag: '角的认识', level: 1,
        prompt: '数学书封面上的四个角都是什么角？',
        options: ['直角', '锐角', '钝角', '平角'],
        answer: 0,
        explain: '长方形的四个角都是 90° 的直角。',
        hints: ['拿三角尺上最大的那个角比一比。', '方方正正的角叫直角。']
      },
      {
        id: 'g2-ma-8', subject: 'math', tag: '混合运算', level: 1,
        prompt: '算一算：5 + 4 × 3 = ？',
        options: ['17', '27', '12', '15'],
        answer: 0,
        explain: '先算乘法 4 × 3 = 12，再算加法 5 + 12 = 17。',
        hints: ['有加有乘时，要先算哪一步？', '先算 4 × 3 = 12，再加 5。']
      },
      {
        id: 'g2-ma-9', subject: 'math', tag: '质量单位', level: 1,
        prompt: '1 千克等于多少克？',
        options: ['1000 克', '100 克', '10 克', '500 克'],
        answer: 0,
        explain: '1 千克 = 1000 克。',
        hints: ['“千”字已经提示了进率。', '两袋 500 克的盐合起来是 1 千克。']
      },
      {
        id: 'g2-ma-10', subject: 'math', tag: '应用题', level: 1,
        prompt: '每张桌子坐 4 位同学，7 张桌子一共能坐多少位同学？',
        options: ['28 位', '24 位', '32 位', '11 位'],
        answer: 0,
        explain: '4 × 7 = 28（位）。',
        hints: ['7 个 4 相加用乘法。', '口诀：四七二十八。']
      },
      {
        id: 'g2-ma-11', subject: 'math', tag: '表内乘法', level: 0,
        prompt: '8 × 9 等于多少？',
        options: ['72', '64', '81', '63'],
        answer: 0,
        explain: '口诀“八九七十二”，8 × 9 = 72。',
        hints: ['8 × 10 = 80，再减 8。', '背一下 8 或 9 的口诀。']
      },
      {
        id: 'g2-ma-12', subject: 'math', tag: '表内除法', level: 0,
        prompt: '45 个苹果平均装在 5 个篮子里，每个篮子装几个？',
        options: ['9 个', '8 个', '7 个', '6 个'],
        answer: 0,
        explain: '45 ÷ 5 = 9（个），口诀“五九四十五”。',
        hints: ['想 5 乘几等于 45。', '口诀：五九四十五。']
      },
      {
        id: 'g2-ma-13', subject: 'math', tag: '有余数除法', level: 1,
        prompt: '计算 17 ÷ 3，商是 5，余数是几？',
        options: ['2', '1', '3', '4'],
        answer: 0,
        explain: '3 × 5 = 15，17 - 15 = 2，所以余数是 2（余数小于除数 3）。',
        hints: ['三五十五，17 减 15 剩几？', '余数一定比除数 3 小。']
      },
      {
        id: 'g2-ma-14', subject: 'math', tag: '轴对称', level: 1,
        prompt: '把下面哪个汉字沿着正中间竖直对折，左右两边可以完全重合？',
        options: ['田', '风', '水', '飞'],
        answer: 0,
        explain: '“田”字左右完全对称，是轴对称图形。',
        hints: ['想象把字从中间对折起来。', '哪一个字左边和右边长得一模一样？']
      },
      {
        id: 'g2-ma-15', subject: 'math', tag: '数的组成', level: 1,
        prompt: '由 3 个百、5 个十和 2 个一组成的数是多少？',
        options: ['352', '325', '532', '253'],
        answer: 0,
        explain: '百位写 3，十位写 5，个位写 2，组成的数是 352。',
        hints: ['从左到右依次是百位、十位、个位。', '300 + 50 + 2。']
      },
      // 二年级扩充：英语 +6
      {
        id: 'g2-en-5', subject: 'english', tag: '水果词汇', level: 0,
        prompt: '英文单词 “banana” 是哪种水果？',
        options: ['香蕉', '草莓', '葡萄', '西瓜'],
        answer: 0,
        explain: 'banana 表示香蕉。',
        hints: ['弯弯的、黄色的水果，小猴子爱吃。', '音译听起来有点像“巴纳纳”。']
      },
      {
        id: 'g2-en-6', subject: 'english', tag: '身体部位', level: 0,
        prompt: '英文单词 “eye” 指的是哪个身体部位？',
        options: ['眼睛', '耳朵', '嘴巴', '手'],
        answer: 0,
        explain: 'eye 是眼睛，ear 是耳朵，mouth 是嘴巴，hand 是手。',
        hints: ['看看单词形状，两个 e 像两只眼睛，中间 y 像鼻子。', '我们用它来看世界。']
      },
      {
        id: 'g2-en-7', subject: 'english', tag: '家庭成员', level: 0,
        prompt: '“爸爸”用英文怎么说？',
        options: ['father', 'mother', 'sister', 'brother'],
        answer: 0,
        explain: 'father（或 dad）是爸爸，mother 是妈妈。',
        hints: ['mother 是妈妈，对应的是谁？', '以字母 f 开头。']
      },
      {
        id: 'g2-en-8', subject: 'english', tag: '颜色词汇', level: 0,
        prompt: '树叶在夏天通常是绿色的，“绿色”的英文是？',
        options: ['green', 'blue', 'brown', 'purple'],
        answer: 0,
        explain: 'green 表示绿色。',
        hints: ['以字母 g 开头。', '绿灯行就是 green light。']
      },
      {
        id: 'g2-en-9', subject: 'english', tag: '动作词汇', level: 1,
        prompt: '“跳一跳”用英文怎么说？',
        options: ['jump', 'sleep', 'eat', 'sit'],
        answer: 0,
        explain: 'jump 是跳，sleep 是睡觉，eat 是吃，sit 是坐。',
        hints: ['小兔子喜欢做的动作。', '以字母 j 开头。']
      },
      {
        id: 'g2-en-10', subject: 'english', tag: '日常交际', level: 1,
        prompt: '晚上准备上床睡觉时，跟爸爸妈妈说“晚安”用英文是？',
        options: ['Good night!', 'Good afternoon!', 'Good morning!', 'See you!'],
        answer: 0,
        explain: 'Good night! 表示晚安。',
        hints: ['night 表示夜晚。', 'morning 是早上，afternoon 是下午。']
      },
      {
        id: 'g2-en-11', subject: 'english', tag: '动物词汇', level: 0,
        prompt: '英文单词 “duck” 是哪种小动物？',
        options: ['鸭子', '小鸡', '小羊', '小牛'],
        answer: 0,
        explain: 'duck 表示鸭子。',
        hints: ['它会“嘎嘎”叫，喜欢在水里游。', '唐老鸭叫 Donald Duck。']
      },
      {
        id: 'g2-en-12', subject: 'english', tag: '饮品词汇', level: 0,
        prompt: '早餐常喝的 “milk” 是什么？',
        options: ['牛奶', '果汁', '茶', '咖啡'],
        answer: 0,
        explain: 'milk 表示牛奶。',
        hints: ['白白的、很有营养的饮品。', '奶牛产出来的。']
      },
      {
        id: 'g2-en-13', subject: 'english', tag: '动作词汇', level: 0,
        prompt: '英文单词 “run” 表示什么动作？',
        options: ['跑', '走', '唱', '画'],
        answer: 0,
        explain: 'run 表示跑，walk 表示走，sing 表示唱，draw 表示画。',
        hints: ['在操场上比赛跑步的动作。', '只有三个字母，以 r 开头。']
      },
      {
        id: 'g2-en-14', subject: 'english', tag: '天气词汇', level: 1,
        prompt: '外面出大太阳了，“晴朗的”用英文怎么说？',
        options: ['sunny', 'rainy', 'snowy', 'cold'],
        answer: 0,
        explain: 'sun 是太阳，sunny 表示晴朗的。',
        hints: ['单词里藏着 sun（太阳）。', 'rainy 是下雨的。']
      },
      {
        id: 'g2-en-15', subject: 'english', tag: '日常交际', level: 1,
        prompt: '不小心撞到了同学，礼貌地道歉应该说？',
        options: ["I'm sorry.", 'Thank you.', 'Hello!', 'Good job!'],
        answer: 0,
        explain: "I'm sorry. 表示“对不起”。",
        hints: ['表达“对不起”的英文。', '包含 sorry 这个词。']
      },
      // 二年级扩充：科学 +6
      {
        id: 'g2-sc-5', subject: 'science', tag: '磁铁特性', level: 0,
        prompt: '磁铁能牢牢吸住下面哪种物体？',
        options: ['铁回形针', '塑料尺', '木铅笔', '橡皮擦'],
        answer: 0,
        explain: '磁铁能吸引铁、钴、镍等磁性材料，不能吸塑料、木头和橡胶。',
        hints: ['磁铁最喜欢吸哪种金属？', '找含铁的物品。']
      },
      {
        id: 'g2-sc-6', subject: 'science', tag: '月相常识', level: 0,
        prompt: '农历每个月十五左右，夜空中的月亮通常是什么形状？',
        options: ['圆圆的满月', '细细的月牙', '完全看不见', '三角形'],
        answer: 0,
        explain: '农历十五前后月亮最圆，称为满月（望月）。',
        hints: ['想想中秋节农历八月十五的月亮。', '像一个圆圆的大玉盘。']
      },
      {
        id: 'g2-sc-7', subject: 'science', tag: '材料特性', level: 1,
        prompt: '做雨伞的面料最需要具备下面哪种特点？',
        options: ['防水不透水', '容易吸水', '非常重', '一碰就碎'],
        answer: 0,
        explain: '雨伞用来遮雨，布料必须防水且轻便。',
        hints: ['下雨天撑伞是为了不被淋湿。', '水滴在伞面上会滑落。']
      },
      {
        id: 'g2-sc-8', subject: 'science', tag: '动物生长', level: 1,
        prompt: '小蝌蚪长大以后会变成哪种动物？',
        options: ['青蛙', '金鱼', '乌龟', '蜻蜓'],
        answer: 0,
        explain: '青蛙的发育过程：卵 → 蝌蚪 → 长出后腿和前腿 → 尾巴消失变成青蛙。',
        hints: ['经典故事《小蝌蚪找妈妈》。', '它会呱呱叫，捉害虫。']
      },
      {
        id: 'g2-sc-9', subject: 'science', tag: '土壤与生物', level: 1,
        prompt: '常在泥土里钻来钻去、帮助松土的小动物是？',
        options: ['蚯蚓', '蝴蝶', '蜜蜂', '燕子'],
        answer: 0,
        explain: '蚯蚓在土壤中活动可以疏松土壤、增加透气性。',
        hints: ['下过雨后常能看见它从土里爬出来。', '身体长长的、没有脚。']
      },
      {
        id: 'g2-sc-10', subject: 'science', tag: '方向辨认', level: 1,
        prompt: '傍晚太阳快落山时，太阳位于天空的哪个方向？',
        options: ['西方', '东方', '北方', '南方'],
        answer: 0,
        explain: '太阳每天东升西落，傍晚在西方落下。',
        hints: ['记住口诀“东升西落”。', '早晨在东，傍晚在西。']
      },
      {
        id: 'g2-sc-11', subject: 'science', tag: '动物习性', level: 0,
        prompt: '到了寒冷的冬天，青蛙和刺猬常常躲在洞里不吃不动，这种现象叫？',
        options: ['冬眠', '迁徙', '换毛', '夏眠'],
        answer: 0,
        explain: '冬眠是某些动物在寒冷冬季降低体温和代谢、度过严冬的生存方式。',
        hints: ['冬天睡大觉。', '名字里有“冬”和“眠”。']
      },
      {
        id: 'g2-sc-12', subject: 'science', tag: '自然现象', level: 0,
        prompt: '大雁在秋天排成“人”字或“一”字往南方飞，是为了？',
        options: ['寻找温暖和食物越冬', '去南方看雪', '玩捉迷藏', '躲避太阳'],
        answer: 0,
        explain: '大雁属于候鸟，秋天北方变冷食物减少，它们迁徙到温暖的南方过冬。',
        hints: ['北方冬天又冷又缺食物。', '南方冬天比较温暖。']
      },
      {
        id: 'g2-sc-13', subject: 'science', tag: '材料特性', level: 1,
        prompt: '窗户通常安装玻璃，是因为玻璃具有什么突出的特点？',
        options: ['透明能透光', '非常柔软', '很容易吸水', '能被磁铁吸住'],
        answer: 0,
        explain: '玻璃透明光滑，既能挡风防雨又能让阳光照进室内。',
        hints: ['透过玻璃可以看见窗外的风景。', '阳光能照进来。']
      },
      {
        id: 'g2-sc-14', subject: 'science', tag: '工具使用', level: 1,
        prompt: '想把一颗小蚂蚁看清楚细节，最适合使用的观察工具是？',
        options: ['放大镜', '尺子', '温度计', '指南针'],
        answer: 0,
        explain: '放大镜（凸透镜）能把微小的物体放大，方便观察细节。',
        hints: ['可以把小东西变大来看的镜片。', '名字里带“放大”二字。']
      },
      {
        id: 'g2-sc-15', subject: 'science', tag: '磁铁常识', level: 1,
        prompt: '一块条形磁铁上，磁性最强的部位在哪里？',
        options: ['两端的磁极（N极和S极）', '正中间', '随便哪里都一样', '只有侧面有磁性'],
        answer: 0,
        explain: '条形磁铁两端磁性最强（称为磁极），中间磁性最弱。',
        hints: ['把回形针撒在磁铁上，吸得最多的是哪两头？', '叫作磁极。']
      }
    ]
  };
});
