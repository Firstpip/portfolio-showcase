/* 운영·보고 화면: 작업구역 · 안전·알림 · 보고서 · 보고서 미리보기 · 로그인 · 없는 화면 */
(function (root) {
  'use strict';
  var V = root.VIEWS = root.VIEWS || {};
  var icon = ui.icon, esc = ui.esc;

  /* ================= 작업구역 ================= */
  var zoneUI = { layer: 'state', selected: '7-C', face: '동측', pending: {} };
  function cellGlyph(z, layer) {
    if (layer === 'dirt') return '<span class="dirt-dots" aria-hidden="true">' + new Array(z.dirt + 1).join('<i></i>') + '</span>';
    if (layer === 'obstacle') return z.obstacle ? icon('alert-triangle') : '';
    var manual = pendingVal(z, 'manual');
    if (z.state === 'done') return icon('check');
    if (manual) return icon('hand-stop');
    if (z.state === 'active') return icon('robot');
    return '';
  }
  function pendingVal(z, k) { var p = zoneUI.pending[z.key]; return p && k in p ? p[k] : z[k]; }
  var STATE_KO = { done: '완료', active: '진행 중', planned: '예정' };
  function zoneLabel(z) {
    var manual = pendingVal(z, 'manual');
    return z.floor + ' ' + z.col + '구간, ' + (manual && z.state !== 'done' ? '수동작업 필요' : STATE_KO[z.state]) + ', 오염도 ' + z.dirt + '단계' + (z.obstacle ? ', 장애물 ' + z.obstacle : '');
  }

  V.zones = function () {
    var zones = api.getZones();
    var sum = api.zoneSummary();
    var face = zoneUI.face;
    var hasData = face === '동측';
    var floors = []; for (var r = 0; r < 16; r++) floors.push('<div>' + zones[r * 6].floor + '</div>');
    var grid = '<div class="zone-wrap"><div><div class="zone-cols" style="visibility:hidden"><div>.</div></div><div class="zone-floors" aria-hidden="true">' + floors.join('') + '</div></div>' +
      '<div><div class="zone-cols" aria-hidden="true">' + api.COLS.map(function (c) { return '<div>' + c + '구간</div>'; }).join('') + '</div>' +
      '<div class="zone-grid" data-testid="zone-grid" data-layer="' + zoneUI.layer + '" role="group" aria-label="한빛타워 동측 입면 구역 격자(16행×6구간)">' +
      zones.map(function (z) {
        var manual = pendingVal(z, 'manual');
        return '<button type="button" class="zone-cell" data-testid="zone-cell" data-zone="' + z.key + '" data-state="' + z.state + '" data-type="' + (manual ? 'manual' : 'auto') + '" data-dirt="' + z.dirt + '" data-obstacle="' + (!!z.obstacle) + '" aria-pressed="' + (z.key === zoneUI.selected) + '" aria-label="' + esc(zoneLabel(z)) + '">' + cellGlyph(z, zoneUI.layer) + '</button>';
      }).join('') + '</div></div></div>';

    var legend = {
      state: '<span><span class="sw sw-done"></span>완료(체크)</span><span><span class="sw sw-active"></span>진행 중(줄무늬·로봇)</span><span><span class="sw sw-planned"></span>예정(빈 칸)</span><span><span class="sw sw-manual"></span>수동작업 필요(빗금·손)</span>',
      dirt: '<span><span class="dirt-dots"><i></i></span> 1단계 낮음</span><span><span class="dirt-dots"><i></i><i></i></span> 2단계 보통</span><span><span class="dirt-dots"><i></i><i></i><i></i></span> 3단계 높음</span>',
      obstacle: '<span class="text-red">' + icon('alert-triangle', 'icon-sm') + ' 장애물 있음(빨강 테두리·삼각 기호)</span><span>빈 칸: 장애물 없음</span>'
    }[zoneUI.layer];

    var faces = ['동측', '서측', '남측', '북측'];
    var body = '<div class="row row-cards">' +
      '<div class="col-12"><div class="card"><div class="card-body"><div class="zone-summary">' +
      '<div><div class="subheader">진행률</div><div class="h2 m-0">' + sum.pct + '%</div></div>' +
      '<div><div class="subheader">완료 면적</div><div class="h2 m-0">' + ui.num(sum.done) + ' / ' + ui.num(sum.total) + '㎡</div></div>' +
      '<div><div class="subheader">수동작업 구역</div><div class="h2 m-0" data-testid="manual-count">' + sum.manual + '칸</div></div>' +
      '<div class="ms-lg-auto"><div class="subheader mb-1">레이어</div><div class="btn-group" role="group" aria-label="레이어 선택">' +
      [['state', '진행 상태'], ['dirt', '오염도'], ['obstacle', '장애물']].map(function (l) { return '<button type="button" class="btn' + (zoneUI.layer === l[0] ? ' active' : '') + '" aria-pressed="' + (zoneUI.layer === l[0]) + '" data-layer="' + l[0] + '" data-testid="layer-' + l[0] + '">' + l[1] + '</button>'; }).join('') +
      '</div></div></div></div></div></div>' +
      '<div class="col-lg-8"><div class="card"><div class="card-header"><ul class="nav nav-tabs card-header-tabs" role="tablist">' +
      faces.map(function (f) { return '<li class="nav-item" role="presentation"><button type="button" class="nav-link' + (f === face ? ' active' : '') + '" role="tab" aria-selected="' + (f === face) + '" data-face="' + f + '">' + f + ' 입면</button></li>'; }).join('') +
      '</ul></div><div class="card-body">' +
      (hasData ? grid + '<div class="zone-legend mt-3 text-secondary">' + legend + '</div>'
        : '<div class="empty"><div class="empty-icon">' + icon('calendar') + '</div><p class="empty-title">' + face + ' 입면은 이번 작업 범위가 아닙니다</p><p class="empty-subtitle text-secondary">' + (face === '서측' ? '서측은 12/14~12/18 작업 예정입니다. 사전 점검(12/11) 후 구역이 생성됩니다.' : '이 면의 작업 계획이 없습니다.') + '</p><div class="empty-action"><button type="button" class="btn btn-primary" data-face="동측">동측 입면 보기</button></div></div>') +
      '</div></div></div>' +
      '<div class="col-lg-4"><div class="card" data-testid="zone-detail-card"><div class="card-header"><h3 class="card-title">선택한 구역</h3></div><div class="card-body" data-zone-detail>' + (hasData ? zoneDetail() : '<p class="text-secondary mb-0">동측 입면에서 칸을 선택하세요.</p>') + '</div></div>' +
      '<div class="card mt-3"><div class="card-body"><h3 class="card-title">로봇 배치</h3><div class="space-y-2">' +
      api.getRobots().filter(function (r) { return r.building === 'hanbit'; }).map(function (r) { return '<div class="d-flex align-items-center"><a href="#/robots/' + r.id + '" class="link-44 fw-medium me-2">' + r.id + '</a><span class="text-secondary">' + esc(r.location) + '</span><span class="ms-auto">' + ui.statusBadge(r.status) + '</span></div>'; }).join('') + '</div></div></div></div>' +
      '</div>';

    return {
      pretitle: '운영 › 작업구역', title: '한빛타워 · ' + face + ' 입면',
      actions: '<div class="d-flex align-items-center gap-2"><label class="visually-hidden" for="zone-building">건물 선택</label><select id="zone-building" class="form-select w-auto" data-building><option value="hanbit" selected>한빛타워</option><option value="seum">세움센터</option><option value="nuri">누리파크 오피스</option></select>' +
        '<button type="button" class="btn btn-primary" data-testid="page-primary-action" data-save-all>' + icon('check') + '구역 편집 저장</button></div>',
      body: body,
      mount: function (el) {
        el.addEventListener('click', function (e) {
          var cell = e.target.closest('[data-testid=zone-cell]');
          if (cell) { zoneUI.selected = cell.dataset.zone; el.querySelectorAll('[data-testid=zone-cell]').forEach(function (c) { c.setAttribute('aria-pressed', c === cell ? 'true' : 'false'); }); el.querySelector('[data-zone-detail]').innerHTML = zoneDetail(); return; }
          var ly = e.target.closest('[data-layer]');
          if (ly && ly.tagName === 'BUTTON') { zoneUI.layer = ly.dataset.layer; APP.render(); return; }
          var fc = e.target.closest('[data-face]');
          if (fc) { zoneUI.face = fc.dataset.face; APP.render(); return; }
          if (e.target.closest('[data-save-all]') || e.target.closest('[data-testid=zone-save]')) {
            var keys = Object.keys(zoneUI.pending);
            if (!keys.length) { ui.toast('저장할 변경이 없습니다', 'info'); return; }
            Promise.all(keys.map(function (k) { return api.saveZone(k, zoneUI.pending[k]); })).then(function () { zoneUI.pending = {}; APP.render(); ui.toast('구역 ' + keys.length + '칸 변경을 저장했습니다'); });
          }
        });
        el.addEventListener('change', function (e) {
          if (e.target.matches('[data-testid=zone-manual]')) {
            var z = api.getZones().filter(function (x) { return x.key === zoneUI.selected; })[0];
            var v = e.target.checked;
            if (v === z.manual) delete zoneUI.pending[z.key]; else zoneUI.pending[z.key] = { manual: v };
            var c = el.querySelector('[data-zone="' + z.key + '"]');
            c.dataset.type = v ? 'manual' : 'auto'; c.innerHTML = cellGlyph(z, zoneUI.layer); c.setAttribute('aria-label', zoneLabel(z));
            el.querySelector('[data-unsaved]').textContent = Object.keys(zoneUI.pending).length ? '저장하지 않은 변경 ' + Object.keys(zoneUI.pending).length + '칸' : '';
          }
          if (e.target.matches('[data-building]') && e.target.value !== 'hanbit') { e.target.value = 'hanbit'; ui.toast('세움센터·누리파크 입면 구역은 사전 점검 후 생성됩니다', 'info'); }
        });
      }
    };
  };
  function zoneDetail() {
    var z = api.getZones().filter(function (x) { return x.key === zoneUI.selected; })[0];
    var manual = pendingVal(z, 'manual');
    var stateBadge = z.state === 'done' ? '<span class="badge bg-green-lt">' + icon('check', 'icon-sm') + ' 완료</span>' : z.state === 'active' ? '<span class="badge bg-blue-lt">' + icon('robot', 'icon-sm') + ' 진행 중</span>' : manual ? '<span class="badge bg-orange-lt">' + icon('hand-stop', 'icon-sm') + ' 수동작업 필요</span>' : '<span class="badge bg-secondary-lt">예정</span>';
    var n = Object.keys(zoneUI.pending).length;
    return '<div class="d-flex align-items-center mb-3"><div class="h3 m-0">' + z.floor + ' ' + z.col + '구간</div><div class="ms-auto">' + stateBadge + '</div></div>' +
      '<dl class="row zone-detail mb-0"><dt class="col-5">구역 번호</dt><dd class="col-7">' + z.col + '-' + z.floor.replace('층', '').split('~')[1] + '</dd>' +
      '<dt class="col-5">면적</dt><dd class="col-7">' + ui.num(z.area, 1) + '㎡</dd>' +
      '<dt class="col-5">오염도</dt><dd class="col-7"><span class="dirt-dots me-2">' + new Array(z.dirt + 1).join('<i></i>') + '</span>' + ['', '낮음', '보통', '높음'][z.dirt] + '</dd>' +
      '<dt class="col-5">장애물</dt><dd class="col-7">' + (z.obstacle ? '<span class="text-red">' + icon('alert-triangle', 'icon-sm') + ' ' + esc(z.obstacle) + '</span>' : '없음') + '</dd>' +
      '<dt class="col-5">담당</dt><dd class="col-7">' + esc(manual && z.state !== 'done' ? '수동(곤돌라)' : z.robot) + '</dd></dl>' +
      '<div class="border-top pt-3 mt-1"><label class="switch44"><input type="checkbox" class="switch44-input" data-testid="zone-manual" ' + (manual ? 'checked' : '') + (z.state === 'done' ? ' disabled' : '') + '><span class="switch44-track" aria-hidden="true"></span><span>수동작업 지정</span></label>' +
      '<div class="text-secondary small">' + (z.state === 'done' ? '완료된 구역은 바꿀 수 없습니다.' : '로봇이 진입하기 어려운 구역을 곤돌라 수동작업으로 돌립니다.') + '</div>' +
      '<div class="d-flex align-items-center mt-3"><span class="text-orange small unsaved-slot" data-unsaved>' + (n ? '저장하지 않은 변경 ' + n + '칸' : '') + '</span><button type="button" class="btn ms-auto" data-testid="zone-save">저장</button></div></div>';
  }

  /* ================= 안전·알림 ================= */
  var safetyUI = { tab: 'all' };
  V.safety = function () {
    var alerts = api.getAlerts();
    var tabs = [['all', '전체'], ['weather', '기상'], ['robot', '로봇 이상'], ['comm', '통신']];
    var list = alerts.filter(function (a) { return safetyUI.tab === 'all' || a.type === safetyUI.tab; });
    var w = api.getWeather();
    var checks = api.getChecks();
    var listHtml = list.map(function (a) {
      return '<div class="list-group-item"><div class="row align-items-center"><div class="col-auto"><span class="avatar bg-' + (a.color === 'secondary' ? 'secondary' : a.color) + '-lt">' + icon(a.icon) + '</span></div>' +
        '<div class="col text-truncate"><div class="text-body text-truncate"><strong>' + esc(a.title) + '</strong> — ' + esc(a.body) + '</div><div class="text-secondary">' + esc(a.site) + ' · ' + esc(a.time) + '</div></div>' +
        '<div class="col-auto"><button type="button" class="btn btn-ghost-secondary btn-44" data-alert-detail="' + a.id + '" data-testid="alert-detail-btn" aria-label="' + esc(a.title) + ' 상세 보기">' + icon('chevron-right') + '</button></div>' +
        '<div class="col-auto" data-unread-slot="' + a.id + '">' + (a.unread ? '<span class="unread-dot" aria-label="읽지 않음"></span>' : '<span class="read-slot"></span>') + '</div></div></div>';
    }).join('');
    var pct = Math.min(100, w.wind / 20 * 100), lim = w.limit / 20 * 100;
    var body = '<div class="row row-cards">' +
      '<div class="col-lg-8"><div class="card"><div class="card-header"><ul class="nav nav-tabs card-header-tabs" role="tablist">' +
      tabs.map(function (t) { var n = t[0] === 'all' ? alerts.length : alerts.filter(function (a) { return a.type === t[0]; }).length; return '<li class="nav-item" role="presentation"><button type="button" class="nav-link' + (safetyUI.tab === t[0] ? ' active' : '') + '" role="tab" aria-selected="' + (safetyUI.tab === t[0]) + '" data-tab="' + t[0] + '">' + t[1] + ' <span class="badge bg-secondary-lt ms-2">' + n + '</span></button></li>'; }).join('') +
      '</ul><div class="card-actions"><button type="button" class="btn btn-ghost-primary" data-read-all>모두 읽음</button></div></div>' +
      '<div class="list-group list-group-flush alert-list" data-testid="alert-list">' + (listHtml || '<div class="list-group-item text-secondary">조건에 맞는 기록이 없습니다</div>') + '</div></div></div>' +
      '<div class="col-lg-4"><div class="row row-cards">' +
      '<div class="col-12"><div class="card"><div class="card-body"><div class="d-flex align-items-center mb-2"><h3 class="card-title m-0">기상 · ' + esc(w.place) + '</h3><span class="badge bg-red-lt ms-auto">' + icon('alert-triangle', 'icon-sm') + ' 작업 중지 권고</span></div>' +
      '<div class="d-flex align-items-baseline mb-2"><div class="h1 m-0 me-2">' + w.wind + ' m/s</div><div class="text-secondary">돌풍 ' + w.gust + ' m/s</div></div>' +
      '<div class="wind-meter mb-1" role="img" aria-label="풍속 ' + w.wind + ', 임계값 ' + w.limit + ' m/s 초과"><div class="fill" style="width:' + pct + '%"></div><div class="limit" style="left:' + lim + '%"></div></div>' +
      '<div class="d-flex text-secondary small"><span>0</span><span class="ms-auto me-auto">임계값 ' + w.limit + ' m/s(검정 선)</span><span>20</span></div>' +
      '<div class="text-secondary mt-2">강수 ' + w.rain + 'mm · 기온 ' + w.temp + '℃ · ' + w.updated + ' 갱신</div></div></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">안전점검 기록</h3><div class="card-actions"><span class="text-secondary">' + checks.length + '건</span></div></div><div class="list-group list-group-flush" data-testid="check-list">' +
      (checks.length ? checks.slice(0, 6).map(function (c, i) {
        return '<div class="list-group-item check-row' + (c.isNew && i === 0 ? ' is-new' : '') + '" data-testid="check-row"><div class="d-flex align-items-center mb-1"><span class="fw-medium">' + esc(c.site) + '</span><span class="badge bg-green-lt ms-2">' + icon('check', 'icon-sm') + ' 4/4 확인</span><span class="ms-auto text-secondary small">' + esc(c.date) + '</span></div>' +
          '<div data-field="action">' + esc(c.action) + '</div><div class="text-secondary small">담당 <span data-field="owner">' + esc(c.owner) + '</span> · ' + c.id + '</div></div>';
      }).join('') : '<div class="list-group-item text-secondary">조건에 맞는 기록이 없습니다</div>') + '</div></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">위험구역</h3></div><div class="list-group list-group-flush">' +
      api.getHazards().map(function (h) { return '<div class="list-group-item"><div class="d-flex"><span class="fw-medium">' + esc(h.name) + '</span><span class="badge ' + (h.level === '통제' ? 'bg-red-lt' : h.level === '수동' ? 'bg-orange-lt' : 'bg-yellow-lt') + ' ms-auto">' + h.level + '</span></div><div class="text-secondary small">' + esc(h.note) + '</div></div>'; }).join('') +
      '</div></div></div></div></div></div>';
    return {
      pretitle: '운영', title: '안전·알림',
      actions: '<button type="button" class="btn btn-primary" data-testid="new-check">' + icon('clipboard-check') + '점검 기록 작성</button>',
      body: body,
      mount: function (el) {
        el.addEventListener('click', function (e) {
          var tb = e.target.closest('[data-tab]'); if (tb) { safetyUI.tab = tb.dataset.tab; APP.render(); var nt = document.querySelector('[data-tab="' + safetyUI.tab + '"]'); if (nt) nt.focus(); return; }
          if (e.target.closest('[data-read-all]')) { api.markAlertsRead(); APP.render(); ui.toast('알림을 모두 읽음으로 표시했습니다'); return; }
          if (e.target.closest('[data-testid=new-check]')) openCheckModal();
        });
      }
    };
  };
  /* 알림 상세 창: 열면 읽음 처리(목록 점·상단 종 배지 갱신) */
  V.alertDetail = function (id) {
    var a = api.getAlert(id); if (!a) return;
    var w = api.getWeather();
    var rid = (a.title.match(/SR-0\d/) || a.body.match(/SR-0\d/) || [])[0];
    var r = rid ? api.getRobot(rid) : null;
    var TYPE = { weather: '기상', robot: '로봇 이상', comm: '통신' };
    var obs;
    if (a.type === 'weather') obs = '풍속 ' + w.wind + ' m/s · 돌풍 ' + w.gust + ' m/s (임계 ' + w.limit + ' / ' + w.gustLimit + ' m/s) · 강수 ' + w.rain + 'mm · ' + w.updated + ' 관측';
    else if (r) obs = api.STATUS[r.status].label + ' · 배터리 ' + (r.battery == null ? '—' : r.battery + '%') + ' · 모터 ' + (r.motorTemp == null ? '—' : r.motorTemp + '℃') + ' · ' + r.location;
    else obs = a.body;
    var robots = r ? [r] : api.getRobots().filter(function (x) { var b = api.getBuilding(x.building); return b && b.name === a.site; });
    var here = location.hash;
    var links = [];
    if (r) { links.push(['#/robots/' + r.id, 'robot', r.id + ' 로봇 관제']); links.push(['#/control/' + r.id, 'hand-finger', r.id + ' 원격 제어']); }
    else { links.push(['#/live', 'video', '실시간 관제']); if (robots[0]) links.push(['#/robots/' + robots[0].id, 'robot', robots[0].id + ' 로봇 관제']); }
    links.push(['#/safety', 'shield-check', '안전·알림']);
    links = links.filter(function (l) { return l[0] !== here; });
    var wasUnread = a.unread;
    api.markAlertRead(id);
    document.querySelectorAll('[data-unread-slot="' + id + '"]').forEach(function (n) { n.innerHTML = '<span class="read-slot"></span>'; });
    if (APP.refreshHeader) APP.refreshHeader();
    ui.modal({
      title: a.title, status: a.color === 'secondary' ? 'secondary' : a.color,
      body: '<div data-testid="alert-detail"><p class="mb-3">' + esc(a.body) + '</p><dl class="row mb-0">' +
        [['구분', TYPE[a.type] || a.type], ['관측값', esc(obs)], ['시각', esc(a.time) + ' (2026-12-07)'], ['현장', esc(a.site)], ['관련 로봇', robots.length ? robots.map(function (x) { return x.id; }).join(', ') : '없음'], ['상태', wasUnread ? '읽음으로 표시함' : '읽음']]
          .map(function (x) { return '<dt class="col-4 fw-normal text-secondary">' + x[0] + '</dt><dd class="col-8">' + x[1] + '</dd>'; }).join('') + '</dl></div>',
      footer: '<button type="button" class="btn me-auto" data-close>닫기</button>' + links.map(function (l, i) { return '<a href="' + l[0] + '" class="btn' + (i === 0 ? ' btn-primary' : '') + '">' + icon(l[1]) + esc(l[2]) + '</a>'; }).join('')
    });
  };

  function openCheckModal() {
    var items = api.CHECK_ITEMS.map(function (t, i) {
      return '<div class="d-flex align-items-center check-line" data-line="' + i + '"><label class="check44"><input type="checkbox" class="check44-input" data-testid="check-item" id="chk-' + i + '"><span class="check44-box" aria-hidden="true"></span></label><label for="chk-' + i + '" class="check-row-label flex-fill">' + esc(t) + '</label></div>';
    }).join('');
    ui.modal({
      title: '안전점검 기록 작성', status: 'primary',
      body: '<div class="mb-3"><label class="form-label" for="chk-site">현장</label><select class="form-select" id="chk-site"><option>한빛타워</option><option>세움센터</option><option>누리파크 오피스</option></select></div>' +
        '<fieldset class="mb-1"><legend class="form-label">점검 항목 <span class="text-secondary fw-normal">(4개 모두 확인)</span></legend><div class="check-items ps-1">' + items + '</div><div class="field-error" data-err="items"></div></fieldset>' +
        '<div class="mb-1"><label class="form-label" for="chk-action">조치사항</label><textarea class="form-control" id="chk-action" rows="3" data-testid="check-action" placeholder="예: 하부 통제구역 2m 확대"></textarea><div class="field-error" data-err="action"></div></div>' +
        '<div><label class="form-label" for="chk-owner">담당자</label><select class="form-select" id="chk-owner" data-testid="check-owner"><option value="">담당자 선택</option><option value="박현우">박현우 · 안전관리자</option><option value="이준호">이준호 · 현장 반장</option><option value="김서연">김서연 · 관제 운영자</option></select><div class="field-error" data-err="owner"></div></div>',
      footer: '<button type="button" class="btn me-auto" data-close>취소</button><button type="button" class="btn btn-primary" data-testid="check-save">' + icon('check') + '저장</button>',
      onMount: function (m) {
        m.querySelector('[data-testid=check-save]').addEventListener('click', function () {
          var boxes = [].slice.call(m.querySelectorAll('[data-testid=check-item]'));
          var action = m.querySelector('#chk-action'), owner = m.querySelector('#chk-owner');
          var ok = true;
          boxes.forEach(function (b) { b.closest('.check44').classList.toggle('is-invalid', !b.checked); });
          var miss = boxes.filter(function (b) { return !b.checked; }).length;
          m.querySelector('[data-err=items]').textContent = miss ? '모든 점검 항목을 확인해 주세요 (' + miss + '개 남음)' : '';
          if (miss) ok = false;
          var a = action.value.trim(); action.classList.toggle('is-invalid', !a); m.querySelector('[data-err=action]').textContent = a ? '' : '조치사항을 입력해 주세요'; if (!a) ok = false;
          owner.classList.toggle('is-invalid', !owner.value); m.querySelector('[data-err=owner]').textContent = owner.value ? '' : '담당자를 선택해 주세요'; if (!owner.value) ok = false;
          if (!ok) { var f = m.querySelector('.is-invalid input, .is-invalid, input:invalid'); var first = boxes.filter(function (b) { return !b.checked; })[0] || (!a ? action : owner); first.focus(); return; }
          api.saveCheck({ site: m.querySelector('#chk-site').value, action: a, owner: owner.value }).then(function () { ui.closeModal(); APP.render(); ui.toast('안전점검 기록을 저장했습니다'); });
        });
        m.addEventListener('change', function (e) { if (e.target.matches('[data-testid=check-item]') && e.target.checked) e.target.closest('.check44').classList.remove('is-invalid'); });
      }
    });
  }

  /* ================= 보고서 ================= */
  var reportUI = { kind: 'done' };
  var KIND = { done: '작업 완료', risk: '위험성평가', safety: '안전보고서' };
  V.reports = function () {
    var all = api.getReports();
    var rows = all.filter(function (r) { return r.kind === reportUI.kind; });
    var pending = api.getPendingReports();
    var body = '<div class="row row-cards"><div class="col-12">' +
      '<ul class="nav nav-tabs mb-3" role="tablist">' + Object.keys(KIND).map(function (k) { var n = all.filter(function (r) { return r.kind === k; }).length; return '<li class="nav-item" role="presentation"><button type="button" class="nav-link' + (reportUI.kind === k ? ' active' : '') + '" role="tab" aria-selected="' + (reportUI.kind === k) + '" data-kind="' + k + '">' + KIND[k] + ' <span class="badge bg-secondary-lt ms-2">' + n + '</span></button></li>'; }).join('') + '</ul>' +
      '<div class="card"><div class="card-body border-bottom"><h3 class="card-title mb-1">발행 이력 · ' + KIND[reportUI.kind] + '</h3><p class="text-secondary mb-0">발행한 보고서는 PDF로 보관됩니다. 발행 대기 ' + pending.length + '건: ' + pending.map(function (p) { return esc(p.title); }).join(', ') + '</p></div>' +
      '<div class="table-responsive"><table class="table card-table table-vcenter text-nowrap datatable"><thead><tr><th>번호</th><th>제목</th><th>현장</th><th>발행일</th><th>작성자</th><th>쪽수</th><th>상태</th><th class="w-1"><span class="visually-hidden">내려받기</span></th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (r) {
        return '<tr data-testid="report-row" data-report="' + r.id + '"' + (r.isNew ? ' class="table-active"' : '') + '><td class="text-secondary">' + r.id + '</td><td class="fw-medium">' + esc(r.title) + '</td><td class="text-secondary">' + esc(r.site) + '</td><td class="text-secondary">' + r.date + '</td><td class="text-secondary">' + esc(r.author) + '</td><td class="text-secondary">' + r.pages + '쪽</td><td><span class="badge bg-green-lt">' + icon('check', 'icon-sm') + ' ' + r.status + '</span></td>' +
          '<td>' + (r.id === 'R-1207-01' ? '<a class="btn btn-sm-44" href="assets/docs/R-1207-01.pdf" download="WALLNOVA_보고서_R-1207-01.pdf">' + icon('download') + 'PDF</a>' : '<button type="button" class="btn btn-ghost-secondary btn-sm-44" data-view-report="' + r.id + '" aria-label="' + r.id + ' 보기">' + icon('eye') + '보기</button>') + '</td></tr>';
      }).join('') : '<tr><td colspan="8" class="text-secondary text-center py-4">조건에 맞는 기록이 없습니다</td></tr>') +
      '</tbody></table></div></div></div></div>';
    return {
      pretitle: '작업 관리', title: '보고서',
      actions: '<a href="#/reports/new" class="btn btn-primary" data-testid="report-new">' + icon('file-report') + '보고서 작성</a>',
      body: body,
      mount: function (el) {
        el.addEventListener('click', function (e) {
          var k = e.target.closest('[data-kind]'); if (k) { reportUI.kind = k.dataset.kind; APP.render(); return; }
          var v = e.target.closest('[data-view-report]'); if (!v) return;
          var r = all.filter(function (x) { return x.id === v.dataset.viewReport; })[0];
          var tp = api.getSettings().template;
          var sec = { done: [['작업 범위', esc(r.site) + ' 외벽 청소 구역 전체'], ['완료 면적', '입면 구역 합계 기준'], ['투입 로봇', '배차 기록 기준'], ['중단 이력', '없음']], risk: [['평가 대상', esc(r.site) + ' 작업 구간'], ['주요 위험', '강풍 · 추락물 · 돌출 구조물'], ['조치', '하부 통제구역 · 풍속 임계 10 m/s · 수동작업 구역 지정']], safety: [['점검 기간', r.date + ' 기준 주간'], ['점검 항목', api.CHECK_ITEMS.join(', ')], ['특이사항', '없음']] }[r.kind];
          ui.modal({
            title: r.id + ' · ' + r.title, size: 'lg',
            body: '<div class="report-preview" data-testid="report-preview"><div class="text-secondary small mb-3">' + esc(tp.header) + '</div><h3 class="mb-1">' + esc(r.title) + '</h3><div class="text-secondary mb-3">' + esc(r.site) + ' · 발행 ' + r.date + ' · 작성 ' + esc(r.author) + ' · ' + r.pages + '쪽</div>' +
              '<table class="table table-transparent mb-3"><tbody>' + sec.map(function (x) { return '<tr><td class="w-25 fw-medium">' + x[0] + '</td><td>' + x[1] + '</td></tr>'; }).join('') + '</tbody></table>' +
              '<div class="row g-2">' + [tp.sign1, tp.sign2, tp.sign3].map(function (sg) { return '<div class="col-4"><div class="sign-box">' + esc(sg) + '</div></div>'; }).join('') + '</div></div>',
            footer: '<button type="button" class="btn me-auto" data-close>닫기</button><span class="text-secondary small">발행본 ' + r.pages + '쪽 · 보관됨</span>'
          });
        });
      }
    };
  };
  V.reportNew = function () {
    var zs = api.zoneSummary();
    var b = api.getBuilding('hanbit');
    var body = '<div class="card card-lg"><div class="card-body" data-testid="report-doc">' +
      '<div class="row"><div class="col-6"><p class="h3">작성</p><address>월노바 WALLNOVA 관제실<br>서울 성동구 성수이로 (가상 주소)<br>관제 운영자 김서연<br>ops@wallnova.example</address></div>' +
      '<div class="col-6 text-end"><p class="h3">고객</p><address>' + esc(b.customer) + '<br>' + esc(b.name) + ' 시설팀<br>' + esc(b.addr) + '<br>오세진 시설팀장</address></div>' +
      '<div class="col-12 my-5"><h1>작업 완료 보고서 R-1207-01</h1><div class="text-secondary">한빛타워 외벽 정기 청소(2차) · 동측 입면 · 2026-12-07</div></div></div>' +
      '<table class="table table-transparent table-responsive mb-4"><thead><tr><th>항목</th><th>내용</th></tr></thead><tbody>' +
      '<tr><td class="w-25 fw-medium">작업 기간</td><td>2026-12-01 ~ 2026-12-07(진행 중, 7일차)</td></tr>' +
      '<tr><td class="fw-medium">투입 로봇</td><td>SR-03(주 작업), SR-05(저층부·대기)</td></tr>' +
      '<tr><td class="fw-medium">완료 면적</td><td><strong>' + ui.num(zs.done) + '㎡</strong> / ' + ui.num(zs.total) + '㎡ (진행률 ' + zs.pct + '%)</td></tr>' +
      '<tr><td class="fw-medium">수동작업 구역</td><td>' + zs.manual + '칸 — 돌출 차양·외부 피난 계단·로비 캐노피(곤돌라 작업으로 전환)</td></tr>' +
      '<tr><td class="fw-medium">중단 이력</td><td>14:37 풍속 12.4 m/s(임계 10 m/s) 작업 중지 권고</td></tr></tbody></table>' +
      '<p class="h3">구역 요약</p><table class="table table-transparent mb-4"><thead><tr><th>층 범위</th><th class="text-center">구간</th><th class="text-end">면적</th><th class="text-end">상태</th></tr></thead><tbody>' +
      '<tr><td>19~32층</td><td class="text-center">A~F</td><td class="text-end">925㎡</td><td class="text-end">완료</td></tr>' +
      '<tr><td>17~18층</td><td class="text-center">A~B 완료 · C 진행</td><td class="text-end">45㎡</td><td class="text-end">진행 중</td></tr>' +
      '<tr><td>1~4층(저층부)</td><td class="text-center">A~F</td><td class="text-end">270㎡</td><td class="text-end">완료</td></tr>' +
      '<tr><td class="fw-medium" colspan="2">합계</td><td class="text-end fw-medium">' + ui.num(zs.done) + '㎡</td><td></td></tr></tbody></table>' +
      '<p class="h3">현장 사진</p><div class="row g-3 mb-4"><div class="col-6"><img class="doc-photo" src="' + ui.img('cam-sr03-front') + '" alt="SR-03 전방 카메라로 본 청소 중 유리 외벽"><div class="text-secondary small mt-1">사진 1. SR-03 전방 카메라(14:21)</div></div><div class="col-6"><img class="doc-photo" src="' + ui.img('site-p06-brush') + '" alt="유리를 닦는 로봇 브러시 근접 사진"><div class="text-secondary small mt-1">사진 2. 브러시 상태 점검(12/6)</div></div></div>' +
      '<p class="h3">위험성평가 요약</p><ul class="mb-4"><li>강풍: 풍속 10 m/s 이상 시 자동 경고·작업 중지 권고 → 14:37 발생, 운영자 일시정지</li><li>추락물: 하부 통제구역 반경 6m 설정, 안전점검 4개 항목 확인(C-1207-01)</li><li>장비: SR-04 모터 과열은 세움센터 현장 — 이 보고서 범위 밖</li></ul>' +
      '<div class="row g-3"><div class="col-4"><div class="sign-box">작성 김서연</div></div><div class="col-4"><div class="sign-box">검토 박현우(안전관리자)</div></div><div class="col-4"><div class="sign-box">확인 고객 서명</div></div></div>' +
      '<p class="text-secondary text-center mt-5 mb-0">본 보고서는 WALLNOVA 관제 플랫폼에서 자동 작성되었습니다.</p>' +
      '</div></div>';
    return {
      pretitle: '작업 관리 › 보고서', title: '작업 완료 보고서 미리보기',
      actions: '<a href="#/reports" class="btn">' + icon('arrow-left') + '돌아가기</a><button type="button" class="btn btn-primary" data-testid="report-issue">' + icon('download') + '발행·PDF 내려받기</button>',
      body: body,
      mount: function (el) {
        el.querySelector('[data-testid=report-issue]').addEventListener('click', function (e) {
          var btn = e.currentTarget; btn.disabled = true;
          api.issueReport().then(function (r) {
            ui.downloadFile('assets/docs/R-1207-01.pdf', 'WALLNOVA_보고서_R-1207-01.pdf');
            reportUI.kind = 'done';
            location.hash = '#/reports';
            setTimeout(function () { ui.toast('보고서 ' + r.id + '를 발행하고 PDF를 내려받았습니다'); }, 50);
          });
        });
      }
    };
  };

  /* ================= 로그인 ================= */
  V.login = {
    render: function () {
      return '<div class="page page-center"><div class="container container-tight py-4">' +
        '<div class="text-center mb-4"><a href="#/login" class="navbar-brand navbar-brand-autodark brand-link" aria-label="WALLNOVA 관제">' + APP.brand() + '</a></div>' +
        '<div class="card card-md login-card" data-testid="login-card"><div class="card-body"><h2 class="h2 text-center mb-4" data-testid="page-title">계정에 로그인</h2>' +
        '<form autocomplete="off" novalidate data-login><div class="mb-3"><label class="form-label" for="login-id">아이디</label><input type="text" class="form-control" id="login-id" value="seoyeon.kim" placeholder="아이디"><div class="field-error" data-err="id"></div></div>' +
        '<div class="mb-2"><label class="form-label" for="login-pw">비밀번호<span class="form-label-description"><button type="button" class="btn-link-plain btn-text-44 text-secondary" data-pw-find>비밀번호 찾기</button></span></label>' +
        '<div class="input-group input-group-flat"><input type="password" class="form-control" id="login-pw" value="demo-0000" placeholder="비밀번호" autocomplete="off"><span class="input-group-text p-0"><button type="button" class="btn-link-plain btn-44 text-secondary" data-pw-toggle aria-label="비밀번호 보기" aria-pressed="false">' + icon('eye') + '</button></span></div><div class="field-error" data-err="pw"></div></div>' +
        '<div class="mb-2 d-flex align-items-center"><label class="check44 ms-0"><input type="checkbox" class="check44-input" id="login-keep" checked><span class="check44-box" aria-hidden="true"></span></label><label for="login-keep" class="check-row-label ps-1">이 기기에서 로그인 유지</label></div>' +
        '<div class="form-footer"><button type="submit" class="btn btn-primary w-100" data-testid="login-submit">로그인</button></div></form>' +
        '</div></div>' +
        '<div class="text-center text-secondary mt-3">계정은 관리자가 초대합니다. 문의: 관제실 운영지원</div>' +
        '<div class="text-center text-secondary small mt-4">© 2026 월노바 WALLNOVA(가상 브랜드) · 시연용 프로토타입 · 샘플 데이터</div>' +
        '</div></div>';
    },
    mount: function (el) {
      var f = el.querySelector('[data-login]');
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var id = f.querySelector('#login-id'), pw = f.querySelector('#login-pw');
        var okId = !!id.value.trim(), okPw = !!pw.value;
        id.classList.toggle('is-invalid', !okId); pw.classList.toggle('is-invalid', !okPw);
        f.querySelector('[data-err=id]').textContent = okId ? '' : '아이디를 입력해 주세요';
        f.querySelector('[data-err=pw]').textContent = okPw ? '' : '비밀번호를 입력해 주세요';
        if (!okId || !okPw) { (okId ? pw : id).focus(); return; }
        api.login(id.value.trim()); location.hash = '#/dashboard';
      });
      el.querySelector('[data-pw-find]').addEventListener('click', function () {
        ui.modal({
          title: '비밀번호 찾기', status: 'primary', size: 'sm',
          body: '<p class="text-secondary">아이디를 입력하면 등록된 메일로 재설정 링크를 보냅니다.</p><label class="form-label" for="pf-id">아이디</label><input class="form-control" id="pf-id" value="' + esc(el.querySelector('#login-id').value) + '"><div class="field-error" data-err="pf"></div>',
          footer: '<button type="button" class="btn me-auto" data-close>취소</button><button type="button" class="btn btn-primary" data-ok data-testid="pw-find-send">' + icon('send') + '링크 보내기</button>',
          onMount: function (m) {
            m.querySelector('[data-ok]').addEventListener('click', function () {
              var v = ui.require(m, '#pf-id', 'pf', '아이디를 입력해 주세요'); if (!v) { m.querySelector('#pf-id').focus(); return; }
              ui.closeModal(); ui.toast(v.slice(0, 2) + '***@wallnova.example 로 재설정 링크를 보냈습니다');
            });
          }
        });
      });
      el.querySelector('[data-pw-toggle]').addEventListener('click', function (e) {
        var b = e.currentTarget, pw = el.querySelector('#login-pw'), show = pw.type === 'password';
        pw.type = show ? 'text' : 'password'; b.setAttribute('aria-pressed', show ? 'true' : 'false'); b.setAttribute('aria-label', show ? '비밀번호 숨기기' : '비밀번호 보기'); b.innerHTML = icon(show ? 'eye-off' : 'eye');
      });
    }
  };

  /* ================= 없는 화면 ================= */
  V.notFound = function () {
    return { pretitle: '', title: '찾을 수 없는 화면', body: '<div class="empty"><div class="empty-header">404</div><p class="empty-title">찾을 수 없는 화면입니다</p><p class="empty-subtitle text-secondary">주소가 바뀌었거나 아직 없는 화면입니다.</p><div class="empty-action"><a href="#/dashboard" class="btn btn-primary">' + icon('arrow-left') + '대시보드로</a></div></div>' };
  };
})(window);
