/* 모아린 AS센터 — 관리자 화면(admin.html). 상담원 화면과 같은 저장소를 읽고 쓴다. */
(function () {
  'use strict';
  var App = window.App; App.APP = 'admin';
  var db = function () { return App.db; };
  var esc = App.esc, ic = App.icon, F = App.fmt;
  var routes = {};

  function kpiLink(href, label, value, unit, badge, strong, sub) {
    return '<a class="kpi-card" data-testid="kpi-card" href="' + href + '"><div class="kpi-top"><div class="kpi-label" data-testid="kpi-label">' + esc(label) + '</div><div class="kpi-badge">' + badge + '</div>' +
      '<div class="kpi-value" data-testid="kpi-value">' + value + '<small>' + esc(unit) + '</small></div></div><div class="kpi-foot"><strong>' + strong + '</strong><span>' + esc(sub) + '</span></div></a>';
  }
  function staffCell(s) { return '<span class="staff-cell">' + App.avatar(s) + '<span class="cell-stack"><strong style="font-weight:500">' + esc(s.name) + '</strong><span class="sub">' + esc(s.login) + '</span></span></span>'; }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function ipOf(id) { return '10.20.3.' + (11 + Number(String(id).replace(/\D/g, '') || 0)); }

  /* ---------- 공통 표 열 ---------- */
  function staffTable(rows, key, opts) {
    opts = opts || {};
    return App.table([
      { h: '직원', cell: staffCell },
      { h: '권한', cell: function (s) { return '<label class="sr-only" for="role-' + s.id + '">' + esc(s.name) + ' 권한</label><select class="select-sm" id="role-' + s.id + '" data-change="role" data-id="' + s.id + '"' + (s.disabled ? ' disabled' : '') + '><option value="agent"' + (s.role === 'agent' ? ' selected' : '') + '>상담원</option><option value="admin"' + (s.role === 'admin' ? ' selected' : '') + '>관리자</option></select>'; } },
      { h: '상태', cell: function (s) { return s.disabled ? '<span class="st st-fail" data-testid="staff-status" data-status="disabled">' + ic('lock') + '사용 중지</span>' : App.staffStatus(s.status); } },
      { h: '내선 번호', cell: function (s) { return '<span class="num">' + esc(s.ext) + '</span>'; } },
      { h: '오늘 처리', cls: 'num-r', cell: function (s) { return '<span class="num">' + s.done + '건</span>'; } },
      { h: '마지막 접속', cell: function (s) { return '<span class="num">' + F.when(s.last) + '</span>'; } },
      { h: '행 메뉴', hLabel: '', cls: 'cell-act', cell: function (s) { return '<button type="button" class="btn btn-ghost btn-icon" data-menu data-action="staff-menu" data-id="' + s.id + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(s.name) + ' 메뉴">' + ic('dots-vertical') + '</button>'; } }
    ], rows, { testid: opts.testid || 'main-table', key: key, check: opts.check, per: 10, unit: '명', rowAttrs: function (s) { return 'data-id="' + s.id + '"' + (App.state.flashId === s.id ? ' class="is-new"' : ''); } });
  }
  function failTable(key) {
    var rows = App.sortDesc(db().messages.filter(function (m) { return m.status === 'failed'; }));
    return App.table([
      { h: '발송 일시', cell: function (m) { return '<span class="num">' + F.dt(m.at) + '</span>'; } },
      { h: '고객', cell: function (m) { var c = App.cust(m.customerId); return esc(c.name) + ' <span class="muted num">' + esc(c.phone) + '</span>'; } },
      { h: '문구', cell: function (m) { return esc(App.KIND[m.kind] || '직접 작성'); } },
      { h: '채널', cell: function (m) { return m.channel === 'sms' ? '문자' : '알림톡'; } },
      { h: '실패 사유', cell: function (m) { return '<span class="st st-fail">' + ic('alert-circle') + esc(m.reason) + '</span>'; } },
      { h: '처리', cls: 'num-r', cell: function () { return '<a class="btn btn-outline" href="index.html#/messages">상담 화면에서 다시 보내기</a>'; } }
    ], rows, { testid: 'main-table', key: key, empty: '발송 실패가 없습니다' });
  }
  function mismatchTable(key, includeUnconfirmed) {
    var rows = App.sortDesc(db().deposits.filter(function (d) { return d.status === 'mismatch' || (includeUnconfirmed && d.status === 'unconfirmed'); }));
    return App.table([
      { h: '입금 일시', cell: function (d) { return '<span class="num">' + F.dt(d.at) + '</span>'; } },
      { h: '입금자', cell: function (d) { return esc(d.who) + '<span class="sub">' + esc(d.bank) + '</span>'; } },
      { h: '입금액', cls: 'num-r', cell: function (d) { return '<strong class="num">' + F.won(d.amount) + '</strong>'; } },
      { h: '청구액', cls: 'num-r', cell: function (d) { return d.claim ? '<span class="num">' + F.won(d.claim.amount) + '</span>' : '<span class="muted">연결 전</span>'; } },
      { h: '차액', cell: function (d) { if (!d.claim) return '<span class="st st-warn">' + ic('help') + '미확인</span>'; var diff = d.amount - d.claim.amount; return '<span class="st st-fail">' + ic('alert-triangle') + (diff > 0 ? '+' : '') + F.n(diff) + '원</span>'; } },
      { h: '추정 고객', cell: function (d) { var c = App.cust(d.claim ? d.claim.customerId : d.guess); return c ? esc(c.name) + '<span class="sub">' + esc(d.claim ? (d.claim.asId || d.claim.label) : '금액이 같은 청구 1건') + '</span>' : '—'; } },
      { h: '처리', cls: 'num-r', cell: function (d) { return '<button type="button" class="btn btn-primary" data-action="claim-link" data-id="' + d.id + '">' + ic('arrows-exchange') + '청구 연결</button>'; } }
    ], rows, { testid: 'main-table', key: key, empty: '처리할 입금 불일치가 없습니다' });
  }

  /* ---------- 운영 현황 ---------- */
  var TREND = {
    d7: { labels: ['12/4', '12/5', '12/6', '12/7', '12/8', '12/9', '12/10'], done: [96, 104, 88, 61, 99, 101, 52], recv: [101, 109, 92, 66, 97, 106, 63] },
    d30: (function () { var l = [], a = [], b = []; for (var i = 0; i < 30; i++) { l.push(i < 20 ? '11/' + (11 + i) : '12/' + (i - 19)); a.push(Math.round(95 + 14 * Math.sin(i * 0.8) + 6 * Math.cos(i * 2.1))); b.push(Math.round(98 + 12 * Math.sin(i * 0.8 + 0.4) + 7 * Math.cos(i * 1.7))); } return { labels: l, done: a, recv: b }; })(),
    month: { labels: ['12/1', '12/2', '12/3', '12/4', '12/5', '12/6', '12/7', '12/8', '12/9', '12/10'], done: [102, 98, 107, 96, 104, 88, 61, 99, 101, 52], recv: [108, 101, 111, 101, 109, 92, 66, 97, 106, 63] }
  };
  routes.overview = function () {
    var staff = db().staff, avail = staff.filter(function (s) { return s.status === 'available' && !s.disabled; }).length;
    var fails = db().messages.filter(function (m) { return m.status === 'failed'; }).length;
    var mism = db().deposits.filter(function (d) { return d.status === 'mismatch'; }).length;
    var created = db().consults.filter(function (k) { return k.created; }).length;
    var period = App.state.ovPeriod || 'd7', tab = App.state.ovTab || 'staff';
    var tr = TREND[period];
    var html = '<div class="kpi-grid" data-testid="page-first-row">' +
      kpiLink('#/staff', '상담 가능 직원', avail + '<span style="font-size:20px;font-weight:500">/' + staff.length + '</span>', '명', '<span class="badge">' + ic('headset') + '지금</span>', '통화 중 ' + staff.filter(function (s) { return s.status === 'oncall'; }).length + ' · 자리 비움 ' + staff.filter(function (s) { return s.status === 'away'; }).length, '직원 관리에서 상태 확인') +
      kpiLink('#/stats', '이번 달 상담', F.n(2912 + created), '건', '<span class="badge">' + ic('trending-up') + '+6.2%</span>', '지난달 같은 기간보다 많음 ' + ic('trending-up'), 'AS 58% · 주문 24% · 일반 18%') +
      kpiLink('index.html#/messages', '발송 실패', F.n(fails), '건', fails ? '<span class="badge badge-danger">' + ic('alert-circle') + '확인 필요</span>' : '<span class="badge">' + ic('check') + '없음</span>', fails ? '상담 화면에서 다시 보내기' : '모든 메시지 발송 완료', '번호 형식 오류·통신사 오류') +
      kpiLink('#/mismatch', '입금 불일치', F.n(mism), '건', mism ? '<span class="badge badge-danger">' + ic('alert-triangle') + '확인 필요</span>' : '<span class="badge">' + ic('check') + '없음</span>', mism ? '청구 연결로 처리' : '불일치 없음', '은행 입금 알림 자동 대조 결과') + '</div>' +
      '<section class="card card-pad" aria-labelledby="tr-t"><div class="card-head"><div><h2 class="card-title" id="tr-t">상담 처리 추이</h2><p class="card-desc">' + { d7: '최근 7일', d30: '최근 30일', month: '이번 달' }[period] + ' 일별 처리·접수 건수 <span class="legend" style="margin-left:8px"><span><i style="background:#666"></i>처리</span><span><i style="background:#111"></i>접수</span></span></p></div>' +
      '<div class="toggle-group" role="group" aria-label="기간">' + [['d7', '최근 7일'], ['d30', '최근 30일'], ['month', '이번 달']].map(function (p) { return '<button type="button" class="toggle" aria-pressed="' + (period === p[0]) + '" data-action="ov-period" data-p="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div></div>' +
      '<div style="margin-top:20px">' + App.areaChart(tr.labels, [{ values: tr.done }, { values: tr.recv }], { label: '처리 ' + sum(tr.done) + '건, 접수 ' + sum(tr.recv) + '건' }) + '</div></section>' +
      '<section class="row-gap" style="gap:16px"><div class="table-bar"><div class="tabs" role="tablist" aria-label="확인할 목록">' +
      [['staff', '직원 상태', staff.length], ['fails', '발송 실패', fails], ['mismatch', '입금 불일치', mism]].map(function (t) { return '<button type="button" class="tab" role="tab" aria-selected="' + (tab === t[0]) + '" data-action="ov-tab" data-t="' + t[0] + '">' + t[1] + ' <span class="badge-count">' + t[2] + '</span></button>'; }).join('') +
      '</div><div class="bar-actions"><a class="btn btn-outline" href="#/stats">' + ic('chart-bar') + '통계 보기</a><button type="button" class="btn btn-outline" data-action="staff-add">' + ic('plus') + '직원 추가</button></div></div>' +
      (tab === 'staff' ? staffTable(staff, 'ov-staff', { check: true }) : tab === 'fails' ? failTable('ov-fail') : mismatchTable('ov-mism', false)) + '</section>';
    return { nav: 'overview', title: '운영 현황', crumbs: [{ label: '관리자' }], html: html };
  };
  App.actions['ov-period'] = function (el) { App.state.ovPeriod = el.dataset.p; App.refresh(); };
  App.actions['ov-tab'] = function (el) { App.state.ovTab = el.dataset.t; App.refresh(); var t = document.querySelector('.tab[data-t="' + el.dataset.t + '"]'); if (t) t.focus(); };

  /* ---------- 직원 관리 ---------- */
  routes.staff = function () {
    var s = db().staff; var c = function (st) { return s.filter(function (x) { return x.status === st && !x.disabled; }).length; };
    var html = '<div class="table-bar" data-testid="page-first-row"><div class="status-sum" aria-label="직원 상태 요약">' +
      '<span class="st st-done">' + ic('circle-check-filled') + '상담 가능 ' + c('available') + '</span><span class="st">' + ic('phone-call') + '통화 중 ' + c('oncall') + '</span><span class="st">' + ic('clock') + '자리 비움 ' + c('away') + '</span><span class="st">' + ic('logout') + '퇴근 ' + c('off') + '</span></div>' +
      '<div class="bar-actions"><button type="button" class="btn btn-primary" data-action="staff-add">' + ic('user-plus') + '직원 추가</button></div></div>' +
      '<p class="muted" style="margin-top:-12px">상담원이 옆 메뉴 아래 ‘내 상태’에서 바꾼 값이 바로 반영됩니다. 관리자 권한 직원만 관리자 화면 링크가 보입니다.</p>' +
      staffTable(s, 'staff', { check: false });
    App.state.flashId = null;
    return { nav: 'staff', title: '직원 관리', crumbs: [{ label: '관리자' }], html: html };
  };
  App.changes.role = function (el) {
    var s = App.staff(el.dataset.id); var me = App.me();
    if (s.id === me.id && el.value !== 'admin') { App.toast('내 권한은 바꿀 수 없습니다', '다른 관리자에게 요청하세요', 'fail'); el.value = 'admin'; return; }
    s.role = el.value; App.save(); App.toast('권한을 바꿨습니다', s.name + ' → ' + (s.role === 'admin' ? '관리자' : '상담원')); App.refresh();
  };
  App.actions['staff-menu'] = function (el) {
    var s = App.staff(el.dataset.id);
    App.menu(el, '<div class="menu-label"><strong>' + esc(s.name) + '</strong>' + esc(s.login) + '</div><div class="menu-sep"></div>' +
      '<button type="button" class="menu-item" role="menuitem" data-action="staff-reset" data-id="' + s.id + '">' + ic('key') + '비밀번호 초기화</button>' +
      '<button type="button" class="menu-item danger" role="menuitem" data-action="staff-disable" data-id="' + s.id + '">' + ic('lock') + (s.disabled ? '사용 다시 허용' : '사용 중지') + '</button>');
  };
  App.actions['staff-reset'] = function (el) {
    var s = App.staff(el.dataset.id);
    App.confirm({ title: '비밀번호를 초기화할까요?', text: s.name + '(' + s.login + ')에게 임시 비밀번호를 문자로 보냅니다. 다음 로그인 때 새 비밀번호를 정해야 합니다.', ok: '초기화' }).then(function (y) { if (y) App.toast('비밀번호를 초기화했습니다', s.name + '에게 임시 비밀번호 문자 발송'); });
  };
  App.actions['staff-disable'] = function (el) {
    var s = App.staff(el.dataset.id);
    if (s.id === App.me().id) { App.toast('내 계정은 사용 중지할 수 없습니다', '', 'fail'); return; }
    App.confirm({ title: s.disabled ? '사용을 다시 허용할까요?' : '이 계정을 사용 중지할까요?', text: s.disabled ? s.name + ' 계정으로 다시 로그인할 수 있습니다.' : s.name + ' 계정은 로그인할 수 없게 됩니다. 상담 기록은 그대로 남습니다.', ok: s.disabled ? '허용' : '사용 중지', danger: !s.disabled })
      .then(function (y) { if (!y) return; s.disabled = !s.disabled; App.save(); App.toast(s.disabled ? '사용 중지했습니다' : '사용을 허용했습니다', s.name); App.refresh(); });
  };
  App.actions['staff-add'] = function () {
    App.dialog({ title: '직원 추가', desc: '아이디와 권한을 정하면 임시 비밀번호가 문자로 발송됩니다.',
      body: '<div class="form-grid"><div class="field"><label for="s-name">이름<span class="req" aria-hidden="true">*</span></label><input class="input" id="s-name"><div class="field-error" id="s-name-err"></div></div>' +
        '<div class="field"><label for="s-login">아이디<span class="req" aria-hidden="true">*</span></label><input class="input" id="s-login" placeholder="예: minji.kang" autocapitalize="off"><div class="field-error" id="s-login-err"></div></div>' +
        '<div class="field"><label for="s-role">권한</label><select class="select" id="s-role"><option value="agent">상담원</option><option value="admin">관리자</option></select></div>' +
        '<div class="field"><label for="s-ext">내선 번호</label><input class="input num" id="s-ext" value="' + (209 + db().staff.length - 7) + '" inputmode="numeric"></div></div>',
      foot: '<button type="button" class="btn btn-outline" data-close>취소</button><button type="button" class="btn btn-primary" data-role="save">저장</button>',
      onOpen: function (dl, layer) {
        dl.querySelector('[data-role=save]').addEventListener('click', function () {
          var name = dl.querySelector('#s-name').value.trim(), login = dl.querySelector('#s-login').value.trim(); var bad = false;
          ['s-name', 's-login'].forEach(function (i) { dl.querySelector('#' + i).removeAttribute('aria-invalid'); dl.querySelector('#' + i + '-err').textContent = ''; });
          if (!name) { dl.querySelector('#s-name').setAttribute('aria-invalid', 'true'); dl.querySelector('#s-name-err').textContent = '이름을 입력하세요'; bad = true; }
          if (!/^[a-z][a-z0-9._]{2,}$/.test(login)) { dl.querySelector('#s-login').setAttribute('aria-invalid', 'true'); dl.querySelector('#s-login-err').textContent = '영문 소문자로 시작, 3자 이상'; bad = true; }
          else if (db().staff.some(function (s) { return s.login === login; })) { dl.querySelector('#s-login').setAttribute('aria-invalid', 'true'); dl.querySelector('#s-login-err').textContent = '이미 쓰는 아이디입니다'; bad = true; }
          if (bad) return;
          var s = { id: 'S' + App.nextSeq(), name: name, login: login, role: dl.querySelector('#s-role').value, title: dl.querySelector('#s-role').value === 'admin' ? '관리자' : '상담원', ext: dl.querySelector('#s-ext').value.trim() || '—', status: 'off', img: null, done: 0, last: '' };
          db().staff.unshift(s); App.save(); layer.dirty = false; layer.close(); App.state.flashId = s.id;
          App.toast('직원을 추가했습니다', name + ' · 임시 비밀번호 문자 발송');
          if (location.hash !== '#/staff' && location.hash !== '#/overview') location.hash = '#/staff'; else App.refresh();
        });
      } });
  };

  /* ---------- 통계 ---------- */
  var STATS = {
    today: { labels: ['09시', '10시', '11시', '12시', '13시', '14시'], as: [5, 6, 4, 2, 4, 3], order: [2, 2, 1, 1, 2, 1], gen: [1, 2, 1, 0, 1, 0] },
    d7: { labels: ['12/4', '12/5', '12/6', '12/7', '12/8', '12/9', '12/10'], as: [58, 61, 52, 37, 57, 60, 21], order: [24, 25, 21, 14, 23, 24, 9], gen: [19, 23, 19, 15, 17, 22, 8] },
    d30: (function () { var l = [], a = [], o = [], g = []; for (var i = 0; i < 30; i++) { l.push(i < 20 ? '11/' + (11 + i) : '12/' + (i - 19)); a.push(Math.round(56 + 8 * Math.sin(i * 0.8))); o.push(Math.round(23 + 4 * Math.cos(i * 1.1))); g.push(Math.round(18 + 3 * Math.sin(i * 1.9))); } return { labels: l, as: a, order: o, gen: g }; })(),
    month: { labels: ['12/1', '12/2', '12/3', '12/4', '12/5', '12/6', '12/7', '12/8', '12/9', '12/10'], as: [63, 60, 64, 58, 61, 52, 37, 57, 60, 21], order: [25, 23, 27, 24, 25, 21, 14, 23, 24, 9], gen: [20, 18, 20, 19, 23, 19, 15, 17, 22, 8] }
  };
  routes.stats = function () {
    var p = App.state.stPeriod || 'd7'; var d = STATS[p];
    var tot = function (k) { return sum(d[k]); };
    var all = tot('as') + tot('order') + tot('gen');
    var rows = d.labels.map(function (l, i) { var r = d.as[i] + d.order[i] + d.gen[i]; return { id: l, label: l, recv: r, done: Math.round(r * 0.94), avg: (1.2 + (i % 4) * 0.3).toFixed(1) }; }).reverse();
    var html = '<div class="table-bar" data-testid="page-first-row"><div class="toggle-group" role="group" aria-label="기간">' + [['today', '오늘'], ['d7', '최근 7일'], ['d30', '최근 30일'], ['month', '이번 달']].map(function (x) { return '<button type="button" class="toggle" aria-pressed="' + (p === x[0]) + '" data-action="st-period" data-p="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<span class="muted">' + ic('info-circle', 'icon-sm') + ' 합계 ' + F.n(all) + '건 · AS ' + F.n(tot('as')) + ' · 주문 ' + F.n(tot('order')) + ' · 일반 ' + F.n(tot('gen')) + '</span>' +
      '<div class="bar-actions"><button type="button" class="btn btn-primary" data-action="stats-csv">' + ic('file-spreadsheet') + '엑셀 내려받기</button></div></div>' +
      '<section class="card card-pad" aria-labelledby="sb-t"><div class="card-head"><div><h2 class="card-title" id="sb-t">상담 유형별 처리 현황</h2><p class="card-desc">쌓은 막대 · <span class="legend"><span><i style="background:#000"></i>AS</span><span><i style="background:#737373"></i>주문</span><span><i style="background:#c4c4c4"></i>일반</span></span></p></div></div>' +
      '<div style="margin-top:16px">' + App.barChart(d.labels, [{ values: d.as }, { values: d.order }, { values: d.gen }], { label: '유형별 상담 건수' }) + '</div></section>' +
      '<div class="two-col"><section class="row-gap"><h2 class="section-title">기간별 처리</h2>' + App.table([
        { h: '기간', cell: function (r) { return '<span class="num">' + esc(r.label) + '</span>'; } },
        { h: '접수', cls: 'num-r', cell: function (r) { return '<span class="num">' + r.recv + '</span>'; } },
        { h: '완료', cls: 'num-r', cell: function (r) { return '<span class="num">' + r.done + '</span>'; } },
        { h: '평균 처리 시간', cls: 'num-r', cell: function (r) { return '<span class="num">' + r.avg + '일</span>'; } }
      ], rows, { testid: 'main-table', key: 'st-' + p, per: 7 }) + '</section>' +
      '<section class="row-gap"><h2 class="section-title">직원별 처리</h2>' + App.table([
        { h: '직원', cell: staffCell },
        { h: '상담', cls: 'num-r', cell: function (s) { return '<span class="num">' + Math.round(s.done * ({ today: 1, d7: 6.2, d30: 25.4, month: 8.8 }[p])) + '</span>'; } },
        { h: 'AS 비율', cls: 'num-r', cell: function (s) { return '<span class="num">' + (48 + (s.done * 3) % 20) + '%</span>'; } }
      ], db().staff.filter(function (s) { return s.done; }), { key: 'st-staff', per: 7, unit: '명' }) + '</section></div>';
    return { nav: 'stats', title: '통계', crumbs: [{ label: '관리자' }], html: html };
  };
  App.actions['st-period'] = function (el) { App.state.stPeriod = el.dataset.p; App.refresh(); };
  App.actions['stats-csv'] = function () {
    var p = App.state.stPeriod || 'd7'; var d = STATS[p];
    var csv = '﻿기간,AS,주문,일반,합계\n' + d.labels.map(function (l, i) { return [l, d.as[i], d.order[i], d.gen[i], d.as[i] + d.order[i] + d.gen[i]].join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = '상담통계_' + p + '.csv'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 100);
    App.toast('엑셀 파일을 만들었습니다', '상담통계_' + p + '.csv · ' + d.labels.length + '행');
  };

  /* ---------- 고객정보 열람 기록 ---------- */
  routes['access-logs'] = function () {
    var fs = App.state.alStaff || '', fp = App.state.alPeriod || 'all';
    var rows = App.sortDesc(db().accessLogs).filter(function (l) { return (!fs || l.staffId === fs) && (fp === 'all' || App.isToday(l.at)); });
    var html = '<div class="table-bar" data-testid="page-first-row"><span class="inline">' + ic('shield-lock') + '<strong>모든 고객 정보 열람은 자동 기록됩니다</strong><span class="muted">· 보관 1년 · 누가·언제·어떤 고객</span></span>' +
      '<div class="bar-actions"><label class="sr-only" for="al-staff">직원</label><select class="select" id="al-staff" style="width:140px" data-change="al-staff"><option value="">전체 직원</option>' + db().staff.map(function (s) { return '<option value="' + s.id + '"' + (fs === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>' +
      '<label class="sr-only" for="al-period">기간</label><select class="select" id="al-period" style="width:130px" data-change="al-period"><option value="all">전체 기간</option><option value="today"' + (fp === 'today' ? ' selected' : '') + '>오늘</option></select></div></div>' +
      App.table([
        { h: '열람 일시', cell: function (l) { return '<span class="num">' + F.dtFull(l.at) + '</span>'; } },
        { h: '직원', cell: function (l) { var s = App.staff(l.staffId); return s ? staffCell(s) : '—'; } },
        { h: '고객', cell: function (l) { var c = App.cust(l.customerId); return c ? esc(c.name) + ' <span class="muted num">' + esc(c.phone) + '</span>' : '—'; } },
        { h: '열람 화면', cell: function (l) { return '<span class="badge badge-muted">' + esc(l.screen) + '</span>'; } },
        { h: '접속 IP', cell: function (l) { return '<span class="num">' + esc(l.ip) + '</span>'; } }
      ], rows, { testid: 'main-table', key: 'al', per: 10, empty: '조건에 맞는 열람 기록이 없습니다' });
    return { nav: 'access-logs', title: '고객정보 열람 기록', crumbs: [{ label: '관리자' }, { label: '보안' }], html: html };
  };
  App.changes['al-staff'] = function (el) { App.state.alStaff = el.value; App.state.pg_al = 1; App.refresh(); };
  App.changes['al-period'] = function (el) { App.state.alPeriod = el.value; App.state.pg_al = 1; App.refresh(); };

  /* ---------- 접속 기록 ---------- */
  routes['login-logs'] = function () {
    var all = App.sortDesc(db().loginLogs); var today = all.filter(function (l) { return App.isToday(l.at); });
    var k = App.state.llKind || '';
    var rows = all.filter(function (l) { return !k || l.kind === k; });
    var lab = { login: ['login', '로그인', ''], logout: ['logout', '로그아웃', ''], fail: ['alert-circle', '로그인 실패', 'st-fail'] };
    var html = '<div class="table-bar" data-testid="page-first-row"><span class="inline" style="gap:16px"><span><span class="muted">오늘 로그인</span> <strong class="num" style="font-size:18px">' + today.filter(function (l) { return l.kind === 'login'; }).length + '회</strong></span><span><span class="muted">실패</span> <strong class="num" style="font-size:18px">' + today.filter(function (l) { return l.kind === 'fail'; }).length + '회</strong></span><span><span class="muted">로그아웃</span> <strong class="num" style="font-size:18px">' + today.filter(function (l) { return l.kind === 'logout'; }).length + '회</strong></span></span>' +
      '<div class="toggle-group" role="group" aria-label="구분" style="margin-left:auto">' + [['', '전체'], ['login', '로그인'], ['logout', '로그아웃'], ['fail', '실패']].map(function (x) { return '<button type="button" class="toggle" aria-pressed="' + (k === x[0]) + '" data-action="ll-kind" data-k="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
      App.table([
        { h: '접속 일시', cell: function (l) { return '<span class="num">' + F.dtFull(l.at) + '</span>'; } },
        { h: '직원', cell: function (l) { var s = App.staff(l.staffId); return s ? esc(s.name) + ' <span class="muted">(' + esc(s.login) + ')</span>' : '—'; } },
        { h: '구분', cell: function (l) { var m = lab[l.kind]; return '<span class="st ' + m[2] + '">' + ic(m[0]) + m[1] + '</span>'; } },
        { h: 'IP', cell: function (l) { return '<span class="num">' + esc(l.ip) + '</span>'; } },
        { h: '브라우저', cell: function (l) { return esc(l.device); } }
      ], rows, { testid: 'main-table', key: 'll', per: 10 });
    return { nav: 'login-logs', title: '접속 기록', crumbs: [{ label: '관리자' }, { label: '보안' }], html: html };
  };
  App.actions['ll-kind'] = function (el) { App.state.llKind = el.dataset.k; App.state.pg_ll = 1; App.refresh(); };

  /* ---------- 알림톡 문구 ---------- */
  function hl(body) { return esc(body).replace(/#\{([^}]+)\}/g, '<span class="var">#{$1}</span>'); }
  routes.templates = function () {
    var f = App.state.tplF || '';
    var list = db().templates.filter(function (t) { return !f || t.review === f; });
    var html = '<div class="table-bar" data-testid="page-first-row"><button type="button" class="btn btn-primary" data-action="tpl-edit">' + ic('plus') + '문구 추가</button>' +
      '<div class="toggle-group" role="group" aria-label="심사 상태">' + [['', '전체 ' + db().templates.length], ['approved', '승인'], ['pending', '심사 중']].map(function (x) { return '<button type="button" class="toggle" aria-pressed="' + (f === x[0]) + '" data-action="tpl-f" data-f="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<span class="muted" style="margin-left:auto">' + ic('info-circle', 'icon-sm') + ' 알림톡 문구는 발신 프로필 심사 후 사용 · #{변수}는 발송 때 채워짐</span></div>' +
      '<div class="tpl-grid">' + list.map(function (t) {
        return '<article class="card tpl-card' + (App.state.flashId === t.id ? ' is-new' : '') + '"><div class="inline" style="justify-content:space-between"><h2 class="card-title">' + esc(t.name) + '</h2>' + (t.review === 'approved' ? '<span class="st st-done">' + ic('circle-check-filled') + '승인</span>' : '<span class="st">' + ic('clock') + '심사 중</span>') + '</div>' +
          '<div class="tpl-body">' + hl(t.body) + '</div><div class="inline" style="justify-content:space-between"><span class="muted" style="font-size:12px">자동 발송 ' + (db().autoRules.filter(function (r) { return r.templateId === t.id && r.on; }).length ? '사용 중' : '안 씀') + '</span><button type="button" class="btn btn-outline" data-action="tpl-edit" data-id="' + t.id + '">' + ic('edit') + '편집</button></div></article>';
      }).join('') + '</div>';
    App.state.flashId = null;
    return { nav: 'templates', title: '알림톡 문구', crumbs: [{ label: '관리자' }, { label: '문자·알림톡' }], html: html };
  };
  App.actions['tpl-f'] = function (el) { App.state.tplF = el.dataset.f; App.refresh(); };
  App.actions['tpl-edit'] = function (el) {
    var t = el.dataset.id ? App.tpl(el.dataset.id) : null;
    App.drawer({ title: t ? '문구 편집 · ' + t.name : '문구 추가', desc: '변수: #{고객명} #{제품명} #{접수번호} #{금액} #{결제링크} #{택배사} #{송장번호}',
      body: '<div class="field"><label for="t-name">문구 이름</label><input class="input" id="t-name" value="' + esc(t ? t.name : '') + '"><div class="field-error" id="t-name-err"></div></div>' +
        '<div class="field"><label for="t-body">본문</label><textarea class="textarea" id="t-body" rows="8">' + esc(t ? t.body : '[모아린 AS센터] #{고객명}님, ') + '</textarea><div class="field-error" id="t-body-err"></div></div>' +
        '<p class="field-hint">' + (t && t.review === 'approved' ? '승인된 문구를 고치면 다시 심사를 받습니다(심사 중에는 문자로만 발송).' : '저장하면 심사를 요청합니다.') + '</p>',
      foot: '<button type="button" class="btn btn-primary btn-lg" data-role="save">저장</button><button type="button" class="btn btn-outline btn-lg" data-close>닫기</button>',
      onOpen: function (dr, layer) {
        dr.querySelector('[data-role=save]').addEventListener('click', function () {
          var name = dr.querySelector('#t-name').value.trim(), body = dr.querySelector('#t-body').value.trim();
          if (!name) { dr.querySelector('#t-name').setAttribute('aria-invalid', 'true'); dr.querySelector('#t-name-err').textContent = '문구 이름을 입력하세요'; return; }
          if (body.length < 10) { dr.querySelector('#t-body').setAttribute('aria-invalid', 'true'); dr.querySelector('#t-body-err').textContent = '본문을 10자 이상 입력하세요'; return; }
          var changed = !t || t.body !== body;
          if (!t) { t = { id: 'T' + App.nextSeq(), name: name, kind: 'manual', review: 'pending', body: body }; db().templates.unshift(t); }
          else { t.name = name; if (t.body !== body) { t.body = body; t.review = 'pending'; } }
          App.save(); layer.dirty = false; layer.close(); App.state.flashId = t.id;
          App.toast('문구를 저장했습니다', changed ? name + ' · 심사 요청됨' : name); App.refresh();
        });
      } });
  };

  /* ---------- 자동 발송 규칙 ---------- */
  routes['auto-rules'] = function () {
    var r = db().autoRules; var on = r.filter(function (x) { return x.on; }).length;
    var html = '<div class="table-bar" data-testid="page-first-row"><span class="inline"><strong style="font-size:18px" class="num">켜진 규칙 ' + on + '개 / ' + r.length + '개</strong><span class="muted">· 상담원이 상담을 저장하거나 AS 단계를 바꿀 때 자동으로 보냅니다</span></span></div>' +
      App.table([
        { h: '상황', cell: function (x) { return '<strong style="font-weight:500">' + esc(x.when) + '</strong>'; } },
        { h: '보낼 문구', cell: function (x) { return x.templateId ? esc(App.tpl(x.templateId).name) : '<span class="muted">화면 알림(알림 종)</span>'; } },
        { h: '채널', cell: function (x) { return esc(x.channel); } },
        { h: '오늘 발송', cls: 'num-r', cell: function (x) { var n = db().messages.filter(function (m) { return m.auto && m.kind === x.trigger && App.isToday(m.at); }).length; return '<span class="num">' + n + '건</span>'; } },
        { h: '켬/끔', cell: function (x) { return '<button type="button" class="switch" role="switch" aria-checked="' + x.on + '" data-action="rule-toggle" data-id="' + x.id + '" aria-label="' + esc(x.when) + ' 자동 발송"><span class="track" aria-hidden="true"></span><span class="sw-text">' + (x.on ? '켬' : '끔') + '</span></button>'; } }
      ], r, { testid: 'main-table', key: 'rules', per: 10, unit: '개' });
    return { nav: 'auto-rules', title: '자동 발송 규칙', crumbs: [{ label: '관리자' }, { label: '문자·알림톡' }], html: html };
  };
  App.actions['rule-toggle'] = function (el) {
    var r = App.by(db().autoRules, el.dataset.id); r.on = !r.on; App.save();
    App.toast(r.on ? '자동 발송을 켰습니다' : '자동 발송을 껐습니다', r.when + ' — 상담 화면에 바로 적용'); App.refresh();
    var b = document.querySelector('[data-action=rule-toggle][data-id="' + r.id + '"]'); if (b) b.focus();
  };

  /* ---------- 입금 불일치 ---------- */
  routes.mismatch = function () {
    var d = db().deposits; var m = d.filter(function (x) { return x.status === 'mismatch'; }).length, u = d.filter(function (x) { return x.status === 'unconfirmed'; }).length;
    var html = '<div class="table-bar" data-testid="page-first-row"><span class="inline" style="gap:16px"><span class="st st-fail" style="height:28px;font-size:13px">' + ic('alert-triangle') + '금액 불일치 ' + m + '건</span><span class="st st-warn" style="height:28px;font-size:13px">' + ic('help') + '미확인 ' + u + '건</span><span class="muted">· 은행 입금 알림을 청구와 자동 대조한 결과입니다</span></span>' +
      '<div class="bar-actions"><a class="btn btn-outline" href="index.html#/deposits">' + ic('building-bank') + '전체 입금 내역</a></div></div>' + mismatchTable('mism', true) +
      '<section class="row-gap"><h2 class="section-title">최근 처리</h2>' + App.table([
        { h: '입금 일시', cell: function (x) { return '<span class="num">' + F.dt(x.at) + '</span>'; } },
        { h: '입금자', cell: function (x) { return esc(x.who); } },
        { h: '입금액', cls: 'num-r', cell: function (x) { return '<span class="num">' + F.won(x.amount) + '</span>'; } },
        { h: '확인 상태', cell: function (x) { return App.depStateA(x); } },
        { h: '처리 메모', cls: 'ell', cell: function (x) { return esc(x.memo || '—'); } }
      ], App.sortDesc(d.filter(function (x) { return x.status === 'manual'; })), { key: 'mism-done', empty: '아직 수동 처리한 입금이 없습니다' }) + '</section>';
    return { nav: 'mismatch', title: '입금 불일치', crumbs: [{ label: '관리자' }, { label: '문자·결제' }], html: html };
  };
  App.depStateA = function (d) { return d.status === 'manual' ? '<span class="st st-done">' + ic('user-check') + '수동 확인</span>' : d.status === 'auto' ? '<span class="st st-done">' + ic('circle-check-filled') + '자동 확인</span>' : '<span class="st st-fail">' + ic('alert-triangle') + '확인 필요</span>'; };
  App.actions['claim-link'] = function (el) {
    var d = App.by(db().deposits, el.dataset.id);
    var claims = db().payments.filter(function (p) { return p.status === 'pending'; }).map(function (p) { return { key: p.id, label: p.asId + ' · ' + App.cust(p.customerId).name + ' · ' + F.won(p.amount), amount: p.amount, customerId: p.customerId, asId: p.asId, payId: p.id }; });
    if (d.claim && !d.claim.payId) claims.unshift({ key: 'cur', label: (d.claim.asId || d.claim.label) + ' · ' + App.cust(d.claim.customerId).name + ' · ' + F.won(d.claim.amount), amount: d.claim.amount, customerId: d.claim.customerId, asId: d.claim.asId, payId: null });
    var cur = d.claim && d.claim.payId ? d.claim.payId : (claims[0] ? claims[0].key : '');
    if (!d.claim && d.guess) { var g = claims.filter(function (c) { return c.customerId === d.guess; })[0]; if (g) cur = g.key; }
    App.dialog({ title: '청구 연결', desc: esc(d.who + ' · ' + d.bank + ' · 입금 ' + F.won(d.amount) + ' · ' + F.dt(d.at)), testid: 'claim-dialog',
      body: '<div class="field"><label for="cl-sel">연결할 청구</label><select class="select" id="cl-sel">' + claims.map(function (c) { return '<option value="' + c.key + '"' + (c.key === cur ? ' selected' : '') + '>' + esc(c.label) + '</option>'; }).join('') + '</select></div>' +
        '<div class="preview" id="cl-diff"></div>' +
        '<div class="field"><label for="cl-memo">차액 처리 메모</label><textarea class="textarea" id="cl-memo" rows="2" placeholder="예: 고객이 송금 수수료 차감 — 차액 면제"></textarea><div class="field-error" id="cl-err"></div></div>',
      foot: '<button type="button" class="btn btn-outline" data-close>취소</button><button type="button" class="btn btn-primary" data-role="ok">' + ic('check') + '확인 처리</button>',
      onOpen: function (dl, layer) {
        function pick() { var k = dl.querySelector('#cl-sel').value; return claims.filter(function (c) { return c.key === k; })[0]; }
        function diff() { var c = pick(); var df = c ? d.amount - c.amount : 0; dl.querySelector('#cl-diff').innerHTML = c ? '청구액 ' + F.won(c.amount) + ' · 입금액 ' + F.won(d.amount) + ' → <strong>' + (df === 0 ? '금액 일치' : '차액 ' + (df > 0 ? '+' : '') + F.n(df) + '원') + '</strong>' : '연결할 청구가 없습니다'; return df; }
        diff(); dl.querySelector('#cl-sel').addEventListener('change', diff);
        dl.querySelector('[data-role=ok]').addEventListener('click', function () {
          var c = pick(); var df = diff(); var memo = dl.querySelector('#cl-memo').value.trim();
          if (!c) return;
          if (df !== 0 && !memo) { dl.querySelector('#cl-memo').setAttribute('aria-invalid', 'true'); dl.querySelector('#cl-err').textContent = '차액이 있으면 처리 메모를 남기세요'; return; }
          d.claim = { asId: c.asId, payId: c.payId, amount: c.amount, customerId: c.customerId, label: c.asId ? '' : c.label };
          d.status = 'manual'; d.memo = memo || '금액 일치 확인'; d.by = App.me().id;
          if (c.payId) { var p = App.by(db().payments, c.payId); if (p && p.status !== 'paid') { p.status = 'paid'; p.paidAt = App.stamp(); } }
          App.save(); layer.dirty = false; layer.close();
          App.toast('입금을 확인 처리했습니다', d.who + ' · 수동 확인 — 불일치 목록에서 빠짐'); App.refresh();
        });
      } });
  };

  /* ---------- 공지 관리 ---------- */
  routes.notices = function () {
    var all = App.sortDesc(db().notices.filter(function (n) { return !n.hidden; })); var total = db().staff.length;
    var html = '<div class="table-bar" data-testid="page-first-row"><button type="button" class="btn btn-primary" data-action="notice-add">' + ic('plus') + '공지 등록</button><span class="muted">게시 중 ' + all.length + '건 · 등록하면 상담 화면 공지사항 맨 위에 ‘안 읽음’으로 표시됩니다</span></div>' +
      App.table([
        { h: '제목', cell: function (n) { return '<strong style="font-weight:500">' + esc(n.title) + '</strong>'; } },
        { h: '대상', cell: function (n) { return esc(n.target); } },
        { h: '게시일', cell: function (n) { return '<span class="num">' + F.date(n.at) + '</span>'; } },
        { h: '읽음', cell: function (n) { var r = n.readBy.length; return '<span class="readbar"><span class="bar" aria-hidden="true"><span style="width:' + Math.round(r / total * 100) + '%"></span></span><span class="num">' + r + '/' + total + '</span></span>'; } },
        { h: '중요', cell: function (n) { return n.important ? '<span class="badge badge-solid">' + ic('pin') + '중요</span>' : '<span class="muted">—</span>'; } },
        { h: '행 메뉴', hLabel: '', cls: 'cell-act', cell: function (n) { return '<button type="button" class="btn btn-ghost btn-icon" data-menu data-action="notice-menu" data-id="' + n.id + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(n.title) + ' 메뉴">' + ic('dots-vertical') + '</button>'; } }
      ], all, { testid: 'main-table', key: 'an', per: 10, rowAttrs: function (n) { return App.state.flashId === n.id ? 'class="is-new"' : ''; } });
    App.state.flashId = null;
    return { nav: 'notices', title: '공지 관리', crumbs: [{ label: '관리자' }, { label: '운영' }], html: html };
  };
  App.actions['notice-menu'] = function (el) {
    App.menu(el, '<button type="button" class="menu-item" role="menuitem" data-action="notice-add" data-id="' + el.dataset.id + '">' + ic('edit') + '수정</button><button type="button" class="menu-item danger" role="menuitem" data-action="notice-hide" data-id="' + el.dataset.id + '">' + ic('trash') + '내리기</button>');
  };
  App.actions['notice-hide'] = function (el) {
    var n = App.by(db().notices, el.dataset.id);
    App.confirm({ title: '공지를 내릴까요?', text: '‘' + n.title + '’ 공지가 상담 화면에서 사라집니다.', ok: '내리기', danger: true }).then(function (y) { if (!y) return; n.hidden = true; App.save(); App.toast('공지를 내렸습니다', n.title); App.refresh(); });
  };
  App.actions['notice-add'] = function (el) {
    var n = el.dataset.id ? App.by(db().notices, el.dataset.id) : null;
    App.drawer({ title: n ? '공지 수정' : '공지 등록', desc: '대상 직원의 상담 화면 공지사항에 바로 표시됩니다.', testid: 'notice-drawer',
      body: '<div class="field"><label for="n-title">제목<span class="req" aria-hidden="true">*</span></label><input class="input" id="n-title" value="' + esc(n ? n.title : '') + '"><div class="field-error" id="n-title-err"></div></div>' +
        '<div class="field"><label for="n-target">대상</label><select class="select" id="n-target"><option' + (n && n.target === '전체' ? ' selected' : '') + '>전체</option><option' + (n && n.target === '상담원' ? ' selected' : '') + '>상담원</option></select></div>' +
        '<div class="field"><label for="n-body">내용</label><textarea class="textarea" id="n-body" rows="6">' + esc(n ? n.body : '') + '</textarea></div>' +
        '<label class="check-row"><input type="checkbox" class="check" id="n-imp"' + (n && n.important ? ' checked' : '') + '>중요 공지(목록 위에 고정 표시)</label>',
      foot: '<button type="button" class="btn btn-primary btn-lg" data-role="save">' + (n ? '저장' : '등록') + '</button><button type="button" class="btn btn-outline btn-lg" data-close>닫기</button>',
      onOpen: function (dr, layer) {
        dr.querySelector('[data-role=save]').addEventListener('click', function () {
          var title = dr.querySelector('#n-title').value.trim();
          if (!title) { dr.querySelector('#n-title').setAttribute('aria-invalid', 'true'); dr.querySelector('#n-title-err').textContent = '제목을 입력하세요'; return; }
          if (!n) { n = { id: 'N' + App.nextSeq(), at: App.stamp(), author: App.me().id, readBy: [App.me().id], seq: App.db.seq }; db().notices.unshift(n); }
          n.title = title; n.target = dr.querySelector('#n-target').value; n.body = dr.querySelector('#n-body').value.trim() || title; n.important = dr.querySelector('#n-imp').checked;
          App.save(); layer.dirty = false; layer.close(); App.state.flashId = n.id;
          App.toast('공지를 저장했습니다', '상담 화면 공지사항 맨 위에 표시'); if (location.hash !== '#/notices') location.hash = '#/notices'; else App.refresh();
        });
      } });
  };

  /* ---------- 데이터 이전 ---------- */
  routes.migration = function () {
    var m = db().migration;
    var html = '<div class="sum-tiles" data-testid="page-first-row">' +
      '<div class="sum-tile"><span class="t-name">엑셀 상담 기록</span><span class="t-num num">' + F.n(m.migrated) + '<span style="font-size:16px;font-weight:500"> / ' + F.n(m.total) + '건</span></span><span class="t-sub">이전 완료 ' + (m.migrated / m.total * 100).toFixed(1) + '%</span><div class="progress" aria-hidden="true"><span style="width:' + (m.migrated / m.total * 100).toFixed(1) + '%"></span></div></div>' +
      '<div class="sum-tile"><span class="t-name">고객</span><span class="t-num num">' + F.n(m.customers) + '명</span><span class="t-sub">같은 번호 고객 1,206쌍 → 중복 번호로 표시</span></div>' +
      '<div class="sum-tile"><span class="t-name">확인 필요</span><span class="t-num num">' + F.n(m.needCheck) + '건</span><span class="t-sub">자동 정리하지 못한 날짜·번호</span></div></div>' +
      '<div class="table-bar"><span class="inline">' + ic('file-spreadsheet') + '<strong>' + esc(m.file) + '</strong><span class="muted">· 올린 시각 ' + F.dt(m.uploadedAt) + '</span></span><div class="bar-actions"><button type="button" class="btn btn-outline" data-action="mig-rescan">' + ic('refresh') + '올린 파일 다시 검사</button></div></div>' +
      '<div id="mig-progress"></div>' +
      '<div class="two-col"><section class="row-gap"><h2 class="section-title">표기 정리 규칙</h2>' + App.table([
        { h: '항목', cell: function (r) { return esc(r.f); } }, { h: '원래 표기', cell: function (r) { return '<span class="code">' + esc(r.b) + '</span>'; } }, { h: '정리 후', cell: function (r) { return '<span class="code"><strong>' + esc(r.a) + '</strong></span>'; } }, { h: '적용', cls: 'num-r', cell: function (r) { return '<span class="num">' + F.n(r.n) + '건</span>'; } }
      ], [{ id: 1, f: '날짜', b: '2024.3.5', a: '2024-03-05', n: 18264 }, { id: 2, f: '날짜', b: '24/03/05', a: '2024-03-05', n: 6117 }, { id: 3, f: '전화번호', b: '01024817735', a: '010-2481-7735', n: 22981 }, { id: 4, f: '전화번호', b: '02)335-1290', a: '02-335-1290', n: 1873 }, { id: 5, f: '이름', b: '최 영희', a: '최영희', n: 312 }], { key: 'mig-rules', noFoot: true }) + '</section>' +
      '<section class="row-gap"><h2 class="section-title">확인 필요 행 (예시 ' + m.issues.length + '건)</h2>' + App.table([
        { h: '원본 행', cell: function (r) { return '<span class="num">' + F.n(r.row) + '</span>'; } }, { h: '항목', cell: function (r) { return esc(r.field); } },
        { h: '원래 값 → 제안', cls: 'wrap', cell: function (r) { return '<span class="code">' + esc(r.before) + '</span> → <span class="code"><strong>' + esc(r.after) + '</strong></span>'; } },
        { h: '처리', cls: 'num-r', cell: function (r) { return r.fixable ? '<button type="button" class="btn btn-outline" data-action="mig-fix" data-row="' + r.row + '">고쳐서 반영</button>' : '<span class="st st-warn">' + ic('help') + '원본 확인</span>'; } }
      ], m.issues.map(function (x) { x.id = x.row; return x; }), { testid: 'main-table', key: 'mig', noFoot: true, empty: '확인 필요 행이 없습니다' }) + '</section></div>';
    return { nav: 'migration', title: '데이터 이전', crumbs: [{ label: '관리자' }, { label: '운영' }], html: html };
  };
  App.actions['mig-fix'] = function (el) {
    var m = db().migration; var r = m.issues.filter(function (x) { return String(x.row) === el.dataset.row; })[0];
    m.issues = m.issues.filter(function (x) { return x !== r; }); m.needCheck--; m.migrated++; App.save();
    App.toast('고쳐서 반영했습니다', '행 ' + F.n(r.row) + ' · ' + r.field + ' ' + r.after + ' — 확인 필요 ' + m.needCheck + '건'); App.refresh();
  };
  App.actions['mig-rescan'] = function (el) {
    el.disabled = true; var box = document.getElementById('mig-progress'); var pct = 0;
    box.innerHTML = '<div class="alert" role="status"><div class="grow"><strong>다시 검사하는 중</strong><div class="progress" style="margin-top:8px"><span id="mig-bar" style="width:0%"></span></div></div></div>';
    var t = setInterval(function () {
      pct += 20; var b = document.getElementById('mig-bar'); if (b) b.style.width = pct + '%';
      if (pct >= 100) {
        clearInterval(t); var m = db().migration; var fixed = Math.min(31, m.needCheck); m.needCheck -= fixed; m.migrated += fixed; m.lastScan = App.stamp(); App.save();
        App.toast('검사를 마쳤습니다', '새 규칙으로 ' + fixed + '건 자동 정리 — 확인 필요 ' + m.needCheck + '건'); App.refresh();
      }
    }, 300);
  };

  /* ---------- 외부 연동 API ---------- */
  var API = {
    customers: { method: 'GET', path: '/api/v1/customers?phone=010-2481-7735', name: '고객 조회', desc: '전화번호로 고객과 보유 제품·최근 상담을 찾습니다' },
    consultations: { method: 'POST', path: '/api/v1/consultations', name: '상담 등록', desc: '쇼핑몰 주문 문의 등을 상담으로 등록합니다' }
  };
  routes.api = function () {
    var a = db().api; var last = App.state.apiResp;
    var html = '<div class="api-grid" data-testid="page-first-row">' + Object.keys(API).map(function (k) {
      var x = API[k];
      return '<section class="card card-pad"><div class="inline"><span class="method ' + (x.method === 'POST' ? 'post' : '') + '">' + x.method + '</span><h2 class="card-title">' + x.name + '</h2></div><p class="code" style="margin-top:8px;overflow-wrap:anywhere">' + esc(x.path) + '</p><p class="card-desc">' + esc(x.desc) + '</p>' +
        '<div class="inline" style="justify-content:space-between;margin-top:12px"><span class="muted">오늘 호출 <strong class="num" style="color:#000">' + F.n(a.todayCalls[k]) + '</strong>회 · 평균 응답 ' + (k === 'customers' ? 41 : 86) + 'ms</span><button type="button" class="btn btn-primary" data-action="api-try" data-k="' + k + '">' + ic('player-play') + '호출해 보기</button></div></section>';
    }).join('') + '</div>' +
      (last ? '<section class="card card-pad" aria-labelledby="ar-t"><div class="card-head"><h2 class="card-title" id="ar-t">' + esc(API[last.k].name) + ' 응답 <span class="st st-done" style="margin-left:6px">' + ic('circle-check-filled') + last.status + '</span></h2><span class="muted num">' + last.ms + 'ms · ' + F.dt(last.at) + '</span></div><div class="two-col" style="margin-top:12px"><div><div class="label" style="margin-bottom:6px">요청</div><pre class="code">' + esc(last.req) + '</pre></div><div><div class="label" style="margin-bottom:6px">응답</div><pre class="code">' + esc(last.res) + '</pre></div></div></section>' : '') +
      '<section class="card card-pad"><div class="card-head"><div><h2 class="card-title">API 키</h2><p class="card-desc">발급 ' + esc(a.keyIssued) + ' · 쇼핑몰 주문 시스템에서 사용 중</p></div><button type="button" class="btn btn-outline" data-action="api-key">' + ic('key') + '새로 발급</button></div><p class="code" style="margin-top:12px;font-size:14px" data-testid="api-key">' + esc(a.key) + '</p></section>' +
      '<section class="row-gap"><h2 class="section-title">호출 기록</h2>' + App.table([
        { h: '호출 일시', cell: function (l) { return '<span class="num">' + F.dtFull(l.at) + '</span>'; } },
        { h: 'API', cell: function (l) { return esc(API[l.api].name) + ' <span class="muted code">' + API[l.api].method + '</span>'; } },
        { h: '결과', cell: function (l) { return '<span class="st st-done">' + ic('circle-check-filled') + l.status + '</span>'; } },
        { h: '응답 시간', cls: 'num-r', cell: function (l) { return '<span class="num">' + l.ms + 'ms</span>'; } },
        { h: '호출한 곳', cell: function (l) { return esc(l.by); } }
      ], App.sortDesc(a.logs.map(function (l, i) { l.id = 'x' + i; return l; })), { testid: 'main-table', key: 'api', per: 10, unit: '회' }) + '</section>';
    return { nav: 'api', title: '외부 연동 API', crumbs: [{ label: '관리자' }, { label: '운영' }], html: html };
  };
  App.actions['api-try'] = function (el) {
    var k = el.dataset.k; var c = App.cust('C001'); var req, res, status, ms;
    if (k === 'customers') {
      req = 'GET /api/v1/customers?phone=010-2481-7735\nAuthorization: Bearer ' + db().api.key.slice(0, 12) + '…';
      var ks = App.sortDesc(db().consults.filter(function (x) { return x.customerId === c.id; }));
      res = JSON.stringify({ id: c.id, name: c.name, phone: c.phone, products: c.products.map(function (p) { return { model: p.model, name: App.prod(p.model).name, purchased: p.bought }; }), lastConsultation: ks[0] ? { at: F.dtFull(ks[0].at), type: ks[0].type, status: ks[0].status } : null }, null, 2);
      status = 200; ms = 38;
    } else {
      var body = { customerPhone: '010-2481-7735', type: 'order', model: 'AP-330', symptom: '교체용 필터 주문 문의(쇼핑몰)', channel: 'shop' };
      req = 'POST /api/v1/consultations\nContent-Type: application/json\n\n' + JSON.stringify(body, null, 2);
      var nk = { id: 'K' + App.nextSeq(), at: App.stamp(), customerId: c.id, type: 'order', model: 'AP-330', symptom: body.symptom, action: '쇼핑몰 연동으로 접수', status: '접수', staffId: 'S1', recheck: false, asId: null, memos: [{ at: App.stamp(), by: 'S1', text: '외부 연동 API로 등록됨' }], seq: App.db.seq, created: true };
      db().consults.unshift(nk);
      res = JSON.stringify({ id: nk.id, customerId: c.id, status: '접수', createdAt: F.dtFull(nk.at), link: 'index.html#/customers/' + c.id }, null, 2);
      status = 201; ms = 91;
    }
    db().api.logs.push({ at: App.stamp(), api: k, status: status, ms: ms, by: '관리자 화면(호출해 보기)' }); db().api.todayCalls[k]++;
    App.state.apiResp = { k: k, req: req, res: res, status: status, ms: ms, at: App.stamp() }; App.save();
    App.toast('호출했습니다 · ' + status, API[k].name + (k === 'consultations' ? ' — 김민준 고객 상담 목록에 추가됨' : '')); App.refresh();
  };
  App.actions['api-key'] = function () {
    App.confirm({ title: 'API 키를 새로 발급할까요?', text: '지금 키는 바로 쓸 수 없게 됩니다. 쇼핑몰 주문 시스템의 설정도 새 키로 바꿔야 합니다.', ok: '새로 발급', danger: true }).then(function (y) {
      if (!y) return; var s = 'mrn_sk_', chars = 'abcdef0123456789', buf = new Uint8Array(20); if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(buf); else for (var j = 0; j < 20; j++) buf[j] = Math.floor(Math.random() * 256); for (var i = 0; i < 20; i++) s += chars[buf[i] % 16];
      db().api.key = s.replace(/404/g, '4a4'); db().api.keyIssued = App.TODAY; App.save(); App.toast('새 API 키를 발급했습니다', '이전 키는 사용 중지'); App.refresh();
    });
  };

  /* ---------- 보안 설정 ---------- */
  routes.security = function () {
    var s = db().security;
    var fields = [['이름', '고객명·직원명'], ['전화번호', '고객 연락처'], ['주소', '수거·배송지'], ['메모', '상담 메모·고객 메모']];
    var html = '<section class="row-gap" data-testid="page-first-row"><h2 class="section-title">암호화 저장 상태</h2>' + App.table([
      { h: '항목', cell: function (r) { return '<strong style="font-weight:500">' + esc(r[0]) + '</strong>'; } },
      { h: '대상', cell: function (r) { return esc(r[1]); } },
      { h: '저장 방식', cell: function () { return '<span class="badge">' + ic('lock') + 'AES-256 암호화 저장</span>'; } },
      { h: '상태', cell: function () { return '<span class="st st-done">' + ic('circle-check-filled') + '적용 중</span>'; } }
    ], fields.map(function (f, i) { f.id = i; return f; }), { testid: 'main-table', key: 'sec', noFoot: true }) + '</section>' +
      '<section class="card card-pad"><h2 class="card-title">접속·열람 정책</h2><div class="form-grid" style="margin-top:16px;max-width:760px">' +
      '<div class="field"><label for="sec-logout">자동 로그아웃</label><select class="select" id="sec-logout">' + [['15', '15분 동안 사용하지 않으면'], ['30', '30분 동안 사용하지 않으면'], ['60', '60분 동안 사용하지 않으면']].map(function (o) { return '<option value="' + o[0] + '"' + (s.autoLogout === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><span class="label">열람 사유 입력 요구</span><button type="button" class="switch" role="switch" id="sec-reason" aria-checked="' + s.reasonRequired + '" data-action="sec-reason" aria-label="상담과 무관한 고객 열람 때 사유 입력 요구"><span class="track" aria-hidden="true"></span><span class="sw-text">' + (s.reasonRequired ? '켬' : '끔') + '</span></button><span class="field-hint">상담 기록이 없는 고객을 열 때 사유를 묻습니다</span></div></div>' +
      '<div class="field" style="margin-top:16px"><span class="label">관리자 전용 메뉴</span><div class="chips">' + s.adminOnly.map(function (m) { return '<span class="badge">' + ic('lock') + esc(m) + '</span>'; }).join('') + '</div></div>' +
      '<div class="inline" style="margin-top:20px"><button type="button" class="btn btn-primary" data-action="sec-save">저장</button><span class="muted" id="sec-note">' + (s.savedAt ? '마지막 저장 ' + F.dt(s.savedAt) : '') + '</span></div></section>';
    return { nav: 'security', title: '보안 설정', crumbs: [{ label: '관리자' }, { label: '보안' }], html: html };
  };
  App.actions['sec-reason'] = function (el) { var on = el.getAttribute('aria-checked') !== 'true'; el.setAttribute('aria-checked', on); el.querySelector('.sw-text').textContent = on ? '켬' : '끔'; };
  App.actions['sec-save'] = function () {
    var s = db().security; s.autoLogout = document.getElementById('sec-logout').value; s.reasonRequired = document.getElementById('sec-reason').getAttribute('aria-checked') === 'true'; s.savedAt = App.stamp(); App.save();
    App.toast('보안 설정을 저장했습니다', '자동 로그아웃 ' + s.autoLogout + '분 · 열람 사유 ' + (s.reasonRequired ? '켬' : '끔')); App.refresh();
  };

  /* ---------- 앱 틀 ---------- */
  function cfg() {
    var me = App.me(); var fails = db().messages.filter(function (m) { return m.status === 'failed'; }).length;
    var mism = db().deposits.filter(function (d) { return d.status === 'mismatch'; }).length;
    var bell = fails + db().deposits.filter(function (d) { return d.status === 'mismatch'; }).length;
    return {
      brand: '모아린 AS센터 관리', showAdminLink: true,
      quick: '<button type="button" class="btn btn-primary" style="flex:1;justify-content:flex-start;padding:0 10px" data-testid="primary-action" data-action="notice-add">' + ic('circle-plus-filled') + '공지 등록</button><button type="button" class="btn btn-outline btn-icon" data-action="staff-add" aria-label="직원 추가">' + ic('user-plus') + '</button>',
      groups: [
        { items: [
          { id: 'overview', href: '#/overview', icon: 'dashboard', label: '운영 현황' },
          { id: 'staff', href: '#/staff', icon: 'users', label: '직원 관리' },
          { id: 'stats', href: '#/stats', icon: 'chart-bar', label: '통계' }
        ] },
        { label: '보안', items: [
          { id: 'access-logs', href: '#/access-logs', icon: 'eye', label: '고객정보 열람 기록' },
          { id: 'login-logs', href: '#/login-logs', icon: 'login', label: '접속 기록' },
          { id: 'security', href: '#/security', icon: 'shield-lock', label: '보안 설정' }
        ] },
        { label: '문자·결제', items: [
          { id: 'templates', href: '#/templates', icon: 'template', label: '알림톡 문구' },
          { id: 'auto-rules', href: '#/auto-rules', icon: 'bolt', label: '자동 발송 규칙' },
          { id: 'mismatch', href: '#/mismatch', icon: 'receipt', label: '입금 불일치', count: mism || '', countLabel: '입금 불일치 ' + mism + '건' }
        ] },
        { label: '운영', items: [
          { id: 'notices', href: '#/notices', icon: 'speakerphone', label: '공지 관리' },
          { id: 'migration', href: '#/migration', icon: 'database-import', label: '데이터 이전' },
          { id: 'api', href: '#/api', icon: 'api', label: '외부 연동 API' }
        ] }
      ],
      bottomRow: true,
      bottom: '<li><a class="nav-link" href="index.html#/dashboard">' + ic('headset') + '<span>상담 화면</span></a></li>' +
        '<li><a class="nav-link" href="index.html#/customers">' + ic('search') + '<span>고객 검색</span></a></li>',
      user: '<div class="sb-user">' + App.avatar(me) + '<div class="sb-user-text"><div class="sb-user-name">' + esc(me.name) + '</div><div class="sb-user-sub">' + esc(me.login) + ' · 관리자</div></div>' + App.staffStatus(me.status).replace('data-testid="staff-status" ', '') + '</div>',
      headRight: '<button type="button" class="btn btn-ghost btn-icon bell" data-menu data-action="admin-bell" aria-haspopup="menu" aria-expanded="false" aria-label="알림 ' + bell + '건">' + ic('bell') + (bell ? '<span class="bell-count" aria-hidden="true">' + bell + '</span>' : '') + '</button>' + App.accountButton()
    };
  }
  App.actions['admin-bell'] = function (el) {
    var fails = db().messages.filter(function (m) { return m.status === 'failed'; }); var mism = db().deposits.filter(function (d) { return d.status === 'mismatch'; });
    var h = '<div class="menu-label"><strong>알림 ' + (fails.length + mism.length) + '건</strong>발송 실패·입금 불일치</div><div class="menu-sep"></div>';
    fails.forEach(function (m) { h += '<a class="notif-item" role="menuitem" href="#/overview">' + ic('alert-circle') + '<span><strong>발송 실패</strong> · ' + esc(App.cust(m.customerId).name) + '<span class="sub">' + esc(m.reason) + '</span></span></a>'; });
    mism.forEach(function (d) { h += '<a class="notif-item" role="menuitem" href="#/mismatch">' + ic('alert-triangle') + '<span><strong>입금 불일치</strong> · ' + esc(d.who) + ' ' + F.won(d.amount) + '<span class="sub">청구액 ' + F.won(d.claim ? d.claim.amount : 0) + '</span></span></a>'; });
    if (!fails.length && !mism.length) h += '<div class="empty" style="padding:16px">새 알림이 없습니다</div>';
    App.menu(el, h, { minWidth: 300 });
  };

  document.addEventListener('DOMContentLoaded', function () {
    App.start(routes, '/overview', cfg);
    if (window.DemoKit && DemoKit.reset) DemoKit.reset({ onReset: function () { try { localStorage.removeItem(App.KEY); sessionStorage.removeItem(App.CALL_KEY); sessionStorage.removeItem('w160100.sb'); } catch (e) { /* 무시 */ } location.hash = '#/overview'; location.reload(); } });
  });
})();
