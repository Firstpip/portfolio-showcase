/* 공통 틀: 해시 라우터, 헤더·메뉴 줄·바닥글(원본 index.html 가로 레이아웃), 드롭다운, 확인 창, 토스트, 로그인 */
(function (root) {
  'use strict';
  var DB = root.DB, icon = root.icon;
  var App = root.App = { routes: [], cfg: null, cur: null, timers: [] };

  /* ---------- 도움 함수 ---------- */
  var esc = App.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  App.won = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  App.riskBadge = function (r, extra) {
    var R = DB.RISK[r];
    return '<span class="badge ' + R.cls + '" data-testid="risk-badge"' + (extra || '') + '>' + icon(R.icon) + R.label + '</span>';
  };
  App.evState = function (e) {
    var cls = e.state === 'resolved' ? 'c-patrol' : e.state === 'dispatched' ? 'c-dispatched' : 'c-error';
    return '<span class="state ' + cls + '"><span class="status-dot' + (e.state === 'resolved' ? '' : '') + '"></span><span class="st-text">' + DB.EV_STATE[e.state] + '</span></span>';
  };
  App.robotState = function (r, testid) {
    var S = DB.ROBOT_STATE[r.state];
    var dot = r.state === 'offline' ? '<span class="status-dot hollow"></span>' : r.state === 'charging' ? icon('bolt', 'icon-sm') : '<span class="status-dot"></span>';
    return '<span class="state ' + S.cls + '"' + (testid ? ' data-testid="robot-state"' : '') + '>' + dot + '<span class="st-text">' + S.label + '</span></span>';
  };
  App.pageHeader = function (o) {
    return '<div class="page-header">' +
      '<div class="ph-text"><div class="page-pretitle" data-testid="page-pretitle">' + o.pretitle + '</div>' +
      '<h2 class="page-title" data-testid="page-title">' + o.title + '</h2>' + (o.sub ? '<div class="page-subtitle">' + o.sub + '</div>' : '') + '</div>' +
      (o.actions ? '<div class="page-actions">' + o.actions + '</div>' : '') + '</div>';
  };
  App.img = function (name) { return 'assets/img/' + name + '.webp'; };
  App.download = function (filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  App.go = function (hash) { if (location.hash === hash) App.render(); else location.hash = hash; };

  /* ---------- 토스트 ---------- */
  App.toast = function (title, sub, err) {
    var wrap = document.getElementById('toast-wrap');
    var t = document.createElement('div');
    t.className = 'toast' + (err ? ' err' : ''); t.setAttribute('role', 'status');
    t.innerHTML = icon(err ? 'alertCircle' : 'circleCheck') + '<div><b>' + esc(title) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>';
    wrap.appendChild(t);
    setTimeout(function () { t.remove(); }, 3000);
  };

  /* ---------- 확인 창(모달) ---------- */
  var lastFocus = null;
  App.modal = function (o) {
    App.closeModal();
    lastFocus = document.activeElement;
    var bd = document.createElement('div');
    bd.className = 'modal-backdrop'; bd.id = 'modal-root';
    bd.innerHTML = '<div class="modal ' + (o.size || '') + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      (o.status ? '<div class="modal-status" style="background:' + o.status + '"></div>' : '') +
      '<div class="modal-header"><h3 class="modal-title" id="modal-title">' + o.title + '</h3><button type="button" class="icon-btn" data-modal-close aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' + o.body + '</div>' +
      '<div class="modal-footer">' + (o.noCancel ? '' : '<button type="button" class="btn" data-modal-close data-testid="confirm-cancel">' + (o.cancelText || '취소') + '</button>') +
      (o.okText ? '<button type="button" class="btn ' + (o.okClass || 'btn-primary') + '" data-testid="confirm-ok" data-modal-ok>' + o.okText + '</button>' : '') + '</div></div>';
    document.body.appendChild(bd);
    var m = bd.querySelector('.modal');
    bd.addEventListener('mousedown', function (e) { if (e.target === bd) App.closeModal(); });
    bd.querySelectorAll('[data-modal-close]').forEach(function (b) { b.addEventListener('click', function () { App.closeModal(); if (o.onCancel) o.onCancel(); }); });
    var ok = bd.querySelector('[data-modal-ok]');
    if (ok) ok.addEventListener('click', function () { var r = o.onOk ? o.onOk(m) : true; if (r !== false) App.closeModal(); });
    if (o.mount) o.mount(m);
    var f = m.querySelector('[autofocus]') || m.querySelector('.modal-body input, .modal-body select, .modal-body textarea') || ok || m.querySelector('button');
    if (f) f.focus();
    return m;
  };
  App.closeModal = function () {
    var bd = document.getElementById('modal-root');
    if (bd) { bd.remove(); if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); }
  };
  App.confirm = function (title, body, okText, onOk, okClass) {
    return App.modal({ title: title, body: '<p>' + body + '</p>', okText: okText, okClass: okClass, onOk: onOk });
  };

  /* ---------- 헤더·메뉴 ---------- */
  function headerHtml(user) {
    var s = DB.state();
    var open = DB.openEvents();
    var alerts = open.map(function (e) {
      var col = e.risk === 'critical' ? 'var(--danger)' : e.risk === 'high' ? 'var(--orange)' : 'var(--yellow)';
      return '<a class="alert-item" href="index.html#/events/' + e.id + '"><span class="status-dot" style="color:' + col + '"></span><span><span class="ai-title">' + esc(e.type) + ' · ' + esc(e.loc) + '</span><span class="ai-sub">' + e.id + ' · ' + DB.RISK[e.risk].label + ' · ' + DB.EV_STATE[e.state] + '</span></span><span class="text-secondary">' + e.time + '</span></a>';
    });
    var resolvedToday = s.events.filter(function (e) { return e.state === 'resolved' && e.resolvedNow; });
    resolvedToday.forEach(function (e) {
      alerts.push('<a class="alert-item" href="index.html#/events/' + e.id + '"><span class="status-dot" style="color:var(--success)"></span><span><span class="ai-title">' + esc(e.type) + ' · ' + esc(e.loc) + '</span><span class="ai-sub">' + e.id + ' · 조치 완료</span></span><span class="text-secondary">' + (e.resolvedAt || '') + '</span></a>');
    });
    s.robots.filter(function (r) { return r.state === 'offline' || r.state === 'error'; }).forEach(function (r) {
      alerts.push('<a class="alert-item" href="index.html#/control?robot=' + r.id + '"><span class="status-dot" style="color:var(--muted)"></span><span><span class="ai-title">' + r.id + ' ' + (r.state === 'offline' ? '통신 장애' : esc(r.warn)) + '</span><span class="ai-sub">' + (r.state === 'offline' ? '마지막 수신 ' + r.lastSeen + ' · ' : '로봇 이상 · ') + esc(r.loc) + '</span></span><span class="text-secondary">' + (r.state === 'offline' ? '14:41' : '14:12') + '</span></a>');
    });
    var dark = s.theme === 'dark';
    return '<div class="container-xl">' +
      '<button type="button" class="icon-btn hamburger" data-testid="nav-toggle" aria-label="메뉴 열기" aria-expanded="false" aria-controls="main-nav">' + icon('menu') + '</button>' +
      '<a class="brand" href="index.html#/" aria-label="KORVIX 관제 홈"><span class="brand-mark">' + icon('target') + '</span>KORVIX <small>관제</small></a>' +
      '<div class="header-tools">' +
      '<div class="dropdown site-btn"><button type="button" class="btn" data-dd="site-menu-dd" data-testid="site-menu" aria-expanded="false">' + icon('building') + '판교 제1센터' + icon('chevDown', 'icon-sm') + '</button>' +
      '<div class="dropdown-menu" id="site-menu-dd"><div class="dropdown-header">사이트 선택</div>' +
      '<button type="button" class="dropdown-item" aria-current="true">' + icon('check') + '판교 제1센터<span class="di-meta">현재</span></button>' +
      '<button type="button" class="dropdown-item" aria-disabled="true" disabled>' + icon('lock') + '가산 제2센터<span class="di-meta">접근 권한 없음</span></button></div></div>' +
      '<button type="button" class="icon-btn tool-desktop" data-testid="theme-toggle" aria-pressed="' + dark + '" aria-label="' + (dark ? '주간 화면으로' : '야간 관제 모드') + '" title="야간 관제 모드">' + icon(dark ? 'sun' : 'moon') + '</button>' +
      '<div class="dropdown tool-desktop"><button type="button" class="icon-btn" data-dd="alerts-dd" data-testid="alerts-menu" aria-expanded="false" aria-label="실시간 경고 ' + open.length + '건">' + icon('bell') + (open.length ? '<span class="dot"></span>' : '') + '</button>' +
      '<div class="dropdown-menu alerts-menu" id="alerts-dd"><div class="card-header"><h3 class="card-title">실시간 경고</h3><span class="badge bg-danger-lt">미조치 ' + open.length + '</span></div>' + alerts.join('') + '<a class="dropdown-item alerts-all" href="index.html#/alerts" data-testid="alerts-all">' + icon('bell') + '모든 알림 보기' + icon('chevRight', 'icon-sm') + '</a></div></div>' +
      '<div class="dropdown tool-desktop"><button type="button" class="icon-btn" data-dd="apps-dd" data-testid="apps-menu" aria-expanded="false" aria-label="바로가기">' + icon('apps') + '</button>' +
      '<div class="dropdown-menu" id="apps-dd"><div class="dropdown-header">바로가기</div>' +
      (user.admin ? '<a class="dropdown-item" href="admin.html#/logs">' + icon('listSearch') + '이벤트 로그 조회</a><a class="dropdown-item" href="admin.html#/floor-editor">' + icon('vector') + '평면도 편집</a><a class="dropdown-item" href="admin.html#/users">' + icon('users') + '사용자와 권한</a>' : '') +
      '<a class="dropdown-item" href="index.html#/reports">' + icon('file') + '보고서</a></div></div>' +
      '<div class="dropdown tool-desktop"><button type="button" class="icon-btn lang-btn" data-dd="lang-dd" data-testid="lang-menu" aria-expanded="false" aria-label="언어 선택">KO</button>' +
      '<div class="dropdown-menu" id="lang-dd"><button type="button" class="dropdown-item" aria-current="true">' + icon('check') + '한국어</button><button type="button" class="dropdown-item" aria-disabled="true" disabled>' + icon('world') + 'English<span class="di-meta">협의 후 지원</span></button></div></div>' +
      '<div class="dropdown"><button type="button" class="user-btn" data-dd="user-dd" data-testid="user-menu" aria-expanded="false" aria-label="사용자 메뉴 ' + esc(user.name) + '"><img class="avatar" src="' + user.avatar + '" alt=""><span class="u-text"><span class="u-name" data-testid="user-name">' + esc(user.name) + '</span><span class="u-role">' + esc(user.title) + '</span></span></button>' +
      '<div class="dropdown-menu" id="user-dd"><div class="dropdown-header">' + esc(user.email) + '</div>' +
      (user.admin ? '<a class="dropdown-item" href="admin.html#/users">' + icon('settings') + '관리자 콘솔</a><a class="dropdown-item" href="admin.html#/settings">' + icon('adjust') + '시스템 설정</a>' : '') +
      '<a class="dropdown-item" href="index.html#/">' + icon('desktop') + '관제 화면</a><div class="dropdown-divider"></div>' +
      '<button type="button" class="dropdown-item" data-testid="logout">' + icon('logout') + '로그아웃</button></div></div>' +
      '</div></div>';
  }
  function navHtml(user) {
    var items = App.cfg.nav.map(function (n) {
      return '<li class="nav-item" data-nav="' + n.id + '"><a class="nav-link" href="' + n.href + '" data-testid="nav-' + n.id + '">' + icon(n.icon) + n.label + '</a></li>';
    }).join('');
    var end = App.cfg.navEnd(user);
    return '<div class="container-xl"><ul class="nav-list">' + items + '</ul>' + (end ? '<div class="nav-end">' + end + '</div>' : '') + '</div>';
  }
  App.refreshChrome = function () {
    var user = DB.session(); if (!user) return;
    document.getElementById('site-header').innerHTML = headerHtml(user);
    document.getElementById('main-nav').innerHTML = navHtml(user);
    markNav();
  };
  function markNav() {
    var id = App.cur && App.cur.nav;
    document.querySelectorAll('#main-nav .nav-item').forEach(function (li) {
      var on = li.getAttribute('data-nav') === id;
      li.classList.toggle('active', on);
      var a = li.querySelector('a'); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /* ---------- 드롭다운·메뉴 열기 ---------- */
  function closeDropdowns(except) {
    document.querySelectorAll('.dropdown-menu.open').forEach(function (m) {
      if (m === except) return; m.classList.remove('open');
      var b = document.querySelector('[data-dd="' + m.id + '"]'); if (b) b.setAttribute('aria-expanded', 'false');
    });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-dd]');
    if (t) {
      var m = document.getElementById(t.getAttribute('data-dd'));
      var open = !m.classList.contains('open');
      closeDropdowns(m); m.classList.toggle('open', open); t.setAttribute('aria-expanded', String(open));
      if (open) { var first = m.querySelector('a, button:not([disabled])'); if (first && e.detail === 0) first.focus(); }
      e.stopPropagation(); return;
    }
    if (!e.target.closest('.dropdown-menu')) closeDropdowns();
    else if (e.target.closest('a, button:not([disabled])')) setTimeout(closeDropdowns, 0);
    if (e.target.closest('[data-testid="logout"]')) { closeDropdowns(); DB.setSession(null); location.hash = '#/login'; }
    if (e.target.closest('[data-testid="theme-toggle"]')) { var s = DB.state(); s.theme = s.theme === 'dark' ? 'light' : 'dark'; DB.save(); applyTheme(); App.refreshChrome(); }
    var nt = e.target.closest('[data-testid="nav-toggle"]');
    if (nt) { var nav = document.getElementById('main-nav'); var o = !nav.classList.contains('open'); nav.classList.toggle('open', o); nt.setAttribute('aria-expanded', String(o)); }
    if (e.target.closest('#main-nav a')) { document.getElementById('main-nav').classList.remove('open'); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (document.getElementById('modal-root')) { App.closeModal(); return; }
      var m = document.querySelector('.dropdown-menu.open');
      if (m) { closeDropdowns(); var b = document.querySelector('[data-dd="' + m.id + '"]'); if (b) b.focus(); }
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-href]')) { e.preventDefault(); App.go(e.target.getAttribute('data-href')); }
  });
  document.addEventListener('click', function (e) {
    var r = e.target.closest('[data-href]');
    if (r && !e.target.closest('a, button, input, select, textarea')) App.go(r.getAttribute('data-href'));
  });
  function applyTheme() { document.documentElement.setAttribute('data-theme', DB.state().theme === 'dark' ? 'dark' : 'light'); }

  /* ---------- 로그인 ---------- */
  function loginHtml() {
    return '<div class="auth-page"><main data-screen="login" class="container-xl" style="display:flex;flex-direction:column;align-items:center">' +
      '<a class="brand" href="#/login" aria-label="KORVIX 관제"><span class="brand-mark">' + icon('target') + '</span>KORVIX <small>관제</small></a>' +
      '<div class="card login-card" data-testid="login-card"><div class="card-body">' +
      '<h2 data-testid="page-title">계정에 로그인</h2>' +
      '<form id="login-form" novalidate>' +
      '<div class="mb-field"><label class="form-label" for="login-email">이메일</label><input class="form-control" id="login-email" type="email" autocomplete="username" data-testid="login-email" value="doyun.kim@korvix.example"></div>' +
      '<div class="mb-field"><label class="form-label" for="login-password">비밀번호</label><div class="input-icon" style="position:relative"><input class="form-control" id="login-password" type="password" autocomplete="current-password" data-testid="login-password" value="demo1234" style="padding-left:16px;padding-right:52px">' +
      '<button type="button" class="icon-btn" id="pw-toggle" aria-label="비밀번호 보기" aria-pressed="false" style="position:absolute;right:0;top:0">' + icon('eye') + '</button></div>' +
      '<div class="invalid-feedback" id="login-error" role="alert"></div></div>' +
      '<label class="check"><input type="checkbox" checked><span class="mark">' + icon('check') + '</span><span>이 기기 기억</span></label>' +
      '<button type="submit" class="btn btn-primary btn-block mt-3" data-testid="login-submit">로그인</button>' +
      '</form></div></div>' +
      '<p class="auth-foot">계정이 필요하면 관리자에게 요청하세요.</p></main></div>';
  }
  function mountLogin(el) {
    var f = el.querySelector('#login-form');
    el.querySelector('#pw-toggle').addEventListener('click', function () {
      var p = el.querySelector('#login-password'); var show = p.type === 'password'; p.type = show ? 'text' : 'password';
      this.setAttribute('aria-pressed', String(show)); this.setAttribute('aria-label', show ? '비밀번호 숨기기' : '비밀번호 보기');
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var u = DB.login(el.querySelector('#login-email').value, el.querySelector('#login-password').value);
      if (!u) {
        el.querySelector('#login-error').textContent = '이메일 또는 비밀번호가 맞지 않습니다';
        el.querySelectorAll('.form-control').forEach(function (i) { i.classList.add('is-invalid'); });
        return;
      }
      location.hash = App.cfg.home;
    });
  }

  function noAccessHtml() {
    return '<div class="container-xl" data-testid="page-container"><main data-screen="no-access" class="no-access">' +
      '<div class="na-icon">' + icon('lock') + '</div><div class="page-pretitle" data-testid="page-pretitle">관리자 화면</div>' +
      '<h2 class="page-title" data-testid="page-title" style="justify-content:center">관리자 권한이 필요합니다</h2>' +
      '<p>현재 계정(' + esc(DB.session().name) + ' · ' + esc(DB.session().title) + ')에는 관리자 권한이 없습니다. 권한은 관리자에게 요청하세요.</p>' +
      '<a class="btn btn-primary" href="index.html#/">' + icon('desktop') + '관제 화면으로</a></main></div>';
  }

  /* ---------- 라우터 ---------- */
  function parse() {
    var h = location.hash.replace(/^#/, '') || '/';
    var q = {}; var i = h.indexOf('?');
    if (i >= 0) { h.slice(i + 1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); h = h.slice(0, i); }
    if (h.charAt(0) !== '/') h = '/' + h;
    return { path: h, q: q };
  }
  App.render = function () {
    App.timers.forEach(clearInterval); App.timers = [];
    App.closeModal(); closeDropdowns();
    var p = parse();
    var user = DB.session();
    var chrome = document.querySelectorAll('#site-header, #main-nav, #site-footer');
    var old = document.getElementById('page-root'), page = old.cloneNode(false);
    old.replaceWith(page);           // 새 요소로 바꿔 이전 화면의 이벤트 처리기를 남기지 않는다
    if (p.path === '/login' || !user) {
      if (p.path !== '/login') { location.replace('#/login'); return; }
      chrome.forEach(function (c) { c.hidden = true; });
      page.innerHTML = loginHtml(); mountLogin(page);
      document.title = '로그인 · KORVIX 관제';
      App.cur = { nav: null }; return;
    }
    chrome.forEach(function (c) { c.hidden = false; });
    if (App.cfg.adminOnly && !user.admin) {
      App.cur = { nav: null }; App.refreshChrome(); page.innerHTML = noAccessHtml();
      document.title = '접근 권한 없음 · KORVIX 관제'; return;
    }
    var route = null, m = null;
    for (var i = 0; i < App.routes.length; i++) { m = p.path.match(App.routes[i].re); if (m) { route = App.routes[i]; break; } }
    if (!route) { location.replace('#' + App.cfg.homePath); return; }
    var prevKey = App.cur && App.cur.key;
    App.cur = { nav: route.nav, key: route.key || route.nav, params: m.slice(1), q: p.q };
    App.refreshChrome();
    page.innerHTML = route.render(m.slice(1), p.q);
    if (route.mount) route.mount(page, m.slice(1), p.q);
    document.title = (route.title ? (typeof route.title === 'function' ? route.title(m.slice(1)) : route.title) + ' · ' : '') + 'KORVIX 관제';
    if (prevKey !== App.cur.key || !p.q.keepScroll) window.scrollTo(0, 0);
  };
  /* 같은 화면 안에서 다시 그리기(입력 상태 없이) */
  App.rerender = function () {
    var y = window.scrollY; App.render(); window.scrollTo(0, y);
  };

  App.start = function (cfg) {
    App.cfg = cfg; App.routes = cfg.routes;
    applyTheme();
    document.body.insertAdjacentHTML('afterbegin',
      '<header class="site-header" id="site-header" data-testid="site-header"></header>' +
      '<nav class="main-nav" id="main-nav" data-testid="main-nav" aria-label="주 메뉴"></nav>' +
      '<div class="page" id="page-root"></div>' +
      '<footer class="footer" id="site-footer"><div class="container-xl"><ul>' + cfg.footer.map(function (l) { return '<li><a href="' + l[1] + '">' + l[0] + '</a></li>'; }).join('') + '</ul>' +
      '<div class="demo-note">© 2026 코빅스로보틱스(가상) · KORVIX 관제 v1.0 · 시연용 프로토타입 · 샘플 데이터</div></div></footer>' +
      '<div class="toast-wrap" id="toast-wrap" aria-live="polite"></div>');
    window.addEventListener('hashchange', App.render);
    window.addEventListener('storage', function (e) { if (e.key && e.key.indexOf('w159941.') === 0) location.reload(); });
    App.render();
    if (root.DemoKit && root.DemoKit.reset) {
      root.DemoKit.reset({ onReset: function () { DB.resetAll(); location.hash = cfg.home; location.reload(); }, confirm: '시연 데이터를 처음 상태로 되돌릴까요?' });
    }
  };
})(window);
