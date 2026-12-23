/* 주문·결제 — 상품 상세의 2단 배치를 빌림: 왼쪽 입력 구역(배송지 → 결제 수단 → 주문 상품 → 할인·포인트)
   + 오른쪽 결제 상자(432, 스크롤 때 고정: 확인 정보·금액·동의·결제). 390에서는 결제 상자가 맨 아래로 가므로
   그 상자가 보이기 전까지 하단 고정 결제 바(최종 금액 + 결제하기)를 둔다. */
(function () {
  'use strict';
  var CNC = window.CNC, icon = CNC.icon, esc = CNC.esc;
  function payLabel(v) {
    if (v.pay === 'card') return '신용카드 · ' + v.card + ' · ' + v.inst;
    if (v.pay === 'bank') return '계좌이체';
    return '간편결제 · 한빛카드 ****-1935';
  }
  CNC.screens.checkout = function (c) {
    var v = c.v, first = c.items[0];
    var sec = function (n, title, body) { return '<section class="panel" aria-labelledby="co-s' + n + '" style="border:0"><h2 id="co-s' + n + '">' + title + '</h2>' + body + '</section>'; };
    var qty = c.items.reduce(function (s, x) { return s + x.qty; }, 0);
    var confirm = '<dl class="co-confirm" data-role="co-confirm">' +
      '<dt>주문 상품</dt><dd>' + esc(first.li.name) + (c.items.length > 1 ? ' <span class="nowrap">외 ' + (c.items.length - 1) + '건</span>' : '') + ' <span class="muted num nowrap">(총 ' + qty + '개)</span></dd>' +
      '<dt>배송지</dt><dd>' + esc(c.addr.label) + ' · ' + esc(c.addr.line1) + '</dd>' +
      '<dt>결제 수단</dt><dd data-role="co-pay-label">' + esc(payLabel(v)) + '</dd></dl>';
    return CNC.steps(2) + '<div class="listing" style="padding-top:24px"><div class="wrap">' +
      '<h1 class="page-title" style="margin-bottom:16px">주문서 작성</h1>' + c.errSummary() +
      '<div class="cart-grid" style="margin-top:0"><div class="stack">' +
        sec(1, '배송지', c.addrHtml() + '<div style="margin-top:16px">' + c.memoHtml() + '</div>') +
        sec(2, '결제 수단', c.payHtml(3)) +
        sec(3, '주문 상품 <span class="muted num" style="font-size:14px">' + c.items.length + '건</span>', c.itemsHtml()) +
        sec(4, '할인·포인트', c.discountHtml()) +
      '</div><aside class="sum-box" style="background:#fff" aria-labelledby="co-sum" data-role="buy-zone"><h2 id="co-sum">결제 금액</h2>' + confirm + c.amountRows() + c.totalHtml() +
        '<div style="margin-top:16px;border-top:1px solid #EEE;padding-top:8px">' + c.agreeHtml() + '</div>' + c.payBtn() +
        '<p class="free-note">결제 후 ' + CNC.n(Math.floor(c.t.total * 0.01)) + 'P 적립 예정</p></aside></div></div></div>' +
      '<div class="sticky-buy" data-role="sticky-pay"><span class="p-wrap"><span class="l">최종 결제 금액</span><span class="p">' + CNC.won(c.t.total) + '</span></span>' + CNC.btn('결제하기', { cls: 'btn-primary', action: 'pay' }) + '</div>';
  };
  CNC.screens.checkout.payLabel = payLabel;
})();
