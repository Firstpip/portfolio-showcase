/* 퀼미어 고객 포털(index.html) — Tabler 가로형 레이아웃. 해시 경로로 화면을 그린다. */
(function () {
  'use strict';
  var I = Q.icon, esc = Q.esc;
  var STEPS = ['residency', 'family', 'income', 'deductions', 'accounts', 'review'];
  var STEP_NAMES = { residency: ['거주·신분', 'Residency & status'], family: ['가족', 'Family'], income: ['소득', 'Income'], deductions: ['공제·세액공제', 'Deductions & credits'], accounts: ['해외계좌', 'Foreign accounts'], review: ['확인', 'Review'] };
  var CATS = [['W-2', 'W-2'], ['1099-INT', '1099-INT'], ['1099-DIV', '1099-DIV'], ['원천징수영수증', 'Korean withholding receipt'], ['은행 이자 명세', 'Bank interest statement'], ['은행 잔액 증명', 'Bank balance certificate'], ['기타', 'Other']];
  var PLANS = [
    { key: 'basic', name: ['기본', 'Basic'], price: 149, feats: [1, 1, 0, 0, 0, 1] },
    { key: 'standard', name: ['표준', 'Standard'], price: 249, feats: [1, 1, 1, 1, 0, 1], best: true },
    { key: 'family', name: ['가족', 'Family'], price: 329, feats: [1, 1, 1, 1, 1, 1] },
    { key: 'expert', name: ['전문가 상담', 'Expert'], price: null, feats: [1, 1, 1, 1, 1, 1] }
  ];
  var FEATS = [['Form 1040 · W-2', 'Form 1040 · W-2'], ['1099-INT·DIV (Schedule B)', '1099-INT·DIV (Schedule B)'], ['Form 1116 · 2555 비교', 'Form 1116 vs 2555 comparison'], ['FBAR · Form 8938 판정', 'FBAR · Form 8938 check'], ['부양가족 2명 이상', '2+ dependents'], ['EA 검수 포함', 'EA review included']];
  var draft = null, draftId = null;
  var app = document.getElementById('app');

  function db() { return Q.db(); }
  function lang() { return db().lang; }
  function L(ko, en) { return lang() === 'en' ? en : ko; }
  function N(pair) { return lang() === 'en' ? pair[1] : pair[0]; }
  function catName(c) { var f = CATS.filter(function (x) { return x[0] === c; })[0]; return f ? N(f) : c; }
  function ret() { return Q.myReturn(); }
  function save() { Q.save(); }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }
  function statusText(st) { var s = Q.STATUS[st]; return lang() === 'en' ? s.en : s.ko; }
  function paid(r) { return ['review', 'fix', 'approved', 'recheck'].indexOf(r.status) >= 0; }
  function progressPct(r) { return { draft: 72, unpaid: 80, review: 88, fix: 84, approved: 100, recheck: 90 }[r.status] || 0; }
  function myDocs() { var y = db().year; return db().documents.filter(function (d) { return d.year === y; }); }
  function yearLabel(y) { return L(y + ' 귀속연도', 'Tax year ' + y); }

  /* ---------- 틀 ---------- */
  function header() {
    var d = db(), unread = d.notifications.filter(function (n) { return !n.read; }).length, u = d.session.customer || { name: '김하나' };
    var years = [2026, 2025].map(function (y) { return '<button type="button" class="dropdown-item' + (y === d.year ? ' active' : '') + '" data-year="' + y + '">' + I('calendar') + yearLabel(y) + (y === d.year ? '<span class="check">' + I('check') + '</span>' : '') + '</button>'; }).join('');
    var notes = d.notifications.map(function (n) { return '<button type="button" class="notify-item" data-note="' + n.id + '"><span class="t">' + (n.read ? '' : '<span class="unread-dot" aria-label="' + L('읽지 않음', 'Unread') + '"></span>') + esc(L(n.t, n.tEn)) + '</span><span class="d">' + esc(L(n.d, n.dEn)) + '</span></button>'; }).join('');
    return '<header class="header" data-testid="app-header"><div class="container-xl header-inner">' +
      '<button type="button" class="icon-btn mobile-only" id="nav-toggle" aria-controls="navmenu" aria-expanded="false" aria-label="' + L('메뉴 열기', 'Open menu') + '">' + I('menu') + '</button>' +
      '<a class="brand" href="#/dashboard" aria-label="quillmere ' + L('대시보드', 'dashboard') + '">' + Q.logo() + '</a>' +
      '<div class="header-tools">' +
      '<div class="dropdown desktop-only"><button type="button" class="btn" data-dropdown data-testid="year-select" aria-haspopup="true" aria-expanded="false">' + I('calendar') + yearLabel(d.year) + I('chevron', 'icon-sm') + '</button><div class="dropdown-menu">' + years + '</div></div>' +
      '<div class="dropdown desktop-only" style="margin-left:12px"><button type="button" class="icon-btn" data-dropdown data-testid="notify-bell" aria-haspopup="true" aria-expanded="false" aria-label="' + L('알림', 'Notifications') + ' ' + unread + '">' + I('bell') + (unread ? '<span class="badge-dot"></span>' : '') + '</button><div class="dropdown-menu" style="width:320px"><div class="dropdown-header">' + L('알림', 'Notifications') + '</div>' + notes + '<div class="dropdown-divider"></div><button type="button" class="dropdown-item" id="read-all">' + I('check') + L('모두 읽음으로 표시', 'Mark all as read') + '</button></div></div>' +
      '<button type="button" class="lang-btn" data-testid="lang-toggle" lang="' + L('en', 'ko') + '" aria-label="' + L('Switch to English', '한국어로 바꾸기') + '">' + L('EN', '한국어') + '</button>' +
      '<div class="dropdown"><button type="button" class="user-btn" data-dropdown data-testid="account-menu" aria-haspopup="true" aria-expanded="false"><span class="avatar">' + esc(u.name.slice(0, 1)) + '</span><span class="user-meta desktop-only"><span class="user-name">' + esc(u.name) + '</span><span class="user-role">' + L('고객', 'Customer') + '</span></span></button>' +
      '<div class="dropdown-menu"><div class="dropdown-header">' + esc(u.email || '') + '</div><a class="dropdown-item" href="#/settings/account">' + I('settings') + L('내 계정', 'My account') + '</a><a class="dropdown-item" href="#/settings/billing">' + I('receipt') + L('결제와 영수증', 'Billing & receipts') + '</a><div class="dropdown-divider"></div><button type="button" class="dropdown-item" data-testid="logout">' + I('logout') + L('로그아웃', 'Log out') + '</button></div></div>' +
      '</div></div></header>';
  }
  var NAV = [
    ['dashboard', 'home', ['대시보드', 'Dashboard'], '#/dashboard'],
    ['interview', 'forms', ['세무 인터뷰', 'Tax interview'], '#/interview'],
    ['documents', 'upload', ['증빙 관리', 'Documents'], '#/documents'],
    ['calculation', 'calc', ['계산 결과', 'Calculation'], '#/calculation'],
    ['payment', 'card', ['결제', 'Payment'], '#/payment'],
    ['return', 'file', ['신고서', 'Tax return'], '#/return'],
    ['settings', 'settings', ['계정 설정', 'Settings'], '#/settings']
  ];
  function navmenu(active) {
    var d = db();
    var items = NAV.map(function (n) { return '<li><a class="nav-item-link' + (n[0] === active ? ' active' : '') + '" href="' + n[3] + '" data-testid="nav-' + n[0] + '"' + (n[0] === active ? ' aria-current="page"' : '') + '>' + I(n[1]) + N(n[2]) + '</a></li>'; }).join('');
    var yb = [2026, 2025].map(function (y) { return '<button type="button" class="btn' + (y === d.year ? ' btn-primary' : '') + '" data-year="' + y + '" aria-pressed="' + (y === d.year) + '">' + yearLabel(y) + '</button>'; }).join('');
    return '<nav class="navmenu" id="navmenu" aria-label="' + L('주 메뉴', 'Main menu') + '"><div class="container-xl navmenu-inner"><ul>' + items + '</ul>' +
      '<div class="nav-right"><button type="button" class="nav-item-link" data-testid="nav-expert" data-expert>' + I('headset') + L('전문가 문의', 'Ask an expert') + '</button></div>' +
      '<div class="mobile-tools" style="display:none">' + yb + '</div></div></nav>';
  }
  function footer() {
    return '<footer class="footer"><div class="container-xl footer-inner"><span class="sample-note">© 2026 ' + L('퀼미어', 'quillmere') + ' · ' + L('시연용 프로토타입 · 샘플 데이터', 'Demo prototype · sample data') + '</span>' +
      '<div class="footer-links"><a href="#/help" data-testid="footer-help">' + L('자주 묻는 질문', 'FAQ') + '</a><button type="button" class="as-link" data-expert>' + L('전문가 문의', 'Ask an expert') + '</button><a href="admin.html" data-testid="footer-admin">' + L('관리자', 'Admin') + '</a><span id="reset-slot"></span></div></div></footer>';
  }
  function pageHead(o) {
    return '<div class="page-header' + (o.center ? ' center' : '') + '"><div class="container-xl"><div class="page-header-row"><div class="' + (o.center ? 'flex-1' : '') + '">' +
      '<div class="page-pretitle" data-testid="page-pretitle">' + o.pre + '</div><h1 class="page-title" data-testid="page-title" tabindex="-1">' + o.title + '</h1>' + (o.desc ? '<p class="page-desc">' + o.desc + '</p>' : '') + '</div>' +
      (o.actions ? '<div class="page-actions">' + o.actions + '</div>' : '') + '</div></div></div>';
  }
  function shell(active, o) {
    app.innerHTML = '<div class="page">' + header() + navmenu(active) + '<main id="main">' + pageHead(o) + '<div class="page-body"><div class="container-xl" data-testid="page-container">' + o.body + '</div></div></main>' + footer() + '</div>';
  }
  function bare(html) {
    app.innerHTML = '<div class="page"><main id="main" class="auth-page">' + html + '</main>' + footer() + '</div>';
  }

  /* ---------- 대시보드 ---------- */
  function vDashboard() {
    var r = ret(), d = db(), c = Q.calc(r.answers, r.year), docs = myDocs(), safe = docs.filter(function (x) { return x.scan === 'safe'; }).length;
    var need = r.year === 2026 ? 4 : 3, isRefund = c.result >= 0, pct = progressPct(r);
    var nextLabel = { draft: L('인터뷰 이어하기', 'Continue interview'), unpaid: L('결제하기', 'Pay now'), review: L('신고서 보기', 'View tax return'), fix: L('보완 제출하기', 'Submit changes'), approved: L('신고서 내려받기', 'Download return'), recheck: L('신고서 보기', 'View tax return') }[r.status];
    var nextHref = { draft: '#/interview', unpaid: '#/payment', review: '#/return', fix: '#/documents', approved: '#/return', recheck: '#/return' }[r.status];
    var welcomeMsg = { draft: L('인터뷰 확인 후 제출만 남았어요. 제출하면 바로 계산 결과를 볼 수 있어요.', 'Only review and submit are left. You will see your calculation right after.'), unpaid: L('계산이 끝났어요. 결제하면 EA 검수가 시작돼요.', 'Calculation is done. Pay to start the EA review.'), review: L('결제가 끝나 EA가 신고서를 검수하고 있어요.', 'Payment received. An EA is reviewing your return.'), fix: L('EA가 보완을 요청했어요. 증빙 관리에서 제출해 주세요.', 'Your EA asked for changes. Submit them in Documents.'), approved: L('EA 승인이 끝났어요. 신고서 PDF를 받을 수 있어요.', 'Approved by your EA. Your PDF is ready.'), recheck: L('답변이 바뀌어 EA가 다시 검수해요.', 'Answers changed, so your EA will review again.') }[r.status];
    var stepIdx = STEPS.indexOf(r.step) + 1;
    var months = [5072, 5072, 5072, 5072, 5072, 7319, 5072, 5072, 5072, 5072, 5072, 7319].map(function (v, i) { return { k: (i + 1) + L('월', ''), v: Math.round(v * (r.answers.income.krWage / 84000000)) }; });
    var accts = c.accounts.map(function (a) { return { k: a.bank, v: Math.round(a.max / c.fx) }; });
    var actRows = [
      [I('headset'), L('박지훈 EA가 코멘트를 남겼어요', 'Jihoon Park, EA left a comment'), L('1099-DIV를 올려 주시면 검수가 빨라져요.', 'Uploading your 1099-DIV will speed up review.'), L('어제', 'Yesterday')],
      [I('upload'), L('1099-INT_2026.pdf 올림', 'Uploaded 1099-INT_2026.pdf'), L('악성 파일 검사 통과 · 암호화 저장됨', 'Passed malware scan · stored encrypted'), '12-03'],
      [I('forms'), L('인터뷰 임시 저장', 'Interview draft saved'), L('해외계좌 단계까지 저장', 'Saved up to foreign accounts'), '12-06'],
      [I('calendar'), L('2025 신고 승인 완료', '2025 return approved'), L('PDF 내려받기 가능', 'PDF available'), '04-02']
    ].map(function (a) { return '<li>' + a[0] + '<div><div class="fw-600" style="color:var(--heading)">' + a[1] + '</div><div class="text-secondary">' + a[2] + '</div></div><span class="when">' + a[3] + '</span></li>'; }).join('');
    var hist = [[L('인터뷰 시작', 'Interview started'), '2026-12-01 10:20', 'done'], [L('증빙 3건 올림', '3 documents uploaded'), '2026-12-03 20:15', 'done'], [L('인터뷰 제출', 'Interview submitted'), r.status === 'draft' ? '—' : '2026-12-08', r.status === 'draft' ? 'todo' : 'done'], [L('결제', 'Payment'), paid(r) ? '2026-12-08' : '—', paid(r) ? 'done' : 'todo'], [L('EA 검수', 'EA review'), r.status === 'approved' ? (r.approvedAt || '') : '—', r.status === 'approved' ? 'done' : (paid(r) ? 'now' : 'todo')], [L('PDF 받기', 'PDF download'), '—', r.status === 'approved' ? 'now' : 'todo']]
      .map(function (h) { var b = h[2] === 'done' ? '<span class="badge badge-success">' + I('check') + L('완료', 'Done') + '</span>' : h[2] === 'now' ? '<span class="badge badge-info">' + I('clock') + L('진행 중', 'In progress') + '</span>' : '<span class="badge badge-secondary">' + L('대기', 'Pending') + '</span>'; return '<tr><td data-label="' + L('단계', 'Step') + '">' + h[0] + '</td><td data-label="' + L('시각', 'Time') + '" class="tnum">' + h[1] + '</td><td data-label="' + L('상태', 'Status') + '">' + b + '</td></tr>'; }).join('');
    var todos = d.todos.map(function (t) { return '<li><label class="choice"><input type="checkbox" data-todo="' + t.id + '"' + (t.done ? ' checked' : '') + '><span class="box">' + I('check') + '</span><span class="choice-label' + (t.done ? ' done' : '') + '">' + esc(L(t.t, t.tEn)) + '</span></label></li>'; }).join('');
    var ord = d.orders.filter(function (o) { return o.customer === '김하나' && o.pg === '결제 완료'; });
    var rows = d.returns.filter(function (x) { return x.email === 'hana.kim@example.com'; }).concat([{ id: 'TR-2024-0188', year: 2024, status: 'approved', plan: '표준' }]).map(function (x) {
      var o = ord.filter(function (oo) { return oo.rid === x.id; })[0];
      return '<tr><td data-label="' + L('신고 ID', 'Return ID') + '" class="tnum">' + x.id + '</td><td data-label="' + L('연도', 'Year') + '">' + x.year + '</td><td data-label="' + L('상태', 'Status') + '">' + Q.statusBadge(x.status, lang()) + '</td><td data-label="' + L('요금제', 'Plan') + '">' + (x.plan ? esc(x.plan === '표준' ? L('표준', 'Standard') : x.plan === '가족' ? L('가족', 'Family') : L('기본', 'Basic')) : '—') + '</td><td data-label="' + L('결제', 'Payment') + '" class="num">' + (o ? Q.usd0(o.amount) : (x.year === 2024 ? '$229' : '—')) + '</td><td class="act">' + (x.year === d.year ? '<a class="btn btn-sm btn-ghost" href="#/return">' + L('보기', 'View') + '</a>' : '<button type="button" class="btn btn-sm btn-ghost" data-year="' + (x.year === 2024 ? 2025 : x.year) + '">' + L('이 연도로', 'Switch') + '</button>') + '</td></tr>';
    }).join('');
    var body =
      '<div class="row row-deck">' +
      '<div class="col-lg-6"><div class="card card-welcome" data-testid="welcome-card"><div class="card-body"><div class="welcome-text"><h2 class="welcome-title">' + L('안녕하세요, ' + esc(d.session.customer.name) + '님', 'Hello, ' + (d.session.customer.name === '김하나' ? 'Hana' : esc(d.session.customer.name))) + '</h2><p class="welcome-desc">' + welcomeMsg + '</p>' +
      '<div class="welcome-metrics"><div><div class="subheader">' + L('세무 인터뷰', 'Interview') + '</div><div class="h3 tnum">' + stepIdx + '/6 <span class="text-secondary" style="font-weight:400;font-size:14px">' + L('단계', 'steps') + '</span></div><div class="progress success"><span style="width:' + (stepIdx / 6 * 100) + '%"></span></div></div>' +
      '<div><div class="subheader">' + L('증빙', 'Documents') + '</div><div class="h3 tnum">' + safe + '/' + need + ' <span class="text-secondary" style="font-weight:400;font-size:14px">' + L('건', 'files') + '</span></div><div class="progress"><span style="width:' + Math.min(100, safe / need * 100) + '%"></span></div></div></div></div>' +
      '<div class="welcome-img"><img src="assets/img/welcome-customer.webp" alt="' + L('서류 작업을 마치고 기뻐하는 두 사람 일러스트', 'Illustration of two people celebrating finished paperwork') + '" width="216" height="176"></div></div></div></div>' +
      '<div class="col-sm-6 col-lg-3"><div class="card" data-testid="kpi-card"><div class="card-body" style="padding-bottom:0"><div class="subheader">' + (isRefund ? L('예상 환급액', 'Estimated refund') : L('예상 납부액', 'Estimated tax due')) + '</div><div class="d-flex align-center" style="margin-top:4px"><div class="h1 tnum">' + Q.usd0(Math.abs(c.result)) + '</div>' + (isRefund ? '<span class="trend up">+20%' + I('up', 'icon-sm') + '</span>' : '') + '</div><p class="text-secondary mt-2">' + L('Form ' + c.option + ' 적용 기준 · 샘플 계산', 'Based on Form ' + c.option + ' · sample calculation') + '</p></div>' +
      '<div style="margin-top:auto">' + Q.lineChart([980, 1120, 1210, 1180, 1420, 1380, 1520, 1610, 1580, 1650, 1700, Math.abs(c.result)], { h: 96, w: 310, vals2: [900, 980, 1010, 1100, 1180, 1250, 1300, 1310, 1380, 1400, 1420, 1420], label: L('올해와 지난해 예상 환급 추이', 'Refund trend this year vs last year') }) + '</div></div></div>' +
      '<div class="col-sm-6 col-lg-3"><div class="card" data-testid="kpi-card"><div class="card-body d-flex" style="flex-direction:column"><div class="subheader">' + L('신고 준비 진행률', 'Filing progress') + '</div><div class="d-flex align-center" style="margin-top:4px"><div class="h1 tnum">' + pct + '%</div></div><div class="gauge-wrap">' + Q.gauge(pct, L('진행률', 'Progress')) + '</div></div></div></div>' +
      '</div>' +
      '<div class="row row-deck mt-3">' +
      kpi(L('세무 인터뷰', 'Tax interview'), '#/interview', stepIdx + '/6 ' + L('단계', 'steps'), r.status === 'draft' ? L('확인 단계 — 제출 전', 'Review step — not submitted') : L('제출 완료', 'Submitted'), '<div class="progress full lg" style="margin-top:16px"><span style="width:' + (stepIdx / 6 * 100) + '%"></span></div>') +
      kpi(L('증빙', 'Documents'), '#/documents', safe + '/' + need + L('건', ''), L('검사 완료', 'Scanned') + (r.year === 2026 && safe < 4 ? ' · ' + L('1099-DIV 미제출', '1099-DIV missing') : ''), '<div class="progress full lg" style="margin-top:16px"><span style="width:' + Math.min(100, safe / need * 100) + '%"></span></div>') +
      kpi(L('계산 결과', 'Calculation'), '#/calculation', (isRefund ? L('환급 ', 'Refund ') : L('납부 ', 'Due ')) + Q.usd0(Math.abs(c.result)), L('규칙 엔진 2026.1', 'Rule engine 2026.1'), '<div style="margin:8px -20px -20px">' + Q.lineChart([3, 4, 3.5, 5, 4.6, 6, 5.5, 7, 6.4, 7.6, 8, 8.4], { h: 48, w: 310, fill: true, label: L('계산 추이', 'Calculation trend') }) + '</div>') +
      kpi(L('EA 검수', 'EA review'), '#/return', paid(r) ? statusText(r.status) : L('결제 후 시작', 'Starts after payment'), L('담당 박지훈 EA', 'Assigned: Jihoon Park, EA'), '<div style="margin-top:12px">' + Q.miniBars([2, 3, 2, 4, 3, 5, 4, 6, 5, 4, 6, 7, 5, 6, 8, 6, 7, 5, 8, 9], { h: 36, label: L('주간 검수 처리량', 'Weekly reviews') }) + '</div>') +
      '</div>' +
      '<div class="row row-deck mt-3">' +
      icard('bg-primary', 'card', paid(r) ? L('결제 완료', 'Paid') : L('미결제', 'Not paid'), paid(r) ? L((r.plan || '표준') + ' 요금제', 'Standard plan') : L('표준 $249 추천', 'Standard $249 suggested'), '#/payment') +
      icard('bg-success', 'alert', L('보완 요청 ', 'Change requests ') + r.requests.filter(function (q) { return q.state === 'open'; }).length + L('건', ''), L('EA 요청이 오면 알려 드려요', 'We will notify you'), '#/documents') +
      icard('bg-dark', 'bell', L('알림 ', 'Notifications ') + d.notifications.filter(function (n) { return !n.read; }).length + L('건', ''), L('읽지 않은 알림', 'Unread'), null) +
      icard('bg-info', 'bank', c.fbar ? L('FBAR 대상', 'FBAR required') : L('FBAR 대상 아님', 'FBAR not required'), L('Form 8938 ', 'Form 8938 ') + (c.f8938 ? L('대상', 'required') : L('대상 아님', 'not required')), '#/calculation') +
      '</div>' +
      '<div class="row row-deck mt-3">' +
      '<div class="col-lg-6"><div class="card"><div class="card-header borderless"><h3 class="card-title">' + L('월별 한국 급여 USD 환산', 'Monthly Korean salary in USD') + '</h3><div class="card-actions legend"><span><i style="background:#066fd1"></i>' + L('급여', 'Salary') + '</span><span class="text-secondary">' + L('샘플 환율 ', 'Sample rate ') + Q.num(c.fx, 2) + '</span></div></div><div class="card-body">' + Q.barChart(months, { h: 260, fmt: function (v) { return '$' + Q.num(v); }, label: L('월별 급여 막대 그래프', 'Monthly salary bar chart') }) + '</div></div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-header borderless"><h3 class="card-title">' + L('해외계좌 연중 최고 잔액', 'Foreign accounts — max balance') + '</h3><div class="card-actions legend"><span><i style="background:#d33637"></i>' + L('FBAR 기준 $10,000', 'FBAR threshold $10,000') + '</span></div></div><div class="card-body">' + (accts.length ? Q.barChart(accts, { h: 260, line: 10000, lineLabel: 'FBAR $10,000', fmt: function (v) { return '$' + Q.num(v); }, label: L('계좌별 최고 잔액', 'Max balance per account') }) : '<p class="text-secondary">' + L('입력한 해외계좌가 없어요.', 'No foreign accounts entered.') + '</p>') + '<p class="text-secondary mb-0">' + L('합계 ', 'Total ') + Q.krw(c.maxKrw) + ' = <strong class="tnum" style="color:var(--heading)">' + Q.usd(c.maxUsd) + '</strong></p></div></div></div>' +
      '</div>' +
      '<div class="row row-deck mt-3">' +
      '<div class="col-lg-6" style="display:flex;flex-direction:column;gap:16px"><div class="card" style="flex:none"><div class="card-body"><div class="d-flex align-center"><h3 class="card-title">' + L('증빙 저장 공간', 'Document storage') + '</h3><span class="ms-auto badge badge-success">' + I('lock') + L('암호화 저장', 'Encrypted') + '</span></div><div class="storage-bar"><span style="width:1.2%;background:#066fd1"></span><span style="width:.4%;background:#008424"></span><span style="width:.2%;background:#f59f00"></span></div><div class="text-secondary">' + L('18MB / 1GB 사용 · PDF 1.2% · 이미지 0.4% · 기타 0.2%', '18MB of 1GB used · PDF 1.2% · images 0.4% · other 0.2%') + '</div></div></div>' +
      '<div class="card" style="flex:1 1 auto"><div class="card-header"><h3 class="card-title">' + L('최근 활동', 'Recent activity') + '</h3></div><ul class="activity">' + actRows + '</ul></div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-header"><h3 class="card-title">' + L('신고 진행 이력', 'Filing timeline') + '</h3><span class="ms-auto">' + Q.statusBadge(r.status, lang()) + '</span></div><div class="card-body" style="padding-bottom:4px">' + Q.lineChart([1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6], { h: 120, w: 600, fill: true, label: L('진행 단계 추이', 'Progress over time') }) + '</div><div class="table-wrap"><table class="table stack"><thead><tr><th>' + L('단계', 'Step') + '</th><th>' + L('시각', 'Time') + '</th><th>' + L('상태', 'Status') + '</th></tr></thead><tbody>' + hist + '</tbody></table></div></div></div>' +
      '</div>' +
      '<div class="row row-deck mt-3">' +
      '<div class="col-lg-8"><div class="card"><div class="card-header"><h3 class="card-title">' + L('할 일', 'To-do') + '</h3></div><ul class="activity todo">' + todos + '</ul></div></div>' +
      '<div class="col-lg-4"><div class="card" style="background:#f3f8fd"><div class="card-body"><div class="icon-tile bg-primary mb-3">' + I('headset') + '</div><h3 class="h3 mb-2">' + L('복잡한 사례는 전문가와 함께', 'Complex case? Ask an expert') + '</h3><p class="text-secondary">' + L('자영업·임대 소득이나 주정부 신고처럼 온라인 범위 밖 사례는 EA가 따로 봐 드려요.', 'Self-employment, rental income or state returns are handled by an EA separately.') + '</p><button type="button" class="btn btn-primary" data-expert>' + I('send') + L('전문가 문의', 'Ask an expert') + '</button></div></div></div>' +
      '</div>' +
      '<div class="card mt-3"><div class="card-header"><h3 class="card-title">' + L('신고·결제 이력', 'Returns & payments') + '</h3></div><div class="table-wrap"><table class="table stack"><thead><tr><th>' + L('신고 ID', 'Return ID') + '</th><th>' + L('연도', 'Year') + '</th><th>' + L('상태', 'Status') + '</th><th>' + L('요금제', 'Plan') + '</th><th class="num">' + L('결제', 'Payment') + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    shell('dashboard', {
      pre: yearLabel(r.year), title: L('내 신고 현황', 'My tax return'),
      actions: '<a class="btn" href="#/help">' + I('help') + L('도움말 보기', 'Help') + '</a><a class="btn btn-primary" data-testid="page-primary-action" href="' + nextHref + '">' + I(r.status === 'approved' ? 'download' : 'right') + nextLabel + '</a>',
      body: body
    });
    function kpi(t, href, big, sub, extra) { return '<div class="col-sm-6 col-lg-3"><div class="card" data-testid="kpi-card"><div class="card-body"><div class="card-link-row"><div class="subheader" style="padding-top:2px">' + t + '</div><a class="link-44" style="margin:-14px -8px -14px 0;padding:0 8px;color:var(--secondary)" href="' + href + '">' + L('열기', 'Open') + I('chevronRight', 'icon-sm') + '</a></div><div class="h1 tnum" style="margin-top:0">' + big + '</div><div class="text-secondary">' + sub + '</div>' + extra + '</div></div></div>'; }
    function icard(bg, ic, l1, l2, href) { var inner = '<span class="icon-tile ' + bg + '">' + I(ic) + '</span><div><div class="line1">' + l1 + '</div><div class="line2">' + l2 + '</div></div>'; return '<div class="col-sm-6 col-lg-3"><div class="card">' + (href ? '<a class="icon-card" style="text-decoration:none;color:inherit" href="' + href + '">' + inner + '</a>' : '<div class="icon-card">' + inner + '</div>') + '</div></div>'; }
  }

  /* ---------- 세무 인터뷰 ---------- */
  function getDraft() { var r = ret(); if (!draft || draftId !== r.id) { draft = JSON.parse(JSON.stringify(r.answers)); draftId = r.id; } return draft; }
  function getPath(o, p) { return p.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function setPath(o, p, v) { var ks = p.split('.'), last = ks.pop(), t = ks.reduce(function (a, k) { if (a[k] == null) a[k] = {}; return a[k]; }, o); t[last] = v; }
  var errors = {};
  function hint(p, text) { var e = errors[p]; return '<div class="form-hint' + (e ? ' invalid' : '') + '" id="h-' + p.replace(/\./g, '-') + '" aria-live="polite">' + (e ? I('alertCircle') + '<span>' + e + '</span>' : '<span>' + (text || '') + '</span>') + '</div>'; }
  function fMoney(p, label, o) {
    o = o || {}; var v = getPath(draft, p), id = 'f-' + p.replace(/\./g, '-');
    var fx = o.krw && v ? '≈ ' + Q.usd(v / Q.calc(draft, ret().year).fx) + ' · ' + L('샘플 환율 ', 'sample rate ') + Q.num(Q.calc(draft, ret().year).fx, 2) : (o.hint || '');
    return '<div class="mb-field"><label class="form-label" for="' + id + '">' + label + (o.req ? '<span class="req" aria-hidden="true">*</span>' : '') + '</label><div class="input-group"><input class="form-control' + (errors[p] ? ' is-invalid' : '') + '" id="' + id + '" inputmode="numeric" autocomplete="off" data-bind="' + p + '" data-money="1"' + (o.krw ? ' data-krw="1"' : '') + (o.req ? ' data-req="1" aria-required="true"' : '') + (o.testid ? ' data-testid="' + o.testid + '"' : '') + ' aria-describedby="h-' + p.replace(/\./g, '-') + '" value="' + (v == null || v === '' ? '' : Q.num(v)) + '"><span class="input-group-text">' + (o.krw ? L('원', 'KRW') : 'USD') + '</span></div>' + hint(p, fx) + '</div>';
  }
  function fText(p, label, o) {
    o = o || {}; var v = getPath(draft, p), id = 'f-' + p.replace(/\./g, '-');
    return '<div class="mb-field"><label class="form-label" for="' + id + '">' + label + (o.req ? '<span class="req" aria-hidden="true">*</span>' : '') + '</label><input class="form-control' + (errors[p] ? ' is-invalid' : '') + '" id="' + id + '" data-bind="' + p + '"' + (o.num ? ' inputmode="numeric"' : '') + (o.req ? ' data-req="1" aria-required="true"' : '') + ' aria-describedby="h-' + p.replace(/\./g, '-') + '" value="' + esc(v == null ? '' : v) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + hint(p, o.hint) + '</div>';
  }
  function fSelect(p, label, opts, o) {
    o = o || {}; var v = getPath(draft, p), id = 'f-' + p.replace(/\./g, '-');
    return '<div class="mb-field"><label class="form-label" for="' + id + '">' + label + '</label><select class="form-select" id="' + id + '" data-bind="' + p + '"' + (o.rerender ? ' data-rerender="1"' : '') + '>' + opts.map(function (x) { return '<option value="' + x[0] + '"' + (String(v) === String(x[0]) ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>' + hint(p, o.hint) + '</div>';
  }
  function fRadio(p, label, opts, o) {
    o = o || {}; var v = getPath(draft, p);
    return '<fieldset class="mb-field" style="border:0;padding:0;margin-left:0;margin-right:0"><legend class="form-label">' + label + (o.req ? '<span class="req" aria-hidden="true">*</span>' : '') + '</legend><div class="choice-group">' + opts.map(function (x) {
      return '<label class="choice radio choice-card"><input type="radio" name="' + p + '" value="' + x[0] + '" data-bind="' + p + '"' + (o.rerender ? ' data-rerender="1"' : '') + (x[2] ? ' data-testid="' + x[2] + '"' : '') + (String(v) === String(x[0]) ? ' checked' : '') + '><span class="box"></span><span class="choice-label">' + x[1] + '</span></label>';
    }).join('') + '</div>' + hint(p, o.hint) + '</fieldset>';
  }
  var YN = function () { return [['yes', L('예', 'Yes')], ['no', L('아니요', 'No')]]; };
  function stepBody(step) {
    var a = draft, c = Q.calc(a, ret().year);
    if (step === 'residency') return fRadio('residency.status', L('미국 납세 신분', 'US tax status'), [['citizen', L('미국 시민권자', 'US citizen')], ['greencard', L('영주권자', 'Green card holder')]], { req: true }) +
      '<div class="form-row">' + fText('residency.since', L('한국 거주 시작 연도', 'Living in Korea since'), { num: true, req: true }) + fText('residency.days', L('올해 한국 체류 일수', 'Days in Korea this year'), { num: true, req: true, hint: L('330일 이상이면 해외 거주 요건 확인', '330+ days: physical presence test') }) + '</div>' +
      fSelect('residency.country', L('거주 국가', 'Country of residence'), [['KR', L('대한민국', 'South Korea')], ['US', L('미국', 'United States')], ['OT', L('기타', 'Other')]]);
    if (step === 'family') {
      var kids = '';
      var n = Number(a.family.deps) || 0; a.family.kids = (a.family.kids || []).slice(0, n); while (a.family.kids.length < n) a.family.kids.push({ name: '', birth: '', ssn: 'yes' });
      a.family.kids.forEach(function (k, i) { kids += '<div class="sub-block"><div class="sub-block-title">' + I('user') + L('부양가족 ', 'Dependent ') + (i + 1) + '</div><div class="form-row">' + fText('family.kids.' + i + '.name', L('이름(영문)', 'Name'), { req: true }) + fText('family.kids.' + i + '.birth', L('출생 연도', 'Birth year'), { num: true, req: true }) + '</div>' + fRadio('family.kids.' + i + '.ssn', L('SSN 보유', 'Has SSN'), YN()) + '</div>'; });
      return fSelect('family.filing', 'Filing Status', [['MFS', 'Married Filing Separately'], ['MFJ', 'Married Filing Jointly'], ['HOH', 'Head of Household'], ['S', 'Single']], { hint: L('IRS 양식 표기는 영어로 유지돼요', 'IRS form terms stay in English') }) +
        fRadio('family.spouse', L('배우자가 있나요?', 'Do you have a spouse?'), YN(), { rerender: true }) +
        (a.family.spouse === 'yes' ? fSelect('family.spouseStatus', L('배우자 신분', 'Spouse status'), [['nra', L('비거주 외국인(한국 국적)', 'Nonresident alien')], ['citizen', L('미국 시민권자', 'US citizen')], ['greencard', L('영주권자', 'Green card holder')]]) : '') +
        fSelect('family.deps', L('부양가족 수 (Dependents)', 'Number of dependents'), [['0', '0'], ['1', '1'], ['2', '2'], ['3', '3']], { rerender: true }) + kids;
    }
    if (step === 'income') return fMoney('income.krWage', L('한국 급여 (총급여)', 'Korean salary (gross)'), { krw: true, req: true, testid: 'q-kr-wage' }) +
      fMoney('income.krTax', L('한국 소득세 납부액', 'Korean income tax paid'), { krw: true, req: true }) +
      fMoney('income.krInterest', L('한국 은행 이자', 'Korean bank interest'), { krw: true }) +
      '<div class="form-row">' + fMoney('income.usInt', '1099-INT ' + L('이자', 'interest'), { hint: 'Schedule B Part I' }) + fMoney('income.usDiv', '1099-DIV ' + L('배당', 'dividends'), { hint: 'Schedule B Part II' }) + '</div>' +
      fRadio('income.selfEmployed', L('자영업·프리랜서 소득이 있나요?', 'Any self-employment income?'), [['yes', L('예', 'Yes'), 'q-self-employed-yes'], ['no', L('아니요', 'No'), 'q-self-employed-no']], { req: true, hint: 'Schedule C / SE' }) +
      fRadio('income.rental', L('임대 소득이 있나요?', 'Any rental income?'), [['yes', L('예', 'Yes')], ['no', L('아니요', 'No')]], { hint: 'Schedule E' });
    if (step === 'deductions') return fRadio('deductions.method', L('공제 방식', 'Deduction method'), [['standard', L('표준 공제 (Standard Deduction)', 'Standard deduction')], ['itemized', L('항목별 공제', 'Itemized')]], { hint: L('MFS 표준 공제 ', 'MFS standard deduction ') + Q.usd0(Q.RULES.std) + L(' (샘플)', ' (sample)') }) +
      fMoney('deductions.donation', L('미국 자선단체 기부금', 'US charitable donations')) +
      '<div class="sub-block"><div class="sub-block-title">' + I('users') + L('자녀세액공제 (Child Tax Credit)', 'Child Tax Credit') + '</div><div class="text-secondary">' + L('SSN이 있는 부양가족 ', 'Qualifying dependents with SSN: ') + c.kids + L('명 → 환급 가능 공제 ', ' → refundable credit ') + Q.usd0(c.actc) + ' (Schedule 8812, ' + L('샘플', 'sample') + ')</div></div>' +
      fRadio('deductions.education', L('교육비 세액공제 대상이 있나요?', 'Any education credits?'), YN(), { hint: 'Form 8863' });
    if (step === 'accounts') {
      var list = a.accounts.has === 'yes' ? (a.accounts.list || []).map(function (x, i) {
        return '<div class="sub-block"><div class="sub-block-title">' + I('bank') + L('계좌 ', 'Account ') + (i + 1) + '<button type="button" class="btn btn-sm btn-ghost ms-auto" data-del-acct="' + i + '">' + I('trash') + L('삭제', 'Remove') + '</button></div><div class="form-row">' + fText('accounts.list.' + i + '.bank', L('금융기관', 'Institution'), { req: true }) + fText('accounts.list.' + i + '.type', L('계좌 종류', 'Account type')) + '</div>' + fMoney('accounts.list.' + i + '.max', L('연중 최고 잔액', 'Maximum balance during the year'), { krw: true, req: true }) + '</div>';
      }).join('') + '<button type="button" class="btn btn-block mb-3" id="add-acct">' + I('plus') + L('계좌 추가', 'Add account') + '</button>' +
        '<div class="alert ' + (c.fbar ? 'alert-warning' : 'alert-success') + '">' + I(c.fbar ? 'alert' : 'circleCheck') + '<div><div class="alert-title">' + (c.fbar ? L('FBAR(FinCEN 114) 신고 대상', 'FBAR (FinCEN 114) required') : L('FBAR 대상 아님', 'FBAR not required')) + '</div>' + L('최고 잔액 합계 ', 'Total max balance ') + Q.usd(c.maxUsd) + L(' · 기준 $10,000', ' · threshold $10,000') + '</div></div>' : '';
      return fRadio('accounts.has', L('한국 등 해외 금융계좌가 있나요?', 'Do you have foreign financial accounts?'), YN(), { rerender: true, req: true }) + list;
    }
    if (step === 'review') {
      var rows = [
        ['residency', L('거주·신분', 'Residency'), (a.residency.status === 'citizen' ? L('미국 시민권자', 'US citizen') : L('영주권자', 'Green card')) + ' · ' + L('한국 ', 'Korea since ') + esc(a.residency.since) + L('년부터', '')],
        ['family', L('가족', 'Family'), esc(a.family.filing) + ' · ' + L('부양가족 ', 'dependents ') + esc(a.family.deps)],
        ['income', L('소득', 'Income'), L('한국 급여 ', 'Korean salary ') + Q.krw(a.income.krWage || 0) + ' · 1099-INT ' + Q.usd(a.income.usInt || 0) + ' · 1099-DIV ' + Q.usd(a.income.usDiv || 0)],
        ['deductions', L('공제', 'Deductions'), a.deductions.method === 'standard' ? L('표준 공제', 'Standard deduction') : L('항목별 공제', 'Itemized')],
        ['accounts', L('해외계좌', 'Accounts'), a.accounts.has === 'yes' ? (a.accounts.list || []).length + L('개 · 최고 잔액 ', ' accounts · max ') + Q.krw(c.maxKrw) : L('없음', 'None')]
      ].map(function (x) { return '<li><span class="k">' + x[1] + '</span><span class="v">' + x[2] + '</span><a class="btn btn-sm btn-ghost" href="#/interview/' + x[0] + '" aria-label="' + x[1] + ' ' + L('수정', 'edit') + '">' + L('수정', 'Edit') + '</a></li>'; }).join('');
      return '<ul class="summary-list">' + rows + '</ul><div class="alert alert-info mt-3">' + I('info') + '<div>' + L('제출하면 규칙 엔진이 계산합니다. AI는 숫자를 만들거나 바꾸지 않아요.', 'On submit, the rule engine calculates. AI never creates or changes numbers.') + '</div></div>';
    }
    return '';
  }
  function vInterview(step) {
    var r = ret();
    if (!step || STEPS.indexOf(step) < 0) { go('#/interview/' + (r.step || 'review')); return; }
    getDraft();
    var i = STEPS.indexOf(step), last = step === 'review';
    var illust = step === 'residency' ? '<div class="wizard-illust"><img src="assets/img/interview-welcome.webp" alt="' + L('반갑게 맞이하는 두 사람 일러스트', 'Illustration of two people welcoming you') + '" width="176" height="176"></div>' : '';
    var desc = { residency: L('미국 납세 신분과 한국 거주 정보를 알려 주세요.', 'Tell us your US tax status and residence in Korea.'), family: L('Filing Status와 부양가족을 정합니다.', 'Choose your filing status and dependents.'), income: L('원화 금액은 샘플 환율로 달러 환산돼요.', 'KRW amounts are converted at the sample rate.'), deductions: L('공제와 세액공제를 확인해요.', 'Check deductions and credits.'), accounts: L('연중 최고 잔액으로 FBAR·8938 대상을 판정해요.', 'Max balances decide FBAR and Form 8938.'), review: L('답변을 확인하고 제출하세요.', 'Check your answers and submit.') }[step];
    var lock = r.status === 'approved' ? '<div class="alert alert-warning mb-3">' + I('alert') + '<div>' + L('승인된 신고예요. 값을 바꿔 저장하면 EA 재검수가 필요해지고 PDF 내려받기가 잠겨요.', 'This return is approved. Saving a change will require EA re-review and lock the PDF.') + '</div></div>' : '';
    var body = '<div class="wizard">' + lock + '<div class="card wizard-card" data-testid="wizard-card"><div class="card-body">' + illust +
      '<h2 class="step-title" data-testid="step-title">' + N(STEP_NAMES[step]) + '</h2><p class="step-desc">' + desc + '</p>' +
      '<div class="hr-text">' + (last ? L('입력 요약', 'Summary') : L('질문', 'Questions')) + '</div><form id="step-form" novalidate>' + stepBody(step) + '</form></div></div>' +
      '<div class="wizard-foot"><div class="progress lg" data-testid="wizard-progress" role="progressbar" aria-valuemin="0" aria-valuemax="6" aria-valuenow="' + (i + 1) + '" aria-label="' + L('진행', 'Progress') + '"><span style="width:' + ((i + 1) / 6 * 100) + '%"></span></div>' +
      '<button type="button" class="btn btn-text" data-testid="interview-save" id="iv-save">' + L('임시 저장', 'Save draft') + '</button>' +
      (i > 0 ? '<button type="button" class="btn" id="iv-prev">' + I('left') + L('이전', 'Back') + '</button>' : '') +
      (last ? '<button type="button" class="btn btn-primary" data-testid="interview-submit" id="iv-submit">' + L('제출하고 계산하기', 'Submit & calculate') + '</button>' : '<button type="button" class="btn btn-primary" data-testid="interview-next" id="iv-next">' + L('다음', 'Next') + I('right') + '</button>') +
      '</div><div class="wizard-meta">' + L('6단계 중 ' + (i + 1) + '단계', 'Step ' + (i + 1) + ' of 6') + ' · ' + L('마지막 저장 ', 'Last saved ') + esc(db().lastRunAt) + '</div></div>';
    shell('interview', { center: true, pre: yearLabel(r.year) + ' · ' + L('6단계 중 ' + (i + 1), 'Step ' + (i + 1) + '/6'), title: L('세무 인터뷰', 'Tax interview'), body: body });
    bindStep(step);
  }
  function bindStep(step) {
    var form = Q.$('#step-form');
    form.addEventListener('input', function (e) {
      var el = e.target, p = el.getAttribute('data-bind'); if (!p) return;
      if (el.type === 'radio') return;
      if (el.dataset.money) {
        var n = Q.parseNum(el.value); var f = n == null ? '' : Q.num(n);
        if (el.value !== f) el.value = f;
        setPath(draft, p, n);
        if (el.dataset.krw) { var h = Q.$('#h-' + p.replace(/\./g, '-')); if (h && !errors[p]) h.innerHTML = '<span>' + (n ? '≈ ' + Q.usd(n / Q.calc(draft, ret().year).fx) + ' · ' + L('샘플 환율 ', 'sample rate ') + Q.num(Q.calc(draft, ret().year).fx, 2) : '') + '</span>'; }
      } else setPath(draft, p, el.value);
      if (errors[p]) { delete errors[p]; el.classList.remove('is-invalid'); var hh = Q.$('#h-' + p.replace(/\./g, '-')); if (hh) { hh.classList.remove('invalid'); hh.innerHTML = '<span></span>'; } }
    });
    form.addEventListener('change', function (e) {
      var el = e.target, p = el.getAttribute('data-bind'); if (!p) return;
      if (el.type === 'radio' || el.tagName === 'SELECT') { setPath(draft, p, el.value); if (errors[p]) delete errors[p]; if (el.dataset.rerender) { var id = el.id || el.getAttribute('data-testid'); vInterview(step); var back = id && (document.getElementById(id) || Q.$('[name="' + p + '"][value="' + el.value + '"]')); if (back) back.focus(); } }
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    form.addEventListener('click', function (e) {
      var del = e.target.closest('[data-del-acct]'); if (del) { draft.accounts.list.splice(Number(del.getAttribute('data-del-acct')), 1); vInterview(step); Q.toast(L('계좌를 목록에서 뺐어요. 저장하면 반영돼요.', 'Account removed. Save to apply.'), 'info'); }
      if (e.target.closest('#add-acct')) { draft.accounts.list = draft.accounts.list || []; draft.accounts.list.push({ bank: '', type: '', cur: 'KRW', max: null }); vInterview(step); var inp = Q.$('#f-accounts-list-' + (draft.accounts.list.length - 1) + '-bank'); if (inp) inp.focus(); }
    });
    Q.$('#iv-save').addEventListener('click', function () { commit(step); Q.toast(L('임시 저장했어요. 다음에 이 단계부터 이어서 할 수 있어요.', 'Draft saved. You can continue from this step later.')); vInterview(step); });
    var prev = Q.$('#iv-prev'); if (prev) prev.addEventListener('click', function () { commit(STEPS[STEPS.indexOf(step) - 1]); go('#/interview/' + STEPS[STEPS.indexOf(step) - 1]); });
    var next = Q.$('#iv-next'); if (next) next.addEventListener('click', function () {
      if (!validate(step)) return;
      if (step === 'income' && (draft.income.selfEmployed === 'yes' || draft.income.rental === 'yes')) { draft.blocked = draft.income.selfEmployed === 'yes' ? 'self-employed' : 'rental'; commit(step); go('#/unsupported'); return; }
      draft.blocked = null; commit(STEPS[STEPS.indexOf(step) + 1]); go('#/interview/' + STEPS[STEPS.indexOf(step) + 1]);
    });
    var sub = Q.$('#iv-submit'); if (sub) sub.addEventListener('click', submitInterview);
  }
  function validate(step) {
    errors = {}; var first = null;
    Q.$$('#step-form [data-req]').forEach(function (el) { var p = el.getAttribute('data-bind'), v = getPath(draft, p); if (v == null || v === '' || (el.dataset.money && !v)) { errors[p] = L('필수 항목이에요. 값을 입력해 주세요.', 'Required. Please enter a value.'); if (!first) first = p; } });
    Q.$$('#step-form fieldset').forEach(function (fs) { var r = fs.querySelector('input[type=radio]'); if (!r) return; var p = r.getAttribute('data-bind'); if (fs.querySelector('.req') && !getPath(draft, p)) { errors[p] = L('하나를 골라 주세요.', 'Please choose one.'); if (!first) first = p; } });
    if (!first) return true;
    vInterview(step);
    var el = document.getElementById('f-' + first.replace(/\./g, '-')) || Q.$('[name="' + first + '"]'); if (el) el.focus();
    Q.toast(L('필수 항목을 확인해 주세요.', 'Please check the required fields.'), 'error');
    return false;
  }
  function commit(nextStep) {
    var r = ret(), before = JSON.stringify(r.answers);
    r.answers = JSON.parse(JSON.stringify(draft));
    if (nextStep) r.step = nextStep;
    db().lastRunAt = Q.now();
    if (before !== JSON.stringify(r.answers)) {
      if (r.status === 'approved' && r.approvedSnap && r.approvedSnap !== JSON.stringify(r.answers)) {
        r.status = 'recheck'; r.history.push({ at: Q.now(), who: r.customer, what: '승인 뒤 답변 변경 → 재검수 필요' }); Q.audit(r.customer, '고객', '승인 뒤 입력 변경(재검수)', r.id);
        Q.toast(L('답변이 바뀌어 EA 재검수가 필요해요. PDF 내려받기가 잠겼어요.', 'Answers changed: EA re-review is needed and the PDF is locked.'), 'warning');
      } else r.history.push({ at: Q.now(), who: r.customer, what: '인터뷰 저장' });
    }
    save();
  }
  function submitInterview() {
    var r = ret(); commit('review');
    if (r.status === 'draft') { r.status = 'unpaid'; r.history.push({ at: Q.now(), who: r.customer, what: '인터뷰 제출 · 규칙 엔진 계산' }); }
    db().todos[0].done = true; save();
    Q.toast(L('제출했어요. 규칙 엔진이 계산을 마쳤어요.', 'Submitted. The rule engine finished the calculation.'));
    go('#/calculation');
  }

  /* ---------- 지원 불가 ---------- */
  function vUnsupported() {
    var r = ret(), why = r.answers.blocked === 'rental' ? L('임대 소득(Schedule E)은 온라인 신고 지원 범위 밖이에요.', 'Rental income (Schedule E) is outside our online scope.') : L('자영업 소득(Schedule C/SE)은 온라인 신고 지원 범위 밖이에요.', 'Self-employment income (Schedule C/SE) is outside our online scope.');
    bare('<a class="brand auth-brand" href="#/dashboard">' + Q.logo() + '</a><div class="empty" data-testid="unsupported-case" style="padding-top:8px"><img class="empty-img" data-testid="empty-img" src="assets/img/unsupported-case.webp" alt="' + L('물음표 안내판을 고치는 사람과 어깨를 으쓱하는 사람 일러스트', 'Illustration: a person fixing a question-mark sign') + '" width="341" height="256">' +
      '<h1 class="empty-title" data-testid="empty-title">' + L('이 사례는 아직 온라인으로 신고할 수 없어요', 'This case can\'t be filed online yet') + '</h1><p class="empty-sub">' + why + ' ' + L('신고서는 만들어지지 않았어요. EA 전문가가 따로 도와드려요.', 'No return was created. An EA can help you directly.') + '</p>' +
      '<div class="btn-list" style="justify-content:center"><button type="button" class="btn" id="fix-answer">' + I('left') + L('답변 수정하기', 'Change my answer') + '</button><button type="button" class="btn btn-primary" data-expert="unsupported">' + I('headset') + L('전문가에게 문의', 'Ask an expert') + '</button></div></div>');
    Q.$('#fix-answer').addEventListener('click', function () { go('#/interview/income'); });
  }

  /* ---------- 증빙 관리 ---------- */
  function vDocuments() {
    var r = ret(), docs = myDocs(), open = r.requests.filter(function (q) { return q.state === 'open'; })[0], closed = r.status === 'approved' && r.year === 2025;
    var catOpts = CATS.map(function (c) { return '<option value="' + esc(c[0]) + '"' + (c[0] === '1099-DIV' ? ' selected' : '') + '>' + esc(N(c)) + '</option>'; }).join('');
    var rejected = docs.filter(function (d) { return d.scan === 'rejected'; });
    var list = docs.filter(function (d) { return d.scan !== 'rejected'; }).map(function (d) {
      var st = d.scan === 'safe' ? '<span class="badge badge-success">' + I('shield') + L('안전 · 암호화 저장됨', 'Safe · encrypted') + '</span>' : d.scan === 'manual' ? '<span class="badge badge-primary">' + I('keyboard') + L('수동 입력', 'Manual entry') + '</span>' : '<span class="badge badge-info">' + I('hourglass') + L('악성 파일 검사 중', 'Scanning') + '</span>';
      return '<li class="d-flex gap-3" style="padding:12px 20px;border-bottom:1px solid var(--border);align-items:center;flex-wrap:wrap"><span class="icon-tile" style="background:#f0f0f0;color:#525252">' + I(d.manual ? 'keyboard' : /\.(jpe?g|png)$/i.test(d.name) ? 'photo' : 'file') + '</span><div class="flex-1"><div class="fw-600" style="color:var(--heading);word-break:break-all">' + esc(d.name) + (d.ver > 1 ? ' <span class="badge badge-secondary">v' + d.ver + '</span>' : '') + '</div><div class="text-secondary small">' + esc(catName(d.cat)) + ' · ' + (d.manual ? esc(d.amount || '') : (d.size / 1024 / 1024).toFixed(2) + 'MB') + ' · ' + L('열람: 본인·담당 EA', 'Access: you & your EA') + '</div></div>' + st +
        (closed ? '' : '<div class="btn-list"><label class="btn btn-sm" style="position:relative">' + I('replace') + L('교체', 'Replace') + '<input type="file" data-replace="' + d.id + '" accept=".pdf,.jpg,.jpeg,.png" class="file-over" aria-label="' + esc(d.name) + ' ' + L('교체', 'replace') + '"></label><button type="button" class="btn btn-sm btn-outline-danger" data-del-doc="' + d.id + '" aria-label="' + esc(d.name) + ' ' + L('삭제', 'delete') + '">' + I('trash') + L('삭제', 'Delete') + '</button></div>') + '</li>';
    }).join('');
    var body = '<div class="row row-deck">' +
      '<div class="col-lg-6"><div class="card" data-testid="doc-card"><div class="card-body"><h3 class="card-title">' + L('서류 올리기', 'Upload documents') + '</h3><p class="text-secondary">' + L('분류를 고르고 파일을 끌어 놓거나 눌러서 고르세요.', 'Choose a category, then drop or pick files.') + '</p>' +
      '<div class="mb-field"><label class="form-label" for="doc-cat">' + L('서류 분류', 'Category') + '</label><select class="form-select" id="doc-cat">' + catOpts + '</select></div>' +
      (closed ? '<div class="dropzone disabled" data-testid="dropzone">' + I('lock') + '<div>' + L('승인 완료된 신고는 보완 제출이 닫혀 있어요', 'Submissions are closed for approved returns') + '</div></div>' : '<div class="dropzone" data-testid="dropzone" id="dz">' + I('upload') + '<div>' + L('파일을 끌어 놓거나 눌러서 올리기', 'Drop files here or click to upload') + '</div><div class="dz-sub">PDF · JPG · PNG</div><input type="file" id="dz-input" multiple accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/*" aria-label="' + L('증빙 파일 고르기', 'Choose files') + '"></div>') + '</div></div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-body"><h3 class="card-title">' + L('보완 제출', 'Requested changes') + '</h3>' + (open ? '<p class="text-secondary">' + L('담당 EA가 보완을 요청했어요.', 'Your EA asked for changes.') + '</p><div class="alert alert-warning mb-3">' + I('alert') + '<div><div class="alert-title">' + esc(open.by) + ' · ' + esc(open.at) + '</div>' + esc(open.text) + '</div></div><div class="mb-field"><label class="form-label" for="fix-note">' + L('EA에게 남길 말', 'Note to your EA') + '</label><textarea class="form-control" id="fix-note" style="min-height:64px">' + L('요청하신 서류를 올렸습니다.', 'I uploaded the requested document.') + '</textarea></div><button type="button" class="btn btn-primary" id="fix-submit">' + I('send') + L('보완 제출', 'Submit changes') + '</button>'
        : '<p class="text-secondary">' + L('EA가 보완을 요청하면 여기에 요청 내용과 올리기 칸이 나타나요.', 'When your EA requests changes, they show up here.') + '</p><div class="empty" style="padding:20px 0 8px"><span class="empty-icon">' + I('inbox') + '</span><div class="fw-600" style="color:var(--heading)">' + L('요청 없음', 'No requests') + '</div><div class="text-secondary">' + L('지금은 보완할 서류가 없어요.', 'Nothing to fix right now.') + '</div></div>') + '</div></div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-body"><h3 class="card-title">' + L('올릴 수 있는 파일', 'Allowed files') + '</h3><p class="text-secondary">' + L('PDF·JPG·PNG, 파일당 20MB, 연도별 최대 30개. 규칙에 맞지 않는 파일은 사유와 함께 아래에 남아요.', 'PDF, JPG, PNG; 20MB each; up to 30 per year. Rejected files are listed with the reason.') + '</p>' +
      (rejected.length ? '<ul class="activity" style="margin:0 -20px">' + rejected.map(function (d) { return '<li><span class="text-danger">' + I('ban') + '</span><div class="flex-1"><div class="fw-600" style="color:var(--heading);word-break:break-all">' + esc(d.name) + '</div><div class="text-danger small">' + L('거부: PDF·JPG·PNG만, 20MB 이하', 'Rejected: PDF, JPG, PNG only, up to 20MB') + '</div></div><label class="btn btn-sm" style="position:relative">' + L('다시 올리기', 'Retry') + '<input type="file" data-retry="' + d.id + '" accept=".pdf,.jpg,.jpeg,.png" class="file-over" aria-label="' + L('다시 올리기', 'Retry upload') + '"></label></li>'; }).join('') + '</ul>' : '<div class="d-flex gap-2 align-center text-secondary">' + I('circleCheck') + L('거부된 파일 없음', 'No rejected files') + '</div>') + '</div></div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-body"><h3 class="card-title">' + L('제출 마감된 연도 (2025)', 'Closed year (2025)') + '</h3><p class="text-secondary">' + L('2025 신고는 승인 완료라 올리기가 닫혀 있어요.', 'The 2025 return is approved, so uploads are closed.') + '</p><div class="dropzone disabled" aria-disabled="true">' + I('lock') + '<div>' + L('승인 완료된 신고는 보완 제출이 닫혀 있어요', 'Submissions are closed for approved returns') + '</div></div></div></div></div>' +
      '<div class="col-lg-12"><div class="card"><div class="card-header"><h3 class="card-title">' + L('제출 목록', 'Submitted files') + '</h3><span class="ms-auto text-secondary">' + docs.filter(function (d) { return d.scan !== 'rejected'; }).length + L('건', ' files') + '</span></div><ul style="list-style:none;margin:0;padding:0" id="doc-list">' + (list || '<li class="empty"><span class="empty-icon">' + I('inbox') + '</span>' + L('아직 올린 서류가 없어요', 'No documents yet') + '</li>') + '</ul></div></div>' +
      '</div>';
    shell('documents', { pre: yearLabel(r.year) + ' · ' + L('증빙', 'Documents'), title: L('증빙 관리', 'Documents'), desc: L('PDF·이미지를 올리면 악성 파일 검사 후 암호화 저장됩니다.', 'Uploads are scanned for malware, then stored encrypted.'), actions: '<button type="button" class="btn" id="manual-entry">' + I('keyboard') + L('수동 입력', 'Manual entry') + '</button>', body: body });
    var dz = Q.$('#dz'), inp = Q.$('#dz-input');
    if (dz) { ['dragenter', 'dragover'].forEach(function (ev) { dz.addEventListener(ev, function () { dz.classList.add('drag'); }); }); ['dragleave', 'drop'].forEach(function (ev) { dz.addEventListener(ev, function () { dz.classList.remove('drag'); }); }); inp.addEventListener('change', function () { addFiles(inp.files, Q.$('#doc-cat').value); }); }
    Q.$$('[data-replace]').forEach(function (el) { el.addEventListener('change', function () { var d = db().documents.filter(function (x) { return x.id === el.getAttribute('data-replace'); })[0]; var f = el.files[0]; if (!f || !d) return; if (!okFile(f)) { Q.toast(L('PDF·JPG·PNG, 20MB 이하만 올릴 수 있어요.', 'Only PDF, JPG, PNG up to 20MB.'), 'error'); return; } d.name = f.name; d.size = f.size; d.ver += 1; d.scan = 'scanning'; save(); vDocuments(); Q.toast(L('새 버전(v' + d.ver + ')으로 교체했어요. 검사 중이에요.', 'Replaced with v' + d.ver + '. Scanning…'), 'info'); scanLater([d.id]); }); });
    Q.$$('[data-retry]').forEach(function (el) { el.addEventListener('change', function () { var id = el.getAttribute('data-retry'); var f = el.files[0]; if (!f) return; db().documents = db().documents.filter(function (x) { return x.id !== id; }); addFiles([f], '기타'); }); });
    Q.$$('[data-del-doc]').forEach(function (b) { b.addEventListener('click', function () { var id = b.getAttribute('data-del-doc'), d = db().documents.filter(function (x) { return x.id === id; })[0]; Q.modal({ title: L('서류를 삭제할까요?', 'Delete this document?'), body: '<p><strong>' + esc(d.name) + '</strong></p><p class="text-secondary mb-0">' + L('삭제하면 담당 EA도 더 이상 볼 수 없어요. 감사 로그에 기록돼요.', 'Your EA will no longer see it. This is recorded in the audit log.') + '</p>', footer: '<button type="button" class="btn" data-close>' + L('취소', 'Cancel') + '</button><button type="button" class="btn btn-danger" id="del-ok">' + I('trash') + L('삭제', 'Delete') + '</button>', onOpen: function (m) { m.querySelector('#del-ok').addEventListener('click', function () { db().documents = db().documents.filter(function (x) { return x.id !== id; }); Q.audit('김하나', '고객', '증빙 삭제', d.name); save(); Q.closeModal(); vDocuments(); Q.toast(L('삭제했어요.', 'Deleted.')); }); } }); }); });
    var fs = Q.$('#fix-submit'); if (fs) fs.addEventListener('click', function () { var rr = ret(); rr.requests.forEach(function (q) { if (q.state === 'open') { q.state = 'answered'; q.reply = Q.$('#fix-note').value; q.replyAt = Q.now(); } }); if (rr.status === 'fix') rr.status = 'review'; rr.history.push({ at: Q.now(), who: rr.customer, what: '보완 제출 · ' + Q.$('#fix-note').value }); Q.audit('김하나', '고객', '보완 제출', rr.id); save(); vDocuments(); Q.toast(L('보완 제출했어요. EA 목록에 "응답함"으로 표시돼요.', 'Changes submitted. Your EA sees them as answered.')); });
    Q.$('#manual-entry').addEventListener('click', manualEntry);
  }
  function okFile(f) { return /\.(pdf|jpe?g|png)$/i.test(f.name) && f.size <= 20 * 1024 * 1024; }
  function addFiles(files, cat) {
    var ids = [], bad = 0;
    Array.prototype.forEach.call(files, function (f) { var id = Q.uid('D'); var ok = okFile(f); if (!ok) bad++; db().documents.push({ id: id, year: db().year, name: f.name, cat: cat, size: f.size, scan: ok ? 'scanning' : 'rejected', ver: 1, at: Q.now(), manual: false }); if (ok) { ids.push(id); Q.audit('김하나', '고객', '증빙 올리기', f.name); } });
    save(); vDocuments();
    if (ids.length) Q.toast(L(ids.length + '건을 올렸어요. 악성 파일 검사 중이에요.', ids.length + ' file(s) uploaded. Scanning…'), 'info');
    if (bad) Q.toast(L(bad + '건은 형식·크기 규칙에 맞지 않아 거부됐어요.', bad + ' file(s) rejected by type/size rules.'), 'error');
    scanLater(ids);
  }
  function scanLater(ids) { setTimeout(function () { var n = 0; db().documents.forEach(function (d) { if (ids.indexOf(d.id) >= 0 && d.scan === 'scanning') { d.scan = 'safe'; n++; } }); if (!n) return; save(); if (/^#\/documents/.test(location.hash)) vDocuments(); Q.toast(L('검사 통과 · 암호화 저장됐어요.', 'Scan passed · stored encrypted.')); }, 1400); }
  function manualEntry() {
    var catOpts = CATS.map(function (c) { return '<option value="' + esc(c[0]) + '">' + esc(N(c)) + '</option>'; }).join('');
    Q.modal({ title: L('수동 입력', 'Manual entry'), body: '<p class="text-secondary">' + L('서류가 없을 때 금액을 직접 입력할 수 있어요. EA가 검수 때 확인해요.', 'No document? Enter the amount; your EA will verify it.') + '</p><div class="mb-field"><label class="form-label" for="m-cat">' + L('서류 종류', 'Document type') + '</label><select class="form-select" id="m-cat">' + catOpts.replace('value="1099-DIV"', 'value="1099-DIV" selected') + '</select></div><div class="mb-field"><label class="form-label" for="m-amt">' + L('금액 (USD)', 'Amount (USD)') + '<span class="req">*</span></label><input class="form-control" id="m-amt" inputmode="decimal" value="540.00"><div class="form-hint" id="m-err"></div></div><div class="mb-field"><label class="form-label" for="m-memo">' + L('메모', 'Memo') + '</label><input class="form-control" id="m-memo" value="' + L('증권사 연간 배당 합계', 'Annual dividends from broker') + '"></div>',
      footer: '<button type="button" class="btn" data-close>' + L('취소', 'Cancel') + '</button><button type="button" class="btn btn-primary" id="m-save">' + L('저장', 'Save') + '</button>',
      onOpen: function (m) { m.querySelector('#m-save').addEventListener('click', function () { var amt = Q.parseNum(m.querySelector('#m-amt').value); if (!amt) { m.querySelector('#m-err').className = 'form-hint invalid'; m.querySelector('#m-err').textContent = L('금액을 입력해 주세요.', 'Please enter an amount.'); return; } var cat = m.querySelector('#m-cat').value; db().documents.push({ id: Q.uid('D'), year: db().year, name: catName(cat) + ' — ' + L('수동 입력', 'manual entry'), cat: cat, size: 0, scan: 'manual', ver: 1, at: Q.now(), manual: true, amount: Q.usd(amt) + ' · ' + m.querySelector('#m-memo').value }); save(); Q.closeModal(); vDocuments(); Q.toast(L('수동 입력 행을 추가했어요.', 'Manual entry added.')); }); } });
  }

  /* ---------- 계산 결과 ---------- */
  function vCalculation() {
    var r = ret(), c = Q.calc(r.answers, r.year);
    var rows = c.lines.map(function (l) { return '<tr><td data-label="' + L('줄', 'Line') + '" class="tnum">' + l.line + '</td><td data-label="' + L('항목', 'Item') + '">' + esc(lang() === 'en' ? l.itemEn : l.item) + '</td><td data-label="' + L('금액(USD)', 'Amount (USD)') + '" class="num">' + Q.usd(l.amt) + '</td><td data-label="' + L('적용 규칙', 'Rule') + '"><span class="badge badge-secondary mono">' + l.rule + '</span></td><td data-label="' + L('근거', 'Source') + '" class="text-secondary">' + esc(lang() === 'en' ? l.srcEn : l.src) + '</td></tr>'; }).join('');
    var max = Math.max(Math.abs(c.r1116), Math.abs(c.r2555));
    function opt(k, val) { var refund = val >= 0; return '<label class="choice radio choice-card compare-opt" style="margin-bottom:8px;width:100%"><input type="radio" name="opt" value="' + k + '"' + (c.option === k ? ' checked' : '') + '><span class="box"></span><span class="choice-label flex-1"><span class="d-flex"><span>Form ' + k + (k === '1116' ? ' · ' + L('외국납부세액공제', 'Foreign tax credit') : ' · ' + L('해외근로소득 제외', 'FEIE')) + '</span><span class="ms-auto tnum fw-600" style="color:' + (refund ? 'var(--success)' : 'var(--danger-text)') + '">' + (refund ? L('환급 ', 'Refund ') : L('납부 ', 'Due ')) + Q.usd0(Math.abs(val)) + '</span></span></span></label><div class="bar-row" style="margin-top:0"><div class="bar" aria-hidden="true"><span style="width:' + (Math.abs(val) / max * 100) + '%;background:' + (refund ? '#cfe8d6' : '#f6d2d2') + '"></span><em>' + (refund ? L('환급', 'Refund') : L('납부', 'Due')) + '</em></div></div>'; }
    var fxRows = [[L('한국 급여', 'Korean salary'), r.answers.income.krWage, c.wage], [L('한국 소득세 납부', 'Korean income tax paid'), r.answers.income.krTax, c.krTax], [L('한국 은행 이자', 'Korean bank interest'), r.answers.income.krInterest, c.krInt]].concat(c.accounts.map(function (a) { return [L('해외계좌 최고 잔액 — ', 'Max balance — ') + esc(a.bank), a.max, a.max / c.fx]; }))
      .map(function (x) { return '<tr><td data-label="' + L('항목', 'Item') + '">' + x[0] + '</td><td data-label="' + L('원화', 'KRW') + '" class="num">' + Q.krw(x[1] || 0) + '</td><td data-label="' + L('환율', 'Rate') + '" class="num">' + Q.num(c.fx, 2) + '</td><td data-label="' + L('출처', 'Source') + '">' + L(Q.RULES.fxSrc, Q.RULES.fxSrcEn) + '</td><td data-label="' + L('적용일', 'Date') + '" class="tnum">' + (r.year === 2025 ? '2025-12-31' : Q.RULES.fxDate) + '</td><td data-label="USD" class="num">' + Q.usd(x[2]) + '</td></tr>'; }).join('');
    var action = r.status === 'draft' ? '<a class="btn btn-primary" href="#/interview/review">' + I('forms') + L('인터뷰 제출하기', 'Submit interview') + '</a>' : r.status === 'unpaid' ? '<a class="btn btn-primary" data-testid="go-payment" href="#/payment">' + I('card') + L('결제하기', 'Pay now') + '</a>' : '<a class="btn btn-primary" href="#/return">' + I('file') + L('신고서 보기', 'View tax return') + '</a>';
    var body = (r.status === 'draft' ? '<div class="alert alert-info mb-3">' + I('info') + '<div>' + L('인터뷰 제출 전 미리 계산한 값이에요. 제출하면 결제할 수 있어요.', 'Preview based on your draft. Submit the interview to pay.') + '</div></div>' : '') +
      '<div class="row row-deck">' +
      '<div class="col-lg-8"><div class="card" data-testid="basis-card"><div class="card-header" style="display:block"><h3 class="card-title">' + L('계산 근거', 'Calculation basis') + '</h3><p class="card-subtitle">' + L('줄마다 적용 규칙 ID와 양식 위치를 남겨요. 같은 입력이면 항상 같은 값이 나와요.', 'Each line keeps its rule ID and form location. Same input, same result.') + '</p></div><div class="table-wrap"><table class="table stack" data-testid="basis-table"><thead><tr><th>' + L('줄', 'Line') + '</th><th>' + L('항목', 'Item') + '</th><th class="num">' + L('금액(USD)', 'Amount (USD)') + '</th><th>' + L('적용 규칙', 'Rule') + '</th><th>' + L('근거', 'Source') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="card-footer d-flex align-center flex-wrap gap-2"><span class="text-secondary">' + I('info', 'icon-sm') + ' ' + L('계산: 규칙 엔진 2026.1 · AI는 값을 바꾸지 않음', 'Calculated by rule engine 2026.1 · AI does not change values') + '</span><span class="ms-auto fw-600" style="color:var(--heading)">' + (c.result >= 0 ? L('예상 환급 ', 'Estimated refund ') : L('예상 납부 ', 'Estimated tax due ')) + '<span class="tnum">' + Q.usd0(Math.abs(c.result)) + '</span></span></div></div></div>' +
      '<div class="col-lg-4"><div class="card" data-testid="compare-card"><div class="card-body"><h3 class="card-title mb-2">' + L('Form 1116 vs 2555 비교', 'Form 1116 vs 2555') + '</h3><p class="text-secondary">' + L('두 방법 중 하나를 고르면 예상액과 양식 목록이 바뀌어요.', 'Pick one; the estimate and form list update.') + '</p><div id="opt-group" role="radiogroup" aria-label="' + L('적용 양식', 'Form option') + '">' + opt('1116', c.r1116) + opt('2555', c.r2555) + '</div>' +
      '<div class="alert alert-success mt-3">' + I('star') + '<div><div class="alert-title">' + L('추천: Form 1116', 'Recommended: Form 1116') + '</div>' + L('차이 ', 'Difference ') + Q.usd0(Math.abs(c.r1116 - c.r2555)) + ' · ' + L('한국 납부세액으로 미국 세액을 모두 공제하고 자녀세액공제 환급을 받을 수 있어요.', 'Korean tax fully offsets US tax and the child credit is refundable.') + '</div></div></div></div></div>' +
      '</div>' +
      '<div class="card mt-3"><div class="card-header" style="display:block"><h3 class="card-title">' + L('환율 근거', 'Exchange rate basis') + '</h3><p class="card-subtitle">' + L('원화 금액마다 환율·출처·적용일을 기록해요 (샘플 환율).', 'Each KRW amount records rate, source and date (sample rate).') + '</p></div><div class="table-wrap"><table class="table table-striped stack"><thead><tr><th>' + L('항목', 'Item') + '</th><th class="num">' + L('원화', 'KRW') + '</th><th class="num">' + L('환율', 'Rate') + '</th><th>' + L('출처', 'Source') + '</th><th>' + L('적용일', 'Date') + '</th><th class="num">USD</th></tr></thead><tbody>' + fxRows + '</tbody></table></div></div>' +
      '<div class="card mt-3"><div class="card-header"><h3 class="card-title">' + L('신고 의무 판정', 'Reporting requirements') + '</h3></div>' +
      '<div class="verdict"><span class="avatar" style="background:' + (c.fbar ? 'var(--warning-lt)' : 'var(--success-lt)') + ';color:' + (c.fbar ? '#8a4f00' : '#006b1d') + '">' + I(c.fbar ? 'alert' : 'check', 'icon-sm') + '</span><div class="flex-1"><div class="fw-600" style="color:var(--heading)">FBAR (FinCEN 114) — ' + (c.fbar ? L('대상', 'Required') : L('대상 아님', 'Not required')) + '</div><div class="text-secondary">' + L('기준: 연중 최고 잔액 합계 $10,000 초과 · 내 값: ', 'Rule: total max balance over $10,000 · Yours: ') + Q.usd(c.maxUsd) + '</div></div>' + (c.fbar ? '<span class="badge badge-warning">' + L('신고 필요', 'File') + '</span>' : '<span class="badge badge-success">' + L('해당 없음', 'N/A') + '</span>') + '</div>' +
      '<div class="verdict"><span class="avatar" style="background:' + (c.f8938 ? 'var(--warning-lt)' : 'var(--success-lt)') + ';color:' + (c.f8938 ? '#8a4f00' : '#006b1d') + '">' + I(c.f8938 ? 'alert' : 'check', 'icon-sm') + '</span><div class="flex-1"><div class="fw-600" style="color:var(--heading)">Form 8938 (FATCA) — ' + (c.f8938 ? L('대상', 'Required') : L('대상 아님', 'Not required')) + '</div><div class="text-secondary">' + L('기준(해외 거주·MFS): 연말 $200,000 또는 연중 $300,000 초과 · 내 값: ', 'Rule (abroad, MFS): $200,000 year-end or $300,000 any time · Yours: ') + Q.usd(c.maxUsd) + '</div></div>' + (c.f8938 ? '<span class="badge badge-warning">' + L('신고 필요', 'File') + '</span>' : '<span class="badge badge-success">' + L('해당 없음', 'N/A') + '</span>') + '</div></div>';
    shell('calculation', { pre: yearLabel(r.year) + ' · ' + L('규칙 엔진', 'Rule engine'), title: L('계산 결과', 'Calculation'), desc: L('규칙 엔진 2026.1 · 마지막 계산 ', 'Rule engine 2026.1 · last run ') + esc(db().lastRunAt), actions: '<button type="button" class="btn" id="recalc">' + I('refresh') + L('다시 계산', 'Recalculate') + '</button>' + action, body: body });
    Q.$('#recalc').addEventListener('click', function () { var before = Q.calc(ret().answers, ret().year).result; db().lastRunAt = Q.now(); save(); vCalculation(); Q.toast(L('다시 계산했어요. 같은 입력이라 결과가 같아요: ', 'Recalculated. Same input, same result: ') + Q.usd(before)); });
    Q.$$('input[name=opt]').forEach(function (el) { el.addEventListener('change', function () { var rr = ret(); var snap = JSON.stringify(rr.answers); rr.answers.option = el.value; if (draft && draftId === rr.id) draft.option = el.value; if (rr.status === 'approved' && rr.approvedSnap && rr.approvedSnap !== JSON.stringify(rr.answers) && snap !== JSON.stringify(rr.answers)) { rr.status = 'recheck'; Q.audit(rr.customer, '고객', '승인 뒤 입력 변경(재검수)', rr.id); } save(); vCalculation(); var f = Q.$('input[name=opt][value="' + el.value + '"]'); if (f) f.focus(); Q.toast(L('Form ' + el.value + ' 기준으로 바꿨어요.', 'Switched to Form ' + el.value + '.'), 'info'); }); });
  }

  /* ---------- 결제 ---------- */
  function vPayment() {
    var r = ret(), d = db();
    var order = d.orders.filter(function (o) { return o.rid === r.id && o.pg === '결제 완료'; })[0];
    var cards = PLANS.map(function (p) {
      var feats = FEATS.map(function (f, i) { return '<li' + (p.feats[i] ? '' : ' class="off"') + '>' + (p.feats[i] ? '<span class="ok">' + I('check', 'icon-sm') + '</span>' : '<span class="no">' + I('x', 'icon-sm') + '</span><span class="visually-hidden">' + L('미포함', 'not included') + '</span>') + N(f) + '</li>'; }).join('');
      var btn = p.price == null ? '<button type="button" class="btn btn-block" data-expert>' + L('문의하기', 'Contact us') + '</button>' : order ? '<button type="button" class="btn btn-block' + (p.best ? ' btn-success' : '') + '" disabled>' + (order.plan === N(p.name) || order.plan === p.name[0] ? I('check') + L('결제 완료', 'Paid') : L('선택', 'Choose')) + '</button>' : '<button type="button" class="btn btn-block' + (p.best ? ' btn-success' : '') + '" data-plan="' + p.key + '"' + (p.key === 'standard' ? ' data-testid="plan-select-standard"' : '') + '>' + L('선택', 'Choose') + '</button>';
      return '<div class="col-sm-6 col-lg-3"><div class="card plan-card" data-testid="plan-card">' + (p.best ? '<div class="ribbon" aria-label="' + L('추천', 'Recommended') + '">' + I('star') + '</div>' : '') + '<div class="card-body"><div class="plan-name">' + N(p.name) + (p.best ? ' · ' + L('추천', 'Best') : '') + '</div><div class="plan-price" data-testid="plan-price">' + (p.price == null ? L('문의', 'Ask') : '$' + p.price) + '</div><div class="text-secondary mb-3">' + (p.price == null ? L('사례별 견적', 'Quoted per case') : L('신고서 1건 · EA 검수 포함', 'Per return · EA review included')) + '</div><ul class="plan-feats">' + feats + '</ul>' + btn + '</div></div></div>';
    }).join('');
    var cmp = FEATS.map(function (f, i) { return '<tr><td data-label="' + L('항목', 'Feature') + '">' + N(f) + '</td>' + PLANS.map(function (p) { return '<td data-label="' + N(p.name) + '" class="text-center">' + (p.feats[i] ? '<span class="text-success">' + I('check', 'icon-sm') + '<span class="visually-hidden">' + L('포함', 'included') + '</span></span>' : '<span class="text-secondary">—<span class="visually-hidden">' + L('미포함', 'not included') + '</span></span>') + '</td>'; }).join('') + '</tr>'; }).join('');
    var body = (order ? '<div class="alert alert-success mb-3">' + I('circleCheck') + '<div><div class="alert-title">' + L(r.year + ' 신고는 결제가 끝났어요', 'Your ' + r.year + ' return is paid') + '</div>' + esc(order.id) + ' · ' + esc(order.plan) + ' ' + Q.usd0(order.amount) + ' · ' + esc(order.at) + ' <a class="link-44" href="#/payment/complete" style="display:inline-flex">' + L('영수증 보기', 'View receipt') + '</a></div></div>' : '') +
      '<div class="row row-deck">' + cards + '</div>' +
      '<div class="card mt-3"><div class="card-body d-flex align-center flex-wrap gap-3" style="padding:40px"><div class="flex-1"><h3 class="h3 mb-2">' + L('지원 범위 밖 사례(자영업·주정부 등)는 전문가가 따로 봐 드려요', 'Out-of-scope cases (self-employment, state returns) are handled by experts') + '</h3><p class="text-secondary mb-0">' + L('모든 요금제에 EA(미국 연방세무사) 검수가 포함돼요. 결제는 PG 호스팅 결제창에서 진행되고 카드 번호는 저장하지 않아요.', 'Every plan includes EA review. Payment runs in a PG-hosted window; we never store card numbers.') + '</p></div><button type="button" class="btn" data-expert>' + I('headset') + L('전문가 문의', 'Ask an expert') + '</button></div></div>' +
      '<div class="card mt-3"><div class="card-header"><h3 class="card-title">' + L('요금제 비교', 'Compare plans') + '</h3></div><div class="table-wrap"><table class="table stack"><thead><tr><th>' + L('항목', 'Feature') + '</th>' + PLANS.map(function (p) { return '<th class="text-center">' + N(p.name) + '</th>'; }).join('') + '</tr></thead><tbody>' + cmp + '</tbody></table></div></div>';
    shell('payment', { pre: yearLabel(r.year) + ' · ' + L('요금제', 'Plans'), title: L('결제', 'Payment'), desc: L('모든 요금제에 EA(미국 연방세무사) 검수가 포함됩니다.', 'Every plan includes review by an Enrolled Agent.'), body: body });
    Q.$$('[data-plan]').forEach(function (b) { b.addEventListener('click', function () { openPg(PLANS.filter(function (p) { return p.key === b.getAttribute('data-plan'); })[0]); }); });
  }
  var paying = false;
  function openPg(plan) {
    var r = ret();
    if (r.status === 'draft') { Q.modal({ title: L('먼저 인터뷰를 제출해 주세요', 'Submit your interview first'), body: '<p class="mb-0">' + L('제출해야 계산이 확정되고 결제할 수 있어요.', 'Your calculation is finalized on submit, then you can pay.') + '</p>', footer: '<button type="button" class="btn" data-close>' + L('닫기', 'Close') + '</button><a class="btn btn-primary" href="#/interview/review" data-close>' + L('인터뷰 확인으로', 'Go to review') + '</a>' }); return; }
    paying = false;
    Q.modal({ testid: 'pg-modal', title: I('lock') + ' ' + L('PG 호스팅 결제창 (샘플)', 'PG-hosted checkout (sample)'), static: true,
      body: '<dl class="kv mb-3"><dt>' + L('주문', 'Order') + '</dt><dd>' + esc(r.id) + ' · ' + r.year + ' Form 1040</dd><dt>' + L('요금제', 'Plan') + '</dt><dd>' + N(plan.name) + '</dd><dt>' + L('결제 금액', 'Amount') + '</dt><dd class="fw-600 tnum">' + Q.usd(plan.price) + '</dd></dl>' +
        '<fieldset style="border:0;padding:0;margin:0 0 12px"><legend class="form-label">' + L('결제 수단', 'Payment method') + '</legend><div class="choice-group"><label class="choice radio choice-card"><input type="radio" name="pm" value="card" checked><span class="box"></span><span class="choice-label">' + L('신용·체크카드', 'Card') + '</span></label><label class="choice radio choice-card"><input type="radio" name="pm" value="easy"><span class="box"></span><span class="choice-label">' + L('간편결제', 'Easy pay') + '</span></label></div></fieldset>' +
        '<div class="mb-field"><label class="form-label" for="pg-card">' + L('카드 (샘플)', 'Card (sample)') + '</label><select class="form-select" id="pg-card"><option value="ok">' + L('승인되는 카드 •••• 4242', 'Approved card •••• 4242') + '</option><option value="fail">' + L('한도 초과 카드 •••• 0002', 'Over-limit card •••• 0002') + '</option></select></div>' +
        '<div id="pg-msg" aria-live="assertive"></div><p class="text-secondary small mb-0">' + I('shield', 'icon-sm') + ' ' + L('결제 결과는 서버에서 PG사와 다시 확인해요. 같은 주문은 한 번만 결제돼요.', 'Results are verified server-side with the PG. Each order is charged once.') + '</p>',
      footer: '<button type="button" class="btn" id="pg-cancel">' + L('취소', 'Cancel') + '</button><button type="button" class="btn btn-primary" data-testid="pg-pay" id="pg-pay">' + L('결제 ', 'Pay ') + Q.usd0(plan.price) + '</button>',
      onOpen: function (m) {
        m.dataset.static = '1';
        m.querySelector('[data-close]').addEventListener('click', function (e) { e.stopPropagation(); cancelPg(plan); }, true);
        m.querySelector('#pg-cancel').addEventListener('click', function () { cancelPg(plan); });
        m.querySelector('#pg-pay').addEventListener('click', function () {
          if (paying) return; paying = true;
          var btn = m.querySelector('#pg-pay'); btn.disabled = true; btn.innerHTML = L('처리 중…', 'Processing…'); m.querySelector('#pg-msg').innerHTML = '';
          setTimeout(function () {
            if (m.querySelector('#pg-card').value === 'fail') {
              paying = false; btn.disabled = false; btn.innerHTML = L('다시 시도', 'Try again');
              m.querySelector('#pg-msg').innerHTML = '<div class="alert alert-danger mb-3">' + I('alertCircle') + '<div><div class="alert-title">' + L('결제 실패', 'Payment failed') + '</div>' + L('카드사가 승인을 거절했어요(한도 초과). 다른 카드로 다시 시도해 주세요.', 'The card was declined (over limit). Try another card.') + '</div></div>';
              db().orders.unshift({ id: Q.uid('OD-26'), rid: r.id, customer: r.customer, plan: plan.name[0], amount: plan.price, pg: '실패', recon: '해당 없음', at: Q.now() }); save(); return;
            }
            var rr = ret(), dd = db();
            if (!dd.orders.some(function (o) { return o.rid === rr.id && o.pg === '결제 완료'; })) {
              var oid = 'OD-26-0' + (120 + dd.orders.length);
              dd.orders.unshift({ id: oid, rid: rr.id, customer: rr.customer, plan: plan.name[0], amount: plan.price, pg: '결제 완료', recon: '일치', at: Q.now(), method: m.querySelector('input[name=pm]:checked').value === 'card' ? '카드 •••• 4242' : '간편결제' });
              rr.status = 'review'; rr.plan = plan.name[0]; rr.wait = '방금'; rr.history.push({ at: Q.now(), who: rr.customer, what: '결제 완료 · ' + plan.name[0] + ' ' + Q.usd0(plan.price) });
              rr.history.push({ at: Q.now(), who: 'AI 검수', what: '플래그 ' + rr.aiFlags.length + '건 생성(근거 포함) · EA 확인 대기' });
              Q.audit(rr.customer, '고객', '결제', oid);
              dd.notifications.unshift({ id: Q.uid('n'), t: '결제 완료', tEn: 'Payment complete', d: '영수증이 발급됐어요. EA 검수를 시작해요.', dEn: 'Receipt issued. EA review starts.', read: false });
              save();
            }
            Q.closeModal(); go('#/payment/complete');
          }, 500);
        });
      } });
  }
  function cancelPg(plan) {
    if (paying) return;
    var r = ret(); db().orders.unshift({ id: Q.uid('OD-26'), rid: r.id, customer: r.customer, plan: plan.name[0], amount: plan.price, pg: '취소', recon: '해당 없음', at: Q.now() }); save();
    Q.closeModal(); Q.toast(L('결제를 취소했어요. 주문 상태: 취소', 'Payment cancelled. Order status: cancelled'), 'info');
  }
  function vPaymentComplete() {
    var r = ret(), o = db().orders.filter(function (x) { return x.rid === r.id && x.pg === '결제 완료'; })[0];
    if (!o) { go('#/payment'); return; }
    var body = '<div class="card doc-card" data-testid="receipt-card"><div class="card-body"><div class="alert alert-success mb-4">' + I('circleCheck') + '<div><div class="alert-title">' + L('결제가 완료됐어요', 'Payment complete') + '</div>' + L('신고 상태: ', 'Return status: ') + statusText(r.status) + ' · ' + L('검수가 끝나면 알림을 보내 드려요.', 'We will notify you when review is done.') + '</div></div>' +
      '<div class="doc-addr"><div><h4>' + L('판매자', 'Seller') + '</h4>' + L('퀼미어(가상 회사)', 'quillmere (fictional)') + '<br>' + L('서울시 (샘플 주소)', 'Seoul (sample address)') + '<br>billing@quillmere.example</div><div class="r"><h4>' + L('구매자', 'Buyer') + '</h4>' + esc(r.customer) + '<br>' + esc(r.email) + '</div></div>' +
      '<h2 class="doc-title">' + L('영수증 ', 'Receipt ') + esc(o.id) + '</h2><div class="table-wrap"><table class="table stack"><thead><tr><th>#</th><th>' + L('품목', 'Item') + '</th><th class="num">' + L('수량', 'Qty') + '</th><th class="num">' + L('금액', 'Amount') + '</th></tr></thead><tbody><tr><td data-label="#">1</td><td data-label="' + L('품목', 'Item') + '">' + esc(o.plan) + ' ' + L('요금제 — ', 'plan — ') + r.year + ' Form 1040 + EA review</td><td data-label="' + L('수량', 'Qty') + '" class="num">1</td><td data-label="' + L('금액', 'Amount') + '" class="num">' + Q.usd(o.amount) + '</td></tr>' +
      '<tr class="totals"><td colspan="3" class="lbl">' + L('결제 수단', 'Method') + '</td><td class="num" data-label="' + L('결제 수단', 'Method') + '">' + esc(o.method || '카드 •••• 4242') + '</td></tr><tr class="totals"><td colspan="3" class="lbl">' + L('승인 시각', 'Approved at') + '</td><td class="num" data-label="' + L('승인 시각', 'Approved at') + '">' + esc(o.at) + '</td></tr><tr class="totals"><td colspan="3" class="lbl">' + L('합계', 'Total') + '</td><td class="num fw-600" data-label="' + L('합계', 'Total') + '">' + Q.usd(o.amount) + '</td></tr></tbody></table></div></div></div>';
    shell('payment', { pre: yearLabel(r.year) + ' · ' + L('영수증', 'Receipt'), title: L('결제 완료', 'Payment complete'), actions: '<button type="button" class="btn" onclick="window.print()">' + I('printer') + L('인쇄', 'Print') + '</button><a class="btn btn-primary" href="#/return">' + I('file') + L('신고서 보기', 'View tax return') + '</a>', body: body });
  }

  /* ---------- 신고서 ---------- */
  function vReturn() {
    var r = ret(), c = Q.calc(r.answers, r.year), ok = r.status === 'approved';
    var forms = [['Form 1040', L('미국 개인 소득세 신고서', 'U.S. Individual Income Tax Return'), 32], ['Schedule B', L('이자·배당', 'Interest and Ordinary Dividends'), 8]].concat(c.option === '1116' ? [['Form 1116', L('외국납부세액공제', 'Foreign Tax Credit'), 41], ['Schedule 3', L('추가 세액공제', 'Additional Credits'), 6], ['Schedule 8812', L('자녀세액공제', 'Credits for Qualifying Children'), 18]] : [['Form 2555', L('해외근로소득 제외', 'Foreign Earned Income'), 47]]).concat(c.fbar ? [['FinCEN 114', L('FBAR 안내(별도 전자 제출)', 'FBAR notice (filed separately)'), 1]] : []);
    var rows = forms.map(function (f, i) { return '<tr><td data-label="#">' + (i + 1) + '</td><td data-label="' + L('양식', 'Form') + '"><div class="fw-600" style="color:var(--heading)">' + f[0] + '</div><div class="cell-sub">' + f[1] + '</div></td><td data-label="' + L('줄 수', 'Lines') + '" class="num">' + f[2] + '</td><td data-label="' + L('상태', 'Status') + '">' + (ok ? '<span class="badge badge-success">' + L('검수 완료', 'Reviewed') + '</span>' : '<span class="badge badge-secondary">' + L('생성됨', 'Generated') + '</span>') + '</td></tr>'; }).join('');
    var reason = ok ? '' : '<div class="alert ' + (r.status === 'recheck' ? 'alert-danger' : 'alert-info') + ' mb-3" id="dl-reason">' + I(r.status === 'recheck' ? 'refresh' : 'lock') + '<div><div class="alert-title">' + L('PDF는 EA 승인 후 받을 수 있어요', 'PDF is available after EA approval') + '</div>' + (r.status === 'recheck' ? L('승인 뒤 답변이 바뀌어 재검수가 필요해요. 재승인되면 다시 받을 수 있어요.', 'Answers changed after approval; re-review is needed.') : r.status === 'draft' || r.status === 'unpaid' ? L('인터뷰 제출 → 결제 → EA 검수 승인 순서로 진행돼요.', 'Submit → pay → EA approval.') : L('지금 담당 EA가 검수하고 있어요. 승인되면 알림을 보내 드려요.', 'Your EA is reviewing now. We will notify you.')) + '</div></div>';
    var body = reason + '<div class="card doc-card" data-testid="return-card"><div class="card-body">' +
      '<div class="doc-addr"><div><h4>' + L('납세자', 'Taxpayer') + '</h4>' + esc(r.customer) + ' (Kim Hana)<br>SSN ***-**-1234<br>' + L('서울특별시 (샘플 주소)', 'Seoul, Korea (sample address)') + '<br>' + esc(r.email) + '</div><div class="r"><h4>' + L('검토자', 'Reviewer') + '</h4>' + L('박지훈 EA', 'Jihoon Park, EA') + '<br>' + L('미국 연방세무사', 'Enrolled Agent') + '<br>' + (ok ? L('승인일 ', 'Approved ') + esc(r.approvedAt || '') : L('승인 전', 'Not approved yet')) + '<br>' + esc(r.id) + '</div></div>' +
      '<h2 class="doc-title">' + r.year + ' Form 1040 — ' + L('고객용 요약', 'Customer summary') + '</h2>' +
      '<div class="table-wrap"><table class="table stack"><thead><tr><th style="width:40px">#</th><th>' + L('양식', 'Form') + '</th><th class="num">' + L('줄 수', 'Lines') + '</th><th>' + L('상태', 'Status') + '</th></tr></thead><tbody>' + rows +
      [[L('총소득', 'Total income'), Q.usd(c.total)], [L('과세소득', 'Taxable income'), Q.usd(c.taxable)], [L('세액', 'Tax'), Q.usd(c.tax)], [L('세액공제', 'Credits'), Q.usd(-(c.option === '1116' ? c.ftc + c.actc : 0))], [c.result >= 0 ? L('예상 환급', 'Estimated refund') : L('예상 납부', 'Estimated tax due'), '<strong style="font-size:16px">' + Q.usd0(Math.abs(c.result)) + '</strong>']].map(function (t) { return '<tr class="totals"><td colspan="3" class="lbl">' + t[0] + '</td><td class="num" data-label="' + t[0] + '">' + t[1] + '</td></tr>'; }).join('') +
      '</tbody></table></div><p class="text-secondary mt-4 mb-0">' + L('IRS 공식 양식은 영어로 제공됩니다. 전자신고(e-file)는 본 사업에서 방식이 정해지며, 현재는 서명용 PDF로 제공합니다.', 'Official IRS forms are in English. E-file will be set in the main project; for now we provide a PDF to sign.') + '</p></div></div>';
    shell('return', { pre: yearLabel(r.year) + ' · ' + esc(r.id), title: L('신고서', 'Tax return'),
      actions: '<span data-testid="return-status" class="badge status-badge ' + Q.STATUS[r.status].cls + '">' + I(Q.STATUS[r.status].icon) + statusText(r.status) + '</span><button type="button" class="btn" id="print">' + I('printer') + L('인쇄', 'Print') + '</button><button type="button" class="btn btn-primary" data-testid="pdf-download" id="pdf"' + (ok ? '' : ' disabled aria-disabled="true" aria-describedby="dl-reason" title="' + L('EA 승인 후 받을 수 있어요', 'Available after EA approval') + '"') + '>' + I('download') + L('PDF 내려받기', 'Download PDF') + '</button>', body: body });
    Q.$('#print').addEventListener('click', function () { window.print(); });
    Q.$('#pdf').addEventListener('click', function () {
      if (!ok) return;
      var lines = ['#Taxpayer: KIM HANA  (SSN ***-**-1234)', 'Return ID: ' + r.id + '    Tax year: ' + r.year + '    Filing status: ' + r.answers.family.filing, 'Reviewed and approved by: Jihoon Park, EA  on ' + (r.approvedAt || ''), '---', '#Forms included'].concat(forms.map(function (f) { return '  ' + f[0] + '  (' + f[2] + ' lines)'; })).concat(['---', '#Summary (sample values - rule engine 2026.1)', '  Total income ............ ' + Q.usd(c.total), '  Taxable income .......... ' + Q.usd(c.taxable), '  Tax ..................... ' + Q.usd(c.tax), '  Option .................. Form ' + c.option, '  ' + (c.result >= 0 ? 'Estimated refund ........ ' : 'Estimated tax due ....... ') + Q.usd(Math.abs(c.result)), '---', 'Exchange rate: ' + Q.num(c.fx, 2) + ' KRW/USD (' + Q.RULES.fxSrcEn + ', ' + Q.RULES.fxDate + ')', 'FBAR (FinCEN 114): ' + (c.fbar ? 'required' : 'not required') + '    Form 8938: ' + (c.f8938 ? 'required' : 'not required'), '---', 'quillmere demo prototype - sample data. Not for filing.']);
      Q.download(Q.makePdf(lines, r.year + ' Form 1040 - Customer summary'), 'quillmere_' + r.year + '_Form1040_' + r.id + '.pdf');
      Q.audit(r.customer, '고객', '신고서 PDF 내려받기', r.id); save();
      Q.toast(L('PDF를 내려받았어요.', 'PDF downloaded.'));
    });
  }

  /* ---------- 계정 설정 ---------- */
  function vSettings(sub) {
    sub = sub || 'account'; var d = db(), u = d.session.customer, pf = profile(d);
    var menu = [['account', ['내 계정', 'My account']], ['security', ['보안과 MFA', 'Security & MFA']], ['notifications', ['알림', 'Notifications']], ['language', ['언어', 'Language']]];
    var link = function (m) { return '<a class="settings-link' + (m[0] === sub ? ' active' : '') + '" href="#/settings/' + m[0] + '"' + (m[0] === sub ? ' aria-current="page"' : '') + '>' + N(m[1]) + '</a>'; };
    var content = '';
    if (sub === 'account') content = '<h2 class="h2">' + L('내 계정', 'My account') + '</h2><div class="settings-section"><h3>' + L('프로필', 'Profile') + '</h3><div class="d-flex align-center gap-3 mt-3"><span class="avatar avatar-lg">' + esc(u.name.slice(0, 1)) + '</span><button type="button" class="btn" id="edit-name">' + L('이름 변경', 'Change name') + '</button></div></div>' +
      '<div class="settings-section"><h3>' + L('납세자 정보', 'Taxpayer details') + '</h3><div class="form-row-3 mt-3"><div class="mb-field"><label class="form-label" for="s-name">' + L('이름', 'Name') + '</label><input class="form-control" id="s-name" value="' + esc(u.name) + '" readonly></div><div class="mb-field"><label class="form-label" for="s-birth">' + L('생년월일', 'Date of birth') + '</label><input class="form-control" id="s-birth" value="' + esc(pf.birth) + '" inputmode="numeric" placeholder="YYYY-MM-DD" aria-describedby="birth-h"><div class="form-hint" id="birth-h">' + L('YYYY-MM-DD 형식', 'Format YYYY-MM-DD') + '</div></div><div class="mb-field"><label class="form-label" for="s-ssn">SSN</label><input class="form-control" id="s-ssn" value="***-**-1234" readonly aria-describedby="ssn-h"><div class="form-hint" id="ssn-h">' + L('마스킹 표시 · 전체 번호는 담당 EA만 일시 열람', 'Masked · only your EA can reveal it briefly') + '</div></div></div><button type="button" class="btn" id="save-birth">' + L('저장', 'Save') + '</button></div>' +
      '<div class="settings-section"><h3>' + L('이메일', 'Email') + '</h3><p class="text-secondary">' + L('신고 상태 알림을 받는 주소예요. 알림에는 금액·SSN 같은 세무 정보가 들어가지 않아요.', 'Status alerts go here. They never include amounts or SSN.') + '</p><div class="d-flex gap-2 flex-wrap"><input class="form-control" style="max-width:260px" aria-label="' + L('이메일', 'Email') + '" value="' + esc(u.email) + '" readonly id="s-email"><button type="button" class="btn" id="chg-email">' + L('변경', 'Change') + '</button></div></div>' +
      '<div class="settings-section"><h3>' + L('비밀번호', 'Password') + '</h3><p class="text-secondary">' + L('마지막 변경 ', 'Last changed ') + esc(pf.pwAt) + '</p><button type="button" class="btn" id="chg-pw">' + L('새 비밀번호', 'Set new password') + '</button></div>';
    if (sub === 'security') content = '<h2 class="h2">' + L('보안과 MFA', 'Security & MFA') + '</h2><div class="settings-section"><h3>' + L('2단계 인증(MFA)', 'Two-factor authentication') + ' ' + (d.mfa.customer ? '<span class="badge badge-success">' + I('shield') + L('MFA 사용 중', 'MFA on') + '</span>' : '<span class="badge badge-secondary">' + L('사용 안 함', 'Off') + '</span>') + '</h3><p class="text-secondary">' + L('로그인할 때 이메일로 받은 6자리 코드를 한 번 더 입력해요.', 'Enter a 6-digit code from your email when you log in.') + '</p><label class="switch" style="max-width:420px"><input type="checkbox" id="mfa-toggle"' + (d.mfa.customer ? ' checked' : '') + ' aria-describedby="mfa-state"><span>' + L('로그인 때 MFA 코드 요구', 'Require MFA code at login') + '</span><span class="state" id="mfa-state">' + (d.mfa.customer ? L('켬', 'On') : L('끔', 'Off')) + '</span><span class="track"></span></label></div>' +
      '<div class="settings-section"><h3>' + L('로그인 기기', 'Signed-in devices') + '</h3><ul class="summary-list"><li><span class="k">' + L('이 기기', 'This device') + '</span><span class="v">Chrome · macOS · ' + L('서울', 'Seoul') + '</span><span class="badge badge-success">' + L('현재', 'Current') + '</span></li><li><span class="k">' + L('휴대폰', 'Phone') + '</span><span class="v">Safari · iOS · 2026-12-06</span>' + (pf.phoneOut ? '<span class="badge badge-secondary" data-testid="device-phone-state">' + L('로그아웃됨', 'Signed out') + ' · ' + esc(pf.phoneOut) + '</span>' : '<button type="button" class="btn btn-sm" id="end-dev">' + L('로그아웃', 'Sign out') + '</button>') + '</li></ul></div>';
    if (sub === 'notifications') { var nt = [['status', ['신고 상태가 바뀔 때', 'When return status changes']], ['request', ['EA 보완 요청', 'EA change requests']], ['payment', ['결제·영수증', 'Payments & receipts']], ['marketing', ['서비스 소식', 'Product news']]];
      content = '<h2 class="h2">' + L('알림', 'Notifications') + '</h2><div class="settings-section"><h3>' + L('이메일 알림 (한국어·영어)', 'Email alerts (Korean & English)') + '</h3><p class="text-secondary">' + L('알림 메일에는 금액·SSN 같은 민감한 세무 정보를 넣지 않아요.', 'Emails never contain sensitive tax data such as amounts or SSN.') + '</p>' + nt.map(function (n) { return '<label class="switch" style="max-width:420px;border-bottom:1px solid var(--border)"><input type="checkbox" data-notify="' + n[0] + '"' + (d.notify[n[0]] ? ' checked' : '') + '><span>' + N(n[1]) + '</span><span class="state">' + (d.notify[n[0]] ? L('켬', 'On') : L('끔', 'Off')) + '</span><span class="track"></span></label>'; }).join('') + '<div class="btn-list mt-3"><button type="button" class="btn" id="mail-preview">' + I('mail') + L('이메일 미리보기', 'Preview email') + '</button><button type="button" class="btn btn-primary" id="save-notify">' + L('저장', 'Save') + '</button></div></div>'; }
    if (sub === 'language') content = '<h2 class="h2">' + L('언어', 'Language') + '</h2><div class="settings-section"><h3>' + L('화면 언어', 'Display language') + '</h3><p class="text-secondary">' + L('메뉴·질문·오류 문구가 바뀌고 입력한 값은 그대로 남아요. IRS 양식명과 PDF는 영어로 유지돼요.', 'Menus, questions and errors change; your inputs stay. IRS form names and PDFs stay in English.') + '</p><div class="choice-group"><label class="choice radio choice-card"><input type="radio" name="lang" value="ko"' + (lang() === 'ko' ? ' checked' : '') + '><span class="box"></span><span class="choice-label">한국어</span></label><label class="choice radio choice-card"><input type="radio" name="lang" value="en"' + (lang() === 'en' ? ' checked' : '') + '><span class="box"></span><span class="choice-label">English</span></label></div></div>';
    if (sub === 'billing') { var os = d.orders.filter(function (o) { return o.customer === '김하나'; });
      content = '<h2 class="h2">' + L('결제와 영수증', 'Billing & receipts') + '</h2><div class="settings-section"><div class="table-wrap" style="margin:0 -20px"><table class="table stack"><thead><tr><th>' + L('주문', 'Order') + '</th><th>' + L('신고', 'Return') + '</th><th class="num">' + L('금액', 'Amount') + '</th><th>' + L('상태', 'Status') + '</th><th></th></tr></thead><tbody>' + os.map(function (o) { return '<tr><td data-label="' + L('주문', 'Order') + '" class="tnum">' + esc(o.id) + '<div class="cell-sub">' + esc(o.at) + '</div></td><td data-label="' + L('신고', 'Return') + '" class="tnum">' + esc(o.rid) + '</td><td data-label="' + L('금액', 'Amount') + '" class="num">' + Q.usd0(o.amount) + '</td><td data-label="' + L('상태', 'Status') + '">' + pgBadge(o.pg) + '</td><td class="act">' + (o.pg === '결제 완료' ? '<button type="button" class="btn btn-sm btn-ghost" data-receipt="' + o.id + '">' + L('영수증 보기', 'Receipt') + '</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></div>'; }
    var body = '<div class="card" data-testid="settings-card"><div class="settings-layout"><nav class="settings-menu" data-testid="settings-menu" aria-label="' + L('설정 메뉴', 'Settings menu') + '"><div class="subheader">' + L('계정', 'Account') + '</div>' + menu.map(link).join('') + '<div class="subheader mt-3">' + L('결제', 'Billing') + '</div>' + link(['billing', ['결제와 영수증', 'Billing & receipts']]) + '</nav><div class="settings-content">' + content + '</div></div></div>';
    shell('settings', { pre: L('계정', 'Account') + ' · ' + L('김하나 고객', 'Customer'), title: L('계정 설정', 'Account settings'), body: body });
    bindSettings(sub);
  }
  function profile(d) { if (!d.profile) d.profile = { birth: '1988-04-17', pwAt: '2026-09-02', phoneOut: '' }; return d.profile; }
  function pgBadge(s) { var m = { '결제 완료': ['badge-success', '결제 완료', 'Paid'], '실패': ['badge-danger', '실패', 'Failed'], '취소': ['badge-secondary', '취소', 'Cancelled'], '환불됨': ['badge-warning', '환불됨', 'Refunded'] }[s] || ['badge-secondary', s, s]; return '<span class="badge ' + m[0] + '">' + L(m[1], m[2]) + '</span>'; }
  function bindSettings(sub) {
    var d = db(), on = function (id, fn) { var el = Q.$(id); if (el) el.addEventListener('click', fn); };
    on('#edit-name', function () { Q.modal({ title: L('이름 변경', 'Change name'), body: '<div class="mb-field"><label class="form-label" for="nn">' + L('표시 이름', 'Display name') + '</label><input class="form-control" id="nn" value="' + esc(d.session.customer.name) + '"></div><p class="text-secondary small mb-0">' + L('신고서의 법적 이름은 EA 확인 후 바뀌어요.', 'Legal name on the return changes after EA check.') + '</p>', footer: '<button type="button" class="btn" data-close>' + L('취소', 'Cancel') + '</button><button type="button" class="btn btn-primary" id="nn-ok">' + L('저장', 'Save') + '</button>', onOpen: function (m) { m.querySelector('#nn-ok').addEventListener('click', function () { var v = m.querySelector('#nn').value.trim(); if (!v) return; d.session.customer.name = v; save(); Q.closeModal(); vSettings(sub); Q.toast(L('이름을 바꿨어요.', 'Name updated.')); }); } }); });
    on('#save-birth', function () { var el = Q.$('#s-birth'), v = el.value.trim(), h = Q.$('#birth-h'), dt = new Date(v + 'T00:00:00Z');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(dt) || dt.toISOString().slice(0, 10) !== v || v > Q.now().slice(0, 10)) { h.className = 'form-hint invalid'; h.textContent = L('YYYY-MM-DD 형식의 지난 날짜를 입력해 주세요.', 'Enter a past date as YYYY-MM-DD.'); el.setAttribute('aria-invalid', 'true'); el.focus(); return; }
      profile(d).birth = v; Q.audit(d.session.customer.name, '고객', '생년월일 변경', '계정'); save(); vSettings(sub); Q.toast(L('생년월일을 저장했어요.', 'Date of birth saved.')); });
    on('#chg-email', function () { Q.modal({ title: L('이메일 변경', 'Change email'), body: '<div class="mb-field"><label class="form-label" for="ne">' + L('새 이메일', 'New email') + '</label><input class="form-control" id="ne" type="email" value="hana.kim+new@example.com"></div><div class="mb-field"><label class="form-label" for="nc">' + L('인증 코드 (새 주소로 보냄, 샘플)', 'Verification code (sample)') + '</label><input class="form-control" id="nc" inputmode="numeric" value="482913"></div>', footer: '<button type="button" class="btn" data-close>' + L('취소', 'Cancel') + '</button><button type="button" class="btn btn-primary" id="ne-ok">' + L('인증하고 바꾸기', 'Verify & change') + '</button>', onOpen: function (m) { m.querySelector('#ne-ok').addEventListener('click', function () { var v = m.querySelector('#ne').value.trim(); if (!/@/.test(v)) return; d.session.customer.email = v; save(); Q.closeModal(); vSettings(sub); Q.toast(L('이메일을 인증하고 바꿨어요.', 'Email verified and changed.')); }); } }); });
    on('#chg-pw', function () { Q.modal({ title: L('새 비밀번호', 'New password'), body: '<div class="mb-field"><label class="form-label" for="p1">' + L('새 비밀번호', 'New password') + '</label><input class="form-control" id="p1" type="password" value="sample-pass-2026"></div><div class="mb-field"><label class="form-label" for="p2">' + L('한 번 더', 'Confirm') + '</label><input class="form-control" id="p2" type="password" value="sample-pass-2026"><div class="form-hint" id="p-err"></div></div>', footer: '<button type="button" class="btn" data-close>' + L('취소', 'Cancel') + '</button><button type="button" class="btn btn-primary" id="p-ok">' + L('바꾸기', 'Change') + '</button>', onOpen: function (m) { m.querySelector('#p-ok').addEventListener('click', function () { if (m.querySelector('#p1').value !== m.querySelector('#p2').value || m.querySelector('#p1').value.length < 8) { var e = m.querySelector('#p-err'); e.className = 'form-hint invalid'; e.textContent = L('8자 이상, 두 칸이 같아야 해요.', '8+ characters and both must match.'); return; } profile(d).pwAt = Q.now().slice(0, 10); Q.audit(d.session.customer.name, '고객', '비밀번호 변경', '계정'); save(); Q.closeModal(); vSettings(sub); Q.toast(L('비밀번호를 바꿨어요.', 'Password changed.')); }); } }); });
    var mt = Q.$('#mfa-toggle'); if (mt) mt.addEventListener('change', function () {
      if (!mt.checked) { d.mfa.customer = false; save(); vSettings(sub); Q.toast(L('MFA를 껐어요.', 'MFA turned off.'), 'warning'); return; }
      mt.checked = false;
      Q.modal({ title: L('MFA 켜기', 'Turn on MFA'), body: '<p>' + L('hana.kim@example.com으로 보낸 6자리 코드를 입력하세요(샘플).', 'Enter the 6-digit code sent to your email (sample).') + '</p>' + codeBoxes('147258'), footer: '<button type="button" class="btn" data-close>' + L('취소', 'Cancel') + '</button><button type="button" class="btn btn-primary" id="mfa-ok">' + L('확인', 'Verify') + '</button>', onOpen: function (m) { bindCode(m); m.querySelector('#mfa-ok').addEventListener('click', function () { d.mfa.customer = true; Q.audit('김하나', '고객', 'MFA 켬', '계정'); save(); Q.closeModal(); vSettings(sub); Q.toast(L('MFA를 켰어요. 다음 로그인부터 코드를 물어봐요.', 'MFA is on. You will be asked for a code next login.')); }); } });
    });
    on('#end-dev', function () { profile(d).phoneOut = Q.now(); Q.audit(d.session.customer.name, '고객', '기기 로그아웃', '휴대폰 Safari · iOS'); save(); vSettings(sub); Q.toast(L('휴대폰 기기를 로그아웃했어요.', 'Signed out the phone.')); });
    Q.$$('[data-notify]').forEach(function (el) { el.addEventListener('change', function () { d.notify[el.getAttribute('data-notify')] = el.checked; el.parentNode.querySelector('.state').textContent = el.checked ? L('켬', 'On') : L('끔', 'Off'); }); });
    on('#save-notify', function () { save(); Q.toast(L('알림 설정을 저장했어요.', 'Notification settings saved.')); });
    on('#mail-preview', function () { Q.modal({ title: L('이메일 미리보기', 'Email preview'), body: '<div style="border:1px solid var(--border);border-radius:8px;padding:20px"><div class="text-secondary small">' + L('보낸 사람', 'From') + ': quillmere &lt;no-reply@quillmere.example&gt;<br>' + L('제목', 'Subject') + ': ' + L('[퀼미어] 신고서 상태가 바뀌었습니다', '[quillmere] Your return status changed') + '</div><hr style="border:0;border-top:1px solid var(--border)"><p>' + L('안녕하세요, 김하나님.', 'Hello, Hana.') + '</p><p>' + L('신고서 상태가 바뀌었습니다. 자세한 내용은 포털에 로그인해서 확인하세요.', 'Your return status has changed. Log in to the portal for details.') + '</p><p class="mb-0 text-secondary small">' + L('이 메일에는 금액·SSN 등 세무 정보를 넣지 않습니다.', 'This email never includes amounts, SSN or other tax data.') + '</p></div>', footer: '<button type="button" class="btn" data-close>' + L('닫기', 'Close') + '</button>' }); });
    Q.$$('input[name=lang]').forEach(function (el) { el.addEventListener('change', function () { setLang(el.value); }); });
    Q.$$('[data-receipt]').forEach(function (b) { b.addEventListener('click', function () { var o = d.orders.filter(function (x) { return x.id === b.getAttribute('data-receipt'); })[0]; Q.modal({ title: L('영수증 ', 'Receipt ') + esc(o.id), body: '<dl class="kv"><dt>' + L('신고', 'Return') + '</dt><dd>' + esc(o.rid) + '</dd><dt>' + L('요금제', 'Plan') + '</dt><dd>' + esc(o.plan) + '</dd><dt>' + L('금액', 'Amount') + '</dt><dd>' + Q.usd(o.amount) + '</dd><dt>' + L('승인 시각', 'Approved at') + '</dt><dd>' + esc(o.at) + '</dd><dt>' + L('대사', 'Reconciliation') + '</dt><dd>' + esc(o.recon) + '</dd></dl>', footer: '<button type="button" class="btn" onclick="window.print()">' + I('printer') + L('인쇄', 'Print') + '</button><button type="button" class="btn btn-primary" data-close>' + L('닫기', 'Close') + '</button>' }); }); });
  }

  /* ---------- 자주 묻는 질문 ---------- */
  function vHelp() {
    var qa = [
      [L('누가 신고서를 검토하나요?', 'Who reviews my return?'), L('미국 연방세무사(EA)가 입력값·증빙·계산 근거·AI 검수 플래그를 보고 승인합니다. AI는 숫자를 바꾸지 않고 자동 승인도 하지 않아요.', 'An Enrolled Agent reviews inputs, documents, the calculation basis and AI flags. AI never changes numbers or auto-approves.')],
      [L('Form 1116과 2555 중 무엇을 쓰나요?', 'Form 1116 or 2555?'), L('계산 결과 화면에서 두 방법을 나란히 비교하고 고를 수 있어요. 추천안과 차이 금액도 보여 드려요.', 'Compare both side by side on the Calculation page; we show a recommendation and the difference.')],
      [L('FBAR는 따로 내야 하나요?', 'Do I file FBAR separately?'), L('해외계좌 연중 최고 잔액 합계가 $10,000을 넘으면 FinCEN 114 대상이에요. 판정과 기준값을 계산 결과에서 확인할 수 있어요.', 'If your total max balance exceeds $10,000, FinCEN 114 applies. See the verdict on the Calculation page.')],
      [L('PDF는 언제 받을 수 있나요?', 'When can I get the PDF?'), L('EA가 승인한 뒤에만 신고서 화면에서 내려받을 수 있어요. 승인 뒤 답변을 바꾸면 재검수가 필요해요.', 'Only after EA approval, on the Tax return page. Changing answers after approval requires re-review.')],
      [L('자영업 소득이 있으면요?', 'What about self-employment income?'), L('Schedule C/SE가 필요한 사례는 온라인 범위 밖이라 전문가 문의로 안내해 드려요.', 'Cases needing Schedule C/SE are outside our online scope; we route you to an expert.')],
      [L('내 서류는 안전한가요?', 'Are my documents safe?'), L('올린 파일은 악성 파일 검사 후 암호화 저장되고, 본인과 담당 EA만 볼 수 있어요.', 'Uploads are malware-scanned, stored encrypted, and visible only to you and your EA.')]
    ];
    var body = '<div class="row row-deck"><div class="col-lg-8"><div class="card"><div class="card-header"><h3 class="card-title">' + L('자주 묻는 질문', 'Frequently asked questions') + '</h3></div>' + qa.map(function (q, i) { return '<div class="faq-item"><button type="button" class="faq-q" aria-expanded="' + (i === 0) + '" aria-controls="faq-' + i + '">' + q[0] + I('chevron') + '</button><div class="faq-a" id="faq-' + i + '"' + (i === 0 ? '' : ' hidden') + '>' + q[1] + '</div></div>'; }).join('') + '</div></div>' +
      '<div class="col-lg-4"><div class="card"><div class="card-body"><div class="icon-tile bg-primary mb-3">' + I('headset') + '</div><h3 class="h3 mb-2">' + L('답을 못 찾으셨나요?', 'Still need help?') + '</h3><p class="text-secondary">' + L('EA 전문가가 영업일 1일 안에 답해 드려요.', 'An EA replies within one business day.') + '</p><button type="button" class="btn btn-primary" data-expert>' + L('전문가 문의', 'Ask an expert') + '</button></div></div></div></div>';
    shell('', { pre: L('도움말', 'Help'), title: L('자주 묻는 질문', 'FAQ'), body: body });
    Q.$$('.faq-q').forEach(function (b) { b.addEventListener('click', function () { var open = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', open); document.getElementById(b.getAttribute('aria-controls')).hidden = !open; }); });
  }

  /* ---------- 인증 ---------- */
  function codeBoxes(val) { val = val || ''; var h = '<div class="code-boxes">'; for (var i = 0; i < 6; i++) { if (i === 3) h += '<span class="sep" aria-hidden="true">·</span>'; h += '<input inputmode="numeric" maxlength="1" aria-label="' + L('코드 ', 'Code digit ') + (i + 1) + '" value="' + (val.charAt(i) || '') + '" data-code>'; } return h + '</div>'; }
  function bindCode(root) { var ins = Q.$$('[data-code]', root); ins.forEach(function (el, i) { el.addEventListener('input', function () { el.value = el.value.replace(/\D/g, '').slice(-1); if (el.value && ins[i + 1]) ins[i + 1].focus(); }); el.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !el.value && ins[i - 1]) ins[i - 1].focus(); }); }); }
  function authCard(inner, foot) { bare('<a class="brand auth-brand" href="#/login">' + Q.logo() + '</a><div class="card auth-card" data-testid="auth-card"><div class="card-body">' + inner + '</div></div>' + (foot ? '<div class="auth-foot">' + foot + '</div>' : '')); }
  function nextRoute() { var n = sessionStorage.getItem('w160015.next'); sessionStorage.removeItem('w160015.next'); return n && !/^#\/(login|signup|forgot|mfa)/.test(n) ? n : '#/dashboard'; }
  function vLogin() {
    var d = db(); if (d.session.customer) { d.session.customer = null; save(); }
    authCard('<h1 class="auth-title" data-testid="auth-title">' + L('계정에 로그인', 'Log in to your account') + '</h1><form id="login-form" novalidate><div class="mb-field"><label class="form-label" for="l-email">' + L('이메일', 'Email address') + '</label><input class="form-control" type="email" id="l-email" autocomplete="username" value="hana.kim@example.com"></div>' +
      '<div class="mb-field"><div class="label-row"><label class="form-label" for="l-pw">' + L('비밀번호', 'Password') + '</label><a class="link-44 text-secondary" href="#/forgot" style="justify-content:flex-end">' + L('비밀번호를 잊었어요', 'I forgot password') + '</a></div><div class="pw-wrap"><input class="form-control" type="password" id="l-pw" autocomplete="current-password" value="sample-pass" aria-describedby="l-err"><button type="button" class="icon-btn" id="pw-eye" aria-label="' + L('비밀번호 보기', 'Show password') + '">' + I('eye') + '</button></div><div class="form-hint" id="l-err"></div></div>' +
      '<label class="choice"><input type="checkbox" checked><span class="box">' + I('check') + '</span><span class="choice-label">' + L('이 기기 기억하기', 'Remember me on this device') + '</span></label>' +
      '<button type="submit" class="btn btn-primary btn-block mt-3" data-testid="login-submit">' + L('로그인', 'Sign in') + '</button></form>',
      L('계정이 없나요?', 'Don\'t have an account yet?') + ' <a class="link-44" style="display:inline-flex" href="#/signup">' + L('회원가입', 'Sign up') + '</a> · <button type="button" class="btn btn-text btn-sm" data-testid="lang-toggle">' + L('EN', '한국어') + '</button>');
    Q.$('#pw-eye').addEventListener('click', function () { var p = Q.$('#l-pw'); p.type = p.type === 'password' ? 'text' : 'password'; });
    Q.$('#login-form').addEventListener('submit', function (e) {
      e.preventDefault(); var em = Q.$('#l-email').value.trim(), pw = Q.$('#l-pw').value;
      if (!/@/.test(em) || !pw) { var er = Q.$('#l-err'); er.className = 'form-hint invalid'; er.innerHTML = I('alertCircle') + '<span>' + (!pw ? L('비밀번호를 입력해 주세요.', 'Please enter your password.') : L('이메일 형식을 확인해 주세요.', 'Please check the email format.')) + '</span>'; (pw ? Q.$('#l-email') : Q.$('#l-pw')).focus(); return; }
      if (db().mfa.customer) { sessionStorage.setItem('w160015.pending', em); go('#/mfa'); return; }
      finishLogin(em);
    });
  }
  function finishLogin(em) { var d = db(); var u = d.users.filter(function (x) { return x.email === em; })[0]; d.session.customer = { name: u && u.role === '고객' ? u.name : '김하나', email: u && u.role === '고객' ? em : 'hana.kim@example.com' }; Q.audit(d.session.customer.name, '고객', '로그인', '고객 포털'); save(); Q.toast(L('로그인했어요.', 'Logged in.')); go(nextRoute()); }
  function vMfa() {
    authCard('<h1 class="auth-title" data-testid="auth-title">' + L('MFA 코드 입력', 'Enter your MFA code') + '</h1><p class="auth-sub">' + L('hana.kim@example.com으로 보낸 6자리 코드를 입력하세요.', 'Enter the 6-digit code sent to hana.kim@example.com.') + '</p>' + codeBoxes('147258') + '<label class="choice mb-3"><input type="checkbox"><span class="box">' + I('check') + '</span><span class="choice-label">' + L('이 기기에서 30일 동안 묻지 않기', 'Don\'t ask again on this device for 30 days') + '</span></label><div class="form-hint" id="m-err"></div><div class="d-flex gap-2"><button type="button" class="btn flex-1" id="m-cancel">' + L('취소', 'Cancel') + '</button><button type="button" class="btn btn-primary flex-1" id="m-ok">' + L('확인', 'Verify') + '</button></div>',
      L('코드가 오지 않았나요?', 'Didn\'t get it?') + ' <button type="button" class="btn btn-link" id="m-resend">' + L('코드 다시 받기', 'Resend code') + '</button>');
    bindCode(app);
    Q.$('#m-cancel').addEventListener('click', function () { go('#/login'); });
    Q.$('#m-resend').addEventListener('click', function () { Q.toast(L('새 코드를 보냈어요(샘플).', 'New code sent (sample).'), 'info'); });
    Q.$('#m-ok').addEventListener('click', function () { var code = Q.$$('[data-code]').map(function (i) { return i.value; }).join(''); if (code.length < 6) { var e = Q.$('#m-err'); e.className = 'form-hint invalid mb-3'; e.innerHTML = I('alertCircle') + '<span>' + L('6자리를 모두 입력해 주세요.', 'Enter all 6 digits.') + '</span>'; return; } finishLogin(sessionStorage.getItem('w160015.pending') || 'hana.kim@example.com'); });
  }
  function vSignup(stage) {
    if (stage === 'verify') {
      authCard('<div class="wizard-illust" style="margin:0 0 16px"><img src="assets/img/interview-welcome.webp" alt="" width="140" height="140" style="width:140px;height:140px"></div><h1 class="auth-title" data-testid="auth-title">' + L('이메일 인증', 'Verify your email') + '</h1><p class="auth-sub">' + esc(sessionStorage.getItem('w160015.signup') || '') + L('으로 보낸 6자리 코드를 입력하세요(샘플: 아무 6자리).', ' — enter the 6-digit code (sample: any 6 digits).') + '</p>' + codeBoxes('') + '<div class="form-hint" id="v-err"></div><button type="button" class="btn btn-primary btn-block" id="v-ok">' + L('인증하기', 'Verify') + '</button>', '<a class="link-44" style="display:inline-flex" href="#/login">' + L('로그인으로 돌아가기', 'Back to login') + '</a>');
      bindCode(app);
      Q.$('#v-ok').addEventListener('click', function () { var code = Q.$$('[data-code]').map(function (i) { return i.value; }).join(''); if (code.length < 6) { var e = Q.$('#v-err'); e.className = 'form-hint invalid mb-3'; e.innerHTML = I('alertCircle') + '<span>' + L('6자리를 모두 입력해 주세요.', 'Enter all 6 digits.') + '</span>'; return; } var em = sessionStorage.getItem('w160015.signup'); var u = db().users.filter(function (x) { return x.email === em; })[0]; if (u) u.verified = true; Q.audit(em, '고객', '이메일 인증 완료', '회원가입'); save(); go('#/signup/done'); });
      return;
    }
    if (stage === 'done') {
      authCard('<div class="empty" style="padding:8px 0 0"><span class="empty-icon" style="background:var(--success-lt);color:var(--success)">' + I('circleCheck') + '</span><h1 class="auth-title" data-testid="auth-title" style="margin-bottom:8px">' + L('이메일 인증 완료', 'Email verified') + '</h1><p class="text-secondary">' + L('가입이 끝났어요. 로그인해서 2026 신고를 시작하세요.', 'You are all set. Log in to start your 2026 return.') + '</p><a class="btn btn-primary btn-block" href="#/login">' + L('로그인하기', 'Log in') + '</a></div>');
      return;
    }
    authCard('<h1 class="auth-title" data-testid="auth-title">' + L('새 계정 만들기', 'Create new account') + '</h1><form id="su-form" novalidate><div class="mb-field"><label class="form-label" for="su-name">' + L('이름', 'Name') + '</label><input class="form-control" id="su-name" value="Lee Jiwoo"></div><div class="mb-field"><label class="form-label" for="su-email">' + L('이메일', 'Email address') + '</label><input class="form-control" type="email" id="su-email" value="jiwoo.lee@example.com"></div><div class="mb-field"><label class="form-label" for="su-pw">' + L('비밀번호', 'Password') + '</label><input class="form-control" type="password" id="su-pw" value="sample-pass-2026"><div class="form-hint" id="su-err">' + L('8자 이상', 'At least 8 characters') + '</div></div><div class="mb-field"><label class="form-label" for="su-lang">' + L('기본 언어', 'Language') + '</label><select class="form-select" id="su-lang"><option value="ko">한국어</option><option value="en">English</option></select></div>' +
      '<label class="choice"><input type="checkbox" id="su-agree" checked><span class="box">' + I('check') + '</span><span class="choice-label">' + L('이용약관·개인정보 처리방침에 동의', 'I agree to the terms and privacy policy') + '</span></label><button type="submit" class="btn btn-primary btn-block mt-3">' + L('가입하고 인증 코드 받기', 'Sign up & get code') + '</button></form>', L('이미 계정이 있나요?', 'Already have an account?') + ' <a class="link-44" style="display:inline-flex" href="#/login">' + L('로그인', 'Log in') + '</a>');
    Q.$('#su-form').addEventListener('submit', function (e) { e.preventDefault(); var em = Q.$('#su-email').value.trim(), pw = Q.$('#su-pw').value, er = Q.$('#su-err'); if (!/@/.test(em) || pw.length < 8 || !Q.$('#su-agree').checked) { er.className = 'form-hint invalid'; er.innerHTML = I('alertCircle') + '<span>' + L('이메일·8자 이상 비밀번호·동의를 확인해 주세요.', 'Check email, 8+ char password and consent.') + '</span>'; return; } db().users.push({ name: Q.$('#su-name').value.trim() || em, email: em, role: '고객', mfa: false, last: Q.now(), verified: false }); save(); sessionStorage.setItem('w160015.signup', em); Q.toast(L('인증 코드를 보냈어요(샘플).', 'Verification code sent (sample).'), 'info'); go('#/signup/verify'); });
  }
  function vForgot(sent) {
    if (sent) { authCard('<div class="empty" style="padding:8px 0 0"><span class="empty-icon" style="background:var(--info-lt);color:var(--info)">' + I('mail') + '</span><h1 class="auth-title" data-testid="auth-title" style="margin-bottom:8px">' + L('재설정 안내를 보냈어요', 'Reset link sent') + '</h1><p class="text-secondary">' + L('메일의 링크로 새 비밀번호를 정하세요(샘플 — 실제 발송 없음).', 'Use the link in the email to set a new password (sample — nothing is sent).') + '</p><a class="btn btn-primary btn-block" href="#/login">' + L('로그인으로 돌아가기', 'Back to login') + '</a></div>'); return; }
    authCard('<h1 class="auth-title" data-testid="auth-title">' + L('비밀번호 재설정', 'Forgot password') + '</h1><p class="auth-sub">' + L('가입한 이메일을 입력하면 재설정 링크를 보내 드려요.', 'Enter your email and we will send a reset link.') + '</p><form id="fg-form" novalidate><div class="mb-field"><label class="form-label" for="fg-email">' + L('이메일', 'Email address') + '</label><input class="form-control" type="email" id="fg-email" value="hana.kim@example.com"><div class="form-hint" id="fg-err"></div></div><button type="submit" class="btn btn-primary btn-block">' + I('mail') + L('재설정 링크 보내기', 'Send reset link') + '</button></form>', '<a class="link-44" style="display:inline-flex" href="#/login">' + L('로그인으로 돌아가기', 'Back to login') + '</a>');
    Q.$('#fg-form').addEventListener('submit', function (e) { e.preventDefault(); if (!/@/.test(Q.$('#fg-email').value)) { var er = Q.$('#fg-err'); er.className = 'form-hint invalid'; er.textContent = L('이메일 형식을 확인해 주세요.', 'Please check the email format.'); return; } go('#/forgot/sent'); });
  }

  /* ---------- 전문가 문의(오프캔버스) ---------- */
  function openExpert(kind) {
    var types = [['tax', L('세무 상담', 'Tax question')], ['unsupported', L('지원 범위 밖 사례', 'Out-of-scope case')], ['plan', L('요금제·결제', 'Plans & payment')], ['tech', L('이용 문제', 'Technical issue')]];
    Q.modal({ offcanvas: true, title: L('전문가 문의', 'Ask an expert'), closeLabel: L('닫기', 'Close'),
      body: '<p class="text-secondary">' + L('EA 전문가가 영업일 1일 안에 이메일로 답해 드려요. 민감한 정보(SSN 등)는 적지 마세요.', 'An EA replies by email within one business day. Please don\'t include SSN or other sensitive data.') + '</p><div class="mb-field"><label class="form-label" for="ex-type">' + L('문의 유형', 'Topic') + '</label><select class="form-select" id="ex-type">' + types.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === (kind === 'unsupported' ? 'unsupported' : 'tax') ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div>' +
        '<div class="mb-field"><label class="form-label" for="ex-body">' + L('내용', 'Message') + '<span class="req">*</span></label><textarea class="form-control" id="ex-body" style="min-height:140px">' + (kind === 'unsupported' ? L('한국에서 프리랜서 소득이 있습니다. Schedule C 신고를 도와주실 수 있나요?', 'I have freelance income in Korea. Can you help with Schedule C?') : '') + '</textarea><div class="form-hint" id="ex-err"></div></div><div class="mb-field"><label class="form-label" for="ex-mail">' + L('답변 받을 이메일', 'Reply-to email') + '</label><input class="form-control" id="ex-mail" type="email" value="' + esc((db().session.customer || {}).email || 'hana.kim@example.com') + '"></div>',
      footer: '<button type="button" class="btn" data-close>' + L('취소', 'Cancel') + '</button><button type="button" class="btn btn-primary" id="ex-send">' + I('send') + L('보내기', 'Send') + '</button>',
      onOpen: function (m) { m.querySelector('#ex-send').addEventListener('click', function () { var b = m.querySelector('#ex-body').value.trim(); if (!b) { var er = m.querySelector('#ex-err'); er.className = 'form-hint invalid'; er.innerHTML = I('alertCircle') + '<span>' + L('내용을 입력해 주세요.', 'Please write a message.') + '</span>'; m.querySelector('#ex-body').focus(); return; } db().inquiries.unshift({ at: Q.now(), type: m.querySelector('#ex-type').value, body: b }); save(); Q.closeModal(); Q.toast(L('문의를 보냈어요. 접수 번호 Q-' + (1040 + db().inquiries.length) + ' · 영업일 1일 안에 답변드려요.', 'Sent. Ticket Q-' + (1040 + db().inquiries.length) + ' · reply within one business day.')); }); } });
  }

  /* ---------- 공통 동작 ---------- */
  function setLang(l) {
    // 언어만 바꾸고 입력 중인 값(draft)은 그대로 둔다.
    db().lang = l; save(); document.documentElement.lang = l; render();
    Q.toast(l === 'en' ? 'Language changed to English. Your inputs are kept.' : '한국어로 바꿨어요. 입력한 값은 그대로예요.', 'info');
  }
  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-testid=lang-toggle]'))) { setLang(lang() === 'ko' ? 'en' : 'ko'); return; }
    if ((t = e.target.closest('[data-year]'))) { var y = Number(t.getAttribute('data-year')); if (db().year !== y) { db().year = y; draft = null; save(); Q.toast(L(y + ' 귀속연도로 바꿨어요.', 'Switched to tax year ' + y + '.'), 'info'); } render(); return; }
    if ((t = e.target.closest('[data-testid=logout]'))) { var n = db().session.customer ? db().session.customer.name : ''; db().session.customer = null; Q.audit(n, '고객', '로그아웃', '고객 포털'); save(); sessionStorage.setItem('w160015.next', /^#\/(login|signup|forgot|mfa)/.test(location.hash) ? '#/dashboard' : (location.hash || '#/dashboard')); Q.toast(L('로그아웃했어요. 다시 로그인하면 보던 화면으로 돌아가요.', 'Logged out. Log in again to return to where you were.'), 'info'); location.hash = '#/login'; return; }
    if ((t = e.target.closest('[data-expert]'))) { openExpert(t.getAttribute('data-expert')); return; }
    if ((t = e.target.closest('[data-note]'))) { var nn = db().notifications.filter(function (x) { return x.id === t.getAttribute('data-note'); })[0]; if (nn) { nn.read = true; save(); } render(); return; }
    if (e.target.closest('#read-all')) { db().notifications.forEach(function (x) { x.read = true; }); save(); render(); Q.toast(L('모두 읽음으로 표시했어요.', 'All marked as read.')); return; }
    if ((t = e.target.closest('#nav-toggle'))) { var nm = Q.$('#navmenu'); var open = !nm.classList.contains('open'); nm.classList.toggle('open', open); t.setAttribute('aria-expanded', open); return; }
  });
  document.addEventListener('change', function (e) { var t = e.target.closest('[data-todo]'); if (t) { var td = db().todos.filter(function (x) { return x.id === t.getAttribute('data-todo'); })[0]; td.done = t.checked; save(); var lab = t.parentNode.querySelector('.choice-label'); lab.classList.toggle('done', t.checked); } });

  /* ---------- 경로 ---------- */
  var PUBLIC = ['login', 'signup', 'forgot', 'mfa'];
  function render() {
    var d = db(); document.documentElement.lang = d.lang;
    var h = location.hash || '#/dashboard', parts = h.replace(/^#\/?/, '').split('/'), p = parts[0] || 'dashboard';
    if (PUBLIC.indexOf(p) < 0 && !d.session.customer) { sessionStorage.setItem('w160015.next', h); location.replace('#/login'); return; }
    switch (p) {
      case 'dashboard': vDashboard(); break;
      case 'interview': vInterview(parts[1]); break;
      case 'unsupported': vUnsupported(); break;
      case 'documents': vDocuments(); break;
      case 'calculation': vCalculation(); break;
      case 'payment': parts[1] === 'complete' ? vPaymentComplete() : vPayment(); break;
      case 'return': vReturn(); break;
      case 'settings': vSettings(parts[1]); break;
      case 'help': vHelp(); break;
      case 'login': vLogin(); break;
      case 'mfa': vMfa(); break;
      case 'signup': vSignup(parts[1]); break;
      case 'forgot': vForgot(parts[1] === 'sent'); break;
      default: location.replace('#/dashboard'); return;
    }
    var tt = Q.$('[data-testid=page-title]') || Q.$('[data-testid=auth-title]') || Q.$('[data-testid=empty-title]'); document.title = (tt ? tt.textContent + ' · ' : '') + (lang() === 'en' ? 'quillmere' : '퀼미어');
    if (Q._placeReset) Q._placeReset();
  }
  var lastPath = null;
  window.addEventListener('hashchange', function () { var cur = location.hash.split('/').slice(0, 2).join('/'); errors = {}; render(); if (cur !== lastPath) { window.scrollTo(0, 0); var t = Q.$('[data-testid=page-title]'); if (t && lastPath) t.focus({ preventScroll: true }); } lastPath = cur; });
  Q.installReset();
  render(); lastPath = location.hash.split('/').slice(0, 2).join('/');
})();
