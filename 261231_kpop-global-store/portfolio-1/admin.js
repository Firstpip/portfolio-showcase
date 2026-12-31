/* ondo shop 관리자 (한국어) — 고객 화면과 같은 기록(OD.load)을 읽고 쓴다 */
(function () {
  'use strict';
  var S = OD.load();
  var ui = { opage: 1, ofilter: { country: 'all', pay: 'all', status: 'all' }, ppage: 1, pq: '', partist: 'all', qfilter: 'all', qpage: 1,
    draft: null, draftId: null, dirty: false, rdraft: null, rdirty: false, rerr: {}, syncing: false, xls: null };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function save() { OD.save(S); }
  var CN = { US: '미국', JP: '일본', CN: '중국', MX: '멕시코' };
  var ST = { paid: '결제 완료', ready: '출고 준비', shipped: '출고 완료', delivered: '배송 완료', cancelled: '취소', cancelReq: '취소 요청' };
  var PAY = { card: '카드', paypal: 'PayPal', paypay: 'PayPay', konbini: '편의점 결제', alipay: '支付宝(Alipay)', wechat: '微信支付(WeChat Pay)', oxxo: 'OXXO 현금' };
  var CAT = { album: '음반', merch: '굿즈', dvd: 'DVD·영상' };
  var IC = {
    ext: '<path d="M11 4h5v5M16 4l-7 7M14 11v5H4V6h5"/>', chevR: '<path d="M8 4l6 6-6 6"/>', close: '<path d="M5 5l10 10M15 5L5 15"/>', check: '<path d="M4 10.5l4 4 8-9"/>',
    sync: '<path d="M16 7a6.5 6.5 0 0 0-11.5-1.5M4 13a6.5 6.5 0 0 0 11.5 1.5"/><path d="M4 3v3h3M16 17v-3h-3"/>', alert: '<circle cx="10" cy="10" r="7.5"/><path d="M10 6v5M10 13.5v.1"/>',
    up: '<path d="M10 14V4M6 8l4-4 4 4M4 16h12"/>', down: '<path d="M10 4v10M6 10l4 4 4-4M4 16h12"/>', copy: '<rect x="7" y="7" width="9" height="9" rx="1.5"/><path d="M4 13V4h9"/>',
    trash: '<path d="M4 6h12M8 6V4h4v2M6 6l1 11h6l1-11"/>', plus: '<path d="M10 5v10M5 10h10"/>', globe: '<circle cx="10" cy="10" r="7.5"/><path d="M2.5 10h15M10 2.5c2.5 2.5 2.5 12.5 0 15M10 2.5c-2.5 2.5-2.5 12.5 0 15"/>'
  };
  function ic(n, cls, sw) { return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.6) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>'; }
  function money(minor, cur) { return OD.fmt(minor, cur, true); }
  function won(n) { return OD.won(n); }
  /* 숫자 칸: 쉼표를 빼고 읽고, 비었거나 숫자가 아니면 NaN */
  function num(v) { var t = String(v == null ? '' : v).replace(/[,\s]/g, ''); return t === '' || !/^-?\d+(\.\d+)?$/.test(t) ? NaN : +t; }
  /* 원화 칸 표시: 숫자면 천 단위 쉼표, 아니면 입력 그대로 */
  function kf(v) { var n = num(v); return isFinite(n) ? n.toLocaleString('ko-KR') : esc(v == null ? '' : v); }
  function kv(v) { var n = num(v); return isFinite(n) ? n.toLocaleString('ko-KR') : String(v == null ? '' : v); }
  /* 국가몰 가격 미리보기(한 곳): 기준가가 비었거나 0 이하면 '—' */
  function pp(krw, c) { var n = num(krw); return n > 0 ? OD.fmt(OD.priceLocal(S, n, c), c) : '—'; }
  function optKrw(d, o) { var b = num(d.krw), k = num(o.dKrw); return b + (isFinite(k) ? k : 0); }
  function route() {
    var h = location.hash || '#/dashboard', q = {}, path = h.slice(1), i = path.indexOf('?');
    if (i >= 0) { path.slice(i + 1).split('&').forEach(function (kv) { var a = kv.split('='); if (a[0]) q[a[0]] = decodeURIComponent(a[1] || ''); }); path = path.slice(0, i); }
    return { parts: path.split('/').filter(Boolean), q: q, path: path };
  }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }
  function pendingShip() { return S.orders.filter(function (o) { return o.status === 'paid' || o.status === 'ready'; }).length; }
  function weekOrders() { return S.orders.filter(function (o) { return o.date >= '2026-12-25' && o.date <= OD.TODAY && o.status !== 'cancelled'; }).length; }
  function todayOrders() { return S.orders.filter(function (o) { return o.date === OD.TODAY; }).length; }
  function qrows() {
    return OD.qooRows(S).map(function (r) { if (r.status !== 'error' && S.qoo10.fixed[r.key]) r.status = 'pending'; return r; });
  }
  function qErrors() { return qrows().filter(function (r) { return r.status === 'error'; }).length; }

  /* ---------- 틀 ---------- */
  var NAV = [
    ['판매', [['dashboard', '홈', '#/dashboard'], ['orders', '주문', '#/orders'], ['products', '상품', '#/products'], ['qoo10', 'Qoo10 재고 연동', '#/qoo10']]],
    ['배송', [['rates', '배송 요율표', '#/shipping/rates?country=US'], ['dates', '배송예정일', '#/shipping/dates']]],
    ['설정', [['currency', '통화·환율', '#/settings/currency'], ['payments', '결제수단', '#/settings/payments'], ['cancel', '주문 취소', '#/settings/cancel'], ['languages', '언어·번역', '#/settings/languages']]]
  ];
  function navKey(r) {
    var p = r.parts;
    if (p[0] === 'shipping') return p[1] === 'dates' ? 'dates' : 'rates';
    if (p[0] === 'settings') return p[1];
    return p[0] || 'dashboard';
  }
  function acct() {
    if (!S.admin || !S.admin.signedIn) return '<a class="ah-link ah-acct-btn" href="#/login">로그인</a>';
    return '<div class="ah-acct"><button class="ah-link ah-acct-btn" data-act="acct" aria-haspopup="menu" aria-expanded="' + !!ui.acct + '" data-role="admin-account"><span class="hide-m">운영팀&nbsp;</span>서지안<svg class="caret" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 10l5 5 5-5z" fill="currentColor"/></svg></button>' +
      (ui.acct ? '<div class="menu" role="menu" style="right:0"><div class="menu-who">운영팀 서지안<br><span>ops@ondo.example · 관리자 권한</span></div><button role="menuitem" data-act="alogout" data-action="admin-logout">로그아웃</button></div>' : '') + '</div>';
  }
  function pageLogin() {
    return '<div class="login-a"><a class="logo" href="#/login"><b>ondo</b>shop</a><h1 class="t-display" data-role="page-title">관리자 로그인</h1><p class="t-meta">샘플 계정이 미리 채워져 있습니다.</p>' +
      '<label class="field"><span class="lab">이메일</span><input class="input" type="email" data-login="id" value="ops@ondo.example" autocomplete="username"></label>' +
      '<label class="field"><span class="lab">비밀번호</span><input class="input" type="password" data-login="pw" value="sample-only" autocomplete="current-password"></label>' +
      '<p class="err-msg" data-error-for="login" hidden>이메일과 비밀번호를 입력하세요.</p>' +
      '<button class="btn btn-primary btn-block" data-act="alogin" data-action="admin-login">로그인</button>' +
      '<p class="t-meta" style="margin-top:24px">ondo shop 관리자 · 시연용 프로토타입 · 샘플 데이터 · <a class="lnk" href="index.html#/home">쇼핑몰</a></p></div>';
  }
  function shell(r, body) {
    var k = navKey(r), pend = pendingShip(), qe = qErrors();
    return '<header class="ah"><div class="ah-l"><a class="logo" href="#/dashboard" aria-label="관리자 홈"><b>ondo</b>shop</a><span class="ah-tag">관리자</span></div>' +
      '<div class="ah-r"><a class="ah-link" href="index.html#/home" data-role="shop-link" aria-label="쇼핑몰 보기">' + ic('globe', 'icon-s') + '<span class="hide-m">쇼핑몰 보기</span></a>' + acct() + '</div></header>' +
      '<div class="shell"><nav class="nav" aria-label="관리자 메뉴">' + NAV.map(function (g) {
        return '<h3>' + g[0] + '</h3>' + g[1].map(function (it) {
          var extra = it[0] === 'orders' && pend ? '<span class="cnt">' + pend + '</span>' : (it[0] === 'qoo10' && qe ? '<span class="cnt err">' + qe + '</span>' : '');
          return '<a href="' + it[2] + '" data-nav="' + it[0] + '"' + (it[0] === k ? ' aria-current="page"' : '') + '><span>' + it[1] + '</span>' + extra + '</a>';
        }).join('');
      }).join('') + '</nav><div class="content"><div class="ct">' + body +
      '<footer class="ft-a"><span>ondo shop 관리자 · 시연용 프로토타입 · 샘플 데이터</span><a href="index.html#/home" data-role="footer-shop">쇼핑몰</a></footer></div></div></div>';
  }
  function ph(crumbs, title, sub, act) {
    return '<nav class="crumb" aria-label="빵부스러기">' + crumbs.map(function (c, i) { return (i ? ic('chevR', 'icon-s') : '') + (c[1] ? '<a href="' + c[1] + '">' + esc(c[0]) + '</a>' : '<span>' + esc(c[0]) + '</span>'); }).join('') + '</nav>' +
      '<div class="ph"><div><h1 class="t-display" data-role="page-title">' + esc(title) + '</h1>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>' + (act ? '<div class="ph-act">' + act + '</div>' : '') + '</div>';
  }
  function stPill(s) { return '<span class="pill-st ' + s + '">' + ST[s] + '</span>'; }
  function pager(cur, total, per, act) {
    var pages = Math.max(1, Math.ceil(total / per)), h = '<div class="pager-a"><span>' + total + '건 중 ' + ((cur - 1) * per + 1) + '–' + Math.min(total, cur * per) + '</span><div class="pgs">';
    for (var i = 1; i <= pages; i++) h += '<button class="pg-num" data-act="' + act + '" data-v="' + i + '"' + (i === cur ? ' aria-current="page"' : '') + ' aria-label="' + i + '쪽">' + i + '</button>';
    return h + '</div></div>';
  }
  function krwTotal(o) { return OD.krwOf(o); }

  function nextShip() {
    var ds = S.orders.filter(function (o) { return (o.status === 'paid' || o.status === 'ready') && o.eta.ship >= OD.TODAY; }).map(function (o) { return o.eta.ship; }).sort();
    if (!ds.length) return '출고 예정 없음';
    var n = ds.filter(function (x) { return x === ds[0]; }).length;
    return '다음 출고 ' + (ds[0] === OD.TODAY ? '오늘' : ds[0]) + ' · ' + n + '건';
  }
  /* ---------- 홈 ---------- */
  function pageDashboard() {
    var recent = OD.ordersDesc(S).slice(0, 5), qe = qErrors();
    var pre = S.products.filter(function (p) { return p.preorder; }).map(function (p) {
      var reserved = 0; S.orders.forEach(function (o) { if (o.status === 'paid' || o.status === 'ready') o.items.forEach(function (l) { if (l.pid === p.id) reserved += l.qty; }); });
      return '<tr><td><span class="th"><img src="' + p.img + '" alt=""></span></td><td>' + esc(p.name) + '<div class="muted">출고일 ' + p.preorder + '</div></td><td class="r">' + OD.totalStock(p) + '</td><td class="r">' + reserved + '</td><td class="r">0</td><td>' + (p.cancelable ? '취소 가능' : '결제 후 취소 불가') + '</td></tr>';
    }).join('');
    return ph([['홈']], '홈', OD.TODAY + ' (목) 기준 · 오늘 주문 ' + todayOrders() + '건') +
      '<div class="metrics"><a class="metric" href="#/orders"><div class="k">이번 주 주문 (12-25 ~ 12-31, 취소 제외)</div><div class="v" data-role="week-orders">' + weekOrders() + '건</div><div class="s">전체 주문 ' + S.orders.length + '건</div></a>' +
      '<a class="metric" href="#/orders?status=pending"><div class="k">출고 대기 (결제 완료 + 출고 준비)</div><div class="v"><span data-role="pending-ship-count">' + pendingShip() + '</span>건</div><div class="s">' + nextShip() + '</div></a>' +
      '<a class="metric" href="#/qoo10"><div class="k">Qoo10 연동 오류</div><div class="v">' + qe + '건</div><div class="s">마지막 동기화 ' + S.qoo10.lastSync + '</div></a></div>' +
      '<div class="cols"><section class="panel"><div class="panel-h"><h2>최근 주문</h2><a class="btn btn-sm btn-ghost" href="#/orders"><span>전체 보기</span></a></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>주문번호</th><th>고객</th><th>국가</th><th class="r">결제 금액</th><th>상태</th></tr></thead><tbody>' +
      recent.map(function (o) { return '<tr><td><a class="lnk" href="#/orders/' + o.no + '">' + o.no + '</a></td><td>' + esc(o.name) + '</td><td>' + CN[o.country] + '</td><td class="r">' + money(o.total, o.cur) + '</td><td>' + stPill(o.status) + '</td></tr>'; }).join('') +
      '</tbody></table></div></section>' +
      '<section class="panel"><h2>국가몰별 주문</h2><table class="tbl"><tbody>' + OD.COUNTRY_ORDER.map(function (c) {
        var n = S.orders.filter(function (o) { return o.country === c; }).length; return '<tr><td>' + CN[c] + '몰</td><td class="r">' + n + '건</td></tr>'; }).join('') + '</tbody></table></section></div>' +
      '<section class="panel"><h2>예약 판매 재고</h2><p class="desc">결제가 끝난 수량만 재고에서 빠집니다. 결제 대기 중 재고 예약은 10분 뒤 풀립니다.</p><div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:56px"></th><th>상품</th><th class="r">남은 재고</th><th class="r">결제 완료(미출고)</th><th class="r">결제 대기 예약</th><th>취소 설정</th></tr></thead><tbody>' + pre + '</tbody></table></div></section>';
  }

  /* ---------- 주문 ---------- */
  function filteredOrders(r) {
    var f = ui.ofilter; if (r.q.status === 'pending') f.status = 'pending';
    return OD.ordersDesc(S).filter(function (o) {
      if (f.country !== 'all' && o.country !== f.country) return false;
      if (f.pay !== 'all' && o.pay !== f.pay) return false;
      if (f.status === 'pending' && !(o.status === 'paid' || o.status === 'ready')) return false;
      if (f.status !== 'all' && f.status !== 'pending' && o.status !== f.status) return false;
      return true;
    });
  }
  function pageOrders(r) {
    var list = filteredOrders(r), per = 15, pages = Math.max(1, Math.ceil(list.length / per)); if (ui.opage > pages) ui.opage = pages;
    var f = ui.ofilter;
    var chips = [['all', '전체', S.orders.length]].concat(OD.COUNTRY_ORDER.map(function (c) { return [c, CN[c], S.orders.filter(function (o) { return o.country === c; }).length]; }));
    return ph([['판매'], ['주문']], '주문', '전체 ' + S.orders.length + '건 · 출고 대기 ' + pendingShip() + '건') +
      '<div class="toolbar"><div class="chips" role="group" aria-label="국가">' + chips.map(function (c) { return '<button class="chip" data-act="ocountry" data-v="' + c[0] + '" aria-pressed="' + (f.country === c[0]) + '"><span>' + c[1] + ' ' + c[2] + '</span></button>'; }).join('') + '</div><span class="grow"></span>' +
      '<select class="select" data-act="opay" aria-label="결제수단"><option value="all">결제수단 전체</option>' + Object.keys(PAY).map(function (k) { return '<option value="' + k + '"' + (f.pay === k ? ' selected' : '') + '>' + PAY[k] + '</option>'; }).join('') + '</select>' +
      '<select class="select" data-act="ostatus" aria-label="상태"><option value="all">상태 전체</option><option value="pending"' + (f.status === 'pending' ? ' selected' : '') + '>출고 대기</option>' + Object.keys(ST).map(function (k) { return '<option value="' + k + '"' + (f.status === k ? ' selected' : '') + '>' + ST[k] + '</option>'; }).join('') + '</select></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>주문번호</th><th>주문일시</th><th>고객</th><th>국가</th><th>상품</th><th>결제수단</th><th class="r">결제 금액</th><th class="r">원화 환산</th><th>상태</th></tr></thead><tbody>' +
      (list.length ? list.slice((ui.opage - 1) * per, ui.opage * per).map(function (o) {
        var p = OD.product(S, o.items[0].pid), more = o.items.length - 1;
        return '<tr class="clickable" data-role="order-row"><td data-col="order-no"><a class="lnk" href="#/orders/' + o.no + '">' + o.no + '</a></td><td class="num">' + o.date + ' ' + o.time + '</td><td>' + esc(o.name) + '</td><td>' + CN[o.country] + (o.shipType === 'kr-forwarding' ? '<div class="muted">배송대행지</div>' : '') + '</td>' +
          '<td>' + esc(p.name) + (more ? ' 외 ' + more + '건' : '') + '</td><td>' + PAY[o.pay] + '</td><td class="r">' + money(o.total, o.cur) + '</td><td class="r">' + won(krwTotal(o)) + '</td><td>' + stPill(o.status) + '</td></tr>';
      }).join('') : '<tr><td colspan="9" class="c muted" style="height:96px">조건에 맞는 주문이 없습니다. <button class="btn btn-sm btn-ghost" data-act="oreset"><span>필터 지우기</span></button></td></tr>') +
      '</tbody></table></div>' + (list.length ? pager(ui.opage, list.length, per, 'opage') : '');
  }
  function cancelText(o) {
    return { 'null': '고객 취소 요청 가능', done: o.status === 'cancelReq' ? '고객 취소 요청 접수' : '취소됨', shipped: '취소 불가 (출고됨)', shop: '취소 불가 (몰 전체 결제 후 취소 꺼짐)', preorder: '취소 불가 (예약 상품 포함)', item: '취소 불가 (결제 후 취소 불가 상품 포함)' }[String(OD.cancelBlock(S, o))];
  }
  function pageOrder(r) {
    var o = S.orders.filter(function (x) { return x.no === r.parts[1]; })[0];
    if (!o) return ph([['판매'], ['주문', '#/orders']], '주문을 찾을 수 없음') + '<a class="btn btn-ghost" href="#/orders">주문 목록</a>';
    var next = { paid: ['ready', '출고 준비로 변경'], ready: ['shipped', '출고 완료 처리'], cancelReq: ['cancelled', '취소 승인'] }[o.status];
    var fwd = o.shipType === 'kr-forwarding';
    return ph([['판매'], ['주문', '#/orders'], [o.no]], '주문 ' + o.no, o.date + ' ' + o.time + ' · ' + esc(o.name) + ' · ' + CN[o.country] + '몰',
      next ? '<button class="btn btn-primary" data-act="ostep" data-v="' + o.no + '" data-to="' + next[0] + '">' + next[1] + '</button>' : '') +
      '<div class="keynums"><div><div class="k">결제 금액</div><div class="v">' + money(o.total, o.cur) + '</div><div class="s">원화 환산 ' + won(krwTotal(o)) + ' (주문 시 환율 ' + o.fx.toLocaleString('ko-KR') + '원)</div></div>' +
      '<div><div class="k">배송비</div><div class="v" data-role="shipping-fee">' + money(o.ship, o.cur) + '</div><div class="s">' + (fwd ? '한국 국내 배송(무게 무관)' : (o.grams + ' g → ' + (o.band / 10).toFixed(1) + ' kg 구간')) + ' · ' + won(o.shipKrw) + '</div></div>' +
      '<div><div class="k">상태</div><div class="v">' + ST[o.status] + '</div><div class="s">' + cancelText(o) + '</div></div></div>' +
      '<div class="cols"><div><section class="panel"><h2>상품</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:56px"></th><th>상품</th><th>옵션</th><th class="r">단가</th><th class="r">수량</th><th class="r">무게</th><th class="r">금액</th></tr></thead><tbody>' +
      o.items.map(function (l) { var p = OD.product(S, l.pid), op = p && OD.option(p, l.opt);
        return '<tr><td><span class="th"><img src="' + (p ? p.img : '') + '" alt=""></span></td><td>' + esc(p ? p.name : l.pid) + '</td><td>' + esc(op ? op.name : l.opt) + '</td><td class="r">' + money(l.unit, o.cur) + '</td><td class="r">' + l.qty + '</td><td class="r">' + l.grams + ' g</td><td class="r">' + money(l.amount, o.cur) + '</td></tr>'; }).join('') +
      '<tr><td></td><td colspan="4">상품 합계</td><td class="r">' + o.grams + ' g</td><td class="r">' + money(o.sub, o.cur) + '</td></tr>' +
      '<tr><td></td><td colspan="5">' + (fwd ? '한국 국내 배송비' : '국제 배송비 (' + (o.band / 10).toFixed(1) + ' kg 구간)') + '</td><td class="r">' + money(o.ship, o.cur) + '</td></tr>' +
      '<tr><td></td><td colspan="5"><b>결제 금액</b></td><td class="r"><b>' + money(o.total, o.cur) + '</b></td></tr></tbody></table></div></section>' +
      '<section class="panel"><h2>배송</h2><dl class="kv"><dt>배송 방식</dt><dd>' + (fwd ? '한국 배송대행지 (중국몰)' : '국제 배송 · ' + CN[o.country]) + '</dd><dt>' + (fwd ? '대행지 주소' : '주소') + '</dt><dd' + (fwd ? ' lang="ko" data-role="kr-address"' : '') + '>' + esc(o.address) + '</dd>' +
      (fwd ? '<dt>사서함 번호</dt><dd data-role="po-box">' + esc(o.poBox) + '</dd>' : '') +
      '<dt>출고 예정</dt><dd>' + o.eta.ship + '</dd><dt>도착 예정</dt><dd>' + o.eta.from + ' ~ ' + o.eta.to + '</dd></dl></section></div>' +
      '<div><section class="panel"><h2>고객</h2><dl class="kv"><dt>이름</dt><dd>' + esc(o.name) + '</dd><dt>이메일</dt><dd>' + esc(OD.CUSTOMERS[o.cust].email) + '</dd><dt>국가몰</dt><dd>' + CN[o.country] + ' · ' + o.cur + '</dd></dl></section>' +
      '<section class="panel"><h2>결제</h2><dl class="kv"><dt>결제수단</dt><dd>' + PAY[o.pay] + '</dd><dt>결제 시각</dt><dd>' + o.date + ' ' + o.time + '</dd><dt>상태</dt><dd>' + stPill(o.status) + '</dd>' + (o.cancelledAt ? '<dt>취소 시각</dt><dd>' + o.cancelledAt + '</dd>' : '') + '</dl></section></div></div>';
  }

  /* ---------- 상품 목록 ---------- */
  function pageProducts() {
    var list = S.products.filter(function (p) { return (ui.partist === 'all' || p.artist === ui.partist) && (!ui.pq || p.name.toLowerCase().indexOf(ui.pq.toLowerCase()) >= 0); });
    var per = 10, pages = Math.max(1, Math.ceil(list.length / per)); if (ui.ppage > pages) ui.ppage = pages;
    return ph([['판매'], ['상품']], '상품', '전체 ' + S.products.length + '개 · 4개 국가몰 공통 등록', '<a class="btn btn-primary" href="#/products/new">' + ic('plus', 'icon-s') + '상품 등록</a>') +
      '<div class="toolbar"><input class="input" type="search" data-act="pq" value="' + esc(ui.pq) + '" placeholder="상품명 검색" aria-label="상품명 검색" style="width:280px">' +
      '<select class="select" data-act="partist" aria-label="아티스트"><option value="all">아티스트 전체</option>' + OD.ARTISTS.map(function (a) { return '<option value="' + a.id + '"' + (ui.partist === a.id ? ' selected' : '') + '>' + a.name + '</option>'; }).join('') + '</select></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:56px"></th><th>상품명</th><th>아티스트</th><th>분류</th><th class="r">기준가</th><th class="r">옵션</th><th class="r">총 재고</th><th class="r">무게</th><th>Qoo10</th><th>판매 상태</th></tr></thead><tbody>' +
      (list.length ? list.slice((ui.ppage - 1) * per, ui.ppage * per).map(function (p) {
        var st = OD.totalStock(p) === 0 ? '<span class="pill-st off">품절</span>' : (p.preorder ? '<span class="pill-st paid">예약 판매</span>' : '<span class="pill-st ok">판매 중</span>');
        return '<tr class="clickable" data-role="product-row"><td><span class="th">' + (p.img ? '<img src="' + p.img + '" alt="">' : '') + '</span></td><td><a class="lnk" href="#/products/' + p.id + '">' + esc(p.name) + '</a></td><td>' + OD.artist(p.artist).name + '</td><td>' + CAT[p.cat] + '</td>' +
          '<td class="r">' + won(p.krw) + '</td><td class="r">' + p.options.length + '</td><td class="r">' + OD.totalStock(p) + '</td><td class="r">' + OD.weightRange(p) + '</td><td>' + (p.qoo10 ? (p.options.some(function (o) { return !o.qcode; }) ? '<span class="pill-st error">오류</span>' : '<span class="pill-st ok">연동</span>') : '<span class="pill-st off">미연동</span>') + '</td><td>' + st + '</td></tr>';
      }).join('') : '<tr><td colspan="10" class="c muted" style="height:96px">검색 결과가 없습니다.</td></tr>') + '</tbody></table></div>' + (list.length ? pager(ui.ppage, list.length, per, 'ppage') : '');
  }

  /* ---------- 상품 등록·수정 (다안 a·b·c) ---------- */
  function newProduct() {
    var n = 1; S.products.forEach(function (p) { var k = +p.id.slice(1); if (k >= n) n = k + 1; });
    return { id: 'p' + String(n).padStart(2, '0'), artist: 'lumia', name: '', cat: 'merch', line: 'Official Goods', krw: 0, baseG: 0, img: '', options: [{ key: 'single', name: '기본', dKrw: 0, addG: 0, stock: 0, units: 1, qcode: '' }],
      limit: 10, preorder: null, cancelable: true, qoo10: false, sub: { ja: '', 'zh-CN': '', es: '' }, noShip: [], malls: ['US', 'JP', 'CN', 'MX'], desc: '', isNew: true };
  }
  function draftFor(id) {
    if (ui.draftId !== id || !ui.draft) {
      var p = id === 'new' ? newProduct() : OD.product(S, id);
      ui.draft = p ? JSON.parse(JSON.stringify(p)) : null; ui.draftId = id; ui.dirty = false; ui.xls = null;
    }
    return ui.draft;
  }
  function previewRow(d, label, krw, withRole) {
    return '<tr><td>' + esc(label) + '</td><td class="r">' + won(krw) + '</td>' + ['USD', 'JPY', 'CNY', 'MXN'].map(function (c) {
      return '<td class="r"' + (withRole ? ' data-price-preview="' + c + '"' : '') + '>' + pp(krw, c) + '</td>'; }).join('') + '</tr>';
  }
  function priceTable(d) {
    var rows = [previewRow(d, '기준가', num(d.krw), true)], seen = {}; seen[num(d.krw)] = 1;
    d.options.forEach(function (o) { var k = optKrw(d, o); if (!seen[k]) { seen[k] = 1; rows.push(previewRow(d, o.name, k, false)); } });
    return '<div class="tbl-wrap" data-role="price-preview"><table class="tbl prev-tbl"><thead><tr><th>가격</th><th class="r">원화</th><th class="r">미국 USD</th><th class="r">일본 JPY</th><th class="r">중국 CNY</th><th class="r">멕시코 MXN</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' +
      '<p class="hint">환율 USD ' + S.settings.fx.USD.toLocaleString() + ' · JPY ' + S.settings.fx.JPY + ' · CNY ' + S.settings.fx.CNY + ' · MXN ' + S.settings.fx.MXN + '원, 여유분 ' + S.settings.margin + '%, 끝자리 규칙 적용 (<a href="#/settings/currency" style="text-decoration:underline">통화·환율</a>)</p>';
  }
  function keyNums(d) {
    var g = d.options.map(function (o) { return (+d.baseG || 0) + (+o.addG || 0); }), mn = Math.min.apply(null, g), mx = Math.max.apply(null, g);
    var stock = d.options.reduce(function (s, o) { return s + (+o.stock || 0); }, 0);
    var sold = d.options.filter(function (o) { return +o.stock === 0; }).length;
    /* 작업 화면이라 큰 숫자 칸 대신 제목 아래 한 줄 요약 */
    return '<p class="pe-sum" data-role="product-keynums">총 재고 <b>' + stock + '</b>개 · 옵션 ' + d.options.length + '개' + (sold ? ' · <span class="pill-st error">품절 ' + sold + '개</span>' : '') + ' · 무게 ' + (mn === mx ? mn + ' g' : mn + '–' + mx + ' g') + '</p>';
  }
  function fBasic(d) {
    return '<div class="form-grid"><label class="field" style="grid-column:1/3"><span class="lab">상품명 (영문 원제, 모든 국가몰 공통)</span><input class="input" data-df="name" value="' + esc(d.name) + '" placeholder="예: 2nd Mini Album [Afterglow]"></label>' +
      '<label class="field"><span class="lab">아티스트</span><select class="select" data-df="artist">' + OD.ARTISTS.map(function (a) { return '<option value="' + a.id + '"' + (d.artist === a.id ? ' selected' : '') + '>' + a.name + '</option>'; }).join('') + '</select></label>' +
      '<label class="field"><span class="lab">분류</span><select class="select" data-df="cat">' + Object.keys(CAT).map(function (k) { return '<option value="' + k + '"' + (d.cat === k ? ' selected' : '') + '>' + CAT[k] + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="panel-h" style="margin:8px 0 8px"><span class="t-label">언어별 부제</span><button class="btn btn-sm btn-ghost" data-act="autotr"><span>' + ic('globe', 'icon-s') + '자동 번역 초안</span></button></div>' +
      '<div class="form-grid" style="grid-template-columns:1fr 1fr 1fr">' + [['ja', '일본어'], ['zh-CN', '중국어(간체)'], ['es', '스페인어']].map(function (l) {
        return '<label class="field"><span class="lab">' + l[1] + '</span><input class="input" data-df="sub.' + l[0] + '" value="' + esc(d.sub[l[0]] || '') + '"></label>'; }).join('') + '</div>';
  }
  function fPrice(d) {
    return '<div class="form-grid"><label class="field"><span class="lab">기준가 (원화, 세금 포함)</span><span class="input-unit"><input class="input krw-in" inputmode="numeric" data-df="krw" value="' + kf(d.krw) + '"><span class="u">원</span></span></label>' +
      '<label class="field"><span class="lab">구매 한도 (주문당)</span><span class="input-unit"><input class="input" inputmode="numeric" data-df="limit" value="' + d.limit + '"><span class="u">개</span></span></label></div>' +
      '<div data-role="price-box">' + priceTable(d) + '</div>';
  }
  function fOptions(d) {
    return '<div class="toolbar"><button class="btn btn-sm btn-ghost" data-act="bulk"><span>' + ic('plus', 'icon-s') + '옵션 일괄 등록</span></button>' +
      '<button class="btn btn-sm btn-ghost" data-act="xls"><span>' + ic('up', 'icon-s') + '엑셀 업로드</span></button>' +
      '<button class="btn btn-sm btn-ghost" data-act="copyopt"><span>' + ic('copy', 'icon-s') + '다른 상품에서 복사</span></button><span class="grow"></span><span class="t-meta">옵션 무게 = 상품 무게 + 추가 무게</span></div>' +
      '<div class="tbl-wrap opt-wrap"><table class="tbl opt-tbl" data-role="option-table"><thead><tr><th>옵션명</th><th class="r">재고</th><th class="r">가격 차이</th><th class="r">추가 무게</th><th>Qoo10 코드</th><th class="r">USD</th><th class="r">JPY</th><th class="r">CNY</th><th class="r">MXN</th><th><span class="sr">삭제</span></th></tr></thead><tbody>' +
      d.options.map(function (o, i) {
        var k = optKrw(d, o);
        return '<tr data-role="option-row"' + (o.isNew ? ' class="new-row"' : '') + '><td data-l="옵션명"><input class="input" data-of="' + i + '.name" value="' + esc(o.name) + '" aria-label="옵션명"></td>' +
          '<td class="r" data-l="재고"><input class="input in-stock krw-in' + (num(o.stock) === 0 ? ' zero' : '') + '" inputmode="numeric" data-of="' + i + '.stock" value="' + kf(o.stock) + '" aria-label="' + esc(o.name) + ' 재고" data-stock="' + esc(o.key) + '"></td>' +
          '<td class="r" data-l="가격 차이"><span class="input-unit"><input class="input in-krw krw-in" inputmode="numeric" data-of="' + i + '.dKrw" value="' + kf(o.dKrw || 0) + '" aria-label="가격 차이"><span class="u">원</span></span></td>' +
          '<td class="r" data-l="추가 무게"><span class="input-unit"><input class="input in-g" data-of="' + i + '.addG" value="' + (o.addG || 0) + '" aria-label="추가 무게"><span class="u">g</span></span></td>' +
          '<td data-l="Qoo10 코드"><input class="input in-code' + (d.qoo10 && !o.qcode ? ' err' : '') + '" data-of="' + i + '.qcode" value="' + esc(o.qcode) + '" placeholder="' + (d.qoo10 ? '코드 없음' : '미연동') + '" aria-label="Qoo10 옵션 코드"></td>' +
          ['USD', 'JPY', 'CNY', 'MXN'].map(function (c) { return '<td class="r pr" data-l="' + c + '">' + pp(k, c) + '</td>'; }).join('') +
          '<td class="del"><button class="icon-btn" data-act="delopt" data-v="' + i + '" aria-label="' + esc(o.name) + ' 삭제">' + ic('trash', 'icon-s') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function fShip(d) {
    return '<div class="form-grid"><label class="field"><span class="lab">상품 무게 (포장 포함)</span><span class="input-unit"><input class="input" inputmode="numeric" data-df="baseG" value="' + d.baseG + '"><span class="u">g</span></span></label>' +
      '<div class="field"><span class="lab">배송 불가 국가</span><div class="chips">' + ['US', 'JP', 'MX'].map(function (c) { return '<label class="check"><span class="cbox"><input type="checkbox" data-noship="' + c + '"' + (d.noShip.indexOf(c) >= 0 ? ' checked' : '') + '><i></i></span>' + CN[c] + '</label>'; }).join('') + '</div></div></div>' +
      '<p class="hint">옵션 무게 = 상품 무게 + 옵션 추가 무게. 장바구니는 담긴 상품 무게를 모두 더해 100g 단위로 올린 구간 요금을 씁니다.</p>';
  }
  function fSales(d) {
    return '<div class="field"><span class="lab">판매 국가몰</span>' + OD.COUNTRY_ORDER.map(function (c) { return '<label class="check" style="margin-right:16px"><span class="cbox"><input type="checkbox" data-mall="' + c + '"' + (d.malls.indexOf(c) >= 0 ? ' checked' : '') + '><i></i></span>' + CN[c] + '몰</label>'; }).join('') + '</div>' +
      '<div class="field"><span class="lab">결제 후 취소</span><label class="check" style="margin-right:16px"><span class="cbox radio"><input type="radio" name="cx" data-cancel="1"' + (d.cancelable ? ' checked' : '') + '><i></i></span>출고 전까지 허용</label>' +
      '<label class="check"><span class="cbox radio"><input type="radio" name="cx" data-cancel="0"' + (!d.cancelable ? ' checked' : '') + '><i></i></span>결제 후 취소 불가</label></div>' +
      '<label class="field"><span class="lab">예약 상품 출고일 (비우면 일반 상품)</span><input class="input" type="date" data-df="preorder" value="' + (d.preorder || '') + '" style="max-width:220px"></label>';
  }
  function fQoo(d) {
    return '<label class="switch"><span class="sw"><input type="checkbox" data-df="qoo10"' + (d.qoo10 ? ' checked' : '') + '><i></i></span>Qoo10 재고 연동</label>' +
      '<p class="hint">연동하면 옵션별 재고가 15분마다 Qoo10에 반영됩니다. 옵션 코드가 없는 행은 오류로 표시됩니다.</p>';
  }
  function saveBar(d) {
    return '<div class="savebar' + (ui.dirty ? '' : ' clean') + '" data-role="savebar"><span>' + (ui.dirty ? '저장하지 않은 변경 사항' : (d.isNew ? '새 상품' : '모든 변경 사항이 저장됨')) + '</span><div class="btns"><button class="btn btn-ghost" data-act="pdiscard"' + (ui.dirty ? '' : ' disabled') + '>취소</button><button class="btn btn-primary" data-act="psave" data-action="save-product">저장</button></div></div>';
  }
  function pageProduct(r) {
    var id = r.parts[1], d = draftFor(id);
    if (!d) return ph([['판매'], ['상품', '#/products']], '상품을 찾을 수 없음');
    var title = d.isNew ? '상품 등록' : '상품 수정 · ' + (d.name || '');
    var head = saveBar(d) + ph([['판매'], ['상품', '#/products'], [d.isNew ? '새 상품' : (OD.product(S, d.id) || d).name]], title, d.isNew ? '한 번 등록하면 4개 국가몰에 환율 가격으로 함께 올라갑니다.' : OD.artist(d.artist).name + ' · ' + CAT[d.cat] + ' · 4개 국가몰 공통');
    var subN = ['ja', 'zh-CN', 'es'].filter(function (l) { return d.sub[l]; }).length;
    return head + keyNums(d) +
      '<section class="panel"><div class="pe-head"><span class="pe-img">' + (d.img ? '<img src="' + d.img + '" alt="">' : '') + '</span><div class="form-grid pe-grid">' +
      '<label class="field"><span class="lab">상품명 (영문 원제)</span><input class="input" data-df="name" value="' + esc(d.name) + '" placeholder="예: 2nd Mini Album [Afterglow]"></label>' +
      '<label class="field"><span class="lab">기준가</span><span class="input-unit"><input class="input krw-in" inputmode="numeric" data-df="krw" value="' + kf(d.krw) + '"><span class="u">원</span></span></label>' +
      '<label class="field"><span class="lab">상품 무게</span><span class="input-unit"><input class="input" inputmode="numeric" data-df="baseG" value="' + d.baseG + '"><span class="u">g</span></span></label></div></div>' +
      '<div class="calc" data-role="price-strip">국가몰 기준가 · 미국 <b data-price-preview="USD">' + pp(d.krw, 'USD') + '</b> · 일본 <b data-price-preview="JPY">' + pp(d.krw, 'JPY') + '</b> · 중국 <b data-price-preview="CNY">' + pp(d.krw, 'CNY') + '</b> · 멕시코 <b data-price-preview="MXN">' + pp(d.krw, 'MXN') + '</b>' +
      '<span class="calc-note">환율 여유분 ' + S.settings.margin + '% · 끝자리 규칙 적용 (<a href="#/settings/currency">통화·환율</a>)</span></div></section>' +
      '<section class="panel"><h2>옵션별 재고 · 국가몰 가격</h2>' + fOptions(d) + '</section>' +
      '<section class="panel"><h2>판매 · 연동</h2><div class="split"><div>' + fSales(d) + '</div><div>' + fQoo(d) +
      '<div class="field" style="margin-top:16px"><span class="lab">구매 한도 (주문당)</span><span class="input-unit" style="display:block;max-width:200px"><input class="input" inputmode="numeric" data-df="limit" value="' + d.limit + '"><span class="u">개</span></span></div>' +
      '<div class="field"><span class="lab">배송 불가 국가</span><div class="chips">' + ['US', 'JP', 'MX'].map(function (c) { return '<label class="check" style="margin-right:12px"><span class="cbox"><input type="checkbox" data-noship="' + c + '"' + (d.noShip.indexOf(c) >= 0 ? ' checked' : '') + '><i></i></span>' + CN[c] + '</label>'; }).join('') + '</div></div></div></div></section>' +
      '<details class="panel fold"><summary><span class="t-title">언어별 부제 · 분류</span><span class="fold-sum">일본어·중국어·스페인어 부제 ' + subN + '/3 입력 · ' + OD.artist(d.artist).name + ' · ' + CAT[d.cat] + '</span><span class="fold-ic">' + ic('chevR', 'icon-s') + '</span></summary><div style="margin-top:16px">' + fBasic(d) + '</div></details>';
  }
  function markDirty() {
    if (!ui.dirty) { ui.dirty = true; var b = document.querySelector('[data-role=savebar]'); if (b) { b.classList.remove('clean'); b.querySelector('span').textContent = '저장하지 않은 변경 사항'; b.querySelector('[data-act=pdiscard]').disabled = false; } }
  }
  function refreshPreview() {
    var d = ui.draft, box = document.querySelector('[data-role=price-box]');
    if (box) box.innerHTML = priceTable(d);
    ['USD', 'JPY', 'CNY', 'MXN'].forEach(function (c) { var el = document.querySelector('[data-price-preview=' + c + ']'); if (el) el.textContent = pp(d.krw, c); });
    document.querySelectorAll('[data-role=option-row]').forEach(function (tr, i) { var o = d.options[i]; if (!o) return; var k = optKrw(d, o); tr.querySelectorAll('td.pr').forEach(function (td, j) { var c = ['USD', 'JPY', 'CNY', 'MXN'][j]; td.textContent = pp(k, c); }); var si = tr.querySelector('.in-stock'); if (si) si.classList.toggle('zero', num(o.stock) === 0); });
    var kn = document.querySelector('[data-role=product-keynums]'); if (kn) kn.outerHTML = keyNums(d);
  }
  function saveProduct() {
    var d = ui.draft;
    if (!d.name.trim()) { toast('상품명을 입력하세요.', true); var n = document.querySelector('[data-df=name]'); if (n) { n.classList.add('err'); n.focus(); } return; }
    if (!(num(d.krw) > 0)) { toast('기준가를 숫자로 입력하세요.', true); var kk = document.querySelector('[data-df=krw]'); if (kk) { kk.classList.add('err'); kk.focus(); } return; }
    d.krw = num(d.krw); d.baseG = num(d.baseG) || 0; d.limit = num(d.limit) || 10;
    d.options.forEach(function (o, i) { o.dKrw = num(o.dKrw) || 0; o.addG = num(o.addG) || 0; o.stock = Math.max(0, Math.round(num(o.stock)) || 0); if (!o.key) o.key = 'o' + Date.now().toString(36) + i; delete o.isNew; });
    var isNew = d.isNew; delete d.isNew;
    var idx = -1; S.products.forEach(function (p, i) { if (p.id === d.id) idx = i; });
    var copy = JSON.parse(JSON.stringify(d));
    if (idx >= 0) S.products[idx] = copy; else S.products.push(copy);
    if (!copy.qoo10) copy.options.forEach(function (o) { delete S.qoo10.stock[copy.id + '-' + o.key]; });
    else copy.options.forEach(function (o) { if (S.qoo10.stock[copy.id + '-' + o.key] === undefined) S.qoo10.stock[copy.id + '-' + o.key] = o.stock; });
    save(); ui.dirty = false; ui.draftId = null;
    toast('저장했습니다. 4개 국가몰 가격·재고에 반영됐습니다.');
    if (isNew) go('#/products/' + copy.id); else render();
  }

  /* ---------- 옵션 도구 모달 ---------- */
  var XLS_ROWS = [['Photobook A', 0, 240, 46], ['Photobook B', 0, 240, 31], ['Jewel', -6000, 0, 0], ['Digipack HANA', -4800, 30, 20], ['Digipack YUNA', -4800, 30, 20], ['Digipack SORA', -4800, 30, 18],
    ['Digipack RIN', -4800, 30, 20], ['Digipack JIA', -4800, 30, 20], ['Platform ver.', -7000, -100, 40], ['POCA ver.', -8000, -120, 35], ['Photobook C', 0, 240, 25], ['Photobook D', 0, 240, '열두']];
  function xlsModal() {
    var rows = ui.xls;
    modal('<div class="modal-head"><h2 class="t-title">옵션 엑셀 업로드</h2><button class="icon-btn" data-act="mclose" aria-label="닫기">' + ic('close') + '</button></div><div class="modal-body">' +
      '<p class="t-meta" style="margin:0 0 16px">양식의 열: 옵션명 · 가격 차이(원) · 추가 무게(g) · 재고. 같은 옵션명은 값을 고치고, 새 옵션명은 행을 추가합니다.</p>' +
      '<div class="fileline">' + ic('down', 'icon-s') + '<span style="flex:1">옵션 양식 (CSV)</span><button class="btn btn-sm btn-ghost" data-act="xlstpl"><span>양식 내려받기</span></button></div>' +
      '<div class="fileline">' + ic('up', 'icon-s') + '<span style="flex:1">' + (rows ? 'lumia_afterglow_options.xlsx · ' + rows.length + '행' : '올릴 파일을 고르세요') + '</span><button class="btn btn-sm btn-ghost" data-act="xlspick"><span>샘플 파일 선택</span></button></div>' +
      (rows ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>행</th><th>옵션명</th><th class="r">가격 차이</th><th class="r">추가 무게</th><th class="r">재고</th><th>검사</th></tr></thead><tbody>' + rows.map(function (r, i) {
        var bad = typeof r[3] !== 'number';
        return '<tr' + (bad ? ' class="err-row"' : '') + '><td class="r">' + (i + 2) + '</td><td>' + esc(r[0]) + '</td><td class="r">' + r[1].toLocaleString() + '</td><td class="r">' + r[2] + '</td><td class="r">' + esc(r[3]) + '</td><td>' + (bad ? '<span class="err-text">재고는 숫자여야 합니다</span>' : '<span class="ok-text">정상</span>') + '</td></tr>'; }).join('') +
        '</tbody></table></div><p class="hint">정상 ' + rows.filter(function (r) { return typeof r[3] === 'number'; }).length + '행 반영, 오류 1행은 건너뜁니다.</p>' : '') +
      '</div><div class="modal-foot"><button class="btn btn-ghost" data-act="mclose">취소</button><button class="btn btn-primary" data-act="xlsapply"' + (rows ? '' : ' disabled') + '>반영</button></div>', true);
  }
  function copyModal() {
    modal('<div class="modal-head"><h2 class="t-title">다른 상품에서 옵션 복사</h2><button class="icon-btn" data-act="mclose" aria-label="닫기">' + ic('close') + '</button></div><div class="modal-body">' +
      '<p class="t-meta" style="margin:0 0 16px">옵션명·가격 차이·추가 무게를 가져오고 재고는 0으로 둡니다. 이미 있는 옵션명은 건너뜁니다.</p>' +
      S.products.filter(function (p) { return p.id !== ui.draft.id && p.options.length > 1; }).map(function (p) {
        return '<label class="check" style="display:flex;border-bottom:1px solid #EBEDF2"><span class="cbox radio"><input type="radio" name="cp" value="' + p.id + '"><i></i></span><span style="flex:1">' + esc(p.name) + ' <span class="t-meta">· ' + OD.artist(p.artist).name + '</span></span><span class="t-meta">옵션 ' + p.options.length + '개 (' + p.options.map(function (o) { return o.name; }).slice(0, 3).join(', ') + (p.options.length > 3 ? '…' : '') + ')</span></label>';
      }).join('') + '<p class="err-msg" data-error-for="cp" hidden>' + ic('alert', 'icon-s') + '복사할 상품을 고르세요.</p></div><div class="modal-foot"><button class="btn btn-ghost" data-act="mclose">취소</button><button class="btn btn-primary" data-act="copyapply">가져오기</button></div>', true);
  }
  function bulkModal() {
    modal('<div class="modal-head"><h2 class="t-title">옵션 일괄 등록</h2><button class="icon-btn" data-act="mclose" aria-label="닫기">' + ic('close') + '</button></div><div class="modal-body">' +
      '<label class="field"><span class="lab">옵션명</span><input class="input" data-bulk="name" value="멤버" data-autofocus></label>' +
      '<label class="field"><span class="lab">옵션 값 (쉼표로 구분)</span><input class="input" data-bulk="vals" value="HANA, YUNA, SORA"></label>' +
      '<div class="form-grid"><label class="field"><span class="lab">가격 차이</span><span class="input-unit"><input class="input" data-bulk="dk" value="0"><span class="u">원</span></span></label><label class="field"><span class="lab">재고</span><input class="input" data-bulk="st" value="0" style="text-align:right"></label></div>' +
      '<p class="hint" data-role="bulk-preview"></p></div><div class="modal-foot"><button class="btn btn-ghost" data-act="mclose">취소</button><button class="btn btn-primary" data-act="bulkapply">행 만들기</button></div>');
    bulkPreview();
  }
  function bulkVals() { var el = document.querySelector('[data-bulk=vals]'); return el ? el.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean) : []; }
  function bulkPreview() { var p = document.querySelector('[data-role=bulk-preview]'), n = document.querySelector('[data-bulk=name]'); if (p) p.textContent = bulkVals().length + '개 행이 생깁니다: ' + bulkVals().map(function (v) { return (n.value ? n.value + ' ' : '') + v; }).join(', '); }
  function addOptions(list) {
    var d = ui.draft, names = d.options.map(function (o) { return o.name; }), added = 0, updated = 0;
    if (d.options.length === 1 && d.options[0].key === 'single' && d.isNew) { d.options = []; names = []; }
    list.forEach(function (o) {
      var i = names.indexOf(o.name);
      if (i >= 0) { if (o.update) { d.options[i].dKrw = o.dKrw; d.options[i].addG = o.addG; d.options[i].stock = o.stock; updated++; } return; }
      d.options.push({ key: o.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || ('o' + d.options.length), name: o.name, dKrw: o.dKrw, addG: o.addG, stock: o.stock, units: 1, qcode: d.qoo10 ? 'Q' + d.id.slice(1) + '-' + String(d.options.length + 1).padStart(2, '0') : '', isNew: true });
      names.push(o.name); added++;
    });
    ui.dirty = true; closeModal(); render();
    return { added: added, updated: updated };
  }

  /* ---------- Qoo10 ---------- */
  function pageQoo() {
    var rows = qrows(), linked = S.products.filter(function (p) { return p.qoo10; }).length;
    var err = rows.filter(function (r) { return r.status === 'error'; }).length, pend = rows.filter(function (r) { return r.status === 'pending'; }).length;
    var f = ui.qfilter, list = rows.filter(function (r) { return f === 'all' || r.status === f; });
    var per = 15, pages = Math.max(1, Math.ceil(list.length / per)); if (ui.qpage > pages) ui.qpage = pages;
    return ph([['판매'], ['Qoo10 재고 연동']], 'Qoo10 재고 연동', '연동 상품 ' + linked + ' · 옵션 ' + rows.length + '행 · 오류 ' + err + ' · 대기 ' + pend + ' · 자동 동기화 15분 주기',
      '<button class="btn btn-primary" data-action="sync-now" data-act="sync"' + (ui.syncing ? ' disabled aria-busy="true"' : '') + '>' + ic('sync', 'icon-s') + (ui.syncing ? '동기화 중…' : '지금 동기화') + '</button>') +
      '<div class="cols"><div><div class="toolbar"><div class="chips" role="group" aria-label="상태">' + [['all', '전체', rows.length], ['error', '오류', err], ['pending', '동기화 대기', pend], ['ok', '정상', rows.length - err - pend]].map(function (c) {
        return '<button class="chip" data-act="qf" data-v="' + c[0] + '" aria-pressed="' + (f === c[0]) + '"><span>' + c[1] + ' ' + c[2] + '</span></button>'; }).join('') + '</div></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>상품</th><th>옵션</th><th>Qoo10 코드</th><th class="r">자사몰</th><th class="r">Qoo10</th><th>상태</th></tr></thead><tbody>' +
      list.slice((ui.qpage - 1) * per, ui.qpage * per).map(function (r) {
        var st = r.status === 'error' ? '<span class="pill-st error">옵션 코드 누락</span> <button class="btn btn-sm btn-outline" data-act="qfix" data-v="' + r.key + '"><span>옵션 코드 연결</span></button>' : (r.status === 'pending' ? '<span class="pill-st pending">동기화 대기</span>' : '<span class="pill-st ok">정상</span>');
        return '<tr data-role="qoo-row" data-key="' + r.key + '"' + (r.status === 'error' ? ' class="err-row"' : '') + '><td>' + esc(r.p.name) + '</td><td>' + esc(r.o.name) + '</td><td class="num">' + (r.o.qcode || '—') + '</td><td class="r" data-col="own">' + r.own + '</td><td class="r" data-col="qoo">' + r.q + '</td><td>' + st + '</td></tr>';
      }).join('') + '</tbody></table></div>' + pager(ui.qpage, list.length, per, 'qpage') + '</div>' +
      '<section class="panel"><h2>동기화 기록</h2><p class="desc">마지막 동기화 <b data-role="last-sync">' + S.qoo10.lastSync + '</b></p><table class="tbl"><tbody>' + S.qoo10.log.slice(0, 10).map(function (l) {
        return '<tr><td class="num">' + l.at + '</td><td>' + l.kind + '</td><td class="r muted">' + (l.n != null ? l.n + '행 반영' : '변경 없음') + '</td></tr>'; }).join('') + '</tbody></table></section></div>';
  }
  function doSync() {
    if (ui.syncing) return; ui.syncing = true; render();
    setTimeout(function () {
      var n = 0;
      S.products.forEach(function (p) { if (!p.qoo10) return; p.options.forEach(function (o) { if (!o.qcode) return; var k = p.id + '-' + o.key; if (S.qoo10.stock[k] !== o.stock || S.qoo10.fixed[k]) n++; S.qoo10.stock[k] = o.stock; delete S.qoo10.fixed[k]; }); });
      var t = OD.now(S); S.qoo10.lastSync = t; S.qoo10.log.unshift({ at: t, kind: '수동', n: n }); save(); ui.syncing = false; render();
      toast('동기화 완료: ' + n + '행 반영, 오류 ' + qErrors() + '건');
    }, 1500);
  }

  /* ---------- 배송 요율표 (다안 a·b·c) ---------- */
  function rdraft() {
    if (!ui.rdraft) { ui.rdraft = { rates: JSON.parse(JSON.stringify(S.rates)), cn: S.settings.cnDomesticKrw }; ui.rdirty = false; ui.rerr = {}; }
    return ui.rdraft;
  }
  function rateInput(c, n, val) {
    var k = c + '-' + n * 100, err = ui.rerr[k];
    return '<span class="input-unit rate-in"><input class="input krw-in' + (err ? ' err' : '') + '" inputmode="numeric" data-rate="' + k + '" value="' + kf(val) + '" aria-label="' + CN[c] + ' ' + (n / 10).toFixed(1) + ' kg 요금"><span class="u">원</span></span>';
  }
  function localOf(c, krw) { var cur = OD.COUNTRIES[c].cur; return isFinite(+krw) && krw !== '' ? OD.fmt(OD.feeLocal(S, +krw, cur), cur) : '—'; }
  function rateHalf(c, d, from) {
    var h = '<div class="tbl-wrap"><table class="tbl rate-tbl"><thead><tr><th>구간</th><th class="r">요금</th><th class="r">' + OD.COUNTRIES[c].cur + ' 환산</th></tr></thead><tbody>';
    for (var n = from; n < from + 10; n++) h += '<tr' + (ui.rerr[c + '-' + n * 100] ? ' class="err-row"' : '') + '><td>~ ' + (n / 10).toFixed(1) + ' kg' + (n === 10 ? ' <span class="link-tag">1 kg 기준</span>' : n === 20 ? ' <span class="link-tag">2 kg 기준</span>' : '') + '</td><td class="r">' + rateInput(c, n, d.rates[c].bands[n - 1]) + '</td><td class="r" data-local="' + c + '-' + n * 100 + '">' + localOf(c, d.rates[c].bands[n - 1]) + '</td></tr>';
    return h + '</tbody></table></div>';
  }
  function fillRow(c, d) {
    return '<div class="toolbar rate-fill" style="align-items:flex-end"><label class="field" style="margin:0"><span class="lab">1 kg 요금</span><span class="input-unit rate-in"><input class="input krw-in" inputmode="numeric" data-fill="' + c + '-k1" value="' + kf(d.rates[c].k1) + '"><span class="u">원</span></span></label>' +
      '<label class="field" style="margin:0"><span class="lab">2 kg 요금</span><span class="input-unit rate-in"><input class="input krw-in" inputmode="numeric" data-fill="' + c + '-k2" value="' + kf(d.rates[c].k2) + '"><span class="u">원</span></span></label>' +
      '<button class="btn btn-ghost" data-act="rfill" data-v="' + c + '">100g 구간 채우기</button><span class="t-meta grow">1 kg 요금 = ~1.0 kg 구간, 2 kg 요금 = ~2.0 kg 구간. 두 칸은 서로 연결되어 함께 바뀝니다.</span></div>';
  }
  function example(c, d) {
    if (c === 'CN') return '중국몰은 한국 배송대행지로만 보내고 무게와 상관없이 <b>' + won(d.cn) + '</b> → <b>' + OD.fmt(OD.feeLocal(S, d.cn, 'CNY'), 'CNY') + '</b>';
    var k = d.rates[c].bands[8], cur = OD.COUNTRIES[c].cur;
    return '계산 예시: 840 g → 0.9 kg 구간 → <b>' + won(+k || 0) + '</b> → <b>' + OD.fmt(OD.feeLocal(S, +k || 0, cur), cur) + '</b>';
  }
  function cnPanel(d) {
    return '<label class="field" style="max-width:280px"><span class="lab">중국몰 국내 배송비 (한국 배송대행지까지, 무게 무관)</span><span class="input-unit"><input class="input krw-in" inputmode="numeric" data-cnfee value="' + kf(d.cn) + '"><span class="u">원</span></span></label>' +
      '<p class="hint">무게별 국내 요율이 필요하면 이 탭에 100g 구간 표를 같은 방식으로 추가할 수 있습니다.</p>';
  }
  function rateTabs(c) {
    return '<div class="tabs" role="tablist" style="margin-bottom:16px">' + ['US', 'JP', 'MX', 'CN'].map(function (k) {
      return '<a class="tab" role="tab" href="#/shipping/rates?country=' + k + '" aria-selected="' + (k === c) + '">' + (k === 'CN' ? '중국몰 (국내)' : CN[k]) + '</a>'; }).join('') + '</div>';
  }
  function rateFoot() {
    var bad = Object.keys(ui.rerr).length;
    return '<div class="toolbar" style="margin-top:16px"><span class="t-meta grow">' + (ui.rdirty ? '저장하지 않은 변경 사항이 있습니다.' : '마지막 저장 ' + S.ratesSavedAt) + (bad ? ' <span class="err-text">숫자가 아닌 칸 ' + bad + '개</span>' : '') + '</span>' +
      '<button class="btn btn-ghost" data-act="rrevert"' + (ui.rdirty ? '' : ' disabled') + '>되돌리기</button><button class="btn btn-primary" data-action="save-rates" data-act="rsave"' + (bad ? ' disabled' : '') + '>저장</button></div>';
  }
  function pageRates(r) {
    var c = ['US', 'JP', 'MX', 'CN'].indexOf(r.q.country) >= 0 ? r.q.country : 'US', d = rdraft();
    var head = ph([['배송'], ['배송 요율표']], '배송 요율표', '국가별 100g 구간 요금(원화). 고객 장바구니는 담긴 상품 무게를 더해 100g 단위로 올린 구간 요금을 현지 통화로 바꿔 보여 줍니다.');
    if (c === 'CN') return head + '<section class="panel">' + rateTabs(c) + cnPanel(d) + '<div class="calc" data-role="rate-example">' + example(c, d) + '</div>' + rateFoot() + '</section>';
    return head + '<section class="panel">' + rateTabs(c) + fillRow(c, d) +
      '<div class="toolbar rate-check"><label class="field" style="margin:0"><span class="lab">무게로 요금 확인</span><span class="input-unit rate-in"><input class="input" inputmode="numeric" data-calc="' + c + '" value="840" aria-label="확인할 무게(g)"><span class="u">g</span></span></label><div class="calc grow" data-role="rate-calc">' + calcText(c, 840) + '</div></div>' +
      '<div class="split">' + rateHalf(c, d, 1) + rateHalf(c, d, 11) + '</div>' +
      '<p class="hint">2 kg을 넘으면 100g마다 (2 kg 요금 − 1 kg 요금) ÷ 10 = <b>' + won((d.rates[c].k2 - d.rates[c].k1) / 10) + '</b>씩 더합니다.</p>' + rateFoot() + '</section>';
  }
  function calcText(c, g) {
    var d = rdraft(), n = OD.bandOf(+g || 0), k = n <= 20 ? +d.rates[c].bands[n - 1] : +d.rates[c].bands[19] + (d.rates[c].k2 - d.rates[c].k1) / 10 * (n - 20), cur = OD.COUNTRIES[c].cur;
    return (+g || 0) + ' g → ' + (n / 10).toFixed(1) + ' kg 구간 → <b>' + won(k) + '</b> → <b>' + OD.fmt(OD.feeLocal(S, k, cur), cur) + '</b>';
  }

  /* ---------- 배송예정일·설정 ---------- */
  function setFoot(act) { return '<div class="toolbar" style="margin-top:8px"><span class="grow"></span><button class="btn btn-primary" data-act="' + act + '">저장</button></div>'; }
  function pageDates() {
    var s = S.settings, pre = S.products.filter(function (p) { return p.preorder; });
    return ph([['배송'], ['배송예정일']], '배송예정일', '고객 상품 상세·장바구니·주문 완료에 보이는 예정일을 정합니다. 오늘 ' + OD.TODAY + ' 기준.') +
      '<div class="cols-set"><div class="about"><h2>계산 방법</h2><p>출고일 = 주문일 + 기본 출고 소요일(주말·휴무일 제외). 예약 상품은 상품별 출고일.</p><p>도착 예정 = 출고일 + 국가별 배송 소요일.</p><div class="calc">휴무일: 2027-01-01 (신정)</div></div><div>' +
      '<section class="panel"><h2>기본 출고</h2><label class="field" style="max-width:240px"><span class="lab">결제 후 출고까지 (영업일)</span><span class="input-unit"><input class="input" data-set="leadDays" value="' + s.leadDays + '"><span class="u">일</span></span></label></section>' +
      '<section class="panel"><h2>국가별 배송 소요일</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>국가</th><th>최소</th><th>최대</th><th>오늘 주문 시 도착 예정</th></tr></thead><tbody>' + ['US', 'JP', 'MX', 'CN'].map(function (c) {
        var e = OD.eta(S, c, [], OD.TODAY, c === 'CN' ? 'kr-forwarding' : 'intl');
        return '<tr><td>' + (c === 'CN' ? '중국몰 (한국 대행지)' : CN[c]) + '</td><td><span class="input-unit rate-in"><input class="input" data-transit="' + c + '-0" value="' + s.transit[c][0] + '"><span class="u">일</span></span></td><td><span class="input-unit rate-in"><input class="input" data-transit="' + c + '-1" value="' + s.transit[c][1] + '"><span class="u">일</span></span></td><td class="num">' + e.from + ' ~ ' + e.to + '</td></tr>'; }).join('') + '</tbody></table></div></section>' +
      '<section class="panel"><h2>예약 상품 출고일</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>상품</th><th>출고일</th><th>미국 도착 예정</th></tr></thead><tbody>' + pre.map(function (p) {
        var e = OD.eta(S, 'US', [{ pid: p.id, opt: p.options[0].key, qty: 1 }], OD.TODAY, 'intl');
        return '<tr><td>' + esc(p.name) + '</td><td><input class="input" type="date" data-predate="' + p.id + '" value="' + p.preorder + '" style="width:180px"></td><td class="num">' + e.from + ' ~ ' + e.to + '</td></tr>'; }).join('') + '</tbody></table></div></section>' +
      setFoot('savedates') + '</div></div>';
  }
  function pageCurrency() {
    var s = S.settings, sample = ['p01', 'p03', 'p16'].map(function (id) { return OD.product(S, id); });
    var RO = { USD: [['99', '.99 끝자리'], ['0.01', '0.01 단위 올림']], JPY: [['1', '1엔 단위'], ['10', '10엔 단위'], ['100', '100엔 단위']], CNY: [['1', '1위안 단위'], ['10', '10위안 단위']], MXN: [['1', '1페소 단위'], ['10', '10페소 단위']] };
    return ph([['설정'], ['통화·환율']], '통화·환율', '샘플 고정 환율입니다. 실제 운영에서는 매일 환율을 받아 씁니다.') +
      '<div class="cols-set"><div class="about"><h2>가격 계산</h2><p>현지 가격 = 원화 기준가 × (1 + 여유분) ÷ 환율 → 끝자리 규칙. 배송비에는 여유분을 붙이지 않습니다.</p><label class="field"><span class="lab">환율 여유분</span><span class="input-unit"><input class="input" data-set="margin" value="' + s.margin + '"><span class="u">%</span></span></label></div><div>' +
      '<section class="panel"><h2>통화별 환율 · 끝자리</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>통화</th><th>국가몰</th><th>환율 (원 / 1단위)</th><th>끝자리 규칙</th></tr></thead><tbody>' + ['USD', 'JPY', 'CNY', 'MXN'].map(function (c) {
        var cc = OD.COUNTRY_ORDER.filter(function (k) { return OD.COUNTRIES[k].cur === c; })[0];
        return '<tr><td><b>' + c + '</b></td><td>' + CN[cc] + '</td><td><span class="input-unit rate-in" style="width:160px"><input class="input krw-in" inputmode="decimal" data-fx="' + c + '" value="' + kf(s.fx[c]) + '"><span class="u">원</span></span></td><td><select class="select" data-round="' + c + '" style="width:180px">' + RO[c].map(function (o) { return '<option value="' + o[0] + '"' + (s.rounding[c] === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></td></tr>'; }).join('') + '</tbody></table></div></section>' +
      '<section class="panel"><h2>미리보기</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>상품</th><th class="r">원화</th><th class="r">USD</th><th class="r">JPY</th><th class="r">CNY</th><th class="r">MXN</th></tr></thead><tbody>' + sample.map(function (p) {
        return '<tr><td>' + esc(p.name) + '</td><td class="r">' + won(p.krw) + '</td>' + ['USD', 'JPY', 'CNY', 'MXN'].map(function (c) { return '<td class="r">' + OD.fmt(OD.priceLocal(S, p.krw, c), c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></section>' +
      setFoot('savecur') + '</div></div>';
  }
  function pagePayments() {
    return ph([['설정'], ['결제수단']], '결제수단', '국가몰마다 고객 결제 화면에 보이는 결제수단입니다. 끄면 고객 결제 화면에서 바로 빠집니다.') +
      OD.COUNTRY_ORDER.map(function (c) {
        return '<section class="panel"><div class="panel-h"><h2>' + CN[c] + '몰 · ' + OD.COUNTRIES[c].cur + '</h2></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>결제수단</th><th>연결 상태</th><th>정산 통화</th><th>사용</th></tr></thead><tbody>' +
          OD.COUNTRIES[c].pays.map(function (m) { var on = !S.settings.payOff[c + '-' + m];
            return '<tr><td><b>' + PAY[m] + '</b></td><td><span class="pill-st ok">테스트 연결됨</span></td><td>' + OD.COUNTRIES[c].cur + '</td><td><label class="switch"><span class="sw"><input type="checkbox" data-payonoff="' + c + '-' + m + '"' + (on ? ' checked' : '') + ' aria-label="' + CN[c] + ' ' + PAY[m] + ' 사용"><i></i></span>' + (on ? '사용' : '중지') + '</label></td></tr>'; }).join('') +
          '</tbody></table></div></section>';
      }).join('');
  }
  function pageCancel() {
    var ex = S.products.filter(function (p) { return !p.cancelable; });
    return ph([['설정'], ['주문 취소']], '주문 취소 설정', '몰 전체 기본값과 상품별 예외 두 단계로 정합니다.') +
      '<section class="panel"><h2>몰 전체</h2><label class="switch"><span class="sw"><input type="checkbox" data-allowcancel' + (S.settings.allowCancel ? ' checked' : '') + '><i></i></span>결제 후 취소 허용 (출고 전까지)</label><p class="hint">끄면 모든 주문에서 고객 [취소 요청] 버튼이 사라집니다.</p></section>' +
      '<section class="panel"><div class="panel-h"><h2>상품별 예외 · 결제 후 취소 불가</h2></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>상품</th><th>사유</th><th style="width:120px"></th></tr></thead><tbody>' +
      (ex.length ? ex.map(function (p) { return '<tr><td>' + esc(p.name) + '</td><td>' + (p.preorder ? '예약 상품 (출고일 ' + p.preorder + ')' : '운영자 지정') + '</td><td><button class="btn btn-sm btn-ghost" data-act="cxrm" data-v="' + p.id + '"><span>예외 해제</span></button></td></tr>'; }).join('') : '<tr><td colspan="3" class="muted c">예외 상품이 없습니다.</td></tr>') +
      '</tbody></table></div><div class="toolbar" style="margin-top:12px"><select class="select" data-cxadd style="width:360px" aria-label="예외에 추가할 상품"><option value="">예외에 추가할 상품</option>' + S.products.filter(function (p) { return p.cancelable; }).map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + '</option>'; }).join('') + '</select><button class="btn btn-ghost" data-act="cxadd">추가</button></div></section>';
  }
  function pageLanguages() {
    var L = [['en', '영어', '기본'], ['ja', '일본어', ''], ['zh-CN', '중국어(간체)', ''], ['es', '스페인어', '']];
    return ph([['설정'], ['언어·번역']], '언어·번역', '화면 고정 문구는 미리 번역되어 있고, 상품명은 영문 원제 + 언어별 부제를 씁니다.') +
      '<section class="panel"><h2>고객 화면 언어</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>언어</th><th class="r">화면 문구</th><th class="r">상품 부제 입력</th><th>사용</th></tr></thead><tbody>' + L.map(function (l) {
        var n = l[0] === 'en' ? S.products.length : S.products.filter(function (p) { return p.sub && p.sub[l[0]]; }).length;
        return '<tr><td><b>' + l[1] + '</b> ' + (l[2] ? '<span class="muted">' + l[2] + '</span>' : '') + '</td><td class="r">100%</td><td class="r">' + n + ' / ' + S.products.length + '</td><td>' + (l[0] === 'en' ? '<span class="muted">항상 사용</span>' : '<label class="switch"><span class="sw"><input type="checkbox" data-lang="' + l[0] + '"' + (S.settings.langs[l[0]] ? ' checked' : '') + ' aria-label="' + l[1] + ' 사용"><i></i></span>' + (S.settings.langs[l[0]] ? '사용' : '중지') + '</label>') + '</td></tr>'; }).join('') +
      '</tbody></table></div></section>' +
      '<section class="panel"><div class="panel-h"><h2>부제가 빈 상품</h2><button class="btn btn-sm btn-ghost" data-act="autotrall"><span>' + ic('globe', 'icon-s') + '빈 칸 자동 번역 초안</span></button></div>' +
      (function () { var miss = S.products.filter(function (p) { return !p.sub || !p.sub.ja || !p.sub['zh-CN'] || !p.sub.es; });
        return miss.length ? '<ul>' + miss.map(function (p) { return '<li><a href="#/products/' + p.id + '" style="text-decoration:underline">' + esc(p.name || p.id) + '</a></li>'; }).join('') + '</ul>' : '<p class="t-meta">모든 상품의 일본어·중국어·스페인어 부제가 입력되어 있습니다.</p>'; })() + '</section>';
  }

  /* ---------- 모달·알림 ---------- */
  function toast(msg, bad) {
    var w = document.querySelector('.toast-wrap'); if (!w) { w = document.createElement('div'); w.className = 'toast-wrap'; w.setAttribute('role', 'status'); w.setAttribute('aria-live', 'polite'); document.body.appendChild(w); }
    var el = document.createElement('div'); el.className = 'toast'; if (bad) el.style.background = '#B42318'; el.innerHTML = ic(bad ? 'alert' : 'check', 'icon-s') + esc(msg); w.appendChild(el);
    setTimeout(function () { el.remove(); }, 2500);
  }
  var lastFocus = null;
  function modal(html, wide) {
    closeModal(); lastFocus = document.activeElement;
    var b = document.createElement('div'); b.className = 'modal-back'; b.innerHTML = '<div class="modal' + (wide ? ' modal-wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    b.addEventListener('click', function (e) { if (e.target === b) closeModal(); });
    document.body.appendChild(b); var f = b.querySelector('[data-autofocus]') || b.querySelector('button'); if (f) f.focus();
  }
  function closeModal() { var m = document.querySelector('.modal-back'); if (m) { m.remove(); if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); } }
  function confirmModal(title, body, okLabel, act, v) {
    modal('<div class="modal-head"><h2 class="t-title">' + title + '</h2><button class="icon-btn" data-act="mclose" aria-label="닫기">' + ic('close') + '</button></div><div class="modal-body"><p class="t-body">' + body + '</p></div>' +
      '<div class="modal-foot"><button class="btn btn-ghost" data-act="mclose" data-autofocus>취소</button><button class="btn btn-danger" data-act="' + act + '" data-v="' + (v || '') + '">' + okLabel + '</button></div>');
  }

  /* ---------- 그리기 ---------- */
  function render() {
    var r = route(), p = r.parts[0] || 'dashboard', body;
    if (!S.admin) S.admin = { signedIn: true };
    if (!S.admin.signedIn || p === 'login') {
      if (S.admin.signedIn) { go('#/dashboard'); return; }
      if (p !== 'login') { ui.after = location.hash; history.replaceState(null, '', '#/login'); }
      document.getElementById('app').innerHTML = pageLogin(); document.title = 'ondo shop 관리자 로그인'; resetZone(); return;
    }
    if (!(p === 'products' && r.parts[1])) { if (ui.draftId && !ui.dirty) { ui.draft = null; ui.draftId = null; } }
    if (!(p === 'shipping' && r.parts[1] === 'rates') && !ui.rdirty) ui.rdraft = null;
    if (p === 'dashboard') body = pageDashboard();
    else if (p === 'orders' && r.parts[1]) body = pageOrder(r);
    else if (p === 'orders') body = pageOrders(r);
    else if (p === 'products' && r.parts[1]) body = pageProduct(r);
    else if (p === 'products') body = pageProducts();
    else if (p === 'qoo10') body = pageQoo();
    else if (p === 'shipping' && r.parts[1] === 'dates') body = pageDates();
    else if (p === 'shipping') body = pageRates(r);
    else if (p === 'settings' && r.parts[1] === 'currency') body = pageCurrency();
    else if (p === 'settings' && r.parts[1] === 'payments') body = pagePayments();
    else if (p === 'settings' && r.parts[1] === 'cancel') body = pageCancel();
    else if (p === 'settings' && r.parts[1] === 'languages') body = pageLanguages();
    else body = ph([['홈', '#/dashboard']], '페이지를 찾을 수 없음') + '<a class="btn btn-ghost" href="#/dashboard">홈으로</a>';
    document.getElementById('app').innerHTML = shell(r, body);
    document.title = 'ondo shop 관리자';
    var cur = document.querySelector('.nav a[aria-current=page]'); if (cur && window.innerWidth < 768) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
    resetZone();
  }
  /* 초기화 버튼: 본문 구역(세로 범위를 하나로 합침) 위에 겹치면 숨기고, 바닥글 위에서만 보인다 */
  function resetZone() {
    var b = document.getElementById('kit-reset'); if (!b) return;
    var br = { left: window.innerWidth - 16 - b.offsetWidth, right: window.innerWidth - 16, bottom: window.innerHeight - 16 }; br.top = br.bottom - b.offsetHeight;
    var top = Infinity, bottom = -Infinity;
    document.querySelectorAll('.ct > :not(.ft-a), .savebar, .ft-a a').forEach(function (z) {
      var r = z.getBoundingClientRect(); if (!r.height || r.right <= br.left || r.left >= br.right) return;
      if (r.top < top) top = r.top; if (r.bottom > bottom) bottom = r.bottom;
    });
    b.style.visibility = (bottom > br.top && top < br.bottom) ? 'hidden' : '';
  }
  var lastPath = '';
  window.addEventListener('hashchange', function () { var r = route(); closeModal(); render(); if (r.path !== lastPath) { window.scrollTo(0, 0); lastPath = r.path; } });

  /* ---------- 이벤트 ---------- */
  function setRate(k, val, fromFill) {
    var d = rdraft(), a = k.split('-'), c = a[0], n = +a[1] / 100;
    if (!fromFill && (n === 10 || n === 20)) { var fi = document.querySelector('[data-fill="' + c + '-' + (n === 10 ? 'k1' : 'k2') + '"]'); if (fi) fi.value = (document.activeElement === fi) ? val : kv(val); if (/^\d+$/.test(String(val).trim())) d.rates[c][n === 10 ? 'k1' : 'k2'] = +val; }
    d.rates[c].bands[n - 1] = val; ui.rdirty = true;
    if (/^\d+$/.test(String(val).trim())) { d.rates[c].bands[n - 1] = +val; delete ui.rerr[k]; } else ui.rerr[k] = 1;
    var loc = document.querySelector('[data-local="' + k + '"]'); if (loc) loc.textContent = ui.rerr[k] ? '숫자만' : localOf(c, d.rates[c].bands[n - 1]);
    var inp = document.querySelector('[data-rate="' + k + '"]'); if (inp) inp.classList.toggle('err', !!ui.rerr[k]);
    var ex = document.querySelector('[data-role=rate-example]'); if (ex) ex.innerHTML = example(c, d);
    var ci = document.querySelector('[data-calc]'), cc = document.querySelector('[data-role=rate-calc]'); if (ci && cc) cc.innerHTML = calcText(c, num(ci.value));
    var sb = document.querySelector('[data-action=save-rates]'); if (sb) sb.disabled = Object.keys(ui.rerr).length > 0;
    var rv = document.querySelector('[data-act=rrevert]'); if (rv) rv.disabled = false;
  }
  document.addEventListener('focusout', function (e) { var el = e.target; if (el.classList && el.classList.contains('krw-in')) el.value = kv(el.value); });
  document.addEventListener('input', function (e) {
    var el = e.target, a;
    if ((a = el.getAttribute('data-df'))) {
      var d = ui.draft; if (!d) return;
      if (a === 'qoo10') d.qoo10 = el.checked; else if (a.indexOf('sub.') === 0) d.sub[a.slice(4)] = el.value; else if (a === 'preorder') d.preorder = el.value || null; else if (a === 'krw' || a === 'baseG' || a === 'limit') d[a] = isFinite(num(el.value)) ? num(el.value) : el.value; else d[a] = el.value;
      el.classList.remove('err'); markDirty(); if (a === 'krw' || a === 'baseG') refreshPreview();
    } else if ((a = el.getAttribute('data-of'))) {
      var p = a.split('.'); ui.draft.options[+p[0]][p[1]] = (p[1] === 'name' || p[1] === 'qcode') ? el.value : (isFinite(num(el.value)) ? num(el.value) : el.value); markDirty(); if (p[1] === 'dKrw' || p[1] === 'addG' || p[1] === 'stock') refreshPreview();
    } else if ((a = el.getAttribute('data-rate'))) setRate(a, el.value.replace(/,/g, ''));
    else if ((a = el.getAttribute('data-fill'))) {
      var f = a.split('-'), nb = f[1] === 'k1' ? 10 : 20, fv = el.value.replace(/,/g, ''); rdraft().rates[f[0]][f[1]] = num(fv) || 0;
      var linked = document.querySelector('[data-rate="' + f[0] + '-' + nb * 100 + '"]'); if (linked) { linked.value = kv(fv); setRate(f[0] + '-' + nb * 100, fv, true); }
    }
    else if (el.hasAttribute('data-cnfee')) { rdraft().cn = num(el.value) || 0; ui.rdirty = true; }
    else if ((a = el.getAttribute('data-calc'))) { var cc = document.querySelector('[data-role=rate-calc]'); if (cc) cc.innerHTML = calcText(a, el.value); }
    else if (el.getAttribute('data-act') === 'pq') { ui.pq = el.value; ui.ppage = 1; var pos = el.selectionStart; render(); var s = document.querySelector('[data-act=pq]'); s.focus(); s.setSelectionRange(pos, pos); }
    else if (el.hasAttribute('data-bulk')) bulkPreview();
  });
  document.addEventListener('change', function (e) {
    var el = e.target, a, d = ui.draft;
    if ((a = el.getAttribute('data-mall'))) { d.malls = d.malls.filter(function (x) { return x !== a; }); if (el.checked) d.malls.push(a); markDirty(); }
    else if ((a = el.getAttribute('data-noship'))) { d.noShip = d.noShip.filter(function (x) { return x !== a; }); if (el.checked) d.noShip.push(a); markDirty(); }
    else if (el.hasAttribute('data-cancel')) { d.cancelable = el.getAttribute('data-cancel') === '1'; markDirty(); }
    else if (el.getAttribute('data-df') === 'qoo10' || el.getAttribute('data-df') === 'artist' || el.getAttribute('data-df') === 'cat') { markDirty(); }
    else if (el.getAttribute('data-act') === 'opay') { ui.ofilter.pay = el.value; ui.opage = 1; render(); }
    else if (el.getAttribute('data-act') === 'ostatus') { ui.ofilter.status = el.value; ui.opage = 1; if (location.hash.indexOf('status=') >= 0) history.replaceState(null, '', '#/orders'); render(); }
    else if (el.getAttribute('data-act') === 'partist') { ui.partist = el.value; ui.ppage = 1; render(); }
    else if ((a = el.getAttribute('data-payonoff'))) {
      var c = a.split('-')[0], on = OD.COUNTRIES[c].pays.filter(function (m) { return !S.settings.payOff[c + '-' + m]; });
      if (!el.checked && on.length <= 1) { el.checked = true; toast(CN[c] + '몰에는 결제수단이 하나 이상 있어야 합니다.', true); return; }
      if (el.checked) delete S.settings.payOff[a]; else S.settings.payOff[a] = true; save(); render(); toast(PAY[a.split('-')[1]] + (el.checked ? ' 사용' : ' 중지') + ' — 고객 결제 화면에 반영됐습니다.');
    }
    else if (el.hasAttribute('data-allowcancel')) { S.settings.allowCancel = el.checked; save(); toast('결제 후 취소 ' + (el.checked ? '허용' : '중지') + ' — 고객 주문 내역에 반영됐습니다.'); }
    else if ((a = el.getAttribute('data-lang'))) { S.settings.langs[a] = el.checked; save(); render(); toast('언어 설정을 저장했습니다.'); }
  });
  document.addEventListener('click', function (e) {
    if (ui.acct && !e.target.closest('.ah-acct')) { ui.acct = false; render(); if (!e.target.isConnected) return; }
    var el = e.target.closest('[data-act]'); if (!el || el.tagName === 'INPUT' || el.tagName === 'SELECT') return;
    var act = el.getAttribute('data-act'), v = el.getAttribute('data-v'), r = route(), d = ui.draft;
    /* 저장 단추: 아직 칸 안에 있는 값도 먼저 반영(공통) */
    if (/save/.test(act)) { var fe = document.activeElement; if (fe && fe.matches && fe.matches('input, select, textarea')) fe.dispatchEvent(new Event('input', { bubbles: true })); }
    switch (act) {
      case 'mclose': closeModal(); break;
      case 'acct': ui.acct = !ui.acct; render(); break;
      case 'alogout': ui.acct = false; S.admin = { signedIn: false }; save(); ui.after = '#/dashboard'; location.hash = '#/login'; render(); toast('로그아웃했습니다.'); break;
      case 'alogin':
        var li = document.querySelector('[data-login=id]').value.trim(), lp = document.querySelector('[data-login=pw]').value;
        if (!li || !lp) { document.querySelector('[data-error-for=login]').hidden = false; return; }
        S.admin = { signedIn: true }; save(); var to = ui.after && ui.after !== '#/login' ? ui.after : '#/dashboard'; ui.after = null; location.hash = to; render(); toast('로그인했습니다.'); break;
      case 'ocountry': ui.ofilter.country = v; ui.opage = 1; render(); break;
      case 'oreset': ui.ofilter = { country: 'all', pay: 'all', status: 'all' }; history.replaceState(null, '', '#/orders'); render(); break;
      case 'opage': ui.opage = +v; render(); break;
      case 'ppage': ui.ppage = +v; render(); break;
      case 'qpage': ui.qpage = +v; render(); break;
      case 'qf': ui.qfilter = v; ui.qpage = 1; render(); break;
      case 'ostep': var o = S.orders.filter(function (x) { return x.no === v; })[0], to = el.getAttribute('data-to'); o.status = to; if (to === 'cancelled') o.cancelledAt = OD.now(S); save(); render(); toast(o.no + ' 상태: ' + ST[to]); break;
      case 'sync': doSync(); break;
      case 'qfix':
        var pid = v.split('-')[0], key = v.slice(pid.length + 1), pp = OD.product(S, pid), op = OD.option(pp, key), sug = 'Q' + pid.slice(1) + '-' + String(pp.options.indexOf(op) + 1).padStart(2, '0');
        modal('<div class="modal-head"><h2 class="t-title">옵션 코드 연결</h2><button class="icon-btn" data-act="mclose" aria-label="닫기">' + ic('close') + '</button></div><div class="modal-body"><p class="t-meta" style="margin:0 0 16px">' + esc(pp.name) + ' · ' + esc(op.name) + '</p>' +
          '<label class="field"><span class="lab">Qoo10 옵션 코드</span><input class="input" data-qcode value="' + sug + '" data-autofocus></label><p class="hint">저장하면 다음 동기화에서 재고가 맞춰집니다.</p></div>' +
          '<div class="modal-foot"><button class="btn btn-ghost" data-act="mclose">취소</button><button class="btn btn-primary" data-act="qfixsave" data-v="' + v + '">저장</button></div>');
        break;
      case 'qfixsave':
        var p2 = v.split('-')[0], k2 = v.slice(p2.length + 1), code = document.querySelector('[data-qcode]').value.trim();
        if (!code) return; OD.option(OD.product(S, p2), k2).qcode = code; S.qoo10.fixed[v] = true; save(); closeModal(); render(); toast('옵션 코드를 연결했습니다. 다음 동기화에서 반영됩니다.'); break;
      case 'psave': saveProduct(); break;
      case 'pdiscard': ui.draftId = null; ui.dirty = false; render(); toast('변경 사항을 취소했습니다.'); break;
      case 'autotr':
        var seed = OD.seed().products.filter(function (x) { return x.id === d.id; })[0];
        var base = d.name || 'New item';
        d.sub = seed ? JSON.parse(JSON.stringify(seed.sub)) : { ja: base + '(日本語)', 'zh-CN': base + '(中文)', es: base + ' (ES)' };
        ['ja', 'zh-CN', 'es'].forEach(function (l) { var i = document.querySelector('[data-df="sub.' + l + '"]'); if (i) i.value = d.sub[l]; });
        markDirty(); toast('자동 번역 초안을 채웠습니다. 검토 후 저장하세요.'); break;
      case 'autotrall':
        var sd = OD.seed().products, n = 0; S.products.forEach(function (p) { ['ja', 'zh-CN', 'es'].forEach(function (l) { if (!p.sub[l]) { var s0 = sd.filter(function (x) { return x.id === p.id; })[0]; p.sub[l] = s0 ? s0.sub[l] : p.name; n++; } }); });
        save(); render(); toast(n ? n + '칸을 채웠습니다.' : '빈 칸이 없습니다.'); break;
      case 'bulk': bulkModal(); break;
      case 'bulkapply':
        var nm = document.querySelector('[data-bulk=name]').value.trim(), dk = num(document.querySelector('[data-bulk=dk]').value) || 0, st = parseInt(document.querySelector('[data-bulk=st]').value, 10) || 0;
        var vals = bulkVals(); if (!vals.length) return;
        var res = addOptions(vals.map(function (x) { return { name: (nm ? nm + ' ' : '') + x, dKrw: dk, addG: 0, stock: st }; })); toast(res.added + '개 옵션 행을 만들었습니다.'); break;
      case 'xls': xlsModal(); break;
      case 'xlspick': ui.xls = XLS_ROWS.slice(); xlsModal(); break;
      case 'xlstpl':
        var csv = '\ufeff옵션명,가격 차이(원),추가 무게(g),재고\n' + d.options.map(function (o) { return [o.name, o.dKrw, o.addG, o.stock].join(','); }).join('\n');
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'option_template_' + d.id + '.csv'; document.body.appendChild(a); a.click(); a.remove(); toast('양식을 내려받았습니다.'); break;
      case 'xlsapply':
        var ok = ui.xls.filter(function (x) { return typeof x[3] === 'number'; });
        var rs = addOptions(ok.map(function (x) { return { name: x[0], dKrw: x[1], addG: x[2], stock: x[3], update: true }; })); ui.xls = null;
        toast('엑셀 반영: ' + rs.added + '행 추가, ' + rs.updated + '행 수정, 오류 1행 건너뜀'); break;
      case 'copyopt': copyModal(); break;
      case 'copyapply':
        var sel = document.querySelector('input[name=cp]:checked'); if (!sel) { document.querySelector('[data-error-for=cp]').hidden = false; return; }
        var src = OD.product(S, sel.value), rc = addOptions(src.options.map(function (o) { return { name: o.name, dKrw: o.dKrw, addG: o.addG, stock: 0 }; }));
        toast(src.name + '에서 ' + rc.added + '개 옵션을 복사했습니다 (재고 0).'); break;
      case 'delopt': confirmModal('옵션 삭제', '“' + esc(d.options[+v].name) + '” 옵션 행을 지울까요? 저장해야 고객 화면에 반영됩니다.', '삭제', 'delopt2', v); break;
      case 'delopt2': d.options.splice(+v, 1); ui.dirty = true; closeModal(); render(); toast('옵션 행을 지웠습니다.'); break;
      case 'rfill':
        var rd = rdraft(), t1 = num(rd.rates[v].k1), t2 = num(rd.rates[v].k2);
        if (!(t1 > 0 && t2 >= t1)) { toast('1 kg·2 kg 요금을 숫자로 넣으세요 (2 kg ≥ 1 kg).', true); return; }
        rd.rates[v] = OD.buildRates(t1, t2); Object.keys(ui.rerr).forEach(function (k) { if (k.indexOf(v + '-') === 0) delete ui.rerr[k]; }); ui.rdirty = true; render(); toast(CN[v] + ' 20개 구간을 채웠습니다.'); break;
      case 'rsave':
        var dd = rdraft(); if (Object.keys(ui.rerr).length) return;
        S.rates = JSON.parse(JSON.stringify(dd.rates)); S.settings.cnDomesticKrw = dd.cn; S.ratesSavedAt = OD.now(S); save(); ui.rdirty = false; ui.rdraft = null; render(); toast('요율표를 저장했습니다. 고객 장바구니 배송비에 바로 반영됩니다.'); break;
      case 'rrevert': confirmModal('변경 되돌리기', '저장하지 않은 요율 변경을 모두 버리고 마지막 저장 상태(' + S.ratesSavedAt + ')로 돌아갈까요?', '되돌리기', 'rrevert2'); break;
      case 'rrevert2': ui.rdraft = null; ui.rdirty = false; ui.rerr = {}; closeModal(); render(); toast('마지막 저장 상태로 되돌렸습니다.'); break;
      case 'savedates':
        var sv = S.settings, lead = parseInt(document.querySelector('[data-set=leadDays]').value, 10);
        if (!(lead >= 0)) { toast('출고 소요일을 숫자로 넣으세요.', true); return; }
        sv.leadDays = lead;
        document.querySelectorAll('[data-transit]').forEach(function (i) { var t = i.getAttribute('data-transit').split('-'); sv.transit[t[0]][+t[1]] = parseInt(i.value, 10) || 0; });
        document.querySelectorAll('[data-predate]').forEach(function (i) { var p = OD.product(S, i.getAttribute('data-predate')); if (i.value) p.preorder = i.value; });
        save(); render(); toast('배송예정일 설정을 저장했습니다. 고객 화면 예정일에 반영됩니다.'); break;
      case 'savecur':
        var s2 = S.settings, m = parseFloat(document.querySelector('[data-set=margin]').value);
        if (!(m >= 0)) { toast('여유분을 숫자로 넣으세요.', true); return; }
        s2.margin = m;
        document.querySelectorAll('[data-fx]').forEach(function (i) { var x = num(i.value); if (x > 0) s2.fx[i.getAttribute('data-fx')] = x; });
        document.querySelectorAll('[data-round]').forEach(function (i) { s2.rounding[i.getAttribute('data-round')] = i.value; });
        save(); render(); toast('환율·끝자리 규칙을 저장했습니다. 모든 국가몰 가격이 다시 계산됐습니다.'); break;
      case 'cxrm': OD.product(S, v).cancelable = true; save(); render(); toast('예외를 해제했습니다.'); break;
      case 'cxadd': var sl = document.querySelector('[data-cxadd]'); if (!sl.value) return; OD.product(S, sl.value).cancelable = false; save(); render(); toast('결제 후 취소 불가 상품에 추가했습니다.'); break;
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  window.addEventListener('storage', function (e) { if (e.key === OD.KEY) { S = OD.load(); render(); } });

  if (!location.hash) history.replaceState(null, '', '#/dashboard');
  lastPath = route().path;
  render();
  DemoKit.reset({ confirm: '', onReset: function () { OD.reset(); location.hash = '#/dashboard'; location.reload(); } });
  window.addEventListener('scroll', resetZone, { passive: true });
  window.addEventListener('resize', resetZone);
  resetZone();
})();
