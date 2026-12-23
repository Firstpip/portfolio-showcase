/* 공사온 관리자 화면 — 대시보드(다안 A·B·C)·공고 관리·등록·수정·로그인 */
(function (root) {
  'use strict';
  var A = root.A = { screens: {} };
  var esc = UI.esc, I = UI.icon, $ = UI.$, $$ = UI.$$;
  A.loggedIn = function () { return GS.sget('admin') !== 'out'; };
  var ADMIN = { name: '박도윤', role: '운영자' };

  function closed() {   // 마감 공고 = 개찰까지 끝난 지난 공고
    return GS.results().map(function (x) { return { id: x.id, title: x.title, agency: x.agency, region: x.region, type: x.type, budget: x.budget, status: '마감', source: '수집', reg: GS.dayOffset(-x.openAgo - 14, 9), regDaysAgo: x.openAgo + 14, daysLeft: -x.openAgo, res: x }; });
  }
  function counts() {
    var all = GS.allNotices();
    return { active: all.filter(function (n) { return n.status === '게시중'; }).length, closed: closed().length, draft: all.filter(function (n) { return n.status === '임시저장'; }).length, uncls: GS.unclassified().length, errors: GS.jobs().filter(function (j) { return !j.ok; }).length };
  }
  function tabs() { return [{ id: 'dashboard', label: '대시보드', icon: 'dashboard-panel', href: '#/dashboard' }, { id: 'notices', label: '공고 관리', icon: 'document', href: '#/notices', count: GS.comma(counts().active) }]; }
  function right() {
    return UI.btn('이용자 화면으로', { cls: 'sm', icon: 'angle-small-left', href: 'index.html#/search', attrs: 'data-qa="to-user"' }) +
      '<span class="acct" style="cursor:default"><img src="assets/img/avatar-admin.webp" alt=""><span data-qa="account-name">' + ADMIN.name + '</span><span class="org nm-org">' + ADMIN.role + '</span></span>' + UI.btn('로그아웃', { cls: 'sm', attrs: 'data-qa="logout"' });
  }
  var lastPath = null;
  A.render = function () {
    UI.closeMenu();
    var r = UI.route(), name = r.parts[0] || 'dashboard';
    if (!A.loggedIn() && name !== 'login') { location.replace('#/login?next=' + encodeURIComponent('#/' + r.raw)); return; }
    var fn = A.screens[name] || A.screens.dashboard;
    var s = fn(r), app = document.getElementById('app');
    if (s.bare) app.innerHTML = s.html;
    else app.innerHTML = UI.header({ brand: '공사온 관리', home: '#/dashboard', crumbs: [['공사온 관리', '#/dashboard']].concat(s.crumbs), tab: s.tab, tabs: tabs(), right: right() }) +
      '<div class="page"><main id="main">' + s.html + '</main>' + UI.footer({ links: [['이용자 화면', 'index.html#/home'], ['도움말', 'index.html#/help']] }) + '</div>';
    document.title = s.title + ' · 공사온 관리';
    if (s.after) s.after();
    UI.mountReset(function () { GS.resetAll(); location.hash = '#/dashboard'; location.reload(); });
    var key = r.parts.join('/') + (r.q.m || ''); if (key !== lastPath) { scrollTo(0, 0); lastPath = key; }
  };
  document.addEventListener('click', function (e) { if (e.target.closest('[data-qa=logout]')) { e.preventDefault(); GS.sset('admin', 'out'); location.hash = '#/login?next=' + encodeURIComponent(location.hash || '#/dashboard'); } });

  /* ---------- 집계 ---------- */
  function extra() { return GS.get('extraJobs', []); }
  function stats() {
    var jobs = GS.jobs(), today = jobs.filter(function (j) { return j.at >= GS.today; });
    var t = today.reduce(function (s, j) { return s + j.count; }, 0) + extra().reduce(function (s, j) { return s + j.count; }, 0) + 1180;
    return { today: GS.safeInt(t), total: GS.safeInt(1284532 + t), uncls: GS.unclassified().length, errors: jobs.filter(function (j) { return !j.ok; }).length };
  }
  var dashDays = 30;
  function daily(n) {
    n = n || 30;
    var r = GS.rng('daily'), d = { labels: [], values: [], compare: [], unit: '건', kind: 'bar', yLabel: '수집 건수' }, all = [];
    for (var k = 89; k >= 0; k--) { var dt0 = GS.dayOffset(-k), wk0 = dt0.getDay() === 0 || dt0.getDay() === 6; all.push([GS.fmtShort(dt0), k === 0 ? stats().today : Math.round((wk0 ? 420 : 1600) + r() * (wk0 ? 260 : 520))]); }
    all.slice(90 - n).forEach(function (x) { d.labels.push(x[0]); d.values.push(x[1]); d.compare.push(0); });
    return d;
  }
  function typeCounts() {
    var m = {}, add = GS.classifiedCounts();
    GS.allNotices().forEach(function (n) { if (n.status === '게시중') m[n.type] = (m[n.type] || 0) + 1; });
    return GS.TYPES.map(function (t) { return { t: t, n: (m[t.code] || 0) + (add[t.code] || 0), add: add[t.code] || 0 }; }).sort(function (a, b) { return b.n - a.n; });
  }
  function hbars(list) { var mx = list[0] ? list[0].n : 1; return list.map(function (x) { return '<div class="hbar"><span>' + x.t.name + '</span><span class="tr"><span class="fl" style="width:' + Math.max(2, x.n / mx * 100).toFixed(1) + '%"></span></span><span class="v">' + GS.comma(x.n) + '건' + '</span></div>'; }).join(''); }
  var typeOpts = GS.TYPES.map(function (t) { return [t.code, t.name]; });
  function clsLabel(code) { var n = GS.typeName(code), c = n.charCodeAt(n.length - 1) - 0xAC00, jong = c >= 0 && c < 11172 ? c % 28 : 0; return n + (jong === 0 || jong === 8 ? '로' : '으로') + ' 분류'; }
  function unclsRows(list, max, mmax) {
    return list.slice(0, max).map(function (u, i) {
      return '<div class="ls-row' + (mmax && i >= mmax ? ' m-off' : '') + '" data-uid="' + u.id + '"><span class="st" aria-label="분류 대기">' + I('folder', 'muted') + '</span><div><span class="row-title" data-qa="row-title" style="font-size:14px;line-height:21px;min-height:44px">' + esc(u.title) + '</span><p class="meta">' + u.id + ' · ' + esc(u.agency) + ' · ' + GS.regionName(u.region) + ' · ' + GS.fmtMoney(u.budget) + '<span class="m-off"> · 수집 ' + GS.fmtTime(u.at) + '</span></p></div>' +
        '<div class="right cls-row">' + UI.select(typeOpts, u.guess, { cls: 'sm', attrs: 'data-cls-type aria-label="' + esc(u.title) + ' 공종"', label: '공종:' }) + UI.btn(clsLabel(u.guess), { cls: 'sm cls-btn', attrs: 'data-cls="' + u.id + '"' }) + '</div></div>';
    }).join('');
  }
  function jobsTable(jobs) {
    return '<table class="doc-table"><tbody>' + extra().concat(jobs).map(function (j) {
      var at = new Date(j.at);
      return '<tr><td class="fi">' + I(j.ok ? 'check-circle' : 'triangle-warning') + '</td><td class="fn">' + esc(j.source) + '</td><td class="fd">' + (j.ok ? (j.retried ? '다시 수집 완료' : '정상') : '<span style="color:var(--danger)">' + esc(j.msg) + '</span>') + '</td><td class="fdt">' + (at >= GS.today ? '오늘 ' : GS.fmtShort(at) + ' ') + GS.fmtTime(at) + '</td><td class="fs">' + (j.ok ? GS.comma(j.count) + '건' : '—') + '</td>' +
        '<td class="fa">' + (j.ok ? '' : UI.btn('다시 수집', { cls: 'sm', icon: 'refresh', attrs: 'data-retry="' + j.id + '"' })) + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  function bindCommon(rerender) {
    var main = $('#main');
    main.addEventListener('change', function (e) {
      var sel = e.target.closest('[data-cls-type]'); if (!sel) return;
      var row = sel.closest('[data-uid]'), t = row && row.querySelector('[data-cls] .t'); if (t) t.textContent = clsLabel(sel.value);
    });
    main.addEventListener('click', function (e) {
      var b;
      if ((b = e.target.closest('[data-cls]'))) {
        var id = b.getAttribute('data-cls'), row = b.closest('[data-uid]'), sel = row.querySelector('[data-cls-type]'), t = sel.value;
        GS.classify(id, t); rerender();
        UI.toast('공종을 ‘' + GS.typeName(t) + '’(으)로 분류했어요 · 분류 대기 ' + GS.unclassified().length + '건', { icon: 'check-circle', ms: 3500 });
        var nx = $('[data-cls]'); if (nx) nx.focus();
        return;
      }
      if ((b = e.target.closest('[data-retry]'))) {
        var f = GS.get('jobsFixed', {}); f[b.getAttribute('data-retry')] = true; GS.set('jobsFixed', f); rerender();
        UI.toast('다시 수집했어요 · 수집 오류 ' + GS.jobs().filter(function (j) { return !j.ok; }).length + '건', { icon: 'refresh', ms: 3500 }); return;
      }
      if (e.target.closest('[data-collect]')) {
        var ex = extra(), n = GS.safeInt(24 + Math.floor(Math.random() * 60));
        ex.unshift({ id: 'x' + Date.now(), source: '조달청 입찰공고 API', at: Date.now(), count: n, ok: true, msg: '정상' }); GS.set('extraJobs', ex.slice(0, 5)); rerender();
        UI.toast('수집을 마쳤어요 · 새 공고 ' + n + '건', { icon: 'cloud-download-alt', ms: 3500 });
      }
    });
  }

  /* ---------- M1 대시보드 — 분류 대기 우선 ---------- */
  A.screens.dashboard = function () {
    var st = stats(), uncls = GS.unclassified(), jobs = GS.jobs(), tc = typeCounts(), d = daily(dashDays);
    var PER = [['7', '최근 7일'], ['30', '최근 30일'], ['90', '최근 90일']];
    var perName = function () { return PER.filter(function (x) { return +x[0] === dashDays; })[0][1]; };
    var kpi = '<p class="kpi-line" data-qa="kpi-line">' + I('database') + '<span>오늘 수집 <b>' + GS.comma(st.today) + '건</b></span><span class="sep">·</span><span>분류 대기 <b>' + st.uncls + '건</b></span><span class="sep">·</span><span>수집 오류 <b' + (st.errors ? ' style="color:var(--danger)"' : '') + '>' + st.errors + '건</b></span><span class="sep">·</span><span class="muted" style="font-size:14px">누적 ' + GS.comma(st.total) + '건</span></p>';
    var chartCard = '<section class="chart-card" data-qa="chart-main" aria-labelledby="dc-t"><div class="chart-hd"><div class="tt"><h2 id="dc-t">일자별 수집 건수</h2><p class="ds" data-chart-ds></p></div>' + UI.btn('<span class="lbl">기간:</span> <span data-per-name>' + perName() + '</span>', { cls: 'sm', caret: true, attrs: 'data-period aria-haspopup="menu"' }) + '<div class="val"><div class="amt" data-chart-sum></div><div class="amt-sub" data-chart-sub></div></div></div><div class="chart-wrap" data-chart="daily"></div><div class="legend"><span><i class="barl"></i>막대 하루 수집 건수(주말은 낮음)</span></div></section>';
    var unclsBox = '<div class="list-surface" data-qa="list-surface"><div class="ls-hd"><div class="states"><span class="state-tab" aria-selected="true">분류 대기 <span class="counter num">' + uncls.length + '</span></span></div>' + UI.btn('전체 보기', { cls: 'invisible', icon: 'angle-small-right', href: '#/notices?m=uncls' }) + '</div>' + (uncls.length ? unclsRows(uncls, 5, 3) : '<div class="ls-empty">' + I('check-circle') + '<h3>분류 대기 공고가 없어요</h3><p>새로 수집된 공고는 공종이 자동으로 정해져요.</p></div>') + '</div>';
    var title = '데이터 현황';
    var body = '<div class="page-hd"><h1 data-qa="page-title">' + title + '</h1><span class="sp"></span>' + UI.btn('지금 수집', { icon: 'cloud-download-alt', attrs: 'data-collect' }) + UI.btn('공고 등록', { cls: 'primary', icon: 'plus', href: '#/notices/new' }) + '</div>' + kpi +
      '<div class="dash-b"><div>' + unclsBox + '<div class="subrow"><h2 class="h16">최근 수집 작업</h2>' + UI.btn('수집 오류 보기', { cls: 'invisible', icon: 'angle-small-right', href: '#/notices?m=errors' }) + '</div><div class="doc-box">' + jobsTable(jobs.slice(0, 4)) + '</div></div>' +
      '<div class="aside-box"><h2>' + I('chart-simple') + '공종별 게시 중 공고</h2><p class="ds">분류한 공고는 바로 더해져요</p>' + hbars(tc.slice(0, 8)) + '</div></div>' + chartCard;
    return {
      title: title, tab: 'dashboard', crumbs: [['대시보드']], html: '<div class="layout-side">' + nside('dash') + '<div class="side-main">' + body + '</div></div>',
      after: function () {
        var ch = $('[data-chart=daily]');
        ch._draw = function () {
          var dd = daily(dashDays);
          UI.drawChart(ch, dd, { height: 220, hl: dd.values.length - 1, aria: '일자별 수집 건수' });
          $('[data-chart-ds]').textContent = perName() + ' · ' + dd.labels[0] + ' ~ ' + dd.labels[dd.labels.length - 1] + ' · 모든 수집 경로 합계';
          $('[data-chart-sum]').textContent = GS.comma(dd.values.reduce(function (a, x) { return a + x; }, 0)) + '건';
          $('[data-chart-sub]').textContent = dashDays + '일 합계';
          $('[data-per-name]').textContent = perName();
        };
        ch._draw();
        var pb = $('[data-period]');
        pb.addEventListener('click', function () {
          var m = UI.menu(pb, '<div class="mh">기간</div>' + UI.menuItems(PER, String(dashDays)), { left: false });
          if (m) m.addEventListener('click', function (e) { var it = e.target.closest('[data-v]'); if (!it) return; dashDays = +it.getAttribute('data-v'); UI.closeMenu(); ch._draw(); });
        });
        bindCommon(A.render);
      }
    };
  };

  /* ---------- M2 공고 관리 ---------- */
  var NMENU = [['all', '전체 공고', 'document', '공고 관리'], ['active', '게시 중', 'megaphone', '게시 중 공고'], ['closed', '마감', 'gavel', '마감 공고'], ['draft', '임시저장', 'pencil', '임시저장'], ['-'], ['uncls', '분류 대기', 'folder', '분류 대기'], ['errors', '수집 오류', 'triangle-warning', '수집 오류']];
  function nside(m) {
    var c = counts(), cnt = { all: c.active + c.closed + c.draft, active: c.active, closed: c.closed, draft: c.draft, uncls: c.uncls, errors: c.errors };
    return '<aside class="side"><nav class="side-nav" aria-label="관리 메뉴"><a href="#/dashboard"' + (m === 'dash' ? ' aria-current="page"' : '') + '>' + I('dashboard-panel') + '데이터 현황</a><hr>' + NMENU.map(function (x) { if (x[0] === '-') return '<hr>'; return '<a href="#/notices' + (x[0] === 'all' ? '' : '?m=' + x[0]) + '"' + (m === x[0] ? ' aria-current="page"' : '') + '>' + I(x[2]) + x[1] + '<span class="counter num">' + GS.comma(cnt[x[0]]) + '</span></a>'; }).join('') + '</nav></aside>';
  }
  function nparse(str) { var o = { st: '전체', type: '', region: '', agency: '', src: '', text: [] }; str.split(/\s+/).forEach(function (t) { if (!t) return; var m = /^(상태|공종|지역|기관|경로):(.+)$/.exec(t); if (!m) return o.text.push(t); o[{ 상태: 'st', 공종: 'type', 지역: 'region', 기관: 'agency', 경로: 'src' }[m[1]]] = m[2]; }); return o; }
  function nbuild(o) { var a = []; if (o.st !== '전체') a.push('상태:' + o.st); if (o.type) a.push('공종:' + o.type); if (o.region) a.push('지역:' + o.region); if (o.agency) a.push('기관:' + o.agency); if (o.src) a.push('경로:' + o.src); return a.concat(o.text).join(' '); }
  A.screens.notices = function (r) {
    if (r.parts[1] === 'new') return form(null);
    if (r.parts[2] === 'edit') return form(GS.noticeById(r.parts[1]), r.parts[1]);
    var m = r.q.m || 'all', item = NMENU.filter(function (x) { return x[0] === m; })[0] || NMENU[0], title = item[3];
    var head = function (btns) { return '<div class="page-hd"><h1 data-qa="page-title">' + title + '</h1><span class="sp"></span>' + (btns || '') + UI.btn('공고 등록', { cls: 'primary', icon: 'plus', href: '#/notices/new', attrs: 'data-qa="new-notice"' }) + '</div>'; };
    var body;
    if (m === 'uncls') {
      var u = GS.unclassified();
      body = head() + '<p class="lede">수집했지만 공종을 정하지 못한 공고 ' + u.length + '건 · 추천 공종을 확인하고 ‘분류’를 누르면 이용자 검색에 공종이 붙어요</p><div class="list-surface" data-qa="list-surface"><div class="ls-hd"><div class="states"><span class="state-tab" aria-selected="true">분류 대기 <span class="counter num">' + u.length + '</span></span><span class="state-tab">오늘 분류 <span class="counter num">' + Object.keys(GS.get('classified', {})).length + '</span></span></div></div>' +
        (u.length ? unclsRows(u, 40) : '<div class="ls-empty">' + I('check-circle') + '<h3>분류 대기 공고가 없어요</h3><p>모두 분류했어요.</p>' + UI.btn('대시보드로', { href: '#/dashboard' }) + '</div>') + '</div>';
      return { title: title, tab: 'notices', crumbs: [['공고 관리', '#/notices'], [item[1]]], html: '<div class="layout-side">' + nside(m) + '<div class="side-main">' + body + '</div></div>', after: function () { bindCommon(A.render); } };
    }
    if (m === 'errors') {
      var jobs = GS.jobs(), bad = jobs.filter(function (j) { return !j.ok || j.retried; });
      body = head(UI.btn('지금 수집', { icon: 'cloud-download-alt', attrs: 'data-collect' })) + '<p class="lede">최근 24시간 수집 작업 ' + jobs.length + '건 중 오류 ' + jobs.filter(function (j) { return !j.ok; }).length + '건 · ‘다시 수집’으로 같은 경로를 다시 불러와요</p><div class="doc-box" data-qa="list-surface">' + jobsTable(bad.length ? bad : jobs.slice(0, 3)) + '</div>';
      return { title: title, tab: 'notices', crumbs: [['공고 관리', '#/notices'], [item[1]]], html: '<div class="layout-side">' + nside(m) + '<div class="side-main">' + body + '</div></div>', after: function () { bindCommon(A.render); } };
    }
    var defQ = { all: '상태:게시중', active: '상태:게시중', closed: '상태:마감', draft: '상태:임시저장' }[m];
    var qstr = r.q.q != null ? r.q.q : defQ, o = nparse(qstr);
    var base = GS.allNotices().concat(m === 'all' || m === 'closed' ? closed() : []);
    if (m === 'active') base = base.filter(function (n) { return n.status === '게시중'; });
    if (m === 'draft') base = base.filter(function (n) { return n.status === '임시저장'; });
    var pre = base.filter(function (n) { return (!o.type || GS.typeName(n.type) === o.type) && (!o.region || GS.regionName(n.region) === o.region) && (!o.agency || n.agency.indexOf(o.agency) >= 0) && (!o.src || n.source === o.src) && o.text.every(function (t) { return (n.title + n.agency + n.id).indexOf(t) >= 0; }); });
    var cnt = { '게시중': 0, '마감': 0, '임시저장': 0 }; pre.forEach(function (n) { cnt[n.status] = (cnt[n.status] || 0) + 1; });
    var list = pre.filter(function (n) { return o.st === '전체' || n.status === o.st; });
    var defSort = m === 'active' ? 'due' : 'reg', sort = r.q.sort || defSort;
    list.sort(function (a, b) { return sort === 'due' ? a.daysLeft - b.daysLeft : sort === 'budget' ? b.budget - a.budget : a.regDaysAgo - b.regDaysAgo || (b.reg - a.reg); });
    var page = +r.q.page || 1, per = 25, pages = Math.max(1, Math.ceil(list.length / per)); if (page > pages) page = pages;
    var qs = function (ex) { var b = { m: m === 'all' ? '' : m, q: qstr === defQ ? '' : qstr, sort: sort === defSort ? '' : sort }; for (var k in ex) b[k] = ex[k]; if (b.q === defQ) b.q = ''; return '#/notices' + UI.qs(b); };
    var ag = {}; base.forEach(function (n) { ag[n.agency] = (ag[n.agency] || 0) + 1; });
    var filters = [['type', '공종', GS.TYPES.map(function (t) { return t.name; }), o.type], ['region', '지역', GS.REGIONS.map(function (g) { return g.name; }), o.region], ['agency', '발주기관', Object.keys(ag).sort(function (a, b) { return ag[b] - ag[a]; }).slice(0, 8), o.agency], ['src', '등록 경로', ['수집', '직접'], o.src]];
    var states = m === 'draft' ? [['임시저장', '임시저장', cnt['임시저장']]] : m === 'closed' ? [['마감', '마감', cnt['마감']]] : m === 'active' ? [['게시중', '게시 중', cnt['게시중']]] : [['게시중', '게시 중', cnt['게시중']], ['마감', '마감', cnt['마감']], ['임시저장', '임시저장', cnt['임시저장']]];
    var lede = m === 'active' ? '<p class="lede">오늘 마감 ' + list.filter(function (n) { return n.daysLeft === 0; }).length + '건 · 3일 안 마감 ' + list.filter(function (n) { return n.daysLeft <= 3; }).length + '건 · 오늘 등록 ' + list.filter(function (n) { return n.regDaysAgo === 0; }).length + '건</p>' :
      m === 'closed' ? '<p class="lede">최근 120일 동안 마감·개찰된 공고 ' + GS.comma(list.length) + '건 · 결과는 이용자 ‘입찰 결과’에 공개돼요</p>' : m === 'draft' ? '<p class="lede">작성 중인 공고 ' + list.length + '건 · 저장하면 바로 게시돼요</p>' : '';
    var pg = list.slice((page - 1) * per, page * per);
    var rows = pg.map(function (n) {
      var right;
      if (n.status === '마감') right = '<div><div class="amt">' + (n.res.winBid ? GS.fmtMoney(n.res.winBid) : '—') + '</div><div class="amt-sub">' + n.res.status + ' · 개찰 ' + GS.fmtDay(n.res.open) + '</div></div><span class="pill">마감</span>';
      else if (n.status === '임시저장') right = '<div><div class="amt">' + GS.fmtMoney(n.budget) + '</div><div class="amt-sub">마지막 저장 ' + GS.fmtDay(n.reg) + '</div></div><span class="pill attn">임시저장</span>' + UI.btn('이어서 작성', { cls: 'sm', href: '#/notices/' + n.id + '/edit' });
      else right = '<div><div class="amt">' + GS.fmtMoney(n.budget) + '</div><div class="amt-sub">' + (m === 'active' ? '마감 ' + GS.daysLabel(n.daysLeft) + ' · 관심 ' + n.watchers : '마감 ' + GS.fmtDay(n.deadline)) + '</div></div><span class="pill ok">게시 중</span>';
      var editable = n.status !== '마감';
      return '<div class="ls-row" style="grid-template-columns:24px minmax(0,1fr) auto" data-nid="' + n.id + '">' + (editable ? '<label class="ck-item" aria-label="' + esc(n.title) + ' 선택"><input type="checkbox" data-pick="' + n.id + '"><span class="box"></span></label>' : '<span class="st">' + I('gavel', 'muted') + '</span>') +
        '<div>' + (editable ? '<a class="row-title" data-qa="row-title" href="#/notices/' + n.id + '/edit">' + esc(n.title) + '</a>' : '<span class="row-title" data-qa="row-title">' + esc(n.title) + '</span>') + '<p class="meta">' + n.id + ' · ' + esc(n.agency) + ' · ' + GS.typeName(n.type) + ' · 등록 ' + GS.fmtDay(n.reg) + ' · ' + n.source + '</p></div>' +
        '<div class="right">' + right + (editable && n.status !== '임시저장' ? UI.btn('수정', { cls: 'sm', icon: 'pencil', href: '#/notices/' + n.id + '/edit' }) : '') + (editable ? UI.btn('삭제', { cls: 'sm danger', icon: 'trash', attrs: 'data-del="' + n.id + '"' }) : '') + '</div></div>';
    }).join('');
    body = head() + lede + '<form class="qbar" data-qform><label class="inp"><span class="pre">' + I('filter') + '</span><input type="search" name="q" value="' + esc(qstr) + '" aria-label="공고 검색식"></label>' + UI.btn('', { icon: 'search', type: 'submit', attrs: 'aria-label="검색식 적용"' }) + '</form>' +
      '<div class="list-surface" data-qa="list-surface"><div class="ls-hd"><div class="states" role="tablist">' + states.map(function (s) { return '<a class="state-tab" role="tab" href="' + qs({ q: nbuild(Object.assign({}, o, { st: s[0] })) }) + '" aria-selected="' + (o.st === s[0]) + '">' + s[1] + ' <span class="counter num">' + GS.comma(s[2]) + '</span></a>'; }).join('') + '</div>' +
      UI.btn('선택 삭제', { cls: 'invisible', icon: 'trash', attrs: 'data-bulk disabled' }).replace('<span class="t">선택 삭제</span>', '<span class="t">선택 삭제 <span data-bulkn class="num">0</span>건</span>') +
      filters.map(function (f) { return '<span class="menu-wrap">' + UI.btn(f[1] + (f[3] ? ': ' + f[3] : ''), { cls: 'invisible', caret: true, attrs: 'data-qa="filter-button" data-filter="' + f[0] + '" aria-haspopup="true" aria-expanded="false"' }) + '</span>'; }).join('') +
      '<span class="menu-wrap">' + UI.btn({ reg: '등록일 최신순', due: '마감 임박순', budget: '기초금액 큰 순' }[sort], { cls: 'invisible', icon: 'sort-alt', caret: true, attrs: 'data-nsort aria-haspopup="true" aria-expanded="false"' }) + '</span></div>' +
      (rows || '<div class="ls-empty">' + I('document') + '<h3>조건에 맞는 공고가 없어요</h3><p>검색식에서 조건을 지워 보세요.</p>' + UI.btn('기본 조건으로', { href: '#/notices' + (m === 'all' ? '' : '?m=' + m) }) + '</div>') + '</div>' + U_pager(page, pages, function (p) { return qs({ page: p }); });
    return {
      title: title, tab: 'notices', crumbs: [['공고 관리', '#/notices']].concat(m === 'all' ? [] : [[item[1]]]), html: '<div class="layout-side">' + nside(m) + '<div class="side-main">' + body + '</div></div>',
      after: function () {
        var main = $('#main');
        main.querySelector('[data-qform]').addEventListener('submit', function (e) { e.preventDefault(); location.hash = qs({ q: e.target.q.value.trim(), page: '' }); });
        function picked() { return $$('[data-pick]:checked', main).map(function (x) { return x.getAttribute('data-pick'); }); }
        main.addEventListener('change', function (e) { if (e.target.matches('[data-pick]')) { var n = picked().length; $('[data-bulkn]').textContent = n; $('[data-bulk]').disabled = !n; } });
        function del(ids) {
          UI.confirm('공고 ' + ids.length + '건 삭제', '삭제하면 이용자 검색에서도 사라집니다. ' + (ids.length === 1 ? '‘' + esc(GS.noticeById(ids[0]).title) + '’' : '선택한 공고 ' + ids.length + '건') + '을(를) 삭제할까요?').then(function (ok) {
            if (!ok) return; GS.deleteNotices(ids); A.render(); UI.toast('공고 ' + ids.length + '건을 삭제했어요 · 이용자 검색에서도 빠졌어요', { icon: 'trash' });
          });
        }
        main.addEventListener('click', function (e) {
          var b;
          if ((b = e.target.closest('[data-del]'))) { del([b.getAttribute('data-del')]); return; }
          if (e.target.closest('[data-bulk]')) { var ids = picked(); if (ids.length) del(ids); return; }
          if ((b = e.target.closest('[data-filter]'))) {
            var f = filters.filter(function (x) { return x[0] === b.getAttribute('data-filter'); })[0];
            var mm = UI.menu(b, '<div class="mh">' + f[1] + '로 거르기</div>' + UI.menuItems([['', '전체']].concat(f[2].map(function (x) { return [x, x]; })), f[3]), { left: true });
            if (mm) mm.addEventListener('click', function (ev) { var it = ev.target.closest('.mi'); if (!it) return; var oo = JSON.parse(JSON.stringify(o)); oo[f[0]] = it.getAttribute('data-v'); UI.closeMenu(); location.hash = qs({ q: nbuild(oo), page: '' }); });
            return;
          }
          if ((b = e.target.closest('[data-nsort]'))) {
            var ms = UI.menu(b, '<div class="mh">정렬</div>' + UI.menuItems([['reg', '등록일 최신순'], ['due', '마감 임박순'], ['budget', '기초금액 큰 순']], sort));
            if (ms) ms.addEventListener('click', function (ev) { var it = ev.target.closest('.mi'); if (!it) return; UI.closeMenu(); location.hash = qs({ sort: it.getAttribute('data-v') === defSort ? '' : it.getAttribute('data-v'), page: '' }); });
          }
        });
      }
    };
  };
  function U_pager(page, pages, hrefFn) {
    if (pages <= 1) return '';
    var h = '<nav class="pager" aria-label="페이지">', prev = 0;
    h += page > 1 ? '<a href="' + hrefFn(page - 1) + '"><em>' + I('angle-small-left') + ' 이전</em></a>' : '<span class="pg dis"><em>' + I('angle-small-left') + ' 이전</em></span>';
    for (var k = 1; k <= pages; k++) { if (!(k <= 2 || k > pages - 2 || Math.abs(k - page) <= 1)) continue; if (k - prev > 1) h += '<span class="gap">…</span>'; h += '<a href="' + hrefFn(k) + '"' + (k === page ? ' aria-current="page"' : '') + '><em>' + k + '</em></a>'; prev = k; }
    h += page < pages ? '<a href="' + hrefFn(page + 1) + '"><em>다음 ' + I('angle-small-right') + '</em></a>' : '<span class="pg dis"><em>다음 ' + I('angle-small-right') + '</em></span>';
    return h + '</nav>';
  }

  /* ---------- M3 공고 등록·수정 ---------- */
  var SAMPLE_DOCS = ['입찰공고문.pdf', '공종별 내역서.csv', '현장설명서.pdf', '설계도면(일반도).pdf', '특기시방서.pdf'];
  function form(n, missingId) {
    var isNew = !n;
    if (!isNew && !n) n = null;
    if (missingId && !n) return { title: '공고 없음', tab: 'notices', crumbs: [['공고 관리', '#/notices'], [missingId]], html: '<div class="wrap"><div class="empty-card"><h3>삭제된 공고예요</h3>' + UI.btn('공고 관리로', { href: '#/notices', cls: 'primary' }) + '</div></div>' };
    var v = n || { title: '', agency: '', kind: 'bid', region: '', type: '', budget: '', method: '적격심사', hour: 10, docs: [] };
    var dl = n ? GS.isoDate(n.deadline) : '';
    var docs = (n && n.docs) || (n ? SAMPLE_DOCS.slice(0, 3) : []);
    function fld(id, qa, label, input, o) { o = o || {}; return '<div class="fld' + (o.full ? ' full' : '') + '"><label class="field-label" for="' + id + '">' + label + (o.req ? '<span class="req" aria-hidden="true">*</span>' : '') + '</label>' + input + (o.help ? '<p class="field-help">' + o.help + '</p>' : '') + '<p class="field-err" id="' + id + '-err"></p></div>'; }
    var inp = function (id, qa, val, type, extra) { return '<label class="inp h40"><input id="' + id + '" data-qa="' + qa + '" name="' + id + '" value="' + esc(val) + '"' + (type ? ' type="' + type + '"' : '') + ' aria-describedby="' + id + '-err"' + (extra || '') + '></label>'; };
    var sel = function (id, qa, opts, val) { return UI.select([['', '선택']].concat(opts), val, { cls: 'field', attrs: 'id="' + id + '" data-qa="' + qa + '" name="' + id + '" aria-describedby="' + id + '-err"', aria: '' }); };
    var title = isNew ? '공고 등록' : '공고 수정';
    var html = '<div class="wrap" style="max-width:1280px"><div class="page-hd"><h1 data-qa="page-title">' + title + '</h1>' + (isNew ? '' : '<span class="pill">' + n.id + '</span><span class="pill ' + (n.status === '게시중' ? 'ok' : 'attn') + '">' + (n.status === '게시중' ? '게시 중' : n.status) + '</span>') + '</div>' +
      '<p class="lede">* 표시는 꼭 입력해야 해요. 저장하면 이용자 공고 검색에 바로 나타나요.</p>' +
      '<form class="admin-form" id="nform" novalidate><div><div class="form-grid">' +
      fld('n-title', 'n-title', '공고명', inp('n-title', 'n-title', v.title, '', ' maxlength="80" placeholder="예: 별내지구 하수관로 정비공사"'), { req: true, full: true }) +
      fld('n-agency', 'n-agency', '발주기관', inp('n-agency', 'n-agency', v.agency, '', ' placeholder="예: 남양주시"'), { req: true }) +
      fld('n-kind', 'n-kind', '공고 구분', UI.select(GS.KINDS.map(function (k) { return [k.code, k.name]; }), v.kind, { cls: 'field', attrs: 'id="n-kind" name="n-kind"', aria: '공고 구분' })) +
      fld('n-region', 'n-region', '지역', sel('n-region', 'n-region', GS.REGIONS.map(function (g) { return [g.code, g.name]; }), v.region), { req: true }) +
      fld('n-type', 'n-type', '공종', sel('n-type', 'n-type', GS.TYPES.map(function (t) { return [t.code, t.name]; }), v.type), { req: true }) +
      fld('n-budget', 'n-budget', '기초금액(원)', inp('n-budget', 'n-budget', v.budget, 'number', ' min="0" step="10000" inputmode="numeric" placeholder="예: 1840000000"'), { req: true, help: '<span id="n-budget-fmt">' + (v.budget ? GS.fmtMoney(+v.budget) : '숫자만 입력') + '</span>' }) +
      fld('n-method', 'n-method', '계약방법', UI.select(GS.METHODS.map(function (x) { return [x, x]; }), v.method, { cls: 'field', attrs: 'id="n-method" name="n-method"', aria: '계약방법' })) +
      fld('n-deadline', 'n-deadline', '입찰마감일', inp('n-deadline', 'n-deadline', dl, 'date', ' min="' + GS.isoDate(GS.today) + '"'), { req: true }) +
      fld('n-hour', 'n-hour', '마감 시각', UI.select([[10, '10:00'], [11, '11:00'], [14, '14:00'], [15, '15:00'], [17, '17:00']], v.hour || 10, { cls: 'field', attrs: 'id="n-hour" name="n-hour"', aria: '마감 시각' }), { help: '개찰은 마감 1시간 뒤' }) +
      '<div class="fld full"><span class="field-label">입찰 서류</span><div class="box"><ul class="file-list" id="n-docs">' + docRows(docs) + '</ul></div><div style="margin-top:4px">' + UI.btn('서류 추가', { cls: 'sm', icon: 'plus', attrs: 'data-add-doc' }) + '<span class="small muted" style="margin-left:8px">시연에서는 준비된 샘플 파일이 붙어요</span></div></div>' +
      '</div><div class="save-bar" style="margin-top:16px">' + UI.btn(isNew ? '등록' : '저장', { cls: 'primary', type: 'submit', attrs: 'data-qa="n-save"' }) + UI.btn('임시저장', { attrs: 'data-draft' }) + UI.btn('취소', { attrs: 'data-cancel-form' }) + (isNew ? '' : '<span class="sp" style="flex:1"></span>' + UI.btn('공고 삭제', { cls: 'danger', icon: 'trash', attrs: 'data-del-one' })) + '</div></div>' +
      '<aside class="about"><h2>이용자 검색 미리보기</h2><p class="small muted" style="margin-bottom:8px">입력하는 대로 바뀌어요</p><div id="n-preview"></div><hr><h2>등록 뒤</h2><ul class="stats"><li>' + I('search') + '<span>이용자 공고 검색에 바로 표시</span></li><li>' + I('bell') + '<span>선호 조건이 맞는 이용자에게 알림</span></li><li>' + I('chart-histogram') + '<span>분석 집계에 다음 날 반영</span></li></ul></aside></form></div>';
    function docRows(list) { return list.length ? list.map(function (d, i) { return '<li>' + I(/csv$/.test(d) ? 'file-csv' : 'file-pdf') + '<span class="nm">' + esc(d) + '</span>' + UI.btn('', { cls: 'sm invisible', icon: 'cross-small', attrs: 'data-rm-doc="' + i + '" aria-label="' + esc(d) + ' 빼기"' }) + '</li>'; }).join('') : '<li class="muted">붙인 서류가 없어요</li>'; }
    return {
      title: title, tab: 'notices', crumbs: [['공고 관리', '#/notices'], [isNew ? '공고 등록' : n.id]], html: html,
      after: function () {
        var f = $('#nform'), dirty = false, shown = false;
        function val() {
          var d = f['n-deadline'].value, dd = d ? new Date(d + 'T00:00:00') : null;
          return { title: f['n-title'].value.trim(), agency: f['n-agency'].value.trim(), kind: f['n-kind'].value, region: f['n-region'].value, type: f['n-type'].value, budget: f['n-budget'].value === '' ? '' : Math.round(+f['n-budget'].value), method: f['n-method'].value, hour: +f['n-hour'].value, deadline: d, daysLeft: dd ? Math.round((dd - GS.today) / 864e5) : null, docs: docs.slice() };
        }
        function check(x, show) {
          var e = [];
          if (!x.title) e.push(['n-title', '공고명을 입력해 주세요']);
          if (!x.agency) e.push(['n-agency', '발주기관을 입력해 주세요']);
          if (!x.region) e.push(['n-region', '지역을 골라 주세요']);
          if (!x.type) e.push(['n-type', '공종을 골라 주세요']);
          if (x.budget === '' || x.budget <= 0) e.push(['n-budget', '기초금액을 원 단위로 입력해 주세요']);
          if (!x.deadline) e.push(['n-deadline', '입찰마감일을 골라 주세요']); else if (x.daysLeft < 0) e.push(['n-deadline', '오늘 이후 날짜를 골라 주세요']);
          $$('.field-err', f).forEach(function (p) { if (p.id) p.innerHTML = ''; });
          $$('.invalid', f).forEach(function (p) { p.classList.remove('invalid'); });
          if (show) e.forEach(function (x2) { $('#' + x2[0] + '-err').innerHTML = I('exclamation') + x2[1]; $('#' + x2[0]).parentNode.classList.add('invalid'); });
          return e;
        }
        function preview() {
          var x = val();
          var pn = GS.finishNotice({ id: n ? n.id : 'R26BK00000000', title: x.title || '공고명', agency: x.agency || '발주기관', region: x.region || 'gyeonggi', type: x.type || 'civil', kind: x.kind, budget: +x.budget || 0, daysLeft: x.daysLeft == null ? 30 : Math.max(0, x.daysLeft), regDaysAgo: 0, method: x.method, hour: x.hour });
          $('#n-budget-fmt').textContent = x.budget ? GS.fmtMoney(+x.budget) : '숫자만 입력';
          $('#n-preview').innerHTML = '<div class="rcard" style="grid-template-columns:minmax(0,1fr)"><div><div class="rc-t"><span class="ini">' + esc((x.agency || '발').charAt(0)) + '</span><span style="font-size:16px;line-height:24px;font-weight:600;color:var(--accent)">' + esc(pn.title) + '</span></div><p class="rc-desc">' + esc(pn.method + ' · ' + (pn.regionLimit ? GS.regionName(pn.region) + ' 지역제한' : '전국') + ' · ' + pn.license + ' 면허') + '</p><ul class="rc-meta"><li>' + esc(pn.agency) + '</li><li>' + GS.typeName(pn.type) + '</li><li>마감 ' + GS.fmtDate(pn.deadline) + '</li></ul><div class="amt" style="text-align:left;margin-top:8px">' + (pn.budget ? GS.fmtMoney(pn.budget) : '—') + '</div></div></div>';
        }
        preview();
        f.addEventListener('input', function () { dirty = true; preview(); if (shown) check(val(), true); });
        f.addEventListener('change', function () { dirty = true; preview(); if (shown) check(val(), true); });
        function save(status) {
          var x = val(), errs = check(x, status === '게시중'); shown = status === '게시중';
          if (status === '임시저장' && !x.title) { errs = [['n-title', '임시저장하려면 공고명은 있어야 해요']]; $('#n-title-err').innerHTML = I('exclamation') + errs[0][1]; }
          else if (status === '임시저장') errs = [];
          if (errs.length) { $('#' + errs[0][0]).focus(); return; }
          var obj = isNew ? { id: GS.newId(), source: '직접', watchers: 0, corrections: 0, qna: 0, regDaysAgo: 0 } : JSON.parse(JSON.stringify(n));
          obj.title = x.title; obj.agency = x.agency || '미입력'; obj.kind = x.kind; obj.region = x.region || 'gyeonggi'; obj.type = x.type || 'civil'; obj.budget = +x.budget || 0; obj.method = x.method; obj.hour = x.hour;
          obj.daysLeft = x.daysLeft == null ? 30 : x.daysLeft; obj.status = status; obj.docs = docs.slice();
          if (!isNew) { obj.regDaysAgo = n.regDaysAgo; obj.reg = n.reg; }
          obj = GS.finishNotice(obj);
          GS.saveNotice(obj, isNew);
          var msg = (isNew ? '공고를 ' + (status === '게시중' ? '등록' : '임시저장') + '했어요' : '공고를 저장했어요') + (status === '게시중' ? ' · 이용자 검색에 바로 보여요' : '');
          if (status === '게시중' && isNew) {
            var pr = GS.prefs();
            if (pr.regions.indexOf(obj.region) >= 0 && pr.types.indexOf(obj.type) >= 0) { GS.pushAlert({ kind: 'new', target: obj.id, title: obj.title }); msg += ' · 선호 조건이 맞는 이용자 1명에게 알림을 보냈어요'; }
          }
          dirty = false;
          location.hash = status === '임시저장' ? '#/notices?m=draft' : '#/notices';
          UI.toast(msg, { link: status === '게시중' ? ['이용자 화면에서 보기', 'index.html#/notice/' + obj.id] : null, ms: 6000 });
        }
        f.addEventListener('submit', function (e) { e.preventDefault(); save('게시중'); });
        f.addEventListener('click', function (e) {
          var b;
          if (e.target.closest('[data-draft]')) { save('임시저장'); return; }
          if (e.target.closest('[data-cancel-form]')) { if (!dirty) { location.hash = '#/notices'; return; } UI.dialog({ title: '작성 취소', body: '<p>작성 중인 내용이 사라집니다. 취소할까요?</p>', ok: '작성 취소', cancel: '계속 작성', danger: true }).then(function (ok) { if (ok) { dirty = false; location.hash = '#/notices'; } }); return; }
          if (e.target.closest('[data-add-doc]')) { var nx = SAMPLE_DOCS.filter(function (d) { return docs.indexOf(d) < 0; })[0]; if (!nx) { UI.toast('붙일 수 있는 서류를 모두 붙였어요', { icon: 'info', ms: 2500 }); return; } docs.push(nx); $('#n-docs').innerHTML = docRows(docs); dirty = true; return; }
          if ((b = e.target.closest('[data-rm-doc]'))) { docs.splice(+b.getAttribute('data-rm-doc'), 1); $('#n-docs').innerHTML = docRows(docs); dirty = true; return; }
          if (e.target.closest('[data-del-one]')) { UI.confirm('공고 삭제', '삭제하면 이용자 검색에서도 사라집니다. ‘' + esc(n.title) + '’을(를) 삭제할까요?').then(function (ok) { if (!ok) return; GS.deleteNotices([n.id]); dirty = false; location.hash = '#/notices'; UI.toast('공고를 삭제했어요', { icon: 'trash' }); }); }
        });
      }
    };
  }

  /* ---------- 관리자 로그인 ---------- */
  A.screens.login = function (r) {
    var next = r.q.next || '#/dashboard';
    var html = '<div class="auth"><main class="auth-main" id="main"><span class="auth-logo">' + UI.LOGO + '</span><h1 data-qa="page-title">공사온 관리자 로그인</h1>' + (r.q.next ? '<div class="auth-form"><div class="auth-msg">' + I('info') + ' 로그아웃했어요. 다시 로그인하면 보던 화면으로 돌아가요.</div></div>' : '') +
      '<form class="auth-form" id="al-form" novalidate><div class="fld"><label class="field-label" for="al-id">관리자 이메일</label><label class="inp h40"><input id="al-id" data-qa="login-id" type="email" value="doyoon.park@gongsaon.example"></label><p class="field-err" id="al-id-err"></p></div>' +
      '<div class="fld"><label class="field-label" for="al-pw">비밀번호</label><label class="inp h40"><input id="al-pw" type="password" value="demo-password"></label><p class="field-err" id="al-pw-err"></p></div>' + UI.btn('로그인', { cls: 'primary block lg', type: 'submit', attrs: 'data-qa="login-submit"' }) +
      '<p class="auth-alt"><a href="index.html#/home">이용자 화면으로 가기</a></p></form></main><footer class="auth-foot"><a href="index.html#/help">도움말</a><span>시연용 프로토타입 · 샘플 데이터</span><span class="reset-slot" id="reset-slot"></span></footer></div>';
    return { bare: true, title: '관리자 로그인', html: html, after: function () {
      $('#al-form').addEventListener('submit', function (e) { e.preventDefault(); var ok = /@/.test($('#al-id').value) && $('#al-pw').value; $('#al-id-err').innerHTML = /@/.test($('#al-id').value) ? '' : I('exclamation') + '이메일을 입력해 주세요'; $('#al-pw-err').innerHTML = $('#al-pw').value ? '' : I('exclamation') + '비밀번호를 입력해 주세요'; if (!ok) return; GS.sset('admin', null); location.replace(next.indexOf('#/login') === 0 ? '#/dashboard' : next); });
    } };
  };
})(window);
