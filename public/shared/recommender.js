/* PlayLearn V11.0 · 多维智能推荐引擎（综合设备模式、年龄/年级、兴趣标签与真实学习表现） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./device-mode.js'), require('./profile.js'));
  } else {
    root.PlayLearnRecommender = factory(root.PlayLearnDevice, root.PlayLearnProfile);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Device, Profile) {
  const INTEREST_OPTIONS = [
    { id: 'adventure', label: '冒险探索', icon: '🗺️' },
    { id: 'math', label: '数学思维', icon: '🔢' },
    { id: 'english', label: '英语表达', icon: '🔤' },
    { id: 'chinese', label: '语文诗词', icon: '📜' },
    { id: 'science', label: '科学实验', icon: '🔬' },
    { id: 'coding', label: '编程创造', icon: '🤖' },
    { id: 'creative', label: '艺术建造', icon: '🎨' },
    { id: 'family', label: '亲子双人', icon: '👨‍👩‍👧' }
  ];

  const SUBJECT_LABELS = {
    chinese: '语文',
    math: '数学',
    english: '英语',
    science: '科学'
  };

  function inferGrade(profile, explicitGrade) {
    if (Number.isFinite(Number(explicitGrade)) && Number(explicitGrade) >= 1 && Number(explicitGrade) <= 6) {
      return Math.round(Number(explicitGrade));
    }
    if (profile && Number.isFinite(Number(profile.grade)) && Number(profile.grade) >= 1 && Number(profile.grade) <= 6) {
      return Math.round(Number(profile.grade));
    }
    if (profile && Number.isFinite(Number(profile.age)) && Number(profile.age) >= 5 && Number(profile.age) <= 13) {
      return Math.max(1, Math.min(6, Math.round(Number(profile.age) - 5)));
    }
    const packs = Array.isArray(profile?.enabledPacks) ? profile.enabledPacks : [];
    const map = {
      'grade1-starter': 1,
      'grade2-bridge': 2,
      'grade3-core': 3,
      'grade4-preview': 4,
      'grade5-advance': 5,
      'grade6-sprint': 6
    };
    for (const p of packs) {
      if (map[p]) return map[p];
    }
    return 3;
  }

  function extractInterests(profile, explicitInterests) {
    const set = new Set();
    const explicit = Array.isArray(explicitInterests)
      ? explicitInterests
      : (Array.isArray(profile?.interests) ? profile.interests : []);
    for (const tag of explicit) set.add(String(tag));

    // 从收藏与常玩隐式补充兴趣
    const favs = Array.isArray(profile?.favorites) ? profile.favorites : [];
    for (const gid of favs) {
      const m = Device && Device.GAME_META && Device.GAME_META[gid];
      if (m && Array.isArray(m.interests)) {
        m.interests.forEach(t => set.add(t));
      }
    }
    return Array.from(set);
  }

  function analyzeLearningSignals(storage, profile, now) {
    const dueWrong = Profile && typeof Profile.getDueWrongPool === 'function'
      ? Profile.getDueWrongPool(storage, null, now)
      : [];
    const weakPoints = Profile && typeof Profile.getWeakKnowledgePoints === 'function'
      ? Profile.getWeakKnowledgePoints(storage, now).filter(w => w.masteryLevel !== 'mastered')
      : [];

    const weakSubjects = new Map();
    for (const wp of weakPoints) {
      const prev = weakSubjects.get(wp.subject) || { score: 0, tag: wp.tag, rate: wp.firstTryRate };
      weakSubjects.set(wp.subject, {
        score: Math.max(prev.score, 100 - (Number(wp.firstTryRate) || 50)),
        tag: wp.tag || prev.tag,
        rate: wp.firstTryRate
      });
    }
    for (const w of dueWrong) {
      const prev = weakSubjects.get(w.subject) || { score: 0, tag: w.tag || '错题巩固', rate: null };
      weakSubjects.set(w.subject, {
        score: prev.score + 18,
        tag: prev.tag || w.tag || '错题巩固',
        rate: prev.rate
      });
    }

    // 统计各科做题偏少（探索平衡）
    const stats = profile?.stats || {};
    const leastPracticedSubject = ['math', 'chinese', 'english', 'science']
      .map(s => ({ s, n: Number(stats[s]?.total) || 0 }))
      .sort((a, b) => a.n - b.n)[0]?.s || 'math';

    return { dueWrong, weakPoints, weakSubjects, leastPracticedSubject };
  }

  /**
   * 综合 4 个维度评分并生成可解释推荐
   */
  function recommend(storage, opts) {
    const o = opts || {};
    const now = o.now instanceof Date ? o.now : new Date();
    const profile = Profile ? Profile.loadProfile(storage, now) : {};
    const deviceMode = o.deviceMode || (Device ? Device.getDeviceState(storage).mode : 'desktop');
    const grade = inferGrade(profile, o.grade);
    const interests = extractInterests(profile, o.interests);
    const explicitInterests = new Set(Array.isArray(o.interests) ? o.interests : (Array.isArray(profile?.interests) ? profile.interests : []));
    const signals = analyzeLearningSignals(storage, profile, now);
    const favSet = new Set(Array.isArray(profile?.favorites) ? profile.favorites : []);
    const playedSet = new Set(Array.isArray(profile?.gamesPlayed) ? profile.gamesPlayed : []);
    const limit = Math.max(1, Math.min(12, Number(o.limit) || 4));

    const metas = Device ? Device.listGameMeta() : [];
    const candidates = metas
      .filter(m => m.id !== 'family-sync')
      .map(meta => {
        // 1. 设备维度 (0..32)
        let deviceScore = 8;
        let deviceNote = '';
        if (meta.preferredDevice === deviceMode) {
          deviceScore += 18;
          deviceNote = deviceMode === 'phone' ? '手机单手轻玩优选' : (deviceMode === 'ipad' ? 'iPad 大屏互动精选' : '电脑键鼠深度体验');
        }
        if (deviceMode === 'phone') {
          if (meta.phoneFriendly) deviceScore += 8;
          if (meta.durationMin <= 5) deviceScore += 6;
          if (!meta.phoneFriendly && meta.durationMin >= 15) deviceScore -= 8;
        } else if (deviceMode === 'ipad') {
          if (meta.ipadFeatured) deviceScore += 8;
          if (meta.parentChild || meta.controls.includes('multitouch')) deviceScore += 6;
        } else {
          if (meta.desktopFeatured) deviceScore += 8;
          if (meta.controls.includes('keyboard') || meta.durationMin >= 15) deviceScore += 6;
        }

        // 2. 年龄/年级维度 (0..22)
        const [minG, maxG] = meta.ageRange || [1, 6];
        let gradeScore = 6;
        let gradeNote = '';
        if (grade >= minG && grade <= maxG) {
          gradeScore = 18;
          if (grade <= 2 && meta.durationMin <= 10) gradeScore += 4;
          if (grade >= 4 && (meta.durationMin >= 10 || meta.interests.includes('coding') || meta.interests.includes('science'))) {
            gradeScore += 4;
          }
          gradeNote = `适配 ${grade} 年级`;
        } else {
          const dist = grade < minG ? (minG - grade) : (grade - maxG);
          gradeScore = Math.max(0, 10 - dist * 5);
        }

        // 3. 兴趣偏好维度 (0..26)
        let interestScore = 0;
        let interestNote = '';
        const matchedInterests = (meta.interests || []).filter(t => interests.includes(t));
        if (matchedInterests.length > 0) {
          const hasExplicit = matchedInterests.some(t => explicitInterests.has(t));
          interestScore = Math.min(26, matchedInterests.length * (hasExplicit ? 14 : 9));
          const lbl = INTEREST_OPTIONS.find(x => x.id === matchedInterests[0])?.label || matchedInterests[0];
          interestNote = `契合「${lbl}」兴趣`;
        }
        if (favSet.has(meta.id)) {
          interestScore += 6;
          if (!interestNote) interestNote = '你的收藏常玩';
        }

        // 4. 学习表现维度 (0..32)
        let learningScore = 4;
        let learningNote = '';
        let matchedWeakSubj = null;
        for (const subj of (meta.subjects || [])) {
          if (signals.weakSubjects.has(subj)) {
            const info = signals.weakSubjects.get(subj);
            const boost = Math.min(28, 12 + Math.round(info.score * 0.25));
            if (boost > learningScore) {
              learningScore = boost;
              matchedWeakSubj = { subj, info };
            }
          }
        }
        if (matchedWeakSubj) {
          const sName = SUBJECT_LABELS[matchedWeakSubj.subj] || matchedWeakSubj.subj;
          const tagStr = matchedWeakSubj.info.tag ? `「${matchedWeakSubj.info.tag}」` : sName;
          learningNote = matchedWeakSubj.info.rate !== null
            ? `巩固薄弱点 ${tagStr}（首对 ${matchedWeakSubj.info.rate}%）`
            : `复习到期 ${sName} 错题`;
        } else if ((meta.subjects || []).includes(signals.leastPracticedSubject) && (meta.subjects || []).length <= 2) {
          learningScore += 10;
          learningNote = `均衡拓展${SUBJECT_LABELS[signals.leastPracticedSubject]}`;
        } else if (!playedSet.has(meta.id)) {
          learningScore += 5;
        }

        const totalScore = deviceScore + gradeScore + interestScore + learningScore;
        const reasons = [learningNote, deviceNote, interestNote, gradeNote].filter(Boolean);
        let badge = '智能精选';
        if (learningScore >= 18) badge = '学情提分';
        else if (interestScore >= 14) badge = '兴趣匹配';
        else if (deviceMode === 'phone') badge = '手机轻玩';
        else if (deviceMode === 'ipad') badge = meta.parentChild ? 'iPad 亲子' : 'iPad 精选';
        else badge = '电脑优选';

        return {
          gameId: meta.id,
          title: meta.name,
          href: meta.href,
          cover: meta.cover,
          badge,
          reason: reasons.slice(0, 2).join(' · ') || `适合${grade}年级体验的精彩玩法`,
          score: totalScore,
          meta,
          factors: {
            device: deviceScore,
            grade: gradeScore,
            interest: interestScore,
            learning: learningScore
          }
        };
      });

    candidates.sort((a, b) => b.score - a.score || a.gameId.localeCompare(b.gameId));
    return {
      deviceMode,
      grade,
      interests,
      dueWrongCount: signals.dueWrong.length,
      items: candidates.slice(0, limit)
    };
  }

  return {
    INTEREST_OPTIONS,
    inferGrade,
    extractInterests,
    recommend
  };
});
