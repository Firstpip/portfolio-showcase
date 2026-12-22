/* 솔담 주방화면(KDS) — 성수점 주방. 주문 보드(대기·조리 중·완료 3열), 완료 내역, 품절 관리, 기기 로그인. */
(function () {
  'use strict';
  var esc = UI.esc, icon = UI.icon;
  var SID = 's1';
  var flashed = {};          // 새 주문 강조는 한 번만
  var colSel = 'w';          // 좁은 화면에서 보이는 열(w 대기 | c 조리 중 | d 완료)
  var draft = null;          // 품절 관리 편집 중 값

  /* ---------- 데이터 ---------- */
  function today() { return DB.orders(SID, DB.TODAY); }
  function active() { return today().filter(function (o) { return o.status === 'wait' || o.status === 'cooking'; }).sort(function (a, b) { return a.min - b.min || a.no - b.no; }); }
  function doneList() { return today().filter(function (o) { return o.status === 'done'; }).sort(function (a, b) { return (b.doneMin || b.min) - (a.doneMin || a.min) || b.no - a.no; }); }
  function elapsed(o) { return Math.max(0, DB.nowMin() - o.min); }
  function tableText(o) { return o.table === '포장' ? '포장' : o.table + '번'; }
  function lateCls(o) { var e = elapsed(o); return e >= 20 ? ' is-late2' : e >= 10 ? ' is-late' : ''; }
  function warn(o) {
    var e = elapsed(o);
    if (e >= 20) return UI.badge('20분 넘음', 'bad');
    if (e >= 10) return UI.badge('10분 넘음', 'warn');
    return '';
  }
  function flashCls(o) { if (o.fresh && !flashed[o.id]) { flashed[o.id] = 1; return ' k-flash'; } flashed[o.id] = 1; return ''; }
  function cookMin(o) { return o.doneMin != null ? Math.max(1, o.doneMin - o.min) : 0; }

  /* ---------- 부품 ---------- */
  function items(o) {
    var ck = o.checked || {};
    return '<ul class="k-items">' + o.items.map(function (it, i) {
      var on = !!ck[i];
      return '<li><button type="button" class="k-item" data-action="check" data-idx="' + i + '" aria-pressed="' + on + '">' +
        '<span class="k-box">' + icon('check') + '</span><span class="k-txt"><span class="k-name">' + esc(it.name) + '</span>' +
        (it.opt ? '<span class="k-opt">옵션 ' + esc(it.opt) + '</span>' : '') + '</span><span class="k-qty">× ' + it.qty + '</span></button></li>';
    }).join('') + '</ul>' + (o.memo ? '<p class="k-memo">' + icon('info') + '<span>메모 ' + esc(o.memo) + '</span></p>' : '');
  }
  function actionBtn(o) {
    if (o.status === 'wait') return '<button type="button" class="btn btn-primary" data-action="start">조리 시작</button>';
    if (o.status === 'cooking') return '<button type="button" class="btn btn-primary" data-action="done">완료</button>';
    return '<button type="button" class="btn btn-outline" data-action="undo">되돌리기</button>';
  }
  function metaLine(o) {
    if (o.status === 'done') return esc(o.time) + ' 주문 · ' + DB.hm(o.doneMin || o.min) + ' 완료 · ' + cookMin(o) + '분 걸림';
    return esc(o.time) + ' 주문 · <span class="k-el">' + elapsed(o) + '분 경과</span>';
  }

  /* ---------- 주문 보드: 대기 · 조리 중 · 완료 ---------- */
  function itemTotals(list) {
    var m = {}, order = [];
    list.forEach(function (o) { o.items.forEach(function (it) { if (!m[it.name]) { m[it.name] = 0; order.push(it.name); } m[it.name] += it.qty; }); });
    order.sort(function (x, y) { return m[y] - m[x]; });
    return order.map(function (n) { return esc(n) + ' ×' + m[n]; }).join(', ');
  }
  function colSummary(list, verb) {
    if (!list.length) return '';
    var es = list.map(elapsed), sum = es.reduce(function (x, y) { return x + y; }, 0);
    var late = es.filter(function (e) { return e >= 10; }).length;
    return '<div class="ka-sumbox"><p class="ka-stat">평균 ' + verb + ' <b>' + Math.round(sum / es.length) + '분</b> · 가장 오래 <b>' + Math.max.apply(null, es) + '분</b>' +
      (late ? ' · 10분 넘음 <b>' + late + '건</b>' : '') + '</p><p class="ka-tot"><span class="ka-tot-l">품목 합계</span> ' + itemTotals(list) + '</p></div>';
  }
  function renderBoard() {
    var a = active(); var w = a.filter(function (o) { return o.status === 'wait'; }); var c = a.filter(function (o) { return o.status === 'cooking'; });
    var d = doneList().slice(0, 6);
    function block(o) {
      return '<article class="k-order' + lateCls(o) + flashCls(o) + '" data-order-no="' + o.no + '"><div class="k-oh"><span class="k-no">' + o.no + '</span><span class="k-tbl">' + esc(tableText(o)) + '</span><span class="k-right">' + warn(o) + '</span></div>' +
        '<p class="k-meta">' + metaLine(o) + '</p>' + items(o) + '<div class="k-act">' + actionBtn(o) + '</div></article>';
    }
    function doneRow(o) {
      return '<div class="ka-drow" data-order-no="' + o.no + '"><span class="k-no">' + o.no + '</span><span class="ka-dmeta"><span class="k-tbl">' + esc(tableText(o)) + '</span>' +
        '<span class="k-sum">' + DB.hm(o.doneMin || o.min) + ' 완료</span></span>' + actionBtn(o) + '</div>';
    }
    function col(key, title, list, fn, empty, extra) {
      return '<section class="ka-col ka-col-' + key + '" id="ka-col-' + key + '" role="tabpanel" aria-labelledby="ka-tab-' + key + '" data-col="' + key + '"><div class="ka-head"><h2>' + title + '</h2><span>' + list.length + '건</span></div>' + (extra || '') +
        '<div class="ka-list" data-keep-scroll="' + key + '">' + (list.length ? list.map(fn).join('') : '<p class="k-empty">' + empty + '</p>') + '</div></section>';
    }
    function tab(key, label, n) {
      return '<button type="button" class="ka-tab" role="tab" id="ka-tab-' + key + '" aria-controls="ka-col-' + key + '" aria-selected="' + (colSel === key) + '" data-action="col" data-col="' + key + '">' + label + ' <b>' + n + '</b></button>';
    }
    return '<div class="ka-switch" role="tablist" aria-label="열 선택">' + tab('w', '대기', w.length) + tab('c', '조리 중', c.length) + tab('d', '완료', d.length) + '</div>' +
      '<div class="ka-board" data-show="' + colSel + '">' +
      col('w', '대기', w, block, '대기 중인 주문이 없습니다', colSummary(w, '대기')) +
      col('c', '조리 중', c, block, '조리 중인 주문이 없습니다', colSummary(c, '경과')) +
      col('d', '완료 · 최근 6건', d, doneRow, '오늘 완료한 주문이 없습니다', '<p class="ka-note">되돌리면 조리 중으로 돌아갑니다</p>') + '</div>';
  }

  /* ---------- 완료 내역 ---------- */
  function renderDone() {
    var d = doneList();
    var cols = [{ label: '주문', m: 'main' }, { label: '테이블' }, { label: '주문 시각' }, { label: '완료 시각' }, { label: '걸린 시간', cls: 'num', m: 'end' }, { label: '품목' }, { label: '', cls: 'num', m: 'ctl' }];
    var rows = d.map(function (o) {
      var its = o.items.map(function (it) { return it.name + ' × ' + it.qty; }).join(', ');
      return { attrs: 'data-order-no="' + o.no + '"', cells: ['<span class="strong">' + o.no + '</span>', esc(tableText(o)), esc(o.time), DB.hm(o.doneMin || o.min), cookMin(o) + '분', esc(its),
        '<button type="button" class="btn btn-outline" data-action="undo">되돌리기</button>'],
        m2: esc(tableText(o)) + ' · ' + esc(o.time) + ' 주문 → ' + DB.hm(o.doneMin || o.min) + ' 완료 · ' + esc(its) };
    });
    return '<div class="k-page" data-keep-scroll="page"><div class="k-page-head"><div><h2>오늘 완료한 주문</h2><p class="k-sum">' + d.length + '건 · 되돌리면 조리 중으로 돌아갑니다</p></div></div>' +
      '<div class="table-wrap">' + UI.table(cols, rows, { empty: '오늘 완료한 주문이 없습니다' }) + '</div></div>';
  }

  /* ---------- 품절 관리 ---------- */
  function renderSoldout() {
    var menu = DB.menu(SID);
    if (!draft) { draft = {}; menu.forEach(function (m) { draft[m.id] = !!m.soldout; }); }
    var cats = {}; DB.cats(SID).forEach(function (c) { cats[c.id] = c.label; });
    var cols = [{ label: '메뉴', m: 'main' }, { label: '분류' }, { label: '가격', cls: 'num', m: 'end' }, { label: '상태' }, { label: '품절', cls: 'num', m: 'ctl' }];
    var rows = menu.map(function (m) {
      var on = draft[m.id];
      return { attrs: 'data-menu-row="' + m.id + '"', cells: ['<span class="strong">' + esc(m.name) + '</span>', esc(cats[m.cat] || ''), UI.won(m.price),
        '<span data-state>' + (on ? UI.badge('품절', 'bad') : UI.badge('판매 중', 'good')) + '</span>',
        '<button type="button" class="switch" role="switch" data-action="toggle-soldout" data-menu="' + m.id + '" aria-checked="' + on + '" aria-label="' + esc(m.name) + ' 품절"><span></span></button>'],
        m2: esc(cats[m.cat] || '') + ' · <span data-state2>' + (on ? '품절' : '판매 중') + '</span>' };
    });
    var n = Object.keys(draft).filter(function (k) { return draft[k]; }).length;
    return '<div class="k-page" data-keep-scroll="page"><div class="k-page-head"><div><h2>성수점 메뉴 ' + menu.length + '개</h2><p class="k-sum" data-soldout-sum>품절 ' + n + '개 · 저장하면 POS 메뉴에 바로 반영됩니다</p></div>' +
      '<button type="button" class="btn btn-primary" data-action="save-soldout">품절 저장</button></div>' +
      '<div class="table-wrap">' + UI.table(cols, rows) + '</div></div>';
  }

  /* ---------- 틀 ---------- */
  var TITLES = { '/': '주문 보드', '/done': '완료 내역', '/soldout': '품절 관리' };
  function paint(path, inner) {
    var keep = {};
    document.querySelectorAll('[data-keep-scroll]').forEach(function (el) { keep[el.getAttribute('data-keep-scroll')] = [el.scrollTop, el.scrollLeft]; });
    var a = active(); var nw = a.filter(function (o) { return o.status === 'wait'; }).length;
    var tabs = [['#/', '주문 보드', '/'], ['#/done', '완료 내역', '/done'], ['#/soldout', '품절 관리', '/soldout']].map(function (t) {
      return '<a class="k-tab" href="' + t[0] + '"' + (path === t[2] ? ' aria-current="page"' : '') + '>' + t[1] + '</a>';
    }).join('');
    document.getElementById('app').innerHTML = '<div class="kds" data-kds>' +
      '<header class="k-top"><div class="k-id">' + UI.LOGO + '<h1 class="title">' + esc(TITLES[path] || '주방 화면') + '</h1><span class="k-store">성수점 주방</span></div>' +
      '<div class="k-status"><span class="k-clock" aria-label="현재 시각">' + DB.nowHM() + '</span><span>대기 <b>' + nw + '</b> · 조리 중 <b>' + (a.length - nw) + '</b></span></div>' +
      '<nav class="k-tabs" aria-label="주방 화면 메뉴">' + tabs + '</nav>' +
      '<button type="button" class="icon-btn" data-action="device-menu" aria-label="기기 메뉴" aria-haspopup="menu" aria-expanded="false">' + icon('menu-dots') + '</button></header>' +
      '<main class="k-main"><div class="k-panel" data-panel>' + inner + '</div></main>' +
      '<footer class="k-foot"><span>시연용 프로토타입 · 샘플 데이터</span><span>솔담외식(가상 브랜드)</span><span>아이콘 Uicons by Flaticon</span></footer></div>';
    document.querySelectorAll('[data-keep-scroll]').forEach(function (el) { var k = keep[el.getAttribute('data-keep-scroll')]; if (k) { el.scrollTop = k[0]; el.scrollLeft = k[1]; } });
  }

  UI.before(function (path) {
    if (path === '/login') return null;
    if (!DB.S.session.kds) return '/login';
    return null;
  });
  UI.route(/^\/$/, function () { draft = null; paint('/', renderBoard()); });
  UI.route(/^\/done$/, function () { draft = null; paint('/done', renderDone()); });
  UI.route(/^\/soldout$/, function () { paint('/soldout', renderSoldout()); });
  UI.route(/^\/login$/, function () {
    UI.login({ brand: '솔담 주방화면', title: '기기 로그인', idLabel: '기기 아이디', id: 'soldam-s1-kds1',
      onLogin: function () { DB.S.session.kds = true; DB.save(); location.hash = '#/'; UI.toast('성수점 주방으로 로그인했습니다'); } });
  });
  UI.notFound(function () {
    paint('', '<div class="k-page"><h2 class="sub">페이지를 찾을 수 없습니다</h2><p class="k-sum mt-2">주소가 바뀌었거나 없는 화면입니다.</p><a class="btn btn-primary mt-6" href="#/">주문 보드로</a></div>');
  });

  /* ---------- 조작 ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-action]'); if (!b || !document.getElementById('app').contains(b)) return;
    var act = b.getAttribute('data-action');
    var host = b.closest('[data-order-no]'); var no = host && host.getAttribute('data-order-no');
    if (act === 'start' || act === 'done' || act === 'undo') {
      var to = act === 'start' ? 'cooking' : act === 'done' ? 'done' : 'cooking';
      var o = DB.setStatus(SID, no, to);
      UI.render(true);
      if (o) UI.toast(act === 'start' ? '주문 ' + no + ' 조리 시작' : act === 'done' ? '주문 ' + no + ' 완료 · 매장 매출에 반영' : '주문 ' + no + '을 조리 중으로 되돌렸습니다');
      return;
    }
    if (act === 'check') {
      var od = DB.order(SID, no); if (!od) return;
      var i = b.getAttribute('data-idx'); od.checked = od.checked || {}; od.checked[i] = !od.checked[i];
      DB.save(); UI.render(true); return;
    }
    if (act === 'col') { colSel = b.getAttribute('data-col'); UI.render(true); var t = document.getElementById('ka-tab-' + colSel); if (t) t.focus(); return; }
    if (act === 'toggle-soldout') {
      var id = b.getAttribute('data-menu'); draft[id] = !draft[id];
      b.setAttribute('aria-checked', String(draft[id]));
      var tr = b.closest('tr'); tr.querySelector('[data-state]').innerHTML = draft[id] ? UI.badge('품절', 'bad') : UI.badge('판매 중', 'good');
      var s2 = tr.querySelector('[data-state2]'); if (s2) s2.textContent = draft[id] ? '품절' : '판매 중';
      var n = Object.keys(draft).filter(function (k) { return draft[k]; }).length;
      document.querySelector('[data-soldout-sum]').textContent = '품절 ' + n + '개 · 저장하면 POS 메뉴에 바로 반영됩니다';
      return;
    }
    if (act === 'save-soldout') {
      var cnt = 0; DB.menu(SID).forEach(function (m) { m.soldout = !!draft[m.id]; if (m.soldout) cnt++; });
      DB.save(); draft = null; UI.render(true); UI.toast('품절 ' + cnt + '개 저장 · POS 메뉴에 반영했습니다'); return;
    }
    if (act === 'device-menu') {
      var dd = UI.menu(b, '<div class="dd-head">성수점 주방 · 주방 모니터 1</div>' +
        '<a class="dd-item" role="menuitem" data-link="pos" href="pos.html">' + icon('cash-register') + 'POS 화면</a>' +
        '<a class="dd-item" role="menuitem" data-link="store" href="index.html#/sales">' + icon('shop') + '매장 관리</a>' +
        '<div class="dd-sep" role="separator"></div><button type="button" class="dd-item" role="menuitem" data-logout>' + icon('sign-out-alt') + '로그아웃</button>', 'right');
      dd.querySelector('[data-logout]').addEventListener('click', function () { DB.S.session.kds = false; DB.save(); location.hash = '#/login'; });
    }
  });

  /* 경과 시간·시계: 30초마다 다시 그림(열린 대화창·메뉴가 없을 때) */
  setInterval(function () { if (!document.querySelector('.dd') && !UI.dialogOpen() && UI.path() !== '/login') UI.render(true); }, 30000);

  UI.resetRule = function () {
    if (document.body.classList.contains('has-dlg')) return false;
    var f = document.querySelector('.k-foot');
    return !f || f.getBoundingClientRect().bottom <= innerHeight + 0.5;
  };
  UI.initReset({ position: 'bottom-left', home: '#/' });
  UI.start();
})();
