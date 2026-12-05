/* 사용자 화면: 홈 · 목록 · 상세 · 결제 3단계 · 완료 · 내 예약 · 회사 소개 */
(function (root) {
  'use strict';
  var A = root.App, UI = root.UI, Store = root.Store;
  var T = A.T, L = A.L, esc = UI.esc, price = A.price, fd = A.fd, fmt = A.fmt;
  function S() { return Store.state(); }
  function img(name, alt, attrs) { return '<img src="assets/img/' + name + '.webp" alt="' + esc(alt || '') + '"' + (attrs || '') + '>'; }
  // T08 사진은 위 가장자리에 흐린 가짜 글자가 남아 있어(assets-plan 생성 기록) 쓰는 곳마다 아래쪽 기준으로 확대 크롭한다.
  function pimg(p, alt) { return img(p.img, alt, p.id === 'T08' ? ' class="crop-nm"' : ''); }
  function products() { return S().products.filter(function (p) { return p.status !== 'off'; }); }
  function minOpenDep(p) {
    var best = null;
    p.departures.forEach(function (d) { if (Store.depOpen(d) && (!best || Store.depPrice(p, d) < Store.depPrice(p, best) || (Store.depPrice(p, d) === Store.depPrice(p, best) && d.start < best.start))) best = d; });
    return best;
  }
  function stars(n, cls) { var s = ''; for (var i = 1; i <= 5; i++) s += '<span class="' + (i <= Math.round(n) ? 'ics-star' : 'ic-star') + '" aria-hidden="true"></span>'; return '<span class="stars ' + (cls || '') + '" aria-label="' + fmt(T('별점 {n}점', '評分 {n}', 'Rated {n}', '評価 {n}'), { n: n }) + '">' + s + '</span>'; }
  function phys(n) { var s = ''; for (var i = 1; i <= 5; i++) s += '<i class="' + (i <= n ? 'on' : '') + '"></i>'; return '<span class="phys" aria-label="' + fmt(T('5단계 중 {n}', '5 級中第 {n} 級', '{n} of 5', '5段階中 {n}'), { n: n }) + '">' + s + '</span>'; }
  function isSaved(id) { return (S().prefs.saved || []).indexOf(id) >= 0; }
  function heartBtn(p) {
    var on = isSaved(p.id);
    return '<button type="button" class="heart" data-save="' + p.id + '" aria-pressed="' + on + '" aria-label="' + esc(L(p.name)) + ' ' + T('찜하기', '收藏', 'save', 'お気に入り') + '"><span class="' + (on ? 'ics-heart' : 'ic-heart') + '" aria-hidden="true"></span></button>';
  }
  function toggleSave(id) {
    var s = S().prefs.saved = S().prefs.saved || [];
    var i = s.indexOf(id); if (i >= 0) s.splice(i, 1); else s.push(id);
    Store.commit();
    UI.toast(i >= 0 ? T('찜 목록에서 뺐습니다', '已取消收藏', 'Removed from saved trips', 'お気に入りから外しました') : T('찜 목록에 담았습니다', '已加入收藏', 'Saved to your trips', 'お気に入りに追加しました'));
    document.querySelectorAll('[data-save="' + id + '"]').forEach(function (b) { var on = i < 0; b.setAttribute('aria-pressed', on); b.innerHTML = '<span class="' + (on ? 'ics-heart' : 'ic-heart') + '" aria-hidden="true"></span>' + (b.classList.contains('heart') ? '' : ' ' + (on ? T('찜한 여행', '已收藏', 'Saved', 'お気に入り済み') : T('찜하기', '收藏', 'Save', 'お気に入り'))); });
  }
  function saleChip(p) { return p.deal ? '<span class="chip chip-sale">' + T('연말 특가', '年末優惠', 'Year-end Sale', '年末セール') + '</span>' : ''; }

  // ── 카드 ─────────────────────────────
  function homeCard(p) {
    var md = minOpenDep(p);
    return '<article class="pcard' + (p.premium ? ' premium' : '') + '" data-testid="trip-card">' +
      '<a class="card-img" href="#/trip/' + p.id + '" data-testid="card-image" aria-label="' + esc(L(p.name)) + '">' + pimg(p, '') + '<span class="tag">' + esc(L(p.tagline)) + '</span></a>' +
      '<div class="pc-body"><div class="pc-rate"><span class="ics-star" aria-hidden="true"></span>' + p.rating.toFixed(1) + ' <span class="cnt">(' + p.reviews + ')</span></div>' +
      '<a class="pc-title" href="#/trip/' + p.id + '" data-testid="card-title">' + esc(L(p.name)) + '</a>' +
      '<div class="pc-meta"><span class="ic-stopwatch" aria-hidden="true"></span>' + A.durLabel(p) + '</div>' +
      (p.premium ? '<div class="pc-chips"><span class="chip chip-premium"><span class="ic-badge-check" aria-hidden="true"></span>' + T('프리미엄', '尊享', 'Premium', 'プレミアム') + '</span></div>' : '') +
      '<div class="pc-foot"><div class="pc-price"><span class="from">' + T('최저', '最低', 'From', '最安') + '</span>' + (p.list ? '<span class="price-was">' + price(p.list) + '</span>' : '') + '<span class="price-now">' + price(p.base) + '</span></div>' +
      '<div class="pc-sub"><span>' + p.code + '</span><span>' + (md ? T('최저가 출발일 ', '最低價出發日 ', 'Lowest price ', '最安出発日 ') + fd(md.start, { wd: false }) : T('출발일 문의', '出發日請洽詢', 'Ask for dates', '出発日はお問い合わせ')) + '</span></div></div></div></article>';
  }
  function listCard(p) {
    var md = minOpenDep(p);
    var save = p.list ? p.list - p.base : 0;
    return '<article class="lcard" data-testid="trip-card">' +
      '<a class="card-img" href="#/trip/' + p.id + '" data-testid="card-image" aria-label="' + esc(L(p.name)) + '">' + pimg(p, '') + (p.deal ? '<span class="badge-tl">' + saleChip(p) + '</span>' : '') + '</a>' + heartBtn(p) +
      '<div class="pc-body"><div class="row-between"><div class="pc-rate"><span class="ics-star" aria-hidden="true"></span>' + p.rating.toFixed(1) + ' <span class="cnt">(' + p.reviews + ')</span></div>' + (p.isNew ? '<span class="chip chip-new">' + T('새 여행', '新行程', 'New', '新着') + '</span>' : (p.premium ? '<span class="chip chip-premium">' + T('프리미엄', '尊享', 'Premium', 'プレミアム') + '</span>' : '')) + '</div>' +
      '<a class="pc-title" href="#/trip/' + p.id + '" data-testid="card-title">' + esc(L(p.name)) + '</a>' +
      '<div class="pc-meta"><span class="ic-stopwatch" aria-hidden="true"></span>' + A.durLabel(p) + ' · <span class="ic-marker" aria-hidden="true"></span>' + esc(L(A.REGIONS[p.region])) + '</div>' +
      '<div class="pc-chips"><span class="chip-sm chip">' + esc(L(p.styleName)) + '</span><span class="chip-sm chip">' + esc(L(p.theme)) + '</span></div>' +
      '<div class="pc-chips"><span class="chip-sm chip">' + T('체력 등급', '體能等級', 'Physical rating', '体力レベル') + phys(p.physical) + '</span></div>' +
      '<div class="pc-foot">' + (save > 0 ? '<span class="chip chip-save">' + fmt(T('최대 {a} 할인**', '最多省 {a}**', 'Save up to {a}**', '最大 {a} 割引**'), { a: price(save) }) + '</span>' : '') +
        '<div class="pc-price"><span class="from">' + T('최저', '最低', 'From', '最安') + '</span>' + (p.list ? '<span class="price-was">' + price(p.list) + '</span>' : '') + '<span class="price-now">' + price(p.base) + '</span></div>' +
        '<div class="pc-sub"><span>' + p.code + '</span><span>' + (md ? T('최저가 출발일 ', '最低價出發日 ', 'Lowest price ', '最安出発日 ') + fd(md.start, { wd: false }) : T('출발일 문의', '出發日請洽詢', 'Ask for dates', '出発日はお問い合わせ')) + '</span></div>' +
        '<a class="btn-sm block" href="#/trip/' + p.id + '?dep=1"><span class="v"><span class="ic-calendar" aria-hidden="true"></span>' + T('출발일 보기', '查看出發日', 'See departures', '出発日を見る') + '</span></a>' +
      '</div></div></article>';
  }

  // ── 공용 구역 ─────────────────────────────
  function couponBand() {
    return '<section class="coupon" aria-labelledby="coupon-t"><div class="in"><div class="ph">' + img('dest-kenting', '') + '</div>' +
      '<form data-coupon novalidate><h2 id="coupon-t">' + T('첫 예약 TWD 500 할인 쿠폰 받기', '領取首次訂購 TWD 500 折價券', 'Get TWD 500 off your first trip', '初回予約 TWD 500 割引クーポン') + '<sup>^</sup></h2>' +
      '<p class="desc">' + T('쿠폰 코드와 함께 새 출발일·특가 소식을 이메일로 보내 드립니다.', '我們會以電子郵件寄送折價碼與新出發日、優惠消息。', 'We\'ll email your code along with new departures and deals.', 'クーポンコードと新しい出発日・セール情報をメールでお届けします。') + '</p>' +
      '<div class="f2"><div class="field"><label for="coupon-name">' + T('이름', '姓名', 'First name', 'お名前') + '<span class="req">*</span></label><input class="inp" id="coupon-name" autocomplete="given-name"><div class="err-msg" id="coupon-name-err"></div></div>' +
      '<div class="field"><label for="coupon-email">' + T('이메일', '電子郵件', 'Email', 'メール') + '<span class="req">*</span></label><input class="inp" id="coupon-email" type="email" autocomplete="email"><div class="err-msg" id="coupon-email-err"></div></div></div>' +
      '<label class="cbx-row agree"><input type="checkbox" class="cbx" id="coupon-agree">' + T('개인정보 수집·이용에 동의합니다', '我同意蒐集與使用個人資料', 'I agree to the collection and use of my details', '個人情報の収集・利用に同意します') + '<span class="req">*</span></label>' +
      '<div><button class="btn btn-ink" type="submit">' + T('쿠폰 받기', '領取折價券', 'Get my coupon', 'クーポンを受け取る') + '</button></div>' +
      '<p class="note">^' + T('TWD 30,000 이상 여행에 적용되며 다른 할인과 함께 쓸 수 없습니다.', '適用於 TWD 30,000 以上行程，不可與其他優惠併用。', 'Valid on trips over TWD 30,000. Cannot be combined with other offers.', 'TWD 30,000 以上の旅行が対象。他の割引と併用できません。') + '</p></form></div></section>';
  }
  function onCoupon(form) {
    var n = form.querySelector('#coupon-name'), e = form.querySelector('#coupon-email'), ag = form.querySelector('#coupon-agree'), ok = true;
    function set(el, id, msg) { el.setAttribute('aria-invalid', msg ? 'true' : 'false'); document.getElementById(id).innerHTML = msg ? '<span class="ic-exclamation" aria-hidden="true"></span>' + esc(msg) : ''; if (msg) ok = false; }
    set(n, 'coupon-name-err', n.value.trim() ? '' : T('이름을 입력하세요', '請輸入姓名', 'Enter your name', 'お名前を入力してください'));
    set(e, 'coupon-email-err', /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.value.trim()) ? '' : T('이메일 형식을 확인하세요', '請確認電子郵件格式', 'Check your email address', 'メールアドレスを確認してください'));
    if (!ok) { form.querySelector('[aria-invalid=true]').focus(); return; }
    if (!ag.checked) { UI.toast(T('개인정보 수집·이용 동의가 필요합니다', '需同意個人資料蒐集與使用', 'Please agree to the privacy terms', '個人情報の同意が必要です')); ag.focus(); return; }
    form.reset(); UI.toast(T('쿠폰을 이메일로 보냈습니다(샘플)', '折價券已寄至您的信箱（範例）', 'Coupon sent to your email (sample)', 'クーポンをメールで送信しました（サンプル）'));
  }
  var STORIES = [
    { pid: 'T08', img: 'trip-t08-nightmarket', nm: true, cat: ['미식', '美食', 'Food', 'グルメ'], t: ['야시장에서 꼭 먹어 볼 대만 간식 9가지', '夜市必吃的 9 種台灣小吃', '9 Taiwanese snacks to try at a night market', '夜市で食べたい台湾の小吃9選'] },
    { pid: 'T05', img: 'detail-tea', cat: ['체험', '體驗', 'Experiences', '体験'], t: ['차밭에서 보낸 하루: 찻잎 따기부터 시음까지', '茶園的一天：從採茶到品茶', 'A day on a tea farm, from picking to tasting', '茶畑での一日：茶摘みから試飲まで'] },
    { pid: 'T01', img: 'hero-smallgroup', cat: ['여행 방식', '旅遊方式', 'Ways to travel', '旅のスタイル'], t: ['소그룹이라 가능한 일주 여행의 속도', '小團才有的環島節奏', 'Why a small group changes the pace of a loop trip', '少人数だからできる一周旅行のペース'] },
    { pid: 'T04', img: 'trip-t04-alishan', cat: ['자연', '自然', 'Nature', '自然'], t: ['아리산 일출을 제대로 보는 법', '阿里山看日出的正確方式', 'How to catch the Alishan sunrise', '阿里山の日の出を見るコツ'] }
  ];
  function storiesSec(cls) {
    return '<section class="sec ' + (cls || '') + '" aria-labelledby="st-h"><div class="wrap sec-head"><h2 class="h5" id="st-h">' + T('여행 이야기', '旅行故事', 'Travel stories', '旅のストーリー') + '</h2><a class="btn-sm" href="#/about"><span class="v">' + T('여행 이야기 더 보기', '更多旅行故事', 'Read all stories', 'ストーリーをもっと見る') + '</span></a></div>' +
      '<div class="carousel"><div class="track" tabindex="0" aria-label="' + T('여행 이야기 목록', '旅行故事列表', 'Travel stories', 'ストーリー一覧') + '">' + STORIES.map(function (s) {
        return '<a class="story" href="#/trip/' + s.pid + '"><div class="ph">' + img(s.img, '', s.nm ? ' class="nm"' : '') + '</div><div class="cat">' + esc(L(s.cat)) + '</div><h3>' + esc(L(s.t)) + '</h3></a>';
      }).join('') + '</div></div></section>';
  }
  var DESTS = [
    { k: 'taipei', r: 'north', img: 'dest-taipei' }, { k: 'jiufen', r: 'north', img: 'dest-jiufen' }, { k: 'hualien', r: 'east', img: 'dest-hualien' },
    { k: 'sunmoonlake', r: 'central', img: 'dest-sunmoonlake' }, { k: 'alishan', r: 'central', img: 'dest-alishan' }, { k: 'kenting', r: 'south', img: 'dest-kenting' }
  ];
  function destTiles(list) {
    return '<div class="carousel"><div class="track dest-track" tabindex="0" aria-label="' + T('인기 지역', '熱門地區', 'Popular destinations', '人気エリア') + '">' + list.map(function (d) {
      return '<a class="dtile" href="#/search?region=' + d.r + '&place=' + d.k + '">' + img(d.img, '') + '<span class="pill">' + esc(L(A.PLACES[d.k])) + '</span></a>';
    }).join('') + '</div></div>';
  }
  function helpful() {
    return '<section class="helpful" aria-label="' + T('페이지 평가', '頁面評價', 'Page feedback', 'ページの評価') + '"><div class="wrap-f" id="helpful">' + T('이 페이지가 도움이 되었나요?', '這個頁面對您有幫助嗎？', 'Was this page helpful?', 'このページは役に立ちましたか？') +
      '<button type="button" class="btn-sm pill" data-helpful><span class="v">' + T('예', '是', 'Yes', 'はい') + '</span></button><button type="button" class="btn-sm pill" data-helpful><span class="v">' + T('아니요', '否', 'No', 'いいえ') + '</span></button></div></section>';
  }
  function carouselArrows() {
    return '<button type="button" class="c-arrow prev" data-car="-1" aria-label="' + T('이전', '上一個', 'Previous', '前へ') + '" hidden><span><span class="ic-arrow-left" aria-hidden="true"></span></span></button>' +
      '<button type="button" class="c-arrow next" data-car="1" aria-label="' + T('다음', '下一個', 'Next', '次へ') + '"><span><span class="ic-arrow-right" aria-hidden="true"></span></span></button>';
  }
  function bindCarousels(el) {
    el.querySelectorAll('.carousel').forEach(function (c) {
      var tr = c.querySelector('.track'), prev = c.querySelector('[data-car="-1"]'), next = c.querySelector('[data-car="1"]');
      if (!prev) return;
      function upd() { prev.hidden = tr.scrollLeft < 8; next.hidden = tr.scrollLeft + tr.clientWidth >= tr.scrollWidth - 8; }
      tr.addEventListener('scroll', upd, { passive: true });
      c.addEventListener('click', function (e) { var b = e.target.closest('[data-car]'); if (!b) return; tr.scrollBy({ left: +b.dataset.car * 348 * 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
      upd();
    });
  }
  function commonMount(el) {
    bindCarousels(el);
    el.addEventListener('click', function (e) {
      var s = e.target.closest('[data-save]'); if (s) { e.preventDefault(); toggleSave(s.dataset.save); return; }
      var h = e.target.closest('[data-helpful]'); if (h) { document.getElementById('helpful').innerHTML = '<span class="ic-check-circle" aria-hidden="true" style="color:var(--c-sale)"></span>' + T('의견 감사합니다.', '感謝您的意見。', 'Thanks for your feedback.', 'ご意見ありがとうございます。'); return; }
    });
    el.addEventListener('submit', function (e) { var f = e.target.closest('[data-coupon]'); if (f) { e.preventDefault(); onCoupon(f); } });
  }

  // ── 홈 ─────────────────────────────
  var HERO = [
    { img: 'hero-yearend', t: ['연말 특가 출발', '年末優惠出發', 'Year-end sale departures', '年末セール出発'], href: '#/search?deals=1' },
    { img: 'hero-lastminute', t: ['마감 임박 출발일', '即將額滿的出發日', 'Last-minute departures', '締切間近の出発日'], href: '#/search?lastminute=1' },
    { img: 'hero-smallgroup', t: ['현지 가이드와 소그룹으로', '與在地導遊小團出遊', 'Small groups, local guides', '現地ガイドと少人数で'], href: '#/search?style=small-group' }
  ];
  var homeState = { hero: 0, tab: 'rec', dest: '', date: null };
  function heroHTML() {
    var h = HERO[homeState.hero];
    return '<div class="hero" data-testid="hero" role="region" aria-roledescription="carousel" aria-label="' + T('추천 여행', '精選行程', 'Featured trips', 'おすすめ') + '">' + img(h.img, '') +
      '<div class="hero-ov"><h2 class="hero-title" data-testid="hero-title" aria-live="polite">' + esc(L(h.t)) + '</h2><a class="btn btn-primary" href="' + h.href + '">' + T('여행 보기', '查看行程', 'Explore trips', '旅行を見る') + '</a></div>' +
      '<button type="button" class="hero-arrow prev" data-hero="-1" aria-label="' + T('이전 슬라이드', '上一張', 'Previous slide', '前のスライド') + '"><span><span class="ic-arrow-left" aria-hidden="true"></span></span></button>' +
      '<button type="button" class="hero-arrow next" data-hero="1" aria-label="' + T('다음 슬라이드', '下一張', 'Next slide', '次のスライド') + '"><span><span class="ic-arrow-right" aria-hidden="true"></span></span></button>' +
      '<div class="hero-dots" aria-hidden="true">' + HERO.map(function (_, i) { return '<i class="' + (i === homeState.hero ? 'on' : '') + '"></i>'; }).join('') + '</div></div>';
  }
  function tabProducts() {
    var ps = products().slice();
    var order = { T01: 0, T02: 1, T06: 2, T03: 3, T04: 4, T05: 5, T07: 6, T08: 7 };
    if (homeState.tab === 'new') ps.sort(function (a, b) { return (b.isNew - a.isNew) || (order[a.id] - order[b.id]); });
    else if (homeState.tab === 'pop') ps.sort(function (a, b) { return b.reviews - a.reviews; });
    else ps.sort(function (a, b) { return (order[a.id] == null ? 9 : order[a.id]) - (order[b.id] == null ? 9 : order[b.id]); });
    return ps;
  }
  function searchBarHTML() {
    var d = homeState.date;
    return '<form class="search-bar" data-testid="search-bar" role="search" data-search>' +
      '<div class="sb-dest"><span class="ic-marker" aria-hidden="true"></span><label class="sr-only" for="search-dest">' + T('여행지', '目的地', 'Destination', '旅行先') + '</label><input id="search-dest" data-testid="search-dest" autocomplete="off" placeholder="' + T('어디로 떠나세요?', '想去哪裡？', 'Where to?', 'どこへ行きますか？') + '" value="' + esc(homeState.dest) + '" aria-controls="suggest" aria-expanded="false"></div>' +
      '<span class="sb-sep" aria-hidden="true"></span>' +
      '<button type="button" class="sb-date" data-testid="search-date" data-act-local="date" aria-haspopup="dialog"><span class="ic-calendar" aria-hidden="true"></span>' + (d ? '<span class="val">' + esc(A.dpLabel(d)) + '</span>' : '<span class="ph">' + T('여행 날짜', '旅遊日期', 'Travel dates', '旅行日') + '</span>') + '</button>' +
      '<button type="submit" class="btn btn-primary sb-submit" data-testid="search-submit">' + T('검색', '搜尋', 'Search', '検索') + '<span class="ic-search" aria-hidden="true"></span></button>' +
      '</form>';
  }
  function suggestHTML(q) {
    var items = Object.keys(A.REGIONS).map(function (k) { return { k: k, t: L(A.REGIONS[k]) }; });
    var n = q.trim().toLowerCase();
    if (n) items = items.filter(function (i) { return A.REGIONS[i.k].some(function (s) { return s.toLowerCase().indexOf(n) >= 0; }); });
    if (!items.length) return '';
    return '<div class="suggest" id="suggest" role="listbox" aria-label="' + T('지역 선택', '選擇地區', 'Choose a region', 'エリアを選択') + '">' + items.map(function (i) {
      var cnt = products().filter(function (p) { return i.k === 'all' || p.region === i.k; }).length;
      return '<button type="button" role="option" data-region="' + i.k + '"><span class="ic-marker" aria-hidden="true"></span>' + esc(i.t) + '<span class="sub">' + fmt(T('여행 {n}개', '{n} 個行程', '{n} trips', '{n} 件'), { n: cnt }) + '</span></button>';
    }).join('') + '</div>';
  }
  function regionFromText(txt) {
    var n = txt.trim().toLowerCase(); if (!n) return 'all';
    for (var k in A.REGIONS) if (A.REGIONS[k].some(function (s) { return s.toLowerCase() === n; })) return k;
    return null;
  }
  function submitSearch() {
    var txt = homeState.dest, r = regionFromText(txt), d = homeState.date || {};
    var q = { region: r || 'all' };
    if (!r) q.q = txt.trim();
    if (d.month) q.month = d.month; else if (d.from) { q.from = d.from; q.to = d.to || d.from; }
    A.go('#/search' + A.qs(q));
  }
  function home() {
    var tabs = [['rec', T('추천 여행', '精選行程', 'Featured trips', 'おすすめ')], ['new', T('새 여행', '新行程', 'New trips', '新着')], ['pop', T('인기 여행', '熱門行程', 'Popular trips', '人気')]];
    var html =
      '<div class="search-wrap">' + searchBarHTML() + '</div>' +
      '<div class="wrap">' + heroHTML() +
      '<p class="rating-line"><b>' + T('고객 평점', '顧客評分', 'Rated', '顧客評価') + '</b>' + stars(5) + '<span>4.8 · ' + fmt(T('후기 {n}개', '{n} 則評價', '{n} reviews', 'レビュー {n}件'), { n: '1,284' }) + '</span></p></div>' +
      '<section class="value wrap"><h1>' + T('대만을 가장 가까이에서 만나는 소그룹 여행', '最貼近台灣的小團旅行', 'Small group trips that bring you closer to Taiwan', '台湾をいちばん近くで感じる少人数の旅') + '</h1>' +
        '<div class="value-cols"><div>' + T('대만 전역 투어 80여 개', '台灣各地 80 多個行程', '80+ tours across Taiwan', '台湾全土で80以上のツアー') + '</div><div>' + T('4개 언어 예약·상담', '四種語言預訂與諮詢', 'Booking and support in 4 languages', '4言語で予約・相談') + '</div><div>' + T('LINE Pay·해외 카드 결제', 'LINE Pay·海外信用卡付款', 'Pay with LINE Pay or overseas cards', 'LINE Pay・海外カード決済') + '</div></div></section>' +
      '<section aria-label="' + T('여행 상품', '行程', 'Trips', '旅行') + '"><div class="wrap tabs-row"><div class="tabs" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" class="tab" data-tab="' + t[0] + '" aria-selected="' + (homeState.tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<a class="btn-sm" href="#/search?region=all"><span class="v">' + T('전체 여행 보기', '查看所有行程', 'Explore all trips', 'すべての旅行を見る') + '</span></a></div>' +
        '<div class="carousel" id="home-car">' + carouselArrows() + '<div class="track" tabindex="0" role="tabpanel" aria-label="' + T('여행 상품 목록', '行程列表', 'Trip list', '旅行一覧') + '">' + tabProducts().map(homeCard).join('') + '</div></div></section>' +
      '<div class="wrap">' + couponBand() + '</div>' +
      '<section class="apart" aria-labelledby="apart-h"><div class="wrap"><h2 class="h2" id="apart-h" data-testid="section-title-lg">' + T('Tidewind가 다른 점', 'Tidewind 的不同之處', 'What sets Tidewind apart', 'Tidewind が選ばれる理由') + '</h2>' +
        '<div class="apart-1"><div class="txt"><h3 class="h3-lg">' + T('현지 전문가가 만드는 여행', '由在地專家打造的旅程', 'Trips made by local experts', '現地の専門家がつくる旅') + '</h3><p>' + T('타이베이·화롄·타이난에 사는 가이드가 일정을 직접 짜고 함께 걷습니다. 관광지 사이를 서두르지 않고, 현지 사람이 가는 식당과 골목에서 시간을 보냅니다. 예약부터 출발 당일까지 한국어·중국어·영어·일본어로 도와드립니다.', '住在台北、花蓮、台南的導遊親自規劃行程並同行。不趕景點，把時間留給在地人常去的餐廳與巷弄。從預訂到出發當天，提供韓、中、英、日語協助。', 'Guides who live in Taipei, Hualien and Tainan plan each route and walk it with you. No rushing between sights — time goes to the restaurants and alleys locals use. We help in Korean, Chinese, English and Japanese from booking to departure day.', '台北・花蓮・台南に住むガイドが行程を組み、一緒に歩きます。観光地を急いで回らず、地元の人が通う食堂や路地で過ごします。予約から出発当日まで韓国語・中国語・英語・日本語でサポートします。') + '</p>' +
          '<a class="btn-sm red" href="#/about"><span class="v">' + T('회사 소개 보기', '認識我們', 'About us', '会社案内を見る') + '</span></a></div><div class="ph">' + img('why-local-expert', '') + '</div></div>' +
        '<div class="banner-card"><div class="ph">' + img('why-banner-language', '') + '<div class="ov"><h3>' + T('언어 걱정 없는 대만 여행', '不必擔心語言的台灣之旅', 'Taiwan, without the language barrier', '言葉の心配がない台湾旅行') + '</h3><p>' + T('예약도 상담도 내 언어로', '預訂與諮詢都用您的語言', 'Book and chat in your language', '予約も相談も自分の言語で') + '</p></div></div>' +
          '<div class="tiles4">' +
            tile('ic-comments', T('4개 언어 상담', '四種語言諮詢', 'Support in 4 languages', '4言語で相談'), T('한국어·중국어(번체)·영어·일본어로 채팅 상담을 받을 수 있습니다.', '可使用韓語、繁體中文、英語、日語線上諮詢。', 'Chat with us in Korean, Traditional Chinese, English or Japanese.', '韓国語・繁体字中国語・英語・日本語でチャット相談できます。')) +
            tile('ic-credit-card', T('LINE Pay·해외 카드', 'LINE Pay·海外信用卡', 'LINE Pay & overseas cards', 'LINE Pay・海外カード'), T('해외 발행 카드는 TWD·KRW·USD·JPY 중 결제 통화를 고를 수 있습니다.', '海外發行卡可選擇 TWD·KRW·USD·JPY 付款。', 'Overseas cards can pay in TWD, KRW, USD or JPY.', '海外発行カードは TWD・KRW・USD・JPY から通貨を選べます。')) +
            tile('ic-shield-check', T('여권정보 암호화 보관', '護照資料加密保存', 'Passport details encrypted', 'パスポート情報は暗号化して保管'), T('여권번호는 암호화해 저장하고 화면에는 일부만 보여 드립니다.', '護照號碼加密儲存，畫面僅顯示部分。', 'Passport numbers are stored encrypted and shown masked.', 'パスポート番号は暗号化して保存し、画面では一部のみ表示します。')) +
            tile('ic-headset', T('24시간 긴급 연락', '24 小時緊急聯絡', '24-hour emergency line', '24時間緊急連絡'), T('여행 중 문제가 생기면 현지 운영팀이 바로 연락드립니다.', '旅途中如有狀況，在地營運團隊會立即聯繫您。', 'If anything goes wrong on the road, our local team responds right away.', '旅行中に問題があれば現地チームがすぐに対応します。')) +
          '</div></div>' +
        '<div class="found-card"><div class="ph">' + img('why-refund', '') + '</div><div class="txt"><h3 class="h3-lg">' + T('안심 환불 정책', '安心退款政策', 'A refund policy you can trust', '安心の返金ポリシー') + '</h3><p>' + T('출발 30일 전까지는 전액 환불, 그 뒤에도 일정 비율을 돌려드립니다. 부분 환불도 결제한 수단과 통화로 처리합니다.', '出發前 30 天以上可全額退款，之後也會依比例退還。部分退款將退回原付款方式與幣別。', 'Full refunds up to 30 days before departure, partial refunds after that — always back to the payment method and currency you used.', '出発30日前までは全額返金、その後も一定割合を返金します。一部返金もお支払いの方法・通貨で処理します。') + '</p>' +
          '<a class="btn-sm red" href="#/about"><span class="v">' + T('환불 규정 보기', '查看退款規定', 'See refund policy', '返金規定を見る') + '</span></a></div></div>' +
      '</div></section>' +
      '<section class="sec" aria-labelledby="dest-h"><div class="wrap sec-head"><h2 class="h5" id="dest-h">' + T('인기 지역', '熱門地區', 'Popular destinations', '人気エリア') + '</h2><a class="btn-sm" href="#/search?region=all"><span class="v">' + T('모든 지역 보기', '查看所有地區', 'Search all destinations', 'すべてのエリアを見る') + '</span></a></div>' + destTiles(DESTS) + '</section>' +
      storiesSec() + helpful();
    return {
      title: T('대만 소그룹 여행', '台灣小團旅行', 'Small group tours in Taiwan', '台湾少人数ツアー'),
      html: html,
      mount: function (el) {
        commonMount(el);
        var form = el.querySelector('[data-search]'), inp = el.querySelector('#search-dest');
        function showSuggest() { closeSuggest(); var s = suggestHTML(inp.value); if (s) { inp.parentNode.insertAdjacentHTML('beforeend', s); inp.setAttribute('aria-expanded', 'true'); } }
        function closeSuggest() { var s = el.querySelector('#suggest'); if (s) s.remove(); inp.setAttribute('aria-expanded', 'false'); }
        inp.addEventListener('focus', showSuggest);
        inp.addEventListener('input', function () { homeState.dest = inp.value; showSuggest(); });
        inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSuggest(); if (e.key === 'ArrowDown') { var b = el.querySelector('#suggest button'); if (b) { e.preventDefault(); b.focus(); } } });
        document.addEventListener('mousedown', function off(e) { if (!document.body.contains(inp)) { document.removeEventListener('mousedown', off); return; } if (!e.target.closest('.sb-dest')) closeSuggest(); });
        el.addEventListener('click', function (e) {
          var r = e.target.closest('[data-region]'); if (r) { homeState.dest = L(A.REGIONS[r.dataset.region]); inp.value = homeState.dest; closeSuggest(); el.querySelector('[data-testid=search-date]').focus(); return; }
          var d = e.target.closest('[data-act-local=date]'); if (d) { closeSuggest(); A.openDatePicker({ anchor: form, value: homeState.date || {}, onApply: function (v) { homeState.date = v; var b = el.querySelector('[data-testid=search-date]'); b.innerHTML = '<span class="ic-calendar" aria-hidden="true"></span>' + (v ? '<span class="val">' + esc(A.dpLabel(v)) + '</span>' : '<span class="ph">' + T('여행 날짜', '旅遊日期', 'Travel dates', '旅行日') + '</span>'); b.focus(); } }); return; }
          var h = e.target.closest('[data-hero]'); if (h) { homeState.hero = (homeState.hero + +h.dataset.hero + HERO.length) % HERO.length; var hero = el.querySelector('[data-testid=hero]'); hero.outerHTML = heroHTML(); var nb = el.querySelector('[data-hero="' + h.dataset.hero + '"]'); if (nb) nb.focus(); return; }
          var t = e.target.closest('.tab[data-tab]'); if (t) { homeState.tab = t.dataset.tab; el.querySelectorAll('.tab[data-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b === t)); }); var tr = el.querySelector('#home-car .track'); tr.innerHTML = tabProducts().map(homeCard).join(''); tr.scrollLeft = 0; tr.dispatchEvent(new Event('scroll')); }
        });
        el.querySelector('.tabs').addEventListener('keydown', function (e) {
          if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
          var bs = [].slice.call(el.querySelectorAll('.tab[data-tab]')), i = bs.indexOf(document.activeElement); if (i < 0) return;
          var n = bs[(i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length]; n.focus(); n.click();
        });
        form.addEventListener('submit', function (e) { e.preventDefault(); homeState.dest = inp.value; submitSearch(); });
      }
    };
  }
  function tile(ic, h, p) { return '<div class="tile4"><span class="circ" aria-hidden="true"><span class="' + ic + '"></span></span><div><h4>' + h + '</h4><p>' + p + '</p></div></div>'; }

  // ── 목록 ─────────────────────────────
  function filterProducts(q) {
    var ps = products();
    var kw = (q.q || '').trim().toLowerCase();
    var saved = S().prefs.saved || [];
    return ps.filter(function (p) {
      if (q.region && q.region !== 'all' && p.region !== q.region) return false;
      if (q.place && p.places.indexOf(q.place) < 0) return false;
      if (q.deals === '1' && !p.deal) return false;
      if (q.lastminute === '1' && !p.lastMinute) return false;
      if (q.style && q.style !== 'all' && p.style !== q.style) return false;
      if (q.saved === '1' && saved.indexOf(p.id) < 0) return false;
      if (q.dur === 'short' && !(p.days <= 3)) return false;
      if (q.dur === 'mid' && !(p.days >= 4 && p.days <= 7)) return false;
      if (q.dur === 'long' && !(p.days >= 8)) return false;
      if (kw) {
        var hay = p.name.concat(p.places.reduce(function (a, k) { return a.concat(A.PLACES[k]); }, []), A.REGIONS[p.region], [p.code]).join(' ').toLowerCase();
        if (hay.indexOf(kw) < 0) return false;
      }
      var from = q.month ? q.month + '-01' : q.from, to = q.month ? q.month + '-31' : (q.to || q.from);
      if (from) { if (!p.departures.some(function (d) { return d.start >= from && d.start <= to && d.start > Store.TODAY; })) return false; }
      return true;
    });
  }
  var FAQ = [
    [['어떤 결제 수단을 쓸 수 있나요?', '可以使用哪些付款方式？', 'Which payment methods can I use?', 'どの支払い方法が使えますか？'], ['LINE Pay, 해외 발행 카드, 대만 국내 카드를 지원합니다. 해외 발행 카드는 결제 단계에서 TWD·KRW·USD·JPY 중 결제 통화를 고를 수 있습니다.', '支援 LINE Pay、海外發行卡、台灣國內卡。海外發行卡可在付款步驟選擇 TWD·KRW·USD·JPY。', 'We accept LINE Pay, overseas-issued cards and Taiwan domestic cards. Overseas cards can choose TWD, KRW, USD or JPY at checkout.', 'LINE Pay、海外発行カード、台湾国内カードに対応しています。海外発行カードは決済時に TWD・KRW・USD・JPY を選べます。']],
    [['내 나라 통화로 결제할 수 있나요?', '可以用本國貨幣付款嗎？', 'Can I pay in my own currency?', '自国通貨で支払えますか？'], ['해외 발행 카드라면 KRW·USD·JPY로 결제할 수 있고, 결제 전에 통화별 금액을 확인할 수 있습니다. 환율은 결제 시점 기준입니다.', '海外發行卡可用 KRW·USD·JPY 付款，付款前可確認各幣別金額。匯率以付款當下為準。', 'With an overseas card you can pay in KRW, USD or JPY and see each amount before paying. Rates are fixed at the time of payment.', '海外発行カードなら KRW・USD・JPY で決済でき、決済前に通貨別の金額を確認できます。レートは決済時点のものです。']],
    [['취소하면 얼마나 돌려받나요?', '取消可以退多少？', 'How much do I get back if I cancel?', 'キャンセルするといくら戻りますか？'], ['출발 30일 전까지 전액, 29~15일 전 50%를 환불합니다. 일부 인원만 취소하는 부분 환불도 가능합니다.', '出發前 30 天以上全額退款，29–15 天退 50%。也可部分人數取消並部分退款。', 'Full refund up to 30 days before departure, 50% from 29 to 15 days. Partial refunds for some travellers are possible.', '出発30日前まで全額、29〜15日前は50%返金します。一部の人数のみのキャンセルも可能です。']],
    [['여권정보는 어떻게 보관되나요?', '護照資料如何保存？', 'How is my passport information stored?', 'パスポート情報はどう保管されますか？'], ['여권번호는 암호화해 저장하며 화면과 관리자 화면에는 일부만 가려서 보여 줍니다. 전체 보기는 권한이 있는 직원만 가능합니다.', '護照號碼加密儲存，前台與後台僅顯示遮罩後的部分，僅授權人員可查看完整資料。', 'Passport numbers are encrypted and shown masked on screen and in our admin. Only authorised staff can view them in full.', 'パスポート番号は暗号化して保存し、画面と管理画面では一部を伏せて表示します。全体表示は権限のある担当者のみです。']],
    [['출발은 언제 확정되나요?', '何時確定出團？', 'When is my departure confirmed?', '催行はいつ確定しますか？'], ['최소 4명이 모이면 확정되며, 출발 21일 전까지 이메일과 내 예약 화면으로 알려 드립니다.', '滿 4 人即確定出團，最晚於出發前 21 天以電子郵件與「我的訂單」通知。', 'Departures are confirmed at 4 travellers. We tell you by email and in My bookings at least 21 days before.', '4名以上で催行確定となり、出発21日前までにメールと予約一覧でお知らせします。']],
    [['비자가 필요한가요?', '需要簽證嗎？', 'Do I need a visa?', 'ビザは必要ですか？'], ['한국·일본·미국 여권은 90일 이내 관광 시 무비자 입국이 가능합니다. 출발 전 최신 입국 조건을 꼭 확인하세요.', '韓國、日本、美國護照 90 天內觀光可免簽入境。出發前請確認最新入境規定。', 'Korean, Japanese and US passports can visit visa-free for up to 90 days. Please check the latest entry rules before you travel.', '韓国・日本・米国のパスポートは90日以内の観光ならビザ不要です。出発前に最新の入国条件をご確認ください。']]
  ];
  var REVIEWS = [
    { n: 'Jiyoon K.', r: 5, when: '2026-11', pid: 'T01', l: 'ko', t: '11일이 짧게 느껴질 만큼 알찼어요. 가이드님이 한국어로 설명해 주셔서 편했고, 야시장 첫날부터 분위기가 좋았습니다. 결제도 원화로 바로 돼서 편했어요.' },
    { n: '陳怡君', r: 5, when: '2026-11', pid: 'T03', l: 'zh-TW', t: '太魯閣步道安排得很好，導遊很專業，小團人數剛好，不會走得太趕。' },
    { n: 'Hayley M.', r: 5, when: '2026-10', pid: 'T07', l: 'en', t: 'Tainan was the highlight of our Asia trip. Our guide knew every stall owner, and the cooking class was a lot of fun.' },
    { n: '佐藤 遥', r: 4, when: '2026-10', pid: 'T05', l: 'ja', t: '日月潭のサイクリングは景色が最高でした。茶摘み体験も楽しかったです。集合時間の案内がもう少し早いと助かります。' },
    { n: 'Minsu P.', r: 5, when: '2026-09', pid: 'T08', l: 'ko', t: '야시장 투어 네 시간 동안 혼자서는 못 찾았을 가게들을 다녔어요. 처음 대만 가는 분께 추천합니다.' }
  ];
  function reviewsHTML(list, limit) {
    return list.slice(0, limit || list.length).map(function (r) {
      var p = Store.product(r.pid);
      return '<article class="rv">' + stars(r.r) + '<div class="tt">' + esc(p ? L(p.name) : '') + '</div><div class="nm">' + esc(r.n) + '</div>' +
        '<div class="when">' + fmt(T('{m} 여행', '{m} 出遊', 'Travelled {m}', '{m} 旅行'), { m: UI.fmonth(r.when, A.lang()) }) + ' <span class="ic-badge-check" aria-hidden="true" style="color:#2D7FB0"></span></div>' +
        '<p lang="' + r.l + '">' + esc(r.t) + (r.l !== A.lang() ? '<span class="orig">(' + T('원문', '原文', 'original', '原文') + ': ' + A.LANG_NAME[r.l] + ')</span>' : '') + '</p></article>';
    }).join('');
  }
  var listState = { rvFilter: {}, introOpen: false };
  // ── 헤더 메뉴별 목록 화면(여행지·여행 방식·특가·찜한 여행) ─────────────
  // 헤더 메뉴 링크(region=all / style=small-group / deals=1 / saved=1)로 들어오면 같은 목록 구성 요소를 쓰되
  // 제목·빵부스러기·대표 영역·결과 요약을 메뉴에 맞게 바꾼다. 다른 조건이 하나라도 붙으면 일반 검색 결과 화면.
  function listMode(q) {
    // 여행지 메뉴는 view=dest를 붙여 연다. region=all 단독은 원본(/en/taiwan)과 대조하는 대만 전체 목록으로 그대로 둔다.
    var keys = Object.keys(q).filter(function (k) { return k !== 'focus' && k !== 'view' && q[k] !== '' && !(k === 'region' && q[k] === 'all'); });
    if (!keys.length) return q.view === 'dest' ? 'dest' : null;
    if (keys.length !== 1) return null;
    if (keys[0] === 'style' && q.style === 'small-group') return 'style';
    if (keys[0] === 'deals' && q.deals === '1') return 'deals';
    if (keys[0] === 'saved' && q.saved === '1') return 'saved';
    return null;
  }
  function dealPct(p) { return p.list > p.base ? Math.round((p.list - p.base) / p.list * 100) : 0; }
  var REGION_CARDS = [['north', 'dest-taipei'], ['east', 'dest-hualien'], ['central', 'dest-sunmoonlake'], ['south', 'dest-kenting']];
  function crumbHTML(items) {
    return '<nav class="crumbs" aria-label="' + T('현재 위치', '目前位置', 'Breadcrumb', '現在地') + '"><a href="#/">' + T('홈', '首頁', 'Home', 'ホーム') + '</a>' +
      items.map(function (it, i) {
        var last = i === items.length - 1;
        return '<span class="sep ic-angle-small-right" aria-hidden="true"></span>' + (last ? '<span class="cur" aria-current="page">' + esc(it[0]) + '</span>' : it[1] ? '<a href="' + it[1] + '">' + esc(it[0]) + '</a>' : '<span>' + esc(it[0]) + '</span>');
      }).join('') + '</nav>';
  }
  function modeView(mode, res) {
    var all = products();
    if (mode === 'dest') {
      return {
        crumbs: crumbHTML([[T('여행지', '目的地', 'Destinations', '旅行先')]]),
        h1: T('여행지별 대만 여행', '依目的地探索台灣', 'Taiwan by destination', 'エリアから探す台湾旅行'),
        hero: '<p class="mode-lead">' + T('가고 싶은 지역을 고르면 그 지역 여행만 모아 보여 드립니다.', '選擇想去的地區，只顯示該地區的行程。', 'Pick a region to see only the trips that go there.', '行きたいエリアを選ぶと、そのエリアの旅行だけを表示します。') + '</p>' +
          '<div class="list-hero mode-hero region-cards" data-testid="list-hero">' + REGION_CARDS.map(function (c) {
            var n = all.filter(function (p) { return p.region === c[0]; }).length;
            return '<a class="rcard" data-testid="region-card" href="#/search?region=' + c[0] + '">' + img(c[1], '') + '<span class="rc-txt"><b>' + esc(L(A.REGIONS[c[0]])) + '</b><span>' + fmt(T('여행 {n}개', '{n} 個行程', n === 1 ? '{n} trip' : '{n} trips', '旅行 {n}件'), { n: n }) + ' <span class="ic-arrow-right" aria-hidden="true"></span></span></span></a>';
          }).join('') + '</div>',
        head: fmt(T('대만 전체 여행 {n}개', '台灣全區行程 {n} 個', 'All Taiwan trips: {n}', '台湾全域の旅行 {n}件'), { n: res.length })
      };
    }
    if (mode === 'style') {
      return {
        crumbs: crumbHTML([[T('여행 방식', '旅遊方式', 'Ways to travel', '旅のスタイル')], [T('소그룹 여행', '小團旅遊', 'Small group tours', '少人数ツアー')]]),
        h1: T('소그룹 여행', '小團旅遊', 'Small group tours', '少人数ツアー'),
        hero: '<div class="list-hero mode-hero photo-hero" data-testid="list-hero">' + img('hero-smallgroup', '') +
          '<div class="ph-ov"><span class="kick">' + T('여행 방식', '旅遊方式', 'Ways to travel', '旅のスタイル') + '</span><h2>' + T('현지 가이드와 12명 이하 소그룹으로', '跟著在地導遊，12 人以下小團', 'Local guides, groups of 12 or fewer', '現地ガイドと12名以下の少人数で') + '</h2>' +
          '<ul class="facts"><li><span class="ic-users" aria-hidden="true"></span>' + T('최대 12명, 평균 8명', '最多 12 人，平均 8 人', 'Max 12, average 8', '最大12名・平均8名') + '</li><li><span class="ic-badge-check" aria-hidden="true"></span>' + T('현지 가이드 전 일정 동행', '在地導遊全程陪同', 'Local guide all the way', '現地ガイドが全行程同行') + '</li><li><span class="ic-globe" aria-hidden="true"></span>' + T('4개 언어 예약·상담', '四種語言預訂與諮詢', 'Book and chat in 4 languages', '4言語で予約・相談') + '</li><li><span class="ics-star" aria-hidden="true"></span>' + T('후기 평점 높은 순', '依評分由高至低', 'Sorted by rating', '評価の高い順') + '</li></ul></div></div>',
        head: fmt(T('소그룹 여행 {n}개', '小團行程 {n} 個', '{n} small group tours', '少人数ツアー {n}件'), { n: res.length })
      };
    }
    if (mode === 'deals') {
      var maxPct = res.reduce(function (m, p) { return Math.max(m, dealPct(p)); }, 0);
      return {
        crumbs: crumbHTML([[T('특가', '優惠', 'Deals', 'セール')]]),
        h1: T('연말 특가 여행', '年末優惠行程', 'Year-end sale trips', '年末セールの旅行'),
        hero: '<div class="list-hero mode-hero photo-hero" data-testid="list-hero">' + img('hero-yearend', '') +
          '<div class="ph-ov"><span class="kick">' + T('연말 특가', '年末優惠', 'Year-end Sale', '年末セール') + '</span><h2>' + fmt(T('최대 {p}% 할인', '最高 {p}% 折扣', 'Up to {p}% off', '最大 {p}% オフ'), { p: maxPct }) + '</h2>' +
          '<ul class="facts"><li><span class="ic-calendar" aria-hidden="true"></span>' + T('예약 마감 2026년 12월 31일', '訂購截止 2026 年 12 月 31 日', 'Book by 31 Dec 2026', '予約締切 2026年12月31日') + '</li><li><span class="ic-tags" aria-hidden="true"></span>' + T('할인율 높은 순으로 정렬', '依折扣由高至低排序', 'Sorted by biggest discount', '割引率の高い順') + '</li><li><span class="ic-credit-card" aria-hidden="true"></span>' + T('LINE Pay·해외 카드 모두 적용', 'LINE Pay、海外卡皆適用', 'Applies to LINE Pay and overseas cards', 'LINE Pay・海外カードどちらも対象') + '</li></ul></div></div>',
        head: fmt(T('특가 여행 {n}개', '優惠行程 {n} 個', '{n} trips on sale', 'セール対象 {n}件'), { n: res.length })
      };
    }
    // saved — 비었으면 대표 영역 자체가 빈 상태 안내가 되고, 아래에 추천 여행 카드를 바로 보여 준다.
    var rec = all.slice().sort(function (a, b) { return a.base - b.base; }).slice(0, 4); // 부담 없는 가격순 추천
    var cnt = fmt(T('찜한 여행 {n}개', '已收藏 {n} 個行程', '{n} saved trips', 'お気に入り {n}件'), { n: res.length });
    return {
      crumbs: crumbHTML([[T('찜한 여행', '收藏的行程', 'Saved trips', 'お気に入り')]]),
      h1: T('찜한 여행', '收藏的行程', 'Saved trips', 'お気に入り'),
      hero: res.length
        ? '<div class="list-hero mode-hero saved-hero" data-testid="list-hero"><span class="ics-heart" aria-hidden="true"></span><div class="grow"><b data-testid="saved-count">' + cnt + '</b>' +
          '<p>' + T('카드의 하트를 다시 누르면 목록에서 빠집니다. 찜 목록은 이 기기에 저장됩니다.', '再點一次卡片上的愛心即可移除。收藏清單儲存在此裝置。', 'Tap the heart again to remove a trip. Your list is kept on this device.', 'もう一度ハートを押すとリストから外れます。リストはこの端末に保存されます。') + '</p></div></div>'
        : '<div class="list-hero mode-hero saved-hero is-empty" data-testid="list-hero"><span class="ic-heart" aria-hidden="true"></span><div class="grow" role="status" data-testid="saved-empty"><b>' + T('아직 찜한 여행이 없습니다', '還沒有收藏的行程', 'No saved trips yet', 'お気に入りはまだありません') + '</b>' +
          '<p>' + T('마음에 드는 여행 카드의 하트를 누르면 여기에 담깁니다. 찜 목록은 이 기기에 저장됩니다.', '在喜歡的行程卡片上點愛心即可收藏到這裡。收藏清單儲存在此裝置。', 'Tap the heart on any trip card to keep it here. Your list is kept on this device.', '気になる旅行カードのハートを押すとここに追加されます。リストはこの端末に保存されます。') + '</p></div>' +
          '<a class="btn btn-ink" href="#/search?region=all">' + T('여행 보러 가기', '去看看行程', 'Browse trips', '旅行を見に行く') + '</a></div>',
      head: res.length ? cnt : T('이런 여행은 어떠세요', '你可能會喜歡', 'Trips you might like', 'おすすめの旅行'),
      empty: '<div class="grid4">' + rec.map(listCard).join('') + '</div>'
    };
  }
  function list(r) {
    var q = r.q;
    var res = filterProducts(q);
    var mode = listMode(q);
    if (mode === 'deals') res = res.slice().sort(function (a, b) { return dealPct(b) - dealPct(a); });
    if (mode === 'style') res = res.slice().sort(function (a, b) { return b.rating - a.rating; });
    var M = mode ? modeView(mode, res) : null;
    var regionName = q.region && q.region !== 'all' ? L(A.REGIONS[q.region]) : '';
    var placeName = q.place ? L(A.PLACES[q.place]) : '';
    var h1 = placeName || regionName ? fmt(T('{r} 투어 & 여행 상품', '{r}旅遊行程', '{r} tours & holidays', '{r}のツアー・旅行'), { r: placeName || regionName }) : T('대만 투어 & 여행 상품', '台灣旅遊行程', 'Taiwan tours & holidays', '台湾のツアー・旅行');
    var chips = [];
    if (q.q) chips.push(['q', '“' + q.q + '”']);
    if (regionName) chips.push(['region', regionName]);
    if (placeName) chips.push(['place', placeName]);
    if (q.month) chips.push(['month', UI.fmonth(q.month, A.lang())]);
    else if (q.from) chips.push(['from', A.dpLabel({ from: q.from, to: q.to })]);
    if (q.deals === '1') chips.push(['deals', T('특가만', '僅優惠', 'Deals only', 'セールのみ')]);
    if (q.lastminute === '1') chips.push(['lastminute', T('마감 임박', '即將額滿', 'Last minute', '締切間近')]);
    if (q.style === 'small-group') chips.push(['style', T('소그룹', '小團', 'Small group', '少人数')]);
    if (q.saved === '1') chips.push(['saved', T('찜한 여행', '收藏的行程', 'Saved trips', 'お気に入り')]);
    if (q.dur) chips.push(['dur', { short: T('1~3일', '1–3 天', '1–3 days', '1〜3日'), mid: T('4~7일', '4–7 天', '4–7 days', '4〜7日'), long: T('8일 이상', '8 天以上', '8+ days', '8日以上') }[q.dur]]);
    var crumbs = '<nav class="crumbs" aria-label="' + T('현재 위치', '目前位置', 'Breadcrumb', '現在地') + '"><a href="#/">' + T('홈', '首頁', 'Home', 'ホーム') + '</a><span class="sep ic-angle-small-right" aria-hidden="true"></span><a href="#/search?region=all&view=dest">' + T('여행지', '目的地', 'Destinations', '旅行先') + '</a><span class="sep ic-angle-small-right" aria-hidden="true"></span>' +
      (regionName ? '<a href="#/search?region=all">' + T('대만', '台灣', 'Taiwan', '台湾') + '</a><span class="sep ic-angle-small-right" aria-hidden="true"></span><span class="cur" aria-current="page">' + esc(regionName) + '</span>' : '<span class="cur" aria-current="page">' + T('대만', '台灣', 'Taiwan', '台湾') + '</span>') + '</nav>';
    if (M) { h1 = M.h1; crumbs = M.crumbs; }
    var rvList = REVIEWS.filter(function (x) { var f = listState.rvFilter; var any = Object.keys(f).some(function (k) { return f[k]; }); return !any || f[x.r]; });
    var dist = { 5: 1012, 4: 221, 3: 34, 2: 10, 1: 7 };
    var html =
      '<div class="list-top' + (M ? ' mode-' + mode : '') + '"><div class="wrap">' + crumbs + '<h1 class="h1-page">' + esc(h1) + '</h1>' +
        (M ? M.hero : '<div class="list-hero" data-testid="list-hero">' + img('list-hero-taiwan', '') + '</div>' +
        '<div class="intro"><div><p class="lead' + (listState.introOpen ? '' : ' clamp') + '" id="intro-t">' + T('초록 산과 바다, 골목마다 이어지는 미식. 대만은 동아시아에서 가장 걷기 좋은 여행지로 꼽힙니다. 타이베이의 야시장에서 타이루거 협곡, 일월담의 호숫가, 타이난의 옛 골목까지 현지 가이드와 소그룹으로 천천히 둘러보세요. 모든 상품은 4개 언어로 예약·상담할 수 있고 LINE Pay와 해외 발행 카드로 결제할 수 있습니다.', '青山綠海、巷弄美食，台灣是東亞最適合漫步的旅遊地。從台北夜市到太魯閣峽谷、日月潭湖畔、台南老巷，跟著在地導遊小團慢慢走。所有行程皆可用四種語言預訂與諮詢，並可使用 LINE Pay 與海外發行卡付款。', 'Green mountains, clear seas and food in every alley — Taiwan is one of East Asia\'s most walkable destinations. Take it slowly with a local guide and a small group, from Taipei\'s night markets to Taroko Gorge, the shores of Sun Moon Lake and the old lanes of Tainan. Every trip can be booked in four languages and paid with LINE Pay or an overseas card.', '緑の山と海、路地ごとのグルメ。台湾は東アジアで最も歩きやすい旅行先のひとつです。台北の夜市からタロコ峡谷、日月潭の湖畔、台南の古い路地まで、現地ガイドと少人数でゆっくり巡りましょう。すべての商品は4言語で予約・相談でき、LINE Pay と海外発行カードで決済できます。') + '</p>' +
          '<button type="button" class="lnk plain" data-intro aria-expanded="' + listState.introOpen + '" aria-controls="intro-t">' + (listState.introOpen ? T('접기', '收合', 'Read less', '閉じる') : T('더 보기', '閱讀更多', 'Read more', 'もっと見る')) + '</button></div>' +
          '<div class="rate-box"><div class="big">4.8</div><div>' + stars(5) + '<button type="button" class="lnk plain rv" data-jump="sec-reviews">' + fmt(T('후기 {n}개', '{n} 則評價', '{n} reviews', 'レビュー {n}件'), { n: '1,284' }) + '</button></div><hr><div class="sum">' + T('여행자 평가 요약 – 매우 좋음', '旅客評價 – 非常好', 'What travellers say – Excellent', '旅行者の評価 – とても良い') + '</div></div></div>') +
        '<div class="anchors" role="navigation" aria-label="' + T('이 페이지 안 이동', '頁內導覽', 'On this page', 'ページ内移動') + '">' +
          [['sec-intro', T('개요', '概覽', 'Overview', '概要')], ['sec-trips', T('여행 상품', '行程', 'Our trips', '旅行商品')], ['sec-glance', T('한눈에 보기', '快速了解', 'At a glance', 'ひと目で')], ['sec-faq', T('자주 묻는 질문', '常見問題', 'FAQs', 'よくある質問')], ['sec-reviews', T('후기', '評價', 'Trip reviews', 'レビュー')]].map(function (a) { return '<button type="button" data-jump="' + a[0] + '">' + a[1] + '</button>'; }).join('') +
        '</div></div></div>' +
      '<div class="wrap">' +
        '<section class="sec' + (M ? ' sec-mode' : '') + '" id="sec-trips" aria-labelledby="trips-h"><div class="trips-head"><h2 class="h2" id="trips-h" data-testid="section-title-lg" aria-live="polite">' + (M ? esc(M.head) : fmt(T('검색 결과 {n}개', '搜尋結果 {n} 個', '{n} trips found', '検索結果 {n}件'), { n: res.length })) + '</h2>' +
          (mode === 'saved' ? '' : '<button type="button" class="btn btn-ink" data-testid="refine-search" data-refine>' + T('검색 조건 변경', '變更搜尋條件', 'Refine search', '条件を変更') + '<span class="ic-arrow-right" aria-hidden="true"></span></button>') + '</div>' +
          (chips.length && mode !== 'saved' ? '<div class="applied" aria-label="' + T('적용된 조건', '已套用條件', 'Applied filters', '適用中の条件') + '">' + chips.map(function (c) { return '<button type="button" class="chip" data-unset="' + c[0] + '" aria-label="' + esc(c[1]) + ' ' + T('조건 해제', '移除條件', 'remove filter', '条件を解除') + '"><span>' + esc(c[1]) + '<span class="ic-cross-small" aria-hidden="true"></span></span></button>'; }).join('') + '</div>' : '') +
          (res.length ? '<div class="grid4">' + res.map(listCard).join('') +
            '<article class="lcard custom"><div class="card-img">' + img('why-local-expert', '') + '</div><div class="pc-body"><h3 class="h5" style="line-height:25px">' + T('단체·맞춤 여행 문의', '團體·客製旅遊諮詢', 'Group & tailor-made trips', '団体・オーダーメイド旅行') + '</h3><p>' + T('회사 워크숍, 가족 여행처럼 날짜와 일정을 직접 정하고 싶다면 상담으로 알려 주세요.', '公司旅遊、家族旅行等想自訂日期與行程，歡迎線上諮詢。', 'Planning a company trip or a family holiday on your own dates? Tell us in chat.', '社員旅行や家族旅行など、日程を自由に決めたい方はチャットでご相談ください。') + '</p>' +
              '<div class="pc-foot"><button type="button" class="btn-sm ink block" data-act="chat-open"><span class="v">' + T('상담으로 문의하기', '線上諮詢', 'Ask in chat', 'チャットで相談') + '</span></button></div></div></article></div>'
          : M && M.empty ? M.empty : '<div class="empty" role="status"><h3>' + T('조건에 맞는 여행이 없습니다', '沒有符合條件的行程', 'No trips match your search', '条件に合う旅行がありません') + '</h3><p>' + T('날짜나 지역을 바꾸거나 조건을 초기화해 보세요. 상담으로 맞춤 일정을 문의할 수도 있습니다.', '請調整日期或地區，或重設條件。也可以線上諮詢客製行程。', 'Try other dates or regions, or reset your filters. You can also ask us for a custom trip.', '日付やエリアを変えるか、条件をリセットしてください。チャットで相談もできます。') + '</p>' +
              '<div class="acts"><a class="btn btn-outline" href="#/search?region=all">' + T('조건 초기화', '重設條件', 'Reset filters', '条件をリセット') + '</a><button type="button" class="btn btn-ink" data-act="chat-open">' + T('상담으로 문의하기', '線上諮詢', 'Ask in chat', 'チャットで相談') + '</button></div></div>') +
          '<p class="price-note">**' + T('가격은 1인 기준 TWD이며 출발일마다 다를 수 있습니다. 표시 통화를 바꾸면 샘플 환율(1 TWD = 45 KRW · 0.031 USD · 4.8 JPY)로 환산해 보여 드리며, 실제 결제 금액은 결제 단계에서 확정됩니다.', '價格為每人 TWD，依出發日而異。切換顯示幣別時以範例匯率（1 TWD = 45 KRW · 0.031 USD · 4.8 JPY）換算，實際金額於付款步驟確定。', 'Prices are per person in TWD and vary by departure. Other display currencies use sample rates (1 TWD = 45 KRW · 0.031 USD · 4.8 JPY); the final amount is set at checkout.', '価格は1名あたりの TWD で、出発日により異なります。表示通貨はサンプルレート（1 TWD = 45 KRW · 0.031 USD · 4.8 JPY）で換算し、実際の金額は決済時に確定します。') + '</p></section>' +
        '<div id="coupon">' + couponBand() + '</div>' +
        '<section class="sec" id="sec-glance" aria-labelledby="gl-h"><h2 class="h2" id="gl-h">' + T('대만 한눈에 보기', '台灣快速了解', 'Taiwan at a glance', '台湾をひと目で') + '</h2><div class="glance">' +
          gl('ic-building', T('수도', '首都', 'Capital city', '首都'), T('타이베이', '台北', 'Taipei', '台北')) + gl('ic-users', T('인구', '人口', 'Population', '人口'), T('약 2,340만 명', '約 2,340 萬人', 'About 23.4 million', '約2,340万人')) + gl('ic-coins', T('통화', '貨幣', 'Currency', '通貨'), 'TWD') +
          gl('ic-globe', T('언어', '語言', 'Language', '言語'), T('중국어(표준), 대만어', '華語、台語', 'Mandarin, Taiwanese', '中国語（標準）、台湾語')) + gl('ic-clock', T('시간대', '時區', 'Time zone', 'タイムゾーン'), '(GMT+08:00) ' + T('타이베이', '台北', 'Taipei', '台北')) + gl('ic-smartphone', T('국가번호', '國碼', 'Calling code', '国番号'), '+886') +
          gl('ic-plug', T('전압', '電壓', 'Electricity', '電圧'), T('110V · A형·B형 플러그', '110V · A 型、B 型插頭', '110V · Type A and B plugs', '110V · A・Bタイプ')) +
        '</div>' +
        '<h3 class="h5" style="margin-top:48px">' + T('대만 더 알아보기', '更多台灣資訊', 'Learn more about Taiwan', '台湾についてもっと') + '</h3><div class="learn">' +
          [['ic-calendar', T('여행하기 좋은 시기', '最佳旅遊季節', 'Best time to visit', 'ベストシーズン'), 5], ['ic-map', T('비자와 입국', '簽證與入境', 'Visas and entry', 'ビザと入国'), 5], ['ic-credit-card', T('결제와 통화', '付款與幣別', 'Payments and currency', '支払いと通貨'), 0], ['ic-shield-check', T('개인정보와 여권', '個資與護照', 'Privacy and passports', '個人情報とパスポート'), 3]].map(function (x) { return '<button type="button" data-faq="' + x[2] + '"><span class="' + x[0] + '" aria-hidden="true"></span>' + x[1] + '</button>'; }).join('') +
        '</div></section>' +
        '<section class="sec" id="sec-faq" aria-labelledby="faq-h"><h2 class="h2" id="faq-h">' + T('대만 여행 자주 묻는 질문', '台灣旅遊常見問題', 'Taiwan travel FAQs', '台湾旅行のよくある質問') + '</h2><div class="acc">' +
          FAQ.map(function (f, i) { return '<div class="acc-it"><button type="button" aria-expanded="false" aria-controls="faq-' + i + '" id="faq-b-' + i + '">' + esc(L(f[0])) + '<span class="ic-angle-small-down" aria-hidden="true"></span></button><div class="acc-b" id="faq-' + i + '" role="region" aria-labelledby="faq-b-' + i + '" hidden>' + esc(L(f[1])) + '</div></div>'; }).join('') +
        '</div></section>' +
        '<section class="sec" id="sec-reviews" aria-labelledby="rv-h"><h2 class="h2" id="rv-h">' + T('대만 여행 후기', '台灣旅遊評價', 'Taiwan tour reviews', '台湾ツアーのレビュー') + '</h2><div style="display:flex;align-items:center;gap:10px;margin-top:8px">' + stars(5) + '<b>4.8</b> · ' + fmt(T('후기 {n}개', '{n} 則評價', '{n} reviews', 'レビュー {n}件'), { n: '1,284' }) + '</div>' +
          '<div class="reviews"><div class="rv-filter"><h3>' + T('별점으로 보기', '依評分篩選', 'Filter by rating', '評価で絞り込む') + '</h3>' + [5, 4, 3, 2, 1].map(function (n) { return '<label><input type="checkbox" class="cbx" data-rv="' + n + '"' + (listState.rvFilter[n] ? ' checked' : '') + '>' + fmt(T('{n}점', '{n} 星', '{n} Star', '{n}つ星'), { n: n }) + '<span class="bar"><i style="width:' + Math.max(4, dist[n] / 1284 * 100) + '%"></i></span><span class="n">' + dist[n].toLocaleString('en-US') + '</span></label>'; }).join('') + '</div>' +
          '<div id="rv-list">' + (rvList.length ? reviewsHTML(rvList) : '<p class="muted">' + T('선택한 별점의 샘플 후기가 없습니다.', '沒有符合評分的範例評價。', 'No sample reviews for this rating.', 'この評価のサンプルレビューはありません。') + '</p>') + '</div></div></section>' +
        '<section class="sec" aria-labelledby="also-h"><h2 class="h2" id="also-h">' + T('함께 보면 좋은 여행지', '你可能也會喜歡', 'You might also like', 'こちらもおすすめ') + '</h2></section></div>' +
      destTiles(DESTS.slice(2, 6)) +
      storiesSec() + helpful();
    return {
      title: h1, html: html,
      mount: function (el) {
        // 찜한 여행 화면: 하트를 눌러 빼거나 담으면 목록·개수·빈 상태를 바로 다시 그린다.
        // (commonMount의 찜 처리보다 먼저 등록해야 버튼 내용이 바뀌기 전에 눌린 대상을 알 수 있다)
        if (mode === 'saved') el.addEventListener('click', function (e) { if (e.target.closest('[data-save]')) setTimeout(function () { A.render({ keepScroll: true }); var m = document.getElementById('main'); if (m) m.focus({ preventScroll: true }); }, 0); });
        commonMount(el);
        el.addEventListener('click', function (e) {
          var j = e.target.closest('[data-jump]'); if (j) { var t = document.getElementById(j.dataset.jump); if (t) t.scrollIntoView({ behavior: 'smooth' }); return; }
          var u = e.target.closest('[data-unset]'); if (u) { var nq = JSON.parse(JSON.stringify(q)); delete nq[u.dataset.unset]; if (u.dataset.unset === 'from') delete nq.to; if (u.dataset.unset === 'region') { delete nq.place; nq.region = 'all'; } A.go('#/search' + A.qs(nq)); return; }
          if (e.target.closest('[data-refine]')) { openRefine(q); return; }
          if (e.target.closest('[data-intro]')) { listState.introOpen = !listState.introOpen; var p = el.querySelector('#intro-t'); p.classList.toggle('clamp', !listState.introOpen); var b = el.querySelector('[data-intro]'); b.setAttribute('aria-expanded', listState.introOpen); b.textContent = listState.introOpen ? T('접기', '收合', 'Read less', '閉じる') : T('더 보기', '閱讀更多', 'Read more', 'もっと見る'); return; }
          var acc = e.target.closest('.acc-it > button'); if (acc) { var open = acc.getAttribute('aria-expanded') !== 'true'; acc.setAttribute('aria-expanded', open); document.getElementById(acc.getAttribute('aria-controls')).hidden = !open; return; }
          var fq = e.target.closest('[data-faq]'); if (fq) { var b2 = el.querySelector('#faq-b-' + fq.dataset.faq); b2.setAttribute('aria-expanded', 'true'); document.getElementById('faq-' + fq.dataset.faq).hidden = false; b2.scrollIntoView({ behavior: 'smooth', block: 'center' }); b2.focus({ preventScroll: true }); }
        });
        el.addEventListener('change', function (e) {
          var c = e.target.closest('[data-rv]'); if (!c) return;
          listState.rvFilter[c.dataset.rv] = c.checked;
          var f = listState.rvFilter, any = Object.keys(f).some(function (k) { return f[k]; });
          var l2 = REVIEWS.filter(function (x) { return !any || f[x.r]; });
          el.querySelector('#rv-list').innerHTML = l2.length ? reviewsHTML(l2) : '<p class="muted">' + T('선택한 별점의 샘플 후기가 없습니다.', '沒有符合評分的範例評價。', 'No sample reviews for this rating.', 'この評価のサンプルレビューはありません。') + '</p>';
        });
      },
      after: function () {
        var f = r.q.focus;
        var id = f === 'faq' ? 'sec-faq' : f === 'reviews' ? 'sec-reviews' : f === 'coupon' ? 'coupon' : null;
        if (id) setTimeout(function () { var t = document.getElementById(id); if (t) t.scrollIntoView(); }, 30);
      }
    };
  }
  function gl(ic, k, v) { return '<div class="it"><span class="' + ic + '" aria-hidden="true"></span><div><div class="k">' + k + '</div><div class="v">' + v + '</div></div></div>'; }
  function openRefine(q) {
    var ms = []; for (var i = 0; i < 6; i++) { var d = new Date(Date.UTC(2026, 11 + i, 1)); ms.push(d.toISOString().slice(0, 7)); }
    var mobile = matchMedia('(max-width: 767px)').matches;
    var m = UI.modal('<div class="modal-h"><h2>' + T('검색 조건 변경', '變更搜尋條件', 'Refine search', '条件を変更') + '</h2><button type="button" class="icon-btn" data-close aria-label="' + T('닫기', '關閉', 'Close', '閉じる') + '"><span class="ic-cross" aria-hidden="true"></span></button></div>' +
      '<form class="modal-b" id="refine-f" style="display:grid;gap:12px">' +
        '<div class="field"><label for="rf-region">' + T('지역', '地區', 'Region', 'エリア') + '</label><select class="sel" id="rf-region">' + Object.keys(A.REGIONS).map(function (k) { return '<option value="' + k + '"' + ((q.region || 'all') === k ? ' selected' : '') + '>' + esc(L(A.REGIONS[k])) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="rf-month">' + T('출발 월', '出發月份', 'Departure month', '出発月') + '</label><select class="sel" id="rf-month"><option value="">' + T('전체', '全部', 'Any', 'すべて') + '</option>' + ms.map(function (x) { return '<option value="' + x + '"' + (q.month === x ? ' selected' : '') + '>' + UI.fmonth(x, A.lang()) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="rf-dur">' + T('기간', '天數', 'Duration', '期間') + '</label><select class="sel" id="rf-dur"><option value="">' + T('전체', '全部', 'Any', 'すべて') + '</option><option value="short"' + (q.dur === 'short' ? ' selected' : '') + '>' + T('1~3일', '1–3 天', '1–3 days', '1〜3日') + '</option><option value="mid"' + (q.dur === 'mid' ? ' selected' : '') + '>' + T('4~7일', '4–7 天', '4–7 days', '4〜7日') + '</option><option value="long"' + (q.dur === 'long' ? ' selected' : '') + '>' + T('8일 이상', '8 天以上', '8+ days', '8日以上') + '</option></select></div>' +
        '<label class="cbx-row"><input type="checkbox" class="cbx" id="rf-deals"' + (q.deals === '1' ? ' checked' : '') + '>' + T('특가 여행만 보기', '僅顯示優惠行程', 'Deals only', 'セールのみ表示') + '</label>' +
      '</form><div class="modal-f"><a class="btn btn-outline" href="#/search?region=all" data-close>' + T('조건 초기화', '重設條件', 'Reset filters', '条件をリセット') + '</a><button type="button" class="btn btn-ink" id="rf-apply">' + T('적용', '套用', 'Apply', '適用') + '</button></div>',
      { sheet: mobile, label: T('검색 조건 변경', '變更搜尋條件', 'Refine search', '条件を変更') });
    m.el.querySelector('#rf-apply').onclick = function () {
      var nq = { region: m.el.querySelector('#rf-region').value, month: m.el.querySelector('#rf-month').value, dur: m.el.querySelector('#rf-dur').value, deals: m.el.querySelector('#rf-deals').checked ? '1' : '' };
      if (q.q) nq.q = q.q; if (q.style) nq.style = q.style;
      if (!nq.month && q.from) { nq.from = q.from; nq.to = q.to; }
      m.close(); A.go('#/search' + A.qs(nq));
    };
  }

  // ── 상세 ─────────────────────────────
  var DS = { pid: null, sel: null, room: 'twin', from: null, to: null, deals: false, sort: 'date', overview: true, moreRv: false };
  var ROUTE_PTS = { taipei: [62, 10], jiufen: [70, 9], hualien: [66, 38], sunmoonlake: [44, 47], alishan: [40, 56], tainan: [30, 70], kaohsiung: [31, 78], kenting: [41, 92] };
  function routeMap(p) {
    var pts = p.places.map(function (k) { return ROUTE_PTS[k]; });
    if (p.id === 'T01') pts = ['taipei', 'jiufen', 'hualien', 'kenting', 'kaohsiung', 'tainan', 'sunmoonlake', 'taipei'].map(function (k) { return ROUTE_PTS[k]; });
    var path = pts.map(function (q, i) { return (i ? 'L' : 'M') + q[0] + ' ' + q[1]; }).join(' ');
    return '<div class="route" role="img" aria-label="' + T('여행 경로 지도', '行程路線圖', 'Route map', 'ルートマップ') + ': ' + esc(p.places.map(function (k) { return L(A.PLACES[k]); }).join(' → ')) + '">' +
      '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M60 4 C70 3 76 8 74 16 C72 26 70 34 68 44 C66 56 60 66 52 78 C48 86 46 94 42 97 C38 92 32 86 28 78 C24 70 24 62 28 52 C32 42 38 30 46 20 C50 12 54 6 60 4 Z" fill="#F6F4F0" stroke="#9FB8C6" stroke-width=".6"/>' +
      '<path d="' + path + '" fill="none" stroke="#EB0000" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"/>' +
      p.places.map(function (k) { var q = ROUTE_PTS[k]; return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="1.4" fill="#111"/>'; }).join('') + '</svg>' +
      p.places.map(function (k) { var q = ROUTE_PTS[k]; return '<span class="pin" style="left:calc(50% + ' + (q[0] - 50) + ' * min(3.8px, 1%));top:' + q[1] + '%">' + esc(L(A.PLACES[k])) + '</span>'; }).join('') + '</div>';
  }
  function depDeal(p, d) { return p.deal && d.delta <= 1000; }
  function depRows(p) {
    var ds = p.departures.filter(function (d) { return d.start > Store.TODAY; });
    if (DS.from) ds = ds.filter(function (d) { return d.start >= DS.from && d.start <= (DS.to || DS.from); });
    if (DS.deals) ds = ds.filter(function (d) { return depDeal(p, d); });
    ds = ds.slice().sort(function (a, b) { return DS.sort === 'price' ? (Store.depPrice(p, a) - Store.depPrice(p, b)) || (a.start < b.start ? -1 : 1) : (a.start < b.start ? -1 : 1); });
    return ds;
  }
  function depRowHTML(p, d) {
    var open = Store.depOpen(d), left = Store.seatsLeft(d), sel = DS.sel === d.id, deal = depDeal(p, d);
    var range = fd(d.start) + (d.end !== d.start ? ' <span class="ic-arrow-right" aria-hidden="true"></span> ' + fd(d.end) : '');
    var label = fd(d.start) + (d.end !== d.start ? ' – ' + fd(d.end) : '') + ', ' + (open ? price(Store.depPrice(p, d)) + (left <= 4 ? ', ' + fmt(T('잔여 {n}석', '剩 {n} 位', '{n} spots left', '残り{n}席'), { n: left }) : '') : T('마감', '已額滿', 'Fully booked', '満席'));
    return '<button type="button" class="dep" role="option" data-testid="departure-item" data-dep="' + d.id + '" data-available="' + open + '" aria-selected="' + sel + '"' + (open ? '' : ' aria-disabled="true"') + ' aria-label="' + esc(label) + '">' +
      '<span class="ck" data-testid="selected-check"' + (sel ? '' : ' aria-hidden="true"') + '><span class="ic-check" aria-hidden="true"></span></span>' +
      '<span class="dd" data-testid="dep-dates">' + range + '</span>' +
      '<span class="rt">' + (open ? (deal ? '<span class="chip chip-sale">' + T('특가', '優惠', 'Sale', 'セール') + '</span>' : '') : '') + '</span>' +
      '<span class="sp">' + (open ? (left <= 4 ? '<span class="red" aria-hidden="true"></span>' + fmt(T('잔여 {n}석', '剩 {n} 位', '{n} spots left', '残り{n}席'), { n: left }) : '<span class="ic-users" aria-hidden="true"></span>' + T('예약 가능', '可預訂', 'Available', '予約可') + (d === minOpenDep(p) && p.lastMinute ? ' · <span class="lmt"><span class="ic-arrow-trend-down" aria-hidden="true"></span>' + T('마감 임박', '即將額滿', 'Last minute', '締切間近') + '</span>' : '')) : '<span class="full">' + T('마감', '已額滿', 'Fully booked', '満席') + '</span>') + '</span>' +
      '<span class="pr">' + (open ? (deal && p.list ? '<span class="price-was">' + price(Store.depWas(p, d)) + '</span>' : '') + '<b>' + price(Store.depPrice(p, d)) + '</b>' : '') + '</span>' +
      '</button>';
  }
  function singleSup(p) { return p.single || 0; }
  function selPanelHTML(p) {
    var x = DS.sel ? Store.departure(DS.sel) : null;
    if (!x || !Store.depOpen(x.d)) {
      return '<div class="sel-empty"><span class="big" aria-hidden="true"><span class="ic-calendar-lines"></span></span><h3>' + T('출발일을 선택하세요', '請選擇出發日', 'Choose a departure date', '出発日を選んでください') + '</h3><p>' + T('왼쪽 목록에서 날짜를 고르면 일정·객실·금액이 여기에 표시됩니다.', '從列表選擇日期後，這裡會顯示行程、房型與金額。', 'Pick a date from the list to see the itinerary, rooms and price here.', '一覧から日付を選ぶと、日程・部屋・料金がここに表示されます。') + '</p>' +
        '<button type="button" class="btn btn-block" data-testid="book-departure" disabled>' + T('예약하기', '立即預訂', 'Book now', '予約する') + '</button></div>';
    }
    var d = x.d, per = Store.depPrice(p, d), sup = singleSup(p);
    return '<div class="sel-h">' + A.durLabel(p) + ' · ' + esc(L(p.start)) + ' → ' + esc(L(p.end)) + '</div>' +
      '<ol class="tl"><li><b>' + fd(d.start) + '</b>' + T('출발', '出發', 'Start', '出発') + ' · ' + esc(L(p.start)) + '</li><li><b>' + fd(d.end) + '</b>' + T('도착', '結束', 'Finish', '解散') + ' · ' + esc(L(p.end)) + '</li></ol>' +
      (sup ? '<div class="rooms" role="radiogroup" aria-label="' + T('객실', '房型', 'Room', '部屋') + '"><span class="lbl">' + T('객실', '房型', 'Room', '部屋') + '</span>' +
        '<button type="button" class="radio-card" role="radio" data-room="twin" aria-checked="' + (DS.room === 'twin') + '"><span class="rd" aria-hidden="true"></span><span class="t">' + T('트윈', '雙人房', 'Twin share', 'ツイン') + '<small>' + T('2인 1실', '兩人一室', '2 per room', '2名1室') + '</small></span><span class="r">+' + price(0) + '</span></button>' +
        '<button type="button" class="radio-card" role="radio" data-room="single" aria-checked="' + (DS.room === 'single') + '"><span class="rd" aria-hidden="true"></span><span class="t">' + T('싱글 추가', '單人房加價', 'Single supplement', 'シングル追加') + '<small>' + T('1인 1실', '一人一室', '1 per room', '1名1室') + '</small></span><span class="r">+' + price(sup) + '</span></button></div>' : '') +
      '<div class="sel-cta" id="sel-cta"><div class="pp"><span>' + T('1인 기준', '每人', 'Per person', '1名あたり') + '</span><b class="tnum">' + price(per + (DS.room === 'single' ? sup : 0)) + '</b></div>' +
      '<button type="button" class="btn btn-primary" data-testid="book-departure">' + T('예약하기', '立即預訂', 'Book now', '予約する') + '</button></div>';
  }
  function datesDyn(p) {
    var rows = depRows(p);
    var dealCount = p.departures.filter(function (d) { return d.start > Store.TODAY && depDeal(p, d); }).length;
    return '<div class="dfilters">' +
      '<button type="button" class="dfield" data-dfilter="date" aria-haspopup="dialog"><span class="ic-calendar" aria-hidden="true"></span><span class="grow">' + (DS.from ? esc(A.dpLabel({ from: DS.from, to: DS.to })) : T('여행 날짜', '旅遊日期', 'Travel dates', '旅行日')) + '</span><span class="ic-search" aria-hidden="true"></span></button>' +
      '<label class="dfield cb"><input type="checkbox" class="cbx" data-dfilter="deals"' + (DS.deals ? ' checked' : '') + '><span class="ic-tags" aria-hidden="true"></span>' + T('특가', '優惠', 'Deals', 'セール') + ' (' + dealCount + ')</label>' +
      '<div class="dfield" style="padding:0 0 0 12px"><span class="ic-sort-alt" aria-hidden="true"></span><label class="sr-only" for="dsort">' + T('정렬', '排序', 'Sort', '並び替え') + '</label><select class="sel" id="dsort" data-dfilter="sort"><option value="date"' + (DS.sort === 'date' ? ' selected' : '') + '>' + T('출발일 빠른 순', '出發日由近到遠', 'Start date (earliest)', '出発日が早い順') + '</option><option value="price"' + (DS.sort === 'price' ? ' selected' : '') + '>' + T('가격 낮은 순', '價格由低到高', 'Price (lowest)', '料金が安い順') + '</option></select></div>' +
      '</div>' +
      '<div class="dsplit"><div><div class="season"><span class="ic-sun" aria-hidden="true"></span>' + T('2027년 1월 1일부터 새 시즌 요금이 적용됩니다', '2027 年 1 月 1 日起適用新季節價格', 'New season prices apply from 1 January 2027', '2027年1月1日から新シーズン料金が適用されます') + '</div>' +
        (rows.length ? '<div class="dep-list" role="listbox" data-testid="departure-list" aria-label="' + T('출발일 목록', '出發日列表', 'Departure dates', '出発日一覧') + '" style="margin-top:8px">' + rows.map(function (d) { return depRowHTML(p, d); }).join('') + '</div>'
          : '<div class="empty" role="status"><h3>' + T('조건에 맞는 출발일이 없습니다', '沒有符合條件的出發日', 'No departures match', '条件に合う出発日がありません') + '</h3><div class="acts"><button type="button" class="btn btn-outline" data-dfilter="clear">' + T('조건 초기화', '重設條件', 'Reset filters', '条件をリセット') + '</button></div></div>') +
      '</div><aside class="sel-panel" aria-live="polite" aria-label="' + T('선택한 출발일', '已選出發日', 'Selected departure', '選択した出発日') + '">' + selPanelHTML(p) + '</aside></div>';
  }
  function detail(r, pid) {
    var p = Store.product(pid);
    if (!p || p.status === 'off') {
      return { title: T('상품', '行程', 'Trip', '商品'), html: '<div class="wrap" style="padding:80px 32px"><h1 class="h2">' + T('판매 중인 상품이 아닙니다', '此行程目前未販售', 'This trip is not on sale', 'この商品は販売していません') + '</h1><p style="margin-top:12px"><a class="btn btn-ink" href="#/search?region=all">' + T('전체 여행 보기', '查看所有行程', 'See all trips', 'すべての旅行を見る') + '</a></p></div>' };
    }
    if (DS.pid !== pid) DS = { pid: pid, sel: null, room: 'twin', from: null, to: null, deals: false, sort: 'date', overview: true, moreRv: false };
    if (r.q.deals === '1') DS.deals = true;
    var photos = [p.img].concat(p.id === 'T01' ? ['detail-tea', 'detail-cooking', 'trip-t07-tainan', 'trip-t03-taroko', 'trip-t04-alishan'] : ['detail-tea', 'detail-cooking', 'trip-t05-sunmoonlake', 'trip-t03-taroko', 'trip-t06-kenting'].filter(function (x) { return x !== p.img; }).slice(0, 4));
    var md = minOpenDep(p);
    var total = p.departures.filter(function (d) { return d.start > Store.TODAY; }).length;
    var regionName = L(A.REGIONS[p.region]);
    var itn = p.itinerary;
    var html =
      '<div class="wrap-d"><div class="pad wrap-d"><nav class="crumbs" aria-label="' + T('현재 위치', '目前位置', 'Breadcrumb', '現在地') + '"><a href="#/">' + T('홈', '首頁', 'Home', 'ホーム') + '</a><span class="sep ic-angle-small-right" aria-hidden="true"></span><a href="#/search?region=all">' + T('대만', '台灣', 'Taiwan', '台湾') + '</a><span class="sep ic-angle-small-right" aria-hidden="true"></span><a href="#/search?region=' + p.region + '">' + esc(regionName) + '</a><span class="sep ic-angle-small-right" aria-hidden="true"></span><span class="cur" aria-current="page">' + esc(L(p.name)) + '</span></nav></div>' +
      '<div class="d-top"><h1 class="h1-page">' + esc(L(p.name)) + '</h1>' +
        '<div class="d-right"><div class="d-badges">' + (p.deal ? saleChip(p) : '<span></span>') + '<span class="code">' + T('상품 코드', '行程代碼', 'Trip code', '商品コード') + ': ' + p.code + '</span></div>' +
          '<div class="snap" data-testid="trip-snapshot" id="snap"><div class="snap-top"><div class="snap-rate"><span class="ics-star" aria-hidden="true"></span>' + p.rating.toFixed(1) + '<button type="button" class="lnk" data-jump="sec-reviews">' + fmt(T('후기 {n}개', '{n} 則評價', '{n} reviews', 'レビュー {n}件'), { n: p.reviews }) + '</button></div>' + heartBtn(p) + '</div>' +
            '<div class="snap-se">' + T('시작', '起點', 'Start', '出発地') + ': ' + esc(L(p.start)) + ', ' + T('대만', '台灣', 'Taiwan', '台湾') + '<br>' + T('끝', '終點', 'End', '解散地') + ': ' + esc(L(p.end)) + ', ' + T('대만', '台灣', 'Taiwan', '台湾') + '</div>' +
            '<div class="snap-grid" id="snap-grid"' + (DS.overview ? '' : ' hidden') + '>' +
              sg(T('기간', '天數', 'Duration', '期間'), A.durLabel(p)) + sg(T('인원', '團體人數', 'Group size', '人数'), fmt(T('{a}~{b}명', '{a}–{b} 人', '{a} to {b}', '{a}〜{b}名'), { a: p.group[0], b: p.group[1] })) +
              sg(T('최소 연령', '最低年齡', 'Minimum age', '最少年齢'), fmt(T('{n}세', '{n} 歲', '{n} years old', '{n}歳'), { n: p.minAge })) + sg(T('스타일', '風格', 'Style', 'スタイル'), L(p.styleName)) +
              sg(T('테마', '主題', 'Theme', 'テーマ'), L(p.theme)) + '<div><div class="k">' + T('체력 등급', '體能等級', 'Physical rating', '体力レベル') + '</div><div class="v">' + phys(p.physical) + '</div></div>' +
            '</div><button type="button" class="lnk toggle" data-overview aria-expanded="' + DS.overview + '" aria-controls="snap-grid">' + T('여행 개요', '行程概要', 'Trip overview', '旅行の概要') + ' <span class="' + (DS.overview ? 'ic-angle-small-up' : 'ic-angle-small-down') + '" aria-hidden="true"></span></button>' +
            '<div class="price-box" data-testid="price-box">' + (p.lastMinute ? '<div class="pb-lm"><span class="ic-arrow-trend-down" aria-hidden="true"></span>' + T('마감 임박', '即將額滿', 'Last minute', '締切間近') + '</div>' : '') +
              '<div class="pb-price">' + T('최저', '最低', 'From', '最安') + (p.list ? ' <span class="price-was">' + price(p.list) + '</span>' : '') + ' <span class="now" data-testid="trip-price" data-amount="' + p.base + '">' + price(p.base) + '</span></div>' +
              (md ? '<div class="pb-date"><button type="button" class="lnk" data-pick="' + md.id + '">' + fd(md.start, { wd: false }) + '</button></div>' : '') +
              '<div class="pb-inner"><button type="button" class="btn btn-primary btn-block" data-testid="show-departures" data-jump="dates">' + fmt(T('출발일 {n}개 보기', '查看 {n} 個出發日', 'Show {n} departures', '出発日{n}件を見る'), { n: total }) + '</button>' +
              (p.deal ? '<button type="button" class="btn btn-outline btn-block" data-dealsonly>' + T('특가 출발일만 보기', '只看優惠出發日', 'Show deal departures', 'セールの出発日のみ') + '</button>' : '') + '</div></div>' +
            '<div class="add"><button type="button" data-save="' + p.id + '" aria-pressed="' + isSaved(p.id) + '"><span class="' + (isSaved(p.id) ? 'ics-heart' : 'ic-heart') + '" aria-hidden="true"></span> ' + (isSaved(p.id) ? T('찜한 여행', '已收藏', 'Saved', 'お気に入り済み') : T('찜하기', '收藏', 'Save', 'お気に入り')) + '</button></div>' +
          '</div></div>' +
        '<div class="gallery"><button type="button" class="gal-main" data-testid="gallery-main" data-photo="0" aria-label="' + T('사진 크게 보기', '放大照片', 'View photos', '写真を拡大') + '">' + pimg(p, L(p.name)) + '<span class="gal-count only-m">1 / ' + photos.length + '</span></button>' +
          '<div class="gal-thumbs">' + photos.slice(1, 5).map(function (ph, i) { return '<button type="button" data-photo="' + (i + 1) + '" aria-label="' + fmt(T('사진 {n}', '照片 {n}', 'Photo {n}', '写真 {n}'), { n: i + 2 }) + '">' + img(ph, '') + '</button>'; }).join('') +
          '</div><div style="position:relative"><button type="button" class="btn-sm gal-all only-d" data-photo="0" style="position:absolute;right:8px;bottom:8px;margin-top:-52px"><span class="v"><span class="ic-picture" aria-hidden="true"></span>' + fmt(T('사진 {n}장 모두 보기', '查看全部 {n} 張照片', 'All photos ({n})', '写真{n}枚をすべて見る'), { n: photos.length }) + '</span></button></div></div>' +
      '</div>' +
      '<div class="d-body"><div class="d-col">' +
        '<section id="sec-about"><h2 class="h5">' + esc(L(p.name)) + ' — ' + T('여행 소개', '行程介紹', 'About the trip', '旅行について') + '</h2><p class="body">' + esc(L(p.desc)) + '</p></section>' +
        (p.love ? '<section><h2 class="h5">' + T('이 여행을 좋아할 이유', '你會愛上這趟旅程的理由', 'Why you\'ll love this trip', 'この旅のおすすめポイント') + '</h2><ul class="love">' + p.love.map(function (x) { return '<li>' + esc(L(x)) + '</li>'; }).join('') + '</ul></section>' : '') +
        '<div class="fold"><button type="button" aria-expanded="false" aria-controls="fold-rv" data-fold>' + T('여행자 후기 보기', '看看旅客怎麼說', 'What travellers say about us', '旅行者の声') + '<span class="ic-angle-small-down" aria-hidden="true"></span></button><div class="fold-b" id="fold-rv" hidden>' + reviewsHTML(REVIEWS.filter(function (x) { return x.pid === p.id; }).concat(REVIEWS).slice(0, 2)) + '</div></div>' +
        '<section id="sec-itin" style="margin-top:56px"><h2 class="h2">' + T('일정', '行程', 'Itinerary', '日程') + '</h2>' +
          '<div class="season"><span class="ic-info" aria-hidden="true"></span>' + T('출발일에 따라 일정 순서가 조금 달라질 수 있습니다. 출발일을 고르면 해당 시즌 일정이 적용됩니다.', '行程順序可能依出發日略有不同，選擇出發日後套用該季節行程。', 'The order may change slightly by departure date. Choosing a date applies that season\'s itinerary.', '出発日により順序が多少変わる場合があります。出発日を選ぶとそのシーズンの日程が適用されます。') + '</div>' +
          routeMap(p) +
          '<div class="row-between" style="margin-top:16px"><span class="muted" style="font-size:13px">' + fmt(T('{n}일 일정', '{n} 天行程', '{n}-day itinerary', '{n}日間の日程'), { n: itn.length }) + '</span><button type="button" class="btn-sm" data-allday><span class="v">' + T('모두 펼치기', '全部展開', 'Expand all', 'すべて開く') + '</span></button></div>' +
          '<div class="days">' + itn.map(function (dy, i) { return '<div class="day"><button type="button" aria-expanded="false" aria-controls="day-' + i + '"><span class="dn">' + fmt(T('{n}일차', '第 {n} 天', 'Day {n}', '{n}日目'), { n: i + 1 }) + '</span><span class="dt">' + esc(L(dy)) + '</span><span class="ic-angle-small-down" aria-hidden="true"></span></button><div class="db" id="day-' + i + '" hidden>' + dayText(p, i) + '</div></div>'; }).join('') + '</div></section>' +
        '<section><h2 class="h5">' + T('포함 사항', '費用包含', 'What\'s included', '含まれるもの') + '</h2><div class="incl">' +
          inc('ic-bed', T('숙박', '住宿', 'Accommodation', '宿泊'), p.days > 1 ? fmt(T('호텔 {n}박(2인 1실)', '飯店 {n} 晚（兩人一室）', 'Hotel ({n} nights, twin share)', 'ホテル{n}泊（2名1室）'), { n: p.days - 1 }) : T('없음(당일 상품)', '無（一日遊）', 'None (day tour)', 'なし（日帰り）')) +
          inc('ic-mountains', T('활동', '活動', 'Activities', 'アクティビティ'), T('일정에 적힌 가이드 동행 투어·입장료', '行程所列導覽與門票', 'Guided tours and entry fees listed in the itinerary', '日程記載のガイド付きツアー・入場料')) +
          inc('ic-utensils', T('식사', '餐食', 'Meals', '食事'), p.days > 1 ? fmt(T('아침 {n}회, 환영 저녁 1회', '早餐 {n} 次、歡迎晚餐 1 次', '{n} breakfasts, 1 welcome dinner', '朝食{n}回、歓迎ディナー1回'), { n: p.days - 1 }) : T('시식 8곳', '試吃 8 攤', 'Tastings at 8 stalls', '試食8軒')) +
          inc('ic-bus-alt', T('교통', '交通', 'Transport', '交通'), T('기차·고속철도·전용 차량', '火車・高鐵・專車', 'Train, high-speed rail, private vehicle', '鉄道・高速鉄道・専用車')) +
          inc('ic-marker', T('방문지', '造訪地點', 'Places visited', '訪問地'), esc(p.places.map(function (k) { return L(A.PLACES[k]); }).join(' · '))) +
          inc('ic-ticket', T('선택 활동', '自費活動', 'Optional', 'オプション'), T('현지에서 신청하는 추가 체험(별도 요금)', '可於當地加購的體驗（另計）', 'Extra experiences booked locally (extra cost)', '現地で申し込む追加体験（別料金）')) +
        '</div><div class="ins"><span class="ic-shield-check" aria-hidden="true"></span><div><h3>' + T('여행자 보험 안내', '旅遊保險說明', 'Travel insurance', '旅行保険について') + '</h3><p>' + T('모든 여행자는 출발 전 해외여행자 보험에 가입해야 합니다. 예약 후 내 예약 화면에서 보험 정보를 등록할 수 있습니다.', '所有旅客出發前須投保旅遊平安險，預訂後可在「我的訂單」登錄保險資料。', 'All travellers need travel insurance before departure. You can add your policy in My bookings after booking.', 'すべての旅行者は出発前に海外旅行保険への加入が必要です。予約後、予約一覧で保険情報を登録できます。') + '</p></div></div></section>' +
      '</div></div>' +
      '<section class="d-sand" id="sec-know" aria-labelledby="kb-h"><div class="wrap-d"><h2 class="h2" id="kb-h">' + T('예약 전 확인하세요', '預訂前須知', 'Before you book you should know', '予約前にご確認ください') + '</h2><div class="kb acc" style="border-top:0">' +
        [['ic-users', T('이런 분께 맞아요', '適合對象', 'Is this trip right for you?', 'こんな方におすすめ'), T('하루 2~3시간 걷는 일정에 무리가 없는 분, 대중교통 이동을 즐기는 분께 맞습니다.', '適合每天步行 2–3 小時無負擔、喜歡搭乘大眾運輸的旅客。', 'Good for travellers comfortable walking 2–3 hours a day and happy using public transport.', '1日2〜3時間歩くことに抵抗がなく、公共交通での移動を楽しめる方に向いています。')],
         ['ic-info', T('중요 안내', '重要說明', 'Important notes', '重要なお知らせ'), T('최소 출발 인원은 4명입니다. 날씨에 따라 일부 일정이 바뀔 수 있습니다.', '最少成團人數為 4 人，部分行程可能因天候調整。', 'Minimum group size is 4. Some activities may change with the weather.', '最少催行人数は4名です。天候により一部日程が変わる場合があります。')],
         ['ic-passport', T('비자', '簽證', 'Visas', 'ビザ'), T('한국·일본·미국 여권은 90일 이내 무비자 입국이 가능합니다.', '韓國、日本、美國護照 90 天內免簽。', 'Korean, Japanese and US passports can enter visa-free for up to 90 days.', '韓国・日本・米国のパスポートは90日以内ビザ不要です。')],
         ['ic-bed', T('숙소', '住宿', 'Accommodation', '宿泊'), T('3성급 호텔과 지역 민박을 이용합니다.', '入住三星級飯店與在地民宿。', '3-star hotels and local guesthouses.', '3つ星ホテルと地元の民宿を利用します。')],
         ['ic-marker', T('집결지', '集合地點', 'Joining point', '集合場所'), fmt(T('{c} 시내 호텔 로비, 출발일 14:00', '{c}市區飯店大廳，出發日 14:00', 'Hotel lobby in {c}, 2 pm on day 1', '{c}市内ホテルロビー、出発日14:00'), { c: L(p.start) })]].map(function (x, i) {
          return '<div class="acc-it"><button type="button" aria-expanded="false" aria-controls="kb-' + i + '"><span class="l"><span class="' + x[0] + '" aria-hidden="true"></span>' + x[1] + '</span><span class="ic-angle-small-down" aria-hidden="true"></span></button><div class="acc-b" id="kb-' + i + '" hidden>' + x[2] + '</div></div>';
        }).join('') +
        '</div><div class="center-btn"><button type="button" class="btn btn-outline" data-essential>' + T('여행 필수 정보 보기', '查看旅遊必備資訊', 'Read essential trip information', '旅行の必須情報を見る') + '</button></div></div></section>' +
      '<section class="d-sand" id="dates" aria-labelledby="dates-h"><div class="wrap-d"><h2 class="h2" id="dates-h">' + T('출발일·가격', '出發日與價格', 'Dates and prices', '出発日と料金') + '</h2>' +
        '<div class="deposit"><span class="ic-money" aria-hidden="true"></span><span>' + T('출발 56일 이전 예약은 <b>TWD 5,000 예약금</b>으로 자리를 확보할 수 있습니다.', '出發 56 天前預訂，可用 <b>TWD 5,000 訂金</b>保留名額。', 'Lock in your trip with a <b>TWD 5,000 deposit</b> if it departs 56+ days from now.', '出発56日以上前のご予約は <b>TWD 5,000 の予約金</b>で席を確保できます。') + '</span><a class="lnk" href="#/about">' + T('예약 규정', '預訂規定', 'Terms and conditions', '予約規定') + '</a></div>' +
        '<div class="chg-note">' + T('가격은 언제든 바뀔 수 있습니다', '價格可能隨時變動', 'Prices can change anytime', '料金は変更される場合があります') + ' <span class="ic-info" aria-hidden="true"></span></div>' +
        '<div class="dates-panel" id="dates-dyn">' + datesDyn(p) + '</div></div></section>' +
      '<section class="sec wrap-d pad" id="sec-reviews" aria-labelledby="drv-h"><h2 class="h2" id="drv-h">' + T('후기', '評價', 'Reviews', 'レビュー') + '</h2><div style="display:flex;align-items:center;gap:10px;margin-top:8px">' + stars(p.rating) + '<b>' + p.rating.toFixed(1) + '</b> · ' + fmt(T('후기 {n}개', '{n} 則評價', '{n} reviews', 'レビュー {n}件'), { n: p.reviews }) + '</div>' +
        '<div style="margin-top:24px" id="drv-list">' + reviewsHTML(REVIEWS, DS.moreRv ? 5 : 3) + '</div>' + (DS.moreRv ? '' : '<button type="button" class="btn btn-ink" data-morerv>' + T('후기 더 보기', '更多評價', 'Read more reviews', 'レビューをもっと見る') + '</button>') + '</section>' +
      '<div class="wrap">' + couponBand() + '</div>' + helpful();
    var onScroll;
    return {
      title: L(p.name), html: html,
      mount: function (el) {
        commonMount(el);
        // 스크롤 시 하위 탭 고정 바(원본 구성)
        var sn = document.getElementById('subnav');
        sn.innerHTML = '<div class="in"><div class="tabs2">' + [['sec-about', T('여행 소개', '行程介紹', 'About the trip', '旅行について')], ['sec-itin', T('일정', '行程', 'Itinerary', '日程')], ['sec-know', T('예약 전 확인', '預訂前須知', 'Know before you book', '予約前の確認')], ['sec-reviews', T('후기', '評價', 'Reviews', 'レビュー')]].map(function (t) { return '<button type="button" data-jump="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
          '<div class="sp-r"><span>' + T('최저', '最低', 'From', '最安') + ' <b>' + price(p.base) + '</b></span><button type="button" class="btn-sm red" data-jump="dates"><span class="v">' + T('출발일·가격', '出發日與價格', 'Dates and prices', '出発日と料金') + '</span></button></div></div>';
        sn.onclick = function (e) { var j = e.target.closest('[data-jump]'); if (j) jump(j.dataset.jump); };
        var snap = el.querySelector('#snap');
        onScroll = function () {
          var on = snap.getBoundingClientRect().bottom < 64;
          sn.classList.toggle('on', on);
          var cur = null;['sec-about', 'sec-itin', 'sec-know', 'sec-reviews'].forEach(function (id) { var s = document.getElementById(id); if (s && s.getBoundingClientRect().top < 160) cur = id; });
          sn.querySelectorAll('.tabs2 button').forEach(function (b) { b.classList.toggle('on', b.dataset.jump === cur); });
        };
        root.addEventListener('scroll', onScroll, { passive: true });
        function jump(id) { var t = document.getElementById(id); if (!t) return; var y = t.getBoundingClientRect().top + root.scrollY - (matchMedia('(max-width: 767px)').matches ? 108 : 128); root.scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
        function redraw(focusSel) {
          var dyn = el.querySelector('#dates-dyn'); dyn.innerHTML = datesDyn(p);
          syncBar();
          if (focusSel) { var f = dyn.querySelector(focusSel); if (f) f.focus({ preventScroll: true }); }
        }
        function syncBar() {
          var cta = el.querySelector('#sel-cta'), mob = matchMedia('(max-width: 767px)').matches;
          var on = !!(cta && DS.sel && mob);
          if (cta) cta.classList.toggle('fixed-m', on);
          document.body.classList.toggle('has-bar', on);
        }
        el.addEventListener('click', function (e) {
          var j = e.target.closest('[data-jump]'); if (j) { jump(j.dataset.jump); if (j.dataset.jump === 'dates') { var first = el.querySelector('[data-testid=departure-item][data-available=true]'); if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 350); } return; }
          if (e.target.closest('[data-dealsonly]')) { DS.deals = true; redraw(); jump('dates'); return; }
          var pk = e.target.closest('[data-pick]'); if (pk) { DS.sel = pk.dataset.pick; redraw('[data-dep="' + DS.sel + '"]'); jump('dates'); return; }
          var dep = e.target.closest('[data-testid=departure-item]');
          if (dep) { if (dep.getAttribute('aria-disabled') === 'true') return; DS.sel = dep.dataset.dep; redraw('[data-dep="' + DS.sel + '"]'); return; }
          var rm = e.target.closest('[data-room]'); if (rm) { DS.room = rm.dataset.room; redraw('[data-room="' + DS.room + '"]'); return; }
          var bk = e.target.closest('[data-testid=book-departure]'); if (bk && !bk.disabled && DS.sel) { document.body.classList.remove('has-bar'); A.go('#/book/' + DS.sel + (DS.room === 'single' ? '?room=single' : '')); return; }
          var df = e.target.closest('[data-dfilter]');
          if (df && df.dataset.dfilter === 'date') { A.openDatePicker({ anchor: df, tab: 'days', value: DS.from ? { from: DS.from, to: DS.to } : {}, onApply: function (v) { DS.from = v ? v.from : null; DS.to = v ? v.to : null; redraw('[data-dfilter=date]'); } }); return; }
          if (df && df.dataset.dfilter === 'clear') { DS.from = DS.to = null; DS.deals = false; redraw(); return; }
          if (e.target.closest('[data-overview]')) { DS.overview = !DS.overview; el.querySelector('#snap-grid').hidden = !DS.overview; var b = el.querySelector('[data-overview]'); b.setAttribute('aria-expanded', DS.overview); b.querySelector('span').className = DS.overview ? 'ic-angle-small-up' : 'ic-angle-small-down'; return; }
          var ph = e.target.closest('[data-photo]'); if (ph) { lightbox(photos, +ph.dataset.photo, L(p.name)); return; }
          var fo = e.target.closest('[data-fold]'); if (fo) { var o = fo.getAttribute('aria-expanded') !== 'true'; fo.setAttribute('aria-expanded', o); el.querySelector('#fold-rv').hidden = !o; return; }
          var dy = e.target.closest('.day > button, .kb .acc-it > button'); if (dy) { var o2 = dy.getAttribute('aria-expanded') !== 'true'; dy.setAttribute('aria-expanded', o2); document.getElementById(dy.getAttribute('aria-controls')).hidden = !o2; return; }
          if (e.target.closest('[data-allday]')) { el.querySelectorAll('.day > button').forEach(function (b2) { b2.setAttribute('aria-expanded', 'true'); document.getElementById(b2.getAttribute('aria-controls')).hidden = false; }); return; }
          if (e.target.closest('[data-essential]')) { essential(p); return; }
          if (e.target.closest('[data-morerv]')) { DS.moreRv = true; el.querySelector('#drv-list').innerHTML = reviewsHTML(REVIEWS, 5); e.target.closest('[data-morerv]').remove(); }
        });
        el.addEventListener('change', function (e) {
          var df = e.target.closest('[data-dfilter]'); if (!df) return;
          if (df.dataset.dfilter === 'deals') { DS.deals = df.checked; redraw('[data-dfilter=deals]'); }
          if (df.dataset.dfilter === 'sort') { DS.sort = df.value; redraw('#dsort'); }
        });
        el.querySelector('#dates-dyn').addEventListener('keydown', function (e) {
          if (!e.target.matches('[data-testid=departure-item]') || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
          var items = [].slice.call(el.querySelectorAll('[data-testid=departure-item]')), i = items.indexOf(e.target);
          var n = items[i + (e.key === 'ArrowDown' ? 1 : -1)]; if (n) { e.preventDefault(); n.focus(); }
        });
        root.addEventListener('resize', syncBar);
        DS._sync = syncBar;
        syncBar();
      },
      after: function () {
        if (r.q.dep === '1' || r.q.deals === '1') setTimeout(function () { var t = document.getElementById('dates'); if (t) root.scrollTo(0, t.getBoundingClientRect().top + root.scrollY - 120); }, 30);
      },
      unmount: function () { if (onScroll) root.removeEventListener('scroll', onScroll); if (DS._sync) root.removeEventListener('resize', DS._sync); document.body.classList.remove('has-bar'); }
    };
  }
  function sg(k, v) { return '<div><div class="k">' + k + '</div><div class="v">' + esc(v) + '</div></div>'; }
  function inc(ic, h, t) { return '<div><h3><span class="' + ic + '" aria-hidden="true"></span>' + h + '</h3><p>' + t + '</p></div>'; }
  function dayText(p, i) {
    var last = i === p.itinerary.length - 1;
    if (!p.days) return T('저녁 6시 야시장 입구에서 모여 노점 여덟 곳을 돌고 밤 10시에 해산합니다.', '傍晚 6 點於夜市入口集合，走訪八個攤位，晚上 10 點解散。', 'Meet at 6 pm at the market entrance, visit eight stalls and finish around 10 pm.', '18時に夜市入口に集合し、屋台8軒を巡って22時ごろ解散します。');
    if (i === 0) return T('오후 2시 호텔 로비에서 가이드와 만나 일정 안내를 듣고, 저녁에는 함께 식사합니다. 숙박: 호텔', '下午 2 點於飯店大廳與導遊會合說明行程，晚上一同用餐。住宿：飯店', 'Meet your guide at 2 pm in the hotel lobby for a briefing, then dinner together. Stay: hotel', '14時にホテルロビーでガイドと合流し、夜は一緒に夕食。宿泊：ホテル');
    if (last) return T('아침 식사 후 자유롭게 해산합니다. 공항 이동은 별도로 도와드립니다.', '早餐後自由解散，可另外協助前往機場。', 'Trip ends after breakfast. We can help arrange airport transfers.', '朝食後に解散。空港への移動は別途ご案内します。');
    return T('현지 가이드와 이동하며 일정의 주요 장소를 둘러봅니다. 포함 식사: 아침 · 숙박: 호텔', '與在地導遊一同移動，參觀行程重點。含早餐 · 住宿：飯店', 'Travel with your local guide to the day\'s highlights. Included: breakfast · Stay: hotel', '現地ガイドと移動しながら見どころを巡ります。朝食付き・宿泊：ホテル');
  }
  function lightbox(photos, i, name) {
    var m = UI.modal('<div class="modal-h"><h2 id="lb-t"></h2><button type="button" class="icon-btn" data-close aria-label="' + T('닫기', '關閉', 'Close', '閉じる') + '"><span class="ic-cross" aria-hidden="true"></span></button></div><div class="lb-img"><img alt=""><button type="button" class="hero-arrow prev" data-lb="-1" aria-label="' + T('이전 사진', '上一張', 'Previous photo', '前の写真') + '"><span><span class="ic-arrow-left" aria-hidden="true"></span></span></button><button type="button" class="hero-arrow next" data-lb="1" aria-label="' + T('다음 사진', '下一張', 'Next photo', '次の写真') + '"><span><span class="ic-arrow-right" aria-hidden="true"></span></span></button></div>', { cls: 'lightbox', label: name });
    function show() { var im = m.el.querySelector('img'); im.src = 'assets/img/' + photos[i] + '.webp'; im.className = photos[i] === 'trip-t08-nightmarket' ? 'crop-nm' : ''; im.alt = name + ' ' + (i + 1); m.el.querySelector('#lb-t').textContent = name + ' · ' + (i + 1) + ' / ' + photos.length; }
    m.el.addEventListener('click', function (e) { var b = e.target.closest('[data-lb]'); if (b) { i = (i + +b.dataset.lb + photos.length) % photos.length; show(); } });
    m.el.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { i = (i + (e.key === 'ArrowRight' ? 1 : -1) + photos.length) % photos.length; show(); } });
    show();
  }
  function essential(p) {
    UI.modal('<div class="modal-h"><h2>' + T('여행 필수 정보', '旅遊必備資訊', 'Essential trip information', '旅行の必須情報') + '</h2><button type="button" class="icon-btn" data-close aria-label="' + T('닫기', '關閉', 'Close', '閉じる') + '"><span class="ic-cross" aria-hidden="true"></span></button></div><div class="modal-b"><ul class="policy">' +
      [T('여권 유효기간은 입국일 기준 6개월 이상 남아 있어야 합니다.', '護照效期需自入境日起至少 6 個月。', 'Your passport must be valid for at least 6 months from arrival.', 'パスポートの残存期間は入国日から6か月以上必要です。'),
       T('대만 전압은 110V이며 A·B형 플러그를 씁니다.', '台灣電壓 110V，使用 A、B 型插頭。', 'Taiwan uses 110V with type A and B plugs.', '台湾の電圧は110V、A・Bタイプのプラグです。'),
       T('현지 비상 연락처는 예약 확정 메일과 내 예약 화면에 안내됩니다.', '當地緊急聯絡方式會在確認信與「我的訂單」中提供。', 'Local emergency contacts are in your confirmation email and My bookings.', '現地の緊急連絡先は予約確定メールと予約一覧に記載されます。'),
       fmt(T('집결: {c} 시내 호텔 로비, 첫날 14:00', '集合：{c}市區飯店大廳，第一天 14:00', 'Joining point: hotel lobby in {c}, 2 pm on day 1', '集合：{c}市内ホテルロビー、初日14:00'), { c: L(p.start) })].map(function (x) { return '<li><span class="ic-check" aria-hidden="true"></span>' + x + '</li>'; }).join('') +
      '</ul></div><div class="modal-f"><button type="button" class="btn btn-ink" data-close>' + T('확인', '確認', 'OK', 'OK') + '</button></div>', { label: T('여행 필수 정보', '旅遊必備資訊', 'Essential trip information', '旅行の必須情報') });
  }

  // ── 결제 3단계 ─────────────────────────────
  var BK = null;
  var NAT = [['TW', ['대만', '台灣', 'Taiwan', '台湾']], ['KR', ['대한민국', '韓國', 'South Korea', '韓国']], ['JP', ['일본', '日本', 'Japan', '日本']], ['US', ['미국', '美國', 'United States', 'アメリカ']], ['HK', ['홍콩', '香港', 'Hong Kong', '香港']], ['SG', ['싱가포르', '新加坡', 'Singapore', 'シンガポール']], ['OT', ['기타', '其他', 'Other', 'その他']]];
  function bkTotal(x) { var p = x.p, d = x.d, per = Store.depPrice(p, d) + (BK.room === 'single' ? singleSup(p) : 0); return { per: per, total: per * BK.pax }; }
  function payCur() { return BK.method === 'card' ? BK.currency : 'TWD'; }
  function methodName(m) { return { linepay: 'LINE Pay', card: T('해외 발행 카드', '海外發行信用卡', 'Overseas-issued card', '海外発行カード'), domestic: T('대만 국내 카드', '台灣國內卡', 'Taiwan domestic card', '台湾国内カード') }[m] || '—'; }
  function book(r, depId) {
    var x = Store.departure(depId);
    if (!x || !Store.depOpen(x.d) || x.p.status === 'off') {
      return { title: T('예약', '預訂', 'Booking', '予約'), html: '<div class="wrap-d pad" style="padding-top:64px;padding-bottom:64px"><h1 class="h2">' + T('예약할 수 없는 출발일입니다', '此出發日無法預訂', 'This departure can\'t be booked', 'この出発日は予約できません') + '</h1><p style="margin-top:12px">' + T('마감되었거나 지난 출발일입니다. 다른 날짜를 골라 주세요.', '已額滿或已過期，請選擇其他日期。', 'It is full or in the past. Please choose another date.', '満席または過去の日付です。別の日付を選んでください。') + '</p><p style="margin-top:20px"><a class="btn btn-ink" href="#/trip/' + (x ? x.p.id : 'T01') + '">' + T('출발일 다시 고르기', '重新選擇出發日', 'Choose another date', '出発日を選び直す') + '</a></p></div>' };
    }
    if (!BK || BK.depId !== depId) BK = { depId: depId, step: 1, pax: 1, room: r.q.room === 'single' ? 'single' : 'twin', lead: { name: '', email: '', phone: '', nationality: 'TW', passport: '', expiry: '' }, method: null, currency: A.cur(), agreed: false, err: {}, cancelled: false };
    var p = x.p, d = x.d, max = Math.min(Store.seatsLeft(d), p.group[1]);
    if (BK.pax > max) BK.pax = max;
    var tt = bkTotal(x), pc = payCur();
    var stepNames = [T('여행자 정보', '旅客資料', 'Traveller details', '旅行者情報'), T('결제 수단·통화', '付款方式與幣別', 'Payment & currency', '支払い方法・通貨'), T('확인·결제', '確認與付款', 'Review & pay', '確認・決済')];
    function fieldErr(k) { var m = BK.err[k]; return '<div class="err-msg" id="' + k + '-err">' + (m ? '<span class="ic-exclamation" aria-hidden="true"></span>' + esc(m) : '') + '</div>'; }
    function inv(k) { return BK.err[k] ? ' aria-invalid="true" aria-describedby="' + k + '-err"' : ' aria-describedby="' + k + '-err"'; }
    var body;
    if (BK.step === 1) {
      var sup = singleSup(p);
      body = '<h2>' + stepNames[0] + '</h2><p class="sub">' + T('대표 여행자 정보는 여권과 같게 입력하세요. 결제 후 내 예약에서 동행자를 추가할 수 있습니다.', '代表旅客資料請與護照一致，付款後可於「我的訂單」新增同行者。', 'Enter the lead traveller exactly as on the passport. You can add companions in My bookings later.', '代表者の情報はパスポートと同じに入力してください。同行者は予約後に追加できます。') + '</p>' +
        '<h3>' + T('인원', '人數', 'Travellers', '人数') + '</h3><div class="pax-row"><div class="stepper" role="group" aria-label="' + T('인원', '人數', 'Travellers', '人数') + '"><button type="button" data-pax="-1" aria-label="' + T('인원 줄이기', '減少人數', 'Fewer travellers', '人数を減らす') + '"' + (BK.pax <= 1 ? ' disabled' : '') + '><span class="ic-minus" aria-hidden="true"></span></button><output aria-live="polite">' + fmt(T('{n}명', '{n} 人', '{n}', '{n}名'), { n: BK.pax }) + '</output><button type="button" data-pax="1" data-testid="pax-plus" aria-label="' + T('인원 늘리기', '增加人數', 'More travellers', '人数を増やす') + '"' + (BK.pax >= max ? ' disabled' : '') + '><span class="ic-plus" aria-hidden="true"></span></button></div>' +
          '<span class="hint" aria-live="polite">' + (BK.pax >= max ? fmt(T('잔여 {n}석까지 예약할 수 있습니다', '最多可預訂 {n} 位', 'You can book up to {n} spots', '残り{n}席まで予約できます'), { n: max }) : '') + '</span></div>' +
        (sup ? '<h3>' + T('객실', '房型', 'Room', '部屋') + '</h3><div class="rooms2" role="radiogroup" aria-label="' + T('객실', '房型', 'Room', '部屋') + '">' +
          '<button type="button" class="radio-card" role="radio" data-broom="twin" aria-checked="' + (BK.room === 'twin') + '"><span class="rd" aria-hidden="true"></span><span class="t">' + T('트윈', '雙人房', 'Twin share', 'ツイン') + '<small>' + T('2인 1실', '兩人一室', '2 per room', '2名1室') + '</small></span><span class="r">+' + price(0) + '</span></button>' +
          '<button type="button" class="radio-card" role="radio" data-broom="single" aria-checked="' + (BK.room === 'single') + '"><span class="rd" aria-hidden="true"></span><span class="t">' + T('싱글 추가', '單人房加價', 'Single supplement', 'シングル追加') + '<small>' + T('1인 1실', '一人一室', '1 per room', '1名1室') + '</small></span><span class="r">+' + price(sup) + '</span></button></div>' : '') +
        '<h3>' + T('대표 여행자', '代表旅客', 'Lead traveller', '代表者') + '</h3><div class="form2">' +
          '<div class="field full"><label for="lead-name">' + T('여권과 같은 영문 이름', '與護照相同的英文姓名', 'Full name as on passport', 'パスポートと同じローマ字氏名') + '<span class="req">*</span></label><input class="inp" id="lead-name" autocomplete="name" value="' + esc(BK.lead.name) + '" placeholder="LIN MEI-HUA"' + inv('lead-name') + '>' + fieldErr('lead-name') + '</div>' +
          '<div class="field"><label for="lead-email">' + T('이메일', '電子郵件', 'Email', 'メール') + '<span class="req">*</span></label><input class="inp" id="lead-email" type="email" autocomplete="email" value="' + esc(BK.lead.email) + '"' + inv('lead-email') + '>' + fieldErr('lead-email') + '</div>' +
          '<div class="field"><label for="lead-phone">' + T('휴대폰', '手機', 'Mobile', '携帯電話') + '<span class="req">*</span></label><input class="inp" id="lead-phone" type="tel" autocomplete="tel" value="' + esc(BK.lead.phone) + '" placeholder="+886"' + inv('lead-phone') + '>' + fieldErr('lead-phone') + '</div>' +
          '<div class="field"><label for="lead-nat">' + T('국적', '國籍', 'Nationality', '国籍') + '</label><select class="sel" id="lead-nat">' + NAT.map(function (n) { return '<option value="' + n[0] + '"' + (BK.lead.nationality === n[0] ? ' selected' : '') + '>' + esc(L(n[1])) + '</option>'; }).join('') + '</select><div class="err-msg"></div></div>' +
          '<div class="field"><label for="passport-no">' + T('여권번호', '護照號碼', 'Passport number', 'パスポート番号') + '<span class="req">*</span></label><input class="inp" id="passport-no" autocomplete="off" value="' + esc(BK.lead.passport) + '" placeholder="X12345678"' + inv('passport-no') + '>' + fieldErr('passport-no') + '</div>' +
          '<div class="field full"><div class="hint" style="display:flex;gap:6px;align-items:center;margin-top:-4px"><span class="ic-lock" aria-hidden="true"></span>' + T('여권번호는 암호화되어 저장됩니다', '護照號碼將加密儲存', 'Passport numbers are stored encrypted', 'パスポート番号は暗号化して保存されます') + '</div></div>' +
          '<div class="field"><label for="lead-exp">' + T('여권 만료일', '護照效期', 'Passport expiry', 'パスポート有効期限') + ' <span class="muted">(' + T('선택', '選填', 'optional', '任意') + ')</span></label><input class="inp" id="lead-exp" type="date" value="' + esc(BK.lead.expiry) + '"><div class="err-msg"></div></div>' +
        '</div>';
    } else if (BK.step === 2) {
      var methods = [
        ['linepay', 'pay-linepay', '<span class="lg lp" aria-hidden="true">LINE<br>Pay</span>', 'LINE Pay', T('LINE Pay 계정으로 결제 · TWD', '以 LINE Pay 帳戶付款 · TWD', 'Pay with your LINE Pay account · TWD', 'LINE Pay アカウントで決済 · TWD')],
        ['card', 'pay-card', '<span class="lg" aria-hidden="true"><span class="ic-credit-card"></span></span>', T('해외 발행 카드', '海外發行信用卡', 'Overseas-issued card', '海外発行カード'), T('해외에서 발행된 신용·체크카드 · TWD·KRW·USD·JPY 중 선택', '海外發行的信用卡或簽帳卡 · 可選 TWD·KRW·USD·JPY', 'Credit or debit card issued outside Taiwan · TWD, KRW, USD or JPY', '台湾以外で発行されたカード · TWD・KRW・USD・JPY から選択')],
        ['domestic', 'pay-domestic', '<span class="lg" aria-hidden="true"><span class="ic-bank"></span></span>', T('대만 국내 카드', '台灣國內卡', 'Taiwan domestic card', '台湾国内カード'), T('대만에서 발행된 카드 · TWD', '台灣發行的卡片 · TWD', 'Card issued in Taiwan · TWD', '台湾で発行されたカード · TWD')]
      ];
      var curLocked = BK.method !== 'card';
      body = '<h2>' + stepNames[1] + '</h2><p class="sub">' + T('결제 수단을 고르면 결제 통화와 통화별 금액을 확인할 수 있습니다.', '選擇付款方式後，可確認付款幣別與各幣別金額。', 'Choose a method to see the payment currency and the amount in each currency.', '支払い方法を選ぶと、決済通貨と通貨別の金額を確認できます。') + '</p>' +
        '<h3>' + T('결제 수단', '付款方式', 'Payment method', '支払い方法') + '</h3><div class="pay-methods" role="radiogroup" aria-label="' + T('결제 수단', '付款方式', 'Payment method', '支払い方法') + '">' + methods.map(function (m) {
          return '<button type="button" class="pay-m" role="radio" data-method="' + m[0] + '" data-testid="' + m[1] + '" aria-checked="' + (BK.method === m[0]) + '"><span class="rd" aria-hidden="true"></span>' + m[2] + '<span><b>' + m[3] + '</b><small>' + m[4] + '</small></span></button>';
        }).join('') + '</div>' + fieldErr('method') +
        '<h3>' + T('결제 통화', '付款幣別', 'Payment currency', '決済通貨') + '</h3><div class="cur-row"><div class="field"><label class="sr-only" for="pay-currency">' + T('결제 통화', '付款幣別', 'Payment currency', '決済通貨') + '</label><select class="sel" id="pay-currency"' + (curLocked ? ' disabled' : '') + '>' + CURS4.map(function (c) { return '<option value="' + c + '"' + (pc === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
          '<div class="cur-note' + (BK.method === 'card' ? '' : ' off') + '" aria-live="polite"><span class="ic-info" aria-hidden="true"></span><span>' +
            (BK.method === 'linepay' ? T('LINE Pay는 TWD로 결제됩니다', 'LINE Pay 以 TWD 付款', 'LINE Pay is charged in TWD', 'LINE Pay は TWD で決済されます') : BK.method === 'domestic' ? T('대만 국내 카드는 TWD로 결제됩니다', '台灣國內卡以 TWD 付款', 'Taiwan domestic cards are charged in TWD', '台湾国内カードは TWD で決済されます') : BK.method === 'card' ? T('카드에 청구될 통화를 고르세요. 선택한 통화 금액으로 확정됩니다.', '請選擇卡片請款幣別，將以所選幣別金額確定。', 'Choose the currency charged to your card. The amount is fixed in that currency.', 'カードに請求される通貨を選んでください。選んだ通貨の金額で確定します。') : T('먼저 결제 수단을 고르세요', '請先選擇付款方式', 'Choose a payment method first', 'まず支払い方法を選んでください')) + '</span></div></div>' +
        '<table class="amt-table"><caption class="sr-only">' + T('통화별 금액', '各幣別金額', 'Amount by currency', '通貨別の金額') + '</caption><thead><tr><th scope="col">' + T('통화', '幣別', 'Currency', '通貨') + '</th><th scope="col" class="num">' + T('결제 금액', '付款金額', 'Amount', '決済金額') + '</th></tr></thead><tbody>' +
          CURS4.map(function (c) { var on = c === pc && BK.method; return '<tr class="' + (on ? 'on' : '') + '"><td><span class="ck" aria-hidden="true"><span class="ic-check"></span></span>' + c + (on ? '<span class="sr-only"> (' + T('선택됨', '已選擇', 'selected', '選択中') + ')</span>' : '') + '</td><td class="num">' + UI.moneyFromTWD(tt.total, c) + '</td></tr>'; }).join('') +
        '</tbody></table>' +
        '<div class="pay-total"><span>' + T('결제할 금액', '應付金額', 'You pay', 'お支払い金額') + '</span><b data-testid="pay-amount" data-currency="' + pc + '">' + UI.moneyFromTWD(tt.total, pc) + '</b></div>' +
        '<p class="rate-note">' + T('환율(샘플) 1 TWD = 45 KRW · 0.031 USD · 4.8 JPY', '匯率（範例）1 TWD = 45 KRW · 0.031 USD · 4.8 JPY', 'Exchange rate (sample) 1 TWD = 45 KRW · 0.031 USD · 4.8 JPY', '為替レート（サンプル）1 TWD = 45 KRW · 0.031 USD · 4.8 JPY') + '</p>';
    } else {
      body = '<h2>' + stepNames[2] + '</h2><p class="sub">' + T('내용을 확인하고 결제하세요.', '請確認內容後付款。', 'Check the details and pay.', '内容を確認して決済してください。') + '</p>' +
        '<div class="review-box"><dl>' +
          '<dt>' + T('상품', '行程', 'Trip', '商品') + '</dt><dd>' + esc(L(p.name)) + '</dd>' +
          '<dt>' + T('출발·도착', '出發・結束', 'Dates', '日程') + '</dt><dd>' + fd(d.start) + ' – ' + fd(d.end) + '</dd>' +
          '<dt>' + T('인원·객실', '人數・房型', 'Travellers & room', '人数・部屋') + '</dt><dd>' + fmt(T('{n}명', '{n} 人', '{n} traveller(s)', '{n}名'), { n: BK.pax }) + ' · ' + (BK.room === 'single' ? T('싱글 추가', '單人房加價', 'Single supplement', 'シングル追加') : T('트윈', '雙人房', 'Twin share', 'ツイン')) + '</dd>' +
          '<dt>' + T('대표 여행자', '代表旅客', 'Lead traveller', '代表者') + '</dt><dd>' + esc(BK.lead.name) + '<br><span class="muted" style="font-size:13px">' + esc(BK.lead.email) + ' · ' + esc(BK.lead.phone) + '</span></dd>' +
          '<dt>' + T('여권번호', '護照號碼', 'Passport number', 'パスポート番号') + '</dt><dd>' + esc(Store.maskPassport(BK.lead.passport.toUpperCase())) + ' <span class="muted" style="font-size:13px">(' + T('가려서 저장', '遮罩儲存', 'stored masked', '伏せて保存') + ')</span></dd>' +
          '<dt>' + T('결제 수단', '付款方式', 'Payment method', '支払い方法') + '</dt><dd>' + methodName(BK.method) + ' · ' + pc + '</dd>' +
          '<dt>' + T('결제 금액', '付款金額', 'Amount', '決済金額') + '</dt><dd><b class="tnum" style="font-size:18px">' + UI.moneyFromTWD(tt.total, pc) + '</b>' + (pc !== 'TWD' ? ' <span class="muted" style="font-size:13px">(= ' + UI.money(tt.total, 'TWD') + ')</span>' : '') + '</dd>' +
        '</dl></div>' +
        '<div class="agree-row"><label class="cbx-row"><input type="checkbox" class="cbx" id="agree-terms"' + (BK.agreed ? ' checked' : '') + ' aria-describedby="agree-err">' + T('취소·환불 규정에 동의합니다', '我同意取消與退款規定', 'I agree to the cancellation and refund policy', 'キャンセル・返金規定に同意します') + '</label> <button type="button" class="lnk" data-policy>' + T('규정 보기', '查看規定', 'View policy', '規定を見る') + '</button>' + fieldErr('agree') + '</div>' +
        (BK.cancelled ? '<div class="alert err" role="alert"><span class="ic-triangle-warning" aria-hidden="true"></span>' + T('결제가 취소되었습니다. 다시 시도해 주세요', '付款已取消，請再試一次', 'Payment was cancelled. Please try again', '決済がキャンセルされました。もう一度お試しください') + '</div>' : '') +
        '<div class="alert info"><span class="ic-info" aria-hidden="true"></span>' + T('[결제하기]를 누르면 PG 결제창이 열립니다. 이 데모에서는 샘플 승인 화면으로 대신합니다.', '按下「付款」後會開啟 PG 付款視窗，本展示以範例核准畫面代替。', 'Pressing Pay opens the payment gateway window. In this demo a sample approval screen stands in for it.', '［決済する］を押すと決済画面が開きます。このデモではサンプルの承認画面で代用します。') + '</div>';
    }
    var nextLabel = BK.step === 3 ? T('결제하기', '付款', 'Pay now', '決済する') : T('다음', '下一步', 'Next', '次へ');
    var html = '<div class="wrap-d pad book">' +
      '<nav class="crumbs" aria-label="' + T('현재 위치', '目前位置', 'Breadcrumb', '現在地') + '"><a href="#/trip/' + p.id + '"><span class="ic-arrow-left" aria-hidden="true" style="margin-right:6px"></span>' + esc(L(p.name)) + '</a></nav>' +
      '<h1 class="h2" style="margin-top:8px">' + T('예약하기', '預訂', 'Book your trip', '予約') + '</h1>' +
      '<div class="steps" role="list">' + stepNames.map(function (s, i) { var n = i + 1, cls = n === BK.step ? 'st-cur' : n < BK.step ? 'st-done' : ''; return '<button type="button" role="listitem" class="' + cls + '" data-goto="' + n + '"' + (n < BK.step ? '' : ' disabled') + (n === BK.step ? ' aria-current="step"' : '') + '><span class="n">' + (n < BK.step ? '<span class="ic-check" aria-hidden="true"></span>' : n) + '</span>' + s + '</button>'; }).join('') + '</div>' +
      '<details class="bsum-m"><summary>' + esc(L(p.name)) + ' · ' + fd(d.start, { wd: false }) + '<span class="tnum">' + UI.moneyFromTWD(tt.total, pc) + '</span></summary><div class="in"><dl>' + sumRows(p, d, tt, pc) + '</dl></div></details>' +
      '<div class="book-grid"><div class="book-main"><section data-testid="book-step" data-step="' + BK.step + '" aria-labelledby="bk-h" tabindex="-1" id="bk-sec"><span class="sr-only" id="bk-h">' + fmt(T('{n}단계: {s}', '步驟 {n}：{s}', 'Step {n}: {s}', 'ステップ{n}：{s}'), { n: BK.step, s: stepNames[BK.step - 1] }) + '</span>' + body + '</section>' +
        '<div class="book-actions"><div class="tot">' + T('결제 금액', '付款金額', 'Total', 'お支払い') + '<b>' + UI.moneyFromTWD(tt.total, pc) + '</b></div>' + (BK.step > 1 ? '<button type="button" class="btn btn-outline back" data-goto="' + (BK.step - 1) + '">' + T('이전', '上一步', 'Back', '戻る') + '</button>' : '') + '<span class="sp"></span>' +
          (BK.step === 3 ? '<button type="button" class="btn btn-primary" data-testid="pay-submit" data-next>' + nextLabel + '</button>' : '<button type="button" class="btn btn-ink" data-testid="step-next" data-next' + (BK.step === 2 && !BK.method ? ' aria-disabled="true"' : '') + '>' + nextLabel + '<span class="ic-arrow-right" aria-hidden="true"></span></button>') + '</div></div>' +
      '<aside class="bsum" aria-label="' + T('예약 요약', '預訂摘要', 'Booking summary', '予約内容') + '"><div class="ph">' + pimg(p, '') + '</div><div class="in"><h3>' + esc(L(p.name)) + '</h3><dl>' + sumRows(p, d, tt, pc) + '</dl>' +
        '<div class="total"><div class="r"><span>' + T('합계', '合計', 'Total', '合計') + '</span><b>' + UI.money(tt.total, 'TWD') + '</b></div>' + (pc !== 'TWD' ? '<div class="alt">= ' + UI.moneyFromTWD(tt.total, pc) + ' (' + T('결제 통화', '付款幣別', 'payment currency', '決済通貨') + ')</div>' : '') + '</div></div></aside></div></div>';
    return {
      title: T('예약하기', '預訂', 'Book your trip', '予約'), html: html,
      mount: function (el) {
        document.body.classList.add('has-bar');
        function rerender(focus) { A.render({ keepScroll: true }); var s = document.getElementById('bk-sec'); if (focus === 'top') { root.scrollTo(0, 0); if (s) s.focus({ preventScroll: true }); } else if (focus) { var f = document.querySelector(focus); if (f) f.focus(); } }
        function readLead() {
          var g = function (id) { var e2 = el.querySelector('#' + id); return e2 ? e2.value.trim() : ''; };
          BK.lead = { name: g('lead-name'), email: g('lead-email'), phone: g('lead-phone'), nationality: g('lead-nat') || 'TW', passport: g('passport-no'), expiry: g('lead-exp') };
        }
        function validate1() {
          var e2 = {};
          if (!/^[A-Za-z][A-Za-z .,'-]*$/.test(BK.lead.name) || BK.lead.name.length < 2) e2['lead-name'] = BK.lead.name ? T('여권과 같은 영문으로 입력하세요', '請輸入與護照相同的英文', 'Use Latin letters as on your passport', 'パスポートと同じローマ字で入力してください') : T('이름을 입력하세요', '請輸入姓名', 'Enter the full name', '氏名を入力してください');
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(BK.lead.email)) e2['lead-email'] = T('이메일 형식을 확인하세요', '請確認電子郵件格式', 'Check the email address', 'メールアドレスを確認してください');
          if (BK.lead.phone.replace(/[^0-9]/g, '').length < 7) e2['lead-phone'] = T('휴대폰 번호를 입력하세요', '請輸入手機號碼', 'Enter a mobile number', '携帯電話番号を入力してください');
          if (!/^[A-Za-z]{1,2}[0-9]{7,8}$/.test(BK.lead.passport)) e2['passport-no'] = T('여권번호 형식: 영문 1~2자 + 숫자 7~8자', '護照號碼格式：英文 1–2 碼 + 數字 7–8 碼', 'Format: 1–2 letters + 7–8 digits', '形式：英字1〜2文字 + 数字7〜8桁');
          BK.err = e2; return !Object.keys(e2).length;
        }
        el.addEventListener('click', function (e) {
          var pb = e.target.closest('[data-pax]'); if (pb && !pb.disabled) { readLead(); BK.pax = Math.max(1, Math.min(max, BK.pax + +pb.dataset.pax)); rerender('[data-pax="' + pb.dataset.pax + '"]'); var still = document.querySelector('[data-pax="' + pb.dataset.pax + '"]'); if (still && still.disabled) { var o = document.querySelector('[data-pax="' + (-pb.dataset.pax) + '"]'); if (o) o.focus(); } return; }
          var br = e.target.closest('[data-broom]'); if (br) { readLead(); BK.room = br.dataset.broom; rerender('[data-broom="' + BK.room + '"]'); return; }
          var pm = e.target.closest('[data-method]'); if (pm) { BK.method = pm.dataset.method; delete BK.err.method; rerender('[data-method="' + BK.method + '"]'); return; }
          var g = e.target.closest('[data-goto]'); if (g && !g.disabled) { if (BK.step === 1) readLead(); BK.step = +g.dataset.goto; BK.err = {}; rerender('top'); return; }
          if (e.target.closest('[data-policy]')) { policyModal(); return; }
          if (e.target.closest('[data-next]')) {
            if (BK.step === 1) { readLead(); if (!validate1()) { rerender('[aria-invalid=true]'); return; } BK.step = 2; BK.err = {}; rerender('top'); return; }
            if (BK.step === 2) { if (!BK.method) { BK.err.method = T('결제 수단을 선택하세요', '請選擇付款方式', 'Choose a payment method', '支払い方法を選んでください'); rerender('[data-testid=pay-linepay]'); return; } BK.step = 3; BK.err = {}; BK.cancelled = false; rerender('top'); return; }
            if (BK.step === 3) {
              BK.agreed = el.querySelector('#agree-terms').checked;
              if (!BK.agreed) { BK.err.agree = T('취소·환불 규정에 동의해야 결제할 수 있습니다', '需同意取消與退款規定才能付款', 'Please agree to the policy to continue', '規定への同意が必要です'); rerender('#agree-terms'); return; }
              pgApprove(x, tt, pc);
            }
          }
        });
        el.addEventListener('change', function (e) {
          if (e.target.id === 'pay-currency') { BK.currency = e.target.value; rerender('#pay-currency'); }
          if (e.target.id === 'agree-terms') { BK.agreed = e.target.checked; if (BK.agreed && BK.err.agree) { delete BK.err.agree; var m = el.querySelector('#agree-err'); if (m) m.innerHTML = ''; } }
        });
      },
      unmount: function () { document.body.classList.remove('has-bar'); }
    };
  }
  var CURS4 = ['TWD', 'KRW', 'USD', 'JPY'];
  function sumRows(p, d, tt, pc) {
    return '<dt>' + T('출발', '出發', 'Start', '出発') + '</dt><dd>' + fd(d.start) + '</dd><dt>' + T('도착', '結束', 'Finish', '解散') + '</dt><dd>' + fd(d.end) + '</dd>' +
      '<dt>' + T('인원', '人數', 'Travellers', '人数') + '</dt><dd>' + fmt(T('{n}명', '{n} 人', '{n}', '{n}名'), { n: BK.pax }) + '</dd><dt>' + T('객실', '房型', 'Room', '部屋') + '</dt><dd>' + (BK.room === 'single' ? T('싱글 추가', '單人房加價', 'Single', 'シングル') : T('트윈', '雙人房', 'Twin', 'ツイン')) + '</dd>' +
      '<dt>' + T('1인 금액', '每人金額', 'Per person', '1名あたり') + '</dt><dd>' + UI.money(tt.per, 'TWD') + '</dd>' + (BK.method ? '<dt>' + T('결제', '付款', 'Payment', '決済') + '</dt><dd>' + methodName(BK.method) + ' · ' + pc + '</dd>' : '');
  }
  function policyModal() {
    UI.modal('<div class="modal-h"><h2>' + T('취소·환불 규정', '取消與退款規定', 'Cancellation and refund policy', 'キャンセル・返金規定') + '</h2><button type="button" class="icon-btn" data-close aria-label="' + T('닫기', '關閉', 'Close', '閉じる') + '"><span class="ic-cross" aria-hidden="true"></span></button></div><div class="modal-b">' + policyList() + '</div><div class="modal-f"><button type="button" class="btn btn-ink" data-close>' + T('확인', '確認', 'OK', 'OK') + '</button></div>', { label: T('취소·환불 규정', '取消與退款規定', 'Cancellation and refund policy', 'キャンセル・返金規定') });
  }
  function policyList() {
    return '<ul class="policy">' + [T('출발 30일 전까지 취소: 전액 환불', '出發前 30 天以上取消：全額退款', 'Cancel 30+ days before: full refund', '出発30日前まで：全額返金'), T('출발 29~15일 전 취소: 50% 환불', '出發前 29–15 天取消：退款 50%', 'Cancel 29–15 days before: 50% refund', '出発29〜15日前：50%返金'), T('출발 14일 이내 취소: 환불 불가', '出發前 14 天內取消：不予退款', 'Cancel within 14 days: no refund', '出発14日以内：返金不可'), T('일부 인원 취소는 부분 환불로 처리하며, 결제한 수단·통화로 돌려드립니다', '部分人數取消以部分退款處理，退回原付款方式與幣別', 'Partial cancellations are partial refunds to the original method and currency', '一部人数のキャンセルは一部返金として、元の方法・通貨で返金します')].map(function (x) { return '<li><span class="ic-check" aria-hidden="true"></span>' + x + '</li>'; }).join('') + '</ul>';
  }
  function pgApprove(x, tt, pc) {
    var m = UI.modal('<div class="pg-mark"><span class="ic-lock" aria-hidden="true"></span>' + T('실제 PG 결제창 자리(샘플)', '實際 PG 付款視窗位置（範例）', 'Placeholder for the real payment gateway (sample)', '実際の決済画面の位置（サンプル）') + '</div>' +
      '<div class="modal-h"><h2>' + T('결제 승인', '付款核准', 'Approve payment', '決済の承認') + '</h2></div><div class="modal-b"><dl>' +
        '<dt>' + T('가맹점', '商店', 'Merchant', '加盟店') + '</dt><dd>Tidewind Travel</dd><dt>' + T('상품', '商品', 'Item', '商品') + '</dt><dd>' + esc(L(x.p.name)) + '</dd>' +
        '<dt>' + T('결제 수단', '付款方式', 'Method', '支払い方法') + '</dt><dd>' + methodName(BK.method) + '</dd></dl>' +
        '<div class="amt"><span class="muted" style="font-size:13px">' + T('승인 금액', '核准金額', 'Amount', '承認金額') + '</span><b>' + UI.moneyFromTWD(tt.total, pc) + '</b></div></div>' +
      '<div class="modal-f"><button type="button" class="btn btn-outline" data-pg="cancel">' + T('취소', '取消', 'Cancel', 'キャンセル') + '</button><button type="button" class="btn btn-primary" data-pg="ok" data-testid="pay-approve">' + T('승인', '核准', 'Approve', '承認') + '</button></div>',
      { cls: 'pg', label: T('결제 승인', '付款核准', 'Approve payment', '決済の承認'), focus: '[data-pg=ok]', dismiss: false, onClose: function (v) { if (v !== 'ok') { BK.cancelled = true; A.render({ keepScroll: true }); var a = document.querySelector('.alert.err'); if (a) a.scrollIntoView({ block: 'center' }); var ps = document.querySelector('[data-testid=pay-submit]'); if (ps) ps.focus({ preventScroll: true }); } } });
    m.el.querySelector('[data-pg=cancel]').onclick = function () { m.close('cancel'); };
    m.el.querySelector('[data-pg=ok]').onclick = function () {
      var b = Store.createBooking({ depId: BK.depId, pax: BK.pax, room: BK.room, lead: BK.lead, method: BK.method, currency: payCur(), lang: A.lang() });
      BK = null;
      m.scrim.remove();
      document.body.classList.remove('has-bar');
      A.go('#/done/' + b.ref);
    };
  }

  // ── 완료·내 예약 ─────────────────────────────
  function statusChip(b) {
    if (b.status === 'paid') return '<span class="chip chip-ok st-chip"><span class="ic-check-circle" aria-hidden="true"></span>' + T('결제 완료', '已付款', 'Paid', '決済完了') + '</span>';
    if (b.status === 'partial_refund') return '<span class="chip chip-warn st-chip"><span class="ic-undo" aria-hidden="true"></span>' + T('부분 환불', '部分退款', 'Partly refunded', '一部返金') + '</span>';
    return '<span class="chip chip-mute st-chip"><span class="ic-cross-small" aria-hidden="true"></span>' + T('취소', '已取消', 'Cancelled', 'キャンセル') + '</span>';
  }
  function done(r, ref) {
    var b = Store.booking(ref);
    if (!b) return null;
    var x = Store.departure(b.depId), p = x.p, d = x.d;
    var html = '<div class="wrap-d pad"><section class="done" data-testid="booking-complete" aria-labelledby="done-h"><span class="okc" aria-hidden="true"><span class="ic-check"></span></span>' +
      '<h1 id="done-h">' + T('예약이 완료되었습니다', '預訂完成', 'Your booking is confirmed', '予約が完了しました') + '</h1>' +
      '<div class="ref">' + T('예약번호', '訂單編號', 'Booking number', '予約番号') + ' <b data-testid="booking-ref">' + b.ref + '</b></div>' +
      '<div class="card"><div class="ph">' + pimg(p, '') + '</div><div class="in"><h2 class="h5" style="line-height:26px">' + esc(L(p.name)) + '</h2><dl>' +
        '<dt>' + T('일정', '日程', 'Dates', '日程') + '</dt><dd>' + fd(d.start) + ' – ' + fd(d.end) + '</dd>' +
        '<dt>' + T('인원', '人數', 'Travellers', '人数') + '</dt><dd>' + fmt(T('{n}명', '{n} 人', '{n}', '{n}名'), { n: b.pax }) + ' · ' + (b.room === 'single' ? T('싱글 추가', '單人房加價', 'Single', 'シングル') : T('트윈', '雙人房', 'Twin', 'ツイン')) + '</dd>' +
        '<dt>' + T('결제', '付款', 'Paid', '決済') + '</dt><dd><b data-testid="paid-amount" data-currency="' + b.currency + '" data-method="' + b.method + '">' + methodName(b.method) + ' · ' + UI.money(b.paid, b.currency) + '</b></dd>' +
        '<dt>' + T('여권번호', '護照號碼', 'Passport', 'パスポート') + '</dt><dd>' + esc(b.lead.passport) + '</dd></dl></div></div>' +
      '<p style="margin-top:16px;font-size:15px" class="muted">' + fmt(T('{e} 으로 확인 메일을 보냈습니다(샘플).', '確認信已寄至 {e}（範例）。', 'We\'ve emailed a confirmation to {e} (sample).', '{e} に確認メールを送りました（サンプル）。'), { e: esc(b.lead.email) }) + '</p>' +
      '<div class="acts"><a class="btn btn-ink" href="#/bookings" data-testid="go-my-bookings">' + T('내 예약 보기', '查看我的訂單', 'View my bookings', '予約一覧を見る') + '</a><a class="btn btn-outline" href="#/">' + T('홈으로', '回首頁', 'Back to home', 'ホームへ') + '</a></div></section></div>';
    return { title: T('예약 완료', '預訂完成', 'Booking confirmed', '予約完了'), html: html, after: function () { var h = document.getElementById('done-h'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); h.removeAttribute('tabindex'); } } };
  }
  var openMb = {};
  function bookings() {
    var mine = S().bookings.filter(function (b) { return b.mine; }).sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; });
    var html = '<div class="wrap-d pad"><nav class="crumbs" aria-label="' + T('현재 위치', '目前位置', 'Breadcrumb', '現在地') + '"><a href="#/">' + T('홈', '首頁', 'Home', 'ホーム') + '</a><span class="sep ic-angle-small-right" aria-hidden="true"></span><span class="cur" aria-current="page">' + T('내 예약', '我的訂單', 'My bookings', '予約一覧') + '</span></nav>' +
      '<h1 class="h1-page" style="margin-top:8px">' + T('내 예약', '我的訂單', 'My bookings', '予約一覧') + '</h1><p style="margin-top:8px;font-size:15px">Lin Mei-Hua · <span class="muted">' + T('샘플 고객(로그인 상태)', '範例顧客（已登入）', 'Sample customer (signed in)', 'サンプル顧客（ログイン中）') + '</span></p>' +
      (mine.length ? '<div class="mb-list" data-testid="my-bookings">' + mine.map(function (b) {
        var x = Store.departure(b.depId); if (!x) return '';
        var p = x.p, d = x.d, open = !!openMb[b.ref], rf = Store.refunded(b);
        return '<article class="mb" data-testid="my-booking-item" data-status="' + b.status + '" data-ref="' + b.ref + '"><div class="mb-row"><div class="ph">' + pimg(p, '') + '</div><div class="in">' + statusChip(b) + (b.sample ? '' : '<span class="badge-new">' + T('새 예약', '新訂單', 'New', '新規') + '</span>') +
          '<h2 style="margin-top:10px">' + esc(L(p.name)) + '</h2><div class="meta"><span><span class="ic-calendar" aria-hidden="true"></span> ' + fd(d.start, { wd: false }) + ' – ' + fd(d.end, { wd: false }) + '</span><span><span class="ic-users" aria-hidden="true"></span> ' + fmt(T('{n}명', '{n} 人', '{n}', '{n}名'), { n: b.pax }) + '</span></div><div class="ref">' + T('예약번호', '訂單編號', 'Booking number', '予約番号') + ' ' + b.ref + '</div></div>' +
          '<div class="side"><div><b>' + UI.money(b.paid, b.currency) + '</b><small>' + methodName(b.method) + '</small>' + (rf ? '<small style="color:var(--c-warn)">' + T('환불', '退款', 'Refunded', '返金') + ' ' + UI.money(rf, 'TWD') + '</small>' : '') + '</div>' +
          '<button type="button" class="btn-sm" data-mb="' + b.ref + '" aria-expanded="' + open + '" aria-controls="mbd-' + b.ref + '"><span class="v">' + (open ? T('접기', '收合', 'Hide details', '閉じる') : T('상세 보기', '查看詳情', 'View details', '詳細を見る')) + '</span></button></div></div>' +
          '<div class="mb-det" id="mbd-' + b.ref + '"' + (open ? '' : ' hidden') + '><div><h3>' + T('일정', '日程', 'Itinerary', '日程') + '</h3><p>' + fd(d.start) + ' ' + esc(L(p.start)) + '<br>→ ' + fd(d.end) + ' ' + esc(L(p.end)) + '</p></div>' +
            '<div><h3>' + T('결제', '付款', 'Payment', '決済') + '</h3><p>' + methodName(b.method) + '<br>' + UI.money(b.paid, b.currency) + (b.currency !== 'TWD' ? ' (= ' + UI.money(b.amount, 'TWD') + ')' : '') + '</p>' + (b.refunds.length ? '<ul>' + b.refunds.map(function (x2) { return '<li>' + T('환불', '退款', 'Refund', '返金') + ' ' + UI.money(x2.amount, 'TWD') + ' · ' + fd(x2.at.slice(0, 10), { wd: false }) + '</li>'; }).join('') + '</ul>' : '') + '</div>' +
            '<div><h3>' + T('대표 여행자', '代表旅客', 'Lead traveller', '代表者') + '</h3><p>' + esc(b.lead.name) + '<br>' + T('여권번호', '護照號碼', 'Passport', 'パスポート') + ' ' + esc(b.lead.passport) + '</p></div></div></article>';
      }).join('') + '</div>' : '<div class="empty" data-testid="my-bookings"><h3>' + T('예약 내역이 없습니다', '尚無訂單', 'No bookings yet', '予約はまだありません') + '</h3><div class="acts"><a class="btn btn-ink" href="#/search?region=all">' + T('여행 찾아보기', '尋找行程', 'Find a trip', '旅行を探す') + '</a></div></div>') +
      '</div>' + helpful();
    return {
      title: T('내 예약', '我的訂單', 'My bookings', '予約一覧'), html: html,
      mount: function (el) {
        commonMount(el);
        el.addEventListener('click', function (e) {
          var t = e.target.closest('[data-mb]'); if (!t) return;
          var ref = t.dataset.mb; openMb[ref] = !openMb[ref];
          t.setAttribute('aria-expanded', openMb[ref]); t.querySelector('.v').textContent = openMb[ref] ? T('접기', '收合', 'Hide details', '閉じる') : T('상세 보기', '查看詳情', 'View details', '詳細を見る');
          document.getElementById('mbd-' + ref).hidden = !openMb[ref];
        });
      }
    };
  }
  function about() {
    var html = '<div class="wrap-d pad about"><nav class="crumbs" aria-label="' + T('현재 위치', '目前位置', 'Breadcrumb', '現在地') + '"><a href="#/">' + T('홈', '首頁', 'Home', 'ホーム') + '</a><span class="sep ic-angle-small-right" aria-hidden="true"></span><span class="cur" aria-current="page">' + T('회사 소개', '關於我們', 'About us', '会社案内') + '</span></nav>' +
      '<h1 class="h1-page" style="margin-top:8px">' + T('회사 소개', '關於我們', 'About us', '会社案内') + '</h1>' +
      '<p>' + T('Tidewind Travel(潮風旅行社)은 대만 현지 소그룹 투어를 해외 여행자에게 소개하는 여행사입니다(시연용 가상 회사). 상품 등록부터 예약·결제·환불·정산까지 한 관리자 화면에서 운영합니다.', 'Tidewind Travel（潮風旅行社）向海外旅客介紹台灣在地小團行程（展示用虛構公司），從上架到預訂、付款、退款、結算皆在同一後台管理。', 'Tidewind Travel (潮風旅行社) offers small group tours in Taiwan to overseas travellers (a fictional company for this demo). Everything from listing trips to bookings, payments, refunds and settlement runs in one admin.', 'Tidewind Travel（潮風旅行社）は台湾現地の少人数ツアーを海外の旅行者に届ける旅行会社です（デモ用の架空の会社）。商品登録から予約・決済・返金・精算まで一つの管理画面で運営します。') + '</p>' +
      '<h2 class="h2">' + T('사업자 정보', '公司資訊', 'Company details', '事業者情報') + '</h2><div class="biz"><dl>' +
        '<dt>' + T('상호', '公司名稱', 'Name', '商号') + '</dt><dd>Tidewind Travel · 潮風旅行社 (' + T('가상', '虛構', 'fictional', '架空') + ')</dd>' +
        '<dt>' + T('등록번호', '統一編號', 'Registration', '登録番号') + '</dt><dd>00000000 (' + T('샘플', '範例', 'sample', 'サンプル') + ')</dd>' +
        '<dt>' + T('소재지', '地址', 'Address', '所在地') + '</dt><dd>' + T('대만 타이베이시(샘플 주소)', '台灣台北市（範例地址）', 'Taipei, Taiwan (sample address)', '台湾台北市（サンプル住所）') + '</dd>' +
        '<dt>' + T('상담 시간', '服務時間', 'Support hours', '相談時間') + '</dt><dd>09:00–21:00 (GMT+8)</dd></dl></div>' +
      '<h2 class="h2">' + T('결제·환불 규정 요약', '付款與退款規定摘要', 'Payment and refund policy', '決済・返金規定の概要') + '</h2>' + policyList() +
      '<h2 class="h2">' + T('개인정보 보호', '個人資料保護', 'Privacy', '個人情報の保護') + '</h2><p>' + T('여권번호 등 개인정보는 암호화해 저장하고, 화면에는 일부를 가려서 보여 줍니다. 직원의 전체 보기는 권한이 있는 경우에만 가능하며 접근 기록을 남깁니다.', '護照號碼等個人資料加密儲存，畫面僅顯示遮罩後內容。員工僅在具權限時可查看完整資料，並留存存取紀錄。', 'Personal data such as passport numbers is encrypted and shown masked. Staff can see full details only with permission, and access is logged.', 'パスポート番号などの個人情報は暗号化して保存し、画面では一部を伏せて表示します。担当者の全体表示は権限がある場合のみで、アクセス記録を残します。') + '</p>' +
      '<h2 class="h2">' + T('여행 이야기', '旅行故事', 'Travel stories', '旅のストーリー') + '</h2></div>' + storiesSec('') + helpful();
    return { title: T('회사 소개', '關於我們', 'About us', '会社案内'), html: html, mount: commonMount };
  }

  root.Pages = { home: home, list: list, detail: detail, book: book, done: done, bookings: bookings, about: about };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', A.boot); else A.boot();
})(window);
