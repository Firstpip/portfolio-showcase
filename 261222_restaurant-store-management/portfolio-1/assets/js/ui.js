/* 공통 화면 부품: 아이콘, 형식, 배지, 알림, 대화창, 드롭다운, 해시 라우터, 사이드바 틀, 로그인, 바닥글, 초기화 버튼 */
(function (root) {
  'use strict';
  var UI = {};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  UI.esc = esc;
  UI.icon = function (name, cls) {
    var d = (root.ICONS || {})[name] || '';
    return '<svg class="i ' + (cls || '') + '" viewBox="0 0 300 300" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>';
  };
  UI.won = function (n) { return Math.round(n).toLocaleString('ko-KR') + '원'; };
  UI.wonKpi = function (n) { return Math.round(n).toLocaleString('ko-KR') + '<small>원</small>'; };
  UI.num = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  UI.qty = function (n) { return (Math.round(n * 10) / 10).toLocaleString('ko-KR', { maximumFractionDigits: 1 }); };
  UI.date = function (iso) { var p = iso.split('-'); return (+p[1]) + '월 ' + (+p[2]) + '일'; };
  UI.dateY = function (iso) { return iso.slice(0, 4) === DB.TODAY.slice(0, 4) ? UI.date(iso) : (+iso.slice(0, 4)) + '년 ' + UI.date(iso); };
  UI.dateDow = function (iso) { return UI.date(iso) + ' ' + '일월화수목금토'.charAt(DB.dow(iso)) + '요일'; };
  UI.dowShort = function (iso) { return '일월화수목금토'.charAt(DB.dow(iso)); };
  UI.pct = function (a, b) { if (!b) return 0; return (a - b) / b * 100; };
  UI.delta = function (a, b, suffix) {
    var p = UI.pct(a, b); var s = (p >= 0 ? '+' : '') + p.toFixed(1) + '%';
    return '<span class="badge ' + (p >= 0 ? 'b-good' : 'b-bad') + '" data-badge>' + s + '</span><span class="muted">' + esc(suffix) + '</span>';
  };
  UI.badge = function (text, tone, attrs) { return '<span class="badge b-' + (tone || 'neutral') + '" data-badge ' + (attrs || '') + '>' + esc(text) + '</span>'; };
  UI.ini = function (name) { return '<span class="ini" aria-hidden="true">' + esc(name.charAt(0)) + '</span>'; };
  UI.PAY = { card: '카드', cash: '현금', easy: '간편결제' };
  UI.STATUS = { wait: ['대기', 'neutral'], cooking: ['조리 중', 'warn'], done: ['조리 완료', 'good'], cancel: ['결제 취소', 'bad'] };
  UI.statusBadge = function (st, attrs) { var s = UI.STATUS[st] || [st, 'neutral']; return UI.badge(s[0], s[1], attrs); };
  UI.CONTRACT = { signed: ['서명 완료', 'good'], pending: ['서명 대기', 'warn'], expiring: ['만료 예정', 'bad'], draft: ['작성 중', 'neutral'] };
  UI.LOGO = '<svg class="logo" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#18181b"/><path d="M5.5 11.5h13a6.5 6.5 0 0 1-13 0Z" fill="#fff"/><path d="M9.5 9.2c0-1 1-1.2 1-2.2M13.5 9.2c0-1 1-1.2 1-2.2" stroke="#fff" stroke-width="1.4" stroke-linecap="round" fill="none"/></svg>';

  /* 시각·날짜 고르기: 브라우저 언어에 따라 '오전 11:00'·'12/22/2026'처럼 바뀌는 기본 입력 대신 한 형식(14:30, 12월 22일 화)으로 고정 */
  UI.timeSel = function (id, val, from, to) {
    from = from || 6 * 60; to = to || 24 * 60; var h = '<select class="select" id="' + id + '">';
    for (var m = from; m <= to; m += 30) { var t = DB.hm(m === 1440 ? 1439 : m); if (m === 1440) t = '24:00'; h += '<option value="' + t + '"' + (t === val ? ' selected' : '') + '>' + t + '</option>'; }
    if (val && h.indexOf('value="' + val + '"') < 0) h += '<option value="' + val + '" selected>' + val + '</option>';
    return h + '</select>';
  };
  UI.dateSel = function (id, val, start, count, extra) {
    var h = '<select class="select" id="' + id + '">' + (extra || '');
    for (var i = 0; i < count; i++) { var d = DB.addDays(start, i); h += '<option value="' + d + '"' + (d === val ? ' selected' : '') + '>' + d.slice(0, 4) + '년 ' + UI.date(d) + ' (' + UI.dowShort(d) + ')</option>'; }
    return h + '</select>';
  };

  /* ---------- 알림 ---------- */
  var toastTimer;
  UI.toast = function (msg) {
    var host = document.getElementById('toast-host');
    if (!host) { host = document.createElement('div'); host.id = 'toast-host'; host.className = 'toast-host'; host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
    host.innerHTML = '<div class="toast" data-toast>' + UI.icon('check-circle') + '<span>' + esc(msg) + '</span><button type="button" class="icon-btn" aria-label="알림 닫기">' + UI.icon('cross-small') + '</button></div>';
    host.querySelector('button').onclick = function () { host.innerHTML = ''; };
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { host.innerHTML = ''; }, 3000);
  };

  /* ---------- 대화창 ---------- */
  var openDlg = null;
  UI.dialogOpen = function () { return !!openDlg; };
  UI.dialog = function (o) {
    UI.closeDialog();
    var el = document.createElement('div'); el.className = 'dlg';
    var acts = (o.actions || []).map(function (a, i) {
      return '<button type="button" class="btn ' + (a.kind === 'primary' ? 'btn-primary' : a.kind === 'danger' ? 'btn-danger' : 'btn-plain') + '" data-dlg-act="' + i + '" ' + (a.attrs || '') + '>' + esc(a.label) + '</button>';
    }).join('');
    el.innerHTML = '<div class="dlg-bg"></div><div class="dlg-grid"><div class="dlg-panel ' + (o.wide ? 'wide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="dlg-title">' +
      '<h2 id="dlg-title">' + esc(o.title) + '</h2>' + (o.desc ? '<p class="dlg-desc">' + esc(o.desc) + '</p>' : '') +
      (o.body ? '<div class="dlg-body">' + o.body + '</div>' : '') + '<div class="dlg-actions">' + acts + '</div></div></div>';
    document.body.appendChild(el); document.body.classList.add('has-dlg'); UI.syncReset();
    var prev = document.activeElement;
    openDlg = { el: el, prev: prev, onClose: o.onClose };
    el.querySelector('.dlg-grid').addEventListener('mousedown', function (e) { if (e.target === e.currentTarget) UI.closeDialog(); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); UI.closeDialog(); }
      if (e.key === 'Tab') {
        var f = el.querySelectorAll('button,input,select,textarea,a[href]'); if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    (o.actions || []).forEach(function (a, i) {
      el.querySelector('[data-dlg-act="' + i + '"]').addEventListener('click', function () {
        if (a.action) { var keep = a.action(el); if (keep === false) return; }
        UI.closeDialog();
      });
    });
    if (o.onOpen) o.onOpen(el);
    var ff = el.querySelector('input:not([type=checkbox]),select,textarea') || el.querySelector('.dlg-actions .btn:last-child');
    if (ff) setTimeout(function () { ff.focus(); }, 30);
    return el;
  };
  UI.closeDialog = function () {
    if (!openDlg) return;
    var d = openDlg; openDlg = null; d.el.remove(); document.body.classList.remove('has-dlg'); UI.syncReset();
    if (d.prev && d.prev.focus && document.contains(d.prev)) d.prev.focus();
    if (d.onClose) d.onClose();
    if (UI._pending) { UI._pending = false; UI.render(true); }
  };
  /* 필수 칸 확인: 비면 칸 아래 문구, 값이 고쳐지면 즉시 지움 */
  UI.req = function (el, msg, test) {
    var err = el.closest('.field').querySelector('.err');
    var ok = test ? test(el.value) : String(el.value).trim() !== '';
    el.setAttribute('aria-invalid', ok ? 'false' : 'true'); if (err) err.textContent = ok ? '' : msg;
    if (!el._live) { el._live = true; el.addEventListener('input', function () { UI.req(el, msg, test); }); el.addEventListener('change', function () { UI.req(el, msg, test); }); }
    return ok;
  };

  /* ---------- 드롭다운 ---------- */
  var openDd = null;
  UI.closeMenu = function () { if (openDd) { openDd.el.remove(); openDd.btn.setAttribute('aria-expanded', 'false'); openDd = null; } };
  UI.menu = function (btn, html, place) {
    if (openDd && openDd.btn === btn) { UI.closeMenu(); return; }
    UI.closeMenu();
    var el = document.createElement('div'); el.className = 'dd'; el.setAttribute('role', 'menu'); el.innerHTML = html;
    document.body.appendChild(el);
    var r = btn.getBoundingClientRect(); var w = Math.max(el.offsetWidth, place === 'full' ? r.width : 0);
    if (place === 'full') el.style.width = w + 'px';
    var left = place === 'right' ? r.right - el.offsetWidth : r.left; left = Math.max(8, Math.min(left, innerWidth - el.offsetWidth - 8));
    var top = place === 'up' ? r.top - el.offsetHeight - 6 : r.bottom + 6;
    if (top + el.offsetHeight > innerHeight - 8) top = Math.max(8, r.top - el.offsetHeight - 6);
    el.style.left = left + 'px'; el.style.top = top + 'px';
    btn.setAttribute('aria-expanded', 'true');
    openDd = { el: el, btn: btn };
    var first = el.querySelector('.dd-item'); if (first) first.focus();
    el.addEventListener('click', function (e) { var it = e.target.closest('.dd-item'); if (it && !it.hasAttribute('data-keep')) setTimeout(UI.closeMenu, 0); });
    el.addEventListener('keydown', function (e) {
      var items = [].slice.call(el.querySelectorAll('.dd-item')); var i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); (items[i + 1] || items[0]).focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (items[i - 1] || items[items.length - 1]).focus(); }
      if (e.key === 'Escape') { UI.closeMenu(); btn.focus(); }
    });
    return el;
  };
  document.addEventListener('mousedown', function (e) { if (openDd && !openDd.el.contains(e.target) && !openDd.btn.contains(e.target)) UI.closeMenu(); });
  window.addEventListener('scroll', function () { UI.closeMenu(); }, true);
  window.addEventListener('resize', function () { UI.closeMenu(); });

  /* ---------- 라우터 ---------- */
  var routes = []; var notFound = null; var beforeEach = null;
  UI.route = function (re, fn) { routes.push({ re: re, fn: fn }); };
  UI.notFound = function (fn) { notFound = fn; };
  UI.before = function (fn) { beforeEach = fn; };
  UI.path = function () { var h = location.hash.replace(/^#/, ''); return h || '/'; };
  UI.params = function () { var q = UI.path().split('?')[1] || ''; var o = {}; q.split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); o[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); return o; };
  var lastPath = null;
  UI.render = function (keepScroll) {
    if (UI.dialogOpen()) { UI._pending = true; return; }
    var full = UI.path(); var path = full.split('?')[0];
    if (beforeEach) { var redirect = beforeEach(path); if (redirect) { location.replace('#' + redirect); return; } }
    var y = window.scrollY;
    for (var i = 0; i < routes.length; i++) {
      var m = path.match(routes[i].re);
      if (m) { routes[i].fn.apply(null, m.slice(1)); done(); return; }
    }
    if (notFound) notFound(path); done();
    function done() {
      if (keepScroll || lastPath === full) window.scrollTo(0, y); else window.scrollTo(0, 0);
      lastPath = full; UI.syncReset();
    }
  };
  UI.start = function () {
    window.addEventListener('hashchange', function () { UI.closeMenu(); UI.closeDialog(); UI.render(); });
    DB.on(function (src) { if (src === 'remote') UI.render(true); });
    UI.render();
  };

  /* ---------- 사이드바 틀 ---------- */
  /* cfg: { app, switcher:{label, img|logo, onClick}, nav:[{href,label,icon}], section:{title, items:[{href,label,icon,ext}]}, foot:[{href,label,icon}], account:{name, sub, img, menu} } */
  UI.shell = function (cfg) {
    var appEl = document.getElementById('app');
    if (!appEl.querySelector('.app')) {
      appEl.innerHTML = '<div class="app"><aside class="side" aria-label="사이드바"></aside><header class="topbar"></header><main class="main"><div class="panel" data-panel><div class="wrap" id="view"></div></div></main></div>';
    }
    var cur = UI.path().split('?')[0];
    var sb = UI.sidebarHTML(cfg, cur);
    appEl.querySelector('.side').innerHTML = sb;
    var tb = appEl.querySelector('.topbar');
    tb.innerHTML = '<button type="button" class="icon-btn" data-open-drawer aria-label="메뉴 열기">' + UI.icon('menu-burger') + '</button>' +
      '<button type="button" class="icon-btn" data-acct-mobile aria-label="계정 메뉴" aria-haspopup="menu" aria-expanded="false"><img class="av" src="' + cfg.account.img + '" alt=""></button>';
    tb.querySelector('[data-open-drawer]').onclick = function () { UI.drawer(cfg); };
    tb.querySelector('[data-acct-mobile]').onclick = function (e) { UI.menu(e.currentTarget, cfg.account.menu(), 'right'); };
    UI.bindSidebar(appEl.querySelector('.side'), cfg);
    return appEl.querySelector('#view');
  };
  UI.sidebarHTML = function (cfg, cur) {
    function isCur(href) {
      var h = href.replace(/^#/, '');
      if (h === '/') return cur === '/';
      return cur === h || cur.indexOf(h + '/') === 0;
    }
    function item(it, opts) {
      var current = !it.ext && isCur(it.href);
      return '<a class="nav-item" href="' + it.href + '"' + (current ? ' aria-current="page"' : '') + (it.attrs || '') + '>' + (it.icon ? UI.icon(it.icon) : '') + '<span class="grow">' + esc(it.label) + '</span>' + (it.ext ? UI.icon('arrow-up-right-from-square', 'ext') : '') + '</a>';
    }
    var sw = cfg.switcher;
    /* sw.href 가 있으면 머리 줄은 그 조직(매장·본사) 전용 화면으로 가는 링크, 없으면 예전처럼 드롭다운 단추 */
    var h = '<nav class="sidebar"><div class="sb-head">' + (sw.href
      ? '<a class="nav-item" href="' + sw.href + '" data-switcher' + (isCur(sw.href) ? ' aria-current="page"' : '') + '>' + UI.LOGO + '<span class="grow">' + esc(sw.label) + '</span>' + UI.icon('angle-small-right', 'i-16') + '</a>'
      : '<button type="button" class="nav-item" data-switcher aria-haspopup="menu" aria-expanded="false">' + UI.LOGO + '<span class="grow">' + esc(sw.label) + '</span>' + UI.icon('angle-small-down', 'i-16') + '</button>') + '</div>';
    h += '<div class="sb-body"><div class="sb-section" data-nav>' + cfg.nav.map(function (n) { return item(n); }).join('') + '</div>';
    if (cfg.section) h += '<div class="sb-section"><h3 class="sb-heading">' + esc(cfg.section.title) + '</h3>' + cfg.section.items.map(function (n) { return item(n); }).join('') + '</div>';
    h += '<div class="sb-spacer" aria-hidden="true"></div><div class="sb-section">' + cfg.foot.map(function (n) { return item(n); }).join('') + '</div></div>';
    h += '<div class="sb-foot"><button type="button" class="nav-item" data-acct aria-haspopup="menu" aria-expanded="false"><span class="acct grow"><img src="' + cfg.account.img + '" alt=""><span style="min-width:0"><span class="nm">' + esc(cfg.account.name) + '</span><span class="em">' + esc(cfg.account.sub) + '</span></span></span>' + UI.icon('angle-small-up', 'i-16') + '</button></div></nav>';
    return h;
  };
  UI.bindSidebar = function (scope, cfg) {
    var sw = scope.querySelector('button[data-switcher]'); if (sw && cfg.switcher.menu) sw.onclick = function (e) { UI.menu(e.currentTarget, cfg.switcher.menu(), 'full'); };
    var ac = scope.querySelector('[data-acct]'); if (ac) ac.onclick = function (e) { UI.menu(e.currentTarget, cfg.account.menu(), 'up'); };
  };
  UI.drawer = function (cfg) {
    var el = document.createElement('div'); el.className = 'drawer';
    el.innerHTML = '<div class="drawer-bg"></div><div class="drawer-panel" role="dialog" aria-modal="true" aria-label="메뉴"><div><div class="drawer-close"><button type="button" class="icon-btn" aria-label="메뉴 닫기">' + UI.icon('cross-small') + '</button></div>' + UI.sidebarHTML(cfg, UI.path().split('?')[0]) + '</div></div>';
    document.body.appendChild(el); document.body.classList.add('has-dlg'); UI.syncReset();
    function close() { el.remove(); document.body.classList.remove('has-dlg'); UI.syncReset(); window.removeEventListener('hashchange', close); }
    el.querySelector('.drawer-bg').onclick = close; el.querySelector('.drawer-close button').onclick = close;
    el.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    el.addEventListener('click', function (e) { if (e.target.closest('a[href]')) setTimeout(close, 0); });
    window.addEventListener('hashchange', close);
    UI.bindSidebar(el, cfg);
    el.querySelector('.drawer-close button').focus();
  };

  /* ---------- 페이지 머리 ---------- */
  /* o: { crumb:[...]|null, back:{href,label}, title, titleAttrs, badge, primary:html, actions:html } */
  UI.pageHead = function (o) {
    var h = '';
    if (o.back) h += '<div class="back-row"><a class="back" href="' + o.back.href + '" data-crumb>' + UI.icon('angle-small-left') + esc(o.back.label) + '</a></div>';
    else if (o.crumb) h += '<p class="crumb" data-crumb>' + o.crumb.map(esc).join('<span class="sep" aria-hidden="true">/</span>') + '</p>';
    h += '<div class="head"><div class="head-l"><div class="title-row"><h1 class="title">' + esc(o.title) + '</h1>' + (o.badge || '') + '</div>' + (o.under || '') + '</div>' +
      ((o.primary || o.actions) ? '<div class="head-actions' + (o.actions ? '' : ' one') + '">' + (o.actions || '') + (o.primary || '') + '</div>' : '') + '</div>';
    return h;
  };
  UI.footer = function () {
    return '<footer class="foot"><span>시연용 프로토타입 · 샘플 데이터</span><span>솔담외식(가상 브랜드)</span><span>아이콘 Uicons by Flaticon</span></footer>';
  };

  /* ---------- 표 ---------- */
  /* cols: [{label, cls, m:'main'|'end'|'hide'|'ctl'}], rows: [{cells:[html...], href, attrs, m2}] */
  UI.table = function (cols, rows, opts) {
    opts = opts || {};
    var h = '<table class="tbl ' + (opts.cards === false ? '' : 'cards') + '"><thead><tr>' + cols.map(function (c) { return '<th class="' + (c.cls || '') + '" scope="col">' + esc(c.label) + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr class="' + (r.href ? 'rowlink ' : '') + (r.cls || '') + '" ' + (r.attrs || '') + (r.href ? ' data-href="' + r.href + '"' : '') + '>';
      r.cells.forEach(function (c, i) {
        var col = cols[i] || {}; var cls = (col.cls || '') + ' m-' + (col.m || 'hide');
        var inner = c;
        if (i === 0 && r.href) inner = '<a class="cell-link" href="' + r.href + '">' + c + '</a>';
        h += '<td class="' + cls + '">' + inner + '</td>';
      });
      if (r.m2 != null) h += '<td class="m2">' + r.m2 + '</td>';
      h += '</tr>';
    });
    if (!rows.length) h += '<tr><td colspan="' + cols.length + '" class="m-main"><div class="empty">' + (opts.empty || '항목이 없습니다') + '</div></td></tr>';
    return h + '</tbody></table>';
  };
  document.addEventListener('click', function (e) {
    var tr = e.target.closest('tr.rowlink'); if (!tr) return;
    if (e.target.closest('a,button,input,select,textarea,label')) return;
    location.hash = tr.getAttribute('data-href').replace(/^#/, '');
  });

  /* ---------- 로그인 ---------- */
  UI.login = function (o) {
    var appEl = document.getElementById('app');
    appEl.innerHTML = '<div class="login-wrap"><main class="login-panel" data-panel><form class="login-form" novalidate>' +
      '<span class="wordmark">' + UI.LOGO + esc(o.brand) + '</span>' +
      '<h1 class="title">' + esc(o.title) + '</h1>' +
      '<div class="field"><label class="label" for="login-id">' + esc(o.idLabel || '아이디') + '</label><input class="input" id="login-id" autocomplete="username" value="' + esc(o.id) + '"><p class="err"></p></div>' +
      '<div class="field" style="margin-top:0"><label class="label" for="login-pw">비밀번호</label><input class="input" id="login-pw" type="password" autocomplete="current-password" value="demo-1234"><p class="err"></p></div>' +
      '<div class="login-row"><label class="check"><input type="checkbox" checked><span>로그인 유지</span></label><button type="button" class="link-btn" data-forgot>비밀번호 찾기</button></div>' +
      '<button type="submit" class="btn btn-primary btn-block">로그인</button>' +
      '<p class="text">계정이 없으면 본사 운영지원팀에 요청하세요.</p></form></main></div>';
    var f = appEl.querySelector('form');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = UI.req(f.querySelector('#login-id'), '아이디를 입력하세요'); var b = UI.req(f.querySelector('#login-pw'), '비밀번호를 입력하세요');
      if (!a || !b) return;
      o.onLogin();
    });
    f.querySelector('[data-forgot]').onclick = function () {
      UI.dialog({ title: '비밀번호 재설정 요청', desc: '본사 운영지원팀에 재설정을 요청합니다. 등록된 휴대폰으로 임시 비밀번호가 문자로 발송됩니다.',
        body: '<div class="field"><label class="label" for="fp-id">아이디</label><input class="input" id="fp-id" value="' + esc(o.id) + '"></div>',
        actions: [{ label: '취소' }, { label: '요청 보내기', kind: 'primary', action: function () { UI.toast('재설정 요청을 보냈습니다 · 운영지원팀 확인 후 문자 발송'); } }] });
    };
    UI.syncReset();
  };

  /* ---------- 초기화 버튼(DemoKit.reset) ---------- */
  var resetBtn = null;
  UI.initReset = function (opts) {
    function go() {
      if (!root.DemoKit || !root.DemoKit.reset) return;
      resetBtn = root.DemoKit.reset({
        confirm: '시연 데이터를 처음 상태로 되돌릴까요?', position: (opts && opts.position) || 'bottom-right',
        onReset: function () { DB.reset(); location.hash = (opts && opts.home) || '#/'; location.reload(); }
      });
      UI.syncReset();
    }
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
    window.addEventListener('scroll', UI.syncReset, { passive: true });
    window.addEventListener('resize', UI.syncReset);
  };
  /* 떠 있는 초기화 버튼은 바닥글이 화면에 다 보일 때만(=조작 요소와 겹치지 않는 구역) 보인다 */
  UI.syncReset = function () {
    if (!resetBtn) return;
    if (UI.resetRule) { resetBtn.style.display = UI.resetRule() ? '' : 'none'; return; }
    var f = document.querySelector('.foot');
    var show = !document.body.classList.contains('has-dlg') && (!f || f.getBoundingClientRect().bottom <= innerHeight + 0.5);
    resetBtn.style.display = show ? '' : 'none';
  };

  root.UI = UI;
})(window);
