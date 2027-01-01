/* PlayLearn V10.6 · 电脑创造工作台核心引擎（地图校验 / 试玩模拟 / 积木编程执行 / 作品管理） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlayLearnWorkbench = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const VALID_MODES = ['冒险', '地牢', '赛车', '太空'];
  const VALID_RULES = ['开门', '得星'];
  const VALID_TILES = new Set(['·', '墙', '题', '星', '门', '速', '水']);

  function inferGridSize(cells) {
    if (!Array.isArray(cells)) return 0;
    const s = Math.round(Math.sqrt(cells.length));
    return s * s === cells.length && (s === 6 || s === 8) ? s : 0;
  }

  function createDefaultMap(size) {
    const n = size === 6 ? 6 : 8;
    const cells = Array.from({ length: n * n }, () => '·');
    if (n === 6) {
      cells[4] = '题';
      cells[15] = '星';
      cells[9] = '墙';
      cells[23] = '墙';
    } else {
      cells[3] = '星';
      cells[10] = '墙';
      cells[11] = '墙';
      cells[18] = '题';
      cells[20] = '门';
      cells[37] = '星';
      cells[43] = '门';
      cells[45] = '速';
      cells[52] = '题';
      cells[58] = '星';
    }
    return {
      id: 'map-' + Date.now(),
      name: n === 8 ? '星际迷宫工作台' : '星星小径',
      story: '编辑地图、放置机关与编程积木，立即试玩你的原创关卡！',
      mode: '冒险',
      rule: '开门',
      pet: '星星',
      size: n,
      cells,
      questions: [
        { prompt: '7 × 8 = ?', answer: '56' },
        { prompt: '24 ÷ 6 = ?', answer: '4' }
      ],
      updatedAt: Date.now()
    };
  }

  function neighbors(idx, size) {
    const n = size || 6;
    const r = Math.floor(idx / n);
    const c = idx % n;
    const out = [];
    if (r > 0) out.push(idx - n);
    if (r < n - 1) out.push(idx + n);
    if (c > 0) out.push(idx - 1);
    if (c < n - 1) out.push(idx + 1);
    return out;
  }

  function validateMap(level) {
    if (!level || typeof level !== 'object') return { ok: false, error: '地图数据无效' };
    const name = String(level.name || '').trim();
    if (!name || name.length > 32) return { ok: false, error: '请填写 1-32 字的地图名称' };
    const size = inferGridSize(level.cells);
    if (!size) return { ok: false, error: '仅支持 6×6 或 8×8 网格地图' };
    const endIdx = size * size - 1;
    if (level.cells[0] === '墙' || level.cells[endIdx] === '墙') {
      return { ok: false, error: '起点与终点不能是墙壁' };
    }
    if (!level.cells.every(c => VALID_TILES.has(c))) {
      return { ok: false, error: '存在无法识别的格子类型' };
    }
    const questions = Array.isArray(level.questions)
      ? level.questions.filter(q => q && String(q.prompt || '').trim() && String(q.answer || '').trim())
      : [];
    if (questions.length === 0) return { ok: false, error: '请至少保留 1 道「题目|答案」' };
    if (!level.cells.includes('题')) return { ok: false, error: '请至少在地图中放置 1 个答题格「题」' };

    // BFS 连通性校验（支持传送门双向跳转）
    const portals = [];
    level.cells.forEach((t, i) => { if (t === '门') portals.push(i); });
    const visited = new Set([0]);
    const queue = [0];
    while (queue.length > 0) {
      const cur = queue.shift();
      const nexts = neighbors(cur, size);
      if (level.cells[cur] === '门' && portals.length >= 2) {
        portals.forEach(p => { if (p !== cur) nexts.push(p); });
      }
      for (const nxt of nexts) {
        if (visited.has(nxt) || level.cells[nxt] === '墙') continue;
        visited.add(nxt);
        queue.push(nxt);
      }
    }
    if (!visited.has(endIdx)) return { ok: false, error: '起点无法走到终点，请打开通道' };
    for (let i = 0; i < level.cells.length; i++) {
      if ((level.cells[i] === '题' || level.cells[i] === '星') && !visited.has(i)) {
        return { ok: false, error: '存在无法抵达的题格或星星，请检查墙壁位置' };
      }
    }
    return { ok: true, size, questionCount: questions.length };
  }

  /**
   * 积木指令展开与安全执行（支持循环块与防死循环步数上限）
   */
  function expandBlocks(blocks, maxSteps) {
    const cap = Math.min(80, Math.max(10, Number(maxSteps) || 48));
    const flat = [];
    for (const blk of (Array.isArray(blocks) ? blocks : [])) {
      if (!blk) continue;
      if (blk.type === 'repeat' && Array.isArray(blk.body)) {
        const times = Math.max(1, Math.min(6, Number(blk.times) || 2));
        for (let t = 0; t < times && flat.length < cap; t++) {
          for (const inner of blk.body) {
            if (flat.length >= cap) break;
            flat.push(inner);
          }
        }
      } else {
        if (flat.length >= cap) break;
        flat.push(blk);
      }
    }
    return flat;
  }

  function stepMove(sim, dir) {
    if (sim.status !== 'playing') return { moved: false, event: sim.status };
    const n = sim.size;
    const r = Math.floor(sim.pos / n);
    const c = sim.pos % n;
    let nr = r, nc = c;
    if (dir === 'up') nr -= 1;
    else if (dir === 'down') nr += 1;
    else if (dir === 'left') nc -= 1;
    else if (dir === 'right') nc += 1;
    else return { moved: false, event: 'invalid' };

    if (nr < 0 || nr >= n || nc < 0 || nc >= n) return { moved: false, event: 'edge' };
    const target = nr * n + nc;
    const tile = sim.cells[target];
    if (tile === '墙') return { moved: false, event: 'wall' };
    if (target === n * n - 1 && sim.rule === '开门' && sim.cells.includes('题')) {
      return { moved: false, event: 'locked-goal' };
    }
    if (tile === '题') {
      const q = sim.questions[sim.solved % sim.questions.length];
      sim.pendingQuiz = { target, question: q };
      return { moved: false, event: 'quiz', question: q };
    }

    sim.pos = target;
    sim.moves += 1;
    let event = 'step';
    if (tile === '星') {
      sim.stars += 1;
      sim.cells[target] = '·';
      event = 'star';
    } else if (tile === '水') {
      sim.hp = Math.max(0, sim.hp - 1);
      event = 'hazard';
      if (sim.hp <= 0) {
        sim.status = 'lost';
        return { moved: true, event: 'lost' };
      }
    } else if (tile === '门') {
      const other = sim.cells.findIndex((t, i) => t === '门' && i !== target);
      if (other >= 0) {
        sim.pos = other;
        event = 'portal';
      }
    } else if (tile === '速') {
      sim.boosts += 1;
      event = 'boost';
    }

    if (sim.pos === n * n - 1) {
      sim.status = 'won';
      event = 'won';
    }
    return { moved: true, event };
  }

  function answerSimQuiz(sim, userAnswer) {
    if (!sim || !sim.pendingQuiz) return { ok: false, error: '当前没有待答题目' };
    const { target, question } = sim.pendingQuiz;
    const ok = String(userAnswer || '').trim().toLowerCase() === String(question.answer || '').trim().toLowerCase();
    if (!ok) {
      sim.hp = Math.max(0, sim.hp - 1);
      if (sim.hp <= 0) sim.status = 'lost';
      return { ok: false, hp: sim.hp, status: sim.status };
    }
    sim.pendingQuiz = null;
    sim.solved += 1;
    if (sim.rule === '得星') sim.stars += 1;
    sim.cells[target] = '·';
    sim.pos = target;
    sim.moves += 1;
    return { ok: true, pos: sim.pos, solved: sim.solved };
  }

  function createSimulation(level) {
    const size = inferGridSize(level.cells) || 6;
    return {
      size,
      name: level.name,
      mode: level.mode || '冒险',
      rule: level.rule || '开门',
      cells: level.cells.slice(),
      questions: (level.questions || []).slice(),
      pos: 0,
      moves: 0,
      stars: 0,
      solved: 0,
      boosts: 0,
      hp: 3,
      status: 'playing',
      pendingQuiz: null,
      startedAt: Date.now()
    };
  }

  return {
    VALID_MODES,
    VALID_RULES,
    VALID_TILES,
    inferGridSize,
    createDefaultMap,
    neighbors,
    validateMap,
    expandBlocks,
    createSimulation,
    stepMove,
    answerSimQuiz
  };
});
