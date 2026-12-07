/* 자체 SVG 평면도(원본 map-fullsize의 지도 타일 대신). 좌표계 1440×788 = 1440 화면의 캔버스 실제 픽셀. 가상 데이터센터 2개 층. */
(function (root) {
  'use strict';
  var DB = root.DB;
  var ROWS = ['A', 'B', 'C', 'D'], RACK_X0 = 540, RACK_W = 40, RACK_GAP = 4, RACKS = 12, ROW_Y = { A: 150, B: 270, C: 390, D: 510 }, RACK_H = 30;
  function rackPos(id) {               // 'B-07' → 중심 좌표
    var row = id.charAt(0), n = parseInt(id.slice(2), 10) - 1;
    return { x: RACK_X0 + n * (RACK_W + RACK_GAP) + RACK_W / 2, y: ROW_Y[row] + RACK_H / 2 };
  }
  var EV_POS = { 'EV-1206-014': { floor: '2F', x: 846, y: 266 }, 'EV-1206-013': { floor: '2F', x: 1235, y: 670 }, 'EV-1206-012': { floor: '2F', x: 656, y: 525 },
    'EV-1206-011': { floor: '1F', x: 1215, y: 175 }, 'EV-1206-010': { floor: '1F', x: 920, y: 225 }, 'EV-1206-009': { floor: '1F', x: 585, y: 225 }, 'EV-1206-008': { floor: '2F', x: 1048, y: 165 } };
  var ZONE_STYLE = {
    hazard: { fill: 'url(#hatch-hazard)', stroke: '#D33637', label: '위험구역' },
    restricted: { fill: 'url(#hatch-restricted)', stroke: '#8A1F20', label: '진입 제한' },
    normal: { fill: 'rgba(255,255,255,.55)', stroke: '#B8C0C8', label: '일반' }
  };
  function esc(s) { return root.App.esc(s); }

  function defs() {
    return '<defs>' +
      '<pattern id="hatch-hazard" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="rgba(211,54,55,.07)"/><line x1="0" y1="0" x2="0" y2="10" stroke="rgba(211,54,55,.35)" stroke-width="3"/></pattern>' +
      '<pattern id="hatch-restricted" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="8" height="8" fill="rgba(138,31,32,.16)"/><line x1="0" y1="0" x2="0" y2="8" stroke="rgba(138,31,32,.6)" stroke-width="3"/></pattern>' +
      '<pattern id="hatch-blind" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="rgba(115,115,115,.45)" stroke-width="2"/></pattern>' +
      '<radialGradient id="heat-hot"><stop offset="0" stop-color="#FF2D00" stop-opacity=".85"/><stop offset=".35" stop-color="#FF8A00" stop-opacity=".55"/><stop offset=".7" stop-color="#FFD000" stop-opacity=".25"/><stop offset="1" stop-color="#FFD000" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="heat-warm"><stop offset="0" stop-color="#FF9F00" stop-opacity=".55"/><stop offset=".6" stop-color="#FFE15A" stop-opacity=".22"/><stop offset="1" stop-color="#FFE15A" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="heat-cool"><stop offset="0" stop-color="#2F7CF6" stop-opacity=".28"/><stop offset="1" stop-color="#2F7CF6" stop-opacity="0"/></radialGradient>' +
      '<marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#C14E00"/></marker>' +
      '</defs>';
  }
  var MINI = false; // 축소 평면도: 글자가 11px 미만으로 줄어 SVG 글자를 그리지 않고 HTML 범례로 대신한다
  var EDITOR = false; // 편집 화면: 캔버스가 열 폭에 맞춰 줄어드는 만큼 작은 글자(12 이하)를 키운다(배지 안 흰 글자는 배지 폭에 맞춰 12.5)
  function txt(x, y, s, o) { o = o || {}; if (MINI) return ''; if (EDITOR && (o.size || 12) <= 12) o = Object.assign({}, o, { size: o.fill === '#FFFFFF' ? 12.5 : 13.5 }); return '<text x="' + x + '" y="' + y + '" font-size="' + (o.size || 12) + '" font-weight="' + (o.w || 500) + '" fill="' + (o.fill || '#5B5B5B') + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') + ' font-family="var(--font-sans)">' + esc(s) + '</text>'; }

  function shell(floor) {
    var s = '<rect x="400" y="60" width="960" height="680" rx="6" fill="#FFFFFF" stroke="#9AA4AE" stroke-width="3"/>';
    s += txt(410, 50, floor === '2F' ? '2F 전산실 (랙 열 A~D)' : '1F 전력·배터리실', { size: 13, w: 600, fill: '#404040' });
    return s;
  }
  function racks(floor, extra, hot) {
    if (floor !== '2F') {
      var s1 = '';
      // 1F 설비 블록
      s1 += '<rect x="450" y="200" width="90" height="60" rx="3" fill="#E1E6EB" stroke="#9AA4AE"/>' + txt(495, 235, 'UPS-B', { anchor: 'middle', size: 11 });
      s1 += '<rect x="560" y="200" width="90" height="60" rx="3" fill="#E1E6EB" stroke="#9AA4AE"/>' + txt(605, 235, 'UPS-A', { anchor: 'middle', size: 11 });
      for (var b = 0; b < 5; b++) s1 += '<rect x="' + (800 + b * 50) + '" y="150" width="38" height="150" rx="3" fill="#E1E6EB" stroke="#9AA4AE"/>';
      s1 += (MINI ? '' : '<rect x="878" y="308" width="84" height="18" rx="3" fill="#FFFFFF" opacity=".92"/>') + txt(920, 321, '배터리 캐비닛', { anchor: 'middle', size: 11, fill: '#404040' });
      s1 += '<rect x="1110" y="120" width="70" height="60" rx="3" fill="#E1E6EB" stroke="#9AA4AE"/>' + txt(1145, 155, 'CRAC-1', { anchor: 'middle', size: 11 });
      s1 += '<rect x="1190" y="120" width="70" height="60" rx="3" fill="#E1E6EB" stroke="#9AA4AE"/>' + txt(1225, 155, 'CRAC-2', { anchor: 'middle', size: 11 });
      s1 += '<rect x="1270" y="120" width="60" height="60" rx="3" fill="#E1E6EB" stroke="#9AA4AE"/>' + txt(1300, 155, 'CRAC-3', { anchor: 'middle', size: 11 });
      s1 += txt(505, 470, '복도', { anchor: 'middle', size: 12, fill: '#8A8A8A' });
      return s1;
    }
    var s = '';
    ROWS.forEach(function (r) {
      s += txt(RACK_X0 - 16, ROW_Y[r] + 20, r, { anchor: 'middle', size: 13, w: 600, fill: '#404040' });
      for (var i = 0; i < RACKS; i++) {
        var id = r + '-' + (i < 9 ? '0' : '') + (i + 1);
        var x = RACK_X0 + i * (RACK_W + RACK_GAP);
        var isHot = hot && hot === id;
        s += '<rect x="' + x + '" y="' + ROW_Y[r] + '" width="' + RACK_W + '" height="' + RACK_H + '" rx="2" fill="' + (isHot ? '#FBE3D6' : '#DCE2E8') + '" stroke="' + (isHot ? '#C14E00' : '#9AA4AE') + '" stroke-width="' + (isHot ? 2 : 1) + '"/>';
        if (i % 3 === 0 || isHot) s += txt(x + RACK_W / 2, ROW_Y[r] + RACK_H + 13, id, { anchor: 'middle', size: 10, fill: isHot ? '#C14E00' : '#8A8A8A', w: isHot ? 700 : 500 });
      }
    });
    (extra || []).filter(function (r) { return r.floor === floor; }).forEach(function (r) {
      s += '<rect x="' + (r.x - 20) + '" y="' + (r.y - 15) + '" width="40" height="30" rx="2" fill="#E8F1FC" stroke="#066FD1" stroke-dasharray="3 2"/>';
    });
    return s;
  }
  function zones(floor, data, opts) {
    var s = '';
    data.zones.filter(function (z) { return z.floor === floor; }).forEach(function (z) {
      var st = ZONE_STYLE[z.type] || ZONE_STYLE.normal;
      var showFill = opts.editor || opts.layers.hazard || z.type === 'normal';
      var sel = opts.selectedZone === z.id;
      var attrs = opts.editor ? ' class="zone-hit" tabindex="0" role="button" data-zone="' + z.id + '" aria-label="' + esc(z.name) + ' 선택 (' + st.label + ')" aria-pressed="' + sel + '"' : '';
      s += '<g' + attrs + '><rect x="' + z.x + '" y="' + z.y + '" width="' + z.w + '" height="' + z.h + '" rx="4" fill="' + (showFill ? st.fill : 'rgba(255,255,255,.55)') + '" stroke="' + (sel ? '#066FD1' : showFill ? st.stroke : '#B8C0C8') + '" stroke-width="' + (sel ? 3 : z.type === 'normal' ? 1 : 2) + '"' + (z.type === 'restricted' && showFill ? ' stroke-dasharray="8 4"' : '') + '/>';
      s += txt(z.x + 10, z.y + 20, z.name, { size: 12, w: 600, fill: '#404040' });
      if (z.type !== 'normal' && showFill && !MINI) s += '<g transform="translate(' + (z.x + 10) + ',' + (z.y + 30) + ')"><rect width="' + (z.type === 'restricted' ? 74 : 62) + '" height="20" rx="4" fill="' + st.stroke + '"/>' + txt(z.type === 'restricted' ? 37 : 31, 14, st.label, { anchor: 'middle', size: 11, w: 600, fill: '#FFFFFF' }) + '</g>';
      s += '</g>';
    });
    return s;
  }
  function layerRoute(floor, data) {
    var cps = data.checkpoints.filter(function (c) { return c.floor === floor; });
    var s = '';
    if (floor === '2F') {
      s += '<path d="M500 224 H1090 V344 H500 Z" fill="none" stroke="#066FD1" stroke-width="3" stroke-dasharray="10 6" opacity=".75"/>';
      s += '<path d="M500 464 H1090 V584 H500 Z" fill="none" stroke="#008424" stroke-width="3" stroke-dasharray="10 6" opacity=".75"/>';
      s += txt(1010, 214, '경로 A', { size: 11, w: 600, fill: '#066FD1' }) + txt(1010, 454, '경로 B', { size: 11, w: 600, fill: '#008424' });
    } else {
      s += '<path d="M460 410 H1320" fill="none" stroke="#C14E00" stroke-width="3" stroke-dasharray="10 6" opacity=".75"/>' + txt(1250, 432, '경로 C', { size: 11, w: 600, fill: '#C14E00' });
    }
    var bots = DB.state().robots.filter(function (r) { return r.floor === floor; });
    cps.forEach(function (c, i) {
      // 로봇 핀(반지름 15)이 체크포인트 위에 있으면 이름을 핀 위쪽 가운데로 옮긴다
      var under = bots.some(function (r) { return Math.abs(r.x - c.x) < 24 && Math.abs(r.y - c.y) < 24; });
      s += '<circle cx="' + c.x + '" cy="' + c.y + '" r="6" fill="#FFFFFF" stroke="#404040" stroke-width="2"/>' + (under ? txt(c.x, c.y - 21, 'CP' + (i + 1), { size: 10, fill: '#5B5B5B', anchor: 'middle' }) : txt(c.x + 9, c.y - 8, 'CP' + (i + 1), { size: 10, fill: '#5B5B5B' }));
    });
    return s;
  }
  function layerCoverage(floor) {
    if (floor === '2F') {
      return '<rect x="420" y="190" width="700" height="430" rx="8" fill="rgba(0,132,36,.08)" stroke="rgba(0,132,36,.35)" stroke-dasharray="4 4"/>' +
        '<rect x="1130" y="80" width="210" height="320" rx="6" fill="url(#hatch-blind)" stroke="#8A8A8A" stroke-dasharray="4 4"/>' + txt(1145, 240, '사각지대 · 커버리지 0%', { size: 12, w: 600, fill: '#404040' }) +
        txt(520, 608, '커버리지 86%', { size: 12, w: 600, fill: '#006E1E' });
    }
    return '<rect x="430" y="380" width="900" height="60" rx="8" fill="rgba(0,132,36,.08)" stroke="rgba(0,132,36,.35)" stroke-dasharray="4 4"/>' +
      '<rect x="600" y="470" width="740" height="250" rx="6" fill="url(#hatch-blind)" stroke="#8A8A8A" stroke-dasharray="4 4"/>' + txt(620, 500, '사각지대 · 순찰 경로 없음', { size: 12, w: 600, fill: '#404040' });
  }
  function layerTemp(floor, resolvedB07) {
    if (floor === '2F') {
      return (resolvedB07 ? '<circle cx="832" cy="285" r="70" fill="url(#heat-warm)"/>' : '<circle cx="832" cy="285" r="120" fill="url(#heat-hot)"/>') +
        '<circle cx="1048" cy="165" r="70" fill="url(#heat-warm)"/><circle cx="640" cy="405" r="110" fill="url(#heat-cool)"/><circle cx="960" cy="525" r="110" fill="url(#heat-cool)"/>' +
        txt(860, 248, resolvedB07 ? 'B-07 39.0℃' : 'B-07 74.2℃', { size: 12, w: 700, fill: resolvedB07 ? '#8A5A00' : '#B03000' }) + txt(1070, 140, 'A-12 38.4℃', { size: 11, w: 600, fill: '#8A5A00' });
    }
    return '<circle cx="495" cy="230" r="90" fill="url(#heat-warm)"/><circle cx="920" cy="225" r="120" fill="url(#heat-cool)"/>' + txt(470, 190, 'UPS-B 41℃', { size: 11, w: 600, fill: '#8A5A00' });
  }
  function eventPins(floor, events, focus) {
    var s = '';
    events.forEach(function (e) {
      var p = EV_POS[e.id]; if (!p || p.floor !== floor) return;
      if (e.state === 'resolved' && focus !== e.id) return;
      var col = e.state === 'resolved' ? '#008424' : e.risk === 'critical' ? '#D33637' : e.risk === 'high' ? '#C14E00' : '#F59F00';
      if (focus === e.id) s += '<circle class="pulse" cx="' + p.x + '" cy="' + p.y + '" r="26" fill="' + col + '" opacity=".4"/>';
      s += '<g><circle cx="' + p.x + '" cy="' + p.y + '" r="11" fill="' + col + '" stroke="#fff" stroke-width="2"/><path d="M' + p.x + ' ' + (p.y - 5) + 'v5M' + p.x + ' ' + (p.y + 4) + 'v.5" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>';
      if (focus === e.id && !MINI) s += '<g transform="translate(' + (p.x + 16) + ',' + (p.y - 44) + ')"><rect width="168" height="30" rx="4" fill="#262626"/>' + txt(10, 20, e.id + ' · ' + e.type, { size: 12, w: 600, fill: '#FFFFFF' }) + '</g>';
    });
    return s;
  }
  function dispatchPath(floor, s) {
    if (floor !== '2F') return '';
    var e = DB.ev('EV-1206-014'), r = DB.robot('R-02');
    if (!e || e.state !== 'dispatched') return '';
    return '<path d="M' + r.x + ' ' + r.y + ' H1110 V344 H836 V316" fill="none" stroke="#C14E00" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#arrow)"/>' + (MINI ? '' :
      '<g transform="translate(1000,354)"><rect width="148" height="24" rx="4" fill="#C14E00"/>' + txt(74, 16, 'R-02 대응 출동 · 18m', { anchor: 'middle', size: 11, w: 600, fill: '#FFFFFF' }) + '</g>');
  }
  // 기본 위치(핀 오른쪽 위)가 랙 번호·체크포인트 이름을 가리는 로봇은 이름표를 핀 오른쪽 아래에 둔다
  var CHIP_BELOW = { 'R-02': 1, 'R-05': 1 };
  function robots(floor, list, interactive, selected) {
    var s = '';
    list.filter(function (r) { return r.floor === floor; }).forEach(function (r) {
      var S = DB.ROBOT_STATE[r.state];
      var col = { patrol: '#008424', idle: '#1877BD', charging: '#F59F00', dispatched: '#C14E00', error: '#D33637', offline: '#8A8A8A', paused: '#1877BD', estop: '#D33637', returning: '#1877BD', moving: '#008424' }[r.state];
      var attrs = interactive ? ' class="robot-pin" tabindex="0" role="button" data-robot="' + r.id + '" aria-label="' + r.id + ' ' + r.name + ' ' + S.label + ', 요약 열기"' : '';
      s += '<g' + attrs + '><g class="pin-move" style="transform:translate(' + r.x + 'px,' + r.y + 'px)">' +
        (interactive ? '<rect x="-24" y="' + (CHIP_BELOW[r.id] ? -24 : -32) + '" width="' + (42 + (r.state === 'offline' || r.state === 'dispatched' ? 98 : 84)) + '" height="56" rx="8" fill="transparent"/>' : '') +
        (selected === r.id ? '<circle r="20" fill="none" stroke="#066FD1" stroke-width="3"/>' : '') +
        '<circle class="pin-ring" r="15" fill="#FFFFFF" stroke="' + col + '" stroke-width="3"' + (r.state === 'offline' ? ' stroke-dasharray="4 3"' : '') + '/>' +
        '<circle r="8" fill="' + (r.state === 'offline' ? '#FFFFFF' : col) + '"' + (r.state === 'offline' ? ' stroke="#8A8A8A" stroke-width="2"' : '') + '/>' +
        (MINI ? '' : '<g transform="translate(18,' + (CHIP_BELOW[r.id] ? 10 : -30) + ')"><rect width="' + (r.state === 'offline' || r.state === 'dispatched' ? 98 : 84) + '" height="22" rx="4" fill="#FFFFFF" stroke="' + col + '"/>' + txt(8, 15, r.id + ' ' + S.label, { size: 11, w: 600, fill: '#262626' }) + '</g>') +
        '</g></g>';
    });
    return s;
  }

  function svg(o) {
    MINI = !!o.mini; EDITOR = !!o.editor;
    var s = DB.state();
    var data = o.data || s.floor;
    var e14 = DB.ev('EV-1206-014');
    var focusEv = o.focus ? DB.ev(o.focus) : null;
    var hot = o.floor === '2F' ? 'B-07' : null;
    var parts = [defs(), '<rect width="1440" height="788" fill="transparent"/>'];
    if (data.background) parts.push('<image href="' + data.background + '" x="400" y="60" width="960" height="680" preserveAspectRatio="xMidYMid meet" opacity=".55"/>');
    parts.push(shell(o.floor));
    if (o.layers.temp) parts.push(layerTemp(o.floor, e14 && e14.state === 'resolved'));
    parts.push(zones(o.floor, data, o));
    if (o.layers.coverage) parts.push(layerCoverage(o.floor));
    parts.push(racks(o.floor, data.extraRacks, e14 && e14.state !== 'resolved' ? hot : null));
    if (o.layers.route) parts.push(layerRoute(o.floor, data));
    if (o.highlight) { var hl = o.highlight; parts.push('<rect x="' + (hl.x - 6) + '" y="' + (hl.y - 6) + '" width="' + (hl.w + 12) + '" height="' + (hl.h + 12) + '" rx="8" fill="rgba(6,111,209,.10)" stroke="#066FD1" stroke-width="6"/>'); }
    if (!o.editor) { parts.push(eventPins(o.floor, s.events, focusEv ? focusEv.id : null)); parts.push(dispatchPath(o.floor)); }
    if (!o.editor || o.showRobots) parts.push(robots(o.floor, s.robots, !o.editor && !o.mini, o.selectedRobot));
    // 방위·축척 (축소 평면도에서는 생략)
    if (!MINI) parts.push('<g transform="translate(1320,700)"><circle r="18" fill="#FFFFFF" stroke="#9AA4AE"/><path d="M0 -12 L5 4 L0 0 L-5 4 Z" fill="#404040"/>' + txt(0, -22, 'N', { anchor: 'middle', size: 11, w: 700, fill: '#404040' }) + '</g>');
    if (!MINI) parts.push('<g transform="translate(410,762)"><path d="M0 0h100" stroke="#5B5B5B" stroke-width="2"/><path d="M0 -4v8M100 -4v8" stroke="#5B5B5B" stroke-width="2"/>' + txt(108, 4, '10 m', { size: 11 }) + '</g>');
    MINI = false; EDITOR = false;
    var w = o.mini ? '100%' : '1440';
    return '<svg class="' + (o.mini ? 'minimap' : 'floor-svg') + '" viewBox="' + (o.mini ? '390 40 990 720' : o.viewBox || '0 0 1440 788') + '" ' + (o.mini ? '' : 'width="' + w + '" height="788" ') + 'role="img" aria-label="' + o.floor + ' 평면도 — 로봇 위치와 이벤트" style="' + (o.zoom && o.zoom !== 1 ? 'width:' + (1440 * o.zoom) + 'px;height:' + (788 * o.zoom) + 'px' : '') + '">' + parts.join('') + '</svg>';
  }

  // 축소 평면도 아래 HTML 범례(읽을 수 있는 크기, 줄바꿈 허용)
  var ROBOT_COL = { patrol: '#008424', idle: '#1877BD', charging: '#F59F00', dispatched: '#C14E00', error: '#D33637', offline: '#8A8A8A', paused: '#1877BD', estop: '#D33637', returning: '#1877BD', moving: '#008424' };
  function miniLegend(o) {
    var st = DB.state(), items = [];
    if (o.focus) {
      var e = DB.ev(o.focus);
      if (e) items.push('<li><span class="ml-dot" style="background:' + (e.state === 'resolved' ? '#008424' : e.risk === 'critical' ? '#D33637' : e.risk === 'high' ? '#C14E00' : '#F59F00') + '"></span><b>' + esc(e.id) + '</b> ' + esc(e.type) + '</li>');
    }
    st.robots.filter(function (r) { return r.floor === o.floor; }).forEach(function (r) {
      var c = ROBOT_COL[r.state] || '#8A8A8A';
      items.push('<li><span class="ml-ring' + (r.state === 'offline' ? ' dashed' : '') + '" style="border-color:' + c + '"></span>' + esc(r.id) + ' ' + esc(DB.ROBOT_STATE[r.state].label) + '</li>');
    });
    if (o.route && o.floor === '2F') items.push('<li><span class="ml-line" style="border-color:#066FD1"></span>경로 A</li><li><span class="ml-line" style="border-color:#008424"></span>경로 B</li>');
    if (o.route && o.floor === '1F') items.push('<li><span class="ml-line" style="border-color:#C14E00"></span>경로 C</li>');
    return '<ul class="minimap-legend">' + items.join('') + '</ul>';
  }

  root.Floor = { svg: svg, miniLegend: miniLegend, rackPos: rackPos, EV_POS: EV_POS, ZONE_STYLE: ZONE_STYLE };
})(window);
