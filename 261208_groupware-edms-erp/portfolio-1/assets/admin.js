/* 관리자 화면 — 운영 대시보드, 법인·조직, 사용자·단말, 메뉴 권한, 문서함 정책, 결재 설정, 연동 모니터링, 로그·감사 */
(function (root) {
  'use strict';
  var App = root.App, Store = root.Store, P = Store.PEOPLE;
  var esc = App.esc, ic = App.ic, cb = App.cb;
  function S() { return Store.S; }
  function A() { return Store.S.admin; }
  function nowTime() { var d = new Date(); return '12월 8일 ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function log(tab, lv, what) { A().logs[tab].unshift({ t: nowTime() + ':00', lv: lv, who: '박도윤', what: what }); }
  function spark(vals) {
    var w = 600, h = 220, max = Math.max.apply(null, vals) * 1.1, pl = 34, pb = 22, g = '', i;
    for (i = 0; i <= 4; i++) { var y = (h - pb) - (i / 4) * (h - pb - 8); g += '<line x1="' + pl + '" x2="' + w + '" y1="' + y + '" y2="' + y + '" stroke="#e5e5e5" stroke-dasharray="3 3"/><text x="0" y="' + (y + 4) + '" font-size="11" fill="#737373">' + (max * i / 4).toFixed(1) + '</text>'; }
    var d = vals.map(function (v, k) { return (k ? 'L' : 'M') + (pl + k * (w - pl - 10) / (vals.length - 1)).toFixed(1) + ' ' + ((h - pb) - (v / max) * (h - pb - 8)).toFixed(1); }).join(' ');
    var lab = ['7월', '8월', '9월', '10월', '11월', '12월'].map(function (l, k) { return '<text x="' + (pl + k * (w - pl - 10) / 5) + '" y="' + (h - 4) + '" font-size="11" fill="#737373" text-anchor="middle">' + l + '</text>'; }).join('');
    return '<svg class="chart-line" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="저장소 사용 추이(TB)">' + g + lab + '<path d="' + d + '" fill="none" stroke="#066fd1" stroke-width="2.2"/></svg>';
  }

  // ═════════ 운영 대시보드(원본 CRM Dashboard) ═════════
  App.route(/^\/dashboard$/, function () {
    var a = A(), fail = a.errors.filter(function (e) { return e.status === '실패'; }).length;
    var exportsWait = S().approval.docs.filter(function (d) { return d.box === 'wait' && d.cat === 'export'; }).length + S().drive.exports.filter(function (x) { return x.status.indexOf('대기') >= 0; }).length;
    var todayAp = 38 + S().approval.docs.filter(function (d) { return d.approvedAt; }).length;
    var st = function (bg, icon, label, val, delta, up, href) { return '<div class="col-sm-6 col-lg-3"><div class="card card-sm"><div class="card-body p-3"><div class="row align-items-center"><div class="col-auto"><span class="' + bg + ' avatar avatar-square">' + ic(icon) + '</span></div><div class="col"><div class="subheader">' + label + '</div><div class="h3 m-0 p-0">' + val + '</div></div><div class="col-auto">' + (href ? '<a href="' + href + '" class="t44 ' + (up ? 'text-green' : 'text-red') + '">' + delta + '</a>' : '<span class="' + (up ? 'text-green' : 'text-red') + ' small">' + delta + '</span>') + '</div></div></div></div></div>'; };
    var html = App.page({ title: App.L('dashboard', '운영 대시보드'), sub: '3개 법인 · 270계정 · 관리 범위: ' + esc(S().session.adminCorp) },
      '<div class="row row-cards">' +
      st('bg-primary-lt', 'users', '전체 계정', a.counts.all, '+2', true) + st('bg-azure-lt', 'mail', '메일 전용', a.counts.mailonly, '+1', true) + st('bg-green-lt', 'file-certificate', '오늘 결재', todayAp, '+12%', true) +
      st(fail ? 'bg-red-lt' : 'bg-green-lt', fail ? 'alert-triangle' : 'circle-check', '연동 오류', fail, fail ? '확인' : '정상', !fail, '#/monitor') +
      st('bg-purple-lt', 'shield-x', '스팸 차단', '1,284', '오늘', true) + st('bg-orange-lt', 'database', '저장소 사용', '9.8TB/14TB', '70%', true) + st('bg-yellow-lt', 'file-export', '반출 승인 대기', exportsWait, '보기', false, '#/logs/doc') + st('bg-teal-lt', 'transfer', '이관 진행', a.migration.pct + '%', '보고서', true, '#/dashboard/migration') +
      '<div class="col-lg-6"><div class="card"><div class="card-body"><div class="d-flex"><div><div class="subheader">저장소 사용 추이</div><div class="h1 mb-0">9.8TB <span class="text-green fs-5">+0.4TB</span></div></div></div>' + spark([7.6, 8.0, 8.4, 8.9, 9.4, 9.8]) + '</div></div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-header"><h3 class="card-title">법인별 사용량</h3><div class="card-actions text-secondary">이번 달</div></div><div class="card-body bar-rows">' +
      [['새빛인증교육재단', 214, 7.4, 'bg-primary', 100], ['새빛에듀서비스', 41, 1.9, 'bg-purple', 26], ['새빛 중국법인', 15, 0.5, 'bg-orange', 7]].map(function (r) { return '<div class="bar-row"><div class="text-secondary">' + r[0] + '</div><div class="progress" style="height:24px"><div class="progress-bar ' + r[3] + '" style="width:' + r[4] + '%" role="progressbar" aria-label="' + r[0] + ' ' + r[1] + '계정">' + r[1] + '계정</div></div><div class="text-end">' + r[2] + 'TB</div></div>'; }).join('') +
      '<div class="d-flex mt-3"><span class="text-secondary">관리자</span><span class="ms-auto">1명 통합 관리 (박도윤)</span></div></div></div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-header"><h3 class="card-title">데이터 이관 현황</h3><div class="card-actions"><a href="#/dashboard/migration" class="btn btn-sm">검증 리포트</a></div></div><div class="card-body"><div class="progress mb-2"><div class="progress-bar" style="width:' + a.migration.pct + '%" role="progressbar" aria-label="이관 ' + a.migration.pct + '%"></div></div><div class="row text-center mt-3"><div class="col"><div class="text-secondary small">폴더</div><div class="fw-medium">' + a.migration.folders + '</div></div><div class="col"><div class="text-secondary small">권한 일치</div><div class="fw-medium">' + a.migration.perms + '</div></div><div class="col"><div class="text-secondary small">용량</div><div class="fw-medium">' + a.migration.size + '</div></div></div></div></div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-header"><h3 class="card-title">최근 연동 전송</h3><div class="card-actions"><a href="#/monitor" class="t44">연동 모니터링</a></div></div><div class="list-group list-group-flush">' +
      a.sent.slice(0, 4).map(function (x) { return '<div class="list-group-item"><div class="row align-items-center"><div class="col-auto"><span class="status-dot status-' + (x.result === '성공' ? 'green' : 'red') + ' d-block"></span></div><div class="col text-truncate"><div>' + esc(x.what) + ' · ' + esc(x.ref) + '</div><div class="text-secondary small">' + x.time + '</div></div><div class="col-auto"><span class="status-text ' + App.stClass(x.result) + '">' + x.result + '</span></div></div></div>'; }).join('') + '</div></div></div>' +
      '</div>');
    return { html: html, nav: 'dashboard', title: '운영 대시보드' };
  });
  App.route(/^\/dashboard\/migration$/, function () {
    var rows = [['문서중앙화 › 경영지원팀', '2,140', '2,140', '100%', '완료'], ['문서중앙화 › 인증심사팀', '6,812', '6,790', '99.7%', '권한 22건 재확인'], ['문서중앙화 › 교육사업원', '5,388', '5,388', '100%', '완료'], ['게시판 첨부', '3,900', '1,922', '—', '진행 중']];
    return { html: App.page({ title: '이관 검증 리포트', sub: '문서중앙화 2.4TB · 폴더·권한 그대로 이관(샘플)', actions: '<a href="#/dashboard" class="btn">' + ic('arrow-left') + '운영 대시보드</a><button type="button" class="btn btn-primary" data-action="adm-export">' + ic('download') + '<span class="btn-label">리포트 내보내기</span></button>' },
      '<div class="card"><div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>원본 경로</th><th>원본 폴더·파일</th><th>이관 완료</th><th>권한 일치율</th><th>상태</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr data-row>' + r.map(function (c, i) { return '<td' + (i ? ' class="text-secondary"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div>'), nav: 'dashboard', title: '이관 검증 리포트' };
  });
  App.action('adm-export', function () { App.toast('CSV 파일로 내보냈습니다(샘플).'); log('change', '정보', '내보내기 — 이관 검증 리포트'); App.save(); });

  // ═════════ 법인·조직(원본 Account Settings 2단) ═════════
  App.route(/^\/corp(?:\/([a-z]+))?$/, function (tab) {
    var a = A(); tab = tab || 'parent';
    var corp = a.corps.filter(function (c) { return c.id === tab; })[0], body;
    if (corp) body = '<h2 class="mb-4">' + esc(corp.name) + ' <span class="badge bg-blue-lt align-middle">' + corp.type + '</span></h2><h3 class="card-title">법인 정보</h3><div class="row g-3"><div class="col-md"><label class="form-label" for="cp-name">법인명</label><input class="form-control" id="cp-name" value="' + esc(corp.name) + '"></div><div class="col-md"><label class="form-label" for="cp-no">사업자번호</label><input class="form-control" id="cp-no" value="' + corp.bizno + '"></div><div class="col-md"><label class="form-label" for="cp-lang">기본 언어</label><select class="form-select" id="cp-lang">' + ['한국어', 'English', '简体中文'].map(function (l) { return '<option' + (l === corp.lang ? ' selected' : '') + '>' + l + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="row row-cards mt-2"><div class="col-sm-6"><div class="card card-sm"><div class="card-body"><div class="subheader">사용자</div><div class="h2 m-0" data-testid="corp-users">' + corp.users + '명</div></div></div></div><div class="col-sm-6"><div class="card card-sm"><div class="card-body"><div class="subheader">부서</div><div class="h2 m-0">' + corp.depts + '개</div></div></div></div></div>' +
      '<div class="card mt-3"><div class="card-body"><div class="d-flex align-items-center"><div><h3 class="card-title mb-1">조직 동기화 (hiXRP)</h3><div class="text-secondary">마지막 ' + a.sync.last + ' · ' + esc(a.sync.result) + '</div></div><button type="button" class="btn btn-primary ms-auto" data-action="corp-sync">' + ic('refresh') + '지금 동기화</button></div></div></div>';
    else if (tab === 'sync') body = '<h2 class="mb-4">조직 동기화</h2><p class="text-secondary">hiXRP 인사·부서·직급 정보를 매일 08:30 자동으로 가져와 조직도·문서함을 갱신합니다.</p><div class="card"><div class="card-body d-flex align-items-center"><div><div class="fw-medium" data-testid="sync-result">' + esc(a.sync.result) + '</div><div class="text-secondary">마지막 ' + a.sync.last + '</div></div><button type="button" class="btn btn-primary ms-auto" data-action="corp-sync">' + ic('refresh') + '지금 동기화</button></div></div>';
    else body = '<h2 class="mb-4">인사 변동 처리</h2><p class="text-secondary">퇴사자 문서함은 승계자에게 넘기고, 인사이동 시 권한이 자동으로 바뀝니다.</p><div class="table-responsive"><table class="table table-vcenter"><thead><tr><th>대상</th><th>부서</th><th>변동</th><th>승계·처리</th><th>상태</th><th></th></tr></thead><tbody>' +
      a.hrEvents.map(function (e, i) { return '<tr data-row><td>' + esc(e.who) + '</td><td class="text-secondary">' + esc(e.dept) + '</td><td>' + esc(e.kind) + '</td><td class="text-secondary">' + esc(e.heir || '—') + '</td><td><span class="status-text ' + (e.status === '승계 완료' ? 'st-done' : 'st-wait') + '">' + e.status + '</span></td><td class="text-end">' + (e.status === '승계 대기' ? '<button type="button" class="btn btn-sm btn-primary" data-action="heir" data-i="' + i + '">승계 처리</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    var item = function (href, label, active) { return '<a href="#/corp/' + href + '" class="list-group-item list-group-item-action d-flex align-items-center' + (active ? ' active' : '') + '"' + (active ? ' aria-current="page"' : '') + '><span class="bold-reserve" data-text="' + label + '"><span>' + label + '</span></span></a>'; };
    var html = App.page({ title: App.L('corp', '법인·조직') },
      '<div class="card"><div class="row g-0"><div class="col-12 col-md-3 border-end" data-pane="side"><div class="card-body"><h2 class="subheader">법인</h2><nav aria-label="법인" class="list-group list-group-transparent">' + a.corps.map(function (c) { return item(c.id, c.name, tab === c.id); }).join('') + '</nav>' +
      '<h2 class="subheader mt-4">연동</h2><nav aria-label="연동" class="list-group list-group-transparent">' + item('sync', '조직 동기화', tab === 'sync') + item('hr', '인사 변동 처리', tab === 'hr') + '</nav></div></div>' +
      '<div class="col-12 col-md-9 d-flex flex-column"><div class="card-body">' + body + '</div>' + (corp ? '<div class="card-footer bg-transparent mt-auto"><div class="btn-list justify-content-end"><a href="#/dashboard" class="btn">취소</a><button type="button" class="btn btn-primary" data-action="corp-save">저장</button></div></div>' : '') + '</div></div></div>');
    return { html: html, nav: 'corp', title: '법인·조직' };
  });
  App.action('corp-sync', function () { var a = A(); a.sync.last = nowTime(); a.sync.result = '입사 2 · 퇴사 1 · 발령 3 반영'; a.sent.unshift({ time: a.sync.last, what: '조직 동기화', ref: '입사 2 · 퇴사 1 · 발령 3', result: '성공' }); a.todaySent++; log('change', '정보', '조직 동기화 — 입사 2 · 퇴사 1 · 발령 3 반영'); App.save(); App.render(); App.toast('동기화 완료: 입사 2 · 퇴사 1 · 발령 3 반영'); });
  App.action('corp-save', function () { log('change', '정보', '법인 정보 저장'); App.save(); App.toast('법인 정보를 저장했습니다.'); });
  App.action('heir', function (el) {
    var e = A().hrEvents[+el.dataset.i];
    App.modal({ title: '문서함 승계 · ' + e.who, body: '<p class="text-secondary">' + esc(e.dept) + ' · ' + esc(e.kind) + '</p><label class="form-label" for="heir-who">승계자</label><select class="form-select" id="heir-who"><option>임수아 (총무팀 팀장)</option><option>양소희 후임 (총무팀)</option></select><div class="form-hint mt-2">개인 드라이브 2.1GB와 공유 권한 14건이 승계자에게 넘어갑니다.</div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="heir-ok" data-i="' + el.dataset.i + '">승계 확인</button>' });
  });
  App.action('heir-ok', function (el) { var e = A().hrEvents[+el.dataset.i]; e.heir = document.getElementById('heir-who').value; e.status = '승계 완료'; log('change', '경고', '퇴사자 문서함 승계 — ' + e.who + ' → ' + e.heir); A().logs.doc.unshift({ t: nowTime() + ':05', lv: '경고', who: '박도윤', what: '문서함 승계 — ' + e.who + ' → ' + e.heir, kind: '권한 변경' }); App.save(); App.forceClose(); App.render(); App.toast(e.who + ' 문서함을 승계했습니다. 감사 로그에 기록됨.'); });

  // ═════════ 사용자·단말 ═════════
  App.route(/^\/users(?:\/(devices))?$/, function (dev) {
    var a = A(), f = App.ui.uFilter || '전체';
    var tabs = '<ul class="nav nav-tabs card-header-tabs"><li class="nav-item"><a href="#/users" class="nav-link' + (!dev ? ' active' : '') + '"' + (!dev ? ' aria-current="page"' : '') + '><span class="bold-reserve" data-text="계정"><span>계정</span></span></a></li><li class="nav-item"><a href="#/users/devices" class="nav-link' + (dev ? ' active' : '') + '"' + (dev ? ' aria-current="page"' : '') + '><span class="bold-reserve" data-text="단말"><span>단말</span></span></a></li></ul>';
    var body;
    if (!dev) {
      var list = a.users.filter(function (u) { return f === '전체' || (f === '그룹웨어' && u.type === '그룹웨어') || (f === '메일 전용' && u.type === '메일 전용') || (f === '겸직' && u.extra); });
      body = '<div class="card-body border-bottom"><div class="d-flex flex-wrap gap-2" role="group" aria-label="계정 유형">' + [['전체', a.counts.all], ['그룹웨어', a.counts.gw], ['메일 전용', a.counts.mailonly], ['겸직', a.counts.concurrent]].map(function (c) { return '<button type="button" class="btn' + (f === c[0] ? ' btn-outline-primary active' : '') + '" aria-pressed="' + (f === c[0]) + '" data-action="u-filter" data-f="' + c[0] + '">' + c[0] + ' <span class="badge ms-2 ' + (f === c[0] ? 'bg-white text-primary' : 'bg-secondary-lt') + '">' + c[1] + '</span></button>'; }).join('') + '</div></div>' +
        '<div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>이름</th><th>소속·직급</th><th>유형</th><th class="d-none d-lg-table-cell">법인</th><th>상태</th></tr></thead><tbody>' +
        list.map(function (u) { return '<tr data-row><td class="fw-medium">' + esc(u.name) + '</td><td class="text-secondary">' + esc(u.dept) + '</td><td><span class="badge ' + (u.type === '메일 전용' ? 'bg-azure-lt' : 'bg-blue-lt') + '">' + u.type + '</span>' + (u.extra ? ' <span class="badge bg-purple-lt">' + esc(u.extra) + '</span>' : '') + '</td><td class="text-secondary d-none d-lg-table-cell">' + esc(u.corp) + '</td><td><span class="status-text ' + (u.status === '사용' ? 'st-done' : 'st-wait') + '">' + u.status + '</span></td></tr>'; }).join('') +
        '</tbody></table></div><div class="card-footer text-secondary">표시 ' + list.length + '명 (샘플 일부) · 전체 ' + a.counts.all + '계정</div>';
    } else {
      body = '<div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>사용자</th><th>단말</th><th class="d-none d-md-table-cell">등록일</th><th class="d-none d-md-table-cell">최근 접속</th><th>상태</th><th></th></tr></thead><tbody>' +
        a.devices.map(function (d, i) { return '<tr data-row><td>' + esc(d.who) + '</td><td>' + esc(d.model) + '</td><td class="text-secondary d-none d-md-table-cell">' + d.reg + '</td><td class="text-secondary d-none d-md-table-cell">' + d.last + '</td><td><span class="status-text ' + ({ '승인됨': 'st-done', '승인 대기': 'st-wait', '분실 신고': 'st-reject', '원격 삭제 완료': 'st-muted' }[d.status] || 'st-muted') + '" data-device-status>' + d.status + '</span></td><td class="text-end">' +
          (d.status === '승인 대기' ? '<button type="button" class="btn btn-sm btn-primary" data-action="dev-approve" data-i="' + i + '">승인</button>' : '') + (d.status === '분실 신고' ? '<button type="button" class="btn btn-sm btn-danger" data-action="dev-wipe" data-i="' + i + '">원격 삭제</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }
    var html = App.page({ title: App.L('users', '사용자·단말'), sub: '그룹웨어 120 · 메일 전용 150', actions: '<button type="button" class="btn btn-primary" data-action="u-new">' + ic('user-plus') + '<span class="btn-label">계정 추가</span></button>' },
      '<div class="card"><div class="card-header">' + tabs + '</div>' + body + '</div>');
    return { html: html, nav: 'users', title: '사용자·단말' };
  });
  App.action('u-filter', function (el) { App.ui.uFilter = el.dataset.f; App.render(); });
  App.action('u-new', function () {
    App.modal({ title: '계정 추가', guard: true, body: '<div class="row g-3"><div class="col-md-6"><label class="form-label required" for="un-name">이름</label><input class="form-control" id="un-name"><div class="invalid-feedback">이름을 입력하세요</div></div><div class="col-md-6"><label class="form-label" for="un-type">유형</label><select class="form-select" id="un-type"><option>메일 전용</option><option>그룹웨어</option></select></div><div class="col-md-6"><label class="form-label" for="un-dept">소속</label><input class="form-control" id="un-dept" value="외부 인증심사원"></div><div class="col-md-6"><label class="form-label" for="un-corp">법인</label><select class="form-select" id="un-corp"><option>새빛인증교육재단</option><option>새빛에듀서비스</option><option>새빛 중국법인</option></select></div></div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="u-save">추가</button>' });
  });
  App.action('u-save', function () {
    var n = document.getElementById('un-name'); if (!n.value.trim()) { n.classList.add('is-invalid'); n.focus(); return; }
    var a = A(), t = document.getElementById('un-type').value; a.users.unshift({ name: n.value.trim(), dept: document.getElementById('un-dept').value, type: t, corp: document.getElementById('un-corp').value, extra: '', status: '사용' });
    a.counts.all++; if (t === '메일 전용') a.counts.mailonly++; else a.counts.gw++;
    log('change', '정보', '계정 추가 — ' + n.value.trim() + ' (' + t + ')'); App.save(); App.forceClose(); App.ui.uFilter = '전체'; App.go('#/users'); App.render(); App.toast('계정을 추가했습니다.');
  });
  App.action('dev-approve', function (el) { var d = A().devices[+el.dataset.i]; d.status = '승인됨'; log('change', '정보', '단말 승인 — ' + d.who + ' ' + d.model); App.save(); App.render(); App.toast('단말을 승인했습니다.'); });
  App.action('dev-wipe', function (el) {
    var d = A().devices[+el.dataset.i];
    App.modal({ title: '원격 삭제', body: '<p><strong>' + esc(d.who) + '</strong>의 ' + esc(d.model) + '에서 업무 데이터(메일·문서·메신저)를 원격 삭제합니다. 되돌릴 수 없습니다.</p>', footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-danger" data-action="dev-wipe-ok" data-i="' + el.dataset.i + '">원격 삭제</button>' });
  });
  App.action('dev-wipe-ok', function (el) { var d = A().devices[+el.dataset.i]; d.status = '원격 삭제 완료'; log('change', '경고', '단말 원격 삭제 — ' + d.who + ' ' + d.model); App.save(); App.forceClose(); App.render(); App.toast('원격 삭제를 마쳤습니다.'); });

  // ═════════ 메뉴 권한 ═════════
  App.route(/^\/roles$/, function () {
    var r = A().roles;
    var html = App.page({ title: App.L('roles', '메뉴 권한'), sub: '역할별로 메뉴·기능 사용을 켜고 끕니다', actions: '<button type="button" class="btn btn-primary" data-action="roles-save">' + ic('device-floppy') + '<span class="btn-label">저장</span></button>' },
      '<div class="card"><div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>메뉴</th>' + r.names.map(function (n) { return '<th class="text-center">' + n + '</th>'; }).join('') + '</tr></thead><tbody>' +
      r.menus.map(function (m, i) { return '<tr data-row><td class="fw-medium">' + m + '</td>' + r.names.map(function (n, j) { return '<td class="text-center">' + cb({ sw: true, checked: !!r.m[i][j], label: n + ' · ' + m, attrs: ' data-rm="' + i + '-' + j + '"' }) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div><div class="card-footer text-secondary">저장하면 다음 로그인부터 적용되며, 변경 내역은 \'로그·감사 > 중요 데이터 변경\'에 남습니다.</div></div>');
    return { html: html, nav: 'roles', title: '메뉴 권한' };
  });
  App.action('roles-save', function () {
    var r = A().roles, ch = 0;
    Array.prototype.forEach.call(document.querySelectorAll('[data-rm]'), function (x) { var ij = x.dataset.rm.split('-'), v = x.checked ? 1 : 0; if (r.m[+ij[0]][+ij[1]] !== v) ch++; r.m[+ij[0]][+ij[1]] = v; });
    log('change', '경고', '메뉴 권한 변경 — ' + ch + '건'); App.save(); App.render(); App.toast('메뉴 권한을 저장했습니다(변경 ' + ch + '건).');
  });

  // ═════════ 문서함 정책(원본 Settings 2단) ═════════
  var PTABS = [['quota', '용량 한도'], ['trash', '휴지통'], ['export', '반출'], ['sites', '예외 사이트'], ['security', '보안'], ['ai', 'AI']];
  App.route(/^\/policy(?:\/([a-z]+))?$/, function (tab) {
    tab = tab || 'quota'; var p = A().policy, body;
    var sw = function (key, label, on) { return '<div class="check-line border-bottom py-2">' + cb({ sw: true, checked: on, label: label, attrs: ' data-pol="' + key + '"' }) + '<span>' + label + '</span></div>'; };
    if (tab === 'quota') body = '<h2 class="mb-4">용량 한도</h2><div class="table-responsive"><table class="table table-vcenter"><thead><tr><th>문서함</th><th style="width:220px">한도(GB)</th><th>현재 사용</th></tr></thead><tbody>' +
      [['personal', '개인 드라이브', '평균 18.2GB'], ['team', '팀 문서함', '경영지원팀 312GB'], ['division', '원 문서함', '인증사업원 61GB']].map(function (q) { return '<tr data-row><td>' + q[1] + '</td><td><input type="text" inputmode="numeric" class="form-control" value="' + p.quota[q[0]] + '" data-quota="' + q[0] + '" aria-label="' + q[1] + ' 한도(GB)"><div class="invalid-feedback">숫자로 입력하세요</div></td><td class="text-secondary">' + q[2] + '</td></tr>'; }).join('') + '</tbody></table></div>';
    else if (tab === 'trash') body = '<h2 class="mb-4">휴지통</h2><label class="form-label" for="pol-days">보관 기간(일)</label><input class="form-control" style="max-width:200px" id="pol-days" value="' + p.trashDays + '" inputmode="numeric"><p class="text-secondary mt-2">기간이 지나면 자동 영구 삭제됩니다.</p>';
    else if (tab === 'export') body = '<h2 class="mb-4">반출</h2>' + sw('pre', '선결재(USB, 승인 뒤 1회 다운로드) 허용', p.exportMode.pre) + sw('post', '후결재(메일 첨부, 사후 승인) 허용', p.exportMode.post) + '<p class="text-secondary mt-3">반출 결재선: 문서 반출 규정 제4조(팀장 승인, 팀장 본인은 원장 승인)</p>';
    else if (tab === 'sites') body = '<h2 class="mb-4">예외 사이트</h2><p class="text-secondary">반출 신청 없이 업로드가 허용되는 사이트입니다.</p><ul class="list-group mb-3">' + p.sites.map(function (s, i) { return '<li class="list-group-item d-flex align-items-center">' + esc(s) + '<button type="button" class="btn btn-sm ms-auto" data-action="site-del" data-i="' + i + '">삭제</button></li>'; }).join('') + '</ul><div class="d-flex gap-2"><div class="flex-fill"><input class="form-control" id="site-new" placeholder="예: partner.example" aria-label="추가할 사이트" aria-describedby="site-new-err"><div class="invalid-feedback" id="site-new-err">추가할 사이트 주소를 입력하세요</div></div><button type="button" class="btn align-self-start" data-action="site-add">추가</button></div>';
    else if (tab === 'security') body = '<h2 class="mb-4">보안</h2>' + (p.ransomAlert ? '<div class="alert alert-danger" role="alert"><div class="d-flex align-items-center gap-2">' + ic('alert-triangle') + '<div><strong>대량 변경 감지</strong> — 12월 8일 07:12 교육운영팀 PC에서 10분간 파일 312개 암호화 의심</div><button type="button" class="btn btn-danger ms-auto" data-action="ransom-restore">일괄 복구</button></div></div>' : '<div class="alert alert-success" role="status">' + ic('circle-check', 'me-1') + '대량 변경 파일 312개를 직전 버전으로 일괄 복구했습니다.</div>') +
      sw('watermark', '열람·인쇄 워터마크(사용자명·일시)', p.security.watermark) + sw('usbBlock', 'PC 로컬·USB 저장 차단', p.security.usbBlock) + sw('capture', '화면 캡처·인쇄 통제', p.security.capture) + sw('ransom', '랜섬웨어 대응(대량 변경 감지·버전 복구)', p.security.ransom);
    else body = '<h2 class="mb-4">AI</h2><div class="table-responsive"><table class="table"><tbody><tr><th class="w-50">외부 AI 학습에 사내 데이터 사용</th><td><span class="badge bg-green-lt">사용 안 함</span></td></tr><tr><th>데이터 보관 위치</th><td>' + esc(p.ai.region) + '</td></tr><tr><th>질의 기록 보관</th><td>' + esc(p.ai.retention) + '</td></tr><tr><th>검색 범위</th><td>사용자 문서함 권한 안에서만</td></tr></tbody></table></div>';
    var html = App.page({ title: App.L('policy', '문서함 정책') },
      '<div class="card"><div class="row g-0"><div class="col-12 col-md-3 border-end" data-pane="side"><div class="card-body"><h2 class="subheader">정책</h2><nav aria-label="정책" class="list-group list-group-transparent">' +
      PTABS.map(function (t) { return '<a href="#/policy/' + t[0] + '" class="list-group-item list-group-item-action d-flex align-items-center' + (t[0] === tab ? ' active' : '') + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '><span class="bold-reserve" data-text="' + t[1] + '"><span>' + t[1] + '</span></span>' + (t[0] === 'security' && p.ransomAlert ? '<span class="badge bg-red ms-auto">1</span>' : '') + '</a>'; }).join('') + '</nav></div></div>' +
      '<div class="col-12 col-md-9 d-flex flex-column"><div class="card-body">' + body + '</div><div class="card-footer bg-transparent mt-auto"><div class="btn-list justify-content-end"><a href="#/dashboard" class="btn">취소</a><button type="button" class="btn btn-primary" data-action="pol-save" data-tab="' + tab + '">저장</button></div></div></div></div></div>');
    return { html: html, nav: 'policy', title: '문서함 정책' };
  });
  App.action('pol-save', function (el) {
    var p = A().policy, tab = el.dataset.tab, bad = false;
    if (tab === 'quota') Array.prototype.forEach.call(document.querySelectorAll('[data-quota]'), function (x) { if (!/^\d+$/.test(x.value.trim())) { x.classList.add('is-invalid'); bad = true; } else { x.classList.remove('is-invalid'); p.quota[x.dataset.quota] = +x.value.trim(); } });
    if (tab === 'trash') { var d = document.getElementById('pol-days'); if (!/^\d+$/.test(d.value.trim())) { d.classList.add('is-invalid'); bad = true; } else p.trashDays = +d.value.trim(); }
    if (bad) return App.toast('숫자로 입력하세요.', 'error');
    Array.prototype.forEach.call(document.querySelectorAll('[data-pol]'), function (x) { var k = x.dataset.pol; if (k in p.exportMode) p.exportMode[k] = x.checked; else p.security[k] = x.checked; });
    log('change', '정보', '문서함 정책 저장 — ' + PTABS.filter(function (t) { return t[0] === tab; })[0][1] + (tab === 'quota' ? ' (개인 ' + p.quota.personal + ' · 팀 ' + p.quota.team + ' · 원 ' + p.quota.division + 'GB)' : ''));
    App.save(); App.render(); App.toast('정책을 저장했습니다. 사용자 화면에 바로 반영됩니다.');
  });
  App.action('site-add', function () { var inp = document.getElementById('site-new'), v = inp.value.trim(); if (!v) { inp.classList.add('is-invalid'); inp.focus(); return App.toast('추가할 사이트 주소를 입력하세요.', 'error'); } A().policy.sites.push(v); App.save(); App.render(); App.toast('예외 사이트를 추가했습니다.'); });
  App.action('site-del', function (el) { A().policy.sites.splice(+el.dataset.i, 1); App.save(); App.render(); App.toast('예외 사이트를 삭제했습니다.'); });
  App.action('ransom-restore', function () { A().policy.ransomAlert = false; log('change', '경고', '랜섬웨어 대응 — 파일 312개 일괄 복구'); App.save(); App.render(); App.toast('파일 312개를 직전 버전으로 복구했습니다.'); });

  // ═════════ 결재 설정 ═════════
  App.route(/^\/approval-settings(?:\/([a-z]+))?$/, function (tab) {
    tab = tab || 'forms'; var a = A(), body;
    var tabs = '<ul class="nav nav-tabs card-header-tabs">' + [['forms', '양식'], ['rules', '위임전결규정'], ['letters', '대외 공문 대장']].map(function (t) { return '<li class="nav-item"><a href="#/approval-settings' + (t[0] === 'forms' ? '' : '/' + t[0]) + '" class="nav-link' + (tab === t[0] ? ' active' : '') + '"' + (tab === t[0] ? ' aria-current="page"' : '') + '><span class="bold-reserve" data-text="' + t[1] + '"><span>' + t[1] + '</span></span></a></li>'; }).join('') + '</ul>';
    if (tab === 'forms') body = '<div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>양식</th><th>연동</th><th>결재선</th><th class="text-center">사용</th></tr></thead><tbody>' + a.forms.map(function (f, i) { return '<tr data-row><td class="fw-medium">' + f.name + '</td><td class="text-secondary">' + f.erp + '</td><td class="text-secondary">' + f.line + '</td><td class="text-center"><span class="d-inline-flex align-items-center gap-2">' + cb({ sw: true, checked: f.on, label: f.name + ' 사용', attrs: ' data-change="form-toggle" data-i="' + i + '"' }) + '<span class="small ' + (f.on ? 'text-green' : 'text-secondary') + '" style="width:3em">' + (f.on ? '● 사용' : '○ 중지') + '</span></span></td></tr>'; }).join('') + '</tbody></table></div>';
    else if (tab === 'rules') body = '<div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>항목</th><th>조건</th><th>결재선</th></tr></thead><tbody>' + a.rules.map(function (r) { return '<tr data-row><td>' + r.item + '</td><td class="text-secondary">' + r.cond + '</td><td><span class="badge bg-blue-lt">' + r.line + '</span></td></tr>'; }).join('') + '</tbody></table></div><div class="card-footer text-secondary">위임전결규정 제7조 별표1 기준 · 기안 시 금액에 따라 결재선이 자동 지정됩니다.</div>';
    else body = '<div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>문서번호</th><th>수신처</th><th>제목</th><th>등록</th><th>상태</th></tr></thead><tbody>' + S().approval.letters.map(function (l) { return '<tr data-row><td class="text-secondary">' + l.no + '</td><td>' + esc(l.to) + '</td><td>' + esc(l.title) + '</td><td class="text-secondary">' + esc(l.by) + ' · ' + l.date + '</td><td><span class="status-text ' + (l.status === '발송 완료' ? 'st-done' : 'st-wait') + '">' + l.status + '</span></td></tr>'; }).join('') + '</tbody></table></div><div class="card-footer text-secondary">담당자가 직접 등록·발송 처리한 대외 공문 이력(문서24 미연동)</div>';
    var html = App.page({ title: App.L('approval-settings', '결재 설정'), sub: '양식 ' + a.forms.length + '종 · 웹한글 기안기 라이선스 2', actions: tab === 'forms' ? '<button type="button" class="btn btn-primary" data-action="form-new">' + ic('plus') + '<span class="btn-label">양식 추가</span></button>' : '' },
      '<div class="card"><div class="card-header">' + tabs + '</div>' + body + '</div>');
    return { html: html, nav: 'approval-settings', title: '결재 설정' };
  });
  App.action('form-toggle', function (el) { var f = A().forms[+el.dataset.i]; f.on = el.checked; log('change', '정보', '결재 양식 ' + (f.on ? '사용' : '중지') + ' — ' + f.name); App.save(); App.render(); App.toast(f.name + ' 양식을 ' + (f.on ? '사용' : '중지') + '으로 바꿨습니다.'); });
  App.action('form-new', function () {
    App.modal({ title: '양식 추가', body: '<div class="mb-3"><label class="form-label required" for="fn-name">양식 이름</label><input class="form-control" id="fn-name" value="교육 강사료 지급"><div class="invalid-feedback">이름을 입력하세요</div></div><div class="mb-3"><label class="form-label" for="fn-erp">연동</label><select class="form-select" id="fn-erp"><option>ERP 전표 연동</option><option>—</option></select></div><label class="form-label" for="fn-line">결재선</label><select class="form-select" id="fn-line"><option>금액별 자동</option><option>팀장 결재</option><option>원장 결재</option></select>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="form-add">추가</button>' });
  });
  App.action('form-add', function () { var n = document.getElementById('fn-name'); if (!n.value.trim()) { n.classList.add('is-invalid'); return; } A().forms.push({ name: n.value.trim(), erp: document.getElementById('fn-erp').value, on: true, line: document.getElementById('fn-line').value }); log('change', '정보', '결재 양식 추가 — ' + n.value.trim()); App.save(); App.forceClose(); App.render(); App.toast('양식을 추가했습니다.'); });

  // ═════════ 연동 모니터링(원본 Uptime) ═════════
  App.route(/^\/monitor$/, function () {
    var a = A(), fail = a.errors.filter(function (e) { return e.status === '실패'; }).length;
    var rate = (99.2 + (2 - fail) * 0.3).toFixed(1);
    var stat = function (label, val, icon) { return '<div class="col-sm-6 col-lg-3"><div class="card"><div class="card-body"><div class="row align-items-center"><div class="col"><h2 class="subheader mb-1">' + label + '</h2><div class="h3 m-0">' + val + '</div></div><div class="col-auto"><span class="avatar avatar-lg">' + ic(icon) + '</span></div></div></div></div></div>'; };
    var track = function (it) {
      var out = ''; for (var i = 0; i < 60; i++) {
        var k = it.bad[i]; if (i === 59 && it.id === 'voucher' && fail && a.errors[0].status === '실패') k = 'r'; if (i === 59 && it.id === 'payslip' && a.errors[1] && a.errors[1].status === '실패') k = 'y';
        out += '<div class="tracking-block ' + (k === 'r' ? 'bg-danger' : k === 'y' ? 'bg-warning' : 'bg-success') + '" title="' + (60 - i) + '일 전: ' + (k === 'r' ? '장애' : k === 'y' ? '지연' : '정상') + '"></div>';
      }
      return out;
    };
    var nowState = function (it) { var e = a.errors.filter(function (x) { return x.svc === it.id && x.status === '실패'; })[0]; return e ? (it.id === 'voucher' ? ['장애', 'red', 'alert-octagon'] : ['지연', 'yellow', 'alert-triangle']) : ['정상', 'green', 'circle-check']; };
    var html = App.pageHeader({ lead: '<span class="status-indicator status-' + (fail ? 'yellow' : 'green') + ' status-indicator-animated"><span class="status-indicator-circle"></span><span class="status-indicator-circle"></span><span class="status-indicator-circle"></span></span>',
      title: App.L('monitor', '연동 모니터링'), sub: '<ul class="list-inline list-inline-dots mb-0"><li class="list-inline-item"><span class="' + (fail ? 'text-warning' : 'text-green') + '">' + (fail ? '일부 연동 지연' : '모두 정상') + '</span></li><li class="list-inline-item">5분마다 확인</li></ul>',
      actions: '<button type="button" class="btn" data-action="mon-alert">' + ic('bell') + '<span class="btn-label">알림 설정</span></button><button type="button" class="btn btn-primary" data-action="retry-all"' + (fail ? '' : ' disabled') + '>' + ic('refresh') + '<span class="btn-label">전체 재처리</span></button>' }) +
      '<div class="page-body"><div class="container-xl"><div class="row row-cards">' + stat('30일 성공률', rate + '%', 'activity') + stat('오늘 전송', a.todaySent + '건', 'send') + stat('평균 응답', '180ms', 'bolt') + stat('실패', fail + '건', 'alert-triangle') +
      '<div class="col-lg-8"><div class="card h-100"><div class="card-header"><h3 class="card-title">hiXRP 연동 상태</h3><div class="card-actions"><span class="status status-' + (fail ? 'yellow' : 'green') + '"><span class="status-dot status-dot-animated"></span>' + (fail ? '일부 연동 영향' : '모든 연동 정상') + '</span></div></div><div class="list-group list-group-flush">' +
      a.integrations.map(function (it) { var ns = nowState(it); return '<div class="list-group-item" data-integration="' + it.id + '"><div class="d-flex align-items-baseline mb-2"><div class="fw-medium">' + it.name + '</div><span class="ms-2 small text-' + (ns[1] === 'yellow' ? 'warning' : ns[1]) + '">' + ic(ns[2], 'me-1') + '현재 ' + ns[0] + '</span><div class="ms-auto text-secondary">' + it.uptime.toFixed(2) + '% 정상</div></div><div class="tracking">' + track(it) + '</div></div>'; }).join('') +
      '</div><div class="card-footer"><div class="d-flex align-items-center text-secondary"><div>60일 전</div><div class="legend-list mx-auto d-flex gap-3"><span>' + ic('circle-check', 'text-success me-1') + '정상</span><span>' + ic('alert-triangle', 'text-warning me-1') + '지연</span><span>' + ic('alert-octagon', 'text-danger me-1') + '장애</span></div><div>오늘</div></div></div></div></div>' +
      '<div class="col-lg-4"><div class="card h-100"><div class="card-header"><h3 class="card-title">최근 오류</h3></div><div class="list-group list-group-flush">' +
      a.errors.map(function (e, i) { var ok = e.status === '성공'; return '<div class="list-group-item" data-row data-error="' + e.id + '"><div class="row align-items-center"><div class="col-auto"><span class="status-dot status-' + (ok ? 'green' : 'red') + ' d-block"></span></div><div class="col text-truncate"><div class="fw-medium">' + esc(e.title) + '</div><div class="text-secondary small">' + esc(e.ref) + ' · ' + e.time + '</div></div><div class="col-auto">' + (ok ? '<span class="badge bg-green-lt" data-error-status>성공</span>' : '<span class="badge bg-red-lt me-2" data-error-status>실패</span><button type="button" class="btn btn-sm" data-action="retry" data-i="' + i + '">재처리</button>') + '</div></div></div>'; }).join('') +
      '</div><div class="card-header border-top"><h3 class="card-title">최근 전송</h3></div><div class="list-group list-group-flush">' +
      a.sent.slice(0, 5).map(function (x) { return '<div class="list-group-item" data-sent><div class="d-flex"><div class="text-truncate"><div>' + esc(x.what) + '</div><div class="text-secondary small text-truncate">' + esc(x.ref) + ' · ' + x.time + '</div></div><span class="status-text ms-auto ' + App.stClass(x.result) + '">' + x.result + '</span></div></div>'; }).join('') +
      '</div></div></div></div></div></div>';
    return { html: html, nav: 'monitor', title: '연동 모니터링' };
  });
  function retry(i) { var a = A(), e = a.errors[i]; if (e.status === '성공') return; e.status = '성공'; e.time = nowTime() + ' 재처리'; a.sent.unshift({ time: nowTime(), what: e.svc === 'voucher' ? '전표 생성(재처리)' : '급여명세 수신(재처리)', ref: e.ref, result: '성공' }); a.todaySent++; log('change', '정보', '연동 재처리 성공 — ' + e.title + ' (' + e.ref + ')'); }
  App.action('retry', function (el) { retry(+el.dataset.i); App.save(); App.render(); App.toast('재처리했습니다. 상태: 성공'); });
  App.action('retry-all', function () { A().errors.forEach(function (e, i) { retry(i); }); App.save(); App.render(); App.toast('실패 건을 모두 재처리했습니다.'); });
  App.action('mon-alert', function () {
    App.modal({ title: '알림 설정', body: '<div class="check-line">' + cb({ sw: true, checked: true, label: '장애 즉시 알림' }) + '<span>장애 즉시 알림 (메신저·메일)</span></div><div class="check-line">' + cb({ sw: true, checked: true, label: '지연 10분 이상 알림' }) + '<span>지연 10분 이상 알림</span></div><div class="check-line">' + cb({ sw: true, checked: false, label: '매일 아침 요약' }) + '<span>매일 08:30 요약 메일</span></div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="mon-alert-ok">저장</button>' });
  });
  App.action('mon-alert-ok', function () { App.forceClose(); App.toast('알림 설정을 저장했습니다.'); });

  // ═════════ 로그·감사(원본 Logs 2단 카드) ═════════
  var LTABS = [['access', '접속'], ['change', '중요 데이터 변경'], ['privacy', '개인정보 조회'], ['doc', '문서 감사']];
  App.route(/^\/logs(?:\/([a-z]+))?$/, function (tab) {
    tab = tab || 'access'; var a = A(), kind = App.ui.logKind || '전체', per = App.ui.logPer || '최근 7일';
    var rows = a.logs[tab].filter(function (l) { return tab !== 'doc' || kind === '전체' || l.kind === kind; });
    var lvBadge = function (lv) { return '<span class="badge ' + ({ '정보': 'bg-green', '경고': 'bg-orange', '오류': 'bg-red' }[lv] || 'bg-secondary') + ' text-white">' + lv + '</span>'; };
    var counts = { '정보': 0, '경고': 0, '오류': 0 }; a.logs[tab].forEach(function (l) { counts[l.lv]++; });
    var html = App.page({ title: App.L('logs', '로그·감사'), actions: '<button type="button" class="btn btn-primary" data-action="log-export" data-tab="' + tab + '">' + ic('download') + '<span class="btn-label">내보내기</span></button>' },
      '<ul class="nav nav-bordered mb-4">' + LTABS.map(function (t) { return '<li class="nav-item"><a class="nav-link' + (tab === t[0] ? ' active' : '') + '" href="#/logs/' + t[0] + '"' + (tab === t[0] ? ' aria-current="page"' : '') + '><span class="bold-reserve" data-text="' + t[1] + '"><span>' + t[1] + '</span></span></a></li>'; }).join('') + '</ul>' +
      '<div class="row row-cards"><div class="col-lg-6"><div class="card"><div class="card-body"><h2>조회 조건</h2><label class="form-label" for="log-per">기간</label><select class="form-select mb-3" id="log-per" data-change="log-per">' + ['오늘', '최근 7일', '최근 30일', '최근 1년'].map(function (p) { return '<option' + (p === per ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select>' +
      (tab === 'doc' ? '<label class="form-label" for="log-kind">유형</label><select class="form-select mb-3" id="log-kind" data-change="log-kind">' + ['전체', '열람', '다운로드', '삭제', '권한 변경', '반출', '저장'].map(function (k) { return '<option' + (k === kind ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select>' : '') +
      '<h2 class="mt-3">요약</h2><pre class="mb-0">기간        ' + per + '\n전체        ' + a.logs[tab].length + '건\n정보        ' + counts['정보'] + '건\n경고        ' + counts['경고'] + '건\n오류        ' + counts['오류'] + '건\n보관 기간   1년 이상</pre></div></div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-body"><h2>' + LTABS.filter(function (t) { return t[0] === tab; })[0][1] + ' 로그</h2><div class="d-flex flex-wrap gap-2 mb-3">' + lvBadge('정보') + lvBadge('경고') + lvBadge('오류') + '</div></div>' +
      '<div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>일시</th><th>레벨</th><th>사용자</th><th>내용</th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (l) { return '<tr data-row data-log-kind="' + (l.kind || '') + '"><td class="text-secondary text-nowrap">' + l.t + '</td><td>' + lvBadge(l.lv) + '</td><td>' + esc(l.who) + '</td><td>' + esc(l.what) + '</td></tr>'; }).join('') : '<tr><td colspan="4"><div class="empty py-4"><p class="empty-title">조건에 맞는 기록이 없습니다</p><div class="empty-action"><button type="button" class="btn" data-action="log-clear">필터 지우기</button></div></div></td></tr>') +
      '</tbody></table></div></div></div></div>');
    return { html: html, nav: 'logs', title: '로그·감사' };
  });
  App.action('log-kind', function (el) { App.ui.logKind = el.value; App.render(); });
  App.action('log-per', function (el) { App.ui.logPer = el.value; App.render(); });
  App.action('log-clear', function () { App.ui.logKind = '전체'; App.render(); });
  App.action('log-export', function (el) { log('privacy', '정보', '로그 내보내기 — ' + LTABS.filter(function (t) { return t[0] === el.dataset.tab; })[0][1] + ' (CSV)'); App.save(); App.toast('CSV 파일로 내보냈습니다(샘플). 내보내기 이력이 기록됩니다.'); });

  // ═════════ 내 관리 이력(계정 메뉴) — 박도윤 본인 기록만 ═════════
  App.route(/^\/my-history$/, function () {
    var a = A(), rows = [];
    LTABS.forEach(function (t) { a.logs[t[0]].forEach(function (l) { if (l.who === '박도윤') rows.push({ t: l.t, tab: t[1], lv: l.lv, what: l.what }); }); });
    rows.sort(function (x, y) { return x.t < y.t ? 1 : x.t > y.t ? -1 : 0; });
    var html = App.page({ pre: '내 계정', title: '내 관리 이력', sub: '박도윤 · 통합 관리자 · 최근 30일 내 처리 ' + rows.length + '건', actions: '<a href="#/logs" class="btn">' + ic('list-details') + '<span class="btn-label">전체 로그·감사</span></a>' },
      '<div class="card"><div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>일시</th><th>구분</th><th>레벨</th><th>내가 한 일</th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (r) { return '<tr data-row><td class="text-secondary text-nowrap">' + r.t + '</td><td><span class="badge bg-secondary-lt">' + r.tab + '</span></td><td>' + r.lv + '</td><td>' + esc(r.what) + '</td></tr>'; }).join('') : '<tr><td colspan="4"><div class="empty py-4"><p class="empty-title">처리한 기록이 없습니다</p></div></td></tr>') +
      '</tbody></table></div><div class="card-footer text-secondary">다른 관리자·사용자 기록은 \'로그·감사\'에서 봅니다.</div></div>');
    return { html: html, nav: 'logs', title: '내 관리 이력' };
  });

  App.start({
    app: 'admin', me: 'park', home: '#/dashboard',
    nav: [
      { key: 'dashboard', label: '운영 대시보드', icon: 'layout-dashboard', href: '#/dashboard' },
      { key: 'corp', label: '법인·조직', icon: 'building-community', href: '#/corp' },
      { key: 'users', label: '사용자·단말', icon: 'users', href: '#/users' },
      { key: 'roles', label: '메뉴 권한', icon: 'key', href: '#/roles' },
      { key: 'policy', label: '문서함 정책', icon: 'shield-lock', href: '#/policy' },
      { key: 'approval-settings', label: '결재 설정', icon: 'adjustments', href: '#/approval-settings' },
      { key: 'monitor', label: '연동 모니터링', icon: 'plug-connected', href: '#/monitor' },
      { key: 'logs', label: '로그·감사', icon: 'list-details', href: '#/logs' }
    ]
  });
})(window);
