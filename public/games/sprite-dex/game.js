/* PlayLearn V4.1 · 精灵捕捉与进化引擎（60只原创精灵 / 答题捕捉 / 知识点进化 / 属性克制 / 技能培养 / 亲子对战） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const Questions = require('../../shared/questions.js');
    const Sprites = require('../../shared/sprites-60.js');
    module.exports = factory(Profile, Questions, Sprites);
  } else {
    const api = factory(root.PlayLearnProfile, root.PlayLearnQuestions, root.PlayLearnSprites60);
    root.SpriteDexEngine = api.SpriteDexEngine;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Questions, Sprites) {
  const TRAIN_COST = 15;

  const SPRITE_SKILL_NODES = [
    { id: 'atk-master', name: '⚔️ 锋锐专精', maxLevel: 3, cost: 12, desc: '战力 +10%/级，普攻与绝招同步提升' },
    { id: 'guard-aura', name: '🛡️ 护盾光环', maxLevel: 3, cost: 12, desc: '对战最大生命 +18/级' },
    { id: 'combo-spark', name: '⚡ 连携共振', maxLevel: 3, cost: 15, desc: '释放绝招额外伤害 +15%/级' }
  ];

  const EVOLUTION_BRANCHES = {
    vanguard: { id: 'vanguard', name: '🔥 战神强攻分支', badge: '战神', powerBonus: 24, hpBonus: 10, desc: '极致进攻成长：战力 +24，适合速胜破关' },
    guardian: { id: 'guardian', name: '🛡️ 星辉守护分支', badge: '守护', powerBonus: 12, hpBonus: 42, desc: '稳健续航成长：生命 +42，适合持久 Boss 战' }
  };

  const EXPEDITION_MISSIONS = [
    { id: 'exp-bamboo', name: '🎋 古诗竹林寻宝', subject: 'chinese', needAnswers: 2, rewardCoins: 25, rewardExp: 35, desc: '语文属性精灵加成 +50%，完成 2 次答题即可结算' },
    { id: 'exp-crystal', name: '💎 算术晶矿勘探', subject: 'math', needAnswers: 2, rewardCoins: 30, rewardExp: 40, desc: '数学属性精灵加成 +50%，带回金币与进化经验' },
    { id: 'exp-harbor', name: '⚓ 词海灯塔巡航', subject: 'english', needAnswers: 2, rewardCoins: 28, rewardExp: 38, desc: '英语属性精灵加成 +50%，收集星光能量' },
    { id: 'exp-orbit', name: '🔭 星轨实验采集', subject: 'science', needAnswers: 3, rewardCoins: 35, rewardExp: 48, desc: '科学属性精灵加成 +50%，奖励最丰厚' }
  ];

  function computeSquadSynergy(list) {
    const subjects = (list || []).map(s => s.subject);
    const unique = new Set(subjects);
    const counts = {};
    for (const s of subjects) counts[s] = (counts[s] || 0) + 1;
    const tags = [];
    if (unique.size >= 3) tags.push('🌈 全科连携（攻击 +15%）');
    if (Object.values(counts).some(c => c >= 2)) tags.push('✨ 元素共鸣（技能 +20%）');
    if (counts.chinese && counts.english) tags.push('🌿💧 生机复苏（回血 +12）');
    if (counts.math && counts.science) tags.push('🔥⚡ 雷焰爆发（开局护盾 +15）');
    return tags;
  }

  function ensureCodex(profile) {
    if (!profile.spriteCodex || typeof profile.spriteCodex !== 'object') {
      profile.spriteCodex = Profile.createEmptySpriteCodex();
    }
    if (!profile.spriteCodex.owned || typeof profile.spriteCodex.owned !== 'object') {
      profile.spriteCodex.owned = {};
    }
    return profile.spriteCodex;
  }

  class SpriteDexEngine {
    constructor(opts) {
      const o = opts || {};
      this.rng = o.rng || Math.random;
      this.storage = o.storage !== undefined
        ? o.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.activeEncounter = null;
      this.activeBattle = null;
      this.recentQuestionIds = [];
      this.seq = 0;
    }

    syncFromLegacyIsland(now) {
      if (!this.storage || typeof this.storage.getItem !== 'function') return 0;
      const saveKey = Profile.getScopedStorageKey(this.storage, 'playlearn-island-save-v1');
      let raw = null;
      try { raw = JSON.parse(this.storage.getItem(saveKey) || 'null'); } catch (_) {}
      if (!raw || !Array.isArray(raw.team) || raw.team.length === 0) return 0;

      const profile = Profile.loadProfile(this.storage, now);
      const codex = ensureCodex(profile);
      let imported = 0;
      for (const m of raw.team) {
        const mappedId = m && Sprites.LEGACY_ISLAND_MAP[m.id];
        if (mappedId && !codex.owned[mappedId]) {
          codex.owned[mappedId] = {
            id: mappedId,
            level: Math.max(1, Number(m.level) || 1),
            exp: Number(m.exp) || 0,
            stage: Number(m.level) >= 3 ? 2 : 1,
            skillLevel: 1,
            bond: 25,
            capturedAt: (now instanceof Date ? now : new Date()).getTime()
          };
          imported += 1;
        }
      }
      if (imported > 0) {
        codex.captures = Math.max(codex.captures || 0, Object.keys(codex.owned).length);
        if (!codex.activePartnerId) {
          codex.activePartnerId = Object.keys(codex.owned)[0] || null;
        }
        Profile.saveProfile(this.storage, profile);
      }
      return imported;
    }

    drawQuestion(subject, now) {
      const enabledPacks = Profile.getEnabledPacks(this.storage, now);
      const customQuestions = Profile.getCustomQuestions(this.storage, null, now);
      const wrongQueue = Profile.getDueWrongPool(this.storage, subject, now);
      const q = Questions.pickQuestion(subject, {
        rng: this.rng,
        storage: this.storage,
        enabledPacks,
        customQuestions,
        wrongQueue,
        recentIds: this.recentQuestionIds,
        now
      });
      this.recentQuestionIds.push(q.id);
      if (this.recentQuestionIds.length > 40) this.recentQuestionIds.shift();
      return q;
    }

    getState(filterOpts, now) {
      this.syncFromLegacyIsland(now);
      const profile = Profile.loadProfile(this.storage, now);
      const codex = ensureCodex(profile);
      const opts = filterOpts || {};
      const ownedMap = codex.owned;

      const entries = Sprites.SPRITES.map(def => {
        const owned = ownedMap[def.id] || null;
        const stage = owned ? owned.stage : 1;
        const stageInfo = Sprites.getStageDisplay(def, stage);
        const power = owned ? Sprites.getSpritePower(def, owned) : def.basePower;
        const evo = owned ? Sprites.checkEvolutionEligibility(def, owned, profile) : { canEvolve: false, reason: '捕捉后可培养进化' };
        return {
          ...def,
          owned: Boolean(owned),
          ownedEntry: owned ? { ...owned } : null,
          displayName: stageInfo.name,
          displayEmoji: stageInfo.emoji,
          power,
          evo,
          isPartner: codex.activePartnerId === def.id
        };
      });

      const filtered = entries.filter(e => {
        if (opts.subject && opts.subject !== 'all' && e.subject !== opts.subject) return false;
        if (opts.rarity && opts.rarity !== 'all' && e.rarity !== opts.rarity) return false;
        if (opts.onlyOwned && !e.owned) return false;
        return true;
      });

      const ownedList = entries.filter(e => e.owned);
      const byRarity = { common: 0, rare: 0, epic: 0, legendary: 0 };
      const totalByRarity = { common: 0, rare: 0, epic: 0, legendary: 0 };
      for (const e of entries) {
        totalByRarity[e.rarity] += 1;
        if (e.owned) byRarity[e.rarity] += 1;
      }

      const activePartner = codex.activePartnerId ? entries.find(e => e.id === codex.activePartnerId) || null : null;
      const teamIds = Array.isArray(codex.teamIds) ? codex.teamIds.filter(id => Boolean(ownedMap[id])).slice(0, 3) : [];
      const squadEntries = teamIds.map(id => entries.find(e => e.id === id)).filter(Boolean);
      const squadSynergy = computeSquadSynergy(squadEntries);
      const totalAnswersNow = ['chinese', 'math', 'english', 'science']
        .reduce((sum, s) => sum + (Number(profile.stats?.[s]?.total) || 0), 0);
      const expeditions = (Array.isArray(codex.expeditions) ? codex.expeditions : []).map(ex => {
        const m = EXPEDITION_MISSIONS.find(x => x.id === ex.missionId) || EXPEDITION_MISSIONS[0];
        const progress = Math.max(0, totalAnswersNow - (Number(ex.startTotalAnswers) || 0));
        return {
          ...ex,
          mission: m,
          progress: Math.min(m.needAnswers, progress),
          ready: !ex.claimed && progress >= m.needAnswers
        };
      });

      return {
        totalCount: Sprites.SPRITES.length,
        ownedCount: ownedList.length,
        completionPct: Math.round((ownedList.length / Sprites.SPRITES.length) * 100),
        byRarity,
        totalByRarity,
        coins: profile.islandHome ? profile.islandHome.coins : 0,
        battlesWon: codex.battlesWon || 0,
        parentBattles: codex.parentBattles || 0,
        activePartner,
        teamIds,
        squadEntries,
        squadSynergy,
        expeditions,
        skillNodes: SPRITE_SKILL_NODES,
        evolutionBranches: EVOLUTION_BRANCHES,
        expeditionMissions: EXPEDITION_MISSIONS,
        entries: filtered,
        allEntries: entries,
        ownedList,
        encounter: this.activeEncounter,
        battle: this.activeBattle
      };
    }

    upgradeSpriteSkillNode(spriteId, nodeId, now) {
      const node = SPRITE_SKILL_NODES.find(n => n.id === nodeId);
      if (!node) return { ok: false, reason: '未知技能树节点' };
      const profile = Profile.loadProfile(this.storage, now);
      const codex = ensureCodex(profile);
      const owned = codex.owned[spriteId];
      if (!owned) return { ok: false, reason: '尚未拥有该精灵' };
      owned.skillNodes = owned.skillNodes || {};
      const cur = Math.max(0, Number(owned.skillNodes[nodeId]) || 0);
      if (cur >= node.maxLevel) return { ok: false, reason: `${node.name}已满级` };
      const cost = node.cost * (cur + 1);
      if ((profile.islandHome?.coins || 0) < cost) {
        return { ok: false, reason: `金币不足（需要 ${cost} 金币）` };
      }
      profile.islandHome.coins -= cost;
      owned.skillNodes[nodeId] = cur + 1;
      owned.skillLevel = Math.min(5, 1 + Object.values(owned.skillNodes).reduce((a, b) => a + Number(b || 0), 0));
      Profile.saveProfile(this.storage, profile);
      return { ok: true, level: cur + 1, cost, coins: profile.islandHome.coins };
    }

    chooseEvolutionBranch(spriteId, branchId, now) {
      const br = EVOLUTION_BRANCHES[branchId];
      if (!br) return { ok: false, reason: '未知进化分支' };
      const profile = Profile.loadProfile(this.storage, now);
      const codex = ensureCodex(profile);
      const owned = codex.owned[spriteId];
      if (!owned) return { ok: false, reason: '尚未拥有该精灵' };
      if (owned.stage < 2 && owned.level < 3) {
        return { ok: false, reason: '请先培养精灵到 Lv.3 或 2 阶再选择终极进化分支！' };
      }
      owned.branch = branchId;
      if (owned.stage < 3) owned.stage = 3;
      Profile.saveProfile(this.storage, profile);
      return { ok: true, branch: br, stage: owned.stage };
    }

    toggleSquadMember(spriteId, now) {
      const profile = Profile.loadProfile(this.storage, now);
      const codex = ensureCodex(profile);
      if (!codex.owned[spriteId]) return { ok: false, reason: '请先捕捉该精灵' };
      codex.teamIds = Array.isArray(codex.teamIds) ? codex.teamIds.filter(id => Boolean(codex.owned[id])) : [];
      const idx = codex.teamIds.indexOf(spriteId);
      if (idx >= 0) {
        codex.teamIds.splice(idx, 1);
      } else {
        if (codex.teamIds.length >= 3) codex.teamIds.shift();
        codex.teamIds.push(spriteId);
      }
      if (profile.openWorld) profile.openWorld.teamIds = codex.teamIds.slice();
      Profile.saveProfile(this.storage, profile);
      return { ok: true, teamIds: codex.teamIds.slice() };
    }

    dispatchExpedition(spriteId, missionId, now) {
      const mission = EXPEDITION_MISSIONS.find(m => m.id === missionId);
      if (!mission) return { ok: false, reason: '未知探索任务' };
      const profile = Profile.loadProfile(this.storage, now);
      const codex = ensureCodex(profile);
      if (!codex.owned[spriteId]) return { ok: false, reason: '请先拥有该精灵才能派遣探索' };
      codex.expeditions = Array.isArray(codex.expeditions) ? codex.expeditions : [];
      if (codex.expeditions.some(e => e.spriteId === spriteId && !e.claimed)) {
        return { ok: false, reason: '该精灵正在执行探索任务中！' };
      }
      const totalAnswersNow = ['chinese', 'math', 'english', 'science']
        .reduce((sum, s) => sum + (Number(profile.stats?.[s]?.total) || 0), 0);
      const expObj = {
        id: `exp-${Date.now()}-${++this.seq}`,
        spriteId,
        missionId: mission.id,
        startTotalAnswers: totalAnswersNow,
        startedAt: (now instanceof Date ? now : new Date()).getTime(),
        claimed: false
      };
      codex.expeditions.push(expObj);
      Profile.saveProfile(this.storage, profile);
      return { ok: true, expedition: expObj };
    }

    claimExpedition(expId, now) {
      const profile = Profile.loadProfile(this.storage, now);
      const codex = ensureCodex(profile);
      const ex = (codex.expeditions || []).find(e => e.id === expId);
      if (!ex) return { ok: false, reason: '未找到探索任务' };
      if (ex.claimed) return { ok: false, duplicate: true, reason: '该探索奖励已领取' };
      const mission = EXPEDITION_MISSIONS.find(m => m.id === ex.missionId) || EXPEDITION_MISSIONS[0];
      const totalAnswersNow = ['chinese', 'math', 'english', 'science']
        .reduce((sum, s) => sum + (Number(profile.stats?.[s]?.total) || 0), 0);
      const doneCount = Math.max(0, totalAnswersNow - (Number(ex.startTotalAnswers) || 0));
      if (doneCount < mission.needAnswers) {
        return { ok: false, reason: `还需在任意玩法完成 ${mission.needAnswers - doneCount} 次答题即可召回领奖！` };
      }
      ex.claimed = true;
      const spDef = Sprites.getSpriteById(ex.spriteId);
      const matchMult = spDef && spDef.subject === mission.subject ? 1.5 : 1;
      const coins = Math.round(mission.rewardCoins * matchMult);
      const expGain = Math.round(mission.rewardExp * matchMult);
      const owned = codex.owned[ex.spriteId];
      if (owned) {
        owned.exp = (owned.exp || 0) + expGain;
        owned.bond = Math.min(100, (owned.bond || 10) + 10);
        while (owned.exp >= owned.level * 40 && owned.level < 20) {
          owned.exp -= owned.level * 40;
          owned.level += 1;
        }
      }
      profile.islandHome.coins = (profile.islandHome.coins || 0) + coins;
      profile.islandHome.totalCoinsEarned = (profile.islandHome.totalCoinsEarned || 0) + coins;
      Profile.saveProfile(this.storage, profile);
      return { ok: true, coins, expGain, subjectBonus: matchMult > 1 };
    }

    startTrail() {
      this.trail = { pos:12, cleared:[], hp:100, focus:0, foe:null, message:'点相邻地块出发，找到四角的守卫。' };
      return this.trail;
    }

    walk(to) {
      const t = this.trail;
      if (!t || t.foe || !Number.isInteger(to) || to < 0 || to >= 25) return false;
      if (Math.abs(to%5-t.pos%5) + Math.abs(Math.floor(to/5)-Math.floor(t.pos/5)) !== 1) return false;
      t.pos = to;
      if (to === 12) {
        t.hp = 100;
        t.message = '回到营地，体力已恢复。';
      } else if (t.cleared.includes(to)) t.message = '安全小径';
      else {
        const subject = ['chinese','english','math','science'][to%4];
        if ([0,4,20,24].includes(to)) {
          const type = ['chinese','english','math','science'][[0,4,20,24].indexOf(to)];
          t.foe = { subject:type, hp:120, turn:0 };
          t.focus = 0;
          t.message = '守卫出现！草克水、水克火、火克电、电克草。';
        } else {
          this.startEncounter(subject);
          t.message = '发现野生精灵，在下方答题收服，或继续前进。';
        }
      }
      return true;
    }

    trailAction(id, action) {
      const t = this.trail;
      if (!t?.foe || !['hit','guard','burst'].includes(action)) return false;
      const team = this.getState().ownedList;
      const unit = team.find(x => x.id === id) || (!team.length && Sprites.SPRITES[0]);
      if (!unit || (action === 'burst' && t.focus < 2)) return false;
      const enemy = t.foe;
      const guard = action === 'guard';
      const mult = Sprites.getTypeEffectiveness(unit.subject, enemy.subject).multiplier;
      const damage = guard ? 0 : Math.round((unit.power || unit.basePower) * 0.52 * mult * (action === 'burst' ? 2.6 : 1));
      enemy.hp -= damage;
      t.focus = action === 'burst' ? 0 : Math.min(2,t.focus+1);
      const received = enemy.hp <= 0 || guard ? 0 : enemy.turn%3 === 1 ? 45 : 15;
      t.hp -= received;
      enemy.turn++;
      t.message = guard ? '格挡成功，积蓄能量。' : `造成 ${damage} 伤害，损失 ${received} 体力。`;
      if (enemy.hp <= 0) {
        t.cleared.push(t.pos);
        t.foe = null;
        t.message = t.cleared.length === 4 ? '四座守卫塔已点亮，远征成功！' : '已点亮守卫塔，回到营地可恢复体力。';
      } else if (t.hp <= 0) {
        t.foe = null;
        t.hp = 100;
        t.pos = 12;
        t.message = '撤回营地，下次试试格挡重击。';
      }
      return true;
    }

    startEncounter(subject, now, preferredSpriteId) {
      const profile = Profile.loadProfile(this.storage, now);
      const codex = ensureCodex(profile);
      const subjects = ['chinese', 'math', 'english', 'science'];
      const chosenSubject = subjects.includes(subject)
        ? subject
        : subjects[Math.floor(this.rng() * subjects.length)];

      let sprite = preferredSpriteId ? Sprites.getSpriteById(preferredSpriteId) : null;
      if (!sprite || sprite.subject !== chosenSubject) {
        const pool = Sprites.SPRITES.filter(s => s.subject === chosenSubject);
        // 优先出现未拥有的精灵，同时根据真实学科掌握度解锁高稀有度遭遇概率（无付费抽卡）
        const mastery = Sprites.getSubjectMasteryCount(profile, chosenSubject);
        const unowned = pool.filter(s => !codex.owned[s.id]);
        const candidates = unowned.length > 0 ? unowned : pool;
        const roll = this.rng();
        let targetRarity = 'common';
        if (mastery >= 8 && roll > 0.85) targetRarity = 'legendary';
        else if (mastery >= 4 && roll > 0.6) targetRarity = 'epic';
        else if (roll > 0.35) targetRarity = 'rare';
        const tierList = candidates.filter(s => s.rarity === targetRarity);
        const pickFrom = tierList.length > 0 ? tierList : candidates;
        sprite = pickFrom[Math.floor(this.rng() * pickFrom.length)] || pool[0];
      }

      const q = this.drawQuestion(sprite.subject, now);
      this.seq += 1;
      this.activeEncounter = {
        id: `enc-${Date.now()}-${this.seq}`,
        sprite,
        hitsNeeded: sprite.captureHits,
        hitsDone: 0,
        attempts: 0,
        captured: false,
        question: q,
        rewardId: `sprite-capture:${Date.now()}:${this.seq}:${q.id}`,
        resolvedQuestion: false
      };
      return { ok: true, encounter: this.activeEncounter };
    }

    submitCaptureAnswer(optionIndex, now) {
      const enc = this.activeEncounter;
      if (!enc || enc.captured) {
        return { ok: false, reason: '请先探索并遇见野生精灵！' };
      }
      if (enc.resolvedQuestion) {
        return { ok: false, duplicate: true, reason: '本题已结算，请继续下一题或重新探索！' };
      }
      const q = enc.question;
      enc.resolvedQuestion = true;
      enc.attempts += 1;
      const correct = optionIndex === q.answer;
      const profileRes = Profile.recordAnswer(this.storage, {
        question: q,
        isCorrect: correct,
        isFirstAttempt: true,
        rewardId: enc.rewardId,
        game: 'sprite-dex',
        now
      });

      if (!correct) {
        // 答错可换一题继续挑战，精灵不会惩罚性消失，鼓励儿童坚持思考
        const nextQ = this.drawQuestion(enc.sprite.subject, now);
        this.seq += 1;
        enc.question = nextQ;
        enc.rewardId = `sprite-capture:${Date.now()}:${this.seq}:${nextQ.id}`;
        enc.resolvedQuestion = false;
        return {
          ok: true,
          correct: false,
          captured: false,
          explain: q.explain,
          hitsDone: enc.hitsDone,
          hitsNeeded: enc.hitsNeeded,
          nextQuestion: nextQ
        };
      }

      enc.hitsDone += 1;
      if (enc.hitsDone < enc.hitsNeeded) {
        const nextQ = this.drawQuestion(enc.sprite.subject, now);
        this.seq += 1;
        enc.question = nextQ;
        enc.rewardId = `sprite-capture:${Date.now()}:${this.seq}:${nextQ.id}`;
        enc.resolvedQuestion = false;
        return {
          ok: true,
          correct: true,
          captured: false,
          explain: q.explain,
          hitsDone: enc.hitsDone,
          hitsNeeded: enc.hitsNeeded,
          nextQuestion: nextQ
        };
      }

      // 捕捉成功！写入图鉴并自动给经验
      enc.captured = true;
      const profile = Profile.loadProfile(this.storage, now);
      const codex = ensureCodex(profile);
      const sp = enc.sprite;
      const existing = codex.owned[sp.id];
      let isNew = false;
      if (!existing) {
        isNew = true;
        codex.owned[sp.id] = {
          id: sp.id,
          level: 1,
          exp: 20,
          stage: 1,
          skillLevel: 1,
          bond: 20,
          capturedAt: (now instanceof Date ? now : new Date()).getTime()
        };
        codex.captures = (codex.captures || 0) + 1;
        if (!codex.activePartnerId) codex.activePartnerId = sp.id;
      } else {
        existing.exp += 35;
        existing.bond = Math.min(100, (existing.bond || 20) + 10);
        while (existing.exp >= existing.level * 40 && existing.level < 20) {
          existing.exp -= existing.level * 40;
          existing.level += 1;
        }
      }

      // 首次捕捉幂等奖励
      const capRewardKey = `sprite-first-capture:${sp.id}`;
      let bonusCoins = 0;
      if (isNew && !profile.islandHome.claimedRewards[capRewardKey]) {
        profile.islandHome.claimedRewards[capRewardKey] = true;
        profile.islandHome.coins = (profile.islandHome.coins || 0) + sp.rewardCoins;
        profile.islandHome.totalCoinsEarned = (profile.islandHome.totalCoinsEarned || 0) + sp.rewardCoins;
        profile.growth.xp = (profile.growth.xp || 0) + sp.rewardXp;
        bonusCoins = sp.rewardCoins;
      }
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };

      return {
        ok: true,
        correct: true,
        captured: true,
        isNew,
        sprite: sp,
        ownedEntry: { ...codex.owned[sp.id] },
        bonusCoins,
        earnedCoins: (profileRes && profileRes.coinsEarned ? profileRes.coinsEarned : 0) + bonusCoins,
        explain: q.explain
      };
    }

    setPartner(spriteId, now) {
      const profile = Profile.loadProfile(this.storage, now);
      const codex = ensureCodex(profile);
      if (!codex.owned[spriteId]) {
        return { ok: false, reason: '请先答题捕捉这只精灵，再设为跟随伙伴！' };
      }
      codex.activePartnerId = spriteId;
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return { ok: true, activePartnerId: spriteId };
    }

    trainSkill(spriteId, now) {
      const def = Sprites.getSpriteById(spriteId);
      if (!def) return { ok: false, reason: '精灵不存在' };
      const profile = Profile.loadProfile(this.storage, now);
      const codex = ensureCodex(profile);
      const owned = codex.owned[spriteId];
      if (!owned) return { ok: false, reason: '尚未捕捉该精灵' };
      const cost = TRAIN_COST * owned.skillLevel;
      if ((profile.islandHome.coins || 0) < cost) {
        return { ok: false, reason: `培养技能需要 ${cost} 金币（当前 ${profile.islandHome.coins || 0} 金币），快去答题赚金币吧！` };
      }
      profile.islandHome.coins -= cost;
      owned.exp += 45;
      owned.bond = Math.min(100, (owned.bond || 20) + 12);
      if (owned.skillLevel < 5) owned.skillLevel += 1;
      let leveledUp = false;
      while (owned.exp >= owned.level * 40 && owned.level < 20) {
        owned.exp -= owned.level * 40;
        owned.level += 1;
        leveledUp = true;
      }
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return {
        ok: true,
        ownedEntry: { ...owned },
        leveledUp,
        coinsLeft: profile.islandHome.coins,
        power: Sprites.getSpritePower(def, owned)
      };
    }

    evolveSprite(spriteId, now) {
      const def = Sprites.getSpriteById(spriteId);
      if (!def) return { ok: false, reason: '精灵不存在' };
      const profile = Profile.loadProfile(this.storage, now);
      const codex = ensureCodex(profile);
      const owned = codex.owned[spriteId];
      if (!owned) return { ok: false, reason: '尚未捕捉该精灵' };
      const check = Sprites.checkEvolutionEligibility(def, owned, profile);
      if (!check.canEvolve) {
        return { ok: false, reason: check.reason, check };
      }
      owned.stage = check.nextStage;
      owned.bond = Math.min(100, (owned.bond || 20) + 20);
      profile.growth.xp = (profile.growth.xp || 0) + 40;
      const saved = Profile.saveProfile(this.storage, profile);
      if (!saved.ok) return { ok: false, reason: saved.error };
      return {
        ok: true,
        stage: owned.stage,
        newName: check.nextName,
        newEmoji: check.nextEmoji,
        power: Sprites.getSpritePower(def, owned)
      };
    }

    // 亲子精灵对战（孩子派出图鉴精灵 vs 家长选择精灵，结合答题 + 属性克制 + 技能能量）
    startParentChildBattle({ childSpriteId, parentSpriteId, mode = 'parent-child', now } = {}) {
      const profile = Profile.loadProfile(this.storage, now);
      const codex = ensureCodex(profile);
      const ownedIds = Object.keys(codex.owned);
      const cId = childSpriteId && codex.owned[childSpriteId]
        ? childSpriteId
        : (codex.activePartnerId || ownedIds[0] || 'sp-ch-01');
      const cDef = Sprites.getSpriteById(cId) || Sprites.SPRITES[0];
      const cOwned = codex.owned[cDef.id] || { id: cDef.id, level: 1, exp: 0, stage: 1, skillLevel: 1, bond: 20 };

      const pDef = (parentSpriteId && Sprites.getSpriteById(parentSpriteId))
        || Sprites.SPRITES.find(s => s.subject !== cDef.subject && s.rarity === 'rare')
        || Sprites.SPRITES[15];
      const pOwned = { id: pDef.id, level: Math.max(1, cOwned.level), exp: 0, stage: cOwned.stage, skillLevel: cOwned.skillLevel, bond: 30 };

      const cPower = Sprites.getSpritePower(cDef, cOwned);
      const pPower = Sprites.getSpritePower(pDef, pOwned);
      const cEff = Sprites.getTypeEffectiveness(cDef.subject, pDef.subject);
      const pEff = Sprites.getTypeEffectiveness(pDef.subject, cDef.subject);

      const q = this.drawQuestion(cDef.subject, now);
      this.seq += 1;
      this.activeBattle = {
        id: `bat-${Date.now()}-${this.seq}`,
        mode,
        turn: 'child',
        round: 1,
        status: 'fighting',
        winner: null,
        child: {
          sprite: cDef,
          owned: { ...cOwned },
          display: Sprites.getStageDisplay(cDef, cOwned.stage),
          maxHp: 100 + cOwned.level * 12,
          hp: 100 + cOwned.level * 12,
          energy: 0,
          power: cPower,
          effectiveness: cEff
        },
        parent: {
          sprite: pDef,
          owned: { ...pOwned },
          display: Sprites.getStageDisplay(pDef, pOwned.stage),
          maxHp: 100 + pOwned.level * 12,
          hp: 100 + pOwned.level * 12,
          energy: 0,
          power: pPower,
          effectiveness: pEff
        },
        question: q,
        rewardId: `sprite-battle:${Date.now()}:${this.seq}:${q.id}`,
        log: [
          `对战开始！孩子派出 ${Sprites.getStageDisplay(cDef, cOwned.stage).name}（${cEff.label}）迎战家长 ${Sprites.getStageDisplay(pDef, pOwned.stage).name}！`
        ]
      };
      return { ok: true, battle: this.activeBattle };
    }

    submitBattleAction(optionIndex, useSkill, now) {
      const b = this.activeBattle;
      if (!b || b.status !== 'fighting') {
        return { ok: false, reason: '当前没有进行中的精灵对战' };
      }
      const actorSide = b.turn;
      const actor = b[actorSide];
      const target = actorSide === 'child' ? b.parent : b.child;
      const q = b.question;
      const correct = optionIndex === q.answer;

      // 仅孩子回合同步到学习档案，避免家长答题污染孩子学情
      if (actorSide === 'child') {
        Profile.recordAnswer(this.storage, {
          question: q,
          isCorrect: correct,
          isFirstAttempt: true,
          rewardId: b.rewardId,
          game: 'sprite-dex',
          now
        });
      }

      let damage = 0;
      let skillUsed = false;
      if (correct) {
        actor.energy = Math.min(100, actor.energy + 40);
        let mult = actor.effectiveness.multiplier;
        if (useSkill && actor.energy >= 80) {
          actor.energy -= 80;
          mult *= 1.45;
          skillUsed = true;
        }
        damage = Math.max(14, Math.round((actor.power * 0.48) * mult));
        target.hp = Math.max(0, target.hp - damage);
        b.log.unshift(
          `${actorSide === 'child' ? '孩子' : '家长'}答对！${actor.display.name}${skillUsed ? `释放绝招【${actor.sprite.skillName}】` : '发起攻击'}，造成 ${damage} 点伤害（${actor.effectiveness.label}）！`
        );
      } else {
        b.log.unshift(`${actorSide === 'child' ? '孩子' : '家长'}答错啦，本回合攻击落空！（解析：${q.explain}）`);
      }
      b.log = b.log.slice(0, 8);

      if (target.hp <= 0) {
        b.status = 'ended';
        b.winner = actorSide;
        const profile = Profile.loadProfile(this.storage, now);
        const codex = ensureCodex(profile);
        codex.parentBattles = (codex.parentBattles || 0) + 1;
        if (actorSide === 'child') {
          codex.battlesWon = (codex.battlesWon || 0) + 1;
          const owned = codex.owned[b.child.sprite.id];
          if (owned) {
            owned.exp += 35;
            while (owned.exp >= owned.level * 40 && owned.level < 20) {
              owned.exp -= owned.level * 40;
              owned.level += 1;
            }
          }
          profile.islandHome.coins = (profile.islandHome.coins || 0) + 20;
          profile.islandHome.totalCoinsEarned = (profile.islandHome.totalCoinsEarned || 0) + 20;
        }
        Profile.saveProfile(this.storage, profile);
        return { ok: true, correct, damage, skillUsed, winner: b.winner, explain: q.explain, battle: b };
      }

      // 切换回合
      b.turn = actorSide === 'child' ? 'parent' : 'child';
      if (b.turn === 'child') b.round += 1;
      const nextSubj = b[b.turn].sprite.subject;
      const nextQ = this.drawQuestion(nextSubj, now);
      this.seq += 1;
      b.question = nextQ;
      b.rewardId = `sprite-battle:${Date.now()}:${this.seq}:${nextQ.id}`;
      return { ok: true, correct, damage, skillUsed, winner: null, explain: q.explain, battle: b };
    }
  }

  return {
    SpriteDexEngine,
    TRAIN_COST,
    SPRITE_SKILL_NODES,
    EVOLUTION_BRANCHES,
    EXPEDITION_MISSIONS,
    computeSquadSynergy
  };
});
