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
    roles: {}, pipeEdits: {}, sysInfo: null, sensorCal: {},
    /* r3: 공고 기능 단추의 샘플 결과(초기화하면 모두 지워짐) */
    profiles: {}, notifPrefs: null, savedViews: [], extraMedia: [], extraTasks: [], permit: null,
    extraClients: [], extraSites: [], extraUsers: [], siteAccess: {}, fwSchedule: {}, sysLogo: '',
    sysAlert: null, sysApi: null, sysMap: null, sysKeep: null, feedback: [], pipeDrawing: {}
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
    var kind = document.body.getAttribute('data-page') || 'operator';
    App.applyProfile(kind);
    App.$$('[data-action=help]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); App.openHelp(kind); }); });
    App.$$('[data-action=notif-prefs]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); App.openNotifPrefs(); }); });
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

  /* ── 공통 입력 창(모달): 제목·본문·[취소]/[확인]. onOk가 false를 돌려주면 닫지 않는다(입력 오류) ── */
  App.formModal = function (o) {
    var id = o.id, el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div'); el.className = 'modal modal-blur'; el.id = id; el.tabIndex = -1;
      el.setAttribute('aria-labelledby', id + '-title'); el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el);
      el.addEventListener('shown.bs.modal', function () { var f = el.querySelector('[data-autofocus], .modal-body input:not([type=hidden]):not([disabled]), .modal-body select, .modal-body textarea'); if (f) f.focus(); });
    }
    el.innerHTML = '<div class="modal-dialog modal-dialog-centered' + (o.size ? ' modal-' + o.size : '') + (o.scroll ? ' modal-dialog-scrollable' : '') + '" role="document"><div class="modal-content"><form novalidate style="display:contents">' +
      '<div class="modal-header"><h5 class="modal-title" id="' + id + '-title">' + App.esc(o.title) + '</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="닫기"></button></div>' +
      '<div class="modal-body">' + o.body + '</div><div class="modal-footer">' +
      (o.ok ? '<button type="button" class="btn btn-1" data-bs-dismiss="modal">취소</button><button type="submit" class="btn btn-primary ms-auto">' + o.ok + '</button>' : '<button type="button" class="btn btn-1 ms-auto" data-bs-dismiss="modal">닫기</button>') +
      '</div></form></div></div>';
    var form = el.querySelector('form');
    form.addEventListener('submit', function (e) { e.preventDefault(); if (!o.onOk) return; if (o.onOk(form) === false) return; App.modal(id).hide(); });
    if (o.onOpen) o.onOpen(el);
    App.modal(id).show();
    return el;
  };
  /* 필수 입력 확인: 비었으면 오류 표시하고 true */
  App.invalid = function (inp, msg, bad) {
    var empty = bad != null ? bad : !String(inp.value || '').trim(), fb = inp.parentNode.querySelector('.invalid-feedback');
    if (!fb) { fb = document.createElement('div'); fb.className = 'invalid-feedback'; inp.parentNode.appendChild(fb); }
    inp.classList.toggle('is-invalid', empty); fb.textContent = empty ? msg : '';
    return empty;
  };
  /* 켜고 끄는 단추(.sw 스위치·.chk 체크·role=radio 고르기)를 한 곳에서 처리 */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tg]'); if (!t || t.disabled) return;
    if (t.getAttribute('role') === 'radio') {
      var g = t.getAttribute('data-tg');
      App.$$('[role=radio][data-tg="' + g + '"]').forEach(function (x) { x.setAttribute('aria-checked', x === t); x.classList.toggle('is-picked', x === t); });
    } else {
      var on = t.getAttribute('aria-checked') !== 'true'; t.setAttribute('aria-checked', on);
      var tx = t.querySelector('.sw-txt'); if (tx) tx.textContent = on ? '켜짐' : '꺼짐';
    }
  });
  App.pickBtn = function (g, val, img, name, on) { return '<button type="button" class="pick" role="radio" data-tg="' + g + '" data-val="' + App.esc(val) + '" aria-checked="' + !!on + '">' + (img ? '<img src="assets/img/' + img + '.webp" alt="" width="300" height="200" loading="lazy">' : '') + '<span class="pick-on">' + App.icon('check') + '</span><span class="pick-name">' + App.esc(name) + '</span></button>'; };
  App.picked = function (root, g) { var x = App.$('[role=radio][data-tg="' + g + '"][aria-checked=true]', root); return x ? x.getAttribute('data-val') : ''; };
  App.sw = function (key, on, label) { return '<button type="button" class="sw" role="switch" data-tg="1" data-k="' + key + '" aria-checked="' + !!on + '"' + (label ? ' aria-label="' + App.esc(label) + '"' : '') + '><span class="sw-txt">' + (on ? '켜짐' : '꺼짐') + '</span></button>'; };

  /* ── 내 정보(샘플 계정 2개: 관리자 이서연 / 운영자 김현우) ── */
  App.PROFILE = {
    admin: { name: '이서연', role: '시스템 관리자', org: '관로온 · 플랫폼운영팀', tel: '000-0000-0102(가상)', email: 'seoyeon.lee@gwanro-on.example', img: 'avatar-02',
      perms: ['사용자 추가·권한 변경', '발주처·현장 등록', '로봇 펌웨어 업데이트 예약', '센서 교정 기록', '탐사 데이터 내려받기', '시스템 설정 변경'],
      logins: [['2026-12-06 08:52', '관리자 · 관리 현황', '사무실 PC · Chrome', 'ok'], ['2026-12-05 17:41', '관리자 · 운영 로그', '사무실 PC · Chrome', 'ok'], ['2026-12-05 09:03', '관리자 · 사용자·권한', '노트북 · Edge', 'ok'], ['2026-12-04 22:15', '로그인 화면', '알 수 없는 기기', 'bad'], ['2026-12-04 08:47', '관리자 · 관리 현황', '사무실 PC · Chrome', 'ok']] },
    operator: { name: '김현우', role: '관제 운영자', org: '관제센터 · 관제1팀', tel: '000-0000-0101(가상)', email: 'hyunwoo.kim@gwanro-on.example', img: 'avatar-01',
      perms: ['로봇 원격 제어(SR-01~SR-04)', '비상정지 발령·해제', '가스 경고 기준값 설정', '영상 등록·분석 결과 확인', '보고서 작성·검토 요청', '작업허가서 발급'],
      logins: [['2026-12-06 09:05', '관제 · 관제 현황', '관제실 PC 2 · Chrome', 'ok'], ['2026-12-05 18:02', '관제 · 견적·보고서', '관제실 PC 2 · Chrome', 'ok'], ['2026-12-05 08:58', '관제 · 원격 제어', '관제실 PC 2 · Chrome', 'ok'], ['2026-12-04 15:20', '관제 · 가스 모니터링', '현장 태블릿 · Safari', 'ok'], ['2026-12-04 08:55', '로그인 화면', '관제실 PC 2 · Chrome', 'bad']] }
  };
  App.profile = function (k) { var p = clone(App.PROFILE[k]), e = App.state.profiles[k] || {}; for (var x in e) p[x] = e[x]; return p; };
  App.applyProfile = function (k) {
    var p = App.profile(k);
    App.$$('[data-testid=account-name]').forEach(function (e) { e.textContent = p.name; });
    App.$$('[data-account-header]').forEach(function (e) { e.textContent = p.name + ' · ' + p.role; });
  };
  App.renderProfile = function (el, k) {
    var p = App.profile(k), esc = App.esc;
    function f(id, label, v, col, extra) { return '<div class="' + (col || 'col-md-6') + '"><label class="form-label" for="me-' + id + '">' + label + '</label><input class="form-control" id="me-' + id + '" value="' + esc(v) + '"' + (extra || '') + '></div>'; }
    el.innerHTML = '<div class="row row-cards" data-component="my-profile">' +
      '<div class="col-lg-4"><div class="card"><div class="card-body p-4 text-center"><span class="avatar avatar-xl mb-3 rounded-circle" style="background-image:url(assets/img/' + p.img + '.webp)"></span>' +
        '<h3 class="m-0 mb-1 fs-2" id="me-show-name">' + esc(p.name) + '</h3><div class="text-secondary" id="me-show-org">' + esc(p.org) + '</div><div class="mt-3">' + App.badge('info', p.role) + '</div></div>' +
        '<div class="card-body border-top"><div class="subheader mb-2">담당 권한</div><ul class="list-unstyled mb-0">' + p.perms.map(function (x) { return '<li class="d-flex align-items-center gap-2 py-1">' + App.icon('circle-check', 'text-success') + esc(x) + '</li>'; }).join('') + '</ul></div></div></div>' +
      '<div class="col-lg-8"><div class="row row-cards"><div class="col-12"><form class="card" id="me-form" novalidate><div class="card-header"><div><h3 class="card-title">기본 정보</h3><p class="card-subtitle">저장하면 머리글의 이름과 이 화면에 바로 반영됩니다</p></div></div><div class="card-body"><div class="row g-3">' +
        f('name', '이름', p.name) + '<div class="col-md-6"><label class="form-label" for="me-role">역할</label><input class="form-control" id="me-role" value="' + esc(p.role) + '" disabled></div>' +
        f('org', '소속', p.org) + f('tel', '연락처', p.tel, 'col-md-6', ' inputmode="tel"') + f('email', '이메일', p.email, 'col-12', ' inputmode="email"') +
        '</div></div><div class="card-footer bg-transparent"><div class="btn-list justify-content-end"><button type="button" class="btn btn-1" id="me-cancel">취소</button><button type="submit" class="btn btn-primary" data-testid="me-save">저장</button></div></div></form></div>' +
        '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">최근 접속 기록</h3><span class="ms-auto text-secondary small">최근 5건</span></div><div class="table-responsive"><table class="table card-table table-vcenter text-nowrap"><thead><tr><th>일시</th><th>화면</th><th>접속 환경</th><th>결과</th></tr></thead><tbody>' +
        p.logins.map(function (l) { return '<tr><td class="tnum">' + l[0] + '</td><td>' + esc(l[1]) + '</td><td class="text-secondary">' + esc(l[2]) + '</td><td>' + (l[3] === 'ok' ? App.badge('ok', '성공') : App.badge('bad', '실패 · 비밀번호 오류')) + '</td></tr>'; }).join('') +
        '</tbody></table></div></div></div></div></div></div>';
    var form = App.$('#me-form', el);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = App.invalid(App.$('#me-name'), '이름을 입력하세요');
      var em = App.$('#me-email'); bad = App.invalid(em, '이메일 형식으로 입력하세요(예: name@example.com)', !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value.trim())) || bad;
      if (bad) { App.$('.is-invalid', el).focus(); return; }
      App.state.profiles[k] = { name: App.$('#me-name').value.trim(), org: App.$('#me-org').value.trim(), tel: App.$('#me-tel').value.trim(), email: em.value.trim() };
      App.commit(); App.applyProfile(k);
      App.$('#me-show-name').textContent = App.state.profiles[k].name; App.$('#me-show-org').textContent = App.state.profiles[k].org;
      App.toast('내 정보를 저장했습니다 — ' + App.state.profiles[k].name);
    });
    App.$('#me-cancel', el).addEventListener('click', function () { App.renderProfile(el, k); App.toast('변경을 취소했습니다'); });
  };

  /* ── 도움말(간단 안내) ── */
  App.openHelp = function (kind) {
    var rows = kind === 'admin'
      ? [['관리 현황', '발주처·현장·로봇·센서·사용자 수와 교정 임박 센서, 최근 경고'], ['사용자·권한', '[사용자 추가], 카드의 [권한 변경]·[접근 현장]'], ['발주처 · 현장', '[발주처 등록]·[현장 등록] 후 목록에 바로 추가'], ['로봇 · 센서', '[펌웨어 업데이트 예약], 센서 [교정 완료]'], ['탐사 데이터 · 운영 로그', '검색·정렬·필터, [CSV 다운로드]'], ['시스템 설정', '시스템 정보·알림 기준·로봇 연동·도면·보관 기간 저장']]
      : [['관제 현황', '진행 중 탐사, 가스 값, 작업자 진입 판정. [화면 저장]'], ['원격 제어', '방향·탐사 명령, 장치 제어, 명령 이력'], ['가스 모니터링', '위치별 값, [기준값 설정], 측정 이력 CSV'], ['관로·탐사구역', '구간을 누르면 관경·길이·재질'], ['영상·분석', '검색, [영상 등록], 카드를 눌러 AI 탐지 결과'], ['프로젝트·일정', '[프로젝트 등록] 후 예정 열에 추가'], ['안전·알림', '[알림 설정], [작업허가서 발급]'], ['견적·보고서', '난이도별 견적, 보고서 검토·승인, PDF']];
    App.formModal({ id: 'help-modal', title: '도움말 · ' + (kind === 'admin' ? '관리자' : '관제') + ' 화면', size: 'lg', scroll: true,
      body: '<p class="text-secondary">메뉴 하나가 화면 하나를 엽니다. 모든 값은 샘플이며, 오른쪽 아래(또는 바닥글)의 [초기화]로 처음 상태로 되돌릴 수 있습니다.</p>' +
        '<div class="table-responsive"><table class="table table-vcenter mb-3"><thead><tr><th>메뉴</th><th>할 수 있는 일</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td class="fw-medium text-nowrap">' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="subheader mb-1">급할 때</div><div>' + (kind === 'admin' ? '장애·ERROR 알림은 시스템 설정의 관리자 이메일로도 갑니다. 문의: 관제센터 내선 2100(가상).' : '머리글의 [비상정지]는 모든 운영자가 누를 수 있고, 온라인 로봇을 즉시 멈춥니다. 문의: 관제센터 내선 2100(가상).') + '</div>' });
  };

  /* ── 내 알림 설정(운영자) ── */
  App.NOTIF_DEFAULT = { gas: true, estop: true, comm: true, weather: true, report: false, screen: true, sms: true, email: false, night: '긴급만' };
  App.openNotifPrefs = function () {
    var p = App.state.notifPrefs || App.NOTIF_DEFAULT;
    var kinds = [['gas', '가스 기준 이탈', '5개 가스 중 하나라도 기준을 넘을 때'], ['estop', '비상정지 발령·해제', '누가 눌렀는지와 정지한 로봇'], ['comm', '로봇 통신 장애', '유선·무선 신호가 끊길 때'], ['weather', '기상 경고', '시간당 10 mm 이상 강수 예보'], ['report', '보고서 승인 요청', '검토 요청·승인 완료']];
    App.formModal({ id: 'notif-modal', title: '알림 설정 · ' + App.profile('operator').name, ok: '저장',
      body: '<div class="subheader mb-1">받을 알림</div><div class="list-group list-group-flush mb-3">' + kinds.map(function (k) { return '<div class="list-group-item px-0 d-flex align-items-center gap-3"><div class="flex-fill"><div class="fw-medium">' + k[1] + '</div><div class="small text-secondary">' + k[2] + '</div></div>' + App.sw(k[0], p[k[0]], k[1]) + '</div>'; }).join('') + '</div>' +
        '<div class="subheader mb-1">받는 방법</div><div class="d-flex flex-wrap gap-3 mb-3">' + [['screen', '화면 알림'], ['sms', '문자'], ['email', '이메일']].map(function (c) { return '<span class="d-inline-flex align-items-center"><button type="button" class="chk" role="checkbox" data-tg="1" data-k="' + c[0] + '" aria-checked="' + !!p[c[0]] + '" aria-labelledby="nch-' + c[0] + '"></button><span id="nch-' + c[0] + '">' + c[1] + '</span></span>'; }).join('') + '</div>' +
        '<label class="form-label" for="notif-night">야간(22~06시)</label><select class="form-select w-auto" id="notif-night">' + ['모두 받기', '긴급만', '받지 않기'].map(function (n) { return '<option' + (n === p.night ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select>',
      onOk: function (form) {
        var n = {}; App.$$('[data-k]', form).forEach(function (b) { n[b.getAttribute('data-k')] = b.getAttribute('aria-checked') === 'true'; });
        n.night = App.$('#notif-night', form).value; App.state.notifPrefs = n; App.commit();
        var on = kinds.filter(function (k) { return n[k[0]]; }).length;
        App.toast('알림 설정을 저장했습니다 — ' + kinds.length + '종 중 ' + on + '종 받음 · 야간 ' + n.night);
      } });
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
