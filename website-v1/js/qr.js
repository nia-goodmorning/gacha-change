/* 最小 QR Code 產生器：版本 2、容錯等級 M、位元組模式（最多 26 字元），輸出 SVG。 */
function qrSvg(text) {
  const N = 25, bits = [], put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  put(4, 4); put(text.length, 8); for (const c of text) put(c.charCodeAt(0), 8);
  put(0, Math.min(4, 224 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0xec; data.length < 28; p ^= 0xec ^ 0x11) data.push(p);
  const mul = (a, b) => { let r = 0; for (; b; b >>= 1) { if (b & 1) r ^= a; a = (a << 1) ^ (a & 128 ? 0x11d : 0); } return r; };
  let gen = [1]; for (let i = 0, a = 1; i < 16; i++, a = mul(a, 2)) { const g = gen.concat(0); gen.forEach((c, j) => g[j + 1] ^= mul(c, a)); gen = g; }
  const rem = data.concat(Array(16).fill(0)); for (let i = 0; i < 28; i++) { const f = rem[i]; if (f) gen.forEach((g, j) => rem[i + j] ^= mul(g, f)); }
  const stream = data.concat(rem.slice(28)).flatMap(b => [7, 6, 5, 4, 3, 2, 1, 0].map(i => (b >> i) & 1));
  const m = Array.from({ length: N }, () => Array(N).fill(null));
  const finder = (r, c) => { for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) if (m[r + y] && r + y < N && c + x >= 0 && c + x < N) { const d = Math.max(Math.abs(y - 3), Math.abs(x - 3)); m[r + y][c + x] = d !== 2 && d < 4 ? 1 : 0; } };
  finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
  for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) m[18 + y][18 + x] = Math.max(Math.abs(x), Math.abs(y)) !== 1 ? 1 : 0;
  for (let i = 8; i < N - 8; i++) m[6][i] = m[i][6] = i % 2 ? 0 : 1;
  let f = 0; for (let i = 0; i < 10; i++) f = (f << 1) ^ ((f >> 9) * 0x537); f = 0 ^ 0x5412; /* 等級 M、遮罩 0 */
  const fb = i => (f >> i) & 1;
  for (let i = 0; i < 15; i++) {
    const a = i < 6 ? [i, 8] : i < 8 ? [i + 1, 8] : i === 8 ? [8, 7] : [8, 14 - i];
    m[a[0]][a[1]] = fb(i);
    if (i < 8) m[8][N - 1 - i] = fb(i); else m[N - 15 + i][8] = fb(i);
  }
  m[N - 8][8] = 1;
  let k = 0, up = true;
  for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let j = 0; j < N; j++) { const r = up ? N - 1 - j : j; for (const x of [c, c - 1]) if (m[r][x] === null) m[r][x] = (stream[k++] || 0) ^ ((r + x) % 2 ? 0 : 1); } up = !up; }
  let d = ''; m.forEach((row, y) => row.forEach((v, x) => { if (v) d += `M${x + 2} ${y + 2}h1v1h-1z`; }));
  return `<svg class="qr" viewBox="0 0 29 29" role="img" aria-label="兌換 QR Code" shape-rendering="crispEdges"><rect width="29" height="29" fill="#fff"/><path fill="#3d3a39" d="${d}"/></svg>`;
}
