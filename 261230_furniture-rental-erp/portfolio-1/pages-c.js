/* 렌트온 ERP — 고객·구매처·매입매출·관리 화면 */
(function () {
  'use strict';
  var A = window.APP, P = A.PAGES, ic = A.icon, esc = A.esc, num = A.num, won = A.won;
  function st() { return A.st(); }
  function custUnpaid(S, code, m) { var s = 0; S.billing.forEach(function (b) { var c = m.K[b.contract]; if (c && c.customer === code && b.date <= RD.TODAY) s += RD.billingOf(S, b).unpaid; }); return s; }
  var TAXB = { '과세': '', '면세': 'info', '영세': 'warn' };

  // ---------- 고객 ----------
  P.customers = function (r) {
    if (r.param) return custDetail(r);
    var S = st(), m = A.maps(), q = (A._custQ || '').trim(), sort = A._custSort || 'new';
    var rows = S.customers.filter(function (c) { return A.inScope(c.branch) && (!q || (c.name + c.code + c.bizNo).indexOf(q) >= 0); });
    rows.sort(function (a, b) { return sort === 'name' ? (a.name.replace(/\(주\)|주식회사/g, '') < b.name.replace(/\(주\)|주식회사/g, '') ? -1 : 1) : sort === 'unpaid' ? custUnpaid(S, b.code, m) - custUnpaid(S, a.code, m) : (a.code < b.code ? 1 : -1); });
    var cols = [
      { key: 'code', label: '고객코드', cell: function (c) { return A.link('#/customers/' + c.code, c.code); } },
      { key: 'name', label: '고객명', cell: function (c) { return esc(c.name); } },
      { key: 'tax', label: '과세구분', cell: function (c) { return A.badge(c.tax, TAXB[c.tax]); } },
      { key: 'biz', label: '사업자번호', cls: 'dim', cell: function (c) { return c.bizNo; } },
      { key: 'branch', label: '지점', cell: function (c) { return esc(A.bshort(c.branch)); } },
      { key: 'owner', label: '담당', cell: function (c) { return esc(A.uname(c.owner)); } },
      { key: 'sites', label: '현장 수', cls: 'r', cell: function (c) { return S.sites.filter(function (s) { return s.customer === c.code; }).length; } },
      { key: 'unpaid', label: '미수금(원)', cls: 'r', cell: function (c) { var u = custUnpaid(S, c.code, m); return u ? num(u) : '<span class="dim">0</span>'; } }];
    A.onMount(function (root) {
      var inp = root.querySelector('#cu-q'); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { A._custQ = inp.value; A.rerender(); } });
      root.querySelector('#cu-sort').addEventListener('change', function (e) { A._custSort = e.target.value; A.rerender(); });
      var clr = root.querySelector('[data-clear]'); if (clr) clr.addEventListener('click', function () { A._custQ = ''; A.rerender(); });
      root.querySelector('[data-cols]').addEventListener('click', function () { A.columnsDialog('customers', cols); });
      root.querySelector('[data-xls]').addEventListener('click', function () {
        A.dialog('<h2 class="dt" id="dlg-t">고객 엑셀 등록</h2><p class="dd">「고객목록_202612.xlsx」 3행을 읽었습니다. 사업자번호가 같은 고객은 건너뜁니다.</p><div class="mt16">' + A.table('cx', [{ label: '고객명', cell: function (x) { return esc(x[0]); } }, { label: '사업자번호', cell: function (x) { return x[1]; } }, { label: '과세구분', cell: function (x) { return x[2]; } }, { label: '결과', cell: function (x) { return x[3] ? A.badge('등록', 'pos') : A.badge('중복 · 건너뜀', ''); } }], [['(주)도담인테리어', '211-88-40217', '과세', true], ['(주)누리소프트', '220-88-13906', '과세', false], ['청솔초등학교 행정실', '314-83-00512', '면세', true]], { main: false, nopage: true, count: false }) + '</div><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>2건 등록</button></div>', {
          mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { [['(주)도담인테리어', '211-88-40217', '과세'], ['청솔초등학교 행정실', '314-83-00512', '면세']].forEach(function (x) { var code = 'C-' + RD.pad(S.seq.customer++, 4); S.customers.push({ code: code, name: x[0], tax: x[2], branch: 'HQ', owner: 'u02', bizNo: x[1], addr: '서울', phone: '-', created: RD.TODAY }); A.audit('고객', code, '등록', '-', '엑셀 등록'); }); A.save(); A.closeDialog(); A.toast('고객 2건을 등록했습니다'); A.rerender(); }); }
        });
      });
    });
    return { title: '고객', html: A.head('고객', { fav: 'customers', actions: '<button type="button" class="btn sec" data-xls>' + ic('upload') + '엑셀 등록</button><a class="btn" data-ui="btn-primary" href="#/customers/new">' + ic('plus') + '고객 추가</a>' }) +
      '<div class="row mt24"><div class="search grow" style="max-width:420px">' + ic('search') + '<input class="input" id="cu-q" data-ui="input" placeholder="고객명·코드·사업자번호 (Enter)" value="' + esc(q) + '"></div><select class="select" id="cu-sort" style="width:170px" aria-label="정렬"><option value="new"' + (sort === 'new' ? ' selected' : '') + '>최근 등록순</option><option value="name"' + (sort === 'name' ? ' selected' : '') + '>이름순</option><option value="unpaid"' + (sort === 'unpaid' ? ' selected' : '') + '>미수금 많은 순</option></select><span class="grow"></span><button type="button" class="btn plain" data-cols>' + ic('sheet') + '칸 설정</button></div>' +
      '<div class="mt16">' + A.table('customers', cols, rows, { empty: '‘' + esc(q) + '’에 맞는 고객이 없습니다 <button type="button" class="btn sec" data-clear style="margin-left:8px">검색어 지우기</button>' }) + '</div>' };
  };
  P['customers/new'] = function () {
    var S = st();
    A.onMount(function (root) {
      var f = root.querySelector('#cu-form');
      f.addEventListener('submit', function (e) { e.preventDefault(); });
      f.name.addEventListener('input', function () { f.name.classList.remove('err'); root.querySelector('#cn-err').hidden = true; });
      root.querySelector('[data-action=save]').addEventListener('click', function () {
        var name = f.name.value.trim();
        if (!name) { f.name.classList.add('err'); root.querySelector('#cn-err').hidden = false; f.name.focus(); return; }
        var code = 'C-' + RD.pad(S.seq.customer++, 4);
        S.customers.push({ code: code, name: name, tax: f.tax.value, branch: f.branch.value, owner: f.owner.value, bizNo: f.biz.value || '-', addr: [f.addr1.value, f.addr2.value].filter(Boolean).join(' '), phone: f.phone.value, created: RD.TODAY });
        A.audit('고객', code, '등록', '-', name + ' · ' + f.tax.value); A.save(); A.toast(code + ' ' + name + ' 고객을 등록했습니다'); A._custSort = 'new'; A._custQ = ''; location.hash = '#/customers';
      });
      root.querySelector('[data-reset]').addEventListener('click', function () { f.reset(); });
    });
    var sales = RD.USERS.filter(function (u) { return u.role === 'sales' || u.role === 'branch'; });
    return { title: '고객 등록', html: '<form id="cu-form" novalidate style="max-width:896px;margin:0 auto">' + A.head('고객 등록', { back: ['#/customers', '고객'], noSearch: true }) +
      '<div class="form-sec mt32"><div><h2 class="h2 lbl-t" data-ui="section-title">고객명</h2><p class="lbl-d">세금계산서에 나가는 상호입니다. 고객코드는 저장할 때 자동으로 붙습니다.</p></div><div class="f"><input class="input" name="name" data-ui="input" data-field="customer-name" placeholder="(주)○○○" aria-label="고객명"><p class="errmsg" id="cn-err" hidden>' + ic('warn', 's16') + '고객명을 넣으세요.</p></div></div>' +
      '<div class="form-sec"><div><h2 class="h2 lbl-t">사업자번호·과세구분</h2><p class="lbl-d">면세(교육·의료 등)와 영세(수출)는 계산서·영세율로 발행됩니다.</p></div><div class="f"><input class="input" name="biz" placeholder="000-00-00000" aria-label="사업자번호"><select class="select" name="tax" data-field="tax-type" aria-label="과세구분"><option value="과세">과세</option><option value="면세">면세</option><option value="영세">영세</option></select></div></div>' +
      '<div class="form-sec"><div><h2 class="h2 lbl-t">지점·담당</h2><p class="lbl-d">지점 직원은 본인 지점 고객만 봅니다.</p></div><div class="f2"><select class="select" name="branch" aria-label="지점">' + RD.BRANCHES.map(function (b) { return '<option value="' + b.id + '"' + (S.session.role === 'branch' ? (b.id === S.session.branch ? ' selected' : ' disabled') : '') + '>' + esc(b.name) + '</option>'; }).join('') + '</select><select class="select" name="owner" aria-label="담당">' + sales.map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="form-sec"><div><h2 class="h2 lbl-t">주소·연락처</h2><p class="lbl-d">본사 주소입니다. 현장 주소는 견적에서 따로 넣습니다.</p></div><div class="f"><input class="input" name="addr1" placeholder="도로명 주소" aria-label="주소"><input class="input" name="addr2" placeholder="상세 주소" aria-label="상세 주소"><input class="input" name="phone" placeholder="02-0000-0000" aria-label="연락처"></div></div>' +
      '<div class="form-actions"><button type="button" class="btn plain" data-reset>다시 쓰기</button><button type="button" class="btn" data-ui="btn-primary" data-action="save">저장</button></div></form>' };
  };
  function custDetail(r) {
    var S = st(), m = A.maps(), c = m.C[r.param];
    if (!c) return { title: '고객', html: A.head('고객', { back: ['#/customers', '고객'] }) + '<p class="desc mt16">고객이 없습니다.</p>' };
    var sites = S.sites.filter(function (s) { return s.customer === c.code; }), unp = custUnpaid(S, c.code, m);
    var hist = S.audit.filter(function (a) { return a.target === c.code; });
    A.onMount(function (root) {
      root.querySelector('[data-edit]').addEventListener('click', function () {
        A.dialog('<h2 class="dt" id="dlg-t">고객 정보 수정</h2><div class="mt24" style="display:grid;gap:16px"><label style="font-weight:500">고객명<input class="input mt8" id="ce-n" value="' + esc(c.name) + '"></label><label style="font-weight:500">과세구분<select class="select mt8" id="ce-t">' + ['과세', '면세', '영세'].map(function (t) { return '<option' + (t === c.tax ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></label><label style="font-weight:500">담당<select class="select mt8" id="ce-o">' + RD.USERS.filter(function (u) { return u.role === 'sales' || u.role === 'branch'; }).map(function (u) { return '<option value="' + u.id + '"' + (u.id === c.owner ? ' selected' : '') + '>' + esc(u.name) + '</option>'; }).join('') + '</select></label></div><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>저장</button></div>', {
          mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { var n = d.querySelector('#ce-n').value.trim(), t = d.querySelector('#ce-t').value, o = d.querySelector('#ce-o').value; if (n !== c.name) A.audit('고객', c.code, '고객명', c.name, n); if (t !== c.tax) A.audit('고객', c.code, '과세구분', c.tax, t); if (o !== c.owner) A.audit('고객', c.code, '담당', A.uname(c.owner), A.uname(o)); c.name = n; c.tax = t; c.owner = o; A.save(); A.closeDialog(); A.toast('저장했습니다 — 변경 이력에 기록'); A.rerender(); }); }
        });
      });
    });
    return { title: c.name, html: A.head(c.name, { back: ['#/customers', '고객'], badge: A.badge(c.tax, TAXB[c.tax]), actions: '<button type="button" class="btn sec" data-edit>' + ic('pen') + '수정</button><a class="btn" data-ui="btn-primary" href="#/quotes/new">새 견적</a>' }) +
      '<h2 class="h2 mt40" data-ui="section-title">기본 정보</h2><dl class="dl mt16"><dt data-ui="dl-term">고객코드</dt><dd>' + c.code + '</dd><dt data-ui="dl-term">사업자번호</dt><dd>' + c.bizNo + '</dd><dt data-ui="dl-term">지점·담당</dt><dd>' + esc(A.bname(c.branch) + ' · ' + A.uname(c.owner)) + '</dd><dt data-ui="dl-term">주소</dt><dd>' + esc(c.addr) + '</dd><dt data-ui="dl-term">연락처</dt><dd>' + esc(c.phone) + '</dd><dt data-ui="dl-term">미수금</dt><dd>' + (unp ? A.badge('미수 ' + won(unp), 'neg') : '0원') + '</dd></dl>' +
      '<h2 class="h2 mt48">현장 목록 <span class="muted" style="font-weight:500">' + sites.length + '</span></h2><div class="mt16">' + A.table('cu-sites', [{ label: '현장코드', cell: function (s) { return A.site(s.code); } }, { label: '현장명', cell: function (s) { return A.link('#/sites/' + s.code, s.name, true); } }, { label: '주소', cls: 'ell dim', cell: function (s) { return esc(s.addr); } }, { label: '계약', cell: function (s) { var k = S.contracts.filter(function (x) { return x.site === s.code; })[0]; return k ? A.link('#/contracts/' + k.code, k.code) : A.badge('견적 단계', 'info'); } }], sites, { main: false, nopage: true, count: false }) + '</div>' +
      '<h2 class="h2 mt48">변경 이력</h2><div class="mt16">' + A.table('cu-hist', [{ label: '시각', cls: 'dim', cell: function (a) { return a.at; } }, { label: '항목', cell: function (a) { return esc(a.field); } }, { label: '이전 값', cell: function (a) { return esc(a.from); } }, { label: '바꾼 값', cell: function (a) { return esc(a.to); } }, { label: '처리자', cell: function (a) { return esc(A.uname(a.by)); } }], hist, { main: false, nopage: true, count: false, empty: '변경 이력이 없습니다' }) + '</div>' };
  }

  // ---------- 구매처 ----------
  P.vendors = function () {
    var S = st(), m = A.maps(), cost = A.canCost();
    function stats(v) { var amt = 0, n = 0; S.purchases.forEach(function (p) { if (p.vendor === v.code && p.status !== 'canceled') { n++; p.lines.forEach(function (l) { amt += l.cost * l.qty; }); } }); var models = S.models.filter(function (x) { return v.items.split('·').some(function (it) { return x.cat[2].indexOf(it.replace('스탠드', '스탠드 냉난방기').replace('벽걸이 냉난방기', '벽걸이 냉난방기').trim()) >= 0 || x.name.indexOf(it.trim()) >= 0; }); }).map(function (x) { return x.code; }); var inv = S.assets.filter(function (a) { return models.indexOf(a.model) >= 0 && a.status !== 'disposed' && a.status !== 'sold'; }).length; return { amt: amt, n: n, inv: inv }; }
    A.onMount(function (root) {
      root.addEventListener('click', function (e) {
        if (e.target.closest('[data-addv]')) {
          A.dialog('<h2 class="dt" id="dlg-t">구매처 추가</h2><div class="mt24" style="display:grid;gap:16px"><label style="font-weight:500">구매처명<input class="input mt8" id="nv-n" value="(주)성원사무기기"></label><label style="font-weight:500">주요 품목<input class="input mt8" id="nv-i" value="세단기·프린터 소모품"></label><label style="font-weight:500">연락처<input class="input mt8" id="nv-p" value="031-555-0192"></label></div><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>저장</button></div>', { mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { var code = 'V-' + RD.pad(S.vendors.length + 1); S.vendors.push({ code: code, name: d.querySelector('#nv-n').value, items: d.querySelector('#nv-i').value, phone: d.querySelector('#nv-p').value, addr: '-' }); A.audit('구매처', code, '등록', '-', d.querySelector('#nv-n').value); A.save(); A.closeDialog(); A.toast(code + ' 구매처를 추가했습니다'); A.rerender(); }); } });
        }
        var v = e.target.closest('[data-vd]'); if (v) { var vv = m.V[v.dataset.vd], ps = S.purchases.filter(function (p) { return p.vendor === vv.code; }); A.dialog('<h2 class="dt" id="dlg-t">' + esc(vv.name) + '</h2><p class="dd">' + esc(vv.items + ' · ' + vv.phone + ' · ' + vv.addr) + '</p><div class="mt24">' + A.table('vd', [{ label: '구매번호', cell: function (p) { return p.code; } }, { label: '품목', cell: function (p) { return esc(p.lines.map(function (l) { return l.model + ' ×' + l.qty; }).join(', ')); } }, { label: '발주일', cls: 'dim', cell: function (p) { return p.date; } }, { label: '금액(원)', cls: 'r', hide: !cost, cell: function (p) { var s = 0; p.lines.forEach(function (l) { s += l.cost * l.qty; }); return num(s); } }], ps, { main: false, nopage: true, count: false, empty: '구매 기록이 없습니다' }) + '</div><div class="da"><button type="button" class="btn sec" data-close>닫기</button></div>', { size: 'lg' }); }
      });
    });
    return { title: '구매처', html: A.head('구매처', { fav: 'vendors', actions: '<button type="button" class="btn sec" data-xls onclick="APP.toast(\'「구매처.xlsx」 6건 확인 — 새 구매처 없음\')">' + ic('upload') + '엑셀 등록</button><button type="button" class="btn" data-ui="btn-primary" data-addv>' + ic('plus') + '구매처 추가</button>' }) +
      '<ul class="ilist mt32" data-ui="table">' + S.vendors.map(function (v) { var x = stats(v); return '<li><span class="ini-c" aria-hidden="true">' + esc(v.name.replace(/\(주\)|\(유\)/g, '').slice(0, 1)) + '</span><div class="grow"><div class="t"><button type="button" class="lk plain" data-vd="' + v.code + '" style="font-weight:600;font-size:16px">' + esc(v.name) + '</button></div><div class="m">' + esc(v.code + ' · ' + v.phone + ' · ' + v.addr) + '</div><div class="m2">주요 품목: ' + esc(v.items) + '</div></div><div class="end" style="text-align:right;display:block"><div class="tnum" style="font-weight:600">' + (cost ? '누적 구매 ' + won(x.amt) : '구매 ' + x.n + '건') + '</div><div class="muted tnum" style="font-size:12px">구매 ' + x.n + '건 · 관련 재고 ' + num(x.inv) + '개</div></div></li>'; }).join('') + '</ul>' };
  };

  // ---------- 매출 ----------
  var salesMonth = '2026-12';
  P.sales = function (r) {
    var S = st(), m = A.maps(), aging = r.qs.aging;
    var sel = A._salesSel = A._salesSel || {};
    var rows;
    if (aging !== undefined && aging !== '') {
      var k = +aging, rng = [[0, 30], [31, 60], [61, 90], [91, 9999]][k];
      rows = S.billing.filter(function (b) { var f = RD.billingOf(S, b), age = RD.diffDays(RD.TODAY, b.date); return f.unpaid > 0 && b.date <= RD.TODAY && age >= rng[0] && age <= rng[1] && A.inScope(RD.branchOfBilling(S, b)); });
    } else rows = S.billing.filter(function (b) { return b.month === salesMonth && A.inScope(RD.branchOfBilling(S, b)); });
    rows.sort(function (a, b) { var oa = a.status === 'open' ? 0 : 1, ob = b.status === 'open' ? 0 : 1; if (oa !== ob) return oa - ob; return a.date > b.date ? -1 : a.date < b.date ? 1 : a.code < b.code ? -1 : 1; });   // 확정할 것 먼저, 그다음 최근 청구일
    var tot = { amt: 0, paid: 0, unp: 0, uni: 0 }; rows.forEach(function (b) { var f = RD.billingOf(S, b); tot.amt += b.amount; tot.paid += f.paid; tot.unp += f.unpaid; tot.uni += f.unissued; });
    var INV = RD.mapBy(S.invoices, 'no');
    function siteOf(b) { var c = m.K[b.contract]; return c ? c.site : null; }
    function custOf(b) { var c = m.K[b.contract]; return c ? m.C[c.customer].name : (b.kind === 'sale' ? '중고 매각(' + A.bshort(b.branch) + ')' : '-'); }
    var cols = [
      { label: '<span class="sr">선택</span>', cell: function (b) { return '<input type="checkbox" class="chk" data-ui="row-check" data-b="' + b.code + '" aria-label="' + esc(b.code) + ' 선택"' + (sel[b.code] ? ' checked' : '') + '>'; } },
      { key: 'code', label: '청구 번호', cell: function (b) { return esc(b.code); } },
      { key: 'site', label: '현장', cell: function (b) { var s = siteOf(b); return s ? A.site(s) : '<span class="dim">-</span>'; } },
      { key: 'cust', label: '고객', cls: 'ell', cell: function (b) { return esc(custOf(b)); } },
      { key: 'round', label: '회차', cell: function (b) { return b.kind === 'rent' ? (b.note && /차 출고분/.test(b.note) ? b.round + '차 출고분' : b.round + '회차') : b.kind === 'lump' ? '일시납' : b.kind === 'sale' ? '매각' : '변상금'; } },
      { key: 'amount', label: '청구액(원)', cls: 'r', cell: function (b) { return num(b.amount); } },
      { key: 'status', label: '상태', cell: function (b) { return b.status === 'confirmed' ? A.badge('확정', 'pos', 'ok') : A.badge('미확정', 'warn'); } },
      { key: 'paid', label: '수납(원)', cls: 'r', cell: function (b) { return num(RD.billingOf(S, b).paid); } },
      { key: 'unpaid', label: '미수(원)', cls: 'r', cell: function (b) { var u = RD.billingOf(S, b).unpaid; return u ? '<span style="color:var(--neg)">' + num(u) + '</span>' : '<span class="dim">0</span>'; } },
      { key: 'inv', label: '세금계산서', cell: function (b) { if (b.kind === 'sale') return '<span class="dim">영수증</span>'; var v = b.invoice && INV[b.invoice]; if (v) { var t = v.nts === 'sent' ? '전송완료' : v.nts === 'sending' ? '전송중' : v.nts === 'failed' ? '전송 실패' : '취소'; return '<span class="badge ' + (v.nts === 'sent' ? 'pos' : v.nts === 'failed' ? 'neg' : 'info') + '" data-ui="nts-status">' + t + '</span>'; } return b.status === 'confirmed' ? '<span class="dim">미발행 ' + num(b.amount) + '</span>' : '<span class="dim">-</span>'; } }];
    A.onMount(function (root) {
      function selected() { return Object.keys(sel).filter(function (k) { return sel[k]; }).map(function (k) { return m.B[k]; }).filter(Boolean); }
      function bar() { var n = selected().length; root.querySelector('#sel-n').textContent = n ? n + '건 선택' : '행을 고르세요'; root.querySelectorAll('.bar-actions .btn').forEach(function (b) { b.disabled = !n; }); }
      root.querySelectorAll('[data-ui=row-check]').forEach(function (c) { c.addEventListener('change', function () { sel[c.dataset.b] = c.checked; c.closest('tr').classList.toggle('sel', c.checked); bar(); }); if (c.checked) c.closest('tr').classList.add('sel'); });
      bar();
      root.querySelectorAll('[data-sm]').forEach(function (b) { b.addEventListener('click', function () { salesMonth = RD.addMonths(salesMonth + '-01', +b.dataset.sm).slice(0, 7); A._salesSel = {}; A.rerender(); }); });
      root.addEventListener('click', function (e) {
        var a = e.target.closest('[data-action]'); if (!a || a.disabled) return;
        var list = selected(), k = a.dataset.action;
        if (k === 'confirm-sales') { var open = list.filter(function (b) { return b.status === 'open'; }); if (!open.length) { A.toast('미확정 청구를 고르세요', 'err'); return; } open.forEach(function (b) { b.status = 'confirmed'; b.confirmedAt = RD.TODAY; A.audit('매출', b.code, '상태', '미확정', '확정'); }); A.save(); A.toast(open.length + '건 매출을 확정했습니다 — 메인 지표에 반영'); A.rerender(); }
        if (k === 'unconfirm') { var cf = list.filter(function (b) { return b.status === 'confirmed' && !b.invoice && !b.payments.length && b.kind === 'rent'; }); if (!cf.length) { A.toast('발행·수납 전 확정 건만 취소할 수 있습니다', 'err'); return; } A.confirm(cf.length + '건 확정을 취소할까요?', '미확정으로 돌아가고 이번 달 매출·이익에서 빠집니다.', '확정 취소', function () { cf.forEach(function (b) { b.status = 'open'; A.audit('매출', b.code, '상태', '확정', '미확정'); }); A.save(); A.toast('확정을 취소했습니다'); A.rerender(); }, true); }
        if (k === 'pay') payDialog(list.filter(function (b) { return RD.billingOf(S, b).unpaid > 0; }));
        if (k === 'issue-invoice') A.issueDialog(list);
      });
    });
    function payDialog(list) {
      if (!list.length) { A.toast('미수가 남은 확정 건을 고르세요', 'err'); return; }
      var b = list[0], u = RD.billingOf(S, b).unpaid;
      A.dialog('<h2 class="dt" id="dlg-t">수납 기록 · ' + esc(b.code) + '</h2><p class="dd">미수 ' + won(u) + '</p><div class="mt24" style="display:grid;grid-template-columns:1fr 1fr;gap:16px"><label style="font-weight:500">수납일<input class="input mt8" type="date" id="py-d" value="' + RD.TODAY + '"></label><label style="font-weight:500">금액(원)<input class="input mt8" id="py-a" inputmode="numeric" value="' + num(u) + '"></label></div><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>기록</button></div>', {
        mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { var amt = Math.min(u, parseInt(d.querySelector('#py-a').value.replace(/[^\d]/g, ''), 10) || 0); if (!amt) return; b.payments.push({ date: d.querySelector('#py-d').value, amount: amt, by: S.session.userId }); A.audit('매출', b.code, '수납', '-', num(amt)); A.save(); A.closeDialog(); A.toast(won(amt) + ' 수납을 기록했습니다 — 미수 ' + won(u - amt)); A.rerender(); }); }
      });
    }
    var bucketName = ['30일 이내', '31~60일', '61~90일', '90일 초과'];
    return { title: '매출', html: A.head('매출', { fav: 'sales' }) +
      (aging !== undefined && aging !== '' ? '<div class="warnbox info mt24">' + ic('info') + '<span>미수 경과일 ' + bucketName[+aging] + ' 청구만 보는 중 · <a class="lk" href="#/sales">거르기 해제</a></span></div>' :
        '<div class="row mt24" style="justify-content:space-between"><div class="row"><button type="button" class="iconbtn" data-sm="-1" aria-label="이전 달">' + ic('chevL') + '</button><h2 class="h2" data-ui="section-title" style="min-width:110px;text-align:center">' + salesMonth + '</h2><button type="button" class="iconbtn" data-sm="1" aria-label="다음 달"' + (salesMonth >= '2026-12' ? ' disabled' : '') + '>' + ic('chevR') + '</button></div><div class="meta"><span>청구 <b class="tnum">' + won(tot.amt) + '</b></span><span>미수 <b class="tnum">' + won(tot.unp) + '</b></span><span>미발행 <b class="tnum">' + won(tot.uni) + '</b></span></div></div>') +
      '<div class="mt16">' + A.table('sales', cols, rows, { per: 15, rowAttrs: function (b) { return 'data-row="' + b.code + '"'; } }) + '</div>' +
      '<div class="bar-actions"><span class="muted grow" id="sel-n">행을 고르세요</span><button type="button" class="btn sec" data-action="unconfirm">확정 취소</button><button type="button" class="btn sec" data-action="pay">수납 기록</button><button type="button" class="btn sec" data-action="issue-invoice">세금계산서 발행</button><button type="button" class="btn" data-ui="btn-primary" data-action="confirm-sales">매출 확정</button></div>' };
  };

  // 세금계산서 발행 대화상자(매출·세금계산서 공용)
  var METHODS = [['normal', '정발행'], ['bulk', '일괄 발행'], ['split', '분할 발행'], ['share', '지분 발행'], ['proxy', '고객 대리발행']];
  A.issueDialog = function (list) {
    var S = st(), m = A.maps();
    var ok = list.filter(function (b) { return b.status === 'confirmed' && !b.invoice && b.kind !== 'sale'; });
    if (!ok.length) { A.toast('확정되고 아직 발행하지 않은 매출을 고르세요', 'err'); return; }
    var b = ok[0], c = m.K[b.contract], cu = m.C[c.customer], total = ok.reduce(function (s, x) { return s + x.amount; }, 0);
    var preset = c.code === 'CT-2612-007' ? [['(주)다온건축', '33.3333'], ['(주)한누리종합건설', '33.3333'], ['(주)미래구조기술', '33.3334']] : [[cu.name, '50.0000'], ['공동 수급사', '50.0000']];
    var def = ok.length > 1 ? 'bulk' : c.code === 'CT-2612-007' ? 'share' : 'normal';
    A.dialog('<h2 class="dt" id="dlg-t">세금계산서 발행 · 바로빌</h2><p class="dd">' + esc(ok.map(function (x) { return x.code; }).join(', ')) + ' · 공급가액 ' + won(total) + ' · ' + esc(cu.name) + ' (' + cu.tax + ')</p>' +
      '<label class="mt24" style="display:block;font-weight:500">발행 방식<select class="select mt8" data-field="issue-method" id="im">' + METHODS.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === def ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
      '<div id="im-body" class="mt16"></div><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-action="submit-invoice">발행</button></div>', {
      size: 'lg', mount: function (d) {
        var sel = d.querySelector('#im'), body = d.querySelector('#im-body');
        function draw() {
          var v = sel.value;
          if (v === 'share') body.innerHTML = '<p class="muted">지분율은 소수점 넷째 자리까지 넣습니다. 합계 100.0000%, 금액은 내림 후 마지막 사에 나머지.</p><table class="tbl mt8"><thead><tr><th>공급받는 자</th><th class="r">지분율(%)</th><th class="r">금액(원)</th></tr></thead><tbody>' + preset.map(function (p, i) { return '<tr><td>' + esc(p[0]) + '</td><td class="r"><input class="input" style="width:140px;margin-left:auto;text-align:right" inputmode="decimal" data-ratio="' + i + '"' + (i === 0 ? ' data-field="share-ratio"' : '') + ' value="' + p[1] + '" aria-label="' + esc(p[0]) + ' 지분율"></td><td class="r" data-amt="' + i + '"></td></tr>'; }).join('') + '</tbody><tfoot><tr><td>합계</td><td class="r" id="r-sum"></td><td class="r">' + num(total) + '</td></tr></tfoot></table><p class="errmsg" data-ui="ratio-error" hidden>' + ic('warn', 's16') + '<span>지분율은 소수점 넷째 자리까지만 넣을 수 있습니다.</span></p>';
          else if (v === 'split') body.innerHTML = '<p class="muted">한 매출을 사업장별로 나눠 발행합니다.</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:16px" class="mt8"><label style="font-weight:500">본사 사업장(원)<input class="input mt8" id="sp1" value="' + num(Math.round(total * 0.6)) + '"></label><label style="font-weight:500">지점 사업장(원)<input class="input mt8" id="sp2" value="' + num(total - Math.round(total * 0.6)) + '"></label></div>';
          else if (v === 'proxy') body.innerHTML = '<p class="muted">고객이 대신 발행한 건은 발행일과 승인번호만 기록합니다.</p><div style="display:grid;grid-template-columns:1fr 2fr;gap:16px" class="mt8"><label style="font-weight:500">발행일<input class="input mt8" type="date" id="px-d" value="' + RD.TODAY + '"></label><label style="font-weight:500">승인번호<input class="input mt8" id="px-n" value="20261230-41000099-k2m8x0q4"></label></div>';
          else body.innerHTML = '<dl class="dl narrow"><dt>종류</dt><dd>' + (cu.tax === '면세' ? '계산서(면세)' : cu.tax === '영세' ? '영세율 세금계산서' : '세금계산서') + '</dd><dt>공급가액</dt><dd>' + won(total) + '</dd><dt>세액</dt><dd>' + won(cu.tax === '과세' ? Math.round(total * 0.1) : 0) + '</dd>' + (v === 'bulk' ? '<dt>건수</dt><dd>' + ok.length + '장을 한 번에 발행</dd>' : '') + '</dl>';
          if (v === 'share') { body.querySelectorAll('[data-ratio]').forEach(function (inp) { inp.addEventListener('input', calc); inp.addEventListener('blur', calc); }); calc(); }
        }
        function ratios() { return [].slice.call(body.querySelectorAll('[data-ratio]')).map(function (i) { return i.value.trim(); }); }
        function calc() {
          var rs = ratios(), bad = rs.some(function (x) { return !/^\d{1,3}(\.\d{1,4})?$/.test(x); }), err = body.querySelector('[data-ui=ratio-error]');
          body.querySelectorAll('[data-ratio]').forEach(function (i) { i.classList.toggle('err', !/^\d{1,3}(\.\d{1,4})?$/.test(i.value.trim())); });
          var sum = rs.reduce(function (s, x) { return s + Math.round(parseFloat(x || 0) * 10000); }, 0) / 10000;
          body.querySelector('#r-sum').textContent = sum.toFixed(4) + '%';
          if (bad) { err.hidden = false; err.querySelector('span').textContent = '지분율은 소수점 넷째 자리까지만 넣을 수 있습니다.'; }
          else if (Math.abs(sum - 100) > 0.00001) { err.hidden = false; err.querySelector('span').textContent = '지분율 합계가 100.0000%가 되어야 합니다 (지금 ' + sum.toFixed(4) + '%).'; }
          else err.hidden = true;
          var split = RD.shareSplit(total, preset.map(function (p, i) { return [p[0], parseFloat(rs[i]) || 0]; }));
          split.forEach(function (x, i) { body.querySelector('[data-amt="' + i + '"]').textContent = num(x.amount); });
          return !bad && Math.abs(sum - 100) <= 0.00001;
        }
        sel.addEventListener('change', draw); draw();
        d.querySelector('[data-action=submit-invoice]').addEventListener('click', function () {
          var v = sel.value; if (v === 'share' && !calc()) return;
          var shares = v === 'share' ? RD.shareSplit(total, preset.map(function (p, i) { return [p[0], parseFloat(ratios()[i])]; })) : [];
          var targets = v === 'bulk' ? ok : [b], made = [];
          targets.forEach(function (x) {
            var no = v === 'proxy' ? d.querySelector('#px-n').value : RD.TODAY.replace(/-/g, '') + '-' + RD.pad(41000100 + S.seq.invoice++, 8) + '-' + ('rn' + (S.seq.invoice * 7919).toString(36) + 'x0a1b2').slice(0, 8);
            var inv = { no: no, billing: [x.code], customer: c.customer, method: v, type: cu.tax === '면세' ? '계산서' : '세금계산서', issueDate: v === 'proxy' ? d.querySelector('#px-d').value : RD.TODAY, amount: v === 'bulk' ? x.amount : total, vat: cu.tax === '과세' ? Math.round((v === 'bulk' ? x.amount : total) * 0.1) : 0, nts: v === 'proxy' ? 'sent' : 'sending', ntsAt: '', shares: shares, parts: v === 'split' ? [{ name: '본사 사업장', amount: parseInt(d.querySelector('#sp1').value.replace(/[^\d]/g, ''), 10) }, { name: '지점 사업장', amount: parseInt(d.querySelector('#sp2').value.replace(/[^\d]/g, ''), 10) }] : [] };
            S.invoices.push(inv); x.invoice = no; made.push(inv);
            if (v !== 'bulk') ok.slice(1).forEach(function (y) { y.invoice = no; inv.billing.push(y.code); });
            A.audit('세금계산서', x.code, '발행', '미발행', METHODS.filter(function (mm) { return mm[0] === v; })[0][1] + ' · ' + no);
          });
          A.save(); A.closeDialog(); A.toast('바로빌 발행 요청 완료 — 승인번호 ' + made[0].no); A.rerender();
          setTimeout(function () { made.forEach(function (inv) { if (inv.nts === 'sending') { inv.nts = 'sent'; inv.ntsAt = RD.TODAY + ' ' + A.clock(); } }); A.save(); A.rerender(); A.toast('국세청 전송완료'); }, 450);
        });
      }
    });
  };

  // ---------- 세금계산서 ----------
  P.invoices = function () {
    var S = st(), m = A.maps(), B = m.B;
    var waiting = S.billing.filter(function (b) { return b.status === 'confirmed' && !b.invoice && b.kind !== 'sale' && A.inScope(RD.branchOfBilling(S, b)); });
    var list = S.invoices.filter(function (v) { var b = B[v.billing[0]]; return b && A.inScope(RD.branchOfBilling(S, b)); }).slice().sort(function (a, b) { return a.issueDate < b.issueDate ? 1 : a.issueDate > b.issueDate ? -1 : (a.no < b.no ? 1 : -1); });
    var MN = {}; METHODS.forEach(function (x) { MN[x[0]] = x[1]; }); MN.cancel = '취소'; MN.amend = '수정';
    function nts(v) {
      if (v.nts === 'failed') return '<span data-ui="nts-status" class="badge neg">' + ic('warn') + '전송 실패</span><div class="dim" style="font-size:12px;line-height:16px;white-space:normal;max-width:150px">' + esc(v.ntsMsg || '') + '</div>';
      if (v.nts === 'canceled') return '<span data-ui="nts-status" class="badge">취소 발행</span>';
      return v.nts === 'sent' ? '<span data-ui="nts-status" class="badge pos" title="발행 → 전송중 → 전송완료 ' + esc(v.ntsAt || '') + '">' + ic('ok') + '전송완료</span>' : '<span data-ui="nts-status" class="badge info" title="발행 → 전송중">전송중</span>';
    }
    A.onMount(function (root) {
      root.addEventListener('click', invHandler);
      function invHandler(e) {
        var w = e.target.closest('[data-issue]'); if (w) { A.issueDialog([B[w.dataset.issue]]); return; }
        var rs = e.target.closest('[data-resend]'); if (rs) { var v = S.invoices.filter(function (x) { return x.no === rs.dataset.resend; })[0]; v.nts = 'sending'; v.ntsMsg = ''; A.save(); A.rerender(); A.toast('사업자번호 확인 후 재전송했습니다'); setTimeout(function () { v.nts = 'sent'; v.ntsAt = RD.TODAY + ' ' + A.clock(); A.audit('세금계산서', v.no, '국세청 상태', '전송 실패', '전송완료'); A.save(); A.rerender(); A.toast('국세청 전송완료'); }, 900); return; }
        var cn = e.target.closest('[data-vcancel]'); if (cn) { var v2 = S.invoices.filter(function (x) { return x.no === cn.dataset.vcancel; })[0]; A.confirm('세금계산서를 취소할까요?', '취소 수정세금계산서(−' + won(v2.amount) + ')가 발행되고 매출은 미발행으로 돌아갑니다.', '취소 발행', function () { v2.nts = 'canceled'; v2.billing.forEach(function (bc) { if (B[bc]) B[bc].invoice = null; }); A.audit('세금계산서', v2.no, '상태', '발행', '취소'); A.save(); A.toast('취소 수정세금계산서를 발행했습니다'); A.rerender(); }, true); return; }
        var fx = e.target.closest('[data-fix]'); if (fx) { A.dialog('<h2 class="dt" id="dlg-t">세금계산서 정정</h2><p class="dd">' + esc(fx.dataset.fix) + '</p><div class="da"><button type="button" class="btn sec" data-close>닫기</button><button type="button" class="btn sec" data-vcancel="' + fx.dataset.fix + '">취소 발행</button><button type="button" class="btn" data-amend="' + fx.dataset.fix + '">수정세금계산서</button></div>', { mount: function (d) { d.addEventListener('click', function (ev) { var t = ev.target.closest('[data-vcancel],[data-amend]'); if (t) { A.closeDialog(true); setTimeout(function () { var el = document.createElement('button'); el.setAttribute(t.hasAttribute('data-amend') ? 'data-amend' : 'data-vcancel', t.getAttribute(t.hasAttribute('data-amend') ? 'data-amend' : 'data-vcancel')); invHandler({ target: el }); }, 0); } }); } }); return; }
        var am = e.target.closest('[data-amend]'); if (am) { var v3 = S.invoices.filter(function (x) { return x.no === am.dataset.amend; })[0]; A.dialog('<h2 class="dt" id="dlg-t">수정세금계산서</h2><p class="dd">' + esc(v3.no) + ' · 공급가액 ' + won(v3.amount) + '</p><label class="mt24" style="display:block;font-weight:500">사유<select class="select mt8"><option>공급가액 변동</option><option>기재사항 착오</option><option>계약 해제</option></select></label><label class="mt16" style="display:block;font-weight:500">바뀐 공급가액(원)<input class="input mt8" id="am-v" value="' + num(v3.amount) + '"></label><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>수정 발행</button></div>', { mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { var nv = parseInt(d.querySelector('#am-v').value.replace(/[^\d]/g, ''), 10) || v3.amount; S.invoices.push({ no: RD.TODAY.replace(/-/g, '') + '-' + RD.pad(41000100 + S.seq.invoice++, 8) + '-am' + S.seq.invoice + 'x9k2', billing: v3.billing.slice(), customer: v3.customer, method: 'amend', type: '수정세금계산서', issueDate: RD.TODAY, amount: nv - v3.amount, vat: Math.round((nv - v3.amount) * 0.1), nts: 'sent', ntsAt: RD.TODAY, shares: [], parts: [] }); A.audit('세금계산서', v3.no, '공급가액', num(v3.amount), num(nv)); A.save(); A.closeDialog(); A.toast('수정세금계산서를 발행했습니다'); A.rerender(); }); } }); }
      }
    });
    return { title: '세금계산서', html: A.head('세금계산서', { fav: 'invoices' }) +
      '<div class="sec-head mt32"><h2 class="h2" data-ui="section-title">발행 대기 <span class="muted" style="font-weight:500">' + waiting.length + '건 · ' + won(waiting.reduce(function (s, b) { return s + b.amount; }, 0)) + '</span></h2><span class="muted" style="font-size:12px">확정됐지만 아직 발행하지 않은 매출</span></div>' +
      '<ul class="list mt16">' + (waiting.length ? waiting.map(function (b) { var c = m.K[b.contract]; return '<li><div class="li" style="cursor:default"><span class="grow"><span class="l1" style="display:block">' + esc(b.code) + ' · ' + esc(c ? m.C[c.customer].name : '-') + '</span><span class="l2">' + (b.kind === 'rent' ? (b.note && /차 출고분/.test(b.note) ? b.round + '차 출고분' : b.round + '회차') : '변상금') + ' · 청구일 ' + b.date + ' · ' + won(b.amount) + '</span></span><button type="button" class="btn sec" data-issue="' + b.code + '">발행</button></div></li>'; }).join('') : '<li><div class="li muted">발행 대기 매출이 없습니다</div></li>') + '</ul>' +
      '<h2 class="h2 mt48">발행 내역</h2><div class="mt16">' + A.table('inv', [
        { label: '승인번호', cell: function (v) { return '<span class="tnum" style="font-size:13px">' + esc(v.no.slice(0, 17)) + '<br><span class="dim">' + esc(v.no.slice(18)) + '</span></span>'; } },
        { label: '고객', cls: 'ell', cell: function (v) { return esc(m.C[v.customer].name) + '<div class="dim" style="font-size:12px;line-height:16px">' + esc(v.type) + '</div>'; } },
        { label: '방식', cell: function (v) { return A.badge(MN[v.method] || v.method, v.method === 'share' ? 'info' : v.method === 'proxy' ? 'warn' : '') + (v.shares.length ? '<div class="dim" style="font-size:12px;line-height:16px">' + v.shares.map(function (s) { return s.ratio.toFixed ? s.ratio.toFixed(4) : s.ratio; }).join(' / ') + '%</div>' : ''); } },
        { label: '공급가액(원)', cls: 'r', cell: function (v) { return num(v.amount); } },
        { label: '세액(원)', cls: 'r', cell: function (v) { return num(v.vat); } },
        { label: '발행일', cls: 'dim', cell: function (v) { return v.issueDate; } },
        { label: '국세청 상태', cell: nts },
        { label: '<span class="sr">동작</span>', cls: 'r', cell: function (v) { return v.nts === 'failed' ? '<button type="button" class="btn sec" data-resend="' + v.no + '">재전송</button>' : v.nts === 'sent' && v.method !== 'amend' && v.method !== 'proxy' ? '<button type="button" class="btn plain" data-fix="' + v.no + '">정정</button>' : ''; } }], list, { rowAttrs: function (v) { return 'data-row="' + v.billing[0] + '"'; } }) + '</div>' };
  };

  // ---------- 지출 ----------
  P.expenses = function () {
    var S = st(), m = A.maps(), kind = A._exKind || '전체';
    var months = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'];
    var list = S.expenses.filter(function (e) { return A.inScope(e.branch) && (kind === '전체' || e.kind === kind); });
    var vendors = []; list.forEach(function (e) { if (vendors.indexOf(e.vendor) < 0) vendors.push(e.vendor); }); vendors.sort();
    function sum(v, mo) { var s = 0; list.forEach(function (e) { if ((!v || e.vendor === v) && (!mo || e.month === mo)) s += e.amount; }); return s; }
    function bal(e) { var p = 0; e.payments.forEach(function (x) { p += x.amount; }); return e.amount - p; }
    var unpaid = list.filter(function (e) { return bal(e) > 0; });
    A.onMount(function (root) {
      root.querySelectorAll('[data-exk]').forEach(function (b) { b.addEventListener('click', function () { A._exKind = b.dataset.exk; A.rerender(); }); });
      root.addEventListener('click', function (e) {
        var c = e.target.closest('[data-cell]'); if (c) { var p = c.dataset.cell.split('|'), items = list.filter(function (x) { return x.vendor === p[0] && x.month === p[1]; }); A.dialog('<h2 class="dt" id="dlg-t">' + esc(m.V[p[0]].name) + ' · ' + p[1] + '</h2><div class="mt16">' + A.table('exd', [{ label: '지출번호', cell: function (x) { return x.code; } }, { label: '구분', cell: function (x) { return x.kind; } }, { label: '내용', cls: 'ell', cell: function (x) { return esc(x.memo); } }, { label: '금액(원)', cls: 'r', cell: function (x) { return num(x.amount); } }, { label: '잔액(원)', cls: 'r', cell: function (x) { return num(bal(x)); } }], items, { main: false, nopage: true, count: false }) + '</div><div class="da"><button type="button" class="btn sec" data-close>닫기</button></div>', { size: 'lg' }); return; }
        var pay = e.target.closest('[data-expay]'); if (pay) { var x = S.expenses.filter(function (y) { return y.code === pay.dataset.expay; })[0], b = bal(x); A.dialog('<h2 class="dt" id="dlg-t">지불 기록 · ' + esc(x.code) + '</h2><p class="dd">' + esc(m.V[x.vendor].name + ' · ' + x.memo) + ' · 잔액 ' + won(b) + '</p><label class="mt24" style="display:block;font-weight:500">지불 금액(원)<input class="input mt8" id="xp" value="' + num(b) + '"></label><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>기록</button></div>', { mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { var amt = Math.min(b, parseInt(d.querySelector('#xp').value.replace(/[^\d]/g, ''), 10) || 0); x.payments.push({ date: RD.TODAY, amount: amt }); A.audit('지출', x.code, '지불', '-', num(amt)); A.save(); A.closeDialog(); A.toast('지불을 기록했습니다 — 잔액 ' + won(b - amt)); A.rerender(); }); } }); }
      });
    });
    var kinds = ['전체', '구매', '매입', '수리', '기타'];
    return { title: '지출', html: A.head('지출', { fav: 'expenses' }) +
      '<div class="tabs mt24" role="tablist">' + kinds.map(function (k) { var n = S.expenses.filter(function (e) { return A.inScope(e.branch) && (k === '전체' || e.kind === k); }).length; return '<button type="button" role="tab" data-exk="' + k + '" aria-selected="' + (kind === k) + '">' + k + ' <span class="cnt">' + n + '</span></button>'; }).join('') + '</div>' +
      '<h2 class="h2 mt24" data-ui="section-title">거래처 × 월 합계 (원)</h2><div class="tbl-wrap mt16"><table class="tbl" data-ui="table"><thead><tr><th>거래처</th>' + months.map(function (mo) { return '<th class="r">' + (+mo.slice(5)) + '월</th>'; }).join('') + '<th class="r">합계</th></tr></thead><tbody>' + vendors.map(function (v) { return '<tr><td>' + esc(m.V[v].name) + '</td>' + months.map(function (mo) { var s = sum(v, mo); return '<td class="r">' + (s ? '<button type="button" class="lk plain" data-cell="' + v + '|' + mo + '" style="margin-left:auto">' + num(s) + '</button>' : '<span class="dim">-</span>') + '</td>'; }).join('') + '<td class="r"><b>' + num(sum(v)) + '</b></td></tr>'; }).join('') + '</tbody><tfoot><tr><td>월 합계</td>' + months.map(function (mo) { return '<td class="r">' + num(sum(null, mo)) + '</td>'; }).join('') + '<td class="r">' + num(sum()) + '</td></tr></tfoot></table></div>' +
      '<h2 class="h2 mt48">지불 잔액 <span class="muted" style="font-weight:500">' + unpaid.length + '건 · ' + won(unpaid.reduce(function (s, e) { return s + bal(e); }, 0)) + '</span></h2><div class="mt16">' + A.table('exu', [{ label: '지출번호', cell: function (x) { return x.code; } }, { label: '구분', cell: function (x) { return A.badge(x.kind, ''); } }, { label: '거래처', cell: function (x) { return esc(m.V[x.vendor].name); } }, { label: '내용', cls: 'ell', cell: function (x) { return esc(x.memo); } }, { label: '지점', cell: function (x) { return esc(A.bshort(x.branch)); } }, { label: '금액(원)', cls: 'r', cell: function (x) { return num(x.amount); } }, { label: '잔액(원)', cls: 'r', cell: function (x) { return num(bal(x)); } }, { label: '<span class="sr">지불</span>', cls: 'r', cell: function (x) { return '<button type="button" class="btn sec" data-expay="' + x.code + '">지불 기록</button>'; } }], unpaid, { main: false, per: 8 }) + '</div>' };
  };

  // ---------- 권한·변경 이력 ----------
  var PERM_ROWS = [['현장관리(견적·계약·출고)', { admin: '수정', sales: '수정', logistics: '조회', accounting: '조회', branch: '수정' }], ['재고관리', { admin: '수정', sales: '조회', logistics: '수정', accounting: '조회', branch: '수정' }], ['원가표·단가표', { admin: '수정', sales: '없음', logistics: '없음', accounting: '수정', branch: '없음' }], ['구매·구매처', { admin: '수정', sales: '조회', logistics: '수정', accounting: '조회', branch: '조회' }], ['고객', { admin: '수정', sales: '수정', logistics: '조회', accounting: '조회', branch: '수정' }], ['매출·세금계산서', { admin: '수정', sales: '조회', logistics: '없음', accounting: '수정', branch: '조회' }], ['지출', { admin: '수정', sales: '없음', logistics: '없음', accounting: '수정', branch: '없음' }], ['원가·이익 칸', { admin: '보임', sales: '없음', logistics: '없음', accounting: '보임', branch: '없음' }], ['데이터 범위', { admin: '전체', sales: '전체', logistics: '전체', accounting: '전체', branch: '본인 지점' }], ['권한·변경 이력', { admin: '수정', sales: '없음', logistics: '없음', accounting: '없음', branch: '없음' }]];
  P.admin = function (r) {
    var S = st(), tab = r.qs.tab || 'perm', q = A._audQ || '';
    var roles = ['admin', 'sales', 'logistics', 'accounting', 'branch'];
    var aud = S.audit.filter(function (a) { return !q || (a.area + a.target + a.field + a.from + a.to + A.uname(a.by)).indexOf(q) >= 0; });
    A.onMount(function (root) {
      var inp = root.querySelector('#au-q'); if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { A._audQ = inp.value; A.rerender(); } });
      root.querySelectorAll('[data-perm]').forEach(function (b) { b.addEventListener('click', function () { var p = b.dataset.perm.split('|'), row = PERM_ROWS[+p[0]], cur = row[1][p[1]], cycle = cur === '보임' || cur === '전체' || cur === '본인 지점' ? null : { '수정': '조회', '조회': '없음', '없음': '수정' }[cur]; if (!cycle || p[1] === 'admin') { A.toast('이 칸은 바꿀 수 없습니다(기본 정책)', 'err'); return; } row[1][p[1]] = cycle; A.audit('권한', RD.ROLE_NAME[p[1]], row[0], cur, cycle); A.save(); A.toast(RD.ROLE_NAME[p[1]] + ' · ' + row[0] + ' → ' + cycle); A.rerender(); }); });
    });
    var body = tab === 'perm' ?
      '<h2 class="h2 mt24" data-ui="section-title">메뉴 묶음 × 역할</h2><p class="desc">칸을 누르면 수정 → 조회 → 없음 순으로 바뀌고 변경 이력에 남습니다. 원가·이익 칸은 관리자·회계에만 그려집니다.</p><div class="tbl-wrap mt16"><table class="tbl" data-ui="table"><thead><tr><th>메뉴 묶음</th>' + roles.map(function (x) { return '<th class="c">' + RD.ROLE_NAME[x] + (x === 'branch' ? '(대전)' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' + PERM_ROWS.map(function (row, i) { return '<tr><td>' + esc(row[0]) + '</td>' + roles.map(function (x) { var v = row[1][x]; return '<td class="c"><button type="button" class="lk plain" data-perm="' + i + '|' + x + '" style="justify-content:center;width:100%">' + (v === '수정' || v === '보임' || v === '전체' ? '<b>' + v + '</b>' : v === '없음' ? '<span class="dim">없음</span>' : v) + '</button></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
      '<h2 class="h2 mt48">사용자 <span class="muted" style="font-weight:500">' + RD.USERS.length + '명</span></h2><div class="mt16">' + A.table('users', [{ label: '이름', cell: function (u) { return '<span class="cell-img">' + A.avatar(u.id, true) + esc(u.name) + '</span>'; } }, { label: '아이디', cls: 'dim', cell: function (u) { return u.login; } }, { label: '역할', cell: function (u) { return esc(RD.ROLE_NAME[u.role]); } }, { label: '지점', cell: function (u) { return esc(A.bname(u.branch)); } }, { label: '사용 화면', cell: function (u) { return u.role === 'driver' || u.role === 'installer' ? '현장 앱' : 'ERP 웹'; } }], RD.USERS, { main: false, nopage: true, count: false }) + '</div>' :
      '<div class="row mt24"><div class="search grow" style="max-width:420px">' + ic('search') + '<input class="input" id="au-q" data-ui="input" placeholder="대상·항목·처리자 (Enter)" value="' + esc(q) + '"></div></div><div class="mt16">' + A.table('audit', [{ label: '시각', cls: 'dim', cell: function (a) { return a.at; } }, { label: '화면', cell: function (a) { return esc(a.area); } }, { label: '대상', cell: function (a) { return esc(a.target); } }, { label: '항목', cell: function (a) { return esc(a.field); } }, { label: '이전 값', cls: 'ell', cell: function (a) { return esc(a.from); } }, { label: '바꾼 값', cls: 'ell', cell: function (a) { return esc(a.to); } }, { label: '처리자', cell: function (a) { return esc(A.uname(a.by)); } }], aud, { empty: '‘' + esc(q) + '’에 맞는 이력이 없습니다' }) + '</div>';
    return { title: '권한·변경 이력', html: A.head('권한·변경 이력', { fav: 'admin' }) + '<div class="tabs mt24" role="tablist"><a role="tab" href="#/admin" aria-selected="' + (tab === 'perm') + '">권한</a><a role="tab" href="#/admin?tab=audit" aria-selected="' + (tab === 'audit') + '">변경 이력 <span class="cnt">' + S.audit.length + '</span></a></div>' + body };
  };
})();
