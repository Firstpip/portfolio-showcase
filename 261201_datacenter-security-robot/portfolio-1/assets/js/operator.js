/* 관제 운영자 화면 index.html — 메뉴 12개 + 이벤트 상세. 원본 섹션 대응: plan.md '원본 섹션 → 데모 섹션' */
(function (root) {
  'use strict';
  var DB = root.DB, App = root.App, icon = root.icon, Charts = root.Charts, Floor = root.Floor, esc = App.esc;
  var S = function () { return DB.state(); };
  var me = function () { return DB.session(); };
  var wrap = function (screen, inner) { return '<div class="container-xl" data-testid="page-container"><main data-screen="' + screen + '">' + inner + '</main></div>'; };
  function count(st) { return S().robots.filter(function (r) { return st.indexOf(r.state) >= 0; }).length; }
  function evProgress(e) { return e.state === 'resolved' ? 100 : e.state === 'dispatched' ? 60 : 20; }

  /* =========================================================== 관제 현황(메뉴 '관제 현황', 경로 #/ — 이전 이름 '관제 홈') */
  var homeUi = { period: '24h', cam: { robot: 'R-02', mode: 'rgb' }, q: '', page: 1 };
  function camSrc(robotId, mode) {
    var r = DB.robot(robotId);
    if (r.state === 'charging') return { ph: '충전 중 — 카메라 대기', ic: 'bolt' };
    if (r.state === 'offline') return { ph: '오프라인 · ' + r.lastSeen + ' 마지막 수신', ic: 'wifi' };
    if (r.id === 'R-05') return { src: App.img('cam-rgb-aisle-c'), cls: 'gray', note: '라이다 이상 · 마지막 프레임' };
    if (r.id === 'R-02') return { src: App.img(mode === 'rgb' ? 'cam-rgb-aisle-c' : 'cam-thermal-aisle-c') };
    if (r.id === 'R-03') return { src: App.img(mode === 'rgb' ? 'cam-rgb-aisle-a' : 'cam-thermal-aisle-a'), cls: 'mirror' };
    return { src: App.img(mode === 'rgb' ? 'cam-rgb-aisle-a' : 'cam-thermal-aisle-a') };
  }
  function videoFrame(robotId, mode, big) {
    var c = camSrc(robotId, mode);
    if (c.ph) return '<div class="video-frame"><div class="video-placeholder"><div>' + icon(c.ic) + '<div>' + esc(c.ph) + '</div></div></div></div>';
    return '<div class="video-frame"><img src="' + c.src + '" class="' + (c.cls || '') + '" alt="' + robotId + ' ' + (mode === 'rgb' ? 'RGB' : '열화상') + ' 카메라 영상(샘플 정지 이미지)">' +
      '<div class="video-top"><span class="live-badge"><i></i>LIVE</span><span>' + robotId + ' · ' + (mode === 'rgb' ? 'RGB' : '열화상') + '</span><span class="ms-auto tnum" data-live="clock">' + DB.nowS() + '</span></div>' +
      (c.note ? '<div class="img-caption">' + esc(c.note) + '</div>' : '') + '</div>';
  }
  function home() {
    var s = S(), u = me(), open = DB.openEvents(), f = DB.focusEvent();
    var online = s.robots.filter(function (r) { return r.state !== 'offline'; }).length;
    var resolved = s.events.filter(function (e) { return e.state === 'resolved'; }).length;
    var nNew = open.filter(function (e) { return e.state === 'new'; }).length, nDisp = open.length - nNew;
    var p = homeUi.period === '24h';
    var ddPeriod = function (id) {
      return '<div class="dropdown"><button type="button" class="btn-inline" data-dd="pd-' + id + '" aria-expanded="false">' + (p ? '최근 24시간' : '최근 7일') + icon('chevDown', 'icon-sm') + '</button>' +
        '<div class="dropdown-menu" id="pd-' + id + '"><button type="button" class="dropdown-item" data-period="24h">' + (p ? icon('check') : '<span style="width:20px"></span>') + '최근 24시간</button><button type="button" class="dropdown-item" data-period="7d">' + (!p ? icon('check') : '<span style="width:20px"></span>') + '최근 7일</button></div></div>';
    };
    var h = App.pageHeader({ pretitle: '판교 제1센터 · 실시간 관제', title: '관제 현황',
      actions: '<a class="btn hide-sm" href="#/floor">' + icon('map') + '평면도 열기</a><a class="btn btn-primary" data-testid="page-primary-btn" href="' + (f ? '#/events/' + f.id : '#/events') + '">' + icon('alert') + '이벤트 대응</a>' });
    var b = '<div class="page-body">';
    // 1줄
    b += '<div class="row">' +
      '<div class="col-6"><div class="card summary-card" data-testid="home-summary"><div class="card-body"><div class="sum-text">' +
      '<div class="sum-title">' + esc(u.name) + '님, 미조치 이벤트 <span class="num" data-testid="open-events-count">' + open.length + '</span>건</div>' +
      '<p class="sum-desc">' + (open.length ? '접수 ' + nNew + '건 · 대응 출동 ' + nDisp + '건이 진행 중입니다.' + (f ? ' 먼저 볼 이벤트: ' + esc(f.loc) + ' ' + esc(f.type) + '.' : '') : '모든 이벤트가 조치 완료되었습니다.') + '</p>' +
      '<div class="sum-metrics"><div><div class="subheader">오늘 조치 완료</div><div class="d-flex ai-b mt-1"><span class="fw-600" style="font-size:16px">' + resolved + ' / ' + s.events.length + '건</span><span class="trend text-success">' + Math.round(resolved / s.events.length * 100) + '%</span></div><div class="progress"><div class="progress-bar bg-success" style="width:' + Math.round(resolved / s.events.length * 100) + '%"></div></div></div>' +
      '<div><div class="subheader">평균 대응시간</div><div class="d-flex ai-b mt-1"><span class="fw-600" style="font-size:16px">6분 40초</span><span class="trend text-success">' + icon('arrowDown') + '12%</span></div><div class="progress"><div class="progress-bar" style="width:67%"></div></div></div></div>' +
      '</div><img class="sum-img" src="' + App.img('hero-robot-aisle') + '" alt="데이터센터 통로에 선 순찰 로봇"></div></div></div>' +
      '<div class="col-3"><div class="card" data-testid="home-kpi-robots"><div class="card-body" style="display:flex;flex-direction:column">' +
      '<div class="subheader">가동 로봇</div><div class="d-flex ai-b"><div class="h1">' + online + ' / ' + s.robots.length + '대</div><span class="trend text-danger">' + (s.robots.length - online) + '대 오프라인</span></div>' +
      '<div class="mt-1">지난 24시간 평균 5.2대 가동</div><div class="kpi-chart">' + Charts.line([5.4, 5.8, 5.6, 6, 5.7, 5.2, 5.5, 5.9, 5.6, 5.1, 5.3, 5.8, 5.5, 4.9, 5.2, 5.6, 5.4, 5, 5.3, 5.1, 4.8, 5, 5.2, 5], 300, 90, { area: true, min: 3, max: 6.5, pad: 2 }) + '</div></div></div></div>' +
      '<div class="col-3"><div class="card"><div class="card-body"><div class="subheader">오늘 순찰 완료율</div><div class="d-flex ai-b"><div class="h1">18 / 25회</div><span class="trend text-success">+3' + icon('arrowUp') + '</span></div>' +
      '<div class="gauge">' + Charts.gauge(72) + '<div class="g-label"><span class="subheader">순찰 완료</span><b>72%</b></div></div></div></div></div></div>';
    // 2줄
    var ev24 = p ? 7 : 41;
    b += '<div class="row stat-row2" id="home-row2">' +
      '<div class="col-3"><div class="card" data-testid="home-stat-events"><div class="card-body"><div class="mini-head"><div class="subheader">' + (p ? '24시간' : '7일') + ' 이벤트</div>' + ddPeriod('a') + '</div>' +
      '<div class="d-flex ai-b"><div class="h1">' + ev24 + '건</div><span class="trend text-danger">' + (p ? '+2' : '+5') + icon('arrowUp') + '</span></div>' +
      '<div class="sparkbars">' + Charts.bars(p ? [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 2, 1, 0, 1] : [6, 4, 7, 5, 8, 4, 7], 270, 36, { color: '#066FD1' }) + '</div></div></div></div>' +
      '<div class="col-3"><div class="card"><div class="card-body"><div class="mini-head"><div class="subheader">평균 대응시간</div>' + ddPeriod('b') + '</div>' +
      '<div class="d-flex ai-b"><div class="h1">' + (p ? '6:40' : '7:12') + '</div><span class="trend text-success">' + (p ? '-12%' : '-4%') + icon('arrowDown') + '</span></div>' +
      '<div class="sparkline">' + Charts.line(p ? [9, 8, 8.5, 7, 7.5, 6, 6.8, 6.2, 6.6] : [8.1, 7.9, 7.6, 7.4, 7.5, 7.2, 7.2], 270, 40, { color: '#066FD1', area: true }) + '</div></div></div></div>' +
      '<div class="col-3"><div class="card"><div class="card-body"><div class="mini-head"><div class="subheader">순찰 커버리지</div>' + ddPeriod('c') + '</div>' +
      '<div class="h1">' + (p ? '86%' : '84%') + '</div><div style="margin-top:auto"><div class="d-flex mb-2"><span>사각지대 2곳</span><span class="ms-auto text-success fw-500">' + (p ? '+2%' : '+1%') + '</span></div><div class="progress"><div class="progress-bar" style="width:' + (p ? 86 : 84) + '%"></div></div></div></div></div></div>' +
      '<div class="col-3"><div class="card"><div class="card-body"><div class="mini-head"><div class="subheader">통신 지연</div>' + ddPeriod('d') + '</div>' +
      '<div class="d-flex ai-b"><div class="h1">' + (p ? '120ms' : '128ms') + '</div><span class="trend text-secondary" style="font-size:14px">평균</span></div>' +
      '<div class="sparkbars">' + Charts.bars(p ? [110, 105, 98, 120, 140, 118, 112, 160, 130, 108, 115, 122, 119, 125, 117, 110, 99, 134, 128, 111] : [118, 125, 131, 122, 140, 126, 128], 270, 36, { color: '#1877BD' }) + '</div></div></div></div></div>';
    // 3줄
    var sc = function (bg, ic, title, sub) { return '<div class="col-3"><div class="card"><button type="button" class="state-card" data-scroll="robot-table">' + '<span class="avatar-square" style="background:' + bg + '">' + icon(ic) + '</span><span><span class="sc-title">' + title + '</span><span class="sc-sub">' + sub + '</span></span></button></div></div>'; };
    var ids = function (st) { return s.robots.filter(function (r) { return st.indexOf(r.state) >= 0; }).map(function (r) { return r.id; }).join(' · ') || '없음'; };
    b += '<div class="row">' + sc('var(--success)', 'route', '순찰 중 ' + count(['patrol', 'moving']) + '대', ids(['patrol', 'moving'])) +
      sc('var(--warning)', 'bolt', '충전 ' + count(['charging']) + '대', s.robots.filter(function (r) { return r.state === 'charging'; }).map(function (r) { return r.id + ' · ' + r.battery + '%'; }).join(' · ') || '없음') +
      sc('var(--orange)', 'send', '대응 출동 ' + count(['dispatched']) + '대', count(['dispatched']) ? ids(['dispatched']) : '출동 지시 없음') +
      sc('var(--danger)', 'alertCircle', '오류·오프라인 ' + count(['error', 'offline', 'estop']) + '대', 'R-05 라이다 · R-06 통신') + '</div>';
    // 4줄
    b += '<div class="row"><div class="col-6"><div class="card"><div class="card-header borderless"><h3 class="card-title">시간대별 이벤트</h3><div class="legend"><span><i style="background:#066FD1"></i>보안</span><span><i style="background:#1877BD;opacity:.55"></i>시설</span><span><i style="background:#008424"></i>로봇</span></div></div>' +
      '<div class="card-body">' + Charts.stacked(['00', '02', '04', '06', '08', '10', '12', '14', '16', '18', '20', '22'], [
        { color: '#066FD1', vals: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0] }, { color: 'rgba(24,119,189,.55)', vals: [0, 1, 0, 1, 1, 0, 2, 1, 0, 0, 0, 0] }, { color: '#008424', vals: [1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0] }], 596, 420, { max: 4 }) + '</div></div></div>' +
      '<div class="col-6"><div class="card"><div class="card-header borderless"><h3 class="card-title">층 평면도 · 2F 전산실</h3><a class="btn-inline link" href="#/floor">크게 보기' + icon('chevRight', 'icon-sm') + '</a></div>' +
      '<div class="card-body" style="padding-top:12px">' + Floor.svg({ floor: '2F', layers: { route: true }, mini: true }) + Floor.miniLegend({ floor: '2F', route: true }) + '</div></div></div></div>';
    // 5줄
    var batt = s.robots.map(function (r) { return '<div title="' + r.id + ' ' + r.battery + '%" style="flex:' + r.battery + ';background:' + (r.battery < 30 ? 'var(--danger)' : r.battery < 60 ? 'var(--yellow)' : 'var(--success)') + ';opacity:' + (r.state === 'offline' ? .4 : 1) + '"></div>'; }).join('');
    var feed = [];
    open.forEach(function (e) { feed.push({ ic: e.icon, col: e.risk === 'critical' ? 'danger' : e.risk === 'high' ? 'orange' : 'warning', t: e.type + ' · ' + e.loc, sub: e.id + ' · ' + DB.RISK[e.risk].label + ' · ' + DB.EV_STATE[e.state], time: e.time, href: '#/events/' + e.id }); });
    feed.push({ ic: 'wifi', col: 'gray', t: 'R-06 통신 장애', sub: '1F 전력실 · 마지막 수신 12분 전', time: '14:41', href: '#/control?robot=R-06' });
    feed.push({ ic: 'robot', col: 'danger', t: 'R-05 라이다 이상', sub: '1F 배터리실 앞 · 장치 경고', time: '14:12', href: '#/control?robot=R-05' });
    s.events.filter(function (e) { return e.state === 'resolved'; }).slice(0, 2).forEach(function (e) { feed.push({ ic: 'circleCheck', col: 'success', t: e.type + ' 조치 완료', sub: e.id + ' · ' + e.loc, time: e.resolvedAt || e.time, href: '#/events/' + e.id }); });
    feed = feed.slice(0, 6);
    var colMap = { danger: ['var(--danger-lt)', 'var(--danger)'], orange: ['var(--orange-lt)', 'var(--orange)'], warning: ['var(--warning-lt)', 'var(--warning)'], gray: ['var(--gray-lt)', 'var(--secondary-text)'], success: ['var(--success-lt)', 'var(--success)'] };
    var recent = [];
    s.events.forEach(function (e) { e.history.forEach(function (h) { if (/조치 완료|출동 지시/.test(h.text) && !/시스템/.test(h.who)) recent.push({ who: h.who, text: h.text, t: h.t, id: e.id }); }); });
    recent.sort(function (a, b) { return a.t < b.t ? 1 : -1; });
    var av = { '김도윤': 'avatar-01', '이서연': 'avatar-02', '박지훈': 'avatar-03', '최유나': 'avatar-04', '한지민': 'avatar-06' };
    b += '<div class="row"><div class="col-6"><div class="card"><div class="card-body"><h3 class="card-title">배터리 현황</h3><div class="text-muted mt-1 mb-2">로봇 6대 · 평균 ' + Math.round(s.robots.reduce(function (a, r) { return a + r.battery; }, 0) / 6) + '% · 30% 미만 1대</div>' +
      '<div class="d-flex" style="height:8px;border-radius:4px;overflow:hidden;gap:2px">' + batt + '</div>' +
      '<div class="legend mt-2" style="font-size:12.25px"><span><i style="background:var(--success)"></i>60% 이상</span><span><i style="background:var(--yellow)"></i>30~59%</span><span><i style="background:var(--danger)"></i>30% 미만</span></div></div>' +
      '<div class="card-body" style="padding-top:0"><h3 class="card-title mb-2">실시간 알림</h3><div>' + feed.map(function (x) {
        var c = colMap[x.col]; return '<a class="activity-link" href="' + x.href + '" style="text-decoration:none;color:inherit"><span class="avatar" style="background:' + c[0] + ';color:' + c[1] + '">' + icon(x.ic, 'icon-sm') + '</span><span style="min-width:0"><span class="d-block fw-500" style="display:block">' + esc(x.t) + '</span><span class="text-secondary" style="display:block">' + esc(x.sub) + '</span></span><span class="text-secondary tnum">' + x.time + '</span></a>';
      }).join('') + '</div></div></div></div>' +
      '<div class="col-6"><div class="card"><div class="card-body"><h3 class="card-title">이벤트 대응 추이</h3><div class="text-muted mt-1">최근 14일 평균 대응시간(분) · 점선은 목표 10분</div>' +
      Charts.axisLine(['11/23', '', '11/25', '', '11/27', '', '11/29', '', '12/1', '', '12/3', '', '12/5', ''], [{ color: '#066FD1', vals: [9.2, 8.8, 9.6, 8.1, 7.9, 8.4, 7.2, 7.6, 7.0, 6.9, 7.4, 6.5, 6.8, 6.7] }, { color: '#9AA4AE', dash: true, vals: [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10] }], 596, 170, { min: 0, max: 12 }) + '</div>' +
      '<div class="table-responsive"><table class="table"><thead><tr><th>처리자</th><th>조치</th><th>이벤트</th><th>시각</th></tr></thead><tbody>' + recent.slice(0, 5).map(function (r) {
        return '<tr><td><span class="d-flex ai-c gap-2"><img class="avatar avatar-sm" src="' + App.img(av[r.who] || 'avatar-06') + '" alt="">' + esc(r.who) + '</span></td><td class="td-truncate" style="max-width:200px">' + esc(r.text) + '</td><td class="nowrap">' + r.id.slice(3) + '</td><td class="text-muted tnum">' + r.t.slice(0, 5) + '</td></tr>';
      }).join('') + '</tbody></table></div></div></div></div>';
    // 6줄 중요 경고 배너
    if (f) {
      var isB07 = f.id === 'EV-1206-014';
      b += '<div class="row"><div class="col-12"><div class="card alert-banner warn" data-testid="alert-banner"><div class="card-body"><span class="ab-icon">' + icon(f.icon) + '</span>' +
        '<div><div class="d-flex ai-c gap-2 mb-2">' + App.riskBadge(f.risk) + '<span class="text-muted">' + f.id + ' · ' + DB.EV_STATE[f.state] + ' · ' + f.time + '</span></div>' +
        '<div class="ab-title">' + esc(f.loc) + (isB07 ? ' 74.2℃' : '') + ' — ' + esc(f.type) + '(' + DB.RISK[f.risk].label + ')</div>' +
        '<p class="ab-desc">' + esc(f.detector) + ' · 측정 ' + esc(f.value) + ' / 기준 ' + esc(f.threshold) + '. 가까운 로봇에 대응 출동을 지시하고 조치를 기록하세요.</p>' +
        '<a class="btn btn-primary" href="#/events/' + f.id + '" data-testid="alert-banner-cta">' + icon('eye') + '이벤트 보기</a></div>' +
        '<div class="ab-thumb"><img src="' + App.img(f.img) + '" alt="' + esc(f.loc) + ' 스냅샷"><div class="img-caption">' + esc(f.detector.split(' ·')[0]) + ' · ' + f.time + '</div></div></div></div></div></div>';
    } else {
      b += '<div class="row"><div class="col-12"><div class="card alert-banner ok" data-testid="alert-banner"><div class="card-body" style="grid-template-columns:auto 1fr"><span class="ab-icon">' + icon('circleCheck') + '</span><div><div class="ab-title">현재 미조치 경고 없음</div><p class="ab-desc" style="margin-bottom:0">모든 보안·시설 이벤트가 조치 완료되었습니다. 로봇 순찰은 계속 진행 중입니다.</p></div></div></div></div></div>';
    }
    // 7줄 로봇 현황 + 실시간 영상
    var cam = homeUi.cam;
    b += '<div class="row"><div class="col-8"><div class="card" id="robot-table"><div class="card-header"><h3 class="card-title">로봇 현황</h3><span class="text-muted">6대 · 5초마다 갱신</span></div>' +
      '<div class="table-responsive"><table class="table" data-testid="robot-table"><thead><tr><th>로봇</th><th>상태</th><th>배터리</th><th>위치</th><th>통신</th><th>장치 경고</th><th>배터리 추이</th></tr></thead><tbody>' +
      s.robots.map(function (r) {
        return '<tr class="row-link" tabindex="0" role="link" data-testid="robot-row" data-id="' + r.id + '" data-href="#/control?robot=' + r.id + '" aria-label="' + r.id + ' 원격 제어 열기">' +
          '<td class="nowrap"><span class="fw-500">' + r.id + '</span> <span class="text-muted">' + r.name + '</span></td><td>' + App.robotState(r, true) + '</td>' +
          '<td><div class="d-flex ai-c gap-2"><span class="tnum" data-live="batt-' + r.id + '" style="min-width:34px">' + r.battery + '%</span><div class="progress" style="width:56px"><div class="progress-bar ' + (r.battery < 30 ? 'bg-danger-solid' : r.battery < 60 ? 'bg-yellow' : 'bg-success') + '" style="width:' + r.battery + '%"></div></div></div></td>' +
          '<td class="nowrap">' + r.loc + '</td><td class="nowrap tnum">' + (r.state === 'offline' ? '<span class="text-danger">끊김 · ' + r.lastSeen + '</span>' : '<span data-live="seen-' + r.id + '">' + r.latency + 'ms</span>') + '</td>' +
          '<td>' + (r.warn ? '<span class="badge bg-danger-lt">' + icon('alertCircle') + esc(r.warn) + '</span>' : '<span class="text-muted">없음</span>') + '</td>' +
          '<td style="width:96px">' + Charts.line(r.spark, 80, 24, { color: r.battery < 30 ? '#D33637' : '#066FD1', sw: 1.5, min: 0, max: 100 }) + '</td></tr>';
      }).join('') + '</tbody></table></div></div></div>' +
      '<div class="col-4"><div class="card" style="height:100%"><div class="card-header"><h3 class="card-title">실시간 영상</h3><div class="btn-group" role="group" aria-label="카메라 종류">' +
      '<button type="button" class="btn btn-sm" data-cam-mode="rgb" aria-pressed="' + (cam.mode === 'rgb') + '">RGB</button><button type="button" class="btn btn-sm" data-cam-mode="thermal" aria-pressed="' + (cam.mode === 'thermal') + '">열화상</button></div></div>' +
      '<div class="card-body">' + videoFrame(cam.robot, cam.mode) +
      '<div class="d-flex ai-c gap-2 mt-3"><label class="sr-only" for="home-cam-robot">영상 로봇 선택</label><select class="form-select" id="home-cam-robot" style="flex:1">' +
      s.robots.map(function (r) { return '<option value="' + r.id + '"' + (r.id === cam.robot ? ' selected' : '') + '>' + r.id + ' ' + r.name + ' · ' + DB.ROBOT_STATE[r.state].label + '</option>'; }).join('') + '</select>' +
      '<a class="btn" href="#/control?robot=' + cam.robot + '">' + icon('steering') + '원격 제어</a></div>' +
      '<p class="text-secondary mt-2">샘플 정지 이미지 · 실제 스트리밍은 구축 범위</p></div></div></div></div>';
    // 8줄
    var cov = [['2F A열', 96], ['2F B열', 92], ['2F C열', 88], ['2F D열', 81], ['2F 출입구 C', 74], ['1F 전력실', 64], ['1F 배터리실', 52]];
    var tasks = [['02:00', '경로 A · 2F A·B열', 'R-01', 'done'], ['06:00', '경로 C · 1F 전력·배터리실', 'R-04', 'done'], ['10:00', '경로 B · 2F C·D열', 'R-02', 'done'], ['14:00', '경로 B · 2F C·D열', 'R-02', 'now'], ['18:00', '경로 A · 2F A·B열', 'R-01', 'todo'], ['22:00', '경로 D · 출입구·외곽', 'R-03', 'todo']];
    b += '<div class="row"><div class="col-5"><div class="card"><div class="card-header borderless"><h3 class="card-title">구역별 순찰 커버리지</h3><span class="text-muted">오늘</span></div><div class="card-body"><div class="bar-list">' +
      cov.map(function (c) { return '<div class="bar-row"><div class="bar-fill"><i style="width:' + c[1] + '%"></i><span>' + c[0] + '</span></div><b>' + c[1] + '%</b></div>'; }).join('') + '</div></div></div></div>' +
      '<div class="col-7"><div class="card"><div class="card-header borderless"><h3 class="card-title">오늘 순찰 일정</h3><a class="btn-inline link" href="#/patrol">일정 보기' + icon('chevRight', 'icon-sm') + '</a></div><div class="card-body"><ul class="task-list">' +
      tasks.map(function (t) {
        return '<li><span class="tl-check ' + (t[3] === 'done' ? 'done' : '') + '">' + (t[3] === 'done' ? icon('check') : '') + '</span><span class="tnum text-muted" style="width:44px">' + t[0] + '</span><span class="' + (t[3] === 'done' ? 'done-text' : '') + '" style="flex:1">' + t[1] + '</span>' +
          (t[3] === 'now' ? '<span class="badge bg-success-lt">진행 중</span>' : t[3] === 'done' ? '<span class="badge bg-gray-lt">완료</span>' : '<span class="badge bg-info-lt">예정</span>') + '<span class="badge bg-primary-lt">' + t[2] + '</span></li>';
      }).join('') + '</ul></div></div></div></div>';
    // 9줄 최근 이벤트
    b += '<div class="row"><div class="col-12"><div class="card" data-testid="home-events"><div class="card-header"><h3 class="card-title">최근 이벤트</h3>' +
      '<div class="input-icon" style="width:240px">' + icon('search') + '<label class="sr-only" for="home-ev-q">이벤트 검색</label><input class="form-control" id="home-ev-q" type="search" placeholder="번호·유형·위치 검색" value="' + esc(homeUi.q) + '"></div></div>' +
      '<div id="home-ev-table"></div></div></div></div>';
    b += '</div>';
    return wrap('home', h + b);
  }
  function homeEventsTable(el) {
    var q = homeUi.q.trim().toLowerCase();
    var list = S().events.filter(function (e) { return !q || (e.id + e.type + e.loc + DB.RISK[e.risk].label).toLowerCase().indexOf(q) >= 0; });
    var per = 5, pages = Math.max(1, Math.ceil(list.length / per));
    if (homeUi.page > pages) homeUi.page = pages;
    var rows = list.slice((homeUi.page - 1) * per, homeUi.page * per);
    var html = list.length ? '<div class="table-responsive"><table class="table"><thead><tr><th>번호</th><th>유형</th><th>위치</th><th>위험등급</th><th>상태</th><th>시각</th><th><span class="sr-only">동작</span></th></tr></thead><tbody>' +
      rows.map(function (e) {
        return '<tr class="row-link" tabindex="0" role="link" data-testid="event-row" data-id="' + e.id + '" data-href="#/events/' + e.id + '" aria-label="' + e.id + ' ' + e.type + ' 상세 열기">' +
          '<td class="nowrap text-muted">' + e.id + '</td><td class="nowrap"><span class="d-flex ai-c gap-2">' + icon(e.icon, 'icon-sm') + esc(e.type) + '</span></td><td>' + esc(e.loc) + '</td><td>' + App.riskBadge(e.risk) + '</td><td>' + App.evState(e) + '</td><td class="tnum text-muted">' + e.time + '</td>' +
          '<td class="td-act"><a class="link-btn" href="#/events/' + e.id + '">상세</a></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="card-footer"><span class="text-muted">' + list.length + '건 중 ' + ((homeUi.page - 1) * per + 1) + '–' + Math.min(list.length, homeUi.page * per) + '</span><div class="pagination ms-auto">' +
      '<button type="button" class="page-btn" data-pg="' + (homeUi.page - 1) + '" ' + (homeUi.page === 1 ? 'disabled' : '') + ' aria-label="이전 쪽">' + icon('chevLeft', 'icon-sm') + '</button>' +
      Array.apply(null, Array(pages)).map(function (_, i) { return '<button type="button" class="page-btn" data-pg="' + (i + 1) + '"' + (i + 1 === homeUi.page ? ' aria-current="page"' : '') + '>' + (i + 1) + '</button>'; }).join('') +
      '<button type="button" class="page-btn" data-pg="' + (homeUi.page + 1) + '" ' + (homeUi.page === pages ? 'disabled' : '') + ' aria-label="다음 쪽">' + icon('chevRight', 'icon-sm') + '</button></div></div>'
      : emptyState('조건에 맞는 이벤트가 없습니다', '검색어를 바꾸거나 지워 보세요.', 'home-ev-clear');
    el.innerHTML = html;
  }
  function emptyState(title, desc, btnId) {
    return '<div class="empty"><div class="empty-icon">' + icon('search') + '</div><div class="empty-title">' + title + '</div><p>' + desc + '</p><button type="button" class="btn" id="' + btnId + '">' + icon('refresh') + '필터 초기화</button></div>';
  }
  function homeMount(el) {
    var t = el.querySelector('#home-ev-table'); homeEventsTable(t);
    el.querySelector('#home-ev-q').addEventListener('input', function () { homeUi.q = this.value; homeUi.page = 1; homeEventsTable(t); });
    el.addEventListener('click', function (e) {
      var pg = e.target.closest('[data-pg]'); if (pg && !pg.disabled) { homeUi.page = +pg.getAttribute('data-pg'); homeEventsTable(t); }
      if (e.target.closest('#home-ev-clear')) { homeUi.q = ''; el.querySelector('#home-ev-q').value = ''; homeEventsTable(t); }
      var pd = e.target.closest('[data-period]'); if (pd) { homeUi.period = pd.getAttribute('data-period'); App.rerender(); }
      var cm = e.target.closest('[data-cam-mode]'); if (cm) { homeUi.cam.mode = cm.getAttribute('data-cam-mode'); App.rerender(); }
      var sc = e.target.closest('[data-scroll]'); if (sc) { var tg = document.getElementById(sc.getAttribute('data-scroll')); tg.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); var r1 = tg.querySelector('tr[tabindex]'); if (r1) setTimeout(function () { r1.focus({ preventScroll: true }); }, 300); }
    });
    el.querySelector('#home-cam-robot').addEventListener('change', function () { homeUi.cam.robot = this.value; App.rerender(); });
  }

  /* =========================================================== 이벤트 목록 */
  var evUi = { type: '', risk: '', state: '', sort: 'time', dir: -1 };
  function events() {
    var s = S();
    var types = []; s.events.forEach(function (e) { if (types.indexOf(e.type) < 0) types.push(e.type); });
    var sel = function (id, label, opts, val) { return '<label class="sr-only" for="' + id + '">' + label + '</label><select class="form-select" id="' + id + '" style="width:150px">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === val ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
    var h = App.pageHeader({ pretitle: '보안·시설 · 오늘 ' + s.events.length + '건', title: '보안·시설 이벤트', actions: '<a class="btn" href="#/floor">' + icon('map') + '평면도에서 보기</a>' });
    var b = '<div class="page-body"><div class="row"><div class="col-12"><div class="card" data-testid="event-table-card"><div class="card-header" style="flex-wrap:wrap"><div style="margin-right:auto"><h3 class="card-title">이벤트 목록</h3><div class="card-desc">위치·시간·위험등급 · 열 머리를 누르면 정렬합니다</div></div>' +
      '<div class="d-flex gap-2" style="flex-wrap:wrap">' + sel('f-type', '유형', [['', '유형 전체']].concat(types.map(function (t) { return [t, t]; })), evUi.type) +
      sel('f-risk', '위험등급', [['', '위험등급 전체'], ['critical', '긴급'], ['high', '높음'], ['caution', '주의']], evUi.risk) +
      sel('f-state', '상태', [['', '상태 전체'], ['new', '접수'], ['dispatched', '대응 출동'], ['resolved', '조치 완료']], evUi.state) + '</div></div>' +
      '<div id="ev-table"></div></div></div></div></div>';
    return wrap('events', h + b);
  }
  function eventsTable(el) {
    var list = S().events.filter(function (e) { return (!evUi.type || e.type === evUi.type) && (!evUi.risk || e.risk === evUi.risk) && (!evUi.state || e.state === evUi.state); });
    var key = { id: function (e) { return e.id; }, type: function (e) { return e.type; }, loc: function (e) { return e.loc; }, risk: function (e) { return DB.RISK[e.risk].order; }, state: function (e) { return e.state; }, time: function (e) { return e.time; }, prog: evProgress }[evUi.sort];
    list.sort(function (a, b) { var x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * evUi.dir; });
    var th = function (k, label) { return '<th aria-sort="' + (evUi.sort === k ? (evUi.dir > 0 ? 'ascending' : 'descending') : 'none') + '"><button type="button" class="th-sort" data-sort="' + k + '">' + label + icon(evUi.sort === k ? (evUi.dir > 0 ? 'chevUp' : 'chevDown') : 'sort') + '</button></th>'; };
    if (!list.length) { el.innerHTML = emptyState('조건에 맞는 이벤트가 없습니다', '필터를 바꾸거나 초기화하세요.', 'ev-clear'); return; }
    el.innerHTML = '<div class="table-responsive"><table class="table" data-testid="event-table"><thead><tr>' + th('id', '번호') + th('type', '유형') + th('loc', '위치') + th('risk', '위험등급') + th('state', '상태') + '<th>탐지</th>' + th('time', '발생 시각') + th('prog', '대응 진행') + '</tr></thead><tbody>' +
      list.map(function (e) {
        var pr = evProgress(e);
        return '<tr class="row-link" tabindex="0" role="link" data-testid="event-row" data-id="' + e.id + '" data-href="#/events/' + e.id + '" aria-label="' + e.id + ' 상세 열기"><td class="nowrap text-muted">' + e.id + '</td><td class="nowrap"><span class="d-flex ai-c gap-2">' + icon(e.icon, 'icon-sm') + esc(e.type) + '</span></td><td>' + esc(e.loc) + '</td><td>' + App.riskBadge(e.risk) + '</td><td>' + App.evState(e) + '</td>' +
          '<td class="td-truncate" style="max-width:220px">' + esc(e.detector) + '</td><td class="tnum">2026-12-06 ' + e.time + '</td><td style="width:150px"><div class="d-flex ai-c gap-2"><span class="tnum" style="width:36px">' + pr + '%</span><div class="progress" style="flex:1"><div class="progress-bar ' + (pr === 100 ? 'bg-success' : '') + '" style="width:' + pr + '%"></div></div></div></td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function eventsMount(el) {
    var t = el.querySelector('#ev-table'); eventsTable(t);
    ['type', 'risk', 'state'].forEach(function (k) { el.querySelector('#f-' + k).addEventListener('change', function () { evUi[k] = this.value; eventsTable(t); }); });
    el.addEventListener('click', function (e) {
      var so = e.target.closest('[data-sort]'); if (so) { var k = so.getAttribute('data-sort'); if (evUi.sort === k) evUi.dir *= -1; else { evUi.sort = k; evUi.dir = 1; } eventsTable(t); var nb = t.querySelector('[data-sort="' + k + '"]'); if (nb) nb.focus(); }
      if (e.target.closest('#ev-clear')) { evUi.type = evUi.risk = evUi.state = ''; ['type', 'risk', 'state'].forEach(function (k) { el.querySelector('#f-' + k).value = ''; }); eventsTable(t); }
    });
  }

  /* =========================================================== 이벤트 상세 */
  function detail(params) {
    var e = DB.ev(params[0]);
    if (!e) return wrap('event-detail', App.pageHeader({ pretitle: '이벤트', title: '이벤트를 찾지 못했습니다' }) + '<div class="card"><div class="card-body">목록에서 다시 선택하세요. <a href="#/events">이벤트 목록</a></div></div>');
    var stCls = e.state === 'resolved' ? 'bg-success-lt' : e.state === 'dispatched' ? 'bg-orange-lt' : 'bg-danger-lt';
    var robotId = e.dispatchedTo && /^R-/.test(e.dispatchedTo) ? e.dispatchedTo : e.robot;
    var hist = e.history;
    var tDisp = (hist.filter(function (h) { return /출동 지시/.test(h.text); })[0] || {}).t, tRes = (hist.filter(function (h) { return /조치 완료/.test(h.text); })[0] || {}).t;
    var h = App.pageHeader({ pretitle: '이벤트 · ' + esc(e.loc),
      title: e.id + ' · ' + esc(e.type) + ' ' + App.riskBadge(e.risk) + ' <span class="badge badge-lg ' + stCls + '" data-testid="event-state" data-state="' + e.state + '">' + DB.EV_STATE[e.state] + '</span>',
      actions: '<a class="btn btn-ghost" href="#/events">' + icon('arrowLeft') + '목록</a><a class="btn" href="#/floor?focus=' + e.id + '">' + icon('map') + '평면도에서 보기</a><a class="btn" href="#/control?robot=' + robotId + '">' + icon('steering') + '원격 제어</a>' +
        '<button type="button" class="btn btn-primary" data-testid="dispatch-btn" id="dispatch-btn"' + (e.state !== 'new' ? ' disabled aria-disabled="true"' : '') + '>' + icon('send') + (e.state === 'new' ? '대응 출동 지시' : '출동 지시됨') + '</button>' });
    var steps = '<div class="card mb-3"><div class="card-body"><ol class="steps" aria-label="대응 단계">' +
      '<li class="step done">접수<small>' + e.time + '</small></li>' +
      '<li class="step ' + (e.state === 'dispatched' ? 'current' : e.state === 'resolved' ? 'done' : '') + '">대응 출동<small>' + (tDisp ? tDisp.slice(0, 5) + (e.dispatchedTo ? ' · ' + esc(e.dispatchedTo) : '') : '') + '</small></li>' +
      '<li class="step ' + (e.state === 'resolved' ? 'done current' : '') + '">조치 완료<small>' + (tRes ? tRes.slice(0, 5) : '') + '</small></li></ol></div></div>';
    var same = e.rgb === e.img;
    var snaps = same ? '<figure class="snap"><div class="video-frame"><img src="' + App.img(e.img) + '" alt="' + esc(e.loc) + ' 스냅샷"></div><figcaption><span>스냅샷 · ' + esc(e.detector.split(' ·')[0]) + '</span><span>' + e.time + '</span></figcaption></figure>' :
      '<div class="row" style="gap:16px"><figure class="snap col-6"><div class="video-frame"><img src="' + App.img(e.rgb) + '" alt="' + esc(e.loc) + ' RGB 스냅샷"></div><figcaption><span>RGB</span><span>' + e.time + '</span></figcaption></figure>' +
      '<figure class="snap col-6"><div class="video-frame"><img src="' + App.img(e.img) + '" alt="' + esc(e.loc) + ' 열화상 스냅샷"><div class="img-caption">최고 ' + esc(e.value) + ' · 기준 ' + esc(e.threshold) + '</div></div><figcaption><span>열화상</span><span>' + e.time + '</span></figcaption></figure></div>';
    var info = '<dl class="dl mt-3"><dt>발생 위치</dt><dd>' + esc(e.loc) + '</dd><dt>발생 시간</dt><dd class="tnum">2026-12-06 ' + e.time + '</dd><dt>탐지</dt><dd>' + esc(e.detector) + '</dd><dt>측정값</dt><dd>' + esc(e.value) + ' <span class="text-muted fw-500">(기준 ' + esc(e.threshold) + ')</span></dd><dt>위험등급</dt><dd>' + DB.RISK[e.risk].label + '</dd><dt>영상 보관</dt><dd>180일 (2027-06-04까지)</dd></dl>';
    var resolveBox = e.state === 'resolved'
      ? '<div class="form-label">조치 내용</div><div class="saved-note" data-testid="resolve-note-saved">' + esc(e.note) + '</div><p class="text-secondary mt-2">' + (e.resolvedBy ? esc(e.resolvedBy) + ' · ' : '') + (e.resolvedAt || '') + ' 기록</p>'
      : '<label class="form-label" for="resolve-note">조치 내용</label><textarea class="form-control" id="resolve-note" data-testid="resolve-note" placeholder="예: 팬 교체 요청, 온도 정상화 확인" rows="4"></textarea>' +
        '<div class="reason mt-2" id="resolve-hint">' + icon('info', 'icon-sm') + '조치 내용을 입력하세요</div>' +
        '<button type="button" class="btn btn-success btn-block mt-2" id="resolve-btn" data-testid="resolve-btn" disabled>' + icon('circleCheck') + '조치 완료 기록</button>';
    var b = '<div class="page-body">' + steps + '<div class="row"><div class="col-8"><div class="card"><div class="card-header"><h3 class="card-title">현장 스냅샷</h3><span class="text-muted">이벤트 영상·이미지 보관됨</span></div><div class="card-body">' + snaps + info + '</div></div></div>' +
      '<div class="col-4 col-stack"><div class="card"><div class="card-header"><h3 class="card-title">위치</h3><a class="btn-inline link" href="#/floor?focus=' + e.id + '">평면도' + icon('chevRight', 'icon-sm') + '</a></div><div class="card-body">' + Floor.svg({ floor: (Floor.EV_POS[e.id] || {}).floor || '2F', layers: { route: false }, mini: true, focus: e.id }) + Floor.miniLegend({ floor: (Floor.EV_POS[e.id] || {}).floor || '2F', focus: e.id }) + '</div></div>' +
      '<div class="card"><div class="card-header"><h3 class="card-title">조치 기록</h3></div><div class="card-body">' + resolveBox + '</div></div></div></div>' +
      '<div class="row"><div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">조치 이력</h3><span class="text-muted">' + hist.length + '건</span></div><div class="card-body"><ul class="timeline" data-testid="action-history">' +
      hist.map(function (x) { return '<li><span class="tl-time tnum">' + x.t + ' · ' + esc(x.who) + '</span><span class="tl-text">' + esc(x.text) + '</span></li>'; }).join('') + '</ul></div></div></div></div></div>';
    return wrap('event-detail', h + b);
  }
  function detailMount(el, params) {
    var e = DB.ev(params[0]); if (!e) return;
    var d = el.querySelector('#dispatch-btn');
    if (d && e.state === 'new') d.addEventListener('click', function () {
      var rec = e.robot === 'R-05' ? 'R-03' : e.robot;
      var opts = [[rec, '추천 · 가장 가까움 · 거리 18m'], [rec === 'R-03' ? 'R-01' : 'R-03', '대기 · 거리 42m'], ['경비 2조', '현장 인력 · 도보 4분']];
      App.modal({ title: '대응 출동 지시', status: 'var(--orange)', okText: '출동 지시', body:
        '<p class="mb-3">' + e.id + ' ' + esc(e.type) + ' · ' + esc(e.loc) + '에 보낼 대상을 고르세요.</p><fieldset style="border:0;padding:0;margin:0"><legend class="form-label">출동 대상</legend>' +
        opts.map(function (o, i) { var r = DB.robot(o[0]); return '<label class="check radio boxed mb-2"><input type="radio" name="disp" value="' + o[0] + '"' + (i === 0 ? ' checked' : '') + '><span class="mark">' + icon('check') + '</span><span style="flex:1"><b class="fw-500">' + o[0] + (r ? ' ' + r.name : '') + '</b><br><span class="text-secondary">' + o[1] + (r ? ' · 배터리 ' + r.battery + '%' : '') + '</span></span>' + (i === 0 ? '<span class="badge bg-success-lt">추천</span>' : '') + '</label>'; }).join('') + '</fieldset>',
        onOk: function (m) {
          var to = m.querySelector('input[name=disp]:checked').value, r = DB.robot(to);
          e.state = 'dispatched'; e.dispatchedTo = to;
          e.history.push({ t: DB.nowS(), who: me().name, text: '대응 출동 지시 — ' + to + (r ? ' (거리 ' + (to === rec ? '18' : '42') + 'm)' : '') });
          if (r) { r.prevState = r.state; r.state = 'dispatched'; S().commands.unshift({ t: DB.nowS(), robot: to, text: '대응 출동 — ' + e.loc, by: me().name, status: 'done' }); }
          DB.save(); App.toast('대응 출동 지시됨', to + ' → ' + e.loc); App.rerender();
        } });
    });
    var note = el.querySelector('#resolve-note'), btn = el.querySelector('#resolve-btn'), hint = el.querySelector('#resolve-hint');
    if (note) {
      var upd = function () { var ok = note.value.trim().length > 0; btn.disabled = !ok; hint.style.visibility = ok ? 'hidden' : 'visible'; };
      note.addEventListener('input', upd);
      btn.addEventListener('click', function () {
        var text = note.value.trim(); if (!text) return;
        App.modal({ title: '조치 완료로 기록할까요?', status: 'var(--success)', okText: '조치 완료', okClass: 'btn-success', body: '<p class="mb-2">' + e.id + ' ' + esc(e.type) + '을(를) 조치 완료로 바꾸고 아래 내용을 이력에 남깁니다.</p><div class="saved-note">' + esc(text) + '</div>',
          onOk: function () {
            e.state = 'resolved'; e.note = text; e.resolvedAt = DB.now(); e.resolvedBy = me().name; e.resolvedNow = true;
            e.history.push({ t: DB.nowS(), who: me().name, text: '조치 완료 — ' + text });
            var rid = e.dispatchedTo && DB.robot(e.dispatchedTo) ? e.dispatchedTo : null;
            if (rid) { var r = DB.robot(rid); if (['offline', 'estop', 'error', 'charging'].indexOf(r.state) < 0) { r.state = 'patrol'; S().commands.unshift({ t: DB.nowS(), robot: rid, text: '대응 종료 — 순찰 복귀', by: '시스템', status: 'done' }); } }
            DB.save(); App.toast('조치 완료 기록됨', '미조치 이벤트 ' + DB.openEvents().length + '건'); App.rerender();
          } });
      });
    }
  }

  /* =========================================================== 평면도 */
  var floorUi = { floor: '2F', layers: { route: true, coverage: false, temp: false, hazard: false }, zoom: 1, pop: null };
  function floorScreen(params, q) {
    if (q.focus && Floor.EV_POS[q.focus]) floorUi.floor = Floor.EV_POS[q.focus].floor;
    var s = S(), fe = q.focus ? DB.ev(q.focus) : null;
    var sw = function (k, label) { return '<label class="switch" style="width:100%"><input type="checkbox" data-layer="' + k + '"' + (floorUi.layers[k] ? ' checked' : '') + '><span class="track"></span><span class="sw-label">' + label + '</span></label>'; };
    var robotsHere = s.robots.filter(function (r) { return r.floor === floorUi.floor; });
    var restricted = s.floor.zones.filter(function (z) { return z.type === 'restricted'; });
    var html = '<main data-screen="floor" class="floor-wrap">' +
      '<div class="floor-overlay tl"><div class="card"><div class="card-body">' +
      '<div class="page-pretitle" data-testid="page-pretitle">판교 제1센터 · ' + (floorUi.floor === '2F' ? '2F 전산실' : '1F 전력·배터리실') + '</div><h2 class="page-title" data-testid="page-title">평면도 관제</h2>' +
      '<div class="btn-group mt-2 w-100" role="group" aria-label="층 선택"><button type="button" class="btn" style="flex:1" data-floor="1F" aria-pressed="' + (floorUi.floor === '1F') + '">1F</button><button type="button" class="btn" style="flex:1" data-floor="2F" aria-pressed="' + (floorUi.floor === '2F') + '">2F</button></div>' +
      '<div class="subheader mt-3">표시 층</div>' + sw('route', '순찰 경로·체크포인트') + sw('coverage', '커버리지·사각지대') + sw('temp', '온도 분포(열화상)') + sw('hazard', '위험구역·진입 제한') +
      (fe ? '<div class="saved-note mt-2" style="font-size:12.25px;line-height:17.5px"><b>' + fe.id + ' ' + esc(fe.type) + '</b> · ' + esc(fe.loc) + '<br>' + (fe.state === 'dispatched' ? '대응 출동 중 — 주황 경로' : DB.EV_STATE[fe.state]) + ' · <a href="#/events/' + fe.id + '">상세로</a></div>' : '') +
      (restricted.length ? '<div class="reason err mt-2">' + icon('ban', 'icon-sm') + '진입 제한: ' + restricted.map(function (z) { return esc(z.name); }).join(', ') + '</div>' : '') +
      '<div class="text-secondary mt-2">이 층 로봇 ' + robotsHere.length + '대 · 점을 누르면 요약</div></div></div></div>' +
      '<div class="floor-overlay tr"><div class="map-btns"><button type="button" class="icon-btn" data-zoom="in" aria-label="확대">' + icon('zoomIn') + '</button><button type="button" class="icon-btn" data-zoom="out" aria-label="축소">' + icon('zoomOut') + '</button><button type="button" class="icon-btn" data-zoom="fit" aria-label="전체 맞춤">' + icon('focus') + '</button><button type="button" class="icon-btn" data-zoom="full" aria-label="전체 화면">' + icon('maximize') + '</button></div></div>' +
      '<div class="floor-overlay bl"><div class="card legend-card"><div class="card-body" style="padding:12px 14px"><div class="legend">' +
      '<span><i style="background:#008424;border-radius:50%"></i>순찰 중</span><span><i style="background:#1877BD;border-radius:50%"></i>대기</span><span><i style="background:#C14E00;border-radius:50%"></i>대응 출동</span><span><i style="background:#D33637;border-radius:50%"></i>오류·이벤트</span><span><i style="background:#fff;border:2px dashed #8A8A8A;border-radius:50%"></i>오프라인</span>' +
      '<span><i style="background:repeating-linear-gradient(45deg,rgba(211,54,55,.45) 0 3px,rgba(211,54,55,.08) 3px 7px)"></i>위험구역</span><span><i style="background:repeating-linear-gradient(-45deg,rgba(138,31,32,.7) 0 3px,rgba(138,31,32,.15) 3px 6px)"></i>진입 제한</span></div></div></div></div>' +
      '<div class="floor-canvas" data-testid="floor-canvas" id="floor-canvas">' + Floor.svg({ floor: floorUi.floor, layers: floorUi.layers, focus: q.focus, zoom: floorUi.zoom }) + popoverHtml() + '</div></main>';
    return html;
  }
  function popoverHtml() {
    if (!floorUi.pop) return '';
    var r = DB.robot(floorUi.pop); if (!r || r.floor !== floorUi.floor) return '';
    var z = floorUi.zoom;
    return '<div class="popover card" style="left:' + (r.x * z + 28) + 'px;top:' + Math.max(8, r.y * z - 40) + 'px" role="dialog" aria-label="' + r.id + ' 요약"><div class="card-header" style="padding:8px 8px 8px 16px;min-height:0"><h3 class="card-title">' + r.id + ' ' + r.name + '</h3><button type="button" class="icon-btn" data-pop-close aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="card-body" style="padding:12px 16px"><div class="kv" style="grid-template-columns:72px 1fr;gap:6px 8px"><span class="text-muted">상태</span>' + App.robotState(r) + '<span class="text-muted">배터리</span><span>' + r.battery + '%</span><span class="text-muted">위치</span><span>' + r.loc + '</span><span class="text-muted">통신</span><span>' + (r.state === 'offline' ? '끊김 · ' + r.lastSeen : r.latency + 'ms') + '</span></div>' +
      '<a class="btn btn-primary btn-block mt-3" href="#/control?robot=' + r.id + '" data-testid="popover-control">' + icon('steering') + '원격 제어</a></div></div>';
  }
  function floorMount(el, params, q) {
    var canvas = el.querySelector('#floor-canvas');
    if (innerWidth < 768) canvas.scrollLeft = 390;          // 휴대폰: 건물 왼쪽 끝부터 보이게
    var redraw = function () { var x = canvas.scrollLeft, y = canvas.scrollTop; App.rerender(); var c = document.getElementById('floor-canvas'); if (c) { c.scrollLeft = x; c.scrollTop = y; } };
    el.addEventListener('change', function (e) { var l = e.target.getAttribute('data-layer'); if (l) { floorUi.layers[l] = e.target.checked; redraw(); var n = document.querySelector('[data-layer="' + l + '"]'); if (n) n.focus(); } });
    el.addEventListener('click', function (e) {
      var fl = e.target.closest('[data-floor]'); if (fl) { floorUi.floor = fl.getAttribute('data-floor'); floorUi.pop = null; if (q.focus) { location.hash = '#/floor'; } else redraw(); return; }
      var z = e.target.closest('[data-zoom]');
      if (z) {
        var k = z.getAttribute('data-zoom');
        if (k === 'in') floorUi.zoom = Math.min(2, +(floorUi.zoom + .25).toFixed(2)); else if (k === 'out') floorUi.zoom = Math.max(.5, +(floorUi.zoom - .25).toFixed(2)); else if (k === 'fit') floorUi.zoom = 1;
        else { var w = el.querySelector('.floor-wrap') || el; if (document.fullscreenElement) document.exitFullscreen(); else if (w.requestFullscreen) w.requestFullscreen().catch(function () { App.toast('전체 화면을 열 수 없습니다', '브라우저 설정을 확인하세요', true); }); return; }
        redraw(); return;
      }
      var pin = e.target.closest('[data-robot]'); if (pin) { floorUi.pop = pin.getAttribute('data-robot'); redraw(); var c = document.querySelector('[data-pop-close]'); if (c) c.focus(); return; }
      if (e.target.closest('[data-pop-close]')) { var id = floorUi.pop; floorUi.pop = null; redraw(); var p = document.querySelector('[data-robot="' + id + '"]'); if (p) p.focus(); }
    });
    el.addEventListener('keydown', function (e) { var pin = e.target.closest && e.target.closest('[data-robot]'); if (pin && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pin.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
  }

  /* =========================================================== 원격 제어 */
  var ctrlUi = { mode: 'rgb' };
  function ctrlInfo(r) {
    var u = me();
    if (r.state === 'offline') return { can: false, claim: false, label: '통신 끊김', reason: '오프라인 — 명령을 보낼 수 없음', cls: 'err' };
    if (r.controller === 'park') return { can: false, claim: false, label: '박지훈 제어 중', reason: '다른 운영자(박지훈) 제어 중 — 명령을 보낼 수 없음(반납 후 요청 가능)', cls: 'warn' };
    if (r.controller === u.id) return { can: true, claim: true, label: '내 제어 중', reason: r.warn ? r.warn + ' — 이동 명령은 저속으로 제한됩니다' : '', cls: 'warn' };
    return { can: false, claim: true, label: '제어권 없음', reason: '제어권을 요청해야 명령을 보낼 수 있습니다', cls: '' };
  }
  function control(params, q) {
    var s = S(), rid = q.robot && DB.robot(q.robot) ? q.robot : (s.ctrlRobot || 'R-02');
    s.ctrlRobot = rid;
    var r = DB.robot(rid), ci = ctrlInfo(r), St = DB.ROBOT_STATE[r.state];
    var dis = ci.can ? '' : ' disabled aria-disabled="true"';
    var hdr = '<div class="page-header"><div class="ph-text"><div class="page-pretitle" data-testid="page-pretitle">원격 제어 · ' + ci.label + '</div>' +
      '<div class="status-head ' + St.cls + '"><span class="big-dot"></span><h2 class="page-title" data-testid="page-title">' + r.id + ' ' + r.name + '</h2></div>' +
      '<div class="page-subtitle" style="margin-left:24px"><span class="' + St.cls + ' fw-500">' + St.label + '</span> · ' + (r.state === 'offline' ? '마지막 수신 ' + r.lastSeen : '<span data-live="ago">2초</span> 전 수신') + '</div></div>' +
      '<div class="page-actions"><label class="sr-only" for="ctrl-robot">로봇 선택</label><select class="form-select" id="ctrl-robot" style="width:200px">' + s.robots.map(function (x) { return '<option value="' + x.id + '"' + (x.id === rid ? ' selected' : '') + '>' + x.id + ' ' + x.name + ' · ' + DB.ROBOT_STATE[x.state].label + '</option>'; }).join('') + '</select>' +
      (r.controller === me().id ? '<button type="button" class="btn" id="ctrl-release" data-testid="control-claim">' + icon('hand') + '제어권 반납</button>' : '<button type="button" class="btn" id="ctrl-claim" data-testid="control-claim"' + (ci.claim ? '' : ' disabled aria-disabled="true"') + '>' + icon('hand') + '제어권 요청</button>') +
      '<button type="button" class="btn btn-primary" data-cmd="pause"' + dis + '>' + icon('pause') + '순찰 일시정지</button></div></div>';
    var stat = function (label, val, ic) { return '<div class="col-3"><div class="card stat-card" data-testid="control-stat"><div class="card-body"><div><div class="subheader">' + label + '</div><div class="stat-val">' + val + '</div></div><span class="stat-ic">' + icon(ic) + '</span></div></div></div>'; };
    var hist = s.commands.filter(function (c) { return c.robot === rid; }).slice(0, 6);
    var locs = ['2F A열', '2F B열', '2F C열', '2F D열', '2F 랙 B-07', '2F 출입구 C', '2F 대기 구역'];
    var bars = function (seed, bad) { var o = ''; for (var i = 0; i < 30; i++) { var v = (i * 7 + seed * 13) % 23; o += '<i class="' + (bad && i > 26 ? 'e' : v === 3 ? 'w' : v === 11 && seed > 2 ? 'e' : '') + '"></i>'; } return o; };
    var b = '<div class="page-body"><div class="row">' + stat('배터리', '<span data-live="batt-' + r.id + '">' + r.battery + '%</span>', 'battery') + stat('위치', r.loc, 'pin') + stat('속도', r.state === 'patrol' || r.state === 'dispatched' ? '0.8 m/s' : '0.0 m/s', 'gauge') + stat('통신 지연', r.state === 'offline' ? '끊김' : r.latency + ' ms', 'wifi') + '</div>' +
      '<div class="row"><div class="col-8"><div class="card"><div class="card-header"><h3 class="card-title">실시간 영상</h3><div class="nav-tabs bare" role="tablist" aria-label="카메라 종류"><button type="button" class="tab" role="tab" data-ctrl-mode="rgb" aria-selected="' + (ctrlUi.mode === 'rgb') + '">' + icon('camera', 'icon-sm') + 'RGB</button><button type="button" class="tab" role="tab" data-ctrl-mode="thermal" aria-selected="' + (ctrlUi.mode === 'thermal') + '">' + icon('temp', 'icon-sm') + '열화상</button></div></div>' +
      '<div class="card-body ctrl-video">' + videoFrame(rid, ctrlUi.mode, true) + '</div>' +
      '<div class="card-footer" style="flex-direction:column;align-items:stretch"><div class="cmd-row">' +
      '<button type="button" class="btn" data-cmd="start"' + dis + '>' + icon('play') + '순찰 시작</button><button type="button" class="btn" data-cmd="pause"' + dis + '>' + icon('pause') + '일시정지</button><button type="button" class="btn" data-cmd="stop"' + dis + '>' + icon('stop') + '종료</button>' +
      '<div class="dropdown"><button type="button" class="btn" data-dd="move-dd" aria-expanded="false"' + dis + '>' + icon('pin') + '지정 위치 이동' + icon('chevDown', 'icon-sm') + '</button><div class="dropdown-menu left" id="move-dd" style="bottom:calc(100% + 4px);top:auto">' + locs.map(function (l) { return '<button type="button" class="dropdown-item" data-move="' + l + '">' + l + '</button>'; }).join('') + '</div></div>' +
      '<button type="button" class="btn" data-cmd="return"' + dis + '>' + icon('back') + '복귀</button>' +
      (r.state === 'estop' ? '<button type="button" class="btn btn-outline-danger estop" data-cmd="release">' + icon('refresh') + '비상정지 해제</button>' : '<button type="button" class="btn btn-danger estop" data-testid="estop-btn" id="estop-btn"' + (r.state === 'offline' ? ' disabled aria-disabled="true"' : '') + '>' + icon('hand') + '비상정지</button>') +
      '</div><div class="reason mt-2 ' + ci.cls + '">' + (ci.reason ? icon(ci.cls === 'err' ? 'wifi' : ci.cls === 'warn' ? 'lock' : 'info', 'icon-sm') + esc(ci.reason) : '&nbsp;') + '</div></div></div></div>' +
      '<div class="col-4"><div class="card" style="height:100%"><div class="card-header"><h3 class="card-title">명령 이력</h3><span class="text-muted">' + rid + '</span></div><div class="card-body"><ul class="cmd-history">' +
      (hist.length ? hist.map(function (c) { return '<li><span class="fw-500">' + esc(c.text) + '</span>' + (c.status === 'sent' ? '<span class="badge bg-warning-lt">전송됨</span>' : '<span class="badge bg-success-lt">완료</span>') + '<span class="text-secondary tnum">' + c.t + ' · ' + esc(c.by) + '</span></li>'; }).join('') : '<li class="text-muted">아직 명령이 없습니다</li>') + '</ul></div></div></div></div>' +
      '<div class="row"><div class="col-8"><div class="card"><div class="card-header"><h3 class="card-title">장치 상태</h3>' + (r.warn ? '<span class="badge bg-danger-lt">' + icon('alertCircle') + esc(r.warn) + '</span>' : '<span class="badge bg-success-lt">' + icon('check') + '모든 장치 정상</span>') + '</div><div class="card-body dev-status">' +
      [['구동부', 1, false], ['라이다', 2, r.id === 'R-05'], ['RGB 카메라', 3, false], ['열화상 카메라', 4, false], ['통신', 5, r.id === 'R-06']].map(function (d) { return '<div class="ds-row"><div class="ds-head"><span>' + d[0] + '</span><span class="text-muted">' + (d[2] ? '<span class="text-danger">이상</span>' : '정상') + ' · 30일 ' + (d[2] ? '93.3' : '99.' + (9 - d[1])) + '%</span></div><div class="uptime-bars">' + bars(d[1], d[2]) + '</div></div>'; }).join('') +
      '<div class="d-flex text-secondary"><span>30일 전</span><span class="ms-auto">오늘</span></div></div></div></div>' +
      '<div class="col-4"><div class="card"><div class="card-header"><h3 class="card-title">배터리 추이</h3><span class="text-muted">최근 10시간</span></div><div class="card-body">' + Charts.axisLine(['05', '', '07', '', '09', '', '11', '', '13', ''], [{ color: '#066FD1', vals: r.spark }], 360, 180, { min: 0, max: 100 }) + '</div></div></div></div></div>';
    return wrap('control', hdr + b);
  }
  function sendCmd(r, text, next) {
    var s = S(); var c = { t: DB.nowS(), robot: r.id, text: text, by: me().name, status: 'sent' };
    s.commands.unshift(c); DB.save(); App.toast('명령 전송됨', r.id + ' · ' + text); App.rerender();
    setTimeout(function () { c.status = 'done'; if (next) r.state = next; DB.save(); if (App.cur && App.cur.key === 'control') App.rerender(); }, 1200);
  }
  function controlMount(el) {
    var r = DB.robot(S().ctrlRobot);
    el.querySelector('#ctrl-robot').addEventListener('change', function () { location.hash = '#/control?robot=' + this.value; });
    el.addEventListener('click', function (e) {
      if (e.target.closest('#ctrl-claim')) { r.controller = me().id; S().commands.unshift({ t: DB.nowS(), robot: r.id, text: '제어권 획득', by: me().name, status: 'done' }); DB.save(); App.toast('제어권 획득', r.id + ' · 내 제어 중'); App.rerender(); return; }
      if (e.target.closest('#ctrl-release')) { r.controller = ''; S().commands.unshift({ t: DB.nowS(), robot: r.id, text: '제어권 반납', by: me().name, status: 'done' }); DB.save(); App.rerender(); return; }
      var m = e.target.closest('[data-ctrl-mode]'); if (m) { ctrlUi.mode = m.getAttribute('data-ctrl-mode'); App.rerender(); return; }
      var mv = e.target.closest('[data-move]'); if (mv) { var l = mv.getAttribute('data-move'); sendCmd(r, '지정 위치 이동 — ' + l, 'patrol'); r.loc = l; DB.save(); return; }
      var c = e.target.closest('[data-cmd]');
      if (c && !c.disabled) {
        var k = c.getAttribute('data-cmd');
        if (k === 'start') sendCmd(r, '순찰 시작 — 경로 B', 'patrol');
        if (k === 'pause') sendCmd(r, '일시정지', 'paused');
        if (k === 'stop') sendCmd(r, '순찰 종료', 'idle');
        if (k === 'return') sendCmd(r, '복귀 — 대기 구역', 'idle');
        if (k === 'release') { r.state = 'idle'; S().commands.unshift({ t: DB.nowS(), robot: r.id, text: '비상정지 해제', by: me().name, status: 'done' }); DB.save(); App.rerender(); }
        return;
      }
      if (e.target.closest('#estop-btn')) {
        App.modal({ title: r.id + ' 비상정지', status: 'var(--danger)', okText: '비상정지', okClass: 'btn-danger', body: '<p><b>' + r.id + ' ' + r.name + '</b>의 모든 구동을 즉시 멈춥니다. 해제할 때까지 순찰·이동 명령이 듣지 않습니다.</p><p class="text-secondary mt-2">제어권과 관계없이 모든 운영자가 보낼 수 있으며 이력에 남습니다.</p>',
          onOk: function () { r.state = 'estop'; S().commands.unshift({ t: DB.nowS(), robot: r.id, text: '비상정지', by: me().name, status: 'done' }); DB.save(); App.toast('비상정지 실행', r.id + ' 구동 정지', true); App.rerender(); } });
      }
    });
  }

  /* =========================================================== 순찰 관리 */
  var patUi = { y: 2026, m: 11 };      // m: 0부터(11 = 12월)
  var ROUTES = { A: '경로 A · 2F A·B열', B: '경로 B · 2F C·D열', C: '경로 C · 1F 전력·배터리실', D: '경로 D · 출입구·외곽' };
  function dayEvents(y, m, d) {
    var dow = new Date(y, m, d).getDay(), out = [];
    out.push({ r: 'A', t: '02:00', robot: 'R-01' });
    if (dow !== 0) out.push({ r: 'B', t: '10:00', robot: 'R-02' });
    if (d % 2 === 0) out.push({ r: 'C', t: '06:00', robot: 'R-04' });
    if (dow === 5 || dow === 6) out.push({ r: 'D', t: '22:00', robot: 'R-03' });
    S().schedules.forEach(function (s) { if (s.y === y && s.m === m && s.d === d) out.push({ r: s.r, t: s.t, robot: s.robot, added: true }); });
    return out.sort(function (a, b) { return a.t < b.t ? -1 : 1; });
  }
  function patrol() {
    var y = patUi.y, m = patUi.m, first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), prevDays = new Date(y, m, 0).getDate();
    var cells = '';
    ['일', '월', '화', '수', '목', '금', '토'].forEach(function (d) { cells += '<div class="cal-dow">' + d + '</div>'; });
    var total = Math.ceil((first + days) / 7) * 7;
    for (var i = 0; i < total; i++) {
      var d = i - first + 1, other = d < 1 || d > days, dd = other ? (d < 1 ? prevDays + d : d - days) : d;
      var isToday = !other && y === 2026 && m === 11 && d === 6;
      var evs = other ? [] : dayEvents(y, m, d);
      cells += '<button type="button" class="cal-day' + (other ? ' other' : '') + (isToday ? ' today' : '') + '"' + (other ? ' tabindex="-1" aria-hidden="true"' : ' data-day="' + d + '" aria-label="' + (m + 1) + '월 ' + d + '일 · 순찰 ' + evs.length + '건 · 일정 추가"') + '><span class="cd-num">' + dd + (isToday ? ' · 오늘' : '') + '</span>' +
        evs.slice(0, 3).map(function (e) { return '<span class="cal-ev r-' + e.r.toLowerCase() + '">' + e.t + ' ' + e.r + ' · ' + e.robot + (e.added ? ' ✚' : '') + '</span>'; }).join('') + (evs.length > 3 ? '<span class="text-secondary" style="font-size:11.5px;padding-left:4px">+' + (evs.length - 3) + '건</span>' : '') + '</button>';
    }
    var h = App.pageHeader({ pretitle: '순찰 관리 · ' + y + '년 ' + (m + 1) + '월', title: '순찰 일정', actions: '<button type="button" class="btn btn-primary" id="pat-add">' + icon('plus') + '일정 추가</button>' });
    var routes = [['A', 12, 96, '14:00 R-01'], ['B', 14, 88, '진행 중 R-02'], ['C', 9, 72, '06:00 R-04'], ['D', 6, 100, '12-05 22:00 R-03']];
    var b = '<div class="page-body"><div class="row"><div class="col-12"><div class="card" data-testid="patrol-calendar-card"><div class="card-body"><h3 class="card-title">정기 순찰 일정</h3><div class="card-desc mb-3">날짜 칸을 누르면 그날의 순찰 일정을 추가합니다. 막대 색은 경로입니다.</div>' +
      '<div class="cal-head"><span class="cal-title">' + y + '년 ' + (m + 1) + '월</span><div class="legend" style="font-size:12.25px;margin-right:12px"><span><i style="background:#066FD1"></i>A</span><span><i style="background:#008424"></i>B</span><span><i style="background:#C14E00"></i>C</span><span><i style="background:#737373"></i>D</span></div>' +
      '<button type="button" class="btn btn-sm" data-cal="today">오늘</button><button type="button" class="btn btn-sm" data-cal="prev" aria-label="이전 달">' + icon('chevLeft') + '</button><button type="button" class="btn btn-sm" data-cal="next" aria-label="다음 달">' + icon('chevRight') + '</button></div>' +
      '<div class="calendar" role="grid">' + cells + '</div></div></div></div></div>' +
      '<div class="row"><div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">경로별 완료율·이력</h3><span class="text-muted">이번 주</span></div><div class="table-responsive"><table class="table"><thead><tr><th>경로</th><th>체크포인트</th><th>이번 주 완료율</th><th>최근 순찰</th><th><span class="sr-only">동작</span></th></tr></thead><tbody>' +
      routes.map(function (r) { return '<tr class="row-link" tabindex="0" role="button" data-route="' + r[0] + '" aria-label="' + ROUTES[r[0]] + ' 체크포인트 보기"><td class="fw-500">' + ROUTES[r[0]] + '</td><td>' + r[1] + '개</td><td style="width:260px"><div class="d-flex ai-c gap-2"><span class="tnum" style="width:40px">' + r[2] + '%</span><div class="progress" style="flex:1"><div class="progress-bar ' + (r[2] < 80 ? 'bg-yellow' : 'bg-success') + '" style="width:' + r[2] + '%"></div></div></div></td><td class="text-muted">' + r[3] + '</td><td class="td-act"><button type="button" class="link-btn" data-route="' + r[0] + '">체크포인트</button></td></tr>'; }).join('') +
      '</tbody></table></div></div></div></div></div>';
    return wrap('patrol', h + b);
  }
  function addSchedule(d) {
    var m = patUi.m, y = patUi.y;
    App.modal({ title: '순찰 일정 추가', okText: '일정 저장', body:
      '<div class="form-row" style="--cols:2"><div class="mb-field"><label class="form-label" for="sc-day">날짜</label><input class="form-control" id="sc-day" type="number" min="1" max="31" value="' + (d || 6) + '"><div class="form-hint">' + y + '년 ' + (m + 1) + '월</div></div>' +
      '<div class="mb-field"><label class="form-label" for="sc-time">시각</label><input class="form-control" id="sc-time" type="time" value="16:00"></div></div>' +
      '<div class="mb-field"><label class="form-label" for="sc-route">경로</label><select class="form-select" id="sc-route">' + Object.keys(ROUTES).map(function (k) { return '<option value="' + k + '">' + ROUTES[k] + '</option>'; }).join('') + '</select></div>' +
      '<div class="mb-field"><label class="form-label" for="sc-robot">로봇</label><select class="form-select" id="sc-robot">' + S().robots.filter(function (r) { return r.state !== 'offline'; }).map(function (r) { return '<option value="' + r.id + '">' + r.id + ' ' + r.name + '</option>'; }).join('') + '</select></div>',
      onOk: function (md) {
        var day = +md.querySelector('#sc-day').value, max = new Date(y, m + 1, 0).getDate();
        if (!day || day < 1 || day > max) { md.querySelector('#sc-day').classList.add('is-invalid'); return false; }
        S().schedules.push({ y: y, m: m, d: day, t: md.querySelector('#sc-time').value || '16:00', r: md.querySelector('#sc-route').value, robot: md.querySelector('#sc-robot').value });
        DB.save(); App.toast('순찰 일정 저장됨', (m + 1) + '월 ' + day + '일 ' + md.querySelector('#sc-time').value); App.rerender();
      } });
  }
  function patrolMount(el) {
    el.addEventListener('click', function (e) {
      var c = e.target.closest('[data-cal]');
      if (c) { var k = c.getAttribute('data-cal'); if (k === 'today') { patUi.y = 2026; patUi.m = 11; } else { var dt = new Date(patUi.y, patUi.m + (k === 'next' ? 1 : -1), 1); patUi.y = dt.getFullYear(); patUi.m = dt.getMonth(); } App.rerender(); return; }
      var d = e.target.closest('[data-day]'); if (d) { addSchedule(+d.getAttribute('data-day')); return; }
      if (e.target.closest('#pat-add')) { addSchedule(6); return; }
      var r = e.target.closest('[data-route]');
      if (r) {
        var k2 = r.getAttribute('data-route'), n = { A: 12, B: 14, C: 9, D: 6 }[k2], rows = '';
        for (var i = 1; i <= n; i++) rows += '<tr><td>CP' + i + '</td><td>' + (k2 === 'C' ? '1F ' : '2F ') + (k2 === 'A' ? (i <= 6 ? 'A' : 'B') + '열 ' + (((i - 1) % 6) * 2 + 1) + '번' : k2 === 'B' ? (i <= 7 ? 'C' : 'D') + '열 ' + (((i - 1) % 7) * 2 + 1) + '번' : k2 === 'C' ? ['UPS-A', 'UPS-B', '배터리실 입구', '배터리 캐비닛 1', '배터리 캐비닛 3', '배터리 캐비닛 5', 'CRAC-1', 'CRAC-2', 'CRAC-3'][i - 1] : ['출입구 A', '출입구 B', '출입구 C', '하역장', '비상계단', '옥외 발전기'][i - 1]) + '</td><td>' + (i % 4 === 0 ? '열화상' : 'RGB') + '</td></tr>';
        App.modal({ title: ROUTES[k2] + ' · 체크포인트', noCancel: false, cancelText: '닫기', size: 'modal-lg', body: '<div class="table-responsive"><table class="table"><thead><tr><th>번호</th><th>위치</th><th>촬영</th></tr></thead><tbody>' + rows + '</tbody></table></div><p class="text-secondary mt-2">경로·체크포인트 편집은 관리자 화면의 평면도 편집에서 합니다.</p>' });
      }
    });
    el.addEventListener('keydown', function (e) { var r = e.target.matches && e.target.matches('tr[data-route]'); if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.target.querySelector('button').click(); } });
  }

  /* =========================================================== 안전 관리 */
  var safeUi = { tab: 'all' };
  var COLS = [['assess', '위험성평가', 'var(--danger)'], ['action', '감소대책 진행', 'var(--yellow)'], ['done', '조치 완료', 'var(--success)']];
  function safety() {
    var s = S();
    var h = App.pageHeader({ pretitle: '안전보건 · 2026년 4분기', title: '안전보건 관리', actions: '<button type="button" class="btn btn-primary" id="safe-add">' + icon('plus') + '위험성평가 추가</button>' });
    var tabs = '<div class="nav-tabs bare mb-3" role="tablist" aria-label="안전 관리 구분">' + [['all', '전체'], ['assess', '위험성평가'], ['edu', '교육·비상조치']].map(function (t) { return '<button type="button" class="tab" role="tab" data-safe-tab="' + t[0] + '" aria-selected="' + (safeUi.tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
    var body = '';
    if (safeUi.tab === 'all') {
      body = '<div class="row">' + COLS.map(function (c, ci) {
        var cards = s.safety.filter(function (x) { return x.col === c[0]; });
        return '<div class="col-4 kanban-col"><h3>' + c[1] + ' <span class="badge bg-gray-lt">' + cards.length + '</span></h3><div class="kc-list">' + cards.map(function (x) {
          var rc = x.risk === 'high' ? 'var(--orange)' : 'var(--yellow)';
          return '<div class="card safety-card" data-testid="safety-card"><span class="card-status-top" style="background:' + (c[0] === 'done' ? 'var(--success)' : rc) + '"></span>' + (x.img ? '<img class="sc-img" src="' + App.img(x.img) + '" alt="' + esc(x.title) + ' 사진" style="border-radius:8px 8px 0 0">' : '') +
            '<div class="card-body"><div class="d-flex ai-c gap-2 mb-2">' + App.riskBadge(x.risk === 'high' ? 'high' : 'caution').replace('data-testid="risk-badge"', '') + '<span class="text-secondary">' + x.id + '</span></div><h4 class="card-title">' + esc(x.title) + '</h4>' +
            '<ul class="sc-check mt-2">' + x.checks.map(function (k) { return '<li class="' + (k[1] ? 'done' : '') + '">' + icon(k[1] ? 'circleCheck' : 'square') + esc(k[0]) + '</li>'; }).join('') + '</ul>' +
            '<div class="sc-meta"><span class="d-flex ai-c gap-2">' + icon('calendar', 'icon-sm') + '기한 ' + x.due + '</span><span class="d-flex ai-c gap-2">' + icon('users', 'icon-sm') + esc(x.owner) + '</span>' +
            (ci < 2 ? '<button type="button" class="btn btn-sm ms-auto" data-next="' + x.id + '">다음 단계' + icon('chevRight', 'icon-sm') + '</button>' : '<span class="ms-auto badge bg-success-lt">' + icon('check') + '완료</span>') + '</div></div></div>';
        }).join('') + '</div></div>';
      }).join('') + '</div>';
    } else if (safeUi.tab === 'assess') {
      var rows = [['배터리실 열폭주', '로봇 진입·충전 중 배터리 랙 과열', 2, 4], ['고전압 분전반 감전', '점검자 접근 시 충전부 노출', 2, 4], ['로봇-작업자 충돌', '랙 통로 동시 작업', 3, 2], ['누수에 의한 미끄러짐', 'CRAC 하부 누수', 3, 2], ['비상구 적치물', '하역장 앞 박스 적치', 2, 2]];
      body = '<div class="card"><div class="card-header"><h3 class="card-title">위험성평가표</h3><span class="text-muted">위험도 = 가능성 × 중대성</span></div><div class="table-responsive"><table class="table"><thead><tr><th>위험요인</th><th>내용</th><th>가능성</th><th>중대성</th><th>위험도</th></tr></thead><tbody>' +
        rows.map(function (r) { var v = r[2] * r[3]; return '<tr><td class="fw-500">' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td><td><span class="badge ' + (v >= 8 ? 'bg-orange-lt' : 'bg-warning-lt') + '">' + v + ' · ' + (v >= 8 ? '높음' : '보통') + '</span></td></tr>'; }).join('') + '</tbody></table></div></div>';
    } else {
      body = '<div class="row"><div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">안전교육 기록</h3></div><div class="table-responsive"><table class="table"><thead><tr><th>일자</th><th>교육</th><th>대상</th><th>인원</th><th>강사</th></tr></thead><tbody>' +
        [['2026-12-02', '로봇 동선 내 작업 안전', '2F 작업자', '12명', '정민수'], ['2026-11-25', '배터리실 화재 초기 대응', '시설·보안팀', '9명', '최유나'], ['2026-11-18', '고전압 설비 접근 절차', '시설팀', '6명', '정민수']].map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div></div>' +
        [['flame', '화재·연기', '화재수신반 경보 → 로봇 영상 확인 → 119 신고·대피 안내', '2026-11-25 훈련'], ['droplet', '누수', '누수 센서 경보 → 전원 차단 범위 확인 → 시설팀 출동', '2026-10-30 훈련'], ['bolt', '정전·UPS 이상', 'EPMS 경보 → UPS 절체 확인 → 로봇 충전 대기', '2026-10-14 훈련']].map(function (c) {
          return '<div class="col-4"><div class="card"><div class="card-body"><div class="d-flex ai-c gap-3 mb-2"><span class="avatar-square" style="background:var(--danger-lt);color:var(--danger)">' + icon(c[0]) + '</span><h3 class="card-title">비상조치계획 · ' + c[1] + '</h3></div><p>' + c[2] + '</p><p class="text-secondary mt-2">' + c[3] + '</p></div></div></div>';
        }).join('') + '</div>';
    }
    return wrap('safety', h + '<div class="page-body">' + tabs + body + '</div>');
  }
  function safetyMount(el) {
    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-safe-tab]'); if (t) { safeUi.tab = t.getAttribute('data-safe-tab'); App.rerender(); var n = document.querySelector('[data-safe-tab="' + safeUi.tab + '"]'); if (n) n.focus(); return; }
      var nx = e.target.closest('[data-next]');
      if (nx) { var c = S().safety.filter(function (x) { return x.id === nx.getAttribute('data-next'); })[0]; c.col = c.col === 'assess' ? 'action' : 'done'; if (c.col === 'done') c.checks.forEach(function (k) { k[1] = true; }); DB.save(); App.toast('단계 이동', c.title + ' → ' + (c.col === 'action' ? '감소대책 진행' : '조치 완료')); App.rerender(); return; }
      if (e.target.closest('#safe-add')) {
        App.modal({ title: '위험성평가 추가', okText: '추가', body: '<div class="mb-field"><label class="form-label" for="sa-title">위험요인</label><input class="form-control" id="sa-title" placeholder="예: 하역장 지게차와 로봇 동선 교차"><div class="invalid-feedback" id="sa-err"></div></div>' +
          '<div class="form-row"><div class="mb-field"><label class="form-label" for="sa-risk">위험도</label><select class="form-select" id="sa-risk"><option value="high">높음</option><option value="caution" selected>주의</option></select></div><div class="mb-field"><label class="form-label" for="sa-owner">담당</label><select class="form-select" id="sa-owner"><option>최유나</option><option>정민수</option><option>오세훈</option></select></div></div>',
          onOk: function (m) { var tt = m.querySelector('#sa-title').value.trim(); if (!tt) { m.querySelector('#sa-title').classList.add('is-invalid'); m.querySelector('#sa-err').textContent = '위험요인을 입력하세요'; return false; }
            var s = S(); s.safety.unshift({ id: 'S' + (s.safety.length + 1), col: 'assess', title: tt, risk: m.querySelector('#sa-risk').value, owner: m.querySelector('#sa-owner').value, due: '12-20', checks: [['감소대책 수립', false]] }); DB.save(); safeUi.tab = 'all'; App.toast('위험성평가 추가됨', tt); App.rerender(); } });
      }
    });
  }

  /* =========================================================== 견적 */
  var qd = null;
  function calcQuote(q) {
    var rent = q.robots * 3200000 * q.months, ctl = q.area * 1200 * q.months, sur = q.hours === '24' ? Math.round(ctl * .3) : 0, setup = 15000000;
    var sub = rent + ctl + sur + setup, vat = Math.round(sub * .1);
    return { rent: rent, ctl: ctl, sur: sur, setup: setup, sub: sub, vat: vat, total: sub + vat };
  }
  function quoteDoc(q) {
    var c = calcQuote(q), W = App.won;
    var row = function (n, name, desc, qty, unit, amt) { return '<tr><td class="text-muted">' + n + '</td><td><div class="fw-500">' + name + '</div><div class="text-secondary">' + desc + '</div></td><td class="num">' + qty + '</td><td class="num">' + unit + '</td><td class="num">' + amt + '</td></tr>'; };
    return '<div class="inv-parties"><div><h3>공급자</h3><address>코빅스로보틱스(가상)<br>경기 성남시 분당구(가상 주소)<br>영업 담당 · sales@korvix.example<br>02-0000-0000(가상)</address></div>' +
      '<div class="right"><h3>고객</h3><address>가람클라우드(가상)<br>판교 제1센터<br>관제 면적 ' + W(q.area) + '㎡<br>운영 ' + (q.hours === '24' ? '24시간' : '주간 12시간') + ' · ' + q.months + '개월</address></div></div>' +
      '<div class="inv-title">견적 KQ-2026-031</div>' +
      '<div class="table-responsive"><table class="table inv-table"><thead><tr><th style="width:1%"></th><th>품목</th><th class="num">수량</th><th class="num">단가(원)</th><th class="num">금액(원)</th></tr></thead><tbody>' +
      row(1, '보안관제로봇 임대', '사족보행 순찰 로봇 · 정비 포함', q.robots + '대 × ' + q.months + '개월', W(3200000), W(c.rent)) +
      row(2, '통합 관제 서비스', '관제 면적 기준 월 관제료', W(q.area) + '㎡ × ' + q.months + '개월', W(1200), W(c.ctl)) +
      row(3, '24시간 운영 할증', '관제 서비스의 30%', q.hours === '24' ? '적용' : '미적용', '—', W(c.sur)) +
      row(4, '초기 구축', '평면도 등록·경로 설정·연동 설정', '1식', W(15000000), W(c.setup)) +
      '<tr class="sum-row"><td colspan="4" class="num">소계</td><td class="num">' + W(c.sub) + '</td></tr><tr class="sum-row"><td colspan="4" class="num">부가세 10%</td><td class="num">' + W(c.vat) + '</td></tr>' +
      '<tr class="total-row"><td colspan="4" class="num">합계</td><td class="num" data-testid="quote-total">' + W(c.total) + '원</td></tr></tbody></table></div>' +
      '<p class="inv-note">가상 단가로 계산한 샘플 견적입니다. 실제 단가표와 운영 조건은 협의 후 확정합니다.</p>';
  }
  function quote() {
    var s = S(); qd = { area: s.quote.area, robots: s.quote.robots, hours: s.quote.hours, months: s.quote.months };
    var h = App.pageHeader({ pretitle: '견적 · KQ-2026-031', title: '관제 서비스 견적', actions: '<button type="button" class="btn" id="q-print">' + icon('printer') + '견적서 인쇄</button><button type="button" class="btn btn-primary" id="q-save" data-testid="quote-save">' + icon('check') + '견적 저장</button>' });
    var b = '<div class="page-body"><div class="card mb-3 no-print"><div class="card-header"><h3 class="card-title">견적 조건</h3><span class="text-muted" id="q-saved">' + (s.quote.savedAt ? '저장됨 · ' + s.quote.savedAt : '저장 전 · 바꾸면 바로 계산') + '</span></div><div class="card-body"><div class="form-row" style="--cols:4">' +
      '<div><label class="form-label" for="q-area">관제 면적(㎡)</label><input class="form-control tnum" id="q-area" type="number" min="100" step="100" data-testid="quote-area" value="' + qd.area + '"></div>' +
      '<div><label class="form-label" for="q-robots">로봇 수(대)</label><input class="form-control tnum" id="q-robots" type="number" min="1" max="50" data-testid="quote-robots" value="' + qd.robots + '"></div>' +
      '<div><label class="form-label" for="q-hours">운영 시간</label><select class="form-select" id="q-hours" data-testid="quote-hours"><option value="24"' + (qd.hours === '24' ? ' selected' : '') + '>24시간</option><option value="12"' + (qd.hours === '12' ? ' selected' : '') + '>주간 12시간</option></select></div>' +
      '<div><label class="form-label" for="q-months">계약 기간(개월)</label><input class="form-control tnum" id="q-months" type="number" min="1" max="60" data-testid="quote-months" value="' + qd.months + '"></div></div>' +
      '<div class="invalid-feedback" id="q-err"></div></div></div>' +
      '<div class="card invoice-doc" data-testid="quote-doc"><div class="card-body" id="q-doc">' + quoteDoc(qd) + '</div></div></div>';
    return wrap('quote', h + b);
  }
  function quoteMount(el) {
    var upd = function () {
      var a = +el.querySelector('#q-area').value, r = +el.querySelector('#q-robots').value, mo = +el.querySelector('#q-months').value;
      var err = !(a >= 100) ? '관제 면적은 100㎡ 이상' : !(r >= 1 && r <= 50) ? '로봇 수는 1~50대' : !(mo >= 1 && mo <= 60) ? '계약 기간은 1~60개월' : '';
      el.querySelector('#q-err').textContent = err ? err + '로 입력하세요' : '';
      el.querySelector('#q-save').disabled = !!err;
      if (err) return;
      qd = { area: a, robots: r, hours: el.querySelector('#q-hours').value, months: mo };
      el.querySelector('#q-doc').innerHTML = quoteDoc(qd);
      el.querySelector('#q-saved').textContent = '저장되지 않은 변경';
    };
    ['#q-area', '#q-robots', '#q-months'].forEach(function (k) { el.querySelector(k).addEventListener('input', upd); });
    el.querySelector('#q-hours').addEventListener('change', upd);
    el.querySelector('#q-save').addEventListener('click', function () {
      var s = S(); s.quote = { area: qd.area, robots: qd.robots, hours: qd.hours, months: qd.months, savedAt: '2026-12-06 ' + DB.now() }; DB.save();
      el.querySelector('#q-saved').textContent = '저장됨 · ' + s.quote.savedAt; App.toast('견적 저장됨', '합계 ' + App.won(calcQuote(qd).total) + '원');
    });
    el.querySelector('#q-print').addEventListener('click', function () { window.print(); });
  }

  /* =========================================================== 보고서 */
  function reports() {
    var s = S();
    var h = App.pageHeader({ pretitle: '보고서 · 검토·승인·발행', title: '운영 보고서', actions: '<button type="button" class="btn btn-primary" id="rp-new">' + icon('plus') + '보고서 생성</button>' });
    var act = function (r) {
      if (r.state === 'draft') return '<button type="button" class="btn btn-sm" data-rp="review" data-id="' + r.id + '">' + icon('send') + '검토 요청</button>';
      if (r.state === 'review') return '<button type="button" class="btn btn-sm" data-rp="approve" data-id="' + r.id + '">' + icon('check') + '승인</button>';
      if (r.state === 'approved') return '<button type="button" class="btn btn-sm btn-primary" data-rp="publish" data-id="' + r.id + '">' + icon('file') + '발행</button>';
      return '<button type="button" class="btn btn-sm" data-rp="download" data-id="' + r.id + '">' + icon('download') + '다운로드</button>';
    };
    var main = s.reports.filter(function (r) { return r.kind !== '중대재해 예방 보고서'; }), sq = s.reports.filter(function (r) { return r.kind === '중대재해 예방 보고서'; });
    var table = function (list, testid) { return '<div class="table-responsive"><table class="table"' + (testid ? ' data-testid="' + testid + '"' : '') + '><thead><tr><th>번호</th><th>종류</th><th>기간</th><th>작성</th><th>상태</th><th>최근 변경</th><th><span class="sr-only">동작</span></th></tr></thead><tbody>' + list.map(function (r) {
      var st = DB.REPORT_STATE[r.state];
      return '<tr data-report="' + r.id + '"><td class="text-muted nowrap">' + r.id + '</td><td class="fw-500 nowrap">' + esc(r.kind) + '</td><td class="nowrap">' + esc(r.period) + '</td><td>' + esc(r.author) + '</td><td><span class="badge ' + st.cls + '" data-testid="report-state">' + st.label + '</span></td><td class="text-muted tnum nowrap" title="' + esc(r.log.join(' / ')) + '">' + r.updated + '</td><td class="td-act">' + act(r) + '</td></tr>';
    }).join('') + '</tbody></table></div>'; };
    var months = [['7월', 5], ['8월', 6], ['9월', 5], ['10월', 7], ['11월', 6], ['12월', s.reports.filter(function (r) { return r.state === 'published' && /^12-/.test(r.updated); }).length]];
    var b = '<div class="page-body"><div class="row"><div class="col-8"><div class="card" data-testid="report-table-card"><div class="card-header"><div style="margin-right:auto"><h3 class="card-title">보고서 목록</h3><div class="card-desc">작성 중 → 검토 중 → 승인 → 발행. 발행한 보고서만 내려받습니다.</div></div></div>' + table(main, 'report-table') + '</div></div>' +
      '<div class="col-4"><div class="card"><div class="card-header"><h3 class="card-title">발행 이력</h3><span class="text-muted">월별 발행 수</span></div><div class="card-body"><div class="bar-list">' +
      months.map(function (m) { return '<div class="bar-row"><div class="bar-fill"><i style="width:' + (m[1] / 8 * 100) + '%"></i><span>2026년 ' + m[0] + '</span></div><b>' + m[1] + '건</b></div>'; }).join('') + '</div>' +
      '<div class="subheader mt-3 mb-2">최근 변경</div><ul class="timeline">' + s.reports.slice(0, 3).map(function (r) { return '<li><span class="tl-time">' + esc(r.log[r.log.length - 1]) + '</span><span class="tl-text">' + r.id + ' ' + esc(r.kind) + '</span></li>'; }).join('') + '</ul></div></div></div></div>' +
      '<div class="row"><div class="col-12"><div class="card"><div class="card-header"><div style="margin-right:auto"><h3 class="card-title">중대재해 예방 보고서</h3><div class="card-desc">안전보건 확보의무 이행 현황 · 분기별</div></div></div>' + table(sq) + '</div></div></div></div>';
    return wrap('reports', h + b);
  }
  function reportFile(r) {
    var s = S(), res = s.events.filter(function (e) { return e.state === 'resolved'; });
    var rows = (r.kind === '이벤트 대응 결과' ? res : s.events).map(function (e) { return '<tr><td>' + e.id + '</td><td>' + esc(e.type) + '</td><td>' + esc(e.loc) + '</td><td>' + DB.RISK[e.risk].label + '</td><td>' + DB.EV_STATE[e.state] + '</td><td>' + esc(e.note || '') + '</td></tr>'; }).join('');
    return '<!doctype html><html lang="ko"><meta charset="utf-8"><title>' + r.id + ' ' + esc(r.kind) + '</title><style>body{font-family:system-ui,sans-serif;margin:40px;color:#262626}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:6px 8px;text-align:left;font-size:13px}h1{font-size:20px}</style>' +
      '<h1>' + esc(r.kind) + ' — ' + esc(r.period) + '</h1><p>KORVIX 관제(가상) · 판교 제1센터 · 보고서 번호 ' + r.id + ' · 시연용 샘플 데이터</p><p>조치 완료 ' + res.length + '건 / 전체 ' + s.events.length + '건 · 미조치 ' + DB.openEvents().length + '건</p>' +
      '<table><tr><th>번호</th><th>유형</th><th>위치</th><th>위험등급</th><th>상태</th><th>조치 내용</th></tr>' + rows + '</table><h2 style="font-size:16px;margin-top:24px">검토·승인·발행 이력</h2><ul>' + r.log.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></html>';
  }
  function reportsMount(el) {
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rp]');
      if (b) {
        var r = S().reports.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0], k = b.getAttribute('data-rp'), t = '12-06 ' + DB.now();
        if (k === 'download') { App.download('KORVIX_' + r.id + '_' + r.kind.replace(/\s/g, '') + '.html', reportFile(r), 'text/html;charset=utf-8'); App.toast('다운로드', r.id + ' ' + r.kind + ' (HTML)'); return; }
        var next = { review: ['review', '검토 요청'], approve: ['approved', '승인 ' + me().name], publish: ['published', '발행'] }[k];
        r.state = next[0]; r.updated = t; r.log.push(t + ' ' + next[1]); DB.save(); App.toast('보고서 ' + DB.REPORT_STATE[r.state].label, r.id + ' ' + r.kind); App.rerender();
        var nb = document.querySelector('tr[data-report="' + r.id + '"] [data-rp]'); if (nb) nb.focus();
        return;
      }
      if (e.target.closest('#rp-new')) {
        App.modal({ title: '보고서 생성', okText: '생성', body: '<div class="mb-field"><label class="form-label" for="rp-kind">종류</label><select class="form-select" id="rp-kind"><option>이벤트 대응 결과</option><option>주간 운영보고서</option><option>월간 운영보고서</option><option>중대재해 예방 보고서</option></select></div>' +
          '<div class="mb-field"><label class="form-label" for="rp-period">기간</label><input class="form-control" id="rp-period" value="2026-12-06"></div><p class="text-secondary">조치 완료 ' + S().events.filter(function (x) { return x.state === 'resolved'; }).length + '건과 대응 이력이 본문에 들어갑니다.</p>',
          onOk: function (m) {
            var s = S(), kind = m.querySelector('#rp-kind').value, id = 'RP-N' + DB.pad(s.reportSeq++), t = '12-06 ' + DB.now();
            s.reports.unshift({ id: id, kind: kind, period: m.querySelector('#rp-period').value || '2026-12-06', author: me().name, state: 'draft', updated: t, log: [t + ' 작성 ' + me().name] });
            DB.save(); App.toast('보고서 생성됨', id + ' ' + kind + ' · 작성 중'); App.rerender();
          } });
      }
    });
  }

  /* =========================================================== 운영 분석 */
  var anUi = { period: 'month' };
  function analytics() {
    var mo = anUi.period === 'month';
    var st = mo ? [['가동률', '96.2%', '+1.1%', 'activity', 'primary', 1], ['순찰 수행률', '91%', '+3%', 'route', 'success', 1], ['이벤트', '48건', '+6', 'alert', 'orange', -1], ['평균 대응시간', '7분 12초', '-9%', 'clock', 'info', 1], ['오탐률', '6.3%', '-1.2%', 'target', 'warning', 1], ['통신 장애', '3회', '+1', 'wifi', 'danger', -1], ['충전 회수', '412회', '+18', 'bolt', 'warning', 0], ['점검 완료', '11 / 12건', '92%', 'tool', 'success', 1]]
      : [['가동률', '95.4%', '-0.4%', 'activity', 'primary', -1], ['순찰 수행률', '93%', '+2%', 'route', 'success', 1], ['이벤트', '11건', '-3', 'alert', 'orange', 1], ['평균 대응시간', '6분 51초', '-5%', 'clock', 'info', 1], ['오탐률', '5.1%', '-0.8%', 'target', 'warning', 1], ['통신 장애', '1회', '0', 'wifi', 'danger', 0], ['충전 회수', '96회', '+4', 'bolt', 'warning', 0], ['점검 완료', '3 / 3건', '100%', 'tool', 'success', 1]];
    var h = App.pageHeader({ pretitle: '운영 분석 · ' + (mo ? '최근 30일' : '최근 7일'), title: '운영 분석', sub: '판교 제1센터 로봇 6대 운영 지표', actions: '<div class="btn-group" role="group" aria-label="기간"><button type="button" class="btn" data-an="week" aria-pressed="' + !mo + '">주간</button><button type="button" class="btn" data-an="month" aria-pressed="' + mo + '">월간</button></div>' });
    var lt = { primary: ['var(--primary-lt)', 'var(--primary)'], success: ['var(--success-lt)', 'var(--success)'], orange: ['var(--orange-lt)', 'var(--orange)'], info: ['var(--info-lt)', 'var(--info)'], warning: ['var(--warning-lt)', 'var(--warning)'], danger: ['var(--danger-lt)', 'var(--danger)'] };
    var b = '<div class="page-body"><div class="row">' + st.map(function (x) {
      var c = lt[x[4]]; return '<div class="col-3"><div class="card" data-testid="analytics-stat"><div class="card-body" style="padding:16px;display:flex;align-items:center;gap:12px"><span class="avatar-square" style="background:' + c[0] + ';color:' + c[1] + '">' + icon(x[3]) + '</span><div style="min-width:0"><div class="subheader">' + x[0] + '</div><div class="fw-600" style="color:var(--heading)">' + x[1] + '</div></div>' +
        '<span class="ms-auto fw-500 ' + (x[5] > 0 ? 'text-success' : x[5] < 0 ? 'text-danger' : 'text-muted') + '" style="font-size:12.25px;white-space:nowrap">' + x[2] + '</span></div></div></div>';
    }).join('') + '</div>';
    var labels = mo ? ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'] : ['11/30', '12/1', '12/2', '12/3', '12/4', '12/5', '12/6'];
    var up = mo ? [92, 93, 93.5, 94, 93, 94.5, 95, 95.2, 94.8, 95.6, 96, 96.2] : [95, 96, 95.5, 94.8, 95.9, 95.6, 95.4];
    var pr = mo ? [84, 85, 86, 85, 87, 88, 87, 89, 90, 89, 90, 91] : [92, 94, 93, 92, 94, 93, 93];
    var types = mo ? [['열 이상', 14, 'var(--orange)'], ['누수', 6, 'var(--info)'], ['비인가 인원', 5, 'var(--danger)'], ['랙 도어 개방', 11, 'var(--yellow)'], ['연기(오탐 포함)', 4, 'var(--danger)'], ['과전류', 3, 'var(--primary)'], ['로봇 이상', 5, '#737373']] : [['열 이상', 3, 'var(--orange)'], ['누수', 1, 'var(--info)'], ['비인가 인원', 1, 'var(--danger)'], ['랙 도어 개방', 3, 'var(--yellow)'], ['연기(오탐 포함)', 1, 'var(--danger)'], ['과전류', 1, 'var(--primary)'], ['로봇 이상', 1, '#737373']];
    var mx = Math.max.apply(null, types.map(function (t) { return t[1]; }));
    b += '<div class="row"><div class="col-6"><div class="card"><div class="card-header borderless"><div style="margin-right:auto"><div class="subheader">가동률 · 순찰 수행률</div><div class="h1">' + up[up.length - 1] + '%<span class="trend text-success">' + (mo ? '+1.1%' : '-0.4%') + '</span></div></div><div class="legend"><span><i style="background:#066FD1"></i>가동률</span><span><i style="background:#008424"></i>순찰 수행률</span></div></div>' +
      '<div class="card-body">' + Charts.axisLine(labels, [{ color: '#066FD1', vals: up }, { color: '#008424', vals: pr }], 596, 240, { min: 80, max: 100 }) + '</div></div></div>' +
      '<div class="col-6"><div class="card"><div class="card-header borderless"><h3 class="card-title">이벤트 유형별 건수</h3><span class="text-muted">' + (mo ? '최근 30일' : '최근 7일') + '</span></div><div class="card-body"><div style="display:flex;flex-direction:column;gap:10px">' +
      types.map(function (t) { return '<div class="d-flex ai-c gap-3"><span style="width:110px;flex:none">' + t[0] + '</span><div style="flex:1;height:20px;background:var(--ink-04);border-radius:4px;overflow:hidden"><div style="height:100%;width:' + (t[1] / mx * 100) + '%;background:' + t[2] + ';border-radius:4px"></div></div><b class="fw-500 tnum" style="width:36px;text-align:right">' + t[1] + '</b></div>'; }).join('') +
      '</div><div class="d-flex mt-3"><span class="text-muted">평균 대응시간 목표 10분 이내</span><span class="ms-auto text-success fw-600">' + (mo ? '94%' : '100%') + ' 달성</span></div></div></div></div></div>';
    b += '<div class="row"><div class="col-8"><div class="card"><div class="card-header"><h3 class="card-title">사이트별 성과</h3></div><div class="table-responsive"><table class="table"><thead><tr><th>사이트</th><th>로봇</th><th>가동률</th><th>순찰 수행률</th><th>이벤트</th><th>평균 대응</th></tr></thead><tbody>' +
      [['판교 제1센터', 6, '96.2%', '91%', mo ? 48 : 11, '7:12'], ['가산 제2센터', 4, '94.8%', '89%', mo ? 31 : 8, '8:05'], ['평택 DR센터', 3, '97.1%', '95%', mo ? 12 : 2, '6:30'], ['송도 엣지센터', 2, '구축 중', '—', 0, '—']].map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i === 0 ? ' class="fw-500"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div></div>' +
      '<div class="col-4"><div class="card"><div class="card-header"><h3 class="card-title">최근 조치</h3><a class="btn-inline link" href="#/events">전체' + icon('chevRight', 'icon-sm') + '</a></div><div class="card-body"><ul class="timeline">' +
      S().events.filter(function (e) { return e.state === 'resolved'; }).slice(0, 4).map(function (e) { return '<li><span class="tl-time">' + (e.resolvedAt || e.time) + ' · ' + e.id + '</span><span class="tl-text">' + esc(e.type) + ' — ' + esc(e.note) + '</span></li>'; }).join('') + '</ul></div></div></div></div></div>';
    return wrap('analytics', h + b);
  }
  function analyticsMount(el) { el.addEventListener('click', function (e) { var b = e.target.closest('[data-an]'); if (b) { anUi.period = b.getAttribute('data-an'); App.rerender(); } }); }

  /* =========================================================== 영상 관제 (메뉴 '영상 관제' — 관제 현황의 실시간 영상 카드를 전용 화면으로) */
  var vidUi = { robot: 'R-02', mode: 'rgb' };
  function video() {
    var s = S(), r = DB.robot(vidUi.robot) || s.robots[0], m = vidUi.mode;
    var liveN = s.robots.filter(function (x) { return !camSrc(x.id, m).ph; }).length;
    var modeBtns = '<div class="btn-group" role="group" aria-label="카메라 종류">' +
      '<button type="button" class="btn" data-vid-mode="rgb" data-testid="video-mode-rgb" aria-pressed="' + (m === 'rgb') + '">RGB</button><button type="button" class="btn" data-vid-mode="thermal" data-testid="video-mode-thermal" aria-pressed="' + (m === 'thermal') + '">열화상</button></div>';
    var h = App.pageHeader({ pretitle: '판교 제1센터 · 카메라 ' + (s.robots.length * 2) + '채널 · 수신 ' + liveN + '대', title: '영상 관제',
      actions: modeBtns + '<a class="btn btn-primary" data-testid="page-primary-btn" href="#/control?robot=' + r.id + '">' + icon('steering') + '원격 제어</a>' });
    var f = DB.ev('EV-1206-014');
    var b = '<div class="page-body"><div class="row">' +
      '<div class="col-8"><div class="card" data-testid="video-main"><div class="card-header"><h3 class="card-title">선택 채널 · ' + r.id + ' ' + r.name + '</h3>' + App.robotState(r) + '</div>' +
      '<div class="card-body">' + videoFrame(r.id, m, true) +
      '<div class="vid-meta mt-3"><div><span class="subheader">위치</span><b>' + esc(r.loc) + '</b></div><div><span class="subheader">배터리</span><b class="tnum">' + r.battery + '%</b></div>' +
      '<div><span class="subheader">통신</span><b class="tnum">' + (r.state === 'offline' ? '끊김 · ' + r.lastSeen : r.latency + 'ms') + '</b></div><div><span class="subheader">장치 경고</span><b>' + (r.warn ? esc(r.warn) : '없음') + '</b></div></div>' +
      '<p class="text-secondary mt-2">샘플 정지 이미지 · 실제 스트리밍은 구축 범위</p></div></div></div>' +
      '<div class="col-4 col-stack"><div class="card"><div class="card-header"><h3 class="card-title">로봇 선택</h3><span class="text-muted">' + s.robots.length + '대</span></div><div class="pick-list" role="group" aria-label="영상 로봇 선택">' +
      s.robots.map(function (x) {
        return '<button type="button" class="pick-item" data-vid-robot="' + x.id + '" data-testid="video-robot" aria-pressed="' + (x.id === r.id) + '"><span class="pi-main"><b>' + x.id + '</b> ' + x.name + '<span class="pi-sub">' + esc(x.loc) + '</span></span>' + App.robotState(x) + '</button>';
      }).join('') + '</div></div>' +
      (f ? '<div class="card"><div class="card-header"><h3 class="card-title">이벤트 연계 영상</h3>' + App.riskBadge(f.risk) + '</div><div class="card-body">' +
        '<div class="video-frame"><img src="' + App.img(m === 'rgb' ? f.rgb : f.img) + '" alt="' + esc(f.loc) + ' ' + (m === 'rgb' ? 'RGB' : '열화상') + ' 스냅샷(샘플)"><div class="img-caption">' + f.id + ' · ' + esc(f.loc) + ' · ' + f.time + '</div></div>' +
        '<div class="d-flex ai-c gap-2 mt-3"><span class="text-secondary" style="flex:1">' + esc(f.type) + ' · ' + DB.EV_STATE[f.state] + '</span><a class="btn" href="#/events/' + f.id + '">' + icon('eye') + '이벤트 보기</a></div></div></div>' : '') +
      '</div></div>';
    b += '<div class="row">' + s.robots.map(function (x) {
      return '<div class="col-4"><div class="card' + (x.id === r.id ? ' card-selected' : '') + '" data-testid="video-tile"><div class="card-header"><h3 class="card-title">' + x.id + ' ' + x.name + '</h3>' + App.robotState(x) + '</div><div class="card-body">' + videoFrame(x.id, m) +
        '<div class="d-flex gap-2 mt-3"><button type="button" class="btn" style="flex:1" data-vid-robot="' + x.id + '" aria-pressed="' + (x.id === r.id) + '">' + icon('maximize') + '크게 보기</button><a class="btn" style="flex:1" href="#/control?robot=' + x.id + '">' + icon('steering') + '원격 제어</a></div></div></div></div>';
    }).join('') + '</div></div>';
    return wrap('video', h + b);
  }
  function videoMount(el) {
    el.addEventListener('click', function (e) {
      var md = e.target.closest('[data-vid-mode]'); if (md) { vidUi.mode = md.getAttribute('data-vid-mode'); App.rerender(); var n = document.querySelector('[data-vid-mode="' + vidUi.mode + '"]'); if (n) n.focus(); return; }
      var rb = e.target.closest('[data-vid-robot]'); if (rb) { vidUi.robot = rb.getAttribute('data-vid-robot'); homeUi.cam.robot = vidUi.robot; App.rerender(); window.scrollTo(0, 0); var n2 = document.querySelector('.pick-item[data-vid-robot="' + vidUi.robot + '"]'); if (n2) n2.focus({ preventScroll: true }); }
    });
  }

  /* =========================================================== 구역 (메뉴 '구역' — 층별 구역·위험구역·커버리지) */
  var ZONES = [
    { id: 'row-A', floor: '2F', name: '서버실 A열', kind: '서버 랙 열', rect: { x: 516, y: 138, w: 562, h: 62 }, cov: 96, robots: ['R-01'], route: '경로 A', ev: /랙 A-/, at: /A열/ },
    { id: 'row-B', floor: '2F', name: '서버실 B열', kind: '서버 랙 열', rect: { x: 516, y: 258, w: 562, h: 62 }, cov: 92, robots: ['R-01'], route: '경로 A', ev: /랙 B-/, at: /B열/ },
    { id: 'row-C', floor: '2F', name: '서버실 C열', kind: '서버 랙 열', rect: { x: 516, y: 378, w: 562, h: 62 }, cov: 88, robots: ['R-02'], route: '경로 B', ev: /랙 C-/, at: /C열/ },
    { id: 'row-D', floor: '2F', name: '서버실 D열', kind: '서버 랙 열', rect: { x: 516, y: 498, w: 562, h: 62 }, cov: 81, robots: ['R-02'], route: '경로 B', ev: /랙 D-/, at: /D열/ },
    { id: 'z-gate', zone: 'z-gate', floor: '2F', name: '출입구 C 전실', kind: '출입구', cov: 74, robots: ['R-03'], route: '경로 D', ev: /출입구 C/, at: /출입구/ },
    { id: 'z-ups', zone: 'z-ups', floor: '2F', name: 'UPS 전기실(고전압)', kind: '전기 설비', cov: 0, robots: [], route: '없음(사각지대)', ev: /UPS 전기실/, at: /UPS 전기실/ },
    { id: 'z-wait', zone: 'z-wait', floor: '2F', name: '로봇 대기 구역', kind: '로봇 대기', cov: 100, robots: ['R-03'], route: '대기', ev: null, at: /대기 구역/ },
    { id: 'z-power', zone: 'z-power', floor: '1F', name: '전력실', kind: '전기 설비', cov: 64, robots: ['R-04', 'R-06'], route: '경로 C', ev: /UPS-|전력실/, at: /전력실/ },
    { id: 'z-battery', zone: 'z-battery', floor: '1F', name: '배터리실', kind: '배터리', cov: 52, robots: ['R-04', 'R-05'], route: '경로 C', ev: /배터리실/, at: /배터리실/ },
    { id: 'z-crac', zone: 'z-crac', floor: '1F', name: '항온항습기 구역', kind: '공조 설비', cov: 70, robots: ['R-05'], route: '경로 C', ev: /CRAC|항온항습/, at: /CRAC|항온항습/ },
    { id: 'z-charge', zone: 'z-charge', floor: '1F', name: '충전 스테이션', kind: '충전', cov: 100, robots: ['R-04'], route: '충전', ev: null, at: /충전 스테이션/ }
  ];
  var zoneUi = { floor: '', sel: 'row-B' };
  function zoneInfo(z) {
    var s = S(), fz = z.zone ? s.floor.zones.filter(function (x) { return x.id === z.zone; })[0] : null;
    var type = fz ? fz.type : 'normal';
    var evs = z.ev ? s.events.filter(function (e) { return e.floor === z.floor && z.ev.test(e.loc); }) : [];
    var open = evs.filter(function (e) { return e.state !== 'resolved'; });
    var here = s.robots.filter(function (r) { return r.floor === z.floor && z.at.test(r.loc); });
    var rect = fz ? { x: fz.x, y: fz.y, w: fz.w, h: fz.h } : z.rect;
    return { type: type, label: { normal: '일반', hazard: '위험구역', restricted: '진입 제한' }[type], evs: evs, open: open, here: here, rect: rect, cov: type === 'restricted' ? null : z.cov };
  }
  function zoneTypeBadge(t) {
    return t === 'restricted' ? '<span class="badge bg-danger-lt">' + icon('ban') + '진입 제한</span>' : t === 'hazard' ? '<span class="badge bg-orange-lt">' + icon('alert') + '위험구역</span>' : '<span class="badge bg-gray-lt">' + icon('square') + '일반</span>';
  }
  function zonesScreen() {
    var s = S();
    var list = ZONES.filter(function (z) { return !zoneUi.floor || z.floor === zoneUi.floor; });
    if (!list.some(function (z) { return z.id === zoneUi.sel; })) zoneUi.sel = list[0].id;
    var z = ZONES.filter(function (x) { return x.id === zoneUi.sel; })[0], zi = zoneInfo(z);
    var nHaz = 0, nRes = 0; ZONES.forEach(function (x) { var t = zoneInfo(x).type; if (t === 'hazard') nHaz++; if (t === 'restricted') nRes++; });
    var h = App.pageHeader({ pretitle: '판교 제1센터 · 구역 ' + ZONES.length + '곳 · 위험구역 ' + nHaz + ' · 진입 제한 ' + nRes, title: '구역 현황',
      actions: '<a class="btn" href="#/floor">' + icon('map') + '평면도 열기</a>' + (me().admin ? '<a class="btn btn-primary" href="admin.html#/floor-editor">' + icon('vector') + '구역 편집</a>' : '') });
    var tabs = '<div class="nav-tabs" role="tablist" aria-label="층 선택">' + [['', '전체'], ['2F', '2F 전산실'], ['1F', '1F 전력·배터리실']].map(function (t) { return '<button type="button" class="tab" role="tab" data-zfloor="' + t[0] + '" aria-selected="' + (zoneUi.floor === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
    var b = '<div class="page-body"><div class="row">' +
      '<div class="col-4"><div class="card" data-testid="zone-list"><div class="card-header"><h3 class="card-title">구역 목록</h3><span class="text-muted">' + list.length + '곳</span></div>' +
      '<div style="padding:0 20px">' + tabs + '</div><div class="pick-list" role="group" aria-label="구역 선택">' +
      list.map(function (x) {
        var i = zoneInfo(x);
        return '<button type="button" class="pick-item" data-zone-pick="' + x.id + '" data-testid="zone-item" aria-pressed="' + (x.id === z.id) + '"><span class="pi-main"><b>' + x.floor + ' ' + esc(x.name) + '</b><span class="pi-sub">' + esc(x.kind) + ' · 커버리지 ' + (i.cov === null ? '경로 제외' : i.cov + '%') + (i.open.length ? ' · 미조치 ' + i.open.length + '건' : '') + '</span></span>' + zoneTypeBadge(i.type) + '</button>';
      }).join('') + '</div></div></div>' +
      '<div class="col-8"><div class="card" data-testid="zone-detail"><div class="card-header"><h3 class="card-title">' + z.floor + ' ' + esc(z.name) + '</h3>' + zoneTypeBadge(zi.type) + '</div>' +
      '<div class="card-body zone-detail"><div class="zd-map">' + Floor.svg({ floor: z.floor, layers: { hazard: true, route: true }, mini: true, highlight: zi.rect }) +
      '<ul class="minimap-legend"><li><span class="ml-ring" style="border-color:#066FD1;border-radius:3px"></span>선택 구역</li><li><span class="ml-line" style="border-color:#D33637;border-top-style:solid"></span>위험구역·진입 제한</li></ul></div>' +
      '<div><dl class="dl"><dt>층</dt><dd>' + (z.floor === '2F' ? '2F 전산실' : '1F 전력·배터리실') + '</dd><dt>구역 유형</dt><dd>' + esc(z.kind) + '</dd>' +
      '<dt>진입 상태</dt><dd data-testid="zone-state">' + (zi.type === 'restricted' ? '진입 제한 — 로봇 경로에서 제외' : zi.type === 'hazard' ? '위험구역 — 감속 순찰·관제 확인' : '일반 순찰') + '</dd>' +
      '<dt>순찰 커버리지</dt><dd>' + (zi.cov === null ? '경로 제외' : '<div class="d-flex ai-c gap-2"><span class="tnum" style="width:40px">' + zi.cov + '%</span><div class="progress" style="flex:1"><div class="progress-bar' + (zi.cov < 60 ? ' bg-danger-solid' : '') + '" style="width:' + zi.cov + '%"></div></div></div>') + '</dd>' +
      '<dt>순찰 경로</dt><dd>' + esc(z.route) + '</dd>' +
      '<dt>담당 로봇</dt><dd>' + (z.robots.length ? z.robots.map(function (id) { return '<a class="link-btn" href="#/control?robot=' + id + '">' + id + '</a>'; }).join(' ') : '<span class="text-muted">없음</span>') + '</dd>' +
      '<dt>지금 있는 로봇</dt><dd>' + (zi.here.length ? zi.here.map(function (r) { return r.id + ' ' + DB.ROBOT_STATE[r.state].label; }).join(', ') : '<span class="text-muted">없음</span>') + '</dd></dl>' +
      (me().admin ? '<p class="text-secondary mt-2">위험구역·진입 제한은 관리자 평면도 편집에서 저장한 값입니다.</p>' : '') + '</div></div></div>' +
      '<div class="card mt-3"><div class="card-header"><h3 class="card-title">이 구역 최근 이벤트</h3><span class="text-muted">' + zi.evs.length + '건</span></div>' +
      (zi.evs.length ? '<div class="table-responsive"><table class="table"><thead><tr><th>번호</th><th>유형</th><th>위험등급</th><th>상태</th><th>시각</th><th><span class="sr-only">동작</span></th></tr></thead><tbody>' +
        zi.evs.map(function (e) { return '<tr><td class="nowrap text-muted">' + e.id + '</td><td class="nowrap">' + esc(e.type) + '</td><td>' + App.riskBadge(e.risk) + '</td><td>' + App.evState(e) + '</td><td class="tnum text-muted">' + e.time + '</td><td class="td-act"><a class="link-btn" href="#/events/' + e.id + '">상세</a></td></tr>'; }).join('') + '</tbody></table></div>'
        : '<div class="card-body text-muted">오늘 이 구역에서 발생한 이벤트가 없습니다.</div>') + '</div>' +
      '<div class="d-flex gap-2 mt-3"><button type="button" class="btn" data-zone-floor="' + z.floor + '">' + icon('map') + '평면도에서 보기</button></div>' +
      '</div></div></div>';
    return wrap('zones', h + b);
  }
  function zonesMount(el) {
    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-zfloor]'); if (t) { zoneUi.floor = t.getAttribute('data-zfloor'); App.rerender(); var n = document.querySelector('[data-zfloor="' + zoneUi.floor + '"]'); if (n) n.focus(); return; }
      var p = e.target.closest('[data-zone-pick]'); if (p) { zoneUi.sel = p.getAttribute('data-zone-pick'); App.rerender(); var n2 = document.querySelector('[data-zone-pick="' + zoneUi.sel + '"]'); if (n2) n2.focus({ preventScroll: true }); if (innerWidth < 992) { var dt = document.querySelector('[data-testid=zone-detail]'); if (dt) dt.scrollIntoView({ block: 'start' }); } return; }
      var fl = e.target.closest('[data-zone-floor]'); if (fl) { floorUi.floor = fl.getAttribute('data-zone-floor'); floorUi.layers.hazard = true; floorUi.layers.coverage = true; App.go('#/floor'); }
    });
  }

  /* =========================================================== 알림 (메뉴 '알림' — 헤더 종 드롭다운의 전체 목록) */
  var alUi = { kind: '', st: '' };
  var SEC_TYPES = /비인가|도어|침입|출입/;
  function alertList() {
    var s = S(); if (!s.alertRead) s.alertRead = {};
    var list = s.events.map(function (e) {
      var sec = SEC_TYPES.test(e.type);
      return { key: 'ev-' + e.id, kind: sec ? 'security' : 'facility', kindLabel: sec ? '보안' : '시설', ic: e.icon, title: e.type + ' · ' + e.loc, sub: e.id + ' · ' + e.detector, risk: e.risk, open: e.state !== 'resolved', stLabel: DB.EV_STATE[e.state], time: e.state === 'resolved' && e.resolvedNow ? (e.resolvedAt || e.time) : e.time, href: '#/events/' + e.id, act: '이벤트 상세', defRead: e.state === 'resolved' && !e.resolvedNow };
    });
    s.robots.forEach(function (r) {
      if (r.state === 'offline') list.push({ key: 'rb-' + r.id + '-comm', kind: 'comm', kindLabel: '통신 장애', ic: 'wifi', title: r.id + ' 통신 장애', sub: r.loc + ' · 마지막 수신 ' + r.lastSeen, risk: 'high', open: true, stLabel: '미조치', time: '14:41', href: '#/control?robot=' + r.id, act: '원격 제어' });
      else if (r.state === 'error') list.push({ key: 'rb-' + r.id + '-err', kind: 'robot', kindLabel: '로봇 이상', ic: 'robot', title: r.id + ' ' + r.warn, sub: r.loc + ' · 장치 경고', risk: 'caution', open: true, stLabel: '미조치', time: '14:12', href: '#/control?robot=' + r.id, act: '원격 제어' });
      if (r.battery < 30 && r.state !== 'offline') list.push({ key: 'rb-' + r.id + '-batt', kind: 'robot', kindLabel: '로봇 이상', ic: 'battery', title: r.id + ' 배터리 ' + r.battery + '%', sub: r.loc + ' · 30% 미만' + (r.state === 'charging' ? ' · 충전 중' : ''), risk: 'info', open: r.state !== 'charging', stLabel: r.state === 'charging' ? '충전 중' : '미조치', time: '14:05', href: '#/control?robot=' + r.id, act: '원격 제어' });
    });
    list.forEach(function (a) { a.read = s.alertRead[a.key] != null ? !!s.alertRead[a.key] : !!a.defRead; });
    list.sort(function (a, b) { return (b.open - a.open) || (a.time < b.time ? 1 : -1); });
    return list;
  }
  function alertsScreen() {
    var all = alertList();
    var nOpen = all.filter(function (a) { return a.open; }).length, nUnread = all.filter(function (a) { return !a.read; }).length;
    var list = all.filter(function (a) { return (!alUi.kind || a.kind === alUi.kind) && (!alUi.st || (alUi.st === 'open' ? a.open : alUi.st === 'done' ? !a.open : !a.read)); });
    var h = App.pageHeader({ pretitle: '실시간 경고 · 미조치 ' + nOpen + '건 · 읽지 않음 ' + nUnread + '건', title: '알림 센터',
      actions: '<button type="button" class="btn" id="al-readall" data-testid="alerts-read-all"' + (nUnread ? '' : ' disabled') + '>' + icon('check') + '모두 읽음 표시</button>' });
    var tabs = '<div class="nav-tabs" role="tablist" aria-label="알림 유형">' + [['', '전체'], ['security', '보안'], ['facility', '시설'], ['robot', '로봇 이상'], ['comm', '통신 장애']].map(function (t) {
      var n = t[0] ? all.filter(function (a) { return a.kind === t[0]; }).length : all.length;
      return '<button type="button" class="tab" role="tab" data-al-kind="' + t[0] + '" aria-selected="' + (alUi.kind === t[0]) + '">' + t[1] + ' <span class="text-muted tnum">' + n + '</span></button>'; }).join('') + '</div>';
    var colMap = { critical: ['var(--danger-lt)', 'var(--danger)'], high: ['var(--orange-lt)', 'var(--orange)'], caution: ['var(--warning-lt)', 'var(--warning)'], info: ['var(--info-lt, var(--gray-lt))', 'var(--info)'] };
    var b = '<div class="page-body"><div class="row"><div class="col-8"><div class="card" data-testid="alerts-list"><div class="card-header" style="flex-wrap:wrap"><h3 class="card-title" style="margin-right:auto">알림 목록</h3>' +
      '<label class="sr-only" for="al-st">처리 상태</label><select class="form-select" id="al-st" style="width:150px">' + [['', '상태 전체'], ['open', '미조치'], ['done', '조치 완료'], ['unread', '읽지 않음']].map(function (o) { return '<option value="' + o[0] + '"' + (alUi.st === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div style="padding:0 20px">' + tabs + '</div>' +
      (list.length ? '<ul class="alert-rows">' + list.map(function (a) {
        var c = colMap[a.risk] || colMap.info;
        return '<li class="' + (a.read ? '' : 'unread') + '" data-testid="alert-row" data-key="' + a.key + '"><span class="avatar" style="background:' + c[0] + ';color:' + c[1] + '">' + icon(a.ic, 'icon-sm') + '</span>' +
          '<span class="ar-main"><span class="ar-title">' + (a.read ? '' : '<span class="ar-dot" aria-hidden="true"></span><span class="sr-only">읽지 않음 </span>') + esc(a.title) + '</span><span class="ar-sub">' + esc(a.sub) + '</span>' +
          '<span class="ar-tags"><span class="badge bg-gray-lt">' + a.kindLabel + '</span>' + App.riskBadge(a.risk) + '<span class="badge ' + (a.open ? 'bg-danger-lt' : 'bg-success-lt') + '">' + (a.open ? '미조치' : a.stLabel === '충전 중' ? '충전 중' : '조치 완료') + '</span>' + (a.read ? '' : '<span class="badge bg-primary-lt">새 알림</span>') + '</span></span>' +
          '<span class="ar-side"><span class="text-secondary tnum">' + a.time + '</span><span class="d-flex gap-2"><a class="btn btn-sm" href="' + a.href + '" data-al-open="' + a.key + '">' + a.act + '</a>' +
          '<button type="button" class="btn btn-sm btn-ghost" data-al-read="' + a.key + '" aria-label="' + esc(a.title) + (a.read ? ' 읽지 않음으로 표시' : ' 읽음으로 표시') + '">' + (a.read ? '안 읽음' : '읽음') + '</button></span></span></li>';
      }).join('') + '</ul>' : '<div class="empty"><div class="empty-icon">' + icon('bell') + '</div><div class="empty-title">조건에 맞는 알림이 없습니다</div><p>유형이나 상태를 바꿔 보세요.</p><button type="button" class="btn" id="al-clear">' + icon('refresh') + '필터 초기화</button></div>') +
      '</div></div>';
    var cnt = function (k) { return all.filter(function (a) { return a.kind === k; }).length; };
    var cntOpen = function (k) { return all.filter(function (a) { return a.kind === k && a.open; }).length; };
    var st = S().settings.alerts;
    b += '<div class="col-4 col-stack"><div class="card"><div class="card-header"><h3 class="card-title">유형별 알림</h3><span class="text-muted">오늘</span></div><div class="card-body"><div class="bar-list">' +
      [['security', '보안'], ['facility', '시설'], ['robot', '로봇 이상'], ['comm', '통신 장애']].map(function (k) { var n = cnt(k[0]); return '<div class="bar-row"><div class="bar-fill"><i style="width:' + Math.round(n / all.length * 100) + '%"></i><span>' + k[1] + ' · 미조치 ' + cntOpen(k[0]) + '</span></div><b>' + n + '건</b></div>'; }).join('') + '</div></div></div>' +
      '<div class="card"><div class="card-header"><h3 class="card-title">알림 받는 방식</h3></div><div class="card-body"><div class="table-responsive"><table class="table"><thead><tr><th>위험등급</th><th>화면</th><th>소리</th><th>문자</th></tr></thead><tbody>' +
      ['critical', 'high', 'caution', 'info'].map(function (k) { return '<tr><td>' + App.riskBadge(k) + '</td>' + st[k].map(function (v) { return '<td>' + (v ? icon('check', 'icon-sm') + '<span class="sr-only">켜짐</span>' : '<span class="text-muted">끔</span>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
      (me().admin ? '<a class="btn btn-block mt-3" href="admin.html#/settings">' + icon('adjust') + '알림 정책 바꾸기</a>' : '<p class="text-secondary mt-2">알림 정책은 관리자가 바꿉니다.</p>') + '</div></div></div></div></div>';
    return wrap('alerts', h + b);
  }
  function alertsMount(el) {
    var s = S();
    el.querySelector('#al-st').addEventListener('change', function () { alUi.st = this.value; App.rerender(); var n = document.getElementById('al-st'); if (n) n.focus(); });
    el.addEventListener('click', function (e) {
      var k = e.target.closest('[data-al-kind]'); if (k) { alUi.kind = k.getAttribute('data-al-kind'); App.rerender(); var n = document.querySelector('[data-al-kind="' + alUi.kind + '"]'); if (n) n.focus(); return; }
      var rd = e.target.closest('[data-al-read]'); if (rd) { var key = rd.getAttribute('data-al-read'); var cur = alertList().filter(function (a) { return a.key === key; })[0]; s.alertRead[key] = cur && cur.read ? 0 : 1; DB.save(); App.rerender(); var n2 = document.querySelector('[data-al-read="' + key + '"]'); if (n2) n2.focus(); return; }
      var op = e.target.closest('[data-al-open]'); if (op) { s.alertRead[op.getAttribute('data-al-open')] = 1; DB.save(); return; }
      if (e.target.closest('#al-readall')) { alertList().forEach(function (a) { s.alertRead[a.key] = 1; }); DB.save(); App.toast('모두 읽음 표시', '미조치 알림은 조치 후 사라집니다'); App.rerender(); return; }
      if (e.target.closest('#al-clear')) { alUi = { kind: '', st: '' }; App.rerender(); }
    });
  }

  /* =========================================================== 실시간 의사 갱신(선택 기능 — 미조치 수·이벤트 상태는 바꾸지 않음) */
  var ago = 2;
  setInterval(function () {
    ago = ago >= 5 ? 1 : ago + 1;
    document.querySelectorAll('[data-live="clock"]').forEach(function (n) { n.textContent = DB.nowS(); });
    document.querySelectorAll('[data-live="ago"]').forEach(function (n) { n.textContent = ago + '초'; });
  }, 5000);

  App.start({
    home: '#/', homePath: '/',
    nav: [
      { id: 'home', label: '관제 현황', icon: 'home', href: '#/' }, { id: 'video', label: '영상 관제', icon: 'video', href: '#/video' }, { id: 'floor', label: '평면도', icon: 'map', href: '#/floor' }, { id: 'zones', label: '구역', icon: 'layoutGrid', href: '#/zones' },
      { id: 'control', label: '원격 제어', icon: 'steering', href: '#/control' }, { id: 'patrol', label: '순찰 관리', icon: 'route', href: '#/patrol' }, { id: 'events', label: '이벤트', icon: 'alert', href: '#/events' }, { id: 'alerts', label: '알림', icon: 'bell', href: '#/alerts' },
      { id: 'safety', label: '안전 관리', icon: 'shield', href: '#/safety' },
      { id: 'quote', label: '견적', icon: 'calc', href: '#/quote' }, { id: 'reports', label: '보고서', icon: 'file', href: '#/reports' }, { id: 'analytics', label: '운영 분석', icon: 'chart', href: '#/analytics' }
    ],
    navEnd: function (u) { return u.admin ? '<a class="nav-link" href="admin.html#/users" data-testid="admin-link">' + icon('settings') + '관리자</a>' : ''; },
    footer: [['관제 현황', '#/'], ['관리자', 'admin.html#/users'], ['평면도 데이터 구조', 'admin.html#/floor-editor']],
    routes: [
      { re: /^\/$/, nav: 'home', render: home, mount: homeMount, title: '관제 현황' },
      { re: /^\/video$/, nav: 'video', render: video, mount: videoMount, title: '영상 관제' },
      { re: /^\/zones$/, nav: 'zones', render: zonesScreen, mount: zonesMount, title: '구역 현황' },
      { re: /^\/alerts$/, nav: 'alerts', render: alertsScreen, mount: alertsMount, title: '알림 센터' },
      { re: /^\/floor$/, nav: 'floor', render: floorScreen, mount: floorMount, title: '평면도 관제' },
      { re: /^\/control$/, nav: 'control', render: control, mount: controlMount, title: '원격 제어' },
      { re: /^\/patrol$/, nav: 'patrol', render: patrol, mount: patrolMount, title: '순찰 일정' },
      { re: /^\/events$/, nav: 'events', render: events, mount: eventsMount, title: '보안·시설 이벤트' },
      { re: /^\/events\/([\w-]+)$/, nav: 'events', key: 'event-detail', render: detail, mount: detailMount, title: function (p) { return p[0]; } },
      { re: /^\/safety$/, nav: 'safety', render: safety, mount: safetyMount, title: '안전보건 관리' },
      { re: /^\/quote$/, nav: 'quote', render: quote, mount: quoteMount, title: '관제 서비스 견적' },
      { re: /^\/reports$/, nav: 'reports', render: reports, mount: reportsMount, title: '운영 보고서' },
      { re: /^\/analytics$/, nav: 'analytics', render: analytics, mount: analyticsMount, title: '운영 분석' }
    ]
  });
})(window);
