/* 작은 SVG 그래프(원본 ApexCharts 화면을 정적 SVG로 재현) */
(function (root) {
  'use strict';
  function scale(vals, h, pad, min, max) {
    var lo = min != null ? min : Math.min.apply(null, vals), hi = max != null ? max : Math.max.apply(null, vals);
    if (hi === lo) hi = lo + 1;
    return function (v) { return pad + (h - 2 * pad) * (1 - (v - lo) / (hi - lo)); };
  }
  function line(vals, w, h, o) {
    o = o || {};
    var y = scale(vals, h, o.pad || 4, o.min, o.max), dx = w / (vals.length - 1);
    var d = vals.map(function (v, i) { return (i ? 'L' : 'M') + (i * dx).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' ');
    var area = o.area ? '<path d="' + d + ' L' + w + ' ' + h + ' L0 ' + h + 'Z" fill="' + (o.color || '#066FD1') + '" opacity=".12"/>' : '';
    var line2 = '';
    if (o.second) {
      var d2 = o.second.map(function (v, i) { return (i ? 'L' : 'M') + (i * dx).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' ');
      line2 = '<path d="' + d2 + '" fill="none" stroke="#9AA4AE" stroke-width="1.5" stroke-dasharray="4 3"/>';
    }
    return '<svg class="chart ' + (o.cls || '') + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true" style="height:' + h + 'px">' + area + line2 +
      '<path d="' + d + '" fill="none" stroke="' + (o.color || '#066FD1') + '" stroke-width="' + (o.sw || 2) + '" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>';
  }
  function bars(vals, w, h, o) {
    o = o || {};
    var max = Math.max.apply(null, vals) || 1, n = vals.length, gap = o.gap != null ? o.gap : 3, bw = (w - gap * (n - 1)) / n;
    var s = vals.map(function (v, i) {
      var bh = Math.max(2, (h - 2) * v / max);
      var c = o.colors ? o.colors[i] : (o.color || '#066FD1');
      return '<rect x="' + (i * (bw + gap)).toFixed(1) + '" y="' + (h - bh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="1" fill="' + c + '"/>';
    }).join('');
    return '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true" style="height:' + h + 'px">' + s + '</svg>';
  }
  /* 축이 있는 누적 막대: series = [{name,color,vals}] */
  function stacked(labels, series, w, h, o) {
    o = o || {};
    var L = 34, B = 22, T = 8, n = labels.length, cw = (w - L) / n, bw = Math.min(18, cw * .55);
    var totals = labels.map(function (_, i) { return series.reduce(function (a, s) { return a + s.vals[i]; }, 0); });
    var max = o.max || Math.max.apply(null, totals) * 1.15, ph = h - B - T;
    var g = '';
    for (var k = 0; k <= 4; k++) { var yy = T + ph * k / 4; g += '<line x1="' + L + '" x2="' + w + '" y1="' + yy + '" y2="' + yy + '" stroke="#ECECEC" stroke-dasharray="3 3"/><text x="' + (L - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + Math.round(max * (1 - k / 4)) + '</text>'; }
    labels.forEach(function (lb, i) {
      var x = L + cw * i + (cw - bw) / 2, acc = 0;
      series.forEach(function (s) { var v = s.vals[i], bh = ph * v / max; if (v) g += '<rect x="' + x.toFixed(1) + '" y="' + (T + ph - acc - bh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="' + s.color + '"/>'; acc += bh; });
      if (i % (o.every || 1) === 0) g += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (h - 6) + '" text-anchor="middle">' + lb + '</text>';
    });
    return '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' + g + '</svg>';
  }
  /* 축이 있는 선 그래프 */
  function axisLine(labels, series, w, h, o) {
    o = o || {};
    var L = 34, B = 22, T = 8, ph = h - B - T, pw = w - L - 8, min = o.min, max = o.max;
    var g = '';
    for (var k = 0; k <= 4; k++) { var yy = T + ph * k / 4; g += '<line x1="' + L + '" x2="' + (w - 8) + '" y1="' + yy + '" y2="' + yy + '" stroke="#ECECEC" stroke-dasharray="3 3"/><text x="' + (L - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + Math.round(max - (max - min) * k / 4) + '</text>'; }
    var dx = pw / (labels.length - 1);
    labels.forEach(function (lb, i) { if (i % (o.every || 1) === 0) g += '<text x="' + (L + i * dx).toFixed(1) + '" y="' + (h - 6) + '" text-anchor="middle">' + lb + '</text>'; });
    series.forEach(function (s) {
      var d = s.vals.map(function (v, i) { return (i ? 'L' : 'M') + (L + i * dx).toFixed(1) + ' ' + (T + ph * (1 - (v - min) / (max - min))).toFixed(1); }).join(' ');
      g += '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2"' + (s.dash ? ' stroke-dasharray="5 4"' : '') + ' stroke-linejoin="round"/>';
    });
    return '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' + g + '</svg>';
  }
  function gauge(pct) {
    var r = 70, cx = 90, cy = 85, a0 = Math.PI * 0.8, a1 = Math.PI * 2.2, a = a0 + (a1 - a0) * pct / 100;
    function pt(t) { return (cx + r * Math.cos(t)).toFixed(1) + ' ' + (cy + r * Math.sin(t)).toFixed(1); }
    var big = (a - a0) > Math.PI ? 1 : 0, bigAll = 1;
    return '<svg viewBox="0 0 180 150" aria-hidden="true"><path d="M' + pt(a0) + ' A' + r + ' ' + r + ' 0 ' + bigAll + ' 1 ' + pt(a1) + '" fill="none" stroke="#E5E5E5" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M' + pt(a0) + ' A' + r + ' ' + r + ' 0 ' + big + ' 1 ' + pt(a) + '" fill="none" stroke="#066FD1" stroke-width="10" stroke-linecap="round"/></svg>';
  }
  root.Charts = { line: line, bars: bars, stacked: stacked, axisLine: axisLine, gauge: gauge };
})(window);
