/* 공통 UI — 헤더·푸터·퀵메뉴·하단 탭·카드·목록 행·팝업·토스트, 그리고 화면 등록부. */
(function () {
  'use strict';
  var D = window.CNC_DATA, S = window.CNC_STORE;
  var CNC = window.CNC = { pages: {}, actions: {}, changes: {}, inputs: {}, submits: {}, view: {} };

  var esc = CNC.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  var icon = CNC.icon = function (n, cls) { return '<i class="fi fi-' + n + (cls ? ' ' + cls : '') + '" aria-hidden="true"></i>'; };
  CNC.n = function (v) { return Number(v || 0).toLocaleString('ko-KR'); };
  CNC.won = function (v) { return CNC.n(v) + '원'; };
  CNC.wonHtml = function (v) { return CNC.n(v) + '<small>원</small>'; };
  CNC.stars = function (avg, cls) {
    var pct = Math.max(0, Math.min(100, Math.round((avg / 5) * 1000) / 10));
    return '<span class="stars ' + (cls || '') + '" role="img" aria-label="별점 5점 중 ' + avg + '점"><i style="width:' + pct + '%"></i></span>';
  };
  CNC.img = function (p) { return 'assets/img/' + (p.img || p) + '.webp'; };
  CNC.catOf = function (slug) { for (var i = 0; i < D.categories.length; i++) if (D.categories[i].slug === slug) return D.categories[i]; return null; };
  CNC.btn = function (label, opt) {
    opt = opt || {};
    var tag = opt.href ? 'a' : 'button';
    var attrs = (opt.href ? ' href="' + opt.href + '"' : ' type="' + (opt.type || 'button') + '"') +
      (opt.action ? ' data-action="' + opt.action + '"' : '') + (opt.attrs || '');
    return '<' + tag + ' class="btn ' + (opt.cls || 'btn-primary') + '"' + attrs + '><span class="btn-face" data-role="btn-face">' +
      (opt.icon ? icon(opt.icon) : '') + (label ? '<span class="label">' + label + '</span>' : '') + '</span></' + tag + '>';
  };
  CNC.crumbs = function (list) {
    var out = '<nav class="crumbs" aria-label="현재 위치" data-role="breadcrumb">';
    list.forEach(function (c, i) {
      if (i) out += '<span class="sl" aria-hidden="true">/</span>';
      out += c[1] ? '<a href="' + c[1] + '">' + (i === 0 ? icon('home') : '') + esc(c[0]) + '</a>' : '<span aria-current="page">' + esc(c[0]) + '</span>';
    });
    return out + '</nav>';
  };

  // ---------- 헤더 ----------
  var NAV_MAIN = [['노트북', '#/category/notebook'], ['데스크톱', '#/category/desktop'], ['모니터', '#/category/monitor'], ['PC부품', '#/category/parts'], ['키보드·마우스', '#/category/keyboard-mouse'], ['주변기기', '#/category/accessories']];
  var NAV_SUB = [['기획전', '#/event/new-semester'], ['특가', '#/deals'], ['조립PC 견적', '#/pc-builder'], ['출장·AS', '#/service/visit'], ['고객센터', '#/cs']];
  CNC.NAV_MAIN = NAV_MAIN; CNC.NAV_SUB = NAV_SUB;

  function navActive(route) {
    var p = route.path;
    if (p.indexOf('/category/') === 0) return '#' + p;
    if (p.indexOf('/product/') === 0) { var pr = S.product(p.split('/')[2]); return pr ? '#/category/' + pr.cat : ''; }
    if (p.indexOf('/event/') === 0) return '#/event/new-semester';
    if (p === '/deals') return '#/deals';
    if (p === '/pc-builder') return '#/pc-builder';
    if (p.indexOf('/service') === 0) return '#/service/visit';
    if (p.indexOf('/cs') === 0) return '#/cs';
    return '';
  }

  function searchBox(q, id) {
    return '<form class="site-search" role="search" data-role="site-search" data-submit="search">' +
      '<label class="sr-only" for="' + id + '">상품 검색</label>' +
      '<input id="' + id + '" name="q" type="search" autocomplete="off" placeholder="노트북, 모니터, 부품 검색" value="' + esc(q || '') + '" data-input="suggest">' +
      '<button class="icon-btn search-go" type="submit" aria-label="검색">' + icon('search') + '</button>' +
      '<div class="search-suggest" hidden></div></form>';
  }
  CNC.searchBox = searchBox;

  CNC.subHref = function (slug, s) { return s === '조립PC' ? '#/pc-builder' : '#/category/' + slug + '?sub=' + encodeURIComponent(s); };
  CNC.isMobile = function () { return window.innerWidth < 900; };
  CNC.header = function (route) {
    var st = S.get(), user = st.user, cnt = S.cartCount(), act = navActive(route), q = route.path === '/search' ? route.query.q : '';
    var acct = user
      ? '<a class="hdr-account" href="#/mypage" data-role="account-link">' + icon('user') + '<span class="nm">' + esc(user.name) + ' 님</span></a>' +
        '<button class="hdr-logout" type="button" data-action="logout">로그아웃</button>'
      : '<a class="hdr-login" href="#/login" data-role="login-link">' + icon('sign-in-alt') + '<span>로그인</span></a>' +
        '<a class="hdr-logout" href="#/signup">회원가입</a>';
    var cart = '<a class="icon-btn" href="#/cart" aria-label="장바구니, 담긴 수량 ' + cnt + '개">' + icon('shopping-cart') + (cnt ? '<span class="badge">' + cnt + '</span>' : '') + '</a>';
    var wish = '<a class="icon-btn" href="#/mypage/wish" aria-label="찜한 상품 ' + st.wish.length + '개">' + icon('heart') + '</a>';
    var nav = function (list) { return list.map(function (n) { return '<a href="' + n[1] + '"' + (act === n[1] ? ' aria-current="page"' : '') + '>' + n[0] + '</a>'; }).join(''); };
    return '<header class="site-header">' +
      '<a class="skip" href="#main">본문 바로가기</a>' +
      (CNC.isMobile() ? '<div class="mhdr"><div class="mhdr-row" data-role="site-header-row">' +
        '<button class="icon-btn" type="button" data-action="drawer-open" aria-label="전체 메뉴">' + icon('menu-burger') + '</button>' +
        '<a class="logo" href="#/" aria-label="코어앤칩 홈"><span class="logo-mark" aria-hidden="true">C</span></a>' +
        searchBox(q, 'q-mob') +
        (user ? '<a class="icon-btn" href="#/mypage" aria-label="' + esc(user.name) + ' 님 마이페이지">' + icon('user') + '</a>' : '<a class="icon-btn" href="#/login" aria-label="로그인">' + icon('sign-in-alt') + '</a>') +
        cart +
      '</div><div class="mhdr-meta"><a href="#/mypage/address">' + icon('truck-side') + '서울 강남구</a>' +
        (user ? '<span class="inline"><b>' + esc(user.name) + ' 님</b><button class="hdr-logout" type="button" data-action="logout">로그아웃</button></span>' : '<span class="inline"><a href="#/login">로그인</a><a href="#/signup">회원가입</a></span>') +
      '</div></div>' : '<div class="wrap hdr-row" data-role="site-header-row"><div class="hdr-row-inner">' +
        '<a class="logo" href="#/" aria-label="코어앤칩 홈"><span class="logo-mark" aria-hidden="true">C</span><span class="logo-word">코어앤칩<small>CORE&amp;CHIP</small></span></a>' +
        '<div class="hdr-meta"><a href="#/mypage/address">' + icon('truck-side') + '서울 강남구</a><span class="sep" aria-hidden="true"></span><a href="#/cs">' + icon('headset') + '고객센터</a></div>' +
        searchBox(q, 'q-desk') +
        '<div class="hdr-actions">' + acct + wish + cart + '</div>' +
      '</div></div>') +
      '<nav class="main-nav" aria-label="주 메뉴" data-role="main-nav"><div class="wrap">' +
        '<div class="nav-list">' + nav(NAV_MAIN) + '</div>' +
        '<div class="nav-list nav-sub">' + nav(NAV_SUB) +
          '<button class="icon-btn nav-more" type="button" data-action="mega" aria-expanded="' + (CNC.view.mega ? 'true' : 'false') + '" aria-label="전체 카테고리 펼치기">' + icon('angle-small-down') + '</button></div>' +
      '</div></nav>' +
      (CNC.view.mega ? megamenu() : '') +
      '<div class="promo-strip"><a href="#/cs/notice/n7"><span class="txt">평일 14:00 전 주문 시 오늘 출발</span>' + icon('arrow-right') + '</a></div>' +
      '</header>';
  };
  function megamenu() {
    return '<div class="megamenu" role="region" aria-label="전체 카테고리"><div class="wrap">' + D.categories.map(function (c) {
      return '<div><h3><a href="#/category/' + c.slug + '">' + c.name + '</a></h3><ul>' + c.subs.map(function (s) {
        return '<li><a href="' + CNC.subHref(c.slug, s) + '">' + s + '</a></li>';
      }).join('') + '</ul></div>';
    }).join('') + '</div></div>';
  }

  CNC.drawer = function () {
    var st = S.get();
    return '<div class="drawer-backdrop" data-action="drawer-close"></div><nav class="drawer" aria-label="전체 메뉴"><div class="drawer-head"><h2>전체 메뉴</h2>' +
      '<button class="icon-btn" type="button" data-action="drawer-close" aria-label="메뉴 닫기">' + icon('cross') + '</button></div>' +
      '<p class="grp">카테고리</p>' + NAV_MAIN.map(function (n) { return '<a href="' + n[1] + '">' + n[0] + icon('angle-small-right') + '</a>'; }).join('') +
      '<p class="grp">쇼핑·서비스</p>' + NAV_SUB.map(function (n) { return '<a href="' + n[1] + '">' + n[0] + icon('angle-small-right') + '</a>'; }).join('') +
      '<a href="#/service/as">AS 현황 조회' + icon('angle-small-right') + '</a>' +
      '<p class="grp">내 정보</p>' + (st.user ? '<a href="#/mypage">주문조회' + icon('angle-small-right') + '</a><a href="#/mypage/claims">취소·반품·교환 내역' + icon('angle-small-right') + '</a>' : '<a href="#/login">로그인' + icon('angle-small-right') + '</a><a href="#/signup">회원가입' + icon('angle-small-right') + '</a>') +
      '</nav>';
  };

  CNC.tabbar = function (route) {
    var p = route.path, cnt = S.cartCount();
    var cur = p === '/' ? 'home' : p.indexOf('/category') === 0 || p === '/deals' || p.indexOf('/event') === 0 ? 'cat' : p === '/search' ? 'search' : p === '/cart' ? 'cart' : p.indexOf('/mypage') === 0 || p === '/login' ? 'my' : '';
    var t = function (k, href, ic, lbl, extra) { return '<a href="' + href + '"' + (cur === k ? ' aria-current="page"' : '') + '>' + icon(ic) + '<span>' + lbl + '</span>' + (extra || '') + '</a>'; };
    return '<nav class="tabbar" aria-label="하단 메뉴">' + t('home', '#/', 'home', '홈') + t('cat', '#/categories', 'apps', '카테고리') +
      t('search', '#/search', 'search', '검색') + t('cart', '#/cart', 'shopping-cart', '장바구니', cnt ? '<span class="badge">' + cnt + '</span>' : '') +
      t('my', S.get().user ? '#/mypage' : '#/login', 'user', '마이') + '</nav>';
  };

  CNC.quick = function () {
    var st = S.get();
    var recent = st.recent.slice(0, 2).map(function (id) { var p = S.product(id); return p ? '<a href="#/product/' + p.id + '" aria-label="최근 본 상품: ' + esc(p.name) + '"><img src="' + p.imgSrc + '" alt=""></a>' : ''; }).join('');
    return '<aside class="quick" aria-label="퀵메뉴"><span class="q-label">최근 본</span>' + recent +
      '<a href="#/compare" aria-label="비교함, ' + st.compare.length + '개">' + icon('scale') + (st.compare.length ? '<span class="badge">' + st.compare.length + '</span>' : '') + '</a>' +
      '<button type="button" data-action="to-top" aria-label="맨 위로">' + icon('arrow-up') + '</button></aside>';
  };

  CNC.footer = function () {
    return '<footer class="site-footer">' +
      '<div class="ft-hours"><div class="wrap"><b>고객센터 운영시간</b><span>평일 09:00–18:00</span><span>점심 12:00–13:00</span><span>주말·공휴일 휴무</span><span>출장 접수 24시간</span></div></div>' +
      '<div class="ft-main"><div class="wrap"><div class="ft-cols">' +
        '<div><h2>고객센터</h2><p>주문·배송·교환 문의와 조립PC 상담을 도와드립니다.</p><p><b>1588-0000</b> · 평일 09:00–18:00</p><ul><li><a href="#/cs">고객센터 홈</a></li></ul></div>' +
        '<div><h2>쇼핑 도움말</h2><ul><li><a href="#/cs/notice">공지사항</a></li><li><a href="#/cs/faq">자주 묻는 질문</a></li><li><a href="#/cs/reviews">이용후기</a></li><li><a href="#/cs/qna">상품문의</a></li><li><a href="#/cs/notice/n5">교환·반품 접수 방법</a></li></ul></div>' +
        '<div><h2>서비스</h2><ul><li><a href="#/pc-builder">조립PC 견적</a></li><li><a href="#/service/visit">출장접수</a></li><li><a href="#/service/as">AS 현황 조회</a></li><li><a href="#/compare">사양 비교</a></li></ul></div>' +
        '<div><h2>회사 정보</h2><ul><li><a href="#/cs/notice/n1">개인정보처리방침 개정</a></li><li><a href="#/cs/notice/n2">시스템 점검 안내</a></li><li><a href="#/deals">이번 주 특가</a></li><li><a href="#/event/new-semester">기획전</a></li></ul></div>' +
        '<div><h2>새 소식</h2><ul><li><a href="#/cs/notice/n3">파우치 증정 이벤트</a></li><li><a href="#/cs/notice/n4">출장 설치 지역 확대</a></li></ul></div>' +
      '</div>' +
      '<p class="ft-biz">(주)코어앤칩 · 대표 이현우 · 서울 강남구 테헤란로 302 · 사업자등록번호 000-00-00000 · 통신판매업 신고 2026-서울강남-0000 · 아이콘: Uicons by Flaticon</p>' +
      '<div class="ft-bottom" data-role="footer-end"><span>© 2026 코어앤칩(CORE&amp;CHIP)</span><span class="demo-note"><b>시연용 프로토타입 · 샘플 데이터</b></span></div>' +
      '</div></div></footer>';
  };

  // ---------- 상품 카드·목록 행 ----------
  CNC.card = function (p, opt) {
    opt = opt || {};
    var r = S.ratingOf(p.id), sold = p.stock === 0, st = S.get();
    var sale = opt.sale && p.was && !sold ? '<span class="tag-sale">할인</span>' : '';
    return '<article class="card' + (sold ? ' soldout' : '') + '" data-role="product-card">' +
      '<div class="ph"><img src="' + p.imgSrc + '" alt="" loading="lazy">' + sale + (sold ? '<span class="soldout-lbl">품절</span>' : '') + '</div>' +
      '<button class="icon-btn wish" type="button" data-action="wish" data-id="' + p.id + '" aria-pressed="' + (st.wish.indexOf(p.id) >= 0) + '" aria-label="' + esc(p.name) + ' 찜하기">' + icon('heart') + '</button>' +
      '<a class="name" href="#/product/' + p.id + '">' + esc(p.name) + '</a>' +
      '<div class="meta">' + CNC.stars(r.avg) + '<span class="num">(' + r.count + ')</span></div>' +
      '<div class="bottom"><div>' + (p.was && !sold ? '<span class="was">' + CNC.won(p.was) + '</span>' : '') + '<span class="price">' + CNC.wonHtml(p.price) + '</span></div>' +
      (sold ? '<span class="btn btn-round add" aria-hidden="true" style="visibility:hidden"></span>'
        : '<button class="btn btn-primary btn-round add" type="button" data-action="quick-add" data-id="' + p.id + '" aria-label="' + esc(p.name) + ' 장바구니 담기"><span class="btn-face" data-role="btn-face">' + icon('shopping-cart') + '</span></button>') +
      '</div></article>';
  };

  CNC.row = function (p, opt) {
    opt = opt || {};
    var r = S.ratingOf(p.id), sold = p.stock === 0, st = S.get(), inCmp = st.compare.indexOf(p.id) >= 0;
    var stock = sold ? '<span class="stock out"><b>품절</b> 재입고 알림 신청 가능</span>' : p.stock < 10 ? '<span class="stock low"><b>오늘 출발</b> 남은 수량 ' + p.stock + '개</span>' : '<span class="stock"><b>오늘 출발</b> 재고 ' + p.stock + '개</span>';
    return '<article class="row' + (sold ? ' soldout' : '') + '" data-role="result-row">' +
      '<div class="ph"><img src="' + p.imgSrc + '" alt="" loading="lazy">' + (opt.sale && p.was && !sold ? '<span class="tag-sale">할인</span>' : '') + (sold ? '<span class="soldout-lbl">품절</span>' : '') + '</div>' +
      '<button class="icon-btn wish" type="button" data-action="wish" data-id="' + p.id + '" aria-pressed="' + (st.wish.indexOf(p.id) >= 0) + '" aria-label="' + esc(p.name) + ' 찜하기">' + icon('heart') + '</button>' +
      '<div class="body"><h2><a href="#/product/' + p.id + '">' + esc(p.name) + '</a></h2>' +
        '<div class="rate">' + CNC.stars(r.avg) + '<span class="num">' + r.avg.toFixed(1) + ' (' + r.count + ')</span></div>' +
        '<div class="cols"><p class="desc">' + esc(p.short) + '</p><ul class="bul">' + p.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul></div></div>' +
      '<div class="side"><span class="code num">상품번호 ' + p.code + '</span><span class="stock-row">' + stock + '</span>' +
        '<span class="ship-note">' + (sold ? '입고 예정 1월 둘째 주' : '서울 강남구 · 내일 도착 예정') + '</span>' +
        '<span><span class="price">' + CNC.wonHtml(p.price) + '</span>' + (p.was && !sold ? '<span class="price-was">' + CNC.won(p.was) + '</span>' : '') + '</span>' +
        '<div class="acts">' +
          '<button class="btn btn-outline cmp" type="button" data-action="compare-toggle" data-id="' + p.id + '" aria-pressed="' + inCmp + '" aria-label="' + esc(p.name) + ' 비교 담기"><span class="btn-face" data-role="btn-face">' + icon(inCmp ? 'check' : 'scale') + '비교</span></button>' +
          (sold ? '<button class="btn btn-primary" type="button" disabled data-action="add-to-cart"><span class="btn-face" data-role="btn-face">' + icon('shopping-cart') + '<span class="label">품절</span></span></button>'
            : '<button class="btn btn-primary" type="button" data-action="add-to-cart" data-id="' + p.id + '" aria-label="' + esc(p.name) + ' 장바구니 담기"><span class="btn-face" data-role="btn-face">' + icon('shopping-cart') + '<span class="label">장바구니</span></span></button>') +
        '</div></div></article>';
  };

  CNC.tile = function (label, href, imgOrIcon, isPhoto) {
    var ph = imgOrIcon && imgOrIcon.indexOf('icon:') === 0 ? icon(imgOrIcon.slice(5)) : '<img src="assets/img/' + imgOrIcon + '.webp" alt="" loading="lazy">';
    return '<a class="tile" href="' + href + '" data-role="category-tile"><span class="ph' + (isPhoto ? ' photo' : '') + '">' + ph + '</span><span class="lbl">' + label + '</span></a>';
  };

  // ---------- 팝업·토스트 ----------
  var lastFocus = null;
  CNC.modal = function (opt) {
    CNC.closeModal(true);
    lastFocus = document.activeElement;
    var root = document.getElementById('modal-root');
    root.innerHTML = '<div class="overlay' + (opt.sheet ? ' sheet' : '') + '" data-overlay>' +
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="modal-hd"><h2 id="modal-title">' + opt.title + '</h2><button class="icon-btn" type="button" data-action="modal-close" aria-label="닫기">' + icon('cross') + '</button></div>' +
      '<div class="modal-bd">' + opt.body + '</div>' + (opt.foot ? '<div class="modal-ft">' + opt.foot + '</div>' : '') + '</div></div>';
    CNC.modalOnConfirm = opt.onConfirm || null;
    var first = root.querySelector('[data-autofocus]') || root.querySelector('.modal-ft .btn:last-child') || root.querySelector('button');
    if (first) first.focus();
  };
  CNC.closeModal = function (silent) {
    var root = document.getElementById('modal-root');
    if (!root || !root.innerHTML) return;
    root.innerHTML = '';
    CNC.modalOnConfirm = null;
    if (!silent && lastFocus && document.body.contains(lastFocus)) lastFocus.focus();
  };
  CNC.confirm = function (title, msg, okLabel, onOk) {
    CNC.modal({ title: title, body: '<p>' + msg + '</p>', onConfirm: onOk,
      foot: CNC.btn('취소', { cls: 'btn-ghost btn-l', action: 'modal-close' }) + CNC.btn(okLabel || '확인', { cls: 'btn-dark btn-l', action: 'confirm-ok', attrs: ' data-autofocus' }) });
  };
  var toastTimer;
  CNC.toast = function (msg) {
    var t = document.getElementById('toast');
    t.innerHTML = icon('check') + '<span>' + esc(msg) + '</span>'; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  };

  // ---------- 장바구니 ----------
  CNC.addToCart = function (pid, opt, qty) {
    var p = S.product(pid); if (!p || p.stock === 0) return null;
    var st = S.get(); var optLabel = opt ? opt.label : defaultOptLabel(p); var add = opt ? opt.add : 0;
    var key = pid + '|' + optLabel;
    var line = st.cart.filter(function (c) { return c.key === key; })[0];
    if (line) { line.qty = Math.min(99, line.qty + (qty || 1)); line.checked = true; }
    else st.cart.push({ key: key, pid: pid, opt: optLabel, add: add, qty: qty || 1, checked: true });
    S.commit();
    return { p: p, opt: optLabel, qty: qty || 1, add: add };
  };
  function defaultOptLabel(p) { return (p.options || []).map(function (o) { var v = o.values.filter(function (x) { return !x.soldout; })[0]; return v ? v.v : ''; }).filter(Boolean).join(' · '); }
  CNC.defaultOptLabel = defaultOptLabel;
  CNC.showAdded = function (res) {
    if (!res) return;
    var p = res.p;
    CNC.modal({ title: '장바구니에 담았습니다', sheet: true,
      body: '<div class="added"><span class="ph"><img src="' + p.imgSrc + '" alt=""></span><div><b>' + esc(p.name) + '</b>' +
        (res.opt ? '<span class="muted">' + esc(res.opt) + '</span><br>' : '') + '<span class="num">수량 ' + res.qty + '개 · ' + CNC.won((p.price + (res.add || 0)) * res.qty) + '</span></div></div>' +
        '<p class="muted" style="margin-top:12px">장바구니에 담긴 상품 <b class="num">' + S.cartCount() + '개</b></p>',
      foot: CNC.btn('쇼핑 계속', { cls: 'btn-ghost btn-l', action: 'modal-close' }) + CNC.btn('장바구니로', { cls: 'btn-primary btn-l', action: 'go-cart', attrs: ' data-autofocus' }) });
  };

  CNC.requireLogin = function (back) {
    if (S.get().user) return true;
    CNC.view.loginBack = back || location.hash;
    location.hash = '#/login';
    return false;
  };
})();
