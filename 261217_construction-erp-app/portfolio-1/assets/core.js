/* 공사이음 공용부: 저장소, 계산, 아이콘, 시트·알림, 대화. 세 화면이 함께 쓴다. */
(function () {
  'use strict';
  var KEY = 'gongsaieum.v1', TODAY = window.GS_TODAY;
  var GS = window.GS = { today: TODAY, acts: {}, compose: {} };

  /* ---------- 저장소 ---------- */
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 2) return s; } catch (e) { /* 깨진 값은 처음 상태로 */ }
    return window.GS_SEED();
  }
  var S = load();
  GS.state = function () { return S; };
  GS.save = function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { GS.toast('저장 공간이 부족합니다. 사진을 줄여 주세요'); } };
  GS.commit = function (o) { GS.save(); GS.refresh(o || {}); };
  GS.refresh = function () {};
  window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) { S = load(); GS.refresh({ remote: true }); } });
  GS.resetAll = function () { try { localStorage.removeItem(KEY); sessionStorage.clear(); } catch (e) { /* 저장 불가 환경 */ } S = window.GS_SEED(); };
  // 로그인 유지를 끄면 새로 열 때 로그인 화면. 제품 안의 페이지 이동은 이어 간다.
  (function () {
    var hop = null; try { hop = sessionStorage.getItem('gs.hop'); sessionStorage.removeItem('gs.hop'); } catch (e) { /* 무시 */ }
    if (S.session.in && !S.session.keep && !hop) { S.session.in = false; GS.save(); }
  })();
  GS.hop = function (url) { try { sessionStorage.setItem('gs.hop', '1'); } catch (e) { /* 무시 */ } location.href = url; };
  GS.tick = function () { S.clock += 1; return S.clock; };
  GS.nid = function (p) { S.seq += 1; return p + S.seq; };

  /* ---------- 표기 ---------- */
  var DAYS = '일월화수목금토';
  var esc = GS.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var won = GS.won = function (n) { return Number(n).toLocaleString('ko-KR') + '원'; };
  var time = GS.time = function (m) { var h = Math.floor(m / 60), x = h % 12 || 12; return (h < 12 ? '오전 ' : '오후 ') + x + ':' + String(m % 60).padStart(2, '0'); };
  function dt(d) { var a = d.split('.').map(Number); return new Date(a[0], a[1] - 1, a[2]); }
  GS.dow = function (d) { return DAYS[dt(d).getDay()]; };
  GS.dlong = function (d) { var a = d.split('.').map(Number); return a[1] + '월 ' + a[2] + '일 (' + GS.dow(d) + ')'; };
  GS.dshift = function (d, n) { var x = dt(d); x.setDate(x.getDate() + n); return x.getFullYear() + '.' + String(x.getMonth() + 1).padStart(2, '0') + '.' + String(x.getDate()).padStart(2, '0'); };
  GS.iso = function (d) { return d.replace(/\./g, '-'); };
  GS.dot = function (d) { return d.replace(/-/g, '.'); };
  // 글 속의 날짜는 '12월 18일', 문서와 표는 '2026.12.18'. 한 화면에서는 한 가지만 쓴다
  var dm = GS.dm = function (d) { var a = d.split('.').map(Number); return a[1] + '월 ' + a[2] + '일'; };
  GS.when = function (d, t) { return d === TODAY ? time(t) : d === GS.dshift(TODAY, -1) ? '어제' : dm(d); };

  /* ---------- 계산 ---------- */
  var co = GS.co = function () { return S.companies[S.session.company]; };
  GS.role = function () { var r = S.session.role; return co().roles.indexOf(r) < 0 ? co().roles[0] : r; };
  GS.ROLES = { site: '공사담당', hq: '본사공사관리', office: '본사일반', design: '설계관리자' };
  var P = GS.P = function (id) { return co().projects.find(function (p) { return p.id === id; }); };
  var U = GS.U = function (id) { return co().members[id] || { id: id, name: '알 수 없음', team: '', pos: '', color: '#5F6368' }; };
  GS.me = function () { return U(co().me); };
  GS.myProjects = function (role) { return co().projects.filter(function (p) { return p.roles.indexOf(role || GS.role()) >= 0; }); };
  GS.cost = function (p) { return p.baseCost + p.adjustments.filter(function (a) { return a.state === '반영됨'; }).reduce(function (s, a) { return s + a.after - a.before; }, 0); };
  GS.profit = function (p) { return p.contract - GS.cost(p); };
  GS.margin = function (p) { return p.contract ? (GS.profit(p) / p.contract * 100).toFixed(1) : '0.0'; };
  GS.avgMargin = function (ps) { var c = sum(ps, 'contract'); return c ? (ps.reduce(function (s, p) { return s + GS.profit(p); }, 0) / c * 100).toFixed(1) : '0.0'; };
  var sum = GS.sum = function (a, k) { return a.reduce(function (s, x) { return s + (typeof k === 'function' ? k(x) : x[k]); }, 0); };
  GS.vendor = function (p, v) { return p.vendors.find(function (x) { return x.id === v; }) || { name: '직영', trade: '' }; };
  GS.labor = function (p) {
    var rows = p.labor.map(function (l) {
      var v = GS.vendor(p, l.v), named = p.workers.filter(function (w) { return w.v === l.v; }).length, n = Math.max(0, named + l.adj);
      return { v: l.v, trade: v.trade, name: v.name, today: n, prev: l.prev, cum: l.prev + n, ref: l };
    });
    return { rows: rows, today: sum(rows, 'today'), prev: sum(rows, 'prev'), cum: sum(rows, 'cum') };
  };
  GS.delay = function (g) { return Math.max(0, g.act[1] - g.plan[1]); };
  GS.gstate = function (g) {
    var d = GS.delay(g), t = 17;
    if (d) return { label: d + '일 지연', tone: 'bad' };
    if (g.act[0] > t) return { label: '예정', tone: 'wait' };
    if (g.act[1] === t) return { label: '오늘 완료 예정', tone: 'go' };
    if (g.act[1] < t) return { label: '완료', tone: 'ok' };
    return { label: '진행 중', tone: 'go' };
  };
  GS.delays = function (p) { return p.gantt.filter(GS.delay).length; };
  // 문서 상태는 하나다. 반려되면 모든 역할의 '승인할'에서 빠져 올린 쪽의 '반려'로 가고, 다시 올리면 처음부터 다시 결재한다
  var own = GS.own = function (d) { return U(d.by).role; };
  GS.box = function (role, box) { return co().docs.filter(function (d) { return box === 'rejected' ? d.rejected && own(d) === role : d.boxes[role] === box && !d.done[role] && !(box === 'todo' && d.rejected); }); };
  GS.boxDone = function (role, box) { return co().docs.filter(function (d) { return box === 'rejected' ? d.resub && !d.rejected && own(d) === role : d.boxes[role] === box && d.done[role]; }); };
  function approvers(d) { return ['site', 'hq', 'office', 'design'].filter(function (r) { return d.boxes[r] === 'todo'; }); }
  GS.docState = function (d) {
    var todo = approvers(d), n = todo.filter(function (r) { return d.done[r] === '승인'; }).length;
    if (d.rejected) return { label: '반려', tone: 'bad' }; if (!todo.length) return { label: '공유 문서', tone: 'wait' };
    return n === todo.length ? { label: '승인 완료', tone: 'ok' } : n ? { label: '다음 결재 대기', tone: 'go' } : { label: '승인 대기', tone: 'wait' };
  };
  GS.alerts = function () { return co().alerts.slice().sort(function (a, b) { return a.date === b.date ? b.time - a.time : a.date < b.date ? 1 : -1; }); };
  GS.errors = function () { return S.errors.filter(function (e) { return e.co === S.session.company; }); };
  GS.costSum = function (k) { return { supply: sum(k.items, 'supply'), vat: sum(k.items, 'vat'), total: sum(k.items, 'supply') + sum(k.items, 'vat') }; };
  GS.costTitle = function (k) { return k.items[0].name + (k.items.length > 1 ? ' 외 ' + (k.items.length - 1) + '건' : ''); };
  GS.myTasks = function () { return co().tasks.filter(function (t) { return t.to === co().me && t.state !== '완료'; }); };
  GS.events = function (date, role) { return co().events.filter(function (e) { return e.date === date && e.roles.indexOf(role || GS.role()) >= 0; }).sort(function (a, b) { return a.from - b.from; }); };
  var EK = GS.EK = { site: '현장', office: '결재·회의', vendor: '자재·협력업체', design: '설계' };
  var room = GS.room = function (id) { return co().rooms.find(function (r) { return r.id === id; }); };
  GS.unread = function () { return sum(co().rooms, 'unread'); };
  GS.RT = { site: '공사방', direct: '1:1', group: '그룹', dept: '부서방' };

  /* ---------- 아이콘(직접 그린 24px 선 아이콘) ---------- */
  var I = {
    home: '<path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z"/>', building: '<path d="M5 20V5h9v15M14 9h5v11M3 20h18M8 8.5h3M8 12h3M8 15.5h3"/>',
    calendar: '<path d="M4 6h16v14H4zM4 10h16M8.5 3.5V8M15.5 3.5V8"/>', chat: '<path d="M12 4.5c4.7 0 8.5 3.1 8.5 7s-3.800 7-8.5 7c-.9 0-1.800-.1-2.600-.3L5 20.500l.6-3.700C4.300 15.500 3.500 13.600 3.500 11.500c0-3.900 3.800-7 8.500-7z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.500l1.900 2.300 3-.2.6 2.900 2.500 1.500-1.300 2.700 1 2.800-2.700 1.200-1 2.800-2.900-.6L12 20.500l-2.100-1.600-2.900.6-1-2.800-2.700-1.200 1-2.800L3 10l2.500-1.500.6-2.900 3 .2z"/>',
    bell: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4"/>', search: '<circle cx="10.800" cy="10.800" r="6.300"/><path d="m15.500 15.500 5 5"/>',
    back: '<path d="M15 4.500 7.500 12l7.500 7.500"/>', right: '<path d="m9 5 7 7-7 7"/>', down: '<path d="m5.500 9 6.500 6.500L18.500 9"/>', up: '<path d="m5.500 15 6.500-6.500 6.500 6.500"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', x: '<path d="m5 5 14 14M19 5 5 19"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', pluscircle: '<circle cx="12" cy="12" r="8.500"/><path d="M12 8v8M8 12h8"/>', minus: '<path d="M5 12h14"/>', send: '<path d="M12 19V5M6 11l6-6 6 6"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', checkcircle: '<circle cx="12" cy="12" r="8.500"/><path d="m8 12.200 2.800 2.800L16 9.500"/>',
    image: '<path d="M4 4.500h16v15H4zM4 16l5-4.500 4 3.500 2.500-2 4.500 3.500"/><circle cx="15.500" cy="8.500" r="1.400"/>', camera: '<path d="M3.500 7.500h4l1.500-2.500h6l1.500 2.500h4v12h-17z"/><circle cx="12" cy="13" r="3.500"/>', at: '<circle cx="12" cy="12" r="3.500"/><path d="M15.500 8.500V13c0 3 4.500 3 4.500-1a8 8 0 1 0-3.200 6.400"/>',
    file: '<path d="M6 3.500h8l4 4v13H6zM14 3.500v4h4M9 12h6M9 15.500h6"/>', diary: '<path d="M4 5h16v5M4 5v15h7M4 8.500h16M7 12h5M7 15.500h3M13 20l.5-2.800 5.700-5.700 2.300 2.300-5.700 5.700z"/>', people: '<circle cx="8.500" cy="8" r="3"/><circle cx="17" cy="9.500" r="2.300"/><path d="M3 19.500c0-4 2.200-6 5.500-6s5.500 2 5.500 6zM15.500 14.500c3.300-.6 5.500 1.300 5.500 5H17"/>',
    receipt: '<path d="M5 3.500h14v17l-2.300-1.700L14.300 20.500 12 18.800l-2.300 1.700-2.400-1.700L5 20.500zM8.500 8h7M8.500 12h7"/>', stamp: '<path d="M4 4.500h16v15H4zM4 7.500h16M8.500 13l2.500 2.500 4.500-4.500"/>', reply: '<path d="M10 6 4.500 11.500 10 17M4.500 11.500H14c3.500 0 5.500 2 5.500 6"/>', forward: '<path d="m14 6 5.500 5.500L14 17M19.500 11.500H10c-3.500 0-5.500 2-5.500 6"/>',
    copy: '<path d="M9 4h11v12H9zM9 8H4v12h11v-4"/>', trash: '<path d="M4.500 6.500h15M9 6.500V4h6v2.500M6.500 6.500l.8 14h9.400l.8-14M10 10.500v6M14 10.500v6"/>', info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500M12 7.500v.5"/>', dots: '<circle cx="6" cy="12" r="1.100"/><circle cx="12" cy="12" r="1.100"/><circle cx="18" cy="12" r="1.100"/>',
    newchat: '<path d="M18.500 14.500a7.500 7.500 0 0 1-9.600 3L5 19.500l.7-3.600A7.200 7.200 0 0 1 11.500 4c1.700 0 3.300.5 4.600 1.500M19 7v7M15.500 10.500h7"/>', phone: '<path d="M7 3h10v18H7zM10.500 18h3"/>', pc: '<path d="M3.500 5h17v11h-17zM12 16v3.500M8 19.500h8"/>', lock: '<path d="M5.500 10.500h13v10h-13zM8.500 10.500V7.500a3.500 3.500 0 0 1 7 0v3"/>', face: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M9 9.500v1.500M15 9.500v1.500M12 10v3h-1M9 15.500c1.800 1.500 4.200 1.500 6 0"/>',
    qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.500v2.500H14zM17.500 17.500H20V20h-2.500zM20 14v1M14 20h1"/>', warn: '<path d="M12 4 3 19.500h18zM12 10v4.500M12 16.500v.6"/>', ruler: '<path d="m4 16 12-12 4 4L8 20zM8 12l2 2M11 9l2 2M14 6l2 2"/>', layers: '<path d="m12 4 8.500 4.500L12 13 3.500 8.500zM3.500 12.500 12 17l8.500-4.500M3.500 16.200 12 20.700l8.500-4.500"/>', sync: '<path d="M19.500 12a7.500 7.500 0 0 1-13.600 4.300M4.500 12a7.500 7.500 0 0 1 13.600-4.300M18.500 3.500v4.500H14M5.500 20.500V16H10"/>', door: '<path d="M13.500 4H5v16h8.500M10 12h10.500M17 8.500l3.500 3.500-3.500 3.500"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5.300l3.500 2"/>', clip: '<path d="m18.500 11.500-6.800 6.800a4 4 0 0 1-5.700-5.700l7.400-7.400a2.700 2.700 0 0 1 3.800 3.800l-7.300 7.300a1.300 1.300 0 0 1-1.900-1.900l6.700-6.700"/>'
  };
  var ic = GS.ic = function (n, cls) { return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (I[n] || '') + '</svg>'; };
  GS.av = function (o, cls, tid) {
    var t = tid ? ' data-testid="' + tid + '"' : '';
    if (o.img) return '<span class="av ' + (cls || '') + '"' + t + '><img src="assets/img/' + o.img + '.webp" alt=""></span>';
    return '<span class="av letter ' + (cls || '') + '"' + t + ' style="background:' + (o.color || '#5F6368') + '" aria-hidden="true">' + esc((o.short || o.name || '').charAt(0)) + '</span>';
  };
  GS.img = function (n, alt, cls) { return '<img class="' + (cls || '') + '" src="assets/img/' + n + '.webp" alt="' + esc(alt || '') + '">'; };
  GS.tag = function (s) { return '<span class="tag ' + s.tone + '">' + esc(s.label) + '</span>'; };
  GS.bar = function (n) { return '<span class="bar" aria-hidden="true"><i style="width:' + n + '%"></i></span>'; };
  GS.nl = function (s) { return esc(s).replace(/\n/g, '<br>'); };

  /* ---------- 시트·확인·알림 ---------- */
  var host = function () { return document.getElementById('app-screen') || document.body; };
  var lastFocus = null, onCloseFn = null;
  function layer() { var l = document.getElementById('layer'); if (!l) { l = document.createElement('div'); l.id = 'layer'; host().appendChild(l); } return l; }
  function setInert(on) { var v = document.getElementById('view'); if (v) v.inert = on; }
  GS.sheet = function (o) {
    if (!layer().firstChild) { var a = document.activeElement; lastFocus = a && a !== document.body ? a.getAttribute('data-testid') || a.id || a.getAttribute('data-k') : null; }
    onCloseFn = o.onClose || null; var ts = document.getElementById('toast'); if (ts) ts.className = '';
    layer().innerHTML = '<div class="dim" data-act="close-sheet"></div><section class="sheet ' + (o.cls || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.title || o.label) + '">' +
      (o.title ? '<header class="sheet-h"><h2>' + esc(o.title) + '</h2><button class="ibtn" data-act="close-sheet" aria-label="닫기">' + ic('x') + '</button></header>' : '<div class="grab" aria-hidden="true"></div>') +
      '<div class="sheet-b" id="sheet-b">' + o.body + '</div>' + (o.foot ? '<footer class="sheet-f">' + o.foot + '</footer>' : '') + '</section>';
    setInert(true);
    var f = layer().querySelector(o.focus || (o.title ? '.sheet-h button' : '.sheet-b button')); if (f) f.focus({ preventScroll: true });
  };
  GS.closeSheet = function () {
    if (!layer().firstChild) return; layer().innerHTML = ''; setInert(false);
    var fn = onCloseFn; onCloseFn = null; if (fn) fn();
    if (lastFocus) { var e = document.querySelector('[data-testid="' + lastFocus + '"],[data-k="' + lastFocus + '"]') || document.getElementById(lastFocus); if (e) e.focus({ preventScroll: true }); }
  };
  var confirmCb = null;
  GS.confirm = function (o, cb) {
    confirmCb = cb; GS.sheet({ label: o.title, cls: 'confirm', focus: '.sheet-f .btn', body: '<h2>' + esc(o.title) + '</h2><p>' + GS.nl(o.text) + '</p>',
      foot: '<button class="btn line" data-act="close-sheet">' + esc(o.cancel || '취소') + '</button><button class="btn ' + (o.danger ? 'danger' : '') + '" data-act="confirm-ok" data-testid="confirm-ok">' + esc(o.ok || '확인') + '</button>' });
  };
  GS.acts['confirm-ok'] = function () { var f = confirmCb; confirmCb = null; GS.closeSheet(); if (f) f(); };
  GS.acts['close-sheet'] = function () { GS.closeSheet(); };
  var tt, pt;
  GS.toast = function (text) {
    var t = document.getElementById('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); host().appendChild(t); }
    t.textContent = text; t.className = 'on'; clearTimeout(tt); tt = setTimeout(function () { t.className = ''; }, 2500);
  };
  GS.saved = function (what) { GS.toast((what ? what + ' · ' : '') + 'ERP에 저장했습니다 ' + time(S.clock)); };
  GS.notify = function (kind, title, text, to, pid) {
    if (!S.push[kind]) return;
    co().alerts.unshift({ id: GS.nid('n'), kind: kind, title: title, text: text, date: TODAY, time: S.clock, to: to, pid: pid || '', read: false });
    var p = document.getElementById('push'); if (!p) { p = document.createElement('button'); p.id = 'push'; p.type = 'button'; host().appendChild(p); }
    p.innerHTML = '<span class="push-i">' + ic('bell') + '</span><span><b>' + esc(title) + '</b><span>' + esc(text) + '</span></span>'; p.setAttribute('data-act', 'ref'); p.setAttribute('data-to', to);
    p.className = 'on'; clearTimeout(pt); pt = setTimeout(function () { p.className = ''; }, 2500);
  };
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-act]'); if (!el || el.getAttribute('aria-disabled') === 'true') return;
    var f = GS.acts[el.getAttribute('data-act')]; if (f) { if (el.tagName === 'A') ev.preventDefault(); f(el, ev); }
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') GS.closeSheet();
    if (ev.key === 'Tab' && layer().firstChild) {
      var f = [].slice.call(layer().querySelectorAll('button,input,select,textarea,a[href]')).filter(function (x) { return x.offsetParent && !x.disabled; }); if (!f.length) return;
      if (ev.shiftKey && document.activeElement === f[0]) { ev.preventDefault(); f[f.length - 1].focus(); } else if (!ev.shiftKey && document.activeElement === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); }
    }
  });
  // 오류 문구는 값을 고치면 바로 사라진다
  GS.err = function (id, text) { var e = document.getElementById(id + '-e'), f = document.getElementById(id); if (!e || !f) return false; e.textContent = text || ''; f.setAttribute('aria-invalid', text ? 'true' : 'false'); if (text) f.focus(); return !!text; };
  document.addEventListener('input', function (ev) { var t = ev.target; if (t.id && t.getAttribute('aria-invalid') === 'true') GS.err(t.id, ''); });
  GS.field = function (id, label, control, o) { o = o || {}; return '<div class="field"><label for="' + id + '">' + esc(label) + (o.req ? ' <i>필수</i>' : '') + '</label>' + control + '<p class="err" id="' + id + '-e" role="alert"></p></div>'; };
  // 날짜·시각은 브라우저 언어와 관계없이 글자로 보이고, 고르는 일은 겹쳐 둔 native 입력이 맡는다
  function pickText(type, v) { if (!v) return type === 'date' ? '날짜 고르기' : '시각 고르기'; if (type === 'date') return v.replace(/-/g, '.'); var a = v.split(':'); return time(+a[0] * 60 + +a[1]); }
  GS.picker = function (type, id, v, attrs) { return '<span class="in dt"><span aria-hidden="true">' + pickText(type, v) + '</span>' + ic(type === 'date' ? 'calendar' : 'clock') + '<input type="' + type + '" id="' + id + '" value="' + (v || '') + '" ' + (attrs || '') + '></span>'; };
  function showPick(ev) { var t = ev.target; if (t.parentNode && t.parentNode.classList && t.parentNode.classList.contains('dt') && t.tagName === 'INPUT') t.parentNode.firstChild.textContent = pickText(t.type, t.value); }
  document.addEventListener('input', showPick); document.addEventListener('change', showPick);
  document.addEventListener('click', function (ev) { var t = ev.target; if (t.matches('.dt input') && t.showPicker) try { t.showPicker(); } catch (e) { /* 고르기 창이 없는 브라우저 */ } });
  GS.opts = function (list, cur) { return list.map(function (x) { var v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return '<option value="' + esc(v) + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); };
  GS.val = function (id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; };

  /* ---------- 카드 ---------- */
  function pr(a) { return '12.' + a[0] + (a[1] !== a[0] ? '~12.' + a[1] : ''); }
  GS.period = pr;
  GS.cardView = function (m) {
    var p = m.pid && P(m.pid), d, l;
    if (m.kind === 'delay') { var g = p.gantt[m.g]; return { kind: '공정 지연', todo: true, st: GS.gstate(g), title: g.trade + ' ' + g.work, rows: [['끝나는 날', '12월 ' + g.plan[1] + '일 → ' + g.act[1] + '일'], ['사유', g.reason]], to: '/project/' + p.id, btn: '주간 공정표 보기' }; }
    if (m.kind === 'doc') {
      d = co().docs.find(function (x) { return x.id === m.doc; }); var ds = m.done ? { label: m.done, tone: m.done === '승인' ? 'ok' : 'bad' } : m.old ? { label: '반려', tone: 'bad' } : GS.docState(d);
      return { kind: m.done ? '결재 ' + m.done + ' · ' + U(m.who).name : (m.re ? '결재 다시 올림 · ' : '결재 요청 · ') + U(d.by).name, todo: !m.done && ds.label === '승인 대기', st: ds, title: d.title, rows: (d.amount ? [['금액', won(d.amount)]] : []).concat(m.reason ? [['사유', m.reason]] : []), to: '/approval/' + d.id, btn: '문서 열기' };
    }
    if (m.kind === 'diary') { l = co().diaries.find(function (x) { return x.id === m.ref; }); return { kind: '현장일지', title: dm(l.date) + ' 현장일지', rows: [['출역', l.labor + '명 (누계 ' + l.cum + '명)'], ['금일 업무', l.today, 'one']], to: '/diary/' + l.id, btn: '일지 보기' }; }
    if (m.kind === 'cost') { l = co().costs.find(function (x) { return x.id === m.ref; }); return { kind: '현장공사비', title: GS.costTitle(l), rows: [['합계', won(GS.costSum(l).total), 'tot']], to: '/cost/' + l.id, btn: '내역 보기' }; }
    if (m.kind === 'attend') return { kind: m.out ? 'QR 퇴근' : 'QR 출근', title: m.name + (m.out ? ' 퇴근 기록' : ' 출근 기록'), rows: [[m.out ? '퇴근' : '출근', time(m.time) + ' · ' + m.company], m.out ? ['공수', m.gongsu.toFixed(1)] : ['출역 합계', m.total + '명']], to: '/labor?pid=' + m.pid, btn: '출역 보기' };
    if (m.kind === 'labor') return { kind: '출역 현황', title: p.short + ' 출역 ' + m.total + '명', rows: m.rows, to: '/labor?pid=' + m.pid, btn: '출역 보기' };
    return { kind: 'ERP', title: '', rows: [], to: '/home', btn: '열기' };
  };
  var ORDER = ['요청', '진행', '완료'], SK = { '요청': 'request', '진행': 'progress', '완료': 'done' };
  GS.stTone = function (s) { return s === '완료' ? 'ok' : s === '진행' ? 'go' : 'wait'; };
  GS.statusSeg = function (t) { return '<div class="seg" role="group" aria-label="업무 상태">' + ORDER.map(function (s) { return '<button type="button" data-act="task-state" data-id="' + t.id + '" data-s="' + s + '" data-k="ts-' + t.id + s + '" data-testid="task-status-' + SK[s] + '" aria-pressed="' + (t.state === s) + '"><span>' + (t.state === s ? ic('check') : '') + s + '</span></button>'; }).join('') + '</div>'; };
  function taskHTML(m) {
    var t = co().tasks.find(function (x) { return x.id === m.task; }); if (!t) return '';
    return '<article class="ca task"' + (m.isNew ? ' data-testid="task-card-new"' : '') + '><div class="ca-k"><span>업무 요청</span><span class="tag ' + GS.stTone(t.state) + '" data-testid="task-status">' + t.state + '</span></div><h3>' + esc(t.title) + '</h3>' + (t.quote ? '<p class="quote">' + esc(t.quote) + '</p>' : '') + '<p class="ca-2"><span><i>담당자</i>' + esc(U(t.to).name) + '</span><span><i>기한</i>' + dm(t.due) + (t.due === TODAY ? ' 오늘' : '') + '</span></p>' + GS.statusSeg(t) + '</article>';
  }
  // 처리할 카드(지연·승인 대기)는 상태 배지와 채운 버튼, 전달 카드는 글자 링크만 둔다
  function cardHTML(m) {
    var c = GS.cardView(m), at = ' data-act="ref" data-to="' + c.to + '" data-k="card-' + m.id + '"', link = '<button type="button" class="ca-l"' + at + '>' + c.btn + ic('right') + '</button>';
    return '<article class="ca' + (c.todo ? ' todo' : '') + '"' + (m.isNew && m.kind === 'diary' ? ' data-testid="card-diary-new"' : '') + '><div class="ca-k"><span>' + esc(c.kind) + '</span>' + (c.st ? GS.tag(c.st) : link) + '</div><h3>' + esc(c.title) + '</h3><dl>' + c.rows.filter(function (r) { return r[1]; }).map(function (r) { return '<div' + (r[2] ? ' class="' + r[2] + '"' : '') + '><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' + (c.todo ? '<button type="button" class="btn s"' + at + '>' + c.btn + '</button>' : c.st ? link : '') + '</article>';
  }

  /* ---------- 대화 ---------- */
  GS.preview = function (m) {
    if (!m) return ''; if (m.preview) return m.preview;
    if (m.type === 'photos') return '사진 ' + m.files.length + '장'; if (m.type === 'file') return m.file.name;
    if (m.type === 'task') { var t = co().tasks.find(function (x) { return x.id === m.task; }); return '업무 요청: ' + (t ? t.title : ''); }
    if (m.type === 'card') { var c = GS.cardView(m); return '[' + c.kind + '] ' + c.title; }
    return m.text;
  };
  GS.last = function (r) { return r.msgs[r.msgs.length - 1]; };
  GS.msgsHTML = function (r) {
    var me = co().me, out = '', pd = '', prev = null, lastText = null;
    r.msgs.forEach(function (m) { if (m.text && m.type === 'text') lastText = m.id; });
    r.msgs.forEach(function (m) {
      if (m.date !== pd) { out += '<p class="day"><span>' + GS.dlong(m.date) + '</span></p>'; pd = m.date; prev = null; }
      if (m.type === 'system') { out += '<p class="sysline">' + esc(m.text) + '</p>'; prev = null; return; }
      var card = m.type === 'card' || m.type === 'task', body = m.type === 'card' ? cardHTML(m) : m.type === 'task' ? taskHTML(m) : '';
      var mine = m.from === me, who = m.from === 'erp' ? { name: 'ERP 알림' } : U(m.from), cont = prev && prev.from === m.from && m.time - prev.time <= 10;
      var inner = card ? body : bubble(m, r, m.id === lastText);
      var side = card ? '<span class="mt">' + time(m.time) + '</span>' : '<button type="button" class="more" data-act="msg-menu" data-r="' + r.id + '" data-m="' + m.id + '" data-testid="msg-' + m.id + '-menu" aria-label="' + esc(who.name) + ' 메시지 더보기">' + ic('dots') + '<span class="mt">' + time(m.time) + '</span></button>';
      if (m.failed) side = '<span class="mt failed">전송 실패</span>';
      out += '<div class="msg ' + (mine ? 'mine' : '') + (cont ? ' cont' : '') + (card ? ' hascard' : '') + '" id="msg-' + m.id + '">' +
        (mine ? '' : cont ? '<span class="av36"></span>' : m.from === 'erp' ? '<span class="av av36 erp">ERP</span>' : GS.av(who, 'av36', 'msg-avatar')) +
        '<div class="mc">' + (mine || cont ? '' : '<p class="who">' + esc(who.name) + (who.pos ? ' <span>' + esc(who.pos) + '</span>' : '') + '</p>') + '<div class="ml">' + inner + side + '</div>' +
        (m.failed ? '<div class="fail"><button type="button" data-act="msg-drop" data-r="' + r.id + '" data-m="' + m.id + '">지우기</button><button type="button" class="b" data-act="msg-retry" data-r="' + r.id + '" data-m="' + m.id + '" data-testid="retry-' + m.id + '">' + ic('sync') + '다시 보내기</button></div>' : '') + '</div></div>';
      prev = m;
    });
    return out;
  };
  function bubble(m, r, last) {
    var h = '', src = m.reply && r.msgs.find(function (x) { return x.id === m.reply; });
    if (m.reply) h += '<button type="button" class="rq" data-act="jump" data-m="' + m.reply + '"><b>' + esc(src ? (src.from === 'erp' ? 'ERP 알림' : U(src.from).name) : '지운 메시지') + '에게 답글</b><span>' + esc(src ? GS.preview(src) : '원문이 지워졌습니다') + '</span></button>';
    if (m.fwd) h += '<p class="fwd">' + esc(m.fwd) + ' 전달</p>';
    if (m.to) h += '<p class="fwd">받는 사람 ' + m.to.map(function (x) { return esc(U(x).name); }).join(', ') + '</p>';
    if (m.type === 'photos') h += '<div class="pg n' + Math.min(m.files.length, 3) + '">' + m.files.map(function (f) { return '<button type="button" data-act="photo" data-f="' + f + '" aria-label="사진 크게 보기">' + GS.img(f, '현장 사진') + '</button>'; }).join('') + '</div>';
    if (m.type === 'file') h += '<button type="button" class="fr" data-act="file-info" data-n="' + esc(m.file.name) + '" data-s="' + esc(m.file.size) + '"><span class="fi">' + ic('file') + '</span><span><b>' + esc(m.file.name) + '</b><span>' + esc(m.file.size) + '</span></span></button>';
    if (m.text) h += '<p class="tx"' + (last && document.body.classList.contains('pc') ? ' data-testid="pc-last-message"' : '') + '>' + GS.nl(m.text) + '</p>';
    if (m.link) h += '<button type="button" class="lk" data-act="ref" data-to="' + m.link.to + '"><span><b>' + esc(m.link.kind) + '</b><span>' + esc(m.link.label) + '</span></span>' + ic('right') + '</button>';
    var n = m.confirm.length, on = m.confirm.indexOf(co().me) >= 0;
    if (n) h += '<button type="button" class="cf" data-act="msg-confirm" data-r="' + r.id + '" data-m="' + m.id + '" data-testid="confirm-' + m.id + '" data-k="cf-' + m.id + '" aria-pressed="' + on + '"><span>' + ic('check') + '확인 ' + n + '</span></button>';
    return '<div class="bubble" data-testid="' + (m.type === 'text' ? 'bubble' : 'bubble-media') + '">' + h + '</div>';
  }
  var find = GS.find = function (rid, mid) { return room(rid).msgs.find(function (m) { return m.id === mid; }); };
  var add = GS.add = function (rid, m) {
    var r = room(rid); r.msgs.push(Object.assign({ id: GS.nid('m'), from: co().me, date: TODAY, time: m.time == null ? GS.tick() : m.time, type: 'text', confirm: [] }, m));
    if (m.from === 'erp' && GS.openRoom !== rid) r.unread += 1; return GS.last(r);
  };
  GS.postCard = function (pid, o) { var p = P(pid); if (!p || !room(p.room)) return; if (o.isNew) room(p.room).msgs.forEach(function (m) { if (m.kind === o.kind) m.isNew = false; }); return add(p.room, Object.assign({ type: 'card', from: 'erp', pid: pid }, o)); };
  GS.send = function (rid, text) {
    text = text.trim(); if (!text) return; var c = GS.compose[rid] || {}, o = { text: text }; if (c.reply) o.reply = c.reply;
    if (navigator.onLine === false) { o.failed = true; S.errors.unshift({ co: S.session.company, date: TODAY, time: S.clock + 1, msg: '메시지 전송 실패: 인터넷 연결 없음', where: room(rid).name }); }
    GS.compose[rid] = { text: '', reply: null }; add(rid, o); GS.commit({ scroll: 'bottom' });
  };
  GS.composerHTML = function (r) {
    var c = GS.compose[r.id] = GS.compose[r.id] || { text: '', reply: null }, src = c.reply && find(r.id, c.reply);
    return '<form class="composer" data-r="' + r.id + '">' + (src ? '<div class="rp"><span><b>' + esc(src.from === 'erp' ? 'ERP 알림' : U(src.from).name) + '에게 답글</b><span>' + esc(GS.preview(src)) + '</span></span><button type="button" class="ibtn" data-act="reply-off" data-r="' + r.id + '" aria-label="답글 취소">' + ic('x') + '</button></div>' : '') +
      '<textarea id="composer-input" data-testid="composer-input" rows="1" placeholder="메시지를 입력해보세요" aria-label="메시지">' + esc(c.text) + '</textarea>' +
      '<div class="tools"><button type="button" class="ibtn" data-act="plus" data-r="' + r.id + '" data-testid="composer-plus" aria-label="더하기">' + ic('pluscircle') + '</button><button type="button" class="ibtn" data-act="pick-photo" data-r="' + r.id + '" data-k="t-photo" aria-label="사진 보내기">' + ic('image') + '</button><button type="button" class="ibtn" data-act="mention" data-r="' + r.id + '" data-k="t-at" aria-label="사람 부르기">' + ic('at') + '</button>' +
      '<button type="submit" class="sendb" data-testid="composer-send" aria-label="보내기"' + (c.text.trim() ? '' : ' data-empty') + '><span>' + ic('send') + '</span></button></div></form>';
  };
  document.addEventListener('submit', function (ev) { if (ev.target.matches('.composer')) { ev.preventDefault(); GS.send(ev.target.dataset.r, document.getElementById('composer-input').value); } });
  document.addEventListener('input', function (ev) { if (ev.target.id === 'composer-input') { var f = ev.target.closest('form'); GS.compose[f.dataset.r].text = ev.target.value; f.querySelector('.sendb').toggleAttribute('data-empty', !ev.target.value.trim()); grow(ev.target); } });
  document.addEventListener('keydown', function (ev) { if (ev.target.id === 'composer-input' && ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); GS.send(ev.target.closest('form').dataset.r, ev.target.value); } });
  function grow(t) { t.style.height = 'auto'; t.style.height = Math.min(112, t.scrollHeight) + 'px'; }
  GS.grow = function () { var t = document.getElementById('composer-input'); if (t) grow(t); };

  var A = GS.acts;
  function row(act, icon, label, extra, tid, sub) { return '<button type="button" class="mi" data-act="' + act + '" ' + extra + (tid ? ' data-testid="' + tid + '"' : '') + '>' + ic(icon) + '<span>' + label + '</span>' + (sub ? '<em>' + sub + '</em>' : '') + '</button>'; }
  A['msg-menu'] = function (el) {
    var r = el.dataset.r, m = find(r, el.dataset.m), x = 'data-r="' + r + '" data-m="' + m.id + '"', mine = m.from === co().me, on = m.confirm.indexOf(co().me) >= 0;
    GS.sheet({ label: '메시지 메뉴', cls: 'menu', body: '<div class="mg">' + row('task-form', 'checkcircle', '업무 요청', x, 'menu-task') + '</div><div class="mg">' +
      row('msg-confirm', 'check', on ? '확인 취소' : '확인', x, 'menu-confirm') + row('msg-readers', 'people', '확인한 사람', x, 'menu-readers', m.confirm.length + '명') + row('msg-reply', 'reply', '답글', x, 'menu-reply') + row('msg-forward', 'forward', '다른 방에 전달', x, 'menu-forward') + '</div><div class="mg">' + row('msg-copy', 'copy', '복사', x) + (mine ? row('msg-del', 'trash', '삭제', x, 'menu-delete') : '') + '</div>' });
  };
  A['msg-confirm'] = function (el) { var m = find(el.dataset.r, el.dataset.m), i = m.confirm.indexOf(co().me); if (i < 0) m.confirm.push(co().me); else m.confirm.splice(i, 1); GS.closeSheet(); GS.commit(); GS.toast(i < 0 ? '확인했습니다' : '확인을 취소했습니다'); };
  A['msg-readers'] = function (el) {
    var r = room(el.dataset.r), m = find(r.id, el.dataset.m), others = r.members.filter(function (u) { return u !== m.from; }), yes = others.filter(function (u) { return m.confirm.indexOf(u) >= 0; }), no = others.filter(function (u) { return m.confirm.indexOf(u) < 0; });
    function li(u) { return '<li class="pl">' + GS.av(U(u), 'av36') + '<span><b>' + esc(U(u).name) + '</b><span>' + esc(U(u).team + ' ' + U(u).pos) + '</span></span></li>'; }
    GS.sheet({ title: '확인한 사람', body: '<h3 class="sh">확인 ' + yes.length + '명</h3>' + (yes.length ? '<ul>' + yes.map(li).join('') + '</ul>' : '<p class="none">아직 확인한 사람이 없습니다</p>') + '<h3 class="sh">아직 확인하지 않음 ' + no.length + '명</h3><ul>' + no.map(li).join('') + '</ul>' });
  };
  A['msg-reply'] = function (el) { GS.compose[el.dataset.r] = GS.compose[el.dataset.r] || { text: '' }; GS.compose[el.dataset.r].reply = el.dataset.m; lastFocus = 'composer-input'; GS.refresh({ scroll: 'keep' }); GS.closeSheet(); };
  A['reply-off'] = function (el) { GS.compose[el.dataset.r].reply = null; GS.refresh({}); };
  A['msg-copy'] = function (el) { var t = find(el.dataset.r, el.dataset.m), s = t.text || GS.preview(t); try { if (navigator.clipboard) navigator.clipboard.writeText(s).catch(function () {}); } catch (e) { /* 권한 없음 */ } GS.closeSheet(); GS.toast('메시지를 복사했습니다'); };
  A['msg-del'] = function (el) { var r = el.dataset.r, id = el.dataset.m; GS.confirm({ title: '메시지를 삭제할까요?', text: '이 방의 모든 사람에게서 사라집니다.', ok: '삭제', danger: true }, function () { var x = room(r); x.msgs = x.msgs.filter(function (m) { return m.id !== id; }); GS.commit(); GS.toast('메시지를 삭제했습니다'); }); };
  A['msg-drop'] = function (el) { var x = room(el.dataset.r); x.msgs = x.msgs.filter(function (m) { return m.id !== el.dataset.m; }); GS.commit(); GS.toast('보내지 못한 메시지를 지웠습니다'); };
  A['msg-retry'] = function (el) {
    var r = room(el.dataset.r), m = find(r.id, el.dataset.m);
    if (navigator.onLine === false) { GS.toast('인터넷에 연결되면 다시 눌러 주세요'); return; }
    m.failed = false; m.time = GS.tick(); r.msgs = r.msgs.filter(function (x) { return x !== m; }).concat(m); GS.commit({ scroll: 'bottom' }); GS.toast('전송했습니다');
  };
  A['msg-forward'] = function (el) { GS.sheet({ title: '전달할 방', body: '<ul>' + co().rooms.filter(function (r) { return r.id !== el.dataset.r; }).map(function (r) { return '<li><button type="button" class="pl" data-act="forward-to" data-r="' + el.dataset.r + '" data-m="' + el.dataset.m + '" data-t="' + r.id + '">' + GS.av(r, 'av36') + '<span><b>' + esc(r.name) + '</b><span>' + GS.RT[r.type] + ' · ' + r.members.length + '명</span></span></button></li>'; }).join('') + '</ul>' }); };
  A['forward-to'] = function (el) { var m = find(el.dataset.r, el.dataset.m), o = { fwd: U(m.from).name, type: m.type, text: m.text }; if (m.files) o.files = m.files; if (m.file) o.file = m.file; add(el.dataset.t, o); GS.closeSheet(); GS.commit(); GS.toast(room(el.dataset.t).name + '에 전달했습니다'); };
  A.jump = function (el) { var t = document.getElementById('msg-' + el.dataset.m); if (t) { t.scrollIntoView({ block: 'center' }); t.classList.add('hit'); setTimeout(function () { t.classList.remove('hit'); }, 1500); } else GS.toast('원문이 지워졌습니다'); };
  A.photo = function (el) { GS.sheet({ title: el.dataset.t || '현장 사진', cls: 'photo', body: GS.img(el.dataset.f, el.dataset.t || '현장 사진', 'full') + (el.dataset.d ? '<p class="cap">' + esc(el.dataset.d) + '</p>' : '') }); };
  A['file-info'] = function (el) {
    var n = el.dataset.n;
    GS.sheet({ title: '파일', body: '<div class="fr big"><span class="fi">' + ic('file') + '</span><span><b>' + esc(n) + '</b><span>' + esc(el.dataset.s || '') + '</span></span></div>' + GS.filePreview(n), foot: '<button class="btn" data-act="file-save" data-n="' + esc(n) + '">기기에 저장</button>' });
  };
  A['file-save'] = function (el) { GS.closeSheet(); GS.toast(el.dataset.n + ' 저장했습니다'); };
  GS.filePreview = function (n) {
    var base = n.replace(/\.[a-z]+$/, '').replace(/ 수정본$/, ''), f = window.GS_FILES[base], dw = co().design && co().design.drawings.find(function (x) { return x.name + '_' + x.rev === base; }); if (dw) f = { plan: dw.kind, seed: dw.seed };
    if (!f) return '<p class="none">미리 볼 수 없는 파일입니다. 기기에 저장해 열어 주세요.</p>';
    if (f.plan) return '<div class="paper">' + (f.plan === 'glass' ? GS.glass(1) : GS.plan(f.seed, f.plan, f.mark)) + '</div>';
    if (f.photos) return f.photos.map(function (x) { return GS.img(x, base, 'full'); }).join('');
    var tr = function (r, t) { return '<tr>' + r.map(function (c, i) { return '<' + t + (f.r && f.r.indexOf(i) >= 0 ? ' class="r"' : '') + '>' + esc(c) + '</' + t + '>'; }).join('') + '</tr>'; };
    return '<div class="paper"><table class="mini">' + (f.note ? '<caption>' + f.note + '</caption>' : '') + tr(f.head, 'th') + f.rows.map(function (r) { return tr(r, 'td'); }).join('') + (f.foot ? tr(f.foot, 'th') : '') + '</table></div>';
  };

  /* 업무 요청 */
  A['task-form'] = function (el) {
    var r = room(el.dataset.r), m = el.dataset.m ? find(r.id, el.dataset.m) : null, base = m ? GS.preview(m) : '';
    GS.sheet({ title: '업무 요청', body: '<form id="task-f" data-r="' + r.id + '" data-m="' + (m ? m.id : '') + '">' + (m ? '<p class="quote"><b>' + esc(m.from === 'erp' ? 'ERP 알림' : U(m.from).name) + '</b>' + esc(m.text || base) + '</p>' : '') +
      GS.field('task-title', '할 일', '<input class="in" id="task-title" value="' + esc(m && m.preview ? '화장실 벽타일 수량 확인' : base.slice(0, 40)) + '" placeholder="예: 벽타일 수량 확인">', { req: 1 }) +
      '<fieldset class="field"><legend>담당자 <i>필수</i></legend><div class="who-g" id="task-who" tabindex="-1">' + r.members.map(function (u) { return '<label class="wc" data-testid="assignee-' + u + '"><input type="radio" name="to" value="' + u + '">' + GS.av(U(u), 'av36') + '<span>' + esc(U(u).name) + '</span></label>'; }).join('') + '</div><p class="err" id="task-who-e" role="alert"></p></fieldset>' +
      GS.field('task-due', '기한', GS.picker('date', 'task-due', GS.iso(TODAY), 'data-testid="task-due" min="' + GS.iso(TODAY) + '"'), { req: 1 }) + '</form>', foot: '<button class="btn" data-act="task-send" data-testid="task-submit">업무 요청 보내기</button>' });
  };
  document.addEventListener('change', function (ev) { if (ev.target.name === 'to') GS.err('task-who', ''); });
  A['task-send'] = function () {
    var f = document.getElementById('task-f'), to = f.querySelector('[name=to]:checked'), title = GS.val('task-title'), d = GS.val('task-due'), bad = false;
    if (!d) bad = GS.err('task-due', '기한을 골라 주세요'); else if (GS.dot(d) < TODAY) bad = GS.err('task-due', '오늘 이후 날짜로 골라 주세요');
    if (!to) bad = GS.err('task-who', '담당자를 골라 주세요') || true; if (!title) bad = GS.err('task-title', '할 일을 적어 주세요'); if (bad) return;
    var r = room(f.dataset.r), m = f.dataset.m && find(r.id, f.dataset.m), t = { id: GS.nid('t'), title: title, from: co().me, to: to.value, due: GS.dot(d), state: '요청', rid: r.id, quote: m ? (m.text || GS.preview(m)) : '' };
    co().tasks.unshift(t); r.msgs.forEach(function (x) { if (x.type === 'task') x.isNew = false; }); add(r.id, { type: 'task', task: t.id, isNew: true }); GS.closeSheet(); GS.commit({ scroll: 'bottom' }); GS.toast(U(t.to).name + '님에게 업무를 요청했습니다');
  };
  A['task-state'] = function (el) {
    var t = co().tasks.find(function (x) { return x.id === el.dataset.id; }); if (t.state === el.dataset.s) return; t.state = el.dataset.s; GS.tick();
    if (t.state === '완료') GS.notify('task', '업무 요청 완료', U(t.to).name + ' · ' + t.title, '/tasks', (GS.room(t.rid) || {}).pid || ''); GS.commit(); if (t.state !== '완료' || !S.push.task) GS.toast('상태를 ' + t.state + '(으)로 바꿨습니다'.replace('(으)로', t.state === '진행' ? '으로' : '로'));
  };

  /* 더하기 메뉴와 전달 */
  function tile(act, icon, label, x, tid) { return '<button type="button" class="tile" data-act="' + act + '" ' + x + (tid ? ' data-testid="' + tid + '"' : '') + '>' + ic(icon) + '<span>' + label + '</span></button>'; }
  A.plus = function (el) {
    var r = room(el.dataset.r), x = 'data-r="' + r.id + '"', pc = document.body.classList.contains('pc'), pid = r.pid || '';
    GS.sheet({ title: '보내기', cls: 'plus', body: '<h3 class="sh">대화에 올리기</h3><div class="tiles">' + tile('pick-photo', 'image', '사진', x, 'plus-photo') + tile('pick-file', 'file', '파일', x, 'plus-file') + tile('work-msg', 'at', '업무 메시지', x, 'plus-work') + tile('share-list', 'forward', '저장 업무 전달', x, 'plus-share') + '</div>' +
      '<h3 class="sh">' + (pc ? '업무 만들기' : '새로 작성') + '</h3><div class="tiles">' + (pc ? tile('task-form', 'checkcircle', '업무 요청', x, 'plus-task') : tile('compose-go', 'diary', '현장일지', x + ' data-to="/diary/new?pid=' + pid + '"', 'plus-diary') + tile('compose-go', 'receipt', '현장공사비', x + ' data-to="/cost/new?pid=' + pid + '"', 'plus-cost') + tile('compose-go', 'people', '출역 현황', x + ' data-to="/labor?pid=' + pid + '"', 'plus-labor') + tile('task-form', 'checkcircle', '업무 요청', x, 'plus-task')) + '</div>' });
  };
  A['compose-go'] = function (el) { GS.closeSheet(); GS.go(el.dataset.to); };
  A['pick-photo'] = function (el) {
    var seen = {}, list = co().photos.concat(co().gallery).filter(function (p) { if (seen[p.img]) return false; seen[p.img] = 1; return true; });
    GS.sheet({ title: '사진 고르기', body: '<div class="pick" data-r="' + el.dataset.r + '">' + list.map(function (p, i) { return '<label><input type="checkbox" name="ph" value="' + p.img + '" aria-label="' + esc(p.title) + '" data-testid="pick-' + i + '">' + GS.img(p.img, '') + '<span>' + esc(p.title) + '</span></label>'; }).join('') + '</div>' + GS.field('ph-text', '설명', '<input class="in" id="ph-text" placeholder="예: 통로 정리 마쳤습니다">'), foot: '<button class="btn" data-act="send-photo" data-testid="send-photo">보내기</button>' });
  };
  A['send-photo'] = function () { var b = document.querySelector('.pick'), f = [].map.call(b.querySelectorAll(':checked'), function (x) { return x.value; }); if (!f.length) { GS.toast('보낼 사진을 골라 주세요'); return; } add(b.dataset.r, { type: 'photos', files: f, text: GS.val('ph-text') }); GS.closeSheet(); GS.commit({ scroll: 'bottom' }); GS.toast('사진 ' + f.length + '장을 보냈습니다'); };
  A['pick-file'] = function (el) { GS.sheet({ title: '파일 고르기', body: '<ul>' + co().files.map(function (f, i) { return '<li><button type="button" class="pl" data-act="send-file" data-r="' + el.dataset.r + '" data-i="' + i + '"><span class="fi">' + ic('file') + '</span><span><b>' + esc(f.name) + '</b><span>' + f.size + '</span></span></button></li>'; }).join('') + '</ul>' }); };
  A['send-file'] = function (el) { add(el.dataset.r, { type: 'file', file: co().files[+el.dataset.i] }); GS.closeSheet(); GS.commit({ scroll: 'bottom' }); GS.toast('파일을 보냈습니다'); };
  A.mention = function (el) { var r = room(el.dataset.r); GS.sheet({ title: '사람 부르기', body: '<ul>' + r.members.filter(function (u) { return u !== co().me; }).map(function (u) { return '<li><button type="button" class="pl" data-act="mention-add" data-r="' + r.id + '" data-n="' + esc(U(u).name) + '">' + GS.av(U(u), 'av36') + '<span><b>' + esc(U(u).name) + '</b><span>' + esc(U(u).team + ' ' + U(u).pos) + '</span></span></button></li>'; }).join('') + '</ul>' }); };
  A['mention-add'] = function (el) { var c = GS.compose[el.dataset.r]; c.text = (c.text ? c.text + ' ' : '') + '@' + el.dataset.n + ' '; GS.refresh({}); lastFocus = 'composer-input'; GS.closeSheet(); };
  GS.workTargets = function (pid) {
    var o = []; GS.myProjects().concat(pid ? [P(pid)] : []).filter(function (p, i, a) { return p && a.indexOf(p) === i; }).forEach(function (p) { o.push({ kind: '공사', label: p.name, to: '/project/' + p.id }); });
    co().diaries.slice(0, 4).forEach(function (d) { o.push({ kind: '작업일지', label: GS.dlong(d.date) + ' ' + P(d.pid).short, to: '/diary/' + d.id }); });
    co().docs.filter(function (d) { return d.boxes[GS.role()]; }).slice(0, 6).forEach(function (d) { o.push({ kind: '결재문서', label: d.title, to: '/approval/' + d.id }); }); return o;
  };
  A['work-msg'] = function (el) {
    var r = room(el.dataset.r), tg = GS.workTargets(r.pid), kinds = ['공사', '작업일지', '결재문서'];
    GS.sheet({ title: '업무 메시지', body: '<form id="work-f" data-r="' + r.id + '"><fieldset class="field"><legend>받는 사람 <i>필수</i></legend><div class="who-g" id="work-to" tabindex="-1">' + r.members.filter(function (u) { return u !== co().me; }).map(function (u) { return '<label class="wc" data-testid="to-' + u + '"><input type="checkbox" name="wt" value="' + u + '">' + GS.av(U(u), 'av36') + '<span>' + esc(U(u).name) + '</span></label>'; }).join('') + '</div><p class="err" id="work-to-e" role="alert"></p></fieldset>' +
      GS.field('work-link', '관련 업무', '<select class="in" id="work-link" data-testid="work-link"><option value="">연결하지 않음</option>' + kinds.map(function (k) { return '<optgroup label="' + k + '">' + tg.map(function (t, i) { return t.kind === k ? '<option value="' + i + '">' + esc(t.label) + '</option>' : ''; }).join('') + '</optgroup>'; }).join('') + '</select>') +
      GS.field('work-text', '내용', '<textarea class="in" id="work-text" rows="3" data-testid="work-text" placeholder="전할 내용을 적어 주세요"></textarea>', { req: 1 }) + '</form>', foot: '<button class="btn" data-act="work-send" data-testid="work-send">보내기</button>' });
  };
  document.addEventListener('change', function (ev) { if (ev.target.name === 'wt') GS.err('work-to', ''); });
  A['work-send'] = function () {
    var f = document.getElementById('work-f'), r = room(f.dataset.r), to = [].map.call(f.querySelectorAll('[name=wt]:checked'), function (x) { return x.value; }), text = GS.val('work-text'), i = GS.val('work-link'), bad = false;
    if (!text) bad = GS.err('work-text', '내용을 적어 주세요'); if (!to.length) bad = GS.err('work-to', '받는 사람을 골라 주세요'); if (bad) return;
    add(r.id, { to: to, text: text, link: i === '' ? null : GS.workTargets(r.pid)[+i] }); GS.closeSheet(); GS.commit({ scroll: 'bottom' }); GS.toast('업무 메시지를 보냈습니다');
  };
  A['share-list'] = function (el) {
    var r = room(el.dataset.r), x = 'data-r="' + r.id + '"', only = function (a) { return a.pid === r.pid || !r.pid; };
    function li(k, id, icon, t, s) { return '<li><button type="button" class="pl" data-act="share-do" ' + x + ' data-kind="' + k + '" data-id="' + id + '"><span class="fi">' + ic(icon) + '</span><span><b>' + esc(t) + '</b><span>' + esc(s) + '</span></span></button></li>'; }
    var ps = r.pid ? [P(r.pid)] : GS.myProjects();
    GS.sheet({ title: '저장 업무 전달', body: '<h3 class="sh">현장일지</h3><ul>' + (co().diaries.filter(only).slice(0, 3).map(function (d) { return li('diary', d.id, 'diary', dm(d.date) + ' 현장일지', '출역 ' + d.labor + '명'); }).join('') || '<li class="none">저장한 일지가 없습니다</li>') + '</ul><h3 class="sh">출역</h3><ul>' + ps.map(function (p) { return li('labor', p.id, 'people', p.short + ' 오늘 출역', GS.labor(p).today + '명 (누계 ' + GS.labor(p).cum + '명)'); }).join('') +
      '</ul><h3 class="sh">현장공사비</h3><ul>' + (co().costs.filter(only).slice(0, 4).map(function (k) { return li('cost', k.id, 'receipt', GS.costTitle(k), dm(k.date) + ' · ' + won(GS.costSum(k).total)); }).join('') || '<li class="none">등록한 지출이 없습니다</li>') + '</ul><h3 class="sh">사진</h3><ul>' + (co().photos.filter(only).slice(0, 3).map(function (f) { return li('photo', f.id, 'image', f.title, f.trade + ' · ' + dm(f.date)); }).join('') || '<li class="none">등록한 사진이 없습니다</li>') + '</ul>' });
  };
  A['share-do'] = function (el) {
    var r = el.dataset.r, k = el.dataset.kind, id = el.dataset.id;
    if (k === 'photo') { var f = co().photos.find(function (x) { return x.id === id; }); add(r, { type: 'photos', files: [f.img], text: f.trade + ' · ' + f.title }); }
    else if (k === 'labor') GS.shareLabor(r, P(id)); else { var src = (k === 'diary' ? co().diaries : co().costs).find(function (x) { return x.id === id; }); add(r, { type: 'card', kind: k, ref: id, pid: src.pid }); }
    GS.closeSheet(); GS.commit({ scroll: 'bottom' }); GS.toast('대화방에 전달했습니다');
  };
  GS.shareLabor = function (rid, p) { var l = GS.labor(p); add(rid, { type: 'card', kind: 'labor', pid: p.id, total: l.today, cum: l.cum, rows: l.rows.filter(function (x) { return x.today; }).map(function (x) { return [x.trade, x.name + ' ' + x.today + '명']; }).concat([['누계', l.cum + '명']]) }); };

  /* 방 정보, 새 대화, 검색 */
  A['room-info'] = function (el) {
    var r = room(el.dataset.r), ph = []; r.msgs.forEach(function (m) { if (m.type === 'photos') ph = ph.concat(m.files); });
    GS.sheet({ title: r.name, body: '<ul class="sets"><li><label class="sw"><span><b>이 방 알림</b><span>' + (r.mute ? '꺼짐' : '켜짐') + '</span></span><input type="checkbox" data-sw="mute" data-r="' + r.id + '"' + (r.mute ? '' : ' checked') + ' aria-label="이 방 알림"></label></li></ul>' + (ph.length ? '<h3 class="sh">사진 ' + ph.length + '</h3><div class="strip">' + ph.slice(0, 4).map(function (f) { return '<button type="button" data-act="photo" data-f="' + f + '" aria-label="사진 크게 보기">' + GS.img(f, '') + '</button>'; }).join('') + '</div>' : '') + '<h3 class="sh">대화 상대 ' + r.members.length + '</h3><ul>' + r.members.map(function (u) { return '<li class="pl">' + GS.av(U(u), 'av36') + '<span><b>' + esc(U(u).name) + (u === co().me ? ' (나)' : '') + '</b><span>' + esc(U(u).team + ' ' + U(u).pos) + '</span></span></li>'; }).join('') + '</ul>' });
  };
  document.addEventListener('change', function (ev) { if (ev.target.dataset.sw === 'mute') { var r = room(ev.target.dataset.r); r.mute = !ev.target.checked; ev.target.parentNode.querySelector('span span').textContent = r.mute ? '꺼짐' : '켜짐'; GS.save(); } });
  A['new-room'] = function () { GS.sheet({ title: '새 대화', body: '<form id="nr-f"><p class="hint">한 명을 고르면 1:1, 여러 명을 고르면 그룹 대화가 열립니다.</p><div class="who-g" id="nr-who" tabindex="-1">' + Object.keys(co().members).filter(function (u) { return u !== co().me; }).map(function (u) { return '<label class="wc" data-testid="nr-' + u + '"><input type="checkbox" name="nr" value="' + u + '">' + GS.av(U(u), 'av36') + '<span>' + esc(U(u).name) + '</span></label>'; }).join('') + '</div><p class="err" id="nr-who-e" role="alert"></p>' + GS.field('nr-name', '그룹 이름', '<input class="in" id="nr-name" placeholder="비워 두면 구성원 이름으로 만듭니다">') + '</form>', foot: '<button class="btn" data-act="room-make" data-testid="room-make">대화 시작</button>' }); };
  document.addEventListener('change', function (ev) { if (ev.target.name === 'nr') GS.err('nr-who', ''); });
  A['room-make'] = function () { var u = [].map.call(document.querySelectorAll('[name=nr]:checked'), function (x) { return x.value; }); if (!u.length) { GS.err('nr-who', '대화할 사람을 골라 주세요'); return; } var nm = GS.val('nr-name'); GS.closeSheet(); GS.startRoom(u, nm); };
  GS.startRoom = function (u, nm) {
    var r; if (u.length === 1) r = co().rooms.find(function (x) { return x.type === 'direct' && x.members.indexOf(u[0]) >= 0; });
    if (!r) { var one = U(u[0]); r = { id: GS.nid('r'), type: u.length > 1 ? 'group' : 'direct', name: u.length > 1 ? (nm || u.map(function (x) { return U(x).name; }).join(', ')) : one.name, members: [co().me].concat(u), unread: 0, msgs: [{ id: GS.nid('m'), type: 'system', date: TODAY, time: GS.tick(), text: '대화를 시작했습니다' }] }; if (u.length > 1) r.color = '#2F6F73'; else if (one.img) r.img = one.img; else r.color = one.color; co().rooms.unshift(r); }
    GS.save(); GS.openRoomPage(r.id);
  };
  GS.mark = function (s, k) { s = esc(s); k = esc(k); return k ? s.split(k).join('<mark>' + k + '</mark>') : s; };
  GS.searchHTML = function (k, rid) {
    k = k.trim(); if (!k) return '<p class="none pad">' + (rid ? '이 방의 글과 파일을 찾습니다' : '메시지, 대화방, 파일 이름을 찾습니다') + '</p>';
    var rs = co().rooms.filter(function (r) { return !rid || r.id === rid; }), rooms = rid ? [] : rs.filter(function (r) { return r.name.indexOf(k) >= 0; }), ms = [], fs = [];
    rs.forEach(function (r) { r.msgs.forEach(function (m) { var t = m.type === 'file' ? '' : m.type === 'card' || m.type === 'task' ? GS.preview(m) : m.text || ''; if (t.indexOf(k) >= 0) ms.unshift([r, m, t]); if (m.file && m.file.name.indexOf(k) >= 0) fs.push(m.file); }); });
    if (!rid) co().files.concat(co().shared).forEach(function (f) { if (f.name.indexOf(k) >= 0 && !fs.some(function (x) { return x.name === f.name; })) fs.push(f); });
    if (!rooms.length && !ms.length && !fs.length) return '<div class="empty"><b>\'' + esc(k) + '\' 검색 결과가 없습니다</b><p>다른 낱말로 찾아보세요.</p><button type="button" class="btn line s" data-act="search-clear">검색어 지우기</button></div>';
    return (rooms.length ? '<h2 class="gh">대화방 ' + rooms.length + '</h2><ul>' + rooms.map(function (r) { return '<li><button type="button" class="pl" data-act="open-room" data-r="' + r.id + '">' + GS.av(r, 'av36') + '<span><b>' + GS.mark(r.name, k) + '</b><span>' + GS.RT[r.type] + '</span></span></button></li>'; }).join('') + '</ul>' : '') +
      (ms.length ? '<h2 class="gh">메시지 ' + ms.length + '</h2><ul>' + ms.map(function (x) { return '<li><button type="button" class="pl" data-act="open-room" data-r="' + x[0].id + '" data-m="' + x[1].id + '">' + (x[1].from === 'erp' ? '<span class="av av36 erp">ERP</span>' : GS.av(U(x[1].from), 'av36')) + '<span><b>' + esc(x[1].from === 'erp' ? 'ERP 알림' : U(x[1].from).name) + '</b><span class="two">' + GS.mark(x[2], k) + '</span><span class="sm">' + esc(x[0].name) + ' · ' + GS.when(x[1].date, x[1].time) + '</span></span></button></li>'; }).join('') + '</ul>' : '') +
      (fs.length ? '<h2 class="gh">파일 ' + fs.length + '</h2><ul>' + fs.map(function (f) { return '<li><button type="button" class="pl" data-act="file-info" data-n="' + esc(f.name) + '" data-s="' + f.size + '"><span class="fi">' + ic('file') + '</span><span><b>' + GS.mark(f.name, k) + '</b><span>' + f.size + '</span></span></button></li>'; }).join('') + '</ul>' : '');
  };

  /* ---------- 결재 ---------- */
  var WHO = { site: 'park', hq: 'lee', office: 'jung', design: 'seo' };
  GS.docHTML = function (d) {
    var st = GS.docState(d), steps = [['기안', U(d.by).name, '올림', d.date + ' ' + time(d.time)]], todo = approvers(d), at = function (r) { return d.at && d.at[r] || ''; };
    todo.forEach(function (r) { steps.push([GS.ROLES[r], U(WHO[r]).name, d.done[r] || '대기', at(r)]); });
    if (!todo.length) ['site', 'hq', 'office', 'design'].forEach(function (r) { var b = d.boxes[r]; if (b) steps.push([GS.ROLES[r], b === 'ref' ? '참조' : '수신', d.done[r] || (b === 'ref' ? '공람 전' : '접수 전'), at(r)]); });
    var refs = Object.keys(d.boxes).filter(function (r) { return d.boxes[r] === 'ref'; }).map(function (r) { return GS.ROLES[r]; });
    return '<div class="doc-h"><h2>' + esc(d.title) + '</h2><p><span>' + d.no + '</span>' + GS.tag(st) + '</p></div>' + (d.rejected ? '<p class="reason"><b>반려 사유</b>' + esc(d.reason) + '</p>' : '') +
      '<details class="acc" open><summary>' + (todo.length ? '결재선<em>' + steps.length + '단계</em>' : '공유<em>' + (steps.length - 1) + '곳</em>') + ic('down') + '</summary><ol class="steps">' + steps.map(function (s) { return '<li class="' + (/대기| 전$/.test(s[2]) ? '' : 'on') + '"><span>' + s[0] + '</span><b>' + esc(s[1]) + '</b><em>' + s[2] + '</em><i>' + s[3] + '</i></li>'; }).join('') + '</ol></details>' +
      '<details class="acc" open><summary>내용' + ic('down') + '</summary><dl class="dl"><div><dt>신청자</dt><dd>' + esc(U(d.by).name) + '<small>' + esc(U(d.by).team) + '</small></dd></div><div><dt>신청일자</dt><dd>' + d.date + '</dd></div><div><dt>문서 종류</dt><dd>' + esc(d.kind) + '</dd></div>' + (d.pid ? '<div><dt>공사</dt><dd>' + esc(P(d.pid).name) + '</dd></div>' : '') + (d.amount ? '<div><dt>금액</dt><dd class="amt">' + won(d.amount) + '</dd></div>' : '') + d.lines.map(function (l) { return '<div><dt>' + esc(l[0]) + '</dt><dd>' + esc(l[1]) + '</dd></div>'; }).join('') + (refs.length ? '<div><dt>참조</dt><dd>' + refs.join(', ') + '</dd></div>' : '') + '</dl><p class="memo">' + esc(d.memo) + '</p></details>' +
      (d.files.length ? '<h3 class="gh">첨부 ' + d.files.length + '</h3><ul>' + d.files.map(function (f) { return '<li><button type="button" class="pl" data-act="file-info" data-n="' + esc(f) + '" data-s="첨부 파일"><span class="fi">' + ic('file') + '</span><span><b>' + esc(f) + '</b></span></button></li>'; }).join('') + '</ul>' : '');
  };
  GS.docFoot = function (d) {
    var r = GS.role(), b = d.boxes[r], x = ' data-id="' + d.id + '"', bar = function (t, w) { return '<p class="donebar' + (w ? ' wait' : '') + '">' + ic(w ? 'info' : 'check') + esc(t) + '</p>'; };
    if (d.rejected && own(d) === r) return '<button class="btn" data-act="doc-fix"' + x + '>수정해서 다시 올리기</button>';
    if (d.rejected && b === 'todo' && d.done[r] !== '반려') return bar('반려된 문서입니다. 다시 올라오면 승인합니다', 1);
    if (!b) return ''; if (b === 'rejected') return d.resub ? bar('다시 올림 · ' + d.resub) : ''; if (d.done[r]) return bar(d.done[r] + ' 처리함 · ' + (d.at && d.at[r] || ''));
    return { todo: '<button class="btn line red" data-act="doc-reject"' + x + ' data-testid="doc-reject">반려</button><button class="btn" data-act="doc-approve"' + x + ' data-testid="doc-approve">승인</button>', ref: '<button class="btn" data-act="doc-view"' + x + '>공람 확인</button>', receive: '<button class="btn" data-act="doc-receive"' + x + '>접수</button>' }[b];
  };
  function D(id) { return co().docs.find(function (d) { return d.id === id; }); } GS.D = D;
  function finish(d, word, msg) {
    var r = GS.role(); d.done[r] = word; d.at = d.at || {}; d.at[r] = time(GS.tick());
    var a = d.adj && P(d.pid).adjustments.find(function (x) { return x.id === d.adj; });
    if (word === '반려') { d.rejected = true; d.reasonBy = WHO[r]; d.resub = null; if (a) a.state = '반려'; }
    if (a && GS.docState(d).label === '승인 완료') a.state = '반영됨';
    if (d.pid && (word === '승인' || word === '반려')) GS.postCard(d.pid, { kind: 'doc', doc: d.id, done: word, who: WHO[r], reason: word === '반려' ? d.reason : '', time: S.clock });
    GS.closeSheet(); GS.commit({ doc: true }); GS.saved(msg);
  }
  A['doc-approve'] = function (el) { var d = D(el.dataset.id); GS.confirm({ title: '승인할까요?', text: d.title + (d.amount ? '\n' + won(d.amount) : ''), ok: '승인' }, function () { finish(d, '승인', '승인 완료'); }); };
  A['doc-reject'] = function (el) { var d = D(el.dataset.id); GS.sheet({ title: '반려', focus: '#rej', body: '<p class="hint">' + esc(d.title) + '</p>' + GS.field('rej', '반려 사유', '<textarea class="in" id="rej" rows="3" data-testid="reject-reason" placeholder="올린 사람이 고칠 내용을 적어 주세요"></textarea>', { req: 1 }), foot: '<button class="btn danger" data-act="doc-reject-ok" data-id="' + d.id + '" data-testid="reject-ok">반려하기</button>' }); };
  A['doc-reject-ok'] = function (el) { var t = GS.val('rej'), d = D(el.dataset.id); if (!t) { GS.err('rej', '반려 사유를 적어 주세요'); return; } d.reason = t; finish(d, '반려', '반려 완료'); };
  A['doc-view'] = function (el) { var d = D(el.dataset.id); d.viewers.push(co().me); finish(d, '공람', '공람 확인'); };
  A['doc-receive'] = function (el) { finish(D(el.dataset.id), '접수', '접수 완료'); };
  function fixName(d) { if (d.id === 'D4') return '운반 영수증.jpg'; var f = (d.files[0] || d.title + '.pdf').split('.'), x = f.pop(); return f.join('.').replace(/ 수정본$/, '') + ' 수정본.' + x; }
  A['doc-fix'] = function (el) { var d = D(el.dataset.id); GS.sheet({ title: '수정해서 다시 올리기', focus: '#fix', body: '<p class="reason"><b>반려 사유</b>' + esc(d.reason) + '</p>' + (d.amount ? GS.field('fix-amt', '금액', '<input class="in num" id="fix-amt" inputmode="numeric" value="' + d.amount.toLocaleString('ko-KR') + '">') : '') + GS.field('fix-file', '첨부', '<select class="in" id="fix-file">' + GS.opts([fixName(d), '첨부하지 않음']) + '</select>') + GS.field('fix', '수정한 내용', '<textarea class="in" id="fix" rows="3" placeholder="무엇을 고쳤는지 적어 주세요">' + (d.id === 'D4' ? '운반 영수증을 붙였습니다' : '') + '</textarea>', { req: 1 }), foot: '<button class="btn" data-act="doc-fix-ok" data-id="' + d.id + '" data-testid="fix-ok">다시 올리기</button>' }); };
  A['doc-fix-ok'] = function (el) {
    var d = D(el.dataset.id), t = GS.val('fix'), f = GS.val('fix-file'), amt = document.getElementById('fix-amt'); if (!t) { GS.err('fix', '수정한 내용을 적어 주세요'); return; }
    if (amt) { var n = +amt.value.replace(/\D/g, ''); if (!n) { GS.err('fix-amt', '금액을 적어 주세요'); return; } d.amount = n; } if (f && f !== '첨부하지 않음' && d.files.indexOf(f) < 0) d.files.push(f); d.memo = t;
    d.rejected = false; d.resub = time(GS.tick()); d.date = TODAY; d.time = S.clock; d.at = d.at || {}; approvers(d).forEach(function (r) { delete d.done[r]; delete d.at[r]; });
    if (d.adj) P(d.pid).adjustments.find(function (x) { return x.id === d.adj; }).state = '결재 중';
    if (d.pid) { room(P(d.pid).room).msgs.forEach(function (m) { if (m.kind === 'doc' && m.doc === d.id && !m.done) m.old = true; }); GS.postCard(d.pid, { kind: 'doc', doc: d.id, re: true, time: S.clock }); }
    GS.closeSheet(); GS.commit({ doc: true }); GS.saved('다시 올림');
  };

  /* ---------- 도면(직접 그린 SVG) ---------- */
  GS.plan = function (seed, kind, mark) {
    var a = 92 + (seed * 17) % 46, b = 58 + (seed * 11) % 30, s = '<svg class="plan" viewBox="0 0 240 160" role="img" aria-label="도면"><rect width="240" height="160" fill="#fff"/>';
    var W = 'stroke="#1B1C1E" stroke-width="3" fill="none"', t = 'stroke="#6E7278" stroke-width="1" fill="none"';
    if (kind === 'elev') { s += '<path d="M24 128h192M24 36h192M24 36v92M216 36v92" ' + W + '/>'; for (var i = 1; i < 8; i++) s += '<path d="M' + (24 + i * 24) + ' 36v92" ' + t + '/>'; for (i = 1; i < 4; i++) s += '<path d="M24 ' + (36 + i * 23) + 'h192" ' + t + '/>'; s += '<rect x="' + (40 + seed * 9 % 90) + '" y="66" width="38" height="62" fill="#fff" stroke="#1B1C1E" stroke-width="2"/>'; }
    else {
      s += '<path d="M24 26h192v102H24z" ' + W + '/><path d="M' + a + ' 26v' + (b - 12) + 'M' + a + ' ' + (b + 34) + 'V128M' + a + ' ' + (b + 14) + 'H216" ' + W + '/><path d="M' + a + ' ' + (b + 14) + 'a20 20 0 0 1 20 20" ' + t + '/><path d="M40 26h30M150 128h36" stroke="#fff" stroke-width="3"/><path d="M40 24.500h30M40 27.500h30M150 126.500h36M150 129.500h36" ' + t + '/>';
      if (kind === 'ceil') for (i = 0; i < 12; i++) s += '<circle cx="' + (40 + (i % 6) * 32) + '" cy="' + (48 + Math.floor(i / 6) * 56) + '" r="4" ' + t + '/>';
      if (kind === 'furn') s += '<rect x="36" y="44" width="34" height="16" ' + t + '/><rect x="36" y="84" width="20" height="28" ' + t + '/><rect x="170" y="40" width="32" height="18" ' + t + '/><circle cx="186" cy="' + (b + 34) + '" r="10" ' + t + '/>';
      if (kind === 'elec') s += '<path d="M34 116H' + (a - 10) + 'V40H204V' + (b + 4) + '" stroke="#0068D6" stroke-width="1.600" fill="none" stroke-dasharray="5 3"/><circle cx="34" cy="116" r="4" fill="#0068D6"/><circle cx="204" cy="' + (b + 4) + '" r="4" fill="#0068D6"/>';
      if (mark === 'before' || mark === 'after') { var x = mark === 'before' ? 160 : 152; s += '<path d="M160 ' + (b + 14) + 'V128" stroke="#C9CDD3" stroke-width="3" stroke-dasharray="4 3"/><path d="M' + x + ' ' + (b + 14) + 'V128" stroke="' + (mark === 'after' ? '#0068D6' : '#1B1C1E') + '" stroke-width="4"/><text x="' + (x + 8) + '" y="112" font-size="11" fill="#1B1C1E">' + (mark === 'before' ? '2,700' : '2,600') + '</text>'; }
    }
    return s + '<path d="M24 142h192M24 138v8M216 138v8M' + a + ' 138v8" ' + t + '/><text x="120" y="155" text-anchor="middle" font-size="10" fill="#5F6368">' + (8 + seed % 5) + ',' + (2 + seed % 7) + '00</text></svg>';
  };

  GS.glass = function (a) { return '<svg class="plan" viewBox="0 0 240 160" role="img" aria-label="유리 파티션"><rect width="240" height="160" fill="#fff"/><path d="M24 130h192M24 26h192" stroke="#1B1C1E" stroke-width="3"/><path d="M40 28v100M98 28v100M156 28v100M204 28v100" stroke="#1B1C1E" stroke-width="2"/><path d="M50 60l30-24M108 66l36-30M166 60l26-22" stroke="#C9CDD3" stroke-width="2"/>' + (a ? '<path d="M41 76h162v52H41z" fill="#CCDCFD" opacity=".8"/><path d="M98 76v52M156 76v52" stroke="#1B1C1E" stroke-width="2"/><text x="120" y="148" font-size="11" text-anchor="middle" fill="#1B1C1E">하부 1,050 반투명</text>' : '<text x="120" y="148" font-size="11" text-anchor="middle" fill="#1B1C1E">전체 투명</text>') + '</svg>'; };

  /* ---------- 로그아웃 ---------- */
  A.logout = function () { GS.confirm({ title: '로그아웃할까요?', text: '이 기기에서 ' + GS.me().name + ' 계정을 로그아웃합니다.\n작성 중이던 일지는 임시 저장됩니다.', ok: '로그아웃' }, function () { S.session.in = false; GS.save(); GS.afterLogout(); }); };
  A.company = function () { GS.sheet({ title: '소속 회사', body: '<p class="hint">회사를 바꾸면 공사·대화·결재가 모두 그 회사 것으로 바뀝니다.</p><ul>' + Object.keys(S.companies).map(function (c) { var x = S.companies[c], on = c === S.session.company; return '<li><button type="button" class="pl" data-act="company-set" data-c="' + c + '" data-testid="company-' + c + '" aria-pressed="' + on + '"><span class="av av36 letter" style="background:' + (c === 'NURI01' ? '#0068D6' : '#4C6A58') + '">' + x.name.charAt(0) + '</span><span><b>' + x.name + '</b><span>' + c + ' · 공사 ' + x.projects.length + '건 · 대화방 ' + x.rooms.length + '개</span></span>' + (on ? ic('check', 'on') : '') + '</button></li>'; }).join('') + '</ul>' }); };
  A['company-set'] = function (el) { S.session.company = el.dataset.c; GS.closeSheet(); GS.save(); GS.afterCompany(); GS.toast(co().name + '(으)로 바꿨습니다'.replace('(으)로', /[가-힣]$/.test(co().name) && (co().name.charCodeAt(co().name.length - 1) - 44032) % 28 && (co().name.charCodeAt(co().name.length - 1) - 44032) % 28 !== 8 ? '으로' : '로')); };
  GS.privacy = function (kind) { return '<div class="prose"><p>' + (kind === 'qr' ? '출퇴근 기록을 위해 아래 정보를 받습니다. 앱 설치나 회원가입은 없습니다.' : '공사이음은 업무 대화와 ERP 업무 처리를 위해 아래 정보를 사용합니다.') + '</p><h3>수집 항목</h3><table class="mini"><tr><th>대상</th><th>항목</th><th>목적</th></tr><tr><td>현장 근로자</td><td>이름, 연락처, 소속, 출퇴근 시각</td><td>출역·공수 기록</td></tr>' + (kind === 'qr' ? '' : '<tr><td>직원</td><td>이름, 부서, 연락처, 대화·파일</td><td>업무 대화, 결재</td></tr><tr><td>기기</td><td>알림 수신 번호, 오류 기록</td><td>알림, 오류 확인</td></tr>') + '</table><h3>보관 기간</h3><p>출퇴근 기록은 3년, ' + (kind === 'qr' ? '연락처는 공사가 끝나면 삭제합니다.' : '대화·파일은 회사와의 계약 기간 동안 보관합니다. 계정을 삭제하면 개인 정보는 지우고 결재 이력은 회사 기록으로 남습니다.') + '</p><h3>문의</h3><p>' + esc(co().name + ' ' + co().help + ' · ' + co().mail) + '</p></div>'; };
  A.privacy = function (el) { GS.sheet({ title: '개인정보 처리방침', body: GS.privacy(el.dataset.kind) }); };
  GS.resetButton = function (slot) {
    if (!window.DemoKit || !slot) return; var b = document.getElementById('kit-reset') || window.DemoKit.reset({ confirm: '', onReset: function () { GS.confirm({ title: '처음 상태로 되돌릴까요?', text: '이 기기에 저장한 대화·일지·지출·출퇴근 기록이 샘플 상태로 돌아갑니다.', ok: '초기화', danger: true }, function () { GS.resetAll(); GS.save(); GS.afterReset(); }); } });
    slot.appendChild(b);
  };
})();
