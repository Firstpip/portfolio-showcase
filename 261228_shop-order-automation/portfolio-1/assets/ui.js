/* 공용 틀: 사이드바·머리줄·라우터·알림·대화 상자·내려받기. index.html·admin.html 공용 */
(function (root) {
  'use strict';
  var HG = root.HG;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function n(v) { return Number(v).toLocaleString('ko-KR'); }
  function won(v) { return n(v) + '원'; }
  function pct(v, d) { return (v * 100).toFixed(d == null ? 1 : d) + '%'; }
  function initials(name) { return name ? name.slice(-2) : '?'; }
  var CH = { godo: '고도몰', smartstore: '스마트스토어' };
  var ROLE = { admin: '관리자', staff: '담당자', viewer: '조회' };

  var App = { esc: esc, n: n, won: won, pct: pct, CH: CH, ROLE: ROLE, initials: initials };
  var cfg, current = null, user = null;

  function btn(label, o) {
    o = o || {};
    var cls = 'btn' + (o.primary ? ' primary' : '') + (o.sm ? ' sm' : '') + (o.danger ? ' danger' : '') + (o.icon ? ' icon' : '') + (o.ghost ? ' ghost' : '') + (o.cls ? ' ' + o.cls : '');
    var attrs = (o.act ? ' data-act="' + o.act + '"' : '') + (o.action ? ' data-action="' + o.action + '"' : '') + (o.disabled ? ' aria-disabled="true"' : '') + (o.aria ? ' aria-label="' + esc(o.aria) + '"' : '') + (o.attrs || '');
    var inner = (o.ic ? '<i class="i i-' + o.ic + '" aria-hidden="true"></i>' : '') + (o.icon ? '' : esc(label));
    if (o.href) return '<a class="' + cls + '" href="' + o.href + '"' + attrs + '><span data-visual>' + inner + '</span></a>';
    return '<button type="button" class="' + cls + '"' + attrs + '><span data-visual>' + inner + '</span></button>';
  }
  App.btn = btn;
  App.badge = function (text, tone, attr) { return '<span class="badge ' + (tone || '') + '" data-badge' + (attr || '') + '>' + esc(text) + '</span>'; };
  App.excBadge = function (o) {
    if (o.status === 'held') return App.badge('보류', '');
    var t = HG.excType(o.ai.type); return t ? App.badge(t.name, t.tone) : '';
  };
  App.chk = function (attrs, label) { return '<label class="chk"><input type="checkbox" ' + (attrs || '') + ' aria-label="' + esc(label || '선택') + '"><span data-visual></span></label>'; };
  App.statusBadge = function (o) {
    return {
      auto_confirmed: App.badge('자동확정', 'ok'), confirmed: App.badge('확정', 'ok'), needs_review: App.badge('검수 필요', 'warn'),
      held: App.badge('보류', ''), exported: App.badge('출고 완료', 'plain')
    }[o.status] || '';
  };
  App.productSummary = function (o, which) {
    var ls = which === 'raw' ? o.raw.lines.map(function (l) { return HG.SKU[l.sku].product.name + ' ' + HG.SKU[l.sku].label + ' × ' + l.qty; }) : o.processed.lines.map(function (l) { return l.out + ' × ' + l.shipQty; });
    return ls[0] + (ls.length > 1 ? ' 외 ' + (ls.length - 1) + '건' : '');
  };
  App.lineQty = function (l) { var inner = HG.SKU[l.sku].inner; return inner > 1 && l.shipQty % inner === 0 ? '×' + (l.shipQty / inner) + '(' + l.shipQty + l.unit + ')' : '×' + l.shipQty + l.unit; };
  App.shipQty = function (o) {
    var by = {}; o.processed.lines.forEach(function (l) { by[l.unit] = (by[l.unit] || 0) + l.shipQty; });
    return Object.keys(by).map(function (u) { return by[u] + u; }).join(' · ');
  };
  App.user = function () { return user; };
  App.can = function (what) { if (!user) return false; if (what === 'edit') return user.role !== 'viewer'; if (what === 'admin') return user.role === 'admin'; return true; };

  /* ---------- 내려받기(CSV, UTF-8 BOM) ---------- */
  App.download = function (file, rows) {
    var csv = rows.map(function (r) { return r.map(function (c) { var s = String(c == null ? '' : c); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(','); }).join('\r\n');
    var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };

  /* ---------- 알림 ---------- */
  App.toast = function (msg, o) {
    o = o || {};
    var box = document.getElementById('toasts');
    var t = document.createElement('div');
    t.className = 'toast'; t.setAttribute('role', 'status');
    if (o.state) t.setAttribute('data-state', o.state);
    t.innerHTML = '<i class="i ' + (o.icon ? 'i-' + o.icon : 'i-check') + '" aria-hidden="true"></i><span>' + esc(msg) + '</span>' + (o.action ? btn(o.action.label, { sm: true, ghost: true, cls: 'toast-act' }) : '');
    box.appendChild(t);
    if (o.action) t.querySelector('.toast-act').addEventListener('click', function () { o.action.fn(); t.remove(); });
    setTimeout(function () { t.remove(); }, o.ms || 6000);
    return t;
  };

  /* ---------- 대화 상자 ---------- */
  App.dialog = function (o) {
    var last = document.activeElement;
    var ov = document.createElement('div'); ov.className = 'overlay';
    ov.innerHTML = '<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t">' + esc(o.title) + '</h2>' + (o.desc ? '<p class="dsc">' + esc(o.desc) + '</p>' : '') +
      '<form class="body" novalidate>' + (o.body || '') + '</form><div class="foot">' + btn(o.cancelLabel || '취소', { act: 'cancel' }) + btn(o.okLabel || '확인', { primary: !o.danger, danger: o.danger, act: 'ok' }) + '</div></div>';
    document.body.appendChild(ov); syncReset();
    var form = ov.querySelector('form');
    function close() { ov.remove(); document.removeEventListener('keydown', onKey, true); syncReset(); if (last && last.focus) last.focus(); }
    function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
    document.addEventListener('keydown', onKey, true);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.querySelector('[data-act=cancel]').addEventListener('click', close);
    function ok() { if (o.onOk && o.onOk(form, ov) === false) return; close(); }
    ov.querySelector('[data-act=ok]').addEventListener('click', ok);
    form.addEventListener('submit', function (e) { e.preventDefault(); ok(); });
    if (o.mount) o.mount(form, ov);
    var f = form.querySelector('input,select,textarea') || ov.querySelector('[data-act=ok]'); if (f) f.focus();
    return { close: close, el: ov };
  };

  /* ---------- 펼침 메뉴 ---------- */
  var openPop = null;
  App.popover = function (anchor, html, onPick, align) {
    App.closePop();
    var m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu'); m.innerHTML = html;
    document.body.appendChild(m);
    var r = anchor.getBoundingClientRect();
    m.style.position = 'absolute';
    var left = align === 'right' ? r.right - m.offsetWidth : r.left;
    left = Math.max(8, Math.min(left, document.documentElement.clientWidth - m.offsetWidth - 8));
    m.style.left = (left + scrollX) + 'px'; m.style.top = (r.bottom + scrollY + 4) + 'px';
    anchor.setAttribute('aria-expanded', 'true');
    openPop = { m: m, anchor: anchor };
    m.addEventListener('click', function (e) { if (onPick) onPick(e, m); });
    m.addEventListener('change', function (e) { if (onPick) onPick(e, m); });
    var first = m.querySelector('button,input,a'); if (first) first.focus();
    return m;
  };
  App.closePop = function () { if (openPop) { openPop.anchor.setAttribute('aria-expanded', 'false'); openPop.m.remove(); var a = openPop.anchor; openPop = null; return a; } };
  document.addEventListener('mousedown', function (e) { if (openPop && !openPop.m.contains(e.target) && !openPop.anchor.contains(e.target)) App.closePop(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openPop) { var a = App.closePop(); if (a) a.focus(); e.stopPropagation(); } }, true);

  /* ---------- 초기화 버튼: 좁은 화면에서는 본문 구역과 겹치면 숨김(구역 단위) ---------- */
  // 초기화 단추(오른쪽 아래): 대화상자·서랍·선택 동작 줄·고정 동작 줄이 있거나, 본문 구역(main .zone)이 단추 자리까지 내려와 있으면 숨긴다.
  // 요소 단위가 아니라 구역 단위로 판단해 스크롤 중 깜빡이지 않는다(1440·390 같은 규칙).
  function syncReset() {
    var b = document.getElementById('kit-reset'); if (!b) return;
    var hide = !!document.querySelector('.overlay') || !!document.querySelector('.sidebar.open') || !!document.querySelector('.actionbar:not([hidden]), .sticky-actions');
    if (!hide) {
      var z = document.querySelector('main .zone');
      if (z) { var zr = z.getBoundingClientRect(); var top = innerHeight - 16 - 44 - 8; hide = zr.bottom > top; }
    }
    b.classList.toggle('is-hidden', hide);
  }
  App.syncReset = syncReset;

  /* ---------- 표 맞춤(공통): 넓은 글자 열은 말줄임 + 전체 글자 툴팁, 표 폭이 틀 폭을 넘으면 말줄임 열부터 줄인다 ---------- */
  var FIT_MIN = 96;
  function fitTables(scope) {
    (scope || document).querySelectorAll('.tbl-wrap > table.tbl').forEach(function (t) {
      if (t.classList.contains('cmp-tbl')) return;
      t.querySelectorAll('td.ellip').forEach(function (td) { if (!td.title) td.title = td.textContent.trim(); });
      if (getComputedStyle(t).display !== 'table') return;   // 좁은 폭에서 쌓은 목록으로 바뀐 표
      var wrap = t.parentNode, guard = 0;
      while (t.scrollWidth > wrap.clientWidth + 0.5 && guard++ < 60) {
        var cols = {};
        t.querySelectorAll('tbody td.ellip').forEach(function (td) { var i = td.cellIndex; cols[i] = Math.max(cols[i] || 0, td.getBoundingClientRect().width); });
        var pick = -1, w = 0;
        Object.keys(cols).forEach(function (i) { if (cols[i] > w && cols[i] - 32 > FIT_MIN) { w = cols[i]; pick = +i; } });
        if (pick < 0) break;
        var over = t.scrollWidth - wrap.clientWidth;
        var next = Math.max(FIT_MIN, Math.floor(w - 32 - Math.max(8, over)));
        t.querySelectorAll('tr').forEach(function (tr) { var c = tr.cells[pick]; if (c && c.classList.contains('ellip')) c.style.maxWidth = next + 'px'; });
      }
    });
  }
  App.fitTables = fitTables;
  addEventListener('resize', function () { fitTables(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitTables(); });
  addEventListener('scroll', syncReset, { passive: true });
  addEventListener('resize', syncReset);

  /* ---------- 틀 ---------- */
  function sidebarHtml(route) {
    var nav = cfg.nav.map(function (it) {
      var on = route === it.key || route.indexOf(it.key + '/') === 0 || (it.also && it.also.some(function (k) { return route.indexOf(k) === 0; }));
      var cnt = it.count ? it.count() : '';
      return '<a href="' + it.href + '"' + (on ? ' aria-current="page"' : '') + '><i class="i i-' + it.ic + '" aria-hidden="true"></i><span>' + esc(it.label) + '</span>' + (cnt !== '' ? '<span class="count" aria-label="' + cnt + '건">' + cnt + '</span>' : '') + '</a>';
    }).join('');
    var sc = cfg.shortcuts().map(function (it) {
      var on = it.key && route === it.key;
      return '<a href="' + it.href + '"' + (on ? ' aria-current="page"' : '') + '><i class="i i-' + (it.ic || 'link') + '" aria-hidden="true"></i><span>' + esc(it.label) + '</span></a>';
    }).join('');
    return '<div class="org"><span class="logo" aria-hidden="true">하루</span><div><div class="org-name">하루곳간 주문센터</div><div class="org-role">' + ROLE[user.role] + '</div></div></div>' +
      '<nav class="nav" aria-label="주 메뉴">' + nav + '</nav>' +
      '<p class="nav-label">바로가기</p><nav class="nav short" aria-label="바로가기">' + sc + '</nav>' +
      '<div class="side-foot"><button type="button" class="account-btn" data-act="account" aria-haspopup="menu" aria-expanded="false"><span class="avatar">' + esc(initials(user.name)) + '</span><span class="nm">' + esc(user.name) + '</span><i class="i i-vdots" aria-hidden="true"></i></button></div>';
  }
  function accountMenu() {
    var other = cfg.page === 'staff' ? (user.role === 'admin' ? '<a href="admin.html#/accuracy" role="menuitem"><i class="i i-shield" aria-hidden="true"></i>관리자 화면</a>' : '') : '<a href="index.html#/home" role="menuitem"><i class="i i-home" aria-hidden="true"></i>업무 화면으로</a>';
    return '<div class="menu-head">' + esc(user.name) + ' · ' + esc(user.id) + '@harugotgan.example</div>' +
      '<button type="button" data-m="me" role="menuitem"><i class="i i-user" aria-hidden="true"></i>내 정보</button>' + other +
      '<div class="menu-sep"></div><button type="button" data-m="logout" role="menuitem"><i class="i i-logout" aria-hidden="true"></i>로그아웃</button>';
  }
  function onAccount(anchor) {
    App.popover(anchor, accountMenu(), function (e) {
      var b = e.target.closest('[data-m]'); if (!b) return;
      App.closePop();
      if (b.dataset.m === 'logout') { HG.logout(); location.hash = '#/login'; }
      if (b.dataset.m === 'me') {
        App.dialog({ title: '내 정보', okLabel: '닫기', body:
          '<div class="field"><span class="field-label">이름</span><span>' + esc(user.name) + ' · ' + esc(user.title) + '</span></div>' +
          '<div class="field"><span class="field-label">메일</span><span>' + esc(user.id) + '@harugotgan.example</span></div>' +
          '<div class="field"><span class="field-label">역할</span><span>' + ROLE[user.role] + '</span><span class="hint">역할은 관리자 화면 › 계정·권한에서만 바꿀 수 있습니다</span></div>',
          mount: function (f, ov) { ov.querySelector('[data-act=cancel]').style.display = 'none'; } });
      }
    }, cfg.page && innerWidth < 1024 ? 'right' : 'left');
  }

  function shell(route, view) {
    var app = document.getElementById('app');
    var crumbTitle = view.crumb || view.title;
    app.innerHTML =
      '<header class="mhead"><span class="logo" aria-hidden="true">하루</span><div class="crumbs"><i class="i i-right" aria-hidden="true"></i><span class="t">' + esc(crumbTitle) + '</span></div>' +
      '<button type="button" class="acc" data-act="account" aria-label="계정 메뉴 ' + esc(user.name) + '" aria-haspopup="menu" aria-expanded="false"><span class="avatar">' + esc(initials(user.name)) + '</span></button>' +
      '<button type="button" class="burger" data-act="drawer" aria-label="메뉴 열기" aria-expanded="false"><i class="i i-menu" aria-hidden="true"></i></button></header>' +
      '<div class="app"><aside class="sidebar" data-sidebar aria-label="사이드바">' + sidebarHtml(route) + '</aside>' +
      '<main class="main" id="main"><div class="zone">' + view.html + '</div><footer class="footer">시연용 프로토타입 · 샘플 데이터 · 아이콘 Uicons by Flaticon</footer></main></div>';
    app.querySelectorAll('[data-act=account]').forEach(function (b) { b.addEventListener('click', function () { onAccount(b); }); });
    var side = app.querySelector('.sidebar'), burger = app.querySelector('[data-act=drawer]');
    burger.addEventListener('click', function () { var o = side.classList.toggle('open'); burger.setAttribute('aria-expanded', o); syncReset(); if (o) { var f = side.querySelector('a'); if (f) f.focus(); } });
    side.addEventListener('click', function (e) { if (e.target.closest('a') && side.classList.contains('open')) { side.classList.remove('open'); syncReset(); } });
    document.getElementById('toasts').classList.add('side');
  }

  function parse() {
    var h = location.hash.replace(/^#/, '') || cfg.home;
    var q = {}; var qi = h.indexOf('?'); if (qi > -1) { h.slice(qi + 1).split('&').forEach(function (p) { var kv = p.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); }); h = h.slice(0, qi); }
    return { path: h, q: q };
  }
  function render() {
    HG.load();
    App.closePop();
    var r = parse();
    user = HG.session();
    if (r.path === '/login') { if (user) { location.replace('#' + (user.role === 'admin' && cfg.page === 'admin' ? cfg.home : cfg.home)); } else { renderLogin(); return; } }
    if (!user) { location.replace('#/login'); return; }
    if (r.path === '/' || r.path === '') { location.replace('#' + cfg.home); return; }
    var view = null, key = r.path;
    if (cfg.page === 'admin' && user.role !== 'admin') {
      view = { title: '권한 없음', html: '<div class="blank"><p class="code">권한</p><h1>관리자 권한이 필요합니다</h1><p>' + esc(user.name) + '님은 ' + ROLE[user.role] + ' 역할입니다. 기준정보·계정·정확도 리포트는 관리자만 볼 수 있습니다.</p>' + btn('업무 화면으로', { primary: true, href: 'index.html#/home' }) + '</div>' };
    } else {
      for (var i = 0; i < cfg.routes.length && !view; i++) {
        var m = r.path.match(cfg.routes[i].re);
        if (m) { key = cfg.routes[i].key; view = cfg.routes[i].fn(m, r.q); }
      }
    }
    if (!view) view = { title: '페이지 없음', html: '<div class="blank"><p class="code">404</p><h1>페이지를 찾을 수 없습니다</h1><p>주소가 바뀌었거나 없는 화면입니다. 홈에서 다시 찾아 주세요.</p>' + btn('홈으로', { primary: true, href: '#' + cfg.home }) + '</div>' };
    current = view;
    document.title = view.title + ' · 하루곳간 주문센터';
    shell(key, view);
    var main = document.getElementById('main');
    if (view.mount) view.mount(main.querySelector('.zone'));
    fitTables(main);
    if (!r.q.keep) scrollTo(0, 0);
    setTimeout(syncReset, 0);
  }
  App.rerender = render;

  function renderLogin() {
    document.title = '로그인 · 하루곳간 주문센터';
    document.getElementById('toasts').classList.remove('side');
    var app = document.getElementById('app');
    app.innerHTML = '<main class="login"><div class="login-box"><div class="org"><span class="logo" aria-hidden="true">하루</span><div><div class="org-name">하루곳간 주문센터</div><div class="org-role">주문·출고 관리</div></div></div>' +
      '<h1>로그인</h1><p class="page-sub">사내 계정으로 로그인하세요.</p>' +
      '<form novalidate><div class="field"><label for="lg-id">아이디</label><input class="input" id="lg-id" name="id" autocomplete="username" placeholder="예: dy.park"><p class="err-text" id="lg-id-e"></p></div>' +
      '<div class="field"><label for="lg-pw">비밀번호</label><input class="input" id="lg-pw" name="pw" type="password" autocomplete="current-password"><p class="err-text" id="lg-pw-e"></p></div>' +
      btn('로그인', { primary: true, attrs: ' type="submit"' }).replace('type="button" ', '') + '</form><p class="footer">시연용 프로토타입 · 샘플 데이터</p></div></main>';
    var f = app.querySelector('form');
    function setErr(name, msg) { var i = f.querySelector('[name=' + name + ']'); i.setAttribute('aria-invalid', msg ? 'true' : 'false'); document.getElementById('lg-' + name + '-e').textContent = msg || ''; }
    f.addEventListener('input', function (e) { setErr(e.target.name, ''); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var id = f.id.value.trim(), pw = f.pw.value; setErr('id', ''); setErr('pw', '');
      if (!id) { setErr('id', '아이디를 입력하세요'); f.id.focus(); return; }
      if (!pw) { setErr('pw', '비밀번호를 입력하세요'); f.pw.focus(); return; }
      var res = HG.login(id, pw);
      if (!res.ok) { setErr(res.field, res.error); f[res.field].focus(); return; }
      location.hash = '#' + (cfg.page === 'admin' ? cfg.home : (res.account.role === 'viewer' ? '/home' : '/home'));
    });
    setTimeout(syncReset, 0);
  }

  App.init = function (c) {
    cfg = c;
    HG.load();
    var box = document.createElement('div'); box.id = 'toasts'; box.className = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box);
    addEventListener('hashchange', render);
    render();
    function mountReset() {
      if (!root.DemoKit || !root.DemoKit.reset) return;
      root.DemoKit.reset({ position: 'bottom-right', onReset: function () { HG.resetAll(); location.hash = '#' + cfg.home; location.reload(); } });
      setTimeout(syncReset, 0);
    }
    if (document.readyState === 'complete') mountReset(); else addEventListener('load', mountReset);
  };

  /* ---------- 표 도우미 ---------- */
  App.pager = function (page, per, total, unit) {
    var pages = Math.max(1, Math.ceil(total / per)), from = total ? (page - 1) * per + 1 : 0, to = Math.min(total, page * per);
    function pb(ic, p, label, dis) { return btn('', { sm: true, icon: true, ic: ic, aria: label, disabled: dis, attrs: ' data-page="' + p + '"' }); }
    return '<div class="pager"><span class="info">' + (total ? '<b>' + from + '–' + to + '</b> / ' + total + (unit || '건') : '0' + (unit || '건')) + '</span>' +
      pb('dleft', 1, '첫 쪽', page <= 1) + pb('left', page - 1, '이전 쪽', page <= 1) + pb('right', page + 1, '다음 쪽', page >= pages) + pb('dright', pages, '마지막 쪽', page >= pages) + '</div>';
  };

  /* ---------- 선 그래프(인라인 SVG) ---------- */
  App.lineChart = function (vals, cmp, o) {
    o = o || {};
    var all = vals.concat(cmp || []).filter(function (v) { return v != null; });
    var max = Math.max.apply(null, all), min = Math.min.apply(null, all);
    if (o.zero) min = 0;
    var pad = (max - min) * 0.1 || 1; max += pad; min = o.zero ? 0 : min - pad;
    function path(arr) {
      var pts = [], w = 100, h = 100;
      arr.forEach(function (v, i) { if (v == null) return; pts.push((i / (arr.length - 1) * w).toFixed(2) + ',' + (h - (v - min) / (max - min) * h).toFixed(2)); });
      return pts.length ? 'M' + pts.join(' L') : '';
    }
    var grid = '<line x1="0" y1="0" x2="100" y2="0" stroke="#E5E7EB" stroke-width="1" vector-effect="non-scaling-stroke"/><line x1="0" y1="50" x2="100" y2="50" stroke="#E5E7EB" stroke-width="1" vector-effect="non-scaling-stroke"/><line x1="0" y1="100" x2="100" y2="100" stroke="#E5E7EB" stroke-width="1" vector-effect="non-scaling-stroke"/>';
    var dots = vals.map(function (v, i) { if (v == null) return ''; return ''; }).join('');
    return '<svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="' + esc(o.label || '') + '">' + grid +
      (cmp ? '<path d="' + path(cmp) + '" fill="none" stroke="#9CA3AF" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>' : '') +
      '<path d="' + path(vals) + '" fill="none" stroke="#4F46E5" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>' + dots + '</svg>';
  };

  root.App = App;
})(window);
