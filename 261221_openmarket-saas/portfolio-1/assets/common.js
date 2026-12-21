/* 담아올림 공통: 저장소·아이콘·틀·라우터·모달·토스트·메뉴·인증 화면 (셀러·관리자 공용) */
(function () {
  'use strict';
  var KEY = 'w160218.v1';
  var App = window.App = {};

  /* ---------------- 유틸 ---------------- */
  var esc = App.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  App.won = function (n) { return n == null || isNaN(n) ? '—' : Math.round(n).toLocaleString('ko-KR') + '원'; };
  App.n = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  App.pct = function (n) { return (Math.round(n * 10) / 10).toFixed(1) + '%'; };
  App.$ = function (s, r) { return (r || document).querySelector(s); };
  App.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  App.params = new URLSearchParams(location.search);
  App.pad = function (n) { return (n < 10 ? '0' : '') + n; };
  App.now = function () { var d = new Date(2026, 11, 21, new Date().getHours(), new Date().getMinutes()); return '2026.12.21 ' + App.pad(d.getHours()) + ':' + App.pad(d.getMinutes()); };
  App.today = '2026.12.21';

  /* ---------------- 저장소 ---------------- */
  App.load = function (seedFn) {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    if (!raw || raw.ver !== 5) { raw = seedFn(); raw.ver = 5; localStorage.setItem(KEY, JSON.stringify(raw)); }
    App.db = raw;
    return raw;
  };
  App.save = function () { try { localStorage.setItem(KEY, JSON.stringify(App.db)); } catch (e) { /* 저장 공간 부족 시 무시 */ } };
  App.resetKey = KEY;

  /* ---------------- 아이콘(직접 그린 20px 단색) ---------------- */
  var P = {
    home: 'M10 2.5 2 9v8.5h5.5V12h5v5.5H18V9z',
    collect: 'M9 2h2v8.6l3-3 1.4 1.4L10 14.4 4.6 9 6 7.6l3 3zM3 15h2v2h10v-2h2v4H3z',
    box: 'M10 1.8 17.5 5.6v8.8L10 18.2 2.5 14.4V5.6zM4.5 7v6.2l4.5 2.3V9.3zm11 0L11 9.3v6.2l4.5-2.3zM10 3.9 5.6 6.1 10 8.3l4.4-2.2z',
    tag: 'M2 3a1 1 0 0 1 1-1h6.6l8.4 8.4-7.6 7.6L2 9.6zm4 2.2a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z',
    send: 'M2 9.2 18 2l-7.2 16-2.3-6.5zM5.6 9.3l3.8 1.3 5-5z',
    doc: 'M4 2h8l4 4v12H4zm7 1.5V7h3.5zM7 10v1.5h6V10zm0 3v1.5h6V13z',
    gear: 'M8.6 1.5h2.8l.5 2.3 1.4.8 2.2-.8 1.4 2.4-1.7 1.6v1.6l1.7 1.6-1.4 2.4-2.2-.8-1.4.8-.5 2.3H8.6l-.5-2.3-1.4-.8-2.2.8-1.4-2.4 1.7-1.6V8.2L3.1 6.6l1.4-2.4 2.2.8 1.4-.8zM10 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    chat: 'M3 3h14v10H8l-4 3.5V13H3z',
    inbox: 'M2.5 4h15v12h-15zm2 2v5h3.2l1 2h2.6l1-2h3.2V6z',
    chart: 'M3 17V9h3v8zm5.5 0V3h3v14zm5.5 0v-6h3v6z',
    store: 'M3 3h14l1.5 5a2.6 2.6 0 0 1-4.3 2 2.6 2.6 0 0 1-4.2 0 2.6 2.6 0 0 1-4.2 0A2.6 2.6 0 0 1 1.5 8zm1 8.6V17h12v-5.4a4 4 0 0 1-2-.1V15H6v-3.5a4 4 0 0 1-2 .1z',
    alert: 'M10 2 19 17.5H1zm-1 6v4.5h2V8zm0 6v2h2v-2z',
    card: 'M1.5 4.5h17v11h-17zm2 2v1.5h13V6.5zm0 4v3h13v-3zm8 1h3v1h-3z',
    book: 'M3 3h5.5c.6 0 1.1.3 1.5.7.4-.4.9-.7 1.5-.7H17v13h-5.5c-.6 0-1 .3-1.5 1-.5-.7-.9-1-1.5-1H3z',
    user: 'M10 2.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM3 17.5c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5z',
    users: 'M7.5 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM1.5 16.5c0-2.9 2.6-5 6-5s6 2.1 6 5zm12-13a2.6 2.6 0 1 1 0 5.2zm1.3 7.4c2.2.5 3.7 2.4 3.7 4.6h-3.5c0-1.8-.1-3.2-.2-4.6z',
    receipt: 'M4 1.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4zM7 6v1.5h6V6zm0 3.5V11h6V9.5z',
    sliders: 'M3 5h8.2a2.5 2.5 0 0 1 4.6 0H17v2h-1.2a2.5 2.5 0 0 1-4.6 0H3zm0 8h1.2a2.5 2.5 0 0 1 4.6 0H17v2H8.8a2.5 2.5 0 0 1-4.6 0H3z',
    clock: 'M10 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm-1 4v5l4.2 2.5 1-1.6L11 10V6z',
    logout: 'M3 3h8v2H5v10h6v2H3zm10.6 3.4L17.2 10l-3.6 3.6-1.4-1.4 1.2-1.2H7.5V9h5.9l-1.2-1.2z',
    chevDown: 'M5.2 7.2 10 12l4.8-4.8 1.1 1.1L10 14.2 4.1 8.3z',
    chevUp: 'M5.2 12.8 10 8l4.8 4.8 1.1-1.1L10 5.8 4.1 11.7z',
    chevLeft: 'M12.8 4.2 7 10l5.8 5.8-1.1 1.1L4.8 10l6.9-6.9z',
    search: 'M8.5 2.5a6 6 0 0 1 4.8 9.6l4.2 4.2-1.2 1.2-4.2-4.2A6 6 0 1 1 8.5 2.5zm0 1.8a4.2 4.2 0 1 0 0 8.4 4.2 4.2 0 0 0 0-8.4z',
    dots: 'M10 3.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm0 5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm0 5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z',
    plus: 'M9 3h2v6h6v2h-6v6H9v-6H3V9h6z',
    x: 'M5.2 3.8 10 8.6l4.8-4.8 1.4 1.4L11.4 10l4.8 4.8-1.4 1.4-4.8-4.8-4.8 4.8-1.4-1.4L8.6 10 3.8 5.2z',
    check: 'M7.8 13.2 16 5l1.4 1.4-9.6 9.6-5.2-5.2L4 9.4z',
    menu: 'M2 5h16v1.5H2zm0 4.25h16v1.5H2zM2 13.5h16V15H2z',
    sparkle: 'M10 2l1.6 4.4L16 8l-4.4 1.6L10 14l-1.6-4.4L4 8l4.4-1.6zM15.5 12.5l.8 2 2 .7-2 .8-.8 2-.7-2-2-.8 2-.7z',
    refresh: 'M10 3a7 7 0 0 1 6.3 4H18v-4h-1.6v1.6A8.5 8.5 0 0 0 1.5 10H3a7 7 0 0 1 7-7zm7 7a7 7 0 0 1-13.3 3H6v-1.5H1.5V16H3v-1.7A8.5 8.5 0 0 0 18.5 10z',
    shield: 'M10 1.5 17 4v5.5c0 4-3 7.2-7 9-4-1.8-7-5-7-9V4z',
    calendar: 'M5 1.5h2v2h6v-2h2v2h2.5v14h-15v-14H5zM4.5 8v7.5h11V8z',
    link: 'M8.3 11.7a3 3 0 0 0 4.2 0l3-3a3 3 0 1 0-4.2-4.2l-.9.9 1.1 1.1.9-.9a1.5 1.5 0 1 1 2.1 2.1l-3 3a1.5 1.5 0 0 1-2.1 0zM11.7 8.3a3 3 0 0 0-4.2 0l-3 3a3 3 0 1 0 4.2 4.2l.9-.9-1.1-1.1-.9.9a1.5 1.5 0 1 1-2.1-2.1l3-3a1.5 1.5 0 0 1 2.1 0z',
    swap: 'M3 6h11.2l-2.6-2.6L12.7 2l4.8 4.8-4.8 4.7-1.1-1.1 2.6-2.6H3zm14 8H5.8l2.6 2.6L7.3 18l-4.8-4.7 4.8-4.8 1.1 1.1L5.8 12H17z'
  };
  App.icon = function (name, cls) { return '<svg viewBox="0 0 20 20" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : '') + '><path d="' + (P[name] || '') + '"/></svg>'; };
  App.checkSvg = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.6 9.5 3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  App.brandMark = function (s) { s = s || 24; return '<svg class="brand-mark" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#09090b"/><path d="M7 12.6 12 7.6l5 5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 17 12 12l5 5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/></svg>'; };

  /* ---------------- 작은 부품 ---------------- */
  App.badge = function (text, tone, attrs) { return '<span class="badge ' + (tone || 'idle') + '"' + (attrs || '') + '>' + esc(text) + '</span>'; };
  App.btn = function (label, o) {
    o = o || {};
    var cls = 'btn ' + (o.variant || 'outline') + (o.cls ? ' ' + o.cls : '');
    var a = (o.testid ? ' data-testid="' + o.testid + '"' : '') + (o.act ? ' data-act="' + o.act + '"' : '') + (o.attrs || '');
    var inner = (o.icon ? App.icon(o.icon) : '') + (o.html ? label : esc(label));
    if (o.href) return '<a class="' + cls + '" href="' + o.href + '"' + a + '>' + inner + '</a>';
    return '<button type="' + (o.type || 'button') + '" class="' + cls + '"' + a + (o.disabled ? ' disabled' : '') + '>' + inner + '</button>';
  };
  App.check = function (o) {
    o = o || {};
    return '<label class="check' + (o.radio ? ' radio' : '') + '"' + (o.testid ? ' data-testid="' + o.testid + '"' : '') + '><input type="' + (o.radio ? 'radio' : 'checkbox') + '"' + (o.name ? ' name="' + o.name + '"' : '') + (o.value != null ? ' value="' + esc(o.value) + '"' : '') + (o.checked ? ' checked' : '') + (o.attrs || '') + (o.aria ? ' aria-label="' + esc(o.aria) + '"' : '') + '><span class="box">' + (o.radio ? '' : App.checkSvg) + '</span>' + (o.label ? '<span class="ct">' + o.label + '</span>' : '') + '</label>';
  };
  App.select = function (opts, value, attrs) {
    return '<select class="sel"' + (attrs || '') + '>' + opts.map(function (o) { var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (String(v) === String(value) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>';
  };
  App.stat = function (o) {
    var tag = o.href ? 'a' : 'div';
    return '<' + tag + ' class="stat"' + (o.href ? ' href="' + o.href + '"' : '') + (o.attrs || '') + '><hr class="div"><div class="st-t">' + esc(o.title) + '</div><div class="st-v" data-testid="stat-value">' + esc(o.value) + '</div><div class="st-c">' + (o.badge ? App.badge(o.badge, o.tone || 'ok') : '') + '<span>' + esc(o.note || '') + '</span></div></' + tag + '>';
  };
  App.table = function (heads, rows, attrs) {
    return '<div class="tbl-wrap"><div class="tbl-inner"><table class="tbl"' + (attrs || '') + '><thead><tr>' + heads.map(function (h) { if (typeof h === 'string') return '<th>' + h + '</th>'; return '<th class="' + (h.cls || '') + '">' + h.t + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div></div>';
  };
  App.progress = function (done, total, unit, attrs) {
    var p = total ? Math.round(done / total * 100) : 0;
    return '<div' + (attrs || '') + '><div class="prog-row"><span>' + App.n(done) + ' / ' + App.n(total) + (unit || '건') + '</span><span class="muted">' + p + '%</span></div><div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '"><i style="width:' + p + '%"></i></div></div>';
  };

  /* ---------------- 토스트 ---------------- */
  App.toast = function (msg, undo) {
    var box = App.$('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    box.innerHTML = '';
    var t = document.createElement('div');
    t.className = 'toast' + (undo ? '' : ' no-btn'); t.setAttribute('data-testid', 'toast'); t.setAttribute('role', 'status');
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button type="button" class="tlink" data-testid="toast-undo">되돌리기</button>' : '');
    box.appendChild(t);
    if (undo) t.querySelector('button').addEventListener('click', function () { undo(); t.remove(); });
    clearTimeout(App._tt);
    App._tt = setTimeout(function () { t.remove(); }, undo ? 6000 : 3200);
  };

  /* ---------------- 모달 ---------------- */
  App.modal = function (o) {
    App.closeModal();
    var ov = document.createElement('div');
    ov.className = 'overlay';
    ov.innerHTML = '<div class="modal' + (o.wide ? ' wide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="m-title"' + (o.testid ? ' data-testid="' + o.testid + '"' : '') + '><div class="m-head"><h2 id="m-title">' + esc(o.title) + '</h2>' + (o.desc ? '<p>' + o.desc + '</p>' : '') + '</div><div class="m-body">' + (o.body || '') + '</div><div class="m-foot">' + (o.hint ? '<span class="hint">' + o.hint + '</span>' : '') + App.btn(o.cancel || '취소', { variant: 'plain', act: 'm-cancel', testid: o.cancelId }) + (o.ok === false ? '' : App.btn(o.ok || '확인', { variant: o.danger ? 'danger' : 'primary', act: 'm-ok', testid: o.okId })) + '</div></div>';
    App._prevFocus = document.activeElement;
    document.body.appendChild(ov);
    document.body.classList.add('kit-hide', 'modal-open');
    var m = ov.querySelector('.modal');
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) App.closeModal(); });
    ov.querySelector('[data-act=m-cancel]').addEventListener('click', function () { App.closeModal(); });
    var okb = ov.querySelector('[data-act=m-ok]');
    if (okb) okb.addEventListener('click', function () { if (o.onOk && o.onOk(m) === false) return; App.closeModal(); });
    if (o.onOpen) o.onOpen(m);
    var f = m.querySelector('input:not([type=checkbox]):not([type=radio]),select,textarea') || okb || m.querySelector('button');
    if (f) setTimeout(function () { f.focus(); }, 0);
    App._modal = ov;
    return m;
  };
  App.closeModal = function () {
    if (App._modal) { App._modal.remove(); App._modal = null; document.body.classList.remove('modal-open'); App.updateReset(); if (App._prevFocus && App._prevFocus.focus && document.contains(App._prevFocus)) App._prevFocus.focus(); }
  };
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (App._modal) App.closeModal(); else if (App._drawer) App.closeDrawer(); else App.closeMenus(); }
  });
  App.drawer = function (html) {
    App.closeDrawer();
    var d = document.createElement('div');
    d.innerHTML = '<div class="drawer-wrap"><div class="drawer" role="dialog" aria-modal="true" aria-labelledby="d-title">' + html + '</div></div>';
    d = d.firstChild; document.body.appendChild(d); App._drawer = d; document.body.classList.add('kit-hide');
    d.addEventListener('mousedown', function (e) { if (e.target === d) App.closeDrawer(); });
    d.querySelector('[data-act=d-close]').addEventListener('click', App.closeDrawer);
    setTimeout(function () { d.querySelector('[data-act=d-close]').focus(); }, 0);
  };
  App.closeDrawer = function () { if (App._drawer) { App._drawer.remove(); App._drawer = null; App.updateReset(); } };

  /* ---------------- 드롭다운 메뉴 ---------------- */
  App.closeMenus = function () { App.$$('.menu').forEach(function (m) { m.remove(); }); App.$$('[aria-expanded=true][aria-haspopup]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); };
  App.openMenu = function (btn, items, place) {
    var open = btn.getAttribute('aria-expanded') === 'true';
    App.closeMenus(); if (open) return;
    var m = document.createElement('div');
    m.className = 'menu'; m.setAttribute('role', 'menu');
    m.innerHTML = items.map(function (it, i) {
      if (it === '-') return '<hr>';
      var inner = (it.img ? '<img class="mi-img" src="' + it.img + '" alt="">' : it.icon ? App.icon(it.icon) : it.mark ? App.brandMark(20) : '') + '<span>' + esc(it.label) + '</span>' + (it.current ? '<span class="tick" aria-label="현재 화면">' + App.icon('check') + '</span>' : '');
      if (it.href) return '<a role="menuitem" href="' + it.href + '" data-i="' + i + '"' + (it.testid ? ' data-testid="' + it.testid + '"' : '') + '>' + inner + '</a>';
      return '<button type="button" role="menuitem" data-i="' + i + '"' + (it.testid ? ' data-testid="' + it.testid + '"' : '') + '>' + inner + '</button>';
    }).join('');
    document.body.appendChild(m);
    var r = btn.getBoundingClientRect();
    var top = place === 'up' ? r.top + window.scrollY - 8 : r.bottom + window.scrollY + 8;
    var left = place === 'right' ? r.right + window.scrollX - 256 : r.left + window.scrollX - 4;
    left = Math.max(8, Math.min(left, window.innerWidth - 264));
    m.style.left = left + 'px'; m.style.top = top + 'px';
    if (place === 'up') m.style.transform = 'translateY(-100%)';
    var host = btn.closest('.sidebar') || btn.closest('.mpanel');
    if (host) { host.appendChild(m); var hr = host.getBoundingClientRect(); m.style.top = ((place === 'up' ? r.top - 8 : r.bottom + 8) - hr.top) + 'px'; m.style.left = (left - hr.left) + 'px'; m.style.zIndex = 95; }
    btn.setAttribute('aria-expanded', 'true');
    m.addEventListener('click', function (e) {
      var b = e.target.closest('[role=menuitem]'); if (!b) return;
      var it = items[+b.getAttribute('data-i')];
      App.closeMenus();
      if (it.onClick) { e.preventDefault(); it.onClick(); }
    });
    var first = m.querySelector('[role=menuitem]'); if (first) first.focus();
    m.addEventListener('keydown', function (e) {
      var list = App.$$('[role=menuitem]', m), i = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
      if (e.key === 'Escape') { App.closeMenus(); btn.focus(); }
    });
  };
  document.addEventListener('mousedown', function (e) { if (!e.target.closest('.menu') && !e.target.closest('[aria-haspopup]')) App.closeMenus(); });
  window.addEventListener('resize', function () { App.closeMenus(); App.updateReset(); });

  /* ---------------- 초기화 버튼 보이기 규칙 ----------------
     초기화 버튼은 본문 구역(.page) 전체와 겹치면 숨기고, 바닥글 여백 위에 올 때만 보인다(구역 단위 → 깜빡임 없음). */
  App.updateReset = function () {
    var b = document.getElementById('kit-reset'); if (!b) return;
    var hide = !!(App._modal || App._drawer || document.querySelector('.mnav'));
    if (!hide) {
      var br = b.getBoundingClientRect();
      App.$$('.page, .auth-form').forEach(function (p) { var r = p.getBoundingClientRect(); if (r.bottom > br.top - 8 && r.top < br.bottom && r.right > br.left && r.left < br.right) hide = true; });
    }
    document.body.classList.toggle('kit-hide', hide);
  };
  window.addEventListener('scroll', function () { App.updateReset(); }, { passive: true });
  var rq = 0;
  new MutationObserver(function () { if (rq) return; rq = requestAnimationFrame(function () { rq = 0; App.updateReset(); }); }).observe(document.documentElement, { childList: true, subtree: true });

  /* ---------------- 틀(사이드바·상단 바·본문 판) ---------------- */
  App.shell = function (cfg) {
    // cfg: { brandLabel, nav:[{sec, heading, items:[{key,label,icon,href,count}]}], current, user:{name,email,img}, acctItems, switcher, footer }
    function navHtml(mobile) {
      return cfg.nav.map(function (sec) {
        return (sec.spacer ? '<div class="sb-spacer"></div>' : '') + '<div class="sb-section' + (sec.plain ? ' sb-plain' : '') + '">' + (sec.heading ? '<div class="sb-heading">' + esc(sec.heading) + '</div>' : '') + sec.items.map(function (it) {
          return '<a class="nav-link" href="' + it.href + '" data-nav="' + it.key + '"' + (it.key === cfg.current ? ' aria-current="page"' : '') + '>' + (it.icon ? App.icon(it.icon) : '') + '<span class="txt">' + esc(it.label) + '</span>' + (it.count != null ? '<span class="count" aria-label="' + it.count + '건">' + it.count + '</span>' : '') + '</a>';
        }).join('') + '</div>';
      }).join('');
    }
    var sw = '<button type="button" class="nav-link switcher" data-testid="workspace-switcher" aria-haspopup="menu" aria-expanded="false" style="border:0;background:none;width:100%;cursor:pointer">' + App.brandMark() + '<span class="txt">' + esc(cfg.brandLabel) + '</span><svg viewBox="0 0 20 20" style="margin-left:auto;width:16px;height:16px" aria-hidden="true"><path d="' + P.chevDown + '"/></svg></button>';
    var acct = '<button type="button" class="acct-btn" data-act="acct" aria-haspopup="menu" aria-expanded="false" aria-label="계정 메뉴: ' + esc(cfg.user.name) + '"><img src="' + cfg.user.img + '" alt=""><span style="min-width:0"><span class="nm">' + esc(cfg.user.name) + '</span><span class="em">' + esc(cfg.user.email) + '</span></span>' + App.icon('chevUp') + '</button>';
    return '<div class="app">' +
      '<aside class="sidebar" aria-label="주 메뉴"><div class="sb-head">' + sw + '</div><nav class="sb-body">' + navHtml() + '</nav><div class="sb-foot">' + acct + '</div></aside>' +
      '<header class="topbar"><button type="button" class="btn plain icon" data-testid="mobile-menu-button" aria-label="메뉴 열기">' + App.icon('menu') + '</button><button type="button" class="btn plain icon avatar-btn" data-act="acct-m" aria-haspopup="menu" aria-expanded="false" aria-label="계정 메뉴: ' + esc(cfg.user.name) + '"><img src="' + cfg.user.img + '" alt=""></button></header>' +
      '<main class="content"><div class="panel" data-testid="panel"><div class="page" id="page"></div><footer class="foot">' + cfg.footer + '</footer></div></main></div>';
  };
  App.bindShell = function (cfg) {
    var sw = App.$('[data-testid=workspace-switcher]');
    if (sw) sw.addEventListener('click', function () { App.openMenu(sw, cfg.switcher); });
    var ac = App.$('[data-act=acct]');
    ac.addEventListener('click', function () { App.openMenu(ac, cfg.acctItems, 'up'); });
    var acm = App.$('[data-act=acct-m]');
    acm.addEventListener('click', function () { App.openMenu(acm, cfg.acctItems, 'right'); });
    App.$('[data-testid=mobile-menu-button]').addEventListener('click', function () { App.openMobileNav(cfg); });
  };
  App.openMobileNav = function (cfg) {
    var side = App.$('.sidebar');
    var d = document.createElement('div');
    d.className = 'mnav';
    d.innerHTML = '<div class="scrim"></div><div class="mpanel" role="dialog" aria-modal="true" aria-label="메뉴"><div class="mp-head"><button type="button" class="btn plain icon" data-act="mclose" aria-label="메뉴 닫기" style="margin-left:-12px">' + App.icon('x') + '</button><div class="mt8" id="msw"></div></div><nav class="mp-body">' + App.$('.sb-body', side).innerHTML + '</nav></div>';
    document.body.appendChild(d);
    var swc = App.$('[data-testid=workspace-switcher]', side).cloneNode(true);
    swc.removeAttribute('data-testid'); swc.setAttribute('data-act', 'msw');
    App.$('#msw', d).appendChild(swc);
    swc.addEventListener('click', function () { App.openMenu(swc, cfg.switcher); });
    function close() { d.remove(); App.updateReset(); App.$('[data-testid=mobile-menu-button]').focus(); }
    App.$('.scrim', d).addEventListener('click', close);
    App.$('[data-act=mclose]', d).addEventListener('click', close);
    App.$$('a', d).forEach(function (a) { a.addEventListener('click', function () { setTimeout(close, 0); }); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    App.updateReset();
    setTimeout(function () { App.$('[data-act=mclose]', d).focus(); }, 0);
  };
  App.setCurrent = function (key) {
    App.$$('.sidebar [data-nav]').forEach(function (a) { if (a.getAttribute('data-nav') === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  };

  /* ---------------- 라우터 ---------------- */
  App.routes = [];
  App.route = function (re, fn) { App.routes.push([re, fn]); };
  App.go = function (h) { if (location.hash === h) App.render(); else location.hash = h; };
  App.render = function () {
    var h = location.hash.replace(/^#/, '') || '/';
    App.closeMenus(); App.closeModal(); App.closeDrawer();
    clearInterval(App._timer);
    for (var i = 0; i < App.routes.length; i++) {
      var m = h.match(App.routes[i][0]);
      if (m) { var same = App._lastHash === h, y = window.scrollY; App._lastHash = h; App.routes[i][1].apply(null, m.slice(1)); window.scrollTo(0, same ? y : 0); setTimeout(App.updateReset, 30); return; }
    }
    App.go('#/');
  };
  App.start = function () {
    window.addEventListener('hashchange', App.render);
    App.render();
    if (window.DemoKit && DemoKit.reset) {
      DemoKit.reset({ onReset: function () { localStorage.removeItem(KEY); location.hash = App.homeHash || '#/'; location.reload(); } });
      setTimeout(App.updateReset, 50);
    } else {
      document.addEventListener('DOMContentLoaded', function () {
        DemoKit.reset({ onReset: function () { localStorage.removeItem(KEY); location.hash = App.homeHash || '#/'; location.reload(); } });
        setTimeout(App.updateReset, 50);
      });
    }
  };

  /* 화면 그리기: 로그인 화면이면 인증 틀, 아니면 앱 틀 */
  App.mountApp = function (cfg) {
    var root = document.getElementById('root');
    if (!App.$('.app', root)) { root.innerHTML = App.shell(cfg); App.bindShell(cfg); }
  };
  App.page = function (cfg, key, title, html, after) {
    App.mountApp(cfg);
    App.setCurrent(key);
    var pg = App.$('#page');
    pg.className = 'page' + (cfg._narrow ? ' narrow' : '');
    cfg._narrow = false;
    pg.innerHTML = html;
    document.title = title + ' · ' + cfg.docTitle;
    if (after) after(pg);
  };

  /* ---------------- 인증 화면 (로그인·가입·비밀번호 재설정·인증 안내) ---------------- */
  App.authPage = function (kind, opts) {
    var root = document.getElementById('root');
    var logo = '<div class="auth-logo">' + App.brandMark() + '<span>담아올림</span></div>';
    var f, title;
    function fld(id, label, type, ac, val) { return '<div class="field"><label class="label" for="' + id + '">' + label + '</label><input class="inp" id="' + id + '" name="' + id + '" type="' + type + '" autocomplete="' + ac + '"' + (val ? ' value="' + esc(val) + '"' : '') + ' aria-describedby="' + id + '-err"><div class="err-text" id="' + id + '-err" aria-live="polite"></div></div>'; }
    if (kind === 'login') {
      title = '로그인';
      f = logo + '<h1>담아올림 계정으로 로그인</h1>' + fld('email', '이메일', 'email', 'username') + fld('password', '비밀번호', 'password', 'current-password') +
        '<div class="auth-row">' + App.check({ label: '로그인 상태 유지', checked: true }) + '<a class="tlink" href="#/forgot">비밀번호를 잊으셨나요?</a></div>' +
        App.btn('로그인', { variant: 'primary', type: 'submit', cls: 'block', testid: 'auth-submit' }) +
        '<div class="social">' + App.btn('카카오로 계속', { variant: 'outline', cls: 'block', act: 'social-kakao', testid: 'social-kakao' }) + App.btn('네이버로 계속', { variant: 'outline', cls: 'block', act: 'social-naver', testid: 'social-naver' }) + '</div>' +
        '<p class="muted">계정이 없으신가요? <a class="tlink" style="color:var(--fg)" href="#/register">회원가입</a></p>';
    } else if (kind === 'register') {
      title = '회원가입';
      f = logo + '<h1>14일 무료 체험으로 시작하기</h1>' + fld('email', '이메일', 'email', 'email') + fld('name', '이름 또는 상호', 'text', 'name') + fld('password', '비밀번호(8자 이상)', 'password', 'new-password') +
        '<div>' + App.check({ label: '이용약관과 개인정보 처리방침에 동의합니다', attrs: ' id="agree"' }) + '<div class="err-text" id="agree-err"></div></div>' +
        App.btn('가입하고 인증 메일 받기', { variant: 'primary', type: 'submit', cls: 'block', testid: 'auth-submit' }) +
        '<p class="muted">이미 계정이 있으신가요? <a class="tlink" style="color:var(--fg)" href="#/login">로그인</a></p>';
    } else if (kind === 'forgot') {
      title = '비밀번호 재설정';
      f = logo + '<div><h1>비밀번호 재설정</h1><p class="muted mt8">가입한 이메일을 입력하면 재설정 링크를 보내 드립니다.</p></div>' + fld('email', '이메일', 'email', 'username') +
        '<div id="sent" aria-live="polite"></div>' +
        App.btn('재설정 메일 보내기', { variant: 'primary', type: 'submit', cls: 'block', testid: 'auth-submit' }) +
        '<p class="muted">계정이 없으신가요? <a class="tlink" style="color:var(--fg)" href="#/register">회원가입</a></p>';
    } else {
      title = '이메일 인증';
      var em = (App.db.pendingEmail || 'seoyun.shop@example.com');
      f = logo + '<div><h1>인증 메일을 보냈습니다</h1><p class="muted mt8"><b style="color:var(--fg)">' + esc(em) + '</b>로 보낸 메일의 링크를 누르면 가입이 끝납니다. 링크는 24시간 동안 유효합니다.</p></div>' +
        '<div id="sent" aria-live="polite"></div>' +
        App.btn('인증 완료(메일 링크 열기)', { variant: 'primary', type: 'submit', cls: 'block', testid: 'auth-submit' }) +
        App.btn('인증 메일 다시 보내기', { variant: 'outline', cls: 'block', act: 'resend' }) +
        '<p class="muted">다른 이메일로 가입하려면 <a class="tlink" style="color:var(--fg)" href="#/register">회원가입</a></p>';
    }
    root.innerHTML = '<div class="auth"><main class="panel" data-testid="panel"><form class="auth-form" data-testid="auth-form" novalidate>' + f + '</form></main></div>';
    document.title = title + ' · 담아올림';
    var form = App.$('.auth-form');
    function setErr(id, msg) { var i = App.$('#' + id); var e = App.$('#' + id + '-err'); if (e) e.textContent = msg || ''; if (i && i.classList.contains('inp')) i.setAttribute('aria-invalid', msg ? 'true' : 'false'); return !msg; }
    App.$$('.inp', form).forEach(function (i) { i.addEventListener('input', function () { setErr(i.id, ''); }); });
    var ag = App.$('#agree'); if (ag) ag.addEventListener('change', function () { App.$('#agree-err').textContent = ''; });
    function okEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
    App.$$('[data-act^=social]', form).forEach(function (b) { b.addEventListener('click', function () { opts.onLogin(b.getAttribute('data-act') === 'social-kakao' ? '카카오' : '네이버'); }); });
    var rs = App.$('[data-act=resend]', form);
    if (rs) rs.addEventListener('click', function () { App.$('#sent').innerHTML = '<div class="auth-done">인증 메일을 다시 보냈습니다(' + App.now().slice(11) + ').</div>'; });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (kind === 'verify') { opts.onLogin('인증'); return; }
      var em = App.$('#email').value.trim(), ok = true;
      if (!em) ok = setErr('email', '이메일을 입력해 주세요.') && ok;
      else if (!okEmail(em)) ok = setErr('email', '이메일 형식이 아닙니다. 예: name@example.com') && ok;
      if (kind === 'login') { if (!App.$('#password').value) ok = setErr('password', '비밀번호를 입력해 주세요.') && ok; }
      if (kind === 'register') {
        if (!App.$('#name').value.trim()) ok = setErr('name', '이름 또는 상호를 입력해 주세요.') && ok;
        if (App.$('#password').value.length < 8) ok = setErr('password', '비밀번호는 8자 이상이어야 합니다.') && ok;
        if (!App.$('#agree').checked) { App.$('#agree-err').textContent = '약관에 동의해야 가입할 수 있습니다.'; ok = false; }
      }
      if (!ok) { var bad = App.$('[aria-invalid=true]', form); if (bad) bad.focus(); return; }
      if (kind === 'login') opts.onLogin('이메일');
      if (kind === 'register') { App.db.pendingEmail = em; App.save(); App.go('#/verify'); }
      if (kind === 'forgot') App.$('#sent').innerHTML = '<div class="auth-done"><b>' + esc(em) + '</b>로 재설정 메일을 보냈습니다. 메일이 오지 않으면 스팸함을 확인해 주세요.</div>';
    });
    setTimeout(App.updateReset, 30);
  };
})();
