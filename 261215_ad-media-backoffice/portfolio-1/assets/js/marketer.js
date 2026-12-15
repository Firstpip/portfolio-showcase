/* 마케터 화면: 통합 대시보드 · 고객사 분석 · 고객사별 보고서 · 내 매체 계정 · 로그인 */
(function (W) {
  'use strict';
  var D = W.D, U = W.U, $ = U.$, $$ = U.$$, esc = U.esc;
  var NAV = [
    { id: 'dashboard', name: '통합 대시보드', icon: 'grid' }, { id: 'clients', name: '고객사 분석', icon: 'bars' },
    { id: 'reports', name: '고객사별 보고서', icon: 'doc' }, { id: 'accounts', name: '내 매체 계정', icon: 'key' }
  ];
  var shellOn = false;
  function ensureShell() {
    if (shellOn) return;
    U.shell({ page: 'index', nav: NAV, sectionTitle: '담당 고객사' });
    $('#sb-sub').innerHTML = D.CLIENTS.filter(function (c) { return c.owner === D.ME; }).map(function (c) {
      return '<a class="sb-item" href="#/clients/' + c.id + '"><span class="label">' + c.name + '</span></a>';
    }).join('');
    shellOn = true;
  }
  function view(screen, html) { var v = $('#view'); v.innerHTML = '<div data-screen="' + screen + '">' + html + '</div>'; return v.firstChild; }
  function myAccounts() { return D.accounts().filter(function (a) { return a.owner === D.ME; }); }
  function lastAt(acc, jobs) {
    var j = (jobs || D.jobs()).filter(function (x) { return x.acc === acc.id; })[0];
    if (!j) return '—';
    if (j.status === 'success') return '2026.12.15 ' + j.start.slice(0, 5);
    if (j.status === 'failed') return '2026.12.14 06:01';
    return '—';
  }
  function jobOf(acc) { return D.jobs().filter(function (x) { return x.acc === acc.id; })[0]; }
  function periodLabel(p) { var r = D.PERIODS[p]; return r.from === r.to ? D.dayStr(r.from) : D.dayStr(r.from) + ' ~ ' + D.dayStr(r.to); }

  /* ── M1 통합 대시보드 ───────────── */
  function dashboard() {
    ensureShell(); U.setNav('dashboard');
    var period = D.sget('period', '7d'), media = D.sget('media', 'all');
    var root = view('dashboard',
      '<div class="title-row"><h1 class="h1">통합 대시보드</h1><div class="actions"><button type="button" class="btn btn-dark" data-primary>' + U.ico('plus', 'ico-16') + '보고서 만들기</button></div></div>' +
      '<div class="sec-head" style="margin-top:32px"><div><h2 class="h2">성과 요약</h2><p class="sub" data-last-collect>' + D.DATA_DAY + ' 데이터까지 · 마지막 수집 ' + D.lastCollect() + '</p></div><div class="ctrls">' +
      U.select('id="dash-media" data-media', [['all', '전체 매체'], ['naver', '네이버'], ['google', '구글'], ['meta', '메타']], media, '매체') +
      U.select('id="dash-period" data-period', [['yesterday', '어제'], ['7d', '최근 7일'], ['30d', '최근 30일'], ['month', '이번 달']], period, '기간') + '</div></div>' +
      '<div class="stats" data-stats></div><section class="chart-sec" data-trend></section>' +
      '<section class="sec"><div class="sec-head"><div><h2 class="h2">고객사별 성과</h2><p class="sub" data-table-sub></p></div></div><div data-client-table-host></div></section>');
    var accs = function () { return D.accounts().filter(function (a) { return media === 'all' || a.media === media; }); };
    var trend = U.trendSection($('[data-trend]', root), {
      id: 'dash', title: '매체별 추이', accs: function () { return D.accounts(); }, range: function () { return D.PERIODS[period]; }, prevRange: function () { return D.PERIODS[period]; },
      focus: function () { return media; }, subtitle: function () { return D.PERIODS[period].name + ' · ' + periodLabel(period) + ' · 고객사 전체'; }
    });
    function stats(loading) {
      var p = D.PERIODS[period], cur = D.sum(accs(), p.from, p.to), prev = D.sum(accs(), p.pf, p.pt);
      var defs = [['spend', '광고비'], ['revenue', '매출'], ['roas', 'ROAS'], ['conv', '전환']];
      $('[data-stats]', root).innerHTML = defs.map(function (d) {
        return '<div data-stat-cell><hr class="hr"><div class="stat-name">' + d[1] + '</div><div class="stat-val" data-stat="' + d[0] + '">' + (loading ? '<span class="skel" aria-label="불러오는 중"></span>' : D.fmtMetric(d[0], cur[d[0]])) + '</div>' +
          '<div class="stat-foot">' + (loading ? '<span class="badge">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span>' : U.deltaBadge(D.delta(cur[d[0]], prev[d[0]]))) + '<span class="muted">이전 기간 대비</span></div></div>';
      }).join('');
    }
    function table() {
      var p = D.PERIODS[period], jobs = D.jobs(), all = D.accounts();
      $('[data-table-sub]', root).textContent = D.PERIODS[period].name + ' · ' + (media === 'all' ? '전체 매체' : D.MEDIA_NAME[media]) + ' · 매출 많은 순';
      var rows = D.CLIENTS.map(function (c) {
        var ca = all.filter(function (a) { return a.client === c.id && (media === 'all' || a.media === media); });
        var t = D.sum(ca, p.from, p.to), fails = ca.filter(function (a) { var j = jobs.filter(function (x) { return x.acc === a.id; })[0]; return j && j.status === 'failed'; }).length;
        return { c: c, t: t, n: ca.length, fails: fails };
      }).filter(function (r) { return r.n; }).sort(function (a, b) { return b.t.revenue - a.t.revenue; });
      $('[data-client-table-host]', root).innerHTML = '<div class="tbl-wrap"><div class="tbl-in"><table data-client-table><thead><tr><th>고객사</th><th>담당 마케터</th><th class="r">광고비</th><th class="r">매출</th><th class="r">ROAS</th><th>마지막 수집</th></tr></thead><tbody>' +
        rows.map(function (r) {
          var href = '#/clients/' + r.c.id;
          return '<tr class="rowlink" data-client-row="' + r.c.id + '"><td>' + U.cellLink(href, true, r.c.name + ' 분석 보기') + '<span class="who"><img class="av24" src="' + r.c.img + '" alt="">' + r.c.name + '</span></td>' +
            '<td>' + U.cellLink(href) + D.PEOPLE[r.c.owner].name + '</td><td class="r">' + U.cellLink(href) + D.won(r.t.spend) + '</td><td class="r">' + U.cellLink(href) + D.won(r.t.revenue) + '</td><td class="r">' + U.cellLink(href) + D.pct(r.t.roas, 0) + '</td>' +
            '<td class="dim">' + U.cellLink(href) + (r.fails ? '<span class="who">2026.12.15 06:00 ' + '<span class="badge b-fail">' + U.ico('alert', 'ico-16') + '실패 ' + r.fails + '건</span></span>' : D.lastCollect()) + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';
    }
    function all(loading) { stats(loading); table(); trend.redraw(); }
    stats(false); table();
    $('[data-period]', root).addEventListener('change', function () { period = this.value; D.sset('period', period); stats(true); setTimeout(function () { all(false); }, 300); });
    $('[data-media]', root).addEventListener('change', function () { media = this.value; D.sset('media', media); all(false); });
    $('[data-primary]', root).addEventListener('click', function () { reportModal(); });
  }

  /* ── M2 고객사 분석 ───────────── */
  var KPI = ['roas', 'cpa', 'ctr', 'cvr'];
  function metricDef(id) { return D.metrics().filter(function (m) { return m.id === id; })[0]; }
  function tipHtml(id) { var m = metricDef(id); return '<b>' + esc(m.name) + '</b><code>' + esc(m.formula) + '</code><br>단위 ' + esc(m.unit) + ' · 소수 ' + m.dp + '자리'; }
  var PERIOD_OPTS = [['yesterday', '어제'], ['7d', '최근 7일'], ['30d', '최근 30일'], ['month', '이번 달']];
  /* 고객사 분석 첫 화면: 고객사 비교 목록 (원본 행사 목록 행 배치) */
  function clientsOverview() {
    ensureShell(); U.setNav('clients');
    var period = D.sget('period', '7d'), scope = D.sget('clientScope', 'mine'), sort = 'revenue';
    var root = view('clients',
      '<div class="title-row"><div><h1 class="h1">고객사 분석</h1><p class="sub" style="margin-top:4px" data-ov-sub></p></div><div class="actions">' +
      U.select('id="ov-scope" data-client-scope', [['mine', '내 담당 고객사'], ['all', '전체 고객사']], scope, '고객사 범위') +
      U.select('id="ov-period" data-overview-period', PERIOD_OPTS, period, '기간') + '</div></div>' +
      '<div class="sec-head" style="margin-top:32px"><div><h2 class="h2">고객사 비교</h2><p class="sub" data-ov-note></p></div><div class="ctrls">' +
      U.select('id="ov-sort" data-overview-sort', [['revenue', '매출 많은 순'], ['roas', 'ROAS 높은 순'], ['spend', '광고비 많은 순'], ['conv', '전환 많은 순']], sort, '정렬') + '</div></div>' +
      '<div data-overview></div>');
    function render() {
      var p = D.PERIODS[period], jobs = D.jobs(), all = D.accounts();
      var list = D.CLIENTS.filter(function (c) { return scope === 'all' || c.owner === D.ME; }).map(function (c) {
        var ca = all.filter(function (a) { return a.client === c.id; });
        var fails = ca.filter(function (a) { var j = jobs.filter(function (x) { return x.acc === a.id; })[0]; return j && j.status === 'failed'; }).length;
        var t = D.sum(ca, p.from, p.to), prev = D.sum(ca, p.pf, p.pt);
        return { c: c, n: ca.length, fails: fails, t: t, d: D.delta(t.revenue, prev.revenue) };
      }).sort(function (a, b) { return b.t[sort] - a.t[sort]; });
      $('[data-ov-sub]', root).textContent = (scope === 'all' ? '전체 고객사 ' : '윤서진 담당 고객사 ') + list.length + '곳 · ' + D.PERIODS[period].name + ' ' + periodLabel(period);
      $('[data-ov-note]', root).textContent = D.DATA_DAY + ' 데이터까지 · 행을 누르면 고객사별 상세 분석';
      $('[data-overview]', root).innerHTML = '<div class="ov-head d-only" aria-hidden="true"><span></span><span>고객사</span><span class="r">광고비</span><span class="r">매출</span><span class="r">ROAS</span><span class="r">전환</span></div>' +
        '<ul class="ov-list">' + list.map(function (r) {
          var st = r.fails ? '<span class="badge b-fail">' + U.ico('alert', 'ico-16') + '실패 ' + r.fails + '건</span>' : '<span class="badge b-ok">' + U.ico('ok', 'ico-16') + '수집 정상</span>';
          return '<li><a class="ov-row" href="#/clients/' + r.c.id + '" data-overview-row="' + r.c.id + '"><span class="ov-id"><img class="ov-thumb" src="' + r.c.img + '" alt="">' +
            '<span class="ov-name"><span class="ov-title">' + r.c.name + '</span><span class="ov-meta">' + r.c.biz + ' · 담당 ' + D.PEOPLE[r.c.owner].name + ' · 계정 ' + r.n + '개</span><span class="ov-badges">' + st + '</span></span></span>' +
            '<span class="ov-num"><small>광고비</small>' + D.won(r.t.spend) + '</span>' +
            '<span class="ov-num"><small>매출</small><b>' + D.won(r.t.revenue) + '</b><span class="ov-delta">' + U.deltaBadge(r.d) + '</span></span>' +
            '<span class="ov-num"><small>ROAS</small>' + (r.t.spend ? D.pct(r.t.roas, 0) : '—') + '</span>' +
            '<span class="ov-num"><small>전환</small>' + D.int(r.t.conv) + '건</span></a></li>';
        }).join('') + '</ul>';
    }
    render();
    $('[data-client-scope]', root).addEventListener('change', function () { scope = this.value; D.sset('clientScope', scope); render(); });
    $('[data-overview-period]', root).addEventListener('change', function () { period = this.value; D.sset('period', period); render(); });
    $('[data-overview-sort]', root).addEventListener('change', function () { sort = this.value; render(); });
  }
  function clients(args) {
    if (!args[0]) { clientsOverview(); return; }
    ensureShell(); U.setNav('clients');
    var c = D.client(args[0]) || D.client(D.sget('client', 'barunchan')) || D.CLIENTS[0];
    D.sset('client', c.id);
    $$('#sb-sub a').forEach(function (a) { if (a.getAttribute('href') === '#/clients/' + c.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var period = D.sget('period', '7d'), accFilter = 'all';
    var accsAll = D.accounts().filter(function (a) { return a.client === c.id; }), jobs = D.jobs();
    var fails = accsAll.filter(function (a) { var j = jobs.filter(function (x) { return x.acc === a.id; })[0]; return j && j.status === 'failed'; }).length;
    var root = view('clients',
      '<div class="crumb-row"><nav class="crumbs" aria-label="현재 위치"><a class="back" href="#/clients" data-crumb-parent>고객사 분석</a><span class="crumb-sep" aria-hidden="true">' + U.ico('chevR', 'ico-16') + '</span><span class="crumb-cur" aria-current="page">' + c.name + '</span></nav>' +
      U.select('id="client-pick" data-client-select', D.CLIENTS.map(function (x) { return [x.id, x.name]; }), c.id, '고객사 바꾸기') + '</div>' +
      '<div class="detail-head"><div class="detail-id"><img class="thumb" src="' + c.img + '" alt="' + esc(c.name + ' 대표 상품 사진') + '"><div><div class="detail-title"><h1 class="h1">' + c.name + '</h1>' +
      (fails ? '<span class="badge b-fail">' + U.ico('alert', 'ico-16') + '일부 실패</span>' : '<span class="badge b-ok">' + U.ico('ok', 'ico-16') + '수집 정상</span>') + '</div>' +
      '<p class="detail-meta">' + c.biz + ' · 담당 ' + D.PEOPLE[c.owner].name + ' · 매체 계정 ' + accsAll.length + '개 · 계약 ' + c.since + '~</p></div></div>' +
      '<div class="actions" style="display:flex;gap:16px"><button type="button" class="btn" data-metric-defs>지표 정의</button><button type="button" class="btn btn-dark" data-primary>보고서 만들기</button></div></div>' +
      '<div class="sec-head" style="margin-top:40px"><div><h2 class="h2">내부 기준 지표</h2><p class="sub" data-kpi-sub></p></div><div class="ctrls">' +
      U.select('id="client-acc" data-account-filter', [['all', '전체 계정 (' + accsAll.length + ')']].concat(accsAll.map(function (a) { return [a.id, D.MEDIA_NAME[a.media] + ' · ' + a.acct]; })), 'all', '매체 계정') +
      U.select('id="client-period" data-client-period', [['yesterday', '어제'], ['7d', '최근 7일'], ['30d', '최근 30일'], ['month', '이번 달']], period, '기간') + '</div></div>' +
      '<div class="stats" data-kpis></div><section class="chart-sec" data-trend></section>' +
      '<section class="sec"><h2 class="h2">지표별 매체 비교</h2><div data-matrix></div></section>' +
      '<section class="sec"><h2 class="h2">매체 계정별 성과</h2><div data-acc-table></div></section>');
    var accs = function () { return accsAll.filter(function (a) { return accFilter === 'all' || a.id === accFilter; }); };
    var trend = U.trendSection($('[data-trend]', root), {
      id: 'client', title: '일자별 추이', metric: 'revenue', accs: accs, range: function () { return D.PERIODS[period]; }, prevRange: function () { return D.PERIODS[period]; },
      focus: function () { return 'all'; }, subtitle: function () { return c.name + ' · ' + D.PERIODS[period].name + ' · ' + periodLabel(period); }
    });
    function render() {
      var p = D.PERIODS[period], cur = D.sum(accs(), p.from, p.to), prev = D.sum(accs(), p.pf, p.pt);
      $('[data-kpi-sub]', root).textContent = D.PERIODS[period].name + ' · ' + (accFilter === 'all' ? '전체 계정' : D.MEDIA_NAME[D.account(accFilter).media] + ' ' + D.account(accFilter).acct) + ' · ' + D.DATA_DAY + ' 데이터까지';
      $('[data-kpis]', root).innerHTML = KPI.map(function (k) {
        var m = metricDef(k), d = D.delta(cur[k], prev[k]), good = k === 'cpa' ? -d : d;
        var badge = d === null || !isFinite(d) ? '<span class="badge">—</span>' : '<span class="badge ' + (good >= 0 ? 'b-up' : 'b-down') + '">' + (d >= 0 ? '+' : '') + d.toFixed(1) + '%</span>';
        return '<div data-stat-cell><hr class="hr"><div class="stat-name">' + m.name + '<button type="button" class="info-btn" data-tip="' + k + '" aria-label="' + m.name + ' 계산식 보기">' + U.ico('info', 'ico-16') + '</button></div><div class="stat-val" data-stat="' + k + '">' + D.fmtMetric(k, cur[k]) + '</div><div class="stat-foot">' + badge + '<span class="muted">이전 기간 대비</span></div></div>';
      }).join('');
      U.bindTips($('[data-kpis]', root), tipHtml);
      var cols = D.MEDIA_ORDER.filter(function (m) { return accs().some(function (a) { return a.media === m; }); });
      var per = {}; cols.forEach(function (m) { per[m] = D.sum(accs().filter(function (a) { return a.media === m; }), p.from, p.to); });
      $('[data-matrix]', root).innerHTML = '<div class="tbl-wrap"><div class="tbl-in"><table><thead><tr><th>지표</th>' + cols.map(function (m) { return '<th class="r">' + D.MEDIA_NAME[m] + '</th>'; }).join('') + '<th class="r">합계</th></tr></thead><tbody>' +
        D.metrics().map(function (m) { return '<tr><td><span class="who">' + m.name + '<button type="button" class="info-btn" style="margin:-12px -12px -12px -14px" data-tip="' + m.id + '" aria-label="' + m.name + ' 계산식 보기">' + U.ico('info', 'ico-16') + '</button></span></td>' + cols.map(function (x) { return '<td class="r">' + D.fmtMetric(m.id, per[x][m.id]) + '</td>'; }).join('') + '<td class="r" style="font-weight:600">' + D.fmtMetric(m.id, cur[m.id]) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
      U.bindTips($('[data-matrix]', root), tipHtml);
      var jobs2 = D.jobs();
      $('[data-acc-table]', root).innerHTML = '<div class="tbl-wrap"><div class="tbl-in"><table><thead><tr><th>계정 ID</th><th>매체</th><th>등록 마케터</th><th class="r">광고비</th><th class="r">전환</th><th class="r">ROAS</th><th>마지막 수집</th></tr></thead><tbody>' +
        accs().map(function (a) {
          var t = D.sum([a], p.from, p.to), j = jobs2.filter(function (x) { return x.acc === a.id; })[0], pr = D.PEOPLE[a.owner];
          return '<tr><td>' + a.acct + '</td><td>' + D.MEDIA_NAME[a.media] + '</td><td><span class="who"><img class="av24" src="' + pr.img + '" alt="">' + pr.name + '</span></td><td class="r">' + D.won(t.spend) + '</td><td class="r">' + D.int(t.conv) + '건</td><td class="r">' + (t.spend ? D.pct(t.roas, 0) : '—') + '</td><td>' +
            (j ? (j.status === 'success' ? '<span class="who">' + lastAt(a, jobs2) + U.status('success') + '</span>' : U.status(j.status)) : '—') + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';
    }
    render();
    $('[data-client-select]', root).addEventListener('change', function () { location.hash = '#/clients/' + this.value; });
    $('[data-account-filter]', root).addEventListener('change', function () { accFilter = this.value; render(); trend.redraw(); });
    $('[data-client-period]', root).addEventListener('change', function () { period = this.value; D.sset('period', period); render(); trend.redraw(); });
    $('[data-primary]', root).addEventListener('click', function () { reportModal(c.id); });
    $('[data-metric-defs]', root).addEventListener('click', metricDefsModal);
  }
  function metricDefsModal() {
    U.modal('<h2 class="modal-title" id="dlg-t">지표 정의</h2><p class="modal-desc">고객사 내부 기준 지표 10개의 계산식입니다. 관리자 화면 ‘지표·매체 설정’과 같은 정의를 씁니다.</p>' +
      '<dl class="dl">' + D.metrics().map(function (m) { return '<dt>' + m.name + ' <span class="muted">(' + m.unit + ')</span></dt><dd>' + esc(m.formula) + '</dd>'; }).join('') + '</dl>' +
      '<div class="modal-actions"><button class="btn btn-dark" type="button" data-close>닫기</button></div>', { wide: true });
  }

  /* ── M3 보고서 ───────────── */
  function reports() { return D.load('reports', D.REPORTS_SEED); }
  function reportTitle(r) {
    var c = D.client(r.client), f = r.from.split('.'), t = r.to.split('.');
    var full = f[2] === '01' && f[1] === t[1] && +t[2] === new Date(Date.UTC(+t[0], +t[1], 0)).getUTCDate();
    return c.name + ' · ' + (full ? f[0] + '년 ' + (+f[1]) + '월 매출 보고서' : r.from + ' ~ ' + r.to + ' 매출 보고서');
  }
  var ITEMS = [['summary', '요약 지표'], ['media', '매체별 성과'], ['trend', '일자별 추이'], ['comment', '담당 마케터 의견']];
  function reportModal(clientId) {
    var dlg = U.modal('<h2 class="modal-title" id="dlg-t">보고서 만들기</h2><p class="modal-desc">고객사와 기간을 고르면 수집된 데이터로 보고서 미리보기를 만듭니다.</p><div class="modal-body">' +
      '<div class="field"><label class="label" for="rp-client">고객사</label>' + U.select('id="rp-client" data-report-client', [['', '고객사 선택']].concat(D.CLIENTS.map(function (c) { return [c.id, c.name]; })), clientId || '') + '<p class="err" data-err-client></p></div>' +
      '<div class="field"><label class="label" for="rp-period">기간</label>' + U.select('id="rp-period" data-report-period', [['lastmonth', '지난달 (2026.11.01 ~ 2026.11.30)'], ['month', '이번 달 (2026.12.01 ~ 2026.12.14)'], ['30d', '최근 30일 (2026.11.15 ~ 2026.12.14)'], ['custom', '직접 입력']], 'lastmonth') +
      '<div data-custom hidden style="display:none;gap:12px;margin-top:8px"><span class="ctl" style="flex:1"><label class="sr" for="rp-from">시작일</label><input id="rp-from" type="date" min="2026-10-01" max="2026-12-14" value="2026-12-01"></span><span class="ctl" style="flex:1"><label class="sr" for="rp-to">종료일</label><input id="rp-to" type="date" min="2026-10-01" max="2026-12-14" value="2026-12-14"></span></div><p class="err" data-err-period></p></div>' +
      '<fieldset class="field" style="border:0;padding:0;margin:24px 0 0"><legend class="label" style="padding:0;margin-bottom:4px">포함 항목</legend><div class="grid2">' + ITEMS.map(function (it) { return U.checkbox('name="rp-item" value="' + it[0] + '"', true, it[1]); }).join('') + '</div><p class="err" data-err-items></p></fieldset>' +
      '</div><div class="modal-actions"><button class="btn btn-plain" type="button" data-close>취소</button><button class="btn btn-dark" type="button" data-report-next>미리보기</button></div>');
    var per = $('[data-report-period]', dlg), cust = $('[data-custom]', dlg), cl = $('[data-report-client]', dlg);
    per.addEventListener('change', function () { var on = per.value === 'custom'; cust.hidden = !on; cust.style.display = on ? 'flex' : 'none'; });
    cl.addEventListener('change', function () { $('[data-err-client]', dlg).innerHTML = ''; cl.parentNode.classList.remove('invalid'); });
    $$('input[name=rp-item]', dlg).forEach(function (x) { x.addEventListener('change', function () { $('[data-err-items]', dlg).innerHTML = ''; }); });
    $$('input[type=date]', dlg).forEach(function (x) { x.addEventListener('input', function () { $('[data-err-period]', dlg).innerHTML = ''; }); });
    $('[data-report-next]', dlg).addEventListener('click', function () {
      var ok = true, from, to;
      if (!cl.value) { ok = false; cl.parentNode.classList.add('invalid'); $('[data-err-client]', dlg).innerHTML = U.ico('alert', 'ico-16') + '<span>고객사를 선택하세요.</span>'; }
      var items = $$('input[name=rp-item]:checked', dlg).map(function (x) { return x.value; });
      if (!items.length) { ok = false; $('[data-err-items]', dlg).innerHTML = U.ico('alert', 'ico-16') + '<span>포함 항목을 하나 이상 고르세요.</span>'; }
      if (per.value === 'lastmonth') { from = '2026.11.01'; to = '2026.11.30'; }
      else if (per.value === 'month') { from = '2026.12.01'; to = D.DATA_DAY; }
      else if (per.value === '30d') { from = D.dayStr(D.LAST - 29); to = D.DATA_DAY; }
      else {
        from = $('#rp-from', dlg).value.replace(/-/g, '.'); to = $('#rp-to', dlg).value.replace(/-/g, '.');
        if (!from || !to || from > to) { ok = false; $('[data-err-period]', dlg).innerHTML = U.ico('alert', 'ico-16') + '<span>시작일이 종료일보다 늦습니다. 날짜를 다시 고르세요.</span>'; }
      }
      if (!ok) { var bad = $('.invalid select', dlg); bad && bad.focus(); return; }
      D.sset('draft', { id: 'draft', client: cl.value, from: from, to: to, items: items, author: D.ME, status: 'draft', comment: '', saved: '' });
      location.hash = '#/reports/draft';
    });
  }
  function badge(r) { return r.status === 'done' ? '<span class="badge b-ok">' + U.ico('ok', 'ico-16') + '작성 완료</span>' : '<span class="badge">초안</span>'; }
  function reportsList() {
    ensureShell(); U.setNav('reports');
    var q = '', sort = 'new';
    var root = view('reports',
      '<div class="title-row"><div class="title-main"><h1 class="h1">고객사별 보고서</h1><div class="search-row">' +
      '<span class="ctl has-lead search">' + U.ico('search', 'lead') + '<label class="sr" for="rp-q">보고서 검색</label><input id="rp-q" type="search" placeholder="고객사·보고서 이름 검색" data-report-search></span>' +
      U.select('id="rp-sort" data-report-sort', [['new', '최신순'], ['client', '고객사순']], 'new', '정렬') + '</div></div>' +
      '<div class="actions" style="align-self:flex-end"><button type="button" class="btn btn-dark" data-primary>보고서 만들기</button></div></div><div data-list></div>');
    function render() {
      var list = reports().filter(function (r) { return !q || reportTitle(r).indexOf(q) >= 0; });
      list.sort(sort === 'client' ? function (a, b) { return D.client(a.client).name.localeCompare(D.client(b.client).name, 'ko'); } : function (a, b) { return a.saved < b.saved ? 1 : -1; });
      $('[data-list]', root).innerHTML = list.length ? '<ul class="list">' + list.map(function (r) {
        var c = D.client(r.client), href = '#/reports/' + r.id;
        return '<li class="li" data-report-row="' + r.id + '"><a class="cell-link" href="' + href + '" aria-label="' + esc(reportTitle(r)) + ' 열기"></a><div class="li-main"><img class="thumb" src="' + c.img + '" alt=""><div><div class="li-title">' + esc(reportTitle(r)) + '</div>' +
          '<div class="li-meta">기간 ' + r.from + ' ~ ' + r.to + ' · 작성 ' + D.PEOPLE[r.author].name + '</div><div class="li-meta">' + (r.status === 'done' ? '저장 ' : '임시 저장 ') + r.saved + ' · 포함 ' + r.items.length + '개 항목</div><div class="m-only" style="margin-top:4px">' + badge(r) + '</div></div></div>' +
          '<div class="li-side"><span class="d-only">' + badge(r) + '</span>' +
          '<button type="button" class="icon-btn" data-row-menu="' + r.id + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(reportTitle(r)) + ' 더 보기">' + U.ico('dots', 'ico-16') + '</button></div></li>';
      }).join('') + '</ul>' : '<div class="list"><div class="empty"><p class="h2">“' + esc(q) + '”에 맞는 보고서가 없습니다</p><p>고객사 이름이나 연·월(예: 11월)로 검색해 보세요.</p><button type="button" class="btn" data-clear>검색어 지우기</button></div></div>';
      $$('[data-row-menu]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-row-menu');
          U.openMenu(b, [{ label: '미리보기', icon: 'eye', href: '#/reports/' + id }, { label: 'PDF 내보내기', icon: 'print', onClick: function () { location.hash = '#/reports/' + id; setTimeout(function () { W.print(); }, 300); } }, '-',
            { label: '삭제', icon: 'trash', danger: true, onClick: function () { delReport(id, render); } }], 'right');
        });
      });
      var cl = $('[data-clear]', root); cl && cl.addEventListener('click', function () { q = ''; $('[data-report-search]', root).value = ''; render(); $('[data-report-search]', root).focus(); });
    }
    render();
    $('[data-report-search]', root).addEventListener('input', function () { q = this.value.trim(); render(); });
    $('[data-report-sort]', root).addEventListener('change', function () { sort = this.value; render(); });
    $('[data-primary]', root).addEventListener('click', function () { reportModal(); });
  }
  function delReport(id, after) {
    var r = reports().filter(function (x) { return x.id === id; })[0];
    U.confirm({ title: '보고서를 삭제할까요?', desc: '“' + esc(reportTitle(r)) + '”를 목록에서 지웁니다. 수집된 데이터는 지워지지 않습니다.', ok: '삭제', onOk: function () {
      D.save('reports', reports().filter(function (x) { return x.id !== id; })); U.toast('보고서를 삭제했습니다'); after && after();
    } });
  }
  function reportView(args) {
    ensureShell(); U.setNav('reports');
    var id = args[0], isDraft = id === 'draft', r = isDraft ? D.sget('draft', null) : reports().filter(function (x) { return x.id === id; })[0];
    if (!r) { view('report', '<a class="back" href="#/reports">' + U.ico('chevL', 'ico-16') + '고객사별 보고서</a><div class="empty"><p class="h2">보고서가 목록에 없습니다</p><p>삭제되었거나 아직 저장하지 않은 보고서입니다.</p><a class="btn" href="#/reports">보고서 목록으로</a></div>'); return; }
    var c = D.client(r.client), from = D.dayIdx(r.from), to = D.dayIdx(r.to), accs = D.accounts().filter(function (a) { return a.client === c.id; }), t = D.sum(accs, from, to);
    var has = function (k) { return r.items.indexOf(k) >= 0; };
    var root = view('report',
      '<a class="back" href="#/reports">' + U.ico('chevL', 'ico-16') + '고객사별 보고서</a>' +
      '<div class="detail-head" style="margin-top:32px"><div><div class="detail-title"><h1 class="h1">' + esc(reportTitle(r)) + '</h1>' + (r.status === 'done' ? '<span class="badge b-ok">' + U.ico('ok', 'ico-16') + '작성 완료</span>' : '<span class="badge">' + (isDraft ? '미리보기 · 저장 전' : '초안') + '</span>') + '</div>' +
      '<div class="meta-row"><span>' + U.ico('cal', 'ico-16') + r.from + ' ~ ' + r.to + '</span><span>' + U.ico('user', 'ico-16') + '작성 ' + D.PEOPLE[r.author].name + '</span><span>' + U.ico('clock', 'ico-16') + (r.saved ? '저장 ' + r.saved : '데이터 ' + D.DATA_DAY + '까지 수집분') + '</span></div></div>' +
      '<div class="actions no-print" style="display:flex;gap:16px"><button type="button" class="btn" data-print>' + U.ico('print', 'ico-16') + 'PDF 내보내기</button><button type="button" class="btn btn-dark" data-primary data-report-save>' + (isDraft ? '저장' : '변경 저장') + '</button></div></div>' +
      (has('summary') ? '<section style="margin-top:48px"><h2 class="h2">요약</h2><dl class="dl"><dt>고객사</dt><dd><span class="who"><img class="av24" src="' + c.img + '" alt="">' + c.name + '</span></dd><dt>보고 기간</dt><dd>' + r.from + ' ~ ' + r.to + ' (' + (to - from + 1) + '일)</dd>' +
        '<dt>광고비</dt><dd>' + D.won(t.spend) + '</dd><dt>매출</dt><dd>' + D.won(t.revenue) + '</dd><dt>ROAS</dt><dd>' + D.pct(t.roas, 0) + '</dd><dt>전환</dt><dd>' + D.int(t.conv) + '건 (CPA ' + D.won(t.cpa) + ')</dd></dl></section>' : '') +
      (has('media') ? '<section class="sec"><h2 class="h2">매체별 성과</h2><div class="tbl-wrap"><div class="tbl-in"><table><thead><tr><th>매체</th><th class="r">광고비</th><th class="r">매출</th><th class="r">ROAS</th><th class="r">전환</th><th class="r">CPA</th></tr></thead><tbody>' +
        D.MEDIA_ORDER.filter(function (m) { return accs.some(function (a) { return a.media === m; }); }).map(function (m) { var s = D.sum(accs.filter(function (a) { return a.media === m; }), from, to); return '<tr><td>' + D.MEDIA_NAME[m] + '</td><td class="r">' + D.won(s.spend) + '</td><td class="r">' + D.won(s.revenue) + '</td><td class="r">' + D.pct(s.roas, 0) + '</td><td class="r">' + D.int(s.conv) + '건</td><td class="r">' + D.won(s.cpa) + '</td></tr>'; }).join('') +
        '</tbody></table></div></div></section>' : '') +
      (has('trend') ? '<section class="sec"><div class="chart-top"><h2 class="h2">일자별 매출 추이</h2><p class="sub">매체별 · 선 모양으로 구분(네이버 실선, 구글 긴 점선, 메타 점선)</p><div class="chart-box" data-rchart></div></div></section>' : '') +
      (has('comment') ? '<section class="sec"><h2 class="h2"><label for="rp-comment">담당 마케터 의견</label></h2><p class="sub">고객사에 보내는 보고서 마지막 쪽에 들어갑니다.</p><div class="ctl" style="display:flex;margin-top:16px"><textarea id="rp-comment" data-report-comment rows="4" placeholder="이번 기간의 성과와 다음 달 운영 계획을 적어 주세요.">' + esc(r.comment) + '</textarea></div></section>' : ''));
    if (has('trend')) {
      var box = $('[data-rchart]', root), data = U.chartData({ accs: accs, from: from, to: to, metric: 'revenue' });
      var draw = function () { U.lineChart(box, { metric: 'revenue', focus: 'all' }, data, {}, { aria: '일자별 매출 추이' }); };
      draw(); W.addEventListener('resize', function () { if (document.contains(box)) draw(); });
    }
    $('[data-print]', root).addEventListener('click', function () { W.print(); });
    $('[data-report-save]', root).addEventListener('click', function () {
      var cm = $('[data-report-comment]', root), list = reports(), now = '2026.12.15 ' + D.nowHM();
      if (isDraft) {
        var nid = r.client + '-' + r.from.replace(/\./g, '').slice(0, 6) + '-' + Date.now().toString(36);
        list.unshift({ id: nid, client: r.client, from: r.from, to: r.to, author: r.author, status: 'done', saved: now, items: r.items, comment: cm ? cm.value : '' });
        D.save('reports', list); sessionStorage.removeItem('w160142.draft');
        location.hash = '#/reports'; U.toast('보고서를 저장했습니다 · 목록 맨 위');
      } else {
        list.forEach(function (x) { if (x.id === r.id) { x.comment = cm ? cm.value : x.comment; x.status = 'done'; x.saved = now; } });
        D.save('reports', list); U.toast('변경 내용을 저장했습니다'); reportView(args);
      }
    });
  }

  /* ── M4 내 매체 계정 ───────────── */
  function accountsScreen(args) {
    ensureShell(); U.setNav('accounts');
    var filter = 'all', fresh = args && args[0];
    var root = view('accounts',
      '<div class="title-row"><div><h1 class="h1">내 매체 계정</h1><p class="sub" style="margin-top:4px">내가 등록한 관리 계정만 보입니다 · 다음 수집 ' + D.nextRun() + '</p></div><div class="actions"><button type="button" class="btn btn-dark" data-primary>' + U.ico('plus', 'ico-16') + '계정 등록</button></div></div>' +
      '<div class="sec-head" style="margin-top:32px"><h2 class="h2" data-acc-count></h2><div class="ctrls">' + U.select('id="acc-filter" data-acc-status', [['all', '전체 상태'], ['success', '성공'], ['waiting', '수집 대기'], ['failed', '실패']], 'all', '상태') + '</div></div><div data-acc-list></div>');
    function render(flashId) {
      var jobs = D.jobs(), mine = myAccounts(), list = mine.filter(function (a) { var j = jobOf(a); return filter === 'all' || (j && j.status === filter); });
      $('[data-acc-count]', root).textContent = '등록한 계정 ' + mine.length + '개';
      var host = $('[data-acc-list]', root);
      if (!mine.length) { host.innerHTML = '<div class="empty" style="border-top:1px solid var(--line);margin-top:16px"><p class="h2">아직 등록한 계정이 없습니다</p><p>계정을 등록하면 다음 날 ' + D.schedule().time + '부터 수집합니다.</p><button type="button" class="btn btn-dark" data-empty-add>계정 등록</button></div>'; $('[data-empty-add]', host).addEventListener('click', openRegister); return; }
      if (!list.length) { host.innerHTML = '<div class="empty" style="border-top:1px solid var(--line);margin-top:16px"><p class="h2">‘' + { success: '성공', waiting: '수집 대기', failed: '실패' }[filter] + '’ 상태인 계정이 없습니다</p><p>내 계정 ' + mine.length + '개는 모두 다른 상태입니다.</p><button type="button" class="btn" data-clear-filter>필터 지우기</button></div>'; $('[data-clear-filter]', host).addEventListener('click', function () { filter = 'all'; $('[data-acc-status]', root).value = 'all'; render(); }); return; }
      host.innerHTML = '<div class="tbl-wrap"><div class="tbl-in"><table><thead><tr><th>계정 ID</th><th>매체</th><th>연결 고객사</th><th>등록일</th><th>마지막 수집</th><th>상태</th><th><span class="sr">작업</span></th></tr></thead><tbody>' +
        list.map(function (a) {
          var j = jobOf(a), c = D.client(a.client), st = j ? j.status : 'waiting';
          return '<tr data-account-row="' + a.id + '"' + (a.id === flashId ? ' class="flash"' : '') + '><td style="font-weight:500">' + a.acct + '</td><td>' + D.MEDIA_NAME[a.media] + '</td><td><span class="who"><img class="av24" src="' + c.img + '" alt="">' + c.name + '</span></td><td class="dim">' + a.since + '</td><td class="dim" data-acc-last>' + (a.lastAt || lastAt(a, jobs)) + '</td>' +
            '<td><span class="two">' + U.status(st) + (st === 'waiting' ? '<small style="margin-top:2px">' + D.nextRun() + ' 전일자 수집</small>' : st === 'failed' && j.err ? '<small style="margin-top:2px">' + esc(j.err) + '</small>' : '') + '</span></td>' +
            '<td class="r"><span class="who" style="gap:4px">' + (st === 'waiting' ? '<button type="button" class="btn btn-sm" data-test-collect="' + a.id + '">' + U.ico('refresh', 'ico-16') + '지금 수집 시험</button>' : '') +
            '<button type="button" class="icon-btn" data-acc-menu="' + a.id + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + a.acct + ' 더 보기">' + U.ico('dots', 'ico-16') + '</button></span></td></tr>';
        }).join('') + '</tbody></table></div></div>';
      $$('[data-test-collect]', host).forEach(function (b) { b.addEventListener('click', function () { testCollect(b.getAttribute('data-test-collect'), render); }); });
      $$('[data-acc-menu]', host).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-acc-menu'), a = D.account(id);
          U.openMenu(b, [{ label: '고객사 분석 보기', icon: 'bars', href: '#/clients/' + a.client }, { label: '지금 수집 시험', icon: 'refresh', onClick: function () { testCollect(id, render); } }, '-',
            { label: '연결 해제', icon: 'trash', danger: true, onClick: function () {
              U.confirm({ title: '계정 연결을 해제할까요?', desc: a.acct + ' (' + D.MEDIA_NAME[a.media] + ')을 더 이상 수집하지 않습니다. 이미 모은 데이터는 남습니다.', ok: '연결 해제', onOk: function () {
                D.save('accounts', D.accounts().filter(function (x) { return x.id !== id; })); D.save('jobs', D.jobs().filter(function (x) { return x.acc !== id; })); U.toast('연결을 해제했습니다'); render();
              } });
            } }], 'right');
        });
      });
    }
    render(fresh);
    $('[data-acc-status]', root).addEventListener('change', function () { filter = this.value; render(); });
    $('[data-primary]', root).addEventListener('click', openRegister);
    function openRegister() { W.Register.open(function (id) { render(id); }); }
  }
  function testCollect(id, after) {
    var jobs = D.jobs(), hit = false;
    jobs.forEach(function (j) { if (j.acc === id) { j.status = 'running'; hit = true; } });
    if (!hit) jobs.push({ id: 'j' + Date.now(), acc: id, start: '—', rows: 0, dur: '—', status: 'running' });
    D.save('jobs', jobs); after(id);
    setTimeout(function () {
      var js = D.jobs(), now = D.nowHM(), rows = 0;
      js.forEach(function (j) { if (j.acc === id) { j.status = 'success'; j.start = now + ':05'; j.rows = rows = 880 + Math.floor(Math.random() * 600); j.dur = '33초'; j.err = ''; j.manual = true; } });
      D.save('jobs', js);
      var accs = D.accounts(); accs.forEach(function (a) { if (a.id === id) { a.collected = true; a.lastAt = '2026.12.15 ' + now; } }); D.save('accounts', accs);
      D.save('lastCollect', '2026.12.15 ' + now);
      after(id); U.toast('수집 완료 · 2026.12.14 데이터 ' + D.int(rows) + '건 (샘플)');
    }, 1000);
  }

  /* ── M0 로그인 ───────────── */
  function login() {
    shellOn = false;
    var app = $('#app');
    app.innerHTML = '<div class="auth"><main class="auth-panel"><form class="auth-form" data-screen="login" novalidate>' +
      '<div class="auth-logo">' + U.brand() + '<span>솔길 데이터허브</span></div>' +
      '<h1 class="h1" style="margin-top:32px">사내 계정으로 로그인</h1><p class="sub" style="margin-top:4px">솔길웍스 그룹웨어 통합 인증(SSO)</p>' +
      '<div class="field" style="margin-top:32px"><label class="label" for="lg-id">그룹웨어 아이디</label><span class="ctl" style="display:flex"><input id="lg-id" name="id" autocomplete="username" value="sj.yoon"></span><p class="err" data-err-id></p></div>' +
      '<div class="field"><label class="label" for="lg-pw">비밀번호</label><span class="ctl" style="display:flex"><input id="lg-pw" type="password" autocomplete="current-password" value="sample-pass"></span><p class="err" data-err-pw></p></div>' +
      '<div class="auth-row">' + U.checkbox('id="lg-keep"', true, '로그인 상태 유지') + '<button type="button" class="link" data-forgot>비밀번호 찾기</button></div><p class="hint" data-forgot-msg hidden style="margin-top:8px"></p>' +
      '<button type="submit" class="btn btn-dark" style="width:100%;margin-top:24px" data-login>그룹웨어 계정으로 로그인</button>' +
      '<p class="sub" style="margin-top:24px;font-size:14px">계정이 없으면 관리자에게 요청하세요.</p></form></main></div>';
    var f = $('form', app);
    $('[data-forgot]', f).addEventListener('click', function () { var m = $('[data-forgot-msg]', f); m.hidden = false; m.textContent = '비밀번호는 솔길웍스 그룹웨어에서 바꿉니다. 그룹웨어 관리자(내선 2210)에게 초기화를 요청하세요.'; });
    $$('input', f).forEach(function (i) { i.addEventListener('input', function () { $('[data-err-' + (i.id === 'lg-id' ? 'id' : 'pw') + ']', f).innerHTML = ''; i.parentNode.classList.remove('invalid'); }); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var id = $('#lg-id', f), pw = $('#lg-pw', f), ok = true;
      if (!id.value.trim()) { ok = false; id.parentNode.classList.add('invalid'); $('[data-err-id]', f).innerHTML = U.ico('alert', 'ico-16') + '<span>그룹웨어 아이디를 입력하세요.</span>'; }
      if (!pw.value) { ok = false; pw.parentNode.classList.add('invalid'); $('[data-err-pw]', f).innerHTML = U.ico('alert', 'ico-16') + '<span>비밀번호를 입력하세요.</span>'; }
      if (!ok) return;
      var b = $('[data-login]', f); b.disabled = true; b.textContent = '그룹웨어 인증 중…';
      setTimeout(function () {
        var s = D.sget('session', {}) || {}, back = s.back || 'index.html#/dashboard';
        D.sset('session', { out: false });
        if (back.indexOf('admin.html') === 0) { location.href = back; return; }
        var h = back.replace(/^index\.html/, '');
        if (!h || h.indexOf('#/login') === 0) h = '#/dashboard';
        location.hash = h;
      }, 500);
    });
  }

  /* 시작 */
  function guard(fn) { return function (a) { if (U.loggedOut()) { location.hash = '#/login'; return; } if (!shellOn && $('#app .auth')) $('#app').innerHTML = ''; fn(a); }; }
  U.router({
    dashboard: guard(dashboard), clients: guard(clients), reports: guard(function (a) { if (a[0]) reportView(a); else reportsList(); }),
    accounts: guard(accountsScreen), login: login
  }, 'dashboard');
  U.initReset('#/dashboard');
  W.M = { reportModal: reportModal };
})(window);
