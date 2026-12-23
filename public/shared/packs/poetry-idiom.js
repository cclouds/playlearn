/* PlayLearn 题库包 · 专题：古诗与成语特训（语文 12 题） */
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
    desc: '精选小学高频古诗名句与经典寓言成语，集中提升语文积累。',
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
      }
    ]
  };
});
