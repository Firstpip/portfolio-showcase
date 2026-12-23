/* 주문·회원 화면 — 장바구니, 주문·결제(배치는 screens/checkout.js), 주문 완료, 로그인·회원가입,
   마이페이지(배치는 screens/mypage.js), 취소·반품·교환 신청, 404 */
(function () {
  'use strict';
  var CNC = window.CNC, D = window.CNC_DATA, S = window.CNC_STORE;
  var esc = CNC.esc, icon = CNC.icon, P = CNC.pages, A = CNC.actions;
  CNC.screens = CNC.screens || {};
  function variant(kind) { return CNC.screens[kind]; }
  CNC.variant = variant;

  CNC.steps = function (cur) {
    var list = [['장바구니', 'shopping-cart'], ['주문서 작성', 'document'], ['결제', 'credit-card'], ['주문 완료', 'check']];
    return '<div class="steps-band"><ol class="steps wrap" aria-label="주문 단계">' + list.map(function (s, i) {
      var n = i + 1, c = n < cur ? 'done' : n === cur ? 'cur' : '';
      return '<li class="' + c + '"' + (n === cur ? ' aria-current="step"' : '') + '><span class="dot">' + icon(n < cur ? 'check' : s[1]) + '</span><span>' + s[0] + '</span>' + (n < cur ? '<span class="sr-only">완료</span>' : '') + '</li>';
    }).join('') + '</ol></div>';
  };

  function lineInfo(c) {
    if (c.quote) return { name: c.name, img: 'assets/img/promo-pc-builder.webp', opt: c.opt, unit: c.price, href: '#/mypage/quotes', stock: 1 };
    var p = S.product(c.pid); return { name: p.name, img: p.imgSrc, opt: c.opt, unit: p.price + (c.add || 0), href: '#/product/' + p.id, stock: p.stock, p: p };
  }
  CNC.lineInfo = lineInfo;

  // ================= 장바구니 =================
  P.cart = function (r) {
    var st = S.get();
    if (r.query.empty === '1' && st.cart.length) { st.cart = []; S.commit(); }
    var lines = st.cart;
    var head = CNC.steps(1) + '<div class="wrap cart-page"><h1 class="page-title">장바구니</h1>';
    if (!lines.length) {
      return { title: '장바구니', html: head + '<div style="max-width:800px;margin:24px auto 0"><div class="note-yellow" role="status"><span class="ic">' + icon('exclamation') + '</span><span class="tx">장바구니가 비어 있습니다</span></div>' +
        '<p style="margin-top:16px">' + CNC.btn('쇼핑 계속', { href: '#/', cls: 'btn-dark btn-l' }) + ' ' + CNC.btn('이번 주 특가 보기', { href: '#/deals', cls: 'btn-outline btn-l' }) + '</p></div></div>' };
    }
    var sel = lines.filter(function (c) { return c.checked; });
    var sub = sel.reduce(function (a, c) { return a + lineInfo(c).unit * c.qty; }, 0);
    var ship = S.shipFee(sub);
    var allOn = sel.length === lines.length;
    var html = head + '<div class="cart-grid"><div><div class="cart-tools"><label class="chk-row" for="cart-all"><input class="chk" type="checkbox" id="cart-all" data-change="cart-all"' + (allOn ? ' checked' : '') + '><span>전체 선택 <span class="num muted">(' + sel.length + '/' + lines.length + ')</span></span></label>' +
      CNC.btn('선택 삭제', { cls: 'btn-ghost', action: 'cart-del-sel', attrs: sel.length ? '' : ' disabled' }) + '</div>' +
      '<ul>' + lines.map(function (c, i) {
        var li = lineInfo(c);
        return '<li class="cart-line"><input class="chk" type="checkbox" id="cl-' + i + '" data-change="cart-check" data-k="' + esc(c.key) + '"' + (c.checked ? ' checked' : '') + ' aria-label="' + esc(li.name) + ' 선택">' +
          '<span class="ph"><img src="' + li.img + '" alt=""></span>' +
          '<div class="nm"><a href="' + li.href + '">' + esc(li.name) + '</a><p class="opt">' + (li.opt ? esc(li.opt) + ' · ' : '') + '<span class="num">' + CNC.won(li.unit) + '</span></p></div>' +
          '<div class="qty" role="group" aria-label="' + esc(li.name) + ' 수량"><button type="button" data-action="cart-qty" data-k="' + esc(c.key) + '" data-d="-1" aria-label="수량 줄이기" id="cq-m' + i + '"' + (c.qty <= 1 ? ' disabled' : '') + '>' + icon('minus') + '</button><output class="num">' + c.qty + '</output><button type="button" data-action="cart-qty" data-k="' + esc(c.key) + '" data-d="1" aria-label="수량 늘리기" id="cq-p' + i + '"' + (c.quote ? ' disabled' : '') + '>' + icon('plus') + '</button></div>' +
          '<div class="amt num">' + CNC.won(li.unit * c.qty) + '<small>' + (c.quote ? '조립·검수 포함' : '오늘 출발') + '</small></div>' +
          '<button class="icon-btn del" type="button" data-action="cart-del" data-k="' + esc(c.key) + '" aria-label="' + esc(li.name) + ' 삭제">' + icon('cross') + '</button></li>';
      }).join('') + '</ul>' +
      '<p style="margin-top:16px">' + CNC.btn('쇼핑 계속', { href: '#/', cls: 'btn-outline' }) + '</p></div>' +
      '<aside class="sum-box" aria-labelledby="t-sum"><h2 id="t-sum">결제 예정 금액</h2><dl><dt>상품 금액</dt><dd>' + CNC.won(sub) + '</dd><dt>배송비</dt><dd>' + (ship ? CNC.won(ship) : '무료') + '</dd><dt>할인</dt><dd>주문서에서 적용</dd></dl>' +
        '<div class="total"><span>합계</span><b>' + CNC.won(sub + ship) + '</b></div>' +
        (sub && sub < 50000 ? '<p class="free-note num">' + CNC.won(50000 - sub) + ' 더 담으면 무료 배송</p>' : '') +
        CNC.btn('주문하기 (' + sel.length + '개)', { cls: 'btn-primary btn-xl btn-block', action: 'checkout', attrs: sel.length ? '' : ' disabled aria-disabled="true"' }) +
        (sel.length ? '' : '<p class="err" style="margin-top:8px">' + icon('exclamation') + '주문할 상품을 하나 이상 선택해 주세요.</p>') +
      '</aside></div></div>';
    return { title: '장바구니', html: html };
  };
  function findLine(k) { return S.get().cart.filter(function (c) { return c.key === k; })[0]; }
  CNC.changes['cart-check'] = function (el) { var l = findLine(el.getAttribute('data-k')); if (l) { l.checked = el.checked; S.commit(); CNC.refresh(); } };
  CNC.changes['cart-all'] = function (el) { S.get().cart.forEach(function (c) { c.checked = el.checked; }); S.commit(); CNC.refresh(); };
  A['cart-qty'] = function (el) { var l = findLine(el.getAttribute('data-k')); if (!l) return; l.qty = Math.max(1, Math.min(99, l.qty + Number(el.getAttribute('data-d')))); S.commit(); CNC.refresh(); };
  A['cart-del'] = function (el) {
    var k = el.getAttribute('data-k'), l = findLine(k); if (!l) return;
    CNC.confirm('상품 삭제', '"' + esc(lineInfo(l).name) + '"을(를) 장바구니에서 삭제할까요?', '삭제', function () { var st = S.get(); st.cart = st.cart.filter(function (c) { return c.key !== k; }); S.commit(); CNC.refresh(); CNC.toast('장바구니에서 삭제했습니다'); });
  };
  A['cart-del-sel'] = function () {
    var n = S.get().cart.filter(function (c) { return c.checked; }).length; if (!n) return;
    CNC.confirm('선택 상품 삭제', '선택한 상품 ' + n + '개를 장바구니에서 삭제할까요?', '삭제', function () { var st = S.get(); st.cart = st.cart.filter(function (c) { return !c.checked; }); S.commit(); CNC.refresh(); CNC.toast('선택한 상품을 삭제했습니다'); });
  };
  A.checkout = function (el) {
    if (el.disabled) return;
    CNC.view.buyNow = null; CNC.view.co = null;
    if (!CNC.requireLogin('#/checkout')) return;
    CNC.go('#/checkout');
  };

  // ================= 주문·결제 (공통 계산 + 안별 배치) =================
  var COUPONS = [['', '쿠폰 선택 안 함', 0], ['W3000', '장바구니 3,000원 할인 (5만 원 이상)', 3000], ['NEW5', '첫 구매 5% 할인 (최대 30,000원)', 'p5']];
  function coState() {
    var v = CNC.view.co;
    if (!v) v = CNC.view.co = { addr: 0, memo: '문 앞에 놓아 주세요', memoEtc: '', coupon: '', point: 0, pay: 'card', card: '한빛카드', inst: '일시불', agree: [false, false, false], err: false };
    return v;
  }
  function coItems(r) {
    if (r.query.now === '1' && CNC.view.buyNow) { var b = CNC.view.buyNow; var p = S.product(b.pid); return [{ key: 'now', pid: b.pid, opt: b.opt, add: b.add, qty: b.qty, li: { name: p.name, img: p.imgSrc, opt: b.opt, unit: p.price + b.add } }]; }
    return S.get().cart.filter(function (c) { return c.checked; }).map(function (c) { return Object.assign({}, c, { li: lineInfo(c) }); });
  }
  function coTotals(items, v) {
    var sub = items.reduce(function (a, c) { return a + c.li.unit * c.qty; }, 0);
    var ship = S.shipFee(sub);
    var cp = COUPONS.filter(function (c) { return c[0] === v.coupon; })[0] || COUPONS[0];
    var disc = cp[2] === 'p5' ? Math.min(30000, Math.floor(sub * 0.05 / 10) * 10) : (sub >= 50000 ? cp[2] : 0);
    var pts = Math.min(v.point, S.get().points, Math.max(0, sub + ship - disc));
    return { sub: sub, ship: ship, disc: disc, point: pts, total: sub + ship - disc - pts };
  }
  CNC.checkoutCtx = function (r) {
    var st = S.get(), v = coState(), items = coItems(r), t = coTotals(items, v);
    var book = D.user.addressBook; var addr = book[v.addr] || st.address;
    var ctx = { v: v, items: items, t: t, addr: addr, st: st };
    ctx.itemsHtml = function (compact) {
      return '<ul class="co-items">' + items.map(function (c) {
        return '<li style="display:grid;grid-template-columns:' + (compact ? '56px' : '72px') + ' minmax(0,1fr) auto;gap:12px;align-items:start;padding:8px 0;border-bottom:1px solid #EEE"><span class="ph" style="height:' + (compact ? 44 : 56) + 'px;display:grid;place-items:center;background:#F7F7F7;border-radius:4px"><img src="' + c.li.img + '" alt="" style="height:' + (compact ? 38 : 48) + 'px;object-fit:contain"></span>' +
          '<span><b style="font-size:14px;line-height:20px;display:block">' + esc(c.li.name) + '</b><span class="muted" style="font-size:13px">' + (c.li.opt ? esc(c.li.opt) + ' · ' : '') + '<span class="num">수량 ' + c.qty + '개</span></span></span><b class="num">' + CNC.won(c.li.unit * c.qty) + '</b></li>';
      }).join('') + '</ul>';
    };
    ctx.addrHtml = function () {
      return '<div class="addr-card" style="border:2px solid var(--c-dark);border-radius:8px;padding:16px 16px;display:flex;justify-content:space-between;gap:12px;align-items:flex-start;background:#fff">' +
        '<div><b>' + esc(addr.name) + '</b> <span class="cat-label">' + esc(addr.label) + (v.addr === 0 ? ' · 기본' : '') + '</span><p style="margin-top:4px">' + esc(addr.line1) + ' ' + esc(addr.line2) + ' <span class="muted num">(' + addr.zip + ')</span></p><p class="muted num">' + addr.phone + '</p></div>' +
        CNC.btn('변경', { cls: 'btn-outline', action: 'addr-book' }) + '</div>';
    };
    ctx.memoHtml = function () {
      var opts = ['문 앞에 놓아 주세요', '경비실에 맡겨 주세요', '배송 전에 연락 주세요', '직접 입력'];
      return '<div class="field"><label for="co-memo">배송 요청 사항</label><select class="select" id="co-memo" data-change="co-memo">' + opts.map(function (o) { return '<option' + (v.memo === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>' +
        (v.memo === '직접 입력' ? '<input class="input" id="co-memo-etc" maxlength="40" placeholder="요청 사항 (40자 이내)" value="' + esc(v.memoEtc) + '" data-input="co-memo-etc">' : '') + '</div>';
    };
    ctx.discountHtml = function () {
      return '<div class="stack-s"><div class="field"><label for="co-coupon">쿠폰</label><select class="select" id="co-coupon" data-change="co-coupon">' + COUPONS.map(function (c) { return '<option value="' + c[0] + '"' + (v.coupon === c[0] ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="co-point">포인트 <span class="muted num" style="font-weight:400">(보유 ' + CNC.n(st.points) + 'P)</span></label><div class="inline"><input class="input grow num" id="co-point" inputmode="numeric" value="' + (v.point || '') + '" placeholder="0" data-change="co-point" style="max-width:200px">' + CNC.btn('전액 사용', { cls: 'btn-outline', action: 'co-point-all' }) + '</div></div></div>';
    };
    var PAYS = [['card', 'credit-card', '신용카드', '할부 가능'], ['bank', 'bank', '계좌이체', '실시간 이체'], ['easy', 'wallet', '간편결제', '등록 카드·계좌']];
    ctx.payHtml = function (cols) {
      return '<fieldset style="border:0;margin:0;padding:0"><legend class="sr-only">결제 수단</legend><div style="display:grid;grid-template-columns:repeat(' + (cols || 3) + ',1fr);gap:8px">' + PAYS.map(function (p) {
        return '<label class="opt-card"><input type="radio" name="pay" value="' + p[0] + '" data-change="co-pay"' + (v.pay === p[0] ? ' checked' : '') + '>' + icon(p[1]) + '<b>' + p[2] + '</b><span class="sub">' + p[3] + '</span></label>';
      }).join('') + '</div></fieldset>' +
      (v.pay === 'card' ? '<div class="inline" style="margin-top:12px"><div class="field grow"><label for="co-card">카드사</label><select class="select" id="co-card" data-change="co-card">' + ['한빛카드', '누리카드', '다온카드'].map(function (c) { return '<option' + (v.card === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
        '<div class="field grow"><label for="co-inst">할부</label><select class="select" id="co-inst" data-change="co-inst">' + ['일시불', '2개월 무이자', '3개월 무이자', '6개월 무이자', '12개월 무이자'].map(function (c) { return '<option' + (v.inst === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div></div>' : '') +
      (v.pay === 'bank' ? '<p class="hint" style="margin-top:8px">등록된 출금 계좌: 한빛은행 ****-3500 · [결제하기]를 누르면 바로 이체됩니다.</p>' : '') +
      (v.pay === 'easy' ? '<p class="hint" style="margin-top:8px">등록된 간편결제: 한빛카드 ****-1935</p>' : '');
    };
    var AG = ['구매 조건 확인 및 결제 진행 동의', '개인정보 수집·이용 동의', '개인정보 제3자 제공 동의(배송사)'];
    ctx.agreeHtml = function () {
      var all = v.agree.every(Boolean);
      return '<div class="agree" id="co-agree"><label class="chk-row" for="co-agree-all" style="font-weight:700;font-size:15px"><input class="chk" type="checkbox" id="co-agree-all" data-role="agree-all" data-change="co-agree-all"' + (all ? ' checked' : '') + (v.err ? ' aria-describedby="co-agree-err"' : '') + '><span>주문 내용을 확인했으며 아래 내용에 모두 동의합니다</span></label>' +
        '<ul style="padding-left:20px">' + AG.map(function (a, i) { return '<li><label class="chk-row" for="co-ag' + i + '"><input class="chk" type="checkbox" id="co-ag' + i + '" data-change="co-agree" data-i="' + i + '"' + (v.agree[i] ? ' checked' : '') + '><span>[필수] ' + a + '</span></label></li>'; }).join('') + '</ul>' +
        '<p class="err" id="co-agree-err"' + (v.err && !all ? '' : ' hidden') + '>' + icon('exclamation') + '<span>필수 동의 3개를 모두 체크해야 결제할 수 있습니다.</span></p></div>';
    };
    ctx.errSummary = function () {
      return '<div class="note-yellow" id="co-err-sum" role="alert" tabindex="-1"' + (v.err && !v.agree.every(Boolean) ? '' : ' hidden') + ' style="margin-bottom:16px"><span class="ic">' + icon('exclamation') + '</span><span class="tx">결제하기 전에 확인해 주세요<ul><li><a href="#co-agree" data-action="co-goto-agree">필수 동의 항목을 체크해 주세요</a></li></ul></span></div>';
    };
    ctx.amountRows = function () {
      return '<dl style="display:grid;grid-template-columns:1fr auto;gap:8px;font-size:14px"><dt>상품 금액</dt><dd class="num" style="text-align:right">' + CNC.won(t.sub) + '</dd><dt>배송비</dt><dd class="num" style="text-align:right">' + (t.ship ? CNC.won(t.ship) : '무료') + '</dd>' +
        '<dt>쿠폰 할인</dt><dd class="num" style="text-align:right">' + (t.disc ? '-' + CNC.won(t.disc) : '0원') + '</dd><dt>포인트</dt><dd class="num" style="text-align:right">' + (t.point ? '-' + CNC.won(t.point) : '0원') + '</dd></dl>';
    };
    ctx.totalHtml = function () { return '<div style="display:flex;justify-content:space-between;align-items:baseline;border-top:1px solid #D0D0D0;margin-top:12px;padding-top:12px"><span style="font-weight:700">최종 결제 금액</span><b class="num" style="font-size:24px;color:var(--c-price);letter-spacing:-.5px">' + CNC.won(t.total) + '</b></div>'; };
    ctx.payBtn = function (cls) { return CNC.btn(CNC.won(t.total) + ' 결제하기', { cls: cls || 'btn-primary btn-xl btn-block', action: 'pay', attrs: items.length ? '' : ' disabled' }); };
    ctx.empty = !items.length;
    return ctx;
  };
  P.checkout = function (r) {
    if (!S.get().user) { CNC.view.loginBack = r.hash; return { redirect: '#/login' }; }
    var ctx = CNC.checkoutCtx(r);
    if (ctx.empty) return { title: '주문서 작성', html: CNC.steps(2) + '<div class="wrap form-page"><h1 class="page-title">주문서 작성</h1><div class="note-yellow" style="margin-top:24px;max-width:800px"><span class="ic">' + icon('exclamation') + '</span><span class="tx">주문할 상품이 없습니다. 장바구니에서 상품을 선택해 주세요.</span></div><p style="margin-top:16px">' + CNC.btn('장바구니로', { href: '#/cart', cls: 'btn-dark btn-l' }) + '</p></div>' };
    return { title: '주문서 작성', html: variant('checkout')(ctx), body: 'no-tabbar co-page' };
  };
  var refreshCo = function () { CNC.refresh(); };
  CNC.changes['co-memo'] = function (el) { coState().memo = el.value; refreshCo(); };
  CNC.inputs['co-memo-etc'] = function (el) { coState().memoEtc = el.value; };
  CNC.changes['co-coupon'] = function (el) { coState().coupon = el.value; refreshCo(); };
  CNC.changes['co-point'] = function (el) { var n = parseInt(String(el.value).replace(/\D/g, ''), 10) || 0; coState().point = Math.min(n, S.get().points); refreshCo(); };
  A['co-point-all'] = function () { coState().point = S.get().points; refreshCo(); };
  CNC.changes['co-pay'] = function (el) { coState().pay = el.value; refreshCo(); };
  CNC.changes['co-card'] = function (el) { coState().card = el.value; };
  CNC.changes['co-inst'] = function (el) { coState().inst = el.value; };
  // 동의 체크는 화면을 다시 그리지 않고 그 자리에서 고친다(체크 표시가 흔들리지 않게)
  function syncAgree() {
    var v = coState(), all = v.agree.every(Boolean);
    var a = document.getElementById('co-agree-all'); if (a) a.checked = all;
    v.agree.forEach(function (x, i) { var c = document.getElementById('co-ag' + i); if (c) c.checked = x; });
    if (all) { var e = document.getElementById('co-agree-err'); if (e) e.hidden = true; var s = document.getElementById('co-err-sum'); if (s) s.hidden = true; v.err = false; }
  }
  CNC.changes['co-agree-all'] = function (el) { var v = coState(); v.agree = [el.checked, el.checked, el.checked]; syncAgree(); };
  CNC.changes['co-agree'] = function (el) { coState().agree[Number(el.getAttribute('data-i'))] = el.checked; syncAgree(); };
  A['co-goto-agree'] = function () { var a = document.getElementById('co-agree-all'); if (a) { a.scrollIntoView({ block: 'center' }); a.focus({ preventScroll: true }); } };
  A['addr-book'] = function () {
    var v = coState();
    CNC.modal({ title: '배송지 선택', sheet: true, body: '<fieldset style="border:0;margin:0;padding:0"><legend class="sr-only">주소록</legend><div class="stack-s">' + D.user.addressBook.map(function (a, i) {
      return '<label class="opt-card" style="align-items:flex-start;text-align:left;min-height:0;padding:16px 16px"><input type="radio" name="ab" value="' + i + '"' + (v.addr === i ? ' checked' : '') + '><b>' + esc(a.label) + (i === 0 ? ' (기본)' : '') + ' · ' + esc(a.name) + '</b><span>' + esc(a.line1) + ' ' + esc(a.line2) + '</span><span class="sub num">' + a.phone + '</span></label>';
    }).join('') + '</div></fieldset>', foot: CNC.btn('취소', { cls: 'btn-ghost btn-l', action: 'modal-close' }) + CNC.btn('이 주소로 배송', { cls: 'btn-dark btn-l', action: 'addr-pick' }) });
  };
  A['addr-pick'] = function () { var c = document.querySelector('input[name=ab]:checked'); if (c) coState().addr = Number(c.value); CNC.closeModal(true); refreshCo(); CNC.toast('배송지를 바꿨습니다'); };
  A.pay = function (el) {
    if (el.disabled) return;
    var r = CNC.parse(), ctx = CNC.checkoutCtx(r), v = ctx.v;
    if (!v.agree.every(Boolean)) {
      v.err = true;
      var s = document.getElementById('co-err-sum'); if (s) s.hidden = false;
      var e = document.getElementById('co-agree-err'); if (e) e.hidden = false;
      if (s) { s.scrollIntoView({ block: 'center' }); s.focus({ preventScroll: true }); }
      return;
    }
    var st = S.get();
    var no = 'C' + S.fmtDate(new Date()).replace(/\./g, '').slice(2) + String(Math.floor(1000 + Math.random() * 8999));
    var payLabel = v.pay === 'card' ? '신용카드(' + v.card + ', ' + v.inst + ')' : v.pay === 'bank' ? '계좌이체' : '간편결제';
    var order = { no: no, date: S.fmtDate(new Date()), ts: Date.now(), status: '결제완료', pay: payLabel, ship: ctx.t.ship,
      items: ctx.items.map(function (c) { return { pid: c.pid || null, name: c.li.name, img: c.li.img, opt: c.li.opt || '', qty: c.qty, price: c.li.unit }; }),
      subtotal: ctx.t.sub, discount: ctx.t.disc, point: ctx.t.point, total: ctx.t.total, address: ctx.addr, memo: v.memo === '직접 입력' ? v.memoEtc : v.memo, fresh: true };
    st.orders.unshift(order);
    st.points = st.points - ctx.t.point + Math.floor(ctx.t.total * 0.01);
    if (r.query.now !== '1') { var keys = ctx.items.map(function (c) { return c.key; }); st.cart = st.cart.filter(function (c) { return keys.indexOf(c.key) < 0; }); }
    S.commit(); CNC.view.co = null; CNC.view.buyNow = null;
    CNC.go('#/order-complete/' + no);
  };

  P.orderComplete = function (r, no) {
    var o = S.get().orders.filter(function (x) { return x.no === no; })[0];
    if (!o) return P.notFound(r);
    var d = new Date(o.ts); var out = new Date(d); out.setDate(out.getDate() + (d.getHours() < 14 ? 0 : 1));
    var html = CNC.steps(4) + '<div class="wrap form-page"><div style="max-width:800px;margin:0 auto" data-role="order-complete">' +
      '<div class="result-hero"><span class="ok">' + icon('check') + '</span><h1 class="page-title">주문이 완료되었습니다</h1><p class="muted" style="margin-top:8px">주문 내역과 배송 상태는 마이페이지 주문조회에서 확인할 수 있습니다.</p></div>' +
      '<div class="panel" style="margin-top:24px"><dl class="kv"><dt>주문번호</dt><dd data-role="order-no">' + o.no + '</dd><dt>주문일</dt><dd>' + o.date + '</dd><dt>결제 금액</dt><dd style="color:var(--c-price)">' + CNC.won(o.total) + '</dd><dt>결제 수단</dt><dd>' + esc(o.pay) + '</dd>' +
        '<dt>배송지</dt><dd>' + esc(o.address.name) + ' · ' + esc(o.address.line1) + ' ' + esc(o.address.line2) + '</dd><dt>예상 출발일</dt><dd>' + S.fmtDate(out) + (out.getDate() === d.getDate() ? ' (오늘 출발)' : '') + '</dd>' +
        '<dt>주문 상품</dt><dd>' + esc(o.items[0].name) + (o.items.length > 1 ? ' 외 ' + (o.items.length - 1) + '건' : '') + '</dd></dl></div>' +
      '<div class="inline" style="margin-top:24px">' + CNC.btn('주문 상세 보기', { href: '#/mypage/orders/' + o.no, cls: 'btn-dark btn-l' }) + CNC.btn('쇼핑 계속', { href: '#/', cls: 'btn-outline btn-l' }) + '</div></div></div>';
    return { title: '주문 완료', html: html };
  };

  // ================= 로그인·회원가입 =================
  P.login = function () {
    var v = CNC.view.login || {};
    if (S.get().user) {
      return { title: '로그인', html: '<div class="wrap form-page"><div class="narrow">' + CNC.crumbs([['홈', '#/'], ['로그인']]) + '<h1 class="page-title" style="margin:8px 0 16px">로그인</h1><div class="panel"><p><b>' + esc(S.get().user.name) + ' 님</b>으로 로그인되어 있습니다.</p><div class="inline" style="margin-top:16px">' + CNC.btn('마이페이지', { href: '#/mypage', cls: 'btn-dark btn-l' }) + CNC.btn('로그아웃', { cls: 'btn-outline btn-l', action: 'logout' }) + '</div></div></div></div>' };
    }
    var html = '<div class="wrap form-page"><div class="narrow">' + CNC.crumbs([['홈', '#/'], ['로그인']]) + '<h1 class="page-title" style="margin:8px 0 16px">로그인</h1>' +
      '<form class="panel stack" data-submit="login" novalidate>' +
        (v.err ? '<div class="note-yellow" role="alert" id="lg-err"><span class="ic">' + icon('exclamation') + '</span><span class="tx">아이디 또는 비밀번호가 맞지 않습니다</span></div>' : '') +
        '<div class="field"><label for="lg-id">아이디</label><input class="input" id="lg-id" name="id" autocomplete="username" value="' + esc(v.id || '') + '"' + (v.err ? ' aria-invalid="true"' : '') + ' data-input="lg-clear"></div>' +
        '<div class="field"><label for="lg-pw">비밀번호</label><input class="input" id="lg-pw" name="pw" type="password" autocomplete="current-password"' + (v.err ? ' aria-invalid="true"' : '') + ' data-input="lg-clear"><p class="hint">샘플 계정: 아이디 <b>seoyun.kim</b> / 비밀번호 <b>demo1234!</b></p></div>' +
        '<label class="chk-row" for="lg-keep"><input class="chk" type="checkbox" id="lg-keep" checked><span>로그인 상태 유지</span></label>' +
        CNC.btn('로그인', { cls: 'btn-primary btn-xl btn-block', type: 'submit' }) +
        '<div class="inline" style="justify-content:center"><button class="text-btn" type="button" data-action="find-id">아이디 찾기</button><span class="muted" aria-hidden="true">|</span><button class="text-btn" type="button" data-action="find-pw">비밀번호 찾기</button><span class="muted" aria-hidden="true">|</span><a class="text-btn" href="#/signup">회원가입</a></div>' +
        '<p class="or">간편 로그인</p><div class="social">' + [['휴대폰 번호', 'smartphone'], ['공동인증서', 'document-signed'], ['간편 비밀번호', 'lock']].map(function (s) { return CNC.btn(s[0], { cls: 'btn-ghost', action: 'login-easy', icon: s[1] }); }).join('') + '</div>' +
      '</form></div></div>';
    return { title: '로그인', html: html };
  };
  CNC.inputs['lg-clear'] = function () {
    // 값을 고치기 시작하면 이전 오류 표시를 지운다(다시 제출하면 새로 판단)
    var v = CNC.view.login; if (v) v.err = false;
    var e = document.getElementById('lg-err'); if (e) e.remove();
    ['lg-id', 'lg-pw'].forEach(function (id) { var x = document.getElementById(id); if (x) x.removeAttribute('aria-invalid'); });
  };
  function doLogin() {
    var st = S.get(); st.user = { id: D.user.id, name: D.user.name }; S.commit(); CNC.view.login = null;
    var back = CNC.view.loginBack || '#/'; CNC.view.loginBack = null; CNC.toast(D.user.name + ' 님, 로그인했습니다'); CNC.go(back);
  }
  CNC.submits.login = function (f) {
    var id = f.id.value.trim(), pw = f.pw.value;
    var member = S.get().members.filter(function (m) { return m.id === id && m.pw === pw; })[0];
    if ((id === D.user.id && pw === D.user.pw) || member) { doLogin(); return; }
    CNC.view.login = { err: true, id: id }; CNC.refresh(); var p = document.getElementById('lg-pw'); if (p) p.focus();
  };
  A['login-easy'] = function () { doLogin(); };
  A['find-id'] = function () { CNC.toast('가입한 휴대폰으로 아이디를 보냈습니다'); };
  A['find-pw'] = function () { CNC.toast('비밀번호 재설정 링크를 보냈습니다'); };

  P.signup = function () {
    var v = CNC.view.su || (CNC.view.su = { f: {}, e: {}, idOk: null, agree: [false, false, false, false] });
    var f = v.f, e = v.e;
    var fld = function (id, label, type, ph, extra, hint) {
      return '<div class="field"><label for="su-' + id + '">' + label + '</label>' + (extra ? '<div class="inline">' : '') + '<input class="input' + (extra ? ' grow' : '') + '" id="su-' + id + '" name="' + id + '" type="' + (type || 'text') + '" placeholder="' + (ph || '') + '" value="' + esc(f[id] || '') + '"' + (e[id] ? ' aria-invalid="true" aria-describedby="su-' + id + '-e"' : '') + ' data-input="su-field" data-f="' + id + '" style="' + (extra ? 'flex:1' : '') + '">' + (extra || '') + (extra ? '</div>' : '') +
        (hint ? '<p class="hint">' + hint + '</p>' : '') + (e[id] ? '<p class="err" id="su-' + id + '-e">' + icon('exclamation') + e[id] + '</p>' : '') + '</div>';
    };
    var AG = ['[필수] 이용약관 동의', '[필수] 개인정보 수집·이용 동의', '[필수] 만 14세 이상입니다', '[선택] 혜택·이벤트 소식 받기'];
    var html = '<div class="wrap form-page"><div class="narrow">' + CNC.crumbs([['홈', '#/'], ['회원가입']]) + '<h1 class="page-title" style="margin:8px 0 16px">회원가입</h1>' +
      '<form class="panel stack" data-submit="signup" novalidate>' +
        fld('name', '이름', 'text', '실명') +
        fld('id', '아이디', 'text', '영문 소문자·숫자 5~16자', CNC.btn('중복 확인', { cls: 'btn-outline', action: 'su-idcheck' }), v.idOk === true ? '<span style="color:var(--c-success);font-weight:700">' + icon('check') + ' 사용할 수 있는 아이디입니다</span>' : '') +
        fld('pw', '비밀번호', 'password', '', null, '영문·숫자·특수문자를 섞어 8자 이상') +
        fld('pw2', '비밀번호 확인', 'password') +
        fld('phone', '휴대폰 번호', 'tel', '010-0000-0000') +
        '<fieldset style="border:0;margin:0;padding:0"><legend class="field-label">약관 동의</legend><label class="chk-row" for="su-all" style="font-weight:700"><input class="chk" type="checkbox" id="su-all" data-change="su-agree-all"' + (v.agree.every(Boolean) ? ' checked' : '') + '><span>전체 동의</span></label>' +
          AG.map(function (a, i) { return '<label class="chk-row" for="su-ag' + i + '" style="padding-left:16px"><input class="chk" type="checkbox" id="su-ag' + i + '" data-change="su-agree" data-i="' + i + '"' + (v.agree[i] ? ' checked' : '') + '><span>' + a + '</span></label>'; }).join('') +
          (e.agree ? '<p class="err" id="su-agree-e">' + icon('exclamation') + e.agree + '</p>' : '') + '</fieldset>' +
        CNC.btn('가입하기', { cls: 'btn-primary btn-xl btn-block', type: 'submit' }) +
      '</form></div></div>';
    return { title: '회원가입', html: html };
  };
  CNC.inputs['su-field'] = function (el) {
    var v = CNC.view.su; var k = el.getAttribute('data-f'); v.f[k] = el.value; if (k === 'id') v.idOk = null;
    if (v.e[k]) { delete v.e[k]; el.removeAttribute('aria-invalid'); var er = document.getElementById('su-' + k + '-e'); if (er) er.remove(); }
  };
  A['su-idcheck'] = function () {
    var v = CNC.view.su, id = (v.f.id || '').trim();
    if (!/^[a-z0-9.]{5,16}$/.test(id)) v.e.id = '아이디는 영문 소문자·숫자 5~16자로 정해 주세요.';
    else if (id === D.user.id || S.get().members.some(function (m) { return m.id === id; })) { v.e.id = '이미 사용 중인 아이디입니다. 다른 아이디를 입력해 주세요.'; v.idOk = false; }
    else { delete v.e.id; v.idOk = true; }
    CNC.refresh();
  };
  CNC.changes['su-agree-all'] = function (el) { CNC.view.su.agree = [el.checked, el.checked, el.checked, el.checked]; if (el.checked) delete CNC.view.su.e.agree; CNC.refresh(); };
  CNC.changes['su-agree'] = function (el) { var v = CNC.view.su; v.agree[Number(el.getAttribute('data-i'))] = el.checked; if (v.agree.slice(0, 3).every(Boolean)) delete v.e.agree; CNC.refresh(); };
  CNC.submits.signup = function () {
    var v = CNC.view.su, f = v.f, e = v.e = {};
    if (!(f.name || '').trim()) e.name = '이름을 입력해 주세요.';
    if (!/^[a-z0-9.]{5,16}$/.test((f.id || '').trim())) e.id = '아이디는 영문 소문자·숫자 5~16자로 정해 주세요.';
    else if (f.id.trim() === D.user.id || S.get().members.some(function (m) { return m.id === f.id.trim(); })) e.id = '이미 사용 중인 아이디입니다. 다른 아이디를 입력해 주세요.';
    else if (v.idOk !== true) e.id = '[중복 확인]을 눌러 아이디를 확인해 주세요.';
    if (!/^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(f.pw || '')) e.pw = '영문·숫자·특수문자를 섞어 8자 이상으로 정해 주세요.';
    if ((f.pw2 || '') !== (f.pw || '') || !f.pw2) e.pw2 = '비밀번호가 같지 않습니다.';
    if (!/^01\d-?\d{3,4}-?\d{4}$/.test((f.phone || '').trim())) e.phone = '휴대폰 번호를 010-0000-0000 형식으로 입력해 주세요.';
    if (!v.agree.slice(0, 3).every(Boolean)) e.agree = '필수 약관 3개에 동의해 주세요.';
    if (Object.keys(e).length) { CNC.refresh(); var first = document.querySelector('[aria-invalid=true]') || document.getElementById('su-all'); if (first) first.focus(); return; }
    S.get().members.push({ id: f.id.trim(), pw: f.pw, name: f.name.trim() }); S.commit();
    CNC.view.suDone = f.name.trim(); CNC.view.su = null; CNC.go('#/signup/done');
  };
  P.signupDone = function () {
    var nm = CNC.view.suDone || '회원';
    return { title: '가입 완료', html: '<div class="wrap form-page"><div class="narrow"><div class="result-hero" style="margin-top:24px"><span class="ok">' + icon('check') + '</span><h1 class="page-title">가입이 완료되었습니다</h1><p class="muted" style="margin-top:8px">' + esc(nm) + ' 님, 코어앤칩 회원이 되신 것을 환영합니다. 첫 구매 5% 할인 쿠폰을 드렸습니다.</p></div>' +
      '<div class="inline" style="margin-top:24px">' + CNC.btn('로그인', { href: '#/login', cls: 'btn-dark btn-l' }) + CNC.btn('메인으로', { href: '#/', cls: 'btn-outline btn-l' }) + '</div></div></div>' };
  };

  // ================= 마이페이지(공통 계산 + 안별 배치) =================
  var STATUS_CLS = { '결제완료': 'st-pay', '배송준비': 'st-prep', '배송중': 'st-ship', '배송완료': 'st-done', '구매확정': 'st-done', '취소 요청': 'st-claim', '반품 접수': 'st-claim', '교환 접수': 'st-claim' };
  CNC.statusBadge = function (s, role) { return '<span class="ord-status ' + (STATUS_CLS[s] || '') + '"><span' + (role ? ' data-role="order-status"' : '') + '>' + s + '</span></span>'; };
  CNC.claimable = function (o) {
    if (o.status === '결제완료' || o.status === '배송준비') return ['cancel'];
    if (o.status === '배송완료') return ['return', 'exchange'];
    return [];
  };
  CNC.CLAIM_LABEL = { cancel: '취소', 'return': '반품', exchange: '교환' };
  CNC.itemInfo = function (it) { var p = it.pid ? S.product(it.pid) : null; return { name: it.name || (p ? p.name : ''), img: it.img || (p ? p.imgSrc : 'assets/img/promo-pc-builder.webp'), href: p ? '#/product/' + p.id : '#/mypage/quotes', p: p }; };
  CNC.MY_MENU = [['orders', '주문조회', '#/mypage'], ['claims', '취소·반품·교환 내역', '#/mypage/claims'], ['quotes', '견적함', '#/mypage/quotes'], ['reviews', '내 후기', '#/mypage/reviews'], ['wish', '찜한 상품', '#/mypage/wish'], ['address', '배송지 관리', '#/mypage/address'], ['profile', '회원정보', '#/mypage/profile']];
  function needLogin(r) { if (!S.get().user) { CNC.view.loginBack = r.hash; return { redirect: '#/login' }; } return null; }
  CNC.myCtx = function (r) {
    var st = S.get(), period = CNC.view.period || 3, now = Date.now();
    var all = st.orders.slice().sort(function (a, b) { return b.ts - a.ts; });
    var inPeriod = all.filter(function (o) { return now - o.ts <= period * 31 * 86400000; });
    var statusFilter = CNC.view.stFilter || '';
    var list = statusFilter ? inPeriod.filter(function (o) { return (statusFilter === '취소·반품·교환' ? STATUS_CLS[o.status] === 'st-claim' : statusFilter === '배송완료' ? (o.status === '배송완료' || o.status === '구매확정') : o.status === statusFilter); }) : inPeriod;
    var counts = { '결제완료': 0, '배송준비': 0, '배송중': 0, '배송완료': 0, '취소·반품·교환': 0 };
    inPeriod.forEach(function (o) { if (STATUS_CLS[o.status] === 'st-claim') counts['취소·반품·교환']++; else if (counts[o.status] !== undefined) counts[o.status]++; else if (o.status === '구매확정') counts['배송완료']++; });
    return { st: st, period: period, list: list, all: all, counts: counts, statusFilter: statusFilter, user: st.user };
  };
  A.period = function (el) { CNC.view.period = Number(el.getAttribute('data-p')); CNC.refresh(); };
  A['st-filter'] = function (el) { var s = el.getAttribute('data-s'); CNC.view.stFilter = s && CNC.view.stFilter !== s ? s : ''; CNC.refresh(); };
  CNC.changes.period = function (el) { CNC.view.period = Number(el.value); CNC.refresh(); };
  P.mypage = function (r) { var g = needLogin(r); if (g) return g; var V = variant('mypage'); return { title: '주문조회', html: V.list(CNC.myCtx(r)) }; };
  P.orderDetail = function (r, no) {
    var g = needLogin(r); if (g) return g;
    var o = S.get().orders.filter(function (x) { return x.no === no; })[0]; if (!o) return P.notFound(r);
    var claim = S.get().claims.filter(function (c) { return c.order === no; }).slice(-1)[0];
    return { title: '주문 상세', html: variant('mypage').detail({ o: o, claim: claim, st: S.get() }) };
  };
  CNC.trackStage = function (o) { return { '결제완료': 0, '배송준비': 1, '배송중': 2, '배송완료': 3, '구매확정': 3 }[o.status]; };
  CNC.trackHtml = function (o) {
    var stage = CNC.trackStage(o); var steps = [['결제완료', 'credit-card'], ['배송준비', 'box'], ['배송중', 'truck-side'], ['배송완료', 'home']];
    if (stage === undefined) return '<p class="muted">' + o.status + ' 상태로 배송 단계가 멈췄습니다.</p>';
    return '<ol class="track" aria-label="배송 단계">' + steps.map(function (s, i) { return '<li class="' + (i <= stage ? 'done' : '') + (i === stage ? ' cur' : '') + '"' + (i === stage ? ' aria-current="step"' : '') + '><span class="d">' + icon(i <= stage ? 'check' : s[1]) + '</span>' + s[0] + (i === stage ? '<small>현재 단계</small>' : '') + '</li>'; }).join('') + '</ol>';
  };
  CNC.claimButtons = function (o, cls) {
    var can = CNC.claimable(o);
    if (!can.length) return '';
    return can.map(function (t) { return CNC.btn(CNC.CLAIM_LABEL[t] + ' 신청', { href: '#/mypage/claim/' + o.no + '?type=' + t, cls: cls || 'btn-outline', attrs: t === 'cancel' ? ' data-action="claim-cancel"' : ' data-action="claim-' + t + '"' }); }).join('');
  };
  A['claim-cancel'] = function (el) { CNC.go(el.getAttribute('href')); };
  A['claim-return'] = A['claim-cancel']; A['claim-exchange'] = A['claim-cancel'];

  // 취소·반품·교환 신청
  // 신청 금액 요약 — 취소: 상품 + (전체 취소면) 배송비 환불 / 반품: 상품 − 반품 배송비 / 교환: 상품 금액 변동 없음, 왕복 배송비만 결제
  function claimSum(type, refund, fee, o, selItems) {
    var row = function (k, v) { return '<dt>' + k + '</dt><dd class="num">' + v + '</dd>'; }, rows, total, totalLbl, note;
    if (type === 'cancel') {
      var shipBack = selItems.length === o.items.length ? (o.ship || 0) : 0;
      rows = row('환불 상품 금액', CNC.won(refund)) + row('배송비 환불', shipBack ? CNC.won(shipBack) : '없음');
      total = refund + shipBack; totalLbl = '환불 예정 금액'; note = '환불은 주문 때 결제한 수단으로 3영업일 안에 처리됩니다.';
    } else if (type === 'return') {
      rows = row('환불 상품 금액', CNC.won(refund)) + row('반품 배송비 차감', fee ? '−' + CNC.won(fee) : '없음 (판매자 부담)');
      total = Math.max(0, refund - fee); totalLbl = '환불 예정 금액'; note = '환불은 주문 때 결제한 수단으로 상품 회수 후 3영업일 안에 처리됩니다.';
    } else {
      rows = row('교환 상품', '같은 상품 · 금액 변동 없음') + row('교환 왕복 배송비', fee ? CNC.won(fee) : '없음 (판매자 부담)');
      total = fee; totalLbl = '추가 결제 금액'; note = fee ? '교환 왕복 배송비는 상품 회수 후 주문 때 결제한 수단으로 결제됩니다.' : '불량·배송 지연 교환은 배송비를 받지 않습니다.';
    }
    return '<div class="sum-box" style="position:static"><dl>' + rows + '</dl><div class="total"><span>' + totalLbl + '</span><b class="num">' + CNC.won(total) + '</b></div><p class="free-note">' + note + '</p></div>';
  }
  P.claim = function (r, no) {
    var g = needLogin(r); if (g) return g;
    var o = S.get().orders.filter(function (x) { return x.no === no; })[0]; if (!o) return P.notFound(r);
    var can = CNC.claimable(o); var type = r.query.type && can.indexOf(r.query.type) >= 0 ? r.query.type : can[0];
    var V = variant('mypage');
    if (!type) return { title: '신청할 수 없는 주문', html: V.shell('orders', '취소·반품·교환 신청', '<div class="panel"><p>' + CNC.statusBadge(o.status) + ' 상태의 주문은 지금 신청할 수 없습니다.</p><p class="muted" style="margin-top:8px">배송 중인 주문은 받은 뒤 반품·교환을 신청할 수 있습니다.</p><p style="margin-top:16px">' + CNC.btn('주문 상세로', { href: '#/mypage/orders/' + no, cls: 'btn-dark btn-l' }) + '</p></div>', [['주문 상세', '#/mypage/orders/' + no]]) };
    var cv = CNC.view.claim;
    if (!cv || cv.no !== no || cv.type !== type) cv = CNC.view.claim = { no: no, type: type, sel: o.items.map(function () { return true; }), reason: '', etc: '', pickup: 'pickup', exOpt: '', err: {} };
    var lbl = CNC.CLAIM_LABEL[type];
    var reasons = ['단순 변심', '상품 불량', '배송 지연', '다른 상품 잘못 주문', '기타'];
    var selItems = o.items.filter(function (it, i) { return cv.sel[i]; });
    var refund = selItems.reduce(function (a, it) { return a + it.price * it.qty; }, 0);
    var fee = type === 'cancel' ? 0 : cv.reason === '상품 불량' || cv.reason === '배송 지연' ? 0 : 6000;
    var html = '<div class="panel"><div class="chip-row" role="tablist" aria-label="신청 종류">' + ['cancel', 'return', 'exchange'].map(function (t) {
        var ok = can.indexOf(t) >= 0;
        return ok ? '<a class="chip" role="tab" href="#/mypage/claim/' + no + '?type=' + t + '" aria-selected="' + (t === type) + '"' + (t === type ? ' aria-current="page"' : '') + '><span class="btn-face">' + CNC.CLAIM_LABEL[t] + ' 신청</span></a>' : '';
      }).join('') + '</div>' +
      '<p class="muted" style="margin-top:8px">주문번호 <b class="num">' + no + '</b> · ' + o.date + ' · 현재 ' + o.status + '</p></div>' +
      '<form class="panel stack" data-submit="claim" novalidate><h2>' + lbl + '할 상품</h2><ul>' + o.items.map(function (it, i) {
        var ii = CNC.itemInfo(it);
        return '<li style="display:grid;grid-template-columns:32px 64px 1fr auto;gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid #EEE"><input class="chk" type="checkbox" id="cs-' + i + '" data-change="claim-item" data-i="' + i + '"' + (cv.sel[i] ? ' checked' : '') + ' aria-label="' + esc(ii.name) + ' 선택"><span style="height:48px;display:grid;place-items:center;background:#F7F7F7;border-radius:4px"><img src="' + ii.img + '" alt="" style="height:40px;object-fit:contain"></span><span><b>' + esc(ii.name) + '</b><br><span class="muted" style="font-size:13px">' + (it.opt ? esc(it.opt) + ' · ' : '') + '<span class="num">수량 ' + it.qty + '개</span></span></span><b class="num">' + CNC.won(it.price * it.qty) + '</b></li>';
      }).join('') + '</ul>' + (cv.err.items ? '<p class="err">' + icon('exclamation') + cv.err.items + '</p>' : '') +
      '<div class="field"><label for="cl-reason">' + lbl + ' 사유</label><select class="select" id="cl-reason" data-role="claim-reason" data-change="claim-reason"' + (cv.err.reason ? ' aria-invalid="true" aria-describedby="cl-reason-e"' : '') + '><option value="">사유를 선택하세요</option>' + reasons.map(function (x) { return '<option value="' + x + '"' + (cv.reason === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>' +
        '<p class="err" id="cl-reason-e"' + (cv.err.reason ? '' : ' hidden') + '>' + icon('exclamation') + '<span>' + lbl + ' 사유를 선택해 주세요.</span></p>' +
        '<textarea class="textarea" id="cl-etc" placeholder="사유를 자세히 적어 주세요" maxlength="200" data-input="claim-etc"' + (cv.reason === '기타' ? '' : ' hidden') + '>' + esc(cv.etc) + '</textarea></div>' +
      (type !== 'cancel' ? '<fieldset style="border:0;margin:0;padding:0"><legend class="field-label" style="margin-bottom:8px">수거 방법</legend><div class="slot-cards">' +
        [['pickup', 'truck-side', '택배 수거', '2~3일 안에 기사 방문'], ['self', 'paper-plane', '직접 발송', '안내 주소로 보내기']].map(function (x) { return '<label class="opt-card"><input type="radio" name="pickup" value="' + x[0] + '" data-change="claim-pickup"' + (cv.pickup === x[0] ? ' checked' : '') + '>' + icon(x[1]) + '<b>' + x[2] + '</b><span class="sub">' + x[3] + '</span></label>'; }).join('') + '</div></fieldset>' : '') +
      (type === 'exchange' ? '<div class="field"><label for="cl-ex">교환 받을 옵션</label><select class="select" id="cl-ex" data-change="claim-ex"><option value="">같은 옵션으로 교환</option>' + selItems.map(function (it) { var p = it.pid ? S.product(it.pid) : null; return p && p.options.length ? p.options[0].values.filter(function (x) { return !x.soldout; }).map(function (x) { return '<option' + (cv.exOpt === x.v ? ' selected' : '') + '>' + x.v + '</option>'; }).join('') : ''; }).join('') + '</select></div>' : '') +
      claimSum(type, refund, fee, o, selItems) +
      '<div class="inline">' + CNC.btn('돌아가기', { href: '#/mypage/orders/' + no, cls: 'btn-ghost btn-l' }) + CNC.btn(lbl + ' 신청', { cls: 'btn-dark btn-l', action: 'claim-submit' }) + '</div></form>';
    return { title: lbl + ' 신청', html: V.shell('orders', lbl + ' 신청', html, [['주문 상세', '#/mypage/orders/' + no]]) };
  };
  CNC.changes['claim-item'] = function (el) { var cv = CNC.view.claim; cv.sel[Number(el.getAttribute('data-i'))] = el.checked; if (cv.sel.some(Boolean)) delete cv.err.items; CNC.refresh(); };
  CNC.changes['claim-reason'] = function (el) {
    var cv = CNC.view.claim; cv.reason = el.value;
    // 화면을 다시 그리지 않고 그 자리에서 고친다
    var e = document.getElementById('cl-reason-e'); if (el.value && e) { e.hidden = true; el.removeAttribute('aria-invalid'); delete cv.err.reason; }
    var t = document.getElementById('cl-etc'); if (t) t.hidden = el.value !== '기타';
    if (cv.type !== 'cancel') CNC.refresh();
  };
  CNC.inputs['claim-etc'] = function (el) { CNC.view.claim.etc = el.value; };
  CNC.changes['claim-pickup'] = function (el) { CNC.view.claim.pickup = el.value; CNC.refresh(); };
  CNC.changes['claim-ex'] = function (el) { CNC.view.claim.exOpt = el.value; };
  CNC.submits.claim = function () { A['claim-submit'](); };
  A['claim-submit'] = function () {
    var cv = CNC.view.claim; if (!cv) return;
    var sel = document.getElementById('cl-reason'); if (sel) cv.reason = sel.value;
    cv.err = {};
    if (!cv.sel.some(Boolean)) cv.err.items = '신청할 상품을 하나 이상 선택해 주세요.';
    if (!cv.reason) cv.err.reason = 'x';
    if (cv.reason === '기타' && !cv.etc.trim()) cv.err.reason = 'x';
    if (Object.keys(cv.err).length) {
      if (cv.err.items) { CNC.refresh(); return; }
      var e = document.getElementById('cl-reason-e'); if (e) { e.hidden = false; } if (sel) { sel.setAttribute('aria-invalid', 'true'); sel.focus(); }
      return;
    }
    var lbl = CNC.CLAIM_LABEL[cv.type];
    CNC.confirm(lbl + ' 신청', '신청 후에는 되돌릴 수 없습니다. ' + lbl + ' 신청할까요?', lbl + ' 신청', function () {
      var st = S.get(), o = st.orders.filter(function (x) { return x.no === cv.no; })[0];
      var cno = 'R' + S.fmtDate(new Date()).replace(/\./g, '').slice(2) + String(Math.floor(1000 + Math.random() * 8999));
      var newStatus = { cancel: '취소 요청', 'return': '반품 접수', exchange: '교환 접수' }[cv.type];
      st.claims.push({ no: cno, order: cv.no, type: cv.type, status: newStatus, reason: cv.reason + (cv.reason === '기타' ? ' — ' + cv.etc : ''), items: o.items.filter(function (it, i) { return cv.sel[i]; }).map(function (it) { return CNC.itemInfo(it).name; }), date: S.fmtDate(new Date()), ts: Date.now(), pickup: cv.pickup, prev: o.status });
      o.status = newStatus; S.commit(); CNC.view.claim = null;
      CNC.go('#/mypage/claim-done/' + cno);
    });
  };
  P.claimDone = function (r, cno) {
    var g = needLogin(r); if (g) return g;
    var c = S.get().claims.filter(function (x) { return x.no === cno; })[0]; if (!c) return P.notFound(r);
    var lbl = CNC.CLAIM_LABEL[c.type];
    var next = { cancel: ['출고 전이면 바로 취소되고, 출고 후라면 반송 후 환불됩니다.', '환불은 3영업일 안에 결제 수단으로 처리됩니다.'], 'return': ['택배 기사가 2~3일 안에 상품을 수거합니다.', '상품 확인 후 환불 금액을 안내드립니다.'], exchange: ['택배 기사가 2~3일 안에 상품을 수거합니다.', '상품 확인 후 새 상품을 보내 드립니다.'] }[c.type];
    var html = '<div class="panel"><div class="result-hero"><span class="ok">' + icon('check') + '</span><h1 class="page-title">' + lbl + ' 신청이 접수되었습니다</h1></div>' +
      '<dl class="kv" style="margin-top:16px"><dt>신청번호</dt><dd>' + c.no + '</dd><dt>주문번호</dt><dd>' + c.order + '</dd><dt>신청 상품</dt><dd>' + esc(c.items.join(', ')) + '</dd><dt>사유</dt><dd>' + esc(c.reason) + '</dd><dt>처리 상태</dt><dd>' + c.status + '</dd></dl>' +
      '<h2 style="margin-top:24px;font-size:16px">다음 절차</h2><ol style="list-style:decimal;padding-left:20px;margin-top:8px">' + next.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>' +
      '<div class="inline" style="margin-top:24px">' + CNC.btn('주문 상세 보기', { href: '#/mypage/orders/' + c.order, cls: 'btn-dark btn-l', attrs: ' data-action="view-order"' }) + CNC.btn('신청 내역', { href: '#/mypage/claims', cls: 'btn-outline btn-l' }) + '</div></div>';
    return { title: lbl + ' 신청 완료', html: variant('mypage').shell('claims', null, html, [['취소·반품·교환 내역', '#/mypage/claims']]) };
  };
  A['view-order'] = function (el) { CNC.go(el.getAttribute('href')); };

  P.my_claims = function (r) {
    var g = needLogin(r); if (g) return g;
    var list = S.get().claims.slice().reverse();
    var html = list.length ? '<div class="panel" style="padding:0;overflow-x:auto"><table class="tbl"><thead><tr><th>신청일</th><th>신청번호</th><th>종류</th><th>상품</th><th>상태</th><th></th></tr></thead><tbody>' + list.map(function (c) {
      return '<tr><td class="num">' + c.date + '</td><td class="num">' + c.no + '</td><td>' + CNC.CLAIM_LABEL[c.type] + '</td><td>' + esc(c.items.join(', ')) + '</td><td>' + CNC.statusBadge(c.status) + '</td><td><a class="link-plain" href="#/mypage/orders/' + c.order + '">주문 상세</a></td></tr>';
    }).join('') + '</tbody></table></div>' : '<div class="panel"><p>최근 취소·반품·교환 신청 내역이 없습니다.</p><p class="muted" style="margin-top:4px">주문 상세에서 [취소 신청]·[반품 신청]·[교환 신청]을 누르면 여기에 쌓입니다.</p><p style="margin-top:16px">' + CNC.btn('주문조회로', { href: '#/mypage', cls: 'btn-dark btn-l' }) + '</p></div>';
    return { title: '취소·반품·교환 내역', html: variant('mypage').shell('claims', '취소·반품·교환 내역', html) };
  };
  P.my_quotes = function (r) {
    var g = needLogin(r); if (g) return g;
    var list = S.get().quotes.slice().reverse();
    var html = list.length ? list.map(function (q) {
      return '<div class="panel"><div class="inline" style="justify-content:space-between"><div><b class="num">' + q.no + '</b> <span class="muted num">' + q.date + '</span><p style="margin-top:4px">' + esc(q.names.join(' · ')) + '</p></div><b class="num" style="font-size:20px">' + CNC.won(q.total) + '</b></div>' +
        '<p class="muted num" style="margin-top:8px">예상 소비전력 ' + q.watt + 'W · ' + (q.ok ? '호환성 확인 완료' : '호환성 경고 ' + q.warn + '건') + '</p>' +
        '<div class="inline" style="margin-top:12px">' + CNC.btn('견적 불러오기', { cls: 'btn-outline', action: 'quote-load', attrs: ' data-no="' + q.no + '"' }) + CNC.btn('장바구니 담기', { cls: 'btn-primary', action: 'quote-cart', attrs: ' data-no="' + q.no + '"' + (q.ok ? '' : ' disabled') }) + CNC.btn('삭제', { cls: 'btn-ghost', action: 'quote-del', attrs: ' data-no="' + q.no + '"' }) + '</div></div>';
    }).join('') : '<div class="panel"><p>저장한 견적이 없습니다.</p><p style="margin-top:16px">' + CNC.btn('조립PC 견적 만들기', { href: '#/pc-builder', cls: 'btn-dark btn-l' }) + '</p></div>';
    return { title: '견적함', html: variant('mypage').shell('quotes', '견적함', html) };
  };
  A['quote-del'] = function (el) { var no = el.getAttribute('data-no'); CNC.confirm('견적 삭제', '견적 ' + no + '을(를) 삭제할까요?', '삭제', function () { var st = S.get(); st.quotes = st.quotes.filter(function (q) { return q.no !== no; }); S.commit(); CNC.refresh(); }); };
  P.my_reviews = function (r) {
    var g = needLogin(r); if (g) return g;
    var st = S.get(), mine = [];
    Object.keys(st.reviewsAdded).forEach(function (pid) { st.reviewsAdded[pid].forEach(function (x) { mine.push(Object.assign({ pid: pid }, x)); }); });
    mine.sort(function (a, b) { return b.ts - a.ts; });
    var done = {}; mine.forEach(function (m) { done[m.pid] = 1; });
    var writable = []; st.orders.forEach(function (o) { if (o.status === '배송완료' || o.status === '구매확정') o.items.forEach(function (it) { if (it.pid && !done[it.pid] && writable.indexOf(it.pid) < 0) writable.push(it.pid); }); });
    var html = '<div class="panel"><h2>작성 가능한 후기 <span class="num muted">' + writable.length + '</span></h2>' + (writable.length ? '<ul>' + writable.map(function (pid) { var p = S.product(pid); return '<li style="display:grid;grid-template-columns:64px 1fr auto;gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid #EEE"><img src="' + p.imgSrc + '" alt="" style="height:48px;object-fit:contain;background:#F7F7F7;border-radius:4px"><b>' + esc(p.name) + '</b>' + CNC.btn('후기 쓰기', { href: '#/product/' + pid + '?tab=reviews', cls: 'btn-outline' }) + '</li>'; }).join('') + '</ul>' : '<p class="muted">배송완료된 상품의 후기를 모두 작성했습니다.</p>') + '</div>' +
      '<div class="panel"><h2>내가 쓴 후기 <span class="num muted">' + mine.length + '</span></h2>' + (mine.length ? '<ul class="rv-list" style="margin:0">' + mine.map(function (x) { var p = S.product(x.pid); return '<li><div class="top">' + CNC.stars(x.stars) + '<span>' + x.date + '</span><a class="link-plain" href="#/product/' + x.pid + '?tab=reviews">' + esc(p.name) + '</a></div><h3>' + esc(x.title) + '</h3><p>' + esc(x.text) + '</p></li>'; }).join('') + '</ul>' : '<p class="muted">아직 쓴 후기가 없습니다.</p>') + '</div>';
    return { title: '내 후기', html: variant('mypage').shell('reviews', '내 후기', html) };
  };
  P.my_wish = function (r) {
    var g = needLogin(r); if (g) return g;
    var list = S.get().wish.map(S.product).filter(Boolean);
    var html = list.length ? '<div class="cards-grid" style="grid-template-columns:repeat(auto-fill,minmax(160px,1fr))">' + list.map(function (p) { return CNC.card(p); }).join('') + '</div>' : '<div class="panel"><p>찜한 상품이 없습니다. 상품의 하트를 누르면 여기에 모입니다.</p></div>';
    return { title: '찜한 상품', html: variant('mypage').shell('wish', '찜한 상품', html) };
  };
  P.my_address = function (r) {
    var g = needLogin(r); if (g) return g;
    var st = S.get();
    var html = '<div class="stack-s">' + D.user.addressBook.map(function (a, i) {
      var isDef = st.address.line1 === a.line1;
      return '<div class="panel" style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap"><div><b>' + esc(a.label) + ' · ' + esc(a.name) + '</b>' + (isDef ? ' <span class="cat-label pin">기본 배송지</span>' : '') + '<p style="margin-top:4px">' + esc(a.line1) + ' ' + esc(a.line2) + ' <span class="muted num">(' + a.zip + ')</span></p><p class="muted num">' + a.phone + '</p></div>' +
        (isDef ? '' : CNC.btn('기본 배송지로', { cls: 'btn-outline', action: 'addr-default', attrs: ' data-i="' + i + '"' })) + '</div>';
    }).join('') + '</div>';
    return { title: '배송지 관리', html: variant('mypage').shell('address', '배송지 관리', html) };
  };
  A['addr-default'] = function (el) { var st = S.get(); st.address = D.user.addressBook[Number(el.getAttribute('data-i'))]; S.commit(); CNC.refresh(); CNC.toast('기본 배송지를 바꿨습니다'); };
  P.my_profile = function (r) {
    var g = needLogin(r); if (g) return g;
    var html = '<form class="panel stack" data-submit="profile" style="max-width:560px"><div class="field"><label for="pf-name">이름</label><input class="input" id="pf-name" value="' + esc(D.user.name) + '" readonly></div>' +
      '<div class="field"><label for="pf-id">아이디</label><input class="input" id="pf-id" value="' + D.user.id + '" readonly></div>' +
      '<div class="field"><label for="pf-phone">휴대폰 번호</label><input class="input num" id="pf-phone" value="' + D.user.phone + '"></div>' +
      '<label class="chk-row" for="pf-mkt"><input class="chk" type="checkbox" id="pf-mkt" checked><span>혜택·이벤트 소식 받기</span></label>' +
      '<p class="muted">회원 등급 <b>' + D.user.grade + '</b> · 보유 포인트 <b class="num">' + CNC.n(S.get().points) + 'P</b></p>' +
      '<div>' + CNC.btn('저장', { cls: 'btn-dark btn-l', type: 'submit' }) + '</div></form>';
    return { title: '회원정보', html: variant('mypage').shell('profile', '회원정보', html) };
  };
  CNC.submits.profile = function () { CNC.toast('회원정보를 저장했습니다'); };

  // ================= 404 =================
  P.notFound = function () {
    return { title: '페이지를 찾을 수 없습니다', html: '<section class="nf"><div class="wrap"><h1>페이지를 찾을 수 없습니다</h1><p>주소가 바뀌었거나 없는 화면입니다. 검색하거나 메인에서 다시 찾아 주세요.</p>' +
      CNC.searchBox('', 'q-404').replace('data-role="site-search"', '') + '<p style="margin-top:16px">' + CNC.btn('메인으로', { href: '#/', cls: 'btn-outline' }) + '</p></div></section>' };
  };
})();
