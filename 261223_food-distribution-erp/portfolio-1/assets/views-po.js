/* 온새미 ERP — 발주 화면 */
(function (root) {
  'use strict';
  var App = root.App, V = App.views, e = App.esc, I = App.icon;
  function S() { return App.S; }
  App._expl = App._expl || {};
  App._open = App._open || {};

  /* ── 발주 산출 계산 ─────────────────── */
  App.poLine = function (it, sup, date) {
    var daily = App.daily(it), safety = App.safety(it), gap = App.nextOrderGap(sup, date), lead = sup.lead;
    var need = Math.ceil(daily * (lead + gap) + safety - it.stock - it.incoming);
    var st = it.step || 1; var up = need > 0 ? Math.ceil(need / st) * st : 0;
    var rec = need > 0 ? Math.max(up, it.minQty) : 0; var raised = need > 0 && up < it.minQty;
    var raw = S().poDraft[it.id]; var has = raw !== undefined && raw !== null;
    var valid = !has || /^\d+$/.test(String(raw).trim());
    var qty = has ? (valid ? parseInt(raw, 10) : 0) : rec;
    return { it: it, daily: daily, safety: safety, gap: gap, lead: lead, need: need, rec: rec, raised: raised, raw: has ? String(raw) : String(rec), valid: valid, qty: qty, edited: has && valid && qty !== rec, amount: qty * it.cost, low: App.isLow(it) };
  };
  App.poFor = function (sup, date) {
    var lines = S().items.filter(function (it) { return it.supplier === sup.id && it.wh === '인천'; }).map(function (it) { return App.poLine(it, sup, date); })
      .filter(function (l) { return l.rec > 0 || S().poDraft[l.it.id] !== undefined; });
    lines.sort(function (a, b) { return (b.low - a.low) || (b.rec * b.it.cost - a.rec * a.it.cost); });
    var total = lines.reduce(function (a, l) { return a + l.amount; }, 0);
    var invalid = lines.filter(function (l) { return !l.valid; }).length; var cnt = lines.filter(function (l) { return l.qty > 0; }).length;
    var pending = S().sheets.filter(function (sh) { return sh.supplier === sup.id && sh.date === date && sh.status === '작성됨'; })[0];
    var done = S().sheets.filter(function (sh) { return sh.supplier === sup.id && sh.date === date && sh.status === '입력 완료'; })[0];
    return { sup: sup, lines: lines, total: total, invalid: invalid, cnt: cnt, minOk: total >= sup.min, pending: pending, done: done };
  };
  App.poSuppliers = function (date) {
    var day = App.dow(date);
    return S().suppliers.filter(function (s) { return s.days.indexOf(day) >= 0; }).map(function (s) { return App.poFor(s, date); }).filter(function (p) { return p.lines.length || p.pending || p.done; });
  };
  function minBadge(p) { return p.minOk ? App.badge('ok', '최소 발주 충족') : App.badge('warn', '최소 발주 미달'); }
  /* 매입처의 오늘 처리 상태: 입력 완료 > 작성됨 > 미달 > 작성 전 */
  function supState(p, date) {
    if (p.done && !p.lines.length) return { key: 'done', html: App.badge('ok', '입력 완료'), text: '입력 완료' };
    if (p.pending) return { key: 'made', html: App.badge('neutral', '작성됨'), text: '작성됨' };
    if (!p.minOk) return { key: 'under', html: App.badge('warn', '미달'), text: '최소 발주 미달' };
    return { key: 'todo', html: '<span class="small muted">작성 전</span>', text: '작성 전' };
  }
  function expl(l) {
    var u = l.it.unit, r1 = function (x) { return Math.round(x * 10) / 10; };
    return '추천 = 하루 평균 출고 ' + r1(l.daily) + u + ' × (리드타임 ' + l.lead + '일 + 다음 발주까지 ' + l.gap + '일) + 안전재고 ' + l.safety + u + '(안전일수 ' + App.sdOf(l.it.shelf) + '일 · 유통기한 ' + l.it.shelf + ') − 현재고 ' + l.it.stock + u + ' − 입고 예정 ' + l.it.incoming + u + ' = ' + Math.max(l.need, 0) + u + (l.raised ? ' → 최소 발주 ' + l.it.minQty + u + '로 올림' : l.rec > Math.max(l.need, 0) ? ' → ' + (l.it.step || 1) + u + ' 단위로 올려 ' + l.rec + u : '');
  }
  function qtyCell(l) {
    return '<div class="qcell"><div class="pick"><span class="mark-edited"' + (l.edited ? ' title="추천에서 수정함"' : '') + '>' + (l.edited ? I('pen', 'ico-16') + '<span class="sr-only">수정함</span>' : '') + '</span><input class="input qty-in" id="q-' + l.it.id + '" data-testid="po-qty-input" data-act="po-qty" data-item="' + l.it.id + '" inputmode="numeric" autocomplete="off" value="' + e(l.raw) + '" aria-label="' + e(l.it.name) + ' 발주 수량"' + (l.valid ? '' : ' aria-invalid="true" aria-describedby="qe-' + l.it.id + '"') + '><span class="small muted qty-unit">' + e(l.it.unit) + '</span></div>' +
      (l.valid ? '' : '<p class="field-err" id="qe-' + l.it.id + '">' + I('excl', 'ico-16') + '0 이상 숫자를 넣어 주세요</p>') + '</div>';
  }
  var COLS = ['item', 'month', 'stock', 'rec', 'qty', 'amount', 'why'];
  function itemRows(p, focus) {
    return p.lines.map(function (l) {
      var u = l.it.unit;
      var c = {
        item: '<td>' + App.thumb24(l.it, '<a class="tlink" href="#/inventory/' + l.it.id + '"><span class="ellip" title="' + e(l.it.name + ' ' + l.it.spec) + '">' + e(l.it.name) + ' <span class="muted">' + e(l.it.spec) + '</span></span></a>') +
          '<span class="show-sm po-sub small muted">추천 ' + l.rec + u + '</span><span class="show-sm po-sub small' + (l.low ? ' warn-t' : ' muted') + '">' + (l.low ? '재고 부족 ' : '재고 ') + l.it.stock + ' / ' + l.safety + u + '</span></td>',
        month: '<td class="r hide-sm">' + App.n(l.it.monthOut) + u + '</td>',
        stock: '<td class="r hide-sm">' + (l.low ? App.badge('warn', l.it.stock + ' / ' + l.safety + u) : l.it.stock + ' / ' + l.safety + u) + '</td>',
        rec: '<td class="r hide-sm">' + l.rec + u + (l.raised ? '<br><span class="small muted">최소 발주로 올림</span>' : '') + '</td>',
        qty: '<td class="r btncell">' + qtyCell(l) + '</td>',
        amount: '<td class="r hide-sm">' + App.won(l.amount) + '</td>',
        why: '<td class="r btncell"><button type="button" class="btn btn-plain btn-icon" data-act="po-why" data-item="' + l.it.id + '" aria-expanded="' + (!!App._expl[l.it.id]) + '" aria-label="' + e(l.it.name) + ' 추천 근거 보기">' + I(App._expl[l.it.id] ? 'chevUp' : 'chevDown', 'ico-16') + '</button></td>'
      };
      return '<tr class="' + (l.edited || l.it.id === focus ? 'sel' : '') + '" data-testid="po-line" data-item="' + l.it.id + '">' + COLS.map(function (k) { return c[k]; }).join('') + '</tr>' +
        (App._expl[l.it.id] ? '<tr class="expl"><td colspan="' + COLS.length + '" data-testid="po-why-text">' + e(expl(l)) + '</td></tr>' : '');
    }).join('');
  }
  function itemsTable(p, focus) {
    var H = { item: '<th>품목</th>', month: '<th class="r hide-sm">월 출고</th>', stock: '<th class="r hide-sm">재고 / 안전재고</th>', rec: '<th class="r hide-sm">추천</th>', qty: '<th class="r">발주 수량</th>', amount: '<th class="r hide-sm">금액</th>', why: '<th class="r">근거</th>' };
    return '<div class="tbl-wrap" style="margin-top:24px"><table class="tbl po-tbl" data-testid="po-table"><thead><tr>' + COLS.map(function (k) { return H[k]; }).join('') + '</tr></thead><tbody>' + itemRows(p, focus) + '</tbody>' +
      '<tfoot><tr><td colspan="' + COLS.length + '"><div class="po-foot"><span>합계 · ' + p.cnt + '품목</span><span class="tnum" data-testid="po-total">' + App.won(p.total) + '</span></div></td></tr></tfoot></table></div>';
  }
  function makeBtn(p) {
    var why = p.invalid ? '수량을 숫자로 고쳐야 만들 수 있습니다' : !p.cnt ? '발주 수량이 모두 0입니다' : '';
    return '<div class="po-make"><span class="small muted" data-testid="po-make-why">' + why + '</span><button type="button" class="btn btn-solid" data-testid="po-make-sheet" data-act="po-make" data-sup="' + p.sup.id + '"' + (why ? ' disabled aria-disabled="true"' : '') + '>' + I('doc', 'ico-16') + '주문서 작성</button></div>';
  }
  function supMeta(p, date) {
    var s = p.sup; var nx = App.addDays(date, App.nextOrderGap(s, date));
    return '발주 마감 ' + s.due + ' · ' + s.method + ' · 리드타임 ' + s.lead + '일 · 최소 발주 ' + App.won(s.min) + ' · 다음 발주일 ' + App.dated(nx);
  }
  function dateSel(date) { return App.sel('date', [['2026.12.23', '2026.12.23 (수) 오늘'], ['2026.12.24', '2026.12.24 (목)'], ['2026.12.26', '2026.12.26 (토)']], date, ' id="po-date" data-act="po-date" aria-label="발주일"'); }
  function dayLabel(date) { return date === '2026.12.23' ? '오늘' : App.dated(date); }
  function notToday(date, avail) {
    var ids = {}; avail.forEach(function (p) { ids[p.sup.id] = 1; });
    var rest = S().suppliers.filter(function (s) { return !ids[s.id]; }).map(function (s) { return [s, App.nextOrderDate(s, App.addDays(date, 1))]; }).sort(function (a, b) { return a[1].localeCompare(b[1]); });
    return '<details class="nt" style="margin-top:56px"><summary class="btn btn-plain" style="padding-left:4px">' + App.icon('chevDown', 'ico-16') + (date === '2026.12.23' ? '오늘' : App.dated(date)) + ' 발주 요일이 아닌 매입처 ' + rest.length + '곳 · 다음 발주일 보기</summary>' +
      '<div class="tbl-wrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>매입처</th><th>분류</th><th>발주 요일</th><th>다음 발주일</th></tr></thead><tbody>' + rest.slice(0, 40).map(function (x) { return '<tr><td><a class="tlink" href="#/suppliers/' + x[0].id + '">' + e(x[0].name) + '</a></td><td>' + e(x[0].cat) + '</td><td>' + x[0].days.join('·') + '</td><td class="tnum">' + App.dated(x[1]) + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
  }

  V.poCalc = function (q) {
    var date = q.date || '2026.12.23'; var day = App.dow(date);
    var avail = App.poSuppliers(date);
    var focusItem = q.item ? App.item(q.item) : null;
    var supId = q.sup || (focusItem ? focusItem.supplier : avail.length ? avail[0].sup.id : null);
    var cur = avail.filter(function (p) { return p.sup.id === supId; })[0] || avail[0];
    if (cur && focusItem && cur.sup.id === focusItem.supplier) {
      cur.lines.sort(function (a, b) { return (b.it.id === focusItem.id) - (a.it.id === focusItem.id); });
    }
    var head = '<div class="ph"><div><h1 class="h1">발주 산출</h1><p class="text" style="margin-top:4px">' + App.dated(date) + ' 발주 가능한 매입처만 보여 줍니다. 추천 수량을 확인하고 필요하면 고친 뒤 주문서를 만드세요.</p></div><div class="ph-actions">' + dateSel(date) + '</div></div>';
    if (!avail.length) return head + '<div style="margin-top:40px">' + App.empty(dayLabel(date) + ' 발주 가능한 매입처가 없습니다', '다음 발주일을 아래에서 확인하세요.', '') + '</div>' + notToday(date, avail);
    var shown = function (p) { return p.lines.length ? p.total : sheetAmt(p.done || p.pending); };
    var totalAll = avail.reduce(function (a, p) { return a + shown(p); }, 0);
    var focusId = focusItem ? focusItem.id : null;
    var base = function (sid) { return App.qs('/po/calc', { date: date === '2026.12.23' ? '' : date, sup: sid }); };
    var st = supState(cur, date);
    var left = '<div><div class="sub-row"><h2 class="h2" data-testid="po-sup-heading">' + dayLabel(date) + ' 발주 매입처 ' + avail.length + '곳</h2><span class="small muted tnum">합계 ' + App.won(totalAll) + '</span></div>' +
      '<div class="show-md" style="margin-top:8px"><label class="sr-only" for="po-sup">매입처 선택</label>' +
      App.sel('sup', avail.map(function (p) { return [p.sup.id, p.sup.name + ' · ' + App.won(shown(p)) + ' · ' + supState(p, date).text]; }), cur.sup.id, ' id="po-sup" data-act="po-sup"') + '</div>' +
      '<div class="tbl-wrap hide-md" style="margin-top:16px"><table class="tbl po-sup-tbl" data-testid="po-supplier-table"><thead><tr><th>매입처</th><th class="r">금액</th><th>상태</th></tr></thead><tbody>' +
      avail.map(function (p) { var on = p === cur; var ss = supState(p, date); return '<tr class="link' + (on ? ' sel' : '') + '" data-href="' + base(p.sup.id) + '" data-state="' + ss.key + '"><td><a class="rowlink" href="' + base(p.sup.id) + '"' + (on ? ' aria-current="true"' : '') + '><span class="ellip">' + e(p.sup.name) + '</span></a></td><td class="r">' + App.won(shown(p)) + '</td><td>' + ss.html + '</td></tr>'; }).join('') +
      '</tbody></table></div></div>';
    var right = '<div style="min-width:0"><div class="ph po-head"><div style="min-width:0"><div class="dh-title"><h2 class="h2" data-testid="po-supplier-name">' + e(cur.sup.name) + '</h2>' + (cur.lines.length ? minBadge(cur) : '') + (st.key === 'made' || st.key === 'done' ? st.html : '') + '</div>' +
      '<p class="small muted" style="margin-top:4px">' + supMeta(cur, date) + (cur.pending || cur.done ? ' · <a class="tlink" href="#/po/sheets/' + (cur.pending || cur.done).id + '">주문서 ' + (cur.pending || cur.done).id + ' 열기</a>' : '') + '</p></div>' + (cur.lines.length ? makeBtn(cur) : '') + '</div>' +
      (cur.lines.length ? itemsTable(cur, focusId) : '<div style="margin-top:24px">' + App.empty(dayLabel(date) + ' 발주할 품목이 더 없습니다', '주문서 ' + (cur.pending || cur.done).id + '을(를) ' + (cur.done ? '발주처 시스템에 입력 완료했습니다.' : '작성했습니다. 발주처 시스템에 입력한 뒤 입력 완료로 표시하세요.'), '<a class="btn btn-outline" href="#/po/sheets/' + (cur.pending || cur.done).id + '">' + I('doc', 'ico-16') + '주문서 열기</a>') + '</div>') + '</div>';
    return head + '<div class="twocol" style="margin-top:40px">' + left + right + '</div>' + notToday(date, avail);
  };

  /* ── 재고 부족 알림 ─────────────────── */
  V.alerts = function (q) {
    var s = S(); var kw = (q.q || '').trim(); var sort = q.sort || 'short'; var flt = q.f || '';
    var list = App.alerts().filter(function (it) { var sp = App.sup(it.supplier); return !kw || it.name.indexOf(kw) >= 0 || sp.name.indexOf(kw) >= 0; });
    if (flt === 'today') list = list.filter(function (it) { return App.sup(it.supplier).days.indexOf('수') >= 0; });
    if (flt === 'open') list = list.filter(function (it) { return s.alertState[it.id] !== 'done'; });
    if (flt === 'done') list = list.filter(function (it) { return s.alertState[it.id] === 'done'; });
    list.sort(function (a, b) {
      if (sort === 'next') return App.nextOrderDate(App.sup(a.supplier), '2026.12.23').localeCompare(App.nextOrderDate(App.sup(b.supplier), '2026.12.23'));
      return (a.stock / App.safety(a)) - (b.stock / App.safety(b));
    });
    var hidden = Object.keys(s.alertHidden).length;
    var nOpen = App.openAlerts().length;
    var f = function (o) { return App.qs('/alerts', o); };
    return '<h1 class="h1">재고 부족 알림</h1><p class="text" style="margin-top:4px">안전재고 아래로 내려간 품목 ' + nOpen + '개 · 2026.12.23 07:00 기준</p>' +
      '<div class="toolbar"><div class="search">' + I('search', 'ico-16') + '<input class="input" id="al-search" type="search" name="q" data-testid="list-search" data-act="al-filter" placeholder="품목·매입처 검색" value="' + e(kw) + '" aria-label="품목·매입처 검색"></div>' +
      App.sel('sort', [['short', '부족한 순'], ['next', '다음 발주일 순']], sort, ' data-act="al-filter" aria-label="정렬"') +
      App.sel('f', [['', '전체 알림'], ['today', '오늘 발주 가능만'], ['open', '처리 전만'], ['done', '처리됨만']], flt, ' data-act="al-filter" aria-label="보기"') + '</div>' +
      (list.length ? '<ul class="rows">' + list.map(function (it) {
        var sp = App.sup(it.supplier); var done = s.alertState[it.id] === 'done'; var nd = App.nextOrderDate(sp, '2026.12.23');
        var sh = done ? s.sheets.filter(function (x) { return x.status === '입력 완료' && x.lines.some(function (l) { return l.item === it.id; }); })[0] : null;
        return '<li class="rowi" data-testid="alert-row" data-status="' + (done ? 'done' : 'open') + '" data-item="' + it.id + '"><div class="rowi-l">' + (it.photo ? '<img class="thumb" src="assets/img/' + it.photo + '.webp" alt="' + e(it.name) + ' 사진" width="128" height="85">' : '<div class="thumb thumb-empty" aria-hidden="true"></div>') + '<div class="rowi-txt"><p class="rowi-t"><a class="tlink" href="#/inventory/' + it.id + '">' + e(it.name) + ' ' + e(it.spec) + '</a></p>' +
          '<p class="rowi-s">' + e(sp.name) + ' · 다음 발주일 ' + App.dated(nd) + (nd === '2026.12.23' ? ' 오늘' : '') + '</p>' +
          '<p class="rowi-s2">현재고 ' + it.stock + it.unit + ' / 안전재고 ' + App.safety(it) + it.unit + (it.incoming ? ' · 입고 예정 ' + it.incoming + it.unit : '') + '</p></div></div>' +
          '<div class="rowi-r">' + (done ? App.badge('ok', '처리됨') : App.badge('warn', '부족')) +
          (done ? (sh ? '<a class="btn btn-outline" data-testid="alert-to-sheet" href="#/po/sheets/' + sh.id + '">주문서 보기</a>' : '') : '<a class="btn btn-outline" data-testid="alert-to-po" href="#/po/calc?item=' + it.id + '">발주 산출</a>') +
          '<div class="menu-wrap"><button type="button" class="btn btn-plain btn-icon" data-act="row-menu" data-kind="alert" data-id="' + it.id + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + e(it.name) + ' 더보기">' + I('dots') + '</button></div></div></li>';
      }).join('') + '</ul>' : '<div style="margin-top:40px">' + (kw || flt ? App.empty('검색 결과가 없습니다', '검색어나 보기 조건을 바꿔 보세요.', '<a class="btn btn-outline" href="#/alerts">조건 지우기</a>') : App.empty('안전재고 미만 품목이 없습니다', '새로 부족해지는 품목이 생기면 여기에 모입니다.', '')) + '</div>') +
      (hidden ? '<p style="margin-top:24px"><button type="button" class="btn btn-plain" data-act="alerts-unhide">숨긴 알림 ' + hidden + '건 다시 보기</button></p>' : '');
  };

  /* ── 주문서 ───────────────────────── */
  function sheetAmt(sh) { return sh.lines.reduce(function (a, l) { return a + l.qty * l.price; }, 0); }
  App.sheetAmt = sheetAmt;
  V.sheets = function (q) {
    var st = q.status || ''; var list = S().sheets.filter(function (x) { return !st || x.status === st; });
    var page = +q.page || 1, per = 20; var rows = list.slice((page - 1) * per, page * per);
    return '<div class="ph"><div><h1 class="h1">주문서</h1><p class="text" style="margin-top:4px">매입처마다 발주 프로그램이 달라, 주문서를 복사·인쇄해 직접 넣고 [입력 완료]로 표시합니다.</p></div></div>' +
      '<div class="toolbar">' + App.sel('status', [['', '전체 상태'], ['작성됨', '작성됨(입력 전)'], ['입력 완료', '입력 완료']], st, ' data-act="sheet-filter" aria-label="상태"') + '<a class="btn btn-outline" href="#/po/calc">' + I('calc', 'ico-16') + '발주 산출로</a></div>' +
      (rows.length ? '<div class="tbl-wrap" style="margin-top:32px"><table class="tbl"><thead><tr><th>주문서 번호</th><th>매입처</th><th>발주일</th><th>납품일</th><th class="r">품목 수</th><th class="r">금액</th><th>상태</th></tr></thead><tbody>' +
        rows.map(function (x) { return '<tr class="link" data-href="#/po/sheets/' + x.id + '" data-testid="sheet-row"><td><a class="rowlink" href="#/po/sheets/' + x.id + '">' + x.id + '</a></td><td>' + e(App.sup(x.supplier).name) + '</td><td class="tnum muted">' + x.date + '</td><td class="tnum">' + x.due + '</td><td class="r">' + x.lines.length + '</td><td class="r">' + App.won(sheetAmt(x)) + '</td><td>' + App.status(x.status) + (x.status === '입력 완료' && x.enteredAt ? ' <span class="muted tnum small">' + x.date.slice(5) + ' ' + x.enteredAt + '</span>' : '') + '</td></tr>'; }).join('') +
        '</tbody></table></div>' + App.pager(list.length, page, per, function (p) { return App.qs('/po/sheets', { status: st, page: p > 1 ? p : '' }); })
        : '<div style="margin-top:32px">' + App.empty('해당 상태의 주문서가 없습니다', '발주 산출에서 [주문서 작성]을 누르면 여기에 생깁니다.', '<a class="btn btn-outline" href="#/po/sheets">전체 보기</a>') + '</div>');
  };
  V.sheetDetail = function (q, id) {
    var sh = App.sheet(id); if (!sh) return null; var sp = App.sup(sh.supplier); App._title = '주문서 ' + sh.id;
    var amt = sheetAmt(sh); var done = sh.status === '입력 완료';
    return '<a class="back" href="#/po/sheets">' + I('chevLeft', 'ico-16') + '주문서</a>' +
      '<div style="margin-top:16px"><div class="dh-title"><h1 class="h1">주문서 ' + sh.id + '</h1><span data-testid="sheet-status">' + App.status(sh.status) + '</span></div>' +
      '<div class="ph" style="margin-top:8px;align-items:center"><div class="meta"><span class="mi">' + I('factory', 'ico-16') + e(sp.name) + '</span><span class="mi">' + I('cal', 'ico-16') + '발주 ' + App.dated(sh.date) + '</span><span class="mi">' + I('truck', 'ico-16') + '납품 ' + App.dated(sh.due) + '</span></div>' +
      '<div class="ph-actions"><button type="button" class="btn btn-outline" data-act="sheet-copy" data-id="' + sh.id + '">' + I('copy', 'ico-16') + '표 복사</button><button type="button" class="btn btn-outline" data-act="sheet-print" data-id="' + sh.id + '">' + I('print', 'ico-16') + '인쇄</button>' +
      (done ? '<button type="button" class="btn btn-outline" data-act="sheet-undo" data-id="' + sh.id + '">입력 완료 취소</button>' : '<button type="button" class="btn btn-solid" data-testid="sheet-mark-entered" data-act="sheet-entered" data-id="' + sh.id + '">입력 완료</button>') + '</div></div></div>' +
      '<h2 class="h2" style="margin-top:48px">매입처 정보</h2><hr class="hr" style="margin-top:16px"><dl class="dl"><dt>매입처</dt><dd><a class="tlink" href="#/suppliers/' + sp.id + '">' + e(sp.name) + '</a></dd><dt>발주 방법</dt><dd>' + e(sp.method) + ' · 마감 ' + sp.due + '</dd><dt>담당자</dt><dd>' + e(sp.contact) + ' · <span class="tnum">' + sp.phone + '</span></dd><dt>최소 발주</dt><dd>' + App.won(sp.min) + ' ' + (amt >= sp.min ? App.badge('ok', '충족') : App.badge('warn', '미달')) + '</dd><dt>입력 상태</dt><dd>' + (done ? App.badge('ok', '매입처 프로그램에 입력 완료') : App.badge('neutral', '입력 전') + '<span class="muted">복사·인쇄해 매입처 프로그램에 넣은 뒤 [입력 완료]</span>') + '</dd></dl>' +
      '<h2 class="h2" style="margin-top:48px">품목 ' + sh.lines.length + '건</h2>' +
      '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>품목</th><th>규격</th><th class="r">추천</th><th class="r">발주 수량</th><th class="r">단가</th><th class="r">금액</th></tr></thead><tbody>' +
      sh.lines.map(function (l) { var it = App.item(l.item); return '<tr><td>' + App.thumb24(it, e(it.name)) + (l.qty !== l.rec ? ' <span class="small muted">수정함</span>' : '') + '</td><td class="muted">' + e(it.spec) + '</td><td class="r">' + l.rec + it.unit + '</td><td class="r">' + l.qty + it.unit + '</td><td class="r">' + App.won(l.price) + '</td><td class="r">' + App.won(l.qty * l.price) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td colspan="5">합계</td><td class="r">' + App.won(amt) + '</td></tr></tfoot></table></div>';
  };

  /* ── 매입처 ───────────────────────── */
  V.suppliers = function (q) {
    var s = S(); var kw = (q.q || '').trim(); var list = s.suppliers.filter(function (x) { return !kw || x.name.indexOf(kw) >= 0 || x.cat.indexOf(kw) >= 0; });
    var page = +q.page || 1, per = 20; var rows = list.slice((page - 1) * per, page * per);
    var D = S().DAYS || ['월', '화', '수', '목', '금', '토'];
    return '<div class="ph"><div style="flex:1;min-width:0"><h1 class="h1">매입처</h1><div class="toolbar"><div class="search">' + I('search', 'ico-16') + '<input class="input" id="sup-search" type="search" name="q" data-testid="list-search" data-act="sup-filter" placeholder="매입처·분류 검색" value="' + e(kw) + '" aria-label="매입처·분류 검색"></div><span class="small muted">전체 ' + s.suppliers.length + '곳 · 오늘(수) 발주 가능 ' + s.suppliers.filter(function (x) { return x.days.indexOf('수') >= 0; }).length + '곳</span></div></div>' +
      '<div class="ph-actions"><button type="button" class="btn btn-solid" data-testid="page-primary" data-act="supplier-add">매입처 추가</button></div></div>' +
      (rows.length ? '<div class="tbl-wrap" style="margin-top:32px"><table class="tbl" data-testid="supplier-table"><thead><tr><th>매입처</th>' + D.map(function (d) { return '<th class="c"' + (d === '수' ? ' style="color:var(--text);font-weight:600"' : '') + '>' + d + (d === '수' ? ' · 오늘' : '') + '</th>'; }).join('') + '<th class="r">최소 발주</th><th class="r">리드타임</th><th>발주 방법</th></tr></thead><tbody>' +
        rows.map(function (x) { return '<tr class="link" data-href="#/suppliers/' + x.id + '"><td><a class="rowlink" href="#/suppliers/' + x.id + '">' + e(x.name) + '</a><br><span class="small muted">' + e(x.cat) + '</span></td>' + D.map(function (d) { var on = x.days.indexOf(d) >= 0; return '<td class="c"' + (d === '수' ? ' style="background:var(--hover)"' : '') + '>' + (on ? '<span title="발주 가능">✓<span class="sr-only">발주 가능</span></span>' : '<span class="muted" aria-label="불가">—</span>') + '</td>'; }).join('') + '<td class="r">' + App.won(x.min) + '</td><td class="r">' + x.lead + '일</td><td>' + e(x.method) + '</td></tr>'; }).join('') +
        '</tbody></table></div>' + App.pager(list.length, page, per, function (p) { return App.qs('/suppliers', { q: kw, page: p > 1 ? p : '' }); })
        : '<div style="margin-top:32px">' + App.empty('검색 결과가 없습니다', '', '<a class="btn btn-outline" href="#/suppliers">검색어 지우기</a>') + '</div>');
  };
  V.supplierDetail = function (q, id) {
    var sp = App.sup(id); if (!sp) return null; App._title = sp.name;
    var its = S().items.filter(function (x) { return x.supplier === sp.id; }).slice(0, 12);
    var shs = S().sheets.filter(function (x) { return x.supplier === sp.id; }).slice(0, 6);
    return '<a class="back" href="#/suppliers">' + I('chevLeft', 'ico-16') + '매입처</a>' +
      '<div style="margin-top:16px"><div class="dh-title"><h1 class="h1">' + e(sp.name) + '</h1>' + (sp.days.indexOf('수') >= 0 ? App.badge('ok', '오늘 발주 가능') : App.badge('neutral', '오늘 발주 불가')) + '</div>' +
      '<div class="ph" style="margin-top:8px;align-items:center"><div class="meta"><span class="mi">' + I('cal', 'ico-16') + '발주 요일 ' + sp.days.join('·') + '</span><span class="mi">' + I('clock', 'ico-16') + '마감 ' + sp.due + ' · 리드타임 ' + sp.lead + '일</span><span class="mi">' + I('money', 'ico-16') + '최소 발주 ' + App.won(sp.min) + '</span></div>' +
      '<div class="ph-actions"><button type="button" class="btn btn-outline" data-act="supplier-edit" data-id="' + sp.id + '">수정</button><a class="btn btn-solid" href="#/po/calc?sup=' + sp.id + '">발주 산출</a></div></div></div>' +
      '<h2 class="h2" style="margin-top:48px">요약</h2><hr class="hr" style="margin-top:16px"><dl class="dl"><dt>분류</dt><dd>' + e(sp.cat) + '</dd><dt>발주 방법</dt><dd>' + e(sp.method) + '</dd><dt>담당자</dt><dd>' + e(sp.contact) + ' · <span class="tnum">' + sp.phone + '</span></dd><dt>취급 품목</dt><dd>' + S().items.filter(function (x) { return x.supplier === sp.id; }).length + '개</dd></dl>' +
      '<h2 class="h2" style="margin-top:48px">취급 품목</h2><div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>품목</th><th>규격 · 창고</th><th class="r">현재고</th><th class="r">안전재고</th><th class="r">매입 단가</th></tr></thead><tbody>' +
      its.map(function (it) { return '<tr class="link" data-href="#/inventory/' + it.id + '"><td>' + App.thumb24(it, '<a class="rowlink" href="#/inventory/' + it.id + '">' + e(it.name) + '</a>') + '</td><td><span class="muted">' + e(it.spec) + '</span> · ' + it.wh + '</td><td class="r">' + it.stock + it.unit + '</td><td class="r">' + App.safety(it) + it.unit + '</td><td class="r">' + App.won(it.cost) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<h2 class="h2" style="margin-top:48px">최근 주문서</h2>' + (shs.length ? '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>주문서 번호</th><th>발주일</th><th class="r">금액</th><th>상태</th></tr></thead><tbody>' + shs.map(function (x) { return '<tr class="link" data-href="#/po/sheets/' + x.id + '"><td><a class="rowlink" href="#/po/sheets/' + x.id + '">' + x.id + '</a></td><td class="tnum">' + x.date + '</td><td class="r">' + App.won(sheetAmt(x)) + '</td><td>' + App.status(x.status) + (x.status === '입력 완료' && x.enteredAt ? ' <span class="muted tnum small">' + x.enteredAt + '</span>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="text" style="margin-top:16px">이 매입처로 만든 주문서가 아직 없습니다.</p>');
  };

  /* ── 발주 보고서 ─────────────────────── */
  App.reportData = function (period, supId) {
    var list = S().sheets.filter(function (x) {
      var okP = period === '11' ? x.date.indexOf('2026.11') === 0 : period === '7d' ? x.date >= '2026.12.17' : x.date.indexOf('2026.12') === 0;
      return okP && (!supId || x.supplier === supId);
    });
    var amt = list.reduce(function (a, x) { return a + sheetAmt(x); }, 0);
    var recAmt = list.reduce(function (a, x) { return a + x.lines.reduce(function (b, l) { return b + l.rec * l.price; }, 0); }, 0);
    var entered = list.filter(function (x) { return x.status === '입력 완료'; }).length;
    var bySup = {}; list.forEach(function (x) { bySup[x.supplier] = (bySup[x.supplier] || 0) + sheetAmt(x); });
    var sup = Object.keys(bySup).map(function (k) { return [App.sup(k), bySup[k], list.filter(function (x) { return x.supplier === k; }).length]; }).sort(function (a, b) { return b[1] - a[1]; });
    var diff = {}; list.forEach(function (x) { x.lines.forEach(function (l) { if (l.qty !== l.rec) { var d = diff[l.item] || (diff[l.item] = { item: App.item(l.item), rec: 0, qty: 0, n: 0 }); d.rec += l.rec; d.qty += l.qty; d.n++; } }); });
    var dl = Object.keys(diff).map(function (k) { return diff[k]; }).sort(function (a, b) { return b.n - a.n || Math.abs(b.qty - b.rec) - Math.abs(a.qty - a.rec) || a.item.id.localeCompare(b.item.id); });
    return { list: list, amt: amt, recAmt: recAmt, entered: entered, sup: sup, diff: dl };
  };
  V.report = function (q) {
    var period = q.period || '12', supId = q.sup || ''; var r = App.reportData(period, supId);
    var max = r.sup.length ? r.sup[0][1] : 1; var gap = r.recAmt ? Math.round((r.amt - r.recAmt) / r.recAmt * 1000) / 10 : 0;
    return '<div class="ph"><div style="flex:1;min-width:0"><h1 class="h1">발주 보고서</h1><div class="toolbar">' + App.sel('period', [['12', '2026년 12월'], ['11', '2026년 11월'], ['7d', '최근 7일']], period, ' data-act="rep-filter" aria-label="기간"') + App.sel('sup', [['', '전체 매입처']].concat(S().suppliers.slice(0, 30).map(function (s) { return [s.id, s.name]; })), supId, ' data-act="rep-filter" aria-label="매입처"') + '</div></div>' +
      '<div class="ph-actions"><button type="button" class="btn btn-outline" data-act="rep-csv">' + I('download', 'ico-16') + 'CSV 내려받기</button><button type="button" class="btn btn-solid" data-testid="page-primary" data-act="print">' + I('print', 'ico-16') + '인쇄</button></div></div>' +
      '<div class="stats" style="margin-top:32px">' +
      '<div class="stat"><div class="stat-t">발주 금액</div><div class="stat-v" data-testid="report-amount">' + App.won(r.amt) + '</div><div class="stat-s"><span class="muted">주문서 ' + r.list.length + '건 합계</span></div></div>' +
      '<div class="stat"><div class="stat-t">주문서 건수</div><div class="stat-v">' + r.list.length + '건</div><div class="stat-s"><span class="muted">매입처 ' + r.sup.length + '곳</span></div></div>' +
      '<div class="stat"><div class="stat-t">추천 대비 차이</div><div class="stat-v">' + (gap > 0 ? '+' : '') + gap + '%</div><div class="stat-s">' + App.badge(Math.abs(gap) > 10 ? 'warn' : 'ok', Math.abs(gap) > 10 ? '수정 많음' : '추천과 비슷') + '<span class="muted">금액 기준</span></div></div>' +
      '<div class="stat"><div class="stat-t">입력 완료율</div><div class="stat-v">' + (r.list.length ? Math.round(r.entered / r.list.length * 100) : 0) + '%</div><div class="stat-s"><span class="muted">' + r.entered + ' / ' + r.list.length + '건</span></div></div></div>' +
      '<h2 class="h2" style="margin-top:56px">매입처별 발주 금액</h2>' +
      (r.sup.length ? '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl" data-testid="report-sup"><thead><tr><th>매입처</th><th class="r">주문서</th><th class="r">금액</th><th style="width:40%">비중</th></tr></thead><tbody>' + r.sup.slice(0, 12).map(function (x) { return '<tr><td><a class="tlink" href="#/suppliers/' + x[0].id + '">' + e(x[0].name) + '</a></td><td class="r">' + x[2] + '건</td><td class="r">' + App.won(x[1]) + '</td><td><div class="bar" role="img" aria-label="' + Math.round(x[1] / r.amt * 100) + '%"><i style="width:' + Math.max(2, Math.round(x[1] / max * 100)) + '%"></i></div></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="text" style="margin-top:16px">선택한 기간·매입처의 주문서가 없습니다.</p>') +
      '<h2 class="h2" style="margin-top:56px">추천 대비 수정 많은 품목</h2>' +
      (r.diff.length ? '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>품목</th><th class="r">수정 횟수</th><th class="r">추천 합</th><th class="r">발주 합</th><th class="r">차이</th></tr></thead><tbody>' + r.diff.slice(0, 8).map(function (d) { var df = d.qty - d.rec; return '<tr><td>' + App.thumb24(d.item, e(d.item.name) + ' <span class="muted">' + e(d.item.spec) + '</span>' + (d.item.wh === '경상' ? ' <span class="muted">· 경상</span>' : '')) + '</td><td class="r">' + d.n + '회</td><td class="r">' + d.rec + d.item.unit + '</td><td class="r">' + d.qty + d.item.unit + '</td><td class="r">' + (df > 0 ? '+' : '') + df + d.item.unit + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="text" style="margin-top:16px">수정한 품목이 없습니다.</p>');
  };
})(window);
