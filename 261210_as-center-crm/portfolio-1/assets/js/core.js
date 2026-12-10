/* 모아린 AS센터 — 공통: 저장소, 형식, 아이콘, 앱 틀(옆 메뉴·상단·바닥글), 오른쪽 창·대화 상자·알림, 로그인, 차트. */
(function () {
  'use strict';
  var KEY = 'w160100.v1';
  var CALL_KEY = 'w160100.call';
  var DEMO_BASE = Date.UTC(2026, 11, 10, 5, 40, 0);   // 2026-12-10 14:40 KST
  var App = window.App = { state: {}, actions: {}, changes: {}, KEY: KEY, CALL_KEY: CALL_KEY };

  /* ---------- 저장소 ---------- */
  function fresh() {
    var d = JSON.parse(JSON.stringify(window.SEED));
    d.ver = 1; d.clockBase = Date.now(); d.seq = 1000;
    return d;
  }
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { var d = JSON.parse(raw); if (d && d.ver === 1) return d; } } catch (e) { /* 새로 만든다 */ }
    var f = fresh(); try { localStorage.setItem(KEY, JSON.stringify(f)); } catch (e2) { /* 저장 불가 환경 */ }
    return f;
  }
  App.db = load();
  App.save = function () { try { localStorage.setItem(KEY, JSON.stringify(App.db)); } catch (e) { /* 무시 */ } };
  App.nextSeq = function () { App.db.seq = (App.db.seq || 1000) + 1; return App.db.seq; };
  window.addEventListener('storage', function (e) { if (e.key === KEY && e.newValue) { try { App.db = JSON.parse(e.newValue); if (App.rerender) App.rerender(); } catch (x) { /* 무시 */ } } });

  /* ---------- 시각 ---------- */
  function pad(x) { return String(x).padStart(2, '0'); }
  App.nowMs = function () { return DEMO_BASE + Math.max(0, Date.now() - (App.db.clockBase || Date.now())); };
  App.stamp = function (ms) {
    var d = new Date((ms === undefined ? App.nowMs() : ms) + 9 * 3600000);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds());
  };
  App.TODAY = '2026-12-10';
  App.isToday = function (ts) { return ts && ts.slice(0, 10) === App.TODAY; };
  App.fmt = {
    dt: function (ts) { if (!ts) return '—'; return Number(ts.slice(5, 7)) + '/' + Number(ts.slice(8, 10)) + ' ' + ts.slice(11, 16); },
    dtFull: function (ts) { return ts ? ts.slice(0, 16) : '—'; },
    date: function (ts) { return ts ? ts.slice(0, 10) : '—'; },
    md: function (ts) { return ts ? Number(ts.slice(5, 7)) + '/' + Number(ts.slice(8, 10)) : '—'; },
    time: function (ts) { return ts ? ts.slice(11, 16) : '—'; },
    when: function (ts) { if (!ts) return '—'; return App.isToday(ts) ? '오늘 ' + ts.slice(11, 16) : App.fmt.dt(ts); },
    won: function (n) { return Number(n || 0).toLocaleString('ko-KR') + '원'; },
    n: function (n) { return Number(n || 0).toLocaleString('ko-KR'); },
    dur: function (s) { if (!s) return '—'; return Math.floor(s / 60) + '분 ' + pad(s % 60) + '초'; },
    clock: function (s) { return pad(Math.floor(s / 60)) + ':' + pad(s % 60); }
  };
  App.daysSince = function (ts) {
    var a = Date.UTC(+ts.slice(0, 4), +ts.slice(5, 7) - 1, +ts.slice(8, 10));
    var b = Date.UTC(2026, 11, 10);
    return Math.round((b - a) / 86400000);
  };
  App.phoneValid = function (p) { return /^01[016789]-\d{3,4}-\d{4}$/.test(p) || /^0(2|[3-6]\d)-\d{3,4}-\d{4}$/.test(p); };
  App.formatPhone = function (v) {
    var d = String(v || '').replace(/\D/g, '');
    if (d.indexOf('02') === 0) { if (d.length >= 9) return d.slice(0, 2) + '-' + d.slice(2, d.length - 4) + '-' + d.slice(-4); return v; }
    if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
    if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return v;
  };

  /* ---------- 조회 ---------- */
  App.by = function (list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; };
  App.cust = function (id) { return App.by(App.db.customers, id); };
  App.staff = function (id) { return App.by(App.db.staff, id); };
  App.me = function () { return App.db.session ? App.staff(App.db.session.userId) : null; };
  App.asCase = function (id) { return App.by(App.db.asCases, id); };
  App.tpl = function (id) { return App.by(App.db.templates, id); };
  App.prod = function (model) { return App.db.products[model] || { name: model || '—', img: null }; };
  App.sortDesc = function (list) { return list.slice().sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : (b.seq || 0) - (a.seq || 0); }); };
  App.STAGES = [
    { id: 'receive', name: '접수', todo: '수거 기사 배정' },
    { id: 'pickup', name: '수거', todo: '센터 입고 확인' },
    { id: 'repair', name: '수리', todo: '수리비 안내·결제' },
    { id: 'ship', name: '발송', todo: '도착 확인 전화' }
  ];
  App.stageName = function (s) { if (s === 'done') return '완료'; for (var i = 0; i < 4; i++) if (App.STAGES[i].id === s) return App.STAGES[i].name; return s; };
  App.stageIdx = function (s) { if (s === 'done') return 4; for (var i = 0; i < 4; i++) if (App.STAGES[i].id === s) return i; return -1; };
  App.TYPE = { as: 'AS', order: '주문', general: '일반' };
  App.TYPE_LONG = { as: 'AS 접수', order: '주문', general: '일반 문의' };
  App.STAFF_ST = { available: '상담 가능', oncall: '통화 중', away: '자리 비움', off: '퇴근' };
  App.KIND = { 'as-received': '접수 안내', pickup: '수거 일정 안내', cost: '비용 안내', 'pay-link': '결제 링크', 'ship-notice': '발송 안내', survey: '만족도 조사', manual: '직접 작성' };

  /* ---------- 문자열 ---------- */
  App.esc = function (s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var esc = App.esc;
  App.icon = function (name, cls) {
    var body = (window.ICONS || {})[name] || '';
    var filled = /-filled$/.test(name);
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" ' + (filled ? 'fill="currentColor" stroke="none"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"') + ' aria-hidden="true" focusable="false">' + body + '</svg>';
  };
  var ic = App.icon;
  App.img = function (name) { return 'assets/img/' + name + '.webp'; };
  App.avatar = function (s, cls) {
    if (!s) return '';
    if (s.img) return '<img class="avatar ' + (cls || '') + '" src="' + App.img(s.img) + '" alt="" width="32" height="32">';
    return '<span class="avatar avatar-initial ' + (cls || '') + '" aria-hidden="true">' + esc(s.name.slice(0, 1)) + '</span>';
  };
  App.thumb = function (model, cls) {
    var p = App.prod(model);
    return p.img ? '<img class="thumb ' + (cls || '') + '" src="' + App.img(p.img) + '" alt="" width="48" height="48">' : '<span class="thumb ' + (cls || '') + '"></span>';
  };
  App.typeBadge = function (t) { return '<span class="badge badge-muted">' + esc(App.TYPE[t] || t) + '</span>'; };
  App.statusBadge = function (status) {
    if (status === '완료') return '<span class="st st-done">' + ic('circle-check-filled') + '완료</span>';
    if (status === '접수') return '<span class="st">' + ic('circle-dashed') + '접수</span>';
    return '<span class="st">' + ic('loader') + esc(status) + '</span>';
  };
  App.staffStatus = function (st) {
    var map = { available: ['circle-check-filled', 'st-done'], oncall: ['phone-call', 'st-strong'], away: ['clock', ''], off: ['logout', ''] };
    var m = map[st] || ['circle', ''];
    return '<span class="st ' + m[1] + '" data-testid="staff-status" data-status="' + st + '">' + ic(m[0]) + esc(App.STAFF_ST[st] || st) + '</span>';
  };

  /* ---------- 알림(토스트) ---------- */
  App.toast = function (title, sub, kind) {
    var box = document.querySelector('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || 'ok');
    el.innerHTML = ic(kind === 'fail' ? 'alert-circle' : kind === 'info' ? 'info-circle' : 'circle-check-filled') + '<div><strong>' + esc(title) + '</strong>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>';
    box.appendChild(el);
    // 동시에 보이는 알림은 2개까지: 오래된 것부터 지운다
    while (box.children.length > 2) box.removeChild(box.firstChild);
    setTimeout(function () { el.remove(); }, 3200);
  };

  /* ---------- 오른쪽 창·대화 상자 ---------- */
  var layers = [];
  function trapKeys(e) {
    var top = layers[layers.length - 1]; if (!top) return;
    if (e.key === 'Escape') { e.preventDefault(); top.requestClose(); }
    if (e.key === 'Tab') {
      var f = top.el.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }
  document.addEventListener('keydown', trapKeys);
  function openLayer(kind, opts) {
    App.closeMenus();
    var opener = document.activeElement;
    var ov = document.createElement('div'); ov.className = 'overlay';
    var el = document.createElement(kind === 'drawer' ? 'aside' : 'div');
    el.className = kind === 'drawer' ? 'drawer' : 'dialog' + (opts.wide ? ' dialog-wide' : '');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.tabIndex = -1;
    if (opts.testid) el.setAttribute('data-testid', opts.testid);
    var hid = 'lh' + Math.random().toString(36).slice(2, 8);
    el.setAttribute('aria-labelledby', hid);
    var pre = kind === 'drawer' ? 'drawer' : 'dialog';
    el.innerHTML = '<div class="' + pre + '-head"><h2 id="' + hid + '">' + esc(opts.title) + '</h2>' + (opts.desc ? '<p>' + opts.desc + '</p>' : '') +
      '<button type="button" class="btn btn-ghost btn-icon drawer-x" data-close aria-label="닫기">' + ic('x') + '</button></div>' +
      '<div class="' + pre + '-body">' + (opts.body || '') + '</div>' + (opts.foot ? '<div class="' + pre + '-foot">' + opts.foot + '</div>' : '');
    var layer = { el: el, ov: ov, opts: opts, dirty: false };
    layer.close = function () {
      ov.remove(); el.remove(); layers.splice(layers.indexOf(layer), 1); if (!layers.length) document.body.classList.remove('layer-open');
      if (opts.onClose) opts.onClose();
      if (opener && document.contains(opener) && opener.focus) opener.focus();
    };
    layer.requestClose = function () {
      if (layer.dirty && opts.confirmDiscard !== false) {
        App.confirm({ title: '작성 중인 내용을 버릴까요?', text: '저장하지 않은 입력은 사라집니다.', ok: '버리기', cancel: '계속 작성', danger: true }).then(function (yes) { if (yes) layer.close(); });
      } else layer.close();
    };
    ov.addEventListener('click', function (e) { if (e.target === ov) layer.requestClose(); });
    el.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) { e.preventDefault(); layer.requestClose(); } });
    el.addEventListener('input', function (e) { if (!e.target.hasAttribute('data-nodirty')) layer.dirty = true; });
    el.addEventListener('change', function (e) { if (!e.target.hasAttribute('data-nodirty')) layer.dirty = true; });
    ov.appendChild(el); document.body.appendChild(ov);   // 창을 어두운 바탕(화면 전체) 안에 둔다
    layers.push(layer); document.body.classList.add('layer-open');
    var first = el.querySelector('[autofocus]') || el.querySelector('.' + pre + '-body input, .' + pre + '-body select, .' + pre + '-body textarea, .' + pre + '-body button') || el;
    setTimeout(function () { try { first.focus({ preventScroll: true }); } catch (e) { /* 무시 */ } }, 0);
    if (opts.onOpen) opts.onOpen(el, layer);
    return layer;
  };
  App.drawer = function (opts) { return openLayer('drawer', opts); };
  App.dialog = function (opts) { return openLayer('dialog', opts); };
  App.closeAll = function () { while (layers.length) layers[layers.length - 1].close(); };
  App.confirm = function (o) {
    return new Promise(function (resolve) {
      var done = false;
      var l = App.dialog({ title: o.title, desc: o.text ? esc(o.text) : '', confirmDiscard: false, testid: o.testid,
        body: o.body || '',
        foot: '<button type="button" class="btn btn-outline" data-close>' + esc(o.cancel || '취소') + '</button><button type="button" class="btn ' + (o.danger ? 'btn-danger' : 'btn-primary') + '" data-ok ' + (o.okTestid ? 'data-testid="' + o.okTestid + '"' : '') + '>' + esc(o.ok || '확인') + '</button>',
        onClose: function () { if (!done) resolve(false); },
        onOpen: function (el, layer) {
          el.querySelector('[data-ok]').addEventListener('click', function () { done = true; layer.close(); resolve(true); });
          setTimeout(function () { el.querySelector('[data-ok]').focus(); }, 0);
        } });
      return l;
    });
  };

  /* ---------- 펼침 메뉴 ---------- */
  App.closeMenus = function () { document.querySelectorAll('.menu').forEach(function (m) { m.remove(); }); document.querySelectorAll('[aria-expanded="true"][data-menu]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); };
  App.menu = function (anchor, html, opts) {
    var was = anchor.getAttribute('aria-expanded') === 'true';
    App.closeMenus(); if (was) return null;
    var m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu');
    if (opts && opts.testid) m.setAttribute('data-testid', opts.testid);
    m.innerHTML = html; document.body.appendChild(m);
    var r = anchor.getBoundingClientRect();
    var w = Math.max(m.offsetWidth, (opts && opts.minWidth) || 0);
    var left = opts && opts.alignLeft ? r.left + 6 : r.right - w - 6;
    left = Math.max(8, Math.min(left, innerWidth - w - 8));
    var top = r.bottom - 2;
    if (top + m.offsetHeight > innerHeight - 8) top = Math.max(8, r.top - m.offsetHeight + 2);
    m.style.left = left + 'px'; m.style.top = top + 'px';
    anchor.setAttribute('aria-expanded', 'true');
    var first = m.querySelector('button,a'); if (first) first.focus();
    return m;
  };
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.menu') && !e.target.closest('[data-menu]')) App.closeMenus();
    if (!e.target.closest('.head-search')) { var p = document.querySelector('.search-pop'); if (p) p.remove(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.querySelector('.menu')) { App.closeMenus(); } });
  window.addEventListener('scroll', function () { App.closeMenus(); }, { passive: true });

  /* ---------- 위임 이벤트 ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    var fn = App.actions[el.getAttribute('data-action')];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('change', function (e) {
    var el = e.target.closest('[data-change]');
    if (!el) return;
    var fn = App.changes[el.getAttribute('data-change')];
    if (fn) fn(el, e);
  });

  /* ---------- 표 ---------- */
  // cols: [{h, cls, cell(row) -> html}], opts: {testid, rowAttrs(row), check, empty, page, per, key}
  App.table = function (cols, rows, opts) {
    opts = opts || {};
    var per = opts.per || 10, key = opts.key || 'tbl';
    var page = Math.min(App.state['pg_' + key] || 1, Math.max(1, Math.ceil(rows.length / per)));
    App.state['pg_' + key] = page;
    var slice = opts.noPage ? rows : rows.slice((page - 1) * per, page * per);
    var sel = App.state['sel_' + key] || {};
    var h = '<div class="table-wrap"><div class="table-scroll"><table class="tbl" ' + (opts.testid ? 'data-testid="' + opts.testid + '"' : '') + '><thead><tr>';
    if (opts.check) {
      var all = slice.length && slice.every(function (r) { return sel[r.id]; });
      h += '<th class="cell-check"><input type="checkbox" class="check" aria-label="이 쪽 전체 선택" data-change="tbl-all" data-key="' + key + '"' + (all ? ' checked' : '') + '></th>';
    }
    cols.forEach(function (c) { h += '<th class="' + (c.cls || '') + '"' + (c.hidden ? ' hidden' : '') + '>' + (c.hLabel === '' ? '<span class="sr-only">' + esc(c.h) + '</span>' : esc(c.h)) + '</th>'; });
    h += '</tr></thead><tbody>';
    if (!slice.length) {
      h += '<tr><td colspan="' + (cols.length + (opts.check ? 1 : 0)) + '"><div class="empty">' + ic('search', 'icon-lg') + '<strong>' + esc(opts.empty || '조건에 맞는 항목이 없습니다') + '</strong>' + (opts.emptyAction || '') + '</div></td></tr>';
    }
    slice.forEach(function (r) {
      h += '<tr ' + (opts.rowAttrs ? opts.rowAttrs(r) : '') + '>';
      if (opts.check) h += '<td class="cell-check"><input type="checkbox" class="check" aria-label="행 선택" data-change="tbl-one" data-key="' + key + '" data-id="' + esc(r.id) + '"' + (sel[r.id] ? ' checked' : '') + '></td>';
      cols.forEach(function (c) { h += '<td class="' + (c.cls || '') + '"' + (c.hidden ? ' hidden' : '') + '>' + c.cell(r) + '</td>'; });
      h += '</tr>';
    });
    h += '</tbody></table></div></div>';
    if (!opts.noFoot) {
      var pages = Math.max(1, Math.ceil(rows.length / per));
      var nsel = Object.keys(sel).filter(function (k) { return sel[k]; }).length;
      h += '<div class="table-foot"><span>' + (opts.check ? nsel + ' / ' + App.fmt.n(rows.length) + '건 선택' : '전체 ' + App.fmt.n(opts.totalLabel || rows.length) + (opts.unit || '건')) + (opts.footNote ? ' · ' + opts.footNote : '') + '</span>' +
        '<div class="pager"><span class="rows-per">쪽당 ' + per + '행</span><span class="page-info">' + page + ' / ' + pages + '쪽</span><div class="pager-btns">' +
        pbtn(key, 1, page <= 1, 'chevrons-left', '첫 쪽') + pbtn(key, page - 1, page <= 1, 'chevron-left', '이전 쪽') +
        pbtn(key, page + 1, page >= pages, 'chevron-right', '다음 쪽') + pbtn(key, pages, page >= pages, 'chevrons-right', '마지막 쪽') + '</div></div></div>';
    }
    return h;
  };
  function pbtn(key, p, dis, icon, label) {
    return '<button type="button" class="btn btn-outline btn-icon" data-action="page" data-key="' + key + '" data-page="' + p + '" aria-label="' + label + '"' + (dis ? ' disabled' : '') + '>' + ic(icon) + '</button>';
  }
  App.actions.page = function (el) { App.state['pg_' + el.dataset.key] = Number(el.dataset.page); App.rerender(); };
  App.changes['tbl-all'] = function (el) {
    var key = el.dataset.key; var sel = App.state['sel_' + key] = App.state['sel_' + key] || {};
    el.closest('table').querySelectorAll('tbody .check').forEach(function (c) { sel[c.dataset.id] = el.checked; });
    App.rerender();
  };
  App.changes['tbl-one'] = function (el) {
    var key = el.dataset.key; var sel = App.state['sel_' + key] = App.state['sel_' + key] || {};
    sel[el.dataset.id] = el.checked; App.rerender();
  };

  /* ---------- 차트(면적) ---------- */
  function smooth(pts) {   // 단조 3차 곡선 근사
    if (pts.length < 2) return '';
    var d = 'M' + pts[0][0] + ',' + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C' + c1x.toFixed(1) + ',' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ',' + c2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    return d;
  }
  // series: [{name, values, shade}], labels: [..]
  App.areaChart = function (labels, series, opts) {
    opts = opts || {};
    var W = 1000, H = 250, top = 10, bottom = 222, left = 0, right = W;
    var max = 0; series.forEach(function (s) { s.values.forEach(function (v) { if (v > max) max = v; }); });
    max = max * 1.15 || 1;
    var step = (right - left) / Math.max(1, labels.length - 1);
    var id = 'g' + Math.random().toString(36).slice(2, 7);
    var h = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(opts.label || '') + '"><defs>';
    series.forEach(function (s, i) {
      h += '<linearGradient id="' + id + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stop-color="#000" stop-opacity="' + (i === 0 ? 0.55 : 0.75) + '"/><stop offset="95%" stop-color="#000" stop-opacity="0.06"/></linearGradient>';
    });
    h += '</defs>';
    for (var g = 0; g < 4; g++) { var y = top + (bottom - top) * g / 4; h += '<line x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="#ececec" stroke-width="1" vector-effect="non-scaling-stroke"/>'; }
    series.forEach(function (s, i) {
      var pts = s.values.map(function (v, k) { return [left + k * step, bottom - (v / max) * (bottom - top)]; });
      var line = smooth(pts);
      h += '<path d="' + line + ' L' + right + ',' + bottom + ' L' + left + ',' + bottom + ' Z" fill="url(#' + id + i + ')"/>';
      h += '<path d="' + line + '" fill="none" stroke="#000" stroke-width="1" vector-effect="non-scaling-stroke"/>';
    });
    h += '</svg>';
    // 가로축 글자(HTML — 늘어나지 않게)
    var every = Math.ceil(labels.length / 12);
    h += '<div class="chart-x" style="position:relative;height:18px;margin-top:-14px;font-size:12px;color:#737373">';
    labels.forEach(function (l, k) { if (k % every === 0 || k === labels.length - 1) { var pct = (k / Math.max(1, labels.length - 1)) * 100; h += '<span style="position:absolute;left:' + pct + '%;transform:translateX(' + (k === 0 ? '0' : k === labels.length - 1 ? '-100%' : '-50%') + ');white-space:nowrap">' + esc(l) + '</span>'; } });
    h += '</div>';
    return h;
  };
  App.barChart = function (labels, series, opts) {
    opts = opts || {};
    var W = 1000, H = 230, top = 10, bottom = 200;
    var max = 0; labels.forEach(function (_, k) { var sum = 0; series.forEach(function (s) { sum += s.values[k]; }); if (sum > max) max = sum; });
    max = max * 1.1 || 1;
    var bw = (W / labels.length) * 0.56, gap = W / labels.length;
    var shades = ['#000000', '#737373', '#c4c4c4'];
    var h = '<svg class="chart" style="height:230px" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(opts.label || '') + '">';
    for (var g = 0; g < 4; g++) { var y = top + (bottom - top) * g / 4; h += '<line x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="#ececec" vector-effect="non-scaling-stroke"/>'; }
    labels.forEach(function (_, k) {
      var x = k * gap + (gap - bw) / 2, acc = 0;
      series.forEach(function (s, i) {
        var hgt = (s.values[k] / max) * (bottom - top);
        h += '<rect x="' + x.toFixed(1) + '" y="' + (bottom - acc - hgt).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hgt.toFixed(1) + '" fill="' + shades[i] + '"/>';
        acc += hgt;
      });
    });
    h += '</svg><div class="chart-x" style="position:relative;height:18px;margin-top:-26px;font-size:12px;color:#737373">';
    var every = Math.ceil(labels.length / 12);
    labels.forEach(function (l, k) { if (k % every === 0) { var pct = ((k + 0.5) / labels.length) * 100; h += '<span style="position:absolute;left:' + pct + '%;transform:translateX(-50%);white-space:nowrap">' + esc(l) + '</span>'; } });
    h += '</div>';
    return h;
  };

  /* ---------- 앱 틀 ---------- */
  App.LOGO = '<svg class="logo" viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="6" fill="#000"/><path d="M8.2 6.5h2.1l1 2.6-1.4 1a6.6 6.6 0 0 0 3.9 3.9l1-1.4 2.6 1v2.1a1.3 1.3 0 0 1-1.3 1.3A9.2 9.2 0 0 1 6.9 7.8a1.3 1.3 0 0 1 1.3-1.3z" fill="#fff"/></svg>';
  // cfg: {app:'agent'|'admin', brand, quick(html), groups:[{label, items:[{id, href, icon, label, count}]}], bottom(html), user(html), headRight(html)}
  App.shell = function (cfg, page) {
    var nav = cfg.groups.map(function (g) {
      return '<div class="sb-group">' + (g.label ? '<div class="sb-label">' + esc(g.label) + '</div>' : '') + '<ul class="nav">' + g.items.map(function (it) {
        var cur = page.nav === it.id;
        return '<li><a class="nav-link" href="' + it.href + '" data-testid="nav-' + it.id + '"' + (cur ? ' aria-current="page"' : '') + '>' + ic(it.icon) + '<span>' + esc(it.label) + '</span>' + (it.count ? '<span class="nav-count' + (it.countLight ? ' light' : '') + '" aria-label="' + esc(it.countLabel || '') + '">' + it.count + '</span>' : '') + '</a></li>';
      }).join('') + '</ul></div>';
    }).join('');
    var crumbs = (page.crumbs || []).map(function (c) {
      return '<li>' + (c.href ? '<a href="' + c.href + '">' + esc(c.label) + '</a>' : esc(c.label)) + '</li><li class="sep" aria-hidden="true">›</li>';
    }).join('');
    var sbExp = App.isNarrow() ? document.body.classList.contains('sb-open') : !document.body.classList.contains('sb-collapsed');
    return '<aside class="sidebar" id="app-sidebar" data-testid="sidebar" aria-label="주 메뉴">' +
      '<div class="sb-head">' + App.LOGO + '<span>' + esc(cfg.brand) + '</span></div>' +
      '<div class="sb-quick">' + cfg.quick + '</div>' +
      '<nav class="sb-scroll" aria-label="' + esc(cfg.brand) + ' 메뉴">' + nav + '</nav>' +
      '<div class="sb-foot"><ul class="nav' + (cfg.bottomRow ? ' nav-row' : '') + '">' + cfg.bottom + '</ul>' + cfg.user + '</div></aside>' +
      '<div class="sb-backdrop" data-testid="sidebar-backdrop" aria-hidden="true"></div>' +
      '<main class="inset" data-testid="inset" id="main-content" tabindex="-1">' +
      '<header class="page-header" data-testid="page-header">' +
      '<button type="button" class="btn btn-ghost btn-icon" data-action="toggle-sidebar" data-testid="sidebar-toggle" aria-controls="app-sidebar" aria-expanded="' + sbExp + '" aria-label="옆 메뉴 접기·펼치기">' + ic('layout-sidebar') + '</button><span class="vsep" aria-hidden="true"></span>' +
      '<nav class="crumbs" data-testid="breadcrumb" aria-label="현재 위치"><ol>' + crumbs + '<li><h1 data-testid="page-title">' + esc(page.title) + '</h1></li></ol></nav>' +
      '<div class="head-right">' + cfg.headRight + '</div></header>' +
      '<div class="content">' + page.html + '</div>' +
      '<footer class="footer" data-testid="footer"><span>© 모아린가전 AS센터</span><span aria-hidden="true">·</span><span>시연용 프로토타입 · 샘플 데이터</span><span aria-hidden="true">·</span>' +
      '<a href="index.html#/dashboard">상담 화면</a><span aria-hidden="true">|</span>' + (cfg.showAdminLink ? '<a href="admin.html#/overview" data-testid="admin-link">관리자 화면</a>' : '<span>관리자 화면(관리자 권한)</span>') +
      '<span aria-hidden="true">·</span><span>아이콘 Tabler Icons(MIT)</span></footer></main>';
  };
  /* 좁은 화면(767px 이하): 옆 메뉴는 화면 밖 서랍(shadcn sidebar 모바일 Sheet와 같은 동작). 머리 줄 메뉴 단추로 열고, 덮개·Esc·메뉴 항목으로 닫는다. */
  var narrowMq = window.matchMedia('(max-width: 767px)');
  App.isNarrow = function () { return narrowMq.matches; };
  function syncSbExpanded() {
    var b = document.querySelector('[data-action="toggle-sidebar"]');
    if (b) b.setAttribute('aria-expanded', String(App.isNarrow() ? document.body.classList.contains('sb-open') : !document.body.classList.contains('sb-collapsed')));
  }
  App.setDrawer = function (open, opts) {
    document.body.classList.toggle('sb-open', !!open); syncSbExpanded();
    if (open) { setTimeout(function () { var f = document.querySelector('.sidebar [aria-current="page"]') || document.querySelector('.sidebar a, .sidebar button'); if (f) f.focus({ preventScroll: true }); }, 0); }
    else if (opts && opts.returnFocus) { var b = document.querySelector('[data-action="toggle-sidebar"]'); if (b) b.focus(); }
  };
  document.addEventListener('click', function (e) {
    if (!document.body.classList.contains('sb-open')) return;
    if (e.target.closest('.sb-backdrop')) { App.setDrawer(false, { returnFocus: true }); return; }
    if (e.target.closest('.sidebar a[href], .sidebar button')) App.setDrawer(false);
  });
  document.addEventListener('keydown', function (e) {
    if (!document.body.classList.contains('sb-open')) return;
    if (e.key === 'Escape') { e.preventDefault(); App.setDrawer(false, { returnFocus: true }); return; }
    if (e.key === 'Tab') {   // 서랍이 열려 있는 동안 초점은 서랍 안에서만 돈다
      var f = [].slice.call(document.querySelectorAll('.sidebar a[href], .sidebar button:not([disabled]), .sidebar select'));
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], inside = document.activeElement && document.activeElement.closest('.sidebar');
      if (!inside) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener('hashchange', function () { if (document.body.classList.contains('sb-open')) App.setDrawer(false); });
  var onMq = function () { if (!narrowMq.matches) document.body.classList.remove('sb-open'); syncSbExpanded(); };
  if (narrowMq.addEventListener) narrowMq.addEventListener('change', onMq); else narrowMq.addListener(onMq);
  /* 좁은 화면에서 오른쪽 아래 [초기화]가 본문 단추를 가리지 않게: 바닥글(아래 여백 72px)이 보일 때만 보인다 */
  var midMq = window.matchMedia('(max-width: 1023px)');
  function syncResetSpot() {
    var root = document.scrollingElement || document.documentElement;
    document.body.classList.toggle('kit-reset-away', midMq.matches && !!document.querySelector('.inset') && window.scrollY + innerHeight < root.scrollHeight - 64);
  }
  App.syncResetSpot = syncResetSpot;
  window.addEventListener('scroll', syncResetSpot, { passive: true });
  window.addEventListener('resize', syncResetSpot);
  App.actions['toggle-sidebar'] = function () {
    if (App.isNarrow()) { App.setDrawer(!document.body.classList.contains('sb-open')); return; }
    document.body.classList.toggle('sb-collapsed'); syncSbExpanded();
    try { sessionStorage.setItem('w160100.sb', document.body.classList.contains('sb-collapsed') ? '1' : ''); } catch (e) { /* 무시 */ }
  };
  try { if (sessionStorage.getItem('w160100.sb')) document.body.classList.add('sb-collapsed'); } catch (e) { /* 무시 */ }

  /* ---------- 계정 메뉴 ---------- */
  App.accountButton = function () {
    var me = App.me();
    return '<button type="button" class="account-btn" data-testid="account-menu" data-menu data-action="account-menu" aria-haspopup="menu" aria-expanded="false">' + App.avatar(me) + '<span>' + esc(me.name) + '</span>' + ic('chevron-down', 'icon-sm') + '</button>';
  };
  App.actions['account-menu'] = function (el) {
    var me = App.me(); var isAdmin = me.role === 'admin';
    var other = App.APP === 'admin'
      ? '<a class="menu-item" role="menuitem" href="index.html#/dashboard">' + ic('headset') + '상담 화면</a>'
      : (isAdmin ? '<a class="menu-item" role="menuitem" href="admin.html#/overview" data-testid="admin-link">' + ic('settings') + '관리자 화면</a>' : '');
    var st = me.status;
    App.menu(el, '<div class="menu-label"><strong>' + esc(me.name) + ' ' + esc(me.title) + '</strong>' + esc(me.login) + ' · ' + (isAdmin ? '관리자 권한' : '상담원 권한') + '</div><div class="menu-sep"></div>' +
      '<div class="menu-label">내 상태</div>' +
      '<button type="button" class="menu-item" role="menuitemradio" aria-checked="' + (st === 'available') + '" data-action="set-my-status" data-status="available">' + ic('circle-check') + '상담 가능</button>' +
      '<button type="button" class="menu-item" role="menuitemradio" aria-checked="' + (st === 'away') + '" data-action="set-my-status" data-status="away">' + ic('clock') + '자리 비움</button>' +
      '<div class="menu-sep"></div>' + other +
      '<button type="button" class="menu-item" role="menuitem" data-testid="logout" data-action="logout">' + ic('logout') + '로그아웃</button>', { testid: 'account-dropdown', minWidth: 240 });
  };
  App.actions['set-my-status'] = function (el) {
    var me = App.me(); me.status = el.dataset.status; App.save(); App.closeMenus();
    App.toast('내 상태를 바꿨습니다', App.STAFF_ST[me.status] + ' — 관리자 화면 직원 상태에 바로 반영됩니다');
    App.rerender();
  };
  App.changes['my-status'] = function (el) { var me = App.me(); me.status = el.value; App.save(); App.toast('내 상태를 바꿨습니다', App.STAFF_ST[me.status]); App.rerender(); };
  App.actions.logout = function () {
    var me = App.me();
    App.db.loginLogs.unshift({ id: 'G' + App.nextSeq(), at: App.stamp(), staffId: me.id, kind: 'logout', ip: '10.20.3.' + (11 + Number(me.id.slice(1))), device: '상담석 PC ' + me.id.slice(1) + '번 · 웹 브라우저', seq: App.db.seq });
    App.db.session = null; App.save(); App.closeMenus(); App.closeAll();
    location.hash = '#/login';
  };

  /* ---------- 로그인(login-03) ---------- */
  App.renderLogin = function (root) {
    document.title = '로그인 · 모아린 AS센터';
    root.innerHTML = '<div class="login-page"><div class="login-brand"><span class="mark">' + App.LOGO.replace('class="logo"', 'class="logo" style="width:24px;height:24px"') + '</span>' + (App.APP === 'admin' ? '모아린 AS센터 관리' : '모아린 AS센터') + '</div>' +
      '<form class="login-card" data-testid="login-card" novalidate><header><h1>' + (App.APP === 'admin' ? '관리자 로그인' : '상담센터 로그인') + '</h1><p>사내 계정으로 로그인하세요</p></header>' +
      '<div class="row-gap" style="gap:24px"><div class="field"><label for="login-id">아이디</label><input class="input" id="login-id" name="id" autocomplete="username" value="seoyeon.park"></div>' +
      '<div class="field"><div class="login-row"><label for="login-pw" class="label">비밀번호</label><button type="button" class="link" data-action="forgot-pw">비밀번호를 잊으셨나요?</button></div><input class="input" id="login-pw" name="pw" type="password" autocomplete="current-password" value="moarin-demo"></div>' +
      '<button type="submit" class="btn btn-primary btn-lg btn-block" data-testid="login-submit">로그인</button></div>' +
      '<p class="login-error" role="alert" id="login-err"></p></form>' +
      '<p class="login-note">접속 기록은 보안을 위해 저장됩니다. 계정이 없으면 관리자에게 발급을 요청하세요.</p></div>';
    var form = root.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var id = form.querySelector('#login-id').value.trim(), pw = form.querySelector('#login-pw').value;
      var s = App.db.staff.filter(function (x) { return x.login === id; })[0];
      var err = form.querySelector('#login-err');
      if (!s || !pw) {
        err.textContent = !pw ? '비밀번호를 입력하세요.' : '아이디를 다시 확인하세요. 샘플 아이디는 seoyeon.park 입니다.';
        App.db.loginLogs.unshift({ id: 'G' + App.nextSeq(), at: App.stamp(), staffId: s ? s.id : 'S1', kind: 'fail', ip: '10.20.3.12', device: '상담석 PC 1번 · 웹 브라우저', seq: App.db.seq });
        App.save(); return;
      }
      if (App.APP === 'admin' && s.role !== 'admin') { err.textContent = '관리자 권한이 있는 계정만 들어올 수 있습니다.'; return; }
      App.db.session = { userId: s.id };
      App.db.loginLogs.unshift({ id: 'G' + App.nextSeq(), at: App.stamp(), staffId: s.id, kind: 'login', ip: '10.20.3.' + (11 + Number(s.id.slice(1))), device: '상담석 PC ' + s.id.slice(1) + '번 · 웹 브라우저', seq: App.db.seq });
      App.save();
      location.hash = App.APP === 'admin' ? '#/overview' : '#/dashboard';
      App.toast(s.name + '님, 로그인했습니다', '접속 기록에 남았습니다');
    });
  };
  App.actions['forgot-pw'] = function () {
    App.dialog({ title: '비밀번호 초기화 요청', desc: '비밀번호는 관리자(최도윤, 내선 202)가 초기화합니다.', body: '<p>관리자 화면 › 직원 관리에서 [비밀번호 초기화]를 누르면 임시 비밀번호가 문자로 발송됩니다.</p>', foot: '<button type="button" class="btn btn-primary" data-close>확인</button>' });
  };

  /* ---------- 라우터 ---------- */
  App.start = function (routes, fallback, cfgFn) {
    var root = document.getElementById('app');
    App.rerender = function (keepScroll) {
      var hash = location.hash.replace(/^#/, '') || fallback;
      if (!App.db.session) {
        if (hash !== '/login') { history.replaceState(null, '', '#/login'); }
        App.renderLogin(root); return;
      }
      if (hash === '/login') { history.replaceState(null, '', '#' + fallback); hash = fallback; }
      var parts = hash.split('/').filter(Boolean);
      var name = parts[0] || fallback.slice(1);
      var fn = routes[name] || routes[fallback.slice(1)];
      var page = fn(parts.slice(1));
      if (!page) { page = routes[fallback.slice(1)]([]); }
      var y = window.scrollY; var sbOld = root.querySelector('.sb-scroll'); var sbY = sbOld ? sbOld.scrollTop : null;
      root.innerHTML = App.shell(cfgFn(page), page);
      var sbs = root.querySelector('.sb-scroll');
      if (sbs) { if (sbY !== null) sbs.scrollTop = sbY; var act = sbs.querySelector('[aria-current=page]'); if (act) { var ar = act.getBoundingClientRect(), sr = sbs.getBoundingClientRect(); if (ar.bottom > sr.bottom) sbs.scrollTop += ar.bottom - sr.bottom + 8; if (ar.top < sr.top) sbs.scrollTop -= sr.top - ar.top + 8; } }
      document.title = page.title + ' · ' + (App.APP === 'admin' ? '모아린 AS센터 관리' : '모아린 AS센터');
      document.body.classList.toggle('has-player', !!document.querySelector('.player'));
      if (page.after) page.after(root);
      if (App.afterRender) App.afterRender(page);
      window.scrollTo(0, y); syncResetSpot();
    };
    var lastHash = null;
    function onHash() {
      var h = location.hash;
      var changed = h !== lastHash; lastHash = h;
      App.closeMenus();
      if (changed) { App.closeAll(); App.state.routeEnter = true; }
      App.rerender();
      App.state.routeEnter = false;
      if (changed) window.scrollTo(0, 0);
      syncResetSpot();
    }
    window.addEventListener('hashchange', onHash);
    onHash();
  };
  App.refresh = function () { App.rerender(true); };
  App.softRefresh = function () {   // 입력 중이면 화면을 다시 그리지 않는다(입력값 보존)
    var a = document.activeElement, root = document.getElementById('app');
    if (a && root && root.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { App.state.pendingRefresh = true; return; }
    App.rerender(true);
  };
  document.addEventListener('focusout', function () { setTimeout(function () { if (App.state.pendingRefresh) { var a = document.activeElement; if (!a || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { App.state.pendingRefresh = false; App.rerender(true); } } }, 0); });
})();
