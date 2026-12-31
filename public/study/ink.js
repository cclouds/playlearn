// Single digit matching uses the same normalized grid for the pen and the local exemplars.
function guessDigit(strokes) {
  const templates = [
    '50200105082959789895817050',
    '245059',
    '0210709294470999',
    '02108093549689791807',
    '700696795059',
    '900005547597891908',
    '802002072979975605',
    '009029',
    '50200224549698891907145592807050',
    '94750401207092997919',
  ];
  function grid(paths) {
    const pts = paths.flat().filter((_, i, a) => i % Math.ceil(a.length / 5000) === 0),
      xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1]),
      left = Math.min(...xs),
      top = Math.min(...ys);
    const w = Math.max(...xs) - left,
      h = Math.max(...ys) - top;
    const out = new Set();
    for (const path of paths)
      for (const [i, pt] of path.entries()) {
        const prev = path[i - 1] || pt;
        for (let n = 0; n <= 16; n++) {
          const x = (prev[0] + ((pt[0] - prev[0]) * n) / 16 - left) / (w || 1);
          const y = (prev[1] + ((pt[1] - prev[1]) * n) / 16 - top) / (h || 1);
          out.add(Math.round(x * 8) + 10 * Math.round(y * 12));
        }
      }
    return { out, w, h };
  }
  const { out, w, h } = grid(strokes);
  if (!out.size || h < 6) return '';
  if (w / h < 0.24) return '1';
  function distance(a, b) {
    let d = 0;
    for (const x of a)
      d += Math.min(
        ...Array.from(b, (y) => Math.hypot((x % 10) - (y % 10), Math.floor(x / 10) - Math.floor(y / 10))),
      );
    return d / a.size;
  }
  return String(
    templates
      .map((v, i) => {
        const g = grid([v.match(/../g).map((pair) => pair.split('').map(Number))]).out;
        return [distance(out, g) + distance(g, out), i];
      })
      .sort((a, b) => a[0] - b[0])[0][1],
  );
}
function inkBoard(box) {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 450;
  box.append(canvas);
  const ctx = canvas.getContext('2d');
  let lines = [],
    pointer = null,
    guide = '',
    shape = '自由笔',
    anchor = null;
  function draw() {
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, 900, 450);
    ctx.strokeStyle = '#dee8fa';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= 900; i += 45) {
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 450);
      ctx.moveTo(0, i);
      ctx.lineTo(900, i);
    }
    ctx.stroke();
    ctx.font = '210px serif';
    ctx.fillStyle = '#c1cbe0';
    ctx.textAlign = 'center';
    ctx.fillText(guide, 450, 290, 840);
    ctx.strokeStyle = '#273481';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const line of lines) {
      ctx.beginPath();
      for (const [x, y] of line) ctx.lineTo(x, y);
      ctx.stroke();
    }
  }
  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) * 900) / r.width, ((e.clientY - r.top) * 450) / r.height];
  }
  canvas.onpointerdown = (e) => {
    if (pointer !== null) return;
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    anchor = pos(e);
    lines.push([anchor]);
  };
  canvas.onpointermove = (e) => {
    if (e.pointerId !== pointer) return;
    const [x, y] = pos(e),
      [a, b] = anchor;
    if (shape === '自由笔') lines.at(-1).push([x, y]);
    else
      lines[lines.length - 1] =
        shape === '直线' ? [anchor, [x, y]] : [anchor, [x, b], [x, y], [a, y], anchor];
    draw();
  };
  canvas.onlostpointercapture = () => (pointer = null);
  const tools = document.createElement('div');
  box.append(tools);
  for (const mode of ['自由笔', '直线', '矩形'])
    button(tools, mode, (btn) => {
      shape = mode;
      tools.querySelector('.active')?.classList.remove('active');
      btn.classList.add('active');
    });
  tools.firstChild.classList.add('active');
  const clear = () => {
    lines = [];
    draw();
  };
  button(tools, '撤销', () => {
    lines.pop();
    draw();
  });
  button(tools, '清空', clear);
  button(tools, '下载笔迹', () => download(canvas.toDataURL(), '我的手写.png'));
  draw();
  return {
    clear,
    guess: () => guessDigit(lines),
    guide: (t) => {
      guide = t;
      clear();
    },
  };
}
function inkPage() {
  title('手写练习', '用触控笔、手指或鼠标书写。数字每次写一位，识别结果可修改，确认后才批改。');
  const box = block(
    '<select aria-label="书写方式" id="mode"><option>口算手写</option><option>竖式计算</option><option>汉字描红</option><option>英文书写</option><option>几何草稿</option></select><h2 id="exercise"></h2><div id="sample"></div>',
  );
  const board = inkBoard(box),
    panel = block();
  function change() {
    const m = $('#mode').selectedIndex,
      a = Math.floor(Math.random() * 70) + 10,
      b = Math.floor(Math.random() * 18) + 2;
    board.guide('');
    $('#sample').replaceChildren();
    panel.replaceChildren();
    $('#exercise').textContent = [
      a + ' + ' + b + ' = ?',
      '列竖式，再填写结果',
      '照着浅色字练习',
      '沿字母轮廓书写',
      '试着画出一个长方形和两条对角线',
    ][m];
    if (m < 2) {
      panel.innerHTML = '<label>确认答案<input id="digits" inputmode="numeric" maxlength="3"></label><p></p>';
      if (m === 1) $('#sample').innerHTML = `<pre>  ${a}\n+ ${String(b).padStart(2)}\n────</pre>`;
      button(panel, '识别一位', () => {
        const digit = board.guess();
        if (!digit) return toast('请写一个完整数字');
        $('#digits').value += digit;
        board.clear();
      });
      button(
        panel,
        '确认批改',
        (btn) => {
          const text = $('#digits').value.trim();
          if (!/^\d{1,3}$/.test(text)) return toast('请输入或识别数字');
          const sum = a + b,
            ok = Number(text) === sum;
          const result = P.recordAnswer(S, {
            game: 'study',
            question: {
              id: 'ink-' + a + '-' + b,
              subject: 'math',
              tag: '两位数加法',
              prompt: a + ' + ' + b + ' = ?',
              options: [sum, sum + 10, sum - 1, sum + 1].map(String),
              answer: 0,
              explain: '个位相加满十进一。',
            },
            isCorrect: ok,
          });
          if (!result?._saveOk) return toast('保存失败');
          btn.disabled = true;
          panel.querySelector('p').textContent = ok ? '答对了！' : '结果是 ' + sum + '。检查个位有没有进位。';
        },
        'primary',
      );
      button(panel, '换题', change);
    } else if (m < 4) {
      const samples = m === 2 ? ['一', '十', '人', '木', '大'] : ['book', 'apple', 'read', 'water'];
      panel.innerHTML = '<input maxlength="8" aria-label="描红内容">';
      function guide(t) {
        panel.firstChild.value = t;
        board.guide(t);
        $('#sample').textContent =
          { 一: '横', 十: '横 → 竖', 人: '撇 → 捺', 木: '横 → 竖 → 撇 → 捺', 大: '横 → 撇 → 捺' }[t] || '';
      }
      samples.forEach((t) => button(panel, t, () => guide(t)));
      panel.firstChild.oninput = (e) => board.guide(e.target.value);
      guide(samples[0]);
    } else panel.textContent = '使用直线或矩形工具，在方格上拖动。';
  }
  $('#mode').onchange = change;
  change();
  sketches(box.querySelector('canvas'));
}

// Originals remain in this browser, outside the family JSON export.
function withSketches(action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('playlearn-sketches-' + id, 1);
    open.onupgradeneeded = () => open.result.createObjectStore('sheets', { autoIncrement: true });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('sheets', 'readwrite');
      const operation = action(tx.objectStore('sheets'));
      tx.oncomplete = () => resolve(operation.result);
      tx.onabort = () => reject(tx.error);
      db.close();
    };
  });
}
async function sketches(canvas) {
  const shelf = block(
    '<h2>本机手写册</h2><small>只保存在这台设备，换设备前请下载。不会随家庭档案上传。</small>',
  );
  const gallery = document.createElement('div');
  shelf.append(gallery);
  const fail = () => toast('手写册不可用，可先下载笔迹');
  async function list() {
    const keys = await withSketches((store) => store.getAllKeys());
    gallery.replaceChildren();
    for (const key of keys.reverse()) {
      button(gallery, '查看第 ' + key + ' 页', async () => {
        try {
          const image = await withSketches((store) => store.get(key));
          if (!image) return;
          const modal = document.createElement('dialog'),
            img = new Image(),
            url = URL.createObjectURL(image);
          img.src = url;
          img.style.width = '100%';
          modal.append(img);
          button(modal, '下载', () => download(url, '笔迹-' + key + '.png'));
          button(modal, '删除', async () => {
            if (confirm('要删除这一页吗？')) {
              await withSketches((store) => store.delete(key));
              modal.close();
              await list();
            }
          });
          button(modal, '关闭', () => modal.close());
          modal.onclose = () => {
            URL.revokeObjectURL(url);
            modal.remove();
          };
          document.body.append(modal);
          modal.showModal();
        } catch {
          fail();
        }
      });
    }
  }
  button(
    shelf,
    '保存当前笔迹',
    () =>
      canvas.toBlob(async (blob) => {
        if (!blob || !current()) return;
        try {
          await withSketches((store) => store.add(blob));
          await list();
          toast('已保存在手写册');
        } catch {
          fail();
        }
      }),
    'primary',
  );
  list().catch(fail);
}
