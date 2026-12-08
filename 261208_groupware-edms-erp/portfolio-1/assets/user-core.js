/* 사용자 화면 ① — 홈, 전자결재(목록·상세·기안·승인·반려·대외 공문), 문서관리(트리·미리보기·버전·권한·반출·휴지통) */
(function (root) {
  'use strict';
  var App = root.App, Store = root.Store, P = Store.PEOPLE, ORG = Store.ORG;
  var esc = App.esc, won = App.won, ic = App.ic, av = App.av, cb = App.cb;
  var NOW = '12월 8일 ' + (function () { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); })();
  function S() { return Store.S; }
  function nowTime() { var d = new Date(); return '12월 8일 ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  App.nowTime = nowTime;

  // ── 작은 차트(SVG) ──
  function spark(vals, opt) {
    opt = opt || {}; var w = 300, h = opt.h || 72, max = Math.max.apply(null, vals), min = Math.min.apply(null, vals);
    var pts = vals.map(function (v, i) { return [(i / (vals.length - 1)) * w, h - 4 - ((v - min) / ((max - min) || 1)) * (h - 12)]; });
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" role="img" aria-label="' + esc(opt.label || '추이') + '">' +
      (opt.fill !== false ? '<path d="' + d + ' L' + w + ' ' + h + ' L0 ' + h + ' Z" fill="rgba(6,111,209,.08)"/>' : '') +
      '<path d="' + d + '" fill="none" stroke="#066fd1" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
  }
  App.spark = spark;
  function lineChart(series, labels, opt) {
    opt = opt || {}; var w = 600, h = 240, pl = 32, pb = 24, max = opt.max || 10;
    var grid = '', i;
    for (i = 0; i <= 4; i++) { var y = (h - pb) - (i / 4) * (h - pb - 8); grid += '<line x1="' + pl + '" x2="' + w + '" y1="' + y + '" y2="' + y + '" stroke="#e5e5e5" stroke-dasharray="3 3"/><text x="0" y="' + (y + 4) + '" font-size="11" fill="#737373">' + Math.round(max * i / 4) + '</text>'; }
    var lab = labels.map(function (l, k) { return '<text x="' + (pl + k * (w - pl - 10) / (labels.length - 1)) + '" y="' + (h - 4) + '" font-size="11" fill="#737373" text-anchor="middle">' + l + '</text>'; }).join('');
    var lines = series.map(function (s) {
      var d = s.vals.map(function (v, k) { return (k ? 'L' : 'M') + (pl + k * (w - pl - 10) / (s.vals.length - 1)).toFixed(1) + ' ' + ((h - pb) - (v / max) * (h - pb - 8)).toFixed(1); }).join(' ');
      return '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2.2"' + (s.dash ? ' stroke-dasharray="5 4"' : '') + '/>';
    }).join('');
    return '<svg class="chart-line" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(opt.label || '선 그래프') + '">' + grid + lab + lines + '</svg>';
  }
  App.lineChart = lineChart;
  function gauge(pct, label) {
    var r = 70, c = Math.PI * r * 1.5, off = c * (1 - pct / 100);
    return '<svg class="gauge" width="180" height="150" viewBox="0 0 180 150" role="img" aria-label="' + esc(label) + ' ' + pct + '%"><g transform="rotate(135 90 90)"><circle cx="90" cy="90" r="' + r + '" fill="none" stroke="#e5e5e5" stroke-width="10" stroke-dasharray="' + c + ' 999" stroke-linecap="round"/>' +
      '<circle cx="90" cy="90" r="' + r + '" fill="none" stroke="#066fd1" stroke-width="10" stroke-dasharray="' + c + ' 999" stroke-dashoffset="' + off + '" stroke-linecap="round"/></g>' +
      '<text x="90" y="78" text-anchor="middle" font-size="12" fill="#737373">' + esc(label) + '</text><text x="90" y="110" text-anchor="middle" font-size="30" font-weight="600" fill="#171717">' + pct + '%</text></svg>';
  }

  function trendTxt(t, up) { return '<span class="' + (up ? 'text-green' : 'text-red') + ' d-inline-flex align-items-center lh-1">' + t + ' ' + ic(up ? 'trending-up' : 'trending-down', 'ms-1') + '</span>'; }

  // ═════════ 홈 ═════════
  App.route(/^\/home$/, function () {
    var s = S(), edu = s.session.corp === '새빛에듀서비스';
    var waiting = s.approval.docs.filter(function (d) { return d.box === 'wait'; }).length;
    var progress = s.approval.docs.filter(function (d) { return d.box === 'progress'; }).length;
    var unreadMail = s.mail.items.filter(function (m) { return m.box === 'inbox' && m.unread; }).length;
    var todayEv = s.cal.events.filter(function (e) { return e.d === 8; }).length;
    var exportsWait = s.approval.docs.filter(function (d) { return d.box === 'wait' && d.cat === 'export'; }).length;
    var myBook = s.booking.rooms.reduce(function (a, r) { return a + r.mine.length; }, 0);
    var me = P.kim;
    var qp = S().admin.policy.quota.personal || 40;
    var w = edu ? { wait: 1, today: 1, mail: 2, drive: Math.round(1.8 / qp * 100) } : { wait: waiting, today: todayEv, mail: unreadMail, drive: Math.round(24.8 / qp * 100) };
    var actions = '<span class="d-none d-sm-inline"><a href="#/calendar" class="btn">' + ic('calendar-plus') + '일정 추가</a></span><button type="button" class="btn btn-primary" data-action="draft-new">' + ic('pencil') + '<span class="btn-label">기안하기</span></button>';
    var html = App.page({ pre: '2026년 12월 8일 화요일', title: App.L('home', '홈'), actions: actions },
      '<div class="row row-deck row-cards">' +
      // 환영 카드
      '<div class="col-sm-12 col-lg-6"><div class="card card-gradient"><div class="card-body"><div class="row gy-3"><div class="col-12 col-sm-6 d-flex flex-column">' +
      '<h2 class="h2">' + me.name + ' ' + me.title + '님, 좋은 아침입니다</h2><p class="text-secondary">' + (edu ? '새빛에듀서비스(겸직) 업무입니다. ' : '') + '결재 대기 ' + w.wait + '건과 안 읽은 메일 ' + w.mail + '건이 있습니다.</p>' +
      '<div class="row g-5 mt-auto"><div class="col-auto"><div class="subheader">결재 대기</div><div class="d-flex align-items-baseline"><a href="#/approval" class="h3 me-2 mb-0 t44 text-reset" data-testid="home-wait">' + w.wait + '건</a></div><div class="progress progress-sm"><div class="progress-bar bg-warning" style="width:' + Math.min(100, w.wait * 25) + '%" role="progressbar" aria-label="결재 대기 ' + w.wait + '건"></div></div></div>' +
      '<div class="col-auto"><div class="subheader">오늘 일정</div><div class="d-flex align-items-baseline"><a href="#/calendar" class="h3 me-2 mb-0 t44 text-reset">' + w.today + '건</a></div><div class="progress progress-sm"><div class="progress-bar bg-success" style="width:' + (w.today * 30) + '%" role="progressbar" aria-label="오늘 일정 ' + w.today + '건"></div></div></div></div></div>' +
      '<div class="col-12 col-sm-6 d-flex justify-content-center align-items-center"><img src="assets/img/home-welcome.webp" alt="" class="rounded" style="width:100%;max-width:305px;aspect-ratio:3/2;object-fit:cover"></div></div></div></div></div>' +
      // 안 읽은 메일
      '<div class="col-sm-6 col-lg-3"><div class="card"><div class="card-body"><div class="subheader">안 읽은 메일</div><div class="d-flex align-items-baseline"><div class="h1 mb-0 me-2">' + w.mail + '</div><div class="me-auto">' + trendTxt('+2', true) + '</div></div><div class="text-secondary mt-2">오늘 받은 메일 12통 중 ' + w.mail + '통을 아직 읽지 않았습니다</div></div>' +
      '<div class="mt-auto">' + spark([4, 6, 5, 8, 7, 9, 6, 10, 8, 12, 9, 11, 7, 12], { label: '받은 메일 추이', h: 80 }) + '</div></div></div>' +
      // 드라이브 사용량
      '<div class="col-sm-6 col-lg-3"><div class="card"><div class="card-body"><div class="subheader">드라이브 사용량</div><div class="d-flex align-items-baseline mb-2"><div class="h1 mb-0 me-2">' + (edu ? '1.8GB' : '24.8GB') + '</div><div class="me-auto text-secondary">/ ' + qp + 'GB</div></div>' + gauge(w.drive, '개인 드라이브') + '</div></div></div>' +
      // 둘째 줄 지표 4
      metric('진행 중 결재', progress + '건', '내가 기안한 문서', 'approval/box/progress', 60) +
      metric('공유 요청', '1건', '인증제도 개편 TFT 폴더', 'drive/tft', 30) +
      metric('잔여 연차', s.hr.leaveLeft + '일', '사용 ' + s.hr.leaveUsed + '일 · 2026년', 'hr', Math.round(s.hr.leaveLeft / 15 * 100)) +
      metric('이번 주 회의실 예약', (myBook) + '건', '소회의실 A 10:00 외', 'booking', 40) +
      // 아이콘 카드 4
      '<div class="col-12"><div class="row row-cards">' +
      iconCard('bg-primary', 'file-certificate', '결재 대기 ' + waiting, '팀장 전결 가능 2건', '#/approval') +
      iconCard('bg-green', 'file-export', '반출 승인 ' + exportsWait, '정하은 · USB 선결재', '#/approval/doc/AP-2026-0405') +
      iconCard('bg-orange', 'speakerphone', '공지 2', '보안 점검 안내 외', '#/board') +
      iconCard('bg-azure', 'message-circle', '메신저 7', '경영지원팀 대화방', '#/messenger') +
      '</div></div>' +
      // 이번 주 결재 처리 + 최근 문서
      '<div class="col-lg-6"><div class="card"><div class="card-header border-0"><h3 class="card-title">이번 주 결재 처리</h3><div class="card-actions d-flex gap-3 text-secondary small"><span><span class="badge bg-primary me-1"></span>승인</span><span><span class="badge bg-orange me-1"></span>대기</span><span><span class="badge bg-red me-1"></span>반려</span></div></div><div class="card-body">' + weekBars() + '</div></div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-header"><h3 class="card-title">최근 문서</h3><div class="card-actions"><a href="#/drive" class="t44">문서관리</a></div></div><div class="list-group list-group-flush">' +
      s.drive.files.filter(function (f) { return f.folder === 'mgmt' || f.fresh; }).slice(0, 5).map(function (f) { return '<div class="list-group-item"><div class="row align-items-center"><div class="col-auto">' + App.fileIcon(f.type) + '</div><div class="col text-truncate"><a href="#/drive/' + f.folder + '" class="text-reset t44">' + esc(f.name) + '</a></div><div class="col-auto text-secondary">' + f.date.slice(5).replace('-', '.') + '</div></div></div>'; }).join('') +
      '</div></div></div>' +
      // 공지·오늘 일정
      '<div class="col-lg-6"><div class="card"><div class="card-header"><h3 class="card-title">공지사항</h3></div><div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>제목</th><th>작성</th><th>날짜</th></tr></thead><tbody>' +
      s.board.posts.filter(function (p) { return p.board === 'notice' && p.corp === (edu ? '자회사' : '모법인'); }).slice(0, 3).map(function (p) { return '<tr><td><a href="#/board" class="text-reset t44">' + esc(p.title) + '</a></td><td class="text-secondary">' + esc(p.author) + '</td><td class="text-secondary">' + p.date + '</td></tr>'; }).join('') +
      '</tbody></table></div></div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-header"><h3 class="card-title">오늘 일정</h3></div><div class="list-group list-group-flush">' +
      s.cal.events.filter(function (e) { return e.d === 8; }).map(function (e) { return '<div class="list-group-item"><div class="row"><div class="col-auto text-secondary" style="width:64px">' + e.t + '</div><div class="col">' + esc(e.title) + (e.zoom ? ' <span class="badge bg-blue-lt ms-1">Zoom</span>' : '') + '</div></div></div>'; }).join('') +
      '</div></div></div>' +
      '</div>');
    return { html: html, nav: 'home', title: '홈' };
  });
  function metric(label, val, note, href, pct) {
    return '<div class="col-sm-6 col-lg-3"><div class="card"><div class="card-body"><div class="d-flex align-items-center"><div class="subheader">' + label + '</div><div class="ms-auto lh-1"><a href="#/' + href + '" class="text-secondary t44 justify-content-end" aria-label="' + label + ' 열기">보기 ' + ic('chevron-right') + '</a></div></div>' +
      '<div class="h1 mb-3">' + val + '</div><div class="d-flex mb-2"><div class="text-secondary">' + note + '</div></div><div class="progress progress-sm"><div class="progress-bar bg-primary" style="width:' + pct + '%" role="progressbar" aria-label="' + label + '"></div></div></div></div></div>';
  }
  function iconCard(bg, icon, title, sub, href) {
    return '<div class="col-sm-6 col-lg-3"><div class="card card-sm"><div class="card-body"><div class="row align-items-center"><div class="col-auto"><span class="' + bg + ' text-white avatar avatar-square">' + ic(icon) + '</span></div>' +
      '<div class="col"><a href="' + href + '" class="fw-medium text-reset t44" style="margin-block:-14px">' + title + '</a><div class="text-secondary">' + sub + '</div></div></div></div></div></div>';
  }
  function weekBars() {
    var days = ['월', '화', '수', '목', '금'], a = [5, 3, 0, 0, 0], b = [1, 3, 0, 0, 0], c = [0, 0, 0, 0, 0];
    var doneToday = S().approval.docs.filter(function (d) { return d.approvedAt; }).length; a[1] += doneToday; b[1] = Math.max(0, b[1] - doneToday);
    var out = '<div class="d-flex align-items-end gap-4" style="height:180px">';
    days.forEach(function (d, i) {
      var tot = a[i] + b[i] + c[i];
      out += '<div class="flex-fill text-center"><div class="d-flex flex-column justify-content-end mx-auto" style="height:150px;width:28px">' +
        (b[i] ? '<div class="bg-orange" style="height:' + b[i] * 18 + 'px;border-radius:3px 3px 0 0"></div>' : '') + (a[i] ? '<div class="bg-primary" style="height:' + a[i] * 18 + 'px"></div>' : '') + (tot ? '' : '<div class="bg-secondary-lt" style="height:4px"></div>') +
        '</div><div class="small text-secondary mt-1">' + d + (i === 1 ? '(오늘)' : '') + '</div><div class="small">' + tot + '건</div></div>';
    });
    return out + '</div>';
  }

  // ═════════ 2단 틀(원본 Inbox) ═════════
  function twoPane(side, list, ocTitle) {
    return '<div class="card"><div class="row g-0"><div class="col-xxl-3 border-end" data-pane="side"><div class="offcanvas-xxl offcanvas-start h-100" tabindex="-1" role="dialog" id="side-oc" aria-label="' + esc(ocTitle) + '">' +
      '<div class="offcanvas-header d-xxl-none"><h2 class="offcanvas-title h3">' + esc(ocTitle) + '</h2><button type="button" class="btn-close" data-bs-dismiss="offcanvas" data-bs-target="#side-oc" aria-label="닫기"></button></div>' +
      '<div class="card-body h-100">' + side + '</div></div></div><div class="col-xxl-9" data-pane="list">' + list + '</div></div></div>';
  }
  App.twoPane = twoPane;
  var sideToggle = '<div class="d-xxl-none d-inline-flex"><button class="btn btn-icon" type="button" data-bs-toggle="offcanvas" data-bs-target="#side-oc" aria-controls="side-oc" aria-label="함 목록 열기">' + ic('menu-2') + '</button></div>';
  App.sideToggle = sideToggle;
  function navPill(href, icon, label, count, active, extra) {
    return '<a href="' + href + '" class="nav-link' + (active ? ' active' : '') + '"' + (active ? ' aria-current="page"' : '') + (extra || '') + '>' + (icon ? ic(icon) : '') + '<span class="bold-reserve" data-text="' + esc(label) + '"><span>' + esc(label) + '</span></span>' + (count ? '<span class="badge bg-primary-lt ms-auto">' + count + '</span>' : '') + '</a>';
  }
  App.navPill = navPill;

  // ═════════ 전자결재 ═════════
  var BOXES = [['wait', 'inbox', '결재 대기'], ['progress', 'loader-2', '진행 중'], ['done', 'circle-check', '완료'], ['rejected', 'circle-x', '반려'], ['cc', 'users', '참조·회람'], ['mine', 'send', '기안함'], ['temp', 'file', '임시저장'], ['letters', 'mail-forward', '대외 공문']];
  var CATS = [['expense', '지출', 'bg-blue'], ['card', '법인카드', 'bg-purple'], ['trip', '출장', 'bg-green'], ['purchase', '구매', 'bg-orange'], ['leave', '휴가', 'bg-cyan'], ['export', '반출', 'bg-red']];
  function boxDocs(box) {
    var docs = S().approval.docs;
    if (box === 'mine') return docs.filter(function (d) { return d.drafter === 'kim' && d.box !== 'temp'; });
    return docs.filter(function (d) { return d.box === box; });
  }
  function approvalSide(box) {
    var count = function (b) { var n = boxDocs(b).length; return (b === 'wait' || b === 'progress' || b === 'rejected' || b === 'cc' || b === 'temp') && n ? n : 0; };
    return '<div><button type="button" class="btn btn-primary d-none d-sm-block w-100" data-action="draft-new">' + ic('pencil') + '기안하기</button></div>' +
      '<div class="mt-3 nav nav-vertical nav-pills">' + BOXES.map(function (b) { return navPill(b[0] === 'wait' ? '#/approval' : '#/approval/box/' + b[0], b[1], b[2], count(b[0]), box === b[0]); }).join('') + '</div>' +
      '<div class="mt-4"><h6 class="subheader">양식 분류</h6><div class="mt-2 nav nav-vertical nav-pills">' +
      CATS.map(function (c) { return '<a href="#/approval/cat/' + c[0] + '" class="nav-link' + (box === 'cat-' + c[0] ? ' active' : '') + '"><span class="badge ' + c[2] + ' me-2"></span><span class="bold-reserve" data-text="' + c[1] + '"><span>' + c[1] + '</span></span></a>'; }).join('') + '</div></div>' +
      '<div class="mt-5"><h6 class="subheader">위임전결규정</h6><p class="text-secondary mb-0">지출 200만 원 이하는 팀장 전결로 결재선이 자동 지정됩니다.</p></div>';
  }
  function approvalToolbar(box) {
    var f = App.ui.apFilter || '전체 양식', per = App.ui.apPeriod || '최근 1개월';
    return '<div class="card-body"><div class="d-flex flex-wrap align-items-center gap-2">' + sideToggle +
      '<div class="btn-group" role="group"><button type="button" class="btn btn-icon" data-action="ap-bulk" aria-label="선택 문서 일괄 승인" title="일괄 승인">' + ic('checks') + '</button><button type="button" class="btn btn-icon" data-action="ap-hold" aria-label="선택 문서 보류" title="보류">' + ic('player-pause') + '</button><button type="button" class="btn btn-icon" data-action="ap-circulate" aria-label="선택 문서 회람" title="회람">' + ic('share') + '</button></div>' +
      '<div class="btn-group" role="group"><button type="button" class="btn dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" aria-label="양식 필터">' + ic('filter') + esc(f) + '</button><div class="dropdown-menu"><span class="dropdown-header">양식</span>' +
      ['전체 양식', '지출결의서', '출장비 정산', '반출 신청', '구매요청서', '법인카드 정산', '휴가 신청'].map(function (x) { return '<button type="button" class="dropdown-item" data-action="ap-filter" data-v="' + x + '">' + x + '</button>'; }).join('') + '</div></div>' +
      '<div class="btn-group" role="group"><button type="button" class="btn dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" aria-label="기간">' + ic('calendar') + esc(per) + '</button><div class="dropdown-menu">' +
      ['최근 1주', '최근 1개월', '최근 3개월'].map(function (x) { return '<button type="button" class="dropdown-item" data-action="ap-period" data-v="' + x + '">' + x + '</button>'; }).join('') + '</div></div>' +
      '<div class="btn-group ms-auto" role="group"><button type="button" class="btn dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">' + ic('dots') + '더보기</button><div class="dropdown-menu dropdown-menu-end">' +
      '<button type="button" class="dropdown-item" data-action="ap-markread">모두 읽음 표시</button><button type="button" class="dropdown-item" data-action="ap-export">목록 엑셀 저장</button><a class="dropdown-item" href="#/approval/box/letters">대외 공문 대장</a></div></div>' +
      '</div></div>';
  }
  function docRow(d) {
    var p = P[d.drafter] || { name: d.drafter };
    var amt = d.amount ? ' ' + won(d.amount) + '원' : '';
    return '<div class="list-group-item mail-row' + (d.unread ? ' unread' : '') + '" data-row data-doc-row="' + d.id + '"><div class="row align-items-center g-2">' +
      '<div class="col-auto">' + cb({ label: d.id + ' 선택', attrs: ' data-pick="' + d.id + '"' }) + '</div>' +
      '<div class="col-auto text-secondary" style="width:20px">' + (d.attach && d.attach.length ? ic('paperclip') : '') + '</div>' +
      '<div class="col-3 col-lg-2 text-truncate"><span class="sender">' + esc(p.name) + '</span></div>' +
      '<div class="col text-truncate"><a href="#/approval/doc/' + d.id + '" class="link-row text-body" data-doc="' + d.id + '"><span class="text-truncate"><span class="subject">' + d.id.replace('TMP-01', '임시') + ' ' + esc(d.form) + '</span><span class="text-secondary"> – ' + esc(d.title) + amt + '</span></span></a></div>' +
      '<div class="col-auto d-none d-md-block"><span class="status-text ' + App.stClass(d.status) + '">' + esc(d.status) + '</span></div>' +
      '<div class="col-auto text-secondary text-end" style="min-width:54px">' + (+d.date.slice(5, 7)) + '월 ' + (+d.date.slice(8)) + '일</div>' +
      '</div></div>';
  }
  function approvalList(box) {
    var docs;
    if (box.indexOf('cat-') === 0) { var c = box.slice(4); docs = S().approval.docs.filter(function (d) { return d.cat === c && d.box !== 'temp'; }); }
    else docs = boxDocs(box);
    docs = docs.slice().sort(function (x, y) { return (y.id.indexOf('AP-') === 0) - (x.id.indexOf('AP-') === 0) || (x.id < y.id ? 1 : x.id > y.id ? -1 : 0); });
    var f = App.ui.apFilter; if (f && f !== '전체 양식') docs = docs.filter(function (d) { return d.form === f; });
    var rows = docs.length ? docs.map(docRow).join('') : '<div class="list-group-item"><div class="empty py-4"><p class="empty-title">조건에 맞는 문서가 없습니다</p><p class="empty-subtitle text-secondary">다른 함이나 양식 분류를 선택하세요.</p>' + (f && f !== '전체 양식' ? '<div class="empty-action"><button type="button" class="btn" data-action="ap-filter" data-v="전체 양식">필터 지우기</button></div>' : '') + '</div></div>';
    if (box === 'wait') {
      var recent = S().approval.docs.filter(function (d) { return d.box === 'done'; }).slice().sort(function (x, y) { return x.id < y.id ? 1 : -1; }).slice(0, 5);
      if (recent.length) rows += '<div class="list-group-header sticky-top">최근 처리한 문서</div>' + recent.map(function (d) { return docRow(d).replace(' data-row ', ' data-recent '); }).join('');
    }
    return approvalToolbar(box) + '<div class="card-body p-0"><div class="list-group list-group-flush list-group-hoverable">' + rows + '</div></div>' +
      '<div class="card-footer d-flex align-items-center"><p class="m-0 text-secondary">전체 ' + docs.length + '건</p></div>';
  }
  function lettersPane() {
    var L = S().approval.letters;
    return '<div class="card-body"><div class="d-flex flex-wrap align-items-center gap-2">' + sideToggle + '<h2 class="h3 m-0">대외 공문 대장</h2><span class="text-secondary">문서24 연동 없이 담당자가 직접 등록·발송 관리</span>' +
      '<button type="button" class="btn btn-primary ms-auto" data-action="letter-new">' + ic('plus') + '공문 등록</button></div></div>' +
      '<div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>문서번호</th><th>수신처</th><th>제목</th><th>등록일</th><th>상태</th><th></th></tr></thead><tbody>' +
      L.map(function (l, i) { return '<tr data-row><td class="text-secondary">' + l.no + '</td><td>' + esc(l.to) + '</td><td>' + esc(l.title) + '</td><td class="text-secondary">' + l.date + '</td><td><span class="status-text ' + (l.status === '발송 완료' ? 'st-done' : 'st-wait') + '">' + l.status + '</span>' + (l.sentAt ? '<div class="small text-secondary">' + l.sentAt + '</div>' : '') + '</td><td class="text-end">' + (l.status !== '발송 완료' ? '<button type="button" class="btn btn-sm" data-action="letter-send" data-i="' + i + '">발송 처리</button>' : '') + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
  }
  function approvalPage(box) {
    var list = box === 'letters' ? lettersPane() : approvalList(box);
    var bx = BOXES.filter(function (b) { return b[0] === box; })[0], ct = CATS.filter(function (c) { return 'cat-' + c[0] === box; })[0];
    var crumb = '<ol class="breadcrumb" aria-label="현재 위치" data-testid="approval-crumbs"><li class="breadcrumb-item"><a href="#/approval" class="t44">' + (ct ? '양식 분류' : '결재함') + '</a></li><li class="breadcrumb-item active" aria-current="page"><span class="t44">' + (ct ? ct[1] : bx ? bx[2] : '') + '</span></li></ol>';
    return { html: App.page({ title: App.L('approval', '전자결재'), sub: crumb }, twoPane(approvalSide(box), list, '결재함')), nav: 'approval', title: '전자결재' };
  }
  App.route(/^\/approval$/, function () { return approvalPage('wait'); });
  App.route(/^\/approval\/box\/([a-z]+)$/, function (b) { return approvalPage(b); });
  App.route(/^\/approval\/cat\/([a-z]+)$/, function (c) { return approvalPage('cat-' + c); });

  App.action('ap-filter', function (el) { App.ui.apFilter = el.dataset.v; App.render(); });
  App.action('ap-period', function (el) { App.ui.apPeriod = el.dataset.v; App.render(); App.toast('기간: ' + el.dataset.v); });
  App.action('ap-markread', function () { S().approval.docs.forEach(function (d) { d.unread = false; }); App.save(); App.render(); App.toast('모두 읽음으로 표시했습니다.'); });
  App.action('ap-export', function () { App.toast('결재 목록을 엑셀 파일로 저장했습니다(샘플).'); });
  function picked() { return Array.prototype.map.call(document.querySelectorAll('[data-pick]:checked'), function (x) { return x.dataset.pick; }); }
  App.action('ap-bulk', function () {
    var ids = picked().filter(function (id) { var d = findDoc(id); return d && d.box === 'wait'; });
    if (!ids.length) return App.toast('결재 대기 문서를 먼저 선택하세요.', 'error');
    ids.forEach(function (id) { approveDoc(findDoc(id), '일괄 승인'); }); App.save(); App.render(); App.toast(ids.length + '건을 일괄 승인했습니다.');
  });
  App.action('ap-hold', function () { var ids = picked(); if (!ids.length) return App.toast('보류할 문서를 선택하세요.', 'error'); App.toast(ids.length + '건을 보류함에 표시했습니다.'); });
  App.action('ap-circulate', function () { var ids = picked(); if (!ids.length) return App.toast('회람할 문서를 선택하세요.', 'error'); App.toast(ids.length + '건을 경영지원팀에 회람했습니다.'); });

  function nextDocId() { var m = 0; S().approval.docs.forEach(function (d) { var x = /^AP-2026-(\d+)$/.exec(d.id); if (x) m = Math.max(m, +x[1]); }); return 'AP-2026-' + ('000' + (m + 1)).slice(-4); }
  App.nextDocId = nextDocId;
  function findDoc(id) { return S().approval.docs.filter(function (d) { return d.id === id; })[0]; }
  App.findDoc = findDoc;
  function lineOf(d) {
    var dr = P[d.drafter] || { name: d.drafter, title: '' };
    var steps = [{ role: '기안', who: dr.name, title: dr.title, state: '완료', at: d.date.slice(5).replace('-', '.') + ' 09:11' }];
    if (d.line) return steps.concat(d.line);
    var big = d.amount > 2000000, huge = d.amount > 10000000;
    if (d.cat === 'notice') return steps.concat([{ role: '참조', who: '김서연', title: '팀장', state: '열람' }]);
    if (d.drafter === 'kim') {
      steps.push({ role: '결재', who: '윤서준', title: '원장', state: d.box === 'rejected' ? '반려' : d.box === 'done' ? '완료' : '대기' });
      if (huge) steps.push({ role: '결재', who: '배성호', title: '이사장', state: '대기' });
      return steps;
    }
    var mine = { role: big ? '결재' : '전결', who: '김서연', title: '팀장', state: d.box === 'done' ? '완료' : d.box === 'rejected' ? '반려' : d.box === 'progress' ? '완료' : '대기', at: d.approvedAt || d.doneAt, comment: d.comment };
    steps.push(mine);
    if (d.cat === 'leave') { mine.role = '합의'; mine.state = '대기'; }
    if (big) steps.push({ role: '결재', who: '윤서준', title: '원장', state: d.box === 'done' ? '완료' : '대기' });
    return steps;
  }
  function roleBadge(r) { return '<span class="badge ' + ({ '기안': 'bg-secondary-lt', '전결': 'bg-green-lt', '결재': 'bg-blue-lt', '합의': 'bg-purple-lt', '참조': 'bg-yellow-lt', '회람': 'bg-yellow-lt' }[r] || 'bg-secondary-lt') + '">' + r + '</span>'; }

  App.route(/^\/approval\/doc\/([A-Z0-9-]+)$/, function (id) {
    var d = findDoc(id);
    if (!d) return approvalPage('wait');
    if (d.unread) { d.unread = false; App.save(); }
    var dr = P[d.drafter] || { name: d.drafter, dept: '', title: '' };
    var line = lineOf(d);
    var canAct = d.box === 'wait';
    var actions = '<a href="#/approval' + (d.box === 'wait' ? '' : '/box/' + (d.box === 'cc' ? 'cc' : d.box)) + '" class="btn">' + ic('arrow-left') + '결재함</a>' +
      '<button type="button" class="btn" data-action="doc-pdf" data-id="' + d.id + '">' + ic('file-type-pdf') + 'PDF 저장</button>' +
      (canAct ? '<button type="button" class="btn" data-action="reject" data-id="' + d.id + '">' + ic('x') + '반려</button><button type="button" class="btn btn-primary" data-action="approve" data-id="' + d.id + '">' + ic('check') + '승인</button>' : '');
    var total = d.items.reduce(function (a, it) { return a + it[2] * it[3]; }, 0);
    var signCells = line.filter(function (s) { return s.role !== '참조'; });
    var signTable = '<table class="sign-table ms-auto" aria-label="결재란"><tr>' + signCells.map(function (s) { return '<th>' + (s.role === '기안' ? '담당' : s.title + (s.role === '전결' ? '(전결)' : '')) + '</th>'; }).join('') + '</tr><tr>' +
      signCells.map(function (s) { return '<td class="sign">' + (s.state === '완료' ? '<span class="stamp">' + esc(s.who) + '</span>' : s.state === '반려' ? '<span class="text-danger fw-bold">반려</span>' : '<span class="sign-wait">대기</span>') + '</td>'; }).join('') + '</tr><tr>' +
      signCells.map(function (s) { return '<td class="text-secondary">' + (s.at || '') + '</td>'; }).join('') + '</tr></table>';
    var stCls = App.stClass(d.status);
    var done = d.box === 'done';
    var html = App.page({ title: '결재 문서', actions: actions },
      (done && d.approvedAt ? '<div class="alert alert-success" role="status"><div class="d-flex gap-2">' + ic('circle-check', 'text-success') + '<div><div class="fw-medium">결재가 완료되었습니다 · ' + esc(d.approvedAt) + '</div>' +
        (d.voucher ? '<div data-erp-voucher>hiXRP 전표 ' + d.voucher + ' 생성</div>' : '') +
        '<div>결재 PDF 자동 저장: <a href="#/drive/' + (d.saveFolder || 'mgmt-approval') + '" class="t44">문서관리 › ' + (d.saveFolder === 'export' ? '반출 문서함' : '경영지원팀 › 결재문서') + ' › ' + d.id + '.pdf</a></div></div></div></div>' : '') +
      (done && !d.approvedAt && d.voucher ? '<div class="alert alert-success" role="status"><span data-erp-voucher>hiXRP 전표 ' + d.voucher + ' 생성</span></div>' : '') +
      (d.box === 'rejected' ? '<div class="alert alert-danger" role="status">반려 사유: ' + esc(d.reason || '') + '</div>' : '') +
      '<div class="card card-lg"><div class="card-body"><div class="row">' +
      '<div class="col-12 col-md-6"><p class="h3">기안 정보</p><address class="mb-0">기안자 ' + esc(dr.name) + ' (' + esc(dr.dept) + ' ' + esc(dr.title) + ')<br>기안일 ' + d.date + '<br>양식 ' + esc(d.form) + '<br>문서번호 ' + d.id + '</address></div>' +
      '<div class="col-12 col-md-6 text-md-end mt-3 mt-md-0"><p class="h3">결재란</p><div class="table-responsive">' + signTable + '</div></div>' +
      '<div class="col-12 my-5"><h2 class="h1 mb-2">' + d.id + ' ' + esc(d.form) + '</h2><div class="d-flex flex-wrap align-items-center gap-3"><span class="text-secondary">' + esc(d.title) + '</span>' +
      '<span class="badge bg-' + ({ 'st-wait': 'orange', 'st-done': 'green', 'st-reject': 'red', 'st-progress': 'purple' }[stCls] || 'secondary') + '-lt d-inline-flex align-items-center gap-1"><span class="status-dot status-' + ({ 'st-wait': 'orange', 'st-done': 'green', 'st-reject': 'red', 'st-progress': 'purple' }[stCls] || 'secondary') + '"></span><span data-doc-status>' + esc(d.status) + '</span></span></div></div></div>' +
      '<div class="table-responsive"><table class="table table-transparent"><thead><tr><th class="text-center d-none d-sm-table-cell" style="width:1%"></th><th>내용</th><th class="text-center" style="width:1%">수량</th><th class="text-end d-none d-sm-table-cell" style="width:1%">단가</th><th class="text-end" style="width:1%">금액</th></tr></thead><tbody>' +
      d.items.map(function (it, i) { return '<tr><td class="text-center d-none d-sm-table-cell">' + (i + 1) + '</td><td><p class="strong mb-1">' + esc(it[0]) + '</p><div class="text-secondary">' + esc(it[1]) + '</div></td><td class="text-center">' + it[2] + '</td><td class="text-end text-nowrap d-none d-sm-table-cell">' + won(it[3]) + '</td><td class="text-end text-nowrap">' + won(it[2] * it[3]) + '</td></tr>'; }).join('') +
      (total ? '<tr><td colspan="2" class="d-none d-sm-table-cell"></td><td colspan="2" class="fw-semibold text-end">합계</td><td class="fw-semibold text-end text-nowrap">' + won(total) + '원</td></tr>' : '') +
      '</tbody></table></div>' +
      '<p class="text-secondary mt-3 mb-4">' + ic('scale', 'me-1') + '결재선 근거: ' + esc(d.rule || '—') + '</p>' +
      '<h3 class="mt-4">결재선 · 이력</h3><div class="table-responsive"><table class="table table-vcenter"><thead><tr><th>순서</th><th>결재자</th><th>유형</th><th>상태</th><th>일시</th><th>의견</th></tr></thead><tbody>' +
      line.map(function (s, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(s.who) + ' <span class="text-secondary">' + esc(s.title || '') + '</span></td><td>' + roleBadge(s.role) + '</td><td><span class="status-text ' + ({ '완료': 'st-done', '대기': 'st-wait', '반려': 'st-reject' }[s.state] || 'st-muted') + '">' + s.state + '</span></td><td class="text-secondary">' + (s.at || '') + '</td><td class="text-secondary">' + esc(s.comment || '') + '</td></tr>'; }).join('') +
      '</tbody></table></div>' +
      (d.attach && d.attach.length ? '<h3 class="mt-4">첨부</h3><div class="d-flex flex-wrap gap-2">' + d.attach.map(function (a) { return '<button type="button" class="btn" data-action="attach-view" data-name="' + esc(a) + '">' + ic('paperclip') + esc(a) + '</button>'; }).join('') + '</div>' : '') +
      '</div></div>');
    return { html: html, nav: 'approval', title: d.id };
  });

  App.action('approve', function (el) {
    var d = findDoc(el.dataset.id);
    App.modal({ title: '결재 승인', body:
      '<p class="mb-2"><strong>' + d.id + ' ' + esc(d.form) + '</strong> — ' + esc(d.title) + (d.amount ? ' · ' + won(d.amount) + '원' : '') + '</p>' +
      '<div class="alert alert-info mb-3">' + ic('scale', 'me-1') + esc(d.rule) + '</div>' +
      '<label class="form-label" for="approve-comment">결재 의견</label><textarea class="form-control" id="approve-comment" rows="3" placeholder="의견을 입력하세요(선택)"></textarea>' +
      '<div class="form-hint mt-2">승인하면 ' + (['expense', 'trip', 'card', 'purchase'].indexOf(d.cat) >= 0 ? 'hiXRP 전표가 자동 생성되고 ' : '') + '결재 PDF가 기안 부서 결재문서 폴더에 저장됩니다.</div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="approve-confirm" data-id="' + d.id + '">' + ic('check') + '승인</button>',
      after: function (m) { setTimeout(function () { var t = m.querySelector('#approve-comment'); if (t) t.focus(); }, 320); } });
  });
  function approveDoc(d, comment) {
    var s = S(), t = nowTime();
    d.status = '완료'; d.box = 'done'; d.approvedAt = t; d.comment = comment || '';
    if (['expense', 'trip', 'card', 'purchase'].indexOf(d.cat) >= 0) {
      d.voucher = 'GL-2026-12-' + d.id.slice(-4);
      s.admin.sent.unshift({ time: t, what: '전표 생성', ref: d.id + ' → ' + d.voucher, result: '성공' }); s.admin.todaySent++;
    }
    var folder = d.cat === 'export' ? 'export' : 'mgmt-approval';
    d.saveFolder = folder;
    if (!s.drive.files.some(function (f) { return f.name === d.id + '.pdf'; })) {
      s.drive.files.unshift({ id: 'auto-' + d.id, folder: 'mgmt-approval', name: d.id + '.pdf', type: 'pdf', ver: 1, date: '2026-12-08', size: '214KB', perm: '읽기', owner: 'sys', auto: true, fresh: true });
    }
    if (d.cat === 'export') s.drive.exports.unshift({ id: 'EX-2026-0' + (40 + s.drive.exports.length), file: '2026 하반기 심사 결과 보고서.pdf', mode: '선결재 · USB', to: '가온인정센터(샘플) 심사팀', status: '1회 다운로드 가능', date: '2026-12-08', by: '정하은' });
    s.admin.logs.doc.unshift({ t: t + ':00', lv: '정보', who: '시스템', what: '결재 PDF 자동 저장 — ' + d.id + '.pdf → 경영지원팀 > 결재문서', kind: '저장' });
    s.notifications.forEach(function (n) { if (n.href.indexOf(d.id) >= 0) n.unread = false; });
  }
  App.action('approve-confirm', function (el) {
    var d = findDoc(el.dataset.id), c = document.getElementById('approve-comment');
    approveDoc(d, c ? c.value.trim() : '');
    App.save(); App.forceClose(); App.render();
    App.toast('승인했습니다.' + (d.voucher ? ' hiXRP 전표 ' + d.voucher + ' 생성.' : '') + ' 결재 PDF를 결재문서 폴더에 저장했습니다.');
  });
  App.action('reject', function (el) {
    var d = findDoc(el.dataset.id);
    App.modal({ title: '결재 반려', body: '<p><strong>' + d.id + '</strong> ' + esc(d.title) + '</p><label class="form-label required" for="reject-comment">반려 사유</label><textarea class="form-control" id="reject-comment" rows="3"></textarea><div class="invalid-feedback">반려 사유를 입력하세요</div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-danger" data-action="reject-confirm" data-id="' + d.id + '">반려</button>' });
  });
  App.action('reject-confirm', function (el) {
    var d = findDoc(el.dataset.id), c = document.getElementById('reject-comment');
    if (!c.value.trim()) { c.classList.add('is-invalid'); c.focus(); return; }
    d.status = '반려'; d.box = 'rejected'; d.reason = c.value.trim(); d.comment = d.reason; App.save(); App.forceClose(); App.render(); App.toast(d.id + ' 문서를 반려했습니다. 기안자 반려함에 표시됩니다.');
  });
  App.action('doc-pdf', function (el) { App.toast(el.dataset.id + '.pdf를 저장했습니다(결재란·직인·이력 포함).'); });
  App.action('attach-view', function (el) { App.openPreview({ name: el.dataset.name, type: el.dataset.name.split('.').pop(), ver: 1, date: '2026-12-08', size: '—', perm: '읽기', owner: 'lee' }); });

  // 기안하기 모달
  var FORMS = ['지출결의서', '법인카드 정산', '출장비 정산', '구매요청서', '휴가 신청', '반출 신청', '대외 공문'];
  var FORM_CAT = { '지출결의서': 'expense', '법인카드 정산': 'card', '출장비 정산': 'trip', '구매요청서': 'purchase', '휴가 신청': 'leave', '반출 신청': 'export', '대외 공문': 'letter' };
  function autoLine(form, amount) {
    if (form === '휴가 신청') return { steps: ['기안 김서연', '결재 윤서준 원장'], rule: '복무규정 제12조 — 팀장 휴가: 원장 결재' };
    if (form === '반출 신청') return { steps: ['기안 김서연', '승인 윤서준 원장'], rule: '문서 반출 규정 제4조 — 팀장 반출: 원장 승인' };
    if (form === '대외 공문') return { steps: ['기안 김서연', '결재 윤서준 원장'], rule: '문서관리규정 제9조 — 대외 공문: 원장 결재' };
    if (form === '법인카드 정산') return { steps: ['기안 김서연', '결재 윤서준 원장'], rule: '위임전결규정 제7조 별표1 — 법인카드: 원장 결재' };
    if (amount > 10000000) return { steps: ['기안 김서연', '결재 김서연 팀장', '결재 윤서준 원장', '결재 배성호 이사장'], rule: '위임전결규정 제7조 별표1 — 1,000만 원 초과: 팀장 → 원장 → 대표 결재' };
    if (amount > 2000000) return { steps: ['기안 김서연', '결재 김서연 팀장', '결재 윤서준 원장'], rule: '위임전결규정 제7조 별표1 — 200만 원 초과: 팀장 → 원장 결재' };
    return { steps: ['기안 김서연', '전결 김서연 팀장'], rule: '위임전결규정 제7조 별표1 — 200만 원 이하: 팀장 전결' };
  }
  function lineHtml(form, amount, extra) {
    var l = autoLine(form, amount);
    var steps = l.steps.concat((extra || []).map(function (x) { return x.type + ' ' + x.who; }));
    return '<div class="d-flex flex-wrap align-items-center gap-2" data-testid="auto-line">' + steps.map(function (s, i) { var r = s.split(' ')[0]; return (i ? ic('chevron-right', 'text-secondary') : '') + roleBadge(r) + '<span>' + esc(s.slice(r.length + 1)) + '</span>'; }).join(' ') + '</div><div class="form-hint mt-1" data-testid="auto-line-rule">' + ic('scale', 'me-1') + esc(l.rule) + '</div>';
  }
  App.action('draft-new', function () {
    App.ui.draft = { extra: [], attach: [] };
    App.modal({ title: '기안하기', guard: true, body:
      '<div class="row g-3"><div class="col-md-6"><label class="form-label" for="draft-form">양식</label><select class="form-select" id="draft-form" data-change="draft-recalc">' + FORMS.map(function (f) { return '<option>' + f + '</option>'; }).join('') + '</select></div>' +
      '<div class="col-md-6" id="draft-amount-wrap"><label class="form-label" for="draft-amount">금액(원)</label><input type="text" inputmode="numeric" class="form-control" id="draft-amount" value="1200000" data-input="draft-recalc"><div class="invalid-feedback">금액은 숫자로 입력하세요</div></div>' +
      '<div class="col-12"><label class="form-label required" for="draft-title">제목</label><input type="text" class="form-control" id="draft-title" placeholder="예: 1월 교육 강사료 지급"><div class="invalid-feedback">제목을 입력하세요</div></div>' +
      '<div class="col-12" id="draft-extra-fields"></div>' +
      '<div class="col-12"><label class="form-label" for="draft-body">내용</label><textarea class="form-control" id="draft-body" rows="3" placeholder="지출 목적과 내역을 적어 주세요"></textarea></div>' +
      '<div class="col-12"><div class="d-flex align-items-center gap-2"><span class="form-label m-0">첨부</span><button type="button" class="btn btn-sm" data-action="draft-attach">' + ic('folder') + '드라이브에서 첨부</button></div><div id="draft-attach-list" class="mt-2 text-secondary">첨부 없음</div></div>' +
      '<div class="col-12"><div class="card card-sm bg-surface-secondary"><div class="card-body"><div class="d-flex flex-wrap align-items-center gap-2 mb-2"><span class="fw-medium">결재선 (자동 지정)</span>' +
      '<div class="d-flex gap-2 w-100"><select class="form-select flex-fill" id="draft-add-type" aria-label="추가 유형"><option>합의(병렬)</option><option>합의(순차)</option><option>참조</option></select><select class="form-select flex-fill" id="draft-add-who" aria-label="추가할 사람"><option>조유나</option><option>임수아</option><option>송민재</option><option>오태윤</option></select><button type="button" class="btn" data-action="draft-add">추가</button></div></div><div id="draft-line">' + lineHtml('지출결의서', 1200000) + '</div></div></div></div></div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn" data-action="draft-temp">임시저장</button><button type="button" class="btn btn-primary" data-action="draft-submit">' + ic('send') + '상신</button>' });
  });
  App.action('draft-recalc', function () {
    var form = document.getElementById('draft-form').value, amtEl = document.getElementById('draft-amount');
    var money = ['지출결의서', '법인카드 정산', '출장비 정산', '구매요청서'].indexOf(form) >= 0;
    document.getElementById('draft-amount-wrap').style.display = money ? '' : 'none';
    var raw = amtEl.value.replace(/[,\s원]/g, ''), ok = /^\d*$/.test(raw);
    amtEl.classList.toggle('is-invalid', money && !ok);
    var extra = { '휴가 신청': '<div class="row g-3"><div class="col-md-6"><label class="form-label" for="draft-d1">시작일</label><input type="date" class="form-control" id="draft-d1" value="2026-12-24"></div><div class="col-md-6"><label class="form-label" for="draft-d2">종료일</label><input type="date" class="form-control" id="draft-d2" value="2026-12-24"></div></div>',
      '반출 신청': '<div class="row g-3"><div class="col-md-4"><label class="form-label" for="draft-ex1">수신자</label><input class="form-control" id="draft-ex1"></div><div class="col-md-4"><label class="form-label" for="draft-ex2">수신처</label><input class="form-control" id="draft-ex2"></div><div class="col-md-4"><label class="form-label" for="draft-ex3">방식</label><select class="form-select" id="draft-ex3"><option>선결재 · USB</option><option>후결재 · 메일 첨부</option></select></div></div>',
      '대외 공문': '<div class="row g-3"><div class="col-md-6"><label class="form-label" for="draft-lt1">수신처</label><input class="form-control" id="draft-lt1" placeholder="예: 교육부 평생교육과"></div><div class="col-md-6 d-flex align-items-end"><button type="button" class="btn w-100" data-action="hwp-open">' + ic('file-text') + '웹한글 기안기로 작성</button></div><div class="col-12" id="hwp-area"></div></div>',
      '법인카드 정산': '<div class="row g-3"><div class="col-md-6"><label class="form-label" for="draft-card">카드</label><select class="form-select" id="draft-card"><option>법인카드 ****-1203 (경영지원팀)</option></select></div><div class="col-md-6"><label class="form-label" for="draft-month">사용월</label><select class="form-select" id="draft-month"><option>2026년 11월</option><option>2026년 12월</option></select></div></div>',
      '출장비 정산': '<div class="row g-3"><div class="col-md-6"><label class="form-label" for="draft-trip">출장지</label><input class="form-control" id="draft-trip" value="부산"></div><div class="col-md-6"><label class="form-label" for="draft-days">기간(일)</label><input class="form-control" id="draft-days" value="2"></div></div>',
      '구매요청서': '<div class="row g-3"><div class="col-md-6"><label class="form-label" for="draft-item">품목</label><input class="form-control" id="draft-item"></div><div class="col-md-6"><label class="form-label" for="draft-qty">수량</label><input class="form-control" id="draft-qty" value="1"></div></div>' };
    var ef = document.getElementById('draft-extra-fields');
    if (ef.dataset.form !== form) { ef.innerHTML = extra[form] || ''; ef.dataset.form = form; }
    document.getElementById('draft-line').innerHTML = lineHtml(form, money && ok ? +raw : 0, App.ui.draft.extra);
  });
  App.action('draft-add', function () {
    App.ui.draft.extra.push({ type: document.getElementById('draft-add-type').value.indexOf('참조') === 0 ? '참조' : '합의', who: document.getElementById('draft-add-who').value + (document.getElementById('draft-add-type').value.indexOf('순차') > 0 ? '(순차)' : document.getElementById('draft-add-type').value.indexOf('병렬') > 0 ? '(병렬)' : '') });
    App.actions['draft-recalc']();
  });
  App.action('draft-attach', function () {
    var list = document.getElementById('draft-attach-list');
    var files = S().drive.files.filter(function (f) { return f.folder === 'mgmt'; }).slice(0, 3);
    list.innerHTML = files.map(function (f) { return '<div class="check-line">' + cb({ label: f.name, checked: f.id === 'f2', attrs: ' data-attach="' + esc(f.name) + '"' }) + '<span>' + App.fileIcon(f.type) + ' ' + esc(f.name) + ' <span class="text-secondary">· 경영지원팀</span></span></div>'; }).join('');
  });
  App.action('hwp-open', function () {
    document.getElementById('hwp-area').innerHTML = '<div class="hwp-editor"><div class="bar"><span class="badge bg-blue-lt">웹한글 기안기</span><span class="text-secondary small ms-2">대외 공문 담당자 라이선스</span></div><textarea class="form-control border-0" id="hwp-body" rows="5" aria-label="공문 본문">1. 귀 기관의 무궁한 발전을 기원합니다.\n2. 2027년 인증교육 운영계획을 붙임과 같이 제출합니다.\n\n붙임  2027 인증교육 운영계획 1부.  끝.</textarea></div>';
  });
  function draftCollect(temp) {
    var form = document.getElementById('draft-form').value, t = document.getElementById('draft-title'), a = document.getElementById('draft-amount');
    var money = ['지출결의서', '법인카드 정산', '출장비 정산', '구매요청서'].indexOf(form) >= 0, raw = a.value.replace(/[,\s원]/g, '');
    var bad = false;
    if (!t.value.trim()) { t.classList.add('is-invalid'); bad = true; } else t.classList.remove('is-invalid');
    if (money && !/^\d+$/.test(raw)) { a.classList.add('is-invalid'); bad = true; }
    if (bad && !temp) { App.toast('입력 내용을 확인하세요.', 'error'); return null; }
    var s = S();
    var id = temp ? 'TMP-0' + (2 + s.approval.docs.filter(function (d) { return d.box === 'temp'; }).length) : nextDocId();
    var amount = money ? +raw || 0 : 0, l = autoLine(form, amount);
    var attach = Array.prototype.map.call(document.querySelectorAll('[data-attach]:checked'), function (x) { return x.dataset.attach; });
    return { id: id, form: form === '반출 신청' ? '반출 신청' : form, cat: FORM_CAT[form] === 'letter' ? 'notice' : FORM_CAT[form], title: t.value.trim() || '(제목 없음)', drafter: 'kim', date: '2026-12-08', amount: amount,
      box: temp ? 'temp' : 'progress', status: temp ? '임시저장' : '진행 중', items: [[form, (document.getElementById('draft-body').value || t.value).slice(0, 40), 1, amount]], rule: l.rule, attach: attach,
      line: l.steps.slice(1).concat(App.ui.draft.extra.map(function (x) { return x.type + ' ' + x.who; })).map(function (st, i) { var r = st.split(' ')[0], rest = st.slice(r.length + 1).split(' '); return { role: r === '승인' ? '결재' : r, who: rest[0], title: rest[1] || '', state: r === '전결' ? '대기' : i === 0 ? '대기' : '대기' }; }) };
  }
  App.action('draft-temp', function () { var d = draftCollect(true); if (!d) return; S().approval.docs.push(d); App.save(); App.forceClose(); App.go('#/approval/box/temp'); App.toast('임시저장했습니다.'); });
  App.action('draft-submit', function () {
    var d = draftCollect(false); if (!d) return;
    S().approval.docs.unshift(d); App.save(); App.forceClose(); App.go('#/approval/doc/' + d.id); App.toast(d.id + ' 상신했습니다. 진행 중 함에 추가됨.');
  });

  // 대외 공문
  App.action('letter-new', function () {
    App.modal({ title: '대외 공문 등록', size: 'lg', guard: true, body:
      '<div class="row g-3"><div class="col-md-6"><label class="form-label required" for="lt-to">수신처</label><input class="form-control" id="lt-to" placeholder="예: 교육부 평생교육과"><div class="invalid-feedback">수신처를 입력하세요</div></div>' +
      '<div class="col-md-6"><label class="form-label" for="lt-file">공문 파일</label><select class="form-select" id="lt-file"><option>2027 인증교육 운영계획.hwp</option><option>협조 요청 공문.hwp</option></select></div>' +
      '<div class="col-12"><label class="form-label required" for="lt-title">제목</label><input class="form-control" id="lt-title"><div class="invalid-feedback">제목을 입력하세요</div></div>' +
      '<div class="col-12"><button type="button" class="btn" data-action="hwp-open">' + ic('file-text') + '웹한글 기안기로 작성</button><div id="hwp-area" class="mt-2"></div></div></div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="letter-save">등록</button>' });
  });
  App.action('letter-save', function () {
    var to = document.getElementById('lt-to'), t = document.getElementById('lt-title'), bad = false;
    [to, t].forEach(function (x) { if (!x.value.trim()) { x.classList.add('is-invalid'); bad = true; } else x.classList.remove('is-invalid'); });
    if (bad) return;
    var L = S().approval.letters; L.unshift({ no: '새빛-2026-' + (119 + L.length - 3), to: to.value.trim(), title: t.value.trim(), date: '2026-12-08', status: '등록', by: '김서연' });
    App.save(); App.forceClose(); App.render(); App.toast('공문을 대장에 등록했습니다.');
  });
  App.action('letter-send', function (el) { var l = S().approval.letters[+el.dataset.i]; l.status = '발송 완료'; l.sentAt = nowTime() + ' 발송'; App.save(); App.render(); App.toast(l.no + ' 발송 처리했습니다.'); });

  // ═════════ 문서관리 ═════════
  var SPECIAL = { my: ['user', '내 드라이브'], shared: ['share', '나에게 공유된 폴더'], public: ['building-community', '공용 문서함'], tft: ['users-group', '공유 폴더(TFT)'], export: ['file-export', '반출 문서함'], trash: ['trash', '휴지통'] };
  var DRIVE_TREE = [['root', '대표', 0], ['cert', '인증사업원', 1], ['mgmt', '경영지원팀', 2], ['mgmt-approval', '결재문서', 3], ['mgmt-contract', '계약', 3], ['mgmt-budget', '예산', 3], ['cert-audit', '인증심사팀', 2], ['edu', '교육사업원', 1], ['plan', '경영기획원', 1]];
  function folderName(id) {
    if (SPECIAL[id]) return SPECIAL[id][1];
    var t = DRIVE_TREE.filter(function (x) { return x[0] === id; })[0]; if (t) return t[1];
    var u = (S().drive.userFolders || []).filter(function (x) { return x.id === id; })[0]; return u ? u.name : id;
  }
  function crumbs(id) {
    var chain = { root: ['root'], cert: ['root', 'cert'], mgmt: ['root', 'cert', 'mgmt'], 'mgmt-approval': ['root', 'cert', 'mgmt', 'mgmt-approval'], 'mgmt-contract': ['root', 'cert', 'mgmt', 'mgmt-contract'], 'mgmt-budget': ['root', 'cert', 'mgmt', 'mgmt-budget'], 'cert-audit': ['root', 'cert', 'cert-audit'], edu: ['root', 'edu'], plan: ['root', 'plan'] }[id];
    var u = (S().drive.userFolders || []).filter(function (x) { return x.id === id; })[0];
    if (u) chain = (chain || crumbs.chain(u.parent)).concat([id]);
    if (!chain) chain = [id];
    return '<ol class="breadcrumb" aria-label="현재 위치" data-testid="drive-crumbs">' + chain.map(function (c, i) { return i === chain.length - 1 ? '<li class="breadcrumb-item active" aria-current="page"><span class="t44">' + esc(folderName(c)) + '</span></li>' : '<li class="breadcrumb-item"><a href="#/drive/' + c + '" class="t44">' + esc(folderName(c)) + '</a></li>'; }).join('') + '</ol>';
  }
  crumbs.chain = function (pid) { return { mgmt: ['root', 'cert', 'mgmt'], 'mgmt-approval': ['root', 'cert', 'mgmt', 'mgmt-approval'] }[pid] || ['root']; };
  function driveSide(cur) {
    var s = S(), q = s.admin.policy.quota;
    var tree = DRIVE_TREE.map(function (t) {
      var kids = (s.drive.userFolders || []).filter(function (u) { return u.parent === t[0]; }).map(function (u) { return [u.id, u.name, t[2] + 1]; });
      return [t].concat(kids);
    }).reduce(function (a, b) { return a.concat(b); }, []);
    return '<div><button type="button" class="btn btn-primary d-none d-sm-block w-100" data-action="upload">' + ic('upload') + '업로드</button></div>' +
      '<div class="mt-3 nav nav-vertical nav-pills">' + navPill('#/drive/my', 'user', '내 드라이브', 0, cur === 'my', ' data-folder="my"') + navPill('#/drive/shared', 'share', '나에게 공유된 폴더', 0, cur === 'shared', ' data-folder="shared"') + '</div>' +
      '<div class="mt-3"><h6 class="subheader">부서 문서함</h6><div class="mt-2 nav nav-vertical nav-pills">' +
      tree.map(function (t) { return '<a href="#/drive/' + t[0] + '" class="nav-link' + (cur === t[0] ? ' active' : '') + '" data-folder="' + t[0] + '" style="padding-inline-start:' + (12 + t[2] * 14) + 'px"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + ic(t[2] === 3 || t[0].indexOf('u-') === 0 ? 'folder' : t[2] ? 'folders' : 'building') + '<span class="bold-reserve" data-text="' + esc(t[1]) + '"><span>' + esc(t[1]) + '</span></span>' + (t[0] === 'mgmt-approval' ? '<span class="badge bg-green-lt ms-auto" title="조직도 연동 자동 생성">자동</span>' : '') + '</a>'; }).join('') + '</div></div>' +
      '<div class="mt-3 nav nav-vertical nav-pills">' + ['public', 'tft', 'export', 'trash'].map(function (k) { return navPill('#/drive/' + k, SPECIAL[k][0], SPECIAL[k][1], k === 'export' ? s.drive.exports.length : k === 'trash' ? s.drive.trash.length : 0, cur === k, ' data-folder="' + k + '"'); }).join('') + '</div>' +
      '<div class="mt-4"><h6 class="subheader">저장 공간</h6><div class="progress my-2"><div class="progress-bar" style="width:' + Math.round(312 / q.team * 100) + '%" role="progressbar" aria-label="팀 저장 공간 사용률"></div></div><p class="text-secondary mb-1" data-testid="team-quota">팀 312GB / ' + q.team + 'GB</p><p class="text-secondary mb-0">개인 24.8GB / ' + q.personal + 'GB</p></div>';
  }
  function filesIn(id) {
    var s = S(), q = (App.ui.driveQ || '').trim();
    if (q) return s.drive.files.filter(function (f) { return f.name.indexOf(q) >= 0 && f.perm !== '목록'; });
    return s.drive.files.filter(function (f) { return f.folder === id; });
  }
  function subFolders(id) {
    var s = S();
    var base = DRIVE_TREE.filter(function (t, i) { var c = crumbs.chainOf(t[0]); return c && c[c.length - 2] === id; }).map(function (t) { return { id: t[0], name: t[1], auto: t[0] === 'mgmt-approval' }; });
    return base.concat((s.drive.userFolders || []).filter(function (u) { return u.parent === id; }).map(function (u) { return { id: u.id, name: u.name }; }));
  }
  crumbs.chainOf = function (id) { return { root: ['root'], cert: ['root', 'cert'], mgmt: ['root', 'cert', 'mgmt'], 'mgmt-approval': ['root', 'cert', 'mgmt', 'mgmt-approval'], 'mgmt-contract': ['root', 'cert', 'mgmt', 'mgmt-contract'], 'mgmt-budget': ['root', 'cert', 'mgmt', 'mgmt-budget'], 'cert-audit': ['root', 'cert', 'cert-audit'], edu: ['root', 'edu'], plan: ['root', 'plan'] }[id]; };
  function folderRow(f) {
    var off = S().drive.inheritOff[f.id];
    return '<tr data-row data-folder-row="' + f.id + '"><td class="w-1"><span class="d-inline-block" style="width:16px"></span></td><td class="name-cell"><a href="#/drive/' + f.id + '" class="link-row text-body">' + ic('folder-filled', 'me-2 text-yellow') + '<span class="fw-medium">' + esc(f.name) + '</span>&nbsp;<span class="text-secondary">(폴더)</span>' + (f.auto ? '<span class="text-secondary">&nbsp;· 조직도 연동</span>' : '') + (off ? '<span class="badge bg-orange-lt ms-2">상속 해제</span>' : '') + '</a></td><td class="text-secondary d-none d-md-table-cell">—</td><td class="text-secondary d-none d-sm-table-cell">' + (f.auto ? '자동 생성' : '—') + '</td><td class="text-secondary d-none d-lg-table-cell">—</td><td class="text-secondary d-none d-lg-table-cell">' + (f.auto ? '읽기 (결재 완료 시 자동 저장)' : '상속') + '</td></tr>';
  }
  function fileRow(f, showFolder) {
    return '<tr data-row data-file="' + esc(f.name) + '"><td class="w-1">' + cb({ label: f.name + ' 선택', attrs: ' data-fpick="' + f.id + '"' }) + '</td>' +
      '<td class="name-cell"><button type="button" class="link-row text-body border-0 bg-transparent p-0 text-start" data-action="file-open" data-id="' + f.id + '">' + App.fileIcon(f.type) + '<span class="ms-2">' + esc(f.name) + '</span>' + (f.fresh ? '<span class="badge bg-green-lt ms-2">자동 저장</span>' : '') + (showFolder ? '<span class="text-secondary ms-2 small">· ' + esc(folderName(f.folder)) + '</span>' : '') + '</button></td>' +
      '<td class="text-secondary d-none d-md-table-cell">v' + f.ver + '</td><td class="text-secondary d-none d-sm-table-cell">' + f.date + '</td><td class="text-secondary d-none d-lg-table-cell">' + f.size + '</td><td class="text-secondary d-none d-lg-table-cell">' + esc(f.perm) + (f.owner && P[f.owner] && (S().drive.files.indexOf(f) >= 0) && f.folder === 'shared' ? ' · ' + P[f.owner].name + ' 공유' : '') + '</td></tr>';
  }
  function driveToolbar(cur) {
    var locked = cur === 'public';
    return '<div class="card-body"><div class="d-flex flex-wrap align-items-center gap-2">' + sideToggle.replace('함 목록 열기', '문서함 목록 열기') +
      '<div class="btn-group" role="group"><button type="button" class="btn btn-icon" data-action="folder-new" aria-label="새 폴더" title="새 폴더"' + (locked || SPECIAL[cur] && cur !== 'my' ? ' disabled' : '') + '>' + ic('folder-plus') + '</button>' +
      '<button type="button" class="btn btn-icon" data-action="acl-open" aria-label="권한" title="폴더 권한">' + ic('lock') + '</button>' +
      '<button type="button" class="btn btn-icon" data-action="export-open" aria-label="반출 신청" title="반출 신청">' + ic('file-export') + '</button>' +
      '<button type="button" class="btn btn-icon" data-action="file-delete" aria-label="삭제" title="' + (locked ? '삭제 권한: 총무팀 문서 관리자' : '삭제') + '"' + (locked ? ' disabled' : '') + '>' + ic('trash') + '</button></div>' +
      '<div class="input-icon" style="max-width:240px"><span class="input-icon-addon">' + ic('search') + '</span><input type="search" class="form-control" placeholder="문서 검색" aria-label="문서 검색" value="' + esc(App.ui.driveQ || '') + '" data-input="drive-search"></div>' +
      (cur === 'tft' ? '<button type="button" class="btn" data-action="share-req">' + ic('users-plus') + '공유 폴더 신청</button>' : '') +
      '<button type="button" class="btn ms-auto" data-action="pc-drive">' + ic('device-desktop') + 'PC 드라이브</button></div>' +
      (locked ? '<div class="text-secondary small mt-2">' + ic('lock', 'me-1') + '이 문서함의 파일 이동·삭제는 권한자만 할 수 있습니다 — 삭제 권한: 총무팀 문서 관리자</div>' : '') + '</div>';
  }
  function tableWrap(rows, head) {
    return '<div class="table-responsive"><table class="table card-table table-vcenter drive-table"><thead><tr>' + (head || '<th class="w-1"></th><th>이름</th><th class="d-none d-md-table-cell">버전</th><th class="d-none d-sm-table-cell">수정일</th><th class="d-none d-lg-table-cell">크기</th><th class="d-none d-lg-table-cell">권한</th>') + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function emptyRow(cols, q) { return '<tr><td colspan="' + cols + '"><div class="empty py-4"><p class="empty-title">조건에 맞는 문서가 없습니다</p>' + (q ? '<div class="empty-action"><button type="button" class="btn" data-action="drive-clear">검색어 지우기</button></div>' : '<p class="empty-subtitle text-secondary">파일을 업로드하거나 다른 폴더를 선택하세요.</p>') + '</div></td></tr>'; }
  function drivePage(cur) {
    var s = S(), q = (App.ui.driveQ || '').trim(), list;
    if (cur === 'export') {
      list = driveToolbar(cur) + '<div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>신청 번호</th><th>파일</th><th class="d-none d-md-table-cell">방식</th><th class="d-none d-lg-table-cell">수신</th><th>상태</th><th></th></tr></thead><tbody>' +
        s.drive.exports.map(function (x, i) { return '<tr data-row data-export="' + x.id + '"><td class="text-secondary">' + x.id + '</td><td>' + esc(x.file) + '</td><td class="text-secondary d-none d-md-table-cell">' + esc(x.mode) + '</td><td class="text-secondary d-none d-lg-table-cell">' + esc(x.to) + '</td><td><span class="status-text ' + (x.status === '1회 다운로드 가능' ? 'st-progress' : x.status === '사용 완료' || x.status === '사후 승인 완료' ? 'st-done' : 'st-wait') + '" data-export-status>' + esc(x.status) + '</span></td><td class="text-end">' + (x.status === '1회 다운로드 가능' ? '<button type="button" class="btn btn-sm btn-primary" data-action="export-download" data-i="' + i + '">' + ic('download') + '다운로드(1회)</button>' : '') + '</td></tr>'; }).join('') +
        '</tbody></table></div><div class="card-footer text-secondary">선결재(USB)는 승인 뒤 1회만 다운로드할 수 있고, 후결재(메일 첨부)는 사후 승인과 이력이 남습니다.</div>';
    } else if (cur === 'trash') {
      list = driveToolbar(cur) + '<div class="alert alert-info m-3 mt-0">' + ic('info-circle', 'me-1') + '휴지통의 파일은 ' + s.admin.policy.trashDays + '일 후 자동 삭제됩니다.</div>' +
        tableWrap(s.drive.trash.length ? s.drive.trash.map(function (f, i) { return '<tr data-row><td class="w-1">' + App.fileIcon(f.type) + '</td><td class="name-cell">' + esc(f.name) + '<div class="small text-secondary">원래 위치: ' + esc(folderName(f.folder)) + '</div></td><td class="text-secondary d-none d-md-table-cell">' + f.deleted + ' 삭제</td><td class="text-end" colspan="3"><button type="button" class="btn btn-sm" data-action="trash-restore" data-i="' + i + '">' + ic('restore') + '복원</button></td></tr>'; }).join('') : emptyRow(6), '<th class="w-1"></th><th>이름</th><th class="d-none d-md-table-cell">삭제일</th><th colspan="3"></th>');
    } else {
      var sub = q ? [] : subFolders(cur), files = filesIn(cur);
      var pinned = sub.filter(function (f) { return f.auto; }), rest = sub.filter(function (f) { return !f.auto; });
      var rows = pinned.map(folderRow).join('') + files.map(function (f) { return fileRow(f, !!q || cur === 'shared'); }).join('') + rest.map(folderRow).join('');
      list = driveToolbar(cur) + (q ? '<div class="px-3 pb-2 text-secondary">\'' + esc(q) + '\' 검색 결과 ' + files.length + '건 · 권한 있는 문서만 표시</div>' : '') + tableWrap(rows || emptyRow(6, q)) +
        (cur === 'tft' ? '<div class="card-body border-top"><h3 class="card-title">공유 현황</h3><div class="table-responsive"><table class="table table-vcenter"><thead><tr><th>공유 폴더</th><th>참여 부서</th><th>기간</th><th>상태</th></tr></thead><tbody>' + s.drive.shareReq.map(function (r) { return '<tr data-row><td>' + esc(r.name) + '</td><td class="text-secondary">' + esc(r.depts) + '</td><td class="text-secondary">' + esc(r.period) + '</td><td><span class="status-text ' + (r.status === '승인' ? 'st-done' : 'st-wait') + '">' + r.status + '</span></td></tr>'; }).join('') + '</tbody></table></div></div>' : '');
    }
    var sub2 = SPECIAL[cur] ? '<ol class="breadcrumb" aria-label="현재 위치"><li class="breadcrumb-item active" aria-current="page"><span class="t44">' + esc(SPECIAL[cur][1]) + '</span></li></ol>' : crumbs(cur);
    return { html: App.page({ title: App.L('drive', '문서관리'), sub: sub2 }, twoPane(driveSide(cur), list, '문서함')), nav: 'drive', title: '문서관리' };
  }
  App.route(/^\/drive$/, function () { return drivePage('mgmt'); });
  App.route(/^\/drive\/([a-z0-9-]+)$/, function (id) { return drivePage(id); });
  App.driveCur = function () { var m = location.hash.match(/^#\/drive\/([a-z0-9-]+)/); return m ? m[1] : 'mgmt'; };
  App.action('drive-search', function (el) {
    App.ui.driveQ = el.value; var pos = el.selectionStart; App.render();
    var n = document.querySelector('[data-input=drive-search]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} }
  });
  App.action('drive-clear', function () { App.ui.driveQ = ''; App.render(); });
  function findFile(id) { return S().drive.files.filter(function (f) { return f.id === id; })[0]; }

  // 파일 미리보기(모달: 미리보기·버전·정보)
  function previewBody(f) {
    var wm = '<div class="wm" aria-hidden="true">' + new Array(7).join('<span>김서연 · 2026-12-08 ' + NOW.slice(-5) + '</span>') + '</div>';
    if (f.type === 'jpg') return '<div class="preview-box"><img src="assets/img/drive-preview-event.webp" alt="2026 하반기 교육 현장 사진" style="width:100%;aspect-ratio:4/3;object-fit:cover;display:block">' + wm + '</div>';
    if (f.type === 'xlsx') return '<div class="preview-box"><div class="p-3"><table class="table table-sm table-bordered mb-0"><thead><tr><th>항목</th><th class="text-end">예산</th><th class="text-end">집행</th><th class="text-end">비율</th></tr></thead><tbody><tr><td>인건비</td><td class="text-end">412,000,000</td><td class="text-end">389,200,000</td><td class="text-end">94%</td></tr><tr><td>사업비</td><td class="text-end">156,000,000</td><td class="text-end">121,400,000</td><td class="text-end">78%</td></tr><tr><td>운영비</td><td class="text-end">48,000,000</td><td class="text-end">41,300,000</td><td class="text-end">86%</td></tr></tbody></table></div>' + wm + '</div>';
    return '<div class="preview-box"><div class="doc-page"><h4>' + esc(f.name.replace(/\.[a-z]+$/, '')) + '</h4><p>1. 목적: 본 문서는 ' + esc(f.name.replace(/\.[a-z]+$/, '')) + '에 관한 내용을 정리한 것이다.</p><p>2. 주요 내용: 기안 부서 경영지원팀, 결재 완료 후 자동 보관 대상.</p><p>3. 보존 기간: 5년 (문서관리규정 제14조)</p><p class="text-secondary">— ' + (f.type || '').toUpperCase() + ' 웹 미리보기 (첫 쪽) —</p></div>' + wm + '</div>';
  }
  App.openPreview = function (f, tab) {
    tab = tab || 'view';
    var vers = (S().drive.versions[f.id] || [{ v: f.ver, date: f.date, by: (P[f.owner] || { name: '시스템' }).name, note: '현재 버전' }]);
    var locked = f.locked;
    var tabs = [['view', '미리보기'], ['ver', '버전'], ['info', '정보·권한']];
    App.modal({ title: f.name, size: 'lg', body:
      '<div class="d-flex align-items-center gap-2 mb-3"><span class="badge bg-blue-lt text-uppercase">' + esc(f.type) + '</span><span class="text-secondary">v' + f.ver + ' · ' + f.size + ' · ' + f.date + '</span></div>' +
      '<ul class="nav nav-tabs mb-3" role="tablist">' + tabs.map(function (t) { return '<li class="nav-item" role="presentation"><button type="button" class="nav-link' + (tab === t[0] ? ' active' : '') + '" role="tab" aria-selected="' + (tab === t[0]) + '" data-action="pv-tab" data-tab="' + t[0] + '" data-id="' + f.id + '"><span class="bold-reserve" data-text="' + t[1] + '"><span>' + t[1] + '</span></span></button></li>'; }).join('') + '</ul>' +
      (tab === 'view' ? previewBody(f) + '<div class="form-hint mt-2">' + ic('shield-lock', 'me-1') + '열람자·일시 워터마크가 표시되며, 캡처·인쇄는 보안 정책에 따라 통제됩니다.</div>' : '') +
      (tab === 'ver' ? '<div class="table-responsive"><table class="table table-vcenter"><thead><tr><th>버전</th><th>일시</th><th>작성</th><th>메모</th><th></th></tr></thead><tbody>' + vers.map(function (v, i) { return '<tr data-row data-ver="' + v.v + '"><td>v' + v.v + (i === 0 ? ' <span class="badge bg-green-lt">현재</span>' : '') + '</td><td class="text-secondary">' + v.date + '</td><td>' + esc(v.by) + '</td><td class="text-secondary">' + esc(v.note) + '</td><td class="text-end">' + (i ? '<button type="button" class="btn btn-sm" data-action="ver-restore" data-id="' + f.id + '" data-v="' + v.v + '">복원</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
      (tab === 'info' ? '<dl class="row mb-0"><dt class="col-4">위치</dt><dd class="col-8">' + esc(folderName(f.folder)) + '</dd><dt class="col-4">소유자</dt><dd class="col-8">' + esc((P[f.owner] || { name: '시스템(자동 저장)' }).name) + '</dd><dt class="col-4">내 권한</dt><dd class="col-8">' + esc(f.perm) + '</dd><dt class="col-4">삭제</dt><dd class="col-8">' + (locked ? '<span class="text-secondary">불가 — 삭제 권한: 총무팀 문서 관리자</span>' : '가능 (휴지통 ' + S().admin.policy.trashDays + '일 보관)') + '</dd></dl>' : ''),
      footer: '<button type="button" class="btn" data-action="file-download" data-id="' + (f.id || '') + '">' + ic('download') + '다운로드</button>' +
        (f.id ? '<button type="button" class="btn" data-action="file-delete" data-id="' + f.id + '"' + (locked ? ' disabled title="삭제 권한: 총무팀 문서 관리자"' : '') + '>' + ic('trash') + '삭제</button><button type="button" class="btn btn-primary" data-action="export-open" data-id="' + f.id + '">' + ic('file-export') + '반출 신청</button>' : '<button type="button" class="btn btn-primary" data-bs-dismiss="modal">닫기</button>') });
    S().admin.logs.doc.unshift({ t: nowTime() + ':10', lv: '정보', who: '김서연', what: '열람 — ' + f.name, kind: '열람' }); App.save();
  };
  App.action('file-open', function (el) { App.openPreview(findFile(el.dataset.id)); });
  App.action('pv-tab', function (el) { var f = findFile(el.dataset.id); App.forceClose(); setTimeout(function () { App.openPreview(f, el.dataset.tab); }, 320); });
  App.action('ver-restore', function (el) {
    var f = findFile(el.dataset.id), s = S(), vs = s.drive.versions[f.id] || (s.drive.versions[f.id] = [{ v: f.ver, date: f.date, by: '김서연', note: '현재' }]);
    f.ver = vs[0].v + 1; vs.unshift({ v: f.ver, date: nowTime().replace('12월 8일', '2026-12-08'), by: '김서연', note: 'v' + el.dataset.v + ' 복원본' }); f.date = '2026-12-08';
    App.save(); App.forceClose(); setTimeout(function () { App.openPreview(f, 'ver'); App.render(); }, 320); App.toast('v' + el.dataset.v + '을 복원했습니다. 현재 버전 v' + f.ver);
  });
  App.action('file-download', function (el) { var f = findFile(el.dataset.id); App.toast((f ? f.name : '파일') + ' 다운로드(워터마크 포함)'); if (f) { S().admin.logs.doc.unshift({ t: nowTime() + ':20', lv: '정보', who: '김서연', what: '다운로드 — ' + f.name, kind: '다운로드' }); App.save(); } });
  App.action('file-delete', function (el) {
    var id = el.dataset.id || (document.querySelector('[data-fpick]:checked') || {}).dataset && document.querySelector('[data-fpick]:checked').dataset.fpick;
    if (!id) return App.toast('삭제할 파일을 선택하세요.', 'error');
    var f = findFile(id); if (f.locked) return App.toast('삭제 권한: 총무팀 문서 관리자', 'error');
    App.forceClose();
    setTimeout(function () {
      App.modal({ title: '파일 삭제', body: '<p><strong>' + esc(f.name) + '</strong>을(를) 휴지통으로 옮깁니다(' + S().admin.policy.trashDays + '일 보관).</p>', footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-danger" data-action="file-delete-ok" data-id="' + f.id + '">휴지통으로 이동</button>' });
    }, 320);
  });
  App.action('file-delete-ok', function (el) {
    var s = S(), f = findFile(el.dataset.id); s.drive.files.splice(s.drive.files.indexOf(f), 1); f.deleted = '2026-12-08'; s.drive.trash.unshift(f);
    s.admin.logs.doc.unshift({ t: nowTime() + ':30', lv: '정보', who: '김서연', what: '삭제(휴지통) — ' + f.name, kind: '삭제' });
    App.save(); App.forceClose(); App.render(); App.toast('휴지통으로 옮겼습니다.');
  });
  App.action('trash-restore', function (el) {
    var s = S(), f = s.drive.trash.splice(+el.dataset.i, 1)[0]; delete f.deleted; s.drive.files.push(f); App.save(); App.render(); App.toast(f.name + '을 원래 폴더(' + folderName(f.folder) + ')로 복원했습니다.');
  });
  App.action('upload', function () {
    var cur = App.driveCur();
    App.modal({ title: '업로드', body: '<p class="text-secondary">위치: ' + esc(folderName(SPECIAL[cur] && cur !== 'my' ? 'mgmt' : cur)) + '</p><label class="form-label" for="up-name">파일</label><select class="form-select" id="up-name"><option>12월 팀 회의록.hwp</option><option>교육 만족도 결과.xlsx</option><option>보수교육 안내문.pdf</option></select><div class="form-hint mt-2">대용량(2GB 이하)·한글·오피스 파일을 바로 올릴 수 있습니다(샘플).</div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="upload-ok">올리기</button>' });
  });
  App.action('upload-ok', function () {
    var cur = App.driveCur(), folder = SPECIAL[cur] && cur !== 'my' ? 'mgmt' : cur, name = document.getElementById('up-name').value;
    S().drive.files.unshift({ id: 'up' + Date.now(), folder: folder, name: name, type: name.split('.').pop(), ver: 1, date: '2026-12-08', size: '128KB', perm: '읽기·쓰기', owner: 'kim' });
    App.save(); App.forceClose(); App.go('#/drive/' + folder); App.toast(name + ' 업로드 완료');
  });
  App.action('folder-new', function () {
    App.modal({ title: '새 폴더', body: '<label class="form-label required" for="nf-name">폴더 이름</label><input class="form-control" id="nf-name" placeholder="예: 2027 교육 계획"><div class="invalid-feedback">폴더 이름을 입력하세요</div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="folder-new-ok">만들기</button>' });
  });
  App.action('folder-new-ok', function () {
    var n = document.getElementById('nf-name'); if (!n.value.trim()) { n.classList.add('is-invalid'); return; }
    var s = S(); s.drive.userFolders = s.drive.userFolders || []; var id = 'u-' + Date.now().toString(36);
    s.drive.userFolders.push({ id: id, name: n.value.trim(), parent: App.driveCur() }); App.save(); App.forceClose(); App.render(); App.toast('폴더를 만들었습니다.');
  });
  App.action('pc-drive', function () {
    var sy = S().drive.sync;
    App.modal({ title: 'PC 드라이브 연결', body: '<div class="d-flex align-items-center gap-3 mb-3"><span class="avatar avatar-lg bg-green-lt">' + ic('device-desktop') + '</span><div><div class="fw-medium">연결됨 · Z: 결온 드라이브</div><div class="text-secondary">탐색기에서 한글·오피스 파일을 바로 열고 저장합니다.</div></div></div>' +
      '<dl class="row"><dt class="col-5">마지막 동기화</dt><dd class="col-7" id="sync-last">' + sy.last + '</dd><dt class="col-5">오프라인 편집 대기</dt><dd class="col-7"><span id="sync-pending">' + sy.pending + '</span>건</dd><dt class="col-5">USB·로컬 저장</dt><dd class="col-7">차단 (보안 정책)</dd></dl>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">닫기</button><button type="button" class="btn btn-primary" data-action="pc-sync">' + ic('refresh') + '지금 동기화</button>' });
  });
  App.action('pc-sync', function () { var sy = S().drive.sync; sy.pending = 0; sy.last = nowTime(); App.save(); document.getElementById('sync-pending').textContent = '0'; document.getElementById('sync-last').textContent = sy.last; App.toast('동기화를 마쳤습니다. 대기 0건'); });
  App.action('share-req', function () {
    App.modal({ title: '공유 폴더(TFT) 신청', guard: true, body: '<div class="mb-3"><label class="form-label required" for="sr-name">폴더 이름</label><input class="form-control" id="sr-name" placeholder="예: 2027 교육과정 개편 TFT"><div class="invalid-feedback">폴더 이름을 입력하세요</div></div><div class="mb-3"><label class="form-label" for="sr-depts">참여 부서</label><input class="form-control" id="sr-depts" value="경영지원팀 · 교육개발팀"></div><div class="row g-2"><div class="col"><label class="form-label" for="sr-from">시작</label><input type="date" class="form-control" id="sr-from" value="2026-12-15"></div><div class="col"><label class="form-label" for="sr-to">종료</label><input type="date" class="form-control" id="sr-to" value="2027-06-30"></div></div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="share-req-ok">신청</button>' });
  });
  App.action('share-req-ok', function () {
    var n = document.getElementById('sr-name'); if (!n.value.trim()) { n.classList.add('is-invalid'); return; }
    S().drive.shareReq.unshift({ name: n.value.trim(), depts: document.getElementById('sr-depts').value, period: document.getElementById('sr-from').value + ' ~ ' + document.getElementById('sr-to').value, status: '승인 대기' });
    App.save(); App.forceClose(); App.render(); App.toast('공유 폴더를 신청했습니다(승인 대기).');
  });
  // 권한
  App.action('acl-open', function () {
    var cur = App.driveCur(), s = S(), acl = s.drive.acl[cur] || (s.drive.acl[cur] = [{ who: folderName(cur) + ' 구성원', perm: ['목록', '읽기'], inherit: true, until: '' }]);
    var perms = ['목록', '읽기', '쓰기', '다운로드'];
    App.modal({ title: '폴더 권한 · ' + folderName(cur), size: 'lg', body:
      '<div class="table-responsive"><table class="table table-vcenter"><thead><tr><th>대상</th>' + perms.map(function (p) { return '<th class="text-center">' + p + '</th>'; }).join('') + '<th>만료일</th></tr></thead><tbody id="acl-rows">' +
      acl.map(function (a, i) { return '<tr data-acl="' + i + '"><td>' + esc(a.who) + '</td>' + perms.map(function (p) { return '<td class="text-center">' + cb({ label: a.who + ' ' + p, checked: a.perm.indexOf(p) >= 0, attrs: ' data-perm="' + p + '"' }) + '</td>'; }).join('') + '<td><input type="date" class="form-control" value="' + (a.until || '') + '" aria-label="만료일" data-until></td></tr>'; }).join('') +
      '</tbody></table></div><div class="row g-2 align-items-end"><div class="col"><label class="form-label" for="acl-add">사용자 추가</label><select class="form-select" id="acl-add"><option>윤서준 원장</option><option>송민재 팀장</option><option>홍다인</option><option>오태윤 팀장</option></select></div><div class="col-auto"><button type="button" class="btn" data-action="acl-add">추가</button></div></div>' +
      '<div class="check-line mt-3">' + cb({ sw: true, label: '상위 폴더 권한 상속 해제', checked: !!s.drive.inheritOff[cur], attrs: ' id="acl-inherit"' }) + '<span>상위 폴더 권한 상속 해제</span></div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="acl-save">저장</button>' });
  });
  App.action('acl-add', function () {
    var who = document.getElementById('acl-add').value, tb = document.getElementById('acl-rows'), i = tb.children.length;
    tb.insertAdjacentHTML('beforeend', '<tr data-acl="' + i + '" data-who="' + esc(who) + '"><td>' + esc(who) + '</td>' + ['목록', '읽기', '쓰기', '다운로드'].map(function (p) { return '<td class="text-center">' + cb({ label: who + ' ' + p, checked: p === '목록' || p === '읽기', attrs: ' data-perm="' + p + '"' }) + '</td>'; }).join('') + '<td><input type="date" class="form-control" value="2027-03-31" aria-label="만료일" data-until></td></tr>');
  });
  App.action('acl-save', function () {
    var cur = App.driveCur(), s = S(), acl = s.drive.acl[cur];
    Array.prototype.forEach.call(document.querySelectorAll('#acl-rows tr'), function (tr, i) {
      var row = acl[i] || (acl[i] = { who: tr.dataset.who, perm: [], inherit: false });
      row.perm = Array.prototype.filter.call(tr.querySelectorAll('[data-perm]'), function (x) { return x.checked; }).map(function (x) { return x.dataset.perm; });
      row.until = tr.querySelector('[data-until]').value;
    });
    s.drive.inheritOff[cur] = document.getElementById('acl-inherit').checked;
    s.admin.logs.doc.unshift({ t: nowTime() + ':40', lv: '경고', who: '김서연', what: '권한 변경 — ' + folderName(cur) + (s.drive.inheritOff[cur] ? ' (상속 해제)' : ''), kind: '권한 변경' });
    App.save(); App.forceClose(); App.render(); App.toast('권한을 저장했습니다.');
  });
  // 반출
  App.action('export-open', function (el) {
    var id = el.dataset.id || (document.querySelector('[data-fpick]:checked') ? document.querySelector('[data-fpick]:checked').dataset.fpick : null);
    var f = id ? findFile(id) : null;
    if (!f) return App.toast('반출할 파일을 먼저 선택하세요.', 'error');
    App.forceClose();
    setTimeout(function () {
      App.modal({ title: '반출 신청', size: 'lg', guard: true, body:
        '<p class="mb-3">' + App.fileIcon(f.type) + ' <strong>' + esc(f.name) + '</strong></p>' +
        '<div class="mb-3"><div class="form-label">반출 방식</div><div class="form-selectgroup form-selectgroup-boxes d-flex flex-column flex-md-row gap-2">' +
        '<label class="form-selectgroup-item flex-fill"><input type="radio" name="ex-mode" value="선결재 · USB" class="form-selectgroup-input" checked><span class="form-selectgroup-label d-flex align-items-center p-3" style="min-height:44px"><span class="me-3"><span class="form-selectgroup-check"></span></span><span><strong>선결재 · USB</strong><span class="d-block text-secondary">승인 뒤 1회 다운로드</span></span></span></label>' +
        '<label class="form-selectgroup-item flex-fill"><input type="radio" name="ex-mode" value="후결재 · 메일 첨부" class="form-selectgroup-input"><span class="form-selectgroup-label d-flex align-items-center p-3" style="min-height:44px"><span class="me-3"><span class="form-selectgroup-check"></span></span><span><strong>후결재 · 메일 첨부</strong><span class="d-block text-secondary">발송 후 사후 승인·기록</span></span></span></label></div></div>' +
        '<div class="row g-3"><div class="col-md-6"><label class="form-label required" for="ex-to">수신자</label><input class="form-control" id="ex-to" placeholder="예: 홍길동 심사위원"><div class="invalid-feedback">수신자를 입력하세요</div></div>' +
        '<div class="col-md-6"><label class="form-label required" for="ex-org">수신처</label><input class="form-control" id="ex-org" placeholder="예: 가온인정센터(샘플)"><div class="invalid-feedback">수신처를 입력하세요</div></div>' +
        '<div class="col-12"><label class="form-label required" for="ex-why">사유</label><textarea class="form-control" id="ex-why" rows="2" placeholder="반출 목적을 적어 주세요"></textarea><div class="invalid-feedback">사유를 입력하세요</div></div></div>' +
        '<div class="card card-sm bg-surface-secondary mt-3"><div class="card-body"><span class="fw-medium me-2">결재선</span>' + roleBadge('기안') + ' 김서연 ' + ic('chevron-right', 'text-secondary') + ' ' + roleBadge('전결') + ' 김서연 팀장<div class="form-hint mt-1">' + ic('scale', 'me-1') + '문서 반출 규정 제4조 — 부서 문서 반출: 팀장 승인 (본인 소속 팀장 전결)</div></div></div>',
        footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="export-submit" data-id="' + f.id + '">' + ic('send') + '신청</button>' });
    }, 320);
  });
  App.action('export-submit', function (el) {
    var f = findFile(el.dataset.id), bad = false;
    ['ex-to', 'ex-org', 'ex-why'].forEach(function (k) { var x = document.getElementById(k); if (!x.value.trim()) { x.classList.add('is-invalid'); bad = true; } else x.classList.remove('is-invalid'); });
    if (bad) { var first = document.querySelector('.modal .is-invalid'); if (first) first.focus(); return; }
    var s = S(), mode = document.querySelector('[name=ex-mode]:checked').value, id = 'EX-2026-0' + (32 + s.drive.exports.length);
    s.drive.exports.unshift({ id: id, file: f.name, mode: mode, to: document.getElementById('ex-to').value.trim() + ' · ' + document.getElementById('ex-org').value.trim(), status: mode.indexOf('선결재') === 0 ? '1회 다운로드 가능' : '발송 · 사후 승인 대기', date: '2026-12-08', by: '김서연', why: document.getElementById('ex-why').value.trim() });
    s.admin.logs.doc.unshift({ t: nowTime() + ':50', lv: '경고', who: '김서연', what: '반출 신청 — ' + f.name + ' (' + mode + ', 수신: ' + document.getElementById('ex-org').value.trim() + ')', kind: '반출' });
    App.save(); App.forceClose(); App.go('#/drive/export'); App.toast(mode.indexOf('선결재') === 0 ? '팀장 전결로 승인되었습니다. 반출 문서함에서 1회 다운로드할 수 있습니다.' : '메일 첨부로 발송했습니다. 사후 승인 대기입니다.');
  });
  App.action('export-download', function (el) {
    var s = S(), x = s.drive.exports[+el.dataset.i]; x.status = '사용 완료';
    s.admin.logs.doc.unshift({ t: nowTime() + ':55', lv: '정보', who: '김서연', what: '반출 파일 다운로드(1회) — ' + x.file, kind: '반출' });
    App.save(); App.render(); App.toast('1회 다운로드를 사용했습니다. 상태: 사용 완료');
  });
})(window);
