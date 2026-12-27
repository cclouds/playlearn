/* PlayLearn V4.6 · 零外部依赖离线 QR 码 SVG 生成器（标准 QR Code Byte 模式 · ECC Level L，支持手机/iPad 扫码入房） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlayLearnQR = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  // GF(256) 乘法与 Reed-Solomon 纠错（多项式 0x11d）
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsCompute(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = new Array(ecCount).fill(0);
    for (const byte of data) {
      const factor = byte ^ res[0];
      res.shift();
      res.push(0);
      if (factor !== 0) {
        for (let i = 0; i < ecCount; i++) {
          res[i] ^= gfMul(gen[i + 1], factor);
        }
      }
    }
    return res;
  }

  // Version 1-6 Level L 容量参数（单块或双块）
  const VERSIONS = [
    null,
    { size: 21, total: 26, ec: 7, dataCap: 19, align: [] },
    { size: 25, total: 44, ec: 10, dataCap: 34, align: [6, 18] },
    { size: 29, total: 70, ec: 15, dataCap: 55, align: [6, 22] },
    { size: 33, total: 100, ec: 20, dataCap: 80, align: [6, 26] },
    { size: 37, total: 134, ec: 26, dataCap: 108, align: [6, 30] },
    { size: 41, total: 172, ec: 18, dataCap: 136, blocks: 2, align: [6, 34] }
  ];

  // Format info for ECC L (01), Mask 0 (000) -> 01000 -> BCH + mask 101010000010010 = 0x77c4
  const FORMAT_BITS_L_MASK0 = 0x77c4;

  function toUtf8Bytes(str) {
    const bytes = [];
    for (const ch of String(str || '')) {
      const cp = ch.codePointAt(0);
      if (cp < 0x80) bytes.push(cp);
      else if (cp < 0x800) bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
      else if (cp < 0x10000) bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      else bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    }
    return bytes;
  }

  function encodeMatrix(text) {
    const bytes = toUtf8Bytes(text);
    let ver = 1;
    while (ver <= 6 && bytes.length + 2 > VERSIONS[ver].dataCap) ver++;
    if (ver > 6) {
      // 超长链接截断保留参数安全兜底
      return encodeMatrix(String(text).slice(0, 128));
    }
    const spec = VERSIONS[ver];
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);
    const maxDataBits = spec.dataCap * 8;
    for (let i = 0; i < 4 && bits.length < maxDataBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let val = 0;
      for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
      dataBytes.push(val);
    }
    const padBytes = [0xec, 0x11];
    let pIdx = 0;
    while (dataBytes.length < spec.dataCap) {
      dataBytes.push(padBytes[pIdx++ % 2]);
    }

    let codewords = [];
    if (spec.blocks === 2) {
      const half = spec.dataCap / 2;
      const b1 = dataBytes.slice(0, half);
      const b2 = dataBytes.slice(half);
      const e1 = rsCompute(b1, spec.ec);
      const e2 = rsCompute(b2, spec.ec);
      for (let i = 0; i < half; i++) codewords.push(b1[i], b2[i]);
      for (let i = 0; i < spec.ec; i++) codewords.push(e1[i], e2[i]);
    } else {
      codewords = dataBytes.concat(rsCompute(dataBytes, spec.ec));
    }

    const n = spec.size;
    const mat = Array.from({ length: n }, () => new Array(n).fill(null));
    const fixed = Array.from({ length: n }, () => new Array(n).fill(false));

    function setFixed(r, c, v) {
      if (r >= 0 && r < n && c >= 0 && c < n) {
        mat[r][c] = v ? 1 : 0;
        fixed[r][c] = true;
      }
    }

    function drawFinder(r0, c0) {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const dark = inBox && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
          setFixed(r0 + r, c0 + c, dark);
        }
      }
    }
    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    for (let i = 8; i < n - 8; i++) {
      setFixed(6, i, i % 2 === 0);
      setFixed(i, 6, i % 2 === 0);
    }
    if (spec.align.length >= 2) {
      const a = spec.align[1];
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFixed(a + dr, a + dc, dark);
        }
      }
    }
    setFixed(4 * ver + 9, 8, true);

    // 预留 Format info 位置
    for (let i = 0; i <= 8; i++) {
      if (!fixed[8][i]) fixed[8][i] = true;
      if (!fixed[i][8]) fixed[i][8] = true;
    }
    for (let i = n - 8; i < n; i++) {
      fixed[8][i] = true;
      fixed[i][8] = true;
    }

    // 写入数据比特（Mask 0: (r + c) % 2 === 0）
    const stream = [];
    for (const cw of codewords) {
      for (let b = 7; b >= 0; b--) stream.push((cw >> b) & 1);
    }
    let sIdx = 0;
    let upward = true;
    for (let col = n - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < n; step++) {
        const row = upward ? n - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (!fixed[row][c]) {
            const bit = sIdx < stream.length ? stream[sIdx++] : 0;
            const masked = ((row + c) % 2 === 0) ? (bit ^ 1) : bit;
            mat[row][c] = masked;
          }
        }
      }
      upward = !upward;
    }

    // 写入 Format info（ECC L + Mask 0）
    const fmtBits = [];
    for (let i = 14; i >= 0; i--) fmtBits.push((FORMAT_BITS_L_MASK0 >> i) & 1);
    const coords1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
    const coords2 = [[n-1,8],[n-2,8],[n-3,8],[n-4,8],[n-5,8],[n-6,8],[n-7,8],[8,n-8],[8,n-7],[8,n-6],[8,n-5],[8,n-4],[8,n-3],[8,n-2],[8,n-1]];
    for (let i = 0; i < 15; i++) {
      mat[coords1[i][0]][coords1[i][1]] = fmtBits[i];
      mat[coords2[i][0]][coords2[i][1]] = fmtBits[i];
    }

    return mat;
  }

  function renderSvg(text, sizePx) {
    const mat = encodeMatrix(text);
    const n = mat.length;
    const quiet = 4;
    const total = n + quiet * 2;
    const px = sizePx || 184;
    const rects = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (mat[r][c] === 1) {
          rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1"/>`);
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="扫码加入房间二维码"><rect width="${total}" height="${total}" fill="#ffffff"/><g fill="#111827">${rects.join('')}</g></svg>`;
  }

  return { encodeMatrix, renderSvg };
});
