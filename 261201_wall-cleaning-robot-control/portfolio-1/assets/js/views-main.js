/* 운영 화면: 관제 대시보드 · 로봇 관제 · 작업구역 · 안전·알림 · 보고서 · 로그인 · 없는 화면 */
(function (root) {
  'use strict';
  var V = root.VIEWS = root.VIEWS || {};
  var icon = ui.icon, esc = ui.esc;

  function trend(v, up, label) {
    var cls = up === null ? 'text-secondary' : up ? 'text-green' : 'text-red';
    var ic = up === null ? 'minus' : up ? 'arrow-up' : 'arrow-down';
    return '<span class="' + cls + ' d-inline-flex align-items-center lh-1"><span class="visually-hidden">' + (label || '') + '</span>' + v + icon(ic, 'ms-1 icon-2') + '</span>';
  }
  var RANGES = [['7', '최근 7일'], ['30', '최근 30일'], ['90', '최근 3개월']];
  function rangeDropdown(id) {
    var cur = api.getKpiRange(id), curLabel = RANGES.filter(function (r) { return r[0] === cur; })[0][1];
    return '<div class="dropdown"><button type="button" class="dropdown-toggle text-secondary border-0 bg-transparent p-0 btn-text-44" data-dd aria-haspopup="true" aria-expanded="false" id="' + id + '" data-testid="range-' + id + '">' + curLabel + '</button>' +
      '<div class="dropdown-menu dropdown-menu-end">' + RANGES.map(function (r) { var on = r[0] === cur; return '<button type="button" class="dropdown-item' + (on ? ' active' : '') + '"' + (on ? ' aria-current="true"' : '') + ' data-range="' + id + ':' + r[0] + '">' + r[1] + '</button>'; }).join('') + '</div></div>';
  }
  function kpiData(id) { return api.KPI_RANGE[api.getKpiRange(id)]; }
  function gauge(pct, label) {
    var r = 64, c = Math.PI * r, off = c * (1 - pct / 100);
    return '<div class="gauge" role="img" aria-label="' + esc(label) + ' ' + pct + '%"><svg viewBox="0 0 160 92" width="160" height="92" aria-hidden="true">' +
      '<path d="M16 84 A64 64 0 0 1 144 84" fill="none" stroke="var(--tblr-gray-200,#e5e5e5)" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M16 84 A64 64 0 0 1 144 84" fill="none" stroke="#066fd1" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg>' +
      '<div class="gauge-text"><div class="subheader">' + esc(label) + '</div><div class="gauge-num">' + pct + '%</div></div></div>';
  }

  /* ================= 관제 대시보드 ================= */
  V.dashboard = function () {
    var robots = api.getRobots();
    var online = robots.filter(function (r) { return r.status !== 'offline'; }).length;
    var alerts = api.getAlerts();
    var redUnread = alerts.filter(function (a) { return a.unread && a.color === 'red'; }).length;
    var zs = api.zoneSummary();
    var groups = [
      { key: ['cleaning'], label: '청소 중', icon: 'droplet', color: 'primary' },
      { key: ['moving', 'idle'], label: '운행·대기', icon: 'route', color: 'azure' },
      { key: ['paused', 'stopped'], label: '일시정지·정지', icon: 'player-pause', color: 'yellow' },
      { key: ['error', 'offline'], label: '오류·오프라인', icon: 'alert-triangle', color: 'red' }
    ];
    var projects = api.getProjects().filter(function (p) { return p.col === 'doing'; });
    var w = api.getWeather();

    var statusCards = groups.map(function (g) {
      var list = robots.filter(function (r) { return g.key.indexOf(r.status) >= 0; });
      var names = list.map(function (r) { return r.id; }).join(' · ') || '해당 로봇 없음';
      var inner = '<div class="card-body"><div class="row align-items-center"><div class="col-auto"><span class="bg-' + g.color + ' text-white avatar">' + icon(g.icon === 'route' ? 'arrow-right' : g.icon) + '</span></div>' +
        '<div class="col"><div class="font-weight-medium" data-testid="status-count">' + g.label + ' ' + list.length + '대</div><div class="text-secondary">' + esc(names) + '</div></div></div></div>';
      return '<div class="col-sm-6 col-lg-3">' + (list.length ? '<a class="card card-sm card-link card-link-pop" href="#/robots/' + list[0].id + '" aria-label="' + g.label + ' ' + list.length + '대, ' + esc(names) + ' 로봇 관제 열기">' + inner + '</a>' : '<div class="card card-sm">' + inner + '</div>') + '</div>';
    }).join('');

    var robotRows = robots.map(function (r) {
      var s = api.STATUS[r.status];
      return '<tr data-testid="robot-row" data-robot="' + r.id + '" data-go="#/robots/' + r.id + '" class="row-link">' +
        '<td><a href="#/robots/' + r.id + '" class="link-44 fw-medium">' + r.id + '</a><div class="text-secondary small">' + r.model + '</div></td>' +
        '<td class="text-secondary">' + esc(r.site) + '</td>' +
        '<td>' + ui.statusText(r.status) + (r.controller ? '<div class="small text-secondary">' + esc(r.controller) + ' 제어 중</div>' : '') + '</td>' +
        '<td class="text-nowrap">' + (r.battery == null ? '<span class="text-secondary">—</span>' : r.battery + '%') + '</td>' +
        '<td style="width:22%"><div class="d-flex align-items-center gap-2"><span class="tabular" data-progress-of="' + r.id + '">' + r.progress + '%</span><div class="progress progress-sm flex-fill"><div class="progress-bar" data-progress-bar-of="' + r.id + '" style="width:' + r.progress + '%" role="progressbar" aria-valuenow="' + r.progress + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + r.id + ' 진행률"></div></div></div></td></tr>';
    }).join('');

    var events = alerts.slice(0, 6).map(function (a) {
      return '<div><div class="row"><div class="col-auto"><span class="avatar avatar-sm bg-' + (a.color === 'secondary' ? 'secondary' : a.color) + '-lt">' + icon(a.icon) + '</span></div>' +
        '<div class="col"><div class="text-truncate"><strong>' + esc(a.title) + '</strong> — ' + esc(a.body) + '</div><div class="text-secondary">' + esc(a.time) + '</div></div>' +
        (a.unread ? '<div class="col-auto align-self-center"><span class="badge bg-primary" aria-label="읽지 않음"></span></div>' : '') + '</div></div>';
    }).join('');

    // 로봇별 시간대 작업 면적(쌓은 막대)
    var hours = ['08', '09', '10', '11', '12', '13', '14'];
    var series = [{ id: 'SR-01', c: '#1877bd', v: [10, 14, 16, 12, 6, 12, 8] }, { id: 'SR-03', c: '#066fd1', v: [18, 22, 24, 20, 10, 22, 18] }, { id: 'SR-05', c: '#008424', v: [12, 16, 14, 0, 0, 0, 0] }];
    var chartH = 220, maxV = 60, bw = 40, top = 10;
    var bars = hours.map(function (h, i) {
      var y = chartH, out = '';
      series.forEach(function (s) { var hh = s.v[i] / maxV * chartH; y -= hh; if (hh > 0) out += '<rect x="' + (40 + i * 70) + '" y="' + (y + top).toFixed(1) + '" width="' + bw + '" height="' + hh.toFixed(1) + '" fill="' + s.c + '"/>'; });
      return out + '<text x="' + (40 + i * 70 + bw / 2) + '" y="' + (chartH + top + 18) + '" text-anchor="middle" class="chart-label">' + h + '시</text>';
    }).join('');
    var grid = [0, 20, 40, 60].map(function (v) { var y = top + chartH - v / maxV * chartH; return '<line x1="32" x2="520" y1="' + y + '" y2="' + y + '" class="chart-grid"/><text x="26" y="' + (y + 4) + '" text-anchor="end" class="chart-label">' + v + '</text>'; }).join('');
    var traffic = '<svg viewBox="0 0 530 255" width="100%" height="255" role="img" aria-label="로봇별 시간대 작업 면적(㎡). SR-03이 가장 많음">' + grid + bars + '</svg>';

    var mapSvg = '<svg viewBox="0 0 520 260" width="100%" height="260" role="img" aria-label="현장 위치: 서울 중구 한빛타워, 성남 분당 세움센터, 인천 송도 누리파크 오피스">' +
      '<path d="M40 70 L130 40 L230 30 L330 40 L430 60 L490 110 L470 170 L410 220 L300 240 L190 235 L100 210 L50 160 Z" fill="#e8f1fa" stroke="#b7d1ec"/>' +
      '<path d="M210 95 L300 85 L345 120 L320 160 L240 165 L200 130 Z" fill="#d2e4f6" stroke="#a5c6e8"/>' +
      '<path d="M60 120 Q120 125 170 150 Q220 175 300 170 Q380 165 470 150" fill="none" stroke="#9cc0e6" stroke-width="3" opacity=".7"/>' +
      '<text x="268" y="112" class="map-label">서울</text><text x="92" y="190" class="map-label">인천</text><text x="320" y="214" class="map-label">성남</text>' +
      '<g><circle cx="270" cy="128" r="9" fill="#d33637"/><circle cx="270" cy="128" r="3.5" fill="#fff"/><text x="284" y="133" class="map-pin">한빛타워 · 작업 중지 권고</text></g>' +
      '<g><circle cx="300" cy="196" r="9" fill="#a96100"/><circle cx="300" cy="196" r="3.5" fill="#fff"/><text x="314" y="200" class="map-pin">세움센터 · 오류 1</text></g>' +
      '<g><circle cx="110" cy="166" r="9" fill="#737373"/><circle cx="110" cy="166" r="3.5" fill="#fff"/><text x="124" y="160" class="map-pin">누리파크 · 통신 끊김</text></g></svg>';

    var zoneCounts = (function () { var z = api.getZones(), o = { done: 0, active: 0, planned: 0, manual: 0 }; z.forEach(function (c) { if (c.manual && c.state !== 'done') o.manual++; else o[c.state]++; }); return o; })();
    var zt = api.getZones().length;
    var seg = function (n, cls, lbl) { return '<div class="progress-bar ' + cls + '" style="width:' + (n / zt * 100).toFixed(1) + '%" role="progressbar" aria-label="' + lbl + ' ' + n + '칸"></div>'; };

    var body =
      '<div class="row row-deck row-cards">' +
      // 1행
      '<div class="col-sm-12 col-lg-6"><div class="card card-gradient"><div class="card-body"><div class="row gy-3">' +
      '<div class="col-12 col-sm-6 d-flex flex-column"><h2 class="h2">안녕하세요, ' + esc(api.getSession().user) + ' 님</h2><p class="text-secondary">진행 중 현장 ' + projects.length + '곳, 확인할 경고 ' + redUnread + '건이 있습니다.</p>' +
      '<div class="row g-5 mt-auto"><div class="col-auto"><div class="subheader">오늘 완료 면적</div><div class="d-flex align-items-baseline"><div class="h3 me-2">' + ui.num(zs.done) + '㎡</div><div class="me-auto">' + trend('8%', true, '증가 ') + '</div></div><div class="progress progress-sm"><div class="progress-bar bg-success" style="width:75%" role="progressbar" aria-label="목표 대비 75%"></div></div></div>' +
      '<div class="col-auto"><div class="subheader">평균 진행률</div><div class="d-flex align-items-baseline"><div class="h3 me-2">64%</div><div class="me-auto">' + trend('-3%', false, '감소 ') + '</div></div><div class="progress progress-sm"><div class="progress-bar bg-danger" style="width:64%" role="progressbar" aria-label="64%"></div></div></div></div></div>' +
      '<div class="col-12 col-sm-6 d-flex justify-content-center align-items-center"><img class="hero-img" src="' + ui.img('dash-hero') + '" alt="유리 외벽에 매달려 청소 중인 WN-200 로봇" width="240" height="180"></div>' +
      '</div></div></div></div>' +
      '<div class="col-sm-6 col-lg-3"><div class="card"><div class="card-body"><div class="subheader">가동 로봇</div><div class="d-flex align-items-baseline"><div class="h1 mb-0 me-2">' + online + '/' + robots.length + '</div><div class="me-auto">' + trend('+1', true, '어제보다 ') + '</div></div>' +
      '<div class="text-secondary mt-2">어제보다 1대 늘었습니다 (오프라인 1대)</div></div><div class="chart-wrap text-primary">' + ui.sparkline([4.2, 3.8, 3.7, 3.8, 3.1, 2.7, 3.3, 3.4, 3.4, 4.0, 4.2, 3.6, 3.4, 3.5, 2.9, 2.8, 3.6, 3.7, 3.6, 4.1, 4.0, 3.2, 3.1, 3.3, 2.9, 3.1, 3.9, 4.0, 3.7, 4.0, 3.7, 2.9, 3.0, 3.4, 3.2, 3.5], { w: 276, h: 72, min: 1.8, second: [3.3, 3.3, 3.2, 2.5, 2.6, 3.3, 3.2, 3.4, 3.9, 3.7, 3.0, 3.0, 3.0, 2.5, 2.9, 3.6, 3.5, 3.5, 3.8, 3.3, 2.6, 2.9, 2.9, 2.7, 3.3, 3.9, 3.5, 3.4, 3.5, 2.9, 2.4, 2.9, 3.2, 3.0, 3.6, 4.0], label: '최근 7일 가동 로봇 수(실선 이번 주, 점선 지난주)' }) + '</div></div></div>' +
      '<div class="col-sm-6 col-lg-3"><div class="card"><div class="card-body"><div class="subheader">전체 진행률</div><div class="d-flex align-items-baseline mb-2"><div class="h1 mb-0 me-2">3개 현장</div><div class="me-auto">' + trend('5%', true, '증가 ') + '</div></div>' +
      '<div class="d-flex justify-content-center mt-3">' + gauge(64, '전체 진행률') + '</div></div></div></div>' +
      // 2행 KPI
      (function () { var k = kpiData('kpi-area'); return '<div class="col-sm-6 col-lg-3"><div class="card" data-testid="kpi-card"><div class="card-body"><div class="d-flex align-items-center"><div class="subheader">청소 면적</div><div class="ms-auto lh-1">' + rangeDropdown('kpi-area') + '</div></div>' +
      '<div class="h1 mb-3" data-testid="kpi-area-value">' + ui.num(k.area) + '㎡</div><div class="d-flex mb-2"><div>목표 대비</div><div class="ms-auto">' + trend(k.areaTrend[0], k.areaTrend[1], k.areaTrend[1] ? '증가 ' : '감소 ') + '</div></div><div class="progress progress-sm"><div class="progress-bar bg-primary" style="width:' + k.areaPct + '%" role="progressbar" aria-label="목표 대비 ' + k.areaPct + '%"></div></div></div></div></div>'; })() +
      (function () { var k = kpiData('kpi-time'); return '<div class="col-sm-6 col-lg-3"><div class="card" data-testid="kpi-card"><div class="card-body"><div class="d-flex align-items-center"><div class="subheader">작업 시간</div><div class="ms-auto lh-1">' + rangeDropdown('kpi-time') + '</div></div>' +
      '<div class="d-flex align-items-baseline"><div class="h1 mb-0 me-2" data-testid="kpi-time-value">' + ui.num(k.hours, k.hours % 1 ? 1 : 0) + '시간</div><div class="me-auto">' + trend(k.hoursTrend[0], k.hoursTrend[1], '증가 ') + '</div></div></div><div class="chart-wrap text-primary">' + ui.sparkline(k.hoursSeries, { w: 276, h: 56, fill: true, min: 0, label: k.label + ' 작업 시간 추이' }) + '</div></div></div>'; })() +
      (function () { var k = kpiData('kpi-alert'); return '<div class="col-sm-6 col-lg-3"><div class="card" data-testid="kpi-card"><div class="card-body"><div class="d-flex align-items-center"><div class="subheader">경고 건수</div><div class="ms-auto lh-1">' + rangeDropdown('kpi-alert') + '</div></div>' +
      '<div class="d-flex align-items-baseline"><div class="h1 mb-3 me-2" data-testid="kpi-alert-value">' + ui.num(k.alerts) + '건</div><div class="me-auto">' + trend(k.alertsTrend[0], k.alertsTrend[1], k.alertsTrend[1] ? '감소 ' : '증가 ') + '</div></div><div class="text-primary">' + ui.sparkline(k.alertSeries, { w: 236, h: 40, min: 0, label: k.label + ' 경고 건수 추이' }) + '</div></div></div></div>'; })() +
      (function () { var k = kpiData('kpi-comm'); return '<div class="col-sm-6 col-lg-3"><div class="card" data-testid="kpi-card"><div class="card-body"><div class="d-flex align-items-center"><div class="subheader">통신 가용률</div><div class="ms-auto lh-1">' + rangeDropdown('kpi-comm') + '</div></div>' +
      '<div class="d-flex align-items-baseline"><div class="h1 mb-3 me-2" data-testid="kpi-comm-value">' + k.comm + '%</div><div class="me-auto">' + trend(k.commTrend[0], k.commTrend[1], k.commTrend[1] ? '증가 ' : '감소 ') + '</div></div><div class="text-primary">' + ui.bars(k.commSeries, { w: 236, h: 40, min: 94, label: k.label + ' 통신 가용률(94~100%)' }) + '</div></div></div></div>'; })() +
      // 3행 상태 4칸
      '<div class="col-12"><div class="row row-cards">' + statusCards + '</div></div>' +
      // 4행
      '<div class="col-lg-6"><div class="card"><div class="card-body"><div class="d-flex align-items-center mb-2"><h3 class="card-title mb-0">로봇별 시간대 작업 면적</h3><div class="ms-auto legend-list">' +
      series.map(function (s) { return '<span class="legend-item"><span class="legend-sq" style="background:' + s.c + '"></span>' + s.id + '</span>'; }).join('') + '</div></div>' + traffic + '</div></div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-body"><h3 class="card-title">현장 위치</h3>' + mapSvg + '</div></div></div>' +
      // 5행
      '<div class="col-lg-6"><div class="row row-cards">' +
      '<div class="col-12"><div class="card"><div class="card-body"><p class="mb-3">한빛타워 동측 구역 <strong>' + zoneCounts.done + '칸 완료</strong> / 전체 ' + zt + '칸</p><div class="progress progress-separated mb-3">' +
      seg(zoneCounts.done, 'bg-success', '완료') + seg(zoneCounts.active, 'bg-primary', '진행 중') + seg(zoneCounts.manual, 'bg-orange', '수동작업') + '</div>' +
      '<div class="row"><div class="col-auto d-flex align-items-center pe-2"><span class="legend me-2 bg-success"></span><span>완료</span><span class="d-none d-md-inline ms-2 text-secondary">' + zoneCounts.done + '칸</span></div>' +
      '<div class="col-auto d-flex align-items-center px-2"><span class="legend me-2 bg-primary"></span><span>진행 중</span><span class="d-none d-md-inline ms-2 text-secondary">' + zoneCounts.active + '칸</span></div>' +
      '<div class="col-auto d-flex align-items-center px-2"><span class="legend me-2 bg-orange"></span><span>수동작업</span><span class="d-none d-md-inline ms-2 text-secondary">' + zoneCounts.manual + '칸</span></div>' +
      '<div class="col-auto d-flex align-items-center ps-2"><span class="legend me-2"></span><span>예정</span><span class="d-none d-md-inline ms-2 text-secondary">' + zoneCounts.planned + '칸</span></div></div></div></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">최근 경고·이벤트</h3><div class="card-actions"><a href="#/safety" class="link-44">전체 보기</a></div></div><div class="card-body card-body-scrollable card-body-scrollable-shadow" style="max-height:22rem"><div class="divide-y">' + events + '</div></div></div></div>' +
      '</div></div>' +
      '<div class="col-lg-6"><div class="card" data-testid="robot-list"><div class="card-header border-0"><div class="card-title">로봇 목록</div><div class="card-actions"><span class="text-secondary">행을 누르면 로봇 관제로 이동</span></div></div>' +
      '<div class="position-relative"><div class="chart-wrap px-3 text-primary">' + ui.sparkline([3, 4, 4, 3, 4, 4, 3, 4, 4, 4, 3, 4], { w: 560, h: 64, fill: true, min: 0, label: '오늘 시간대별 가동 로봇 수' }) + '</div></div>' +
      '<div class="card-table table-responsive"><table class="table table-vcenter"><thead><tr><th>로봇</th><th>현장</th><th>상태</th><th>배터리</th><th>진행률</th></tr></thead><tbody>' + robotRows + '</tbody></table></div></div></div>' +
      // 6행 기상
      '<div class="col-12"><div class="card card-md"><div class="card-stamp card-stamp-lg"><div class="card-stamp-icon bg-red">' + icon('wind') + '</div></div><div class="card-body"><div class="row align-items-center"><div class="col-10">' +
      '<h3 class="h1">기상·작업 가능 판정 <span class="badge bg-red-lt align-middle ms-2">' + icon('alert-triangle', 'icon-sm') + '작업 중지 권고</span></h3>' +
      '<div class="markdown text-secondary">' + esc(w.place) + ' 한빛타워 기준 풍속 <strong class="text-body">' + w.wind + ' m/s</strong>(돌풍 ' + w.gust + ' m/s)가 임계값 ' + w.limit + ' m/s를 넘었습니다. 강수 ' + w.rain + 'mm · 기온 ' + w.temp + '℃ · 습도 ' + w.humidity + '% · ' + w.updated + ' 갱신. 진행 중인 SR-03 작업을 일시정지하고 풍속이 내려가면 재개하세요.</div>' +
      '<div class="mt-3"><a href="#/robots/SR-03" class="btn btn-primary">' + icon('player-pause') + 'SR-03 관제로 이동</a> <a href="#/safety" class="btn ms-2">안전·알림 보기</a></div></div></div></div></div></div>' +
      // 7행
      '<div class="col-12 col-lg-8"><div class="card"><div class="card-header"><h3 class="card-title">프로젝트 진행 현황</h3><div class="card-actions"><a href="#/projects" class="link-44">프로젝트 보기</a></div></div><div class="card-table table-responsive"><table class="table table-vcenter"><thead><tr><th>프로젝트</th><th>고객</th><th>기간</th><th>배차</th><th>진행</th></tr></thead><tbody>' +
      projects.map(function (p) { var b = api.getBuilding(p.building); return '<tr><td>' + esc(p.name) + '</td><td class="text-secondary">' + esc(b.customer) + '</td><td class="text-secondary text-nowrap">' + p.period + '</td><td class="text-secondary">' + p.robots.join(', ') + '</td><td class="w-25"><div class="d-flex align-items-center gap-2"><span>' + p.progress + '%</span><div class="progress progress-sm flex-fill"><div class="progress-bar" style="width:' + p.progress + '%" role="progressbar" aria-label="' + p.progress + '%"></div></div></div></td></tr>'; }).join('') +
      '</tbody></table></div></div></div>' +
      '<div class="col-md-6 col-lg-4"><div class="card"><div class="card-body"><h3 class="card-title">보고서 대기</h3><p class="text-secondary">발행 대기 보고서 <strong class="text-body">' + api.getPendingReports().length + '건</strong></p><ul class="list-unstyled space-y-2 mb-3">' +
      api.getPendingReports().map(function (r) { return '<li class="d-flex gap-2">' + icon('file-text', 'text-secondary') + '<div><div>' + esc(r.title) + '</div><div class="text-secondary small">' + esc(r.note) + '</div></div></li>'; }).join('') +
      '</ul><a href="#/reports/new" class="btn btn-primary w-100">' + icon('file-report') + '보고서 작성</a></div></div></div>' +
      // 8행
      '<div class="col-md-6 col-lg-4"><div class="card"><div class="card-header"><h3 class="card-title">장치 상태 요약</h3></div><div class="card-body"><div class="space-y-3">' +
      robots.map(function (r) { var b = r.battery == null ? 0 : r.battery; var t = r.motorTemp == null ? 0 : r.motorTemp; return '<div><div class="d-flex mb-1"><span class="fw-medium">' + r.id + '</span><span class="ms-auto text-secondary small">배터리 ' + (r.battery == null ? '—' : b + '%') + ' · 모터 ' + (r.motorTemp == null ? '—' : t + '℃') + '</span></div><div class="progress progress-sm mb-1"><div class="progress-bar ' + (b < 30 ? 'bg-red' : 'bg-green') + '" style="width:' + b + '%" role="progressbar" aria-label="' + r.id + ' 배터리"></div></div><div class="progress progress-xs"><div class="progress-bar ' + (t > 70 ? 'bg-red' : 'bg-azure') + '" style="width:' + Math.min(100, t) + '%" role="progressbar" aria-label="' + r.id + ' 모터 온도"></div></div></div>'; }).join('') +
      '</div></div></div></div>' +
      '<div class="col-md-12 col-lg-8"><div class="card"><div class="card-header"><h3 class="card-title">오늘 작업 순서</h3></div><div class="table-responsive"><table class="table card-table table-vcenter"><tbody>' +
      [['08:30', '작업 전 안전점검(한빛타워)', '박현우', true], ['09:00', 'SR-03 동측 A·B구간 청소', 'SR-03', true], ['11:00', 'SR-01 세움센터 남측 B구간', 'SR-01', true], ['13:30', 'SR-03 동측 C구간(17~18층)', 'SR-03', false], ['15:00', 'SR-05 옥상 거치 점검', '이준호', false], ['17:00', '작업 완료 보고서 발행', '김서연', false]].map(function (t, i) {
        return '<tr><td class="w-1"><label class="check44"><input type="checkbox" class="check44-input" ' + (t[3] ? 'checked' : '') + ' aria-label="' + esc(t[1]) + ' 완료"><span class="check44-box" aria-hidden="true"></span></label></td><td class="w-1 text-secondary tabular">' + t[0] + '</td><td class="w-100"><span class="' + (t[3] ? 'text-secondary text-decoration-line-through' : '') + '">' + esc(t[1]) + '</span></td><td class="text-nowrap text-secondary">' + esc(t[2]) + '</td></tr>';
      }).join('') + '</tbody></table></div></div></div>' +
      // 9행
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">최근 작업 이력</h3></div><div class="table-responsive"><table class="table card-table table-vcenter text-nowrap datatable"><thead><tr><th>작업 번호</th><th>건물</th><th>구역</th><th>로봇</th><th>완료 면적</th><th>시간</th><th>상태</th></tr></thead><tbody>' +
      api.getHistory().slice(0, 10).map(function (h) { return '<tr><td><span class="text-secondary">' + h.id + '</span></td><td>' + esc(h.building) + '</td><td>' + esc(h.zone) + '</td><td>' + h.robot + '</td><td>' + ui.num(h.area, 1) + '㎡</td><td>' + h.time + '</td><td>' + historyBadge(h.status) + '</td></tr>'; }).join('') +
      '</tbody></table></div><div class="card-footer d-flex align-items-center"><p class="m-0 text-secondary">전체 ' + api.getHistory().length + '건 중 1~10</p><a href="#/history" class="btn ms-auto">작업 이력 전체 보기' + icon('chevron-right') + '</a></div></div></div>' +
      '</div>';

    return {
      pretitle: '운영', title: '관제 대시보드',
      actions: '<div class="dropdown d-none d-sm-inline-block"><button type="button" class="btn dropdown-toggle" data-dd aria-haspopup="true" aria-expanded="false">' + icon('map-pin') + '현장 선택</button><div class="dropdown-menu dropdown-menu-end">' +
        '<a class="dropdown-item" href="#/zones">한빛타워 · 작업구역</a><a class="dropdown-item" href="#/robots/SR-01">세움센터 · SR-01 관제</a><a class="dropdown-item" href="#/robots/SR-02">누리파크 오피스 · SR-02 관제</a></div></div>' +
        '<button type="button" class="btn btn-primary" data-testid="page-primary-action" data-order>' + icon('plus') + '작업 지시</button>',
      body: body,
      mount: function (el) {
        el.addEventListener('click', function (e) {
          var rg = e.target.closest('[data-range]');
          if (rg) {
            var kv = rg.dataset.range.split(':'); api.setKpiRange(kv[0], kv[1]); APP.render();
            var tg = document.getElementById(kv[0]); if (tg) tg.focus();
            ui.toast(rg.textContent + ' 기준으로 바꿨습니다', 'info'); return;
          }
          if (!e.target.closest('[data-order]')) return;
          ui.modal({
            title: '작업 지시', status: 'primary',
            body: '<div class="row g-3"><div class="col-6"><label class="form-label" for="od-robot">로봇</label><select class="form-select" id="od-robot">' + api.getRobots().filter(function (r) { return r.status !== 'offline' && r.status !== 'error'; }).map(function (r) { return '<option value="' + r.id + '">' + r.id + ' · ' + esc(r.site) + '</option>'; }).join('') + '</select></div>' +
              '<div class="col-6"><label class="form-label" for="od-time">시작</label><select class="form-select" id="od-time"><option>풍속 기준 이하가 되면</option><option>오늘 16:00</option><option>내일 09:00</option></select></div>' +
              '<div class="col-12"><label class="form-label" for="od-zone">작업 구역</label><input class="form-control" id="od-zone" value="한빛타워 동측 17~18층 D~F구간"><div class="field-error" data-err="zone"></div></div></div>',
            footer: '<button type="button" class="btn me-auto" data-close>취소</button><button type="button" class="btn btn-primary" data-ok>' + icon('send') + '지시 보내기</button>',
            onMount: function (m) {
              m.querySelector('[data-ok]').addEventListener('click', function () {
                var z = m.querySelector('#od-zone'); if (!z.value.trim()) { z.classList.add('is-invalid'); m.querySelector('[data-err=zone]').textContent = '작업 구역을 입력해 주세요'; z.focus(); return; }
                var rid = m.querySelector('#od-robot').value; ui.closeModal();
                ui.toast(rid + '에 작업 지시를 등록했습니다(' + m.querySelector('#od-time').value + ')');
              });
            }
          });
        });
      }
    };
  };
  function historyBadge(s) {
    var c = s === '완료' ? 'green' : s === '진행 중' ? 'blue' : s === '오류 정지' ? 'red' : s === '중단' ? 'secondary' : 'yellow';
    return '<span class="badge bg-' + c + '-lt">' + esc(s) + '</span>';
  }
  V.historyBadge = historyBadge;

  /* ================= 로봇 관제 ================= */
  var respState = {}; // 로봇별 마지막 응답 표시
  function controlButtons(r, big) {
    var me = api.getSession().user, mine = r.controller === me, other = r.controller && !mine;
    var off = r.status === 'offline', err = r.status === 'error', paused = r.status === 'paused' || r.status === 'stopped';
    var b = big ? ' btn-lg' : '';
    if (off) return '<button type="button" class="btn' + b + '" data-reconnect>' + icon('refresh') + '재연결 시도</button>';
    if (err) return (r.clearReq ? '<button type="button" class="btn' + b + '" disabled aria-disabled="true" data-testid="clear-req-done">' + icon('clock') + '해제 요청 접수됨(' + esc(r.clearReq.t) + ')</button>'
        : '<button type="button" class="btn' + b + '" data-clear-req data-testid="clear-req">' + icon('settings') + '오류 해제 요청</button>') +
      '<button type="button" class="btn btn-primary' + b + '" disabled aria-disabled="true" data-testid="page-primary-action">' + icon('player-pause') + '일시정지</button>';
    if (other) return '<button type="button" class="btn' + b + '" disabled aria-disabled="true">' + icon('lock') + esc(r.controller) + ' 님이 제어 중</button><button type="button" class="btn btn-primary' + b + '" disabled aria-disabled="true" data-testid="page-primary-action">' + icon('player-pause') + '일시정지</button>';
    var dis = mine ? '' : ' disabled aria-disabled="true"';
    return (mine ? '<button type="button" class="btn btn-ctl' + b + '" data-testid="control-release">' + icon('lock') + '제어권 반납</button>' : '<button type="button" class="btn btn-ctl' + b + '" data-testid="control-take">' + icon('hand-stop') + '제어권 받기</button>') +
      (paused ? '<button type="button" class="btn btn-primary btn-cmd' + b + '" data-testid="cmd-resume" data-cmd="RESUME"' + dis + '>' + icon('player-play') + '재개</button>'
        : '<button type="button" class="btn btn-primary btn-cmd' + b + '" data-testid="cmd-pause" data-cmd="PAUSE"' + dis + '>' + icon('player-pause') + '일시정지</button>') +
      '<button type="button" class="btn' + b + '" data-testid="cmd-stop" data-cmd="STOP"' + (mine && r.status !== 'stopped' ? '' : ' disabled aria-disabled="true"') + '>' + icon('player-stop') + '종료</button>' +
      '<button type="button" class="btn btn-outline-danger' + b + '" data-testid="cmd-estop" data-cmd="ESTOP"' + dis + '>' + icon('alert-octagon') + '비상정지</button>';
  }
  /* 제어 버튼 처리(로봇 관제·원격 제어 공통). 처리했으면 true */
  function handleControl(e, el, id) {
    var r = api.getRobot(id);
    var t = e.target.closest('button'); if (!t || t.disabled) return false;
    if (t.matches('[data-testid=control-take]')) {
      respState[id] = { state: 'sending', text: '제어권 요청 중…' }; setResp(el, r, respState[id]);
      t.disabled = true;
      api.takeControl(id).then(function () { respState[id] = { state: 'idle', text: '제어권 받음 · 명령 가능' }; APP.render(); ui.toast(id + ' 제어권을 받았습니다'); });
      return true;
    }
    if (t.matches('[data-testid=control-release]')) {
      api.releaseControl(id); respState[id] = { state: 'idle', text: '' }; APP.render(); ui.toast(id + ' 제어권을 반납했습니다', 'info'); return true;
    }
    if (t.dataset.cmd) {
      var cmd = t.dataset.cmd;
      var run = function () {
        respState[id] = { state: 'sending', text: '명령 전송 중… (' + api.CMD_LABEL[cmd] + ')' }; setResp(el, r, respState[id]);
        el.querySelectorAll('[data-cmd]').forEach(function (b) { b.disabled = true; });
        api.sendCommand(id, cmd).then(function (res) {
          var map = { PAUSE: ['paused', '일시정지됨'], RESUME: ['resumed', '재개됨 · 청소 중'], STOP: ['stopped', '작업 종료됨'], ESTOP: ['estopped', '비상정지됨'] };
          respState[id] = { state: map[cmd][0], text: map[cmd][1] + ' · 응답 ' + res.latency + '초' };
          APP.render();
        }).catch(function (err2) { respState[id] = { state: 'idle', text: err2.message }; APP.render(); ui.toast(err2.message, 'error'); });
      };
      if (cmd === 'ESTOP') ui.confirm({ title: '비상정지', body: id + '의 모든 동작을 즉시 멈춥니다.<br>현장 확인 후 재개할 수 있습니다.', ok: '비상정지 실행', icon: 'alert-octagon' }).then(function (ok) { if (ok) run(); else ui.toast('비상정지를 취소했습니다', 'info'); });
      else if (cmd === 'STOP') ui.confirm({ title: '작업 종료', body: id + '의 현재 작업을 종료하고 거치 위치로 복귀합니다.', ok: '종료', status: 'warning', icon: 'player-stop' }).then(function (ok) { if (ok) run(); else ui.toast('종료를 취소했습니다', 'info'); });
      else run();
      return true;
    }
    if (t.hasAttribute('data-reconnect')) {
      t.disabled = true; var old = t.innerHTML; t.innerHTML = '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>연결 시도 중…';
      api.reconnect(id).catch(function (er) { t.disabled = false; t.innerHTML = old; ui.toast(er.message, 'error'); });
      return true;
    }
    if (t.hasAttribute('data-clear-req')) {
      ui.modal({
        title: id + ' 오류 해제 요청', status: 'warning',
        body: '<p class="text-secondary">현장 정비 담당에게 오류 확인과 해제를 요청합니다. 해제되기 전까지 명령은 보낼 수 없습니다.</p>' +
          '<div class="mb-3"><label class="form-label">오류 내용</label><div class="form-control-plaintext fw-medium">' + esc(r.error || '장치 오류') + ' · ' + esc(r.location) + '</div></div>' +
          '<div class="mb-3"><label class="form-label" for="cr-to">요청 대상</label><select class="form-select" id="cr-to"><option>이준호 · 현장 반장</option><option>정비팀 당직</option></select></div>' +
          '<div><label class="form-label" for="cr-note">요청 내용</label><textarea class="form-control" id="cr-note" rows="3">모터 냉각 후 온도 센서·구동부 점검, 이상 없으면 오류 해제 부탁드립니다.</textarea><div class="field-error" data-err="note"></div></div>',
        footer: '<button type="button" class="btn me-auto" data-close>취소</button><button type="button" class="btn btn-warning" data-ok data-testid="clear-req-send">' + icon('send') + '요청 보내기</button>',
        onMount: function (m) {
          m.querySelector('[data-ok]').addEventListener('click', function (ev) {
            var note = ui.require(m, '#cr-note', 'note', '요청 내용을 입력해 주세요'); if (!note) { m.querySelector('#cr-note').focus(); return; }
            ev.currentTarget.disabled = true;
            api.requestErrorClear(id, m.querySelector('#cr-to').value + ' · ' + note).then(function (rr) {
              ui.closeModal(); respState[id] = { state: 'idle', text: '오류 해제 요청 접수 ' + rr.clearReq.t + ' · 정비 확인 중' }; APP.render();
              ui.toast(id + ' 오류 해제 요청을 접수했습니다');
            });
          });
        }
      });
      return true;
    }
    return false;
  }

  V.robot = function (id) {
    var r = api.getRobot(id);
    if (!r) return null;
    var me = api.getSession().user;
    var s = api.STATUS[r.status];
    var mine = r.controller === me;
    var other = r.controller && !mine;
    var off = r.status === 'offline', err = r.status === 'error';
    var resp = respState[id] || { state: 'idle' };
    var paused = r.status === 'paused' || r.status === 'stopped';

    var robotOpts = api.getRobots().map(function (x) { return '<a class="dropdown-item' + (x.id === id ? ' active' : '') + '" href="#/robots/' + x.id + '"' + (x.id === id ? ' aria-current="page"' : '') + '>' + ui.statusMark(x.status) + '<span class="ms-2">' + x.id + ' · ' + esc(x.site) + '</span></a>'; }).join('');

    var buttons = controlButtons(r);
    var respHtml = responseHtml(r, resp, mine, other, off, err);

    var header = '<div class="page-header d-print-none"><div class="container-xl"><div class="row g-3 align-items-center">' +
      '<div class="col-auto"><span class="status-indicator status-' + (off ? 'secondary' : s.color === 'secondary' ? 'secondary' : s.color) + (r.status === 'cleaning' || r.status === 'moving' ? ' status-indicator-animated' : '') + '" aria-hidden="true"><span class="status-indicator-circle"></span><span class="status-indicator-circle"></span><span class="status-indicator-circle"></span></span></div>' +
      '<div class="col"><div class="page-pretitle" data-testid="page-pretitle">운영 › 로봇 관제</div><h1 class="page-title" data-testid="page-title" tabindex="-1">' + r.id + ' · ' + esc(r.site) + '</h1>' +
      '<div class="text-secondary"><ul class="list-inline list-inline-dots mb-0 d-flex flex-wrap align-items-center">' +
      '<li class="list-inline-item"><span class="text-' + (s.color === 'secondary' ? 'secondary' : s.color) + ' fw-medium" data-testid="robot-state-text">' + ui.statusMark(r.status) + ' ' + s.label + (r.estop ? '(비상정지)' : '') + '</span></li>' +
      '<li class="list-inline-item" data-live="seen">' + (off ? '마지막 수신 ' + r.lastSeen : '1초 전 수신') + '</li>' +
      '<li class="list-inline-item"><div class="dropdown d-inline-block"><button type="button" class="btn-link-plain btn-text-44" data-dd aria-haspopup="true" aria-expanded="false">다른 로봇 선택' + icon('chevron-down', 'icon-sm ms-1') + '</button><div class="dropdown-menu">' + robotOpts + '</div></div></li></ul></div></div>' +
      '<div class="col-12 col-xl-auto ms-auto d-print-none"><div class="d-flex flex-wrap align-items-center gap-2 justify-content-xl-end">' + respHtml + '<div class="btn-list flex-nowrap-xl">' + buttons + '</div></div></div>' +
      '</div></div></div>';

    var kpi = function (label, val, ic, live, extra) { return '<div class="col-sm-6 col-lg-3"><div class="card"><div class="card-body"><div class="row align-items-center"><div class="col"><h2 class="subheader mb-1">' + label + '</h2><div class="h3 m-0 tabular"' + (live ? ' data-live="' + live + '"' : '') + (live === 'progress' ? ' data-progress-of="' + r.id + '"' : '') + '>' + val + '</div></div><div class="col-auto"><span class="avatar avatar-lg">' + icon(ic) + '</span></div></div></div>' + (extra || '') + '</div></div>'; };
    var dash = '—';
    var cam = off ? '<div class="cam-frame cam-empty" data-testid="camera" role="img" aria-label="카메라 신호 없음"><div class="text-center">' + icon('video', 'icon-lg text-secondary mb-2') + '<div class="fw-medium">신호 없음</div><div class="text-secondary">마지막 수신 ' + r.lastSeen + '</div><button type="button" class="btn mt-3" data-reconnect>' + icon('refresh') + '재연결 시도</button></div></div>'
      : '<div class="cam-frame"><img data-testid="camera" data-cam-img src="' + ui.img(r.cam) + '" alt="' + r.id + ' 전방 카메라 영상: 바로 앞 유리 외벽" width="1280" height="720"><span class="cam-badge cam-live">' + (err ? '정지 화면' : '● LIVE') + '</span><span class="cam-badge cam-time tabular" data-live="clock">2026-12-07 14:40:00</span><span class="cam-badge cam-name" data-cam-name>전방 카메라</span></div>';
    var log = api.getCommandLog(id).slice(0, 5);
    var logHtml = log.length ? log.map(function (c) {
      var dot = c.cmd === 'ESTOP' ? 'red' : c.cmd === 'PAUSE' || c.cmd === 'STOP' || c.cmd === 'CLEAR_REQ' ? 'yellow' : 'green';
      return '<div class="list-group-item"><div class="row align-items-center"><div class="col-auto"><span class="status-dot status-' + dot + '"></span></div><div class="col text-truncate"><div class="fw-medium text-truncate">' + esc(c.label) + ' → ' + c.robot + '</div><div class="text-secondary text-truncate">' + c.t + ' · ' + esc(c.user) + ' · 응답 ' + c.latency + '초</div></div><div class="col-auto"><span class="badge bg-' + (c.result === '접수' ? 'yellow' : 'green') + '-lt">' + esc(c.result) + '</span></div></div></div>';
    }).join('') : '<div class="list-group-item text-secondary">오늘 이 로봇에 보낸 명령이 없습니다.</div>';

    var devices = [['구동 모터', err ? '오류' : '정상', err ? 'red' : 'green', err ? 'motor-err' : 'ok'], ['흡착 팬', '정상', 'green', 'ok'], ['급수 펌프', '주의 1회', 'yellow', 'warn'], ['통신', off ? '끊김' : '정상', off ? 'red' : 'green', off ? 'comm-off' : 'comm']];
    var tracking = function (kind, seed) {
      var out = '';
      for (var i = 0; i < 60; i++) {
        var c = 'green';
        if (kind === 'warn' && (i === 22 || i === 41)) c = 'yellow';
        if (kind === 'comm' && i === 33) c = 'yellow';
        if (kind === 'motor-err' && i >= 52) c = i >= 55 ? 'red' : 'yellow';
        if (kind === 'comm-off' && i >= 34) c = i === 34 ? 'yellow' : 'red';
        out += '<div class="tracking-block bg-' + c + '"></div>';
      }
      return '<div class="tracking" role="img" aria-label="최근 60분 상태">' + out + '</div>';
    };
    var hourly = [0, 0, 1, 0, 0, 1, 0, 2];

    var body = '<div class="row row-cards">' +
      kpi('배터리', off ? dash : r.battery + '%', 'battery-3', 'battery') +
      kpi('모터 온도', off ? dash : r.motorTemp + '℃', 'temperature', 'temp') +
      kpi('진행률', r.progress + '%', 'progress', 'progress', '<div class="progress progress-sm card-progress"><div class="progress-bar" data-progress-bar-of="' + r.id + '" style="width:' + r.progress + '%" role="progressbar" aria-valuenow="' + r.progress + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + r.id + ' 진행률"></div></div>') +
      kpi('현재 위치', off ? dash : esc(r.location), 'map-pin') +
      '<div class="col-lg-8"><div class="card h-100"><div class="card-header"><h3 class="card-title">카메라 영상</h3><div class="card-actions">' +
      (off ? '<span class="status status-secondary"><span class="status-dot"></span>신호 없음</span>' : '<div class="btn-group" role="tablist" aria-label="카메라 선택"><button type="button" class="btn btn-sm-44 active" role="tab" aria-selected="true" data-camtab="front">전방</button><button type="button" class="btn btn-sm-44" role="tab" aria-selected="false" data-camtab="down"' + (r.camDown ? '' : ' disabled aria-disabled="true" title="하방 카메라 미장착"') + '>하방</button></div>') +
      '</div></div><div class="card-body">' + cam + '</div></div></div>' +
      '<div class="col-lg-4"><div class="card h-100"><div class="card-header"><h2 class="card-title">명령과 응답 기록</h2></div><div class="list-group list-group-flush" data-testid="cmd-log">' + logHtml + '</div><div class="card-footer mt-auto"><a href="#/admin/logs" class="link-44">운영 로그 전체 보기</a></div></div></div>' +
      '<div class="col-lg-8"><div class="card h-100"><div class="card-header"><h3 class="card-title">장치 상태</h3><div class="card-actions">' + (err || off ? '<span class="status status-red"><span class="status-dot"></span>이상 있음</span>' : '<span class="status status-yellow"><span class="status-dot"></span>주의 기록 있음</span>') + '</div></div>' +
      '<div class="list-group list-group-flush">' + devices.map(function (d) { return '<div class="list-group-item"><div class="d-flex align-items-baseline mb-2"><div class="fw-medium">' + d[0] + '</div><div class="ms-auto text-secondary">' + d[1] + '</div></div>' + tracking(d[3]) + '</div>'; }).join('') + '</div>' +
      '<div class="card-footer"><div class="d-flex align-items-center text-secondary"><div>60분 전</div><div class="legend-list mx-auto"><span class="legend-item"><span class="legend-dot bg-green"></span>정상</span><span class="legend-item"><span class="legend-dot legend-sq-yellow bg-yellow"></span>주의</span><span class="legend-item"><span class="legend-dot legend-tri bg-red"></span>이상</span></div><div>지금</div></div></div></div></div>' +
      '<div class="col-lg-4"><div class="card h-100"><div class="card-body"><h2 class="card-title">오늘 경고 건수</h2><div class="text-red">' + ui.bars(hourly, { w: 300, h: 120, label: '시간대별 경고 건수(07~14시)' }) + '</div><div class="d-flex justify-content-between text-secondary small mt-1"><span>07시</span><span>14시</span></div><p class="text-secondary mt-3 mb-0">오늘 4건 · 풍속 경고 2 · 배터리 1 · 통신 1</p></div></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">30일 가동률</h3><div class="card-actions"><span class="text-secondary">평균 97.8%</span></div></div><div class="card-body"><div class="text-primary">' + ui.bars([99, 98, 100, 97, 99, 100, 96, 99, 98, 100, 99, 97, 98, 100, 99, 95, 99, 98, 100, 99, 97, 99, 100, 98, 99, 96, 99, 100, 98, 97], { w: 1100, h: 80, min: 90, label: '최근 30일 일별 가동률(90~100%)' }) + '</div><div class="d-flex justify-content-between text-secondary small mt-1"><span>11/8</span><span>12/7</span></div></div></div></div>' +
      '</div>';

    return {
      title: r.id + ' · ' + r.site, customHeader: header, body: body,
      mount: function (el) {
        el.addEventListener('click', function (e) {
          if (handleControl(e, el, id)) return;
          var t = e.target.closest('button'); if (!t || t.disabled) return;
          if (t.dataset.camtab) {
            el.querySelectorAll('[data-camtab]').forEach(function (b) { var on = b === t; b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
            var img = el.querySelector('[data-cam-img]'); var down = t.dataset.camtab === 'down';
            img.src = ui.img(down ? r.camDown : r.cam); img.alt = r.id + (down ? ' 하방 카메라 영상: 외벽 아래 방향' : ' 전방 카메라 영상: 바로 앞 유리 외벽');
            el.querySelector('[data-cam-name]').textContent = down ? '하방 카메라' : '전방 카메라';
          }
        });
        // 3초 주기 텔레메트리(모터 온도·배터리 값 변화)
        var tick = 0;
        var iv = setInterval(function () {
          tick++;
          var clock = el.querySelector('[data-live=clock]');
          if (clock) { var sec = 14 * 3600 + 40 * 60 + tick; clock.textContent = '2026-12-07 ' + [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60].map(function (n) { return String(n).padStart(2, '0'); }).join(':'); }
          if (tick % 3 === 0 && r.status === 'cleaning') {
            r.motorTemp = 40 + (tick / 3) % 3; var t2 = el.querySelector('[data-live=temp]'); if (t2) t2.textContent = r.motorTemp + '℃';
            if (tick % 30 === 0 && r.battery > 70) { r.battery--; var b2 = el.querySelector('[data-live=battery]'); if (b2) b2.textContent = r.battery + '%'; }
          }
        }, 1000);
        APP.onLeave(function () { clearInterval(iv); });
      }
    };
  };
  function responseHtml(r, resp, mine, other, off, err) {
    var st = resp.state, text = resp.text;
    if (!text) {
      if (off) text = '통신 끊김 — 명령 불가';
      else if (err) text = r.clearReq ? '오류 해제 요청 접수 ' + r.clearReq.t + ' · 정비 확인 중' : '오류 해제 전 명령 불가';
      else if (other) text = r.controller + ' 님 제어 중 — 명령 불가';
      else if (!mine) text = '제어권을 받아야 명령할 수 있습니다';
      else text = '명령 대기';
    }
    var dot = st === 'sending' ? 'secondary status-dot-animated' : st === 'paused' || st === 'stopped' ? 'yellow' : st === 'estopped' ? 'red' : st === 'resumed' ? 'green' : (mine ? 'green' : 'secondary');
    return '<div class="cmd-response" data-testid="robot-response" data-state="' + st + '" role="status" aria-live="polite"><span class="status-dot status-' + dot.split(' ')[0] + (dot.indexOf('animated') > 0 ? ' status-dot-animated' : '') + '"></span><span class="cmd-response-text">' + esc(text) + '</span></div>';
  }
  function setResp(el, r, resp) {
    var box = el.querySelector('[data-testid=robot-response]');
    if (!box) return;
    var tmp = document.createElement('div'); tmp.innerHTML = responseHtml(r, resp, true, false, false, false);
    box.replaceWith(tmp.firstChild);
  }


  /* ================= 실시간 관제(전체 로봇 동시 보기) ================= */
  var liveUI = { warnOnly: false };
  function robotWarnings(r) {
    var set = api.getSettings(), w = [];
    if (r.status === 'error') w.push(['red', 'alert-triangle', (r.error || '장치 오류') + (r.clearReq ? ' · 해제 요청 접수 ' + r.clearReq.t : '')]);
    if (r.status === 'offline') w.push(['secondary', 'wifi-off', '통신 끊김 · 마지막 수신 ' + r.lastSeen]);
    if (r.estop) w.push(['red', 'alert-octagon', '비상정지 상태']);
    var wind = api.getSiteWind(r.building);
    if (wind != null && wind > set.wind && r.status !== 'offline') w.push(['red', 'wind', '풍속 ' + wind + ' m/s · 작업 중지 권고']);
    if (r.battery != null && r.battery < set.battery) w.push(['yellow', 'battery-3', '배터리 ' + r.battery + '%']);
    return w;
  }
  V.live = function () {
    var robots = api.getRobots();
    var list = liveUI.warnOnly ? robots.filter(function (r) { return robotWarnings(r).length; }) : robots;
    var warnTotal = robots.filter(function (r) { return robotWarnings(r).length; }).length;
    var groups = [['cleaning', '청소 중'], ['moving', '운행'], ['idle', '대기'], ['paused', '일시정지·정지'], ['error', '오류'], ['offline', '오프라인']];
    var counts = groups.map(function (g) {
      var n = robots.filter(function (r) { return r.status === g[0] || (g[0] === 'paused' && r.status === 'stopped'); }).length;
      return '<div class="col-4 col-md-2"><div class="live-count"><div class="d-flex align-items-center gap-2 text-secondary small">' + ui.statusMark(g[0]) + '<span>' + g[1] + '</span></div><div class="h2 m-0 tabular" data-testid="live-count-' + g[0] + '">' + n + '대</div></div></div>';
    }).join('');
    var winds = api.getBuildings().filter(function (b) { return api.getSiteWind(b.id) != null; }).map(function (b) {
      var v = api.getSiteWind(b.id), over = v > api.getSettings().wind;
      return '<span class="badge ' + (over ? 'bg-red-lt' : 'bg-secondary-lt') + ' live-wind">' + icon(over ? 'alert-triangle' : 'wind', 'icon-sm') + esc(b.name) + ' ' + v + ' m/s' + (over ? ' · 중지 권고' : '') + '</span>';
    }).join('');
    var tiles = list.map(function (r) {
      var s = api.STATUS[r.status], off = r.status === 'offline', warns = robotWarnings(r);
      var cam = off || !r.cam ? '<div class="cam-frame cam-empty live-cam" role="img" aria-label="' + r.id + ' 카메라 신호 없음"><div class="text-center">' + icon('video', 'icon-lg text-secondary mb-1') + '<div class="fw-medium">신호 없음</div></div><span class="cam-badge cam-name">' + r.id + '</span></div>'
        : '<div class="cam-frame live-cam"><img src="' + ui.img(r.cam) + '" alt="' + r.id + ' 전방 카메라 썸네일" loading="lazy"><span class="cam-badge cam-live">' + (r.status === 'error' || r.status === 'stopped' || r.status === 'paused' ? '정지 화면' : '● LIVE') + '</span><span class="cam-badge cam-name">' + r.id + '</span></div>';
      return '<div class="col-md-6 col-xl-4"><div class="card live-tile' + (warns.length && warns[0][0] === 'red' ? ' live-tile-alert' : '') + '" data-testid="live-tile" data-robot="' + r.id + '" data-go="#/robots/' + r.id + '">' +
        (warns.length ? '<div class="card-status-top bg-' + warns[0][0] + '"></div>' : '') + cam +
        '<div class="card-body"><div class="d-flex align-items-start gap-2 mb-2"><div class="min-w-0"><h3 class="card-title mb-1"><a href="#/robots/' + r.id + '" class="link-44 text-reset">' + r.id + ' · ' + esc(r.site) + '</a></h3><div class="text-secondary small text-truncate">' + (off ? esc(r.location) : esc(r.location) + ' · 1초 전 수신') + '</div></div><div class="ms-auto">' + ui.statusBadge(r.status) + '</div></div>' +
        '<div class="d-flex align-items-center gap-2 mb-3"><span class="text-secondary small">진행률</span><span class="tabular fw-medium" data-progress-of="' + r.id + '">' + r.progress + '%</span><div class="progress progress-sm flex-fill"><div class="progress-bar" data-progress-bar-of="' + r.id + '" style="width:' + r.progress + '%" role="progressbar" aria-valuenow="' + r.progress + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + r.id + ' 진행률"></div></div></div>' +
        '<div class="row g-2 text-center live-metrics"><div class="col-4"><div class="text-secondary small">배터리</div><div class="fw-medium tabular">' + (r.battery == null ? '—' : r.battery + '%') + '</div></div><div class="col-4"><div class="text-secondary small">모터</div><div class="fw-medium tabular">' + (r.motorTemp == null ? '—' : r.motorTemp + '℃') + '</div></div><div class="col-4"><div class="text-secondary small">풍속</div><div class="fw-medium tabular">' + (api.getSiteWind(r.building) != null ? api.getSiteWind(r.building) + ' m/s' : '—') + '</div></div></div>' +
        '<div class="live-warn mt-3" data-testid="live-warn">' + (warns.length ? warns.map(function (w) { return '<div class="d-flex align-items-center gap-2 text-' + (w[0] === 'secondary' ? 'secondary' : w[0]) + '">' + icon(w[1], 'icon-sm') + '<span>' + esc(w[2]) + '</span></div>'; }).join('') : '<div class="d-flex align-items-center gap-2 text-green">' + icon('circle-check', 'icon-sm') + '<span>경고 없음</span></div>') + '</div></div>' +
        '<div class="d-flex"><a href="#/robots/' + r.id + '" class="card-btn">' + icon('robot', 'me-2 text-secondary') + '로봇 관제</a><a href="#/control/' + r.id + '" class="card-btn">' + icon('hand-finger', 'me-2 text-secondary') + '원격 제어</a></div></div></div>';
    }).join('');
    var body = '<div class="row row-cards">' +
      '<div class="col-12"><div class="card" data-testid="live-board"><div class="card-body"><div class="row g-3 align-items-center">' +
      '<div class="col-12 col-xl-7"><div class="row g-2">' + counts + '</div></div>' +
      '<div class="col-12 col-xl-5"><div class="text-secondary small mb-2">현장 풍속(임계 ' + api.getSettings().wind + ' m/s)</div><div class="d-flex flex-wrap gap-2">' + winds + '</div></div>' +
      '</div></div></div></div>' +
      (tiles || '<div class="col-12"><div class="empty"><p class="empty-title">경고가 있는 로봇이 없습니다</p><div class="empty-action"><button type="button" class="btn" data-warn-only>전체 로봇 보기</button></div></div></div>') +
      '</div>';
    return {
      pretitle: '운영 › 실시간 관제', title: '실시간 관제',
      subtitle: '로봇 ' + robots.length + '대 동시 보기 · 경고 ' + warnTotal + '대 · <span class="tabular" data-live="clock">14:40:00</span> 갱신',
      actions: '<button type="button" class="btn' + (liveUI.warnOnly ? ' btn-primary' : '') + '" data-warn-only aria-pressed="' + liveUI.warnOnly + '" data-testid="page-primary-action">' + icon(liveUI.warnOnly ? 'check' : 'filter') + '경고 있는 로봇만</button><a href="#/control/SR-03" class="btn">' + icon('hand-finger') + '원격 제어</a>',
      body: body,
      mount: function (el) {
        el.addEventListener('click', function (e) {
          if (e.target.closest('[data-warn-only]')) { liveUI.warnOnly = !liveUI.warnOnly; APP.render(); var f = document.querySelector('[data-testid=page-primary-action]'); if (f) f.focus(); }
        });
        var tick = 0;
        var iv = setInterval(function () {
          tick++; var c = el.querySelector('[data-live=clock]'); if (!c) return;
          var sec = 14 * 3600 + 40 * 60 + tick; c.textContent = [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60].map(function (n) { return String(n).padStart(2, '0'); }).join(':');
        }, 1000);
        APP.onLeave(function () { clearInterval(iv); });
      }
    };
  };

  /* ================= 원격 제어(로봇 선택 → 제어 패널) ================= */
  V.control = function (id) {
    var r = api.getRobot(id);
    if (!r) return null;
    var me = api.getSession().user, mine = r.controller === me, other = r.controller && !mine;
    var off = r.status === 'offline', err = r.status === 'error';
    var s = api.STATUS[r.status];
    var resp = respState[id] || { state: 'idle' };
    var picker = api.getRobots().map(function (x) {
      var on = x.id === id;
      return '<div class="col-4 col-md"><a href="#/control/' + x.id + '" class="card card-sm card-link ctl-pick' + (on ? ' ctl-pick-on' : '') + '" data-testid="control-pick" data-robot="' + x.id + '"' + (on ? ' aria-current="page"' : '') + '><div class="card-body"><div class="d-flex align-items-center gap-2"><span class="fw-bold">' + x.id + '</span>' + (on ? '<span class="ms-auto text-primary">' + icon('circle-check', 'icon-sm') + '<span class="visually-hidden">선택됨</span></span>' : '') + '</div>' +
        '<div class="small mt-1">' + ui.statusMark(x.status) + ' ' + api.STATUS[x.status].label + '</div><div class="text-secondary small text-truncate">' + (x.controller ? esc(x.controller) + ' 제어 중' : '제어권 없음') + '</div></div></a></div>';
    }).join('');
    var log = api.getCommandLog(id);
    var last = log[0];
    var avg = log.length ? (log.reduce(function (a, c) { return a + c.latency; }, 0) / log.length).toFixed(1) : '—';
    var logRows = log.slice(0, 8).map(function (c) {
      var col = c.cmd === 'ESTOP' ? 'red' : c.cmd === 'PAUSE' || c.cmd === 'STOP' || c.cmd === 'CLEAR_REQ' ? 'yellow' : 'green';
      return '<tr><td class="text-secondary tabular">' + c.t + '</td><td><span class="status-dot status-' + col + ' me-2"></span>' + esc(c.label) + '</td><td class="text-secondary">' + esc(c.user) + '</td><td class="tabular">' + c.latency + '초</td><td><span class="badge bg-' + (c.result === '완료' ? 'green' : 'yellow') + '-lt">' + esc(c.result) + '</span></td></tr>';
    }).join('') || '<tr><td colspan="5" class="text-secondary text-center py-4">오늘 이 로봇에 보낸 명령이 없습니다</td></tr>';
    var guide = off ? '통신이 끊겨 명령을 보낼 수 없습니다. 재연결을 시도하거나 현장을 확인하세요.' : err ? '오류 상태입니다. 오류 해제 요청을 보내고 정비 확인 뒤 제어합니다.' : other ? r.controller + ' 님이 제어 중입니다. 반납되면 제어권을 받을 수 있습니다.' : mine ? '제어권을 가지고 있습니다. 명령은 바로 로봇에 전송되고 응답 시간이 기록됩니다.' : '먼저 [제어권 받기]를 누르세요. 한 로봇은 한 사람만 제어합니다.';
    var cam = off || !r.cam ? '<div class="cam-frame cam-empty" role="img" aria-label="카메라 신호 없음"><div class="text-center">' + icon('video', 'icon-lg text-secondary mb-1') + '<div class="fw-medium">신호 없음</div></div></div>'
      : '<div class="cam-frame"><img src="' + ui.img(r.cam) + '" alt="' + r.id + ' 전방 카메라 영상"><span class="cam-badge cam-live">' + (err || r.status === 'paused' || r.status === 'stopped' ? '정지 화면' : '● LIVE') + '</span><span class="cam-badge cam-name">' + r.id + ' 전방</span></div>';
    var body = '<div class="row row-cards">' +
      '<div class="col-12"><div class="row g-2" role="group" aria-label="제어할 로봇 선택">' + picker + '</div></div>' +
      '<div class="col-lg-8"><div class="card ctl-panel h-100" data-testid="control-panel"><div class="card-header"><div><div class="subheader">제어 패널</div><h2 class="card-title h2 mb-0">' + r.id + ' · ' + esc(r.site) + '</h2></div><div class="card-actions"><span class="text-' + (s.color === 'secondary' ? 'secondary' : s.color) + ' fw-medium" data-testid="robot-state-text">' + ui.statusMark(r.status) + ' ' + s.label + (r.estop ? '(비상정지)' : '') + '</span></div></div>' +
      '<div class="card-body"><div class="mb-3">' + responseHtml(r, resp, mine, other, off, err) + '</div>' +
      '<div class="btn-list ctl-buttons mb-3">' + controlButtons(r, true) + '</div>' +
      '<p class="text-secondary mb-0">' + esc(guide) + '</p></div>' +
      '<div class="card-footer"><div class="row g-3 text-center"><div class="col-6 col-md-3"><div class="text-secondary small">제어권</div><div class="fw-medium" data-testid="control-owner">' + (r.controller ? esc(r.controller) : '없음') + '</div></div><div class="col-6 col-md-3"><div class="text-secondary small">마지막 명령</div><div class="fw-medium">' + (last ? esc(last.label) + ' ' + last.t.slice(0, 5) : '—') + '</div></div><div class="col-6 col-md-3"><div class="text-secondary small">평균 응답 시간</div><div class="fw-medium tabular">' + avg + (avg === '—' ? '' : '초') + '</div></div><div class="col-6 col-md-3"><div class="text-secondary small">진행률</div><div class="fw-medium tabular" data-progress-of="' + r.id + '">' + r.progress + '%</div></div></div></div></div></div>' +
      '<div class="col-lg-4"><div class="card h-100"><div class="card-header"><h3 class="card-title">현장 확인</h3><div class="card-actions"><a href="#/robots/' + r.id + '" class="link-44">로봇 관제</a></div></div><div class="card-body">' + cam +
      '<dl class="row mt-3 mb-0"><dt class="col-5 fw-normal text-secondary">현재 위치</dt><dd class="col-7">' + esc(r.location) + '</dd><dt class="col-5 fw-normal text-secondary">배터리</dt><dd class="col-7">' + (r.battery == null ? '—' : r.battery + '%') + '</dd><dt class="col-5 fw-normal text-secondary">현장 풍속</dt><dd class="col-7 mb-0">' + (api.getSiteWind(r.building) != null ? api.getSiteWind(r.building) + ' m/s' : '—') + '</dd></dl></div></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">' + r.id + ' 명령과 응답 기록</h3><div class="card-actions"><a href="#/admin/logs" class="link-44">운영 로그</a></div></div><div class="table-responsive"><table class="table card-table table-vcenter text-nowrap" data-testid="control-log"><thead><tr><th>시각</th><th>명령</th><th>요청자</th><th>응답</th><th>결과</th></tr></thead><tbody>' + logRows + '</tbody></table></div></div></div>' +
      '</div>';
    return {
      pretitle: '운영 › 원격 제어', title: '원격 제어',
      subtitle: '로봇을 고른 뒤 제어권을 받아 명령을 보냅니다. 결과는 상태와 명령 기록에 바로 반영됩니다.',
      actions: '<a href="#/live" class="btn">' + icon('video') + '실시간 관제</a>',
      body: body,
      mount: function (el) { el.addEventListener('click', function (e) { handleControl(e, el, id); }); }
    };
  };

  root.VIEWS = V;
})(window);
