/* 관로온 운영자(관제) 화면 — index.html 8개 메뉴 화면. 각 화면 구성은 원본 Tabler 화면(plan.md 3절 대응표)을 따른다. */
(function () {
  'use strict';
  var S = App.state, D = window.DATA, $ = App.$, $$ = App.$$, I = App.icon, esc = App.esc;
  var GAS = App.GAS, KEYS = ['o2', 'co', 'h2s', 'co2', 'lel'];
  var COL = { top: '#066fd1', mid: '#4299e1', bot: '#008424' };
  /* 관리자 '관로 구간' 편집 결과를 관로도·견적에 반영 */
  D.segments.forEach(function (s) { var e = S.pipeEdits[s.id]; if (e) { s.len = e.len; s.dia = e.dia; s.mat = e.mat; } });
  /* 이 화면에서 등록한 영상·프로젝트(샘플, 저장소 유지) */
  D.media = S.extraMedia.concat(D.media); D.tasks = D.tasks.concat(S.extraTasks);
  function robot(id) { return D.robots.filter(function (r) { return r.id === id; })[0]; }
  function seg(id) { return D.segments.filter(function (s) { return s.id === id; })[0]; }
  function linkTag(src) { return '<span class="ms-auto small d-inline-flex align-items-center gap-1 text-secondary">' + App.badge('ok', '정상') + src + ' · 샘플 수신 09:00</span>'; }
  function rstate(id) { return S.robotState[id]; }
  function onlineCount() { return D.robots.filter(function (r) { return r.online; }).length; }

  /* ── 관로도 SVG (모든 관로 카드가 같은 가상 관로 데이터를 그린다) ── */
  function P(m) { return D.manholes[m]; }
  function drawMap(o) {
    o = o || {}; var out = '';
    var SEGST = { done: { c: '#008424', w: 6, d: '' }, run: { c: '#066fd1', w: 10, d: '' }, plan: { c: '#a3a3a3', w: 4, d: '8 6' } };
    D.segments.forEach(function (s) {
      var a = P(s.a), b = P(s.b), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, st = SEGST[s.st], color = st.c, w = st.w, dash = st.d;
      if (o.mode === 'gray') { color = '#d4d4d4'; w = 6; dash = ''; }
      if (o.mode === 'risk') { color = s.h2s == null ? '#e5e5e5' : riskColor(s.h2s); w = 8; dash = s.h2s == null ? '6 5' : ''; }
      var line = '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
      if (o.mode === 'route' && (s.st === 'done' || s.st === 'run')) line += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="#066fd1" stroke-width="2" stroke-dasharray="4 4"/>';
      var label = o.labels !== false ? '<text x="' + mx + '" y="' + (my - 14) + '" font-size="12" font-weight="600" text-anchor="middle" fill="#404040">' + s.id + '</text>' : '';
      if (o.interactive) {
        var x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
        var hw = Math.max(84, x1 - x0), hh = Math.max(84, y1 - y0 + 28);
        out += '<g class="seg" role="button" tabindex="0" data-seg="' + s.id + '" aria-label="구간 ' + s.id + ' 정보 보기"><rect class="seg-hit" x="' + (mx - hw / 2) + '" y="' + (my - hh / 2) + '" width="' + hw + '" height="' + hh + '" rx="6"/>' + line + label + '</g>';
      } else out += line + label;
    });
    Object.keys(D.manholes).forEach(function (m) {
      var p = P(m), big = o.mode === 'manhole';
      out += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (big ? 9 : 6) + '" fill="#fff" stroke="#262626" stroke-width="2"/>';
      if (o.mlabels !== false) out += '<text x="' + p[0] + '" y="' + (p[1] + (big ? 26 : 22)) + '" font-size="' + (big ? 13 : 11) + '" text-anchor="middle" fill="#525252" font-weight="' + (big ? 600 : 500) + '">' + m + '</text>';
    });
    if (o.robots) out += robotDots();
    if (o.points) {
      D.segments.forEach(function (s) {
        if (s.h2s == null) return; var a = P(s.a), b = P(s.b);
        [0.25, 0.75].forEach(function (t) { var x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; out += '<circle cx="' + x + '" cy="' + y + '" r="5" fill="#fff" stroke="#066fd1" stroke-width="2.5"/>'; });
      });
      D.defects.forEach(function (d) {
        var s = seg(d.seg), a = P(s.a), b = P(s.b), x = a[0] + (b[0] - a[0]) * d.t, y = a[1] + (b[1] - a[1]) * d.t + 22;
        out += '<path d="M' + x + ' ' + (y - 8) + ' L' + (x + 8) + ' ' + (y + 6) + ' L' + (x - 8) + ' ' + (y + 6) + ' Z" fill="#d33637" stroke="#fff" stroke-width="1.5"/><text x="' + (x + 11) + '" y="' + (y + 5) + '" font-size="10.5" fill="#b0292a" font-weight="600">' + d.kind + '</text>';
      });
    }
    return '<svg class="pipe-svg" viewBox="0 48 600 262" role="img" aria-label="' + esc(o.aria || '가상 관로도') + '"' + (o.id ? ' id="' + o.id + '"' : '') + '>' + (o.zoomG ? '<g class="zoom-g" style="transform-origin:449px 150px;transition:transform .3s ease-out">' + out + '</g>' : out) + '</svg>';
  }
  function robotDots() {
    var out = '';
    [['SR-02', 'B-3', 0.64, '#066fd1'], ['SR-03', 'B-1', 0.4, '#a96100']].forEach(function (r) {
      var s = seg(r[1]), a = P(s.a), b = P(s.b), x = a[0] + (b[0] - a[0]) * r[2], y = a[1] + (b[1] - a[1]) * r[2];
      out += '<circle cx="' + x + '" cy="' + y + '" r="11" fill="' + r[3] + '" fill-opacity=".18"/><circle cx="' + x + '" cy="' + y + '" r="6" fill="' + r[3] + '" stroke="#fff" stroke-width="2"/>' +
        '<rect x="' + (x - 24) + '" y="' + (y + 12) + '" width="48" height="18" rx="4" fill="#171717"/><text x="' + x + '" y="' + (y + 25) + '" font-size="11" fill="#fff" text-anchor="middle" font-weight="600">' + r[0] + '</text>';
    });
    return out;
  }
  function riskColor(v) { return v >= 6 ? '#d33637' : v >= 4 ? '#f59f00' : v >= 2.5 ? '#c3c839' : '#2fb344'; }

  /* ════════ 1. 관제 현황 ════════ */
  function kpiCard(g, title, extra) {
    var v = GAS[g].base.top;
    return '<div class="col-sm-6 col-lg-3"><div class="card"><div class="card-body">' +
      '<div class="d-flex align-items-center"><div class="subheader">' + title + '</div><div class="ms-auto lh-1"><div class="dropdown">' +
      '<button type="button" class="dropdown-toggle text-secondary hit hit-tight bg-transparent border-0 px-0" data-bs-toggle="dropdown" aria-expanded="false" data-range-for="' + g + '">최근 1시간</button>' +
      '<div class="dropdown-menu dropdown-menu-end"><button type="button" class="dropdown-item active" data-range="1">최근 1시간</button><button type="button" class="dropdown-item" data-range="24">최근 24시간</button><button type="button" class="dropdown-item" data-range="168">최근 7일</button></div></div></div></div>' +
      '<div class="d-flex align-items-baseline gap-2"><div class="h1 mb-0"><span data-live="' + g + '-top">' + App.fmt(g, v) + '</span> <span class="fs-3 fw-normal">' + GAS[g].unit + '</span></div>' +
      '<div class="ms-auto st-slot text-end" ' + (g === 'h2s' ? 'data-testid="dash-h2s-status" ' : '') + 'data-status="' + g + '-top"></div></div>' +
      '<div class="d-flex mb-2 mt-1"><div class="text-secondary">상부 · 기준 <span data-th="' + g + '"></span></div></div>' +
      '<div id="kspark-' + g + '">' + App.spark(App.series(v, 30, GAS[g].jit * 2.5 + v * 0.02, KEYS.indexOf(g) + 3), { h: 28, color: 'var(--tblr-primary)' }) + '</div>' + (extra || '') +
      '</div></div></div>';
  }
  function iconCard(icon, bg, main, sub, extra) {
    return '<div class="col-sm-6 col-lg-3"><div class="card card-sm"><div class="card-body"><div class="row align-items-center">' +
      '<div class="col-auto"><span class="' + bg + ' text-white avatar">' + I(icon) + '</span></div>' +
      '<div class="col" style="min-width:0"><div class="font-weight-medium">' + main + '</div><div class="text-secondary text-truncate">' + sub + '</div></div>' + (extra || '') + '</div></div></div></div>';
  }
  function renderDashboard() {
    var sr = robot('SR-02');
    var h = '<div class="row row-deck row-cards">' +
      /* 1행: 진행 중 탐사(환영 카드 자리) + O₂ + 배터리 */
      '<div class="col-lg-6"><div class="card mission-card" data-component="mission-card"><div class="card-body"><div class="row align-items-center h-100">' +
        '<div class="col-12 col-md"><h3>SR-02 · 구간 B-3 탐사 중</h3><div class="text-secondary">한빛시 중앙로 하수관로 · 09:12 시작 · 위치별 측정 3회 완료</div>' +
        '<div class="mt-2" id="mission-state"></div>' +
        '<div class="row g-4 mt-1"><div class="col-auto" style="width:7.5rem"><div class="subheader mb-1">이동거리</div><div class="d-flex align-items-baseline gap-1 mb-2"><div class="fs-3 fw-semibold text-body">182 m</div><div class="text-secondary small">/ 284</div></div><div class="progress progress-sm"><div class="progress-bar bg-green" style="width:64%" role="progressbar" aria-valuenow="64" aria-valuemin="0" aria-valuemax="100" aria-label="이동거리 64%"></div></div></div>' +
        '<div class="col-auto" style="width:7.5rem"><div class="subheader mb-1">배터리</div><div class="d-flex align-items-baseline gap-1 mb-2"><div class="fs-3 fw-semibold text-body">' + sr.battery + ' %</div></div><div class="progress progress-sm"><div class="progress-bar" style="width:' + sr.battery + '%" role="progressbar" aria-valuenow="' + sr.battery + '" aria-valuemin="0" aria-valuemax="100" aria-label="배터리 ' + sr.battery + '%"></div></div></div></div></div>' +
        '<div class="col-12 col-md-auto text-center"><img class="mission-img" src="assets/img/robot-hero.webp" alt="관로 탐사 로봇 SR-02(샘플 이미지)" width="296" height="160"></div>' +
      '</div></div></div></div>' +
      '<div class="col-sm-6 col-lg-3"><div class="card"><div class="card-body"><div class="d-flex align-items-center"><div class="subheader">산소 O₂ · 평균</div><div class="ms-auto st-slot text-end" data-status="o2-top"></div></div>' +
        '<div class="d-flex align-items-baseline gap-2"><div class="h1 mb-3"><span data-live="o2-mid">20.4</span> <span class="fs-3 fw-normal">%</span></div></div>' +
        '<div class="text-secondary">상부 <span data-live="o2-top">20.6</span> · 중부 <span data-live="o2-mid">20.4</span> · 하부 <span data-live="o2-bot">20.1</span> %<br>기준 <span data-th="o2"></span> 미만이면 산소결핍 경고</div></div>' +
        '<div class="mt-auto" id="o2-spark">' + App.spark(App.series(20.4, 40, .18, 7), { h: 72, fill: false, dash: App.series(20.5, 40, .12, 2) }) + '</div></div></div>' +
      '<div class="col-sm-6 col-lg-3"><div class="card"><div class="card-body"><div class="subheader">배터리 · SR-02</div><div class="h1 mb-0">' + sr.battery + ' %</div><div class="text-secondary">남은 운용 약 2시간 40분</div>' +
        '<div class="text-center mt-3 position-relative">' + App.gauge(sr.battery, '배터리') + '<div class="position-absolute start-0 end-0 text-secondary small" style="bottom:4px">복귀 권장 25 %</div></div></div></div></div>' +
      /* 2행: 가스 KPI 4 */
      kpiCard('h2s', 'H₂S 황화수소', '') + kpiCard('co', 'CO 일산화탄소') + kpiCard('co2', 'CO₂ 이산화탄소') + kpiCard('lel', 'LEL 가연성가스') +
      /* 3행: 아이콘 카드 4 */
      iconCard('robot', 'bg-primary', '온라인 로봇 ' + onlineCount() + '/4', 'SR-04 오프라인(통신 장애)') +
      iconCard('activity', 'bg-green', '측정 중 <span id="measuring-count">1</span>', '<span id="measuring-sub">SR-02 상부·중부·하부</span>') +
      iconCard('alert-triangle', 'bg-red', '경고 <span data-testid="alert-count">1</span>건', '<span id="alert-sub">SR-04 통신 장애</span>') +
      iconCard('wifi', 'bg-azure', '통신 유선·무선 정상', '지연 18 ms · 신호 -61 dBm') +
      /* 4행: 가스 측정 추이 + 관로도 요약 */
      '<div class="col-lg-6"><div class="card"><div class="card-body"><div class="d-flex align-items-center flex-wrap gap-2"><h3 class="card-title mb-0">가스 측정 추이 · H₂S (ppm)</h3>' +
        '<div class="ms-auto d-flex gap-3 small"><span><span class="legend-sw" style="background:' + COL.top + '"></span>상부</span><span><span class="legend-sw" style="background:' + COL.mid + '"></span>중부</span><span><span class="legend-sw" style="background:' + COL.bot + '"></span>하부</span></div></div>' +
        '<div class="chart mt-3" id="dash-trend" style="height:16rem"></div></div></div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-body"><div class="d-flex align-items-center"><h3 class="card-title mb-0">관로도 요약 · 중앙로 계통</h3><span class="ms-auto text-secondary small">눌러서 관로·탐사구역으로</span></div>' +
        '<a class="map-link mt-2" href="#/pipes" aria-label="관로도 요약 — 관로·탐사구역 화면 열기">' + drawMap({ robots: true, aria: '중앙로 관로 계통 요약: 완료 4구간, 진행 중 B-3, 예정 2구간, 로봇 SR-02·SR-03 위치' }) + '</a>' +
        '<div class="d-flex flex-wrap gap-3 small text-secondary"><span><span class="legend-sw" style="background:#008424"></span>완료(실선)</span><span><span class="legend-sw" style="background:#066fd1"></span>진행 중(굵은 선)</span><span><span class="legend-sw" style="background:#a3a3a3"></span>예정(점선)</span></div></div></div></div>' +
      /* 5행: 샘플링·저장 + 최근 명령 / 로봇 가동률 */
      '<div class="col-lg-6"><div class="row row-cards">' +
        '<div class="col-12"><div class="card"><div class="card-body"><div class="d-flex align-items-center"><h3 class="card-title mb-0">샘플링 장치·저장 용량</h3><span class="ms-auto" id="sampler-badge"></span></div>' +
          '<div class="mt-2 mb-2 text-secondary">시료 용기 <strong class="text-body">3 / 6</strong> 사용 · 영상 저장 <strong class="text-body">41.2 GB</strong> / 128 GB</div>' +
          '<div class="progress progress-separated mb-3"><div class="progress-bar bg-primary" style="width:22%" aria-label="탐사 영상 22%"></div><div class="progress-bar bg-info" style="width:6%" aria-label="이미지 6%"></div><div class="progress-bar bg-success" style="width:4%" aria-label="센서 기록 4%"></div></div>' +
          '<div class="row small"><div class="col-auto d-flex align-items-center pe-2"><span class="legend-sw bg-primary"></span>탐사 영상<span class="d-none d-md-inline ms-1 text-secondary">28.1 GB</span></div><div class="col-auto d-flex align-items-center px-2"><span class="legend-sw bg-info"></span>이미지<span class="d-none d-md-inline ms-1 text-secondary">7.9 GB</span></div><div class="col-auto d-flex align-items-center px-2"><span class="legend-sw bg-success"></span>센서 기록<span class="d-none d-md-inline ms-1 text-secondary">5.2 GB</span></div></div></div></div></div>' +
        '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">최근 명령·이벤트</h3><a href="#/control" class="ms-auto hit">원격 제어</a></div><div class="list-group list-group-flush" id="dash-cmds"></div></div></div>' +
      '</div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-header"><h3 class="card-title">로봇 가동률 · 최근 7일</h3><span class="ms-auto text-secondary">평균 <strong class="text-body">71 %</strong></span></div>' +
        '<div class="card-body"><div class="chart" id="dash-uptime" style="height:12rem"></div></div>' +
        '<div class="card-body border-top py-3"><div class="row text-center g-2"><div class="col-4"><div class="subheader">이번 주 가동</div><div class="fs-3 fw-semibold text-body">41시간</div></div><div class="col-4"><div class="subheader">탐사 거리</div><div class="fs-3 fw-semibold text-body">1.36 km</div></div><div class="col-4"><div class="subheader">위치별 측정</div><div class="fs-3 fw-semibold text-body">212회</div></div></div></div>' +
        '<div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>로봇</th><th>최근 탐사</th><th class="text-end">거리</th><th>상태</th></tr></thead><tbody id="dash-robots"></tbody></table></div></div></div>' +
      /* 6행: 작업자 진입 판정(전폭) */
      '<div class="col-12"><div class="card" id="entry-card"><div class="card-body"><div class="row g-4 align-items-center">' +
        '<div class="col-lg-4"><div class="subheader mb-1">작업자 진입 판정 · M5~M6 (구간 B-3)</div><div class="h2 mb-1" data-testid="entry-verdict">진입 가능</div><div class="text-secondary" id="entry-why">5개 가스 모두 기준 안 · 로봇 측정 09:41</div></div>' +
        '<div class="col-lg-8"><div class="row g-2" id="entry-gases"></div></div></div></div></div></div>' +
      /* 7행: 구간별 탐사 현황 + 기상 정보 */
      '<div class="col-lg-8"><div class="card"><div class="card-header"><h3 class="card-title">구간별 탐사 현황</h3><span class="ms-auto text-secondary">완료 4 · 진행 1 · 예정 2</span></div><div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>구간</th><th>맨홀</th><th class="text-end">길이</th><th class="text-end">관경</th><th>상태</th><th style="width:28%">진행률</th></tr></thead><tbody id="dash-segs"></tbody></table></div></div></div>' +
      '<div class="col-lg-4"><div class="card"><div class="card-body"><div class="d-flex align-items-center mb-2"><h3 class="card-title mb-0">기상 정보 · 한빛시</h3>' + linkTag('기상청') + '</div>' +
        '<div class="d-flex align-items-center gap-3 my-3"><span class="avatar avatar-lg bg-azure-lt">' + I('cloud-rain', 'icon-lg') + '</span><div><div class="h2 mb-0">흐림 · 6 °C</div><div class="text-secondary">15시 이후 비 · 시간당 12 mm</div></div></div>' +
        '<div class="mb-2">' + App.badge('warn', '유입 수위 상승 주의') + '</div><div class="text-secondary mb-3">강수 시작 전 SR-02 복귀를 권장합니다. 기상청 단기예보 09:00 발표분(샘플 값).</div>' +
        '<div class="subheader mb-1">시간별 예보 · 관로 작업 판정</div><table class="table table-sm table-vcenter mb-0"><tbody>' + [['12시', '흐림', '0 mm', 'ok', '작업 가능'], ['13시', '흐림', '0.5 mm', 'ok', '작업 가능'], ['14시', '약한 비', '2 mm', 'warn', '주의'], ['15시', '비', '6 mm', 'warn', '복귀 준비'], ['16시', '비', '12 mm', 'bad', '작업 중지'], ['17시', '비', '14 mm', 'bad', '작업 중지']].map(function (r) { return '<tr><td class="tnum">' + r[0] + '</td><td>' + r[1] + '</td><td class="text-end tnum">' + r[2] + '</td><td class="text-end">' + App.badge(r[3], r[4]) + '</td></tr>'; }).join('') + '</tbody></table></div></div></div>' +
      /* 8행: 통신 상태 + 오늘 안전 점검 */
      '<div class="col-lg-4"><div class="card"><div class="card-header"><h3 class="card-title">통신 상태</h3></div><table class="table card-table table-vcenter"><thead><tr><th>로봇</th><th>유선</th><th colspan="2">무선 신호</th></tr></thead><tbody id="dash-comm"></tbody></table>' +
        '<div class="card-body border-top"><div class="d-flex align-items-baseline mb-1"><div class="subheader">SR-02 유선 지연 · 최근 1시간</div><span class="ms-auto small text-secondary">평균 18 ms · 최대 42 ms</span></div>' + App.spark([16, 18, 17, 21, 19, 42, 24, 18, 17, 16, 19, 18, 20, 17, 18], { h: 40, fill: true }) + '<div class="small text-secondary mt-2">SR-04 마지막 신호 09:20 · 재연결 시도 12회</div></div></div></div>' +
      '<div class="col-lg-8"><div class="card"><div class="card-header"><h3 class="card-title">오늘 안전 점검</h3><span class="ms-auto text-secondary" id="check-count"></span></div><div class="table-responsive"><table class="table card-table table-vcenter"><tbody id="dash-checks"></tbody></table></div></div></div>' +
      /* 9행: 탐사 프로젝트 */
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">탐사 프로젝트</h3><a href="#/schedule" class="ms-auto hit">일정 보기</a></div><div class="table-responsive"><table class="table card-table table-vcenter text-nowrap"><thead><tr><th>번호</th><th>프로젝트</th><th>발주처</th><th>현장</th><th>로봇</th><th>기간</th><th>상태</th></tr></thead><tbody>' +
        [['PJ-0312', '중앙로 하수관로 정밀 탐사', '한빛시 하수도사업소', '중앙로 M1~M8', 'SR-01 · SR-02', '11-24 ~ 12-12', App.badge('info', '진행 중')], ['PJ-0315', '역전 지하차도 배수로 점검', '가람구청', '역전 지하차도', 'SR-03', '12-05 ~ 12-08', App.badge('info', '진행 중')], ['PJ-0318', '북부 우수관로 1차 탐사', '가람구청', '북부 우수관로', 'SR-01', '12-14 ~ 12-18', App.badge('off', '예정')], ['PJ-0307', '시장 골목 하수관 탐사', '가람구청', '시장 골목', 'SR-03', '11-18 ~ 11-20', App.badge('ok', '완료')]].concat(S.extraTasks.map(function (t) { return [t.no, t.title, t.client, t.site, t.robot, t.period, App.badge('off', '예정')]; })).map(function (r) { return '<tr><td class="text-secondary">' + r[0] + '</td><td class="fw-medium">' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td><td>' + r[4] + '</td><td class="tnum">' + r[5] + '</td><td>' + r[6] + '</td></tr>'; }).join('') +
        '</tbody></table></div></div></div>' +
      '</div>';
    $('#v-dashboard').innerHTML = h;
    App.barChart($('#dash-trend'), { groups: [[4.2, 3.0, 2.1], [4.8, 3.3, 2.2], [5.1, 3.6, 2.4], [5.6, 3.8, 2.6], [5.9, 4.0, 2.7], [6.0, 4.1, 2.8], [6.2, 4.1, 2.8]], max: 8, yticks: [0, 2, 4, 6, 8], grouped: true, colors: [COL.top, COL.mid, COL.bot], xlabels: ['09:12', '09:17', '09:22', '09:27', '09:32', '09:37', '09:41'], label: 'H₂S 위치별 측정 추이 막대 그래프' });
    App.lineChart($('#dash-uptime'), { min: 0, max: 100, yticks: [0, 25, 50, 75, 100], xlabels: ['11/30', '12/1', '12/2', '12/3', '12/4', '12/5', '12/6'], lines: [{ vals: [62, 70, 74, 66, 81, 69, 76], color: '#066fd1' }, { vals: [55, 58, 64, 60, 62, 59, 64], color: '#a3a3a3', dash: true, w: 1.5 }], label: '로봇 가동률 주간 선 그래프(파랑 이번 주, 회색 점선 지난주)' });
    $('#dash-segs').innerHTML = D.segments.map(function (s) {
      var p = s.st === 'done' ? 100 : s.st === 'run' ? s.prog : 0, b = s.st === 'done' ? App.badge('ok', '완료') : s.st === 'run' ? App.badge('info', '진행 중') : App.badge('off', '예정');
      return '<tr><td class="fw-medium">' + s.id + '</td><td class="text-secondary">' + s.a + '→' + s.b + '</td><td class="text-end">' + s.len + ' m</td><td class="text-end">' + s.dia + ' mm</td><td>' + b + '</td><td><div class="d-flex align-items-center gap-2"><div class="progress progress-sm flex-fill"><div class="progress-bar ' + (s.st === 'done' ? 'bg-green' : '') + '" style="width:' + p + '%" aria-label="' + s.id + ' 진행률 ' + p + '%"></div></div><span class="tnum small" style="width:2.5rem">' + p + '%</span></div></td></tr>';
    }).join('');
    $('#dash-comm').innerHTML = D.robots.map(function (r) {
      var pct = r.online ? Math.max(0, Math.min(100, 100 + parseInt(r.wifi, 10) + 20)) : 0;
      return '<tr><td class="fw-medium">' + r.id + '</td><td>' + (r.online ? App.badge('ok', '정상') : App.badge('bad', '끊김')) + '</td><td class="tnum text-nowrap">' + r.wifi + '</td><td style="width:30%"><div class="progress progress-xs"><div class="progress-bar ' + (pct > 50 ? 'bg-green' : 'bg-yellow') + '" style="width:' + pct + '%" aria-label="' + r.id + ' 무선 신호 ' + pct + '%"></div></div></td></tr>';
    }).join('');
    bindChecks();
    $$('[data-range]', $('#v-dashboard')).forEach(function (b) {
      b.addEventListener('click', function () {
        var menu = b.closest('.dropdown'), tog = $('[data-range-for]', menu), g = tog.getAttribute('data-range-for'), n = +b.getAttribute('data-range');
        tog.textContent = b.textContent; $$('[data-range]', menu).forEach(function (x) { x.classList.toggle('active', x === b); });
        $('#kspark-' + g).innerHTML = App.spark(App.series(GAS[g].base.top, 30, GAS[g].jit * (n > 1 ? 4 : 2.5) + GAS[g].base.top * .02, n + KEYS.indexOf(g)), { h: 28 });
      });
    });
  }
  var CHECKS = [['c1', '작업 전 산소·유해가스 측정(로봇 사전 측정)', '김현우'], ['c2', '환기 장치 가동 확인', '박지훈'], ['c3', '감시인 배치와 연락 수단 확인', '박지훈'], ['c4', '송기마스크·안전대 착용 확인', '한도윤'], ['c5', '맨홀 주변 교통 통제·안전 펜스', '한도윤'], ['c6', '비상 구조 장비(삼각대·윈치) 비치', '윤미경']];
  function bindChecks() {
    var box = $('#dash-checks'); if (!box) return;
    box.innerHTML = CHECKS.map(function (c) {
      var on = !!S.checklist[c[0]];
      return '<tr><td style="width:44px" class="pe-0"><button type="button" class="chk" role="checkbox" aria-checked="' + on + '" data-check="' + c[0] + '" aria-label="' + esc(c[1]) + '"></button></td><td class="w-100' + (on ? ' text-secondary' : '') + '">' + (on ? '<s>' + c[1] + '</s>' : c[1]) + '</td><td class="text-nowrap text-secondary">' + c[2] + '</td><td class="text-nowrap">' + (on ? App.badge('ok', '완료') : App.badge('off', '대기')) + '</td></tr>';
    }).join('');
    var done = CHECKS.filter(function (c) { return S.checklist[c[0]]; }).length;
    $('#check-count').textContent = done + ' / ' + CHECKS.length + ' 완료';
    $$('[data-check]', box).forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-check'); S.checklist[k] = !S.checklist[k]; App.commit(); bindChecks(); var nb = $('[data-check=' + k + ']'); if (nb) nb.focus(); }); });
  }
  function updateDashboard() {
    var n = App.alertCount(), ex = App.exceedList();
    $$('[data-testid=alert-count]').forEach(function (e) { e.textContent = n; });
    var subs = ['SR-04 통신 장애']; var seen = {};
    ex.forEach(function (e) { if (!seen[e.g]) { seen[e.g] = 1; subs.unshift(GAS[e.g].label + ' 기준 이탈'); } });
    if (S.estop) subs.unshift('비상정지 중');
    if ($('#alert-sub')) $('#alert-sub').textContent = subs.join(' · ');
    $$('[data-th]').forEach(function (e) { var g = e.getAttribute('data-th'); e.textContent = S.thresholds[g] + ' ' + GAS[g].unit; });
    $$('[data-status]').forEach(function (e) { var k = e.getAttribute('data-status').split('-'); e.innerHTML = App.statusBadge(App.gasStatus(k[0], k[1])); });
    /* 진입 판정 */
    var bad = ex.length > 0 || S.estop;
    var v = $('[data-testid=entry-verdict]');
    if (v) {
      var gnames = {}; ex.forEach(function (e) { gnames[GAS[e.g].label] = 1; });
      v.innerHTML = bad ? '<span class="text-danger">' + I('alert-octagon', 'icon-lg me-1') + '진입 보류</span>' : '<span class="text-success">' + I('circle-check', 'icon-lg me-1') + '진입 가능</span>';
      $('#entry-why').textContent = bad ? (Object.keys(gnames).length ? Object.keys(gnames).join('·') + ' 기준 이탈 — 환기 후 재측정 필요' : '비상정지 중 — 해제 후 재측정') : '5개 가스 모두 기준 안 · 로봇 측정 09:41';
      $('#entry-gases').innerHTML = KEYS.map(function (g) {
        var worst = GAS[g].low ? Math.min(GAS[g].base.top, GAS[g].base.mid, GAS[g].base.bot) : Math.max(GAS[g].base.top, GAS[g].base.mid, GAS[g].base.bot);
        var st = App.exceeds(g, worst) ? 'bad' : 'ok';
        return '<div class="col-6 col-md"><div class="border rounded p-2 h-100"><div class="subheader">' + GAS[g].label + '</div><div class="fs-3 fw-semibold text-body tnum">' + App.fmt(g, worst) + ' <span class="fs-5 fw-normal text-secondary">' + GAS[g].unit + '</span></div><div class="small text-secondary mb-1">기준 ' + (GAS[g].low ? '≥ ' : '≤ ') + S.thresholds[g] + ' ' + GAS[g].unit + '</div>' + App.statusBadge(st) + '</div></div>';
      }).join('');
    }
    var ms = $('#mission-state'); if (ms) { var st2 = rstate('SR-02'); ms.innerHTML = App.badge(App.ROBOT_KIND[st2] || 'info', '동작 상태: ' + st2) + (S.estop ? ' ' + App.badge('bad', '비상정지') : ''); }
    var mc = $('#measuring-count'); if (mc) { var meas = D.robots.filter(function (r) { return S.robotState[r.id] === '측정'; }); mc.textContent = meas.length; $('#measuring-sub').textContent = meas.length ? meas.map(function (r) { return r.id; }).join('·') + ' 상부·중부·하부' : '측정 중인 로봇 없음'; }
    var sb = $('#sampler-badge'); if (sb) sb.innerHTML = App.badge(S.sampler === '전개' ? 'info' : 'off', '샘플러 ' + S.sampler);
    var dc = $('#dash-cmds');
    if (dc) dc.innerHTML = S.cmdLog.slice(0, 5).map(function (c) {
      return '<div class="list-group-item"><div class="row align-items-center g-3"><div class="col-auto"><span class="avatar avatar-sm bg-primary-lt fw-semibold" style="font-size:10px">' + c.robot.replace('SR-', 'SR') + '</span></div><div class="col" style="min-width:0"><div class="text-truncate"><strong>' + esc(c.cmd) + '</strong> · ' + c.robot + '</div><div class="text-secondary small">' + c.t + ' · 응답 ' + esc(c.res) + '</div></div><div class="col-auto">' + (c.st === '완료' ? App.badge('ok', '완료') : App.badge('bad', c.st)) + '</div></div></div>';
    }).join('');
    var dr = $('#dash-robots');
    if (dr) dr.innerHTML = D.robots.map(function (r) { var st = S.robotState[r.id]; return '<tr><td class="fw-medium">' + r.id + '</td><td class="text-secondary">' + r.site + '</td><td class="text-end tnum">' + r.dist + ' m</td><td>' + App.badge(App.ROBOT_KIND[st] || 'info', st) + '</td></tr>'; }).join('');
    var rq = $('#robot-quick');
    if (rq) rq.innerHTML = '<span class="dropdown-header">로봇 빠른 전환</span>' + D.robots.map(function (r) { return '<a class="dropdown-item" href="#/control" data-pick-robot="' + r.id + '"><span class="status-dot ' + (r.online ? 'bg-green' : 'bg-secondary') + '"></span>' + r.id + ' · ' + S.robotState[r.id] + '</a>'; }).join('');
    var eb = $('#estop-btn'); if (eb) { eb.classList.toggle('is-on', !!S.estop); $('#estop-label').textContent = S.estop ? '정지 해제' : '비상정지'; eb.setAttribute('aria-label', S.estop ? '비상정지 해제' : '모든 로봇 비상정지'); }
  }

  /* ════════ 2. 원격 제어 ════════ */
  var ctlRobot = 'SR-02', busy = false;
  function renderControl() {
    var h = '<div class="row row-deck row-cards">' + '<div class="col-12"><div class="row row-deck row-cards row-cols-1 row-cols-sm-2 row-cols-xl-5 flex-fill">' +
      '<div class="col"><div class="card"><div class="card-body"><div class="d-flex align-items-start"><div class="card-title mb-3">동작 상태</div><span class="avatar avatar-rounded ms-auto bg-transparent border">' + I('activity') + '</span></div><div class="fw-semibold fs-3 text-body mb-1" id="c-state"></div><div class="text-secondary" id="c-state-sub"></div></div></div></div>' +
      '<div class="col"><div class="card"><div class="card-body"><div class="d-flex align-items-start"><div class="card-title mb-3">배터리</div><span class="avatar avatar-rounded ms-auto bg-transparent border">' + I('battery-3') + '</span></div><div class="fw-semibold fs-3 text-body mb-1"><span id="c-bat"></span> <span class="text-secondary fs-5 fw-normal" id="c-bat-sub"></span></div><div class="text-secondary">복귀 권장 25 %</div></div></div></div>' +
      '<div class="col"><div class="card"><div class="card-body"><div class="d-flex align-items-start"><div class="card-title mb-3">이동거리</div><span class="avatar avatar-rounded ms-auto bg-transparent border">' + I('ruler') + '</span></div><div class="fw-semibold fs-3 text-body mb-1"><span id="c-dist"></span> <span class="text-secondary fs-5 fw-normal" id="c-seg"></span></div><div class="text-secondary" id="c-dist-sub"></div></div></div></div>' +
      '<div class="col"><div class="card"><div class="card-body"><div class="d-flex align-items-start"><div class="card-title mb-3">유선 통신</div><span class="avatar avatar-rounded ms-auto bg-transparent border">' + I('plug') + '</span></div><div class="fw-semibold fs-3 text-body mb-1" id="c-wired"></div><div class="text-secondary" id="c-wired-sub"></div></div></div></div>' +
      '<div class="col"><div class="card"><div class="card-body"><div class="d-flex align-items-start"><div class="card-title mb-3">무선 통신</div><span class="avatar avatar-rounded ms-auto bg-transparent border">' + I('wifi') + '</span></div><div class="fw-semibold fs-3 text-body mb-1" id="c-wifi"></div><div class="text-secondary" id="c-wifi-sub"></div></div></div></div>' + '</div></div>' +
      /* 명령 이력 + 카메라 */
      '<div class="col-lg-5"><div class="card"><div class="card-header"><h3 class="card-title">명령 이력</h3><span class="ms-auto text-secondary small">로봇 응답 확인</span></div><div class="table-responsive"><table class="table card-table table-vcenter" data-component="command-log"><thead><tr><th>시각</th><th>명령</th><th>응답</th><th class="text-end">상태</th></tr></thead><tbody id="cmd-log"></tbody></table></div></div></div>' +
      '<div class="col-lg-7"><div class="card"><div class="card-header"><h3 class="card-title">카메라 영상 · <span id="cam-robot">SR-02</span> 전방</h3>' +
        '<div class="ms-auto btn-group" role="group" aria-label="카메라 선택"><button type="button" class="btn btn-sm active" aria-pressed="true" data-cam="전방">전방</button><button type="button" class="btn btn-sm" aria-pressed="false" data-cam="후방">후방</button></div></div>' +
        '<div class="card-body">' +
        '<div class="feed" data-component="camera-feed" id="feed"><img src="assets/img/camera-feed.webp" alt="로봇 전방 카메라 정지 화면(샘플) — 관로 내부" width="1920" height="1080">' +
          '<div class="feed-top"><span class="live-dot">LIVE</span><span id="feed-time" class="tnum">09:42:18</span><span class="ms-auto"><span id="feed-pos">B-3 · 182 m</span> · 조명 <span id="feed-light">켜짐</span></span></div>' +
          '<div class="feed-bottom"><span>H₂S 상부 <span data-live="h2s-top">6.2</span> ppm · O₂ <span data-live="o2-mid">20.4</span> %</span><span>각도 <span id="feed-angle">0°</span></span></div>' +
          '<div class="feed-stop" id="feed-stop">명령 정지 상태</div></div>' +
        '<div class="d-flex flex-wrap gap-4 align-items-center mt-3">' +
          '<div class="dpad" role="group" aria-label="방향 제어">' +
            '<span></span><button type="button" class="btn btn-icon" data-cmd="전진 0.3 m/s" data-next="주행" aria-label="전진">' + I('arrow-up') + '</button><span></span>' +
            '<button type="button" class="btn btn-icon" data-cmd="좌회전 15°" data-next="주행" aria-label="좌회전">' + I('arrow-left') + '</button><button type="button" class="btn btn-icon" data-cmd="정지" data-next="정지" aria-label="정지">' + I('player-stop') + '</button><button type="button" class="btn btn-icon" data-cmd="우회전 15°" data-next="주행" aria-label="우회전">' + I('arrow-right') + '</button>' +
            '<span></span><button type="button" class="btn btn-icon" data-cmd="후진 0.2 m/s" data-next="주행" aria-label="후진">' + I('arrow-down') + '</button><span></span></div>' +
          '<div class="flex-fill"><div class="cmd-row">' +
            '<button type="button" class="btn" data-cmd="탐사 시작" data-next="측정">' + I('player-play') + '<span>탐사 시작</span></button>' +
            '<button type="button" class="btn" data-cmd="일시정지" data-next="정지" data-testid="cmd-pause">' + I('player-pause') + '<span>일시정지</span></button>' +
            '<button type="button" class="btn" data-cmd="탐사 종료" data-next="대기" data-confirm="1">' + I('square') + '<span>종료</span></button>' +
            '<button type="button" class="btn" data-cmd="복귀" data-next="복귀">' + I('arrow-back-up') + '<span>복귀</span></button></div>' +
            '<div class="ctl-meta small mt-2 text-secondary" id="ctl-meta" role="status" aria-live="polite">명령은 0.8초 안에 로봇 응답(ACK)을 받습니다 — 샘플 응답</div></div>' +
        '</div></div></div></div>' +
      /* 장치 제어 / 제어 권한 / 응답 로그 */
      '<div class="col-lg-3"><div class="card"><div class="card-header"><h3 class="card-title">장치 제어</h3></div><div class="card-body">' +
        '<div class="subheader mb-1">가스 샘플링 장치</div><div class="mb-2">현재 <strong id="sampler-state"></strong></div><div class="btn-list mb-3"><button type="button" class="btn" data-dev="전개">전개</button><button type="button" class="btn" data-dev="수납">수납</button></div>' +
        '<div class="subheader mb-1">카메라 각도</div><div class="d-flex align-items-center gap-2 mb-3"><button type="button" class="btn btn-icon" data-angle="-15" aria-label="카메라 아래로 15도">' + I('arrow-down') + '</button><span class="tnum fw-semibold" id="angle-val" style="width:3rem;text-align:center">0°</span><button type="button" class="btn btn-icon" data-angle="15" aria-label="카메라 위로 15도">' + I('arrow-up') + '</button></div>' +
        '<div class="subheader mb-1">조명</div><button type="button" class="sw" role="switch" id="light-sw" aria-checked="true"><span id="light-txt">켜짐</span></button>' +
      '</div></div></div>' +
      '<div class="col-lg"><div class="card"><div class="card-header"><h3 class="card-title">제어 권한</h3></div><div class="list-group list-group-flush">' +
        '<div class="list-group-item"><div class="row align-items-center"><div class="col-auto"><span class="avatar" style="background-image:url(assets/img/avatar-01.webp)"></span></div><div class="col"><div class="fw-semibold">김현우 · 관제 운영자</div><div class="text-secondary small">현재 권한자 · 09:05부터 · SR-01~SR-04</div></div><div class="col-auto">' + App.badge('info', '제어 중') + '</div></div></div>' +
        '<div class="list-group-item" id="auth-req"><div class="row align-items-center g-2"><div class="col-auto"><span class="avatar" style="background-image:url(assets/img/avatar-03.webp)"></span></div><div class="col"><div class="fw-semibold">박지훈 · 현장 감독</div><div class="text-secondary small">09:44 관찰 권한 요청(명령 불가)</div></div><div class="col-12 col-xxl-auto"><div class="btn-list"><button type="button" class="btn btn-sm" data-auth="거절">거절</button><button type="button" class="btn btn-sm btn-primary" data-auth="승인">승인</button></div></div></div></div>' +
        '<div class="list-group-item"><div class="text-secondary small">권한 규칙: 명령은 한 번에 한 사람만 보낼 수 있고, 비상정지는 모든 운영자가 누를 수 있습니다.</div></div>' +
      '</div></div></div>' +
      '<div class="col-lg"><div class="card"><div class="card-header"><h3 class="card-title">로봇 응답 로그</h3><span class="ms-auto text-secondary small">원문 · 샘플</span></div><div class="card-body"><pre class="log-pre mb-0" id="resp-log" tabindex="0" aria-label="로봇 응답 로그"></pre></div></div></div>' +
      '</div>';
    $('#v-control').innerHTML = h;
    $$('[data-cmd]').forEach(function (b) { b.addEventListener('click', function () { sendCmd(b); }); });
    $$('[data-dev]').forEach(function (b) { b.addEventListener('click', function () { if (b.disabled) return; S.sampler = b.getAttribute('data-dev'); logCmd('샘플링 장치 ' + S.sampler, null); }); });
    $$('[data-angle]').forEach(function (b) { b.addEventListener('click', function () { S.camAngle = Math.max(-45, Math.min(45, (S.camAngle || 0) + +b.getAttribute('data-angle'))); logCmd('카메라 각도 ' + S.camAngle + '°', null); }); });
    $('#light-sw').addEventListener('click', function () { S.light = !S.light; logCmd('조명 ' + (S.light ? '켜기' : '끄기'), null); });
    $$('[data-cam]').forEach(function (b) { b.addEventListener('click', function () { $$('[data-cam]').forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); }); $('#cam-robot').parentNode.lastChild.textContent = ' ' + b.getAttribute('data-cam'); }); });
    $$('[data-auth]').forEach(function (b) { b.addEventListener('click', function () { var ok = b.getAttribute('data-auth') === '승인'; $('#auth-req').innerHTML = '<div class="d-flex align-items-center gap-2">' + App.badge(ok ? 'ok' : 'off', ok ? '승인' : '거절') + '<span class="text-secondary small">박지훈 관찰 권한 요청 ' + (ok ? '승인 — 영상·값만 볼 수 있음' : '거절') + ' · ' + App.now().slice(0, 5) + '</span></div>'; }); });
    $('#ctl-robot').addEventListener('change', function () { ctlRobot = this.value; updateControl(); });
  }
  function logCmd(cmd, next) {
    S.cmdLog.unshift({ t: App.now(), robot: ctlRobot, cmd: cmd, res: 'ACK 200', st: '완료' });
    S.cmdLog = S.cmdLog.slice(0, 12);
    if (next) S.robotState[ctlRobot] = next;
    App.commit();
    App.toast('명령 완료: ' + cmd + ' (' + ctlRobot + ')');
  }
  function sendCmd(b) {
    if (busy || b.disabled) return;
    var go = function () {
      busy = true; var lbl = b.querySelector('span'), old = lbl ? lbl.textContent : null;
      b.disabled = true; if (lbl) lbl.textContent = '전송 중'; $('#ctl-meta').textContent = '전송 중 — ' + b.getAttribute('data-cmd') + ' → ' + ctlRobot;
      setTimeout(function () {
        busy = false; b.disabled = false; if (lbl) lbl.textContent = old;
        logCmd(b.getAttribute('data-cmd'), b.getAttribute('data-next'));
        $('#ctl-meta').textContent = '응답 확인: ' + b.getAttribute('data-cmd') + ' — ACK 200 (' + App.now() + ')';
      }, 800);
    };
    if (b.getAttribute('data-confirm')) App.confirm({ title: '탐사를 종료합니까?', body: ctlRobot + '의 구간 탐사를 끝내고 대기 상태로 바꿉니다.', ok: '종료', danger: true, onOk: go });
    else go();
  }
  function updateControl() {
    if (!$('#c-state')) return;
    var r = robot(ctlRobot), st = S.robotState[ctlRobot], off = !r.online;
    $('#ctl-robot-title').textContent = ctlRobot; $('#cam-robot').textContent = ctlRobot;
    $('#ctl-robot').value = ctlRobot;
    $$('#ctl-robot option').forEach(function (o) { o.textContent = o.value + ' · ' + S.robotState[o.value]; });
    $('#c-state').innerHTML = App.badge(App.ROBOT_KIND[st] || 'info', st);
    $('#c-state-sub').textContent = off ? '마지막 수신 09:20' : r.id + ' · 구간 ' + r.seg;
    $('#c-bat').textContent = r.battery + ' %'; $('#c-bat-sub').textContent = off ? '(마지막 값)' : '';
    $('#c-dist').textContent = r.dist + ' m'; $('#c-seg').textContent = '구간 ' + r.seg;
    $('#c-dist-sub').textContent = r.id === 'SR-02' ? '284 m 중 64 %' : off ? '위치 추정 불가' : '구간 진행 중';
    $('#c-wired').innerHTML = off ? App.badge('bad', '끊김') : App.badge('ok', '정상');
    $('#c-wired-sub').textContent = off ? '테더 신호 없음' : '지연 18 ms · 테더 210 m';
    $('#c-wifi').innerHTML = off ? App.badge('bad', '신호 없음') : App.badge(parseInt(r.wifi, 10) > -65 ? 'ok' : 'warn', parseInt(r.wifi, 10) > -65 ? '양호' : '약함');
    $('#c-wifi-sub').textContent = off ? '09:20 이후 응답 없음' : r.wifi + ' · 손실 0.2 %';
    $('#cmd-log').innerHTML = S.cmdLog.slice(0, 8).map(function (c) { return '<tr><td class="tnum text-secondary">' + c.t + '</td><td><span class="fw-medium">' + esc(c.cmd) + '</span><div class="small text-secondary">' + c.robot + '</div></td><td class="small text-nowrap">' + esc(c.res) + '</td><td class="text-end">' + (c.st === '완료' ? App.badge('ok', '완료') : App.badge('bad', c.st)) + '</td></tr>'; }).join('');
    $('#resp-log').textContent = S.cmdLog.slice(0, 7).map(function (c, i) { return c.t + ' ' + c.robot + ' ' + (c.st === '완료' ? 'ACK code=200' : 'TIMEOUT code=-1') + ' seq=' + (1182 - i); }).join('\n');
    var block = off || S.estop;
    $$('[data-cmd],[data-dev],[data-angle]').forEach(function (b) { b.disabled = block; });
    $('#light-sw').disabled = block;
    $('#ctl-meta').className = 'ctl-meta small mt-2 ' + (block ? 'text-danger fw-semibold' : 'text-secondary');
    if (block) $('#ctl-meta').textContent = off ? '오프라인 — 명령을 보낼 수 없음 (통신 복구 후 다시 시도)' : '비상정지 중 — 헤더의 [정지 해제] 후 명령을 보낼 수 있음';
    else if (/오프라인|비상정지/.test($('#ctl-meta').textContent)) $('#ctl-meta').textContent = '명령은 0.8초 안에 로봇 응답(ACK)을 받습니다 — 샘플 응답';
    $('#feed').classList.toggle('is-stopped', st === '정지' || S.estop || off);
    $('#feed-stop').textContent = off ? '오프라인 — 영상 수신 없음' : S.estop ? '비상정지 — 모든 로봇 정지' : '일시정지 중';
    $('#feed').classList.toggle('is-dim', !S.light);
    /* 고른 로봇의 카메라(샘플 정지 화면)와 위치 — 로봇마다 다른 관로 안 장면 */
    var fsrc = 'assets/img/' + ({ 'SR-01': 'media-08', 'SR-02': 'camera-feed', 'SR-03': 'media-05', 'SR-04': 'media-07' }[ctlRobot] || 'camera-feed') + '.webp', fimg = $('#feed img');
    if (fimg.getAttribute('src') !== fsrc) { fimg.setAttribute('src', fsrc); fimg.alt = ctlRobot + ' 전방 카메라 ' + (off ? '마지막' : '') + ' 정지 화면(샘플) — 구간 ' + r.seg + ' 관로 내부'; }
    $('#feed-pos').textContent = r.seg + ' · ' + r.dist + ' m';
    $('#feed-light').textContent = S.light ? '켜짐' : '꺼짐';
    $('#light-sw').setAttribute('aria-checked', !!S.light); $('#light-txt').textContent = S.light ? '켜짐' : '꺼짐';
    $('#feed-angle').textContent = (S.camAngle || 0) + '°'; $('#angle-val').textContent = (S.camAngle || 0) + '°';
    $('#sampler-state').textContent = S.sampler;
    $$('[data-dev]').forEach(function (b) { b.classList.toggle('btn-primary', b.getAttribute('data-dev') === S.sampler); b.setAttribute('aria-pressed', b.getAttribute('data-dev') === S.sampler); });
  }

  /* ════════ 3. 가스 모니터링 ════════ */
  var gasTab = 'h2s', hist = {};
  KEYS.forEach(function (g, i) { hist[g] = {}; ['top', 'mid', 'bot'].forEach(function (p, j) { hist[g][p] = App.series(GAS[g].base[p], 30, GAS[g].jit * 1.5, i * 3 + j + 1); hist[g][p][29] = GAS[g].base[p]; }); });
  function axis(g) {
    var mx = { o2: [19, 21.5, [19, 19.5, 20, 20.5, 21, 21.5]], co: [0, 30, [0, 10, 20, 30]], h2s: [0, 12, [0, 2, 4, 6, 8, 10, 12]], co2: [0, 0.3, [0, 0.1, 0.2, 0.3]], lel: [0, 12, [0, 4, 8, 12]] }[g];
    if (g === 'o2' && S.thresholds.o2 < mx[0]) mx = [S.thresholds.o2 - .5, 21.5, [17, 18, 19, 20, 21]];
    if (g !== 'o2' && S.thresholds[g] > mx[1]) mx[1] = S.thresholds[g] * 1.2;
    return mx;
  }
  var XL = ['09:12', '09:17', '09:22', '09:27', '09:32', '09:37', '지금'];
  function renderGas() {
    var h = '<div class="row row-cards">' +
      '<div class="col-12"><div class="card" data-component="gas-position-chart"><div class="card-body"><div class="row g-4">' +
        '<div class="col-lg"><div class="d-flex align-items-center flex-wrap gap-2 mb-2"><h3 class="card-title mb-0">H₂S 위치별 실시간 · SR-02 · 구간 B-3</h3>' +
          '<span class="ms-auto text-secondary small">경고 기준 <strong class="text-danger" data-testid="h2s-threshold" data-th="h2s"></strong> · <span class="auto-label">3초마다 갱신</span></span></div>' +
          '<div class="chart" id="h2s-chart" style="height:16.5rem"></div></div>' +
        '<div class="col-lg-auto" style="min-width:11rem"><div class="d-flex flex-lg-column h-100 justify-content-around gap-2">' +
          ['top', 'mid', 'bot'].map(function (p, i) {
            return '<div class="' + (i ? 'border-lg-top pt-lg-3 ' : '') + 'flex-fill"><div class="d-flex align-items-center gap-1"><span class="legend-sw" style="background:' + COL[p] + '"></span>' + App.POS[p] + '</div>' +
              '<div class="chart-legend-val tnum"><span data-live="h2s-' + p + '">' + GAS.h2s.base[p] + '</span> <span class="fs-5 fw-normal text-secondary">ppm</span></div>' +
              '<div class="st-slot" ' + (p === 'top' ? 'data-testid="h2s-status" ' : '') + 'data-status="h2s-' + p + '"></div></div>';
          }).join('') + '</div></div>' +
      '</div></div></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header flex-wrap gap-2"><h3 class="card-title">가스 종류별 실시간</h3><div class="ms-auto btn-group" role="tablist" aria-label="가스 종류">' +
        KEYS.map(function (g) { return '<button type="button" class="btn btn-sm' + (g === gasTab ? ' active' : '') + '" role="tab" aria-selected="' + (g === gasTab) + '" data-gtab="' + g + '">' + GAS[g].label + '</button>'; }).join('') + '</div></div>' +
        '<div class="card-body"><div class="d-flex flex-wrap gap-4 mb-3" id="gtab-legend"></div><div class="chart" id="gtab-chart" style="height:14rem"></div></div></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">기준 이탈 이력</h3><span class="ms-auto text-secondary small">최근 30일</span></div><div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>시각</th><th>가스</th><th>위치</th><th class="text-end">측정값</th><th class="text-end">기준</th><th>로봇·구간</th><th>상태</th></tr></thead><tbody id="exceed-rows"></tbody></table></div></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">측정 이력 · 일별 평균 H₂S 상부</h3><button type="button" class="btn ms-auto" data-action="gas-csv">' + I('download') + 'CSV 다운로드</button></div><div class="card-body"><div class="chart" id="daily-chart" style="height:13rem"></div></div></div></div>' +
      ['o2', 'co', 'co2'].map(function (g) { return '<div class="col-lg-4"><div class="card"><div class="card-body"><div class="d-flex align-items-center"><h3 class="card-title mb-0">' + GAS[g].label + ' ' + GAS[g].name + ' · 1시간</h3><span class="ms-auto st-slot text-end" data-status="' + g + '-mid"></span></div><div class="h1 my-2"><span data-live="' + g + '-mid">' + App.fmt(g, GAS[g].base.mid) + '</span> <span class="fs-3 fw-normal">' + GAS[g].unit + '</span></div><div class="mini" data-mini="' + g + '"></div><div class="text-secondary small mt-2">중부 기준 · 경고 기준 <span data-th="' + g + '"></span></div></div></div></div>'; }).join('') +
      '</div>';
    $('#v-gas').innerHTML = h;
    $$('[data-gtab]').forEach(function (b) { b.addEventListener('click', function () { gasTab = b.getAttribute('data-gtab'); $$('[data-gtab]').forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-selected', x === b); }); drawGasCharts(); }); });
    App.barChart($('#daily-chart'), { groups: [[3.1], [3.6], [2.9], [4.4], [5.2], [4.8], [6.0]], max: 12, yticks: [0, 4, 8, 12], colors: ['#066fd1'], xlabels: ['11/30', '12/1', '12/2', '12/3', '12/4', '12/5', '12/6'], label: 'H₂S 상부 일별 평균 막대 그래프', threshold: null });
  }
  function drawGasCharts() {
    if (!$('#h2s-chart')) return;
    var ax = axis('h2s'), th = S.thresholds.h2s;
    App.lineChart($('#h2s-chart'), { min: ax[0], max: ax[1], yticks: ax[2], xlabels: XL, threshold: th, thLabel: '기준 ' + th + ' ppm', lines: ['bot', 'mid', 'top'].map(function (p) { return { vals: hist.h2s[p], color: COL[p] }; }), label: 'H₂S 상부·중부·하부 실시간 선 그래프, 빨간 점선은 경고 기준' });
    var g = gasTab; ax = axis(g);
    App.lineChart($('#gtab-chart'), { min: ax[0], max: ax[1], yticks: ax[2], xlabels: XL, threshold: S.thresholds[g], thLabel: '기준 ' + S.thresholds[g] + ' ' + GAS[g].unit, lines: ['bot', 'mid', 'top'].map(function (p) { return { vals: hist[g][p], color: COL[p] }; }), label: GAS[g].name + ' 위치별 선 그래프' });
    $('#gtab-legend').innerHTML = ['top', 'mid', 'bot'].map(function (p, i) { return '<div class="' + (i ? 'border-start ps-4' : '') + '"><div class="d-flex align-items-center"><span class="legend-sw" style="background:' + COL[p] + '"></span>' + GAS[g].label + ' ' + App.POS[p] + '</div><div class="chart-legend-val tnum"><span data-live="' + g + '-' + p + '">' + App.fmt(g, App.live[g][p]) + '</span> <span class="fs-5 fw-normal text-secondary">' + GAS[g].unit + '</span></div></div>'; }).join('');
    $$('[data-mini]').forEach(function (el) { var k = el.getAttribute('data-mini'); el.innerHTML = App.spark(hist[k].mid, { h: 64, fill: true }); });
  }
  function renderExceed() {
    var rows = S.exceedLog.map(function (e) { return '<tr><td class="tnum">' + e.t + '</td><td class="fw-medium">' + GAS[e.g].label + '</td><td>' + App.POS[e.p] + '</td><td class="text-end tnum">' + App.fmt(e.g, e.v) + ' ' + GAS[e.g].unit + '</td><td class="text-end tnum">' + e.th + ' ' + GAS[e.g].unit + '</td><td>SR-02 · B-3</td><td>' + (App.gasStatus(e.g, e.p) === 'bad' ? App.badge('bad', '미해결') : App.badge('ok', '해결됨')) + '</td></tr>'; });
    rows = rows.concat([['12-04 15:20', 'H₂S', '하부', '11.3 ppm', '10 ppm', 'SR-02 · B-2'], ['12-01 10:48', 'O₂', '하부', '17.6 %', '18 %', 'SR-03 · 남부'], ['11-28 16:02', 'LEL', '중부', '11 %', '10 %', 'SR-01 · A-2']].map(function (r) { return '<tr><td class="tnum">' + r[0] + '</td><td class="fw-medium">' + r[1] + '</td><td>' + r[2] + '</td><td class="text-end tnum">' + r[3] + '</td><td class="text-end tnum">' + r[4] + '</td><td>' + r[5] + '</td><td>' + App.badge('ok', '해결됨') + '</td></tr>'; }));
    if ($('#exceed-rows')) $('#exceed-rows').innerHTML = rows.join('');
  }
  function thresholdForm() {
    $('#threshold-fields').innerHTML = KEYS.map(function (g) {
      return '<div class="col-sm-6"><label class="form-label" for="threshold-' + g + '">' + GAS[g].label + ' ' + GAS[g].name + (GAS[g].low ? ' (이 값 미만이면 경고)' : ' (이 값 초과면 경고)') + '</label>' +
        '<div class="input-group"><input type="text" inputmode="decimal" class="form-control" id="threshold-' + g + '" value="' + S.thresholds[g] + '" aria-describedby="err-' + g + '"><span class="input-group-text">' + GAS[g].unit + '</span></div>' +
        '<div class="small text-danger mt-1" id="err-' + g + '" style="min-height:1.25rem"></div></div>';
    }).join('');
  }
  function saveThreshold(e) {
    e.preventDefault();
    var next = {}, ok = true;
    KEYS.forEach(function (g) {
      var inp = $('#threshold-' + g), raw = inp.value.trim(), v = Number(raw), err = '';
      if (raw === '' || isNaN(v)) err = '숫자를 입력하세요';
      else if (v < 0) err = '0 이상 숫자를 입력하세요';
      else if (GAS[g].unit === '%' && v > 100) err = '0~100 사이 숫자를 입력하세요';
      inp.classList.toggle('is-invalid', !!err); inp.setAttribute('aria-invalid', !!err); $('#err-' + g).textContent = err;
      if (err) ok = false; else next[g] = v;
    });
    if (!ok) { var f = $('#threshold-form .is-invalid'); if (f) f.focus(); return; }
    var before = {}; App.exceedList().forEach(function (x) { before[x.g + x.p] = 1; });
    S.thresholds = next;
    App.exceedList().forEach(function (x) {
      if (before[x.g + x.p]) return;
      S.exceedLog.unshift({ t: '12-06 ' + App.now().slice(0, 5), g: x.g, p: x.p, v: x.v, th: next[x.g] });
      App.notify('bad', GAS[x.g].label + ' 기준 이탈 · ' + App.POS[x.p], App.fmt(x.g, x.v) + ' ' + GAS[x.g].unit + ' (기준 ' + next[x.g] + ' ' + GAS[x.g].unit + ') · SR-02 B-3');
    });
    App.commit();
    App.modal('threshold-modal').hide();
    App.toast('기준값을 저장했습니다');
  }

  /* ════════ 4. 관로·탐사구역 ════════ */
  var zoom = 1;
  function renderPipes() {
    function card(title, body, extra, comp) { return '<div class="col-lg-6"><div class="card"' + (comp ? ' data-component="' + comp + '"' : '') + '><div class="card-body"><div class="d-flex align-items-center mb-2"><h3 class="card-title mb-0">' + title + '</h3>' + (extra || '') + '</div>' + body + '</div></div></div>'; }
    var legend = '<div class="d-flex flex-wrap gap-3 small text-secondary mt-1"><span><svg width="26" height="8" aria-hidden="true"><line x1="1" y1="4" x2="25" y2="4" stroke="#008424" stroke-width="5" stroke-linecap="round"/></svg> 완료(실선)</span><span><svg width="26" height="10" aria-hidden="true"><line x1="2" y1="5" x2="24" y2="5" stroke="#066fd1" stroke-width="8" stroke-linecap="round"/></svg> 진행 중(굵은 선)</span><span><svg width="26" height="8" aria-hidden="true"><line x1="1" y1="4" x2="25" y2="4" stroke="#a3a3a3" stroke-width="3" stroke-dasharray="5 4"/></svg> 예정(점선)</span></div>';
    var scale = '<div class="d-flex align-items-center justify-content-center gap-2 small text-secondary mt-1"><span>H₂S 0</span><span style="width:9rem;height:8px;border-radius:4px;background:linear-gradient(90deg,#2fb344,#c3c839,#f59f00,#d33637)"></span><span>6+ ppm</span><span class="ms-2"><svg width="22" height="8" aria-hidden="true"><line x1="1" y1="4" x2="21" y2="4" stroke="#bbb" stroke-width="5" stroke-dasharray="4 3"/></svg> 측정 전</span></div>';
    var h = '<div class="row row-cards">' +
      card('관로 전체 구조', drawMap({ interactive: true, aria: '관로 전체 구조. 구간을 누르면 관경·길이·재질이 보입니다' }) + legend +
        '<div class="map-info mt-2 border-top pt-2" id="seg-info" role="status" aria-live="polite"><div class="text-secondary">구간을 누르면 관경·길이·재질이 여기에 표시됩니다.</div></div>', '<span class="ms-auto text-secondary small">7구간 · 1.92 km</span>', 'pipe-map') +
      card('맨홀 위치', drawMap({ mode: 'manhole', labels: false, aria: '맨홀 M1~M8 위치' }) + '<div class="small text-secondary mt-1">맨홀 8개 · 깊이 2.1~4.6 m · M5·M6는 작업자 진입 예정 지점</div>') +
      card('탐사 경로·로봇 위치', drawMap({ mode: 'route', robots: true, aria: '탐사 경로와 로봇 SR-02(B-3 64%), SR-03(B-1) 위치' }) + '<div class="small text-secondary mt-1">파란 점선 = 지나온 경로 · 위치는 이동거리 비례 추정(샘플)</div>') +
      card('위험구간 · H₂S 농도', drawMap({ mode: 'risk', aria: '구간별 H₂S 농도 색 척도' }) + scale) +
      card('가스 측정 위치·결함 위치', drawMap({ mode: 'gray', points: true, labels: true, aria: '가스 측정점(파란 원)과 결함 위치(빨간 삼각형)' }) + '<div class="d-flex flex-wrap gap-3 small text-secondary mt-1"><span><svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="4" fill="#fff" stroke="#066fd1" stroke-width="2.5"/></svg> 가스 측정점 10</span><span><svg width="14" height="12" aria-hidden="true"><path d="M7 1 L13 11 L1 11 Z" fill="#d33637"/></svg> 결함 4(균열·이음부 이탈·침전물·뿌리 침입)</span></div>') +
      card('구간 상세 · B-3', '<div class="position-relative overflow-hidden rounded" style="background:#fafafa">' + drawMap({ robots: true, zoomG: true, id: 'zoom-svg', aria: '구간 B-3 확대 지도' }) +
        '<div class="zoom-ctrl"><button type="button" class="btn btn-icon" data-zoom="1" aria-label="확대">' + I('zoom-in') + '</button><button type="button" class="btn btn-icon" data-zoom="-1" aria-label="축소">' + I('zoom-out') + '</button></div></div>' +
        '<div class="small text-secondary mt-1">B-3 · M5→M6 · 1000 mm 흄관 · 284 m · 진행 64 % · 확대 <span id="zoom-val">100</span> %</div>') +
      '</div>';
    $('#v-pipes').innerHTML = h;
    $$('#v-pipes .seg').forEach(function (g) {
      function pick() {
        $$('#v-pipes .seg').forEach(function (x) { x.classList.toggle('is-selected', x === g); x.setAttribute('aria-pressed', x === g); });
        var s = seg(g.getAttribute('data-seg')), stt = s.st === 'done' ? App.badge('ok', '완료') : s.st === 'run' ? App.badge('info', '진행 중 ' + s.prog + '%') : App.badge('off', '예정');
        $('#seg-info').innerHTML = '<div class="d-flex align-items-center gap-2 mb-1"><strong>구간 ' + s.id + '</strong><span class="text-secondary">' + s.a + ' → ' + s.b + '</span>' + stt + '</div><div class="row g-2 small"><div class="col-auto">관경 <strong>' + s.dia + ' mm</strong></div><div class="col-auto">길이 <strong>' + s.len + ' m</strong></div><div class="col-auto">재질 <strong>' + s.mat + '</strong></div><div class="col-auto">H₂S 최고 <strong>' + (s.h2s == null ? '측정 전' : s.h2s + ' ppm') + '</strong></div></div>';
      }
      g.addEventListener('click', pick); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });
    $$('[data-zoom]').forEach(function (b) { b.addEventListener('click', function () { zoom = Math.max(1, Math.min(3, zoom + (+b.getAttribute('data-zoom')) * 0.5)); $('#zoom-svg .zoom-g').style.transform = 'scale(' + zoom + ')'; $('#zoom-val').textContent = Math.round(zoom * 100); }); });
    $('#zoom-svg .zoom-g').style.transform = 'scale(1)';
  }

  /* ════════ 5. 영상·분석 ════════ */
  function renderVideo() {
    var q = ($('#media-q').value || '').trim();
    var list = D.media.filter(function (m) { return !q || (m.seg + ' ' + m.robot + ' ' + m.kind + ' ' + m.st + ' ' + m.dets.map(function (d) { return d.l; }).join(' ')).indexOf(q) >= 0; });
    $('#media-count').textContent = q ? '검색 결과 ' + list.length + '건 · "' + q + '"' : '1-' + D.media.length + ' / ' + (119 + D.media.length) + '건';
    if (!list.length) {
      $('#v-video').innerHTML = '<div class="empty"><div class="empty-icon">' + I('search', 'icon-lg') + '</div><p class="empty-title">검색 결과가 없습니다</p><p class="empty-subtitle text-secondary">"' + esc(q) + '"에 맞는 영상·이미지가 없습니다. 구간(B-3)·로봇(SR-02)·탐지 항목(균열)으로 찾아 보세요.</p><div class="empty-action"><button type="button" class="btn btn-primary" data-action="clear-q">검색 지우기</button></div></div>';
      $('[data-action=clear-q]').addEventListener('click', function () { $('#media-q').value = ''; renderVideo(); $('#media-q').focus(); });
      return;
    }
    $('#v-video').innerHTML = '<div class="row row-cards" data-component="media-grid">' + list.map(function (m) {
      var i = D.media.indexOf(m), n = m.dets.length;
      return '<div class="col-sm-6 col-lg-4"><div class="card card-sm">' +
        '<button type="button" class="media-open" data-media="' + i + '" aria-label="' + m.kind + ' 상세 보기 · ' + m.robot + ' 구간 ' + m.seg + ' ' + m.t + '"><img src="assets/img/' + m.img + '.webp" alt="" width="1500" height="1000" loading="lazy">' +
          '<span class="media-tag">' + (m.kind === '영상' ? I('player-play') + '영상 ' + m.dur : I('photo') + '이미지') + '</span></button>' +
        '<div class="card-body"><div class="d-flex align-items-center"><span class="avatar avatar-sm me-3 bg-primary-lt fw-semibold" style="font-size:10px">' + m.robot.replace('SR-', 'SR') + '</span>' +
          '<div><div>구간 ' + m.seg + ' · ' + m.pos + '</div><div class="text-secondary">' + m.t + '</div></div>' +
          '<div class="ms-auto text-end"><div class="' + (n ? 'text-danger fw-semibold' : 'text-secondary') + '">' + I('alert-triangle', 'icon-sm') + ' 탐지 ' + n + '</div><div class="text-secondary small">' + (m.added ? '<span class="st st-info">새로 등록</span> ' : '') + m.st + '</div></div></div></div>' +
        '</div></div>';
    }).join('') + '</div>';
    $$('[data-media]').forEach(function (b) { b.addEventListener('click', function () { openMedia(+b.getAttribute('data-media')); }); });
  }
  function openMedia(i) {
    var m = D.media[i];
    $('#media-title').textContent = m.kind + ' · ' + m.robot + ' · 구간 ' + m.seg + ' · ' + m.t;
    var r = function (base, d) { return (base + d).toFixed(1); };
    $('#media-body').innerHTML = '<div class="row g-4"><div class="col-lg-8"><div class="det-wrap"><img src="assets/img/' + m.img + '.webp" alt="' + m.kind + ' 확대 — 구간 ' + m.seg + ' ' + m.pos + ' (샘플)" width="1500" height="1000">' +
      m.dets.map(function (d) { return '<div class="det-box" style="left:' + d.b[0] + '%;top:' + d.b[1] + '%;width:' + d.b[2] + '%;height:' + d.b[3] + '%"><span>' + d.l + ' ' + d.c + '%</span></div>'; }).join('') + '</div>' +
      '<div class="small text-secondary mt-2">노란 상자 = 외부 AI 분석 결과(더미) · 탐지 위치와 신뢰도</div></div>' +
      '<div class="col-lg-4"><div class="datagrid mb-3" style="--tblr-datagrid-item-width:8rem"><div class="datagrid-item"><div class="datagrid-title">로봇</div><div class="datagrid-content">' + m.robot + '</div></div><div class="datagrid-item"><div class="datagrid-title">위치</div><div class="datagrid-content">' + m.seg + ' · ' + m.pos + '</div></div><div class="datagrid-item"><div class="datagrid-title">촬영</div><div class="datagrid-content">2026-' + m.t + '</div></div><div class="datagrid-item"><div class="datagrid-title">분석</div><div class="datagrid-content">' + m.st + '</div></div></div>' +
      '<h4 class="mb-2">탐지 항목</h4>' + (m.dets.length ? '<ul class="list-unstyled mb-3">' + m.dets.map(function (d) { return '<li class="d-flex align-items-center gap-2 py-1 border-bottom">' + App.badge('bad', d.l) + '<span class="tnum">신뢰도 ' + d.c + '%</span><span class="ms-auto text-secondary tnum">' + (d.at === '—' ? '정지 이미지' : '영상 ' + d.at) + '</span></li>'; }).join('') + '</ul>' : '<p class="text-secondary">탐지된 항목이 없습니다.</p>') +
      '<h4 class="mb-2">같은 시각 측정값</h4><table class="table table-sm mb-0"><tbody><tr><td>O₂</td><td class="text-end tnum">' + r(20.4, -i * .05) + ' %</td></tr><tr><td>H₂S 상부</td><td class="text-end tnum">' + r(m.seg === 'B-3' ? 6.0 : 3.2, i * .1) + ' ppm</td></tr><tr><td>CO</td><td class="text-end tnum">' + (7 + i % 3) + ' ppm</td></tr></tbody></table>' +
      '<div class="small text-secondary mt-2">분석 이력: ' + (m.dets.length || m.st === '분석 완료' ? '외부 AI 결과 수신 ' + m.t.split(' ')[1] + ' · 연결 정상(샘플 수신)' : '외부 AI 분석 요청 ' + m.t.split(' ')[1] + ' · 결과 대기(샘플)') + '</div></div></div>';
    App.modal('media-modal').show();
  }

  /* ════════ 6. 프로젝트·일정 ════════ */
  var schedTab = '전체';
  function renderSchedule() {
    var tabs = ['전체', '한빛시 하수도사업소', '가람구청'];
    var cols = [['plan', '예정'], ['run', '진행 중'], ['done', '완료']];
    var h = '<ul class="nav nav-bordered mb-4" role="tablist" aria-label="발주처">' + tabs.map(function (t) { return '<li class="nav-item" role="presentation"><button type="button" class="nav-link' + (t === schedTab ? ' active' : '') + '" role="tab" aria-selected="' + (t === schedTab) + '" data-stab="' + t + '">' + t + '</button></li>'; }).join('') + '</ul>' +
      '<div class="row g-3" data-component="schedule-board">' + cols.map(function (c) {
        var items = D.tasks.filter(function (t) { return t.col === c[0] && (schedTab === '전체' || t.client === schedTab); });
        return '<div class="col-md-4"><h2 class="board-col-title">' + c[1] + ' <span class="text-secondary fw-normal fs-4">' + items.length + '</span></h2><div class="row row-cards">' + (items.length ? items.map(function (t) {
          var top = t.col === 'run' ? ' card-status-top bg-primary' : t.col === 'done' ? ' card-status-top bg-green' : '';
          return '<div class="col-12"><div class="card"><div class="card-status-top ' + (t.col === 'run' ? 'bg-primary' : t.col === 'done' ? 'bg-green' : 'bg-transparent') + '"></div><div class="card-body">' +
            '<div class="small text-secondary mb-1">' + t.client + '</div><h3 class="card-title mb-2">' + t.title + '</h3>' +
            (t.img ? '<img class="card-img-top site mb-3" src="assets/img/' + t.img + '.webp" alt="현장 사진(샘플) — ' + t.title + '" width="1920" height="1080" loading="lazy">' : '') +
            (t.note ? '<div class="text-secondary mb-2">' + t.note + '</div>' : '') +
            (t.prog != null ? '<div class="d-flex align-items-center gap-2 mb-2"><div class="progress progress-sm flex-fill"><div class="progress-bar" style="width:' + t.prog + '%" aria-label="진행률 ' + t.prog + '%"></div></div><span class="small tnum">' + t.prog + '%</span></div>' : '') +
            '<div class="d-flex align-items-center gap-2 mt-2"><div class="avatar-list avatar-list-stacked">' + t.who.map(function (a) { return '<span class="avatar avatar-xs rounded" style="background-image:url(assets/img/' + a + '.webp)"></span>'; }).join('') + '</div>' +
            '<span class="ms-auto text-warning-emphasis small d-inline-flex align-items-center gap-1">' + I('calendar', 'icon-sm') + t.date + '</span><span class="st st-info">' + I('robot') + t.robot + '</span></div>' +
            (t.steps ? '<div class="mt-3 border-top">' + t.steps.map(function (s) { return '<div class="d-flex align-items-center gap-2 py-2 border-bottom small' + (s[1] ? ' text-secondary' : '') + '">' + (s[1] ? I('check', 'icon-sm text-success') + '<s>' + s[0] + '</s>' : I('circle-dot', 'icon-sm') + s[0]) + '</div>'; }).join('') + '</div>' : '') +
            '</div></div></div>';
        }).join('') : '<div class="col-12"><div class="card card-body text-secondary">이 발주처의 ' + c[1] + ' 일정이 없습니다.</div></div>') + '</div></div>';
      }).join('') + '</div>';
    $('#v-schedule').innerHTML = h;
    $$('[data-stab]').forEach(function (b) { b.addEventListener('click', function () { schedTab = b.getAttribute('data-stab'); renderSchedule(); $('[data-stab="' + schedTab + '"]').focus(); }); });
  }

  /* ════════ 7. 안전·알림 ════════ */
  function track(pattern) { return '<div class="tracking">' + pattern.split('').map(function (c, i) { var k = c === 'w' ? 'warn' : c === 'b' ? 'bad' : 'ok'; return '<div class="tracking-block tb-' + k + '" title="' + (30 - i) + '일 전 · ' + { ok: '정상', warn: '저하', bad: '장애' }[k] + '"></div>'; }).join('') + '</div>'; }
  function renderSafety() {
    var metric = function (t, v, icon, id) { return '<div class="col-sm-6 col-lg-3"><div class="card"><div class="card-body"><div class="d-flex align-items-center"><div><div class="subheader">' + t + '</div><div class="h3 mb-0 mt-1"' + (id ? ' id="' + id + '"' : '') + '>' + v + '</div></div><span class="avatar avatar-md avatar-rounded ms-auto bg-transparent border">' + I(icon) + '</span></div></div></div></div>'; };
    var h = '<div class="row row-deck row-cards">' + metric('30일 경보 수', '12건', 'alert-triangle') + metric('무사고 일수', '214일', 'shield-check') + metric('평균 조치 시간', '7분', 'clock') + metric('미해결 경보', '1건', 'bell', 'unresolved') +
      '<div class="col-lg-8"><div class="card" data-component="sensor-tracking"><div class="card-header"><h3 class="card-title">센서·통신 상태 · 30일</h3><span class="ms-auto">' + App.badge('warn', '일부 저하') + '</span></div><div class="list-group list-group-flush">' +
        [['O₂ 센서 (SR-02)', '100.0 %', 'gggggggggggggggggggggggggggggg'], ['H₂S 센서 (SR-02)', '99.2 % · 교정 D-12', 'gggggggggggggggwgggggggggggggg'], ['유선 통신', '98.6 %', 'ggggggggggwgggggggggggggggggwg'], ['무선 통신', '93.1 %', 'gggggwggggggbggggwgggwgggggggb']].map(function (r) { return '<div class="list-group-item"><div class="d-flex mb-2"><span class="fw-medium">' + r[0] + '</span><span class="ms-auto text-secondary">' + r[1] + '</span></div>' + track(r[2]) + '</div>'; }).join('') +
        '</div><div class="card-footer d-flex flex-wrap gap-3 small"><span class="text-secondary">30일 전</span><span class="mx-auto d-flex gap-3"><span><span class="legend-sw tb-ok"></span>정상</span><span><span class="legend-sw tb-warn"></span>저하(빗금)</span><span><span class="legend-sw tb-bad"></span>장애(세로줄)</span></span><span class="text-secondary">오늘</span></div></div></div>' +
      '<div class="col-lg-4"><div class="card"><div class="card-header"><h3 class="card-title">최근 경보</h3></div><div class="list-group list-group-flush" id="recent-alerts"></div><div class="card-footer"><a href="#/gas" class="hit">가스 기준 이탈 이력 보기</a></div></div></div>' +
      '<div class="col-lg-8"><div class="card"><div class="card-header"><h3 class="card-title">기상 연동 경고 · 시간당 강수량(mm)</h3>' + linkTag('기상청') + '</div><div class="card-body"><div class="chart" id="rain-chart" style="height:13rem"></div><div class="small text-secondary mt-2">빨간 점선 = 유입 수위 경고 기준 10 mm/h · 기상청 단기예보(샘플 값)</div></div></div></div>' +
      '<div class="col-lg-4"><div class="card"><div class="card-header"><h3 class="card-title">일별 경보</h3></div><div class="card-body"><div class="chart" id="daily-alerts" style="height:13rem"></div></div></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">안전 기록</h3><span class="ms-auto text-secondary small">작업허가서·위험성평가·교육 이력</span></div><div class="table-responsive"><table class="table card-table table-vcenter text-nowrap"><thead><tr><th>구분</th><th>내용</th><th>일자</th><th>담당</th><th>상태</th></tr></thead><tbody>' +
        [['작업허가서', '밀폐공간 작업허가 · 중앙로 M5~M6' + (S.permit ? ' · ' + S.permit.no : ''), '2026-12-06', '박지훈', S.permit ? App.badge('ok', '발급 완료 ' + S.permit.t) : App.badge('info', '발급 대기')], ['위험성평가', '하수관로 진입 작업 위험성평가(정기)', '2026-12-02', '윤미경', App.badge('ok', '승인')], ['감소대책', 'H₂S 고농도 구간 강제 환기 2회 추가', '2026-12-02', '윤미경', App.badge('ok', '이행')], ['비상조치계획', '질식 사고 대응 · 구조 장비·연락망', '2026-11-20', '윤미경', App.badge('ok', '최신')], ['안전교육', '밀폐공간 특별교육 16시간 · 9명', '2026-11-14', '윤미경', App.badge('ok', '이수')]].map(function (r) { return '<tr><td class="fw-medium">' + r[0] + '</td><td>' + r[1] + '</td><td class="tnum">' + r[2] + '</td><td>' + r[3] + '</td><td>' + r[4] + '</td></tr>'; }).join('') +
        '</tbody></table></div></div></div></div>';
    $('#v-safety').innerHTML = h;
    App.barChart($('#rain-chart'), { groups: [[0], [0], [0], [0.5], [2], [6], [12], [14], [9], [4]], max: 16, yticks: [0, 4, 8, 12, 16], colors: ['#4299e1'], threshold: 10, xlabels: ['10시', '11시', '12시', '13시', '14시', '15시', '16시', '17시', '18시', '19시'], label: '시간당 강수량 예보 막대 그래프' });
    App.barChart($('#daily-alerts'), { groups: [[1], [0], [2], [1], [0], [3], [1]], max: 4, yticks: [0, 2, 4], colors: ['#d33637'], xlabels: ['11/30', '12/1', '12/2', '12/3', '12/4', '12/5', '12/6'], label: '일별 경보 수 막대 그래프' });
  }
  function updateSafety() {
    if (!$('#recent-alerts')) return;
    var items = S.exceedLog.filter(function (e) { return App.gasStatus(e.g, e.p) === 'bad'; }).map(function (e) { return ['bad', GAS[e.g].label + ' 기준 이탈 · ' + App.POS[e.p], e.t + ' · ' + App.fmt(e.g, e.v) + ' ' + GAS[e.g].unit, false]; });
    if (S.estop) items.unshift(['bad', '비상정지 발령', '전체 로봇 정지', false]);
    items = items.concat([['bad', 'SR-04 통신 장애', '12-06 09:20 · 진행 중', false], ['bad', 'H₂S 기준 이탈 · 하부', '12-04 15:20 · 12분', true], ['warn', 'O₂ 결핍 · 하부', '12-01 10:48 · 9분', true], ['warn', 'SR-03 배터리 저하', '11-29 14:02 · 25분', true]]);
    $('#recent-alerts').innerHTML = items.slice(0, 6).map(function (a) { return '<div class="list-group-item"><div class="row align-items-center"><div class="col-auto"><span class="status-dot ' + (a[0] === 'bad' ? 'bg-red' : 'bg-yellow') + '"></span></div><div class="col"><div class="fw-medium">' + a[1] + '</div><div class="text-secondary small">' + a[2] + '</div></div><div class="col-auto">' + (a[3] ? App.badge('ok', '해결됨') : App.badge('bad', '미해결')) + '</div></div></div>'; }).join('');
    var un = items.filter(function (a) { return !a[3]; }).length;
    $('#unresolved').textContent = un + '건';
    $('#safety-state').textContent = un > 1 ? '경고' : '주의';
  }

  /* ════════ 8. 견적·보고서 ════════ */
  var repTab = 'est', DIFF = { '보통': 1.0, '어려움': 1.3, '매우 어려움': 1.6 }, UNIT = 6500, DIA = { 600: 1.0, 800: 1.1, 1000: 1.2, 1200: 1.4 };
  function renderReports() {
    var h = '<div class="card card-lg"><div class="card-header no-print"><ul class="nav nav-tabs card-header-tabs" role="tablist">' +
      '<li class="nav-item" role="presentation"><button type="button" class="nav-link' + (repTab === 'est' ? ' active' : '') + '" role="tab" aria-selected="' + (repTab === 'est') + '" data-rtab="est">' + I('file-invoice', 'me-1') + '견적서</button></li>' +
      '<li class="nav-item" role="presentation"><button type="button" class="nav-link' + (repTab === 'rep' ? ' active' : '') + '" role="tab" aria-selected="' + (repTab === 'rep') + '" data-rtab="rep">' + I('file-text', 'me-1') + '보고서 <span class="badge bg-primary-lt ms-1 tnum" id="rep-pending" style="min-width:1.5rem"></span></button></li></ul></div>' +
      '<div class="card-body" data-component="estimate-sheet" id="rep-body"></div></div>';
    $('#v-reports').innerHTML = h;
    $$('[data-rtab]').forEach(function (b) { b.addEventListener('click', function () { repTab = b.getAttribute('data-rtab'); renderReports(); $('[data-rtab=' + repTab + ']').focus(); }); });
    drawReportBody();
  }
  function drawReportBody() {
    var body = $('#rep-body'); if (!body) return;
    var pend = S.reports.filter(function (r) { return r.st === '검토 중'; }).length; var rp = $('#rep-pending'); rp.textContent = pend || 0; rp.style.visibility = pend ? 'visible' : 'hidden'; rp.setAttribute('aria-hidden', !pend);
    if (repTab === 'est') {
      var dk = DIFF[S.difficulty], rows = ['B-3', 'B-4', 'C-1'].map(function (id) { var s = seg(id); return { s: s, amt: s.len * UNIT * DIA[s.dia] * dk }; });
      var report = 1800000, sub = rows.reduce(function (a, r) { return a + r.amt; }, 0) + report, vat = sub * 0.1;
      body.innerHTML = '<div class="row"><div class="col-6"><p class="h3">수행사</p><address>관로온(가상)<br>한빛시 미래로 21<br>관제사업팀<br>ops@gwanro-on.example</address></div>' +
        '<div class="col-6 text-end"><p class="h3">발주처</p><address>한빛시 하수도사업소(가상)<br>한빛시 시청로 1<br>시설관리과<br>sewer@hanbit.example</address></div>' +
        '<div class="col-12 my-4 d-flex flex-wrap align-items-end gap-3"><h1 class="mb-0 me-auto">견적 EST-2026-031</h1><div><label class="form-label mb-1" for="difficulty">난이도</label><select class="form-select" id="difficulty" style="width:10rem">' + Object.keys(DIFF).map(function (k) { return '<option' + (k === S.difficulty ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></div></div></div>' +
        '<div class="table-responsive"><table class="table table-transparent est-table"><thead><tr><th class="text-center" style="width:1%"></th><th>항목</th><th class="text-end">길이</th><th class="text-end">관경 계수</th><th class="text-end">난이도 계수</th><th class="text-end">금액</th></tr></thead><tbody>' +
        rows.map(function (r, i) { return '<tr><td class="text-center">' + (i + 1) + '</td><td><p class="strong mb-1">구간 ' + r.s.id + ' 탐사 · 가스 측정</p><div class="text-secondary">' + r.s.a + '→' + r.s.b + ' · ' + r.s.dia + ' mm ' + r.s.mat + '</div></td><td class="text-end tnum">' + r.s.len + ' m</td><td class="text-end tnum">× ' + DIA[r.s.dia].toFixed(1) + '</td><td class="text-end tnum">× ' + dk.toFixed(1) + '</td><td class="text-end tnum">' + App.won(r.amt) + '</td></tr>'; }).join('') +
        '<tr><td class="text-center">4</td><td><p class="strong mb-1">탐사·결함분석 보고서 작성</p><div class="text-secondary">영상 분석 결과 정리 포함 · 1식</div></td><td class="text-end">1식</td><td class="text-end">—</td><td class="text-end">—</td><td class="text-end tnum">' + App.won(report) + '</td></tr>' +
        '<tr><td colspan="5" class="strong text-end">소계</td><td class="text-end tnum">' + App.won(sub) + '</td></tr><tr><td colspan="5" class="strong text-end">부가세 10%</td><td class="text-end tnum">' + App.won(vat) + '</td></tr>' +
        '<tr class="est-total"><td colspan="5" class="font-weight-bold text-uppercase text-end">합계</td><td class="font-weight-bold text-end tnum" data-testid="estimate-total">' + App.won(sub + vat) + '</td></tr></tbody></table></div>' +
        '<p class="text-secondary text-center mt-4 mb-0">산출 기준: m당 기본 단가 ' + UNIT.toLocaleString('ko-KR') + '원(샘플) × 관경 계수 × 난이도 계수(보통 1.0 · 어려움 1.3 · 매우 어려움 1.6). 샘플 단가이며 실제 단가가 아닙니다.</p>';
      $('#difficulty').addEventListener('change', function () { S.difficulty = this.value; App.commit(); drawReportBody(); $('#difficulty').focus(); App.toast('난이도 ' + S.difficulty + ' 기준으로 다시 계산했습니다'); });
    } else {
      body.innerHTML = '<div class="d-flex align-items-center mb-3"><h3 class="mb-0">보고서 3종</h3><span class="ms-auto text-secondary small">생성 → 검토 → 승인 → 발행</span></div>' +
        '<div class="table-responsive"><table class="table table-vcenter"><thead><tr><th>번호</th><th>보고서</th><th>종류</th><th>작성</th><th>상태</th><th class="text-end">동작</th></tr></thead><tbody>' +
        S.reports.map(function (r, i) {
          var kind = { '작성': 'off', '검토 중': 'warn', '승인': 'ok', '발행': 'info' }[r.st];
          var act = r.st === '검토 중' ? '<button type="button" class="btn btn-primary btn-sm" data-approve="' + i + '">승인</button>' : r.st === '작성' ? '<button type="button" class="btn btn-sm" data-review="' + i + '">검토 요청</button>' : '<span class="text-secondary small">완료</span>';
          return '<tr><td class="text-secondary tnum">' + r.id + '</td><td class="fw-medium">' + r.name + '</td><td>' + r.kind + '</td><td>' + r.by + ' · ' + r.date + '</td><td data-rep-status="' + i + '">' + App.badge(kind, r.st) + '</td><td class="text-end">' + act + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<h4 class="mt-4 mb-2">발행 이력</h4><ul class="list-unstyled mb-0">' + S.reportHistory.map(function (h) { return '<li class="py-2 border-bottom d-flex gap-3"><span class="text-secondary tnum">' + h.t + '</span><span>' + h.who + '</span><span>' + h.what + '</span></li>'; }).join('') + '</ul>';
      $$('[data-approve]').forEach(function (b) { b.addEventListener('click', function () { var r = S.reports[+b.getAttribute('data-approve')]; App.confirm({ title: '보고서를 승인합니까?', body: r.id + ' ' + r.name + ' — 승인하면 발행 대기로 넘어갑니다.', ok: '승인', onOk: function () { r.st = '승인'; S.reportHistory.unshift({ t: '2026-12-06 ' + App.now().slice(0, 5), who: '김현우', what: r.id + ' 승인' }); App.commit(); drawReportBody(); App.toast(r.id + ' 승인 완료'); } }); }); });
      $$('[data-review]').forEach(function (b) { b.addEventListener('click', function () { var r = S.reports[+b.getAttribute('data-review')]; r.st = '검토 중'; S.reportHistory.unshift({ t: '2026-12-06 ' + App.now().slice(0, 5), who: '김현우', what: r.id + ' 검토 요청' }); App.commit(); drawReportBody(); App.toast(r.id + ' 검토 요청'); }); });
    }
  }

  /* ════════ 실시간 값(3초) ════════ */
  function tick() {
    KEYS.forEach(function (g) { ['top', 'mid', 'bot'].forEach(function (p) { var b = GAS[g].base[p]; App.live[g][p] = b + (Math.random() - .5) * 2 * GAS[g].jit; }); });
    $$('[data-live]').forEach(function (e) { var k = e.getAttribute('data-live').split('-'); e.textContent = App.fmt(k[0], App.live[k[0]][k[1]]); });
    var ft = $('#feed-time'); if (ft) ft.textContent = App.now();
  }


  /* ════════ r3: 화면 저장 · 영상 등록 · 프로젝트 등록 · 작업허가서 발급 ════════ */
  function md(iso) { var p = iso.split('-'); return (+p[1]) + '월 ' + (+p[2]) + '일'; }
  function bindR3() {
    $('[data-action=save-view]').addEventListener('click', function () {
      var list = S.savedViews;
      App.formModal({ id: 'view-modal', title: '화면 저장', ok: '저장',
        body: '<label class="form-label" for="view-name">화면 이름</label><input class="form-control" id="view-name" value="관제 현황 · ' + (list.length + 1) + '" autocomplete="off">' +
          '<div class="small text-secondary mt-2">지금 보이는 카드 배치와 지표 기간(최근 1시간)을 이름으로 저장합니다.</div>' +
          '<div class="subheader mt-3 mb-1">저장된 화면 ' + list.length + '개</div>' + (list.length ? '<ul class="list-unstyled mb-0" id="view-list">' + list.map(function (v) { return '<li class="d-flex py-2 border-bottom">' + esc(v.name) + '<span class="ms-auto text-secondary small tnum">' + v.t + '</span></li>'; }).join('') + '</ul>' : '<div class="text-secondary" id="view-list">아직 저장한 화면이 없습니다.</div>'),
        onOk: function (f) {
          var inp = $('#view-name', f); if (App.invalid(inp, '화면 이름을 입력하세요')) { inp.focus(); return false; }
          S.savedViews.unshift({ name: inp.value.trim(), t: '12-06 ' + App.now().slice(0, 5) }); App.commit();
          App.toast('"' + inp.value.trim() + '" 화면을 저장했습니다 — 저장된 화면 ' + S.savedViews.length + '개');
        } });
    });
    $('[data-action=add-media]').addEventListener('click', function () {
      var files = [['camera-feed', 'SR02_B3_front_0950.mp4', '영상'], ['site-manhole', 'M5_manhole_entry.jpg', '이미지'], ['site-entry', 'B3_entry_check.jpg', '이미지']];
      App.formModal({ id: 'upload-modal', title: '영상 등록', ok: '등록', size: 'lg',
        body: '<div class="form-label" id="up-file-l">파일 <span class="text-secondary fw-normal">· 시연용 샘플 파일에서 고르기</span></div><div class="row g-2 mb-3" role="radiogroup" aria-labelledby="up-file-l">' +
          files.map(function (x, i) { return '<div class="col-4">' + App.pickBtn('up-file', i, x[0], x[1] + ' · ' + x[2], i === 0) + '</div>'; }).join('') + '</div>' +
          '<div class="row g-3"><div class="col-sm-4"><label class="form-label" for="up-robot">로봇</label><select class="form-select" id="up-robot"><option>SR-02</option><option>SR-01</option><option>SR-03</option></select></div>' +
          '<div class="col-sm-4"><label class="form-label" for="up-seg">구간</label><select class="form-select" id="up-seg">' + D.segments.map(function (s) { return '<option' + (s.id === 'B-3' ? ' selected' : '') + '>' + s.id + '</option>'; }).join('') + '</select></div>' +
          '<div class="col-sm-4"><label class="form-label" for="up-pos">위치</label><input class="form-control" id="up-pos" value="190 m"></div></div>' +
          '<div class="small text-secondary mt-3">등록하면 외부 AI 분석을 요청하고(샘플) 목록 맨 앞에 추가됩니다.</div>',
        onOk: function (f) {
          var i = +App.picked(f, 'up-file'), x = files[i];
          var m = { img: x[0], kind: x[2], dur: x[2] === '영상' ? '00:48' : undefined, robot: $('#up-robot', f).value, seg: $('#up-seg', f).value, pos: $('#up-pos', f).value.trim() || '—', t: '12-06 ' + App.now().slice(0, 5), st: '분석 대기', dets: [], added: true, file: x[1] };
          S.extraMedia.unshift(m); D.media.unshift(m); App.commit();
          $('#media-q').value = ''; renderVideo(); App.toast(x[1] + ' 등록 — 영상·분석 목록 맨 앞에 추가했습니다');
        } });
    });
    $('#project-modal').addEventListener('show.bs.modal', function () { $('#pj-title').value = ''; $('#pj-title').classList.remove('is-invalid'); });
    $('#project-modal').addEventListener('shown.bs.modal', function () { $('#pj-title').focus(); });
    $('#project-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = App.invalid($('#pj-title'), '프로젝트 이름을 입력하세요'); bad = App.invalid($('#pj-date'), '탐사 시작일을 고르세요') || bad;
      if (bad) { $('#project-form .is-invalid').focus(); return; }
      var d = $('#pj-date').value, end = new Date(new Date(d).getTime() + 4 * 864e5), mmdd = d.slice(5), e2 = ('0' + (end.getMonth() + 1)).slice(-2) + '-' + ('0' + end.getDate()).slice(-2);
      var t = { col: 'plan', client: $('#pj-client').value, title: $('#pj-title').value.trim(), date: md(d), robot: $('#pj-robot').value, who: ['avatar-01'], note: '새로 등록 · ' + $('#pj-site').value.trim(),
        no: 'PJ-' + (319 + S.extraTasks.length).toString().padStart(4, '0'), site: $('#pj-site').value.trim().replace(/^(한빛시|가람구청) /, ''), period: mmdd + ' ~ ' + e2 };
      S.extraTasks.push(t); D.tasks.push(t); App.commit();
      App.modal('project-modal').hide(); schedTab = '전체'; renderSchedule(); renderDashboard(); updateAll();
      App.toast('"' + t.title + '" 등록 — 예정 열에 추가했습니다(' + t.no + ')');
    });
    function permitState() { var on = !!S.permit, b = $('#permit-issue'); b.disabled = on; b.lastChild.textContent = on ? '발급 완료' : '발급'; $('#permit-note').textContent = on ? S.permit.no + ' · ' + S.permit.t + ' 발급 — 안전 기록에 반영됨' : '발급하면 안전 기록의 작업허가서 상태가 바뀌고 알림이 남습니다.'; }
    $('#permit-modal').addEventListener('show.bs.modal', permitState);
    $('#permit-issue').addEventListener('click', function () {
      if (S.permit) return;
      S.permit = { no: 'PTW-2026-0412', t: '12-06 ' + App.now().slice(0, 5) };
      App.notify('ok', '작업허가서 발급', S.permit.no + ' · 중앙로 M5~M6 · 감시인 박지훈'); App.commit();
      permitState(); $('#permit-modal .modal-footer .btn-1').focus(); renderSafety(); updateSafety(); App.toast('작업허가서 ' + S.permit.no + '를 발급했습니다');
    });
  }

  /* ════════ 시작 ════════ */
  function updateAll() { updateDashboard(); updateControl(); renderExceed(); drawGasCharts(); updateSafety(); drawReportBody(); }
  function boot() {
    renderDashboard(); renderControl(); renderGas(); renderPipes(); renderVideo(); renderSchedule(); renderSafety(); renderReports();
    thresholdForm(); updateAll();
    App.on(updateAll);
    App.initHeader();
    $('[data-action=open-threshold]').addEventListener('click', function () { thresholdForm(); App.modal('threshold-modal').show(); });
    $('#threshold-modal').addEventListener('shown.bs.modal', function () { var f = $('#threshold-h2s'); if (f) f.focus(); });
    $('#threshold-form').addEventListener('submit', saveThreshold);
    $$('[data-action=gas-csv]').forEach(function (b) { b.addEventListener('click', function () {
      var lines = ['시각,로봇,구간,위치,O2(%),CO(ppm),H2S(ppm),CO2(%),LEL(%)'];
      for (var i = 0; i < 30; i++) ['top', 'mid', 'bot'].forEach(function (p) { lines.push('2026-12-06 09:' + (12 + i) + ',SR-02,B-3,' + App.POS[p] + ',' + KEYS.map(function (g) { return App.fmt(g, hist[g][p][i]); }).join(',')); });
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv' })); a.download = 'gas-history-SR-02-B-3.csv'; document.body.appendChild(a); a.click(); a.remove();
      App.toast('측정 이력 CSV를 내려받았습니다(샘플 90행)');
    }); });
    $('[data-action=print]').addEventListener('click', function () { window.print(); });
    $('#media-q').addEventListener('input', renderVideo);
    $('#estop-btn').addEventListener('click', function () {
      if (S.estop) return App.confirm({ title: '비상정지를 해제합니까?', body: '로봇은 정지 상태로 남고, 명령을 다시 보낼 수 있게 됩니다.', ok: '해제', onOk: function () { S.estop = false; S.cmdLog.unshift({ t: App.now(), robot: '전체', cmd: '비상정지 해제', res: 'ACK 200', st: '완료' }); App.commit(); App.toast('비상정지를 해제했습니다'); } });
      App.confirm({ title: '모든 로봇을 즉시 정지합니까?', body: '온라인 로봇 3대(SR-01~SR-03)에 비상정지 명령을 보냅니다. 취소하면 아무것도 바뀌지 않습니다.', ok: '비상정지', danger: true, onOk: function () {
        S.estop = true; D.robots.forEach(function (r) { if (r.online) S.robotState[r.id] = '정지'; });
        S.cmdLog.unshift({ t: App.now(), robot: '전체', cmd: '비상정지', res: 'ACK 200 ×3', st: '완료' });
        App.notify('bad', '비상정지 발령', '김현우 · 온라인 로봇 3대 정지'); App.commit(); App.toast('비상정지 명령을 보냈습니다 — 로봇 3대 정지');
      } });
    });
    document.addEventListener('click', function (e) { var a = e.target.closest('[data-pick-robot]'); if (a) { ctlRobot = a.getAttribute('data-pick-robot'); updateControl(); } });
    if (App.reduced) { $$('.auto-label').forEach(function (e) { e.textContent = '자동 갱신 꺼짐(동작 줄이기)'; }); $('#safety-refresh').textContent = '자동 갱신 꺼짐'; }
    else setInterval(tick, 3000);
    bindR3();
    App.router(['dashboard', 'control', 'gas', 'pipes', 'video', 'schedule', 'safety', 'reports', 'me'], 'dashboard', function (k) {
      if (k === 'me') App.renderProfile($('#v-me'), 'operator');
      if (k === 'reports') { var want = /tab=rep/.test(location.hash) ? 'rep' : 'est'; if (want !== repTab) { repTab = want; renderReports(); } }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
