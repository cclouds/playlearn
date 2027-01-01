// PlayLearn V10.7 · 手写学习中心（手写演算 / 竖式 / 汉字田字格 / 英语四线三格 / 自由草稿纸 / Apple Pencil 压感倾角与防误触）
if (typeof download !== 'function') {
  window.download = function download(url, name) {
    const link = document.createElement('a');
    link.download = name;
    link.href = url;
    link.click();
  };
}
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
  const statusBar = document.createElement('div');
  statusBar.id = 'ink-pointer-status';
  statusBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin:8px 0;font-size:13px;font-weight:700;color:#475569';
  statusBar.innerHTML = `<span id="ink-pen-badge">✏️ 输入：等待书写（支持 Apple Pencil 压感与倾角）</span>
    <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer">
      <input type="checkbox" id="ink-palm-reject"> 仅触控笔（防手掌误触）
    </label>`;
  box.append(statusBar);

  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 450;
  canvas.style.touchAction = 'none';
  box.append(canvas);
  const ctx = canvas.getContext('2d');

  let lines = [],
    pointer = null,
    guide = '',
    shape = '自由笔',
    paperStyle = 'grid', // grid | tianzige | english4 | ruled | blank
    penColor = '#273481',
    baseWidth = 7,
    palmReject = false,
    anchor = null;

  const palmCheckbox = statusBar.querySelector('#ink-palm-reject');
  const penBadge = statusBar.querySelector('#ink-pen-badge');
  palmCheckbox.onchange = () => {
    palmReject = palmCheckbox.checked;
    penBadge.textContent = palmReject
      ? '✏️ 已开启防手掌误触（仅响应 Apple Pencil / 触控笔与鼠标）'
      : '✏️ 输入：触控笔 / 手指 / 鼠标均可书写';
  };

  function drawPaper() {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 900, 450);

    if (paperStyle === 'tianzige') {
      // 汉字田字格 + 米字格辅助线
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(275, 50, 350, 350);
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(450, 50); ctx.lineTo(450, 400);
      ctx.moveTo(275, 225); ctx.lineTo(625, 225);
      ctx.moveTo(275, 50); ctx.lineTo(625, 400);
      ctx.moveTo(625, 50); ctx.lineTo(275, 400);
      ctx.stroke();
      ctx.restore();
    } else if (paperStyle === 'english4') {
      // 英语四线三格（含红色基准线）
      const groups = [90, 260];
      for (const topY of groups) {
        const ys = [topY, topY + 42, topY + 84, topY + 126];
        ys.forEach((y, idx) => {
          ctx.beginPath();
          ctx.strokeStyle = idx === 2 ? '#ef4444' : '#93c5fd';
          ctx.lineWidth = idx === 2 ? 2 : 1.4;
          ctx.moveTo(30, y);
          ctx.lineTo(870, y);
          ctx.stroke();
        });
      }
    } else if (paperStyle === 'ruled') {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let y = 55; y < 440; y += 45) {
        ctx.moveTo(24, y);
        ctx.lineTo(876, y);
      }
      ctx.stroke();
    } else if (paperStyle === 'grid') {
      ctx.strokeStyle = '#dee8fa';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= 900; i += 45) {
        ctx.moveTo(i, 0); ctx.lineTo(i, 450);
        ctx.moveTo(0, i); ctx.lineTo(900, i);
      }
      ctx.stroke();
    }
  }

  function draw() {
    drawPaper();
    if (guide) {
      ctx.save();
      ctx.font = paperStyle === 'english4' ? '92px Georgia, serif' : '240px serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.textAlign = 'center';
      ctx.fillText(guide, 450, paperStyle === 'english4' ? 174 : 310, 820);
      ctx.restore();
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of lines) {
      const pts = stroke.pts || stroke;
      if (!pts.length) continue;
      const color = stroke.color || penColor;
      const width = stroke.width || baseWidth;
      ctx.strokeStyle = color;
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.fillStyle = color;
        ctx.arc(pts[0][0], pts[0][1], Math.max(2, width / 2), 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const cur = pts[i];
        const p = Number.isFinite(cur[2]) && cur[2] > 0 ? cur[2] : 0.5;
        const tilt = Math.hypot(Number(cur[3]) || 0, Number(cur[4]) || 0);
        const tiltBoost = cur[5] === 'pen' ? 1 + Math.min(0.6, tilt / 90) : 1;
        const dynWidth = cur[5] === 'pen'
          ? Math.max(2, width * (0.45 + p * 1.15) * tiltBoost)
          : width;
        ctx.lineWidth = dynWidth;
        ctx.beginPath();
        ctx.moveTo(prev[0], prev[1]);
        ctx.lineTo(cur[0], cur[1]);
        ctx.stroke();
      }
    }
  }

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) * 900) / (r.width || 900);
    const y = ((e.clientY - r.top) * 450) / (r.height || 450);
    const pressure = Number.isFinite(e.pressure) && e.pressure > 0 ? e.pressure : (e.pointerType === 'pen' ? 0.6 : 0.5);
    return [x, y, pressure, Number(e.tiltX) || 0, Number(e.tiltY) || 0, e.pointerType || 'mouse'];
  }

  function updatePointerTelemetry(e) {
    const pType = e.pointerType || 'mouse';
    const label = pType === 'pen' ? 'Apple Pencil / 触控笔' : (pType === 'touch' ? '手指触控' : '鼠标');
    const pressurePct = Math.round((Number.isFinite(e.pressure) && e.pressure > 0 ? e.pressure : 0.5) * 100);
    const tiltInfo = pType === 'pen' ? ` · 倾角(${Math.round(e.tiltX || 0)}°,${Math.round(e.tiltY || 0)}°)` : '';
    penBadge.textContent = `✏️ ${label} · 压感 ${pressurePct}%${tiltInfo}`;
    canvas.dataset.lastPointerType = pType;
    canvas.dataset.lastPressure = String(pressurePct);
  }

  canvas.onpointerdown = (e) => {
    if (palmReject && e.pointerType === 'touch') {
      penBadge.textContent = '🛡️ 已拦截手掌触控，请使用 Apple Pencil 书写';
      return;
    }
    if (pointer !== null) return;
    pointer = e.pointerId;
    try { canvas.setPointerCapture(pointer); } catch (_) {}
    updatePointerTelemetry(e);
    anchor = pos(e);
    const strokeColor = shape === '橡皮' ? '#ffffff' : penColor;
    const strokeW = shape === '橡皮' ? baseWidth * 3 : baseWidth;
    lines.push({ color: strokeColor, width: strokeW, pts: [anchor] });
    draw();
  };

  canvas.onpointermove = (e) => {
    if (e.pointerId !== pointer) return;
    updatePointerTelemetry(e);
    const cur = pos(e),
      [x, y] = cur,
      [a, b] = anchor;
    const active = lines.at(-1);
    if (shape === '自由笔' || shape === '橡皮') {
      active.pts.push(cur);
    } else if (shape === '直线') {
      active.pts = [anchor, cur];
    } else if (shape === '矩形') {
      active.pts = [anchor, [x, b, cur[2], 0, 0, cur[5]], cur, [a, y, cur[2], 0, 0, cur[5]], anchor];
    } else if (shape === '圆形') {
      const rx = (x - a) / 2, ry = (y - b) / 2, cx = a + rx, cy = b + ry;
      const circle = [];
      for (let i = 0; i <= 24; i++) {
        const t = (Math.PI * 2 * i) / 24;
        circle.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry, cur[2], 0, 0, cur[5]]);
      }
      active.pts = circle;
    }
    draw();
  };

  canvas.onpointerup = () => (pointer = null);
  canvas.onlostpointercapture = () => (pointer = null);

  const tools = document.createElement('div');
  tools.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px';
  box.append(tools);
  for (const mode of ['自由笔', '直线', '矩形', '圆形', '橡皮'])
    button(tools, mode, (btn) => {
      shape = mode;
      tools.querySelector('.active')?.classList.remove('active');
      btn.classList.add('active');
    });
  tools.firstChild.classList.add('active');

  // 颜色与粗细控制
  const colors = [['#273481', '墨蓝'], ['#dc2626', '朱红'], ['#0f766e', '墨绿'], ['#111827', '碳黑']];
  for (const [hex, name] of colors) {
    const cb = button(tools, name, () => {
      penColor = hex;
      if (shape === '橡皮') shape = '自由笔';
    });
    cb.style.borderColor = hex;
  }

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
    guess: () => guessDigit(lines.filter(s => s.color !== '#ffffff').map(s => s.pts)),
    guide: (t) => {
      guide = t;
      clear();
    },
    setPaper: (style) => {
      paperStyle = style;
      draw();
    },
    getStrokeCount: () => lines.length,
    canvas
  };
}

function inkPage() {
  title('手写学习中心', '支持 Apple Pencil 压感倾角、防手掌误触、口算竖式演算、田字格汉字描红、四线三格英语书写与自由草稿纸。');
  const box = block(
    '<select aria-label="书写方式" id="mode"><option>口算手写</option><option>竖式计算</option><option>汉字描红</option><option>英文书写</option><option>自由草稿纸</option></select><h2 id="exercise"></h2><div id="sample"></div>',
  );
  const board = inkBoard(box),
    panel = block();

  const HANZI_BANK = [
    { ch: '一', py: 'yī', order: '横' },
    { ch: '十', py: 'shí', order: '横 → 竖' },
    { ch: '人', py: 'rén', order: '撇 → 捺' },
    { ch: '木', py: 'mù', order: '横 → 竖 → 撇 → 捺' },
    { ch: '大', py: 'dà', order: '横 → 撇 → 捺' },
    { ch: '山', py: 'shān', order: '竖 → 竖折 → 竖' },
    { ch: '水', py: 'shuǐ', order: '竖钩 → 横撇 → 撇 → 捺' },
    { ch: '春', py: 'chūn', order: '横 → 横 → 横 → 撇 → 捺 → 竖 → 横折 → 横 → 横' }
  ];
  const ENGLISH_BANK = ['book', 'apple', 'read', 'water', 'star', 'Aa Bb Cc', 'Dd Ee Ff'];

  function change() {
    const m = $('#mode').selectedIndex,
      a = Math.floor(Math.random() * 70) + 10,
      b = Math.floor(Math.random() * 18) + 2;
    board.setPaper(m === 2 ? 'tianzige' : (m === 3 ? 'english4' : (m === 4 ? 'ruled' : 'grid')));
    board.guide('');
    $('#sample').replaceChildren();
    panel.replaceChildren();
    $('#exercise').textContent = [
      a + ' + ' + b + ' = ?',
      '列竖式演算，再填写结果',
      '汉字田字格描红（含拼音与笔顺）',
      '英语四线三格规范书写',
      '自由草稿纸 · 支持网格 / 横线 / 空白纸切换',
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
    } else if (m === 2) {
      panel.innerHTML = '<input maxlength="4" aria-label="描红汉字">';
      function guideChar(item) {
        panel.firstChild.value = item.ch;
        board.guide(item.ch);
        $('#sample').textContent = `拼音：${item.py}　｜　笔顺：${item.order}`;
      }
      HANZI_BANK.forEach((item) => button(panel, item.ch, () => guideChar(item)));
      panel.firstChild.oninput = (e) => board.guide(e.target.value);
      guideChar(HANZI_BANK[0]);
    } else if (m === 3) {
      panel.innerHTML = '<input maxlength="12" aria-label="英语书写内容">';
      function guideWord(w) {
        panel.firstChild.value = w;
        board.guide(w);
        $('#sample').textContent = `四线三格提示：注意字母占格与红色第三条基准线`;
      }
      ENGLISH_BANK.forEach((t) => button(panel, t, () => guideWord(t)));
      button(panel, '🔊 朗读单词', () => {
        const text = panel.firstChild.value.trim();
        if (text && typeof speechSynthesis !== 'undefined') {
          const u = new SpeechSynthesisUtterance(text);
          u.lang = 'en-US';
          speechSynthesis.speak(u);
        }
      });
      panel.firstChild.oninput = (e) => board.guide(e.target.value);
      guideWord(ENGLISH_BANK[0]);
    } else {
      panel.innerHTML = '<p style="margin:0 0 8px">自由演算或画图，可切换纸张底纹并保存到本机手写册：</p>';
      [
        ['grid', '方格草稿纸'],
        ['ruled', '横线笔记纸'],
        ['blank', '纯白画纸'],
        ['tianzige', '田字格'],
        ['english4', '英语四线格']
      ].forEach(([key, label]) => button(panel, label, () => board.setPaper(key)));
    }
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
