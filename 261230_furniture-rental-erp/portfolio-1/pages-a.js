/* 렌트온 ERP — 메인·현장관리 화면 */
(function () {
  'use strict';
  var A = window.APP, P = A.PAGES, ic = A.icon, esc = A.esc, num = A.num, won = A.won;
  function st() { return A.st(); }
  function tomorrow() { return RD.addDays(RD.TODAY, 1); }
  function pct(a, b) { if (!b) return null; return (a - b) / Math.abs(b) * 100; }
  function delta(cur, prev, goodUp) {
    var p = pct(cur, prev); if (p === null) return '';
    var up = p >= 0, good = goodUp ? up : !up;
    return A.badge((up ? '+' : '') + p.toFixed(1) + '%', good ? 'pos' : 'neg');
  }
  function unpaidAt(S, d, scope) {
    var s = 0; S.billing.forEach(function (b) { if (b.status !== 'confirmed' || b.date > d || !A.inScope(RD.branchOfBilling(S, b))) return; var paid = 0; b.payments.forEach(function (p) { if (p.date <= d) paid += p.amount; }); s += b.amount - paid; }); return s;
  }
  // 월 영업이익 = 확정 매출 − (그 달 렌탈 중 계약 품목의 월 감가 + 구매를 뺀 지출)
  function monthFig(S, month) { return RD.dashboard(S, A.inScope, month); }
  A.monthFig = monthFig;
  function lossTo(S, month) { return RD.dashboard(S, A.inScope, month).loss; }

  // 오늘 처리할 업무: 같은 기록에서 계산
  function todos(S) {
    var m = A.maps(), out = [];
    S.shipments.forEach(function (s) {
      if (s.status !== 'planned' || s.date > tomorrow() || !A.inScope(s.branch)) return;
      var dsp = S.dispatches.filter(function (d) { return d.shipment === s.code; })[0];
      var qty = 0, sc = 0; s.lines.forEach(function (l) { qty += l.qty; sc += l.scanned.length; });
      if (!dsp) out.push({ kind: ['배차 미등록', 'neg'], site: s.site, text: s.code + ' 배차 등록 — 출고일 ' + s.date, due: RD.addDays(s.date, -1), owner: 'u05', href: '#/shipments/' + s.code });
      else out.push({ kind: ['출고', 'info'], site: s.site, text: s.code + ' 상차 스캔 ' + sc + '/' + qty, due: s.date, owner: dsp.driver, href: '#/shipments/' + s.code });
    });
    S.contracts.forEach(function (c) { c.revisions.forEach(function (r) { if (r.status === 'pending' && A.inScope(c.branch)) out.push({ kind: ['내부확인', 'warn'], site: c.site, text: c.code + ' 변경내역서 차수 ' + RD.pad(r.rev) + ' 확인', due: RD.addDays(r.date, 7), owner: 'u01', href: '#/contracts/' + c.code }); }); });
    S.billing.forEach(function (b) {
      var c = m.K[b.contract]; if (!c || !A.inScope(c.branch)) return;
      if (b.status === 'open' && b.month === '2026-12') out.push({ kind: ['매출 확정', 'warn'], site: c.site, text: b.code + ' ' + num(b.amount) + '원', due: b.date, owner: 'u04', href: '#/sales' });
      var f = RD.billingOf(S, b); if (f.unpaid > 0 && RD.diffDays(RD.TODAY, b.date) > 90) out.push({ kind: ['미수 90일 초과', 'neg'], site: c.site, text: b.code + ' 미수 ' + num(f.unpaid) + '원', due: RD.TODAY, owner: c.owner, href: '#/sales' });
    });
    S.invoices.forEach(function (v) { if (v.nts === 'failed') { var b = m.B[v.billing[0]], c = m.K[b.contract]; if (A.inScope(c.branch)) out.push({ kind: ['전송 실패', 'neg'], site: c.site, text: '세금계산서 재전송 — ' + v.ntsMsg, due: RD.TODAY, owner: 'u04', href: '#/invoices' }); } });
    S.inspections.forEach(function (i) { if (!i.result && A.inScope(i.branch)) { var r = S.returns.filter(function (x) { return x.code === i.ret; })[0]; out.push({ kind: ['검수 대기', ''], site: r.site, text: i.asset + ' 회수 검수', due: RD.addDays(r.date, 2), owner: 'u05', href: '#/inspections' }); } });
    S.returns.forEach(function (r) { if (r.status === 'planned' && r.date === RD.TODAY && A.inScope(r.branch)) out.push({ kind: ['회수', 'info'], site: r.site, text: r.code + ' 회수 ' + r.time, due: r.date, owner: r.driver, href: '#/returns' }); });
    out.sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; });
    return out;
  }
  A.todos = todos;

  // 물류 역할 메인: 금액(매출·원가·이익) 없이 입·출고 업무 지표
  function opsHome(S, u) {
    var m = A.maps(), tm = tomorrow(), wk = RD.addDays(RD.TODAY, 7), stk = RD.stock(S, A.branchScope());
    var ships = S.shipments.filter(function (x) { return x.status === 'planned' && x.date <= tm && A.inScope(x.branch); });
    var rets = S.returns.filter(function (x) { return x.status === 'planned' && x.kind !== 'extend' && x.date <= wk && A.inScope(x.branch); });
    var avail = 0, unus = 0; Object.keys(stk).forEach(function (k) { avail += stk[k].available; unus += stk[k].unusable; });
    var pos = S.purchases.filter(function (x) { return x.status === 'ordered' && A.inScope(x.branch); });
    function stat(label, val, foot) { return '<div class="stat"><hr class="hr"><div class="stat-label">' + label + '</div><div class="stat-value" data-ui="stat-value">' + val + '</div><div class="stat-foot">' + foot + '</div></div>'; }
    var list = todos(S).filter(function (r) { return !/매출|미수/.test(r.kind[0]); });   // 물류 역할에는 금액 업무를 보이지 않는다
    var ev = [];
    S.shipments.forEach(function (x) { if (x.status === 'planned' && x.date <= wk && A.inScope(x.branch)) { var q = 0; x.lines.forEach(function (l) { q += l.qty; }); ev.push([x.date, '출고', x.code, x.site, q + '개', '#/shipments/' + x.code]); } });
    rets.forEach(function (x) { var q = 0; x.lines.forEach(function (l) { q += l.qty; }); ev.push([x.date, '회수', x.code, x.site, q + '개', '#/returns']); });
    pos.forEach(function (x) { var q = 0; x.lines.forEach(function (l) { q += l.qty; }); ev.push([x.eta, '입고', x.code, null, q + '개', '#/receiving']); });
    ev.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
    return { title: '메인', html: A.head('안녕하세요, ' + u.name + ' 님') +
      '<div class="sec-head mt32"><h2 class="h2" data-ui="section-title">오늘 물류 현황</h2><span class="muted" style="font-size:12px">' + RD.TODAY + ' 기준</span></div>' +
      '<div class="stats mt16">' + stat('오늘·내일 출고', ships.length + '건', '<span>배차 미등록 ' + ships.filter(function (x) { return !S.dispatches.some(function (d) { return d.shipment === x.code; }); }).length + '건</span>') + stat('7일 안 회수', rets.length + '건', '<span>회수 지시 기준</span>') + stat('가용 재고', num(avail) + '개', '<span>출고 가능 자산</span>') + stat('수리·검수 대기', num(unus) + '개', '<span>불용 처리 전</span>') + '</div>' +
      '<div class="sec-head mt56"><h2 class="h2" data-ui="section-title">오늘 처리할 업무 <span class="muted" style="font-weight:500">' + list.length + '건</span></h2></div><div class="mt16">' + A.table('home-todo', [
        { key: 'kind', label: '구분', cell: function (r) { return A.badge(r.kind[0], r.kind[1]); } }, { key: 'site', label: '현장코드', cell: function (r) { return A.site(r.site); } },
        { key: 'text', label: '내용', cls: 'ell', cell: function (r) { return esc(r.text); } }, { key: 'due', label: '기한', cls: 'dim', cell: function (r) { return r.due === RD.TODAY ? '오늘' : r.due; } },
        { key: 'owner', label: '담당', cell: function (r) { return esc(A.uname(r.owner)); } }, { key: 'go', label: '<span class="sr">바로가기</span>', cls: 'r', cell: function (r) { return '<a class="lk plain" href="' + r.href + '">바로가기 ' + ic('chevR', 's16') + '</a>'; } }], list.slice(0, 10), { nopage: true, count: false }) + '</div>' +
      '<div class="sec-head mt56"><h2 class="h2" data-ui="section-title">7일 입·출고 일정</h2><a class="more" href="#/schedule">일정 전체 ' + ic('chevR', 's16') + '</a></div><div class="mt16">' + A.table('home-ev', [
        { label: '날짜', cls: 'dim', cell: function (e) { return e[0]; } }, { label: '구분', cell: function (e) { return A.badge(e[1], e[1] === '출고' ? 'info' : e[1] === '회수' ? 'warn' : ''); } },
        { label: '번호', cell: function (e) { return A.link(e[5], e[2]); } }, { label: '현장', cell: function (e) { return e[3] ? A.site(e[3]) : '<span class="dim">창고</span>'; } }, { label: '수량', cls: 'r', cell: function (e) { return e[4]; } }], ev, { main: false, nopage: true, count: false }) + '</div>' };
  }

  P.home = function () {
    var S = st(), m = A.maps(), u = RD.user(S.session.userId), cost = A.canCost();
    if (A.role() === 'logistics') return opsHome(S, u);
    var month = A._homeMonth || '2026-12', prevMonth = RD.addMonths(month + '-01', -1).slice(0, 7);
    var cur = monthFig(S, month), prev = monthFig(S, prevMonth);
    var monthEnd = month === '2026-12' ? RD.TODAY : month + '-30', prevEnd = prevMonth + '-30';
    var unp = unpaidAt(S, monthEnd), unpPrev = unpaidAt(S, prevMonth === '2026-10' ? '2026-10-31' : prevEnd);
    var loss = lossTo(S, month), lossPrev = lossTo(S, prevMonth);
    function stat(label, val, foot) { return '<div class="stat"><hr class="hr"><div class="stat-label">' + label + '</div><div class="stat-value" data-ui="stat-value">' + val + '</div><div class="stat-foot">' + foot + '</div></div>'; }
    var stats = (cost ? stat('영업이익', won(cur.profit), delta(cur.profit, prev.profit, true) + '<span>지난달 대비</span>') : '') +
      stat('이번 달 매출', won(cur.rev), delta(cur.rev, prev.rev, true) + '<span>지난달 대비</span>') +
      stat('미수채권', won(unp), delta(unp, unpPrev, false) + '<span>지난달 대비</span>') +
      stat('렌탈 자산 손실', won(loss), delta(loss, lossPrev, false) + '<span>올해 누계 · 변상금 차감</span>');
    var list = todos(S);
    var tbl = A.table('home-todo', [
      { key: 'kind', label: '구분', cell: function (r) { return A.badge(r.kind[0], r.kind[1]); } },
      { key: 'site', label: '현장코드', cell: function (r) { return A.site(r.site); } },
      { key: 'cust', label: '고객', cell: function (r) { return esc(m.C[m.S[r.site].customer].name); } },
      { key: 'text', label: '내용', cls: 'ell', cell: function (r) { return '<span title="' + esc(r.text) + '">' + esc(r.text) + '</span>'; } },
      { key: 'due', label: '기한', cls: 'dim', cell: function (r) { return r.due === RD.TODAY ? '오늘' : r.due < RD.TODAY ? r.due + ' (지남)' : r.due; } },
      { key: 'owner', label: '담당', cell: function (r) { return esc(A.uname(r.owner)); } },
      { key: 'go', label: '<span class="sr">바로가기</span>', cls: 'r', cell: function (r) { return '<a class="lk plain" href="' + r.href + '">바로가기 ' + ic('chevR', 's16') + '</a>'; } }], list.slice(0, 10), { nopage: true, count: false });
    // 월별(최근 6개월)
    var months = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'].map(function (mm) { return [mm, monthFig(S, mm)]; });
    var max = Math.max.apply(null, months.map(function (x) { return x[1].rev; })) || 1;
    var bars = '<div class="bars" role="img" aria-label="월별 매출과 영업이익">' + months.map(function (x) {
      return '<div class="bc"><div class="pair"><div class="b" style="height:' + (x[1].rev / max * 100).toFixed(1) + '%" title="' + x[0] + ' 매출 ' + won(x[1].rev) + '"></div>' + (cost ? '<div class="b dk" style="height:' + (Math.max(0, x[1].profit) / max * 100).toFixed(1) + '%" title="' + x[0] + ' 영업이익 ' + won(x[1].profit) + '"></div>' : '') + '</div></div>';
    }).join('') + '</div><div class="bars-x">' + months.map(function (x) { return '<span>' + x[0] + '<br><b style="color:var(--text);font-weight:500">' + num(x[1].rev) + '</b></span>'; }).join('') + '</div>';
    // 카테고리별 이익률(이번 달 렌탈 계약 기준)
    var cat = {}; S.contracts.forEach(function (c) { if (c.pay !== 'rent' || c.start > month + '-31' || c.end < month + '-01' || !A.inScope(c.branch)) return; c.lines.forEach(function (l) { var k = m.M[l.model].cat[0]; cat[k] = cat[k] || { rev: 0, dep: 0 }; cat[k].rev += l.price * l.qty * (1 - c.dc); cat[k].dep += m.M[l.model].cost / 36 * l.qty; }); });
    var catRows = Object.keys(cat).map(function (k) { var r = (cat[k].rev - cat[k].dep) / cat[k].rev * 100; return '<div class="hbar"><span>' + esc(k) + '</span><span class="tr"><i style="width:' + Math.max(0, r).toFixed(1) + '%"></i></span><span class="right tnum">' + r.toFixed(1) + '%</span></div>'; }).join('');
    // 본사·지점 판매/렌탈 비율(올해 확정 매출)
    var br = {}; RD.BRANCHES.forEach(function (b) { br[b.id] = { rent: 0, sale: 0 }; });
    S.billing.forEach(function (b) { if (b.status !== 'confirmed' || b.kind === 'penalty') return; var x = br[RD.branchOfBilling(S, b)]; if (b.kind === 'rent') x.rent += b.amount; else x.sale += b.amount; });
    var brRows = RD.BRANCHES.filter(function (b) { return A.inScope(b.id); }).map(function (b) { var x = br[b.id], t = x.rent + x.sale || 1, sp = x.sale / t * 100; return '<div class="hbar"><span>' + esc(b.short) + '</span><span class="tr two"><i style="width:' + (100 - sp).toFixed(1) + '%" title="렌탈 ' + won(x.rent) + '"></i><i style="width:' + sp.toFixed(1) + '%" title="판매 ' + won(x.sale) + '"></i></span><span class="right tnum">' + (100 - sp).toFixed(0) + ' : ' + sp.toFixed(0) + '</span></div>'; }).join('');
    // 미수 경과일
    var dnow = RD.dashboard(S, A.inScope, '2026-12'), ag = dnow.aging, agN = dnow.agingN;
    var agT = ag.reduce(function (a, b) { return a + b; }, 0) || 1;
    var agTbl = A.table('home-aging', [
      { label: '경과일', cell: function (r) { return r[0]; } }, { label: '건수', cls: 'r', cell: function (r) { return r[2] + '건'; } },
      { label: '미수 금액(원)', cls: 'r', cell: function (r) { return num(r[1]); } }, { label: '비율', cls: 'r', cell: function (r) { return (r[1] / agT * 100).toFixed(1) + '%'; } },
      { label: '<span class="sr">보기</span>', cls: 'r', cell: function (r) { return '<a class="lk plain" href="#/sales?aging=' + r[3] + '">매출에서 보기 ' + ic('chevR', 's16') + '</a>'; } }],
      [['30일 이내', ag[0], agN[0], 0], ['31~60일', ag[1], agN[1], 1], ['61~90일', ag[2], agN[2], 2], ['90일 초과', ag[3], agN[3], 3]], { main: false, nopage: true, count: false, foot: function () { return '<tr><td>합계</td><td class="r">' + (agN[0] + agN[1] + agN[2] + agN[3]) + '건</td><td class="r">' + num(agT) + '</td><td class="r">100%</td><td></td></tr>'; } });
    A.onMount(function (root) { var sel = root.querySelector('#home-month'); sel.addEventListener('change', function () { A._homeMonth = sel.value; A.render(); }); });
    return {
      title: '메인', html: A.head('안녕하세요, ' + u.name + ' 님') +
        '<div class="sec-head mt32"><h2 class="h2" data-ui="section-title">' + month + ' 현황' + (A.branchScope() ? ' · ' + esc(A.bname(A.branchScope())) : '') + '</h2><select class="select" id="home-month" data-ui="input" style="width:180px" aria-label="기간"><option value="2026-12"' + (month === '2026-12' ? ' selected' : '') + '>이번 달 (2026-12)</option><option value="2026-11"' + (month === '2026-11' ? ' selected' : '') + '>지난달 (2026-11)</option></select></div>' +
        '<div class="stats mt16' + (cost ? '' : ' c3') + '">' + stats + '</div>' +
        '<div class="sec-head mt56"><h2 class="h2" data-ui="section-title">오늘 처리할 업무 <span class="muted" style="font-weight:500">' + list.length + '건</span></h2><span class="muted" style="font-size:12px">기한 순 · 위 10건</span></div><div class="mt16">' + tbl + '</div>' +
        '<div class="split half mt56"><section><div class="sec-head"><h2 class="h2" data-ui="section-title">월별 매출' + (cost ? '과 영업이익' : '') + '</h2><span class="legend"><span><i style="background:#a1a1aa"></i>매출</span>' + (cost ? '<span><i style="background:#27272a"></i>영업이익</span>' : '') + '</span></div><div class="mt16">' + bars + '</div></section>' +
        '<section><div class="sec-head"><h2 class="h2" data-ui="section-title">미수채권 경과일</h2></div><div class="mt16">' + agTbl + '</div></section></div>' +
        '<div class="split half mt56">' + (cost ? '<section><div class="sec-head"><h2 class="h2" data-ui="section-title">렌탈 카테고리별 이익률</h2><span class="muted" style="font-size:12px">(월 렌탈료 − 월 감가) ÷ 월 렌탈료</span></div><div class="mt16">' + catRows + '</div></section>' : '') +
        '<section><div class="sec-head"><h2 class="h2" data-ui="section-title">본사·지점 렌탈 : 판매 비율</h2><span class="legend"><span><i style="background:#27272a"></i>렌탈</span><span><i style="background:#a1a1aa"></i>판매</span></span></div><div class="mt16">' + brRows + '</div></section></div>'
    };
  };

  // ---------- 견적 ----------
  var qTab = 'all';
  P.quotes = function (r) {
    var S = st(), m = A.maps();
    var latest = S.quotes.filter(function (q) { return q.status !== 'superseded' && q.status !== 'change' && A.inScope(m.S[q.site].branch); });
    var cnt = { all: latest.length, draft: 0, sent: 0, won: 0 }; latest.forEach(function (q) { cnt[q.status]++; });
    var rows = latest.filter(function (q) { return qTab === 'all' || q.status === qTab; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var cols = [
      { key: 'code', label: '견적코드', cell: function (q) { return A.link('#/quotes/' + q.code, q.code); } },
      { key: 'site', label: '현장', cell: function (q) { return A.site(q.site); } },
      { key: 'name', label: '현장명', cls: 'ell', cell: function (q) { return esc(m.S[q.site].name); } },
      { key: 'rev', label: '차수', cell: function (q) { return RD.pad(q.rev); } },
      { key: 'monthly', label: '월 렌탈료(원)', cls: 'r', cell: function (q) { return num(RD.quoteTotals(q).monthly); } },
      { key: 'lump', label: '일시납(원)', cls: 'r', cell: function (q) { return num(RD.quoteTotals(q).lump); } },
      { key: 'status', label: '상태', cell: function (q) { return A.quoteBadge(q); } },
      { key: 'date', label: '작성일', cls: 'dim', cell: function (q) { return q.date; } }];
    A.onMount(function (root) {
      root.querySelectorAll('[data-qtab]').forEach(function (b) { b.addEventListener('click', function () { qTab = b.dataset.qtab; A.rerender(); }); });
      root.querySelector('[data-cols]').addEventListener('click', function () { A.columnsDialog('quotes', cols); });
    });
    var tabs = [['all', '전체'], ['draft', '작성 중'], ['sent', '발송'], ['won', '계약 전환']];
    return { title: '견적', html: A.head('견적', { fav: 'quotes', actions: (A.canEditSales() ? '<a class="btn" data-ui="btn-primary" href="#/quotes/new">' + ic('plus') + '새 견적</a>' : '') }) +
      '<div class="row mt24" style="justify-content:space-between"><div class="tabs" role="tablist" style="flex:1">' + tabs.map(function (t) { return '<button type="button" role="tab" data-qtab="' + t[0] + '" aria-selected="' + (qTab === t[0]) + '">' + t[1] + ' <span class="cnt">' + cnt[t[0]] + '</span></button>'; }).join('') + '</div><button type="button" class="btn plain" data-cols>' + ic('sheet') + '칸 설정</button></div>' +
      '<div class="mt16">' + A.table('quotes', cols, rows, { empty: '이 상태의 견적이 없습니다' }) + '</div>' };
  };

  function qLines(q, M, stock, withAvail) {
    var tot = RD.quoteTotals(q);
    return A.table('q-lines', [
      { label: '공간', cell: function (l) { return esc(l.space); } },
      { label: '모델', cell: function (l) { return '<span class="cell-img">' + A.thumb(l.model, M) + esc(l.model) + '</span>'; } },
      { label: '품명', cls: 'ell', cell: function (l) { return esc(M[l.model].name); } },
      { label: '규격', cls: 'dim', cell: function (l) { return esc(M[l.model].spec); } },
      { label: '수량', cls: 'r', cell: function (l) { return num(l.qty); } },
      { label: '월 단가(원)', cls: 'r', cell: function (l) { return num(l.price); } },
      { label: '월 금액(원)', cls: 'r', cell: function (l) { return num(l.price * l.qty); } },
      { label: '가용 재고', cls: 'r', hide: !withAvail, cell: function (l) { var a = stock[l.model].available; return a < l.qty ? A.badge('가용 ' + a, 'neg', 'warn') : '<span class="dim">' + a + '</span>'; } }], q.lines, { main: true, nopage: true, count: false,
      foot: function (cols) { var n = cols.length; return '<tr><td colspan="' + (n - (withAvail ? 2 : 1)) + '" class="r dim" style="font-weight:400">소계</td><td class="r">' + num(tot.gross) + '</td>' + (withAvail ? '<td></td>' : '') + '</tr><tr><td colspan="' + (n - (withAvail ? 2 : 1)) + '" class="r dim" style="font-weight:400;border-top:0">할인(DC ' + Math.round(q.dc * 100) + '%)</td><td class="r" style="border-top:0">−' + num(tot.gross - tot.monthly) + '</td>' + (withAvail ? '<td style="border-top:0"></td>' : '') + '</tr><tr><td colspan="' + (n - (withAvail ? 2 : 1)) + '" class="r" style="border-top:0">월 렌탈료</td><td class="r" style="border-top:0">' + num(tot.monthly) + '</td>' + (withAvail ? '<td style="border-top:0"></td>' : '') + '</tr>'; } });
  }
  function quoteDoc(q) {
    var m = A.maps(), s = m.S[q.site], c = m.C[s.customer], t = RD.quoteTotals(q);
    return '<div class="doc"><h3>견 적 서</h3><table><tr><th>견적코드</th><td>' + q.code + '</td><th>작성일</th><td>' + q.date + '</td></tr><tr><th>수신</th><td>' + esc(c.name) + '</td><th>현장</th><td>' + esc(s.code + ' ' + s.name) + '</td></tr><tr><th>공급자</th><td colspan="3">(주)세온오피스렌탈 · 서울 중구 · 대표전화 1588-0000</td></tr></table><table style="margin-top:16px"><tr><th>공간</th><th>모델</th><th>품명</th><th>수량</th><th>월 단가</th><th>월 금액</th></tr>' + q.lines.map(function (l) { return '<tr><td>' + esc(l.space) + '</td><td>' + l.model + '</td><td>' + esc(m.M[l.model].name) + '</td><td class="r">' + l.qty + '</td><td class="r">' + num(l.price) + '</td><td class="r">' + num(l.price * l.qty) + '</td></tr>'; }).join('') + '<tr><th colspan="5">월 렌탈료(DC ' + Math.round(q.dc * 100) + '% 적용)</th><td class="r"><b>' + num(t.monthly) + '</b></td></tr><tr><th colspan="5">일시납 합계</th><td class="r">' + num(t.lump) + '</td></tr><tr><th colspan="5">부대비용(설치비, 1회)</th><td class="r">' + num(t.extras) + '</td></tr></table><p style="margin-top:16px">렌탈 기간 ' + q.months + '개월 · 매월 ' + q.billDay + '일 청구 · 부가세 별도</p></div>';
  }
  A.quoteDoc = quoteDoc;

  P.quotes_detail = null;
  var qDetail = function (r) {
    var S = st(), m = A.maps(), q = m.Q[r.param];
    if (!q) return { title: '견적', html: A.head('견적', { back: ['#/quotes', '견적'] }) + '<p class="desc mt16">‘' + esc(r.param) + '’ 견적이 없습니다.</p>' };
    var s = m.S[q.site], c = m.C[s.customer], tot = RD.quoteTotals(q), stock = RD.stock(S);
    var revs = S.quotes.filter(function (x) { return x.site === q.site; }).sort(function (a, b) { return a.rev - b.rev; });
    var canEdit = A.canEditSales();
    var acts = '<button type="button" class="btn sec" data-q="pdf">' + ic('print') + 'PDF</button><button type="button" class="btn sec" data-q="mail">' + ic('mail') + '메일 보내기</button>' +
      (canEdit && q.status !== 'won' ? '<button type="button" class="btn sec" data-action="reserve">' + (q.reserved ? '예약 해제' : '재고 예약') + '</button><button type="button" class="btn" data-ui="btn-primary" data-q="convert">계약으로 전환</button>' : '') +
      (q.status === 'won' ? '<a class="btn" data-ui="btn-primary" href="#/contracts/' + (S.contracts.filter(function (k) { return k.site === q.site; })[0] || {}).code + '">계약 보기</a>' : '');
    var sl = q.sentLog.length ? A.table('q-sent', [{ label: '보낸 시각', cell: function (x) { return x.at; } }, { label: '받는 곳', cell: function (x) { return esc(x.to); } }, { label: '보낸 사람', cell: function (x) { return esc(A.uname(x.by)); } }, { label: '첨부', cell: function (x) { return esc(q.code) + '_견적서.pdf'; } }], q.sentLog, { main: false, nopage: true, count: false }) : '<p class="desc">아직 보내지 않았습니다.</p>';
    A.onMount(function (root) {
      root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-q],[data-action=reserve]'); if (!b) return;
        var k = b.dataset.q || 'reserve';
        if (k === 'pdf') A.doc(q.code + ' 견적서', quoteDoc(q));
        if (k === 'mail') mailDialog(q, c);
        if (k === 'reserve') reserve(q);
        if (k === 'convert') convert(q);
      });
    });
    return { title: q.code, html: A.head(q.code + ' · ' + s.name, { back: ['#/quotes', '견적'], badge: A.quoteBadge(q) + (q.reserved && q.status !== 'won' ? ' ' + A.badge('재고 예약됨', 'info') : '') }) +
      '<div class="row mt16" style="justify-content:space-between;align-items:center"><div class="meta"><span>' + ic('pin', 's16') + A.site(q.site) + '</span><span>' + ic('building', 's16') + '<b>' + esc(c.name) + '</b></span><span>' + ic('cal', 's16') + '<b>' + q.date + '</b></span><span>' + ic('users', 's16') + '<b>' + esc(A.uname(q.by)) + '</b></span></div><div class="row no-print">' + acts + '</div></div>' +
      '<div class="stats c3 mt40"><div class="stat"><hr class="hr"><div class="stat-label">월 렌탈료</div><div class="stat-value" data-ui="stat-value">' + won(tot.monthly) + '</div><div class="stat-foot">DC ' + Math.round(q.dc * 100) + '% 적용 · ' + q.months + '개월</div></div><div class="stat"><hr class="hr"><div class="stat-label">일시납 합계</div><div class="stat-value" data-ui="stat-value">' + won(tot.lump) + '</div><div class="stat-foot">월 렌탈료 × 24 × 0.9 기준</div></div><div class="stat"><hr class="hr"><div class="stat-label">차수</div><div class="stat-value" data-ui="stat-value">' + RD.pad(q.rev) + ' / ' + RD.pad(revs.length) + '</div><div class="stat-foot">같은 현장코드의 견적 차수</div></div></div>' +
      '<h2 class="h2 mt56" data-ui="section-title">공간별 품목</h2><div class="mt16">' + qLines(q, m.M, stock, q.status !== 'won') + '</div>' +
      '<h2 class="h2 mt48">조건</h2><dl class="dl mt16"><dt data-ui="dl-term">렌탈 기간</dt><dd>' + q.months + '개월</dd><dt data-ui="dl-term">청구일</dt><dd>매월 ' + q.billDay + '일</dd><dt data-ui="dl-term">할인(DC)</dt><dd>' + Math.round(q.dc * 100) + '% (월 ' + won(tot.gross - tot.monthly) + ')</dd><dt data-ui="dl-term">부대비용</dt><dd>' + q.extras.map(function (x) { return esc(x.name) + ' ' + won(x.amount); }).join(', ') + ' (1회)</dd><dt data-ui="dl-term">계약 기간 합계</dt><dd>' + won(tot.total) + ' (월 렌탈료 × ' + q.months + ' + 부대비용)</dd><dt data-ui="dl-term">고객 과세구분</dt><dd>' + esc(c.tax) + '</dd></dl>' +
      '<h2 class="h2 mt48">차수 이력</h2><div class="mt16">' + A.table('q-revs', [{ label: '견적코드', cell: function (x) { return x.code === q.code ? '<b>' + x.code + '</b>' : A.link('#/quotes/' + x.code, x.code); } }, { label: '작성일', cls: 'dim', cell: function (x) { return x.date; } }, { label: '품목 수', cls: 'r', cell: function (x) { var n = 0; x.lines.forEach(function (l) { n += l.qty; }); return n + '개'; } }, { label: '월 렌탈료(원)', cls: 'r', cell: function (x) { return num(RD.quoteTotals(x).monthly); } }, { label: '상태', cell: function (x) { return A.quoteBadge(x); } }], revs, { main: false, nopage: true, count: false }) + '</div>' +
      '<h2 class="h2 mt48">발송 이력</h2><div class="mt16">' + sl + '</div>' };
  };
  function mailDialog(q, c) {
    A.dialog('<h2 class="dt" id="dlg-t">견적 메일 보내기</h2><p class="dd">견적서 PDF가 첨부됩니다.</p><label class="mt24" style="display:block;font-weight:500">받는 사람<input class="input mt8" id="ml-to" value="purchase@' + (c.code === 'C-0007' ? 'nurisoft' : 'customer') + '.example"></label><label class="mt16" style="display:block;font-weight:500">제목<input class="input mt8" value="[세온오피스렌탈] ' + esc(q.code) + ' 견적서"></label><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>보내기</button></div>', {
      mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { q.sentLog.unshift({ at: RD.TODAY + ' ' + A.clock(), to: c.name + ' (' + d.querySelector('#ml-to').value + ')', by: A.st().session.userId }); if (q.status === 'draft') q.status = 'sent'; A.audit('견적', q.code, '메일 전송', '-', d.querySelector('#ml-to').value); A.save(); A.closeDialog(); A.toast('메일을 보냈습니다 — 발송 이력에 기록'); A.rerender(); }); }
    });
  }
  function reserve(q) {
    var S = st(), m = A.maps();
    if (q.reserved) {
      A.confirm('재고 예약을 해제할까요?', '이 견적으로 잡아 둔 계약예정 자산이 가용으로 돌아가고, 부족분 목록에서도 빠집니다.', '예약 해제', function () {
        S.assets.forEach(function (a) { if (a.status === 'planned' && a.ref === q.code) { a.status = 'avail'; a.ref = null; a.site = null; a.hist.push([RD.TODAY, '예약 해제', q.code]); } });
        S.shortages = S.shortages.filter(function (x) { return !(x.quote === q.code && x.status === 'open'); });
        q.reserved = false; A.audit('견적', q.code, '재고 예약', '예약', '해제'); A.save(); A.toast('예약을 해제했습니다'); A.rerender();
      }, true);
      return;
    }
    // 예약 순간 가용수량 재확인
    var need = {}; q.lines.forEach(function (l) { need[l.model] = (need[l.model] || 0) + l.qty; });
    var stock = RD.stock(S), short = [];
    Object.keys(need).forEach(function (k) { var a = stock[k].available; if (a < need[k]) short.push({ model: k, need: need[k], avail: a, lack: need[k] - a }); });
    function doReserve() {
      var site = m.S[q.site];
      Object.keys(need).forEach(function (k) {
        var pool = S.assets.filter(function (a) { return a.model === k && a.status === 'avail'; }).sort(function (a, b) { return (a.branch === site.branch ? 0 : 1) - (b.branch === site.branch ? 0 : 1); });
        pool.slice(0, need[k]).forEach(function (a) { a.status = 'planned'; a.ref = q.code; a.site = q.site; a.hist.push([RD.TODAY, '견적 예약', q.code]); });
      });
      short.forEach(function (x) { S.shortages.push({ id: 'SG-2612-' + RD.pad(S.shortages.length + 1, 3), model: x.model, qty: x.lack, quote: q.code, site: q.site, date: RD.TODAY, status: 'open' }); });
      q.reserved = true; A.audit('견적', q.code, '재고 예약', '없음', '예약' + (short.length ? ' · 부족 ' + short.map(function (x) { return x.model + ' ' + x.lack; }).join(', ') : '')); A.save();
      A.closeDialog(); A.toast(short.length ? '예약 완료 — 부족분은 구매 화면 부족분에 올렸습니다' : '재고 예약을 마쳤습니다'); A.rerender();
    }
    if (!short.length) { doReserve(); return; }
    var lack = short.reduce(function (s, x) { return s + x.lack; }, 0);
    A.dialog('<h2 class="dt" id="dlg-t">' + ic('warn') + ' 가용 재고가 모자랍니다</h2><p class="dd">예약하는 순간 가용수량을 다시 확인했습니다. 계속하면 가용은 0이 되고 부족분 <b data-ui="shortage-qty">' + lack + '</b>개는 구매 화면 부족분 목록에 올라갑니다.</p>' +
      '<div class="mt24">' + A.table('sg', [{ label: '모델', cell: function (x) { return '<span class="cell-img">' + A.thumb(x.model, m.M) + esc(x.model) + '</span>'; } }, { label: '요청', cls: 'r', cell: function (x) { return x.need; } }, { label: '가용', cls: 'r', cell: function (x) { return x.avail; } }, { label: '부족', cls: 'r', cell: function (x) { return A.badge('부족 ' + x.lack, 'neg', 'warn'); } }], short, { main: false, nopage: true, count: false }) + '</div>' +
      '<div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>그래도 예약 (부족분 구매로)</button></div>', { ui: 'shortage', mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', doReserve); } });
  }
  function convert(q) {
    var S = st(), m = A.maps(), s = m.S[q.site];
    var start = RD.addDays(RD.TODAY, 14);
    A.dialog('<h2 class="dt" id="dlg-t">계약으로 전환</h2><p class="dd">' + esc(q.code) + ' 견적으로 계약을 등록합니다. 같은 현장코드(' + q.site + ')로 이어집니다.</p>' +
      '<div class="mt24" style="display:grid;grid-template-columns:1fr 1fr;gap:16px"><label style="font-weight:500">계약 시작일(첫 출고)<input class="input mt8" type="date" id="cv-start" value="' + start + '" min="' + RD.addDays(RD.TODAY, 1) + '"></label><label style="font-weight:500">청구일<select class="select mt8" id="cv-day">' + [5, 10, 15, 20, 25].map(function (d) { return '<option' + (d === q.billDay ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></label><label style="font-weight:500">기간<input class="input mt8" value="' + q.months + '개월" readonly></label><label style="font-weight:500">월 렌탈료<input class="input mt8" value="' + won(RD.quoteTotals(q).monthly) + '" readonly></label></div>' +
      (q.reserved ? '' : '<div class="warnbox mt16">' + ic('info') + '<span>재고 예약 전입니다. 등록하면 출고 예정 건이 만들어지고 출고 담당이 자산을 고릅니다.</span></div>') +
      '<div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>계약 등록</button></div>', {
      mount: function (d) {
        d.querySelector('[data-ok]').addEventListener('click', function () {
          var sd = d.querySelector('#cv-start').value || start, code = 'CT-2612-' + RD.pad(S.seq.contract++, 3);
          var c = { code: code, quote: q.code, site: q.site, customer: s.customer, branch: s.branch, owner: s.owner, date: RD.TODAY, start: sd, end: RD.addDays(RD.addMonths(sd, q.months), -1), months: q.months, billDay: +d.querySelector('#cv-day').value, dc: q.dc, pay: 'rent', lines: aggregate(q.lines), sign: 'none', revisions: [], files: [] };
          S.contracts.push(c); q.status = 'won';
          var shPre = 'SH-' + sd.slice(2, 4) + sd.slice(5, 7) + '-', shN = 0; S.shipments.forEach(function (x) { if (x.code.indexOf(shPre) === 0) shN = Math.max(shN, parseInt(x.code.slice(8), 10) || 0); }); var shCode = shPre + RD.pad(shN + 1, 3);   // 출고코드 연월 = 출고일 연월
          S.shipments.push({ code: shCode, contract: code, site: q.site, branch: s.branch, date: sd, kind: 'out', rev: 1, status: 'planned', lines: c.lines.map(function (l) { return { model: l.model, qty: l.qty, scanned: [] }; }), doneAt: '', modelChanges: [] });
          S.assets.forEach(function (a) { if (a.status === 'planned' && a.ref === q.code) { a.status = 'reserved'; a.ref = shCode; a.hist.push([RD.TODAY, '예약', shCode + ' 출고 대기']); } });
          A.audit('계약', code, '상태', '-', '등록(' + q.code + ')'); A.save(); A.closeDialog(); A.toast(code + ' 계약을 등록했습니다 — 전자서명을 요청하세요'); location.hash = '#/contracts/' + code;
        });
      }
    });
  }
  function aggregate(lines) { var o = {}, out = []; lines.forEach(function (l) { if (!o[l.model]) { o[l.model] = { model: l.model, qty: 0, price: l.price }; out.push(o[l.model]); } o[l.model].qty += l.qty; }); return out; }

  // ---------- 견적 작성(엑셀식 입력표) — 다안 ----------

  // 공통 입력 상태와 계산
  A.newQuoteState = function () {
    return { customer: 'C-0004', siteName: '브릿지랩 성수 2호점', addr: '서울 성동구 연무장길 45 3층', months: 24, billDay: 10, dc: 0.03, rows: [
      { space: '업무공간', model: 'DK-1400', qty: 12 }, { space: '업무공간', model: 'CH-MSH-02', qty: 12 }, { space: '업무공간', model: 'PT-1200', qty: 8 },
      { space: '회의실', model: 'TB-1800', qty: 1 }, { space: '회의실', model: 'CH-MSH-02', qty: 6 }, { space: '공용', model: 'MF-A3C-25', qty: 1 }] };
  };
  A.calcRows = function (qs, M) {
    var date = RD.TODAY, gross = 0, lump = 0, fee = 0, errs = 0;
    var rows = qs.rows.map(function (row) {
      var md = M[row.model], price = md ? RD.tablePrice(md, RD.tableFor(date).k) : 0, err = '';
      if (!md) err = '모델코드를 확인하세요';
      else if (!(row.qty > 0)) err = '수량을 넣으세요';
      else if (row.qty % md.pack) err = md.cat[2] + '는 ' + md.pack + '개 단위입니다';
      if (err) errs++;
      var amt = price * (row.qty || 0), lp = md ? RD.r1000(price * 24 * 0.9) : 0;
      if (!err) { gross += amt; lump += lp * row.qty; fee += RD.INSTALL_FEE[md.cat[0]] * row.qty; }
      return { row: row, md: md, price: price, amt: amt, net: Math.round(amt * (1 - qs.dc)), lump: lp, err: err };
    });
    var monthly = Math.round(gross * (1 - qs.dc));
    return { rows: rows, gross: gross, monthly: monthly, lump: Math.round(lump * (1 - qs.dc)), fee: fee, total: monthly * qs.months + fee, errs: errs };
  };
  A.parsePaste = function (text, defSpace) {
    var out = [];
    text.split(/\r?\n/).forEach(function (ln) { var p = ln.split(/\t|,/).map(function (x) { return x.trim(); }).filter(Boolean); if (!p.length) return; if (p.length >= 3) out.push({ space: p[0], model: p[1].toUpperCase(), qty: parseInt(p[2], 10) || 0 }); else if (p.length === 2) out.push({ space: defSpace || '업무공간', model: p[0].toUpperCase(), qty: parseInt(p[1], 10) || 0 }); });
    return out;
  };
  A.saveNewQuote = function (qs, send) {
    var S = st(), M = RD.mapBy(S.models, 'code'), calc = A.calcRows(qs, M);
    if (calc.errs) { A.toast('빨간 줄의 입력을 먼저 고치세요', 'err'); return; }
    var c = RD.mapBy(S.customers, 'code')[qs.customer];
    var n = S.seq.quoteSite++, code = 'ST-2612-' + RD.pad(n, 3);
    S.sites.push({ code: code, name: qs.siteName || c.name + ' 새 현장', addr: qs.addr || c.addr, customer: c.code, branch: c.branch, owner: c.owner, memo: '' });
    var q = { code: 'QT-2612-' + RD.pad(n, 3) + '-01', site: code, rev: 1, date: RD.TODAY, status: send ? 'sent' : 'draft', months: qs.months, billDay: qs.billDay, dc: qs.dc, pay: 'rent', lines: calc.rows.map(function (x) { return { space: x.row.space, model: x.row.model, qty: x.row.qty, price: x.price }; }), extras: calc.fee ? [{ name: '설치비', amount: calc.fee }] : [], sentLog: send ? [{ at: RD.TODAY + ' ' + A.clock(), to: c.name, by: S.session.userId }] : [], reserved: false, by: S.session.userId, memo: '' };
    S.quotes.push(q); A.audit('견적', q.code, '상태', '-', send ? '발송' : '작성 중'); A.save();
    A.toast('현장코드 ' + code + ' · 견적코드 ' + q.code + ' 를 만들었습니다'); location.hash = '#/quotes/' + q.code;
  };

  // ---------- 계약 ----------
  function stepText(c) {
    var S = st(), sh = S.shipments.filter(function (s) { return s.contract === c.code; }), done = sh.some(function (s) { return s.status === 'done'; });
    var dsp = sh.length && S.dispatches.some(function (d) { return sh.some(function (s) { return s.code === d.shipment && d.result && d.result.state === 'installed'; }); });
    var billed = S.billing.some(function (b) { return b.contract === c.code; });
    var st4 = [['계약', true], ['출고', done], ['설치', dsp], ['청구', billed]];
    return '<span class="steps">' + st4.map(function (x) { return x[1] ? '<b>' + ic('ok', 's16') + x[0] + '</b>' : '<span>' + x[0] + '</span>'; }).join('<span class="sep">›</span>') + '</span>';
  }
  P.contracts = function () {
    var S = st(), m = A.maps();
    var rows = S.contracts.filter(function (c) { return A.inScope(c.branch); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var checks = [];
    rows.forEach(function (c) {
      c.revisions.forEach(function (r) { if (r.status === 'pending') checks.push({ c: c, t: '변경내역서 차수 ' + RD.pad(r.rev) + ' 내부확인 대기', d: '확인 전에는 출고 지시가 막혀 있습니다 · ' + r.reason }); });
      if (c.sign !== 'signed') checks.push({ c: c, t: '전자서명 ' + (c.sign === 'requested' ? '요청 중' : '요청 전'), d: '서명 완료 후 청구 회차가 만들어집니다' });
      S.shipments.forEach(function (s) { if (s.contract === c.code && s.status === 'planned' && !S.dispatches.some(function (d) { return d.shipment === s.code; })) checks.push({ c: c, t: s.code + ' 배차 미등록', d: '출고일 ' + s.date + ' — 하루 전까지 배차해야 출고를 마칠 수 있습니다' }); });
      var od = S.billing.filter(function (b) { return b.contract === c.code && RD.billingOf(S, b).unpaid > 0 && RD.diffDays(RD.TODAY, b.date) > 90; });
      if (od.length) checks.push({ c: c, t: '미수 90일 초과 ' + od.length + '건', d: '청구일 변경·중도해지 정산을 검토하세요' });
      if (c.pay === 'rent' && RD.diffDays(c.end, RD.TODAY) <= 300 && RD.diffDays(c.end, RD.TODAY) > 0 && c.months <= 12) checks.push({ c: c, t: '만료 ' + c.end + ' · 연장 문의', d: '연장 회수 지시(RT-2612-005)로 6개월 연장 견적 발송됨' });
    });
    var cols = [
      { key: 'code', label: '계약코드', cell: function (c) { return A.link('#/contracts/' + c.code, c.code); } },
      { key: 'site', label: '현장', cell: function (c) { return A.site(c.site); } },
      { key: 'cust', label: '고객', cls: 'ell', cell: function (c) { return esc(m.C[c.customer].name); } },
      { key: 'term', label: '기간', cls: 'dim', cell: function (c) { return c.pay === 'lump' ? '일시납 판매' : c.start + ' ~ ' + c.end; } },
      { key: 'monthly', label: '월 렌탈료(원)', cls: 'r', cell: function (c) { return c.pay === 'lump' ? '-' : num(RD.contractMonthly(c)); } },
      { key: 'step', label: '진행 단계', cell: stepText },
      { key: 'branch', label: '지점', cell: function (c) { return esc(A.bshort(c.branch)); } },
      { key: 'owner', label: '담당', cell: function (c) { return esc(A.uname(c.owner)); } }];
    A.onMount(function (root) { root.querySelector('[data-cols]').addEventListener('click', function () { A.columnsDialog('contracts', cols); }); });
    return { title: '계약', html: A.head('계약', { fav: 'contracts', actions: '<a class="btn" data-ui="btn-primary" href="#/quotes?from=contract">' + ic('plus') + '견적에서 계약</a>' }) +
      '<div class="sec-head mt32"><h2 class="h2" data-ui="section-title">확인 필요 <span class="muted" style="font-weight:500">' + checks.length + '건</span></h2></div>' +
      '<dl class="dl mt16">' + checks.map(function (x) { return '<dt data-ui="dl-term"><span style="color:var(--text);font-weight:500">' + esc(x.t) + '</span><br><span style="font-size:12px">' + esc(x.c.code + ' · ' + m.S[x.c.site].name) + '</span></dt><dd class="row" style="justify-content:space-between;flex-wrap:nowrap"><span class="muted">' + esc(x.d) + '</span><a class="btn sec" href="#/contracts/' + x.c.code + '">확인</a></dd>'; }).join('') + '</dl>' +
      '<div class="sec-head mt48"><h2 class="h2" data-ui="section-title">계약 목록</h2><button type="button" class="btn plain" data-cols>' + ic('sheet') + '칸 설정</button></div><div class="mt16">' + A.table('contracts', cols, rows) + '</div>' };
  };

  function contractDoc(c) {
    var m = A.maps(), s = m.S[c.site], cu = m.C[c.customer];
    return '<div class="doc"><h3>렌 탈 계 약 서</h3><table><tr><th>계약코드</th><td>' + c.code + '</td><th>계약일</th><td>' + c.date + '</td></tr><tr><th>임차인</th><td>' + esc(cu.name) + ' (' + cu.bizNo + ')</td><th>현장</th><td>' + esc(s.code + ' ' + s.name) + '</td></tr><tr><th>기간</th><td>' + c.start + ' ~ ' + c.end + '</td><th>청구일</th><td>매월 ' + c.billDay + '일</td></tr></table><table style="margin-top:16px"><tr><th>모델</th><th>품명</th><th>수량</th><th>월 단가</th><th>월 금액</th></tr>' + c.lines.map(function (l) { return '<tr><td>' + l.model + '</td><td>' + esc(m.M[l.model].name) + '</td><td class="r">' + l.qty + '</td><td class="r">' + num(l.price) + '</td><td class="r">' + num(l.price * l.qty) + '</td></tr>'; }).join('') + '<tr><th colspan="4">월 렌탈료(DC ' + Math.round(c.dc * 100) + '%)</th><td class="r"><b>' + num(RD.contractMonthly(c)) + '</b></td></tr></table><p style="margin-top:24px">제7조(중도해지) 잔여 기간 렌탈료의 30%를 정산한다.</p><p style="margin-top:40px">임대인 (주)세온오피스렌탈 (서명)　　　　임차인 ' + esc(cu.name) + ' ' + (c.sign === 'signed' ? '(전자서명 완료 ' + (c.signAt || RD.TODAY) + ')' : '(서명 전)') + '</p></div>';
  }
  P.contracts_detail = function (r) {
    var S = st(), m = A.maps(), c = m.K[r.param];
    if (!c) return { title: '계약', html: A.head('계약', { back: ['#/contracts', '계약'] }) + '<p class="desc mt16">‘' + esc(r.param) + '’ 계약이 없습니다.</p>' };
    var s = m.S[c.site], cu = m.C[c.customer], cost = A.canCost();
    var bills = S.billing.filter(function (b) { return b.contract === c.code; });
    var rounds = bills.filter(function (b) { return b.kind === 'rent'; }).length;
    var unpaid = 0; bills.forEach(function (b) { if (b.date <= RD.TODAY) unpaid += RD.billingOf(S, b).unpaid; });
    var pend = c.revisions.filter(function (x) { return x.status === 'pending'; })[0];
    var shipped = {}; S.shipments.forEach(function (sh) { if (sh.contract === c.code) sh.lines.forEach(function (l) { shipped[l.model] = shipped[l.model] || { done: 0, plan: 0 }; shipped[l.model][sh.status === 'done' ? 'done' : 'plan'] += l.qty; }); });
    var signBadge = c.sign === 'signed' ? A.badge('서명 완료', 'pos', 'ok') : c.sign === 'requested' ? A.badge('서명 요청 중', 'info') : A.badge('서명 전', 'warn');
    var monthly = RD.contractMonthly(c);
    var lineCols = [
      { label: '모델', cell: function (l) { return '<span class="cell-img">' + A.thumb(l.model, m.M) + esc(l.model) + '</span>'; } },
      { label: '품명', cls: 'ell', cell: function (l) { return esc(m.M[l.model].name); } },
      { label: '수량', cls: 'r', cell: function (l) { return l.qty; } },
      { label: '월 단가(원)', cls: 'r', cell: function (l) { return num(l.price); } },
      { label: '월 금액(원)', cls: 'r', cell: function (l) { return num(l.price * l.qty); } },
      { label: '출고 완료 / 예정', cls: 'r', cell: function (l) { var x = shipped[l.model] || { done: 0, plan: 0 }; return x.done + ' / ' + x.plan; } },
      { label: '월 감가(원)', cls: 'r', hide: !cost, cell: function (l) { return num(Math.round(m.M[l.model].cost / 36 * l.qty)); } },
      { label: '월 이익(원)', cls: 'r', hide: !cost, cell: function (l) { return num(Math.round(l.price * l.qty * (1 - c.dc) - m.M[l.model].cost / 36 * l.qty)); } }];
    var hist = c.revisions.map(function (x) { return { at: x.date, t: '변경내역서 차수 ' + RD.pad(x.rev) + ' — ' + x.reason, s: x.status === 'pending' ? A.badge('내부확인 대기', 'warn') : A.badge('확인 완료', 'pos', 'ok'), by: x.by }; })
      .concat(S.audit.filter(function (a) { return a.target === c.code; }).map(function (a) { return { at: a.at, t: a.field + ': ' + a.from + ' → ' + a.to, s: '', by: a.by }; }));
    A.onMount(function (root) {
      root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-c]'); if (!b) return;
        var k = b.dataset.c;
        if (k === 'pdf') A.doc(c.code + ' 계약서', contractDoc(c));
        if (k === 'sign') { c.sign = 'requested'; A.audit('계약', c.code, '전자서명', '서명 전', '서명 요청'); A.save(); A.toast('전자서명 요청을 보냈습니다 — 고객 서명 대기'); A.rerender(); setTimeout(function () { c.sign = 'signed'; c.signAt = RD.TODAY; c.files.push({ name: c.code + '_계약서_서명본.pdf', at: RD.TODAY }); A.audit('계약', c.code, '전자서명', '서명 요청', '서명 완료'); A.save(); if (location.hash.indexOf(c.code) >= 0) { A.rerender(); A.toast('고객이 서명했습니다 — 서명본을 첨부했습니다'); } }, 1600); }
        if (k === 'rev') revDialog(c);
        if (k === 'ship') { if (pend) { root.querySelector('[data-ui=block-reason]').hidden = false; return; } shipDialog(c, shipped); }
        if (k === 'billday') billDayDialog(c);
        if (k === 'extend') { location.hash = '#/returns/new?contract=' + c.code + '&kind=extend'; }
        if (k === 'cancel') cancelDialog(c, monthly);
        if (k === 'attach') { c.files.push({ name: c.code + '_설치도면_' + RD.pad(c.files.length + 1) + '.pdf', at: RD.TODAY }); A.save(); A.toast('파일을 첨부했습니다'); A.rerender(); }
      });
    });
    var topLine = c.lines.slice().sort(function (a, b) { return b.price * b.qty - a.price * a.qty; })[0], topM = A.maps().M[topLine.model];
    return { title: c.code, html: '<a class="back" href="#/contracts">' + ic('chevL', 's16') + '계약</a><div class="dhead mt8"><img class="dthumb" data-ui="thumb" src="assets/img/' + topM.img + '.webp" alt="' + esc(topM.name) + ' (주요 품목)"><div class="grow" style="min-width:0">' + A.head(s.name, { badge: signBadge }) +
      '<div class="row mt8" style="justify-content:space-between"><div class="meta"><span>' + ic('clip', 's16') + '<b>' + c.code + '</b></span><span>' + ic('pin', 's16') + A.site(c.site) + '</span><span>' + ic('building', 's16') + '<b>' + esc(cu.name) + '</b></span><span>' + ic('cal', 's16') + '<b>' + (c.pay === 'lump' ? '일시납 ' + c.start : c.start + ' ~ ' + c.end) + '</b></span></div>' +
      '<div class="row no-print"><button type="button" class="btn sec" data-c="pdf">' + ic('print') + '계약서 PDF</button>' + (c.sign !== 'signed' ? '<button type="button" class="btn sec" data-c="sign"' + (c.sign === 'requested' ? ' disabled' : '') + '>' + ic('pen') + '전자서명 요청</button>' : '') + '<button type="button" class="btn sec" data-c="rev">변경내역서</button><button type="button" class="btn" data-ui="btn-primary" data-c="ship"' + (pend ? ' aria-disabled="true"' : '') + '>출고 지시</button></div></div></div></div>' +
      '<div class="warnbox mt16" data-ui="block-reason"' + (pend ? '' : ' hidden') + '>' + ic('warn') + '<span>변경내역서 차수 ' + (pend ? RD.pad(pend.rev) : '') + '이 내부확인 전이라 출고 지시를 할 수 없습니다. <button type="button" class="lk" data-c="rev">변경내역서 확인</button></span></div>' +
      '<div class="stats c3 mt32"><div class="stat"><hr class="hr"><div class="stat-label">' + (c.pay === 'lump' ? '일시납 금액' : '월 렌탈료') + '</div><div class="stat-value" data-ui="stat-value">' + won(c.pay === 'lump' ? bills[0].amount : monthly) + '</div><div class="stat-foot">' + (c.dc ? 'DC ' + Math.round(c.dc * 100) + '% 적용' : '할인 없음') + (pend ? ' · 차수 ' + RD.pad(pend.rev) + ' 확인 시 ' + won(Math.round(pend.lines.reduce(function (sum, l) { return sum + l.price * l.qty; }, 0) * (1 - c.dc))) : '') + '</div></div>' +
      '<div class="stat"><hr class="hr"><div class="stat-label">잔여 회차</div><div class="stat-value" data-ui="stat-value">' + (c.pay === 'lump' ? '-' : (c.split === 'floor3' ? c.months - 1 : c.months - rounds) + '회') + '</div><div class="stat-foot">' + (c.pay === 'lump' ? '판매 계약' : c.split === 'floor3' ? '층별 3차 출고분 첫 달 청구 ' + rounds + '건' : '전체 ' + c.months + '회 중 ' + rounds + '회 청구') + '</div></div>' +
      '<div class="stat"><hr class="hr"><div class="stat-label">미수금</div><div class="stat-value" data-ui="stat-value">' + won(unpaid) + '</div><div class="stat-foot">' + (rounds || c.pay === 'lump' ? '확정 청구 − 수납' : '첫 청구 전 · ' + RD.addMonths(c.start.slice(0, 7) + '-' + RD.pad(c.billDay), 1) + ' 청구 예정') + '</div></div></div>' +
      '<h2 class="h2 mt56" data-ui="section-title">품목</h2><div class="mt16">' + A.table('c-lines', lineCols, c.lines, { nopage: true, count: false }) + '</div>' +
      '<h2 class="h2 mt48">청구 회차</h2><div class="mt16">' + A.table('c-bills', [
        { label: '청구 번호', cell: function (b) { return esc(b.code); } }, { label: '회차', cell: function (b) { return b.kind === 'rent' ? (b.note && /차 출고분/.test(b.note) ? b.round + '차 출고분' : b.round + '회차') : b.kind === 'lump' ? '일시납' : '변상금'; } }, { label: '청구일', cls: 'dim', cell: function (b) { return b.date; } },
        { label: '청구액(원)', cls: 'r', cell: function (b) { return num(b.amount); } }, { label: '수납액(원)', cls: 'r', cell: function (b) { return num(RD.billingOf(S, b).paid); } }, { label: '상태', cell: function (b) { return A.billBadge(b); } }], bills.slice().reverse(), { main: false, per: 6, empty: '아직 청구 회차가 없습니다 — 설치 다음 달 ' + c.billDay + '일에 1회차가 생깁니다' }) + '</div>' +
      '<h2 class="h2 mt48">변경 이력</h2><div class="mt16">' + A.table('c-hist', [{ label: '시각', cls: 'dim', cell: function (x) { return x.at; } }, { label: '내용', cls: 'wrap', cell: function (x) { return esc(x.t) + ' ' + x.s; } }, { label: '처리자', cell: function (x) { return esc(A.uname(x.by)); } }], hist, { main: false, nopage: true, count: false, empty: '변경 이력이 없습니다' }) + '</div>' +
      '<h2 class="h2 mt48">계약 관리</h2><dl class="dl mt16"><dt data-ui="dl-term">첨부 파일</dt><dd class="row" style="justify-content:space-between"><span>' + (c.files.map(function (f) { return esc(f.name); }).join(', ') || '없음') + '</span><button type="button" class="btn sec" data-c="attach">' + ic('clipattach') + '파일 첨부</button></dd>' +
      '<dt data-ui="dl-term">청구일</dt><dd class="row" style="justify-content:space-between"><span>매월 ' + c.billDay + '일</span><button type="button" class="btn sec" data-c="billday">청구일 변경</button></dd>' +
      (c.pay === 'rent' ? '<dt data-ui="dl-term">연장 계약</dt><dd class="row" style="justify-content:space-between"><span>만료일 ' + c.end + '</span><button type="button" class="btn sec" data-c="extend">연장 지시</button></dd><dt data-ui="dl-term">중도해지 정산</dt><dd class="row" style="justify-content:space-between"><span>잔여 렌탈료의 30%</span><button type="button" class="btn sec" data-c="cancel">정산 계산</button></dd>' : '') + '</dl>' };
  };
  function revDialog(c) {
    var S = st(), m = A.maps(), pend = c.revisions.filter(function (x) { return x.status === 'pending'; })[0];
    if (pend) {
      var base = {}; c.lines.forEach(function (l) { base[l.model] = l; });
      var rows = pend.lines.map(function (l) { var b = base[l.model] || { qty: 0, price: l.price }; return { model: l.model, q1: b.qty, q2: l.qty, price: l.price, diff: (l.qty - b.qty) * l.price }; });
      var sum = rows.reduce(function (a, x) { return a + x.diff; }, 0);
      A.dialog('<h2 class="dt" id="dlg-t">변경내역서 · 차수 ' + RD.pad(pend.rev - 1) + ' ↔ ' + RD.pad(pend.rev) + '</h2><p class="dd">' + esc(c.code) + ' · 견적 ' + esc(pend.quote) + ' · 사유: ' + esc(pend.reason) + '</p>' +
        '<div class="mt24">' + A.table('rv', [{ label: '모델', cell: function (x) { return esc(x.model); } }, { label: '차수 ' + RD.pad(pend.rev - 1), cls: 'r', cell: function (x) { return x.q1; } }, { label: '차수 ' + RD.pad(pend.rev), cls: 'r', cell: function (x) { return x.q2; } }, { label: '차이', cls: 'r', cell: function (x) { return x.q2 === x.q1 ? '<span class="dim">0</span>' : A.badge((x.q2 > x.q1 ? '+' : '') + (x.q2 - x.q1), x.q2 > x.q1 ? 'info' : 'neg'); } }, { label: '월 단가(원)', cls: 'r', cell: function (x) { return num(x.price); } }, { label: '월 차액(원)', cls: 'r', cell: function (x) { return (x.diff > 0 ? '+' : '') + num(x.diff); } }], rows, { main: false, nopage: true, count: false, foot: function () { return '<tr><td colspan="5" class="r">월 차액 합계(DC ' + Math.round(c.dc * 100) + '% 적용)</td><td class="r">+' + num(Math.round(sum * (1 - c.dc))) + '</td></tr>'; } }) + '</div>' +
        '<dl class="dl narrow mt16"><dt>반영 시작 회차</dt><dd>' + pend.fromRound + '회차부터 (남은 회차에 반영)</dd><dt>추가 출고</dt><dd>SH-2701-001 · 2027-01-06 (내부확인 후 예약·출고 가능)</dd></dl>' +
        '<div class="da"><button type="button" class="btn sec" data-close>닫기</button><button type="button" class="btn" data-ok>내부확인</button></div>', {
        size: 'lg', mount: function (d) {
          d.querySelector('[data-ok]').addEventListener('click', function () {
            pend.status = 'confirmed'; pend.confirmedBy = S.session.userId;
            c.lines = pend.lines.map(function (l) { return { model: l.model, qty: l.qty, price: l.price }; });
            var q = m.Q[pend.quote]; if (q) q.status = 'won'; var q1 = m.Q[c.quote]; if (q1 && q && q1 !== q) q1.status = 'superseded'; c.quote = pend.quote;
            S.shipments.forEach(function (sh) { if (sh.contract === c.code && sh.status === 'planned') sh.lines.forEach(function (l) { S.assets.filter(function (a) { return a.model === l.model && a.status === 'avail' && a.branch === c.branch; }).slice(0, l.qty).forEach(function (a) { a.status = 'reserved'; a.ref = sh.code; a.site = c.site; a.hist.push([RD.TODAY, '예약', sh.code + ' 출고 대기']); }); }); });
            A.audit('계약', c.code, '변경내역서 차수 ' + RD.pad(pend.rev), '내부확인 대기', '확인 완료'); A.save(); A.closeDialog(); A.toast('내부확인 완료 — 출고 지시가 열렸습니다'); A.rerender();
          });
        }
      });
      return;
    }
    // 새 변경내역서 작성
    var lines = c.lines.map(function (l) { return { model: l.model, qty: l.qty, price: l.price }; });
    A.dialog('<h2 class="dt" id="dlg-t">변경내역서 작성</h2><p class="dd">수량을 바꾸면 같은 견적코드에 차수가 올라가고, 내부확인 전까지 출고가 막힙니다.</p><div class="mt24"><table class="tbl"><thead><tr><th>모델</th><th class="r">현재</th><th class="r">변경</th></tr></thead><tbody>' + lines.map(function (l, i) { return '<tr><td>' + esc(l.model) + '</td><td class="r">' + l.qty + '</td><td class="r"><input class="input num" style="width:110px;margin-left:auto;text-align:right" type="number" min="0" step="' + m.M[l.model].pack + '" value="' + l.qty + '" data-i="' + i + '" aria-label="' + esc(l.model) + ' 변경 수량"></td></tr>'; }).join('') + '</tbody></table></div><label class="mt16" style="display:block;font-weight:500">사유<input class="input mt8" id="rv-why" value="고객 요청 수량 변경"></label><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>저장</button></div>', {
      size: 'lg', mount: function (d) {
        d.querySelector('[data-ok]').addEventListener('click', function () {
          d.querySelectorAll('[data-i]').forEach(function (inp) { lines[+inp.dataset.i].qty = Math.max(0, parseInt(inp.value, 10) || 0); });
          var bad = lines.filter(function (l) { return l.qty % m.M[l.model].pack; })[0];
          if (bad) { A.toast(bad.model + ' 수량은 ' + m.M[bad.model].pack + '개 단위입니다', 'err'); return; }
          var revs = S.quotes.filter(function (q) { return q.site === c.site; }), nr = revs.length + 1, qcode = 'QT-' + c.site.slice(3) + '-' + RD.pad(nr);
          var q0 = m.Q[c.quote];
          S.quotes.push({ code: qcode, site: c.site, rev: nr, date: RD.TODAY, status: 'change', months: c.months, billDay: c.billDay, dc: c.dc, pay: c.pay, lines: lines.map(function (l) { return { space: (q0 && (q0.lines.filter(function (x) { return x.model === l.model; })[0] || {}).space) || '업무공간', model: l.model, qty: l.qty, price: l.price }; }), extras: [], sentLog: [], reserved: false, by: S.session.userId, memo: '' });
          var rounds = S.billing.filter(function (b) { return b.contract === c.code && b.kind === 'rent'; }).length;
          c.revisions.push({ rev: nr, quote: qcode, date: RD.TODAY, status: 'pending', fromRound: rounds + 1, lines: lines, by: S.session.userId, reason: d.querySelector('#rv-why').value });
          A.audit('계약', c.code, '변경내역서', '-', '차수 ' + RD.pad(nr) + ' 작성'); A.save(); A.closeDialog(); A.toast('변경내역서 차수 ' + RD.pad(nr) + '을 저장했습니다 — 내부확인 대기'); A.rerender();
        });
      }
    });
  }
  function shipDialog(c, shipped) {
    var S = st(), rem = c.lines.map(function (l) { var x = shipped[l.model] || { done: 0, plan: 0 }; return { model: l.model, qty: l.qty - x.done - x.plan }; }).filter(function (l) { return l.qty > 0; });
    if (!rem.length) {
      var next = S.shipments.filter(function (s) { return s.contract === c.code && s.status === 'planned'; })[0];
      A.dialog('<h2 class="dt" id="dlg-t">출고 지시</h2><p class="dd">남은 출고 수량이 없습니다. ' + (next ? '예정된 출고 ' + next.code + '(' + next.date + ')를 확인하세요.' : '모든 품목이 출고됐습니다.') + '</p><div class="da"><button type="button" class="btn sec" data-close>닫기</button>' + (next ? '<a class="btn" href="#/shipments/' + next.code + '" data-close>출고 건 보기</a>' : '') + '</div>');
      return;
    }
    A.dialog('<h2 class="dt" id="dlg-t">출고 지시</h2><p class="dd">남은 수량으로 출고 예정 건을 만듭니다.</p><div class="mt16">' + A.table('rem', [{ label: '모델', cell: function (x) { return esc(x.model); } }, { label: '남은 수량', cls: 'r', cell: function (x) { return x.qty; } }], rem, { main: false, nopage: true, count: false }) + '</div><label class="mt16" style="display:block;font-weight:500">출고일<input class="input mt8" type="date" id="sd" value="' + RD.addDays(RD.TODAY, 3) + '"></label><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>출고 지시</button></div>', {
      mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { var dt = d.querySelector('#sd').value, code = 'SH-' + dt.slice(2, 4) + dt.slice(5, 7) + '-' + RD.pad(60 + S.shipments.length, 3); S.shipments.push({ code: code, contract: c.code, site: c.site, branch: c.branch, date: dt, kind: 'out', rev: c.revisions.length + 1, status: 'planned', lines: rem.map(function (l) { return { model: l.model, qty: l.qty, scanned: [] }; }), doneAt: '', modelChanges: [] }); A.audit('출고', code, '상태', '-', '출고 지시'); A.save(); A.closeDialog(); location.hash = '#/shipments/' + code; A.toast(code + ' 출고 지시를 만들었습니다 — 배차를 등록하세요'); }); }
    });
  }
  function billDayDialog(c) {
    A.dialog('<h2 class="dt" id="dlg-t">청구일 변경</h2><p class="dd">다음 회차부터 바뀐 날짜로 청구합니다.</p><label class="mt24" style="display:block;font-weight:500">새 청구일<select class="select mt8" id="bd">' + [5, 10, 15, 20, 25].map(function (d) { return '<option' + (d === c.billDay ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></label><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>저장</button></div>', { mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { var nv = +d.querySelector('#bd').value; A.audit('계약', c.code, '청구일', c.billDay + '일', nv + '일'); c.billDay = nv; A.save(); A.closeDialog(); A.toast('청구일을 매월 ' + nv + '일로 바꿨습니다'); A.rerender(); }); } });
  }
  function cancelDialog(c, monthly) {
    var S = st(), rounds = S.billing.filter(function (b) { return b.contract === c.code && b.kind === 'rent'; }).length, left = c.months - rounds, fee = Math.round(monthly * left * 0.3);
    A.dialog('<h2 class="dt" id="dlg-t">중도해지 정산</h2><dl class="dl narrow mt24"><dt>월 렌탈료</dt><dd>' + won(monthly) + '</dd><dt>잔여 회차</dt><dd>' + left + '회</dd><dt>위약금(30%)</dt><dd><b>' + won(fee) + '</b></dd><dt>회수</dt><dd>전량 회수 지시가 함께 만들어집니다</dd></dl><div class="da"><button type="button" class="btn sec" data-close>닫기</button><button type="button" class="btn sec" data-ok>정산서 인쇄</button></div>', { mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { A.doc(c.code + ' 중도해지 정산서', '<div class="doc"><h3>중도해지 정산서</h3><p>' + esc(c.code) + ' · 잔여 ' + left + '회 × ' + num(monthly) + '원 × 30% = <b>' + num(fee) + '원</b></p></div>'); }); } });
  }

  // ---------- 출고 ----------
  P.shipments = function () {
    var S = st(), m = A.maps();
    var list = S.shipments.filter(function (s) { return A.inScope(s.branch); });
    var groups = [['오늘 ' + RD.md(RD.TODAY), function (s) { return s.date === RD.TODAY; }], ['내일 ' + RD.md(tomorrow()), function (s) { return s.date === tomorrow(); }], ['이후 예정', function (s) { return s.date > tomorrow(); }], ['지난 출고 (최근 30일)', function (s) { return s.date < RD.TODAY && s.date >= RD.addDays(RD.TODAY, -30); }]];
    function row(s) {
      var dsp = S.dispatches.filter(function (d) { return d.shipment === s.code; })[0], qty = 0, sc = 0;
      s.lines.forEach(function (l) { qty += l.qty; sc += s.status === 'done' ? l.qty : l.scanned.length; });
      var first = s.lines[0];
      var pend = m.K[s.contract].revisions.some(function (r) { return r.status === 'pending'; }) && s.rev > 1;
      return '<li><img class="thumb" data-ui="thumb" src="assets/img/' + m.M[first.model].img + '.webp" alt="" style="width:96px;height:64px"><div class="grow"><div class="t"><a href="#/shipments/' + s.code + '">' + s.code + ' · ' + esc(m.S[s.site].name) + '</a></div><div class="m">' + A.site(s.site) + ' · ' + esc(m.C[m.S[s.site].customer].name) + ' · ' + s.date + (s.kind === 'swap' ? ' · 교체 출고' : '') + (s.rev > 1 ? ' · 차수 ' + RD.pad(s.rev) : '') + '</div><div class="m2">' + s.lines.map(function (l) { return esc(l.model) + ' ×' + l.qty; }).join(', ') + ' · ' + (s.status === 'done' ? '자산 ' + qty + '개 출고' : '선택 ' + sc + '/' + qty) + '</div></div>' +
        '<div class="end">' + (pend ? A.badge('내부확인 대기', 'warn') : dsp ? A.badge('배차 ' + A.uname(dsp.driver) + ' ' + dsp.time, 'pos', 'truck') : A.badge('배차 미등록', 'neg', 'warn')) + A.shipBadge(s) + (s.status === 'planned' ? '<a class="btn sec" href="#/shipments/' + s.code + '">출고 처리</a>' : '<a class="btn plain" href="#/shipments/' + s.code + '">보기</a>') + '</div></li>';
    }
    var html = groups.map(function (g) { var rows = list.filter(g[1]).sort(function (a, b) { return a.date < b.date ? -1 : 1; }); return rows.length ? '<div class="datehead">' + esc(g[0]) + ' · ' + rows.length + '건</div><ul class="ilist">' + rows.map(row).join('') + '</ul>' : ''; }).join('');
    return { title: '출고', html: A.head('출고', { fav: 'shipments', actions: '<a class="btn" data-ui="btn-primary" href="#/contracts">' + ic('plus') + '계약에서 출고 지시</a>' }) + '<p class="desc mt8">출고일 하루 전까지 배차를 등록해야 출고를 마칠 수 있습니다. 자산은 현장 앱 스캔 또는 엑셀 붙여넣기로 고릅니다.</p>' + html };
  };
  function shipDoc(s) {
    var m = A.maps(); return '<div class="doc"><h3>출 고 확 인 서</h3><table><tr><th>출고번호</th><td>' + s.code + '</td><th>출고일</th><td>' + s.date + '</td></tr><tr><th>현장</th><td colspan="3">' + esc(s.site + ' ' + m.S[s.site].name + ' · ' + m.S[s.site].addr) + '</td></tr></table><table style="margin-top:16px"><tr><th>모델</th><th>품명</th><th>수량</th><th>자산코드</th></tr>' + s.lines.map(function (l) { return '<tr><td>' + l.model + '</td><td>' + esc(m.M[l.model].name) + '</td><td class="r">' + l.qty + '</td><td>' + (l.scanned.slice(0, 4).join(', ') + (l.scanned.length > 4 ? ' 외 ' + (l.scanned.length - 4) + '개' : '')) + '</td></tr>'; }).join('') + '</table><p style="margin-top:40px">인수자 ______________ (서명)　　　배송기사 ______________</p></div>';
  }
  P.shipments_detail = function (r) {
    var S = st(), m = A.maps(), s = m.SH[r.param];
    if (!s) return { title: '출고', html: A.head('출고', { back: ['#/shipments', '출고'] }) + '<p class="desc mt16">‘' + esc(r.param) + '’ 출고 건이 없습니다.</p>' };
    var c = m.K[s.contract], dsp = S.dispatches.filter(function (d) { return d.shipment === s.code; })[0];
    var pend = c.revisions.some(function (x) { return x.status === 'pending'; }) && s.rev > 1;
    var qty = 0, sc = 0; s.lines.forEach(function (l) { qty += l.qty; sc += l.scanned.length; });
    var q = m.Q[c.quote];
    var cmp = s.lines.map(function (l) { var qq = 0; if (q) q.lines.forEach(function (x) { if (x.model === l.model) qq += x.qty; }); var shippedAll = 0; S.shipments.forEach(function (x) { if (x.contract === c.code) x.lines.forEach(function (y) { if (y.model === l.model) shippedAll += y.qty; }); }); return { model: l.model, quote: qq, contract: (c.lines.filter(function (x) { return x.model === l.model; })[0] || { qty: 0 }).qty, ship: shippedAll }; });
    A.onMount(function (root) {
      root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-s],[data-action=complete-shipment]'); if (!b) return;
        var k = b.dataset.s || 'complete';
        if (k === 'complete') {
          var br = root.querySelector('[data-ui=block-reason]');
          if (pend) { br.querySelector('span').innerHTML = '변경내역서 내부확인 전이라 출고할 수 없습니다. <a class="lk" href="#/contracts/' + c.code + '">계약에서 확인</a>'; br.hidden = false; return; }
          if (!dsp) { br.hidden = false; br.querySelector('[data-s=dispatch]').focus(); return; }
          if (sc < qty) { br.querySelector('span').innerHTML = '자산 ' + (qty - sc) + '개가 아직 선택되지 않았습니다. 현장 앱에서 스캔하거나 <button type="button" class="lk" data-s="paste">엑셀 붙여넣기</button>로 고르세요.'; br.hidden = false; return; }
          s.status = 'done'; s.doneAt = RD.TODAY + ' ' + A.clock();
          s.lines.forEach(function (l) { l.scanned.forEach(function (code) { var a = S.assets.filter(function (x) { return x.code === code; })[0]; if (a) { a.status = 'rented'; a.site = s.site; a.ref = s.code; a.hist.push([RD.TODAY, '출고', s.code + ' · ' + m.S[s.site].name]); } }); });
          A.audit('출고', s.code, '상태', '출고 예정', '출고 완료'); A.save(); A.toast(s.code + ' 출고를 마쳤습니다 — 재고현황 렌탈 수량에 반영'); A.rerender();
        }
        if (k === 'dispatch') A.dispatchDialog(s);
        if (k === 'doc') A.doc(s.code + ' 출고 확인서', shipDoc(s));
        if (k === 'paste') pasteDialog(s);
        if (k === 'auto') { s.lines.forEach(function (l) { var pool = S.assets.filter(function (a) { return a.model === l.model && a.status === 'reserved' && a.ref === s.code && l.scanned.indexOf(a.code) < 0; }); pool.slice(0, l.qty - l.scanned.length).forEach(function (a) { l.scanned.push(a.code); }); }); A.save(); A.toast('예약된 자산으로 채웠습니다'); A.rerender(); }
        if (k === 'model') modelChange(s, b.dataset.m);
      });
    });
    return { title: s.code, html: A.head(s.code + ' · ' + m.S[s.site].name, { back: ['#/shipments', '출고'], badge: A.shipBadge(s) + (s.kind === 'swap' ? ' ' + A.badge('교체 출고', '') : '') }) +
      '<div class="row mt16" style="justify-content:space-between"><div class="meta"><span>' + ic('clip', 's16') + A.link('#/contracts/' + c.code, c.code) + '</span><span>' + ic('pin', 's16') + A.site(s.site) + '</span><span>' + ic('cal', 's16') + '<b>' + s.date + ' (' + RD.dow(s.date) + ')</b></span><span>' + ic('out', 's16') + '<b>차수 ' + RD.pad(s.rev) + '</b></span></div>' +
      '<div class="row no-print"><button type="button" class="btn sec" data-s="doc">' + ic('print') + '출고 확인서</button>' + (s.status === 'planned' ? '<button type="button" class="btn sec" data-s="paste">' + ic('sheet') + '자산 붙여넣기</button><button type="button" class="btn" data-ui="btn-primary" data-action="complete-shipment">출고 완료</button>' : '') + '</div></div>' +
      '<div class="warnbox neg mt16" data-ui="block-reason" role="alert" hidden>' + ic('warn') + '<span>배차를 먼저 등록하세요 · 출고일 하루 전까지(' + RD.addDays(s.date, -1) + ') 배차가 있어야 출고를 마칠 수 있습니다. <button type="button" class="lk" data-s="dispatch">배차 등록</button></span></div>' +
      '<h2 class="h2 mt40" data-ui="section-title">품목과 자산 선택</h2><div class="mt16">' + A.table('sh-lines', [
        { label: '모델', cell: function (l) { return '<span class="cell-img">' + A.thumb(l.model, m.M) + esc(l.model) + '</span>'; } }, { label: '품명', cell: function (l) { return esc(m.M[l.model].name); } },
        { label: '출고 수량', cls: 'r', cell: function (l) { return l.qty; } }, { label: '선택한 자산', cls: 'r', cell: function (l) { var n = s.status === 'done' ? l.qty : l.scanned.length; return n >= l.qty ? A.badge(n + '/' + l.qty, 'pos', 'ok') : A.badge(n + '/' + l.qty, 'warn'); } },
        { label: '자산코드', cls: 'ell', cell: function (l) { return '<span class="dim">' + (l.scanned.length ? esc(l.scanned.slice(0, 3).join(', ') + (l.scanned.length > 3 ? ' 외 ' + (l.scanned.length - 3) : '')) : (s.status === 'done' ? '출고 완료' : '앱 스캔 대기')) + '</span>'; } },
        { label: '<span class="sr">동작</span>', cls: 'r', cell: function (l) { return s.status === 'planned' ? '<button type="button" class="btn plain" data-s="model" data-m="' + l.model + '">모델 변경</button>' : ''; } }], s.lines, { nopage: true, count: false }) +
      (s.status === 'planned' && sc < qty ? '<div class="row mt16"><button type="button" class="btn sec" data-s="auto">예약 자산으로 채우기</button><span class="muted">현장 앱에서 스캔하면 여기 바로 반영됩니다.</span></div>' : '') + '</div>' +
      (s.modelChanges.length ? '<div class="warnbox info mt16">' + ic('info') + '<span>출고 당일 모델 변경: ' + s.modelChanges.map(function (x) { return esc(x.from + ' → ' + x.to); }).join(', ') + '</span></div>' : '') +
      '<h2 class="h2 mt48">배차</h2>' + (dsp ? '<dl class="dl mt16"><dt data-ui="dl-term">기사</dt><dd>' + esc(A.uname(dsp.driver)) + '</dd><dt data-ui="dl-term">차량</dt><dd>' + esc(RD.vehicle(dsp.vehicle).name + ' · ' + RD.vehicle(dsp.vehicle).plate) + '</dd><dt data-ui="dl-term">방문 일시</dt><dd>' + dsp.date + ' ' + dsp.time + ' (배차 등록 ' + dsp.regDate + ')</dd><dt data-ui="dl-term">배송비</dt><dd>' + won(dsp.fee) + '</dd><dt data-ui="dl-term">설치 결과</dt><dd>' + (dsp.result ? (dsp.result.state === 'installed' ? A.badge('설치 완료', 'pos', 'ok') + ' ' + dsp.result.at + (dsp.result.photos.length ? ' · 사진 ' + dsp.result.photos.length + '장' : '') : A.badge('미설치', 'warn', 'warn') + ' ' + esc(dsp.result.reason) + ' · 재방문 ' + dsp.result.revisit) : '<span class="muted">설치 전</span>') + '</dd><dt data-ui="dl-term">현장 특이사항</dt><dd>' + esc(dsp.note || '-') + '</dd></dl>' : '<div class="warnbox mt16">' + ic('warn') + '<span>배차가 없습니다. <button type="button" class="lk" data-s="dispatch">배차 등록</button></span></div>') +
      '<h2 class="h2 mt48">최초 견적과 출고 비교</h2><div class="mt16">' + A.table('sh-cmp', [{ label: '모델', cell: function (x) { return esc(x.model); } }, { label: '최초 견적(' + (q ? q.code : '-') + ')', cls: 'r', cell: function (x) { return x.quote; } }, { label: '계약 수량', cls: 'r', cell: function (x) { return x.contract; } }, { label: '출고 누계(예정 포함)', cls: 'r', cell: function (x) { return x.ship; } }, { label: '차이', cls: 'r', cell: function (x) { var d = x.ship - x.quote; return d === 0 ? '<span class="dim">0</span>' : A.badge((d > 0 ? '+' : '') + d, d > 0 ? 'info' : 'warn'); } }], cmp, { main: false, nopage: true, count: false }) + '</div>' };
  };
  function pasteDialog(s) {
    var S = st(), m = A.maps();
    var sample = []; s.lines.forEach(function (l) { S.assets.filter(function (a) { return a.model === l.model && a.status === 'reserved' && a.ref === s.code && l.scanned.indexOf(a.code) < 0; }).slice(0, l.qty - l.scanned.length).forEach(function (a) { sample.push(a.code); }); });
    A.dialog('<h2 class="dt" id="dlg-t">자산 붙여넣기</h2><p class="dd">엑셀에서 자산코드 열을 복사해 붙여넣으세요. 한 줄에 하나씩.</p><textarea class="input mt16" id="pz" rows="8" style="font-family:ui-monospace,monospace">' + esc(sample.join('\n')) + '</textarea><p class="errmsg" id="pz-err" hidden></p><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>자산 선택</button></div>', {
      mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () {
        var codes = d.querySelector('#pz').value.split(/\s+/).filter(Boolean), ok = 0, bad = [];
        codes.forEach(function (code) { var a = S.assets.filter(function (x) { return x.code === code.toUpperCase(); })[0]; var l = a && s.lines.filter(function (x) { return x.model === a.model; })[0]; if (!a || !l || (a.status !== 'reserved' && a.status !== 'avail') || l.scanned.indexOf(a.code) >= 0 || l.scanned.length >= l.qty) { bad.push(code); return; } l.scanned.push(a.code); if (a.status === 'avail') { a.status = 'reserved'; a.ref = s.code; } ok++; });
        if (bad.length && !ok) { var e = d.querySelector('#pz-err'); e.hidden = false; e.innerHTML = ic('warn', 's16') + '선택할 수 없는 코드: ' + esc(bad.slice(0, 3).join(', ')); return; }
        A.save(); A.closeDialog(); A.toast('자산 ' + ok + '개를 골랐습니다' + (bad.length ? ' · 제외 ' + bad.length + '개' : '')); A.rerender();
      }); }
    });
  }
  function modelChange(s, model) {
    var S = st(), m = A.maps(), cur = m.M[model];
    var opts = S.models.filter(function (x) { return x.cat[2] === cur.cat[2] && x.code !== model; });
    A.dialog('<h2 class="dt" id="dlg-t">출고 당일 모델 변경</h2><p class="dd">' + esc(model) + ' 대신 같은 분류의 다른 모델로 출고합니다. 변경 내역은 출고 확인서와 최초 견적 비교에 남습니다.</p><label class="mt24" style="display:block;font-weight:500">바꿀 모델<select class="select mt8" id="mc">' + opts.map(function (o) { return '<option value="' + o.code + '">' + esc(o.code + ' · ' + o.name + ' · 가용 ' + RD.stock(S)[o.code].available) + '</option>'; }).join('') + '</select></label><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>변경</button></div>', {
      mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { var to = d.querySelector('#mc').value, l = s.lines.filter(function (x) { return x.model === model; })[0]; S.assets.forEach(function (a) { if (a.ref === s.code && a.model === model && a.status === 'reserved') { a.status = 'avail'; a.ref = null; a.site = null; } }); l.scanned = []; l.model = to; s.modelChanges.push({ from: model, to: to, at: RD.TODAY }); A.audit('출고', s.code, '모델', model, to); A.save(); A.closeDialog(); A.toast('모델을 ' + to + '(으)로 바꿨습니다'); A.rerender(); }); }
    });
  }
  A.dispatchDialog = function (s) {
    var S = st(), m = A.maps(), last = RD.addDays(s.date, -1), lateWarn = RD.TODAY > last;
    var drivers = RD.USERS.filter(function (u) { return u.role === 'driver'; });
    var defD = (drivers.filter(function (u) { return u.branch === s.branch; })[0] || drivers[0]).id, defV = (RD.VEHICLES.filter(function (v) { return v.branch === s.branch; })[0] || RD.VEHICLES[0]).id;   // 출고 지점 소속 기사·차량
    A.dialog('<h2 class="dt" id="dlg-t">배차 등록 · ' + esc(s.code) + '</h2><p class="dd">' + esc(m.S[s.site].name) + ' · 출고일 ' + s.date + ' · 배차 마감 ' + last + '</p>' +
      (lateWarn ? '<div class="warnbox mt16">' + ic('warn') + '<span>출고일 하루 전이 지났습니다. 당일 배차는 기사 확인 전화가 필요합니다.</span></div>' : '') +
      '<div class="mt24" style="display:grid;grid-template-columns:1fr 1fr;gap:16px"><label style="font-weight:500">기사<select class="select mt8" id="dp-d">' + drivers.map(function (u) { return '<option value="' + u.id + '"' + (u.id === defD ? ' selected' : '') + '>' + esc(u.name + ' · ' + RD.ROLE_NAME[u.role] + ' · ' + A.bshort(u.branch)) + '</option>'; }).join('') + '</select></label>' +
      '<label style="font-weight:500">차량<select class="select mt8" id="dp-v">' + RD.VEHICLES.map(function (v) { return '<option value="' + v.id + '"' + (v.id === defV ? ' selected' : '') + '>' + esc(v.name + ' · ' + v.plate) + '</option>'; }).join('') + '</select></label>' +
      '<label style="font-weight:500">방문일<input class="input mt8" type="date" id="dp-date" value="' + s.date + '"></label><label style="font-weight:500">방문 시각<input class="input mt8" type="time" id="dp-t" value="' + (m.S[s.site].lift ? RD.pad(parseInt(m.S[s.site].lift[0], 10) + 1) + m.S[s.site].lift[0].slice(2) : '10:00') + '"></label>' +
      '<label style="font-weight:500">배송비(원)<input class="input mt8" id="dp-fee" inputmode="numeric" value="' + num(30000 + s.lines.reduce(function (a, l) { return a + l.qty; }, 0) * 1000) + '"></label><label style="font-weight:500">현장 특이사항<input class="input mt8" id="dp-note" value="' + esc(m.S[s.site].memo || '') + '"></label></div>' +
      '<div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>배차 등록</button></div>', {
      size: 'lg', mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () {
        S.dispatches.push({ id: 'DP-' + s.code.slice(3), shipment: s.code, driver: d.querySelector('#dp-d').value, vehicle: d.querySelector('#dp-v').value, date: d.querySelector('#dp-date').value, time: d.querySelector('#dp-t').value, regDate: RD.TODAY, fee: parseInt(d.querySelector('#dp-fee').value.replace(/[^\d]/g, ''), 10) || 0, result: null, note: d.querySelector('#dp-note').value });
        A.audit('배차', s.code, '기사', '-', A.uname(d.querySelector('#dp-d').value)); A.save(); A.closeDialog(); A.toast('배차를 등록했습니다 — 기사 앱 일정에 표시'); A.rerender();
      }); }
    });
  };

  // ---------- 배송·설치(기사별 보드) ----------
  var boardDate = RD.TODAY;
  P.dispatch = function () {
    var S = st(), m = A.maps(), d = boardDate;
    var crew = RD.USERS.filter(function (u) { return (u.role === 'driver' || u.role === 'tech') && A.inScope(u.branch); }).map(function (u) { return u.id; });
    var items = {}; crew.concat(['none']).forEach(function (k) { items[k] = []; });
    S.dispatches.forEach(function (x) { if (x.date !== d) return; var s = m.SH[x.shipment]; if (!A.inScope(s.branch)) return; items[crew.indexOf(x.driver) >= 0 ? x.driver : 'none'].push({ time: x.time, kind: s.kind === 'swap' ? '교체 출고' : '배송·설치', title: m.S[s.site].name, sub: s.code + ' · ' + RD.vehicle(x.vehicle).name, href: '#/shipments/' + s.code, res: x.result, photos: x.result ? x.result.photos : [] }); });
    S.returns.forEach(function (x) { if (x.date !== d || x.kind === 'extend' || !A.inScope(x.branch)) return; items[x.driver && crew.indexOf(x.driver) >= 0 ? x.driver : 'none'].push({ time: x.time, kind: '회수', title: m.S[x.site].name, sub: x.code + ' · ' + x.lines.map(function (l) { return l.model + ' ×' + l.qty; }).join(', '), href: '#/returns', res: x.status === 'done' ? { state: 'installed', label: '회수 완료' } : null }); });
    S.repairs.forEach(function (x) { if (!x.visit || !A.inScope(x.branch)) return; var vd = x.visitDate || (x.date === '2026-12-29' ? RD.TODAY : null); if (vd !== d) return; items[x.tech && crew.indexOf(x.tech) >= 0 ? x.tech : 'none'].push({ time: x.visitTime || '-', kind: '방문 수리', title: m.S[x.site].name, sub: x.code + ' · ' + x.model + ' ' + x.symptom, href: '#/repairs', res: x.status === '완료' ? { state: 'installed', label: '수리 완료' } : null }); });
    S.tasks.forEach(function (t) { if (d !== RD.TODAY || (t.kind !== 'in' && t.kind !== 'count')) return; if (items[t.by]) items[t.by].push({ time: t.time, kind: t.kind === 'in' ? '입고' : '재고조사', title: t.place, sub: t.ref + ' · ' + t.items, href: t.kind === 'in' ? '#/receiving' : '#/stocktakes', res: t.status === 'done' ? { state: 'installed', label: '완료' } : null }); });
    var unassigned = S.shipments.filter(function (s) { return s.status === 'planned' && A.inScope(s.branch) && !S.dispatches.some(function (x) { return x.shipment === s.code; }); });
    function card(x) { return '<a class="card-row" href="' + x.href + '"><div class="row" style="justify-content:space-between;gap:8px"><span class="t">' + esc(x.time) + ' · ' + esc(x.kind) + '</span>' + (x.res ? (x.res.state === 'installed' ? A.badge(x.res.label || '설치 완료', 'pos', 'ok') : A.badge('미설치', 'warn', 'warn')) : A.badge('예정', 'info')) + '</div><div class="t mt4" style="font-weight:400">' + esc(x.title) + '</div><div class="s">' + esc(x.sub) + '</div>' + (x.photos && x.photos.length ? '<div class="row mt8">' + x.photos.map(function (p) { return '<img class="photo" src="assets/img/' + p + '.webp" alt="설치 사진">'; }).join('') + '</div>' : '') + '</a>'; }
    var cols = crew.map(function (k) { var u = RD.user(k), list = items[k].sort(function (a, b) { return a.time < b.time ? -1 : 1; }); return '<section><div class="col-h"><h2 class="h2">' + A.avatar(k, true) + esc(u.name) + ' <span class="muted" style="font-weight:500">' + list.length + '</span></h2><span class="muted" style="font-size:12px">' + esc(A.bshort(u.branch)) + '</span></div>' + (list.length ? list.map(card).join('') : '<p class="muted" style="padding:12px 4px;font-size:14px">이날 배정 없음</p>') + '</section>'; }).join('');
    var una = '<section><div class="col-h"><h2 class="h2">미배정 <span class="muted" style="font-weight:500">' + unassigned.length + '</span></h2></div>' + (unassigned.length ? unassigned.map(function (s) { var pend = m.K[s.contract].revisions.some(function (r) { return r.status === 'pending'; }) && s.rev > 1; return '<div class="card-row" style="cursor:default"><div class="row" style="justify-content:space-between"><span class="t">' + s.date + ' 출고</span>' + (pend ? A.badge('내부확인 대기', 'warn') : A.badge('배차 필요', 'neg', 'warn')) + '</div><div class="t mt4" style="font-weight:400">' + esc(m.S[s.site].name) + '</div><div class="s">' + s.code + ' · ' + s.lines.map(function (l) { return l.model + ' ×' + l.qty; }).join(', ') + '</div><button type="button" class="btn sec mt8" data-dsp="' + s.code + '"' + (pend ? ' disabled' : '') + '>배차 등록</button></div>'; }).join('') : '<p class="muted" style="padding:12px 4px">없음</p>') + '</section>';
    A.onMount(function (root) {
      root.querySelectorAll('[data-day]').forEach(function (b) { b.addEventListener('click', function () { boardDate = RD.addDays(boardDate, +b.dataset.day); A.rerender(); }); });
      root.addEventListener('click', function (e) { var b = e.target.closest('[data-dsp]'); if (b) A.dispatchDialog(m.SH[b.dataset.dsp]); });
    });
    return { title: '배송·설치', html: A.head('배송·설치', { fav: 'dispatch', actions: '<div class="row" style="gap:4px"><button type="button" class="iconbtn" data-day="-1" aria-label="전날">' + ic('chevL') + '</button><span style="font-weight:600;min-width:132px;text-align:center">' + RD.md(d) + (d === RD.TODAY ? ' 오늘' : '') + '</span><button type="button" class="iconbtn" data-day="1" aria-label="다음날">' + ic('chevR') + '</button></div>' }) +
      '<p class="desc mt8">기사별 하루 일정입니다. 앱에서 설치 완료·미설치를 기록하면 여기 결과와 사진이 바로 바뀝니다.</p>' +
      '<div class="board mt24" style="--cols:' + (crew.length + 1) + '">' + cols + una + '</div>' };
  };

  // ---------- 회수 지시 ----------
  P['returns/new'] = function (r) {
    var S = st(), m = A.maps();
    var list = S.contracts.filter(function (c) { return c.pay === 'rent' && A.inScope(c.branch) && S.assets.some(function (a) { return a.site === c.site && (a.status === 'rented'); }); });
    var sel = m.K[r.qs.contract] || m.K[A._retContract] || list.filter(function (c) { return c.code === 'CT-2601-002'; })[0] || list[0];
    var kind = r.qs.kind || A._retKind || 'part';
    var rented = {}; S.assets.forEach(function (a) { if (a.site === sel.site && a.status === 'rented') rented[a.model] = (rented[a.model] || 0) + 1; });
    var prevD = S.dispatches.filter(function (d) { return m.SH[d.shipment] && m.SH[d.shipment].contract === sel.code; })[0];
    var monthly = RD.contractMonthly(sel);
    var running = S.returns.filter(function (x) { return x.status === 'planned' && A.inScope(x.branch); });
    A.onMount(function (root) {
      root.querySelectorAll('[data-pick]').forEach(function (b) { b.addEventListener('click', function () { A._retContract = b.dataset.pick; A.rerender(); }); });
      root.querySelectorAll('[data-kind]').forEach(function (b) { b.addEventListener('click', function () { A._retKind = b.dataset.kind; location.hash = '#/returns/new'; A.rerender(); }); });
      var em = root.querySelector('#rt-ext'); if (em) em.addEventListener('input', function () { root.querySelector('#rt-ext-amt').textContent = won(monthly * (parseInt(em.value, 10) || 0)); });
      root.querySelector('#rt-search').addEventListener('input', function (e) { var q = e.target.value.trim(); root.querySelectorAll('[data-pick]').forEach(function (b) { b.parentNode.hidden = q && b.textContent.indexOf(q) < 0; }); });
      root.querySelector('[data-rt=prev]').addEventListener('click', function () { root.querySelector('#rt-driver').value = prevD ? prevD.driver : 'u07'; A.toast('이전 배송기사를 불러왔습니다'); });
      root.querySelector('[data-rt=draw]').addEventListener('click', function () { root.querySelector('#rt-draw').textContent = sel.code + '_설치도면.pdf (계약 첨부에서 불러옴)'; });
      root.querySelector('[data-rt=print]').addEventListener('click', function () { A.doc('회수 지시서', '<div class="doc"><h3>회 수 지 시 서</h3><p>' + esc(sel.code + ' · ' + m.S[sel.site].name + ' · ' + m.S[sel.site].addr) + '</p><table><tr><th>모델</th><th>회수 수량</th></tr>' + Object.keys(rented).map(function (k) { var inp = root.querySelector('[data-rq="' + k + '"]'); return '<tr><td>' + k + '</td><td class="r">' + (inp ? inp.value : rented[k]) + '</td></tr>'; }).join('') + '</table><p style="margin-top:24px">회수일 ' + root.querySelector('#rt-date').value + ' · 기사 ' + esc(A.uname(root.querySelector('#rt-driver').value)) + '</p></div>'); });
      root.querySelector('[data-rt=save]').addEventListener('click', function () {
        var code = 'RT-2612-' + RD.pad(S.seq.returnOrder++, 3), lines = [];
        if (kind !== 'extend') Object.keys(rented).forEach(function (k) { var inp = root.querySelector('[data-rq="' + k + '"]'), q = kind === 'all' ? rented[k] : Math.min(rented[k], parseInt(inp.value, 10) || 0); if (q > 0) lines.push({ model: k, qty: q, returned: 0, lost: 0 }); });
        if (kind !== 'extend' && !lines.length) { A.toast('회수할 수량을 넣으세요', 'err'); return; }
        var ext = kind === 'extend' ? parseInt(root.querySelector('#rt-ext').value, 10) || 0 : 0;
        var o = { code: code, contract: sel.code, site: sel.site, branch: sel.branch, kind: kind, date: root.querySelector('#rt-date').value, time: '10:00', driver: root.querySelector('#rt-driver').value, status: 'planned', lines: lines, extendMonths: ext, extendAmount: monthly * ext, penalty: 0, regDate: RD.TODAY, confirmFile: '', prevDriver: prevD ? prevD.driver : null };
        S.returns.push(o);
        lines.forEach(function (l) { S.assets.filter(function (a) { return a.site === sel.site && a.model === l.model && a.status === 'rented'; }).slice(0, l.qty).forEach(function (a) { a.status = 'retplan'; a.hist.push([RD.TODAY, '회수 지시', code + ' · ' + o.date + ' 회수 예정']); }); });
        A.audit('회수 지시', code, '등록', '-', (kind === 'extend' ? '연장 ' + ext + '개월' : (kind === 'all' ? '전량' : '부분') + ' ' + lines.reduce(function (s, l) { return s + l.qty; }, 0) + '개')); A.save();
        A.toast(code + ' 회수 지시를 등록했습니다 — 입·출고 일정과 기사 앱에 표시'); A._retKind = null; A.rerender();
      });
    });
    var drivers = RD.USERS.filter(function (u) { return u.role === 'driver' || u.role === 'tech'; });
    return { title: '회수 지시', html: A.head('회수 지시', { fav: 'returns/new' }) +
      '<div class="split mt32"><section><div class="search">' + ic('search') + '<input class="input" id="rt-search" data-ui="input" placeholder="계약·현장 검색"></div><ul class="list mt16">' + list.map(function (c) { return '<li><button type="button" data-pick="' + c.code + '"' + (c === sel ? ' aria-current="true"' : '') + '><span class="grow"><span class="l1" style="display:block">' + esc(m.S[c.site].name) + '</span><span class="l2">' + c.code + ' · ' + esc(m.C[c.customer].name) + ' · 만료 ' + c.end + '</span></span></button></li>'; }).join('') + '</ul></section>' +
      '<section><h2 class="h2" data-ui="section-title">' + esc(m.S[sel.site].name) + ' <span class="muted" style="font-weight:500">' + sel.code + '</span></h2>' +
      '<div class="form-sec mt16"><div><p class="lbl-t">구분</p><p class="lbl-d">전량·부분 회수 또는 연장</p></div><div class="f"><div class="seg" role="group" aria-label="회수 구분">' + [['all', '전량'], ['part', '부분'], ['extend', '연장']].map(function (k) { return '<button type="button" data-kind="' + k[0] + '" aria-pressed="' + (kind === k[0]) + '">' + k[1] + '</button>'; }).join('') + '</div></div></div>' +
      (kind === 'extend' ? '<div class="form-sec"><div><p class="lbl-t">연장 기간</p><p class="lbl-d">월 렌탈료 ' + won(monthly) + ' × 개월</p></div><div class="f"><input class="input" id="rt-ext" type="number" min="1" max="24" value="6" aria-label="연장 개월"><p>연장 금액 <b id="rt-ext-amt">' + won(monthly * 6) + '</b></p></div></div>' :
        '<div class="form-sec"><div><p class="lbl-t">품목 수량</p><p class="lbl-d">현장에 렌탈 중인 수량 안에서</p></div><div class="f">' + Object.keys(rented).map(function (k) { return '<label class="row" style="justify-content:space-between;flex-wrap:nowrap"><span>' + esc(k + ' · ' + m.M[k].name) + ' <span class="muted">(렌탈 ' + rented[k] + ')</span></span><input class="input" style="width:110px;text-align:right" type="number" min="0" max="' + rented[k] + '" step="' + m.M[k].pack + '" data-rq="' + k + '" value="' + (kind === 'all' ? rented[k] : 0) + '"' + (kind === 'all' ? ' readonly' : '') + '></label>'; }).join('') + '</div></div>') +
      '<div class="form-sec"><div><p class="lbl-t">회수일·기사</p><p class="lbl-d">이전 배송기사를 불러올 수 있습니다</p></div><div class="f"><input class="input" type="date" id="rt-date" value="' + RD.addDays(RD.TODAY, 7) + '" aria-label="회수일"><div class="row" style="flex-wrap:nowrap"><select class="select" id="rt-driver" aria-label="기사">' + drivers.map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + '</option>'; }).join('') + '</select><button type="button" class="btn sec" data-rt="prev">이전 배송기사</button></div><div class="row"><button type="button" class="btn sec" data-rt="draw">' + ic('clipattach') + '설치도면 불러오기</button><span class="muted" id="rt-draw">' + (prevD ? '이전 설치: ' + A.uname(prevD.driver) + ' · ' + prevD.date : '') + '</span></div></div></div>' +
      '<div class="form-actions"><button type="button" class="btn sec" data-rt="print">' + ic('print') + '지시서 인쇄</button><button type="button" class="btn" data-ui="btn-primary" data-rt="save">회수 지시 등록</button></div></section></div>' +
      '<div class="sec-head mt48"><h2 class="h2">진행 중 회수 지시 <span class="muted" style="font-weight:500">' + running.length + '건</span></h2><a class="more" href="#/returns">반납관리 ' + ic('chevR', 's16') + '</a></div><div class="mt16">' + A.table('rt-run', [{ label: '회수번호', cell: function (x) { return esc(x.code); } }, { label: '현장', cell: function (x) { return A.site(x.site); } }, { label: '구분', cell: function (x) { return x.kind === 'extend' ? A.badge('연장 ' + x.extendMonths + '개월', 'info') : x.kind === 'all' ? '전량' : '부분'; } }, { label: '품목', cls: 'ell', cell: function (x) { return x.kind === 'extend' ? '연장 금액 ' + won(x.extendAmount) : esc(x.lines.map(function (l) { return l.model + ' ×' + l.qty; }).join(', ')); } }, { label: '회수일', cls: 'dim', cell: function (x) { return x.date; } }, { label: '기사', cell: function (x) { return esc(A.uname(x.driver)); } }], running, { main: false, nopage: true, count: false }) + '</div>' };
  };

  // ---------- 반납관리 ----------
  var openSites = {};
  P.returns = function () {
    var S = st(), m = A.maps();
    var bySite = {}; S.returns.forEach(function (r) { if (!A.inScope(r.branch)) return; (bySite[r.site] = bySite[r.site] || []).push(r); });
    var rows = '', tot = { qty: 0, miss: 0, loss: 0, add: 0, pen: 0 };
    Object.keys(bySite).sort().forEach(function (code) {
      var rs = bySite[code], agg = { qty: 0, miss: 0, loss: 0, add: 0, pen: 0 };
      rs.forEach(function (r) { r.lines.forEach(function (l) { agg.qty += l.returned; var miss = r.status === 'done' ? l.qty - l.returned : 0; agg.miss += miss; agg.loss += miss * m.M[l.model].cost; }); agg.add += r.extendAmount; agg.pen += r.penalty; });
      Object.keys(tot).forEach(function (k) { tot[k] += agg[k]; });
      var open = openSites[code] !== undefined ? openSites[code] : agg.miss > 0;
      rows += '<tr><td><button type="button" class="lk plain" data-tog="' + code + '" aria-expanded="' + open + '">' + ic(open ? 'chevD' : 'chevR', 's16') + '&nbsp;' + esc(m.S[code].name) + '</button></td><td>' + A.site(code) + '</td><td class="r">' + rs.length + '건</td><td class="r">' + agg.qty + '</td><td class="r">' + (agg.miss ? A.badge('미반납 ' + agg.miss, 'neg', 'warn') : '0') + '</td><td class="r">' + num(agg.loss) + '</td><td class="r">' + num(agg.add) + '</td><td class="r">' + num(agg.pen) + '</td></tr>';
      if (open) rs.forEach(function (r) { r.lines.concat(r.kind === 'extend' ? [{ model: '연장 ' + r.extendMonths + '개월', qty: 0, returned: 0, lost: 0, ext: true }] : []).forEach(function (l) { var miss = r.status === 'done' && !l.ext ? l.qty - l.returned : 0; rows += '<tr class="sub"><td>' + esc(r.code) + ' · ' + esc(l.model) + '</td><td class="dim">' + (r.status === 'done' ? '회수 ' + r.date : '예정 ' + r.date) + '</td><td class="r dim">' + (l.ext ? '' : '요청 ' + l.qty) + '</td><td class="r">' + (l.ext ? '' : l.returned) + '</td><td class="r">' + (miss ? miss + '개' : '0') + '</td><td class="r">' + (miss ? num(miss * m.M[l.model].cost) : '0') + '</td><td class="r">' + (l.ext ? num(r.extendAmount) : '0') + '</td><td class="r">' + (miss && !r.penalty ? '<button type="button" class="btn sec" data-pen="' + r.code + '">변상금 등록</button>' : num(l.ext ? 0 : r.penalty)) + '</td></tr>'; }); if (r.status === 'done') rows += '<tr class="sub"><td colspan="8" class="dim">회수 확인서: ' + (r.confirmFile ? esc(r.confirmFile) : '<button type="button" class="lk" data-up="' + r.code + '">회수 확인서 올리기</button>') + '</td></tr>'; });
    });
    A.onMount(function (root) {
      root.addEventListener('click', function (e) {
        var t = e.target.closest('[data-tog]'); if (t) { openSites[t.dataset.tog] = t.getAttribute('aria-expanded') !== 'true'; A.rerender(); return; }
        var p = e.target.closest('[data-pen]'); if (p) { var r = S.returns.filter(function (x) { return x.code === p.dataset.pen; })[0], c = m.K[r.contract], amt = 0; r.lines.forEach(function (l) { amt += (l.qty - l.returned) * m.M[l.model].cost; }); A.confirm('변상금 ' + won(amt) + ' 을 매출로 등록할까요?', '미반납 자산 원가 기준. 매출 화면에 변상금 행이 생깁니다.', '등록', function () { r.penalty = amt; S.billing.push({ code: 'BL-' + c.code + '-P' + r.code.slice(-2), contract: c.code, round: 0, month: '2026-12', date: RD.TODAY, amount: amt, status: 'confirmed', kind: 'penalty', payments: [], invoice: null, note: r.code + ' 미반납 변상금' }); A.audit('반납', r.code, '변상금', '0', num(amt)); A.save(); A.toast('변상금을 매출에 등록했습니다'); A.rerender(); }); return; }
        var u = e.target.closest('[data-up]'); if (u) { var rr = S.returns.filter(function (x) { return x.code === u.dataset.up; })[0]; rr.confirmFile = rr.code + '_회수확인서.pdf'; A.save(); A.toast('회수 확인서를 올렸습니다'); A.rerender(); }
      });
    });
    return { title: '반납관리', html: A.head('반납관리', { fav: 'returns' }) + '<p class="desc mt8">현장별로 펼치면 차수·품목별 회수일, 미반납 수량, 손실 금액(원가), 연장 추가금액, 변상금을 봅니다.</p>' +
      '<div class="tbl-wrap mt24"><table class="tbl" data-ui="table"><thead><tr><th>현장</th><th>현장코드</th><th class="r">회수 지시</th><th class="r">회수 수량</th><th class="r">미반납</th><th class="r">손실 금액(원)</th><th class="r">추가금액(원)</th><th class="r">변상금(원)</th></tr></thead><tbody>' + rows + '</tbody><tfoot><tr><td colspan="3">합계</td><td class="r">' + tot.qty + '</td><td class="r">' + tot.miss + '</td><td class="r">' + num(tot.loss) + '</td><td class="r">' + num(tot.add) + '</td><td class="r">' + num(tot.pen) + '</td></tr></tfoot></table></div>' };
  };

  // ---------- 현장 상세 ----------
  P.sites = function (r) {
    var d = A.siteData(r.param);
    if (!d) return { title: '현장', html: A.head('현장', { back: ['#/quotes', '견적'] }) + '<p class="desc mt16">현장이 없습니다.</p>' };
    var sec = A.siteSections(d);
    return { title: d.s.name, html: A.head(d.s.name, { back: ['#/quotes', '견적'], badge: A.badge(d.contracts.length ? '계약 ' + d.contracts.length + '건' : '견적 단계', d.contracts.length ? 'pos' : 'info') }) +
      '<div class="meta mt16"><span>' + ic('pin', 's16') + '<b>' + d.s.code + '</b></span><span>' + ic('building', 's16') + '<b>' + esc(d.c.name) + '</b></span><span><b>' + esc(A.bname(d.s.branch)) + '</b> · 담당 ' + esc(A.uname(d.s.owner)) + '</span><span>' + esc(d.s.addr) + '</span></div>' +
      '<div class="stats c3 mt40"><div class="stat"><hr class="hr"><div class="stat-label">월 렌탈료 합계</div><div class="stat-value" data-ui="stat-value">' + won(d.monthly) + '</div><div class="stat-foot">' + (d.contracts.length ? '계약 기준' : '최근 견적 기준') + '</div></div><div class="stat"><hr class="hr"><div class="stat-label">렌탈 중 자산</div><div class="stat-value" data-ui="stat-value">' + d.rented + '개</div><div class="stat-foot">출고 대기 ' + (d.assets.length - d.rented) + '개</div></div><div class="stat"><hr class="hr"><div class="stat-label">미수금</div><div class="stat-value" data-ui="stat-value">' + won(d.unpaid) + '</div><div class="stat-foot">확정 청구 − 수납</div></div></div>' +
      '<h2 class="h2 mt56" data-ui="section-title">견적 차수</h2><div class="mt16">' + sec.q + '</div><h2 class="h2 mt48">출고</h2><div class="mt16">' + sec.s + '</div><h2 class="h2 mt48">입고·회수</h2><div class="mt16">' + sec.r + '</div><h2 class="h2 mt48">자산</h2><div class="mt16">' + sec.a + '</div><h2 class="h2 mt48">매출</h2><div class="mt16">' + sec.b + '</div>' };
  };

  // 상세 경로 연결
  var listPage = { quotes: P.quotes, contracts: P.contracts, shipments: P.shipments };
  P.quotes = (function (list) { return function (r) { return r.param ? qDetail(r) : list(r); }; })(P.quotes);
  P.contracts = (function (list) { return function (r) { return r.param ? P.contracts_detail(r) : list(r); }; })(P.contracts);
  P.shipments = (function (list) { return function (r) { return r.param ? P.shipments_detail(r) : list(r); }; })(P.shipments);
})();

/* ---------- 현장 전체 요약 창 · 새 견적 입력표 (원본에 없는 화면, 심사로 고른 안) ---------- */
(function () {
  'use strict';
  var A = window.APP, P = A.PAGES, ic = A.icon, esc = A.esc, num = A.num, won = A.won;
  function st() { return A.st(); }

  // 현장 전체 요약: 가운데 큰 창 — 왼쪽 정보·핵심 숫자·영역별 개수, 오른쪽 구역(견적→출고→회수·입고→청구→자산)
  A.siteSummary = function (d) {
    function last(list, n) { return list.slice(-n); }
    var dd = {}; for (var k in d) dd[k] = d[k];
    dd.quotes = last(d.quotes.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }), 3); dd.ships = last(d.ships, 3); dd.rets = last(d.rets, 3); dd.bills = last(d.bills, 3);
    var sec = A.siteSections(dd);
    var areas = [['q', '견적', d.quotes.length, '#/quotes'], ['s', '출고', d.ships.length, '#/shipments'], ['r', '회수·입고', d.rets.length, '#/returns'], ['b', '청구', d.bills.length, '#/sales'], ['a', '자산', d.assets.length, '#/assets']];
    var stTxt = d.contracts.length ? A.badge('계약 ' + d.contracts.length + '건', 'pos') : A.badge('견적 단계', 'info');
    A.dialog('<div class="split s280 ssum"><div>' +
      '<p class="muted" style="margin:0;font-size:14px">' + esc(d.s.code) + '</p><h2 id="dlg-t" style="margin:4px 40px 0 0;font-size:20px;line-height:28px;font-weight:600">' + esc(d.s.name) + '</h2>' +
      '<div class="mt8">' + stTxt + '</div><dl class="ssum-dl mt16"><dt>고객</dt><dd>' + esc(d.c.name) + '</dd><dt>주소</dt><dd>' + esc(d.s.addr) + '</dd><dt>지점·담당</dt><dd>' + esc(A.bshort(d.s.branch) + ' · ' + A.uname(d.s.owner)) + '</dd></dl>' +
      '<div class="ssum-k mt24" data-ui="site-kpis">' + [['월 렌탈료', won(d.monthly)], ['현장 자산', num(d.rented) + '개'], ['미수금', won(d.unpaid)]].map(function (x) { return '<div><div class="k-l">' + x[0] + '</div><div class="k-v tnum">' + x[1] + '</div></div>'; }).join('') + '</div>' +
      '<ul class="ssum-n mt24">' + areas.map(function (x) { return '<li><button type="button" data-goto="' + x[0] + '"><span>' + x[1] + '</span><b class="tnum">' + x[2] + '건</b></button></li>'; }).join('') + '</ul>' +
      '<a class="btn mt16" data-ui="btn-primary" href="#/sites/' + d.s.code + '" style="width:100%">현장 상세 열기</a></div>' +
      '<div class="ssb">' + areas.map(function (x, i) { return '<section id="ss-' + x[0] + '"' + (i ? ' class="mt32"' : '') + '><div class="sec-head"><h3 class="h2" style="margin:0">' + x[1] + ' <span class="muted" style="font-weight:500">' + x[2] + '</span></h3><a class="more" href="' + x[3] + '">전체 보기 ' + ic('chevR', 's16') + '</a></div><div class="mt8">' + sec[x[0]] + '</div>' + ((x[0] === 'q' || x[0] === 's' || x[0] === 'r' || x[0] === 'b') && x[2] > 3 ? '<p class="muted" style="font-size:12px;margin:8px 0 0">최근 3건 · 외 ' + (x[2] - 3) + '건</p>' : '') + '</section>'; }).join('') + '</div></div>', {
      size: 'xl r8', ui: 'site-summary', mount: function (dl) {
        dl.querySelector('.x').focus();
        dl.querySelectorAll('[data-goto]').forEach(function (b) { b.addEventListener('click', function () { var t = dl.querySelector('#ss-' + b.dataset.goto); if (t) t.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }); });
      }
    });
  };

  // 새 견적: 왼쪽 입력표(공간 묶음) · 오른쪽 고정 요약
  function getQS() { if (!A._qs) A._qs = A.newQuoteState(); return A._qs; }
  function fld(label, ctl) { return '<label style="display:block;font-weight:500;font-size:14px">' + label + '<div class="mt8">' + ctl + '</div></label>'; }
  function groups(c) { var order = [], by = {}; c.rows.forEach(function (x, i) { var s = x.row.space || '기타'; if (!by[s]) { by[s] = []; order.push(s); } by[s].push([x, i]); }); return { order: order, by: by }; }
  function nameCell(x) { return (x.md ? '<span class="nm">' + esc(x.md.name) + '</span>' : '') + (x.err ? '<span class="qerr">' + ic('warn', 's16') + esc(x.err) + '</span>' : ''); }
  function rowHtml(x, i) {
    return '<tr class="it' + (x.err ? ' bad' : '') + '" data-ri="' + i + '"><td class="c-model"><input data-r="' + i + '" data-f="model" list="md-list" value="' + esc(x.row.model) + '" aria-label="' + (i + 1) + '행 모델코드" placeholder="모델코드"></td>' +
      '<td class="ro l c-name" data-o="name">' + nameCell(x) + '</td><td class="ro c-price" data-o="price">' + (x.md ? num(x.price) : '-') + '</td>' +
      '<td class="c-qty"><input class="num" data-r="' + i + '" data-f="qty" inputmode="numeric" value="' + (x.row.qty || '') + '" aria-label="' + (i + 1) + '행 수량"></td>' +
      '<td class="ro c-amt" data-o="amt">' + (x.md ? num(x.amt) : '-') + '</td><td class="c-del"><button type="button" class="iconbtn" data-del="' + i + '" aria-label="' + (i + 1) + '행 지우기">' + ic('x', 's16') + '</button></td></tr>';
  }
  function sums(c, qs) {
    return '<dl class="qsum"><div><dt>소계</dt><dd data-t="gross">' + won(c.gross) + '</dd></div><div><dt>DC ' + Math.round(qs.dc * 100) + '%</dt><dd data-t="dc">−' + won(c.gross - c.monthly) + '</dd></div><div><dt>일시납 시</dt><dd data-t="lump">' + won(c.lump) + '</dd></div><div><dt>설치비</dt><dd data-t="fee">' + won(c.fee) + '</dd></div><div><dt>계약 총액(' + qs.months + '개월)</dt><dd data-t="total">' + won(c.total) + '</dd></div></dl>';
  }
  P['quotes/new'] = function () {
    var S = st(), qs = getQS(), M = RD.mapBy(S.models, 'code'), c = A.calcRows(qs, M), g = groups(c);
    A.onMount(function (root) {
      function refresh() {
        var cc = A.calcRows(qs, M);
        cc.rows.forEach(function (x, i) { var tr = root.querySelector('tr[data-ri="' + i + '"]'); if (!tr) return; tr.classList.toggle('bad', !!x.err); tr.querySelector('[data-o=name]').innerHTML = nameCell(x); tr.querySelector('[data-o=price]').textContent = x.md ? num(x.price) : '-'; tr.querySelector('[data-o=amt]').textContent = x.md ? num(x.amt) : '-'; });
        var gg = groups(cc); gg.order.forEach(function (sp) { var sub = 0; gg.by[sp].forEach(function (p) { if (!p[0].err) sub += p[0].amt; }); var el = root.querySelector('[data-sub="' + sp + '"]'); if (el) el.textContent = gg.by[sp].length + '품목 · ' + num(sub) + '원'; });
        var map = { gross: won(cc.gross), dc: '−' + won(cc.gross - cc.monthly), monthly: won(cc.monthly), lump: won(cc.lump), fee: won(cc.fee), total: won(cc.total) };
        Object.keys(map).forEach(function (k) { root.querySelectorAll('[data-t=' + k + ']').forEach(function (el) { el.textContent = map[k]; }); });
        root.querySelectorAll('[data-t=errs]').forEach(function (el) { el.textContent = cc.errs ? '고칠 줄 ' + cc.errs + '개' : '입력 확인 완료'; el.className = 'badge ' + (cc.errs ? 'neg' : 'pos'); });
      }
      root.addEventListener('input', function (e) {
        var t = e.target;
        if (t.dataset.r !== undefined) { var row = qs.rows[+t.dataset.r]; row[t.dataset.f] = t.dataset.f === 'qty' ? parseInt(t.value, 10) || 0 : t.value.toUpperCase().trim(); refresh(); }
        if (t.dataset.q && t.tagName !== 'SELECT') qs[t.dataset.q] = t.value;
      });
      root.addEventListener('change', function (e) { var t = e.target; if (t.dataset.q && t.tagName === 'SELECT') { qs[t.dataset.q] = /months|billDay/.test(t.dataset.q) ? +t.value : t.dataset.q === 'dc' ? parseFloat(t.value) : t.value; A.rerender(); } });
      root.addEventListener('click', function (e) {
        var d = e.target.closest('[data-del]'); if (d) { qs.rows.splice(+d.dataset.del, 1); A.rerender(); return; }
        var ad = e.target.closest('[data-add]'); if (ad) { var sp = ad.dataset.add, at = -1; qs.rows.forEach(function (r, i) { if (r.space === sp) at = i; }); qs.rows.splice(at + 1 || qs.rows.length, 0, { space: sp, model: '', qty: 0 }); A.rerender(); setTimeout(function () { var ins = document.querySelectorAll('tr.it [data-f=model]'); var el = ins[(at + 1) || ins.length - 1]; if (el) el.focus(); }, 0); return; }
        if (e.target.closest('[data-newsp]')) { qs.rows.push({ space: '공간 ' + (g.order.length + 1), model: '', qty: 0 }); A.rerender(); return; }
        if (e.target.closest('[data-paste]')) { var ta = root.querySelector('#q-paste'), rows = A.parsePaste(ta.value, g.order[0]); if (!rows.length) { A.toast('붙여넣을 줄이 없습니다', 'err'); return; } rows.forEach(function (r) { var at2 = -1; qs.rows.forEach(function (x, i) { if (x.space === r.space) at2 = i; }); if (at2 < 0) qs.rows.push(r); else qs.rows.splice(at2 + 1, 0, r); }); A.toast(rows.length + '줄을 표에 붙였습니다'); A.rerender(); return; }
        if (e.target.closest('[data-q-reset]')) { A._qs = null; A.rerender(); return; }
        var sv = e.target.closest('[data-q-save]'); if (sv) { A.saveNewQuote(qs, sv.dataset.qSave === '1'); A._qs = null; }
      });
    });
    var cust = '<select class="select" data-q="customer" aria-label="고객">' + S.customers.filter(function (x) { return A.inScope(x.branch); }).map(function (x) { return '<option value="' + x.code + '"' + (x.code === qs.customer ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select>';
    var body = g.order.map(function (sp) { var sub = 0; g.by[sp].forEach(function (p) { if (!p[0].err) sub += p[0].amt; }); return '<tr class="grp"><td colspan="5"><b>' + esc(sp) + '</b> <span class="muted" data-sub="' + esc(sp) + '">' + g.by[sp].length + '품목 · ' + num(sub) + '원</span></td><td class="c-del"><button type="button" class="iconbtn" data-add="' + esc(sp) + '" aria-label="' + esc(sp) + '에 행 추가">' + ic('plus', 's16') + '</button></td></tr>' + g.by[sp].map(function (p) { return rowHtml(p[0], p[1]); }).join(''); }).join('');
    var errBadge = '<span class="badge ' + (c.errs ? 'neg' : 'pos') + '" data-t="errs">' + (c.errs ? '고칠 줄 ' + c.errs + '개' : '입력 확인 완료') + '</span>';
    return { title: '새 견적', html: A.head('새 견적', { back: ['#/quotes', '견적'], noSearch: true }) +
      '<datalist id="md-list">' + S.models.filter(function (x) { return !/-[UD]$/.test(x.code); }).map(function (x) { return '<option value="' + x.code + '">' + esc(x.name) + '</option>'; }).join('') + '</datalist>' +
      '<div class="split r320 mt32"><div>' +
      '<h2 class="h2" data-ui="section-title">기본 정보</h2><div class="qf c2 mt16">' + fld('고객', cust) + fld('현장명', '<input class="input" data-q="siteName" data-ui="input" value="' + esc(qs.siteName) + '">') + fld('현장 주소', '<input class="input" data-q="addr" value="' + esc(qs.addr) + '">') +
      fld('계약 기간(개월)', '<select class="select" data-q="months">' + [12, 24, 36].map(function (x) { return '<option' + (x === qs.months ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>') +
      fld('청구일', '<select class="select" data-q="billDay">' + [5, 10, 15, 20, 25].map(function (x) { return '<option value="' + x + '"' + (x === qs.billDay ? ' selected' : '') + '>매월 ' + x + '일</option>'; }).join('') + '</select>') +
      fld('DC', '<select class="select" data-q="dc">' + [0, 0.03, 0.05, 0.1].map(function (x) { return '<option value="' + x + '"' + (x === qs.dc ? ' selected' : '') + '>' + Math.round(x * 100) + '%</option>'; }).join('') + '</select>') + '</div>' +
      '<div class="sec-head mt40"><h2 class="h2">품목 <span class="muted" style="font-weight:500">' + qs.rows.length + '줄 · 단가표 ' + RD.tableFor(RD.TODAY).date + ' 기준</span></h2><button type="button" class="btn sec" data-newsp>' + ic('plus') + '공간 추가</button></div>' +
      '<div class="tbl-wrap mt16"><table class="grid-sheet qs-sheet" data-ui="table"><thead><tr><th style="width:150px">모델코드</th><th>품명</th><th style="text-align:right;width:96px">단가(원)</th><th style="text-align:right;width:84px">수량</th><th style="text-align:right;width:110px">금액(원)</th><th style="width:44px"><span class="sr">행 추가·지우기</span></th></tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="mt24"><label style="display:block;font-weight:500">엑셀에서 붙여넣기<textarea class="input mt8" id="q-paste" rows="3" style="height:auto;padding:10px 12px;font-family:inherit" placeholder="공간⇥모델코드⇥수량 (줄마다 한 품목)">공용\tAC-ST-23\t1\n회의실\tPT-1200\t4</textarea></label><div class="row mt8"><button type="button" class="btn sec" data-paste>' + ic('sheet') + '표에 붙이기</button><span class="muted" style="font-size:12px">엑셀 세 칸(공간·모델·수량) 또는 두 칸(모델·수량)</span></div></div></div>' +
      '<aside class="qside"><div class="row" style="justify-content:space-between"><h2 class="h2" style="margin:0">견적 요약</h2>' + errBadge + '</div><div class="mt16"><div class="muted" style="font-size:14px;font-weight:500">월 렌탈료</div><div class="tnum" data-t="monthly" style="font-size:24px;line-height:32px;font-weight:600;margin-top:4px">' + won(c.monthly) + '</div></div>' + sums(c, qs) +
      '<div class="mt24" style="display:grid;gap:8px"><button type="button" class="btn" data-ui="btn-primary" data-q-save="1">' + ic('mail') + '저장하고 발송</button><button type="button" class="btn sec" data-q-save="0">임시 저장</button><button type="button" class="btn plain" data-q-reset>처음 값으로</button></div></aside></div>' +
      '<div class="bar-actions qbar"><span class="grow">월 렌탈료 <b class="tnum" data-t="monthly">' + won(c.monthly) + '</b></span><button type="button" class="btn" data-q-save="1">' + ic('mail') + '저장하고 발송</button></div>' };
  };
})();
