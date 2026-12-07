/* 관로온 관리자 화면 — admin.html 10개 메뉴(관리 현황·발주처·현장·로봇·센서 + 원본 users·tables·datatables·logs·settings). */
(function () {
  'use strict';
  var S = App.state, D = window.DATA, $ = App.$, $$ = App.$$, I = App.icon, esc = App.esc;
  var ROLE_KIND = { '관리자': 'info', '운영자': 'ok', '열람자': 'off' };
  var SITES = ['한빛시 중앙로 하수관로', '한빛시 남부 하수관', '가람구청 북부 우수관로', '가람구청 역전 지하차도', '가람구청 시장 골목', '한빛시 동부 합류식 관로'];
  /* 이 화면에서 등록한 발주처·현장·사용자(샘플, 저장소 유지) */
  D.clients = D.clients.concat(S.extraClients); D.sites = D.sites.concat(S.extraSites); D.users = D.users.concat(S.extraUsers);
  S.extraSites.forEach(function (x) { SITES.push(x.name); });
  function role(u) { return S.roles[u.name] || u.role; }
  function access(u) { return S.siteAccess[u.name] || SITES.slice(0, u.sites); }
  function avatar(u, cls) { return u.img ? '<span class="avatar ' + cls + '" style="background-image:url(assets/img/' + u.img + '.webp)"></span>' : '<span class="avatar ' + cls + ' bg-primary-lt fw-semibold" aria-hidden="true">' + esc(u.name.slice(0, 1)) + '</span>'; }
  function segData(s) { var e = S.pipeEdits[s.id] || {}; return { id: s.id, a: s.a, b: s.b, len: e.len || s.len, dia: e.dia || s.dia, mat: e.mat || s.mat, st: s.st, edited: !!S.pipeEdits[s.id] }; }

  /* ── 사용자·권한 ← users.html ── */
  function renderUsers() {
    var q = ($('#user-q').value || '').trim();
    var list = D.users.filter(function (u) { return !q || (u.name + u.org + role(u)).indexOf(q) >= 0; });
    $('#user-count').textContent = q ? '검색 결과 ' + list.length + '명' : D.users.length + ' / ' + (16 + D.users.length) + '명';
    if (!list.length) { $('#v-users').innerHTML = '<div class="empty"><p class="empty-title">검색 결과가 없습니다</p><p class="empty-subtitle text-secondary">이름이나 소속을 다시 입력해 보세요.</p><div class="empty-action"><button type="button" class="btn btn-primary" id="user-clear">검색 지우기</button></div></div>'; $('#user-clear').addEventListener('click', function () { $('#user-q').value = ''; renderUsers(); }); return; }
    $('#v-users').innerHTML = '<div class="row row-cards" data-component="user-cards">' + list.map(function (u) {
      var i = D.users.indexOf(u), r = role(u);
      return '<div class="col-md-6 col-lg-3"><div class="card user-card"><div class="card-body p-4 text-center">' +
        avatar(u, 'avatar-xl mb-3 rounded-circle') +
        '<h3 class="m-0 mb-1 fs-2">' + esc(u.name) + '</h3><div class="text-secondary">' + esc(u.org) + '</div>' +
        '<div class="mt-3 d-flex justify-content-center gap-2 align-items-center"><span data-role-badge="' + i + '">' + App.badge(ROLE_KIND[r], r) + '</span><span class="text-secondary small">현장 ' + access(u).length + '곳</span>' + (u.added ? '<span class="st st-info">새로 추가</span>' : '') + '</div></div>' +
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
  var sitesIdx = 0;
  function openSites(i) {
    var u = D.users[i], acc = access(u); sitesIdx = i;
    $('#sites-title').textContent = '접근 현장 · ' + u.name;
    $('#sites-body').innerHTML = '<ul class="list-unstyled mb-2">' + SITES.map(function (s) { var on = acc.indexOf(s) >= 0; return '<li class="d-flex align-items-center gap-2 border-bottom"><span class="flex-fill">' + esc(s) + '</span>' + App.sw('', on, s + ' 접근 허용').replace('data-k=""', 'data-site="' + esc(s) + '"') + '</li>'; }).join('') + '</ul><div class="text-secondary small">스위치를 켜면 그 현장의 관제 화면·보고서를 볼 수 있습니다. 저장하면 사용자 카드의 현장 수가 바뀝니다.</div>';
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
      '<div class="col-lg-4"><div class="card"><div class="card-header"><h3 class="card-title">센서 교정 현황 <span class="text-secondary fs-5 fw-normal">일부</span></h3></div><div class="card-body"><div class="d-flex text-secondary small fw-medium mb-2"><span>센서</span><span class="ms-auto">교정 후 경과</span></div>' +
        ['GS-04', 'GS-05', 'GS-01', 'GS-02', 'GS-07', 'GS-08', 'GS-09'].map(function (id) { var x = D.sensors.filter(function (y) { return y.id === id; })[0]; return [x.robot + ' ' + x.gas, sensorDays(x)]; }).map(function (s) { return '<div class="d-flex align-items-center gap-2 mb-2"><div class="flex-fill position-relative rounded" style="background:#f0f6fd;height:28px"><div class="position-absolute top-0 bottom-0 start-0 rounded" style="width:' + Math.round(s[1] / 90 * 100) + '%;background:' + (s[1] >= CAL ? '#f6c9c9' : s[1] >= 80 ? '#ffe2a8' : '#cfe2f6') + '"></div><span class="position-relative ps-2 lh-lg">' + s[0] + '</span></div><span class="tnum text-end" style="width:3.5rem">' + s[1] + '일</span></div>'; }).join('') +
        '<div class="small text-secondary mt-2" style="word-break:keep-all">교정 주기 90일 · 80일 이상 주황(교정 임박) · 90일 이상 빨강(교정 필요) · 센서 10개 중 7개 표시 — <a href="#/sensors" class="hit">센서 전체 보기</a></div></div></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header"><div><h3 class="card-title">관로 구간</h3><p class="card-subtitle">관경·길이·재질을 직접 고치면 관제 화면 관로도와 견적에 쓰입니다 · 편집 창에서 구간 도면 파일도 바꿀 수 있습니다</p></div></div><div class="table-responsive"><table class="table card-table table-vcenter table-striped text-nowrap"><thead><tr><th>구간</th><th>맨홀</th><th class="text-end">길이</th><th class="text-end">관경</th><th>재질</th><th>탐사</th><th class="text-end">편집</th></tr></thead><tbody>' +
        segs.map(function (s) { return '<tr><td class="fw-medium">' + s.id + (s.edited ? ' <span class="st st-info">수정됨</span>' : '') + '</td><td class="text-secondary">' + s.a + ' → ' + s.b + '</td><td class="text-end tnum" data-seg-len="' + s.id + '">' + s.len + ' m</td><td class="text-end tnum">' + s.dia + ' mm</td><td>' + s.mat + '</td><td>' + (s.st === 'done' ? App.badge('ok', '완료') : s.st === 'run' ? App.badge('info', '진행 중') : App.badge('off', '예정')) + '</td><td class="text-end"><button type="button" class="btn btn-sm" data-edit-seg="' + s.id + '">' + I('pencil') + '편집</button></td></tr>'; }).join('') +
        '</tbody></table></div></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">맨홀 목록</h3></div><div class="table-responsive"><table class="table card-table table-vcenter text-nowrap"><thead><tr><th>맨홀</th><th class="text-end">깊이</th><th>뚜껑</th><th>위치(가상 좌표)</th><th>비고</th></tr></thead><tbody>' +
        Object.keys(D.manholes).map(function (m, i) { return '<tr><td class="fw-medium">' + m + '</td><td class="text-end tnum">' + (2.1 + i * 0.35).toFixed(1) + ' m</td><td>' + (i % 3 ? '원형 650' : '원형 900') + '</td><td class="tnum text-secondary">' + D.manholes[m].join(', ') + '</td><td>' + (m === 'M5' || m === 'M6' ? '작업자 진입 예정' : '—') + '</td></tr>'; }).join('') +
        '</tbody></table></div></div></div></div>';
    $$('[data-edit-seg]').forEach(function (b) { b.addEventListener('click', function () {
      var s = segData(D.segments.filter(function (x) { return x.id === b.getAttribute('data-edit-seg'); })[0]); editSeg = s.id;
      $('#pipe-title').textContent = '관로 구간 편집 · ' + s.id + ' (' + s.a + '→' + s.b + ')';
      $('#pipe-len').value = s.len; $('#pipe-dia').value = s.dia; $('#pipe-mat').value = s.mat; $('#pipe-err').textContent = ''; $('#pipe-len').classList.remove('is-invalid');
      pipeDwg = S.pipeDrawing[s.id] || ''; drawDwg();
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
        '<h3 class="card-title fs-2 mb-3">연결 상태</h3><pre class="log-pre mb-0" tabindex="0" aria-label="연결 상태">관제 서버          정상 (가동 14일 2시간)\n로봇 게이트웨이     정상 · 연결 3/4\n영상 스트림 중계    정상 · 1채널 송출\n외부 AI 분석 수신   정상 · 샘플 수신 (마지막 09:41)</pre></div>' +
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

  /* ── 시스템 설정 ← settings.html (5개 탭 모두 입력 양식 + 저장) ── */
  var setTab = 'info';
  var TABS = { info: '시스템 정보', alert: '알림 기준', api: '로봇 연동(API)', map: '도면 관리', keep: '데이터 보관' };
  var LOGOS = { '': ['기본 로고', ''], 'robot-hero': ['gwanro-logo-robot.webp', 'robot-hero'], 'site-manhole': ['gwanro-logo-manhole.webp', 'site-manhole'] };
  function sysDef(k) {
    return S[k] || {
      sysAlert: { warnPct: 80, who: { op: true, field: true, admin: true, client: false }, screen: true, sms: true, email: true, night: '긴급만', repeat: '10분' },
      sysApi: { gw: 'wss://gw-01.gwanro-on.example:8443', timeout: '1500 ms', ai: 'https://ai-partner.example/v1/results', key: 'gk_live_••••••••7f3a', keyAt: '2026-11-02' },
      sysMap: { files: [{ name: 'hanbit-jungang-v3.dwg', scope: '중앙로 계통 전체', date: '2026-11-20' }, { name: 'hanbit-jungang-v2.dwg', scope: '중앙로 계통 전체', date: '2026-09-02' }], crs: 'GRS80 중부원점' },
      sysKeep: { video: '3년', backup: '매일 02:00', where: '관제 서버 백업 저장소(ops-backup)' }
    }[k];
  }
  function sel(id, opts, v) { return '<select class="form-select" id="' + id + '">' + opts.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>'; }
  function chk(k, on, label) { return '<span class="d-inline-flex align-items-center me-3"><button type="button" class="chk" role="checkbox" data-tg="1" data-k="' + k + '" aria-checked="' + !!on + '" aria-labelledby="ck-' + k + '"></button><span id="ck-' + k + '">' + label + '</span></span>'; }
  function isOn(k) { var b = $('#v-settings [data-k="' + k + '"]'); return b && b.getAttribute('aria-checked') === 'true'; }
  function renderSettings() {
    var si = S.sysInfo || { name: '관로온 관제 플랫폼', org: '한빛시 하수도사업소', loc: '한빛시 관제센터', email: 'admin@gwanro-on.example', keep: '3년' };
    var items = Object.keys(TABS).map(function (k) { return [k, TABS[k]]; }), right = '';
    if (setTab === 'info') {
      var lg = LOGOS[S.sysLogo] ? S.sysLogo : '';
      right = '<h2 class="mb-4">시스템 정보</h2><h3 class="card-title mt-4">시스템 로고</h3><div class="row align-items-center g-3"><div class="col-auto" id="logo-slot">' +
        (lg ? '<img src="assets/img/' + lg + '.webp" alt="시스템 로고(샘플 파일)" width="80" height="80" class="rounded" style="object-fit:cover">' : '<svg width="80" height="80" viewBox="0 0 32 32" role="img" aria-label="관로온 로고"><rect width="32" height="32" rx="7" fill="#066fd1"/><circle cx="16" cy="16" r="9.5" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M8.5 19.5h15" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55"/><circle cx="16" cy="13.5" r="2.6" fill="#fff"/></svg>') +
        '</div><div class="col-auto"><button type="button" class="btn" data-action="logo">로고 변경</button></div><div class="col-auto text-secondary small" id="logo-name">' + (lg ? LOGOS[lg][0] + ' · 적용됨' : '기본 로고 · SVG') + '</div></div>' +
        '<h3 class="card-title mt-4">운영 기관</h3><div class="row g-3"><div class="col-md"><label class="form-label" for="si-name">시스템 이름</label><input class="form-control" id="si-name" value="' + esc(si.name) + '"></div><div class="col-md"><label class="form-label" for="si-org">발주처</label><input class="form-control" id="si-org" value="' + esc(si.org) + '"></div><div class="col-md"><label class="form-label" for="si-loc">관제 위치</label><input class="form-control" id="si-loc" value="' + esc(si.loc) + '"></div></div>' +
        '<h3 class="card-title mt-4">관리자 이메일</h3><p class="card-subtitle">장애·ERROR 알림을 받을 주소입니다.</p><div class="row g-2" style="max-width:28rem"><div class="col"><label class="visually-hidden" for="si-email">관리자 이메일</label><input class="form-control" id="si-email" value="' + esc(si.email) + '"></div></div>' +
        '<h3 class="card-title mt-4">측정 기록 보관 기간</h3><p class="card-subtitle">기간이 지난 원자료는 요약만 남기고 지웁니다.</p><label class="visually-hidden" for="si-keep">보관 기간</label><select class="form-select w-auto" id="si-keep">' + ['1년', '3년', '5년'].map(function (k) { return '<option' + (k === si.keep ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select>';
    } else if (setTab === 'alert') {
      var a = sysDef('sysAlert');
      right = '<h2 class="mb-4">알림 기준</h2><h3 class="card-title">가스 경고 단계</h3><p class="card-subtitle">기준값은 관제 화면 가스 모니터링의 [기준값 설정]과 같은 값을 씁니다. 지금: H₂S ' + S.thresholds.h2s + ' ppm · CO ' + S.thresholds.co + ' ppm · O₂ ' + S.thresholds.o2 + ' % 미만 · LEL ' + S.thresholds.lel + ' %</p>' +
        '<div class="row g-3" style="max-width:36rem"><div class="col-sm-6"><label class="form-label" for="al-warn">\'주의\' 시작(기준의 %)</label><input class="form-control" id="al-warn" inputmode="numeric" value="' + a.warnPct + '"></div><div class="col-sm-6"><label class="form-label" for="al-repeat">해결 전 다시 알림</label>' + sel('al-repeat', ['5분', '10분', '30분', '다시 알리지 않음'], a.repeat) + '</div></div>' +
        '<h3 class="card-title mt-4">알림 받을 사람</h3><div class="d-flex flex-wrap">' + chk('op', a.who.op, '관제 운영자 전원') + chk('field', a.who.field, '현장 감독') + chk('admin', a.who.admin, '시스템 관리자') + chk('client', a.who.client, '발주처 담당(열람자)') + '</div>' +
        '<h3 class="card-title mt-4">보내는 방법</h3><div class="d-flex flex-wrap">' + chk('screen', a.screen, '화면 알림') + chk('sms', a.sms, '문자') + chk('email', a.email, '이메일') + '</div>' +
        '<h3 class="card-title mt-4">야간(22~06시)</h3><label class="visually-hidden" for="al-night">야간 알림</label><div style="max-width:14rem">' + sel('al-night', ['모두 보내기', '긴급만', '보내지 않기'], a.night) + '</div>';
    } else if (setTab === 'api') {
      var p = sysDef('sysApi');
      right = '<h2 class="mb-4">로봇 연동(API)</h2><div class="row g-3"><div class="col-md-8"><label class="form-label" for="api-gw">로봇 게이트웨이 주소</label><input class="form-control" id="api-gw" value="' + esc(p.gw) + '"></div><div class="col-md-4"><label class="form-label" for="api-to">응답 제한 시간</label>' + sel('api-to', ['800 ms', '1500 ms', '3000 ms'], p.timeout) + '</div>' +
        '<div class="col-12"><label class="form-label" for="api-ai">외부 AI 분석 결과 수신 주소</label><input class="form-control" id="api-ai" value="' + esc(p.ai) + '"></div></div>' +
        '<h3 class="card-title mt-4">인증 키</h3><div class="d-flex flex-wrap align-items-center gap-3"><code class="fs-4" id="api-key">' + esc(p.key) + '</code><span class="text-secondary small" id="api-key-at">발급 ' + p.keyAt + '</span><button type="button" class="btn" id="api-rekey">키 재발급</button></div>' +
        '<h3 class="card-title mt-4">연결 상태</h3><div class="list-group list-group-flush border rounded" style="max-width:36rem">' +
        [['로봇 게이트웨이', '정상 · 연결 3/4 (SR-04 끊김)'], ['외부 AI 분석', '정상 · 샘플 수신 09:41'], ['기상청 단기예보', '정상 · 샘플 수신 09:00']].map(function (c) { return '<div class="list-group-item d-flex align-items-center gap-2"><span class="fw-medium">' + c[0] + '</span><span class="ms-auto">' + App.badge('ok', c[1]) + '</span></div>'; }).join('') +
        '</div><button type="button" class="btn mt-3" id="api-test">' + I('refresh') + '연결 시험</button>';
    } else if (setTab === 'map') {
      var m = sysDef('sysMap');
      right = '<h2 class="mb-4">도면 관리</h2><div class="d-flex align-items-center mb-2"><h3 class="card-title mb-0">관로 도면 파일</h3><button type="button" class="btn btn-primary ms-auto" id="map-replace">' + I('upload') + '도면 교체</button></div>' +
        '<div class="table-responsive border rounded mb-4"><table class="table card-table table-vcenter text-nowrap mb-0"><thead><tr><th>파일</th><th>범위</th><th>올린 날</th><th>상태</th></tr></thead><tbody id="map-files">' +
        m.files.map(function (f, i) { return '<tr><td class="fw-medium">' + esc(f.name) + '</td><td>' + esc(f.scope) + '</td><td class="tnum">' + f.date + '</td><td>' + (i === 0 ? App.badge('ok', '사용 중') : App.badge('off', '이전 판')) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="row g-3" style="max-width:36rem"><div class="col-sm-6"><label class="form-label" for="map-crs">좌표계</label>' + sel('map-crs', ['GRS80 중부원점', 'WGS84 경위도', 'Bessel 중부원점'], m.crs) + '</div><div class="col-sm-6 d-flex align-items-end"><span class="text-secondary small">맨홀 8개 좌표를 도면 기준점에 맞춥니다.</span></div></div>';
    } else {
      var k = sysDef('sysKeep');
      right = '<h2 class="mb-4">데이터 보관</h2><div class="row g-3" style="max-width:40rem"><div class="col-sm-6"><label class="form-label" for="kp-video">탐사 영상·이미지</label>' + sel('kp-video', ['1년', '3년', '5년', '영구'], k.video) + '</div>' +
        '<div class="col-sm-6"><label class="form-label" for="kp-raw">측정 원자료</label>' + sel('kp-raw', ['1년', '3년', '5년'], si.keep) + '</div>' +
        '<div class="col-sm-6"><label class="form-label" for="kp-backup">백업 주기</label>' + sel('kp-backup', ['매일 02:00', '매주 일요일 02:00', '매월 1일 02:00'], k.backup) + '</div>' +
        '<div class="col-sm-6"><label class="form-label" for="kp-where">백업 위치</label><input class="form-control" id="kp-where" value="' + esc(k.where) + '"></div></div>' +
        '<div class="text-secondary small mt-3">저장 용량: 영상 41.2 GB / 128 GB 사용(샘플) · 마지막 백업 12-06 02:00 정상</div>';
    }
    $('#v-settings').innerHTML = '<div class="card" data-component="settings-form"><div class="row g-0"><div class="col-12 col-md-3 border-end"><div class="card-body"><h4 class="subheader">시스템</h4><div class="list-group list-group-transparent settings-nav">' +
      items.map(function (x) { return '<button type="button" class="list-group-item list-group-item-action' + (x[0] === setTab ? ' active' : '') + '"' + (x[0] === setTab ? ' aria-current="true"' : '') + ' data-set="' + x[0] + '">' + x[1] + '</button>'; }).join('') +
      '</div><h4 class="subheader mt-4">의견</h4><div class="list-group list-group-transparent settings-nav"><button type="button" class="list-group-item list-group-item-action" data-action="feedback">의견 보내기</button></div></div></div>' +
      '<div class="col-12 col-md-9 d-flex flex-column"><div class="card-body">' + right + '</div>' +
      '<div class="card-footer bg-transparent mt-auto"><div class="btn-list justify-content-end"><button type="button" class="btn btn-1" id="si-cancel">취소</button><button type="button" class="btn btn-primary" id="si-save">저장</button></div></div></div></div></div>';
    $$('[data-set]').forEach(function (b) { b.addEventListener('click', function () { setTab = b.getAttribute('data-set'); history.replaceState(null, '', '#/settings' + (setTab === 'info' ? '' : '?tab=' + setTab)); renderSettings(); $('[data-set=' + setTab + ']').focus(); }); });
    $('[data-action=feedback]').addEventListener('click', openFeedback);
    $('#si-cancel').addEventListener('click', function () { renderSettings(); App.toast('변경을 취소했습니다'); });
    $('#si-save').addEventListener('click', saveSettings);
    if (setTab === 'info') $('[data-action=logo]').addEventListener('click', openLogo);
    if (setTab === 'api') {
      $('#api-rekey').addEventListener('click', function () { App.confirm({ title: '인증 키를 재발급합니까?', body: '이전 키는 바로 쓸 수 없게 됩니다. 로봇 게이트웨이에 새 키를 넣어야 합니다(샘플).', ok: '재발급', onOk: function () {
        var a = sysDef('sysApi'); a.key = 'gk_live_••••••••' + Math.random().toString(16).slice(2, 6); a.keyAt = '2026-12-06'; S.sysApi = a; App.commit();
        $('#api-key').textContent = a.key; $('#api-key-at').textContent = '발급 ' + a.keyAt; App.toast('새 인증 키를 발급했습니다 — ' + a.key.slice(-4) + '로 끝남'); } }); });
      $('#api-test').addEventListener('click', function () { App.toast('연결 시험 성공 — 게이트웨이 응답 182 ms(샘플)'); });
    }
    if (setTab === 'map') $('#map-replace').addEventListener('click', openDwg);
  }
  function saveSettings() {
    if (setTab === 'info') { S.sysInfo = { name: $('#si-name').value, org: $('#si-org').value, loc: $('#si-loc').value, email: $('#si-email').value, keep: $('#si-keep').value }; App.commit(); return App.toast('시스템 정보를 저장했습니다'); }
    if (setTab === 'alert') {
      var w = $('#al-warn'), v = Number(w.value);
      if (App.invalid(w, '50~100 사이 숫자를 입력하세요', !w.value.trim() || isNaN(v) || v < 50 || v > 100)) { w.focus(); return; }
      S.sysAlert = { warnPct: Math.round(v), who: { op: isOn('op'), field: isOn('field'), admin: isOn('admin'), client: isOn('client') }, screen: isOn('screen'), sms: isOn('sms'), email: isOn('email'), night: $('#al-night').value, repeat: $('#al-repeat').value };
      App.commit(); return App.toast('알림 기준을 저장했습니다 — 주의 ' + S.sysAlert.warnPct + '% · 야간 ' + S.sysAlert.night);
    }
    if (setTab === 'api') {
      var g = $('#api-gw'); if (App.invalid(g, 'wss:// 또는 https:// 로 시작하는 주소를 입력하세요', !/^(wss|https):\/\/\S+$/.test(g.value.trim()))) { g.focus(); return; }
      var a = sysDef('sysApi'); a.gw = g.value.trim(); a.timeout = $('#api-to').value; a.ai = $('#api-ai').value.trim(); S.sysApi = a; App.commit();
      return App.toast('로봇 연동 설정을 저장했습니다 — 응답 제한 ' + a.timeout);
    }
    if (setTab === 'map') { var m = sysDef('sysMap'); m.crs = $('#map-crs').value; S.sysMap = m; App.commit(); return App.toast('도면 설정을 저장했습니다 — 좌표계 ' + m.crs); }
    var wh = $('#kp-where'); if (App.invalid(wh, '백업 위치를 입력하세요')) { wh.focus(); return; }
    S.sysKeep = { video: $('#kp-video').value, backup: $('#kp-backup').value, where: wh.value.trim() };
    S.sysInfo = S.sysInfo || { name: '관로온 관제 플랫폼', org: '한빛시 하수도사업소', loc: '한빛시 관제센터', email: 'admin@gwanro-on.example', keep: '3년' }; S.sysInfo.keep = $('#kp-raw').value;
    App.commit(); App.toast('데이터 보관 설정을 저장했습니다 — 영상 ' + S.sysKeep.video + ' · 백업 ' + S.sysKeep.backup);
  }
  function openLogo() {
    App.formModal({ id: 'logo-modal', title: '시스템 로고 변경', ok: '적용', body: '<div class="form-label" id="logo-l">로고 파일 <span class="text-secondary fw-normal">· 시연용 샘플 파일에서 고르기</span></div><div class="row g-2" role="radiogroup" aria-labelledby="logo-l">' +
      Object.keys(LOGOS).map(function (k) { return '<div class="col-4">' + (k ? App.pickBtn('logo', k, LOGOS[k][1], LOGOS[k][0], S.sysLogo === k) : '<button type="button" class="pick" role="radio" data-tg="logo" data-val="" aria-checked="' + !S.sysLogo + '"><svg viewBox="0 0 32 32" style="display:block;width:100%;aspect-ratio:3/2" aria-hidden="true"><rect x="7" y="2" width="18" height="18" rx="4" fill="#066fd1"/><circle cx="16" cy="11" r="5.5" fill="none" stroke="#fff" stroke-width="1.4"/></svg><span class="pick-on">' + I('check') + '</span><span class="pick-name">기본 로고(SVG)</span></button>') + '</div>'; }).join('') + '</div><div class="small text-secondary mt-2">정사각형으로 잘라 80×80으로 보여 줍니다.</div>',
      onOk: function (f) { var k = App.picked(f, 'logo'); S.sysLogo = k; App.commit(); renderSettings(); App.toast(k ? LOGOS[k][0] + '을(를) 시스템 로고로 적용했습니다' : '기본 로고로 되돌렸습니다'); } });
  }
  function openDwg() {
    var files = [['hanbit-jungang-v4.dwg', 'AutoCAD 도면 · 2.4 MB'], ['hanbit-jungang-v4.shp', 'GIS 형상 · 860 KB']];
    App.formModal({ id: 'dwg-modal', title: '도면 교체', ok: '교체', body: '<div class="form-label" id="dwg-l">도면 파일 <span class="text-secondary fw-normal">· 시연용 샘플 파일</span></div><div class="row g-2 mb-3" role="radiogroup" aria-labelledby="dwg-l">' +
      files.map(function (x, i) { return '<div class="col-6">' + App.pickBtn('dwg', x[0], '', x[0] + ' · ' + x[1], i === 0) + '</div>'; }).join('') + '</div><label class="form-label" for="dwg-scope">적용 범위</label><select class="form-select" id="dwg-scope"><option>중앙로 계통 전체</option><option>B-3 구간만</option></select>',
      onOk: function (f) { var m = sysDef('sysMap'), name = App.picked(f, 'dwg'); m.files.unshift({ name: name, scope: $('#dwg-scope', f).value, date: '2026-12-06' }); S.sysMap = m; App.commit(); renderSettings(); App.toast(name + '로 도면을 교체했습니다 — 이전 판은 목록에 남김'); } });
  }
  function openFeedback() {
    App.formModal({ id: 'feedback-modal', title: '의견 보내기', ok: '보내기', body: '<label class="form-label" for="fb-kind">종류</label><select class="form-select mb-3" id="fb-kind"><option>불편한 점</option><option>기능 제안</option><option>오류 신고</option></select><label class="form-label" for="fb-text">내용</label><textarea class="form-control" id="fb-text" rows="4" placeholder="예: 운영 로그를 로봇별로 내려받고 싶습니다"></textarea>',
      onOk: function (f) { var t = $('#fb-text', f); if (App.invalid(t, '내용을 입력하세요')) { t.focus(); return false; } S.feedback.unshift({ kind: $('#fb-kind', f).value, text: t.value.trim(), t: '12-06 ' + App.now().slice(0, 5) }); App.commit(); App.toast('의견을 보냈습니다(' + $('#fb-kind', f).value + ') — 접수 ' + S.feedback.length + '건'); } });
  }

  /* ── r3: 발주처 등록 · 현장 등록 · 사용자 추가 · 접근 현장 저장 · 펌웨어 업데이트 예약 · 구간 도면 교체 ── */
  var pipeDwg = '';
  function drawDwg() { $('#pipe-dwg').innerHTML = pipeDwg ? esc(pipeDwg) + ' <span class="st st-info">교체됨</span>' : 'jungang-' + editSeg + '-v3.dwg'; }
  function rerenderAll() { renderOverview(); renderClients(); renderSites(); renderRobots(); renderUsers(); }
  function openAddClient() {
    App.formModal({ id: 'client-modal', title: '발주처 등록', ok: '등록', size: 'lg', body: '<div class="row g-3">' +
      '<div class="col-md-6"><label class="form-label" for="cl-name">기관 이름</label><input class="form-control" id="cl-name" placeholder="예: 다온시 하수과" autocomplete="off"></div>' +
      '<div class="col-md-6"><label class="form-label" for="cl-type">기관 유형</label><select class="form-select" id="cl-type"><option>지자체 사업소</option><option>구청 건설과</option><option>군청 상하수도과</option><option>공기업</option></select></div>' +
      '<div class="col-md-4"><label class="form-label" for="cl-who">담당자</label><input class="form-control" id="cl-who" placeholder="이름" autocomplete="off"></div>' +
      '<div class="col-md-4"><label class="form-label" for="cl-role">직책</label><input class="form-control" id="cl-role" value="시설 주무관"></div>' +
      '<div class="col-md-4"><label class="form-label" for="cl-tel">연락처</label><input class="form-control" id="cl-tel" value="000-0000-0000(가상)" inputmode="tel"></div>' +
      '<div class="col-md-6"><label class="form-label" for="cl-contract">계약 상태</label><select class="form-select" id="cl-contract"><option>견적 제출 · 협의 중</option><option>건별 계약</option><option>연간 단가 계약</option></select></div></div>',
      onOk: function (f) {
        var bad = App.invalid($('#cl-name', f), '기관 이름을 입력하세요'); bad = App.invalid($('#cl-who', f), '담당자 이름을 입력하세요') || bad;
        if (bad) { $('.is-invalid', f).focus(); return false; }
        var ct = $('#cl-contract', f).value, c = { id: 'C-' + ('0' + (D.clients.length + 1)).slice(-2), name: $('#cl-name', f).value.trim(), type: $('#cl-type', f).value, who: $('#cl-who', f).value.trim(), whoRole: $('#cl-role', f).value.trim(), img: '', tel: $('#cl-tel', f).value.trim(), contract: ct, kind: /협의/.test(ct) ? 'warn' : 'ok', since: /협의/.test(ct) ? '—' : '2026-12', added: true };
        S.extraClients.push(c); D.clients.push(c); App.commit(); refreshClientSelect(); rerenderAll();
        App.toast(c.name + ' 등록 — 발주처 목록에 추가했습니다(' + c.id + ')');
      } });
  }
  function refreshClientSelect() { var sel = $('#site-client'), v = sel.value; sel.innerHTML = '<option value="">모든 발주처</option>' + D.clients.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join(''); sel.value = v; }
  function openAddSite(cid) {
    var c0 = cid || (location.hash.match(/[?&]c=(C-\d+)/) || [])[1] || 'C-01';
    App.formModal({ id: 'site-modal', title: '현장 등록', ok: '등록', size: 'lg', body: '<div class="row g-3">' +
      '<div class="col-md-6"><label class="form-label" for="st-name">현장 이름</label><input class="form-control" id="st-name" placeholder="예: 누리군 읍내 하수관로" autocomplete="off"></div>' +
      '<div class="col-md-6"><label class="form-label" for="st-client">발주처</label><select class="form-select" id="st-client">' + D.clients.map(function (c) { return '<option value="' + c.id + '"' + (c.id === c0 ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="col-md-6"><label class="form-label" for="st-loc">위치</label><input class="form-control" id="st-loc" value="(가상)"></div>' +
      '<div class="col-md-3"><label class="form-label" for="st-segs">관로 구간 수</label><input class="form-control" id="st-segs" inputmode="numeric" value="3"></div>' +
      '<div class="col-md-3"><label class="form-label" for="st-len">총 연장(m)</label><input class="form-control" id="st-len" inputmode="numeric" value="600"></div>' +
      '<div class="col-md-6"><label class="form-label" for="st-robot">배정 로봇</label><select class="form-select" id="st-robot"><option value="">미배정</option>' + D.robots.map(function (r) { return '<option>' + r.id + '</option>'; }).join('') + '</select></div>' +
      '<div class="col-md-6"><label class="form-label" for="st-next">첫 일정</label><input class="form-control" id="st-next" value="일정 협의 중"></div></div>',
      onOk: function (f) {
        var bad = App.invalid($('#st-name', f), '현장 이름을 입력하세요');
        var sg = $('#st-segs', f), ln = $('#st-len', f);
        bad = App.invalid(sg, '1~50 사이 숫자', !(+sg.value >= 1 && +sg.value <= 50)) || bad; bad = App.invalid(ln, '1~20000 사이 숫자', !(+ln.value >= 1 && +ln.value <= 20000)) || bad;
        if (bad) { $('.is-invalid', f).focus(); return false; }
        var c = D.clients.filter(function (x) { return x.id === $('#st-client', f).value; })[0];
        var st = { id: 'S-' + ('0' + (D.sites.length + 1)).slice(-2), name: $('#st-name', f).value.trim(), client: c.name, loc: $('#st-loc', f).value.trim(), segs: Math.round(+sg.value), len: Math.round(+ln.value), robot: $('#st-robot', f).value, st: 'plan', next: $('#st-next', f).value.trim() || '—', added: true };
        S.extraSites.push(st); D.sites.push(st); SITES.push(st.name); App.commit();
        rerenderAll(); location.hash = '#/sites?c=' + c.id;
        App.toast(st.name + ' 등록 — ' + c.name + ' 현장 목록에 추가했습니다');
      } });
  }
  function openAddUser() {
    App.formModal({ id: 'user-modal', title: '사용자 추가', ok: '추가', body: '<div class="row g-3">' +
      '<div class="col-md-6"><label class="form-label" for="us-name">이름</label><input class="form-control" id="us-name" autocomplete="off"></div>' +
      '<div class="col-md-6"><label class="form-label" for="us-org">소속 · 직함</label><input class="form-control" id="us-org" value="관제센터 · 관제 운영자"></div>' +
      '<div class="col-12"><div class="form-label" id="us-role-l">역할</div><div class="d-grid gap-2" role="radiogroup" aria-labelledby="us-role-l">' + [['운영자', '관제·원격 제어·기준값 설정'], ['열람자', '관제 화면·보고서 열람과 승인만'], ['관리자', '사용자·장비·설정 관리']].map(function (o, i) { return '<button type="button" class="pick opt-btn px-3 d-flex align-items-center" role="radio" data-tg="us-role" data-val="' + o[0] + '" aria-checked="' + (i === 0) + '"><span class="pick-on">' + I('check') + '</span><span><strong>' + o[0] + '</strong> · <span class="text-secondary">' + o[1] + '</span></span></button>'; }).join('') + '</div></div>' +
      '<div class="col-12 text-secondary small">추가한 사용자는 접근 현장 1곳(한빛시 중앙로 하수관로)으로 시작합니다. 카드의 [접근 현장]에서 바꿀 수 있습니다.</div></div>',
      onOk: function (f) {
        var n = $('#us-name', f); if (App.invalid(n, '이름을 입력하세요')) { n.focus(); return false; }
        var u = { img: '', name: n.value.trim(), org: $('#us-org', f).value.trim(), role: App.picked(f, 'us-role') || '운영자', sites: 1, added: true };
        S.extraUsers.push(u); D.users.push(u); App.commit(); $('#user-q').value = ''; renderUsers(); renderOverview();
        App.toast(u.name + '(' + u.role + ') 사용자를 추가했습니다');
      } });
  }
  function openFw(one) {
    var latest = '2.4.1', olds = D.robots.filter(function (r) { return r.fw !== latest; });
    App.formModal({ id: 'fw-modal', title: '펌웨어 업데이트 예약 · v' + latest, ok: '예약', body: '<div class="form-label">대상 로봇</div><div class="list-group list-group-flush border rounded mb-3">' +
      D.robots.map(function (r) { var old = r.fw !== latest, on = old && (!one || one === r.id); return '<div class="list-group-item d-flex align-items-center gap-2 py-1" style="min-height:48px"><button type="button" class="chk" role="checkbox" data-tg="1" data-fw-pick="' + r.id + '" aria-checked="' + on + '"' + (old ? '' : ' disabled') + ' aria-labelledby="fwl-' + r.id + '"></button><span id="fwl-' + r.id + '" class="flex-fill' + (old ? '' : ' text-secondary') + '"><strong>' + r.id + '</strong> · v' + r.fw + (old ? ' → v' + latest : ' (최신)') + (r.online ? '' : ' · 오프라인 — 연결되면 진행') + '</span>' + (S.fwSchedule[r.id] ? '<span class="st st-info">예약됨 ' + S.fwSchedule[r.id] + '</span>' : '') + '</div>'; }).join('') + '</div>' +
      '<div class="row g-3"><div class="col-6"><label class="form-label" for="fw-day">날짜</label><select class="form-select" id="fw-day"><option>12-07</option><option selected>12-08</option><option>12-09</option></select></div><div class="col-6"><label class="form-label" for="fw-time">시각</label><select class="form-select" id="fw-time"><option selected>02:00</option><option>06:00</option><option>22:00</option></select></div></div>' +
      '<div class="small text-secondary mt-2" id="fw-err" style="min-height:1.25rem"></div><div class="small text-secondary">업데이트는 로봇이 대기 상태일 때 원격으로 진행합니다(샘플).</div>',
      onOk: function (f) {
        var ids = $$('[data-fw-pick][aria-checked=true]', f).map(function (b) { return b.getAttribute('data-fw-pick'); });
        if (!ids.length) { $('#fw-err', f).className = 'small text-danger mt-2'; $('#fw-err', f).textContent = '예약할 로봇을 하나 이상 고르세요'; return false; }
        var when = $('#fw-day', f).value + ' ' + $('#fw-time', f).value;
        ids.forEach(function (id) { S.fwSchedule[id] = when; }); App.commit(); renderRobots();
        App.toast(ids.join('·') + ' 펌웨어 v' + latest + ' 업데이트를 ' + when + '로 예약했습니다');
      } });
    if (!olds.length) App.toast('모든 로봇이 최신 펌웨어입니다');
  }
  function bindR3() {
    $('[data-action=add-client]').addEventListener('click', openAddClient);
    $('[data-action=add-site]').addEventListener('click', function () { openAddSite(); });
    $('[data-action=add-user]').addEventListener('click', openAddUser);
    $('[data-action=fw-schedule]').addEventListener('click', function () { openFw(); });
    $('#sites-save').addEventListener('click', function () {
      var u = D.users[sitesIdx], on = $$('#sites-body [data-site]').filter(function (b) { return b.getAttribute('aria-checked') === 'true'; }).map(function (b) { return b.getAttribute('data-site'); });
      S.siteAccess[u.name] = on; App.commit(); App.modal('sites-modal').hide(); renderUsers(); App.toast(u.name + ' 접근 현장을 ' + on.length + '곳으로 저장했습니다');
    });
    $('#pipe-dwg-btn').addEventListener('click', function () { pipeDwg = 'jungang-' + editSeg + '-v4.dwg (샘플 파일)'; drawDwg(); App.toast('도면 파일을 골랐습니다 — [저장]하면 반영됩니다'); });
  }

  /* ── 관리 현황 · 발주처 · 현장 · 로봇 · 센서 (관리자 기준 정보·장비 화면) ── */
  var BASE = new Date(2026, 11, 6), CAL = 90;
  function md(d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
  function sensorDays(s) { return s.id in S.sensorCal ? S.sensorCal[s.id] : s.days; }
  function sensorInfo(s) {
    var d = sensorDays(s), last = new Date(BASE.getTime() - d * 864e5), next = new Date(last.getTime() + CAL * 864e5);
    var kind = d >= CAL ? 'bad' : d >= 80 ? 'warn' : 'ok', label = d >= CAL ? '교정 필요' : d >= 80 ? '교정 임박' : '정상';
    return { d: d, last: md(last), next: md(next), kind: kind, label: label };
  }
  function siteSt(st, prog) {
    if (st === 'run') return '<span class="st st-info">' + I('activity') + '진행 중 ' + prog + '%</span>';
    if (st === 'plan') return '<span class="st st-off">' + I('calendar') + '예정</span>';
    if (st === 'done') return App.badge('ok', '완료');
    return '<span class="st st-warn">' + I('clock') + '대기</span>';
  }
  function calBars(list) {
    return list.map(function (s) { var f = sensorInfo(s), w = Math.min(100, Math.round(f.d / CAL * 100));
      return '<div class="d-flex align-items-center gap-2 mb-2"><div class="flex-fill position-relative rounded" style="background:#f0f6fd;height:28px"><div class="position-absolute top-0 bottom-0 start-0 rounded" style="width:' + w + '%;background:' + (f.kind === 'ok' ? '#cfe2f6' : f.kind === 'warn' ? '#ffe2a8' : '#f6c9c9') + '"></div><span class="position-absolute top-0 bottom-0 start-0 d-flex align-items-center px-2 small fw-medium">' + s.id + ' · ' + s.robot + ' ' + s.gas + '</span></div><span class="tnum small fw-medium" style="min-width:3.25rem;text-align:right">' + f.d + '일</span></div>'; }).join('');
  }

  function renderOverview() {
    var on = D.robots.filter(function (r) { return r.online; }).length;
    var due = D.sensors.filter(function (s) { return sensorInfo(s).d >= 80; }).sort(function (a, b) { return sensorDays(b) - sensorDays(a); });
    var runSites = D.sites.filter(function (s) { return s.st === 'run'; }).length;
    var rc = { '관리자': 0, '운영자': 0, '열람자': 0 }; D.users.forEach(function (u) { rc[role(u)]++; });
    $('#sub-overview').textContent = '발주처 ' + D.clients.length + '곳 · 현장 ' + D.sites.length + '곳 · 로봇 ' + D.robots.length + '대 · 센서 ' + D.sensors.length + '개 · 사용자 ' + D.users.length + '명';
    var kpi = [['clients', 'building', '발주처', D.clients.length, '곳', '계약 ' + D.clients.filter(function (c) { return c.kind === 'ok'; }).length + ' · 협의 ' + D.clients.filter(function (c) { return c.kind !== 'ok'; }).length],
      ['sites', 'map-2', '현장', D.sites.length, '곳', '진행 중 ' + runSites + '곳'],
      ['robots', 'robot', '로봇', D.robots.length, '대', '온라인 ' + on + ' · 오프라인 ' + (D.robots.length - on)],
      ['sensors', 'activity', '센서', D.sensors.length, '개', '교정 임박·필요 ' + due.length + '개'],
      ['users', 'users', '사용자', D.users.length, '명', '관리자 ' + rc['관리자'] + ' · 운영자 ' + rc['운영자'] + ' · 열람자 ' + rc['열람자']]];
    var warn = LOG.filter(function (l) { return l[1] !== 'INFO'; }).slice(-5).reverse();
    $('#v-overview').innerHTML = '<div class="row row-deck row-cards" data-component="admin-overview"><div class="col-12"><div class="row row-cards">' +
      kpi.map(function (k) { return '<div class="col-sm-6 col-lg"><a class="card card-link card-link-pop text-reset" href="#/' + k[0] + '" data-kpi="' + k[0] + '"><div class="card-body"><div class="d-flex align-items-center mb-2"><span class="subheader">' + k[2] + '</span><span class="ms-auto text-secondary">' + I(k[1]) + '</span></div><div class="h1 mb-1 tnum">' + k[3] + '<span class="fs-4 fw-normal text-secondary ms-1">' + k[4] + '</span></div><div class="text-secondary small">' + k[5] + '</div></div></a></div>'; }).join('') + '</div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-header"><div><h3 class="card-title">교정 임박 센서</h3><p class="card-subtitle">교정 후 80일 이상 · 주기 90일</p></div><div class="card-actions"><a href="#/sensors" class="btn btn-ghost-primary">센서 전체</a></div></div><div class="table-responsive"><table class="table card-table table-vcenter text-nowrap"><thead><tr><th>센서</th><th>로봇</th><th>항목</th><th class="text-end">경과</th><th>상태</th></tr></thead><tbody>' +
        (due.length ? due.map(function (s) { var f = sensorInfo(s); return '<tr><td class="fw-medium">' + s.id + '</td><td>' + s.robot + '</td><td>' + s.gas + '</td><td class="text-end tnum">' + f.d + '일</td><td>' + App.badge(f.kind, f.label) + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="text-center text-secondary py-4">교정이 임박한 센서가 없습니다.</td></tr>') +
        '</tbody></table></div></div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-header"><div><h3 class="card-title">최근 경고·오류</h3><p class="card-subtitle">운영 로그 WARN·ERROR 최근 5건</p></div><div class="card-actions"><a href="#/logs" class="btn btn-ghost-primary">운영 로그</a></div></div><div class="list-group list-group-flush">' +
        warn.map(function (l) { return '<div class="list-group-item"><div class="d-flex align-items-center gap-2">' + App.badge(l[1] === 'ERROR' ? 'bad' : 'warn', l[1]) + '<span class="text-truncate">' + esc(l[3]) + '</span><span class="ms-auto text-secondary small tnum">' + esc(l[0].slice(11, 16)) + '</span></div></div>'; }).join('') +
        '</div></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">로봇 상태 요약</h3><div class="card-actions"><a href="#/robots" class="btn btn-ghost-primary">로봇 관리</a></div></div><div class="card-body"><div class="row g-3">' +
        D.robots.map(function (r) { var st = S.robotState[r.id]; return '<div class="col-sm-6 col-lg-3"><div class="d-flex align-items-center gap-2 mb-1"><strong>' + r.id + '</strong>' + App.badge(App.ROBOT_KIND[st] || 'info', st) + '<span class="ms-auto tnum small">' + r.battery + ' %</span></div><div class="progress progress-sm" role="progressbar" aria-label="' + r.id + ' 배터리" aria-valuenow="' + r.battery + '" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar' + (r.battery < 40 ? ' bg-warning' : '') + '" style="width:' + r.battery + '%"></div></div><div class="small text-secondary mt-1">' + esc(r.site) + '</div></div>'; }).join('') +
        '</div></div></div></div></div>';
  }

  function renderClients() {
    var runN = D.tasks.filter(function (t) { return t.col === 'run'; }).length;
    $('#sub-clients').textContent = '발주처 ' + D.clients.length + '곳 · 진행 프로젝트 ' + runN + '건';
    function cnt(c, col) { return D.tasks.filter(function (t) { return t.client === c.name.split(' ')[0] || t.client === c.name; }).filter(function (t) { return t.col === col; }); }
    $('#v-clients').innerHTML = '<div class="row row-cards" data-component="client-cards">' +
      D.clients.map(function (c) {
        var sites = D.sites.filter(function (s) { return s.client === c.name; }), run = cnt(c, 'run'), plan = cnt(c, 'plan'), done = cnt(c, 'done');
        var av = c.img ? '<span class="avatar" style="background-image:url(assets/img/' + c.img + '.webp)"></span>' : '<span class="avatar" aria-hidden="true">' + c.who.slice(0, 1) + '</span>';
        return '<div class="col-lg-4"><div class="card h-100"><div class="card-header"><div><h3 class="card-title">' + I('building', 'me-1') + esc(c.name) + '</h3><p class="card-subtitle">' + esc(c.type) + ' · 거래 시작 ' + c.since + '</p></div>' + (c.added ? '<span class="st st-info ms-auto">새로 등록</span>' : '') + '</div>' +
          '<div class="card-body"><div class="d-flex align-items-center gap-3 mb-3">' + av + '<div><div class="fw-medium">담당 ' + c.who + '</div><div class="text-secondary small">' + c.whoRole + ' · ' + c.tel + '</div></div></div>' +
          '<div class="mb-3">' + App.badge(c.kind === 'ok' ? 'ok' : 'warn', c.contract) + '</div>' +
          '<div class="row g-0 text-center border rounded mb-3">' + [['현장', sites.length], ['진행', run.length], ['예정', plan.length], ['완료', done.length]].map(function (x, i) { return '<div class="col py-2' + (i ? ' border-start' : '') + '"><div class="h3 m-0 tnum">' + x[1] + '</div><div class="small text-secondary">' + x[0] + '</div></div>'; }).join('') + '</div>' +
          '<div class="subheader mb-2">진행 프로젝트</div>' + (run.length ? '<ul class="list-unstyled mb-0">' + run.map(function (t) { return '<li class="d-flex align-items-center gap-2 py-1">' + I('activity', 'text-primary') + '<span>' + t.title + '</span><span class="ms-auto text-secondary small tnum">' + t.robot + (t.prog ? ' · ' + t.prog + '%' : '') + '</span></li>'; }).join('') + '</ul>' : '<div class="text-secondary">진행 중인 프로젝트가 없습니다.</div>') + '</div>' +
          '<div class="card-footer-btns">' + (sites.length ? '<a class="btn btn-ghost-secondary" href="#/sites?c=' + c.id + '">' + I('map-2') + '현장 ' + sites.length + '곳 보기</a>' : '<button type="button" class="btn btn-ghost-secondary" data-add-site="' + c.id + '">' + I('plus') + '현장 등록</button>') + '</div></div></div>';
      }).join('') + '</div>';
    $$('[data-add-site]', $('#v-clients')).forEach(function (b) { b.addEventListener('click', function () { openAddSite(b.getAttribute('data-add-site')); }); });
  }

  function renderSites() {
    var m = location.hash.match(/[?&]c=(C-\d+)/), sel = $('#site-client');
    if (!sel.options[1]) { sel.innerHTML += D.clients.map(function (c) { return '<option value="' + c.id + '">' + c.name + '</option>'; }).join(''); sel.addEventListener('change', function () { location.hash = sel.value ? '#/sites?c=' + sel.value : '#/sites'; }); }
    sel.value = m ? m[1] : '';
    var c = D.clients.filter(function (x) { return x.id === sel.value; })[0];
    var list = D.sites.filter(function (s) { return !c || s.client === c.name; });
    $('#sub-sites').textContent = c ? c.name + ' 현장 ' + list.length + '곳' : '현장 ' + D.sites.length + '곳 · 진행 중 ' + D.sites.filter(function (s) { return s.st === 'run'; }).length + '곳 · 관로 ' + D.sites.reduce(function (a, s) { return a + s.segs; }, 0) + '구간';
    if (!list.length) { $('#v-sites').innerHTML = '<div class="card"><div class="empty"><p class="empty-title">' + c.name + '에 등록된 현장이 없습니다</p><p class="empty-subtitle text-secondary">계약이 확정되면 현장을 등록합니다(협의 중).</p><div class="empty-action d-flex flex-wrap justify-content-center gap-2"><button type="button" class="btn btn-primary" data-empty-add-site="' + c.id + '">' + I('plus') + '현장 등록</button><a href="#/sites" class="btn">모든 현장 보기</a></div></div></div>'; $('[data-empty-add-site]').addEventListener('click', function () { openAddSite(c.id); }); return; }
    $('#v-sites').innerHTML = '<div class="card" data-component="site-table"><div class="card-header"><div><h3 class="card-title">현장 목록</h3><p class="card-subtitle">관로 구간 수·배정 로봇은 장비·관로 정보와 같은 데이터를 씁니다</p></div></div><div class="table-responsive"><table class="table card-table table-vcenter text-nowrap"><thead><tr><th>현장</th><th>발주처</th><th>위치</th><th class="text-end">관로 구간</th><th class="text-end">총 연장</th><th>배정 로봇</th><th>진행 상태</th><th>다음 일정</th><th></th></tr></thead><tbody>' +
      list.map(function (s) { return '<tr><td><div class="fw-medium">' + s.name + '</div><div class="small text-secondary">' + s.id + '</div></td><td>' + s.client + '</td><td class="text-secondary">' + s.loc + '</td><td class="text-end tnum">' + s.segs + '구간</td><td class="text-end tnum">' + s.len.toLocaleString('ko-KR') + ' m</td><td>' + (s.robot ? s.robot + ' <span class="text-secondary small">' + S.robotState[s.robot] + '</span>' : '<span class="text-secondary">미배정</span>') + '</td><td>' + siteSt(s.st, s.prog) + '</td><td class="text-secondary">' + s.next + '</td><td class="text-end">' + (s.id === 'S-01' ? '<a href="#/assets" class="btn btn-ghost-primary">관로 구간</a>' : '') + '</td></tr>'; }).join('') +
      '</tbody></table></div></div>';
  }

  function renderRobots() {
    var latest = '2.4.1', on = D.robots.filter(function (r) { return r.online; }).length;
    var nfw = Object.keys(S.fwSchedule).length;
    $('#sub-robots').textContent = '등록 ' + D.robots.length + '대 · 온라인 ' + on + '대 · 최신 펌웨어 v' + latest + (nfw ? ' · 업데이트 예약 ' + nfw + '대' : '');
    function assigned(id) { var l = D.sites.filter(function (s) { return s.robot === id; }).map(function (s) { return s.name.replace(/^(한빛시|가람구청) /, ''); }); return l.length ? l.join(', ') : '<span class="text-secondary">없음</span>'; }
    $('#v-robots').innerHTML = '<div class="row row-deck row-cards">' +
      '<div class="col-12"><div class="card" data-component="robot-registry"><div class="card-header"><div><h3 class="card-title">로봇 목록</h3><p class="card-subtitle">펌웨어·배터리·통신·배정 현장</p></div></div><div class="table-responsive"><table class="table card-table table-vcenter text-nowrap"><thead><tr><th>로봇</th><th>상태</th><th>펌웨어</th><th style="min-width:10rem">배터리</th><th>유선</th><th>무선</th><th>배정 현장</th><th>현재 위치</th></tr></thead><tbody>' +
        D.robots.map(function (r) { var st = S.robotState[r.id], old = r.fw !== latest;
          return '<tr><td><div class="fw-medium">' + r.id + '</div><div class="small text-secondary">' + r.model + '</div></td><td>' + App.badge(App.ROBOT_KIND[st] || 'info', st) + '</td><td class="tnum">v' + r.fw + ' ' + (S.fwSchedule[r.id] ? '<span class="st st-info">' + I('calendar') + '예약됨 ' + S.fwSchedule[r.id] + '</span>' : old ? '<span class="st st-warn">' + I('refresh') + '업데이트 필요</span>' : '<span class="st st-ok">' + I('circle-check') + '최신</span>') + '</td>' +
            '<td><div class="d-flex align-items-center gap-2"><div class="progress progress-sm flex-fill" role="progressbar" aria-label="' + r.id + ' 배터리" aria-valuenow="' + r.battery + '" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar' + (r.battery < 40 ? ' bg-warning' : '') + '" style="width:' + r.battery + '%"></div></div><span class="tnum small" style="min-width:2.75rem;text-align:right">' + r.battery + ' %</span></div></td>' +
            '<td>' + (r.wired === '정상' ? r.wired : '<span class="text-danger fw-medium">' + r.wired + '</span>') + '</td><td class="tnum">' + r.wifi + '</td><td>' + assigned(r.id) + '</td><td class="text-secondary">' + esc(r.site) + '</td></tr>'; }).join('') +
        '</tbody></table></div></div></div>' +
      '<div class="col-lg-4"><div class="card"><div class="img-responsive img-responsive-16x9 card-img-top" style="background-image:url(assets/img/robot-hero.webp)" role="img" aria-label="관로 탐사 로봇(생성 이미지)"></div><div class="card-body"><h3 class="card-title mb-1">보유 기종</h3><div class="text-secondary">SR-600 바퀴형 2대 · SR-450 궤도형 2대</div></div></div></div>' +
      '<div class="col-lg-8"><div class="card"><div class="card-header"><div><h3 class="card-title">펌웨어 현황</h3><p class="card-subtitle">업데이트는 로봇이 대기 상태일 때 원격으로 진행합니다</p></div></div><div class="list-group list-group-flush">' +
        D.robots.map(function (r) { var old = r.fw !== latest; return '<div class="list-group-item"><div class="d-flex align-items-center gap-3"><strong style="min-width:3.5rem">' + r.id + '</strong><span class="tnum">v' + r.fw + (old ? ' → v' + latest : '') + '</span><span class="ms-auto">' + (old ? (S.fwSchedule[r.id] ? '<span class="st st-info me-2" data-fw-st="' + r.id + '">' + I('calendar') + '예약됨 ' + S.fwSchedule[r.id] + '</span><button type="button" class="btn btn-sm" data-fw="' + r.id + '">예약 변경</button>' : '<button type="button" class="btn btn-sm" data-fw="' + r.id + '">업데이트 예약</button>') : '<span class="text-secondary">최신 버전</span>') + '</span></div></div>'; }).join('') +
        '</div></div></div></div>';
    $$('[data-fw]', $('#v-robots')).forEach(function (b) { b.addEventListener('click', function () { openFw(b.getAttribute('data-fw')); }); });
  }

  function renderSensors() {
    var info = D.sensors.map(sensorInfo), due = info.filter(function (f) { return f.d >= 80; }).length;
    $('#sub-sensors').textContent = '가스 센서 ' + D.sensors.length + '개 · 교정 임박·필요 ' + due + '개';
    var sorted = D.sensors.slice().sort(function (a, b) { return sensorDays(b) - sensorDays(a); });
    $('#v-sensors').innerHTML = '<div class="row row-deck row-cards">' +
      '<div class="col-lg-4"><div class="card" data-component="sensor-calibration"><div class="card-header"><div><h3 class="card-title">교정 현황</h3><p class="card-subtitle">교정 후 경과일이 긴 순</p></div></div><div class="card-body"><div class="d-flex text-secondary small fw-medium mb-2"><span>센서</span><span class="ms-auto">경과</span></div>' + calBars(sorted) +
        '<div class="small text-secondary mt-2">교정 주기 90일 · 80일 이상 주황 · 90일 이상 빨강</div></div></div></div>' +
      '<div class="col-lg-8"><div class="card"><div class="card-header"><div><h3 class="card-title">센서 목록</h3><p class="card-subtitle">로봇에 장착된 가스 센서 ' + D.sensors.length + '개</p></div></div><div class="table-responsive"><table class="table card-table table-vcenter text-nowrap"><thead><tr><th>센서</th><th>로봇</th><th>항목</th><th>측정 범위</th><th>마지막 교정</th><th>다음 교정</th><th>상태</th><th></th></tr></thead><tbody>' +
        D.sensors.map(function (s) { var f = sensorInfo(s); return '<tr><td class="fw-medium">' + s.id + '</td><td>' + s.robot + '</td><td>' + s.gas + '</td><td class="text-secondary tnum">' + s.range + '</td><td class="tnum">' + f.last + '</td><td class="tnum">' + f.next + '</td><td><span class="st-slot">' + App.badge(f.kind, f.label) + '</span></td><td class="text-end">' + (f.d >= 80 ? '<button type="button" class="btn btn-sm" data-cal="' + s.id + '">교정 완료</button>' : '<span class="d-inline-block" style="height:44px" aria-hidden="true"></span>') + '</td></tr>'; }).join('') +
        '</tbody></table></div></div></div></div>';
    $$('[data-cal]').forEach(function (b) { b.addEventListener('click', function () { var id = b.getAttribute('data-cal'); S.sensorCal[id] = 0; App.commit(); renderSensors(); renderOverview(); renderAssets(); App.toast(id + ' 교정 완료로 기록했습니다(교정일 12월 6일)'); }); });
  }

  function boot() {
    renderOverview(); renderClients(); renderSites(); renderRobots(); renderSensors(); renderUsers(); renderAssets(); renderData(); renderLogs(); renderSettings();
    App.initHeader();
    $('#user-q').addEventListener('input', renderUsers);
    $('#role-save').addEventListener('click', function () { var u = D.users[roleIdx]; S.roles[u.name] = rolePick; App.commit(); App.modal('role-modal').hide(); renderUsers(); App.toast(u.name + ' 권한을 ' + rolePick + '(으)로 바꿨습니다'); });
    $('#pipe-form').addEventListener('submit', function (e) {
      e.preventDefault(); var v = Number($('#pipe-len').value);
      if (!$('#pipe-len').value.trim() || isNaN(v) || v <= 0 || v > 5000) { $('#pipe-len').classList.add('is-invalid'); $('#pipe-err').textContent = '1~5000 사이 길이(m)를 입력하세요'; $('#pipe-len').focus(); return; }
      S.pipeEdits[editSeg] = { len: Math.round(v), dia: +$('#pipe-dia').value, mat: $('#pipe-mat').value }; if (pipeDwg) S.pipeDrawing[editSeg] = pipeDwg; App.commit(); App.modal('pipe-modal').hide(); renderAssets(); App.toast('구간 ' + editSeg + ' 정보를 저장했습니다');
    });
    $('[data-action=data-csv]').addEventListener('click', function () {
      var rows = renderData(); var lines = [COLS.map(function (c) { return c[1]; }).join(',')].concat(rows.map(function (r) { return COLS.map(function (c) { return r[c[0]]; }).join(','); }));
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv' })); a.download = 'measurements-sample.csv'; document.body.appendChild(a); a.click(); a.remove();
      App.toast('측정 기록 ' + rows.length + '건을 CSV로 내려받았습니다');
    });
    bindR3();
    App.router(['overview', 'me', 'clients', 'sites', 'robots', 'sensors', 'users', 'assets', 'data', 'logs', 'settings'], 'overview', function (k) {
      if (k === 'sites') renderSites();
      if (k === 'me') App.renderProfile($('#v-me'), 'admin');
      if (k === 'settings') { var m = location.hash.match(/tab=(\w+)/), want = m && TABS[m[1]] ? m[1] : 'info'; if (want !== setTab) { setTab = want; renderSettings(); } }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
