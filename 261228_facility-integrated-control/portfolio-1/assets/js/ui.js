/* 모아관제 공통 UI — 틀(사이드바·상단 바·흰 판·바닥글), 해시 라우터, 배지·표·대화상자·메뉴·알림·추이 차트, 로그인·내 정보. */
(function (root) {
  'use strict';
  var MOA = root.MOA, UI = root.UI = {};
  var APP = document.body.getAttribute('data-app'); // ops | admin
  UI.APP = APP;
  var SKEY = 'w160329.moa.session';

  // ---------- 도우미 ----------
  var esc = UI.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  UI.$ = function (s, el) { return (el || document).querySelector(s); };
  UI.$$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  var P = {
    home: 'M10 2.4 2 8.9V18h5.6v-5.2h4.8V18H18V8.9z',
    equipment: 'M4 2.5h12a1 1 0 0 1 1 1V9H3V3.5a1 1 0 0 1 1-1zM3 10.5h14V16.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM5.5 5v1.5h4V5zm0 8v1.5h4V13z',
    points: 'M10 3a8 8 0 0 0-8 8c0 1.9.66 3.6 1.76 5h12.48A7.97 7.97 0 0 0 18 11a8 8 0 0 0-8-8zm3.4 3.7-2.5 4.4a1.5 1.5 0 1 1-1.3-.76l2.5-4.4z',
    bell: 'M10 2a5 5 0 0 0-5 5v3.6L3.3 13.5A1 1 0 0 0 4.2 15h11.6a1 1 0 0 0 .9-1.5L15 10.6V7a5 5 0 0 0-5-5zM8 16a2 2 0 0 0 4 0z',
    clock: 'M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm.8 3.5v4.1l2.9 2.2-.9 1.2-3.5-2.6V5.5z',
    space: 'M2 4.6 7 3l6 2 5-1.6v12.1L13 17l-6-2-5 1.6zM7.8 4.9v8.7l4.4 1.5V6.4z',
    sliders: 'M3 5.2h8.2a2.5 2.5 0 0 1 4.6 0H17v1.5h-1.2a2.5 2.5 0 0 1-4.6 0H3zm0 8.1h1.2a2.5 2.5 0 0 1 4.6 0H17v1.5H8.8a2.5 2.5 0 0 1-4.6 0H3z',
    help: 'M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm-.1 3.4c1.8 0 3 1 3 2.5 0 1.2-.8 1.8-1.5 2.2-.5.3-.65.5-.65 1v.3H9.1V11c0-1 .5-1.5 1.1-1.9.6-.35.95-.6.95-1.15 0-.55-.5-.95-1.2-.95-.75 0-1.25.45-1.3 1.15H7c.05-1.6 1.2-2.75 2.9-2.75zM10 12.9a1.05 1.05 0 1 1 0 2.1 1.05 1.05 0 0 1 0-2.1z',
    db: 'M10 2C6.1 2 3 3.2 3 4.7v10.6C3 16.8 6.1 18 10 18s7-1.2 7-2.7V4.7C17 3.2 13.9 2 10 2zM4.5 7.2c1.4.7 3.3 1 5.5 1s4.1-.3 5.5-1v2.3c-.9.6-2.9 1.2-5.5 1.2s-4.6-.6-5.5-1.2zm0 4.6c1.4.7 3.3 1 5.5 1s4.1-.3 5.5-1v2.4c-.9.6-2.9 1.2-5.5 1.2s-4.6-.6-5.5-1.2z',
    map: 'M3 6h10.6l-2.3-2.3 1.1-1.1 4.2 4.2-4.2 4.2-1.1-1.1 2.3-2.3H3zm14 7.5H6.4l2.3 2.3-1.1 1.1-4.2-4.2 4.2-4.2 1.1 1.1-2.3 2.3H17z',
    bars: 'M3 11h3v6H3zm5.5-4h3v10h-3zM14 3h3v14h-3z',
    users: 'M7 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-5 8c0-2.8 2.2-5 5-5s5 2.2 5 5zm12.5-8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM13.5 17c0-1.9-.7-3.6-1.9-4.9A4.4 4.4 0 0 1 18.5 15.6V17z',
    monitor: 'M2.5 3h15a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H11V16h3v1.5H6V16h3v-1.5H2.5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM3 4.5V13h14V4.5z',
    ell: 'M10 3.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm0 5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm0 5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z',
    burger: 'M2 5.5h16V7H2zm0 7.5h16v1.5H2z',
    x: 'M5.05 4 10 8.95 14.95 4 16 5.05 11.05 10 16 14.95 14.95 16 10 11.05 5.05 16 4 14.95 8.95 10 4 5.05z',
    logout: 'M3 3h8v1.5H4.5v11H11V17H3zm10.3 3.2 3.8 3.8-3.8 3.8-1.05-1.05 2-2H7v-1.5h7.25l-2-2z',
    user: 'M10 9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm-7 9c0-3.6 3.1-6 7-6s7 2.4 7 6z',
    download: 'M9.25 3h1.5v8.2l2.7-2.7 1.05 1.05L10 14.05 5.5 9.55 6.55 8.5l2.7 2.7zM3 15.5h14V17H3z',
    doc: 'M5 2h6.5L16 6.5V17a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zm6 1.5V7h3.5zM6.5 10v1.5h7V10zm0 3v1.5h7V13z',
    globe: 'M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM8.9 3.6C7.8 5 7.1 7.2 7 9.25H3.55A6.5 6.5 0 0 1 8.9 3.6zm2.2 0a6.5 6.5 0 0 1 5.35 5.65H13c-.1-2.05-.8-4.25-1.9-5.65zM8.5 9.25c.1-2 .75-3.9 1.5-4.9.75 1 1.4 2.9 1.5 4.9zm0 1.5h3c-.1 2-.75 3.9-1.5 4.9-.75-1-1.4-2.9-1.5-4.9zm-4.95 0H7c.1 2.05.8 4.25 1.9 5.65a6.5 6.5 0 0 1-5.35-5.65zm9.45 0h3.45a6.5 6.5 0 0 1-5.35 5.65c1.1-1.4 1.8-3.6 1.9-5.65z',
    chip: 'M6 2h1.5v2h1.75V2h1.5v2h1.75V2H14v2h1a1 1 0 0 1 1 1v1h2v1.5h-2v1.75h2v1.5h-2v1.75h2V14h-2v1a1 1 0 0 1-1 1h-1v2h-1.5v-2h-1.75v2h-1.5v-2H7.5v2H6v-2H5a1 1 0 0 1-1-1v-1H2v-1.5h2v-1.75H2v-1.5h2V7.5H2V6h2V5a1 1 0 0 1 1-1h1zm1.5 5.5v5h5v-5z',
    plus: 'M9.25 4h1.5v5.25H16v1.5h-5.25V16h-1.5v-5.25H4v-1.5h5.25z',
    pin: 'M10 2a6 6 0 0 0-6 6c0 4.4 6 10 6 10s6-5.6 6-10a6 6 0 0 0-6-6zm0 3.6a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8z',
    tag: 'M2 3a1 1 0 0 1 1-1h6.6l8.4 8.4-7.6 7.6L2 9.6zm4 1.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
    cal: 'M5.5 2H7v1.5h6V2h1.5v1.5H16a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1h1.5zM4.5 8v7.5h11V8z',
    signal: 'M3 13h2.5v4H3zm4.5-3H10v7H7.5zM12 7h2.5v10H12zm4.5-4H19v14h-2.5z',
    shield: 'M10 2 3 4.8v4.6c0 4.2 3 7.4 7 8.6 4-1.2 7-4.4 7-8.6V4.8z'
  };
  var P16 = {
    down: 'M4.2 6.2 8 10l3.8-3.8 1 1L8 12 3.2 7.2z',
    up: 'M4.2 9.8 8 6l3.8 3.8 1-1L8 4 3.2 8.8z',
    left: 'M9.8 3.2 5 8l4.8 4.8 1-1L7 8l3.8-3.8z',
    right: 'M6.2 3.2 11 8l-4.8 4.8-1-1L9 8 5.2 4.2z',
    updown: 'M5.2 6.2 8 3.4l2.8 2.8-.9.9L8 5.2 6.1 7.1zm0 3.6.9-.9L8 10.8l1.9-1.9.9.9L8 12.6z',
    search: 'M7 2a5 5 0 1 0 2.9 9.1l3 3 1.1-1.1-3-3A5 5 0 0 0 7 2zm0 1.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z',
    check: 'M13 4.4 6.4 11 3 7.6l1-1 2.4 2.3 5.6-5.6z'
  };
  UI.icon = function (n, cls) { return '<svg class="' + (cls || 'i') + '" viewBox="0 0 20 20" aria-hidden="true"><path fill-rule="evenodd" d="' + P[n] + '"/></svg>'; };
  UI.i16 = function (n, cls) { return '<svg class="' + (cls || 'i16') + '" viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="' + P16[n] + '"/></svg>'; };
  var BI = {
    ok: '<circle cx="6" cy="6" r="4.75"/><path d="M4 6.2 5.4 7.5 8 4.7"/>',
    late: '<circle cx="6" cy="6" r="4.75"/><path d="M6 3.6V6l1.7 1.1"/>',
    missing: '<circle cx="6" cy="6" r="4.75"/><path d="M2.7 9.3 9.3 2.7"/>',
    error: '<path d="M6 1.6 10.8 10H1.2z"/><path d="M6 5v2.1M6 8.4v.2"/>',
    stop: '<path d="M5 3.3 6.3 2a2.3 2.3 0 0 1 3.3 3.3L8.3 6.6M3.7 5.4 2.4 6.7A2.3 2.3 0 0 0 5.7 10L7 8.7M2 2l1.6 1.6M10 10 8.4 8.4"/>',
    crit: '<path d="M6 1.6 10.8 10H1.2z"/><path d="M6 5v2.1M6 8.4v.2"/>',
    warn: '<circle cx="6" cy="6" r="4.75"/><path d="M6 3.5v3M6 8.3v.2"/>',
    info: '<circle cx="6" cy="6" r="4.75"/><path d="M6 5.5v3M6 3.7v.2"/>',
    'new': '<path d="M6 1.8a3 3 0 0 0-3 3v2L2 8.8h8L9 6.8v-2a3 3 0 0 0-3-3zM5 10.2h2"/>',
    ack: '<path d="M1 6s1.8-3.4 5-3.4S11 6 11 6 9.2 9.4 6 9.4 1 6 1 6z"/><circle cx="6" cy="6" r="1.4"/>',
    action: '<path d="M7.6 1.6a2.6 2.6 0 0 0-2.4 3.5L1.6 8.7a1.1 1.1 0 0 0 1.6 1.6l3.6-3.6a2.6 2.6 0 0 0 3.5-2.4L8.9 5.7 7.3 5.3l-.4-1.6z"/>',
    resolved: '<path d="M2.2 6.3 4.8 8.8 9.8 3.4"/>',
    lock: '<rect x="2.5" y="5.5" width="7" height="5" rx="1"/><path d="M4 5.5V4a2 2 0 0 1 4 0v1.5"/>'
  };
  UI.bi = function (ic) { return '<svg class="bi" viewBox="0 0 12 12" aria-hidden="true">' + BI[ic] + '</svg>'; };
  UI.badge = function (tone, text, ic, extra) { return '<span data-m="badge" class="badge b-' + tone + '"' + (extra || '') + '>' + (ic ? '<svg viewBox="0 0 12 12" aria-hidden="true">' + BI[ic] + '</svg>' : '') + esc(text) + '</span>'; };
  var QTONE = { ok: 'ok', late: 'warn', missing: 'none', error: 'bad' };
  UI.qBadge = function (ps) { return '<span data-m="quality-badge">' + UI.badge(QTONE[ps.q], ps.badge, ps.stopped ? 'stop' : ps.q) + '</span>'; };
  UI.sevBadge = function (a) { var t = { crit: 'bad', warn: 'warn', info: 'none' }[a.sev]; return UI.badge(t, MOA.SEV_NAME[a.sev], a.sev); };
  UI.statusBadge = function (a, attr) { var t = { 'new': 'bad', ack: 'warn', action: 'warn', resolved: 'none' }[a.status]; return UI.badge(t, MOA.STATUS_NAME[a.status], a.status, attr); };
  UI.srcBadge = function (ss) { var t = { ok: 'ok', late: 'warn', missing: 'none', stop: 'bad', wait: 'none' }[ss.code]; return UI.badge(t, ss.label, ss.code === 'stop' ? 'stop' : ss.code); };

  UI.select = function (name, opts, val, attrs) {
    return '<span class="field sel"><select name="' + name + '" ' + (attrs || '') + '>' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + (o[2] ? ' disabled' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' + UI.i16('updown') + '</span>';
  };
  UI.input = function (name, val, attrs) { return '<span class="field"><input name="' + name + '" value="' + esc(val) + '" ' + (attrs || '') + '></span>'; };
  UI.check = function (name, checked, label, attrs, radio) { return '<label class="check' + (radio ? ' radio' : '') + '"><input type="' + (radio ? 'radio' : 'checkbox') + '" name="' + name + '" ' + (checked ? 'checked ' : '') + (attrs || '') + '><span class="box"></span>' + (label ? '<span class="ot">' + label + '</span>' : '') + '</label>'; };
  UI.thumbImg = function (e) { return 'assets/img/' + e.img + '.webp'; };
  UI.srcIcon = function (s) { return { db: 'db', http: 'globe', csv: 'doc', modbus: 'chip' }[s.type] || 'db'; };
  UI.eqCircle = function (e) { return '<img class="av24" src="' + UI.thumbImg(e) + '" alt="" loading="lazy">'; };
  UI.srcCircle = function (s) { return '<span class="ico24">' + UI.icon(UI.srcIcon(s)) + '</span>'; };
  UI.alarmTargetCell = function (a) {
    if (a.target.source) { var s = MOA.idx.sources[a.target.source]; return '<span class="cell-flex">' + UI.srcCircle(s) + esc(s.id + ' ' + s.name) + '</span>'; }
    var e = MOA.alarmEq(a), p = MOA.idx.points[a.target.point], sp = MOA.idx.spaces[e.space];
    return '<span class="cell-flex">' + UI.eqCircle(e) + esc(MOA.idx.sites[sp.site].short + ' ' + e.name + ' · ' + p.name) + '</span>';
  };
  UI.siteName = function (id) { return MOA.idx.sites[id] ? MOA.idx.sites[id].name : '전체 현장'; };

  // ---------- 세션 ----------
  UI.session = function () {
    var s = null; try { s = JSON.parse(sessionStorage.getItem(SKEY) || 'null'); } catch (e) { s = null; }
    if (!s) { s = { user: 'admin01' }; try { sessionStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) { /* */ } }
    return s;
  };
  UI.user = function () { var s = UI.session(); return s.user ? MOA.idx.users[s.user] : null; };
  UI.can = function (menu) { var u = UI.user(); return !!(u && MOA.state.roles[u.role] && MOA.state.roles[u.role][menu]); };
  UI.setSession = function (s) { try { sessionStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) { /* */ } };

  // ---------- 알림·대화상자·메뉴 ----------
  var toastEl, toastT;
  UI.toast = function (msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 3000);
  };
  UI.confirm = function (o) {
    var prev = document.activeElement;
    var back = document.createElement('div'); back.className = 'dlg-back';
    back.innerHTML = '<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t">' + esc(o.title) + '</h2>' + (o.text ? '<p>' + esc(o.text) + '</p>' : '') + (o.body || '') +
      '<div class="btn-row"><button type="button" class="btn plain" data-action="cancel">' + esc(o.cancel || '취소') + '</button><button type="button" class="btn ' + (o.danger ? 'danger' : 'primary') + '" data-action="confirm">' + esc(o.ok || '확인') + '</button></div></div>';
    document.body.appendChild(back); document.body.classList.add('dlg-open');
    function close() { back.remove(); document.body.classList.remove('dlg-open'); document.removeEventListener('keydown', key, true); if (prev && prev.focus && document.contains(prev)) prev.focus(); }
    function key(ev) {
      if (ev.key === 'Escape') { ev.preventDefault(); close(); if (o.onCancel) o.onCancel(); }
      if (ev.key === 'Tab') { var f = UI.$$('button,select,input,textarea', back); var i = f.indexOf(document.activeElement); if (ev.shiftKey && i <= 0) { ev.preventDefault(); f[f.length - 1].focus(); } else if (!ev.shiftKey && i === f.length - 1) { ev.preventDefault(); f[0].focus(); } }
    }
    document.addEventListener('keydown', key, true);
    back.addEventListener('click', function (ev) {
      if (ev.target === back) { close(); if (o.onCancel) o.onCancel(); return; }
      var b = ev.target.closest('[data-action]'); if (!b) return;
      if (b.getAttribute('data-action') === 'confirm') { var keep = o.onOk && o.onOk(back) === false; if (!keep) close(); }
      else { close(); if (o.onCancel) o.onCancel(); }
    });
    setTimeout(function () { var f = back.querySelector('[data-action=confirm]'); if (f) f.focus(); }, 0);
    return back;
  };
  var openMenuEl = null;
  UI.closeMenu = function () { if (openMenuEl) { var a = openMenuEl._anchor; openMenuEl.remove(); openMenuEl = null; if (a) { a.setAttribute('aria-expanded', 'false'); } document.removeEventListener('mousedown', outside, true); document.removeEventListener('keydown', menuKey, true); } };
  function outside(ev) { if (openMenuEl && !openMenuEl.contains(ev.target) && !openMenuEl._anchor.contains(ev.target)) UI.closeMenu(); }
  function menuKey(ev) {
    if (!openMenuEl) return;
    var items = UI.$$('.mi', openMenuEl), i = items.indexOf(document.activeElement);
    if (ev.key === 'Escape') { ev.preventDefault(); var a = openMenuEl._anchor; UI.closeMenu(); a.focus(); }
    else if (ev.key === 'ArrowDown') { ev.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    else if (ev.key === 'Tab') UI.closeMenu();
  }
  UI.openMenu = function (anchor, items, place) {
    if (openMenuEl && openMenuEl._anchor === anchor) { UI.closeMenu(); return; }
    UI.closeMenu();
    var m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu'); m._anchor = anchor;
    m.innerHTML = items.map(function (it, k) {
      if (it.sep) return '<hr>';
      if (it.head) return '<div class="mh">' + esc(it.head) + '</div>';
      var tag = it.href ? 'a href="' + esc(it.href) + '"' : 'button type="button"';
      return '<' + tag + ' class="mi" role="menuitem" data-k="' + k + '"' + (it.attrs || '') + '>' + (it.icon ? UI.icon(it.icon) : '') + '<span>' + esc(it.label) + '</span>' + (it.checked ? '<span class="ck">' + UI.i16('check') + '<span class="sr">선택됨</span></span>' : '') + '</' + (it.href ? 'a' : 'button') + '>';
    }).join('');
    document.body.appendChild(m);
    var r = anchor.getBoundingClientRect(), mw = Math.max(m.offsetWidth, r.width > 160 ? r.width : 0), mh = m.offsetHeight;
    m.style.minWidth = mw + 'px';
    var left = place === 'end' ? r.right - mw : r.left, top = place === 'up' ? r.top - mh - 4 : r.bottom + 4;
    left = Math.max(8, Math.min(left, innerWidth - mw - 8));
    if (top + mh > innerHeight - 8 && place !== 'up') top = Math.max(8, r.top - mh - 4);
    m.style.left = (left + scrollX) + 'px'; m.style.top = (Math.max(8, top) + scrollY) + 'px';
    m.addEventListener('click', function (ev) { var b = ev.target.closest('.mi'); if (!b) return; var it = items[+b.getAttribute('data-k')]; UI.closeMenu(); if (it.onClick) { ev.preventDefault(); it.onClick(); } });
    openMenuEl = m; anchor.setAttribute('aria-expanded', 'true');
    document.addEventListener('mousedown', outside, true); document.addEventListener('keydown', menuKey, true);
    var first = m.querySelector('.mi'); if (first) first.focus();
  };
  UI.download = function (name, text) {
    var b = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  UI.csv = function (rows) { return rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n'); };

  // ---------- 라우터 ----------
  var routes = [];
  UI.route = function (pattern, fn) { var keys = []; var re = new RegExp('^' + pattern.replace(/:(\w+)/g, function (_, k) { keys.push(k); return '([^/]+)'; }) + '$'); routes.push({ re: re, keys: keys, fn: fn }); };
  UI.parse = function () {
    var h = location.hash.replace(/^#/, '') || '/', qi = h.indexOf('?'), path = qi >= 0 ? h.slice(0, qi) : h, q = {};
    if (qi >= 0) h.slice(qi + 1).split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
    return { path: path || '/', q: q };
  };
  UI.go = function (hash) { if (location.hash === hash) UI.render(); else location.hash = hash; };
  UI.view = {}; // 화면별 임시 상태(필터·쪽 번호) — 같은 화면에서 다시 그릴 때 유지
  var current = null;
  UI.render = function (keepScroll) {
    UI.closeMenu();
    var r = UI.parse(), m = null, rt = null;
    for (var i = 0; i < routes.length; i++) { m = routes[i].re.exec(r.path); if (m) { rt = routes[i]; break; } }
    var params = {}; if (rt) rt.keys.forEach(function (k, j) { params[k] = decodeURIComponent(m[j + 1]); });
    var sess = UI.session();
    var res;
    if (r.path === '/login') res = UI.loginView(r.q);
    else if (!sess.user) { location.replace(location.pathname + location.search + '#/login'); return; }
    else if (APP === 'admin' && UI.user().role !== 'admin') res = UI.deniedView();
    else res = rt ? rt.fn(params, r.q) : UI.notFound();
    var permKey = res.nav && res.nav.indexOf('site:') === 0 ? 'home' : res.nav; // 현장 요약은 관제 현황과 같은 권한
    if (APP === 'ops' && ['home', 'equipment', 'points', 'alarms', 'history', 'space'].indexOf(permKey) >= 0 && !UI.can(permKey)) res = UI.deniedView(true);
    var focusKey = null, ae = document.activeElement;
    if (keepScroll && ae && ae !== document.body) focusKey = ae.id ? '#' + ae.id : ae.name ? '[name="' + ae.name + '"]' : ae.getAttribute('data-focus') ? '[data-focus="' + ae.getAttribute('data-focus') + '"]' : null;
    var y = scrollY;
    var rootEl = document.getElementById('app');
    rootEl.innerHTML = res.bare ? res.html : UI.shell(res);
    document.title = (res.title ? res.title + ' · ' : '') + '모아관제';
    current = res;
    bindShell();
    if (res.after) res.after(rootEl);
    UI.live();
    if (keepScroll) { scrollTo(0, y); if (focusKey) { var f = rootEl.querySelector(focusKey); if (f) f.focus({ preventScroll: true }); } }
    else { scrollTo(0, 0); var h1 = rootEl.querySelector('main h1'); if (h1 && UI._navigated) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); } }
    UI._navigated = true;
    updateReset();
  };
  UI.rerender = function () { UI.render(true); };
  UI.notFound = function () { return { title: '없는 화면', nav: '', html: '<h1>화면을 찾지 못했습니다</h1><p class="text" style="margin-top:8px">주소가 바뀌었거나 삭제된 화면입니다.</p><div style="margin-top:24px"><a class="btn primary" href="#/">처음 화면으로</a></div>' }; };

  // ---------- 틀 ----------
  var OPS_NAV = [['home', '#/', '관제 현황', 'home'], ['equipment', '#/equipment', '설비', 'equipment'], ['points', '#/points', '포인트', 'points'], ['alarms', '#/alarms', '경보', 'bell'], ['history', '#/history', '운영 이력', 'clock'], ['space', '#/space', '공간', 'space']];
  var ADM_NAV = [['sources', '#/sources', '데이터 원본', 'db'], ['mapping', '#/mapping', '항목 매핑', 'map'], ['collection', '#/collection', '수집 상태', 'signal'], ['roles', '#/roles', '권한', 'users']];
  function avatar(u, cls) { return u.avatar ? '<img class="' + cls + '" src="assets/img/' + u.avatar + '.webp" alt="">' : '<span class="' + cls + ' initial" aria-hidden="true">' + esc(u.name.slice(0, 1)) + '</span>'; }
  UI.avatar = avatar;
  function sidebarHTML(res) {
    var u = UI.user(), nav = APP === 'ops' ? OPS_NAV : ADM_NAV, site = MOA.state.prefs.site;
    var item = function (n) {
      var cur = res.nav === n[0];
      return '<a class="nav-item" href="' + n[1] + '"' + (cur ? ' aria-current="page"' : '') + '>' + UI.icon(n[3]) + '<span class="grow">' + n[2] + '</span></a>';
    };
    var head = '<div class="sb-head"><button type="button" class="nav-item" data-act="brand" aria-haspopup="menu" aria-expanded="false"><span class="brand-mark"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 15V5l7 5 7-5v10h-2.2V9.3L10 12.8 5.2 9.3V15z"/></svg></span><span class="grow">모아관제' + (APP === 'ops' && site !== 'all' ? ' · ' + esc(MOA.idx.sites[site].short) : APP === 'admin' ? ' · 시스템 관리' : '') + '</span>' + UI.i16('down', 'chev') + '</button></div>';
    var main = '<div class="sb-section">' + nav.filter(function (n) { return APP === 'admin' || UI.can(n[0]); }).map(item).join('') + '</div>';
    var sub;
    if (APP === 'ops') sub = '<div class="sb-section"><h3 class="sb-heading">현장</h3>' + MOA.state.sites.map(function (s) { var cur = res.nav === 'site:' + s.id; return '<a class="nav-item" href="#/site/' + s.id + '"' + (cur ? ' aria-current="page"' : '') + '><span class="grow">' + esc(s.name) + '</span></a>'; }).join('') + '</div>';
    else sub = '<div class="sb-section"><h3 class="sb-heading">원본</h3>' + MOA.state.sources.map(function (s) { var cur = res.nav === 'src:' + s.id; return '<a class="nav-item" href="#/sources/' + s.id + '"' + (cur ? ' aria-current="page"' : '') + '><span class="grow">' + esc(s.id + ' ' + s.name) + '</span></a>'; }).join('') + '</div>';
    var low = APP === 'ops'
      ? (u.role === 'admin' ? '<a class="nav-item" href="admin.html#/sources">' + UI.icon('sliders') + '<span class="grow">시스템 관리</span></a>' : '') + '<a class="nav-item" href="#/help"' + (res.nav === 'help' ? ' aria-current="page"' : '') + '>' + UI.icon('help') + '<span class="grow">도움말</span></a>'
      : '<a class="nav-item" href="index.html#/">' + UI.icon('monitor') + '<span class="grow">관제 화면</span></a><a class="nav-item" href="index.html#/help">' + UI.icon('help') + '<span class="grow">도움말</span></a>';
    var foot = '<div class="sb-foot"><button type="button" class="nav-item acct" data-act="account" aria-haspopup="menu" aria-expanded="false">' + avatar(u, 'av40') + '<span class="who"><b>' + esc(u.name) + '</b><small>' + esc(MOA.ROLE_NAME[u.role] + ' · ' + u.id) + '</small></span>' + UI.i16('up', 'chev') + '</button></div>';
    return head + '<div class="sb-body">' + main + sub + '<div class="sb-spacer"></div><div class="sb-section">' + low + '</div></div>' + foot;
  }
  UI.shell = function (res) {
    var u = UI.user();
    var other = APP === 'ops' ? (u.role === 'admin' ? '<a class="text-link" href="admin.html#/sources">시스템 관리 화면</a>' : '') : '<a class="text-link" href="index.html#/">관제 화면</a>';
    return '<div class="app"><aside class="sidebar" aria-label="주 메뉴"><nav class="sidebar-in" style="display:flex;flex-direction:column;height:100%">' + sidebarHTML(res) + '</nav></aside>' +
      '<header class="topbar"><button type="button" class="icon-btn" data-act="drawer" aria-label="메뉴 열기" aria-expanded="false">' + UI.icon('burger') + '</button><button type="button" class="icon-btn" data-act="account" aria-label="계정 메뉴 — ' + esc(u.name) + '" aria-haspopup="menu" aria-expanded="false">' + avatar(u, 'av28') + '</button></header>' +
      '<main class="main"><div class="panel" data-m="panel"><div class="content' + (res.narrow ? ' narrow' : '') + '">' + res.html + '</div>' +
      '<footer class="foot" id="foot"><span>시연용 프로토타입 · 샘플 데이터</span><span aria-hidden="true">·</span><span>모아관제 MOA Control</span>' + (other ? '<span aria-hidden="true">·</span>' + other : '') + '</footer></div></main></div>';
  };
  function bindShell() {
    UI.$$('[data-act=account]').forEach(function (b) {
      b.addEventListener('click', function () {
        UI.openMenu(b, [{ label: '내 정보', icon: 'user', href: '#/me' }, { sep: true }, { label: '로그아웃', icon: 'logout', attrs: ' data-action="logout"', onClick: UI.logout }], b.closest('.sb-foot') ? 'up' : 'end');
      });
    });
    UI.$$('[data-act=brand]').forEach(function (b) {
      b.addEventListener('click', function () {
        var items;
        if (APP === 'ops') {
          items = [{ head: '현장 선택 — 목록·지표를 이 현장으로 좁힘' }, { label: '전체 현장', checked: MOA.state.prefs.site === 'all', onClick: function () { setSite('all'); } }].concat(MOA.state.sites.map(function (s) { return { label: s.name, checked: MOA.state.prefs.site === s.id, onClick: function () { setSite(s.id); } }; }));
        } else items = [{ label: '관제 화면', icon: 'monitor', href: 'index.html#/' }, { label: '시스템 관리', icon: 'sliders', href: '#/sources', checked: true }];
        UI.openMenu(b, items);
      });
    });
    UI.$$('[data-act=drawer]').forEach(function (b) { b.addEventListener('click', function () { openDrawer(b); }); });
  }
  function setSite(id) { MOA.state.prefs.site = id; MOA.save(); UI.toast(id === 'all' ? '전체 현장을 봅니다' : MOA.idx.sites[id].name + '만 봅니다'); UI.rerender(); }
  function openDrawer(btn) {
    var res = current || {};
    var back = document.createElement('div'); back.className = 'drawer-back';
    var d = document.createElement('div'); d.className = 'drawer'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '주 메뉴');
    d.innerHTML = '<div class="drawer-top"><button type="button" class="icon-btn" data-act="close" aria-label="메뉴 닫기">' + UI.icon('x') + '</button></div><nav class="sidebar-in">' + sidebarHTML(res) + '</nav>';
    document.body.appendChild(back); document.body.appendChild(d); document.body.classList.add('drawer-open'); btn.setAttribute('aria-expanded', 'true');
    function close() { back.remove(); d.remove(); document.body.classList.remove('drawer-open'); btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('keydown', key); }
    function key(e) { if (e.key === 'Escape') { close(); btn.focus(); } }
    document.addEventListener('keydown', key);
    back.addEventListener('click', close);
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-act=close]')) { close(); btn.focus(); return; }
      if (e.target.closest('a')) close();
      var acc = e.target.closest('[data-act=account]'); if (acc) UI.openMenu(acc, [{ label: '내 정보', icon: 'user', href: '#/me', onClick: function () { close(); location.hash = '#/me'; } }, { sep: true }, { label: '로그아웃', icon: 'logout', attrs: ' data-action="logout"', onClick: function () { close(); UI.logout(); } }], 'up');
      var br = e.target.closest('[data-act=brand]');
      if (br) {
        var items = APP === 'ops' ? [{ label: '전체 현장', checked: MOA.state.prefs.site === 'all', onClick: function () { close(); setSite('all'); } }].concat(MOA.state.sites.map(function (s) { return { label: s.name, checked: MOA.state.prefs.site === s.id, onClick: function () { close(); setSite(s.id); } }; })) : [{ label: '관제 화면', icon: 'monitor', href: 'index.html#/' }];
        UI.openMenu(br, items);
      }
    });
    var f = d.querySelector('[data-act=close]'); if (f) f.focus();
  }
  UI.logout = function () { UI.setSession({ user: null }); UI.toast('로그아웃했습니다'); location.hash = '#/login'; };

  // 행 전체 클릭 → 상세(첫 칸의 링크가 키보드 진입점)
  document.addEventListener('click', function (ev) {
    var tr = ev.target.closest('tr[data-href]');
    if (!tr || ev.target.closest('a,button,input,select,textarea,label')) return;
    location.hash = tr.getAttribute('data-href');
  });

  // ---------- 실시간 갱신(10초) ----------
  UI.liveFns = {};
  UI.live = function () {
    UI.$$('[data-live]').forEach(function (el) {
      var k = el.getAttribute('data-live').split(':'), fn = UI.liveFns[k[0]];
      if (fn) { var h = fn(k.slice(1).join(':'), el); if (h != null && el.innerHTML !== h) el.innerHTML = h; }
    });
  };
  UI.liveFns.clock = function () { return '기준 시각 ' + MOA.fmtDT(MOA.now()); };
  UI.liveFns.srcLast = function (id) { var s = MOA.idx.sources[id], ss = MOA.sourceState(s); return MOA.fmtTS(ss.last); };
  UI.liveFns.srcStatus = function (id) { return UI.srcBadge(MOA.sourceState(MOA.idx.sources[id])).replace('data-m="badge"', 'data-m="badge"'); };
  setInterval(function () { if (!document.hidden) UI.live(); }, 1000);

  // ---------- 초기화 버튼 노출(바닥글이 다 보일 때만) ----------
  function updateReset() {
    var f = document.getElementById('foot') || document.querySelector('.auth-foot');
    var show = !!f && f.getBoundingClientRect().bottom <= innerHeight + 1 && f.getBoundingClientRect().top >= 0;
    document.body.classList.toggle('show-reset', show);
  }
  addEventListener('scroll', updateReset, { passive: true });
  addEventListener('resize', function () { updateReset(); if (current && current.onResize) current.onResize(); });

  // ---------- 추이 차트 ----------
  UI.drawChart = function (svg, ser, o) {
    o = o || {};
    var W = svg.clientWidth || svg.parentNode.clientWidth || 600, Hh = svg.clientHeight || 240;
    var tw = function (str) { var n = 0; for (var i = 0; i < str.length; i++) n += str.charCodeAt(i) > 255 ? 12 : /[0-9,.]/.test(str[i]) ? 7 : 6.5; return n; };
    var limLab = function (k, v) { return (k === 'hi' ? (o.hiLabel || '상한 ') : '하한 ') + MOA.fmtNum(v, o.dec > 0 ? Math.min(o.dec, 2) : 0); };
    var padR = 16; if (!o.isState) [['hi', o.hi], ['lo', o.lo]].forEach(function (b) { if (b[1] != null) padR = Math.max(padR, Math.ceil(tw(limLab(b[0], b[1]))) + 14); });
    var padL = 48, padT = 24, padB = 28, w = W - padL - padR, h = Hh - padT - padB;
    var pts = ser.pts, from = pts[0].t, to = pts[pts.length - 1].t;
    var vals = pts.map(function (p) { return p.v; }).filter(function (v) { return v != null; });
    if (o.cmp) o.cmp.pts.forEach(function (p) { if (p.v != null) vals.push(p.v); });
    if (!o.isState) { if (o.lo != null) vals.push(o.lo); if (o.hi != null) vals.push(o.hi); }
    var mn = vals.length ? Math.min.apply(null, vals) : 0, mx = vals.length ? Math.max.apply(null, vals) : 1;
    if (o.isState) { mn = 0; mx = 1; }
    // 축 글자가 같은 숫자로 겹치지 않게: 표시 자릿수 기준 최소 폭(4눈금 × 1자리 단위)
    var yUnit = Math.pow(10, -(o.dec != null ? Math.min(o.dec, 1) : 0)), minSpan = o.isState ? 0 : yUnit * 4;
    if (mx - mn < Math.max(1e-9, minSpan)) { var mid = (mx + mn) / 2, hs = Math.max(1, minSpan) / 2; if (minSpan) hs = minSpan / 2; mx = mid + hs; mn = mid - hs; }
    var span = mx - mn; mn -= span * 0.08; mx += span * 0.08;
    var X = function (t) { return padL + (t - from) / (to - from) * w; }, Y = function (v) { return padT + (1 - (v - mn) / (mx - mn)) * h; };
    var out = '<defs><pattern id="hatch-' + o.id + '" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="rgba(63,63,70,.04)"/><line x1="0" y1="0" x2="0" y2="6" stroke="rgba(63,63,70,.35)" stroke-width="1"/></pattern></defs>';
    // 격자 4줄 + 축 글자
    for (var g = 0; g <= 3; g++) {
      var v = mn + (mx - mn) * (0.1 + 0.8 * g / 3), y = Y(v);
      out += '<line x1="' + padL + '" x2="' + (padL + w) + '" y1="' + y + '" y2="' + y + '" stroke="rgba(9,9,11,.05)"/>';
      out += '<text x="' + (padL - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="12" fill="#71717b" style="font-variant-numeric:tabular-nums">' + (o.isState ? (g === 3 ? '운전' : g === 0 ? '정지' : '') : MOA.fmtNum(v, o.dec != null ? Math.min(o.dec, 1) : 0)) + '</text>';
    }
    // 시간 눈금: 기간에 맞는 고른 간격(10분·1시간·…·1일·2일)에 맞춘 시각만, 가장자리에 붙는 눈금은 뺌
    var span = to - from, steps = [10 * MOA.MIN, 15 * MOA.MIN, 30 * MOA.MIN, MOA.H, 2 * MOA.H, 3 * MOA.H, 4 * MOA.H, 6 * MOA.H, 12 * MOA.H, MOA.D, 2 * MOA.D];
    var maxTicks = Math.max(3, Math.floor(w / 72)), step = steps[steps.length - 1];
    for (var si = 0; si < steps.length; si++) if (span / steps[si] <= maxTicks) { step = steps[si]; break; }
    var KST = 9 * MOA.H, t0 = Math.ceil((from + KST) / step) * step - KST;
    for (var tt = t0; tt <= to; tt += step) {
      var x = X(tt), kp = MOA.kparts(tt);
      if (x < padL + 18 || x > padL + w - 18) continue;
      var lab = step >= MOA.D ? (kp.mo + '/' + kp.d) : MOA.fmtT(tt);
      out += '<line x1="' + x + '" x2="' + x + '" y1="' + (padT + h) + '" y2="' + (padT + h + 4) + '" stroke="rgba(9,9,11,.2)"/>';
      out += '<text x="' + x + '" y="' + (Hh - 8) + '" text-anchor="middle" font-size="12" fill="#71717b" style="font-variant-numeric:tabular-nums">' + lab + '</text>';
    }
    // 상·하한
    if (!o.isState) [['hi', o.hi], ['lo', o.lo]].forEach(function (b) {
      if (b[1] == null) return;
      var y = Y(b[1]); out += '<line x1="' + padL + '" x2="' + (padL + w) + '" y1="' + y + '" y2="' + y + '" stroke="rgba(9,9,11,.18)" stroke-dasharray="4 4"/><text x="' + (padL + w + 6) + '" y="' + (y + 4) + '" font-size="12" fill="#71717b">' + limLab(b[0], b[1]) + '</text>';
    });
    // 끊긴 구간 빗금 + 라벨
    ser.gaps.forEach(function (gp) {
      var a = Math.max(from, gp.from), b = Math.min(to, gp.to), x1 = X(a), x2 = X(b);
      if (x2 - x1 < 1) x2 = x1 + 2;
      out += '<rect x="' + x1 + '" y="' + padT + '" width="' + (x2 - x1) + '" height="' + h + '" fill="url(#hatch-' + o.id + ')"/>';
      var label = (gp.never ? '수신 기록 없음' : gp.late ? '지연 ' : '미수신 ') + (gp.never ? '' : MOA.fmtT(gp.from) + '–' + (gp.open ? '현재' : MOA.fmtT(gp.to)));
      var lw = tw(label), lx = Math.max(x1 + 4, padL), anchor = 'start';
      if (lx + lw > padL + w) { anchor = 'end'; lx = Math.max(Math.min(x2 - 4, padL + w), padL + lw); }
      out += '<text x="' + lx + '" y="' + (padT - 8) + '" font-size="12" fill="#3f3f46" text-anchor="' + anchor + '">' + label + '</text>';
    });
    function path(list) {
      var d = '', pen = false;
      list.forEach(function (p) { if (p.v == null) { pen = false; return; } d += (pen ? 'L' : 'M') + X(p.t).toFixed(1) + ' ' + Y(p.v).toFixed(1); pen = true; });
      return d;
    }
    if (o.cmp) out += '<path d="' + path(o.cmp.pts) + '" fill="none" stroke="#71717b" stroke-width="1" stroke-dasharray="3 3"/>';
    out += '<path d="' + path(pts) + '" fill="none" stroke="#09090b" stroke-width="1.5" stroke-linejoin="round"/>';
    ser.errs.forEach(function (t) { out += '<rect x="' + (X(t) - 1) + '" y="' + (padT + h + 2) + '" width="2" height="3" fill="#c6005c"/>'; });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh);
    svg.innerHTML = out;
  };

  // ---------- 로그인 ----------
  UI.loginView = function (q) {
    var html = '<div class="auth"><div class="panel" data-m="panel"><form class="auth-form" data-m="form" novalidate>' +
      '<div class="logo-line"><span class="brand-mark"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 15V5l7 5 7-5v10h-2.2V9.3L10 12.8 5.2 9.3V15z"/></svg></span>모아관제</div>' +
      '<h1>모아관제에 로그인</h1>' +
      '<div><label class="label" for="lg-id">아이디</label>' + '<span class="field"><input id="lg-id" name="userid" autocomplete="username" value="' + esc(q.id || '') + '"></span></div>' +
      '<div><label class="label" for="lg-pw">비밀번호</label><span class="field"><input id="lg-pw" name="password" type="password" autocomplete="current-password"></span><p class="err" id="lg-err" role="alert"></p></div>' +
      '<div class="between" style="margin-top:-24px">' + UI.check('keep', true, '로그인 상태 유지') + '<button type="button" class="text-link" data-act="forgot" aria-expanded="false" aria-controls="forgot">비밀번호 찾기</button></div>' +
      '<p class="text" id="forgot" hidden style="margin-top:-24px">비밀번호는 시스템 관리자(연동 담당 최유나)에게 초기화를 요청하세요. 초기화하면 임시 비밀번호가 등록된 메일로 발송됩니다.</p>' +
      '<button type="submit" class="btn primary full" data-action="login">로그인</button>' +
      '<p class="text">샘플 계정 — admin01(관리자) · ops01(운영자) · view01(조회자), 비밀번호 demo1234</p>' +
      '</form></div><footer class="foot auth-foot" style="margin-top:8px;border:0;justify-content:center;padding-right:0"><span>시연용 프로토타입 · 샘플 데이터</span></footer></div>';
    return { bare: true, title: '로그인', html: html, after: function (el) {
      var f = el.querySelector('form'), err = el.querySelector('#lg-err');
      el.querySelector('[data-act=forgot]').addEventListener('click', function (e) { var p = el.querySelector('#forgot'); p.hidden = !p.hidden; e.currentTarget.setAttribute('aria-expanded', String(!p.hidden)); });
      f.addEventListener('input', function () { err.textContent = ''; UI.$$('.field', f).forEach(function (x) { x.classList.remove('invalid'); }); });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var id = f.userid.value.trim(), pw = f.password.value;
        var u = MOA.idx.users[id];
        if (!id || !pw) { err.textContent = '아이디와 비밀번호를 입력하세요'; (id ? f.password : f.userid).closest('.field').classList.add('invalid'); return; }
        if (!u || ['admin01', 'ops01', 'view01'].indexOf(id) < 0 || pw !== 'demo1234') { err.textContent = '아이디 또는 비밀번호가 맞지 않습니다'; f.password.closest('.field').classList.add('invalid'); return; }
        UI.setSession({ user: id });
        UI.toast(u.name + '(' + MOA.ROLE_NAME[u.role] + ')으로 로그인했습니다');
        if (APP === 'admin' && u.role !== 'admin') location.hash = '#/';
        else location.hash = APP === 'admin' ? '#/sources' : '#/';
      });
    } };
  };
  UI.deniedView = function (menu) {
    var u = UI.user();
    var html = '<div class="auth"><div class="panel" data-m="panel"><div class="auth-form">' +
      '<div class="logo-line"><span class="brand-mark"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 15V5l7 5 7-5v10h-2.2V9.3L10 12.8 5.2 9.3V15z"/></svg></span>모아관제</div>' +
      '<h1>이 화면을 볼 권한이 없습니다</h1>' +
      '<dl class="dl"><dt>현재 계정</dt><dd>' + esc(u.name + ' (' + u.id + ')') + '</dd><dt>현재 역할</dt><dd>' + UI.badge('none', MOA.ROLE_NAME[u.role], 'lock') + '</dd><dt>필요한 역할</dt><dd>' + (menu ? '이 메뉴 권한이 있는 역할' : '관리자') + '</dd></dl>' +
      '<p class="text">' + (menu ? '이 메뉴는 현재 역할에 열려 있지 않습니다. 메뉴 권한은 관리자가 권한 화면에서 바꿉니다.' : '시스템 관리(데이터 원본·항목 매핑·수집 상태·권한)는 관리자만 쓸 수 있습니다. 역할 변경은 관리자에게 요청하세요.') + '</p>' +
      '<div class="btn-row"><a class="btn primary" href="index.html#/' + (menu ? 'help' : '') + '">' + (menu ? '도움말로' : '관제 화면으로') + '</a><button type="button" class="btn" data-act="relogin">다른 계정으로 로그인</button></div>' +
      '</div></div><footer class="foot auth-foot" style="margin-top:8px;border:0;justify-content:center;padding-right:0"><span>시연용 프로토타입 · 샘플 데이터</span></footer></div>';
    return { bare: true, title: '권한 없음', html: html, after: function (el) { el.querySelector('[data-act=relogin]').addEventListener('click', UI.logout); } };
  };

  // ---------- 내 정보 ----------
  UI.meView = function () {
    var u = UI.user(), pref = (MOA.state.userPrefs || {})[u.id] || { notify: true, crit: true, site: 'all' };
    var html = '<form data-m="form" id="me-form" novalidate><h1>내 정보</h1><hr class="hr form-head-div">' +
      '<section class="form-sec"><div class="desc"><h2>계정</h2><p class="text">역할은 관리자가 권한 화면에서 바꿉니다.</p></div><div><dl class="dl"><dt>이름</dt><dd>' + esc(u.name) + '</dd><dt>아이디</dt><dd>' + esc(u.id) + '</dd><dt>역할</dt><dd>' + esc(MOA.ROLE_NAME[u.role]) + '</dd><dt>소속</dt><dd>' + esc(u.team) + '</dd><dt>메일</dt><dd>' + esc(u.email) + '</dd></dl></div></section>' +
      '<hr class="hr soft form-div">' +
      '<section class="form-sec"><div class="desc"><h2>경보 알림</h2><p class="text">관제 화면을 열어 둔 동안 새 경보를 화면 알림으로 받습니다.</p></div><div class="opt-list">' +
      UI.check('notify', pref.notify, '<span>새 경보 화면 알림</span><small>미확인 경보가 생기면 오른쪽 위에 알림</small>') +
      UI.check('crit', pref.crit, '<span>긴급 경보만 알림</span><small>주의·정보 경보는 목록에만 표시</small>') + '</div></section>' +
      '<hr class="hr soft form-div">' +
      '<section class="form-sec"><div class="desc"><h2>처음 볼 현장</h2><p class="text">로그인하면 이 현장으로 좁혀 보여 줍니다.</p></div><div>' + UI.select('site', [['all', '전체 현장']].concat(MOA.state.sites.map(function (s) { return [s.id, s.name]; })), pref.site) + '</div></section>' +
      '<hr class="hr soft form-div"><div class="btn-row end"><button type="reset" class="btn plain">되돌리기</button><button type="submit" class="btn primary">저장</button></div></form>';
    return { title: '내 정보', nav: 'me', narrow: true, html: html, after: function (el) {
      var f = el.querySelector('#me-form');
      f.addEventListener('submit', function (e) {
        e.preventDefault(); MOA.state.userPrefs = MOA.state.userPrefs || {};
        MOA.state.userPrefs[u.id] = { notify: f.notify.checked, crit: f.crit.checked, site: f.site.value };
        MOA.state.prefs.site = f.site.value; MOA.save(); UI.toast('내 정보를 저장했습니다'); UI.rerender();
      });
    } };
  };

  UI.start = function () {
    MOA.load();
    if (!document.getElementById('app')) return;
    addEventListener('hashchange', function () { UI.render(); });
    UI.render();
    if (root.DemoKit && root.DemoKit.reset) {
      root.DemoKit.reset({ onReset: function () { localStorage.removeItem(MOA.KEY); try { sessionStorage.removeItem(SKEY); } catch (e) { /* */ } location.hash = '#/'; location.reload(); } });
    }
    updateReset();
  };
})(window);
