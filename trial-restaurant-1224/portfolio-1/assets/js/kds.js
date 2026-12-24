/* 주방 화면(KDS) — 성수점 주방 기기 */
(function () {
  'use strict';
  var D = Data, U = UI, ic = U.icon, esc = U.esc;
  if (!U.guard('kds', 'kds.html')) return;
  var STORE = 'SS';
  var store = D.db().idx.store[STORE];
  var user = { name: '성수점 주방', role: store.name + ' · 주방 기기', photo: null };
  var app = document.getElementById('app');
  var tb = U.topbar({
    page: 'kds', store: store.name, user: user,
    onMenu: function () {
      var h = location.hash;
      U.drawer({ title: '주방 화면', items: [
        { href: '#/active', label: '진행 중 주문', ic: 'utensils', on: h !== '#/done' },
        { href: '#/done', label: '완료 주문', ic: 'check', on: h === '#/done' }
      ], note: store.name + ' 주방 기기' });
    },
    notifs: function () {
      return active().filter(isLate).map(function (o) { return { id: 'kds-late-' + o.id, title: o.no + '번 주문이 ' + elapsed(o) + '분째 조리 중이에요', sub: o.type + (o.table ? ' · 테이블 ' + o.table : '') + ' · ' + U.time(o.min) + ' 접수', href: '#/active', ic: 'hourglass', warn: true }; });
    }
  });
  document.body.insertBefore(tb, app);
  var tabrow = document.createElement('div'); tabrow.className = 'tabrow';
  app.before(tabrow);

  function settings() { return D.ch().settings; }
  function todays() { return D.db().orders.filter(function (o) { return o.storeId === STORE && o.d === D.TODAY; }); }
  function active() { return todays().filter(function (o) { return o.status === '조리 중'; }).sort(function (a, b) { return a.min - b.min; }); }
  function done() { return todays().filter(function (o) { return o.status === '조리 완료'; }).sort(function (a, b) { return (b.doneMin || 0) - (a.doneMin || 0) || b.no - a.no; }); }
  function elapsed(o) { return Math.max(0, D.nowMin() - o.min); }
  function isLate(o) { return elapsed(o) >= (settings().kdsLate || 15); }
  function totalQty(o) { return o.items.reduce(function (s, it) { return s + it.qty; }, 0); }
  function ago(o) { var e = elapsed(o); return e < 1 ? '방금 전' : e + '분 전'; }
  function typeBadge(o, big) { return '<span class="circle ' + (o.type === '매장' ? 'circle-teal' : '') + '" aria-label="' + o.type + '">' + (o.type === '매장' ? '매' : '포') + '</span>'; }

  function renderTabs(screen) {
    var a = active().length, d = done().length;
    var view = settings().kdsView || 'grid';
    tabrow.innerHTML = '<div class="tabs" role="tablist" aria-label="주문 현황">' +
      '<a class="tab ' + (screen === 'active' ? 'is-on' : '') + '" role="tab" aria-selected="' + (screen === 'active') + '" href="#/active">진행<span class="cnt">' + a + '</span></a>' +
      '<a class="tab ' + (screen === 'done' ? 'is-on' : '') + '" role="tab" aria-selected="' + (screen === 'done') + '" href="#/done">완료<span class="cnt">' + d + '</span></a></div>' +
      '<div class="tools">' +
      '<button class="tool" type="button" data-t="refresh" aria-label="다시 불러오기">' + ic('refresh') + '</button>' +
      (screen === 'active' ? '<div class="seg" role="group" aria-label="보기 방식"><button type="button" data-view="grid" aria-pressed="' + (view === 'grid') + '" aria-label="격자 보기">' + ic('grid') + '</button><button type="button" data-view="list" aria-pressed="' + (view === 'list') + '" aria-label="목록 보기">' + ic('list') + '</button></div>' +
        '<button class="tool" type="button" data-t="all"' + (a ? '' : ' disabled') + '>전체완료</button>' : '') +
      '<button class="tool" type="button" data-t="settings" aria-label="설정">' + ic('gear') + '</button></div>';
    tabrow.querySelector('[data-t=refresh]').onclick = function () { D.reload(); render(); U.toast('주문을 다시 불러왔어요', 'refresh'); };
    tabrow.querySelector('[data-t=settings]').onclick = openSettings;
    var all = tabrow.querySelector('[data-t=all]'); if (all) all.onclick = completeAll;
    tabrow.querySelectorAll('[data-view]').forEach(function (b) { b.onclick = function () { D.act.setting('kdsView', b.getAttribute('data-view')); }; });
  }
  function completeAll() {
    var list = active(); if (!list.length) return;
    U.confirm({ title: '진행 중 주문 ' + list.length + '건을 모두 완료할까요?', body: '완료 탭에서 하나씩 되돌릴 수 있어요.', ok: '모두 완료' }).then(function (ok) {
      if (!ok) return;
      var ch = D.ch(); list.forEach(function (o) { ch.orderPatch[o.id] = Object.assign(ch.orderPatch[o.id] || {}, { status: '조리 완료', doneMin: D.nowMin() }); });
      D.act.setting('kdsLate', settings().kdsLate); U.toast(list.length + '건을 완료했어요');
    });
  }
  function itemRows(o, list) {
    return o.items.map(function (it, i) {
      var isDone = (o.doneItems || []).indexOf(i) >= 0;
      var opts = it.opts.map(function (op) { return '<span class="op">ㄴ ' + esc(op.n) + '</span>'; }).join('');
      return '<button type="button" class="kitem ' + (isDone ? 'is-done' : '') + '" data-item="' + i + '" aria-pressed="' + isDone + '">' +
        (list ? '' : '<span class="q">' + it.qty + '</span>') + '<span class="nm">' + esc(it.name) + (list ? ' ' + it.qty : '') + opts + '</span>' + ic('check', 'ck') + '</button>';
    }).join('');
  }
  function cardHtml(o) {
    var late = isLate(o);
    return '<article class="kcard" data-testid="kds-card" data-order-no="' + o.no + '" data-late="' + late + '" aria-label="' + o.no + '번 주문">' +
      '<div class="khead" data-testid="kds-card-head"><button type="button" class="khead-l" data-detail aria-label="' + o.no + '번 주문 자세히">' + typeBadge(o) + '<span>' + o.type + ' #' + String(o.no).padStart(2, '0') + '</span>' + ic('chevR') + '</button>' +
      '<span class="ktime">' + (late ? '<span class="late-label" data-testid="late-label">지연</span>' : '') + ago(o) + '</span></div>' +
      '<div class="kbody"><div class="kmeta"><span>' + (o.table ? '테이블 ' + o.table : '포장') + '</span><span>·</span><span>' + U.time(o.min) + ' 접수</span></div>' +
      (o.memo ? '<div class="kmemo">' + ic('info') + '<span>' + esc(o.memo) + '</span></div>' : '') + itemRows(o) + '</div>' +
      '<div class="kfoot">' + (o.type === '매장' ? '<button type="button" class="btn btn-primary ' + (o.called ? 'is-called' : '') + '" data-call>' + (o.called ? ic('check', 'ico-16') + '호출됨' : '호출') + '</button>' : '') +
      '<button type="button" class="btn btn-dark" data-testid="kds-complete" data-done>' + totalQty(o) + '개·완료</button></div></article>';
  }
  function listHtml(o) {
    var late = isLate(o);
    return '<section class="kl-group" data-testid="kds-card" data-order-no="' + o.no + '" data-late="' + late + '">' +
      '<div class="kl-top"><span>' + o.type + ' ' + String(o.no).padStart(2, '0') + (o.table ? ' · 테이블 ' + o.table : '') + '</span><span class="ktime">' + (late ? '<span class="late-label" data-testid="late-label">지연</span>' : '') + ago(o) + '</span></div>' +
      '<div class="kl-sum">' + typeBadge(o) + '<b>메뉴 ' + totalQty(o) + '개 · ' + U.won(o.amount) + '</b><button type="button" class="btn btn-dark" data-testid="kds-complete" data-done>완료</button></div>' +
      (o.memo ? '<div class="kmemo" style="margin:0 16px 8px 33px">' + ic('info') + '<span>' + esc(o.memo) + '</span></div>' : '') +
      '<div class="kl-items">' + itemRows(o, true) + '</div></section>';
  }
  function bindCards(main) {
    main.querySelectorAll('[data-order-no]').forEach(function (card) {
      var no = +card.getAttribute('data-order-no');
      var o = active().filter(function (x) { return x.no === no; })[0]; if (!o) return;
      card.querySelectorAll('[data-item]').forEach(function (b) {
        b.onclick = function () {
          var i = +b.getAttribute('data-item'); var di = (o.doneItems || []).slice(); var k = di.indexOf(i);
          if (k >= 0) di.splice(k, 1); else di.push(i);
          D.act.patchOrder(o.id, { doneItems: di });
        };
      });
      var c = card.querySelector('[data-call]'); if (c) c.onclick = function () { D.act.patchOrder(o.id, { called: true }); U.toast(o.no + '번 주문 서빙을 홀에 알렸어요', 'bellRing'); };
      card.querySelector('[data-done]').onclick = function () {
        card.classList.add('is-leaving');
        setTimeout(function () { D.act.completeOrder(o.id); U.toast(o.no + '번 주문을 완료했어요'); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160);
      };
      var dt = card.querySelector('[data-detail]'); if (dt) dt.onclick = function () { openDetail(o); };
    });
  }
  function openDetail(o) {
    U.modal({
      title: o.type + ' #' + String(o.no).padStart(2, '0') + ' 주문',
      body: '<p class="muted" style="margin:0 0 12px">' + (o.table ? '테이블 ' + o.table + ' · ' : '') + U.time(o.min) + ' 접수 · ' + elapsed(o) + '분 경과 · ' + o.pay + ' ' + U.won(o.amount) + '</p>' +
        (o.memo ? '<div class="kmemo" style="margin:0 0 12px">' + ic('info') + '<span>' + esc(o.memo) + '</span></div>' : '') +
        '<table class="tbl"><thead><tr><th>메뉴</th><th class="num">수량</th><th>상태</th></tr></thead><tbody>' + o.items.map(function (it, i) {
          var dn = (o.doneItems || []).indexOf(i) >= 0;
          return '<tr><td><span class="t-name">' + esc(it.name) + '</span>' + it.opts.map(function (op) { return '<div class="t-sub">ㄴ ' + esc(op.n) + '</div>'; }).join('') + '</td><td class="num">' + it.qty + '</td><td>' + (dn ? '<span class="badge badge-blue">' + ic('check') + '조리 끝</span>' : '<span class="badge">조리 중</span>') + '</td></tr>';
        }).join('') + '</tbody></table>',
      foot: '<button class="btn" type="button" data-close>닫기</button>'
    });
  }
  function openSettings() {
    var s = settings(); var late = s.kdsLate || 15, view = s.kdsView || 'grid';
    U.modal({
      title: '주문 현황 설정',
      body: '<div class="settings-row"><div><b>지연 표시 기준</b><span class="small muted">접수 후 이 시간이 지나면 카드 머리에 \'지연\'을 표시해요</span></div></div>' +
        '<div class="chips" data-late>' + [10, 15, 20, 25].map(function (m) { return '<button type="button" class="chip" aria-pressed="' + (m === late) + '" data-v="' + m + '">' + m + '분</button>'; }).join('') + '</div>' +
        '<div class="settings-row" style="margin-top:12px"><div><b>보기 방식</b><span class="small muted">격자는 카드 열, 목록은 주문 묶음 세로 목록</span></div></div>' +
        '<div class="chips" data-viewc>' + [['grid', '격자 보기'], ['list', '목록 보기']].map(function (v) { return '<button type="button" class="chip" aria-pressed="' + (v[0] === view) + '" data-v="' + v[0] + '">' + v[1] + '</button>'; }).join('') + '</div>',
      foot: '<button class="btn" type="button" data-close>취소</button><button class="btn btn-primary" type="button" data-save>확인</button>',
      onMount: function (el, api) {
        ['[data-late]', '[data-viewc]'].forEach(function (sel) {
          el.querySelectorAll(sel + ' .chip').forEach(function (b) { b.onclick = function () { el.querySelectorAll(sel + ' .chip').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }; });
        });
        el.querySelector('[data-save]').onclick = function () {
          var ch = D.ch(); ch.settings.kdsLate = +el.querySelector('[data-late] [aria-pressed=true]').getAttribute('data-v'); ch.settings.kdsView = el.querySelector('[data-viewc] [aria-pressed=true]').getAttribute('data-v');
          api.close(); D.act.setting('kdsLate', ch.settings.kdsLate); U.toast('설정을 저장했어요');
        };
      }
    });
  }
  var donePage = 1;
  function render() {
    var screen = location.hash === '#/done' ? 'done' : 'active';
    tb.setScreen('주문 현황', screen === 'active' ? '진행' : '완료');
    tb.refresh();
    renderTabs(screen);
    var mobile = matchMedia('(max-width: 760px)').matches;
    var main = document.createElement('main'); main.setAttribute('data-screen', screen); main.id = 'main';
    var list = active();
    var head = '<div class="kl-head"><div><div class="cap">' + U.time(D.nowMin()) + ' 기준</div><h1>' + (screen === 'active' ? list.length + '건 주문 진행중' : done().length + '건 완료') + '</h1></div>' + (screen === 'active' && list.length ? '<button type="button" class="btn btn-soft" data-allm>전체완료</button>' : '') + '</div>';
    if (screen === 'active') {
      var view = mobile ? 'list' : (settings().kdsView || 'grid');
      if (!list.length) main.innerHTML = head + '<div class="kds-empty">' + ic('utensils') + '<b>들어온 주문이 없어요</b><p class="small">POS에서 결제하면 여기에 바로 떠요</p></div>';
      else if (view === 'grid') main.innerHTML = '<h1 class="sr-only">진행 중 주문</h1><div class="kds-board">' + list.map(cardHtml).join('') + '</div>';
      else main.innerHTML = head + '<div class="klist">' + list.map(listHtml).join('') + '</div>';
      bindCards(main);
    } else {
      var dl = done(); var per = 10; var pages = Math.max(1, Math.ceil(dl.length / per)); if (donePage > pages) donePage = pages;
      var rows = dl.slice((donePage - 1) * per, donePage * per);
      main.innerHTML = head + '<div class="done-wrap"><div class="box"><h1 class="sr-only">완료 주문</h1>' + (dl.length ? '<table class="tbl resp"><thead><tr><th>주문</th><th>접수</th><th>완료</th><th>메뉴</th><th class="num">금액</th><th><span class="sr-only">되돌리기</span></th></tr></thead><tbody>' +
        rows.map(function (o) {
          var sum = o.items.map(function (it) { return it.name + ' ' + it.qty; }).join(', ');
          return '<tr><td data-label="주문"><div class="cell-person">' + typeBadge(o) + '<span class="t-name">' + o.type + ' #' + String(o.no).padStart(2, '0') + '</span></div></td><td data-label="접수" class="tnum">' + U.time(o.min) + '</td><td data-label="완료" class="tnum">' + U.time(o.doneMin) + ' <span class="badge">' + ic('check') + '완료</span></td><td data-label="메뉴" style="max-width:360px">' + esc(sum) + '</td><td data-label="금액" class="num">' + U.won(o.amount) + '</td><td class="num"><button type="button" class="btn" data-undo="' + o.id + '">' + ic('undo') + '되돌리기</button></td></tr>';
        }).join('') + '</tbody></table>' + U.pager(dl.length, donePage, per) : '<div class="empty">' + ic('check') + '아직 완료한 주문이 없어요</div>') + '</div></div>';
      main.querySelectorAll('[data-undo]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-undo'); D.act.undoOrder(id); U.toast('진행 중으로 되돌렸어요', 'undo'); }; });
      U.bindPager(main, function (p) { donePage = p; render(); });
    }
    var am = main.querySelector('[data-allm]'); if (am) am.onclick = completeAll;
    var old = document.getElementById('main'); if (old) old.replaceWith(main); else app.appendChild(main);
    resetZone(main);
  }
  // 휴대폰: 초기화 단추는 목록 끝(바닥 여백)이 보일 때만 보인다 — 목록 구역 단위로 숨김
  var zoneObs = null;
  function resetZone(main) {
    var btn = document.getElementById('kit-reset'); if (!btn) return;
    if (zoneObs) { zoneObs.disconnect(); zoneObs = null; }
    if (!matchMedia('(max-width: 760px)').matches || !('IntersectionObserver' in window)) { btn.style.display = ''; return; }
    var z = document.createElement('div'); z.className = 'reset-zone'; z.setAttribute('aria-hidden', 'true'); main.appendChild(z);
    btn.style.display = 'none';
    zoneObs = new IntersectionObserver(function (es) { btn.style.display = es[0].isIntersecting ? '' : 'none'; });
    zoneObs.observe(z);
  }
  D.onChange(render);
  window.addEventListener('hashchange', function () { donePage = 1; render(); });
  matchMedia('(max-width: 760px)').addEventListener('change', render);
  setInterval(function () { if (!document.querySelector('.scrim')) render(); }, 30000);
  if (!location.hash) history.replaceState(null, '', '#/active');
  U.setupReset('kds');
  render();
})();
