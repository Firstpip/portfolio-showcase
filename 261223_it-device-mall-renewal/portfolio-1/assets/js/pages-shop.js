/* 쇼핑 화면 — 메인, 카테고리·검색 결과·특가·기획전 목록, 상품 상세, 사양 비교, 찜 */
(function () {
  'use strict';
  var CNC = window.CNC, D = window.CNC_DATA, S = window.CNC_STORE;
  var esc = CNC.esc, icon = CNC.icon, P = CNC.pages, A = CNC.actions;
  var prod = function (id) { return S.product(id); };

  // ================= 메인 =================
  P.home = function () {
    var st = S.get();
    var b1 = D.banners[0], b2 = D.banners[1];
    var tiles = [['노트북', '#/category/notebook', 'p-nb-ultra14'], ['게이밍 노트북', '#/category/notebook?sub=' + encodeURIComponent('게이밍'), 'p-nb-gaming16'],
      ['데스크톱', '#/category/desktop', 'p-dt-tower'], ['미니PC', '#/category/desktop?sub=' + encodeURIComponent('미니PC'), 'p-dt-mini'], ['모니터', '#/category/monitor', 'p-mon-27'],
      ['그래픽카드', '#/category/parts?sub=' + encodeURIComponent('그래픽카드'), 'p-gpu'], ['SSD', '#/category/parts?sub=SSD', 'p-ssd'], ['기계식 키보드', '#/category/keyboard-mouse?sub=' + encodeURIComponent('기계식'), 'p-kb-mech'],
      ['마우스', '#/category/keyboard-mouse?sub=' + encodeURIComponent('마우스'), 'p-mouse'], ['조립PC 견적', '#/pc-builder', 'promo-pc-builder', true]];
    var hot = ['nb-1401', 'mon-2701', 'nb-1601', 'pt-3301', 'km-4101', 'dt-2201', 'ac-5201', 'pt-3101'].map(prod);
    var gaming = b2.items.map(prod);
    var newIn = [['노바텍 울트라 14 R7', 'nb-1402'], ['스텔라 크리에이터 15', 'nb-1501'], ['하이렌 34 울트라와이드', 'mon-3401'], ['노바텍 16GB 그래픽카드', 'pt-3102'],
      ['키온 DDR5 32GB', 'pt-3401'], ['오르빗 무선 기계식 키보드', 'km-4102'], ['키온 게이밍 헤드셋', 'ac-5101'], ['오르빗 에르고 마우스', 'km-4201']];
    var recentReviews = [['mon-2701', 0], ['nb-1401', 1], ['dt-2201', 2], ['km-4101', 0]].map(function (x) { var rv = S.reviewsOf(x[0])[x[1]]; return { p: prod(x[0]), rv: rv }; });
    var showPop = st.popupHide !== S.fmtDate(new Date()) && !CNC.view.popClosed;
    var notice = D.notices[0];
    var html =
      '<h1 class="sr-only">코어앤칩 — 컴퓨터·IT 기기 쇼핑</h1><section class="sec wrap" style="padding-top:16px;padding-bottom:40px" aria-labelledby="t-tiles"><h2 class="sec-title" data-role="section-title" id="t-tiles" style="margin-bottom:24px">인기 카테고리</h2>' +
        '<div class="carousel"><div class="tiles" id="tiles">' + tiles.map(function (t) { return CNC.tile(t[0], t[1], t[2], t[3]); }).join('') + '</div></div></section>' +
      '<section class="promo-band" aria-labelledby="t-b1" style="position:relative"><div class="wrap">' +
        '<div class="promo" data-banner="' + b1.id + '"><div><span class="kicker">' + b1.kicker + ' · ' + b1.period + '</span><h2 id="t-b1">' + esc(b1.title) + '</h2><p>' + esc(b1.sub) + '</p>' +
          '<div class="cta">' + CNC.btn(b1.cta, { href: b1.link, cls: 'btn-dark', icon: '' }) + '</div></div>' +
          '<div class="pic"><img src="assets/img/' + b1.img + '.webp" alt="' + esc(b1.imgAlt) + '"></div></div>' +
        (showPop ? homePopup(notice) : '') +
        '<h2 class="sec-title" data-role="section-title" style="margin:24px 0 12px">지금 많이 보는 상품</h2>' +
        '<div class="carousel"><div class="cards">' + hot.map(function (p, i) { return CNC.card(p, { sale: i === 0 || i === 2 }); }).join('') + '</div></div>' +
      '</div></section>' +
      '<section class="sec wrap" aria-label="서비스 안내" style="padding-top:40px"><div class="duo">' +
        '<div class="duo-card"><div class="txt"><h3>조립PC 견적 — 부품을 고르면 호환성까지 확인</h3><p>CPU 소켓, 메모리 규격, 파워 용량을 자동으로 맞춰 봅니다. 저장한 견적은 장바구니에 한 번에 담을 수 있어요.</p>' + CNC.btn('견적 만들기', { href: '#/pc-builder', cls: 'btn-dark' }) + '</div>' +
          '<div class="pic"><img src="assets/img/promo-pc-builder.webp" alt="작업대에서 메인보드에 메모리를 꽂는 손"></div></div>' +
        '<div class="duo-card"><div class="txt"><h3>출장 설치 — 모니터·PC 설치를 집에서</h3><p>희망 날짜와 오전·오후 시간대를 고르면 기사님이 방문합니다. 접수 번호로 진행 상태를 바로 확인하세요.</p>' + CNC.btn('출장 접수하기', { href: '#/service/visit', cls: 'btn-dark' }) + '</div>' +
          '<div class="pic"><img src="assets/img/promo-visit.webp" alt="기사가 거실 책상에 모니터를 설치하는 모습"></div></div>' +
      '</div></section>' +
      '<section class="sec wrap" aria-labelledby="t-info"><div class="sec-head"><h2 id="t-info" data-role="section-title">배송·서비스 안내</h2></div><div class="info3">' +
        '<div><div class="vis"><span class="big num">50,000원</span><span class="cap">한 번에 이 금액 이상 담으면<br>배송비 무료</span></div><h3>' + icon('truck-side') + '배송비 기준</h3><ul><li>50,000원 미만 주문은 배송비 3,000원</li><li>장바구니 합계에서 바로 확인</li></ul><a class="link-plain" href="#/cs/faq">배송 질문 보기 ' + icon('arrow-right') + '</a></div>' +
        '<div><div class="vis"><span class="big num">2–4일</span><span class="cap">모니터·데스크톱 설치 배송<br>기사님이 전화로 일정 확인</span></div><h3>' + icon('truck-moving') + '설치 상품 배송</h3><ul><li>27인치 이상 모니터·데스크톱 대상</li><li>설치 후 포장재 회수</li></ul><a class="link-plain" href="#/service/visit">출장 설치 접수 ' + icon('arrow-right') + '</a></div>' +
        '<div><div class="vis"><span class="big num">30일</span><span class="cap">받은 날부터 30일 안에<br>교환·반품 신청</span></div><h3>' + icon('exchange') + '교환·반품 접수 방법</h3><ul><li>마이페이지 주문 상세에서 신청</li><li>택배 수거 또는 직접 발송 선택</li><li>상품 불량은 왕복 배송비 무료</li></ul><a class="link-plain" href="#/cs/notice/n5">접수 방법 보기 ' + icon('arrow-right') + '</a></div>' +
      '</div></section>' +
      '<section class="sec wrap" aria-labelledby="t-new"><h2 class="sec-title" data-role="section-title" id="t-new" style="margin-bottom:24px">새로 들어온 제품</h2><div class="tiles">' +
        newIn.map(function (t) { return CNC.tile(t[0], '#/product/' + t[1], prod(t[1]).img).replace(' data-role="category-tile"', ''); }).join('') + '</div></section>' +
      '<section class="promo-band" aria-labelledby="t-b2" style="padding:32px 0 24px"><div class="wrap">' +
        '<div class="promo rev" data-banner="' + b2.id + '"><div><span class="kicker">' + b2.kicker + ' · ' + b2.period + '</span><h2 id="t-b2">' + esc(b2.title) + '</h2><p>' + esc(b2.sub) + '</p><div class="cta">' + CNC.btn(b2.cta, { href: b2.link, cls: 'btn-dark' }) + '</div></div>' +
          '<div class="pic"><img src="assets/img/' + b2.img + '.webp" alt="' + esc(b2.imgAlt) + '"></div></div>' +
        '<div class="cards" style="margin-top:24px">' + gaming.map(function (p, i) { return CNC.card(p, { sale: i === 1 || i === 2 }); }).join('') + '</div>' +
      '</div></section>' +
      '<section class="sec wrap" aria-labelledby="t-deal" style="padding-top:40px"><div class="sec-head"><h2 id="t-deal" data-role="section-title">이번 주 특가</h2><a class="link-plain" href="#/deals">특가 전체 보기 ' + icon('arrow-right') + '</a></div><div class="deal4">' +
        D.deals.map(function (d) { var p = prod(d.pid); return '<div class="deal-card"><a class="box" href="#/product/' + p.id + '" aria-label="' + esc(p.name) + '"><span class="pct" aria-hidden="true">%</span><img src="' + p.imgSrc + '" alt=""></a><h3>' + d.label + '</h3><p>' + esc(d.text) + '</p><a class="link-plain" href="#/deals/' + d.cat + '">' + d.label + ' 보기 ' + icon('arrow-right') + '</a></div>'; }).join('') +
      '</div></section>' +
      '<section class="sec gray" aria-labelledby="t-rv" style="margin-top:24px"><div class="wrap"><div class="sec-head" style="padding-top:16px"><h2 id="t-rv" data-role="section-title">최근 이용후기</h2><a class="link-plain" href="#/cs/reviews">후기 모아보기 ' + icon('arrow-right') + '</a></div><div class="articles">' +
        recentReviews.map(function (x) { return '<article class="article"><a class="ph" href="#/product/' + x.p.id + '?tab=reviews" aria-label="' + esc(x.p.name) + ' 후기 보기"><img src="' + x.p.imgSrc + '" alt=""></a>' + CNC.stars(x.rv.stars) +
          '<h3>' + esc(x.rv.title) + '</h3><p>' + esc(x.rv.text) + '</p><span class="who">' + esc(x.p.name) + ' · ' + x.rv.who + ' · ' + x.rv.date + '</span>' +
          '<a class="link-plain" href="#/product/' + x.p.id + '?tab=reviews">후기 보기 ' + icon('arrow-right') + '</a></article>'; }).join('') +
      '</div></div></section>' +
      '<section class="sec wrap" aria-labelledby="t-svc" style="padding-top:40px"><h2 class="sec-title" data-role="section-title" id="t-svc" style="margin-bottom:24px">자주 찾는 서비스</h2>' + svcTiles() + '</section>' +
      '<section class="sec wrap" aria-labelledby="t-brand" style="padding-top:8px"><h2 class="sec-title" data-role="section-title" id="t-brand" style="margin-bottom:16px">브랜드</h2><div class="brands">' +
        D.brands.map(function (b) { return '<a href="#/brand/' + b.slug + '">' + b.name + '</a>'; }).join('') +
      '</div></section>' +
      '<section class="wrap" style="padding:8px 0 48px" aria-labelledby="t-notice"><div class="notice-box"><div><h2 id="t-notice">공지사항</h2><p class="muted" style="margin-top:8px">배송·서비스 일정과 바뀐 내용을 알려 드립니다.</p>' + CNC.btn('전체 보기', { href: '#/cs/notice', cls: 'btn-outline' }) + '</div>' +
        '<ul>' + D.notices.slice(0, 3).map(function (n) { return '<li><a href="#/cs/notice/' + n.id + '"><span class="t">' + esc(n.title) + '</span><span class="d">' + S.fmtDate(D.daysAgo(n.date)) + '</span></a></li>'; }).join('') + '</ul></div></section>';
    return { title: '컴퓨터·IT 기기 쇼핑', html: html };
  };
  function homePopup(n) {
    return '<div class="home-pop" role="dialog" aria-labelledby="pop-t" id="home-pop">' +
      '<div class="hd"><span>공지</span><b id="pop-t">' + esc(n.title.replace(/ \(.+\)$/, '')) + '</b></div>' +
      '<div class="bd"><ul><li>2027.02.04 14:00까지 결제 시 연휴 전 출발</li><li>설치·출장 서비스 2027.02.05 – 2027.02.09 휴무</li></ul><a class="link-plain" href="#/cs/notice/' + n.id + '">자세히 보기 ' + icon('arrow-right') + '</a></div>' +
      '<div class="ft"><button type="button" data-action="pop-today">오늘 하루 보지 않기</button><button type="button" data-action="pop-close">닫기</button></div></div>';
  }
  A['pop-today'] = function () { S.get().popupHide = S.fmtDate(new Date()); S.commit(); CNC.view.popClosed = true; CNC.refresh(); CNC.toast('오늘은 공지 팝업을 띄우지 않습니다'); };
  A['pop-close'] = function () { CNC.view.popClosed = true; CNC.refresh(); };
  function svcTiles() {
    var list = [['조립PC 견적', '#/pc-builder', 'tools'], ['출장접수', '#/service/visit', 'wrench-simple'], ['AS 현황 조회', '#/service/as', 'time-past'], ['주문조회', '#/mypage', 'receipt'], ['상품문의', '#/cs/qna', 'comment-question'], ['공지사항', '#/cs/notice', 'megaphone']];
    return '<div class="svc-tiles">' + list.map(function (t) { return '<a href="' + t[1] + '"><span class="ph">' + icon(t[2]) + '</span><span class="lbl">' + t[0] + '</span></a>'; }).join('') + '</div>';
  }
  CNC.svcTiles = svcTiles;

  // 390 카테고리 탭
  P.categories = function () {
    var html = '<div class="wrap page-head">' + CNC.crumbs([['홈', '#/'], ['전체 카테고리']]) + '<h1 class="page-title">전체 카테고리</h1></div>' +
      '<div class="wrap" style="padding-bottom:40px"><div class="stack">' + D.categories.map(function (c) {
        return '<section class="panel"><h2><a class="link-plain" style="font-size:16px;color:var(--c-text)" href="#/category/' + c.slug + '">' + c.name + ' ' + icon('angle-small-right') + '</a></h2><div class="chip-row">' +
          c.subs.map(function (s) { return '<a class="chip" href="' + CNC.subHref(c.slug, s) + '"><span class="btn-face">' + s + '</span></a>'; }).join('') + '</div></section>';
      }).join('') + '<section class="panel"><h2>쇼핑·서비스</h2><div class="chip-row">' + CNC.NAV_SUB.map(function (n) { return '<a class="chip" href="' + n[1] + '"><span class="btn-face">' + n[0] + '</span></a>'; }).join('') + '</div></section></div></div>';
    return { title: '전체 카테고리', html: html };
  };

  // ================= 목록(카테고리·검색·특가·기획전 공통 틀) =================
  function matchSearch(p, q) {
    if (!q) return true;
    var cat = CNC.catOf(p.cat);
    var hay = (p.name + ' ' + p.maker + ' ' + cat.name + ' ' + p.sub).toLowerCase();
    return q.toLowerCase().split(/\s+/).filter(Boolean).every(function (w) { return hay.indexOf(w) >= 0 || (w === '게이밍' && p.sub === '게이밍'); });
  }
  var PRICE_BANDS = [['~10만원', 0, 100000], ['10~50만원', 100000, 500000], ['50~150만원', 500000, 1500000], ['150만원~', 1500000, Infinity]];
  function facetVal(p, key) {
    if (key === 'maker') return p.maker;
    if (key === 'price') { for (var i = 0; i < PRICE_BANDS.length; i++) if (p.price >= PRICE_BANDS[i][1] && p.price < PRICE_BANDS[i][2]) return PRICE_BANDS[i][0]; }
    return p.specs[key];
  }
  function applyFilters(list, q, facets) {
    return list.filter(function (p) {
      for (var i = 0; i < facets.length; i++) {
        var k = facets[i][0]; var sel = [].concat(q[k] || []);
        if (sel.length && sel.indexOf(facetVal(p, k)) < 0) return false;
      }
      if (q.sub && p.sub !== q.sub && (p.tags || []).indexOf(q.sub) < 0) return false;
      if (q.stock === '1' && p.stock === 0) return false;
      return true;
    });
  }
  function sortList(list, sort) {
    var l = list.slice();
    var by = { pop: function (a, b) { return b.reviews - a.reviews; }, low: function (a, b) { return a.price - b.price; }, high: function (a, b) { return b.price - a.price; }, rate: function (a, b) { return S.ratingOf(b.id).avg - S.ratingOf(a.id).avg; }, new: function (a, b) { return b.code.localeCompare(a.code); } }[sort || 'pop'];
    l.sort(by);
    l.sort(function (a, b) { return (a.stock === 0) - (b.stock === 0); }); // 품절은 뒤로
    return l;
  }

  function listing(opt) {
    // opt: base(list), facets, q(query), basePath, title(html), heading(text for h1 in results head?), showH1
    var q = opt.q, base = opt.base, facets = [['maker', '제조사'], ['price', '가격대']].concat((opt.facets || []).filter(function (f) { return f[0] !== 'maker'; }));
    var filtered = applyFilters(base, q, facets);
    var list = opt.keepOrder && !q.sort ? filtered.slice().sort(function (a, b) { return (a.stock === 0) - (b.stock === 0); }) : sortList(filtered, q.sort);
    var view = q.view === 'grid' ? 'grid' : 'list';
    var openF = CNC.view.openFacets || {};
    var filterHtml = '<aside class="filters" data-role="filter-panel" aria-label="필터"><h2 class="f-title">필터</h2>' + facets.map(function (f) {
      var vals = {}; base.forEach(function (p) { var v = facetVal(p, f[0]); if (v) vals[v] = (vals[v] || 0) + 1; });
      var keys = f[0] === 'price' ? PRICE_BANDS.map(function (b) { return b[0]; }).filter(function (k) { return vals[k]; }) : Object.keys(vals).sort();
      var sel = [].concat(q[f[0]] || []); var open = openF[f[0]] !== false;
      return '<div class="facet"><button type="button" data-action="facet-toggle" data-k="' + f[0] + '" aria-expanded="' + open + '" id="fx-' + f[0] + '">' + f[1] + icon('angle-small-down') + '</button>' +
        (open ? '<ul>' + keys.map(function (v, i) {
          var id = 'f-' + f[0] + '-' + i;
          return '<li><label class="chk-row" for="' + id + '"><input class="chk" type="checkbox" id="' + id + '" data-change="facet" data-k="' + f[0] + '" value="' + esc(v) + '"' + (sel.indexOf(v) >= 0 ? ' checked' : '') + '><span>' + esc(v) + '</span><span class="cnt">' + vals[v] + '</span></label></li>';
        }).join('') + '</ul>' : '') + '</div>';
    }).join('') +
      '<div class="facet"><ul style="padding:8px 16px 8px 28px"><li><label class="chk-row" for="f-stock"><input class="chk" type="checkbox" id="f-stock" data-change="facet-stock"' + (q.stock === '1' ? ' checked' : '') + '><span>재고 있는 상품만</span></label></li></ul></div>' +
      '<div class="f-foot"><span><span class="cnt num" style="border:1px solid #BDBDBD;border-radius:9px;padding:0 8px">' + list.length + '</span> 개 상품</span>' + CNC.btn('필터 초기화', { cls: 'btn-ghost', action: 'filter-reset' }) + '</div></aside>';
    var active = [];
    facets.forEach(function (f) { [].concat(q[f[0]] || []).forEach(function (v) { active.push([f[0], v, f[1] + ': ' + v]); }); });
    if (q.sub) active.push(['sub', q.sub, q.sub]);
    if (q.stock === '1') active.push(['stock', '1', '재고 있는 상품만']);
    var pills = '<div class="chip-row">' + '<button class="chip mobile-only" type="button" data-action="filter-sheet"><span class="btn-face">' + icon('settings-sliders') + '전체 필터' + (active.length ? ' ' + active.length : '') + '</span></button>' +
      facets.slice(0, 4).map(function (f) { return '<button class="chip" type="button" data-action="facet-jump" data-k="' + f[0] + '"' + ((q[f[0]] || '').length ? ' aria-pressed="true"' : '') + '><span class="btn-face">' + f[1] + '</span></button>'; }).join('') + '</div>';
    var head = '<div class="results-head">' + opt.head + pills + '</div>';
    var bar = '<div class="results-bar"><label class="pill-select"><span class="sr-only">정렬</span><select data-change="sort" id="sort-sel">' +
      [['pop', '많이 팔린 순'], ['low', '낮은 가격 순'], ['high', '높은 가격 순'], ['rate', '별점 높은 순'], ['new', '신상품 순']].map(function (s) { return '<option value="' + s[0] + '"' + ((q.sort || 'pop') === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') +
      '</select></label><span class="count" aria-live="polite">' + list.length + '개 상품</span>' +
      '<div class="view-toggle" role="group" aria-label="보기 방식"><button type="button" data-action="view" data-v="list" aria-pressed="' + (view === 'list') + '" aria-label="목록형"><span>' + icon('list') + '</span></button>' +
      '<button type="button" data-action="view" data-v="grid" aria-pressed="' + (view === 'grid') + '" aria-label="격자형"><span>' + icon('apps') + '</span></button></div></div>';
    var chips = active.length ? '<div class="active-filters" aria-label="적용한 필터">' + active.map(function (a) { return '<button class="chip" type="button" data-action="filter-remove" data-k="' + a[0] + '" data-v="' + esc(a[1]) + '" aria-label="' + esc(a[2]) + ' 필터 빼기"><span class="btn-face" style="background:#fff">' + esc(a[2]) + icon('cross-small') + '</span></button>'; }).join('') + '</div>' : '';
    var body;
    if (!list.length) {
      body = opt.q.q !== undefined && !base.length ? opt.emptySearch :
        '<div class="empty"><h2>조건에 맞는 상품이 없습니다</h2><p>필터를 줄이거나 다른 조건으로 찾아보세요.</p><div class="chip-row">' + CNC.btn('필터 초기화', { cls: 'btn-dark btn-l', action: 'filter-reset' }) + '</div></div>';
    } else if (view === 'grid') body = '<div class="cards-grid" data-role="result-grid">' + list.map(function (p) { return CNC.card(p, { sale: opt.sale }); }).join('') + '</div>';
    else body = '<div class="rows">' + list.map(function (p) { return CNC.row(p, { sale: opt.sale }); }).join('') + '</div>';
    CNC.view.listing = { facets: facets, base: base, q: q, basePath: opt.basePath };
    return '<section class="listing" aria-label="상품 목록"><div class="wrap listing-grid" data-role="container">' + filterHtml + '<div class="results">' + head + bar + chips + body + '</div></div></section>';
  }

  function setQuery(mut) {
    var L = CNC.view.listing; if (!L) return;
    var q = JSON.parse(JSON.stringify(L.q)); mut(q);
    var y = window.scrollY;
    history.replaceState(null, '', L.basePath + CNC.qs(q));
    CNC.render({ keepScroll: true, keepFocus: true });
    window.scrollTo(0, y);
  }
  CNC.changes.facet = function (el) {
    var k = el.getAttribute('data-k'), v = el.value;
    setQuery(function (q) { var cur = [].concat(q[k] || []); var i = cur.indexOf(v); if (el.checked && i < 0) cur.push(v); if (!el.checked && i >= 0) cur.splice(i, 1); q[k] = cur; });
    if (CNC.view.sheetOpen) A['filter-sheet']();
  };
  CNC.changes['facet-stock'] = function (el) { setQuery(function (q) { if (el.checked) q.stock = '1'; else delete q.stock; }); if (CNC.view.sheetOpen) A['filter-sheet'](); };
  CNC.changes.sort = function (el) { setQuery(function (q) { q.sort = el.value; }); };
  A.view = function (el) { setQuery(function (q) { if (el.getAttribute('data-v') === 'grid') q.view = 'grid'; else delete q.view; }); };
  A['filter-reset'] = function () { CNC.closeModal(true); CNC.view.sheetOpen = false; setQuery(function (q) { Object.keys(q).forEach(function (k) { if (k !== 'q' && k !== 'view' && k !== 'sort') delete q[k]; }); }); };
  A['filter-remove'] = function (el) { var k = el.getAttribute('data-k'), v = el.getAttribute('data-v'); setQuery(function (q) { if (k === 'sub' || k === 'stock') delete q[k]; else q[k] = [].concat(q[k] || []).filter(function (x) { return x !== v; }); }); };
  A['facet-toggle'] = function (el) { var k = el.getAttribute('data-k'); CNC.view.openFacets = CNC.view.openFacets || {}; CNC.view.openFacets[k] = el.getAttribute('aria-expanded') !== 'true'; CNC.refresh(); };
  A['facet-jump'] = function (el) {
    if (window.innerWidth < 900) { A['filter-sheet'](); return; }
    var k = el.getAttribute('data-k'); CNC.view.openFacets = CNC.view.openFacets || {}; CNC.view.openFacets[k] = true; CNC.refresh();
    var b = document.getElementById('fx-' + k); if (b) { b.scrollIntoView({ block: 'center' }); b.focus({ preventScroll: true }); }
  };
  A['filter-sheet'] = function () {
    var panel = document.querySelector('[data-role=filter-panel]'); if (!panel) return;
    CNC.view.sheetOpen = true;
    var L = CNC.view.listing; var count = applyFilters(L.base, L.q, L.facets).length;
    CNC.modal({ title: '전체 필터', sheet: true, body: '<div class="filters-sheet">' + panel.innerHTML.replace(/id="f-/g, 'id="s-f-').replace(/for="f-/g, 'for="s-f-').replace(/id="fx-/g, 'id="s-fx-').replace('<h2 class="f-title">필터</h2>', '') + '</div>',
      foot: CNC.btn('초기화', { cls: 'btn-ghost btn-l', action: 'filter-reset' }) + CNC.btn(count + '개 상품 보기', { cls: 'btn-primary btn-l', action: 'sheet-done', attrs: ' data-autofocus' }) });
  };
  A['sheet-done'] = function () { CNC.view.sheetOpen = false; CNC.closeModal(); };

  P.category = function (r, slug) {
    var c = CNC.catOf(slug), q = r.query;
    var base = D.products.filter(function (p) { return p.cat === slug; });
    var heroP = base[0];
    var subTiles = [['전체 상품', '#/category/' + slug, 'icon:apps']].concat(c.subs.map(function (s) {
      var p = base.filter(function (x) { return x.sub === s; })[0];
      if (s === '조립PC') return [s, '#/pc-builder', 'promo-pc-builder'];
      var ic = { '2in1': 'icon:laptop', '리퍼': 'icon:refresh', '조립PC': 'icon:tools', '케이블': 'icon:plug', '고주사율': 'icon:bolt', '24인치': p ? null : 'icon:screen' }[s];
      return [s, '#/category/' + slug + '?sub=' + encodeURIComponent(s), p ? p.img : (ic || 'icon:apps')];
    }));
    if (c.builderLink) subTiles.push(['조립PC 견적', '#/pc-builder', 'promo-pc-builder']);
    var si = q.sub ? (D.subIntro[slug + ':' + q.sub] || D.subIntro[q.sub] || null) : null;
    var noun = { notebook: '노트북', desktop: '데스크톱', monitor: '모니터', 'keyboard-mouse': '키보드' }[slug];
    var subTitle = si ? (['게이밍', '크리에이터', '2in1', '리퍼', '사무용', '24인치', '27인치', '울트라와이드', '고주사율', '기계식', '무선'].indexOf(q.sub) >= 0 && noun ? q.sub + ' ' + noun : q.sub) : '';
    var heroImg = si ? si[0] : c.img;
    var heroAltP = si ? (base.filter(function (x) { return x.img === si[0]; })[0] || D.products.filter(function (x) { return x.img === si[0]; })[0]) : null;
    var html = '<section class="cat-hero"><div class="wrap"><div>' + CNC.crumbs(si ? [['홈', '#/'], [c.name, '#/category/' + slug], [q.sub]] : [['홈', '#/'], [c.name]]) +
        '<h1>' + esc(si ? subTitle : c.name) + '</h1><p>' + esc(si ? si[1] : c.intro) + '</p>' +
        '<div class="chip-row" aria-label="하위 분류">' + c.subs.map(function (s) { return '<a class="chip" data-role="sub-chip" href="' + CNC.subHref(slug, s) + '"' + (q.sub === s ? ' aria-current="page"' : '') + '><span class="btn-face" data-role="btn-face">' + s + '</span></a>'; }).join('') + '</div>' +
        (c.builderLink ? '<div class="side-link">' + CNC.btn('조립PC 견적으로 한 번에', { href: '#/pc-builder', cls: 'btn-dark', icon: 'tools' }) + '</div>' : '') +
      '</div><div class="hero-pic" data-role="category-hero"><img src="assets/img/' + heroImg + '.webp" alt="' + esc(heroAltP ? heroAltP.name : c.heroAlt) + '"></div></div></section>' +
      '<section class="wrap sub-tiles" aria-labelledby="t-sub"><h2 class="sec-title" id="t-sub" data-role="section-title">인기 하위 분류</h2><div class="tiles">' +
        subTiles.map(function (t) { return CNC.tile(t[0], t[1], t[2], t[2] === 'promo-pc-builder').replace(' data-role="category-tile"', ''); }).join('') + '</div></section>' +
      listing({ q: q, base: base, facets: c.facets, basePath: '#/category/' + slug,
        head: '<h2 class="h">' + c.name + (q.sub ? ' · ' + esc(q.sub) : '') + ' <b class="num">' + applyFilters(base, q, [['maker'], ['price']].concat(c.facets)).length + '개</b></h2>' });
    void heroP;
    return { title: si ? subTitle : c.name, html: html };
  };

  P.search = function (r) {
    var q = r.query, term = (q.q || '').trim();
    var base = D.products.filter(function (p) { return matchSearch(p, term); });
    var cats = {}; base.forEach(function (p) { cats[p.cat] = 1; });
    var facets = [];
    Object.keys(cats).forEach(function (s) { CNC.catOf(s).facets.forEach(function (f) { if (!facets.some(function (x) { return x[0] === f[0]; })) facets.push(f); }); });
    if (Object.keys(cats).length > 1) facets = facets.slice(0, 3);
    var emptySearch = '<div class="empty"><h2>"' + esc(term) + '"에 맞는 상품이 없습니다</h2><p>철자를 확인하거나 더 짧은 검색어로 다시 찾아보세요.</p><div class="chip-row">' +
      ['노트북', '모니터', 'SSD', '키보드'].map(function (w) { return '<a class="chip" href="#/search?q=' + encodeURIComponent(w) + '"><span class="btn-face">' + w + '</span></a>'; }).join('') + '</div>' +
      '<div class="tiles" style="margin-top:24px;justify-content:center">' + [['노트북', 'notebook', 'p-nb-ultra14'], ['모니터', 'monitor', 'p-mon-27'], ['PC부품', 'parts', 'p-gpu'], ['주변기기', 'accessories', 'p-hub']].map(function (t) { return CNC.tile(t[0], '#/category/' + t[1], t[2]); }).join('') + '</div></div>';
    if (!term) {
      var html0 = '<section class="listing search-home"><div class="wrap"><div class="results-head"><h1>검색</h1><p class="muted" style="margin-top:8px">찾는 상품 이름이나 사양을 입력하세요.</p></div>' +
        '<div class="narrow" style="margin-top:24px">' + CNC.searchBox('', 'q-page').replace('data-role="site-search"', '') + '</div>' +
        '<div class="panel" style="margin-top:24px"><h2>최근 검색어</h2><div class="chip-row">' + S.get().recentSearch.map(function (w) { return '<a class="chip" href="#/search?q=' + encodeURIComponent(w) + '"><span class="btn-face">' + esc(w) + '</span></a>'; }).join('') + '</div></div></div></section>';
      return { title: '검색', html: html0 };
    }
    var html = listing({ q: q, base: base, facets: facets, basePath: '#/search', emptySearch: emptySearch,
      head: '<h1>"<b>' + esc(term) + '</b>" 검색 결과 <b class="num">' + applyFilters(base, q, [['maker'], ['price']].concat(facets)).length + '개</b></h1>' });
    return { title: '"' + term + '" 검색 결과', html: html };
  };

  P.deals = function (r) {
    var base = D.products.filter(function (p) { return p.was; });
    var html = '<section class="sec wrap" style="padding-top:8px;padding-bottom:24px">' + CNC.crumbs([['홈', '#/'], ['특가']]) +
      '<h1 class="page-title" style="margin:8px 0 24px">이번 주 특가</h1><div class="deal4">' +
      D.deals.map(function (d) { var p = prod(d.pid); var left = (p.stock % 7) + 3; return '<div class="deal-card"><a class="box" href="#/product/' + p.id + '" aria-label="' + esc(p.name) + '"><span class="pct" aria-hidden="true">%</span><img src="' + p.imgSrc + '" alt=""></a><h2 style="font-size:16px">' + d.label + '</h2><p>' + esc(d.text) + '</p><p class="num" style="font-weight:700">' + CNC.won(p.price) + (p.was ? ' <span class="price-was">' + CNC.won(p.was) + '</span>' : '') + '</p><p class="muted num" style="font-size:13px">남은 특가 수량 ' + left + '개</p></div>'; }).join('') +
      '</div></section>' +
      listing({ q: r.query, base: base, facets: [['part', '부품 종류']].filter(function () { return false; }), basePath: '#/deals', sale: true,
        head: '<h2 class="h">할인 상품 <b class="num">' + applyFilters(base, r.query, [['maker'], ['price']]).length + '개</b></h2>' });
    return { title: '이번 주 특가', html: html };
  };

  // 분류별 특가 — 회색 머리 띠(제목·기간·소개·대표 사진) + 그 분류의 할인 상품 목록(특가 상품이 첫 줄)
  P.dealsCat = function (r, cat) {
    var d = D.deals.filter(function (x) { return x.cat === cat; })[0], c = CNC.catOf(cat), hp = prod(d.pid);
    var base = D.products.filter(function (p) { return p.cat === cat && (p.was || p.id === d.pid); });
    if (base.length < 3) base = D.products.filter(function (p) { return p.cat === cat; });
    base = [hp].concat(base.filter(function (p) { return p.id !== hp.id; }));
    var html = '<section class="cat-hero"><div class="wrap"><div>' + CNC.crumbs([['홈', '#/'], ['특가', '#/deals'], [d.label]]) +
        '<h1>' + d.label + '</h1><p class="period">' + icon('calendar') + '<span class="num">' + D.banners[1].period + '</span></p><p style="margin-top:12px">' + esc(d.intro) + '</p>' +
        '<p class="deal-hl"><span class="tag-sale">이번 주</span><b>' + esc(d.text) + '</b></p>' +
        '<div class="chip-row" aria-label="다른 분류 특가">' + D.deals.filter(function (x) { return x.cat !== cat; }).map(function (x) { return '<a class="chip" href="#/deals/' + x.cat + '"><span class="btn-face">' + x.label + '</span></a>'; }).join('') + '</div>' +
      '</div><div class="hero-pic" data-role="category-hero"><img src="' + hp.imgSrc + '" alt="' + esc(hp.name) + '"></div></div></section>' +
      listing({ q: Object.assign({ view: r.query.view || 'grid' }, r.query), base: base, facets: [], basePath: '#/deals/' + cat, sale: true, keepOrder: true,
        head: '<h2 class="h">' + c.name + ' 특가 상품 <b class="num">' + applyFilters(base, r.query, [['maker'], ['price']]).length + '개</b></h2>' });
    return { title: d.label, html: html };
  };
  // 브랜드 — 회색 머리 띠(브랜드 이름·소개·대표 상품 사진·취급 분류) + 그 브랜드 상품 목록
  // 자체 조립 PC 브랜드 — 상품 대신 추천 구성 3가지가 첫 줄
  function houseBrand(b) {
    var cards = D.builder.presets.map(function (p) {
      var c = CNC.bdCalc(p.pick);
      var gpu = CNC.bdPart('gpu', p.pick.gpu), cpu = CNC.bdPart('cpu', p.pick.cpu), ram = CNC.bdPart('ram', p.pick.ram);
      return '<article class="bd-cand house-card"><span class="key">' + p.name + ' PC</span><p class="muted sp">' + esc(p.desc) + '</p>' +
        '<ul class="house-spec"><li>' + esc(cpu.name) + '</li><li>' + esc(ram.name) + '</li><li>' + esc(gpu.name) + '</li></ul>' +
        '<div class="bottom"><span class="price">' + CNC.wonHtml(c.total) + '</span>' + CNC.btn('이 구성으로 견적', { href: '#/pc-builder?preset=' + p.key, cls: 'btn-primary' }) + '</div></article>';
    }).join('');
    var html = '<section class="cat-hero"><div class="wrap"><div>' + CNC.crumbs([['홈', '#/'], ['브랜드'], [b.name]]) +
        '<h1>' + b.name + '</h1><p>' + esc(b.intro) + '</p>' +
        '<ul class="benefits"><li>' + icon('check') + '조립·동작 검수 포함</li><li>' + icon('check') + '1년 무상 출장 점검</li><li>' + icon('check') + '부품별 제조사 보증 그대로</li></ul>' +
      '</div><div class="hero-pic photo" data-role="category-hero"><img src="assets/img/promo-pc-builder.webp" alt="작업대에서 PC 부품을 조립하는 손"></div></div></section>' +
      '<section class="listing"><div class="wrap"><div class="results-head" style="text-align:left;border:0"><h2 class="h">추천 구성 <b class="num">3개</b></h2></div><div class="bd-cands" style="margin-top:0">' + cards + '</div>' +
      '<p style="margin-top:24px">' + CNC.btn('부품을 직접 골라 견적 내기', { href: '#/pc-builder', cls: 'btn-outline btn-l', icon: 'tools' }) + '</p></div></section>';
    return { title: b.name, html: html };
  }
  P.brand = function (r, slug) {
    var b = D.brands.filter(function (x) { return x.slug === slug; })[0];
    if (b.house) return houseBrand(b);
    var hp = prod(b.hero);
    var base = D.products.filter(function (p) { return p.maker === b.name; });
    base = [hp].concat(base.filter(function (p) { return p.id !== hp.id; }));
    var cats = []; base.forEach(function (p) { if (cats.indexOf(p.cat) < 0) cats.push(p.cat); });
    var html = '<section class="cat-hero"><div class="wrap"><div>' + CNC.crumbs([['홈', '#/'], ['브랜드'], [b.name]]) +
        '<h1>' + b.name + '</h1><p>' + esc(b.intro) + '</p>' +
        '<p class="muted num" style="margin-top:8px">상품 ' + base.length + '개 · 평균 평점 ' + (Math.round(base.reduce(function (s, p) { return s + p.rating; }, 0) / base.length * 10) / 10) + '</p>' +
        '<div class="chip-row" aria-label="' + b.name + ' 분류">' + cats.map(function (c) { return '<a class="chip" href="#/category/' + c + '?maker=' + encodeURIComponent(b.name) + '"><span class="btn-face">' + CNC.catOf(c).name + '</span></a>'; }).join('') + '</div>' +
      '</div><div class="hero-pic" data-role="category-hero"><img src="' + hp.imgSrc + '" alt="' + esc(hp.name) + '"></div></div></section>' +
      listing({ q: Object.assign({ view: r.query.view || 'grid' }, r.query), base: base, facets: [], basePath: '#/brand/' + slug, keepOrder: true,
        head: '<h2 class="h">' + b.name + ' 상품 <b class="num">' + applyFilters(base, r.query, [['maker'], ['price']]).length + '개</b></h2>' });
    return { title: b.name, html: html };
  };

  P.event = function (r, id) {
    var b = D.banners.filter(function (x) { return x.id === id; })[0];
    if (!b) return P.notFound(r);
    var base = b.items.map(prod);
    var html = '<section class="cat-hero"><div class="wrap"><div>' + CNC.crumbs([['홈', '#/'], ['기획전', id === 'new-semester' ? null : '#/event/new-semester'], id === 'new-semester' ? null : [b.title.split(' — ')[0]]].filter(Boolean)) +
        '<h1>' + esc(b.title.split(' — ')[0]) + '</h1><p class="period">' + icon('calendar') + '<span class="num">' + b.period + '</span></p><p style="margin-top:12px">' + esc(b.sub) + '</p>' +
        '<ul class="benefits">' + b.benefits.map(function (x) { return '<li>' + icon('check') + esc(x) + '</li>'; }).join('') + '</ul>' +
        (id === 'new-semester' ? '<div class="side-link">' + CNC.btn('게이밍 장비 특가도 보기', { href: '#/event/gaming-week', cls: 'btn-outline' }) + '</div>' : '') +
      '</div><div class="hero-pic photo" data-role="category-hero"><img src="assets/img/' + b.img + '.webp" alt="' + esc(b.imgAlt) + '"></div></div></section>' +
      listing({ q: Object.assign({ view: r.query.view || 'grid' }, r.query), base: base, facets: [], basePath: '#/event/' + id, sale: true,
        head: '<h2 class="h">기획전 상품 <b class="num">' + base.length + '개</b></h2>' });
    return { title: b.title.split(' — ')[0], html: html };
  };

  // ================= 상품 상세 =================
  function pdpState(p) {
    var v = CNC.view.pdp;
    if (!v || v.id !== p.id) {
      v = CNC.view.pdp = { id: p.id, opts: {}, qty: 1, ship: 'parcel', img: 0, rvSort: 'new', rvForm: false, qForm: false, rvErr: '', qErr: '', rvStars: 0 };
      (p.options || []).forEach(function (o) { var first = o.values.filter(function (x) { return !x.soldout; })[0]; v.opts[o.name] = first ? first.v : ''; });
    }
    return v;
  }
  function optAdd(p, v) { var add = 0; (p.options || []).forEach(function (o) { o.values.forEach(function (x) { if (x.v === v.opts[o.name]) add += x.add; }); }); return add; }
  function optLabel(p, v) { return (p.options || []).map(function (o) { return v.opts[o.name]; }).filter(Boolean).join(' · '); }

  P.product = function (r, id) {
    var p = prod(id), v = pdpState(p), st = S.get(), cat = CNC.catOf(p.cat), rt = S.ratingOf(id), reviews = S.reviewsOf(id), qna = S.qnaOf(id);
    if (st.recent[0] !== id) { st.recent = [id].concat(st.recent.filter(function (x) { return x !== id; })).slice(0, 6); S.commit(); }
    var unit = p.price + optAdd(p, v), total = unit * v.qty, sold = p.stock === 0;
    var inCmp = st.compare.indexOf(id) >= 0, wished = st.wish.indexOf(id) >= 0;
    var tab = r.query.tab || '';
    var opts = (p.options || []).map(function (o, oi) {
      var cur = v.opts[o.name];
      var soldVals = o.values.filter(function (x) { return x.soldout; });
      return '<fieldset style="border:0;margin:0;padding:0"><legend class="grp-label" style="width:100%">' + o.name + '<span>' + esc(cur) + '</span></legend><div class="vals">' + o.values.map(function (x, i) {
        var idd = 'o' + oi + '-' + i;
        return '<label class="opt-chip" for="' + idd + '"><input type="radio" name="opt-' + oi + '" id="' + idd + '" data-change="pdp-opt" data-o="' + esc(o.name) + '" value="' + esc(x.v) + '"' + (cur === x.v ? ' checked' : '') + (x.soldout ? ' disabled aria-describedby="sold-' + oi + '"' : '') + '><span>' + esc(x.v) +
          (x.add ? ' <span class="muted num">+' + CNC.n(x.add) + '원</span>' : '') + (x.soldout ? ' <span class="tag-soldout">품절</span>' : '') + '</span></label>';
      }).join('') + '</div>' +
      (soldVals.length ? '<p class="restock" id="sold-' + oi + '">' + icon('info') + '<span>' + esc(soldVals.map(function (x) { return x.v; }).join(', ')) + ' 옵션은 품절입니다.</span><button class="text-btn" type="button" data-action="restock" data-id="' + p.id + '">' + icon('bell') + '재입고 알림</button></p>' : '') +
      '</fieldset>';
    }).join('');
    var shipCards = [['parcel', 'truck-side', '택배', '내일 도착'], ['today', 'shipping-fast', '오늘 출발', '14:00 전 결제'], ['install', 'tools', '설치 배송', p.cat === 'monitor' || p.cat === 'desktop' ? '2–4일, 기사 방문' : '대상 아님']];
    var installOk = p.cat === 'monitor' || p.cat === 'desktop';
    var stockLine = sold ? '<span class="stock out"><b>품절</b></span><span class="muted">입고 예정 1월 둘째 주</span>' : '<span class="stock' + (p.stock < 10 ? ' low' : '') + '">재고 있음</span><span class="num">남은 수량 ' + p.stock + '개</span>';
    var d1 = new Date(); d1.setDate(d1.getDate() + (v.ship === 'install' ? 3 : 1));
    var arrive = v.ship === 'install' ? '설치 예정 ' + S.fmtDate(d1) + ' 전후 (기사님 전화 확인)' : '도착 예정 ' + S.fmtDate(d1);
    var thumbs = [0, 1, 2];
    var side = '<div class="pdp-side side" data-role="buy-zone">' +
      '<span class="vat">부가세 포함 ' + icon('exchange') + '</span>' +
      '<div class="pdp-price"><span data-role="pdp-price">' + CNC.wonHtml(unit) + '</span>' + (p.was ? '<span class="was num">' + CNC.won(p.was) + '</span><span class="tag-sale">' + Math.round((1 - p.price / p.was) * 100) + '% 할인</span>' : '') + '</div>' +
      '<div class="inst"><a href="#/product/' + id + '?tab=ship" data-action="inst">무이자 할부 최대 12개월</a></div>' +
      '<div class="pdp-opts">' + opts +
        '<div class="qty-line"><span class="grp-label">수량</span><div class="qty" role="group" aria-label="수량"><button type="button" data-action="pdp-qty" data-d="-1" aria-label="수량 줄이기"' + (v.qty <= 1 ? ' disabled' : '') + ' id="q-minus">' + icon('minus') + '</button><output aria-live="polite" class="num">' + v.qty + '</output><button type="button" data-action="pdp-qty" data-d="1" aria-label="수량 늘리기" id="q-plus"' + (sold ? ' disabled' : '') + '>' + icon('plus') + '</button></div>' +
        '<div class="sum-line"><span>합계' + (optLabel(p, v) ? ' <span class="muted">(' + esc(optLabel(p, v)) + ')</span>' : '') + '</span><b class="num" data-role="pdp-total">' + CNC.won(total) + '</b></div></div>' +
      '</div>' +
      '<div class="ship-box"><div class="where"><div>배송지<br><a href="#/mypage/address">' + esc(st.address.line1.split(' ').slice(0, 2).join(' ')) + '</a></div><div class="r">출고지<br><a href="#/cs/notice/n7">코어앤칩 물류센터</a></div></div>' +
        '<fieldset style="border:0;padding:0;margin:0"><legend class="sr-only">배송 방법</legend><div class="ship-cards">' + shipCards.map(function (s) {
          var dis = s[0] === 'install' && !installOk;
          return '<label class="opt-card"><input type="radio" name="ship" value="' + s[0] + '" data-change="pdp-ship"' + (v.ship === s[0] ? ' checked' : '') + (dis ? ' disabled' : '') + '>' + icon(s[1]) + '<b>' + s[2] + '</b><span class="sub">' + s[3] + '</span></label>';
        }).join('') + '</div></fieldset>' +
        '<div class="ship-meta"><span class="sl">' + stockLine + '</span><b class="ship-date">' + (sold ? '재입고 알림을 받을 수 있습니다' : arrive) + '</b></div>' +
        '<div class="buy-row">' + (sold ? CNC.btn('재입고 알림 신청', { cls: 'btn-dark btn-xl', action: 'restock', attrs: ' data-id="' + id + '"', icon: 'bell' })
          : CNC.btn('장바구니', { cls: 'btn-primary btn-xl', action: 'add-to-cart', icon: 'shopping-cart', attrs: ' data-pdp="1"' })) +
          '<button class="btn wish-btn btn-xl" type="button" data-action="wish" data-id="' + id + '" aria-pressed="' + wished + '" aria-label="찜하기"><span class="btn-face">' + icon('heart') + '</span></button></div>' +
        (sold ? '' : CNC.btn('바로 구매', { cls: 'btn-dark btn-xl btn-block', action: 'buy-now' })) +
      '</div>' +
      '<button class="btn btn-block cmp-full" type="button" data-action="compare-toggle" data-id="' + id + '" aria-pressed="' + inCmp + '"><span class="btn-face">' + icon(inCmp ? 'check' : 'scale') + (inCmp ? '비교함에 담김 (' + st.compare.length + '/4)' : '비교 담기') + '</span></button>' +
      (st.compare.length ? '<p style="text-align:center"><a class="link-plain" href="#/compare">비교함 보기 (' + st.compare.length + ') ' + icon('arrow-right') + '</a></p>' : '') +
      '</div>';

    var rvSorted = reviews.slice();
    if (v.rvSort === 'high') rvSorted.sort(function (a, b) { return b.stars - a.stars || b.ts - a.ts; });
    if (v.rvSort === 'low') rvSorted.sort(function (a, b) { return a.stars - b.stars || b.ts - a.ts; });
    var maxD = Math.max.apply(null, rt.dist.concat(1));
    var rvForm = v.rvForm ? '<form class="form-card" data-submit="review" novalidate><h3 style="font-size:16px">후기 쓰기</h3>' +
      '<fieldset style="border:0;margin:0;padding:0"><legend class="field-label">별점</legend><div class="star-input">' + [1, 2, 3, 4, 5].map(function (n) { return '<label class="' + (v.rvStars >= n ? 'on' : '') + '"><input type="radio" name="stars" value="' + n + '" data-change="rv-star"' + (v.rvStars === n ? ' checked' : '') + ' aria-label="' + n + '점"></label>'; }).join('') + '</div></fieldset>' +
      '<div class="field"><label for="rv-title">제목</label><input class="input" id="rv-title" name="title" maxlength="40" placeholder="한 줄로 요약해 주세요"></div>' +
      '<div class="field"><label for="rv-text">내용</label><textarea class="textarea" id="rv-text" name="text" maxlength="500" placeholder="사용해 보니 어땠나요? (10자 이상)"' + (v.rvErr ? ' aria-invalid="true" aria-describedby="rv-err"' : '') + ' data-input="rv-clear"></textarea>' +
        (v.rvErr ? '<p class="err" id="rv-err">' + icon('exclamation') + v.rvErr + '</p>' : '') + '</div>' +
      '<div class="inline">' + CNC.btn('취소', { cls: 'btn-ghost btn-l', action: 'rv-cancel' }) + CNC.btn('후기 등록', { cls: 'btn-primary btn-l', type: 'submit' }) + '</div></form>' : '';
    var qForm = v.qForm ? '<form class="form-card" data-submit="qna" novalidate><h3 style="font-size:16px">상품 문의하기</h3>' +
      '<div class="field"><label for="qa-type">문의 유형</label><select class="select" id="qa-type" name="type"><option>상품</option><option>배송</option><option>교환/반품</option><option>기타</option></select></div>' +
      '<div class="field"><label for="qa-text">내용</label><textarea class="textarea" id="qa-text" name="text" maxlength="300" placeholder="궁금한 점을 적어 주세요 (5자 이상)"' + (v.qErr ? ' aria-invalid="true" aria-describedby="qa-err"' : '') + ' data-input="qa-clear"></textarea>' + (v.qErr ? '<p class="err" id="qa-err">' + icon('exclamation') + v.qErr + '</p>' : '') + '</div>' +
      '<label class="chk-row" for="qa-secret"><input class="chk" type="checkbox" id="qa-secret" name="secret"><span>비밀글로 문의하기 ' + icon('lock') + '</span></label>' +
      '<div class="inline">' + CNC.btn('취소', { cls: 'btn-ghost btn-l', action: 'qa-cancel' }) + CNC.btn('문의 등록', { cls: 'btn-primary btn-l', type: 'submit' }) + '</div></form>' : '';

    var html = '<div class="pdp"><div class="wrap">' + CNC.crumbs([['홈', '#/'], [cat.name, '#/category/' + cat.slug], [p.sub, CNC.subHref(cat.slug, p.sub)], ['상품번호 ' + p.code]]) +
      '<div class="pdp-top"><div><h1>' + esc(p.name) + '</h1>' +
        '<div class="rate-line">' + CNC.stars(rt.avg, 'lg') + '<span class="num" style="font-weight:700">' + rt.avg.toFixed(1) + '</span><a href="#/product/' + id + '?tab=reviews"><span class="cnt">' + rt.count + '</span>후기</a><a href="#/product/' + id + '?tab=qna"><span class="cnt">' + qna.length + '</span>문의</a></div>' +
        '<div class="gallery"><div class="main"><img src="' + p.imgSrc + '" alt="' + esc(p.name) + ' 제품 사진" style="' + (v.img === 1 ? 'transform:scale(1.35)' : v.img === 2 ? 'transform:scaleX(-1)' : '') + '"></div>' +
          '<div class="thumbs" role="group" aria-label="사진 고르기">' + thumbs.map(function (i) { return '<button type="button" data-action="pdp-img" data-i="' + i + '" aria-pressed="' + (v.img === i) + '" aria-label="사진 ' + (i + 1) + '"><img src="' + p.imgSrc + '" alt="" style="' + (i === 1 ? 'transform:scale(1.35)' : i === 2 ? 'transform:scaleX(-1)' : '') + '"></button>'; }).join('') + '</div></div>' +
      '</div>' + side + '</div>' +
      '<section class="inst-box" id="inst" aria-labelledby="t-inst"><h2 id="t-inst">무이자 할부 안내</h2><table><tr><th scope="row">한빛카드</th><td>2~6개월 무이자</td></tr><tr><th scope="row">누리카드</th><td>2~12개월 무이자 (100만 원 이상)</td></tr><tr><th scope="row">다온카드</th><td>2~3개월 무이자</td></tr></table>' +
        '<p class="muted" style="font-size:12px;margin-top:8px">월 ' + CNC.won(Math.round(unit / 12 / 10) * 10) + '부터 (12개월 기준) · 행사 기간 2026.12.01 – 2026.12.31</p></section>' +
      '</div>' +
      '<nav class="pdp-tabs" aria-label="상품 정보 탭"><div class="wrap">' +
        [['info', '상품정보'], ['spec', '사양'], ['reviews', '후기', rt.count], ['qna', '문의', qna.length], ['ship', '배송/교환']].map(function (t) { return '<a href="#/product/' + id + '?tab=' + t[0] + '"' + (tab === t[0] ? ' aria-current="true"' : '') + ' data-action="tab-jump" data-t="' + t[0] + '">' + t[1] + (t[2] !== undefined ? '<span class="n">' + t[2] + '</span>' : '') + '</a>'; }).join('') +
      '</div></nav>' +
      '<section class="pdp-sec wrap" id="info" aria-labelledby="t-info"><h2 id="t-info">상품정보</h2><div class="info-split"><div><p><b>' + esc(p.short) + '</b></p><p style="margin-top:16px">' + esc(p.name) + '은(는) ' + p.bullets.join(', ') + ' 구성입니다. 받은 날부터 30일 안에 교환·반품을 신청할 수 있고, 설치가 필요한 상품은 출장 설치를 함께 접수할 수 있습니다.</p></div>' +
        '<dl class="dl"><dt>상품번호</dt><dd class="num">' + p.code + '</dd><dt>제조사</dt><dd>' + p.maker + '</dd><dt>모델명</dt><dd>' + esc(p.name.split(' · ')[0]) + '</dd><dt>분류</dt><dd>' + cat.name + ' / ' + p.sub + '</dd><dt>원산지</dt><dd>중국 (제조사 조립)</dd></dl></div></section>' +
      '<section class="pdp-sec wrap" id="spec" aria-labelledby="t-spec"><h2 id="t-spec">사양</h2><table class="spec-table"><tbody>' + p.table.map(function (t) { return '<tr><th scope="row">' + t[0] + '</th><td>' + esc(t[1]) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<p style="margin-top:12px">' + CNC.btn(inCmp ? '비교함 보기' : '비교함에 담고 사양 비교', { href: inCmp ? '#/compare' : null, action: inCmp ? null : 'compare-and-go', cls: 'btn-outline', attrs: ' data-id="' + id + '"', icon: 'scale' }) + '</p></section>' +
      '<section class="pdp-sec reviews-band" id="reviews" aria-labelledby="t-rv"><div class="wrap"><h2 id="t-rv">후기</h2>' +
        '<div class="rv-head"><div><div class="rv-avg">' + CNC.stars(rt.avg, 'lg') + '<span class="n">' + rt.avg.toFixed(1) + '</span></div><p class="muted num" style="margin-top:4px">후기 ' + rt.count + '개</p></div>' +
          '<div>' + CNC.btn('후기 쓰기', { cls: 'btn-outline', action: 'rv-open', icon: 'pencil' }) + '</div>' +
          '<div class="rv-dist" aria-label="별점 분포">' + [1, 2, 3, 4, 5].map(function (n) { var c = rt.dist[n - 1]; return '<span class="bar"><span class="num">' + c + '</span><i><b style="height:' + Math.round((c / maxD) * 100) + '%"></b></i><span>' + n + '점</span></span>'; }).join('') + '</div></div>' +
        rvForm +
        '<div class="rv-cards">' + rvSorted.slice(0, 6).map(function (x) { return '<article class="rv-card"><h3>' + esc(x.title) + '</h3>' + CNC.stars(x.stars) + '<p>' + esc(x.text) + '</p><span class="who"><span>' + esc(x.who) + '</span><span>' + (x.age || '') + '</span><span>' + x.date + '</span>' + (x.mine ? '<span class="mine">내 후기</span>' : '') + '</span></article>'; }).join('') + '</div>' +
        '<div class="rv-tools"><b>전체 후기 <span class="num">' + rt.count + '</span></b><label class="pill-select"><span class="sr-only">후기 정렬</span><select data-change="rv-sort" id="rv-sort"><option value="new"' + (v.rvSort === 'new' ? ' selected' : '') + '>최신 순</option><option value="high"' + (v.rvSort === 'high' ? ' selected' : '') + '>별점 높은 순</option><option value="low"' + (v.rvSort === 'low' ? ' selected' : '') + '>별점 낮은 순</option></select></label></div>' +
        '<ul class="rv-list">' + rvSorted.slice(0, v.rvMore ? 40 : 5).map(function (x) { return '<li><div class="top">' + CNC.stars(x.stars) + '<span>' + esc(x.who) + '</span><span>' + x.date + '</span>' + (x.mine ? '<span class="new-flag">내 후기</span>' : '') + '</div><h3>' + esc(x.title) + '</h3><p>' + esc(x.text) + '</p></li>'; }).join('') + '</ul>' +
        (rvSorted.length > 5 && !v.rvMore ? '<p style="text-align:center;margin-top:12px">' + CNC.btn('후기 더 보기 (' + (rvSorted.length - 5) + ')', { cls: 'btn-outline', action: 'rv-more' }) + '</p>' : '') +
      '</div></section>' +
      '<section class="pdp-sec wrap" id="qna" aria-labelledby="t-qna"><div class="sec-head"><h2 id="t-qna" style="margin:0">문의 <span class="num muted" style="font-size:18px">' + qna.length + '</span></h2>' + CNC.btn('문의하기', { cls: 'btn-outline', action: 'qa-open', icon: 'comment-alt' }) + '</div>' + qForm +
        '<ul class="qna-list" style="margin-top:12px">' + qna.map(function (x) {
          var mine = x.mine;
          var hidden = x.secret && !mine;
          return '<li><details><summary><span class="st ' + (x.answer ? 'done' : 'wait') + '">' + icon(x.answer ? 'check' : 'clock') + (x.answer ? '답변 완료' : '답변 대기') + '</span><span class="tp muted">' + x.type + '</span><span>' + (x.secret ? icon('lock') + ' ' : '') + esc(hidden ? '비밀글입니다' : x.title) + (mine ? ' <span class="new-flag">내 문의</span>' : '') + '</span><span class="wh muted">' + x.who + '</span><span class="tm">' + x.date + '</span></summary>' +
            '<div class="a">' + (hidden ? '작성자만 볼 수 있는 문의입니다.' : '<b>질문</b>' + esc(x.title) + (x.answer ? '<b style="margin-top:8px">코어앤칩 답변</b>' + esc(x.answer) : '<b style="margin-top:8px">답변</b>담당자가 확인 중입니다. 영업일 기준 1일 안에 답변드립니다.')) + '</div></details></li>';
        }).join('') + '</ul></section>' +
      '<section class="pdp-sec wrap" id="ship" aria-labelledby="t-ship"><h2 id="t-ship">배송/교환</h2><div class="svc3">' +
        '<div><div class="vis">' + icon('shipping-fast') + '</div><h3>배송</h3><ul><li>평일 14:00 전 결제 시 오늘 출발</li><li>5만 원 이상 무료 배송, 미만 3,000원</li><li>제주·도서 지역 추가 3,000원</li></ul></div>' +
        '<div><div class="vis">' + icon('exchange') + '</div><h3>교환·반품</h3><ul><li>받은 날부터 30일 안에 신청</li><li>단순 변심 왕복 배송비 6,000원</li><li>포장 개봉 후 사용 흔적이 있으면 제한</li></ul><a class="link-plain" href="#/cs/notice/n5">접수 방법 ' + icon('arrow-right') + '</a></div>' +
        '<div><div class="vis">' + icon('tools') + '</div><h3>설치·AS</h3><ul><li>모니터·데스크톱 출장 설치 25,000원</li><li>보증 기간 안 불량은 무상 수리</li></ul><a class="link-plain" href="#/service/visit">출장 접수 ' + icon('arrow-right') + '</a></div>' +
      '</div></section></div>' +
      (sold ? '' : '<div class="sticky-buy" data-role="sticky-buy"><span class="p">' + CNC.won(total) + '</span>' + CNC.btn('장바구니', { cls: 'btn-primary', action: 'add-to-cart', icon: 'shopping-cart', attrs: ' data-pdp="1"' }) + CNC.btn('바로 구매', { cls: 'btn-dark', action: 'buy-now' }) + '</div>');
    return { title: p.name, html: html, body: 'pdp-page no-tabbar' + (sold ? '' : ''),
      after: function () { if (tab) { var t = document.getElementById(tab); if (t && !CNC.view.pdpNoScroll) t.scrollIntoView(); } CNC.view.pdpNoScroll = false; } };
  };
  function cur() { var r = CNC.parse(); return prod(r.parts[1]); }
  CNC.changes['pdp-opt'] = function (el) { var v = CNC.view.pdp; v.opts[el.getAttribute('data-o')] = el.value; CNC.view.pdpNoScroll = true; CNC.refresh(); };
  CNC.changes['pdp-ship'] = function (el) { CNC.view.pdp.ship = el.value; CNC.view.pdpNoScroll = true; CNC.refresh(); };
  A['pdp-qty'] = function (el) { var v = CNC.view.pdp; v.qty = Math.max(1, Math.min(10, v.qty + Number(el.getAttribute('data-d')))); CNC.view.pdpNoScroll = true; CNC.refresh(); };
  A['pdp-img'] = function (el) { CNC.view.pdp.img = Number(el.getAttribute('data-i')); CNC.view.pdpNoScroll = true; CNC.refresh(); };
  A['add-to-cart'] = function (el) {
    if (el.disabled) return;
    var p;
    if (el.getAttribute('data-pdp')) { p = cur(); var v = CNC.view.pdp; CNC.showAdded(CNC.addToCart(p.id, { label: optLabel(p, v), add: optAdd(p, v) }, v.qty)); }
    else CNC.showAdded(CNC.addToCart(el.getAttribute('data-id')));
    CNC.refreshHeaderOnly();
  };
  A['buy-now'] = function () {
    var p = cur(), v = CNC.view.pdp;
    CNC.view.buyNow = { pid: p.id, opt: optLabel(p, v), add: optAdd(p, v), qty: v.qty };
    if (!CNC.requireLogin('#/checkout?now=1')) return;
    CNC.go('#/checkout?now=1');
  };
  A.restock = function (el) { var st = S.get(); var id = el.getAttribute('data-id'); if (st.restock.indexOf(id) < 0) st.restock.push(id); S.commit(); CNC.toast('재입고 시 알림을 보내 드립니다'); };
  A.inst = function () { var b = document.getElementById('inst'); if (b) b.scrollIntoView({ block: 'center' }); };
  A['tab-jump'] = function (el) { var t = el.getAttribute('data-t'); var r = CNC.parse(); history.replaceState(null, '', '#/product/' + r.parts[1] + '?tab=' + t); CNC.refresh(); var s = document.getElementById(t); if (s) { s.scrollIntoView(); var h = s.querySelector('h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } } };
  A['compare-and-go'] = function (el) { var st = S.get(), id = el.getAttribute('data-id'); if (st.compare.indexOf(id) < 0) { if (st.compare.length >= 4) st.compare.shift(); st.compare.push(id); S.commit(); } CNC.go('#/compare'); };
  A['rv-open'] = function () { if (!CNC.requireLogin(location.hash)) return; CNC.view.pdp.rvForm = true; CNC.view.pdp.rvErr = ''; CNC.view.pdpNoScroll = true; CNC.refresh(); var t = document.getElementById('rv-title'); if (t) t.focus(); };
  A['rv-cancel'] = function () { CNC.view.pdp.rvForm = false; CNC.view.pdpNoScroll = true; CNC.refresh(); };
  A['rv-more'] = function () { CNC.view.pdp.rvMore = true; CNC.view.pdpNoScroll = true; CNC.refresh(); };
  CNC.changes['rv-star'] = function (el) { CNC.view.pdp.rvStars = Number(el.value); document.querySelectorAll('.star-input label').forEach(function (l, i) { l.classList.toggle('on', i < Number(el.value)); }); };
  CNC.changes['rv-sort'] = function (el) { CNC.view.pdp.rvSort = el.value; CNC.view.pdpNoScroll = true; CNC.refresh(); };
  CNC.inputs['rv-clear'] = function (el) { if (CNC.view.pdp.rvErr && el.value.trim().length >= 10) { CNC.view.pdp.rvErr = ''; el.removeAttribute('aria-invalid'); var e = document.getElementById('rv-err'); if (e) e.remove(); } };
  CNC.submits.review = function (f) {
    var v = CNC.view.pdp, p = cur(), text = f.text.value.trim(), title = f.title.value.trim();
    if (!v.rvStars || text.length < 10) {
      var keepT = title, keepX = f.text.value;
      v.rvErr = !v.rvStars ? '별점을 골라 주세요.' + (text.length < 10 ? ' 내용은 10자 이상 적어 주세요.' : '') : '내용을 10자 이상 적어 주세요.';
      CNC.view.pdpNoScroll = true; CNC.refresh();
      var ff = document.querySelector('[data-submit=review]'); ff.title.value = keepT; ff.text.value = keepX; ff.text.focus(); return;
    }
    var st = S.get(); st.reviewsAdded[p.id] = st.reviewsAdded[p.id] || [];
    st.reviewsAdded[p.id].push({ id: p.id + '-m' + Date.now(), stars: v.rvStars, title: title || text.slice(0, 18), text: text, who: st.user.name.slice(0, 1) + '*' + st.user.name.slice(-1), age: '30대', date: S.fmtDate(new Date()), ts: Date.now(), mine: true, pid: p.id });
    S.commit(); v.rvForm = false; v.rvStars = 0; v.rvErr = ''; v.rvSort = 'new'; CNC.view.pdpNoScroll = true; CNC.refresh(); CNC.toast('후기를 등록했습니다');
    var s = document.getElementById('reviews'); if (s) s.scrollIntoView();
  };
  A['qa-open'] = function () { if (!CNC.requireLogin(location.hash)) return; CNC.view.pdp.qForm = true; CNC.view.pdp.qErr = ''; CNC.view.pdpNoScroll = true; CNC.refresh(); var t = document.getElementById('qa-type'); if (t) t.focus(); };
  A['qa-cancel'] = function () { CNC.view.pdp.qForm = false; CNC.view.pdpNoScroll = true; CNC.refresh(); };
  CNC.inputs['qa-clear'] = function (el) { if (CNC.view.pdp.qErr && el.value.trim().length >= 5) { CNC.view.pdp.qErr = ''; el.removeAttribute('aria-invalid'); var e = document.getElementById('qa-err'); if (e) e.remove(); } };
  CNC.submits.qna = function (f) {
    var v = CNC.view.pdp, p = cur(), text = f.text.value.trim();
    if (text.length < 5) { var t = f.type.value; v.qErr = '문의 내용을 5자 이상 적어 주세요.'; CNC.view.pdpNoScroll = true; CNC.refresh(); var ff = document.querySelector('[data-submit=qna]'); ff.type.value = t; ff.text.focus(); return; }
    var st = S.get(); st.qnaAdded[p.id] = st.qnaAdded[p.id] || [];
    st.qnaAdded[p.id].push({ id: p.id + '-qm' + Date.now(), type: f.type.value, title: text, answer: null, who: st.user.id.slice(0, 2) + '***', date: S.fmtDate(new Date()), ts: Date.now(), secret: f.secret.checked, mine: true, pid: p.id });
    S.commit(); v.qForm = false; CNC.view.pdpNoScroll = true; CNC.refresh(); CNC.toast('문의를 등록했습니다. 답변 대기 중입니다');
    var s = document.getElementById('qna'); if (s) s.scrollIntoView();
  };

  // ================= 사양 비교 =================
  P.compare = function () {
    var st = S.get(), list = st.compare.map(prod).filter(Boolean);
    if (!list.length) {
      return { title: '사양 비교', html: '<section class="cmp-page"><div class="wrap"><h1>사양 비교</h1><p class="empty-msg">비교함에 담긴 상품이 없습니다</p><p style="margin-top:12px">' + CNC.btn('메인으로', { href: '#/', cls: 'btn-outline' }) + '</p>' +
        '<p class="muted" style="margin-top:24px;font-size:13px">상품 목록이나 상세에서 [비교]를 누르면 최대 4개까지 담을 수 있습니다.</p></div></section>' };
    }
    var keys = []; list.forEach(function (p) { p.table.forEach(function (t) { if (keys.indexOf(t[0]) < 0) keys.push(t[0]); }); });
    var val = function (p, k) { var t = p.table.filter(function (x) { return x[0] === k; })[0]; return t ? t[1] : '–'; };
    var onlyDiff = CNC.view.cmpDiff;
    var rows = keys.map(function (k) { var vals = list.map(function (p) { return val(p, k); }); var diff = vals.some(function (x) { return x !== vals[0]; }); return { k: k, vals: vals, diff: diff && list.length > 1 }; });
    if (onlyDiff) rows = rows.filter(function (r) { return r.diff; });
    var html = '<section class="cmp-page"><div class="wrap"><h1>사양 비교</h1>' +
      '<div class="cmp-tools"><p class="muted num">' + list.length + '개 상품 비교 중 (최대 4개)</p><label class="chk-row" for="cmp-diff"><input class="chk" type="checkbox" id="cmp-diff" data-change="cmp-diff"' + (onlyDiff ? ' checked' : '') + '><span>다른 항목만 보기</span></label></div>' +
      '<div class="cmp-scroll"><table class="cmp-table"><thead><tr><th scope="col">상품</th>' + list.map(function (p) {
        return '<td><div class="prod"><span class="ph"><img src="' + p.imgSrc + '" alt=""></span><a class="nm" href="#/product/' + p.id + '">' + esc(p.name) + '</a><span class="price">' + CNC.wonHtml(p.price) + '</span>' + CNC.stars(S.ratingOf(p.id).avg) +
          '<span class="inline">' + (p.stock ? CNC.btn('장바구니', { action: 'add-to-cart', attrs: ' data-id="' + p.id + '"', icon: 'shopping-cart' }) : '<span class="stock out"><b>품절</b></span>') + CNC.btn('빼기', { cls: 'btn-ghost', action: 'cmp-remove', attrs: ' data-id="' + p.id + '" aria-label="' + esc(p.name) + ' 비교에서 빼기"' }) + '</span></div></td>';
      }).join('') + '</tr></thead><tbody>' +
      '<tr><th scope="row">가격</th>' + list.map(function (p) { return '<td class="num">' + CNC.won(p.price) + '</td>'; }).join('') + '</tr>' +
      rows.map(function (r) { return '<tr' + (r.diff ? ' class="diff"' : '') + '><th scope="row">' + r.k + '</th>' + r.vals.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') +
      (onlyDiff && !rows.length ? '<tr><td colspan="' + (list.length + 1) + '">다른 항목이 없습니다.</td></tr>' : '') +
      '</tbody></table></div><p style="margin-top:16px">' + CNC.btn('비교함 비우기', { cls: 'btn-outline', action: 'cmp-clear' }) + '</p></div></section>';
    return { title: '사양 비교', html: html };
  };
  CNC.changes['cmp-diff'] = function (el) { CNC.view.cmpDiff = el.checked; CNC.refresh(); };
  A['cmp-remove'] = function (el) { var st = S.get(); st.compare = st.compare.filter(function (x) { return x !== el.getAttribute('data-id'); }); S.commit(); CNC.refresh(); };
  A['cmp-clear'] = function () { CNC.confirm('비교함 비우기', '비교함에 담긴 상품을 모두 뺄까요?', '비우기', function () { S.get().compare = []; S.commit(); CNC.refresh(); }); };
})();
