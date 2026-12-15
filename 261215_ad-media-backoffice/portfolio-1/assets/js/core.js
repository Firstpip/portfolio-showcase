/* 공통: 아이콘·셸·라우터·팝업·메뉴·알림·차트 */
(function (W) {
  'use strict';
  var D = W.D, U = W.U = {};
  var doc = document;

  U.esc = function (s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  U.$ = function (s, r) { return (r || doc).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };

  /* 아이콘(직접 그린 단색 도형, 20 격자) */
  var P = {
    grid: '<rect x="2" y="2" width="7" height="7" rx="1.5"/><rect x="11" y="2" width="7" height="7" rx="1.5"/><rect x="2" y="11" width="7" height="7" rx="1.5"/><rect x="11" y="11" width="7" height="7" rx="1.5"/>',
    bars: '<rect x="2.5" y="10" width="4" height="8" rx="1"/><rect x="8" y="3" width="4" height="15" rx="1"/><rect x="13.5" y="7" width="4" height="11" rx="1"/>',
    doc: '<path d="M5 2h6.5L16 6.5V17a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z"/><rect x="6.5" y="9" width="7" height="1.6" rx=".8" fill="#fff"/><rect x="6.5" y="12.5" width="7" height="1.6" rx=".8" fill="#fff"/>',
    key: '<rect x="2" y="4" width="16" height="12" rx="2"/><circle cx="7" cy="9" r="2" fill="#fff"/><rect x="4.5" y="12" width="5" height="1.6" rx=".8" fill="#fff"/><rect x="11.5" y="7.5" width="4" height="1.6" rx=".8" fill="#fff"/><rect x="11.5" y="10.5" width="3" height="1.6" rx=".8" fill="#fff"/>',
    clock: '<circle cx="10" cy="10" r="8"/><path d="M10 5.5v5l3.2 2" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
    layers: '<path d="M10 2 18 6.5 10 11 2 6.5Z"/><path d="m4 9.6 6 3.4 6-3.4 2 1.1-8 4.5-8-4.5Z"/><path d="m4 12.9 6 3.4 6-3.4 2 1.1L10 18.5 2 14Z"/>',
    users: '<circle cx="7.5" cy="6.5" r="3.2"/><path d="M1.5 16.5c0-3.2 2.7-5.3 6-5.3s6 2.1 6 5.3Z"/><circle cx="14.5" cy="7" r="2.5"/><path d="M14.6 11c2.4 0 4 1.7 4 4.1V16.5h-3.8c0-2.1-.6-3.9-1.8-5.3.5-.1 1-.2 1.6-.2Z"/>',
    sliders: '<rect x="2" y="4.2" width="16" height="1.6" rx=".8"/><rect x="2" y="9.2" width="16" height="1.6" rx=".8"/><rect x="2" y="14.2" width="16" height="1.6" rx=".8"/><circle cx="6" cy="5" r="2.4"/><circle cx="13" cy="10" r="2.4"/><circle cx="8" cy="15" r="2.4"/>',
    shield: '<path d="M10 1.8 17 4.5v5c0 4.2-3 7.4-7 8.7-4-1.3-7-4.5-7-8.7v-5Z"/><path d="m7 10 2 2 4-4" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    cal: '<rect x="2.5" y="3.5" width="15" height="14" rx="2"/><rect x="2.5" y="7" width="15" height="1.6" fill="#fff"/><rect x="5.5" y="1.5" width="1.8" height="4" rx=".9"/><rect x="12.7" y="1.5" width="1.8" height="4" rx=".9"/>',
    back: '<path d="M8.5 4 3 10l5.5 6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="4" y="9" width="13" height="2" rx="1"/>',
    menu: '<rect x="3" y="6" width="14" height="1.5" rx=".75"/><rect x="3" y="12.5" width="14" height="1.5" rx=".75"/>',
    x: '<path d="M5 5l10 10M15 5 5 15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    chevD: '<path d="m5 7.5 5 5 5-5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    chevU: '<path d="m5 12.5 5-5 5 5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    chevR: '<path d="m7.5 5 5 5-5 5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    chevL: '<path d="m12.5 5-5 5 5 5"stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    updown: '<path d="m6.5 8 3.5-3.5L13.5 8M6.5 12l3.5 3.5 3.5-3.5" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    dots: '<circle cx="10" cy="4.5" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="10" cy="15.5" r="1.6"/>',
    search: '<circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="m13 13 4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    check: '<path d="m4 10.5 4 4 8-9" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    alert: '<circle cx="10" cy="10" r="8"/><rect x="9.1" y="5" width="1.8" height="6.5" rx=".9" fill="#fff"/><circle cx="10" cy="14.4" r="1.1" fill="#fff"/>',
    ok: '<circle cx="10" cy="10" r="8"/><path d="m6.5 10.2 2.4 2.4 4.6-5" stroke="#fff" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    half: '<circle cx="10" cy="10" r="7" stroke="currentColor" stroke-width="2" fill="none"/><path d="M10 3a7 7 0 0 1 0 14Z"/>',
    wait: '<circle cx="10" cy="10" r="7" stroke="currentColor" stroke-width="2" fill="none"/><path d="M10 6v4.4l2.6 1.6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
    info: '<circle cx="10" cy="10" r="7.2" stroke="currentColor" stroke-width="1.6" fill="none"/><rect x="9.2" y="8.6" width="1.6" height="5.6" rx=".8"/><circle cx="10" cy="6.2" r="1"/>',
    plus: '<path d="M10 4v12M4 10h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    down: '<path d="M10 3v9.5m0 0-4-4m4 4 4-4" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="3.5" y="15" width="13" height="2" rx="1"/>',
    print: '<rect x="5" y="2.5" width="10" height="4.5" rx="1"/><path d="M3.5 7.5h13a1.5 1.5 0 0 1 1.5 1.5v5.5h-3V12H5v2.5H2V9a1.5 1.5 0 0 1 1.5-1.5Z"/><rect x="6" y="13" width="8" height="4.5" rx="1"/>',
    trash: '<rect x="3" y="4" width="14" height="1.8" rx=".9"/><path d="M5 6.5h10l-.8 10a1.5 1.5 0 0 1-1.5 1.4H7.3a1.5 1.5 0 0 1-1.5-1.4Z"/><rect x="7.5" y="1.8" width="5" height="2.4" rx="1"/>',
    eye: '<path d="M10 4.5c4.2 0 7.1 3.4 8 5.5-.9 2.1-3.8 5.5-8 5.5S2.9 12.1 2 10c.9-2.1 3.8-5.5 8-5.5Z"/><circle cx="10" cy="10" r="2.6" fill="#fff"/>',
    out: '<path d="M8 3H4.5A1.5 1.5 0 0 0 3 4.5v11A1.5 1.5 0 0 0 4.5 17H8" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M12.5 6 16.5 10l-4 4M16 10H7.5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    refresh: '<path d="M16 10a6 6 0 1 1-1.8-4.3" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round"/><path d="M15.8 2.6v3.6h-3.6" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    link: '<path d="M8.6 11.4a3.2 3.2 0 0 0 4.6 0l2.6-2.6a3.2 3.2 0 0 0-4.6-4.6l-.9.9M11.4 8.6a3.2 3.2 0 0 0-4.6 0l-2.6 2.6a3.2 3.2 0 0 0 4.6 4.6l.9-.9" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
    user: '<circle cx="10" cy="6.5" r="3.5"/><path d="M3 17.5c0-3.6 3.1-6 7-6s7 2.4 7 6Z"/>',
    swap: '<path d="M4 7h11.5m0 0-3-3m3 3-3 3M16 13H4.5m0 0 3-3m-3 3 3 3" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  U.ico = function (n, cls) { return '<svg class="' + (cls || 'ico') + '" viewBox="0 0 20 20" aria-hidden="true">' + (P[n] || '') + '</svg>'; };
  U.brand = function (cls) {
    return '<svg class="' + (cls || 'brandmark') + '" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#09090b"/><path d="M6.5 15.5c2.2 0 3-1.6 4-3.5s1.9-3.5 4.4-3.5H18" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="6.5" cy="15.5" r="1.6" fill="#fff"/></svg>';
  };

  /* 배지 */
  U.status = function (s, extra) {
    var m = { success: ['b-ok', 'ok', '성공'], failed: ['b-fail', 'alert', '실패'], running: ['b-run', 'half', '진행 중'], waiting: ['b-wait', 'wait', '수집 대기'] }[s];
    return '<span class="badge ' + m[0] + '" data-job-status>' + U.ico(m[1], 'ico-16') + m[2] + '</span>' + (extra || '');
  };
  U.deltaBadge = function (d) {
    if (d === null || !isFinite(d)) return '<span class="badge">—</span>';
    var up = d >= 0; return '<span class="badge ' + (up ? 'b-up' : 'b-down') + '">' + (up ? '+' : '') + d.toFixed(1) + '%</span>';
  };

  /* 입력 */
  U.select = function (attrs, opts, val, label) {
    return '<span class="ctl">' + (label ? '<label class="sr" for="' + attrs.match(/id="([^"]+)"/)[1] + '">' + U.esc(label) + '</label>' : '') + '<select ' + attrs + '>' + opts.map(function (o) {
      return '<option value="' + U.esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + U.esc(o[1]) + '</option>';
    }).join('') + '</select>' + U.ico('updown', 'chev') + '</span>';
  };
  U.checkbox = function (attrs, checked, label, only) {
    return '<label class="check' + (only ? ' check-only' : '') + '"><input type="checkbox" ' + attrs + (checked ? ' checked' : '') + '><span class="box"><svg viewBox="0 0 12 12"><path d="m3 6.2 2 2 4-4.4"/></svg></span>' + (only ? '<span class="sr">' + U.esc(label) + '</span>' : '<span>' + U.esc(label) + '</span>') + '</label>';
  };

  /* 알림 */
  var toastEl, toastT;
  U.toast = function (msg) {
    if (!toastEl) { toastEl = doc.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.hidden = true; doc.body.appendChild(toastEl); }
    toastEl.innerHTML = U.ico('ok', 'ico-16') + '<span>' + U.esc(msg) + '</span>';
    toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { toastEl.hidden = true; }, 3200);
  };

  /* 팝업 */
  var openModal = null;
  U.modal = function (html, opts) {
    opts = opts || {};
    U.closeModal(true);
    var back = doc.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = '<div class="modal' + (opts.wide ? ' wide' : '') + (opts.framed ? ' framed' : '') + '" role="dialog" aria-modal="true" aria-labelledby="dlg-t">' + html + '</div>';
    var ret = doc.activeElement;
    doc.body.appendChild(back); doc.body.classList.add('modal-open');
    back.addEventListener('mousedown', function (e) { if (e.target === back) U.closeModal(); });
    var dlg = back.firstChild;
    openModal = { back: back, ret: ret, onClose: opts.onClose };
    setTimeout(function () { var f = dlg.querySelector('[autofocus]') || dlg.querySelector('input:not([type=hidden]),select,textarea,button:not([data-close])') || dlg; if (f === dlg) dlg.tabIndex = -1; f.focus({ preventScroll: true }); }, 0);
    U.$$('[data-close]', dlg).forEach(function (b) { b.addEventListener('click', function () { U.closeModal(); }); });
    return dlg;
  };
  U.closeModal = function (silent) {
    if (!openModal) return;
    var m = openModal; openModal = null;
    m.back.remove(); doc.body.classList.remove('modal-open');
    if (!silent && m.onClose) m.onClose();
    if (m.ret && m.ret.focus && doc.contains(m.ret)) m.ret.focus({ preventScroll: true });
  };
  U.confirm = function (o) {
    var dlg = U.modal('<h2 class="modal-title" id="dlg-t">' + U.esc(o.title) + '</h2>' + (o.desc ? '<p class="modal-desc">' + o.desc + '</p>' : '') + (o.body ? '<div class="modal-body">' + o.body + '</div>' : '') +
      '<div class="modal-actions"><button class="btn btn-plain" type="button" data-close>' + U.esc(o.cancel || '취소') + '</button><button class="btn btn-dark" type="button" data-ok ' + (o.okAttr || '') + '>' + U.esc(o.ok || '확인') + '</button></div>');
    U.$('[data-ok]', dlg).addEventListener('click', function () { U.closeModal(true); o.onOk && o.onOk(); });
    return dlg;
  };
  U.tabTrap = function (e) {
    if (!openModal || e.key !== 'Tab') return;
    var f = U.$$('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea', openModal.back).filter(function (x) { return x.offsetParent !== null; });
    if (!f.length) return;
    if (e.shiftKey && doc.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && doc.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  };

  /* 드롭다운 메뉴(하나를 공유) */
  var menuEl, menuOwner;
  U.openMenu = function (trigger, items, place) {
    if (!menuEl) { menuEl = doc.createElement('div'); menuEl.className = 'menu'; menuEl.setAttribute('role', 'menu'); menuEl.hidden = true; doc.body.appendChild(menuEl); }
    if (menuOwner === trigger && !menuEl.hidden) { U.closeMenu(); return; }
    menuEl.innerHTML = items.map(function (it) {
      if (it === '-') return '<div class="menu-sep" role="separator"></div>';
      if (it.head) return '<div class="menu-head">' + U.esc(it.head) + '</div>';
      var tag = it.href ? 'a href="' + it.href + '"' : 'button type="button"';
      return '<' + tag + ' class="menu-item' + (it.danger ? ' danger' : '') + '" role="menuitem" ' + (it.attr || '') + '>' + (it.icon ? U.ico(it.icon, 'ico-16') : '') + '<span>' + U.esc(it.label) + '</span>' + (it.current ? '<span style="margin-left:auto">' + U.ico('check', 'ico-16') + '</span>' : '') + '</' + (it.href ? 'a' : 'button') + '>';
    }).join('');
    U.$$('.menu-item', menuEl).forEach(function (el, i) {
      var it = items.filter(function (x) { return x !== '-' && !x.head; })[i];
      el.addEventListener('click', function (e) { if (it.onClick) { e.preventDefault(); U.closeMenu(); it.onClick(); } else U.closeMenu(); });
    });
    menuEl.hidden = false; menuOwner = trigger; trigger.setAttribute('aria-expanded', 'true');
    var r = trigger.getBoundingClientRect(), mw = Math.max(menuEl.offsetWidth, place === 'full' ? r.width : 0), mh = menuEl.offsetHeight;
    if (place === 'full') menuEl.style.width = r.width + 'px'; else menuEl.style.width = '';
    var left = place === 'right' || r.left + mw > innerWidth - 8 ? r.right - mw : r.left;
    var top = place === 'up' || r.bottom + mh + 8 > innerHeight ? r.top - mh - 4 : r.bottom + 4;
    menuEl.style.left = Math.max(8, left) + 'px'; menuEl.style.top = Math.max(8, top) + 'px';
    var first = U.$('.menu-item', menuEl); first && first.focus({ preventScroll: true });
  };
  U.closeMenu = function () { if (menuEl && !menuEl.hidden) { menuEl.hidden = true; if (menuOwner) menuOwner.setAttribute('aria-expanded', 'false'); } };
  doc.addEventListener('mousedown', function (e) { if (menuEl && !menuEl.hidden && !menuEl.contains(e.target) && e.target.closest('[aria-haspopup]') !== menuOwner) U.closeMenu(); });
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (menuEl && !menuEl.hidden) { U.closeMenu(); menuOwner && menuOwner.focus(); } else if (openModal) U.closeModal(); else if (doc.body.classList.contains('drawer-open')) U.drawer(false); }
    if (menuEl && !menuEl.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      var its = U.$$('.menu-item', menuEl), i = its.indexOf(doc.activeElement); e.preventDefault();
      its[(i + (e.key === 'ArrowDown' ? 1 : -1) + its.length) % its.length].focus();
    }
    U.tabTrap(e);
  });
  W.addEventListener('scroll', function () { U.closeMenu(); }, { passive: true });
  W.addEventListener('resize', function () { U.closeMenu(); });

  /* 지표 툴팁 */
  var tipEl;
  U.showTip = function (btn, html) {
    if (!tipEl) { tipEl = doc.createElement('div'); tipEl.className = 'tip'; tipEl.setAttribute('role', 'tooltip'); tipEl.id = 'tip'; doc.body.appendChild(tipEl); }
    tipEl.innerHTML = html; tipEl.hidden = false; btn.setAttribute('aria-describedby', 'tip');
    var r = btn.getBoundingClientRect(), w = tipEl.offsetWidth;
    tipEl.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + scrollX + 'px';
    tipEl.style.top = r.bottom + scrollY - 4 + 'px';
  };
  U.hideTip = function () { if (tipEl) tipEl.hidden = true; };
  U.bindTips = function (root, getHtml) {
    U.$$('[data-tip]', root).forEach(function (b) {
      var show = function () { U.showTip(b, getHtml(b.getAttribute('data-tip'))); };
      b.addEventListener('mouseenter', show); b.addEventListener('focus', show); b.addEventListener('click', show);
      b.addEventListener('mouseleave', U.hideTip); b.addEventListener('blur', U.hideTip);
    });
  };

  /* 서랍 */
  U.drawer = function (open) {
    doc.body.classList.toggle('drawer-open', open);
    var t = U.$('[data-drawer-open]'); t && t.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { var c = U.$('[data-drawer-close]'); c && c.focus(); } else if (t) t.focus({ preventScroll: true });
  };

  /* 셸 */
  U.shell = function (cfg) {
    var me = D.PEOPLE[D.ME], admin = D.isAdmin(), access = D.roles().access[D.myRole()] || [];
    var nav = cfg.nav.filter(function (n) { return cfg.page === 'admin' || access.indexOf(n.id) >= 0; });
    var html = '<div class="drawer-back" data-drawer-close-back></div>' +
      '<aside class="sidebar" aria-label="주 메뉴">' +
      '<div class="sb-head"><button type="button" class="drawer-close icon-btn" data-drawer-close aria-label="메뉴 닫기">' + U.ico('x') + '</button>' +
      '<button type="button" class="sb-item sb-team" data-team-menu aria-haspopup="menu" aria-expanded="false">' + U.brand() + '<span class="label">솔길 데이터허브</span>' + U.ico('chevD', 'ico-16') + '</button></div>' +
      '<div class="sb-body"><nav class="sb-nav">' + nav.map(function (n) {
        return '<a class="sb-item" href="#/' + n.id + '" data-nav="' + n.id + '">' + U.ico(n.icon) + '<span class="label">' + n.name + '</span></a>';
      }).join('') + '</nav>' +
      '<div class="sb-section"><h3 class="sb-heading">' + cfg.sectionTitle + '</h3><div id="sb-sub"></div></div>' +
      '<div class="sb-spacer"></div><div class="sb-section" style="margin-top:0">' +
      (cfg.page === 'index' ? (admin ? '<a class="sb-item" href="admin.html#/jobs" data-admin-link>' + U.ico('shield') + '<span class="label">관리자 화면</span></a>' : '')
        : '<a class="sb-item" href="index.html#/dashboard">' + U.ico('back') + '<span class="label">운영 화면으로</span></a>') +
      '<button type="button" class="sb-item" data-schedule-info>' + U.ico('cal') + '<span class="label">수집 일정 안내</span></button></div></div>' +
      '<div class="sb-foot"><button type="button" class="sb-item sb-account" data-account-menu aria-haspopup="menu" aria-expanded="false">' +
      '<img class="avatar-40" src="' + me.img + '" alt=""><span class="label"><span class="acc-name">' + me.name + '</span><span class="acc-mail">' + me.mail + '</span></span>' + U.ico('chevU', 'ico-16') + '</button></div></aside>' +
      '<header class="topbar"><button type="button" class="icon-btn" data-drawer-open aria-label="메뉴 열기" aria-expanded="false">' + U.ico('menu') + '</button><span class="spacer"></span>' +
      '<button type="button" class="icon-btn" data-account-menu-m aria-haspopup="menu" aria-expanded="false" aria-label="계정 메뉴 · ' + me.name + '"><img class="avatar-28" src="' + me.img + '" alt=""></button></header>' +
      '<main class="main"><div class="panel" data-panel><div class="wrap" id="view"></div>' +
      '<footer class="foot"><div class="foot-in"><span>시연용 프로토타입 · 샘플 데이터</span><span>솔길애드 · 솔길 데이터허브</span></div></footer></div></main>';
    doc.getElementById('app').innerHTML = html;
    U.$('[data-drawer-open]').addEventListener('click', function () { U.drawer(true); });
    U.$('[data-drawer-close]').addEventListener('click', function () { U.drawer(false); });
    U.$('[data-drawer-close-back]').addEventListener('click', function () { U.drawer(false); });
    U.$('.sidebar').addEventListener('click', function (e) { if (e.target.closest('a.sb-item') && doc.body.classList.contains('drawer-open')) doc.body.classList.remove('drawer-open'); });
    var accItems = function () {
      var it = [{ head: me.name + ' · ' + D.ROLE_NAME[D.myRole()] }, { label: '내 매체 계정', icon: 'key', href: 'index.html#/accounts' }];
      if (D.isAdmin()) it.push({ label: cfg.page === 'admin' ? '운영 화면' : '관리자 화면', icon: cfg.page === 'admin' ? 'back' : 'shield', href: cfg.page === 'admin' ? 'index.html#/dashboard' : 'admin.html#/jobs', attr: cfg.page === 'admin' ? '' : 'data-admin-link' });
      it.push('-', { label: '로그아웃', icon: 'out', attr: 'data-logout', onClick: U.logout });
      return it;
    };
    U.$('[data-account-menu]').addEventListener('click', function () { U.openMenu(this, accItems(), 'up'); });
    U.$('[data-account-menu-m]').addEventListener('click', function () { U.openMenu(this, accItems(), 'right'); });
    U.$('[data-team-menu]').addEventListener('click', function () {
      var it = [{ head: '화면 전환' }, { label: '운영 화면', icon: 'grid', href: 'index.html#/dashboard', current: cfg.page === 'index' }];
      if (D.isAdmin()) it.push({ label: '관리자 화면', icon: 'shield', href: 'admin.html#/jobs', current: cfg.page === 'admin' });
      U.openMenu(this, it, 'full');
    });
    U.$('[data-schedule-info]').addEventListener('click', U.scheduleInfo);
    // 바닥글이 보일 때만 초기화 단추를 보여 준다(떠 있는 단추가 표·단추를 가리지 않게)
    var foot = U.$('.foot-in');
    if ('IntersectionObserver' in W) new IntersectionObserver(function (es) { doc.body.classList.toggle('foot-in-view', es[0].intersectionRatio > 0.98); }, { threshold: [0, 0.98, 1] }).observe(foot);
  };
  U.setNav = function (id) { U.$$('[data-nav]').forEach(function (a) { if (a.getAttribute('data-nav') === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); };
  U.scheduleInfo = function () {
    var s = D.schedule();
    U.modal('<h2 class="modal-title" id="dlg-t">수집 일정 안내</h2><p class="modal-desc">매일 정해진 시각에 전날(전일자) 데이터를 매체 계정 단위로 모읍니다.</p>' +
      '<dl class="dl"><dt>실행 시각</dt><dd>매일 ' + s.time + '</dd><dt>수집 대상</dt><dd>수집 사용 중인 매체 계정 ' + D.accounts().filter(function (a) { return a.enabled; }).length + '개</dd><dt>대상 데이터</dt><dd>전날 00:00 ~ 23:59</dd><dt>다음 실행</dt><dd>' + D.nextRun() + ' (2026.12.15 데이터)</dd><dt>실패하면</dt><dd>' + (s.autoRetry ? '30분 뒤 1회 자동 재시도, ' : '') + '관리자가 수집 현황에서 재수집</dd></dl>' +
      '<div class="modal-actions"><button class="btn btn-dark" type="button" data-close>확인</button></div>');
  };
  U.logout = function () {
    D.sset('session', { out: true, back: location.pathname.split('/').pop() + location.hash });
    location.href = 'index.html#/login';
  };
  U.loggedOut = function () { var s = D.sget('session', null); return s && s.out; };
  U.initReset = function (defHash) {
    if (W.DemoKit && W.DemoKit.reset) W.DemoKit.reset({ onReset: function () { D.resetAll(); location.hash = defHash; location.reload(); } });
  };

  /* 표 행 링크(행 전체가 링크, 첫 칸만 탭 이동) */
  U.cellLink = function (href, first, label) { return '<a class="cell-link" href="' + href + '"' + (first ? '' : ' tabindex="-1" aria-hidden="true"') + (label ? ' aria-label="' + U.esc(label) + '"' : '') + '></a>'; };

  /* ── 차트(V1) ───────────────────── */
  var DASH = { naver: '', google: '6 4', meta: '1.5 3.5' };
  U.lineSample = function (m, color) { return '<svg viewBox="0 0 28 8" aria-hidden="true"><line x1="1" y1="4" x2="27" y2="4" stroke="' + (color || '#09090b') + '" stroke-width="2" stroke-dasharray="' + DASH[m] + '" stroke-linecap="round"/></svg>'; };
  function niceMax(v) { if (v <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
  function tickFmt(metric, v, narrow) {
    if (metric === 'roas') return Math.round(v) + '%';
    if (narrow && v >= 10000) return (Math.round(v / 1000) / 10).toLocaleString('ko-KR') + '만';
    return Math.round(v).toLocaleString('ko-KR');
  }
  U.METRIC_OPTS = [['spend', '광고비'], ['revenue', '매출'], ['roas', 'ROAS']];
  /* cfg: {accs, from, to, metric, focus(media|'all'), id} */
  U.chartData = function (cfg) {
    var from = cfg.from, to = cfg.to, label = '';
    if (to - from < 6) { from = to - 6; label = '어제 포함 최근 7일'; }
    var s = {}; D.MEDIA_ORDER.forEach(function (m) { s[m] = D.daily(cfg.accs.filter(function (a) { return a.media === m; }), from, to, cfg.metric); });
    var total = {}; D.MEDIA_ORDER.forEach(function (m) { var accs = cfg.accs.filter(function (a) { return a.media === m; }); total[m] = accs.length ? D.sum(accs, cfg.from, cfg.to)[cfg.metric] : null; });
    return { from: from, to: to, series: s, total: total, note: label };
  };
  function colorFor(m, focus) {
    if (focus && focus !== 'all') return m === focus ? '#09090b' : '#d4d4d8';
    return { naver: '#09090b', google: '#52525b', meta: '#71717a' }[m];
  }
  U.lineChart = function (box, cfg, data, hidden, opt) {
    opt = opt || {};
    var W0 = box.clientWidth || 800, narrow = W0 < 640, H = opt.h || 260, padL = cfg.metric === 'roas' || narrow ? 48 : 84, padR = opt.noEnd ? 8 : 64, padT = 12, padB = 28;
    var n = data.to - data.from + 1, max = 0, ms = D.MEDIA_ORDER.filter(function (m) { return !hidden[m] && data.series[m].some(function (v) { return v !== null; }); });
    ms.forEach(function (m) { data.series[m].forEach(function (v) { if (v > max) max = v; }); });
    max = niceMax(max * 1.05);
    var x = function (i) { return padL + (n === 1 ? 0 : i * (W0 - padL - padR) / (n - 1)); }, y = function (v) { return padT + (H - padT - padB) * (1 - v / max); };
    var g = '';
    for (var k = 0; k <= 4; k++) { var v = max * k / 4, yy = y(v); g += '<line x1="' + padL + '" x2="' + (W0 - padR) + '" y1="' + yy + '" y2="' + yy + '" stroke="rgba(9,9,11,' + (k ? .05 : .1) + ')"/><text class="axis" x="' + (padL - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + tickFmt(cfg.metric, v, narrow) + '</text>'; }
    var step = Math.max(1, Math.ceil(n / (W0 < 500 ? 4 : 8)));
    for (var i = 0; i < n; i += step) g += '<text class="axis" x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="' + (i === 0 ? 'start' : 'middle') + '">' + D.dayShort(data.from + i) + '</text>';
    var ends = [];
    D.MEDIA_ORDER.forEach(function (m) {
      if (hidden[m]) return;
      var pts = [], c = colorFor(m, cfg.focus), w = cfg.focus && cfg.focus !== 'all' && m === cfg.focus ? 2.5 : 2;
      data.series[m].forEach(function (v, i) { if (v !== null) pts.push(x(i).toFixed(1) + ',' + y(v).toFixed(1)); });
      if (!pts.length) return;
      g += '<polyline fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-dasharray="' + DASH[m] + '" stroke-linejoin="round" stroke-linecap="round" points="' + pts.join(' ') + '"/>';
      var last = pts[pts.length - 1].split(','); ends.push({ m: m, x: +last[0], y: +last[1] });
      if (n <= 14) data.series[m].forEach(function (v, i) { if (v !== null) g += '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="2.5" fill="#fff" stroke="' + c + '" stroke-width="1.5"/>'; });
    });
    if (!opt.noEnd) {
      ends.sort(function (a, b) { return a.y - b.y; });
      for (var e = 1; e < ends.length; e++) if (ends[e].y - ends[e - 1].y < 18) ends[e].y = ends[e - 1].y + 18;
      ends.forEach(function (p) { g += '<text class="end-label" x="' + (p.x + 8) + '" y="' + (p.y + 4) + '">' + D.MEDIA_NAME[p.m] + '</text>'; });
    }
    g += '<line class="cursor" x1="0" x2="0" y1="' + padT + '" y2="' + (H - padB) + '" stroke="rgba(9,9,11,.25)" visibility="hidden"/>';
    box.innerHTML = '<svg class="plot" viewBox="0 0 ' + W0 + ' ' + H + '" style="height:' + H + 'px" role="img" aria-label="' + U.esc(opt.aria || '매체별 일자 추이') + '">' + g + '</svg><div class="ctip" hidden></div>';
    var svg = box.firstChild, tip = box.lastChild, cur = svg.querySelector('.cursor'), idx = n - 1;
    function show(i) {
      idx = Math.max(0, Math.min(n - 1, i));
      cur.setAttribute('x1', x(idx)); cur.setAttribute('x2', x(idx)); cur.setAttribute('visibility', 'visible');
      tip.innerHTML = '<b>' + D.dayStr(data.from + idx) + ' (' + D.weekday(data.from + idx) + ')</b>' + D.MEDIA_ORDER.filter(function (m) { return !hidden[m]; }).map(function (m) { return '<span>' + D.MEDIA_NAME[m] + '<em style="font-style:normal">' + D.fmtMetric(cfg.metric, data.series[m][idx]) + '</em></span>'; }).join('');
      tip.hidden = false;
      var bw = box.clientWidth, px = x(idx) * bw / W0, tw = tip.offsetWidth;
      tip.style.left = Math.max(0, Math.min(bw - tw, px + 12 > bw - tw ? px - tw - 12 : px + 12)) + 'px'; tip.style.top = '8px';
    }
    function hide() { tip.hidden = true; cur.setAttribute('visibility', 'hidden'); }
    svg.addEventListener('mousemove', function (e) { var r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * W0 / r.width; show(Math.round((px - padL) / ((W0 - padL - padR) / Math.max(1, n - 1)))); });
    svg.addEventListener('mouseleave', hide);
    box.tabIndex = 0; box.setAttribute('aria-label', (opt.aria || '추이 차트') + ' — 좌우 화살표로 날짜 이동');
    box.onkeydown = function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(idx + (e.key === 'ArrowRight' ? 1 : -1)); } };
    box.onfocus = function () { show(idx); }; box.onblur = hide;
  };

  /* 차트 구역: 범례(켜고 끄기) + 선 차트(선 모양·끝 라벨로 매체 구분) */
  U.trendSection = function (host, cfg) {
    var hidden = {}, metric = cfg.metric || 'spend';
    function head(extra) {
      return '<div class="chart-top"><div class="sec-head"><div><h2 class="h2">' + cfg.title + '</h2><p class="sub">' + cfg.subtitle() + '</p></div><div class="ctrls">' + extra +
        U.select('id="' + cfg.id + '-metric" data-chart-metric', U.METRIC_OPTS, metric, '차트 지표') + '</div></div>';
    }
    function draw() {
      var data = U.chartData({ accs: cfg.accs(), from: cfg.range().from, to: cfg.range().to, metric: metric, focus: cfg.focus() });
      var focus = cfg.focus(), present = D.MEDIA_ORDER.filter(function (m) { return cfg.accs().some(function (a) { return a.media === m; }); });
      host.innerHTML = head('') + '<div class="legend">' + present.map(function (m) {
        return '<button type="button" class="lg-btn" data-legend="' + m + '" aria-pressed="' + (!hidden[m]) + '" aria-label="' + D.MEDIA_NAME[m] + ' 선 ' + (hidden[m] ? '보이기' : '숨기기') + '">' + U.lineSample(m, colorFor(m, focus)) + '<span class="lg-name">' + D.MEDIA_NAME[m] + '</span><span class="lg-val">' + D.fmtMetric(metric, data.total[m]) + '</span></button>';
      }).join('') + '</div>' + (data.note ? '<p class="sub">' + data.note + ' 표시</p>' : '') + '<div class="chart-box" data-chart></div></div>';
      U.lineChart(U.$('[data-chart]', host), { metric: metric, focus: focus }, data, hidden, { aria: cfg.title });
      U.$$('[data-legend]', host).forEach(function (b) { b.addEventListener('click', function () { var m = b.getAttribute('data-legend'); hidden[m] = !hidden[m]; draw(); var nb = U.$('[data-legend="' + m + '"]', host); nb && nb.focus(); }); });
      var sel = U.$('[data-chart-metric]', host);
      sel.addEventListener('change', function () { metric = sel.value; draw(); U.$('[data-chart-metric]', host).focus(); });
    }
    draw();
    var rt; W.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (doc.contains(host)) draw(); }, 150); });
    return { redraw: draw };
  };

  /* 라우터 */
  U.router = function (routes, def) {
    function go() {
      var h = location.hash.replace(/^#\/?/, '') || def, parts = h.split('/');
      var r = routes[parts[0]] || routes[def];
      U.closeMenu(); U.hideTip(); U.closeModal(true); doc.body.classList.remove('drawer-open');
      r(parts.slice(1));
      W.scrollTo(0, 0);
    }
    W.addEventListener('hashchange', go); go();
  };
})(window);
