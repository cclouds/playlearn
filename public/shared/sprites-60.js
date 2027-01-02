/* PlayLearn V4.1 · 60 只原创学科精灵图鉴与属性克制数据（零付费抽卡、知识点掌握解锁进化） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlayLearnSprites60 = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const RARITIES = {
    common: { id: 'common', label: '普通', color: '#4d7c6f', bg: '#ecf8f3', captureHits: 1, basePower: 40, rewardXp: 20, rewardCoins: 15 },
    rare: { id: 'rare', label: '稀有', color: '#2b7de9', bg: '#eaf3ff', captureHits: 2, basePower: 58, rewardXp: 35, rewardCoins: 25 },
    epic: { id: 'epic', label: '史诗', color: '#8a4ec7', bg: '#f4ebff', captureHits: 2, basePower: 78, rewardXp: 55, rewardCoins: 40 },
    legendary: { id: 'legendary', label: '传说', color: '#d97706', bg: '#fff5e0', captureHits: 3, basePower: 100, rewardXp: 85, rewardCoins: 60 }
  };

  // 属性克制循环：语文(草) 克 英语(水) 克 数学(火) 克 科学(电) 克 语文(草)
  const ELEMENTS = {
    chinese: { id: 'chinese', name: '语文·草木', short: '语文', icon: '🌿', color: '#2e8b57', beats: 'english', weakTo: 'science', habitat: '诗词竹林' },
    math: { id: 'math', name: '数学·烈焰', short: '数学', icon: '🔥', color: '#d9532f', beats: 'science', weakTo: 'english', habitat: '几何火山' },
    english: { id: 'english', name: '英语·碧波', short: '英语', icon: '💧', color: '#1e78c8', beats: 'math', weakTo: 'chinese', habitat: '词海晴湾' },
    science: { id: 'science', name: '科学·星电', short: '科学', icon: '⚡', color: '#8a4ec7', beats: 'chinese', weakTo: 'math', habitat: '星磁穹顶' }
  };

  function getTypeEffectiveness(attackerSubj, defenderSubj) {
    const atk = ELEMENTS[attackerSubj];
    if (!atk || !ELEMENTS[defenderSubj]) return { multiplier: 1, label: '普通效果' };
    if (atk.beats === defenderSubj) return { multiplier: 1.35, label: '属性克制 ×1.35' };
    if (atk.weakTo === defenderSubj) return { multiplier: 0.8, label: '被克减伤 ×0.8' };
    return { multiplier: 1, label: '均衡对决 ×1.0' };
  }

  // 每学科 15 只（7 普通 + 4 稀有 + 3 史诗 + 1 传说）= 60 只原创精灵
  // [id, subject, rarity, name, evo2, evo3, e1, e2, e3, skillName, skillDesc, masteryTag, evo2Mastery, evo3Mastery, lore]
  const RAW_SPRITES = [
    // ===== 语文 · 草木系（15 只）=====
    ['sp-ch-01', 'chinese', 'common', '竹叶芽', '青竹侠', '凌云竹圣', '🌱', '🎋', '🎍', '诗韵轻风', '回答语文题额外鼓舞士气', '古诗', 3, 8, '总爱在清晨伴着朗读声舒展嫩叶。'],
    ['sp-ch-02', 'chinese', 'common', '墨点蛙', '砚台蛙', '翰墨蛙仙', '🐸', '🖋️', '🦚', '妙笔生花', '成语连击提升攻击力', '成语', 3, 8, '肚皮里藏着一滴会跳舞的清香墨水。'],
    ['sp-ch-03', 'chinese', 'common', '拼音雀', '声韵莺', '百灵词凰', '🐤', '🐦', '🕊️', '声调音波', '精准区分平翘舌与前后鼻音', '字音字形', 3, 8, '唱出的每个音符都标着准确声调。'],
    ['sp-ch-04', 'chinese', 'common', '纸鸢蝶', '书签蝶', '锦卷凤蝶', '🦋', '📜', '✨', '书页旋风', '整理段落脉络如清风拂过', '阅读', 3, 8, '翅膀像翻开的宣纸，写满童谣。'],
    ['sp-ch-05', 'chinese', 'common', '句号蜗', '标点螺', '文脉宝螺', '🐌', '🐚', '🌟', '停顿护甲', '正确使用标点抵挡伤害', '标点', 3, 8, '背壳上画着逗号、句号与感叹号。'],
    ['sp-ch-06', 'chinese', 'common', '梅花兔', '雪梅兔', '暗香玉兔', '🐰', '🌸', '🐇', '踏雪寻诗', '寒冬也能想起温暖的咏梅诗', '古诗', 4, 9, '耳朵上落着两朵永不凋谢的小红梅。'],
    ['sp-ch-07', 'chinese', 'common', '莲蓬鸭', '采莲鸭', '青莲羽仙', '🦆', '🪷', '🦢', '江南莲歌', '水波声中吟诵江南风光', '古诗', 4, 9, '最爱在荷叶间听大家背《江南》。'],
    ['sp-ch-08', 'chinese', 'rare', '云锦狐', '锦绣狐', '九章文狐', '🦊', '🧣', '🦌', '火眼挑错', '一眼揪出病句与错别字', '病句修改', 5, 12, '尾巴像展开的云锦画卷，细腻灵敏。'],
    ['sp-ch-09', 'chinese', 'rare', '灯谜猫', '花灯狸', '元夕灵猫', '🐱', '🏮', '🐯', '猜谜闪击', '在字谜与成语中迅速找出线索', '成语', 5, 12, '眼珠像元宵灯笼一样亮晶晶。'],
    ['sp-ch-10', 'chinese', 'rare', '折柳燕', '春风燕', '青云飞燕', '🐦', '🌿', '🦅', '对仗双翼', '巧用对偶和比喻打出双倍气势', '修辞', 5, 12, '春天最早带来柳绿花红的好消息。'],
    ['sp-ch-11', 'chinese', 'rare', '砚墨龟', '碑林龟', '沧海书玄', '🐢', '🪨', '🐉', '厚积薄发', '积累越多好词好句防御越高', '词语', 5, 12, '龟甲上刻满工整的楷书名言。'],
    ['sp-ch-12', 'chinese', 'epic', '古诗灵鹿', '盛唐诗鹿', '星河诗圣鹿', '🦌', '🌾', '🦄', '飞花令阵', '连吟诗句召唤花瓣雨攻击', '古诗', 7, 15, '脚印落处就会盛开唐诗宋词之花。'],
    ['sp-ch-13', 'chinese', 'epic', '兰亭鹤', '松风丹鹤', '书圣云鹤', '🦢', '🖌️', '🪽', '笔走龙蛇', '行云流水般挥洒高额伤害', '修辞', 7, 15, '展翅时羽毛会在空中写出楷书大字。'],
    ['sp-ch-14', 'chinese', 'epic', '竹简熊猫', '国学熊侠', '儒雅竹宗', '🐼', '📚', '👑', '成语护体', '用寓言智慧化解对手攻势', '寓言成语', 7, 15, '随身抱着三卷古竹简，爱讲成语故事。'],
    ['sp-ch-15', 'chinese', 'legendary', '文曲青龙', '诗海苍龙', '万卷青冥龙', '🐲', '🌿', '🐉', '文心雕龙', '汇聚千古诗韵释放草木绝招', '古诗', 10, 20, '传说中守护诗词竹林的东方文曲神兽。'],

    // ===== 数学 · 烈焰系（15 只）=====
    ['sp-ma-01', 'math', 'common', '火花喵', '口算狸', '烈焰算狮', '🐱', '🔥', '🦁', '速算火花', '加减心算越快伤害越高', '加减', 3, 8, '胡须会随着九九乘法口诀闪烁。'],
    ['sp-ma-02', 'math', 'common', '积木龙', '方阵龙', '几何炎龙', '🦎', '🧱', '🦖', '周长丈量', '精准测量图形边长强化护盾', '几何', 3, 8, '背上鳞片全都是标准小正方形。'],
    ['sp-ma-03', 'math', 'common', '算珠松鼠', '算盘侠鼠', '金算飞鼠', '🐿️', '🧮', '⚡', '拨珠连打', '快速拨动算珠打出连击', '乘法', 3, 8, '颊囊里总是装满亮晶晶的红算珠。'],
    ['sp-ma-04', 'math', 'common', '三角企鹅', '直角雪鹅', '金字塔王鹅', '🐧', '📐', '🦅', '角度瞄准', '利用直角锐角精准命中目标', '几何', 3, 8, '走路永远沿着等边三角形路线。'],
    ['sp-ma-05', 'math', 'common', '时钟仓鼠', '发条金鼠', '时空表鼠', '🐹', '⏰', '🕰️', '分秒必争', '换算时分秒抢占先手节奏', '时间', 3, 8, '小跑轮每转六十圈刚好是一分钟。'],
    ['sp-ma-06', 'math', 'common', '分数蜜蜂', '半糖工蜂', '黄金分蜂后', '🐝', '🍯', '👑', '等分蜂刺', '把能量均匀切分触发倍率加成', '分数', 4, 9, '筑出的六边形蜂巢总是完美对称。'],
    ['sp-ma-07', 'math', 'common', '尺规刺猬', '刻度铁猬', '银针测绘猬', '🦔', '📏', '💎', '毫米针雨', '单位换算无误即可射出针雨', '单位', 4, 9, '每一根刺上都标着厘米和毫米刻度。'],
    ['sp-ma-08', 'math', 'rare', '齿轮焰犬', '时计烈犬', '恒星炎狼', '🐕', '⚙️', '🐺', '精准审题', '拆解应用题步骤破除敌方护盾', '应用题', 5, 12, '尾巴像精密齿轮，最懂行程与倍数问题。'],
    ['sp-ma-09', 'math', 'rare', '倍增狐狸', '乘方赤狐', '九尾炎算狐', '🦊', '✖️', '🔥', '乘法爆燃', '连对乘法题叠加炽热倍增伤害', '乘法', 5, 12, '跑起来身后会幻化出成倍的火焰尾巴。'],
    ['sp-ma-10', 'math', 'rare', '余数小熊', '整除棕熊', '除法战熊', '🐻', '➗', '🛡️', '整除重锤', '算出商与余数挥出强力重击', '除法', 5, 12, '分蜂蜜永远公平，连余数都算得明明白白。'],
    ['sp-ma-11', 'math', 'rare', '圆周鹦鹉', '弧度火鸟', '星轨赤鹦', '🦜', '⭕', '☄️', '半径射线', '拓展圆周范围覆盖全场目标', '几何', 5, 12, '能一口气背出圆周率小数点后很多位。'],
    ['sp-ma-12', 'math', 'epic', '赤金算凰', '九章火凰', '穹顶算圣凰', '🐥', '🔥', '🦅', '烈焰暴击', '综合计算全对释放炽热暴击', '综合计算', 7, 15, '算术火山上空翱翔的金色神鸟。'],
    ['sp-ma-13', 'math', 'epic', '方程魔像', '未知石神', '永恒天平神', '🗿', '⚖️', '🏛️', '等式守恒', '让天平两边平衡并反弹伤害', '方程', 7, 15, '双臂是一架绝不偏斜的黄金天平。'],
    ['sp-ma-14', 'math', 'epic', '魔方赤狮', '六面智狮', '空间幻影狮', '🦁', '🧊', '🌟', '立体展开', '一眼看穿立体图形的展开图', '空间图形', 7, 15, '鬃毛像旋转的彩色魔方一样闪耀。'],
    ['sp-ma-15', 'math', 'legendary', '九章炎麟', '数海圣麟', '太初算道麟', '🦌', '☄️', '🐲', '九章星爆', '凝聚数理之火点燃整片战场', '综合计算', 10, 20, '诞生于几何火山深处的远古算术麒麟。'],

    // ===== 英语 · 碧波系（15 只）=====
    ['sp-en-01', 'english', 'common', '泡泡豚', '浪花海豚', '词海豚王', '🐬', '🫧', '🐳', '自然拼读', '吐出带字母读音的彩色泡泡', '词汇', 3, 8, '每个泡泡破掉都会念出一个清脆单词。'],
    ['sp-en-02', 'english', 'common', '贝壳企鹅', '水手企鹅', '远航船长鹅', '🐧', '🐚', '⛵', '礼貌问候', '用一句流利问候鼓舞全队', '情景对话', 3, 8, '戴着蓝白水手帽，见人就说 Hello!'],
    ['sp-en-03', 'english', 'common', '字母海星', '拼写银星', '二十六芒星', '⭐', '🔤', '🌟', '字母连星', '拼对单词点亮星光潮汐', '拼写', 3, 8, '五个角分别写着 A E I O U 元音字母。'],
    ['sp-en-04', 'english', 'common', '浪花水獭', '词卡海獭', '碧海书獭', '🦦', '🌊', '🦭', '词义拍浪', '肚子上总抱着一叠防水单词卡', '词汇', 3, 8, '漂在海面上也能安静背完十个单词。'],
    ['sp-en-05', 'english', 'common', '小丑鱼宝', '珊瑚鱼侠', '彩鳍译鱼', '🐠', '🪸', '🐡', '听音辨词', '在水波里也能听清每个音节', '听力', 3, 8, '最喜欢玩听音选词和单词大冒险。'],
    ['sp-en-06', 'english', 'common', '雨滴青蛙', '晴雨伞蛙', '虹桥语蛙', '🐸', '☔', '🌈', '天气播报', 'Sunny 到 Snowy 全都能流畅说出', '天气', 4, 9, '每天清晨都会用英语播报海湾天气。'],
    ['sp-en-07', 'english', 'common', '帆船海鸥', '信风银鸥', '环球航鸥', '🕊️', '⛵', '✈️', '顺风启航', '带着旅行常用语飞越五大洲', '旅行', 4, 9, '去过机场、餐厅和世界各国的港口。'],
    ['sp-en-08', 'english', 'rare', '珊瑚水母', '荧光语母', '星海幻水母', '🪼', '💎', '🐙', '语境感应', '把中英文词义连成发光彩虹桥', '词汇', 5, 12, '触手一闪就能照亮整段英文对话。'],
    ['sp-en-09', 'english', 'rare', '珍珠海马', '音标海马', '潮声律马', '🐴', '🎵', '🦄', '连读韵律', '掌握句子重音与语调起伏', '口语', 5, 12, '随着海浪节拍朗读英文小诗。'],
    ['sp-en-10', 'english', 'rare', '蓝鲸宝宝', '翻译蓝鲸', '环洋巨鲸', '🐋', '🗺️', '🌊', '句型巨浪', '用完整英语句子掀翻对手防线', '句型', 5, 12, '歌声能传遍整个单词海湾。'],
    ['sp-en-11', 'english', 'rare', '灯塔海豹', '领航雪豹', '极光海狮', '🦭', '🗼', '✨', '时态灯束', '准确区分过去、现在与将来时', '语法', 5, 12, '夜晚点亮灯塔为迷路的词船引路。'],
    ['sp-en-12', 'english', 'epic', '潮汐鲸灵', '沧澜译鲸', '碧海星穹鲸', '🐋', '🫧', '🦈', '碧波护航', '展开温柔水幕抵挡一次失误', '情景对话', 7, 15, '能听懂世界各地小朋友的友好问候。'],
    ['sp-en-13', 'english', 'epic', '极光天鹅', '双语冰鹅', '星海圣天鹅', '🦢', '❄️', '👑', '流利咏叹', '流畅口语朗读触发星海回响', '口语', 7, 15, '滑过海面时会留下银色的英文诗行。'],
    ['sp-en-14', 'english', 'epic', '海螺乐师', '潮音海妖', '深海交响螺', '🐚', '🎧', '🎼', '听力共振', '把英文听力变成动听旋律', '听力', 7, 15, '凑近耳边就能听见地道英美童声。'],
    ['sp-en-15', 'english', 'legendary', '沧海词神', '潮汐海龙', '寰宇语澜龙', '🐉', '🌊', '🔱', '寰宇之声', '汇集万千词汇召唤碧海怒涛', '综合英语', 10, 20, '传说中畅游全球语海的碧波守护龙。'],

    // ===== 科学 · 星电系（15 只）=====
    ['sp-sc-01', 'science', 'common', '磁力鼠', '线圈雷鼠', '超导磁鼠', '🐹', '🧲', '⚡', '南北极吸引', '同极相斥异极相吸，灵活走位', '磁学', 3, 8, '两只小耳朵分别是神奇的 N 极和 S 极。'],
    ['sp-sc-02', 'science', 'common', '水滴云宝', '冰晶云兽', '气象雷云兽', '☁️', '❄️', '🌩️', '三态变身', '冰水汽三态自由切换应对环境', '物态变化', 3, 8, '天冷结成小冰晶，天热变成白云朵。'],
    ['sp-sc-03', 'science', 'common', '电池甲虫', '回路金龟', '光能电甲虫', '🪲', '🔋', '💡', '闭合回路', '连好正负极点亮耀眼光芒', '电路', 3, 8, '背壳上装着一块微型太阳能电池板。'],
    ['sp-sc-04', 'science', 'common', '种子芽灵', '向日葵灵', '光合树冠灵', '🌱', '🌻', '🌳', '光合充能', '吸收阳光与二氧化碳恢复体力', '植物', 3, 8, '只要有阳光和水就会欢快长大。'],
    ['sp-sc-05', 'science', 'common', '棱镜水母', '七彩光虫', '光谱星蝶', '💎', '🌈', '🦋', '色散七光', '将白光分解为七彩能量束', '光学', 3, 8, '穿过它的身体阳光会变成小彩虹。'],
    ['sp-sc-06', 'science', 'common', '杠杆松鼠', '滑轮工鼠', '力学神匠鼠', '🐿️', '⚙️', '🏗️', '四两拨千斤', '巧用杠杆支点撬动重击', '物理', 4, 9, '总能用一根小树枝撬起大松果。'],
    ['sp-sc-07', 'science', 'common', '化石小龙', '琥珀翼龙', '白垩星翼龙', '🦕', '🪨', '🦖', '远古回响', '从地层与化石中发掘自然秘密', '地球', 4, 9, '喜欢收集三叶虫与蕨类植物化石。'],
    ['sp-sc-08', 'science', 'rare', '星轨猫头鹰', '望远镜枭', '银河观星枭', '🦉', '🔭', '🌌', '行星引力', '洞悉日地月运行与四季变化', '天文', 5, 12, '每晚都在天文台记录月亮的阴晴圆缺。'],
    ['sp-sc-09', 'science', 'rare', '声波蝙蝠', '回声银蝠', '共振星翼蝠', '🦇', '🔊', '✨', '声波定位', '利用声音振动传播锁定弱点', '声学', 5, 12, '知道声音在固体里比空气里传得更快。'],
    ['sp-sc-10', 'science', 'rare', '浮力海龟', '潜艇钢龟', '深渊探险龟', '🐢', '⛵', '🛸', '阿基米德盾', '运用浮力原理稳稳浮在浪尖', '物理', 5, 12, '最爱在实验水槽里测试沉浮秘密。'],
    ['sp-sc-11', 'science', 'rare', '透镜狐狸', '聚焦光狐', '极光棱镜狐', '🦊', '🔍', '🌟', '凸镜聚焦', '把平行光线聚成灼热焦点', '光学', 5, 12, '随身带着凹凸两枚魔法水晶镜片。'],
    ['sp-sc-12', 'science', 'epic', '闪电蜂鸟', '磁暴雷鸟', '星穹光速鸟', '🐦', '⚡', '🦅', '光速放电', '高速振翅引发连锁电磁风暴', '电路', 7, 15, '扇动翅膀会产生炫目的蓝色电弧。'],
    ['sp-sc-13', 'science', 'epic', '彗星白狼', '轨道冰狼', '星云守望狼', '🐺', '☄️', '🌌', '彗尾冲击', '拖着长长冰晶星尾高速突袭', '天文', 7, 15, '沿着椭圆轨道环绕太阳系奔跑。'],
    ['sp-sc-14', 'science', 'epic', '分子章鱼', '微粒智章', '量子星环章', '🐙', '🧪', '⚛️', '热胀冷缩', '操控微粒运动打出多段攻击', '物质变化', 7, 15, '八条触手可以同时操作八个烧杯实验。'],
    ['sp-sc-15', 'science', 'legendary', '星穹创世龙', '光子泰坦龙', '宇宙奇点龙', '🐲', '🌌', '🌠', '星辰大爆炸', '融合光电力学召唤宇宙星辉', '综合科学', 10, 20, '星磁穹顶传说中的真理探索神兽。']
  ];

  const SPRITES = RAW_SPRITES.map(row => {
    const [id, subject, rarity, name, evo2Name, evo3Name, emoji1, emoji2, emoji3, skillName, skillDesc, masteryTag, evo2Mastery, evo3Mastery, lore] = row;
    const rarityDef = RARITIES[rarity];
    const elemDef = ELEMENTS[subject];
    return {
      id,
      subject,
      rarity,
      rarityLabel: rarityDef.label,
      elementName: elemDef.name,
      habitat: elemDef.habitat,
      name,
      stages: [
        { stage: 1, name, emoji: emoji1, requiredMastery: 0, requiredLevel: 1 },
        { stage: 2, name: evo2Name, emoji: emoji2, requiredMastery: evo2Mastery, requiredLevel: 3 },
        { stage: 3, name: evo3Name, emoji: emoji3, requiredMastery: evo3Mastery, requiredLevel: 6 }
      ],
      emoji: emoji1,
      skillName,
      skillDesc,
      masteryTag,
      basePower: rarityDef.basePower,
      captureHits: rarityDef.captureHits,
      rewardXp: rarityDef.rewardXp,
      rewardCoins: rarityDef.rewardCoins,
      lore
    };
  });

  const SPRITES_BY_ID = Object.fromEntries(SPRITES.map(s => [s.id, s]));

  // 将精灵岛冒险旧 16 只精灵映射到 V4.1 60 精灵图鉴，实现无缝联动
  const LEGACY_ISLAND_MAP = {
    'ch-01': 'sp-ch-01', 'ch-02': 'sp-ch-02', 'ch-03': 'sp-ch-08', 'ch-04': 'sp-ch-12',
    'ma-01': 'sp-ma-01', 'ma-02': 'sp-ma-02', 'ma-03': 'sp-ma-08', 'ma-04': 'sp-ma-12',
    'en-01': 'sp-en-01', 'en-02': 'sp-en-02', 'en-03': 'sp-en-08', 'en-04': 'sp-en-12',
    'sc-01': 'sp-sc-01', 'sc-02': 'sp-sc-02', 'sc-03': 'sp-sc-08', 'sc-04': 'sp-sc-12'
  };

  function getSpriteById(id) {
    return SPRITES_BY_ID[id] || null;
  }

  function getStageDisplay(sprite, stage) {
    if (!sprite) return null;
    const idx = Math.max(0, Math.min(2, (Number(stage) || 1) - 1));
    return sprite.stages[idx];
  }

  function getSpritePower(sprite, ownedEntry) {
    if (!sprite || !ownedEntry) return 0;
    const stageMult = ownedEntry.stage === 3 ? 1.65 : (ownedEntry.stage === 2 ? 1.3 : 1);
    const levelBonus = (ownedEntry.level - 1) * 5;
    const skillBonus = (ownedEntry.skillLevel - 1) * 8;
    const atkNode = Number(ownedEntry.skillNodes?.['atk-master']) || 0;
    const branchBonus = ownedEntry.branch === 'vanguard' ? 24 : (ownedEntry.branch === 'guardian' ? 12 : 0);
    return Math.round(((sprite.basePower + levelBonus + skillBonus) * stageMult) * (1 + atkNode * 0.1) + branchBonus);
  }

  function getSubjectMasteryCount(profile, subject) {
    if (!profile || !profile.stats || !profile.stats[subject]) return 0;
    return Number(profile.stats[subject].correct) || 0;
  }

  function checkEvolutionEligibility(sprite, ownedEntry, profile) {
    if (!sprite || !ownedEntry) return { canEvolve: false, reason: '未拥有该精灵' };
    if (ownedEntry.stage >= 3) return { canEvolve: false, maxed: true, reason: '已进化至终极形态！' };
    const nextStageDef = sprite.stages[ownedEntry.stage];
    const mastery = getSubjectMasteryCount(profile, sprite.subject);
    const elem = ELEMENTS[sprite.subject];
    const needMastery = nextStageDef.requiredMastery;
    const needLevel = nextStageDef.requiredLevel;
    const okMastery = mastery >= needMastery;
    const okLevel = ownedEntry.level >= needLevel;
    if (okMastery && okLevel) {
      return {
        canEvolve: true,
        nextStage: nextStageDef.stage,
        nextName: nextStageDef.name,
        nextEmoji: nextStageDef.emoji,
        mastery,
        needMastery,
        level: ownedEntry.level,
        needLevel
      };
    }
    const missing = [];
    if (!okMastery) missing.push(`${elem.short}累计答对 ${mastery}/${needMastery} 题`);
    if (!okLevel) missing.push(`精灵等级 Lv.${ownedEntry.level}/Lv.${needLevel}`);
    return {
      canEvolve: false,
      nextStage: nextStageDef.stage,
      nextName: nextStageDef.name,
      nextEmoji: nextStageDef.emoji,
      mastery,
      needMastery,
      level: ownedEntry.level,
      needLevel,
      reason: `需先达成：${missing.join(' 且 ')}`
    };
  }

  return {
    RARITIES,
    ELEMENTS,
    SPRITES,
    SPRITES_BY_ID,
    LEGACY_ISLAND_MAP,
    getSpriteById,
    getStageDisplay,
    getSpritePower,
    getTypeEffectiveness,
    getSubjectMasteryCount,
    checkEvolutionEligibility
  };
});
