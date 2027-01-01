/* PlayLearn V10.1 · 三端设备识别（手机 / iPad含平板 / 电脑）、手动切换与自动恢复、37款玩法多维标注 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlayLearnDevice = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const STORAGE_KEY = 'playlearn-device-mode-v1';
  const MODES = ['phone', 'ipad', 'desktop'];
  const MODE_LABELS = {
    phone: '手机模式',
    ipad: 'iPad / 平板模式',
    desktop: '电脑模式'
  };
  const MODE_SHORT = {
    phone: '手机',
    ipad: 'iPad',
    desktop: '电脑'
  };

  // 全站 37 款玩法设备偏好、单/双人、时长、离线、操控与学科元数据
  const GAME_META = {
    'open-world-3d': {
      id: 'open-world-3d', name: '3D 开放学习世界', href: 'games/open-world-3d/', cover: 'open-world-3d.svg',
      preferredDevice: 'desktop', devices: ['desktop', 'ipad', 'phone'],
      phoneFriendly: false, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: false, coop: false, durationMin: 20, offline: true,
      controls: ['keyboard', 'mouse', 'joystick', 'touch'], landscapePreferred: true,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [2, 6], interests: ['adventure', 'explore'], center: 'games'
    },
    'dungeon-3d': {
      id: 'dungeon-3d', name: '3D 地牢大冒险', href: 'games/dungeon-3d/', cover: 'dungeon-3d.svg',
      preferredDevice: 'desktop', devices: ['desktop', 'ipad', 'phone'],
      phoneFriendly: false, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: false, coop: false, durationMin: 15, offline: true,
      controls: ['keyboard', 'mouse', 'joystick', 'touch'], landscapePreferred: true,
      subjects: ['math', 'english'], ageRange: [2, 6], interests: ['adventure', 'math'], center: 'games'
    },
    'space-explorer': {
      id: 'space-explorer', name: '太空探索计划', href: 'games/space-explorer/', cover: 'space-explorer.svg',
      preferredDevice: 'desktop', devices: ['desktop', 'ipad', 'phone'],
      phoneFriendly: false, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: false, coop: false, durationMin: 15, offline: true,
      controls: ['keyboard', 'mouse', 'touch'], landscapePreferred: true,
      subjects: ['science', 'math'], ageRange: [3, 6], interests: ['science', 'explore'], center: 'games'
    },
    'ai-pet': {
      id: 'ai-pet', name: 'AI 萌宠伙伴', href: 'games/ai-pet/', cover: 'ai-pet.svg',
      preferredDevice: 'phone', devices: ['phone', 'ipad', 'desktop'],
      phoneFriendly: true, ipadFeatured: false, desktopFeatured: false,
      players: '1p', parentChild: false, coop: false, durationMin: 5, offline: true,
      controls: ['touch', 'onehand', 'mouse'], landscapePreferred: false,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [1, 6], interests: ['creative', 'adventure'], center: 'home'
    },
    'ai-diagnosis': {
      id: 'ai-diagnosis', name: 'AI 学习诊断中心', href: 'games/ai-diagnosis/', cover: 'ai-diagnosis.svg',
      preferredDevice: 'ipad', devices: ['ipad', 'desktop', 'phone'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: true, coop: false, durationMin: 10, offline: true,
      controls: ['touch', 'mouse'], landscapePreferred: false,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [1, 6], interests: ['study', 'math'], center: 'study'
    },
    'civilization-history': {
      id: 'civilization-history', name: '文明发展史', href: 'games/civilization-history/', cover: 'civilization-history.svg',
      preferredDevice: 'desktop', devices: ['desktop', 'ipad', 'phone'],
      phoneFriendly: false, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: false, coop: false, durationMin: 20, offline: true,
      controls: ['mouse', 'touch'], landscapePreferred: true,
      subjects: ['chinese', 'science'], ageRange: [3, 6], interests: ['explore', 'science'], center: 'study'
    },
    'alchemy-lab': {
      id: 'alchemy-lab', name: '魔法炼金实验室', href: 'games/alchemy-lab/', cover: 'alchemy-lab.svg',
      preferredDevice: 'ipad', devices: ['ipad', 'desktop', 'phone'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: false, coop: false, durationMin: 10, offline: true,
      controls: ['touch', 'mouse'], landscapePreferred: false,
      subjects: ['science'], ageRange: [2, 6], interests: ['science', 'creative'], center: 'create'
    },
    'sports-meet': {
      id: 'sports-meet', name: '亲子运动会', href: 'games/sports-meet/', cover: 'sports-meet.svg',
      preferredDevice: 'ipad', devices: ['ipad', 'desktop', 'phone'],
      phoneFriendly: false, ipadFeatured: true, desktopFeatured: true,
      players: 'both', parentChild: true, coop: true, durationMin: 5, offline: true,
      controls: ['multitouch', 'touch', 'keyboard', 'mouse'], landscapePreferred: true,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [1, 6], interests: ['family', 'arena'], center: 'family'
    },
    'ocean-world': {
      id: 'ocean-world', name: '海底大世界', href: 'games/ocean-world/', cover: 'ocean-world.svg',
      preferredDevice: 'ipad', devices: ['ipad', 'desktop', 'phone'],
      phoneFriendly: false, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: false, coop: false, durationMin: 15, offline: true,
      controls: ['joystick', 'touch', 'keyboard', 'mouse'], landscapePreferred: true,
      subjects: ['science'], ageRange: [1, 6], interests: ['explore', 'science'], center: 'games'
    },
    'dream-city': {
      id: 'dream-city', name: '我的梦想城市', href: 'games/dream-city/', cover: 'dream-city.svg',
      preferredDevice: 'ipad', devices: ['ipad', 'desktop', 'phone'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: false, coop: false, durationMin: 10, offline: true,
      controls: ['touch', 'mouse'], landscapePreferred: true,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [1, 6], interests: ['creative', 'adventure'], center: 'home'
    },
    'voxel-sandbox': {
      id: 'voxel-sandbox', name: '立体方块沙盒', href: 'games/voxel-sandbox/', cover: 'voxel-sandbox.svg',
      preferredDevice: 'desktop', devices: ['desktop', 'ipad', 'phone'],
      phoneFriendly: false, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: false, coop: false, durationMin: 20, offline: true,
      controls: ['mouse', 'keyboard', 'touch'], landscapePreferred: true,
      subjects: ['math', 'science'], ageRange: [2, 6], interests: ['creative', 'coding'], center: 'create'
    },
    'knowledge-racing': {
      id: 'knowledge-racing', name: '知识赛车', href: 'games/knowledge-racing/', cover: 'knowledge-racing.svg',
      preferredDevice: 'ipad', devices: ['ipad', 'desktop', 'phone'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: true,
      players: 'both', parentChild: true, coop: false, durationMin: 5, offline: true,
      controls: ['touch', 'multitouch', 'keyboard', 'joystick'], landscapePreferred: true,
      subjects: ['math', 'english', 'chinese', 'science'], ageRange: [1, 6], interests: ['arena', 'family'], center: 'family'
    },
    'coding-park': {
      id: 'coding-park', name: '少儿编程乐园', href: 'games/coding-park/', cover: 'coding-park.svg',
      preferredDevice: 'desktop', devices: ['desktop', 'ipad', 'phone'],
      phoneFriendly: false, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: false, coop: false, durationMin: 15, offline: true,
      controls: ['mouse', 'keyboard', 'touch'], landscapePreferred: true,
      subjects: ['math', 'science'], ageRange: [2, 6], interests: ['coding', 'creative'], center: 'create'
    },
    'china-geo': {
      id: 'china-geo', name: '中国地理探险', href: 'games/china-geo/', cover: 'china-geo.svg',
      preferredDevice: 'ipad', devices: ['ipad', 'desktop', 'phone'],
      phoneFriendly: false, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: true, coop: false, durationMin: 15, offline: true,
      controls: ['touch', 'mouse'], landscapePreferred: true,
      subjects: ['science', 'chinese'], ageRange: [2, 6], interests: ['explore', 'study'], center: 'study'
    },
    'mental-arena': {
      id: 'mental-arena', name: '口算竞技场', href: 'games/mental-arena/', cover: 'mental-arena.svg',
      preferredDevice: 'phone', devices: ['phone', 'ipad', 'desktop'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: false,
      players: 'both', parentChild: true, coop: false, durationMin: 3, offline: true,
      controls: ['touch', 'onehand', 'multitouch', 'keyboard'], landscapePreferred: false,
      subjects: ['math'], ageRange: [1, 6], interests: ['math', 'arena'], center: 'study'
    },
    'ai-storybook': {
      id: 'ai-storybook', name: 'AI 绘本工坊', href: 'games/ai-storybook/', cover: 'ai-storybook.svg',
      preferredDevice: 'ipad', devices: ['ipad', 'desktop', 'phone'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: true, coop: true, durationMin: 10, offline: true,
      controls: ['touch', 'mouse', 'keyboard'], landscapePreferred: false,
      subjects: ['chinese', 'english'], ageRange: [1, 5], interests: ['creative', 'english'], center: 'create'
    },
    'music-academy': {
      id: 'music-academy', name: '音乐启蒙学院', href: 'games/music-academy/', cover: 'music-academy.svg',
      preferredDevice: 'ipad', devices: ['ipad', 'desktop', 'phone'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: true, coop: false, durationMin: 10, offline: true,
      controls: ['multitouch', 'touch', 'keyboard', 'mouse'], landscapePreferred: true,
      subjects: ['chinese', 'english'], ageRange: [1, 6], interests: ['music', 'creative'], center: 'create'
    },
    'little-shop': {
      id: 'little-shop', name: '小小经营家', href: 'games/little-shop/', cover: 'little-shop.svg',
      preferredDevice: 'phone', devices: ['phone', 'ipad', 'desktop'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: false,
      players: '1p', parentChild: false, coop: false, durationMin: 5, offline: true,
      controls: ['touch', 'onehand', 'mouse'], landscapePreferred: false,
      subjects: ['math'], ageRange: [2, 6], interests: ['math', 'creative'], center: 'games'
    },
    'open-world': {
      id: 'open-world', name: '开放式学习世界', href: 'games/open-world/', cover: 'open-world.svg',
      preferredDevice: 'desktop', devices: ['desktop', 'ipad', 'phone'],
      phoneFriendly: false, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: false, coop: false, durationMin: 15, offline: true,
      controls: ['keyboard', 'joystick', 'touch', 'mouse'], landscapePreferred: true,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [2, 6], interests: ['adventure', 'explore'], center: 'games'
    },
    'adventure-world': {
      id: 'adventure-world', name: '学习冒险大世界', href: 'games/adventure-world/', cover: 'adventure-world.svg',
      preferredDevice: 'ipad', devices: ['ipad', 'desktop', 'phone'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: false, coop: false, durationMin: 15, offline: true,
      controls: ['touch', 'mouse'], landscapePreferred: false,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [1, 6], interests: ['adventure', 'explore'], center: 'games'
    },
    'sprite-dex': {
      id: 'sprite-dex', name: '精灵捕捉与进化', href: 'games/sprite-dex/', cover: 'sprite-dex.svg',
      preferredDevice: 'phone', devices: ['phone', 'ipad', 'desktop'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: false,
      players: 'both', parentChild: true, coop: false, durationMin: 5, offline: true,
      controls: ['touch', 'onehand', 'mouse'], landscapePreferred: false,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [1, 6], interests: ['adventure', 'family'], center: 'games'
    },
    'math-td': {
      id: 'math-td', name: '数学塔防', href: 'games/math-td/', cover: 'math-td.svg',
      preferredDevice: 'desktop', devices: ['desktop', 'ipad', 'phone'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: false, coop: false, durationMin: 10, offline: true,
      controls: ['mouse', 'touch'], landscapePreferred: true,
      subjects: ['math'], ageRange: [2, 6], interests: ['math', 'adventure'], center: 'games'
    },
    'poetry-jianghu': {
      id: 'poetry-jianghu', name: '语文诗词江湖', href: 'games/poetry-jianghu/', cover: 'poetry-jianghu.svg',
      preferredDevice: 'phone', devices: ['phone', 'ipad', 'desktop'],
      phoneFriendly: true, ipadFeatured: false, desktopFeatured: false,
      players: '1p', parentChild: false, coop: false, durationMin: 5, offline: true,
      controls: ['touch', 'onehand', 'mouse', 'keyboard'], landscapePreferred: false,
      subjects: ['chinese'], ageRange: [1, 6], interests: ['chinese', 'study'], center: 'study'
    },
    'weekly-challenge': {
      id: 'weekly-challenge', name: '每周冒险挑战', href: 'games/weekly-challenge/', cover: 'weekly-challenge.svg',
      preferredDevice: 'phone', devices: ['phone', 'ipad', 'desktop'],
      phoneFriendly: true, ipadFeatured: false, desktopFeatured: false,
      players: 'both', parentChild: true, coop: true, durationMin: 5, offline: true,
      controls: ['touch', 'onehand', 'mouse'], landscapePreferred: false,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [1, 6], interests: ['family', 'adventure'], center: 'family'
    },
    'speaking-adventure': {
      id: 'speaking-adventure', name: 'AI 英语口语冒险', href: 'games/speaking-adventure/', cover: 'speaking-adventure.svg',
      preferredDevice: 'phone', devices: ['phone', 'ipad', 'desktop'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: false,
      players: '1p', parentChild: false, coop: false, durationMin: 5, offline: true,
      controls: ['touch', 'onehand', 'keyboard'], landscapePreferred: false,
      subjects: ['english'], ageRange: [1, 6], interests: ['english', 'study'], center: 'study'
    },
    'ai-coach': {
      id: 'ai-coach', name: 'AI 私人学习教练', href: 'games/ai-coach/', cover: 'ai-coach.svg',
      preferredDevice: 'ipad', devices: ['ipad', 'desktop', 'phone'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: true, coop: false, durationMin: 10, offline: true,
      controls: ['touch', 'mouse', 'keyboard'], landscapePreferred: false,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [1, 6], interests: ['study'], center: 'study'
    },
    'science-lab': {
      id: 'science-lab', name: '科学实验室', href: 'games/science-lab/', cover: 'science-lab.svg',
      preferredDevice: 'desktop', devices: ['desktop', 'ipad', 'phone'],
      phoneFriendly: false, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: true, coop: false, durationMin: 15, offline: true,
      controls: ['mouse', 'touch'], landscapePreferred: true,
      subjects: ['science'], ageRange: [2, 6], interests: ['science', 'creative'], center: 'create'
    },
    'family-online': {
      id: 'family-online', name: '家庭联机对战', href: 'games/family-online/', cover: 'family-online.svg',
      preferredDevice: 'ipad', devices: ['ipad', 'phone', 'desktop'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: false,
      players: '2p', parentChild: true, coop: true, durationMin: 5, offline: false,
      controls: ['touch', 'mouse'], landscapePreferred: false,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [1, 6], interests: ['family', 'arena'], center: 'family'
    },
    'family-sync': {
      id: 'family-sync', name: '多设备存档同步', href: 'games/family-sync/', cover: 'family-sync.svg',
      preferredDevice: 'desktop', devices: ['desktop', 'ipad', 'phone'],
      phoneFriendly: true, ipadFeatured: false, desktopFeatured: true,
      players: '1p', parentChild: true, coop: false, durationMin: 3, offline: false,
      controls: ['touch', 'mouse', 'keyboard'], landscapePreferred: false,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [1, 6], interests: ['family'], center: 'home'
    },
    'block-academy': {
      id: 'block-academy', name: '方块学园', href: 'games/block-academy/', cover: 'castle.svg',
      preferredDevice: 'desktop', devices: ['desktop', 'ipad', 'phone'],
      phoneFriendly: false, ipadFeatured: true, desktopFeatured: true,
      players: 'both', parentChild: true, coop: true, durationMin: 20, offline: true,
      controls: ['keyboard', 'joystick', 'touch', 'mouse'], landscapePreferred: true,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [2, 6], interests: ['adventure', 'family'], center: 'games'
    },
    'island-adventure': {
      id: 'island-adventure', name: '精灵岛冒险', href: 'games/island-adventure/', cover: 'island.svg',
      preferredDevice: 'ipad', devices: ['ipad', 'desktop', 'phone'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: false,
      players: 'both', parentChild: true, coop: true, durationMin: 15, offline: true,
      controls: ['touch', 'mouse'], landscapePreferred: false,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [1, 5], interests: ['adventure', 'family'], center: 'family'
    },
    'spirit-autochess': {
      id: 'spirit-autochess', name: '精灵自走棋', href: 'games/spirit-autochess/', cover: 'autochess.svg',
      preferredDevice: 'desktop', devices: ['desktop', 'ipad', 'phone'],
      phoneFriendly: false, ipadFeatured: true, desktopFeatured: true,
      players: '1p', parentChild: false, coop: false, durationMin: 15, offline: true,
      controls: ['mouse', 'touch'], landscapePreferred: true,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [3, 6], interests: ['arena', 'adventure'], center: 'games'
    },
    'meteor-quiz': {
      id: 'meteor-quiz', name: '知识流星雨', href: 'games/meteor-quiz/', cover: 'meteor.svg',
      preferredDevice: 'phone', devices: ['phone', 'ipad', 'desktop'],
      phoneFriendly: true, ipadFeatured: false, desktopFeatured: false,
      players: '1p', parentChild: false, coop: false, durationMin: 3, offline: true,
      controls: ['touch', 'onehand', 'keyboard', 'mouse'], landscapePreferred: false,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [1, 6], interests: ['arena', 'study'], center: 'games'
    },
    'word-duel': {
      id: 'word-duel', name: '单词大战', href: 'games/word-duel/', cover: 'word-duel.svg',
      preferredDevice: 'ipad', devices: ['ipad', 'phone', 'desktop'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: false,
      players: 'both', parentChild: true, coop: false, durationMin: 5, offline: true,
      controls: ['multitouch', 'touch', 'keyboard'], landscapePreferred: true,
      subjects: ['english'], ageRange: [1, 6], interests: ['english', 'family', 'arena'], center: 'family'
    },
    'word-dictation': {
      id: 'word-dictation', name: '单词听写训练', href: 'games/word-dictation/', cover: 'word-dictation.svg',
      preferredDevice: 'phone', devices: ['phone', 'ipad', 'desktop'],
      phoneFriendly: true, ipadFeatured: false, desktopFeatured: true,
      players: '1p', parentChild: false, coop: false, durationMin: 5, offline: true,
      controls: ['touch', 'onehand', 'keyboard'], landscapePreferred: false,
      subjects: ['english'], ageRange: [1, 6], interests: ['english', 'study'], center: 'study'
    },
    'my-island': {
      id: 'my-island', name: '我的学习小岛', href: 'games/my-island/', cover: 'my-island.svg',
      preferredDevice: 'phone', devices: ['phone', 'ipad', 'desktop'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: false,
      players: '1p', parentChild: false, coop: false, durationMin: 5, offline: true,
      controls: ['touch', 'onehand', 'mouse'], landscapePreferred: false,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [1, 6], interests: ['creative'], center: 'home'
    },
    'tug-of-war': {
      id: 'tug-of-war', name: '亲子知识拔河', href: 'games/tug-of-war/', cover: 'tug-of-war.svg',
      preferredDevice: 'ipad', devices: ['ipad', 'phone', 'desktop'],
      phoneFriendly: true, ipadFeatured: true, desktopFeatured: false,
      players: '2p', parentChild: true, coop: false, durationMin: 5, offline: true,
      controls: ['multitouch', 'touch', 'keyboard'], landscapePreferred: false,
      subjects: ['chinese', 'math', 'english', 'science'], ageRange: [1, 6], interests: ['family', 'arena'], center: 'family'
    }
  };

  let observedPhysicalKeyboard = false;
  let boundRuntime = false;

  function readEnvCapabilities(env) {
    if (env && typeof env === 'object') {
      const width = Number(env.width) || 1280;
      const height = Number(env.height) || 800;
      const touchPoints = Number(env.maxTouchPoints ?? (env.hasTouch ? 5 : 0));
      const hasTouch = Boolean(env.hasTouch ?? (touchPoints > 0 || env.coarsePointer));
      const coarsePointer = Boolean(env.coarsePointer ?? (hasTouch && !env.finePointer));
      const finePointer = Boolean(env.finePointer ?? (!coarsePointer));
      const hasHover = Boolean(env.hasHover ?? finePointer);
      const hasKeyboard = Boolean(env.hasKeyboard ?? (finePointer && hasHover && !coarsePointer));
      const userAgent = String(env.userAgent || '');
      const platform = String(env.platform || '');
      return {
        width,
        height,
        orientation: width >= height ? 'landscape' : 'portrait',
        hasTouch,
        touchPoints,
        coarsePointer,
        finePointer,
        hasHover,
        hasKeyboard,
        userAgent,
        platform
      };
    }

    if (typeof window === 'undefined') {
      return {
        width: 1280, height: 800, orientation: 'landscape',
        hasTouch: false, touchPoints: 0, coarsePointer: false,
        finePointer: true, hasHover: true, hasKeyboard: true,
        userAgent: '', platform: ''
      };
    }

    const width = window.innerWidth || document.documentElement?.clientWidth || 1280;
    const height = window.innerHeight || document.documentElement?.clientHeight || 800;
    const mm = typeof window.matchMedia === 'function' ? q => window.matchMedia(q).matches : () => false;
    const touchPoints = Number(navigator?.maxTouchPoints) || 0;
    const coarsePointer = mm('(pointer: coarse)') || mm('(any-pointer: coarse)');
    const finePointer = mm('(pointer: fine)') || (!coarsePointer && touchPoints === 0);
    const hasHover = mm('(hover: hover)') || (!coarsePointer && touchPoints === 0);
    const hasTouch = touchPoints > 0 || ('ontouchstart' in window) || coarsePointer;
    const userAgent = String(navigator?.userAgent || '');
    const platform = String(navigator?.platform || '');
    const hasKeyboard = observedPhysicalKeyboard || (finePointer && hasHover && !/iPhone|Android.*Mobile/i.test(userAgent));

    return {
      width,
      height,
      orientation: width >= height ? 'landscape' : 'portrait',
      hasTouch,
      touchPoints,
      coarsePointer,
      finePointer,
      hasHover,
      hasKeyboard,
      userAgent,
      platform
    };
  }

  /**
   * 综合视口尺寸、横竖屏、触摸能力、鼠标精细指针与键盘能力自动识别设备类型
   */
  function detectDevice(env) {
    const caps = readEnvCapabilities(env);
    const minSide = Math.min(caps.width, caps.height);
    const maxSide = Math.max(caps.width, caps.height);
    const ua = caps.userAgent;

    const isIPadUA = /iPad/i.test(ua) || (caps.platform === 'MacIntel' && caps.touchPoints > 1);
    const isAndroidTabletUA = /Android/i.test(ua) && !/Mobile/i.test(ua);
    const isPhoneUA = /iPhone|iPod|Windows Phone/i.test(ua) || (/Android/i.test(ua) && /Mobile/i.test(ua));

    let mode = 'desktop';
    let reason = '大屏键鼠环境';

    if (isPhoneUA && minSide < 600) {
      mode = 'phone';
      reason = '移动手机视口与触控环境';
    } else if (isIPadUA || isAndroidTabletUA) {
      mode = 'ipad';
      reason = caps.hasKeyboard ? 'iPad/平板（已外接键盘）' : 'iPad/平板触控大屏';
    } else if (caps.width < 680 || (caps.hasTouch && !caps.finePointer && minSide < 600 && maxSide < 960)) {
      mode = 'phone';
      reason = caps.orientation === 'landscape' ? '手机横屏紧凑触控视口' : '手机竖屏单手触控视口';
    } else if (
      (caps.hasTouch && minSide >= 600 && maxSide <= 1400 && (!caps.finePointer || caps.coarsePointer)) ||
      (caps.width >= 680 && caps.width <= 1120 && (caps.hasTouch || caps.orientation === 'portrait'))
    ) {
      mode = 'ipad';
      reason = '平板中大屏与触控/多指交互';
    } else if (caps.width >= 1024 && caps.finePointer && caps.hasHover) {
      mode = 'desktop';
      reason = caps.hasTouch ? '电脑触控屏键鼠环境' : '电脑大屏键鼠环境';
    } else if (caps.width < 1024) {
      mode = 'ipad';
      reason = '中等视口平板适配';
    }

    return {
      mode,
      detectedMode: mode,
      isManual: false,
      label: MODE_LABELS[mode],
      shortLabel: MODE_SHORT[mode],
      reason,
      capabilities: caps
    };
  }

  function loadManualMode(storage) {
    const st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!st || typeof st.getItem !== 'function') return null;
    try {
      const raw = st.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && MODES.includes(parsed.mode)) return parsed.mode;
    } catch (_) {}
    return null;
  }

  function getDeviceState(storage, env) {
    const detected = detectDevice(env);
    const manual = loadManualMode(storage);
    const mode = manual || detected.mode;
    return {
      mode,
      detectedMode: detected.mode,
      isManual: Boolean(manual),
      label: MODE_LABELS[mode],
      shortLabel: MODE_SHORT[mode],
      reason: manual ? `手动切换至${MODE_LABELS[mode]}（自动检测：${MODE_SHORT[detected.mode]}）` : detected.reason,
      capabilities: detected.capabilities
    };
  }

  function setManualMode(storage, mode, env) {
    const st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (mode === 'auto' || !mode) {
      if (st && typeof st.removeItem === 'function') {
        try { st.removeItem(STORAGE_KEY); } catch (_) {}
      }
    } else if (MODES.includes(mode)) {
      if (st && typeof st.setItem === 'function') {
        try { st.setItem(STORAGE_KEY, JSON.stringify({ mode, updatedAt: Date.now() })); } catch (_) {}
      }
    } else {
      return { ok: false, error: '无效的设备模式' };
    }
    const state = getDeviceState(st, env);
    applyDomAttributes(state);
    dispatchChange(state);
    return { ok: true, state };
  }

  function restoreAutoMode(storage, env) {
    return setManualMode(storage, 'auto', env);
  }

  function applyDomAttributes(state) {
    if (typeof document === 'undefined' || !state) return;
    const rootEl = document.documentElement;
    const body = document.body;
    const attrs = {
      'data-pl-device': state.mode,
      'data-pl-detected-device': state.detectedMode,
      'data-pl-device-override': state.isManual ? 'manual' : 'auto',
      'data-pl-orientation': state.capabilities?.orientation || 'landscape',
      'data-pl-touch': state.capabilities?.hasTouch ? '1' : '0',
      'data-pl-keyboard': state.capabilities?.hasKeyboard ? '1' : '0'
    };
    for (const [k, v] of Object.entries(attrs)) {
      if (rootEl) rootEl.setAttribute(k, v);
      if (body) body.setAttribute(k, v);
    }
  }

  function dispatchChange(state) {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('playlearn:device-change', { detail: state }));
      } catch (_) {}
    }
  }

  function getGameMeta(gameId) {
    return GAME_META[gameId] || null;
  }

  function listGameMeta() {
    return Object.values(GAME_META);
  }

  function matchesFilter(meta, filterId, currentDeviceMode) {
    if (!meta) return false;
    const dev = MODES.includes(currentDeviceMode) ? currentDeviceMode : 'desktop';
    switch (filterId) {
      case 'device-rec':
        if (dev === 'phone') return Boolean(meta.phoneFriendly || meta.preferredDevice === 'phone');
        if (dev === 'ipad') return Boolean(meta.ipadFeatured || meta.preferredDevice === 'ipad');
        return Boolean(meta.desktopFeatured || meta.preferredDevice === 'desktop');
      case 'phone':
        return Boolean(meta.phoneFriendly || meta.preferredDevice === 'phone');
      case 'ipad':
        return Boolean(meta.ipadFeatured || meta.preferredDevice === 'ipad');
      case 'desktop':
        return Boolean(meta.desktopFeatured || meta.preferredDevice === 'desktop');
      case 'parent-child':
        return Boolean(meta.parentChild || meta.players === '2p' || meta.players === 'both');
      case 'quick5':
        return Number(meta.durationMin) <= 5;
      case 'deep':
        return Number(meta.durationMin) >= 15;
      case 'offline':
        return Boolean(meta.offline);
      case 'all':
        return true;
      default:
        return true;
    }
  }

  function recommendByMode(mode, opts) {
    const dev = MODES.includes(mode) ? mode : 'desktop';
    const limit = Number(opts?.limit) || 6;
    const list = listGameMeta().map(m => {
      let score = 10;
      if (m.preferredDevice === dev) score += 30;
      if (dev === 'phone') {
        if (m.phoneFriendly) score += 20;
        if (m.durationMin <= 5) score += 16;
        if (m.controls.includes('onehand')) score += 14;
      } else if (dev === 'ipad') {
        if (m.ipadFeatured) score += 20;
        if (m.parentChild) score += 14;
        if (m.controls.includes('multitouch')) score += 12;
      } else {
        if (m.desktopFeatured) score += 20;
        if (m.durationMin >= 15) score += 12;
        if (m.controls.includes('keyboard')) score += 10;
      }
      if (m.offline) score += 4;
      return { meta: m, score };
    });
    list.sort((a, b) => b.score - a.score || a.meta.id.localeCompare(b.meta.id));
    return list.slice(0, limit).map(x => Object.assign({}, x.meta, { modeScore: x.score }));
  }

  function formatMetaBadges(meta) {
    if (!meta) return [];
    const out = [];
    out.push(meta.preferredDevice === 'phone' ? '📱 手机优先' : (meta.preferredDevice === 'ipad' ? '📟 iPad 优选' : '💻 电脑优选'));
    if (meta.players === '2p') out.push('👥 双人');
    else if (meta.players === 'both') out.push('👤/👥 单双人');
    else out.push('👤 单人');
    out.push(`${meta.durationMin}分钟`);
    if (meta.offline) out.push('离线');
    return out;
  }

  function initRuntime() {
    if (boundRuntime || typeof window === 'undefined') return;
    boundRuntime = true;
    const sync = () => {
      const state = getDeviceState();
      applyDomAttributes(state);
      dispatchChange(state);
    };
    const state = getDeviceState();
    applyDomAttributes(state);

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(sync, 120);
    });
    window.addEventListener('orientationchange', () => setTimeout(sync, 100));
    window.addEventListener('keydown', () => {
      if (!observedPhysicalKeyboard) {
        observedPhysicalKeyboard = true;
        sync();
      }
    }, { passive: true });
    if (typeof document !== 'undefined' && document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => applyDomAttributes(getDeviceState()));
    }
  }

  initRuntime();

  return {
    STORAGE_KEY,
    MODES,
    MODE_LABELS,
    MODE_SHORT,
    GAME_META,
    readEnvCapabilities,
    detectDevice,
    loadManualMode,
    getDeviceState,
    setManualMode,
    restoreAutoMode,
    applyDomAttributes,
    getGameMeta,
    listGameMeta,
    matchesFilter,
    recommendByMode,
    formatMetaBadges
  };
});
