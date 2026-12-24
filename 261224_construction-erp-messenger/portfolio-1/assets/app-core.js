/* 모루워크 앱 — 공통: 상태, 휴대폰 틀, 라우터, 앱 바·하단 탭, 시트·토스트·배너, 공통 동작. */
(function (root) {
  'use strict';
  var Moru = root.Moru, Store = Moru.Store, Calc = Moru.Calc, Fmt = Moru.Fmt, esc = Fmt.esc;
  var App = root.App = { routes: [], actions: {}, S: null, mem: {} };
  var S = App.S = Store.load();
  if (!S.session.keep && !sessionStorage.getItem('moru.alive')) { S.session.loggedIn = false; Store.save(S); }
  sessionStorage.setItem('moru.alive', '1');

  App.save = function () { Store.save(App.S); };
  App.me = function () { return Calc.me(App.S); };
  App.co = function () { return App.S.session.companyId; };
  App.newId = function (p) { App.S.seq = (App.S.seq || 100) + 1; return p + App.S.seq; };
  App.img = function (n) { return 'assets/img/' + n + '.webp'; };
  App.av = function (u, size) {
    size = size || 40;
    if (!u) return '<span class="av av-' + size + '"></span>';
    if (u.img) return '<img class="av av-' + size + '" src="' + App.img(u.img) + '" alt="" width="' + size + '" height="' + size + '">';
    return '<span class="av av-' + size + '" aria-hidden="true">' + esc(u.name.charAt(0)) + '</span>';
  };
  App.uname = function (id) { var u = Calc.user(App.S, id); return u ? u.name : ''; };
  App.ufull = function (id) { var u = Calc.user(App.S, id); return u ? u.name + ' ' + u.title : ''; };
  App.statusTag = function (st) {
    var c = { '진행 중': 'blue', '진행': 'blue', '요청': 'blue', '결재 중': 'blue', '검토 요청': 'blue', '검토 중': 'blue', '수정 중': 'blue', '작성 중': '', '품의 중': 'blue',
      '승인 완료': 'green', '완료': 'green', '승인': 'green', '검토 완료': 'green', '저장됨': 'green', '전송됨': 'green',
      '반려': 'red', '지연': 'red', '기한 지남': 'red', '차단됨': 'red', '전송 대기': 'red',
      '공람': '', '참조': '', '대기': '', '예정': '', '수신': '' }[st];
    return '<span class="tag ' + (c || '') + '">' + esc(st) + '</span>';
  };

  /* ---------- 휴대폰 틀: 높이 min(932, 창-32), 앱 화면 640 미만이면 비율 축소 ---------- */
  function fit() {
    var ph = document.getElementById('phone'); if (!ph) return;
    if (innerWidth >= 600) {
      var avail = innerHeight - 32, H = Math.min(932, avail), sc = 1;
      if (H - 24 < 640) { H = 664; sc = avail / 664; }
      ph.style.setProperty('--ph', H + 'px'); ph.style.setProperty('--sc', sc);
      document.body.classList.toggle('scaled', sc < 1);
    } else { ph.style.removeProperty('--ph'); ph.style.removeProperty('--sc'); document.body.classList.remove('scaled'); }
    var rb = document.getElementById('kit-reset');
    if (rb) rb.setAttribute('data-pos', innerWidth >= 600 ? 'bottom-right' : 'bottom-left');
  }
  App.isFrame = function () { return innerWidth >= 600; };
  App.scrollTo = function (y) { if (App.isFrame()) document.getElementById('scroller').scrollTop = y; else window.scrollTo(0, y); };
  App.scrollPos = function () { return App.isFrame() ? document.getElementById('scroller').scrollTop : window.scrollY; };
  App.scrollBottom = function () { App.scrollTo(1e7); };

  /* ---------- 라우터 ---------- */
  App.parse = function () {
    var raw = location.hash.replace(/^#/, '') || '/'; var i = raw.indexOf('?');
    var path = i >= 0 ? raw.slice(0, i) : raw, q = new URLSearchParams(i >= 0 ? raw.slice(i + 1) : '');
    return { path: path, q: q, parts: path.split('/').filter(Boolean) };
  };
  App.route = function (pattern, fn) { App.routes.push({ re: pattern, fn: fn }); };
  var navCount = 0, lastPath = null;
  App.go = function (h) { if (location.hash === h) App.render(); else location.hash = h; };
  App.back = function (fallback) { if (navCount > 0) history.back(); else location.hash = fallback || '#/'; };

  App.render = function (keep) {
    var r = App.parse();
    if (!App.S.session.loggedIn && r.parts[0] !== 'login') { location.replace('#/login'); return; }
    var view = null;
    for (var i = 0; i < App.routes.length && !view; i++) {
      var m = r.path.match(App.routes[i].re);
      if (m) view = App.routes[i].fn(r, m);
    }
    if (!view) view = App.routes[0].fn(r, ['']);
    var y = keep ? App.scrollPos() : 0;
    var main = '<main class="view' + (view.fab ? ' has-fab' : '') + (view.noTabbar ? ' no-tabbar' : '') + (view.cls ? ' ' + view.cls : '') + '" id="main">' + view.body + '</main>';
    document.getElementById('scroller').innerHTML = view.bar + main;
    var dock = '';
    if (view.fab) dock += '<button type="button" class="fab" data-action="' + view.fab.action + '" aria-label="' + esc(view.fab.label) + '">' + icon('plus', 28) + '</button>';
    if (!view.noTabbar) dock += App.tabbar(view.tab);
    document.getElementById('dock').innerHTML = dock;
    document.getElementById('dock').style.display = dock ? '' : 'none';
    document.title = (view.title ? view.title + ' · ' : '') + '모루워크';
    document.body.classList.toggle('route-settings', r.parts[0] === 'settings' && !r.parts[1]);
    if (keep) App.scrollTo(y); else App.scrollTo(0);
    if (view.after) view.after();
    App.mem.routeChanged = false;
  };

  App.tabbar = function (cur) {
    var me = App.me(); var unread = Calc.unread(App.S, me.id);
    var tabs = [['home', '#/', 'home', '홈'], ['projects', '#/projects', 'building', '공사'], ['schedule', '#/schedule', 'calendar', '일정'], ['messenger', '#/messenger', 'chat', '메신저'], ['settings', '#/settings', 'gear', '설정']];
    return '<nav class="tabbar" aria-label="하단 메뉴">' + tabs.map(function (t) {
      var badge = t[0] === 'messenger' && unread ? '<span class="badge" aria-label="안 읽은 메시지 ' + unread + '개">' + unread + '</span>' : '';
      return '<a href="' + t[1] + '" data-tab="' + t[0] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + icon(t[2], 24) + '<span>' + t[3] + '</span>' + badge + '</a>';
    }).join('') + '</nav>';
  };

  /* 앱 바: left = 'mode' | 'back' */
  App.bar = function (o) {
    var left = o.left === 'back'
      ? '<button type="button" class="ibtn" data-action="back" data-fallback="' + esc(o.fallback || '#/') + '" aria-label="뒤로">' + icon('back') + '</button>'
      : App.modeBtn();
    var right = o.right != null ? o.right : App.stdRight();
    return '<header class="appbar' + (o.line ? ' line' : '') + '">' + left + '<h1' + (o.hideTitle ? ' class="sr"' : '') + '>' + esc(o.title) + '</h1><span class="sp"></span>' + right + '</header>';
  };
  App.modeBtn = function () {
    var S = App.S, co = S.companies.filter(function (c) { return c.id === S.session.companyId; })[0];
    var mode = Calc.modes.filter(function (m) { return m.id === S.session.mode; })[0];
    return '<button type="button" class="mode-btn" data-action="switch-mode" aria-label="회사·모드 바꾸기 (현재 ' + esc(co.short + ' ' + mode.name) + ')"><span class="mb-tx"><small>' + esc(co.name) + '</small><span>' + esc(mode.name) + '</span></span>' + icon('down', 18) + '</button>';
  };
  App.stdRight = function () {
    var n = Calc.notifUnread(App.S, App.me().id);
    return '<a class="ibtn" href="#/search" aria-label="검색">' + icon('search') + '</a>' +
      '<a class="ibtn" href="#/notifications" aria-label="알림' + (n ? ' ' + n + '개 안 읽음' : '') + '">' + icon('bell') + (n ? '<span class="dot">' + n + '</span>' : '') + '</a>';
  };
  App.tabs = function (items, cur, base) {
    return '<div class="tabs" role="tablist">' + items.map(function (t) {
      return '<a role="tab" href="' + base + t[0] + '" aria-selected="' + (cur === t[0]) + '">' + esc(t[1]) + (t[2] != null ? '<span class="n">' + t[2] + '</span>' : '') + '</a>';
    }).join('') + '</div>';
  };

  /* ---------- 시트·토스트·배너 ---------- */
  var lastFocus = null;
  App.sheet = function (title, body, foot, opts) {
    opts = opts || {};
    lastFocus = document.activeElement;
    var L = document.getElementById('layer');
    L.innerHTML = '<div class="scrim" data-close></div><div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="sh"><h2>' + esc(title) + '</h2><button type="button" class="ibtn" data-action="close-sheet" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="sb">' + body + '</div>' + (foot ? '<div class="sf">' + foot + '</div>' : '') + '</div>';
    var first = L.querySelector('.sheet .sb [autofocus]') || L.querySelector('.sheet button, .sheet input, .sheet select, .sheet textarea');
    if (first) setTimeout(function () { first.focus(); }, 30);
    if (opts.after) opts.after(L.querySelector('.sheet'));
    return L.querySelector('.sheet');
  };
  App.closeSheet = function () {
    var L = document.getElementById('layer'); var t = L.querySelector('.toast, .banner');
    L.querySelectorAll('.scrim, .sheet').forEach(function (n) { n.remove(); });
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  };
  var toastTimer = null;
  App.toast = function (msg, undo) {
    var L = document.getElementById('layer');
    var old = L.querySelector('.toast'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button type="button">되돌리기</button>' : '');
    if (undo) t.querySelector('button').onclick = function () { t.remove(); undo(); };
    L.appendChild(t);
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.remove(); }, undo ? 5000 : 2500);
  };
  var bannerTimer = null;
  App.banner = function (title, text, sub, link) {
    if (!App.S.settings.push) return;
    var L = document.getElementById('layer');
    var old = L.querySelector('.banner'); if (old) old.remove();
    var b = document.createElement(link ? 'a' : 'div'); b.className = 'banner'; b.setAttribute('role', 'status');
    if (link) b.href = link;
    b.innerHTML = '<span class="app" aria-hidden="true">M</span><span class="tx"><small>모루워크 · 지금' + (sub ? ' · ' + esc(sub) : '') + '</small><b>' + esc(title) + '</b><span>' + esc(text) + '</span></span>';
    b.addEventListener('click', function () { b.remove(); });
    L.appendChild(b);
    clearTimeout(bannerTimer); bannerTimer = setTimeout(function () { b.remove(); }, 4000);
  };
  App.notify = function (to, n) {
    n.id = App.newId('N'); n.to = to; n.at = Fmt.nowIso(); n.read = false; App.S.notifications.push(n);
  };
  App.erpCard = function (projectId, title, meta, link, img) {
    var room = App.S.rooms.filter(function (r) { return r.projectId === projectId && r.kind === 'project'; })[0];
    if (!room) return;
    App.S.messages.push({ id: App.newId('m'), room: room.id, from: 'erp', at: Fmt.nowIso(), type: 'card', card: { kind: 'ERP 알림', title: title, meta: meta, link: link, img: img }, readBy: [App.me().id], status: 'sent' });
  };
  App.logError = function (text) { App.S.errors.unshift({ at: Fmt.nowIso(), text: text }); };

  /* ---------- 공통 동작 ---------- */
  var A = App.actions;
  A.back = function (el) { App.back(el.getAttribute('data-fallback')); };
  A['close-sheet'] = function () { App.closeSheet(); };
  A['switch-mode'] = function () {
    var S = App.S;
    var body = '<div class="sec">회사</div>' + S.companies.map(function (c) {
      var u = Calc.user(S, Calc.modeUser[c.id].site);
      return '<button type="button" class="opt" role="menuitemradio" aria-checked="' + (S.session.companyId === c.id) + '" data-action="set-company" data-company="' + c.id + '">' + icon('building', 24) +
        '<span class="tx"><b>' + esc(c.name) + '</b><span>' + (S.session.companyId === c.id ? '현재 회사' : '다른 회사 계정 · ' + esc(u.name + ' ' + u.title)) + '</span></span>' + icon('check', 20, 'ck') + '</button>';
    }).join('') + '<div class="sec">모드</div>' + Calc.modes.map(function (m) {
      var u = Calc.user(S, Calc.modeUser[S.session.companyId][m.id]);
      return '<button type="button" class="opt" role="menuitemradio" aria-checked="' + (S.session.mode === m.id) + '" data-action="set-mode" data-mode="' + m.id + '">' + App.av(u, 36) +
        '<span class="tx"><b>' + esc(m.name) + '</b><span>' + esc(u.name + ' ' + u.title + ' · ' + m.desc) + '</span></span>' + icon('check', 20, 'ck') + '</button>';
    }).join('');
    App.sheet('회사·모드 바꾸기', body);
  };
  A['set-mode'] = function (el) {
    var m = el.getAttribute('data-mode'); App.S.session.mode = m; App.mem.roomSearch = null; App.mem.roomSearchOpen = null; App.save(); App.closeSheet();
    var md = Calc.modes.filter(function (x) { return x.id === m; })[0];
    App.go('#/'); App.toast(md.name + ' 모드 · ' + App.me().name);
  };
  A['set-company'] = function (el) {
    var c = el.getAttribute('data-company'); App.S.session.companyId = c; App.S.session.mode = 'site'; App.save(); App.closeSheet();
    App.go('#/'); App.toast(App.S.companies.filter(function (x) { return x.id === c; })[0].name + ' · ' + App.me().name);
  };
  A['toggle-star'] = function (el) {
    var k = App.S.tasks.filter(function (t) { return t.id === el.getAttribute('data-id'); })[0];
    if (k) { k.star = !k.star; App.save(); el.classList.toggle('on', k.star); el.setAttribute('aria-pressed', k.star); }
  };

  /* ---------- 시작 ---------- */
  function boot() {
    fit(); addEventListener('resize', fit);
    if (root.DemoKit && DemoKit.reset) {
      DemoKit.reset({ onReset: function () { Store.reset(); sessionStorage.removeItem('moru.alive'); location.hash = '#/'; location.reload(); },
        position: innerWidth >= 600 ? 'bottom-right' : 'bottom-left' });
      fit();
    }
    addEventListener('hashchange', function () {
      var p = App.parse().path; if (p !== lastPath) navCount++; lastPath = p;
      App.closeSheet(); App.mem.routeChanged = true; App.render();
    });
    addEventListener('storage', function (e) { if (e.key === Store.key) { App.S = Store.load(); App.render(true); } });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { var fresh = Store.load(); if (JSON.stringify(fresh) !== JSON.stringify(App.S)) { App.S = fresh; App.render(true); } } });
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) { App.closeSheet(); return; }
      var el = e.target.closest('[data-action]');
      if (!el) return;
      var a = el.getAttribute('data-action');
      if (A[a]) { e.preventDefault(); A[a](el, e); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.querySelector('#layer .sheet')) App.closeSheet();
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role=button][data-action]')) { e.preventDefault(); e.target.click(); }
    });
    lastPath = App.parse().path;
    App.render();
  }
  App.boot = boot;
})(window);
