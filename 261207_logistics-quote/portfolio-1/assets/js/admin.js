/* 온길 바로견적 관리 — 사내 직원 화면. 고객 화면과 같은 localStorage 키를 읽고 쓴다. */
(function () {
  'use strict';
  var O = window.Ongil, U = window.UI, A = window.Art, esc = U.esc;
  var st = O.load();
  var app = document.getElementById('app');
  function save() { O.save(st); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function mdw(iso) { var d = new Date(iso + 'T00:00:00'); return O.md(iso) + '(' + WD[d.getDay()] + ')'; }
  function modeLabel(m) { return m === 'fcl' ? 'FCL' : m === 'lcl' ? 'LCL' : '국내 내륙'; }
  var ST_TONE = { '신규': 'new', '검토 중': 'wait', '견적 발송': 'ok', '의뢰 확정': 'info', '종료': 'off' };
  var STATUSES = ['신규', '검토 중', '견적 발송', '의뢰 확정', '종료'];
  var OWNERS = ['미지정'].concat(O.STAFF);
  var ME = '정하린';

  var MENU = [
    ['/', '대시보드', 'fi-dashboard'], ['/requests', '견적 요청', 'fi-list'], ['/packing', '패킹리스트 검수', 'fi-sheet'], ['/dispatch', '배차 관리', 'fi-truck'],
    ['/tracking', '화물 추적', 'fi-ship'], ['/rates', '운임표', 'fi-tags'], ['/mails', '메일 발송 기록', 'fi-mail'], ['/users', '사용자 관리', 'fi-users']
  ];
  function k() {
    return {
      req: st.requests.filter(function (r) { return r.date === O.TODAY; }).length,
      sent: st.mails.filter(function (m) { return m.date === O.TODAY; }).length,
      pk: st.packing.filter(function (p) { return p.status === '검수 대기'; }).length,
      wait: st.dispatches.filter(function (d) { return d.status === '배차 대기'; }).length
    };
  }
  function crumb(items) {
    return '<nav class="a-crumb" aria-label="현재 위치">' + items.map(function (c, i) { return (i ? '<span aria-hidden="true">/</span>' : '') + (c[1] ? '<a href="' + c[1] + '">' + c[0] + '</a>' : '<span aria-current="page">' + c[0] + '</span>'); }).join('') + '</nav>';
  }
  function head(title, lead, right) {
    return '<div class="a-head"><h1 class="page-title" data-testid="page-title" tabindex="-1">' + title + '</h1>' + (lead ? '<span class="lead">' + lead + '</span>' : '') + '<span class="grow"></span>' + (right || '') + '</div>';
  }
  function foot() { return '<footer class="admin-foot" data-testid="admin-footer"><span><b>시연용 프로토타입 · 샘플 데이터</b> · © 2026 온길로지스(가상)</span><span>아이콘 Uicons by Flaticon · 고객센터 1588-0000(가상)</span></footer>'; }
  function badge(s, tone) { return '<span class="badge" data-tone="' + (tone || ST_TONE[s] || 'off') + '">' + esc(s) + '</span>'; }
  function route2(r) { return O.pname(r.origin).replace(/\(.*\)/, '') + ' → ' + O.pname(r.dest).replace(/\(.*\)/, ''); }
  function shortRoute(a, b) { return O.pshort(a) + ' → ' + O.pshort(b); }

  /* ---------- 대시보드 ---------- */
  var chartTab = 'req';
  function viewDashboard() {
    var n = k();
    var recent = st.requests.slice(0, 6);
    var weeks = ['10.19', '10.26', '11.02', '11.09', '11.16', '11.23', '11.30', '12.07'];
    var reqData = [62, 71, 68, 80, 77, 85, 92, 60 + n.req - 18], sentData = [51, 60, 57, 66, 69, 72, 81, 45 + n.sent - 15];
    var data = chartTab === 'req' ? reqData : sentData, max = 100;
    var bars = data.map(function (v, i) {
      var x = 56 + i * 86, h = Math.round(v / max * 210);
      return '<rect x="' + x + '" y="' + (240 - h) + '" width="44" height="' + h + '" fill="#2075BD" rx="2"><title>' + weeks[i] + ' 주 ' + v + '건</title></rect><text x="' + (x + 22) + '" y="' + (232 - h) + '" text-anchor="middle" style="fill:#232537">' + v + '</text>' +
        '<text x="' + (x + 22) + '" y="260" text-anchor="middle">' + weeks[i] + (i === 7 ? ' (이번 주)' : '') + '</text>';
    }).join('');
    var grid = [0, 25, 50, 75, 100].map(function (v) { var y = 240 - v / max * 210; return '<line x1="44" x2="740" y1="' + y + '" y2="' + y + '" stroke="#EEF0F0"/><text x="36" y="' + (y + 4) + '" text-anchor="end">' + v + '</text>'; }).join('');
    var rankMap = {};
    st.requests.forEach(function (r) { var key = shortRoute(r.origin, r.dest); rankMap[key] = (rankMap[key] || 0) + 1; });
    var rank = Object.keys(rankMap).map(function (k2) { return [k2, rankMap[k2]]; }).sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); }).slice(0, 7);
    function kpi(id, label, value, cap, sub, ft, href, bar) {
      return '<a class="kpi-card" href="' + href + '" data-testid="kpi-card"><div data-testid="' + id + '"><div class="kpi-hd"><span class="kpi-label" data-testid="kpi-label">' + label + '</span></div>' +
        '<div class="kpi-bd"><div class="kpi-cap"><span>' + cap + '</span><i class="fi fi-info" aria-hidden="true"></i></div><div class="kpi-value" data-testid="kpi-value">' + value + '</div>' +
        (bar != null ? '<div class="kpi-bar" aria-hidden="true"><span style="width:' + bar + '%"></span></div>' : '<div class="kpi-sub">' + sub + '</div>') + '</div><div class="kpi-ft">' + ft + '</div></div></a>';
    }
    return '<div data-testid="admin-page-dashboard">' + head('대시보드', mdw(O.TODAY) + ' 기준 · 30초마다 자동 갱신') +
      '<div class="kpis">' +
      kpi('kpi-requests', '오늘 견적 요청', n.req, '즉시 견적 + 수동 등록', '<span>전주 대비 <b class="up">12% ▲</b></span>', '신규(미배정) ' + st.requests.filter(function (r) { return r.date === O.TODAY && r.status === '신규'; }).length + '건', '#/requests') +
      kpi('kpi-sent', '견적서 발송', n.sent, '오늘 자동·재발송', '<span>열람률 <b>' + Math.round(st.mailStats.opened / st.mailStats.month * 100) + '%</b></span>', '이번 달 ' + st.mailStats.month + '건', '#/mails') +
      kpi('kpi-packing', 'AI 인식 확인 필요', n.pk, '신뢰도 80% 미만 칸 포함', '', '평균 신뢰도 91%', '#/packing', Math.min(100, n.pk * 20)) +
      kpi('kpi-dispatch', '배차 대기', n.wait, '화물정보망 요청 전', '<span>배정 중 <b>' + st.dispatches.filter(function (d) { return d.status === '배정 중'; }).length + '</b></span><span>오늘 완료 <b>' + st.dispatches.filter(function (d) { return d.status === '배차 완료' && d.at.indexOf(O.TODAY) === 0; }).length + '</b></span>', '평균 배차 소요 18분', '#/dispatch') +
      '</div>' +
      '<section class="panel"><div class="panel-hd"><div class="tabs" role="tablist" aria-label="차트 지표"><button type="button" class="tab" role="tab" aria-selected="' + (chartTab === 'req') + '" data-act="chart" data-v="req">견적 요청</button>' +
      '<button type="button" class="tab" role="tab" aria-selected="' + (chartTab === 'sent') + '" data-act="chart" data-v="sent">견적서 발송</button></div><span class="grow"></span><span class="muted" style="font-size:13px;color:var(--c-text)">최근 8주 · 주 단위</span></div>' +
      '<div class="panel-bd chart-grid"><div class="chart"><svg viewBox="0 0 760 270" role="img" aria-label="주간 ' + (chartTab === 'req' ? '견적 요청' : '견적서 발송') + ' 막대 차트: ' + data.join(', ') + '">' + grid + bars + '</svg></div>' +
      '<div><h3 style="font-size:14px;font-weight:600;color:var(--c-strong);margin-bottom:8px">구간별 요청 순위 (12월)</h3><ol class="rank">' + rank.map(function (r, i) { return '<li><span class="no">' + (i + 1) + '</span><span>' + esc(r[0]) + '</span><span class="v">' + r[1] + '건</span></li>'; }).join('') + '</ol></div></div></section>' +
      '<section class="panel"><div class="panel-hd"><h2>최근 견적 요청</h2><span class="grow"></span><a class="btn btn-text" href="#/requests">전체 보기 <i class="fi fi-right" aria-hidden="true"></i></a></div>' +
      '<div class="tscroll"><table class="tbl" data-testid="data-table"><thead><tr><th scope="col">요청번호</th><th scope="col">시각</th><th scope="col">고객사</th><th scope="col">구분</th><th scope="col">구간</th><th scope="col" class="r">견적 금액</th><th scope="col">상태</th><th scope="col">담당</th></tr></thead><tbody>' +
      recent.map(function (r) {
        return '<tr class="click" tabindex="0" data-testid="recent-row" data-open="' + r.id + '"><td>' + r.id + '</td><td>' + (r.date === O.TODAY ? r.time : O.md(r.date)) + '</td><td>' + esc(r.company) + '</td><td>' + modeLabel(r.mode) + '</td><td>' + esc(route2(r)) + '</td>' +
          '<td class="r num">' + (r.amount ? O.won(r.amount) : '—') + '</td><td>' + badge(r.status) + '</td><td>' + esc(r.owner) + '</td></tr>';
      }).join('') + '</tbody></table></div></section>' + foot() + '</div>';
  }

  /* ---------- 견적 요청 관리 ---------- */
  var filt = { q: '', mode: '전체', status: '전체', period: '오늘' };
  var hiId = null;
  function reqFiltered() {
    return st.requests.filter(function (r) {
      if (filt.q && r.company.indexOf(filt.q) < 0 && r.id.indexOf(filt.q) < 0) return false;
      if (filt.mode !== '전체' && modeLabel(r.mode) !== filt.mode) return false;
      if (filt.status !== '전체' && r.status !== filt.status) return false;
      if (filt.period === '오늘' && r.date !== O.TODAY) return false;
      return true;
    });
  }
  function sel(id, label, opts, v) {
    return '<div class="f"><label for="' + id + '">' + label + '</label><select id="' + id + '" class="sel">' + opts.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></div>';
  }
  function viewRequests() {
    var list = reqFiltered();
    return '<div data-testid="admin-page-requests">' + crumb([['대시보드', '#/'], ['견적 요청 관리']]) + head('견적 요청 관리', '고객 즉시 견적과 수동 등록 요청을 확인하고 담당자를 정합니다') +
      '<form class="filter-card" data-testid="filter-card" id="filterForm"><div class="f"><label for="fq">고객사</label><input id="fq" class="inp" value="' + esc(filt.q) + '" placeholder="고객사·요청번호"></div>' +
      sel('fmode', '운송 구분', ['전체', 'FCL', 'LCL', '국내 내륙'], filt.mode) + sel('fstatus', '상태', ['전체'].concat(STATUSES), filt.status) + sel('fperiod', '기간', ['오늘', '이번 달'], filt.period) +
      '<div class="acts"><button type="button" class="btn btn-line" data-act="freset">초기화</button><button type="submit" class="btn btn-primary">조회</button></div></form>' +
      '<section class="table-card"><div class="panel-hd"><h2>견적 요청 목록</h2><span class="muted" style="font-size:13px">' + list.length + '건</span><span class="grow"></span>' +
      '<button type="button" class="btn btn-primary" data-act="request-new" data-testid="request-new"><i class="fi fi-plus" aria-hidden="true"></i>수동 견적 등록</button></div>' +
      (list.length ? '<div class="tscroll"><table class="tbl" data-testid="data-table"><thead><tr><th scope="col">요청번호</th><th scope="col">요청 시각</th><th scope="col">고객사</th><th scope="col">구분</th><th scope="col">구간</th><th scope="col">화물</th><th scope="col" class="r">견적 금액</th><th scope="col">상태</th><th scope="col">담당</th></tr></thead><tbody>' +
        list.map(function (r) {
          return '<tr class="click' + (r.id === hiId ? ' is-new' : '') + '" tabindex="0" data-testid="request-row" data-id="' + r.id + '" data-open="' + r.id + '"><td><span class="id">' + r.id + '</span></td><td>' + (r.date === O.TODAY ? '오늘 ' + r.time : O.md(r.date)) + '</td>' +
            '<td>' + esc(r.company) + '<span class="sub">' + esc(r.contact) + (r.channel === '수동 등록' ? ' · 수동 등록' : '') + '</span></td><td>' + modeLabel(r.mode) + '</td><td>' + esc(route2(r)) + '</td><td>' + esc(r.summary) + '</td>' +
            '<td class="r num">' + (r.amount ? O.won(r.amount) : '수동 견적 필요') + '</td><td data-testid="row-status">' + badge(r.status) + '</td><td data-testid="row-owner">' + esc(r.owner) + '</td></tr>';
        }).join('') + '</tbody></table></div>'
        : '<div class="empty"><p>검색 결과가 없습니다</p><button type="button" class="btn btn-outline" data-act="freset">조건 초기화</button></div>') + '</section>' + foot() + '</div>';
  }
  function openRequest(id) {
    var r = st.requests.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    var q = r.quoteId ? st.quotes.filter(function (x) { return x.id === r.quoteId; })[0] : null;
    var pk = r.packing || (st.packing.filter(function (p) { return p.reqId === r.id; })[0] || {}).rows && { rows: st.packing.filter(function (p) { return p.reqId === r.id; })[0].rows, file: st.packing.filter(function (p) { return p.reqId === r.id; })[0].file };
    var pkHtml = '';
    if (pk && pk.rows) {
      pkHtml = '<h3>AI 인식 표 <small style="font-weight:400;color:var(--c-text)">' + esc(pk.file || '') + '</small></h3><table class="mini-tbl"><thead><tr><th>품목</th><th>수량</th><th>치수(cm)</th><th>중량(kg/개)</th></tr></thead><tbody>' +
        pk.rows.map(function (row, i) {
          var read = pk.read && pk.read[i], fixed = read && (read.weight !== row.weight || read.height !== row.height);
          var flag = row.conf && Object.keys(row.conf).some(function (kk) { return kk !== 'all' && row.conf[kk] < 80; });
          return '<tr><td>' + esc(row.name) + (fixed ? ' <span class="fixmark"><i class="fi fi-check" aria-hidden="true"></i> 고객 수정</span>' : flag ? ' <span class="fixmark" style="color:var(--c-warn)"><i class="fi fi-warn" aria-hidden="true"></i> 확인 필요</span>' : '') + '</td><td>' + row.qty + '</td><td>' + row.length + '×' + row.width + '×' + row.height + '</td><td>' + row.weight + '</td></tr>';
        }).join('') + '</tbody></table>' + (pk.fixed ? '<p class="muted" style="font-size:13px;margin-top:6px">고객이 AI 인식 값 ' + pk.fixed + '칸을 고쳐 적용했습니다.</p>' : '');
    }
    var qHtml = q ? '<h3>즉시 견적 내역 <small style="font-weight:400;color:var(--c-text)">' + q.id + '</small></h3><table class="mini-tbl"><tbody>' + q.options.map(function (o, i) {
      return '<tr><td>' + esc(o.name) + (q.chosen === i ? ' <span class="fixmark"><i class="fi fi-check" aria-hidden="true"></i> 견적서 발송</span>' : '') + '</td><td>' + esc(o.days) + '</td><td class="r num" style="text-align:right">' + O.won(o.total) + '</td></tr>'; }).join('') + '</tbody></table>'
      : '<h3>견적</h3><p>' + (r.amount ? '견적 금액 <b>' + O.won(r.amount) + '</b> (부가세 별도)' : '즉시 견적을 만들 수 없는 요청입니다. 담당자가 수동 견적을 작성해 주세요.') + '</p>';
    var m = U.openModal('<div class="modal drawer" data-testid="request-drawer"><div class="modal-hd"><div><h2>' + r.id + ' · ' + esc(r.company) + '</h2><p class="sub">' + (r.date === O.TODAY ? '오늘 ' + r.time : mdw(r.date)) + ' · ' + esc(r.channel) + '</p></div><button type="button" class="icon-btn" data-close aria-label="닫기"><i class="fi fi-x" aria-hidden="true"></i></button></div>' +
      '<div class="modal-bd"><h3>요청 정보</h3><dl class="kv" style="display:grid;grid-template-columns:96px 1fr;gap:6px 12px;font-size:14px"><dt style="color:var(--c-text)">고객 담당자</dt><dd style="margin:0">' + esc(r.contact) + '</dd>' +
      '<dt style="color:var(--c-text)">운송 구분</dt><dd style="margin:0">' + modeLabel(r.mode) + '</dd><dt style="color:var(--c-text)">구간</dt><dd style="margin:0">' + esc(O.pname(r.origin)) + ' → ' + esc(O.pname(r.dest)) + '</dd>' +
      '<dt style="color:var(--c-text)">화물</dt><dd style="margin:0">' + esc(r.summary) + '</dd></dl>' + pkHtml + qHtml +
      '<h3>처리</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><div class="field"><label class="lab" for="rStatus">상태</label><select id="rStatus" class="sel" data-testid="req-status">' + STATUSES.map(function (s) { return '<option' + (s === r.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label class="lab" for="rOwner">담당자</label><select id="rOwner" class="sel" data-testid="req-owner">' + OWNERS.map(function (s) { return '<option' + (s === r.owner ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="field fld-gap" style="margin-top:12px"><label class="lab" for="rMemo">메모</label><textarea id="rMemo" class="txa" data-testid="req-memo" placeholder="고객 통화 내용, 수동 견적 근거 등">' + esc(r.memo) + '</textarea></div></div>' +
      '<div class="modal-ft"><button type="button" class="btn btn-line" data-close>닫기</button><button type="button" class="btn btn-primary" data-testid="req-save" data-act="req-save">저장</button></div></div>',
      { drawer: true, beforeClose: function () {
        if (dirty()) { U.confirm({ title: '저장하지 않은 변경이 있습니다', body: '바꾼 상태·담당자·메모를 저장하지 않고 닫을까요?', ok: '저장하지 않고 닫기', cancel: '계속 편집', danger: true, onOk: function () { m.close(true); } }); return false; }
        return true; } });
    var el = m.el;
    function dirty() { return $('#rStatus', el).value !== r.status || $('#rOwner', el).value !== r.owner || $('#rMemo', el).value !== r.memo; }
    $('[data-act=req-save]', el).addEventListener('click', function () {
      r.status = $('#rStatus', el).value; r.owner = $('#rOwner', el).value; r.memo = $('#rMemo', el).value; save();
      hiId = r.id; m.close(true); render(true); U.toast('저장했습니다 · ' + r.id + ' ' + r.status + ' · 담당 ' + r.owner);
    });
  }
  function openRequestNew() {
    var places = O.PLACES;
    var opt = function (v) { return places.map(function (p) { return '<option value="' + p.code + '"' + (p.code === v ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join(''); };
    var m = U.openModal('<div class="modal" data-testid="request-form" style="width:min(640px,100%)"><div class="modal-hd"><h2>수동 견적 등록</h2><button type="button" class="icon-btn" data-close aria-label="닫기"><i class="fi fi-x" aria-hidden="true"></i></button></div>' +
      '<div class="modal-bd"><div class="form-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:12px 16px">' +
      '<div class="field"><label class="lab" for="nCo">고객사</label><select id="nCo" class="sel">' + O.CUSTOMERS.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label class="lab" for="nContact">고객 담당자</label><input id="nContact" class="inp" placeholder="이름"></div>' +
      '<div class="field"><label class="lab" for="nMode">운송 구분</label><select id="nMode" class="sel"><option value="fcl">FCL</option><option value="lcl">LCL</option><option value="inland">국내 내륙</option></select></div>' +
      '<div class="field"><label class="lab" for="nOwner">담당</label><select id="nOwner" class="sel">' + OWNERS.map(function (o) { return '<option' + (o === ME ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label class="lab" for="nFrom">출발지</label><select id="nFrom" class="sel">' + opt('CNSZX') + '</select></div>' +
      '<div class="field"><label class="lab" for="nTo">도착지</label><select id="nTo" class="sel">' + opt('KRPUS') + '</select></div>' +
      '<div class="field"><label class="lab" for="nCargo">화물</label><input id="nCargo" class="inp" placeholder="예: 1 × 40\' 컨테이너"></div>' +
      '<div class="field"><label class="lab" for="nAmt">견적 금액 <small>(원, 부가세 별도)</small></label><input id="nAmt" class="inp" inputmode="numeric" placeholder="예: 1250000"></div></div>' +
      '<p class="field-err" id="nErr" role="alert"></p></div><div class="modal-ft"><button type="button" class="btn btn-line" data-close>취소</button><button type="button" class="btn btn-primary" data-act="nsave" data-testid="request-save">등록</button></div></div>');
    $('[data-act=nsave]', m.el).addEventListener('click', function () {
      var el = m.el, contact = $('#nContact', el).value.trim(), cargo = $('#nCargo', el).value.trim(), amt = +$('#nAmt', el).value.replace(/[^\d]/g, '');
      if (!contact || !cargo || !amt) { $('#nErr', el).textContent = '고객 담당자·화물·견적 금액을 모두 입력해 주세요'; return; }
      if ($('#nFrom', el).value === $('#nTo', el).value) { $('#nErr', el).textContent = '출발지와 도착지가 같습니다'; return; }
      var r = { id: O.nextId(st.requests, 'R-2612-'), company: $('#nCo', el).value, contact: contact, mode: $('#nMode', el).value, origin: $('#nFrom', el).value, dest: $('#nTo', el).value, summary: cargo,
        status: '검토 중', owner: $('#nOwner', el).value, date: O.TODAY, time: O.nowHM(), amount: amt, channel: '수동 등록', memo: '', quoteId: '' };
      st.requests.unshift(r); save(); hiId = r.id; m.close(true); filt = { q: '', mode: '전체', status: '전체', period: '오늘' }; render(true); U.toast('수동 견적을 등록했습니다 · ' + r.id);
    });
  }

  /* ---------- 패킹리스트 검수 ---------- */
  function viewPacking() {
    var pend = st.packing.filter(function (p) { return p.status === '검수 대기'; });
    return '<div data-testid="admin-page-packing">' + crumb([['대시보드', '#/'], ['패킹리스트 검수']]) + head('패킹리스트 AI 인식 검수', 'AI가 확실하지 않은 칸(신뢰도 80% 미만)을 원본과 비교해 확인합니다') +
      (pend.length ? '<div class="cards-3">' + pend.map(function (p) {
        return '<article class="card pcard" data-testid="packing-card" data-id="' + p.id + '"><div class="fn"><i class="fi fi-sheet" aria-hidden="true"></i>' + esc(p.file) + '</div><div class="muted" style="font-size:13px">' + esc(p.company) + ' · ' + p.reqId + ' · ' + p.at + '</div>' +
          '<span class="warn"><i class="fi fi-warn" aria-hidden="true"></i>확인 필요 ' + p.flags + '칸 · 평균 신뢰도 ' + p.conf + '%</span><p style="font-size:13px">' + p.rows.length + '품목 · ' + p.rows.reduce(function (s, r) { return s + r.qty; }, 0) + '개</p>' +
          '<button type="button" class="btn btn-outline" data-act="pk-open" data-id="' + p.id + '">검수하기</button></article>'; }).join('') + '</div>'
        : '<div class="card empty"><div class="art" style="position:relative">' + A.packingDocs() + '</div><p>검수할 패킹리스트가 없습니다</p><p class="muted">새 패킹리스트가 올라오면 여기에 표시됩니다.</p></div>') +
      '<section class="table-card"><div class="panel-hd"><h2>최근 검수 이력</h2></div><div class="tscroll"><table class="tbl"><thead><tr><th scope="col">파일</th><th scope="col">고객사</th><th scope="col">검수 시각</th><th scope="col">검수자</th><th scope="col">고친 칸</th></tr></thead><tbody>' +
      st.packingHistory.map(function (h) { return '<tr><td>' + esc(h.file) + '</td><td>' + esc(h.company) + '</td><td>' + h.at + '</td><td>' + esc(h.by) + '</td><td>' + h.fixed + '칸</td></tr>'; }).join('') + '</tbody></table></div></section>' + foot() + '</div>';
  }
  var PCOL = [['name', '품목'], ['qty', '수량'], ['length', '가로'], ['width', '세로'], ['height', '높이'], ['weight', '중량(kg/개)']];
  function openPackingReview(id) {
    var p = st.packing.filter(function (x) { return x.id === id; })[0];
    var work = JSON.parse(JSON.stringify(p.rows));
    var truth = p.id === 'P-1203' ? O.SAMPLE_PACKING.truth : null;
    var src = '<div class="ai-src" style="border:1px solid var(--c-border);border-radius:4px;background:#FAFAFA;padding:10px;font-size:12px"><b style="display:block;margin-bottom:6px;color:var(--c-title)"><i class="fi fi-sheet" aria-hidden="true"></i> 원본 문서 (샘플)</b><table class="mini-tbl pk-src-tbl" style="background:#fff"><thead><tr><th>Description</th><th>Q\'TY</th><th>L×W×H</th><th>G.W</th></tr></thead><tbody>' +
      p.rows.map(function (r, i) { var t = truth ? truth[i] : r; var c = r.conf || {};
        var fix = function (key, v) { return c[key] < 80 ? '<mark style="background:#FFE58A">' + (key === 'qty' && !truth ? 40 : key === 'length' && !truth ? 35 : v) + '</mark>' : v; };
        return '<tr><td>' + esc(t.name) + '</td><td>' + fix('qty', t.qty) + '</td><td>' + fix('length', t.length) + '×' + t.width + '×' + fix('height', t.height) + '</td><td>' + fix('weight', t.weight) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    var m = U.openModal('<div class="modal wide" data-testid="packing-review"><div class="modal-hd"><div><h2>' + esc(p.file) + '</h2><p class="sub">' + esc(p.company) + ' · ' + p.reqId + ' · 확인 필요 ' + p.flags + '칸</p></div><button type="button" class="icon-btn" data-close aria-label="닫기"><i class="fi fi-x" aria-hidden="true"></i></button></div>' +
      '<div class="modal-bd"><div style="display:grid;grid-template-columns:minmax(0,320px) minmax(0,1fr);gap:16px" class="pk-split">' + src + '<div style="overflow-x:auto"><table class="mini-tbl"><thead><tr>' + PCOL.map(function (c) { return '<th scope="col">' + c[1] + '</th>'; }).join('') + '</tr></thead><tbody>' +
      work.map(function (r, i) { return '<tr>' + PCOL.map(function (c) { var low = r.conf && r.conf[c[0]] < 80;
        return '<td><div class="pk-cell"><label class="sr-only" for="pk-' + i + '-' + c[0] + '">' + (i + 1) + '행 ' + c[1] + '</label><input id="pk-' + i + '-' + c[0] + '" class="inp" style="--vh:32px;padding:0 ' + (low ? '22px' : '6px') + ' 0 6px;font-size:13px;min-width:56px' + (low ? ';background-color:#FFF4D6;box-shadow:inset 0 0 0 1px #C9A227' : '') + '" data-r="' + i + '" data-c="' + c[0] + '" value="' + esc(r[c[0]]) + '"' + (low ? ' aria-describedby="pkf-' + i + '-' + c[0] + '"' : '') + '>' +
          (low ? '<i class="fi fi-warn pk-cell-ic" aria-hidden="true"></i>' : '') + '</div></td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table>' +
      '<ul class="pk-flags">' + work.map(function (r, i) { return PCOL.filter(function (c) { return r.conf && r.conf[c[0]] < 80; }).map(function (c) {
        return '<li id="pkf-' + i + '-' + c[0] + '" class="ai-flag"><i class="fi fi-warn" aria-hidden="true"></i>' + (i + 1) + '행 ' + c[1] + ' · 확인 필요 ' + r.conf[c[0]] + '%</li>'; }).join(''); }).join('') + '</ul>' +
      '</div></div></div><div class="modal-ft"><span class="grow muted">고친 값은 고객 견적 요청에도 반영됩니다.</span><button type="button" class="btn btn-line" data-close>닫기</button><button type="button" class="btn btn-primary" data-act="pk-done" data-testid="packing-review-done"><i class="fi fi-check" aria-hidden="true"></i>검수 완료</button></div></div>');
    var fixedN = 0;
    m.el.addEventListener('input', function (e) { var i = e.target.getAttribute('data-r'); if (i == null) return; work[i][e.target.getAttribute('data-c')] = e.target.value; var f = document.getElementById('pkf-' + i + '-' + e.target.getAttribute('data-c')); if (f && !f.dataset.done) { f.dataset.done = 1; fixedN++; f.classList.add('done'); f.innerHTML = '<i class="fi fi-check" aria-hidden="true"></i>' + f.textContent.split(' · ')[0] + ' · 수정됨'; var ic = e.target.parentNode.querySelector('.pk-cell-ic'); if (ic) { ic.className = 'fi fi-check pk-cell-ic done'; } } });
    $('[data-act=pk-done]', m.el).addEventListener('click', function () {
      p.status = '검수 완료'; p.rows = work; st.packingHistory.unshift({ file: p.file, company: p.company, at: '12.07 ' + O.nowHM(), by: ME, fixed: fixedN });
      save(); m.close(true); render(true); U.toast('검수를 완료했습니다 · ' + p.file);
    });
  }

  /* ---------- 배차 관리 ---------- */
  var dTab = '배차 대기';
  var DRIVERS = [['이○수', '경기12사3456', '08:30'], ['김○태', '경기94아1172', '09:10'], ['박○민', '인천81자4420', '10:05'], ['정○호', '경기87바3301', '07:50']];
  function viewDispatch() {
    var tabs = ['배차 대기', '배정 중', '배차 완료'];
    var list = st.dispatches.filter(function (d) { return d.status === dTab; });
    return '<div data-testid="admin-page-dispatch">' + crumb([['대시보드', '#/'], ['배차 관리']]) + head('배차 관리', '화물정보망(화물맨·전국24시콜)으로 차량을 찾고, 확정되면 기사에게 문자를 보냅니다') +
      '<section class="table-card" style="margin-top:0"><div class="panel-hd"><div class="tabs" role="tablist" aria-label="배차 상태">' + tabs.map(function (t) {
        return '<button type="button" class="tab" role="tab" aria-selected="' + (dTab === t) + '" data-act="dtab" data-v="' + t + '">' + t + ' <span class="cnt">' + st.dispatches.filter(function (d) { return d.status === t; }).length + '</span></button>'; }).join('') + '</div></div>' +
      (list.length ? '<div class="tscroll"><table class="tbl" data-testid="data-table"><thead><tr><th scope="col">의뢰번호</th><th scope="col">고객사</th><th scope="col">상차 → 하차</th><th scope="col">차량</th><th scope="col">상차 일시</th><th scope="col">' + (dTab === '배차 완료' ? '기사 · 차량번호' : '상태') + '</th><th scope="col"><span class="sr-only">작업</span></th></tr></thead><tbody>' +
        list.map(function (d) {
          return '<tr data-testid="dispatch-row" data-id="' + d.id + '"><td>' + d.id + '</td><td>' + esc(d.company) + '</td><td>' + esc(O.pshort(d.from)) + ' → ' + esc(O.pshort(d.to)) + '</td><td>' + d.ton + '톤 ' + esc(d.body) + (d.qty > 1 ? ' × ' + d.qty : '') + '</td>' +
            '<td>' + mdw(d.at.slice(0, 10)) + ' ' + d.at.slice(11) + '</td><td>' + (d.status === '배차 완료' ? esc(d.driver) + ' · ' + esc(d.plate) + '<span class="sub">' + esc(d.net) + ' · ' + esc(d.sms) + '</span>' : badge(d.status, d.status === '배정 중' ? 'new' : 'wait')) + '</td>' +
            '<td style="text-align:right">' + (d.status === '배차 대기' ? '<button type="button" class="btn btn-primary btn-sm" data-act="assign" data-id="' + d.id + '" data-testid="dispatch-assign">차량 배정</button>' : d.status === '배정 중' ? '<button type="button" class="btn btn-outline btn-sm" data-act="assign" data-id="' + d.id + '">응답 확인</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>'
        : '<div class="empty"><div class="art" style="position:relative">' + A.dispatchTruck() + '</div><p>' + dTab + ' 의뢰가 없습니다</p></div>') + '</section>' + foot() + '</div>';
  }
  function openAssign(id) {
    var d = st.dispatches.filter(function (x) { return x.id === id; })[0];
    var s = { net: d.net === '전국24시콜' ? '24call' : 'hwamulman', phase: d.status === '배정 중' ? 'resp' : 'pick', tries: {} };
    var idx = (+d.id.slice(-2)) % DRIVERS.length, drv = d.company === '(주)새봄리빙' ? DRIVERS[0] : DRIVERS[idx];
    var fare = O.calcQuote(st, d.from, d.to, { mode: 'inland', ton: d.ton, body: d.body, qty: d.qty || 1 })[0].total;
    var NET = { hwamulman: '화물맨', '24call': '전국24시콜' };
    var m = U.openModal('<div class="modal" data-testid="assign-modal" style="width:min(620px,100%)"><div class="modal-hd"><div><h2>차량 배정 · ' + d.id + '</h2><p class="sub">' + esc(d.company) + ' · ' + esc(O.pname(d.from)) + ' → ' + esc(O.pname(d.to)) + ' · ' + d.ton + '톤 ' + esc(d.body) + ' · 상차 ' + mdw(d.at.slice(0, 10)) + ' ' + d.at.slice(11) + '</p></div>' +
      '<button type="button" class="icon-btn" data-close aria-label="닫기"><i class="fi fi-x" aria-hidden="true"></i></button></div><div class="modal-bd" id="asBd"></div><div class="modal-ft" id="asFt"></div></div>');
    var el = m.el;
    function draw() {
      var bd = '', ft = '';
      var nets = '<div class="netpick" role="radiogroup" aria-label="화물정보망">' + ['hwamulman', '24call'].map(function (n) {
        return '<button type="button" class="opt" role="radio" aria-checked="' + (s.net === n) + '" data-testid="assign-network" data-net="' + n + '"><b><i class="fi fi-check ck" aria-hidden="true"></i>' + NET[n] + '</b><span>' + (n === 'hwamulman' ? '평균 응답 3분 · 수도권 차량 많음' : '평균 응답 5분 · 장거리 차량 많음') + '</span></button>'; }).join('') + '</div>';
      if (s.phase === 'pick') {
        bd = '<p style="margin-bottom:12px">배차 요청을 보낼 화물정보망을 고르세요. 예상 운임 <b class="num">' + O.won(fare) + '</b>(부가세 별도)으로 요청합니다.</p>' + nets;
        ft = '<button type="button" class="btn btn-line" data-close>취소</button><button type="button" class="btn btn-primary" data-act="as-req" data-testid="assign-request"><i class="fi fi-send" aria-hidden="true"></i>배차 요청 보내기</button>';
      } else if (s.phase === 'wait') {
        bd = '<p style="display:flex;gap:8px;align-items:center" role="status"><span class="spinner" aria-hidden="true"></span>' + NET[s.net] + '에 배차 요청을 보냈습니다. 기사 응답을 기다리고 있습니다.</p>';
        ft = '<button type="button" class="btn btn-line" data-close>닫기</button>';
      } else if (s.phase === 'none') {
        bd = nets + '<div class="resp none" role="alert"><b><i class="fi fi-warn" aria-hidden="true"></i> 3분 안에 응답한 기사가 없습니다</b><p style="margin-top:4px">' + NET[s.net] + ' 요청이 만료되었습니다. 다시 요청하거나 다른 화물정보망을 골라 주세요.</p></div>';
        ft = '<button type="button" class="btn btn-line" data-act="as-other">다른 화물정보망</button><button type="button" class="btn btn-primary" data-act="as-req" data-testid="assign-request">다시 요청</button>';
      } else if (s.phase === 'resp') {
        bd = '<div class="resp" data-testid="assign-response"><b><i class="fi fi-check" aria-hidden="true"></i> ' + NET[s.net] + ' 응답 · 기사 1명이 수락했습니다</b><dl class="kv" style="margin-top:8px"><dt>기사</dt><dd>' + drv[0] + '</dd><dt>차량번호</dt><dd>' + drv[1] + '</dd><dt>차량</dt><dd>' + d.ton + '톤 ' + esc(d.body) + '</dd>' +
          '<dt>상차지 도착</dt><dd>' + mdw(d.at.slice(0, 10)) + ' ' + drv[2] + ' 예정</dd><dt>운임</dt><dd class="num">' + O.won(fare) + '</dd></dl></div>';
        ft = '<button type="button" class="btn btn-line" data-act="as-reject">다른 기사 찾기</button><button type="button" class="btn btn-primary" data-act="as-confirm" data-testid="assign-confirm-sms">확정하고 기사에게 문자 보내기</button>';
      } else if (s.phase === 'sms') {
        s.text = '[온길로지스] 배차 확정 안내\n' + d.id + ' ' + d.ton + '톤 ' + d.body + '\n상차: ' + O.pname(d.from) + ' ' + O.md(d.at.slice(0, 10)) + ' ' + d.at.slice(11) + '\n하차: ' + O.pname(d.to) + '\n고객: ' + d.company + '\n운임 ' + O.won(fare) + ' / 문의 1588-0000';
        bd = '<p style="margin-bottom:10px">' + drv[0] + ' 기사(' + drv[1] + ')에게 보낼 문자입니다.</p><div class="sms" data-testid="sms-preview">' + esc(s.text) + '</div><p class="muted" style="font-size:13px;margin-top:10px">문자 발송 서비스로 보내고, 고객 배차 의뢰 화면에도 기사 정보가 표시됩니다.</p>';
        ft = '<button type="button" class="btn btn-line" data-act="as-back">이전</button><button type="button" class="btn btn-primary" data-act="as-sms" data-testid="sms-send"><i class="fi fi-send" aria-hidden="true"></i>보내기</button>';
      }
      $('#asBd', el).innerHTML = bd; $('#asFt', el).innerHTML = ft;
    }
    draw();
    el.addEventListener('click', function (e) {
      var n = e.target.closest('[data-net]'); if (n) { s.net = n.getAttribute('data-net'); $$('[data-net]', el).forEach(function (b) { b.setAttribute('aria-checked', String(b === n)); }); return; }
      var a = e.target.closest('[data-act]'); if (!a) return;
      var act = a.getAttribute('data-act');
      if (act === 'as-req') {
        s.phase = 'wait'; d.status = '배정 중'; d.net = NET[s.net]; save(); draw();
        setTimeout(function () {
          if (!document.contains(el)) return;
          var first = !s.tries[s.net]; s.tries[s.net] = true;
          s.phase = s.net === '24call' && first ? 'none' : 'resp'; draw();
          var f = $('#asFt .btn-primary', el); if (f) f.focus();
        }, 1200);
      }
      if (act === 'as-other') { s.net = s.net === '24call' ? 'hwamulman' : '24call'; s.phase = 'pick'; draw(); }
      if (act === 'as-reject') { idx = (idx + 1) % DRIVERS.length; drv = DRIVERS[idx]; s.phase = 'pick'; draw(); }
      if (act === 'as-confirm') { s.phase = 'sms'; draw(); }
      if (act === 'as-back') { s.phase = 'resp'; draw(); }
      if (act === 'as-sms') {
        d.status = '배차 완료'; d.driver = drv[0]; d.plate = drv[1]; d.net = NET[s.net]; d.fare = fare; d.sms = '문자 발송 ' + O.nowHM(); save();
        m.close(true); dTab = '배차 완료'; render(true); U.toast('배차를 확정하고 ' + drv[0] + ' 기사에게 문자를 보냈습니다 · ' + d.id);
      }
    });
  }

  /* ---------- 화물 추적 ---------- */
  var syncing = false;
  function viewTracking() {
    var list = st.shipments.filter(function (s) { return s.step < 4; }).sort(function (a, b) { return b.step - a.step || (a.eta < b.eta ? -1 : 1); });
    var moving = st.shipments.filter(function (s) { return s.step > 0 && s.step < 4; }).length;
    return '<div data-testid="admin-page-tracking">' + crumb([['대시보드', '#/'], ['화물 추적']]) +
      head('화물 추적', '', '<span class="sync-info" data-testid="sync-info">마지막 동기화 ' + esc(st.sync.at) + ' · 운송 중 ' + moving + '건</span><button type="button" class="btn btn-primary" data-act="elvis" data-testid="elvis-sync"' + (syncing ? ' disabled' : '') + '>' + (syncing ? '<span class="spinner" aria-hidden="true" style="border-color:rgba(255,255,255,.4);border-top-color:#fff"></span>동기화 중' : '<i class="fi fi-refresh" aria-hidden="true"></i>ELVIS 동기화') + '</button>') +
      '<section class="table-card" style="margin-top:0"><div class="panel-hd"><h2>진행 중 화물</h2><span class="muted" style="font-size:13px">' + list.length + '건 · ELVIS 연동 단계 정보</span></div>' +
      (list.length ? '<div class="tscroll"><table class="tbl" data-testid="data-table"><thead><tr><th scope="col">화물번호</th><th scope="col">고객사</th><th scope="col">구간</th><th scope="col">화물</th><th scope="col">현재 단계</th><th scope="col">도착 예정</th><th scope="col">갱신</th></tr></thead><tbody>' +
        list.map(function (s) {
          return '<tr data-testid="track-row" data-id="' + s.id + '"' + (s.flash ? ' class="is-new"' : '') + '><td>' + s.id + '</td><td>' + esc(s.company) + '</td><td>' + esc(shortRoute(s.origin, s.dest)) + '</td><td>' + esc(s.cargo) + '</td>' +
            '<td><span class="mini-steps" aria-hidden="true">' + [0, 1, 2, 3, 4].map(function (i) { return '<i class="' + (i <= s.step ? 'on' : '') + '"></i>'; }).join('') + '</span>' + O.STEPS[s.step] + ' (' + (s.step + 1) + '/5)</td><td>' + mdw(s.eta) + '</td><td>' + esc(s.updated) + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty"><div class="art" style="position:relative">' + A.trackingVessel() + '</div><p>진행 중인 화물이 없습니다</p></div>') + '</section>' + foot() + '</div>';
  }
  function doSync() {
    syncing = true; render(true);
    setTimeout(function () {
      syncing = false; var t = O.nowHM();
      st.shipments.forEach(function (s) { s.flash = false; });
      var cands = st.shipments.filter(function (s) { return s.step > 0 && s.step < 3 && s.company !== '(주)새봄리빙'; });
      var adv = cands[(st.sync.count || 0) % Math.max(1, cands.length)];
      if (adv) { adv.step += 1; adv.events.push({ step: adv.step, at: O.TODAY + ' ' + t }); }
      var upd = st.shipments.filter(function (s) { return s.step < 4; }).slice(0, 3);
      if (adv && upd.indexOf(adv) < 0) upd[2] = adv;
      upd.forEach(function (s) { s.updated = t; s.flash = true; });
      st.sync.at = t; st.sync.count = (st.sync.count || 0) + 1; save();
      if (route() === '/tracking') render(true);
      U.toast('ELVIS에서 3건을 갱신했습니다' + (adv ? ' · ' + adv.id + ' ' + O.STEPS[adv.step] : ''));
    }, 1500);
  }

  /* ---------- 운임표 ---------- */
  var rTab = 'fcl';
  function rateInput(path, v, label) { return '<label class="sr-only" for="rc-' + path + '">' + label + '</label><input id="rc-' + path + '" class="inp" data-testid="rate-cell" data-path="' + path + '" inputmode="numeric" value="' + v + '">'; }
  function viewRates() {
    var r = st.rates, body;
    if (rTab === 'fcl') {
      body = '<table class="tbl rate-tbl" data-testid="data-table"><thead><tr><th scope="col">구간</th><th scope="col" class="r">직항 20\' (USD)</th><th scope="col" class="r">직항 40\' (USD)</th><th scope="col" class="r">경유 40\' (USD)</th><th scope="col" class="r">직항 소요(일)</th></tr></thead><tbody>' +
        r.fcl.map(function (x, i) { var n = x.id.split('>'); var nm = O.pshort(n[0]) + ' → ' + O.pshort(n[1]);
          return '<tr><td>' + esc(nm) + '</td><td class="r">' + rateInput('fcl.' + i + '.d20', x.d20, nm + ' 직항 20') + '</td><td class="r">' + rateInput('fcl.' + i + '.d40', x.d40, nm + ' 직항 40') + '</td><td class="r">' + rateInput('fcl.' + i + '.v40', x.v40, nm + ' 경유 40') + '</td><td class="r">' + rateInput('fcl.' + i + '.days', x.days, nm + ' 소요일') + '</td></tr>'; }).join('') +
        '</tbody></table><h3 style="font-size:15px;font-weight:600;color:var(--c-strong);margin:20px 0 4px">국내 부대비 (원)</h3><table class="tbl rate-tbl"><tbody><tr>' +
        [['thc20', "THC 20'"], ['thc40', "THC 40'"], ['doc', '서류 발급'], ['customs', '통관 수수료'], ['cfs', 'CFS (원/RT)']].map(function (f) { return '<td>' + f[1] + '</td><td>' + rateInput('fees.' + f[0], r.fees[f[0]], f[1]) + '</td>'; }).join('') + '</tr></tbody></table>';
    } else if (rTab === 'lcl') {
      body = '<table class="tbl rate-tbl" data-testid="data-table"><thead><tr><th scope="col">구간</th><th scope="col" class="r">직항 (USD/RT)</th><th scope="col" class="r">경유 (USD/RT)</th><th scope="col" class="r">직항 소요(일)</th></tr></thead><tbody>' +
        r.lcl.map(function (x, i) { var n = x.id.split('>'); var nm = O.pshort(n[0]) + ' → ' + O.pshort(n[1]);
          return '<tr><td>' + esc(nm) + '</td><td class="r">' + rateInput('lcl.' + i + '.direct', x.direct, nm + ' 직항') + '</td><td class="r">' + rateInput('lcl.' + i + '.via', x.via, nm + ' 경유') + '</td><td class="r">' + rateInput('lcl.' + i + '.days', x.days, nm + ' 소요일') + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<p class="muted" style="font-size:13px;margin-top:10px">R/T = CBM과 톤 중 큰 값 · 환율 1 USD = 1,390원(샘플 고정)</p>';
    } else {
      body = '<table class="tbl rate-tbl" data-testid="data-table"><thead><tr><th scope="col">구간</th><th scope="col" class="r">5톤 기준 운임 (원)</th><th scope="col">톤수 배율</th></tr></thead><tbody>' +
        r.inland.map(function (x, i) { var n = x.id.split('>'); var nm = O.pname(n[0]) + ' → ' + O.pname(n[1]);
          return '<tr><td>' + esc(nm) + '</td><td class="r">' + rateInput('inland.' + i + '.base5', x.base5, nm) + '</td><td class="muted" style="font-size:13px">1톤 ×0.45 · 2.5톤 ×0.6 · 11톤 ×1.5 · 25톤 ×2.1</td></tr>'; }).join('') + '</tbody></table>' +
        '<p class="muted" style="font-size:13px;margin-top:10px">급송 +20% · 혼적 −30% · 냉장·냉동 ×1.3</p>';
    }
    return '<div data-testid="admin-page-rates">' + crumb([['대시보드', '#/'], ['운임표 설정']]) + head('운임표 설정', '', '<span class="applied" data-testid="rates-applied"><i class="fi fi-check" aria-hidden="true"></i>적용 중 운임 · ' + esc(r.appliedAt) + ' 적용</span>') +
      '<section class="table-card" style="margin-top:0"><div class="panel-hd"><div class="tabs" role="tablist" aria-label="운임 구분">' + [['fcl', 'FCL'], ['lcl', 'LCL'], ['inland', '국내 내륙']].map(function (t) {
        return '<button type="button" class="tab" role="tab" aria-selected="' + (rTab === t[0]) + '" data-act="rtab" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><span class="grow"></span>' +
      '<button type="button" class="btn btn-primary" data-act="rates-save" data-testid="rates-save">저장</button></div><div class="tscroll" id="rateBody">' + body + '<p class="field-err" id="rateErr" role="alert"></p></div></section>' + foot() + '</div>';
  }
  function saveRates() {
    var bad = null;
    $$('[data-testid=rate-cell]').forEach(function (i) {
      var v = +String(i.value).replace(/[^\d.]/g, ''); if (!(v > 0)) { bad = bad || i; i.setAttribute('aria-invalid', 'true'); return; }
      var p = i.getAttribute('data-path').split('.');
      if (p[0] === 'fees') st.rates.fees[p[1]] = v; else st.rates[p[0]][+p[1]][p[2]] = v;
    });
    if (bad) { $('#rateErr').textContent = '0보다 큰 숫자만 저장할 수 있습니다'; bad.focus(); return; }
    st.rates.appliedAt = O.TODAY + ' ' + O.nowHM(); save(); render(true); U.toast('운임표를 저장했습니다 · 새 즉시 견적부터 적용됩니다');
  }

  /* ---------- 메일 발송 기록 ---------- */
  function viewMails() {
    return '<div data-testid="admin-page-mails">' + crumb([['대시보드', '#/'], ['메일 발송 기록']]) + head('견적서 메일 발송 기록', '<b data-testid="mail-stats">이번 달 발송 ' + st.mailStats.month + '건 · 열람 ' + st.mailStats.opened + '건</b>') +
      '<section class="table-card" style="margin-top:0"><div class="panel-hd"><h2>발송 목록</h2><span class="muted" style="font-size:13px">행을 누르면 보낸 메일을 볼 수 있습니다</span></div><div class="tscroll"><table class="tbl" data-testid="data-table"><thead><tr><th scope="col">발송 시각</th><th scope="col">받는 사람</th><th scope="col">고객사</th><th scope="col">견적번호</th><th scope="col">구분</th><th scope="col">상태</th></tr></thead><tbody>' +
      st.mails.map(function (m) {
        return '<tr class="click" tabindex="0" data-testid="mail-row" data-mail="' + m.id + '"><td>' + (m.date === O.TODAY ? '오늘 ' : O.md(m.date) + ' ') + m.time + '</td><td>' + esc(m.to) + '</td><td>' + esc(m.company) + '</td><td>' + m.quoteId + '</td><td>' + esc(m.by || '자동 발송') + '</td><td>' + badge(m.status, m.status === '열람' ? 'ok' : 'new') + '</td></tr>';
      }).join('') + '</tbody></table></div></section>' + foot() + '</div>';
  }
  function openMail(id) {
    var ml = st.mails.filter(function (x) { return x.id === id; })[0];
    var m = U.openModal('<div class="modal wide" data-testid="mail-preview"><div class="modal-hd"><div><h2>견적서 메일 · ' + ml.quoteId + '</h2><p class="sub">' + esc(ml.to) + ' · ' + (ml.date === O.TODAY ? '오늘 ' : O.md(ml.date) + ' ') + ml.time + ' · ' + esc(ml.status) + '</p></div><button type="button" class="icon-btn" data-close aria-label="닫기"><i class="fi fi-x" aria-hidden="true"></i></button></div>' +
      '<div class="modal-bd"><div class="mail-prev" style="border:1px solid var(--c-border);border-radius:4px;overflow:hidden"><div class="mp-hd" style="position:relative;height:72px;color:#fff;padding:14px 18px;background-image:linear-gradient(#0B2F66,#164C8C)">' + A.heroSea().replace('class="art art-hero"', 'class="art art-hero" style="position:absolute;inset:0"') + '<div style="position:absolute;inset:0;background:var(--c-hero-gradient)"></div><div style="position:relative"><b style="display:block">온길 바로견적 견적서 ' + ml.quoteId + '</b><span style="font-size:12px">' + esc(ml.company) + ' 담당자님께</span></div></div>' +
      '<div style="padding:14px 18px;font-size:14px;color:var(--c-title)"><p>요청하신 구간의 견적서를 보내 드립니다. 첨부한 견적서(PDF)에서 운임 내역과 유효기간을 확인해 주세요.</p><p class="muted" style="margin-top:8px"><i class="fi fi-doc" aria-hidden="true"></i> 첨부: 견적서_' + ml.quoteId + '.pdf</p></div></div></div>' +
      '<div class="modal-ft"><button type="button" class="btn btn-line" data-close>닫기</button><button type="button" class="btn btn-primary" data-act="resend" data-testid="mail-resend"><i class="fi fi-send" aria-hidden="true"></i>재발송</button></div></div>');
    $('[data-act=resend]', m.el).addEventListener('click', function () {
      st.mails.unshift({ id: O.mailId(st), date: O.TODAY, time: O.nowHM(), company: ml.company, to: ml.to, quoteId: ml.quoteId, status: '발송됨', by: '재발송 · ' + ME });
      st.mailStats.month += 1; save(); m.close(true); render(true); U.toast('견적서를 다시 보냈습니다 · ' + ml.to);
    });
  }

  /* ---------- 사용자 관리 ---------- */
  var uTab = 'customer', uq = '';
  var ROLES = { customer: ['고객 관리자', '고객 담당자'], staff: ['관리자', '영업 담당', '조회 전용'] };
  function viewUsers() {
    var list = st.users.filter(function (u) { return u.type === uTab && (!uq || (u.name + u.org + u.email).indexOf(uq) >= 0); });
    return '<div data-testid="admin-page-users">' + crumb([['대시보드', '#/'], ['사용자 관리']]) + head('사용자 관리', '고객사 사용자와 사내 직원 계정·권한을 관리합니다') +
      '<section class="table-card" style="margin-top:0"><div class="panel-hd"><div class="tabs" role="tablist" aria-label="사용자 구분">' + [['customer', '고객사 사용자'], ['staff', '사내 직원']].map(function (t) {
        return '<button type="button" class="tab" role="tab" aria-selected="' + (uTab === t[0]) + '" data-act="utab" data-v="' + t[0] + '">' + t[1] + ' <span class="cnt">' + st.users.filter(function (u) { return u.type === t[0]; }).length + '</span></button>'; }).join('') + '</div><span class="grow"></span>' +
      '<label class="sr-only" for="uq">사용자 검색</label><input id="uq" class="inp" style="width:220px" placeholder="이름·소속·이메일" value="' + esc(uq) + '">' +
      '<button type="button" class="btn btn-primary" data-act="user-add" data-testid="user-add"><i class="fi fi-plus" aria-hidden="true"></i>사용자 추가</button></div>' +
      (list.length ? '<div class="tscroll"><table class="tbl" data-testid="data-table"><thead><tr><th scope="col">이름</th><th scope="col">' + (uTab === 'customer' ? '고객사' : '소속') + '</th><th scope="col">이메일</th><th scope="col">권한</th><th scope="col">최근 접속</th><th scope="col">상태</th><th scope="col"><span class="sr-only">작업</span></th></tr></thead><tbody>' +
        list.map(function (u) {
          return '<tr data-testid="user-row" data-id="' + u.id + '"' + (u.id === hiId ? ' class="is-new"' : '') + '><td>' + esc(u.name) + '</td><td>' + esc(u.org) + '</td><td>' + esc(u.email) + '</td>' +
            '<td><label class="sr-only" for="role-' + u.id + '">' + esc(u.name) + ' 권한</label><select id="role-' + u.id + '" class="sel" data-role="' + u.id + '">' + ROLES[u.type].map(function (r) { return '<option' + (r === u.role ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></td>' +
            '<td>' + esc(u.last) + '</td><td>' + badge(u.status, u.status === '사용' ? 'ok' : 'off') + '</td><td style="text-align:right">' +
            (u.status === '사용' ? '<button type="button" class="btn btn-danger btn-sm" data-act="user-disable" data-id="' + u.id + '" data-testid="user-disable">비활성화</button>' : '<button type="button" class="btn btn-outline btn-sm" data-act="user-enable" data-id="' + u.id + '">다시 사용</button>') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty"><p>검색 결과가 없습니다</p><button type="button" class="btn btn-outline" data-act="uq-reset">조건 초기화</button></div>') + '</section>' + foot() + '</div>';
  }
  function openUserForm() {
    var cust = uTab === 'customer';
    var m = U.openModal('<div class="modal" data-testid="user-form"><div class="modal-hd"><h2>' + (cust ? '고객사 사용자 추가' : '사내 직원 추가') + '</h2><button type="button" class="icon-btn" data-close aria-label="닫기"><i class="fi fi-x" aria-hidden="true"></i></button></div>' +
      '<div class="modal-bd" style="display:flex;flex-direction:column;gap:12px"><div class="field"><label class="lab" for="uName">이름</label><input id="uName" class="inp" data-testid="user-name"></div>' +
      '<div class="field"><label class="lab" for="uOrg">' + (cust ? '고객사' : '소속 팀') + '</label>' + (cust ? '<select id="uOrg" class="sel">' + O.CUSTOMERS.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select>' : '<select id="uOrg" class="sel">' + ['영업1팀', '영업2팀', '영업지원팀', '운송관리팀', '통관팀', '정산팀'].map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select>') + '</div>' +
      '<div class="field"><label class="lab" for="uMail">이메일</label><input id="uMail" class="inp" type="email" data-testid="user-email" placeholder="name@company.com"></div>' +
      '<div class="field"><label class="lab" for="uRole">권한</label><select id="uRole" class="sel">' + ROLES[uTab].map(function (r) { return '<option>' + r + '</option>'; }).join('') + '</select></div><p class="field-err" id="uErr" role="alert"></p></div>' +
      '<div class="modal-ft"><button type="button" class="btn btn-line" data-close>취소</button><button type="button" class="btn btn-primary" data-act="usave" data-testid="user-save">저장</button></div></div>');
    $('[data-act=usave]', m.el).addEventListener('click', function () {
      var el = m.el, name = $('#uName', el).value.trim(), mail = $('#uMail', el).value.trim();
      if (!name) { $('#uErr', el).textContent = '이름을 입력해 주세요'; $('#uName', el).focus(); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { $('#uErr', el).textContent = '이메일 주소 형식이 맞지 않습니다'; $('#uMail', el).setAttribute('aria-invalid', 'true'); $('#uMail', el).focus(); return; }
      var u = { id: 'U-' + (uTab === 'customer' ? 'C' : 'S') + (900 + st.users.length), type: uTab, name: name, org: $('#uOrg', el).value, email: mail, role: $('#uRole', el).value, status: '사용', last: '접속 전' };
      st.users.unshift(u); save(); hiId = u.id; uq = ''; m.close(true); render(true); U.toast('사용자를 추가했습니다 · ' + name);
    });
  }

  /* ---------- 라우팅·이벤트 ---------- */
  function route() { return location.hash.replace(/^#/, '') || '/'; }
  function render(keep) {
    var r = route(), html, t = '대시보드';
    var V = { '/': viewDashboard, '/requests': viewRequests, '/packing': viewPacking, '/dispatch': viewDispatch, '/tracking': viewTracking, '/rates': viewRates, '/mails': viewMails, '/users': viewUsers };
    if (!V[r]) { location.replace('#/'); return; }
    html = V[r]();
    app.innerHTML = html;
    MENU.forEach(function (mm) { if (mm[0] === r) t = mm[1]; });
    document.title = t + ' · 온길 바로견적 관리';
    var n = k();
    $$('.admin-nav-item').forEach(function (a) {
      if (a.getAttribute('data-route') === r) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      var c = a.querySelector('.cnt'); if (c) { var v = a.getAttribute('data-route') === '/packing' ? n.pk : n.wait; c.textContent = v; c.hidden = !v; }
    });
    var bn = $('.bell .n'); if (bn) { bn.textContent = st.notices; bn.hidden = !st.notices; }
    if (!keep) window.scrollTo(0, 0);
    U.bottomCheck();
  }
  function buildMenu() {
    var n = k();
    $('#sideNav').innerHTML = MENU.map(function (mm) {
      return '<a class="admin-nav-item" data-testid="admin-nav-item" data-route="' + mm[0] + '" href="#' + mm[0] + '"><i class="fi ' + mm[2] + '" aria-hidden="true"></i>' + mm[1] +
        (mm[0] === '/packing' || mm[0] === '/dispatch' ? '<span class="cnt" aria-label="대기 건수">' + (mm[0] === '/packing' ? n.pk : n.wait) + '</span>' : '') + '</a>';
    }).join('');
  }
  var pendingOpen = null;
  addEventListener('hashchange', function () { while (U.stackSize()) U.closeTop(); closeNotice(); hiId = null; render(); var h = $('[data-testid=page-title]'); if (h) h.focus({ preventScroll: true }); if (pendingOpen) { var id = pendingOpen; pendingOpen = null; openRequest(id); } });
  function closeNotice() { var p = $('.notice-pop'); if (p) { p.remove(); $('.bell').setAttribute('aria-expanded', 'false'); } }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest('.notice-pop') && !t.closest('.bell')) closeNotice();
    var a = t.closest('[data-act]');
    if (!a) {
      var row = t.closest('tr[data-open]'); if (row) { if (route() === '/') { pendingOpen = row.getAttribute('data-open'); location.hash = '#/requests'; } else openRequest(row.getAttribute('data-open')); return; }
      var mr = t.closest('tr[data-mail]'); if (mr) { openMail(mr.getAttribute('data-mail')); return; }
      return;
    }
    if (a.disabled) return;
    var act = a.getAttribute('data-act'), id = a.getAttribute('data-id');
    switch (act) {
      case 'chart': chartTab = a.getAttribute('data-v'); render(true); break;
      case 'freset': filt = { q: '', mode: '전체', status: '전체', period: '오늘' }; render(true); break;
      case 'request-new': openRequestNew(); break;
      case 'pk-open': openPackingReview(id); break;
      case 'dtab': dTab = a.getAttribute('data-v'); render(true); break;
      case 'assign': openAssign(id); break;
      case 'elvis': doSync(); break;
      case 'rtab': rTab = a.getAttribute('data-v'); render(true); break;
      case 'rates-save': saveRates(); break;
      case 'utab': uTab = a.getAttribute('data-v'); uq = ''; render(true); break;
      case 'user-add': openUserForm(); break;
      case 'uq-reset': uq = ''; render(true); break;
      case 'user-disable':
        var u = st.users.filter(function (x) { return x.id === id; })[0];
        U.confirm({ title: '사용자를 비활성화할까요?', body: u.name + '(' + u.email + ') 계정으로 더 이상 로그인할 수 없습니다. 기록은 남고, 다시 사용으로 되돌릴 수 있습니다.', ok: '비활성화', danger: true,
          onOk: function () { u.status = '비활성'; save(); render(true); U.toast(u.name + ' 계정을 비활성화했습니다'); } });
        break;
      case 'user-enable': var u2 = st.users.filter(function (x) { return x.id === id; })[0]; u2.status = '사용'; save(); render(true); U.toast(u2.name + ' 계정을 다시 사용합니다'); break;
      case 'bell':
        if ($('.notice-pop')) { closeNotice(); break; }
        var n = k();
        a.insertAdjacentHTML('afterend', '<div class="notice-pop" data-testid="notice-pop"><a href="#/requests"><i class="fi fi-list" aria-hidden="true"></i><span>새 견적 요청 ' + st.requests[0].id + ' · ' + esc(st.requests[0].company) + '</span></a>' +
          '<a href="#/packing"><i class="fi fi-warn" aria-hidden="true"></i><span>패킹리스트 확인 필요 ' + n.pk + '건</span></a><a href="#/dispatch"><i class="fi fi-truck" aria-hidden="true"></i><span>배차 대기 ' + n.wait + '건 · 상차 임박 순</span></a></div>');
        a.setAttribute('aria-expanded', 'true'); st.notices = 0; save(); var bn = $('.bell .n'); if (bn) bn.hidden = true; break;
      case 'amenu': openMenu(); break;
    }
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'filterForm') return; e.preventDefault();
    filt = { q: $('#fq').value.trim(), mode: $('#fmode').value, status: $('#fstatus').value, period: $('#fperiod').value }; render(true);
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'uq') { uq = e.target.value.trim(); var pos = e.target.selectionStart; render(true); var i = $('#uq'); i.focus(); i.setSelectionRange(pos, pos); } });
  document.addEventListener('change', function (e) {
    var rid = e.target.getAttribute && e.target.getAttribute('data-role'); if (!rid) return;
    var u = st.users.filter(function (x) { return x.id === rid; })[0]; u.role = e.target.value; save(); U.toast(u.name + ' 권한을 ' + u.role + '(으)로 바꿨습니다');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('tr[data-open]')) { if (route() === '/') { pendingOpen = e.target.getAttribute('data-open'); location.hash = '#/requests'; } else openRequest(e.target.getAttribute('data-open')); }
    if (e.key === 'Enter' && e.target.matches && e.target.matches('tr[data-mail]')) openMail(e.target.getAttribute('data-mail'));
    if (e.key === 'Escape') closeNotice();
  });
  function openMenu() {
    var r = route();
    var m = U.openModal('<div class="mnav" data-testid="admin-mobile-menu" style="position:absolute;top:0;left:0;bottom:0;width:min(300px,86%);background:#fff;padding:8px 12px;display:flex;flex-direction:column;gap:4px"><div style="display:flex;justify-content:space-between;align-items:center;min-height:52px"><h2 style="font-size:16px;color:var(--c-title)">정하린 · 영업지원팀</h2><button type="button" class="icon-btn" data-close aria-label="메뉴 닫기"><i class="fi fi-x" aria-hidden="true"></i></button></div>' +
      MENU.map(function (mm) { return '<a class="admin-nav-item" href="#' + mm[0] + '"' + (mm[0] === r ? ' aria-current="page"' : '') + '><i class="fi ' + mm[2] + '" aria-hidden="true"></i>' + mm[1] + '</a>'; }).join('') +
      '<a class="admin-nav-item" href="index.html#/"><i class="fi fi-globe" aria-hidden="true"></i>고객 사이트</a></div>', { drawer: true });
    m.el.parentNode.style.justifyContent = 'flex-start';
    m.el.addEventListener('click', function (e) { if (e.target.closest('a')) m.close(true); });
  }

  buildMenu();
  if (window.DemoKit && DemoKit.reset) DemoKit.reset({ position: 'bottom-left', onReset: function () { localStorage.removeItem(O.KEY); location.hash = '#/'; location.reload(); } });
  render();
})();
