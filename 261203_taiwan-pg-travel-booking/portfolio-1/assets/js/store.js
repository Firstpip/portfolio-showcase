/* 공용 데이터 저장소 — 사용자(index.html)·관리자(admin.html)가 같은 localStorage 키를 읽고 쓴다(가정 A9). */
(function (root) {
  'use strict';
  var KEY = 'w159982.v1';
  var SEED = root.W_SEED;
  var TODAY = '2026-12-05';            // 데모 기준일(가정 A12)
  var FEES = { linepay: 0.03, card: 0.035, domestic: 0.024 };   // 샘플 수수료율(가정 A3)
  var FX_FEE = 0.015;                  // 해외 발행 카드 + 외화 결제 시 환전 수수료(샘플)

  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    if (!s || s.version !== 1 || !s.products) { s = SEED.build(); save(s); }
    else if (migrate(s)) save(s);
    return s;
  }
  // 이전 회차에 저장된 상태에 권한·백업·여권(샘플 전체 번호) 필드를 채운다. 기존 값은 건드리지 않는다.
  function migrate(s) {
    var ch = false, a = SEED.adminSeed();
    if (!s.staff) { s.staff = a.staff; ch = true; }
    if (!s.backup) { s.backup = a.backup; ch = true; }
    s.seq = s.seq || {};
    if (!s.seq.staff) { s.seq.staff = s.staff.length + 1; ch = true; }
    if (!s.seq.backup) { s.seq.backup = s.backup.history.length + 1; ch = true; }
    var need = (s.bookings || []).filter(function (b) { return b.lead && !b.lead.passportFull; });
    if (need.length) { var full = {}; SEED.build().bookings.forEach(function (b) { full[b.ref] = b.lead.passportFull; }); need.forEach(function (b) { if (full[b.ref]) { b.lead.passportFull = full[b.ref]; ch = true; } }); }
    return ch;
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 저장 공간 부족 등 */ } }

  var S = load();
  function state() { return S; }
  function commit() { save(S); }
  function reload() { S = load(); return S; }
  function reset() { localStorage.removeItem(KEY); S = load(); }

  function product(id) { for (var i = 0; i < S.products.length; i++) if (S.products[i].id === id) return S.products[i]; return null; }
  function departure(depId) {
    var pid = String(depId).split('-')[0], p = product(pid);
    if (!p) return null;
    for (var i = 0; i < p.departures.length; i++) if (p.departures[i].id === depId) return { p: p, d: p.departures[i] };
    return null;
  }
  function depPrice(p, d) { return p.base + (d.delta || 0); }
  function depWas(p, d) { return p.list ? p.list + (d.delta || 0) : 0; }
  function seatsLeft(d) { return Math.max(0, d.seats - d.booked); }
  function depOpen(d) { return d.start > TODAY && seatsLeft(d) > 0; }
  function booking(ref) { for (var i = 0; i < S.bookings.length; i++) if (S.bookings[i].ref === ref) return S.bookings[i]; return null; }
  function refunded(b) { return b.refunds.reduce(function (s, r) { return s + r.amount; }, 0); }
  function refundable(b) { return b.status === 'cancelled' ? 0 : b.amount - refunded(b); }

  function conv(twd, cur) { return SEED.conv(twd, cur); }
  function toTWD(amount, cur) { return cur === 'TWD' ? amount : amount / SEED.RATES[cur]; }

  function nextRef() {
    var n = S.seq.booking++;
    return 'TW-2612-' + String(n).padStart(4, '0');
  }
  function nextPg() { return 'PG-' + String(88000 + S.seq.pg++); }

  // 결제 승인 → 예약 + PG 거래(대기) 생성
  function createBooking(o) {
    var x = departure(o.depId); if (!x) throw new Error('departure');
    var p = x.p, d = x.d;
    var per = depPrice(p, d), amount = per * o.pax + (o.room === 'single' ? p.single * o.pax : 0);
    var b = {
      ref: nextRef(), productId: p.id, depId: d.id, pax: o.pax, room: o.room,
      lead: { name: o.lead.name, email: o.lead.email, phone: o.lead.phone, nationality: o.lead.nationality, passport: SEED.maskPassport(String(o.lead.passport).toUpperCase()), passportFull: String(o.lead.passport).toUpperCase(), expiry: o.lead.expiry || '' },
      amount: amount, method: o.method, currency: o.currency, paid: conv(amount, o.currency),
      status: 'paid', refunds: [], createdAt: nowIso(), mine: true, sample: false, lang: o.lang
    };
    d.booked += o.pax;
    S.bookings.push(b);
    S.payments.push({ id: nextPg(), kind: 'payment', orderRef: b.ref, method: b.method, currency: b.currency, amount: b.paid, at: b.createdAt, status: 'pending', matchedRef: null, reason: null });
    commit();
    return b;
  }

  function refund(ref, amountTWD, full) {
    var b = booking(ref); if (!b) return null;
    var max = refundable(b);
    var amt = full ? max : Math.min(max, Math.round(amountTWD));
    if (!(amt > 0)) return null;
    b.refunds.push({ amount: amt, at: nowIso(), full: !!full });
    b.status = (full || amt >= max) ? 'cancelled' : 'partial_refund';
    if (b.status === 'cancelled') { var x = departure(b.depId); if (x) x.d.booked = Math.max(0, x.d.booked - b.pax); }
    // 우리 관리자에서 낸 환불은 PG 거래와 바로 연결된다(주문번호 포함 요청).
    S.payments.push({ id: nextPg(), kind: 'refund', orderRef: b.ref, method: b.method, currency: b.currency, amount: -conv(amt, b.currency), at: nowIso(), status: 'pending', matchedRef: null, reason: null });
    commit();
    return { booking: b, amount: amt };
  }

  // 자동 매칭: 주문번호 + TWD 환산 금액이 맞으면 매칭 / 주문번호는 있으나 금액이 다르면 '금액 불일치' / 주문번호가 없거나 예약이 없으면 '예약 없음'(후보 제시)
  function expectedTWD(t, b) {
    if (t.kind === 'payment') return b.amount;
    // 환불 거래: 같은 금액의 환불 기록이 있는지
    var amt = Math.abs(toTWD(t.amount, t.currency));
    for (var i = 0; i < b.refunds.length; i++) if (Math.abs(b.refunds[i].amount - amt) <= 1) return -b.refunds[i].amount;
    return null;
  }
  function runReconcile() {
    S.payments.forEach(function (t) {
      if (t.status === 'manual') return;
      var b = t.orderRef ? booking(t.orderRef) : null;
      if (!b) {
        t.status = 'exception'; t.reason = 'no_booking'; t.matchedRef = null;
        t.candidate = candidateFor(t);
        return;
      }
      var exp = expectedTWD(t, b), got = toTWD(t.amount, t.currency);
      if (exp !== null && Math.abs(exp - got) <= 1) { t.status = 'matched'; t.reason = null; t.matchedRef = b.ref; }
      else { t.status = 'exception'; t.reason = 'amount_mismatch'; t.matchedRef = null; t.candidate = b.ref; }
    });
    S.reconcile.lastRun = nowIso();
    commit();
    return summary();
  }
  function candidateFor(t) {
    var linked = {};
    S.payments.forEach(function (x) { if (x !== t && x.kind === 'payment' && x.orderRef) linked[x.orderRef] = true; });
    var got = toTWD(t.amount, t.currency);
    for (var i = 0; i < S.bookings.length; i++) {
      var b = S.bookings[i];
      if (!linked[b.ref] && b.method === t.method && Math.abs(b.amount - got) <= 1) return b.ref;
    }
    return null;
  }
  function manualLink(pgId, ref) {
    for (var i = 0; i < S.payments.length; i++) {
      var t = S.payments[i];
      if (t.id === pgId) { t.status = 'manual'; t.matchedRef = ref; t.reason = t.reason; commit(); return t; }
    }
    return null;
  }
  function summary() {
    var m = 0, e = 0, p = 0;
    S.payments.forEach(function (t) { if (t.status === 'matched' || t.status === 'manual') m++; else if (t.status === 'exception') e++; else p++; });
    return { matched: m, exceptions: e, pending: p, total: S.payments.length };
  }

  // 정산: 예약 생성 월 기준. 순이익 = 매출 − 원가 − PG 수수료 − 환전 수수료 − 환불
  function months() {
    var set = {};
    Object.keys(S.settlement).forEach(function (k) { set[k] = true; });
    S.bookings.forEach(function (b) { set[monthOf(b)] = true; });
    return Object.keys(set).sort();
  }
  function monthOf(b) { return toLocal(b.createdAt).slice(0, 7); }
  function latestMonth() { var ms = S.bookings.map(monthOf).sort(); return ms[ms.length - 1] || TODAY.slice(0, 7); }
  function costOf(month, p) {
    var st = S.settlement[month];
    return st && st.costs && st.costs[p.id] != null ? st.costs[p.id] : p.cost;
  }
  function settle(month) {
    var rows = S.products.map(function (p) { return { p: p, count: 0, pax: 0, revenue: 0, cost: 0, pgFee: 0, fxFee: 0, refund: 0, net: 0, unitCost: costOf(month, p) }; });
    var idx = {}; rows.forEach(function (r, i) { idx[r.p.id] = i; });
    var byMethod = { linepay: { revenue: 0, fee: 0 }, card: { revenue: 0, fee: 0, fx: 0 }, domestic: { revenue: 0, fee: 0 } };
    S.bookings.forEach(function (b) {
      if (monthOf(b) !== month) return;
      var r = rows[idx[b.productId]]; if (!r) return;
      r.count++;
      r.revenue += b.amount;
      var fee = Math.round(b.amount * FEES[b.method]);
      var fx = (b.method === 'card' && b.currency !== 'TWD') ? Math.round(b.amount * FX_FEE) : 0;
      r.pgFee += fee; r.fxFee += fx;
      var rf = refunded(b); r.refund += rf;
      if (b.status !== 'cancelled') { r.pax += b.pax; r.cost += r.unitCost * b.pax; }
      byMethod[b.method].revenue += b.amount; byMethod[b.method].fee += fee; if (fx) byMethod.card.fx += fx;
    });
    var tot = { count: 0, pax: 0, revenue: 0, cost: 0, pgFee: 0, fxFee: 0, refund: 0, net: 0 };
    rows.forEach(function (r) {
      r.net = r.revenue - r.cost - r.pgFee - r.fxFee - r.refund;
      Object.keys(tot).forEach(function (k) { tot[k] += r[k]; });
    });
    return { rows: rows, total: tot, byMethod: byMethod, confirmed: !!(S.settlement[month] && S.settlement[month].confirmed) };
  }
  function setCost(month, pid, v) {
    if (!S.settlement[month]) S.settlement[month] = { confirmed: false, costs: {} };
    S.settlement[month].costs[pid] = v; commit();
  }
  function confirmSettlement(month) {
    if (!S.settlement[month]) S.settlement[month] = { confirmed: false, costs: {} };
    S.settlement[month].confirmed = true; S.settlement[month].confirmedAt = nowIso(); commit();
  }

  // 시각: 데모는 대만 시간(GMT+8)으로 기록한다.
  function nowIso() {
    var d = new Date(Date.now() + 8 * 3600 * 1000);
    var day = TODAY; // 데모 기준일 고정, 시각만 실제
    return day + 'T' + d.toISOString().slice(11, 19) + '+08:00';
  }
  function toLocal(iso) { return String(iso).slice(0, 16).replace('T', ' '); }

  function addChat(msg) {
    S.chats = S.chats || [];
    var c = S.chats.filter(function (x) { return x.live; })[0];
    if (!c) { c = { id: 'C-' + String(S.seq.chat++).padStart(4, '0'), customer: 'Lin Mei-Hua', lang: msg.lang, live: true, at: nowIso(), status: 'waiting', messages: [] }; S.chats.push(c); }
    c.messages.push({ from: msg.from, text: msg.text, at: nowIso() });
    if (msg.agent) c.status = 'waiting';
    c.lang = msg.lang || c.lang;
    commit();
    return c;
  }
  // 관리자 답장: 같은 chats 데이터에 상담원 메시지를 더한다(사용자 채팅 창에도 보임).
  function replyChat(id, text) {
    var c = (S.chats || []).filter(function (x) { return x.id === id; })[0]; if (!c) return null;
    c.messages.push({ from: 'staff', text: text, at: nowIso() });
    c.status = 'answered';
    commit();
    return c;
  }
  function liveChat() { return (S.chats || []).filter(function (x) { return x.live; })[0] || null; }

  root.Store = {
    KEY: KEY, TODAY: TODAY, FEES: FEES, FX_FEE: FX_FEE, RATES: SEED.RATES,
    state: state, commit: commit, reload: reload, reset: reset,
    product: product, departure: departure, depPrice: depPrice, depWas: depWas, seatsLeft: seatsLeft, depOpen: depOpen,
    booking: booking, refunded: refunded, refundable: refundable, conv: conv, toTWD: toTWD,
    createBooking: createBooking, refund: refund, runReconcile: runReconcile, manualLink: manualLink, summary: summary,
    months: months, monthOf: monthOf, latestMonth: latestMonth, settle: settle, setCost: setCost, confirmSettlement: confirmSettlement, costOf: costOf,
    addChat: addChat, replyChat: replyChat, liveChat: liveChat, PERMS: SEED.PERMS, adminSeed: SEED.adminSeed, nowIso: nowIso, toLocal: toLocal, maskPassport: SEED.maskPassport, addDays: SEED.addDays
  };

  // 다른 탭(사용자 ↔ 관리자)에서 바뀌면 다시 읽는다.
  root.addEventListener('storage', function (e) { if (e.key === KEY) { reload(); if (root.onStoreChange) root.onStoreChange(); } });
})(window);
