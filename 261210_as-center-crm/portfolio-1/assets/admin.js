/* 관리자 화면 admin.html */
(function () {
  'use strict';
  var F = App.F, esc = F.esc, S = App.S, I = App.icon;
  var DAY = SEED.DAY;

  App.sidebarConfig = function () {
    return {
      head: [],
      nav: [
        { label: '관리 현황', icon: 'home', href: '#/', path: '/', testid: 'nav-overview' },
        { label: '통계', icon: 'chart', href: '#/stats', path: '/stats', testid: 'nav-stats' },
        { label: '직원 관리', icon: 'users', href: '#/staff', path: '/staff', testid: 'nav-staff' },
        { label: '열람 기록', icon: 'eye', href: '#/view-logs', path: '/view-logs', testid: 'nav-view-logs' },
        { label: '접속 기록', icon: 'login', href: '#/login-logs', path: '/login-logs', testid: 'nav-login-logs' },
        { label: '공지 관리', icon: 'megaphone', href: '#/notices', path: '/notices', testid: 'nav-notices' },
        { label: '알림톡 문구', icon: 'message', href: '#/templates', path: '/templates', testid: 'nav-templates' },
        { label: '자동 발송', icon: 'gear', href: '#/auto-send', path: '/auto-send', testid: 'nav-auto-send' },
        { label: '데이터 이전', icon: 'upload', href: '#/migration', path: '/migration', testid: 'nav-migration' },
        { label: 'API 연동', icon: 'code', href: '#/api', path: '/api', testid: 'nav-api' }
      ],
      sections: [],
      bottom: [{ label: '상담 화면으로', icon: 'headset', href: 'index.html#/', testid: 'nav-counselor' }]
    };
  };
  App.guard = function () {
    if (App.isAdmin()) return null;
    return { title: '권한 없음', html: '<div class="denied"><h1>관리자만 볼 수 있는 화면입니다</h1><p class="text mt-4">' + esc(App.me().name) + '님(' + esc(App.me().role) + ') 계정에는 관리자 권한이 없습니다. 직원 관리·통계·열람 기록은 관리자 계정으로 로그인해야 열립니다.</p><div class="gap-actions mt-8"><a class="btn btn-primary" href="index.html#/">상담 화면으로</a><button type="button" class="btn" data-act="logout">다른 계정으로 로그인</button></div></div>' };
  };

  function head(title, right, extra) { return '<div class="page-head"><div class="grow"><h1>' + esc(title) + '</h1>' + (extra || '') + '</div>' + (right ? '<div class="gap-actions">' + right + '</div>' : '') + '</div>'; }
  function primary(label, act) { return '<button type="button" class="btn btn-primary" data-testid="primary-action" data-act="' + act + '">' + esc(label) + '</button>'; }
  function avatar(s, size) {
    size = size || 24;
    if (s.photo) return '<img class="avatar round" src="' + App.img(s.photo) + '" alt="" style="width:' + size + 'px;height:' + size + 'px">';
    return '<span class="avatar round" aria-hidden="true" style="display:inline-grid;place-items:center;width:' + size + 'px;height:' + size + 'px;font-size:12px;font-weight:600;color:#3f3f46">' + esc(s.name.slice(0, 1)) + '</span>';
  }
  function person(id, size) { var s = App.staff(id); return '<span class="cell-person">' + avatar(s, size) + esc(s.name) + '</span>'; }
  function custName(id) { var c = App.cust(id); return c ? c.name : '—'; }

  /* ================= 관리 현황 ================= */
  App.route('/', function () {
    var s = S(); var t0 = App.today0();
    var ui = App.ui_('ov', { period: '오늘' });
    var tc = s.consults.filter(function (c) { return c.at >= t0; });
    var done = tc.filter(function (c) { return c.status === '완료'; }).length;
    var calls = s.calls.filter(function (c) { return c.at >= t0 && c.dur; });
    var avg = calls.length ? calls.reduce(function (n, c) { return n + c.dur; }, 0) / calls.length : 0;
    var fails = s.messages.filter(function (m) { return m.result === '실패'; }).length;
    var P = ui.period;
    var v = P === '오늘' ? [tc.length, done, F.dur(avg), fails] : P === '어제' ? [113, 104, '3분 51초', 2] : [151 + tc.length, 138 + done, '3분 47초', 3];
    var lbl = P === '오늘' ? '오늘' : P === '어제' ? '어제' : '이번 주';
    var html = '<h1>관리 현황</h1><div class="row-between mt-8"><h2>' + lbl + ' 한눈에</h2><div style="width:160px">' + App.select('ov-period', ['오늘', '어제', '이번 주'], P, ' data-change="ov-period" aria-label="기간"') + '</div></div>';
    html += '<div class="kpis">' + App.kpi(lbl + ' 상담', F.num(v[0]) + '<small>건</small>', App.badge('상담원 6명', 'zinc') + '<span>AS·주문·일반 합계</span>') +
      App.kpi('처리 완료', F.num(v[1]) + '<small>건</small>', App.badge(Math.round(v[1] / Math.max(1, v[0]) * 100) + '%', 'lime') + '<span>상태 완료 비율</span>') +
      App.kpi('평균 통화 시간', esc(v[2]), App.badge('목표 4분 이내', 'lime') + '<span>수신·발신 통화</span>') +
      App.kpi('발송 실패', v[3] + '<small>건</small>', App.badge(v[3] ? '확인 필요' : '없음', v[3] ? 'pink' : 'lime') + '<span>문자·알림톡</span>') + '</div>';
    var rows = s.staff.map(function (st) {
      var mine = tc.filter(function (c) { return c.staff === st.id; }).length;
      var myCalls = s.calls.filter(function (c) { return c.staff === st.id && c.at >= t0; }).sort(function (a, b) { return b.at - a.at; });
      return { href: '#/staff', label: st.name + ' 직원 관리', cells: [person(st.id, 32), App.badge(st.role, 'zinc'), App.badge(st.status), mine + '건', myCalls.length + '통', '<span class="muted">' + (myCalls[0] ? F.time(myCalls[0].at) : '—') + '</span>'],
        card: { title: avatar(st, 24) + ' ' + esc(st.name), meta: '오늘 상담 ' + mine + '건 · 통화 ' + myCalls.length + '통', side: App.badge(st.status) } };
    });
    html += '<h2 class="mt-14">상담원 상태</h2>' + App.table({ cols: [{ h: '직원' }, { h: '권한' }, { h: '상태' }, { h: '오늘 상담' }, { h: '오늘 통화' }, { h: '마지막 통화' }], rows: rows });
    html += '<div class="row-between mt-14"><h2>최근 고객 정보 열람</h2><a class="linkish" href="#/view-logs">열람 기록 전체</a></div>' + App.table({
      cols: [{ h: '열람 시각' }, { h: '직원' }, { h: '고객' }, { h: '화면' }, { h: '열람 항목' }],
      rows: s.viewLogs.slice(0, 5).map(function (l) { return { cells: ['<span class="muted">' + F.dt(l.at) + '</span>', person(l.staff), esc(custName(l.customerId)), esc(l.screen), l.item === '기본 정보' ? esc(l.item) : App.badge(l.item, 'amber')], card: { title: esc(App.staff(l.staff).name) + ' → ' + esc(custName(l.customerId)), meta: F.dt(l.at) + ' · ' + esc(l.screen) } }; })
    });
    return { title: '관리 현황', html: html };
  });
  App.acts['ov-period'] = function (el) { App.ui.ov.period = el.value; App.refresh(); };

  /* ================= 통계 ================= */
  function dailySeries() {
    // 지난 30일 일별 합계(샘플 집계) + 오늘(실제 상담 데이터)
    var s = S(); var t0 = App.today0(); var out = [];
    var seed = 7;
    var rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (var d = 30; d >= 1; d--) {
      var day = new Date(t0 - d * DAY); var wd = day.getDay();
      var total = wd === 0 ? 0 : wd === 6 ? 38 + Math.floor(rnd() * 14) : 94 + Math.floor(rnd() * 37);
      var as = Math.round(total * (0.44 + rnd() * 0.08)), order = Math.round(total * (0.19 + rnd() * 0.06)), gen = total - as - order;
      var doneAs = Math.round(as * (0.7 + rnd() * 0.12)), doneO = Math.round(order * (0.93 + rnd() * 0.06)), doneG = gen;
      out.push({ t: t0 - d * DAY, total: total, AS: as, 주문: order, 일반: gen, done: { AS: doneAs, 주문: doneO, 일반: doneG } });
    }
    var tc = s.consults.filter(function (c) { return c.at >= t0; });
    var by = function (t) { return tc.filter(function (c) { return c.type === t; }); };
    var dn = function (t) { return by(t).filter(function (c) { return c.status === '완료'; }).length; };
    out.push({ t: t0, total: tc.length, AS: by('AS').length, 주문: by('주문').length, 일반: by('일반').length, done: { AS: dn('AS'), 주문: dn('주문'), 일반: dn('일반') }, today: true });
    return out;
  }
  function rangeOf(ui) {
    var t0 = App.today0(); var d = new Date(t0);
    if (ui.period === '오늘') return [t0, t0];
    if (ui.period === '이번 주') { var wd = (d.getDay() + 6) % 7; return [t0 - wd * DAY, t0]; }
    if (ui.period === '이번 달') return [new Date(d.getFullYear(), d.getMonth(), 1).getTime(), t0];
    return [ui.from || t0 - 6 * DAY, ui.to || t0];
  }
  App.route('/stats', function () {
    var ui = App.ui_('stats', { period: '이번 주', type: '전체', from: null, to: null });
    var all = dailySeries(); var r = rangeOf(ui);
    var days = all.filter(function (x) { return x.t >= r[0] && x.t <= r[1]; });
    var types = ui.type === '전체' ? ['AS', '주문', '일반'] : [ui.type];
    var sum = function (k) { return days.reduce(function (n, x) { return n + x[k]; }, 0); };
    var sumDone = function (k) { return days.reduce(function (n, x) { return n + x.done[k]; }, 0); };
    var tot = { AS: sum('AS'), 주문: sum('주문'), 일반: sum('일반') };
    var dn = { AS: sumDone('AS'), 주문: sumDone('주문'), 일반: sumDone('일반') };
    var total = types.reduce(function (n, t) { return n + tot[t]; }, 0), totalDone = types.reduce(function (n, t) { return n + dn[t]; }, 0);
    var pct = function (a, b) { return b ? Math.round(a / b * 1000) / 10 : 0; };
    var rangeText = F.date(r[0]) + (r[0] === r[1] ? '' : ' ~ ' + F.date(r[1])) + ' · ' + days.length + '일';
    var ctrl = '<div class="toolbar" style="max-width:none;align-items:center">' + App.seg('st-period', ['오늘', '이번 주', '이번 달', '직접 선택'], ui.period, '기간') +
      App.select('st-type', [['전체', '유형 전체'], 'AS', '주문', '일반'], ui.type, ' data-change="st-type" aria-label="상담 유형"') + '<span class="text">' + esc(rangeText) + '</span></div>';
    var html = '<h1>통계</h1>' + ctrl;
    var dayRows = days.slice().reverse().map(function (x) {
      var t = types.reduce(function (n, k) { return n + x[k]; }, 0), d = types.reduce(function (n, k) { return n + x.done[k]; }, 0);
      return { t: x.t, today: x.today, total: t, done: d, AS: x.AS, 주문: x['주문'], 일반: x['일반'] };
    });
    var wd = ['일', '월', '화', '수', '목', '금', '토'];
    var dayLabel = function (x) { return F.date(x.t) + ' (' + wd[new Date(x.t).getDay()] + ')' + (x.today ? ' · 오늘' : ''); };
    var rateBadge = function (done, all) { if (!all) return '<span class="muted">—</span>'; var v = pct(done, all); return App.badge(v + '%', v >= 90 ? 'lime' : 'amber'); };
    var on = function (t) { return types.indexOf(t) >= 0; };
    var cnt = function (t, v) { return on(t) ? F.num(v) : '<span class="muted">—</span>'; };

    html += '<div class="kpis c3 mt-8">' + ['AS', '주문', '일반'].map(function (t) {
      return App.kpi(t + ' 상담', on(t) ? F.num(tot[t]) + '<small>건</small>' : '<span class="muted">—</span>', on(t) ? App.badge('처리율 ' + pct(dn[t], tot[t]) + '%', pct(dn[t], tot[t]) >= 90 ? 'lime' : 'amber') + '<span>완료 ' + F.num(dn[t]) + ' · 처리 중 ' + F.num(tot[t] - dn[t]) + '</span>' : '<span>유형 필터에서 제외</span>');
    }).join('') + '</div>';
    html += '<div class="row-between mt-14"><h2>일자별 건수</h2><span class="text">기간 합계 <b class="strong">' + F.num(total) + '건</b> · 처리율 ' + pct(totalDone, total) + '%</span></div>';
    var rows = dayRows.map(function (x) { return { cells: [esc(dayLabel(x)), '<b class="strong">' + F.num(x.total) + '</b>', cnt('AS', x.AS), cnt('주문', x['주문']), cnt('일반', x['일반']), F.num(x.done), rateBadge(x.done, x.total)], card: { title: esc(dayLabel(x)), meta: '합계 ' + F.num(x.total) + '건 · 완료 ' + F.num(x.done) + '건', meta2: ['AS', '주문', '일반'].filter(on).map(function (t) { return t + ' ' + F.num(x[t]); }).join(' · '), side: rateBadge(x.done, x.total) } }; });
    if (days.length > 1) rows.push({ cls: 'total-row', attrs: ' data-testid="stats-total"', cells: ['기간 합계', '<b class="strong">' + F.num(total) + '</b>', cnt('AS', tot.AS), cnt('주문', tot['주문']), cnt('일반', tot['일반']), F.num(totalDone), rateBadge(totalDone, total)], card: { title: '기간 합계', meta: '합계 ' + F.num(total) + '건 · 완료 ' + F.num(totalDone) + '건', side: rateBadge(totalDone, total) }, cardAttrs: ' data-total="1"' });
    html += App.table({
      attrs: ' data-kind="stats"',
      cols: [{ h: '날짜' }, { h: '합계', right: true }, { h: 'AS', right: true }, { h: '주문', right: true }, { h: '일반', right: true }, { h: '처리 완료', right: true }, { h: '처리율', right: true }],
      rows: rows,
      empty: { text: '선택한 기간에 상담이 없습니다' }
    });
    // 다음 동작: 기간 안 처리 중 상담
    var s = S();
    var per = ui.period === '오늘' ? '오늘' : (App.today0() - r[0]) / DAY <= 6 ? '최근 7일' : '최근 30일';
    var from = App.today0() - ({ '오늘': 0, '최근 7일': 6, '최근 30일': 29 })[per] * DAY;
    var open = s.consults.filter(function (c) { return c.status === '처리 중' && c.at >= from && on(c.type); }).sort(function (a, b) { return a.at - b.at; });
    html += '<div class="row-between mt-14" style="align-items:center"><div><h2>아직 처리 중인 상담 · ' + per + ' ' + open.length + '건</h2>' + (open.length > 5 ? '<p class="text small" style="margin-top:4px">오래 걸린 순 5건</p>' : '') + '</div>' + (open.length ? '<a class="btn" data-testid="open-consults-link" href="index.html#/consultations?status=' + encodeURIComponent('처리 중') + '&period=' + encodeURIComponent(per) + (ui.type !== '전체' ? '&type=' + encodeURIComponent(ui.type) : '') + '">상담 이력에서 ' + open.length + '건 모두 보기</a>' : '') + '</div>';
    html += App.table({
      cols: [{ h: '접수 시각' }, { h: '고객' }, { h: '구분' }, { h: '증상·문의' }, { h: '담당' }],
      rows: open.slice(0, 5).map(function (c) { var cu = App.cust(c.customerId); return { href: 'index.html#/customers/' + c.customerId, label: cu.name + ' 고객 화면 열기', cells: ['<span class="muted">' + F.dt(c.at) + '</span>', esc(cu.name), App.typeBadge(c.type), '<span class="ellip">' + esc(c.symptom) + '</span>', person(c.staff, 24)], card: { title: esc(cu.name) + ' · ' + esc(c.type), meta: esc(c.symptom), meta2: F.dt(c.at) + ' · ' + esc(App.staff(c.staff).name) } }; }),
      empty: { text: per + ' 처리 중인 상담이 없습니다' }
    });
    return { title: '통계', html: html };
  });
  App.acts['st-period'] = function (el) {
    var v = el.getAttribute('data-v');
    if (v !== '직접 선택') { App.ui.stats.period = v; App.refresh(); return; }
    var t0 = App.today0(); var iso = function (t) { var d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    App.dialog({ title: '기간 직접 선택', desc: '최근 30일 안에서 고를 수 있습니다.',
      body: '<form id="rg-f" novalidate><div class="grid2"><div class="field"><label for="rg-from">시작일</label><input class="input" type="date" id="rg-from" name="from" min="' + iso(t0 - 30 * DAY) + '" max="' + iso(t0) + '" value="' + iso(t0 - 13 * DAY) + '"></div><div class="field"><label for="rg-to">종료일</label><input class="input" type="date" id="rg-to" name="to" min="' + iso(t0 - 30 * DAY) + '" max="' + iso(t0) + '" value="' + iso(t0) + '"></div></div></form>',
      actions: '<button type="button" class="btn btn-plain" data-close>취소</button><button type="button" class="btn btn-primary" data-save>적용</button>',
      onMount: function (h) { h.el.querySelector('[data-save]').addEventListener('click', function () {
        var f = h.el.querySelector('#rg-f'); var a = new Date(f.elements.from.value + 'T00:00').getTime(), b = new Date(f.elements.to.value + 'T00:00').getTime();
        if (!a || !b || a > b) return App.fieldError(f.elements.to, '종료일이 시작일보다 앞설 수 없습니다');
        App.ui.stats.period = '직접 선택'; App.ui.stats.from = a; App.ui.stats.to = b; h.close(true); App.refresh();
      }); } });
  };
  App.acts['st-type'] = function (el) { App.ui.stats.type = el.value; App.refresh(); };

  /* ================= 직원 관리 ================= */
  App.route('/staff', function () {
    var s = S();
    var html = head('직원 관리', primary('직원 추가', 'staff-add'), '<p class="text mt-2">상담원 ' + s.staff.filter(function (x) { return x.role === '상담원'; }).length + '명 · 관리자 ' + s.staff.filter(function (x) { return x.role === '관리자'; }).length + '명</p>');
    html += '<div class="mt-8">' + App.table({
      cols: [{ h: '직원' }, { h: '아이디' }, { h: '권한' }, { h: '상태' }, { h: '내선' }, { h: '등록일' }, { h: '관리', right: true, tdcls: 'act' }],
      rows: s.staff.map(function (st) {
        return { attrs: ' data-testid="staff-row" data-id="' + st.id + '"', cells: ['<span class="cell-person lg">' + avatar(st, 32) + '<span><span style="display:block;font-weight:500">' + esc(st.name) + '</span><span class="muted small">' + esc(st.title) + '</span></span></span>', '<span class="muted">' + esc(st.id) + '</span>', App.badge(st.role, st.role === '관리자' ? 'zinc' : 'zinc'), App.badge(st.status), esc(st.ext), '<span class="muted">' + esc(st.joined) + '</span>',
          '<button type="button" class="icon-btn" data-act="staff-menu" data-id="' + st.id + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(st.name) + ' 관리">' + I('dots') + '</button>'],
          card: { title: esc(st.name) + ' · ' + esc(st.role), meta: esc(st.id) + ' · 내선 ' + esc(st.ext), side: App.badge(st.status) } };
      })
    }) + '</div>';
    return { title: '직원 관리', html: html };
  });
  App.acts['staff-menu'] = function (el) {
    var st = App.staff(el.getAttribute('data-id')); var me = App.me();
    var items = [{ head: '<b>' + esc(st.name) + '</b>' + esc(st.id) }];
    items.push({ label: st.role === '관리자' ? '권한을 상담원으로' : '권한을 관리자로', icon: 'shield', act: 'staff-role', attrs: ' data-id="' + st.id + '"' });
    items.push({ label: st.status === '자리 비움' ? '상담 가능으로 표시' : '자리 비움으로 표시', icon: 'dot', act: 'staff-status', attrs: ' data-id="' + st.id + '"' });
    items.push({ label: '비밀번호 초기화', icon: 'refresh', act: 'staff-pw', attrs: ' data-id="' + st.id + '"' });
    if (st.id !== me.id) { items.push({ sep: true }); items.push({ label: '직원 삭제', icon: 'x', act: 'staff-del', attrs: ' data-id="' + st.id + '"' }); }
    App.openMenu(el, items, 'right', 224);
  };
  App.acts['staff-role'] = function (el) {
    var st = App.staff(el.getAttribute('data-id')); var to = st.role === '관리자' ? '상담원' : '관리자';
    if (st.id === App.me().id && to === '상담원') { App.toast('내 계정의 관리자 권한은 뺄 수 없습니다', '다른 관리자에게 요청하세요', true); return; }
    App.confirm('권한을 ' + App.josa(to, '으로/로') + ' 바꿀까요?', esc(st.name) + ' · ' + esc(st.id) + '<br>' + (to === '관리자' ? '직원 관리·통계·열람 기록을 볼 수 있게 됩니다.' : '관리자 화면에 들어올 수 없게 됩니다.'), App.josa(to, '으로/로') + ' 변경', function () {
      st.role = to; if (to === '관리자' && st.title === '상담원') st.title = '상담원(관리자)'; App.save(); App.refresh(); App.toast('권한을 바꿨습니다', st.name + ' · ' + to);
    });
  };
  App.acts['staff-status'] = function (el) { var st = App.staff(el.getAttribute('data-id')); st.status = st.status === '자리 비움' ? '상담 가능' : '자리 비움'; App.save(); App.refresh(); App.toast('상태를 바꿨습니다', st.name + ' · ' + st.status); };
  App.acts['staff-pw'] = function (el) { var st = App.staff(el.getAttribute('data-id')); App.confirm('비밀번호를 초기화할까요?', esc(st.name) + ' 직원에게 임시 비밀번호가 문자로 발송되고, 첫 로그인 때 새 비밀번호를 정합니다.', '초기화', function () { App.toast('비밀번호를 초기화했습니다', st.name + ' · 임시 비밀번호 문자 발송'); }); };
  App.acts['staff-del'] = function (el) {
    var st = App.staff(el.getAttribute('data-id'));
    App.confirm('직원을 삭제할까요?', esc(st.name) + ' · ' + esc(st.id) + '<br>로그인할 수 없게 되며, 이 직원이 남긴 상담·열람 기록은 그대로 보관됩니다.', '삭제', function () {
      var s = S(); s.staff = s.staff.filter(function (x) { return x.id !== st.id; }); App.save(); App.refresh(); App.toast('직원을 삭제했습니다', st.name + ' · 기록은 보관');
    }, { danger: true });
  };
  App.acts['staff-add'] = function () {
    App.dialog({ title: '직원 추가', desc: '임시 비밀번호는 직원 휴대전화로 문자 발송됩니다.',
      body: '<form id="sf" novalidate><div class="grid2"><div class="field"><label for="sf-name">이름</label><input class="input" id="sf-name" name="name"></div><div class="field"><label for="sf-id">아이디</label><input class="input" id="sf-id" name="uid" placeholder="영문 이름.성"></div></div>' +
        '<div class="grid2 mt-6"><div class="field"><label for="sf-role">권한</label>' + App.select('role', ['상담원', '관리자'], '상담원', ' id="sf-role"') + '</div><div class="field"><label for="sf-ext">내선</label><input class="input" id="sf-ext" name="ext" inputmode="numeric" placeholder="216"></div></div>' +
        '<div class="field mt-6"><label for="sf-title">직함</label><input class="input" id="sf-title" name="title" value="상담원"></div></form>',
      actions: '<button type="button" class="btn btn-plain" data-close>취소</button><button type="button" class="btn btn-primary" data-save>추가</button>',
      onMount: function (h) {
        h.el.querySelector('[data-save]').addEventListener('click', function () {
          var f = h.el.querySelector('#sf'); var s = S();
          var name = f.elements.name.value.trim(), uid = f.elements.uid.value.trim();
          if (!name) return App.fieldError(f.elements.name, '이름을 입력하세요');
          if (!/^[a-z][a-z0-9._-]{2,}$/.test(uid)) return App.fieldError(f.elements.uid, '아이디는 영문 소문자로 시작하는 3자 이상입니다');
          if (s.staff.some(function (x) { return x.id === uid; })) return App.fieldError(f.elements.uid, '이미 쓰는 아이디입니다');
          s.staff.push({ id: uid, name: name, role: f.elements.role.value, title: f.elements.title.value.trim() || f.elements.role.value, status: '자리 비움', ext: f.elements.ext.value.trim() || '—', photo: '', joined: F.date(App.stamp()), pw: 'moaon2026' });
          App.save(); h.close(true); App.refresh(); App.toast('직원을 추가했습니다', name + ' · ' + uid + ' · ' + f.elements.role.value);
        });
      } });
  };

  /* ================= 열람 기록 ================= */
  function periodOk(t, p) { var t0 = App.today0(); return p === '오늘' ? t >= t0 : p === '최근 7일' ? t >= t0 - 6 * DAY : true; }
  App.route('/view-logs', function () {
    var s = S(); var ui = App.ui_('vl', { staff: '전체', period: '최근 7일' });
    var list = s.viewLogs.filter(function (l) { return (ui.staff === '전체' || l.staff === ui.staff) && periodOk(l.at, ui.period); }).sort(function (a, b) { return b.at - a.at; });
    var html = '<div class="page-head"><div class="grow"><h1>고객 정보 열람 기록</h1><div class="toolbar">' + App.select('vl-staff', [['전체', '직원 전체']].concat(s.staff.map(function (x) { return [x.id, x.name]; })), ui.staff, ' data-change="vl-staff" aria-label="직원"') + App.select('vl-period', ['오늘', '최근 7일', '전체'], ui.period, ' data-change="vl-period" aria-label="기간"') + '</div></div></div>';
    html += '<p class="text mt-6">누가·언제·어떤 고객 정보를 열었는지 자동으로 남습니다. 전화번호 전체 보기는 따로 표시합니다. · ' + list.length + '건</p>';
    html += '<div class="mt-4">' + App.table({
      cols: [{ h: '열람 시각' }, { h: '직원' }, { h: '고객' }, { h: '화면' }, { h: '열람 항목' }],
      rows: list.slice(0, 60).map(function (l) { return { attrs: ' data-testid="view-log-row"', cells: ['<span class="muted">' + F.dt(l.at) + '</span>', person(l.staff), esc(custName(l.customerId)) + ' <span class="muted">' + esc(l.customerId) + '</span>', esc(l.screen), l.item === '기본 정보' ? esc(l.item) : App.badge(l.item, 'amber')], card: { title: esc(App.staff(l.staff).name) + ' → ' + esc(custName(l.customerId)), meta: F.dt(l.at) + ' · ' + esc(l.screen) + ' · ' + esc(l.item) } }; }),
      empty: { text: '조건에 맞는 열람 기록이 없습니다' }
    }) + '</div>';
    return { title: '열람 기록', html: html };
  });
  App.acts['vl-staff'] = function (el) { App.ui.vl.staff = el.value; App.refresh(); };
  App.acts['vl-period'] = function (el) { App.ui.vl.period = el.value; App.refresh(); };

  /* ================= 접속 기록 ================= */
  App.route('/login-logs', function () {
    var s = S(); var ui = App.ui_('ll', { staff: '전체', type: '전체' });
    var list = s.loginLogs.filter(function (l) { return (ui.staff === '전체' || l.staff === ui.staff) && (ui.type === '전체' || l.type === ui.type); }).sort(function (a, b) { return b.at - a.at; });
    var cnt = function (t) { return s.loginLogs.filter(function (l) { return t === '전체' || l.type === t; }).length; };
    var html = '<div class="page-head"><div class="grow"><h1>접속 기록</h1><div class="toolbar">' + App.select('ll-staff', [['전체', '직원 전체']].concat(s.staff.map(function (x) { return [x.id, x.name]; })), ui.staff, ' data-change="ll-staff" aria-label="직원"') + '</div></div></div>';
    html += '<div class="mt-6">' + App.seg('ll-type', [['전체', '전체', cnt('전체')], ['로그인', '로그인', cnt('로그인')], ['로그아웃', '로그아웃', cnt('로그아웃')], ['로그인 실패', '로그인 실패', cnt('로그인 실패')]], ui.type, '구분') + '</div>';
    html += '<div class="mt-4">' + App.table({
      cols: [{ h: '시각' }, { h: '직원' }, { h: '구분' }, { h: '접속 IP' }, { h: '브라우저' }],
      rows: list.map(function (l) { return { cells: ['<span class="muted">' + F.dt(l.at) + '</span>', person(l.staff), App.badge(l.type, l.type === '로그아웃' ? 'zinc' : undefined), '<span class="mono">' + esc(l.ip) + '</span>', '<span class="muted">' + esc(l.browser) + '</span>'], card: { title: esc(App.staff(l.staff).name) + ' · ' + esc(l.type), meta: F.dt(l.at) + ' · ' + esc(l.ip) } }; }),
      empty: { text: '조건에 맞는 접속 기록이 없습니다' }
    }) + '</div>';
    return { title: '접속 기록', html: html };
  });
  App.acts['ll-staff'] = function (el) { App.ui.ll.staff = el.value; App.refresh(); };
  App.acts['ll-type'] = function (el) { App.ui.ll.type = el.getAttribute('data-v'); App.refresh(); };

  /* ================= 공지 관리 ================= */
  App.route('/notices', function () {
    var s = S(); var list = s.notices.slice().sort(function (a, b) { return b.at - a.at; });
    var html = head('공지 관리', primary('공지 등록', 'notice-add'));
    html += '<div class="mt-8">' + App.table({
      cols: [{ h: '제목' }, { h: '중요' }, { h: '작성자' }, { h: '등록일' }, { h: '읽은 직원', right: true }, { h: '관리', right: true, tdcls: 'act' }],
      rows: list.map(function (n) {
        return { act: 'notice-view', actAttrs: ' data-id="' + n.id + '"', label: n.title + ' 읽은 직원 보기', cells: ['<span style="display:inline-block;max-width:420px;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom">' + esc(n.title) + '</span>', n.important ? App.badge('중요', 'pink') : '<span class="muted">—</span>', esc(App.staff(n.by).name), '<span class="muted">' + F.date(n.at) + '</span>', n.readBy.length + '/' + s.staff.length,
          '<button type="button" class="icon-btn lift" style="position:relative;z-index:2" data-act="notice-del" data-id="' + n.id + '" aria-label="' + esc(n.title) + ' 삭제">' + I('x', 'i16') + '</button>'],
          card: { title: esc(n.title), meta: F.date(n.at) + ' · 읽음 ' + n.readBy.length + '/' + s.staff.length, side: n.important ? App.badge('중요', 'pink') : '' } };
      })
    }) + '</div>';
    return { title: '공지 관리', html: html };
  });
  App.acts['notice-view'] = function (el) {
    var s = S(); var n = s.notices.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    App.dialog({ title: n.title, desc: esc(App.staff(n.by).name) + ' · ' + F.dt(n.at), body: '<p style="white-space:pre-wrap">' + esc(n.body) + '</p><h2 class="mt-6">읽은 직원 ' + n.readBy.length + '/' + s.staff.length + '</h2><ul class="result-list mt-2">' + s.staff.map(function (st) { var r = n.readBy.indexOf(st.id) >= 0; return '<li style="min-height:44px">' + person(st.id, 24) + App.badge(r ? '읽음' : '안 읽음', r ? 'lime' : 'zinc') + '</li>'; }).join('') + '</ul>' });
  };
  App.acts['notice-del'] = function (el) {
    var s = S(); var n = s.notices.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    App.confirm('공지를 삭제할까요?', '"' + esc(n.title) + '"<br>상담원 공지사항 목록에서도 사라집니다.', '삭제', function () { s.notices = s.notices.filter(function (x) { return x.id !== n.id; }); App.save(); App.refresh(); App.toast('공지를 삭제했습니다', n.title); }, { danger: true });
  };
  App.acts['notice-add'] = function () {
    App.dialog({ title: '공지 등록', desc: '등록하면 상담원 화면 공지사항에 새 공지로 표시됩니다.',
      body: '<form id="nf" novalidate><div class="field"><label for="nf-t">제목</label><input class="input" id="nf-t" name="title"></div><div class="field"><label for="nf-b">내용</label><textarea class="textarea" id="nf-b" name="body" rows="5"></textarea></div><div class="mt-4"><label class="check"><input type="checkbox" name="imp"><span class="box">' + App.checkSvg() + '</span><span class="lbl">중요 공지</span><span class="desc">목록에 중요 표시가 붙습니다.</span></label></div></form>',
      actions: '<button type="button" class="btn btn-plain" data-close>취소</button><button type="button" class="btn btn-primary" data-save>등록</button>',
      onMount: function (h) { h.el.querySelector('[data-save]').addEventListener('click', function () {
        var f = h.el.querySelector('#nf'); var s = S();
        if (!f.elements.title.value.trim()) return App.fieldError(f.elements.title, '제목을 입력하세요');
        if (!f.elements.body.value.trim()) return App.fieldError(f.elements.body, '내용을 입력하세요');
        var id = 'N-' + (Math.max.apply(null, s.notices.map(function (n) { return +n.id.slice(2); }).concat([118])) + 1);
        s.notices.unshift({ id: id, title: f.elements.title.value.trim(), body: f.elements.body.value.trim(), important: f.elements.imp.checked, at: App.stamp(), by: App.me().id, readBy: [App.me().id] });
        App.save(); h.close(true); App.refresh(); App.toast('공지를 등록했습니다', '상담원 화면 공지사항에 새 공지로 표시됩니다');
      }); } });
  };

  /* ================= 알림톡 문구 ================= */
  App.route('/templates', function () {
    var s = S();
    var used = {}; Object.keys(s.autoSend).forEach(function (k) { if (s.autoSend[k].on) used[s.autoSend[k].template] = k; });
    var html = head('알림톡·문자 문구', primary('문구 추가', 'tpl-add'), '<p class="text mt-2">상담원이 문자 보내기에서 고르는 자주 쓰는 문구와 자동 발송 문구입니다. {고객명} {모델} {접수번호} {금액} {결제링크}는 보낼 때 채워집니다.</p>');
    html += '<div class="mt-8">' + App.table({
      cols: [{ h: '문구 이름' }, { h: '종류' }, { h: '쓰는 상황' }, { h: '자동 발송' }, { h: '수정일' }],
      rows: s.templates.map(function (t) { return { act: 'tpl-edit', actAttrs: ' data-id="' + t.id + '"', label: t.name + ' 수정', cells: ['<span style="font-weight:500">' + esc(t.name) + '</span>', esc(t.kind), esc(t.situation), used[t.id] ? App.badge('사용', 'lime') : '<span class="muted">—</span>', '<span class="muted">' + esc(t.updated) + '</span>'], card: { title: esc(t.name), meta: esc(t.kind) + ' · ' + esc(t.situation), side: used[t.id] ? App.badge('사용', 'lime') : '' } }; })
    }) + '</div>';
    return { title: '알림톡 문구', html: html };
  });
  function tplDialog(t) {
    var isNew = !t; t = t || { name: '', kind: '알림톡', situation: '직접 발송', body: '' };
    App.dialog({ title: isNew ? '문구 추가' : '문구 수정', desc: '알림톡은 발송 대행사 검수를 거친 문구만 보낼 수 있습니다. 바꾼 문구는 상담원 문자 보내기 목록에 바로 반영됩니다.',
      body: '<form id="tf" novalidate><div class="grid2"><div class="field"><label for="tf-n">문구 이름</label><input class="input" id="tf-n" name="name" value="' + esc(t.name) + '"></div><div class="field"><label for="tf-k">종류</label>' + App.select('kind', ['알림톡', '문자'], t.kind, ' id="tf-k"') + '</div></div>' +
        '<div class="field mt-6"><label for="tf-s">쓰는 상황</label><input class="input" id="tf-s" name="situation" value="' + esc(t.situation) + '"></div><div class="field"><label for="tf-b">내용</label><textarea class="textarea" id="tf-b" name="body" rows="6">' + esc(t.body) + '</textarea><div class="hint">넣을 수 있는 값: {고객명} {모델} {접수번호} {금액} {결제링크}</div></div></form>',
      actions: '<button type="button" class="btn btn-plain" data-close>취소</button><button type="button" class="btn btn-primary" data-save>저장</button>',
      onMount: function (h) { h.el.querySelector('[data-save]').addEventListener('click', function () {
        var f = h.el.querySelector('#tf'); var s = S();
        if (!f.elements.name.value.trim()) return App.fieldError(f.elements.name, '문구 이름을 입력하세요');
        if (!f.elements.body.value.trim()) return App.fieldError(f.elements.body, '내용을 입력하세요');
        if (isNew) { t = { id: 'T-' + String(s.templates.length + 1).padStart(2, '0') }; s.templates.push(t); }
        t.name = f.elements.name.value.trim(); t.kind = f.elements.kind.value; t.situation = f.elements.situation.value.trim() || '직접 발송'; t.body = f.elements.body.value; t.updated = F.date(App.stamp());
        App.save(); h.close(true); App.refresh(); App.toast(isNew ? '문구를 추가했습니다' : '문구를 저장했습니다', t.name + ' · 상담원 화면에 반영');
      }); } });
  }
  App.acts['tpl-add'] = function () { tplDialog(null); };
  App.acts['tpl-edit'] = function (el) { tplDialog(App.tpl(el.getAttribute('data-id'))); };

  /* ================= 자동 발송 (원본 Settings 배치) ================= */
  App.route('/auto-send', function () {
    var s = S();
    var d = App.ui.autoDraft || (App.ui.autoDraft = JSON.parse(JSON.stringify(s.autoSend)));
    var keys = Object.keys(d);
    var tplOpts = s.templates.map(function (t) { return [t.id, t.name + ' · ' + t.kind]; });
    var html = '<h1>자동 발송 설정</h1><hr class="hr mt-10">';
    html += keys.map(function (k, i) {
      var r = d[k];
      return (i ? '<hr class="hr soft mt-10">' : '') + '<section class="set-row mt-10"><div><h2>' + esc(k) + '</h2><p class="text">' + esc(r.desc) + '</p></div><div class="set-ctrl">' +
        App.select('tpl-' + i, tplOpts, r.template, ' data-change="auto-tpl" data-k="' + esc(k) + '" aria-label="' + esc(k) + ' 문구"') +
        '<button type="button" class="switch" role="switch" aria-checked="' + r.on + '" data-act="auto-toggle" data-k="' + esc(k) + '"><span class="track"></span>' + (r.on ? '사용' : '사용 안 함') + '</button></div></section>';
    }).join('');
    html += '<hr class="hr soft mt-10"><div class="gap-actions mt-10" style="justify-content:flex-end"><button type="button" class="btn btn-plain" data-act="auto-reset">되돌리기</button><button type="button" class="btn btn-primary" data-act="auto-save">저장</button></div>';
    return { title: '자동 발송', html: html, narrow: true };
  });
  App.acts['auto-toggle'] = function (el) { var r = App.ui.autoDraft[el.getAttribute('data-k')]; r.on = !r.on; App.refresh(); var b = document.querySelector('[data-act=auto-toggle][data-k="' + el.getAttribute('data-k') + '"]'); if (b) b.focus(); };
  App.acts['auto-tpl'] = function (el) { App.ui.autoDraft[el.getAttribute('data-k')].template = el.value; };
  App.acts['auto-reset'] = function () { App.ui.autoDraft = null; App.refresh(); App.toast('저장된 설정으로 되돌렸습니다', ''); };
  App.acts['auto-save'] = function () { var s = S(); s.autoSend = JSON.parse(JSON.stringify(App.ui.autoDraft)); App.save(); App.refresh(); var on = Object.keys(s.autoSend).filter(function (k) { return s.autoSend[k].on; }); App.toast('자동 발송 설정을 저장했습니다', '사용 ' + on.length + '개: ' + on.join(', ')); };

  /* ================= 데이터 이전 ================= */
  App.route('/migration', function () {
    var s = S(); var left = s.migrationIssues.filter(function (x) { return !x.done; }).length; var fixed = s.migrationIssues.length - left;
    var html = '<h1>데이터 이전 결과</h1><p class="text mt-2">지난 2년 상담 기록 엑셀 3개 파일(2023~2025)을 옮긴 결과입니다. 샘플 결과이며 실제 이전은 구축 단계에서 진행합니다.</p>';
    html += '<div class="kpis mt-8">' + App.kpi('이전한 상담', '70,412<small>건</small>', App.badge('원본 70,626행', 'zinc') + '<span>중복 214행 제외</span>') + App.kpi('이전한 고객', '45,108<small>명</small>', App.badge('같은 번호 1,236쌍', 'amber') + '<span>합치지 않고 표시</span>') +
      App.kpi('표기 정리', '12,930<small>건</small>', App.badge('자동', 'lime') + '<span>전화번호·날짜·금액</span>') + App.kpi('확인 필요', (214 - fixed) + '<small>건</small>', App.badge(fixed ? fixed + '건 처리' : '사람 확인', fixed ? 'lime' : 'amber') + '<span>아래 목록</span>') + '</div>';
    html += '<h2 class="mt-14">표기 정리 규칙</h2><hr class="hr mt-4"><dl class="dl"><dt>전화번호</dt><dd>01055210934 · 010 5521 0934 · 010.5521.0934 → <b style="font-weight:600">010-5521-0934</b></dd><dt>날짜</dt><dd>24/3/18 · 2024-3-18 · 2024년 3월 18일 → <b style="font-weight:600">2024.03.18</b></dd><dt>금액</dt><dd>38000 · 3.8만 · 38,000 → <b style="font-weight:600">38,000원</b></dd><dt>고객 합치기</dt><dd>이름과 전화번호가 같으면 한 고객, 번호만 같으면 각각 두고 같은 번호 표시</dd><dt>상담 구분</dt><dd>엑셀의 자유 입력(수리/AS/고장 등)을 AS·주문·일반 3가지로 정리</dd></dl>';
    html += '<div class="row-between mt-14"><h2>확인 필요 건</h2><span class="text">214건 중 샘플 ' + s.migrationIssues.length + '건</span></div>' + App.table({
      cols: [{ h: '원본 위치' }, { h: '항목' }, { h: '원본 값' }, { h: '사유' }, { h: '처리' }],
      rows: s.migrationIssues.map(function (x, i) { return { act: x.done ? null : 'mig-fix', actAttrs: ' data-i="' + i + '"', label: x.row + ' 확인', cells: ['<span class="muted">' + esc(x.row) + '</span>', esc(x.field), '<span class="mono">' + esc(x.raw) + '</span>', esc(x.reason), x.done ? App.badge('정리 완료', 'lime') + ' <span class="muted small">' + esc(x.fixed) + '</span>' : App.badge('확인 필요', 'amber')], card: { title: esc(x.field) + ' · ' + esc(x.raw), meta: esc(x.row) + ' · ' + esc(x.reason), side: x.done ? App.badge('정리 완료', 'lime') : App.badge('확인 필요', 'amber') } }; })
    });
    return { title: '데이터 이전', html: html, narrow: true };
  });
  App.acts['mig-fix'] = function (el) {
    var x = S().migrationIssues[+el.getAttribute('data-i')];
    App.dialog({ title: '원본 값 확인', desc: esc(x.row) + ' · ' + esc(x.field) + ' · ' + esc(x.reason),
      body: '<form id="mf" novalidate><div class="field"><div class="label">원본 값</div><div class="preview-box mono">' + esc(x.raw) + '</div></div><div class="field"><label for="mf-v">정리한 값</label><input class="input" id="mf-v" name="v" value="' + esc(x.fixed) + '" placeholder="' + (x.field === '날짜' ? '2024.03.18' : x.field === '전화번호' ? '010-0000-0000' : '') + '"></div></form>',
      actions: '<button type="button" class="btn btn-plain" data-close>취소</button><button type="button" class="btn btn-primary" data-save>정리 완료</button>',
      onMount: function (h) { h.el.querySelector('[data-save]').addEventListener('click', function () {
        var inp = h.el.querySelector('[name=v]'); var v = inp.value.trim();
        if (!v) return App.fieldError(inp, '정리한 값을 입력하세요');
        if (x.field === '날짜' && !/^\d{4}\.\d{2}\.\d{2}$/.test(v)) return App.fieldError(inp, '날짜는 2024.03.18 형식으로 입력하세요');
        if (x.field === '전화번호' && !/^0\d{1,2}-\d{3,4}-\d{4}$/.test(v)) return App.fieldError(inp, '전화번호는 010-0000-0000 형식으로 입력하세요');
        x.fixed = v; x.done = true; App.save(); h.close(true); App.refresh(); App.toast('정리 완료로 바꿨습니다', x.row + ' · ' + v);
      }); } });
  };

  /* ================= API 연동 ================= */
  var APIS = [
    { name: '고객 조회', method: 'GET', path: '/v1/customers?phone={전화번호}', desc: '전화번호로 고객·보유 제품·최근 상담을 돌려줍니다. AI 자동 응대가 전화 받기 전에 씁니다.' },
    { name: '상담 등록', method: 'POST', path: '/v1/consultations', desc: '외부 솔루션에서 받은 문의를 상담으로 등록합니다. 담당자는 비워 두면 배정 대기로 들어갑니다.' }
  ];
  App.route('/api', function () {
    var s = S(); var ui = App.ui_('api', { resp: null });
    var html = '<h1>외부 연동 API</h1><p class="text mt-2">채널톡·AI 자동 응대 같은 외부 솔루션이 쓸 수 있도록 열어 두는 고객 조회·상담 등록 API입니다. 테스트 호출은 샘플 응답을 돌려줍니다.</p>';
    html += '<h2 class="mt-10">연결 정보</h2><hr class="hr mt-4"><dl class="dl"><dt>기본 주소</dt><dd class="mono">api.moaon-as.example/v1</dd><dt>인증 방식</dt><dd>API 키(요청 머리글 X-Api-Key)</dd><dt>인증 키</dt><dd class="has-btn"><span class="mono">' + (s.apiKeyShown ? 'mk_live_7Qe2Tz9Lw3Rb8Nc5Yh1Kd6Pf3f9a' : 'mk_live_••••••••••••••••3f9a') + '</span><button type="button" class="btn" data-act="api-key">' + (s.apiKeyShown ? '키 가리기' : '키 보기') + '</button></dd><dt>허용 IP</dt><dd class="mono">10.20.0.0/16 · 외부 솔루션 등록 시 추가</dd><dt>호출 한도</dt><dd>분당 120회</dd></dl>';
    html += '<h2 class="mt-12">API</h2>' + App.table({
      cols: [{ h: '이름' }, { h: '메서드' }, { h: '경로' }, { h: '설명' }, { h: '테스트', right: true, tdcls: 'act' }],
      rows: APIS.map(function (a, i) { return { cells: ['<span style="font-weight:500">' + esc(a.name) + '</span>', App.badge(a.method, 'zinc'), '<span class="mono">' + esc(a.path) + '</span>', '<span style="display:inline-block;white-space:normal;min-width:200px">' + esc(a.desc) + '</span>', '<button type="button" class="btn" data-act="api-test" data-i="' + i + '">테스트 호출</button>'], card: { title: esc(a.name) + ' · ' + a.method, meta: esc(a.path), side: '<button type="button" class="btn lift" data-act="api-test" data-i="' + i + '">테스트 호출</button>' } }; })
    });
    if (ui.resp) html += '<div class="row-between mt-8"><h2>응답 · ' + esc(ui.resp.name) + '</h2><span class="text">' + ui.resp.status + ' · ' + ui.resp.ms + 'ms</span></div><pre class="resp" data-testid="api-response">' + esc(ui.resp.body) + '</pre>';
    html += '<h2 class="mt-12">호출 기록</h2>' + App.table({
      cols: [{ h: '시각' }, { h: 'API' }, { h: '결과' }, { h: '응답 시간', right: true }, { h: '호출한 곳' }],
      rows: s.apiLogs.map(function (l) { return { cells: ['<span class="muted">' + F.dt(l.at) + '</span>', esc(l.api) + ' <span class="muted">' + l.method + '</span>', App.badge(String(l.status) + (l.status < 300 ? ' 성공' : ' 실패'), l.status < 300 ? 'lime' : 'pink'), l.ms + 'ms', esc(l.by)], card: { title: esc(l.api) + ' · ' + l.status, meta: F.dt(l.at) + ' · ' + l.ms + 'ms' } }; })
    });
    return { title: 'API 연동', html: html, narrow: true };
  });
  App.acts['api-key'] = function () { var s = S(); s.apiKeyShown = !s.apiKeyShown; App.save(); App.refresh(); };
  App.acts['api-test'] = function (el) {
    var a = APIS[+el.getAttribute('data-i')]; var s = S(); var c = App.cust('C-1042');
    var last = s.consults.filter(function (x) { return x.customerId === c.id; }).sort(function (x, y) { return y.at - x.at; })[0];
    var body = a.method === 'GET'
      ? JSON.stringify({ customer: { id: c.id, name: c.name, phone: F.mask(c.phone), sameNumberCount: App.sameNumber(c).length }, products: c.products, lastConsultation: last ? { id: last.id, at: F.dt(last.at), type: last.type, symptom: last.symptom } : null }, null, 2)
      : JSON.stringify({ id: 'CS-API-' + String(s.apiLogs.length + 1).padStart(3, '0'), status: '배정 대기', customerId: c.id, type: '일반', symptom: '(테스트) 외부 솔루션 문의 등록', createdAt: F.dt(App.stamp()) }, null, 2);
    var ms = 70 + (s.apiLogs.length * 17) % 90;
    s.apiLogs.unshift({ at: App.stamp(), api: a.name, method: a.method, status: a.method === 'GET' ? 200 : 201, ms: ms, by: App.me().name + '(테스트 호출)' });
    App.ui.api.resp = { name: a.name, status: a.method === 'GET' ? 200 : 201, ms: ms, body: body };
    App.save(); App.refresh(); App.toast('테스트 호출을 보냈습니다', a.name + ' · ' + (a.method === 'GET' ? 200 : 201) + ' · ' + ms + 'ms');
  };

  App.start('admin');
})();
