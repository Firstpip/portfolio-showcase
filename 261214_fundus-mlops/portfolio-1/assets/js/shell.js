/* 안결 — 화면 껍데기(사이드바·라우터·메뉴·대화상자·표·그래프) */
(function (W, D) {
  'use strict';
  var AG = W.AG, Store = AG.Store;
  var VB = '-36 -36 372 372';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function icon(name, cls) { var d = (W.ICONS || {})[name] || ''; return '<svg class="ico ' + (cls || '') + '" viewBox="' + VB + '" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; }
  function chip(label, cls, ic) { return '<span class="chip ' + (cls || '') + '">' + (ic ? icon(ic, 'ico-12') : '') + esc(label) + '</span>'; }
  function attrs(o) { if (!o) return ''; return Object.keys(o).map(function (k) { return o[k] == null || o[k] === false ? '' : ' ' + k + '="' + esc(o[k]) + '"'; }).join(''); }
  function img(name) { return 'assets/img/' + name + '.webp'; }
  function q(sel, root) { return (root || D).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || D).querySelectorAll(sel)); }

  /* ---------- 표 ---------- */
  /* cols: [{label, cls, m:'main'|'status', html(row)}], rows: [{href, label, attrs, ...}], opts: {line2(row), testid, cards} */
  function table(cols, rows, opts) {
    opts = opts || {};
    var h = '<div class="tbl-wrap"><table class="tbl' + (opts.cards === false ? ' plain-m' : ' cards') + '"' + attrs({ 'data-testid': opts.testid || 'data-table' }) + '><thead><tr>' +
      cols.map(function (c) { return '<th class="' + (c.cls || '') + '"' + (c.w ? ' style="width:' + c.w + '"' : '') + '>' + esc(c.label) + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr' + (r.href ? ' class="linked"' : '') + attrs(r.attrs) + '>';
      cols.forEach(function (c, ci) {
        var link = r.href ? '<a class="cell-link" href="' + esc(r.href) + '"' + (ci === 0 ? ' aria-label="' + esc(r.label || '') + '"' : ' tabindex="-1" aria-hidden="true"') + '></a>' : '';
        h += '<td class="' + (c.cls || '') + (c.m ? ' m-' + c.m : '') + '">' + link + c.html(r) + '</td>';
      });
      if (opts.line2) h += '<td class="m-line2-cell"><span class="m-line2">' + opts.line2(r) + '</span></td>';
      h += '</tr>';
    });
    h += '</tbody></table></div>';
    return h;
  }
  function kpi(title, value, change, extra) { return '<div class="kpi" data-testid="kpi-item"' + (extra || '') + '><hr class="hr"><div class="kpi-title">' + esc(title) + '</div><div class="kpi-value" data-testid="kpi-value">' + value + '</div><div class="kpi-change">' + (change || '&nbsp;') + '</div></div>'; }
  function dl(pairs) { return '<dl class="dl">' + pairs.map(function (p) { return '<dt>' + esc(p[0]) + '</dt><dd>' + p[1] + '</dd>'; }).join('') + '</dl>'; }
  function select(id, options, value, extra) {
    return '<span class="ctl' + (extra && extra.inline ? ' inline' : '') + '"><select id="' + id + '"' + attrs(extra && extra.attrs) + '>' + options.map(function (o) { var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (String(v) === String(value) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>' + icon('sort', 'chev ico-16') + '</span>';
  }
  function input(id, value, extra) { extra = extra || {}; return '<span class="ctl' + (extra.err ? ' err' : '') + '">' + (extra.lead ? icon(extra.lead, 'lead ico-16') : '') + '<input id="' + id + '" value="' + esc(value) + '"' + attrs(extra.attrs) + '></span>'; }
  function checkbox(id, checked, label, desc, extra) { return '<label class="check"><span class="cbx"><input type="checkbox" id="' + id + '"' + (checked ? ' checked' : '') + attrs(extra) + '>' + icon('check') + '</span><span>' + esc(label) + (desc ? '<span class="desc">' + esc(desc) + '</span>' : '') + '</span></label>'; }
  function radio(name, value, checked, label, desc) { return '<label class="check"><span class="cbx round"><input type="radio" name="' + name + '" value="' + esc(value) + '"' + (checked ? ' checked' : '') + '></span><span>' + esc(label) + (desc ? '<span class="desc">' + esc(desc) + '</span>' : '') + '</span></label>'; }
  function toggle(id, checked, label, desc) { return '<label class="check"><span class="switch"><input type="checkbox" role="switch" id="' + id + '"' + (checked ? ' checked' : '') + '></span><span>' + esc(label) + (desc ? '<span class="desc">' + esc(desc) + '</span>' : '') + '</span></label>'; }

  /* ---------- 그래프 (가는 선 2개 + 기준선 점선 + 배포 시점) ---------- */
  var charts = {}, chartSeq = 0;
  function chart(opts) { var id = 'c' + (++chartSeq); charts[id] = opts; return '<div class="chart" data-chart="' + id + '" style="height:' + (opts.h || 200) + 'px" role="img" aria-label="' + esc(opts.aria || '') + '"></div>'; }
  function drawCharts(root) {
    qa('[data-chart]', root).forEach(function (el) {
      var o = charts[el.getAttribute('data-chart')]; if (!o) return;
      var w = el.clientWidth || 600, h = o.h || 200, L = 44, R = o.endLabels ? 40 : 8, Tp = 12, B = 28;
      var all = o.cur.concat(o.prev || []); if (o.base != null) all.push(o.base);
      var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), pad = (hi - lo) * 0.15 || 0.01;
      if (o.span && hi - lo < o.span * 0.84) { var mid = (lo + hi) / 2; pad = o.span * 0.08; lo = mid - o.span / 2 + pad; hi = mid + o.span / 2 - pad; }
      lo -= pad; hi += pad;
      var n = o.cur.length;
      function X(i) { return L + (w - L - R) * (n === 1 ? 0.5 : i / (n - 1)); }
      function Y(v) { return Tp + (h - Tp - B) * (1 - (v - lo) / (hi - lo)); }
      function path(arr) { return arr.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join(''); }
      var s = '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">';
      var ticks = [lo + pad, (lo + hi) / 2, hi - pad];
      ticks.forEach(function (t) { s += '<line x1="' + L + '" x2="' + (w - R) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="rgba(9,9,11,.05)"/><text x="' + (L - 8) + '" y="' + (Y(t) + 4) + '" text-anchor="end">' + esc(o.fmtY ? o.fmtY(t) : t.toFixed(3)) + '</text>'; });
      if (o.base != null) s += '<line x1="' + L + '" x2="' + (w - R) + '" y1="' + Y(o.base) + '" y2="' + Y(o.base) + '" stroke="rgba(9,9,11,.45)" stroke-dasharray="4 4"/><text x="' + (w - R) + '" y="' + (Y(o.base) - 6) + '" text-anchor="end">' + esc(o.baseLabel || '기준') + '</text>';
      (o.marks || []).forEach(function (m) {
        var i = o.dates ? o.dates.findIndex(function (d) { return d + 86400000 > m.t; }) : -1; if (i < 0) return;
        s += '<line x1="' + X(i) + '" x2="' + X(i) + '" y1="' + Tp + '" y2="' + (h - B) + '" stroke="rgba(9,9,11,.35)" stroke-dasharray="2 3"/><text x="' + (X(i) + 4) + '" y="' + (Tp + 10) + '" style="fill:#09090B">' + esc(m.label) + '</text>';
      });
      if (o.prev) s += '<path d="' + path(o.prev) + '" fill="none" stroke="#A1A1AA" stroke-width="1.5" stroke-linejoin="round"/>';
      s += '<path d="' + path(o.cur) + '" fill="none" stroke="#09090B" stroke-width="1.75" stroke-linejoin="round"/>';
      if (o.endLabels) {
        var yc = Y(o.cur[n - 1]), yp = o.prev ? Y(o.prev[n - 1]) : null;
        if (yp != null && Math.abs(yc - yp) < 13) { var m2 = (yc + yp) / 2, up = yc <= yp ? -1 : 1; yc = m2 + up * 6.5; yp = m2 - up * 6.5; }
        s += '<text x="' + (w - R + 6) + '" y="' + (yc + 4) + '" style="fill:#09090B">' + esc(o.endLabels[0]) + '</text>';
        if (yp != null) s += '<text x="' + (w - R + 6) + '" y="' + (yp + 4) + '">' + esc(o.endLabels[1]) + '</text>';
      }
      var lab = o.xLabels || [];
      lab.forEach(function (l) { s += '<text x="' + X(l[0]) + '" y="' + (h - 8) + '" text-anchor="' + (l[0] === 0 ? 'start' : l[0] === n - 1 ? 'end' : 'middle') + '">' + esc(l[1]) + '</text>'; });
      s += '</svg>';
      el.innerHTML = s;
    });
  }
  function dateLabels(dates, k) { k = k || 4; var out = []; for (var j = 0; j < k; j++) { var i = Math.round((dates.length - 1) * j / (k - 1)); var d = new Date(dates[i]); out.push([i, (d.getMonth() + 1) + '.' + String(d.getDate()).padStart(2, '0')]); } return out; }
  var rt; W.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { drawCharts(D); }, 120); });

  /* ---------- 알림·대화상자·메뉴 ---------- */
  function toast(msg) {
    var w = q('.toast-wrap'); if (!w) { w = D.createElement('div'); w.className = 'toast-wrap'; w.setAttribute('role', 'status'); w.setAttribute('aria-live', 'polite'); D.body.appendChild(w); }
    var t = D.createElement('div'); t.className = 'toast'; t.textContent = msg; w.appendChild(t);
    setTimeout(function () { t.remove(); }, 3200);
  }
  function dialog(o) {
    return new Promise(function (resolve) {
      var d = D.createElement('dialog'); d.className = 'dlg' + (o.size ? ' ' + o.size : '');
      d.setAttribute('aria-labelledby', 'dlg-t');
      d.innerHTML = '<form method="dialog" novalidate><h2 class="dlg-title" id="dlg-t">' + esc(o.title) + '</h2>' + (o.desc ? '<p class="dlg-desc">' + o.desc + '</p>' : '') + (o.body ? '<div class="dlg-body">' + o.body + '</div>' : '') +
        '<div class="dlg-actions">' + (o.actions || [{ label: '닫기', value: 'close' }]).map(function (a, i) { return '<button class="btn ' + (a.cls || '') + '" value="' + a.value + '"' + (a.autofocus ? ' autofocus' : '') + attrs(a.attrs) + '>' + esc(a.label) + '</button>'; }).join('') + '</div></form>';
      D.body.appendChild(d);
      var form = d.querySelector('form'), opener = D.activeElement;
      form.addEventListener('submit', function (e) {
        var v = e.submitter ? e.submitter.value : 'close';
        if (o.validate && v !== 'cancel' && v !== 'close') { var ok = o.validate(d, v); if (!ok) { e.preventDefault(); return; } }
      });
      d.addEventListener('close', function () { var v = d.returnValue; var data = o.collect ? o.collect(d) : null; d.remove(); if (opener && opener.focus && D.contains(opener)) opener.focus(); resolve({ value: v, data: data }); });
      d.showModal();
      if (o.onOpen) o.onOpen(d);
    });
  }
  var openMenuEl = null;
  function closeMenu() { if (openMenuEl) { var a = openMenuEl._anchor; openMenuEl.remove(); openMenuEl = null; if (a) { a.setAttribute('aria-expanded', 'false'); if (D.contains(a)) a.focus(); } } }
  function menu(anchor, html, place) {
    if (openMenuEl && openMenuEl._anchor === anchor) { closeMenu(); return; }
    closeMenu();
    var m = D.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu'); m.innerHTML = html; m._anchor = anchor;
    D.body.appendChild(m);
    var r = anchor.getBoundingClientRect(), mw = Math.max(m.offsetWidth, place === 'up' ? r.width : 0);
    if (place === 'up') { m.style.minWidth = r.width + 'px'; m.style.left = (r.left + W.scrollX) + 'px'; m.style.top = (r.top + W.scrollY - m.offsetHeight - 4) + 'px'; }
    else { var left = place === 'right' ? r.right - mw : r.left; left = Math.max(8, Math.min(left, W.innerWidth - mw - 8)); m.style.left = (left + W.scrollX) + 'px'; m.style.top = (r.bottom + W.scrollY + 4) + 'px'; }
    anchor.setAttribute('aria-expanded', 'true');
    openMenuEl = m;
    var first = m.querySelector('a,button'); if (first) first.focus();
  }
  D.addEventListener('keydown', function (e) {
    if (!openMenuEl) return;
    if (e.key === 'Escape') { e.preventDefault(); closeMenu(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); var it = qa('a,button', openMenuEl), i = it.indexOf(D.activeElement); i = e.key === 'ArrowDown' ? (i + 1) % it.length : (i - 1 + it.length) % it.length; it[i].focus(); }
  });
  D.addEventListener('click', function (e) { if (openMenuEl && !openMenuEl.contains(e.target) && !openMenuEl._anchor.contains(e.target)) closeMenu(); }, true);

  /* ---------- 앱 ---------- */
  var App = { actions: {}, changes: {}, inputs: {}, cfg: null, screen: null, params: null, prevHash: null };
  function session() { try { return sessionStorage.getItem(AG.NS + 'session') !== 'out'; } catch (e) { return true; } }
  App.logout = function () { try { sessionStorage.setItem(AG.NS + 'session', 'out'); sessionStorage.setItem(AG.NS + 'back', location.hash); } catch (e) { } closeMenu(); location.hash = '#/login'; };
  App.login = function () { var back = '#' + App.cfg.home; try { sessionStorage.removeItem(AG.NS + 'session'); back = sessionStorage.getItem(AG.NS + 'back') || back; sessionStorage.removeItem(AG.NS + 'back'); } catch (e) { } if (back === '#/login') back = '#' + App.cfg.home; location.hash = back; };

  function route() {
    var h = location.hash.replace(/^#/, '') || App.cfg.home;
    for (var i = 0; i < App.cfg.routes.length; i++) { var r = App.cfg.routes[i], m = h.match(r.pat); if (m) return { r: r, params: m.slice(1).map(decodeURIComponent), path: h }; }
    return null;
  }
  function render(opts) {
    opts = opts || {};
    var hit = route();
    if (!hit) { location.replace('#' + App.cfg.home); return; }
    if (hit.r.screen === 'login') { try { sessionStorage.setItem(AG.NS + 'session', 'out'); } catch (e) { } renderAuth(); return; }
    if (!session()) { try { sessionStorage.setItem(AG.NS + 'back', location.hash); } catch (e) { } location.replace('#/login'); return; }
    ensureShell();
    App.screen = hit.r; App.params = hit.params;
    var view = q('#view'), y = W.scrollY, act = D.activeElement, aid = act && act.id, sel = null;
    try { if (aid && act.selectionStart != null) sel = [act.selectionStart, act.selectionEnd]; } catch (e) { }
    chartSeq = 0; charts = {};
    var html = hit.r.render.apply(null, hit.params);
    view.innerHTML = '<div data-screen="' + hit.r.screen + '"><div class="container' + (hit.r.narrow ? ' narrow' : '') + '" data-testid="page-container">' + html + '</div></div>';
    drawCharts(view);
    if (hit.r.after) hit.r.after.apply(null, [view].concat(hit.params));
    renderNav(); syncLogoutId(); placeReset();
    D.title = (hit.r.title ? (typeof hit.r.title === 'function' ? hit.r.title.apply(null, hit.params) : hit.r.title) + ' · ' : '') + '안결 ' + App.cfg.label;
    if (opts.live) { W.scrollTo(0, y); if (aid) { var el = D.getElementById(aid); if (el) { el.focus({ preventScroll: true }); if (sel) try { el.setSelectionRange(sel[0], sel[1]); } catch (e) { } } } }
    else { W.scrollTo(0, 0); closeDrawer(); var h1 = q('[data-testid=page-title]'); if (h1 && App.prevHash != null) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); } }
    App.prevHash = location.hash;
  }
  App.render = render;

  function renderAuth() {
    D.body.innerHTML = '<div class="auth"><main class="panel" data-screen="login"><form class="auth-form" data-testid="login-form" id="login-form" novalidate>' +
      '<div class="logo">' + brandMark() + '<span class="brand">안결</span></div>' +
      '<h1 class="h1 mt-8" data-testid="page-title">안결에 로그인</h1>' +
      '<div class="field mt-8"><label class="label" for="lg-email">이메일</label>' + input('lg-email', App.cfg.user.email, { attrs: { type: 'email', autocomplete: 'username' } }) + '<div class="field-err" id="lg-email-err"></div></div>' +
      '<div class="field"><label class="label" for="lg-pw">비밀번호</label>' + input('lg-pw', 'demo-password', { attrs: { type: 'password', autocomplete: 'current-password', 'aria-describedby': 'lg-pw-err' } }) + '<div class="field-err" id="lg-pw-err" role="alert"></div></div>' +
      '<div class="row mt-4" style="justify-content:space-between">' + checkbox('lg-keep', true, '로그인 유지') + '<button type="button" class="btn plain" data-act="forgot" style="text-decoration:underline;text-underline-offset:3px">비밀번호 찾기</button></div>' +
      '<button type="submit" class="btn primary wide mt-6" data-testid="login-submit">로그인</button>' +
      '<p class="text mt-6">계정이 필요하면 관리자에게 요청하세요.</p></form></main>' + footer() + '</div>';
    D.title = '로그인 · 안결 ' + App.cfg.label;
    shellBuilt = false;
    q('#login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var em = q('#lg-email').value.trim();
      var pw = q('#lg-pw').value, okEm = /^[^@\s]+@[^@\s]+$/.test(em);
      if (!okEm) { q('#lg-email-err').textContent = em ? '이메일 형식을 확인하세요.' : '이메일을 입력하세요.'; q('#lg-email').closest('.ctl').classList.add('err'); }
      if (!pw) { q('#lg-pw-err').textContent = '비밀번호를 입력하세요.'; q('#lg-pw').closest('.ctl').classList.add('err'); }
      if (!okEm || !pw) { q(okEm ? '#lg-pw' : '#lg-email').focus(); return; }
      App.login();
    });
    q('#lg-email').addEventListener('input', function () { q('#lg-email-err').textContent = ''; this.closest('.ctl').classList.remove('err'); });
    q('#lg-pw').addEventListener('input', function () { q('#lg-pw-err').textContent = ''; this.closest('.ctl').classList.remove('err'); });
    mountReset();
  }
  function brandMark() { return '<span class="brand-mark" aria-hidden="true">안</span>'; }

  var shellBuilt = false;
  function ensureShell() {
    if (shellBuilt) return;
    var c = App.cfg;
    D.body.innerHTML =
      '<aside class="sidebar" id="sidebar" aria-label="주 메뉴"></aside>' +
      '<header class="topbar"><button class="icon-btn" data-act="drawer" aria-label="메뉴 열기" aria-controls="sidebar">' + icon('menu-burger') + '</button>' +
      '<div class="tb-acct"><button class="icon-btn tb-who" data-act="acct-m" data-testid="account-menu-m" aria-haspopup="menu" aria-label="계정 메뉴 · ' + esc(c.user.name) + '"><span class="avatar xs">' + esc(c.user.initial) + '</span><span class="nm">' + esc(c.user.name) + '</span></button>' +
      '<button class="out-btn top-logout" data-act="logout">' + icon('sign-out-alt', 'ico-16') + '로그아웃</button></div></header>' +
      '<div class="main"><main class="panel" id="view"></main>' + footer() + '</div>';
    shellBuilt = true;
    mountReset();
  }
  function footer() {
    var c = App.cfg;
    var link = c.page === 'user' ? '<a href="admin.html#/dashboard" data-testid="link-admin">관리자 콘솔</a>' : '<a href="index.html#/home" data-testid="link-user">연구원 화면</a>';
    return '<footer class="foot" id="foot"><span>안결 · 시연용 프로토타입 · 샘플 데이터 · 샘플 실행은 압축 진행 · 안저 영상은 AI 생성 이미지(진단용 아님) · 아이콘 Uicons by Flaticon</span>' + link + '</footer>';
  }
  var resetBtn = null, io = null, foot = null;
  var mq = W.matchMedia('(max-width: 1023px)');
  /* 지금 보이는 상단 로그아웃 버튼에만 data-testid="logout" (메뉴 안 항목보다 앞) */
  function syncLogoutId() {
    var mob = W.matchMedia('(max-width: 1023px)').matches;
    Array.prototype.forEach.call(D.querySelectorAll('.top-logout'), function (b) {
      var inBar = !!b.closest('.topbar');
      if (inBar === mob) b.setAttribute('data-testid', 'logout'); else b.removeAttribute('data-testid');
    });
  }
  if (W.matchMedia) { var mqL = W.matchMedia('(max-width: 1023px)'); (mqL.addEventListener ? mqL.addEventListener('change', syncLogoutId) : mqL.addListener(syncLogoutId)); }
  function placeReset() {
    if (!resetBtn) return;
    if (!mq.matches) {
      /* 데스크톱: 사이드바 아래쪽 빈 칸(계정 카드 바로 위)에 항상 표시 — 본문·메뉴와 겹치지 않음 */
      var sf = q('.sb-foot');
      resetBtn.setAttribute('data-pos', sf ? 'bottom-left' : 'bottom-right');
      resetBtn.style.setProperty('--kit-reset-bottom', ((sf ? sf.offsetHeight : 0) + 2) + 'px');
      resetBtn.style.display = '';
    } else {
      /* 휴대폰: 본문의 누르는 행과 겹치므로 바닥글이 다 보일 때만 */
      resetBtn.style.removeProperty('--kit-reset-bottom'); resetBtn.setAttribute('data-pos', 'bottom-right');
      resetBtn.style.display = foot ? '' : 'none';
    }
  }
  function mountReset() {
    if (!W.DemoKit || !W.DemoKit.reset) { W.addEventListener('load', mountReset, { once: true }); return; }
    if (!resetBtn) { resetBtn = W.DemoKit.reset({ position: 'bottom-left', onReset: function () { Store.reset(); location.hash = '#' + App.cfg.home; location.reload(); } }); mq.addEventListener('change', placeReset); }
    if (!D.body.contains(resetBtn)) D.body.appendChild(resetBtn);
    var f = q('#foot'); if (io) io.disconnect(); foot = false;
    if (f && 'IntersectionObserver' in W) { io = new IntersectionObserver(function (es) { es.forEach(function (en) { foot = en.intersectionRatio > 0.98; placeReset(); }); }, { threshold: [0, 0.5, 0.99, 1] }); io.observe(f); }
    placeReset();
  }

  function renderNav() {
    var c = App.cfg, sb = q('#sidebar'); if (!sb) return;
    var cur = App.screen && (App.screen.nav || App.screen.screen);
    var navHtml = c.nav.map(function (grp) {
      return '<div class="sb-section">' + (grp.heading ? '<h3 class="sb-heading">' + esc(grp.heading) + '</h3>' : '') + grp.items.map(function (it) {
        return '<a class="nav-item" href="#' + it.href + '" data-nav="' + it.screen + '"' + (cur === it.screen ? ' aria-current="page"' : '') + '>' + icon(it.icon) + '<span class="tx">' + esc(it.label) + '</span>' + (it.count ? '<span class="count">' + it.count() + '</span>' : '') + '</a>';
      }).join('') + '</div>';
    }).join('');
    var sc = c.shortcuts();
    sb.innerHTML =
      '<div class="sb-head"><button class="nav-item" data-act="workspace" aria-haspopup="menu" aria-label="작업공간 전환">' + brandMark() + '<span class="tx"><span class="brand">안결</span> <span style="font-weight:400;color:var(--muted-page)">· ' + esc(Store.get('workspace')) + '</span></span>' + icon('angle-small-down', 'ico-16') + '</button>' +
      '<button class="icon-btn sb-close" data-act="drawer-close" aria-label="메뉴 닫기">' + icon('cross-small') + '</button></div>' +
      '<div class="sb-who"><span class="nm"><b>' + esc(c.user.name) + '</b> · ' + esc(c.user.role) + '</span><button class="out-btn top-logout" data-act="logout">' + icon('sign-out-alt', 'ico-16') + '로그아웃</button></div>' +
      '<div class="sb-body">' + navHtml +
      '<div class="sb-section"><h3 class="sb-heading">' + esc(sc.heading) + '</h3>' + (sc.items.length ? sc.items.map(function (s) { return '<a class="nav-item nav-sub" href="#' + s.href + '"><span class="tx">' + esc(s.label) + (s.sub ? '<small>' + esc(s.sub) + '</small>' : '') + '</span></a>'; }).join('') : '<p class="sb-heading" style="font-weight:400">' + esc(sc.empty) + '</p>') + '</div>' +
      '<div class="sb-spacer"></div><div class="sb-section">' +
      '<button class="nav-item" data-act="help">' + icon('interrogation') + '<span class="tx">도움말</span></button>' +
      '<button class="nav-item" data-act="changelog">' + icon('time-past') + '<span class="tx">변경 기록</span></button></div></div>' +
      '<div class="sb-reset-slot" aria-hidden="true"></div><div class="sb-foot"><button class="nav-item acct" data-act="acct" data-testid="account-menu" aria-haspopup="menu" aria-label="계정 메뉴 · ' + esc(c.user.name) + '"><span class="avatar">' + esc(c.user.initial) + '</span><span class="who"><b>' + esc(c.user.name) + '</b><small>' + esc(c.user.role) + ' · ' + esc(c.user.email) + '</small></span>' + icon('angle-small-up', 'ico-16') + '</button></div>';
  }
  function acctMenu(anchor, place) {
    var c = App.cfg;
    var h = '<div style="padding:8px 12px 4px"><b style="display:block;font-weight:600">' + esc(c.user.name) + '</b><span class="small muted">' + esc(c.user.role) + ' · ' + esc(c.user.email) + '</span></div><hr>' +
      (c.page === 'user' ? '<a role="menuitem" href="#/account">' + icon('user-gear') + '내 계정</a><a role="menuitem" href="admin.html#/dashboard">' + icon('apps') + '관리자 콘솔</a>'
        : '<a role="menuitem" href="#/access">' + icon('lock') + '접근 제어</a><a role="menuitem" href="index.html#/home">' + icon('home') + '연구원 화면</a>') +
      '<hr><button role="menuitem" data-act="logout" data-testid="logout">' + icon('sign-out-alt') + '로그아웃</button>';
    menu(anchor, h, place);
  }
  function openDrawer() { var sb = q('#sidebar'); sb.classList.add('open'); var s = D.createElement('div'); s.className = 'scrim'; s.setAttribute('data-act', 'drawer-close'); D.body.appendChild(s); sb.setAttribute('role', 'dialog'); sb.setAttribute('aria-modal', 'true'); var f = sb.querySelector('[aria-current]') || sb.querySelector('a,button'); if (f) f.focus(); }
  function closeDrawer() { var sb = q('#sidebar'); if (!sb || !sb.classList.contains('open')) return; sb.classList.remove('open'); sb.removeAttribute('role'); sb.removeAttribute('aria-modal'); var s = q('.scrim'); if (s) s.remove(); }
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && q('.sidebar.open') && !openMenuEl) closeDrawer(); });

  /* 공통 동작 */
  App.actions.drawer = function () { openDrawer(); };
  App.actions['drawer-close'] = function () { closeDrawer(); var b = q('[data-act=drawer]'); if (b) b.focus(); };
  App.actions.acct = function (el) { acctMenu(el, 'up'); };
  App.actions['acct-m'] = function (el) { acctMenu(el, 'right'); };
  App.actions.logout = function () { App.logout(); };
  App.actions.forgot = function () { dialog({ title: '비밀번호 찾기', desc: '등록한 이메일로 재설정 링크를 보냅니다. 연구실 계정은 관리자가 초기화할 수도 있습니다.', body: '<label class="label" for="fg-email">이메일</label>' + input('fg-email', App.cfg.user.email, { attrs: { type: 'email' } }), actions: [{ label: '취소', value: 'cancel', autofocus: true }, { label: '재설정 링크 보내기', value: 'ok', cls: 'primary' }] }).then(function (r) { if (r.value === 'ok') toast('재설정 링크를 보냈습니다(샘플).'); }); };
  App.actions.workspace = function (el) {
    var cur = Store.get('workspace');
    var items = ['안저 분석 과제 2026', '안저 분석 과제 2026 · 검증용 사본'];
    menu(el, items.map(function (w) { return '<button role="menuitemradio" aria-checked="' + (w === cur) + '" class="' + (w === cur ? 'sel' : '') + '" data-act="ws-pick" data-v="' + esc(w) + '">' + esc(w) + '</button>'; }).join(''));
  };
  App.actions['ws-pick'] = function (el) { Store.set('workspace', el.getAttribute('data-v')); closeMenu(); renderNav(); toast('작업공간: ' + el.getAttribute('data-v')); };
  App.actions.help = function () {
    dialog({ title: '도움말 — 화면 구성', body: '<ul style="display:grid;gap:12px">' + App.cfg.help.map(function (h) { return '<li><b>' + esc(h[0]) + '</b> <span class="muted">— ' + esc(h[1]) + '</span></li>'; }).join('') + '</ul>' });
  };
  App.actions.changelog = function () {
    var models = Store.get('models'), comps = Store.get('settings').components;
    var rows = models.map(function (m) { return '<tr><td class="nw">' + esc(m.v) + '</td><td class="mu nw">' + AG.fmt(m.deployedAt) + '</td><td>모델 · AUC ' + AG.n3(m.auc) + '</td></tr>'; }).join('') +
      comps.map(function (c) { return '<tr><td>' + esc(c.cur) + '</td><td class="mu">—</td><td>' + esc(c.name) + '</td></tr>'; }).join('');
    dialog({ title: '변경 기록', desc: '모델 버전과 파이프라인 구성요소 버전입니다.', size: 'lg', body: '<table class="tbl"><thead><tr><th>버전</th><th>배포</th><th>내용</th></tr></thead><tbody>' + rows + '</tbody></table>' });
  };

  D.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]'); if (!el) return;
    var fn = App.actions[el.getAttribute('data-act')]; if (!fn) return;
    if (el.tagName === 'A' && !el.getAttribute('href')) e.preventDefault();
    if (el.tagName === 'BUTTON' && el.type === 'submit' && el.closest('dialog')) return;
    if (el.tagName !== 'A') e.preventDefault();
    fn(el, e);
  });
  D.addEventListener('change', function (e) { var el = e.target.closest('[data-change]'); if (el && App.changes[el.getAttribute('data-change')]) App.changes[el.getAttribute('data-change')](el, e); });
  D.addEventListener('input', function (e) { var el = e.target.closest('[data-input]'); if (el && App.inputs[el.getAttribute('data-input')]) App.inputs[el.getAttribute('data-input')](el, e); });

  /* 살아 있는 화면 갱신 */
  function sig() {
    var now = Date.now();
    var runs = Store.get('runs').slice(0, 6).map(function (r) { var c = AG.currentStage(r, now); return r.id + (r.result || '') + (c ? c.i + c.st : '') + (r.sim && !r.result ? Math.floor((now - r.startedAt) / 1000) : ''); });
    return JSON.stringify([runs, Store.get('models').map(function (m) { return m.v + m.status; }), Store.get('alerts').map(function (a) { return a.status; }).join(''), Store.get('devices').map(function (d) { return d.state + d.version; }), Store.get('backups').map(function (b) { return b.status; }).join(''), Store.get('batches').length, Store.get('workspace')]);
  }
  var lastSig = '';
  function liveTick(force) {
    AG.tick();
    var s = sig();
    if (s !== lastSig || force) { lastSig = s; if (shellBuilt && App.screen && App.screen.live && !q('dialog[open]')) render({ live: true }); else if (shellBuilt) renderNav(); }
  }
  App.start = function (cfg) {
    App.cfg = cfg;
    AG.onEvent(function (ev) {
      if (ev.type === 'deployed') toast(ev.run.version + ' 배포 완료 — 운영 버전이 바뀌었습니다.');
      if (ev.type === 'held') toast('실행 ' + ev.run.id + ' 평가 기준 미달 — 배포 보류');
      if (ev.type === 'awaiting') toast('실행 ' + ev.run.id + ' 기준 통과 — 배포 승인 대기');
      if (ev.type === 'recovered') toast(ev.alert.id + ' 복구됨');
      if (ev.type === 'synced') toast(ev.device.name + ' 모델 동기화 완료');
      if (ev.type === 'backup') toast('백업 완료 · ' + ev.backup.target);
    });
    AG.tick(); lastSig = sig();
    W.addEventListener('hashchange', function () { closeMenu(); render(); });
    W.addEventListener('storage', function (e) { if (e.key && e.key.indexOf(AG.NS) === 0) liveTick(true); });
    setInterval(liveTick, 1000);
    render();
  };

  W.UI = { esc: esc, icon: icon, chip: chip, attrs: attrs, img: img, q: q, qa: qa, table: table, kpi: kpi, dl: dl, select: select, input: input, checkbox: checkbox, radio: radio, toggle: toggle, chart: chart, drawCharts: drawCharts, dateLabels: dateLabels, toast: toast, dialog: dialog, menu: menu, closeMenu: closeMenu };
  W.App = App;
})(window, document);
