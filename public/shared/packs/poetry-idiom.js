/* PlayLearn 题库包 · 专题：古诗与成语特训（语文 32 题） */
(function (root, factory) {
  const pack = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = pack;
  } else if (root.PlayLearnQuestions && typeof root.PlayLearnQuestions.registerPack === 'function') {
    root.PlayLearnQuestions.registerPack(pack);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  return {
    id: 'poetry-idiom',
    name: '专题：古诗与成语特训',
    category: 'topic',
    grade: '语文专题',
    desc: '精选 32 道小学高频古诗名句与经典寓言成语，集中提升语文积累。',
    defaultEnabled: false,
    questions: [
      {
        id: 'tp-po-1', subject: 'chinese', tag: '古诗名句', level: 0,
        prompt: '“谁知盘中餐，粒粒皆辛苦”提醒我们要养成什么好习惯？',
        options: ['珍惜粮食', '早睡早起', '勤洗手', '多运动'],
        answer: 0,
        explain: '出自李绅《悯农》，赞美农民辛勤劳动，告诫人们爱惜每一粒粮食。',
        hints: ['“盘中餐”指碗盘里的饭菜。', '每一粒米都来之不易。']
      },
      {
        id: 'tp-po-2', subject: 'chinese', tag: '古诗名句', level: 0,
        prompt: '“小荷才露尖尖角，早有蜻蜓立上头”描写的是哪个季节？',
        options: ['初夏', '初春', '深秋', '寒冬'],
        answer: 0,
        explain: '出自杨万里《小池》，新荷初露、蜻蜓点水是初夏的生机景象。',
        hints: ['荷叶刚刚冒出水面，蜻蜓飞来了。', '这是夏天刚开始的时候。']
      },
      {
        id: 'tp-po-3', subject: 'chinese', tag: '古诗名句', level: 1,
        prompt: '“飞流直下三千尺，疑是银河落九天”描写的是哪里的瀑布？',
        options: ['庐山瀑布', '黄果树瀑布', '壶口瀑布', '德天瀑布'],
        answer: 0,
        explain: '出自李白《望庐山瀑布》，用夸张手法写出瀑布的雄伟壮观。',
        hints: ['诗题叫《望__瀑布》。', '这座山在江西，苏轼也写过它。']
      },
      {
        id: 'tp-po-4', subject: 'chinese', tag: '古诗名句', level: 1,
        prompt: '“春风又绿江南岸”的下一句是什么？',
        options: ['明月何时照我还', '二月春风似剪刀', '万条垂下绿丝绦', '春来江水绿如蓝'],
        answer: 0,
        explain: '王安石《泊船瓜洲》：春风又绿江南岸，明月何时照我还。',
        hints: ['诗人看着江岸春色，思念家乡。', '下一句提到了“明月”和“还（归家）”。']
      },
      {
        id: 'tp-po-5', subject: 'chinese', tag: '古诗名句', level: 2,
        prompt: '“千磨万击还坚劲，任尔东西南北风”赞美的是哪种植物？',
        options: ['竹子', '梅花', '菊花', '兰花'],
        answer: 0,
        explain: '出自郑燮《竹石》，赞美扎根岩缝、坚韧不拔的竹子。',
        hints: ['诗题叫《竹石》。', '这种植物四季常青、节节拔高。']
      },
      {
        id: 'tp-po-6', subject: 'chinese', tag: '古诗名句', level: 2,
        prompt: '“独在异乡为异客，每逢佳节倍思亲”中的“佳节”指哪个传统节日？',
        options: ['重阳节', '端午节', '中秋节', '元宵节'],
        answer: 0,
        explain: '出自王维《九月九日忆山东兄弟》，农历九月初九是重阳节。',
        hints: ['后两句提到登高和插茱萸。', '时间是农历九月初九。']
      },
      {
        id: 'tp-po-7', subject: 'chinese', tag: '古诗名句', level: 0,
        prompt: '“举头望明月”的下一句是？',
        options: ['低头思故乡', '疑是地上霜', '床前明月光', '明月何时照我还'],
        answer: 0,
        explain: '李白《静夜思》：举头望明月，低头思故乡。',
        hints: ['抬头看月亮，低头想什么？', '表达思乡之情。']
      },
      {
        id: 'tp-po-8', subject: 'chinese', tag: '古诗名句', level: 0,
        prompt: '“春眠不觉晓，处处闻啼鸟”描写的是什么时间？',
        options: ['春天的早晨', '夏天的中午', '秋天的傍晚', '冬天的深夜'],
        answer: 0,
        explain: '孟浩然《春晓》中的“晓”指天刚亮、早晨，描写春晨鸟鸣花落的生机。',
        hints: ['“晓”字是天亮的意思。', '一觉醒来听到到处都是鸟叫声。']
      },
      {
        id: 'tp-po-9', subject: 'chinese', tag: '古诗名句', level: 1,
        prompt: '“不知细叶谁裁出，二月春风似剪刀”赞美的是哪种树？',
        options: ['柳树', '松树', '枫树', '槐树'],
        answer: 0,
        explain: '出自贺知章《咏柳》，把二月春风比作裁出细长柳叶的剪刀。',
        hints: ['前两句是“碧玉妆成一树高，万条垂下绿丝绦”。', '枝条细长垂落，春天发嫩芽。']
      },
      {
        id: 'tp-po-10', subject: 'chinese', tag: '古诗名句', level: 1,
        prompt: '“桃花潭水深千尺，不及汪伦送我情”出自哪位诗人的作品？',
        options: ['李白', '杜甫', '王维', '白居易'],
        answer: 0,
        explain: '出自唐代李白《赠汪伦》，歌颂与朋友汪伦深厚的友情。',
        hints: ['他被称为“诗仙”。', '写过《静夜思》《望庐山瀑布》。']
      },
      {
        id: 'tp-po-11', subject: 'chinese', tag: '古诗名句', level: 1,
        prompt: '“谁言寸草心，报得三春晖”歌颂的是哪种情感？',
        options: ['母爱与感恩之情', '边塞将士的豪情', '送别好友的依恋', '游览名山的喜悦'],
        answer: 0,
        explain: '出自孟郊《游子吟》，用小草难以报答春晖比喻子女难以报答母亲的深恩。',
        hints: ['前两句是“慈母手中线，游子身上衣”。', '与母亲有关。']
      },
      {
        id: 'tp-po-12', subject: 'chinese', tag: '古诗名句', level: 1,
        prompt: '“接天莲叶无穷碧，映日荷花别样红”描写的是哪里六月的风光？',
        options: ['杭州西湖', '北京颐和园', '洞庭湖', '鄱阳湖'],
        answer: 0,
        explain: '出自宋代杨万里《晓出净慈寺送林子方》，前两句点明“毕竟西湖六月中”。',
        hints: ['前两句里有“毕竟西湖六月中”。', '这座湖在杭州。']
      },
      {
        id: 'tp-po-13', subject: 'chinese', tag: '古诗名句', level: 2,
        prompt: '“不识庐山真面目，只缘身在此山中”蕴含着什么道理？',
        options: ['看问题要跳出局部、全面客观', '爬山要带好地图', '庐山的雾气很大', '不要一个人去爬山'],
        answer: 0,
        explain: '出自苏轼《题西林壁》，说明当局者迷，只有站得高、跳出局限才能看清全貌。',
        hints: ['成语“当局者迷，旁观者清”与它意思相近。', '强调看待事物的角度。']
      },
      {
        id: 'tp-po-14', subject: 'chinese', tag: '古诗名句', level: 2,
        prompt: '“劝君更尽一杯酒，西出阳关无故人”属于哪一类古诗题材？',
        options: ['送别诗', '咏物诗', '田园诗', '怀古诗'],
        answer: 0,
        explain: '出自王维《送元二使安西》，写诗人在渭城为出使西域的老友饯行送别。',
        hints: ['诗题开头有一个“送”字。', '“无故人”指离开阳关后就见不到老朋友了。']
      },
      {
        id: 'tp-po-15', subject: 'chinese', tag: '古诗名句', level: 2,
        prompt: '“黄沙百战穿金甲，不破楼兰终不还”表现了边塞将士怎样的精神？',
        options: ['誓死保卫国家的豪迈决心', '思念家乡的软弱悲伤', '向往隐居的清闲心情', '欣赏大漠风光的惬意'],
        answer: 0,
        explain: '出自唐代王昌龄《从军行》，表现戍边将士不畏艰苦、誓破敌军的豪情壮志。',
        hints: ['“不破楼兰终不还”意思是打不败敌人绝不回家。', '非常坚定豪迈。']
      },
      {
        id: 'tp-po-16', subject: 'chinese', tag: '古诗名句', level: 2,
        prompt: '“落红不是无情物，化作春泥更护花”中的“落红”指的是什么？',
        options: ['落花', '夕阳', '红叶', '红霞'],
        answer: 0,
        explain: '出自龚自珍《己亥杂诗》，“落红”指凋落的花瓣，落入泥土化作养分滋养新花。',
        hints: ['后半句说它要“更护花”。', '花瓣凋落下来。']
      },
      {
        id: 'tp-id-1', subject: 'chinese', tag: '寓言成语', level: 0,
        prompt: '自己捂住耳朵去偷铃铛，以为别人也听不见，这个成语叫？',
        options: ['掩耳盗铃', '画蛇添足', '亡羊补牢', '自相矛盾'],
        answer: 0,
        explain: '掩耳盗铃比喻自己欺骗自己，明明掩盖不住却硬要掩盖。',
        hints: ['“掩”是捂住，“盗”是偷。', '把耳朵捂住去偷铃铛。']
      },
      {
        id: 'tp-id-2', subject: 'chinese', tag: '寓言成语', level: 0,
        prompt: '羊丢了以后赶紧修补羊圈，还不算晚，这个成语是？',
        options: ['亡羊补牢', '刻舟求剑', '狐假虎威', '拔苗助长'],
        answer: 0,
        explain: '亡羊补牢比喻出了问题以后及时补救，可以防止继续受损失。',
        hints: ['“亡”指丢失，“牢”指羊圈。', '丢了羊再修补羊圈。']
      },
      {
        id: 'tp-id-3', subject: 'chinese', tag: '寓言成语', level: 1,
        prompt: '画好蛇以后又多此一举地给蛇添上脚，这个成语是？',
        options: ['画蛇添足', '画龙点睛', '叶公好龙', '杯弓蛇影'],
        answer: 0,
        explain: '画蛇添足比喻做了多余的事，反而不合适。',
        hints: ['蛇本来没有脚。', '“足”就是脚的意思。']
      },
      {
        id: 'tp-id-4', subject: 'chinese', tag: '成语积累', level: 1,
        prompt: '形容读书非常勤奋、专心致志的成语是？',
        options: ['手不释卷', '走马观花', '三心二意', '半途而废'],
        answer: 0,
        explain: '手不释卷指手里一直拿着书舍不得放下，形容勤奋好学。',
        hints: ['“卷”指书卷，“释”是放下。', '手里舍不得放下书。']
      },
      {
        id: 'tp-id-5', subject: 'chinese', tag: '成语积累', level: 2,
        prompt: '下面哪个成语常用来比喻在关键处加上一笔，使内容更加生动有力？',
        options: ['画龙点睛', '滥竽充数', '南辕北辙', '杞人忧天'],
        answer: 0,
        explain: '画龙点睛原指画龙后点上眼睛龙就飞走了，现比喻点明主旨、使文章传神。',
        hints: ['“睛”指眼睛。', '给画好的龙点上眼睛。']
      },
      {
        id: 'tp-id-6', subject: 'chinese', tag: '成语积累', level: 2,
        prompt: '想去南方却驾车往北走，比喻行动和目的正好相反的成语是？',
        options: ['南辕北辙', '水落石出', '胸有成竹', '闻鸡起舞'],
        answer: 0,
        explain: '南辕北辙指心想往南而车子却向北行，比喻方向与目标背道而驰。',
        hints: ['成语里有“南”和“北”两个方向。', '辕是车辕，辙是车轮印。']
      },
      {
        id: 'tp-id-7', subject: 'chinese', tag: '寓言成语', level: 0,
        prompt: '狐狸借着老虎的威风吓跑百兽，这个成语叫？',
        options: ['狐假虎威', '虎头蛇尾', '如虎添翼', '龙腾虎跃'],
        answer: 0,
        explain: '狐假虎威比喻倚仗别人的势力去欺压或吓唬人，“假”是借的意思。',
        hints: ['故事里有狐狸和老虎。', '“假”在这里是“借”的意思。']
      },
      {
        id: 'tp-id-8', subject: 'chinese', tag: '寓言成语', level: 0,
        prompt: '农夫嫌禾苗长得慢，把禾苗一棵棵往上拔，结果全枯死了，这个成语是？',
        options: ['拔苗助长', '瓜熟蒂落', '水到渠成', '百花齐放'],
        answer: 0,
        explain: '拔苗助长（也作揠苗助长）比喻违反事物发展规律、急于求成反而坏事。',
        hints: ['动词是“拔”，对象是“苗”。', '想帮助禾苗快点长高。']
      },
      {
        id: 'tp-id-9', subject: 'chinese', tag: '寓言成语', level: 1,
        prompt: '楚国人掉剑落水后在船舷上刻记号，等船停了再下水找剑，这个成语是？',
        options: ['刻舟求剑', '破釜沉舟', '顺水推舟', '同舟共济'],
        answer: 0,
        explain: '刻舟求剑比喻拘泥成法、不知随着情况变化而变通。',
        hints: ['“舟”是船，“求”是寻找。', '在船上刻记号找剑。']
      },
      {
        id: 'tp-id-10', subject: 'chinese', tag: '寓言成语', level: 1,
        prompt: '卖兵器的人同时夸自己的矛最锋利、盾最坚固，结果自圆不了其说，这个成语是？',
        options: ['自相矛盾', '坚不可摧', '无懈可击', '一箭双雕'],
        answer: 0,
        explain: '自相矛盾比喻说话或做事前后抵触、互相不一致。',
        hints: ['两种兵器分别是“矛”和“盾”。', '自己说的两句话互相打架。']
      },
      {
        id: 'tp-id-11', subject: 'chinese', tag: '成语典故', level: 1,
        prompt: '晋代祖逖听到公鸡打鸣就起床练剑，形容有志之士及时奋发努力的成语是？',
        options: ['闻鸡起舞', '鹤立鸡群', '呆若木鸡', '画饼充饥'],
        answer: 0,
        explain: '闻鸡起舞指听到鸡叫就起身舞剑，比喻有志报国的人刻苦奋发。',
        hints: ['“闻”是听到，“舞”是舞剑。', '天一亮公鸡叫就起床练习。']
      },
      {
        id: 'tp-id-12', subject: 'chinese', tag: '成语典故', level: 1,
        prompt: '不会吹竽的南郭先生混在乐队里充数，比喻没有真本领混在行家里的是？',
        options: ['滥竽充数', '对牛弹琴', '高山流水', '余音绕梁'],
        answer: 0,
        explain: '滥竽充数比喻无本领的冒充有本领，或以次充好。',
        hints: ['成语里有一种古代乐器“竽”。', '混在人堆里凑个数。']
      },
      {
        id: 'tp-id-13', subject: 'chinese', tag: '成语积累', level: 1,
        prompt: '比喻办事之前心里早已经有了周密成熟的想法和把握，这个成语是？',
        options: ['胸有成竹', '竹篮打水', '势如破竹', '青梅竹马'],
        answer: 0,
        explain: '宋代文同画竹前心中已装满竹子的完整形象，胸有成竹比喻事前已有充分把握。',
        hints: ['成语和画竹子有关。', '心里已经有了完整的竹子。']
      },
      {
        id: 'tp-id-14', subject: 'chinese', tag: '成语典故', level: 2,
        prompt: '把杯子里映出的弓影当成小蛇而吓出病来，比喻疑神疑鬼、自相惊扰的成语是？',
        options: ['杯弓蛇影', '草木皆兵', '惊弓之鸟', '打草惊蛇'],
        answer: 0,
        explain: '杯弓蛇影形容因疑心过重而把不存在的事情当真，自己吓唬自己。',
        hints: ['酒杯里映出墙上弓的影子。', '以为杯子里有条蛇。']
      },
      {
        id: 'tp-id-15', subject: 'chinese', tag: '成语积累', level: 2,
        prompt: '“塞翁失马，焉知非福”告诉我们什么道理？',
        options: ['坏事在一定条件下也可能变成好事', '养马一定要拴牢', '不要去边塞旅行', '丢了东西不用找'],
        answer: 0,
        explain: '塞翁失马比喻一时虽然受到损失，但也许反而因此得到好处，要辩证看待得失。',
        hints: ['“焉知非福”意思是“怎么知道不是好事呢”。', '祸福可以相互转化。']
      },
      {
        id: 'tp-id-16', subject: 'chinese', tag: '成语典故', level: 2,
        prompt: '比喻一个人表面上很喜欢某样东西，真遇到时却吓得不敢面对的成语是？',
        options: ['叶公好龙', '画龙点睛', '龙马精神', '车水马龙'],
        answer: 0,
        explain: '叶公屋里画满龙，真龙降临时却吓得魂飞魄散，比喻并非真正爱好。',
        hints: ['故事主人公姓叶。', '他家里到处画着龙。']
      }
    ]
  };
});
