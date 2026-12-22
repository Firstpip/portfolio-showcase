/* 모음셈 관리자(PC) — admin.html. 해시 경로, 같은 출처 localStorage(moeum.v1)를 사용자 화면과 함께 쓴다. */
(function () {
  'use strict';
  var M = window.Moeum, UI = window.UI, esc = M.esc, ic = UI.icon;
  var app = document.getElementById('app');
  var ADMINS = {
    admin: { id: 'admin', name: '이하준', role: 'super', roleLabel: '총괄', title: '총괄 관리자', email: 'hajun.lee@hangyeol.example', avatar: 'avatar-lee-hajun', pw: 'demo1234' },
    group03: { id: 'group03', name: '박도윤', role: 'group', roleLabel: '그룹 관리자', title: '3그룹 동북권 관리자', email: 'doyun.park@hangyeol.example', avatar: 'avatar-park-doyun', groupId: 'g03', pw: 'demo1234' }
  };
  var S = function () { return M.load(); };
  var me = function () { var s = S().adminSession; return s ? ADMINS[s.id] : null; };
  var isSuper = function () { var m = me(); return m && m.role === 'super'; };
  var inScope = function (gid) { var m = me(); return !m || m.role === 'super' || m.groupId === gid; };
  var groups = function () { return S().groups.filter(function (g) { return inScope(g.id); }); };
  var receipts = function () { return S().receipts.filter(function (r) { return inScope(r.groupId); }); };
  var byNewest = function (a, b) { return a.submittedAt < b.submittedAt ? 1 : a.submittedAt > b.submittedAt ? -1 : 0; };
  var pendingList = function () { return receipts().filter(function (r) { return r.status === 'pending' && !r.deletedAt; }).sort(byNewest); };
  var logAct = function (screen, act) { var m = me(); if (!m) return; M.log(m.name, m.roleLabel, screen, act); };

  /* ---------------- 셸 ---------------- */
  function navItems() {
    var items = [
      ['dashboard', '#/', 'dashboard', '대시보드'],
      ['pending', '#/pending', 'hourglass-end', '검수 대기'],
      ['receipts', '#/receipts', 'receipt', '영수증 내역'],
      ['export', '#/export', 'file-export', '내보내기']
    ];
    if (isSuper()) { items.push(['groups', '#/groups', 'users-alt', '그룹·계정']); items.push(['settings', '#/settings', 'settings', '설정']); }
    return items;
  }
  function shortcutGroups() {
    return groups().map(function (g) { return { g: g, n: M.groupStats(g, 'this').pending }; })
      .sort(function (a, b) { return b.n - a.n || a.g.no - b.g.no; }).slice(0, isSuper() ? 4 : 1);
  }
  function sidebar(cur) {
    var m = me(), h = '';
    h += '<div class="side-h menu-anchor"><button type="button" class="si" data-testid="team-menu" data-menu="team-menu" aria-haspopup="menu" aria-expanded="false" aria-controls="team-menu">' +
      '<span class="logo" aria-hidden="true">모</span><span class="lbl">한결지원사업단</span>' + ic('angle-small-down', 'chev') + '</button>' + teamMenu() + '</div>';
    h += '<nav class="side-b" aria-label="관리자 메뉴"><div class="side-sec">';
    navItems().forEach(function (n) {
      var cnt = n[0] === 'pending' ? '<span class="cnt">' + pendingList().length + '</span>' : '';
      h += '<a class="si" href="' + n[1] + '" data-nav="' + n[0] + '"' + (cur === n[0] ? ' aria-current="page"' : '') + '>' + ic(n[2]) + '<span class="lbl">' + n[3] + '</span>' + cnt + '</a>';
    });
    h += '</div><div class="side-sec"><h2 class="side-head">검수 대기 많은 그룹</h2>';
    shortcutGroups().forEach(function (x) {
      h += '<a class="si" href="#/groups/' + x.g.id + '" data-nav="group-' + x.g.id + '"' + (cur === 'group-' + x.g.id ? ' aria-current="page"' : '') + '><span class="lbl">' + esc(x.g.name) + '</span><span class="cnt">' + x.n + '건</span></a>';
    });
    h += '</div><div class="side-spacer"></div><div class="side-sec">';
    if (isSuper()) h += '<a class="si" href="#/access-log" data-nav="access-log"' + (cur === 'access-log' ? ' aria-current="page"' : '') + '>' + ic('shield-check') + '<span class="lbl">접근 기록</span></a>';
    h += '<a class="si" href="index.html#/" data-nav="to-user">' + ic('mobile-notch') + '<span class="lbl">사용자 화면</span></a>';
    h += '</div></nav>';
    h += '<div class="side-f menu-anchor"><button type="button" class="si acct" data-menu="acct-menu" aria-haspopup="menu" aria-expanded="false" aria-controls="acct-menu" aria-label="계정 메뉴 — ' + esc(m.name) + '">' +
      '<img src="assets/img/' + m.avatar + '.webp" alt=""><span class="who"><b>' + esc(m.name) + '</b><small>' + esc(m.title) + '</small></span>' + ic('angle-small-up', 'chev') + '</button>' + acctMenu() + '</div>';
    return h;
  }
  function teamMenu() {
    var m = me(), h = '<div class="menu" id="team-menu" role="menu" aria-label="조직 메뉴">';
    if (isSuper()) h += '<button type="button" class="mi" role="menuitem" data-act="go" data-to="#/settings">' + ic('settings') + '설정</button><div class="msep" role="separator"></div>';
    h += '<div class="mhead">계정 전환</div>';
    Object.keys(ADMINS).forEach(function (k) {
      var a = ADMINS[k];
      h += '<button type="button" class="mi" role="menuitem" data-act="switch" data-id="' + k + '"><img src="assets/img/' + a.avatar + '.webp" alt="">' + esc(a.name) + ' · ' + esc(a.title) + (m.id === k ? ic('check', 'ok') : '') + '</button>';
    });
    if (isSuper()) h += '<div class="msep" role="separator"></div><button type="button" class="mi" role="menuitem" data-act="go" data-to="#/groups?add=1">' + ic('plus') + '그룹 추가…</button>';
    return h + '</div>';
  }
  function acctMenu() {
    return '<div class="menu" id="acct-menu" role="menu" aria-label="계정 메뉴">' +
      '<button type="button" class="mi" role="menuitem" data-act="go" data-to="#/account">' + ic('user') + '내 계정</button>' +
      '<button type="button" class="mi" role="menuitem" data-act="go" data-to="#/privacy">' + ic('lock') + '개인정보 처리방침</button>' +
      '<div class="msep" role="separator"></div>' +
      '<button type="button" class="mi" role="menuitem" data-act="logout">' + ic('sign-out-alt') + '로그아웃</button></div>';
  }
  function foot() {
    return '<footer class="foot"><span>시연용 프로토타입 · 샘플 데이터 — 한결지원사업단(가상 조직)</span><span class="foot-r"><span>아이콘: Uicons by Flaticon</span>' +
      '<a class="link" href="index.html#/" data-testid="to-user">사용자 화면</a></span></footer>';
  }
  function shell(cur, inner, narrow) {
    var m = me();
    return '<aside class="side">' + sidebar(cur) + '</aside>' +
      '<header class="mh"><button type="button" class="mh-btn" data-act="drawer" aria-label="메뉴 열기">' + ic('menu-burger') + '</button>' +
      '<button type="button" class="mh-acct" data-act="go" data-to="#/account" aria-label="내 계정">' + esc(m.name) + '<img src="assets/img/' + m.avatar + '.webp" alt=""></button></header>' +
      '<main class="main"><div class="panel" data-testid="main-panel"><div class="wrap' + (narrow ? ' narrow' : '') + '">' + inner + foot() + '</div></div></main>' +
      '<div class="drawer" id="drawer"></div>';
  }

  /* ---------------- 공통 조각 ---------------- */
  function srcBadge(src) { return src === 'missing' ? UI.badge('yellow', '확인 필요') : src === 'manual' ? UI.badge('zinc', '직접 입력') : '<span class="small muted">자동 인식</span>'; }
  function backLink(href, label) { return '<a class="back" href="' + href + '">' + ic('angle-small-left') + esc(label) + '</a>'; }
  function groupCell(g) { return '<span class="cell-g">' + UI.initials(g) + esc(g.name) + '</span>'; }
  function bar(rate) { var w = Math.max(0, Math.min(100, rate)); return '<span class="bar"><span class="bar-t" aria-hidden="true"><span class="bar-f" style="width:' + w.toFixed(1) + '%"></span></span><span class="bar-v">' + M.pct(rate) + '</span></span>'; }
  function empty(msg, btn) { return '<div class="empty"><p class="text">' + esc(msg) + '</p>' + (btn || '') + '</div>'; }

  /* ---------------- 대시보드 ---------------- */
  function dashboard(q) {
    var pid = q.get('period') || 'this', gid = q.get('group') || 'all';
    if (!isSuper()) gid = me().groupId;
    var gs = groups().filter(function (g) { return gid === 'all' || g.id === gid; });
    var tot = { budget: 0, spent: 0, cum: 0, pending: 0 }, prev = { spent: 0, cum: 0 };
    var prevId = pid === 'this' ? 'last' : null;
    var rows = gs.map(function (g) {
      var st = M.groupStats(g, pid); tot.budget += g.budget; tot.spent += st.spent; tot.cum += st.cum; tot.pending += st.pending;
      if (prevId) { var p = M.groupStats(g, prevId); prev.spent += p.spent; prev.cum += p.cum; }
      return { g: g, st: st };
    });
    var fix = receipts().filter(function (r) { return r.status === 'needs-fix' && !r.deletedAt && (gid === 'all' || r.groupId === gid); }).length;
    var rate = tot.budget ? tot.cum / tot.budget * 100 : 0;
    var pr = M.period(pid);
    var chg = function (v) { return UI.badge(v >= 0 ? 'lime' : 'pink', (v >= 0 ? '+' : '') + v.toFixed(1) + '%'); };
    var stat = function (l, v, sub) { return '<div class="stat"><hr class="divider"><div class="stat-l">' + l + '</div><div class="stat-v">' + v + '</div><div class="stat-s">' + sub + '</div></div>'; };
    var spentSub = prevId ? chg(prev.spent ? (tot.spent - prev.spent) / prev.spent * 100 : 0) + '<span>지난달 대비</span>' : '<span>' + esc(pr.label) + '</span>';
    var rateSub = prevId ? UI.badge('lime', '+' + ((tot.cum - prev.cum) / (tot.budget || 1) * 100).toFixed(1) + '%p') + '<span>지난달 말 대비</span>' : '<span>' + (pid === 'last' ? '2026.11.30' : '2026.12.22') + ' 기준 누적</span>';
    var gOpts = [['all', '전체 그룹 (' + groups().length + ')']].concat(groups().map(function (g) { return [g.id, g.name]; }));
    var h = '<h1 class="h1">' + (isSuper() ? '대시보드' : esc(M.group(me().groupId).name) + ' 대시보드') + '</h1>' +
      '<div class="sec-row" style="margin-top:32px"><h2 class="h2">' + esc(pr.label.replace(/ \(.*\)/, '')) + ' 집행</h2><div class="row" style="flex:none;gap:12px">' +
      (isSuper() ? '<span style="width:200px">' + UI.select('aria-label="그룹 선택" data-act="dash-filter" name="group"', gOpts, gid) + '</span>' : '') +
      '<span style="width:200px">' + UI.select('aria-label="기간 선택" data-act="dash-filter" name="period"', M.PERIODS.map(function (p) { return [p.id, p.label]; }), pid) + '</span></div></div>' +
      '<div class="stats">' +
      stat('총 예산', M.won(tot.budget), '<span>' + gs.length + '개 그룹 합계</span>') +
      stat('집행액', M.won(tot.spent), spentSub) +
      stat('누적 집행률', M.pct(rate), rateSub) +
      stat('검수 대기', tot.pending + '건', fix ? UI.badge('yellow', '보완 요청 ' + fix + '건') + '<span>사용자 수정 중</span>' : '<span>보완 요청 0건</span>') +
      '</div>' +
      '<h2 class="h2" style="margin-top:56px">그룹별 예산·집행률</h2>' +
      '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl" data-testid="group-table"><thead><tr><th>그룹</th><th>관리자</th><th class="num">예산</th><th class="num">집행액</th><th>누적 집행률</th><th class="num">검수 대기</th></tr></thead><tbody>' +
      rows.map(function (x) {
        return '<tr data-href="#/groups/' + x.g.id + '" tabindex="0"><td>' + groupCell(x.g) + '</td><td>' + esc(x.g.manager) + '</td><td class="num">' + M.won(x.g.budget) + '</td><td class="num">' + M.won(x.st.spent) + '</td><td>' + bar(x.st.rate) + '</td><td class="num">' + (x.st.pending ? x.st.pending + '건' : '<span class="mut">0건</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    return { nav: 'dashboard', title: '대시보드', html: h };
  }

  /* ---------------- 검수 대기 ---------------- */
  function pending(q) {
    var term = (q.get('q') || '').trim(), sort = q.get('sort') || 'new';
    var list = pendingList();
    if (term) list = list.filter(function (r) { var u = M.user(r.userId), g = M.group(r.groupId); return (r.merchant + ' ' + (u ? u.name : '') + ' ' + (g ? g.name : '') + ' ' + r.id).indexOf(term) >= 0; });
    if (sort === 'amount') list.sort(function (a, b) { return b.amount - a.amount; });
    if (sort === 'warn') list.sort(function (a, b) { return b.warnings.length - a.warnings.length || byNewest(a, b); });
    var h = '<div class="ph"><div style="max-width:576px;flex:1"><h1 class="h1">검수 대기</h1><div class="ph-tools">' +
      '<span class="input" style="flex:1">' + ic('search') + '<input type="search" placeholder="가맹점·사용자·그룹 찾기" aria-label="검수 대기 찾기" data-act="search" data-key="q" value="' + esc(term) + '"></span>' +
      '<span style="width:160px">' + UI.select('aria-label="정렬" data-act="qset" data-key="sort"', [['new', '최신 접수순'], ['amount', '금액 큰 순'], ['warn', '경고 있는 건 먼저']], sort) + '</span></div></div>' +
      '<button type="button" class="btn btn-dark" data-testid="start-review" data-act="start-review"' + (list.length ? '' : ' disabled') + '>첫 건부터 검수</button></div>';
    if (!list.length) h += '<div style="margin-top:40px">' + empty(term ? '「' + term + '」에 맞는 검수 대기 영수증이 없습니다.' : '검수할 영수증이 없습니다.', '<a class="btn btn-outline" href="#/receipts" style="margin-top:16px">영수증 내역 보기</a>') + '</div>';
    else h += '<ul class="elist">' + list.map(function (r) {
      var u = M.user(r.userId), g = M.group(r.groupId);
      return '<li><div class="erow"><a class="erow-a" href="#/receipts/' + r.id + '" data-testid="pending-item" data-merchant="' + esc(r.merchant) + '"><div class="erow-l">' + M.figure(r, { cls: 'rc-thumb' }) +
        '<div><div class="erow-t">' + esc(r.merchant) + '</div><div class="erow-m">' + M.dt(r.paidAt) + ' · ' + esc(g ? g.name : '') + ' · ' + esc(u ? u.name : '') + '</div>' +
        '<div class="erow-m2">' + M.won(r.amount) + ' · ' + M.typeLabel(r.type) + ' · 접수 ' + M.dt(r.submittedAt) + '</div></div></div></a>' +
        '<div class="erow-r"><span class="erow-chips">' + (r.warnings.length ? UI.badge('yellow', '경고 ' + r.warnings.length) : '') + UI.chip(r.status) + '</span>' +
        '<span class="menu-anchor"><button type="button" class="btn btn-plain btn-icon" data-menu="m-' + r.id + '" aria-haspopup="menu" aria-expanded="false" aria-controls="m-' + r.id + '" aria-label="' + esc(r.merchant) + ' 더 보기">' + ic('menu-dots-vertical') + '</button>' +
        '<div class="menu" id="m-' + r.id + '" role="menu" style="right:0;top:40px"><button type="button" class="mi" role="menuitem" data-act="go" data-to="#/receipts/' + r.id + '">' + ic('search') + '검수 열기</button>' +
        '<button type="button" class="mi" role="menuitem" data-act="go" data-to="#/groups/' + r.groupId + '">' + ic('users-alt') + esc(g ? g.name : '') + ' 보기</button></div></span></div></div></li>';
    }).join('') + '</ul>';
    return { nav: 'pending', title: '검수 대기', html: h };
  }

  /* ---------------- 영수증 내역 ---------------- */
  var TABS = [['all', '전체'], ['pending', '검수 대기'], ['needs-fix', '보완 요청'], ['approved', '승인'], ['rejected', '반려'], ['deleted', '삭제']];
  function receiptsScreen(q) {
    var st = q.get('status') || 'all', gid = q.get('group') || 'all', pid = q.get('period') || 'all', term = (q.get('q') || '').trim();
    var base = receipts().filter(function (r) { return (gid === 'all' || r.groupId === gid) && (pid === 'all' || M.inPeriod(r.paidAt, pid)); });
    if (term) base = base.filter(function (r) { var u = M.user(r.userId); return (r.id + ' ' + r.merchant + ' ' + (u ? u.name : '')).indexOf(term) >= 0; });
    var cnt = {}; TABS.forEach(function (t) { cnt[t[0]] = 0; });
    base.forEach(function (r) { var s = M.statusOf(r); cnt[s]++; if (s !== 'deleted') cnt.all++; });
    var list = base.filter(function (r) { var s = M.statusOf(r); return st === 'all' ? s !== 'deleted' : s === st; }).sort(function (a, b) { return a.paidAt < b.paidAt ? 1 : -1; });
    var gOpts = [['all', '전체 그룹']].concat(groups().map(function (g) { return [g.id, g.name]; }));
    var h = '<div class="ph"><h1 class="h1">영수증 내역</h1><a class="btn btn-dark" href="#/export">' + '내보내기</a></div>' +
      '<div class="ph-tools"><span class="input" style="width:320px">' + ic('search') + '<input type="search" placeholder="접수번호·가맹점·사용자" aria-label="영수증 찾기" data-act="search" data-key="q" value="' + esc(term) + '"></span>' +
      (isSuper() ? '<span style="width:200px">' + UI.select('aria-label="그룹" data-act="qset" data-key="group"', gOpts, gid) + '</span>' : '') +
      '<span style="width:200px">' + UI.select('aria-label="기간" data-act="qset" data-key="period"', [['all', '전체 기간']].concat(M.PERIODS.slice(0, 3).map(function (p) { return [p.id, p.label]; })), pid) + '</span></div>' +
      '<div class="tabs" role="tablist" aria-label="상태" style="margin-top:24px">' + TABS.map(function (t) {
        return '<button type="button" class="tab" role="tab" aria-selected="' + (st === t[0]) + '" data-act="qset" data-key="status" data-val="' + t[0] + '">' + t[1] + ' <span class="cnt">' + cnt[t[0]] + '</span></button>';
      }).join('') + '</div>';
    if (!list.length) h += '<div style="margin-top:24px">' + empty(term ? '「' + term + '」에 맞는 영수증이 없습니다.' : (TABS.filter(function (t) { return t[0] === st; })[0][1]) + ' 상태인 영수증이 없습니다.') + '</div>';
    else h += '<div class="tbl-wrap" style="margin-top:8px"><table class="tbl" data-testid="receipts-table"><thead><tr><th>접수번호</th><th>결제일</th><th>사용자</th><th>그룹</th><th>가맹점</th><th class="num">금액</th><th>상태</th></tr></thead><tbody>' +
      list.map(function (r) {
        var u = M.user(r.userId), g = M.group(r.groupId), s = M.statusOf(r);
        return '<tr data-href="#/receipts/' + r.id + '?from=receipts" tabindex="0"' + (s === 'deleted' ? ' class="is-off"' : '') + '><td class="tnum">' + r.id + '</td><td class="mut tnum">' + M.date(r.paidAt) + '</td><td>' + esc(u ? u.name : '') + '</td><td>' + (g ? groupCell(g) : '') + '</td><td>' + esc(r.merchant) + '</td><td class="num">' + M.won(r.amount) + '</td><td>' + UI.chip(s) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    return { nav: 'receipts', title: '영수증 내역', html: h };
  }

  /* ---------------- 검수 상세 ---------------- */
  function reviewHead(r, from) {
    var u = M.user(r.userId), g = M.group(r.groupId), s = M.statusOf(r), open = s === 'pending';
    var dis = open ? '' : ' disabled aria-disabled="true" title="이미 처리한 영수증입니다"';
    return backLink(from === 'receipts' ? '#/receipts' : '#/pending', from === 'receipts' ? '영수증 내역' : '검수 대기') +
      '<div class="title-row" style="margin-top:32px"><h1 class="h1">영수증 ' + r.id + '</h1>' + UI.chip(s) + '</div>' +
      '<div class="meta-row"><div class="meta"><span>' + ic('money-bill-wave') + '<b class="tnum" style="font-weight:400">' + M.won(r.amount) + '</b></span><span>' + ic('calendar') + '<span class="tnum">' + M.dt(r.paidAt) + '</span></span>' +
      '<span>' + ic('users-alt') + esc(g ? g.name : '') + ' · ' + esc(u ? u.name : '') + '</span></div>' +
      '<div class="actions"><button type="button" class="btn btn-outline btn-danger" data-act="reject" data-id="' + r.id + '"' + dis + '>반려</button>' +
      '<button type="button" class="btn btn-outline" data-act="fix" data-id="' + r.id + '"' + dis + '>보완 요청</button>' +
      '<button type="button" class="btn btn-dark" data-testid="approve" data-act="approve" data-id="' + r.id + '"' + dis + '>승인</button></div></div>';
  }
  function reviewSections(r, opt) {
    opt = opt || {};
    var c = r.calc || M.calc(r.amount, r.type, S().taxRates), f = r.fields || {};
    var dl = function (rows) { return '<dl class="dl"' + (opt.dt ? ' style="grid-template-columns:' + opt.dt + ' auto"' : '') + '>' + rows.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('') + '</dl>'; };
    var sec = function (t, body, first) { return '<h2 class="h2 sec-h"' + (first && opt.firstTop != null ? ' style="margin-top:' + opt.firstTop + 'px"' : '') + '>' + t + '</h2><hr class="divider">' + body; };
    var h = '';
    h += sec('인식 값', dl([
      ['가맹점', esc(r.merchant) + '<span class="src">' + srcBadge(f.merchant) + '</span>'],
      ['사업자번호', '<span class="tnum">' + esc(r.bizNo || '없음(간이영수증)') + '</span><span class="src">' + srcBadge(f.bizNo) + '</span>'],
      ['결제 일시', '<span class="tnum">' + M.dt(r.paidAt) + '</span><span class="src">' + srcBadge(f.paidAt) + '</span>'],
      ['금액', '<span class="tnum">' + M.won(r.amount) + '</span><span class="src">' + srcBadge(f.amount) + '</span>'],
      ['품목', esc(r.items) + '<span class="src">' + srcBadge(f.items) + '</span>'],
      ['지출 유형', M.typeLabel(r.type)]
    ]), true);
    h += sec('규칙 경고', r.warnings.length ? dl(r.warnings.map(function (w) { return [UI.badge('yellow', '경고') + ' ' + esc(w.label), esc(w.detail)]; }).concat([['사용자 사유', esc(r.reason || '—')]])) : '<p class="text" style="padding:12px 0">경고 없음 — 시간·키워드·한도 규칙에 걸리지 않았습니다.</p>');
    h += sec('세금 계산', dl([
      ['금액', '<span class="tnum">' + M.won(c.amount) + '</span>'],
      ['공급가액', '<span class="tnum">' + M.won(c.supply) + '</span>'],
      ['부가세(공제액)', '<span class="tnum">' + M.won(c.deduct) + '</span>'],
      ['원천세', '<span class="tnum">' + M.won(c.withholding) + '</span>' + (c.withholding ? ' <span class="muted">(소득세 ' + M.won(c.income) + ' + 지방소득세 ' + M.won(c.local) + ')</span>' : '')],
      ['실지급액', '<b class="tnum" style="font-weight:600">' + M.won(c.net) + '</b>']
    ]));
    h += sec('처리 이력', '<ol class="hist">' + r.history.map(function (x) {
      return '<li data-testid="history-item" data-action="' + x.action + '"><span class="hist-t tnum">' + M.dt(x.at) + '</span><span class="hist-w">' + esc(x.who) + ' <span class="muted">' + esc(x.role) + '</span></span><span class="hist-a"><b>' + esc(x.label) + '</b>' + (x.note ? ' <span class="muted">— ' + esc(x.note) + '</span>' : '') + '</span></li>';
    }).join('') + '</ol>');
    return h;
  }
  function viewer(r, cls) {
    return '<div class="viewer ' + (cls || '') + '" data-id="' + r.id + '"><div class="vw-bar" role="toolbar" aria-label="원본 보기 도구">' +
      '<button type="button" class="btn btn-plain btn-icon" data-act="vw" data-op="out" aria-label="축소">' + ic('zoom-out') + '</button>' +
      '<span class="vw-z tnum" aria-live="polite">100%</span>' +
      '<button type="button" class="btn btn-plain btn-icon" data-act="vw" data-op="in" aria-label="확대">' + ic('zoom-in') + '</button>' +
      '<span class="vw-sep"></span><button type="button" class="btn btn-plain" data-act="vw" data-op="fit">' + ic('expand') + '맞춤</button>' +
      '<button type="button" class="btn btn-plain" data-act="vw" data-op="rot">' + ic('rotate-right') + '90° 회전</button></div>' +
      '<div class="vw-stage" tabindex="0" aria-label="영수증 원본 — 끌어서 이동, +·− 키로 확대·축소"><div class="vw-fig">' + M.figure(r, { eager: true, rot: 0, cls: 'rc-view' }) + '</div></div></div>';
  }
  function review(id, q) {
    var r = M.receipt(id);
    if (!r || !inScope(r.groupId)) return notFound();
    var from = q.get('from');
    // 원본(왼쪽 고정) + 처리 결과·인식 값·경고·계산·이력(오른쪽) 나란히
    var h = reviewHead(r, from) + '<div class="rv-a"><div class="rv-a-l"><h2 class="h2">원본</h2><hr class="divider" style="margin-top:16px">' + viewer(r, 'vw-side') + '</div><div class="rv-a-r">' + reviewSections(r, { dt: '160px' }) + '</div></div>';
    var m = me(), last = S().accessLog[0];
    if (!(last && last.who === m.name && last.act === '조회 ' + r.id)) { logAct('검수 상세', '조회 ' + r.id); M.save(); }
    return { nav: 'pending', title: '영수증 ' + r.id, html: h, after: function () { document.querySelectorAll('.viewer').forEach(initViewer); } };
  }

  /* 원본 보기: 확대/축소·맞춤·회전·끌어서 이동 */
  function initViewer(v) {
    var stage = v.querySelector('.vw-stage'), fig = v.querySelector('.vw-fig'), rc = fig.querySelector('.rc'), z = v.querySelector('.vw-z');
    var r = M.receipt(v.getAttribute('data-id')) || {};
    var st = { zoom: 1, rot: 0 };
    var aspect = r.aspect || 0.75;
    function apply(keepCenter) {
      var sw = stage.clientWidth - 32, sh = stage.clientHeight - 32;
      var a = st.rot % 180 ? 1 / aspect : aspect;
      var fitW = Math.min(sw, sh * a);
      var w = fitW * st.zoom, hgt = w / a;
      var cx = stage.scrollLeft + stage.clientWidth / 2, cy = stage.scrollTop + stage.clientHeight / 2, ow = fig.offsetWidth || 1, oh = fig.offsetHeight || 1;
      rc.style.width = w + 'px'; rc.style.height = hgt + 'px'; rc.setAttribute('data-rot', String(st.rot === 270 ? -90 : st.rot));
      fig.style.width = Math.max(w + 32, stage.clientWidth) + 'px'; fig.style.height = Math.max(hgt + 32, stage.clientHeight) + 'px';
      if (keepCenter) { stage.scrollLeft = cx / ow * fig.offsetWidth - stage.clientWidth / 2; stage.scrollTop = cy / oh * fig.offsetHeight - stage.clientHeight / 2; }
      z.textContent = Math.round(st.zoom * 100) + '%';
      v.querySelector('[data-op=out]').disabled = st.zoom <= 1;
      v.querySelector('[data-op=in]').disabled = st.zoom >= 4;
    }
    v._op = function (op) {
      if (op === 'in') st.zoom = Math.min(4, +(st.zoom + 0.5).toFixed(2));
      if (op === 'out') st.zoom = Math.max(1, +(st.zoom - 0.5).toFixed(2));
      if (op === 'fit') { st.zoom = 1; }
      if (op === 'rot') st.rot = (st.rot + 90) % 360;
      apply(op !== 'fit' && op !== 'rot');
    };
    stage.addEventListener('keydown', function (e) { if (e.key === '+' || e.key === '=') { e.preventDefault(); v._op('in'); } if (e.key === '-') { e.preventDefault(); v._op('out'); } });
    var drag = null;
    stage.addEventListener('pointerdown', function (e) { if (st.zoom <= 1) return; drag = { x: e.clientX, y: e.clientY, l: stage.scrollLeft, t: stage.scrollTop }; stage.setPointerCapture(e.pointerId); stage.classList.add('drag'); });
    stage.addEventListener('pointermove', function (e) { if (!drag) return; stage.scrollLeft = drag.l - (e.clientX - drag.x); stage.scrollTop = drag.t - (e.clientY - drag.y); });
    var end = function () { drag = null; stage.classList.remove('drag'); };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    apply(false);
    window.addEventListener('resize', function () { if (document.body.contains(v)) apply(false); });
  }

  function processDialog(r, action) {
    var g = M.group(r.groupId);
    if (action === 'approved') {
      UI.dialog({ title: '이 영수증을 승인할까요?', desc: esc(g.name) + ' 집행액에 <b class="tnum" style="color:#09090b">' + M.won(r.amount) + '</b>이 더해지고, 사용자 목록에 승인으로 표시됩니다.',
        body: '<label class="label" for="ap-memo">메모 <span class="muted" style="font-weight:400">(선택)</span></label><span class="input" style="margin-top:12px"><input id="ap-memo" maxlength="80" placeholder="예: 견적서 확인"></span>',
        actions: [{ label: '취소', kind: 'plain' }, { label: '승인', testid: 'confirm-approve', onClick: function (close, w) { doProcess(r, 'approved', w.querySelector('#ap-memo').value.trim()); } }] });
      return;
    }
    var fix = action === 'needs-fix';
    UI.dialog({ title: fix ? '보완을 요청할까요?' : '이 영수증을 반려할까요?', desc: fix ? '사용자가 요청 내용을 보고 값·사진을 고쳐 다시 제출합니다.' : '반려한 영수증은 집행액에 더해지지 않고, 사용자는 다시 제출할 수 없습니다.',
      body: (fix ? '' : '<label class="label" for="pr-kind">반려 사유</label><span class="select" style="margin-top:12px"><select id="pr-kind"><option>지원금 사용 대상이 아님</option><option>사업 목적과 관련 없음</option><option>중복 제출</option><option>기타</option></select>' + ic('angle-small-down', 'sel-ico') + '</span><div style="height:24px"></div>') +
        '<label class="label" for="pr-note">' + (fix ? '요청 내용' : '자세한 설명') + ' <span class="muted" style="font-weight:400">(필수)</span></label><span class="input ta" style="margin-top:12px"><textarea id="pr-note" rows="3" maxlength="200" placeholder="' + (fix ? '예: 사업자번호가 보이게 다시 찍어 올려 주세요.' : '예: 상품권은 지원금으로 살 수 없습니다.') + '"></textarea></span><div class="err-slot" aria-live="polite"></div>',
      onOpen: function (w) { var t = w.querySelector('#pr-note'); t.addEventListener('input', function () { if (t.value.trim()) { t.parentNode.classList.remove('err'); w.querySelector('.err-slot').innerHTML = ''; } }); },
      actions: [{ label: '취소', kind: 'plain' }, { label: fix ? '보완 요청' : '반려', testid: fix ? 'confirm-fix' : 'confirm-reject', onClick: function (close, w) {
        var t = w.querySelector('#pr-note'), note = t.value.trim();
        if (!note) { t.parentNode.classList.add('err'); w.querySelector('.err-slot').innerHTML = '<p class="err-msg">' + (fix ? '요청 내용을 적어 주세요. 사용자에게 그대로 보입니다.' : '반려 설명을 적어 주세요.') + '</p>'; t.focus(); return false; }
        if (!fix) note = w.querySelector('#pr-kind').value + ' — ' + note;
        doProcess(r, action, note);
      } }] });
  }
  function doProcess(r, action, note) {
    var m = me(); var label = { approved: '승인', 'needs-fix': '보완 요청', rejected: '반려' }[action];
    r = M.receipt(r.id); r.status = action; if (action === 'needs-fix') r.request = note;
    M.addHistory(r, m.name, m.roleLabel, action, label, note);
    logAct('검수 상세', label + ' ' + r.id);
    M.save(); render(true);
    var next = pendingList()[0];
    UI.toast(esc(r.merchant) + ' — ' + label + ' 처리했습니다.' + (next ? '<a href="#/receipts/' + next.id + '">다음 건</a>' : ''));
  }

  /* ---------------- 내보내기 (D3: a/b/c) ---------------- */
  var exState = null;
  function exDefaults() { return { groups: isSuper() ? ['g03'] : [me().groupId], period: 'this', status: 'approved', form: 'org' }; }
  function exMatch(c) {
    return receipts().filter(function (r) {
      var s = M.statusOf(r);
      return s !== 'deleted' && (c.groups.indexOf('all') >= 0 || c.groups.indexOf(r.groupId) >= 0) && M.inPeriod(r.paidAt, c.period) && (c.status === 'all' || s === c.status);
    }).sort(function (a, b) { return a.paidAt < b.paidAt ? -1 : 1; });
  }
  function gLabel(ids) {
    if (ids.indexOf('all') >= 0) return '전체 그룹';
    if (!ids.length) return '그룹을 고르세요';
    var first = M.group(ids[0]); return first.name + (ids.length > 1 ? ' 외 ' + (ids.length - 1) + '개' : '');
  }
  var ST_OPTS = [['approved', '승인'], ['pending', '검수 대기'], ['all', '전체 상태']];
  var FORM_OPTS = [['org', '기관 제출 양식(샘플)'], ['basic', '기본 목록']];
  function groupPicker(c, w) {
    if (!isSuper()) return '<span class="select" style="' + (w ? 'width:' + w : '') + '"><select disabled aria-label="그룹"><option>' + esc(M.group(me().groupId).name) + '</option></select>' + ic('angle-small-down', 'sel-ico') + '</span>';
    var gs = groups();
    return '<span class="menu-anchor" style="display:block;' + (w ? 'width:' + w : '') + '"><span class="select"><button type="button" class="gp-btn" data-menu="gp-menu" aria-haspopup="true" aria-expanded="false" aria-controls="gp-menu" data-testid="export-groups">' + esc(gLabel(c.groups)) + '</button>' + ic('angle-small-down', 'sel-ico') + '</span>' +
      '<div class="menu keep gp-menu" id="gp-menu" role="group" aria-label="그룹 고르기"><label class="check gp-i"><input type="checkbox" data-act="ex-g" value="all"' + (c.groups.indexOf('all') >= 0 ? ' checked' : '') + '><span class="box">' + ic('check') + '</span>전체 그룹</label><div class="msep"></div>' +
      gs.map(function (g) { return '<label class="check gp-i"><input type="checkbox" data-act="ex-g" value="' + g.id + '"' + (c.groups.indexOf(g.id) >= 0 ? ' checked' : '') + '><span class="box">' + ic('check') + '</span>' + esc(g.name) + '</label>'; }).join('') + '</div></span>';
  }
  function exportScreen() {
    if (!exState) exState = exDefaults();
    var c = exState, list = exMatch(c), sum = list.reduce(function (s, r) { return s + r.amount; }, 0);
    var all = c.groups.indexOf('all') >= 0, nG = all ? groups().length : c.groups.length;
    var sel = function (key, opts, w) { return '<span style="display:block;' + (w ? 'width:' + w : '') + '">' + UI.select('aria-label="' + key + '" data-act="ex-set" data-key="' + key + '"', opts, c[key]) + '</span>'; };
    var pOpts = M.PERIODS.map(function (p) { return [p.id, p.label]; });
    var off = list.length ? '' : ' disabled';
    var formName = FORM_OPTS.filter(function (f) { return f[0] === c.form; })[0][1];
    // 파일 행: 제목·설명 왼쪽, 버튼은 제목 줄 오른쪽(390에서도 같은 줄)
    var row = function (t, m, btn) { return '<li class="xrow"><div class="xrow-b"><div class="xrow-t">' + t + '</div><div class="xrow-m">' + m + '</div></div>' + btn + '</li>'; };
    var h = '<h1 class="h1">내보내기</h1>' +
      '<div class="ph-tools">' + groupPicker(c, '240px') + sel('period', pOpts, '200px') + sel('status', ST_OPTS, '152px') + sel('form', FORM_OPTS, '200px') + '</div>' +
      '<div class="sec-row" style="margin-top:40px"><h2 class="h2">파일</h2><span class="text tnum" data-testid="export-summary"><b style="font-weight:600;color:var(--ink)">' + list.length + '건</b> · 합계 ' + M.won(sum) + ' · ' + nG + '개 그룹</span></div><hr class="divider" style="margin-top:16px">' +
      '<ul class="xlist">' +
      row('엑셀 CSV', formName + ' · ' + list.length + '행 · 엑셀·한셀에서 바로 열림', '<button type="button" class="btn btn-dark" data-act="ex-csv" data-testid="export-csv"' + off + '>' + ic('download') + '내려받기</button>') +
      row('엑셀 XLSX', '같은 열 순서 · 시트 1개 · ' + list.length + '행', '<button type="button" class="btn btn-outline" data-act="ex-xlsx" data-testid="export-xlsx"' + off + '>' + ic('download') + '내려받기</button>') +
      row('증빙 PDF', '건별 1쪽 · ' + list.length + '쪽 — 미리 본 뒤 인쇄 창에서 \'PDF로 저장\'을 고르면 파일이 됩니다', '<button type="button" class="btn btn-outline" data-act="ex-pdf" data-testid="export-pdf"' + off + '>' + ic('print') + '인쇄·PDF</button>') + '</ul>' +
      '<details class="xprev"' + (c.prev === false ? '' : ' open') + '><summary><span>미리 보기</span><span class="muted tnum" style="font-weight:400">파일에 들어갈 ' + list.length + '건' + (list.length > 5 ? ' 중 앞 5건' : '') + '</span></summary>' +
      '<div class="tbl-wrap"><table class="tbl" data-testid="export-preview"><thead><tr><th>접수번호</th><th>결제일</th><th>그룹</th><th>사용자</th><th>가맹점</th><th class="num">금액</th><th class="num">실지급액</th></tr></thead><tbody>' +
      (list.length ? list.slice(0, 5).map(function (r) { var g = M.group(r.groupId), u = M.user(r.userId), k = r.calc || M.calc(r.amount, r.type); return '<tr><td class="tnum">' + r.id + '</td><td class="mut tnum">' + M.date(r.paidAt) + '</td><td>' + esc(g.name) + '</td><td>' + esc(u.name) + '</td><td>' + esc(r.merchant) + '</td><td class="num">' + M.won(r.amount) + '</td><td class="num">' + M.won(k.net) + '</td></tr>'; }).join('')
        : '<tr><td colspan="7" class="mut">조건에 맞는 영수증이 없습니다. 기간이나 상태를 바꿔 보세요.</td></tr>') + '</tbody></table></div></details>';
    // 그룹별 일괄 생성: 고른 그룹마다 CSV 1개 — 진행 → 완료
    if (isSuper()) {
      var gs = all ? [] : c.groups.map(M.group).filter(Boolean), bs = batchState;
      var bDesc = all ? '전체 그룹 대신 그룹을 골라야 그룹별 파일을 만들 수 있습니다.' : !gs.length ? '위 그룹 칸에서 그룹을 고르세요.' : '고른 ' + gs.length + '개 그룹마다 엑셀 CSV를 1개씩 만듭니다. 다 되면 아래 기록에서 내려받습니다.';
      var bBody = bs ? '<div class="xbatch-st" role="status"><div class="xbatch-h"><span class="text tnum">' + (bs.done < bs.total ? bs.total + '개 중 ' + bs.done + '개 만드는 중…' : bs.total + '개 모두 만들었습니다') + '</span>' + (bs.done < bs.total ? UI.badge('zinc', '생성 중') : UI.badge('lime', '완료')) + '</div><div class="xbar" aria-hidden="true"><span style="width:' + Math.round(bs.done / bs.total * 100) + '%"></span></div></div>' : '';
      h += '<div class="sec-row" style="margin-top:56px"><h2 class="h2">그룹별 일괄 생성</h2></div><hr class="divider" style="margin-top:16px">' +
        '<div class="xbatch"><div class="xrow-b"><p class="text">' + bDesc + '</p>' + (gs.length ? '<div class="xchips">' + gs.map(function (g) { return UI.badge('zinc', g.name); }).join('') + '</div>' : '') + '</div>' +
        '<button type="button" class="btn btn-outline" data-act="ex-batch" data-testid="export-batch"' + (gs.length && !(bs && bs.done < bs.total) ? '' : ' disabled') + '>' + ic('copy-alt') + gs.length + '개 만들기</button></div>' + bBody;
    }
    h += exportLog();
    return { nav: 'export', title: '내보내기', html: h, after: function () { var d = document.querySelector('.xprev'); if (d) d.addEventListener('toggle', function () { exState.prev = d.open; }); } };
  }
  function condText(c) { return gLabel(c.groups) + ' · ' + M.period(c.period).label.replace(/ \(.*\)/, '') + ' · ' + (ST_OPTS.filter(function (s) { return s[0] === c.status; })[0] || ['', ''])[1]; }
  function exportLog() {
    var logs = S().exports.filter(function (x) { return isSuper() || x.cond.groups.indexOf(me().groupId) >= 0; });
    return '<h2 class="h2" style="margin-top:56px">내보내기 기록</h2><div class="tbl-wrap" style="margin-top:16px"><table class="tbl" data-testid="export-log"><thead><tr><th>시각</th><th>종류</th><th>조건</th><th class="num">건수</th><th>처리자</th><th>상태</th><th class="num">파일</th></tr></thead><tbody>' +
      (logs.length ? logs.map(function (x) {
        var n = x.count || exMatch(x.cond).length;
        return '<tr data-ex="' + x.id + '"><td class="mut tnum">' + M.dt(x.at) + '</td><td>' + esc(x.label) + '</td><td>' + esc(condText(x.cond)) + '</td><td class="num">' + n + '건</td><td>' + esc(x.who) + '</td><td>' + (x.state === 'making' ? UI.badge('zinc', '생성 중') : UI.badge('lime', '완료')) + '</td>' +
          '<td class="num"><button type="button" class="btn btn-plain" data-act="ex-again" data-id="' + x.id + '"' + (x.state === 'making' ? ' disabled' : '') + '>' + ic('download') + '내려받기</button></td></tr>';
      }).join('') : '<tr><td colspan="7" class="mut">아직 내보낸 기록이 없습니다.</td></tr>') + '</tbody></table></div>';
  }
  function fileBase(c) {
    var pl = M.period(c.period).label, m = pl.match(/^(.*?)\s*\((.*)\)$/);
    var per = m ? m[1].replace(/\s/g, '') + '_' + m[2].replace(/~/g, '-') : pl.replace(/\s/g, '');
    var st = ((ST_OPTS.filter(function (x) { return x[0] === c.status; })[0] || ['', ''])[1]).replace(/\s/g, '');
    return '모음셈_' + gLabel(c.groups).replace(/\s/g, '') + '_' + per + '_' + st;
  }
  function doExport(kind, c, silentLog) {
    var list = exMatch(c);
    if (!list.length) { UI.toast('조건에 맞는 영수증이 없습니다.'); return; }
    var rows = M.exportRows(list);
    if (kind === 'csv') M.download(fileBase(c) + '.csv', M.csv(rows));
    if (kind === 'xlsx') M.download(fileBase(c) + '.xlsx', M.xlsx(rows, '증빙 목록'));
    if (kind === 'pdf') { pdfPreview(list, c); }
    if (!silentLog) {
      var label = { csv: '엑셀 CSV', xlsx: '엑셀 XLSX', pdf: '증빙 PDF' }[kind];
      S().exports.unshift({ id: 'X-' + ('000' + (S().exports.length + 8)).slice(-4), at: M.nowIso(), who: me().name, kind: kind, label: label, cond: JSON.parse(JSON.stringify(c)), count: list.length });
      logAct('내보내기', label + (kind === 'pdf' ? ' 만들기' : ' 내려받기') + ' (' + condText(c) + ')');
      M.save();
      if (kind !== 'pdf') { render(true); UI.toast(label + ' 파일을 내려받았습니다 — ' + list.length + '건.'); }
    }
  }
  function pdfPage(r, i, n) {
    var g = M.group(r.groupId), u = M.user(r.userId), c = r.calc || M.calc(r.amount, r.type);
    return '<section class="pp"><div class="pp-h"><b>증빙 ' + (i + 1) + ' / ' + n + ' · ' + r.id + '</b><span>' + esc(g.name) + ' · ' + esc(u.name) + '</span></div>' +
      '<table class="pp-t"><tr><th>가맹점</th><td>' + esc(r.merchant) + '</td><th>결제 일시</th><td>' + M.dt(r.paidAt) + '</td></tr><tr><th>금액</th><td>' + M.won(r.amount) + '</td><th>지출 유형</th><td>' + M.typeLabel(r.type) + '</td></tr>' +
      '<tr><th>원천세</th><td>' + M.won(c.withholding) + '</td><th>실지급액</th><td>' + M.won(c.net) + '</td></tr><tr><th>상태</th><td>' + M.STATUS[M.statusOf(r)] + '</td><th>품목</th><td>' + esc(r.items) + '</td></tr></table>' +
      '<div class="pp-img">' + M.figure(r, { eager: true, cls: 'rc-print', rot: r.rotate || 0 }) + '</div></section>';
  }
  function pdfPreview(list, c) {
    var pages = list.map(function (r, i) { return pdfPage(r, i, list.length); }).join('');
    UI.dialog({ title: '증빙 PDF 미리 보기 — ' + list.length + '쪽', desc: esc(condText(c)) + ' · 건별 1쪽(머리에 건 정보). [인쇄·PDF로 저장]을 누르고 대상에서 \'PDF로 저장\'을 고르세요.', wide: true,
      body: '<div class="pp-prev" data-testid="pdf-preview">' + pages + '</div>',
      actions: [{ label: '닫기', kind: 'plain' }, { label: '인쇄·PDF로 저장', testid: 'pdf-print', onClick: function () { var pr = document.getElementById('print-root'); pr.innerHTML = pages; setTimeout(function () { window.print(); }, 50); return false; } }] });
  }
  var batchState = null;
  function batch(c) {
    var ids = c.groups.filter(function (x) { return x !== 'all'; }), made = [];
    ids.forEach(function (gid, i) {
      var cond = { groups: [gid], period: c.period, status: c.status, form: c.form };
      var x = { id: 'X-' + ('000' + (S().exports.length + 8 + i)).slice(-4), at: M.nowIso(), who: me().name, kind: 'csv', label: '일괄 · 엑셀 CSV', cond: cond, count: exMatch(cond).length, state: 'making' };
      S().exports.unshift(x); made.push(x);
    });
    logAct('내보내기', '그룹별 일괄 생성 ' + ids.length + '개 (' + condText(c) + ')');
    batchState = { total: ids.length, done: 0 };
    M.save(); render(true);
    var step = UI.reduced() ? 80 : 500;
    (function next(i) {
      setTimeout(function () {
        var y = S().exports.filter(function (e) { return e.id === made[i].id; })[0]; if (y) y.state = 'done';
        batchState.done = i + 1; M.save();
        if (UI.route().path === '/export') render(true);
        if (i + 1 < made.length) next(i + 1); else UI.toast('그룹별 파일 ' + ids.length + '개를 만들었습니다. 기록에서 하나씩 내려받을 수 있습니다.');
      }, step);
    })(0);
  }

  /* ---------------- 그룹·계정 ---------------- */
  function groupsScreen(q) {
    if (!isSuper()) return noAccess();
    var s = S();
    var h = '<div class="ph"><h1 class="h1">그룹·계정</h1><button type="button" class="btn btn-dark" data-act="group-add">' + ic('plus') + '그룹 추가</button></div>' +
      '<div class="sec-row" style="margin-top:40px"><h2 class="h2">그룹 <span class="muted tnum" style="font-weight:400">' + s.groups.length + '</span></h2><span class="text">초대코드로 사용자가 그룹에 들어옵니다(1계정 1그룹).</span></div>' +
      '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl" data-testid="groups-table"><thead><tr><th>그룹</th><th>관리자</th><th class="num">인원</th><th class="num">예산</th><th>누적 집행률</th><th>초대코드</th><th class="num"><span class="sr">관리</span></th></tr></thead><tbody>' +
      s.groups.map(function (g) {
        var st = M.groupStats(g, 'this');
        return '<tr data-href="#/groups/' + g.id + '" tabindex="0"><td>' + groupCell(g) + '</td><td>' + esc(g.manager) + '</td><td class="num">' + memberCount(g) + '명</td><td class="num">' + M.won(g.budget) + '</td><td>' + bar(st.rate) + '</td><td class="tnum">' + esc(g.code) + '</td>' +
          '<td class="num"><button type="button" class="btn btn-plain" data-act="regen" data-id="' + g.id + '">' + ic('refresh') + '코드 다시 만들기</button></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="sec-row"><h2 class="h2">계정 <span class="muted tnum" style="font-weight:400">' + s.users.length + '</span></h2><div class="actions">' +
      '<button type="button" class="btn btn-plain" data-act="tpl">' + ic('download') + '등록 양식</button>' +
      '<label class="btn btn-outline" style="cursor:pointer">' + ic('file-spreadsheet') + '엑셀(CSV)로 여러 명 등록<input type="file" accept=".csv,text/csv" data-act="bulk"></label></div></div>' +
      '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl" data-testid="users-table"><thead><tr><th>이름</th><th>휴대폰</th><th>그룹</th><th>가입일</th><th>상태</th><th class="num"><span class="sr">관리</span></th></tr></thead><tbody>' +
      s.users.map(function (u) {
        var g = M.group(u.groupId), on = u.status === 'active';
        return '<tr' + (on ? '' : ' class="is-off"') + '><td>' + esc(u.name) + '</td><td class="tnum mut">' + esc(u.phone.replace(/(\d{3})-(\d{4})-(\d{4})/, '$1-$2-****')) + '</td><td>' + (g ? groupCell(g) : '<span class="mut">그룹 없음</span>') + '</td><td class="mut tnum">' + M.date(u.joinedAt) + '</td>' +
          '<td>' + (on ? UI.badge('lime', '사용') : UI.badge('zinc', '중지')) + '</td><td class="num"><button type="button" class="btn btn-plain" data-act="user-toggle" data-id="' + u.id + '">' + (on ? '중지' : '다시 사용') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>';
    return { nav: 'groups', title: '그룹·계정', html: h, after: function () { if (q.get('add') === '1') { history.replaceState(null, '', '#/groups'); groupAdd(); } } };
  }
  function memberCount(g) { var n = S().users.filter(function (u) { return u.groupId === g.id; }).length; return Math.max(g.members, n); }
  function groupAdd() {
    var s = S(), no = s.groups.length + 1;
    UI.dialog({ title: '그룹 추가', desc: '추가하면 초대코드가 만들어지고 대시보드 집계에 들어갑니다.',
      body: '<div class="field"><label class="label" for="ga-name">그룹 이름</label><span class="input" style="margin-top:12px"><input id="ga-name" value="' + no + '그룹 " maxlength="20"></span><div class="err-slot"></div></div>' +
        '<div class="field" style="margin-top:4px"><label class="label" for="ga-budget">사업 기간 예산</label><span class="input has-suffix" style="margin-top:12px"><input id="ga-budget" inputmode="numeric" value="12,000,000"><span class="input-suffix">원</span></span></div>' +
        '<div class="field"><label class="label" for="ga-mgr">그룹 관리자</label><span class="input" style="margin-top:12px"><input id="ga-mgr" placeholder="이름" maxlength="10"></span></div>',
      actions: [{ label: '취소', kind: 'plain' }, { label: '추가', testid: 'confirm-group-add', onClick: function (c, w) {
        var nm = w.querySelector('#ga-name').value.trim(), b = parseInt(w.querySelector('#ga-budget').value.replace(/[^\d]/g, ''), 10) || 0, mg = w.querySelector('#ga-mgr').value.trim() || '미정';
        if (nm.length < 3 || nm === no + '그룹') { w.querySelector('#ga-name').parentNode.classList.add('err'); w.querySelector('.err-slot').innerHTML = '<p class="err-msg">그룹 이름을 적어 주세요(예: ' + no + '그룹 세종권).</p>'; return false; }
        var id = 'g' + no;
        s.groups.push({ id: id, no: no, name: nm, region: nm.replace(/^\d+그룹\s*/, ''), manager: mg, members: 0, budget: b, code: 'HG' + no + '-' + String(1000 + Math.floor(Math.random() * 9000)), active: true, agg: { before: 0, '2026-10': 0, '2026-11': 0, '2026-12': 0 }, createdAt: M.nowIso() });
        logAct('그룹·계정', '그룹 추가 (' + nm + ')'); M.save();
        if (UI.route().path !== '/groups') location.hash = '#/groups'; else render(true);
        UI.toast(esc(nm) + ' 그룹을 추가했습니다. 초대코드 ' + esc(s.groups[s.groups.length - 1].code));
      } }] });
  }
  function groupDetail(id) {
    var g = M.group(id); if (!g || !inScope(id)) return notFound();
    var st = M.groupStats(g, 'this'), list = S().receipts.filter(function (r) { return r.groupId === id && !r.deletedAt; }).sort(function (a, b) { return a.paidAt < b.paidAt ? 1 : -1; }).slice(0, 10);
    var stat = function (l, v, sub) { return '<div class="stat"><hr class="divider"><div class="stat-l">' + l + '</div><div class="stat-v">' + v + '</div><div class="stat-s">' + sub + '</div></div>'; };
    var h = backLink(isSuper() ? '#/groups' : '#/', isSuper() ? '그룹·계정' : '대시보드') +
      '<div class="ph" style="margin-top:16px"><div style="display:flex;gap:24px;align-items:center"><span class="gbig" aria-hidden="true">' + g.no + '</span><div><div class="title-row"><h1 class="h1">' + esc(g.name) + '</h1>' + UI.badge(g.active ? 'lime' : 'zinc', g.active ? '사용 중' : '중지') + '</div>' +
      '<p class="text" style="margin-top:8px">관리자 ' + esc(g.manager) + ' · ' + memberCount(g) + '명 · 초대코드 <span class="tnum">' + esc(g.code) + '</span></p></div></div>' +
      '<div class="actions">' + (isSuper() ? '<button type="button" class="btn btn-outline" data-act="group-edit" data-id="' + id + '">수정</button>' : '') + '<button type="button" class="btn btn-dark" data-act="copy-invite" data-id="' + id + '">' + ic('link-alt') + '초대 링크 복사</button></div></div>' +
      '<div class="stats s3" style="margin-top:32px">' + stat('예산', M.won(g.budget), '<span>사업 기간 전체</span>') + stat('이번 달 집행액', M.won(st.spent), '<span>2026.12.01~12.22</span>') + stat('누적 집행률', M.pct(st.rate), st.pending ? UI.badge('zinc', '검수 대기 ' + st.pending + '건') : '<span>검수 대기 0건</span>') + '</div>' +
      '<h2 class="h2" style="margin-top:48px">최근 영수증</h2><div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>접수번호</th><th>결제일</th><th>사용자</th><th>가맹점</th><th class="num">금액</th><th>상태</th></tr></thead><tbody>' +
      (list.length ? list.map(function (r) { var u = M.user(r.userId); return '<tr data-href="#/receipts/' + r.id + '?from=receipts" tabindex="0"><td class="tnum">' + r.id + '</td><td class="mut tnum">' + M.date(r.paidAt) + '</td><td>' + esc(u ? u.name : '') + '</td><td>' + esc(r.merchant) + '</td><td class="num">' + M.won(r.amount) + '</td><td>' + UI.chip(M.statusOf(r)) + '</td></tr>'; }).join('') : '<tr><td colspan="6" class="mut">아직 올라온 영수증이 없습니다.</td></tr>') +
      '</tbody></table></div>';
    return { nav: 'group-' + id, title: g.name, html: h };
  }

  /* ---------------- 설정 ---------------- */
  function settings() {
    if (!isSuper()) return noAccess();
    var s = S(), r = s.rules, t = s.taxRates, ret = s.retention;
    var fsec = function (title, desc, ctrl) { return '<section class="form-sec"><div><h2 class="h2">' + title + '</h2><p class="text" style="margin-top:4px">' + desc + '</p></div><div>' + ctrl + '</div></section><hr class="divider soft form-gap">'; };
    var rate = function (k, label) {
      return '<div class="rate-row"><span class="rate-l">' + label + '</span><span class="input has-suffix"><input name="tx-' + k + '-income" inputmode="decimal" value="' + t[k].income + '" aria-label="' + label + ' 소득세율"><span class="input-suffix">%</span></span>' +
        '<span class="input has-suffix"><input name="tx-' + k + '-local" inputmode="decimal" value="' + t[k].local + '" aria-label="' + label + ' 지방소득세율"><span class="input-suffix">%</span></span>' +
        '<label class="check"><input type="checkbox" name="tx-' + k + '-vat"' + (t[k].vat ? ' checked' : '') + '><span class="box">' + ic('check') + '</span>부가세 공제</label></div>';
    };
    var h = '<form id="settings-form" novalidate><h1 class="h1">설정</h1><hr class="divider" style="margin:24px 0 40px">' +
      fsec('심야 시간대', '이 시간에 결제한 영수증에 「심야 사용」 경고를 붙입니다.', '<div class="row"><span class="input"><input name="nightFrom" inputmode="numeric" maxlength="5" pattern="\\d\\d:\\d\\d" value="' + r.nightFrom + '" aria-label="심야 시작(시:분)"></span><span class="muted" style="flex:none">~</span><span class="input"><input name="nightTo" inputmode="numeric" maxlength="5" value="' + r.nightTo + '" aria-label="심야 끝(시:분)"></span></div>') +
      fsec('주의 키워드', '가맹점·품목에 들어 있으면 경고합니다. 경고는 제출을 막지 않고 사유를 받습니다.', '<div class="row"><span class="input"><input id="kw-in" placeholder="키워드 추가" maxlength="10" aria-label="주의 키워드 추가"></span><button type="button" class="btn btn-outline" data-act="kw-add" style="flex:none">추가</button></div><div class="chips-edit" id="kw-list">' + r.keywords.map(kwChip).join('') + '</div>') +
      fsec('일반 경비 1건 한도', '이 금액을 넘는 일반 경비에 「1건 한도 초과」 경고를 붙입니다.', '<span class="input has-suffix"><input name="perLimit" inputmode="numeric" value="' + M.num(r.perLimit) + '" aria-label="1건 한도"><span class="input-suffix">원</span></span><div class="err-slot" id="pl-err"></div>') +
      fsec('그룹 월 한도', '그룹의 이번 달 집행이 월 배정액(예산 ÷ 12)의 이 비율을 넘으면 경고합니다.', '<span class="input has-suffix"><input name="monthPct" inputmode="numeric" value="' + r.monthPct + '" aria-label="월 한도 비율"><span class="input-suffix">%</span></span>') +
      '<section class="form-sec"><div><h2 class="h2">세율</h2><p class="text" style="margin-top:4px">지출 유형별 원천세율입니다. 저장하면 새로 올리는 영수증부터 적용되고, 이미 승인한 건은 그대로입니다.</p></div><div>' +
      '<div class="rate-row rate-head"><span class="rate-l"></span><span>소득세</span><span>지방소득세</span><span></span></div>' + rate('general', '일반 경비') + rate('lecture', '강사료(사업소득)') + rate('other', '기타소득') +
      '<div class="field" style="margin-top:16px"><label class="label" for="tx-from">적용 시작일</label><span class="input" style="margin-top:12px"><input id="tx-from" name="taxFrom" inputmode="numeric" maxlength="10" value="' + M.date(t.from) + '"></span></div>' +
      '<ol class="hist" style="margin-top:16px">' + s.taxHistory.slice(0, 3).map(function (x) { return '<li><span class="hist-t tnum">' + M.dt(x.at) + '</span><span class="hist-a">' + esc(x.who) + ' <span class="muted">— ' + esc(x.note) + '</span></span></li>'; }).join('') + '</ol></div></section><hr class="divider soft form-gap">' +
      fsec('보관·백업', '증빙 원본과 처리 이력의 보관 정책입니다.', '<dl class="dl" style="grid-template-columns:120px auto"><dt>원본 보관</dt><dd>' + ret.years + '년 — 2026.12 등록분은 2031.12.31 자동 삭제 예정</dd><dt>저장 위치</dt><dd>' + esc(ret.region) + '</dd><dt>마지막 백업</dt><dd class="tnum" id="bk-at">' + M.dt(ret.backupAt) + ' (매일)</dd><dt>백업 보관</dt><dd>' + ret.backupKeep + '일</dd></dl><button type="button" class="btn btn-outline" data-act="backup" style="margin-top:12px">지금 백업</button>') +
      '<div class="form-end"><button type="reset" class="btn btn-plain" data-act="settings-reset">되돌리기</button><button type="submit" class="btn btn-dark" data-testid="settings-save">저장</button></div></form>';
    return { nav: 'settings', title: '설정', html: h, narrow: true, after: function () { var f = document.getElementById('settings-form'); f.addEventListener('submit', saveSettings); } };
  }
  function kwChip(k) { return '<span class="kchip" data-kw="' + esc(k) + '">' + esc(k) + '<button type="button" data-act="kw-del" aria-label="' + esc(k) + ' 빼기">' + ic('cross-small') + '</button></span>'; }
  function saveSettings(e) {
    e.preventDefault();
    var f = e.target, s = S(), num = function (n) { return parseFloat(String(f.elements[n].value).replace(/[^\d.]/g, '')); };
    var pl = num('perLimit');
    if (!(pl > 0)) { f.elements.perLimit.parentNode.classList.add('err'); document.getElementById('pl-err').innerHTML = '<p class="err-msg">0보다 큰 금액을 적어 주세요.</p>'; f.elements.perLimit.focus(); return; }
    var kws = [].map.call(document.querySelectorAll('#kw-list [data-kw]'), function (x) { return x.getAttribute('data-kw'); });
    var before = JSON.stringify(s.taxRates);
    var hm = function (v, d) { var x = String(v).replace(/[^\d]/g, ''); return x.length === 4 && +x.slice(0, 2) < 24 && +x.slice(2) < 60 ? x.slice(0, 2) + ':' + x.slice(2) : d; };
    s.rules = { nightFrom: hm(f.elements.nightFrom.value, s.rules.nightFrom), nightTo: hm(f.elements.nightTo.value, s.rules.nightTo), keywords: kws, perLimit: Math.round(pl), monthPct: Math.max(1, Math.round(num('monthPct') || 100)) };
    ['general', 'lecture', 'other'].forEach(function (k) { s.taxRates[k] = { income: num('tx-' + k + '-income') || 0, local: num('tx-' + k + '-local') || 0, vat: f.elements['tx-' + k + '-vat'].checked }; });
    var fd = f.elements.taxFrom.value.replace(/[^\d]/g, ''); if (fd.length === 8) s.taxRates.from = fd.slice(0, 4) + '-' + fd.slice(4, 6) + '-' + fd.slice(6);
    var changed = before !== JSON.stringify(s.taxRates);
    if (changed) s.taxHistory.unshift({ at: M.nowIso(), who: me().name, note: '세율 변경 — 사업소득 ' + s.taxRates.lecture.income + '% + ' + s.taxRates.lecture.local + '%, 기타소득 ' + s.taxRates.other.income + '% + ' + s.taxRates.other.local + '% (' + M.date(s.taxRates.from) + '부터)' });
    logAct('설정', '검증 규칙' + (changed ? '·세율' : '') + ' 저장 (1건 한도 ' + M.won(s.rules.perLimit) + ')');
    M.save(); render(true);
    UI.toast('설정을 저장했습니다. 새로 올리는 영수증부터 적용됩니다.');
  }

  /* ---------------- 접근 기록 ---------------- */
  function accessLog(q) {
    if (!isSuper()) return noAccess();
    var p = q.get('p') || 'all', today = M.nowIso().slice(0, 10);
    var list = S().accessLog.filter(function (x) { return p === 'all' || (p === 'today' ? x.at.slice(0, 10) === today : p === 'week' ? x.at.slice(0, 10) >= '2026-12-16' : x.at.slice(0, 7) === today.slice(0, 7)); });
    var h = '<div class="ph"><div><h1 class="h1">접근 기록</h1><p class="text" style="margin-top:4px">관리자가 영수증을 조회·처리·내보낸 기록입니다. 기록은 고칠 수 없습니다.</p></div><span style="width:200px">' +
      UI.select('aria-label="기간" data-act="qset" data-key="p"', [['all', '전체'], ['today', '오늘'], ['week', '최근 7일'], ['month', '이번 달']], p) + '</span></div>' +
      '<div class="tbl-wrap" style="margin-top:32px"><table class="tbl" data-testid="access-table"><thead><tr><th>시각</th><th>계정</th><th>권한</th><th>화면</th><th>동작</th></tr></thead><tbody>' +
      (list.length ? list.map(function (x) { return '<tr><td class="mut tnum">' + M.dt(x.at) + '</td><td>' + esc(x.who) + '</td><td>' + esc(x.role) + '</td><td>' + esc(x.screen) + '</td><td>' + esc(x.act) + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="mut">이 기간에 기록이 없습니다.</td></tr>') +
      '</tbody></table></div>';
    return { nav: 'access-log', title: '접근 기록', html: h };
  }

  /* ---------------- 계정·문서·로그인 ---------------- */
  function account() {
    var m = me(), s = S().adminSession;
    var h = '<div class="title-row"><img src="assets/img/' + m.avatar + '.webp" alt="" style="width:64px;height:64px;border-radius:12px;object-fit:cover"><div><h1 class="h1">내 계정</h1><p class="text">' + esc(m.name) + ' · ' + esc(m.title) + '</p></div></div>' +
      '<h2 class="h2 sec-h">계정 정보</h2><hr class="divider">' +
      '<dl class="dl"><dt>이름</dt><dd>' + esc(m.name) + '</dd><dt>아이디</dt><dd class="tnum">' + m.id + '</dd><dt>이메일</dt><dd>' + esc(m.email) + '</dd><dt>권한</dt><dd>' + esc(m.title) + '</dd>' +
      '<dt>담당 범위</dt><dd>' + (m.role === 'super' ? '전체 ' + S().groups.length + '개 그룹 · 그룹·계정·규칙·세율 설정' : esc(M.group(m.groupId).name) + ' 검수·내보내기') + '</dd><dt>마지막 로그인</dt><dd class="tnum">' + M.dt(s.at) + ' · 이 브라우저</dd>' +
      '<dt>비밀번호</dt><dd><button type="button" class="btn btn-outline" data-act="pw">비밀번호 바꾸기</button></dd></dl>';
    return { nav: '', title: '내 계정', html: h };
  }
  function privacy() {
    var sec = function (t, b) { return '<h2 class="h2 sec-h">' + t + '</h2><hr class="divider"><div class="doc">' + b + '</div>'; };
    var h = '<h1 class="h1">개인정보 처리방침</h1><p class="text" style="margin-top:4px">한결지원사업단(가상) · 시행 2026.03.02 · 샘플 문서</p>' +
      sec('수집하는 정보', '<p>이름, 휴대폰 번호(본인인증), 소속 그룹, 영수증 사진과 인식 값(가맹점·결제 일시·금액·사업자번호·품목), 처리 이력, 접속 기록. 주민등록번호와 카드 전체 번호는 받지 않습니다.</p>') +
      sec('이용 목적', '<p>지원금 집행 증빙의 등록·검수·정산, 기관 제출 자료(엑셀·증빙 PDF) 작성, 부정 사용 방지를 위한 규칙 검사.</p>') +
      sec('보관 기간', '<p>증빙 원본과 처리 이력은 사업 종료 후 5년 보관하고 자동 삭제합니다. 접속 기록은 1년 보관합니다.</p>') +
      sec('접근 권한과 보호', '<p>총괄 관리자는 전체, 그룹 관리자는 자기 그룹만 볼 수 있습니다. 전송·저장 구간은 암호화하고, 조회·처리·내보내기는 접근 기록에 남습니다.</p>');
    return { nav: '', title: '개인정보 처리방침', html: h };
  }
  function login() {
    var h = '<main class="auth"><div class="auth-panel"><form class="auth-form" id="login-form" novalidate>' +
      '<span class="wordmark"><span class="mk" aria-hidden="true">모</span>모음셈</span><h1 class="h1">관리자 로그인</h1>' +
      '<div class="field"><label class="label" for="lg-id">아이디</label><span class="input" style="margin-top:12px"><input id="lg-id" name="id" autocomplete="username" value="admin"></span></div>' +
      '<div class="field" style="margin-top:-8px"><label class="label" for="lg-pw">비밀번호</label><span class="input" style="margin-top:12px"><input id="lg-pw" name="pw" type="password" autocomplete="current-password" value="demo1234"></span><div class="err-slot" id="lg-err" aria-live="polite"></div></div>' +
      '<div class="auth-row" style="margin-top:-24px"><label class="check"><input type="checkbox" name="keep" checked><span class="box">' + ic('check') + '</span>로그인 유지</label><button type="button" class="link" data-act="pw-help" style="border:0;background:none;padding:0;cursor:pointer;font-size:14px">비밀번호 찾기</button></div>' +
      '<button type="submit" class="btn btn-dark btn-block" data-testid="login-submit">로그인</button>' +
      '<p class="text">사용자이신가요? <a class="link" href="index.html#/" style="color:#09090b">사용자 화면</a></p></form></div></main>';
    return { auth: true, title: '관리자 로그인', html: h, after: function () {
      var f = document.getElementById('login-form');
      f.addEventListener('input', function () { document.getElementById('lg-err').innerHTML = ''; f.querySelectorAll('.input.err').forEach(function (x) { x.classList.remove('err'); }); });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var id = f.elements.id.value.trim(), pw = f.elements.pw.value, a = ADMINS[id];
        if (!a || a.pw !== pw) { f.querySelectorAll('.input').forEach(function (x) { x.classList.add('err'); }); document.getElementById('lg-err').innerHTML = '<p class="err-msg">아이디 또는 비밀번호가 맞지 않습니다.</p>'; return; }
        S().adminSession = { id: id, role: a.role, at: M.nowIso() }; logAct('로그인', '로그인'); M.save();
        location.hash = '#/';
      });
    } };
  }
  function noAccess() { return { nav: '', title: '권한 없음', html: '<h1 class="h1">권한이 없는 화면입니다</h1><p class="text" style="margin-top:8px">' + esc(me().title) + '는 자기 그룹의 검수·내보내기만 할 수 있습니다.</p><a class="btn btn-outline" href="#/" style="margin-top:24px">대시보드로</a>' }; }
  function notFound() { return { nav: '', title: '없는 화면', html: '<h1 class="h1">찾을 수 없는 화면입니다</h1><p class="text" style="margin-top:8px">주소를 확인하거나 메뉴에서 다시 고르세요.</p><a class="btn btn-outline" href="#/" style="margin-top:24px">대시보드로</a>' }; }

  /* ---------------- 라우팅·그리기 ---------------- */
  var lastPath = null;
  function render(keep) {
    UI.closeMenus();
    var rt = UI.route(), p = rt.parts, v;
    if (rt.path !== '/login' && !S().adminSession) { location.replace('#/login'); return; }
    if (rt.path === '/login') v = login();
    else if (!p.length) v = dashboard(rt.q);
    else if (p[0] === 'pending') v = pending(rt.q);
    else if (p[0] === 'receipts' && p[1]) v = review(p[1], rt.q);
    else if (p[0] === 'receipts') v = receiptsScreen(rt.q);
    else if (p[0] === 'export') v = exportScreen();
    else if (p[0] === 'groups' && p[1]) v = groupDetail(p[1]);
    else if (p[0] === 'groups') v = groupsScreen(rt.q);
    else if (p[0] === 'settings') v = settings();
    else if (p[0] === 'access-log') v = accessLog(rt.q);
    else if (p[0] === 'account') v = account();
    else if (p[0] === 'privacy') v = privacy();
    else v = notFound();
    var y = window.scrollY, focusKey = document.activeElement && document.activeElement.getAttribute('data-key');
    app.innerHTML = v.auth ? v.html : shell(v.nav, v.html, v.narrow);
    document.title = v.title + ' · 모음셈 관리자';
    if (v.after) v.after();
    if (keep || lastPath === rt.path) window.scrollTo(0, y); else window.scrollTo(0, 0);
    if (focusKey) { var el = app.querySelector('[data-key="' + focusKey + '"]'); if (el && el.tagName === 'INPUT') { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
    lastPath = rt.path;
  }
  function setQ(key, val) {
    var rt = UI.route(); if (val === '' || val == null) rt.q.delete(key); else rt.q.set(key, val);
    var qs = rt.q.toString(); location.hash = '#' + rt.path + (qs ? '?' + qs : '');
  }

  /* ---------------- 조작 ---------------- */
  var searchT;
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.getAttribute('data-act') === 'search') { clearTimeout(searchT); searchT = setTimeout(function () { setQ(t.getAttribute('data-key'), t.value.trim()); }, 250); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target, a = t.getAttribute('data-act');
    if (a === 'dash-filter' || a === 'qset') setQ(t.getAttribute('data-key') || t.name, t.value);
    if (a === 'ex-set' || a === 'ex-g') { if (batchState && batchState.done >= batchState.total) batchState = null; }
    if (a === 'ex-set') { exState[t.getAttribute('data-key')] = t.value; render(true); }
    if (a === 'ex-g') {
      var v = t.value, g = exState.groups;
      if (v === 'all') exState.groups = t.checked ? ['all'] : [];
      else { g = g.filter(function (x) { return x !== 'all' && x !== v; }); if (t.checked) g.push(v); exState.groups = g; }
      var open = document.getElementById('gp-menu'); render(true);
      var m = document.getElementById('gp-menu'); if (open && m) { m.classList.add('on'); var c = m.querySelector('input[value="' + v + '"]'); if (c) c.focus(); }
    }
    if (a === 'bulk' && t.files && t.files[0]) {
      var fr = new FileReader();
      fr.onload = function () {
        var s = S(), n = 0;
        String(fr.result).replace(/^\ufeff/, '').split(/\r?\n/).slice(1).forEach(function (line) {
          var c = line.split(','); if (c.length < 2 || !c[0].trim()) return;
          var g = s.groups.filter(function (x) { return x.name === (c[2] || '').trim() || String(x.no) === (c[2] || '').trim().replace(/그룹.*/, ''); })[0];
          s.users.push({ id: 'u' + (s.users.length + 1 + n), name: c[0].trim(), phone: (c[1] || '').trim(), groupId: g ? g.id : null, status: 'active', joinedAt: M.nowIso() }); n++;
        });
        logAct('그룹·계정', '계정 일괄 등록 ' + n + '명'); M.save(); render(true);
        UI.toast(n ? n + '명을 등록했습니다.' : '등록할 행을 찾지 못했습니다. 등록 양식(이름, 휴대폰, 그룹)을 확인해 주세요.');
      };
      fr.readAsText(t.files[0]);
    }
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t || t.tagName === 'SELECT' || t.tagName === 'INPUT') return;
    var a = t.getAttribute('data-act'), id = t.getAttribute('data-id');
    if (a === 'go') { location.hash = t.getAttribute('data-to'); }
    if (a === 'qset' && t.getAttribute('data-val')) setQ(t.getAttribute('data-key'), t.getAttribute('data-val') === 'all' ? '' : t.getAttribute('data-val'));
    if (a === 'switch') {
      var s = S(); if (s.adminSession.id === id) return;
      s.adminSession = { id: id, role: ADMINS[id].role, at: M.nowIso() }; exState = null;
      logAct('계정 전환', ADMINS[id].title + '(으)로 전환'); M.save();
      var rt = UI.route(); var allowed = isSuper() || ['', 'pending', 'receipts', 'export', 'account', 'privacy'].indexOf(rt.parts[0] || '') >= 0;
      if (rt.parts[0] === 'groups' && rt.parts[1] === ADMINS[id].groupId) allowed = true;
      if (!allowed) location.hash = '#/'; else render(true);
      UI.toast(esc(ADMINS[id].name) + ' · ' + esc(ADMINS[id].title) + '(으)로 전환했습니다.' + (ADMINS[id].role === 'group' ? ' 3그룹만 보입니다.' : ' 전체 그룹이 보입니다.'));
    }
    if (a === 'logout') UI.confirm('로그아웃할까요?', '다시 들어올 때는 아이디와 비밀번호를 입력합니다.', '로그아웃', function () { logAct('로그아웃', '로그아웃'); S().adminSession = null; M.save(); location.hash = '#/login'; }, 'confirm-logout');
    if (a === 'drawer') openDrawer();
    if (a === 'drawer-close') closeDrawer();
    if (a === 'start-review') { var f = pendingList()[0]; if (f) location.hash = '#/receipts/' + f.id; }
    if (a === 'approve') processDialog(M.receipt(id), 'approved');
    if (a === 'fix') processDialog(M.receipt(id), 'needs-fix');
    if (a === 'reject') processDialog(M.receipt(id), 'rejected');
    if (a === 'vw') { var v = t.closest('.viewer'); if (v && v._op) v._op(t.getAttribute('data-op')); }
    if (a === 'ex-csv') doExport('csv', exState);
    if (a === 'ex-xlsx') doExport('xlsx', exState);
    if (a === 'ex-pdf') doExport('pdf', exState);
    if (a === 'ex-batch') batch(exState);
    if (a === 'ex-again') { var x = S().exports.filter(function (y) { return y.id === id; })[0]; if (x) { doExport(x.kind, x.cond, true); if (x.kind !== 'pdf') UI.toast(esc(x.label) + ' 파일을 다시 내려받았습니다.'); } }
    if (a === 'group-add') groupAdd();
    if (a === 'regen') {
      var g = M.group(id);
      UI.confirm('초대코드를 다시 만들까요?', esc(g.name) + '의 지금 코드 ' + esc(g.code) + '는 더 이상 쓸 수 없습니다. 이미 참여한 사용자는 그대로입니다.', '다시 만들기', function () {
        g.code = 'HG' + g.no + '-' + String(1000 + Math.floor(Math.random() * 9000)); logAct('그룹·계정', '초대코드 다시 만들기 (' + g.name + ')'); M.save(); render(true); UI.toast(esc(g.name) + ' 새 초대코드: ' + g.code);
      });
    }
    if (a === 'user-toggle') { var u = M.user(id); u.status = u.status === 'active' ? 'stopped' : 'active'; logAct('그룹·계정', '계정 ' + (u.status === 'active' ? '사용' : '중지') + ' (' + u.name + ')'); M.save(); render(true); UI.toast(esc(u.name) + ' 계정을 ' + (u.status === 'active' ? '다시 사용하게' : '중지') + '했습니다.'); }
    if (a === 'tpl') M.download('모음셈_계정등록양식.csv', '\ufeff이름,휴대폰,그룹\r\n홍예린,010-0000-0000,3그룹 동북권\r\n');
    if (a === 'group-edit') {
      var gg = M.group(id);
      UI.dialog({ title: gg.name + ' 수정', body: '<div class="field"><label class="label" for="ge-b">사업 기간 예산</label><span class="input has-suffix" style="margin-top:12px"><input id="ge-b" inputmode="numeric" value="' + M.num(gg.budget) + '"><span class="input-suffix">원</span></span></div><div class="field"><label class="label" for="ge-m">그룹 관리자</label><span class="input" style="margin-top:12px"><input id="ge-m" value="' + esc(gg.manager) + '"></span></div>',
        actions: [{ label: '취소', kind: 'plain' }, { label: '저장', onClick: function (c, w) { gg.budget = parseInt(w.querySelector('#ge-b').value.replace(/[^\d]/g, ''), 10) || gg.budget; gg.manager = w.querySelector('#ge-m').value.trim() || gg.manager; logAct('그룹·계정', '그룹 수정 (' + gg.name + ')'); M.save(); render(true); UI.toast(esc(gg.name) + ' 정보를 저장했습니다.'); } }] });
    }
    if (a === 'copy-invite') {
      var gi = M.group(id), url = location.href.replace(/admin\.html.*$/, 'index.html#/join?code=' + encodeURIComponent(gi.code));
      var ok = function () { UI.toast('초대 링크를 복사했습니다 — ' + esc(gi.code)); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, ok); else ok();
    }
    if (a === 'kw-add') { var inp = document.getElementById('kw-in'), k = inp.value.trim(); if (k && !document.querySelector('#kw-list [data-kw="' + k + '"]')) document.getElementById('kw-list').insertAdjacentHTML('beforeend', kwChip(k)); inp.value = ''; inp.focus(); }
    if (a === 'kw-del') t.closest('.kchip').remove();
    if (a === 'settings-reset') { e.preventDefault(); render(true); UI.toast('저장 전 값으로 되돌렸습니다.'); }
    if (a === 'backup') { var ret = S().retention; ret.backupAt = M.nowIso(); logAct('설정', '수동 백업 실행'); M.save(); document.getElementById('bk-at').textContent = M.dt(ret.backupAt) + ' (매일 + 방금 수동)'; UI.toast('백업을 마쳤습니다 — ' + M.dt(ret.backupAt)); }
    if (a === 'pw') UI.dialog({ title: '비밀번호 바꾸기', body: '<div class="field"><label class="label" for="pw1">새 비밀번호</label><span class="input" style="margin-top:12px"><input id="pw1" type="password" autocomplete="new-password"></span></div>', actions: [{ label: '취소', kind: 'plain' }, { label: '바꾸기', onClick: function () { UI.toast('비밀번호를 바꿨습니다(시연 계정은 demo1234 유지).'); } }] });
    if (a === 'pw-help') UI.dialog({ title: '비밀번호 찾기', desc: '관리자 계정 비밀번호는 총괄 관리자가 다시 설정합니다.' });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'kw-in') { e.preventDefault(); document.querySelector('[data-act=kw-add]').click(); } });

  function openDrawer() {
    var d = document.getElementById('drawer'), cur = (document.querySelector('.side [aria-current]') || {}).getAttribute ? document.querySelector('.side [aria-current]').getAttribute('data-nav') : '';
    d.innerHTML = '<div class="drawer-back" data-act="drawer-close"></div><div class="drawer-p"><div class="drawer-in side-in" role="dialog" aria-modal="true" aria-label="메뉴"><div class="drawer-x"><button type="button" class="mh-btn" data-act="drawer-close" aria-label="메뉴 닫기">' + ic('cross') + '</button></div>' + sidebar(cur).replace(/data-nav="/g, 'data-dnav="').replace(/id="(team|acct)-menu"/g, 'id="d-$1-menu"').replace(/data-menu="(team|acct)-menu"/g, 'data-menu="d-$1-menu"').replace(/aria-controls="(team|acct)-menu"/g, 'aria-controls="d-$1-menu"').replace(' data-testid="team-menu"', '') + '</div></div>';
    d.classList.add('on');
    d.querySelectorAll('a').forEach(function (x) { x.addEventListener('click', closeDrawer); });
  }
  function closeDrawer() { var d = document.getElementById('drawer'); if (d) { d.classList.remove('on'); d.innerHTML = ''; } }

  M.onExternalChange = function () { render(true); };
  window.addEventListener('hashchange', function () { closeDrawer(); render(); });
  var resetBtn = DemoKit.reset({ position: 'bottom-left', onReset: function () { M.reset(); location.hash = '#/'; location.reload(); } });
  /* 넓은 화면: 사이드바 빈 자리(왼쪽 아래 위)에 떠 있게 · 좁은 화면: 바닥글 안 */
  document.documentElement.style.setProperty('--kit-reset-bottom', '204px');
  var narrowMq = window.matchMedia('(max-width: 1023px)');
  function placeReset() { var f = app.querySelector('.foot .foot-r'); if (narrowMq.matches && f) f.appendChild(resetBtn); else if (resetBtn.parentNode !== document.body) document.body.appendChild(resetBtn); }
  var _render = render; render = function (k) { _render(k); placeReset(); };
  narrowMq.addEventListener('change', placeReset);
  render();
})();
