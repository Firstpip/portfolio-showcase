/* 결온 그룹웨어 — 공통 틀(헤더·상단 메뉴·바닥글·로그인), 해시 라우터, 모달·토스트, 다국어(메뉴·제목) */
(function (root) {
  'use strict';
  var Store = root.Store, P = Store.PEOPLE;

  // ── 도우미 ──
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function won(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function ic(name, cls) { return '<i class="ti ti-' + name + (cls ? ' ' + cls : '') + '" aria-hidden="true"></i>'; }
  function av(key, size, extra) {
    var p = P[key] || { name: key };
    var cls = 'avatar' + (size ? ' avatar-' + size : '') + (extra ? ' ' + extra : '');
    if (p.img) return '<span class="' + cls + '" style="background-image:url(' + Store.IMG + p.img + '.webp)" role="img" aria-label="' + esc(p.name) + '"></span>';
    return '<span class="' + cls + '" aria-hidden="true">' + esc((p.name || '?').slice(0, 1)) + '</span>';
  }
  function avImg(img, size) { return '<span class="avatar' + (size ? ' avatar-' + size : '') + '" style="background-image:url(' + Store.IMG + img + '.webp)" aria-hidden="true"></span>'; }
  function cb(opts) { // 44px 체크박스·스위치
    opts = opts || {};
    return '<label class="cb44' + (opts.sw ? ' sw' : '') + '"><input type="checkbox" class="cb-real"' + (opts.checked ? ' checked' : '') + (opts.attrs || '') + ' aria-label="' + esc(opts.label || '선택') + '"><span class="' + (opts.sw ? 'sw-fake' : 'form-check-input cb-fake') + '"></span></label>';
  }
  function fileIcon(t) {
    return { hwp: ic('file-text', 'text-azure'), pdf: ic('file-type-pdf', 'text-red'), xlsx: ic('file-type-xls', 'text-green'), docx: ic('file-type-doc', 'text-blue'), pptx: ic('file-type-ppt', 'text-orange'), jpg: ic('photo', 'text-purple'), txt: ic('file-text', 'text-secondary') }[t] || ic('file');
  }
  function stClass(st) { return { '결재 대기': 'st-wait', '완료': 'st-done', '진행 중': 'st-progress', '반려': 'st-reject', '결재 중': 'st-progress', '승인': 'st-done', '승인 대기': 'st-wait', '실패': 'st-reject', '성공': 'st-done' }[st] || 'st-muted'; }

  // ── 다국어(상단 메뉴·페이지 제목·헤더 문구만. 본문 샘플 데이터는 한국어 유지) ──
  var LANGS = [['ko', 'KO', '한국어'], ['en', 'EN', 'English'], ['ja', 'JA', '日本語'], ['zh-cn', '简', '简体中文'], ['zh-tw', '繁', '繁體中文']];
  var I18N = {
    en: { home: 'Home', approval: 'Approvals', drive: 'Documents', mail: 'Mail', messenger: 'Messenger', calendar: 'Calendar', booking: 'Booking', board: 'Board', org: 'Directory', hr: 'HR & Payroll', ai: 'AI Assistant',
      dashboard: 'Dashboard', corp: 'Entities', users: 'Users & Devices', roles: 'Menu Roles', policy: 'Storage Policy', 'approval-settings': 'Approval Settings', monitor: 'Integrations', logs: 'Logs & Audit', logout: 'Sign out', settings: 'My settings' },
    ja: { home: 'ホーム', approval: '電子決裁', drive: '文書管理', mail: 'メール', messenger: 'メッセンジャー', calendar: '予定', booking: '施設予約', board: '掲示板', org: '組織図', hr: '人事・給与', ai: 'AIアシスタント',
      dashboard: '運用ダッシュボード', corp: '法人・組織', users: 'ユーザー・端末', roles: 'メニュー権限', policy: '文書箱ポリシー', 'approval-settings': '決裁設定', monitor: '連携モニタリング', logs: 'ログ・監査', logout: 'ログアウト', settings: '個人設定' },
    'zh-cn': { home: '首页', approval: '电子审批', drive: '文档管理', mail: '邮件', messenger: '即时通讯', calendar: '日程', booking: '资源预约', board: '公告板', org: '组织架构', hr: '人事·薪资', ai: 'AI 助手',
      dashboard: '运营仪表板', corp: '法人·组织', users: '用户·终端', roles: '菜单权限', policy: '文档库策略', 'approval-settings': '审批设置', monitor: '集成监控', logs: '日志·审计', logout: '退出登录', settings: '个人设置' },
    'zh-tw': { home: '首頁', approval: '電子簽核', drive: '文件管理', mail: '郵件', messenger: '即時通訊', calendar: '行事曆', booking: '資源預約', board: '公告欄', org: '組織圖', hr: '人事·薪資', ai: 'AI 助理',
      dashboard: '營運儀表板', corp: '法人·組織', users: '使用者·裝置', roles: '選單權限', policy: '文件庫政策', 'approval-settings': '簽核設定', monitor: '整合監控', logs: '日誌·稽核', logout: '登出', settings: '個人設定' }
  };
  function L(key, ko) { var lang = Store.S.session.lang; return (lang !== 'ko' && I18N[lang] && I18N[lang][key]) || ko; }

  // ── 토스트(조작 요소 없음) ──
  function toast(msg, kind) {
    var stack = document.getElementById('toast-stack');
    var el = document.createElement('div');
    el.className = 'toast show';
    el.setAttribute('role', 'status');
    el.innerHTML = '<div class="toast-header">' + ic(kind === 'error' ? 'alert-circle' : 'circle-check', kind === 'error' ? 'text-danger me-2' : 'text-success me-2') + '<strong class="me-auto">' + (kind === 'error' ? '확인 필요' : '완료') + '</strong><small class="text-secondary">방금</small></div><div class="toast-body">' + esc(msg) + '</div>';
    stack.appendChild(el);
    setTimeout(function () { el.remove(); }, 2600);
  }

  // ── 모달 ──
  function modal(o) {
    var el = document.getElementById('app-modal');
    el.querySelector('.modal-dialog').className = 'modal-dialog modal-dialog-centered' + (o.size ? ' modal-' + o.size : '') + (o.scroll ? ' modal-dialog-scrollable' : '');
    el.querySelector('.modal-content').innerHTML =
      '<div class="modal-header"><h2 class="modal-title" id="app-modal-title">' + esc(o.title) + '</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="닫기"></button></div>' +
      '<div class="modal-body">' + o.body + '</div>' +
      (o.footer !== false ? '<div class="modal-footer">' + (o.footer || '<button type="button" class="btn" data-bs-dismiss="modal">닫기</button>') + '</div>' : '');
    el.dataset.guard = o.guard ? '1' : '';
    root.tabler.Modal.getOrCreateInstance(el).show();
    if (o.after) o.after(el);
    return el;
  }
  function closeModal() { var el = document.getElementById('app-modal'); var m = root.tabler.Modal.getInstance(el); if (m) m.hide(); }

  // ── 앱 ──
  var App = {
    cfg: null, routes: [], actions: {}, ui: {},
    esc: esc, won: won, ic: ic, av: av, avImg: avImg, cb: cb, fileIcon: fileIcon, stClass: stClass, L: L, toast: toast, modal: modal, closeModal: closeModal,
    get S() { return Store.S; },
    save: function () { Store.save(); },
    route: function (re, fn) { App.routes.push([re, fn]); },
    action: function (name, fn) { App.actions[name] = fn; },
    go: function (hash) { if (location.hash === hash) App.render(); else location.hash = hash; },
    pageHeader: function (o) {
      return '<div class="page-header d-print-none"><div class="container-xl"><div class="row g-2 align-items-center">' +
        (o.lead ? '<div class="col-auto">' + o.lead + '</div>' : '') +
        '<div class="col">' + (o.pre ? '<div class="page-pretitle">' + o.pre + '</div>' : '') + '<h1 class="page-title">' + o.title + '</h1>' + (o.sub ? '<div class="text-secondary mt-1">' + o.sub + '</div>' : '') + '</div>' +
        (o.actions ? '<div class="col-auto ms-auto d-print-none"><div class="btn-list">' + o.actions + '</div></div>' : '') +
        '</div></div></div>';
    },
    page: function (head, body) { return App.pageHeader(head) + '<div class="page-body"><div class="container-xl">' + body + '</div></div>'; }
  };

  function navHtml() {
    var cur = App.curNav;
    return App.cfg.nav.map(function (n) {
      var label = L(n.key, n.label);
      return '<li class="nav-item' + (cur === n.key ? ' active' : '') + '"><a class="nav-link" href="' + n.href + '" data-nav="' + n.key + '"' + (cur === n.key ? ' aria-current="page"' : '') + '>' +
        '<span class="nav-link-icon d-md-none d-lg-inline-block">' + ic(n.icon) + '</span><span class="nav-link-title bold-reserve" data-text="' + esc(label) + '"><span>' + esc(label) + '</span></span></a></li>';
    }).join('');
  }

  function headerHtml() {
    var S = Store.S, cfg = App.cfg, me = P[cfg.me];
    var unread = S.notifications.filter(function (n) { return n.unread; }).length;
    var langCode = (LANGS.filter(function (l) { return l[0] === S.session.lang; })[0] || LANGS[0])[1];
    var corpBtn = cfg.app === 'user'
      ? '<div class="dropdown"><button type="button" class="btn" data-bs-toggle="dropdown" aria-expanded="false" aria-label="소속 법인 전환">' + ic('building', 'text-blue') + esc(S.session.corp) + '</button>' +
        '<div class="dropdown-menu dropdown-menu-end"><span class="dropdown-header">소속 법인 (겸직)</span>' +
        ['새빛인증교육재단', '새빛에듀서비스'].map(function (c) { return '<button type="button" class="dropdown-item' + (S.session.corp === c ? ' active' : '') + '" data-action="corp" data-corp="' + c + '">' + c + (c === '새빛인증교육재단' ? ' · 본 소속' : ' · 겸직') + '</button>'; }).join('') + '</div></div>'
      : '<div class="dropdown"><button type="button" class="btn" data-bs-toggle="dropdown" aria-expanded="false" aria-label="관리 법인 전환">' + ic('building', 'text-blue') + esc(S.session.adminCorp) + '</button>' +
        '<div class="dropdown-menu dropdown-menu-end"><span class="dropdown-header">관리 범위</span>' +
        ['전체 법인', '새빛인증교육재단', '새빛에듀서비스', '새빛 중국법인'].map(function (c) { return '<button type="button" class="dropdown-item' + (S.session.adminCorp === c ? ' active' : '') + '" data-action="admin-corp" data-corp="' + c + '">' + c + '</button>'; }).join('') + '</div></div>';
    var notif = '<div class="nav-item dropdown d-none d-md-flex"><button type="button" class="nav-link px-0 border-0 bg-transparent" data-bs-toggle="dropdown" aria-label="알림 ' + unread + '건" data-bs-auto-close="outside" aria-expanded="false">' + ic('bell') + (unread ? '<span class="badge bg-red"></span>' : '') + '</button>' +
      '<div class="dropdown-menu dropdown-menu-arrow dropdown-menu-end dropdown-menu-card" style="width:24rem"><div class="card"><div class="card-header gap-2"><h2 class="card-title">알림</h2>' + (unread ? '<span class="badge bg-primary-lt">새 알림 ' + unread + '</span>' : '') +
      '<button type="button" class="btn btn-ghost-primary btn-sm ms-auto" data-action="notif-read">모두 읽음</button></div><div class="list-group list-group-flush list-group-hoverable">' +
      S.notifications.map(function (n) {
        var href = cfg.app === 'admin' ? 'index.html' + n.href : n.href;
        return '<a href="' + href + '" class="list-group-item list-group-item-action text-body" data-action="notif-open" data-id="' + n.id + '"><div class="row align-items-center"><div class="col-auto"><span class="avatar avatar-sm bg-' + n.color + '-lt">' + ic(n.icon) + '</span></div>' +
          '<div class="col text-truncate"><strong class="d-block">' + esc(n.title) + '</strong><div class="d-block text-secondary text-truncate mt-n1">' + esc(n.text) + '</div></div>' +
          '<div class="col-auto"><span class="text-secondary small">' + esc(n.time) + '</span> ' + (n.unread ? '<span class="status-dot status-dot-animated bg-red d-inline-block"></span><span class="visually-hidden">안 읽음</span>' : '') + '</div></div></a>';
      }).join('') + '</div></div></div></div>';
    var apps = cfg.app === 'user'
      ? [['clipboard-list', '주간 업무보고', '#/weekly'], ['forms', '설문·폼', '#/survey'], ['video', '화상회의', '#/meeting'], ['armchair', '좌석배치도', '#/seats'], ['clock', 'hiXRP 근태', '#/erp/attendance'], ['heart', 'hiXRP 경조사', '#/erp/family'], ['beach', 'hiXRP 리조트', '#/erp/resort'], ['coin', 'hiXRP 지원금', '#/erp/grant'], ['receipt', 'hiXRP 환급관리', '#/erp/refund'], ['chart-bar', 'hiXRP 통계', '#/erp/stats']]
      : [['home', '사용자 화면', 'index.html#/home'], ['file-certificate', '전자결재', 'index.html#/approval'], ['folder', '문서관리', 'index.html#/drive'], ['plug-connected', '연동 모니터링', '#/monitor'], ['logs', '로그·감사', '#/logs'], ['shield-lock', '문서함 정책', '#/policy']];
    var appMenu = '<div class="nav-item dropdown d-none d-md-flex"><button type="button" class="nav-link px-0 border-0 bg-transparent" data-bs-toggle="dropdown" aria-label="앱 메뉴" data-bs-auto-close="outside" aria-expanded="false">' + ic('apps') + '</button>' +
      '<div class="dropdown-menu dropdown-menu-arrow dropdown-menu-end dropdown-menu-card"><div class="card"><div class="card-header"><h2 class="card-title">' + (cfg.app === 'user' ? '앱 · hiXRP 바로가기' : '바로가기') + '</h2></div><div class="card-body p-2" style="width:22rem"><div class="row g-0">' +
      apps.map(function (a) { return '<div class="col-4"><a href="' + a[2] + '" class="d-flex flex-column text-center text-secondary py-2 px-2 link-hoverable rounded">' + '<span class="mx-auto mb-1">' + ic(a[0], 'text-primary') + '</span><span class="small text-body">' + a[1] + '</span></a></div>'; }).join('') +
      '</div></div></div></div></div>';
    var lang = '<div class="nav-item dropdown d-none d-md-flex"><button type="button" class="nav-link px-0 border-0 bg-transparent" data-bs-toggle="dropdown" aria-label="언어 선택" aria-expanded="false">' + langCode + '</button><div class="dropdown-menu dropdown-menu-end">' +
      LANGS.map(function (l) { return '<button type="button" class="dropdown-item' + (S.session.lang === l[0] ? ' active' : '') + '" data-action="lang" data-lang="' + l[0] + '">' + l[2] + '</button>'; }).join('') + '</div></div>';
    var user = '<div class="nav-item dropdown"><button type="button" class="nav-link d-flex lh-1 p-0 px-2 border-0 bg-transparent text-start" data-bs-toggle="dropdown" aria-label="내 계정 메뉴 (' + esc(me.name) + ')">' + av(cfg.me, 'sm') +
      '<div class="d-none d-xl-block ps-2"><div>' + esc(me.name) + '</div><div class="mt-1 small text-secondary">' + esc(cfg.app === 'user' ? me.dept + ' ' + me.title : me.title) + '</div></div></button>' +
      '<div class="dropdown-menu dropdown-menu-end dropdown-menu-arrow">' +
      (cfg.app === 'user' ? '<a href="#/settings" class="dropdown-item">' + ic('settings', 'me-2') + L('settings', '내 설정') + '</a><a href="#/hr" class="dropdown-item">' + ic('report-money', 'me-2') + '인사·급여</a>'
        : '<a href="index.html#/home" class="dropdown-item">' + ic('home', 'me-2') + '사용자 화면</a><a href="#/my-history" class="dropdown-item">' + ic('history', 'me-2') + '내 관리 이력</a>') +
      '<div class="dropdown-divider"></div><button type="button" class="dropdown-item" data-action="logout">' + ic('logout', 'me-2') + L('logout', '로그아웃') + '</button></div></div>';
    var logo = '<a href="' + cfg.home + '" class="brand-logo" aria-label="결온 ' + (cfg.app === 'user' ? '홈' : '관리자 홈') + '"><span class="mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h8"/><path d="M6 12h5"/><path d="M12 16l3 3 5-6"/></svg></span><span class="word">결온' + (cfg.app === 'admin' ? ' <span class="badge bg-blue-lt ms-1 align-middle" style="font-size:11px">관리자</span>' : '') + '</span></a>';
    return '<header class="navbar navbar-expand-md d-print-none"><div class="container-xl">' +
      '<button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbar-menu" aria-controls="navbar-menu" aria-expanded="false" aria-label="메뉴 펼치기"><span class="navbar-toggler-icon"></span></button>' +
      '<div class="navbar-brand navbar-brand-autodark pe-0 pe-md-3">' + logo + '</div>' +
      '<div class="navbar-nav flex-row order-md-last"><div class="nav-item d-none d-md-flex me-3"><div class="btn-list">' + corpBtn + '</div></div>' +
      '<div class="d-none d-md-flex me-3">' + notif + appMenu + lang + '</div>' + user + '</div>' +
      '</div></header>' +
      '<div class="navbar-expand-md"><div class="collapse navbar-collapse" id="navbar-menu"><div class="navbar"><div class="container-xl"><div class="row flex-column flex-md-row flex-fill align-items-center"><div class="col">' +
      '<nav aria-label="주 메뉴"><ul class="navbar-nav">' + navHtml() + '</ul></nav></div></div></div></div></div></div>';
  }

  function footerHtml() {
    var other = App.cfg.app === 'user' ? '<a href="admin.html#/dashboard" class="link-secondary">관리자</a>' : '<a href="index.html#/home" class="link-secondary">사용자 화면</a>';
    return '<footer class="footer footer-transparent d-print-none"><div class="container-xl"><div class="row text-center align-items-center flex-row-reverse">' +
      '<div class="col-lg-auto ms-lg-auto"><nav aria-label="바닥글"><ul class="list-inline list-inline-dots mb-0">' +
      '<li class="list-inline-item"><a href="#/help" class="link-secondary">도움말</a></li><li class="list-inline-item"><a href="#/privacy" class="link-secondary">개인정보 처리방침</a></li><li class="list-inline-item">' + other + '</li></ul></nav></div>' +
      '<div class="col-12 col-lg-auto mt-3 mt-lg-0"><ul class="list-inline list-inline-dots mb-0"><li class="list-inline-item">시연용 프로토타입 · 샘플 데이터</li><li class="list-inline-item">© 2026 결온 (가상 브랜드)</li></ul></div>' +
      '</div></div></footer>';
  }

  // ── 로그인 화면(원본 sign-in) ──
  function loginHtml() {
    var me = P[App.cfg.me];
    return '<main class="page page-center" id="content"><div class="container container-tight py-4">' +
      '<div class="text-center mb-4"><span class="brand-logo"><span class="mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h8"/><path d="M6 12h5"/><path d="M12 16l3 3 5-6"/></svg></span><span class="word">결온</span></span></div>' +
      '<div class="card card-md"><div class="card-body"><h1 class="h2 text-center mb-4">' + (App.cfg.app === 'user' ? '결온에 로그인' : '결온 관리자 로그인') + '</h1>' +
      '<form id="login-form" novalidate><div class="mb-3"><label class="form-label" for="signin-email">이메일</label><input type="email" class="form-control" id="signin-email" autocomplete="username" value="' + esc(me.email) + '" required></div>' +
      '<div class="mb-2"><div class="d-flex"><label class="form-label" for="signin-password">비밀번호</label><span class="form-label-description ms-auto text-secondary">샘플 계정 비밀번호가 입력되어 있습니다</span></div>' +
      '<input type="password" class="form-control" id="signin-password" autocomplete="current-password" value="demo-sample-01" required><div class="invalid-feedback">비밀번호를 입력하세요</div></div>' +
      '<div class="mb-2"><div class="check-line">' + cb({ checked: true, label: '이 기기에서 로그인 유지' }) + '<span>이 기기에서 로그인 유지</span></div></div>' +
      '<div class="form-footer"><button type="submit" class="btn btn-primary w-100" data-testid="login-submit">로그인</button></div></form></div>' +
      '<div class="hr-text">또는</div><div class="card-body"><button type="button" class="btn w-100" data-action="login-sso">' + ic('key') + 'SSO(재단 계정)로 로그인</button></div></div>' +
      '<div class="text-center text-secondary mt-3">비밀번호를 잊었다면 정보보안팀(내선 5201)에 문의하세요.</div>' +
      '<div class="text-center text-secondary mt-2 small">시연용 프로토타입 · 샘플 데이터</div></div></main>';
  }

  function infoPage(kind) {
    if (kind === 'help') {
      return App.page({ title: '도움말', sub: '자주 묻는 질문과 문의처' },
        '<div class="row row-cards"><div class="col-lg-8"><div class="card"><div class="card-header"><h3 class="card-title">자주 묻는 질문</h3></div><div class="list-group list-group-flush">' +
        [['결재 문서는 어디에서 승인하나요?', '전자결재 > 결재 대기에서 문서를 열고 \'승인\'을 누릅니다. 위임전결규정에 따라 결재선이 자동으로 정해집니다.'],
         ['결재가 끝난 문서는 어디에 저장되나요?', '결재 완료 시 본문 PDF와 첨부가 기안 부서의 \'결재문서\' 폴더(문서관리)에 자동 저장됩니다.'],
         ['외부로 파일을 보내려면?', '문서관리에서 파일을 열고 \'반출 신청\'을 누릅니다. 선결재(USB)는 승인 뒤 1회 다운로드, 후결재(메일 첨부)는 사후 승인됩니다.'],
         ['급여명세서·증명서는?', '인사·급여 메뉴에서 hiXRP와 연동된 명세서 조회와 증명서 발급을 할 수 있습니다.']].map(function (q) { return '<div class="list-group-item"><div class="fw-medium">' + q[0] + '</div><div class="text-secondary mt-1">' + q[1] + '</div></div>'; }).join('') +
        '</div></div></div><div class="col-lg-4"><div class="card"><div class="card-body"><h3 class="card-title">문의처</h3><p class="text-secondary mb-2">정보보안팀 박도윤 · 내선 5201</p><p class="text-secondary mb-0">운영 시간 평일 09:00–18:00</p></div></div></div></div>');
    }
    return App.page({ title: '개인정보 처리방침', sub: '시행일 2026년 1월 1일 (샘플 문안)' },
      '<div class="card card-lg"><div class="card-body"><h3>1. 처리 목적</h3><p class="text-secondary">결온 그룹웨어는 임직원 인증, 전자결재, 문서관리, 인사·급여 조회를 위해 최소한의 개인정보를 처리합니다.</p>' +
      '<h3>2. 보관 위치와 기간</h3><p class="text-secondary">모든 데이터는 재단 전용 서버(국내, 가정)에 보관하며, 감사 로그는 1년 이상 보관합니다. 사내 데이터는 외부 AI 학습에 쓰이지 않습니다.</p>' +
      '<h3>3. 조회 이력</h3><p class="text-secondary mb-0">개인정보 조회는 관리자 화면 \'로그·감사 > 개인정보 조회\'에 기록됩니다.</p></div></div>');
  }

  // ── 렌더 ──
  App.render = function () {
    var S = Store.S, cfg = App.cfg;
    var hash = location.hash || cfg.home;
    var path = hash.replace(/^#/, '') || '/';
    var appEl = document.getElementById('app');
    var logged = cfg.app === 'user' ? S.session.user : S.session.admin;
    document.documentElement.lang = S.session.lang === 'ko' ? 'ko' : S.session.lang;
    if (path === '/login' || !logged) {
      if (path !== '/login') { history.replaceState(null, '', '#/login'); }
      appEl.innerHTML = loginHtml();
      document.title = '로그인 · 결온';
      App.curNav = null;
      return;
    }
    if (path === '/' ) { history.replaceState(null, '', cfg.home); path = cfg.home.slice(1); }
    var html = null, after = null, nav = null, title = '';
    if (path === '/help' || path === '/privacy') { html = infoPage(path.slice(1)); title = path === '/help' ? '도움말' : '개인정보 처리방침'; }
    else {
      for (var i = 0; i < App.routes.length; i++) {
        var m = path.match(App.routes[i][0]);
        if (m) { var r = App.routes[i][1].apply(null, m.slice(1)); html = r.html; after = r.after; nav = r.nav; title = r.title || ''; break; }
      }
    }
    if (html == null) { history.replaceState(null, '', cfg.home); return App.render(); }
    App.curNav = nav;
    appEl.innerHTML = '<div class="page">' + headerHtml() + '<div class="page-wrapper"><main id="content" class="d-flex flex-column flex-fill">' + html + '</main>' + footerHtml() + '</div></div>';
    document.title = (title ? title + ' · ' : '') + '결온' + (cfg.app === 'admin' ? ' 관리자' : '');
    if (after) after();
  };

  // ── 공통 동작 ──
  App.action('skip', function () { var m = document.getElementById('content'); if (m) { m.setAttribute('tabindex', '-1'); m.focus(); } });
  App.action('logout', function () {
    if (App.cfg.app === 'user') Store.S.session.user = false; else Store.S.session.admin = false;
    Store.save(); location.hash = '#/login'; App.render(); toast('로그아웃했습니다.');
  });
  function doLogin() {
    var pw = document.getElementById('signin-password');
    if (pw && !pw.value) { pw.classList.add('is-invalid'); pw.focus(); return; }
    if (App.cfg.app === 'user') Store.S.session.user = true; else Store.S.session.admin = true;
    Store.save(); location.hash = App.cfg.home; App.render(); toast(P[App.cfg.me].name + '님, 로그인했습니다.');
  }
  App.action('login-sso', doLogin);
  App.action('lang', function (el) { Store.S.session.lang = el.dataset.lang; Store.save(); App.render(); toast('언어: ' + el.textContent + ' (메뉴·제목)'); });
  App.action('corp', function (el) { Store.S.session.corp = el.dataset.corp; Store.save(); App.render(); toast(el.dataset.corp + ' 업무로 전환했습니다.'); });
  App.action('admin-corp', function (el) { Store.S.session.adminCorp = el.dataset.corp; Store.save(); App.render(); toast('관리 범위: ' + el.dataset.corp); });
  App.action('notif-read', function () { Store.S.notifications.forEach(function (n) { n.unread = false; }); Store.save(); App.render(); toast('알림을 모두 읽음으로 표시했습니다.'); });
  App.action('notif-open', function (el) { var n = Store.S.notifications.filter(function (x) { return String(x.id) === el.dataset.id; })[0]; if (n) { n.unread = false; Store.save(); } return 'follow'; });

  App.start = function (cfg) {
    App.cfg = cfg;
    document.body.insertAdjacentHTML('beforeend',
      '<div class="modal modal-blur fade" id="app-modal" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="app-modal-title" aria-hidden="true"><div class="modal-dialog modal-dialog-centered"><div class="modal-content"></div></div></div>' +
      '<div class="toast-stack" id="toast-stack" aria-live="polite"></div>');
    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-action]');
      if (!el) return;
      var fn = App.actions[el.dataset.action];
      if (!fn) return;
      var r = fn(el, e);
      if (r !== 'follow' && el.tagName === 'A') e.preventDefault();
    });
    document.addEventListener('change', function (e) {
      var el = e.target.closest('[data-change]');
      if (el && App.actions[el.dataset.change]) App.actions[el.dataset.change](el, e);
    });
    document.addEventListener('input', function (e) {
      var el = e.target.closest('[data-input]');
      if (el && App.actions[el.dataset.input]) App.actions[el.dataset.input](el, e);
    });
    document.addEventListener('submit', function (e) {
      e.preventDefault();
      if (e.target.id === 'login-form') return doLogin();
      var a = e.target.dataset.submit; if (a && App.actions[a]) App.actions[a](e.target, e);
    });
    // 닫기 확인이 필요한 모달(작성 중 내용)
    var mEl = document.getElementById('app-modal');
    mEl.addEventListener('hide.bs.modal', function (e) {
      if (mEl.dataset.guard === '1' && mEl.dataset.dirty === '1' && !mEl.dataset.force) {
        if (!root.confirm('작성 중인 내용을 닫을까요?')) { e.preventDefault(); return; }
      }
      mEl.dataset.force = ''; mEl.dataset.dirty = '';
    });
    mEl.addEventListener('input', function () { if (mEl.dataset.guard === '1') mEl.dataset.dirty = '1'; });
    // 메뉴 펼침(휴대폰)은 화면 이동 시 닫는다
    root.addEventListener('hashchange', function () { var m = document.querySelector('.modal.show'); if (m) { mEl.dataset.force = '1'; closeModal(); } App.render(); root.scrollTo(0, 0); });
    App.render();
    if (root.DemoKit) root.DemoKit.reset({ onReset: function () { Store.reset(); location.hash = cfg.home; location.reload(); } });
  };
  App.forceClose = function () { document.getElementById('app-modal').dataset.force = '1'; closeModal(); };

  root.App = App;
})(window);
