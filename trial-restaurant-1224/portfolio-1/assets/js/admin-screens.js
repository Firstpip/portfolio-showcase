/* 통합관리 — 단안 화면: 통계·매출·재고·메뉴·직원·근로계약·휴가·근태·급여·매장 관리 */
(function () {
  'use strict';
  var A = window.Admin; if (!A || A.blocked) return;
  var D = Data, U = UI, ic = U.icon, esc = U.esc, S = A.screens;
  var PAY = [['카드', ''], ['간편결제', 'alt2'], ['현금', 'alt']];

  function periodChips(st, keys) {
    return '<div class="chips" role="group" aria-label="기간">' + keys.map(function (k) { return '<button type="button" class="chip" data-period="' + k + '" aria-pressed="' + (st.period === k) + '">' + A.periods[k][0] + '</button>'; }).join('') + '</div>';
  }
  function bindPeriod(page, st) { page.querySelectorAll('[data-period]').forEach(function (b) { b.onclick = function () { st.period = b.getAttribute('data-period'); st.d0 = A.periods[st.period][1]; st.d1 = A.periods[st.period][2]; st.page = 1; A.rerender(); }; }); }
  function rangeBox(st) {
    return '<label class="daterange"><span class="sr-only">시작일</span>' + A.dateSel('data-d0', st.d0, D.ORD_FROM, D.TODAY, 'rsel') + '<span class="muted">–</span><span class="sr-only">종료일</span>' + A.dateSel('data-d1', st.d1, D.ORD_FROM, D.TODAY, 'rsel') + '' + ic('cal') + '</label>';
  }
  function bindRange(page, st) {
    var a = page.querySelector('[data-d0]'), b = page.querySelector('[data-d1]');
    function go() { var x = A.fromIso(a.value), y = A.fromIso(b.value); if (x > y) { var t = x; x = y; y = t; } st.d0 = Math.max(D.ORD_FROM, x); st.d1 = Math.min(D.TODAY, y); st.period = null; st.page = 1; A.rerender(); }
    if (a) { a.onchange = go; b.onchange = go; }
  }
  function rangeLabel(d0, d1) { return d0 === d1 ? U.md(d0) + ' (' + U.wd(d0) + ')' : U.md(d0) + ' – ' + U.md(d1); }
  function prevLabel(st) { if (st.period === 'today') return '지난주 ' + U.wd(D.TODAY) + '요일'; if (st.period === 'yesterday') return '지난주 ' + U.wd(D.TODAY - 1) + '요일'; if (st.period === 'week') return '지난주'; if (st.period === 'lastweek') return '그 전 주'; if (st.period === 'month') return '지난달 같은 기간'; return '이전 기간'; }

  /* ===== 통계 ===== */
  S.stats = function (page) {
    var st = A.state('stats', { period: 'week', d0: A.periods.week[1], d1: A.periods.week[2], trend: 'day', rankStore: 'ALL' });
    var stores = A.stores();
    var orders = D.ordersOf(A.org(), st.d0, st.d1).filter(function (o) { return o.status !== '환불'; });
    var sum = D.summarize(orders);
    var bySt = stores.map(function (s) { var r = D.summarize(orders.filter(function (o) { return o.storeId === s.id; })); return { s: s, v: r.gross, c: r.count }; }).sort(function (a, b) { return b.v - a.v; });
    var maxS = Math.max.apply(null, bySt.map(function (x) { return x.v; }).concat([1]));
    var buckets = [], labels = [];
    if (st.trend === 'day' && st.d1 > st.d0) { for (var d = st.d0; d <= st.d1; d++) { buckets.push(orders.filter(function (o) { return o.d === d; }).reduce(function (s, o) { return s + o.amount; }, 0)); labels.push(D.ymd(d).d + '(' + U.wd(d) + ')'); } }
    else { for (var h = 7; h <= 21; h++) { buckets.push(orders.filter(function (o) { return Math.floor(o.min / 60) === h; }).reduce(function (s, o) { return s + o.amount; }, 0)); labels.push(h + '시'); } }
    var maxB = Math.max.apply(null, buckets.concat([1])); var topB = buckets.indexOf(maxB);
    var rankOrders = st.rankStore === 'ALL' ? orders : orders.filter(function (o) { return o.storeId === st.rankStore; });
    var mm = {}; rankOrders.forEach(function (o) { o.items.forEach(function (it) { var k = it.menuId; var x = mm[k] || (mm[k] = { id: k, name: it.name, store: o.storeId, q: 0, v: 0 }); x.q += it.qty; x.v += it.price * it.qty; }); });
    var ranks = Object.keys(mm).map(function (k) { return mm[k]; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 8);
    page.innerHTML = A.head('stats', '<button type="button" class="btn" data-csv>' + ic('download') + '엑셀 내려받기</button>') +
      '<div class="toolbar">' + periodChips(st, ['today', 'week', 'month']) + rangeBox(st) + '</div>' +
      '<div class="kpis kpis-4" style="margin-bottom:24px"><div class="kpi"><div class="k-label">실매출</div><div class="k-val">' + U.won(sum.gross) + '</div><div class="k-sub muted">' + rangeLabel(st.d0, st.d1) + '</div></div><div class="kpi"><div class="k-label">주문 건</div><div class="k-val">' + U.n(sum.count) + '건</div><div class="k-sub muted">매장 ' + stores.length + '곳</div></div><div class="kpi"><div class="k-label">건당 평균가</div><div class="k-val">' + U.won(sum.avg) + '</div></div><div class="kpi"><div class="k-label">포장 비중</div><div class="k-val">' + (sum.gross ? Math.round(sum.byType['포장'] / sum.gross * 100) : 0) + '%</div><div class="k-sub muted">' + U.n(sum.byTypeCount['포장']) + '건</div></div></div>' +
      '<div class="cols2"><section class="box box-pad"><div class="sec-head"><h2 class="sec-title">매장 비교</h2><span class="small muted">실매출 높은 순</span></div>' + bySt.map(function (x, i) { return '<div class="hbar-row ' + (i === 0 ? 'is-top' : '') + '" title="' + esc(x.s.name) + ' ' + U.won(x.v) + '"><span class="nm">' + esc(x.s.short || x.s.name) + '</span><div class="hbar"><i style="width:' + (x.v / maxS * 100) + '%"></i></div><span class="v">' + U.won(x.v) + '<small>' + U.n(x.c) + '건</small></span></div>'; }).join('') + '</section>' +
      '<section class="box box-pad"><div class="sec-head"><h2 class="sec-title">결제 수단 비중</h2></div><div class="bar-track" style="height:12px;margin:8px 0 12px">' + PAY.map(function (p) { return '<div class="bar-fill ' + p[1] + '" style="width:' + (sum.gross ? sum.byPay[p[0]] / sum.gross * 100 : 0) + '%" title="' + p[0] + ' ' + U.won(sum.byPay[p[0]]) + '"></div>'; }).join('') + '</div>' +
      PAY.map(function (p) { return '<div class="hbar-row" style="grid-template-columns:20px 1fr auto"><span class="legend-dot ' + p[1] + '"></span><span><b>' + p[0] + '</b> <span class="muted">' + (sum.gross ? Math.round(sum.byPay[p[0]] / sum.gross * 100) : 0) + '%</span></span><span class="v">' + U.won(sum.byPay[p[0]]) + '<small>' + U.n(sum.byPayCount[p[0]]) + '건</small></span></div>'; }).join('') + '</section></div>' +
      '<section class="box box-pad" style="margin-top:24px"><div class="sec-head"><h2 class="sec-title">' + (st.trend === 'day' && st.d1 > st.d0 ? '일별 매출 추이' : '시간대별 매출') + '</h2><div class="chips"><button type="button" class="chip" data-trend="day" aria-pressed="' + (st.trend === 'day') + '">일별</button><button type="button" class="chip" data-trend="hour" aria-pressed="' + (st.trend === 'hour') + '">시간대별</button></div></div>' +
      '<div class="vchart">' + buckets.map(function (v, i) { return '<div class="vcol ' + (i === topB ? 'is-top' : '') + '" title="' + labels[i] + ' ' + U.won(v) + '"><span class="vv">' + U.barLabel(v, i === topB) + '</span><div class="vbar" style="height:' + Math.max(2, v / maxB * 180) + 'px"></div></div>'; }).join('') + '</div><div class="vlabels">' + labels.map(function (l) { return '<span>' + l + '</span>'; }).join('') + '</div></section>' +
      '<section class="box box-pad" style="margin-top:24px"><div class="sec-head"><h2 class="sec-title">메뉴 순위</h2><span class="small muted">금액 기준</span></div>' + (A.org() === 'ALL' ? '<div class="chips" style="margin-bottom:8px">' + [['ALL', '전체']].concat(D.db().stores.map(function (s) { return [s.id, s.short]; })).map(function (x) { return '<button type="button" class="cchip" data-rank="' + x[0] + '" aria-pressed="' + (st.rankStore === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="cols2" style="gap:0 32px">' + ranks.map(function (r, i) { return '<div class="rank"><span class="no">' + (i + 1) + '</span><div><b>' + esc(r.name) + '</b><span class="small muted">' + esc(A.storeName(r.store)) + ' · ' + U.n(r.q) + '개</span></div><span class="v">' + U.won(r.v) + '</span></div>'; }).join('') + '</div></section>';
    bindPeriod(page, st); bindRange(page, st);
    page.querySelectorAll('[data-trend]').forEach(function (b) { b.onclick = function () { st.trend = b.getAttribute('data-trend'); A.rerender(); }; });
    page.querySelectorAll('[data-rank]').forEach(function (b) { b.onclick = function () { st.rankStore = b.getAttribute('data-rank'); A.rerender(); }; });
    page.querySelector('[data-csv]').onclick = function () { U.download('통계_매장비교_' + A.iso(st.d0) + '_' + A.iso(st.d1) + '.csv', [['매장', '실매출', '주문 건']].concat(bySt.map(function (x) { return [x.s.name, x.v, x.c]; }))); };
  };

  /* ===== 매출 ===== */
  S.sales = function (page) {
    var st = A.state('sales', { period: 'today', d0: D.TODAY, d1: D.TODAY, dine: true, take: true, page: 1 });
    var all = D.ordersOf(A.org(), st.d0, st.d1).filter(function (o) { return (st.dine || o.type !== '매장') && (st.take || o.type !== '포장'); });
    var cut = st.period === 'today' ? D.nowMin() : 1440;
    var pr = A.prevRange(st.d0, st.d1);
    var prev = !pr ? [] : D.ordersOf(A.org(), pr[0], pr[1]).filter(function (o) { return (st.dine || o.type !== '매장') && (st.take || o.type !== '포장') && (o.d < pr[1] || o.min <= cut); });
    var s = D.summarize(all), p = D.summarize(prev);
    var diff = s.gross - p.gross, cdiff = s.count - p.count;
    var days = []; for (var d = st.d1; d >= Math.max(D.ORD_FROM, st.d0 - (st.d0 === st.d1 ? 13 : 0)); d--) days.push(d);
    var per = 10, pages = Math.max(1, Math.ceil(days.length / per)); if (st.page > pages) st.page = pages;
    var rows = days.slice((st.page - 1) * per, st.page * per).map(function (d) { var r = D.summarize(D.ordersOf(A.org(), d, d).filter(function (o) { return (st.dine || o.type !== '매장') && (st.take || o.type !== '포장'); })); return { d: d, r: r }; });
    var tot = days.map(function (d) { return D.summarize(D.ordersOf(A.org(), d, d).filter(function (o) { return (st.dine || o.type !== '매장') && (st.take || o.type !== '포장'); })); }).reduce(function (a, r) { a.gross += r.gross; a.count += r.count; a.refund += r.refund; PAY.forEach(function (x) { a.byPay[x[0]] += r.byPay[x[0]]; }); return a; }, { gross: 0, count: 0, refund: 0, byPay: { '카드': 0, '간편결제': 0, '현금': 0 } });
    var dine = s.gross ? Math.round(s.byType['매장'] / s.gross * 100) : 0;
    page.innerHTML = A.head('sales', '<button type="button" class="btn" data-csv>' + ic('download') + '엑셀 내려받기</button>') +
      '<div class="toolbar">' + periodChips(st, ['yesterday', 'today', 'week', 'month']) + rangeBox(st) + '</div>' +
      '<div class="optrow"><label class="check"><input type="checkbox" data-dine ' + (st.dine ? 'checked' : '') + '>매장 주문 포함</label><label class="check"><input type="checkbox" data-take ' + (st.take ? 'checked' : '') + '>포장 주문 포함</label><span class="right">POS 결제 기준 · 00시–24시 집계 · ' + esc(A.orgName()) + '</span></div>' +
      '<div class="kpis" style="margin-bottom:16px"><div class="kpi"><div class="k-label">실매출</div><div class="k-val" data-testid="sales-total">' + U.won(s.gross) + '</div>' + (pr ? '<div class="k-sub ' + (diff >= 0 ? 'up' : 'down') + '">' + prevLabel(st) + '보다 ' + U.signedWon(diff) + '</div>' : '<div class="k-sub muted">' + A.noPrev() + '</div>') + '</div>' +
      '<div class="kpi"><div class="k-label">주문건 / 건당 평균가</div><div class="k-val">' + U.slash(U.n(s.count) + '건', U.won(s.avg)) + '</div>' + (pr ? '<div class="k-sub ' + (cdiff >= 0 ? 'up' : 'down') + '">' + prevLabel(st) + '보다 ' + (cdiff >= 0 ? '+' : '−') + Math.abs(cdiff) + '건</div>' : '') + '</div>' +
      '<div class="kpi" style="border-top:1px solid var(--grey-200)"><div class="k-label">환불</div><div class="k-val">' + (s.refund ? '−' + U.n(s.refund) : '0') + '원</div><div class="k-sub muted">' + s.refundCount + '건</div></div>' +
      '<div class="kpi" style="border-top:1px solid var(--grey-200)"><div class="k-label">현금 매출</div><div class="k-val">' + U.won(s.byPay['현금']) + '</div><div class="k-sub muted">' + s.byPayCount['현금'] + '건</div></div></div>' +
      '<div class="box box-pad" style="margin-bottom:24px"><div class="bar-track" style="height:10px;margin-bottom:8px"><div class="bar-fill" style="width:' + dine + '%"></div><div class="bar-fill alt" style="width:' + (s.gross ? 100 - dine : 0) + '%"></div></div>' +
      '<div class="hbar-row" style="grid-template-columns:20px 1fr auto;font-size:17px"><span class="legend-dot"></span><span><b>매장</b> <span class="muted">' + dine + '%</span></span><span class="v">' + U.won(s.byType['매장']) + ' (' + U.n(s.byTypeCount['매장']) + '건)</span></div>' +
      '<div class="hbar-row" style="grid-template-columns:20px 1fr auto;font-size:17px"><span class="legend-dot alt"></span><span><b>포장</b> <span class="muted">' + (s.gross ? 100 - dine : 0) + '%</span></span><span class="v">' + U.won(s.byType['포장']) + ' (' + U.n(s.byTypeCount['포장']) + '건)</span></div></div>' +
      (pr ? '<p class="summary-line" style="margin-bottom:32px">실매출이 ' + prevLabel(st) + '보다<br>' + U.won(Math.abs(diff)) + ' ' + (diff >= 0 ? '늘었어요' : '줄었어요') + '</p>' : '<p class="summary-line" style="margin-bottom:32px">' + U.n(s.count) + '건에서<br>실매출 ' + U.won(s.gross) + '</p>') +
      '<section><div class="sec-head"><h2 class="sec-title">일자별 매출</h2><span class="small muted">행을 누르면 그날 매장별 매출을 봐요</span></div><div class="box" style="padding:0 16px 16px">' +
      '<table class="tbl resp"><thead><tr><th>일자</th><th class="num">주문</th><th class="num">카드</th><th class="num">간편결제</th><th class="num">현금</th><th class="num">환불</th><th class="num">실매출</th></tr></thead><tbody>' +
      rows.map(function (x) { return '<tr class="is-click" tabindex="0" data-day="' + x.d + '"><td class="lead"><span class="t-name">' + U.date(x.d) + ' (' + U.wd(x.d) + ')</span>' + (x.d === D.TODAY ? ' <span class="badge badge-blue">영업 중</span>' : '') + '</td><td data-label="주문" class="num">' + U.n(x.r.count) + '건</td><td data-label="카드" class="num">' + U.won(x.r.byPay['카드']) + '</td><td data-label="간편결제" class="num">' + U.won(x.r.byPay['간편결제']) + '</td><td data-label="현금" class="num">' + U.won(x.r.byPay['현금']) + '</td><td data-label="환불" class="num">' + (x.r.refund ? '−' + U.won(x.r.refund) : '0원') + '</td><td data-label="실매출" class="num"><b>' + U.won(x.r.gross) + '</b></td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td class="lead">' + days.length + '일 합계</td><td data-label="주문" class="num">' + U.n(tot.count) + '건</td><td data-label="카드" class="num">' + U.won(tot.byPay['카드']) + '</td><td data-label="간편결제" class="num">' + U.won(tot.byPay['간편결제']) + '</td><td data-label="현금" class="num">' + U.won(tot.byPay['현금']) + '</td><td data-label="환불" class="num">' + (tot.refund ? '−' + U.won(tot.refund) : '0원') + '</td><td data-label="실매출" class="num">' + U.won(tot.gross) + '</td></tr></tfoot></table>' + U.pager(days.length, st.page, per) + '</div></section>';
    bindPeriod(page, st); bindRange(page, st);
    page.querySelector('[data-dine]').onchange = function (e) { st.dine = e.target.checked; A.rerender(); };
    page.querySelector('[data-take]').onchange = function (e) { st.take = e.target.checked; A.rerender(); };
    U.bindPager(page, function (pg) { st.page = pg; A.rerender(); });
    page.querySelectorAll('[data-day]').forEach(function (tr) { var f = function () { dayModal(+tr.getAttribute('data-day')); }; tr.onclick = f; tr.onkeydown = function (e) { if (e.key === 'Enter') f(); }; });
    page.querySelector('[data-csv]').onclick = function () {
      var list = D.ordersOf(A.org(), st.d0, st.d1).sort(function (a, b) { return a.ts - b.ts; });
      U.download('매출_결제시트_' + A.iso(st.d0) + '_' + A.iso(st.d1) + '.csv', [['결제기준일자', '결제시각', '매장', '주문유형', '주문번호', '결제금액', '결제수단', '결제상태']].concat(list.map(function (o) { return [U.date(o.d), U.time(o.min), A.storeName(o.storeId), o.type, o.id, o.amount, o.pay, o.status === '환불' ? '환불' : '결제완료']; })));
    };
  };
  function dayModal(d) {
    var stores = A.stores();
    var rows = stores.map(function (s) { return { s: s, r: D.summarize(D.ordersOf(s.id, d, d)) }; });
    var list = D.ordersOf(A.org(), d, d).sort(function (a, b) { return b.ts - a.ts; }).slice(0, 12);
    U.modal({ title: U.date(d) + ' (' + U.wd(d) + ') 매출', size: 'wide',
      body: '<table class="tbl resp"><thead><tr><th>매장</th><th class="num">주문</th><th class="num">건당 평균</th><th class="num">실매출</th></tr></thead><tbody>' + rows.map(function (x) { return '<tr><td class="lead t-name">' + esc(x.s.name) + '</td><td data-label="주문" class="num">' + x.r.count + '건</td><td data-label="건당 평균" class="num">' + U.won(x.r.avg) + '</td><td data-label="실매출" class="num"><b>' + U.won(x.r.gross) + '</b></td></tr>'; }).join('') + '</tbody></table>' +
        '<h3 style="font-size:17px;margin:24px 0 8px">최근 주문</h3><table class="tbl resp"><thead><tr><th>시각</th><th>매장</th><th>주문</th><th>결제</th><th class="num">금액</th></tr></thead><tbody>' + list.map(function (o) { return '<tr><td data-label="시각" class="tnum">' + U.time(o.min) + '</td><td data-label="매장">' + esc(A.storeName(o.storeId)) + '</td><td data-label="주문">' + o.no + '번 · ' + esc(o.items[0].name) + (o.items.length > 1 ? ' 외 ' + (o.items.length - 1) : '') + '</td><td data-label="결제">' + o.pay + (o.status === '환불' ? ' <span class="badge badge-red">환불</span>' : '') + '</td><td data-label="금액" class="num">' + U.won(o.amount) + '</td></tr>'; }).join('') + '</tbody></table>',
      foot: '<button class="btn" type="button" data-close>닫기</button>' });
  }

  /* ===== 재고 ===== */
  S.stock = function (page) {
    var st = A.state('stock', { cat: '전체', sort: 'name', tab: 'now', page: 1 });
    var sid = A.storePick('stock'); var store = D.db().idx.store[sid];
    var items = D.db().items.filter(function (it) { return it.storeId === sid; });
    var stock = D.stockOf(sid);
    var cats = ['전체'].concat(items.map(function (i) { return i.cat; }).filter(function (c, i, a) { return a.indexOf(c) === i; }));
    if (cats.indexOf(st.cat) < 0) st.cat = '전체';
    var list = items.filter(function (i) { return st.cat === '전체' || i.cat === st.cat; });
    if (st.sort === 'low') list.sort(function (a, b) { return stock[a.id] / a.safety - stock[b.id] / b.safety; });
    else if (st.sort === 'high') list.sort(function (a, b) { return stock[b.id] / b.safety - stock[a.id] / a.safety; });
    var low = items.filter(function (i) { return stock[i.id] < i.safety; }).length;
    var moves = D.db().moves.filter(function (m) { return m.storeId === sid && m.kind !== '기초'; }).sort(function (a, b) { return b.ts - a.ts; });
    var head = A.head('stock', '<button type="button" class="btn" data-csv>' + ic('download') + '엑셀 내려받기</button>', store.name) + A.storeChips('stock') +
      '<div class="subtabs" role="tablist"><button type="button" class="tab ' + (st.tab === 'now' ? 'is-on' : '') + '" role="tab" aria-selected="' + (st.tab === 'now') + '" data-tab="now">현재고<span class="cnt">' + items.length + '</span></button><button type="button" class="tab ' + (st.tab === 'moves' ? 'is-on' : '') + '" role="tab" aria-selected="' + (st.tab === 'moves') + '" data-tab="moves">이동 기록<span class="cnt">' + moves.length + '</span></button></div>';
    if (st.tab === 'now') {
      page.innerHTML = head + '<div class="toolbar"><div class="chips">' + cats.map(function (c) { return '<button type="button" class="cchip" data-cat="' + esc(c) + '" aria-pressed="' + (c === st.cat) + '">' + esc(c) + '</button>'; }).join('') + '</div>' +
        '<label class="sr-only" for="sort">정렬</label><select class="select" id="sort" style="width:168px"><option value="name"' + (st.sort === 'name' ? ' selected' : '') + '>품목순</option><option value="low"' + (st.sort === 'low' ? ' selected' : '') + '>재고 적은 순</option><option value="high"' + (st.sort === 'high' ? ' selected' : '') + '>재고 많은 순</option></select></div>' +
        (low ? '<p class="warn-text" style="margin:0 0 8px">' + ic('alert') + '안전재고 아래 ' + low + '개 품목 — 매입 등록으로 채워요</p>' : '') +
        '<table class="tbl resp"><thead><tr><th>품목</th><th>분류</th><th class="num">현재고</th><th class="num">안전재고</th><th>상태</th><th class="num">매입 규격·단가</th><th><span class="sr-only">실사</span></th></tr></thead><tbody>' +
        list.map(function (it) {
          var q = stock[it.id], isLow = q < it.safety;
          return '<tr><td class="lead"><span class="t-name">' + esc(it.name) + '</span><div class="t-sub">기준 단위 ' + it.unit + ' · ' + esc((D.db().idx.supplier[sid + '-S0' + (it.sup + 1)] || {}).name || '') + '</div></td><td data-label="분류">' + esc(it.cat) + '</td><td data-label="현재고" class="num"><b>' + U.qty(q, it.unit) + '</b></td><td data-label="안전재고" class="num">' + U.qty(it.safety, it.unit) + '</td><td data-label="상태">' + (isLow ? '<span class="warn-text">' + ic('alert') + '부족</span>' : '<span class="muted">정상</span>') + '</td><td data-label="매입 규격·단가" class="num small">' + it.specs.map(function (s) { return esc(s.label) + ' ' + U.won(s.price); }).join('<br>') + '</td><td><button type="button" class="btn" data-count="' + it.id + '">실사</button></td></tr>';
        }).join('') + '</tbody></table>';
    } else {
      var per = 12, pages = Math.max(1, Math.ceil(moves.length / per)); if (st.page > pages) st.page = pages;
      page.innerHTML = head + '<table class="tbl resp"><thead><tr><th>일시</th><th>품목</th><th>종류</th><th class="num">수량</th><th>사유</th><th>원본</th></tr></thead><tbody>' +
        moves.slice((st.page - 1) * per, st.page * per).map(function (m) { var it = D.db().idx.item[m.itemId]; var day = Math.floor(m.ts / 1440);
          return '<tr><td data-label="일시" class="tnum">' + U.date(day) + ' ' + (m.kind === '판매 출고' ? '마감' : U.time(m.ts % 1440)) + '</td><td class="lead t-name">' + esc(it.name) + '</td><td data-label="종류">' + (m.kind === '입고' ? '<span class="badge badge-blue">' + ic('arrowDown') + '입고</span>' : m.kind === '조정' ? '<span class="badge badge-line">' + ic('edit') + '조정</span>' : '<span class="badge">' + ic('arrowUp') + '판매 출고</span>') + '</td><td data-label="수량" class="num">' + (m.qty > 0 ? '+' : '−') + U.qty(Math.abs(m.qty), it.unit) + '</td><td data-label="사유">' + esc(m.reason) + '</td><td data-label="원본">' + (m.ref ? '<a href="#/purchases" class="small">' + m.ref + '</a>' : '<span class="muted">—</span>') + '</td></tr>'; }).join('') + '</tbody></table>' + U.pager(moves.length, st.page, per);
      U.bindPager(page, function (pg) { st.page = pg; A.rerender(); });
    }
    A.bindStoreChips(page, 'stock');
    page.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { st.tab = b.getAttribute('data-tab'); st.page = 1; A.rerender(); }; });
    page.querySelectorAll('[data-cat]').forEach(function (b) { b.onclick = function () { st.cat = b.getAttribute('data-cat'); A.rerender(); }; });
    var so = page.querySelector('#sort'); if (so) so.onchange = function () { st.sort = so.value; A.rerender(); };
    page.querySelectorAll('[data-count]').forEach(function (b) { b.onclick = function () { countModal(D.db().idx.item[b.getAttribute('data-count')], stock); }; });
    page.querySelector('[data-csv]').onclick = function () { U.download('재고_' + store.short + '_' + A.iso(D.TODAY) + '.csv', [['품목', '분류', '기준 단위', '현재고', '안전재고', '상태']].concat(items.map(function (it) { return [it.name, it.cat, it.unit, stock[it.id], it.safety, stock[it.id] < it.safety ? '부족' : '정상']; }))); };
  };
  function countModal(it, stock) {
    var cur = stock[it.id];
    U.modal({ title: it.name + ' 실사', body: '<p class="muted" style="margin:0 0 8px">지금 장부 재고 ' + U.qty(cur, it.unit) + ' · 센 양을 기준 단위(' + it.unit + ')로 입력해요</p>' +
      '<div class="field"><label for="cnt" class="sr-only">센 양</label><input class="qty-display" id="cnt" inputmode="decimal" value="' + (Math.round(cur * 100) / 100) + '"><div class="err" style="justify-content:center"></div></div>' + U.keypad('cnt', { dot: it.unit !== '개' }) +
      '<div class="field" style="margin-top:16px"><div class="lbl">사유</div><div class="chips" data-reason>' + ['정기 실사', '폐기', '직접 입력'].map(function (r, i) { return '<button type="button" class="cchip" aria-pressed="' + (i === 0) + '" data-r="' + r + '">' + r + '</button>'; }).join('') + '</div><input class="input" data-rtext placeholder="사유를 적어 주세요" hidden style="margin-top:8px"></div>',
      foot: '<button class="btn" type="button" data-close>취소</button><button class="btn btn-primary" type="button" data-ok>확인</button>',
      onMount: function (el, api) {
        var inp = el.querySelector('#cnt'); var first = true;
        U.bindKeypad(el, inp);
        el.querySelectorAll('[data-k]').forEach(function (b) { b.addEventListener('click', function () { if (first) { first = false; inp.value = b.getAttribute('data-k') === '⌫' ? '' : b.getAttribute('data-k'); } U.fieldError(inp, null); }, true); });
        el.querySelectorAll('[data-r]').forEach(function (b) { b.onclick = function () { el.querySelectorAll('[data-r]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); el.querySelector('[data-rtext]').hidden = b.getAttribute('data-r') !== '직접 입력'; }; });
        el.querySelector('[data-ok]').onclick = function () {
          var v = parseFloat(inp.value);
          if (isNaN(v) || v < 0) { U.fieldError(inp, '0 이상 숫자를 입력해 주세요'); return; }
          var r = el.querySelector('[data-r][aria-pressed=true]').getAttribute('data-r'); if (r === '직접 입력') r = el.querySelector('[data-rtext]').value.trim() || '직접 입력';
          api.close(); D.act.adjustStock(it.id, v, r); U.toast(it.name + ' 재고를 맞췄어요 · 현재 ' + U.qty(v, it.unit));
        };
      } });
  }

  /* ===== 메뉴 ===== */
  S.menus = function (page) {
    var st = A.state('menus', { cat: '전체' });
    var sid = A.storePick('menus'); var store = D.db().idx.store[sid];
    var menus = D.db().menus.filter(function (m) { return m.storeId === sid; });
    var cats = ['전체'].concat(menus.map(function (m) { return m.cat; }).filter(function (c, i, a) { return a.indexOf(c) === i; }));
    if (cats.indexOf(st.cat) < 0) st.cat = '전체';
    var sold = {}; D.ordersOf(sid, D.TODAY, D.TODAY).forEach(function (o) { if (o.status !== '환불') o.items.forEach(function (it) { sold[it.menuId] = (sold[it.menuId] || 0) + it.qty; }); });
    var stock = D.stockOf(sid);
    var list = menus.filter(function (m) { return st.cat === '전체' || m.cat === st.cat; });
    page.innerHTML = A.head('menus', '<button type="button" class="btn btn-primary" data-add>' + ic('plus') + '메뉴 추가</button>', store.name) + A.storeChips('menus') +
      '<div class="toolbar"><div class="chips">' + cats.map(function (c) { return '<button type="button" class="cchip" data-cat="' + esc(c) + '" aria-pressed="' + (c === st.cat) + '">' + esc(c) + '</button>'; }).join('') + '</div><span class="small muted">판매 상태를 끄면 POS에 \'품절\'로 보여요</span></div>' +
      '<table class="tbl resp"><thead><tr><th>메뉴</th><th>분류</th><th class="num">오늘 판매</th><th class="num">남은 수량</th><th>재고 사용(레시피)</th><th>판매 상태</th></tr></thead><tbody>' +
      list.map(function (m) { var left = D.servingsLeft(m, stock);
        return '<tr class="is-click" data-menu="' + m.id + '"><td class="lead"><div class="cell-person">' + (m.photo ? '<img class="thumb" src="assets/img/' + m.photo + '.webp" alt="" width="48" height="48">' : '<span class="thumb" title="사진 없음">' + ic('noimg') + '</span>') + '<div><span class="t-name">' + esc(m.name) + '</span><div class="t-sub">' + U.won(m.price) + (m.opts.length ? ' · 옵션 ' + m.opts.map(function (g) { return g.name; }).join('·') : '') + '</div></div></div></td><td data-label="분류" class="nw">' + esc(m.cat) + '</td><td data-label="오늘 판매" class="num">' + (sold[m.id] || 0) + '개</td><td data-label="남은 수량" class="num">' + (left == null ? '—' : left + '개') + '</td><td data-label="재고 사용" class="small">' + m.recipe.slice(0, 3).map(function (r) { var it = D.db().idx.item[r.itemId]; return it ? esc(it.name) + ' ' + U.qty(r.qty, it.unit) : ''; }).join(', ') + (m.recipe.length > 3 ? ' 외 ' + (m.recipe.length - 3) : '') + '</td>' +
          '<td data-label="판매 상태"><div class="sw-row"><label class="switch" title="' + (m.soldOut ? '품절' : '판매 중') + '"><input type="checkbox" data-sell="' + m.id + '" ' + (m.soldOut ? '' : 'checked') + ' aria-label="' + esc(m.name) + ' 판매 중"><span class="track"></span></label> <span class="small ' + (m.soldOut ? 'warn-text' : 'muted') + '">' + (m.soldOut ? '품절' : '판매 중') + '</span></div></td></tr>'; }).join('') + '</tbody></table>';
    A.bindStoreChips(page, 'menus');
    page.querySelectorAll('[data-cat]').forEach(function (b) { b.onclick = function () { st.cat = b.getAttribute('data-cat'); A.rerender(); }; });
    page.querySelectorAll('[data-sell]').forEach(function (c) { c.onclick = function (e) { e.stopPropagation(); }; c.onchange = function () { var m = D.db().idx.menu[c.getAttribute('data-sell')]; D.act.patchMenu(m.id, { soldOut: !c.checked }); U.toast(m.name + (c.checked ? ' 판매를 다시 시작해요' : ' 품절로 바꿨어요 · POS에 바로 반영'), c.checked ? 'check' : 'pause'); }; });
    page.querySelectorAll('.switch').forEach(function (l) { l.onclick = function (e) { e.stopPropagation(); }; });
    page.querySelectorAll('[data-menu]').forEach(function (tr) { tr.onclick = function () { menuModal(D.db().idx.menu[tr.getAttribute('data-menu')], stock); }; });
    page.querySelector('[data-add]').onclick = function () { menuModal(null, stock, sid, cats.slice(1)); };
  };
  function menuModal(m, stock, sid, cats) {
    var isNew = !m; sid = sid || m.storeId;
    cats = cats || D.db().menus.filter(function (x) { return x.storeId === sid; }).map(function (x) { return x.cat; }).filter(function (c, i, a) { return a.indexOf(c) === i; });
    var left = m ? D.servingsLeft(m, stock) : null;
    U.modal({ title: isNew ? '메뉴 추가' : '메뉴 수정', size: 'wide',
      body: '<div style="display:grid;grid-template-columns:160px 1fr;gap:24px" class="mm-grid">' + (m && m.photo ? '<img src="assets/img/' + m.photo + '.webp" alt="' + esc(m.name) + '" width="160" height="160" style="border-radius:8px;object-fit:cover">' : '<div class="thumb" style="width:160px;height:160px">' + ic('noimg') + '<span class="sr-only">사진 없음</span></div>') +
        '<div class="stack" style="gap:12px"><div class="field"><label for="mn">메뉴 이름</label><input class="input" id="mn" value="' + esc(m ? m.name : '') + '"><div class="err"></div></div><div class="grid2"><div class="field"><label for="mp">가격(원)</label><input class="input tnum" id="mp" inputmode="numeric" value="' + (m ? m.price : '') + '"><div class="err"></div></div><div class="field"><label for="mc">분류</label><select class="select" id="mc">' + cats.map(function (c) { return '<option' + (m && m.cat === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="row" style="justify-content:space-between"><span><b>판매 중</b><span class="small muted" style="display:block">끄면 POS 타일에 \'품절\' 표시, 주문할 수 없어요</span></span><label class="switch"><input type="checkbox" id="ms" ' + (m && m.soldOut ? '' : 'checked') + ' aria-label="판매 중"><span class="track"></span></label></div></div></div>' +
        (m ? '<h3 style="font-size:17px;margin:20px 0 8px">재고 사용량(1개당)</h3><table class="tbl"><thead><tr><th>재고 품목</th><th class="num">사용량</th><th class="num">현재고</th></tr></thead><tbody>' + m.recipe.map(function (r) { var it = D.db().idx.item[r.itemId]; return '<tr><td>' + esc(it.name) + '</td><td class="num">' + U.qty(r.qty, it.unit) + '</td><td class="num">' + U.qty(stock[it.id], it.unit) + '</td></tr>'; }).join('') + '</tbody></table><p class="small muted" style="margin:8px 0 0">지금 재고로 ' + (left == null ? '—' : left + '개') + ' 더 만들 수 있어요. 주문이 들어오면 위 양만큼 재고에서 빠져요.</p>' : '<p class="small muted" style="margin:16px 0 0">재고 사용량은 저장한 뒤 레시피에서 연결해요. 저장하면 POS 메뉴 격자에 바로 나타나요.</p>'),
      foot: '<button class="btn" type="button" data-close>취소</button><button class="btn btn-primary" type="button" data-ok>' + (isNew ? '추가' : '확인') + '</button>',
      onMount: function (el, api) {
        var n = el.querySelector('#mn'), p = el.querySelector('#mp');
        n.oninput = function () { U.fieldError(n, null); }; p.oninput = function () { U.fieldError(p, null); };
        el.querySelector('[data-ok]').onclick = function () {
          var name = n.value.trim(), price = +p.value.replace(/\D/g, ''); var ok = true;
          if (!name) { U.fieldError(n, '메뉴 이름을 적어 주세요'); ok = false; }
          if (!price || price < 500) { U.fieldError(p, '500원 이상 금액을 적어 주세요'); ok = false; }
          if (!ok) return;
          var patch = { name: name, price: price, cat: el.querySelector('#mc').value, soldOut: !el.querySelector('#ms').checked };
          api.close();
          if (isNew) { patch.storeId = sid; D.act.addMenu(patch); U.toast(name + ' 메뉴를 추가했어요 · POS에 반영'); }
          else { D.act.patchMenu(m.id, patch); U.toast(name + ' 메뉴를 저장했어요'); }
        };
      } });
  }

  /* ===== 직원 ===== */
  S.staff = function (page) {
    var st = A.state('staff', { role: '전체', status: '재직', q: '', sel: null, page: 1 });
    var month = D.monthOf(D.TODAY);
    var all = D.db().staff.filter(function (s) { return D.storeIds(A.org()).indexOf(s.storeId) >= 0; });
    var roles = ['전체'].concat(all.map(function (s) { return s.role; }).filter(function (c, i, a) { return a.indexOf(c) === i; }));
    var list = all.filter(function (s) { return (st.role === '전체' || s.role === st.role) && (st.status === '전체' || s.status === st.status) && (!st.q || s.name.indexOf(st.q) >= 0); });
    var per = 10, pages = Math.max(1, Math.ceil(list.length / per)); if (st.page > pages) st.page = pages;
    if (!st.sel || !list.some(function (s) { return s.id === st.sel; })) st.sel = list[0] ? list[0].id : null;
    var sel = D.db().idx.staff[st.sel];
    function con(sid) { var cs = D.db().contracts.filter(function (c) { return c.staffId === sid && c.status !== '만료'; }); return cs[cs.length - 1]; }
    page.innerHTML = A.head('staff', '<button type="button" class="btn btn-primary" data-add>' + ic('plus') + '직원 추가</button>') +
      '<div class="toolbar"><div class="chips">' + roles.map(function (r) { return '<button type="button" class="cchip" data-role="' + r + '" aria-pressed="' + (r === st.role) + '">' + r + '</button>'; }).join('') + '</div>' +
      '<div class="row"><label class="sr-only" for="sst">상태</label><select class="select" id="sst" style="width:120px">' + ['재직', '퇴사', '전체'].map(function (x) { return '<option' + (x === st.status ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select><label class="sr-only" for="sq">이름 검색</label><input class="input" id="sq" placeholder="이름 검색" value="' + esc(st.q) + '" style="width:180px"></div></div>' +
      '<p class="small muted" style="margin:0 0 8px">' + list.length + '명 · ' + esc(A.orgName()) + '</p>' +
      '<div class="split"><div>' + (list.length ? '<table class="tbl resp"><thead><tr><th>직원</th><th>매장</th><th>직무·형태</th><th>입사일</th><th class="num">이번 달 근무</th><th>계약</th></tr></thead><tbody>' +
      list.slice((st.page - 1) * per, st.page * per).map(function (s) { var c = con(s.id);
        return '<tr class="is-click" tabindex="0" data-sel="' + s.id + '" aria-selected="' + (s.id === st.sel) + '"><td class="lead"><div class="cell-person">' + U.avatar(s, 40) + '<div><span class="t-name">' + esc(s.name) + '</span>' + (s.status === '퇴사' ? ' <span class="badge badge-line">퇴사</span>' : '') + '<div class="t-sub nw">' + s.phone + '</div></div></div></td><td data-label="매장">' + esc(A.storeName(s.storeId)) + '</td><td data-label="직무·형태" class="nw">' + s.role + ' · ' + s.type + '</td><td data-label="입사일" class="tnum">' + U.date(s.hired) + '</td><td data-label="이번 달 근무" class="num">' + U.hours(D.monthHours(s.id, month)) + '</td><td data-label="계약">' + (c ? A.statusBadge(c.status) : '<span class="badge badge-line">미작성</span>') + '</td></tr>'; }).join('') + '</tbody></table>' + U.pager(list.length, st.page, per) :
        '<div class="empty">' + ic('users') + '조건에 맞는 직원이 없어요<button type="button" class="btn" data-clear>거르기 지우기</button></div>') + '</div>' +
      (sel ? staffPanel(sel, con(sel.id), month) : '<div></div>') + '</div>';
    page.querySelectorAll('[data-role]').forEach(function (b) { b.onclick = function () { st.role = b.getAttribute('data-role'); st.page = 1; A.rerender(); }; });
    page.querySelector('#sst').onchange = function (e) { st.status = e.target.value; A.rerender(); };
    var sq = page.querySelector('#sq'); sq.onchange = function () { st.q = sq.value.trim(); A.rerender(); };
    var cl = page.querySelector('[data-clear]'); if (cl) cl.onclick = function () { st.role = '전체'; st.status = '재직'; st.q = ''; A.rerender(); };
    U.bindPager(page, function (pg) { st.page = pg; A.rerender(); });
    page.querySelectorAll('[data-sel]').forEach(function (tr) { var f = function () { st.sel = tr.getAttribute('data-sel'); A.rerender(); }; tr.onclick = f; tr.onkeydown = function (e) { if (e.key === 'Enter') f(); }; });
    page.querySelector('[data-add]').onclick = function () { staffModal(null); };
    var ed = page.querySelector('[data-edit-staff]'); if (ed) ed.onclick = function () { staffModal(sel); };
    var lv = page.querySelector('[data-leave-staff]'); if (lv) lv.onclick = function () { U.confirm({ title: sel.name + ' 님을 퇴사 처리할까요?', body: '앞으로의 근무표에서 빠지고 직원 목록 \'퇴사\'에서 볼 수 있어요.', ok: '퇴사 처리', danger: true }).then(function (ok) { if (ok) { var ch = D.ch(); D.db().shifts.forEach(function (s) { if (s.staffId === sel.id && s.d > D.TODAY) { if (s.added) { var i = ch.shifts.findIndex(function (x) { return x.id === s.id; }); if (i >= 0) ch.shifts.splice(i, 1); } else ch.shiftDel[s.id] = 1; } }); D.act.patchStaff(sel.id, { status: '퇴사' }); U.toast(sel.name + ' 님을 퇴사 처리했어요'); } }); };
  };
  function staffPanel(s, c, month) {
    var lb = D.leaveBalance(s);
    return '<aside class="panel" aria-label="직원 상세"><div class="p-head">' + U.avatar(s, 64) + '<div><h2>' + esc(s.name) + '</h2><span class="muted">' + esc(A.storeName(s.storeId)) + ' · ' + s.role + ' · ' + s.type + '</span></div></div>' +
      '<dl class="dl"><dt>연락처</dt><dd>' + s.phone + '</dd><dt>입사일</dt><dd>' + U.date(s.hired) + '</dd><dt>' + s.payKind + '</dt><dd>' + U.won(s.pay) + '</dd><dt>근무</dt><dd>' + (s.days.length ? s.days.map(function (i) { return '월화수목금토일'[i]; }).join('·') + ' ' + U.time(s.start) + '–' + U.time(s.end) : '—') + '</dd><dt>이번 달 근무</dt><dd>' + U.hours(D.monthHours(s.id, month)) + '</dd><dt>잔여 연차</dt><dd>' + lb.left + '일 <span class="muted small">(부여 ' + lb.grant + ' · 사용 ' + lb.used + ')</span></dd><dt>근로계약</dt><dd>' + (c ? A.statusBadge(c.status) + '<div class="small muted" style="margin-top:4px">' + U.date(c.start) + ' – ' + (c.end != null ? U.date(c.end) : '기간 정함 없음') + '</div>' : '미작성') + '</dd></dl>' +
      '<div class="p-acts"><button type="button" class="btn" data-edit-staff>' + ic('edit') + '정보 수정</button>' + (s.status === '재직' ? '<button type="button" class="btn btn-danger" data-leave-staff>퇴사 처리</button>' : '') + '</div><a class="btn btn-white btn-block" style="margin-top:8px" href="#/contracts">근로계약 보기</a></aside>';
  }
  function staffModal(s) {
    var isNew = !s; var stores = A.stores();
    var days = s ? s.days.slice() : [0, 1, 2, 3, 4];
    U.modal({ title: isNew ? '직원 추가' : s.name + ' 정보 수정', size: 'wide',
      body: '<div class="grid2"><div class="field"><label for="fn">이름</label><input class="input" id="fn" value="' + esc(s ? s.name : '') + '"><div class="err"></div></div><div class="field"><label for="fs">매장</label><select class="select" id="fs" ' + (s ? 'disabled' : '') + '>' + stores.map(function (x) { return '<option value="' + x.id + '"' + (s && s.storeId === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="fr">직무</label><select class="select" id="fr">' + ['점장', '주방장', '주방', '홀', '바리스타', '제빵'].map(function (r) { return '<option' + (s && s.role === r ? ' selected' : (!s && r === '홀' ? ' selected' : '')) + '>' + r + '</option>'; }).join('') + '</select></div><div class="field"><label for="ft">고용 형태</label><select class="select" id="ft">' + ['파트', '정규'].map(function (r) { return '<option' + (s && s.type === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="fp">급여(원) <span class="muted" data-paykind>' + (s && s.type === '정규' ? '월급' : '시급') + '</span></label><input class="input tnum" id="fp" inputmode="numeric" value="' + (s ? s.pay : 10320) + '"><div class="err"></div></div><div class="field"><label for="fh">입사일</label>' + A.dateSel('id="fh"', s ? s.hired : D.TODAY + 4, Math.min(s ? s.hired : D.TODAY, D.TODAY - 30), D.TODAY + 60) + '</div>' +
        '<div class="field"><label for="fphone">연락처 끝 4자리</label><input class="input tnum" id="fphone" inputmode="numeric" maxlength="4" value="' + (s ? s.phone.slice(-4) : '') + '"><div class="err"></div></div><div class="field"><span class="lbl">기본 근무 시간</span><div class="row">' + A.timeSel('id="fst" aria-label="시작"', s ? s.start : 660, 30) + '<span>–</span>' + A.timeSel('id="fen" aria-label="종료"', s ? s.end : 900, 30) + '</div></div></div>' +
        '<div class="field" style="margin-top:16px"><span class="lbl">근무 요일</span><div class="chips" data-days>' + '월화수목금토일'.split('').map(function (d, i) { return '<button type="button" class="cchip" data-day="' + i + '" aria-pressed="' + (days.indexOf(i) >= 0) + '">' + d + '</button>'; }).join('') + '</div></div>',
      foot: '<button class="btn" type="button" data-close>취소</button><button class="btn btn-primary" type="button" data-ok>' + (isNew ? '추가' : '저장') + '</button>',
      onMount: function (el, api) {
        el.querySelector('#ft').onchange = function (e) { el.querySelector('[data-paykind]').textContent = e.target.value === '정규' ? '월급' : '시급'; el.querySelector('#fp').value = e.target.value === '정규' ? 2600000 : 10320; };
        el.querySelectorAll('[data-day]').forEach(function (b) { b.onclick = function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); }; });
        ['#fn', '#fp', '#fphone'].forEach(function (k) { el.querySelector(k).oninput = function () { U.fieldError(el.querySelector(k), null); }; });
        el.querySelector('[data-ok]').onclick = function () {
          var n = el.querySelector('#fn'), p = el.querySelector('#fp'), ph = el.querySelector('#fphone'), ok = true;
          var type = el.querySelector('#ft').value, pay = +p.value.replace(/\D/g, '');
          if (!n.value.trim()) { U.fieldError(n, '이름을 적어 주세요'); ok = false; }
          if (type === '파트' && pay < 10320) { U.fieldError(p, '2026년 최저시급 10,320원 이상이어야 해요'); ok = false; }
          if (type === '정규' && pay < 2156880) { U.fieldError(p, '월 최저임금 2,156,880원 이상이어야 해요'); ok = false; }
          if (!/^\d{4}$/.test(ph.value)) { U.fieldError(ph, '숫자 4자리를 적어 주세요'); ok = false; }
          if (!ok) return;
          var tm = function (v) { var q = v.split(':'); return +q[0] * 60 + +q[1]; };
          var data = { name: n.value.trim(), role: el.querySelector('#fr').value, type: type, payKind: type === '정규' ? '월급' : '시급', pay: pay, hired: A.fromIso(el.querySelector('#fh').value), phone: '010-****-' + ph.value, start: tm(el.querySelector('#fst').value), end: tm(el.querySelector('#fen').value), brk: type === '정규' ? 60 : 0, pos: /주방|제빵/.test(el.querySelector('#fr').value) ? '주방' : '홀', days: Array.prototype.map.call(el.querySelectorAll('[data-day][aria-pressed=true]'), function (b) { return +b.getAttribute('data-day'); }) };
          api.close();
          if (isNew) { data.storeId = el.querySelector('#fs').value; var ns = D.act.addStaff(data); A.state('staff', {}).sel = ns.id; U.toast(data.name + ' 님을 추가했어요 · 근무표에서 근무를 넣어요'); }
          else { D.act.patchStaff(s.id, data); U.toast(data.name + ' 님 정보를 저장했어요'); }
        };
      } });
  }

  /* ===== 근로계약 ===== */
  S.contracts = function (page) {
    var st = A.state('contracts', { tab: '전체', sel: null, page: 1 });
    var all = D.db().contracts.filter(function (c) { return D.storeIds(A.org()).indexOf(c.storeId) >= 0; }).sort(function (a, b) { var o = { '서명 요청': 0, '작성 중': 1, '만료 예정': 2, '서명 완료': 3, '만료': 4 }; return o[a.status] - o[b.status] || b.start - a.start; });
    var tabs = ['전체', '작성 중', '서명 요청', '서명 완료', '만료 예정'];
    var cnt = {}; tabs.forEach(function (t) { cnt[t] = all.filter(function (c) { return t === '전체' || c.status === t; }).length; });
    var list = all.filter(function (c) { return st.tab === '전체' || c.status === st.tab; });
    var per = 10, pages = Math.max(1, Math.ceil(list.length / per)); if (st.page > pages) st.page = pages;
    if (!st.sel || !list.some(function (c) { return c.id === st.sel; })) st.sel = list[0] ? list[0].id : null;
    var sel = list.filter(function (c) { return c.id === st.sel; })[0];
    page.innerHTML = A.head('contracts', '<button type="button" class="btn btn-primary" data-new>' + ic('plus') + '계약서 작성</button>') +
      '<div class="subtabs" role="tablist">' + tabs.map(function (t) { return '<button type="button" class="tab ' + (t === st.tab ? 'is-on' : '') + '" role="tab" aria-selected="' + (t === st.tab) + '" data-tab="' + t + '">' + t + '<span class="cnt">' + cnt[t] + '</span></button>'; }).join('') + '</div>' +
      '<div class="split"><div>' + (list.length ? '<table class="tbl resp"><thead><tr><th>직원</th><th>계약 기간</th><th class="num">급여</th><th>상태</th></tr></thead><tbody>' + list.slice((st.page - 1) * per, st.page * per).map(function (c) { var s = D.db().idx.staff[c.staffId];
        return '<tr class="is-click" tabindex="0" data-sel="' + c.id + '" aria-selected="' + (c.id === st.sel) + '"><td class="lead"><div class="cell-person">' + U.avatar(s, 32) + '<div><span class="t-name">' + esc(s.name) + '</span><div class="t-sub">' + esc(A.storeName(s.storeId)) + ' · ' + s.role + '</div></div></div></td><td data-label="계약 기간" class="tnum small">' + U.date(c.start) + ' –<br>' + (c.end != null ? U.date(c.end) : '기간 정함 없음') + '</td><td data-label="급여" class="num">' + c.payKind + ' ' + U.won(c.pay) + '</td><td data-label="상태">' + A.statusBadge(c.status) + '</td></tr>'; }).join('') + '</tbody></table>' + U.pager(list.length, st.page, per) : '<div class="empty">' + ic('doc') + '이 상태의 계약서가 없어요<button type="button" class="btn" data-tab="전체">전체 보기</button></div>') + '</div>' +
      (sel ? contractPanel(sel) : '<div></div>') + '</div>';
    page.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { st.tab = b.getAttribute('data-tab'); st.page = 1; st.sel = null; A.rerender(); }; });
    page.querySelectorAll('[data-sel]').forEach(function (tr) { var f = function () { st.sel = tr.getAttribute('data-sel'); A.rerender(); }; tr.onclick = f; tr.onkeydown = function (e) { if (e.key === 'Enter') f(); }; });
    U.bindPager(page, function (pg) { st.page = pg; A.rerender(); });
    page.querySelector('[data-new]').onclick = contractModal;
    var rq = page.querySelector('[data-req]'); if (rq) rq.onclick = function () { D.act.patchContract(sel.id, { status: '서명 요청', reqD: D.TODAY }); U.toast(A.staffName(sel.staffId) + ' 님에게 서명 요청 문자를 보냈어요', 'send'); };
    var sg = page.querySelector('[data-signed]'); if (sg) sg.onclick = function () { U.confirm({ title: '서명 완료로 바꿀까요?', body: A.staffName(sel.staffId) + ' 님이 모바일로 서명한 계약서를 받았을 때 눌러요.', ok: '서명 완료' }).then(function (ok) { if (ok) { D.act.patchContract(sel.id, { status: '서명 완료', signedD: D.TODAY }); U.toast('서명 완료로 바꿨어요'); } }); };
    var rn = page.querySelector('[data-renew]'); if (rn) rn.onclick = function () { contractModal(sel); };
    var pr = page.querySelector('[data-print]'); if (pr) pr.onclick = function () { U.toast('계약서 PDF를 만들었어요', 'download'); };
  };
  function contractPanel(c) {
    var s = D.db().idx.staff[c.staffId], store = D.db().idx.store[c.storeId];
    var acts = c.status === '작성 중' ? '<button type="button" class="btn btn-primary" data-req>' + ic('send') + '서명 요청</button>' : c.status === '서명 요청' ? '<button type="button" class="btn btn-primary" data-signed>서명 완료 확인</button>' : c.status === '만료 예정' ? '<button type="button" class="btn btn-primary" data-renew>갱신 계약 작성</button>' : '<button type="button" class="btn" data-print>' + ic('download') + 'PDF 저장</button>';
    return '<aside class="panel" aria-label="계약서 미리보기"><div class="p-head" style="justify-content:space-between"><h2>계약서 미리보기</h2>' + A.statusBadge(c.status) + '</div><div class="doc"><h3>' + (c.payKind === '시급' ? '단시간근로자' : '') + ' 표준근로계약서</h3>' +
      '<p style="margin:0">' + esc(store.name) + '(이하 사업주)과 <b>' + esc(s.name) + '</b>(이하 근로자)은 다음과 같이 근로계약을 맺는다.</p><ol><li>계약 기간: ' + U.date(c.start) + ' – ' + (c.end != null ? U.date(c.end) : '기간의 정함 없음') + '</li><li>근무 장소: ' + esc(store.addr) + '</li><li>업무: ' + s.role + ' (' + s.pos + ')</li><li>근로일: 주 ' + c.days.length + '일(' + c.days.map(function (i) { return '월화수목금토일'[i]; }).join('·') + '), 주 ' + c.weekly + '시간</li><li>임금: ' + c.payKind + ' ' + U.won(c.pay) + ', 매월 10일 지급' + (c.payKind === '시급' ? ', 주휴수당 별도' : '') + '</li><li>연차: 근로기준법에 따름</li></ol>' +
      (c.note ? '<p class="small muted" style="margin:0">비고: ' + esc(c.note) + '</p>' : '') + '<div class="sign"><span>사업주 서명 완료</span><span>' + (c.status === '서명 완료' || c.status === '만료 예정' || c.status === '만료' ? '근로자 서명 ' + U.date(c.signedD != null ? c.signedD : c.start) : c.status === '서명 요청' ? '근로자 서명 대기 (' + U.md(c.reqD || D.TODAY) + ' 요청)' : '근로자 서명 전') + '</span></div></div><div class="p-acts">' + acts + '</div></aside>';
  }
  function contractModal(prev) {
    var staff = D.db().staff.filter(function (s) { return D.storeIds(A.org()).indexOf(s.storeId) >= 0 && s.status === '재직'; });
    var base = prev && prev.staffId ? prev : null;
    var st0 = base ? (base.end != null ? base.end + 1 : D.TODAY + 8) : D.TODAY + 8;
    U.modal({ title: base ? '갱신 계약 작성' : '계약서 작성', size: 'wide',
      body: '<div class="grid2"><div class="field"><label for="cs">직원</label><select class="select" id="cs">' + staff.map(function (s) { return '<option value="' + s.id + '"' + (base && base.staffId === s.id ? ' selected' : '') + '>' + esc(s.name) + ' · ' + esc(A.storeName(s.storeId)) + ' ' + s.role + '</option>'; }).join('') + '</select></div><div class="field"><label for="cp">급여(원)</label><input class="input tnum" id="cp" inputmode="numeric" value="' + (base ? base.pay + (base.payKind === '시급' ? 300 : 0) : '') + '"><div class="err"></div></div>' +
        '<div class="field"><label for="c0">시작일</label>' + A.dateSel('id="c0"', st0, D.TODAY, st0 + 120) + '</div><div class="field"><label for="c1">종료일</label>' + A.dateSel('id="c1"', st0 + 364, D.TODAY + 30, st0 + 740, null, 7) + '<div class="err"></div></div></div>' +
        '<p class="small muted" style="margin:12px 0 0">근무 요일·시간은 직원 정보의 기본 근무로 채워요. 저장하면 \'작성 중\'으로 만들고, 미리보기에서 서명을 요청해요.</p>',
      foot: '<button class="btn" type="button" data-close>취소</button><button class="btn btn-primary" type="button" data-ok>저장</button>',
      onMount: function (el, api) {
        var sel = el.querySelector('#cs'), cp = el.querySelector('#cp');
        function fill() { var s = D.db().idx.staff[sel.value]; if (!base || base.staffId !== s.id) cp.value = s.pay; }
        if (!base) fill(); sel.onchange = fill; cp.oninput = function () { U.fieldError(cp, null); };
        el.querySelector('[data-ok]').onclick = function () {
          var s = D.db().idx.staff[sel.value]; var pay = +cp.value.replace(/\D/g, ''); var d0 = A.fromIso(el.querySelector('#c0').value), d1 = A.fromIso(el.querySelector('#c1').value);
          if (s.payKind === '시급' && pay < 10320) { U.fieldError(cp, '최저시급 10,320원 이상이어야 해요'); return; }
          if (d1 <= d0) { U.fieldError(el.querySelector('#c1'), '종료일은 시작일 뒤여야 해요'); return; }
          api.close();
          var c = D.act.addContract({ storeId: s.storeId, staffId: s.id, start: d0, end: d1, pay: pay, payKind: s.payKind, weekly: D.weeklyHours(s), days: s.days, status: '작성 중', signedD: null, note: base ? '계약 갱신' : '' });
          var stt = A.state('contracts', {}); stt.sel = c.id; stt.tab = '전체'; U.toast(s.name + ' 님 계약서를 만들었어요');
        };
      } });
  }

  /* ===== 휴가 ===== */
  S.leaves = function (page) {
    var st = A.state('leaves', { tab: '승인 대기' });
    var all = D.db().leaves.filter(function (l) { return D.storeIds(A.org()).indexOf(l.storeId) >= 0; }).sort(function (a, b) { var o = { '승인 대기': 0, '승인': 1, '반려': 2 }; return o[a.status] - o[b.status] || b.d - a.d; });
    var pend = all.filter(function (l) { return l.status === '승인 대기'; });
    var list = st.tab === '승인 대기' ? pend : all;
    var staff = D.db().staff.filter(function (s) { return D.storeIds(A.org()).indexOf(s.storeId) >= 0 && s.status === '재직'; });
    page.innerHTML = A.head('leaves', '<button type="button" class="btn btn-primary" data-new>' + ic('plus') + '휴가 등록</button>') +
      '<div class="subtabs" role="tablist">' + [['승인 대기', pend.length], ['전체', all.length]].map(function (t) { return '<button type="button" class="tab ' + (t[0] === st.tab ? 'is-on' : '') + '" role="tab" aria-selected="' + (t[0] === st.tab) + '" data-tab="' + t[0] + '">' + t[0] + '<span class="cnt">' + t[1] + '</span></button>'; }).join('') + '</div>' +
      '<div class="split"><div>' + (list.length ? '<table class="tbl resp"><thead><tr><th>직원</th><th>종류·날짜</th><th>사유</th><th>신청일</th><th>상태</th><th><span class="sr-only">처리</span></th></tr></thead><tbody>' + list.map(function (l) { var s = D.db().idx.staff[l.staffId];
        return '<tr><td class="lead"><div class="cell-person">' + U.avatar(s, 32) + '<div><span class="t-name">' + esc(s.name) + '</span><div class="t-sub nw">' + esc(A.storeName(s.storeId)) + ' · ' + s.role + '</div></div></div></td><td data-label="종류·날짜"><b>' + l.kind + '</b><div class="t-sub tnum">' + U.date(l.d) + ' (' + U.wd(l.d) + ')</div></td><td data-label="사유" class="small nw">' + esc(l.reason) + '</td><td data-label="신청일" class="tnum small">' + U.md(l.reqD) + '</td><td data-label="상태">' + A.statusBadge(l.status) + '</td><td>' + (l.status === '승인 대기' ? '<div class="row" style="gap:8px;justify-content:flex-end"><button type="button" class="btn btn-dark" data-reject="' + l.id + '">반려</button><button type="button" class="btn btn-primary" data-approve="' + l.id + '">승인</button></div>' : '') + '</td></tr>'; }).join('') + '</tbody></table>' :
        '<div class="empty">' + ic('leave') + '승인할 휴가 신청이 없어요<button type="button" class="btn" data-tab="전체">전체 보기</button></div>') + '</div>' +
      '<aside class="panel" aria-label="잔여 연차"><h2 style="margin-bottom:12px">잔여 연차</h2><table class="tbl"><thead><tr><th>직원</th><th class="num">부여</th><th class="num">사용</th><th class="num">잔여</th></tr></thead><tbody>' + staff.slice(0, 14).map(function (s) { var b = D.leaveBalance(s); return '<tr><td><span class="t-name">' + esc(s.name) + '</span><div class="t-sub">' + esc(A.storeName(s.storeId)) + '</div></td><td class="num">' + b.grant + '</td><td class="num">' + b.used + '</td><td class="num"><b>' + b.left + '</b></td></tr>'; }).join('') + '</tbody></table>' + (staff.length > 14 ? '<p class="small muted" style="margin:8px 0 0">외 ' + (staff.length - 14) + '명 · 매장을 고르면 모두 보여요</p>' : '') + '</aside></div>';
    page.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { st.tab = b.getAttribute('data-tab'); A.rerender(); }; });
    page.querySelectorAll('[data-approve]').forEach(function (b) { b.onclick = function () { var l = all.filter(function (x) { return x.id === b.getAttribute('data-approve'); })[0]; D.act.setLeave(l.id, '승인'); U.toast(A.staffName(l.staffId) + ' 님 ' + U.md(l.d) + ' ' + l.kind + ' 승인 · 근무표에 \'휴가\' 표시'); }; });
    page.querySelectorAll('[data-reject]').forEach(function (b) { b.onclick = function () { var l = all.filter(function (x) { return x.id === b.getAttribute('data-reject'); })[0]; U.confirm({ title: '휴가 신청을 반려할까요?', body: A.staffName(l.staffId) + ' 님 ' + U.date(l.d) + ' ' + l.kind, ok: '반려', danger: true }).then(function (ok) { if (ok) { D.act.setLeave(l.id, '반려'); U.toast('반려했어요'); } }); }; });
    page.querySelector('[data-new]').onclick = function () {
      U.modal({ title: '휴가 등록', body: '<div class="grid2"><div class="field"><label for="ls">직원</label><select class="select" id="ls">' + staff.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + ' · ' + esc(A.storeName(s.storeId)) + '</option>'; }).join('') + '</select></div><div class="field"><label for="lk">종류</label><select class="select" id="lk"><option>연차</option><option>반차(오전)</option><option>반차(오후)</option><option>병가</option></select></div><div class="field"><label for="ld">날짜</label>' + A.dateSel('id="ld"', D.TODAY + 6, D.TODAY, D.TODAY + 60) + '</div><div class="field"><label for="lr">사유</label><input class="input" id="lr" placeholder="예: 가족 행사"><div class="err"></div></div></div>',
        foot: '<button class="btn" type="button" data-close>취소</button><button class="btn btn-primary" type="button" data-ok>등록</button>',
        onMount: function (el, api) { var r = el.querySelector('#lr'); r.oninput = function () { U.fieldError(r, null); };
          el.querySelector('[data-ok]').onclick = function () { if (!r.value.trim()) { U.fieldError(r, '사유를 적어 주세요'); return; } var s = D.db().idx.staff[el.querySelector('#ls').value]; var k = el.querySelector('#lk').value; api.close(); D.act.addLeave({ storeId: s.storeId, staffId: s.id, kind: k, d: A.fromIso(el.querySelector('#ld').value), days: /반차/.test(k) ? 0.5 : 1, reason: r.value.trim(), status: '승인 대기' }); st.tab = '승인 대기'; U.toast(s.name + ' 님 휴가를 등록했어요 · 승인 대기'); }; } });
    };
  };

  /* ===== 근태 ===== */
  S.attendance = function (page) {
    var st = A.state('attendance', { d: D.TODAY, filter: '전체' });
    var d = st.d; var db = D.db();
    var rows = db.shifts.filter(function (s) { return s.d === d && D.storeIds(A.org()).indexOf(s.storeId) >= 0; }).map(function (s) { var a = db.attBy[s.id]; return { s: s, a: a, p: db.idx.staff[s.staffId], st: D.attStatus(s, a) }; }).sort(function (x, y) { return x.s.storeId.localeCompare(y.s.storeId) || x.s.start - y.s.start; });
    var cnt = { '전체': rows.length }; rows.forEach(function (r) { var k = /지각|조퇴/.test(r.st) ? '지각·조퇴' : /누락|미출근/.test(r.st) ? '누락' : null; if (k) cnt[k] = (cnt[k] || 0) + 1; });
    var list = rows.filter(function (r) { return st.filter === '전체' || (st.filter === '지각·조퇴' ? /지각|조퇴/.test(r.st) : /누락|미출근/.test(r.st)); });
    var worked = rows.filter(function (r) { return r.a && r.a.inMin != null; }).length;
    page.innerHTML = A.head('attendance', '<button type="button" class="btn" data-csv>' + ic('download') + '엑셀 내려받기</button>') +
      '<div class="toolbar"><div class="row"><button type="button" class="icon-btn" data-dd="-1" aria-label="전날">' + ic('chevL') + '</button><label class="daterange" style="min-width:0"><span class="sr-only">날짜</span>' + A.dateSel('data-date', d, 1, D.TODAY, 'rsel') + '<span class="small muted">' + U.wd(d) + '요일</span></label><button type="button" class="icon-btn" data-dd="1" aria-label="다음 날" ' + (d >= D.TODAY ? 'disabled' : '') + '>' + ic('chevR') + '</button>' + (d !== D.TODAY ? '<button type="button" class="btn" data-today>오늘</button>' : '') + '</div>' +
      '<div class="chips">' + ['전체', '지각·조퇴', '누락'].map(function (f) { return '<button type="button" class="cchip" data-f="' + f + '" aria-pressed="' + (f === st.filter) + '">' + f + ' ' + (cnt[f] || 0) + '</button>'; }).join('') + '</div></div>' +
      '<div class="kpis kpis-4" style="margin-bottom:16px"><div class="kpi"><div class="k-label">근무 예정</div><div class="k-val">' + rows.length + '명</div></div><div class="kpi"><div class="k-label">출근 기록</div><div class="k-val">' + worked + '명</div></div><div class="kpi"><div class="k-label">지각·조퇴</div><div class="k-val ' + (cnt['지각·조퇴'] ? 'up' : '') + '">' + (cnt['지각·조퇴'] || 0) + '건</div></div><div class="kpi"><div class="k-label">기록 누락</div><div class="k-val ' + (cnt['누락'] ? 'up' : '') + '">' + (cnt['누락'] || 0) + '건</div></div></div>' +
      (list.length ? '<table class="tbl resp"><thead><tr><th>직원</th><th>매장</th><th>예정</th><th>출근</th><th>퇴근</th><th class="num">근무시간</th><th>상태</th><th><span class="sr-only">수정</span></th></tr></thead><tbody>' + list.map(function (r) { var a = r.a || {}; var bad = /지각|조퇴|누락|미출근/.test(r.st);
        return '<tr><td class="lead"><div class="cell-person">' + U.avatar(r.p, 32) + '<span class="t-name">' + esc(r.p.name) + '</span></div></td><td data-label="매장">' + esc(A.storeName(r.s.storeId)) + '</td><td data-label="예정" class="tnum">' + U.time(r.s.start) + '–' + U.time(r.s.end) + '</td><td data-label="출근" class="tnum">' + U.time(a.inMin) + '</td><td data-label="퇴근" class="tnum">' + U.time(a.outMin) + '</td><td data-label="근무시간" class="num">' + (a.outMin != null ? U.hours(D.attHours(a, r.s)) : '—') + '</td><td data-label="상태">' + (bad ? '<span class="warn-text">' + ic('alert') + r.st + '</span>' : r.st === '근무 중' ? '<span class="badge badge-blue">' + ic('clock') + '근무 중</span>' : r.st === '휴가' ? '<span class="badge">' + ic('leave') + '휴가</span>' : '<span class="muted">' + r.st + '</span>') + (a.edited ? ' <span class="badge badge-line">수정됨</span>' : '') + '</td><td>' + (r.st !== '휴가' ? '<button type="button" class="btn" data-edit="' + r.s.id + '">수정</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table>' :
        '<div class="empty">' + ic('clock') + '조건에 맞는 근태 기록이 없어요<button type="button" class="btn" data-f="전체">거르기 지우기</button></div>');
    page.querySelectorAll('[data-dd]').forEach(function (b) { b.onclick = function () { st.d = Math.min(D.TODAY, st.d + +b.getAttribute('data-dd')); A.rerender(); }; });
    var td = page.querySelector('[data-today]'); if (td) td.onclick = function () { st.d = D.TODAY; A.rerender(); };
    page.querySelector('[data-date]').onchange = function (e) { if (e.target.value) { st.d = Math.min(D.TODAY, A.fromIso(e.target.value)); A.rerender(); } };
    page.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function () { st.filter = b.getAttribute('data-f'); A.rerender(); }; });
    page.querySelectorAll('[data-edit]').forEach(function (b) { b.onclick = function () { var s = db.idx.shift[b.getAttribute('data-edit')]; editAtt(s, db.attBy[s.id] || {}); }; });
    page.querySelector('[data-csv]').onclick = function () { U.download('근태_' + A.iso(d) + '.csv', [['직원', '매장', '예정 시작', '예정 종료', '출근', '퇴근', '상태']].concat(rows.map(function (r) { var a = r.a || {}; return [r.p.name, A.storeName(r.s.storeId), U.time(r.s.start), U.time(r.s.end), U.time(a.inMin), U.time(a.outMin), r.st]; }))); };
  };
  function editAtt(s, a) {
    var p = D.db().idx.staff[s.staffId];
    U.modal({ title: p.name + ' 근태 수정', body: '<p class="muted" style="margin:0 0 12px">' + U.date(s.d) + ' (' + U.wd(s.d) + ') · 예정 ' + U.time(s.start) + '–' + U.time(s.end) + '</p><div class="grid2"><div class="field"><label for="ai">출근</label>' + A.timeSel('id="ai"', a.inMin, 5, true) + '</div><div class="field"><label for="ao">퇴근</label>' + A.timeSel('id="ao"', a.outMin, 5, true) + '<div class="err"></div></div></div><div class="field" style="margin-top:12px"><label for="an">수정 사유</label><input class="input" id="an" placeholder="예: 퇴근 기록 누락, 점장 확인" value="' + esc(a.note || '') + '"><div class="err"></div></div>',
      foot: '<button class="btn" type="button" data-close>취소</button><button class="btn btn-primary" type="button" data-ok>저장</button>',
      onMount: function (el, api) { var n = el.querySelector('#an'); n.oninput = function () { U.fieldError(n, null); };
        el.querySelector('[data-ok]').onclick = function () {
          var tm = function (v) { if (!v) return null; var q = v.split(':'); return +q[0] * 60 + +q[1]; };
          var i = tm(el.querySelector('#ai').value), o = tm(el.querySelector('#ao').value);
          if (!n.value.trim()) { U.fieldError(n, '수정 사유를 적어 주세요'); return; }
          if (i != null && o != null && o <= i) { U.fieldError(el.querySelector('#ao'), '퇴근은 출근보다 늦어야 해요'); return; }
          api.close(); D.act.editAttendance(s.id, i, o, n.value.trim()); U.toast(p.name + ' 님 근태를 고쳤어요 · 급여에 반영');
        }; } });
  }

  /* ===== 급여 ===== */
  S.payroll = function (page) {
    var st = A.state('payroll', { month: 202612 });
    var sid = A.storePick('payroll'); var store = D.db().idx.store[sid];
    var rows = D.payrollOf(sid, st.month);
    var conf = D.db().payrolls.filter(function (p) { return p.storeId === sid && p.month === st.month; })[0];
    var t = rows.reduce(function (a, r) { a.hours += r.hours; a.base += r.base; a.holiday += r.holiday; a.deduct += r.deduct; a.net += r.net; return a; }, { hours: 0, base: 0, holiday: 0, deduct: 0, net: 0 });
    var mlabel = (st.month % 100) + '월';
    page.innerHTML = A.head('payroll', '<button type="button" class="btn" data-csv>' + ic('download') + '엑셀 내려받기</button>' + (conf ? '' : '<button type="button" class="btn btn-primary" data-confirm>' + mlabel + ' 급여 확정</button>'), store.name) + A.storeChips('payroll') +
      '<div class="subtabs" role="tablist">' + [[202611, '2026년 11월'], [202612, '2026년 12월']].map(function (m) { var c = D.db().payrolls.some(function (p) { return p.storeId === sid && p.month === m[0]; }); return '<button type="button" class="tab ' + (m[0] === st.month ? 'is-on' : '') + '" role="tab" aria-selected="' + (m[0] === st.month) + '" data-month="' + m[0] + '">' + m[1] + '<span class="cnt" style="font-size:14px;font-weight:600;color:var(--grey-600)">' + (c ? '확정' : '작성 중') + '</span></button>'; }).join('') + '</div>' +
      '<p class="small muted" style="margin:0 0 12px">' + (conf ? ic('check', 'ico-16') + ' ' + U.date(conf.confirmedD) + ' ' + esc(conf.by) + ' 확정 · 지급일 ' + (st.month === 202611 ? '2026.12.10' : '2027.01.11') : '근태 기록에서 계산 · ' + U.date(D.TODAY) + '까지 반영 · 공제는 정규 9.4%, 파트 3.3%로 단순 계산') + '</p>' +
      '<div class="kpis kpis-4" style="margin-bottom:16px"><div class="kpi"><div class="k-label">실지급 합계</div><div class="k-val">' + U.won(t.net) + '</div></div><div class="kpi"><div class="k-label">인원</div><div class="k-val">' + rows.length + '명</div></div><div class="kpi"><div class="k-label">근무시간</div><div class="k-val">' + U.hours(t.hours) + '</div></div><div class="kpi"><div class="k-label">공제 합계</div><div class="k-val">' + U.won(t.deduct) + '</div></div></div>' +
      '<table class="tbl resp"><thead><tr><th>직원</th><th class="num">근무일</th><th class="num">근무시간</th><th class="num">기본급</th><th class="num">주휴수당</th><th class="num">공제</th><th class="num">실지급</th><th><span class="sr-only">명세서</span></th></tr></thead><tbody>' + rows.map(function (r, i) {
        return '<tr><td class="lead"><div class="cell-person">' + U.avatar(r.staff, 32) + '<div><span class="t-name">' + esc(r.staff.name) + '</span><div class="t-sub nw">' + r.staff.role + ' · ' + r.staff.type + '</div><div class="t-sub nw">' + r.staff.payKind + ' ' + U.won(r.staff.pay) + '</div></div></div></td><td data-label="근무일" class="num">' + r.days + '일</td><td data-label="근무시간" class="num">' + U.hours(r.hours) + '</td><td data-label="기본급" class="num">' + U.won(r.base) + '</td><td data-label="주휴수당" class="num">' + U.won(r.holiday) + '</td><td data-label="공제" class="num">−' + U.won(r.deduct) + '</td><td data-label="실지급" class="num"><b>' + U.won(r.net) + '</b></td><td><button type="button" class="btn" data-slip="' + i + '">명세서</button></td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td class="lead">합계</td><td></td><td data-label="근무시간" class="num">' + U.hours(t.hours) + '</td><td data-label="기본급" class="num">' + U.won(t.base) + '</td><td data-label="주휴수당" class="num">' + U.won(t.holiday) + '</td><td data-label="공제" class="num">−' + U.won(t.deduct) + '</td><td data-label="실지급" class="num">' + U.won(t.net) + '</td><td></td></tr></tfoot></table>';
    A.bindStoreChips(page, 'payroll');
    page.querySelectorAll('[data-month]').forEach(function (b) { b.onclick = function () { st.month = +b.getAttribute('data-month'); A.rerender(); }; });
    page.querySelectorAll('[data-slip]').forEach(function (b) { b.onclick = function () { var r = rows[+b.getAttribute('data-slip')];
      U.modal({ title: r.staff.name + ' ' + mlabel + ' 급여명세서', body: '<dl class="dl"><dt>소속</dt><dd>' + esc(store.name) + ' · ' + r.staff.role + '</dd><dt>근무</dt><dd>' + r.days + '일 · ' + U.hours(r.hours) + '</dd><dt>기본급</dt><dd>' + U.won(r.base) + (r.staff.payKind === '시급' ? ' <span class="muted small">(' + U.hours(r.hours) + ' × ' + U.won(r.staff.pay) + ')</span>' : '') + '</dd><dt>주휴수당</dt><dd>' + U.won(r.holiday) + '</dd><dt>지급 합계</dt><dd><b>' + U.won(r.gross) + '</b></dd><dt>공제</dt><dd>−' + U.won(r.deduct) + ' <span class="muted small">(' + (r.staff.type === '정규' ? '4대 보험 등 9.4%' : '사업소득세 3.3%') + ')</span></dd><dt>실지급</dt><dd><b style="font-size:20px">' + U.won(r.net) + '</b></dd></dl>', foot: '<button class="btn" type="button" data-close>닫기</button><button class="btn btn-primary" type="button" data-send>문자로 보내기</button>', onMount: function (el, api) { el.querySelector('[data-send]').onclick = function () { api.close(); U.toast(r.staff.name + ' 님에게 명세서를 보냈어요', 'send'); }; } }); }; });
    var cf = page.querySelector('[data-confirm]'); if (cf) cf.onclick = function () { U.confirm({ title: store.name + ' ' + mlabel + ' 급여를 확정할까요?', body: rows.length + '명 · 실지급 ' + U.won(t.net) + '. 확정하면 명세서를 보낼 수 있어요.', ok: '확정' }).then(function (ok) { if (ok) { D.act.confirmPayroll(sid, st.month, A.user().name); U.toast(mlabel + ' 급여를 확정했어요'); } }); };
    page.querySelector('[data-csv]').onclick = function () { U.download('급여대장_' + store.short + '_' + st.month + '.csv', [['직원', '고용 형태', '근무일', '근무시간', '기본급', '주휴수당', '공제', '실지급']].concat(rows.map(function (r) { return [r.staff.name, r.staff.type, r.days, r.hours, r.base, r.holiday, r.deduct, r.net]; }))); };
  };

  /* ===== 매장 관리 ===== */
  S.stores = function (page) {
    var db = D.db();
    page.innerHTML = A.head('stores', '<button type="button" class="btn btn-primary" data-add>' + ic('plus') + '매장 추가</button>') +
      '<p class="small muted" style="margin:0 0 12px">매장 ' + db.stores.length + '곳 · 매장을 추가하면 전 매장 현황·조직 전환에 바로 생겨요</p>' +
      '<table class="tbl resp"><thead><tr><th>매장</th><th>업종</th><th>주소</th><th class="num">기기</th><th class="num">직원</th><th class="num">메뉴</th><th class="num">오늘 매출</th><th><span class="sr-only">보기</span></th></tr></thead><tbody>' + db.stores.map(function (s) { var r = D.summarize(D.ordersOf(s.id, D.TODAY, D.TODAY));
        return '<tr data-store-row="' + s.id + '"><td class="lead"><span class="t-name">' + esc(s.name) + '</span><div class="t-sub">개점 ' + U.date(s.opened) + (s.opened >= D.TODAY ? ' · 오늘 추가' : '') + '</div></td><td data-label="업종" class="nw">' + esc(s.type) + '</td><td data-label="주소" class="small">' + esc(s.addr) + '</td><td data-label="기기" class="num">POS ' + s.pos + ' · KDS ' + s.kds + '</td><td data-label="직원" class="num">' + db.staff.filter(function (x) { return x.storeId === s.id && x.status === '재직'; }).length + '명</td><td data-label="메뉴" class="num">' + db.menus.filter(function (x) { return x.storeId === s.id; }).length + '개</td><td data-label="오늘 매출" class="num">' + U.won(r.gross) + '</td><td><button type="button" class="btn" data-go="' + s.id + '">현황 보기</button></td></tr>'; }).join('') + '</tbody></table>';
    page.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { A.setOrg(b.getAttribute('data-go')); location.hash = '#/home'; }; });
    page.querySelector('[data-add]').onclick = function () {
      U.modal({ title: '매장 추가', size: 'wide', body: '<div class="grid2"><div class="field"><label for="sn">매장 이름</label><input class="input" id="sn" placeholder="예: 누리 비스트로 잠실점"><div class="err"></div></div><div class="field"><label for="sk">업종</label><select class="select" id="sk">' + ['양식', '양식(파스타)', '한식(정식)', '한식(국밥)', '일식(돈카츠)', '카페·베이커리'].map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select></div>' +
        '<div class="field" style="grid-column:1/-1"><label for="sa">주소</label><input class="input" id="sa" placeholder="예: 서울 송파구 올림픽로 240, 1층"><div class="err"></div></div><div class="field"><label for="sp">POS 대수</label><select class="select" id="sp"><option>1</option><option selected>2</option><option>3</option></select></div><div class="field"><label for="sd">KDS 대수</label><select class="select" id="sd"><option selected>1</option><option>2</option></select></div></div>' +
        '<div class="box box-pad" style="margin-top:16px;background:var(--bg-soft)"><label class="check"><input type="checkbox" id="stpl">기존 매장의 메뉴·재고 품목 복사하기</label><div class="field" style="margin-top:8px" data-tplbox hidden><label for="sf">복사할 매장</label><select class="select" id="sf">' + db.stores.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + ' · ' + esc(s.type) + '</option>'; }).join('') + '</select><span class="small muted">메뉴·가격·레시피·재고 품목·거래처를 복사하고, 재고 수량은 0에서 시작해요</span></div></div>',
        foot: '<button class="btn" type="button" data-close>취소</button><button class="btn btn-primary" type="button" data-ok>추가</button>',
        onMount: function (el, api) {
          var tp = el.querySelector('#stpl'); tp.onchange = function () { el.querySelector('[data-tplbox]').hidden = !tp.checked; };
          var sk = el.querySelector('#sk'); sk.onchange = function () { var m = { '양식': 'SS', '양식(파스타)': 'PG', '한식(정식)': 'GH', '한식(국밥)': 'EJ', '일식(돈카츠)': 'HJ', '카페·베이커리': 'YD' }[sk.value]; el.querySelector('#sf').value = m; };
          ['#sn', '#sa'].forEach(function (k) { el.querySelector(k).oninput = function () { U.fieldError(el.querySelector(k), null); }; });
          el.querySelector('[data-ok]').onclick = function () {
            var n = el.querySelector('#sn'), a = el.querySelector('#sa'), ok = true;
            if (!n.value.trim()) { U.fieldError(n, '매장 이름을 적어 주세요'); ok = false; } else if (db.stores.some(function (s) { return s.name === n.value.trim(); })) { U.fieldError(n, '같은 이름의 매장이 있어요'); ok = false; }
            if (!a.value.trim()) { U.fieldError(a, '주소를 적어 주세요'); ok = false; }
            if (!ok) return;
            var name = n.value.trim(); var short = name.split(' ').pop();
            api.close();
            D.act.addStore({ name: name, short: short, type: sk.value, kind: 'bistro', addr: a.value.trim(), pos: +el.querySelector('#sp').value, kds: +el.querySelector('#sd').value }, tp.checked ? el.querySelector('#sf').value : null);
            U.toast(U.josa(name, '을/를') + ' 추가했어요 · 전 매장 현황에 새 카드', 'store');
          };
        } });
    };
  };
})();
