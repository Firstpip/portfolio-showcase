/* 라우터와 공통 동작 — 해시 경로를 화면 함수에 연결하고, 모든 버튼 동작은 data-action 위임으로 처리한다. */
(function () {
  'use strict';
  var CNC = window.CNC, S = window.CNC_STORE;

  function parse() {
    var h = location.hash.replace(/^#/, '') || '/';
    if (h.charAt(0) !== '/') h = lastRouteHash || '/'; else lastRouteHash = h;
    var qi = h.indexOf('?'); var path = qi >= 0 ? h.slice(0, qi) : h; var qs = qi >= 0 ? h.slice(qi + 1) : '';
    var query = {};
    qs.split('&').forEach(function (kv) { if (!kv) return; var i = kv.indexOf('='); var k = decodeURIComponent(i >= 0 ? kv.slice(0, i) : kv); var v = i >= 0 ? decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' ')) : ''; if (query[k] !== undefined) query[k] = [].concat(query[k], v); else query[k] = v; });
    if (path.length > 1) path = path.replace(/\/$/, '');
    return { path: path, query: query, parts: path.split('/').filter(Boolean), hash: '#' + h };
  }
  var lastRouteHash = '/';
  CNC.parse = parse;
  CNC.qs = function (q) {
    var out = [];
    Object.keys(q).forEach(function (k) { [].concat(q[k]).forEach(function (v) { if (v !== '' && v != null) out.push(encodeURIComponent(k) + '=' + encodeURIComponent(v)); }); });
    return out.length ? '?' + out.join('&') : '';
  };

  function D_deal(c) { return window.CNC_DATA.deals.some(function (d) { return d.cat === c; }); }
  function D_brand(b) { return window.CNC_DATA.brands.some(function (x) { return x.slug === b; }); }
  // 경로 → 화면 이름
  function resolve(r) {
    var p = r.parts;
    if (!p.length) return ['home'];
    var a = p[0];
    var table = {
      category: p.length === 2 && CNC.catOf(p[1]) ? ['category', p[1]] : null,
      categories: p.length === 1 ? ['categories'] : null,
      search: p.length === 1 ? ['search'] : null,
      product: p.length === 2 && S.product(p[1]) ? ['product', p[1]] : null,
      compare: p.length === 1 ? ['compare'] : null,
      cart: p.length === 1 ? ['cart'] : null,
      checkout: p.length === 1 ? ['checkout'] : null,
      'order-complete': p.length === 2 ? ['orderComplete', p[1]] : null,
      login: p.length === 1 ? ['login'] : null,
      signup: p.length === 1 ? ['signup'] : p[1] === 'done' && p.length === 2 ? ['signupDone'] : null,
      deals: p.length === 1 ? ['deals'] : p.length === 2 && D_deal(p[1]) ? ['dealsCat', p[1]] : null,
      brand: p.length === 2 && D_brand(p[1]) ? ['brand', p[1]] : null,
      event: p.length === 2 ? ['event', p[1]] : null,
      'pc-builder': p.length === 1 ? ['builder'] : null
    };
    if (table[a] !== undefined) return table[a] || ['notFound'];
    if (a === 'mypage') {
      if (p.length === 1) return ['mypage'];
      if (p[1] === 'orders' && p.length === 3) return ['orderDetail', p[2]];
      if (p[1] === 'claim' && p.length === 3) return ['claim', p[2]];
      if (p[1] === 'claim-done' && p.length === 3) return ['claimDone', p[2]];
      if (p.length === 2 && ['claims', 'quotes', 'reviews', 'wish', 'address', 'profile'].indexOf(p[1]) >= 0) return ['my_' + p[1]];
      return ['notFound'];
    }
    if (a === 'service') {
      if (p[1] === 'visit' && p.length === 2) return ['visit'];
      if (p[1] === 'visit' && p[2] === 'done' && p.length === 4) return ['visitDone', p[3]];
      if (p[1] === 'as' && p.length === 2) return ['as'];
      return ['notFound'];
    }
    if (a === 'cs') {
      if (p.length === 1) return ['cs'];
      if (p[1] === 'notice' && p.length === 2) return ['notice'];
      if (p[1] === 'notice' && p.length === 3) return ['noticeDetail', p[2]];
      if (p.length === 2 && ['reviews', 'qna', 'faq'].indexOf(p[1]) >= 0) return ['cs_' + p[1]];
      return ['notFound'];
    }
    return ['notFound'];
  }

  var current = null;
  var lastPath = null;

  function render(opts) {
    opts = opts || {};
    var r = parse(); var name = resolve(r);
    var fn = CNC.pages[name[0]] || CNC.pages.notFound;
    var focusKey = opts.keepFocus && document.activeElement ? (document.activeElement.id || document.activeElement.getAttribute('data-fk')) : null;
    var y = window.scrollY;
    var res = fn(r, name[1]) || {};
    if (res.redirect) { location.replace(res.redirect); return; }
    current = { r: r, name: name, res: res };
    document.title = (res.title ? res.title + ' | ' : '') + '코어앤칩';
    document.body.className = (res.body || '') + ' has-tabbar';
    document.getElementById('app').innerHTML = CNC.header(r) +
      '<main id="main" tabindex="-1">' + res.html + '</main>' + CNC.footer() + CNC.tabbar(r) + (window.innerWidth >= 1200 ? CNC.quick() : '') +
      (CNC.view.drawer ? CNC.drawer() : '');
    if (res.after) res.after(document.getElementById('main'));
    var samePage = lastPath === r.path;
    lastPath = r.path;
    if (opts.keepScroll || (samePage && !opts.top)) window.scrollTo(0, y);
    else {
      window.scrollTo(0, 0);
      if (opts.fromNav) { var h1 = document.querySelector('main h1'); if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); } }
    }
    if (r.query.tab && !samePage) { var t = document.getElementById(r.query.tab); if (t) t.scrollIntoView(); }
    if (focusKey) { var el = document.getElementById(focusKey) || document.querySelector('[data-fk="' + focusKey + '"]'); if (el) el.focus({ preventScroll: true }); }
    updateFixed();
  }
  CNC.render = render;
  CNC.refresh = function () { render({ keepScroll: true, keepFocus: true }); };
  CNC.go = function (hash) { if (location.hash === hash) render({ top: true }); else location.hash = hash; };

  // 본문 바로가기: 주소의 현재 경로는 그대로 두고, 머리띠(헤더·주 메뉴·프로모 띠)를 지나 본문 위쪽으로 스크롤한 뒤 본문에 포커스를 준다.
  function skipToMain() {
    var m = document.getElementById('main'); if (!m) return;
    window.scrollTo({ top: Math.max(0, m.getBoundingClientRect().top + window.pageYOffset), left: 0, behavior: 'instant' });
    m.focus({ preventScroll: true });
    updateFixed();
  }
  CNC.skipToMain = skipToMain;
  window.addEventListener('hashchange', function () {
    if (location.hash === '#main') { history.replaceState(null, '', '#' + lastRouteHash); skipToMain(); return; }
    if (location.hash && location.hash.charAt(1) !== '/') { var t = document.getElementById(location.hash.slice(1)); if (t) t.focus(); return; }
    lastRouteHash = location.hash.slice(1) || '/'; CNC.view.drawer = false; CNC.view.mega = false; CNC.closeModal(true); render({ fromNav: true }); });
  window.addEventListener('resize', function () { var q = document.querySelector('.quick'), m = !!document.querySelector('.mhdr'); if ((window.innerWidth >= 1200) !== !!q || CNC.isMobile() !== m) CNC.refresh(); });

  // 고정 요소: 초기화 버튼은 바닥글 마지막 줄이 화면에 다 들어왔을 때만, 390 상세 구매 바는 구매 구역이 보이는 동안만 숨긴다(구역 단위).
  function updateFixed() {
    var end = document.querySelector('[data-role=footer-end]');
    var show = false;
    if (end) { var r = end.getBoundingClientRect(); show = r.top >= -1 && r.bottom <= window.innerHeight - (window.innerWidth < 900 && !document.body.classList.contains('no-tabbar') ? 56 : 0) + 1; }
    document.documentElement.classList.toggle('show-reset', show);
    var sticky = document.querySelector('.sticky-buy');
    if (sticky) {
      var zone = document.querySelector('[data-role=buy-zone]');
      var hide = false;
      if (zone) { var z = zone.getBoundingClientRect(); hide = z.top < window.innerHeight - 64 && z.bottom > 0; }
      if (end && end.getBoundingClientRect().top < window.innerHeight) hide = true;
      document.body.classList.toggle('sticky-hidden', hide);
    }
  }
  CNC.updateFixed = updateFixed;
  window.addEventListener('scroll', updateFixed, { passive: true });
  window.addEventListener('resize', updateFixed);

  // ---------- 위임 이벤트 ----------
  document.addEventListener('click', function (e) {
    if (e.target.closest('a.skip')) { e.preventDefault(); skipToMain(); return; }
    var el = e.target.closest('[data-action]');
    if (!el) {
      if (e.target.matches('[data-overlay]')) CNC.closeModal();
      if (!e.target.closest('.site-search')) hideSuggest();
      return;
    }
    var a = el.getAttribute('data-action'); var fn = CNC.actions[a];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('change', function (e) {
    var el = e.target.closest('[data-change]'); if (!el) return;
    var fn = CNC.changes[el.getAttribute('data-change')]; if (fn) fn(el, e);
  });
  document.addEventListener('input', function (e) {
    var el = e.target.closest('[data-input]'); if (!el) return;
    var fn = CNC.inputs[el.getAttribute('data-input')]; if (fn) fn(el, e);
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-submit]'); if (!f) return;
    e.preventDefault(); var fn = CNC.submits[f.getAttribute('data-submit')]; if (fn) fn(f, e);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (document.getElementById('modal-root').innerHTML) { CNC.closeModal(); return; }
      if (CNC.view.drawer) { CNC.view.drawer = false; CNC.refresh(); return; }
      if (CNC.view.mega) { CNC.view.mega = false; CNC.refresh(); return; }
      hideSuggest();
    }
  });
  document.addEventListener('focusin', function (e) { if (e.target.matches('.site-search input')) showSuggest(e.target); });

  // 검색
  CNC.submits.search = function (f) {
    var q = f.q.value.trim(); hideSuggest();
    if (q) { var st = S.get(); st.recentSearch = [q].concat(st.recentSearch.filter(function (x) { return x !== q; })).slice(0, 5); S.commit(); }
    CNC.go('#/search' + CNC.qs({ q: q }));
  };
  function showSuggest(input) {
    var box = input.parentNode.querySelector('.search-suggest'); if (!box) return;
    var st = S.get();
    box.innerHTML = '<h3>최근 검색어</h3>' + st.recentSearch.map(function (q) { return '<a href="#/search' + CNC.qs({ q: q }) + '">' + CNC.icon('time-past') + CNC.esc(q) + '</a>'; }).join('') +
      '<h3>인기 검색어</h3><a href="#/search?q=' + encodeURIComponent('모니터') + '">' + CNC.icon('search') + '모니터</a><a href="#/search?q=' + encodeURIComponent('SSD') + '">' + CNC.icon('search') + 'SSD</a>';
    box.hidden = false;
  }
  function hideSuggest() { document.querySelectorAll('.search-suggest').forEach(function (b) { b.hidden = true; }); }
  CNC.inputs.suggest = function () {};

  // 공통 동작
  var A = CNC.actions;
  A['modal-close'] = function () { CNC.closeModal(); };
  A['confirm-ok'] = function () { var f = CNC.modalOnConfirm; CNC.closeModal(true); if (f) f(); };
  A['go-cart'] = function () { CNC.closeModal(true); CNC.go('#/cart'); };
  A['to-top'] = function () { window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); var h = document.querySelector('main h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } };
  A['drawer-open'] = function () { CNC.view.drawer = true; CNC.refresh(); var c = document.querySelector('.drawer .icon-btn'); if (c) c.focus(); };
  A['drawer-close'] = function () { CNC.view.drawer = false; CNC.refresh(); };
  A.mega = function () { CNC.view.mega = !CNC.view.mega; CNC.refresh(); };
  A.logout = function () {
    var st = S.get(); st.user = null; S.commit(); CNC.toast('로그아웃했습니다');
    var r = parse(); if (r.path === '/login') CNC.refresh(); else CNC.go('#/login');
  };
  A.wish = function (el) {
    var id = el.getAttribute('data-id'), st = S.get(), i = st.wish.indexOf(id);
    if (i >= 0) st.wish.splice(i, 1); else st.wish.push(id);
    S.commit(); CNC.toast(i >= 0 ? '찜 목록에서 뺐습니다' : '찜 목록에 담았습니다'); CNC.refresh();
  };
  A['quick-add'] = function (el) { CNC.showAdded(CNC.addToCart(el.getAttribute('data-id'))); CNC.refreshHeaderOnly(); };
  A['compare-toggle'] = function (el) {
    var id = el.getAttribute('data-id'), st = S.get(), i = st.compare.indexOf(id);
    if (i >= 0) { st.compare.splice(i, 1); S.commit(); CNC.toast('비교함에서 뺐습니다'); }
    else if (st.compare.length >= 4) { CNC.toast('비교함에는 4개까지 담을 수 있습니다'); return; }
    else { st.compare.push(id); S.commit(); CNC.toast('비교함에 담았습니다 (' + st.compare.length + '/4)'); }
    CNC.refresh();
  };
  CNC.refreshHeaderOnly = function () {
    // 팝업이 열린 채로 헤더 수량만 갱신
    var hdr = document.querySelector('.site-header'); if (!hdr) return;
    var tmp = document.createElement('div'); tmp.innerHTML = CNC.header(parse()); hdr.replaceWith(tmp.firstChild);
    var tb = document.querySelector('.tabbar'); if (tb) { tmp.innerHTML = CNC.tabbar(parse()); tb.replaceWith(tmp.firstChild); }
  };

  function boot() {
    if (window.DemoKit && DemoKit.reset) {
      DemoKit.reset({ label: '초기화', confirm: '시연 데이터를 처음 상태로 되돌릴까요?', onReset: function () { S.reset(); location.hash = '#/'; location.reload(); } });
    }
    var direct = location.hash === '#main';
    if (direct) history.replaceState(null, '', '#' + lastRouteHash);
    render();
    if (direct) skipToMain();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
