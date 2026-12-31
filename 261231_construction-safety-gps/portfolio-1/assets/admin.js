/* 오늘현장 관리자 웹 — 원본 구성 재현. 숫자는 모두 data.js 계산 함수에서 온다. */
(function () {
  'use strict';
  var E = OS.esc, hm = OS.hm, I = window.Icon, SH = window.Shape, ST = window.StateIcon;
  var $root = document.getElementById('root');
  OS.load();
  function db() { return OS.db(); }
  var SK = OS.KEY + '.session.admin';
  function signedIn() { try { var s = JSON.parse(localStorage.getItem(SK)); return s ? !!s.in : true; } catch (e) { return true; } }
  function setSigned(v) { localStorage.setItem(SK, JSON.stringify({ in: v })); }
  function go(r, replace) { if (replace) location.replace('#/' + r); else location.hash = '#/' + r; }
  function comp(k) { return OS.company(k); }
  function shapeOf(k, size) { var c = comp(k); return SH(c.shape, c.color, size || 14); }
  function trade(w) { return OS.trade(w.company, w.trade); }
  var ST_BADGE = { inside: ['lime', '현장 안'], stale: ['red', '전송 없음'], outside: ['zinc', '현장 밖'], absent: ['zinc', '미출근'], done: ['zinc', '기록됨'] };
  function badge(st) { var b = ST_BADGE[st]; return '<span class="badge ' + b[0] + '">' + b[1] + '</span>'; }
  function initial(w, lg) {
    if (w.id === 'w-017') return '<span class="avatar' + (lg ? ' lg' : '') + '"><img src="assets/img/worker-avatar.webp" alt="">' + shapeOf(w.company, lg ? 16 : 12) + '</span>';
    return '<span class="avatar' + (lg ? ' lg' : '') + '" aria-hidden="true">' + E(w.name.slice(0, 1)) + shapeOf(w.company, lg ? 16 : 12) + '</span>';
  }
  function stamp(s) { return OS.stamp(s); }   // 날짜·시각 표기는 앱과 같은 공용 함수 하나

  /* ---------- 토스트 ---------- */
  var tt;
  function toast(msg, action) {
    var t = document.getElementById('toast');
    t.innerHTML = '<span style="flex:1">' + E(msg) + '</span>' + (action ? '<button type="button" class="tbtn" id="toast-act">' + E(action.label) + '</button>' : '');
    t.classList.add('show');
    if (action) document.getElementById('toast-act').onclick = function () { t.classList.remove('show'); action.run(); };
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('show'); }, 2500);
  }
  function download(name, rows) {
    var csv = '\ufeff' + rows.map(function (r) { return r.map(function (c) { c = String(c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n');
    var url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* ---------- 사이드바 ---------- */
  var NAV = [['home', '오늘 현황', 'home'], ['map', '현장 지도', 'mapS'], ['attendance', '출근 기록', 'clip'], ['workers', '근로자', 'users'], ['approvals', '가입 승인', 'userplus'], ['settings', '설정', 'gear']];
  function sidebar(cur) {
    var pend = OS.pending(), ad = db().admin;
    var h = '<div class="sb-head"><div class="menu-wrap"><button type="button" class="sb-item site-btn" data-menu-btn="site" aria-haspopup="menu" aria-expanded="false"><img class="site-img" src="assets/img/site-aerial.webp" alt=""><span class="lbl">' + E(db().settings.siteName) + '</span>' + I('chevD', 16) + '</button>' +
      '<div class="menu" data-menu="site" role="menu" style="left:0;top:48px;width:100%"><div class="mhd">' + E(db().settings.siteName) + '<small>' + E(db().site.owner) + ' · 협력업체 ' + db().companies.length + '곳 · 근로자 ' + OS.headcount() + '명</small></div><div class="msep"></div><div class="mnote">다른 현장 추가는 본사 관리자에게 요청해 주세요.</div></div></div></div>';
    h += '<div class="sb-body"><nav class="sb-section">';
    NAV.forEach(function (n) {
      h += '<a class="sb-item" href="#/' + n[0] + '" data-nav="' + n[0] + '"' + (cur === n[0] ? ' aria-current="page"' : '') + '>' + I(n[2], 20) + '<span>' + n[1] + '</span>' + (n[0] === 'approvals' && pend.length ? '<span class="badge zinc count" aria-label="대기 ' + pend.length + '건">' + pend.length + '</span>' : '') + '</a>';
    });
    h += '</nav><div class="sb-heading">승인 대기</div>';
    if (!pend.length) h += '<div class="sb-empty">처리할 신청이 없어요</div>';
    else { h += '<div class="sb-section">'; pend.slice(0, 3).forEach(function (a) { h += '<a class="sb-item" href="#/approvals/' + a.id + '"' + (cur === 'approval-' + a.id ? ' aria-current="page"' : '') + '><span>' + E(a.name) + '</span><span class="muted" style="margin-left:auto;font-size:12px">' + E(comp(a.company).name) + '</span></a>'; });
      if (pend.length > 3) h += '<a class="sb-item" href="#/approvals"><span class="muted">대기 ' + (pend.length - 3) + '건 더 보기</span></a>';
      h += '</div>'; }
    h += '<div class="sb-spacer"></div><div class="sb-section"><a class="sb-item" href="index.html" data-link="worker-app">' + I('phoneS', 20) + '<span>근로자 앱 열기</span></a><a class="sb-item" href="#/help"' + (cur === 'help' ? ' aria-current="page"' : '') + '>' + I('question', 20) + '<span>도움말</span></a></div></div>';
    h += '<div class="sb-foot"><div class="menu-wrap"><button type="button" class="sb-item user-btn" data-menu-btn="user" aria-haspopup="menu" aria-expanded="false"><img src="assets/img/admin-avatar.webp" alt=""><span class="who"><b>' + E(ad.name) + '</b><small>' + E(ad.team) + '</small></span>' + I('chevU', 16) + '</button>' +
      userMenu('left:0;bottom:56px;width:100%') + '</div><p class="sb-note">시연용 프로토타입 · 샘플 데이터</p><div class="sb-resetroom"></div></div>';
    return h;
  }
  function userMenu(pos) {
    var ad = db().admin;
    return '<div class="menu" data-menu="user" role="menu" style="' + pos + '"><div class="mhd"><b>' + E(ad.name) + '</b><small>' + E(ad.team) + '</small><small>' + E(ad.email) + '</small></div><div class="msep"></div>' +
      '<a class="mi" role="menuitem" href="#/account">' + I('user', 16) + '내 계정</a><a class="mi" role="menuitem" href="#/help">' + I('question', 16) + '도움말</a><div class="msep"></div><button type="button" class="mi" role="menuitem" data-action="logout">' + I('logout', 16) + '로그아웃</button></div>';
  }
  function shell(cur, content, narrow) {
    $root.innerHTML = '<div class="shell"><aside class="sidebar" aria-label="메뉴">' + sidebar(cur) + '</aside><div class="main">' +
      '<header class="mhead"><button type="button" class="iconbtn" id="open-nav" aria-label="메뉴 열기">' + I('menu') + '</button><div class="menu-wrap"><button type="button" class="iconbtn" data-menu-btn="user" aria-haspopup="menu" aria-expanded="false" aria-label="' + E(db().admin.name) + ' 메뉴"><img src="assets/img/admin-avatar.webp" alt=""></button>' + userMenu('right:0;top:48px') + '</div></header>' +
      '<main class="panel" id="main"><div class="container' + (narrow ? ' narrow' : '') + '">' + content + '</div></main></div></div>' +
      '<div class="drawer-bg" id="drawer-bg"></div><div class="drawer" role="dialog" aria-label="메뉴"><div class="dpanel"><div class="dclose"><button type="button" class="iconbtn" id="close-nav" aria-label="메뉴 닫기">' + I('x') + '</button></div><aside class="sidebar">' + sidebar(cur) + '</aside></div></div>';
    document.body.classList.remove('drawer-open', 'auth-page');
    document.getElementById('open-nav').onclick = function () { document.body.classList.add('drawer-open'); var f = document.querySelector('.drawer .sb-item'); if (f) f.focus(); };
    document.getElementById('close-nav').onclick = closeDrawer;
    document.getElementById('drawer-bg').onclick = closeDrawer;
    $root.querySelectorAll('.drawer a').forEach(function (a) { a.addEventListener('click', closeDrawer); });
    bindCommon();
  }
  function closeDrawer() { document.body.classList.remove('drawer-open'); }
  function bindCommon() {
    $root.querySelectorAll('[data-menu-btn]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var m = b.parentNode.querySelector('.menu[data-menu="' + b.getAttribute('data-menu-btn') + '"]'), open = !m.classList.contains('open');
        closeMenus(); if (open) { m.classList.add('open'); b.setAttribute('aria-expanded', 'true'); var f = m.querySelector('.mi'); if (f) f.focus(); }
      });
    });
    $root.querySelectorAll('[data-action=logout]').forEach(function (b) { b.addEventListener('click', function () { setSigned(false); closeMenus(); go('login'); }); });
  }
  function closeMenus() { document.querySelectorAll('.menu.open').forEach(function (m) { m.classList.remove('open'); var b = m.parentNode.querySelector('[data-menu-btn]'); if (b) b.setAttribute('aria-expanded', 'false'); }); }
  document.addEventListener('click', function (e) { if (!e.target.closest('.menu')) closeMenus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenus(); closeDrawer(); var d = document.querySelector('.dlg-bg'); if (d) d.remove(); } });

  /* ---------- 표(1440) + 접은 목록(390) ---------- */
  function table(cols, rows, opts) {
    opts = opts || {};
    var h = '<div class="only-wide"><div class="tbl-wrap"><div><table class="tbl' + (opts.cls ? ' ' + opts.cls : '') + '"><thead><tr>' + cols.map(function (c) { return '<th class="' + (c.cls || '') + '">' + c.h + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr' + (r.href ? ' data-href="' + r.href + '"' : '') + (r.attrs || '') + '>' + r.cells.map(function (c, i) {
        var link = i === 0 && r.href ? '<a class="rowlink" href="' + r.href + '" aria-label="' + E(r.label || '') + '"></a>' : i === 0 && r.selBtn ? r.selBtn : '';
        return '<td class="' + (cols[i].cls || '') + '">' + link + (cols[i].raw ? c : '<span class="cell">' + c + '</span>') + '</td>';
      }).join('') + '</tr>';
    });
    if (opts.foot) h += opts.foot;
    h += '</tbody></table></div></div></div>';
    h += '<ul class="mlist only-narrow">' + rows.map(function (r) { return '<li' + (r.attrs || '') + '>' + r.narrow + '</li>'; }).join('') + (opts.narrowFoot || '') + '</ul>';
    return h;
  }
  function bindRows() {
    $root.querySelectorAll('tr[data-href]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button,a')) return; location.hash = tr.getAttribute('data-href'); }); tr.style.cursor = 'pointer'; });
  }
  var pages = {};
  function pager(key, total, per) {
    var p = pages[key] || 1, n = Math.max(1, Math.ceil(total / per)); if (p > n) p = pages[key] = n;
    if (total <= per) return { from: 0, to: total, html: '' };
    var from = (p - 1) * per, to = Math.min(total, from + per);
    var h = '<nav class="pager" aria-label="쪽"><span class="info">' + (from + 1) + '–' + to + ' / ' + total + '건</span><div class="pages"><button type="button" class="pg" data-pg="' + key + '" data-to="' + (p - 1) + '"' + (p === 1 ? ' disabled' : '') + ' aria-label="이전 쪽">' + I('chevL', 16) + '</button>';
    for (var i = 1; i <= n; i++) h += '<button type="button" class="pg" data-pg="' + key + '" data-to="' + i + '"' + (i === p ? ' aria-current="page"' : '') + '>' + i + '</button>';
    h += '<button type="button" class="pg" data-pg="' + key + '" data-to="' + (p + 1) + '"' + (p === n ? ' disabled' : '') + ' aria-label="다음 쪽">' + I('chevR', 16) + '</button></div></nav>';
    return { from: from, to: to, html: h };
  }
  function bindPager(rerender) {
    $root.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { if (b.disabled) return; pages[b.getAttribute('data-pg')] = +b.getAttribute('data-to'); rerender(); document.getElementById('main').scrollIntoView ? window.scrollTo(0, 0) : 0; }); });
  }

  /* ---------- 오늘 현황(Home) ---------- */
  var homeCmp = 'yesterday';
  function vHome() {
    var s = OS.todayStats(), base = homeCmp === 'yesterday' ? OS.addDays(OS.NOW_DATE, -1) : OS.addDays(OS.NOW_DATE, -7);
    var prev = OS.attendanceOn(base), prevInside = prev.filter(function (r) { return r.arr <= OS.NOW_MIN && r.last >= OS.NOW_MIN; }).length;
    var stamp0 = base + ' ' + hm(OS.NOW_MIN);
    var prevPend = db().applications.filter(function (a) { return a.at <= stamp0 && (!a.doneAt || a.doneAt > stamp0); }).length;
    var pend = OS.pending().length, cmpTxt = homeCmp === 'yesterday' ? '어제 대비' : '지난주 대비';
    function stat(t, v, diff, goodUp, metric) {
      var d = diff > 0 ? '+' + diff : String(diff), good = diff === 0 ? null : (diff > 0) === goodUp;
      return '<div class="stat"><hr class="divider"><div class="t">' + t + '</div><div class="v">' + (metric ? '<span data-metric="' + metric + '">' + v + '</span>' : v) + '<span style="font-size:14px;font-weight:500;margin-left:2px">' + (t.indexOf('승인') >= 0 ? '건' : '명') + '</span></div><div class="c"><span class="badge ' + (good === null ? 'zinc' : good ? 'lime' : 'pink') + '">' + d + '</span> <span class="muted">' + cmpTxt + '</span></div></div>';
    }
    var h = '<div data-screen="admin-home"><h1>안녕하세요, ' + E(db().admin.name) + '님</h1>' +
      '<div style="margin-top:32px;display:flex;align-items:flex-end;justify-content:space-between;gap:16px"><h2>오늘 현황 <span class="muted wide-inline" style="font-weight:400">· ' + OS.mdw(OS.NOW_DATE) + ' ' + hm(OS.NOW_MIN) + ' 기준</span></h2><div><label class="sr" for="cmp">비교 기준</label><select class="select" id="cmp" style="width:auto"><option value="yesterday"' + (homeCmp === 'yesterday' ? ' selected' : '') + '>어제와 비교</option><option value="week"' + (homeCmp === 'week' ? ' selected' : '') + '>지난주 같은 요일과 비교</option></select></div></div>' +
      '<div class="stats">' + stat('현장 안', s.inside, s.inside - prevInside, true) + stat('오늘 출근', s.attended, s.attended - prev.length, true, 'today-attendance') + stat('전송 없음', s.stale, s.stale, false) + stat('승인 대기', pend, pend - prevPend, false) + '</div>';
    var rows = OS.attendanceOn(OS.NOW_DATE).slice().reverse().slice(0, 10);
    h += '<h2 style="margin-top:56px">최근 출근</h2>' + table(
      [{ h: '출근 시각' }, { h: '이름' }, { h: '업체' }, { h: '직종' }, { h: '마지막 전송', cls: 'r' }],
      rows.map(function (r) {
        return { href: '#/workers/' + r.w.id, label: r.w.name + ' 상세',
          cells: [hm(r.arr), E(r.w.name), shapeOf(r.w.company) + E(comp(r.w.company).name), '<span class="m">' + E(trade(r.w)) + '</span>', hm(r.last)],
          narrow: '<a class="mrow" href="#/workers/' + r.w.id + '"><div><div class="l1">' + E(r.w.name) + '</div><div class="l2">' + shapeOf(r.w.company, 12) + E(comp(r.w.company).name) + ' · ' + E(trade(r.w)) + '</div></div><div class="rt"><b>' + hm(r.arr) + ' 출근</b><span class="l2">마지막 ' + hm(r.last) + '</span></div></a>' };
      })) + '</div>';
    shell('home', h);
    document.getElementById('cmp').addEventListener('change', function () { homeCmp = this.value; vHome(); });
    bindRows();
  }

  /* ---------- 출근 기록(Orders) ---------- */
  var att = { date: OS.NOW_DATE, company: '', q: '' };
  function vAttendance() {
    var isToday = att.date === OS.NOW_DATE, all = OS.attendanceOn(att.date);
    var rows = all.filter(function (r) { return (!att.company || r.w.company === att.company) && (!att.q || r.w.name.indexOf(att.q) >= 0); });
    var per = {}; all.forEach(function (r) { per[r.w.company] = (per[r.w.company] || 0) + 1; });
    var pg = pager('att', rows.length, 20);
    var h = '<div class="titlebar center"><h1>출근 기록</h1><button type="button" class="btn solid" data-ref="primary-action" id="xls">' + I('download', 16) + '엑셀 내려받기</button></div>' +
      '<div class="filters"><div class="datenav"><button type="button" class="iconbtn" id="d-prev" aria-label="이전 날">' + I('chevL', 20) + '</button><span class="dlabel">' + OS.mdw(att.date) + (isToday ? ' 오늘' : '') + '</span><button type="button" class="iconbtn" id="d-next" aria-label="다음 날"' + (isToday ? ' disabled' : '') + '>' + I('chevR', 20) + '</button></div>' +
      '<div><label class="sr" for="att-co">업체</label><select class="select" id="att-co" style="width:auto"><option value="">모든 업체</option>' + db().companies.map(function (c) { return '<option value="' + c.key + '"' + (att.company === c.key ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="grow"><div class="ingroup">' + I('search', 16) + '<label class="sr" for="att-q">이름 검색</label><input class="input" id="att-q" type="search" placeholder="이름 검색…" value="' + E(att.q) + '"></div></div></div>' +
      '<div class="sumline"><span><b>' + (isToday ? '<span data-metric="today-attendance">' + all.length + '</span>' : all.length) + '명</b> 출근</span>' + db().companies.map(function (c) { return '<span>' + SH(c.shape, c.color, 12) + E(c.name) + ' <b>' + (per[c.key] || 0) + '</b></span>'; }).join('') + (rows.length !== all.length ? '<span>· 거른 결과 <b>' + rows.length + '</b>명</span>' : '') + '</div>';
    if (!all.length) h += '<div class="empty-state">' + (OS.isWorkday(att.date) ? '이 날은 출근 기록이 없어요' : '휴무일이라 출근 기록이 없어요') + '</div>';
    else if (!rows.length) h += '<div class="empty-state">검색 결과가 없어요<br><button type="button" class="btn outline" id="att-clear">거르기 지우기</button></div>';
    else {
      h += table(
        [{ h: '번호' }, { h: '출근 시각' }, { h: '이름' }, { h: '업체' }, { h: '직종' }, { h: isToday ? '마지막 전송' : '마지막 확인', cls: 'r' }, { h: '상태' }],
        rows.slice(pg.from, pg.to).map(function (r, i) {
          var n = all.indexOf(r) + 1;
          return { href: '#/workers/' + r.w.id, label: r.w.name + ' 상세',
            cells: ['<span class="m">' + n + '</span>', hm(r.arr), E(r.w.name), shapeOf(r.w.company) + E(comp(r.w.company).name), '<span class="m">' + E(trade(r.w)) + '</span>', hm(r.last), badge(r.st)],
            narrow: '<a class="mrow" href="#/workers/' + r.w.id + '"><div><div class="l1">' + E(r.w.name) + '</div><div class="l2">' + shapeOf(r.w.company, 12) + E(comp(r.w.company).name) + ' · ' + E(trade(r.w)) + '</div></div><div class="rt"><b>' + hm(r.arr) + ' 출근</b>' + badge(r.st) + '</div></a>' };
        })) + pg.html;
    }
    shell('attendance', h);
    document.getElementById('d-prev').onclick = function () { att.date = OS.addDays(att.date, -1); pages.att = 1; vAttendance(); };
    document.getElementById('d-next').onclick = function () { if (!isToday) { att.date = OS.addDays(att.date, 1); pages.att = 1; vAttendance(); } };
    document.getElementById('att-co').onchange = function () { att.company = this.value; pages.att = 1; vAttendance(); };
    var q = document.getElementById('att-q'); q.oninput = debounce(function () { att.q = q.value.trim(); pages.att = 1; vAttendance(); var n = document.getElementById('att-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250);
    var cl = document.getElementById('att-clear'); if (cl) cl.onclick = function () { att.company = ''; att.q = ''; vAttendance(); };
    document.getElementById('xls').onclick = function () {
      var name = '출근기록_' + att.date + '.csv';
      download(name, [['번호', '날짜', '출근 시각', '이름', '업체', '직종', isToday ? '마지막 전송' : '마지막 확인', '전송 횟수']].concat(rows.map(function (r) { return [all.indexOf(r) + 1, att.date, hm(r.arr), r.w.name, comp(r.w.company).name, trade(r.w), hm(r.last), r.cnt]; })));
      toast(OS.mdw(att.date) + ' 출근 기록 ' + rows.length + '건을 내려받았어요');
    };
    bindRows(); bindPager(vAttendance);
  }
  function debounce(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }

  /* ---------- 근로자(Events) ---------- */
  var wk = { q: '', sort: 'name' };
  function vWorkers() {
    var list = db().workers.filter(function (w) { return !wk.q || w.name.indexOf(wk.q) >= 0 || comp(w.company).name.indexOf(wk.q) >= 0; });
    var ym = OS.NOW_DATE.slice(0, 7);
    var info = list.map(function (w) { var d = OS.workDays(w.id, ym), last = d[d.length - 1]; return { w: w, days: d.length, last: last, st: OS.status(w.id) }; });
    if (wk.sort === 'name') info.sort(function (a, b) { return a.w.name.localeCompare(b.w.name, 'ko'); });
    if (wk.sort === 'days') info.sort(function (a, b) { return b.days - a.days || a.w.name.localeCompare(b.w.name, 'ko'); });
    if (wk.sort === 'recent') info.sort(function (a, b) { var x = a.last ? a.last.date + hm(a.last.arr) : '', y = b.last ? b.last.date + hm(b.last.arr) : ''; return x < y ? 1 : x > y ? -1 : 0; });
    var pg = pager('wk', info.length, 20);
    var h = '<div class="titlebar"><div style="flex:1;min-width:0"><h1>근로자</h1><div class="filters" style="max-width:576px"><div class="grow" style="max-width:none"><div class="ingroup">' + I('search', 16) + '<label class="sr" for="wk-q">근로자 검색</label><input class="input" id="wk-q" type="search" placeholder="이름·업체 검색…" value="' + E(wk.q) + '"></div></div>' +
      '<div><label class="sr" for="wk-sort">정렬</label><select class="select" id="wk-sort" style="width:auto"><option value="name"' + (wk.sort === 'name' ? ' selected' : '') + '>이름순</option><option value="days"' + (wk.sort === 'days' ? ' selected' : '') + '>근로일수순</option><option value="recent"' + (wk.sort === 'recent' ? ' selected' : '') + '>최근 출근순</option></select></div></div></div>' +
      '<a class="btn solid" data-ref="primary-action" href="#/approvals">' + I('userplus', 16) + '가입 승인 ' + OS.pending().length + '건</a></div>';
    h += '<p class="text" style="margin-top:24px">승인된 근로자 ' + OS.headcount() + '명 · ' + db().companies.map(function (c) { return E(c.name) + ' ' + OS.headcount(c.key); }).join(' · ') + '</p>';
    if (!info.length) h += '<div class="empty-state">검색 결과가 없어요<br><button type="button" class="btn outline" id="wk-clear">거르기 지우기</button></div>';
    h += '<ul class="elist" style="margin-top:16px">' + info.slice(pg.from, pg.to).map(function (o) {
      var w = o.w, c = comp(w.company);
      return '<li><div class="erow"><div class="main-l">' + initial(w, true) + '<div><div><a class="name" href="#/workers/' + w.id + '">' + E(w.name) + '</a></div><div class="sub">' + E(c.name) + ' · ' + E(trade(w)) + ' · ' + OS.mask(w.phone) + '</div><div class="sub2">12월 근로 ' + o.days + '일 · ' + (o.last ? '최근 출근 ' + OS.mdw(o.last.date) + ' ' + hm(o.last.arr) : '첫 출근 예정 ' + OS.mdw(w.firstDay)) + '</div></div></div>' +
        '<div class="right">' + badge(o.st) + '<div class="menu-wrap"><button type="button" class="iconbtn" data-menu-btn="w-' + w.id + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + E(w.name) + ' 메뉴">' + I('more', 20) + '</button><div class="menu" data-menu="w-' + w.id + '" role="menu" style="right:0;top:44px"><a class="mi" role="menuitem" href="#/workers/' + w.id + '">' + I('user', 16) + '상세 보기</a>' + (o.st !== 'absent' ? '<a class="mi" role="menuitem" href="#/map/' + w.id + '">' + I('map', 16) + '지도에서 보기</a>' : '<div class="mnote">오늘 출근 전이라 지도에 없어요</div>') + '</div></div></div></div></li>';
    }).join('') + '</ul>' + pg.html;
    shell('workers', h);
    var q = document.getElementById('wk-q'); q.oninput = debounce(function () { wk.q = q.value.trim(); pages.wk = 1; vWorkers(); var n = document.getElementById('wk-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250);
    document.getElementById('wk-sort').onchange = function () { wk.sort = this.value; pages.wk = 1; vWorkers(); };
    var cl = document.getElementById('wk-clear'); if (cl) cl.onclick = function () { wk.q = ''; vWorkers(); };
    bindPager(vWorkers);
  }

  /* ---------- 근로자 상세(Order 상세) ---------- */
  var dYm = {};
  function ymAdd(ym, n) { var y = +ym.slice(0, 4), m = +ym.slice(5) + n; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return y + '-' + String(m).padStart(2, '0'); }
  function vWorker(id) {
    var w = OS.worker(id); if (!w) return notFound('근로자');
    var c = comp(w.company), st = OS.status(w.id), a = db().applications.find(function (x) { return x.id === w.appId; }) || {};
    var thisM = OS.workDays(w.id, OS.NOW_DATE.slice(0, 7)), arr = OS.arrival(w.id), lp = OS.lastPt(w.id), fw = OS.firstWork(w.id);
    var ym = dYm[id] || OS.NOW_DATE.slice(0, 7);
    var h = '<a class="backlink" href="#/workers">' + I('chevL', 16) + '근로자</a>' +
      '<div style="margin-top:16px"><div class="titlebar center" style="justify-content:flex-start">' + initial(w, true) + '<h1>' + E(w.name) + '</h1>' + badge(st) + '</div>' +
      '<div class="metarow"><div class="metas"><span>' + I('building', 16) + E(c.name) + ' · ' + E(trade(w)) + '</span><span>' + I('phone', 16) + OS.mask(w.phone) + '</span><span>' + I('cal', 16) + '승인 ' + stamp(w.approvedAt) + '</span></div>' +
      '<div class="titlebar actions"><a class="btn outline" href="#/map/' + w.id + '"' + (st === 'absent' ? ' aria-disabled="true" tabindex="-1" style="opacity:.5;pointer-events:none"' : '') + '>' + I('map', 16) + '지도에서 보기</a><button type="button" class="btn solid" data-ref="primary-action" id="w-xls">' + I('download', 16) + '출근 기록 내려받기</button></div></div></div>';
    h += '<div class="stats three" style="margin-top:32px">' +
      '<div class="stat"><hr class="divider"><div class="t">이번 달 근로일수</div><div class="v">' + thisM.length + '<span style="font-size:14px;font-weight:500;margin-left:2px">일</span></div><div class="c muted">' + (OS.monthInfo(w.id, OS.NOW_DATE.slice(0, 7)).planned ? '첫 출근 예정 ' + OS.mdw(w.firstDay) : (+OS.NOW_DATE.slice(5, 7)) + '월 근로 가능일 ' + possibleDays(w, OS.NOW_DATE.slice(0, 7)) + '일 중') + '</div></div>' +
      '<div class="stat"><hr class="divider"><div class="t">오늘 출근</div><div class="v">' + (arr !== null ? hm(arr) : '—') + '</div><div class="c">' + (arr !== null ? '<span class="muted">현장 경계 안 첫 전송</span>' : '<span class="muted">오늘 기록 없음</span>') + '</div></div>' +
      '<div class="stat"><hr class="divider"><div class="t">마지막 위치 전송</div><div class="v">' + (lp ? hm(lp[0]) : '—') + '</div><div class="c">' + (lp ? badge(st) + ' <span class="muted">' + (OS.NOW_MIN - lp[0]) + '분 전 · 오늘 ' + OS.todayPts(w.id).length + '회</span>' : '<span class="muted">오늘 전송 없음</span>') + '</div></div></div>';
    h += '<div style="margin-top:48px"><h2>근로자 정보</h2><hr class="divider" style="margin-top:16px"><dl class="dl">' +
      '<dt>이름</dt><dd>' + E(w.name) + '</dd><dt>소속 업체</dt><dd>' + shapeOf(w.company) + E(c.name) + '</dd><dt>직종</dt><dd>' + E(trade(w)) + '</dd><dt>휴대폰</dt><dd>' + OS.mask(w.phone) + '</dd>' +
      '<dt>가입 신청</dt><dd>' + (a.at ? stamp(a.at) : '—') + '</dd><dt>승인</dt><dd>' + stamp(w.approvedAt) + (a.by ? ' · ' + E(a.by) : '') + '</dd><dt>첫 출근</dt><dd>' + (fw ? OS.mdw(fw) + ' ' + hm(OS.arrival(w.id, fw)) : '첫 출근 예정 ' + OS.mdw(w.firstDay)) + '</dd></dl></div>';
    h += '<div style="margin-top:48px">' + daysSection(w, ym) + '</div>';
    var pts = OS.todayPts(w.id) || [];
    h += '<div style="margin-top:48px"><h2>최근 위치 전송</h2><hr class="divider" style="margin-top:16px"><dl class="dl">' +
      (pts.length ? pts.slice(-5).reverse().map(function (p) { return '<dt>' + OS.mdw(OS.NOW_DATE) + ' ' + hm(p[0]) + '</dt><dd>' + (p[3] ? '<span class="badge lime">현장 안</span>' : '<span class="badge zinc">현장 밖</span>') + '<span class="muted">' + (p[4] ? '앱 닫힘 중 전송' : '앱 사용 중') + '</span></dd>'; }).join('') : '<dt>오늘</dt><dd class="muted">전송 기록이 없어요</dd>') + '</dl></div>';
    shell('workers', h);
    var mp = document.getElementById('dm-prev'), mn = document.getElementById('dm-next');
    if (mp) mp.onclick = function () { if (!mp.disabled) { dYm[id] = ymAdd(ym, -1); vWorker(id); } };
    if (mn) mn.onclick = function () { if (!mn.disabled) { dYm[id] = ymAdd(ym, 1); vWorker(id); } };
    var more = document.getElementById('dm-more');
    if (more) more.onclick = function () { var y = window.scrollY; dOpen[id + ym] = !dOpen[id + ym]; vWorker(id); window.scrollTo(0, y); var b = document.getElementById('dm-more'); if (b) b.focus({ preventScroll: true }); };
    document.getElementById('w-xls').onclick = function () {
      var rows = [['날짜', '요일', '출근 시각', '마지막 확인', '전송 횟수']];
      var months = []; for (var m = (fw || OS.NOW_DATE).slice(0, 7); m <= OS.NOW_DATE.slice(0, 7); m = ymAdd(m, 1)) months.push(m);
      var n = 0; months.forEach(function (m) { OS.workDays(w.id, m).forEach(function (r) { n++; rows.push([r.date, OS.DOW[OS.dow(r.date)], hm(r.arr), hm(r.last), r.cnt]); }); });
      download(w.name + '_출근기록.csv', rows); toast(w.name + '님 출근 기록 ' + n + '일을 내려받았어요');
    };
  }
  function possibleDays(w, ym) { return OS.monthInfo(w.id, ym).possible; }   // 앱 '출근 기록'과 같은 계산
  function daysSection(w, ym) {
    var mi = OS.monthInfo(w.id, ym), list = mi.list, map = mi.map, miss = mi.miss, off = mi.off.length;
    var minYm = mi.startYm, maxYm = OS.NOW_DATE.slice(0, 7);
    var y = +ym.slice(0, 4), m = +ym.slice(5), d, i;
    function kind(d) { if (map[d]) return 'work'; if (!OS.isWorkday(d)) return 'off'; return miss.indexOf(d) >= 0 ? 'miss' : 'none'; }
    var head = '<div class="titlebar center"><h2>근로 날짜</h2><div class="mnav"><button type="button" class="iconbtn" id="dm-prev" aria-label="이전 달"' + (ym <= minYm ? ' disabled' : '') + '>' + I('chevL', 20) + '</button><b>' + y + '년 ' + m + '월</b><button type="button" class="iconbtn" id="dm-next" aria-label="다음 달"' + (ym >= maxYm ? ' disabled' : '') + '>' + I('chevR', 20) + '</button></div></div>';
    var sum = '<p class="text" style="margin-top:8px">' + (mi.empty ? '' : OS.mdw(mi.from) + ' ~ ' + OS.mdw(mi.to) + ' · ') + '근로 <b style="color:var(--b-ink)">' + list.length + '일</b> · 결근 ' + miss.length + '일 · 휴무 ' + off + '일' + (mi.planned ? ' · 첫 출근 예정 ' + OS.mdw(mi.planned) : '') + '</p>';
    var h = head + sum;
    // 날짜별 표: 출근한 날 + 결근·휴무한 날(흐리게). 최근 날짜부터, 처음엔 10일만
    var rowsAll = [];
    for (d = mi.to; !mi.empty && d >= mi.from; d = OS.addDays(d, -1)) {
      var k = kind(d);
      if (k === 'work' || k === 'miss' || k === 'off') rowsAll.push({ d: d, k: k, r: map[d] });
    }
    var LIMIT = 10, open = !!dOpen[w.id + ym], rows = open ? rowsAll : rowsAll.slice(0, LIMIT);
    var totalMin = list.reduce(function (s, r) { return s + (r.last - r.arr); }, 0);
    var dash = '<span class="m">—</span>';
    if (rowsAll.length) h += table([{ h: '날짜' }, { h: '출근 시각', cls: 'r' }, { h: '마지막 확인', cls: 'r' }, { h: '현장 안 시간', cls: 'r' }, { h: '전송 횟수', cls: 'r' }],
      rows.map(function (x) {
        var r = x.r, lab = OS.mdw(x.d), tag = x.k === 'miss' ? ' <span class="badge zinc">결근</span>' : x.k === 'off' ? ' <span class="badge zinc">휴무</span>' : (r.today ? ' <span class="badge lime">오늘</span>' : '');
        if (x.k !== 'work') return { attrs: ' class="dim"', cells: [lab + tag, dash, dash, dash, dash],
          narrow: '<div class="mrow"><div><div class="l1">' + lab + tag + '</div><div class="l2">' + (x.k === 'miss' ? '근로일인데 현장 기록이 없어요' : OS.dow(x.d) === 0 ? '일요일' : '공휴일') + '</div></div><div class="rt"><span class="l2">—</span></div></div>' };
        return { cells: [lab + tag, hm(r.arr), r.today ? hm(r.last) + ' (지금까지)' : hm(r.last), dur(r.last - r.arr), r.cnt + '회'],
          narrow: '<div class="mrow"><div><div class="l1">' + lab + tag + '</div><div class="l2">마지막 확인 ' + hm(r.last) + ' · 전송 ' + r.cnt + '회</div></div><div class="rt"><b>' + hm(r.arr) + ' 출근</b><span class="l2">' + dur(r.last - r.arr) + '</span></div></div>' };
      }), { cls: 'days',
        foot: '<tr class="sum"><td><span class="cell">합계 · 근로 ' + list.length + '일</span></td><td class="r m" colspan="2"><span class="cell">결근 ' + miss.length + '일 · 휴무 ' + off + '일</span></td><td class="r"><span class="cell">' + dur(totalMin) + '</span></td><td class="r m"><span class="cell">—</span></td></tr>',
        narrowFoot: '<li class="sum"><div class="mrow"><div><div class="l1">합계 · 근로 ' + list.length + '일</div><div class="l2">결근 ' + miss.length + '일 · 휴무 ' + off + '일</div></div><div class="rt"><b>' + dur(totalMin) + '</b><span class="l2">현장 안 시간</span></div></div></li>' });
    if (rowsAll.length > LIMIT) h += '<div class="more-row"><button type="button" class="btn outline" id="dm-more" aria-expanded="' + open + '">' + (open ? '최근 ' + LIMIT + '일만 보기' : '나머지 ' + (rowsAll.length - LIMIT) + '일 더 보기') + '</button><span class="muted">' + rows.length + ' / ' + rowsAll.length + '일 표시</span></div>';
    if (!list.length) h += '<div class="empty-state">' + (mi.planned ? '첫 출근 예정 ' + OS.mdw(mi.planned) + ' — 현장에 들어오면 자동으로 기록돼요' : '이 달에는 근로 기록이 없어요') + '</div>';
    return h;
  }
  var dOpen = {};
  function dur(min) { var hh = Math.floor(min / 60), mm = min % 60; return (hh ? hh + '시간 ' : '') + mm + '분'; }

  /* ---------- 가입 승인 ---------- */
  var apView = 'pending';
  function vApprovals() {
    var pend = OS.pending(), done = OS.processed();
    var h = '<div class="titlebar center"><h1>가입 승인</h1><div><label class="sr" for="ap-view">보기</label><select class="select" id="ap-view" style="width:auto"><option value="pending"' + (apView === 'pending' ? ' selected' : '') + '>대기 ' + pend.length + '건</option><option value="done"' + (apView === 'done' ? ' selected' : '') + '>처리 완료 ' + done.length + '건</option></select></div></div>';
    if (apView === 'pending') {
      h += '<p class="text" style="margin-top:8px">근로자 앱에서 들어온 신청이에요. 승인하면 바로 근로자 목록에 추가되고 앱에 알림이 가요.</p>';
      if (!pend.length) h += '<div class="empty-state">처리할 신청이 없어요</div>';
      else h += table([{ h: '신청 시각' }, { h: '이름' }, { h: '휴대폰' }, { h: '업체' }, { h: '직종' }, { h: '<span class="sr">처리</span>', cls: 'r acts', raw: true }],
        pend.map(function (a) {
          var nm = ' data-application-name="' + E(a.name) + '"';
          return { href: '#/approvals/' + a.id, label: a.name + ' 신청 상세', attrs: nm,
            cells: ['<span class="m">' + stamp(a.at) + '</span>', E(a.name) + (a.mine ? '' : ''), OS.mask(a.phone), shapeOf(a.company) + E(comp(a.company).name), '<span class="m">' + E(OS.trade(a.company, a.trade)) + '</span>',
              '<div class="btns"><button type="button" class="btn outline" data-action="reject" data-app="' + a.id + '">반려</button><button type="button" class="btn solid" data-action="approve" data-app="' + a.id + '">승인</button></div>'],
            narrow: '<a class="mrow" href="#/approvals/' + a.id + '"><div><div class="l1">' + E(a.name) + '</div><div class="l2">' + shapeOf(a.company, 12) + E(comp(a.company).name) + ' · ' + E(OS.trade(a.company, a.trade)) + '</div></div><div class="rt"><span class="badge amber">승인 대기</span><span class="l2">' + stamp(a.at) + '</span></div></a><div class="macts"><button type="button" class="btn outline" data-action="reject" data-app="' + a.id + '">반려</button><button type="button" class="btn solid" data-action="approve" data-app="' + a.id + '">승인</button></div>' };
        }));
    } else {
      var pg = pager('apd', done.length, 20);
      h += table([{ h: '처리 시각' }, { h: '이름' }, { h: '업체' }, { h: '직종' }, { h: '결과' }, { h: '처리자' }],
        done.slice(pg.from, pg.to).map(function (a) {
          var res = a.status === 'approved' ? '<span class="badge lime">승인</span>' : '<span class="badge pink">반려</span> <span class="m ell" style="max-width:140px">' + E(a.reason) + '</span>';
          return { href: '#/approvals/' + a.id, label: a.name + ' 신청 상세', cells: ['<span class="m">' + stamp(a.doneAt) + '</span>', E(a.name), shapeOf(a.company) + E(comp(a.company).name), '<span class="m">' + E(OS.trade(a.company, a.trade)) + '</span>', res, '<span class="m">' + E(a.by || '') + '</span>'],
            narrow: '<a class="mrow" href="#/approvals/' + a.id + '"><div><div class="l1">' + E(a.name) + '</div><div class="l2">' + shapeOf(a.company, 12) + E(comp(a.company).name) + ' · ' + E(OS.trade(a.company, a.trade)) + '</div></div><div class="rt">' + (a.status === 'approved' ? '<span class="badge lime">승인</span>' : '<span class="badge pink">반려</span>') + '<span class="l2">' + stamp(a.doneAt) + '</span></div></a>' };
        })) + pg.html;
    }
    shell('approvals', h);
    document.getElementById('ap-view').onchange = function () { apView = this.value; vApprovals(); };
    bindDecisions(vApprovals); bindRows(); bindPager(vApprovals);
  }
  function bindDecisions(rerender) {
    $root.querySelectorAll('[data-action=approve]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation(); e.preventDefault();
        var a = OS.approve(b.getAttribute('data-app'), db().admin.name); if (!a) return;
        rerender();
        toast(a.name + '님을 승인했어요', { label: '되돌리기', run: function () { OS.undoApprove(a.id); rerender(); toast(a.name + '님 승인을 되돌렸어요'); } });
      });
    });
    $root.querySelectorAll('[data-action=reject]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); rejectDialog(b.getAttribute('data-app'), rerender); });
    });
  }
  function rejectDialog(id, rerender) {
    var a = db().applications.find(function (x) { return x.id === id; }); if (!a) return;
    var back = document.activeElement;
    var bg = document.createElement('div'); bg.className = 'dlg-bg';
    bg.innerHTML = '<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t">' + E(a.name) + '님 신청을 반려할까요?</h2><p class="text">반려 사유는 근로자 앱에 그대로 보여요.</p><div class="opts" role="radiogroup" aria-label="반려 사유">' +
      ['소속 업체 확인 불가', '중복 신청', '직접 입력'].map(function (r, i) { return '<label class="opt"><input type="radio" name="rr" value="' + r + '"' + (i === 0 ? ' checked' : '') + '>' + r + '</label>'; }).join('') +
      '</div><textarea class="input" id="rr-text" placeholder="사유를 적어 주세요" style="display:none;margin-top:8px"></textarea><div class="err" id="rr-err"></div><div class="foot"><button type="button" class="btn plain" id="rr-cancel">취소</button><button type="button" class="btn solid" id="rr-ok">반려</button></div></div>';
    document.body.appendChild(bg);
    var ta = bg.querySelector('#rr-text');
    bg.querySelectorAll('input[name=rr]').forEach(function (r) { r.addEventListener('change', function () { ta.style.display = r.value === '직접 입력' && r.checked ? 'block' : 'none'; if (ta.style.display === 'block') ta.focus(); bg.querySelector('#rr-err').textContent = ''; }); });
    ta.addEventListener('input', function () { bg.querySelector('#rr-err').textContent = ''; });
    function close() { bg.remove(); if (back && back.focus) back.focus(); }
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
    bg.querySelector('#rr-cancel').onclick = close;
    bg.querySelector('#rr-ok').onclick = function () {
      var v = bg.querySelector('input[name=rr]:checked').value; if (v === '직접 입력') { v = ta.value.trim(); if (!v) { bg.querySelector('#rr-err').textContent = '사유를 적어 주세요'; ta.focus(); return; } }
      OS.reject(id, v, db().admin.name); bg.remove(); rerender(); toast(a.name + '님 신청을 반려했어요 · 사유: ' + v);
    };
    bg.querySelector('input[name=rr]').focus();
  }
  function vApproval(id) {
    var a = db().applications.find(function (x) { return x.id === id; }); if (!a) return notFound('신청');
    var c = comp(a.company), tname = OS.trade(a.company, a.trade), pendingNow = a.status === 'pending';
    var bd = pendingNow ? '<span class="badge amber">승인 대기</span>' : a.status === 'approved' ? '<span class="badge lime">승인</span>' : '<span class="badge pink">반려</span>';
    // 현재 시각은 조작마다 흐르는 시계(OS.nowStamp)와 같은 값을 쓴다
    var nowS = OS.nowStamp();
    function absMin(st) { return Math.round(OS.parse(st.slice(0, 10)) / 60000) + (+st.slice(11, 13) * 60 + +st.slice(14, 16)); }
    var waitMin = pendingNow ? Math.max(0, absMin(nowS) - absMin(a.at)) : 0;
    // 같은 업체·같은 직종 근로자(신청자 본인 제외) — 모두 data.js 기록에서 계산
    var coW = db().workers.filter(function (w) { return w.company === a.company; });
    function info(w) { return { w: w, st: OS.status(w.id), arr: OS.arrival(w.id), lp: OS.lastPt(w.id) }; }
    var coInfo = coW.map(info), coAtt = coInfo.filter(function (o) { return o.st !== 'absent'; }).length, coIn = coInfo.filter(function (o) { return o.st === 'inside'; }).length;
    var peers = coInfo.filter(function (o) { return o.w.trade === a.trade && o.w.id !== a.workerId; });
    var peerAtt = peers.filter(function (o) { return o.st !== 'absent'; }).length;
    // 표 순서: 이 신청 전에 합류한 같은 직종 근로자를 최근 합류 순으로(신청마다 비교 대상이 달라짐)
    var before = peers.filter(function (o) { return o.w.approvedAt < a.at; }).sort(function (x, y) { return x.w.approvedAt < y.w.approvedAt ? 1 : -1; });
    var latest = before[0];   // 지표도 아래 표와 같은 기준(이 신청 전 합류자)
    function unit(u) { return '<span style="font-size:14px;font-weight:500;margin-left:2px">' + u + '</span>'; }
    function stat(t, v, cc) { return '<div class="stat"><hr class="divider"><div class="t">' + t + '</div><div class="v">' + v + '</div><div class="c muted">' + cc + '</div></div>'; }

    var tile = '<span class="ap-tile" style="background:' + c.color + '" aria-hidden="true"><b>' + E(a.name.slice(0, 1)) + '</b>' + SH(c.shape, 'rgb(255 255 255 / .28)', 72, 'mark') + '</span>';
    var h = '<a class="backlink" href="#/approvals">' + I('chevL', 16) + '가입 승인</a>' +
      '<div class="ap-head">' + tile + '<div class="ap-body"><div class="titlebar center" style="justify-content:flex-start;gap:12px"><h1>' + E(a.name) + '</h1>' + bd + '</div>' +
      '<div class="metarow" style="margin-top:4px"><div class="metas"><span>' + shapeOf(a.company) + E(c.name) + ' · ' + E(tname) + '</span><span>' + I('phone', 16) + OS.mask(a.phone) + '</span><span>' + I('clock', 16) + '신청 ' + stamp(a.at) + '</span></div>' +
      (pendingNow ? '<div class="titlebar actions" data-application-name="' + E(a.name) + '"><button type="button" class="btn outline" data-action="reject" data-app="' + a.id + '">반려</button><button type="button" class="btn solid" data-ref="primary-action" data-action="approve" data-app="' + a.id + '">승인</button></div>' : a.workerId && OS.worker(a.workerId) ? '<a class="btn outline" href="#/workers/' + a.workerId + '">' + I('user', 16) + '근로자 상세</a>' : '') + '</div></div></div>';
    h += '<div class="stats" style="margin-top:32px">' +
      (pendingNow ? stat('대기 시간', waitMin < 1 ? '방금' : dur(waitMin), nowS.slice(11, 16) + ' 기준 · ' + OS.mdw(a.at.slice(0, 10)) + ' ' + a.at.slice(11) + ' 신청')
        : stat(a.status === 'approved' ? '승인 처리' : '반려 처리', a.doneAt.slice(11), OS.mdw(a.doneAt.slice(0, 10)) + ' · ' + E(a.by || ''))) +
      stat(E(c.name) + ' 현재 인원', coW.length + unit('명'), '오늘 출근 ' + coAtt + '명 · 현장 안 ' + coIn + '명') +
      stat('같은 직종 · ' + E(tname), peers.length + unit('명'), '오늘 출근 ' + peerAtt + '명' + (peers.length ? ' · 미출근 ' + (peers.length - peerAtt) + '명' : '')) +
      stat('같은 직종 최근 합류', latest ? OS.md(latest.w.approvedAt.slice(0, 10)) : '—', latest ? E(latest.w.name) + ' · 승인 ' + latest.w.approvedAt.slice(11, 16) : '아직 없음') + '</div>';
    var shown = before.slice(0, 5);
    h += '<div style="margin-top:48px"><div class="titlebar"><h2>같은 업체·직종 근로자</h2><span class="muted" style="font-size:14px">' + E(c.name) + ' ' + E(tname) + ' ' + peers.length + '명 중 신청 전 최근 합류 ' + shown.length + '명</span></div>' +
      (shown.length ? table([{ h: '이름' }, { h: '합류(승인)' }, { h: '오늘 출근' }, { h: '마지막 전송', cls: 'r' }, { h: '상태' }],
        shown.map(function (o) {
          return { href: '#/workers/' + o.w.id, label: o.w.name + ' 상세',
            cells: [initial(o.w) + E(o.w.name), '<span class="m">' + stamp(o.w.approvedAt) + '</span>', o.arr !== null ? hm(o.arr) : '<span class="m">—</span>', o.lp ? hm(o.lp[0]) : '<span class="m">—</span>', badge(o.st)],
            narrow: '<a class="mrow" href="#/workers/' + o.w.id + '"><div><div class="l1">' + E(o.w.name) + '</div><div class="l2">' + shapeOf(o.w.company, 12) + E(tname) + ' · ' + OS.md(o.w.approvedAt.slice(0, 10)) + ' 합류</div></div><div class="rt">' + badge(o.st) + '<span class="l2">' + (o.arr !== null ? hm(o.arr) + ' 출근' : '오늘 기록 없음') + '</span></div></a>' };
        })) : '<p class="text muted" style="margin-top:16px">이 신청 전에 합류한 같은 직종 근로자가 없어요</p>') + '</div>';
    h += '<div style="margin-top:48px"><h2>신청 정보</h2><hr class="divider" style="margin-top:16px"><dl class="dl"><dt>이름</dt><dd>' + E(a.name) + '</dd><dt>휴대폰</dt><dd>' + OS.mask(a.phone) + ' <span class="badge lime">인증 완료</span></dd><dt>소속 업체</dt><dd>' + shapeOf(a.company) + E(c.name) + ' <span class="muted">· 현재 ' + OS.headcount(a.company) + '명</span></dd><dt>직종</dt><dd>' + E(tname) + '</dd><dt>개인정보·위치정보 동의</dt><dd>동의함 (필수)</dd><dt>신청 경로</dt><dd>근로자 앱</dd>' +
      (a.status === 'rejected' ? '<dt>반려 사유</dt><dd>' + E(a.reason) + '</dd>' : '') + '</dl></div>';
    shell('approval-' + a.id, h);
    bindDecisions(function () { vApproval(id); }); bindRows();
  }

  /* ---------- 현장 지도(다안 A·B·C) ---------- */
  var mp = { status: 'all', company: '', q: '', sel: null, view: 'sat', z: 1, tx: 0, ty: 0, page: 1 };
  function mapItems() {
    return db().workers.map(function (w) { return { w: w, st: OS.status(w.id), lp: OS.lastPt(w.id), arr: OS.arrival(w.id) }; }).filter(function (o) { return o.st !== 'absent'; });
  }
  function vMap(arg) {
    if (arg && OS.worker(arg) && OS.status(arg) !== 'absent') { mp.sel = arg; mp.status = 'all'; mp.company = ''; mp.q = ''; mp.focus = arg; }
    var all = mapItems();
    var base = all.filter(function (o) { return (!mp.company || o.w.company === mp.company) && (!mp.q || o.w.name.indexOf(mp.q) >= 0); });
    var cnt = { all: base.length, inside: 0, stale: 0, outside: 0 }; base.forEach(function (o) { cnt[o.st]++; });
    var shown = base.filter(function (o) { return mp.status === 'all' || o.st === mp.status; });
    shown.sort(function (a, b) { var r = { stale: 0, outside: 1, inside: 2 }; return r[a.st] - r[b.st] || a.w.name.localeCompare(b.w.name, 'ko'); });
    if (mp.sel && !shown.some(function (o) { return o.w.id === mp.sel; })) mp.sel = null;
    var perCo = {}; all.forEach(function (o) { perCo[o.w.company] = (perCo[o.w.company] || 0) + 1; });

    var statusSeg = '<div class="seg status" role="group" aria-label="상태로 거르기">' + [['all', '전체', null], ['inside', '현장 안', 'done'], ['stale', '전송 없음', 'warn'], ['outside', '현장 밖', 'empty']].map(function (s) {
      return '<button type="button" data-st="' + s[0] + '" aria-pressed="' + (mp.status === s[0]) + '">' + (s[2] ? ST(s[2], 12) : '') + s[1] + ' <span class="n"' + (s[0] === 'all' ? ' data-metric="today-attendance"' : '') + '>' + cnt[s[0]] + '</span></button>';
    }).join('') + '</div>';
    var coSeg = '<div class="seg co only-wide-l" role="group" aria-label="업체로 거르기"><button type="button" data-co="" aria-pressed="' + (!mp.company) + '">모든 업체 <span class="n">' + all.length + '</span></button>' + db().companies.map(function (c) { return '<button type="button" data-co="' + c.key + '" aria-pressed="' + (mp.company === c.key) + '">' + SH(c.shape, c.color, 12) + E(c.name) + ' <span class="n">' + (perCo[c.key] || 0) + '</span></button>'; }).join('') + '</div>';
    var coSel = '<div class="only-narrow-l co-sel"><label class="sr" for="mp-co">업체</label><select class="select" id="mp-co"><option value="">모든 업체 (' + all.length + ')</option>' + db().companies.map(function (c) { return '<option value="' + c.key + '"' + (mp.company === c.key ? ' selected' : '') + '>' + E(c.name) + ' (' + (perCo[c.key] || 0) + ')</option>'; }).join('') + '</select></div>';
    var search = '<div class="ingroup">' + I('search', 16) + '<label class="sr" for="mp-q">근로자 검색</label><input class="input" id="mp-q" type="search" placeholder="이름으로 찾기…" value="' + E(mp.q) + '"></div>';
    var legend = '<div class="legend map-legend">' + db().companies.map(function (c) { return '<span class="only-narrow-l">' + SH(c.shape, c.color, 12) + E(c.name) + '</span>'; }).join('') + '<span><span class="lg-ring stale" aria-hidden="true"></span>전송 없음(' + db().settings.staleMin + '분 넘게 전송 없음)</span><span><span class="lg-ring sel" aria-hidden="true"></span>선택한 근로자</span><span><span class="lg-line" aria-hidden="true"></span>현장 경계</span></div>';
    var empty = '<div class="empty-state">검색 결과가 없어요<br><button type="button" class="btn outline" data-clear>거르기 지우기</button></div>';
    var plist = shown.length ? '<ul class="plist" id="plist">' + shown.map(function (o) {
      return '<li><button type="button" data-pick="' + o.w.id + '" aria-pressed="' + (mp.sel === o.w.id) + '">' + SH(comp(o.w.company).shape, comp(o.w.company).color, 14) + '<span class="nm"><b>' + E(o.w.name) + '</b><small>' + E(comp(o.w.company).name) + ' · ' + E(trade(o.w)) + '</small></span><span class="tm">' + badge(o.st) + '<br>마지막 ' + hm(o.lp[0]) + '</span></button></li>';
    }).join('') + '</ul>' : empty;
    var mapHtml = mapBox(shown);
    var titleL = '<div class="left"><h1>현장 지도</h1><span class="muted" style="font-size:14px">' + hm(OS.NOW_MIN) + ' 기준 · ' + db().settings.interval + '분마다 갱신</span></div>';
    var h = '<div class="titlebar center">' + titleL + '</div><div class="mfilters">' + statusSeg + coSeg + coSel + '</div>' +
      '<div class="mapA"><div class="mapcol">' + mapHtml + legend + '</div><aside class="side" aria-label="근로자 목록"><div class="side-head">' + search + '<span class="muted" style="font-size:12px">' + shown.length + '명 · 전송 없음·현장 밖 먼저</span></div>' + plist + (shown.length ? '<div class="side-foot" id="pl-more" aria-live="polite"></div>' : '') + '</aside></div>';
    shell('map', h);
    bindMap(shown, arg);
  }
  function mapBox(shown) {
    var site = db().site;
    var poly = site.boundary.map(function (p) { return (p[0] * 100).toFixed(2) + ',' + (p[1] * 62.5).toFixed(2); }).join(' ');
    var sel = mp.sel && shown.find(function (o) { return o.w.id === mp.sel; });
    var markers = shown.map(function (o) {
      var c = comp(o.w.company);
      return '<button type="button" class="map-marker ' + o.st + (mp.sel === o.w.id ? ' sel' : '') + '" data-shape="' + c.shape + '" data-pick="' + o.w.id + '" style="left:' + (o.lp[1] * 100) + '%;top:' + (o.lp[2] * 100) + '%" aria-label="' + E(o.w.name) + ' · ' + E(c.name) + ' · ' + ST_BADGE[o.st][1] + '">' + SH(c.shape, c.color, 16) + (o.st === 'stale' ? '<span class="tag">전송 없음</span>' : '') + '</button>';
    }).join('');
    var planLabels = mp.view === 'plan' ? [['물류동 골조', 50, 40], ['자재 적치장', 30, 72], ['현장 사무실', 22, 30], ['현장 사무실', 78, 30], ['굴착 구역', 76, 56], ['진입로', 50, 92]].map(function (l) { return '<span class="plan-lbl" style="position:absolute;left:' + l[1] + '%;top:' + l[2] + '%;transform:translate(-50%,-50%) scale(var(--inv,1));font-size:12px;color:#52525B;font-weight:600;pointer-events:none;white-space:nowrap">' + l[0] + '</span>'; }).join('') : '';
    var plan = '<svg class="ov" viewBox="0 0 100 62.5" preserveAspectRatio="none" aria-hidden="true">' + (mp.view === 'plan' ? '<rect x="31" y="11" width="37" height="27" fill="#fff" stroke="rgb(9 9 11 / .18)" stroke-width="1" vector-effect="non-scaling-stroke"/><rect x="18" y="37" width="12" height="16" fill="none" stroke="rgb(9 9 11 / .12)" vector-effect="non-scaling-stroke"/><rect x="72" y="31" width="8" height="10" fill="none" stroke="rgb(9 9 11 / .12)" vector-effect="non-scaling-stroke"/><rect x="12" y="8" width="8" height="28" fill="none" stroke="rgb(9 9 11 / .12)" vector-effect="non-scaling-stroke"/><path d="M0 57.5 H100" stroke="rgb(9 9 11 / .15)" stroke-width="6" vector-effect="non-scaling-stroke"/>' : '') +
      '<polygon points="' + poly + '" fill="' + (mp.view === 'plan' ? 'rgb(11 112 121 / .04)' : 'rgb(255 255 255 / .06)') + '" stroke="' + (mp.view === 'plan' ? '#0B7079' : '#fff') + '" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/></svg>';
    var card = sel ? '<div class="wcard" role="region" aria-label="선택한 근로자"><div class="hd">' + initial(sel.w) + '<div><b>' + E(sel.w.name) + '</b><small>' + E(comp(sel.w.company).name) + ' · ' + E(trade(sel.w)) + '</small></div><button type="button" class="iconbtn close" data-unpick aria-label="선택 해제">' + I('x', 18) + '</button></div>' +
      '<dl><dt>상태</dt><dd>' + badge(sel.st) + '</dd><dt>출근 시각</dt><dd>' + hm(sel.arr) + '</dd><dt>마지막 전송</dt><dd>' + hm(sel.lp[0]) + ' · ' + (OS.NOW_MIN - sel.lp[0]) + '분 전</dd><dt>오늘 전송</dt><dd>' + OS.todayPts(sel.w.id).length + '회</dd></dl><a class="btn outline" href="#/workers/' + sel.w.id + '">상세 보기</a></div>' : '';
    return '<div class="map" id="map" role="application" aria-label="현장 위성지도 — 점을 누르면 근로자 정보가 보여요">' +
      '<div class="map-stage" id="stage">' + (mp.view === 'sat' ? '<img src="assets/img/site-aerial.webp" alt="" id="sat-img">' : '<div class="plan"></div>') + plan + planLabels + markers + '</div>' +
      '<div class="ctl tl"><button type="button" class="cbtn round" data-mapact="fit" aria-label="현장 맞춤">' + I('locate', 20) + '</button></div>' +
      '<div class="ctl tr"><div class="seg" role="group" aria-label="지도 보기"><button type="button" data-view="sat" aria-pressed="' + (mp.view === 'sat') + '">위성</button><button type="button" data-view="plan" aria-pressed="' + (mp.view === 'plan') + '">도면</button></div></div>' +
      '<div class="ctl br"><button type="button" class="cbtn" data-mapact="in" aria-label="확대"' + (mp.z >= 3 ? ' disabled' : '') + '>' + I('plus', 20) + '</button><button type="button" class="cbtn" data-mapact="out" aria-label="축소"' + (mp.z <= 1 ? ' disabled' : '') + '>' + I('minus', 20) + '</button></div>' +
      (sel ? '' : '<span class="stamp">' + shown.length + '명 표시 · ' + (mp.view === 'sat' ? '위성사진' : '도면') + '</span>') + card + '</div>';
  }
  function bindMap(shown, arg) {
    var map = document.getElementById('map'), stage = document.getElementById('stage');
    function cover() { var cw = map.clientWidth, ch = map.clientHeight, sh = cw * 0.625; return { cw: cw, ch: ch, sh: sh, c: Math.max(1, ch / sh) }; }
    function clamp(g, s) { var w = g.cw * s, hh = g.sh * s; mp.tx = Math.min(0, Math.max(g.cw - w, mp.tx)); mp.ty = Math.min(0, Math.max(g.ch - hh, mp.ty)); }
    function apply() { var g = cover(), s = g.c * mp.z; clamp(g, s); stage.style.transform = 'translate(' + mp.tx + 'px,' + mp.ty + 'px) scale(' + s + ')'; stage.style.setProperty('--inv', 1 / s); stage.querySelectorAll('.map-marker,.plan-lbl').forEach(function (m) { m.style.transform = m.classList.contains('plan-lbl') ? 'translate(-50%,-50%) scale(' + 1 / s + ')' : 'scale(' + 1 / s + ')'; }); placeTags(); }
    // '전송 없음' 꼬리표: 서로 겹치면 반대쪽으로, 그래도 겹치면 감춘다(점선 고리는 남음)
    function placeTags() {
      var boxes = [], mr = map.getBoundingClientRect();
      stage.querySelectorAll('.map-marker.stale').forEach(function (m) {
        var t = m.querySelector('.tag'); if (!t) return;
        t.style.visibility = 'hidden'; t.classList.remove('left');
        var r = m.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, tw = t.offsetWidth, th = 18;
        var opts = [{ l: cx + 11, cls: '' }, { l: cx - 11 - tw, cls: 'left' }], done = false;
        opts.forEach(function (o) {
          if (done) return;
          var b = { l: o.l - 2, r: o.l + tw + 2, t: cy - th / 2 - 2, b: cy + th / 2 + 2 };
          if (b.l < mr.left + 4 || b.r > mr.right - 4) return;
          var hit = boxes.some(function (x) { return !(b.r < x.l || b.l > x.r || b.b < x.t || b.t > x.b); });
          stage.querySelectorAll('.map-marker.stale').forEach(function (o2) { if (o2 === m) return; var q = o2.getBoundingClientRect(), qx = q.left + q.width / 2, qy = q.top + q.height / 2; if (qx > b.l - 13 && qx < b.r + 13 && qy > b.t - 13 && qy < b.b + 13) hit = true; });
          if (!hit) { boxes.push(b); if (o.cls) t.classList.add('left'); t.style.visibility = ''; done = true; }
        });
      });
    }
    function fit() { var g = cover(); mp.z = 1; mp.tx = (g.cw - g.cw * g.c) / 2; mp.ty = (g.ch - g.sh * g.c) / 2; apply(); }
    function zoomAt(nz, px, py) { var g = cover(), s0 = g.c * mp.z, s1 = g.c * nz; mp.tx = px - (px - mp.tx) * s1 / s0; mp.ty = py - (py - mp.ty) * s1 / s0; mp.z = nz; apply(); }
    function centerOn(id, z) {
      var o = shown.find(function (x) { return x.w.id === id; }); if (!o) return;
      var g = cover(); mp.z = z || mp.z; var s = g.c * mp.z; mp.tx = g.cw / 2 - o.lp[1] * g.cw * s; mp.ty = g.ch / 2 - o.lp[2] * g.sh * s; apply();
    }
    if (mp.needFit !== false || !mp.inited) { mp.inited = true; mp.needFit = false; fit(); } else apply();
    if (mp.focus) { centerOn(mp.focus, 2); mp.focus = null; }
    var img = document.getElementById('sat-img');
    if (img) img.addEventListener('error', function () { mp.view = 'plan'; vMap(); toast('위성사진을 불러오지 못해 도면으로 바꿨어요'); });
    function pick(id) { mp.sel = id; var keep = { tx: mp.tx, ty: mp.ty, z: mp.z }; vMapKeep(keep); var li = document.querySelector('#plist [data-pick="' + id + '"]'); if (li && li.scrollIntoView) li.scrollIntoView({ block: 'nearest' }); }
    // 끌어서 이동 / 점 누르기
    var drag = null;
    map.addEventListener('pointerdown', function (e) { if (e.target.closest('.ctl,.wcard')) return; drag = { x: e.clientX, y: e.clientY, tx: mp.tx, ty: mp.ty, moved: false }; });
    map.addEventListener('pointermove', function (e) { if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; if (drag.moved) { mp.tx = drag.tx + dx; mp.ty = drag.ty + dy; apply(); } });
    window.addEventListener('pointerup', function () { setTimeout(function () { drag = null; }, 0); }, { once: true });
    $root.querySelectorAll('[data-pick]').forEach(function (b) { b.addEventListener('click', function (e) { if (drag && drag.moved) return; e.stopPropagation(); pick(b.getAttribute('data-pick')); }); });
    var un = $root.querySelector('[data-unpick]'); if (un) un.onclick = function () { mp.sel = null; vMapKeep({ tx: mp.tx, ty: mp.ty, z: mp.z }); };
    $root.querySelectorAll('[data-mapact]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.getAttribute('data-mapact'), g = cover();
        if (a === 'fit') fit();
        if (a === 'in' && mp.z < 3) zoomAt(Math.min(3, mp.z + 0.5), g.cw / 2, g.ch / 2);
        if (a === 'out' && mp.z > 1) zoomAt(Math.max(1, mp.z - 0.5), g.cw / 2, g.ch / 2);
        var bi = $root.querySelector('[data-mapact=in]'), bo = $root.querySelector('[data-mapact=out]'); bi.disabled = mp.z >= 3; bo.disabled = mp.z <= 1;
      });
    });
    $root.querySelectorAll('[data-view]').forEach(function (b) { b.addEventListener('click', function () { mp.view = b.getAttribute('data-view'); vMapKeep({ tx: mp.tx, ty: mp.ty, z: mp.z }); }); });
    $root.querySelectorAll('[data-st]').forEach(function (b) { b.addEventListener('click', function () { mp.status = b.getAttribute('data-st'); vMapKeep({ tx: mp.tx, ty: mp.ty, z: mp.z }); }); });
    $root.querySelectorAll('[data-co]').forEach(function (b) { b.addEventListener('click', function () { mp.company = b.getAttribute('data-co'); vMapKeep({ tx: mp.tx, ty: mp.ty, z: mp.z }); }); });
    var co = document.getElementById('mp-co'); if (co) co.onchange = function () { mp.company = this.value; vMapKeep({ tx: mp.tx, ty: mp.ty, z: mp.z }); };
    var q = document.getElementById('mp-q'); q.oninput = debounce(function () { mp.q = q.value.trim(); vMapKeep({ tx: mp.tx, ty: mp.ty, z: mp.z }); var n = document.getElementById('mp-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250);
    $root.querySelectorAll('[data-clear]').forEach(function (b) { b.onclick = function () { mp.status = 'all'; mp.company = ''; mp.q = ''; vMapKeep({ tx: mp.tx, ty: mp.ty, z: mp.z }); }; });
    // 목록 ↔ 지도 연동: 목록 위에 올리면 지도 점 강조, 목록 끝에 남은 인원
    $root.querySelectorAll('#plist [data-pick]').forEach(function (b) {
      var m = stage.querySelector('.map-marker[data-pick="' + b.getAttribute('data-pick') + '"]'); if (!m) return;
      b.addEventListener('mouseenter', function () { m.classList.add('hl'); }); b.addEventListener('mouseleave', function () { m.classList.remove('hl'); });
      b.addEventListener('focus', function () { m.classList.add('hl'); }); b.addEventListener('blur', function () { m.classList.remove('hl'); });
    });
    $root.querySelectorAll('.map-marker[data-pick]').forEach(function (m) {
      var li = $root.querySelector('#plist [data-pick="' + m.getAttribute('data-pick') + '"]'); if (!li) return;
      m.addEventListener('mouseenter', function () { li.classList.add('hl'); }); m.addEventListener('mouseleave', function () { li.classList.remove('hl'); });
    });
    var pl = document.getElementById('plist'), more = document.getElementById('pl-more');
    function remain() {
      if (!pl || !more) return; var bottom = pl.getBoundingClientRect().bottom, n = 0;
      pl.querySelectorAll('li').forEach(function (li) { if (li.getBoundingClientRect().top >= bottom - 8) n++; });
      more.textContent = n ? '아래에 ' + n + '명 더 있어요' : shown.length + '명 모두 봤어요';
    }
    if (pl) { pl.addEventListener('scroll', remain, { passive: true }); remain(); }
    if (!mapResize) { mapResize = true; addEventListener('resize', function () { if (document.getElementById('map')) { mp.needFit = true; vMap(); } }); }
  }
  var mapResize = false;
  function vMapKeep(k) { mp.needFit = false; var y = window.scrollY; vMap(); window.scrollTo(0, y); }

  /* ---------- 설정 ---------- */
  function vSettings() {
    var s = db().settings;
    var h = '<form id="set-form" novalidate><h1>설정</h1><hr class="divider" style="margin:24px 0 40px">' +
      sec('현장 이름', '근로자 앱 오늘 화면과 관리자 화면 위에 보여요.', '<label class="sr" for="s-name">현장 이름</label><input class="input" id="s-name" value="' + E(s.siteName) + '"><div class="ferr" id="e-sname"></div>') +
      sec('현장 주소', '근로자 앱 \'현장 안내\'에 보여요.', '<label class="sr" for="s-addr">현장 주소</label><input class="input" id="s-addr" value="' + E(s.siteAddr) + '">') +
      sec('근무 시간', '이 시간 동안 ' + s.interval + '분마다 위치를 기록해요. 현장 밖이면 \'현장 밖\'으로 표시하고, 근무 시간 밖에는 기록하지 않아요.', '<label class="sr" for="s-hours">근무 시간</label><input class="input" id="s-hours" value="' + E(s.hours) + '">') +
      sec('위치 전송 간격', '근로자 휴대폰이 앱을 닫아도 이 간격으로 위치를 보내요.', '<label class="sr" for="s-int">위치 전송 간격</label><select class="select" id="s-int"><option value="5" selected>5분마다</option></select>') +
      sec('전송 없음 기준', '마지막 전송이 이 시간보다 오래되면 지도와 현황에 \'전송 없음\'으로 표시해요.', '<label class="sr" for="s-stale">전송 없음 기준</label><select class="select" id="s-stale">' + [10, 15, 20, 30].map(function (m) { return '<option value="' + m + '"' + (s.staleMin === m ? ' selected' : '') + '>' + m + '분 넘게 전송 없음</option>'; }).join('') + '</select><p class="text" style="margin-top:8px;font-size:13px">지금 기준으로 전송 없음 <b style="color:var(--b-ink)" id="stale-preview">' + OS.todayStats().stale + '명</b></p>') +
      sec('협력업체', '가입 신청 화면의 업체·직종 선택지예요. 지도에서는 업체마다 모양과 색이 달라요.', '<ul class="cmp-list">' + db().companies.map(function (c) { return '<li>' + SH(c.shape, c.color, 16) + '<span class="n">' + E(c.name) + '<small>' + c.trades.map(function (t) { return E(t.name); }).join(' · ') + '</small></span><span class="muted">' + OS.headcount(c.key) + '명</span></li>'; }).join('') + '</ul>', true) +
      '<div style="display:flex;justify-content:flex-end;gap:16px;margin-top:40px"><button type="reset" class="btn plain">되돌리기</button><button type="submit" class="btn solid" data-ref="primary-action">저장</button></div></form>';
    function sec(t, d, ctl, last) { return '<section class="set"><div class="d"><h2>' + t + '</h2><p class="text">' + d + '</p></div><div>' + ctl + '</div></section>' + (last ? '' : '<hr class="divider soft" style="margin:40px 0">'); }
    shell('settings', h, true);
    var f = document.getElementById('set-form'), st = document.getElementById('s-stale');
    st.onchange = function () { var old = s.staleMin; s.staleMin = +st.value; document.getElementById('stale-preview').textContent = OS.todayStats().stale + '명'; s.staleMin = old; };
    document.getElementById('s-name').oninput = function () { document.getElementById('e-sname').textContent = ''; };
    f.addEventListener('reset', function (e) { e.preventDefault(); vSettings(); toast('저장하지 않은 변경을 되돌렸어요'); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var nm = document.getElementById('s-name').value.trim(); if (nm.length < 2) { document.getElementById('e-sname').textContent = '현장 이름을 2자 이상 입력해 주세요'; return; }
      s.siteName = nm; s.siteAddr = document.getElementById('s-addr').value.trim(); s.hours = document.getElementById('s-hours').value.trim() || s.hours; s.staleMin = +st.value;
      OS.save(); vSettings(); toast('설정을 저장했어요 · 전송 없음 ' + OS.todayStats().stale + '명');
    });
  }

  /* ---------- 내 계정(사용자 메뉴) ---------- */
  function vAccount() {
    var ad = db().admin;
    var h = '<form id="acc-form" novalidate><h1>내 계정</h1><p class="text" style="margin-top:8px">' + E(ad.name) + ' · ' + E(ad.team) + '</p><hr class="divider" style="margin:24px 0 40px">' +
      asec('프로필', '관리자 화면 아래 사용자 칸과 근로자 앱 승인 알림에 보이는 이름이에요.', '<div style="display:flex;align-items:center;gap:16px;margin-bottom:16px"><img src="assets/img/admin-avatar.webp" alt="" style="width:56px;height:56px;border-radius:50%;object-fit:cover"><div><b>' + E(ad.name) + '</b><div class="muted" style="font-size:14px">' + E(ad.team) + '</div></div></div><label class="sr" for="acc-name">이름</label><input class="input" id="acc-name" value="' + E(ad.name) + '"><div class="ferr" id="e-accname"></div>') +
      asec('로그인 이메일', '로그인할 때 쓰는 주소예요. 바꾸려면 본사 관리자에게 요청해 주세요.', '<label class="sr" for="acc-email">로그인 이메일</label><input class="input" id="acc-email" value="' + E(ad.email) + '" readonly aria-readonly="true">') +
      asec('비밀번호 바꾸기', '8자 이상, 영문과 숫자를 섞어 주세요.', '<label class="label" for="acc-cur">지금 비밀번호</label><input class="input" id="acc-cur" type="password" autocomplete="current-password"><div class="ferr" id="e-acccur"></div>' +
        '<label class="label" for="acc-new" style="margin-top:16px">새 비밀번호</label><input class="input" id="acc-new" type="password" autocomplete="new-password"><div class="ferr" id="e-accnew"></div>' +
        '<label class="label" for="acc-new2" style="margin-top:16px">새 비밀번호 확인</label><input class="input" id="acc-new2" type="password" autocomplete="new-password"><div class="ferr" id="e-accnew2"></div>', true) +
      '<div style="display:flex;justify-content:flex-end;gap:16px;margin-top:40px"><button type="reset" class="btn plain">되돌리기</button><button type="submit" class="btn solid" data-ref="primary-action">저장</button></div></form>';
    function asec(t, d, ctl, last) { return '<section class="set"><div class="d"><h2>' + t + '</h2><p class="text">' + d + '</p></div><div>' + ctl + '</div></section>' + (last ? '' : '<hr class="divider soft" style="margin:40px 0">'); }
    shell('account', h, true);
    var f = document.getElementById('acc-form');
    function err(id, m) { document.getElementById(id).textContent = m || ''; }
    ['acc-name', 'acc-cur', 'acc-new', 'acc-new2'].forEach(function (id) { document.getElementById(id).addEventListener('input', function () { err('e-' + id.replace('-', '')); }); });
    f.addEventListener('reset', function (e) { e.preventDefault(); vAccount(); toast('저장하지 않은 변경을 되돌렸어요'); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var nm = document.getElementById('acc-name').value.trim(), cur = document.getElementById('acc-cur').value, nw = document.getElementById('acc-new').value, nw2 = document.getElementById('acc-new2').value, bad = false;
      if (nm.length < 2) { err('e-accname', '이름을 2자 이상 입력해 주세요'); bad = true; }
      var pw = cur || nw || nw2;
      if (pw) {
        if (!cur) { err('e-acccur', '지금 비밀번호를 입력해 주세요'); bad = true; }
        if (nw.length < 8 || !/[A-Za-z]/.test(nw) || !/\d/.test(nw)) { err('e-accnew', '8자 이상, 영문과 숫자를 섞어 주세요'); bad = true; }
        else if (nw !== nw2) { err('e-accnew2', '새 비밀번호가 서로 달라요'); bad = true; }
      }
      if (bad) return;
      ad.name = nm; OS.save(); vAccount(); toast(pw ? '비밀번호를 바꿨어요 · 다음 로그인부터 새 비밀번호를 써요' : '계정 정보를 저장했어요');
    });
  }

  /* ---------- 도움말 ---------- */
  function vHelp() {
    var s = db().settings;
    var qa = [
      ['위치는 얼마나 자주 들어오나요?', '근로자 휴대폰이 ' + s.interval + '분마다 위치를 보내요. 앱을 닫아도 \'항상 허용\' 권한이면 계속 보내요. 지도와 현황은 가장 최근 위치를 보여 줘요.'],
      ['\'전송 없음\'은 무슨 뜻인가요?', '마지막 전송이 ' + s.staleMin + '분보다 오래된 근로자예요. 휴대폰이 꺼졌거나 위치 권한이 바뀌었을 수 있어요. 기준 시간은 설정에서 바꿀 수 있어요.'],
      ['출근은 어떻게 기록되나요?', '그날 현장 경계 안에서 처음 받은 위치 시각이 출근 시각이에요. 근로자가 단추를 누를 필요가 없어요. 경계는 현장 지도의 흰 점선이에요.'],
      ['가입 신청은 어떻게 처리하나요?', '사이드바 \'가입 승인\'에서 신청자를 확인하고 승인 또는 반려를 눌러요. 승인하면 바로 근로자 목록에 추가되고, 반려하면 사유가 근로자 앱에 보여요. 승인 직후 2.5초 안에 되돌릴 수 있어요.'],
      ['출근 기록을 엑셀로 받을 수 있나요?', '\'출근 기록\'에서 날짜·업체를 고른 뒤 [엑셀 내려받기]를 누르면 보이는 표 그대로 CSV 파일로 저장돼요. 근로자 상세에서는 그 사람의 전체 출근 기록을 받을 수 있어요.'],
      ['위치 기록은 언제 남고 얼마나 보관하나요?', '근무 시간(' + s.hours + ') 동안만 ' + s.interval + '분마다 남고, 현장 밖에 있으면 \'현장 밖\'으로 표시돼요. 근무 시간 밖에는 기록하지 않아요. 위치 기록은 보관 기간(기본 90일)이 지나면 자동으로 지워지고, 출근 기록은 공사 기간 동안 남아요.']
    ];
    var h = '<h1>도움말</h1><p class="text" style="margin-top:8px">자주 묻는 질문</p><div class="faq" style="margin-top:32px">' + qa.map(function (x, i) { return '<details' + (i === 0 ? ' open' : '') + '><summary>' + E(x[0]) + I('chevD', 16) + '</summary><p>' + E(x[1]) + '</p></details>'; }).join('') + '</div>';
    shell('help', h, true);
  }

  /* ---------- 로그인(AuthLayout) ---------- */
  function vLogin() {
    var ad = db().admin;
    $root.innerHTML = '<main class="auth"><div class="apanel"><form id="lg" novalidate><div class="logo"><span class="logo-mark">' + I('pin', 16) + '</span>오늘현장 관리자</div><h1>관리자 로그인</h1>' +
      '<div><label class="label" for="lg-email">이메일</label><input class="input" id="lg-email" type="email" autocomplete="username" value="' + E(ad.email) + '"><div class="ferr" id="e-email"></div></div>' +
      '<div><label class="label" for="lg-pw">비밀번호</label><input class="input" id="lg-pw" type="password" autocomplete="current-password" value="sample-1230"><div class="ferr" id="e-pw"></div></div>' +
      '<div class="row"><label class="cbx"><input type="checkbox" checked>로그인 상태 유지</label></div>' +
      '<button type="submit" class="btn solid" style="width:100%">로그인</button><p class="alt">근로자이신가요? <a href="index.html" data-link="worker-app-login">근로자 앱 열기</a></p></form></div></main>';
    document.body.classList.add('auth-page'); document.body.classList.remove('drawer-open');
    var em = document.getElementById('lg-email'), pw = document.getElementById('lg-pw');
    em.oninput = function () { document.getElementById('e-email').textContent = ''; }; pw.oninput = function () { document.getElementById('e-pw').textContent = ''; };
    document.getElementById('lg').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value.trim())) { document.getElementById('e-email').textContent = '이메일 형식을 확인해 주세요'; em.focus(); return; }
      if (pw.value.length < 4) { document.getElementById('e-pw').textContent = '비밀번호를 입력해 주세요'; pw.focus(); return; }
      setSigned(true); go('home'); toast(ad.name + '님, 다시 오셨네요');
    });
  }
  function notFound(what) { shell('', '<h1>' + what + ' 정보가 없어요</h1><p class="text" style="margin-top:8px">초기화로 지워졌을 수 있어요.</p><p style="margin-top:24px"><a class="btn outline" href="#/home">오늘 현황으로</a></p>'); }

  /* ---------- 라우터 ---------- */
  function route() {
    var h = location.hash.replace(/^#\/?/, '') || 'home', p = h.split('/'), name = p[0], arg = p[1];
    if (!signedIn() && name !== 'login') return go('login', true);
    closeMenus();
    var V = { home: vHome, map: function () { vMap(arg); }, attendance: vAttendance, workers: function () { arg ? vWorker(arg) : vWorkers(); }, approvals: function () { arg ? vApproval(arg) : vApprovals(); }, settings: vSettings, account: vAccount, help: vHelp, login: vLogin }[name];
    if (!V) return go('home', true);
    if (name !== 'map') { mp.inited = false; }
    V(); window.scrollTo(0, 0);
    var t = document.querySelector('h1'); document.title = (t ? t.textContent + ' · ' : '') + '오늘현장 관리자';
  }
  addEventListener('hashchange', route);
  addEventListener('storage', function (e) { if (e.key && e.key.indexOf(OS.KEY) === 0 && e.key.indexOf('.session') < 0) { OS.load(); route(); } });
  function mountReset() {
    if (!window.DemoKit || !DemoKit.reset) return setTimeout(mountReset, 30);
    DemoKit.reset({ position: 'bottom-left', onReset: function () { OS.resetAll(); location.replace(location.pathname + location.search + '#/home'); location.reload(); } });
  }
  route(); mountReset();
})();
