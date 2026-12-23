/* 데모 상태 저장소 — localStorage 키 접두사 'cnc.' 하나에 모아 저장하고, 초기화하면 샘플 상태로 돌아간다. */
(function () {
  'use strict';
  var D = window.CNC_DATA;
  var KEY = 'cnc.state.v1';

  function fmtDate(d) {
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  }

  // 결정적 의사 난수(상품마다 같은 후기·문의가 나오게)
  function seeded(seed) {
    var s = 0; for (var i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function seedState() {
    var orders = D.orders.map(function (o) {
      var d = D.daysAgo(o.days);
      var items = o.items.map(function (it) { return { pid: it.pid, opt: it.opt, qty: it.qty, price: it.price }; });
      var sum = items.reduce(function (a, it) { return a + it.price * it.qty; }, 0);
      return { no: o.no, date: fmtDate(d), ts: d.getTime(), status: o.status, pay: o.pay, ship: o.ship, courier: o.courier || '',
        items: items, subtotal: sum, discount: 0, point: 0, total: sum + o.ship, address: D.user.address, memo: '문 앞에 놓아 주세요', sample: true };
    });
    var visits = D.asSamples.map(function (a) {
      return { no: a.no, date: fmtDate(D.daysAgo(a.days)), ts: D.daysAgo(a.days).getTime(), kind: a.kind, product: a.product, symptom: a.symptom,
        stage: a.stage, tech: a.tech, eta: fmtDate(D.daysAgo(-a.eta)), addr: a.addr, slot: a.slot, mine: true };
    });
    return {
      v: 1,
      user: { id: D.user.id, name: D.user.name },
      cart: [
        { key: 'mon-2701|기본 받침대', pid: 'mon-2701', opt: '기본 받침대', add: 0, qty: 1, checked: true },
        { key: 'km-4201|그라파이트', pid: 'km-4201', opt: '그라파이트', add: 0, qty: 2, checked: true }
      ],
      compare: [], wish: ['nb-1501'], orders: orders, claims: [], reviewsAdded: {}, qnaAdded: {}, quotes: [],
      visits: visits, recent: ['mon-3401', 'nb-1601'], popupHide: '', recentSearch: ['게이밍 노트북', '27인치 모니터', '도킹 허브'],
      members: [], address: D.user.address, points: D.user.points, restock: []
    };
  }

  var state;
  function load() {
    try { state = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { state = null; }
    if (!state || state.v !== 1) { state = seedState(); save(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 저장 공간 없음: 메모리 상태로 계속 */ } }

  var listeners = [];
  function commit() { save(); listeners.forEach(function (f) { f(); }); }

  load();

  var byId = {}; D.products.forEach(function (p) { byId[p.id] = p; });

  // 상품별 후기(샘플 + 내가 쓴 것)
  var reviewCache = {};
  function sampleReviews(p) {
    if (reviewCache[p.id]) return reviewCache[p.id];
    var r = seeded(p.id + 'rv'); var list = [];
    for (var i = 0; i < p.reviews; i++) {
      var pool = D.reviewPool[Math.floor(r() * D.reviewPool.length)];
      var stars = pool[0];
      // 평균이 상품 평점 근처가 되게 조정
      if (stars < p.rating - 1.4 && r() < 0.6) stars = Math.min(5, stars + 2);
      var d = D.daysAgo(3 + Math.floor(r() * 160) + i);
      list.push({ id: p.id + '-r' + i, stars: stars, title: pool[1], text: pool[2], who: D.reviewers[Math.floor(r() * D.reviewers.length)],
        age: ['20대', '30대', '40대'][Math.floor(r() * 3)], date: fmtDate(d), ts: d.getTime(), helpful: Math.floor(r() * 23) });
    }
    list.sort(function (a, b) { return b.ts - a.ts; });
    reviewCache[p.id] = list; return list;
  }
  function reviewsOf(pid) {
    var p = byId[pid]; if (!p) return [];
    var mine = (state.reviewsAdded[pid] || []).slice().reverse();
    return mine.concat(sampleReviews(p));
  }
  function ratingOf(pid) {
    var l = reviewsOf(pid); if (!l.length) return { avg: 0, count: 0, dist: [0, 0, 0, 0, 0] };
    var dist = [0, 0, 0, 0, 0], s = 0;
    l.forEach(function (x) { s += x.stars; dist[x.stars - 1]++; });
    return { avg: Math.round((s / l.length) * 10) / 10, count: l.length, dist: dist };
  }
  var qnaCache = {};
  function qnaOf(pid) {
    var p = byId[pid]; if (!p) return [];
    if (!qnaCache[pid]) {
      var r = seeded(pid + 'qa'); var list = [];
      for (var i = 0; i < p.qna; i++) {
        var q = D.qnaPool[(i * 3 + Math.floor(r() * 4)) % D.qnaPool.length];
        var d = D.daysAgo(2 + Math.floor(r() * 90) + i * 4);
        list.push({ id: pid + '-q' + i, type: q[0], title: q[1], answer: q[2], who: D.askers[Math.floor(r() * D.askers.length)], date: fmtDate(d), ts: d.getTime(), secret: r() < 0.25 });
      }
      list.sort(function (a, b) { return b.ts - a.ts; });
      qnaCache[pid] = list;
    }
    return (state.qnaAdded[pid] || []).slice().reverse().concat(qnaCache[pid]);
  }

  function nextNo(prefix) {
    var d = new Date();
    var stamp = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    var tail = String(Math.floor(1000 + Math.random() * 8999));
    return prefix + stamp + tail;
  }

  window.CNC_STORE = {
    KEY: KEY,
    get: function () { return state; },
    commit: commit,
    on: function (f) { listeners.push(f); },
    reset: function () { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('cnc.') === 0) localStorage.removeItem(k); }); },
    product: function (id) { return byId[id]; },
    reviewsOf: reviewsOf, ratingOf: ratingOf, qnaOf: qnaOf,
    fmtDate: fmtDate, nextNo: nextNo,
    cartCount: function () { return state.cart.reduce(function (a, c) { return a + c.qty; }, 0); },
    cartLinePrice: function (c) {
      if (c.quote) return c.price;
      var p = byId[c.pid]; return (p ? p.price : 0) + (c.add || 0);
    },
    shipFee: function (subtotal) { return subtotal === 0 || subtotal >= 50000 ? 0 : 3000; }
  };
})();
