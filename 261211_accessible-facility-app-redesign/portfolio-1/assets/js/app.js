/* 모두의 길잡이 — 이용자 앱 + 조사원 모드(같은 앱). 해시 라우팅, 외부 요청 0건. */
(function (root) {
  'use strict';
  var D = root.APPDATA, I = root.ICON;
  var icon = I.icon, levelMark = I.levelMark, statusMark = I.statusMark;
  var KEY = 'w160083.v1';

  /* ───────── 상태 ───────── */
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  if (!S || S.v !== 1) S = D.initialState();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 불가 환경 */ } }

  var mapUI = { sel: null, pan: { x: 0, y: 0 }, me: false, listScroll: 0 };
  var navStack = [];

  /* ───────── 도우미 ───────── */
  /* 사진 태그. D.CROP에 있는 사진은 틀(.pcrop) 안에서 box 구역만 보이게 배치한다.
     ar = 그 자리 틀의 가로/세로 비율(0이면 box 비율로 틀을 만든다). wrapCls = 사진 자체가 틀인 자리의 클래스. */
  function pic(name, attrs, wrapCls, ar) {
    var c = D.CROP && D.CROP[name];
    if (!c) return '<img' + (wrapCls ? ' class="' + wrapCls + '"' : '') + ' src="' + D.img(name) + '"' + (attrs || '') + '>';
    var x0 = c.box[0] * c.w, x1 = c.box[1] * c.w, y0 = c.box[2] * c.h, y1 = c.box[3] * c.h;
    var bw = x1 - x0, bh = y1 - y0, A = ar || bw / bh;
    var vw = A >= bw / bh ? bw : bh * A, vh = vw / A;
    var cx = Math.min(x1 - vw / 2, Math.max(x0 + vw / 2, c.fx * c.w)), cy = Math.min(y1 - vh / 2, Math.max(y0 + vh / 2, c.fy * c.h));
    var r = function (n) { return Math.round(n * 100) / 100; };
    var st = 'max-width:none;max-height:none;object-fit:fill;width:' + r(c.w / vw * 100) + '%;height:' + r(c.h / vh * 100) + '%;left:' + r(-(cx - vw / 2) / vw * 100) + '%;top:' + r(-(cy - vh / 2) / vh * 100) + '%';
    return '<span class="pcrop' + (wrapCls ? ' ' + wrapCls : '') + '"' + (ar ? '' : ' style="aspect-ratio:' + r(bw) + ' / ' + r(bh) + '"') + '><img src="' + D.img(name) + '"' + (attrs || '') + ' style="' + st + '"></span>';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function place(id) { for (var i = 0; i < D.PLACES.length; i++) if (D.PLACES[i].id === id) return D.PLACES[i]; return null; }
  function distText(m) { return m >= 1000 ? (m / 1000).toFixed(1) + 'km' : m + 'm'; }
  function surveyedOf(p) { return (S.surveyedOverride && S.surveyedOverride[p.id]) || p.surveyed; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function nowParts() { var d = new Date(); return { date: d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()), time: pad2(d.getHours()) + ':' + pad2(d.getMinutes()) }; }
  function lvTag(level) { return '<span class="lv-tag lv-' + level + '">' + levelMark(level) + D.LEVEL[level] + '</span>'; }
  function lvInline(level) { return '<span class="lv lv-' + level + '">' + levelMark(level) + D.LEVEL[level] + '</span>'; }
  function stLabel(st, attr) { return '<span class="st st-' + st + '">' + statusMark(st) + '<span ' + (attr || '') + '>' + D.STATUS[st] + '</span></span>'; }
  function picto(k, st) {
    return '<span class="picto' + (st === 'na' ? ' is-na' : '') + '">' + icon(D.FAC[k].icon, 18) + statusMark(st, 12) + '<span>' + D.FAC[k].short + '<span class="sr"> ' + D.STATUS[st] + '</span></span></span>';
  }
  function corePictos(p) { return ['entrance', 'elevator', 'toilet', 'parking'].map(function (k) { return picto(k, p.status[k]); }).join(''); }
  function setFont() { document.documentElement.style.setProperty('--fs', S.fontScale / 100); }
  setFont();

  /* ───────── 검색 조건 ───────── */
  var FILTER_FAC = [
    { id: 'toilet', name: '장애인 화장실', icon: 'toilet' }, { id: 'elevator', name: '승강기', icon: 'elevator' },
    { id: 'parking', name: '주차구역', icon: 'parking' }, { id: 'step', name: '경사로 출입구', icon: 'path' },
    { id: 'braille', name: '점자블록', icon: 'braille' }, { id: 'guide', name: '안내 설비', icon: 'guide' }
  ];
  function matches(p, f) {
    f = f || S.filters;
    if (f.level === 'easy' && p.level !== 'easy') return false;
    if (f.level === 'some' && p.level === 'hard') return false;
    for (var i = 0; i < f.fac.length; i++) if (p.status[f.fac[i]] !== 'fit') return false;
    if (f.types.length && f.types.indexOf(p.type) < 0) return false;
    if (f.dist !== 'all' && p.dist > +f.dist) return false;
    if (S.query) {
      var q = S.query;
      var hay = p.name + ' ' + p.typeName + ' ' + p.addr + ' ' + (p.bizList || []).join(' ');
      var facHit = FILTER_FAC.some(function (x) { return q.indexOf(x.name) >= 0 && p.status[x.id] === 'fit'; });
      if (hay.indexOf(q) < 0 && !facHit) return false;
    }
    return true;
  }
  function results(f) { return D.PLACES.filter(function (p) { return matches(p, f); }).sort(function (a, b) { return a.dist - b.dist; }); }
  function filterCount(f) { f = f || S.filters; return (f.level !== 'all' ? 1 : 0) + f.fac.length + f.types.length + (f.dist !== 'all' ? 1 : 0); }
  function filterSummary() {
    var n = filterCount();
    if (S.query) return '「' + S.query + '」' + (n ? ' · 조건 ' + n + '개' : '');
    return n ? '나래구 중앙동 · 조건 ' + n + '개' : '나래구 중앙동 · 조건 없음';
  }

  /* ───────── 알림 줄 ───────── */
  var toastTimer;
  function toast(msg, action) {
    var t = $('#toast');
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (action ? '<button type="button" class="btn-text" data-toast-act>' + esc(action.label) + '</button>' : '');
    var bar = $('.bottombar, .tabbar', $('#screen'));
    var tb = $('.tabbar');
    var h = 16;
    if (tb && tb.offsetParent) h = tb.offsetHeight - parseFloat(getComputedStyle(tb).paddingBottom) + 12;
    var bb = $('.page .bottombar');
    if (bb) h = bb.offsetHeight - parseFloat(getComputedStyle(bb).paddingBottom) + 12;
    if (bar === null) h = 16;
    t.style.setProperty('--toast-bottom', h + 'px');
    t.classList.add('show');
    if (action) $('[data-toast-act]', t).onclick = function () { t.classList.remove('show'); action.fn(); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, action ? 4000 : 3000);
  }

  /* ───────── 시트(현재 화면 위) ───────── */
  var lastFocus = null;
  function openLayer(inner, opts) {
    opts = opts || {};
    closeLayer(true);
    lastFocus = document.activeElement;
    var L = document.createElement('div');
    L.className = 'layer'; L.id = 'layer';
    L.innerHTML = (opts.noScrim ? '' : '<div class="scrim" data-close></div>') + inner;
    $('#screen').appendChild(L);
    $$('[data-close]', L).forEach(function (b) { b.addEventListener('click', function () { closeLayer(); if (opts.onClose) opts.onClose(); }); });
    requestAnimationFrame(function () { requestAnimationFrame(function () { L.classList.add('open'); }); });
    var f = $('[autofocus]', L) || $('.sheet-head .icon-btn, .icon-btn', L);
    if (f) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) { } }, 30);
    L.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeLayer(); if (opts.onClose) opts.onClose(); }
      if (e.key === 'Tab') {
        var fs = $$('button:not([disabled]), input, textarea, a[href]', L).filter(function (x) { return x.offsetParent; });
        if (!fs.length) return;
        if (e.shiftKey && document.activeElement === fs[0]) { e.preventDefault(); fs[fs.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === fs[fs.length - 1]) { e.preventDefault(); fs[0].focus(); }
      }
    });
    return L;
  }
  function closeLayer(instant) {
    var L = $('#layer');
    if (!L) return;
    L.id = '';
    if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { L.remove(); }
    else { L.classList.remove('open'); setTimeout(function () { L.remove(); }, 240); }
    if (lastFocus && document.contains(lastFocus)) try { lastFocus.focus({ preventScroll: true }); } catch (e) { }
  }
  function sheet(title, body, foot, cls) {
    return '<div class="sheet ' + (cls || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="sheet-head"><h1>' + esc(title) + '</h1><button type="button" class="icon-btn" data-close aria-label="닫기"><span class="disc">' + icon('close', 18) + '</span></button></div>' +
      '<div class="sheet-body">' + body + '</div>' + (foot ? '<div class="sheet-foot">' + foot + '</div>' : '') + '</div>';
  }

  /* ───────── 하단 탭 ───────── */
  var USER_TABS = [
    { id: 'map', href: '#/map', label: '지도', ic: 'map', icOn: 'mapFill', match: ['map', 'list'] },
    { id: 'saved', href: '#/saved', label: '저장', ic: 'bookmark', icOn: 'bookmarkFill', match: ['saved'] },
    { id: 'me', href: '#/me', label: '내 정보', ic: 'user', icOn: 'userFill', match: ['me'] }
  ];
  var SURVEY_TABS = [
    { id: 'survey', href: '#/survey', label: '조사 목록', ic: 'clipboard', icOn: 'clipboardFill', match: ['survey'] },
    { id: 'history', href: '#/survey/history', label: '업로드 내역', ic: 'history', icOn: 'history', match: ['history'] },
    { id: 'account', href: '#/survey/account', label: '계정', ic: 'user', icOn: 'userFill', match: ['account'] }
  ];
  function tabbar(tabs, cur) {
    return '<nav class="tabbar" data-tabbar aria-label="주 메뉴">' + tabs.map(function (t) {
      var on = t.match.indexOf(cur) >= 0;
      return '<a class="tab" href="' + t.href + '" data-tab="' + t.id + '"' + (on ? ' aria-current="page"' : '') + '>' + icon(on ? t.icOn : t.ic, 24) + '<span>' + t.label + '</span></a>';
    }).join('') + '</nav>';
  }

  /* ───────── 라우터 ───────── */
  var current = null;
  function parse() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    return parts;
  }
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
  function back(fallback) {
    if (navStack.length > 1) { history.back(); }
    else go(fallback);
  }
  function render() {
    var parts = parse();
    var view = $('#view');
    closeLayer(true);
    var name = parts[0] || 'map';
    var html = '';
    var after = null;
    var cur = location.hash || '#/map';
    if (navStack[navStack.length - 2] === cur) navStack.pop(); else if (navStack[navStack.length - 1] !== cur) navStack.push(cur);
    if (navStack.length > 40) navStack.shift();
    $('#statusbar').classList.remove('on-photo');
    if (name === 'map' || name === '') { var r = viewMap(); html = r.html; after = r.after; }
    else if (name === 'list') { r = viewList(); html = r.html; after = r.after; }
    else if (name === 'place' && place(parts[1])) {
      var p = place(parts[1]);
      if (parts[2] === 'photos') { r = viewTour(p); }
      else if (parts[2] === 'facilities') { r = viewFacilities(p); }
      else { r = viewDetail(p); }
      html = r.html; after = r.after;
    }
    else if (name === 'saved') { r = viewSaved(); html = r.html; after = r.after; }
    else if (name === 'me') { r = viewMe(); html = r.html; after = r.after; }
    else if (name === 'survey') {
      r = root.SURVEY.view(parts, api);
      if (!r) return;
      html = r.html; after = r.after;
    }
    else { location.replace('#/map'); return; }
    current = name;
    view.innerHTML = html;
    view.scrollTop = 0;
    if (after) after(view);
    placeReset();
    var h1 = $('h1', view);
    document.title = (h1 ? h1.textContent + ' · ' : '') + '모두의 길잡이';
  }

  /* ───────── 지도 홈 ───────── */
  var CX = 455, CY = 490;
  function mapHeader() {
    var chips = '<button type="button" class="chip" data-chip data-open-filter-chip aria-haspopup="dialog"' + (S.filters.level !== 'all' ? ' aria-pressed="true"' : '') + '><span>' +
      (S.filters.level !== 'all' ? levelMark(S.filters.level === 'easy' ? 'easy' : 'some') + (S.filters.level === 'easy' ? '이용 쉬움만' : '일부 불편까지') : '이용 편의성') + icon('chevronDown', 14) + '</span></button>' +
      FILTER_FAC.slice(0, 4).map(function (f) {
        var on = S.filters.fac.indexOf(f.id) >= 0;
        return '<button type="button" class="chip" data-chip data-fac-chip="' + f.id + '" aria-pressed="' + on + '"><span>' + (on ? icon('check', 14) : '') + f.name + '</span></button>';
      }).join('') +
      '';
    var tsel = D.TYPES.filter(function (t) { return S.filters.types.indexOf(t.id) >= 0; });
    var tchip = '<button type="button" class="chip" data-chip data-open-type-chip aria-haspopup="dialog"' + (tsel.length ? ' aria-pressed="true"' : '') + ' aria-label="시설 유형' + (tsel.length ? ': ' + tsel.map(function (t) { return t.name; }).join(', ') : ' 고르기') + '"><span>' +
      (tsel.length ? icon('check', 14) + esc(tsel[0].name) + (tsel.length > 1 ? ' 외 ' + (tsel.length - 1) : '') : '시설 유형') + icon('chevronDown', 14) + '</span></button>';
    chips = chips.replace('</button>', '</button>' + tchip);
    var n = filterCount();
    return '<header class="maphead" data-maphead>' +
      '<div class="maphead-row">' +
      '<button type="button" class="icon-btn bordered" data-voice aria-label="음성으로 검색"><span class="disc">' + icon('mic', 18) + '</span></button>' +
      '<button type="button" class="search-pill" data-search-pill aria-label="검색: ' + esc(S.query || '내 주변 편의시설') + ', ' + esc(filterSummary()) + '"><span class="sp-t">' + esc(S.query || '내 주변 편의시설') + '</span><span class="sp-s">' + esc(filterSummary()) + '</span></button>' +
      '<button type="button" class="icon-btn bordered" data-open-filter aria-label="검색 조건' + (n ? ' ' + n + '개 적용됨' : '') + '" aria-haspopup="dialog"><span class="disc">' + (n ? '<span class="badge-n" style="min-width:20px;height:20px;border-radius:10px;background:#222;color:#fff;font-size:.75rem;display:inline-flex;align-items:center;justify-content:center">' + n + '</span>' : icon('filter', 18)) + '</span></button>' +
      '</div><div class="chips" role="group" aria-label="빠른 조건">' + chips + '</div></header>';
  }
  function placeRow(p, extra) {
    var bizTxt = p.biz ? ' · 업소 ' + p.biz + '곳' : '';
    return '<a class="place-row" href="#/place/' + p.id + '" data-place-row="' + p.id + '">' +
      '<span class="thumb">' + pic(p.photos[0].img, ' alt="" loading="lazy"', '', 1) + '</span>' +
      '<span class="pr-body"><span class="pr-top"><span class="pr-name">' + esc(p.name) + '</span>' + lvInline(p.level).replace('class="lv ', 'class="lv t-small ') + '</span>' +
      '<span class="pr-meta">' + esc(p.typeName) + ' · ' + distText(p.dist) + bizTxt + '</span>' +
      '<span class="picto-row">' + corePictos(p) + '</span></span>' + (extra || '') + '</a>';
  }
  function emptyResults() {
    return '<div class="empty"><p class="t-body-strong">조건에 맞는 곳이 없어요</p><p class="t-small sub">조건을 하나 줄이면 더 많은 곳을 볼 수 있어요.</p>' +
      '<button type="button" class="btn btn-primary" data-relax>조건 줄이기</button></div>';
  }
  function relaxFilter() {
    var f = S.filters;
    if (S.query) S.query = '';
    else if (f.dist !== 'all') f.dist = 'all';
    else if (f.types.length) f.types.pop();
    else if (f.fac.length) f.fac.pop();
    else f.level = 'all';
    save(); render();
  }
  function viewMap() {
    var list = results();
    if (mapUI.sel && list.every(function (p) { return p.id !== mapUI.sel; })) mapUI.sel = null;
    var markers = list.map(function (p) {
      var on = mapUI.sel === p.id;
      return '<button type="button" class="marker" style="left:' + p.x + 'px;top:' + p.y + 'px" data-marker="' + p.id + '" aria-pressed="' + on + '" aria-label="' + esc(p.name) + ', ' + D.LEVEL[p.level] + (p.biz ? ', 업소 ' + p.biz + '곳' : '') + '">' +
        '<span class="pill">' + levelMark(p.level) + D.LEVEL_SHORT[p.level] + (p.biz ? '<span class="n">+' + p.biz + '</span>' : '') + '</span></button>';
    }).join('');
    var rows = list.length ? list.map(function (p) { return placeRow(p); }).join('') : emptyResults();
    var html = '<div class="page"><div class="maphome" data-maphome>' +
      '<div class="mapworld" data-mapworld><img src="assets/img/map-narae.svg" alt="" draggable="false">' + markers + (mapUI.me ? '<span class="me-dot" style="left:' + CX + 'px;top:' + (CY + 20) + 'px" aria-hidden="true"></span>' : '') + '</div>' +
      '<p class="sr">지도에 표시된 곳 ' + list.length + '곳. 표식 모양: 원은 이용 쉬움, 세모는 일부 불편, 사각은 이용 어려움.</p>' +
      mapHeader() +
      '<button type="button" class="icon-btn map-float" data-locate aria-label="현재 위치로 이동"><span class="disc">' + icon('locate', 20) + '</span></button>' +
      '<section class="listsheet" data-sheet aria-label="검색 결과">' +
      '<button type="button" class="sheet-handle" data-expand aria-label="목록으로 크게 보기"><span class="grip"></span><h2>편의시설 정보 ' + list.length + '곳</h2></button>' +
      '<div class="rows">' + rows + '</div></section>' +
      '<div data-preview-slot></div>' +
      '</div>' + tabbar(USER_TABS, 'map') + '</div>';
    return { html: html, after: afterMap };
  }
  function layoutMap() {
    var home = $('[data-maphome]'); if (!home) return;
    var head = $('[data-maphead]', home), sh = $('[data-sheet]', home), world = $('[data-mapworld]', home);
    var H = home.clientHeight, W = home.clientWidth, hb = head.offsetHeight;
    var peekTop = Math.max(Math.round(H * 0.56), hb + 250);
    peekTop = Math.min(peekTop, H - 64);
    sh.style.top = peekTop + 'px';
    var pv = $('[data-preview]', home);
    var bandBottom = peekTop;
    if (pv) { pv.style.maxHeight = Math.max(200, H - hb - 140) + 'px'; bandBottom = pv.offsetTop; sh.style.transform = 'translateY(' + (H - peekTop) + 'px)'; }
    else sh.style.transform = '';
    var cy = (hb + bandBottom) / 2;
    var bx = W / 2 - CX, by = cy - CY;
    var ms = $$('[data-marker]', world);
    ms.forEach(function (m) { m.style.visibility = ''; });
    var sel = pv && mapUI.sel ? $('[data-marker="' + mapUI.sel + '"]', world) : null;
    if (sel) {
      /* 미리보기가 열리면: 선택 마커가 머리(칩 줄)와 시트 사이 띠 안에 오고, 띠 안에 온전히 들어오는 주변 마커가 가장 많은 위치를 고른다 */
      var box = function (m) { var w = m.offsetWidth, h = m.offsetHeight; return { l: m.offsetLeft - w / 2, t: m.offsetTop - h / 2, r: m.offsetLeft + w / 2, b: m.offsetTop + h / 2 }; };
      var bs = ms.map(box), sb = box(sel), top = hb + 4, bot = bandBottom - 4, L = 8, R = W - 8, best = null;
      for (var oy = bot - sb.b; oy >= Math.min(top - sb.t, bot - sb.b); oy -= 4) {
        for (var ox = R - sb.r; ox >= L - sb.l; ox -= 4) {
          var n = 0;
          for (var i = 0; i < bs.length; i++) { var b = bs[i]; if (b.t + oy >= top && b.b + oy <= bot && b.l + ox >= L && b.r + ox <= R) n++; }
          var d = Math.abs(ox + (sb.l + sb.r) / 2 - W / 2) + Math.abs(oy + (sb.t + sb.b) / 2 - cy);
          if (!best || n > best.n || (n === best.n && d < best.d)) best = { n: n, d: d, x: ox, y: oy };
        }
      }
      if (best) { bx = best.x; by = best.y; }
      if (!mapUI.pan.x && !mapUI.pan.y) bs.forEach(function (b, k) {
        var t = b.t + by, bb = b.b + by, l = b.l + bx, r = b.r + bx;
        var inBand = t >= top && bb <= bot && l >= 0 && r <= W, out = bb <= hb || t >= bandBottom || r <= 0 || l >= W;
        if (!inBand && !out && ms[k] !== sel) ms[k].style.visibility = 'hidden';
      });
    }
    var tx = bx + mapUI.pan.x, ty = by + mapUI.pan.y;
    world.style.transform = 'translate(' + Math.round(tx) + 'px,' + Math.round(ty) + 'px)';
    var loc = $('[data-locate]', home);
    loc.style.top = (bandBottom - 56) + 'px';
    loc.hidden = !!pv;
  }
  function afterMap(view) {
    var home = $('[data-maphome]', view);
    if (mapUI.sel) mountPreview(mapUI.sel, true);
    layoutMap();
    $$('[data-marker]', home).forEach(function (m) {
      m.addEventListener('click', function () { selectMarker(m.getAttribute('data-marker')); });
    });
    bindMapHeader(home);
    $('[data-expand]', home).addEventListener('click', function () { go('#/list'); });
    var sh = $('[data-sheet]', home), sy = null;
    sh.addEventListener('pointerdown', function (e) { sy = e.clientY; });
    sh.addEventListener('pointerup', function (e) { if (sy !== null && sy - e.clientY > 40) go('#/list'); sy = null; });
    $('[data-locate]', home).addEventListener('click', function () { mapUI.pan = { x: 0, y: 0 }; mapUI.me = true; render(); toast('현재 위치: 나래구 중앙동(샘플 위치)'); });
    var rl = $('[data-relax]', home); if (rl) rl.addEventListener('click', relaxFilter);
    /* 지도 끌어 옮기기 */
    var world = $('[data-mapworld]', home), drag = null;
    home.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button, a, [data-sheet], [data-preview], .maphead')) return;
      drag = { x: e.clientX, y: e.clientY, px: mapUI.pan.x, py: mapUI.pan.y };
    });
    home.addEventListener('pointermove', function (e) {
      if (!drag) return;
      mapUI.pan.x = Math.max(-260, Math.min(260, drag.px + e.clientX - drag.x));
      mapUI.pan.y = Math.max(-260, Math.min(260, drag.py + e.clientY - drag.y));
      layoutMap();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { home.addEventListener(ev, function () { drag = null; }); });
  }
  function bindMapHeader(scope) {
    $('[data-open-filter]', scope).addEventListener('click', openFilter);
    $('[data-open-filter-chip]', scope).addEventListener('click', function () { openFilter('level'); });
    $('[data-open-type-chip]', scope).addEventListener('click', function () { openFilter('type'); });
    fitChips(scope);
    $('[data-voice]', scope).addEventListener('click', openVoice);
    $('[data-search-pill]', scope).addEventListener('click', openSearch);
    $$('[data-fac-chip]', scope).forEach(function (c) {
      c.addEventListener('click', function () {
        var id = c.getAttribute('data-fac-chip'), i = S.filters.fac.indexOf(id);
        if (i >= 0) S.filters.fac.splice(i, 1); else S.filters.fac.push(id);
        save(); keepChipScroll(render);
      });
    });
    $$('[data-type-chip]', scope).forEach(function (c) {
      c.addEventListener('click', function () {
        var id = c.getAttribute('data-type-chip'), i = S.filters.types.indexOf(id);
        if (i >= 0) S.filters.types.splice(i, 1); else S.filters.types.push(id);
        save(); keepChipScroll(render);
      });
    });
  }
  /* 칩 줄은 앱 화면 폭 안에 들어가는 칩만 보인다(나머지 편의시설은 검색 조건 시트에서 고름) */
  function fitChips(scope) {
    var row = $('.chips', scope); if (!row) return;
    var max = row.clientWidth - parseFloat(getComputedStyle(row).paddingRight || 0), out = false;
    $$('[data-fac-chip]', row).forEach(function (c) { c.hidden = false; });
    $$('[data-fac-chip]', row).forEach(function (c) {
      if (out || c.offsetLeft + c.offsetWidth > max) { out = true; c.hidden = true; }
    });
  }
  function keepChipScroll(fn) {
    var c = $('.chips'), x = c ? c.scrollLeft : 0, fid = document.activeElement && (document.activeElement.getAttribute('data-fac-chip') || document.activeElement.getAttribute('data-type-chip'));
    fn();
    var c2 = $('.chips'); if (c2) c2.scrollLeft = x;
    if (fid) { var b = $('[data-fac-chip="' + fid + '"], [data-type-chip="' + fid + '"]'); if (b) b.focus({ preventScroll: true }); }
  }
  function selectMarker(id) {
    mapUI.sel = mapUI.sel === id ? null : id;
    mapUI.pan = { x: 0, y: 0 };
    $$('[data-marker]').forEach(function (m) { m.setAttribute('aria-pressed', String(m.getAttribute('data-marker') === mapUI.sel)); });
    var slot = $('[data-preview-slot]'); slot.innerHTML = '';
    if (mapUI.sel) mountPreview(mapUI.sel);
    layoutMap();
  }

  /* 건물 미리보기(시트형) */
  function previewHTML(p) {
    var biz = p.biz ? '<p class="t-small sub" style="margin-top:4px">같은 건물 업소 ' + p.biz + '곳 · ' + esc(p.bizList[0]) + ' 외 ' + (p.biz - 1) + '곳</p>' : '';
    var actions = '<div class="pv-actions"><a class="btn btn-primary" style="flex:1" href="#/place/' + p.id + '" data-open-detail>자세히 보기</a>' +
      '<button type="button" class="btn btn-outline" data-route="' + p.id + '">' + icon('route', 18) + '길찾기</button></div>';
    var close = '<button type="button" class="icon-btn pv-close" data-pv-close aria-label="미리보기 닫기"><span class="disc">' + icon('close', 16) + '</span></button>';
    var wings = p.wings.map(function (w) {
      return '<li class="pv-wing"><div class="pv-wing-h"><h4>' + esc(w.name) + '</h4><span class="t-small sub">' + esc(w.floors) + '</span></div>' +
        '<ul class="pv-facs">' + ['entrance', 'elevator', 'toilet', 'parking'].map(function (k) {
          var st = w.status[k];
          return '<li class="pv-fac' + (st === 'na' ? ' is-na' : '') + '">' + icon(D.FAC[k].icon, 20) + statusMark(st, 14) +
            '<span class="pv-fac-n">' + D.FAC[k].short + '</span>' + (st === 'unfit' ? '<span class="pv-fac-s">부적합</span>' : '<span class="sr"> ' + D.STATUS[st] + '</span>') + '</li>';
        }).join('') + '</ul></li>';
    }).join('');
    return '<section class="listsheet pv-a" data-preview aria-label="' + esc(p.name) + ' 미리보기">' +
      '<div class="sheet-handle" style="min-height:22px;padding-top:8px" aria-hidden="true"><span class="grip" style="margin-bottom:0"></span></div>' + close +
      '<div class="pv-body"><div class="pv-top"><span class="thumb">' + pic(p.photos[0].img, ' alt=""', '', 1) + '</span><div style="min-width:0"><h2 class="pv-name">' + esc(p.name) + '</h2>' +
      '<p class="t-small sub" style="margin-top:2px">' + esc(p.typeName) + ' · ' + distText(p.dist) + '</p><div style="margin-top:8px">' + lvTag(p.level) + '</div></div></div>' + biz +
      '<h3 class="pv-sec">동별 편의시설</h3><ul>' + wings + '</ul>' + actions + '</div></section>';
  }
  function mountPreview(id, noFocus) {
    var p = place(id), slot = $('[data-preview-slot]');
    slot.innerHTML = previewHTML(p);
    var pv = $('[data-preview]', slot);
    $('[data-pv-close]', pv).addEventListener('click', function () { selectMarker(id); var m = $('[data-marker="' + id + '"]'); if (m) m.focus(); });
    $$('[data-route]', pv).forEach(function (b) { b.addEventListener('click', function () { openRoute(place(b.getAttribute('data-route'))); }); });
    if (!noFocus) setTimeout(function () { var f = $('[data-open-detail]', pv); if (f) f.focus({ preventScroll: true }); }, 0);
  }

  /* ───────── 목록 ───────── */
  function viewList() {
    var list = results();
    var html = '<div class="page listpage"><header class="maphead" data-maphead style="position:relative">' + mapHeader().replace(/^<header class="maphead" data-maphead>/, '').replace(/<\/header>$/, '') + '</header>' +
      '<div class="scroll" data-list-scroll><section data-sheet aria-label="검색 결과"><div class="list-head"><h2 class="t-list" style="font-weight:600">편의시설 정보 ' + list.length + '곳</h2><span class="t-caption sub">가까운 순</span></div>' +
      (list.length ? list.map(function (p) { return placeRow(p); }).join('') : emptyResults()) + '<div style="height:104px" aria-hidden="true"></div></section></div>' +
      '<div class="float-center" style="bottom:' + 'calc(16px + 0px)' + '"><a class="float-pill" href="#/map" data-to-map>' + icon('map', 16) + '지도 보기</a></div>' +
      '</div>';
    html = html.replace('</div><div class="float-center"', '</div><div class="float-center"');
    return {
      html: html.replace(/<\/div>$/, tabbar(USER_TABS, 'list') + '</div>'),
      after: function (view) {
        bindMapHeader(view);
        var rl = $('[data-relax]', view); if (rl) rl.addEventListener('click', relaxFilter);
        var sc = $('[data-list-scroll]', view), fl = $('.float-center', view), tb = $('.tabbar', view);
        fl.style.bottom = (tb.offsetHeight + 16) + 'px';
        sc.scrollTop = mapUI.listScroll || 0;
        sc.addEventListener('scroll', function () { mapUI.listScroll = sc.scrollTop; });
      }
    };
  }

  /* ───────── 검색 조건 시트 ───────── */
  function openFilter(focusSec) {
    var f = JSON.parse(JSON.stringify(S.filters));
    function body() {
      return '<div class="sheet-sec"><h2>편의시설 종류</h2><div class="tiles">' + FILTER_FAC.map(function (x) {
        var on = f.fac.indexOf(x.id) >= 0;
        return '<button type="button" class="tile" data-filter-tile="' + x.id + '" aria-pressed="' + on + '"><span class="tbox">' + icon(x.icon, 36) + '<span class="tcheck">' + icon('check', 14) + '</span></span><span class="tname">' + x.name + '</span></button>';
      }).join('') + '</div></div>' +
        '<div class="sheet-sec" data-sec-level><h2>이용 편의성</h2><div class="seg" role="group" aria-label="이용 편의성">' +
        [['all', '전체', ''], ['some', '일부 불편까지', levelMark('some')], ['easy', '이용 쉬움만', levelMark('easy')]].map(function (o) {
          return '<button type="button" data-level="' + o[0] + '" aria-pressed="' + (f.level === o[0]) + '">' + o[2] + o[1] + '</button>';
        }).join('') + '</div><p class="t-small sub" style="margin-top:12px">' + levelMark('easy') + ' 이용 쉬움 · ' + levelMark('some') + ' 일부 불편 · ' + levelMark('hard') + ' 이용 어려움</p></div>' +
        '<div class="sheet-sec" data-sec-type><h2>시설 유형</h2><div class="chipset">' + D.TYPES.map(function (t) {
          var on = f.types.indexOf(t.id) >= 0;
          return '<button type="button" class="chip" data-ftype="' + t.id + '" aria-pressed="' + on + '"><span>' + (on ? icon('check', 14) : '') + t.name + '</span></button>';
        }).join('') + '</div></div>' +
        '<div class="sheet-sec"><h2>거리</h2><div class="seg" role="group" aria-label="거리">' +
        [['all', '전체'], ['300', '300m'], ['500', '500m'], ['1000', '1km']].map(function (o) {
          return '<button type="button" data-dist="' + o[0] + '" aria-pressed="' + (f.dist === o[0]) + '">' + o[1] + '</button>';
        }).join('') + '</div></div>';
    }
    function foot() {
      var n = results(f).length;
      return '<button type="button" class="btn-text" data-clear>전체 해제</button>' +
        (n ? '' : '<span class="zero-note" role="status">' + statusMark('unfit', 14) + '맞는 곳 없음</span>') +
        '<button type="button" class="btn btn-primary" data-apply>' + n + '곳 보기</button>';
    }
    var L = openLayer('<div class="sheet full" data-filter-sheet role="dialog" aria-modal="true" aria-labelledby="fs-t">' +
      '<div class="sheet-head"><h1 id="fs-t">검색 조건</h1><button type="button" class="icon-btn" data-close aria-label="닫기"><span class="disc">' + icon('close', 18) + '</span></button></div>' +
      '<div class="sheet-body" data-fbody>' + body() + '</div><div class="sheet-foot" data-ffoot>' + foot() + '</div></div>');
    function refresh(keepFocusSel) {
      var b = $('[data-fbody]', L), st = b.scrollTop;
      b.innerHTML = body(); b.scrollTop = st;
      $('[data-ffoot]', L).innerHTML = foot();
      bind();
      if (keepFocusSel) { var el = $(keepFocusSel, L); if (el) el.focus({ preventScroll: true }); }
    }
    function bind() {
      $$('[data-filter-tile]', L).forEach(function (t) { t.onclick = function () { var id = t.getAttribute('data-filter-tile'), i = f.fac.indexOf(id); if (i >= 0) f.fac.splice(i, 1); else f.fac.push(id); refresh('[data-filter-tile="' + id + '"]'); }; });
      $$('[data-level]', L).forEach(function (t) { t.onclick = function () { f.level = t.getAttribute('data-level'); refresh('[data-level="' + f.level + '"]'); }; });
      $$('[data-ftype]', L).forEach(function (t) { t.onclick = function () { var id = t.getAttribute('data-ftype'), i = f.types.indexOf(id); if (i >= 0) f.types.splice(i, 1); else f.types.push(id); refresh('[data-ftype="' + id + '"]'); }; });
      $$('[data-dist]', L).forEach(function (t) { t.onclick = function () { f.dist = t.getAttribute('data-dist'); refresh('[data-dist="' + f.dist + '"]'); }; });
      $('[data-clear]', L).onclick = function () { f = { level: 'all', fac: [], types: [], dist: 'all' }; refresh('[data-clear]'); };
      $('[data-apply]', L).onclick = function () {
        S.filters = f; save(); closeLayer(true); mapUI.listScroll = 0; render();
        toast('조건에 맞는 곳 ' + results().length + '곳을 보여 드려요');
      };
    }
    bind();
    if (focusSec === 'type') { var st = $('[data-sec-type]', L); setTimeout(function () { $('[data-fbody]', L).scrollTop = st.offsetTop - 8; }, 260); }
    if (focusSec === 'level') { var s = $('[data-sec-level]', L); setTimeout(function () { $('[data-fbody]', L).scrollTop = s.offsetTop - 8; }, 260); }
  }

  /* ───────── 음성 검색 ───────── */
  var voiceTimer;
  function openVoice() {
    var heard = '중앙동 근처 장애인 화장실 있는 곳';
    var L = openLayer(sheet('음성 검색', '<div class="voice" data-voice-body><div class="mic-ring listening">' + icon('mic', 36) + '</div>' +
      '<p class="t-sheet-section" role="status">듣고 있어요</p><p class="t-small sub">예: 「시청 근처 장애인 화장실 있는 곳」</p></div>',
      '<button type="button" class="btn btn-outline btn-block" data-close>취소</button>'), { onClose: function () { clearTimeout(voiceTimer); } });
    clearTimeout(voiceTimer);
    voiceTimer = setTimeout(function () {
      if (!document.contains(L)) return;
      var f = { level: 'all', fac: ['toilet'], types: [], dist: '1000' };
      var n = results(f).length;
      $('[data-voice-body]', L).innerHTML = '<div class="mic-ring">' + icon('mic', 36) + '</div><p class="t-small sub" role="status">이렇게 들었어요</p><p class="heard">「' + heard + '」</p>' +
        '<p class="t-small">조건: 장애인 화장실 · 1km 안 → <b>' + n + '곳</b></p>';
      $('.sheet-foot', L).innerHTML = '<button type="button" class="btn btn-outline" data-retry>다시 말하기</button><button type="button" class="btn btn-primary" style="flex:1" data-voice-apply>' + n + '곳 보기</button>';
      $('[data-retry]', L).onclick = openVoice;
      $('[data-voice-apply]', L).onclick = function () { S.filters = f; S.query = ''; save(); closeLayer(true); mapUI.listScroll = 0; go('#/list'); toast('「' + heard + '」 결과 ' + n + '곳'); };
      $('[data-voice-apply]', L).focus();
    }, 2000);
  }

  /* ───────── 검색 ───────── */
  function openSearch() {
    var L = openLayer('<div class="sheet full" role="dialog" aria-modal="true" aria-label="검색">' +
      '<div class="sheet-head" style="padding:0 12px 0 64px;justify-content:flex-start"><button type="button" class="icon-btn left" data-close aria-label="닫기" style="position:absolute;left:12px;top:10px"><span class="disc">' + icon('chevronLeft', 18) + '</span></button>' +
      '<form data-sform style="flex:1;padding:8px 0"><div class="inbox" style="min-height:48px;border-radius:24px">' + icon('search', 18) + '<input type="search" autofocus data-sinput placeholder="건물·업소·편의시설 이름" aria-label="검색어" value="' + esc(S.query) + '" style="margin-left:8px"></div></form></div>' +
      '<div class="sheet-body" data-sres></div></div>');
    var input = $('[data-sinput]', L), box = $('[data-sres]', L);
    function draw() {
      var q = input.value.trim();
      var hits = D.PLACES.filter(function (p) { return !q || (p.name + p.typeName + p.addr + (p.bizList || []).join('')).indexOf(q) >= 0; });
      box.innerHTML = '<div class="sheet-sec" style="padding-bottom:8px"><h2 style="margin-bottom:12px">편의시설로 찾기</h2><div class="chipset">' + FILTER_FAC.map(function (x) { return '<button type="button" class="chip" data-sfac="' + x.id + '"><span>' + icon(x.icon, 14) + x.name + '</span></button>'; }).join('') + '</div></div>' +
        '<div class="sheet-sec" style="padding-left:0;padding-right:0"><h2 style="padding:0 var(--pad);margin-bottom:4px">' + (q ? '「' + esc(q) + '」 검색 결과 ' + hits.length + '곳' : '나래구 중앙동 주변') + '</h2>' +
        (hits.length ? hits.map(function (p) { return placeRow(p); }).join('') : '<p class="t-small sub" style="padding:16px var(--pad)">찾는 이름이 없어요. 편의시설 종류로 찾아보세요.</p>') + '</div>';
      $$('[data-sfac]', box).forEach(function (b) {
        b.onclick = function () { S.query = ''; S.filters = { level: 'all', fac: [b.getAttribute('data-sfac')], types: [], dist: 'all' }; save(); closeLayer(true); go('#/list'); };
      });
      $$('[data-place-row]', box).forEach(function (a) { a.addEventListener('click', function () { closeLayer(true); }); });
    }
    input.addEventListener('input', draw);
    $('[data-sform]', L).addEventListener('submit', function (e) { e.preventDefault(); S.query = input.value.trim(); save(); closeLayer(true); mapUI.listScroll = 0; go('#/list'); });
    draw();
  }

  /* ───────── 길찾기 ───────── */
  function openRoute(p) {
    var mode = 'wheel';
    function body() {
      var m = Math.max(4, Math.round(p.dist / 60));
      var sum = mode === 'wheel'
        ? '<p class="t-body-strong">약 ' + distText(p.dist) + ' · 휠체어 ' + m + '분</p><p class="t-small sub">계단 없는 길 · 경사 구간 1곳(기울기 1/15)</p>' +
          '<ol class="route-sum" style="margin-top:16px"><li class="route-step">' + icon('pin', 20) + '<span>현재 위치(나래구 중앙동)에서 출발</span></li><li class="route-step">' + icon('wheelchair', 20) + '<span>중앙로 횡단보도(음향 신호기) 건너기</span></li><li class="route-step">' + icon('path', 20) + '<span>' + esc(p.name) + ' 정문 경사로로 들어가기</span></li></ol>'
        : '<p class="t-body-strong">약 ' + (m + 6) + '분 · 저상버스 1회</p><p class="t-small sub">' + esc(p.nearby[0].text) + ' 하차 후 ' + p.nearby[0].dist + '</p>' +
          '<ol class="route-sum" style="margin-top:16px"><li class="route-step">' + icon('bus', 20) + '<span>저상버스 12번 · 2정거장</span></li><li class="route-step">' + icon('walk', 20) + '<span>정류장에서 ' + esc(p.name) + '까지 ' + p.nearby[0].dist + '</span></li></ol>';
      return '<div class="sheet-sec"><div class="near-row" style="min-height:24px">' + icon('locate', 20) + '<span>출발: 현재 위치(나래구 중앙동)</span></div><div class="near-row" style="min-height:24px;margin-top:8px">' + icon('pin', 20) + '<span>도착: ' + esc(p.name) + '</span></div>' +
        '<div class="seg" style="margin-top:20px" role="group" aria-label="이동 방법"><button type="button" data-mode="wheel" aria-pressed="' + (mode === 'wheel') + '">' + icon('wheelchair', 18) + '휠체어 경로</button><button type="button" data-mode="bus" aria-pressed="' + (mode === 'bus') + '">' + icon('bus', 18) + '대중교통</button></div>' +
        '<div style="margin-top:20px" aria-live="polite">' + sum + '</div></div>' +
        '<div class="sheet-sec"><h2>길 안내 앱으로 열기</h2>' +
        '<button type="button" class="app-row" data-app="카카오맵 길찾기"><span class="app-ic">' + icon('route', 22) + '</span><span><span class="t-body-strong" style="display:block">카카오맵 길찾기</span><span class="t-small sub">같은 경로로 안내 시작</span></span>' + icon('chevronRight', 18, 'chev') + '</button>' +
        '<button type="button" class="app-row" data-app-map><span class="app-ic">' + icon('map', 22) + '</span><span><span class="t-body-strong" style="display:block">이 앱 지도에서 보기</span><span class="t-small sub">출발 위치와 도착 건물 표시</span></span>' + icon('chevronRight', 18, 'chev') + '</button></div>';
    }
    var L = openLayer(sheet('길찾기', '<div data-rbody>' + body() + '</div>'));
    function bind() {
      $$('[data-mode]', L).forEach(function (b) { b.onclick = function () { mode = b.getAttribute('data-mode'); $('[data-rbody]', L).innerHTML = body(); bind(); $('[data-mode="' + mode + '"]', L).focus(); }; });
      $('[data-app]', L).onclick = function () { closeLayer(); toast('카카오맵 길찾기로 경로를 넘겼어요'); };
      $('[data-app-map]', L).onclick = function () { closeLayer(true); mapUI.sel = p.id; mapUI.me = true; mapUI.pan = { x: 0, y: 0 }; go('#/map'); };
    }
    bind();
  }

  /* ───────── 시설 상세 ───────── */
  function facItem(p, k, idx) {
    var st = p.status[k], d = p.detail[k], id = 'fp-' + k;
    return '<li class="fac" data-facility-item="' + k + '">' +
      '<button type="button" class="fac-btn" data-survey-toggle aria-expanded="false" aria-controls="' + id + '">' + icon(D.FAC[k].icon, 24) +
      '<span class="fac-txt"><span class="fac-name' + (st === 'na' ? ' is-na' : '') + '">' + D.FAC[k].name + '</span><span class="fac-meas">' + esc(d.measure) + '</span></span>' +
      '<span class="st st-' + st + '">' + statusMark(st) + '<span data-status-label>' + D.STATUS[st] + '</span></span>' + icon('chevronDown', 18, 'chev') + '</button>' +
      '<div class="fac-panel" id="' + id + '" hidden><dl><dt>조사 결과</dt><dd>' + esc(d.measure) + '</dd><dt>기준</dt><dd>' + esc(d.rule) + '</dd>' + (d.note ? '<dt>메모</dt><dd>' + esc(d.note) + '</dd>' : '') + '<dt>조사일</dt><dd class="tnum">' + surveyedOf(p) + '</dd></dl>' +
      (d.photo ? '<button type="button" class="ph" data-view-photo="' + d.photo + '" aria-label="' + D.FAC[k].name + ' 사진 크게 보기">' + pic(d.photo, ' alt=""', '', 1) + '</button>' : '') + '</div></li>';
  }
  function bindFacToggles(scope, p) {
    $$('[data-survey-toggle]', scope).forEach(function (b) {
      b.addEventListener('click', function () {
        var open = b.getAttribute('aria-expanded') === 'true';
        b.setAttribute('aria-expanded', String(!open));
        $('#' + b.getAttribute('aria-controls'), scope).hidden = open;
      });
    });
    $$('[data-view-photo]', scope).forEach(function (b) {
      b.addEventListener('click', function () { openViewer(b.getAttribute('data-view-photo'), p); });
    });
  }
  function openViewer(name, p, caption) {
    var ph = null; (p.photos || []).forEach(function (x) { if (x.img === name) ph = x; });
    var cap = caption || (ph ? ph.alt : p.name);
    openLayer('<div class="viewer" role="dialog" aria-modal="true" aria-label="사진 크게 보기"><div class="v-top"><span class="t-small">' + esc(p.name) + '</span><button type="button" class="icon-btn" data-close aria-label="닫기"><span class="disc">' + icon('close', 18) + '</span></button></div>' +
      '<div class="v-img">' + pic(name, ' alt="' + esc(cap) + '"', 'v-crop', 0) + '</div><p class="v-cap">' + esc(cap) + ' · 조사일 ' + surveyedOf(p) + '</p></div>', { noScrim: true });
  }
  function viewDetail(p) {
    var saved = S.saved.indexOf(p.id) >= 0;
    var nPh = p.photos.length;
    var hero = '<div class="hero" data-hero aria-roledescription="사진 넘기기" aria-label="' + esc(p.name) + ' 사진">' +
      '<div class="hero-track" data-track>' + p.photos.map(function (ph, i) { return pic(ph.img, ' alt="' + esc(ph.alt) + '"' + (i ? ' aria-hidden="true"' : ''), '', 390 / 371); }).join('') + '</div>' +
      '<button type="button" class="icon-btn hero-nav prev" data-photo-prev aria-label="이전 사진" disabled><span class="disc">' + icon('chevronLeft', 16) + '</span></button>' +
      '<button type="button" class="icon-btn hero-nav next" data-photo-next aria-label="다음 사진"' + (nPh < 2 ? ' disabled' : '') + '><span class="disc">' + icon('chevronRight', 16) + '</span></button>' +
      '<button type="button" class="counter-btn" data-open-tour aria-label="공간별 사진 모두 보기"><span class="counter tnum" data-photo-counter>1 / ' + nPh + '</span></button></div>';
    var top = '<div class="detail-top" data-detail-top><button type="button" class="icon-btn" data-back aria-label="뒤로"><span class="disc">' + icon('arrowLeft', 18) + '</span></button>' +
      '<div class="right"><button type="button" class="icon-btn" data-share aria-label="공유"><span class="disc">' + icon('share', 18) + '</span></button>' +
      '<button type="button" class="icon-btn" data-save aria-pressed="' + saved + '" aria-label="' + (saved ? '저장됨, 저장 해제' : '저장') + '"><span class="disc">' + icon(saved ? 'bookmarkFill' : 'bookmark', 18) + '</span></button></div></div>';
    var hl = D.HIGHLIGHT.map(function (k) {
      var st = p.status[k];
      return '<li class="hl">' + icon(D.FAC[k].icon, 24) + '<span style="display:flex;flex-direction:column;gap:2px;min-width:0"><span class="hl-name' + (st === 'na' ? ' sub' : '') + '"' + (st === 'na' ? ' style="text-decoration:line-through"' : '') + '>' + D.FAC[k].name + '</span>' + stLabel(st) + '</span></li>';
    }).join('');
    var wings = p.wings.map(function (w) {
      var ks = ['entrance', 'elevator', 'toilet', 'parking'];
      var bad = ks.filter(function (k) { return w.status[k] === 'unfit'; }).map(function (k) { return D.FAC[k].short; });
      var none = ks.filter(function (k) { return w.status[k] === 'na'; }).map(function (k) { return D.FAC[k].short; });
      var note = (bad.length ? '<span class="wn-bad">부적합 ' + bad.join('·') + '</span>' : '') + (none.length ? '<span>없음 ' + none.join('·') + '</span>' : '') + (!bad.length && !none.length ? '<span>4항목 모두 적합</span>' : '');
      return '<li class="wing"><div class="wing-h"><h3>' + esc(w.name) + '</h3><span class="t-small sub">' + esc(w.floors) + '</span></div><div class="wing-dots">' +
        ks.map(function (k) {
          var st = w.status[k];
          return '<span class="wd wd-' + st + '" title="' + D.FAC[k].name + ' ' + D.STATUS[st] + '">' + icon(D.FAC[k].icon, 20) + statusMark(st, 12) + '<span class="sr">' + D.FAC[k].name + ' ' + D.STATUS[st] + '</span></span>';
        }).join('') + '</div><p class="wing-note">' + note + '</p></li>';
    }).join('');
    var okKeys = D.FAC_ORDER.filter(function (k) { return p.status[k] !== 'na'; });
    var naKeys = D.FAC_ORDER.filter(function (k) { return p.status[k] === 'na'; });
    okKeys.sort(function (a, b) { return (p.status[a] === 'unfit' ? 0 : 1) - (p.status[b] === 'unfit' ? 0 : 1); });
    var biz = p.biz ? '<p class="t-small sub">같은 건물 업소 ' + p.biz + '곳: ' + p.bizList.map(esc).join(', ') + '</p>' : '';
    var html = '<div class="page detail" data-place-detail="' + p.id + '">' + top + '<div class="scroll" data-dscroll>' + hero +
      '<div class="sheet-over"><div class="title-block"><h1>' + esc(p.name) + '</h1><p class="t-small sub">' + esc(p.typeName) + ' · ' + esc(p.addr) + '</p>' +
      '<div class="lvline">' + lvTag(p.level) + '<span class="t-small sub tnum">조사일 ' + surveyedOf(p) + '</span></div>' + biz + '</div>' +
      '<div class="divider"></div><ul class="hl-grid" aria-label="핵심 편의시설">' + hl + '</ul>' +
      '<div class="divider"></div><div class="info-row"><span class="avatar">' + icon('clipboard', 20) + '</span><div><p class="t-body-strong">한빛 무장애정보센터 현장조사</p><p class="t-small sub tnum">' + surveyedOf(p) + ' 조사 · 편의시설 ' + D.FAC_ORDER.length + '항목 확인</p></div></div>' +
      '<div class="divider"></div><section class="section" style="padding-left:0;padding-right:0"><h2 class="t-section section-title pad">동별 편의시설</h2><ul class="hscroll wing-cards">' + wings + '</ul></section>' +
      '<div class="divider"></div><section class="section"><h2 class="t-section section-title">건물 이용 안내</h2><p class="t-body more-text" data-more-text>' + esc(p.desc) + '</p><button type="button" class="btn-text" style="margin-top:8px;padding-left:0" data-more aria-expanded="false">더 보기</button></section>' +
      '<div class="divider"></div><section class="section" data-section="facilities"><h2 class="t-section section-title">항목별 조사내용</h2><p class="t-small sub" style="margin:-8px 0 8px">항목을 누르면 기준·메모·현장 사진을 볼 수 있어요</p>' +
      '<ul class="fac-list">' + okKeys.map(function (k, i) { return facItem(p, k, i); }).join('') + '</ul>' +
      (naKeys.length ? '<p class="subhead">해당 없는 편의시설</p><ul class="fac-list">' + naKeys.map(function (k, i) { return facItem(p, k, i); }).join('') + '</ul>' : '') +
      '<a class="btn btn-gray btn-block" style="margin-top:24px" href="#/place/' + p.id + '/facilities" data-show-all>조사내용 ' + D.FAC_ORDER.length + '항목 모두 보기</a></section>' +
      '<div class="divider"></div><section class="section"><h2 class="t-section section-title">위치</h2><div class="minimap" data-minimap><img src="assets/img/map-narae.svg" alt="" style="left:' + (195 - p.x) + 'px;top:' + (100 - p.y) + 'px"><span class="marker" style="left:50%;top:100px"><span class="pill">' + levelMark(p.level) + D.LEVEL_SHORT[p.level] + '</span></span></div>' +
      '<p class="t-body-strong" style="margin-top:16px">' + esc(p.addr) + '</p><ul style="margin-top:8px">' + p.nearby.map(function (n) { return '<li class="near-row">' + icon(n.icon, 20) + '<span>' + esc(n.text) + '</span><span class="d tnum">' + n.dist + '</span></li>'; }).join('') + '</ul></section>' +
      '<div class="divider"></div><section class="section"><h2 class="t-section section-title">알아두어야 할 사항</h2>' +
      '<button type="button" class="know-row" data-know="hours"><span class="kr-l">' + icon('clock', 24) + '<span><span class="t-body-strong" style="display:block">운영 시간</span><span class="t-small sub">' + esc(p.hours) + '</span></span></span>' + icon('chevronRight', 18, 'chev') + '</button>' +
      '<button type="button" class="know-row" data-know="phone"><span class="kr-l">' + icon('phone', 24) + '<span><span class="t-body-strong" style="display:block">문의 전화</span><span class="t-small sub tnum">' + esc(p.phone) + '</span></span></span>' + icon('chevronRight', 18, 'chev') + '</button>' +
      '<button type="button" class="know-row" data-know="fix"><span class="kr-l">' + icon('edit', 24) + '<span><span class="t-body-strong" style="display:block">정보 수정 요청</span><span class="t-small sub">현장과 다르면 알려 주세요</span></span></span>' + icon('chevronRight', 18, 'chev') + '</button>' +
      '</section><div style="height:16px"></div></div></div>' +
      '<div class="bottombar"><div class="bb-l"><span class="t-caption sub">이용 편의성</span><span class="bb-big lv-' + p.level + '">' + levelMark(p.level, 14) + D.LEVEL[p.level] + '</span></div>' +
      '<button type="button" class="btn btn-primary btn-pill" data-route="' + p.id + '">' + icon('route', 18) + '길찾기</button></div>';
    html = '<div class="page" style="display:flex;flex-direction:column">' + html + '</div>';
    return {
      html: html,
      after: function (view) {
        var idx = 0, track = $('[data-track]', view), counter = $('[data-photo-counter]', view);
        var prev = $('[data-photo-prev]', view), next = $('[data-photo-next]', view);
        function show(i) {
          idx = Math.max(0, Math.min(nPh - 1, i));
          track.style.transform = 'translateX(' + (-100 * idx) + '%)';
          $$('img', track).forEach(function (im, k) { if (k === idx) im.removeAttribute('aria-hidden'); else im.setAttribute('aria-hidden', 'true'); });
          counter.textContent = (idx + 1) + ' / ' + nPh;
          prev.disabled = idx === 0; next.disabled = idx === nPh - 1;
        }
        prev.addEventListener('click', function () { show(idx - 1); });
        next.addEventListener('click', function () { show(idx + 1); });
        $('[data-open-tour]', view).addEventListener('click', function () { go('#/place/' + p.id + '/photos'); });
        var hero = $('[data-hero]', view), sx = null;
        hero.addEventListener('pointerdown', function (e) { sx = e.clientX; });
        hero.addEventListener('pointerup', function (e) {
          if (sx === null) return; var dx = e.clientX - sx; sx = null;
          if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
          else if (!e.target.closest('button')) go('#/place/' + p.id + '/photos');
        });
        $('[data-back]', view).addEventListener('click', function () { back('#/map'); });
        $('[data-share]', view).addEventListener('click', function () { openShare(p); });
        $('[data-save]', view).addEventListener('click', function () { toggleSave(p, view); });
        $$('[data-route]', view).forEach(function (b) { b.addEventListener('click', function () { openRoute(p); }); });
        bindFacToggles(view, p);
        var mb = $('[data-more]', view);
        mb.addEventListener('click', function () { var t = $('[data-more-text]', view), o = t.classList.toggle('open'); mb.textContent = o ? '접기' : '더 보기'; mb.setAttribute('aria-expanded', String(o)); });
        $$('[data-know]', view).forEach(function (b) { b.addEventListener('click', function () { openKnow(p, b.getAttribute('data-know')); }); });
        /* 위로 밀리면 머리 버튼 바탕을 흰색으로 */
        var sc = $('[data-dscroll]', view), topEl = $('[data-detail-top]', view);
        sc.addEventListener('scroll', function () { topEl.classList.toggle('solid', sc.scrollTop > hero.offsetHeight - 80); });
      }
    };
  }
  function toggleSave(p, scope) {
    var i = S.saved.indexOf(p.id), b = $('[data-save]', scope);
    if (i >= 0) {
      S.saved.splice(i, 1); save();
      toast('저장에서 뺐어요', { label: '되돌리기', fn: function () { if (S.saved.indexOf(p.id) < 0) S.saved.unshift(p.id); save(); if (current !== 'saved') render(); else render(); } });
    } else {
      S.saved.unshift(p.id);
      var first = !S.savedHintShown; S.savedHintShown = true; save();
      toast(first ? '저장했어요. 저장 탭에서 다시 볼 수 있어요' : '저장했어요');
    }
    if (b) {
      var on = S.saved.indexOf(p.id) >= 0;
      b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? '저장됨, 저장 해제' : '저장');
      $('.disc', b).innerHTML = icon(on ? 'bookmarkFill' : 'bookmark', 18);
    }
  }
  function openShare(p) {
    var L = openLayer(sheet('공유', '<div class="sheet-sec" style="padding-top:8px">' +
      '<div style="display:flex;gap:14px;align-items:center;padding:8px 0 16px"><span class="thumb">' + pic(p.photos[0].img, ' alt=""', '', 1) + '</span><span><span class="t-body-strong" style="display:block">' + esc(p.name) + '</span><span class="t-small sub">' + esc(p.addr) + '</span></span></div>' +
      '<button type="button" class="app-row" data-sh="링크를 복사했어요"><span class="app-ic">' + icon('share', 22) + '</span><span class="t-body-strong">링크 복사</span></button>' +
      '<button type="button" class="app-row" data-sh="문자 보내기 화면을 열었어요"><span class="app-ic">' + icon('mail', 22) + '</span><span class="t-body-strong">문자로 보내기</span></button></div>'));
    $$('[data-sh]', L).forEach(function (b) { b.onclick = function () { closeLayer(); toast(b.getAttribute('data-sh')); }; });
  }
  function openKnow(p, k) {
    if (k === 'hours') {
      openLayer(sheet('운영 시간', '<div class="sheet-sec"><p class="t-body-strong">' + esc(p.name) + '</p><p class="t-body" style="margin-top:8px">' + esc(p.hours) + '</p><p class="t-small sub" style="margin-top:16px">공휴일·행사일 운영 시간은 문의 전화로 확인해 주세요.</p></div>'));
    } else if (k === 'phone') {
      var L = openLayer(sheet('문의 전화', '<div class="sheet-sec"><p class="t-body-strong">' + esc(p.name) + '</p><p class="t-section tnum" style="margin-top:8px">' + esc(p.phone) + '</p><p class="t-small sub" style="margin-top:8px">' + esc(p.hours) + '</p></div>', '<button type="button" class="btn btn-primary btn-block" data-call>' + icon('phone', 18) + '전화 걸기</button>'));
      $('[data-call]', L).onclick = function () { closeLayer(); toast(p.phone + ' 으로 전화를 연결해요'); };
    } else {
      var kinds = ['정보가 현장과 달라요', '사진이 오래됐어요', '새 편의시설이 생겼어요'], sel = 0;
      L = openLayer(sheet('정보 수정 요청', '<div class="sheet-sec"><p class="t-small sub">' + esc(p.name) + '</p><h2 style="margin-top:16px">무엇이 다른가요?</h2><div style="display:flex;flex-direction:column;gap:8px" role="radiogroup" aria-label="요청 종류">' +
        kinds.map(function (t, i) { return '<button type="button" class="seg" role="radio" aria-checked="' + (i === sel) + '" data-kind="' + i + '" style="justify-content:flex-start;padding:4px 12px;min-height:52px;align-items:center;gap:10px;' + (i === sel ? 'border:2px solid #222' : '') + '">' + statusMark(i === sel ? 'fit' : 'na', 16) + '<span class="t-body">' + t + '</span></button>'; }).join('') +
        '</div><h2 style="margin-top:24px">자세한 내용</h2><div class="inbox"><textarea data-fix-text aria-label="자세한 내용" placeholder="예: 정문 경사로 옆 계단에 손잡이가 새로 생겼어요"></textarea></div><p class="field-err" data-fix-err hidden>' + statusMark('unfit', 14) + '내용을 한 줄 이상 적어 주세요</p></div>',
        '<button type="button" class="btn btn-primary btn-block" data-fix-send>보내기</button>'));
      $$('[data-kind]', L).forEach(function (b) {
        b.onclick = function () {
          sel = +b.getAttribute('data-kind');
          $$('[data-kind]', L).forEach(function (x, i) { x.setAttribute('aria-checked', String(i === sel)); x.style.border = i === sel ? '2px solid #222' : ''; $('svg', x).outerHTML = statusMark(i === sel ? 'fit' : 'na', 16); });
        };
      });
      var ta = $('[data-fix-text]', L), err = $('[data-fix-err]', L);
      ta.addEventListener('input', function () { if (ta.value.trim()) { err.hidden = true; ta.parentNode.classList.remove('err'); } });
      $('[data-fix-send]', L).onclick = function () {
        if (!ta.value.trim()) { err.hidden = false; ta.parentNode.classList.add('err'); ta.focus(); return; }
        closeLayer(); toast('수정 요청을 보냈어요. 확인 후 반영할게요');
      };
    }
  }

  /* ───────── 사진 투어 ───────── */
  function viewTour(p) {
    var tiles = p.tour.map(function (t, i) {
      return '<button type="button" class="space-tile" data-space-tile="' + i + '" aria-label="' + D.SPACE[t.space] + '(으)로 스크롤 내리기"><span class="stimg">' + pic(t.big, ' alt=""', '', 1) + '</span>' +
        '<span class="stn">' + (t.status ? statusMark(t.status, 14) : '') + D.SPACE[t.space] + '</span></button>';
    }).join('');
    var secs = p.tour.map(function (t, i) {
      return '<section class="tour-sec" id="tour-' + i + '"><h2 class="t-section">' + D.SPACE[t.space] + '</h2>' +
        (t.status ? '<p class="tour-st">' + stLabel(t.status) + '</p>' : '<p class="tour-st t-small sub">' + esc(p.addr) + '</p>') +
        pic(t.big, ' alt="' + esc(t.alt[0]) + '" loading="lazy"', 'tour-big', 390 / 260) +
        (t.small.length ? '<div class="tour-small">' + t.small.map(function (s, k) { return pic(s, ' alt="' + esc(t.alt[k + 1] || '') + '" loading="lazy"', '', 4 / 3); }).join('') + '</div>' : '') +
        (t.status ? '<p class="tour-sum">' + esc(t.summary) + '</p>' : '') + '</section>';
    }).join('<div class="divider" style="margin-top:24px"></div>');
    var html = '<div class="page" data-photo-tour>' +
      '<div class="topbar"><button type="button" class="icon-btn" data-back aria-label="닫기">' + icon('chevronLeft', 22) + '</button><span class="tb-title sr">' + esc(p.name) + '</span><button type="button" class="icon-btn" data-share aria-label="공유">' + icon('share', 20) + '</button></div>' +
      '<div class="scroll" data-tscroll><h1 class="t-section pad" style="padding-top:8px;padding-bottom:4px">공간별 사진</h1><p class="t-small sub pad" style="margin-bottom:24px">' + esc(p.name) + ' · 조사일 ' + surveyedOf(p) + '</p>' +
      '<div class="hscroll tour-tiles">' + tiles + '</div><div class="divider" style="margin-top:32px"></div>' + secs + '<div style="height:120px"></div></div>' +
      '<div class="float-action"><button type="button" class="btn btn-primary" data-floating-action data-route="' + p.id + '">' + icon('route', 18) + '길찾기</button></div></div>';
    return {
      html: html,
      after: function (view) {
        $('[data-back]', view).addEventListener('click', function () { back('#/place/' + p.id); });
        $('[data-share]', view).addEventListener('click', function () { openShare(p); });
        $('[data-floating-action]', view).addEventListener('click', function () { openRoute(p); });
        var sc = $('[data-tscroll]', view);
        $$('[data-space-tile]', view).forEach(function (b) {
          b.addEventListener('click', function () {
            var t = $('#tour-' + b.getAttribute('data-space-tile'), view);
            sc.scrollTo({ top: t.offsetTop - 8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
            var h2 = $('h2', t); h2.setAttribute('tabindex', '-1'); h2.focus({ preventScroll: true });
          });
        });
      }
    };
  }

  /* ───────── 조사내용 전체 ───────── */
  function viewFacilities(p) {
    var groups = {};
    D.FAC_ORDER.forEach(function (k) { var s = D.FAC[k].space; (groups[s] = groups[s] || []).push(k); });
    var body = Object.keys(groups).map(function (s) {
      return '<section style="padding:24px var(--pad) 8px"><h2 class="t-sheet-section" style="margin-bottom:4px">' + D.SPACE[s] + '</h2><ul class="fac-list">' + groups[s].map(function (k) { return facItem(p, k).replace('data-facility-item', 'data-facility-row'); }).join('') + '</ul></section>';
    }).join('<div class="divider"></div>');
    var cnt = { fit: 0, unfit: 0, na: 0 };
    D.FAC_ORDER.forEach(function (k) { cnt[p.status[k]]++; });
    var html = '<div class="page" data-facilities><div class="topbar line"><button type="button" class="icon-btn" data-back aria-label="뒤로">' + icon('arrowLeft', 22) + '</button><span class="tb-title">' + esc(p.name) + '</span><span style="width:44px"></span></div>' +
      '<div class="scroll"><h1 class="t-section pad" style="padding-top:24px">조사내용</h1><p class="t-small sub pad tnum" style="margin-top:8px">조사일 ' + surveyedOf(p) + ' · 한빛 무장애정보센터</p>' +
      '<p class="pad" style="display:flex;gap:16px;flex-wrap:wrap;margin-top:16px">' + stLabel('fit').replace('</span></span>', ' ' + cnt.fit + '</span></span>') + stLabel('unfit').replace('</span></span>', ' ' + cnt.unfit + '</span></span>') + stLabel('na').replace('</span></span>', ' ' + cnt.na + '</span></span>') + '</p>' +
      '<p class="t-small sub pad" style="margin-top:12px">항목을 누르면 측정값·기준·사진을 볼 수 있어요.</p>' + body + '<div style="height:32px"></div></div></div>';
    return { html: html, after: function (view) { $('[data-back]', view).addEventListener('click', function () { back('#/place/' + p.id); }); bindFacToggles(view, p); } };
  }

  /* ───────── 저장 ───────── */
  function viewSaved() {
    var list = S.saved.map(place).filter(Boolean);
    var body = list.length ? '<p class="t-small sub pad" style="margin-bottom:8px">' + list.length + '곳 · 이 기기에 저장돼요</p>' + list.map(function (p) {
      return '<div class="saved-row">' + placeRow(p) + '<button type="button" class="icon-btn" data-unsave="' + p.id + '" aria-label="' + esc(p.name) + ' 저장 해제"><span class="disc">' + icon('bookmarkFill', 20) + '</span></button></div>';
    }).join('') : '<div class="pad" style="padding-top:24px"><h2 class="t-sheet-section" style="font-weight:600">저장한 곳이 없어요</h2><p class="t-small sub" style="margin-top:8px">시설 상세에서 북마크를 누르면 여기에 모여요.</p><a class="btn btn-primary" style="margin-top:24px;border-radius:8px" href="#/map">지도에서 찾기</a></div>';
    var html = '<div class="page" data-saved><div class="scroll"><div class="page-h1"><h1 class="t-display pad" style="padding-bottom:24px">저장</h1></div>' + body + '</div>' + tabbar(USER_TABS, 'saved') + '</div>';
    return {
      html: html, after: function (view) {
        $$('[data-unsave]', view).forEach(function (b) {
          b.addEventListener('click', function () {
            var id = b.getAttribute('data-unsave'), i = S.saved.indexOf(id), pos = i;
            S.saved.splice(i, 1); save(); render();
            toast('저장에서 뺐어요', { label: '되돌리기', fn: function () { S.saved.splice(pos, 0, id); save(); render(); } });
          });
        });
      }
    };
  }

  /* ───────── 내 정보 ───────── */
  function viewMe() {
    var sizes = [['100', '보통'], ['120', '크게'], ['140', '아주 크게']];
    var html = '<div class="page" data-me><div class="scroll"><div class="page-h1"><h1 class="t-display pad" style="padding-bottom:8px">내 정보</h1></div>' +
      '<p class="t-small sub pad">로그인 없이 쓸 수 있어요. 설정은 이 기기에 저장돼요.</p>' +
      '<section class="me-sec"><h2>글자 크기</h2><div class="seg" role="radiogroup" aria-label="글자 크기">' + sizes.map(function (s) {
        return '<button type="button" role="radio" data-font-scale="' + s[0] + '" aria-checked="' + (String(S.fontScale) === s[0]) + '">' + (String(S.fontScale) === s[0] ? icon('check', 16) : '') + s[1] + '</button>';
      }).join('') + '</div><p class="preview-text">「나래구 통합민원센터」 주출입구 경사로 — 적합</p></section>' +
      '<div class="divider"></div><section class="me-sec"><h2>이용 안내</h2>' +
      '<button type="button" class="know-row" data-guide="legend"><span class="kr-l">' + icon('info', 24) + '<span class="t-body">상태 표시 읽는 법</span></span>' + icon('chevronRight', 18, 'chev') + '</button>' +
      '<button type="button" class="know-row" data-guide="a11y"><span class="kr-l">' + icon('wheelchair', 24) + '<span class="t-body">접근성 안내</span></span>' + icon('chevronRight', 18, 'chev') + '</button>' +
      '<button type="button" class="know-row" data-guide="contact"><span class="kr-l">' + icon('help', 24) + '<span class="t-body">문의하기</span></span>' + icon('chevronRight', 18, 'chev') + '</button></section>' +
      '<div class="divider"></div><section class="me-sec"><h2>현장 조사</h2>' +
      '<a class="know-row" href="#/survey" data-surveyor-mode><span class="kr-l">' + icon('clipboard', 24) + '<span><span class="t-body-strong" style="display:block">조사원 모드</span><span class="t-small sub">' + (S.loggedIn ? D.ACCOUNT.name + ' · 로그인됨' : '조사원 계정으로 로그인') + '</span></span></span>' + icon('chevronRight', 18, 'chev') + '</a></section>' +
      '<footer class="footer"><p class="t-small">모두의 길잡이 · 한빛 무장애정보센터</p><p class="t-caption sub">시연용 프로토타입 · 샘플 데이터</p><div class="reset-slot"></div></footer></div>' + tabbar(USER_TABS, 'me') + '</div>';
    return {
      html: html, after: function (view) {
        $$('[data-font-scale]', view).forEach(function (b) {
          b.addEventListener('click', function () {
            S.fontScale = +b.getAttribute('data-font-scale'); save(); setFont(); render();
            var nb = $('[data-font-scale="' + S.fontScale + '"]'); if (nb) nb.focus();
            toast('글자 크기를 「' + b.textContent + '」로 바꿨어요');
          });
        });
        $$('[data-guide]', view).forEach(function (b) { b.addEventListener('click', function () { openGuide(b.getAttribute('data-guide')); }); });
      }
    };
  }
  function openGuide(k) {
    if (k === 'legend') {
      openLayer(sheet('상태 표시 읽는 법', '<div class="sheet-sec"><h2>이용 편의성(지도 표식)</h2><ul style="display:flex;flex-direction:column;gap:12px">' +
        '<li>' + lvTag('easy') + '<p class="t-small sub" style="margin-top:4px">핵심 편의시설(출입구·승강기·화장실·주차)이 모두 적합</p></li>' +
        '<li>' + lvTag('some') + '<p class="t-small sub" style="margin-top:4px">핵심 편의시설 중 1곳이 부적합</p></li>' +
        '<li>' + lvTag('hard') + '<p class="t-small sub" style="margin-top:4px">출입구 부적합 또는 2곳 이상 부적합</p></li></ul></div>' +
        '<div class="sheet-sec"><h2>편의시설 상태</h2><ul style="display:flex;flex-direction:column;gap:12px"><li>' + stLabel('fit') + '<span class="t-small sub"> 기준에 맞음</span></li><li>' + stLabel('unfit') + '<span class="t-small sub"> 기준에 못 미침</span></li><li>' + stLabel('na') + '<span class="t-small sub"> 이 건물에 해당 시설이 없음</span></li></ul></div>'));
    } else if (k === 'a11y') {
      openLayer(sheet('접근성 안내', '<div class="sheet-sec"><ul style="display:flex;flex-direction:column;gap:16px" class="t-body">' +
        '<li>상태는 색과 함께 모양(원·세모·사각)과 글자로 함께 표시해요.</li><li>내 정보에서 글자 크기를 보통·크게·아주 크게로 바꿀 수 있어요.</li><li>모든 단추는 손가락으로 누르기 쉬운 크기(44픽셀 이상)로 만들었어요.</li><li>화면 읽기 프로그램에서 사진마다 설명을 읽어 줘요.</li></ul></div>'));
    } else {
      var L = openLayer(sheet('문의하기', '<div class="sheet-sec"><p class="t-body-strong">한빛 무장애정보센터</p><p class="t-small sub" style="margin-top:4px">평일 09:00~18:00</p>' +
        '<button type="button" class="app-row" data-c="전화 031-555-0100 을 연결해요"><span class="app-ic">' + icon('phone', 22) + '</span><span><span class="t-body-strong" style="display:block">전화 문의</span><span class="t-small sub tnum">031-555-0100</span></span></button>' +
        '<button type="button" class="app-row" data-c="메일 쓰기 화면을 열었어요"><span class="app-ic">' + icon('mail', 22) + '</span><span><span class="t-body-strong" style="display:block">메일 문의</span><span class="t-small sub">help@hanbit-bf.example</span></span></button></div>'));
      $$('[data-c]', L).forEach(function (b) { b.onclick = function () { closeLayer(); toast(b.getAttribute('data-c')); }; });
    }
  }

  /* ───────── 초기화 버튼 자리 ───────── */
  function placeReset() {
    var b = document.getElementById('kit-reset'); if (!b) return;
    var narrow = innerWidth < 760, slot = $('.reset-slot');
    if (narrow && slot) { if (b.parentNode !== slot) slot.appendChild(b); }
    else if (b.parentNode !== document.body) document.body.appendChild(b);
  }

  /* ───────── 휴대폰 틀 크기 ───────── */
  function fitFrame() {
    var f = $('[data-app-frame]');
    if (innerWidth < 600) { f.style.height = ''; f.style.transform = ''; return; }
    var avail = innerHeight - 32, fh = Math.min(932, avail);
    if (fh - 24 < 640) { f.style.height = '664px'; f.style.transform = 'translateX(-50%) scale(' + (avail / 664) + ')'; }
    else { f.style.height = fh + 'px'; f.style.transform = 'translateX(-50%)'; }
  }

  var api = {
    S: S, save: save, D: D, icon: icon, levelMark: levelMark, statusMark: statusMark, esc: esc, $: $, $$: $$, place: place, distText: distText,
    tabbar: tabbar, SURVEY_TABS: SURVEY_TABS, openLayer: openLayer, closeLayer: closeLayer, sheet: sheet, toast: toast, go: go, back: back, render: render,
    nowParts: nowParts, stLabel: stLabel
  };
  root.APP = api;

  function start() {
    fitFrame();
    if (!location.hash || location.hash === '#' || location.hash === '#/') location.replace('#/map');
    render();
    if (root.DemoKit && root.DemoKit.reset) {
      root.DemoKit.reset({ onReset: function () { localStorage.removeItem(KEY); location.hash = '#/map'; location.reload(); } });
      placeReset();
    }
  }
  addEventListener('hashchange', render);
  addEventListener('resize', function () { fitFrame(); layoutMap(); placeReset(); fitChips(document); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})(window);
