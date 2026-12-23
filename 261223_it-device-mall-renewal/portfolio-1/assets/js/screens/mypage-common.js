/* 마이페이지 화면들이 함께 쓰는 조각(주문 상품·결제·배송지·다음 단추) */
(function () {
  'use strict';
  var CNC = window.CNC, S = window.CNC_STORE, esc = CNC.esc, icon = CNC.icon;
  CNC.screens = CNC.screens || {};
  CNC.my = {
    items: function (o, size) {
      size = size || 64;
      return '<ul class="my-items">' + o.items.map(function (it) {
        var ii = CNC.itemInfo(it);
        return '<li style="display:grid;grid-template-columns:' + size + 'px minmax(0,1fr) auto;gap:12px;align-items:start;padding:8px 0">' +
          '<a href="' + ii.href + '" style="height:' + Math.round(size * 0.75) + 'px;display:grid;place-items:center;background:#F7F7F7;border-radius:4px" aria-label="' + esc(ii.name) + '"><img src="' + ii.img + '" alt="" style="height:' + Math.round(size * 0.62) + 'px;object-fit:contain"></a>' +
          '<span><a class="my-item-name" href="' + ii.href + '">' + esc(ii.name) + '</a><span class="muted" style="font-size:13px;display:block;margin-top:4px">' + (it.opt ? esc(it.opt) + ' · ' : '') + '<span class="num">수량 ' + it.qty + '개</span></span></span>' +
          '<b class="num" style="line-height:20px;white-space:nowrap">' + CNC.won(it.price * it.qty) + '</b></li>';
      }).join('') + '</ul>';
    },
    pay: function (o) {
      return '<dl class="kv"><dt>상품 금액</dt><dd>' + CNC.won(o.subtotal) + '</dd><dt>배송비</dt><dd>' + (o.ship ? CNC.won(o.ship) : '무료') + '</dd>' +
        (o.discount ? '<dt>쿠폰 할인</dt><dd>-' + CNC.won(o.discount) + '</dd>' : '') + (o.point ? '<dt>포인트</dt><dd>-' + CNC.won(o.point) + '</dd>' : '') +
        '<dt>결제 금액</dt><dd style="color:var(--c-price);font-size:18px">' + CNC.won(o.total) + '</dd><dt>결제 수단</dt><dd>' + esc(o.pay) + '</dd></dl>';
    },
    addr: function (o) {
      var a = o.address;
      return '<dl class="kv"><dt>받는 분</dt><dd>' + esc(a.name) + ' <span class="muted num">' + a.phone + '</span></dd><dt>주소</dt><dd>' + esc(a.line1) + ' ' + esc(a.line2) + '</dd><dt>요청 사항</dt><dd>' + esc(o.memo || '없음') + '</dd>' +
        (o.courier ? '<dt>송장</dt><dd>' + esc(o.courier) + '</dd>' : '') + '</dl>';
    },
    claimNote: function (claim) {
      if (!claim) return '';
      return '<div class="note-yellow" style="margin-top:12px"><span class="ic">' + icon('info') + '</span><span class="tx">' + CNC.CLAIM_LABEL[claim.type] + ' 신청 ' + claim.no + ' (' + claim.date + ') · 사유: ' + esc(claim.reason) + '</span></div>';
    },
    nextAct: function (o) {
      var b = CNC.claimButtons(o);
      if (o.status === '배송중') b += CNC.btn('배송 조회', { cls: 'btn-outline', action: 'track-toast', attrs: ' data-c="' + esc(o.courier) + '"' });
      if ((o.status === '배송완료' || o.status === '구매확정') && o.items[0].pid) b += CNC.btn('후기 쓰기', { href: '#/product/' + o.items[0].pid + '?tab=reviews', cls: 'btn-outline' });
      return b;
    },
    whyNo: function (o) {
      if (o.status === '배송중') return '배송 중에는 취소할 수 없습니다. 받은 뒤 반품·교환을 신청해 주세요.';
      if (o.status === '구매확정') return '구매확정된 주문은 고객센터로 문의해 주세요.';
      if (/요청|접수/.test(o.status)) return '신청한 내용을 처리하고 있습니다.';
      return '';
    }
  };
  CNC.actions['track-toast'] = function (el) { CNC.toast('배송 조회: ' + (el.getAttribute('data-c') || '출고 후 송장 번호가 표시됩니다')); };
})();
