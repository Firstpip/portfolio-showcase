/* 관로온 시연 — 공통: 저장소(localStorage 'w159944.v1'), 로그인 확인, 해시 화면 전환, 헤더(알림·계정·비상정지), 토스트, SVG 차트.
   모든 수치는 샘플 데이터다(바닥글 표기). */
(function (root) {
  'use strict';
  var KEY = 'w159944.v1';
  var App = root.App = {};

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  var DEFAULT = {
    v: 1, loggedIn: true,
    thresholds: { o2: 18, co: 25, h2s: 10, co2: 1.5, lel: 10 },
    estop: false, robotState: { 'SR-01': '대기', 'SR-02': '측정', 'SR-03': '복귀', 'SR-04': '오프라인' },
    sampler: '수납', light: true, camAngle: 0,
    cmdLog: [
      { t: '09:42:10', robot: 'SR-02', cmd: '측정 시작(상부·중부·하부)', res: 'ACK 200', st: '완료' },
      { t: '09:38:51', robot: 'SR-02', cmd: '전진 0.3 m/s', res: 'ACK 200', st: '완료' },
      { t: '09:31:06', robot: 'SR-03', cmd: '복귀', res: 'ACK 200', st: '완료' },
      { t: '09:20:44', robot: 'SR-04', cmd: '상태 요청', res: '응답 없음', st: '실패' },
      { t: '09:12:03', robot: 'SR-02', cmd: '탐사 시작(구간 B-3)', res: 'ACK 200', st: '완료' }
    ],
    notifications: [
      { id: 'n1', kind: 'bad', title: 'SR-04 통신 장애', body: '무선 신호 끊김 · 09:20 이후 응답 없음', t: '09:20', read: false },
      { id: 'n2', kind: 'warn', title: '강수 예보 — 유입 수위 주의', body: '15시 이후 시간당 12 mm 예보', t: '08:55', read: false },
      { id: 'n3', kind: 'ok', title: 'SR-02 탐사 시작', body: '구간 B-3 · 한빛시 중앙로', t: '09:12', read: true }
    ],
    exceedLog: [],
    reports: [
      { id: 'RPT-2026-118', name: '탐사 결과 보고서 · 중앙로 A구간', kind: '탐사', st: '발행', by: '김현우', date: '2026-11-28' },
      { id: 'RPT-2026-121', name: '결함 분석 보고서 · 중앙로 B-1~B-2', kind: '결함분석', st: '검토 중', by: '김현우', date: '2026-12-04' },
      { id: 'RPT-2026-122', name: '중대재해 예방 점검 보고서 · 12월 1주', kind: '중대재해 예방', st: '작성', by: '박지훈', date: '2026-12-05' }
    ],
    reportHistory: [
      { t: '2026-12-04 17:20', who: '김현우', what: 'RPT-2026-121 검토 요청' },
      { t: '2026-11-28 10:05', who: '최은정', what: 'RPT-2026-118 승인 · 발행' }
    ],
    difficulty: '보통', checklist: { c1: true, c2: true, c3: false, c4: false, c5: true, c6: false },
    roles: {}, pipeEdits: {}, sysInfo: null, sensorCal: {}
  };

  App.load = function () {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    if (!s || s.v !== 1) { s = clone(DEFAULT); App.save(s); }
    for (var k in DEFAULT) if (!(k in s)) s[k] = clone(DEFAULT[k]);
    return s;
  };
  App.save = function (s) { try { localStorage.setItem(KEY, JSON.stringify(s || App.state)); } catch (e) {} };
  App.state = App.load();
  App.commit = function () { App.save(App.state); App.emit(); };
  var subs = [];
  App.on = function (fn) { subs.push(fn); };
  App.emit = function () { subs.forEach(function (f) { f(App.state); }); };
  App.resetKey = KEY;

  /* 로그인 확인: 로그아웃 상태로 제품 화면을 열면 로그인 화면으로 */
  App.requireLogin = function () { if (!App.state.loggedIn) { location.replace('login.html'); return false; } return true; };

  /* ── 공통 유틸 ── */
  App.$ = function (s, r) { return (r || document).querySelector(s); };
  App.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  App.esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  App.icon = function (n, cls) { return '<svg class="icon ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  App.now = function () { var d = new Date(); return [d.getHours(), d.getMinutes(), d.getSeconds()].map(function (n) { return (n < 10 ? '0' : '') + n; }).join(':'); };
  App.won = function (n) { return Math.round(n).toLocaleString('ko-KR') + '원'; };
  App.reduced = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var toastT;
  App.toast = function (msg) {
    var el = document.getElementById('app-toast');
    if (!el) { el = document.createElement('div'); el.id = 'app-toast'; el.className = 'app-toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    el.innerHTML = App.icon('circle-check') + '<span>' + App.esc(msg) + '</span>';
    el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('show'); }, 2600);
  };
  App.modal = function (id) { var el = document.getElementById(id); return root.tabler.bootstrap.Modal.getOrCreateInstance(el); };
  /* 확인 대화상자(취소하면 아무것도 바뀌지 않음) */
  App.confirm = function (o) {
    var m = document.getElementById('confirm-modal');
    App.$('.cf-title', m).textContent = o.title; App.$('.cf-body', m).textContent = o.body;
    var ok = App.$('.cf-ok', m); ok.textContent = o.ok || '확인'; ok.className = 'btn cf-ok ' + (o.danger ? 'btn-danger' : 'btn-primary');
    var fresh = ok.cloneNode(true); ok.parentNode.replaceChild(fresh, ok);
    fresh.addEventListener('click', function () { App.modal('confirm-modal').hide(); o.onOk(); });
    App.modal('confirm-modal').show();
  };

  /* ── 가스 평가 ── */
  App.GAS = {
    o2: { label: 'O₂', name: '산소', unit: '%', base: { top: 20.6, mid: 20.4, bot: 20.1 }, jit: 0.1, dec: 1, low: true },
    co: { label: 'CO', name: '일산화탄소', unit: 'ppm', base: { top: 7, mid: 8, bot: 9 }, jit: 0.6, dec: 0 },
    h2s: { label: 'H₂S', name: '황화수소', unit: 'ppm', base: { top: 6.2, mid: 4.1, bot: 2.8 }, jit: 0.2, dec: 1 },
    co2: { label: 'CO₂', name: '이산화탄소', unit: '%', base: { top: 0.12, mid: 0.14, bot: 0.17 }, jit: 0.01, dec: 2 },
    lel: { label: 'LEL', name: '가연성가스', unit: '%', base: { top: 2, mid: 2, bot: 1 }, jit: 0.4, dec: 0 }
  };
  App.POS = { top: '상부', mid: '중부', bot: '하부' };
  App.live = {};
  Object.keys(App.GAS).forEach(function (g) { App.live[g] = clone(App.GAS[g].base); });
  App.fmt = function (g, v) { return Number(v).toFixed(App.GAS[g].dec); };
  App.exceeds = function (g, v) { var t = App.state.thresholds[g]; return App.GAS[g].low ? v < t : v > t; };
  /* 기준 이탈은 측정 기준값(샘플 기준점)으로 판정 — 3초 갱신의 작은 흔들림이 판정을 바꾸지 않게 */
  App.gasStatus = function (g, pos) { return App.exceeds(g, App.GAS[g].base[pos]) ? 'bad' : 'ok'; };
  App.exceedList = function () {
    var out = [];
    Object.keys(App.GAS).forEach(function (g) { ['top', 'mid', 'bot'].forEach(function (p) { if (App.gasStatus(g, p) === 'bad') out.push({ g: g, p: p, v: App.GAS[g].base[p] }); }); });
    return out;
  };
  App.alertCount = function () {
    var gases = {}; App.exceedList().forEach(function (e) { gases[e.g] = 1; });
    return 1 + Object.keys(gases).length + (App.state.estop ? 1 : 0);   // 1 = SR-04 통신 장애(샘플)
  };
  App.badge = function (kind, text) {
    var ic = { ok: 'circle-check', warn: 'alert-triangle', bad: 'alert-octagon', off: 'plug', info: 'info-circle' }[kind];
    return '<span class="st st-' + kind + '">' + App.icon(ic) + App.esc(text) + '</span>';
  };
  App.statusBadge = function (st) { return st === 'bad' ? App.badge('bad', '기준 이탈') : App.badge('ok', '정상'); };
  App.ROBOT_KIND = { '측정': 'info', '주행': 'info', '대기': 'off', '복귀': 'warn', '정지': 'warn', '오프라인': 'off', '오류': 'bad', '일시정지': 'warn' };

  /* ── 차트 (viewBox 0..100 늘림, 선 굵기 고정) ── */
  App.path = function (vals, min, max, h) {
    var n = vals.length; return vals.map(function (v, i) { var x = (i / (n - 1)) * 100, y = h - ((v - min) / (max - min)) * h; return (i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2); }).join(' ');
  };
  App.series = function (base, n, amp, seed) {
    var out = [], s = seed || 1; for (var i = 0; i < n; i++) { s = (s * 9301 + 49297) % 233280; var r = s / 233280; out.push(base + (r - .5) * 2 * amp + Math.sin(i / 3 + seed) * amp * .6); } return out;
  };
  App.spark = function (vals, o) {
    o = o || {}; var h = o.h || 40, min = o.min != null ? o.min : Math.min.apply(null, vals), max = o.max != null ? o.max : Math.max.apply(null, vals);
    if (max === min) max = min + 1;
    var d = App.path(vals, min - (max - min) * .1, max + (max - min) * .1, h), c = o.color || 'var(--tblr-primary)';
    var fill = o.fill ? '<path d="' + d + ' L100 ' + h + ' L0 ' + h + ' Z" fill="' + c + '" fill-opacity=".12" stroke="none"/>' : '';
    var extra = o.dash ? '<path d="' + App.path(o.dash, min - (max - min) * .1, max + (max - min) * .1, h) + '" fill="none" stroke="#a3a3a3" stroke-width="1.25" stroke-dasharray="3 3"/>' : '';
    return '<svg class="spark" viewBox="0 0 100 ' + h + '" preserveAspectRatio="none" style="height:' + h + 'px" aria-hidden="true">' + fill + extra + '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="2"/></svg>';
  };
  /* 축이 있는 선 그래프: lines=[{vals,color,dash}], ticks y, xlabels, threshold */
  App.lineChart = function (el, o) {
    var H = 100, min = o.min, max = o.max, grid = '', lines = '';
    o.yticks.forEach(function (t) { var y = H - (t - min) / (max - min) * H; grid += '<line x1="0" x2="100" y1="' + y + '" y2="' + y + '" stroke="#e5e5e5" stroke-dasharray="4 4"/>'; });
    o.lines.forEach(function (l) { lines += '<path d="' + App.path(l.vals, min, max, H) + '" fill="none" stroke="' + l.color + '" stroke-width="' + (l.w || 2) + '"' + (l.dash ? ' stroke-dasharray="6 4"' : '') + '/>'; });
    var th = '';
    if (o.threshold != null) { var ty = H - (o.threshold - min) / (max - min) * H; th = '<line x1="0" x2="100" y1="' + ty + '" y2="' + ty + '" stroke="#d33637" stroke-width="1.5" stroke-dasharray="6 4"/>'; }
    var tyPct = o.threshold != null ? (100 - (o.threshold - min) / (max - min) * 100) : 0;
    el.innerHTML = '<div class="chart-y">' + o.yticks.slice().reverse().map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div>' +
      '<div class="chart-area"><svg class="plot" viewBox="0 0 100 ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + App.esc(o.label || '') + '">' + grid + th + lines + '</svg>' +
      (o.threshold != null ? '<span class="threshold-tag" style="top:' + tyPct + '%">' + App.esc(o.thLabel || '') + '</span>' : '') + '</div>' +
      '<div class="chart-xwrap"><div class="chart-x">' + o.xlabels.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div></div>';
  };
  App.barChart = function (el, o) {
    var H = 100, n = o.groups.length, bw = 100 / n, inner = '', grid = '';
    o.yticks.forEach(function (t) { var y = H - (t / o.max) * H; grid += '<line x1="0" x2="100" y1="' + y + '" y2="' + y + '" stroke="#e5e5e5" stroke-dasharray="4 4"/>'; });
    o.groups.forEach(function (gv, i) {
      var y = H, L = gv.length;
      gv.forEach(function (v, k) {
        var h = v / o.max * H, x, w;
        if (o.grouped) { w = bw * .7 / L; x = i * bw + bw * .15 + k * w; w *= .82; y = H - h; } else { x = i * bw + bw * .2; w = bw * .6; y -= h; }
        inner += '<rect x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + w.toFixed(2) + '" height="' + h.toFixed(2) + '" fill="' + o.colors[k] + '"/>';
      });
    });
    var th = '';
    if (o.threshold != null) { var ty = H - o.threshold / o.max * H; th = '<line x1="0" x2="100" y1="' + ty + '" y2="' + ty + '" stroke="#d33637" stroke-width="1.5" stroke-dasharray="6 4"/>'; }
    el.innerHTML = '<div class="chart-y">' + o.yticks.slice().reverse().map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div>' +
      '<div class="chart-area"><svg class="plot" viewBox="0 0 100 ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + App.esc(o.label || '') + '">' + grid + inner + th + '</svg></div>' +
      '<div class="chart-xwrap"><div class="chart-x">' + o.xlabels.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div></div>';
  };
  App.gauge = function (pct, label) {
    var r = 70, c = Math.PI * r, off = c * (1 - pct / 100);
    return '<svg viewBox="0 0 180 104" width="180" height="104" role="img" aria-label="' + label + ' ' + pct + '%"><path d="M20 94 A70 70 0 0 1 160 94" fill="none" stroke="#e5e5e5" stroke-width="12" stroke-linecap="round"/>' +
      '<path d="M20 94 A70 70 0 0 1 160 94" fill="none" stroke="var(--tblr-primary)" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg>';
  };

  /* ── 헤더 공통: 알림·계정·로그아웃·비상정지 ── */
  App.renderNotifs = function () {
    var s = App.state, unread = s.notifications.filter(function (n) { return !n.read; }).length;
    App.$$('[data-testid=notif-count]').forEach(function (b) { b.textContent = unread; b.hidden = unread === 0; });
    var list = App.$('#notif-items'); if (!list) return;
    list.innerHTML = s.notifications.slice(0, 6).map(function (n) {
      return '<div class="list-group-item"><div class="row align-items-center g-2"><div class="col-auto"><span class="status-dot status-dot-lg ' + (n.kind === 'bad' ? 'bg-red' : n.kind === 'warn' ? 'bg-yellow' : 'bg-green') + '"></span></div>' +
        '<div class="col"><div class="fw-semibold text-body">' + App.esc(n.title) + (n.read ? '' : ' <span class="st st-info ms-1">새 알림</span>') + '</div><div class="text-secondary small mt-1">' + App.esc(n.body) + ' · ' + n.t + '</div></div></div></div>';
    }).join('');
  };
  App.initHeader = function () {
    App.renderNotifs();
    var bell = App.$('#notif-toggle');
    if (bell) bell.addEventListener('hidden.bs.dropdown', function () { App.state.notifications.forEach(function (n) { n.read = true; }); App.commit(); });
    App.$$('[data-action=logout]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); App.state.loggedIn = false; App.save(App.state); location.href = 'login.html'; });
    });
    App.$$('[data-action=soon]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); App.toast((b.getAttribute('data-name') || '이 기능') + '은(는) 협의 후 구현합니다'); }); });
    App.on(App.renderNotifs);
    /* 초기화 버튼: 바닥글 오른쪽에 둔다(떠 있으면 390에서 카드 버튼을 가림 — 보고 사항) */
    if (root.DemoKit && DemoKit.reset) {
      var b = DemoKit.reset({ confirm: '시연 데이터를 처음 상태로 되돌릴까요?', onReset: function () { localStorage.removeItem(KEY); location.href = 'index.html#/dashboard'; location.reload(); } });
      /* 데스크톱: 오른쪽 아래 떠 있는 버튼(키트 기본). 1440 미만(휴대폰 등): 바깥 여백이 좁아 스크롤 중 카드 버튼을 가리므로 바닥글 안으로 옮긴다 */
      var slot = document.getElementById('reset-slot'), mq = root.matchMedia('(max-width: 1439.98px)');
      var place = function () { if (mq.matches && slot) slot.appendChild(b); else document.body.appendChild(b); if (slot) slot.hidden = !mq.matches; };
      place(); if (mq.addEventListener) mq.addEventListener('change', place);
    }
  };
  App.notify = function (kind, title, body) {
    App.state.notifications.unshift({ id: 'n' + Date.now(), kind: kind, title: title, body: body, t: App.now().slice(0, 5), read: false });
  };

  /* ── 해시 화면 전환 ── */
  App.router = function (views, def, onShow) {
    function show() {
      var key = (location.hash.match(/^#\/([\w-]+)/) || [])[1];
      if (views.indexOf(key) < 0) key = def;
      App.$$('[data-view]').forEach(function (v) { v.hidden = v.getAttribute('data-view') !== key; });
      App.$$('[data-nav]').forEach(function (a) {
        var on = a.getAttribute('data-nav') === key; a.closest('.nav-item').classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      var col = document.getElementById('navbar-menu');
      if (col && col.classList.contains('show') && root.tabler) root.tabler.bootstrap.Collapse.getOrCreateInstance(col).hide();
      var v = App.$('[data-view=' + key + '] .page-title'); document.title = (v ? v.textContent + ' · ' : '') + '관로온';
      root.scrollTo(0, 0);
      if (onShow) onShow(key);
    }
    root.addEventListener('hashchange', show); show();
  };
})(window);
