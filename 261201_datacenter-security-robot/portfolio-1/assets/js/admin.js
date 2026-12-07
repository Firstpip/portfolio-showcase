/* 관리자 화면 admin.html — 메뉴 9개. 원본: users / tables / datatables / logs / map-fullsize / settings */
(function (root) {
  'use strict';
  var DB = root.DB, App = root.App, icon = root.icon, Floor = root.Floor, esc = App.esc;
  var S = function () { return DB.state(); };
  var me = function () { return DB.session(); };
  var wrap = function (screen, inner) { return '<div class="container-xl" data-testid="page-container"><main data-screen="' + screen + '">' + inner + '</main></div>'; };
  var ROLE = { lead: ['관제 책임자', 'bg-primary-lt'], operator: ['관제 운영자', 'bg-info-lt'], admin: ['관리자', 'bg-orange-lt'], viewer: ['열람', 'bg-gray-lt'] };
  var siteName = function (id) { var x = S().sites.filter(function (s) { return s.id === id; })[0]; return x ? x.name : id; };

  /* =========================================================== 사용자와 권한 */
  var userUi = { q: '' };
  function users() {
    var s = S();
    var h = App.pageHeader({ pretitle: '관리자 · 사용자 ' + s.users.length + '명', title: '사용자와 권한', sub: '역할과 사이트별 접근 권한을 관리합니다',
      actions: '<div class="input-icon" style="width:200px">' + icon('search') + '<label class="sr-only" for="u-q">사용자 검색</label><input class="form-control" id="u-q" type="search" placeholder="이름·직무 검색" value="' + esc(userUi.q) + '"></div><button type="button" class="btn btn-primary" id="u-new">' + icon('userPlus') + '새 사용자</button>' });
    return wrap('users', h + '<div class="page-body"><div class="row" id="u-grid"></div></div>');
  }
  function userGrid(el) {
    var q = userUi.q.trim();
    var list = S().users.filter(function (u) { return !q || (u.name + u.title + ROLE[u.role][0]).indexOf(q) >= 0; });
    el.innerHTML = list.length ? list.map(function (u) {
      var R = ROLE[u.role];
      return '<div class="col-3"><div class="card user-card' + (u.active ? '' : ' disabled') + '" data-testid="user-card"><div class="card-body">' +
        (u.avatar ? '<img class="avatar" src="' + App.img(u.avatar) + '" alt="">' : '<span class="avatar">' + esc(u.name.slice(0, 1)) + '</span>') +
        '<div class="uc-name">' + esc(u.name) + '</div><div class="uc-role">' + esc(u.title) + '</div>' +
        '<div class="uc-badges"><span class="badge ' + R[1] + '">' + R[0] + '</span>' + (u.admin && u.role !== 'admin' ? '<span class="badge bg-orange-lt">관리자</span>' : '') + (u.active ? '' : '<span class="badge bg-danger-lt">' + icon('ban') + '사용 중지</span>') + '</div>' +
        '<div class="uc-sites">' + icon('building', 'icon-sm') + ' ' + u.sites.map(siteName).join(' · ') + '</div></div>' +
        '<div class="uc-actions"><button type="button" data-perm="' + u.id + '">' + icon('key') + '권한 편집</button>' +
        (u.active ? '<button type="button" data-suspend="' + u.id + '"' + (u.id === 'u1' ? ' disabled aria-disabled="true" title="내 계정은 중지할 수 없습니다" style="opacity:.5;cursor:not-allowed"' : '') + '>' + icon('ban') + '사용 중지</button>' : '<button type="button" data-activate="' + u.id + '">' + icon('userCheck') + '다시 사용</button>') + '</div></div></div>';
    }).join('') : '<div class="col-12"><div class="card"><div class="empty"><div class="empty-icon">' + icon('search') + '</div><div class="empty-title">찾는 사용자가 없습니다</div><p>이름이나 직무로 다시 검색하세요.</p><button type="button" class="btn" id="u-clear">' + icon('refresh') + '검색 지우기</button></div></div></div>';
  }
  function usersMount(el) {
    var g = el.querySelector('#u-grid'); userGrid(g);
    el.querySelector('#u-q').addEventListener('input', function () { userUi.q = this.value; userGrid(g); });
    el.addEventListener('click', function (e) {
      if (e.target.closest('#u-clear')) { userUi.q = ''; el.querySelector('#u-q').value = ''; userGrid(g); return; }
      var p = e.target.closest('[data-perm]');
      if (p) {
        var u = S().users.filter(function (x) { return x.id === p.getAttribute('data-perm'); })[0];
        App.modal({ title: u.name + ' · 권한 편집', okText: '저장', body:
          '<fieldset style="border:0;padding:0;margin:0 0 16px"><legend class="form-label">역할</legend>' + Object.keys(ROLE).map(function (k) { return '<label class="check radio"><input type="radio" name="role" value="' + k + '"' + (u.role === k ? ' checked' : '') + '><span class="mark">' + icon('check') + '</span><span>' + ROLE[k][0] + ' <span class="text-secondary">' + { lead: '관제 + 승인 + 관리자 콘솔', operator: '관제·대응·원격 제어', admin: '관리자 콘솔 전체', viewer: '조회만' }[k] + '</span></span></label>'; }).join('') + '</fieldset>' +
          '<fieldset style="border:0;padding:0;margin:0"><legend class="form-label">사이트 접근 권한</legend>' + S().sites.map(function (si) { return '<label class="check"><input type="checkbox" name="site" value="' + si.id + '"' + (u.sites.indexOf(si.id) >= 0 ? ' checked' : '') + '><span class="mark">' + icon('check') + '</span><span>' + esc(si.name) + ' <span class="text-secondary">' + esc(si.client) + '</span></span></label>'; }).join('') + '<div class="invalid-feedback" id="perm-err"></div></fieldset>',
          onOk: function (m) {
            var sites = [].slice.call(m.querySelectorAll('input[name=site]:checked')).map(function (i) { return i.value; });
            if (!sites.length) { m.querySelector('#perm-err').textContent = '사이트를 하나 이상 고르세요'; return false; }
            u.role = m.querySelector('input[name=role]:checked').value; u.admin = u.role === 'admin' || u.role === 'lead'; u.sites = sites;
            DB.save(); audit('권한 변경', '역할 ' + ROLE[u.role][0] + ' · 사이트 ' + sites.length + '곳', u.name); App.toast('권한 저장됨', u.name + ' · ' + ROLE[u.role][0] + ' · 사이트 ' + sites.length + '곳'); userGrid(g);
          } });
        return;
      }
      var sp = e.target.closest('[data-suspend]');
      if (sp && !sp.disabled) {
        var u2 = S().users.filter(function (x) { return x.id === sp.getAttribute('data-suspend'); })[0];
        App.confirm(u2.name + ' 사용 중지', u2.name + '(' + esc(u2.title) + ') 계정의 로그인을 막습니다. 기록은 남고 언제든 다시 사용할 수 있습니다.', '사용 중지', function () { u2.active = false; DB.save(); audit('권한 변경', '계정 사용 중지', u2.name); App.toast('사용 중지됨', u2.name); userGrid(g); }, 'btn-danger');
        return;
      }
      var ac = e.target.closest('[data-activate]');
      if (ac) { var u3 = S().users.filter(function (x) { return x.id === ac.getAttribute('data-activate'); })[0]; u3.active = true; DB.save(); audit('권한 변경', '계정 다시 사용', u3.name); App.toast('다시 사용', u3.name); userGrid(g); return; }
      if (e.target.closest('#u-new')) {
        App.modal({ title: '새 사용자', okText: '추가', body: '<div class="mb-field"><label class="form-label" for="nu-name">이름</label><input class="form-control" id="nu-name"><div class="invalid-feedback" id="nu-err"></div></div><div class="mb-field"><label class="form-label" for="nu-title">직무</label><input class="form-control" id="nu-title" value="관제 운영자"></div>' +
          '<div class="mb-field"><label class="form-label" for="nu-role">역할</label><select class="form-select" id="nu-role">' + Object.keys(ROLE).map(function (k) { return '<option value="' + k + '"' + (k === 'operator' ? ' selected' : '') + '>' + ROLE[k][0] + '</option>'; }).join('') + '</select></div>',
          onOk: function (m) { var n = m.querySelector('#nu-name').value.trim(); if (!n) { m.querySelector('#nu-name').classList.add('is-invalid'); m.querySelector('#nu-err').textContent = '이름을 입력하세요'; return false; }
            var r = m.querySelector('#nu-role').value; S().users.push({ id: 'u' + (S().users.length + 1) + Date.now() % 1000, name: n, title: m.querySelector('#nu-title').value.trim() || '관제 운영자', role: r, admin: r === 'admin' || r === 'lead', avatar: '', sites: ['pg1'], active: true }); DB.save(); audit('권한 변경', '사용자 추가 — ' + ROLE[r][0], n); App.toast('사용자 추가됨', n); App.rerender(); } });
      }
    });
  }

  /* =========================================================== 고객사와 사이트 */
  function sites() {
    var s = S(), robots = s.sites.reduce(function (a, x) { return a + x.robots; }, 0);
    var clients = []; s.sites.forEach(function (x) { if (clients.indexOf(x.client) < 0) clients.push(x.client); });
    var h = App.pageHeader({ pretitle: '관리자 · 고객사 ' + clients.length + '곳 · 사이트 ' + s.sites.length + '곳', title: '고객사와 사이트', actions: '<button type="button" class="btn btn-primary" id="site-new">' + icon('plus') + '고객사·사이트 추가</button>' });
    var b = '<div class="page-body"><div class="row"><div class="col-8"><div class="card" data-testid="site-table-card"><div class="card-header"><div style="margin-right:auto"><h3 class="card-title">고객사·사이트</h3><div class="card-desc">데이터센터 사이트별 로봇·센서 배치와 운영 상태</div></div></div>' +
      '<div class="table-responsive"><table class="table"><thead><tr><th>고객사</th><th>사이트</th><th>주소</th><th>관제 면적</th><th>로봇</th><th>센서</th><th>상태</th></tr></thead><tbody>' +
      s.sites.map(function (x) { return '<tr><td class="fw-500 nowrap">' + esc(x.client) + '</td><td class="nowrap">' + esc(x.name) + '</td><td class="text-muted">' + esc(x.addr) + '</td><td class="tnum nowrap">' + App.won(x.area) + '㎡</td><td class="tnum">' + x.robots + '대</td><td class="tnum">' + x.sensors + '개</td><td>' + (x.status === 'on' ? '<span class="badge bg-success-lt">운영</span>' : '<span class="badge bg-warning-lt">구축 중</span>') + '</td></tr>'; }).join('') +
      '</tbody></table></div></div></div>' +
      '<div class="col-4"><div class="card"><div class="card-header"><h3 class="card-title">사이트별 로봇 배치</h3><span class="text-muted">총 ' + robots + '대</span></div><div class="card-body"><div class="bar-list">' +
      s.sites.map(function (x) { return '<div class="bar-row"><div class="bar-fill"><i style="width:' + (x.robots / 8 * 100) + '%"></i><span>' + esc(x.name) + '</span></div><b>' + x.robots + '대</b></div>'; }).join('') + '</div>' +
      '<div class="subheader mt-3 mb-2">운영 현황</div><dl class="dl" style="grid-template-columns:1fr auto"><dt>가동 중 로봇</dt><dd>' + (robots - 3) + '대</dd><dt>오늘 이벤트(전 사이트)</dt><dd>15건</dd><dt>미조치</dt><dd>' + (DB.openEvents().length + 2) + '건</dd></dl></div></div></div></div></div>';
    return wrap('sites', h + b);
  }
  function sitesMount(el) {
    el.querySelector('#site-new').addEventListener('click', function () {
      App.modal({ title: '고객사·사이트 추가', okText: '추가', body: '<div class="mb-field"><label class="form-label" for="ns-client">고객사</label><input class="form-control" id="ns-client" placeholder="예: 새봄데이터(가상)"></div><div class="mb-field"><label class="form-label" for="ns-name">사이트</label><input class="form-control" id="ns-name" placeholder="예: 대전 제3센터"><div class="invalid-feedback" id="ns-err"></div></div>' +
        '<div class="form-row"><div class="mb-field"><label class="form-label" for="ns-area">관제 면적(㎡)</label><input class="form-control" id="ns-area" type="number" value="1500"></div><div class="mb-field"><label class="form-label" for="ns-robots">로봇(대)</label><input class="form-control" id="ns-robots" type="number" value="2"></div></div>',
        onOk: function (m) { var c = m.querySelector('#ns-client').value.trim(), n = m.querySelector('#ns-name').value.trim(); if (!c || !n) { m.querySelector('#ns-err').textContent = '고객사와 사이트 이름을 입력하세요'; return false; }
          S().sites.push({ id: 's' + Date.now() % 100000, client: c, name: n, addr: '주소 입력 전', area: +m.querySelector('#ns-area').value || 0, robots: +m.querySelector('#ns-robots').value || 0, sensors: 0, status: 'build' }); DB.save(); App.toast('사이트 추가됨', c + ' · ' + n); App.rerender(); } });
    });
  }

  /* =========================================================== 로봇과 센서 */
  var devUi = { tab: 'robots', sort: 'id', dir: 1 };
  function devices() {
    var s = S();
    var h = App.pageHeader({ pretitle: '관리자 · 로봇 ' + s.robots.length + '대 · 센서 48개', title: '로봇과 센서', actions: devUi.tab === 'maint' ? '<button type="button" class="btn btn-primary" id="mt-new">' + icon('plus') + '점검 기록</button>' : '' });
    var tabs = '<div class="nav-tabs bare mb-3" role="tablist" aria-label="장치 구분">' + [['robots', '로봇'], ['sensors', '센서'], ['maint', '점검·유지보수']].map(function (t) { return '<button type="button" class="tab" role="tab" data-dev-tab="' + t[0] + '" aria-selected="' + (devUi.tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
    var body;
    if (devUi.tab === 'robots') {
      var list = s.robots.slice();
      var k = { id: function (r) { return r.id; }, state: function (r) { return r.state; }, battery: function (r) { return r.battery; }, loc: function (r) { return r.loc; } }[devUi.sort];
      list.sort(function (a, b) { var x = k(a), y = k(b); return (x < y ? -1 : x > y ? 1 : 0) * devUi.dir; });
      var th = function (key, label) { return '<th aria-sort="' + (devUi.sort === key ? (devUi.dir > 0 ? 'ascending' : 'descending') : 'none') + '"><button type="button" class="th-sort" data-dsort="' + key + '">' + label + icon(devUi.sort === key ? (devUi.dir > 0 ? 'chevUp' : 'chevDown') : 'sort') + '</button></th>'; };
      body = '<div class="card" data-testid="device-table-card"><div class="card-header"><div style="margin-right:auto"><h3 class="card-title">로봇 등록</h3><div class="card-desc">판교 제1센터 · 열 머리를 누르면 정렬합니다</div></div></div><div class="table-responsive"><table class="table" data-testid="device-table"><thead><tr>' + th('id', '로봇') + '<th>모델</th>' + th('state', '상태') + th('battery', '배터리') + th('loc', '위치') + '<th>펌웨어</th><th>등록일</th><th>최근 점검</th></tr></thead><tbody>' +
        list.map(function (r, i) { return '<tr><td class="fw-500 nowrap">' + r.id + ' <span class="text-muted">' + r.name + '</span></td><td class="nowrap">사족보행 QR-2(가상)</td><td>' + App.robotState(r) + '</td><td style="width:140px"><div class="d-flex ai-c gap-2"><span class="tnum" style="width:36px">' + r.battery + '%</span><div class="progress" style="flex:1"><div class="progress-bar ' + (r.battery < 30 ? 'bg-danger-solid' : 'bg-success') + '" style="width:' + r.battery + '%"></div></div></div></td><td class="nowrap">' + r.loc + '</td><td class="tnum">v2.4.' + (i % 3) + '</td><td class="tnum">2026-0' + (3 + i % 4) + '-1' + i + '</td><td class="tnum">' + ['2026-11-14', '2026-11-28', '2026-10-30', '2026-11-20', '2026-12-03', '2026-10-21'][i] + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    } else if (devUi.tab === 'sensors') {
      var sens = [['TH-2F-01', '온습도', '2F A열 상단', '23.4℃ · 41%', '14:58'], ['TH-2F-07', '온습도', '2F B열 상단', '27.9℃ · 39%', '14:58'], ['WL-07', '누수', '1F CRAC-2 하부', '감지(2구간)', '14:58'], ['WL-03', '누수', '1F CRAC-1 하부', '정상', '14:58'], ['SD-1F-04', '연기', '1F 배터리실', '정상', '14:57'], ['DR-2F-D03', '출입문', '2F 랙 D-03', '닫힘', '14:56'], ['PM-UPS-B', '전력', '1F UPS-B 분전반', '96%', '14:58'], ['PM-UPS-A', '전력', '1F UPS-A', '71%', '14:58']];
      body = '<div class="card" data-testid="device-table-card"><div class="card-header"><h3 class="card-title">센서</h3><span class="text-muted">48개 중 8개 표시</span></div><div class="table-responsive"><table class="table" data-testid="device-table"><thead><tr><th>센서</th><th>종류</th><th>위치</th><th>현재값</th><th>마지막 수신</th></tr></thead><tbody>' +
        sens.map(function (x) { return '<tr><td class="fw-500">' + x[0] + '</td><td>' + x[1] + '</td><td>' + x[2] + '</td><td>' + (/감지/.test(x[3]) ? '<span class="badge bg-warning-lt">' + x[3] + '</span>' : x[3]) + '</td><td class="tnum text-muted">' + x[4] + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    } else {
      body = '<div class="card" data-testid="device-table-card"><div class="card-header"><h3 class="card-title">점검·유지보수 이력</h3><span class="text-muted">' + s.maintenance.length + '건</span></div><div class="table-responsive"><table class="table" data-testid="device-table"><thead><tr><th>일자</th><th>로봇</th><th>구분</th><th>내용</th><th>담당</th></tr></thead><tbody>' +
        s.maintenance.map(function (m) { return '<tr><td class="tnum nowrap">' + m.d + '</td><td class="fw-500">' + m.robot + '</td><td><span class="badge bg-info-lt">' + esc(m.kind) + '</span></td><td>' + esc(m.text) + '</td><td>' + esc(m.by) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    }
    return wrap('devices', h + '<div class="page-body">' + tabs + body + '</div>');
  }
  function devicesMount(el) {
    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-dev-tab]'); if (t) { devUi.tab = t.getAttribute('data-dev-tab'); App.rerender(); var n = document.querySelector('[data-dev-tab="' + devUi.tab + '"]'); if (n) n.focus(); return; }
      var so = e.target.closest('[data-dsort]'); if (so) { var k = so.getAttribute('data-dsort'); if (devUi.sort === k) devUi.dir *= -1; else { devUi.sort = k; devUi.dir = 1; } App.rerender(); return; }
      if (e.target.closest('#mt-new')) { maintModal(''); }
    });
  }

  /* =========================================================== 외부 시스템 연동 */
  var intUi = { tab: 'acs', checking: false };
  var INT = {
    acs: { name: '출입통제시스템(가상)', url: 'GET https://acs.pangyo1.korvix.example/api/v2/events?since=14:50', owner: '보안팀 오세훈', src: 'ACS 게이트웨이 (판교 제1센터)', logs: ['14:58:02 [INFO] 출입 이벤트 12건 수신', '14:52:40 [INFO] 출입구 C 카드 인증 성공 — 시설팀', '14:31:41 [WARN] 출입구 C 미등록 인원 — EV-1206-013 연결', '14:31:40 [DEBUG] 얼굴인식 결과 매칭 실패(유사도 0.41)', '14:20:11 [INFO] 정기 동기화 완료 (사용자 312명)', '13:58:09 [ERROR] 응답 지연 2.1초 — 자동 재시도 성공'] },
    fire: { name: '화재수신반(가상)', url: 'GET https://fire.pangyo1.korvix.example/api/status', owner: '시설팀 정민수', src: '화재수신반 연동 서버 (P형 1급)', logs: ['14:58:10 [INFO] 감지기 212개 정상', '09:12:02 [WARN] SD-1F-04 연기 감지 — EV-1206-010 연결', '09:21:40 [INFO] SD-1F-04 복구', '06:00:00 [INFO] 일일 자가진단 정상'] },
    epms: { name: '전력감시(EPMS, 가상)', url: 'GET https://epms.pangyo1.korvix.example/api/feeders', owner: '시설팀 정민수', src: 'EPMS 수집 서버', logs: ['14:40:11 [INFO] 분전반 18개 수집', '07:48:15 [WARN] UPS-B 과전류 118% — EV-1206-009 연결', '08:15:30 [INFO] UPS-B 정상 범위 복귀'] }
  };
  function integrations() {
    var s = S(), it = INT[intUi.tab], st = s.integrations[intUi.tab];
    var h = App.pageHeader({ pretitle: '관리자 · 연동 3종', title: '외부 시스템 연동' });
    var tabs = '<div class="nav-tabs bare mb-3" role="tablist" aria-label="연동 시스템">' + [['acs', '출입통제'], ['fire', '화재수신반'], ['epms', '전력감시(EPMS)']].map(function (t) { return '<button type="button" class="tab" role="tab" data-int-tab="' + t[0] + '" aria-selected="' + (intUi.tab === t[0]) + '">' + t[1] + (s.integrations[t[0]].timeout ? ' <span class="badge bg-danger-lt">오류</span>' : '') + '</button>'; }).join('') + '</div>';
    var timing = st.ms ? 'DNS 조회           ' + st.ms[0] + ' ms\nTLS 연결           ' + st.ms[1] + ' ms\n첫 바이트          ' + st.ms[2] + ' ms\n전체 응답          ' + st.ms[3] + ' ms\n상태               200 OK' : 'DNS 조회           9 ms\nTLS 연결           27 ms\n첫 바이트          —\n전체 응답          시간 초과(5,000 ms)\n상태               응답 없음';
    var b = '<div class="page-body">' + tabs + '<div class="row"><div class="col-6"><div class="card" data-testid="integration-card"><div class="card-body">' +
      '<div class="d-flex ai-c gap-2 mb-3"><h3 class="card-title" style="margin-right:auto">' + it.name + '</h3>' + (st.timeout ? '<span class="badge bg-danger-lt">' + icon('alertCircle') + '시간 초과</span>' : '<span class="badge bg-success-lt">' + icon('check') + '연결됨</span>') + '</div>' +
      '<div class="section-title">연결 주소</div><div class="code-box">' + esc(it.url) + '</div>' +
      '<div class="section-title">응답 시간</div><div class="code-box" data-testid="integration-timing">' + esc(timing) + '</div>' +
      '<div class="section-title">마지막 응답</div><p>' + (st.timeout ? '<span class="text-danger fw-500">응답 없음</span> · 마지막 정상 ' + st.last : '<span class="text-success fw-500">200 OK</span> · ' + st.last) + '</p>' +
      '<div class="section-title">담당</div><p>' + esc(it.owner) + '</p>' +
      '<div class="d-flex gap-2 mt-3"><button type="button" class="btn ' + (st.timeout ? 'btn-primary' : '') + '" id="int-check"' + (intUi.checking ? ' disabled' : '') + '>' + icon('refresh') + (intUi.checking ? '확인 중…' : st.timeout ? '다시 확인' : '연결 확인') + '</button></div>' +
      '<p class="text-secondary mt-2">로컬 모의 응답입니다. 실제 연동은 구축 범위입니다.</p></div></div></div>' +
      '<div class="col-6"><div class="card"><div class="card-body"><div class="section-title">연동 로그</div><div class="code-box" style="max-height:220px;overflow:auto">' + it.logs.map(esc).join('\n') + '</div>' +
      '<div class="section-title">로그 수준</div><div class="d-flex gap-2"><span class="badge bg-info-lt">정보</span><span class="badge bg-warning-lt">경고</span><span class="badge bg-danger-lt">오류</span><span class="badge bg-gray-lt">디버그</span></div>' +
      '<div class="section-title">로그 출처</div><p>' + esc(it.src) + '</p></div></div></div></div></div>';
    return wrap('integrations', h + b);
  }
  function integrationsMount(el) {
    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-int-tab]'); if (t) { intUi.tab = t.getAttribute('data-int-tab'); App.rerender(); var n = document.querySelector('[data-int-tab="' + intUi.tab + '"]'); if (n) n.focus(); return; }
      if (e.target.closest('#int-check')) {
        intUi.checking = true; App.rerender();
        setTimeout(function () {
          intUi.checking = false; var st = S().integrations[intUi.tab];
          if (intUi.tab === 'epms') { st.timeout = true; st.ms = null; App.toast('연결 확인 실패', '전력감시 — 시간 초과(5초)', true); }
          else { st.ms = st.ms.map(function (v) { return Math.max(5, Math.round(v * (0.8 + Math.random() * 0.4))); }); st.last = DB.nowS(); App.toast('연결 확인', INT[intUi.tab].name + ' · 200 OK · ' + st.ms[3] + 'ms'); }
          DB.save(); if (App.cur.key === 'integrations') App.rerender(); var b2 = document.getElementById('int-check'); if (b2) b2.focus();
        }, 900);
      }
    });
  }

  /* =========================================================== 이벤트 로그 */
  var logUi = { q: '', period: '7d', kind: '' };
  function logRows() {
    var s = S(), rows = [];
    s.events.forEach(function (e) { e.history.forEach(function (h) { rows.push({ d: '2026-12-06', t: h.t, kind: /출동|조치/.test(h.text) ? '이벤트 대응' : '이벤트', target: e.id + ' ' + e.loc, text: h.text, who: h.who }); }); });
    s.commands.forEach(function (c) { rows.push({ d: '2026-12-06', t: c.t, kind: '로봇 명령', target: c.robot, text: c.text, who: c.by }); });
    [['2026-12-06', '08:58:12', '접속', '김도윤', '로그인 (10.20.3.14)', '김도윤'], ['2026-12-06', '08:40:03', '접속', '이서연', '로그인 (10.20.3.22)', '이서연'], ['2026-12-05', '18:20:44', '설정', '보고서', 'RP-1205 승인', '최유나'], ['2026-12-05', '16:02:10', '연동', '출입통제', '정기 동기화 완료', '시스템'],
      ['2026-12-05', '11:15:31', '이벤트', 'EV-1205-006 2F 랙 B-07 후면', '열 이상(주의) 41.2℃ 탐지', 'R-02 순찰 2호기'], ['2026-12-04', '22:41:09', '이벤트', 'EV-1204-003 2F 랙 B-05', '랙 도어 개방 탐지', 'R-01 순찰 1호기'], ['2026-12-03', '10:12:00', '설정', '위험등급 기준', '열 이상 높음 기준 45℃로 변경', '최유나'], ['2026-11-29', '09:31:27', '연동', '화재수신반', '감지기 교체 반영', '시스템'],
      ['2026-11-20', '14:05:55', '이벤트', 'EV-1120-002 2F 랙 B-07', '열 이상(주의) 40.6℃', 'R-02 순찰 2호기']].forEach(function (r) { rows.push({ d: r[0], t: r[1], kind: r[2], target: r[3], text: r[4], who: r[5] }); });
    rows.sort(function (a, b) { var x = a.d + a.t, y = b.d + b.t; return x < y ? 1 : -1; });
    return rows;
  }
  function filteredLogs() {
    var q = logUi.q.trim().toLowerCase(), from = { today: '2026-12-06', '7d': '2026-11-30', '30d': '2026-11-06' }[logUi.period];
    return logRows().filter(function (r) { return r.d >= from && (!logUi.kind || r.kind.indexOf(logUi.kind) === 0) && (!q || (r.target + r.text + r.who + r.kind).toLowerCase().indexOf(q) >= 0); });
  }
  function logs() {
    var h = App.pageHeader({ pretitle: '관리자 · 운영 데이터', title: '이벤트 로그 조회' });
    var b = '<div class="page-body"><div class="card mb-3"><div class="card-body" style="padding:16px 20px"><div class="d-flex gap-2 ai-c" style="flex-wrap:wrap">' +
      '<div class="input-icon" style="flex:1;min-width:220px">' + icon('search') + '<label class="sr-only" for="lg-q">검색</label><input class="form-control" id="lg-q" type="search" placeholder="대상·내용·처리자 검색 (예: B-07)" value="' + esc(logUi.q) + '" data-testid="log-search"></div>' +
      '<label class="sr-only" for="lg-period">기간</label><select class="form-select" id="lg-period" style="width:150px"><option value="today"' + (logUi.period === 'today' ? ' selected' : '') + '>오늘</option><option value="7d"' + (logUi.period === '7d' ? ' selected' : '') + '>최근 7일</option><option value="30d"' + (logUi.period === '30d' ? ' selected' : '') + '>최근 30일</option></select>' +
      '<label class="sr-only" for="lg-kind">구분</label><select class="form-select" id="lg-kind" style="width:150px">' + [['', '구분 전체'], ['이벤트', '이벤트'], ['로봇 명령', '로봇 명령'], ['접속', '접속'], ['설정', '설정'], ['연동', '연동']].map(function (o) { return '<option value="' + o[0] + '"' + (logUi.kind === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="btn btn-primary" id="lg-csv" data-testid="log-csv">' + icon('download') + 'CSV 다운로드</button></div></div></div>' +
      '<div class="card" data-testid="log-table-card"><div class="card-header"><h3 class="card-title">로그</h3><span class="text-muted" id="lg-count"></span></div><div id="lg-table"></div></div></div>';
    return wrap('logs', h + b);
  }
  function logTable(el, cnt) {
    var rows = filteredLogs();
    cnt.textContent = rows.length + '건';
    el.innerHTML = rows.length ? '<div class="table-responsive"><table class="table" data-testid="log-table"><thead><tr><th>시각</th><th>구분</th><th>대상</th><th>내용</th><th>처리자</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td class="tnum nowrap text-muted">' + r.d.slice(5) + ' ' + r.t + '</td><td><span class="badge ' + ({ '이벤트': 'bg-orange-lt', '이벤트 대응': 'bg-success-lt', '로봇 명령': 'bg-primary-lt', '접속': 'bg-gray-lt', '설정': 'bg-info-lt', '연동': 'bg-warning-lt' }[r.kind]) + '">' + r.kind + '</span></td><td class="nowrap">' + esc(r.target) + '</td><td>' + esc(r.text) + '</td><td class="nowrap">' + esc(r.who) + '</td></tr>'; }).join('') + '</tbody></table></div>'
      : '<div class="empty"><div class="empty-icon">' + icon('search') + '</div><div class="empty-title">조건에 맞는 로그가 없습니다</div><p>검색어·기간·구분을 바꿔 보세요.</p><button type="button" class="btn" id="lg-clear">' + icon('refresh') + '필터 초기화</button></div>';
  }
  function logsMount(el) {
    var t = el.querySelector('#lg-table'), c = el.querySelector('#lg-count'); logTable(t, c);
    el.querySelector('#lg-q').addEventListener('input', function () { logUi.q = this.value; logTable(t, c); });
    el.querySelector('#lg-period').addEventListener('change', function () { logUi.period = this.value; logTable(t, c); });
    el.querySelector('#lg-kind').addEventListener('change', function () { logUi.kind = this.value; logTable(t, c); });
    el.addEventListener('click', function (e) {
      if (e.target.closest('#lg-clear')) { logUi = { q: '', period: '7d', kind: '' }; el.querySelector('#lg-q').value = ''; el.querySelector('#lg-period').value = '7d'; el.querySelector('#lg-kind').value = ''; logTable(t, c); }
      if (e.target.closest('#lg-csv')) {
        var rows = filteredLogs(), q = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
        var csv = '﻿' + ['일자,시각,구분,대상,내용,처리자'].concat(rows.map(function (r) { return [r.d, r.t, r.kind, r.target, r.text, r.who].map(q).join(','); })).join('\r\n');
        App.download('KORVIX_이벤트로그_' + (logUi.q ? logUi.q.replace(/[^\w가-힣-]/g, '') + '_' : '') + '20261206.csv', csv, 'text/csv;charset=utf-8'); App.toast('CSV 다운로드', rows.length + '건');
      }
    });
  }

  /* =========================================================== 평면도 편집 */
  var edUi = { floor: '2F', tool: 'select', sel: null };
  function floorEditor() {
    var s = S(), d = s.floorDraft, z = d.zones.filter(function (x) { return x.id === edUi.sel; })[0];
    var dirty = JSON.stringify(s.floorDraft) !== JSON.stringify(s.floor);
    var tools = [['select', '선택', 'pointer'], ['rack', '랙 추가', 'server'], ['checkpoint', '체크포인트 추가', 'flag'], ['hazard', '위험구역 지정', 'alert'], ['restricted', '진입 제한 지정', 'ban'], ['normal', '일반 구역으로', 'square']];
    var html = '<main data-screen="floor-editor" class="floor-wrap editor-grid">' +
      '<div class="ed-tools"><div class="card"><div class="card-body">' +
      '<div class="page-pretitle" data-testid="page-pretitle">관리자 · ' + (edUi.floor === '2F' ? '2F 전산실' : '1F 전력·배터리실') + ' · ' + (dirty ? '초안' : '게시됨') + '</div><h2 class="page-title" data-testid="page-title">평면도 편집</h2>' +
      '<div class="btn-group mt-2 w-100" role="group" aria-label="층 선택"><button type="button" class="btn" style="flex:1" data-efloor="1F" aria-pressed="' + (edUi.floor === '1F') + '">1F</button><button type="button" class="btn" style="flex:1" data-efloor="2F" aria-pressed="' + (edUi.floor === '2F') + '">2F</button></div>' +
      '<div class="subheader mt-3 mb-2">도구</div>' + tools.map(function (t) { return '<button type="button" class="tool-btn" data-tool="' + t[0] + '" aria-pressed="' + (edUi.tool === t[0]) + '">' + icon(t[2]) + t[1] + '</button>'; }).join('') +
      '<p class="text-secondary mt-2">' + (edUi.tool === 'rack' || edUi.tool === 'checkpoint' ? '평면도 빈 곳을 누르면 추가됩니다.' : edUi.tool === 'select' ? '구역을 눌러 선택하고 오른쪽에서 속성을 바꿉니다.' : '구역을 누르면 바로 지정됩니다.') + '</p></div></div></div>' +
      '<div class="ed-props"><div class="card"><div class="card-header"><h3 class="card-title">속성</h3>' + (dirty ? '<span class="badge bg-warning-lt">저장 안 됨</span>' : '<span class="badge bg-success-lt">저장됨</span>') + '</div><div class="card-body">' +
      (z ? '<div class="mb-field"><div class="form-label">선택한 구역</div><div class="fw-600">' + esc(z.name) + '</div><div class="text-secondary">' + z.floor + ' · ' + z.w + '×' + z.h + '</div></div>' +
        '<div class="mb-field"><label class="form-label" for="z-type">구역 유형</label><select class="form-select" id="z-type" data-testid="zone-type"><option value="normal"' + (z.type === 'normal' ? ' selected' : '') + '>일반</option><option value="hazard"' + (z.type === 'hazard' ? ' selected' : '') + '>위험구역</option><option value="restricted"' + (z.type === 'restricted' ? ' selected' : '') + '>진입 제한(로봇 경로 제외)</option></select></div>'
        : '<p class="text-muted mb-3">평면도에서 구역을 선택하세요.</p>') +
      '<div class="text-secondary mb-2">구역 ' + d.zones.length + ' · 체크포인트 ' + d.checkpoints.length + ' · 추가 랙 ' + d.extraRacks.length + '</div>' +
      '<button type="button" class="btn btn-primary btn-block" id="ed-save" data-testid="floor-save"' + (dirty ? '' : ' disabled') + '>' + icon('check') + '저장</button>' +
      '<div class="d-flex gap-2 mt-2"><button type="button" class="btn" style="flex:1" id="ed-json" data-testid="floor-json">' + icon('json') + 'JSON 내보내기</button></div>' +
      '<label class="btn btn-block mt-2" style="position:relative;overflow:hidden">' + icon('photo') + '도면 이미지 교체<input type="file" accept="image/*" id="ed-bg" style="position:absolute;inset:-2px;width:calc(100% + 4px);height:calc(100% + 4px);opacity:0;cursor:pointer"></label>' +
      (d.background ? '<button type="button" class="btn btn-ghost btn-block mt-1" id="ed-bg-clear">도면 이미지 지우기</button>' : '') +
      '<button type="button" class="btn btn-ghost btn-block mt-1" id="ed-revert"' + (dirty ? '' : ' disabled') + '>변경 취소</button></div></div></div>' +
      '<div class="floor-canvas" data-testid="floor-editor-canvas" id="ed-canvas">' + Floor.svg({ floor: edUi.floor, layers: { route: true, hazard: true }, editor: true, data: d, selectedZone: edUi.sel, viewBox: '392 30 976 748' }) + '</div></main>';
    return html;
  }
  function floorEditorMount(el) {
    var s = S(), d = s.floorDraft;
    var pick = function (zid) {
      var z = d.zones.filter(function (x) { return x.id === zid; })[0];
      if (['hazard', 'restricted', 'normal'].indexOf(edUi.tool) >= 0) { z.type = edUi.tool; App.toast('구역 유형 변경(초안)', z.name + ' → ' + Floor.ZONE_STYLE[z.type].label); }
      edUi.sel = zid; DB.save(); App.rerender(); var n = document.querySelector('[data-zone="' + zid + '"]'); if (n) n.focus();
    };
    el.addEventListener('click', function (e) {
      var f = e.target.closest('[data-efloor]'); if (f) { edUi.floor = f.getAttribute('data-efloor'); edUi.sel = null; App.rerender(); return; }
      var t = e.target.closest('[data-tool]'); if (t) { edUi.tool = t.getAttribute('data-tool'); App.rerender(); var n = document.querySelector('[data-tool="' + edUi.tool + '"]'); if (n) n.focus(); return; }
      var zn = e.target.closest('[data-zone]'); if (zn && (edUi.tool !== 'rack' && edUi.tool !== 'checkpoint')) { pick(zn.getAttribute('data-zone')); return; }
      var svg = e.target.closest('svg.floor-svg');
      if (svg && (edUi.tool === 'rack' || edUi.tool === 'checkpoint')) {
        var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var lp = pt.matrixTransform(svg.getScreenCTM().inverse()), x = Math.round(lp.x), y = Math.round(lp.y);
        if (edUi.tool === 'rack') d.extraRacks.push({ floor: edUi.floor, x: x, y: y }); else d.checkpoints.push({ id: 'cp' + (d.checkpoints.length + 1), floor: edUi.floor, x: x, y: y });
        DB.save(); App.toast(edUi.tool === 'rack' ? '랙 추가(초안)' : '체크포인트 추가(초안)', edUi.floor + ' · (' + x + ', ' + y + ')'); App.rerender(); return;
      }
      if (e.target.closest('#ed-save')) { s.floor = JSON.parse(JSON.stringify(d)); DB.save(); audit('평면도 저장', '평면도 게시(구역 ' + d.zones.length + ' · 체크포인트 ' + d.checkpoints.length + ')', '판교 제1센터 평면도'); App.toast('평면도 저장됨', '관제 화면 평면도에 반영됩니다'); App.rerender(); return; }
      if (e.target.closest('#ed-revert')) { s.floorDraft = JSON.parse(JSON.stringify(s.floor)); DB.save(); App.rerender(); return; }
      if (e.target.closest('#ed-bg-clear')) { d.background = ''; DB.save(); App.rerender(); return; }
      if (e.target.closest('#ed-json')) {
        var out = { site: '판교 제1센터', version: '2026-12-06', unit: 'px(1px≈0.1m)', floors: ['1F', '2F'].map(function (fl) { return { floor: fl, zones: d.zones.filter(function (z) { return z.floor === fl; }), checkpoints: d.checkpoints.filter(function (c) { return c.floor === fl; }), extraRacks: d.extraRacks.filter(function (c) { return c.floor === fl; }) }; }), note: 'type: normal | hazard(위험구역) | restricted(진입 제한, 로봇 경로 제외). 시연용 샘플 구조.' };
        App.download('KORVIX_평면도_판교제1센터.json', JSON.stringify(out, null, 2), 'application/json'); App.toast('JSON 내보내기', '구역 ' + d.zones.length + ' · 체크포인트 ' + d.checkpoints.length);
      }
    });
    el.addEventListener('keydown', function (e) { var z = e.target.closest && e.target.closest('[data-zone]'); if (z && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(z.getAttribute('data-zone')); } });
    el.addEventListener('change', function (e) {
      if (e.target.id === 'z-type') { var z = d.zones.filter(function (x) { return x.id === edUi.sel; })[0]; z.type = e.target.value; DB.save(); App.rerender(); var n = document.getElementById('z-type'); if (n) n.focus(); }
      if (e.target.id === 'ed-bg' && e.target.files[0]) {
        var rd = new FileReader(); rd.onload = function () { d.background = rd.result; try { DB.save(); } catch (er) { /* 큰 이미지는 저장하지 않고 미리보기만 */ } App.toast('도면 이미지 교체(미리보기)', e.target.files[0].name); App.rerender(); }; rd.readAsDataURL(e.target.files[0]);
      }
    });
  }

  /* =========================================================== 시스템 설정 */
  var setUi = { pane: 'general' };
  var PANES = [['general', '일반'], ['alerts', '알림 정책'], ['risk', '위험등급 기준'], ['retention', '데이터 보관'], ['security', '보안·접속']];
  function paneHtml(st) {
    var p = setUi.pane;
    if (p === 'general') return '<div class="form-row" style="--cols:3"><div class="mb-field"><label class="form-label" for="st-site">사이트 이름</label><input class="form-control" id="st-site" data-k="siteName" value="' + esc(st.siteName) + '"></div><div class="mb-field"><label class="form-label" for="st-tz">시간대</label><select class="form-select" id="st-tz" data-k="tz"><option' + (st.tz.indexOf('Seoul') >= 0 ? ' selected' : '') + '>Asia/Seoul (UTC+9)</option><option>UTC</option></select></div><div class="mb-field"><label class="form-label" for="st-ref">관제 화면 새로고침 주기</label><select class="form-select" id="st-ref" data-k="refresh">' + ['3', '5', '10', '30'].map(function (v) { return '<option value="' + v + '"' + (st.refresh === v ? ' selected' : '') + '>' + v + '초</option>'; }).join('') + '</select></div></div>' +
      '<div class="section-title">관제 화면</div><p class="text-muted">로봇 상태·배터리·위치는 새로고침 주기마다 갱신됩니다. 영상은 별도 스트림으로 받습니다.</p>';
    if (p === 'alerts') return '<div class="table-responsive"><table class="table"><thead><tr><th>위험등급</th><th>화면</th><th>소리</th><th>문자</th></tr></thead><tbody>' + ['critical', 'high', 'caution', 'info'].map(function (r) {
      return '<tr><td>' + App.riskBadge(r).replace('data-testid="risk-badge"', '') + '</td>' + ['화면', '소리', '문자'].map(function (ch, i) { return '<td><label class="switch"><input type="checkbox" data-alert="' + r + '-' + i + '"' + (st.alerts[r][i] ? ' checked' : '') + ' aria-label="' + DB.RISK[r].label + ' ' + ch + ' 알림"><span class="track"></span></label></td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table></div><p class="text-secondary mt-2">로봇 이상·통신 장애는 위험등급 \'높음\' 정책을 따릅니다.</p>';
    if (p === 'risk') return '<p class="text-muted mb-3">열화상 측정 온도 기준(서버 랙 후면)</p><div class="form-row" style="--cols:3">' + [['tCaution', '주의'], ['tHigh', '높음'], ['tCritical', '긴급']].map(function (x) { return '<div class="mb-field"><label class="form-label" for="st-' + x[0] + '">' + x[1] + ' (℃ 이상)</label><input class="form-control tnum" type="number" id="st-' + x[0] + '" data-k="' + x[0] + '" value="' + st[x[0]] + '"></div>'; }).join('') + '</div><div class="invalid-feedback" id="st-err"></div>';
    if (p === 'retention') return '<fieldset style="border:0;padding:0;margin:0"><legend class="form-label">이벤트 영상·이미지 보관 기간</legend>' + ['90', '180', '365'].map(function (v) { return '<label class="check radio boxed mb-2"><input type="radio" name="ret" value="' + v + '"' + (st.retention === v ? ' checked' : '') + '><span class="mark">' + icon('check') + '</span><span>' + v + '일 <span class="text-secondary">' + { '90': '저장 공간 최소', '180': '권장', '365': '감사 대응' }[v] + '</span></span></label>'; }).join('') + '</fieldset>';
    return '<div class="form-row"><div class="mb-field"><label class="form-label" for="st-pw">비밀번호 정책</label><select class="form-select" id="st-pw" data-k="pwPolicy"><option' + (st.pwPolicy.indexOf('10자') === 0 ? ' selected' : '') + '>10자 이상 · 영문·숫자·기호</option><option' + (st.pwPolicy.indexOf('12자') === 0 ? ' selected' : '') + '>12자 이상 · 영문·숫자·기호 · 90일 변경</option></select></div><div class="mb-field"><label class="form-label" for="st-sess">세션 만료(분)</label><input class="form-control tnum" id="st-sess" type="number" data-k="session" value="' + st.session + '"></div></div>' +
      '<div class="mb-field"><label class="form-label" for="st-ips">허용 IP 대역</label><textarea class="form-control mono" id="st-ips" data-k="ips" rows="3">' + esc(st.ips) + '</textarea><div class="form-hint">한 줄에 하나씩(CIDR)</div></div>';
  }
  function settings() {
    var st = JSON.parse(JSON.stringify(S().settings));
    var h = App.pageHeader({ pretitle: '관리자 · 설정', title: '시스템 설정' });
    var cur = PANES.filter(function (x) { return x[0] === setUi.pane; })[0];
    var b = '<div class="page-body"><div class="card"><div class="settings-layout"><nav class="settings-nav" data-testid="settings-nav" aria-label="설정 메뉴"><div class="sn-head subheader">판교 제1센터</div>' +
      PANES.map(function (x) { return '<button type="button" data-testid="settings-nav-' + x[0] + '" data-pane="' + x[0] + '"' + (x[0] === setUi.pane ? ' aria-current="page"' : '') + '>' + x[1] + '</button>'; }).join('') + '</nav>' +
      '<div class="settings-pane"><h3 class="h3 mb-3" data-testid="settings-pane-title">' + cur[1] + '</h3><div id="st-pane" style="flex:1">' + paneHtml(st) + '</div>' +
      '<div class="sp-footer"><span class="text-secondary" style="margin-right:auto;align-self:center" id="st-msg"></span><button type="button" class="btn" id="st-cancel">취소</button><button type="button" class="btn btn-primary" id="st-save" data-testid="settings-save">' + icon('check') + '저장</button></div></div></div></div></div>';
    return wrap('settings', h + b);
  }
  function settingsMount(el) {
    var draft = JSON.parse(JSON.stringify(S().settings));
    var mark = function () { el.querySelector('#st-msg').textContent = '저장되지 않은 변경'; };
    el.addEventListener('input', function (e) { var k = e.target.getAttribute('data-k'); if (k) { draft[k] = e.target.type === 'number' ? +e.target.value : e.target.value; mark(); } });
    el.addEventListener('change', function (e) {
      var k = e.target.getAttribute('data-k'); if (k) { draft[k] = e.target.type === 'number' ? +e.target.value : e.target.value; mark(); }
      var a = e.target.getAttribute('data-alert'); if (a) { var p = a.split('-'); draft.alerts[p[0]][+p[1]] = e.target.checked ? 1 : 0; mark(); }
      if (e.target.name === 'ret') { draft.retention = e.target.value; mark(); }
    });
    el.addEventListener('click', function (e) {
      var pn = e.target.closest('[data-pane]'); if (pn) { setUi.pane = pn.getAttribute('data-pane'); App.rerender(); var n = document.querySelector('[data-pane="' + setUi.pane + '"]'); if (n) n.focus(); return; }
      if (e.target.closest('#st-cancel')) { App.rerender(); App.toast('변경 취소', '저장된 값으로 되돌렸습니다'); return; }
      if (e.target.closest('#st-save')) {
        if (!(draft.tCaution < draft.tHigh && draft.tHigh < draft.tCritical)) { var er = el.querySelector('#st-err'); if (er) er.textContent = '주의 < 높음 < 긴급 순서로 입력하세요'; return; }
        S().settings = draft; DB.save(); audit('설정 변경', PANES.filter(function (x) { return x[0] === setUi.pane; })[0][1] + ' 저장', '시스템 설정'); App.toast('설정 저장됨', PANES.filter(function (x) { return x[0] === setUi.pane; })[0][1]); App.rerender();
      }
    });
  }

  /* =========================================================== 운영 감사 기록 도움 함수 (운영 로그 화면이 읽음) */
  function audit(kind, action, target) {
    var s = S(); if (!s.audit) s.audit = [];
    s.audit.unshift({ d: '2026-12-06', t: DB.nowS(), who: me().name, kind: kind, action: action, target: target, ip: me().id === 'doyun' ? '10.20.3.14' : '10.20.3.22', result: '성공' });
    DB.save();
  }

  /* =========================================================== 점검·유지보수 (메뉴 '점검·유지보수' — 로봇·센서의 유지보수 탭을 전용 화면으로) */
  var LAST_FALLBACK = { 'R-01': '2026-11-14', 'R-02': '2026-11-28', 'R-03': '2026-10-30', 'R-04': '2026-11-20', 'R-05': '2026-12-03', 'R-06': '2026-10-21' };
  var TODAY = '2026-12-06', CYCLE = 30;
  function addDays(d, n) { var x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + DB.pad(x.getMonth() + 1) + '-' + DB.pad(x.getDate()); }
  function dayDiff(a, b) { return Math.round((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / 86400000); }
  function maintPlan() {
    var s = S();
    return s.robots.map(function (r) {
      var recs = s.maintenance.filter(function (m) { return m.robot === r.id; }).map(function (m) { return m.d; }).sort();
      var last = recs.length ? recs[recs.length - 1] : LAST_FALLBACK[r.id];
      if (LAST_FALLBACK[r.id] > last) last = LAST_FALLBACK[r.id];
      var next = addDays(last, CYCLE), dd = dayDiff(next, TODAY);
      var issue = r.warn ? r.warn : '';
      var st = dd < 0 ? 'late' : dd <= 7 ? 'soon' : 'ok';
      if (issue && st === 'ok') st = 'issue';
      return { r: r, last: last, next: issue && st === 'issue' ? '2026-12-08' : next, dd: issue && st === 'issue' ? 2 : dd, st: st, issue: issue };
    });
  }
  function maintBadge(p) {
    return p.st === 'late' ? '<span class="badge bg-danger-lt">' + icon('alertCircle') + '지연 ' + (-p.dd) + '일</span>' : p.st === 'issue' ? '<span class="badge bg-orange-lt">' + icon('tool') + '조치 필요</span>' : p.st === 'soon' ? '<span class="badge bg-warning-lt">' + icon('clock') + 'D-' + p.dd + '</span>' : '<span class="badge bg-info-lt">' + icon('calendar') + 'D-' + p.dd + '</span>';
  }
  function maintModal(robotId) {
    App.modal({ title: '점검 기록 추가', okText: '저장', body: '<div class="form-row"><div class="mb-field"><label class="form-label" for="mt-robot">로봇</label><select class="form-select" id="mt-robot">' + S().robots.map(function (r) { return '<option' + (r.id === robotId ? ' selected' : '') + '>' + r.id + '</option>'; }).join('') + '</select></div><div class="mb-field"><label class="form-label" for="mt-kind">구분</label><select class="form-select" id="mt-kind"><option>정기 점검</option><option>부품 교체</option><option>배터리 점검</option><option>센서 보정</option></select></div></div>' +
      '<div class="mb-field"><label class="form-label" for="mt-text">내용</label><input class="form-control" id="mt-text" placeholder="예: 라이다 재보정 완료"><div class="invalid-feedback" id="mt-err"></div></div>',
      onOk: function (m) { var tx = m.querySelector('#mt-text').value.trim(); if (!tx) { m.querySelector('#mt-err').textContent = '내용을 입력하세요'; return false; } var rb = m.querySelector('#mt-robot').value; S().maintenance.unshift({ d: TODAY, robot: rb, kind: m.querySelector('#mt-kind').value, text: tx, by: me().name }); DB.save(); audit('설정 변경', '점검 기록 추가 — ' + tx, rb); App.toast('점검 기록 저장됨', rb + ' · ' + tx); App.rerender(); } });
  }
  var mtUi = { robot: '' };
  function maintenance() {
    var s = S(), plan = maintPlan();
    var late = plan.filter(function (p) { return p.st === 'late'; }).length, soon = plan.filter(function (p) { return p.st === 'soon' || p.st === 'issue'; }).length;
    var h = App.pageHeader({ pretitle: '관리자 · 로봇 ' + s.robots.length + '대 · 점검 주기 ' + CYCLE + '일 · 지연 ' + late + '대', title: '점검·유지보수',
      actions: '<a class="btn" href="#/devices">' + icon('robot') + '로봇 등록 보기</a><button type="button" class="btn btn-primary" id="mt-add" data-testid="maint-add">' + icon('plus') + '점검 기록 추가</button>' });
    var sched = plan.slice().sort(function (a, b) { return a.next < b.next ? -1 : 1; });
    var b = '<div class="page-body"><div class="row">' +
      '<div class="col-8"><div class="card" data-testid="maint-next"><div class="card-header"><div style="margin-right:auto"><h3 class="card-title">로봇별 다음 점검일</h3><div class="card-desc">마지막 점검일 + ' + CYCLE + '일 · 장치 경고가 있으면 먼저 조치</div></div><span class="text-muted">지연 ' + late + ' · 7일 이내 ' + soon + '</span></div>' +
      '<div class="table-responsive"><table class="table" data-testid="maint-plan-table"><thead><tr><th>로봇</th><th>상태</th><th>마지막 점검</th><th>다음 점검</th><th>일정</th><th>장치 경고</th><th><span class="sr-only">동작</span></th></tr></thead><tbody>' +
      plan.map(function (p) { return '<tr><td class="fw-500 nowrap">' + p.r.id + ' <span class="text-muted">' + p.r.name + '</span></td><td>' + App.robotState(p.r) + '</td><td class="tnum nowrap">' + p.last + '</td><td class="tnum nowrap fw-500">' + p.next + '</td><td>' + maintBadge(p) + '</td><td>' + (p.issue ? esc(p.issue) : '<span class="text-muted">없음</span>') + '</td><td class="td-act"><button type="button" class="link-btn" data-mt-robot="' + p.r.id + '">기록 추가</button></td></tr>'; }).join('') +
      '</tbody></table></div></div></div>' +
      '<div class="col-4"><div class="card"><div class="card-header"><h3 class="card-title">점검 일정</h3><span class="text-muted">2026년 12월</span></div><div class="card-body"><ul class="timeline">' +
      sched.map(function (p) { return '<li><span class="tl-time">' + p.next.slice(5).replace('-', '/') + ' · ' + (p.st === 'late' ? '지연' : p.st === 'issue' ? '조치 예정' : '정기 점검') + '</span><span class="tl-text">' + p.r.id + ' ' + p.r.name + (p.issue ? ' — ' + esc(p.issue) : '') + ' · 담당 정민수</span></li>'; }).join('') +
      '</ul><p class="text-secondary">일정 알림은 담당자 문자로 보냅니다(협의 후 연동).</p></div></div></div></div>';
    var recs = s.maintenance.filter(function (m) { return !mtUi.robot || m.robot === mtUi.robot; });
    b += '<div class="row"><div class="col-12"><div class="card" data-testid="maint-records"><div class="card-header"><h3 class="card-title" style="margin-right:auto">점검 기록</h3>' +
      '<label class="sr-only" for="mt-filter">로봇</label><select class="form-select" id="mt-filter" style="width:150px"><option value="">로봇 전체</option>' + s.robots.map(function (r) { return '<option value="' + r.id + '"' + (mtUi.robot === r.id ? ' selected' : '') + '>' + r.id + '</option>'; }).join('') + '</select></div>' +
      (recs.length ? '<div class="table-responsive"><table class="table" data-testid="maint-table"><thead><tr><th>일자</th><th>로봇</th><th>구분</th><th>내용</th><th>담당</th></tr></thead><tbody>' +
        recs.map(function (m) { return '<tr><td class="tnum nowrap">' + m.d + '</td><td class="fw-500">' + m.robot + '</td><td><span class="badge bg-info-lt">' + esc(m.kind) + '</span></td><td>' + esc(m.text) + '</td><td class="nowrap">' + esc(m.by) + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : '<div class="empty"><div class="empty-icon">' + icon('clipboardCheck') + '</div><div class="empty-title">이 로봇의 점검 기록이 없습니다</div><p>[기록 추가]로 첫 기록을 남기세요.</p><button type="button" class="btn" id="mt-clear">' + icon('refresh') + '필터 초기화</button></div>') +
      '</div></div></div></div>';
    return wrap('maintenance', h + b);
  }
  function maintenanceMount(el) {
    el.querySelector('#mt-filter').addEventListener('change', function () { mtUi.robot = this.value; App.rerender(); var n = document.getElementById('mt-filter'); if (n) n.focus(); });
    el.addEventListener('click', function (e) {
      if (e.target.closest('#mt-add')) { maintModal(''); return; }
      var r = e.target.closest('[data-mt-robot]'); if (r) { maintModal(r.getAttribute('data-mt-robot')); return; }
      if (e.target.closest('#mt-clear')) { mtUi.robot = ''; App.rerender(); }
    });
  }

  /* =========================================================== 운영 로그 (메뉴 '운영 로그' — 사용자·권한·명령·설정 감사 기록, 이벤트 로그와 별개) */
  var auUi = { q: '', period: '7d', kind: '' };
  var AU_KIND = { '로그인': 'bg-gray-lt', '권한 변경': 'bg-orange-lt', '원격 제어': 'bg-primary-lt', '설정 변경': 'bg-info-lt', '평면도 저장': 'bg-success-lt', '보고서': 'bg-warning-lt' };
  var AU_IP = { '김도윤': '10.20.3.14', '이서연': '10.20.3.22', '박지훈': '10.20.3.31', '최유나': '10.20.1.5', '한지민': '10.20.3.27' };
  function auditRows() {
    var s = S(), rows = (s.audit || []).slice();
    s.commands.forEach(function (c) { rows.push({ d: '2026-12-06', t: c.t, who: c.by, kind: '원격 제어', action: c.text, target: c.robot, ip: AU_IP[c.by] || '10.20.3.40', result: c.status === 'done' || !c.status ? '성공' : c.status }); });
    s.reports.forEach(function (r) { (r.log || []).forEach(function (l) { var m = l.match(/^(\d\d-\d\d) (\d\d:\d\d) (.+)$/); if (m) rows.push({ d: '2026-' + m[1], t: m[2] + ':00', who: (m[3].match(/(김도윤|이서연|최유나|박지훈)$/) || [0, r.author])[1], kind: '보고서', action: '보고서 ' + m[3].replace(/ (김도윤|이서연|최유나|박지훈)$/, ''), target: r.id + ' ' + r.kind, ip: '', result: '성공' }); }); });
    [['2026-12-06', '08:58:12', '김도윤', '로그인', '로그인(비밀번호)', '관제 화면', '10.20.3.14', '성공'], ['2026-12-06', '08:40:03', '이서연', '로그인', '로그인(비밀번호)', '관제 화면', '10.20.3.22', '성공'],
      ['2026-12-06', '08:37:51', '알 수 없음', '로그인', '로그인 실패(비밀번호 오류 3회)', 'admin@korvix.example', '172.16.4.9', '차단'], ['2026-12-05', '17:10:20', '최유나', '권한 변경', '역할 변경 관제 운영자 → 관제 책임자', '김도윤', '10.20.1.5', '성공'],
      ['2026-12-05', '16:44:02', '최유나', '권한 변경', '사이트 접근 추가 — 가산 제2센터', '한지민', '10.20.1.5', '성공'], ['2026-12-04', '15:30:41', '최유나', '평면도 저장', '1F 배터리실 위험구역 지정', '판교 제1센터 평면도', '10.20.1.5', '성공'],
      ['2026-12-03', '10:12:00', '최유나', '설정 변경', '위험등급 기준 — 열 이상 높음 45℃', '시스템 설정', '10.20.1.5', '성공'], ['2026-12-02', '09:05:33', '최유나', '설정 변경', '세션 만료 30분', '보안·접속', '10.20.1.5', '성공'],
      ['2026-11-28', '11:20:15', '김도윤', '권한 변경', '사용자 추가 — 윤하은(열람)', '윤하은', '10.20.3.14', '성공']].forEach(function (r) { rows.push({ d: r[0], t: r[1], who: r[2], kind: r[3], action: r[4], target: r[5], ip: r[6], result: r[7] }); });
    rows.forEach(function (r) { if (!r.ip) r.ip = AU_IP[r.who] || '10.20.3.40'; });
    rows.sort(function (a, b) { var x = a.d + a.t, y = b.d + b.t; return x < y ? 1 : -1; });
    return rows;
  }
  function filteredAudit() {
    var q = auUi.q.trim().toLowerCase(), from = { today: '2026-12-06', '7d': '2026-11-30', '30d': '2026-11-06' }[auUi.period];
    return auditRows().filter(function (r) { return r.d >= from && (!auUi.kind || r.kind === auUi.kind) && (!q || (r.who + r.action + r.target + r.kind + r.ip).toLowerCase().indexOf(q) >= 0); });
  }
  function auditScreen() {
    var all = auditRows(), today = all.filter(function (r) { return r.d === '2026-12-06'; });
    var c = function (k, list) { return (list || today).filter(function (r) { return r.kind === k; }).length; };
    var wk = all.filter(function (r) { return r.d >= '2026-11-30'; });
    var h = App.pageHeader({ pretitle: '관리자 · 운영 감사 기록 · 보관 ' + S().settings.retention + '일', title: '운영 로그' });
    var stat = function (label, n, sub, ic, col) { return '<div class="col-3"><div class="card"><div class="card-body au-stat"><span class="avatar-square" style="background:' + col + '">' + icon(ic) + '</span><span><span class="subheader">' + label + '</span><span class="au-n">' + n + '건</span><span class="text-secondary">' + sub + '</span></span></div></div></div>'; };
    var b = '<div class="page-body"><div class="row" data-testid="audit-stats">' +
      stat('오늘 로그인', c('로그인'), '실패·차단 ' + today.filter(function (r) { return r.kind === '로그인' && r.result !== '성공'; }).length + '건', 'key', 'var(--secondary-text)') +
      stat('권한 변경 · 7일', c('권한 변경', wk), '역할·사이트 접근', 'users', 'var(--orange)') +
      stat('원격 제어 명령 · 오늘', c('원격 제어'), '제어권 보유자만 실행', 'steering', 'var(--primary)') +
      stat('설정·평면도 변경 · 7일', c('설정 변경', wk) + c('평면도 저장', wk), '시스템 설정 · 평면도', 'adjust', 'var(--info)') + '</div>' +
      '<div class="row"><div class="col-12"><div class="card" data-testid="audit-table-card"><div class="card-header" style="flex-wrap:wrap"><h3 class="card-title" style="margin-right:auto">운영 감사 로그</h3><span class="text-muted" id="au-count"></span></div>' +
      '<div class="card-body" style="padding:16px 20px;border-bottom:1px solid var(--card-border)"><div class="d-flex gap-2 ai-c" style="flex-wrap:wrap">' +
      '<div class="input-icon" style="flex:1;min-width:220px">' + icon('search') + '<label class="sr-only" for="au-q">검색</label><input class="form-control" id="au-q" type="search" placeholder="사용자·작업·대상·IP 검색 (예: 최유나)" value="' + esc(auUi.q) + '" data-testid="audit-search"></div>' +
      '<label class="sr-only" for="au-period">기간</label><select class="form-select" id="au-period" style="width:150px"><option value="today"' + (auUi.period === 'today' ? ' selected' : '') + '>오늘</option><option value="7d"' + (auUi.period === '7d' ? ' selected' : '') + '>최근 7일</option><option value="30d"' + (auUi.period === '30d' ? ' selected' : '') + '>최근 30일</option></select>' +
      '<label class="sr-only" for="au-kind">유형</label><select class="form-select" id="au-kind" style="width:150px"><option value="">유형 전체</option>' + Object.keys(AU_KIND).map(function (k) { return '<option value="' + k + '"' + (auUi.kind === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="btn btn-primary" id="au-csv" data-testid="audit-csv">' + icon('download') + 'CSV 다운로드</button></div></div>' +
      '<div id="au-table"></div></div></div></div></div>';
    return wrap('audit', h + b);
  }
  function auditTable(el, cnt) {
    var rows = filteredAudit();
    cnt.textContent = rows.length + '건';
    el.innerHTML = rows.length ? '<div class="table-responsive"><table class="table" data-testid="audit-table"><thead><tr><th>시각</th><th>사용자</th><th>유형</th><th>작업</th><th>대상</th><th>접속 IP</th><th>결과</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td class="tnum nowrap text-muted">' + r.d.slice(5) + ' ' + r.t + '</td><td class="nowrap fw-500">' + esc(r.who) + '</td><td><span class="badge ' + (AU_KIND[r.kind] || 'bg-gray-lt') + '">' + r.kind + '</span></td><td>' + esc(r.action) + '</td><td class="nowrap">' + esc(r.target) + '</td><td class="tnum nowrap text-muted">' + r.ip + '</td><td>' + (r.result === '성공' ? '<span class="text-success">성공</span>' : '<span class="text-danger fw-500">' + esc(r.result) + '</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>'
      : '<div class="empty"><div class="empty-icon">' + icon('search') + '</div><div class="empty-title">조건에 맞는 운영 로그가 없습니다</div><p>검색어·기간·유형을 바꿔 보세요.</p><button type="button" class="btn" id="au-clear">' + icon('refresh') + '필터 초기화</button></div>';
  }
  function auditMount(el) {
    var t = el.querySelector('#au-table'), c = el.querySelector('#au-count'); auditTable(t, c);
    el.querySelector('#au-q').addEventListener('input', function () { auUi.q = this.value; auditTable(t, c); });
    el.querySelector('#au-period').addEventListener('change', function () { auUi.period = this.value; auditTable(t, c); });
    el.querySelector('#au-kind').addEventListener('change', function () { auUi.kind = this.value; auditTable(t, c); });
    el.addEventListener('click', function (e) {
      if (e.target.closest('#au-clear')) { auUi = { q: '', period: '7d', kind: '' }; el.querySelector('#au-q').value = ''; el.querySelector('#au-period').value = '7d'; el.querySelector('#au-kind').value = ''; auditTable(t, c); }
      if (e.target.closest('#au-csv')) {
        var rows = filteredAudit(), q = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
        var csv = '\ufeff' + ['일자,시각,사용자,유형,작업,대상,접속 IP,결과'].concat(rows.map(function (r) { return [r.d, r.t, r.who, r.kind, r.action, r.target, r.ip, r.result].map(q).join(','); })).join('\r\n');
        App.download('KORVIX_운영로그_20261206.csv', csv, 'text/csv;charset=utf-8'); App.toast('CSV 다운로드', '운영 로그 ' + rows.length + '건');
      }
    });
  }

  App.start({
    home: '#/users', homePath: '/users', adminOnly: true,
    nav: [
      { id: 'users', label: '사용자·권한', icon: 'users', href: '#/users' }, { id: 'sites', label: '고객사·사이트', icon: 'building', href: '#/sites' }, { id: 'devices', label: '로봇·센서', icon: 'robot', href: '#/devices' },
      { id: 'maintenance', label: '점검·유지보수', icon: 'clipboardCheck', href: '#/maintenance' },
      { id: 'integrations', label: '외부 연동', icon: 'plug', href: '#/integrations' }, { id: 'logs', label: '이벤트 로그', icon: 'listSearch', href: '#/logs' }, { id: 'audit', label: '운영 로그', icon: 'history', href: '#/audit' },
      { id: 'floor-editor', label: '평면도 편집', icon: 'vector', href: '#/floor-editor' },
      { id: 'settings', label: '시스템 설정', icon: 'adjust', href: '#/settings' }
    ],
    navEnd: function () { return '<a class="nav-link" href="index.html#/" data-testid="operator-link">' + icon('desktop') + '관제 화면</a>'; },
    footer: [['관제 화면', 'index.html#/'], ['이벤트 로그', '#/logs'], ['시스템 설정', '#/settings']],
    routes: [
      { re: /^\/users$/, nav: 'users', render: users, mount: usersMount, title: '사용자와 권한' },
      { re: /^\/sites$/, nav: 'sites', render: sites, mount: sitesMount, title: '고객사와 사이트' },
      { re: /^\/devices$/, nav: 'devices', render: devices, mount: devicesMount, title: '로봇과 센서' },
      { re: /^\/integrations$/, nav: 'integrations', render: integrations, mount: integrationsMount, title: '외부 시스템 연동' },
      { re: /^\/logs$/, nav: 'logs', render: logs, mount: logsMount, title: '이벤트 로그 조회' },
      { re: /^\/maintenance$/, nav: 'maintenance', render: maintenance, mount: maintenanceMount, title: '점검·유지보수' },
      { re: /^\/audit$/, nav: 'audit', render: auditScreen, mount: auditMount, title: '운영 로그' },
      { re: /^\/floor-editor$/, nav: 'floor-editor', render: floorEditor, mount: floorEditorMount, title: '평면도 편집' },
      { re: /^\/settings$/, nav: 'settings', render: settings, mount: settingsMount, title: '시스템 설정' }
    ]
  });
})(window);
