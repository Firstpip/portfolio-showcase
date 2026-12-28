/* 아람 관리자 웹 — 직원 앱과 같은 기록(store.js)을 읽는다. 마스터는 전체, 병원 관리자는 자기 병원만. */
(function () {
  'use strict';
  var A = window.Aram; A.ensure();
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ic = function (n) { return '<i class="fi fi-rr-' + n + '" aria-hidden="true"></i>'; };
  var BT = {}; A.BED_TYPES.forEach(function (b) { BT[b.id] = b; });
  var ui = { apTab: 'pending', period: 'd3', sSort: { k: 'received', dir: 'desc' }, accPeriod: 'all', accUser: '', accQ: '', accLimit: 15, thDraft: null, thErr: {}, termsTab: 'service', q: '', acctOpen: false, flash: null, last: null };

  var ACCOUNTS = [{ id: 'm1', label: '박지후', org: '운영팀 ', role: '마스터', scope: null }, { id: 'u3', label: '이도현', role: '한빛대학교병원 관리자', scope: 'hanbit' }];
  var acct = function () { var s = A.get('adminSession', { account: 'm1' }); return ACCOUNTS.filter(function (a) { return a.id === s.account; })[0] || null; };
  var scope = function () { var a = acct(); return a ? a.scope : null; };
  var isMaster = function () { return scope() === null; };
  var NAV = [['overview', '현황', 'chart-histogram'], ['approvals', '가입 승인', 'user-add'], ['thresholds', '병상 기준', 'bed'], ['access', '열람 기록', 'eye'], ['stats', '통계', 'list'], ['hospitals', '참여 병원', 'hospital'], ['terms', '약관·방침', 'document'], ['ops', '운영', 'database']];
  var MASTER_ONLY = ['hospitals', 'ops'];

  function hName(id) { var h = A.hospital(id); return h ? h.name : '운영 주체'; }
  function inScope(r) { var s = scope(); return !s || r.from === s || r.to === s; }
  function stWord(s) { return '<span class="st st-' + s + '">' + A.BED_WORD[s] + '</span>'; }
  function pendingUsers() { return A.users().filter(function (u) { return u.status === 'pending' && (isMaster() || u.hospital === scope()); }); }
  function canApprove(u) { return isMaster() ? u.role === 'admin' || true : u.role === 'staff' && u.hospital === scope(); }
  function filterRows(html) { return html; }
  function matchQ(text) { return !ui.q || text.indexOf(ui.q) >= 0; }

  /* ---------- 화면들 ---------- */
  function overview() {
    var s = scope(), m = A.metrics(s);
    var hs = A.hospitals().filter(function (h) { return !s || h.id === s; }).filter(function (h) { return matchQ(h.name); });
    var recent = A.referrals().filter(inScope).sort(function (a, b) { return b.events[b.events.length - 1].at - a.events[a.events.length - 1].at; }).slice(0, 6);
    var scopeTxt = s ? '우리 병원 · ' + hName(s) + '이 보내거나 받은 의뢰' : '참여 병원 전체';
    var card = function (t, v, u) { return '<div class="card metric" data-m="home-card"><h3>' + t + '</h3><p><b>' + v + '</b>' + u + '</p></div>'; };
    return '<div class="a-view" data-screen="overview"><div class="page-head"><div><h1 class="t-detail" data-m="page-title">현황</h1><p class="page-sub">' + (s ? hName(s) + ' 자료만 보입니다' : '참여 병원 ' + A.hospitals().length + '곳 전체') + ' · ' + A.md(A.now()) + ' ' + A.hm(A.now()) + ' 기준</p></div><a class="bs" href="#/stats">통계 보기</a></div>' +
      '<p class="metrics-scope" data-m="metrics-scope">집계 범위 · ' + scopeTxt + '</p><div class="metrics" style="margin-top:12px">' + card('오늘 의뢰', m.createdToday, '건') + card(s ? '받은 의뢰 응답 대기' : '응답 대기', m.pendingReceived, '건') + card('이송 중', m.transferring, '건') + card('오늘 이송 완료', m.doneToday, '건') + '</div>' +
      '<section class="a-sec"><div class="sec-head"><h2 class="t-section" data-m="section-title">병원별 병상 상태</h2><span class="t-sub">공공자료 ' + A.hm(A.sync().at) + ' 갱신</span></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>병원</th><th>종류</th>' + A.BED_TYPES.map(function (t) { return '<th class="r">' + t.name + ' 빈/총</th><th>상태</th>'; }).join('') + '</tr></thead><tbody>' +
      hs.map(function (h) { return '<tr><td>' + esc(h.name) + '</td><td>' + h.kind + '</td>' + A.BED_TYPES.map(function (t) { var b = A.bed(h.id, t.id); return '<td class="r">' + (b.total ? (b.total - b.used) + ' / ' + b.total : '–') + '</td><td>' + stWord(A.bedStatus(h.id, t.id)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></section>' +
      '<section class="a-sec"><div class="sec-head"><h2 class="t-section">최근 의뢰</h2><span class="t-sub">' + A.referrals().filter(inScope).length + '건 중 최근 6건</span></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>의뢰 번호</th><th>보낸 병원</th><th>받는 병원</th><th>대상</th><th>상태</th><th class="r">마지막 처리</th></tr></thead><tbody>' +
      recent.map(function (r) { var st = A.statusOf(r); return '<tr><td class="tn">' + r.id + (r.urgent ? ' <span class="urgent">긴급</span>' : '') + '</td><td>' + esc(hName(r.from)) + '</td><td>' + esc(hName(r.to)) + '</td><td>' + (r.kind === 'neonate' ? '신생아 ' + r.gaW + '주' : '산모 ' + r.gaW + '주') + '</td><td><span class="st st-' + st + '">' + A.STATUS_WORD[st] + '</span></td><td class="r">' + A.when(r.events[r.events.length - 1].at) + '</td></tr>'; }).join('') + '</tbody></table></div></section></div>';
  }
  function approvals() {
    var all = A.users().filter(function (u) { return isMaster() || u.hospital === scope(); });
    var pend = all.filter(function (u) { return u.status === 'pending'; }), done = all.filter(function (u) { return u.status !== 'pending' && u.decided; });
    var list = (ui.apTab === 'pending' ? pend : done).filter(function (u) { return matchQ(u.name + hName(u.hospital)); });
    var tab = function (k, label, n) { var on = ui.apTab === k; return '<button type="button" class="chip" role="tab" data-act="ap-tab" data-k="' + k + '" aria-selected="' + on + '" aria-pressed="' + on + '"><span class="chip-face" data-m="chip">' + label + ' <span class="count">' + n + '</span></span></button>'; };
    return '<div class="a-view" data-screen="approvals"><div class="page-head"><div><h1 class="t-detail" data-m="page-title">가입 승인</h1><p class="page-sub">' + (isMaster() ? '마스터는 병원 관리자 신청을, 병원 관리자는 자기 병원 직원 신청을 승인합니다' : hName(scope()) + ' 직원 신청만 보입니다') + '</p></div></div>' +
      '<div class="toolbar chips" role="tablist">' + tab('pending', '대기', pend.length) + tab('done', '처리됨', done.length) + '</div>' +
      '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>이름</th><th>병원</th><th>구분</th><th>직군·부서</th><th class="r">신청 시각</th><th class="r">' + (ui.apTab === 'pending' ? '처리' : '결과') + '</th></tr></thead><tbody>' +
      (list.length ? list.map(function (u) {
        var mine = isMaster() ? u.role === 'admin' : true;
        var act = ui.apTab === 'pending'
          ? (mine ? '<span class="acts"><button type="button" class="bs" data-act="reject" data-id="' + u.id + '">반려</button><button type="button" class="bs bs-primary" data-act="approve" data-id="' + u.id + '">승인</button></span>' : '<span class="t-sub">' + esc(hName(u.hospital)) + ' 관리자가 승인</span>')
          : '<span class="st ' + (u.status === 'approved' ? 'st-accepted' : 'st-cancelled') + '">' + (u.status === 'approved' ? '승인' : '반려') + '</span><span class="sub">' + A.when(u.decided) + '</span>';
        return '<tr' + (ui.flash === u.id ? ' class="flash"' : '') + '><td>' + esc(u.name) + '</td><td>' + esc(hName(u.hospital)) + '</td><td>' + (u.role === 'admin' ? '병원 관리자' : '직원') + '</td><td>' + esc(u.job) + ' · ' + esc(u.dept) + '</td><td class="r">' + A.when(u.applied) + '</td><td class="r td-act">' + act + '</td></tr>';
      }).join('') : '<tr><td colspan="6"><p class="empty">' + (ui.apTab === 'pending' ? '승인을 기다리는 신청이 없어요' : '처리한 신청이 없어요') + '</p></td></tr>') +
      '</tbody></table></div></div>';
  }
  function thresholds() {
    var th = A.get('thresholds', {});
    if (!ui.thDraft) ui.thDraft = JSON.parse(JSON.stringify(th));
    var d = ui.thDraft;
    var hs = A.hospitals().filter(function (h) { return (!scope() || h.id === scope()) && matchQ(h.name); });
    var changed = JSON.stringify(d) !== JSON.stringify(th);
    var prev = function (hid, t) { var b = A.bed(hid, t); if (!b.total) return 'none'; var f = b.total - b.used, x = d[hid][t]; return f <= x.full ? 'full' : f >= x.free ? 'ok' : 'busy'; };
    return '<div class="a-view" data-screen="thresholds"><div class="page-head"><div><h1 class="t-detail" data-m="page-title">병상 기준</h1><p class="page-sub">빈 병상이 여유 기준 이상이면 여유, 포화 기준 이하면 포화, 그 사이는 혼잡으로 앱에 표시됩니다</p></div>' +
      '<span class="acts"><button type="button" class="bs" data-act="th-undo"' + (changed ? '' : ' disabled') + '>되돌리기</button><button type="button" class="bs bs-primary" data-act="th-save"' + (changed ? '' : ' disabled') + '>저장</button></span></div>' +
      '<div class="tbl-wrap" style="margin-top:24px"><table class="tbl"><thead><tr><th>병원</th><th>병상</th><th class="r">빈 / 총</th><th class="r">여유 기준(이상)</th><th class="r">포화 기준(이하)</th><th>지금 상태</th><th>저장하면</th></tr></thead><tbody>' +
      hs.map(function (h) { return A.BED_TYPES.filter(function (t) { return A.bed(h.id, t.id).total > 0; }).map(function (t, i) {
        var b = A.bed(h.id, t.id), x = d[h.id][t.id], k = h.id + '.' + t.id, err = ui.thErr[k];
        return '<tr><td>' + (i ? '' : esc(h.name)) + '</td><td>' + t.name + '</td><td class="r">' + (b.total - b.used) + ' / ' + b.total + '</td>' +
          '<td class="r"><input class="input sm" type="number" min="1" max="' + b.total + '" data-th="' + k + '.free" value="' + x.free + '" aria-label="' + esc(h.name) + ' ' + t.name + ' 여유 기준"></td>' +
          '<td class="r"><input class="input sm" type="number" min="0" max="' + b.total + '" data-th="' + k + '.full" value="' + x.full + '" aria-label="' + esc(h.name) + ' ' + t.name + ' 포화 기준">' + (err ? '<span class="sub" style="color:var(--full)">' + err + '</span>' : '') + '</td>' +
          '<td>' + stWord(A.bedStatus(h.id, t.id)) + '</td><td>' + stWord(prev(h.id, t.id)) + '</td></tr>';
      }).join(''); }).join('') + '</tbody></table></div></div>';
  }
  function access() {
    var L = A.get('accessLog', []).filter(function (l) { var r = A.referral(l.ref); return r && inScope(r); });
    var users = {}; L.forEach(function (l) { users[l.user] = 1; });
    var now = A.now(); var from = ui.accPeriod === 'today' ? new Date(now).setHours(0, 0, 0, 0) : ui.accPeriod === '7d' ? now - 7 * 86400000 : 0;
    var F = L.filter(function (l) { return l.at >= from && (!ui.accUser || l.user === ui.accUser) && (!ui.accQ || l.ref.indexOf(ui.accQ.toUpperCase()) >= 0) && matchQ(l.ref + (A.user(l.user) || {}).name); });
    var shown = F.slice(0, ui.accLimit);
    return '<div class="a-view" data-screen="access"><div class="page-head"><div><h1 class="t-detail" data-m="page-title">열람 기록</h1><p class="page-sub">환자 자료(의뢰 상세·인쇄)를 연 기록 · ' + (scope() ? hName(scope()) + '이 보내거나 받은 의뢰만' : '전체 병원') + '</p></div><button type="button" class="bs" data-act="csv-access">' + ic('download') + '엑셀 내려받기</button></div>' +
      '<div class="toolbar"><select class="select" data-f="accPeriod" aria-label="기간"><option value="all"' + (ui.accPeriod === 'all' ? ' selected' : '') + '>전체 기간</option><option value="today"' + (ui.accPeriod === 'today' ? ' selected' : '') + '>오늘</option><option value="7d"' + (ui.accPeriod === '7d' ? ' selected' : '') + '>최근 7일</option></select>' +
      '<select class="select" data-f="accUser" aria-label="사용자"><option value="">모든 사용자</option>' + Object.keys(users).map(function (u) { var x = A.user(u); return '<option value="' + u + '"' + (ui.accUser === u ? ' selected' : '') + '>' + esc(x.name) + ' · ' + esc(hName(x.hospital)) + '</option>'; }).join('') + '</select>' +
      '<input class="input" data-f="accQ" placeholder="의뢰 번호" aria-label="의뢰 번호로 찾기" value="' + esc(ui.accQ) + '"><span class="t-sub">' + F.length + '건</span></div>' +
      '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>일시</th><th>사용자</th><th>병원</th><th>의뢰 번호</th><th>행위</th></tr></thead><tbody>' +
      (shown.length ? shown.map(function (l) { var u = A.user(l.user); return '<tr><td class="tn">' + A.md(l.at) + ' ' + A.hm(l.at) + '</td><td>' + esc(u ? u.name : '') + '<span class="sub">' + esc(u ? u.job + ' · ' + u.dept : '') + '</span></td><td>' + esc(hName(l.hospital)) + '</td><td class="tn">' + l.ref + '</td><td>' + l.action + '</td></tr>'; }).join('')
        : '<tr><td colspan="5"><p class="empty">조건에 맞는 기록이 없어요</p></td></tr>') + '</tbody></table></div>' +
      (F.length > shown.length ? '<div style="margin-top:16px"><button type="button" class="bs" data-act="acc-more">더 보기 (' + (F.length - shown.length) + '건)</button></div>' : '') + '</div>';
  }
  var PERIODS = { today: '오늘', d3: '최근 3일', month: '12월' };
  function periodRange() {
    var n = new Date(A.now()); var t0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
    if (ui.period === 'today') return [t0, t0 + 86400000];
    if (ui.period === 'd3') return [t0 - 2 * 86400000, t0 + 86400000];
    return [new Date(n.getFullYear(), n.getMonth(), 1).getTime(), new Date(n.getFullYear(), n.getMonth() + 1, 1).getTime()];
  }
  // 통계 표 정렬 — 열 머리를 눌러 바꾼다(같은 열을 다시 누르면 방향 전환)
  var SCOLS = [
    { k: 'name', label: '병원', num: false },
    { k: 'kind', label: '종류', num: false, opt: true },
    { k: 'received', label: '받은 의뢰', num: true },
    { k: 'accepted', label: '수용', num: true },
    { k: 'held', label: '보류', num: true, opt: true },
    { k: 'rereferred', label: '재의뢰', num: true, opt: true },
    { k: 'done', label: '완료', num: true },
    { k: 'avgResp', label: '평균 응답(분)', num: true, opt: true }
  ];
  function sortRows(rows) {
    var S = ui.sSort, c = SCOLS.filter(function (x) { return x.k === S.k; })[0];
    return rows.slice().sort(function (a, b) {
      var x = a[S.k], y = b[S.k], d;
      if (c.num) { x = x == null ? -1 : x; y = y == null ? -1 : y; d = x - y; } else d = String(x).localeCompare(String(y), 'ko');
      return (S.dir === 'asc' ? d : -d) || a.name.localeCompare(b.name, 'ko');
    });
  }
  function sortLabel() { var c = SCOLS.filter(function (x) { return x.k === ui.sSort.k; })[0]; return c.num ? c.label.replace('(분)', '') + (ui.sSort.dir === 'desc' ? ' 많은 순' : ' 적은 순') : c.label + (ui.sSort.dir === 'asc' ? ' 가나다순' : ' 역순'); }
  function statsView() {
    var R = periodRange(), S = A.stats(R[0], R[1], scope()), s = S.sum;
    var days = A.daily(Math.max(R[0], R[1] - 3 * 86400000), R[1], scope());
    var head = '<div class="page-head"><div><h1 class="t-detail" data-m="page-title">통계</h1><p class="page-sub">받는 병원 기준 · ' + (scope() ? hName(scope()) : '참여 병원 전체') + ' · ' + A.md(R[0]) + '~' + A.md(R[1] - 1) + '</p></div>' +
      '<div class="head-tools"><div class="chips" role="radiogroup" aria-label="기간">' + Object.keys(PERIODS).map(function (k) { return '<button type="button" class="chip" role="radio" data-act="period" data-k="' + k + '" aria-checked="' + (ui.period === k) + '"><span class="chip-face" data-m="chip">' + PERIODS[k] + '</span></button>'; }).join('') + '</div>' +
      '<button type="button" class="bs bs-primary" data-act="csv-stats" data-m="excel">' + ic('download') + '엑셀 내려받기</button></div></div>';
    var rate = s.received ? Math.round(s.accepted / s.received * 100) : 0;
    var metrics = '<div class="metrics metrics-c"><div class="card metric" data-m="home-card"><h3>받은 의뢰</h3><p><b>' + s.received + '</b>건</p></div><div class="card metric"><h3>수용</h3><p><b>' + s.accepted + '</b>건 · 수용률 ' + rate + '%</p></div><div class="card metric"><h3>이송 완료</h3><p><b>' + s.done + '</b>건</p></div><div class="card metric"><h3>평균 응답</h3><p><b>' + (s.avgResp == null ? '–' : s.avgResp) + '</b>분</p></div></div>';
    var th = function (c) {
      var on = ui.sSort.k === c.k, dir = on ? ui.sSort.dir : null;
      return '<th class="' + (c.num ? 'r ' : '') + (c.opt ? 'col-opt' : '') + '"' + (on ? ' aria-sort="' + (dir === 'asc' ? 'ascending' : 'descending') + '"' : '') + '><button type="button" class="th-sort' + (on ? ' on' : '') + '" data-act="s-sort" data-k="' + c.k + '">' + c.label + '<span class="arw" aria-hidden="true">' + (on ? (dir === 'asc' ? '▲' : '▼') : '↕') + '</span></button></th>';
    };
    var td = function (c, v) { return '<td class="' + (c.num ? 'r ' : '') + (c.opt ? 'col-opt' : '') + (c.k === ui.sSort.k ? ' sorted' : '') + '"' + (c.k === 'received' && v.m ? ' data-m="stats-total"' : '') + '>' + v.t + '</td>'; };
    var cell = function (r, c) { var v = r[c.k]; return { t: c.k === 'name' ? esc(v) : v == null || v === '' ? '–' : v }; };
    var table = '<div class="tbl-wrap"><table class="tbl tbl-c tbl-stats"><thead><tr>' + SCOLS.map(th).join('') + '</tr></thead><tbody>' +
      sortRows(S.rows).map(function (r) { return '<tr>' + SCOLS.map(function (c) { return td(c, cell(r, c)); }).join('') + '</tr>'; }).join('') +
      '</tbody><tfoot><tr>' + SCOLS.map(function (c) { var v = c.k === 'name' ? { t: '합계' } : c.k === 'kind' ? { t: '' } : { t: s[c.k] == null ? '–' : s[c.k], m: true }; return td(c, v); }).join('') + '</tr></tfoot></table></div>';
    var maxD = Math.max(1, Math.max.apply(null, days.map(function (d) { return Math.max(d.received, d.done); })));
    var bar = function (v, cls) { return '<span class="bar ' + cls + '" style="height:' + Math.round(v / maxD * 140) + 'px"><b>' + v + '</b></span>'; };
    var dayCols = '<div class="cols" role="img" aria-label="일별 등록된 의뢰와 이송 완료: ' + days.map(function (d) { return A.md(d.at) + ' 등록 ' + d.received + '건 완료 ' + d.done + '건'; }).join(', ') + '">' + days.map(function (d) { return '<div class="c"><div class="stack">' + bar(d.received, 'rcv') + bar(d.done, 'dn') + '</div></div>'; }).join('') + '</div><div class="cols-x">' + days.map(function (d) { return '<span>' + A.md(d.at) + '</span>'; }).join('') + '</div>';
    var legend = '<div class="legend"><span><i style="background:#B8D7FD"></i>등록된 의뢰</span><span><i style="background:var(--primary)"></i>이송 완료</span></div>';
    var body = head + metrics +
      '<section class="a-sec a-sec-c"><div class="sec-head"><h2 class="t-section" data-m="section-title">병원별</h2><span class="t-sub">' + sortLabel() + ' · 열 이름을 눌러 정렬 · 재의뢰 = 보류 후 다른 병원으로 다시 보낸 건</span></div>' + table +
      '<p class="t-sub only-narrow">좁은 화면에서는 주요 열만 보여요. 전체 열은 엑셀로 내려받으세요.</p></section>' +
      '<section class="a-sec"><div class="sec-head"><h2 class="t-section">일별 추이</h2>' + legend + '</div><div class="chart-box">' + dayCols + '</div></section>';
    return '<div class="a-view" data-screen="stats">' + body + '</div>';
  }
  function hospitalsView() {
    var hs = A.hospitals().filter(function (h) { return matchQ(h.name); });
    return '<div class="a-view" data-screen="hospitals"><div class="page-head"><div><h1 class="t-detail" data-m="page-title">참여 병원</h1><p class="page-sub">' + A.hospitals().length + '곳 · 추가한 병원은 직원 앱 병상 목록에 바로 나타납니다</p></div><button type="button" class="bs bs-primary" data-act="h-add">' + ic('plus') + '병원 추가</button></div>' +
      '<div class="tbl-wrap" style="margin-top:24px"><table class="tbl"><thead><tr><th>병원</th><th>종류</th><th>주소</th>' + A.BED_TYPES.map(function (t) { return '<th class="r">' + t.name + '</th>'; }).join('') + '<th>연동 방식</th><th>관리자</th><th class="r">직원</th></tr></thead><tbody>' +
      hs.map(function (h) { var us = A.users().filter(function (u) { return u.hospital === h.id; }); var ad = us.filter(function (u) { return u.role === 'admin' && u.status === 'approved'; })[0];
        return '<tr' + (ui.flash === h.id ? ' class="flash"' : '') + '><td>' + esc(h.name) + '</td><td>' + h.kind + '</td><td>' + esc(h.addr) + '</td>' + A.BED_TYPES.map(function (t) { var b = A.bed(h.id, t.id); return '<td class="r">' + (b && b.total ? b.total : '–') + '</td>'; }).join('') + '<td>' + h.link + '</td><td>' + (ad ? esc(ad.name) : '<span class="t-sub">지정 전</span>') + '</td><td class="r">' + us.filter(function (u) { return u.status === 'approved'; }).length + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  }
  function termsView() {
    var T = A.get('terms', {}), t = T[ui.termsTab];
    return '<div class="a-view" data-screen="terms"><div class="page-head"><div><h1 class="t-detail" data-m="page-title">약관·방침</h1><p class="page-sub">직원 앱 로그인·내 정보 화면에 같은 본문이 보입니다</p></div>' + (isMaster() ? '<button type="button" class="bs" data-act="t-edit">새 버전 등록</button>' : '') + '</div>' +
      '<div class="toolbar chips" role="tablist">' + [['service', '이용약관'], ['privacy', '개인정보 처리방침']].map(function (k) { var on = ui.termsTab === k[0]; return '<button type="button" class="chip" role="tab" data-act="t-tab" data-k="' + k[0] + '" aria-selected="' + on + '" aria-pressed="' + on + '"><span class="chip-face" data-m="chip">' + k[1] + '</span></button>'; }).join('') + '</div>' +
      '<p class="t-sub" style="margin-top:16px">버전 ' + t.version + ' · 시행 ' + t.effective + (t.updated ? ' · 등록 ' + A.when(t.updated) : '') + '</p>' +
      '<div class="terms-body" style="margin-top:24px">' + t.body.map(function (b) { return '<section><h2>' + esc(b[0]) + '</h2><p>' + esc(b[1]) + '</p></section>'; }).join('') + '</div></div>';
  }
  function opsView() {
    var B = A.get('backups', []);
    var today = A.referrals().reduce(function (n, r) { r.events.forEach(function (e) { if (A.isToday(e.at) && e.sent) { n.push += e.sent.push; n.sms += e.sent.sms; } }); return n; }, { push: 0, sms: 0 });
    var s = A.sync();
    var api = [['국립중앙의료원 응급의료기관 병상 API', s.ok ? '정상' : '지연', s.ok ? '5분마다 · 마지막 수신 ' + A.hm(s.at) : '최근 호출 실패 · ' + A.hm(s.at) + ' 자료 표시 중'], ['카카오 로그인', '정상', '로그인한 직원 ' + A.users().filter(function (u) { return u.status === 'approved'; }).length + '명'], ['웹 푸시', '정상', '오늘 ' + today.push + '건 발송'], ['문자(긴급 의뢰)', '정상', '오늘 ' + today.sms + '건 발송']];
    return '<div class="a-view" data-screen="ops"><div class="page-head"><div><h1 class="t-detail" data-m="page-title">운영</h1><p class="page-sub">매일 03:00 자동 백업 · 외부 연동 상태</p></div><button type="button" class="bs" data-act="backup">지금 백업</button></div>' +
      '<section class="a-sec" style="margin-top:32px"><div class="sec-head"><h2 class="t-section" data-m="section-title">백업 기록</h2><span class="t-sub">최근 ' + Math.min(B.length, 7) + '회</span></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>일시</th><th>구분</th><th class="r">용량</th><th>결과</th></tr></thead><tbody>' +
      B.slice(0, 7).map(function (b, i) { return '<tr' + (i === 0 && ui.flash === 'backup' ? ' class="flash"' : '') + '><td class="tn">' + A.md(b.at) + ' ' + A.hm(b.at) + '</td><td>' + b.kind + '</td><td class="r">' + b.sizeMb + 'MB</td><td><span class="st st-accepted">완료</span></td></tr>'; }).join('') + '</tbody></table></div></section>' +
      '<section class="a-sec"><div class="sec-head"><h2 class="t-section">외부 연동</h2><button type="button" class="bs" data-act="ping">연결 점검</button></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>연동</th><th>상태</th><th>내용</th></tr></thead><tbody>' +
      api.map(function (a) { return '<tr><td>' + a[0] + '</td><td><span class="st ' + (a[1] === '정상' ? 'st-accepted' : 'st-held') + '">' + a[1] + '</span></td><td class="tn">' + a[2] + '</td></tr>'; }).join('') + '</tbody></table></div></section></div>';
  }
  function adminLogin() {
    return '<div class="login-card" data-screen="admin-login"><p class="a-logo">아람 <small>관리자</small></p><h1 class="t-detail" data-m="page-title" style="margin-top:16px">관리자 로그인</h1><p class="t-sub">카카오 계정으로 로그인합니다. 계정을 고르세요.</p>' +
      '<div role="radiogroup" style="margin-top:16px">' + ACCOUNTS.map(function (a, i) { return '<button type="button" class="opt-row" role="radio" data-act="pick-acct" data-id="' + a.id + '" aria-checked="' + (i === 0) + '"><span><b>' + a.label + '</b><br><span class="t-sub">' + a.role + '</span></span><span class="mark"></span></button>'; }).join('') + '</div>' +
      '<button type="button" class="btn btn-primary btn-block" style="margin-top:24px" data-act="a-login">' + ic('user') + '카카오로 로그인</button><p style="margin-top:16px;text-align:center"><a class="bs bs-text" href="index.html#/home">직원 앱으로</a></p></div>';
  }

  /* ---------- 틀 ---------- */
  var root, layer, toastEl, toastT;
  function headerHtml() {
    var a = acct();
    return '<header class="a-header" data-m="admin-header"><a class="a-logo" href="#/overview">아람 <small>관리자</small></a>' +
      '<div class="a-search" data-m="search" role="search">' + ic('search') + '<input id="aq" type="search" placeholder="병원, 의뢰 번호, 이름 검색" aria-label="이 화면에서 찾기" value="' + esc(ui.q) + '"></div>' +
      '<div class="a-right"><div class="acct"><button type="button" class="bs" data-act="acct" aria-haspopup="menu" aria-expanded="' + ui.acctOpen + '"><span data-m="account-name">' + esc(a.label) + '</span><span class="hide-s" style="font-weight:400;color:var(--text-sub)">' + esc(a.role) + '</span>' + ic('angle-small-down') + '</button>' +
      (ui.acctOpen ? '<div class="acct-menu" role="menu">' + ACCOUNTS.map(function (x) { return '<button type="button" role="menuitemradio" data-act="switch" data-id="' + x.id + '" aria-checked="' + (x.id === a.id) + '"><b>' + x.label + '</b><span>' + x.role + (x.scope ? ' · 자기 병원 자료만' : ' · 전체 자료') + '</span></button>'; }).join('') + '</div>' : '') + '</div>' +
      '<a class="bs" href="index.html#/home">앱 화면</a><button type="button" class="bs" data-act="a-logout" data-m="logout">로그아웃</button></div></header>';
  }
  function navHtml(cur) {
    var np = pendingUsers().filter(function (u) { return isMaster() ? u.role === 'admin' : true; }).length;
    return '<nav class="a-nav" data-m="admin-nav" aria-label="관리 메뉴"><ul>' + NAV.filter(function (n) { return isMaster() || MASTER_ONLY.indexOf(n[0]) < 0; }).map(function (n) {
      return '<li><a href="#/' + n[0] + '" data-m="nav-' + n[0] + '"' + (cur === n[0] ? ' aria-current="page"' : '') + '><span class="nav-item" data-m="menu-item">' + ic(n[2]) + n[1] + (n[0] === 'approvals' && np ? '<span class="cnt" aria-label="대기 ' + np + '건">' + np + '</span>' : '') + '</span></a></li>';
    }).join('') + '</ul></nav>';
  }
  function footHtml() { return '<footer class="a-foot"><div class="foot"><div class="foot-row"><div><p>시연용 프로토타입 · 샘플 데이터</p><p>병원·사람 이름은 모두 가상입니다. 아이콘 <a href="https://www.flaticon.com/uicons" rel="noopener" target="_blank">Uicons by Flaticon</a></p></div><span id="reset-slot"></span></div></div></footer>'; }
  function render(keep) {
    var key = location.hash.replace(/^#\/?/, '') || 'overview';
    var changed = ui.last !== key;
    if (changed) { ui.thDraft = null; ui.thErr = {}; ui.accLimit = 15; ui.acctOpen = false; }
    if (!acct()) { root.innerHTML = adminLogin() + footHtml(); ui.last = key; placeReset(); return; }
    if (!isMaster() && MASTER_ONLY.indexOf(key) >= 0) { location.replace('#/overview'); return; }
    var V = { overview: overview, approvals: approvals, thresholds: thresholds, access: access, stats: statsView, hospitals: hospitalsView, terms: termsView, ops: opsView }[key];
    if (!V) { location.replace('#/overview'); return; }
    var y = window.scrollY; var focusQ = document.activeElement && document.activeElement.id === 'aq';
    root.innerHTML = headerHtml() + '<div class="a-body">' + navHtml(key) + '<main class="a-main">' + V() + footHtml() + '</main></div>';
    if (keep && !changed) window.scrollTo(0, y); else window.scrollTo(0, 0);
    if (focusQ) { var q = $('#aq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    ui.last = key; placeReset();
  }
  function rerender() { render(true); }
  function toast(m) { toastEl.textContent = m; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2200); }
  var lastFocus;
  function modal(html) { lastFocus = document.activeElement; layer.innerHTML = '<div class="scrim" data-act="close"></div><div class="modal" role="dialog" aria-modal="true">' + html + '</div>'; layer.classList.add('open'); var f = layer.querySelector('input,select,textarea,button:not([data-act=close])'); if (f) f.focus(); }
  function closeModal() { layer.classList.remove('open'); layer.innerHTML = ''; if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) { /* */ } }
  function csv(name, rows) {
    var text = '\ufeff' + rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n');
    var url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  var resetBtn;
  function placeReset() {
    if (!resetBtn) return; var slot = document.getElementById('reset-slot');
    if (window.innerWidth >= 1024) { resetBtn.classList.remove('inline'); resetBtn.style.display = ''; if (resetBtn.parentNode !== document.body) document.body.appendChild(resetBtn); }
    else if (slot) { resetBtn.classList.add('inline'); resetBtn.style.display = ''; slot.appendChild(resetBtn); }
  }

  var ACT = {
    close: closeModal,
    acct: function () { ui.acctOpen = !ui.acctOpen; rerender(); },
    'switch': function (b) { A.set('adminSession', { account: b.dataset.id }); ui.acctOpen = false; ui.q = ''; var a = acct(); toast(a.label + ' 계정으로 바꿨어요 · ' + (a.scope ? hName(a.scope) + ' 자료만' : '전체 자료')); rerender(); },
    'a-logout': function () { A.set('adminSession', { account: null }); toast('로그아웃했어요'); rerender(); },
    'pick-acct': function (b) { layerless(b); },
    'a-login': function () { var s = root.querySelector('[data-act=pick-acct][aria-checked=true]'); A.set('adminSession', { account: s.dataset.id }); location.hash = '#/overview'; rerender(); toast('카카오 계정으로 로그인했어요 · ' + acct().label); },
    'ap-tab': function (b) { ui.apTab = b.dataset.k; rerender(); },
    approve: function (b) { var us = A.users(); var u = us.filter(function (x) { return x.id === b.dataset.id; })[0]; u.status = 'approved'; u.decided = A.tick(); A.set('users', us); ui.flash = null; toast(u.name + ' 님 가입을 승인했어요 · 웹 푸시로 알렸어요'); rerender(); },
    reject: function (b) { var u = A.users().filter(function (x) { return x.id === b.dataset.id; })[0]; modal('<h2>가입 반려</h2><p class="t-sub">' + esc(u.name) + ' · ' + esc(hName(u.hospital)) + ' · ' + esc(u.job) + '</p><div class="form-b"><label class="label" for="rj">반려 사유</label><select class="select" id="rj"><option>소속 확인 불가</option><option>중복 가입</option><option>권한 범위 아님</option></select></div><div class="modal-actions"><button type="button" class="bs" data-act="close">닫기</button><button type="button" class="bs bs-danger" data-act="reject-ok" data-id="' + u.id + '">반려</button></div>'); },
    'reject-ok': function (b) { var us = A.users(); var u = us.filter(function (x) { return x.id === b.dataset.id; })[0]; u.status = 'rejected'; u.decided = A.tick(); u.reason = $('#rj').value; A.set('users', us); closeModal(); toast(u.name + ' 님 가입을 반려했어요'); rerender(); },
    'th-undo': function () { ui.thDraft = null; ui.thErr = {}; rerender(); },
    'th-save': function () {
      var d = ui.thDraft, err = {};
      Object.keys(d).forEach(function (h) { Object.keys(d[h]).forEach(function (t) { var x = d[h][t]; if (!(x.free > x.full)) err[h + '.' + t] = '여유 기준은 포화 기준보다 커야 해요'; }); });
      ui.thErr = err; if (Object.keys(err).length) { rerender(); return; }
      A.set('thresholds', d); ui.thDraft = null; toast('병상 기준을 저장했어요 · 직원 앱 상태에 바로 반영됩니다'); rerender();
    },
    'acc-more': function () { ui.accLimit += 15; rerender(); },
    'csv-access': function () { var L = A.get('accessLog', []).filter(function (l) { var r = A.referral(l.ref); return r && inScope(r); }); csv('aram-access-' + A.md(A.now()).replace(/\s/g, '') + '.csv', [['일시', '사용자', '병원', '의뢰 번호', '행위']].concat(L.map(function (l) { return [A.md(l.at) + ' ' + A.hm(l.at), (A.user(l.user) || {}).name, hName(l.hospital), l.ref, l.action]; }))); toast('열람 기록 ' + L.length + '건을 엑셀 파일(csv)로 내려받았어요'); },
    period: function (b) { ui.period = b.dataset.k; rerender(); },
    's-sort': function (b) { var k = b.dataset.k; var num = k !== 'name' && k !== 'kind'; if (ui.sSort.k === k) ui.sSort.dir = ui.sSort.dir === 'asc' ? 'desc' : 'asc'; else ui.sSort = { k: k, dir: num ? 'desc' : 'asc' }; rerender(); var f = document.querySelector('[data-act=s-sort][data-k="' + k + '"]'); if (f) f.focus(); },
    'csv-stats': function () { var R = periodRange(), S = A.stats(R[0], R[1], scope()); csv('aram-stats-' + ui.period + '.csv', [['병원', '종류', '받은 의뢰', '수용', '보류', '재의뢰', '완료', '평균 응답(분)']].concat(S.rows.map(function (r) { return [r.name, r.kind, r.received, r.accepted, r.held, r.rereferred, r.done, r.avgResp == null ? '' : r.avgResp]; })).concat([['합계', '', S.sum.received, S.sum.accepted, S.sum.held, S.sum.rereferred, S.sum.done, S.sum.avgResp == null ? '' : S.sum.avgResp]])); toast('통계(' + PERIODS[ui.period] + ')를 엑셀 파일(csv)로 내려받았어요'); },
    'h-add': function () {
      modal('<h2>병원 추가</h2><p class="t-sub">저장하면 직원 앱 병상 목록과 의뢰 받는 병원 목록에 나타납니다</p><div class="form-b">' +
        '<div class="field" data-hf="name"><label class="label" for="hn">병원 이름</label><input class="input" id="hn" placeholder="예: 새봄여성병원"><p class="err" role="alert"></p></div>' +
        '<div class="field"><label class="label" for="hk">종류</label><select class="select" id="hk"><option>여성병원</option><option>산부인과의원</option><option>대학병원</option></select></div>' +
        '<div class="field"><label class="label" for="hd">소재지</label><select class="select" id="hd"><option value="중앙구|-1.6|2.2">중앙구</option><option value="북구|1.8|5.6">북구</option><option value="남구|0.4|-3.4">남구</option><option value="서구|-4.1|0.8">서구</option><option value="동구|5.2|-0.9">동구</option></select></div>' +
        '<div class="field" data-hf="beds"><span class="label">총 병상</span><div class="row2" style="grid-template-columns:1fr 1fr 1fr">' + A.BED_TYPES.map(function (t) { return '<span class="unit"><input class="input tnum" type="number" min="0" max="60" id="hb-' + t.id + '" value="0" aria-label="' + t.name + ' 총 병상"><span>' + (t.id === 'nicu' ? 'NICU' : t.id === 'maternal' ? '산모' : '분만') + '</span></span>'; }).join('') + '</div><p class="err" role="alert"></p></div>' +
        '</div><div class="modal-actions"><button type="button" class="bs" data-act="close">닫기</button><button type="button" class="bs bs-primary" data-act="h-save">저장</button></div>');
    },
    'h-save': function () {
      var name = $('#hn').value.trim(), kind = $('#hk').value, loc = $('#hd').value.split('|');
      var nb = {}; var sum = 0; A.BED_TYPES.forEach(function (t) { nb[t.id] = Math.max(0, Math.min(60, Number($('#hb-' + t.id).value) || 0)); sum += nb[t.id]; });
      var ok = true;
      var f1 = layer.querySelector('[data-hf=name]'), f2 = layer.querySelector('[data-hf=beds]');
      if (!name) { f1.classList.add('has-err'); f1.querySelector('.err').textContent = '병원 이름을 입력하세요'; ok = false; } else if (A.hospitals().some(function (h) { return h.name === name; })) { f1.classList.add('has-err'); f1.querySelector('.err').textContent = '이미 등록된 이름이에요'; ok = false; }
      if (!sum) { f2.classList.add('has-err'); f2.querySelector('.err').textContent = '병상을 하나 이상 입력하세요'; ok = false; }
      if (!ok) return;
      var id = 'h' + Date.now().toString(36);
      var hs = A.hospitals(); hs.push({ id: id, name: name, kind: kind, x: Number(loc[1]), y: Number(loc[2]), phone: '02-6100-' + String(1000 + hs.length * 111).slice(0, 4), addr: loc[0] + ' (주소 입력 전)', img: null, link: '직접 입력' }); A.set('hospitals', hs);
      var B = A.get('beds', {}); B[id] = {}; A.BED_TYPES.forEach(function (t) { B[id][t.id] = { total: nb[t.id], used: 0, source: 'manual', by: null, at: A.now() }; }); A.set('beds', B);
      var T = A.get('thresholds', {}); T[id] = { nicu: { free: 3, full: 0 }, maternal: { free: 3, full: 0 }, delivery: { free: 3, full: 0 } }; A.set('thresholds', T);
      ui.flash = id; closeModal(); toast(name + '을(를) 추가했어요 · 직원 앱 병상 목록에 나타납니다'); rerender();
    },
    't-tab': function (b) { ui.termsTab = b.dataset.k; rerender(); },
    't-edit': function () { var t = A.get('terms', {})[ui.termsTab]; var nv = (Math.round((Number(t.version) + 0.1) * 10) / 10).toFixed(1);
      modal('<h2>' + t.title + ' 새 버전</h2><p class="t-sub">현재 ' + t.version + ' → ' + nv + '</p><div class="form-b"><div class="field"><label class="label" for="tv">시행일</label><input class="input" id="tv" value="2027년 1월 1일"></div><div class="field"><label class="label" for="tb">' + esc(t.body[0][0]) + '</label><textarea class="textarea" id="tb" rows="4">' + esc(t.body[0][1]) + '</textarea></div></div><div class="modal-actions"><button type="button" class="bs" data-act="close">닫기</button><button type="button" class="bs bs-primary" data-act="t-save" data-v="' + nv + '">등록</button></div>'); },
    't-save': function (b) { var T = A.get('terms', {}); var t = T[ui.termsTab]; t.version = b.dataset.v; t.effective = $('#tv').value.trim() || t.effective; t.body[0][1] = $('#tb').value.trim() || t.body[0][1]; t.updated = A.tick(); A.set('terms', T); closeModal(); toast(t.title + ' ' + t.version + '을 등록했어요 · 직원 앱에도 보입니다'); rerender(); },
    backup: function () { var B = A.get('backups', []); B.unshift({ at: A.tick(), sizeMb: B[0].sizeMb + 1, result: 'ok', kind: '수동' }); A.set('backups', B); ui.flash = 'backup'; toast('백업을 마쳤어요 · ' + B[0].sizeMb + 'MB'); rerender(); },
    ping: function () { if (!A.sync().ok) { A.syncNow(); toast('연결 점검 완료 · 병상 API 다시 받음 · 4개 연동 모두 정상'); rerender(); return; } toast('연결 점검 완료 · 4개 연동 모두 정상'); }
  };
  function layerless(b) { root.querySelectorAll('[data-act=pick-acct]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); }); }

  document.addEventListener('DOMContentLoaded', function () {
    root = $('#root'); layer = $('#layer'); toastEl = $('#toast');
    if (window.DemoKit && DemoKit.reset) resetBtn = DemoKit.reset({ position: 'bottom-left', onReset: function () { A.resetAll(); location.hash = '#/overview'; location.reload(); } });
    if (!location.hash) location.replace('#/overview');
    render(false);
    window.addEventListener('hashchange', function () { closeModal(); render(false); });
    window.addEventListener('resize', placeReset);
    window.addEventListener('storage', function () { rerender(); });
    document.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-act]');
      if (!b) { if (ui.acctOpen && !ev.target.closest('.acct')) { ui.acctOpen = false; rerender(); } return; }
      if (b.disabled) return; var f = ACT[b.dataset.act]; if (f) { ev.preventDefault(); f(b); }
    });
    document.addEventListener('input', function (ev) {
      var t = ev.target;
      if (t.id === 'aq') { ui.q = t.value.trim(); rerender(); return; }
      if (t.dataset.th && ui.thDraft) { var p = t.dataset.th.split('.'); ui.thDraft[p[0]][p[1]][p[2]] = Number(t.value); delete ui.thErr[p[0] + '.' + p[1]]; var pos = t.dataset.th; rerender(); var el = document.querySelector('[data-th="' + pos + '"]'); if (el) { el.focus(); } }
      if (t.dataset.f === 'accQ') { ui.accQ = t.value; rerender(); var e2 = document.querySelector('[data-f=accQ]'); e2.focus(); e2.setSelectionRange(e2.value.length, e2.value.length); }
      var hf = t.closest && t.closest('.has-err'); if (hf && layer.contains(hf)) { hf.classList.remove('has-err'); }
    });
    document.addEventListener('change', function (ev) { var t = ev.target; if (t.dataset.f && t.dataset.f !== 'accQ') { ui[t.dataset.f] = t.value; rerender(); } });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { if (layer.classList.contains('open')) closeModal(); else if (ui.acctOpen) { ui.acctOpen = false; rerender(); } } });
  });
})();
