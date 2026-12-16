/* QR 코드 만들기(바이트 모드, 오류 정정 M, 1~10판). 외부 요청 없이 SVG 문자열을 돌려준다. */
(function () {
  'use strict';
  var EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BL = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5], TOT = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
  var AL = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  var mul = function (x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; };
  var rsDiv = function (d) { var r = []; for (var i = 0; i < d - 1; i++) r.push(0); r.push(1); var root = 1; for (i = 0; i < d; i++) { for (var j = 0; j < d; j++) { r[j] = mul(r[j], root); if (j + 1 < d) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; };
  var rsRem = function (data, div) { var r = div.map(function () { return 0; }); data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= mul(c, f); }); }); return r; };
  function matrix(text) {
    var bytes = [].slice.call(new TextEncoder().encode(text)), v = 1, cap; for (; v <= 10; v++) { cap = TOT[v] - EC[v] * BL[v]; if (bytes.length + (v > 9 ? 3 : 2) <= cap) break; } if (v > 10) throw new Error('QR: 주소가 너무 깁니다');
    var bits = [], put = function (x, n) { for (var i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); }; put(4, 4); put(bytes.length, v > 9 ? 16 : 8); bytes.forEach(function (b) { put(b, 8); }); put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0); for (var p = 0xEC; bits.length < cap * 8; p ^= 0xEC ^ 0x11) put(p, 8);
    var data = []; for (var i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    var nb = BL[v], raw = TOT[v], ns = nb - raw % nb, sl = Math.floor(raw / nb), blocks = [], div = rsDiv(EC[v]), k = 0, j;
    for (i = 0; i < nb; i++) { var dat = data.slice(k, k += sl - EC[v] + (i < ns ? 0 : 1)), ecc = rsRem(dat, div); if (i < ns) dat.push(null); blocks.push(dat.concat(ecc)); }
    var cw = []; for (i = 0; i < blocks[0].length; i++) for (j = 0; j < nb; j++) if (blocks[j][i] !== null) cw.push(blocks[j][i]);
    var N = v * 4 + 17, m = [], f = []; for (i = 0; i < N; i++) { m.push(new Array(N).fill(0)); f.push(new Array(N).fill(0)); }
    var set = function (x, y, d) { m[y][x] = d ? 1 : 0; f[y][x] = 1; };
    for (i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [N - 4, 3], [3, N - 4]].forEach(function (c) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var d = Math.max(Math.abs(dx), Math.abs(dy)), x = c[0] + dx, y = c[1] + dy; if (x >= 0 && x < N && y >= 0 && y < N) set(x, y, d !== 2 && d !== 4); } });
    AL[v].forEach(function (a, ai) { AL[v].forEach(function (b, bi) { var l = AL[v].length - 1; if ((!ai && !bi) || (!ai && bi === l) || (ai === l && !bi)) return; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
    var fmt = function (mask) { var d = 0 << 3 | mask, r = d; for (var i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); var b = (d << 10 | r) ^ 0x5412, g = function (i) { return (b >>> i) & 1; };
      for (i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (i = 9; i < 15; i++) set(14 - i, 8, g(i)); for (i = 0; i < 8; i++) set(N - 1 - i, 8, g(i)); for (i = 8; i < 15; i++) set(8, N - 15 + i, g(i)); set(8, N - 8, 1); };
    fmt(0); if (v >= 7) { var r = v; for (i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); var vb = v << 12 | r; for (i = 0; i < 18; i++) { var a = N - 11 + i % 3, b = Math.floor(i / 3); set(a, b, (vb >>> i) & 1); set(b, a, (vb >>> i) & 1); } }
    i = 0; for (var right = N - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (var vert = 0; vert < N; vert++) for (j = 0; j < 2; j++) { var x = right - j, up = ((right + 1) & 2) === 0, y = up ? N - 1 - vert : vert; if (!f[y][x] && i < cw.length * 8) { m[y][x] = (cw[i >>> 3] >>> (7 - (i & 7))) & 1; i++; } } }
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) if (!f[y][x] && (x * y % 3 + (x + y) % 2) % 2 === 0) m[y][x] ^= 1; // 마스크 7
    fmt(7); return m;
  }
  window.MY.qr = function (text) { var m = matrix(text), N = m.length, d = ''; m.forEach(function (r, y) { r.forEach(function (c, x) { if (c) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z'; }); }); return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (N + 8) + ' ' + (N + 8) + '" shape-rendering="crispEdges" role="img" aria-label="QR"><path fill="#fff" d="M0 0h' + (N + 8) + 'v' + (N + 8) + 'H0z"/><path fill="#0E0E0D" d="' + d + '"/></svg>'; };
})();
