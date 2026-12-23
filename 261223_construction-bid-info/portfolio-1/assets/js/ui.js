/* 공사온 — 공용 화면 부품: 머리·바닥글·대화 상자·메뉴·토스트·그래프·내려받기 */
(function (root) {
  'use strict';
  var UI = root.UI = {};
  var esc = UI.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  UI.$ = function (s, el) { return (el || document).querySelector(s); };
  UI.$$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  UI.icon = function (n, cls) { return '<i class="i i-' + n + (cls ? ' ' + cls : '') + '" aria-hidden="true"></i>'; };
  var I = UI.icon;

  /* 브랜드 기호(가상 브랜드 '공사온' — 직접 그린 도형) */
  UI.LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 2.5 28.5 9.6v12.8L16 29.5 3.5 22.4V9.6L16 2.5Zm0 3.2L6.3 11.2v9.6L16 26.3l9.7-5.5v-9.6L16 5.7Z"/><path fill="currentColor" d="M10 13.2h12v2.6H10zM12.6 17.2h2.6v5h-2.6zM16.8 17.2h2.6v5h-2.6z"/></svg>';

  document.addEventListener('click', function (e) { var sk = e.target.closest('[data-skip]'); if (!sk) return; e.preventDefault(); var m = document.getElementById('main'); if (m) { m.setAttribute('tabindex', '-1'); m.focus(); } });

  /* 버튼 */
  UI.btn = function (label, o) {
    o = o || {};
    var attrs = o.attrs || '';
    var cls = 'btn' + (o.cls ? ' ' + o.cls : '');
    var inner = (o.icon ? I(o.icon, o.iconCls) : '') + (label ? '<span class="t">' + label + '</span>' : '') + (o.counter != null ? '<span class="counter">' + esc(o.counter) + '</span>' : '') + (o.caret ? I('angle-small-down', 'caret') : '');
    if (o.href) return '<a class="' + cls + '" href="' + o.href + '" ' + attrs + '><span class="b">' + inner + '</span></a>';
    return '<button type="' + (o.type || 'button') + '" class="' + cls + '" ' + attrs + '><span class="b">' + inner + '</span></button>';
  };

  /* 선택 상자 */
  UI.select = function (opts, value, o) {
    o = o || {};
    var cur = opts.filter(function (x) { return String(x[0]) === String(value); })[0] || opts[0];
    return '<label class="sel' + (o.cls ? ' ' + o.cls : '') + '"' + (o.wrapAttrs || '') + '><span class="v">' + (o.label ? '<span><span class="lbl">' + esc(o.label) + '</span> <span class="vt">' + esc(cur[1]) + '</span></span>' : '<span class="vt">' + esc(cur[1]) + '</span>') + I('angle-small-down') + '</span>' +
      '<select ' + (o.attrs || '') + ' aria-label="' + esc(o.aria || o.label || '') + '">' + opts.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(value) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label>';
  };
  document.addEventListener('change', function (e) {
    var s = e.target; if (s.tagName !== 'SELECT' || !s.parentNode.classList || !s.parentNode.classList.contains('sel')) return;
    var vt = s.parentNode.querySelector('.vt'); if (vt) vt.textContent = s.options[s.selectedIndex].text;
  });

  /* 라우팅 */
  UI.route = function () {
    var h = location.hash.replace(/^#\/?/, ''), qi = h.indexOf('?'), path = qi >= 0 ? h.slice(0, qi) : h, qs = qi >= 0 ? h.slice(qi + 1) : '';
    var q = {}; qs.split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); });
    return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), q: q, raw: h };
  };
  UI.qs = function (obj) { var a = []; for (var k in obj) if (obj[k] !== '' && obj[k] != null) a.push(encodeURIComponent(k) + '=' + encodeURIComponent(obj[k])); return a.length ? '?' + a.join('&') : ''; };

  /* 메뉴(드롭다운) */
  var openMenuEl = null;
  UI.closeMenu = function () { if (openMenuEl) { var b = openMenuEl._btn; openMenuEl.remove(); openMenuEl = null; if (b) { b.setAttribute('aria-expanded', 'false'); } } };
  UI.menu = function (btn, html, o) {
    o = o || {};
    if (openMenuEl && openMenuEl._btn === btn) { UI.closeMenu(); return null; }
    UI.closeMenu();
    var wrap = btn.closest('.menu-wrap') || btn.parentNode;
    var m = document.createElement('div');
    m.className = 'menu' + (o.left ? ' left' : '');
    m.setAttribute('role', 'menu');
    m.innerHTML = html;
    m._btn = btn;
    wrap.appendChild(m);
    btn.setAttribute('aria-expanded', 'true');
    openMenuEl = m;
    var r = m.getBoundingClientRect();
    if (r.left < 8) { m.classList.add('left'); }
    if (r.right > innerWidth - 8) { m.classList.remove('left'); }
    var f = m.querySelector('[aria-checked=true]') || m.querySelector('.mi');
    if (f) f.focus();
    return m;
  };
  document.addEventListener('click', function (e) {
    if (openMenuEl && !openMenuEl.contains(e.target) && !openMenuEl._btn.contains(e.target)) UI.closeMenu();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (openMenuEl) { var b = openMenuEl._btn; UI.closeMenu(); if (b) b.focus(); return; }
      var dlg = UI.$('.scrim'); if (dlg && dlg._close) dlg._close(false);
    }
    if (openMenuEl && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      var items = UI.$$('.mi', openMenuEl), i = items.indexOf(document.activeElement);
      if (items.length) { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus(); }
    }
  });
  UI.menuItems = function (items, cur) {
    return items.map(function (x) { return '<button type="button" class="mi" role="menuitemradio" data-v="' + esc(x[0]) + '" aria-checked="' + (String(x[0]) === String(cur)) + '">' + I('check', 'ck') + '<span>' + esc(x[1]) + '</span></button>'; }).join('');
  };

  /* 대화 상자 */
  UI.dialog = function (o) {
    return new Promise(function (resolve) {
      var prev = document.activeElement;
      var s = document.createElement('div'); s.className = 'scrim';
      s.innerHTML = '<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><div class="dh"><h2 id="dlg-t">' + esc(o.title) + '</h2>' +
        '<button type="button" class="icon-btn" data-x aria-label="닫기">' + I('cross-small') + '</button></div><div class="db">' + (o.body || '') + '</div>' +
        '<div class="df">' + UI.btn(o.cancel || '취소', { attrs: 'data-cancel' }) + (o.ok === false ? '' : UI.btn(o.ok || '확인', { cls: o.danger ? 'danger-fill' : 'primary', attrs: 'data-ok' })) + '</div></div>';
      document.body.appendChild(s);
      var close = s._close = function (v) { s.remove(); if (prev && prev.focus) prev.focus(); resolve(v); };
      s.addEventListener('click', function (e) {
        if (e.target === s || e.target.closest('[data-x]') || e.target.closest('[data-cancel]')) close(false);
        else if (e.target.closest('[data-ok]')) { if (o.validate && !o.validate(s)) return; close(o.collect ? o.collect(s) : true); }
      });
      s.addEventListener('keydown', function (e) {
        if (e.key === 'Tab') { var f = UI.$$('button,input,select,textarea,a[href]', s); var i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
        if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); var ok = s.querySelector('[data-ok]'); if (ok) ok.click(); }
      });
      var first = s.querySelector('.db input, .db select') || s.querySelector('[data-ok]') || s.querySelector('[data-cancel]');
      if (first) first.focus();
    });
  };
  UI.confirm = function (title, body, okLabel) { return UI.dialog({ title: title, body: '<p>' + body + '</p>', ok: okLabel || '삭제', danger: true }); };

  /* 토스트 */
  /* 토스트: 본문 조작 요소·[초기화]를 덮지 않는 빈자리를 찾아 띄운다(스크롤·크기 바뀜마다 다시 찾음).
     빈자리가 없으면 잠시 숨기고, 숨은 동안은 사라지는 시간을 미룬다. 읽기 프로그램용 안내는 따로 둔다. */
  var TSEL = 'a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"]),summary';
  function toastWrap() {
    var w = UI.$('.toast-wrap');
    if (!w) {
      w = document.createElement('div'); w.className = 'toast-wrap'; document.body.appendChild(w);
      var live = document.createElement('div'); live.className = 'sr-only'; live.id = 'toast-live'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite'); document.body.appendChild(live);
      var raf = 0, again = function () { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; UI.placeToasts(); }); };
      root.addEventListener('scroll', again, { passive: true }); root.addEventListener('resize', again);
      // 화면을 옮기면 1초 넘게 떠 있던 지난 화면의 토스트는 닫는다(방금 동작의 결과 토스트는 남김)
      root.addEventListener('hashchange', function () { var now = Date.now(); UI.$$('.toast-wrap .toast').forEach(function (t) { if (now - (+t.getAttribute('data-at') || 0) > 1000) t.remove(); }); UI.placeToasts(); });
    }
    return w;
  }
  UI.placeToasts = function () {
    var w = UI.$('.toast-wrap'); if (!w) return;
    if (!w.children.length) { w.style.visibility = 'hidden'; if (UI.resetVisibility) UI.resetVisibility(); return; }
    var vw = root.innerWidth, vh = root.innerHeight, mob = vw < 768, M = 4, obs = [];
    w.style.visibility = 'hidden'; w.style.top = '0px';
    document.querySelectorAll(TSEL).forEach(function (el) {
      if (w.contains(el)) return;
      var er = el.getBoundingClientRect(); if (!er.width || !er.height || er.bottom < 0 || er.top > vh) return;
      var cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return;
      obs.push(er);
    });
    // 시도 순서: 데스크톱은 오른쪽·가운데·왼쪽, 휴대폰은 화면 폭 → 좁은 폭(왼쪽·오른쪽)
    var tries = mob ? [[vw - 16, 'l'], [Math.min(240, vw - 16), 'l'], [Math.min(240, vw - 16), 'r'], [Math.min(176, vw - 16), 'l'], [Math.min(176, vw - 16), 'r']] : [[0, 'r'], [0, 'c'], [0, 'l']];
    for (var i = 0; i < tries.length; i++) {
      w.style.width = tries[i][0] ? tries[i][0] + 'px' : ''; w.style.left = '0px';
      var r = w.getBoundingClientRect(), W = r.width, H = r.height, pad = mob ? 8 : 16;
      var x = tries[i][1] === 'l' ? pad : tries[i][1] === 'r' ? vw - pad - W : Math.round((vw - W) / 2);
      var col = obs.filter(function (o) { return o.right > x - M && o.left < x + W + M; });
      for (var y = vh - pad - H; y >= 8; y -= 4) {
        var hit = null;
        for (var k = 0; k < col.length; k++) { var o = col[k]; if (o.bottom > y - M && o.top < y + H + M) { hit = o; break; } }
        if (!hit) { w.style.left = x + 'px'; w.style.top = y + 'px'; w.style.visibility = 'visible'; if (UI.resetVisibility) UI.resetVisibility(); return; }
        y = Math.min(y, Math.floor(hit.top - M - H) + 4);
      }
    }
    UI.$$('.toast', w).forEach(function (t) { UI.inlineToast(t); });
    w.style.visibility = 'hidden';
    if (UI.resetVisibility) UI.resetVisibility();
  };
  /* 보이는 화면 안의 행 경계(블록·격자 부모의 자식 중 화면 위쪽에 가장 가까운 것) 앞에 띠로 끼운다.
     본문 흐름 안이라 어떤 조작 요소도 덮지 않고, 끼우는 순간 화면 안(top 8 이상)에 보인다. */
  var BAD_PARENT = { UL: 1, OL: 1, DL: 1, TBODY: 1, THEAD: 1, TR: 1, TD: 1, TH: 1, TABLE: 1, SELECT: 1, LABEL: 1, A: 1, BUTTON: 1, P: 1, H1: 1, H2: 1, H3: 1 };
  function hitsControls(t) {
    var a = t.getBoundingClientRect(), list = document.querySelectorAll(TSEL);
    for (var i = 0; i < list.length; i++) {
      var el = list[i]; if (t.contains(el) || el.id === 'kit-reset') continue;
      var r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
      if (Math.min(a.right, r.right) - Math.max(a.left, r.left) > 0.5 && Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top) > 0.5 && getComputedStyle(el).visibility !== 'hidden') return true;
    }
    return false;
  }
  UI.inlineToast = function (t) {
    var main = UI.$('#main'); if (!main) return;
    var vh = root.innerHeight, cands = [];
    var all = main.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      var el = all[i], par = el.parentElement;
      if (!par || BAD_PARENT[par.tagName] || el.closest('.toast') || (el.closest('table') && el.tagName !== 'TABLE')) continue;
      var r = el.getBoundingClientRect(); if (r.top < 8 || r.top > vh - 120 || !r.height) continue;
      var pd = getComputedStyle(par).display; if (pd !== 'block' && pd !== 'grid' && pd !== 'flow-root') continue;
      var cs = getComputedStyle(el); if (cs.position === 'fixed' || cs.position === 'absolute' || cs.display === 'none' || cs.display.indexOf('inline') === 0 || cs.display === 'contents') continue;
      cands.push({ el: el, top: r.top, grid: pd === 'grid' });
    }
    cands.sort(function (x, y) { return x.top - y.top; });
    t.classList.add('flash');
    var placed = false;
    for (var k = 0; k < cands.length && k < 40; k++) {
      t.classList.toggle('in-grid', cands[k].grid);
      cands[k].el.parentElement.insertBefore(t, cands[k].el);
      if (!hitsControls(t)) { placed = true; break; }
      t.remove();
    }
    if (!placed) { t.classList.remove('in-grid'); main.insertBefore(t, main.firstChild); }
    // 브라우저 스크롤 고정(앵커) 등으로 화면 밖에 놓였으면 띠가 보이도록 맞춘다
    var tr = t.getBoundingClientRect();
    if (tr.top < 8 || tr.bottom > vh - 8) root.scrollBy(0, tr.top - 8);
  };
  UI.toast = function (msg, o) {
    o = o || {};
    var w = toastWrap();
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('data-at', Date.now());
    t.innerHTML = I(o.icon || 'check-circle') + '<span>' + msg + '</span>' + (o.link ? '<a href="' + o.link[1] + '">' + esc(o.link[0]) + '</a>' : '') + '<button type="button" aria-label="알림 닫기">' + I('cross-small') + '</button>';
    w.appendChild(t);
    var live = UI.$('#toast-live'); if (live) live.textContent = t.querySelector('span').textContent;
    // 띠를 걷을 때 띠가 화면 위로 지나가 있으면 보던 자리가 튀지 않게 스크롤을 보정
    var kill = function () {
      if (t.classList.contains('flash') && t.isConnected) { var above = t.getBoundingClientRect().bottom < 0, h0 = t.offsetHeight + 16; t.remove(); if (above) root.scrollBy(0, -h0); }
      else t.remove();
      UI.placeToasts();
    };
    t.querySelector('button').onclick = kill;
    UI.placeToasts();
    var left = o.ms || 5000, tick = function () { if (!t.isConnected) return; left -= 500; if (left <= 0) kill(); else setTimeout(tick, 500); };
    setTimeout(tick, 500);
  };

  /* ---------- 머리 ---------- */
  UI.header = function (o) {
    var crumbs = o.crumbs.map(function (c, i) {
      var last = i === o.crumbs.length - 1;
      var cls = (i === 0 ? 'org' : '') + (last ? ' cur' : '');
      var sep = i > 0 ? '<span class="sep' + (i === 1 ? ' first' : '') + '" aria-hidden="true">/</span>' : '';
      return sep + (c[1] && !last ? '<a class="' + cls + '" href="' + c[1] + '">' + esc(c[0]) + '</a>' : '<span class="c ' + cls + '"' + (last ? ' aria-current="page"' : '') + '>' + esc(c[0]) + '</span>');
    }).join('');
    var tabs = o.tabs.map(function (t) {
      return '<a class="tab" href="' + t.href + '"' + (t.id === o.tab ? ' aria-current="page"' : '') + ' data-tab="' + t.id + '">' + I(t.icon) + '<span>' + t.label + '</span>' + (t.count != null && t.count !== '' ? '<span class="counter num"' + (t.countQa ? ' data-qa="' + t.countQa + '"' : '') + '>' + esc(t.count) + '</span>' : '') + '</a>';
    }).join('');
    return '<header class="app-header" data-qa="app-header"><div class="hd-row">' +
      '<a class="hd-logo" href="' + o.home + '" aria-label="' + esc(o.brand) + ' 처음 화면">' + UI.LOGO + '</a>' +
      '<nav class="crumbs" aria-label="현재 위치">' + crumbs + '</nav>' + (o.right || '') + '</div>' +
      '<nav class="tabs" aria-label="주 메뉴">' + tabs + '</nav></header>';
  };

  UI.footer = function (o) {
    return '<footer class="foot"><span class="brand">' + UI.LOGO + '<span>© 2026 공사온</span></span>' + (o.links || []).map(function (l) { return '<a href="' + l[1] + '"' + (l[2] ? ' ' + l[2] : '') + '>' + esc(l[0]) + '</a>'; }).join('') +
      '<span>아이콘: Uicons by Flaticon</span><span class="demo-note">시연용 프로토타입 · 샘플 데이터</span></footer>';
  };
  UI.mountReset = function (onReset) {
    if (!root.DemoKit || !root.DemoKit.reset) return;
    var b = document.getElementById('kit-reset');
    if (!b) { b = root.DemoKit.reset({ onReset: onReset, confirm: '시연 데이터를 처음 상태로 되돌릴까요?' }); if (b) watchReset(b); }
    if (b) UI.resetZones();
  };
  /* 떠 있는 [초기화]는 오른쪽 아래 고정. 그 자리를 지나는 조작 구역(목록·폼·열 단위)과 겹칠 때만 숨긴다.
     구역은 페이지 좌표로 미리 계산하고 틈이 짧으면 합쳐서, 스크롤 중 잠깐 보였다 숨는 구간을 만들지 않는다. */
  var ZONE = '.list-surface,.doc-box,.aside-box,.about,.sr-aside,.facet-pane,.side,.rcard,.reco,.chart-card,.small-card,.box,.form-sec,form,table,.page-hd,.repo-hd,.ins-hd,.save-bar,.pager';
  var zones = [], rb = null, GAP = 140;
  UI.resetZones = function () {
    var b = document.getElementById('kit-reset'); if (!b) return;
    var vis = b.style.visibility; b.style.visibility = 'hidden';
    var r = b.getBoundingClientRect(); b.style.visibility = vis;
    rb = { left: r.left - 8, right: r.right + 8, top: r.top - 8, bottom: r.bottom + 8 };
    var sy = root.scrollY, list = [];
    document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"]),summary').forEach(function (el) {
      if (el === b || b.contains(el)) return;
      for (var n = el; n && n !== document.body; n = n.parentElement) { var p = getComputedStyle(n).position; if (p === 'fixed') return; }
      var er = el.getBoundingClientRect(); if (!er.width || !er.height) return;
      var z = el.closest(ZONE) || el, zr = z.getBoundingClientRect();
      var left = Math.min(er.left, zr.left), right = Math.max(er.right, zr.right);
      if (right <= rb.left || left >= rb.right) return;
      list.push([Math.min(er.top, zr.top) + sy, Math.max(er.bottom, zr.bottom) + sy]);
    });
    list.sort(function (a, c) { return a[0] - c[0]; });
    zones = [];
    list.forEach(function (z) { var last = zones[zones.length - 1]; if (last && z[0] - last[1] < GAP + (rb.bottom - rb.top)) last[1] = Math.max(last[1], z[1]); else zones.push(z.slice()); });
    UI.resetVisibility();
  };
  UI.resetVisibility = function () {
    var b = document.getElementById('kit-reset'); if (!b || !rb) return;
    var sy = root.scrollY, top = rb.top + sy, bot = rb.bottom + sy;
    var toastOn = !!document.querySelector('.toast');
    var hide = toastOn || !!document.querySelector('.scrim,.sheet-scrim.open') || zones.some(function (z) { return z[0] < bot && z[1] > top; });
    b.style.visibility = hide ? 'hidden' : '';
  };
  function watchReset(b) {
    var t = null; function later() { clearTimeout(t); t = setTimeout(UI.resetZones, 80); }
    root.addEventListener('scroll', UI.resetVisibility, { passive: true });
    root.addEventListener('resize', later);
    new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  }

  /* ---------- 그래프 (design-system.md '그래프 체계') ---------- */
  UI.niceMax = function (v) { if (v <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
  UI.drawChart = function (holder, d, o) {
    o = o || {};
    var W = Math.max(200, holder.clientWidth), H = o.height || 220, padL = 8, padR = o.small ? 36 : 56, padT = 12, padB = o.noX ? 8 : 28;
    var vals = d.values.concat(o.compare ? d.compare : []), mx = UI.niceMax(Math.max.apply(null, vals) * 1.05);
    var iw = W - padL - padR, ih = H - padT - padB, n = d.values.length, bw = iw / n;
    var y = function (v) { return padT + ih - (v / mx) * ih; };
    var s = '<svg class="chart-svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.aria || d.yLabel || '') + '">';
    var ticks = [4, 5, 2, 3].filter(function (t) { var st = mx / t; return Math.abs(st - Math.round(st)) < 1e-9 || mx < 4; })[0] || 4; if (o.small && ticks > 2 && (mx / 2) % 1 === 0) ticks = 2;
    for (var t = 0; t <= ticks; t++) {
      var tv = mx / ticks * t, ty = y(tv);
      s += '<line class="' + (t === 0 ? 'base' : 'grid') + '" x1="' + padL + '" x2="' + (W - padR + 4) + '" y1="' + ty + '" y2="' + ty + '"/>';
      s += '<text x="' + (W - padR + 8) + '" y="' + (ty + 4) + '" class="num">' + UI.fmtTick(tv, d.unit) + '</text>';
    }
    if (d.kind === 'line') {
      var pts = d.values.map(function (v, i) { return (padL + bw * i + bw / 2).toFixed(1) + ',' + y(v).toFixed(1); });
      s += '<polyline class="line" points="' + pts.join(' ') + '"/>';
      d.values.forEach(function (v, i) { s += '<circle class="dot" data-qa="chart-mark" cx="' + (padL + bw * i + bw / 2).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="' + (o.small ? 2 : 3) + '"><title>' + esc(d.labels[i] + ' · ' + UI.fmtVal(v, d.unit)) + '</title></circle>'; });
    } else {
      var gap = Math.min(o.small ? 2 : 4, bw * 0.12);
      d.values.forEach(function (v, i) {
        var bx = padL + bw * i + gap / 2, by = y(v);
        s += '<rect class="bar' + (o.hl === i ? ' hl' : '') + '" data-qa="chart-mark" x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + Math.max(1, bw - gap).toFixed(1) + '" height="' + Math.max(0, padT + ih - by).toFixed(1) + '"><title>' + esc(d.labels[i] + ' · ' + UI.fmtVal(v, d.unit)) + '</title></rect>';
      });
    }
    if (o.compare) {
      var cp = d.compare.map(function (v, i) { return (padL + bw * i + bw / 2).toFixed(1) + ',' + y(v).toFixed(1); });
      s += '<polyline class="cmp" points="' + cp.join(' ') + '"/>';
    }
    if (!o.noX) {
      var every = Math.ceil(n / Math.max(2, Math.floor(iw / (o.small ? 70 : 64))));
      d.labels.forEach(function (l, i) { if (i % every) return; s += '<text x="' + (padL + bw * i + bw / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(l) + '</text>'; });
    }
    s += '</svg>';
    holder.innerHTML = s;
  };
  UI.fmtTick = function (v, unit) { if (unit === '%p') return v.toFixed(2); if (unit === '억 원') return GS.comma(v); return v >= 1000 ? GS.comma(v) : (Math.round(v * 10) / 10).toString(); };
  UI.fmtVal = function (v, unit) { if (unit === '%p') return v.toFixed(3) + '%p'; if (unit === '억 원') return GS.comma(v) + '억 원'; return GS.comma(v) + unit; };
  UI.redrawCharts = function () { UI.$$('[data-chart]').forEach(function (el) { if (el._draw) el._draw(); }); };
  var rzT; root.addEventListener('resize', function () { clearTimeout(rzT); rzT = setTimeout(UI.redrawCharts, 120); });

  /* ---------- 내려받기 (외부 요청 없음) ---------- */
  UI.download = function (name, blob) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  };
  UI.pdf = function (lines) {
    var content = 'BT /F1 13 Tf 56 780 Td 18 TL ' + lines.map(function (l) { return '(' + String(l).replace(/[^\x20-\x7e]/g, '?').replace(/([()\\])/g, '\\$1') + ') Tj T*'; }).join(' ') + ' ET';
    var objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>', '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
    var out = '%PDF-1.4\n', offs = [];
    objs.forEach(function (o2, i) { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + o2 + '\nendobj\n'; });
    var xref = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(function (x) { return String(x).padStart(10, '0') + ' 00000 n \n'; }).join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    return new Blob([out], { type: 'application/pdf' });
  };
  UI.csv = function (rows) { return new Blob(['\ufeff' + rows.map(function (r) { return r.map(function (c) { c = String(c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' }); };
  var crcT = (function () { var t = [], c; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = crcT[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  UI.zip = function (files) {   // 압축 없이 묶기(store) — 파일 이름 UTF-8
    var enc = new TextEncoder(), parts = [], central = [], off = 0;
    var le = function (n, b) { var a = []; for (var i = 0; i < b; i++) a.push((n >>> (8 * i)) & 255); return a; };
    files.forEach(function (f) {
      var nm = enc.encode(f.name), data = f.data, crc = crc32(data);
      var head = [0x50, 0x4b, 3, 4].concat(le(20, 2), le(0x0800, 2), le(0, 2), le(0, 2), le(0x21, 2), le(crc, 4), le(data.length, 4), le(data.length, 4), le(nm.length, 2), le(0, 2));
      parts.push(new Uint8Array(head), nm, data);
      central.push(new Uint8Array([0x50, 0x4b, 1, 2].concat(le(20, 2), le(20, 2), le(0x0800, 2), le(0, 2), le(0, 2), le(0x21, 2), le(crc, 4), le(data.length, 4), le(data.length, 4), le(nm.length, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 4), le(off, 4))), nm);
      off += head.length + nm.length + data.length;
    });
    var csize = central.reduce(function (s, x) { return s + x.length; }, 0);
    var end = new Uint8Array([0x50, 0x4b, 5, 6].concat(le(0, 2), le(0, 2), le(files.length, 2), le(files.length, 2), le(csize, 4), le(off, 4), le(0, 2)));
    return new Blob(parts.concat(central, [end]), { type: 'application/zip' });
  };
  UI.blobBytes = function (blob) { return blob.arrayBuffer().then(function (b) { return new Uint8Array(b); }); };
})(window);
