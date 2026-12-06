/* 관로온 관리자 화면 — admin.html 5개 메뉴(원본 users·tables·datatables·logs·settings). */
(function () {
  'use strict';
  var S = App.state, D = window.DATA, $ = App.$, $$ = App.$$, I = App.icon, esc = App.esc;
  var ROLE_KIND = { '관리자': 'info', '운영자': 'ok', '열람자': 'off' };
  var SITES = ['한빛시 중앙로 하수관로', '한빛시 남부 하수관', '가람구청 북부 우수관로', '가람구청 역전 지하차도', '가람구청 시장 골목', '한빛시 동부 합류식 관로'];
  function role(u) { return S.roles[u.name] || u.role; }
  function segData(s) { var e = S.pipeEdits[s.id] || {}; return { id: s.id, a: s.a, b: s.b, len: e.len || s.len, dia: e.dia || s.dia, mat: e.mat || s.mat, st: s.st, edited: !!S.pipeEdits[s.id] }; }

  /* ── 사용자·권한 ← users.html ── */
  function renderUsers() {
    var q = ($('#user-q').value || '').trim();
    var list = D.users.filter(function (u) { return !q || (u.name + u.org + role(u)).indexOf(q) >= 0; });
    $('#user-count').textContent = q ? '검색 결과 ' + list.length + '명' : '8 / 24명';
    if (!list.length) { $('#v-users').innerHTML = '<div class="empty"><p class="empty-title">검색 결과가 없습니다</p><p class="empty-subtitle text-secondary">이름이나 소속을 다시 입력해 보세요.</p><div class="empty-action"><button type="button" class="btn btn-primary" id="user-clear">검색 지우기</button></div></div>'; $('#user-clear').addEventListener('click', function () { $('#user-q').value = ''; renderUsers(); }); return; }
    $('#v-users').innerHTML = '<div class="row row-cards" data-component="user-cards">' + list.map(function (u) {
      var i = D.users.indexOf(u), r = role(u);
      return '<div class="col-md-6 col-lg-3"><div class="card user-card"><div class="card-body p-4 text-center">' +
        '<span class="avatar avatar-xl mb-3 rounded-circle" style="background-image:url(assets/img/' + u.img + '.webp)"></span>' +
        '<h3 class="m-0 mb-1 fs-2">' + u.name + '</h3><div class="text-secondary">' + u.org + '</div>' +
        '<div class="mt-3 d-flex justify-content-center gap-2 align-items-center"><span data-role-badge="' + i + '">' + App.badge(ROLE_KIND[r], r) + '</span><span class="text-secondary small">현장 ' + u.sites + '곳</span></div></div>' +
        '<div class="card-footer-btns"><button type="button" class="btn btn-ghost-secondary" data-role="' + i + '">' + I('key') + '권한 변경</button><button type="button" class="btn btn-ghost-secondary" data-sites="' + i + '">' + I('map-pin') + '접근 현장</button></div></div></div>';
    }).join('') + '</div>';
    $$('[data-role]').forEach(function (b) { b.addEventListener('click', function () { openRole(+b.getAttribute('data-role')); }); });
    $$('[data-sites]').forEach(function (b) { b.addEventListener('click', function () { openSites(+b.getAttribute('data-sites')); }); });
  }
  var roleIdx = 0, rolePick = '';
  function openRole(i) {
    var u = D.users[i]; roleIdx = i; rolePick = role(u);
    $('#role-who').textContent = u.name + ' · ' + u.org + ' — 현재 ' + rolePick;
    function draw() {
      $('#role-options').innerHTML = [['관리자', '사용자·장비·설정 관리, 모든 현장'], ['운영자', '관제·원격 제어·기준값 설정, 배정 현장'], ['열람자', '관제 화면·보고서 열람과 승인만']].map(function (o) {
        var on = o[0] === rolePick;
        return '<button type="button" class="btn justify-content-start text-start' + (on ? ' btn-primary' : '') + '" role="radio" aria-checked="' + on + '" data-pick="' + o[0] + '" style="min-height:56px">' + (on ? I('circle-check') : I('circle-dot')) + '<span><strong>' + o[0] + '</strong> · <span class="' + (on ? '' : 'text-secondary') + '">' + o[1] + '</span></span></button>';
      }).join('');
      $$('[data-pick]').forEach(function (b) { b.addEventListener('click', function () { rolePick = b.getAttribute('data-pick'); draw(); $('[data-pick="' + rolePick + '"]').focus(); }); });
    }
    draw(); App.modal('role-modal').show();
  }
  function openSites(i) {
    var u = D.users[i];
    $('#sites-title').textContent = '접근 현장 · ' + u.name;
    $('#sites-body').innerHTML = '<ul class="list-unstyled mb-2">' + SITES.map(function (s, k) { var on = k < u.sites; return '<li class="d-flex align-items-center gap-2 py-2 border-bottom">' + (on ? App.badge('ok', '허용') : App.badge('off', '없음')) + s + '</li>'; }).join('') + '</ul><div class="text-secondary small">현장별 접근 권한 편집 단위(발주처/현장)는 발주처와 협의 후 구현합니다.</div>';
    App.modal('sites-modal').show();
  }

  /* ── 장비·관로 정보 ← tables.html ── */
  var editSeg = null;
  function renderAssets() {
    var segs = D.segments.map(segData);
    $('#v-assets').innerHTML = '<div class="row row-deck row-cards">' +
      '<div class="col-lg-8"><div class="card" data-component="robot-table"><div class="card-header"><div><h3 class="card-title">로봇</h3><p class="card-subtitle">등록 로봇 4대 · 펌웨어·배터리 상태</p></div></div><div class="table-responsive"><table class="table card-table table-vcenter text-nowrap"><thead><tr><th>ID</th><th>모델</th><th>상태</th><th>펌웨어</th><th class="text-end">배터리</th><th>현재 위치</th></tr></thead><tbody>' +
        D.robots.map(function (r) { var st = S.robotState[r.id]; return '<tr><td class="fw-medium">' + r.id + '</td><td>' + r.model + '</td><td>' + App.badge(App.ROBOT_KIND[st] || 'info', st) + '</td><td class="tnum">v' + r.fw + '</td><td class="text-end tnum">' + r.battery + ' %</td><td class="text-secondary">' + r.site + '</td></tr>'; }).join('') +
        '</tbody></table></div></div></div>' +
      '<div class="col-lg-4"><div class="card"><div class="card-header"><h3 class="card-title">센서 교정 현황</h3></div><div class="card-body"><div class="d-flex text-secondary small fw-medium mb-2"><span>센서</span><span class="ms-auto">교정 후 경과</span></div>' +
        [['SR-02 H₂S', 78], ['SR-02 O₂', 41], ['SR-01 H₂S', 33], ['SR-01 LEL', 52], ['SR-03 CO', 90], ['SR-03 CO₂', 24], ['SR-04 H₂S', 61]].map(function (s) { return '<div class="d-flex align-items-center gap-2 mb-2"><div class="flex-fill position-relative rounded" style="background:#f0f6fd;height:28px"><div class="position-absolute top-0 bottom-0 start-0 rounded" style="width:' + Math.round(s[1] / 90 * 100) + '%;background:' + (s[1] >= 80 ? '#fbe2c4' : '#d6e6f8') + '"></div><span class="position-relative ps-2 lh-lg">' + s[0] + '</span></div><span class="tnum text-end" style="width:3.5rem">' + s[1] + '일</span></div>'; }).join('') +
        '<div class="small text-secondary mt-2">교정 주기 90일 · 80일 이상 주황</div></div></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header"><div><h3 class="card-title">관로 구간</h3><p class="card-subtitle">관경·길이·재질을 직접 고치면 관제 화면 관로도와 견적에 쓰입니다 · 도면 파일 교체는 협의 후 구현</p></div></div><div class="table-responsive"><table class="table card-table table-vcenter table-striped text-nowrap"><thead><tr><th>구간</th><th>맨홀</th><th class="text-end">길이</th><th class="text-end">관경</th><th>재질</th><th>탐사</th><th class="text-end">편집</th></tr></thead><tbody>' +
        segs.map(function (s) { return '<tr><td class="fw-medium">' + s.id + (s.edited ? ' <span class="st st-info">수정됨</span>' : '') + '</td><td class="text-secondary">' + s.a + ' → ' + s.b + '</td><td class="text-end tnum" data-seg-len="' + s.id + '">' + s.len + ' m</td><td class="text-end tnum">' + s.dia + ' mm</td><td>' + s.mat + '</td><td>' + (s.st === 'done' ? App.badge('ok', '완료') : s.st === 'run' ? App.badge('info', '진행 중') : App.badge('off', '예정')) + '</td><td class="text-end"><button type="button" class="btn btn-sm" data-edit-seg="' + s.id + '">' + I('pencil') + '편집</button></td></tr>'; }).join('') +
        '</tbody></table></div></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">맨홀 목록</h3></div><div class="table-responsive"><table class="table card-table table-vcenter text-nowrap"><thead><tr><th>맨홀</th><th class="text-end">깊이</th><th>뚜껑</th><th>위치(가상 좌표)</th><th>비고</th></tr></thead><tbody>' +
        Object.keys(D.manholes).map(function (m, i) { return '<tr><td class="fw-medium">' + m + '</td><td class="text-end tnum">' + (2.1 + i * 0.35).toFixed(1) + ' m</td><td>' + (i % 3 ? '원형 650' : '원형 900') + '</td><td class="tnum text-secondary">' + D.manholes[m].join(', ') + '</td><td>' + (m === 'M5' || m === 'M6' ? '작업자 진입 예정' : '—') + '</td></tr>'; }).join('') +
        '</tbody></table></div></div></div></div>';
    $$('[data-edit-seg]').forEach(function (b) { b.addEventListener('click', function () {
      var s = segData(D.segments.filter(function (x) { return x.id === b.getAttribute('data-edit-seg'); })[0]); editSeg = s.id;
      $('#pipe-title').textContent = '관로 구간 편집 · ' + s.id + ' (' + s.a + '→' + s.b + ')';
      $('#pipe-len').value = s.len; $('#pipe-dia').value = s.dia; $('#pipe-mat').value = s.mat; $('#pipe-err').textContent = ''; $('#pipe-len').classList.remove('is-invalid');
      App.modal('pipe-modal').show();
    }); });
  }

  /* ── 탐사 데이터 ← datatables.html ── */
  var ROWS = [], sortK = 't', sortDir = -1;
  (function () {
    var segs = ['B-3', 'B-3', 'B-2', 'B-1', 'A-2', 'A-1'], robots = { 'B-3': 'SR-02', 'B-2': 'SR-02', 'B-1': 'SR-03', 'A-2': 'SR-01', 'A-1': 'SR-01' }, pos = ['상부', '중부', '하부'];
    for (var i = 0; i < 18; i++) {
      var sg = segs[i % 6], p = pos[i % 3], hb = { 'B-3': 6.2, 'B-2': 4.6, 'B-1': 3.9, 'A-2': 2.4, 'A-1': 1.8 }[sg] - (i % 3) * 1.1;
      ROWS.push({ t: '12-' + (i < 6 ? '06' : i < 12 ? '04' : '28').replace('28', '28') + ' ' + (9 + (i % 6)) + ':' + (10 + i * 2), robot: robots[sg], seg: sg, pos: p, o2: +(20.6 - (i % 3) * 0.25).toFixed(1), co: 7 + (i % 4), h2s: +Math.max(0.4, hb).toFixed(1), co2: +(0.12 + (i % 3) * 0.02).toFixed(2), lel: 1 + (i % 3) });
    }
    ROWS.forEach(function (r, i) { if (i >= 12) r.t = r.t.replace('12-28', '11-28'); });
  })();
  var COLS = [['t', '시각'], ['robot', '로봇'], ['seg', '구간'], ['pos', '위치'], ['o2', 'O₂ %'], ['co', 'CO ppm'], ['h2s', 'H₂S ppm'], ['co2', 'CO₂ %'], ['lel', 'LEL %']];
  function renderData() {
    if (!$('#data-tbody')) {
      $('#v-data').innerHTML = '<div class="card" data-component="data-table"><div class="card-header flex-wrap gap-2"><div><h3 class="card-title">측정 기록</h3><p class="card-subtitle">열 제목을 누르면 정렬 · 표본 18건(전체 4,812건 중)</p></div>' +
        '<div class="ms-auto d-flex flex-wrap gap-2"><div class="input-icon" style="width:12rem"><label class="visually-hidden" for="data-q">측정 기록 검색</label><input id="data-q" type="search" class="form-control" placeholder="로봇·구간 검색" autocomplete="off"><span class="input-icon-addon">' + I('search') + '</span></div>' +
        '<label class="visually-hidden" for="data-filter">가스 필터</label><select id="data-filter" class="form-select w-auto"><option value="">모든 기록</option><option value="h2s">H₂S 5 ppm 이상</option><option value="o2">O₂ 20.2 % 이하</option></select></div></div>' +
        '<div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr>' + COLS.map(function (c) { return '<th' + (/o2|co|h2s|lel/.test(c[0]) ? ' class="text-end"' : '') + ' aria-sort="none" data-th-k="' + c[0] + '"><button type="button" class="sort-btn" data-sort="' + c[0] + '">' + c[1] + I('arrows-sort') + '</button></th>'; }).join('') + '</tr></thead><tbody id="data-tbody"></tbody></table></div></div>';
      $$('[data-sort]').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-sort'); sortDir = sortK === k ? -sortDir : 1; sortK = k; renderData(); }); });
      $('#data-q').addEventListener('input', renderData); $('#data-filter').addEventListener('change', renderData);
    }
    var q = $('#data-q').value.trim(), f = $('#data-filter').value;
    var rows = ROWS.filter(function (r) { return (!q || (r.robot + ' ' + r.seg + ' ' + r.pos + ' ' + r.t).indexOf(q) >= 0) && (!f || (f === 'h2s' ? r.h2s >= 5 : r.o2 <= 20.2)); });
    rows.sort(function (a, b) { return (a[sortK] > b[sortK] ? 1 : a[sortK] < b[sortK] ? -1 : 0) * sortDir; });
    $$('[data-th-k]').forEach(function (th) { var k = th.getAttribute('data-th-k'); th.setAttribute('aria-sort', k === sortK ? (sortDir > 0 ? 'ascending' : 'descending') : 'none'); });
    $('#data-tbody').innerHTML = rows.length ? rows.map(function (r) { return '<tr><td class="tnum">' + r.t + '</td><td>' + r.robot + '</td><td>' + r.seg + '</td><td>' + r.pos + '</td><td class="text-end tnum">' + r.o2.toFixed(1) + '</td><td class="text-end tnum">' + r.co + '</td><td class="text-end tnum' + (r.h2s >= 5 ? ' text-danger fw-semibold' : '') + '">' + r.h2s.toFixed(1) + '</td><td class="text-end tnum">' + r.co2.toFixed(2) + '</td><td class="text-end tnum">' + r.lel + '</td></tr>'; }).join('')
      : '<tr><td colspan="9" class="text-center text-secondary py-4">조건에 맞는 측정 기록이 없습니다. 검색어나 필터를 바꿔 보세요.</td></tr>';
    return rows;
  }

  /* ── 운영 로그 ← logs.html ── */
  var LOG = [['2026-12-06 09:12:03', 'INFO', 'gateway', 'SR-02 mission start segment=B-3'], ['2026-12-06 09:20:44', 'ERROR', 'gateway', 'SR-04 heartbeat timeout (wireless lost)'], ['2026-12-06 09:31:06', 'INFO', 'gateway', 'SR-03 return command ACK code=200'], ['2026-12-06 09:38:51', 'INFO', 'gateway', 'SR-02 move fwd 0.3m/s ACK code=200'], ['2026-12-06 09:40:12', 'WARN', 'sensor', 'SR-02 H2S top 6.2ppm rising (+0.4/5min)'], ['2026-12-06 09:41:30', 'INFO', 'media', 'clip saved media-01 len=02:14 seg=B-3'], ['2026-12-06 09:42:10', 'INFO', 'gateway', 'SR-02 measure top/mid/bot ACK code=200'], ['2026-12-06 09:44:02', 'WARN', 'auth', 'observer access request user=parkjh']];
  var levels = { INFO: true, WARN: true, ERROR: true };
  function renderLogs() {
    if (!$('#log-pre')) {
      $('#v-logs').innerHTML = '<div class="row row-deck row-cards" data-component="log-viewer">' +
        '<div class="col-lg-6"><div class="card"><div class="card-body"><h3 class="card-title fs-2 mb-3">조회 조건</h3><div class="row g-3 mb-4"><div class="col-sm-6"><label class="form-label" for="log-range">기간</label><select class="form-select" id="log-range"><option>오늘(12-06)</option><option>최근 7일</option></select></div><div class="col-sm-6"><label class="form-label" for="log-robot">로봇</label><select class="form-select" id="log-robot"><option value="">전체</option><option>SR-02</option><option>SR-03</option><option>SR-04</option></select></div></div>' +
        '<h3 class="card-title fs-2 mb-3">요약</h3><pre class="log-pre mb-4" id="log-sum" tabindex="0" aria-label="로그 요약"></pre>' +
        '<h3 class="card-title fs-2 mb-3">연결 상태</h3><pre class="log-pre mb-0" tabindex="0" aria-label="연결 상태">관제 서버          정상 (가동 14일 2시간)\n로봇 게이트웨이     정상 · 연결 3/4\n영상 스트림 중계    정상 · 1채널 송출\n외부 AI 분석 수신   대기 (연동 협의 후 구현)</pre></div>' +
        '<div class="card-footer"><h3 class="card-title fs-2 mb-1">에스컬레이션</h3><div>ERROR 발생 시 관제 운영자 전원 + 시스템 관리자</div></div></div></div>' +
        '<div class="col-lg-6"><div class="card"><div class="card-body"><h3 class="card-title fs-2 mb-3">운영 로그</h3><pre class="log-pre mb-4" id="log-pre" tabindex="0" aria-label="운영 로그 본문"></pre>' +
        '<h3 class="card-title fs-2 mb-2">로그 수준 <span class="text-secondary fs-5 fw-normal">눌러서 걸러 보기</span></h3><div class="btn-list">' +
        [['INFO', 'btn-success'], ['WARN', 'btn-warning'], ['ERROR', 'btn-danger']].map(function (l) { return '<button type="button" class="btn btn-sm lvl-btn ' + l[1] + '" aria-pressed="true" data-lvl="' + l[0] + '">' + l[0] + '</button>'; }).join('') + '</div></div>' +
        '<div class="card-footer"><h3 class="card-title fs-2 mb-1">로그 출처</h3><div>관제 서버(ops-01) · 로봇 게이트웨이(gw-01)</div></div></div></div></div>';
      $$('[data-lvl]').forEach(function (b) { b.addEventListener('click', function () { var l = b.getAttribute('data-lvl'); levels[l] = !levels[l]; b.setAttribute('aria-pressed', levels[l]); renderLogs(); }); });
      $('#log-robot').addEventListener('change', renderLogs);
    }
    var rb = $('#log-robot').value;
    var rows = LOG.filter(function (l) { return levels[l[1]] && (!rb || l[3].indexOf(rb) >= 0); });
    $('#log-pre').innerHTML = rows.length ? rows.map(function (l) { return esc(l[0]) + ' <span class="lv-' + l[1] + '">[' + l[1] + ']</span> ' + esc(l[2] + ': ' + l[3]); }).join('\n') : '선택한 조건의 로그가 없습니다.';
    $('#log-sum').textContent = '전체 ' + LOG.length + '건   INFO ' + LOG.filter(function (l) { return l[1] === 'INFO'; }).length + '   WARN ' + LOG.filter(function (l) { return l[1] === 'WARN'; }).length + '   ERROR ' + LOG.filter(function (l) { return l[1] === 'ERROR'; }).length + '\n표시 ' + rows.length + '건' + (rb ? ' · 로봇 ' + rb : '');
  }

  /* ── 시스템 설정 ← settings.html ── */
  var setTab = 'info';
  function renderSettings() {
    var si = S.sysInfo || { name: '관로온 관제 플랫폼', org: '한빛시 하수도사업소', loc: '한빛시 관제센터', email: 'admin@gwanro-on.example', keep: '3년' };
    var items = [['info', '시스템 정보'], ['alert', '알림 기준'], ['api', '로봇 연동(API)'], ['map', '도면 관리'], ['keep', '데이터 보관']];
    var right = setTab === 'info' ?
      '<h2 class="mb-4">시스템 정보</h2><h3 class="card-title mt-4">시스템 로고</h3><div class="row align-items-center"><div class="col-auto"><svg width="80" height="80" viewBox="0 0 32 32" role="img" aria-label="관로온 로고"><rect width="32" height="32" rx="7" fill="#066fd1"/><circle cx="16" cy="16" r="9.5" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M8.5 19.5h15" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55"/><circle cx="16" cy="13.5" r="2.6" fill="#fff"/></svg></div><div class="col-auto"><button type="button" class="btn" data-action="soon" data-name="로고 변경">로고 변경</button></div><div class="col-auto text-secondary small">협의 후 구현</div></div>' +
      '<h3 class="card-title mt-4">운영 기관</h3><div class="row g-3"><div class="col-md"><label class="form-label" for="si-name">시스템 이름</label><input class="form-control" id="si-name" value="' + esc(si.name) + '"></div><div class="col-md"><label class="form-label" for="si-org">발주처</label><input class="form-control" id="si-org" value="' + esc(si.org) + '"></div><div class="col-md"><label class="form-label" for="si-loc">관제 위치</label><input class="form-control" id="si-loc" value="' + esc(si.loc) + '"></div></div>' +
      '<h3 class="card-title mt-4">관리자 이메일</h3><p class="card-subtitle">장애·ERROR 알림을 받을 주소입니다.</p><div class="row g-2" style="max-width:28rem"><div class="col"><label class="visually-hidden" for="si-email">관리자 이메일</label><input class="form-control" id="si-email" value="' + esc(si.email) + '"></div></div>' +
      '<h3 class="card-title mt-4">측정 기록 보관 기간</h3><p class="card-subtitle">기간이 지난 원자료는 요약만 남기고 지웁니다.</p><label class="visually-hidden" for="si-keep">보관 기간</label><select class="form-select w-auto" id="si-keep">' + ['1년', '3년', '5년'].map(function (k) { return '<option' + (k === si.keep ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select>'
      : '<h2 class="mb-3">' + items.filter(function (x) { return x[0] === setTab; })[0][1] + '</h2><p class="text-secondary">이 설정 항목은 협의 후 구현합니다. 구성 예: ' + { alert: '가스별 경고 기준(관제 화면 가스 모니터링에서 이미 설정 가능), 알림 받을 사람, 야간 알림', api: '로봇 게이트웨이 주소, 인증 키 발급·폐기, 응답 제한 시간', map: '도면 파일(DWG·SHP) 올리기, 맨홀·구간 좌표 맞춤', keep: '영상·측정 원자료 보관 기간, 백업 주기' }[setTab] + '.</p>';
    $('#v-settings').innerHTML = '<div class="card" data-component="settings-form"><div class="row g-0"><div class="col-12 col-md-3 border-end"><div class="card-body"><h4 class="subheader">시스템</h4><div class="list-group list-group-transparent settings-nav">' +
      items.map(function (x) { return '<button type="button" class="list-group-item list-group-item-action' + (x[0] === setTab ? ' active' : '') + '"' + (x[0] === setTab ? ' aria-current="true"' : '') + ' data-set="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
      '</div><h4 class="subheader mt-4">의견</h4><div class="list-group list-group-transparent settings-nav"><button type="button" class="list-group-item list-group-item-action" data-action="soon" data-name="의견 보내기">의견 보내기</button></div></div></div>' +
      '<div class="col-12 col-md-9 d-flex flex-column"><div class="card-body">' + right + '</div>' +
      (setTab === 'info' ? '<div class="card-footer bg-transparent mt-auto"><div class="btn-list justify-content-end"><button type="button" class="btn btn-1" id="si-cancel">취소</button><button type="button" class="btn btn-primary" id="si-save">저장</button></div></div>' : '') + '</div></div></div>';
    $$('[data-set]').forEach(function (b) { b.addEventListener('click', function () { setTab = b.getAttribute('data-set'); renderSettings(); $('[data-set=' + setTab + ']').focus(); }); });
    $$('#v-settings [data-action=soon]').forEach(function (b) { b.addEventListener('click', function () { App.toast(b.getAttribute('data-name') + '은(는) 협의 후 구현합니다'); }); });
    if (setTab === 'info') {
      $('#si-save').addEventListener('click', function () { S.sysInfo = { name: $('#si-name').value, org: $('#si-org').value, loc: $('#si-loc').value, email: $('#si-email').value, keep: $('#si-keep').value }; App.commit(); App.toast('시스템 정보를 저장했습니다'); });
      $('#si-cancel').addEventListener('click', function () { renderSettings(); App.toast('변경을 취소했습니다'); });
    }
  }

  function boot() {
    renderUsers(); renderAssets(); renderData(); renderLogs(); renderSettings();
    App.initHeader();
    $('#user-q').addEventListener('input', renderUsers);
    $('#role-save').addEventListener('click', function () { var u = D.users[roleIdx]; S.roles[u.name] = rolePick; App.commit(); App.modal('role-modal').hide(); renderUsers(); App.toast(u.name + ' 권한을 ' + rolePick + '(으)로 바꿨습니다'); });
    $('#pipe-form').addEventListener('submit', function (e) {
      e.preventDefault(); var v = Number($('#pipe-len').value);
      if (!$('#pipe-len').value.trim() || isNaN(v) || v <= 0 || v > 5000) { $('#pipe-len').classList.add('is-invalid'); $('#pipe-err').textContent = '1~5000 사이 길이(m)를 입력하세요'; $('#pipe-len').focus(); return; }
      S.pipeEdits[editSeg] = { len: Math.round(v), dia: +$('#pipe-dia').value, mat: $('#pipe-mat').value }; App.commit(); App.modal('pipe-modal').hide(); renderAssets(); App.toast('구간 ' + editSeg + ' 정보를 저장했습니다');
    });
    $('[data-action=data-csv]').addEventListener('click', function () {
      var rows = renderData(); var lines = [COLS.map(function (c) { return c[1]; }).join(',')].concat(rows.map(function (r) { return COLS.map(function (c) { return r[c[0]]; }).join(','); }));
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv' })); a.download = 'measurements-sample.csv'; document.body.appendChild(a); a.click(); a.remove();
      App.toast('측정 기록 ' + rows.length + '건을 CSV로 내려받았습니다');
    });
    App.router(['users', 'assets', 'data', 'logs', 'settings'], 'users');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
