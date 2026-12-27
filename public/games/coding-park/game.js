/* PlayLearn V5.3 · 少儿编程乐园引擎（积木编程 / 六阶段机器人闯关 / 逐步执行 / 块高亮 / 严格有界防死循环） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Profile);
  } else {
    const api = factory(root.PlayLearnProfile);
    root.CodingParkEngine = api.CodingParkEngine;
    root.CodingParkData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
  const SAVE_KEY = 'playlearn-coding-park-v1';
  const MAX_STEPS = 120;
  const MAX_CALL_DEPTH = 12;

  // dir: 0=右(+x), 1=下(+y), 2=左(-x), 3=上(-y)
  const DIRS = [
    { dx: 1, dy: 0, label: '东(右)' },
    { dx: 0, dy: 1, label: '南(下)' },
    { dx: -1, dy: 0, label: '西(左)' },
    { dx: 0, dy: -1, label: '北(上)' }
  ];

  const BLOCK_CATALOG = [
    { type: 'move', label: '向前走 1 步', icon: '⬆️', color: '#ffce53', category: 'action' },
    { type: 'turn_left', label: '向左转 90°', icon: '↩️', color: '#a5d8ff', category: 'action' },
    { type: 'turn_right', label: '向右转 90°', icon: '↪️', color: '#a5d8ff', category: 'action' },
    { type: 'jump', label: '跳跃跨过障碍', icon: '🦘', color: '#7fe4cd', category: 'action' },
    { type: 'repeat', label: '重复执行 N 次', icon: '🔁', color: '#cfc4f7', category: 'control', hasCount: true, defaultCount: 3, hasBody: true },
    { type: 'if_obstacle_jump', label: '如果前方有障碍→跳跃，否则前进', icon: '🔀', color: '#9ee8d6', category: 'condition' },
    { type: 'if_obstacle_turn_right', label: '如果前方有障碍→右转，否则前进', icon: '🧭', color: '#9ee8d6', category: 'condition' },
    { type: 'charge_energy', label: '变量 energy + 1（充能）', icon: '🔋', color: '#ffd6a5', category: 'variable' },
    { type: 'open_gate', label: '如果 energy ≥ 2 → 开启能量门并前进', icon: '🚪', color: '#ffb5a7', category: 'variable' },
    { type: 'call_skill', label: '调用函数技能 Skill A()', icon: '⚡', color: '#d7c9ff', category: 'function' }
  ];

  const STAGES = [
    {
      id: 'stage-1-seq',
      index: 1,
      concept: '顺序走迷宫',
      title: '第 1 关 · 顺序走迷宫',
      desc: '按顺序拼接前进和转向积木，指挥小智机器人抵达终点旗帜！',
      hint: '先向前走 3 步，向右转，再向前走 2 步！',
      cols: 6,
      rows: 5,
      start: { x: 1, y: 1, dir: 0 },
      goal: { x: 4, y: 3 },
      walls: ['2,2', '3,2', '1,3', '2,3'],
      obstacles: [],
      gems: [],
      batteries: [],
      gates: [],
      allowedBlocks: ['move', 'turn_left', 'turn_right'],
      parBlocks: 6,
      parSteps: 6,
      rewardCoins: 20,
      rewardXp: 30,
      starterHintProgram: [
        { id: 'b1', type: 'move' },
        { id: 'b2', type: 'move' },
        { id: 'b3', type: 'move' },
        { id: 'b4', type: 'turn_right' },
        { id: 'b5', type: 'move' },
        { id: 'b6', type: 'move' }
      ]
    },
    {
      id: 'stage-2-loop',
      index: 2,
      concept: '循环采宝石',
      title: '第 2 关 · 循环采宝石',
      desc: '用「重复执行」积木把 4 颗宝石全部采完并到达终点，体会循环的威力！',
      hint: '放一个「重复 4 次」积木，里面放「向前走 1 步」，再接终点步骤！',
      cols: 7,
      rows: 4,
      start: { x: 0, y: 1, dir: 0 },
      goal: { x: 5, y: 1 },
      walls: ['0,0', '1,0', '2,0', '3,0', '4,0', '5,0', '6,0', '0,3', '1,3', '2,3', '3,3', '4,3', '5,3', '6,3'],
      obstacles: [],
      gems: ['1,1', '2,1', '3,1', '4,1'],
      batteries: [],
      gates: [],
      allowedBlocks: ['move', 'turn_left', 'turn_right', 'repeat'],
      parBlocks: 2,
      parSteps: 6,
      rewardCoins: 25,
      rewardXp: 35,
      starterHintProgram: [
        { id: 'b1', type: 'repeat', count: 5, body: [{ id: 'b1a', type: 'move' }] }
      ]
    },
    {
      id: 'stage-3-cond',
      index: 3,
      concept: '条件避障',
      title: '第 3 关 · 条件避障',
      desc: '前方会出现路障！使用「如果前方有障碍→跳跃，否则前进」配合循环自动跨栏！',
      hint: '重复 4 次「如果前方有障碍→跳跃，否则前进」就能轻松跨过两个路障直达终点！',
      cols: 7,
      rows: 4,
      start: { x: 0, y: 2, dir: 0 },
      goal: { x: 6, y: 2 },
      walls: [],
      obstacles: ['2,2', '4,2'],
      gems: ['3,2'],
      batteries: [],
      gates: [],
      allowedBlocks: ['move', 'jump', 'repeat', 'if_obstacle_jump', 'if_obstacle_turn_right'],
      parBlocks: 2,
      parSteps: 6,
      rewardCoins: 30,
      rewardXp: 40,
      starterHintProgram: [
        { id: 'b1', type: 'repeat', count: 4, body: [{ id: 'b1a', type: 'if_obstacle_jump' }] }
      ]
    },
    {
      id: 'stage-4-var',
      index: 4,
      concept: '变量能量',
      title: '第 4 关 · 变量能量',
      desc: '踩上电池格并执行「变量 energy + 1」收集至少 2 点能量，再开启能量门通关！',
      hint: '前进到电池充能两次（energy=2），再走到门前使用「如果 energy ≥ 2 → 开启能量门并前进」。',
      cols: 7,
      rows: 4,
      start: { x: 0, y: 1, dir: 0 },
      goal: { x: 5, y: 1 },
      walls: ['4,0', '4,2', '4,3'],
      obstacles: [],
      gems: [],
      batteries: ['1,1', '2,1'],
      gates: ['4,1'],
      allowedBlocks: ['move', 'charge_energy', 'open_gate', 'repeat'],
      parBlocks: 7,
      parSteps: 8,
      rewardCoins: 35,
      rewardXp: 45,
      starterHintProgram: [
        { id: 'b1', type: 'move' },
        { id: 'b2', type: 'charge_energy' },
        { id: 'b3', type: 'move' },
        { id: 'b4', type: 'charge_energy' },
        { id: 'b5', type: 'move' },
        { id: 'b6', type: 'open_gate' },
        { id: 'b7', type: 'move' }
      ]
    },
    {
      id: 'stage-5-func',
      index: 5,
      concept: '函数技能',
      title: '第 5 关 · 函数技能',
      desc: '在右侧定义可复用的「函数技能 Skill A()」（例如走两步右转），主程序反复调用它绕过三段回廊！',
      hint: '在 Skill A() 中放入「前进、前进、右转」，主程序里放「重复 3 次 → 调用 Skill A()」！',
      cols: 6,
      rows: 5,
      start: { x: 1, y: 1, dir: 0 },
      goal: { x: 1, y: 3 },
      walls: ['2,2'],
      obstacles: [],
      gems: ['3,1', '3,3'],
      batteries: [],
      gates: [],
      allowedBlocks: ['move', 'turn_left', 'turn_right', 'repeat', 'call_skill'],
      usesSkill: true,
      parBlocks: 5,
      parSteps: 10,
      rewardCoins: 40,
      rewardXp: 55,
      starterHintSkill: [
        { id: 's1', type: 'move' },
        { id: 's2', type: 'move' },
        { id: 's3', type: 'turn_right' }
      ],
      starterHintProgram: [
        { id: 'b1', type: 'repeat', count: 3, body: [{ id: 'b1a', type: 'call_skill' }] }
      ]
    },
    {
      id: 'stage-6-shortest',
      index: 6,
      concept: '最短路径',
      title: '第 6 关 · 最短路径挑战',
      desc: '迷宫有多条路线！找出步数最少（≤ 7 步）且收齐宝石的最优路线拿满 3 颗星！',
      hint: '抄中路跨过 (3,2) 路障直取宝石与终点，仅需 6 步！',
      cols: 7,
      rows: 5,
      start: { x: 0, y: 2, dir: 0 },
      goal: { x: 6, y: 2 },
      walls: ['2,1', '4,1', '2,3', '4,3'],
      obstacles: ['3,2'],
      gems: ['2,2', '4,2'],
      batteries: [],
      gates: [],
      allowedBlocks: ['move', 'turn_left', 'turn_right', 'jump', 'repeat', 'if_obstacle_jump', 'call_skill'],
      usesSkill: true,
      parBlocks: 4,
      parSteps: 7,
      rewardCoins: 50,
      rewardXp: 70,
      starterHintProgram: [
        { id: 'b1', type: 'move' },
        { id: 'b2', type: 'move' },
        { id: 'b3', type: 'jump' },
        { id: 'b4', type: 'move' },
        { id: 'b5', type: 'move' }
      ]
    }
  ];

  function createEmptySave() {
    return {
      version: 1,
      clearedStages: {},
      totalRuns: 0,
      totalStars: 0
    };
  }

  function countBlocks(list) {
    let total = 0;
    for (const b of (list || [])) {
      total += 1;
      if (b && Array.isArray(b.body)) total += countBlocks(b.body);
    }
    return total;
  }

  function simulateProgram(stage, mainBlocks, skillBlocks) {
    const wallSet = new Set(stage.walls || []);
    const obstacleSet = new Set(stage.obstacles || []);
    const gemSet = new Set(stage.gems || []);
    const batterySet = new Set(stage.batteries || []);
    const gateSet = new Set(stage.gates || []);

    const collectedGems = new Set();
    const usedBatteries = new Set();
    const openedGates = new Set();

    let x = stage.start.x;
    let y = stage.start.y;
    let dir = stage.start.dir;
    let energy = 0;
    let stepsExecuted = 0;
    let error = null;

    const trace = [{
      step: 0,
      blockId: null,
      action: 'start',
      x, y, dir, energy,
      gems: 0,
      totalGems: gemSet.size,
      openedGates: [],
      msg: '小智机器人准备出发！'
    }];

    function inBounds(nx, ny) {
      return nx >= 0 && nx < stage.cols && ny >= 0 && ny < stage.rows;
    }

    function isBlocked(nx, ny) {
      const k = `${nx},${ny}`;
      if (!inBounds(nx, ny)) return 'out_of_bounds';
      if (wallSet.has(k)) return 'wall';
      if (obstacleSet.has(k)) return 'obstacle';
      if (gateSet.has(k) && !openedGates.has(k)) return 'gate';
      return null;
    }

    function pushStep(blockId, action, msg) {
      stepsExecuted += 1;
      const k = `${x},${y}`;
      if (gemSet.has(k) && !collectedGems.has(k)) {
        collectedGems.add(k);
        msg += ' 💎 拾取宝石！';
      }
      trace.push({
        step: stepsExecuted,
        blockId,
        action,
        x, y, dir, energy,
        gems: collectedGems.size,
        totalGems: gemSet.size,
        openedGates: Array.from(openedGates),
        msg
      });
    }

    function executeList(blocks, callDepth) {
      if (callDepth > MAX_CALL_DEPTH) {
        error = `函数调用层数超过上限 (${MAX_CALL_DEPTH})，已安全中止防死循环！`;
        return;
      }
      for (const b of (blocks || [])) {
        if (error) return;
        if (stepsExecuted >= MAX_STEPS) {
          error = `运行步数达到安全上限 (${MAX_STEPS} 步)，请检查是否出现多余循环！`;
          return;
        }
        if (!b || !b.type) continue;

        const d = DIRS[dir];
        const nx = x + d.dx;
        const ny = y + d.dy;

        if (b.type === 'repeat') {
          const count = Math.max(1, Math.min(20, Math.floor(Number(b.count) || 2)));
          for (let i = 0; i < count; i++) {
            executeList(b.body || [], callDepth);
            if (error) return;
          }
          continue;
        }

        if (b.type === 'call_skill') {
          executeList(skillBlocks || [], callDepth + 1);
          continue;
        }

        if (b.type === 'turn_left') {
          dir = (dir + 3) % 4;
          pushStep(b.id, 'turn_left', `向左转，面向 ${DIRS[dir].label}`);
          continue;
        }

        if (b.type === 'turn_right') {
          dir = (dir + 1) % 4;
          pushStep(b.id, 'turn_right', `向右转，面向 ${DIRS[dir].label}`);
          continue;
        }

        if (b.type === 'move') {
          const blockReason = isBlocked(nx, ny);
          if (blockReason) {
            error = blockReason === 'out_of_bounds' ? '撞到地图边界啦！需要转向哦。'
              : blockReason === 'wall' ? '前方是墙壁，无法前进！'
                : blockReason === 'obstacle' ? '前方有路障，请用「跳跃」或「条件避障」跨过去！'
                  : '前方能量门紧闭，需要先收集 energy ≥ 2 再开启！';
            pushStep(b.id, 'error', error);
            return;
          }
          x = nx; y = ny;
          pushStep(b.id, 'move', `前进至 (${x}, ${y})`);
          continue;
        }

        if (b.type === 'jump') {
          const jx = x + d.dx * 2;
          const jy = y + d.dy * 2;
          const landReason = isBlocked(jx, jy);
          if (landReason) {
            error = '跳跃落点被挡住或超出边界，请调整位置！';
            pushStep(b.id, 'error', error);
            return;
          }
          x = jx; y = jy;
          pushStep(b.id, 'jump', `帅气起跳，落到 (${x}, ${y})！`);
          continue;
        }

        if (b.type === 'if_obstacle_jump') {
          const aheadKey = `${nx},${ny}`;
          if (obstacleSet.has(aheadKey)) {
            const jx = x + d.dx * 2;
            const jy = y + d.dy * 2;
            if (isBlocked(jx, jy)) {
              error = '条件触发跳跃，但落点不可达！';
              pushStep(b.id, 'error', error);
              return;
            }
            x = jx; y = jy;
            pushStep(b.id, 'if_jump', `检测到障碍 → 自动跳跃至 (${x}, ${y})！`);
          } else {
            const reason = isBlocked(nx, ny);
            if (reason) {
              error = '前方非路障但被阻挡，无法前进！';
              pushStep(b.id, 'error', error);
              return;
            }
            x = nx; y = ny;
            pushStep(b.id, 'if_move', `前方畅通 → 前进至 (${x}, ${y})`);
          }
          continue;
        }

        if (b.type === 'if_obstacle_turn_right') {
          const aheadReason = isBlocked(nx, ny);
          if (aheadReason) {
            dir = (dir + 1) % 4;
            pushStep(b.id, 'if_turn', `检测到阻挡 → 自动向右转 (${DIRS[dir].label})`);
          } else {
            x = nx; y = ny;
            pushStep(b.id, 'if_move', `前方畅通 → 前进至 (${x}, ${y})`);
          }
          continue;
        }

        if (b.type === 'charge_energy') {
          const curKey = `${x},${y}`;
          if (batterySet.has(curKey) && !usedBatteries.has(curKey)) {
            usedBatteries.add(curKey);
            energy += 1;
            pushStep(b.id, 'charge', `🔋 充能成功！变量 energy = ${energy}`);
          } else {
            pushStep(b.id, 'charge_noop', `当前位置没有未充能电池，energy 保持 ${energy}`);
          }
          continue;
        }

        if (b.type === 'open_gate') {
          const aheadKey = `${nx},${ny}`;
          if (!gateSet.has(aheadKey)) {
            error = '前方不是能量门，请先走到能量门前！';
            pushStep(b.id, 'error', error);
            return;
          }
          if (energy < 2) {
            error = `能量不足！当前 energy=${energy}，需要 ≥ 2 才能开启能量门！`;
            pushStep(b.id, 'error', error);
            return;
          }
          openedGates.add(aheadKey);
          x = nx; y = ny;
          pushStep(b.id, 'open_gate', `🚪 energy=${energy} 达标，能量门已开启并穿过！`);
        }
      }
    }

    executeList(mainBlocks, 0);

    const reachedGoal = !error && x === stage.goal.x && y === stage.goal.y;
    const allGems = collectedGems.size >= gemSet.size;
    let success = false;
    let failReason = error;
    if (!failReason) {
      if (!reachedGoal) failReason = `程序执行完毕，小智停在 (${x},${y})，还未到达终点 (${stage.goal.x},${stage.goal.y})！`;
      else if (!allGems) failReason = `到达了终点，但还有 ${gemSet.size - collectedGems.size} 颗宝石未收集！`;
      else success = true;
    }

    const totalBlocksUsed = countBlocks(mainBlocks) + countBlocks(skillBlocks);
    let stars = 0;
    if (success) {
      stars = 1;
      if (stepsExecuted <= stage.parSteps + 2) stars = 2;
      if (stepsExecuted <= stage.parSteps && totalBlocksUsed <= stage.parBlocks + 1) stars = 3;
    }

    return {
      success,
      stars,
      stepsExecuted,
      totalBlocksUsed,
      finalPos: { x, y, dir },
      energy,
      gemsCollected: collectedGems.size,
      totalGems: gemSet.size,
      failReason,
      trace
    };
  }

  class CodingParkEngine {
    constructor(storage) {
      this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      this.saveData = this.load();
    }

    getScopedKey() {
      return Profile.getScopedStorageKey(this.storage, SAVE_KEY);
    }

    load() {
      if (!this.storage || typeof this.storage.getItem !== 'function') return createEmptySave();
      try {
        const raw = JSON.parse(this.storage.getItem(this.getScopedKey()) || 'null');
        if (!raw || typeof raw !== 'object') return createEmptySave();
        const cleared = raw.clearedStages && typeof raw.clearedStages === 'object' ? Object.assign({}, raw.clearedStages) : {};
        return {
          version: 1,
          clearedStages: cleared,
          totalRuns: Number(raw.totalRuns) || 0,
          totalStars: Object.values(cleared).reduce((s, v) => s + (Number(v && v.stars) || 0), 0)
        };
      } catch (_) {
        return createEmptySave();
      }
    }

    save() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return false;
      try {
        this.storage.setItem(this.getScopedKey(), JSON.stringify(this.saveData));
        return true;
      } catch (_) {
        return false;
      }
    }

    getStage(stageId) {
      return STAGES.find(s => s.id === stageId) || STAGES[0];
    }

    runStage(stageId, mainBlocks, skillBlocks) {
      const stage = this.getStage(stageId);
      const sim = simulateProgram(stage, mainBlocks, skillBlocks);
      this.saveData.totalRuns += 1;

      let reward = null;
      if (sim.success) {
        const prev = this.saveData.clearedStages[stage.id];
        this.saveData.clearedStages[stage.id] = {
          stars: Math.max(prev ? (prev.stars || 1) : 0, sim.stars),
          bestSteps: prev ? Math.min(prev.bestSteps || 999, sim.stepsExecuted) : sim.stepsExecuted,
          clearedAt: Date.now()
        };
        this.saveData.totalStars = Object.values(this.saveData.clearedStages).reduce((s, v) => s + (Number(v.stars) || 0), 0);

        reward = Profile.grantRewardOnce(this.storage, `coding-stage:${stage.id}`, {
          coins: stage.rewardCoins,
          xp: stage.rewardXp,
          stars: 1
        });
        Profile.recordAnswer(this.storage, {
          game: 'coding-park',
          question: {
            id: `coding-${stage.id}`,
            subject: 'science',
            tag: `编程·${stage.concept}`,
            prompt: stage.title,
            options: ['通关', '未通关'],
            answer: 0
          },
          isCorrect: true,
          isFirstAttempt: true
        });
      }

      this.save();
      return Object.assign({}, sim, { stage, reward });
    }
  }

  return {
    SAVE_KEY,
    MAX_STEPS,
    MAX_CALL_DEPTH,
    BLOCK_CATALOG,
    STAGES,
    simulateProgram,
    CodingParkEngine
  };
});
