function download(url, name) {
  const link = document.createElement('a');
  link.download = name;
  link.href = url;
  link.click();
}
function workshop() {
  title('我的创作工坊', '画一张 6 × 6 小地图，写一段剧情，做成可以分享的答题游戏。作品在这里独立试玩。');
  const works = read('creations')?.items || [];
  const b = block('<h2>作品架</h2><label>导入作品包<input type="file" accept=".json" id="file"></label>');
  button(b, '新建关卡', () => edit(), 'primary');
  $('#file').onchange = async (e) => {
    try {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 100000) throw Error();
      const l = JSON.parse(await file.text());
      if (!Study.validateLevel(l)) throw Error();
      edit(l);
    } catch {
      toast('请检查作品包格式与路线');
    }
  };
  works.forEach((l, i) => {
    const row = block(`<small>${esc(l.mode)}</small><h2>${esc(l.name)}</h2>`);
    button(row, '试玩', () => play(l), 'primary');
    button(row, '编辑', () => edit(l, i));
    button(row, '导出', () =>
      download(
        'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(l)),
        l.name + '.json',
      ),
    );
    button(row, '删除', () => {
      if (confirm('确定删除这个作品？') && save('creations', { items: works.filter((_, j) => j !== i) }))
        workshop();
    });
  });
  function edit(input, index = -1) {
    const l = input
      ? JSON.parse(JSON.stringify(input))
      : {
          name: '星星小径',
          story: '收集线索，帮助伙伴抵达灯塔。',
          mode: '冒险',
          rule: '开门',
          pet: '星星',
          cells: Array.from({ length: 36 }, (_, i) =>
            i === 4 ? '题' : i === 15 ? '星' : i % 7 === 2 && i !== 16 ? '墙' : '·',
          ),
          questions: [{ prompt: '7 × 8 = ?', answer: '56' }],
        };
    const select = (k, arr) =>
      `<select id="${k}">${options(
        arr.map((v) => [v, v]),
        l[k],
      )}</select>`;
    title('关卡编辑器', '点格子布置地图。起点在左上角，终点在右下角。');
    const form = block(
      `<div class="fields"><label>名称<input id="name" maxlength="24" value="${esc(l.name)}"></label><label>主题${select('mode', ['赛车', '地牢', '冒险'])}</label><label>精灵${select('pet', ['星星', '月亮', '火焰'])}</label></div><label>剧情对白<input id="story" maxlength="120" value="${esc(l.story)}"></label><h3>规则积木</h3>如果答对 → ${select('rule', ['开门', '得星'])}<p>开门模式必须答完所有题格。得星模式可绕路。</p>`,
    );
    let brush = '墙';
    const bar = document.createElement('div');
    form.append(bar);
    for (const cell of ['墙', '题', '星', '·'])
      button(bar, cell === '·' ? '橡皮' : cell, (btn) => {
        brush = cell;
        bar.querySelector('.active')?.classList.remove('active');
        btn.classList.add('active');
      });
    bar.firstChild.classList.add('active');
    const grid = block();
    grid.className = 'grid adventure';
    l.cells.forEach((x, i) => {
      const b = button(grid, i === 0 ? '起' : i === 35 ? '终' : x, (btn) => {
        l.cells[i] = brush;
        btn.textContent = brush;
      });
      b.disabled = i === 0 || i === 35;
    });
    const footer = block(
      `<label>自制题库 · 每行一道「题目|答案」<textarea rows="4" id="bank">${esc(l.questions.map((q) => q.prompt + '|' + q.answer).join('\n'))}</textarea></label>`,
    );
    button(
      footer,
      '保存并试玩',
      () => {
        for (const key of ['name', 'mode', 'story', 'pet', 'rule']) l[key] = $('#' + key).value.trim();
        l.questions = $('#bank')
          .value.trim()
          .split('\n')
          .map((line) => {
            const [prompt, answer] = line.split('|');
            return { prompt: prompt?.trim(), answer: answer?.trim() };
          });
        if (!Study.validateLevel(l))
          return toast('请填写名称和题库，放置题格，确保能走到终点及所有题格和星星。');
        const items = works.slice();
        items[index < 0 ? items.length : index] = l;
        if (save('creations', { items })) play(l);
      },
      'primary',
    );
    button(footer, '返回', workshop);
  }
  function play(l) {
    let pos = 0,
      stars = 0,
      moves = 0,
      health = 3,
      solved = 0;
    const cells = l.cells.slice(),
      start = Date.now(),
      pet = { 星星: '⭐', 月亮: '🌙', 火焰: '🔥' }[l.pet];
    title(l.name, esc(l.story));
    const info = block(),
      grid = block(),
      bottom = block();
    grid.className = 'grid ' + { 赛车: 'race', 地牢: 'dungeon', 冒险: 'adventure' }[l.mode];
    const program = [];
    const editor = block(
      '<h3>自动行走积木</h3><p>按方向编排行走路线，每次最多 36 步。遇墙或答错会停下。</p><output></output>',
    );
    for (const [symbol, offset] of [
      ['↑', -6],
      ['←', -1],
      ['↓', 6],
      ['→', 1],
    ])
      button(editor, symbol, () => {
        if (program.length < 36) {
          program.push(offset);
          editor.querySelector('output').textContent += symbol;
        }
      });
    button(editor, '清除', () => {
      program.length = 0;
      editor.querySelector('output').textContent = '';
    });
    button(
      editor,
      '执行',
      () => {
        for (const delta of program) {
          const before = pos;
          const next = grid.children[pos + delta];
          if (!next || next.disabled) break;
          next.click();
          if (before === pos) break;
        }
      },
      'primary',
    );
    function show() {
      info.textContent =
        l.mode +
        ' · ' +
        moves +
        ' 步 · ' +
        stars +
        ' 星 ' +
        (l.mode === '地牢' ? '生命 ' + health : l.mode === '赛车' ? '计时挑战' : '');
      grid.replaceChildren();
      if (!health || pos === 35) {
        grid.className = '';
        grid.textContent = !health
          ? '生命耗尽，再试一次！'
          : '抵达终点！耗时 ' + Math.ceil((Date.now() - start) / 1000) + ' 秒';
        return;
      }
      cells.forEach((x, i) => {
        const b = button(grid, pos === i ? pet : i === 35 ? '终' : x, () => {
          if (i === 35 && l.rule === '开门' && cells.includes('题')) return toast('还有题目没完成');
          if (x === '题') {
            const q = l.questions[solved % l.questions.length],
              a = prompt(q.prompt);
            if (a === null) return;
            if (a.trim() !== q.answer) {
              if (l.mode === '地牢') health--;
              toast('再想一想');
              show();
              return;
            }
            solved++;
            if (l.rule === '得星') stars++;
          }
          if (x === '星') stars++;
          cells[i] = '·';
          moves++;
          pos = i;
          show();
        });
        b.dataset.tile = x;
        b.disabled = !Study.neighbors(pos).includes(i) || x === '墙';
      });
    }
    button(bottom, '重新开始', () => play(l));
    button(bottom, '作品架', workshop);
    show();
  }
}
