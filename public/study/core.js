const Study = (() => {
  const paths = [
    '数位认识>比较大小>20以内加法>20以内减法>整十加减>表内乘法>表内除法>有余数除法>三位数除以一位数',
    '表内乘法>两位数乘法>三位数乘两位数>小数乘法',
    '认识钟表>认识时间>时间换算>24 时计时法',
    '认识图形>长度单位>周长>面积>面积单位换算>多边形面积>长方体体积',
    '分数初步>分数加减>异分母分数加减>分数乘法>分数除法>百分数>百分数应用',
    '小数初步>小数性质>小数移动>小数除法',
    '倍数问题>因数与倍数>最大公因数',
    '角的认识>角的度量>角的分类>三角形',
    '笔画笔顺>偏旁识字>部首查字',
    '反义词>近反义词>词语积累>修辞手法',
    '启蒙古诗>古诗>文言常识',
    '日常问候>日常交际>日常对话>句型',
    '数字词汇>数字表达>时间表达',
    '磁铁常识>磁铁性质>磁铁应用',
    '天气常识>天气观测>空气质量',
    '动物常识>动物分类>昆虫特征',
  ].map((s) => s.split('>'));
  function prerequisite(tag) {
    const path = paths.find((a) => a.indexOf(tag) > 0);
    return path?.[path.indexOf(tag) - 1];
  }
  function status(p, subject, tag) {
    const s = p.tagStats[subject + '::' + tag],
      recent = s?.recentResults || [];
    const n = recent.length,
      right = recent.filter(Boolean).length;
    return {
      n,
      right,
      rate: n ? right / n : null,
      label: !n ? '未练习' : n < 3 ? '积累中' : right / n >= 0.8 ? '较稳定' : '需巩固',
    };
  }
  function priority(p, q, now = Date.now()) {
    const stats = status(p, q.subject, q.tag);
    const due = p.wrongPool.find((w) => w.id === q.id);
    if (due) return (due.nextReviewAt || 0) <= now ? 5 : -1;
    return stats.n ? 1 - stats.rate : 0.6;
  }
  function paper(pool, p, count, weak = false, rng = Math.random) {
    const seen = new Set();
    return pool
      .filter((q) => {
        if (seen.has(q.id)) return false;
        seen.add(q.id);
        return true;
      })
      .map((q) => ({ q, rank: (weak ? priority(p, q) : 0) + rng() * 0.08 }))
      .sort((a, b) => b.rank - a.rank)
      .slice(0, count)
      .map((x) => x.q);
  }
  function next(p, pool, all, now = Date.now()) {
    const due = p.wrongPool
      .filter((w) => (w.nextReviewAt || 0) <= now)
      .sort((a, b) => a.nextReviewAt - b.nextReviewAt);
    const target = pool.slice().sort((a, b) => priority(p, b, now) - priority(p, a, now))[0];
    const tag = prerequisite(target.tag);
    const prior = all.filter(
      (q) => q.subject === target.subject && q.tag === tag && !p.wrongPool.some((w) => w.id === q.id),
    );
    const steps = [];
    if (due.length)
      steps.push({ title: '复习到期错题', why: '今天到期 ' + due.length + ' 道', items: due.slice(0, 5) });
    if (prior.length && (status(p, target.subject, tag).rate ?? 0) < 0.8)
      steps.push({ title: '先练 ' + tag, why: '为「' + target.tag + '」打基础', items: prior.slice(0, 3) });
    const st = status(p, target.subject, target.tag);
    const fresh = pool.filter((q) => q.tag === target.tag && !p.wrongPool.some((w) => w.id === q.id));
    if (fresh.length)
      steps.push({
        title: '挑战 ' + target.tag,
        why: st.n ? '最近 ' + st.n + ' 次首答，独立答对 ' + st.right + ' 次' : '开始第一次练习',
        items: paper(fresh, p, 5),
      });
    if (!steps.length)
      steps.push({ title: '自由巩固', why: '没有到期任务，可以提前练习。', items: pool.slice(0, 3) });
    return steps;
  }
  function settle(f, id, type, total) {
    const item = f.items.find((x) => x.id === id);
    if (!item || item.state === 'done') return false;
    if (item.kind === 'reward') {
      if (type !== 'redeem' || f.balance < item.stars) return false;
      f.balance -= item.stars;
    } else {
      if (type !== 'approve' || (item.goal ? total - item.start < item.goal : item.state !== 'pending'))
        return false;
      f.balance += item.stars;
    }
    item.state = 'done';
    return true;
  }
  function validateLevel(l) {
    if (
      !l ||
      typeof l.name !== 'string' ||
      !l.name.trim() ||
      typeof l.story !== 'string' ||
      !['赛车', '地牢', '冒险'].includes(l.mode) ||
      !Array.isArray(l.cells) ||
      l.cells.length !== 36 ||
      l.cells.some((x) => !['·', '墙', '题', '星'].includes(x)) ||
      l.cells[0] !== '·' ||
      l.cells[35] !== '·' ||
      !['星星', '月亮', '火焰'].includes(l.pet) ||
      !['得星', '开门'].includes(l.rule)
    )
      return false;
    if (
      !Array.isArray(l.questions) ||
      !l.questions.length ||
      !l.questions.every(
        (q) =>
          q &&
          typeof q.prompt === 'string' &&
          q.prompt.trim() &&
          typeof q.answer === 'string' &&
          q.answer.trim(),
      )
    )
      return false;
    const open = new Set([0]);
    for (const i of open) for (const j of neighbors(i)) if (l.cells[j] !== '墙') open.add(j);
    return (
      open.has(35) &&
      l.cells.every((v, i) => !['题', '星'].includes(v) || open.has(i)) &&
      l.cells.includes('题')
    );
  }
  function neighbors(i) {
    return [i - 6, i + 6, i - 1, i + 1].filter((j) => j >= 0 && j < 36 && Math.abs((i % 6) - (j % 6)) <= 1);
  }
  return { status, prerequisite, priority, paper, next, settle, validateLevel, neighbors };
})();
if (typeof module !== 'undefined') module.exports = Study;
