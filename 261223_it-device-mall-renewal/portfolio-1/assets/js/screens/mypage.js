/* 마이페이지 — 카테고리 상단 배치를 빌림: 회색 머리 띠(인사·포인트) + 하위 분류 알약 메뉴(390에서는 가로 스크롤 한 줄),
   주문은 날짜별 표(상태 알약으로 거르기), 상세는 2단(오른쪽 432 요약 상자: 상태 → 신청 단추 → 결제 정보). 390에서는 요약 상자가 먼저 온다. */
(function () {
  'use strict';
  var CNC = window.CNC, S = window.CNC_STORE, esc = CNC.esc, icon = CNC.icon, M = CNC.my;
  function shell(active, title, content, crumbs) {
    var st = S.get();
    var cr = [['홈', '#/'], ['마이페이지', '#/mypage']].concat(crumbs || []).concat(title ? [[title]] : []);
    return '<section class="cat-hero my-hero"><div class="wrap" style="grid-template-columns:minmax(0,1fr);padding-bottom:24px"><div>' + CNC.crumbs(cr) +
      (title ? '<h1 class="page-title" style="margin:8px 0 4px">' + title + '</h1>' : '') +
      '<p class="muted"><b style="color:var(--c-text)">' + esc(st.user.name) + ' 님</b> · 일반 회원 · 포인트 <b class="num" style="color:var(--c-text)">' + CNC.n(st.points) + 'P</b> · 장바구니 <span class="num">' + S.cartCount() + '</span>개</p>' +
      '<nav class="chip-row scroll-row" style="margin-top:16px" aria-label="마이페이지 메뉴">' + CNC.MY_MENU.map(function (m) { return '<a class="chip" href="' + m[2] + '"' + (m[0] === active ? ' aria-current="page"' : '') + '><span class="btn-face">' + m[1] + '</span></a>'; }).join('') + '</nav>' +
      '</div></div></section><section class="wrap" style="padding:24px 0 64px"><div class="stack">' + content + '</div></section>';
  }
  function chip(label, s, on) {
    return '<button class="chip" type="button" data-action="st-filter" data-s="' + s + '" aria-pressed="' + on + '"><span class="btn-face">' + label + '</span></button>';
  }
  function list(ctx) {
    var total = ctx.all.filter(function (o) { return Date.now() - o.ts <= ctx.period * 31 * 86400000; }).length;
    var filters = '<div class="my-filter"><div class="chip-row scroll-row" role="group" aria-label="주문 상태로 거르기">' + chip('전체 <span class="num">' + total + '</span>', '', !ctx.statusFilter) + Object.keys(ctx.counts).map(function (k) {
      return chip(k + ' <span class="num">' + ctx.counts[k] + '</span>', k, ctx.statusFilter === k);
    }).join('') + '</div><label class="pill-select" style="width:140px"><span class="sr-only">조회 기간</span><select data-change="period">' + [1, 3, 6].map(function (p) { return '<option value="' + p + '"' + (ctx.period === p ? ' selected' : '') + '>최근 ' + p + '개월</option>'; }).join('') + '</select></label></div>' +
      '<p class="muted num" aria-live="polite" style="margin-top:-8px">최근 ' + ctx.period + '개월 · ' + (ctx.statusFilter ? ctx.statusFilter + ' ' : '') + '주문 ' + ctx.list.length + '건</p>';
    if (!ctx.list.length) return shell('orders', '주문조회', filters + '<div class="panel"><b>최근 ' + ctx.period + '개월 ' + (ctx.statusFilter || '') + ' 주문이 없습니다</b><p style="margin-top:12px">' + (ctx.period < 6 ? CNC.btn((ctx.period === 1 ? 3 : 6) + '개월 보기', { cls: 'btn-dark', action: 'period', attrs: ' data-p="' + (ctx.period === 1 ? 3 : 6) + '"' }) : '') + '</p></div>');
    var tbl = '<div class="mb-table my-orders"><table class="tbl"><thead><tr><th scope="col">주문일 · 주문번호</th><th scope="col">상품</th><th scope="col" class="r">결제 금액</th><th scope="col">상태</th><th scope="col">신청·조회</th></tr></thead><tbody>' + ctx.list.map(function (o) {
      var ii = CNC.itemInfo(o.items[0]), act = M.nextAct(o);
      return '<tr data-role="order-row"><td class="od"><b class="num">' + o.date + '</b><a class="t num" href="#/mypage/orders/' + o.no + '" aria-label="주문 ' + o.no + ' 상세">' + o.no + icon('angle-small-right') + '</a>' + (o.fresh ? '<span class="new-flag">방금 주문</span>' : '') + '</td>' +
        '<td><div class="od-item"><img src="' + ii.img + '" alt=""><span><b>' + esc(ii.name) + '</b>' + (o.items.length > 1 ? ' <span class="muted nowrap">외 ' + (o.items.length - 1) + '건</span>' : '') + '</span></div></td>' +
        '<td class="r"><b class="num">' + CNC.won(o.total) + '</b></td><td>' + CNC.statusBadge(o.status) + '</td><td><div class="inline">' + (act || '<span class="muted">–</span>') + '</div></td></tr>';
    }).join('') + '</tbody></table></div>';
    return shell('orders', '주문조회', filters + tbl);
  }
  function detail(c) {
    var o = c.o, can = CNC.claimable(o).length;
    var left = '<div class="stack"><div class="panel"><h2>배송 단계</h2>' + CNC.trackHtml(o) + M.claimNote(c.claim) + '</div><div class="panel"><h2>주문 상품 <span class="muted num" style="font-size:14px">' + o.items.length + '건</span></h2>' + M.items(o, 80) + '</div><div class="panel"><h2>배송지</h2>' + M.addr(o) + '</div></div>';
    var acts = (can ? CNC.claimButtons(o, 'btn-dark btn-l btn-block') : (M.whyNo(o) ? '<p class="hint">' + M.whyNo(o) + '</p>' : '')) +
      (o.status === '배송중' ? CNC.btn('배송 조회', { cls: 'btn-outline btn-l btn-block', action: 'track-toast', attrs: ' data-c="' + esc(o.courier) + '"' }) : '') +
      ((o.status === '배송완료' || o.status === '구매확정') && o.items[0].pid ? CNC.btn('후기 쓰기', { href: '#/product/' + o.items[0].pid + '?tab=reviews', cls: 'btn-outline btn-l btn-block' }) : '');
    var right = '<aside class="sum-box my-sum" aria-label="주문 요약"><div class="inline" style="justify-content:space-between;align-items:flex-start"><div><p class="muted">주문번호 <b class="num" style="color:var(--c-text)">' + o.no + '</b></p><p class="muted num">' + o.date + ' 주문</p></div>' + CNC.statusBadge(o.status, true) + '</div>' +
      (acts ? '<div class="stack-s" style="margin:16px 0">' + acts + '</div>' : '<div style="height:12px"></div>') + M.pay(o) +
      '<div style="margin-top:16px">' + CNC.btn('주문 목록으로', { href: '#/mypage', cls: 'btn-ghost btn-l btn-block' }) + '</div></aside>';
    return shell('orders', '주문 상세', '<div class="cart-grid my-detail" style="margin-top:0">' + left + right + '</div>', [['주문조회', '#/mypage']]);
  }
  CNC.screens.mypage = { shell: shell, list: list, detail: detail };
})();
