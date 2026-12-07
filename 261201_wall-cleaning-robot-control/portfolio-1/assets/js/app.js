/* WALLNOVA 관제 — 화면 틀(세로 메뉴·상단 헤더·바닥글)과 해시 경로 */
(function (root) {
  'use strict';
  var V = root.VIEWS || {};
  var icon = ui.icon, esc = ui.esc;

  var NAV = [
    { group: '운영', items: [
      { id: 'dashboard', label: '관제 대시보드', href: '#/dashboard', icon: 'layout-dashboard' },
      { id: 'live', label: '실시간 관제', href: '#/live', icon: 'video' },
      { id: 'robots', label: '로봇 관제', href: '#/robots/SR-03', icon: 'robot' },
      { id: 'control', label: '원격 제어', href: '#/control/SR-03', icon: 'hand-finger' },
      { id: 'zones', label: '작업구역', href: '#/zones', icon: 'grid-dots' },
      { id: 'safety', label: '안전·알림', href: '#/safety', icon: 'shield-check' }
    ] },
    { group: '작업 관리', items: [
      { id: 'projects', label: '프로젝트', href: '#/projects', icon: 'briefcase' },
      { id: 'schedule', label: '작업 일정', href: '#/schedule', icon: 'calendar' },
      { id: 'history', label: '작업 이력', href: '#/history', icon: 'history' },
      { id: 'photos', label: '현장 사진', href: '#/photos', icon: 'photo' },
      { id: 'quotes', label: '견적', href: '#/quotes', icon: 'file-invoice' },
      { id: 'reports', label: '보고서', href: '#/reports', icon: 'file-report' }
    ] },
    { group: '관리', items: [
      { id: 'admin-overview', label: '관리 현황', href: '#/admin/overview', icon: 'chart-bar' },
      { id: 'admin-users', label: '사용자·권한', href: '#/admin/users', icon: 'users' },
      { id: 'admin-assets', label: '로봇·건물·고객', href: '#/admin/assets', icon: 'building-skyscraper' },
      { id: 'admin-logs', label: '운영 로그', href: '#/admin/logs', icon: 'list-details' },
      { id: 'admin-settings', label: '시스템 설정', href: '#/admin/settings', icon: 'settings' }
    ] }
  ];

  var ROUTES = [
    [/^\/dashboard$/, 'dashboard', 'dashboard'],
    [/^\/live$/, 'live', 'live'],
    [/^\/robots\/(SR-\d{2})$/, 'robots', 'robot'],
    [/^\/control\/(SR-\d{2})$/, 'control', 'control'],
    [/^\/zones$/, 'zones', 'zones'],
    [/^\/safety$/, 'safety', 'safety'],
    [/^\/projects$/, 'projects', 'projects'],
    [/^\/schedule$/, 'schedule', 'schedule'],
    [/^\/history$/, 'history', 'history'],
    [/^\/photos$/, 'photos', 'photos'],
    [/^\/quotes$/, 'quotes', 'quotes'],
    [/^\/reports$/, 'reports', 'reports'],
    [/^\/reports\/new$/, 'reports', 'reportNew'],
    [/^\/admin\/overview$/, 'admin-overview', 'adminOverview'],
    [/^\/admin\/users$/, 'admin-users', 'adminUsers'],
    [/^\/admin\/assets$/, 'admin-assets', 'adminAssets'],
    [/^\/admin\/logs$/, 'admin-logs', 'adminLogs'],
    [/^\/admin\/settings$/, 'admin-settings', 'adminSettings']
  ];

  var LOGO_MARK = '<svg class="brand-mark" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><rect width="32" height="32" rx="8" fill="#066fd1"/>' +
    '<g fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><rect x="7" y="7" width="13" height="18" rx="1.5"/><path d="M7 13h13M7 19h13M13.5 7v18"/></g>' +
    '<path d="M24.5 12.5c1.6 2.2 2.5 3.7 2.5 4.9a2.5 2.5 0 0 1-5 0c0-1.2.9-2.7 2.5-4.9z" fill="#fff"/></svg>';
  function brand(small) {
    return '<span class="brand">' + LOGO_MARK + '<span class="brand-word">WALLNOVA</span>' + (small ? '' : '<span class="brand-sub">관제</span>') + '</span>';
  }

  var cleanup = [];
  function onLeave(fn) { cleanup.push(fn); }
  root.APP = { onLeave: onLeave, go: function (h) { if (location.hash === h) render(); else location.hash = h; }, brand: brand, NAV: NAV };

  function sidebar(active) {
    var s = api.getSession();
    var groups = NAV.map(function (g) {
      return '<li class="nav-section-title">' + esc(g.group) + '</li>' + g.items.map(function (it) {
        var on = it.id === active;
        return '<li class="nav-item' + (on ? ' active' : '') + '"><a class="nav-link' + (on ? ' active' : '') + '" href="' + it.href + '" data-nav="' + it.id + '"' + (on ? ' aria-current="page"' : '') + '>' +
          '<span class="nav-link-icon">' + icon(it.icon) + '</span><span class="nav-link-title">' + esc(it.label) + '</span></a></li>';
      }).join('');
    }).join('');
    return '<aside class="navbar navbar-vertical navbar-expand-lg" data-testid="sidebar" aria-label="주 메뉴">' +
      '<div class="container-fluid">' +
      '<button class="navbar-toggler" type="button" aria-controls="sidebar-menu" aria-expanded="false" aria-label="메뉴 열기" data-menu-toggle><span class="navbar-toggler-icon"></span></button>' +
      '<div class="navbar-brand navbar-brand-autodark"><a href="#/dashboard" class="brand-link" aria-label="WALLNOVA 관제 대시보드로">' + brand() + '</a></div>' +
      '<div class="navbar-nav flex-row d-lg-none"><div class="nav-item dropdown">' +
      '<button type="button" class="nav-link d-flex lh-1 p-0 px-1 btn-44" data-dd aria-haspopup="true" aria-expanded="false" aria-label="계정 메뉴(' + esc(s.user) + ')"><span class="avatar avatar-sm avatar-initial">' + esc(ui.initials(s.user)) + '</span></button>' +
      '<div class="dropdown-menu dropdown-menu-end dropdown-menu-arrow"><div class="dropdown-header">' + esc(s.user) + ' · ' + esc(s.role) + '</div><a href="#/admin/overview" class="dropdown-item">' + icon('chart-bar', 'dropdown-item-icon') + '관리 현황</a><a href="#/admin/settings" class="dropdown-item">' + icon('settings', 'dropdown-item-icon') + '시스템 설정</a><div class="dropdown-divider"></div><button type="button" class="dropdown-item" data-logout>' + icon('logout', 'dropdown-item-icon') + '로그아웃</button></div>' +
      '</div></div>' +
      '<div class="collapse navbar-collapse" id="sidebar-menu"><ul class="navbar-nav pt-lg-3">' + groups + '</ul></div>' +
      '</div></aside>';
  }

  function header() {
    var s = api.getSession(), w = api.getWeather();
    var alerts = api.getAlerts().filter(function (a) { return a.unread; }).slice(0, 3);
    var unread = alerts.length;
    return '<header class="navbar navbar-expand-md d-none d-lg-flex d-print-none app-topbar" aria-label="상단 도구">' +
      '<div class="container-xl">' +
      '<div class="weather-chip" aria-label="현재 기상">' + icon('wind', 'text-red') + '<span>' + esc(w.place) + ' 풍속 <strong>' + w.wind + ' m/s</strong></span><span class="badge bg-red-lt ms-1">' + icon('alert-triangle', 'icon-sm') + '작업 중지 권고</span></div>' +
      '<div class="navbar-nav flex-row order-md-last ms-auto">' +
      '<div class="nav-item dropdown d-flex me-2">' +
      '<button type="button" class="nav-link px-0 btn-44 justify-content-center" data-dd aria-haspopup="true" aria-expanded="false" aria-label="알림 ' + unread + '건 보기" data-testid="bell">' + icon('bell') + (unread ? '<span class="badge bg-red badge-dot-44"></span>' : '') + '</button>' +
      '<div class="dropdown-menu dropdown-menu-arrow dropdown-menu-end dropdown-menu-card" style="width:24rem"><div class="card"><div class="card-header"><h3 class="card-title">알림</h3><div class="card-actions"><span class="text-secondary">읽지 않음 ' + unread + '건</span></div></div>' +
      '<div class="list-group list-group-flush list-group-hoverable">' + alerts.map(function (a) {
        return '<a href="' + a.link + '" class="list-group-item list-group-item-action" data-alert-detail="' + a.id + '"><div class="row align-items-center"><div class="col-auto"><span class="status-dot status-dot-animated bg-' + a.color + ' d-block"></span></div>' +
          '<div class="col text-truncate"><div class="text-body d-block fw-medium">' + esc(a.title) + '</div><div class="d-block text-secondary text-truncate mt-n1">' + esc(a.body) + ' · ' + esc(a.time) + '</div></div></div></a>';
      }).join('') + '</div><div class="card-footer p-0"><a href="#/safety" class="btn btn-ghost-primary w-100 rounded-0">안전·알림에서 모두 보기</a></div></div></div></div>' +
      '<div class="nav-item dropdown">' +
      '<button type="button" class="nav-link d-flex lh-1 p-0 px-2 account-btn" data-dd aria-haspopup="true" aria-expanded="false" data-testid="account-name" aria-label="계정 메뉴 ' + esc(s.user) + '">' +
      '<span class="avatar avatar-sm avatar-initial">' + esc(ui.initials(s.user)) + '</span>' +
      '<span class="d-none d-xl-block ps-2 text-start"><span class="d-block account-name">' + esc(s.user) + '</span><span class="d-block mt-1 small text-secondary">' + esc(s.role) + '</span></span>' + icon('chevron-down', 'icon-sm ms-1 text-secondary') + '</button>' +
      '<div class="dropdown-menu dropdown-menu-end dropdown-menu-arrow"><div class="dropdown-header">' + esc(s.user) + ' · 관리자 권한</div><a href="#/admin/overview" class="dropdown-item">' + icon('chart-bar', 'dropdown-item-icon') + '관리 현황</a><a href="#/admin/users" class="dropdown-item">' + icon('users', 'dropdown-item-icon') + '사용자·권한</a><a href="#/admin/settings" class="dropdown-item">' + icon('settings', 'dropdown-item-icon') + '시스템 설정</a><div class="dropdown-divider"></div>' +
      '<button type="button" class="dropdown-item" data-logout data-testid="logout">' + icon('logout', 'dropdown-item-icon') + '로그아웃</button></div>' +
      '</div></div></div></header>';
  }

  function footer() {
    return '<footer class="footer footer-transparent d-print-none"><div class="container-xl"><div class="row text-center align-items-center flex-row-reverse">' +
      '<div class="col-lg-auto ms-lg-auto"><span class="text-secondary">관제 콘솔 v0.9 · 데이터 기준 2026-12-07</span></div>' +
      '<div class="col-12 col-lg-auto mt-3 mt-lg-0"><span class="text-secondary">© 2026 월노바 WALLNOVA(가상 브랜드) · 시연용 프로토타입 · 샘플 데이터</span></div>' +
      '</div></div></footer>';
  }

  function pageHeader(v) {
    if (v.customHeader) return v.customHeader;
    return '<div class="page-header d-print-none"><div class="container-xl"><div class="row g-2 align-items-center">' +
      '<div class="col">' + (v.pretitle ? '<div class="page-pretitle" data-testid="page-pretitle">' + esc(v.pretitle) + '</div>' : '') +
      '<h1 class="page-title" data-testid="page-title" tabindex="-1">' + esc(v.title) + '</h1>' + (v.subtitle ? '<div class="text-secondary mt-1">' + v.subtitle + '</div>' : '') + '</div>' +
      (v.actions ? '<div class="col-12 col-sm-auto ms-auto d-print-none"><div class="btn-list">' + v.actions + '</div></div>' : '') +
      '</div></div></div>';
  }

  function parse() {
    var h = (location.hash || '').replace(/^#/, '');
    if (!h || h === '/') return { nav: 'dashboard', view: 'dashboard', params: [] };
    if (h === '/robots') return { redirect: '#/robots/SR-03' };
    if (h === '/control') return { redirect: '#/control/SR-03' };
    if (h === '/admin') return { redirect: '#/admin/overview' };
    if (h === '/login') return { view: 'login' };
    for (var i = 0; i < ROUTES.length; i++) {
      var m = ROUTES[i][0].exec(h);
      if (m) return { nav: ROUTES[i][1], view: ROUTES[i][2], params: m.slice(1) };
    }
    return { nav: null, view: 'notFound', params: [] };
  }

  var firstRender = true;
  function render() {
    cleanup.splice(0).forEach(function (fn) { try { fn(); } catch (e) { /* */ } });
    ui.closeModal(true);
    var r = parse();
    if (r.redirect) { location.replace(r.redirect); return; }
    var app = document.getElementById('app');
    var s = api.getSession();
    if (r.view === 'login' || !s.loggedIn) {
      if (!s.loggedIn && r.view !== 'login') { history.replaceState(null, '', '#/login'); }
      document.title = '로그인 · WALLNOVA 관제';
      app.innerHTML = V.login.render();
      V.login.mount(app.querySelector('.page'));
      return;
    }
    var view = V[r.view].apply(null, r.params || []);
    if (!view) { r.nav = null; view = V.notFound(); }
    document.title = view.title + ' · WALLNOVA 관제';
    app.innerHTML = '<div class="page">' + sidebar(r.nav) + header() +
      '<div class="page-wrapper"><main id="main" tabindex="-1">' + pageHeader(view) +
      '<div class="page-body"><div class="container-xl">' + view.body + '</div></div></main>' + footer() + '</div></div>';
    if (view.mount) view.mount(app.querySelector('.page'));
    document.body.classList.remove('at-bottom'); requestAnimationFrame(function () { var d = document.scrollingElement || document.documentElement; document.body.classList.toggle('at-bottom', d.scrollTop + innerHeight >= d.scrollHeight - 4); });
    if (!firstRender) {
      window.scrollTo(0, 0);
      var h1 = app.querySelector('[data-testid=page-title]');
      if (h1 && document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-testid=sidebar]')) h1.focus({ preventScroll: true });
    }
    firstRender = false;
  }
  root.APP.render = render;
  root.APP.refreshHeader = function () { var h = document.querySelector('.app-topbar'); if (h) h.outerHTML = header(); };

  /* 공통 이벤트 */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var lo = t.closest('[data-logout]');
    if (lo) { e.preventDefault(); ui.closeDropdowns(); api.logout(); location.hash = '#/login'; if (location.hash === '#/login') render(); return; }
    var mt = t.closest('[data-menu-toggle]');
    if (mt) { var m = document.getElementById('sidebar-menu'); var open = !m.classList.contains('show'); m.classList.toggle('show', open); mt.setAttribute('aria-expanded', open ? 'true' : 'false'); mt.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기'); return; }
    /* 지금 화면으로 가는 링크(드롭다운·선택 목록): 이동 대신 해당 위치로 초점을 옮긴다 */
    var self = t.closest('a[href^="#/"]');
    if (self && self.getAttribute('href') === location.hash && !self.hasAttribute('data-alert-detail') && !self.closest('[data-testid=sidebar] .navbar-nav:not(.flex-row)')) {
      e.preventDefault(); ui.closeDropdowns();
      var target = self.getAttribute('href') === '#/safety' ? document.querySelector('[data-testid=alert-list]') : null;
      if (target) { target.setAttribute('tabindex', '-1'); target.scrollIntoView({ block: 'start' }); target.focus({ preventScroll: true }); ui.toast('이 화면의 알림 목록입니다', 'info'); }
      else { window.scrollTo(0, 0); var h1 = document.querySelector('[data-testid=page-title]'); if (h1) h1.focus({ preventScroll: true }); ui.toast('지금 보고 있는 화면입니다', 'info'); }
      return;
    }
    var ad = t.closest('[data-alert-detail]');
    if (ad) { e.preventDefault(); ui.closeDropdowns(); V.alertDetail(ad.getAttribute('data-alert-detail')); return; }
    var go = t.closest('[data-go]');
    if (go && !t.closest('a,button,input,select,textarea,label')) { location.hash = go.getAttribute('data-go'); }
  });
  document.addEventListener('keydown', function (e) {
    var go = e.target.closest && e.target.closest('[data-go]');
    if (go && e.target === go && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); location.hash = go.getAttribute('data-go'); }
  });

  window.addEventListener('hashchange', render);
  function start() {
    render();
    if (root.DemoKit && DemoKit.reset) {
      DemoKit.reset({ position: 'bottom-right', onReset: function () { api.resetAll(); location.hash = '#/dashboard'; location.reload(); } });
    }
    var atBottom = function () { var d = document.scrollingElement || document.documentElement; document.body.classList.toggle('at-bottom', d.scrollTop + innerHeight >= d.scrollHeight - 4); };
    window.addEventListener('scroll', atBottom, { passive: true }); window.addEventListener('resize', atBottom); setInterval(atBottom, 500); atBottom();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})(window);
