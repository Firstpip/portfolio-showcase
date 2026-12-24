/* 매장 POS — 성수점 카운터 기기 */
(function () {
  'use strict';
  var D = Data, U = UI, ic = U.icon, esc = U.esc;
  if (!U.guard('pos', 'index.html')) return;
  var STORE = 'SS';
  var store = D.db().idx.store[STORE];
  var user = { name: '성수점 POS 1', role: store.name + ' · 카운터 기기', photo: null };
  var app = document.getElementById('app');
  var SCREENS = { order: '주문', orders: '주문 내역', close: '영업 마감', attendance: '출퇴근' };
  var tb = U.topbar({
    page: 'pos', store: store.name, user: user,
    onMenu: function () {
      var s = cur();
      U.drawer({ title: '매장 POS', items: [
        { href: '#/order', label: '주문', ic: 'receipt', on: s === 'order' },
        { href: '#/orders', label: '주문 내역', ic: 'list', on: s === 'orders' },
        { href: '#/close', label: '영업 마감', ic: 'won', on: s === 'close' },
        { href: '#/attendance', label: '출퇴근', ic: 'clock', on: s === 'attendance' }
      ], note: store.name + ' 카운터 기기' });
    },
    notifs: function () {
      var d = D.db(), out = [];
      d.menus.filter(function (m) { return m.storeId === STORE && m.soldOut; }).forEach(function (m) { out.push({ id: 'sold-' + m.id, title: m.name + ' 품절 중', sub: '통합관리 메뉴에서 판매 상태를 바꿀 수 있어요', href: '#/order', ic: 'pause' }); });
      D.lowItems(STORE).forEach(function (it) { out.push({ id: 'low-' + it.id + '-' + D.TODAY, title: it.name + ' 재고 부족', sub: '안전재고 ' + U.qty(it.safety, it.unit) + ' 아래예요', href: '#/order', ic: 'alert', warn: true }); });
      d.orders.filter(function (o) { return o.storeId === STORE && o.d === D.TODAY && o.status === '조리 중' && D.nowMin() - o.min >= (D.ch().settings.kdsLate || 15); }).forEach(function (o) { out.push({ id: 'late-' + o.id, title: o.no + '번 주문 조리 지연', sub: (D.nowMin() - o.min) + '분째 조리 중', href: '#/orders', ic: 'hourglass', warn: true }); });
      return out;
    }
  });
  document.body.insertBefore(tb, app);
  function cur() { var h = (location.hash || '').replace('#/', '').split('?')[0]; return SCREENS[h] ? h : 'order'; }

  /* ---------- 주문서(장바구니) ---------- */
  var CKEY = 'oneulsang.v1.cart.pos';
  var cart = load();
  function load() { try { return JSON.parse(localStorage.getItem(CKEY)) || fresh(); } catch (e) { return fresh(); } }
  function fresh() { return { lines: [], type: '매장', table: 3, memo: '' }; }
  function save() { try { localStorage.setItem(CKEY, JSON.stringify(cart)); } catch (e) { } }
  function total() { return cart.lines.reduce(function (s, l) { return s + l.price * l.qty; }, 0); }
  function count() { return cart.lines.reduce(function (s, l) { return s + l.qty; }, 0); }
  var lastDone = null;
  var cat = '즐겨찾는 메뉴';

  function menus() { return D.db().menus.filter(function (m) { return m.storeId === STORE; }); }
  function addLine(m, opts, qty) {
    lastDone = null;
    var key = m.id + '|' + opts.map(function (o) { return o.n; }).join(',');
    var ex = cart.lines.filter(function (l) { return l.key === key; })[0];
    if (ex) ex.qty += qty; else cart.lines.push({ key: key, menuId: m.id, name: m.name, qty: qty, opts: opts, price: m.price + opts.reduce(function (s, o) { return s + o.p; }, 0) });
    save(); render();
  }
  function optionModal(m, line) {
    var sel = {}; (line ? line.opts : []).forEach(function (o) { sel[o.g + '|' + o.n] = 1; });
    var q = line ? line.qty : 1;
    var body = m.opts.map(function (g, gi) {
      return '<div class="field" style="margin-bottom:16px"><div class="lbl">' + esc(g.name) + (g.required ? ' <span class="muted">(필수 · 하나 선택)</span>' : ' <span class="muted">(선택)</span>') + '</div><div class="choice-grid" data-g="' + gi + '">' +
        g.items.map(function (it) { var on = !!sel[g.name + '|' + it[0]]; return '<button type="button" class="choice" aria-pressed="' + on + '" data-n="' + esc(it[0]) + '" data-p="' + it[1] + '"><span>' + esc(it[0]) + (it[1] ? '<small>+' + U.n(it[1]) + '원</small>' : '') + '</span><span class="ck">' + ic('check') + '</span></button>'; }).join('') + '</div><div class="err" data-gerr="' + gi + '"></div></div>';
    }).join('') + '<div class="row" style="justify-content:space-between"><span class="lbl" style="font-weight:600">수량</span><div class="stepper"><button type="button" data-q="-1" aria-label="수량 줄이기">' + ic('minus') + '</button><output data-qv>' + q + '</output><button type="button" data-q="1" aria-label="수량 늘리기">' + ic('plus') + '</button></div></div>';
    U.modal({
      title: m.name, body: '<p class="muted" style="margin:0 0 16px">' + U.won(m.price) + '</p>' + body,
      foot: '<button class="btn" type="button" data-close>취소</button><button class="btn btn-primary" type="button" data-add></button>',
      onMount: function (el, api) {
        function price() {
          var p = m.price; el.querySelectorAll('.choice[aria-pressed=true]').forEach(function (b) { p += +b.getAttribute('data-p'); });
          el.querySelector('[data-add]').textContent = (line ? '바꾸기 ' : '담기 ') + U.won(p * q);
        }
        el.querySelectorAll('[data-g]').forEach(function (grid) {
          var g = m.opts[+grid.getAttribute('data-g')];
          grid.querySelectorAll('.choice').forEach(function (b) {
            b.onclick = function () {
              var on = b.getAttribute('aria-pressed') === 'true';
              if (g.required) grid.querySelectorAll('.choice').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
              b.setAttribute('aria-pressed', g.required ? 'true' : String(!on));
              el.querySelector('[data-gerr="' + grid.getAttribute('data-g') + '"]').innerHTML = '';
              price();
            };
          });
        });
        el.querySelectorAll('[data-q]').forEach(function (b) { b.onclick = function () { q = Math.max(1, q + +b.getAttribute('data-q')); el.querySelector('[data-qv]').textContent = q; price(); }; });
        el.querySelector('[data-add]').onclick = function () {
          var opts = [], ok = true;
          m.opts.forEach(function (g, gi) {
            var on = el.querySelectorAll('[data-g="' + gi + '"] .choice[aria-pressed=true]');
            if (g.required && !on.length) { ok = false; el.querySelector('[data-gerr="' + gi + '"]').innerHTML = ic('alert') + esc(U.josa(g.name, '을/를')) + ' 골라 주세요'; }
            on.forEach(function (b) { opts.push({ g: g.name, n: b.getAttribute('data-n'), p: +b.getAttribute('data-p') }); });
          });
          if (!ok) return;
          if (line) { cart.lines.splice(cart.lines.indexOf(line), 1); }
          api.close(); addLine(m, opts, q);
        };
        price();
      }
    });
  }
  function tapMenu(m) {
    if (m.soldOut) { U.toast('품절된 메뉴예요', 'pause'); return; }
    if (m.opts.some(function (g) { return g.required; })) optionModal(m); else addLine(m, [], 1);
  }
  function tableModal() {
    var busy = {}; D.db().orders.forEach(function (o) { if (o.storeId === STORE && o.d === D.TODAY && o.status === '조리 중' && o.table) busy[o.table] = o.no; });
    var h = '<div class="table-grid">'; for (var i = 1; i <= store.tables; i++) h += '<button type="button" class="choice" aria-pressed="' + (cart.table === i) + '" data-t="' + i + '"><span>' + i + (busy[i] ? '<small>' + busy[i] + '번 조리 중</small>' : '') + '</span><span class="ck">' + ic('check') + '</span></button>';
    U.modal({ title: '테이블 선택', body: h + '</div>', foot: '<button class="btn" type="button" data-close>닫기</button>', onMount: function (el, api) {
      el.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { cart.table = +b.getAttribute('data-t'); cart.type = '매장'; save(); api.close(); render(); }; });
    } });
  }
  function memoModal() {
    U.modal({ title: '요청사항', body: '<div class="field"><label for="memo">주방에 전할 말</label><input class="input" id="memo" maxlength="40" value="' + esc(cart.memo) + '" placeholder="예: 소금 적게 부탁드려요"></div><div class="chips" style="margin-top:12px">' + ['소금 적게 부탁드려요', '드레싱 따로 주세요', '나눠 먹을 접시 2개'].map(function (t) { return '<button type="button" class="cchip" data-m="' + t + '" aria-pressed="false">' + t + '</button>'; }).join('') + '</div>',
      foot: '<button class="btn" type="button" data-close>취소</button><button class="btn btn-primary" type="button" data-ok>저장</button>',
      onMount: function (el, api) {
        el.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { el.querySelector('#memo').value = b.getAttribute('data-m'); }; });
        el.querySelector('[data-ok]').onclick = function () { cart.memo = el.querySelector('#memo').value.trim(); save(); api.close(); render(); };
      } });
  }
  function payModal() {
    if (!cart.lines.length) return;
    var method = null, amt = total();
    U.modal({
      title: '결제', size: '',
      body: '<div class="pay-total"><div class="cap">' + (cart.type === '매장' ? '테이블 ' + cart.table : '포장') + ' · 메뉴 ' + count() + '개</div><b>' + U.won(amt) + '</b></div>' +
        '<div class="field"><div class="lbl">결제 수단</div><div class="choice-grid">' +
        '<button type="button" class="choice" data-m="카드" data-testid="pay-method-card" aria-pressed="false"><span>카드</span><span class="ck">' + ic('check') + '</span></button>' +
        '<button type="button" class="choice" data-m="간편결제" aria-pressed="false"><span>간편결제</span><span class="ck">' + ic('check') + '</span></button>' +
        '<button type="button" class="choice" data-m="현금" aria-pressed="false"><span>현금</span><span class="ck">' + ic('check') + '</span></button></div></div>' +
        '<div data-cash hidden style="margin-top:16px"><div class="field"><label for="recv">받은 금액</label><input class="input tnum" id="recv" inputmode="numeric" value="' + amt + '"></div><div class="chips" style="margin-top:8px">' + [amt, Math.ceil(amt / 10000) * 10000, Math.ceil(amt / 50000) * 50000].filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (v) { return '<button type="button" class="cchip" data-recv="' + v + '" aria-pressed="false">' + U.won(v) + '</button>'; }).join('') + '</div><p class="sum-row" style="margin:12px 0 0"><span>거스름돈</span><b data-change>0원</b></p></div>' +
        '<p class="pay-stat" data-pstat aria-live="polite"></p>',
      foot: '<button class="btn" type="button" data-close>취소</button><button class="btn btn-primary" type="button" data-testid="pay-confirm" disabled>결제 수단을 골라 주세요</button>',
      onMount: function (el, api) {
        var ok = el.querySelector('[data-testid=pay-confirm]');
        function recalc() { var r = +el.querySelector('#recv').value.replace(/\D/g, '') || 0; el.querySelector('[data-change]').textContent = U.won(Math.max(0, r - amt)); if (method === '현금') { ok.disabled = r < amt; ok.textContent = r < amt ? '받은 금액이 모자라요' : U.won(amt) + ' 결제 완료'; } }
        el.querySelectorAll('[data-m]').forEach(function (b) {
          b.onclick = function () {
            method = b.getAttribute('data-m');
            el.querySelectorAll('[data-m]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
            el.querySelector('[data-cash]').hidden = method !== '현금';
            ok.disabled = false; ok.textContent = method === '현금' ? U.won(amt) + ' 결제 완료' : U.won(amt) + ' ' + method + ' 결제 요청';
            el.querySelector('[data-pstat]').textContent = '';
            if (method === '현금') recalc();
          };
        });
        el.querySelector('#recv').oninput = recalc;
        el.querySelectorAll('[data-recv]').forEach(function (b) { b.onclick = function () { el.querySelector('#recv').value = b.getAttribute('data-recv'); recalc(); }; });
        function finish() {
          var o = D.act.placeOrder(STORE, cart.lines, { type: cart.type, table: cart.table, pay: method, memo: cart.memo });
          lastDone = o; cart = fresh(); save(); api.close(); render();
          U.toast(o.no + '번 주문을 주방으로 보냈어요', 'send');
        }
        ok.onclick = function () {
          if (!method || ok.disabled) return;
          if (method === '현금') { finish(); return; }
          // 카드·간편결제: 단말기 승인 대기 → 승인 완료 → 주문 접수
          var st = el.querySelector('[data-pstat]');
          ok.disabled = true; el.querySelectorAll('[data-m]').forEach(function (x) { x.disabled = true; });
          st.innerHTML = '<span class="spin" aria-hidden="true"></span>' + (method === '카드' ? '단말기에 카드를 꽂거나 대 주세요 · 승인 대기 중' : '단말기에 결제 바코드를 보여 주세요 · 승인 대기 중');
          setTimeout(function () { st.innerHTML = ic('check', 'ico-16') + '승인 완료 · 승인번호 ' + String(30000000 + D.db().orders.length * 7919 % 69999999).slice(0, 8); setTimeout(finish, 400); }, 900);
        };
      }
    });
  }

  /* 원본 포스처럼 한 화면을 칸으로 나눈 고정 격자 — 남는 칸은 빈 자리로 둔다(4×4) */
  function emptySlots(n) {
    if (matchMedia('(max-width: 760px)').matches) return '';
    var slots = 16;
    var out = ''; for (var i = n; i < slots; i++) out += '<span class="tile-empty" aria-hidden="true"></span>';
    return out;
  }
  /* ---------- 화면: 주문 ---------- */
  function renderOrder(main) {
    var ms = menus();
    var cats = ['즐겨찾는 메뉴'].concat(ms.map(function (m) { return m.cat; }).filter(function (c, i, a) { return a.indexOf(c) === i; }));
    if (cats.indexOf(cat) < 0) cat = cats[0];
    var shown = ms.filter(function (m) { return cat === '즐겨찾는 메뉴' ? m.fav : m.cat === cat; });
    var stock = D.stockOf(STORE);
    var inCart = {}; cart.lines.forEach(function (l) { inCart[l.menuId] = (inCart[l.menuId] || 0) + l.qty; });
    var nextNo = (function () { var n = 0; D.db().orders.forEach(function (o) { if (o.storeId === STORE && o.d === D.TODAY && o.no > n) n = o.no; }); return n + 1; })();
    var lines = cart.lines.map(function (l, i) {
      return '<div class="line"><button type="button" class="line-name" data-edit="' + i + '"><span>' + esc(l.name) + '</span>' + l.opts.map(function (o) { return '<span class="op">ㄴ ' + esc(o.n) + (o.p ? ' +' + U.n(o.p) : '') + '</span>'; }).join('') + '</button><span class="line-price">' + U.won(l.price * l.qty) + '</span>' +
        '<div class="stepper"><button type="button" data-dec="' + i + '" aria-label="' + esc(l.name) + ' 하나 빼기">' + ic(l.qty === 1 ? 'trash' : 'minus') + '</button><span class="sv">' + l.qty + '</span><button type="button" data-inc="' + i + '" aria-label="' + esc(l.name) + ' 하나 더">' + ic('plus') + '</button></div></div>';
    }).join('');
    main.innerHTML = '<div class="pos-wrap"><section class="pos-left" aria-label="메뉴">' +
      '<div class="tabrow"><div class="tabs" role="tablist" aria-label="메뉴 분류">' + cats.map(function (c) { return '<button type="button" class="tab ' + (c === cat ? 'is-on' : '') + '" role="tab" aria-selected="' + (c === cat) + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div></div>' +
      '<div class="pos-scroll"><h1 class="sr-only">주문</h1><div class="menu-grid" data-testid="menu-grid">' + shown.map(function (m) {
        var left = D.servingsLeft(m, stock); var sel = inCart[m.id];
        var badge = m.soldOut ? '<span class="t-stock">품절</span>' : (left != null && left <= 9 ? '<span class="t-stock" aria-label="남은 수량 ' + left + '">' + left + '</span>' : '');
        return '<button type="button" class="tile ' + (sel ? 'is-sel' : '') + (m.soldOut ? ' is-out' : '') + '" data-testid="menu-tile" data-menu-id="' + m.id + '" aria-label="' + esc(m.name) + ' ' + U.won(m.price) + (m.soldOut ? ' 품절' : '') + (sel ? ' 담김 ' + sel + '개' : '') + '">' +
          '<span class="t-n">' + esc(m.name) + '</span><span class="t-p">' + U.won(m.price) + '</span>' + badge + '<span class="t-sel">' + ic('check') + sel + '</span></button>';
      }).join('') + emptySlots(shown.length) + '</div></div></section>' +
      '<aside class="sheet" aria-label="주문서"><div class="sheet-head"><h2>주문서 <span>' + nextNo + '번</span></h2><button type="button" class="btn btn-text" data-clear ' + (cart.lines.length ? '' : 'disabled') + '>비우기</button></div>' +
      '<div class="sheet-type"><button type="button" class="choice" data-type="매장" aria-pressed="' + (cart.type === '매장') + '"><span>매장</span><span class="ck">' + ic('check') + '</span></button><button type="button" class="choice" data-type="포장" aria-pressed="' + (cart.type === '포장') + '"><span>포장</span><span class="ck">' + ic('check') + '</span></button>' +
      '<button type="button" class="btn btn-white" data-table ' + (cart.type === '포장' ? 'disabled' : '') + '>' + (cart.type === '포장' ? '테이블 없음' : '테이블 ' + cart.table) + ic('chevD') + '</button></div>' +
      '<div class="lines">' + (lastDone ? '<div class="done-card" data-testid="order-done" role="status"><span class="big">' + ic('check') + '</span><b>' + lastDone.no + '번 주문을 받았어요</b><p>주방 화면으로 보냈어요 · ' + lastDone.pay + ' ' + U.won(lastDone.amount) + '</p><a class="btn btn-white" href="#/orders?o=' + encodeURIComponent(lastDone.id) + '">주문 내역 보기</a></div>' : '') +
      (lines || (lastDone ? '' : '<div class="sheet-empty">' + ic('receipt') + '<b>담긴 메뉴가 없어요</b><span class="small">왼쪽 메뉴를 누르면 여기에 담겨요</span></div>')) + '</div>' +
      (cart.memo ? '<div class="sheet-memo">' + ic('info', 'ico-16') + esc(cart.memo) + '</div>' : '') +
      '<div class="sheet-foot"><div class="sum-row"><span>메뉴 ' + count() + '개</span><span>' + U.won(total()) + '</span></div><div class="sum-total"><span>결제할 금액</span><b>' + U.won(total()) + '</b></div>' +
      '<div class="sheet-actions"><button type="button" class="btn" data-memo>' + ic('edit') + '요청사항</button></div>' +
      '<button type="button" class="btn btn-primary btn-pay" data-testid="pay" ' + (cart.lines.length ? '' : 'disabled') + '>' + (cart.lines.length ? U.won(total()) + ' 결제' : '결제') + '</button></div></aside></div>';
    main.querySelectorAll('[data-cat]').forEach(function (b) { b.onclick = function () { cat = b.getAttribute('data-cat'); render(); }; });
    main.querySelectorAll('[data-menu-id]').forEach(function (b) { b.onclick = function () { tapMenu(D.db().idx.menu[b.getAttribute('data-menu-id')]); }; });
    main.querySelectorAll('[data-inc]').forEach(function (b) { b.onclick = function () { cart.lines[+b.getAttribute('data-inc')].qty++; save(); render(); }; });
    main.querySelectorAll('[data-dec]').forEach(function (b) { b.onclick = function () { var l = cart.lines[+b.getAttribute('data-dec')]; l.qty--; if (!l.qty) cart.lines.splice(cart.lines.indexOf(l), 1); save(); render(); }; });
    main.querySelectorAll('[data-edit]').forEach(function (b) { b.onclick = function () { var l = cart.lines[+b.getAttribute('data-edit')]; var m = D.db().idx.menu[l.menuId]; if (m.opts.length) optionModal(m, l); else U.toast('옵션이 없는 메뉴예요. 수량만 바꿀 수 있어요', 'info'); }; });
    main.querySelectorAll('[data-type]').forEach(function (b) { b.onclick = function () { cart.type = b.getAttribute('data-type'); save(); render(); }; });
    main.querySelector('[data-table]').onclick = tableModal;
    main.querySelector('[data-memo]').onclick = memoModal;
    main.querySelector('[data-clear]').onclick = function () { U.confirm({ title: '주문서를 비울까요?', body: '담은 메뉴 ' + count() + '개가 모두 빠져요.', ok: '비우기', danger: true }).then(function (ok) { if (ok) { cart = fresh(); save(); render(); } }); };
    main.querySelector('[data-testid=pay]').onclick = payModal;
  }

  /* ---------- 화면: 주문 내역 ---------- */
  var ofilter = '전체', selId = null;
  function statusBadge(o) {
    if (o.status === '조리 중') return '<span class="badge badge-blue">' + ic('hourglass') + '조리 중</span>';
    if (o.status === '환불') return '<span class="badge badge-red">' + ic('undo') + '환불</span>';
    return '<span class="badge">' + ic('check') + '조리 완료</span>';
  }
  function renderOrders(main) {
    var q = (location.hash.split('?')[1] || ''); var m = /o=([^&]+)/.exec(q); if (m) { selId = decodeURIComponent(m[1]); ofilter = '전체'; history.replaceState(null, '', '#/orders'); }
    var all = D.db().orders.filter(function (o) { return o.storeId === STORE && o.d === D.TODAY; }).sort(function (a, b) { return b.no - a.no; });
    var cnt = { '전체': all.length, '조리 중': 0, '조리 완료': 0, '환불': 0 }; all.forEach(function (o) { cnt[o.status]++; });
    var list = all.filter(function (o) { return ofilter === '전체' || o.status === ofilter; });
    if (!selId || !list.some(function (o) { return o.id === selId; })) selId = list[0] ? list[0].id : null;
    var sel = all.filter(function (o) { return o.id === selId; })[0];
    main.innerHTML = '<div class="pos-wrap"><section class="pos-left"><div class="tabrow"><div class="tabs" role="tablist" aria-label="주문 상태">' + ['전체', '조리 중', '조리 완료', '환불'].map(function (f) { return '<button type="button" class="tab ' + (f === ofilter ? 'is-on' : '') + '" role="tab" aria-selected="' + (f === ofilter) + '" data-f="' + f + '">' + f + '<span class="cnt">' + cnt[f] + '</span></button>'; }).join('') + '</div><div class="tools"><span class="small muted">' + U.date(D.TODAY) + ' (' + U.wd(D.TODAY) + ')</span></div></div>' +
      '<div class="pos-scroll"><h1 class="sr-only">오늘 주문 내역</h1><div class="olist">' + (list.length ? '<div class="obox" role="listbox" aria-label="주문 목록">' + list.map(function (o) {
        return '<button type="button" class="orow" role="option" aria-selected="' + (o.id === selId) + '" data-o="' + o.id + '"><span class="o-no">' + o.no + '</span><span class="o-time">' + U.time(o.min) + '</span><span class="o-sum">' + esc(o.items[0].name + (o.items.length > 1 ? ' 외 ' + (o.items.length - 1) + '개' : '')) + '<small>' + (o.table ? '매장 · 테이블 ' + o.table : '포장') + ' · ' + o.pay + '</small></span>' + statusBadge(o) + '<span class="o-amt">' + U.won(o.amount) + '</span></button>';
      }).join('') + '</div>' : '<div class="empty">' + ic('receipt') + '조건에 맞는 주문이 없어요<button class="btn" type="button" data-f="전체">거르기 지우기</button></div>') + '</div></div></section>' +
      '<aside class="sheet" aria-label="주문 상세">' + (sel ? orderDetail(sel) : '<div class="sheet-empty">' + ic('receipt') + '주문을 고르면 자세히 보여요</div>') + '</aside></div>';
    main.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function () { ofilter = b.getAttribute('data-f'); selId = null; render(); }; });
    main.querySelectorAll('[data-o]').forEach(function (b) { b.onclick = function () { selId = b.getAttribute('data-o'); render(); }; });
    var rf = main.querySelector('[data-refund]');
    if (rf) rf.onclick = function () { U.confirm({ title: sel.no + '번 주문을 환불할까요?', body: sel.pay + ' ' + U.won(sel.amount) + '을 돌려주고 매출에서 빼요. 주방 화면에서도 사라져요.', ok: '환불', danger: true }).then(function (ok) { if (ok) { D.act.refundOrder(sel.id); U.toast(sel.no + '번 주문을 환불했어요', 'undo'); } }); };
    var rp = main.querySelector('[data-reprint]'); if (rp) rp.onclick = function () { U.toast(sel.no + '번 영수증을 프린터로 보냈어요', 'receipt'); };
  }
  function orderDetail(o) {
    var steps = [['접수', o.min], ['조리 중', o.min], ['조리 완료', o.doneMin]];
    var stage = o.status === '조리 완료' ? 3 : o.status === '조리 중' ? 2 : 1;
    return '<div class="sheet-head"><h2>' + o.no + '번 주문 <span>' + (o.table ? '테이블 ' + o.table : '포장') + '</span></h2>' + statusBadge(o) + '</div><div class="detail">' +
      (o.status === '환불' ? '<p class="warn-text" style="margin:16px 0">' + ic('undo') + U.time(o.refundMin) + ' 환불 처리됨</p>' : '<div class="steps">' + steps.map(function (s, i) { var on = i < stage; return '<div class="step ' + (on ? 'is-on' : '') + '"><span class="dot">' + (on ? ic('check') : '') + '</span><b>' + s[0] + '</b>' + (on && s[1] != null && i !== 1 ? U.time(s[1]) : (i === 1 && on ? '주방 화면' : '')) + '</div>'; }).join('') + '</div>') +
      o.items.map(function (it) { return '<div class="ditem"><div><b>' + esc(it.name) + '</b> × ' + it.qty + it.opts.map(function (op) { return '<span class="op">ㄴ ' + esc(op.n) + (op.p ? ' +' + U.n(op.p) : '') + '</span>'; }).join('') + '</div><span class="tnum">' + U.won(it.price * it.qty) + '</span></div>'; }).join('') +
      (o.memo ? '<div class="kmemo" style="margin:12px 0;padding:8px;background:var(--bg-soft);border-radius:6px;display:flex;gap:8px">' + ic('info', 'ico-16') + esc(o.memo) + '</div>' : '') +
      '<dl class="dl" style="margin-top:16px"><dt>접수 시각</dt><dd>' + U.date(o.d) + ' ' + U.time(o.min) + '</dd><dt>결제 수단</dt><dd>' + o.pay + '</dd><dt>결제 금액</dt><dd><b>' + U.won(o.amount) + '</b></dd><dt>주문 번호</dt><dd>' + o.id + '</dd></dl></div>' +
      '<div class="sheet-foot"><div class="sheet-actions"><button type="button" class="btn" data-reprint>' + ic('receipt') + '영수증 출력</button>' + (o.status !== '환불' ? '<button type="button" class="btn btn-danger" data-refund>환불</button>' : '') + '</div></div>';
  }

  /* ---------- 화면: 영업 마감 ---------- */
  function renderClose(main) {
    var today = D.ordersOf(STORE, D.TODAY, D.TODAY);
    var s = D.summarize(today);
    var lw = D.summarize(D.ordersOf(STORE, D.TODAY - 7, D.TODAY - 7).filter(function (o) { return o.min <= D.nowMin(); }));
    var diff = s.gross - lw.gross;
    var closed = D.ch().closes[STORE + '-' + D.TODAY];
    var byH = {}; today.forEach(function (o) { if (o.status !== '환불') { var h = Math.floor(o.min / 60); byH[h] = (byH[h] || 0) + o.amount; } });
    var hs = []; for (var h = Math.floor(store.open[0] / 60); h <= Math.min(21, Math.floor(D.nowMin() / 60)); h++) hs.push(h);
    var max = Math.max.apply(null, hs.map(function (h) { return byH[h] || 0; }).concat([1]));
    var peak = hs.reduce(function (a, h) { return (byH[h] || 0) > (byH[a] || 0) ? h : a; }, hs[0]);
    var startCash = 200000, expect = startCash + s.byPay['현금'];
    var pays = [['카드', ''], ['간편결제', 'alt2'], ['현금', 'alt']];
    main.innerHTML = '<div class="pos-wrap"><section class="pos-left"><div class="tabrow"><div class="tabs"><span class="tab is-on" aria-current="page">오늘 매출</span></div><div class="tools"><span class="small muted">' + U.date(D.TODAY) + ' (' + U.wd(D.TODAY) + ') ' + U.time(store.open[0]) + ' 개점 · ' + U.time(D.nowMin()) + ' 기준</span></div></div>' +
      '<div class="pos-scroll"><div class="pane"><h1 class="sr-only">영업 마감</h1>' +
      '<div class="kpis"><div class="kpi"><div class="k-label">실매출</div><div class="k-val">' + U.won(s.gross) + '</div><div class="k-sub ' + (diff >= 0 ? 'up' : 'down') + '">지난주 목요일 같은 시각보다 ' + U.signedWon(diff) + '</div></div>' +
      '<div class="kpi"><div class="k-label">주문 건 / 건당 평균가</div><div class="k-val">' + U.slash(s.count + '건', U.won(s.avg)) + '</div><div class="k-sub muted">조리 중 ' + s.active + '건 포함</div></div>' +
      '<div class="kpi" style="border-top:1px solid var(--grey-200)"><div class="k-label">환불</div><div class="k-val">' + (s.refund ? '−' + U.n(s.refund) : '0') + '원</div><div class="k-sub muted">' + s.refundCount + '건</div></div>' +
      '<div class="kpi" style="border-top:1px solid var(--grey-200)"><div class="k-label">포장 매출</div><div class="k-val">' + U.won(s.byType['포장']) + '</div><div class="k-sub muted">' + s.byTypeCount['포장'] + '건</div></div></div>' +
      '<div class="box box-pad"><div class="bar-track" style="height:10px">' + pays.map(function (p) { return '<div class="bar-fill ' + p[1] + '" style="width:' + (s.gross ? s.byPay[p[0]] / s.gross * 100 : 0) + '%"></div>'; }).join('') + '</div>' +
      pays.map(function (p) { return '<div class="share-row"><span class="legend-dot ' + p[1] + '"></span><b>' + p[0] + '</b><span class="pct">' + (s.gross ? Math.round(s.byPay[p[0]] / s.gross * 100) : 0) + '%</span><span class="v">' + U.won(s.byPay[p[0]]) + ' (' + s.byPayCount[p[0]] + '건)</span></div>'; }).join('') + '</div>' +
      '<div class="box box-pad"><div class="sec-head" style="margin-bottom:0"><h2 class="sec-title" style="font-size:17px">시간대별 매출</h2><span class="small muted">가장 바쁜 시간 ' + peak + '시</span></div><div class="hours-chart">' + hs.map(function (h) { var v = byH[h] || 0; return '<div class="hc-col"><span class="hc-v">' + U.barLabel(v, h === peak) + '</span><div class="hc-bar ' + (h === peak ? 'is-peak' : '') + '" style="height:' + Math.max(2, v / max * 120) + 'px" title="' + h + '시 ' + U.won(v) + '"></div><span class="hc-l">' + h + '시</span></div>'; }).join('') + '</div></div>' +
      '<p class="summary-line">실매출이 지난주 목요일보다<br>' + U.won(Math.abs(diff)) + ' ' + (diff >= 0 ? '늘었어요' : '줄었어요') + '</p></div></div></section>' +
      '<aside class="sheet" aria-label="시재 확인"><div class="sheet-head"><h2>시재 확인</h2>' + (closed ? '<span class="badge">' + ic('check') + '마감 완료</span>' : '') + '</div><div class="detail" style="padding-top:16px">' +
      '<dl class="dl"><dt>준비금</dt><dd>' + U.won(startCash) + '</dd><dt>현금 매출</dt><dd>' + U.won(s.byPay['현금']) + '</dd><dt>있어야 할 현금</dt><dd><b>' + U.won(expect) + '</b></dd></dl>' +
      (closed ? '<div class="done-card" style="margin:20px 0"><span class="big">' + ic('check') + '</span><b>' + U.time(closed.at) + ' 마감했어요</b><p>센 현금 ' + U.won(closed.cash) + ' · 차이 ' + U.signedWon(closed.cash - expect) + '</p></div>' :
        '<div class="field" style="margin-top:20px"><label for="cash">센 현금</label><input class="input tnum" id="cash" inputmode="numeric" value="" placeholder="금액을 입력해요" style="font-size:20px;font-weight:700;text-align:right"><div class="err"></div></div><p class="sum-row" style="margin:8px 0 12px"><span>차이</span><b data-gap>—</b></p>' + U.keypad('cash')) + '</div>' +
      '<div class="sheet-foot">' + (closed ? '<button type="button" class="btn btn-lg" data-reopen>마감 취소</button>' : '<button type="button" class="btn btn-primary btn-pay" data-close-day>영업 마감</button>') + '</div></aside></div>';
    var cash = main.querySelector('#cash');
    if (cash) {
      var upd = function () { var v = +cash.value.replace(/\D/g, ''); cash.value = v ? U.n(v) : ''; main.querySelector('[data-gap]').textContent = v ? U.signedWon(v - expect) : '—'; U.fieldError(cash, null); };
      cash.oninput = upd;
      U.bindKeypad(main, cash, function () { cash.value = cash.value.replace(/,/g, ''); upd(); });
      main.querySelector('[data-close-day]').onclick = function () {
        var v = +cash.value.replace(/\D/g, '');
        if (!v) { U.fieldError(cash, '센 현금을 입력해 주세요'); cash.focus(); return; }
        U.confirm({ title: '오늘 영업을 마감할까요?', body: '실매출 ' + U.won(s.gross) + ' · 주문 ' + s.count + '건 · 시재 차이 ' + U.signedWon(v - expect), ok: '마감' }).then(function (ok) { if (ok) { D.act.closeDay(STORE, v); U.toast('영업을 마감했어요'); } });
      };
    }
    var ro = main.querySelector('[data-reopen]'); if (ro) ro.onclick = function () { U.confirm({ title: '마감을 취소할까요?', body: '시재 기록이 지워지고 다시 입력할 수 있어요.', ok: '마감 취소' }).then(function (ok) { if (ok) { D.act.reopenDay(STORE); U.toast('마감을 취소했어요', 'undo'); } }); };
  }

  /* ---------- 화면: 출퇴근 ---------- */
  var afilter = '오늘 근무';
  function renderAttendance(main) {
    var d = D.db();
    var shifts = d.shifts.filter(function (s) { return s.storeId === STORE && s.d === D.TODAY; }).sort(function (a, b) { return a.start - b.start; });
    var rows = shifts.map(function (s) { var a = d.attBy[s.id]; return { s: s, a: a, p: d.idx.staff[s.staffId], st: D.attStatus(s, a) }; });
    var on = rows.filter(function (r) { return r.a && r.a.inMin != null && r.a.outMin == null; });
    var off = rows.filter(function (r) { return r.a && r.a.outMin != null; });
    var list = afilter === '근무 중' ? on : afilter === '퇴근' ? off : rows;
    main.innerHTML = '<div class="pos-left" style="height:calc(100vh - 56px)"><div class="tabrow"><div class="tabs" role="tablist">' + [['오늘 근무', rows.length], ['근무 중', on.length], ['퇴근', off.length]].map(function (f) { return '<button type="button" class="tab ' + (f[0] === afilter ? 'is-on' : '') + '" role="tab" aria-selected="' + (f[0] === afilter) + '" data-af="' + f[0] + '">' + f[0] + '<span class="cnt">' + f[1] + '</span></button>'; }).join('') + '</div><div class="tools"><span class="small muted">근무표 기준 · ' + U.date(D.TODAY) + ' (' + U.wd(D.TODAY) + ') ' + U.time(D.nowMin()) + '</span></div></div>' +
      '<div class="pos-scroll"><h1 class="sr-only">출퇴근</h1>' + (list.length ? '<div class="staff-grid">' + list.map(function (r) {
        var s = r.s, a = r.a || {}, st = r.st;
        var late = st === '지각' || st === '미출근';
        var stBadge = st === '근무 중' ? '<span class="badge badge-blue st">' + ic('clock') + '근무 중</span>' : late ? '<span class="badge badge-red st">' + ic('alert') + st + '</span>' : s.leave ? '<span class="badge st">' + ic('leave') + '휴가</span>' : '<span class="badge st">' + (a.outMin != null ? ic('check') : '') + (a.outMin != null ? '퇴근' : st) + '</span>';
        var act = s.leave && s.leave.days >= 1 ? '<button type="button" class="btn" disabled>휴가</button>' : a.inMin == null ? '<button type="button" class="btn btn-primary" data-in="' + s.id + '">출근</button>' : a.outMin == null ? '<button type="button" class="btn btn-dark" data-out="' + s.id + '">퇴근</button>' : '<button type="button" class="btn" disabled>' + ic('check') + '퇴근 완료</button>';
        return '<article class="scard ' + (late ? 'is-late' : '') + (a.outMin != null ? ' is-off' : '') + '"><div class="scard-head">' + U.avatar(r.p, 40) + '<div><b>' + esc(r.p.name) + '</b><span class="small muted">' + r.p.role + (s.pos && s.pos !== r.p.role ? ' · ' + s.pos : '') + '</span></div>' + stBadge + '</div>' +
          '<div class="scard-body"><dl class="dl" style="grid-template-columns:72px 1fr;gap:8px 12px"><dt>예정</dt><dd>' + U.time(s.start) + '–' + U.time(s.end) + (s.brk ? ' · 휴게 ' + s.brk + '분' : '') + '</dd><dt>출근</dt><dd>' + U.time(a.inMin) + '</dd><dt>퇴근</dt><dd>' + U.time(a.outMin) + '</dd></dl></div><div class="scard-foot">' + act + '</div></article>';
      }).join('') + '</div>' : '<div class="empty">' + ic('users') + '조건에 맞는 직원이 없어요<button class="btn" type="button" data-af="오늘 근무">거르기 지우기</button></div>') + '</div></div>';
    main.querySelectorAll('[data-af]').forEach(function (b) { b.onclick = function () { afilter = b.getAttribute('data-af'); render(); }; });
    main.querySelectorAll('[data-in]').forEach(function (b) { b.onclick = function () { var s = d.idx.shift[b.getAttribute('data-in')]; D.act.clockIn(s.id); U.toast(d.idx.staff[s.staffId].name + ' 님 ' + U.time(D.nowMin()) + ' 출근'); }; });
    main.querySelectorAll('[data-out]').forEach(function (b) { b.onclick = function () { var s = d.idx.shift[b.getAttribute('data-out')]; U.confirm({ title: d.idx.staff[s.staffId].name + ' 님 퇴근할까요?', body: '퇴근 시각을 ' + U.time(D.nowMin()) + '에 기록해요.', ok: '퇴근' }).then(function (ok) { if (ok) { D.act.clockOut(s.id); U.toast(d.idx.staff[s.staffId].name + ' 님 퇴근 기록'); } }); }; });
  }

  function render() {
    var s = cur();
    tb.setScreen(SCREENS[s]); tb.refresh();
    document.body.style.setProperty('--kit-reset-bottom', s === 'order' ? '80px' : s === 'close' ? '100px' : '16px');
    var main = document.createElement('main'); main.id = 'main'; main.setAttribute('data-screen', s);
    ({ order: renderOrder, orders: renderOrders, close: renderClose, attendance: renderAttendance })[s](main);
    var old = document.getElementById('main');
    var keep = old && old.querySelector('.pos-scroll') ? old.querySelector('.pos-scroll').scrollTop : 0;
    if (old) old.replaceWith(main); else app.appendChild(main);
    var sc = main.querySelector('.pos-scroll'); if (sc && old && old.getAttribute('data-screen') === s) sc.scrollTop = keep;
  }
  D.onChange(render);
  window.addEventListener('hashchange', function () { lastDone = null; render(); });
  if (!location.hash) history.replaceState(null, '', '#/order');
  render();
  U.setupReset('pos');
})();
