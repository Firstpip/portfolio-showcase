/* 새김라이브 — 공통 셸(사이드바·위 바·서랍·바닥글), 아이콘, 라우터, 대화상자·메뉴·알림, 복사·내려받기 */
(function (root) {
  'use strict';
  var D = root.Demo;

  /* ---------- 아이콘(선 20px, 한 세트) ---------- */
  var I = {
    home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
    live: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10.5 5-3v9l-5-3"/>',
    replay: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/><path d="m10.5 9 4.5 3-4.5 3z"/>',
    studio: '<circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4M8.8 8.8a4.5 4.5 0 0 0 0 6.4M15.2 8.8a4.5 4.5 0 0 1 0 6.4"/>',
    film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
    chart: '<path d="M4 20h16"/><path d="M7 16v-5M12 16V6M17 16v-8"/>',
    code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/><circle cx="12" cy="12" r="6.5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.8-.9 1.4v.8"/><path d="M12 17h.01"/>',
    swap: '<path d="M7 7h13l-3-3M17 17H4l3 3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    chevD: '<path d="m7 10 5 5 5-5"/>', chevU: '<path d="m7 14 5-5 5 5"/>', chevL: '<path d="m14 7-5 5 5 5"/>', chevR: '<path d="m10 7 5 5-5 5"/>',
    updown: '<path d="m8 9 4-4 4 4M8 15l4 4 4-4"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    dots: '<circle cx="12" cy="5.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="18.5" r="1.3" fill="currentColor"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v4h-4"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.6A9.5 9.5 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.9 3.6M6.3 6.8C3.9 8.4 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    cam: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10.5 5-3v9l-5-3"/>',
    camOff: '<path d="M3 3l18 18"/><path d="M16 12.5V16M16 10.5l5-3v9M12 6h2a2 2 0 0 1 2 2M5 6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h9"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    micOff: '<path d="M3 3l18 18"/><path d="M15 10V6a3 3 0 0 0-5.8-1M9 9v2a3 3 0 0 0 4.6 2.5M18.5 11a6.5 6.5 0 0 1-1 3.4M5.5 11a6.5 6.5 0 0 0 10 5.5M12 17.5V21"/>',
    screen: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    pin: '<path d="M9 4h6l-1 5 3 3H7l3-3z"/><path d="M12 12v8"/>',
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4 19h16"/>',
    play: '<path d="M7 5v14l12-7z" fill="currentColor"/>',
    pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
    vol: '<path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
    mute: '<path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
    full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    logout: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 16l-4-4 4-4M6 12h10"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    menu: '<path d="M4 8h16M4 16h16"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    disk: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 14h.01M11 14h6"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    signal: '<path d="M5 18v-3M9.5 18v-6M14 18V9M18.5 18V6"/>',
    back10: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/>',
    fwd10: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v4h-4"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>',
    send: '<path d="M4 12 20 4l-4 16-4-7z"/><path d="m12 13 8-9"/>',
    image: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/>'
  };
  /* 사이드바·계정 메뉴용 채운 아이콘(원본처럼 면을 채움, 20px 격자에 직접 그린 한 세트) */
  var S = {
    home: '<path d="M9.2 2.4a1.15 1.15 0 0 1 1.6 0l6.9 6.8c.6.6.2 1.6-.6 1.6H16v5.7a1 1 0 0 1-1 1h-2.8v-4.2a1 1 0 0 0-1-1H8.8a1 1 0 0 0-1 1v4.2H5a1 1 0 0 1-1-1v-5.7H2.9c-.8 0-1.2-1-.6-1.6z"/>',
    live: '<rect x="1.5" y="4.5" width="11.5" height="11" rx="2"/><path d="m14.5 8.4 2.9-1.9a.7.7 0 0 1 1.1.6v5.8a.7.7 0 0 1-1.1.6l-2.9-1.9z"/>',
    film: '<path fill-rule="evenodd" d="M4 3h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM3.7 5v2.2h2V5zm0 3.9v2.2h2V8.9zm0 3.9V15h2v-2.2zM14.3 5v2.2h2V5zm0 3.9v2.2h2V8.9zm0 3.9V15h2v-2.2z"/>',
    chart: '<rect x="2.5" y="10.5" width="4" height="7" rx="1"/><rect x="8" y="2.5" width="4" height="15" rx="1"/><rect x="13.5" y="6.5" width="4" height="11" rx="1"/>',
    code: '<path fill-rule="evenodd" d="M4 3h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm3.8 3.7L4.5 10l3.3 3.3 1.2-1.2L6.9 10 9 7.9zm4.4 0L11 7.9l2.1 2.1-2.1 2.1 1.2 1.2 3.3-3.3z"/>',
    cog: '<path fill-rule="evenodd" d="M8.2 4.17L8.61 1.92L11.39 1.92L11.8 4.17L12.85 4.6L14.73 3.3L16.7 5.27L15.4 7.15L15.83 8.2L18.08 8.61L18.08 11.39L15.83 11.8L15.4 12.85L16.7 14.73L14.73 16.7L12.85 15.4L11.8 15.83L11.39 18.08L8.61 18.08L8.2 15.83L7.15 15.4L5.27 16.7L3.3 14.73L4.6 12.85L4.17 11.8L1.92 11.39L1.92 8.61L4.17 8.2L4.6 7.15L3.3 5.27L5.27 3.3L7.15 4.6ZM10 7.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Z"/>',
    help: '<path fill-rule="evenodd" d="M10 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm0 3.3a3 3 0 0 0-3 2.9h1.7A1.35 1.35 0 1 1 10.7 9.4c-.9.5-1.55 1.15-1.55 2.1v.4h1.7v-.3c0-.3.2-.5.7-.8A2.95 2.95 0 0 0 10 5.3zM9.1 13v1.75h1.8V13z"/>',
    swap: '<path d="M12.3 3.5c0-.7.8-1 1.3-.6l3.9 3.3c.4.3.4.9 0 1.2l-3.9 3.3c-.5.4-1.3.1-1.3-.6V7.9H3.5a1.1 1.1 0 0 1 0-2.2h8.8zM7.7 9.9c0-.7-.8-1-1.3-.6l-3.9 3.3c-.4.3-.4.9 0 1.2l3.9 3.3c.5.4 1.3.1 1.3-.6v-2.2h8.8a1.1 1.1 0 0 0 0-2.2H7.7z"/>',
    replay: '<rect x="5" y="2.5" width="10" height="1.6" rx=".8"/><path fill-rule="evenodd" d="M4 5.5h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zm4.3 3.3v5.4l4.5-2.7z"/>',
    studio: '<rect x="6.8" y="1.8" width="6.4" height="10.4" rx="3.2"/><path d="M4.2 8.4a.9.9 0 0 1 .9.9 4.9 4.9 0 0 0 9.8 0 .9.9 0 0 1 1.8 0 6.7 6.7 0 0 1-5.8 6.6v.8h1.7a.9.9 0 0 1 0 1.8H7.4a.9.9 0 0 1 0-1.8h1.7v-.8a6.7 6.7 0 0 1-5.8-6.6.9.9 0 0 1 .9-.9z"/>',
    user: '<circle cx="10" cy="6" r="3.8"/><path d="M10 11.2c4 0 7 2.3 7 5.3 0 .7-.5 1-1.1 1H4.1c-.6 0-1.1-.3-1.1-1 0-3 3-5.3 7-5.3z"/>',
    logout: '<path d="M4.5 2.5h5a2 2 0 0 1 2 2v2.7H9a2.8 2.8 0 0 0 0 5.6h2.5v2.7a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2z"/><path d="M14 6.5c0-.7.8-1 1.3-.6l3.3 3.5c.3.3.3.9 0 1.2l-3.3 3.5c-.5.4-1.3.1-1.3-.6v-2.4H9a1.1 1.1 0 0 1 0-2.2h5z"/>'
  };
  function solid(name) { return '<svg class="ico solid" viewBox="0 0 20 20" aria-hidden="true">' + (S[name] || '') + '</svg>'; }
  function icon(name, cls) { return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (I[name] || '') + '</svg>'; }
  var LOGO = '<svg class="logo" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#09090b"/><path d="M10 8v8l6.5-4z" fill="#fff"/></svg>';
  var CHECK_SVG = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }

  /* ---------- 배지 ---------- */
  function statusBadge(st, tid) {
    var cls = st === 'live' ? 'b-pink' : 'b-zinc';
    return '<span class="badge ' + cls + '"' + (tid === false ? '' : ' data-testid="status-badge"') + '>' + (st === 'live' ? '<span class="dot"></span>' : '') + D.STATUS[st] + '</span>';
  }
  function visBadge(v) { return '<span class="badge ' + D.VIS_CLS[v] + '">' + (v === 'private' ? icon('lock', 's16') : '') + D.VIS[v] + '</span>'; }
  function thumb(img, cls, tid) {
    var t = tid ? ' data-testid="' + tid + '"' : '';
    if (!img) return '<div class="' + (cls || 'thumb') + ' ph-img"' + t + ' role="img" aria-label="채널 기본 표지">' + LOGO + '</div>';
    return '<img class="' + (cls || 'thumb') + '"' + t + ' src="' + D.img(img) + '" alt="" loading="lazy">';
  }

  /* 메타 줄: 항목 안에서는 줄이 끊기지 않고, 줄이 바뀌면 구분점이 줄 앞에 남지 않는다 */
  function metas(cls, items, sep) { return '<div class="' + cls + ' mi"' + (sep ? ' data-sep="' + sep + '"' : '') + '>' + items.filter(Boolean).map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>'; }
  function who(host) { return '강사 ' + esc(host); }
  function avatar(u, cls) { return u.img ? '<img class="avatar ' + (cls || '') + '" src="' + D.img(u.img) + '" alt="">' : '<span class="avatar init ' + (cls || '') + '" aria-hidden="true">' + esc(u.name.slice(0, 1)) + '</span>'; }

  /* ---------- 대화상자 ---------- */
  var lastFocus = null;
  function dialog(opts) {
    closeMenus();
    lastFocus = document.activeElement;
    var wrap = document.createElement('div');
    wrap.className = 'dlg'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-labelledby', 'dlg-t');
    var acts = (opts.actions || [{ label: '닫기', kind: 'primary', value: 'close' }]).map(function (a, i) {
      return '<button type="button" class="btn ' + (a.kind === 'primary' ? 'btn-primary' : a.kind === 'outline' ? 'btn-outline' : 'btn-plain') + (a.danger ? ' danger' : '') + '" data-act="' + i + '">' + esc(a.label) + '</button>';
    }).join('');
    wrap.innerHTML = '<div class="dlg-bg" data-close></div><div class="dlg-box"><h2 class="dlg-title" id="dlg-t">' + esc(opts.title) + '</h2>' +
      (opts.desc ? '<p class="text dlg-desc">' + opts.desc + '</p>' : '') + (opts.body ? '<div class="dlg-body">' + opts.body + '</div>' : '') +
      '<div class="dlg-actions">' + acts + '</div></div>';
    document.body.appendChild(wrap);
    requestAnimationFrame(function () { wrap.classList.add('shown'); });
    function close(v) {
      document.removeEventListener('keydown', onKey);
      wrap.remove();
      if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
      if (opts.onClose) opts.onClose(v);
    }
    function onKey(e) { if (e.key === 'Escape') close('cancel'); }
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-close')) return close('cancel');
      var b = e.target.closest('[data-act]'); if (!b) return;
      var a = opts.actions ? opts.actions[Number(b.getAttribute('data-act'))] : { value: 'close' };
      if (a.onClick && a.onClick(wrap) === false) return;
      close(a.value);
    });
    if (opts.mount) opts.mount(wrap);
    var f = $('[autofocus]', wrap) || $('.dlg-actions .btn:last-child', wrap); if (f) f.focus();
    return wrap;
  }
  function confirmDlg(title, desc, okLabel, onOk, danger) {
    return dialog({ title: title, desc: desc, actions: [{ label: '취소', kind: 'plain', value: 'cancel' }, { label: okLabel, kind: 'primary', value: 'ok', onClick: function () { onOk(); } }] });
  }

  /* ---------- 메뉴(드롭다운) ---------- */
  var openMenu = null;
  function closeMenus() {
    if (openMenu) { var m = openMenu; openMenu = null; m.el.remove(); m.btn.setAttribute('aria-expanded', 'false'); }
  }
  function menu(btn, html, place, onPick) {
    if (openMenu && openMenu.btn === btn) { closeMenus(); return; }
    closeMenus();
    var el = document.createElement('div'); el.className = 'menu'; el.setAttribute('role', 'menu'); el.innerHTML = html;
    document.body.appendChild(el);
    var r = btn.getBoundingClientRect(), mw = Math.max(el.offsetWidth, place === 'above-full' ? r.width : 0);
    if (place === 'above-full') el.style.width = r.width + 'px';
    var left = place === 'right' ? r.right - mw : r.left;
    left = Math.max(8, Math.min(left, innerWidth - mw - 8));
    var top = (place === 'above' || place === 'above-full') ? r.top - el.offsetHeight - 8 : r.bottom + 8;
    if (top + el.offsetHeight > innerHeight - 8) top = Math.max(8, r.top - el.offsetHeight - 8);
    el.style.left = left + 'px'; el.style.top = top + 'px';
    btn.setAttribute('aria-expanded', 'true');
    openMenu = { el: el, btn: btn };
    requestAnimationFrame(function () { el.classList.add('shown'); });
    var first = $('.menu-item', el); if (first) first.focus();
    el.addEventListener('click', function (e) {
      var it = e.target.closest('.menu-item'); if (!it) return;
      var v = it.getAttribute('data-v');
      if (it.tagName === 'A') { closeMenus(); return; }
      closeMenus(); btn.focus();
      if (onPick) onPick(v);
    });
    el.addEventListener('keydown', function (e) {
      var items = $$('.menu-item', el), i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      if (e.key === 'Escape') { closeMenus(); btn.focus(); }
    });
  }
  document.addEventListener('click', function (e) {
    if (openMenu && !openMenu.el.contains(e.target) && !openMenu.btn.contains(e.target)) closeMenus();
  });
  window.addEventListener('resize', closeMenus);

  /* ---------- 알림 ---------- */
  var toastTimer = null, toastEl = null;
  function toast(msg, action) {
    if (toastEl) toastEl.remove();
    clearTimeout(toastTimer);
    var el = document.createElement('div'); el.className = 'toast' + (action ? '' : ' solo'); el.setAttribute('role', 'status');
    el.innerHTML = '<span>' + esc(msg) + '</span>' + (action ? '<button type="button">' + esc(action.label) + '</button>' : '');
    document.body.appendChild(el); toastEl = el;
    requestAnimationFrame(function () { el.classList.add('shown'); });
    if (action) $('button', el).addEventListener('click', function () { action.onClick(); el.remove(); });
    toastTimer = setTimeout(function () { el.remove(); if (toastEl === el) toastEl = null; }, action ? 5000 : 3000);
  }

  /* ---------- 복사·내려받기 ---------- */
  function copyText(text, btn) {
    function done() {
      if (!btn) return;
      var lbl = btn.querySelector('.lbl') || btn;
      var prev = btn.getAttribute('data-label') || lbl.textContent;
      btn.setAttribute('data-label', prev);
      lbl.textContent = '복사됨';
      clearTimeout(btn._t); btn._t = setTimeout(function () { lbl.textContent = prev; }, 2000);
    }
    try {
      if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).then(done, fallback); return; }
    } catch (e) { /* 아래로 */ }
    fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) { /* 무시 */ }
      ta.remove(); done();
    }
  }
  function download(name, text) {
    var blob = new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  /* 채팅 CSV는 세 화면(방송 상세·녹화본 상세·다시보기 재생)이 모두 이 함수로 만든다 */
  var CSV_COLS = ['시각', '닉네임', '메시지', '가림 여부'];
  function chatCsv(bcId, name) {
    var ms = D.chat(bcId).messages;
    var rows = [CSV_COLS].concat(ms.map(function (m) { return [m.t, m.name, m.text, m.masked ? '가림' : '']; }));
    download('채팅기록_' + (name || bcId) + '.csv', rows.map(function (r) { return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n'));
    toast('채팅 기록 ' + D.fmt.num(ms.length) + '건을 CSV로 내려받았습니다');
    return ms.length;
  }

  /* ---------- 셸 ---------- */
  function sidebar(cfg) {
    var nav = cfg.nav.map(function (n) {
      return '<a class="sb-item" href="' + n.href + '" data-testid="nav-' + n.id + '"' + (cfg.current === n.id ? ' aria-current="page"' : '') + '>' + solid(n.icon) + '<span class="lbl">' + n.label + '</span></a>';
    }).join('');
    var up = cfg.upcoming.map(function (u) { return '<a class="sb-item" href="' + u.href + '"><span class="lbl">' + esc(u.title) + '</span></a>'; }).join('');
    var bottom = cfg.bottom.map(function (n) {
      return n.href ? '<a class="sb-item" href="' + n.href + '"' + (n.tid ? ' data-testid="' + n.tid + '"' : '') + '>' + solid(n.icon) + '<span class="lbl">' + n.label + '</span></a>'
        : '<button type="button" class="sb-item" data-action="' + n.action + '">' + solid(n.icon) + '<span class="lbl">' + n.label + '</span></button>';
    }).join('');
    var user = cfg.user
      ? '<button type="button" class="sb-item sb-user" data-action="account" aria-haspopup="menu" aria-expanded="false">' + avatar(cfg.user) + '<span class="who"><b>' + esc(cfg.user.name) + '</b><small>' + esc(cfg.user.email) + '</small></span>' + icon('chevU') + '</button>'
      : '<a class="sb-item" href="#/login">' + solid('user') + '<span class="lbl">로그인</span></a>';
    return '<nav class="sidebar" aria-label="주 메뉴"><div class="sb-head">' + cfg.head + '</div><div class="sb-body">' +
      '<div class="sb-sec">' + nav + '</div>' +
      (up ? '<div class="sb-sec"><h3 class="sb-heading">예정 방송</h3>' + up + '</div>' : '') +
      '<div class="sb-spacer"></div><div class="sb-sec">' + bottom + '</div></div><div class="sb-foot">' + user + '</div></nav>';
  }
  function layout(cfg, content) {
    var sb = sidebar(cfg);
    var nb = '<header class="navbar"><button type="button" class="icon-btn" data-action="drawer" aria-label="메뉴 열기">' + icon('menu') + '</button>' +
      (cfg.user ? '<button type="button" class="icon-btn" data-action="account" aria-haspopup="menu" aria-expanded="false" aria-label="계정 메뉴">' + avatar(cfg.user, 's32') + '</button>'
        : '<a class="btn btn-outline" href="#/login">로그인</a>') + '</header>';
    var foot = '<footer class="foot" id="foot"><span>새김라이브</span><span aria-hidden="true">·</span><span>시연용 프로토타입</span><span aria-hidden="true">·</span><span>샘플 데이터</span><span aria-hidden="true">·</span>' + cfg.footLink + '</footer>';
    return sb + '<div class="main">' + nb + '<main class="panel" data-testid="content-panel"><div class="wrap">' + content + '</div>' + foot + '</main></div>' +
      '<div class="drawer" id="drawer" aria-hidden="true"><div class="drawer-bg" data-close></div><div class="drawer-panel" role="dialog" aria-modal="true" aria-label="메뉴"><div class="drawer-top"><button type="button" class="icon-btn" data-close aria-label="메뉴 닫기">' + icon('x') + '</button></div>' + sb.replace(/ data-testid="(nav-[a-z]+|link-user-page)"/g, '') + '</div></div>';
  }
  function openDrawer() {
    var d = $('#drawer'); if (!d) return;
    lastFocus = document.activeElement;
    d.classList.add('open'); d.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(function () { d.classList.add('shown'); });
    var f = $('[data-close].icon-btn', d); if (f) f.focus();
  }
  function closeDrawer() {
    var d = $('#drawer'); if (!d || !d.classList.contains('open')) return;
    d.classList.remove('open', 'shown'); d.setAttribute('aria-hidden', 'true');
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('#drawer [data-close]')) { closeDrawer(); return; }
    if (e.target.closest('#drawer a')) closeDrawer();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });

  /* 바닥글이 보일 때만 초기화 버튼을 보인다(구역 단위 — 목록 조작 요소와 겹치지 않게) */
  var footObs = null;
  function watchFoot() {
    if (footObs) footObs.disconnect();
    var f = $('#foot'); document.body.classList.remove('foot-in');
    if (!f || !('IntersectionObserver' in window)) { document.body.classList.add('foot-in'); return; }
    footObs = new IntersectionObserver(function (es) { document.body.classList.toggle('foot-in', es[0].isIntersecting && es[0].intersectionRatio > 0.99); }, { threshold: [0, 1] });
    footObs.observe(f);
  }

  /* ---------- 라우터 ---------- */
  var timers = [];
  function every(ms, fn) { timers.push(setInterval(fn, ms)); }
  function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(function (t) { clearInterval(t); clearTimeout(t); }); timers = []; }
  function router(routes, notFound, key) {
    function run() {
      clearTimers(); closeMenus(); closeDrawer();
      var raw = location.hash.replace(/^#/, '') || '/';
      var qi = raw.indexOf('?'), path = qi >= 0 ? raw.slice(0, qi) : raw, query = {};
      if (qi >= 0) raw.slice(qi + 1).split('&').forEach(function (p) { var kv = p.split('='); query[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); });
      if (path !== '/login') { try { sessionStorage.setItem(D.P + 'return.' + key, location.hash || '#/'); } catch (e) { /* 무시 */ } }
      for (var i = 0; i < routes.length; i++) {
        var m = routes[i][0].exec(path);
        if (m) { routes[i][1](m.slice(1), query); after(); return; }
      }
      notFound(); after();
    }
    function after() {
      window.scrollTo(0, 0);
      watchFoot();
      var h = $('[data-testid=page-title]'); document.title = (h ? h.textContent + ' · ' : '') + '새김라이브';
    }
    window.addEventListener('hashchange', run);
    run();
    return run;
  }

  root.UI = {
    icon: icon, solid: solid, avatar: avatar, metas: metas, who: who, LOGO: LOGO, CHECK_SVG: CHECK_SVG, esc: esc, $: $, $$: $$,
    statusBadge: statusBadge, visBadge: visBadge, thumb: thumb,
    dialog: dialog, confirmDlg: confirmDlg, menu: menu, closeMenus: closeMenus, toast: toast,
    copyText: copyText, download: download, chatCsv: chatCsv, CSV_TEXT: 'CSV(' + CSV_COLS.join('·') + ')',
    layout: layout, openDrawer: openDrawer, closeDrawer: closeDrawer, router: router, every: every, later: later,
    check: function (name, label, checked, extra) {
      return '<label class="check"><span class="ctl"><input type="checkbox" name="' + name + '"' + (checked ? ' checked' : '') + (extra || '') + '><span class="face">' + CHECK_SVG + '</span></span><span>' + label + '</span></label>';
    },
    radio: function (name, value, label, checked, hint) {
      return '<label class="check"><span class="ctl radio"><input type="radio" name="' + name + '" value="' + value + '"' + (checked ? ' checked' : '') + '><span class="face"></span></span><span>' + label + (hint ? '<span class="hint">' + hint + '</span>' : '') + '</span></label>';
    },
    helpDialog: function (tid) {
      var at = D.fmt.num(D.settings(tid).hlsAt);
      dialog({ title: '시청 방식과 지연 시간', desc: '시청 화면의 방송 제목 아래에 있는 ‘자동 · 저지연 · 안정(HLS)’ 단추로 바꿉니다.',
        body: '<ul class="helplist text"><li><b>자동</b> — 평소에는 저지연으로 보내고, 한 방송의 동시 시청이 ' + at + '명을 넘으면 안정(HLS) 방식을 함께 엽니다.</li><li><b>저지연</b> — 브라우저 간 직접 전송(WebRTC). 지연 약 1~2초로 채팅 질문에 바로 답할 수 있습니다.</li><li><b>안정(HLS)</b> — 영상 조각을 내려받아 재생합니다. 지연 약 6~10초이지만 시청자가 많거나 네트워크가 불안할 때 끊김이 적습니다.</li></ul>' });
    }
  };
})(window);
