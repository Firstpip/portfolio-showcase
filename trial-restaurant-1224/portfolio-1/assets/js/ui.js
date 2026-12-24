/* 오늘상 — 공통 화면 부품: 아이콘, 표기, 로그인 세션, 상단 띠·계정 메뉴·알림, 입력 창, 알림 글. */
(function (root) {
  'use strict';
  var D = root.Data;
  /* 선 아이콘 한 벌(24 격자, 선 1.75, 둥근 끝) */
  var P = {
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    chevR: '<path d="m9 6 6 6-6 6"/>', chevL: '<path d="m15 6-6 6 6 6"/>', chevD: '<path d="m6 9 6 6 6-6"/>', chevU: '<path d="m6 15 6-6 6 6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v4.5h-4.5"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    list: '<path d="M5 7h14M5 12h14M5 17h14"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    download: '<path d="M12 4v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 19h14"/>',
    user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
    users: '<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><path d="M15.5 6.2a3 3 0 0 1 0 5.6M17 14.6c2 .4 3.2 1.9 3.6 4.4"/>',
    store: '<path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5.5 12v8h13v-8M10 20v-4.5h4V20"/>',
    home: '<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5"/>',
    chart: '<path d="M5 20V10M10 20V5M15 20v-7M20 20v-11"/>',
    won: '<path d="M4 7l3 10 3-8 2 0 2 8 3-10"/><path d="M3.5 11h17M3.5 14h17"/>',
    receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    truck: '<path d="M3 6h11v10H3zM14 9h4l3 3.5V16h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    utensils: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 21V3c-2 1.5-3 4-3 7h3"/>',
    doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
    sign: '<path d="M7 3h7l4 4v6"/><path d="M14 3v4h4M7 3v18h6"/><path d="m15 20 1.5-4 4-4 2 2-4 4z"/>',
    sched: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M8 14h3M13 14h3M8 17h3"/>',
    leave: '<path d="M4 20h16"/><path d="M12 20V9"/><path d="M12 9c-4 0-7-2-7-5 4 0 7 2 7 5zM12 9c4 0 7-2 7-5-4 0-7 2-7 5z"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
    wallet: '<rect x="3.5" y="6" width="17" height="13" rx="2"/><path d="M3.5 10h17M16 14.5h1.5"/><path d="M6 6l9-3 1.5 3"/>',
    building: '<path d="M5 21V4h9v17M14 9h5v12"/><path d="M8 8h3M8 12h3M8 16h3M3 21h18"/>',
    logout: '<path d="M10 4H5v16h5"/><path d="M14 8l4 4-4 4M18 12H9"/>',
    alert: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.3"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.2"/>',
    noimg: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="m4 15 4-4 4 4 3-3 5 5"/><path d="M3 3l18 18"/>',
    trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/>',
    edit: '<path d="m5 19 1-4L16 5l3 3L9 18z"/><path d="M14 7l3 3"/>',
    phone: '<path d="M6 3.5h3l1.5 4.5-2 1.5a11 11 0 0 0 6 6l1.5-2 4.5 1.5v3A2 2 0 0 1 18.5 20 15 15 0 0 1 4 5.5a2 2 0 0 1 2-2z"/>',
    send: '<path d="M4 12 20 4l-4 16-4-6z"/><path d="m12 14 8-10"/>',
    arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>', arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    swap: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
    pin: '<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
    hourglass: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
    pause: '<path d="M9 6v12M15 6v12"/>',
    undo: '<path d="M9 7 4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12h-2" transform="translate(0 -6)"/>',
    bellRing: '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0M3 8a9 9 0 0 1 2.5-4.5M21 8a9 9 0 0 0-2.5-4.5"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    keypad: '<circle cx="7" cy="6" r="1.2"/><circle cx="12" cy="6" r="1.2"/><circle cx="17" cy="6" r="1.2"/><circle cx="7" cy="11" r="1.2"/><circle cx="12" cy="11" r="1.2"/><circle cx="17" cy="11" r="1.2"/><circle cx="7" cy="16" r="1.2"/><circle cx="12" cy="16" r="1.2"/><circle cx="17" cy="16" r="1.2"/><circle cx="12" cy="21" r="1.2"/>'
  };
  function icon(name, cls) {
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
  }

  /* 표기: 12,500원 · 2026.12.24 · 13:05 */
  function n(v) { return Math.round(v).toLocaleString('ko-KR'); }
  function won(v) { return n(v) + '원'; }
  // 막대 그래프 값 표기 — 화면 안 금액 표기를 '12,500원' 한 가지로 맞추려고 줄임 단위(만·백만)를 쓰지 않고, 가장 큰 막대에만 전체 금액을 적는다. 나머지는 마우스·보조기기용 제목으로.
  // 'A / B' 두 값 — 줄이 모자라면 '/' 앞에서만 나뉘게 각 값을 한 덩어리로
  function slash(a, b) { return '<span class="nw">' + a + '</span> <span class="nw">/ ' + b + '</span>'; }
  function barLabel(v, isTop) { return isTop && v ? won(v) : ''; }
  function signedWon(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + n(Math.abs(v)) + '원'; }
  function date(d) { var x = D.ymd(d); return x.y + '.' + String(x.m).padStart(2, '0') + '.' + String(x.d).padStart(2, '0'); }
  function md(d) { var x = D.ymd(d); return String(x.m).padStart(2, '0') + '.' + String(x.d).padStart(2, '0'); }
  function wd(d) { return D.WEEKDAY[D.dow(d)]; }
  function time(m) { if (m == null) return '—'; m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  function qty(q, unit) { var v = Math.round(q * 100) / 100; return (unit === '개' ? n(Math.round(q)) : v.toLocaleString('ko-KR', { maximumFractionDigits: 2 })) + unit; }
  function hours(h) { return (Math.round(h * 10) / 10).toLocaleString('ko-KR', { maximumFractionDigits: 1 }) + '시간'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function avatar(p, size) {
    size = size || 32;
    var cls = size === 32 ? '' : ' avatar-' + size;
    if (p && p.photo) return '<img class="avatar' + cls + '" src="assets/img/' + p.photo + '.webp" alt="" width="' + size + '" height="' + size + '">';
    return '<span class="avatar-letter' + cls + '" aria-hidden="true">' + esc((p && p.name || '?').slice(-2, -1) || (p && p.name || '?')[0]) + '</span>';
  }

  /* ---------- 조사: 받침에 맞춰 붙인다(을/를·이/가·은/는·과/와·으로/로) ---------- */
  function josa(word, pair) {
    word = String(word); var p = pair.split('/'); var c = word.charCodeAt(word.length - 1);
    var jong = -1;
    if (c >= 0xAC00 && c <= 0xD7A3) jong = (c - 0xAC00) % 28;
    else if (/[0-9]$/.test(word)) jong = { '0': 21, '1': 8, '3': 16, '6': 1, '7': 8, '8': 8 }[word.slice(-1)] || 0;
    else if (/[lmnLMN]$/.test(word)) jong = /[lL]$/.test(word) ? 8 : 4; else jong = 0;
    var has = jong > 0;
    if (pair === '으로/로') return word + (has && jong !== 8 ? '으로' : '로');
    return word + (has ? p[0] : p[1]);
  }

  /* ---------- 세션(페이지·기기별) ---------- */
  var SKEY = 'oneulsang.v1.session.';
  function session(page) {
    var raw = null; try { raw = localStorage.getItem(SKEY + page); } catch (e) { }
    var def = page === 'admin' ? { in: true, role: 'hq', org: 'ALL' } : { in: true };
    if (!raw) return def;
    try { return Object.assign(def, JSON.parse(raw)); } catch (e) { return def; }
  }
  function setSession(page, s) { try { localStorage.setItem(SKEY + page, JSON.stringify(s)); } catch (e) { } }
  function guard(page, file) {
    var s = session(page);
    if (!s.in) { location.replace('login.html?next=' + encodeURIComponent(file + location.hash)); return false; }
    return true;
  }
  function logout(page, file) {
    var s = session(page); s.in = false; setSession(page, s);
    location.href = 'login.html?next=' + encodeURIComponent(file + (location.hash || ''));
  }

  /* ---------- 알림 글 ---------- */
  var toastWrap = null;
  function toast(msg, ic) {
    if (!toastWrap) { toastWrap = document.createElement('div'); toastWrap.className = 'toast-wrap'; toastWrap.setAttribute('role', 'status'); toastWrap.setAttribute('aria-live', 'polite'); document.body.appendChild(toastWrap); }
    var t = document.createElement('div'); t.className = 'toast'; t.innerHTML = icon(ic || 'check') + '<span>' + esc(msg) + '</span>';
    toastWrap.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }
  function saveError() {
    if (document.getElementById('save-error')) return;
    var bar = document.createElement('div'); bar.className = 'alertbar'; bar.id = 'save-error';
    bar.innerHTML = icon('alert', 'ico-20') + '<span>저장하지 못했어요</span><button class="btn btn-white" type="button">다시 시도</button>';
    bar.querySelector('button').onclick = function () { bar.remove(); D.retrySave(); };
    var tb = document.querySelector('.topbar'); if (tb) tb.after(bar);
  }

  /* ---------- 입력 창 ---------- */
  var openModals = [];
  function modal(o) {
    var prev = document.activeElement;
    var scrim = document.createElement('div'); scrim.className = 'scrim';
    var id = 'm' + Math.random().toString(36).slice(2, 8);
    scrim.innerHTML = '<div class="modal ' + (o.size || '') + '" role="dialog" aria-modal="true" aria-labelledby="' + id + '">' +
      '<div class="modal-head"><h2 id="' + id + '">' + esc(o.title) + '</h2><button class="icon-btn" type="button" data-close aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' + (o.body || '') + '</div>' + (o.foot ? '<div class="modal-foot">' + o.foot + '</div>' : '') + '</div>';
    document.body.appendChild(scrim);
    var el = scrim.querySelector('.modal');
    var api = {
      el: el, close: function () { scrim.remove(); openModals.splice(openModals.indexOf(api), 1); document.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); if (o.onClose) o.onClose(); }
    };
    function onKey(e) {
      if (openModals[openModals.length - 1] !== api) return;
      if (e.key === 'Escape') { e.preventDefault(); api.close(); }
      if (e.key === 'Tab') {
        var f = el.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])');
        if (!f.length) return; var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey);
    scrim.addEventListener('click', function (e) { if (e.target === scrim || e.target.closest('[data-close]')) api.close(); });
    openModals.push(api);
    if (o.onMount) o.onMount(el, api);
    setTimeout(function () { var f = el.querySelector('[autofocus]') || el.querySelector('.modal-body input, .modal-body select, .modal-foot .btn-primary, .modal-foot .btn'); if (f) f.focus(); }, 30);
    return api;
  }
  function confirmBox(o) {
    return new Promise(function (resolve) {
      var done = false;
      var m = modal({
        title: o.title, body: '<p style="margin:0;color:var(--grey-700)">' + (o.body || '') + '</p>',
        foot: '<button class="btn" type="button" data-close>' + esc(o.cancel || '취소') + '</button><button class="btn ' + (o.danger ? 'btn-danger' : 'btn-primary') + '" type="button" data-ok ' + (o.okTestid ? 'data-testid="' + o.okTestid + '"' : '') + '>' + esc(o.ok || '확인') + '</button>',
        onClose: function () { if (!done) resolve(false); },
        onMount: function (el, api) { el.querySelector('[data-ok]').onclick = function () { done = true; api.close(); resolve(true); }; }
      });
    });
  }
  function fieldError(input, msg) {
    var f = input.closest('.field'); var e = f && f.querySelector('.err');
    if (msg) { input.classList.add('is-error'); input.setAttribute('aria-invalid', 'true'); if (e) e.innerHTML = icon('alert') + esc(msg); }
    else { input.classList.remove('is-error'); input.removeAttribute('aria-invalid'); if (e) e.innerHTML = ''; }
  }

  /* ---------- 떠 있는 패널 ---------- */
  var openPop = null;
  function closePop() { if (openPop) { openPop.el.remove(); openPop.btn.setAttribute('aria-expanded', 'false'); var b = openPop.btn; openPop = null; return b; } }
  function popover(btn, html, width) {
    if (openPop && openPop.btn === btn) { closePop(); btn.focus(); return null; }
    closePop();
    var el = document.createElement('div'); el.className = 'pop'; el.innerHTML = html;
    if (width) el.style.width = width + 'px';
    document.body.appendChild(el);
    var r = btn.getBoundingClientRect(); var w = el.offsetWidth;
    el.style.top = (r.bottom + 6) + 'px';
    el.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + 'px';
    btn.setAttribute('aria-expanded', 'true');
    openPop = { el: el, btn: btn };
    return el;
  }
  document.addEventListener('click', function (e) { if (openPop && !openPop.el.contains(e.target) && !openPop.btn.contains(e.target)) closePop(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openPop) { var b = closePop(); if (b) b.focus(); } });

  /* ---------- 상단 띠 ---------- */
  var PAGES = { pos: { file: 'index.html', name: '매장 POS', ic: 'receipt', tid: 'link-pos' }, kds: { file: 'kds.html', name: '주방 화면', ic: 'utensils', tid: 'link-kds' }, admin: { file: 'admin.html', name: '통합관리', ic: 'building', tid: 'link-admin' } };
  function clockText(short) {
    var m = D.nowMin(); var d = D.TODAY;
    return '<span class="tb-date">' + date(d) + ' (' + wd(d) + ') </span>' + time(m);
  }
  function topbar(o) {
    // o: page, store, screen, user{name, role, photo}, onMenu, notifs()
    var el = document.createElement('header'); el.className = 'topbar'; el.setAttribute('data-testid', 'topbar');
    el.innerHTML = '<div class="tb-left"><button class="tb-icon" type="button" data-tb="menu" aria-label="메뉴 열기">' + icon('menu') + '</button>' +
      '<a class="tb-brand" href="' + PAGES[o.page].file + '">오늘상</a><span class="tb-store">' + esc(o.store || '') + '</span></div>' +
      '<div class="tb-center" data-tb="screen"></div>' +
      '<div class="tb-right"><span class="tb-clock" data-tb="clock">' + clockText() + '</span>' +
      '<button class="tb-icon" type="button" data-tb="bell" aria-label="알림" aria-haspopup="true" aria-expanded="false">' + icon('bell') + '<span class="tb-dot" hidden></span></button>' +
      '<button class="tb-account" type="button" data-testid="account-menu" aria-haspopup="true" aria-expanded="false">' + avatar(o.user, 32) + '<span class="tb-name">' + esc(o.user.name) + '</span>' + icon('chevD') + '</button></div>';
    el.querySelector('[data-tb=menu]').onclick = function () { o.onMenu && o.onMenu(); };
    var acc = el.querySelector('[data-testid=account-menu]');
    acc.onclick = function () {
      var u = o.user;
      var links = Object.keys(PAGES).filter(function (k) { return k !== o.page; }).map(function (k) {
        return '<a href="' + PAGES[k].file + '" data-testid="' + PAGES[k].tid + '">' + icon(PAGES[k].ic) + PAGES[k].name + ' 열기</a>';
      }).join('');
      var html = '<div class="pop-head">' + avatar(u, 48) + '<div><b>' + esc(u.name) + '</b><span>' + esc(u.role) + '</span></div></div>' + (o.accountExtra ? o.accountExtra() : '') + links +
        '<div class="pop-sep"></div><button class="pop-item" type="button" data-testid="logout">' + icon('logout') + '로그아웃</button>' ;
      var p = popover(acc, html);
      if (!p) return;
      p.querySelector('[data-testid=logout]').onclick = function () { logout(o.page, PAGES[o.page].file); };
      if (o.onAccountMount) o.onAccountMount(p);
    };
    var bell = el.querySelector('[data-tb=bell]');
    bell.onclick = function () {
      var list = o.notifs ? o.notifs() : [];
      var html = '<div class="pop-title">알림</div>' + (list.length ? list.map(function (x) {
        return '<a class="notif ' + (x.warn ? 'is-warn' : '') + '" href="' + x.href + '" data-nid="' + x.id + '">' + icon(x.ic || 'info') + '<div><b>' + esc(x.title) + '</b><span>' + esc(x.sub || '') + '</span></div></a>';
      }).join('') : '<div class="empty" style="padding:24px">' + icon('bell') + '새 알림이 없어요</div>');
      var p = popover(bell, html, 340);
      if (!p) return;
      list.forEach(function (x) { D.act.readNotif ? null : null; });
      p.querySelectorAll('[data-nid]').forEach(function (a) { a.addEventListener('click', function () { closePop(); }); });
      var ch = D.ch(); var changed = false; list.forEach(function (x) { if (!ch.notifRead[x.id]) { ch.notifRead[x.id] = 1; changed = true; } });
      if (changed) { try { localStorage.setItem(D.KEY, JSON.stringify(ch)); } catch (e) { } refreshDot(); }
    };
    function refreshDot() {
      var list = o.notifs ? o.notifs() : []; var ch = D.ch();
      el.querySelector('.tb-dot').hidden = !list.some(function (x) { return !ch.notifRead[x.id]; });
    }
    el.setScreen = function (name, sub) { el.querySelector('[data-tb=screen]').innerHTML = esc(name) + (sub ? '<span class="tb-sub">' + esc(sub) + '</span>' : ''); };
    el.refresh = function () { el.querySelector('[data-tb=clock]').innerHTML = clockText(); refreshDot(); };
    setInterval(function () { el.querySelector('[data-tb=clock]').innerHTML = clockText(); }, 15000);
    setTimeout(refreshDot, 0);
    return el;
  }
  function drawer(o) {
    // o: title, items[{href, label, ic, on}], note
    var sc = document.createElement('div'); sc.className = 'drawer-scrim';
    var dr = document.createElement('nav'); dr.className = 'drawer'; dr.setAttribute('aria-label', o.title);
    dr.innerHTML = '<div class="drawer-head"><button class="tb-icon" type="button" data-close aria-label="메뉴 닫기">' + icon('x') + '</button><b>' + esc(o.title) + '</b></div>' +
      (o.html || '<div class="dnav">' + o.items.map(function (it) { return '<a href="' + it.href + '" class="' + (it.on ? 'is-on' : '') + '" ' + (it.on ? 'aria-current="page"' : '') + '>' + icon(it.ic) + esc(it.label) + '</a>'; }).join('') + '</div>') +
      (o.note ? '<div class="dnav"><div class="dnote">' + o.note + '</div></div>' : '');
    var prev = document.activeElement;
    function close() { sc.remove(); dr.remove(); document.removeEventListener('keydown', key); if (prev && prev.focus) prev.focus(); }
    function key(e) { if (e.key === 'Escape') close(); }
    sc.onclick = close; dr.querySelector('[data-close]').onclick = close;
    dr.addEventListener('click', function (e) { if (e.target.closest('a')) setTimeout(close, 0); });
    document.addEventListener('keydown', key);
    document.body.appendChild(sc); document.body.appendChild(dr);
    var f = dr.querySelector('a, button'); if (f) f.focus();
    return { el: dr, close: close };
  }
  function setupReset(page) {
    if (!root.DemoKit) return;
    root.DemoKit.reset({
      confirm: '처음 상태로 되돌릴까요? 바꾼 내용이 모두 지워져요.',
      onReset: function () {
        var ks = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('oneulsang.v1.') === 0) ks.push(k); }
        ks.forEach(function (k) { localStorage.removeItem(k); });
        location.hash = page === 'pos' ? '#/order' : page === 'kds' ? '#/active' : '#/home';
        location.reload();
      }
    });
  }
  function download(name, rows) {
    var csv = '\ufeff' + rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast(name + ' 파일을 내려받았어요', 'download');
  }
  function pager(total, page, per, onGo) {
    var pages = Math.max(1, Math.ceil(total / per));
    var h = '<div class="pager"><span class="nw">' + n(total) + '건 중 ' + (total ? (page - 1) * per + 1 : 0) + '–' + Math.min(total, page * per) + '</span><div class="pg">';
    h += '<button type="button" data-pg="' + (page - 1) + '" ' + (page <= 1 ? 'disabled' : '') + ' aria-label="이전 쪽">' + icon('chevL', 'ico-20') + '</button>';
    for (var i = 1; i <= pages; i++) { if (pages > 7 && Math.abs(i - page) > 2 && i !== 1 && i !== pages) { if (i === 2 || i === pages - 1) h += '<button type="button" disabled>…</button>'; continue; } h += '<button type="button" data-pg="' + i + '" ' + (i === page ? 'aria-current="page"' : '') + '>' + i + '</button>'; }
    h += '<button type="button" data-pg="' + (page + 1) + '" ' + (page >= pages ? 'disabled' : '') + ' aria-label="다음 쪽">' + icon('chevR', 'ico-20') + '</button></div></div>';
    return h;
  }
  function bindPager(el, onGo) { el.querySelectorAll('[data-pg]').forEach(function (b) { b.onclick = function () { if (!b.disabled) onGo(+b.getAttribute('data-pg')); }; }); }
  function keypad(target, opts) {
    // 숫자 자판 3열(원본 '몇 개를 더할까요?' 창 구성)
    opts = opts || {};
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', opts.dot ? '.' : '00', '0', '⌫'];
    return '<div class="keypad" data-kp="' + target + '">' + keys.map(function (k) { return '<button type="button" data-k="' + k + '" aria-label="' + (k === '⌫' ? '지우기' : k) + '">' + (k === '⌫' ? icon('chevL') : k) + '</button>'; }).join('') + '</div>';
  }
  function bindKeypad(root2, input, onChange) {
    root2.querySelectorAll('[data-k]').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-k'), v = input.value;
        if (k === '⌫') v = v.slice(0, -1); else if (k === '.' && v.indexOf('.') >= 0) return; else v = (v === '0' && k !== '.' ? '' : v) + k;
        input.value = v; input.dispatchEvent(new Event('input')); if (onChange) onChange(v);
      };
    });
  }

  root.UI = {
    icon: icon, josa: josa, n: n, won: won, barLabel: barLabel, slash: slash, signedWon: signedWon, date: date, md: md, wd: wd, time: time, qty: qty, hours: hours, esc: esc, avatar: avatar,
    session: session, setSession: setSession, guard: guard, logout: logout, toast: toast, saveError: saveError,
    modal: modal, confirm: confirmBox, fieldError: fieldError, popover: popover, closePop: closePop, topbar: topbar, drawer: drawer, setupReset: setupReset,
    download: download, pager: pager, bindPager: bindPager, keypad: keypad, bindKeypad: bindKeypad, PAGES: PAGES
  };
})(window);
