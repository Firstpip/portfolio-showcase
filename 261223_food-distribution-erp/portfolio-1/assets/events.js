/* 온새미 ERP — 조작·대화상자·저장 */
(function (root) {
  'use strict';
  var App = root.App, e = App.esc, I = App.icon;
  function S() { return App.S; }
  function today() { return '2026.12.23'; }
  function nowStamp() { return App.now(); }

  /* ── 필터 → 주소 ───────────────────── */
  var filterT;
  function setQuery(path, patch) {
    var r = App.parse(); var q = {}; Object.keys(r.q).forEach(function (k) { q[k] = r.q[k]; });
    Object.keys(patch).forEach(function (k) { q[k] = patch[k]; }); delete q.page;
    history.replaceState(null, '', location.pathname + location.search + App.qs(path, q)); App.render();
  }
  var FILTERS = { 'inv-filter': '/inventory', 'cust-filter': '/customers', 'al-filter': '/alerts', 'sup-filter': '/suppliers', 'sheet-filter': '/po/sheets', 'rep-filter': '/po/report' };

  /* ── 대화상자 양식 ─────────────────── */
  function regionOpts(inc) { return S().regions.map(function (r) { return [r.id, r.name + (r.branch === '경상' ? ' (경상 지사)' : '')]; }); }
  function itemOpts() { return S().items.filter(function (it) { return it.wh === '인천'; }).slice(0, 200).map(function (it) { return [it.id, it.name + ' ' + it.spec + ' · 재고 ' + it.stock + it.unit]; }); }
  function custOpts() { return S().customers.map(function (c) { return [c.id, c.name + ' · ' + App.regionName(c.region)]; }); }
  function daysChips(name, sel) { return '<div class="chips">' + ['월', '화', '수', '목', '금', '토'].map(function (d) { return '<label class="chipcheck"><input type="checkbox" name="' + name + '" value="' + d + '"' + (sel.indexOf(d) >= 0 ? ' checked' : '') + '><span class="cbox">' + App.icon('check', 'ico-16') + '</span>' + d + '</label>'; }).join('') + '</div>'; }
  function val(f, n) { var el = f.querySelector('[name="' + n + '"]'); return el ? String(el.value).trim() : ''; }
  function checked(f, n) { return [].map.call(f.querySelectorAll('[name="' + n + '"]:checked'), function (x) { return x.value; }); }
  function intOk(v) { return /^\d+$/.test(String(v).replace(/,/g, '')); }
  function toInt(v) { return parseInt(String(v).replace(/,/g, ''), 10); }
  function firstErr(f) { var x = f.querySelector('[aria-invalid=true]'); if (x) x.focus(); }

  function customerDialog(c) {
    var s = S(); var sales = s.staff.filter(function (x) { return x.dept === '영업팀'; });
    App.dialog({
      title: c ? '거래처 수정' : '거래처 추가', desc: c ? '' : '배송 요일과 권역은 자동 배차의 기준이 됩니다.', submitId: 'customer-save', submit: '저장',
      body: App.frow('상호', 'customer-name', '<input class="input" id="f-customer-name" name="customer-name" value="' + e(c ? c.name : '') + '" placeholder="예: 다온식당">') +
        App.frow('권역', 'customer-region', '<select class="select" id="f-customer-region" name="customer-region"><option value="">권역 선택</option>' + regionOpts().map(function (o) { return '<option value="' + e(o[0]) + '"' + (c && c.region === o[0] ? ' selected' : '') + '>' + e(o[1]) + '</option>'; }).join('') + '</select>') +
        '<div class="frow"><span class="flab">배송 요일</span><div>' + daysChips('days', c ? c.days : ['월', '수', '금']) + '<p class="field-err" data-err="days"></p></div></div>' +
        App.frow('주소(동)', 'addr', '<input class="input" id="f-addr" name="addr" value="' + e(c ? c.address : '') + '" placeholder="예: 다산동">') +
        App.frow('사업자등록번호', 'bizNo', '<input class="input tnum" id="f-bizNo" name="bizNo" value="' + e(c ? c.bizNo : '') + '" placeholder="000-00-00000">') +
        App.frow('영업 담당', 'manager', App.sel('manager', sales.map(function (x) { return [x.id, x.name]; }), c ? c.manager : sales[1].id, ' id="f-manager"')),
      onSubmit: function (f) {
        var ok = App.fieldErr(f, 'customer-name', val(f, 'customer-name') ? '' : '상호를 넣어 주세요');
        ok = App.fieldErr(f, 'customer-region', val(f, 'customer-region') ? '' : '권역을 골라 주세요') && ok;
        var days = checked(f, 'days'); ok = App.fieldErr(f, 'days', days.length ? '' : '배송 요일을 하나 이상 골라 주세요') && ok;
        if (!ok) { firstErr(f); return false; }
        var reg = App.region(val(f, 'customer-region'));
        if (c) {
          c.name = val(f, 'customer-name'); c.region = reg.id; c.days = days; c.address = val(f, 'addr') || c.address; c.bizNo = val(f, 'bizNo') || c.bizNo; c.manager = val(f, 'manager');
          App.save(); App.closeDialog(); App.render(); App.toast('거래처 정보를 저장했습니다');
        } else {
          var id = 'C' + s.seq.cust++;
          s.customers.unshift({ id: id, createdAt: App.now(), name: val(f, 'customer-name'), region: reg.id, days: days, manager: val(f, 'manager'), receivable: 0, lastPay: '-', bizNo: val(f, 'bizNo') || '미등록', address: val(f, 'addr') || reg.dongs[0], phone: '-', owner: '-', terms: '월말 마감' });
          App.save(); App.closeDialog(true); App.go('#/customers'); App.toast('거래처를 추가했습니다 · ' + val(f, 'customer-name'));
        }
        return true;
      }
    });
  }
  function staffDialog(x) {
    var s = S(); var free = s.vehicles.filter(function (v) { return !s.staff.some(function (p) { return p.vehicle === v.id && p !== x; }); });
    App.dialog({
      title: x ? '직원 수정' : '직원 추가', submitId: 'staff-save',
      body: App.frow('이름', 'name', '<input class="input" id="f-name" name="name" value="' + e(x ? x.name : '') + '">') +
        App.frow('부서', 'dept', App.sel('dept', ['배송팀', '발주팀', '영업팀', '회계·관리'], x ? x.dept : '배송팀', ' id="f-dept"')) +
        App.frow('직무', 'role', '<input class="input" id="f-role" name="role" value="' + e(x ? x.role : '배송 기사') + '">') +
        App.frow('지점', 'branch', App.sel('branch', [['인천', '인천 본사'], ['경상', '경상 지사']], x ? x.branch : '인천', ' id="f-branch"')) +
        App.frow('입사일', 'joined', '<input class="input tnum" id="f-joined" name="joined" value="' + e(x ? x.joined : '2026.12.23') + '" placeholder="2026.12.23">') +
        App.frow('연락처', 'phone', '<input class="input tnum" id="f-phone" name="phone" value="' + e(x ? x.phone : '') + '" placeholder="010-0000-0000">') +
        App.frow('배정 차량', 'vehicle', App.sel('vehicle', [['', '배정 안 함']].concat(free.map(function (v) { return [v.id, v.plate + ' · ' + v.type + ' · ' + App.regionName(v.region)]; })), x ? x.vehicle || '' : '', ' id="f-vehicle"'), '배송 기사만 차량을 배정합니다.'),
      onSubmit: function (f) {
        var ok = App.fieldErr(f, 'name', val(f, 'name') ? '' : '이름을 넣어 주세요');
        ok = App.fieldErr(f, 'joined', /^\d{4}\.\d{2}\.\d{2}$/.test(val(f, 'joined')) ? '' : '2026.12.23 형식으로 넣어 주세요') && ok;
        if (!ok) { firstErr(f); return false; }
        var rec = x || { id: 'E' + s.seq.staff++ };
        rec.name = val(f, 'name'); rec.dept = val(f, 'dept'); rec.role = val(f, 'role') || '사원'; rec.branch = val(f, 'branch'); rec.joined = val(f, 'joined'); rec.phone = val(f, 'phone') || '-';
        var vid = val(f, 'vehicle'); if (vid) { s.staff.forEach(function (p) { if (p.vehicle === vid) p.vehicle = null; }); rec.vehicle = vid; App.veh(vid).driver = rec.id; } else rec.vehicle = null;
        if (!x) { rec.createdAt = App.now(); var idx = -1; s.staff.forEach(function (p, i) { if (p.dept === rec.dept && idx < 0) idx = i; }); s.staff.splice(idx < 0 ? 0 : idx, 0, rec); App._focusRow = rec.id; } /* 새 직원은 부서 표 맨 위 */
        App.save(); App.closeDialog(); App.render(); App.toast(x ? '직원 정보를 저장했습니다' : '직원을 추가했습니다 · ' + rec.dept + ' ' + rec.name);
        return true;
      }
    });
  }
  function vehicleDialog(v) {
    var s = S(); var drivers = s.staff.filter(function (p) { return p.dept === '배송팀'; });
    App.dialog({
      title: v ? '차량 수정' : '차량 추가', submitId: 'vehicle-save',
      body: App.frow('차량번호', 'plate', '<input class="input" id="f-plate" name="plate" value="' + e(v ? v.plate : '') + '" placeholder="예: 85바 2817">') +
        App.frow('차종', 'type', App.sel('type', ['하이탑', '정탑'], v ? v.type : '하이탑', ' id="f-type"')) +
        App.frow('담당 권역', 'region', App.sel('region', regionOpts(), v ? v.region : '인천 남동', ' id="f-region"'), '차량은 이 권역 안에서만 코스가 짜입니다.') +
        App.frow('기사', 'driver', App.sel('driver', [['', '미배정']].concat(drivers.map(function (p) { return [p.id, p.name]; })), v ? v.driver : '', ' id="f-driver"')) +
        App.frow('적재 한도(원)', 'limit', '<input class="input tnum" id="f-limit" name="limit" inputmode="numeric" value="' + (v ? App.limitOf(v) : s.settings.loadLimit) + '">'),
      onSubmit: function (f) {
        var ok = App.fieldErr(f, 'plate', val(f, 'plate') ? '' : '차량번호를 넣어 주세요');
        ok = App.fieldErr(f, 'limit', intOk(val(f, 'limit')) && toInt(val(f, 'limit')) >= 1000000 ? '' : '1,000,000원 이상 숫자로 넣어 주세요') && ok;
        if (!ok) { firstErr(f); return false; }
        var rec = v || { id: 'V' + s.seq.veh++, weekRuns: 0 };
        rec.plate = val(f, 'plate'); rec.type = val(f, 'type'); rec.region = val(f, 'region'); rec.driver = val(f, 'driver') || null;
        var lim = toInt(val(f, 'limit')); rec.custom = lim !== s.settings.loadLimit; rec.limit = lim;
        if (!v) { rec.createdAt = App.now(); s.vehicles.unshift(rec); if (s.dispatch) s.dispatch.routes[rec.id] = []; }
        App.save(); App.closeDialog(); App.render(); App.toast(v ? '차량 정보를 저장했습니다' : '차량을 추가했습니다 · 다음 자동 배차부터 들어갑니다');
        return true;
      }
    });
  }
  function supplierDialog(sp) {
    var s = S();
    App.dialog({
      title: sp ? '매입처 수정' : '매입처 추가', desc: '발주 가능 요일이 바뀌면 그 요일의 발주 산출 목록이 바로 바뀝니다.', submitId: 'supplier-save',
      body: App.frow('매입처', 'name', '<input class="input" id="f-name" name="name" value="' + e(sp ? sp.name : '') + '">') +
        App.frow('분류', 'cat', App.sel('cat', ['채소', '축산', '수산', '두부·나물', '계란·유제품', '양곡', '가공식품', '양념·소스'], sp ? sp.cat : '채소', ' id="f-cat"')) +
        '<div class="frow"><span class="flab">발주 가능 요일</span><div>' + daysChips('days', sp ? sp.days : ['월', '목']) + '<p class="field-err" data-err="days"></p></div></div>' +
        App.frow('최소 발주(원)', 'min', '<input class="input tnum" id="f-min" name="min" inputmode="numeric" value="' + (sp ? sp.min : 200000) + '">') +
        App.frow('리드타임(일)', 'lead', App.sel('lead', [['1', '1일'], ['2', '2일'], ['3', '3일']], sp ? sp.lead : 1, ' id="f-lead"')) +
        App.frow('발주 방법', 'method', App.sel('method', ['전화', '팩스', '웹 발주', '메신저'], sp ? sp.method : '전화', ' id="f-method"')),
      onSubmit: function (f) {
        var ok = App.fieldErr(f, 'name', val(f, 'name') ? '' : '매입처 이름을 넣어 주세요');
        var days = checked(f, 'days'); ok = App.fieldErr(f, 'days', days.length ? '' : '발주 가능 요일을 하나 이상 골라 주세요') && ok;
        ok = App.fieldErr(f, 'min', intOk(val(f, 'min')) ? '' : '숫자로 넣어 주세요') && ok;
        if (!ok) { firstErr(f); return false; }
        var rec = sp || { id: 'P' + ('00' + s.seq.sup++).slice(-3), due: '14:00', contact: '-', phone: '-' };
        rec.name = val(f, 'name'); rec.cat = val(f, 'cat'); rec.days = days; rec.min = toInt(val(f, 'min')); rec.lead = +val(f, 'lead'); rec.method = val(f, 'method');
        if (!sp) { rec.createdAt = App.now(); s.suppliers.unshift(rec); }
        App.save(); App.closeDialog(); App.render(); App.toast(sp ? '매입처를 저장했습니다' : '매입처를 추가했습니다 · ' + rec.name);
        return true;
      }
    });
  }
  function stockDialog(itemId) {
    var s = S();
    var opts = itemOpts(); if (itemId && !opts.some(function (o) { return o[0] === itemId; })) { var it0 = App.item(itemId); opts.unshift([it0.id, it0.name + ' ' + it0.spec + ' · 재고 ' + it0.stock + it0.unit]); }
    App.dialog({
      title: '입고·조정 등록', desc: '저장하면 현재고와 입출고 이력이 바로 바뀝니다.', submitId: 'stock-save',
      body: App.frow('품목', 'item', App.sel('item', opts, itemId || opts[0][0], ' id="f-item"')) +
        App.frow('구분', 'kind', App.sel('kind', [['입고', '입고 (+)'], ['출고', '출고 (−)'], ['조정', '재고 조정 (실사 수량으로 맞춤)']], '입고', ' id="f-kind"')) +
        App.frow('수량', 'qty', '<input class="input tnum" id="f-qty" name="qty" inputmode="numeric" placeholder="예: 20">') +
        App.frow('메모', 'memo', '<input class="input" id="f-memo" name="memo" placeholder="예: 한결농산 오전 납품">'),
      onSubmit: function (f) {
        var it = App.item(val(f, 'item')); var k = val(f, 'kind'); var q = val(f, 'qty');
        if (!App.fieldErr(f, 'qty', intOk(q) && (k === '조정' || toInt(q) > 0) ? (k === '출고' && toInt(q) > it.stock ? '현재고(' + it.stock + it.unit + ')보다 많이 출고할 수 없습니다' : '') : '0보다 큰 숫자를 넣어 주세요')) { firstErr(f); return false; }
        var n = toInt(q); var delta = k === '입고' ? n : k === '출고' ? -n : n - it.stock;
        it.stock += delta; if (k === '입고' && it.incoming) it.incoming = Math.max(0, it.incoming - n);
        if (!App.isLow(it) && s.alertState[it.id] === 'done') { /* 처리됨 알림은 그대로 둔다 */ }
        s.moves.push({ item: it.id, when: nowStamp(), kind: k, delta: delta, left: it.stock, memo: val(f, 'memo') });
        App.save(); App.closeDialog(); App.render(); App.toast(it.name + ' ' + k + ' ' + Math.abs(delta) + it.unit + ' · 현재고 ' + it.stock + it.unit);
        return true;
      }
    });
  }
  function orderDialog(o, custId) {
    var s = S();
    var lines = o ? o.lines : [];
    function lineRow(i, l) { return '<div class="f2" style="grid-template-columns:minmax(0,1fr) 120px;margin-top:' + (i ? 8 : 0) + 'px">' + App.sel('li' + i, [['', '품목 선택']].concat(itemOpts()), l ? l.item : '', ' aria-label="품목 ' + (i + 1) + '"') + '<input class="input tnum" name="lq' + i + '" inputmode="numeric" aria-label="수량 ' + (i + 1) + '" value="' + (l ? l.qty : '') + '" placeholder="수량"></div>'; }
    App.dialog({
      title: o ? '주문 ' + o.id + ' 수정' : '주문 등록', desc: '픽업·퀵 주문은 배차 코스에 들어가지 않습니다.', submitId: 'order-save',
      body: (o ? '' : App.frow('거래처', 'cust', App.sel('cust', custOpts(), custId || s.customers[0].id, ' id="f-cust"'))) +
        App.frow('구분', 'kind', App.sel('kind', [['정식', '정식 발주'], ['픽업', '픽업'], ['퀵', '퀵 서비스']], o ? o.kind : '정식', ' id="f-kind"')) +
        App.frow('배송일', 'delivery', App.sel('delivery', [['2026.12.24', '2026.12.24 (목)'], ['2026.12.26', '2026.12.26 (토)']], o ? o.delivery : (App.nowHM() >= App.CUTOFF ? '2026.12.26' : '2026.12.24'), ' id="f-delivery"') + '<p class="small muted" style="margin-top:4px">내일(12.24) 배송 정식 주문은 오늘 ' + App.CUTOFF + '에 마감했습니다. 픽업·퀵은 내일도 됩니다.</p>') +
        '<div class="frow"><span class="flab">품목·수량</span><div>' + [0, 1, 2].map(function (i) { return lineRow(i, lines[i]); }).join('') + '<p class="field-err" data-err="lines"></p></div></div>' +
        App.frow('메모', 'memo', '<input class="input" id="f-memo" name="memo" value="' + e(o ? o.memo : '') + '">'),
      onSubmit: function (f) {
        var ls = []; var bad = false;
        [0, 1, 2].forEach(function (i) { var it = val(f, 'li' + i), q = val(f, 'lq' + i); if (!it && !q) return; if (!it || !intOk(q) || toInt(q) < 1) { bad = true; return; } var item = App.item(it); ls.push({ item: it, qty: toInt(q), price: item.price }); });
        if (!App.fieldErr(f, 'lines', bad ? '품목과 1 이상 수량을 함께 넣어 주세요' : !ls.length ? '품목을 하나 이상 넣어 주세요' : '')) { firstErr(f); var x = f.querySelector('[name=li0]'); if (x) x.focus(); return false; }
        var kind = val(f, 'kind');
        if (kind === '정식' && val(f, 'delivery') === '2026.12.24' && (!o || o.delivery !== '2026.12.24' || o.kind !== '정식') && App.nowHM() >= App.CUTOFF) { App.fieldErr(f, 'delivery', '내일 배송 정식 주문은 ' + App.CUTOFF + '에 마감했습니다. 12.26(토) 배송으로 넣거나 픽업·퀵으로 바꿔 주세요'); firstErr(f); return false; }
        if (o) {
          o.kind = kind; o.delivery = val(f, 'delivery'); o.lines = ls; o.memo = val(f, 'memo'); if (kind !== '정식') o.status = '배차 제외'; else if (o.status === '배차 제외') o.status = '배차 대기';
          App.save(); App.closeDialog(); App.render(); App.toast('주문을 저장했습니다 · ' + App.won(App.amount(o)));
        } else {
          var id = 'S' + s.seq.order++;
          s.orders.unshift({ id: id, date: today(), at: App.nowHM(), customer: val(f, 'cust'), kind: kind, delivery: val(f, 'delivery'), lines: ls, status: kind === '정식' ? '배차 대기' : '배차 제외', invoice: '미발행', memo: val(f, 'memo') });
          App.save(); App.closeDialog(true); App.go('#/orders'); App.toast('주문 ' + id + '을 등록했습니다');
        }
        return true;
      }
    });
  }
  function paymentDialog(custId) {
    var s = S(); var list = s.customers.filter(function (c) { return c.receivable > 0; });
    if (!list.length) { App.toast('미수금이 있는 거래처가 없습니다'); return; }
    App.dialog({
      title: '입금 등록', submitId: 'payment-save',
      body: App.frow('거래처', 'cust', App.sel('cust', list.map(function (c) { return [c.id, c.name + ' · 미수 ' + App.won(c.receivable)]; }), custId || list[0].id, ' id="f-cust"')) +
        App.frow('입금액(원)', 'amount', '<input class="input tnum" id="f-amount" name="amount" inputmode="numeric" placeholder="예: 500000">') +
        App.frow('입금일', 'date', '<input class="input tnum" id="f-date" name="date" value="2026.12.23">') +
        App.frow('방법', 'method', App.sel('method', ['계좌 이체', '카드', '현금'], '계좌 이체', ' id="f-method"')),
      onSubmit: function (f) {
        var c = App.cust(val(f, 'cust')); var a = val(f, 'amount');
        if (!App.fieldErr(f, 'amount', intOk(a) && toInt(a) > 0 ? (toInt(a) > c.receivable ? '미수금(' + App.won(c.receivable) + ')보다 많습니다' : '') : '0보다 큰 숫자를 넣어 주세요')) { firstErr(f); return false; }
        c.receivable -= toInt(a); c.carry = Math.max(0, (c.carry || 0) - toInt(a)); c.lastPay = val(f, 'date');
        s.payments.unshift({ id: 'R' + s.seq.pay++, customer: c.id, date: val(f, 'date'), at: val(f, 'date') === today() ? App.nowHM() : '', amount: toInt(a), method: val(f, 'method') }); App._focusRow = s.payments[0].id;
        App.save(); App.closeDialog(); App.render(); App.toast(c.name + ' 입금 ' + App.won(toInt(a)) + ' · 남은 미수 ' + App.won(c.receivable));
        return true;
      }
    });
  }
  function issueInvoice(o) {
    var s = S(); var sup = App.amount(o); var n = s.seq.invoice++;
    var t = { id: 'T-2612-' + n, order: o.id, customer: o.customer, date: today(), issuedAt: App.nowHM(), supply: sup, tax: Math.round(sup * 0.1), status: '전송 완료', approval: '20261223-' + (41000000 + n * 7919), receipt: '청구', email: '' };
    s.invoices.unshift(t); o.invoice = '발행됨';
    App.save(); App.closeDialog(true); App.go('#/accounting/invoices/' + t.id);
    App.toast('세금계산서 ' + t.id + ' 발행 · 국세청 전송 완료');
  }
  function invoiceDialog(orderId) {
    var s = S();
    if (orderId) { var o = App.order(orderId); App.confirm('세금계산서 발행', o.id + ' · ' + App.cust(o.customer).name + ' · 공급가액 ' + App.won(App.amount(o)) + ' + 세액 ' + App.won(Math.round(App.amount(o) * 0.1)) + '로 발행하고 국세청에 전송합니다.', '발행', function () { issueInvoice(o); }); return; }
    var list = s.orders.filter(function (x) { return x.status === '배송 완료' && !App.invoiceOfOrder(x.id); });
    App.dialog({
      title: '세금계산서 발행', desc: '배송 완료한 주문 중 아직 발행하지 않은 주문입니다. 발행하면 국세청 전송까지 이어집니다.', submit: '발행', submitId: 'invoice-save',
      body: list.length ? App.frow('주문', 'order', App.sel('order', list.map(function (x) { return [x.id, x.id + ' · ' + App.cust(x.customer).name + ' · ' + App.won(App.amount(x))]; }), list[0].id, ' id="f-order"')) : '<p class="text">발행할 주문이 없습니다.</p>',
      onSubmit: function (f) { if (!list.length) { App.closeDialog(); return true; } issueInvoice(App.order(val(f, 'order'))); return true; }
    });
  }
  function profileDialog() {
    App.dialog({ title: '내 정보', size: 'sm', body: '<dl class="dl" style="grid-template-columns:120px auto"><dt>이름</dt><dd>김서연</dd><dt>권한</dt><dd>운영 관리자 · 모든 메뉴</dd><dt>이메일</dt><dd>seoyeon.kim@onsaemi.example</dd><dt>지점</dt><dd>인천 본사</dd></dl>', foot: '<button type="button" class="btn btn-solid" data-act="dlg-close">닫기</button>' });
  }
  function printSheet(sh) {
    var sp = App.sup(sh.supplier);
    App.dialog({
      title: '인쇄 미리보기', testid: 'print-preview',
      body: '<div class="print-sheet"><div class="ph" style="align-items:center"><h3 class="row-title">주문서 ' + sh.id + '</h3><span class="small muted">온새미유통(주) · 발주 ' + sh.date + ' · 납품 ' + sh.due + '</span></div><p class="small" style="margin-top:8px">받는 곳: ' + e(sp.name) + ' (' + e(sp.contact) + ')</p>' +
        '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>품목</th><th>규격</th><th class="r">수량</th><th class="r">단가</th><th class="r">금액</th></tr></thead><tbody>' + sh.lines.map(function (l) { var it = App.item(l.item); return '<tr><td>' + e(it.name) + '</td><td>' + e(it.spec) + '</td><td class="r">' + l.qty + it.unit + '</td><td class="r">' + App.won(l.price) + '</td><td class="r">' + App.won(l.qty * l.price) + '</td></tr>'; }).join('') + '</tbody><tfoot><tr><td colspan="4">합계</td><td class="r">' + App.won(App.sheetAmt(sh)) + '</td></tr></tfoot></table></div></div>',
      foot: '<button type="button" class="btn btn-outline" data-act="dlg-close">닫기</button><button type="button" class="btn btn-solid" data-act="print">' + I('print', 'ico-16') + '인쇄</button>'
    });
  }
  function rowMenu(btn) {
    var k = btn.getAttribute('data-kind'), id = btn.getAttribute('data-id'); var html = '';
    if (k === 'customer') html = '<a href="#/customers/' + id + '">' + I('store', 'ico-16') + '상세 보기</a><button type="button" data-act="customer-edit" data-id="' + id + '">' + I('doc', 'ico-16') + '수정</button><hr><button type="button" data-act="del" data-kind="customer" data-id="' + id + '">' + I('x', 'ico-16') + '삭제</button>';
    if (k === 'staff') html = '<button type="button" data-act="staff-edit" data-id="' + id + '">' + I('doc', 'ico-16') + '수정</button><hr><button type="button" data-act="del" data-kind="staff" data-id="' + id + '">' + I('x', 'ico-16') + '삭제</button>';
    if (k === 'vehicle') html = '<a href="#/vehicles/' + id + '">' + I('truck', 'ico-16') + '상세 보기</a><button type="button" data-act="vehicle-edit" data-id="' + id + '">' + I('doc', 'ico-16') + '수정</button><hr><button type="button" data-act="del" data-kind="vehicle" data-id="' + id + '">' + I('x', 'ico-16') + '삭제</button>';
    if (k === 'alert') html = '<a href="#/inventory/' + id + '">' + I('box', 'ico-16') + '품목 상세</a><button type="button" data-act="alert-hide" data-id="' + id + '">' + I('x', 'ico-16') + '알림 숨기기</button>';
    App.pop(btn, html);
  }
  function del(kind, id) {
    var s = S(); var name = kind === 'customer' ? App.cust(id).name : kind === 'staff' ? App.staffOf(id).name : App.veh(id).plate;
    App.confirm(name + ' 삭제', '삭제하면 되돌릴 수 없습니다.' + (kind === 'vehicle' ? ' 이 차량의 배차도 빠집니다.' : ''), '삭제', function () {
      if (kind === 'customer') s.customers = s.customers.filter(function (x) { return x.id !== id; });
      if (kind === 'staff') { s.staff = s.staff.filter(function (x) { return x.id !== id; }); s.vehicles.forEach(function (v) { if (v.driver === id) v.driver = null; }); }
      if (kind === 'vehicle') { s.vehicles = s.vehicles.filter(function (x) { return x.id !== id; }); s.staff.forEach(function (p) { if (p.vehicle === id) p.vehicle = null; }); if (s.dispatch && s.dispatch.routes[id]) { delete s.dispatch.routes[id]; } }
      App.save(); var r = App.parse(); if (r.path.split('/').length > 2) App.go('#/' + r.path.split('/')[1]); else App.render(); App.toast(name + '을(를) 삭제했습니다');
    });
  }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).catch(function () { fallback(); });
    fallback(); return Promise.resolve();
    function fallback() { var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (x) { /* 무시 */ } ta.remove(); }
  }
  function download(name, text) { var b = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

  /* ── 클릭 ─────────────────────────── */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var actEl = t.closest('[data-act]');
    if (!t.closest('.pop') && !(actEl && /menu$/.test(actEl.getAttribute('data-act')))) App.closePops();
    if (actEl && actEl.getAttribute('data-act') === 'dlg-backdrop') { if (t === actEl) App.closeDialog(); return; }
    if (!actEl) {
      var tr = t.closest('tr.link');
      if (tr && !t.closest('a,button,input,select')) { App.go(tr.getAttribute('data-href')); }
      if (t.closest('.drawer a')) App.closeDrawer();
      return;
    }
    if (actEl.tagName === 'SELECT' || (actEl.tagName === 'INPUT' && actEl.type !== 'button')) return;
    if (actEl.disabled || actEl.getAttribute('aria-disabled') === 'true') return;
    var a = actEl.getAttribute('data-act'); var id = actEl.getAttribute('data-id'); var s = S();
    switch (a) {
      case 'dlg-close': App.closeDialog(); break;
      case 'drawer-open': App.openDrawer(); break;
      case 'drawer-close': App.closeDrawer(); break;
      case 'team-menu': App.pop(actEl, ['전체', '인천', '경상'].map(function (b) { return '<button type="button" data-act="set-branch" data-b="' + b + '" role="menuitemradio" aria-checked="' + (s.branch === b) + '">' + (s.branch === b ? I('check', 'ico-16') : '<span style="width:16px"></span>') + (b === '전체' ? '전체 지점' : b === '인천' ? '인천 본사' : '경상 지사') + '</button>'; }).join(''), 'left'); break;
      case 'set-branch': s.branch = actEl.getAttribute('data-b'); App.save(); App.closePops(); App.closeDrawer(); App.render(); App.toast((s.branch === '전체' ? '전체 지점' : s.branch === '인천' ? '인천 본사' : '경상 지사') + ' 기준으로 봅니다'); break;
      case 'account-menu': App.pop(actEl, '<button type="button" data-act="me">' + I('user', 'ico-16') + '내 정보</button><hr><button type="button" data-act="logout" data-testid="logout">' + I('logout', 'ico-16') + '로그아웃</button>', 'up'); break;
      case 'account-menu-top': App.pop(actEl, '<button type="button" data-act="me">' + I('user', 'ico-16') + '내 정보</button><hr><button type="button" data-act="logout" data-testid="logout">' + I('logout', 'ico-16') + '로그아웃</button>'); break;
      case 'me': App.closePops(); App.closeDrawer(); profileDialog(); break;
      case 'logout': App.closePops(); App.closeDrawer(); s.session = false; App.save(); location.hash = '#/login'; App.toast('로그아웃했습니다'); break;
      case 'forgot': var fm = document.getElementById('forgot-msg'); fm.hidden = !fm.hidden; break;
      case 'row-menu': rowMenu(actEl); break;
      case 'del': App.closePops(); del(actEl.getAttribute('data-kind'), id); break;
      case 'alert-hide': App.closePops(); s.alertHidden[id] = true; App.save(); App.render(); App.toast('알림을 숨겼습니다 · 목록 아래에서 다시 볼 수 있습니다'); break;
      case 'alerts-unhide': s.alertHidden = {}; App.save(); App.render(); break;
      case 'customer-add': customerDialog(null); break;
      case 'customer-edit': App.closePops(); customerDialog(App.cust(id)); break;
      case 'staff-add': staffDialog(null); break;
      case 'staff-edit': App.closePops(); staffDialog(App.staffOf(id)); break;
      case 'vehicle-add': vehicleDialog(null); break;
      case 'vehicle-edit': App.closePops(); vehicleDialog(App.veh(id)); break;
      case 'supplier-add': supplierDialog(null); break;
      case 'supplier-edit': supplierDialog(App.sup(id)); break;
      case 'stock-move': stockDialog(actEl.getAttribute('data-item')); break;
      case 'order-add': orderDialog(null, actEl.getAttribute('data-cust')); break;
      case 'order-edit': orderDialog(App.order(id)); break;
      case 'payment-add': paymentDialog(actEl.getAttribute('data-cust')); break;
      case 'invoice-issue': invoiceDialog(actEl.getAttribute('data-order')); break;
      case 'invoice-publish': var inv = App.invoice(id); inv.status = '전송 완료'; inv.date = today(); inv.approval = '20261223-' + (41000000 + s.seq.invoice++ * 7919); var od = App.order(inv.order); if (od) od.invoice = '발행됨'; App.save(); App.render(); App.toast('세금계산서 ' + inv.id + ' 발행 · 국세청 전송 완료'); break;
      case 'invoice-send': (function () { var iv = App.invoice(id); var again = iv.status === '전송 실패'; iv.status = '전송 완료'; iv.fail = ''; if (!iv.approval) iv.approval = '20261223-' + (41000000 + s.seq.invoice++ * 7919); App.save(); App.render(); App.toast((again ? '국세청 재전송 완료 · ' : '국세청 전송 완료 · ') + iv.id + ' · 승인번호 ' + iv.approval); })(); break;
      case 'invoice-mail': App.toast('거래처 메일로 다시 보냈습니다 · ' + id); break;
      case 'print': window.print(); break;
      case 'sheet-print': printSheet(App.sheet(id)); break;
      case 'sheet-copy':
        var sh = App.sheet(id); var txt = ['품목\t규격\t수량\t단위\t단가'].concat(sh.lines.map(function (l) { var it = App.item(l.item); return it.name + '\t' + it.spec + '\t' + l.qty + '\t' + it.unit + '\t' + l.price; })).join('\n');
        copyText(txt); App.toast('표를 복사했습니다 · 매입처 프로그램에 붙여 넣으세요'); break;
      case 'sheet-entered':
        var sh2 = App.sheet(id); sh2.status = '입력 완료'; sh2.enteredAt = App.nowHM();
        sh2.lines.forEach(function (l) { var it = App.item(l.item); it.incoming += l.qty; if (App.isLow(it) || s.alertState[it.id] !== undefined || it.photo) s.alertState[it.id] = 'done'; });
        App.save(); App.render(); App.toast('입력 완료로 바꿨습니다 · 재고 부족 알림 ' + sh2.lines.filter(function (l) { return s.alertState[l.item] === 'done'; }).length + '건 처리됨'); break;
      case 'sheet-undo':
        App.confirm('입력 완료 취소', '주문서를 다시 \'작성됨\'으로 돌립니다. 입고 예정 수량도 함께 빠집니다.', '취소하기', function () { var sh3 = App.sheet(id); sh3.status = '작성됨'; sh3.lines.forEach(function (l) { var it = App.item(l.item); it.incoming = Math.max(0, it.incoming - l.qty); if (s.alertState[it.id] === 'done') delete s.alertState[it.id]; }); App.save(); App.render(); }); break;
      case 'po-why': App._expl[actEl.getAttribute('data-item')] = !App._expl[actEl.getAttribute('data-item')]; App.render(); break;
      case 'po-open': App._open[actEl.getAttribute('data-sup')] = !App._open[actEl.getAttribute('data-sup')]; App.render(); break;
      case 'po-make':
        var r = App.parse(); var date = r.q.date || '2026.12.23'; var sp = App.sup(actEl.getAttribute('data-sup')); var p = App.poFor(sp, date);
        if (p.invalid || !p.cnt) return;
        var no = s.seq.sheet++; var sid = 'PO-261223-' + ('0' + no).slice(-2);
        s.sheets.unshift({ id: sid, supplier: sp.id, date: date, createdAt: App.nowHM(), due: App.addDays(date, sp.lead), lines: p.lines.filter(function (l) { return l.qty > 0; }).map(function (l) { return { item: l.it.id, rec: l.rec, qty: l.qty, price: l.it.cost }; }), status: '작성됨' });
        p.lines.forEach(function (l) { delete s.poDraft[l.it.id]; });
        App.save(); App.go('#/po/sheets/' + sid); App.toast('주문서 ' + sid + '를 만들었습니다 · ' + sp.name); break;
      case 'dispatch-run':
        var dd = App.parse().q.date || '2026.12.24';
        var go = function () { App.runDispatch(dd); App.render(); App.toast('자동 배차를 마쳤습니다 · 권역 안 코스 ' + Object.keys(s.dispatch.routes).filter(function (k) { return s.dispatch.routes[k].length; }).length + '대'); };
        if (s.dispatch && s.dispatch.date === dd && s.dispatch.moved) { App.confirm('다시 자동 배차', '사람이 옮긴 정차지가 처음 코스로 돌아갑니다.', '다시 배차', go); } else go();
        break;
      case 'dispatch-confirm':
        var over = s.vehicles.filter(function (v) { return App.routeLoad(v.id) > App.limitOf(v); });
        var fin = function () { s.dispatch.state = 'confirmed'; Object.keys(s.dispatch.routes).forEach(function (k) { s.dispatch.routes[k].forEach(function (oid) { App.order(oid).status = '배차 확정'; }); }); App.save(); App.render(); App.toast('배차를 확정했습니다 · 기사에게 코스가 전달됩니다'); };
        if (over.length) App.confirm('한도 초과 차량 ' + over.length + '대', '한도 초과 차량 ' + over.length + '대가 있습니다(' + over.map(function (v) { return v.plate; }).join(', ') + '). 그대로 확정할까요?', '그대로 확정', fin); else fin();
        break;
      case 'dispatch-unconfirm':
        App.confirm('배차 확정 취소', '확정을 풀고 \'확정 전 · 수정 중\' 상태로 돌립니다.', '확정 취소', function () { s.dispatch.state = 'draft'; Object.keys(s.dispatch.routes).forEach(function (k) { s.dispatch.routes[k].forEach(function (oid) { App.order(oid).status = '배차 대기'; }); }); App.save(); App.render(); }); break;
      case 'stop-move': App.moveDialog(actEl.getAttribute('data-order'), actEl.getAttribute('data-from')); break;
      case 'move-to': App.doMove(actEl.getAttribute('data-to')); break;
      case 'move-out': App.moveOutWarn(actEl.getAttribute('data-to')); break;
      case 'move-force': App.doMove(actEl.getAttribute('data-to')); break;
      case 'veh-pick': App._selVeh = id; App.render(); (function () { var dt = document.getElementById('veh-detail'); if (!dt) return; var r = dt.getBoundingClientRect(); if (r.top < 0 || r.top > window.innerHeight * 0.6) { dt.scrollIntoView({ block: 'start', behavior: App.reduced() ? 'auto' : 'smooth' }); } })(); break;
      case 'scroll-to': (function () { var tg = document.getElementById(actEl.getAttribute('data-target')); if (tg) { tg.scrollIntoView({ block: 'start', behavior: App.reduced() ? 'auto' : 'smooth' }); tg.focus({ preventScroll: true }); } })(); break;
      case 'settings-revert': App.render(); App.toast('저장한 값으로 되돌렸습니다'); break;
      case 'sync-now': s.integration.lastSync = App.now(); App.save(); App.render(); App.toast('기존 ERP와 동기화했습니다 · 변경 0건'); break;
      case 'rep-csv':
        var rq = App.parse().q; var rd = App.reportData(rq.period || '12', rq.sup || '');
        download('발주보고서-' + (rq.period || '12') + '.csv', ['주문서 번호,매입처,발주일,품목 수,금액,상태'].concat(rd.list.map(function (x) { return [x.id, App.sup(x.supplier).name, x.date, x.lines.length, App.sheetAmt(x), x.status].join(','); })).join('\n'));
        App.toast('CSV 파일을 내려받았습니다 · 주문서 ' + rd.list.length + '건'); break;
    }
  });

  /* ── 입력·변경 ───────────────────── */
  /* 대화상자 칸 값이 바뀌면 그 칸의 오류 문구를 지운다(저장할 때 다시 검사) */
  function clearErr(t) {
    var f = t.form || (t.closest && t.closest('form')); if (!f || !t.name) return;
    var box = f.querySelector('[data-err="' + t.name + '"]'); if (!box || !box.innerHTML) return;
    if (t.type === 'checkbox' && !f.querySelector('[name="' + t.name + '"]:checked')) return;
    box.innerHTML = ''; [].forEach.call(f.querySelectorAll('[name="' + t.name + '"]'), function (x) { x.setAttribute('aria-invalid', 'false'); });
  }
  document.addEventListener('input', function (ev) {
    var t = ev.target; var a = t.getAttribute('data-act'); clearErr(t);
    if (a === 'po-qty') { S().poDraft[t.getAttribute('data-item')] = t.value; App.save(); App.render(); return; }
    if (FILTERS[a] && t.tagName === 'INPUT') { clearTimeout(filterT); var p = {}; p[t.name] = t.value; filterT = setTimeout(function () { setQuery(FILTERS[a], p); }, 200); }
  });
  document.addEventListener('change', function (ev) {
    clearErr(ev.target);
    var t = ev.target; var a = t.getAttribute('data-act');
    if (a === 'branch') { S().branch = t.value; App.save(); App.render(); return; }
    if (FILTERS[a] && t.tagName === 'SELECT') { var p = {}; p[t.name] = t.value; setQuery(FILTERS[a], p); return; }
    if (a === 'po-date') { setQuery('/po/calc', { date: t.value === '2026.12.23' ? '' : t.value, sup: '', item: '' }); return; }
    if (a === 'po-sup') { setQuery('/po/calc', { sup: t.value, item: '' }); return; }
    if (a === 'disp-date') { setQuery('/dispatch', { date: t.value }); return; }
  });
  document.addEventListener('submit', function (ev) {
    var f = ev.target; ev.preventDefault();
    if (f.hasAttribute('data-dlg-form')) { if (App._dlg && App._dlg.onSubmit) App._dlg.onSubmit(f); return; }
    var kind = f.getAttribute('data-form'); var s = S();
    if (kind === 'login') {
      var ok = App.fieldErr(f, 'email', /.+@.+/.test(val(f, 'email')) ? '' : '이메일을 넣어 주세요');
      ok = App.fieldErr(f, 'pw', val(f, 'pw') ? '' : '비밀번호를 넣어 주세요') && ok;
      if (!ok) { firstErr(f); return; }
      s.session = true; App.save(); location.hash = '#/'; App.toast('김서연 님, 로그인했습니다'); return;
    }
    if (kind === 'settings') {
      var lim = val(f, 'loadLimit').replace(/,/g, ''); var ok2 = App.fieldErr(f, 'loadLimit', intOk(lim) && +lim >= 1000000 ? '' : '1,000,000원 이상 숫자로 넣어 주세요');
      var sds = ['sdShort', 'sdMid', 'sdLong'].map(function (n) { return val(f, n); });
      ok2 = App.fieldErr(f, 'sd', sds.every(function (x) { return /^\d+$/.test(x) && +x >= 1 && +x <= 14; }) ? '' : '안전일수는 1~14 사이 숫자로 넣어 주세요') && ok2;
      if (!ok2) { firstErr(f); return; }
      var st = s.settings; st.company = val(f, 'company'); st.bizNo = val(f, 'bizNo'); st.email = val(f, 'email'); st.showEmail = f.querySelector('[name=showEmail]').checked;
      st.addrIncheon = val(f, 'addrIncheon'); st.addrGyeongsang = val(f, 'addrGyeongsang'); st.loadLimit = +lim; st.typeAdjust = f.querySelector('[name=typeAdjust]').checked; st.hiTopExtra = intOk(val(f, 'hiTopExtra')) ? toInt(val(f, 'hiTopExtra')) : st.hiTopExtra;
      st.sdShort = +sds[0]; st.sdMid = +sds[1]; st.sdLong = +sds[2]; st.alertOn = f.querySelector('[name=alertOn]').checked; st.alertTime = val(f, 'alertTime');
      App.save(); App.render(); App.toast('설정을 저장했습니다 · 적재 한도 ' + App.won(st.loadLimit));
    }
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { if (document.querySelector('.pop')) { App.closePops(); return; } if (App._dlg) { App.closeDialog(); return; } if (document.getElementById('drawer-root').innerHTML) App.closeDrawer(); }
  });
  window.addEventListener('hashchange', function () { App.closeDrawer(); App.closeDialog(true); App.render(); window.scrollTo(0, 0); });

  /* ── 시작 ─────────────────────────── */
  function start() {
    App.render();
    if (root.DemoKit && root.DemoKit.reset) { root.DemoKit.reset({ onReset: App.reset, label: '초기화', confirm: '시연 데이터를 처음 상태로 되돌릴까요?' }); App.after(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})(window);
