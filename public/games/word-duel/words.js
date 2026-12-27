/* PlayLearn · 《单词大战》小学 1–6 年级 + 初中拓展分级核心词库（800 词，纯静态零依赖） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.WordDuelWords = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  // 格式：[word, zh, tier(1=1-2年级, 2=3-4年级, 3=5-6年级, 4=初中拓展), theme]
  const RAW_WORDS = [
    // ==================== 1–2 年级启蒙（200 词） ====================
    ['apple', '苹果', 1, '水果'], ['banana', '香蕉', 1, '水果'], ['pear', '梨', 1, '水果'], ['peach', '桃子', 1, '水果'],
    ['grape', '葡萄', 1, '水果'], ['orange', '橙子', 1, '水果'], ['lemon', '柠檬', 1, '水果'], ['mango', '芒果', 1, '水果'],
    ['cherry', '樱桃', 1, '水果'], ['melon', '甜瓜', 1, '水果'], ['plum', '李子', 1, '水果'], ['berry', '浆果', 1, '水果'],
    ['cat', '小猫', 1, '动物'], ['dog', '小狗', 1, '动物'], ['bird', '小鸟', 1, '动物'], ['fish', '鱼', 1, '动物'],
    ['duck', '鸭子', 1, '动物'], ['pig', '小猪', 1, '动物'], ['cow', '奶牛', 1, '动物'], ['hen', '母鸡', 1, '动物'],
    ['fox', '狐狸', 1, '动物'], ['bee', '蜜蜂', 1, '动物'], ['ant', '蚂蚁', 1, '动物'], ['bat', '蝙蝠', 1, '动物'],
    ['owl', '猫头鹰', 1, '动物'], ['rat', '老鼠', 1, '动物'], ['frog', '青蛙', 1, '动物'], ['goat', '山羊', 1, '动物'],
    ['deer', '小鹿', 1, '动物'], ['wolf', '狼', 1, '动物'], ['bear', '熊', 1, '动物'], ['lion', '狮子', 1, '动物'],
    ['tiger', '老虎', 1, '动物'], ['panda', '熊猫', 1, '动物'], ['rabbit', '兔子', 1, '动物'], ['monkey', '猴子', 1, '动物'],
    ['mouse', '小鼠', 1, '动物'], ['chick', '小鸡', 1, '动物'], ['goose', '大鹅', 1, '动物'], ['puppy', '小狗崽', 1, '动物'],
    ['red', '红色', 1, '颜色'], ['blue', '蓝色', 1, '颜色'], ['green', '绿色', 1, '颜色'], ['yellow', '黄色', 1, '颜色'],
    ['white', '白色', 1, '颜色'], ['black', '黑色', 1, '颜色'], ['pink', '粉色', 1, '颜色'], ['brown', '棕色', 1, '颜色'],
    ['grey', '灰色', 1, '颜色'], ['gold', '金色', 1, '颜色'], ['one', '一', 1, '数字'], ['two', '二', 1, '数字'],
    ['three', '三', 1, '数字'], ['four', '四', 1, '数字'], ['five', '五', 1, '数字'], ['six', '六', 1, '数字'],
    ['seven', '七', 1, '数字'], ['eight', '八', 1, '数字'], ['nine', '九', 1, '数字'], ['ten', '十', 1, '数字'],
    ['zero', '零', 1, '数字'], ['eleven', '十一', 1, '数字'], ['twelve', '十二', 1, '数字'], ['book', '书本', 1, '文具'],
    ['pen', '钢笔', 1, '文具'], ['bag', '书包', 1, '文具'], ['desk', '课桌', 1, '文具'], ['ruler', '尺子', 1, '文具'],
    ['pencil', '铅笔', 1, '文具'], ['eraser', '橡皮', 1, '文具'], ['chair', '椅子', 1, '教室'], ['box', '盒子', 1, '日常'],
    ['map', '地图', 1, '学习'], ['paper', '纸', 1, '文具'], ['card', '卡片', 1, '文具'], ['bell', '铃铛', 1, '校园'],
    ['hand', '手', 1, '身体'], ['eye', '眼睛', 1, '身体'], ['ear', '耳朵', 1, '身体'], ['nose', '鼻子', 1, '身体'],
    ['mouth', '嘴巴', 1, '身体'], ['face', '脸', 1, '身体'], ['head', '头', 1, '身体'], ['hair', '头发', 1, '身体'],
    ['arm', '手臂', 1, '身体'], ['leg', '腿', 1, '身体'], ['foot', '脚', 1, '身体'], ['toe', '脚趾', 1, '身体'],
    ['neck', '脖子', 1, '身体'], ['back', '背部', 1, '身体'], ['knee', '膝盖', 1, '身体'], ['tooth', '牙齿', 1, '身体'],
    ['sun', '太阳', 1, '自然'], ['moon', '月亮', 1, '自然'], ['star', '星星', 1, '自然'], ['sky', '天空', 1, '自然'],
    ['cloud', '云朵', 1, '自然'], ['rain', '雨', 1, '自然'], ['snow', '雪', 1, '自然'], ['wind', '风', 1, '自然'],
    ['tree', '大树', 1, '自然'], ['leaf', '树叶', 1, '自然'], ['grass', '小草', 1, '自然'], ['hill', '小山', 1, '自然'],
    ['lake', '湖泊', 1, '自然'], ['sea', '大海', 1, '自然'], ['sand', '沙子', 1, '自然'], ['rock', '石头', 1, '自然'],
    ['fire', '火', 1, '自然'], ['ice', '冰', 1, '自然'], ['mud', '泥巴', 1, '自然'], ['air', '空气', 1, '自然'],
    ['water', '水', 1, '饮食'], ['milk', '牛奶', 1, '饮食'], ['cake', '蛋糕', 1, '饮食'], ['bread', '面包', 1, '饮食'],
    ['rice', '米饭', 1, '饮食'], ['egg', '鸡蛋', 1, '饮食'], ['tea', '茶', 1, '饮食'], ['juice', '果汁', 1, '饮食'],
    ['soup', '汤', 1, '饮食'], ['meat', '肉', 1, '饮食'], ['pie', '馅饼', 1, '饮食'], ['jam', '果酱', 1, '饮食'],
    ['candy', '糖果', 1, '饮食'], ['honey', '蜂蜜', 1, '饮食'], ['corn', '玉米', 1, '食物'], ['bean', '豆子', 1, '食物'],
    ['father', '爸爸', 1, '家庭'], ['mother', '妈妈', 1, '家庭'], ['sister', '姐妹', 1, '家庭'], ['brother', '兄弟', 1, '家庭'],
    ['baby', '宝宝', 1, '家庭'], ['boy', '男孩', 1, '人物'], ['girl', '女孩', 1, '人物'], ['man', '男人', 1, '人物'],
    ['woman', '女人', 1, '人物'], ['dad', '老爸', 1, '家庭'], ['mom', '老妈', 1, '家庭'], ['king', '国王', 1, '人物'],
    ['queen', '王后', 1, '人物'], ['sunny', '晴朗的', 1, '天气'], ['rainy', '下雨的', 1, '天气'], ['windy', '有风的', 1, '天气'],
    ['snowy', '下雪的', 1, '天气'], ['hot', '热的', 1, '天气'], ['cold', '冷的', 1, '天气'], ['wet', '湿的', 1, '形容词'],
    ['dry', '干的', 1, '形容词'], ['big', '大的', 1, '形容词'], ['small', '小的', 1, '形容词'], ['old', '老的', 1, '形容词'],
    ['new', '新的', 1, '形容词'], ['good', '好的', 1, '形容词'], ['bad', '坏的', 1, '形容词'], ['happy', '开心的', 1, '情绪'],
    ['sad', '伤心的', 1, '情绪'], ['nice', '美好的', 1, '形容词'], ['cute', '可爱的', 1, '形容词'], ['fat', '胖的', 1, '形容词'],
    ['jump', '跳跃', 1, '动作'], ['run', '奔跑', 1, '动作'], ['walk', '走路', 1, '动作'], ['swim', '游泳', 1, '动作'],
    ['sing', '唱歌', 1, '动作'], ['dance', '跳舞', 1, '动作'], ['play', '玩耍', 1, '动作'], ['eat', '吃', 1, '动作'],
    ['drink', '喝', 1, '动作'], ['sleep', '睡觉', 1, '动作'], ['sit', '坐下', 1, '动作'], ['stand', '站立', 1, '动作'],
    ['open', '打开', 1, '动作'], ['close', '关闭', 1, '动作'], ['look', '看', 1, '动作'], ['read', '阅读', 1, '动作'],
    ['draw', '画画', 1, '动作'], ['fly', '飞翔', 1, '动作'], ['clap', '拍手', 1, '动作'], ['smile', '微笑', 1, '动作'],
    ['hat', '帽子', 1, '衣物'], ['cap', '鸭舌帽', 1, '衣物'], ['coat', '外套', 1, '衣物'], ['shoe', '鞋子', 1, '衣物'],
    ['sock', '袜子', 1, '衣物'], ['shirt', '衬衫', 1, '衣物'], ['dress', '连衣裙', 1, '衣物'], ['bed', '床', 1, '家居'],
    ['cup', '杯子', 1, '家居'], ['bowl', '碗', 1, '家居'], ['door', '门', 1, '家居'], ['lamp', '台灯', 1, '家居'],
    ['key', '钥匙', 1, '日常'], ['toy', '玩具', 1, '玩具'], ['ball', '球', 1, '玩具'], ['doll', '洋娃娃', 1, '玩具'],
    ['car', '小汽车', 1, '交通'], ['bus', '公交车', 1, '交通'], ['ship', '轮船', 1, '交通'], ['home', '家', 1, '场所'],

    // ==================== 3–4 年级进阶（200 词） ====================
    ['elephant', '大象', 2, '动物'], ['giraffe', '长颈鹿', 2, '动物'], ['zebra', '斑马', 2, '动物'], ['dolphin', '海豚', 2, '动物'],
    ['penguin', '企鹅', 2, '动物'], ['whale', '鲸鱼', 2, '动物'], ['shark', '鲨鱼', 2, '动物'], ['turtle', '乌龟', 2, '动物'],
    ['snake', '蛇', 2, '动物'], ['spider', '蜘蛛', 2, '动物'], ['eagle', '老鹰', 2, '动物'], ['parrot', '鹦鹉', 2, '动物'],
    ['camel', '骆驼', 2, '动物'], ['sheep', '绵羊', 2, '农场'], ['horse', '马', 2, '农场'], ['donkey', '驴', 2, '农场'],
    ['swan', '天鹅', 2, '动物'], ['crab', '螃蟹', 2, '动物'], ['seal', '海豹', 2, '动物'], ['koala', '考拉', 2, '动物'],
    ['strawberry', '草莓', 2, '水果'], ['watermelon', '西瓜', 2, '水果'], ['pineapple', '菠萝', 2, '水果'], ['coconut', '椰子', 2, '水果'],
    ['tomato', '西红柿', 2, '蔬菜'], ['potato', '土豆', 2, '蔬菜'], ['carrot', '胡萝卜', 2, '蔬菜'], ['onion', '洋葱', 2, '蔬菜'],
    ['cabbage', '卷心菜', 2, '蔬菜'], ['pumpkin', '南瓜', 2, '蔬菜'], ['vegetable', '蔬菜', 2, '食物'], ['noodles', '面条', 2, '食物'],
    ['dumpling', '饺子', 2, '食物'], ['chicken', '鸡肉', 2, '食物'], ['beef', '牛肉', 2, '食物'], ['pork', '猪肉', 2, '食物'],
    ['butter', '黄油', 2, '食物'], ['cheese', '奶酪', 2, '食物'], ['cookie', '曲奇饼', 2, '食物'], ['chocolate', '巧克力', 2, '食物'],
    ['chopsticks', '筷子', 2, '餐具'], ['spoon', '勺子', 2, '餐具'], ['fork', '叉子', 2, '餐具'], ['knife', '小刀', 2, '餐具'],
    ['plate', '盘子', 2, '餐具'], ['breakfast', '早餐', 2, '日常'], ['lunch', '午餐', 2, '日常'], ['dinner', '晚餐', 2, '日常'],
    ['crayon', '蜡笔', 2, '文具'], ['schoolbag', '双肩书包', 2, '文具'], ['notebook', '笔记本', 2, '文具'], ['blackboard', '黑板', 2, '教室'],
    ['chalk', '粉笔', 2, '教室'], ['glue', '胶水', 2, '文具'], ['scissors', '剪刀', 2, '文具'], ['brush', '画笔', 2, '文具'],
    ['teacher', '老师', 2, '校园'], ['student', '学生', 2, '校园'], ['classmate', '同学', 2, '校园'], ['friend', '朋友', 2, '人物'],
    ['family', '家庭', 2, '家庭'], ['uncle', '叔叔', 2, '家庭'], ['aunt', '阿姨', 2, '家庭'], ['cousin', '堂表亲', 2, '家庭'],
    ['grandpa', '爷爷', 2, '家庭'], ['grandma', '奶奶', 2, '家庭'], ['doctor', '医生', 2, '职业'], ['nurse', '护士', 2, '职业'],
    ['farmer', '农民', 2, '职业'], ['driver', '司机', 2, '职业'], ['cook', '厨师', 2, '职业'], ['singer', '歌手', 2, '职业'],
    ['library', '图书馆', 2, '场所'], ['playground', '操场', 2, '场所'], ['classroom', '教室', 2, '场所'], ['school', '学校', 2, '场所'],
    ['park', '公园', 2, '场所'], ['zoo', '动物园', 2, '场所'], ['farm', '农场', 2, '场所'], ['shop', '商店', 2, '场所'],
    ['market', '市场', 2, '场所'], ['street', '街道', 2, '场所'], ['kitchen', '厨房', 2, '家居'], ['bedroom', '卧室', 2, '家居'],
    ['bathroom', '浴室', 2, '家居'], ['window', '窗户', 2, '家居'], ['floor', '地板', 2, '家居'], ['wall', '墙壁', 2, '家居'],
    ['sofa', '沙发', 2, '家居'], ['table', '餐桌', 2, '家居'], ['fridge', '冰箱', 2, '家电'], ['phone', '电话', 2, '日常'],
    ['computer', '电脑', 2, '科技'], ['camera', '相机', 2, '日常'], ['watch', '手表', 2, '日常'], ['mirror', '镜子', 2, '家居'],
    ['towel', '毛巾', 2, '日常'], ['soap', '肥皂', 2, '日常'], ['umbrella', '雨伞', 2, '日常'], ['basket', '篮子', 2, '日常'],
    ['sweater', '毛衣', 2, '衣物'], ['jacket', '夹克衫', 2, '衣物'], ['shorts', '短裤', 2, '衣物'], ['skirt', '短裙', 2, '衣物'],
    ['scarf', '围巾', 2, '衣物'], ['glove', '手套', 2, '衣物'], ['jeans', '牛仔裤', 2, '衣物'], ['boots', '靴子', 2, '衣物'],
    ['tall', '高的', 2, '形容词'], ['short', '矮的', 2, '形容词'], ['thin', '瘦的', 2, '形容词'], ['long', '长的', 2, '形容词'],
    ['fast', '快的', 2, '形容词'], ['slow', '慢的', 2, '形容词'], ['warm', '温暖的', 2, '天气'], ['cool', '凉爽的', 2, '天气'],
    ['cloudy', '多云的', 2, '天气'], ['foggy', '有雾的', 2, '天气'], ['cheap', '便宜的', 2, '购物'], ['expensive', '昂贵的', 2, '购物'],
    ['pretty', '漂亮的', 2, '形容词'], ['strong', '强壮的', 2, '形容词'], ['quiet', '安静的', 2, '形容词'], ['loud', '大声的', 2, '形容词'],
    ['clean', '干净的', 2, '形容词'], ['dirty', '脏的', 2, '形容词'], ['heavy', '重的', 2, '形容词'], ['light', '轻的', 2, '形容词'],
    ['soft', '柔软的', 2, '形容词'], ['hard', '坚硬的', 2, '形容词'], ['sweet', '甜的', 2, '味道'], ['sour', '酸的', 2, '味道'],
    ['salty', '咸的', 2, '味道'], ['spicy', '辣的', 2, '味道'], ['hungry', '饥饿的', 2, '感受'], ['thirsty', '口渴的', 2, '感受'],
    ['tired', '疲倦的', 2, '感受'], ['busy', '忙碌的', 2, '状态'], ['free', '空闲的', 2, '状态'], ['ready', '准备好的', 2, '状态'],
    ['kite', '风筝', 2, '玩具'], ['boat', '小船', 2, '交通'], ['bike', '自行车', 2, '交通'], ['train', '火车', 2, '交通'],
    ['plane', '飞机', 2, '交通'], ['taxi', '出租车', 2, '交通'], ['truck', '卡车', 2, '交通'], ['wheel', '车轮', 2, '交通'],
    ['under', '在……下面', 2, '方位'], ['behind', '在……后面', 2, '方位'], ['beside', '在……旁边', 2, '方位'], ['between', '在……之间', 2, '方位'],
    ['inside', '在里面', 2, '方位'], ['outside', '在外面', 2, '方位'], ['left', '左边', 2, '方向'], ['right', '右边', 2, '方向'],
    ['north', '北方', 2, '方向'], ['south', '南方', 2, '方向'], ['east', '东方', 2, '方向'], ['west', '西方', 2, '方向'],
    ['thirteen', '十三', 2, '数字'], ['fourteen', '十四', 2, '数字'], ['fifteen', '十五', 2, '数字'], ['sixteen', '十六', 2, '数字'],
    ['twenty', '二十', 2, '数字'], ['thirty', '三十', 2, '数字'], ['fifty', '五十', 2, '数字'], ['hundred', '一百', 2, '数字'],
    ['music', '音乐', 2, '学科'], ['science', '科学', 2, '学科'], ['math', '数学', 2, '学科'], ['art', '美术', 2, '学科'],
    ['garden', '花园', 2, '自然'], ['flower', '花朵', 2, '自然'], ['rose', '玫瑰', 2, '植物'], ['seed', '种子', 2, '植物'],
    ['root', '树根', 2, '植物'], ['branch', '树枝', 2, '植物'], ['write', '写字', 2, '动作'], ['listen', '倾听', 2, '动作'],
    ['speak', '说话', 2, '动作'], ['count', '数数', 2, '动作'], ['wash', '清洗', 2, '动作'], ['brush', '刷', 2, '动作'],
    ['climb', '攀爬', 2, '动作'], ['catch', '接住', 2, '动作'], ['throw', '投掷', 2, '动作'], ['kick', '踢', 2, '动作'],
    ['push', '推', 2, '动作'], ['pull', '拉', 2, '动作'], ['carry', '搬运', 2, '动作'], ['paint', '涂色', 2, '动作'],
    ['study', '学习', 2, '学习'], ['story', '故事', 2, '阅读'], ['song', '歌曲', 2, '音乐'], ['game', '游戏', 2, '娱乐'],
    ['gift', '礼物', 2, '日常'], ['party', '派对', 2, '活动'], ['piano', '钢琴', 2, '乐器'], ['drum', '鼓', 2, '乐器'],
    ['violin', '小提琴', 2, '乐器'],

    // ==================== 5–6 年级冲刺（200 词） ====================
    ['spring', '春天', 3, '季节'], ['summer', '夏天', 3, '季节'], ['autumn', '秋天', 3, '季节'], ['winter', '冬天', 3, '季节'],
    ['Monday', '星期一', 3, '星期'], ['Tuesday', '星期二', 3, '星期'], ['Wednesday', '星期三', 3, '星期'], ['Thursday', '星期四', 3, '星期'],
    ['Friday', '星期五', 3, '星期'], ['Saturday', '星期六', 3, '星期'], ['Sunday', '星期日', 3, '星期'], ['weekend', '周末', 3, '时间'],
    ['January', '一月', 3, '月份'], ['February', '二月', 3, '月份'], ['March', '三月', 3, '月份'], ['April', '四月', 3, '月份'],
    ['June', '六月', 3, '月份'], ['July', '七月', 3, '月份'], ['August', '八月', 3, '月份'], ['September', '九月', 3, '月份'],
    ['October', '十月', 3, '月份'], ['November', '十一月', 3, '月份'], ['December', '十二月', 3, '月份'], ['season', '季节', 3, '时间'],
    ['yesterday', '昨天', 3, '时间'], ['tomorrow', '明天', 3, '时间'], ['tonight', '今晚', 3, '时间'], ['morning', '早晨', 3, '时间'],
    ['afternoon', '下午', 3, '时间'], ['evening', '傍晚', 3, '时间'], ['minute', '分钟', 3, '时间'], ['hour', '小时', 3, '时间'],
    ['always', '总是', 3, '频度'], ['usually', '通常', 3, '频度'], ['often', '经常', 3, '频度'], ['sometimes', '有时', 3, '频度'],
    ['never', '从不', 3, '频度'], ['early', '早地', 3, '时间'], ['late', '迟地', 3, '时间'], ['soon', '很快', 3, '时间'],
    ['delicious', '美味的', 3, '形容词'], ['healthy', '健康的', 3, '形容词'], ['fresh', '新鲜的', 3, '形容词'], ['clever', '聪明的', 3, '性格'],
    ['helpful', '乐于助人的', 3, '性格'], ['polite', '有礼貌的', 3, '性格'], ['kind', '善良的', 3, '性格'], ['strict', '严格的', 3, '性格'],
    ['shy', '害羞的', 3, '性格'], ['brave', '勇敢的', 3, '性格'], ['funny', '滑稽的', 3, '性格'], ['friendly', '友好的', 3, '性格'],
    ['active', '活跃的', 3, '性格'], ['careful', '细心的', 3, '性格'], ['famous', '著名的', 3, '形容词'], ['special', '特别的', 3, '形容词'],
    ['wonderful', '精彩的', 3, '形容词'], ['exciting', '令人兴奋的', 3, '形容词'], ['interesting', '有趣的', 3, '形容词'], ['different', '不同的', 3, '形容词'],
    ['important', '重要的', 3, '形容词'], ['useful', '有用的', 3, '形容词'], ['popular', '受欢迎的', 3, '形容词'], ['dangerous', '危险的', 3, '安全'],
    ['safe', '安全的', 3, '安全'], ['angry', '生气的', 3, '情绪'], ['afraid', '害怕的', 3, '情绪'], ['worried', '担心的', 3, '情绪'],
    ['excited', '兴奋的', 3, '情绪'], ['proud', '自豪的', 3, '情绪'], ['heavier', '更重的', 3, '比较级'], ['stronger', '更强壮的', 3, '比较级'],
    ['smarter', '更聪明的', 3, '比较级'], ['younger', '更年轻的', 3, '比较级'], ['bigger', '更大的', 3, '比较级'], ['smaller', '更小的', 3, '比较级'],
    ['forest', '森林', 3, '自然'], ['river', '河流', 3, '自然'], ['mountain', '高山', 3, '自然'], ['valley', '山谷', 3, '自然'],
    ['island', '岛屿', 3, '地理'], ['desert', '沙漠', 3, '地理'], ['ocean', '大洋', 3, '地理'], ['beach', '海滩', 3, '自然'],
    ['bridge', '桥梁', 3, '建筑'], ['village', '村庄', 3, '地理'], ['city', '城市', 3, '地理'], ['country', '国家', 3, '地理'],
    ['building', '建筑物', 3, '建筑'], ['castle', '城堡', 3, '建筑'], ['tower', '高塔', 3, '建筑'], ['palace', '宫殿', 3, '建筑'],
    ['hospital', '医院', 3, '场所'], ['museum', '博物馆', 3, '场所'], ['bookstore', '书店', 3, '场所'], ['cinema', '电影院', 3, '场所'],
    ['factory', '工厂', 3, '场所'], ['airport', '机场', 3, '场所'], ['station', '车站', 3, '场所'], ['restaurant', '餐厅', 3, '场所'],
    ['hotel', '酒店', 3, '场所'], ['bank', '银行', 3, '场所'], ['office', '办公室', 3, '场所'], ['gym', '体育馆', 3, '场所'],
    ['subway', '地铁', 3, '交通'], ['traffic', '交通', 3, '交通'], ['helmet', '头盔', 3, '安全'], ['ticket', '票券', 3, '旅行'],
    ['pilot', '飞行员', 3, '职业'], ['scientist', '科学家', 3, '职业'], ['coach', '教练', 3, '职业'], ['postman', '邮递员', 3, '职业'],
    ['police', '警察', 3, '职业'], ['artist', '艺术家', 3, '职业'], ['writer', '作家', 3, '职业'], ['worker', '工人', 3, '职业'],
    ['sandwich', '三明治', 3, '食物'], ['salad', '沙拉', 3, '食物'], ['hamburger', '汉堡包', 3, '食物'], ['pizza', '披萨', 3, '食物'],
    ['holiday', '假期', 3, '时间'], ['festival', '节日', 3, '文化'], ['picnic', '野餐', 3, '活动'], ['camping', '露营', 3, '活动'],
    ['cartoon', '动画片', 3, '娱乐'], ['movie', '电影', 3, '娱乐'], ['comic', '漫画', 3, '阅读'], ['magazine', '杂志', 3, '阅读'],
    ['dictionary', '词典', 3, '学习'], ['postcard', '明信片', 3, '日常'], ['letter', '信件', 3, '日常'], ['email', '电子邮件', 3, '科技'],
    ['robot', '机器人', 3, '科技'], ['internet', '互联网', 3, '科技'], ['screen', '屏幕', 3, '科技'], ['rocket', '火箭', 3, '宇宙'],
    ['planet', '行星', 3, '宇宙'], ['space', '太空', 3, '宇宙'], ['earth', '地球', 3, '宇宙'], ['energy', '能量', 3, '科学'],
    ['clock', '时钟', 3, '日常'], ['plant', '植物', 3, '自然'], ['bottle', '瓶子', 3, '日常'], ['photo', '照片', 3, '日常'],
    ['journey', '旅程', 3, '旅行'], ['trip', '短途旅行', 3, '旅行'], ['hobby', '爱好', 3, '日常'], ['puzzle', '谜题', 3, '游戏'],
    ['dream', '梦想', 3, '成长'], ['future', '未来', 3, '成长'], ['habit', '习惯', 3, '成长'], ['health', '健康', 3, '健康'],
    ['exercise', '锻炼', 3, '运动'], ['football', '足球', 3, '运动'], ['basketball', '篮球', 3, '运动'], ['baseball', '棒球', 3, '运动'],
    ['tennis', '网球', 3, '运动'], ['badminton', '羽毛球', 3, '运动'], ['skating', '滑冰', 3, '运动'], ['cycling', '骑行', 3, '运动'],
    ['visit', '拜访', 3, '动词'], ['travel', '旅行', 3, '动词'], ['arrive', '到达', 3, '动词'], ['leave', '离开', 3, '动词'],
    ['begin', '开始', 3, '动词'], ['finish', '完成', 3, '动词'], ['remember', '记住', 3, '动词'], ['forget', '忘记', 3, '动词'],
    ['understand', '理解', 3, '动词'], ['practice', '练习', 3, '动词'], ['prepare', '准备', 3, '动词'], ['celebrate', '庆祝', 3, '动词'],
    ['share', '分享', 3, '动词'], ['collect', '收集', 3, '动词'], ['choose', '选择', 3, '动词'], ['decide', '决定', 3, '动词'],
    ['build', '建造', 3, '动词'], ['create', '创造', 3, '动词'], ['protect', '保护', 3, '动词'], ['save', '节约', 3, '动词'],
    ['follow', '跟随', 3, '动词'], ['wait', '等待', 3, '动词'], ['turn', '转弯', 3, '动词'], ['cross', '穿过', 3, '动词'],
    ['borrow', '借入', 3, '动词'], ['return', '归还', 3, '动词'], ['send', '发送', 3, '动词'], ['receive', '收到', 3, '动词'],
    ['invite', '邀请', 3, '动词'], ['join', '加入', 3, '动词'], ['win', '赢得', 3, '动词'], ['lose', '输掉', 3, '动词'],
    ['hope', '希望', 3, '动词'], ['wish', '祝愿', 3, '动词'], ['agree', '同意', 3, '动词'], ['answer', '回答', 3, '动词'],
    ['question', '问题', 3, '学习'], ['lesson', '课程', 3, '学习'], ['homework', '家庭作业', 3, '学习'], ['exam', '考试', 3, '学习'],

    // ==================== 初中拓展 / 小升初进阶（200 词） ====================
    ['ability', '能力', 4, '抽象'], ['abroad', '在国外', 4, '旅行'], ['absent', '缺席的', 4, '校园'], ['accept', '接受', 4, '动词'],
    ['accident', '事故', 4, '安全'], ['achieve', '实现', 4, '成长'], ['address', '地址', 4, '日常'], ['admire', '钦佩', 4, '动词'],
    ['advice', '建议', 4, '交流'], ['afford', '买得起', 4, '经济'], ['against', '反对', 4, '介词'], ['ahead', '在前面', 4, '方向'],
    ['allow', '允许', 4, '动词'], ['almost', '几乎', 4, '副词'], ['alone', '独自的', 4, '状态'], ['already', '已经', 4, '副词'],
    ['although', '虽然', 4, '连词'], ['amazing', '令人惊叹的', 4, '形容词'], ['ancient', '古代的', 4, '历史'], ['appear', '出现', 4, '动词'],
    ['area', '区域', 4, '地理'], ['argue', '争论', 4, '交流'], ['article', '文章', 4, '阅读'], ['asleep', '睡着的', 4, '状态'],
    ['attention', '注意力', 4, '学习'], ['audience', '观众', 4, '文化'], ['avoid', '避免', 4, '动词'], ['awake', '醒着的', 4, '状态'],
    ['award', '奖项', 4, '荣誉'], ['balance', '平衡', 4, '科学'], ['basic', '基础的', 4, '形容词'], ['battle', '战斗', 4, '历史'],
    ['beauty', '美丽', 4, '抽象'], ['behavior', '行为', 4, '品格'], ['believe', '相信', 4, '动词'], ['belong', '属于', 4, '动词'],
    ['benefit', '益处', 4, '抽象'], ['billion', '十亿', 4, '数字'], ['biology', '生物学', 4, '学科'], ['blind', '失明的', 4, '形容词'],
    ['board', '木板', 4, '日常'], ['boil', '沸腾', 4, '科学'], ['border', '边界', 4, '地理'], ['bottom', '底部', 4, '方位'],
    ['brain', '大脑', 4, '身体'], ['breath', '呼吸', 4, '健康'], ['bright', '明亮的', 4, '形容词'], ['budget', '预算', 4, '经济'],
    ['burn', '燃烧', 4, '科学'], ['business', '商业', 4, '社会'], ['calendar', '日历', 4, '时间'], ['calm', '冷静的', 4, '情绪'],
    ['cancel', '取消', 4, '动词'], ['candle', '蜡烛', 4, '日常'], ['capital', '首都', 4, '地理'], ['captain', '队长', 4, '人物'],
    ['cause', '原因', 4, '逻辑'], ['century', '世纪', 4, '时间'], ['certain', '确定的', 4, '形容词'], ['challenge', '挑战', 4, '成长'],
    ['champion', '冠军', 4, '运动'], ['chance', '机会', 4, '抽象'], ['change', '改变', 4, '动词'], ['chapter', '章节', 4, '阅读'],
    ['character', '角色', 4, '阅读'], ['charge', '充电', 4, '科技'], ['charity', '慈善', 4, '社会'], ['check', '检查', 4, '动词'],
    ['chemistry', '化学', 4, '学科'], ['choice', '选择', 4, '抽象'], ['circle', '圆形', 4, '几何'], ['citizen', '公民', 4, '社会'],
    ['classic', '经典的', 4, '文化'], ['climate', '气候', 4, '自然'], ['college', '大学', 4, '教育'], ['comfort', '舒适', 4, '感受'],
    ['command', '命令', 4, '动词'], ['comment', '评论', 4, '交流'], ['common', '常见的', 4, '形容词'], ['community', '社区', 4, '社会'],
    ['company', '公司', 4, '社会'], ['compare', '比较', 4, '动词'], ['compete', '竞争', 4, '运动'], ['complete', '完整的', 4, '形容词'],
    ['concert', '音乐会', 4, '文化'], ['condition', '条件', 4, '抽象'], ['confident', '自信的', 4, '性格'], ['connect', '连接', 4, '科技'],
    ['consider', '考虑', 4, '动词'], ['contain', '包含', 4, '动词'], ['continue', '继续', 4, '动词'], ['control', '控制', 4, '动词'],
    ['convenient', '方便的', 4, '形容词'], ['courage', '勇气', 4, '品格'], ['course', '课程', 4, '学习'], ['cover', '覆盖', 4, '动词'],
    ['creative', '有创造力的', 4, '品格'], ['credit', '信用', 4, '社会'], ['culture', '文化', 4, '文化'], ['curious', '好奇的', 4, '性格'],
    ['custom', '风俗', 4, '文化'], ['customer', '顾客', 4, '购物'], ['daily', '每日的', 4, '时间'], ['damage', '损坏', 4, '动词'],
    ['debate', '辩论', 4, '交流'], ['deep', '深的', 4, '形容词'], ['defeat', '击败', 4, '动词'], ['defend', '保卫', 4, '动词'],
    ['degree', '度数', 4, '科学'], ['delay', '推迟', 4, '动词'], ['deliver', '递送', 4, '动词'], ['depend', '依靠', 4, '动词'],
    ['describe', '描述', 4, '动词'], ['design', '设计', 4, '动词'], ['detail', '细节', 4, '学习'], ['develop', '发展', 4, '动词'],
    ['dialogue', '对话', 4, '交流'], ['diary', '日记', 4, '日常'], ['direct', '直接的', 4, '形容词'], ['discover', '发现', 4, '科学'],
    ['discuss', '讨论', 4, '交流'], ['disease', '疾病', 4, '健康'], ['distance', '距离', 4, '科学'], ['divide', '分割', 4, '数学'],
    ['double', '双倍的', 4, '数学'], ['doubt', '怀疑', 4, '动词'], ['dragon', '龙', 4, '文化'], ['during', '在……期间', 4, '介词'],
    ['duty', '责任', 4, '品格'], ['eager', '渴望的', 4, '情绪'], ['earn', '挣得', 4, '经济'], ['earthquake', '地震', 4, '自然'],
    ['economy', '经济', 4, '社会'], ['education', '教育', 4, '教育'], ['effect', '效果', 4, '逻辑'], ['effort', '努力', 4, '成长'],
    ['electric', '电的', 4, '科学'], ['element', '元素', 4, '科学'], ['empty', '空的', 4, '形容词'], ['encourage', '鼓励', 4, '动词'],
    ['enemy', '敌人', 4, '历史'], ['engineer', '工程师', 4, '职业'], ['enough', '足够的', 4, '形容词'], ['enter', '进入', 4, '动词'],
    ['environment', '环境', 4, '生态'], ['equal', '相等的', 4, '数学'], ['escape', '逃脱', 4, '动词'], ['especially', '尤其', 4, '副词'],
    ['event', '事件', 4, '社会'], ['evidence', '证据', 4, '逻辑'], ['exact', '精确的', 4, '形容词'], ['example', '例子', 4, '学习'],
    ['excellent', '优秀的', 4, '形容词'], ['exchange', '交换', 4, '动词'], ['excuse', '借口', 4, '交流'], ['expect', '期待', 4, '动词'],
    ['experience', '经验', 4, '成长'], ['experiment', '实验', 4, '科学'], ['expert', '专家', 4, '职业'], ['explain', '解释', 4, '动词'],
    ['explore', '探索', 4, '科学'], ['express', '表达', 4, '交流'], ['extra', '额外的', 4, '形容词'], ['fair', '公平的', 4, '品格'],
    ['familiar', '熟悉的', 4, '形容词'], ['fantastic', '极好的', 4, '形容词'], ['favorite', '最喜欢的', 4, '形容词'], ['feature', '特征', 4, '科学'],
    ['fever', '发烧', 4, '健康'], ['field', '田野', 4, '自然'], ['figure', '数字', 4, '数学'], ['final', '最终的', 4, '形容词'],
    ['flight', '航班', 4, '旅行'], ['float', '漂浮', 4, '科学'], ['flood', '洪水', 4, '自然'], ['focus', '专注', 4, '学习'],
    ['foreign', '外国的', 4, '地理'], ['forever', '永远', 4, '时间'], ['form', '形式', 4, '抽象'], ['forward', '向前', 4, '方向'],
    ['fossil', '化石', 4, '科学'], ['freedom', '自由', 4, '抽象'], ['freeze', '结冰', 4, '科学'], ['fuel', '燃料', 4, '科学'],
    ['galaxy', '星系', 4, '宇宙'], ['gather', '聚集', 4, '动词'], ['general', '普遍的', 4, '形容词'], ['generous', '慷慨的', 4, '品格'],
    ['gentle', '温和的', 4, '性格'], ['geography', '地理', 4, '学科'], ['giant', '巨大的', 4, '形容词'], ['global', '全球的', 4, '地理'],
    ['goal', '目标', 4, '成长'], ['government', '政府', 4, '社会'], ['gradual', '逐渐的', 4, '形容词'], ['grammar', '语法', 4, '学习'],
    ['gravity', '重力', 4, '科学'], ['growth', '成长', 4, '成长'], ['guard', '守卫', 4, '职业'], ['guess', '猜测', 4, '动词'],
    ['guide', '向导', 4, '旅行'], ['guitar', '吉他', 4, '乐器'], ['handle', '处理', 4, '动词'], ['harvest', '收获', 4, '自然']
  ];

  // 中考核心进阶词表（H–Z 及补充高频词，紧凑格式：word:中文:主题）
  const ZHONGKAO_COMPACT = `
happen:发生:动词|harbor:港口:地理|harm:伤害:安全|harmful:有害的:安全|harmony:和谐:社会|haste:匆忙:状态|hate:讨厌:情绪|headache:头痛:健康
headline:标题:阅读|heal:治愈:健康|heat:热量:科学|heaven:天空:自然|height:高度:数学|hero:英雄:人物|hesitate:犹豫:动词|hide:躲藏:动词
highlight:亮点:学习|highway:公路:交通|hire:雇用:社会|history:历史:学科|honest:诚实的:品格|honor:荣誉:品格|horizon:地平线:自然|horrible:可怕的:形容词
host:主人:人物|huge:巨大的:形容词|human:人类:社会|humble:谦虚的:品格|humor:幽默:性格|humorous:幽默的:性格|hunger:饥饿:感受|hunt:打猎:动词
hurry:匆忙:动词|hurt:受伤:健康|husband:丈夫:家庭|idea:主意:思维|ideal:理想的:形容词|identify:识别:动词|ignore:忽视:动词|illness:疾病:健康
image:图像:科技|imagine:想象:思维|immediate:立刻的:时间|impact:影响:逻辑|impatient:没耐心的:性格|import:进口:经济|impossible:不可能的:形容词|impress:留下印象:动词
improve:提高:成长|include:包含:动词|income:收入:经济|increase:增加:数学|independent:独立的:品格|indicate:表明:动词|indoor:室内的:场所|industry:工业:社会
influence:影响:社会|inform:通知:交流|information:信息:科技|initial:最初的:形容词|injure:使受伤:健康|injury:伤害:健康|ink:墨水:文具|inner:内部的:方位
innocent:无辜的:品格|insect:昆虫:生物|insert:插入:动词|insist:坚持:动词|inspect:检查:动词|inspire:激励:成长|instant:瞬间的:时间|instead:代替:副词
institute:学院:教育|instruction:说明:学习|instrument:乐器:音乐|insult:侮辱:交流|insurance:保险:经济|intelligent:聪慧的:性格|intend:打算:动词|interest:兴趣:学习
international:国际的:地理|interview:采访:交流|introduce:介绍:交流|invent:发明:科技|invention:发明物:科技|invest:投资:经济|investigate:调查:科学|invisible:看不见的:形容词
invitation:邀请函:交流|involve:涉及:动词|iron:铁:科学|issue:议题:社会|item:项目:日常|ivory:象牙:自然|jail:监狱:社会|jar:罐子:日常
jealous:嫉妒的:情绪|jet:喷气机:交通|jewel:宝石:日常|job:工作:社会|jog:慢跑:运动|joint:关节:身体|joke:笑话:娱乐|journal:日志:阅读
joy:喜悦:情绪|joyful:喜悦的:情绪|judge:评判:社会|junior:初级的:教育|just:公正的:品格|justice:正义:社会|keen:热切的:性格|keeper:饲养员:职业
kettle:水壶:家居|keyboard:键盘:科技|kingdom:王国:历史|kit:工具箱:日常|knock:敲击:动词|knowledge:知识:学习|label:标签:日常|labor:劳动:社会
lack:缺乏:动词|ladder:梯子:日常|lady:女士:人物|lamb:小羊:动物|land:陆地:地理|landscape:风景:自然|lane:小巷:场所|language:语言:学习
lantern:灯笼:文化|laptop:笔记本电脑:科技|large:庞大的:形容词|laser:激光:科技|last:持续:动词|latter:后者:逻辑|laugh:大笑:动作|launch:发射:宇宙
laundry:洗衣房:家居|law:法律:社会|lawn:草坪:自然|lawyer:律师:职业|layer:层次:科学|lazy:懒惰的:性格|lead:带领:动词|leader:领袖:人物
league:联盟:运动|lean:倾斜:动词|leap:飞跃:动作|learn:学习:学习|leather:皮革:材料|lecture:讲座:教育|legal:合法的:社会|legend:传说:文化
leisure:闲暇:时间|lend:借出:动词|length:长度:数学|less:更少的:数学|level:水平:学习|liberty:自由:社会|librarian:图书管理员:职业|license:执照:社会
lid:盖子:日常|lie:躺下:动作|life:生命:生物|lift:举起:动作|lightning:闪电:天气|likely:可能的:形容词|limit:限制:动词|line:线条:几何
link:链接:科技|liquid:液体:科学|list:清单:学习|literature:文学:学科|liter:升:数学|lively:活泼的:性格|living:活着的:生物|load:装载:动词
loaf:一条面包:食物|loan:贷款:经济|local:当地的:地理|locate:定位:动词|location:位置:地理|lock:锁:日常|lodge:小屋:场所|log:原木:自然
logic:逻辑:思维|lonely:孤独的:情绪|loose:松散的:形容词|lord:领主:历史|loss:损失:经济|lot:许多:数量|lotus:莲花:植物|lounge:休息室:场所
lovely:可爱的:形容词|lover:爱好者:人物|low:低的:形容词|lower:降低:动词|loyal:忠诚的:品格|luck:运气:抽象|lucky:幸运的:形容词|luggage:行李:旅行
lump:块状物:日常|lunar:月球的:宇宙|lung:肺:身体|luxury:奢华:社会|machine:机器:科技|mad:疯狂的:情绪|magic:魔法:娱乐|magical:神奇的:形容词
magnet:磁铁:科学|magnificent:壮丽的:形容词|mail:邮件:日常|main:主要的:形容词|maintain:维持:动词|major:主要的:形容词|majority:大多数:数量|male:男性的:人物
mall:购物中心:场所|mammal:哺乳动物:生物|manage:管理:动词|manager:经理:职业|manner:礼貌:品格|manual:手册:学习|manufacture:制造:工业|maple:枫树:植物
marathon:马拉松:运动|marble:大理石:材料|march:行进:动作|margin:边缘:学习|marine:海洋的:自然|mark:标记:学习|marry:结婚:家庭|marsh:沼泽:地理
marvelous:了不起的:形容词|mask:口罩:健康|mass:质量:科学|master:大师:人物|match:比赛:运动|mate:伙伴:人物|material:材料:科学|matter:物质:科学
mature:成熟的:成长|maximum:最大值:数学|mayor:市长:职业|meadow:草地:自然|meal:一餐:饮食|mean:意味着:动词|meaning:含义:学习|means:方法:逻辑
meanwhile:同时:时间|measure:测量:科学|mechanic:技工:职业|medal:奖牌:荣誉|media:媒体:社会|medical:医学的:健康|medicine:药物:健康|medium:中等的:形容词
meet:遇见:动词|meeting:会议:社会|melody:旋律:音乐|melt:融化:科学|member:成员:社会|memorial:纪念的:历史|memory:记忆:思维|mend:修补:动词
mental:心理的:健康|mention:提到:交流|menu:菜单:饮食|merchant:商人:职业|mercy:仁慈:品格|mere:仅仅的:形容词|merge:合并:动词|merit:优点:品格
merry:欢乐的:情绪|mess:混乱:状态|message:消息:交流|metal:金属:科学|meteor:流星:宇宙|meter:米:数学|method:方法:学习|microscope:显微镜:科学
microwave:微波炉:家电|middle:中间:方位|midnight:午夜:时间|might:力量:抽象|mild:温和的:天气|mile:英里:数学|military:军事的:社会|mill:磨坊:场所
million:百万:数字|mind:头脑:思维|mine:矿井:地理|mineral:矿物:科学|minimum:最小值:数学|minister:部长:职业|minor:次要的:形容词|minority:少数:数量
minus:减去:数学|miracle:奇迹:抽象|mislead:误导:动词|miss:想念:情绪|missile:导弹:科技|mission:使命:成长|mist:薄雾:天气|mistake:错误:学习
misunderstand:误解:交流|mix:混合:动词|mixture:混合物:科学|mobile:移动的:科技|mode:模式:科技|model:模型:科学|moderate:适度的:形容词|modern:现代的:历史
modest:谦逊的:品格|modify:修改:动词|moisture:水分:科学|molecule:分子:科学|moment:时刻:时间|monitor:班长:校园|monster:怪兽:娱乐|monthly:每月的:时间
monument:纪念碑:历史|mood:心情:情绪|moral:道德的:品格|moreover:此外:连词|mosquito:蚊子:生物|mostly:主要地:副词|motion:运动:科学|motive:动机:思维
motor:马达:科技|motto:座右铭:成长|mount:登上:动作|mourn:哀悼:情绪|movement:移动:科学|muddy:泥泞的:形容词|multiple:多倍的:数学|multiply:相乘:数学
murder:谋杀:社会|muscle:肌肉:身体|mushroom:蘑菇:食物|musician:音乐家:职业|mustard:芥末:饮食|mutual:相互的:关系|mysterious:神秘的:形容词|mystery:奥秘:阅读
nail:钉子:日常|narrow:狭窄的:形容词|nation:国家:地理|national:国家的:社会|native:本土的:地理|natural:自然的:自然|nature:大自然:自然|navy:海军:社会
nearby:附近的:方位|nearly:几乎:副词|neat:整洁的:形容词|necessary:必要的:形容词|necklace:项链:衣物|need:需要:动词|needle:针:日常|negative:负面的:逻辑
neglect:忽略:动词|neighbor:邻居:人物|neighborhood:街区:场所|neither:两者都不:代词|nephew:侄子:家庭|nerve:神经:身体|nervous:紧张的:情绪|nest:鸟巢:自然
net:渔网:日常|network:网络:科技|neutral:中立的:逻辑|nevertheless:然而:连词|newly:最近:时间|news:新闻:社会|newspaper:报纸:阅读|next:下一个:时间
nickel:镍:科学|nickname:昵称:人物|niece:侄女:家庭|nightmare:噩梦:情绪|noble:高尚的:品格|nod:点头:动作|noise:噪音:声音|noisy:吵闹的:形容词
none:没有一个:代词|nonsense:胡说:交流|noon:正午:时间|normal:正常的:形容词|northern:北方的:方向|note:笔记:学习|nothing:没有什么:代词|notice:注意:动词
notion:观念:思维|noun:名词:学习|novel:小说:阅读|nowadays:如今:时间|nowhere:无处:方位|nuclear:核能的:科学|number:数字:数学|numerous:众多的:数量
nursery:苗圃:场所|nut:坚果:食物|nutrition:营养:健康|oak:橡树:植物|oar:船桨:交通|oath:誓言:交流|obey:服从:动词|object:物体:科学
objective:目标:学习|observe:观察:科学|obstacle:障碍:成长|obtain:获得:动词|obvious:明显的:形容词|occasion:场合:社会|occupation:职业:职业|occupy:占据:动词
occur:发生:动词|odd:奇怪的:形容词|odor:气味:科学|offend:冒犯:交流|offer:提供:动词|officer:军官:职业|official:官方的:社会|oil:石油:科学
olive:橄榄:植物|omit:省略:学习|once:曾经:时间|online:在线的:科技|only:仅仅:副词|onto:到……之上:介词|opera:歌剧:文化|operate:操作:动词
operation:手术:健康|operator:操作员:职业|opinion:观点:交流|opponent:对手:运动|opportunity:机会:成长|oppose:反对:动词|opposite:相反的:逻辑|optical:光学的:科学
optimistic:乐观的:性格|option:选项:学习|oral:口头的:学习|orbit:轨道:宇宙|orchard:果园:自然|orchestra:管弦乐队:音乐|order:顺序:逻辑|ordinary:普通的:形容词
organ:器官:身体|organic:有机的:科学|organization:组织:社会|organize:组织:动词|origin:起源:历史|original:原创的:形容词|ornament:装饰品:日常|orphan:孤儿:人物
otherwise:否则:连词|ought:应该:动词|ounce:盎司:数学|outcome:结果:逻辑|outdoor:户外的:场所|outer:外部的:方位|outfit:全套装备:衣物|outing:郊游:活动
outline:提纲:学习|output:输出:科技|outspoken:坦率的:性格|outstanding:杰出的:形容词|oval:椭圆形:几何|oven:烤箱:家电|overall:总体的:形容词|overcoat:大衣:衣物
overcome:克服:成长|overflow:溢出:科学|overhead:在头顶:方位|overlook:俯瞰:动词|overnight:整夜:时间|overseas:海外的:地理|overtake:赶超:动作|owe:欠:经济
owner:主人:人物|ownership:所有权:社会|ox:公牛:动物|oxygen:氧气:科学|oyster:牡蛎:食物|pace:步伐:运动|pack:打包:动词|package:包裹:日常
packet:小包:日常|pad:垫子:日常|paddle:划桨:动作|page:页码:阅读|pain:疼痛:健康|painful:痛苦的:感受|painter:画家:职业|painting:油画:艺术
pair:一对:数量|pale:苍白的:形容词|palm:手掌:身体|pan:平底锅:家居|pancake:煎饼:饮食|panel:面板:科技|panic:恐慌:情绪|pants:长裤:衣物
parade:游行:文化|paradise:天堂:抽象|paragraph:段落:阅读|parallel:平行的:几何|parcel:包裹:日常|pardon:原谅:交流|parent:父母:家庭|parking:停车:交通
parliament:议会:社会|part:部分:数学|participate:参与:动词|particle:粒子:科学|particular:特定的:形容词|partly:部分地:副词|partner:搭档:人物|pass:通过:动词
passage:短文:阅读|passenger:乘客:交通|passion:热情:情绪|passive:被动的:逻辑|passport:护照:旅行|past:过去:时间|paste:粘贴:动词|pastime:消遣:娱乐
pat:轻拍:动作|patch:补丁:日常|patent:专利:科技|path:小路:自然|patience:耐心:品格|patient:耐心的:品格|patrol:巡逻:社会|pattern:图案:艺术
pause:暂停:动词|pave:铺路:建筑|pavement:人行道:场所|paw:爪子:动物|pay:支付:经济|payment:付款:经济|pea:豌豆:蔬菜|peace:和平:社会
peaceful:和平的:形容词|peacock:孔雀:动物|peak:山峰:自然|peanut:花生:食物|pearl:珍珠:自然|peasant:农民:职业|pebble:鹅卵石:自然|peculiar:独特的:形容词
pedal:踏板:交通|pedestrian:行人:交通|peel:削皮:动作|peer:同龄人:人物|penalty:惩罚:运动|pendulum:钟摆:科学|penetrate:穿透:科学|penny:便士:经济
pension:养老金:社会|people:人们:人物|pepper:胡椒:饮食|per:每一:数学|perceive:察觉:思维|percent:百分之:数学|percentage:百分比:数学|perfect:完美的:形容词
perform:表演:艺术|performance:演出:艺术|perfume:香水:日常|perhaps:也许:副词|period:时期:时间|permanent:永久的:时间|permission:允许:交流|permit:许可:动词
persist:坚持:成长|person:人:人物|personal:个人的:形容词|personality:个性:性格|persuade:说服:交流|pest:害虫:生物|pet:宠物:动物|petrol:汽油:交通
phase:阶段:科学|phenomenon:现象:科学|philosophy:哲学:学科|photograph:摄影:艺术|phrase:短语:学习|physical:物理的:学科|physician:内科医生:职业|physics:物理学:学科
pianist:钢琴家:职业|pick:采摘:动作|picture:图画:艺术|piece:一块:数量|pierce:刺穿:动作|pigeon:鸽子:动物|pile:一堆:数量|pill:药片:健康
pillar:柱子:建筑|pillow:枕头:家居|pin:大头针:日常|pinch:捏:动作|pine:松树:植物|pioneer:先驱:人物|pipe:管道:日常|pirate:海盗:历史
pit:坑:自然|pitch:音高:音乐|pity:怜悯:情绪|place:地点:场所|plain:平原:地理|plan:计划:学习|plank:木板:材料|plastic:塑料:材料
platform:站台:交通|player:选手:运动|pleasant:愉快的:情绪|please:使高兴:动词|pleasure:快乐:情绪|pledge:誓言:交流|plenty:充足:数量|plot:情节:阅读
plough:犁地:农业|plug:插头:家电|plunge:跳入:动作|plural:复数:学习|plus:加上:数学|pocket:口袋:衣物|poem:诗歌:阅读|poet:诗人:人物
poetry:诗歌总称:阅读|point:点:几何|poison:毒药:安全|poisonous:有毒的:安全|poke:戳:动作|polar:极地的:地理|pole:极点:科学|policy:政策:社会
polish:擦亮:动作|politics:政治:社会|pollute:污染:生态|pollution:污染:生态|pollen:花粉:植物|pond:池塘:自然|pony:小马:动物|pool:水池:场所
poor:贫穷的:形容词|pop:流行乐:音乐|popcorn:爆米花:饮食|popularize:普及:社会|population:人口:地理|porcelain:瓷器:文化|porch:门廊:建筑|porridge:粥:饮食
port:港口:交通|portable:便携的:科技|porter:搬运工:职业|portion:一部分:数量|portrait:肖像:艺术|pose:姿势:动作|position:位置:方位|positive:积极的:性格
possess:拥有:动词|possession:财产:经济|possibility:可能性:逻辑|possible:可能的:形容词|post:邮寄:动词|poster:海报:艺术|pot:锅:家居|potential:潜力:成长
pottery:陶器:文化|pound:英镑:经济|pour:倒水:动作|poverty:贫困:社会|powder:粉末:科学|power:力量:科学|powerful:强大的:形容词|practical:实用的:形容词
praise:表扬:交流|pray:祈祷:文化|precious:珍贵的:形容词|precise:精准的:科学|predict:预测:科学|prefer:更喜欢:动词|preference:偏好:思维|prefix:前缀:学习
pregnant:怀孕的:生物|prejudice:偏见:社会|premier:总理:职业|preparation:准备:学习|prescribe:开处方:健康|presence:存在:状态|present:礼物:日常|preserve:保存:生态
president:总统:职业|press:按压:动作|pressure:压力:科学|pretend:假装:动词|prevent:预防:安全|previous:先前的:时间|prey:猎物:生物|price:价格:购物
pride:骄傲:情绪|priest:牧师:人物|primary:小学的:教育|prime:首要的:数学|primitive:原始的:历史|prince:王子:人物|princess:公主:人物|principal:校长:校园
principle:原则:逻辑|print:打印:科技|printer:打印机:科技|prior:优先的:时间|priority:优先权:逻辑|prison:监狱:社会|prisoner:囚犯:人物|privacy:隐私:社会
private:私人的:形容词|privilege:特权:社会|prize:奖品:荣誉|probable:很可能的:逻辑|probably:大概:副词|problem:难题:学习|procedure:步骤:逻辑|proceed:继续前进:动词
process:过程:科学|proclaim:宣告:交流|produce:生产:工业|product:产品:经济|production:产量:工业|profession:职业:职业|professional:专业的:形容词|professor:教授:教育
profile:简介:科技|profit:利润:经济|program:程序:科技|progress:进步:成长|prohibit:禁止:规则|project:项目:学习|prominent:杰出的:形容词|promise:承诺:交流
promote:促进:动词|prompt:及时的:时间|pronounce:发音:学习|pronunciation:发音:学习|proof:证据:逻辑|proper:恰当的:形容词|property:性质:科学|proportion:比例:数学
proposal:提议:交流|propose:提议:交流|prospect:前景:成长|prosper:繁荣:社会|protein:蛋白质:健康|protest:抗议:社会|prove:证明:逻辑|proverb:谚语:阅读
provide:提供:动词|province:省份:地理|provision:供应:经济|psychology:心理学:学科|pub:小酒馆:场所|public:公共的:社会|publish:出版:阅读|pudding:布丁:饮食
puddle:水坑:自然|puff:一口气:动作|pulse:脉搏:健康|pump:水泵:科学|punch:打孔:动作|punctual:守时的:品格|punctuation:标点:学习|punish:惩罚:规则
punishment:惩罚:规则|pupil:小学生:校园|puppet:木偶:玩具|purchase:购买:购物|pure:纯净的:科学|purple:紫色:颜色|purpose:目的:逻辑|purse:钱包:日常
pursue:追求:成长|pushy:爱强求的:性格|put:放置:动作|pyramid:金字塔:历史|qualify:具备资格:成长|quality:质量:科学|quantity:数量:数学|quarrel:争吵:交流
quarter:四分之一:数学|quench:解渴:动作|quest:探索:冒险|questionnaire:问卷:学习|queue:排队:日常|quick:迅速的:形容词|quilt:被子:家居|quit:放弃:动词
quite:相当:副词|quiz:测验:学习|quote:引用:阅读|race:赛跑:运动|racial:种族的:社会|rack:架子:家居|radar:雷达:科技|radiate:辐射:科学
radiation:辐射:科学|radical:根本的:逻辑|radio:收音机:科技|radish:萝卜:蔬菜|radius:半径:几何|raft:木筏:交通|rag:抹布:日常|rage:愤怒:情绪
raid:突袭:历史|rail:铁轨:交通|railway:铁路:交通|rainbow:彩虹:自然|raincoat:雨衣:衣物|rainfall:降雨量:天气|raise:举起:动作|rake:耙子:农业
rally:集会:活动|ram:公羊:动物|ranch:牧场:地理|random:随机的:数学|range:范围:数学|rank:等级:运动|rapid:飞快的:形容词|rare:稀有的:形容词
rarely:很少:频度|rash:草率的:性格|rate:比率:数学|rather:相当:副词|ratio:比值:数学|rational:理性的:思维|raw:生的:饮食|ray:光线:科学
razor:剃须刀:日常|reach:到达:动词|react:反应:科学|reaction:反应:科学|reader:读者:阅读|readily:乐意地:副词|reading:阅读:学习|real:真实的:形容词
realistic:现实的:形容词|reality:现实:抽象|realize:意识到:思维|really:真正地:副词|realm:领域:抽象|reap:收割:农业|rear:后部:方位|reason:理由:逻辑
reasonable:合理的:逻辑|rebel:反抗:历史|rebuild:重建:建筑|recall:回忆:思维|receipt:收据:购物|recent:最近的:时间|recently:最近:时间|reception:接待处:场所
recipe:食谱:饮食|recite:背诵:学习|reckon:估算:数学|recognize:认出:思维|recommend:推荐:交流|record:记录:学习|recover:恢复:健康|recreation:娱乐:娱乐
recruit:招募:社会|rectangle:长方形:几何|recycle:回收利用:生态|reduce:减少:数学|reed:芦苇:植物|reef:礁石:地理|reel:卷轴:日常|refer:参考:学习
reference:参考书:学习|refine:提炼:科学|reflect:反射:科学|reflection:倒影:科学|reform:改革:社会|refresh:使清新:感受|refrigerator:电冰箱:家电|refuge:庇护所:安全
refusal:拒绝:交流|refuse:拒绝:动词|regard:看待:思维|regardless:不管:连词|regime:制度:社会|region:地区:地理|register:登记:动词|regret:后悔:情绪
regular:有规律的:形容词|regulate:调节:科学|rehearsal:排练:艺术|reign:统治:历史|rein:缰绳:日常|reinforce:加强:动词|reject:拒绝:动词|rejoice:欣喜:情绪
relate:联系:逻辑|relation:关系:社会|relationship:人际关系:社会|relative:亲戚:家庭|relax:放松:健康|relay:接力赛:运动|release:释放:动词|relevant:相关的:逻辑
reliable:可靠的:品格|relief:宽慰:情绪|relieve:缓解:健康|religion:宗教:文化|rely:依赖:动词|remain:保持:动词|remainder:余数:数学|remark:评论:交流
remarkable:非凡的:形容词|remedy:疗法:健康|remind:提醒:交流|remote:遥远的:方位|removal:移除:动词|remove:移走:动词|renaissance:文艺复兴:历史|rent:租借:经济
repair:修理:动词|repay:偿还:经济|repeat:重复:学习|replace:替换:动词|reply:回复:交流|report:报告:学习|reporter:记者:职业|represent:代表:社会
representative:代表:人物|reproduce:繁殖:生物|republic:共和国:地理|reputation:声誉:社会|request:请求:交流|require:需要:动词|requirement:要求:学习|rescue:营救:安全
research:研究:科学|resemble:相似:逻辑|reservation:预订:旅行|reserve:保护区:生态|resident:居民:人物|resign:辞职:社会|resist:抵抗:动词|resistance:阻力:科学
resolution:决心:成长|resolve:解决:动词|resort:度假胜地:旅行|resource:资源:生态|respect:尊重:品格|respective:各自的:形容词|respond:回应:交流|response:回应:交流
responsibility:责任:品格|responsible:负责任的:品格|rest:休息:健康|restore:修复:动词|restrain:克制:动词|restrict:限制:规则|result:结果:逻辑|resume:恢复继续:动词
retail:零售:经济|retain:保留:动词|retire:退休:社会|retreat:撤退:动作|retrieve:取回:动词|reveal:揭示:动词|revenge:复仇:情绪|revenue:收入:经济
reverse:反转:方向|review:复习:学习|revise:修订:学习|revive:复苏:生物|revolution:革命:历史|revolve:旋转:宇宙|reward:奖励:成长|rhythm:节奏:音乐
rib:肋骨:身体|ribbon:丝带:日常|rich:富有的:形容词|rid:摆脱:动词|riddle:谜语:游戏|ride:骑行:运动|ridge:山脊:地理|ridiculous:荒谬的:形容词
rifle:步枪:历史|rigid:坚硬的:科学|rim:边缘:几何|ring:戒指:日常|rinse:冲洗:动作|riot:骚乱:社会|rip:撕裂:动作|ripe:成熟的:植物
rise:上升:动作|risk:风险:安全|risky:有风险的:安全|rival:竞争对手:运动|roam:漫游:旅行|roar:咆哮:声音|roast:烘烤:饮食|rob:抢劫:社会
robe:长袍:衣物|robust:强健的:健康|rocky:多岩石的:地理|rod:杆子:日常|role:角色:艺术|roll:滚动:动作|roller:滚轮:科技|romantic:浪漫的:文化
roof:屋顶:建筑|room:房间:家居|rooster:公鸡:动物|rope:绳子:日常|rot:腐烂:生物|rotate:自转:宇宙|rotten:腐烂的:食物|rough:粗糙的:形容词
round:圆形的:几何|route:路线:旅行|routine:日常惯例:时间|row:一排:数学|royal:皇家的:历史|rub:摩擦:科学|rubber:橡胶:材料|rubbish:垃圾:生态
ruby:红宝石:自然|rude:粗鲁的:品格|rug:小地毯:家居|ruin:遗迹:历史|rule:规则:校园|rumor:谣言:交流|runner:赛跑者:运动|runway:跑道:交通
rural:乡村的:地理|rush:冲刺:动作|rust:铁锈:科学|rusty:生锈的:科学|sack:麻袋:日常|sacred:神圣的:文化|sacrifice:牺牲:品格|saddle:马鞍:日常
sadness:悲伤:情绪|safety:安全:安全|sage:圣贤:历史|sail:航行:旅行|sailor:水手:职业|saint:圣人:文化|sake:缘故:逻辑|salary:薪水:经济
sale:特价销售:购物|salesman:销售员:职业|salmon:三文鱼:食物|salt:食盐:饮食|salute:敬礼:动作|sample:样本:科学|sandal:凉鞋:衣物|sandy:多沙的:地理
sanitary:卫生的:健康|satellite:卫星:宇宙|satisfaction:满意:情绪|satisfy:使满意:动词|sauce:酱汁:饮食|saucer:茶碟:家居|sausage:香肠:饮食|savage:野蛮的:历史
saving:存款:经济|saw:锯子:工具|saying:谚语:阅读|scale:刻度:科学|scan:扫描:科技|scar:伤疤:健康|scarce:稀缺的:形容词|scare:惊吓:情绪
scary:吓人的:情绪|scatter:散开:动作|scene:场景:艺术|scenery:风景:自然|scent:香味:感官|schedule:日程表:时间|scheme:方案:逻辑|scholar:学者:教育
scholarship:奖学金:教育|schoolmate:校友:校园|scientific:科学的:科学|scold:责备:交流|scoop:勺子:日常|scope:范围:逻辑|score:分数:运动|scorn:轻视:情绪
scout:侦察员:人物|scramble:攀爬:动作|scrap:碎片:日常|scrape:刮擦:动作|scratch:抓挠:动作|scream:尖叫:声音|screw:螺丝钉:工具|script:剧本:艺术
scroll:卷轴:文化|scrub:擦洗:动作|sculpture:雕塑:艺术|seafood:海鲜:饮食|seagull:海鸥:动物|seam:接缝:日常|search:搜索:动词|seaside:海边:自然
seasonal:季节性的:时间|seat:座位:场所|seaweed:海藻:生物|second:秒:时间|secondary:中学的:教育|secret:秘密:日常|secretary:秘书:职业|section:部分:学习
sector:部门:社会|secure:安全的:安全|security:安全保障:安全|seek:寻找:动词|seem:似乎:动词|segment:线段:几何|seize:抓住:动作|seldom:很少:频度
select:挑选:动词|selection:选择:学习|self:自我:成长|selfish:自私的:品格|sell:出售:购物|seller:卖家:购物|semester:学期:校园|semicircle:半圆:几何
seminar:研讨会:教育|senate:参议院:社会|sender:寄件人:日常|senior:高年级的:教育|sensation:感觉:感官|sense:感官:感官|sensible:明智的:性格|sensitive:敏感的:性格
sentence:句子:学习|separate:分开的:形容词|sequence:序列:数学|series:系列:阅读|serious:严肃的:性格|servant:仆人:历史|serve:服务:动词|service:服务:社会
session:一场:时间|set:设置:动词|setting:背景:阅读|settle:定居:动词|settlement:定居点:地理|settler:定居者:历史|several:几个:数量|severe:严峻的:形容词
sew:缝纫:动作|shade:树荫:自然|shadow:影子:科学|shaft:轴:科技|shake:摇晃:动作|shallow:浅的:形容词|shame:羞愧:情绪|shampoo:洗发水:日常
shape:形状:几何|sharkfin:鱼翅:生物|sharp:锋利的:形容词|sharpen:削尖:动作|shatter:粉碎:动作|shave:刮胡子:日常|shawl:披肩:衣物|shed:棚屋:建筑
sheer:纯粹的:形容词|sheet:床单:家居|shelf:书架:家居|shell:贝壳:自然|shelter:避难所:安全|shepherd:牧羊人:职业|shield:盾牌:游戏|shift:转移:动词
shine:闪耀:自然|shiny:闪亮的:形容词|shipment:货运:经济|shirtless:光膀子:衣物|shiver:发抖:动作|shock:震惊:情绪|shoelace:鞋带:衣物|shoot:射击:动作
shopkeeper:店主:职业|shopping:购物:购物|shore:海岸:地理|shortage:短缺:经济|shortcoming:缺点:成长|shortcut:捷径:日常|shorten:缩短:动词|shortly:不久:时间
shot:射击:运动|shoulder:肩膀:身体|shout:呼喊:声音|shove:猛推:动作|shovel:铁铲:工具|show:展示:动词|shower:阵雨:天气|shrimp:虾:食物
shrink:缩小:科学|shrub:灌木:植物|shrug:耸肩:动作|shudder:战栗:动作|shuffle:洗牌:游戏|shut:关闭:动作|shutter:百叶窗:家居|shuttle:穿梭巴士:交通
shyness:害羞:情绪|sibling:兄弟姐妹:家庭|sick:生病的:健康|sickness:疾病:健康|side:侧面:几何|sidewalk:人行道:场所|sideways:向侧面:方向|siege:围攻:历史
sieve:筛子:日常|sigh:叹气:声音|sight:视力:感官|sightseeing:观光:旅行|sign:标志:日常|signal:信号:科技|signature:签名:日常|significance:意义:抽象
significant:重大的:形容词|silence:寂静:声音|silent:安静的:形容词|silicon:硅:科学|silk:丝绸:材料|silly:傻的:形容词|silver:银色:颜色|similar:相似的:逻辑
similarity:相似处:逻辑|simple:简单的:形容词|simplify:简化:数学|simply:简单地:副词|simulate:模拟:科技|simultaneous:同时的:时间|sin:过错:文化|since:自从:时间
sincere:真诚的:品格|single:单一的:数量|singular:单数:学习|sink:下沉:科学|sip:小口喝:动作|sir:先生:人物|siren:警报器:安全|site:地点:场所
situation:情况:社会|size:尺寸:数学|skate:滑冰:运动|skateboard:滑板:运动|skeleton:骨骼:身体|sketch:素描:艺术|ski:滑雪:运动|skill:技能:成长
skillful:熟练的:形容词|skim:略读:学习|skin:皮肤:身体|skip:跳过:动作|skull:头骨:身体|skyscraper:摩天大楼:建筑|slab:厚板:建筑|slack:松弛的:形容词
slam:砰地关上:动作|slang:俚语:学习|slap:拍打:动作|slate:石板:材料|slave:奴隶:历史|slavery:奴隶制:历史|sled:雪橇:运动|sleek:光滑的:形容词
sleepy:困倦的:感受|sleet:雨夹雪:天气|sleeve:袖子:衣物|slender:苗条的:形容词|slice:薄片:饮食|slide:滑梯:玩具|slight:轻微的:形容词|slim:苗条的:形容词
slime:史莱姆:游戏|sling:吊带:日常|slip:滑倒:动作|slipper:拖鞋:衣物|slippery:滑的:形容词|slit:裂缝:日常|slogan:口号:交流|slope:斜坡:地理
slot:插槽:科技|sloth:树懒:动物|slump:暴跌:经济|smart:聪明的:性格|smash:打碎:动作|smell:气味:感官|smog:雾霾:天气|smoke:烟雾:自然
smooth:光滑的:形容词|snack:零食:饮食|snail:蜗牛:动物|snap:折断:动作|snatch:抢夺:动作|sneak:悄悄移动:动作|sneaker:运动鞋:衣物|sneeze:打喷嚏:健康
sniff:嗅:动作|snore:打鼾:动作|snowball:雪球:玩具|snowfall:降雪:天气|snowflake:雪花:自然|snowman:雪人:玩具|snowstorm:暴风雪:天气|soak:浸泡:科学
soar:翱翔:动作|sob:抽泣:情绪|soccer:英式足球:运动|social:社会的:社会|society:社会:社会|socket:插座:家电|soda:苏打水:饮食|sodium:钠:科学
software:软件:科技|soil:土壤:自然|solar:太阳的:宇宙|soldier:士兵:人物|sole:鞋底:衣物|solid:固体:科学|solo:独奏:音乐|solution:解决方案:逻辑
solve:解决:数学|somebody:某人:代词|somehow:不知怎么:副词|someone:某人:代词|something:某物:代词|somewhat:有点:副词|somewhere:某处:方位|son:儿子:家庭
sonar:声呐:科技|sonnet:十四行诗:阅读|soothe:安慰:交流|sore:酸痛的:健康|sorrow:悲伤:情绪|sorry:抱歉的:交流|sort:分类:动词|soul:灵魂:文化
sound:声音:科学|source:来源:学习|southern:南方的:方向|souvenir:纪念品:旅行|sow:播种:农业|soy:大豆:植物|spaceship:宇宙飞船:宇宙|spade:铁锹:工具
span:跨度:建筑|spare:备用的:形容词|spark:火花:科学|sparkle:闪烁:自然|sparrow:麻雀:动物|spatial:空间的:几何|speaker:演讲者:人物|spear:长矛:历史
specialist:专家:职业|species:物种:生物|specific:具体的:形容词|specimen:标本:科学|spectacle:奇观:自然|spectator:观众:运动|spectrum:光谱:科学|speech:演讲:交流
speed:速度:科学|spell:拼写:学习|spelling:拼写:学习|spend:花费:经济|sphere:球体:几何|spice:香料:饮食|spill:洒出:动作|spin:旋转:科学
spinach:菠菜:蔬菜|spine:脊柱:身体|spiral:螺旋:几何|spirit:精神:抽象|spiritual:精神的:文化|spit:吐:动作|spite:恶意:情绪|splash:飞溅:动作
splendid:极佳的:形容词|split:分裂:动词|spoil:宠坏:动词|spokesman:发言人:职业|sponge:海绵:日常|sponsor:赞助商:社会|spontaneous:自发的:逻辑|spool:线轴:日常
sport:体育运动:运动|sportsman:运动员:职业|spot:斑点:自然|spouse:配偶:家庭|spout:壶嘴:日常|sprain:扭伤:健康|spray:喷雾:科学|spread:传播:动词
sprint:短跑冲刺:运动|sprout:发芽:植物|spruce:云杉:植物|spur:激励:动词|spy:间谍:人物|squad:小队:社会|square:正方形:几何|squash:压扁:动作
squat:蹲下:动作|squeak:吱吱叫:声音|squeeze:挤压:动作|squid:鱿鱼:生物|squirrel:松鼠:动物|stab:刺:动作|stability:稳定性:科学|stable:稳定的:科学
stack:堆叠:动词|stadium:体育场:场所|staff:全体员工:社会|stage:舞台:艺术|stagger:蹒跚:动作|stain:污渍:日常|stair:楼梯:建筑|staircase:楼梯间:建筑
stake:木桩:日常|stale:不新鲜的:饮食|stalk:茎:植物|stall:货摊:购物|stamina:耐力:运动|stamp:邮票:日常|standard:标准:学习|standpoint:立场:思维
stanza:诗节:阅读|staple:订书钉:文具|starfish:海星:生物|stark:鲜明的:形容词|starlight:星光:宇宙|starry:星光灿烂的:宇宙|start:开始:动词|startle:使吃惊:情绪
starve:挨饿:健康|state:状态:科学|statement:声明:交流|statesman:政治家:职业|static:静止的:科学|stationery:文具:文具|statistic:统计数据:数学|statue:雕像:艺术
status:地位:社会|stay:停留:动词|steady:稳固的:形容词|steak:牛排:饮食|steal:偷窃:动词|steam:蒸汽:科学|steamer:轮船:交通|steel:钢铁:材料
steep:陡峭的:地理|steer:驾驶:交通|stem:茎干:植物|step:台阶:建筑|stereo:立体声:科技|stern:严厉的:性格|stew:炖菜:饮食|stick:木棍:日常
sticky:黏的:形容词|stiff:僵硬的:形容词|still:静止的:形容词|stimulate:刺激:科学|sting:叮咬:动物|stink:发臭:感官|stir:搅拌:动作|stitch:缝合:动作
stock:库存:经济|stocking:长筒袜:衣物|stomach:胃:身体|stone:石头:自然|stool:凳子:家居|stoop:弯腰:动作|stop:停止:动词|storage:存储:科技
store:商店:购物|storey:楼层:建筑|stork:鹳:动物|storm:暴风雨:天气|stormy:暴风雨的:天气|stout:结实的:形容词|stove:炉灶:家居|straight:笔直的:几何
strain:拉紧:科学|strait:海峡:地理|strand:海滨:地理|strange:奇怪的:形容词|stranger:陌生人:人物|strap:带子:日常|strategic:战略的:逻辑|strategy:策略:思维
straw:稻草:农业|stray:迷路的:形容词|streak:条纹:自然|stream:小溪:自然|strength:力量:健康|strengthen:加强:动词|stress:压力:健康|stretch:伸展:动作
stride:大步走:动作|strife:冲突:社会|strike:打击:动作|string:细绳:日常|strip:长条:几何|stripe:条纹:艺术|strive:奋斗:成长|stroke:中风:健康
stroll:漫步:动作|structure:结构:科学|struggle:挣扎:成长|stubborn:固执的:性格|studio:工作室:艺术|stuff:东西:日常|stumble:绊倒:动作|stump:树桩:自然
stun:使震惊:情绪|stunt:特技:艺术|stupid:愚蠢的:形容词|sturdy:坚固的:形容词|stutter:口吃:交流|style:风格:艺术|stylish:时尚的:艺术|subdivide:细分:数学
subject:科目:学习|submarine:潜水艇:交通|submit:提交:学习|subscribe:订阅:阅读|subsequent:随后的:时间|substance:物质:科学|substantial:大量的:数量|substitute:替代品:逻辑
subtle:微妙的:形容词|subtract:减去:数学|suburb:郊区:地理|succeed:成功:成长|success:成功:成长|successful:成功的:成长|succession:连续:时间|such:如此的:形容词
suck:吮吸:动作|sudden:突然的:时间|suffer:遭受:感受|sufficient:充足的:数量|suffix:后缀:学习|sugar:白糖:饮食|suggest:建议:交流|suggestion:建议:交流
suit:西装:衣物|suitable:合适的:形容词|suitcase:手提箱:旅行|suite:套房:场所|sulfur:硫磺:科学|sum:总和:数学|summarize:总结:学习|summary:摘要:学习
summit:山顶:地理|summon:召唤:动词|sunburn:晒伤:健康|sunflower:向日葵:植物|sunlight:阳光:自然|sunrise:日出:自然|sunset:日落:自然|sunshine:日光:自然
super:超级的:形容词|superb:极好的:形容词|superficial:表面的:逻辑|superior:优越的:形容词|supermarket:超市:购物|superstition:迷信:文化|supervise:监督:社会|supper:晚饭:饮食
supplement:补充:学习|supply:供应:经济|support:支持:交流|suppose:假设:逻辑|supreme:至高的:形容词|sure:确定的:形容词|surf:冲浪:运动|surface:表面:几何
surge:激增:数学|surgeon:外科医生:职业|surgery:外科手术:健康|surname:姓氏:人物|surplus:剩余:经济|surprise:惊喜:情绪|surrender:投降:历史|surround:围绕:方位
surroundings:环境:生态|survey:调查:科学|survival:生存:生物|survive:幸存:生物|survivor:幸存者:人物|suspect:怀疑:思维|suspend:暂停:动词|suspicion:怀疑:情绪
sustain:维持:生态|swallow:燕子:动物|swamp:沼泽:地理|swap:交换:动词|swarm:蜂群:生物|sway:摇摆:动作|swear:发誓:交流|sweat:汗水:身体
sweep:打扫:动作|swell:膨胀:科学|swift:敏捷的:形容词|swimmer:游泳者:运动|swing:秋千:玩具|swirl:漩涡:自然|switch:开关:科技|sword:宝剑:历史
syllable:音节:学习|symbol:象征:文化|symmetry:对称:几何|sympathy:同情:情绪|symphony:交响乐:音乐|symptom:症状:健康|synonym:同义词:学习|synthesis:合成:科学
syrup:糖浆:饮食|system:系统:科技|systematic:系统的:逻辑|tablet:平板电脑:科技|tackle:处理:动词|tactic:战术:思维|tag:标签:日常|tail:尾巴:动物
tailor:裁缝:职业|take:拿取:动作|tale:故事:阅读|talent:天赋:成长|talented:有才华的:成长|talk:交谈:交流|talkative:健谈的:性格|tame:驯服的:动物
tan:棕褐色:颜色|tangle:缠结:动作|tank:水箱:日常|tap:水龙头:家居|tape:胶带:文具|target:目标:运动|tariff:关税:经济|tart:蛋挞:饮食
task:任务:学习|taste:品尝:感官|tasty:美味的:饮食|tax:税收:经济|teacup:茶杯:家居|team:团队:运动|teamwork:团队合作:品格|teapot:茶壶:家居
tear:眼泪:情绪|tease:取笑:交流|technical:技术的:科技|technique:技巧:学习|technology:科技:科技|teddy:泰迪熊:玩具|tedious:枯燥的:形容词|teenager:青少年:人物
telegram:电报:科技|telegraph:电报机:科技|telephone:电话机:科技|telescope:望远镜:宇宙|television:电视机:家电|tell:告诉:交流|temper:脾气:性格|temperature:温度:科学
temple:寺庙:文化|temporary:临时的:时间|tempt:诱惑:动词|tenant:租客:社会|tend:倾向于:动词|tendency:趋势:逻辑|tender:温柔的:性格|tent:帐篷:旅行
term:学期:校园|terminal:航站楼:交通|terrace:露台:建筑|terrible:糟糕的:形容词|terrific:极棒的:形容词|terrify:使恐惧:情绪|territory:领土:地理|terror:恐惧:情绪
test:测试:学习|text:课文:学习|textbook:教科书:学习|textile:纺织品:工业|texture:质地:艺术|thank:感谢:交流|thankful:感激的:情绪|theater:剧院:文化
theft:盗窃:社会|theme:主题:阅读|themselves:他们自己:代词|then:然后:时间|theory:理论:科学|therapy:治疗:健康|there:那里:方位|therefore:因此:连词
thermal:热的:科学|thermometer:温度计:科学|thermos:保温瓶:日常|thesis:论文:教育|thick:厚的:形容词|thief:小偷:人物|thigh:大腿:身体|thing:事物:日常
think:思考:思维|thinker:思想家:人物|thinking:思维:思维|third:第三:数字|thirst:口渴:感受|thorn:刺:植物|thorough:彻底的:形容词|though:尽管:连词
thought:想法:思维|thoughtful:体贴的:性格|thousand:一千:数字|thread:细线:日常|threat:威胁:安全|threaten:威胁:动词|threshold:门槛:建筑|thrift:节俭:品格
thrill:激动:情绪|thriller:惊悚片:娱乐|thrive:茁壮成长:生物|throat:喉咙:身体|throne:王座:历史|through:穿过:介词|throughout:遍及:介词|thumb:大拇指:身体
thunder:雷声:天气|thunderstorm:雷暴:天气|thus:因此:连词|tick:滴答声:声音|tickle:挠痒痒:动作|tide:潮汐:自然|tidy:整洁的:形容词|tie:领带:衣物
tight:紧的:形容词|tighten:拉紧:动作|tile:瓷砖:建筑|till:直到:时间|tilt:倾斜:动作|timber:木材:材料|time:时间:时间|timely:及时的:时间
timetable:课程表:校园|timid:胆小的:性格|tin:锡罐:日常|tinkle:叮当声:声音|tint:淡色:艺术|tiny:微小的:形容词|tip:提示:学习|tiptoe:踮脚尖:动作
tire:轮胎:交通|tissue:纸巾:日常|title:标题:阅读|toast:烤面包:饮食|tobacco:烟草:健康|today:今天:时间|toddler:幼儿:人物|tofu:豆腐:饮食
together:一起:副词|toil:辛劳:动词|toilet:洗手间:家居|token:代币:日常|tolerate:容忍:品格|toll:通行费:交通|tomb:坟墓:历史|ton:吨:数学
tone:语气:交流|tongue:舌头:身体|tool:工具:工具|toothbrush:牙刷:日常|toothpaste:牙膏:日常|top:顶部:方位|topic:话题:交流|torch:火把:日常
tornado:龙卷风:天气|torpedo:鱼雷:科技|torrent:激流:自然|tortoise:陆龟:动物|toss:抛掷:动作|total:总计:数学|touch:触摸:感官|tough:坚韧的:形容词
tour:观光旅游:旅行|tourism:旅游业:旅行|tourist:游客:旅行|tournament:锦标赛:运动|tow:拖拉:交通|toward:朝向:方向|town:城镇:地理|toxic:有毒的:科学
trace:追踪:动词|track:轨道:交通|tractor:拖拉机:农业|trade:贸易:经济|trademark:商标:经济|tradition:传统:文化|traditional:传统的:文化|tragedy:悲剧:文化
tragic:悲惨的:形容词|trail:小径:自然|trailer:拖车:交通|trainer:教练员:职业|training:训练:运动|trait:特征:生物|tram:有轨电车:交通|tramp:流浪汉:人物
tranquil:宁静的:形容词|transaction:交易:经济|transfer:转移:动词|transform:转变:科学|transit:运输:交通|transition:过渡:逻辑|translate:翻译:学习|translation:翻译:学习
transmit:传输:科技|transparent:透明的:科学|transplant:移植:健康|transport:运输:交通|transportation:交通工具:交通|trap:陷阱:冒险|trash:垃圾:生态|traveler:旅行者:旅行
tray:托盘:家居|tread:踩踏:动作|treasure:宝藏:冒险|treat:对待:动词|treatment:治疗:健康|treaty:条约:历史|tremble:颤抖:动作|tremendous:巨大的:形容词
trench:战壕:历史|trend:趋势:社会|trial:试验:科学|triangle:三角形:几何|tribe:部落:历史|tribute:致敬:文化|trick:诡计:游戏|tricky:棘手的:形容词
tricycle:三轮车:交通|trigger:触发:动词|trillion:万亿:数字|trim:修剪:动作|trio:三重奏:音乐|triple:三倍的:数学|triumph:凯旋:荣誉|trivial:琐碎的:形容词
trolley:手推车:购物|troop:部队:历史|trophy:奖杯:荣誉|tropic:热带:地理|tropical:热带的:地理|trot:小跑:动作|trouble:麻烦:日常|troublesome:麻烦的:形容词
trousers:裤子:衣物|trout:鳟鱼:动物|truce:休战:历史|true:真实的:形容词|truly:真正地:副词|trumpet:小号:乐器|trunk:树干:植物|trust:信任:品格
truth:真相:逻辑|truthful:诚实的:品格|try:尝试:动词|tub:浴缸:家居|tube:管子:科学|tuck:塞进:动作|tuft:一簇:自然|tug:用力拉:动作
tuition:学费:教育|tulip:郁金香:植物|tumble:跌倒:动作|tummy:肚子:身体|tuna:金枪鱼:食物|tune:曲调:音乐|tunnel:隧道:交通|turbine:涡轮机:科技
turf:草皮:自然|turkey:火鸡:动物|turmoil:动荡:社会|turnover:营业额:经济|turnip:萝卜:蔬菜|turret:炮塔:游戏|tutor:家教:教育|tweed:粗花呢:衣物
tweet:鸟鸣:声音|twig:细枝:植物|twilight:黄昏:时间|twin:双胞胎:家庭|twinkle:闪烁:宇宙|twirl:快速旋转:动作|twist:扭转:动作|type:类型:逻辑
typewriter:打字机:科技|typhoon:台风:天气|typical:典型的:形容词|tyrant:暴君:历史|ugly:丑陋的:形容词|ultimate:终极的:形容词|unanimous:一致同意的:社会|unaware:未察觉的:思维
uncertain:不确定的:逻辑|unclear:不清楚的:形容词|uncomfortable:不舒服的:感受|uncommon:罕见的:形容词|unconscious:失去意识的:健康|undergo:经历:动词|undergraduate:本科生:教育|underground:地下的:场所
underline:划下划线:学习|underneath:在下面:方位|undertake:承担:动词|underwear:内衣:衣物|undo:撤销:科技|undoubtedly:无疑地:副词|uneasy:不安的:情绪|unemployed:失业的:社会
unexpected:意外的:形容词|unfair:不公平的:品格|unfamiliar:不熟悉的:形容词|unforgettable:难忘的:情绪|unfortunate:不幸的:情绪|unfriendly:不友好的:性格|unhappy:不开心的:情绪|unhealthy:不健康的:健康
uniform:校服:校园|unify:统一:历史|union:联盟:社会|unique:独一无二的:形容词|unit:单元:学习|unite:团结:社会|unity:团结:品格|universal:普遍的:形容词
universe:宇宙:宇宙|university:大学:教育|unjust:不公正的:社会|unkind:不友善的:性格|unknown:未知的:形容词|unless:除非:连词|unlike:不像:介词|unlikely:不太可能的:逻辑
unlimited:无限的:形容词|unload:卸货:动作|unlock:解锁:动词|unlucky:倒霉的:情绪|unnecessary:不必要的:形容词|unpleasant:令人不快的:感受|unpopular:不受欢迎的:社会|unusual:不寻常的:形容词
update:更新:科技|upgrade:升级:游戏|uphold:维护:社会|upload:上传:科技|upon:在……之上:介词|upper:上面的:方位|upright:笔直的:几何|uproar:喧嚣:声音
upset:心烦的:情绪|upside:上面:方位|upstairs:楼上:方位|upstream:上游:地理|upward:向上:方向|urban:城市的:地理|urge:敦促:交流|urgent:紧急的:时间
usage:用法:学习|use:使用:动词|useless:无用的:形容词|user:用户:科技|usher:引座员:职业|utensil:器皿:家居|utility:效用:经济|utilize:利用:动词
utmost:极度的:形容词|utter:说出:交流|vacant:空缺的:形容词|vacation:假期:时间|vaccine:疫苗:健康|vacuum:真空:科学|vague:模糊的:形容词|vain:徒劳的:形容词
valentine:情人节:文化|valid:有效的:逻辑|valuable:有价值的:形容词|value:价值:抽象|valve:阀门:科技|van:厢式货车:交通|vanish:消失:动词|vanity:虚荣:品格
vapor:水蒸气:科学|variable:变量:数学|variation:变化:科学|variety:多样性:生物|various:各种各样的:形容词|varnish:清漆:材料|vary:变化:动词|vase:花瓶:家居
vast:辽阔的:地理|vault:金库:场所|vehicle:车辆:交通|veil:面纱:衣物|vein:静脉:身体|velvet:天鹅绒:材料|vendor:小贩:职业|venture:冒险:冒险
venue:场地:场所|verb:动词:学习|verbal:口头的:交流|verdict:裁决:社会|verify:核实:科学|versatile:多才多艺的:性格|verse:诗句:阅读|version:版本:科技
versus:对抗:运动|vertical:垂直的:几何|vessel:船只:交通|vest:背心:衣物|veteran:老兵:人物|veto:否决:社会|via:经由:介词|viable:可行的:逻辑
vibrate:振动:科学|vibration:振动:科学|vice:副职:社会|vicinity:附近:地理|victim:受害者:人物|victor:胜利者:人物|victory:胜利:荣誉|video:视频:科技
view:视野:自然|viewer:观众:人物|viewpoint:观点:思维|vigor:活力:健康|vigorous:精力充沛的:健康|villa:别墅:建筑|villager:村民:人物|villain:反派:阅读
vine:藤蔓:植物|vinegar:食醋:饮食|vineyard:葡萄园:农业|vintage:复古的:艺术|violate:违反:规则|violence:暴力:社会|violent:猛烈的:形容词|violet:紫罗兰:植物
virtual:虚拟的:科技|virtue:美德:品格|virus:病毒:健康|visa:签证:旅行|visible:可见的:科学|vision:视力:感官|visitor:访客:人物|visual:视觉的:艺术
vital:至关重要的:形容词|vitamin:维生素:健康|vivid:生动的:形容词|vocabulary:词汇量:学习|vocal:声音的:音乐|vocation:职业:职业|voice:嗓音:声音|void:空白:抽象
volcano:火山:地理|volleyball:排球:运动|volt:伏特:科学|voltage:电压:科学|volume:体积:数学|voluntary:自愿的:品格|volunteer:志愿者:人物|vomit:呕吐:健康
vote:投票:社会|voter:选民:人物|voucher:代金券:购物|vow:誓言:交流|vowel:元音:学习|voyage:航海:旅行|vulgar:粗俗的:品格|vulnerable:脆弱的:形容词
wade:涉水:动作|wafer:威化饼:饮食|waffle:华夫饼:饮食|wag:摇尾巴:动物|wage:工资:经济|wagon:四轮马车:交通|waist:腰部:身体|waiter:服务员:职业
waitress:女服务员:职业|waive:放弃:动词|wake:醒来:动作|waken:唤醒:动作|walker:步行者:人物|wallet:皮夹:日常|walnut:核桃:食物|walrus:海象:动物
waltz:华尔兹:音乐|wand:魔杖:游戏|wander:漫游:旅行|want:想要:动词|war:战争:历史|ward:病房:场所|wardrobe:衣柜:家居|ware:器皿:日常
warehouse:仓库:场所|warfare:战争状态:历史|warmth:温暖:感受|warn:警告:安全|warning:警告:安全|warp:弯曲:科学|warrant:保修单:购物|warrior:勇士:人物
warship:军舰:历史|wary:谨慎的:性格|washbasin:洗脸盆:家居|washer:洗衣机:家电|wasp:黄蜂:动物|waste:浪费:生态|wasteful:浪费的:生态|watchful:警觉的:性格
watchman:守夜人:职业|waterfall:瀑布:自然|waterfront:滨水区:地理|waterproof:防水的:材料|watt:瓦特:科学|wave:海浪:自然|wavelength:波长:科学|waver:动摇:动词
wax:蜡:材料|way:道路:日常|weak:虚弱的:形容词|weaken:削弱:动词|weakness:弱点:成长|wealth:财富:经济|wealthy:富裕的:经济|weapon:武器:游戏
wear:穿着:动作|weary:疲惫的:感受|weather:天气:天气|weave:编织:动作|web:蜘蛛网:自然|website:网站:科技|wedding:婚礼:文化|wedge:楔子:工具
weed:杂草:植物|week:星期:时间|weekday:工作日:时间|weekly:每周的:时间|weep:哭泣:情绪|weigh:称重:科学|weight:重量:科学|weird:古怪的:形容词
welcome:欢迎:交流|weld:焊接:工业|welfare:福利:社会|well:水井:日常|western:西方的:地理|wetland:湿地:生态|wharf:码头:交通|wheat:小麦:植物
wheelbarrow:独轮手推车:工具|wheelchair:轮椅:健康|whenever:每当:时间|whereas:然而:连词|wherever:无论哪里:方位|whether:是否:连词|whichever:无论哪个:代词|whiff:一阵气味:感官
while:当……时:时间|whim:一时兴起:思维|whimper:呜咽:声音|whine:哀鸣:声音|whip:鞭子:日常|whirl:旋转:动作|whirlpool:漩涡:自然|whisk:搅拌器:家居
whisker:胡须:动物|whisper:低语:声音|whistle:口哨:声音|whiten:变白:动词|whoever:无论谁:代词|whole:整个的:数学|wholesale:批发:经济|wholesome:有益健康的:健康
wholly:完全地:副词|whoop:欢呼:声音|wicked:邪恶的:品格|wicker:柳条:材料|wide:宽阔的:形容词|widen:加宽:动词|widespread:广泛的:形容词|widow:寡妇:人物
width:宽度:数学|wife:妻子:家庭|wig:假发:衣物|wiggle:扭动:动作|wild:野生的:自然|wilderness:荒野:地理|wildlife:野生动物:生态|will:意志:成长
willing:愿意的:性格|willow:柳树:植物|wilt:枯萎:植物|wily:狡猾的:性格|wince:畏缩:动作|windshield:挡风玻璃:交通|wine:葡萄酒:饮食|wing:翅膀:动物
wink:眨眼:动作|winner:获胜者:荣誉|winning:获胜的:运动|wintry:冬季的:天气|wipe:擦拭:动作|wire:电线:科技|wireless:无线的:科技|wisdom:智慧:成长
wise:明智的:品格|wisp:一缕:自然|wit:机智:性格|witch:女巫:阅读|withdraw:撤回:动词|wither:枯萎:植物|withhold:保留:动词|within:在……之内:介词
without:没有:介词|withstand:抵挡:动词|witness:目击者:人物|witty:机智风趣的:性格|wizard:巫师:阅读|wobble:摇晃:动作|woe:悲哀:情绪|wok:炒锅:家居
wolverine:狼獾:动物|wombat:袋熊:动物|wonder:奇迹:抽象|wood:木头:材料|woodcutter:樵夫:职业|wooden:木制的:材料|woodland:林地:自然|woodpecker:啄木鸟:动物
wool:羊毛:材料|woolen:羊毛制的:材料|word:单词:学习|wording:措辞:学习|work:工作:社会|workbook:练习册:学习|workday:工作日:时间|workflow:工作流:科技
workforce:劳动力:社会|workout:健身锻炼:运动|workshop:车间:场所|world:世界:地理|worldwide:全世界的:地理|worm:蠕虫:动物|worn:磨损的:形容词|worry:担心:情绪
worse:更糟的:形容词|worship:崇拜:文化|worst:最糟的:形容词|worth:值得:经济|worthless:无价值的:形容词|worthwhile:值得的:形容词|worthy:值得的:品格|would:将会:动词
wound:伤口:健康|wounded:受伤的:健康|wrap:包裹:动作|wrapper:包装纸:日常|wrath:盛怒:情绪|wreath:花环:文化|wreck:残骸:交通|wrench:扳手:工具
wrestle:摔跤:运动|wriggle:蠕动:动作|wring:拧干:动作|wrinkle:皱纹:身体|wrist:手腕:身体|writerly:作家般的:阅读|writing:写作:学习|wrong:错误的:形容词
x-ray:X射线:科学|xylophone:木琴:乐器|yacht:游艇:交通|yak:牦牛:动物|yam:山药:蔬菜|yard:院子:家居|yarn:纱线:材料|yawn:打哈欠:动作
year:年:时间|yearly:每年的:时间|yearn:渴望:情绪|yeast:酵母:科学|yell:大喊:声音|yolk:蛋黄:饮食|yonder:在那边:方位|young:年轻的:形容词
youngster:年轻人:人物|yourself:你自己:代词|youth:青春:成长|youthful:年轻的:形容词|yule:圣诞节:文化|zeal:热忱:情绪|zealous:热心的:性格|zenith:顶点:宇宙
zephyr:微风:天气|zigzag:之字形:几何|zinc:锌:科学|zip:拉链:衣物|zipper:拉链:衣物|zone:区域:地理|zoology:动物学:学科|zoom:快速缩放:科技
`;

  for (const line of ZHONGKAO_COMPACT.trim().split('\n')) {
    for (const part of line.split('|')) {
      const segs = part.trim().split(':');
      if (segs.length >= 3 && segs[0] && segs[1]) {
        RAW_WORDS.push([segs[0].trim(), segs[1].trim(), 4, segs[2].trim()]);
      }
    }
  }

  const TIER_TO_GRADE = { 1: 1, 2: 3, 3: 5, 4: 7 };
  const seen = new Set();
  const WORD_BANK = [];
  for (const [word, zh, tier, theme] of RAW_WORDS) {
    const key = String(word).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    WORD_BANK.push({ word, zh, tier, grade: TIER_TO_GRADE[tier] || 3, theme });
  }

  function getWordsForRange(range) {
    if (range === 'g12') return WORD_BANK.filter(w => w.tier === 1);
    if (range === 'g34') return WORD_BANK.filter(w => w.tier === 2);
    if (range === 'g56') return WORD_BANK.filter(w => w.tier === 3);
    if (range === 'junior') return WORD_BANK.filter(w => w.tier === 4);
    return WORD_BANK.slice();
  }

  return {
    WORD_BANK,
    getWordsForRange
  };
});
