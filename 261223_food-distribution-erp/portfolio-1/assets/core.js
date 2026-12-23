/* 온새미 ERP — 상태·공용 함수·배치·라우터 */
(function (root) {
  'use strict';
  var KEY = 'w160290.v4';
  var App = root.App = {};
  var V = App.views = {};

  /* ── 상태 ─────────────────────────────── */
  function fresh() {
    var s = JSON.parse(JSON.stringify(root.SEED));
    s.session = true; s.branch = '전체';
    s.alertState = {}; s.alertHidden = {}; s.poDraft = {}; s.moves = [];
    s.dispatch = null;
    s.settings = { company: '온새미유통(주)', bizNo: '128-86-31572', email: 'admin@onsaemi.example', showEmail: true, addrIncheon: '인천 남동구 남동대로 215 온새미물류센터', addrGyeongsang: '경남 김해시 김해대로 1820 온새미 경상지사', loadLimit: 9000000, typeAdjust: true, hiTopExtra: 1000000, sdShort: 1, sdMid: 2, sdLong: 3, alertOn: true, alertTime: '07:00' };
    s.integration = { lastSync: '2026.12.23 06:00', state: '정상' };
    var maxN = function (list, re) { return list.reduce(function (a, x) { var m = String(x.id).match(re); return m ? Math.max(a, +m[1]) : a; }, 0); };
    s.seq = { order: maxN(s.orders, /^S(\d+)$/) + 1, sheet: 1, invoice: maxN(s.invoices, /^T-2612-(\d+)$/) + 1, cust: maxN(s.customers, /^C(\d+)$/) + 1, sup: maxN(s.suppliers, /^P(\d+)$/) + 1, staff: maxN(s.staff, /^E(\d+)$/) + 1, veh: maxN(s.vehicles, /^V(\d+)$/) + 1, pay: maxN(s.payments, /^R(\d+)$/) + 1, move: 1 };
    s.clock0 = Date.now(); s.lastStamp = '';
    return s;
  }
  /* 데모 시계: 2026.12.23 (수) 13:30에서 시작해 실제 경과만큼 1분씩 흐른다(23:59에서 멈춤). 새로 만드는 모든 기록이 이 값을 쓴다.
     주문 마감(내일 배송분)은 13:00 — 배차는 마감 뒤에 실행한다 */
  App.TODAY = '2026.12.23'; App.NOW0 = '13:30'; App.CUTOFF = '13:00';
  App.nowHM = function () {
    var s = App.S || {}; var el = s.clock0 ? Math.max(0, Math.floor((Date.now() - s.clock0) / 60000)) : 0;
    var m = Math.min(23 * 60 + 59, 13 * 60 + 30 + el); var t = ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2);
    if (s.lastStamp && t < s.lastStamp) t = s.lastStamp; if (App.S) App.S.lastStamp = t; return t;
  };
  App.now = function () { return App.TODAY + ' ' + App.nowHM(); };
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { var s = JSON.parse(raw); if (s && s.items && s.items.length) return s; } } catch (e) { /* 저장소 없음 */ }
    return fresh();
  }
  App.S = load();
  App.save = function () { try { localStorage.setItem(KEY, JSON.stringify(App.S)); } catch (e) { /* 무시 */ } };
  App.reset = function () { localStorage.removeItem(KEY); location.hash = '#/'; location.reload(); };

  /* ── 형식 ─────────────────────────────── */
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  App.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  App.won = function (n) { return Math.round(n).toLocaleString('ko-KR') + '원'; };
  App.man = function (n) { return Math.round(n / 10000).toLocaleString('ko-KR') + '만 원'; };
  App.n = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  App.parseDate = function (s) { var p = s.split('.'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  App.fmtDate = function (d) { return d.getFullYear() + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + ('0' + d.getDate()).slice(-2); };
  App.dow = function (s) { return DOW[App.parseDate(s).getDay()]; };
  App.dated = function (s) { return s + ' (' + App.dow(s) + ')'; };
  App.addDays = function (s, n) { var d = App.parseDate(s); d.setDate(d.getDate() + n); return App.fmtDate(d); };

  /* ── 조회 ─────────────────────────────── */
  /* id 찾기: 목록별 색인을 두고, 목록 길이가 바뀌거나 못 찾으면 다시 만든다 */
  function byId(list, id) {
    var ix = list.__ix; if (!ix || list.__n !== list.length || (ix[id] && ix[id].id !== id)) { ix = {}; for (var i = 0; i < list.length; i++) ix[list[i].id] = list[i]; try { Object.defineProperty(list, '__ix', { value: ix, writable: true, configurable: true }); Object.defineProperty(list, '__n', { value: list.length, writable: true, configurable: true }); } catch (e) { /* 무시 */ } }
    return ix[id] || null;
  }
  App.item = function (id) { return byId(App.S.items, id); };
  App.cust = function (id) { return byId(App.S.customers, id); };
  App.sup = function (id) { return byId(App.S.suppliers, id); };
  App.order = function (id) { return byId(App.S.orders, id); };
  App.staffOf = function (id) { return byId(App.S.staff, id); };
  App.veh = function (id) { return byId(App.S.vehicles, id); };
  App.sheet = function (id) { return byId(App.S.sheets, id); };
  App.invoice = function (id) { return byId(App.S.invoices, id); };
  App.region = function (id) { return byId(App.S.regions, id); };
  App.regionName = function (id) { var r = App.region(id); return r ? r.name : id; };
  App.branchOfCust = function (c) { var r = App.region(c.region); return r ? r.branch : '인천'; };
  App.amount = function (o) { return o.lines.reduce(function (s, l) { return s + l.qty * l.price; }, 0); };
  App.sdOf = function (shelf) { var st = App.S.settings; return shelf === '짧음' ? st.sdShort : shelf === '보통' ? st.sdMid : st.sdLong; };
  App.daily = function (it) { return it.monthOut / 30; };
  App.safety = function (it) { return Math.ceil(App.daily(it) * App.sdOf(it.shelf)); };
  App.isLow = function (it) { return it.wh === '인천' && it.stock < App.safety(it); };
  App.limitOf = function (v) { var st = App.S.settings; return (v.limit && v.custom ? v.limit : st.loadLimit) + (st.typeAdjust && v.type === '하이탑' ? st.hiTopExtra : 0); };
  App.nextOrderGap = function (sup, date) { for (var k = 1; k <= 14; k++) { var dd = App.addDays(date, k); if (sup.days.indexOf(App.dow(dd)) >= 0) return k; } return 7; };
  App.nextOrderDate = function (sup, date) { if (sup.days.indexOf(App.dow(date)) >= 0) return date; return App.addDays(date, App.nextOrderGap(sup, date)); };

  /* ── 아이콘 (20 실선 채움, 자체 제작 SVG) ───── */
  var P = {
    home: 'M10 2 2 8.6V18h6v-5h4v5h6V8.6z',
    pen: 'M13.6 2.6a1.8 1.8 0 0 1 2.6 0l1.2 1.2a1.8 1.8 0 0 1 0 2.6L7.3 16.5 2.4 17.6l1.1-4.9z',
    box: 'M10 1.6 2.2 5.4 10 9.2l7.8-3.8zM1.8 6.9v7.9L9.2 18.4v-7.9zm16.4 0-7.4 3.6v7.9l7.4-3.6z',
    receipt: 'M4 1.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3zM7 5.5V7h6V5.5zm0 3.5v1.5h6V9zm0 3.5V14h4v-1.5z',
    money: 'M1 4.5h18v11H1zM10 7.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6zM3.5 6.5v2a2 2 0 0 0 2-2zm11 0a2 2 0 0 0 2 2v-2zm-11 5v2h2a2 2 0 0 0-2-2zm13 0a2 2 0 0 0-2 2h2z',
    store: 'M2.5 2.5h15l1.5 5H1zM2.5 9h15v9.5H12V13H8v5.5H2.5z',
    users: 'M7 2.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm7.2 1.2a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8zM1 16.5c0-3.1 2.7-5.5 6-5.5s6 2.4 6 5.5v1H1zm13.2-5.3c2.7 0 4.8 1.9 4.8 4.6v1.7h-4.6v-1c0-2-.7-3.8-2-5.1.6-.1 1.2-.2 1.8-.2z',
    truck: 'M1 3.5h11.5v10H1zM14 6.5h3l2 3.5v3.5h-5zM4.8 13a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zm10 0a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4z',
    bell: 'M10 1.8a5.2 5.2 0 0 0-5.2 5.2v3.6L2.8 14.2h14.4l-2-3.6V7A5.2 5.2 0 0 0 10 1.8zM7.6 15.6h4.8a2.4 2.4 0 0 1-4.8 0z',
    calc: 'M3.5 1.5h13v17h-13zM5.8 3.6v3.6h8.4V3.6zm0 5.6v2.2H8V9.2zm3.1 0v2.2h2.2V9.2zm3.1 0v2.2h2.2V9.2zm-6.2 3.3v2.2H8v-2.2zm3.1 0v2.2h2.2v-2.2zm3.1 0v4.4h2.2v-4.4zm-6.2 3.3v1.1h5.3v-1.1z',
    doc: 'M3.5 1.5h8.5l4.5 4.5v12.5h-13zM11 2.8V7h4.2zM6.5 10v1.5h7V10zm0 3v1.5h7V13z',
    factory: 'M1 18.5V8l5-3v3l5-3v3l5-3h3v13.5zM4 12v3h3v-3zm5 0v3h3v-3zm5 0v3h3v-3z',
    chart: 'M2 16.5h16V18H2zM3 10h3v5.5H3zm5.5-6h3v11.5h-3zM14 7.5h3v8h-3z',
    route: 'M5 1.5a3.2 3.2 0 0 1 3.2 3.2C8.2 7 5 10.5 5 10.5S1.8 7 1.8 4.7A3.2 3.2 0 0 1 5 1.5zm0 2a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zm10 5.3a3.2 3.2 0 0 1 3.2 3.2c0 2.3-3.2 5.8-3.2 5.8s-3.2-3.5-3.2-5.8A3.2 3.2 0 0 1 15 8.8zM4.2 11.8h1.6v2.4c0 .9.7 1.6 1.6 1.6h3.4v1.6H7.4a3.2 3.2 0 0 1-3.2-3.2z',
    gear: 'M8.5 1h3l.5 2.3 1.6.9 2.2-.8 1.5 2.6-1.7 1.6v1.8l1.7 1.6-1.5 2.6-2.2-.8-1.6.9-.5 2.3h-3L8 16.7l-1.6-.9-2.2.8-1.5-2.6 1.7-1.6V10.6L2.7 9 4.2 6.4l2.2.8L8 6.3zM10 7.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z',
    sync: 'M3.5 6.2h10.2L11.2 3.7l1.1-1.1 4.4 4.4-4.4 4.4-1.1-1.1 2.5-2.5H3.5zm13 7.6H6.3l2.5 2.5-1.1 1.1-4.4-4.4 4.4-4.4 1.1 1.1-2.5 2.5h10.2z',
    chevDown: 'M5.2 7.2 10 12l4.8-4.8 1.1 1.1L10 14.2 4.1 8.3z',
    chevUp: 'M5.2 12.8 10 8l4.8 4.8 1.1-1.1L10 5.8 4.1 11.7z',
    chevLeft: 'M12.8 4.6 7.4 10l5.4 5.4-1.1 1.1L5.2 10l6.5-6.5z',
    dots: 'M10 3.2a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2zm0 5.2a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2zm0 5.2a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2z',
    search: 'M8.5 2.5a6 6 0 0 1 4.8 9.6l4.4 4.4-1.2 1.2-4.4-4.4A6 6 0 1 1 8.5 2.5zm0 1.7a4.3 4.3 0 1 0 0 8.6 4.3 4.3 0 0 0 0-8.6z',
    x: 'M5.2 4 10 8.8 14.8 4 16 5.2 11.2 10l4.8 4.8-1.2 1.2-4.8-4.8L5.2 16 4 14.8 8.8 10 4 5.2z',
    check: 'M16.3 5.3 8 13.6 3.7 9.3 4.8 8.2 8 11.4l7.2-7.2z',
    excl: 'M10 1.8a8.2 8.2 0 1 1 0 16.4 8.2 8.2 0 0 1 0-16.4zM9 5.5v6h2v-6zm0 7.5v2h2v-2z',
    clock: 'M10 1.8a8.2 8.2 0 1 1 0 16.4 8.2 8.2 0 0 1 0-16.4zm-.9 3.7v5.3l4 2.4.9-1.5-3.2-1.9V5.5z',
    menu: 'M2.5 5h15v1.6h-15zm0 4.2h15v1.6h-15zm0 4.2h15V15h-15z',
    logout: 'M3 2.5h8v2H5v11h6v2H3zm10.3 3.4L17.4 10l-4.1 4.1-1.4-1.4 1.7-1.7H7.5V9h6.1l-1.7-1.7z',
    user: 'M10 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM2.5 17.5c0-3.3 3.4-5.5 7.5-5.5s7.5 2.2 7.5 5.5V18h-15z',
    print: 'M5 1.5h10v4H5zM2 7h16v8h-3v3.5H5V15H2zm5 5v4.5h6V12z',
    copy: 'M6 1.5h11v12H6zM3 5h1.5v11.5H14V18H3z',
    download: 'M9 2h2v8.2l3-3 1.4 1.4L10 14 4.6 8.6 6 7.2l3 3zM3 15.5h14V18H3z',
    plus: 'M9 3h2v6h6v2h-6v6H9v-6H3V9h6z',
    cal: 'M5.5 1.5h1.8v2h5.4v-2h1.8v2H18v15H2v-15h3.5zM3.8 8v8.7h12.4V8z',
    tag: 'M2 2h7.5l8.5 8.5-7.5 7.5L2 9.5zm4 2.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
    pin: 'M10 1.5a5.5 5.5 0 0 1 5.5 5.5c0 4-5.5 11.5-5.5 11.5S4.5 11 4.5 7A5.5 5.5 0 0 1 10 1.5zm0 3.3a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z',
    arrow: 'M11.5 4.5 17 10l-5.5 5.5-1.2-1.2 3.5-3.5H3V9.2h10.8l-3.5-3.5z',
    undo: 'M7 3.5 2.5 8 7 12.5l1.2-1.2-2.5-2.5H12a3.6 3.6 0 0 1 0 7.2H8V17.6h4a5.2 5.2 0 0 0 0-10.4H5.7l2.5-2.5z',
    mail: 'M1.5 4h17v12h-17zm2 1.7L10 10.6l6.5-4.9v-.1h-13z'
  };
  App.reduced = function () { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  App.icon = function (name, cls) { return '<svg class="' + (cls || 'ico') + '" viewBox="0 0 20 20" aria-hidden="true" fill-rule="evenodd"><path d="' + P[name] + '"/></svg>'; };
  App.logo = '<span class="sb-team-logo logo-mark" aria-hidden="true">온</span>';

  /* ── 작은 부품 ─────────────────────────── */
  var BIC = { ok: 'check', warn: 'excl', neutral: 'clock' };
  App.badge = function (kind, text, attrs) { return '<span class="badge b-' + kind + '"' + (attrs || '') + '><svg viewBox="0 0 20 20" aria-hidden="true" fill-rule="evenodd"><path d="' + P[BIC[kind]] + '"/></svg>' + App.esc(text) + '</span>'; };
  App.plainBadge = function (text) { return '<span class="badge b-neutral">' + App.esc(text) + '</span>'; };
  var ST = { '배차 대기': 'neutral', '배차 확정': 'ok', '배송 완료': 'ok', '배차 제외': 'neutral', '작성됨': 'neutral', '입력 완료': 'ok', '발행됨': 'neutral', '전송 완료': 'ok', '전송 실패': 'warn', '미발행': 'warn' };
  App.status = function (t) { return App.badge(ST[t] || 'neutral', t); };
  App.check = function (name, label, checked, attrs) { return '<label class="check"><span class="cbox-wrap"><input type="checkbox" name="' + name + '"' + (checked ? ' checked' : '') + (attrs || '') + '><span class="cbox">' + App.icon('check', 'ico-16') + '</span></span><span>' + App.esc(label) + '</span></label>'; };
  App.sel = function (name, opts, val, attrs) {
    return '<select class="select" name="' + name + '"' + (attrs || '') + '>' + opts.map(function (o) { var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return '<option value="' + App.esc(v) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + App.esc(l) + '</option>'; }).join('') + '</select>';
  };
  App.thumb24 = function (it, text) { return it && it.photo ? '<span class="thumb24"><img src="assets/img/' + it.photo + '.webp" alt="" width="24" height="24">' + text + '</span>' : text; };
  App.pager = function (total, page, per, base) {
    var pages = Math.max(1, Math.ceil(total / per)); page = Math.min(Math.max(1, page), pages);
    var from = total ? (page - 1) * per + 1 : 0, to = Math.min(total, page * per);
    return '<div class="pager"><span class="small muted tnum">' + App.n(from) + '–' + App.n(to) + ' / 전체 ' + App.n(total) + '건</span><div class="pg">' +
      '<a class="btn btn-outline" ' + (page > 1 ? 'href="' + base(page - 1) + '"' : 'aria-disabled="true" role="link"') + '>' + App.icon('chevLeft', 'ico-16') + '이전</a>' +
      '<span class="btn btn-plain tnum" aria-current="page">' + page + ' / ' + pages + '</span>' +
      '<a class="btn btn-outline" ' + (page < pages ? 'href="' + base(page + 1) + '"' : 'aria-disabled="true" role="link"') + '>다음<svg class="ico-16" viewBox="0 0 20 20" aria-hidden="true" style="transform:scaleX(-1)"><path d="' + P.chevLeft + '"/></svg></a></div></div>';
  };
  App.empty = function (title, desc, btn) { return '<div class="empty"><p class="h2">' + App.icon('check', 'ico-16') + App.esc(title) + '</p>' + (desc ? '<p>' + App.esc(desc) + '</p>' : '') + (btn || '') + '</div>'; };

  /* ── 알림(토스트) ─────────────────────── */
  var toastTimer;
  App.toast = function (msg) {
    var t = document.getElementById('toast');
    t.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="' + P.check + '"/></svg><span>' + App.esc(msg) + '</span>';
    t.hidden = false; clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3000);
  };

  /* ── 대화상자 ─────────────────────────── */
  var lastFocus = null;
  App.dialog = function (opt) {
    App.closeDialog(true);
    lastFocus = document.activeElement;
    var host = document.getElementById('dlg-root');
    host.innerHTML = '<div class="dlg-back" data-act="dlg-backdrop"><div class="dlg' + (opt.size === 'sm' ? ' sm' : '') + '" role="dialog" aria-modal="true" aria-labelledby="dlg-title"' + (opt.testid ? ' data-testid="' + opt.testid + '"' : '') + '>' +
      '<form novalidate data-dlg-form><h2 class="h1" id="dlg-title">' + App.esc(opt.title) + '</h2>' + (opt.desc ? '<p class="text">' + opt.desc + '</p>' : '') +
      '<div class="dlg-body">' + (opt.body || '') + '</div>' +
      '<div class="dlg-foot">' + (opt.foot || ('<button type="button" class="btn btn-plain" data-act="dlg-close">취소</button><button type="submit" class="btn btn-solid"' + (opt.submitId ? ' data-testid="' + opt.submitId + '"' : '') + '>' + App.esc(opt.submit || '저장') + '</button>')) + '</div></form></div></div>';
    App._dlg = opt;
    var f = host.querySelector('input:not([type=checkbox]),select,textarea,button[type=submit]');
    if (f) f.focus();
    if (opt.onOpen) opt.onOpen(host.querySelector('form'));
  };
  App.closeDialog = function (silent) {
    var host = document.getElementById('dlg-root'); if (!host || !host.innerHTML) return;
    host.innerHTML = ''; App._dlg = null;
    if (!silent && lastFocus && document.body.contains(lastFocus)) lastFocus.focus();
  };
  App.confirm = function (title, desc, okText, onOk, danger) {
    App.dialog({ title: title, desc: App.esc(desc), size: 'sm', body: '', submit: okText, onSubmit: function () { App.closeDialog(); onOk(); return true; } });
  };
  App.fieldErr = function (form, name, msg) {
    var el = form.querySelector('[name="' + name + '"]'); var box = form.querySelector('[data-err="' + name + '"]');
    if (el) el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (box) box.innerHTML = msg ? App.icon('excl', 'ico-16') + App.esc(msg) : '';
    return !msg;
  };
  App.frow = function (label, name, control, help) { return '<div class="frow"><label for="f-' + name + '">' + App.esc(label) + '</label><div>' + control + (help ? '<p class="small muted">' + help + '</p>' : '') + '<p class="field-err" data-err="' + name + '"></p></div></div>'; };

  /* ── 라우터 ─────────────────────────── */
  App.parse = function () {
    var h = location.hash.replace(/^#/, '') || '/'; var qi = h.indexOf('?'); var path = qi >= 0 ? h.slice(0, qi) : h; var q = {};
    if (qi >= 0) h.slice(qi + 1).split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); });
    return { path: path.replace(/\/+$/, '') || '/', q: q };
  };
  App.go = function (hash) { if (location.hash === hash) App.render(); else location.hash = hash; };
  App.qs = function (path, q) { var parts = []; Object.keys(q).forEach(function (k) { if (q[k] !== '' && q[k] != null) parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(q[k])); }); return '#' + path + (parts.length ? '?' + parts.join('&') : ''); };

  var ROUTES = [
    [/^\/$/, 'home', 'home'], [/^\/inventory$/, 'inventory', 'inventory'], [/^\/inventory\/([^/]+)$/, 'itemDetail', 'inventory'],
    [/^\/orders$/, 'orders', 'orders'], [/^\/orders\/([^/]+)$/, 'orderDetail', 'orders'],
    [/^\/accounting$/, 'accounting', 'accounting'], [/^\/accounting\/invoices\/([^/]+)$/, 'invoiceDetail', 'accounting'],
    [/^\/customers$/, 'customers', 'customers'], [/^\/customers\/([^/]+)$/, 'customerDetail', 'customers'],
    [/^\/staff$/, 'staff', 'staff'], [/^\/vehicles$/, 'vehicles', 'vehicles'], [/^\/vehicles\/([^/]+)$/, 'vehicleDetail', 'vehicles'],
    [/^\/alerts$/, 'alerts', 'alerts'], [/^\/po\/calc$/, 'poCalc', 'po-calc'], [/^\/po\/sheets$/, 'sheets', 'po-sheets'], [/^\/po\/sheets\/([^/]+)$/, 'sheetDetail', 'po-sheets'],
    [/^\/suppliers$/, 'suppliers', 'suppliers'], [/^\/suppliers\/([^/]+)$/, 'supplierDetail', 'suppliers'], [/^\/po\/report$/, 'report', 'po-report'],
    [/^\/dispatch$/, 'dispatch', 'dispatch'], [/^\/settings$/, 'settings', 'settings'], [/^\/integration$/, 'integration', 'integration'], [/^\/login$/, 'login', null]
  ];
  var NAV = [
    { group: null, items: [['home', '홈', '#/', 'home']] },
    { group: 'ERP', items: [['inventory', '재고', '#/inventory', 'box'], ['orders', '판매·주문', '#/orders', 'receipt'], ['accounting', '회계·결제', '#/accounting', 'money'], ['customers', '거래처', '#/customers', 'store'], ['staff', '인사', '#/staff', 'users'], ['vehicles', '차량', '#/vehicles', 'truck']] },
    { group: '발주·배차', items: [['alerts', '재고 부족 알림', '#/alerts', 'bell'], ['po-calc', '발주 산출', '#/po/calc', 'calc'], ['po-sheets', '주문서', '#/po/sheets', 'doc'], ['suppliers', '매입처', '#/suppliers', 'factory'], ['po-report', '발주 보고서', '#/po/report', 'chart'], ['dispatch', '배차 코스', '#/dispatch', 'route']] }
  ];
  var LOW = [['settings', '설정', '#/settings', 'gear'], ['integration', '데이터 연동', '#/integration', 'sync']];

  function navItem(it, cur) { return '<a class="sb-item" data-nav="' + it[0] + '" href="' + it[2] + '"' + (cur === it[0] ? ' aria-current="page"' : '') + '>' + App.icon(it[3]) + '<span>' + it[1] + '</span></a>'; }
  function sideBody(cur) {
    return NAV.map(function (sec) { return '<div class="sb-section">' + (sec.group ? '<h3 class="sb-heading">' + sec.group + '</h3>' : '') + sec.items.map(function (it) { return navItem(it, cur); }).join('') + '</div>'; }).join('');
  }
  function team() {
    var b = App.S.branch === '경상' ? '경상 지사' : App.S.branch === '인천' ? '인천 본사' : '전체 지점';
    return '<div class="menu-wrap"><button type="button" class="sb-item sb-team" data-act="team-menu" aria-haspopup="menu" aria-expanded="false">' + App.logo + '<span><span class="t1">온새미유통</span></span><span class="small muted" style="margin-left:auto">' + b + '</span>' + App.icon('chevDown', 'ico-16 chev') + '</button></div>';
  }
  function account() {
    return '<div class="menu-wrap"><button type="button" class="sb-item sb-account" data-act="account-menu" aria-haspopup="menu" aria-expanded="false"><img class="av" src="assets/img/avatar-seoyeon.webp" alt="" width="40" height="40"><span class="who"><span class="nm">김서연</span><span class="em">seoyeon.kim@onsaemi.example</span></span>' + App.icon('chevUp', 'ico-16 chev') + '</button></div>';
  }
  function sidebar(cur) {
    return '<div class="sb-head">' + team() + '</div><nav class="sb-body" aria-label="주 메뉴">' + sideBody(cur) + '</nav><div class="sb-low">' + LOW.map(function (it) { return navItem(it, cur); }).join('') + '</div><div class="sb-foot">' + account() + '</div>';
  }
  function drawerSide(cur) {
    return '<div class="sb-head sb-head-d">' + team() + '<button type="button" class="btn btn-plain btn-icon" data-act="drawer-close" aria-label="메뉴 닫기">' + App.icon('x') + '</button></div><nav class="sb-body" aria-label="주 메뉴">' + sideBody(cur) + '<div class="sb-section sb-low-in">' + LOW.map(function (it) { return navItem(it, cur); }).join('') + '</div></nav><div class="sb-foot">' + account() + '</div>';
  }
  App.navInfo = function (id) { var all = []; NAV.forEach(function (s) { all = all.concat(s.items); }); all = all.concat(LOW); for (var i = 0; i < all.length; i++) if (all[i][0] === id) return all[i]; return null; };

  App.render = function () {
    var kitB = document.getElementById('kit-reset'); if (kitB) document.body.appendChild(kitB);
    var r = App.parse(); var S = App.S;
    var match = null, args = [];
    for (var i = 0; i < ROUTES.length; i++) { var m = r.path.match(ROUTES[i][0]); if (m) { match = ROUTES[i]; args = m.slice(1).map(decodeURIComponent); break; } }
    var app = document.getElementById('app');
    var active = document.activeElement; var focusId = active && active.id; var caret = null;
    try { if (active && active.selectionStart != null) caret = active.selectionStart; } catch (e) { caret = null; }
    if (match && match[1] === 'login' || !S.session) {
      if (!S.session && (!match || match[1] !== 'login')) { history.replaceState(null, '', '#/login'); }
      document.title = '로그인 · 온새미 ERP';
      app.innerHTML = '<main class="auth" data-testid="content-panel" data-route="login">' + V.login() + '</main>';
      App.after(focusId, caret); return;
    }
    var view, navId = match ? match[2] : null, routeId = match ? match[1] : 'notfound', html;
    try { html = match ? V[match[1]].apply(null, [r.q].concat(args)) : null; } catch (e) { console.error(e); html = null; }
    if (html == null) { routeId = 'notfound'; html = V.notFound(); }
    var nav = navId ? App.navInfo(navId) : null;
    document.title = (App._title || (nav ? nav[1] : '온새미 ERP')) + ' · 온새미 ERP'; App._title = null;
    var narrow = routeId === 'settings';
    app.innerHTML =
      '<aside class="sidebar" aria-label="사이드바">' + sidebar(navId) + '</aside>' +
      '<header class="topbar"><button type="button" class="btn btn-plain btn-icon" data-act="drawer-open" aria-label="메뉴 열기">' + App.icon('menu') + '</button>' +
      '<div class="menu-wrap"><button type="button" class="btn btn-plain btn-icon" data-act="account-menu-top" aria-haspopup="menu" aria-label="계정 메뉴 — 김서연"><img class="tb-av" src="assets/img/avatar-seoyeon.webp" alt="" width="32" height="32"></button></div></header>' +
      '<main class="main"><div class="panel" data-testid="content-panel" data-route="' + (routeId === 'notfound' ? 'notfound' : args.length ? routeId : navId) + '">' +
      '<div class="content' + (narrow ? ' narrow' : '') + '">' + html + '</div>' +
      '<footer class="foot' + (narrow ? '' : '') + '"><span>시연용 프로토타입 · 샘플 데이터 · 온새미 ERP</span><span id="reset-slot"></span></footer></div></main>';
    view = app;
    App.after(focusId, caret);
  };
  App.after = function (focusId, caret) {
    [].forEach.call(document.querySelectorAll('.stat-v'), function (x) { if (x.textContent.length > 11) x.classList.add('long'); }); /* 큰 금액은 휴대폰에서 한 줄 */
    var slot = document.getElementById('reset-slot'); var kit = document.getElementById('kit-reset');
    if (kit) { if (slot) slot.appendChild(kit); else document.body.appendChild(kit); }
    if (focusId) { var el = document.getElementById(focusId); if (el) { el.focus(); if (caret != null && el.setSelectionRange) { try { el.setSelectionRange(caret, caret); } catch (e) { /* 숫자 입력 */ } } } }
    if (App._focusRow) { var fr = document.querySelector('tr[data-id="' + App._focusRow + '"]'); App._focusRow = null; if (fr) { fr.scrollIntoView({ block: 'center' }); fr.classList.add('row-new'); } } /* 새로 추가한 행을 화면에 */
    if (App._afterRender) { var f = App._afterRender; App._afterRender = null; f(); }
  };

  /* ── 사이드 서랍(휴대폰) ─────────────────── */
  App.openDrawer = function () {
    var r = App.parse(); var cur = null;
    for (var i = 0; i < ROUTES.length; i++) if (ROUTES[i][0].test(r.path)) { cur = ROUTES[i][2]; break; }
    var host = document.getElementById('drawer-root');
    host.innerHTML = '<div class="drawer" data-anim="in"><div class="drawer-back" data-act="drawer-close"></div><div class="drawer-panel" role="dialog" aria-modal="true" aria-label="메뉴">' + drawerSide(cur) + '</div></div>';
    var d = host.firstChild; requestAnimationFrame(function () { d.removeAttribute('data-anim'); });
    var c = host.querySelector('[data-act=drawer-close].btn'); if (c) c.focus();
  };
  App.closeDrawer = function () { document.getElementById('drawer-root').innerHTML = ''; };

  /* ── 펼침 메뉴 ─────────────────────── */
  App.closePops = function () { [].forEach.call(document.querySelectorAll('.pop'), function (p) { var b = p.parentNode.querySelector('[aria-expanded]'); if (b) b.setAttribute('aria-expanded', 'false'); p.remove(); }); };
  App.pop = function (btn, html, cls) {
    var open = btn.getAttribute('aria-expanded') === 'true'; App.closePops(); if (open) return;
    var p = document.createElement('div'); p.className = 'pop ' + (cls || ''); p.setAttribute('role', 'menu'); p.innerHTML = html;
    btn.parentNode.appendChild(p); btn.setAttribute('aria-expanded', 'true');
    var f = p.querySelector('button,a'); if (f) f.focus();
  };
})(window);
