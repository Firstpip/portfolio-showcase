/* 솔담 매장관리 — 매장(점주) 화면 index.html */
(function () {
  'use strict';
  var esc = UI.esc, icon = UI.icon, won = UI.won;
  var QS = new URLSearchParams(location.search);
  var OWNED = ['s1', 's4'];
  /* 본사 관리자의 [매장 화면 보기]: 주소의 ?store= 로 이 탭에서만 보고, 점주가 고른 매장(ownerStore)은 바꾸지 않는다 */
  var HQ = QS.get('store') && DB.store(QS.get('store')) ? QS.get('store') : null;
  function SID() { return (HQ && DB.store(HQ) ? HQ : null) || DB.S.ownerStore || 's1'; }
  function ST() { return DB.store(SID()); }
  function crumb(x) { return [ST().short, x]; }
  var TODAY = DB.TODAY;

  /* ---------- 틀 ---------- */
  function cfg() {
    var st = ST();
    return {
      switcher: { label: st.short, href: '#/store', menu: HQ ? function () {
        return '<div class="dd-head">전체 매장 · 본사 보기</div>' + DB.S.stores.map(function (s) {
          return '<a class="dd-item" role="menuitemradio" aria-checked="' + (s.id === SID()) + '" href="index.html?store=' + s.id + location.hash + '">' + esc(s.name) + '</a>';
        }).join('');
      } : function () {
        var list = OWNED.concat(OWNED.indexOf(SID()) < 0 ? [SID()] : []);
        return '<div class="dd-head">내 매장</div>' + list.map(function (id) {
          var s = DB.store(id); return '<button type="button" class="dd-item" role="menuitemradio" aria-checked="' + (id === SID()) + '" data-switch="' + id + '">' + esc(s.name) + '</button>';
        }).join('') + '<div class="dd-sep"></div><a class="dd-item" role="menuitem" href="#/settings">' + icon('settings') + '매장 설정</a>';
      } },
      nav: [
        { href: '#/', label: '홈', icon: 'home' }, { href: '#/sales', label: '매출', icon: 'chart-line-up' }, { href: '#/purchases', label: '매입', icon: 'truck-side' },
        { href: '#/inventory', label: '재고', icon: 'box-open' }, { href: '#/staff', label: '직원', icon: 'users' }, { href: '#/schedule', label: '근무표', icon: 'calendar' },
        { href: '#/attendance', label: '근태·급여', icon: 'clock' }, { href: '#/settings', label: '매장 설정', icon: 'settings' }
      ],
      section: { title: '바로가기', items: [
        { href: 'pos.html', label: 'POS 열기', icon: 'tablet', ext: true }, { href: 'kds.html', label: '주방 화면', icon: 'hat-chef', ext: true }, { href: 'admin.html', label: '본사 관리자', icon: 'building', ext: true }
      ] },
      foot: [{ href: '#/help', label: '도움말', icon: 'interrogation' }, { href: '#/changelog', label: '업데이트 내역', icon: 'sparkles' }],
      account: HQ ? { name: '정하윤', sub: '본사 운영지원팀', img: 'assets/img/avatar-hq-jeonghayun.webp', menu: function () {
        return '<a class="dd-item" href="admin.html#/stores/' + SID() + '">' + icon('building') + '본사 관리자로 돌아가기</a><a class="dd-item" href="index.html#/">' + icon('home') + '점주 화면으로 열기</a>';
      } } : { name: '김다은', sub: st.short + ' 점주', img: 'assets/img/avatar-owner-kimdaeun.webp', menu: function () {
        return '<button type="button" class="dd-item" data-me>' + icon('user') + '내 정보</button><a class="dd-item" href="#/settings">' + icon('settings') + '매장 설정</a><div class="dd-sep"></div><button type="button" class="dd-item" data-logout>' + icon('sign-out-alt') + '로그아웃</button>';
      } }
    };
  }
  document.addEventListener('click', function (e) {
    var sw = e.target.closest('[data-switch]');
    if (sw) { DB.S.ownerStore = sw.getAttribute('data-switch'); DB.save(); UI.toast(DB.store(DB.S.ownerStore).short + '으로 전환했습니다'); UI.render(true); return; }
    if (e.target.closest('[data-logout]')) { DB.S.session.store = false; DB.save(); location.hash = '#/login'; return; }
    if (e.target.closest('[data-me]')) {
      UI.dialog({ title: '내 정보', body: '<dl class="dl"><dt>이름</dt><dd>김다은</dd><dt>역할</dt><dd>점주(성수점·연남점)</dd><dt>아이디</dt><dd>kimdaeun.s1</dd><dt>휴대폰</dt><dd>010-3812-6620</dd></dl>', actions: [{ label: '닫기', kind: 'primary' }] });
    }
  });
  function view() { return UI.shell(cfg()); }
  function hqBar() {
    if (!HQ) return '';
    return '<div class="hq-bar" role="status" data-hq-bar>' + icon('building', 'i-16') + '<p><span class="strong">본사 관리자 보기</span> · ' + esc(ST().name) + ' 화면을 이 탭에서만 보고 있습니다. 점주 화면의 매장 선택은 바뀌지 않습니다.</p>' +
      '<a class="btn btn-outline" href="admin.html#/stores/' + SID() + '">본사로 돌아가기</a></div>';
  }
  function put(html) { var v = view(); v.innerHTML = hqBar() + html + UI.footer(); return v; }

  /* ---------- 공통 계산 ---------- */
  function orderMenu(o) { var n = o.items.reduce(function (s, it) { return s + it.qty; }, 0); return esc(o.items[0].name) + (n > 1 ? ' 외 ' + (n - 1) : ''); }
  function tableLabel(t) { return t === '포장' ? '포장' : t + '번'; }
  function orderRow(o, opt) {
    opt = opt || {};
    var href = '#/sales/' + o.no + (o.date !== TODAY ? '?d=' + o.date : '');
    return { href: href, attrs: 'data-order-row', cls: o.fresh ? 'flash' : '',
      cells: ['<span data-order-no>' + o.no + '</span>', '<span class="muted">' + o.time + '</span>', tableLabel(o.table), orderMenu(o), UI.PAY[o.pay], won(o.total), UI.statusBadge(o.status, 'data-order-status')],
      m2: o.time + ' · ' + tableLabel(o.table) + ' · ' + orderMenu(o) + ' · ' + UI.PAY[o.pay] };
  }
  var ORDER_COLS = [{ label: '주문번호', m: 'main' }, { label: '시각' }, { label: '테이블' }, { label: '메뉴' }, { label: '결제수단' }, { label: '금액', cls: 'num', m: 'end' }, { label: '상태', m: 'end' }];
  function hoursOf(a) { if (!a.in || !a.out) return 0; return Math.max(0, DB.toMin(a.out) - DB.toMin(a.in)) / 60; }
  function shiftHours(s) { return (DB.toMin(s.end) - DB.toMin(s.start)) / 60; }
  function hourlyOf(p) { return p.type === '정규직' ? Math.round(p.pay / 209) : p.pay; }
  function laborOf(s) { var p = DB.person(s.staff); return p ? Math.round(shiftHours(s) * hourlyOf(p) / 10) * 10 : 0; }

  /* 지난 날짜 주문(일별 합계에 맞춘 샘플 — 화면에서만 생성) */
  function pastOrders(sid, date) {
    var h = (DB.S.history[sid] || []).filter(function (d) { return d.date === date; })[0]; if (!h) return [];
    var menu = DB.menu(sid); var seed = 0; for (var i = 0; i < date.length; i++) seed = (seed * 31 + date.charCodeAt(i)) >>> 0;
    var r = (function (a) { return function () { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; })(seed + sid.charCodeAt(1));
    var out = []; var open = DB.toMin(DB.store(sid).hours.split(' – ')[0]); var span = 10 * 60;
    for (var k = 0; k < h.orders; k++) {
      var m1 = menu[Math.floor(r() * menu.length)]; var items = [{ menuId: m1.id, name: m1.name, price: m1.price, qty: 1, opt: '' }];
      if (r() < 0.45) { var m2 = menu[Math.floor(r() * menu.length)]; if (m2.id === m1.id) items[0].qty++; else items.push({ menuId: m2.id, name: m2.name, price: m2.price, qty: 1, opt: '' }); }
      var min = open + Math.floor(k / h.orders * span + r() * 8);
      out.push({ id: sid + '-' + date + '-' + k, store: sid, no: 1001 + k, date: date, time: DB.hm(min), min: min, table: r() < 0.15 ? '포장' : String(1 + Math.floor(r() * 14)), pay: ['card', 'card', 'card', 'easy', 'cash'][Math.floor(r() * 5)],
        items: items, total: items.reduce(function (s, it) { return s + it.price * it.qty; }, 0), status: 'done', startedMin: min + 2, doneMin: min + 9 + k % 9, memo: '' });
    }
    return out.reverse();
  }

  /* ---------- 매입 대화창 ---------- */
  function purchaseDialog(after) {
    var inv = DB.inv(SID());
    UI.dialog({ title: '매입 등록', desc: '거래처에서 받은 품목을 입력하면 재고 수량에 바로 더해집니다.',
      body: '<div class="grid2"><div class="field"><label class="label" for="purchase-date">일자</label>' + UI.dateSel('purchase-date', TODAY, DB.addDays(TODAY, -21), 22) + '</div>' +
        '<div class="field" style="margin-top:0"><label class="label" for="purchase-vendor">거래처</label><select class="select" id="purchase-vendor">' + DB.VENDORS.map(function (v) { return '<option>' + esc(v) + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="field mt-8"><label class="label" for="purchase-item">품목</label><select class="select" id="purchase-item"><option value="">품목 선택</option>' + inv.map(function (i) { return '<option value="' + i.id + '" data-unit="' + esc(i.unit) + '">' + esc(i.name) + ' (' + esc(i.unit) + ')</option>'; }).join('') + '</select><p class="err"></p></div>' +
        '<div class="grid2 mt-8"><div class="field"><label class="label" for="purchase-qty">수량</label><input class="input" id="purchase-qty" type="number" inputmode="decimal" min="0" step="0.1" placeholder="예: 20"><p class="err"></p></div>' +
        '<div class="field" style="margin-top:0"><label class="label" for="purchase-price">단가(원)</label><input class="input" id="purchase-price" type="number" inputmode="numeric" min="0" step="10" placeholder="예: 3200"><p class="err"></p></div></div>' +
        '<p class="desc mt-4" id="purchase-sum">금액 0원</p>' +
        '<div class="field mt-8"><label class="label" for="purchase-memo">메모</label><input class="input" id="purchase-memo" placeholder="선택 입력"></div>',
      onOpen: function (el) {
        function upd() { var q = parseFloat(el.querySelector('#purchase-qty').value) || 0, p = parseFloat(el.querySelector('#purchase-price').value) || 0; el.querySelector('#purchase-sum').textContent = '금액 ' + won(q * p); }
        el.querySelector('#purchase-qty').addEventListener('input', upd); el.querySelector('#purchase-price').addEventListener('input', upd);
      },
      actions: [{ label: '취소' }, { label: '저장', kind: 'primary', attrs: 'data-action="save-purchase"', action: function (el) {
        var it = el.querySelector('#purchase-item'), q = el.querySelector('#purchase-qty'), p = el.querySelector('#purchase-price');
        var ok = UI.req(it, '품목을 고르세요');
        ok = UI.req(q, '1 이상 입력', function (v) { return parseFloat(v) >= 1; }) && ok;
        ok = UI.req(p, '단가를 입력하세요', function (v) { return parseFloat(v) > 0; }) && ok;
        if (!ok) return false;
        var item = DB.S.inv[SID()].filter(function (x) { return x.id === it.value; })[0];
        var qty = parseFloat(q.value), price = Math.round(parseFloat(p.value));
        var rec = { id: 'p' + (DB.S.nextPurchase++), store: SID(), date: el.querySelector('#purchase-date').value || TODAY, vendor: el.querySelector('#purchase-vendor').value, item: item.id, itemName: item.name, unit: item.unit, qty: qty, price: price, amount: Math.round(qty * price), memo: el.querySelector('#purchase-memo').value.trim(), fresh: true };
        DB.S.purchases.push(rec); item.base = DB.round1(item.base + qty); DB.save();
        UI.toast('매입을 저장했습니다 · ' + item.name + ' 재고 +' + UI.qty(qty) + item.unit);
        if (after) after(rec);
      } }] });
  }

  /* ---------- 홈 ---------- */
  UI.route(/^\/$/, function () {
    var st = ST(); var period = UI.params().p || 'today';
    var labels = { today: '오늘', yesterday: '어제', d7: '최근 7일', d30: '최근 30일' };
    var cur = DB.period(SID(), period), prev, suffix;
    if (period === 'today') { prev = DB.yesterdaySameTime(SID()); suffix = '어제 같은 시각보다'; }
    else if (period === 'yesterday') { prev = DB.period(SID(), 'daybefore'); suffix = '그제보다'; }
    else if (period === 'd7') { prev = DB.period(SID(), 'prev7'); suffix = '이전 7일보다'; }
    else { prev = DB.period(SID(), 'prev30'); suffix = '이전 30일보다'; }
    var avg = cur.orders ? cur.sales / cur.orders : 0, pavg = prev.orders ? prev.sales / prev.orders : 0;
    var work = DB.workingNow(SID());
    var k4 = period === 'today'
      ? stat('근무 중 직원', work + '<small>명</small>', '<span class="badge b-neutral" data-badge>' + DB.nowHM() + ' 기준</span>' + (function (n) { return n ? '<span class="muted">예정 ' + n + '명</span>' : ''; })(DB.S.shifts.filter(function (s) { return s.store === SID() && s.date === TODAY; }).length))
      : stat('근무 연인원', UI.num(cur.staffDays) + '<small>명</small>', UI.delta(cur.staffDays, prev.staffDays, suffix));
    var orders = DB.orders(SID(), TODAY).slice(0, 10);
    put(UI.pageHead({ crumb: crumb('홈'), title: st.short + ' · ' + UI.dateDow(TODAY), primary: '<button type="button" class="btn btn-primary" data-primary data-home-purchase>' + icon('plus') + '매입 등록</button>' }) +
      '<div class="row-between mt-8" data-first-line><h2 class="sub">' + labels[period] + ' 개요</h2><label class="sr" for="home-period">기간</label><select class="select auto" id="home-period">' +
      Object.keys(labels).map(function (k) { return '<option value="' + k + '"' + (k === period ? ' selected' : '') + '>' + labels[k] + '</option>'; }).join('') + '</select></div>' +
      '<div class="stats">' + stat('매출', UI.wonKpi(cur.sales), UI.delta(cur.sales, prev.sales, suffix)) + stat('주문 수', UI.num(cur.orders) + '<small>건</small>', UI.delta(cur.orders, prev.orders, suffix)) +
      stat('객단가', UI.wonKpi(avg), UI.delta(avg, pavg, suffix)) + k4 + '</div>' +
      '<div class="row-between mt-14"><h2 class="sub">최근 주문</h2><a class="btn btn-plain" href="#/sales">전체 보기' + icon('angle-small-right') + '</a></div><div class="table-wrap">' + UI.table(ORDER_COLS, orders.map(function (o) { return orderRow(o); }), { empty: '오늘 주문이 아직 없습니다' }) + '</div>');
    document.getElementById('home-period').onchange = function (e) { location.hash = '#/' + (e.target.value === 'today' ? '' : '?p=' + e.target.value); };
    document.querySelector('[data-home-purchase]').onclick = function () { purchaseDialog(); };
  });
  UI.route(/^\/\?/, function () { UI.render(); });
  function stat(label, value, foot) { return '<div><hr class="hr"><div class="stat-label">' + esc(label) + '</div><div class="stat-value" data-kpi-value>' + value + '</div><div class="stat-foot">' + foot + '</div></div>'; }

  /* ---------- 내 매장(사이드바 맨 위 매장 이름) — 현재 매장 정보·기기·오늘 요약, 다른 매장으로 전환 ---------- */
  UI.route(/^\/store$/, function () {
    var st = ST(); var t = DB.period(SID(), 'today'); var y = DB.yesterdaySameTime(SID()); var work = DB.workingNow(SID());
    var shifts = DB.S.shifts.filter(function (s) { return s.store === SID() && s.date === TODAY; }).length;
    var imgOf = function (s) { return s.img ? 'assets/img/' + s.img + '.webp' : ''; };
    var ids = HQ ? DB.S.stores.map(function (s) { return s.id; }) : OWNED.concat(OWNED.indexOf(SID()) < 0 ? [SID()] : []);
    var devs = Array.apply(null, Array(st.pos)).map(function (_, i) { return '<li><span>' + icon('tablet') + 'POS 카운터 ' + (i + 1) + '</span>' + UI.badge(i === 0 ? '사용 중' : '대기', i === 0 ? 'good' : 'neutral') + '</li>'; }).join('') +
      Array.apply(null, Array(st.kds)).map(function (_, i) { return '<li><span>' + icon('hat-chef') + '주방 화면 ' + (i + 1) + '</span>' + UI.badge('사용 중', 'good') + '</li>'; }).join('');
    put('<p class="crumb" data-crumb>' + esc(st.short) + '<span class="sep" aria-hidden="true">/</span>' + (HQ ? '매장 정보' : '내 매장') + '</p>' +
      '<div class="detail-head" data-store-page><div class="detail-id">' + (imgOf(st) ? '<img src="' + imgOf(st) + '" alt="' + esc(st.name) + ' 매장 사진">' : '<span class="thumb-ph">' + icon('shop') + '</span>') +
      '<div><div class="title-row"><h1 class="title">' + esc(st.name) + '</h1>' + UI.badge('영업 중', 'good') + '</div><p class="text mt-2" data-first-line>' + esc(st.typeLabel) + ' · ' + (HQ ? '본사 관리자 보기' : '점주 김다은') + '</p></div></div>' +
      '<div class="head-actions"><a class="btn btn-outline" href="#/settings">매장 설정</a><a class="btn btn-primary" data-primary href="pos.html">' + icon('tablet') + 'POS 열기</a></div></div>' +
      '<div class="stats three mt-8">' + stat('오늘 매출', UI.wonKpi(t.sales), UI.delta(t.sales, y.sales, '어제 같은 시각보다')) +
      stat('주문 수', UI.num(t.orders) + '<small>건</small>', UI.delta(t.orders, y.orders, '어제 같은 시각보다')) +
      stat('근무 중 직원', work + '<small>명</small>', '<span class="badge b-neutral" data-badge>' + DB.nowHM() + ' 기준</span>' + (shifts ? '<span class="muted">예정 ' + shifts + '명</span>' : '')) + '</div>' +
      '<h2 class="sub mt-14">매장 정보</h2><hr class="hr soft mt-4"><dl class="dl"><dt>연락처</dt><dd>' + esc(st.phone) + '</dd><dt>주소</dt><dd>' + esc(st.address) + '</dd><dt>영업시간</dt><dd>' + esc(st.hours) + '</dd><dt>개점일</dt><dd>' + st.opened.split('-')[0] + '년 ' + UI.date(st.opened) + '</dd>' +
      '<dt>기기</dt><dd><ul class="dev-list">' + devs + '</ul></dd></dl>' +
      '<div class="row-between mt-14"><h2 class="sub">' + (HQ ? '전체 매장 <span class="muted">' + ids.length + '곳</span>' : '내 매장 <span class="muted">' + ids.length + '곳</span>') + '</h2></div>' +
      '<ul class="list mt-4" data-store-list>' + ids.map(function (id) {
        var s = DB.store(id); var cur = id === SID();
        var act = cur ? UI.badge('현재 매장', 'dark') : (HQ ? '<a class="btn btn-outline" href="index.html?store=' + id + '#/store" aria-label="' + esc(s.name) + ' 보기">이 매장 보기</a>' : '<button type="button" class="btn btn-outline" data-switch="' + id + '" aria-label="' + esc(s.name) + '으로 전환">이 매장으로 전환</button>');
        return '<li><div class="list-row"><div><p class="list-title">' + esc(s.name) + '</p><p class="list-meta">' + esc(s.typeLabel) + '</p></div><div class="list-end">' + act + '</div></div></li>';
      }).join('') + '</ul>');
  });

  /* ---------- 매출 ---------- */
  UI.route(/^\/sales$/, function () {
    var prm = UI.params(); var date = prm.d || TODAY; var pay = prm.pay || '';
    var all = date === TODAY ? DB.orders(SID(), TODAY) : pastOrders(SID(), date);
    var list = all.filter(function (o) { return !pay || o.pay === pay; });
    var valid = list.filter(function (o) { return o.status !== 'cancel'; });
    var sum = valid.reduce(function (s, o) { return s + o.total; }, 0);
    var dates = []; for (var i = 0; i < 7; i++) dates.push(DB.addDays(TODAY, -i));
    var byPay = { card: 0, cash: 0, easy: 0 }; all.forEach(function (o) { if (o.status !== 'cancel') byPay[o.pay] += o.total; });
    var hours = {}; all.forEach(function (o) { if (o.status === 'cancel') return; var hh = o.time.slice(0, 2); hours[hh] = hours[hh] || { n: 0, s: 0 }; hours[hh].n++; hours[hh].s += o.total; });
    var maxH = Math.max.apply(null, Object.keys(hours).map(function (k) { return hours[k].s; }).concat([1]));
    var total = byPay.card + byPay.cash + byPay.easy || 1;
    put(UI.pageHead({ crumb: crumb('매출'), title: '매출', primary: '<a class="btn btn-primary" data-primary href="pos.html">' + icon('tablet') + 'POS 열기</a>' }) +
      '<div class="first-line mt-4" data-first-line><label class="sr" for="sales-date">날짜</label><select class="select auto" id="sales-date">' + dates.map(function (d) { return '<option value="' + d + '"' + (d === date ? ' selected' : '') + '>' + UI.date(d) + (d === TODAY ? ' 오늘' : ' ' + UI.dowShort(d)) + '</option>'; }).join('') + '</select>' +
      '<label class="sr" for="sales-pay">결제수단</label><select class="select auto" id="sales-pay"><option value="">결제수단 전체</option>' + Object.keys(UI.PAY).map(function (k) { return '<option value="' + k + '"' + (k === pay ? ' selected' : '') + '>' + UI.PAY[k] + '</option>'; }).join('') + '</select>' +
      '<p class="summary">' + (date === TODAY ? '오늘' : UI.date(date)) + ' <b>' + valid.length + '건</b> · <b>' + won(sum) + '</b>' + (list.length - valid.length ? ' · 결제 취소 ' + (list.length - valid.length) + '건 제외' : '') + '</p></div>' +
      '<div class="table-wrap mt-8">' + UI.table(ORDER_COLS, list.map(function (o) { return orderRow(o); }), { empty: '조건에 맞는 주문이 없습니다 <a class="btn btn-outline" href="#/sales">필터 지우기</a>' }) + '</div>' +
      '<div class="sales-break mt-14"><div><h2 class="sub">결제수단별</h2>' + UI.table([{ label: '결제수단', m: 'main' }, { label: '비중' }, { label: '금액', cls: 'num', m: 'end' }],
        Object.keys(byPay).map(function (k) { var p = byPay[k] / total * 100; return { cells: [UI.PAY[k], '<span class="bar"><span class="bar-track"><span class="bar-fill" style="width:' + p.toFixed(1) + '%"></span></span><span class="bar-num">' + p.toFixed(1) + '%</span></span>', won(byPay[k])], m2: p.toFixed(1) + '%' }; }), {}) + '</div>' +
      '<div><h2 class="sub">시간대별</h2>' + UI.table([{ label: '시간대', m: 'main' }, { label: '매출 막대' }, { label: '주문', cls: 'num' }, { label: '매출', cls: 'num', m: 'end' }],
        Object.keys(hours).sort().map(function (k) { return { cells: [k + '시', '<span class="bar"><span class="bar-track"><span class="bar-fill" style="width:' + (hours[k].s / maxH * 100).toFixed(1) + '%"></span></span></span>', hours[k].n + '건', won(hours[k].s)], m2: hours[k].n + '건' }; }), {}) + '</div></div>');
    function go() { var d = document.getElementById('sales-date').value, p = document.getElementById('sales-pay').value; var q = []; if (d !== TODAY) q.push('d=' + d); if (p) q.push('pay=' + p); location.hash = '#/sales' + (q.length ? '?' + q.join('&') : ''); }
    document.getElementById('sales-date').onchange = go; document.getElementById('sales-pay').onchange = go;
  });
  UI.route(/^\/sales\/(\d+)$/, function (no) {
    var d = UI.params().d || TODAY;
    var o = d === TODAY ? DB.order(SID(), no) : pastOrders(SID(), d).filter(function (x) { return String(x.no) === no; })[0];
    if (!o) return notFound();
    var nItems = o.items.reduce(function (s, it) { return s + it.qty; }, 0);
    var approval = String(48213 + o.no * 37).slice(-6);
    put(UI.pageHead({ back: { href: '#/sales' + (d !== TODAY ? '?d=' + d : ''), label: '매출' }, title: '주문 ' + o.no, badge: UI.statusBadge(o.status),
      under: '<div class="meta-row" data-first-line><span>' + icon('money-bill-wave') + won(o.total) + '</span><span>' + icon('credit-card') + UI.PAY[o.pay] + (o.pay === 'card' ? ' ···· ' + approval.slice(-4) : '') + '</span><span>' + icon('calendar') + UI.date(o.date) + ' ' + o.time + '</span></div>',
      actions: o.status !== 'cancel' && o.date === TODAY ? '<button type="button" class="btn btn-outline" data-cancel-order>결제 취소</button>' : '',
      primary: '<button type="button" class="btn btn-primary" data-primary data-reprint>' + icon('print') + '영수증 재출력</button>' }) +
      '<h2 class="sub mt-12">주문 요약</h2><hr class="hr mt-4"><dl class="dl"><dt>테이블</dt><dd>' + tableLabel(o.table) + '</dd><dt>메뉴</dt><dd>' +
      o.items.map(function (it) { return esc(it.name) + ' × ' + it.qty + (it.opt ? ' <span class="muted">(' + esc(it.opt) + ')</span>' : '') + ' · ' + won(it.price * it.qty); }).join('<br>') + '</dd>' +
      '<dt>수량</dt><dd>' + nItems + '개</dd><dt>요청 사항</dt><dd>' + (o.memo ? esc(o.memo) : '<span class="muted">없음</span>') + '</dd><dt>조리</dt><dd>' +
      (o.startedMin != null ? '시작 ' + DB.hm(o.startedMin) : '대기') + (o.doneMin != null ? ' · 완료 ' + DB.hm(o.doneMin) + ' (' + (o.doneMin - o.min) + '분)' : '') + '</dd><dt>금액</dt><dd>' + won(o.total) + '</dd></dl>' +
      '<h2 class="sub mt-12">결제 정보</h2><hr class="hr mt-4"><dl class="dl"><dt>결제수단</dt><dd>' + UI.PAY[o.pay] + '</dd><dt>승인번호</dt><dd>' + (o.pay === 'cash' ? '현금영수증 ' + approval : approval) + '</dd>' +
      '<dt>결제 시각</dt><dd>' + UI.date(o.date) + ' ' + o.time + '</dd><dt>처리 단말</dt><dd>POS 카운터 1</dd><dt>공급가액 · 부가세</dt><dd>' + won(Math.round(o.total / 1.1)) + ' · ' + won(o.total - Math.round(o.total / 1.1)) + '</dd></dl>');
    var c = document.querySelector('[data-cancel-order]');
    if (c) c.onclick = function () {
      UI.dialog({ title: '결제를 취소할까요?', desc: '주문 ' + o.no + '의 ' + won(o.total) + ' 결제가 취소되고 오늘 매출에서 빠집니다. 주방 화면에서도 사라집니다.',
        actions: [{ label: '돌아가기' }, { label: '결제 취소', kind: 'danger', action: function () { DB.setStatus(SID(), o.no, 'cancel'); UI.toast('주문 ' + o.no + ' 결제를 취소했습니다'); UI.render(true); } }] });
    };
    document.querySelector('[data-reprint]').onclick = function () { UI.toast('영수증을 카운터 1 프린터로 보냈습니다'); };
  });

  /* ---------- 매입 ---------- */
  var IMPORT_ROWS = [
    ['2026-12-20', '한빛식자재', 'i06', 33, 15100, true], ['2026-12-14', '청과 도매', 'i12', 40, 640], ['2026-12-14', '새벽 농산', 'i09', 4, 9400], ['2026-12-16', '동부 정육', 'i11', 2, 21800],
    ['2026-12-18', '유제품 상회', 'i10', 12, 5050], ['2026-12-18', '청과 도매', 'i08', 5, 11200], ['2026-12-19', '한빛식자재', 'i07', 6, 8850], ['2026-12-21', '서해수산', 'i04', 9, 14600],
    ['2026-12-21', '유제품 상회', 'i02', 10, 6900], ['2026-12-21', '청과 도매', 'i05', 3, 9700], ['2026-12-22', '한빛식자재', 'i01', 15, 3250], ['2026-12-22', '새벽 농산', 'i09', 3, 9300]
  ];
  UI.route(/^\/purchases$/, function () {
    var prm = UI.params(); var month = prm.m || '2026-12'; var q = (prm.q || '').trim();
    var all = DB.S.purchases.filter(function (p) { return p.store === SID() && p.date.slice(0, 7) === month; });
    var list = all.filter(function (p) { return !q || (p.itemName + p.vendor + p.memo).indexOf(q) >= 0; })
      .sort(function (a, b) { return b.date < a.date ? -1 : b.date > a.date ? 1 : (+b.id.slice(1) - +a.id.slice(1)); });
    var sum = all.reduce(function (s, p) { return s + p.amount; }, 0);
    var v = put(UI.pageHead({ crumb: crumb('매입'), title: '매입', actions: '<button type="button" class="btn btn-outline" data-import-sheet>' + icon('file-spreadsheet') + '스프레드시트 가져오기</button>',
      primary: '<button type="button" class="btn btn-primary" data-primary data-action="add-purchase">' + icon('plus') + '매입 등록</button>' }) +
      '<div class="first-line mt-4" data-first-line><label class="sr" for="pur-month">월</label><select class="select auto" id="pur-month"><option value="2026-12"' + (month === '2026-12' ? ' selected' : '') + '>2026년 12월</option><option value="2026-11"' + (month === '2026-11' ? ' selected' : '') + '>2026년 11월</option></select>' +
      '<p class="summary">' + (month === '2026-12' ? '이번 달' : '11월') + ' 매입 <b>' + all.length + '건</b> · <b>' + won(sum) + '</b></p>' +
      '<div class="search search-end">' + icon('search') + '<label class="sr" for="pur-q">검색</label><input class="input" id="pur-q" placeholder="품목·거래처 검색" value="' + esc(q) + '"></div></div>' +
      '<div class="table-wrap mt-8">' + UI.table([{ label: '일자', m: 'main' }, { label: '거래처' }, { label: '품목' }, { label: '수량', cls: 'num' }, { label: '단가', cls: 'num' }, { label: '금액', cls: 'num', m: 'end' }, { label: '메모' }],
        list.map(function (p) {
          return { href: '#/purchases/' + p.id, attrs: 'data-purchase-row', cls: p.fresh ? 'flash' : '', cells: [UI.date(p.date), esc(p.vendor), '<span data-purchase-item>' + esc(p.itemName) + '</span>', UI.qty(p.qty) + p.unit, won(p.price), won(p.amount), p.memo ? esc(p.memo) : '<span class="muted">—</span>'],
            m2: esc(p.itemName) + ' ' + UI.qty(p.qty) + p.unit + ' · ' + esc(p.vendor) };
        }), { empty: (q ? '조건에 맞는 매입이 없습니다' : '이 달의 매입이 없습니다') + (q ? ' <a class="btn btn-outline" href="#/purchases">필터 지우기</a>' : '') }) + '</div>');
    DB.S.purchases.forEach(function (p) { if (p.fresh) p.fresh = false; });
    v.querySelector('#pur-month').onchange = function (e) { location.hash = '#/purchases' + (e.target.value !== '2026-12' ? '?m=' + e.target.value : ''); };
    var t; v.querySelector('#pur-q').oninput = function (e) { clearTimeout(t); var val = e.target.value; t = setTimeout(function () { location.hash = '#/purchases' + (val ? '?q=' + encodeURIComponent(val) : ''); setTimeout(function () { var i = document.getElementById('pur-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); }, 350); };
    v.querySelector('[data-action="add-purchase"]').onclick = function () { purchaseDialog(function () { UI.render(true); }); };
    v.querySelector('[data-import-sheet]').onclick = importSheet;
  });
  function importSheet() {
    var inv = DB.S.inv[SID()];
    var rows = IMPORT_ROWS.map(function (r, i) {
      var it = inv.filter(function (x) { return x.id === SID() + '-' + r[2]; })[0] || inv[i % inv.length];
      var dup = DB.S.purchases.some(function (p) { return p.store === SID() && p.date === r[0] && p.item === it.id && p.qty === r[3] && p.price === r[4]; });
      return { date: r[0], vendor: r[1], it: it, qty: r[3], price: r[4], dup: dup };
    });
    UI.dialog({ title: '스프레드시트 가져오기', wide: true, desc: '구글 스프레드시트 「' + ST().short + ' 매입 장부 2026」의 12월 시트에서 12행을 읽었습니다. 이미 있는 행은 빼고 가져옵니다.',
      body: '<div style="max-height:46vh;overflow:auto">' + UI.table([{ label: '가져오기', m: 'ctl' }, { label: '일자', m: 'main' }, { label: '거래처' }, { label: '품목' }, { label: '수량', cls: 'num' }, { label: '금액', cls: 'num', m: 'end' }],
        rows.map(function (r, i) { return { cells: ['<label class="check"><input type="checkbox" data-imp="' + i + '"' + (r.dup ? '' : ' checked') + ' aria-label="' + esc(r.it.name) + ' 가져오기"></label>', UI.date(r.date), esc(r.vendor), esc(r.it.name) + (r.dup ? ' ' + UI.badge('이미 있음', 'neutral') : ''), UI.qty(r.qty) + r.it.unit, won(r.qty * r.price)], m2: esc(r.it.name) + ' · ' + esc(r.vendor) + (r.dup ? ' · 이미 있음' : '') }; }), {}) + '</div>',
      actions: [{ label: '취소' }, { label: '가져오기', kind: 'primary', action: function (el) {
        var n = 0, amt = 0;
        rows.forEach(function (r, i) {
          if (!el.querySelector('[data-imp="' + i + '"]').checked) return;
          DB.S.purchases.push({ id: 'p' + (DB.S.nextPurchase++), store: SID(), date: r.date, vendor: r.vendor, item: r.it.id, itemName: r.it.name, unit: r.it.unit, qty: r.qty, price: r.price, amount: r.qty * r.price, memo: '스프레드시트', fresh: true });
          r.it.base = DB.round1(r.it.base + r.qty); n++; amt += r.qty * r.price;
        });
        DB.save(); UI.toast('스프레드시트에서 ' + n + '건 · ' + won(amt) + '을 가져왔습니다'); UI.render(true);
      } }] });
  }
  UI.route(/^\/purchases\/(p\d+)$/, function (id) {
    var p = DB.S.purchases.filter(function (x) { return x.id === id && x.store === SID(); })[0]; if (!p) return notFound();
    put(UI.pageHead({ back: { href: '#/purchases', label: '매입' }, title: p.itemName + ' 매입', badge: UI.badge(UI.date(p.date), 'neutral'),
      under: '<div class="meta-row" data-first-line><span>' + icon('money-bill-wave') + won(p.amount) + '</span><span>' + icon('truck-side') + esc(p.vendor) + '</span><span>' + icon('calendar') + UI.date(p.date) + '</span></div>',
      actions: '<button type="button" class="btn btn-outline" data-del>삭제</button>', primary: '<a class="btn btn-primary" data-primary href="#/inventory">' + icon('box-open') + '재고에서 보기</a>' }) +
      '<h2 class="sub mt-12">매입 내용</h2><hr class="hr mt-4"><dl class="dl"><dt>품목</dt><dd>' + esc(p.itemName) + '</dd><dt>수량</dt><dd>' + UI.qty(p.qty) + p.unit + '</dd><dt>단가</dt><dd>' + won(p.price) + '</dd><dt>금액</dt><dd>' + won(p.amount) + '</dd><dt>거래처</dt><dd>' + esc(p.vendor) + '</dd><dt>메모</dt><dd>' + (p.memo ? esc(p.memo) : '<span class="muted">없음</span>') + '</dd><dt>입력</dt><dd>' + (p.memo === '스프레드시트' ? '스프레드시트 가져오기' : '직접 입력') + ' · 김다은</dd></dl>');
    document.querySelector('[data-del]').onclick = function () {
      UI.dialog({ title: '매입을 삭제할까요?', desc: p.itemName + ' ' + UI.qty(p.qty) + p.unit + ' 매입을 지우고 재고 수량에서 같은 양을 뺍니다.', actions: [{ label: '취소' }, { label: '삭제', kind: 'danger', action: function () {
        var it = DB.S.inv[SID()].filter(function (x) { return x.id === p.item; })[0]; if (it) it.base = DB.round1(it.base - p.qty);
        DB.S.purchases = DB.S.purchases.filter(function (x) { return x.id !== p.id; }); DB.save(); UI.toast('매입을 삭제했습니다'); location.hash = '#/purchases';
      } }] });
    };
  });

  /* ---------- 재고 ---------- */
  UI.route(/^\/inventory$/, function () {
    var prm = UI.params(); var f = prm.f || 'all'; var q = (prm.q || '').trim();
    var inv = DB.inv(SID()); var low = inv.filter(function (i) { return i.low; }).length;
    var list = inv.filter(function (i) { return (f === 'all' || (f === 'low' ? i.low : !i.low)) && (!q || i.name.indexOf(q) >= 0); });
    var v = put(UI.pageHead({ crumb: crumb('재고'), title: '재고', primary: '<button type="button" class="btn btn-primary" data-primary data-save-count>' + icon('check') + '실사 저장</button>' }) +
      '<div class="first-line mt-4" data-first-line><div class="seg" role="group" aria-label="재고 상태">' +
      [['all', '전체', inv.length], ['low', '부족', low], ['ok', '정상', inv.length - low]].map(function (c) { return '<button type="button" class="chip" aria-pressed="' + (f === c[0]) + '" data-f="' + c[0] + '">' + c[1] + ' <span class="n">' + c[2] + '</span></button>'; }).join('') +
      '</div><div class="search search-end">' + icon('search') + '<label class="sr" for="inv-q">품목 검색</label><input class="input" id="inv-q" placeholder="품목 검색" value="' + esc(q) + '"></div></div>' +
      '<p class="summary mt-4">' + (SID() === 's1' ? '현재 수량 = 마지막 실사 + 매입 − 오늘 POS 판매 차감(메뉴별 사용량 기준)' : '현재 수량 = 마지막 실사 + 매입') + '</p>' +
      '<div class="table-wrap mt-4">' + UI.table([{ label: '품목', m: 'main' }, { label: '단위' }, { label: '현재 수량', cls: 'num', m: 'end' }, { label: '적정 수량', cls: 'num' }, { label: '오늘 판매 차감', cls: 'num' }, { label: '실사 입력', m: 'ctl' }, { label: '상태', m: 'end' }],
        list.map(function (i) {
          return { attrs: 'data-inv-row="' + i.id + '"', cells: [esc(i.name), esc(i.unit), UI.qty(i.qty), UI.qty(i.par), i.used ? '−' + UI.qty(i.used) : '<span class="muted">0</span>',
            '<label class="sr" for="cnt-' + i.id + '">' + esc(i.name) + ' 실사 수량</label><input class="input count-in" id="cnt-' + i.id + '" data-count="' + i.id + '" type="number" inputmode="decimal" step="0.1" min="0" placeholder="' + UI.qty(i.qty) + '">',
            '<span class="badge ' + (i.low ? 'b-warn' : 'b-good') + '" data-badge data-stock-status="' + (i.low ? 'low' : 'ok') + '">' + (i.low ? '부족' : '정상') + '</span>'],
            m2: '적정 ' + UI.qty(i.par) + i.unit + (i.used ? ' · 오늘 차감 −' + UI.qty(i.used) + i.unit : '') };
        }), { empty: '조건에 맞는 품목이 없습니다 <a class="btn btn-outline" href="#/inventory">필터 지우기</a>' }) + '</div>');
    v.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function () { var x = b.getAttribute('data-f'); location.hash = '#/inventory' + (x !== 'all' ? '?f=' + x : ''); }; });
    var t; v.querySelector('#inv-q').oninput = function (e) { clearTimeout(t); var val = e.target.value; t = setTimeout(function () { location.hash = '#/inventory' + (val ? '?q=' + encodeURIComponent(val) : ''); setTimeout(function () { var i = document.getElementById('inv-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); }, 350); };
    v.querySelector('[data-save-count]').onclick = function () {
      var n = 0;
      v.querySelectorAll('[data-count]').forEach(function (inp) { if (inp.value !== '' && parseFloat(inp.value) >= 0) { DB.setCount(SID(), inp.getAttribute('data-count'), parseFloat(inp.value)); n++; } });
      if (!n) { UI.toast('바뀐 실사 수량이 없습니다 · 입력칸에 센 수량을 적으세요'); return; }
      DB.save(); UI.toast('실사 ' + n + '품목을 저장했습니다'); UI.render(true);
    };
  });

  /* ---------- 직원 ---------- */
  UI.route(/^\/staff$/, function () {
    var prm = UI.params(); var q = (prm.q || '').trim(); var type = prm.t || '';
    var all = DB.staffOf(SID());
    var list = all.filter(function (s) { return (!q || s.name.indexOf(q) >= 0 || s.role.indexOf(q) >= 0) && (!type || s.type === type); });
    var pend = all.filter(function (s) { return DB.S.contracts[s.id] && DB.S.contracts[s.id].status === 'pending'; }).length;
    var v = put(UI.pageHead({ crumb: crumb('직원'), title: '직원', primary: '<button type="button" class="btn btn-primary" data-primary data-add-staff>' + icon('user-add') + '직원 등록</button>' }) +
      '<div class="first-line mt-4" data-first-line><p class="summary">재직 <b>' + all.length + '명</b> · 계약 서명 대기 <b>' + pend + '건</b></p>' +
      '<label class="sr" for="staff-type">고용 형태</label><select class="select auto" id="staff-type" style="margin-left:auto"><option value="">고용 형태 전체</option><option' + (type === '정규직' ? ' selected' : '') + '>정규직</option><option' + (type === '시급제' ? ' selected' : '') + '>시급제</option></select>' +
      '<div class="search" style="min-width:220px">' + icon('search') + '<label class="sr" for="staff-q">이름 검색</label><input class="input" id="staff-q" placeholder="이름·직무 검색" value="' + esc(q) + '"></div></div>' +
      '<div class="table-wrap mt-8">' + UI.table([{ label: '이름', m: 'main' }, { label: '직무' }, { label: '고용 형태' }, { label: '입사일' }, { label: '연락처' }, { label: '계약 상태', m: 'end' }],
        list.map(function (s) {
          var c = UI.CONTRACT[(DB.S.contracts[s.id] || {}).status || 'draft'];
          return { href: '#/staff/' + s.id, attrs: 'data-staff-row', cls: s.fresh ? 'flash' : '', cells: ['<span class="cell-flex">' + UI.ini(s.name) + esc(s.name) + '</span>', esc(s.role), esc(s.type), UI.dateY(s.joined), '<span class="muted">' + esc(s.phone) + '</span>', UI.badge(c[0], c[1])],
            m2: esc(s.role) + ' · ' + esc(s.type) + ' · ' + esc(s.phone) };
        }), { empty: '조건에 맞는 직원이 없습니다 <a class="btn btn-outline" href="#/staff">필터 지우기</a>' }) + '</div>');
    DB.S.staff.forEach(function (s) { if (s.fresh) s.fresh = false; });
    v.querySelector('#staff-type').onchange = function (e) { location.hash = '#/staff' + (e.target.value ? '?t=' + encodeURIComponent(e.target.value) : ''); };
    var t; v.querySelector('#staff-q').oninput = function (e) { clearTimeout(t); var val = e.target.value; t = setTimeout(function () { location.hash = '#/staff' + (val ? '?q=' + encodeURIComponent(val) : ''); setTimeout(function () { var i = document.getElementById('staff-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); }, 350); };
    v.querySelector('[data-add-staff]').onclick = function () {
      UI.dialog({ title: '직원 등록', desc: '등록하면 직원 목록에 추가되고, 근로계약서를 바로 작성할 수 있습니다.',
        body: '<div class="field"><label class="label" for="ns-name">이름</label><input class="input" id="ns-name" placeholder="예: 권다온"><p class="err"></p></div>' +
          '<div class="grid2 mt-8"><div class="field"><label class="label" for="ns-role">직무</label><select class="select" id="ns-role"><option>홀</option><option>조리</option><option>카운터</option><option>주방장</option><option>점장</option></select></div>' +
          '<div class="field" style="margin-top:0"><label class="label" for="ns-type">고용 형태</label><select class="select" id="ns-type"><option>시급제</option><option>정규직</option></select></div></div>' +
          '<div class="grid2 mt-8"><div class="field"><label class="label" for="ns-pay">시급(원)</label><input class="input" id="ns-pay" type="number" value="10320" min="0"><p class="err"></p></div>' +
          '<div class="field" style="margin-top:0"><label class="label" for="ns-joined">입사일</label>' + UI.dateSel('ns-joined', '2026-12-28', '2026-12-15', 40) + '</div></div>' +
          '<div class="field mt-8"><label class="label" for="ns-phone">연락처</label><input class="input" id="ns-phone" inputmode="tel" placeholder="010-0000-0000"><p class="err"></p></div>',
        onOpen: function (el) { el.querySelector('#ns-type').onchange = function (e) { el.querySelector('label[for=ns-pay]').textContent = e.target.value === '정규직' ? '월급(원)' : '시급(원)'; el.querySelector('#ns-pay').value = e.target.value === '정규직' ? 2850000 : 10320; }; },
        actions: [{ label: '취소' }, { label: '등록', kind: 'primary', action: function (el) {
          var ok = UI.req(el.querySelector('#ns-name'), '이름을 입력하세요');
          ok = UI.req(el.querySelector('#ns-pay'), '10,030원 이상 입력', function (x) { return parseFloat(x) >= 10030; }) && ok;
          ok = UI.req(el.querySelector('#ns-phone'), '연락처를 입력하세요') && ok;
          if (!ok) return false;
          var n = DB.staffOf(SID()).length + 1; var id; do { id = 'st-' + SID() + '-' + DB.pad(n++); } while (DB.person(id));
          var s = { id: id, store: SID(), name: el.querySelector('#ns-name').value.trim(), role: el.querySelector('#ns-role').value, type: el.querySelector('#ns-type').value, joined: el.querySelector('#ns-joined').value || '2026-12-28', pay: Math.round(parseFloat(el.querySelector('#ns-pay').value)), contract: 'draft', phone: el.querySelector('#ns-phone').value.trim(), fresh: true };
          DB.S.staff.push(s);
          DB.S.contracts[id] = { status: 'draft', place: ST().name, duty: s.role, wage: s.pay, wageType: s.type === '정규직' ? '월급' : '시급', days: s.type === '정규직' ? '주 5일' : '주 4~5일(근무표에 따름)', start: s.joined, end: s.type === '정규직' ? '기간 정함 없음' : '2027-06-30', sentAt: null };
          DB.save(); UI.toast(s.name + ' 님을 등록했습니다 · 근로계약서를 작성하세요'); UI.render(true);
        } }] });
    };
  });
  UI.route(/^\/staff\/(st-[\w-]+)$/, function (id) {
    var s = DB.person(id); if (!s || s.store !== SID()) return notFound();
    var tab = UI.params().tab || 'info'; var c = DB.S.contracts[id] || { status: 'draft' }; var cb = UI.CONTRACT[c.status];
    var att = DB.S.attendance.filter(function (a) { return a.staff === id; });
    var monthH = att.reduce(function (h, a) { return h + hoursOf(a); }, 0);
    var tabs = [['info', '기본 정보'], ['contract', '근로계약서'], ['attendance', '근태']];
    var body = '';
    if (tab === 'info') {
      body = '<dl class="dl mt-4"><dt>이름</dt><dd>' + esc(s.name) + '</dd><dt>직무</dt><dd>' + esc(s.role) + '</dd><dt>고용 형태</dt><dd>' + esc(s.type) + '</dd><dt>' + (s.type === '정규직' ? '월급' : '시급') + '</dt><dd>' + won(s.pay) + '</dd>' +
        '<dt>입사일</dt><dd>' + UI.dateY(s.joined) + '</dd><dt>연락처</dt><dd>' + esc(s.phone) + '</dd><dt>이번 달 근무</dt><dd>' + UI.qty(monthH) + '시간 · ' + att.length + '일</dd></dl>';
    } else if (tab === 'contract') {
      body = '<dl class="dl mt-4"><dt>상태</dt><dd>' + UI.badge(cb[0], cb[1]) + (c.sentAt ? ' <span class="muted">' + UI.date(c.sentAt) + ' 서명 요청</span>' : '') + (c.signedAt ? ' <span class="muted">' + UI.date(c.signedAt) + ' 서명</span>' : '') + '</dd>' +
        '<dt>근무 장소</dt><dd>' + esc(c.place || ST().name) + '</dd><dt>업무</dt><dd>' + esc(c.duty || s.role) + '</dd><dt>임금</dt><dd>' + esc(c.wageType || '') + ' ' + won(c.wage || s.pay) + '</dd>' +
        '<dt>근무일</dt><dd>' + esc(c.days || '') + '</dd><dt>계약 기간</dt><dd>' + (c.start ? UI.dateY(c.start) : '') + ' – ' + (c.end && c.end.indexOf('-') > 0 ? UI.dateY(c.end) : esc(c.end || '')) + '</dd><dt>양식</dt><dd>고용노동부 표준근로계약서(' + (s.type === '정규직' ? '기간의 정함이 없는 경우' : '단시간근로자') + ')</dd></dl>' +
        '<div class="head-actions mt-6">' + (c.status === 'pending' ? '<button type="button" class="btn btn-outline" data-resend>서명 요청 다시 보내기</button><button type="button" class="btn btn-outline" data-signed>' + icon('check') + '서명 완료로 표시</button>' : '') + '</div>';
    } else {
      body = '<div class="table-wrap">' + UI.table([{ label: '날짜', m: 'main' }, { label: '예정' }, { label: '출근' }, { label: '퇴근' }, { label: '근무시간', cls: 'num', m: 'end' }, { label: '상태', m: 'end' }],
        att.slice().reverse().map(function (a) { return { cells: [UI.date(a.date) + ' ' + UI.dowShort(a.date), a.sched, a.in || '—', a.out || '—', a.out ? UI.qty(hoursOf(a)) + '시간' : '—', attBadge(a)], m2: a.sched + ' · ' + (a.in || '—') + '–' + (a.out || '—') }; }), { empty: '이번 달 근태 기록이 없습니다' }) + '</div>';
    }
    var v = put(UI.pageHead({ back: { href: '#/staff', label: '직원' }, title: s.name, badge: UI.badge(cb[0], cb[1]),
      under: '<div class="meta-row" data-first-line><span>' + icon('user') + esc(s.role) + '</span><span>' + icon('document') + esc(s.type) + '</span><span>' + icon('calendar') + UI.dateY(s.joined) + ' 입사</span></div>',
      actions: '<button type="button" class="btn btn-outline" data-del-staff>퇴사 처리</button>', primary: '<button type="button" class="btn btn-primary" data-primary data-write-contract>' + icon('file-signature') + '근로계약서 작성</button>' }) +
      '<div class="tabs mt-10" role="tablist">' + tabs.map(function (t) { return '<a class="tab" role="tab" href="#/staff/' + id + (t[0] === 'info' ? '' : '?tab=' + t[0]) + '" aria-selected="' + (t[0] === tab) + '">' + t[1] + '</a>'; }).join('') + '</div>' + body);
    v.querySelector('[data-write-contract]').onclick = function () { contractDialog(s); };
    var rs = v.querySelector('[data-resend]'); if (rs) rs.onclick = function () { c.sentAt = TODAY; DB.save(); UI.toast(s.name + ' 님 휴대폰으로 서명 요청을 다시 보냈습니다'); UI.render(true); };
    var sg = v.querySelector('[data-signed]'); if (sg) sg.onclick = function () { c.status = 'signed'; c.signedAt = TODAY; s.contract = 'signed'; DB.save(); UI.toast('근로계약서 서명 완료로 표시했습니다'); UI.render(true); };
    v.querySelector('[data-del-staff]').onclick = function () {
      UI.dialog({ title: s.name + ' 님을 퇴사 처리할까요?', desc: '직원 목록과 다음 주 근무표에서 빠집니다. 지난 근태·급여 기록은 남습니다.', actions: [{ label: '취소' }, { label: '퇴사 처리', kind: 'danger', action: function () {
        DB.S.staff = DB.S.staff.filter(function (x) { return x.id !== id; }); DB.S.shifts = DB.S.shifts.filter(function (x) { return x.staff !== id; }); DB.save(); UI.toast(s.name + ' 님을 퇴사 처리했습니다'); location.hash = '#/staff';
      } }] });
    };
  });
  function contractDialog(s) {
    var c = DB.S.contracts[s.id] || {};
    UI.dialog({ title: '근로계약서 작성', desc: '표준근로계약서 항목을 채우고 서명을 요청하면 직원 휴대폰으로 서명 링크가 문자로 갑니다.',
      body: '<div class="field"><label class="label" for="ct-place">근무 장소</label><input class="input" id="ct-place" value="' + esc(c.place || ST().name) + '"></div>' +
        '<div class="grid2 mt-8"><div class="field"><label class="label" for="ct-duty">업무</label><input class="input" id="ct-duty" value="' + esc(c.duty || s.role) + '"></div>' +
        '<div class="field" style="margin-top:0"><label class="label" for="ct-wage">' + (s.type === '정규직' ? '월급' : '시급') + '(원)</label><input class="input" id="ct-wage" type="number" value="' + (c.wage || s.pay) + '"><p class="err"></p></div></div>' +
        '<div class="grid2 mt-8"><div class="field"><label class="label" for="ct-days">근무일</label><input class="input" id="ct-days" value="' + esc(c.days || '주 5일') + '"></div>' +
        '<div class="field" style="margin-top:0"><label class="label" for="ct-hours">근무 시간</label><input class="input" id="ct-hours" value="근무표에 따름(휴게 1시간)"></div></div>' +
        '<div class="grid2 mt-8"><div class="field"><label class="label" for="ct-start">계약 시작</label>' + UI.dateSel('ct-start', '2027-01-01', '2026-12-22', 41) + '</div>' +
        '<div class="field" style="margin-top:0"><label class="label" for="ct-end">계약 끝</label>' + UI.dateSel('ct-end', s.type === '정규직' ? '' : '2027-12-31', '2027-12-01', 31, '<option value=""' + (s.type === '정규직' ? ' selected' : '') + '>기간 정함 없음</option><option value="2027-06-30">2027년 6월 30일 (수)</option>') + '</div></div>',
      actions: [{ label: '취소' }, { label: '서명 요청', kind: 'primary', action: function (el) {
        if (!UI.req(el.querySelector('#ct-wage'), '10,030원 이상 입력', function (x) { return parseFloat(x) >= 10030; })) return false;
        DB.S.contracts[s.id] = { status: 'pending', place: el.querySelector('#ct-place').value, duty: el.querySelector('#ct-duty').value, wage: Math.round(parseFloat(el.querySelector('#ct-wage').value)),
          wageType: s.type === '정규직' ? '월급' : '시급', days: el.querySelector('#ct-days').value, start: el.querySelector('#ct-start').value, end: el.querySelector('#ct-end').value || '기간 정함 없음', sentAt: TODAY };
        s.contract = 'pending'; DB.save(); UI.toast(s.name + ' 님에게 서명 요청을 보냈습니다 · 서명 대기'); location.hash = '#/staff/' + s.id + '?tab=contract'; UI.render(true);
      } }] });
  }

  /* ---------- 근무표(다안) ---------- */
  function weekShifts() { return DB.S.shifts.filter(function (s) { return s.store === SID(); }); }
  function leavesOf() { return DB.S.leaves.filter(function (l) { return l.store === SID(); }); }
  function leaveOn(staff, date) { return leavesOf().filter(function (l) { return l.staff === staff && l.date === date && l.status === 'approved'; })[0]; }
  function shiftDialog(o) {
    o = o || {}; var staff = DB.staffOf(SID()); var ex = o.shift;
    UI.dialog({ title: ex ? '근무 수정' : '근무 추가', desc: ex ? '' : '근무를 추가하면 근무표와 인건비 추정에 바로 반영됩니다.',
      body: '<div class="field"><label class="label" for="sh-staff">직원</label><select class="select" id="sh-staff">' + staff.map(function (s) { return '<option value="' + s.id + '"' + ((ex ? ex.staff : o.staff) === s.id ? ' selected' : '') + '>' + esc(s.name) + ' · ' + esc(s.role) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field mt-8"><label class="label" for="sh-date">날짜</label><select class="select" id="sh-date">' + DB.WEEK_DAYS.map(function (d) { return '<option value="' + d + '"' + ((ex ? ex.date : o.date) === d ? ' selected' : '') + '>' + UI.dateDow(d) + '</option>'; }).join('') + '</select></div>' +
        '<div class="grid2 mt-8"><div class="field"><label class="label" for="sh-start">시작</label>' + UI.timeSel('sh-start', (ex ? ex.start : (o.start || '11:00'))) + '</div>' +
        '<div class="field" style="margin-top:0"><label class="label" for="sh-end">끝</label>' + UI.timeSel('sh-end', (ex ? ex.end : (o.end || '16:00'))) + '<p class="err"></p></div></div>',
      actions: (ex ? [{ label: '근무 삭제', attrs: 'style="margin-right:auto"', action: function () {
        setTimeout(function () { UI.dialog({ title: '근무를 삭제할까요?', desc: (DB.person(ex.staff) || {}).name + ' · ' + UI.dateDow(ex.date) + ' ' + ex.start + '–' + ex.end, actions: [{ label: '취소' }, { label: '삭제', kind: 'danger', action: function () { DB.S.shifts = DB.S.shifts.filter(function (x) { return x.id !== ex.id; }); DB.save(); UI.toast('근무를 삭제했습니다'); UI.render(true); } }] }); }, 0);
      } }] : []).concat([{ label: '취소' }, { label: '저장', kind: 'primary', attrs: 'data-action="save-shift"', action: function (el) {
        var sid = el.querySelector('#sh-staff').value, d = el.querySelector('#sh-date').value, a = el.querySelector('#sh-start').value, b = el.querySelector('#sh-end').value;
        var endEl = el.querySelector('#sh-end');
        if (!UI.req(endEl, '끝나는 시각은 시작보다 늦어야 합니다', function (x) { return x > el.querySelector('#sh-start').value; })) return false;
        var clash = DB.S.shifts.some(function (x) { return x.staff === sid && x.date === d && (!ex || x.id !== ex.id) && x.start < b && x.end > a; });
        if (clash) { UI.req(endEl, '같은 날 겹치는 근무가 있습니다', function () { return false; }); return false; }
        if (ex) { ex.staff = sid; ex.date = d; ex.start = a; ex.end = b; } else DB.S.shifts.push({ id: 'sh' + (DB.S.nextShift++), store: SID(), staff: sid, date: d, start: a, end: b, fresh: true });
        DB.save(); UI.toast((DB.person(sid) || {}).name + ' · ' + UI.date(d) + ' ' + a + '–' + b + ' 근무를 저장했습니다'); UI.render(true);
      } }]) });
  }
  function leaveAct(id, ok) {
    var l = DB.S.leaves.filter(function (x) { return x.id === id; })[0]; if (!l) return;
    var p = DB.person(l.staff);
    if (!ok) { l.status = 'rejected'; DB.save(); UI.toast(p.name + ' 님 휴가 신청을 반려했습니다'); UI.render(true); return; }
    l.status = 'approved';
    var removed = DB.S.shifts.filter(function (s) { return s.staff === l.staff && s.date === l.date; });
    if (l.kind.indexOf('반차') < 0) DB.S.shifts = DB.S.shifts.filter(function (s) { return !(s.staff === l.staff && s.date === l.date); });
    else removed.forEach(function (s) { if (s.end > '14:00') s.end = s.start < '14:00' ? '14:00' : s.end; });
    DB.save(); UI.toast(p.name + ' 님 ' + UI.date(l.date) + ' ' + l.kind + ' 승인 · 근무표에 휴가로 표시했습니다'); UI.render(true);
  }
  function shiftyImport() {
    var staff = DB.staffOf(SID()); var sh = weekShifts();
    var cand = [];
    // 빈 칸 중 일부를 시프티 근무로 채움(샘플)
    staff.slice(3).forEach(function (p, i) {
      DB.WEEK_DAYS.forEach(function (d, j) {
        if (cand.length >= 6 || (i + j) % 4) return;
        if (sh.some(function (s) { return s.staff === p.id && s.date === d; }) || leaveOn(p.id, d)) return;
        cand.push({ staff: p, date: d, start: j % 2 ? '17:00' : '11:00', end: j % 2 ? '22:00' : '16:00' });
      });
    });
    var first = sh[0]; if (first) cand.push({ staff: DB.person(first.staff), date: first.date, start: first.start, end: first.end, dup: true });
    UI.dialog({ title: '시프티에서 가져오기', wide: true, desc: '시프티 내보내기 파일 「' + ST().short + '_근무_12월4주.xlsx」에서 ' + cand.length + '건을 읽었습니다. 이미 있는 근무는 빼고 가져옵니다.',
      body: UI.table([{ label: '가져오기', m: 'ctl' }, { label: '직원', m: 'main' }, { label: '날짜' }, { label: '시간', m: 'end' }],
        cand.map(function (c, i) { return { cells: ['<label class="check"><input type="checkbox" data-sf="' + i + '"' + (c.dup ? '' : ' checked') + ' aria-label="' + esc(c.staff.name) + ' ' + UI.date(c.date) + ' 가져오기"></label>', esc(c.staff.name) + (c.dup ? ' ' + UI.badge('이미 있음', 'neutral') : ''), UI.dateDow(c.date), c.start + '–' + c.end], m2: UI.dateDow(c.date) }; }), {}),
      actions: [{ label: '취소' }, { label: '가져오기', kind: 'primary', action: function (el) {
        var n = 0;
        cand.forEach(function (c, i) { if (!el.querySelector('[data-sf="' + i + '"]').checked) return; if (DB.S.shifts.some(function (s) { return s.staff === c.staff.id && s.date === c.date && s.start === c.start; })) return; DB.S.shifts.push({ id: 'sh' + (DB.S.nextShift++), store: SID(), staff: c.staff.id, date: c.date, start: c.start, end: c.end, fresh: true }); n++; });
        DB.save(); UI.toast('시프티에서 근무 ' + n + '건을 가져왔습니다'); UI.render(true);
      } }] });
  }
  function leaveTable() {
    var ls = leavesOf().slice().sort(function (a, b) { return (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || (a.date < b.date ? -1 : 1); });
    var LS = { pending: ['승인 대기', 'warn'], approved: ['승인', 'good'], rejected: ['반려', 'bad'] };
    return UI.table([{ label: '신청자', m: 'main' }, { label: '날짜' }, { label: '종류' }, { label: '사유' }, { label: '신청일' }, { label: '상태', m: 'end' }, { label: '처리', m: 'ctl' }],
      ls.map(function (l) {
        var p = DB.person(l.staff) || { name: '—' };
        return { attrs: 'data-leave-row="' + l.id + '"', cells: ['<span class="cell-flex">' + UI.ini(p.name) + esc(p.name) + '</span>', UI.dateDow(l.date), esc(l.kind), esc(l.reason), '<span class="muted">' + UI.date(l.asked) + '</span>', UI.badge(LS[l.status][0], LS[l.status][1]),
          l.status === 'pending' ? '<span class="head-actions" style="gap:12px;flex-wrap:nowrap"><button type="button" class="btn btn-outline" data-leave-no="' + l.id + '">반려</button><button type="button" class="btn btn-primary" data-leave-ok="' + l.id + '">승인</button></span>' : '<span class="muted">처리됨</span>'],
          m2: UI.dateDow(l.date) + ' · ' + esc(l.kind) + ' · ' + esc(l.reason) };
      }), { empty: '휴가 신청이 없습니다' });
  }
  function bindSchedule(v) {
    v.querySelectorAll('[data-add-cell]').forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-add-cell').split('|'); shiftDialog({ staff: p[0], date: p[1], start: p[2], end: p[3] }); }; });
    v.querySelectorAll('[data-shift]').forEach(function (b) { b.onclick = function () { var s = DB.S.shifts.filter(function (x) { return x.id === b.getAttribute('data-shift'); })[0]; if (s) shiftDialog({ shift: s }); }; });
    v.querySelectorAll('[data-leave-ok]').forEach(function (b) { b.onclick = function () { leaveAct(b.getAttribute('data-leave-ok'), true); }; });
    v.querySelectorAll('[data-leave-no]').forEach(function (b) { b.onclick = function () { UI.dialog({ title: '휴가 신청을 반려할까요?', desc: '신청자에게 반려 알림이 갑니다.', actions: [{ label: '취소' }, { label: '반려', kind: 'danger', action: function () { leaveAct(b.getAttribute('data-leave-no'), false); } }] }); }; });
    v.querySelectorAll('[data-day]').forEach(function (b) { b.onclick = function () { location.hash = '#/schedule?day=' + b.getAttribute('data-day'); }; });
    var a = v.querySelector('[data-add-shift]'); if (a) a.onclick = function () { shiftDialog({ date: UI.params().day || TODAY }); };
    var s = v.querySelector('[data-shifty]'); if (s) s.onclick = shiftyImport;
    DB.S.shifts.forEach(function (x) { if (x.fresh) x.fresh = false; });
  }
  function schedHead(view) {
    var pend = leavesOf().filter(function (l) { return l.status === 'pending'; }).length;
    return UI.pageHead({ crumb: crumb('근무표'), title: '근무표', actions: '<button type="button" class="btn btn-outline" data-shifty>' + icon('file-import') + '시프티에서 가져오기</button>',
      primary: '<button type="button" class="btn btn-primary" data-primary data-add-shift>' + icon('plus') + '근무 추가</button>' }) +
      '<div class="first-line mt-4" data-first-line><span class="week-nav"><span class="strong">12월 22일 – 28일</span> <span class="muted">이번 주</span></span>' +
      (pend ? '<span class="badge b-warn" data-badge>휴가 신청 대기 ' + pend + '건</span>' : '<span class="badge b-good" data-badge>휴가 신청 처리 완료</span>') +
      '<span class="seg sched-view" role="group" aria-label="보기">' + [['day', '하루'], ['week', '주간']].map(function (c) { return '<button type="button" class="chip" aria-pressed="' + (view === c[0]) + '" data-view="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</span></div>';
  }
  function dayStats(d) {
    var ss = weekShifts().filter(function (s) { return s.date === d; });
    return { n: ss.length, h: ss.reduce(function (a, s) { return a + shiftHours(s); }, 0), cost: ss.reduce(function (a, s) { return a + laborOf(s); }, 0) };
  }
  /* 그날 이 직원의 휴가(승인·대기). 반려는 표시하지 않는다 */
  function leaveAny(staff, date) { return leavesOf().filter(function (l) { return l.staff === staff && l.date === date && l.status !== 'rejected'; })[0]; }
  function leaveBadge(l) { return l ? UI.badge(l.status === 'pending' ? l.kind + ' 대기' : l.kind, l.status === 'pending' ? 'warn' : 'neutral') : ''; }
  function leavesOnDay(d) { return leavesOf().filter(function (l) { return l.date === d && l.status !== 'rejected'; }).length; }
  function personCell(p, lv) { return UI.ini(p.name) + '<span class="sb-who"><span class="sb-nm"><span class="strong">' + esc(p.name) + '</span>' + leaveBadge(lv) + '</span><span class="muted sa-role">' + esc(p.role) + '</span></span>'; }

  /* 주간 보기: 직원 × 요일 표(390은 날짜별 요약 행) */
  function scheduleWeek() {
    var staff = DB.staffOf(SID()); var sh = weekShifts(); var days = DB.WEEK_DAYS;
    var h = '<div class="sa-wrap mt-8 hide-sm"><table class="tbl sa-tbl"><thead><tr><th scope="col">직원</th>' + days.map(function (d) { return '<th scope="col" class="sa-day' + (d === TODAY ? ' is-today' : '') + '">' + UI.date(d).replace('12월 ', '') + ' ' + UI.dowShort(d) + (d === TODAY ? ' <span class="badge b-dark">오늘</span>' : '') + '</th>'; }).join('') + '<th scope="col" class="num">주간</th></tr></thead><tbody>';
    staff.forEach(function (p) {
      var tot = 0;
      h += '<tr><th scope="row" class="sa-name"><span class="cell-flex">' + UI.ini(p.name) + '<span><span class="strong">' + esc(p.name) + '</span><span class="muted sa-role">' + esc(p.role) + '</span></span></span></th>';
      days.forEach(function (d) {
        var s = sh.filter(function (x) { return x.staff === p.id && x.date === d; })[0]; var lv = leaveAny(p.id, d);
        h += '<td class="sa-cell' + (d === TODAY ? ' is-today' : '') + '">';
        if (s) { tot += shiftHours(s); h += '<button type="button" class="sa-shift' + (s.fresh ? ' flash' : '') + '" data-shift="' + s.id + '" aria-label="' + esc(p.name) + ' ' + UI.date(d) + ' ' + s.start + '–' + s.end + ' 수정"><span>' + s.start + '–' + s.end + '</span>' + leaveBadge(lv) + '</button>'; }
        else if (lv) h += '<span class="sa-leave">' + leaveBadge(lv) + '</span>';
        else h += '<button type="button" class="sa-add" data-add-cell="' + p.id + '|' + d + '" aria-label="' + esc(p.name) + ' ' + UI.date(d) + ' 근무 추가">' + icon('plus', 'i-16') + '</button>';
        h += '</td>';
      });
      h += '<td class="num">' + UI.qty(tot) + '시간</td></tr>';
    });
    h += '</tbody><tfoot><tr><th scope="row">근무 인원</th>' + days.map(function (d) { return '<td class="num">' + dayStats(d).n + '명</td>'; }).join('') + '<td></td></tr>' +
      '<tr><th scope="row">인건비 추정</th>' + days.map(function (d) { return '<td class="num">' + won(dayStats(d).cost) + '</td>'; }).join('') + '<td class="num strong">' + won(days.reduce(function (a, d) { return a + dayStats(d).cost; }, 0)) + '</td></tr></tfoot></table></div>';
    h += '<ul class="sw-days only-sm mt-6">' + days.map(function (d) {
      var ds = dayStats(d); var names = sh.filter(function (s) { return s.date === d; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; }).map(function (s) { return (DB.person(s.staff) || {}).name; });
      var lv = leavesOnDay(d);
      return '<li><button type="button" class="sw-day" data-day="' + d + '"><span class="row-between"><span class="strong">' + UI.date(d) + ' ' + UI.dowShort(d) + (d === TODAY ? ' <span class="badge b-dark">오늘</span>' : '') + '</span><span class="num">' + won(ds.cost) + '</span></span>' +
        '<span class="muted">' + ds.n + '명 · ' + UI.qty(ds.h) + '시간' + (lv ? ' · 휴가 ' + lv + '명' : '') + '</span><span class="sw-names">' + names.map(esc).join(', ') + '</span></button></li>';
    }).join('') + '</ul>';
    h += '<h2 class="sub mt-14">휴가 신청</h2><div class="table-wrap">' + leaveTable() + '</div>';
    return h;
  }
  /* 하루 보기: 날짜 탭 + 시간 막대 + 오른쪽 휴가 신청·주간 요약 */
  function scheduleDay() {
    var staff = DB.staffOf(SID()); var day = UI.params().day || TODAY; var sh = weekShifts().filter(function (s) { return s.date === day; });
    var H0 = 9, H1 = 23, span = (H1 - H0) * 60; function x(t) { return ((DB.toMin(t) - H0 * 60) / span * 100).toFixed(2); }
    var ds = dayStats(day);
    var h = '<div class="tabs sb-days mt-8" role="tablist" aria-label="날짜">' + DB.WEEK_DAYS.map(function (d) {
      var n = dayStats(d).n, lv = leavesOnDay(d);
      return '<button type="button" class="tab" role="tab" data-day="' + d + '" aria-selected="' + (d === day) + '" aria-label="' + UI.dateDow(d) + ' 근무 ' + n + '명' + (lv ? ' 휴가 ' + lv + '명' : '') + '">' +
        '<span class="sb-d-l">' + UI.date(d).replace('12월 ', '') + ' ' + UI.dowShort(d) + (d === TODAY ? ' · 오늘' : '') + ' <span class="muted">&nbsp;' + n + '명' + (lv ? ' · 휴가 ' + lv : '') + '</span></span>' +
        '<span class="sb-d-s" aria-hidden="true"><span class="sb-d-n">' + +d.slice(8) + '</span><span>' + UI.dowShort(d) + '</span><span class="muted">' + n + '명</span></span></button>';
    }).join('') + '</div>';
    h += '<div class="sb-grid mt-8"><div class="sb-main"><div class="row-between"><h2 class="sub">' + UI.dateDow(day) + '</h2><p class="summary">근무 <b>' + ds.n + '명</b> · <b>' + UI.qty(ds.h) + '시간</b> · 인건비 추정 <b>' + won(ds.cost) + '</b></p></div>' +
      '<div class="sb-axis mt-4" aria-hidden="true"><span class="sb-axis-name"></span><span class="sb-axis-track">' + [9, 11, 13, 15, 17, 19, 21, 23].map(function (hh) { return '<span style="left:' + ((hh - H0) / (H1 - H0) * 100) + '%">' + hh + '시</span>'; }).join('') + '</span></div><ul class="sb-rows">' +
      staff.map(function (p) {
        var ss = sh.filter(function (s) { return s.staff === p.id; }); var lv = leaveAny(p.id, day);
        var track = [11, 13, 15, 17, 19, 21].map(function (hh) { return '<span class="sb-grid-line" style="left:' + ((hh - H0) / (H1 - H0) * 100) + '%"></span>'; }).join('');
        var chips;
        if (ss.length) {
          track += ss.map(function (s) { return '<button type="button" class="sb-bar' + (s.fresh ? ' flash' : '') + '" data-shift="' + s.id + '" style="left:' + x(s.start) + '%;width:' + (x(s.end) - x(s.start)).toFixed(2) + '%" aria-label="' + esc(p.name) + ' ' + s.start + '–' + s.end + ' 수정">' + s.start + '–' + s.end + '</button>'; }).join('');
          chips = ss.map(function (s) { return '<button type="button" class="btn btn-outline" data-shift="' + s.id + '">' + s.start + '–' + s.end + ' <span class="muted">' + UI.qty(shiftHours(s)) + '시간</span></button>'; }).join('');
        } else if (lv && lv.status === 'approved') {
          track += '<span class="sb-off">' + esc(lv.kind) + ' · ' + esc(lv.reason) + ' · 근무 없음</span>';
          chips = '<span class="muted">' + esc(lv.kind) + ' · 근무 없음</span>';
        } else {
          track += '<button type="button" class="sb-empty" data-add-cell="' + p.id + '|' + day + '" aria-label="' + esc(p.name) + ' 근무 추가">' + icon('plus', 'i-16') + '근무 추가</button>';
          chips = '<button type="button" class="btn btn-plain" data-add-cell="' + p.id + '|' + day + '" aria-label="' + esc(p.name) + ' 근무 추가">' + icon('plus') + '근무 추가</button>';
        }
        return '<li class="sb-row"><span class="sb-name">' + personCell(p, lv) + '</span><span class="sb-track hide-sm">' + track + '</span><span class="sb-chips only-sm">' + chips + '</span></li>';
      }).join('') + '</ul></div>' + scheduleSide() + '</div>';
    return h;
  }
  function scheduleSide() {
    var days = DB.WEEK_DAYS; var weekCost = days.reduce(function (a, d) { return a + dayStats(d).cost; }, 0); var weekH = days.reduce(function (a, d) { return a + dayStats(d).h; }, 0);
    var last7 = DB.period(SID(), 'd7').sales; var ratio = last7 ? weekCost / last7 * 100 : 0;
    var busy = days.slice().sort(function (a, b) { return dayStats(b).h - dayStats(a).h; })[0]; var bs = dayStats(busy);
    var LS = { pending: ['승인 대기', 'warn'], approved: ['승인', 'good'], rejected: ['반려', 'bad'] };
    return '<aside class="sb-side"><h2 class="sub">휴가 신청</h2><ul class="sb-leaves mt-2">' + leavesOf().slice().sort(function (a, b) { return (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1); }).map(function (l) {
        var p = DB.person(l.staff) || { name: '—' };
        return '<li class="sb-leave" data-leave-row="' + l.id + '"><div class="row-between" style="align-items:center"><span class="strong">' + esc(p.name) + '</span>' + UI.badge(LS[l.status][0], LS[l.status][1]) + '</div><p class="summary">' + UI.dateDow(l.date) + ' · ' + esc(l.kind) + ' · ' + esc(l.reason) + '</p>' +
          (l.status === 'pending' ? '<div class="head-actions mt-3" style="gap:12px"><button type="button" class="btn btn-outline" data-leave-no="' + l.id + '">반려</button><button type="button" class="btn btn-primary" data-leave-ok="' + l.id + '">승인</button></div>' : '') + '</li>';
      }).join('') + '</ul>' +
      '<h2 class="sub mt-10">이번 주 요약</h2><hr class="hr mt-2"><dl class="dl sb-dl"><dt>총 근무</dt><dd>' + UI.qty(weekH) + '시간</dd><dt>인건비 추정</dt><dd>' + won(weekCost) + '</dd>' +
      '<dt>매출 대비</dt><dd>' + ratio.toFixed(1) + '% <span class="muted">· 지난 7일 매출 ' + won(last7) + '</span></dd>' +
      '<dt>가장 많은 날</dt><dd>' + UI.date(busy).replace('12월 ', '') + ' ' + UI.dowShort(busy) + ' · ' + bs.n + '명 · ' + UI.qty(bs.h) + '시간</dd></dl></aside>';
  }
  UI.route(/^\/schedule$/, function () {
    var view = UI.params().view === 'week' ? 'week' : 'day';
    var v = put(schedHead(view) + (view === 'week' ? scheduleWeek() : scheduleDay())); bindSchedule(v);
    v.querySelectorAll('[data-view]').forEach(function (b) { b.onclick = function () { location.hash = '#/schedule' + (b.getAttribute('data-view') === 'week' ? '?view=week' : ''); }; });
  });

  /* ---------- 근태·급여 ---------- */
  function attBadge(a) {
    if (a.status === 'late') return UI.badge('지각', 'warn');
    if (a.status === 'missing') return UI.badge('퇴근 누락', 'bad');
    if (a.date === TODAY && !a.out) return UI.badge('근무 중', 'neutral');
    return UI.badge('정상', 'good');
  }
  function payrollRows() {
    var staff = DB.staffOf(SID());
    return staff.map(function (p) {
      var att = DB.S.attendance.filter(function (a) { return a.staff === p.id && a.date < TODAY; });
      var hrs = att.reduce(function (h, a) { return h + hoursOf(a); }, 0);
      var weeks = {}; att.forEach(function (a) { var wk = Math.floor((+a.date.slice(8) + 1) / 7); weeks[wk] = (weeks[wk] || 0) + hoursOf(a); });
      var juhyu = 0; if (p.type === '시급제') Object.keys(weeks).forEach(function (k) { if (weeks[k] >= 15) juhyu += Math.round(Math.min(weeks[k], 40) / 40 * 8 * p.pay); });
      var base = p.type === '정규직' ? Math.round(p.pay * 22 / 31 / 10) * 10 : Math.round(hrs * p.pay / 10) * 10;
      juhyu = Math.round(juhyu / 10) * 10;
      return { p: p, hrs: hrs, days: att.length, base: base, juhyu: juhyu, total: base + juhyu };
    });
  }
  UI.route(/^\/attendance$/, function () {
    var prm = UI.params(); var tab = prm.tab || 'att'; var f = prm.f || 'all';
    var rows = DB.S.attendance.filter(function (a) { return a.store === SID(); }).slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    var late = rows.filter(function (a) { return a.status === 'late'; }).length, miss = rows.filter(function (a) { return a.status === 'missing'; }).length;
    var h = UI.pageHead({ crumb: crumb('근태·급여'), title: '근태·급여', primary: '<button type="button" class="btn btn-primary" data-primary data-calc>' + icon('calculator', '') + '급여 계산</button>' }) +
      '<div class="first-line mt-4" data-first-line><div class="tabs" role="tablist" style="border:0"><a class="tab" role="tab" href="#/attendance" aria-selected="' + (tab === 'att') + '">근태 기록</a><a class="tab" role="tab" href="#/attendance?tab=pay" aria-selected="' + (tab === 'pay') + '">급여</a></div>' +
      '<span class="summary">기간 <b>12월 1일 – 22일</b></span></div><hr class="hr">';
    if (tab === 'att') {
      var list = rows.filter(function (a) { return f === 'all' || a.status === f; });
      h += '<div class="seg mt-6" role="group" aria-label="근태 상태">' + [['all', '전체', rows.length], ['late', '지각', late], ['missing', '퇴근 누락', miss]].map(function (c) { return '<button type="button" class="chip" aria-pressed="' + (f === c[0]) + '" data-f="' + c[0] + '">' + c[1] + ' <span class="n">' + c[2] + '</span></button>'; }).join('') + '</div>' +
        '<div class="table-wrap mt-6">' + UI.table([{ label: '날짜', m: 'main' }, { label: '직원' }, { label: '예정' }, { label: '출근' }, { label: '퇴근' }, { label: '근무시간', cls: 'num' }, { label: '상태', m: 'end' }, { label: '', m: 'ctl' }],
          list.map(function (a) { var p = DB.person(a.staff) || { name: '퇴사자' }; return { attrs: 'data-att-row="' + a.id + '"', cells: [UI.date(a.date) + ' ' + UI.dowShort(a.date), '<span class="cell-flex">' + UI.ini(p.name) + esc(p.name) + '</span>', '<span class="muted">' + a.sched + '</span>', a.in || '—', a.out || '—', a.out ? UI.qty(hoursOf(a)) + '시간' : '—', attBadge(a),
            (a.status !== 'ok' ? '<button type="button" class="btn btn-outline" data-fix="' + a.id + '">' + icon('edit') + '수정</button>' : '')], m2: esc(p.name) + ' · ' + (a.in || '—') + '–' + (a.out || '—') }; }), { empty: '조건에 맞는 근태 기록이 없습니다' }) + '</div>';
    } else {
      var pr = DB.S.payroll && DB.S.payroll[SID()];
      if (!pr) {
        h += '<div class="empty"><p class="sub">12월 급여를 아직 계산하지 않았습니다</p><p class="text mt-2">근태 기록(12월 1일 – 21일)의 근무시간 × 시급 + 주휴수당으로 계산합니다. 정규직은 월급을 일할 계산합니다.</p><button type="button" class="btn btn-primary" data-calc2>' + icon('calculator', '') + '급여 계산</button></div>';
      } else {
        var sum = pr.rows.reduce(function (s, r) { return s + r.total; }, 0);
        h += '<p class="summary mt-6">' + UI.date(pr.at) + ' 계산 · ' + pr.rows.length + '명 · 지급 예정 합계 <b>' + won(sum) + '</b> <span class="muted">(공제 전)</span></p>' +
          '<div class="table-wrap mt-4">' + UI.table([{ label: '직원', m: 'main' }, { label: '고용 형태' }, { label: '근무', cls: 'num' }, { label: '시급·월급', cls: 'num' }, { label: '기본급', cls: 'num' }, { label: '주휴수당', cls: 'num' }, { label: '합계', cls: 'num', m: 'end' }, { label: '', m: 'ctl' }],
            pr.rows.map(function (r, i) { return { cells: ['<span class="cell-flex">' + UI.ini(r.name) + esc(r.name) + '</span>', esc(r.type), UI.qty(r.hrs) + '시간 · ' + r.days + '일', won(r.pay), won(r.base), r.juhyu ? won(r.juhyu) : '—', '<span class="strong">' + won(r.total) + '</span>', '<button type="button" class="btn btn-outline" data-slip="' + i + '">명세 보기</button>'], m2: esc(r.type) + ' · ' + UI.qty(r.hrs) + '시간' }; }), {}) + '</div>';
      }
    }
    var v = put(h);
    function calc() {
      DB.S.payroll = DB.S.payroll || {};
      DB.S.payroll[SID()] = { at: TODAY, rows: payrollRows().map(function (r) { return { id: r.p.id, name: r.p.name, type: r.p.type, pay: r.p.pay, hrs: r.hrs, days: r.days, base: r.base, juhyu: r.juhyu, total: r.total }; }) };
      DB.save(); UI.toast('12월 급여를 계산했습니다 · ' + DB.S.payroll[SID()].rows.length + '명'); location.hash = '#/attendance?tab=pay'; UI.render(true);
    }
    v.querySelector('[data-calc]').onclick = calc; var c2 = v.querySelector('[data-calc2]'); if (c2) c2.onclick = calc;
    v.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function () { var x = b.getAttribute('data-f'); location.hash = '#/attendance' + (x !== 'all' ? '?f=' + x : ''); }; });
    v.querySelectorAll('[data-fix]').forEach(function (b) { b.onclick = function () {
      var a = DB.S.attendance.filter(function (x) { return x.id === b.getAttribute('data-fix'); })[0]; var p = DB.person(a.staff);
      UI.dialog({ title: '근태 수정', desc: p.name + ' · ' + UI.dateDow(a.date) + ' · 예정 ' + a.sched, body: '<div class="grid2"><div class="field"><label class="label" for="at-in">출근</label>' + UI.timeSel('at-in', (a.in || '')) + '</div><div class="field" style="margin-top:0"><label class="label" for="at-out">퇴근</label>' + UI.timeSel('at-out', (a.out || a.sched.split('–')[1])) + '<p class="err"></p></div></div>' +
        '<div class="field mt-8"><label class="label" for="at-why">수정 사유</label><input class="input" id="at-why" value="' + (a.status === 'missing' ? '퇴근 기록 누락 — CCTV·마감 일지 확인' : '사전 연락 후 지각, 시각 확인') + '"></div>',
        actions: [{ label: '취소' }, { label: '저장', kind: 'primary', action: function (el) {
          var i = el.querySelector('#at-in').value, o = el.querySelector('#at-out').value;
          if (!UI.req(el.querySelector('#at-out'), '퇴근은 출근보다 늦어야 합니다', function (x) { return x && x > i; })) return false;
          a.in = i; a.out = o; a.status = 'ok'; a.fixed = el.querySelector('#at-why').value; DB.save(); UI.toast(p.name + ' 님 ' + UI.date(a.date) + ' 근태를 정상으로 수정했습니다'); UI.render(true);
        } }] });
    }; });
    v.querySelectorAll('[data-slip]').forEach(function (b) { b.onclick = function () {
      var r = DB.S.payroll[SID()].rows[+b.getAttribute('data-slip')];
      UI.dialog({ title: r.name + ' · 12월 급여 명세', desc: '12월 1일 – 21일 근태 기준(공제 전 금액). 4대보험·소득세 공제는 노무 검토 후 확정합니다.',
        body: '<dl class="dl"><dt>고용 형태</dt><dd>' + esc(r.type) + '</dd><dt>' + (r.type === '정규직' ? '월급' : '시급') + '</dt><dd>' + won(r.pay) + '</dd><dt>근무</dt><dd>' + UI.qty(r.hrs) + '시간 · ' + r.days + '일</dd><dt>기본급</dt><dd>' + won(r.base) + '</dd><dt>주휴수당</dt><dd>' + (r.juhyu ? won(r.juhyu) : '해당 없음') + '</dd><dt>지급 예정</dt><dd class="strong">' + won(r.total) + '</dd></dl>',
        actions: [{ label: '닫기' }, { label: '명세서 보내기', kind: 'primary', action: function () { UI.toast(r.name + ' 님에게 급여 명세서를 문자로 보냈습니다'); } }] });
    }; });
  });

  /* ---------- 매장 설정 ---------- */
  UI.route(/^\/settings$/, function () {
    var st = ST(); var menu = DB.menu(SID()); var inv = DB.inv(SID()); var cats = DB.cats(SID());
    var hrs = st.hours.split(' – ');
    function row(label, desc, control, first) { return '<section class="set-row"' + (first ? ' data-first-line' : '') + '><div><h2 class="sub">' + label + '</h2><p class="text">' + desc + '</p></div><div>' + control + '</div></section><hr class="hr soft set-hr">'; }
    var v = put('<div class="narrow-wrap">' + UI.pageHead({ crumb: crumb('매장 설정'), title: '매장 설정' }) + '<hr class="hr mt-6 set-hr">' +
      row('매장 이름', '영수증·주방 화면·본사 통계에 표시됩니다.', '<div class="field"><label class="sr" for="set-name">매장 이름</label><input class="input" id="set-name" value="' + esc(st.name) + '"><p class="err"></p></div>', true) +
      row('연락처와 주소', '배달 앱·영수증 하단에 쓰입니다.', '<label class="sr" for="set-phone">연락처</label><input class="input" id="set-phone" value="' + esc(st.phone) + '"><label class="sr" for="set-addr">주소</label><input class="input mt-4" id="set-addr" value="' + esc(st.address) + '">') +
      row('영업시간', 'POS 주문 받기와 근무표 시간 축에 쓰입니다.', '<div class="grid2"><div><label class="sr" for="set-open">여는 시각</label>' + UI.timeSel('set-open', hrs[0]) + '</div><div><label class="sr" for="set-close">닫는 시각</label>' + UI.timeSel('set-close', hrs[1]) + '</div></div>') +
      '<section class="set-block"><div class="row-between"><div><h2 class="sub">메뉴 관리</h2><p class="text">추가한 메뉴는 이 매장 POS에 바로 나타납니다. 매장마다 메뉴가 다릅니다.</p></div><button type="button" class="btn btn-outline" data-add-menu>' + icon('plus') + '메뉴 추가</button></div>' +
      '<div class="table-wrap">' + UI.table([{ label: '메뉴', m: 'main' }, { label: '분류' }, { label: '가격', cls: 'num', m: 'end' }, { label: '상태', m: 'end' }],
        menu.map(function (m) { return { cls: m.fresh ? 'flash' : '', cells: [esc(m.name), esc((cats.filter(function (c) { return c.id === m.cat; })[0] || {}).label || '식사'), won(m.price), m.soldout ? UI.badge('품절', 'neutral') : UI.badge('판매 중', 'good')], m2: esc((cats.filter(function (c) { return c.id === m.cat; })[0] || {}).label || '') }; }), {}) + '</div></section><hr class="hr soft set-hr">' +
      '<section class="set-block"><div class="row-between"><div><h2 class="sub">재고 품목 관리</h2><p class="text">재고·매입 화면의 품목 목록입니다. 적정 수량보다 적으면 ‘부족’으로 표시됩니다.</p></div><button type="button" class="btn btn-outline" data-add-item>' + icon('plus') + '품목 추가</button></div>' +
      '<div class="table-wrap">' + UI.table([{ label: '품목', m: 'main' }, { label: '단위' }, { label: '적정 수량', cls: 'num', m: 'end' }],
        inv.map(function (i) { return { cells: [esc(i.name), esc(i.unit), UI.qty(i.par) + i.unit], m2: esc(i.unit) }; }), {}) + '</div></section><hr class="hr soft set-hr">' +
      row('기기', 'POS ' + st.pos + '대 · 주방 화면 ' + st.kds + '대가 이 매장에 등록되어 있습니다.', '<ul class="dev-list">' + Array.apply(null, Array(st.pos)).map(function (_, i) { return '<li><span>' + icon('tablet') + 'POS 카운터 ' + (i + 1) + '</span>' + UI.badge(i === 0 ? '사용 중' : '대기', i === 0 ? 'good' : 'neutral') + '</li>'; }).join('') + Array.apply(null, Array(st.kds)).map(function (_, i) { return '<li><span>' + icon('hat-chef') + '주방 화면 ' + (i + 1) + '</span>' + UI.badge('사용 중', 'good') + '</li>'; }).join('') + '</ul><button type="button" class="btn btn-outline mt-4" data-add-device>' + icon('plus') + '기기 등록</button>') +
      '<div class="set-actions"><button type="button" class="btn btn-plain" data-reset-form>되돌리기</button><button type="button" class="btn btn-primary" data-save-settings>변경 저장</button></div></div>');
    v.querySelector('[data-reset-form]').onclick = function () { UI.render(true); UI.toast('저장하지 않은 변경을 되돌렸습니다'); };
    v.querySelector('[data-save-settings]').onclick = function () {
      if (!UI.req(v.querySelector('#set-name'), '매장 이름을 입력하세요')) return;
      st.name = v.querySelector('#set-name').value.trim(); st.phone = v.querySelector('#set-phone').value.trim(); st.address = v.querySelector('#set-addr').value.trim();
      st.hours = v.querySelector('#set-open').value + ' – ' + v.querySelector('#set-close').value; DB.save(); UI.toast('매장 설정을 저장했습니다'); UI.render(true);
    };
    v.querySelector('[data-add-menu]').onclick = function () {
      UI.dialog({ title: '메뉴 추가', desc: st.short + ' POS 메뉴판에 바로 나타납니다.', body: '<div class="field"><label class="label" for="nm-name">메뉴 이름</label><input class="input" id="nm-name" placeholder="예: 명란 크림 파스타"><p class="err"></p></div>' +
        '<div class="grid2 mt-8"><div class="field"><label class="label" for="nm-cat">분류</label><select class="select" id="nm-cat">' + cats.map(function (c) { return '<option value="' + c.id + '">' + esc(c.label) + '</option>'; }).join('') + '</select></div><div class="field" style="margin-top:0"><label class="label" for="nm-price">가격(원)</label><input class="input" id="nm-price" type="number" min="0" step="500" placeholder="예: 18000"><p class="err"></p></div></div>',
        actions: [{ label: '취소' }, { label: '추가', kind: 'primary', action: function (el) {
          var ok = UI.req(el.querySelector('#nm-name'), '메뉴 이름을 입력하세요'); ok = UI.req(el.querySelector('#nm-price'), '가격을 입력하세요', function (x) { return parseFloat(x) > 0; }) && ok; if (!ok) return false;
          var list = DB.S.menus[SID()]; var id = SID() + '-m' + DB.pad(list.length + 1); while (list.some(function (m) { return m.id === id; })) id += 'x';
          list.push({ id: id, name: el.querySelector('#nm-name').value.trim(), price: Math.round(parseFloat(el.querySelector('#nm-price').value)), cat: el.querySelector('#nm-cat').value, img: '', soldout: false, fresh: true });
          DB.save(); UI.toast('메뉴를 추가했습니다 · POS에 바로 나타납니다'); UI.render(true);
        } }] });
    };
    v.querySelector('[data-add-item]').onclick = function () {
      UI.dialog({ title: '재고 품목 추가', body: '<div class="field"><label class="label" for="ni-name">품목 이름</label><input class="input" id="ni-name" placeholder="예: 명란"><p class="err"></p></div>' +
        '<div class="grid2 mt-8"><div class="field"><label class="label" for="ni-unit">단위</label><select class="select" id="ni-unit"><option>kg</option><option>L</option><option>개</option><option>봉</option><option>판</option></select></div><div class="field" style="margin-top:0"><label class="label" for="ni-par">적정 수량</label><input class="input" id="ni-par" type="number" min="0" step="0.1" value="2"></div></div>',
        actions: [{ label: '취소' }, { label: '추가', kind: 'primary', action: function (el) {
          if (!UI.req(el.querySelector('#ni-name'), '품목 이름을 입력하세요')) return false;
          var list = DB.S.inv[SID()]; var id = SID() + '-i' + DB.pad(list.length + 1); while (list.some(function (m) { return m.id === id; })) id += 'x';
          list.push({ id: id, name: el.querySelector('#ni-name').value.trim(), unit: el.querySelector('#ni-unit').value, base: 0, par: parseFloat(el.querySelector('#ni-par').value) || 0 });
          DB.save(); UI.toast('재고 품목을 추가했습니다 · 재고·매입 화면에 나타납니다'); UI.render(true);
        } }] });
    };
    v.querySelector('[data-add-device]').onclick = function () {
      UI.dialog({ title: '기기 등록', desc: '새 태블릿에서 솔담 POS를 열고 아래 등록 번호를 입력하면 이 매장 기기로 연결됩니다.', body: '<dl class="dl"><dt>등록 번호</dt><dd class="strong">' + st.id.toUpperCase() + '-7316-2208</dd><dt>유효 시간</dt><dd>10분</dd></dl>',
        actions: [{ label: '닫기' }, { label: 'POS 1대 추가', kind: 'primary', action: function () { st.pos += 1; DB.save(); UI.toast('POS 카운터 ' + st.pos + '을 등록했습니다'); UI.render(true); } }] });
    };
    DB.S.menus[SID()].forEach(function (m) { if (m.fresh) m.fresh = false; });
  });

  /* ---------- 도움말·업데이트 내역 ---------- */
  var FAQ = [
    ['매입은 어디서 입력하나요?', '매입 화면의 [매입 등록]에서 거래처·품목·수량·단가를 넣고 저장합니다. 저장하면 재고 수량에 바로 더해집니다.'],
    ['쓰던 구글 스프레드시트 매입 장부를 옮길 수 있나요?', '매입 화면의 [스프레드시트 가져오기]로 시트를 읽어 미리 본 뒤 가져옵니다. 이미 있는 행은 자동으로 빠집니다.'],
    ['근무표를 시프티에서 옮기려면?', '근무표 화면의 [시프티에서 가져오기]에서 시프티 내보내기 파일을 고르면 이번 주 근무가 칸에 채워집니다.'],
    ['재고 실사는 어떻게 하나요?', '재고 화면의 실사 입력칸에 센 수량을 적고 [실사 저장]을 누릅니다. 적정 수량보다 적은 품목은 ‘부족’으로 표시됩니다.'],
    ['POS 태블릿을 새로 연결하려면?', '매장 설정 › 기기 › [기기 등록]에서 등록 번호를 받아 새 태블릿의 솔담 POS에 입력합니다.'],
    ['주방 화면에 주문이 안 보여요', '주방 화면 위 막대의 시각이 멈춰 있으면 네트워크를 확인하세요. POS에서 보낸 주문은 보통 1초 안에 나타납니다.'],
    ['근로계약서 서명은 어떻게 받나요?', '직원 상세 › 근로계약서 탭에서 [근로계약서 작성] 후 [서명 요청]을 누르면 직원 휴대폰으로 서명 링크가 갑니다.'],
    ['급여는 언제 계산하나요?', '근태·급여 › [급여 계산]을 누르면 그 시점까지의 근태 기록으로 계산합니다. 공제 항목은 노무 검토 후 확정합니다.']
  ];
  UI.route(/^\/help$/, function () {
    var q = (UI.params().q || '').trim(); var list = FAQ.filter(function (f) { return !q || (f[0] + f[1]).indexOf(q) >= 0; });
    var v = put(UI.pageHead({ crumb: crumb('도움말'), title: '도움말' }) +
      '<div class="search mt-6" data-first-line style="max-width:576px">' + icon('search') + '<label class="sr" for="help-q">도움말 검색</label><input class="input" id="help-q" placeholder="무엇을 도와드릴까요" value="' + esc(q) + '"></div>' +
      '<h2 class="sub mt-10">자주 묻는 질문</h2><hr class="hr mt-4">' + (list.length ? '<dl class="dl faq">' + list.map(function (f) { return '<dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd>'; }).join('') + '</dl>' : '<div class="empty">검색 결과가 없습니다 <a class="btn btn-outline" href="#/help">검색어 지우기</a></div>') +
      '<h2 class="sub mt-12">운영지원팀</h2><hr class="hr mt-4"><dl class="dl"><dt>전화</dt><dd>02-6952-3170 (평일 09:00 – 18:00)</dd><dt>메신저</dt><dd>솔담 사내 메신저 ‘운영지원’ 방</dd><dt>담당</dt><dd>정하윤 · 운영지원팀</dd></dl>');
    var t; v.querySelector('#help-q').oninput = function (e) { clearTimeout(t); var val = e.target.value; t = setTimeout(function () { location.hash = '#/help' + (val ? '?q=' + encodeURIComponent(val) : ''); setTimeout(function () { var i = document.getElementById('help-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); }, 350); };
  });
  var CHANGES = [
    ['2026-12-15', '재고 실사 일괄 입력', '재고 화면에서 여러 품목의 실사 수량을 한 번에 저장할 수 있습니다.'],
    ['2026-12-08', '근무표 인건비 추정', '근무표 아래에 날짜별 근무 인원과 인건비 추정이 표시됩니다.'],
    ['2026-11-27', '주방 화면 경과 시간 표시', '10분이 넘은 주문에 ‘10분 넘음’ 표시가 붙습니다.'],
    ['2026-11-19', '매입 스프레드시트 가져오기', '구글 스프레드시트 매입 장부를 미리 보고 가져올 수 있습니다.'],
    ['2026-11-03', '근로계약서 문자 서명', '직원 휴대폰으로 서명 링크를 보내고 서명 상태를 확인합니다.']
  ];
  UI.route(/^\/changelog$/, function () {
    put(UI.pageHead({ crumb: crumb('업데이트 내역'), title: '업데이트 내역' }) +
      '<p class="summary mt-4" data-first-line>최신 버전 <b>' + UI.date(CHANGES[0][0]) + ' · ' + CHANGES[0][1] + '</b></p><ul class="list" style="margin-top:24px">' +
      CHANGES.map(function (c) { return '<li><div class="list-row" style="display:block"><p class="list-meta">' + UI.dateY(c[0]) + '</p><p class="strong">' + esc(c[1]) + '</p><p class="text">' + esc(c[2]) + '</p></div></li>'; }).join('') + '</ul>');
  });

  /* ---------- 로그인·없는 주소 ---------- */
  UI.before(function (path) {
    if (path === '/login') return null;
    if (HQ) { if (!DB.S.session.admin) location.replace('admin.html#/login'); return null; }
    if (!DB.S.session.store) return '/login';
    return null;
  });
  UI.route(/^\/login$/, function () {
    UI.login({ brand: '솔담 매장관리', title: '솔담 매장관리 로그인', id: 'kimdaeun.s1', onLogin: function () { DB.S.session.store = true; DB.save(); UI.toast('김다은 님, 로그인했습니다'); location.hash = '#/'; } });
  });
  function notFound() {
    put(UI.pageHead({ crumb: [ST().short, '알 수 없는 주소'], title: '페이지를 찾을 수 없습니다', primary: '<a class="btn btn-primary" data-primary href="#/">홈으로</a>' }) +
      '<p class="text mt-4" data-first-line>주소가 바뀌었거나 삭제된 화면입니다. 왼쪽 메뉴에서 다시 고르세요.</p>');
  }
  UI.notFound(notFound);

  UI.initReset({ position: 'bottom-right' });
  UI.start();
})();
