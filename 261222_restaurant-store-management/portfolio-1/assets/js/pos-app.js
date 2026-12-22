/* 솔담 POS — 성수점 카운터 1(태블릿 가로 1180×820). 주문 · 주문 내역 · 품절 관리.
   주문 화면: 분류 탭 + 메뉴 격자 4열(아래 '오늘 많이 팔린 메뉴') + 오른쪽 주문 내역 360px. 390 폭은 한 열 + 아래 고정 전송 막대 */
(function () {
  'use strict';
  var SID = 's1';
  var esc = UI.esc, icon = UI.icon, won = UI.won;
  var TABLES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '포장'];
  var OPTS = { pasta: ['맵게', '덜 맵게', '면 추가'], risotto: ['치즈 추가', '덜 짜게'], side: ['드레싱 따로', '소스 추가'], dessert: ['얼음 적게', '시럽 빼기'] };
  /* cat: null = 처음 연 '주문' 화면(분류별 묶음, 고른 분류 없음) · 'all' = '전체'(12개 한 격자) · 분류 id = 그 분류만 */
  var cart = { items: [], table: '1', pay: 'card', cat: null };
  var draftSoldout = null;

  function S() { return DB.S; }
  function staffNow() { var id = S().posStaff || 'st-s1-05'; return DB.person(id) || { name: '박지호', id: id }; }
  function menus() { return DB.menu(SID); }
  function menuById(id) { return menus().filter(function (m) { return m.id === id; })[0]; }
  function total() { return cart.items.reduce(function (s, it) { return s + it.price * it.qty; }, 0); }
  function count() { return cart.items.reduce(function (s, it) { return s + it.qty; }, 0); }
  function qtyOf(id) { return cart.items.filter(function (it) { return it.menuId === id; }).reduce(function (s, it) { return s + it.qty; }, 0); }
  function img(m) { return m.img ? 'assets/img/' + m.img + '.webp' : ''; }
  function curCat() { return cart.cat; }
  function catLabelOf(id) { return id === 'all' ? '전체' : ((DB.cats(SID).filter(function (c) { return c.id === id; })[0] || {}).label || ''); }
  function visibleMenus() { var c = curCat(); return menus().filter(function (m) { return !c || c === 'all' || m.cat === c; }); }

  /* ---------- 틀 ---------- */
  function top(path) {
    var tabs = [['#/', '주문', '/'], ['#/orders', '주문 내역', '/orders'], ['#/soldout', '품절 관리', '/soldout']];
    var title = { '/': '주문', '/orders': '주문 내역', '/soldout': '품절 관리' }[path.indexOf('/orders') === 0 ? '/orders' : path] || '주문';
    var st = staffNow();
    return '<header class="pos-top"><div class="pos-brand">' + UI.LOGO + '<h1 class="pos-h1">성수점 · ' + esc(title) + '</h1></div>' +
      '<nav class="pos-tabs" aria-label="POS 화면">' + tabs.map(function (t) {
        var cur = t[2] === '/' ? path === '/' : path.indexOf(t[2]) === 0;
        return '<a class="pos-tab" href="' + t[0] + '"' + (cur ? ' aria-current="page"' : '') + '>' + t[1] + '</a>';
      }).join('') + '</nav>' +
      '<div class="pos-right"><a class="btn btn-plain" data-link="kds" href="kds.html">' + icon('hat-chef') + '주방 화면</a>' +
      '<a class="btn btn-plain" data-link="store" href="index.html#/sales">' + icon('shop') + '매장 관리</a>' +
      '<button type="button" class="btn btn-outline" data-pos-acct aria-haspopup="menu" aria-expanded="false"><span class="pos-acct-pre">카운터 1 · </span>' + esc(st.name) + icon('angle-small-down') + '</button></div></header>';
  }
  function foot() { return '<footer class="pos-foot"><span>시연용 프로토타입 · 샘플 데이터</span><span>솔담외식(가상 브랜드)</span><span>아이콘 Uicons by Flaticon</span></footer>'; }
  function page(path, body, cls) {
    var keep = {};
    document.querySelectorAll('[data-keep]').forEach(function (el) { keep[el.getAttribute('data-keep')] = el.scrollTop; });
    var app = document.getElementById('app');
    app.innerHTML = '<div class="pos-app ' + (cls || '') + '">' + top(path) + '<main class="pos-main" data-panel>' + body + '</main>' + foot() + '</div>';
    document.querySelectorAll('[data-keep]').forEach(function (el) { var k = el.getAttribute('data-keep'); if (keep[k]) el.scrollTop = keep[k]; });
    var acct = app.querySelector('[data-pos-acct]');
    acct.onclick = function (e) {
      var m = UI.menu(e.currentTarget, '<div class="dd-head">성수점 카운터 1</div><button type="button" class="dd-item" role="menuitem" data-shift>' + icon('users') + '교대(직원 바꾸기)</button>' +
        '<a class="dd-item" role="menuitem" href="index.html#/sales">' + icon('shop') + '매장 관리로</a><div class="dd-sep"></div><button type="button" class="dd-item" role="menuitem" data-logout>' + icon('sign-out-alt') + '로그아웃</button>', 'right');
      m.querySelector('[data-shift]').onclick = shiftDialog;
      m.querySelector('[data-logout]').onclick = function () { S().session.pos = false; DB.save(); location.hash = '#/login'; };
    };
  }
  function shiftDialog() {
    var list = DB.staffOf(SID).filter(function (s) { return ['카운터', '홀', '점장'].indexOf(s.role) >= 0; });
    var cur = staffNow().id;
    UI.dialog({ title: '교대', desc: '카운터 1에서 주문을 받을 직원을 고르세요. 주문 기록에 이 직원 이름이 남습니다.',
      body: '<div class="field"><label class="label" for="shift-staff">직원</label><select class="select" id="shift-staff">' + list.map(function (s) { return '<option value="' + s.id + '"' + (s.id === cur ? ' selected' : '') + '>' + esc(s.name) + ' · ' + esc(s.role) + '</option>'; }).join('') + '</select></div>',
      actions: [{ label: '취소' }, { label: '교대하기', kind: 'primary', action: function (el) { var id = el.querySelector('#shift-staff').value; S().posStaff = id; DB.save(); UI.toast('카운터 1 담당이 ' + DB.person(id).name + '(으)로 바뀌었습니다'); UI.render(true); } }] });
  }

  /* ---------- 주문 공통 조각 ---------- */
  function catTabs(cls) {
    var cats = [{ id: 'all', label: '전체' }].concat(DB.cats(SID));
    return '<div class="' + cls + '" role="group" aria-label="메뉴 분류">' + cats.map(function (c) {
      var n = c.id === 'all' ? menus().length : menus().filter(function (m) { return m.cat === c.id; }).length;
      return '<button type="button" class="pos-cat" data-category="' + c.id + '" aria-pressed="' + (curCat() === c.id) + '">' + esc(c.label) + '<span class="pos-cat-n">' + n + '</span></button>';
    }).join('') + '</div>';
  }
  function cardInner(m, small) {
    var q = qtyOf(m.id);
    var mark = m.soldout ? UI.badge('품절', 'bad') : (q ? '<span class="badge b-dark">' + icon('check', 'i-16') + q + '개 담김</span>' : '');
    return { q: q, mark: mark };
  }
  function tableSel(id) {
    return '<label class="pos-mini-label" for="' + id + '">테이블</label><select class="select auto pos-table" id="' + id + '" data-table>' + TABLES.map(function (t) { return '<option value="' + t + '"' + (cart.table === t ? ' selected' : '') + '>' + (t === '포장' ? '포장' : t + '번') + '</option>'; }).join('') + '</select>';
  }
  function paySeg() {
    return '<div class="seg pos-pay" role="group" aria-label="결제수단">' + ['card', 'cash', 'easy'].map(function (p) {
      var on = cart.pay === p;
      return '<button type="button" class="chip" data-pay="' + p + '" aria-pressed="' + on + '">' + (on ? icon('check', 'i-16 pos-chk') : '') + UI.PAY[p] + '</button>';
    }).join('') + '</div>';
  }
  function sendBtn(extra) {
    var empty = !cart.items.length;
    return '<button type="button" class="btn btn-primary pos-send ' + (extra || '') + '" data-action="send-order"' + (empty ? ' disabled' : '') + '>' + icon('hat-chef') + '주문 전송' + (empty ? '' : ' · ' + won(total())) + '</button>';
  }
  function emptyNote() { return '<p class="pos-empty">메뉴를 눌러 담으세요</p>'; }
  function optSel(it, i) {
    var m = menuById(it.menuId); var opts = OPTS[m ? m.cat : ''] || [];
    if (!opts.length) return '';
    return '<select class="select auto pos-opt" data-opt="' + i + '" aria-label="' + esc(it.name) + ' 옵션"><option value="">옵션 없음</option>' + opts.map(function (o) { return '<option' + (it.opt === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>';
  }
  function qtyCtl(it, i) {
    return '<div class="pos-qty"><button type="button" class="icon-btn pos-qbtn" data-dec="' + i + '" aria-label="' + esc(it.name) + ' 하나 빼기">' + icon('minus', 'i-16') + '</button><span class="pos-qn" aria-live="polite">' + it.qty + '</span>' +
      '<button type="button" class="icon-btn pos-qbtn" data-inc="' + i + '" aria-label="' + esc(it.name) + ' 하나 더">' + icon('plus', 'i-16') + '</button></div>';
  }
  function delBtn(it, i) { return '<button type="button" class="icon-btn" data-del="' + i + '" aria-label="' + esc(it.name) + ' 삭제">' + icon('trash', 'i-16') + '</button>'; }
  function lineRows() {
    return '<ul class="pos-lines">' + cart.items.map(function (it, i) {
      return '<li class="pos-line"><div class="pos-line-top"><span class="pos-line-name">' + esc(it.name) + '</span><span class="num pos-line-amt">' + won(it.price * it.qty) + '</span></div>' +
        '<div class="pos-line-ctl">' + optSel(it, i) + '<span class="pos-grow"></span>' + qtyCtl(it, i) + delBtn(it, i) + '</div></li>';
    }).join('') + '</ul>';
  }

  function nextNo() { return DB.S.orders.filter(function (o) { return o.store === SID; }).reduce(function (m, o) { return Math.max(m, o.no); }, 1000) + 1; }
  /* 오늘(결제 취소 제외) 메뉴별 판매 수량 — 현재 분류 안에서 상위 4개 */
  function bestSellers() {
    var sold = {};
    DB.orders(SID, DB.TODAY).forEach(function (o) {
      if (o.status === 'cancel') return;
      o.items.forEach(function (it) { sold[it.menuId] = (sold[it.menuId] || 0) + it.qty; });
    });
    return visibleMenus().map(function (m) { return { m: m, n: sold[m.id] || 0 }; })
      .filter(function (x) { return x.n > 0; })
      .sort(function (a, b) { return b.n - a.n || b.m.price - a.m.price; }).slice(0, 4);
  }
  function bestBlock() {
    var list = bestSellers(); if (!list.length) return '';
    var catLabel = catLabelOf(curCat() || 'all');
    return '<section class="pa-best" aria-labelledby="pa-best-h"><div class="pa-best-head"><h2 class="sub" id="pa-best-h">오늘 많이 팔린 메뉴</h2><span class="muted">' + esc(catLabel) + ' · ' + UI.dateDow(DB.TODAY) + ' ' + DB.nowHM() + ' 기준</span></div>' +
      '<ol class="pa-best-list">' + list.map(function (x, i) {
        var m = x.m;
        return '<li class="pa-best-row"><span class="pa-best-rank num">' + (i + 1) + '</span>' +
          (img(m) ? '<img class="pa-best-img" src="' + img(m) + '" alt="">' : '<span class="pa-best-img"></span>') +
          '<span class="pa-best-name">' + esc(m.name) + (m.soldout ? ' ' + UI.badge('품절', 'bad') : '') + '</span>' +
          '<span class="pa-best-n num">' + x.n + '개</span><span class="pa-best-amt num">' + won(m.price * x.n) + '</span>' +
          '<button type="button" class="btn btn-outline pa-best-add" data-best-id="' + m.id + '"' + (m.soldout ? ' disabled' : '') + ' aria-label="' + esc(m.name) + ' 담기">' + icon('plus', 'i-16') + '담기</button></li>';
      }).join('') + '</ol></section>';
  }
  function sumList() {
    var t = total(), vat = t - Math.round(t / 1.1);
    return '<dl class="pos-sum"><dt>공급가액</dt><dd class="num">' + won(t - vat) + '</dd><dt>부가세</dt><dd class="num">' + won(vat) + '</dd></dl>';
  }

  function gridHead() {
    var c = curCat(), list = visibleMenus(), sold = list.filter(function (m) { return m.soldout; }).length;
    return '<div class="pa-grid-head" data-grid-head><h2 class="sub">' + (c === 'all' ? '전체 메뉴 ' : esc(catLabelOf(c)) + ' ') + '<span class="num">' + list.length + '개</span></h2>' +
      '<span class="muted">' + (c === 'all' ? DB.cats(SID).map(function (x) { return x.label; }).join(' · ') : '판매 중 ' + (list.length - sold) + '개' + (sold ? ' · 품절 ' + sold + '개' : '')) + '</span></div>';
  }
  /* ---------- 주문 화면: 분류 탭 + 메뉴 격자 4열 + 오른쪽 주문 내역 360px ---------- */
  function renderOrder() {
    function card(m) {
      var c = cardInner(m);
      return '<li><button type="button" class="pa-card' + (c.q ? ' is-sel' : '') + '" data-menu-id="' + m.id + '"' + (m.soldout ? ' disabled aria-disabled="true"' : '') + ' aria-label="' + esc(m.name) + ' ' + won(m.price) + (m.soldout ? ' 품절' : c.q ? ' ' + c.q + '개 담김' : '') + '">' +
        '<span class="pa-img">' + (img(m) ? '<img src="' + img(m) + '" alt="">' : '') + '<span class="pa-mark">' + c.mark + '</span></span>' +
        '<span class="pa-name">' + esc(m.name) + '</span><span class="pa-price num">' + won(m.price) + '</span></button></li>';
    }
    var grid;
    if (curCat()) grid = gridHead() + '<ul class="pa-grid">' + visibleMenus().map(card).join('') + '</ul>';
    else grid = DB.cats(SID).map(function (c) {
      var list = menus().filter(function (m) { return m.cat === c.id; }); if (!list.length) return '';
      var sold = list.filter(function (m) { return m.soldout; }).length;
      return '<section class="pa-group" aria-label="' + esc(c.label) + '"><div class="pa-grid-head"><h2 class="sub">' + esc(c.label) + ' <span class="num">' + list.length + '개</span></h2><span class="muted">' + (sold ? '품절 ' + sold + '개' : '모두 판매 중') + '</span></div><ul class="pa-grid">' + list.map(card).join('') + '</ul></section>';
    }).join('');
    var side = '<section class="pa-order" aria-label="주문 내역"><div class="pa-order-head"><div class="pa-order-id"><h2 class="sub">주문 <span class="num" data-next-no>' + nextNo() + '</span></h2><p class="muted num">' + DB.nowHM() + ' · ' + count() + '개 담음</p></div><div class="pos-inline">' + tableSel('pos-table') + '</div></div>' +
      '<div class="pa-lines" data-keep="lines">' + (cart.items.length ? lineRows() : emptyNote()) + '</div>' +
      '<div class="pa-order-foot">' + sumList() + '<div class="pos-total"><span>합계</span><span class="num" data-total>' + won(total()) + '</span></div>' + paySeg() + sendBtn('btn-block pa-send-main') + '</div></section>';
    var mbar = '<div class="pa-mbar" aria-label="주문 전송"><div class="pa-mbar-sum"><span class="muted">주문 ' + nextNo() + ' · ' + count() + '개</span><span class="num">' + won(total()) + '</span></div>' + sendBtn() + '</div>';
    return '<div class="pa"><section class="pa-menu" aria-label="메뉴">' + catTabs('pa-cats') + '<div class="pa-scroll" data-keep="menu">' + grid + bestBlock() + '</div></section>' + side + mbar + '</div>';
  }

  /* ---------- 화면 ---------- */
  function viewOrder() {
    page('/', renderOrder(), 'is-order');
  }
  function viewOrders(openNo) {
    var list = DB.orders(SID, DB.TODAY);
    var sum = list.filter(function (o) { return o.status !== 'cancel'; }).reduce(function (s, o) { return s + o.total; }, 0);
    var rows = list.map(function (o) {
      var menuTxt = o.items.map(function (it) { return it.name + (it.qty > 1 ? ' ×' + it.qty : ''); }).join(', ');
      return { href: '#/orders/' + o.no, cells: ['<span data-order-no>' + o.no + '</span>', '<span class="muted">' + o.time + '</span>', o.table === '포장' ? '포장' : o.table + '번', '<span class="pos-ell">' + esc(menuTxt) + '</span>', UI.PAY[o.pay], won(o.total), UI.statusBadge(o.status)],
        m2: o.time + ' · ' + (o.table === '포장' ? '포장' : o.table + '번') + ' · ' + esc(menuTxt) };
    });
    var body = '<div class="pos-page" data-keep="orders"><div class="wrap"><div class="row-between"><div><h2 class="sub">오늘 주문</h2><p class="summary mt-2">' + UI.dateDow(DB.TODAY) + ' · <b>' + list.length + '건 · ' + won(sum) + '</b> (결제 취소 제외)</p></div>' +
      '<a class="btn btn-primary" href="#/">' + icon('plus') + '새 주문</a></div>' +
      '<div class="table-wrap">' + UI.table([{ label: '주문번호', m: 'main' }, { label: '시각' }, { label: '테이블' }, { label: '메뉴' }, { label: '결제수단' }, { label: '금액', cls: 'num', m: 'end' }, { label: '상태', m: 'end' }], rows, { empty: '오늘 주문이 없습니다' }) + '</div></div></div>';
    page('/orders', body, 'is-page');
    if (openNo) orderDialog(openNo);
  }
  function orderDialog(no) {
    var o = DB.order(SID, no); if (!o) { location.replace('#/orders'); return; }
    var items = '<dl class="dl">' + o.items.map(function (it) { return '<dt>' + esc(it.name) + (it.opt ? ' · ' + esc(it.opt) : '') + ' ×' + it.qty + '</dt><dd class="num">' + won(it.price * it.qty) + '</dd>'; }).join('') +
      '<dt>합계</dt><dd class="num strong">' + won(o.total) + '</dd><dt>결제</dt><dd>' + UI.PAY[o.pay] + ' · ' + o.time + '</dd><dt>상태</dt><dd>' + UI.statusBadge(o.status) + '</dd></dl>';
    var acts = [{ label: '닫기' }];
    if (o.status !== 'cancel') acts.unshift({ label: '결제 취소', kind: 'plain', attrs: 'data-cancel', action: function () { setTimeout(function () { cancelConfirm(o.no); }, 0); } });
    acts.push({ label: '영수증 재출력', kind: 'primary', action: function () { UI.toast('주문 ' + o.no + ' 영수증을 카운터 프린터로 보냈습니다'); } });
    UI.dialog({ title: '주문 ' + o.no + ' · ' + (o.table === '포장' ? '포장' : '테이블 ' + o.table), body: items, actions: acts,
      onClose: function () { if (/^\/orders\/\d+/.test(UI.path())) history.replaceState(null, '', location.pathname + location.search + '#/orders'); } });
  }
  function cancelConfirm(no) {
    UI.dialog({ title: '주문 ' + no + ' 결제를 취소할까요?', desc: '취소하면 오늘 매출에서 빠지고 주방 화면의 주문도 취소로 표시됩니다.',
      actions: [{ label: '돌아가기' }, { label: '결제 취소', kind: 'danger', action: function () { DB.setStatus(SID, no, 'cancel'); UI.toast('주문 ' + no + ' 결제를 취소했습니다'); UI.render(true); } }],
      onClose: function () { if (/^\/orders\/\d+/.test(UI.path())) history.replaceState(null, '', location.pathname + location.search + '#/orders'); } });
  }
  function viewSoldout() {
    if (!draftSoldout) { draftSoldout = {}; menus().forEach(function (m) { draftSoldout[m.id] = !!m.soldout; }); }
    var changed = menus().filter(function (m) { return !!m.soldout !== !!draftSoldout[m.id]; }).length;
    var nSold = menus().filter(function (m) { return draftSoldout[m.id]; }).length;
    var rows = menus().map(function (m) {
      var on = !!draftSoldout[m.id];
      return { cells: ['<span class="cell-flex">' + (img(m) ? '<img class="thumb24" src="' + img(m) + '" alt="">' : '') + esc(m.name) + '</span>', esc((DB.cats(SID).filter(function (c) { return c.id === m.cat; })[0] || {}).label || ''), won(m.price),
        on ? UI.badge('품절', 'bad') : UI.badge('판매 중', 'good'),
        '<button type="button" class="switch ctl" role="switch" aria-checked="' + on + '" data-sold="' + m.id + '" aria-label="' + esc(m.name) + ' 품절"><span></span></button>'],
        m2: won(m.price) + ' · ' + (on ? '품절' : '판매 중') };
    });
    var body = '<div class="pos-page" data-keep="sold"><div class="wrap"><div class="row-between"><div><h2 class="sub">메뉴 품절</h2><p class="summary mt-2">품절 <b>' + nSold + '개</b> · 판매 중 ' + (menus().length - nSold) + '개' + (changed ? ' · 저장하지 않은 변경 ' + changed + '개' : '') + '</p></div>' +
      '<button type="button" class="btn btn-primary" data-save-sold' + (changed ? '' : ' disabled') + '>' + icon('check') + '품절 저장</button></div>' +
      '<div class="table-wrap">' + UI.table([{ label: '메뉴', m: 'main' }, { label: '분류' }, { label: '가격', cls: 'num' }, { label: '상태', m: 'end' }, { label: '품절', m: 'ctl' }], rows) + '</div>' +
      '<p class="summary mt-4">품절로 저장하면 주문 화면에서 그 메뉴를 누를 수 없고, 주방 화면 품절 목록에도 같이 표시됩니다.</p></div></div>';
    page('/soldout', body, 'is-page');
  }

  /* ---------- 조작 ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-menu-id],[data-best-id],[data-category],[data-pay],[data-inc],[data-dec],[data-del],[data-action="send-order"],[data-sold],[data-save-sold]');
    if (!t || !document.querySelector('.pos-app') || !document.querySelector('.pos-app').contains(t)) return;
    if (t.hasAttribute('data-menu-id') || t.hasAttribute('data-best-id')) {
      var m = menuById(t.getAttribute('data-menu-id') || t.getAttribute('data-best-id')); if (!m || m.soldout) return;
      var ex = cart.items.filter(function (it) { return it.menuId === m.id && !it.opt; })[0];
      if (ex) ex.qty++; else cart.items.push({ menuId: m.id, name: m.name, price: m.price, qty: 1, opt: '' });
      return rerender();
    }
    if (t.hasAttribute('data-category')) { var nc = t.getAttribute('data-category'); cart.cat = cart.cat === nc ? null : nc; var g = document.querySelector('[data-keep="menu"]'); if (g) g.scrollTop = 0; return rerender(); }
    if (t.hasAttribute('data-pay')) { cart.pay = t.getAttribute('data-pay'); return rerender(); }
    if (t.hasAttribute('data-inc')) { cart.items[+t.getAttribute('data-inc')].qty++; return rerender(); }
    if (t.hasAttribute('data-dec')) { var i = +t.getAttribute('data-dec'); cart.items[i].qty--; if (cart.items[i].qty <= 0) cart.items.splice(i, 1); return rerender(); }
    if (t.hasAttribute('data-del')) { cart.items.splice(+t.getAttribute('data-del'), 1); return rerender(); }
    if (t.getAttribute('data-action') === 'send-order') {
      if (!cart.items.length) return;
      var o = DB.addOrder(SID, cart.items, cart.table, cart.pay, '');
      cart.items = []; rerender();
      UI.toast('주문 ' + o.no + ' 주방으로 보냄 · ' + (o.table === '포장' ? '포장' : '테이블 ' + o.table) + ' · ' + won(o.total));
      return;
    }
    if (t.hasAttribute('data-sold')) { var id = t.getAttribute('data-sold'); draftSoldout[id] = !draftSoldout[id]; return rerender(); }
    if (t.hasAttribute('data-save-sold')) {
      var n = 0; menus().forEach(function (mm) { if (!!mm.soldout !== !!draftSoldout[mm.id]) n++; mm.soldout = !!draftSoldout[mm.id]; });
      DB.save(); draftSoldout = null; UI.toast('품절 ' + n + '건 저장 · 주문 화면과 주방 화면에 반영했습니다'); rerender();
    }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-table')) { cart.table = t.value; return rerender(); }
    if (t.hasAttribute('data-opt')) {
      var i = +t.getAttribute('data-opt'); cart.items[i].opt = t.value; return rerender();
    }
  });
  function rerender() { UI.render(true); }

  /* ---------- 라우팅 ---------- */
  UI.before(function (path) {
    if (path === '/login') return null;
    if (!S().session.pos) return '/login';
    return null;
  });
  UI.route(/^\/$/, viewOrder);
  UI.route(/^\/orders$/, function () { viewOrders(); });
  UI.route(/^\/orders\/(\d+)$/, function (no) { viewOrders(no); });
  UI.route(/^\/soldout$/, viewSoldout);
  UI.route(/^\/login$/, function () {
    UI.login({ brand: '솔담 POS', title: '기기 로그인', idLabel: '기기 아이디', id: 'soldam-s1-pos1', onLogin: function () { S().session.pos = true; DB.save(); location.hash = '#/'; } });
  });
  UI.notFound(function () {
    page('/x', '<div class="pos-page"><div class="wrap"><h2 class="sub">없는 화면입니다</h2><p class="summary mt-2">주소를 다시 확인하세요.</p><a class="btn btn-primary mt-6" href="#/">주문 화면으로</a></div></div>', 'is-page');
  });

  /* 초기화 버튼(오른쪽 아래, 바닥 띠 오른쪽 자리): 바닥 띠가 화면에 다 보이고, 대화창이 없고,
     버튼 자리에 걸치는 조작 요소(스크롤 영역에서 잘려 보이지 않는 칸 포함)가 없을 때만 보인다 */
  var SEL = 'a[href],button,input,select,textarea,[role=button],[role=tab],[role=switch],[tabindex]:not([tabindex="-1"])';
  document.documentElement.style.setProperty('--kit-reset-bottom', '10px');
  UI.resetRule = function () {
    if (document.body.classList.contains('has-dlg')) return false;
    var f = document.querySelector('.pos-foot');
    if (f && f.getBoundingClientRect().bottom > innerHeight + 0.5) return false;
    var z = { l: innerWidth - 16 - 96, r: innerWidth - 16, t: innerHeight - 10 - 44, b: innerHeight - 10 };
    var els = document.querySelectorAll(SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i]; if (el.id === 'kit-reset' || el.closest('.toast-host')) continue;
      var r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
      if (Math.min(r.right, z.r) - Math.max(r.left, z.l) > 0.5 && Math.min(r.bottom, z.b) - Math.max(r.top, z.t) > 0.5) return false;
    }
    return true;
  };
  document.addEventListener('scroll', function () { UI.syncReset(); }, true);
  UI.initReset({ position: 'bottom-right', home: '#/' });
  UI.start();
})();
