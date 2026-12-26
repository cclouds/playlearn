/* PlayLearn 题库包 · 四年级进阶包（语数英科 60 题） */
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
    desc: '大数读写、运算律、角与三角形、进阶古诗与电路科学（语数英科 60 题）。',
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
      },
      // 四年级扩充：语文 +6
      {
        id: 'g4-ch-5', subject: 'chinese', tag: '古诗', level: 1,
        prompt: '“一道残阳铺水中，半江瑟瑟半江红”出自白居易的哪首诗？',
        options: ['《暮江吟》', '《忆江南》', '《池上》', '《赋得古原草送别》'],
        answer: 0,
        explain: '白居易《暮江吟》描写傍晚残阳映照江面的绚丽景色。',
        hints: ['“暮”指傍晚，“江”指江面。', '诗中还有“可怜九月初三夜”。']
      },
      {
        id: 'g4-ch-6', subject: 'chinese', tag: '古诗', level: 1,
        prompt: '“但使龙城飞将在，不教胡马度阴山”出自王昌龄的？',
        options: ['《出塞》', '《凉州词》', '《夏日绝句》', '《芙蓉楼送辛渐》'],
        answer: 0,
        explain: '王昌龄《出塞》抒发了保家卫国、期盼良将戍边的豪情。',
        hints: ['这是一首著名的边塞诗。', '前两句是“秦时明月汉时关”。']
      },
      {
        id: 'g4-ch-7', subject: 'chinese', tag: '神话成语', level: 1,
        prompt: '传说中开天辟地的中国古代神话人物是？',
        options: ['盘古', '女娲', '夸父', '神农'],
        answer: 0,
        explain: '《盘古开天地》讲述了盘古劈开混沌、顶天立地的神话故事。',
        hints: ['成语“盘古开天”。', '女娲补天，夸父逐日。']
      },
      {
        id: 'g4-ch-8', subject: 'chinese', tag: '修辞手法', level: 1,
        prompt: '“飞流直下三千尺”主要运用了什么修辞手法？',
        options: ['夸张', '拟人', '排比', '设问'],
        answer: 0,
        explain: '用“三千尺”极力放大瀑布落差，突出雄伟气势，这是夸张。',
        hints: ['瀑布真的刚好三千尺高吗？', '故意把事物说得更大或更小叫夸张。']
      },
      {
        id: 'g4-ch-9', subject: 'chinese', tag: '成语积累', level: 2,
        prompt: '形容声音非常响亮，好像要把大地都震动了的成语是？',
        options: ['震耳欲聋', '鸦雀无声', '悄无声息', '低声细语'],
        answer: 0,
        explain: '震耳欲聋形容声音很大，耳朵都快震聋了；其余三项形容非常安静。',
        hints: ['排除表示“安静”的三个选项。', '成语里有“震耳”二字。']
      },
      {
        id: 'g4-ch-10', subject: 'chinese', tag: '病句修改', level: 2,
        prompt: '下面哪句话没有语病？',
        options: ['我们要养成认真听讲的好习惯。', '我们要发扬认真听讲的好习惯。', '通过努力，使他取得了好成绩。', '春天的校园是一个美丽的季节。'],
        answer: 0,
        explain: '“习惯”与“养成”搭配；“通过……使……”缺主语；校园不是季节。',
        hints: ['“习惯”应该搭配“养成”还是“发扬”？', '检查主语和宾语搭配是否合理。']
      },
      {
        id: 'g4-ch-11', subject: 'chinese', tag: '古诗', level: 1,
        prompt: '“梅须逊雪三分白，雪却输梅一段香”出自卢钺《雪梅》，它告诉我们什么道理？',
        options: ['事物各有长短，要取长补短', '雪比梅花好看得多', '冬天只有梅花开', '梅花没有雪白所以不好看'],
        answer: 0,
        explain: '梅花不如雪白，但雪不如梅香，借梅雪对比说明万物各有所长、各有所短。',
        hints: ['梅花香，雪花白，各有优势。', '和“尺有所短，寸有所长”道理相通。']
      },
      {
        id: 'g4-ch-12', subject: 'chinese', tag: '古诗', level: 1,
        prompt: '“生当作人杰，死亦为鬼雄”出自宋代哪位女词人的《夏日绝句》？',
        options: ['李清照', '辛弃疾', '陆游', '苏轼'],
        answer: 0,
        explain: '宋代著名女词人李清照写下《夏日绝句》，借项羽典故抒发刚烈爱国情怀。',
        hints: ['她是宋代最著名的女词人。', '号易安居士。']
      },
      {
        id: 'g4-ch-13', subject: 'chinese', tag: '修辞手法', level: 1,
        prompt: '“是谁来呼风唤雨呢？当然是人类。”这句话运用了什么修辞手法？',
        options: ['设问', '反问', '比喻', '拟人'],
        answer: 0,
        explain: '自问自答、引起读者注意和思考的修辞手法叫设问。',
        hints: ['前面提出问题，后面自己给出答案。', '自问自答是设问，只问不答是反问。']
      },
      {
        id: 'g4-ch-14', subject: 'chinese', tag: '谚语积累', level: 1,
        prompt: '气象谚语“立了秋，把扇丢”反映了什么自然变化？',
        options: ['立秋之后天气逐渐转凉', '立秋之后天气更热', '立秋一定要买新扇子', '立秋就会下大雪'],
        answer: 0,
        explain: '立秋是秋季第一个节气，之后暑气渐退、早晚转凉，不再需要整天摇扇子了。',
        hints: ['不用扇子说明天气变热还是变凉了？', '立秋之后进入秋天。']
      },
      {
        id: 'g4-ch-15', subject: 'chinese', tag: '文言常识', level: 2,
        prompt: '《囊萤夜读》中车胤抓来萤火虫装在袋子里照明读书，这个故事赞美了什么品质？',
        options: ['勤奋刻苦、热爱学习', '喜欢抓昆虫玩', '眼神非常好', '擅长做布袋'],
        answer: 0,
        explain: '晋代车胤家贫无油点灯，便捉萤火虫照明坚持读书，成为勤学典范。',
        hints: ['“夜读”指的是夜晚读书。', '条件艰苦仍然坚持学习。']
      },
      // 四年级扩充：数学 +6
      {
        id: 'g4-ma-5', subject: 'math', tag: '运算律', level: 1,
        prompt: '算式 125 × 88 可以巧妙拆成下面哪一个来口算？',
        options: ['125 × 8 × 11', '125 × 80 + 8', '125 × 8 + 80', '100 × 88 + 25'],
        answer: 0,
        explain: '125 × 8 = 1000，把 88 拆成 8 × 11，1000 × 11 = 11000。',
        hints: ['125 的好朋友是 8。', '88 等于 8 乘 11。']
      },
      {
        id: 'g4-ma-6', subject: 'math', tag: '小数性质', level: 1,
        prompt: '把 0.8 改写成以 0.01 为计数单位的小数是？',
        options: ['0.80', '0.08', '8.00', '0.800'],
        answer: 0,
        explain: '小数末尾添上 0 大小不变，两位小数的计数单位是 0.01，所以是 0.80。',
        hints: ['小数末尾添 0 大小不变。', '0.01 表示两位小数。']
      },
      {
        id: 'g4-ma-7', subject: 'math', tag: '平行与垂直', level: 1,
        prompt: '在同一平面内，永远不相交的两条直线叫做什么？',
        options: ['平行线', '垂线', '相交线', '射线'],
        answer: 0,
        explain: '同一平面内永不相交的两条直线互相平行。',
        hints: ['想想笔直的铁轨。', '两条线保持同样间距一直延伸。']
      },
      {
        id: 'g4-ma-8', subject: 'math', tag: '三角形三边', level: 2,
        prompt: '下面哪组长度的小棒（单位：厘米）可以围成一个三角形？',
        options: ['4、5、6', '2、3、6', '3、4、7', '1、2、5'],
        answer: 0,
        explain: '三角形任意两边之和大于第三边，只有 4 + 5 > 6 满足条件。',
        hints: ['把较短的两根加起来，必须大于最长那根。', '算一算 4 + 5 和 6 的大小。']
      },
      {
        id: 'g4-ma-9', subject: 'math', tag: '平均数', level: 2,
        prompt: '乐乐三次跳绳成绩分别是 90 下、96 下、102 下，他的平均成绩是多少下？',
        options: ['96 下', '94 下', '98 下', '95 下'],
        answer: 0,
        explain: '(90 + 96 + 102) ÷ 3 = 288 ÷ 3 = 96（下），也可用移多补少法。',
        hints: ['把 102 多出的 6 分给 90，三个数都变成几？', '三数之和除以 3。']
      },
      {
        id: 'g4-ma-10', subject: 'math', tag: '面积单位', level: 2,
        prompt: '1 公顷等于多少平方米？',
        options: ['10000 平方米', '100 平方米', '1000 平方米', '1000000 平方米'],
        answer: 0,
        explain: '边长 100 米的正方形面积是 1 公顷，100 × 100 = 10000 平方米。',
        hints: ['边长 100 米的正方形就是 1 公顷。', '100 × 100 等于多少？']
      },
      {
        id: 'g4-ma-11', subject: 'math', tag: '小数移动', level: 1,
        prompt: '把 3.25 的小数点向右移动两位，这个数变成多少？',
        options: ['325', '32.5', '0.325', '3250'],
        answer: 0,
        explain: '小数点向右移动两位相当于原数乘 100，3.25 × 100 = 325。',
        hints: ['小数点向右移，数会变大。', '移动两位就是扩大 100 倍。']
      },
      {
        id: 'g4-ma-12', subject: 'math', tag: '乘法分配律', level: 1,
        prompt: '计算 37 × 99 + 37，用简便算法结果是多少？',
        options: ['3700', '3663', '3737', '370'],
        answer: 0,
        explain: '37 × 99 + 37 × 1 = 37 × (99 + 1) = 37 × 100 = 3700。',
        hints: ['把最后的 37 看作 37 × 1。', '提取公因数 37，括号里是 99 + 1。']
      },
      {
        id: 'g4-ma-13', subject: 'math', tag: '角的分类', level: 1,
        prompt: '钟面上 6 时整，时针和分针形成的角是什么角？',
        options: ['平角（180°）', '直角（90°）', '周角（360°）', '锐角'],
        answer: 0,
        explain: '6 时整时针指 6、分针指 12，成一条直线，是 180° 的平角。',
        hints: ['分针朝正上，时针朝正下。', '刚好拉成一条直线。']
      },
      {
        id: 'g4-ma-14', subject: 'math', tag: '三位数乘两位数', level: 2,
        prompt: '估算 198 × 21 的结果，最接近下面哪个数？',
        options: ['4000', '2000', '6000', '400'],
        answer: 0,
        explain: '把 198 看作 200，把 21 看作 20，200 × 20 = 4000。',
        hints: ['198 接近 200，21 接近 20。', '口算 200 × 20。']
      },
      {
        id: 'g4-ma-15', subject: 'math', tag: '四边形内角和', level: 2,
        prompt: '任意一个四边形的四个内角之和是多少度？',
        options: ['360°', '180°', '270°', '540°'],
        answer: 0,
        explain: '任意四边形连一条对角线可分成 2 个三角形，内角和 = 180° × 2 = 360°。',
        hints: ['想想长方形有四个 90° 的直角。', '90° × 4 等于多少度？']
      },
      // 四年级扩充：英语 +6
      {
        id: 'g4-en-5', subject: 'english', tag: '教室设施', level: 1,
        prompt: '英文单词 “blackboard” 是教室里的哪样物品？',
        options: ['黑板', '风扇', '讲台', '窗户'],
        answer: 0,
        explain: 'black（黑色）+ board（板）= blackboard（黑板）。',
        hints: ['拆成 black 和 board 两个词看。', '老师在上面写粉笔字。']
      },
      {
        id: 'g4-en-6', subject: 'english', tag: '天气词汇', level: 1,
        prompt: '“多云的”用英文怎么说？',
        options: ['cloudy', 'windy', 'snowy', 'sunny'],
        answer: 0,
        explain: 'cloud 是云，cloudy 是多云的；windy 多风，snowy 下雪，sunny 晴朗。',
        hints: ['cloud 的意思是“云”。', '在 cloud 后面加 y。']
      },
      {
        id: 'g4-en-7', subject: 'english', tag: '衣物词汇', level: 1,
        prompt: '英文单词 “sweater” 是哪种衣物？',
        options: ['毛衣', '短裤', '鞋子', '袜子'],
        answer: 0,
        explain: 'sweater 是毛衣，shorts 是短裤，shoes 是鞋子，socks 是袜子。',
        hints: ['秋天和冬天穿在身上保暖的针织上衣。', '以 sw- 开头。']
      },
      {
        id: 'g4-en-8', subject: 'english', tag: '校园场所', level: 1,
        prompt: '学校里借书看书的地方 “library” 是指？',
        options: ['图书馆', '操场', '食堂', '音乐教室'],
        answer: 0,
        explain: 'library 是图书馆，playground 是操场。',
        hints: ['里面摆满了一排排书架。', '保持安静看书的地方。']
      },
      {
        id: 'g4-en-9', subject: 'english', tag: '农场动物', level: 2,
        prompt: '复数形式与单数形式完全一样的动物单词是？',
        options: ['sheep', 'horse', 'cow', 'hen'],
        answer: 0,
        explain: 'sheep（绵羊）单复数同形，一只绵羊是 a sheep，两只绵羊是 two sheep。',
        hints: ['想一想“绵羊”的英文复数加不加 s。', 'horse/cow/hen 复数都要加 s。']
      },
      {
        id: 'g4-en-10', subject: 'english', tag: '餐桌礼仪', level: 2,
        prompt: '想请别人把筷子递给你，礼貌的英文说法是？',
        options: ['Would you please pass me the chopsticks?', 'Give me chopsticks now!', 'Where are my shoes?', 'I like noodles.'],
        answer: 0,
        explain: 'Would you please pass me ...? 是礼貌请人递东西的表达。',
        hints: ['找带有 please 且提到 chopsticks（筷子）的句子。', 'pass 表示传递。']
      },
      {
        id: 'g4-en-11', subject: 'english', tag: '学科词汇', level: 1,
        prompt: '课程表上的 “PE class” 指的是哪一门课？',
        options: ['体育课', '美术课', '音乐课', '数学课'],
        answer: 0,
        explain: 'PE 是 Physical Education（体育）的缩写。',
        hints: ['上这门课要去操场跑步打球。', '美术是 art，音乐是 music。']
      },
      {
        id: 'g4-en-12', subject: 'english', tag: '食物词汇', level: 1,
        prompt: '英文单词 “vegetable” 的中文意思是？',
        options: ['蔬菜', '水果', '甜点', '饮料'],
        answer: 0,
        explain: 'vegetable 表示蔬菜，fruit 表示水果。',
        hints: ['西红柿、胡萝卜、青菜都属于它。', 'fruit 是水果。']
      },
      {
        id: 'g4-en-13', subject: 'english', tag: '家居房间', level: 1,
        prompt: '家里用来做饭的房间 “kitchen” 是指？',
        options: ['厨房', '卧室', '客厅', '书房'],
        answer: 0,
        explain: 'kitchen 厨房，bedroom 卧室，living room 客厅，study 书房。',
        hints: ['爸爸妈妈在里面炒菜煮汤。', '以 k 开头。']
      },
      {
        id: 'g4-en-14', subject: 'english', tag: '物主提问', level: 2,
        prompt: '捡到一件外套，想问“这是谁的外套？”，应该用哪个疑问词开头？',
        options: ['Whose', 'Who', 'Where', 'When'],
        answer: 0,
        explain: 'Whose coat is this? 中 whose 表示“谁的”。',
        hints: ['who 是“谁”，表示“谁的”要在后面加字母。', 'whose + 名词。']
      },
      {
        id: 'g4-en-15', subject: 'english', tag: '形容词', level: 1,
        prompt: '形容一件玩具价格很便宜用 “cheap”，它的反义词（昂贵的）是？',
        options: ['expensive', 'pretty', 'nice', 'small'],
        answer: 0,
        explain: 'cheap（便宜的）的反义词是 expensive（昂贵的）。',
        hints: ['买东西时觉得太贵了会说 It is too ...', '以 ex- 开头。']
      },
      // 四年级扩充：科学 +6
      {
        id: 'g4-sc-5', subject: 'science', tag: '声音传播', level: 1,
        prompt: '宇航员在没有空气的月球表面面对面说话，不靠无线电设备能直接听见吗？',
        options: ['不能，声音不能在真空中传播', '能，声音传播很快', '只能听见很小的声音', '只有大喊才能听见'],
        answer: 0,
        explain: '声音的传播需要固体、液体或气体等介质，真空中无法传声。',
        hints: ['月球上没有空气，接近真空。', '声音需要靠介质传播。']
      },
      {
        id: 'g4-sc-6', subject: 'science', tag: '弹力与重力', level: 1,
        prompt: '熟透的苹果总是向地面落下来，这是因为受到什么力的作用？',
        options: ['地球的重力', '磁铁的磁力', '水的浮力', '空气的推力'],
        answer: 0,
        explain: '地球对附近物体有向下的吸引力，叫做重力。',
        hints: ['牛顿看到苹果落地思考的问题。', '地球把物体往地心拉的力。']
      },
      {
        id: 'g4-sc-7', subject: 'science', tag: '摩擦力', level: 1,
        prompt: '鞋底刻上凹凸不平的花纹，主要目的是？',
        options: ['增大摩擦力防止滑倒', '减小摩擦力跑得更快', '让鞋子更轻', '节约材料'],
        answer: 0,
        explain: '接触面越粗糙，摩擦力越大，鞋底花纹可以增大摩擦防滑。',
        hints: ['光滑的冰面为什么容易滑倒？', '粗糙表面摩擦力更大。']
      },
      {
        id: 'g4-sc-8', subject: 'science', tag: '植物繁殖', level: 2,
        prompt: '蒲公英的种子长着白色小绒毛，它主要靠什么传播种子？',
        options: ['风力传播', '水流传播', '弹射传播', '动物钩挂'],
        answer: 0,
        explain: '蒲公英种子轻且带冠毛，像小降落伞一样随风飘向远方。',
        hints: ['对着蒲公英轻轻吹一口气会发生什么？', '像降落伞一样乘风飞走。']
      },
      {
        id: 'g4-sc-9', subject: 'science', tag: '岩石与矿物', level: 2,
        prompt: '在自然界中，我们常用来做铅笔芯主要原料的矿物是？',
        options: ['石墨', '金刚石', '食盐', '石英'],
        answer: 0,
        explain: '石墨质地很软、呈黑灰色，能在纸上留下痕迹，是铅笔芯的主要原料。',
        hints: ['虽然叫“铅笔”，但其实不含铅。', '它软软的黑黑的，名字带“墨”。']
      },
      {
        id: 'g4-sc-10', subject: 'science', tag: '呼吸系统', level: 2,
        prompt: '人体进行气体交换（吸入氧气、呼出二氧化碳）的主要器官是？',
        options: ['肺', '胃', '心脏', '大脑'],
        answer: 0,
        explain: '肺是呼吸系统的核心器官，负责把氧气送入血液并排出二氧化碳。',
        hints: ['深吸一口气，胸腔里鼓起来的是什么器官？', '胃负责消化，肺负责呼吸。']
      },
      {
        id: 'g4-sc-11', subject: 'science', tag: '安全用电', level: 1,
        prompt: '下面哪种用电行为是绝对危险、禁止做的？',
        options: ['用湿手去触摸插座和开关', '离开房间顺手关灯', '远离高压电线杆', '雷雨天不躲在大树下'],
        answer: 0,
        explain: '自来水能够导电，用湿手触摸插座或电器开关极易引发触电事故。',
        hints: ['水能导电，手湿的时候碰电非常危险。', '找不安全的选项。']
      },
      {
        id: 'g4-sc-12', subject: 'science', tag: '声音高低', level: 2,
        prompt: '拨动吉他琴弦时，如果把琴弦拧得更紧、振动得更快，发出的音调会？',
        options: ['变高', '变低', '不变', '变成无声'],
        answer: 0,
        explain: '物体振动频率越快，声音的音调越高；振动越慢，音调越低。',
        hints: ['振动快对应高音还是低音？', '越紧越短的琴弦声音越清脆高亢。']
      },
      {
        id: 'g4-sc-13', subject: 'science', tag: '消化系统', level: 1,
        prompt: '我们吃进去的食物，最初是在哪个部位被牙齿嚼碎并与唾液混合的？',
        options: ['口腔', '胃', '小肠', '食道'],
        answer: 0,
        explain: '口腔是消化道的第一站，牙齿咀嚼、舌头搅拌、唾液初步消化淀粉。',
        hints: ['牙齿长在哪里？', '消化旅程的第一站。']
      },
      {
        id: 'g4-sc-14', subject: 'science', tag: '弹簧测力计', level: 1,
        prompt: '实验室里用来测量力的大小的工具是弹簧测力计，力的国际单位是？',
        options: ['牛顿（N）', '千克（kg）', '米（m）', '摄氏度（℃）'],
        answer: 0,
        explain: '为了纪念科学家牛顿，力的国际单位命名为牛顿，简称牛，符号 N。',
        hints: ['以发现万有引力的科学家名字命名。', '符号是大写字母 N。']
      },
      {
        id: 'g4-sc-15', subject: 'science', tag: '花的构造', level: 2,
        prompt: '绿色开花植物中，将来能够发育成果实和种子的器官是？',
        options: ['花', '根', '茎', '叶'],
        answer: 0,
        explain: '花经过传粉和受精后，子房发育成果实，胚珠发育成种子。',
        hints: ['俗话说“开花结果”。', '先开花，再结出果实。']
      }
    ]
  };
});
