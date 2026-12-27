/* PlayLearn V5.1 · 原创立体方块沙盒创造模式引擎（真实 3D 投影 / 放置拆除旋转 / 数学答题获材料 / 面积体积空间任务 / 多作品保存） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const Questions = require('../../shared/questions.js');
    module.exports = factory(Profile, Questions);
  } else {
    const api = factory(root.PlayLearnProfile, root.PlayLearnQuestions);
    root.VoxelSandboxEngine = api.VoxelSandboxEngine;
    root.VoxelSandboxData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Questions) {
  const SAVE_KEY = 'playlearn-voxel-sandbox-v1';
  const GRID_SIZE = 12;
  const MAX_HEIGHT = 8;

  const MATERIALS = [
    { id: 'wood', name: '木材', icon: '🪵', top: '#f0bc74', left: '#d49547', right: '#b2742f', alpha: 1, starter: 20 },
    { id: 'stone', name: '石材', icon: '🪨', top: '#c4cdd9', left: '#9da9ba', right: '#7d8a9d', alpha: 1, starter: 20 },
    { id: 'glass', name: '玻璃', icon: '🪟', top: '#d8f6ff', left: '#9de5ff', right: '#6dcdf5', alpha: 0.72, starter: 12 },
    { id: 'grass', name: '花草', icon: '🌸', top: '#6bd97d', left: '#9f7048', right: '#7d5332', alpha: 1, starter: 18 },
    { id: 'water', name: '水流', icon: '💧', top: '#68c8ff', left: '#3ca3e8', right: '#2982c2', alpha: 0.82, starter: 12 },
    { id: 'brick', name: '红砖', icon: '🧱', top: '#f0826c', left: '#d95c45', right: '#b5442f', alpha: 1, starter: 16 },
    { id: 'roof', name: '橙瓦', icon: '🏠', top: '#ff9f43', left: '#e67e22', right: '#c46312', alpha: 1, starter: 12 },
    { id: 'lantern', name: '灯笼', icon: '🏮', top: '#ffe47a', left: '#ffbe3b', right: '#e09619', alpha: 0.96, starter: 6 },
    { id: 'leaves', name: '树叶', icon: '🌿', top: '#4fc46e', left: '#38a156', right: '#288042', alpha: 0.94, starter: 12 }
  ];

  const MATERIAL_MAP = Object.fromEntries(MATERIALS.map(m => [m.id, m]));

  const SPATIAL_TASKS = [
    {
      id: 'area-garden',
      title: '🌸 面积任务：12 格空中花园',
      desc: '在地面（高度 0 层）铺设至少 12 块「花草」方块，体会平面面积 = 长 × 宽！',
      rewardCoins: 20,
      rewardXp: 25,
      check(metrics) {
        return {
          done: metrics.groundGrassArea >= 12,
          progress: `花草占地 ${metrics.groundGrassArea}/12 格`
        };
      }
    },
    {
      id: 'volume-house',
      title: '📦 体积任务：18 立方稳固基座',
      desc: '用木材/石材/红砖搭出至少 18 块实心方块，且长 ≥ 3、宽 ≥ 3、高 ≥ 2（体会体积 = 长×宽×高）。',
      rewardCoins: 28,
      rewardXp: 35,
      check(metrics) {
        const ok = metrics.solidCount >= 18 && metrics.spanX >= 3 && metrics.spanZ >= 3 && metrics.maxHeight >= 2;
        return {
          done: ok,
          progress: `实心 ${metrics.solidCount}/18 · 尺寸 ${metrics.spanX}×${metrics.spanZ}×${metrics.maxHeight}`
        };
      }
    },
    {
      id: 'water-bridge',
      title: '🌉 空间结构：跨水小桥',
      desc: '放置至少 4 格「水流」，并在水流上方（高度 ≥ 1 层）架起至少 3 格桥面方块！',
      rewardCoins: 30,
      rewardXp: 40,
      check(metrics) {
        const ok = metrics.waterCount >= 4 && metrics.bridgeBlocksOverWater >= 3;
        return {
          done: ok,
          progress: `水流 ${metrics.waterCount}/4 · 桥面 ${metrics.bridgeBlocksOverWater}/3`
        };
      }
    },
    {
      id: 'glass-lighthouse',
      title: '🗼 高度挑战：透光玻璃灯塔',
      desc: '建造高度达到 4 层（y ≥ 3）的建筑，包含至少 2 块「玻璃」和 1 盏「灯笼」！',
      rewardCoins: 35,
      rewardXp: 45,
      check(metrics) {
        const ok = metrics.maxHeight >= 4 && (metrics.byType.glass || 0) >= 2 && (metrics.byType.lantern || 0) >= 1;
        return {
          done: ok,
          progress: `高度 ${metrics.maxHeight}/4 · 玻璃 ${metrics.byType.glass || 0}/2 · 灯笼 ${metrics.byType.lantern || 0}/1`
        };
      }
    },
    {
      id: 'symmetry-arch',
      title: '🏛️ 对称结构：立体拱门',
      desc: '搭出两根至少 2 格高的立柱（中间留空）并在上方用横梁连接，形成立体通道！',
      rewardCoins: 35,
      rewardXp: 50,
      check(metrics) {
        return {
          done: metrics.hasArch,
          progress: metrics.hasArch ? '已检测出立体拱门结构！' : '搭两根柱子 + 顶部横梁（下方留空）'
        };
      }
    },
    {
      id: 'dream-villa',
      title: '🏡 综合创意：立体花园洋房',
      desc: '总方块 ≥ 24、高度 ≥ 3，且同时包含木材/石材、玻璃、橙瓦与花草或水流。',
      rewardCoins: 50,
      rewardXp: 65,
      check(metrics) {
        const hasWall = ((metrics.byType.wood || 0) + (metrics.byType.stone || 0) + (metrics.byType.brick || 0)) >= 10;
        const hasGlass = (metrics.byType.glass || 0) >= 2;
        const hasRoof = (metrics.byType.roof || 0) >= 3;
        const hasNature = ((metrics.byType.grass || 0) + (metrics.byType.water || 0) + (metrics.byType.leaves || 0)) >= 3;
        const ok = metrics.totalBlocks >= 24 && metrics.maxHeight >= 3 && hasWall && hasGlass && hasRoof && hasNature;
        return {
          done: ok,
          progress: `总计 ${metrics.totalBlocks}/24 · 高度 ${metrics.maxHeight}/3 · 屋顶 ${metrics.byType.roof || 0}/3`
        };
      }
    }
  ];

  function createStarterInventory() {
    const inv = {};
    for (const m of MATERIALS) inv[m.id] = m.starter;
    return inv;
  }

  function createStarterBlocks() {
    const blocks = {};
    // 温馨初始示范小庭院（3x3 花草 + 1 块木屋基座 + 水流，让孩子一打开就能看到立体方块）
    for (let x = 4; x <= 6; x++) {
      for (let z = 4; z <= 6; z++) {
        blocks[`${x},0,${z}`] = { type: 'grass', rot: 0 };
      }
    }
    blocks['5,1,5'] = { type: 'wood', rot: 0 };
    blocks['5,2,5'] = { type: 'glass', rot: 0 };
    blocks['5,3,5'] = { type: 'roof', rot: 0 };
    blocks['7,0,5'] = { type: 'water', rot: 0 };
    return blocks;
  }

  function createEmptySave() {
    return {
      version: 1,
      inventory: createStarterInventory(),
      activeWorkId: 'work-starter',
      works: [
        {
          id: 'work-starter',
          name: '我的第一座立体小屋',
          updatedAt: Date.now(),
          blocks: createStarterBlocks()
        }
      ],
      completedTasks: {},
      mathAnswered: 0,
      mathCorrect: 0,
      totalPlaced: 0
    };
  }

  function keyOf(x, y, z) {
    return `${x},${y},${z}`;
  }

  function parseKey(k) {
    const parts = String(k).split(',').map(Number);
    if (parts.length !== 3 || parts.some(n => !Number.isInteger(n))) return null;
    return { x: parts[0], y: parts[1], z: parts[2] };
  }

  function computeMetrics(blocks) {
    const byType = {};
    const footprint = new Set();
    let totalBlocks = 0;
    let groundGrassArea = 0;
    let solidCount = 0;
    let waterCount = 0;
    let minX = Infinity, maxX = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    let maxY = -1;
    const solidTypes = new Set(['wood', 'stone', 'brick', 'roof']);
    const waterColumns = new Set();

    for (const [k, b] of Object.entries(blocks || {})) {
      const p = parseKey(k);
      if (!p || !b || !MATERIAL_MAP[b.type]) continue;
      totalBlocks += 1;
      byType[b.type] = (byType[b.type] || 0) + 1;
      footprint.add(`${p.x},${p.z}`);
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
      if (p.y > maxY) maxY = p.y;
      if (p.y === 0 && b.type === 'grass') groundGrassArea += 1;
      if (solidTypes.has(b.type)) solidCount += 1;
      if (b.type === 'water') {
        waterCount += 1;
        waterColumns.add(`${p.x},${p.z}`);
      }
    }

    let bridgeBlocksOverWater = 0;
    let hasArch = false;
    for (const [k, b] of Object.entries(blocks || {})) {
      const p = parseKey(k);
      if (!p || !b) continue;
      if (p.y >= 1 && b.type !== 'water' && waterColumns.has(`${p.x},${p.z}`)) {
        bridgeBlocksOverWater += 1;
      }
      // 检测拱门：某高处方块下方为空，且在 X 或 Z 方向两侧各有一根落到 y=0 的立柱
      if (!hasArch && p.y >= 2 && !blocks[keyOf(p.x, p.y - 1, p.z)]) {
        const pillarAt = (px, pz) => {
          for (let yy = 0; yy <= p.y; yy++) {
            if (!blocks[keyOf(px, yy, pz)]) return false;
          }
          return true;
        };
        if ((pillarAt(p.x - 1, p.z) && pillarAt(p.x + 1, p.z)) ||
            (pillarAt(p.x, p.z - 1) && pillarAt(p.x, p.z + 1))) {
          hasArch = true;
        }
      }
    }

    const spanX = totalBlocks > 0 ? (maxX - minX + 1) : 0;
    const spanZ = totalBlocks > 0 ? (maxZ - minZ + 1) : 0;
    const maxHeight = totalBlocks > 0 ? (maxY + 1) : 0;

    return {
      totalBlocks,
      footprintArea: footprint.size,
      groundGrassArea,
      solidCount,
      waterCount,
      bridgeBlocksOverWater,
      spanX,
      spanZ,
      maxHeight,
      boundingVolume: spanX * spanZ * maxHeight,
      hasArch,
      byType
    };
  }

  // 真实 3D 透视投影（支持轨道旋转 yaw/pitch、缩放 zoom、自由漫游中心 cx/cy/cz）
  function project3D(x, y, z, cam, width, height) {
    const dx = x - (cam.cx ?? GRID_SIZE / 2);
    const dy = y - (cam.cy ?? 1.2);
    const dz = z - (cam.cz ?? GRID_SIZE / 2);

    const cosY = Math.cos(cam.yaw);
    const sinY = Math.sin(cam.yaw);
    const rx = dx * cosY - dz * sinY;
    const rz1 = dx * sinY + dz * cosY;

    const cosP = Math.cos(cam.pitch);
    const sinP = Math.sin(cam.pitch);
    const ry = dy * cosP - rz1 * sinP;
    const rz = dy * sinP + rz1 * cosP;

    const dist = (cam.distance || 18) + rz;
    const focal = (cam.zoom || 1) * Math.min(width, height) * 0.92;
    const persp = focal / Math.max(2.2, dist);

    return {
      sx: width * 0.5 + rx * persp,
      sy: height * 0.56 - ry * persp,
      depth: dist,
      scale: persp
    };
  }

  class VoxelSandboxEngine {
    constructor(storage, options) {
      this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      this.rng = (options && options.rng) || Math.random;
      this.state = this.load();
      this.currentQuiz = null;
    }

    getScopedKey() {
      return Profile.getScopedStorageKey(this.storage, SAVE_KEY);
    }

    load() {
      if (!this.storage || typeof this.storage.getItem !== 'function') {
        return createEmptySave();
      }
      try {
        const raw = JSON.parse(this.storage.getItem(this.getScopedKey()) || 'null');
        if (!raw || typeof raw !== 'object') return createEmptySave();
        const base = createEmptySave();
        const works = Array.isArray(raw.works) && raw.works.length > 0 ? raw.works : base.works;
        const activeWorkId = works.some(w => w.id === raw.activeWorkId) ? raw.activeWorkId : works[0].id;
        return {
          version: 1,
          inventory: Object.assign(createStarterInventory(), raw.inventory || {}),
          activeWorkId,
          works,
          completedTasks: raw.completedTasks && typeof raw.completedTasks === 'object' ? Object.assign({}, raw.completedTasks) : {},
          mathAnswered: Number(raw.mathAnswered) || 0,
          mathCorrect: Number(raw.mathCorrect) || 0,
          totalPlaced: Number(raw.totalPlaced) || 0
        };
      } catch (_) {
        return createEmptySave();
      }
    }

    save() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return false;
      try {
        this.storage.setItem(this.getScopedKey(), JSON.stringify(this.state));
        return true;
      } catch (_) {
        return false;
      }
    }

    getActiveWork() {
      return this.state.works.find(w => w.id === this.state.activeWorkId) || this.state.works[0];
    }

    getBlocks() {
      return this.getActiveWork().blocks;
    }

    getInventory() {
      return Object.assign({}, this.state.inventory);
    }

    placeBlock(x, y, z, materialId, rot) {
      if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(z)) {
        return { ok: false, error: '坐标无效' };
      }
      if (x < 0 || x >= GRID_SIZE || z < 0 || z >= GRID_SIZE || y < 0 || y >= MAX_HEIGHT) {
        return { ok: false, error: '超出建造场地边界' };
      }
      if (!MATERIAL_MAP[materialId]) {
        return { ok: false, error: '未知材料类型' };
      }
      const stock = Number(this.state.inventory[materialId]) || 0;
      if (stock <= 0) {
        return { ok: false, error: `${MATERIAL_MAP[materialId].name}不足，快去答数学题获取材料吧！`, needQuiz: true };
      }
      const work = this.getActiveWork();
      const k = keyOf(x, y, z);
      const prev = work.blocks[k];
      if (prev && prev.type === materialId) {
        return { ok: false, error: '该位置已有相同方块' };
      }
      if (prev && MATERIAL_MAP[prev.type]) {
        this.state.inventory[prev.type] = (this.state.inventory[prev.type] || 0) + 1;
      }
      this.state.inventory[materialId] = stock - 1;
      work.blocks[k] = { type: materialId, rot: ((Number(rot) || 0) % 4 + 4) % 4 };
      work.updatedAt = Date.now();
      this.state.totalPlaced += 1;
      this.save();
      return { ok: true, key: k, block: work.blocks[k], remaining: this.state.inventory[materialId] };
    }

    removeBlock(x, y, z) {
      const work = this.getActiveWork();
      const k = keyOf(x, y, z);
      const prev = work.blocks[k];
      if (!prev) return { ok: false, error: '此处没有方块' };
      delete work.blocks[k];
      if (MATERIAL_MAP[prev.type]) {
        this.state.inventory[prev.type] = (this.state.inventory[prev.type] || 0) + 1;
      }
      work.updatedAt = Date.now();
      this.save();
      return { ok: true, removed: prev };
    }

    rotateBlock(x, y, z) {
      const work = this.getActiveWork();
      const k = keyOf(x, y, z);
      const prev = work.blocks[k];
      if (!prev) return { ok: false, error: '此处没有方块可旋转' };
      prev.rot = ((Number(prev.rot) || 0) + 1) % 4;
      work.updatedAt = Date.now();
      this.save();
      return { ok: true, rot: prev.rot };
    }

    createWork(name, withStarter) {
      const cleaned = String(name || '').trim().slice(0, 20) || `创意作品 #${this.state.works.length + 1}`;
      if (this.state.works.length >= 12) {
        return { ok: false, error: '最多保存 12 个立体作品，请先删除旧作品' };
      }
      const id = 'work-' + Date.now() + '-' + Math.floor(this.rng() * 1000);
      const work = {
        id,
        name: cleaned,
        updatedAt: Date.now(),
        blocks: withStarter ? createStarterBlocks() : {}
      };
      this.state.works.push(work);
      this.state.activeWorkId = id;
      this.save();
      return { ok: true, work };
    }

    renameActiveWork(name) {
      const cleaned = String(name || '').trim().slice(0, 20);
      if (!cleaned) return { ok: false, error: '作品名称不能为空' };
      const work = this.getActiveWork();
      work.name = cleaned;
      work.updatedAt = Date.now();
      this.save();
      return { ok: true, work };
    }

    switchWork(workId) {
      if (!this.state.works.some(w => w.id === workId)) {
        return { ok: false, error: '未找到该作品' };
      }
      this.state.activeWorkId = workId;
      this.save();
      return { ok: true, work: this.getActiveWork() };
    }

    deleteWork(workId) {
      if (this.state.works.length <= 1) {
        return { ok: false, error: '至少保留 1 个作品' };
      }
      const idx = this.state.works.findIndex(w => w.id === workId);
      if (idx < 0) return { ok: false, error: '未找到作品' };
      this.state.works.splice(idx, 1);
      if (this.state.activeWorkId === workId) {
        this.state.activeWorkId = this.state.works[0].id;
      }
      this.save();
      return { ok: true, activeWorkId: this.state.activeWorkId };
    }

    drawMathQuiz() {
      const enabledPacks = Profile.getEnabledPacks(this.storage);
      let q = null;
      if (Questions && typeof Questions.generateDynamicMath === 'function') {
        const gradeMatch = enabledPacks.join(',').match(/grade([1-6])/);
        const grade = gradeMatch ? Number(gradeMatch[1]) : 3;
        q = Questions.generateDynamicMath(this.rng, grade);
      }
      if (!q && Questions && typeof Questions.pickQuestion === 'function') {
        q = Questions.pickQuestion('math', { enabledPacks, rng: this.rng });
      }
      this.currentQuiz = q;
      return q;
    }

    answerMathQuiz(choiceIdx, preferredMaterial) {
      const q = this.currentQuiz;
      if (!q) return { ok: false, error: '当前没有题目' };
      const correct = Number(choiceIdx) === q.answer;
      this.state.mathAnswered += 1;
      if (correct) this.state.mathCorrect += 1;

      Profile.recordAnswer(this.storage, {
        game: 'voxel-sandbox',
        question: Object.assign({ subject: 'math' }, q),
        isCorrect: correct,
        isFirstAttempt: true
      });

      const granted = {};
      if (correct) {
        const mainMat = MATERIAL_MAP[preferredMaterial] ? preferredMaterial : MATERIALS[Math.floor(this.rng() * MATERIALS.length)].id;
        const bonusMat = MATERIALS[(MATERIALS.findIndex(m => m.id === mainMat) + 2) % MATERIALS.length].id;
        this.state.inventory[mainMat] = (this.state.inventory[mainMat] || 0) + 6;
        this.state.inventory[bonusMat] = (this.state.inventory[bonusMat] || 0) + 4;
        granted[mainMat] = 6;
        granted[bonusMat] = 4;
        Profile.grantIslandCoins(this.storage, 5);
      }

      this.currentQuiz = null;
      this.save();
      return {
        ok: true,
        correct,
        explain: q.explain || '',
        correctText: q.options[q.answer],
        granted,
        inventory: this.getInventory()
      };
    }

    evaluateTasks() {
      const metrics = computeMetrics(this.getBlocks());
      const tasks = SPATIAL_TASKS.map(t => {
        const res = t.check(metrics);
        const claimed = Boolean(this.state.completedTasks[t.id]);
        return {
          id: t.id,
          title: t.title,
          desc: t.desc,
          rewardCoins: t.rewardCoins,
          rewardXp: t.rewardXp,
          done: res.done,
          claimed,
          progress: res.progress
        };
      });
      return { metrics, tasks };
    }

    claimTaskReward(taskId) {
      const def = SPATIAL_TASKS.find(t => t.id === taskId);
      if (!def) return { ok: false, error: '未找到该任务' };
      const evalRes = this.evaluateTasks();
      const target = evalRes.tasks.find(t => t.id === taskId);
      if (!target || !target.done) {
        return { ok: false, error: '当前建筑尚未满足该空间任务条件，请继续搭建！' };
      }
      if (this.state.completedTasks[taskId]) {
        return { ok: true, duplicate: true, addedCoins: 0, addedXp: 0 };
      }
      const rewardRes = Profile.grantRewardOnce(this.storage, `voxel-task:${taskId}`, {
        coins: def.rewardCoins,
        xp: def.rewardXp,
        stars: 1
      });
      this.state.completedTasks[taskId] = { claimedAt: Date.now() };
      // 同步赠送一箱全材料礼盒
      for (const m of MATERIALS) {
        this.state.inventory[m.id] = (this.state.inventory[m.id] || 0) + 3;
      }
      this.save();
      return {
        ok: true,
        duplicate: Boolean(rewardRes.duplicate),
        addedCoins: rewardRes.addedCoins || 0,
        addedXp: rewardRes.addedXp || 0
      };
    }
  }

  return {
    SAVE_KEY,
    GRID_SIZE,
    MAX_HEIGHT,
    MATERIALS,
    SPATIAL_TASKS,
    computeMetrics,
    project3D,
    VoxelSandboxEngine
  };
});
