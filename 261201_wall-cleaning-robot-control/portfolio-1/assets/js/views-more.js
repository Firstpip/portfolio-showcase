/* 작업 관리·관리 화면: 프로젝트 · 작업 일정 · 작업 이력 · 현장 사진 · 견적 · 사용자·권한 · 로봇·건물·고객 · 운영 로그 · 시스템 설정 */
(function (root) {
  'use strict';
  var V = root.VIEWS = root.VIEWS || {};
  var icon = ui.icon, esc = ui.esc;

  /* ================= 프로젝트(칸반) ================= */
  var projUI = { b: 'all' };
  V.projects = function () {
    var all = api.getProjects();
    var list = all.filter(function (p) { return projUI.b === 'all' || p.building === projUI.b; });
    var cols = [['todo', '예정'], ['doing', '진행 중'], ['done', '완료']];
    var tabs = [['all', '전체']].concat(api.getBuildings().map(function (b) { return [b.id, b.name]; }));
    function card(p) {
      var b = api.getBuilding(p.building);
      return '<div class="card' + (p.isNew ? ' border-primary' : '') + '">' + (p.col === 'doing' ? '<div class="card-status-top bg-green"></div>' : '') +
        '<div class="card-body"><h3 class="card-title">' + esc(p.name) + '</h3>' +
        (p.img ? '<img class="kanban-img mb-3" src="' + ui.img(p.img) + '" alt="' + esc(b.name) + ' 외벽 입면" loading="lazy">' : '<p class="text-secondary">' + esc(p.note) + '</p>') +
        '<div class="d-flex align-items-center flex-wrap gap-2"><div class="d-flex gap-1">' + p.robots.map(function (r) { return '<span class="badge bg-secondary-lt">' + r + '</span>'; }).join('') + '</div>' +
        '<span class="ms-auto text-yellow d-inline-flex align-items-center gap-1">' + icon('calendar', 'icon-sm') + p.period + '</span></div>' +
        (p.col !== 'todo' ? '<div class="d-flex align-items-center gap-2 mt-3"><span class="text-secondary small">' + esc(b.customer) + '</span><span class="ms-auto small">' + p.progress + '%</span><div class="progress progress-sm w-25"><div class="progress-bar ' + (p.progress === 100 ? 'bg-green' : '') + '" style="width:' + p.progress + '%" role="progressbar" aria-label="' + esc(p.name) + ' 진행률"></div></div></div>' : '<div class="text-secondary small mt-3">' + esc(b.customer) + ' · ' + esc(b.name) + '</div>') +
        '</div></div>';
    }
    var body = '<ul class="nav nav-tabs mb-4" role="tablist">' + tabs.map(function (t) { return '<li class="nav-item" role="presentation"><button type="button" class="nav-link' + (projUI.b === t[0] ? ' active' : '') + '" role="tab" aria-selected="' + (projUI.b === t[0]) + '" data-b="' + t[0] + '">' + esc(t[1]) + '</button></li>'; }).join('') + '</ul>' +
      '<div class="row">' + cols.map(function (c) {
        var items = list.filter(function (p) { return p.col === c[0]; });
        return '<div class="col-12 col-md-6 col-lg-4"><h2 class="mb-3">' + c[1] + ' ' + items.length + '</h2><div class="mb-4"><div class="row row-cards">' + (items.length ? items.map(function (p) { return '<div class="col-12">' + card(p) + '</div>'; }).join('') : '<div class="col-12"><div class="text-secondary">조건에 맞는 프로젝트가 없습니다</div></div>') + '</div></div></div>';
      }).join('') + '</div>';
    return {
      pretitle: '작업 관리', title: '프로젝트',
      actions: '<button type="button" class="btn btn-primary" data-testid="page-primary-action" data-new-project>' + icon('plus') + '프로젝트 등록</button>',
      body: body,
      mount: function (el) {
        el.addEventListener('click', function (e) {
          var t = e.target.closest('[data-b]'); if (t) { projUI.b = t.dataset.b; APP.render(); return; }
          if (e.target.closest('[data-new-project]')) {
            ui.modal({
              title: '프로젝트 등록', status: 'primary',
              body: '<div class="mb-3"><label class="form-label" for="pj-name">프로젝트 이름</label><input class="form-control" id="pj-name" placeholder="예: 세움센터 남측 2차 청소"><div class="field-error" data-err="name"></div></div>' +
                '<div class="row"><div class="col-6 mb-3"><label class="form-label" for="pj-b">건물</label><select class="form-select" id="pj-b">' + api.getBuildings().map(function (b) { return '<option value="' + b.id + '">' + esc(b.name) + '</option>'; }).join('') + '</select></div>' +
                '<div class="col-6 mb-3"><label class="form-label" for="pj-p">기간</label><input class="form-control" id="pj-p" value="12/21 ~ 12/24"></div></div>' +
                '<div><label class="form-label" for="pj-r">배차 로봇</label><select class="form-select" id="pj-r">' + api.getRobots().map(function (r) { return '<option>' + r.id + '</option>'; }).join('') + '</select></div>',
              footer: '<button type="button" class="btn me-auto" data-close>취소</button><button type="button" class="btn btn-primary" data-ok>' + icon('plus') + '등록</button>',
              onMount: function (m) {
                m.querySelector('[data-ok]').addEventListener('click', function () {
                  var n = m.querySelector('#pj-name'); if (!n.value.trim()) { n.classList.add('is-invalid'); m.querySelector('[data-err=name]').textContent = '프로젝트 이름을 입력해 주세요'; n.focus(); return; }
                  api.addProject({ name: n.value.trim(), building: m.querySelector('#pj-b').value, period: m.querySelector('#pj-p').value, robots: [m.querySelector('#pj-r').value] }).then(function () { ui.closeModal(); projUI.b = 'all'; APP.render(); ui.toast('프로젝트를 예정에 등록했습니다'); });
                });
              }
            });
          }
        });
      }
    };
  };

  /* ================= 작업 일정(달력) ================= */
  var calUI = { y: 2026, m: 11 };
  V.schedule = function () {
    var y = calUI.y, m = calUI.m;
    var first = new Date(y, m, 1), start = first.getDay(), days = new Date(y, m + 1, 0).getDate(), prevDays = new Date(y, m, 0).getDate();
    var evs = api.getSchedule(y, m);
    var cells = [];
    for (var i = 0; i < 42; i++) {
      var d = i - start + 1, other = d < 1 || d > days;
      var num = d < 1 ? prevDays + d : d > days ? d - days : d;
      var isToday = !other && y === 2026 && m === 11 && d === 7;
      var ev = other ? [] : evs.filter(function (e) { return e.d <= d && d < e.d + e.span; });
      var dow = new Date(y, m, d).getDay();
      cells.push('<td class="' + (other ? 'other' : '') + (isToday ? ' today' : '') + '"><div class="day-num">' + num + (isToday ? '<span class="visually-hidden"> 오늘</span>' : '') + '</div>' +
        ev.map(function (e) { var head = e.d === d || dow === 0; return head ? '<span class="cal-ev ' + e.kind + (e.span > 1 ? ' cal-ev-start' : '') + (e.isNew ? ' cal-ev-new' : '') + '" title="' + esc(e.label) + '"' + (e.isNew ? ' data-testid="schedule-new"' : '') + '><span class="ev-text">' + (e.isNew ? '새 · ' : '') + esc(e.label) + '</span><span class="d-sm-none" aria-hidden="true">●</span></span>' : '<span class="cal-ev cal-ev-cont ' + e.kind + '" aria-hidden="true">&nbsp;</span>'; }).join('') + '</td>');
      if (i >= 34 && d >= days) { cells.length = Math.ceil(cells.length / 7) * 7 > cells.length ? cells.length : cells.length; }
    }
    var rows = []; for (var r = 0; r < 6; r++) { var slice = cells.slice(r * 7, r * 7 + 7); if (r === 5 && (5 * 7 - start + 1) > days) break; rows.push('<tr>' + slice.join('') + '</tr>'); }
    var body = '<div class="card"><div class="card-body"><h3 class="card-title mb-1">로봇 작업 일정</h3><p class="text-secondary">로봇·건물·면 단위로 배정된 일정입니다. 일정 막대는 시작일에 표시되고 주가 바뀌면 이어집니다.</p>' +
      '<div class="d-flex align-items-center mb-3"><h2 class="m-0" data-cal-title>' + y + '년 ' + (m + 1) + '월</h2><div class="ms-auto btn-list"><button type="button" class="btn" data-cal="today">오늘</button><div class="btn-group"><button type="button" class="btn btn-44 px-2" data-cal="prev" aria-label="이전 달">' + icon('chevron-left') + '</button><button type="button" class="btn btn-44 px-2" data-cal="next" aria-label="다음 달">' + icon('chevron-right') + '</button></div></div></div>' +
      '<div class="table-responsive"><table class="cal"><thead><tr>' + ['일', '월', '화', '수', '목', '금', '토'].map(function (d) { return '<th scope="col">' + d + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' +
      (evs.length ? '' : '<p class="text-secondary mt-3 mb-0">이 달에는 등록된 일정이 없습니다.</p>') +
      '<div class="legend-list mt-3 text-secondary"><span class="legend-item"><span class="legend-sq" style="background:#066fd1"></span>한빛타워</span><span class="legend-item"><span class="legend-sq" style="background:#1877bd"></span>세움센터</span><span class="legend-item"><span class="legend-sq" style="background:#008424"></span>누리파크</span><span class="legend-item"><span class="legend-sq" style="background:#a96100"></span>점검·교육</span><span class="legend-item"><span class="legend-sq" style="background:#d33637"></span>장비 정비</span></div>' +
      '</div></div>';
    return {
      pretitle: '작업 관리', title: '작업 일정',
      actions: '<button type="button" class="btn btn-primary" data-testid="page-primary-action" data-add-schedule>' + icon('plus') + '일정 추가</button>',
      body: body,
      mount: function (el) {
        el.addEventListener('click', function (e) {
          if (e.target.closest('[data-add-schedule]')) { scheduleModal(); return; }
          var c = e.target.closest('[data-cal]'); if (!c) return;
          if (c.dataset.cal === 'today') { calUI.y = 2026; calUI.m = 11; }
          else { calUI.m += c.dataset.cal === 'next' ? 1 : -1; if (calUI.m > 11) { calUI.m = 0; calUI.y++; } if (calUI.m < 0) { calUI.m = 11; calUI.y--; } }
          APP.render(); var f = document.querySelector('[data-cal="' + c.dataset.cal + '"]'); if (f) f.focus();
        });
      }
    };
  };

  var SCH_KIND = [['blue', '한빛타워'], ['azure', '세움센터'], ['green', '누리파크'], ['yellow', '점검·교육'], ['red', '장비 정비']];
  function scheduleModal() {
    ui.modal({
      title: '일정 추가', status: 'primary',
      body: '<div class="mb-3"><label class="form-label" for="sc-label">일정 내용</label><input class="form-control" id="sc-label" placeholder="예: SR-01 세움센터 북측 청소"><div class="field-error" data-err="label"></div></div>' +
        '<div class="row"><div class="col-7 mb-3"><label class="form-label" for="sc-date">시작일</label><input type="date" class="form-control" id="sc-date" value="2026-12-17" min="2026-01-01" max="2027-12-31"><div class="field-error" data-err="date"></div></div>' +
        '<div class="col-5 mb-3"><label class="form-label" for="sc-span">기간(일)</label><input type="number" class="form-control" id="sc-span" value="2" min="1" max="14"></div></div>' +
        '<div><label class="form-label" for="sc-kind">구분</label><select class="form-select" id="sc-kind">' + SCH_KIND.map(function (k) { return '<option value="' + k[0] + '">' + k[1] + '</option>'; }).join('') + '</select></div>',
      footer: '<button type="button" class="btn me-auto" data-close>취소</button><button type="button" class="btn btn-primary" data-ok data-testid="schedule-save">' + icon('plus') + '추가</button>',
      onMount: function (m) {
        m.querySelector('[data-ok]').addEventListener('click', function () {
          var label = ui.require(m, '#sc-label', 'label', '일정 내용을 입력해 주세요');
          var date = ui.require(m, '#sc-date', 'date', '시작일을 골라 주세요');
          if (!label || !date) { m.querySelector(!label ? '#sc-label' : '#sc-date').focus(); return; }
          var parts = date.split('-').map(Number);
          api.addSchedule({ y: parts[0], m: parts[1] - 1, d: parts[2], span: m.querySelector('#sc-span').value, label: label, kind: m.querySelector('#sc-kind').value }).then(function () {
            ui.closeModal(); calUI.y = parts[0]; calUI.m = parts[1] - 1; APP.render();
            ui.toast(parts[1] + '월 ' + parts[2] + '일에 일정을 추가했습니다');
          });
        });
      }
    });
  }

  /* ================= 작업 이력(정렬 표) ================= */
  var histUI = { q: '', b: '', sort: 'id', dir: -1 };
  function histRows() {
    var q = histUI.q.trim().toLowerCase();
    var rows = api.getHistory().filter(function (h) { return (!histUI.b || h.building === histUI.b) && (!q || (h.id + h.building + h.zone + h.robot + h.status).toLowerCase().indexOf(q) >= 0); });
    var k = histUI.sort, d = histUI.dir;
    return rows.slice().sort(function (a, b) { var x = a[k], y = b[k]; return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'ko')) * d; });
  }
  function histTbody() {
    var rows = histRows();
    if (!rows.length) return '<tr><td colspan="8"><div class="empty py-4"><p class="empty-title">조건에 맞는 기록이 없습니다</p><div class="empty-action"><button type="button" class="btn" data-clear>' + icon('x') + '필터 지우기</button></div></div></td></tr>';
    return rows.map(function (h) { return '<tr><td>' + h.id + '</td><td>' + esc(h.building) + '</td><td>' + esc(h.zone) + '</td><td>' + h.robot + '</td><td>' + ui.num(h.area, 1) + '㎡</td><td>' + h.time + '</td><td>' + V.historyBadge(h.status) + '</td><td><div class="d-flex align-items-center gap-2"><span class="tabular" style="width:3em">' + h.progress + '%</span><div class="progress progress-sm" style="width:80px"><div class="progress-bar" style="width:' + h.progress + '%" role="progressbar" aria-label="진행 ' + h.progress + '%"></div></div></div></td></tr>'; }).join('');
  }
  V.history = function () {
    var cols = [['id', '작업 번호'], ['building', '건물'], ['zone', '구역'], ['robot', '로봇'], ['area', '완료 면적'], ['time', '시간'], ['status', '상태'], ['progress', '진행']];
    var body = '<div class="card"><div class="card-body"><h3 class="card-title mb-1">작업 이력</h3><p class="text-secondary mb-3">열 머리를 누르면 그 값으로 정렬합니다. 로봇이 보고한 작업 단위 기록입니다.</p>' +
      '<div class="row g-2"><div class="col-sm-6 col-lg-4"><label class="visually-hidden" for="h-q">검색</label><div class="input-icon"><span class="input-icon-addon">' + icon('search') + '</span><input type="search" id="h-q" class="form-control" placeholder="작업 번호·구역·로봇 검색" value="' + esc(histUI.q) + '" data-testid="history-search"></div></div>' +
      '<div class="col-sm-6 col-lg-3"><label class="visually-hidden" for="h-b">건물</label><select id="h-b" class="form-select"><option value="">전체 건물</option>' + api.getBuildings().map(function (b) { return '<option' + (histUI.b === b.name ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="col-auto ms-auto align-self-center text-secondary" data-count>' + histRows().length + '건</div></div></div>' +
      '<div class="table-responsive"><table class="table card-table table-vcenter text-nowrap datatable"><thead><tr>' +
      cols.map(function (c) { var on = histUI.sort === c[0]; return '<th aria-sort="' + (on ? (histUI.dir > 0 ? 'ascending' : 'descending') : 'none') + '"><button type="button" class="table-sort btn-text-44 btn-link-plain' + (on ? (histUI.dir > 0 ? ' asc' : ' desc') : '') + '" data-sort="' + c[0] + '">' + c[1] + '</button></th>'; }).join('') +
      '</tr></thead><tbody data-tbody>' + histTbody() + '</tbody></table></div></div>';
    return {
      pretitle: '작업 관리', title: '작업 이력',
      actions: '<button type="button" class="btn btn-primary" data-testid="page-primary-action" data-csv>' + icon('download') + 'CSV 내려받기</button>',
      body: body,
      mount: function (el) {
        var refresh = function () { el.querySelector('[data-tbody]').innerHTML = histTbody(); el.querySelector('[data-count]').textContent = histRows().length + '건'; };
        el.querySelector('#h-q').addEventListener('input', function (e) { histUI.q = e.target.value; refresh(); });
        el.querySelector('#h-b').addEventListener('change', function (e) { histUI.b = e.target.value; refresh(); });
        el.addEventListener('click', function (e) {
          var s = e.target.closest('[data-sort]'); if (s) { var k = s.dataset.sort; histUI.dir = histUI.sort === k ? -histUI.dir : 1; histUI.sort = k; APP.render(); var f = document.querySelector('[data-sort="' + k + '"]'); if (f) f.focus(); return; }
          if (e.target.closest('[data-clear]')) { histUI.q = ''; histUI.b = ''; APP.render(); return; }
          if (e.target.closest('[data-csv]')) {
            var rows = histRows();
            ui.downloadText('WALLNOVA_작업이력_2026-12-07.csv', ui.csv([['작업 번호', '건물', '구역', '로봇', '완료 면적(㎡)', '시간', '상태', '진행(%)']].concat(rows.map(function (h) { return [h.id, h.building, h.zone, h.robot, h.area, h.time, h.status, h.progress]; }))));
            ui.toast('작업 이력 ' + rows.length + '건을 CSV로 내려받았습니다');
          }
        });
      }
    };
  };

  /* ================= 현장 사진 ================= */
  V.photos = function () {
    var p = api.getPhotos();
    function tile(i, cls) { var x = p[i]; return '<button type="button" class="pg-tile ' + cls + '" data-photo="' + i + '"' + (x.isNew ? ' data-testid="photo-new"' : '') + ' aria-label="크게 보기: ' + esc(x.cap) + '"><img src="' + ui.img(x.img) + '" alt="' + esc(x.cap) + '" loading="lazy"><span class="cap">' + (x.isNew ? '<strong class="text-primary">새 사진</strong> · ' : '') + esc(x.cap) + '</span></button>'; }
    var body = '<div class="photo-grid">' +
      '<div class="pg-col">' + tile(0, 'pg-wide') + '<div class="pg-split">' + tile(1, 'pg-sq') + '<div class="pg-quad">' + tile(2, 'pg-sq') + tile(3, 'pg-sq') + tile(4, 'pg-sq') + tile(5, 'pg-sq') + '</div></div>' + tile(6, 'pg-thin') + '</div>' +
      '<div class="pg-col"><div class="pg-split"><div class="pg-quad">' + tile(7, 'pg-sq') + tile(8, 'pg-sq') + tile(9, 'pg-sq') + tile(10, 'pg-sq') + '</div>' + tile(11, 'pg-sq') + '</div>' + tile(12, 'pg-thin') + tile(13, 'pg-wide') + '</div>' +
      '</div>' +
      (p.length > 14 ? '<h3 class="card-title mt-4 mb-0">이전 사진</h3><div class="pg-more">' + p.slice(14).map(function (x, j) { return tile(14 + j, 'pg-sq'); }).join('') + '</div>' : '');
    return {
      pretitle: '작업 관리', title: '현장 사진', subtitle: '사진 ' + p.length + '장',
      actions: '<button type="button" class="btn btn-primary" data-testid="page-primary-action" data-upload>' + icon('upload') + '사진 올리기</button>',
      body: body,
      mount: function (el) {
        el.addEventListener('click', function (e) {
          if (e.target.closest('[data-upload]')) { uploadModal(); return; }
          var t = e.target.closest('[data-photo]'); if (!t) return;
          var x = p[+t.dataset.photo];
          ui.modal({ title: x.cap, size: 'xl', body: '<img src="' + ui.img(x.img) + '" alt="' + esc(x.cap) + '" class="w-100 rounded">', footer: '<button type="button" class="btn" data-close>닫기</button>' });
        });
      }
    };
  };

  var SAMPLE_FILES = [['site-p01-overview', '작업 전경'], ['site-p03-zone', '하부 통제구역'], ['site-p04-beforeafter', '청소 전후'], ['site-p05-rope', '로프 점검'], ['site-p06-brush', '브러시 상태'], ['site-p07-dirt', '오염 상태'], ['site-p09-check', '안전점검'], ['site-p02-rooftop', '옥상 거치']];
  function uploadModal() {
    ui.modal({
      title: '사진 올리기', status: 'primary', size: 'lg',
      body: '<p class="text-secondary">현장 단말에 저장된 사진 중 올릴 파일을 고르세요.</p><fieldset><legend class="form-label">사진 파일</legend><div class="pick-grid mb-3">' + SAMPLE_FILES.map(function (f, i) {
          return '<label class="pick-opt"><input type="radio" name="up-file" value="' + i + '"' + (i === 2 ? ' checked' : '') + ' aria-label="' + f[1] + ' (IMG_12' + (70 + i) + '.jpg)"><img src="' + ui.img(f[0]) + '" alt=""><span class="pick-check" aria-hidden="true">' + icon('check') + '</span><span class="d-block small text-secondary text-truncate mt-1">IMG_12' + (70 + i) + '.jpg</span></label>';
        }).join('') + '</div></fieldset>' +
        '<div class="row"><div class="col-sm-5 mb-3"><label class="form-label" for="up-site">현장</label><select class="form-select" id="up-site">' + api.getBuildings().map(function (b) { return '<option>' + esc(b.name) + '</option>'; }).join('') + '</select></div>' +
        '<div class="col-sm-7 mb-3"><label class="form-label" for="up-cap">설명</label><input class="form-control" id="up-cap" value="청소 전후 비교"><div class="field-error" data-err="cap"></div></div></div>',
      footer: '<button type="button" class="btn me-auto" data-close>취소</button><button type="button" class="btn btn-primary" data-ok data-testid="photo-upload-save">' + icon('upload') + '올리기</button>',
      onMount: function (m) {
        m.addEventListener('change', function (e) { if (e.target.name === 'up-file') { var c = m.querySelector('#up-cap'); c.value = SAMPLE_FILES[+e.target.value][1]; } });
        m.querySelector('[data-ok]').addEventListener('click', function (ev) {
          var cap = ui.require(m, '#up-cap', 'cap', '사진 설명을 입력해 주세요'); if (!cap) { m.querySelector('#up-cap').focus(); return; }
          var f = SAMPLE_FILES[+m.querySelector('input[name=up-file]:checked').value];
          var b = ev.currentTarget; b.disabled = true; b.innerHTML = '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>올리는 중…';
          api.addPhoto({ img: f[0], site: m.querySelector('#up-site').value, cap: cap }).then(function () { ui.closeModal(); APP.render(); ui.toast('사진 1장을 올렸습니다'); });
        });
      }
    });
  }

  /* ================= 견적 ================= */
  var quoteUI = { level: 'normal' };
  var LEVEL = { easy: ['쉬움', 0.85], normal: ['보통', 1], hard: ['어려움', 1.25] };
  V.quotes = function () {
    var k = LEVEL[quoteUI.level][1];
    var items = [
      ['세움센터 남측 일반 유리', '로봇 자동 청소 · 난이도 ' + LEVEL[quoteUI.level][0], 1820, '㎡', Math.round(1800 * k)],
      ['석재 띠·멀리언', '로봇 저속 모드 · 난이도 ' + LEVEL[quoteUI.level][0], 920, '㎡', Math.round(2400 * k)],
      ['돌출 차양 수동작업 가산', '곤돌라 수동작업 6구역', 6, '구역', 150000],
      ['안전 관리', '하부 통제구역·작업 전 점검', 1, '식', 480000]
    ];
    var sub = items.reduce(function (s, i) { return s + i[2] * i[4]; }, 0), vat = Math.round(sub * 0.1);
    var body = '<div class="card card-lg"><div class="card-body" data-testid="quote-doc">' +
      '<div class="row"><div class="col-6"><p class="h3">공급자</p><address>월노바 WALLNOVA<br>서울 성동구 성수이로 (가상 주소)<br>사업자 000-00-00000 (가상)<br>sales@wallnova.example</address></div>' +
      '<div class="col-6 text-end"><p class="h3">고객</p><address>세움건설<br>세움센터 관리사무소<br>성남 분당<br>한지민 관리소장</address></div>' +
      '<div class="col-12 my-5"><h1>견적서 Q-2026-031</h1><div class="text-secondary">견적일 2026-12-07 · 유효기간 30일 · 대상 세움센터 남측 외벽</div></div></div>' +
      '<div class="table-responsive"><table class="table table-transparent" style="min-width:560px"><thead><tr><th class="text-center" style="width:1%"></th><th>품목</th><th class="text-center" style="width:1%">수량</th><th class="text-end" style="width:1%">단가</th><th class="text-end" style="width:1%">금액</th></tr></thead><tbody>' +
      items.map(function (it, i) { return '<tr><td class="text-center">' + (i + 1) + '</td><td><p class="strong mb-1">' + esc(it[0]) + '</p><div class="text-secondary">' + esc(it[1]) + '</div></td><td class="text-center text-nowrap">' + ui.num(it[2]) + it[3] + '</td><td class="text-end text-nowrap">' + ui.won(it[4]) + '</td><td class="text-end text-nowrap" data-amount>' + ui.won(it[2] * it[4]) + '</td></tr>'; }).join('') +
      '<tr><td colspan="4" class="strong text-end">소계</td><td class="text-end text-nowrap" data-testid="quote-sub">' + ui.won(sub) + '</td></tr>' +
      '<tr><td colspan="4" class="strong text-end">부가세율</td><td class="text-end">10%</td></tr>' +
      '<tr><td colspan="4" class="strong text-end">부가세</td><td class="text-end text-nowrap">' + ui.won(vat) + '</td></tr>' +
      '<tr><td colspan="4" class="font-weight-bold text-uppercase text-end">합계</td><td class="font-weight-bold text-end text-nowrap" data-testid="quote-total">' + ui.won(sub + vat) + '</td></tr></tbody></table></div>' +
      '<p class="text-secondary text-center mt-5">면적은 입면도 구역 합계 기준이며, 난이도(외벽 재질·오염도·장애물)에 따라 단가가 달라집니다. 감사합니다.</p></div></div>';
    return {
      pretitle: '작업 관리', title: '견적서 Q-2026-031',
      actions: '<div class="d-flex align-items-center gap-2"><label class="form-label m-0 text-nowrap" for="q-level">난이도</label><select id="q-level" class="form-select w-auto" data-testid="quote-level">' + Object.keys(LEVEL).map(function (l) { return '<option value="' + l + '"' + (l === quoteUI.level ? ' selected' : '') + '>' + LEVEL[l][0] + '</option>'; }).join('') + '</select>' +
        '<button type="button" class="btn btn-primary" data-testid="page-primary-action" data-pdf>' + icon('download') + 'PDF 내려받기</button></div>',
      body: body,
      mount: function (el) {
        el.querySelector('#q-level').addEventListener('change', function (e) { quoteUI.level = e.target.value; APP.render(); document.getElementById('q-level').focus(); ui.toast('난이도 ' + LEVEL[quoteUI.level][0] + ' 기준으로 다시 계산했습니다'); });
        el.querySelector('[data-pdf]').addEventListener('click', function () {
          ui.downloadFile('assets/docs/Q-2026-031-' + quoteUI.level + '.pdf', 'WALLNOVA_견적서_Q-2026-031_' + LEVEL[quoteUI.level][0] + '.pdf');
          ui.toast('견적서 PDF(난이도 ' + LEVEL[quoteUI.level][0] + ')를 내려받았습니다');
        });
      }
    };
  };

  /* ================= 사용자·권한 ================= */
  V.adminUsers = function () {
    var users = api.getUsers();
    var roles = {}; users.forEach(function (u) { roles[u.role] = (roles[u.role] || 0) + 1; });
    var counts = api.getRoleCounts();
    var max = Math.max.apply(null, counts.map(function (c) { return c[1]; }));
    var perms = [['로봇 상태 보기', [1, 1, 1, 1, 1]], ['로봇 명령(제어권)', [1, 0, 1, 1, 0]], ['구역 편집', [1, 0, 1, 1, 0]], ['안전점검 기록', [1, 1, 1, 1, 0]], ['보고서 발행', [1, 1, 0, 1, 0]], ['사용자·설정 관리', [0, 0, 0, 1, 0]]];
    var body = '<div class="row row-cards">' +
      '<div class="col-lg-8"><div class="card"><div class="card-header"><div><h3 class="card-title">사용자</h3><p class="card-subtitle">역할에 따라 로봇 제어·보고서 권한이 달라집니다. 제어권은 로봇마다 한 번에 한 사람만 가집니다.</p></div></div>' +
      '<div class="table-responsive"><table class="table table-vcenter card-table"><thead><tr><th>이름</th><th>역할</th><th>권한</th><th>로봇 제어</th><th class="w-1"><span class="visually-hidden">편집</span></th></tr></thead><tbody>' +
      users.map(function (u, i) { return '<tr data-testid="user-row" data-user="' + i + '"' + (u.isNew || u.edited ? ' class="table-active"' : '') + '><td><div class="d-flex align-items-center"><span class="avatar avatar-sm avatar-initial me-2">' + esc(ui.initials(u.name)) + '</span>' + esc(u.name) + (u.invited ? '<span class="badge bg-yellow-lt new-flag">초대 대기</span>' : '') + '</div></td><td class="text-secondary">' + esc(u.role) + '</td><td class="text-secondary">' + esc(u.perm) + ' 권한</td><td>' + (u.control ? '<span class="text-green">' + icon('check', 'icon-sm') + ' 제어 가능</span>' : '<span class="text-secondary">' + icon('minus', 'icon-sm') + ' 조회만</span>') + '</td><td><button type="button" class="btn-link-plain btn-text-44 text-primary" data-edit-user="' + i + '" aria-label="' + esc(u.name) + ' 편집">편집</button></td></tr>'; }).join('') +
      '</tbody></table></div></div></div>' +
      '<div class="col-lg-4"><div class="card"><div class="card-header"><h3 class="card-title">역할별 인원</h3></div><table class="table table-sm table-borderless mb-0"><thead><tr><th>역할</th><th class="text-end">인원</th></tr></thead><tbody>' +
      counts.map(function (c) { return '<tr><td><div class="progressbg"><div class="progress progress-3 progressbg-progress"><div class="progress-bar bg-primary-lt" style="width:' + (c[1] / max * 100) + '%" role="progressbar" aria-label="' + c[0] + ' ' + c[1] + '명"></div></div><div class="progressbg-text">' + c[0] + '</div></div></td><td class="w-1 fw-bold text-end">' + c[1] + '명</td></tr>'; }).join('') +
      '</tbody></table></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header"><div><h3 class="card-title">역할별 권한</h3><p class="card-subtitle">관리자만 바꿀 수 있습니다.</p></div></div><div class="table-responsive"><table class="table table-vcenter card-table"><thead><tr><th>기능</th>' + ['관제 운영자', '안전관리자', '현장 반장', '관리자', '조회 전용'].map(function (r) { return '<th class="text-center">' + r + '</th>'; }).join('') + '</tr></thead><tbody>' +
      perms.map(function (p) { return '<tr><td>' + p[0] + '</td>' + p[1].map(function (v) { return '<td class="text-center">' + (v ? '<span class="text-green">' + icon('check', 'icon-sm') + '<span class="visually-hidden">허용</span></span>' : '<span class="text-secondary">' + icon('minus', 'icon-sm') + '<span class="visually-hidden">없음</span></span>') + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div></div></div></div>';
    var ROLES = ['관제 운영자', '안전관리자', '현장 반장', '관리자', '조회 전용'];
    var PERMS = ['관리자', '안전 점검·보고서', '현장 제어', '조회'];
    return {
      pretitle: '관리', title: '사용자·권한', actions: '<button type="button" class="btn btn-primary" data-testid="page-primary-action" data-invite>' + icon('plus') + '사용자 초대</button>', body: body,
      mount: function (el) {
        el.addEventListener('click', function (e) {
          var ed = e.target.closest('[data-edit-user]');
          if (ed) {
            var u = users[+ed.dataset.editUser];
            ui.modal({
              title: u.name + ' 편집', status: 'primary',
              body: '<div class="row"><div class="col-6 mb-3"><label class="form-label" for="ue-role">역할</label><select class="form-select" id="ue-role">' + ROLES.map(function (r) { return '<option' + (r === u.role ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></div>' +
                '<div class="col-6 mb-3"><label class="form-label" for="ue-perm">권한</label><select class="form-select" id="ue-perm">' + PERMS.map(function (r) { return '<option' + (r === u.perm ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></div></div>' +
                '<div class="mb-3"><label class="form-label" for="ue-team">소속</label><input class="form-control" id="ue-team" value="' + esc(u.team || '') + '"></div>' +
                '<label class="switch44"><input type="checkbox" class="switch44-input" id="ue-ctl"' + (u.control ? ' checked' : '') + '><span class="switch44-track" aria-hidden="true"></span><span>로봇 제어 가능</span></label>',
              footer: '<button type="button" class="btn me-auto" data-close>취소</button><button type="button" class="btn btn-primary" data-ok data-testid="user-save">' + icon('check') + '저장</button>',
              onMount: function (m) {
                m.querySelector('[data-ok]').addEventListener('click', function () {
                  api.updateUser(u.name, { role: m.querySelector('#ue-role').value, perm: m.querySelector('#ue-perm').value, team: m.querySelector('#ue-team').value.trim(), control: m.querySelector('#ue-ctl').checked }).then(function () { ui.closeModal(); APP.render(); ui.toast(u.name + ' 님의 권한을 저장했습니다'); });
                });
              }
            });
            return;
          }
          if (e.target.closest('[data-invite]')) {
            ui.modal({
              title: '사용자 초대', status: 'primary',
              body: '<div class="mb-3"><label class="form-label" for="ui-name">이름</label><input class="form-control" id="ui-name" placeholder="예: 홍길동"><div class="field-error" data-err="name"></div></div>' +
                '<div class="mb-3"><label class="form-label" for="ui-mail">이메일</label><input type="email" class="form-control" id="ui-mail" placeholder="name@wallnova.example"><div class="field-error" data-err="mail"></div></div>' +
                '<div><label class="form-label" for="ui-role">역할</label><select class="form-select" id="ui-role">' + ROLES.map(function (r) { return '<option' + (r === '현장 반장' ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></div>',
              footer: '<button type="button" class="btn me-auto" data-close>취소</button><button type="button" class="btn btn-primary" data-ok data-testid="invite-send">' + icon('send') + '초대 보내기</button>',
              onMount: function (m) {
                m.querySelector('[data-ok]').addEventListener('click', function () {
                  var name = ui.require(m, '#ui-name', 'name', '이름을 입력해 주세요');
                  var mail = ui.require(m, '#ui-mail', 'mail', '이메일을 입력해 주세요');
                  if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { m.querySelector('#ui-mail').classList.add('is-invalid'); m.querySelector('[data-err=mail]').textContent = '이메일 형식을 확인해 주세요'; mail = null; }
                  if (!name || !mail) { m.querySelector(!name ? '#ui-name' : '#ui-mail').focus(); return; }
                  api.inviteUser({ name: name, email: mail, role: m.querySelector('#ui-role').value }).then(function () { ui.closeModal(); APP.render(); ui.toast(name + ' 님에게 초대 메일을 보냈습니다'); })
                    .catch(function (er) { m.querySelector('#ui-mail').classList.add('is-invalid'); m.querySelector('[data-err=mail]').textContent = er.message; m.querySelector('#ui-mail').focus(); });
                });
              }
            });
          }
        });
      }
    };
  };

  /* ================= 로봇·건물·고객 ================= */
  var assetUI = { tab: 'robots' };
  V.adminAssets = function () {
    var robots = api.getRobots(), blds = api.getBuildings(), cust = api.getCustomers();
    var tabs = [['robots', '로봇', robots.length], ['buildings', '건물', blds.length], ['customers', '고객', cust.length]];
    var cards;
    if (assetUI.tab === 'robots') cards = robots.map(function (r) {
      return '<div class="col-md-6 col-lg-3"><div class="card"><div class="card-body p-4 text-center"><img class="avatar avatar-xl mb-3 rounded-circle asset-img" src="' + ui.img(r.img) + '" alt="' + r.model + ' 로봇 장비 사진"><h3 class="m-0 mb-1">' + r.id + (r.isNew ? '<span class="badge bg-primary-lt new-flag">신규</span>' : '') + '</h3><div class="text-secondary">' + r.model + ' · 펌웨어 ' + r.fw + '</div><div class="mt-3">' + ui.statusBadge(r.status) + '</div></div>' +
        '<div class="d-flex"><button type="button" class="card-btn" data-detail-robot="' + r.id + '" aria-label="' + r.id + ' 상세">' + icon('info-circle', 'me-2 text-secondary') + '상세</button><a href="#/robots/' + r.id + '" class="card-btn">' + icon('robot', 'me-2 text-secondary') + '관제</a></div></div></div>';
    }).join('');
    else if (assetUI.tab === 'buildings') cards = blds.map(function (b) {
      return '<div class="col-md-6 col-lg-3"><div class="card"><div class="card-body p-4 text-center"><img class="avatar avatar-xl mb-3 rounded-circle asset-img" src="' + ui.img(b.img) + '" alt="' + esc(b.name) + ' 외벽"><h3 class="m-0 mb-1">' + esc(b.name) + (b.isNew ? '<span class="badge bg-primary-lt new-flag">신규</span>' : '') + '</h3><div class="text-secondary">' + esc(b.addr) + ' · ' + b.floors + '층 · 외벽 ' + ui.num(b.area) + '㎡</div><div class="mt-3"><span class="badge bg-secondary-lt">' + esc(b.customer) + '</span></div></div>' +
        '<div class="d-flex"><button type="button" class="card-btn" data-detail-building="' + b.id + '" aria-label="' + esc(b.name) + ' 상세">' + icon('info-circle', 'me-2 text-secondary') + '상세</button>' + (b.id === 'hanbit' ? '<a href="#/zones" class="card-btn">' + icon('grid-dots', 'me-2 text-secondary') + '작업구역</a>' : '<a href="#/projects" class="card-btn">' + icon('briefcase', 'me-2 text-secondary') + '프로젝트</a>') + '</div></div></div>';
    }).join('');
    else cards = cust.map(function (c, ci) {
      return '<div class="col-md-6 col-lg-3"><div class="card"><div class="card-body p-4 text-center"><span class="avatar avatar-xl mb-3 rounded-circle avatar-initial" style="font-size:1.25rem">' + esc(c.name.slice(0, 2)) + '</span><h3 class="m-0 mb-1">' + esc(c.name) + (c.isNew ? '<span class="badge bg-primary-lt new-flag">신규</span>' : '') + '</h3><div class="text-secondary">' + esc(c.contact) + '</div><div class="mt-3"><span class="badge bg-secondary-lt">' + esc(c.building) + ' · 프로젝트 ' + c.projects + '건</span></div></div>' +
        '<div class="d-flex"><button type="button" class="card-btn" data-contact="mail:' + ci + '" aria-label="' + esc(c.name) + ' 메일">' + icon('mail', 'me-2 text-secondary') + '메일</button><button type="button" class="card-btn" data-contact="phone:' + ci + '" aria-label="' + esc(c.name) + ' 전화">' + icon('phone', 'me-2 text-secondary') + '전화</button></div></div></div>';
    }).join('');
    var body = '<ul class="nav nav-tabs mb-4" role="tablist">' + tabs.map(function (t) { return '<li class="nav-item" role="presentation"><button type="button" class="nav-link' + (assetUI.tab === t[0] ? ' active' : '') + '" role="tab" aria-selected="' + (assetUI.tab === t[0]) + '" data-atab="' + t[0] + '">' + t[1] + ' <span class="badge bg-secondary-lt ms-2">' + t[2] + '</span></button></li>'; }).join('') + '</ul>' +
      '<div class="row row-cards">' + cards + '</div>';
    var label = assetUI.tab === 'robots' ? '로봇 등록' : assetUI.tab === 'buildings' ? '건물 등록' : '고객 등록';
    return {
      pretitle: '관리', title: '로봇·건물·고객', subtitle: '로봇 ' + robots.length + '대 · 건물 ' + blds.length + '곳 · 고객 ' + cust.length + '곳',
      actions: '<div class="d-flex gap-2"><label class="visually-hidden" for="as-q">검색</label><input id="as-q" type="search" class="form-control d-none d-md-block" style="width:10rem" placeholder="검색"><button type="button" class="btn btn-primary" data-testid="page-primary-action" data-register>' + icon('plus') + label + '</button></div>',
      body: body,
      mount: function (el) {
        el.addEventListener('click', function (e) {
          var t = e.target.closest('[data-atab]'); if (t) { assetUI.tab = t.dataset.atab; APP.render(); var f = document.querySelector('[data-atab="' + assetUI.tab + '"]'); if (f) f.focus(); return; }
          var dr = e.target.closest('[data-detail-robot]'); if (dr) { robotDetail(api.getRobot(dr.dataset.detailRobot)); return; }
          var db = e.target.closest('[data-detail-building]'); if (db) { buildingDetail(api.getBuilding(db.dataset.detailBuilding)); return; }
          var ct = e.target.closest('[data-contact]'); if (ct) { var kv = ct.dataset.contact.split(':'); contactModal(cust[+kv[1]], kv[0]); return; }
          if (e.target.closest('[data-register]')) registerModal(assetUI.tab);
        });
        el.querySelector('#as-q').addEventListener('input', function (e) { var q = e.target.value.trim(); el.querySelectorAll('.row-cards > [class*=col-]').forEach(function (c) { c.style.display = !q || c.textContent.indexOf(q) >= 0 ? '' : 'none'; }); });
      }
    };
  };

  function dl(rows) { return '<dl class="row mb-0">' + rows.map(function (r) { return '<dt class="col-5 fw-normal text-secondary">' + r[0] + '</dt><dd class="col-7">' + r[1] + '</dd>'; }).join('') + '</dl>'; }
  function robotDetail(r) {
    var b = api.getBuilding(r.building) || { name: '—' };
    ui.modal({
      title: r.id + ' 상세', size: 'lg',
      body: '<div class="row g-4"><div class="col-sm-4"><img src="' + ui.img(r.img) + '" alt="' + r.model + ' 로봇 장비 사진" class="w-100 rounded"></div><div class="col-sm-8">' +
        dl([['상태', ui.statusBadge(r.status)], ['모델', r.model], ['펌웨어', r.fw], ['배치 현장', esc(r.site) + ' (' + esc(b.name) + ')'], ['현재 위치', esc(r.location)], ['배터리', r.battery == null ? '—' : r.battery + '%'], ['모터 온도', r.motorTemp == null ? '—' : r.motorTemp + '℃'], ['진행률', r.progress + '%'], ['제어권', r.controller ? esc(r.controller) : '없음']]) + '</div></div>',
      footer: '<button type="button" class="btn me-auto" data-close>닫기</button><a href="#/control/' + r.id + '" class="btn">' + icon('hand-finger') + '원격 제어</a><a href="#/robots/' + r.id + '" class="btn btn-primary">' + icon('robot') + '로봇 관제</a>'
    });
  }
  function buildingDetail(b) {
    var robots = api.getRobots().filter(function (r) { return r.building === b.id; }).map(function (r) { return r.id; });
    var projects = api.getProjects().filter(function (p) { return p.building === b.id; });
    ui.modal({
      title: b.name + ' 상세', size: 'lg',
      body: '<div class="row g-4"><div class="col-sm-5"><img src="' + ui.img(b.img) + '" alt="' + esc(b.name) + ' 외벽" class="w-100 rounded"></div><div class="col-sm-7">' +
        dl([['주소', esc(b.addr)], ['층수', b.floors + '층'], ['외벽 면적', ui.num(b.area) + '㎡'], ['외벽 면', esc((b.faces || []).join(', '))], ['고객', esc(b.customer)], ['배치 로봇', robots.length ? robots.join(', ') : '없음'], ['프로젝트', projects.length + '건 (진행 중 ' + projects.filter(function (p) { return p.col === 'doing'; }).length + ')']]) + '</div></div>',
      footer: '<button type="button" class="btn me-auto" data-close>닫기</button><a href="#/projects" class="btn btn-primary">' + icon('briefcase') + '프로젝트 보기</a>'
    });
  }
  function contactModal(c, kind) {
    var mail = kind === 'mail', val = mail ? c.email : c.phone;
    ui.modal({
      title: c.name + ' · ' + (mail ? '메일' : '전화'), size: 'sm',
      body: '<div class="text-secondary mb-1">' + esc(c.contact) + '</div><div class="input-group"><input class="form-control" id="ct-val" value="' + esc(val || '') + '" readonly aria-label="' + (mail ? '이메일 주소' : '전화번호') + '"><button type="button" class="btn" data-copy data-testid="contact-copy">' + icon('clipboard-check') + '복사</button></div>' +
        '<div class="text-secondary small mt-2">' + (mail ? '보고서·견적 발송 주소' : '현장 시설 담당 대표번호') + ' · 담당 건물 ' + esc(c.building) + '</div>',
      footer: '<button type="button" class="btn w-100" data-close>닫기</button>',
      onMount: function (m) { m.querySelector('[data-copy]').addEventListener('click', function () { ui.copy(val, mail ? '이메일 주소' : '전화번호'); }); }
    });
  }
  function registerModal(tab) {
    var blds = api.getBuildings();
    var forms = {
      robots: ['로봇 등록', '<div class="row"><div class="col-6 mb-3"><label class="form-label" for="rg-model">모델</label><select class="form-select" id="rg-model"><option>WN-200</option><option>WN-300</option></select></div><div class="col-6 mb-3"><label class="form-label" for="rg-fw">펌웨어</label><input class="form-control" id="rg-fw" value="2.4.1"><div class="field-error" data-err="fw"></div></div></div><div><label class="form-label" for="rg-b">배치 건물</label><select class="form-select" id="rg-b">' + blds.map(function (b) { return '<option value="' + b.id + '">' + esc(b.name) + '</option>'; }).join('') + '</select></div>'],
      buildings: ['건물 등록', '<div class="mb-3"><label class="form-label" for="rg-name">건물 이름</label><input class="form-control" id="rg-name" placeholder="예: 가람타워"><div class="field-error" data-err="name"></div></div><div class="mb-3"><label class="form-label" for="rg-addr">주소</label><input class="form-control" id="rg-addr" value="서울 강남"></div><div class="row"><div class="col-6 mb-3"><label class="form-label" for="rg-floors">층수</label><input type="number" class="form-control" id="rg-floors" value="18" min="1"></div><div class="col-6 mb-3"><label class="form-label" for="rg-area">외벽 면적(㎡)</label><input type="number" class="form-control" id="rg-area" value="4200" min="1"></div></div><div><label class="form-label" for="rg-cust">고객</label><select class="form-select" id="rg-cust">' + api.getCustomers().map(function (c) { return '<option>' + esc(c.name) + '</option>'; }).join('') + '</select></div>'],
      customers: ['고객 등록', '<div class="mb-3"><label class="form-label" for="rg-name">고객 이름</label><input class="form-control" id="rg-name" placeholder="예: 가람자산관리"><div class="field-error" data-err="name"></div></div><div class="mb-3"><label class="form-label" for="rg-contact">담당자</label><input class="form-control" id="rg-contact" value="시설팀 담당자"></div><div class="row"><div class="col-6 mb-3"><label class="form-label" for="rg-mail">이메일</label><input type="email" class="form-control" id="rg-mail" value="facility@sample.example"></div><div class="col-6 mb-3"><label class="form-label" for="rg-phone">전화</label><input class="form-control" id="rg-phone" value="02-0000-3199"></div></div><div><label class="form-label" for="rg-bld">담당 건물</label><select class="form-select" id="rg-bld">' + blds.map(function (b) { return '<option>' + esc(b.name) + '</option>'; }).join('') + '</select></div>']
    };
    var f = forms[tab];
    ui.modal({
      title: f[0], status: 'primary', body: f[1],
      footer: '<button type="button" class="btn me-auto" data-close>취소</button><button type="button" class="btn btn-primary" data-ok data-testid="register-save">' + icon('plus') + '등록</button>',
      onMount: function (m) {
        m.querySelector('[data-ok]').addEventListener('click', function () {
          var q = function (sel) { return m.querySelector(sel).value.trim(); };
          var pr;
          if (tab === 'robots') { if (!ui.require(m, '#rg-fw', 'fw', '펌웨어 버전을 입력해 주세요')) { m.querySelector('#rg-fw').focus(); return; } pr = api.addRobot({ model: q('#rg-model'), fw: q('#rg-fw'), building: q('#rg-b') }); }
          else if (tab === 'buildings') { if (!ui.require(m, '#rg-name', 'name', '건물 이름을 입력해 주세요')) { m.querySelector('#rg-name').focus(); return; } pr = api.addBuilding({ name: q('#rg-name'), addr: q('#rg-addr'), floors: q('#rg-floors'), area: q('#rg-area'), customer: q('#rg-cust') }); }
          else { if (!ui.require(m, '#rg-name', 'name', '고객 이름을 입력해 주세요')) { m.querySelector('#rg-name').focus(); return; } pr = api.addCustomer({ name: q('#rg-name'), contact: q('#rg-contact'), email: q('#rg-mail'), phone: q('#rg-phone'), building: q('#rg-bld') }); }
          pr.then(function (item) { ui.closeModal(); APP.render(); ui.toast('등록했습니다: ' + (tab === 'robots' ? item.id : item.name)); });
        });
      }
    });
  }

  /* ================= 운영 로그 ================= */
  var logUI = { levels: { INFO: true, WARNING: true, ERROR: true, DEBUG: true }, q: '' };
  function logLines() {
    var q = logUI.q.trim().toLowerCase();
    return api.getAppLog().filter(function (l) { return logUI.levels[l[1]] && (!q || l.join(' ').toLowerCase().indexOf(q) >= 0); });
  }
  function logHtml() {
    var lines = logLines();
    if (!lines.length) return '<div class="empty py-3"><p class="empty-title">조건에 맞는 기록이 없습니다</p><div class="empty-action"><button type="button" class="btn" data-clear>' + icon('x') + '필터 지우기</button></div></div>';
    return '<pre class="log-pre" tabindex="0" aria-label="애플리케이션 로그">' + lines.map(function (l) { return '<span class="log-line">' + l[0] + ' <span class="lvl lvl-' + l[1] + '">[' + l[1] + ']</span> ' + esc(l[2]) + ': ' + esc(l[3]) + '</span>'; }).join('') + '</pre>';
  }
  V.adminLogs = function () {
    var cmds = api.getCommandLog().filter(function (c) { return ['PAUSE', 'STOP', 'ESTOP'].indexOf(c.cmd) >= 0; });
    var c = cmds[0] || { cmd: 'PAUSE', robot: 'SR-03', latency: 0.8, t: '11:05:12', user: '김서연', label: '일시정지' };
    var body = '<div class="row row-cards">' +
      '<div class="col-lg-6"><div class="card"><div class="card-body"><h2 class="mb-1">명령 상세</h2><p class="text-secondary mb-3">최근 정지 계열 명령(일시정지·종료·비상정지)의 전송·응답 경로</p><pre class="log-pre mb-4" data-testid="cmd-detail">' + c.cmd + ' → ' + c.robot + ' · 응답 ' + c.latency + '초</pre>' +
      '<h2 class="mb-3">요청 타이밍</h2><pre class="log-pre mb-4">' + [['명령', c.cmd + ' (' + c.label + ')'], ['로봇', c.robot], ['요청자', c.user], ['전송 시각', c.t], ['게이트웨이 수신', '+0.12초'], ['로봇 확인(ACK)', '+0.54초'], ['상태 반영', '+' + c.latency + '초'], ['전송 경로', 'MQTT robots/' + c.robot + '/cmd'], ['결과', '완료']].map(function (r) { return (r[0] + '                    ').slice(0, 16) + r[1]; }).join('\n') + '</pre>' +
      '<h2 class="mb-3">로봇 응답 원문</h2><pre class="log-pre">{"robot":"' + c.robot + '","cmd":"' + c.cmd + '","ack":true,"state":"' + (c.cmd === 'RESUME' ? 'cleaning' : c.cmd === 'PAUSE' ? 'paused' : 'stopped') + '"}</pre></div>' +
      '<div class="card-body border-top"><h2 class="mb-2">알림 대상</h2><div>관제실 전체 · 안전관리자(박현우)</div></div></div></div>' +
      '<div class="col-lg-6"><div class="card"><div class="card-body"><h2 class="mb-3">애플리케이션 로그</h2>' +
      '<div class="d-flex flex-wrap gap-2 mb-3"><label class="visually-hidden" for="log-q">로그 검색</label><div class="input-icon flex-fill"><span class="input-icon-addon">' + icon('search') + '</span><input id="log-q" type="search" class="form-control" placeholder="로봇·메시지 검색" value="' + esc(logUI.q) + '" data-testid="log-search"></div></div>' +
      '<div data-log>' + logHtml() + '</div>' +
      '<h2 class="mt-4 mb-2">로그 레벨</h2><div class="d-flex flex-wrap gap-2" role="group" aria-label="로그 레벨 필터">' + [['INFO', 'green'], ['WARNING', 'yellow'], ['ERROR', 'red'], ['DEBUG', 'secondary']].map(function (l) { return '<button type="button" class="btn btn-sm-44 level-btn" data-level="' + l[0] + '" aria-pressed="' + logUI.levels[l[0]] + '"><span class="badge bg-' + l[1] + '-lt">' + l[0] + '</span></button>'; }).join('') + '</div></div>' +
      '<div class="card-body border-top"><h2 class="mb-2">로그 출처</h2><div>관제 게이트웨이(gw-01)</div></div></div></div></div>';
    return {
      pretitle: '관리', title: '운영 로그',
      actions: '<button type="button" class="btn btn-primary" data-testid="page-primary-action" data-csv>' + icon('download') + 'CSV 내려받기</button>',
      body: body,
      mount: function (el) {
        var refresh = function () { el.querySelector('[data-log]').innerHTML = logHtml(); };
        el.querySelector('#log-q').addEventListener('input', function (e) { logUI.q = e.target.value; refresh(); });
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-level]'); if (b) { var k = b.dataset.level; logUI.levels[k] = !logUI.levels[k]; b.setAttribute('aria-pressed', logUI.levels[k]); refresh(); return; }
          if (e.target.closest('[data-clear]')) { logUI.q = ''; Object.keys(logUI.levels).forEach(function (k) { logUI.levels[k] = true; }); APP.render(); return; }
          if (e.target.closest('[data-csv]')) { var rows = logLines(); ui.downloadText('WALLNOVA_운영로그_2026-12-07.csv', ui.csv([['시각', '레벨', '출처', '메시지']].concat(rows))); ui.toast('운영 로그 ' + rows.length + '줄을 CSV로 내려받았습니다'); }
        });
      }
    };
  };

  /* ================= 시스템 설정 ================= */
  var setUI = { sec: 'general' };
  V.adminSettings = function () {
    var st = api.getSettings(), tp = st.template;
    var secs = [['general', '일반'], ['alerts', '알림 임계값'], ['comm', '로봇 통신'], ['perm', '권한']];
    var forms = {
      general: '<h2 class="mb-4">일반</h2><h3 class="card-title">회사 정보</h3><div class="row g-3"><div class="col-md"><label class="form-label" for="s-co">회사 이름</label><input id="s-co" class="form-control" value="' + esc(st.company) + '"></div><div class="col-md"><label class="form-label" for="s-biz">사업자 번호</label><input id="s-biz" class="form-control" value="' + esc(st.biz) + '"></div><div class="col-md"><label class="form-label" for="s-tz">관제 시간대</label><select id="s-tz" class="form-select"><option>서울(UTC+9)</option></select></div></div>' +
        '<h3 class="card-title mt-4">관제실 대표 연락처</h3><p class="card-subtitle">긴급 알림 문자와 보고서 머리에 표시됩니다.</p><div class="row g-2"><div class="col-auto"><input id="s-mail" type="email" class="form-control w-auto" value="' + esc(st.contactEmail) + '" aria-label="대표 이메일"><div class="field-error" data-err="mail"></div></div><div class="col-auto"><button type="button" class="btn" data-change-mail data-testid="settings-mail-change">변경</button></div></div>' +
        '<h3 class="card-title mt-4">보고서 서식</h3><p class="card-subtitle">작업 완료·위험성평가·안전보고서 머리말과 서명란을 정합니다.</p><div class="text-secondary mb-2" data-testid="template-current">머리말: ' + esc(tp.header) + ' · 서명란: ' + esc([tp.sign1, tp.sign2, tp.sign3].join(' / ')) + '</div><button type="button" class="btn" data-template>서식 편집</button>',
      alerts: '<h2 class="mb-4">알림 임계값</h2><div class="row g-3"><div class="col-md-4"><label class="form-label" for="s-wind">풍속 경고(m/s)</label><input id="s-wind" type="number" class="form-control" value="' + st.wind + '" min="0" max="30"></div><div class="col-md-4"><label class="form-label" for="s-gust">돌풍 경고(m/s)</label><input id="s-gust" type="number" class="form-control" value="' + st.gust + '"></div><div class="col-md-4"><label class="form-label" for="s-bat">배터리 경고(%)</label><input id="s-bat" type="number" class="form-control" value="' + st.battery + '"></div><div class="col-md-4"><label class="form-label" for="s-temp">모터 온도 정지(℃)</label><input id="s-temp" type="number" class="form-control" value="' + st.motorTemp + '"></div></div>',
      comm: '<h2 class="mb-4">로봇 통신</h2><div class="row g-3"><div class="col-md-4"><label class="form-label" for="s-int">상태 수신 주기(초)</label><input id="s-int" type="number" class="form-control" value="' + st.interval + '"></div><div class="col-md-4"><label class="form-label" for="s-lease">제어권 자동 만료(분)</label><input id="s-lease" type="number" class="form-control" value="' + st.lease + '"></div><div class="col-md-4"><label class="form-label" for="s-proto">통신 방식</label><select id="s-proto" class="form-select">' + ['MQTT', 'REST 폴링'].map(function (o) { return '<option' + (o === st.proto ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></div></div><p class="text-secondary mt-3 mb-0">통신 프로토콜이 정해지지 않은 동안에는 화면이 데이터 계층(api.js) 한 곳만 부르도록 만들어, 확정 후 그 부분만 바꿉니다.</p>',
      perm: '<h2 class="mb-4">권한</h2><p class="text-secondary">역할별 권한 표는 <a href="#/admin/users">사용자·권한</a> 화면에서 확인합니다.</p><label class="switch44"><input id="s-single" type="checkbox" class="switch44-input"' + (st.singleControl ? ' checked' : '') + '><span class="switch44-track" aria-hidden="true"></span><span>제어권은 로봇마다 한 사람만(동시 제어 금지)</span></label>'
    };
    var body = '<div class="card"><div class="row g-0"><div class="col-12 col-md-3 border-end"><div class="card-body"><h4 class="subheader">설정</h4><div class="list-group list-group-transparent" role="tablist" aria-orientation="vertical">' +
      secs.map(function (s) { var on = setUI.sec === s[0]; return '<button type="button" class="list-group-item list-group-item-action d-flex align-items-center' + (on ? ' active' : '') + '" role="tab" aria-selected="' + on + '" data-sec="' + s[0] + '">' + s[1] + '</button>'; }).join('') +
      '</div></div></div><div class="col-12 col-md-9 d-flex flex-column"><div class="card-body">' + forms[setUI.sec] + '</div>' +
      '<div class="card-footer bg-transparent mt-auto"><div class="btn-list justify-content-end"><button type="button" class="btn" data-cancel>취소</button><button type="button" class="btn btn-primary" data-save>저장</button></div></div></div></div></div>';
    function collect(el) {
      var v = function (id) { var n = el.querySelector('#' + id); return n ? n : null; }, patch = {};
      [['s-co', 'company'], ['s-biz', 'biz'], ['s-mail', 'contactEmail'], ['s-proto', 'proto']].forEach(function (k) { var n = v(k[0]); if (n) patch[k[1]] = n.value.trim(); });
      [['s-wind', 'wind'], ['s-gust', 'gust'], ['s-bat', 'battery'], ['s-temp', 'motorTemp'], ['s-int', 'interval'], ['s-lease', 'lease']].forEach(function (k) { var n = v(k[0]); if (n && n.value !== '') patch[k[1]] = +n.value; });
      var sw = v('s-single'); if (sw) patch.singleControl = sw.checked;
      return patch;
    }
    return {
      pretitle: '관리', title: '시스템 설정',
      actions: '<button type="button" class="btn btn-primary" data-testid="page-primary-action" data-save>' + icon('check') + '저장</button>',
      body: body,
      mount: function (el) {
        el.addEventListener('click', function (e) {
          var s = e.target.closest('[data-sec]'); if (s) { setUI.sec = s.dataset.sec; APP.render(); var f = document.querySelector('[data-sec="' + setUI.sec + '"]'); if (f) f.focus(); return; }
          if (e.target.closest('[data-save]')) { api.saveSettings(collect(el)).then(function () { ui.toast('설정을 저장했습니다'); }); return; }
          if (e.target.closest('[data-cancel]')) { APP.render(); ui.toast('변경을 취소했습니다', 'info'); return; }
          if (e.target.closest('[data-change-mail]')) {
            var mi = el.querySelector('#s-mail'), val = mi.value.trim(), ok = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val);
            mi.classList.toggle('is-invalid', !ok); el.querySelector('[data-err=mail]').textContent = ok ? '' : '이메일 형식을 확인해 주세요';
            if (!ok) { mi.focus(); return; }
            api.saveSettings({ contactEmail: val }).then(function () { ui.toast('대표 연락처를 바꿨습니다: ' + val); });
            return;
          }
          if (e.target.closest('[data-template]')) {
            ui.modal({
              title: '보고서 서식 편집', status: 'primary',
              body: '<div class="mb-3"><label class="form-label" for="tp-h">머리말</label><input class="form-control" id="tp-h" value="' + esc(tp.header) + '"><div class="field-error" data-err="h"></div></div>' +
                '<fieldset><legend class="form-label">서명란(3칸)</legend><div class="row g-2">' + [tp.sign1, tp.sign2, tp.sign3].map(function (v, i) { return '<div class="col-4"><input class="form-control" id="tp-s' + (i + 1) + '" value="' + esc(v) + '" aria-label="서명란 ' + (i + 1) + '"></div>'; }).join('') + '</div></fieldset>',
              footer: '<button type="button" class="btn me-auto" data-close>취소</button><button type="button" class="btn btn-primary" data-ok data-testid="template-save">' + icon('check') + '서식 저장</button>',
              onMount: function (m) {
                m.querySelector('[data-ok]').addEventListener('click', function () {
                  var h = ui.require(m, '#tp-h', 'h', '머리말을 입력해 주세요'); if (!h) { m.querySelector('#tp-h').focus(); return; }
                  api.saveSettings({ template: { header: h, sign1: m.querySelector('#tp-s1').value.trim() || '작성', sign2: m.querySelector('#tp-s2').value.trim() || '검토', sign3: m.querySelector('#tp-s3').value.trim() || '확인' } }).then(function () { ui.closeModal(); APP.render(); ui.toast('보고서 서식을 저장했습니다'); });
                });
              }
            });
          }
        });
      }
    };
  };

  /* ================= 관리 현황 ================= */
  V.adminOverview = function () {
    var users = api.getUsers(), counts = api.getRoleCounts(users), total = users.length;
    var robots = api.getRobots(), blds = api.getBuildings(), cust = api.getCustomers(), st = api.getSettings();
    var max = Math.max.apply(null, counts.map(function (c) { return c[1]; }));
    var stat = function (label, val, sub, ic, href, tid) { return '<div class="col-6 col-lg-3"><a class="card card-sm card-link card-link-pop" href="' + href + '" data-testid="' + tid + '"><div class="card-body"><div class="row align-items-center"><div class="col-auto"><span class="bg-primary text-white avatar">' + icon(ic) + '</span></div><div class="col min-w-0"><div class="subheader">' + label + '</div><div class="h2 m-0">' + val + '</div><div class="text-secondary small text-truncate">' + sub + '</div></div></div></div></a></div>'; };
    var invited = users.filter(function (u) { return u.invited; }).length;
    var online = robots.filter(function (r) { return r.status !== 'offline'; }).length;
    var logs = api.getAppLog().slice(0, 6);
    var cmds = api.getCommandLog().slice(0, 4);
    var body = '<div class="row row-cards">' +
      stat('사용자', total + '명', '초대 대기 ' + invited + '명 · 역할 ' + counts.length + '종', 'users', '#/admin/users', 'ov-users') +
      stat('로봇', robots.length + '대', '통신 중 ' + online + '대 · 오류 ' + robots.filter(function (r) { return r.status === 'error'; }).length + '대', 'robot', '#/admin/assets', 'ov-robots') +
      stat('건물', blds.length + '곳', '외벽 ' + ui.num(blds.reduce(function (a, b) { return a + b.area; }, 0)) + '㎡', 'building-skyscraper', '#/admin/assets', 'ov-buildings') +
      stat('고객', cust.length + '곳', '프로젝트 ' + api.getProjects().length + '건', 'briefcase', '#/admin/assets', 'ov-customers') +
      '<div class="col-lg-4"><div class="card h-100"><div class="card-header"><h3 class="card-title">권한별 분포</h3><div class="card-actions"><a href="#/admin/users" class="link-44">사용자·권한</a></div></div><table class="table table-sm table-borderless mb-0"><thead><tr><th>역할</th><th class="text-end">인원</th></tr></thead><tbody>' +
      counts.map(function (c) { return '<tr><td><div class="progressbg"><div class="progress progress-3 progressbg-progress"><div class="progress-bar bg-primary-lt" style="width:' + (c[1] / max * 100) + '%" role="progressbar" aria-label="' + c[0] + ' ' + c[1] + '명"></div></div><div class="progressbg-text">' + c[0] + '</div></div></td><td class="w-1 fw-bold text-end">' + c[1] + '명</td></tr>'; }).join('') +
      '</tbody></table><div class="card-footer text-secondary">로봇 제어 가능 ' + users.filter(function (u) { return u.control; }).length + '명 / 등록 계정 ' + users.length + '명</div></div></div>' +
      '<div class="col-lg-8"><div class="card h-100"><div class="card-header"><h3 class="card-title">최근 운영 로그</h3><div class="card-actions"><a href="#/admin/logs" class="link-44">운영 로그 전체</a></div></div><div class="list-group list-group-flush">' +
      logs.map(function (l) { var c = { ERROR: 'red', WARNING: 'yellow', INFO: 'green', DEBUG: 'secondary' }[l[1]]; return '<div class="list-group-item"><div class="row align-items-center g-2"><div class="col-auto"><span class="badge bg-' + c + '-lt" style="min-width:5.5rem">' + l[1] + '</span></div><div class="col text-truncate">' + esc(l[3]) + '</div><div class="col-auto text-secondary small tabular">' + l[0].slice(11, 16) + ' · ' + esc(l[2]) + '</div></div></div>'; }).join('') +
      '</div></div></div>' +
      '<div class="col-lg-6"><div class="card h-100"><div class="card-header"><h3 class="card-title">시스템 설정 요약</h3><div class="card-actions"><a href="#/admin/settings" class="link-44">시스템 설정</a></div></div><div class="card-body">' +
      '<dl class="row mb-0">' + [['회사', esc(st.company)], ['대표 연락처', esc(st.contactEmail)], ['풍속 · 돌풍 경고', st.wind + ' · ' + st.gust + ' m/s'], ['배터리 경고', st.battery + '%'], ['모터 온도 정지', st.motorTemp + '℃'], ['상태 수신 주기', st.interval + '초'], ['제어권 자동 만료', st.lease + '분 · ' + (st.singleControl ? '한 사람만' : '동시 허용')], ['통신 방식', esc(st.proto)], ['보고서 머리말', esc(st.template.header)]].map(function (r) { return '<dt class="col-5 fw-normal text-secondary">' + r[0] + '</dt><dd class="col-7">' + r[1] + '</dd>'; }).join('') + '</dl></div></div></div>' +
      '<div class="col-lg-6"><div class="card h-100"><div class="card-header"><h3 class="card-title">최근 제어 명령</h3><div class="card-actions"><a href="#/control/SR-03" class="link-44">원격 제어</a></div></div><div class="list-group list-group-flush">' +
      cmds.map(function (c) { return '<div class="list-group-item"><div class="d-flex align-items-center gap-2"><span class="fw-medium">' + c.robot + '</span><span>' + esc(c.label) + '</span><span class="ms-auto text-secondary small tabular">' + c.t + ' · ' + esc(c.user) + '</span></div></div>'; }).join('') +
      '</div><div class="card-body border-top"><div class="subheader mb-2">관리 화면 바로 가기</div><div class="btn-list"><a href="#/admin/users" class="btn">' + icon('users') + '사용자·권한</a><a href="#/admin/assets" class="btn">' + icon('building-skyscraper') + '로봇·건물·고객</a><a href="#/admin/logs" class="btn">' + icon('list-details') + '운영 로그</a><a href="#/admin/settings" class="btn">' + icon('settings') + '시스템 설정</a></div></div></div></div>' +
      '</div>';
    return {
      pretitle: '관리', title: '관리 현황', subtitle: '사용자·자산·로그·설정을 한눈에 봅니다 · 기준 2026-12-07',
      actions: '<a href="#/admin/users" class="btn btn-primary" data-testid="page-primary-action">' + icon('users') + '사용자·권한 관리</a>',
      body: body
    };
  };
})(window);
