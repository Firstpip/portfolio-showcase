/* 관제(운영자) 화면 — index.html */
(function (root) {
  'use strict';
  var MOA = root.MOA, UI = root.UI, esc = UI.esc;
  var R = UI.route;
  var V = function (key) { return UI.view[key] = UI.view[key] || {}; };

  // ---------- 공통 계산 ----------
  function eqPoints(e) { return MOA.state.points.filter(function (p) { return p.eq === e.id; }); }
  function eqActive(e) { return MOA.state.alarms.filter(function (a) { return a.status !== 'resolved' && a.target.point && MOA.idx.points[a.target.point].eq === e.id; }); }
  function eqStatus(e) {
    var t = MOA.now(), q = { ok: 0, late: 0, missing: 0, error: 0 };
    eqPoints(e).forEach(function (p) { q[MOA.pointState(p, t).q]++; });
    var act = eqActive(e), crit = act.some(function (a) { return a.sev === 'crit'; });
    var st;
    if (act.length) st = { tone: crit ? 'bad' : 'warn', text: '경보 ' + act.length, ic: crit ? 'crit' : 'warn' };
    else if (q.error) st = { tone: 'bad', text: '오류', ic: 'error' };
    else if (q.missing) st = { tone: 'none', text: '미수신', ic: 'missing' };
    else if (q.late) st = { tone: 'warn', text: '지연', ic: 'late' };
    else st = { tone: 'ok', text: '정상', ic: 'ok' };
    st.q = q; st.n = eqPoints(e).length; st.active = act;
    // 상태 요약 문구(포인트 n · 정상 a · …)
    var parts = ['포인트 ' + st.n, '정상 ' + q.ok]; if (q.late) parts.push('지연 ' + q.late); if (q.missing) parts.push('미수신 ' + q.missing); if (q.error) parts.push('오류 ' + q.error);
    st.summary = parts.join(' · ');
    return st;
  }
  UI.eqStatus = eqStatus;
  function eqWhere(e) { var sp = MOA.idx.spaces[e.space]; return MOA.idx.sites[sp.site].name + ' · ' + sp.name; }
  function eqBadge(st) { return UI.badge(st.tone, st.text, st.ic); }
  function valueCell(p, ps) {
    var u = MOA.unitOf(p);
    if (ps.q === 'ok') return '<td class="r val-cell" data-m="value-cell"><span class="v" data-m="value">' + esc(MOA.fmtValue(p, ps.value)) + '</span></td>';
    if (ps.q === 'late') return '<td class="r val-cell"><span class="v late" data-m="value">' + esc(MOA.fmtValue(p, ps.value)) + '</span><span class="sub">' + esc(ps.sub) + '</span></td>';
    void u;
    return '<td class="r val-cell"><span class="v" data-m="value">—</span><span class="sub">' + esc(ps.sub) + '</span></td>';
  }
  function pager(key, total, per, page) {
    var n = Math.max(1, Math.ceil(total / per)); if (n <= 1) return '<div class="pager"><span class="meta">' + total + '건</span></div>';
    var b = '';
    for (var i = 1; i <= n; i++) b += '<button type="button" class="btn plain pg" data-page="' + i + '"' + (i === page ? ' aria-current="page"' : '') + ' aria-label="' + i + '쪽">' + i + '</button>';
    return '<nav class="pager" aria-label="쪽 이동"><span class="meta">' + total + '건 중 ' + ((page - 1) * per + 1) + '–' + Math.min(total, page * per) + '</span><div class="pages"><button type="button" class="btn plain pg" data-page="' + Math.max(1, page - 1) + '"' + (page === 1 ? ' disabled' : '') + ' aria-label="이전 쪽">' + UI.i16('left') + '</button>' + b + '<button type="button" class="btn plain pg" data-page="' + Math.min(n, page + 1) + '"' + (page === n ? ' disabled' : '') + ' aria-label="다음 쪽">' + UI.i16('right') + '</button></div></nav>';
  }
  function bindPager(el, key) { UI.$$('[data-page]', el).forEach(function (b) { b.addEventListener('click', function () { V(key).page = +b.getAttribute('data-page'); UI.rerender(); var t = document.querySelector('.tbl-wrap'); if (t) scrollTo(0, Math.max(0, t.getBoundingClientRect().top + scrollY - 120)); }); }); }
  function siteSelect() { return UI.select('site', [['all', '전체 현장']].concat(MOA.state.sites.map(function (s) { return [s.id, s.name]; })), MOA.state.prefs.site, 'aria-label="현장" data-focus="site"'); }
  function bindSite(el) { var s = el.querySelector('select[name=site]'); if (s) s.addEventListener('change', function () { MOA.state.prefs.site = s.value; MOA.save(); UI.rerender(); }); }
  function alarmRow(a, t, opts) {
    opts = opts || {};
    var el = a.status === 'resolved' ? (a.steps.find(function (s) { return s.kind === 'resolve'; }).at - a.occurred) : t - a.occurred;
    return '<tr data-m="alarm-row" data-id="' + a.id + '" data-href="#/alarms/' + a.id + '">' +
      '<td class="cell-a num"><a href="#/alarms/' + a.id + '">' + esc(a.id) + '</a></td>' +
      '<td class="num muted">' + MOA.fmtDT(a.occurred) + '</td>' +
      '<td>' + UI.alarmTargetCell(a) + '</td>' +
      (opts.noText ? '' : '<td>' + esc(a.text) + '</td>') +
      '<td>' + UI.sevBadge(a) + '</td><td><span data-m="badge" class="bfs">' + UI.statusBadge(a).replace('data-m="badge"', 'data-m="alarm-st"') + '</span></td>' +
      '<td class="r num">' + (a.status === 'resolved' ? '<span class="muted" title="발생부터 해제까지">' + MOA.fmtDur(el) + '</span>' : MOA.fmtDur(el)) + '</td></tr>';
  }
  var ALARM_HEAD = '<thead><tr><th>경보 번호</th><th>발생 시각</th><th>설비 · 원본</th><th>내용</th><th>심각도</th><th>상태</th><th class="r">경과·처리</th></tr></thead>';

  function srcRowsHTML(srcs, site, t) {
    if (!srcs.length) return '<tr class="empty-row"><td colspan="6">이 현장에 연결된 원본이 없습니다</td></tr>';
    return srcs.map(function (s) {
      var ss = MOA.sourceState(s, t), pts = MOA.state.points.filter(function (p) { return p.source === s.id && MOA.siteOK(MOA.pointSite(p), site); });
      var okN = pts.filter(function (p) { return MOA.pointState(p, t).q === 'ok'; }).length;
      return '<tr data-href="#/points?src=' + s.id + '"><td class="cell-a"><a href="#/points?src=' + s.id + '"><span class="cell-flex">' + UI.srcCircle(s) + esc(s.id + ' ' + s.name) + '</span></a></td><td class="muted">' + esc(s.typeName) + '</td><td class="num">' + (s.period >= 60 ? s.period / 60 + '분' : s.period + '초') + '</td>' +
        '<td class="r num" data-live="srcLast:' + s.id + '">' + MOA.fmtTS(ss.last) + '</td><td class="r num">' + okN + ' / ' + pts.length + '</td><td data-live="srcStatus:' + s.id + '">' + UI.srcBadge(ss) + '</td></tr>';
    }).join('');
  }
  var SRC_HEAD = '<thead><tr><th>원본</th><th>유형</th><th>주기</th><th class="r">마지막 수신</th><th class="r">정상 포인트</th><th>상태</th></tr></thead>';

  // ---------- 관제 현황 ----------
  R('/', function () {
    var c = MOA.counts(), t = MOA.now(), v = V('home'), period = v.period || 'today';
    var open = MOA.alarmsFiltered().filter(function (a) { return a.status !== 'resolved'; });
    var ORD = { 'new': 0, ack: 1, action: 2 };
    open.sort(function (a, b) { return ORD[a.status] - ORD[b.status] || b.occurred - a.occurred; });
    var ds = period === 'today' ? MOA.dayStart(t) : t - 7 * MOA.D;
    var occurred = MOA.alarmsFiltered().filter(function (a) { return a.occurred >= ds; }).length;
    var resolvedIn = MOA.alarmsFiltered().filter(function (a) { var r = a.steps.find(function (s) { return s.kind === 'resolve'; }); return r && r.at >= ds; }).length;
    var oldestNew = open.filter(function (a) { return a.status === 'new'; }).reduce(function (m, a) { return Math.min(m, a.occurred); }, Infinity);
    var kpi = function (lab, val, sub, href) {
      return '<div class="stat" data-m="kpi"><div class="lab">' + lab + '</div><div class="val" data-m="kpi-value">' + val + '</div><div class="chg">' + sub + '</div></div>';
    };
    var srcRows = srcRowsHTML(MOA.sourcesFiltered(), MOA.state.prefs.site, t);
    var html = '<div class="head-row"><h1>관제 현황</h1><span class="stamp num" data-live="clock">기준 시각 ' + MOA.fmtDT(t) + '</span></div>' +
      '<div class="sub-row"><h2>현재 상태' + (MOA.state.prefs.site !== 'all' ? ' — ' + esc(UI.siteName(MOA.state.prefs.site)) : '') + '</h2><div style="width:160px">' + UI.select('period', [['today', '오늘'], ['7d', '최근 7일']], period, 'aria-label="기간" data-focus="period"') + '</div></div>' +
      '<div class="stats c4 compact">' +
      kpi('미확인 경보', c.alarmNew, (c.alarmCrit ? UI.badge('bad', '긴급 ' + c.alarmCrit, 'crit') : UI.badge('ok', '긴급 0', 'ok')) + '<span class="muted">' + (isFinite(oldestNew) ? MOA.fmtT(oldestNew) + '부터 대기' : '모두 확인함') + '</span>') +
      kpi('확인·조치 중 경보', c.alarmAck + c.alarmAction, UI.badge('ok', '해제 ' + resolvedIn, 'resolved') + '<span class="muted">' + (period === 'today' ? '오늘' : '최근 7일') + ' 발생 ' + occurred + '건</span>') +
      kpi('원본 이상', c.srcBad + '<small>/' + c.sources + '</small>', (c.srcStop ? UI.badge('bad', '중단 ' + c.srcStop, 'stop') : UI.badge('ok', '중단 0', 'ok')) + '<span class="muted">지연·미수신 ' + c.srcLate + '</span>') +
      kpi('미수신·오류 포인트', (c.q.missing + c.q.error) + '<small>/' + c.points + '</small>', UI.badge('warn', '지연 ' + c.q.late, 'late') + '<span class="muted">미수신 ' + c.q.missing + ' · 오류 ' + c.q.error + '</span>') +
      '</div>' +
      '<div class="sub-row" style="margin-top:56px"><h2>처리할 경보 <span class="muted num">' + open.length + '건</span></h2><a class="text-link" href="#/alarms">경보 전체 보기</a></div>' +
      '<div class="tbl-wrap"><div class="tbl-in"><table class="tbl">' + ALARM_HEAD + '<tbody>' +
      (open.length ? open.map(function (a) { return alarmRow(a, t); }).join('') : '<tr class="empty-row"><td colspan="7">처리할 경보가 없습니다</td></tr>') + '</tbody></table></div></div>' +
      '<h2 style="margin-top:56px">원본 수집</h2>' +
      '<div class="tbl-wrap"><div class="tbl-in"><table class="tbl">' + SRC_HEAD + '<tbody>' + srcRows + '</tbody></table></div></div>';
    return { title: '관제 현황', nav: 'home', html: html, after: function (el) {
      el.querySelector('select[name=period]').addEventListener('change', function (e) { V('home').period = e.target.value; UI.rerender(); });
    } };
  });

  // ---------- 설비 ----------
  R('/equipment', function () {
    var v = V('eq'), q = (v.q || '').trim();
    var list = MOA.equipmentFiltered().filter(function (e) { return !q || (e.name + e.type + eqWhere(e) + e.id).toLowerCase().indexOf(q.toLowerCase()) >= 0; });
    if (v.sort === 'status') { var rank = { bad: 0, warn: 1, none: 2, ok: 3 }; list = list.slice().sort(function (a, b) { return rank[eqStatus(a).tone] - rank[eqStatus(b).tone]; }); }
    var items = list.map(function (e) {
      var st = eqStatus(e), s = MOA.idx.sources[e.source];
      return '<li><div class="thumb-row"><div class="l"><div class="thumb"><a class="thumb-a" href="#/equipment/' + e.id + '" tabindex="-1" aria-hidden="true"><img data-m="thumb" src="' + UI.thumbImg(e) + '" alt="" loading="lazy" width="128" height="85"></a></div>' +
        '<div class="info"><div class="t"><a href="#/equipment/' + e.id + '">' + esc(MOA.idx.sites[MOA.idx.spaces[e.space].site].short + ' ' + e.name) + '</a></div>' +
        '<div class="s1">' + esc(eqWhere(e)) + ' <span aria-hidden="true">·</span> 원본 ' + esc(s.id + ' ' + s.name) + '</div><div class="s2">' + esc(st.summary) + '</div></div></div>' +
        '<div class="r">' + eqBadge(st) + '<button type="button" class="icon-btn" data-more="' + e.id + '" aria-label="' + esc(e.name) + ' 더 보기" aria-haspopup="menu" aria-expanded="false">' + UI.icon('ell') + '</button></div></div></li>';
    }).join('');
    var html = '<div class="head-row"><div style="flex:1;min-width:0"><h1>설비</h1><div class="toolbar"><div class="grow"><span class="field has-icon">' + UI.i16('search') + '<input name="q" type="search" placeholder="설비 이름·위치 검색…" value="' + esc(q) + '" aria-label="설비 검색"></span></div><div>' + UI.select('sort', [['name', '이름 순'], ['status', '상태 나쁜 순']], v.sort || 'name', 'aria-label="정렬" data-focus="sort"') + '</div></div></div>' +
      '<button type="button" class="btn primary" data-act="csv">' + UI.icon('download') + 'CSV 내보내기</button></div>' +
      (list.length ? '<ul class="thumb-list">' + items + '</ul>' : '<div class="note-box" style="margin-top:40px">조건에 맞는 설비가 없습니다. <button type="button" class="text-link" data-act="clear">검색 지우기</button></div>') +
      '<p class="meta" style="margin-top:16px">' + list.length + '대' + (MOA.state.prefs.site !== 'all' ? ' · ' + esc(UI.siteName(MOA.state.prefs.site)) : ' · 전체 현장') + '</p>';
    return { title: '설비', nav: 'equipment', html: html, after: function (el) {
      var inp = el.querySelector('input[name=q]'), tm;
      inp.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { V('eq').q = inp.value; UI.rerender(); }, 250); });
      el.querySelector('select[name=sort]').addEventListener('change', function (e) { V('eq').sort = e.target.value; UI.rerender(); });
      var c = el.querySelector('[data-act=clear]'); if (c) c.addEventListener('click', function () { V('eq').q = ''; UI.rerender(); });
      el.querySelector('[data-act=csv]').addEventListener('click', function () {
        var t = MOA.now();
        UI.download('설비목록_' + MOA.fmtD(t) + '.csv', UI.csv([['설비ID', '설비', '현장', '공간', '원본', '상태', '포인트 요약']].concat(list.map(function (e) { var st = eqStatus(e), sp = MOA.idx.spaces[e.space]; return [e.id, e.name, MOA.idx.sites[sp.site].name, sp.name, e.source, st.text, st.summary]; }))));
        UI.toast('설비 ' + list.length + '대를 CSV로 내보냈습니다');
      });
      UI.$$('[data-more]', el).forEach(function (b) {
        b.addEventListener('click', function () { var id = b.getAttribute('data-more'); UI.openMenu(b, [{ label: '상세 보기', href: '#/equipment/' + id }, { label: '포인트 보기', href: '#/equipment/' + id + '?tab=points' }, { label: '운영 이력', href: '#/history?eq=' + id }], 'end'); });
      });
    } };
  });

  function kpiPoints(e) { return eqPoints(e).filter(function (p) { return !MOA.KINDS[p.kind].enumv; }).slice(0, 3).concat(eqPoints(e).filter(function (p) { return MOA.KINDS[p.kind].enumv; })).slice(0, 3); }
  function rangeText(p) { var K = MOA.KINDS[p.kind]; return K.lo != null ? MOA.fmtNum(K.lo, K.dec) + '–' + MOA.fmtNum(K.hi, K.dec) + ' ' + K.unit : '—'; }
  var PERIODS = [['1h', '1시간'], ['24h', '24시간'], ['7d', '7일']];
  var PERIOD_MS = { '1h': MOA.H, '24h': 24 * MOA.H, '7d': 7 * MOA.D };
  function chartBlock(p, period, id) {
    var K = MOA.KINDS[p.kind];
    return '<div class="chart-legend"><span class="k"><span class="sw"></span>' + esc(p.name) + (MOA.unitOf(p) ? ' (' + esc(MOA.unitOf(p)) + ')' : '') + '</span>' + (period !== '7d' && !K.enumv ? '<span class="k"><span class="sw dash"></span>전일 같은 시간</span>' : '') + '<span class="k"><span class="sw hatch"></span>미수신·지연 구간</span>' + (MOA.incidentsOf(p.id).some(function (c) { return c.type === 'range'; }) ? '<span class="k"><span class="sw err"></span>오류 값(점 없음)</span>' : '') + '</div>' +
      '<svg class="chart" id="' + id + '" role="img" aria-label="' + esc(p.name + ' 추이, 기간 ' + period) + '"></svg>';
  }
  function drawFor(el, p, period, id) {
    var svg = el.querySelector('#' + id); if (!svg) return;
    var t = MOA.now(), from = t - PERIOD_MS[period], n = period === '1h' ? 120 : period === '24h' ? 288 : 336;
    var ser = MOA.series(p, from, t, n), K = MOA.KINDS[p.kind];
    var cmp = null;
    if (period !== '7d' && !K.enumv && p.item) { cmp = MOA.series(p, from - MOA.D, t - MOA.D, n); cmp.pts.forEach(function (x) { x.t += MOA.D; }); }
    var u = MOA.unitOf(p);
    var L = MOA.alarmLimit(p);
    UI.drawChart(svg, ser, { id: id, cmp: cmp, lo: u === K.unit ? K.lo : null, hi: u === K.unit ? (L != null ? L : K.hi) : null, hiLabel: L != null && p.kind === 'kw' ? '경보 ' : null, dec: MOA.unitDec(p), isState: !!K.enumv });
  }

  R('/equipment/:id', function (params, q) {
    var e = MOA.idx.equipment[params.id]; if (!e) return UI.notFound();
    var st = eqStatus(e), s = MOA.idx.sources[e.source], t = MOA.now(), v = V('eqd:' + e.id);
    var pts = eqPoints(e), period = v.period || '1h', cp = MOA.idx.points[v.point] || pts.filter(function (p) { return !MOA.KINDS[p.kind].enumv; })[0] || pts[0];
    var ss = MOA.sourceState(s, t);
    var kp = kpiPoints(e).map(function (p) {
      var ps = MOA.pointState(p, t);
      var val = ps.q === 'ok' || ps.q === 'late' ? '<span' + (ps.q === 'late' ? ' class="muted"' : '') + '>' + esc(MOA.fmtValue(p, ps.value)) + '</span>' + (MOA.unitOf(p) ? '<small>' + esc(MOA.unitOf(p)) + '</small>' : '') : '—';
      return '<div class="stat"><div class="lab">' + esc(p.name) + '</div><div class="val">' + val + '</div><div class="chg">' + UI.qBadge(ps) + '<span class="muted">' + esc(ps.sub || ('측정 ' + MOA.fmtT(ps.last))) + '</span></div></div>';
    }).join('');
    var rows = pts.map(function (p) {
      var ps = MOA.pointState(p, t);
      return '<tr data-quality="' + ps.q + '" data-href="#/points/' + p.id + '"><td class="cell-a"><a href="#/points/' + p.id + '">' + esc(p.name) + '</a></td><td class="muted">' + esc(p.item || '— (원본 항목 미연결)') + '</td>' + valueCell(p, ps) + '<td>' + esc(MOA.unitOf(p) || '—') + '</td><td>' + UI.qBadge(ps) + '</td><td class="r num muted">' + (ps.last ? MOA.fmtDT(ps.last) : '—') + '</td></tr>';
    }).join('');
    var act = st.active.length;
    var html = '<a class="back" href="#/equipment">' + UI.i16('left') + '설비</a>' +
      '<div class="eq-head"><div class="l"><div class="thumb"><img data-m="thumb" src="' + UI.thumbImg(e) + '" alt="' + esc(e.type) + ' 사진" width="128" height="85"></div><div><div class="title-line"><h1>' + esc(MOA.idx.sites[MOA.idx.spaces[e.space].site].short + ' ' + e.name) + '</h1>' + eqBadge(st) + '</div>' +
      '<div class="m2">' + esc(eqWhere(e)) + ' <span aria-hidden="true">·</span> 원본 ' + esc(s.id + ' ' + s.name) + ' <span aria-hidden="true">·</span> 마지막 수신 ' + MOA.fmtT(ss.last) + (ss.code !== 'ok' ? ' (' + esc(ss.label) + ')' : '') + '</div></div></div>' +
      '<div class="btn-row" data-m="detail-actions"><button type="button" class="btn" data-go="#/history?eq=' + e.id + '">운영 이력</button>' +
      (act ? '<button type="button" class="btn primary" data-go="#/alarms?eq=' + e.id + '">경보 ' + act + '건 보기</button>' : '<button type="button" class="btn" data-act="export">' + UI.icon('download') + '추이 내보내기</button>') + '</div></div>' +
      '<div class="stats c3" style="margin-top:32px">' + kp + '</div>' +
      '<div class="sub-row" style="margin-top:48px"><h2>추이</h2><div class="btn-row" style="gap:12px"><div style="width:180px">' + UI.select('point', pts.map(function (p) { return [p.id, p.name]; }), cp.id, 'aria-label="포인트" data-focus="cpoint"') + '</div><div style="width:120px">' + UI.select('period', PERIODS, period, 'aria-label="기간" data-focus="cperiod"') + '</div></div></div>' +
      '<div class="chart-box">' + chartBlock(cp, period, 'eqchart') + '</div>' +
      '<h2 style="margin-top:48px" id="pt-table">포인트 <span class="muted num">' + pts.length + '</span></h2>' +
      '<div class="tbl-wrap"><div class="tbl-in"><table class="tbl"><thead><tr><th>포인트</th><th>원본 항목</th><th class="r">값</th><th>단위</th><th>상태</th><th class="r">측정 시각</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    return { title: e.name, nav: 'equipment', html: html, after: function (el) {
      UI.$$('[data-go]', el).forEach(function (b) { b.addEventListener('click', function () { location.hash = b.getAttribute('data-go'); }); });
      el.querySelector('select[name=point]').addEventListener('change', function (ev) { V('eqd:' + e.id).point = ev.target.value; UI.rerender(); });
      el.querySelector('select[name=period]').addEventListener('change', function (ev) { V('eqd:' + e.id).period = ev.target.value; UI.rerender(); });
      var ex = el.querySelector('[data-act=export]');
      if (ex) ex.addEventListener('click', function () { exportSeries(cp, period); });
      drawFor(el, cp, period, 'eqchart');
      if (q.tab === 'points') { var tt = el.querySelector('#pt-table'); if (tt) setTimeout(function () { tt.scrollIntoView(); }, 0); }
    }, onResize: function () { drawFor(document, cp, period, 'eqchart'); } };
  });
  function exportSeries(p, period) {
    var t = MOA.now(), ser = MOA.series(p, t - PERIOD_MS[period], t, period === '1h' ? 60 : period === '24h' ? 288 : 336);
    var rows = [['측정 시각(KST)', p.name + (MOA.unitOf(p) ? '(' + MOA.unitOf(p) + ')' : ''), '상태']].concat(ser.pts.map(function (x) { return [MOA.fmtDT(x.t), x.v == null ? '' : MOA.fmtValue(p, MOA.KINDS[p.kind].enumv ? (x.v ? '운전' : '정지') : x.v), x.v == null ? '미수신' : '정상']; }));
    UI.download(p.id + '_' + period + '.csv', UI.csv(rows)); UI.toast(p.name + ' 추이를 CSV로 내보냈습니다(' + (rows.length - 1) + '행)');
  }

  // ---------- 포인트 ----------
  var QORD = { missing: 0, error: 1, late: 2, ok: 3 };
  R('/points', function (params, q) {
    var v = V('pt'), t = MOA.now();
    if (q.src && v.srcFromQ !== q.src) { v.src = q.src; v.srcFromQ = q.src; v.page = 1; }
    var all = MOA.pointsFiltered().map(function (p) { return { p: p, s: MOA.pointState(p, t) }; });
    var cnt = { all: all.length, ok: 0, late: 0, missing: 0, error: 0 }; all.forEach(function (x) { cnt[x.s.q]++; });
    var f = v.q || 'all', src = v.src || 'all', kw = (v.kw || '').trim().toLowerCase();
    var list = all.filter(function (x) { return (f === 'all' || x.s.q === f) && (src === 'all' || x.p.source === src) && (!kw || (x.p.name + MOA.idx.equipment[x.p.eq].name + (x.p.item || '') + x.p.id).toLowerCase().indexOf(kw) >= 0); });
    list.sort(function (a, b) { return QORD[a.s.q] - QORD[b.s.q] || (a.p.eq < b.p.eq ? -1 : a.p.eq > b.p.eq ? 1 : 0); });
    var per = 20, page = Math.min(v.page || 1, Math.max(1, Math.ceil(list.length / per)));
    var qb = function (k, label) { var ic = { ok: 'ok', late: 'late', missing: 'missing', error: 'error' }[k]; return '<button type="button" class="qbtn" data-q="' + k + '" aria-pressed="' + (f === k) + '"><span class="ql">' + (ic ? UI.bi(ic) : '') + label + '</span><span class="qv">' + cnt[k] + '</span></button>'; };
    var rows = list.slice((page - 1) * per, page * per).map(function (x) {
      var p = x.p, e = MOA.idx.equipment[p.eq];
      return '<tr data-quality="' + x.s.q + '" data-href="#/points/' + p.id + '"><td class="cell-a"><a href="#/points/' + p.id + '">' + esc(p.name) + '</a></td><td>' + esc(MOA.idx.sites[MOA.idx.spaces[e.space].site].short + ' ' + e.name) + '</td><td class="muted">' + esc(p.item || '— (미연결)') + '</td>' + valueCell(p, x.s) + '<td>' + esc(MOA.unitOf(p) || '—') + '</td><td>' + UI.qBadge(x.s) + '</td><td class="r num muted">' + (x.s.last ? MOA.fmtDT(x.s.last) : '—') + '</td></tr>';
    }).join('');
    var html = '<div class="head-row"><h1>포인트</h1><span class="stamp num" data-live="clock">기준 시각 ' + MOA.fmtDT(t) + '</span></div>' +
      '<div class="qstrip" role="group" aria-label="데이터 상태로 거르기">' + qb('all', '전체') + qb('ok', '수신 정상') + qb('late', '지연') + qb('missing', '미수신') + qb('error', '오류') + '</div>' +
      '<div class="toolbar" style="max-width:none"><div class="grow" style="max-width:360px"><span class="field has-icon">' + UI.i16('search') + '<input name="kw" type="search" placeholder="포인트·설비·원본 항목 검색…" value="' + esc(v.kw || '') + '" aria-label="포인트 검색"></span></div><div class="fixed">' + UI.select('src', [['all', '모든 원본']].concat(MOA.state.sources.map(function (s) { return [s.id, s.id + ' ' + s.name]; })), src, 'aria-label="원본" data-focus="src"') + '</div><div class="fixed">' + siteSelect() + '</div></div>' +
      '<div class="tbl-wrap"><div class="tbl-in"><table class="tbl"><thead><tr><th>포인트</th><th>설비</th><th>원본 항목</th><th class="r">값</th><th>단위</th><th>상태</th><th class="r">측정 시각</th></tr></thead><tbody>' +
      (rows || '<tr class="empty-row"><td colspan="7">조건에 맞는 포인트가 없습니다 <button type="button" class="btn" data-act="clear" style="margin-left:12px">필터 지우기</button></td></tr>') + '</tbody></table></div></div>' +
      pager('pt', list.length, per, page);
    return { title: '포인트', nav: 'points', html: html, after: function (el) {
      UI.$$('[data-q]', el).forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-q'); V('pt').q = V('pt').q === k ? 'all' : k; V('pt').page = 1; UI.rerender(); }); });
      el.querySelector('select[name=src]').addEventListener('change', function (e) { V('pt').src = e.target.value; V('pt').page = 1; UI.rerender(); });
      var inp = el.querySelector('input[name=kw]'), tm; inp.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { V('pt').kw = inp.value; V('pt').page = 1; UI.rerender(); }, 250); });
      bindSite(el); bindPager(el, 'pt');
      var c = el.querySelector('[data-act=clear]'); if (c) c.addEventListener('click', function () { var x = V('pt'); x.q = 'all'; x.src = 'all'; x.kw = ''; UI.rerender(); });
    } };
  });

  R('/points/:id', function (params) {
    var p = MOA.idx.points[params.id]; if (!p) return UI.notFound();
    var e = MOA.idx.equipment[p.eq], s = MOA.idx.sources[p.source], t = MOA.now(), v = V('ptd:' + p.id), period = v.period || '24h';
    var ps = MOA.pointState(p, t), K = MOA.KINDS[p.kind], u = MOA.unitOf(p);
    // 오늘 최고·최저(받은 값만)
    var day = MOA.series(p, MOA.dayStart(t), t, 168), vals = day.pts.filter(function (x) { return x.v != null; });
    var hi = vals.length && !K.enumv ? vals.reduce(function (m, x) { return x.v > m.v ? x : m; }) : null, lo = vals.length && !K.enumv ? vals.reduce(function (m, x) { return x.v < m.v ? x : m; }) : null;
    var fv = function (x) { return x ? esc(MOA.fmtValue(p, x.v)) + (u ? '<small>' + esc(u) + '</small>' : '') : '—'; };
    var cur = ps.q === 'ok' || ps.q === 'late' ? '<span' + (ps.q === 'late' ? ' class="muted"' : '') + '>' + esc(MOA.fmtValue(p, ps.value)) + '</span>' + (u ? '<small>' + esc(u) + '</small>' : '') : '—';
    // 이력 표: 최근 값 20개(기간 간격), 끊긴 구간은 '미수신' 행
    var hs = MOA.series(p, t - PERIOD_MS[period], t, 20).pts.slice().reverse();
    var hrows = hs.map(function (x) {
      var miss = x.v == null;
      var err = !!MOA.rangeAt(p.id, x.t);
      return '<tr><td class="num">' + MOA.fmtDT(x.t) + '</td><td class="r num">' + (miss ? '—' : esc(MOA.fmtValue(p, K.enumv ? (x.v ? '운전' : '정지') : x.v))) + '</td><td>' + (err ? UI.badge('bad', '오류 Q-12', 'error') : miss ? UI.badge('none', '미수신', 'missing') : UI.badge('ok', '수신 정상', 'ok')) + '</td><td class="muted">' + (err ? '범위 밖 값 812.0 ℃ — 저장 보류' : miss ? '수신 없음(원본 ' + esc(s.id) + ')' : '저장') + '</td></tr>';
    }).join('');
    var html = '<a class="back" href="#/points">' + UI.i16('left') + '포인트</a>' +
      '<div class="detail-head"><div class="title-line"><h1>' + esc(e.name + ' · ' + p.name) + '</h1>' + UI.qBadge(ps) + '</div>' +
      '<div class="meta-row"><div class="metas"><span class="m">' + UI.icon('pin') + esc(eqWhere(e)) + '</span><span class="m">' + UI.icon('tag') + esc(p.item || '원본 항목 미연결') + '</span><span class="m">' + UI.icon('db') + esc(s.id + ' ' + s.name) + '</span></div>' +
      '<div class="btn-row" data-m="detail-actions"><button type="button" class="btn" data-go="#/equipment/' + e.id + '">설비 보기</button><button type="button" class="btn primary" data-act="export">' + UI.icon('download') + 'CSV 내보내기</button></div></div></div>' +
      '<div class="stats c3" style="margin-top:32px"><div class="stat"><div class="lab">현재 값</div><div class="val">' + cur + '</div><div class="chg">' + UI.qBadge(ps) + '<span class="muted">' + esc(ps.sub || '측정 ' + MOA.fmtT(ps.last)) + '</span></div></div>' +
      '<div class="stat"><div class="lab">오늘 최고</div><div class="val">' + fv(hi) + '</div><div class="chg"><span class="muted">' + (hi ? MOA.fmtT(hi.t) + ' 측정' : '받은 값 없음') + '</span></div></div>' +
      '<div class="stat"><div class="lab">오늘 최저</div><div class="val">' + fv(lo) + '</div><div class="chg"><span class="muted">' + (lo ? MOA.fmtT(lo.t) + ' 측정' : '받은 값 없음') + '</span></div></div></div>' +
      '<div class="sub-row" style="margin-top:48px"><h2>추이</h2><div style="width:120px">' + UI.select('period', PERIODS, period, 'aria-label="기간" data-focus="pperiod"') + '</div></div>' +
      '<div class="chart-box">' + chartBlock(p, period, 'ptchart') + '</div>' +
      '<div class="dl-sec"><h2>포인트 정보</h2><hr class="hr"><dl class="dl"><dt>포인트 ID</dt><dd class="num">' + esc(p.id) + '</dd><dt>원본 항목</dt><dd>' + esc(p.item || '— 연결 전(항목 매핑에서 연결)') + '</dd><dt>표준 단위 · 자릿수</dt><dd>' + esc((u || '상태값') + ' · 소수 ' + MOA.unitDec(p) + '자리') + '</dd><dt>정상 범위</dt><dd>' + esc(rangeText(p)) + '</dd><dt>상태 판정</dt><dd>정상 ≤ 주기×2 · 지연 ~15분 · 미수신 15분 초과(원본 주기 ' + (s.period >= 60 ? s.period / 60 + '분' : s.period + '초') + ')</dd></dl></div>' +
      '<h2 style="margin-top:48px">최근 값 <span class="muted">' + esc(PERIODS.find(function (x) { return x[0] === period; })[1]) + ' 구간</span></h2>' +
      '<div class="tbl-wrap"><div class="tbl-in"><table class="tbl"><thead><tr><th>측정 시각</th><th class="r">값' + (u ? ' (' + esc(u) + ')' : '') + '</th><th>품질</th><th>처리</th></tr></thead><tbody>' + hrows + '</tbody></table></div></div>';
    return { title: p.name, nav: 'points', html: html, after: function (el) {
      UI.$$('[data-go]', el).forEach(function (b) { b.addEventListener('click', function () { location.hash = b.getAttribute('data-go'); }); });
      el.querySelector('select[name=period]').addEventListener('change', function (ev) { V('ptd:' + p.id).period = ev.target.value; UI.rerender(); });
      el.querySelector('[data-act=export]').addEventListener('click', function () { exportSeries(p, period); });
      drawFor(el, p, period, 'ptchart');
    }, onResize: function () { drawFor(document, p, period, 'ptchart'); } };
  });

  // ---------- 경보 목록 ----------
  R('/alarms', function (params, q) {
    var v = V('al'), t = MOA.now(), tab = v.tab || 'open', sev = v.sev || 'all';
    var base = MOA.alarmsFiltered();
    var eqF = q.eq ? MOA.idx.equipment[q.eq] : null;
    if (eqF) base = base.filter(function (a) { return a.target.point && MOA.idx.points[a.target.point].eq === eqF.id; });
    var cnt = { open: 0, resolved: 0, all: base.length }; base.forEach(function (a) { cnt[a.status === 'resolved' ? 'resolved' : 'open']++; });
    var list = base.filter(function (a) { return (tab === 'all' || (tab === 'open' ? a.status !== 'resolved' : a.status === 'resolved')) && (sev === 'all' || a.sev === sev); });
    list.sort(function (a, b) { return b.occurred - a.occurred; });
    var per = 10, page = Math.min(v.page || 1, Math.max(1, Math.ceil(list.length / per)));
    var tb = function (k, label) { return '<button type="button" class="tab" role="tab" data-tab="' + k + '" aria-selected="' + (tab === k) + '">' + label + ' <span class="cnt">' + cnt[k] + '</span></button>'; };
    var html = '<div class="head-row"><h1>경보' + (eqF ? ' — ' + esc(eqF.name) : '') + '</h1><button type="button" class="btn primary" data-act="csv">' + UI.icon('download') + 'CSV 내보내기</button></div>' +
      (eqF ? '<p class="meta" style="margin-top:4px">' + esc(eqWhere(eqF)) + ' 설비의 경보만 보는 중 · <a class="text-link" href="#/alarms">모든 경보 보기</a></p>' : '') +
      '<div class="tabs" role="tablist" aria-label="처리 상태">' + tb('open', '처리 중') + tb('resolved', '해제') + tb('all', '전체') + '</div>' +
      '<div class="toolbar"><div class="fixed">' + UI.select('sev', [['all', '모든 심각도'], ['crit', '긴급'], ['warn', '주의'], ['info', '정보']], sev, 'aria-label="심각도" data-focus="sev"') + '</div><div class="fixed">' + siteSelect() + '</div></div>' +
      '<div class="tbl-wrap"><div class="tbl-in"><table class="tbl">' + ALARM_HEAD + '<tbody>' +
      (list.length ? list.slice((page - 1) * per, page * per).map(function (a) { return alarmRow(a, t); }).join('') : '<tr class="empty-row"><td colspan="7">' + (tab === 'resolved' ? '해제된 경보가 없습니다' : '조건에 맞는 경보가 없습니다') + '</td></tr>') +
      '</tbody></table></div></div>' + pager('al', list.length, per, page);
    return { title: '경보', nav: 'alarms', html: html, after: function (el) {
      UI.$$('[data-tab]', el).forEach(function (b) { b.addEventListener('click', function () { V('al').tab = b.getAttribute('data-tab'); V('al').page = 1; UI.rerender(); }); });
      el.querySelector('select[name=sev]').addEventListener('change', function (e) { V('al').sev = e.target.value; V('al').page = 1; UI.rerender(); });
      bindSite(el); bindPager(el, 'al');
      el.querySelector('[data-act=csv]').addEventListener('click', function () {
        UI.download('경보_' + MOA.fmtD(t) + '.csv', UI.csv([['경보 번호', '발생 시각', '대상', '내용', '심각도', '상태']].concat(list.map(function (a) { return [a.id, MOA.fmtDT(a.occurred), MOA.alarmTargetName(a), a.text, MOA.SEV_NAME[a.sev], MOA.STATUS_NAME[a.status]]; }))));
        UI.toast('경보 ' + list.length + '건을 CSV로 내보냈습니다');
      });
    } };
  });

  // ---------- 경보 상세 + 처리 구역 ----------
  var STEP_NAMES = [['occur', '발생'], ['ack', '확인'], ['action', '조치'], ['resolve', '해제']];
  function stepInfo(a) {
    var m = { occur: { at: a.occurred, by: '시스템' } };
    a.steps.forEach(function (s) { m[s.kind] = s; });
    return m;
  }
  function nextStep(a) { return { 'new': 'ack', ack: 'action', action: 'resolve', resolved: null }[a.status]; }
  function currentValue(a) {
    if (!a.target.point) { var s = MOA.idx.sources[a.target.source], ss = MOA.sourceState(s); return { html: UI.srcBadge(ss) + ' <span class="muted">' + esc(ss.note || '마지막 수신 ' + MOA.fmtT(ss.last)) + '</span>', ok: ss.code === 'ok', text: ss.label }; }
    var p = MOA.idx.points[a.target.point], ps = MOA.pointState(p), K = MOA.KINDS[p.kind];
    var v = ps.value != null ? MOA.fmtValue(p, ps.value) + ' ' + MOA.unitOf(p) : '—';
    var L = MOA.alarmLimit(p), within = ps.value != null && L != null ? ps.value <= L * 0.985 : ps.value != null && K.hi != null ? ps.value <= K.hi && ps.value >= K.lo : null;
    var lim = p.kind === 'kw' && L != null ? '계약 전력 95%(' + MOA.fmtNum(L, 1) + ' kW)' : L != null ? '상한 ' + MOA.fmtNum(L, K.dec) + (K.unit === '%' ? '%' : ' ' + K.unit) : K.hi != null ? '정상 범위 ' + MOA.fmtNum(K.lo, K.dec) + '–' + MOA.fmtNum(K.hi, K.dec) + ' ' + K.unit : '';
    return { html: '<span class="num' + (ps.q === 'late' ? ' muted' : '') + '">' + esc(v) + '</span> ' + UI.qBadge(ps) + (lim ? ' <span class="muted">' + esc(lim) + (within === true ? ' 안' : within === false ? ' 넘음' : '') + '</span>' : ''), ok: within === true && ps.q === 'ok', text: v };
  }
  function actionForm(a) {
    var v = V('ald:' + a.id);
    return '<div class="stack" id="act-form"><div><label class="label" for="act-type">조치 유형</label>' + UI.select('action-type', [['site-check', '현장 점검'], ['config', '설정 변경'], ['source-check', '원본 점검'], ['other', '기타']], v.type || 'site-check', 'id="act-type"') + '</div>' +
      '<div><label class="label" for="act-note">조치 내용 <span class="muted" style="font-weight:400">(필수)</span></label><span class="field ta' + (v.err ? ' invalid' : '') + '"><textarea id="act-note" name="action-note" rows="3" placeholder="예: B2 상가 통로 급기 댐퍼 개도 조정, 15분 후 재확인" aria-describedby="act-err">' + esc(v.note || '') + '</textarea></span><p class="err" id="act-err" role="alert">' + (v.err ? '조치 내용을 입력하세요' : '') + '</p></div></div>';
  }
  function condBox(a) {
    var c = currentValue(a);
    return '<div class="note-box"><div class="strong" style="font-size:14px">해제 조건</div><div style="margin-top:4px">현재 값 ' + c.html + '</div><div class="muted" style="font-size:12px;line-height:20px;margin-top:4px">' + (c.ok ? '값이 정상 범위로 돌아왔습니다. 해제하면 처리자와 시각이 이력에 남습니다.' : '값이 아직 정상 범위가 아니거나 수신이 늦습니다. 해제하면 이 상태가 그대로 처리 기록에 남습니다.') + '</div></div>';
  }
  function stepWhen(si, k) { var s = si[k]; return s ? MOA.fmtDT(s.at) + ' · ' + (s.by === '시스템' ? '시스템' : MOA.userName(s.by)) : ''; }
  function procSection(a, canAct) {
    var si = stepInfo(a), nx = nextStep(a);
    var stage = a.status === 'new' ? '<p class="text">[확인]을 누르면 ' + esc(UI.user().name) + '님이 처리자로 기록되고 조치 내용을 쓸 수 있습니다.</p>'
      : a.status === 'ack' ? actionForm(a) + '<div class="btn-row end"><button type="button" class="btn primary" data-action="save-action" aria-describedby="act-err">조치 저장</button></div>'
      : a.status === 'action' ? condBox(a) + '<p class="text">[해제]를 누르면 처리가 끝나고 처리자·시각이 운영 이력에 남습니다.</p>'
      : '<p class="text">' + esc(MOA.fmtDT(si.resolve.at)) + '에 ' + esc(MOA.userName(si.resolve.by)) + '님이 해제했습니다. 발생부터 해제까지 ' + MOA.fmtDur(si.resolve.at - a.occurred) + '.</p>';
    if (!canAct && a.status !== 'resolved') stage = '<p class="text">조회 권한 — 처리할 수 없습니다. 확인·조치·해제는 운영자·관리자만 할 수 있습니다.</p>';
    var NEXT = { ack: '[확인]', action: '[조치 저장]', resolve: '[해제]' };
    // Settings 2열 — 왼쪽 세로 단계(완료한 단계는 시각·담당자), 오른쪽 지금 단계의 입력과 그 단계의 주 버튼
    var vs = STEP_NAMES.map(function (n) {
      var done = !!si[n[0]], cur = n[0] === nx, s = si[n[0]];
      var when = done ? esc(stepWhen(si, n[0])) : cur ? (canAct ? '다음 조작 ' + NEXT[n[0]] : '처리 전') : '—';
      return '<div class="vstep' + (done ? ' done' : cur ? ' cur' : '') + '"' + (cur ? ' aria-current="step"' : '') + '><div class="mark"><span class="c">' + (done ? '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.6 9.5 3.6"/></svg>' : '') + '</span><span class="ln"></span></div><div class="body"><div class="nm">' + n[1] + (cur ? ' <span class="meta">— 지금 할 일</span>' : done ? ' <span class="sr">완료</span>' : '') + '</div><div class="when">' + when + '</div>' + (s && s.note ? '<div class="text" style="margin-top:4px">' + esc(MOA.ACTION_TYPE[s.type] + ' — ' + s.note) + '</div>' : '') + '</div></div>';
    }).join('');
    return '<div class="dl-sec"><h2>처리</h2><hr class="hr"><section class="form-sec proc-sec"><div class="vsteps">' + vs + '</div><div class="proc-stage">' + stage + '</div></section></div>';
  }
  R('/alarms/:id', function (params) {
    var a = MOA.idx.alarms[params.id]; if (!a) return UI.notFound();
    var u = UI.user(), canAct = UI.can('alarm-act') && u.role !== 'viewer';
    var e = MOA.alarmEq(a), p = a.target.point ? MOA.idx.points[a.target.point] : null, s = a.target.source ? MOA.idx.sources[a.target.source] : MOA.idx.sources[p.source];
        var primary = '';
    if (canAct) {
      if (a.status === 'new') primary = '<button type="button" class="btn primary" data-action="ack">확인</button>';
      else if (a.status === 'action') primary = '<button type="button" class="btn primary" data-action="resolve">해제</button>';
    }
    var secondary = e ? '<button type="button" class="btn" data-go="#/equipment/' + e.id + '">설비 보기</button>' : '<button type="button" class="btn" data-go="#/points?src=' + s.id + '">영향 포인트 보기</button>';
    var detailRows = '<dt>대상</dt><dd>' + UI.alarmTargetCell(a) + '</dd>' +
      (e ? '<dt>위치</dt><dd>' + esc(eqWhere(e)) + '</dd>' : '<dt>영향</dt><dd>' + esc(s.name + ' 원본의 포인트 ' + MOA.state.points.filter(function (x) { return x.source === s.id; }).length + '개') + '</dd>') +
      '<dt>내용</dt><dd>' + esc(a.text) + '</dd>' +
      '<dt>발생 시 값</dt><dd class="num">' + (a.value != null ? esc(MOA.fmtNum(a.value, a.dec != null ? a.dec : 0) + ' ' + a.unit) : '—(값 없음 · 원본 상태 경보)') + '</dd>' +
      '<dt>현재 값</dt><dd>' + currentValue(a).html + '</dd>' +
      '<dt>원본</dt><dd>' + esc(s.id + ' ' + s.name + ' (' + s.typeName + ')') + '</dd>' +
      (p ? '<dt>포인트</dt><dd class="num">' + esc(p.id + ' · ' + (p.item || '—')) + '</dd>' : '');
    var html = '<a class="back" href="#/alarms">' + UI.i16('left') + '경보</a>' +
      '<div class="detail-head"><div class="title-line"><h1>경보 ' + esc(a.id) + '</h1><span data-m="badge" class="bfs">' + UI.statusBadge(a).replace('data-m="badge"', 'data-m="alarm-status"') + '</span></div>' +
      '<div class="meta-row"><div class="metas"><span class="m">' + UI.sevBadge(a) + '</span><span class="m">' + UI.icon(e ? 'equipment' : 'db') + esc(e ? MOA.idx.sites[MOA.idx.spaces[e.space].site].short + ' ' + e.name : '원본 ' + s.id + ' ' + s.name) + '</span><span class="m">' + UI.icon('cal') + '<span class="num">' + MOA.fmtDT(a.occurred) + '</span></span></div>' +
      '<div class="btn-row" data-m="detail-actions">' + secondary + primary + '</div></div></div>' +
      procSection(a, canAct) +
      '<div class="dl-sec"><h2>경보 내용</h2><hr class="hr"><dl class="dl">' + detailRows + '</dl></div>';
    return { title: '경보 ' + a.id, nav: 'alarms', html: html, after: function (el) {
      UI.$$('[data-go]', el).forEach(function (b) { b.addEventListener('click', function () { location.hash = b.getAttribute('data-go'); }); });
      var who = UI.user().id;
      var save = function (msg) { MOA.save(); UI.toast(msg); UI.rerender(); var pb = el.ownerDocument.querySelector('[data-m=detail-actions] .btn.primary'); if (pb) pb.focus(); };
      var ack = el.querySelector('[data-action=ack]');
      if (ack) ack.addEventListener('click', function () { a.steps.push({ kind: 'ack', at: MOA.now(), by: who }); a.status = 'ack'; save('경보를 확인했습니다 — 조치 내용을 기록하세요'); var ta = document.querySelector('textarea[name=action-note]'); if (ta) ta.focus(); });
      var ta = el.querySelector('textarea[name=action-note]'), sel = el.querySelector('select[name=action-type]');
      if (ta) ta.addEventListener('input', function () { var v = V('ald:' + a.id); v.note = ta.value; if (v.err && ta.value.trim()) { v.err = false; el.querySelector('#act-err').textContent = ''; ta.closest('.field').classList.remove('invalid'); } });
      if (sel) sel.addEventListener('change', function () { V('ald:' + a.id).type = sel.value; });
      var sa = el.querySelector('[data-action=save-action]');
      if (sa) sa.addEventListener('click', function () {
        var v = V('ald:' + a.id), note = (ta ? ta.value : '').trim();
        if (!note) { v.err = true; el.querySelector('#act-err').textContent = '조치 내용을 입력하세요'; ta.closest('.field').classList.add('invalid'); ta.focus(); return; }
        a.steps.push({ kind: 'action', at: MOA.now(), by: who, type: sel.value, note: note }); a.status = 'action'; v.note = ''; v.err = false;
        save('조치를 저장했습니다');
      });
      var rs = el.querySelector('[data-action=resolve]');
      if (rs) rs.addEventListener('click', function () { a.steps.push({ kind: 'resolve', at: MOA.now(), by: who }); a.status = 'resolved'; save('경보를 해제했습니다 — 운영 이력에 기록됨'); });
    } };
  });

  // ---------- 운영 이력 ----------
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  R('/history', function (params, q) {
    var v = V('hist'), t = MOA.now(), per = v.period || '7d', type = v.type || 'all';
    var eqF = q.eq ? MOA.idx.equipment[q.eq] : null;
    var rows = MOA.history().filter(function (r) { return MOA.siteOK(r.site); });
    var since = per === 'today' ? MOA.dayStart(t) : per === '7d' ? MOA.dayStart(t) - 6 * MOA.D : 0;
    rows = rows.filter(function (r) { return r.at >= since && r.at <= t + 1000 && (type === 'all' || r.type === type); });
    if (eqF) rows = rows.filter(function (r) { var a = MOA.idx.alarms[r.ref]; return a && a.target.point && MOA.idx.points[a.target.point].eq === eqF.id; });
    var pp = 20, page = Math.min(v.page || 1, Math.max(1, Math.ceil(rows.length / pp)));
    var slice = rows.slice((page - 1) * pp, page * pp), lastDay = null, today = MOA.dayKey(t), body = '';
    slice.forEach(function (r) {
      var dk = MOA.dayKey(r.at);
      if (dk !== lastDay) { var k = MOA.kparts(r.at), wd = WD[new Date(Date.UTC(k.y, k.mo - 1, k.d)).getUTCDay()]; body += '<tr class="grp"><td colspan="5">' + (dk === today ? '오늘 ' : '') + k.mo + '월 ' + k.d + '일 (' + wd + ')</td></tr>'; lastDay = dk; }
      var tone = { alarm: 'bad', action: 'warn', collect: 'none', config: 'ok' }[r.type];
      var link = MOA.idx.alarms[r.ref] ? '#/alarms/' + r.ref : null;
      body += '<tr data-m="history-row"' + (link ? ' data-href="' + link + '"' : '') + '><td class="num' + (link ? ' cell-a' : '') + '">' + (link ? '<a href="' + link + '">' + MOA.fmtT(r.at) + '</a>' : MOA.fmtT(r.at)) + '</td><td>' + UI.badge(tone, MOA.HIST_TYPE[r.type]) + '</td><td class="wrap">' + esc(r.what) + '</td><td>' + esc(r.target) + '</td><td>' + esc(r.by) + '</td></tr>';
    });
    var html = '<div class="head-row"><h1>운영 이력' + (eqF ? ' — ' + esc(eqF.name) : '') + '</h1><button type="button" class="btn primary" data-act="csv">' + UI.icon('download') + 'CSV 내보내기</button></div>' +
      (eqF ? '<p class="meta" style="margin-top:4px">' + esc(eqWhere(eqF)) + ' 설비의 경보·조치 이력만 보는 중 · <a class="text-link" href="#/history">모든 이력 보기</a></p>' : '') +
      '<div class="toolbar wide"><div class="fixed">' + UI.select('period', [['today', '오늘'], ['7d', '최근 7일'], ['all', '전체 기간']], per, 'aria-label="기간" data-focus="hperiod"') + '</div><div class="fixed">' + UI.select('type', [['all', '모든 유형'], ['alarm', '경보'], ['action', '조치'], ['collect', '수집'], ['config', '설정 변경']], type, 'aria-label="유형" data-focus="htype"') + '</div><div class="fixed">' + siteSelect() + '</div></div>' +
      '<div class="tbl-wrap"><div class="tbl-in"><table class="tbl"><thead><tr><th>시각</th><th>유형</th><th>내용</th><th>대상</th><th>처리자</th></tr></thead><tbody>' + (body || '<tr class="empty-row"><td colspan="5">조건에 맞는 이력이 없습니다</td></tr>') + '</tbody></table></div></div>' + pager('hist', rows.length, pp, page);
    return { title: '운영 이력', nav: 'history', html: html, after: function (el) {
      el.querySelector('select[name=period]').addEventListener('change', function (e) { V('hist').period = e.target.value; V('hist').page = 1; UI.rerender(); });
      el.querySelector('select[name=type]').addEventListener('change', function (e) { V('hist').type = e.target.value; V('hist').page = 1; UI.rerender(); });
      bindSite(el); bindPager(el, 'hist');
      el.querySelector('[data-act=csv]').addEventListener('click', function () { UI.download('운영이력_' + MOA.fmtD(t) + '.csv', UI.csv([['시각', '유형', '내용', '대상', '처리자']].concat(rows.map(function (r) { return [MOA.fmtDT(r.at), MOA.HIST_TYPE[r.type], r.what, r.target, r.by]; })))); UI.toast('이력 ' + rows.length + '행을 CSV로 내보냈습니다'); });
    } };
  });

  // ---------- 공간(평면도) ----------
  // 층별 방 배치(1000×520 좌표). 방 이름은 데이터의 공간 이름, core는 계단·통로 같은 비설비 구역
  var PLANS = {
    'HB-UG|B1': [{ sp: 'UG-B1', x: 40, y: 200, w: 920, h: 120 }, { core: '점포 구역(북)', x: 40, y: 40, w: 920, h: 150 }, { core: '점포 구역(남)', x: 40, y: 330, w: 920, h: 150 }],
    'HB-UG|B2': [{ sp: 'UG-B2', x: 40, y: 40, w: 280, h: 440 }, { sp: 'UG-MR', x: 340, y: 40, w: 620, h: 260 }, { sp: 'UG-ER', x: 340, y: 320, w: 620, h: 160 }],
    'HB-HALL|1F': [{ sp: 'HL-AU', x: 40, y: 40, w: 920, h: 280 }, { sp: 'HL-LB', x: 40, y: 340, w: 920, h: 140 }],
    'HB-HALL|B1': [{ sp: 'HL-MR', x: 40, y: 40, w: 660, h: 440 }, { core: '창고·계단', x: 720, y: 40, w: 240, h: 440 }],
    'HB-TC|B1': [{ sp: 'TC-CC', x: 40, y: 40, w: 560, h: 440 }, { sp: 'TC-VR', x: 620, y: 40, w: 340, h: 440 }],
    'HB-TC|1F': [{ sp: 'TC-PF', x: 40, y: 140, w: 920, h: 240 }, { core: '버스 진입로', x: 40, y: 40, w: 920, h: 90 }, { core: '보행 통로', x: 40, y: 390, w: 920, h: 90 }]
  };
  function floorEquip(site, floor) { return MOA.state.equipment.filter(function (e) { var sp = MOA.idx.spaces[e.space]; return sp.site === site && sp.floor === floor; }); }
  function markerPos(site, floor) {
    var pos = {}, rooms = PLANS[site + '|' + floor];
    rooms.forEach(function (r) {
      if (!r.sp) return;
      var eqs = MOA.state.equipment.filter(function (e) { return e.space === r.sp; });
      var cols = Math.min(eqs.length, Math.max(1, Math.floor(r.w / 130))), rowsN = Math.ceil(eqs.length / cols);
      eqs.forEach(function (e, i) { var c = i % cols, rr = Math.floor(i / cols); pos[e.id] = { x: r.x + r.w * (c + 1) / (cols + 1), y: r.y + 40 + (r.h - 60) * (rr + 1) / (rowsN + 1) }; });
    });
    return pos;
  }
  function planHTML(site, floor, sel) {
    var rooms = PLANS[site + '|' + floor], pos = markerPos(site, floor);
    var svg = '<svg class="plan-svg" viewBox="0 0 1000 520" preserveAspectRatio="none" role="img" aria-label="' + esc(UI.siteName(site) + ' ' + floor + ' 평면도') + '"><rect x="20" y="20" width="960" height="480" fill="none" stroke="rgba(9,9,11,.35)" stroke-width="1.5"/>' +
      rooms.map(function (r) { return '<rect class="room' + (r.core ? ' core' : '') + '" x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h + '"/>'; }).join('') + '</svg>' +
      rooms.map(function (r) { var name = r.sp ? MOA.idx.spaces[r.sp].name : r.core; return '<span class="rlab' + (r.core ? ' core' : '') + '" style="left:' + ((r.x + 10) / 10) + '%;top:' + ((r.y + 6) / 5.2) + '%">' + esc(name) + '</span>'; }).join('');
    var mk = Object.keys(pos).map(function (id) {
      var e = MOA.idx.equipment[id], st = eqStatus(e), c = pos[id];
      var col = { ok: ['var(--ok-bg)', 'var(--ok-fg)'], warn: ['var(--warn-bg)', 'var(--warn-fg)'], bad: ['var(--bad-bg)', 'var(--bad-fg)'], none: ['var(--none-bg)', 'var(--none-fg)'] }[st.tone];
      var ico = { ok: '<path d="M3.4 6.2 5.2 8 8.8 4.2"/>', late: '<circle cx="6" cy="6" r="3.6"/><path d="M6 4.2V6l1.2.8"/>', missing: '<circle cx="6" cy="6" r="3.6"/><path d="M3.5 8.5 8.5 3.5"/>', error: '<path d="M6 2.2 9.8 9H2.2z"/><path d="M6 5v1.6"/>', crit: '<path d="M6 2.2 9.8 9H2.2z"/><path d="M6 5v1.6"/>', warn: '<path d="M6 3v3.6M6 8.6v.1"/>' }[st.ic] || '';
      return '<button type="button" class="mk" data-mk="' + id + '" style="left:' + (c.x / 10) + '%;top:' + (c.y / 5.2) + '%" aria-pressed="' + (sel === id) + '" aria-label="' + esc(e.name + ', ' + st.text) + '"><span class="dot" style="background:' + col[0] + ';color:' + col[1] + '"><svg viewBox="0 0 12 12" aria-hidden="true">' + ico + '</svg></span><span class="mlab">' + esc(e.name.replace('공기질 센서 ', '')) + '</span></button>';
    }).join('');
    return '<div class="plan-scroll"><div class="plan-wrap">' + svg + mk + '</div></div>';
  }
  function eqSummary(e, compact) {
    if (!e) return '<p class="text">평면도에서 설비 표식을 누르면 상태와 주요 값이 여기에 나옵니다.</p>';
    var st = eqStatus(e), t = MOA.now();
    var vals = kpiPoints(e).map(function (p) { var ps = MOA.pointState(p, t); return '<dt>' + esc(p.name) + '</dt><dd><span class="num' + (ps.q === 'late' ? ' muted' : '') + '">' + (ps.value != null ? esc(MOA.fmtValue(p, ps.value)) + ' ' + esc(MOA.unitOf(p)) : '—') + '</span> ' + UI.qBadge(ps) + '</dd>'; }).join('');
    return '<div class="title-line" style="gap:8px 12px"><h3 style="font-size:16px;line-height:24px;font-weight:600">' + esc(e.name) + '</h3>' + eqBadge(st) + '</div><p class="meta" style="margin:4px 0 8px">' + esc(MOA.idx.spaces[e.space].name + ' · ' + st.summary) + '</p>' +
      '<dl class="dl' + (compact ? '' : ' dl-side') + '">' + vals + (st.active.length ? '<dt>처리 중 경보</dt><dd>' + st.active.map(function (a) { return '<a class="text-link" href="#/alarms/' + a.id + '">' + esc(a.id) + '</a>'; }).join(' ') + '</dd>' : '') + '</dl>' +
      '<div class="btn-row" style="margin-top:16px"><a class="btn primary" href="#/equipment/' + e.id + '">설비 상세</a></div>';
  }
  function floorStat(site, f) {
    var eqs = floorEquip(site, f.id), bad = eqs.filter(function (e) { return eqStatus(e).tone !== 'ok'; }).length;
    return { n: eqs.length, bad: bad };
  }
  function spaceView(params, q, siteNav) {
    var v = V('space'), site = q.site || v.site || (MOA.state.prefs.site !== 'all' ? MOA.state.prefs.site : 'HB-UG');
    if (!MOA.idx.sites[site]) site = 'HB-UG';
    var S = MOA.idx.sites[site];
    var floor = (v.floorBySite || {})[site] || S.floors.slice().sort(function (a, b) { return floorStat(site, b).bad - floorStat(site, a).bad; })[0].id;
    if (!PLANS[site + '|' + floor]) floor = S.floors[0].id;
    var eqs = floorEquip(site, floor), sel = v.sel && eqs.some(function (e) { return e.id === v.sel; }) ? v.sel : null;
    if (!sel && v.sel !== false) { var firstBad = eqs.filter(function (e) { return eqStatus(e).tone !== 'ok'; })[0]; sel = firstBad ? firstBad.id : null; }
    var selE = sel ? MOA.idx.equipment[sel] : null;
    var siteEq = MOA.state.equipment.filter(function (e) { return MOA.eqSite(e) === site; });
    var siteBad = siteEq.filter(function (e) { return eqStatus(e).tone !== 'ok'; }).length;
    var head = (siteNav ? '<a class="back" href="#/site/' + site + '">' + UI.i16('left') + esc(S.short) + ' 요약</a>' : '') + '<div class="head-row"><h1>공간</h1><span class="stamp">' + esc(S.name) + ' · 설비 ' + siteEq.length + '대 · 이상 ' + siteBad + '대</span></div>';
    var siteSel = '<div class="fixed">' + UI.select('vsite', MOA.state.sites.map(function (s) { return [s.id, s.name]; }), site, 'aria-label="현장" data-focus="vsite"') + '</div>';
    var legend = '<div class="chart-legend" aria-label="표식 색">' + [['ok', '정상', 'ok'], ['warn', '주의 경보·지연', 'late'], ['bad', '긴급 경보·오류', 'error'], ['none', '미수신', 'missing']].map(function (x) { return '<span class="k">' + UI.badge(x[0], x[1], x[2]).replace('data-m="badge" ', '') + '</span>'; }).join('') + '</div>';
    var floorName = S.floors.find(function (f) { return f.id === floor; }).name;
    // 층 선택(누르면 층 전환) + 평면 + 오른쪽 '선택한 설비' 320
    var body = '<div class="toolbar">' + siteSel + '</div>' +
      '<div class="floor-pick" role="group" aria-labelledby="fl-lab"><p class="meta" id="fl-lab">층 선택</p><div class="floor-row" style="grid-template-columns:repeat(' + S.floors.length + ',minmax(0,1fr))">' + S.floors.map(function (f) { var fs = floorStat(site, f), on = f.id === floor; return '<button type="button" class="floor-btn" data-floor="' + f.id + '" aria-pressed="' + on + '"><span class="fl">' + esc(f.name) + '</span><span class="fv">이상 <b class="num">' + fs.bad + '</b><span class="muted"> / 설비 ' + fs.n + '대</span></span></button>'; }).join('') + '</div></div>' +
      '<div class="split s-320 sp-main"><section><div class="sec-head"><h2>평면도 · ' + esc(floorName) + '</h2>' + legend + '</div><hr class="hr"><div class="sec-body">' + planHTML(site, floor, sel) + '</div></section>' +
      '<aside id="sp-sum" aria-live="polite"><div class="sec-head"><h2>선택한 설비</h2></div><hr class="hr"><div class="sec-body">' + eqSummary(selE, true) + '</div></aside></div>';
    var html = head + body;
    return { title: '공간', nav: 'space', html: html, after: function (el) {
      var setFloor = function (f) { var x = V('space'); x.floorBySite = x.floorBySite || {}; x.floorBySite[site] = f; x.sel = null; UI.rerender(); };
      var vs = el.querySelector('select[name=vsite]'); if (vs) vs.addEventListener('change', function () { if (siteNav) location.hash = '#/space?site=' + vs.value; else { V('space').site = vs.value; V('space').sel = null; UI.rerender(); } });
      UI.$$('[data-floor]', el).forEach(function (b) { b.addEventListener('click', function () { setFloor(b.getAttribute('data-floor')); }); });
      var pick = function (id) { V('space').sel = (V('space').sel === id || (V('space').sel == null && sel === id)) ? false : id; UI.rerender(); };
      UI.$$('[data-mk]', el).forEach(function (b) { b.addEventListener('click', function () { pick(b.getAttribute('data-mk')); }); });
    } };
  }
  R('/space', function (params, q) { return spaceView(params, q, !!q.site); });

  R('/site/:id', function (params) {
    var S = MOA.idx.sites[params.id]; if (!S) return UI.notFound();
    var site = S.id, c = MOA.counts(site), t = MOA.now();
    var open = MOA.alarmsFiltered(site).filter(function (a) { return a.status !== 'resolved'; });
    var ORD = { 'new': 0, ack: 1, action: 2 };
    open.sort(function (a, b) { return ORD[a.status] - ORD[b.status] || b.occurred - a.occurred; });
    var eqs = MOA.equipmentFiltered(site), bad = eqs.filter(function (e) { return eqStatus(e).tone !== 'ok'; });
    var nSp = MOA.state.spaces.filter(function (x) { return x.site === site; }).length;
    var kpi = function (lab, val, sub) { return '<div class="stat"><div class="lab">' + lab + '</div><div class="val">' + val + '</div><div class="chg">' + sub + '</div></div>'; };
    var eqRows = eqs.slice().sort(function (a, b) { var r = { bad: 0, warn: 1, none: 2, ok: 3 }; return r[eqStatus(a).tone] - r[eqStatus(b).tone]; }).map(function (e) {
      var st = eqStatus(e), p = kpiPoints(e)[0], ps = MOA.pointState(p, t);
      return '<tr data-href="#/equipment/' + e.id + '"><td class="cell-a"><a href="#/equipment/' + e.id + '"><span class="cell-flex">' + UI.eqCircle(e) + esc(e.name) + '</span></a></td><td class="muted">' + esc(MOA.idx.spaces[e.space].name) + '</td><td class="num">' + esc(p.name) + ' ' + (ps.value != null ? esc(MOA.fmtValue(p, ps.value) + (MOA.unitOf(p) ? ' ' + MOA.unitOf(p) : '')) : '—') + '</td><td>' + eqBadge(st) + '</td></tr>';
    }).join('');
    var html = '<div class="head-row"><h1>' + esc(S.name) + '</h1><span class="stamp num" data-live="clock">기준 시각 ' + MOA.fmtDT(t) + '</span></div>' +
      '<p class="meta" style="margin-top:4px">층 ' + S.floors.length + ' · 공간 ' + nSp + ' · 설비 ' + eqs.length + '대 · 계약 전력 ' + S.contract + ' kW</p>' +
      '<div class="stats c4 compact">' +
      kpi('미확인 경보', c.alarmNew, c.alarmCrit ? UI.badge('bad', '긴급 ' + c.alarmCrit, 'crit') : UI.badge('ok', '긴급 0', 'ok')) +
      kpi('확인·조치 중 경보', c.alarmAck + c.alarmAction, '<span class="muted">오늘 해제 ' + c.resolvedToday + '건</span>') +
      kpi('이상 설비', bad.length + '<small>/' + eqs.length + '</small>', '<span class="muted">경보·미수신·오류가 있는 설비</span>') +
      kpi('미수신·오류 포인트', (c.q.missing + c.q.error) + '<small>/' + c.points + '</small>', UI.badge('warn', '지연 ' + c.q.late, 'late')) +
      '</div>' +
      '<div class="sub-row" style="margin-top:56px"><h2>처리할 경보 <span class="muted num">' + open.length + '건</span></h2><a class="text-link" href="#/alarms">경보 전체 보기</a></div>' +
      '<div class="tbl-wrap"><div class="tbl-in"><table class="tbl">' + ALARM_HEAD + '<tbody>' + (open.length ? open.map(function (a) { return alarmRow(a, t); }).join('') : '<tr class="empty-row"><td colspan="7">이 현장에 처리할 경보가 없습니다</td></tr>') + '</tbody></table></div></div>' +
      '<div class="sub-row" style="margin-top:56px"><h2>설비 상태 <span class="muted num">' + eqs.length + '대</span></h2><a class="text-link" href="#/space?site=' + site + '">평면도 보기</a></div>' +
      '<div class="tbl-wrap"><div class="tbl-in"><table class="tbl"><thead><tr><th>설비</th><th>공간</th><th>주요 값</th><th>상태</th></tr></thead><tbody>' + eqRows + '</tbody></table></div></div>' +
      '<h2 style="margin-top:56px">원본 수집</h2>' +
      '<div class="tbl-wrap"><div class="tbl-in"><table class="tbl">' + SRC_HEAD + '<tbody>' + srcRowsHTML(MOA.sourcesFiltered(site), site, t) + '</tbody></table></div></div>';
    return { title: S.name, nav: 'site:' + site, html: html };
  });

  // ---------- 도움말 ----------
  R('/help', function () {
    var ex = { ok: { q: 'ok', badge: '수신 정상' }, late: { q: 'late', badge: '지연 7분' }, missing: { q: 'missing', badge: '미수신' }, error: { q: 'error', badge: '오류 Q-12' }, stop: { q: 'missing', badge: '미수신', stopped: true } };
    var rows = [
      ['ok', '마지막 수신이 수집 주기×2 이내', '값 + 단위', '24.6 ℃'],
      ['late', '수집 주기×2 초과 ~ 15분', '회색 마지막 값 + "n분 전 값"', '1,014 ppm · 11분 전 값'],
      ['missing', '15분 넘게 안 들어옴 또는 한 번도 안 들어옴', '"—" + 마지막 수신 시각 또는 "수신 기록 없음"', '— · 수신 기록 없음'],
      ['error', '품질코드 Bad 또는 유효 범위 밖 값', '"—" + 원인', '— · 범위 밖 값 812.0 ℃'],
      ['stop', '원본 연결 실패 또는 수집 중지', '하위 포인트 "—" + "원본 중단(원본 이름)"', '— · 원본 중단(환기 Modbus 게이트웨이)']
    ];
    var html = '<h1>도움말</h1><p class="text" style="margin-top:8px">관제 화면의 값은 0이나 정상 값으로 대신 채우지 않습니다. 값이 없거나 믿을 수 없으면 아래처럼 표시합니다.</p>' +
      '<h2 style="margin-top:40px">데이터 상태</h2><div class="tbl-wrap"><div class="tbl-in"><table class="tbl"><thead><tr><th>상태</th><th>기준</th><th>값 칸 표시</th><th>예</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td>' + UI.qBadge(ex[r[0]]) + '</td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td><td class="muted num">' + esc(r[3]) + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div class="dl-sec"><h2>경보 처리 단계</h2><hr class="hr"><dl class="dl"><dt>1. 발생</dt><dd>값이 기준을 넘거나 원본 연결이 끊기면 시스템이 경보를 만듭니다. 상태 미확인.</dd><dt>2. 확인</dt><dd>경보 상세에서 [확인]을 누르면 처리자·시각이 기록됩니다.</dd><dt>3. 조치</dt><dd>조치 유형(현장 점검·설정 변경·원본 점검·기타)과 내용을 적고 [조치 저장]. 내용은 필수입니다.</dd><dt>4. 해제</dt><dd>값이 돌아온 것을 보고 [해제]. 네 단계 모두 운영 이력에 시각 순서대로 남습니다.</dd></dl></div>' +
      '<div class="dl-sec"><h2>표기</h2><hr class="hr"><dl class="dl"><dt>시각</dt><dd>한국 표준시(KST), 24시간 표기 2026-12-28 14:05. 원본 시각(UTC 등)은 저장할 때 통일합니다.</dd><dt>역할</dt><dd>관리자 — 모든 화면 / 운영자 — 관제 화면과 경보 처리 / 조회자 — 관제 화면 보기만</dd></dl></div>';
    return { title: '도움말', nav: 'help', html: html };
  });

  R('/me', function () { return UI.meView(); });

  // 경보·포인트 값 실시간 갱신(이력·조작은 그대로 두고 숫자만 바뀐다)
  document.addEventListener('DOMContentLoaded', function () { UI.start(); });
})(window);
