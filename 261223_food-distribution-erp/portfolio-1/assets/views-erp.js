/* 온새미 ERP — 홈·ERP 화면 */
(function (root) {
  'use strict';
  var App = root.App, V = App.views, e = App.esc, I = App.icon;
  function S() { return App.S; }

  /* ── 공용 계산 ─────────────────────── */
  App.alerts = function () {
    var s = S();
    return s.items.filter(function (it) { return (App.isLow(it) || s.alertState[it.id] === 'done') && !s.alertHidden[it.id]; });
  };
  App.openAlerts = function () { return App.alerts().filter(function (it) { return S().alertState[it.id] !== 'done'; }); };
  App.tomorrowOrders = function (branch) {
    return S().orders.filter(function (o) { if (o.delivery !== '2026.12.24') return false; var c = App.cust(o.customer); return !branch || branch === '전체' || App.branchOfCust(c) === branch; });
  };
  App.receivableTotal = function (branch) { return S().customers.reduce(function (a, c) { return a + ((!branch || branch === '전체' || App.branchOfCust(c) === branch) ? c.receivable : 0); }, 0); };
  /* 입출고 이력 = 원장에서: 입고(주문서 납품일·수량) + 출고(배송일 주문 수량) + 사람이 등록한 조정. 남은 수량은 현재고에서 거꾸로 */
  App.moveHistory = function (it, limit) {
    var s = S(), ev = [];
    s.sheets.forEach(function (sh) { if (sh.status !== '입력 완료' || sh.due > '2026.12.23' || sh.due < '2026.12.01') return; sh.lines.forEach(function (l) { if (l.item === it.id) ev.push({ when: sh.due + ' 05:00', kind: '입고', delta: l.qty, by: '주문서 ' + sh.id, ref: '#/po/sheets/' + sh.id }); }); });
    var out = {}; s.orders.forEach(function (o) { if (o.status !== '배송 완료') return; o.lines.forEach(function (l) { if (l.item === it.id) out[o.delivery] = (out[o.delivery] || 0) + l.qty; }); });
    Object.keys(out).forEach(function (d) { ev.push({ when: d + ' 06:00', kind: '출고', delta: -out[d], by: '배송 주문 ' + d.slice(5) }); });
    s.moves.forEach(function (m) { if (m.item === it.id) ev.push({ when: m.when, kind: m.kind, delta: m.delta, by: '김서연', mine: true }); });
    ev.sort(function (a, b) { return b.when.localeCompare(a.when); });
    var left = it.stock; ev.forEach(function (x) { x.left = left; left -= x.delta; });
    ev.open = left; /* 12.01 아침 재고 */
    return limit ? ev.slice(0, limit) : ev;
  };

  /* ── 홈 ─────────────────────────── */
  V.home = function () {
    var s = S(), br = s.branch;
    var al = App.openAlerts().filter(function (it) { return br === '전체' || it.wh === br; }).length;
    var supN = br === '경상' ? 0 : App.poSuppliers('2026.12.23').length;
    var tom = App.tomorrowOrders(br); var waiting = tom.filter(function (o) { return o.status === '배차 대기'; }).length;
    var excl = tom.filter(function (o) { return o.kind !== '정식'; }).length;
    var recv = App.receivableTotal(br); var recvN = s.customers.filter(function (c) { return c.receivable > 0 && (br === '전체' || App.branchOfCust(c) === br); }).length;
    var disp = s.dispatch && s.dispatch.state === 'confirmed';
    function stat(tid, href, t, v, b, sub) { return '<div class="stat" data-testid="stat-card" data-stat="' + tid + '"><a class="stat-link" href="' + href + '"' + (tid === 'low' ? ' data-testid="stat-low-stock"' : ' data-testid="stat-' + tid + '"') + '><div class="stat-t">' + t + '</div><div class="stat-v" data-testid="stat-value">' + v + '</div><div class="stat-s">' + b + '<span class="muted">' + sub + '</span></div></a></div>'; }
    var rows = tom.slice(0, 10);
    return '<h1 class="h1">2026.12.23 (수) 업무 현황</h1>' +
      '<div class="sub-row" style="margin-top:32px"><h2 class="h2">오늘 처리할 일</h2>' + App.sel('branch', [['전체', '전체 지점'], ['인천', '인천 본사'], ['경상', '경상 지사']], br, ' id="home-branch" data-act="branch" aria-label="지점 선택"') + '</div>' +
      '<div class="stats" style="margin-top:16px">' +
      stat('low', '#/alerts', '재고 부족 품목', al + '개', al ? App.badge('warn', '처리 대기 ' + al + '건') : App.badge('ok', '부족 없음'), '안전재고 미만') +
      stat('po', '#/po/calc', '오늘 발주할 매입처', supN + '곳', supN ? App.badge('neutral', '마감 ' + App.poSuppliers('2026.12.23').map(function (p) { return p.sup.due; }).sort()[0] + '부터') : App.badge('ok', '없음'), '수요일 발주 가능') +
      stat('dispatch', '#/dispatch', '내일 배차 대기 주문', (disp ? 0 : waiting) + '건', disp ? App.badge('ok', '배차 확정') : App.badge('neutral', '자동 배차 전'), '픽업·퀵 ' + excl + '건 제외') +
      stat('recv', '#/accounting', '미수금', App.won(recv), App.badge(recv ? 'warn' : 'ok', '거래처 ' + recvN + '곳'), '2026.12.23 기준') +
      '</div>' +
      '<h2 class="h2" style="margin-top:56px">내일 배송 주문 · 2026.12.24 (목)</h2>' +
      '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl" data-testid="home-table"><thead><tr><th>주문번호</th><th>주문일</th><th>거래처</th><th>권역</th><th>구분</th><th class="r">금액</th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (o) { var c = App.cust(o.customer); return '<tr class="link" data-href="#/orders/' + o.id + '"><td><a class="rowlink" href="#/orders/' + o.id + '">' + o.id + '</a></td><td class="muted tnum">' + o.date + (o.at ? ' ' + o.at : '') + '</td><td>' + e(c.name) + '</td><td>' + e(App.regionName(c.region)) + '</td><td>' + App.plainBadge(o.kind) + '</td><td class="r">' + App.won(App.amount(o)) + '</td></tr>'; }).join('') : '<tr><td colspan="6" class="muted">내일 배송할 주문이 없습니다</td></tr>') +
      '</tbody></table></div>';
  };

  /* ── 재고 ─────────────────────────── */
  function stockStatus(it) { if (it.wh !== '인천' || it.stock >= App.safety(it)) return App.badge('ok', '정상'); return it.incoming > 0 ? App.badge('neutral', '입고 예정') : App.badge('warn', '부족'); }
  V.inventory = function (q) {
    var s = S(); var kw = (q.q || '').trim(); var wh = q.wh || '인천'; var cat = q.cat || '';
    var list = s.items.filter(function (it) { return it.wh === wh && (!cat || it.cat === cat) && (!kw || it.name.indexOf(kw) >= 0 || App.sup(it.supplier).name.indexOf(kw) >= 0); });
    list.sort(function (a, b) { var la = App.isLow(a) ? 0 : 1, lb = App.isLow(b) ? 0 : 1; return la - lb || a.id.localeCompare(b.id); });
    var page = +q.page || 1, per = 20; var rows = list.slice((page - 1) * per, page * per);
    var cats = ['채소', '축산', '수산', '두부·나물', '계란·유제품', '양곡', '가공식품', '양념·소스'];
    var base = function (p) { return App.qs('/inventory', { q: kw, wh: wh === '인천' ? '' : wh, cat: cat, page: p > 1 ? p : '' }); };
    return '<div class="ph"><div style="flex:1;min-width:0"><h1 class="h1">재고</h1>' +
      '<div class="toolbar"><div class="search">' + I('search', 'ico-16') + '<input class="input" id="inv-search" data-testid="list-search" data-act="inv-filter" name="q" type="search" placeholder="품목·매입처 검색" value="' + e(kw) + '" aria-label="품목·매입처 검색"></div>' +
      App.sel('wh', [['인천', '인천 본사 창고'], ['경상', '경상 지사 창고']], wh, ' data-act="inv-filter" aria-label="창고"') +
      App.sel('cat', [['', '전체 분류']].concat(cats.map(function (c) { return [c, c]; })), cat, ' data-act="inv-filter" aria-label="분류"') + '</div></div>' +
      '<div class="ph-actions"><button type="button" class="btn btn-solid" data-testid="page-primary" data-act="stock-move">입고·조정 등록</button></div></div>' +
      (rows.length ? '<div class="tbl-wrap" style="margin-top:32px"><table class="tbl"><thead><tr><th>품목</th><th>규격</th><th>분류</th><th>매입처</th><th class="r">현재고</th><th class="r">안전재고</th><th class="r">월 출고</th><th>상태</th></tr></thead><tbody>' +
        rows.map(function (it) { return '<tr class="link" data-href="#/inventory/' + it.id + '"><td><a class="rowlink" href="#/inventory/' + it.id + '"><span class="ellip" title="' + e(it.name) + '">' + e(it.name) + '</span></a></td><td class="muted">' + e(it.spec) + '</td><td>' + e(it.cat) + '</td><td>' + e(App.sup(it.supplier).name) + '</td><td class="r">' + App.n(it.stock) + it.unit + '</td><td class="r">' + App.n(App.safety(it)) + it.unit + '</td><td class="r">' + App.n(it.monthOut) + it.unit + '</td><td>' + stockStatus(it) + (App.daily(it) > 0 ? ' <span class="muted small tnum">' + (Math.round(it.stock / App.daily(it) * 10) / 10) + '일분</span>' : '') + '</td></tr>'; }).join('') +
        '</tbody></table></div>' + App.pager(list.length, page, per, base)
        : '<div style="margin-top:32px">' + App.empty('검색 결과가 없습니다', '품목 이름이나 매입처 이름으로 다시 찾아 보세요.', '<a class="btn btn-outline" href="#/inventory">검색어 지우기</a>') + '</div>');
  };
  V.itemDetail = function (q, id) {
    var it = App.item(id); if (!it) return null; var sup = App.sup(it.supplier); App._title = it.name;
    var hist = App.moveHistory(it, 12);
    var low = App.isLow(it);
    return '<a class="back" href="#/inventory">' + I('chevLeft', 'ico-16') + '재고</a>' +
      '<div class="dh"><div class="dh-left">' + (it.photo ? '<div data-testid="detail-media"><img class="thumb" src="assets/img/' + it.photo + '.webp" alt="' + e(it.name) + ' 사진" width="128" height="85"></div>' : '') +
      '<div><div class="dh-title"><h1 class="h1">' + e(it.name) + ' <span class="muted" style="font-weight:400">' + e(it.spec) + '</span></h1>' + stockStatus(it) + '</div>' +
      '<p class="small muted" style="margin-top:8px;font-size:14px">' + e(it.cat) + ' · ' + e(it.wh) + ' 창고 · 유통기한 ' + e(it.shelf) + ' · 매입처 <a class="tlink" href="#/suppliers/' + sup.id + '">' + e(sup.name) + '</a></p></div></div>' +
      '<div class="ph-actions"><button type="button" class="btn btn-outline" data-act="stock-move" data-item="' + it.id + '">입고·조정 등록</button><a class="btn btn-solid" href="#/po/calc?item=' + it.id + '">발주 산출에서 보기</a></div></div>' +
      '<div class="stats c3" style="margin-top:32px">' +
      '<div class="stat"><div class="stat-t">현재고</div><div class="stat-v">' + App.n(it.stock) + it.unit + '</div><div class="stat-s">' + (low ? App.badge('warn', '안전재고보다 ' + App.n(App.safety(it) - it.stock) + it.unit + ' 적음') : App.badge('ok', '안전재고 이상')) + (it.incoming ? '<span class="muted">입고 예정 ' + App.n(it.incoming) + it.unit + '</span>' : '') + '</div></div>' +
      '<div class="stat"><div class="stat-t">월 출고</div><div class="stat-v">' + App.n(it.monthOut) + it.unit + '</div><div class="stat-s"><span class="muted">하루 평균 ' + (Math.round(App.daily(it) * 10) / 10) + it.unit + '</span></div></div>' +
      '<div class="stat"><div class="stat-t">안전재고</div><div class="stat-v">' + App.n(App.safety(it)) + it.unit + '</div><div class="stat-s"><span class="muted">하루 평균 출고 × 안전일수 ' + App.sdOf(it.shelf) + '일(유통기한 ' + it.shelf + ')</span></div></div></div>' +
      '<h2 class="h2" style="margin-top:48px">입출고 이력</h2>' +
      '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>일시</th><th>구분</th><th class="r">수량</th><th class="r">남은 수량</th><th>근거</th></tr></thead><tbody>' +
      hist.map(function (h) { return '<tr><td class="tnum">' + h.when + '</td><td>' + App.plainBadge(h.kind) + '</td><td class="r">' + (h.delta > 0 ? '+' : '') + App.n(h.delta) + it.unit + '</td><td class="r">' + App.n(h.left) + it.unit + '</td><td>' + (h.ref ? '<a class="tlink" href="' + h.ref + '">' + e(h.by) + '</a>' : e(h.mine ? '김서연 직접 등록' : h.by)) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
  };

  /* ── 판매·주문 ─────────────────────── */
  V.orders = function (q) {
    var s = S(); var page = +q.page || 1, per = 20; var list = s.orders.map(function (o, i) { return [o, i]; }).sort(function (a, b) { return b[0].date.localeCompare(a[0].date) || (b[0].at || '').localeCompare(a[0].at || '') || a[1] - b[1]; }).map(function (x) { return x[0]; }); var rows = list.slice((page - 1) * per, page * per);
    return '<div class="ph"><h1 class="h1">판매·주문</h1><div class="ph-actions"><button type="button" class="btn btn-solid" data-testid="page-primary" data-act="order-add">주문 등록</button></div></div>' +
      '<div class="tbl-wrap" style="margin-top:32px"><table class="tbl"><thead><tr><th>주문번호</th><th>주문일</th><th>거래처</th><th>구분</th><th>배송일</th><th>상태</th><th class="r">금액</th></tr></thead><tbody>' +
      rows.map(function (o) { var c = App.cust(o.customer); return '<tr class="link" data-href="#/orders/' + o.id + '"><td><a class="rowlink" href="#/orders/' + o.id + '">' + o.id + '</a></td><td class="muted tnum">' + o.date + (o.at ? ' ' + o.at : '') + '</td><td>' + e(c ? c.name : '-') + '</td><td>' + App.plainBadge(o.kind) + '</td><td class="tnum">' + o.delivery + '</td><td>' + App.status(o.status) + '</td><td class="r">' + App.won(App.amount(o)) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' + App.pager(list.length, page, per, function (p) { return App.qs('/orders', { page: p > 1 ? p : '' }); });
  };
  /* 주문의 차량: 배송 완료는 운행 기록(o.vehicle), 배차 대기는 배차 결과 → 없으면 배정 예정 차량 → 없으면 권역 첫 차량 */
  App.vehicleOfOrder = function (oid) {
    var o = App.order(oid); if (!o) return null;
    if (o.status === '배송 완료' && o.vehicle) return App.veh(o.vehicle);
    var d = S().dispatch;
    if (d && d.routes && d.date === o.delivery) for (var vid in d.routes) if (d.routes[vid].indexOf(oid) >= 0) return App.veh(vid);
    if (o.vehicle && App.veh(o.vehicle)) return App.veh(o.vehicle);
    var c = App.cust(o.customer); return S().vehicles.filter(function (v) { return c && v.region === c.region; })[0] || null;
  };
  App.vehicleStateOf = function (o) {
    if (o.status === '배송 완료') return '운행 완료';
    var d = S().dispatch; if (d && d.date === o.delivery && d.routes) { for (var vid in d.routes) if (d.routes[vid].indexOf(o.id) >= 0) return d.state === 'confirmed' ? '배차 확정' : '배차 수정 중'; }
    return '배정 예정 · 자동 배차 전';
  };
  /* 차량 운행 기록 = 배송 완료 주문(o.vehicle)을 날짜별로 묶은 것 — 차량 상세·차량 목록·배차 '지난주 같은 요일'이 모두 이것을 읽는다 */
  App.runsOf = function (vid) {
    var m = {}; S().orders.forEach(function (o) { if (o.vehicle === vid && o.status === '배송 완료') { var r = m[o.delivery] || (m[o.delivery] = { date: o.delivery, stops: 0, amt: 0, t1: '', t2: '' }); r.stops++; r.amt += App.amount(o); if (o.doneAt) { if (!r.t1 || o.doneAt < r.t1) r.t1 = o.doneAt; if (o.doneAt > r.t2) r.t2 = o.doneAt; } } });
    return Object.keys(m).sort().reverse().map(function (k) { return m[k]; });
  };
  App.runOn = function (vid, date) { return App.runsOf(vid).filter(function (r) { return r.date === date; })[0] || null; };
  App.WEEK_START = '2026.12.21';
  App.invoiceOfOrder = function (oid) {
    var L = S().invoices; if (!L.__byOrder || L.__bn !== L.length) { var m = {}; L.forEach(function (t) { m[t.order] = t; }); try { Object.defineProperty(L, '__byOrder', { value: m, writable: true, configurable: true }); Object.defineProperty(L, '__bn', { value: L.length, writable: true, configurable: true }); } catch (e) { return L.filter(function (t) { return t.order === oid; })[0] || null; } }
    return L.__byOrder[oid] || null;
  };
  V.orderDetail = function (q, id) {
    var o = App.order(id); if (!o) return null; var c = App.cust(o.customer); App._title = '주문 ' + o.id;
    var v = App.vehicleOfOrder(o.id); var inv = App.invoiceOfOrder(o.id); var mgr = App.staffOf(c.manager);
    var sum = App.amount(o);
    return '<a class="back" href="#/orders">' + I('chevLeft', 'ico-16') + '판매·주문</a>' +
      '<div style="margin-top:16px"><div class="dh-title"><h1 class="h1">주문 ' + o.id + '</h1>' + App.status(o.status) + '</div>' +
      '<div class="ph" style="margin-top:8px;align-items:center"><div class="meta"><span class="mi">' + I('money', 'ico-16') + App.won(sum) + '</span><span class="mi">' + I('tag', 'ico-16') + o.kind + ' 주문</span><span class="mi">' + I('cal', 'ico-16') + '배송 ' + App.dated(o.delivery) + '</span></div>' +
      '<div class="ph-actions"><button type="button" class="btn btn-outline" data-act="order-edit" data-id="' + o.id + '">수정</button>' +
      (inv ? '<a class="btn btn-solid" href="#/accounting/invoices/' + inv.id + '">세금계산서 보기</a>' : '<button type="button" class="btn btn-solid" data-act="invoice-issue" data-order="' + o.id + '">세금계산서 발행</button>') + '</div></div></div>' +
      '<h2 class="h2" style="margin-top:48px">요약</h2><hr class="hr" style="margin-top:16px">' +
      '<dl class="dl"><dt>거래처</dt><dd><a class="tlink" href="#/customers/' + c.id + '">' + e(c.name) + '</a></dd><dt>권역</dt><dd>' + e(App.regionName(c.region)) + ' · ' + e(c.address) + '</dd>' +
      '<dt>배송 차량</dt><dd>' + (o.kind !== '정식' ? '배차 제외 (' + o.kind + ') · ' + (App.branchOfCust(c) === '경상' ? '경상 지사' : '인천 본사') + ' 창고 출고' : v ? '<a class="tlink" href="#/vehicles/' + v.id + '">' + e(v.plate) + '</a> · ' + v.type + ' · 기사 ' + e((App.staffOf(v.driver) || {}).name || '미배정') + ' <span class="muted">· ' + App.vehicleStateOf(o) + '</span>' : '권역 차량 없음') + '</dd>' +
      '<dt>영업 담당</dt><dd>' + e(mgr ? mgr.name : '-') + '</dd><dt>결제 조건</dt><dd>' + e(c.terms) + '</dd>' +
      '<dt>세금계산서</dt><dd>' + (inv ? App.status(inv.status) + ' <a class="tlink" href="#/accounting/invoices/' + inv.id + '">' + inv.id + '</a>' : App.badge('neutral', '미발행')) + '</dd>' +
      (o.memo ? '<dt>메모</dt><dd>' + e(o.memo) + '</dd>' : '') + '</dl>' +
      '<h2 class="h2" style="margin-top:48px">품목</h2>' +
      '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>품목</th><th>규격</th><th class="r">수량</th><th class="r">단가</th><th class="r">금액</th></tr></thead><tbody>' +
      o.lines.map(function (l) { var it = App.item(l.item); return '<tr><td>' + App.thumb24(it, '<a class="tlink" href="#/inventory/' + it.id + '">' + e(it.name) + '</a>') + '</td><td class="muted">' + e(it.spec) + '</td><td class="r">' + App.n(l.qty) + it.unit + '</td><td class="r">' + App.won(l.price) + '</td><td class="r">' + App.won(l.qty * l.price) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td colspan="4">합계</td><td class="r">' + App.won(sum) + '</td></tr></tfoot></table></div>';
  };

  /* ── 회계·결제 ─────────────────────── */
  /* 세금계산서 목록: 처리할 것(전송 실패·작성됨)을 위에, 나머지는 최근 순 */
  App.invoiceRecent = function (n) { var L = S().invoices; var pri = function (t) { return t.status === '전송 실패' ? 0 : t.status === '작성됨' ? 1 : 2; }; return L.map(function (t, i) { return [t, i]; }).sort(function (a, b) { return pri(a[0]) - pri(b[0]) || a[1] - b[1]; }).slice(0, n).map(function (x) { return x[0]; }); };
  App.decDeliveries = function (cid) { return S().orders.filter(function (o) { return o.customer === cid && o.status === '배송 완료' && o.delivery.indexOf('2026.12') === 0; }).length; };
  V.accounting = function () {
    var s = S();
    var month = s.orders.filter(function (o) { return o.delivery.indexOf('2026.12') === 0 && o.status === '배송 완료'; }).reduce(function (a, o) { return a + App.amount(o); }, 0);
    var recv = App.receivableTotal('전체');
    var undone = s.orders.filter(function (o) { return o.status === '배송 완료' && !App.invoiceOfOrder(o.id); }).length + s.invoices.filter(function (t) { return t.status === '작성됨'; }).length;
    var topRecv = s.customers.filter(function (c) { return c.receivable > 0; }).sort(function (a, b) { return b.receivable - a.receivable; }).slice(0, 8);
    return '<div class="ph"><h1 class="h1">회계·결제</h1><div class="ph-actions"><button type="button" class="btn btn-outline" data-act="payment-add">입금 등록</button><button type="button" class="btn btn-solid" data-testid="page-primary" data-act="invoice-issue">세금계산서 발행</button></div></div>' +
      '<div class="stats c3" style="margin-top:32px">' +
      '<div class="stat"><div class="stat-t">이번 달 매출</div><div class="stat-v">' + App.won(month) + '</div><div class="stat-s"><span class="muted">2026.12.01 ~ 2026.12.23 배송 완료분 · 공급가액</span></div></div>' +
      '<div class="stat"><div class="stat-t">미수금</div><div class="stat-v">' + App.won(recv) + '</div><div class="stat-s">' + App.badge('warn', '거래처 ' + s.customers.filter(function (c) { return c.receivable > 0; }).length + '곳') + '<span class="muted">입금 대기</span></div></div>' +
      '<div class="stat"><div class="stat-t">미발행 세금계산서</div><div class="stat-v">' + undone + '건</div><div class="stat-s">' + App.badge(undone ? 'neutral' : 'ok', undone ? '발행 대기' : '모두 발행') + '<span class="muted">배송 완료 주문 기준</span></div></div></div>' +
      '<h2 class="h2" style="margin-top:56px">거래처별 미수금</h2>' +
      '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>거래처</th><th>권역</th><th>결제 조건</th><th class="r">12월 배송</th><th class="r">미수금</th><th class="r">입금</th></tr></thead><tbody>' +
      topRecv.map(function (c) { return '<tr><td><a class="tlink" href="#/customers/' + c.id + '">' + e(c.name) + '</a></td><td>' + e(App.regionName(c.region)) + '</td><td>' + e(c.terms) + '</td><td class="r">' + App.decDeliveries(c.id) + '회</td><td class="r">' + App.won(c.receivable) + '</td><td class="r btncell"><button type="button" class="btn btn-outline" data-act="payment-add" data-cust="' + c.id + '">입금 등록</button></td></tr>'; }).join('') +
      '</tbody></table></div>' +
      '<h2 class="h2" style="margin-top:56px">세금계산서</h2>' +
      '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl" data-testid="invoice-table"><thead><tr><th>번호</th><th>작성일자</th><th>거래처</th><th class="r">공급가액</th><th class="r">세액</th><th class="r">합계</th><th>상태</th></tr></thead><tbody>' +
      App.invoiceRecent(12).map(function (t) { var c = App.cust(t.customer); return '<tr class="link" data-href="#/accounting/invoices/' + t.id + '"><td><a class="rowlink" href="#/accounting/invoices/' + t.id + '">' + t.id + '</a></td><td class="tnum muted">' + t.date + '</td><td>' + e(c.name) + '</td><td class="r">' + App.won(t.supply) + '</td><td class="r">' + App.won(t.tax) + '</td><td class="r">' + App.won(t.supply + t.tax) + '</td><td>' + App.status(t.status) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' +
      '<h2 class="h2" style="margin-top:56px">최근 입금</h2>' +
      '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>입금일</th><th>거래처</th><th>방법</th><th class="r">금액</th></tr></thead><tbody>' +
      s.payments.slice(0, 6).map(function (p) { return '<tr data-id="' + p.id + '"><td class="tnum">' + p.date + (p.at ? ' ' + p.at : '') + '</td><td>' + e(App.cust(p.customer).name) + '</td><td>' + e(p.method) + '</td><td class="r">' + App.won(p.amount) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  };

  /* ── 세금계산서 상세 ─────────────── */
  var COMPANY = { bizNo: '128-86-31572', name: '온새미유통(주)', ceo: '정다온', addr: '인천 남동구 남동대로 215', type: '도소매', item: '농축수산물·식자재' };
  function invHead(t, c) {
    var st = t.status; var act;
    if (st === '작성됨') act = '<button type="button" class="btn btn-solid" data-act="invoice-publish" data-id="' + t.id + '" data-testid="invoice-publish">' + I('doc', 'ico-16') + '발행</button>';
    else if (st === '발행됨') act = '<button type="button" class="btn btn-solid" data-act="invoice-send" data-id="' + t.id + '" data-testid="invoice-send">' + I('sync', 'ico-16') + '국세청 전송</button>';
    else if (st === '전송 실패') act = '<button type="button" class="btn btn-solid" data-act="invoice-send" data-id="' + t.id + '" data-testid="invoice-send">' + I('sync', 'ico-16') + '국세청 재전송</button>';
    else act = '<button type="button" class="btn btn-outline" data-act="invoice-mail" data-id="' + t.id + '">' + I('mail', 'ico-16') + '메일 재전송</button>';
    return '<a class="back" href="#/accounting">' + I('chevLeft', 'ico-16') + '회계·결제</a>' +
      '<div style="margin-top:16px"><div class="dh-title"><h1 class="h1">세금계산서 ' + t.id + '</h1><span data-testid="invoice-status">' + App.status(st) + '</span></div>' +
      '<div class="ph" style="margin-top:8px;align-items:center"><div class="meta"><span class="mi">' + I('cal', 'ico-16') + '작성일자 ' + t.date + '</span><span class="mi">' + I('store', 'ico-16') + e(c.name) + '</span><span class="mi">' + I('receipt', 'ico-16') + '원 주문 ' + t.order + '</span><span class="mi">' + I('tag', 'ico-16') + t.receipt + ' · 외상</span></div>' +
      '<div class="ph-actions"><button type="button" class="btn btn-outline" data-act="print">' + I('print', 'ico-16') + '인쇄</button>' + act + '</div></div>' +
      (st === '전송 실패' ? '<div class="warnbox" role="alert" style="margin-top:24px" data-testid="invoice-fail">' + I('excl') + '<div><strong>국세청 전송 실패</strong> · ' + e(t.fail || '전송 응답 오류') + '. 거래처 정보를 확인한 뒤 재전송하세요.</div></div>' : '') + '</div>';
  }
  function invLines(t) {
    var o = App.order(t.order); var d = t.date.split('.');
    return o.lines.map(function (l) { var it = App.item(l.item); var sup = l.qty * l.price; return { m: d[1], d: d[2], it: it, qty: l.qty, price: l.price, sup: sup, tax: Math.round(sup * 0.1) }; });
  }
  function partyDl(p) { return '<dl class="dl"><dt>등록번호</dt><dd class="tnum">' + p.bizNo + '</dd><dt>상호</dt><dd>' + e(p.name) + '</dd><dt>대표자</dt><dd>' + e(p.ceo) + '</dd><dt>사업장 주소</dt><dd>' + e(p.addr) + '</dd><dt>업태 · 종목</dt><dd>' + e(p.type) + ' · ' + e(p.item) + '</dd></dl>'; }
  function buyer(c) { return { bizNo: c.bizNo, name: c.name, ceo: c.owner, addr: App.regionName(c.region) + ' ' + c.address, type: '음식점업', item: '한식·급식' }; }
  function linesTable(ls) {
    return '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl inv-tbl" data-testid="invoice-lines"><thead><tr><th class="hide-sm">월·일</th><th>품목</th><th class="hide-sm">규격</th><th class="r">수량</th><th class="r hide-sm">단가</th><th class="r">공급가액</th><th class="r hide-sm">세액</th></tr></thead><tbody>' +
      ls.map(function (l) { return '<tr><td class="tnum hide-sm">' + l.m + '.' + l.d + '</td><td>' + App.thumb24(l.it, '<span class="ellip">' + e(l.it.name) + '</span>') + '<span class="show-sm small muted inv-sub">' + e(l.it.spec) + ' · 단가 ' + App.won(l.price) + ' · 세액 ' + App.won(l.tax) + '</span></td><td class="muted hide-sm">' + e(l.it.spec) + '</td><td class="r">' + App.n(l.qty) + l.it.unit + '</td><td class="r hide-sm">' + App.won(l.price) + '</td><td class="r">' + App.won(l.sup) + '</td><td class="r hide-sm">' + App.won(l.tax) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function sumStats(t) {
    return '<div class="stats c3">' +
      '<div class="stat"><div class="stat-t">공급가액</div><div class="stat-v">' + App.won(t.supply) + '</div><div class="stat-s"><span class="muted">품목 공급가액 합</span></div></div>' +
      '<div class="stat"><div class="stat-t">세액</div><div class="stat-v">' + App.won(t.tax) + '</div><div class="stat-s"><span class="muted">공급가액 × 10%</span></div></div>' +
      '<div class="stat"><div class="stat-t">합계금액</div><div class="stat-v" data-testid="invoice-total">' + App.won(t.supply + t.tax) + '</div><div class="stat-s">' + App.badge('ok', '공급가액 + 세액 일치') + '<span class="muted">외상 · ' + t.receipt + '</span></div></div></div>';
  }
  function sendDl(t, c) {
    return '<dl class="dl"><dt>승인번호</dt><dd class="tnum">' + (t.approval || '발행 후 부여') + '</dd><dt>국세청 전송</dt><dd>' + (t.status === '전송 완료' ? App.badge('ok', '전송 완료') + '<span class="muted">' + t.date + ' 18:00 일괄 전송</span>' : t.status === '전송 실패' ? App.badge('warn', '전송 실패') + '<span class="muted">' + e(t.fail || '') + '</span>' : t.status === '발행됨' ? App.badge('neutral', '전송 대기') + '<span class="muted">오늘 18:00 일괄 전송</span>' : App.badge('neutral', '발행 전')) + '</dd><dt>받는 메일</dt><dd>' + e(t.email || ('order@' + c.id.toLowerCase() + '.example')) + '</dd><dt>원 주문</dt><dd><a class="tlink" href="#/orders/' + t.order + '">' + t.order + '</a></dd></dl>';
  }
  V.invoiceDetail = function (q, id) {
    var t = App.invoice(id); if (!t) return null; var c = App.cust(t.customer); App._title = '세금계산서 ' + t.id;
    var ls = invLines(t);
    return invHead(t, c) + '<div style="margin-top:32px">' + sumStats(t) + '</div>' +
      '<div class="twocol-eq" style="margin-top:48px"><div><h2 class="h2">공급자</h2><hr class="hr" style="margin-top:16px">' + partyDl(COMPANY) + '</div><div><h2 class="h2">공급받는자</h2><hr class="hr" style="margin-top:16px">' + partyDl(buyer(c)) + '</div></div>' +
      '<h2 class="h2" style="margin-top:48px">품목 ' + ls.length + '건</h2>' + linesTable(ls) +
      '<h2 class="h2" style="margin-top:48px">발행 정보</h2><hr class="hr" style="margin-top:16px">' + sendDl(t, c);
  };

  /* ── 거래처 ─────────────────────── */
  V.customers = function (q) {
    var s = S(); var kw = (q.q || '').trim(); var rg = q.region || '';
    var list = s.customers.filter(function (c) { return (!rg || c.region === rg) && (!kw || c.name.indexOf(kw) >= 0); });
    var page = +q.page || 1, per = 15; var rows = list.slice((page - 1) * per, page * per);
    return '<div class="ph"><div style="flex:1;min-width:0"><h1 class="h1">거래처</h1><div class="toolbar"><div class="search">' + I('search', 'ico-16') + '<input class="input" id="cust-search" type="search" name="q" data-testid="list-search" data-act="cust-filter" placeholder="상호 검색" value="' + e(kw) + '" aria-label="상호 검색"></div>' +
      App.sel('region', [['', '전체 권역']].concat(s.regions.map(function (r) { return [r.id, r.name]; })), rg, ' data-act="cust-filter" aria-label="권역"') + '</div></div>' +
      '<div class="ph-actions"><button type="button" class="btn btn-solid" data-testid="customer-add" data-act="customer-add">거래처 추가</button></div></div>' +
      (rows.length ? '<ul class="rows">' + rows.map(function (c) {
        var mgr = App.staffOf(c.manager);
        return '<li class="rowi" data-testid="customer-row" data-name="' + e(c.name) + '"><div class="rowi-l" style="padding:20px 0"><div><p class="rowi-t"><a class="tlink" href="#/customers/' + c.id + '">' + e(c.name) + '</a></p><p class="rowi-s">' + e(App.regionName(c.region)) + ' · 배송 요일 ' + c.days.join('·') + ' · 담당 ' + e(mgr ? mgr.name : '-') + '</p><p class="rowi-s2">' + e(c.address) + ' · ' + e(c.terms) + '</p></div></div>' +
          '<div class="rowi-r">' + (c.receivable ? App.badge('warn', '미수 ' + App.won(c.receivable)) : App.badge('ok', '미수 없음')) +
          '<div class="menu-wrap"><button type="button" class="btn btn-plain btn-icon" data-act="row-menu" data-kind="customer" data-id="' + c.id + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + e(c.name) + ' 더보기">' + I('dots') + '</button></div></div></li>';
      }).join('') + '</ul>' + App.pager(list.length, page, per, function (p) { return App.qs('/customers', { q: kw, region: rg, page: p > 1 ? p : '' }); })
        : '<div style="margin-top:40px">' + App.empty('검색 결과가 없습니다', '상호 일부만 넣어도 찾습니다.', '<a class="btn btn-outline" href="#/customers">검색어 지우기</a>') + '</div>');
  };
  V.customerDetail = function (q, id) {
    var c = App.cust(id); if (!c) return null; App._title = c.name; var mgr = App.staffOf(c.manager);
    var os = S().orders.filter(function (o) { return o.customer === c.id; }).slice(0, 8);
    return '<a class="back" href="#/customers">' + I('chevLeft', 'ico-16') + '거래처</a>' +
      '<div style="margin-top:16px"><div class="dh-title"><h1 class="h1">' + e(c.name) + '</h1>' + (c.receivable ? App.badge('warn', '미수 ' + App.won(c.receivable)) : App.badge('ok', '미수 없음')) + '</div>' +
      '<div class="ph" style="margin-top:8px;align-items:center"><div class="meta"><span class="mi">' + I('pin', 'ico-16') + e(App.regionName(c.region)) + '</span><span class="mi">' + I('cal', 'ico-16') + '배송 요일 ' + c.days.join('·') + '</span><span class="mi">' + I('user', 'ico-16') + '담당 ' + e(mgr ? mgr.name : '-') + '</span></div>' +
      '<div class="ph-actions"><button type="button" class="btn btn-outline" data-act="customer-edit" data-id="' + c.id + '">수정</button><button type="button" class="btn btn-solid" data-act="order-add" data-cust="' + c.id + '">주문 등록</button></div></div></div>' +
      '<h2 class="h2" style="margin-top:48px">요약</h2><hr class="hr" style="margin-top:16px"><dl class="dl"><dt>사업자등록번호</dt><dd class="tnum">' + c.bizNo + '</dd><dt>대표자</dt><dd>' + e(c.owner) + '</dd><dt>주소</dt><dd>' + e(App.regionName(c.region) + ' ' + c.address) + '</dd><dt>연락처</dt><dd class="tnum">' + c.phone + '</dd><dt>결제 조건</dt><dd>' + e(c.terms) + '</dd><dt>미수금</dt><dd>' + App.won(c.receivable) + (c.carry ? ' · 11월 이월 ' + App.won(c.carry) + ' 포함' : '') + ' · 최근 입금 ' + c.lastPay + '</dd></dl>' +
      '<h2 class="h2" style="margin-top:48px">최근 주문</h2>' +
      (os.length ? '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>주문번호</th><th>주문일</th><th>품목</th><th>배송일</th><th>상태</th><th class="r">금액</th></tr></thead><tbody>' + os.map(function (o) { var it0 = App.item(o.lines[0].item); return '<tr class="link" data-href="#/orders/' + o.id + '"><td><a class="rowlink" href="#/orders/' + o.id + '">' + o.id + '</a></td><td class="tnum muted">' + o.date + '</td><td>' + e(it0.name + ' ' + it0.spec) + (o.lines.length > 1 ? ' 외 ' + (o.lines.length - 1) + '개' : '') + (o.kind !== '정식' ? ' ' + App.plainBadge(o.kind) : '') + '</td><td class="tnum">' + o.delivery + '</td><td>' + App.status(o.status) + (o.doneAt && o.status === '배송 완료' ? ' <span class="muted tnum small">' + o.doneAt + '</span>' : '') + '</td><td class="r">' + App.won(App.amount(o)) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="text" style="margin-top:16px">아직 주문이 없습니다. [주문 등록]으로 첫 주문을 넣을 수 있습니다.</p>');
  };

  /* ── 인사 ─────────────────────────── */
  V.staff = function () {
    var s = S(); var depts = ['배송팀', '발주팀', '영업팀', '회계·관리'];
    return '<div class="ph"><h1 class="h1">인사</h1><div class="ph-actions"><button type="button" class="btn btn-solid" data-testid="page-primary" data-act="staff-add">직원 추가</button></div></div>' +
      '<p class="text" style="margin-top:8px">전체 ' + s.staff.length + '명 · 인천 본사 ' + s.staff.filter(function (x) { return x.branch === '인천'; }).length + '명 · 경상 지사 ' + s.staff.filter(function (x) { return x.branch === '경상'; }).length + '명</p>' +
      depts.map(function (d, di) {
        var list = s.staff.filter(function (x) { return x.dept === d; });
        return '<h2 class="h2" style="margin-top:' + (di ? 48 : 40) + 'px">' + d + ' · ' + list.length + '명</h2><div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>이름</th><th>직무</th><th>지점</th><th>입사일</th><th>연락처</th>' + (d === '배송팀' ? '<th>배정 차량</th>' : '') + '<th class="r"><span class="sr-only">더보기</span></th></tr></thead><tbody>' +
          list.map(function (x) { var v = x.vehicle ? App.veh(x.vehicle) : null; return '<tr data-testid="staff-row" data-id="' + x.id + '"><td>' + e(x.name) + '</td><td>' + e(x.role) + '</td><td>' + (x.branch === '경상' ? '경상 지사' : '인천 본사') + '</td><td class="tnum muted">' + x.joined + '</td><td class="tnum">' + x.phone + '</td>' + (d === '배송팀' ? '<td>' + (v ? '<a class="tlink" href="#/vehicles/' + v.id + '">' + e(v.plate) + '</a>' : '<span class="muted">미배정</span>') + '</td>' : '') + '<td class="r btncell"><div class="menu-wrap" style="display:inline-block"><button type="button" class="btn btn-plain btn-icon" data-act="row-menu" data-kind="staff" data-id="' + x.id + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + e(x.name) + ' 더보기">' + I('dots') + '</button></div></td></tr>'; }).join('') +
          '</tbody></table></div>';
      }).join('');
  };

  /* ── 차량 ─────────────────────────── */
  V.vehicles = function () {
    var s = S(); var hi = s.vehicles.filter(function (v) { return v.type === '하이탑'; }).length;
    return '<div class="ph"><h1 class="h1">차량</h1><div class="ph-actions"><button type="button" class="btn btn-solid" data-testid="page-primary" data-act="vehicle-add">차량 추가</button></div></div>' +
      '<dl class="dl" style="margin-top:32px"><dt>전체</dt><dd>' + s.vehicles.length + '대 · 하이탑 ' + hi + '대 · 정탑 ' + (s.vehicles.length - hi) + '대</dd><dt>기본 적재 한도</dt><dd>' + App.won(s.settings.loadLimit) + ' (금액 기준) <a class="tlink" href="#/settings">설정에서 바꾸기</a></dd><dt>차종별 조정</dt><dd>' + (s.settings.typeAdjust ? App.badge('ok', '켜짐') + '<span class="muted">하이탑 +' + App.won(s.settings.hiTopExtra) + '</span>' : App.badge('neutral', '꺼짐') + '<span class="muted">배차 화면에서 사람이 옮겨 맞춤</span>') + '</dd><dt>담당 권역</dt><dd>' + s.regions.filter(function (r) { return s.vehicles.some(function (v) { return v.region === r.id; }); }).length + '개 권역 · 인천 본사 ' + s.vehicles.filter(function (v) { return (App.region(v.region) || {}).branch !== '경상'; }).length + '대 · 경상 지사 ' + s.vehicles.filter(function (v) { return (App.region(v.region) || {}).branch === '경상'; }).length + '대</dd></dl>' +
      '<h2 class="h2" style="margin-top:48px">차량 목록</h2><div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>차량번호</th><th>차종</th><th>담당 권역</th><th>기사</th><th class="r">적재 한도</th><th class="r">이번 주 운행</th><th class="r"><span class="sr-only">더보기</span></th></tr></thead><tbody>' +
      s.vehicles.map(function (v) { var dr = App.staffOf(v.driver); return '<tr class="link" data-href="#/vehicles/' + v.id + '" data-testid="vehicle-row"><td><a class="rowlink" href="#/vehicles/' + v.id + '">' + e(v.plate) + '</a></td><td>' + App.plainBadge(v.type) + '</td><td>' + e(App.regionName(v.region)) + '</td><td>' + e(dr ? dr.name : '미배정') + '</td><td class="r">' + App.won(App.limitOf(v)) + '</td><td class="r">' + App.runsOf(v.id).filter(function (r) { return r.date >= App.WEEK_START; }).length + '회</td><td class="r btncell"><div class="menu-wrap" style="display:inline-block"><button type="button" class="btn btn-plain btn-icon" data-act="row-menu" data-kind="vehicle" data-id="' + v.id + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + e(v.plate) + ' 더보기">' + I('dots') + '</button></div></td></tr>'; }).join('') +
      '</tbody></table></div>';
  };
  V.vehicleDetail = function (q, id) {
    var v = App.veh(id); if (!v) return null; var dr = App.staffOf(v.driver); App._title = v.plate;
    var d = S().dispatch; var stops = d && d.routes && d.routes[v.id] ? d.routes[v.id] : [];
    var amt = stops.reduce(function (a, oid) { return a + App.amount(App.order(oid)); }, 0);
    var all = App.runsOf(v.id); var runs = all.filter(function (r) { return r.date >= App.WEEK_START; }); var lw = App.runOn(v.id, '2026.12.17');
    return '<a class="back" href="#/vehicles">' + I('chevLeft', 'ico-16') + '차량</a>' +
      '<div style="margin-top:16px"><div class="dh-title"><h1 class="h1">' + e(v.plate) + '</h1>' + App.plainBadge(v.type) + '</div>' +
      '<div class="ph" style="margin-top:8px;align-items:center"><div class="meta"><span class="mi">' + I('pin', 'ico-16') + e(App.regionName(v.region)) + ' 권역</span><span class="mi">' + I('user', 'ico-16') + '기사 ' + e(dr ? dr.name : '미배정') + '</span><span class="mi">' + I('money', 'ico-16') + '적재 한도 ' + App.won(App.limitOf(v)) + '</span></div>' +
      '<div class="ph-actions"><button type="button" class="btn btn-outline" data-act="vehicle-edit" data-id="' + v.id + '">수정</button><a class="btn btn-solid" href="#/dispatch">배차 코스 보기</a></div></div></div>' +
      '<h2 class="h2" style="margin-top:48px">내일 배차 · 2026.12.24 (목)</h2><hr class="hr" style="margin-top:16px"><dl class="dl"><dt>정차</dt><dd>' + (stops.length ? stops.length + '곳' : '자동 배차 전') + '</dd><dt>적재 금액</dt><dd>' + (stops.length ? App.won(amt) + ' / ' + App.won(App.limitOf(v)) : '-') + '</dd><dt>배차 상태</dt><dd>' + (d && d.state === 'confirmed' ? App.badge('ok', '배차 확정') : App.badge('neutral', stops.length ? '확정 전' : '배차 전')) + '</dd><dt>지난주 같은 요일</dt><dd data-testid="vehicle-last-week">2026.12.17 (목) · ' + (lw ? '정차 ' + lw.stops + '곳 · ' + App.won(lw.amt) : '운행 없음') + '</dd></dl>' +
      '<h2 class="h2" style="margin-top:48px">이번 주 운행 · 2026.12.21 (월) ~ 2026.12.23 (수) · ' + runs.length + '회</h2><div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>운행일</th><th>배송 시간</th><th class="r">정차</th><th class="r">적재 금액</th></tr></thead><tbody>' +
      runs.map(function (r) { return '<tr><td class="tnum">' + App.dated(r.date) + '</td><td class="tnum">' + (r.t1 ? '첫 정차 ' + r.t1 + ' ~ 마지막 ' + r.t2 : '-') + '</td><td class="r">' + r.stops + '곳</td><td class="r">' + App.won(r.amt) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  };

  /* ── 설정 ─────────────────────────── */
  V.settings = function () {
    var st = S().settings;
    function sec(t, d, body) { return '<section class="fsec"><div><h2 class="h2">' + t + '</h2><p class="text">' + d + '</p></div><div class="fstack">' + body + '</div></section><hr class="hr soft" style="margin:40px 0">'; }
    return '<form data-form="settings" novalidate><h1 class="h1">설정</h1><hr class="hr" style="margin:24px 0 40px">' +
      sec('회사 정보', '세금계산서 공급자 칸과 주문서 머리에 들어갑니다.', '<input class="input" name="company" aria-label="상호" value="' + e(st.company) + '"><input class="input tnum" name="bizNo" aria-label="사업자등록번호" value="' + e(st.bizNo) + '">') +
      sec('대표 메일', '매입처·거래처가 받는 메일의 보내는 주소입니다.', '<input class="input" type="email" name="email" aria-label="대표 메일" value="' + e(st.email) + '">' + App.check('showEmail', '주문서에 대표 메일 표시', st.showEmail)) +
      sec('지점·창고', '인천 본사와 경상 지사 창고 주소입니다. 재고는 창고별로 따로 셉니다.', '<label class="label" for="f-addrI">인천 본사</label><input class="input" id="f-addrI" name="addrIncheon" value="' + e(st.addrIncheon) + '"><label class="label" for="f-addrG">경상 지사</label><input class="input" id="f-addrG" name="addrGyeongsang" value="' + e(st.addrGyeongsang) + '">') +
      sec('배차 기준', '부피가 아니라 금액으로 싣는 양을 정합니다. 바꾸면 다음 자동 배차부터 반영됩니다.', '<label class="label" for="f-limit">1대당 적재 한도(원)</label><input class="input tnum" id="f-limit" name="loadLimit" inputmode="numeric" value="' + st.loadLimit + '"><p class="field-err" data-err="loadLimit"></p>' + App.check('typeAdjust', '차종별 조정 — 하이탑 한도를 더 높게', st.typeAdjust) + '<label class="label" for="f-hi">하이탑 추가 한도(원)</label><input class="input tnum" id="f-hi" name="hiTopExtra" inputmode="numeric" value="' + st.hiTopExtra + '">') +
      sec('발주 기준', '안전재고 = 하루 평균 출고 × 안전일수. 유통기한이 짧은 품목은 적게 쌓습니다.', '<div class="f3"><div><label class="label" for="f-s1">짧음</label><input class="input tnum" id="f-s1" name="sdShort" inputmode="numeric" value="' + st.sdShort + '"></div><div><label class="label" for="f-s2">보통</label><input class="input tnum" id="f-s2" name="sdMid" inputmode="numeric" value="' + st.sdMid + '"></div><div><label class="label" for="f-s3">김</label><input class="input tnum" id="f-s3" name="sdLong" inputmode="numeric" value="' + st.sdLong + '"></div></div><p class="field-err" data-err="sd"></p>') +
      sec('알림', '안전재고 아래로 내려간 품목을 아침에 모아 알려 줍니다.', App.check('alertOn', '재고 부족 알림 받기', st.alertOn) + App.sel('alertTime', [['06:00', '매일 06:00'], ['07:00', '매일 07:00'], ['08:00', '매일 08:00']], st.alertTime, ' aria-label="알림 시각"')) +
      '<div class="factions"><button type="button" class="btn btn-plain" data-act="settings-revert">되돌리기</button><button type="submit" class="btn btn-solid" data-testid="settings-save">저장</button></div></form>';
  };

  /* ── 데이터 연동 ─────────────────────── */
  V.integration = function () {
    var g = S().integration; var s = S();
    var rows = [['거래처', 180, s.customers.length], ['품목', 612, s.items.length], ['매입처', 52, s.suppliers.length], ['차량', 14, s.vehicles.length], ['직원', 46, s.staff.length], ['주문(최근 1년)', 41286, 41286], ['미수금 잔액(원)', 0, 0]];
    var recv = App.receivableTotal('전체'); rows[6][1] = recv; rows[6][2] = recv;
    return '<div class="ph"><h1 class="h1">데이터 연동</h1><div class="ph-actions"><button type="button" class="btn btn-solid" data-testid="page-primary" data-act="sync-now">' + I('sync', 'ico-16') + '지금 동기화</button></div></div>' +
      '<dl class="dl" style="margin-top:32px"><dt>연동 대상</dt><dd>기존 ERP(발주고) API · 읽기 전용</dd><dt>동기화 주기</dt><dd>매일 06:00 · 이관 기간 동안 병행</dd><dt>마지막 동기화</dt><dd class="tnum" data-testid="last-sync">' + g.lastSync + '</dd><dt>상태</dt><dd>' + App.badge('ok', g.state) + '<span class="muted">오류 0건</span></dd></dl>' +
      '<h2 class="h2" style="margin-top:48px">이관 현황</h2><div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>데이터 종류</th><th class="r">기존 ERP 건수</th><th class="r">온새미 ERP 건수</th><th>대조 결과</th></tr></thead><tbody>' +
      rows.map(function (r) { var same = r[1] === r[2]; return '<tr><td>' + r[0] + '</td><td class="r">' + App.n(r[1]) + '</td><td class="r">' + App.n(r[2]) + '</td><td>' + (same ? App.badge('ok', '일치') : App.badge('neutral', '신규 ' + App.n(r[2] - r[1]) + '건')) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
  };

  /* ── 로그인·없는 화면 ───────────────── */
  V.login = function () {
    return '<div class="auth-panel"><form class="auth-form" data-form="login" novalidate><div class="auth-logo">' + App.logo.replace('sb-team-logo', '') + '<span>온새미 ERP</span></div><h1 class="h1">온새미 ERP 로그인</h1>' +
      '<div><label class="label" for="l-email">이메일</label><input class="input" id="l-email" name="email" type="email" autocomplete="username" value="seoyeon.kim@onsaemi.example"><p class="field-err" data-err="email"></p></div>' +
      '<div><label class="label" for="l-pw">비밀번호</label><input class="input" id="l-pw" name="pw" type="password" autocomplete="current-password" value="onsaemi-demo"><p class="field-err" data-err="pw"></p></div>' +
      '<div class="row2">' + App.check('keep', '로그인 상태 유지', true) + '<button type="button" class="lnk" data-act="forgot">비밀번호 찾기</button></div><p class="text small" id="forgot-msg" hidden>비밀번호는 회계·관리팀에서 초기화해 드립니다. 내선 210으로 요청하세요.</p>' +
      '<button type="submit" class="btn btn-solid" data-testid="login-submit" style="width:100%">로그인</button>' +
      '<p class="text">계정이 없으면 관리자에게 요청하세요.</p></form><p class="auth-foot">시연용 프로토타입 · 샘플 데이터 · 온새미 ERP</p></div>';
  };
  V.notFound = function () { return '<h1 class="h1">페이지를 찾을 수 없습니다</h1><p class="text" style="margin-top:8px">주소가 바뀌었거나 지워진 화면입니다.</p><a class="btn btn-solid" style="margin-top:24px" href="#/">홈으로</a>'; };
})(window);
