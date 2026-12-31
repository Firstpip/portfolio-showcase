/* 오늘현장 근로자 앱 — 화면과 흐름. 숫자는 모두 data.js 계산 함수에서 온다. */
(function () {
  'use strict';
  var H = document.documentElement, $view = document.getElementById('view'), $screen = document.getElementById('screen'), $device = document.getElementById('device');
  var E = OS.esc, hm = OS.hm, I = window.Icon, ST = window.StateIcon;
  OS.load();
  function db() { return OS.db(); }

  /* ---------- 휴대폰 틀 크기 ---------- */
  function layout() {
    var W = innerWidth, Ht = innerHeight, framed = W >= 600;
    H.classList.toggle('framed', framed); H.classList.toggle('bare', !framed);
    if (framed) {
      var fh = Math.min(932, Ht - 32), s = 1;
      if (fh - 24 < 640) { fh = 664; s = (Ht - 32) / 664; }
      $device.style.setProperty('--fh', fh + 'px');
      $device.style.transform = s < 1 ? 'scale(' + s + ')' : '';
    } else { $device.style.transform = ''; }
    syncReset();
  }
  addEventListener('resize', layout);

  /* ---------- 세션 ---------- */
  var SK = OS.KEY + '.session.app', DK = OS.KEY + '.device.app';
  function getJ(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function setJ(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  function sess() { return getJ(SK) || { kind: 'worker', id: 'w-017' }; }
  function setSess(s) { setJ(SK, s); }
  function device() { return getJ(DK) || {}; }
  function setDevice(d) { setJ(DK, d); }
  function appRec(id) { return db().applications.find(function (a) { return a.id === id; }); }
  function me() { var s = sess(); return s.kind === 'worker' ? OS.worker(s.id) : null; }
  function prefs() {
    var w = me(); if (!w) return null;
    if (w.id === 'w-017') return db().app;
    db().appPrefs = db().appPrefs || {};
    if (!db().appPrefs[w.id]) {
      var a = appRec(w.appId) || {};
      var done = (a.doneAt || OS.nowStamp());
      db().appPrefs[w.id] = { permission: 'none', battery: false, notify: true, todo: { perm: false, notice: false, battery: false },
        alerts: [{ id: 'n1', kind: 'approval', title: '가입이 승인되었어요. 이제 위치 전송을 시작할 수 있어요', from: (a.by || '정다은') + ' · 대운건설', date: done.slice(0, 10), time: done.slice(11), unread: true }] };
      OS.save();
    }
    return db().appPrefs[w.id];
  }
  function go(r, replace) { var h = '#/' + r; if (replace) location.replace(h); else location.hash = h; }

  /* ---------- 토스트(2.5초) ---------- */
  var tt;
  function toast(msg, action) {
    var t = document.getElementById('toast');
    t.innerHTML = '<span style="flex:1">' + E(msg) + '</span>' + (action ? '<button type="button" class="txtbtn" style="color:#7FD9E0" id="toast-act">' + E(action.label) + '</button>' : '');
    t.classList.add('show');
    if (action) document.getElementById('toast-act').onclick = function () { t.classList.remove('show'); action.run(); };
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('show'); }, 2500);
  }

  /* ---------- 공통 조각 ---------- */
  function header(title, opts) {
    opts = opts || {};
    var right = opts.right || '';
    if (opts.back) return '<header class="hd back"><div class="hd-left"><a class="iconbtn" href="' + opts.back + '" aria-label="뒤로">' + I('chevL') + '</a><h1 data-ref="page-title">' + E(title) + '</h1></div>' + right + '</header>';
    return '<header class="hd"><h1 data-ref="page-title">' + E(title) + '</h1>' + right + '</header>';
  }
  function bell() {
    var p = prefs(); var n = p ? p.alerts.filter(function (a) { return a.unread; }).length : 0;
    return '<a class="iconbtn" href="#/alerts" aria-label="알림' + (n ? ' ' + n + '건 새 알림' : '') + '">' + I('bell') + (n ? '<span class="dot">' + n + '</span>' : '') + '</a>';
  }
  function permLabel(p) { return { always: '항상 허용', while: '앱 사용 중에만', none: '허용 안 함' }[p]; }
  function brand() { return '<div class="brand"><span class="brand-mark">' + I('pin', 20) + '</span>오늘현장</div>'; }
  function dur(min) { var h = Math.floor(min / 60), m = min % 60; return (h ? h + '시간 ' : '') + (m || !h ? m + '분' : '').trim(); }

  /* ---------- 오늘 ---------- */
  function vToday() {
    var w = me(), p = prefs(), pts = OS.todayPts(w.id), arr = OS.arrival(w.id), lp = OS.lastPt(w.id), st = OS.status(w.id);
    var c = OS.company(w.company);
    var html = header(OS.mdw(OS.NOW_DATE), { right: bell() });
    if (p.permission !== 'always') html += '<div class="band" role="alert">' + ST('warn', 20) + '<p>위치 전송이 멈췄어요 — 앱을 닫으면 전송되지 않아요</p><a class="btn-sm" href="#/permission">설정 열기</a></div>';
    var chip = { inside: '<span class="chip ok">' + ST('done', 14) + '현장 안</span>', outside: '<span class="chip off">' + ST('empty', 14) + '현장 밖</span>', stale: '<span class="chip err">' + ST('warn', 14) + '전송 없음</span>', absent: '<span class="chip off">' + ST('empty', 14) + '출근 전</span>' }[st];
    var next = lp ? lp[0] + 5 : OS.NOW_MIN + 5 - (OS.NOW_MIN % 5);
    html += '<div class="wrap"><section class="card today-status" data-ref="today-status" aria-label="오늘 상태">' +
      '<p class="card-label">오늘 · ' + E(db().settings.siteName) + '</p>' +
      '<div class="big"><strong>' + (arr !== null ? hm(arr) + ' 출근' : '아직 출근 전') + '</strong>' + chip + '</div>' +
      '<div class="kv"><span class="k">' + I('send', 20) + '위치 전송 · ' + db().settings.interval + '분마다</span><span class="v">' + (lp ? '마지막 ' + hm(lp[0]) + ' · 다음 ' + hm(next) : '다음 ' + hm(next)) + '</span></div>' +
      '<div class="kv"><span class="k">' + I('moon', 20) + '백그라운드 전송</span><span class="v' + (p.permission === 'always' ? '' : ' err') + '">' + (p.permission === 'always' ? '켜짐' : '꺼짐') + '</span></div>' +
      '</section></div>';
    html += '<div class="chips" role="list">' +
      '<a class="qchip" role="listitem" href="#/transmit">' + I('list', 22) + '전송 기록</a>' +
      '<a class="qchip" role="listitem" href="#/records">' + I('cal', 22) + '출근 기록</a>' +
      '<a class="qchip" role="listitem" href="#/permission">' + I('shield', 22) + '위치 권한</a>' +
      '<a class="qchip" role="listitem" href="#/guide">' + I('map', 22) + '현장 안내</a></div>';
    var unread = p.alerts.filter(function (a) { return a.unread; }).length;
    var inside = pts ? pts.filter(function (x) { return x[3]; }) : [];
    var gaps = gapsOf(pts);
    html += '<div class="wrap">' +
      '<a class="card" href="#/alerts"><div class="count-row"><span class="card-label">확인 안 한 알림</span><span><b>' + unread + '</b><small>건</small></span></div></a>' +
      '<a class="card" href="#/transmit"><div class="split"><span class="card-label">오늘 전송</span><div class="vlines">' +
      (pts ? '<div class="vline"><strong>현장 안 · ' + inside.length + '회</strong><span>' + hm(inside[0][0]) + ' ~ ' + hm(inside[inside.length - 1][0]) + '</span></div>' : '<div class="vline muted"><strong>오늘 전송 · 0회</strong><span>현장에 들어오면 자동으로 출근이 기록돼요</span></div>') +
      '<div class="vline muted"><strong>전송 안 된 구간 · ' + gaps.length + '회</strong><span>' + (gaps.length ? gaps.map(function (g) { return hm(g[0]) + '~' + hm(g[1]); }).join(', ') : '빠진 구간 없음') + '</span></div>' +
      '</div></div></a>' +
      '<section class="card"><p class="card-label">확인할 일</p>' +
      todo('perm', p.permission === 'always', '위치 권한을 항상 허용으로 바꿔 주세요', '#/permission') +
      todo('notice', p.todo.notice, '12월 안전 공지 읽기', '#/alerts') +
      todo('battery', p.battery, '배터리 절전 예외 설정', '#/me') +
      '</section></div>';
    // 이번 주 출근(월~토)
    var mon = OS.addDays(OS.NOW_DATE, -((OS.dow(OS.NOW_DATE) + 6) % 7));
    html += '<div class="sec"><h2>이번 주 출근</h2><a class="more" href="#/records">전체' + I('chevR', 16) + '</a></div><div class="wrap"><section class="card"><div class="week">';
    for (var i = 0; i < 6; i++) {
      var d = OS.addDays(mon, i), fut = d > OS.NOW_DATE, a = fut ? null : OS.arrival(w.id, d);
      html += '<div class="wd' + (fut ? ' future' : '') + (d === OS.NOW_DATE ? ' is-today' : '') + '"><span class="wd-d">' + OS.DOW[OS.dow(d)] + '</span><span class="wd-n">' + (+d.slice(8)) + '</span><span class="wd-c' + (a !== null ? ' on' : '') + '"></span><span class="wd-t' + (a !== null ? ' on' : '') + '">' + (a !== null ? hm(a) : fut ? '—' : '쉼') + '</span></div>';
    }
    html += '</div></section></div><div class="pad-bottom"></div>';
    return { html: html, after: function () {
      $view.querySelectorAll('[data-todo]').forEach(function (b) { b.addEventListener('click', function () { go(b.getAttribute('data-go').slice(2)); }); });
    } };
  }
  function todo(key, done, text, href) {
    return '<button type="button" class="todo' + (done ? ' done' : '') + '" data-todo="' + key + '" data-go="' + href + '">' + ST(done ? 'done' : 'empty', 20) + '<span>' + E(text) + '</span><span class="sr">' + (done ? '완료' : '할 일') + '</span></button>';
  }
  function gapsOf(pts) {
    var g = []; if (!pts) return g;
    for (var i = 1; i < pts.length; i++) if (pts[i][0] - pts[i - 1][0] > 5) g.push([pts[i - 1][0] + 5, pts[i][0] - 5]);
    var lp = pts[pts.length - 1]; if (OS.NOW_MIN - lp[0] > db().settings.staleMin) g.push([lp[0] + 5, OS.NOW_MIN]);
    return g;
  }

  /* ---------- 위치 전송(흰 바탕) ---------- */
  var txDate = OS.NOW_DATE, txShown = 20;
  function vTransmit() {
    var w = me();
    var sun = OS.addDays(OS.NOW_DATE, -OS.dow(OS.NOW_DATE));
    var html = header('2026년 12월', { right: '<a class="iconbtn" href="#/permission" aria-label="위치 권한">' + I('shield') + '</a>' });
    html += '<div class="strip" role="group" aria-label="날짜 선택">';
    for (var i = 0; i < 7; i++) {
      var d = OS.addDays(sun, i), fut = d > OS.NOW_DATE, has = !fut && OS.arrival(w.id, d) !== null;
      html += '<button type="button" class="' + (has ? 'has' : '') + '" data-date="' + d + '" aria-pressed="' + (d === txDate) + '"' + (fut ? ' aria-disabled="true"' : '') + ' aria-label="' + OS.mdw(d) + (has ? ' 기록 있음' : '') + '"><span class="d">' + OS.DOW[i] + '</span><span class="n">' + (+d.slice(8)) + '</span></button>';
    }
    html += '</div><div class="grab"></div><div class="divider"></div>';
    var rows = [], isToday = txDate === OS.NOW_DATE;
    if (isToday) {
      var pts = OS.todayPts(w.id) || [];
      rows = pts.slice().reverse().map(function (p) { return { t: p[0], inside: !!p[3], bg: !!p[4] }; });
    } else {
      var rec = db().days[w.id] && db().days[w.id][txDate];
      if (rec) for (var k = rec[2] - 1; k >= 0; k--) rows.push({ t: rec[0] + k * 5, inside: true, bg: false });
    }
    var insideN = rows.filter(function (r) { return r.inside; }).length;
    var span = insideN ? (rows.filter(function (r) { return r.inside; })[0].t - rows.filter(function (r) { return r.inside; })[insideN - 1].t) : 0;
    html += '<div class="sumchips"><span class="sumchip">' + I('send', 18) + '전송 <b>' + rows.length + '회</b></span><span class="sumchip soft">' + I('pin', 18) + '현장 안 <b>' + dur(span) + '</b></span></div>';
    html += '<div class="wsec"><h2>전송 기록<em>' + rows.length + '</em></h2><span class="chip acc">' + OS.mdw(txDate) + '</span></div>';
    if (!rows.length) html += '<div class="empty">' + ST('empty', 20) + (OS.isWorkday(txDate) ? '이 날은 출근 기록이 없어요' : '쉬는 날이라 기록이 없어요') + '</div>';
    else {
      html += '<ul class="rows">';
      rows.slice(0, txShown).forEach(function (r, i) {
        var ico = r.inside ? (r.bg ? '<span class="ico bg">' + I('moon', 22) + '</span>' : '<span class="ico">' + I('pin', 22) + '</span>') : '<span class="ico out">' + I('external', 22) + '</span>';
        html += '<li class="trow" data-ref="transmit-row">' + ico + '<div><strong>' + hm(r.t) + '</strong><span>' + (r.inside ? '현장 안' : '현장 밖') + (r.bg ? ' · 앱 닫힘 중 전송' : isToday ? ' · 앱 사용 중' : '') + '</span></div></li>';
      });
      html += '</ul>';
      if (rows.length > txShown) html += '<button type="button" class="morebtn" id="tx-more">더 보기 (' + (rows.length - txShown) + '건 남음)</button>';
    }
    var gaps = isToday ? gapsOf(OS.todayPts(w.id)) : [];
    html += '<div class="divider" style="margin-top:24px"></div><div class="wsec"><h2>전송 안 된 구간<em>' + gaps.length + '</em></h2></div>';
    html += gaps.length ? '<ul class="rows">' + gaps.map(function (g) { return '<li class="trow"><span class="ico out">' + I('gap', 22) + '</span><div><strong>' + hm(g[0]) + ' ~ ' + hm(g[1]) + '</strong><span>' + dur(g[1] - g[0]) + ' 동안 위치가 오지 않았어요</span></div></li>'; }).join('') + '</ul>'
      : '<div class="empty">' + ST('done', 20) + (isToday ? '오늘은 빠진 구간이 없어요' : '이 날은 빠진 구간이 없어요') + '</div>';
    html += '<div class="pad-bottom"></div>';
    return { html: html, white: true, after: function () {
      $view.querySelectorAll('.strip button').forEach(function (b) {
        b.addEventListener('click', function () { if (b.getAttribute('aria-disabled') === 'true') return; txDate = b.getAttribute('data-date'); txShown = 20; render(true); });
      });
      var m = document.getElementById('tx-more'); if (m) m.addEventListener('click', function () { txShown += 20; render(true); });
    } };
  }

  /* ---------- 출근 기록 ---------- */
  var recYm = OS.NOW_DATE.slice(0, 7);
  function ymAdd(ym, n) { var y = +ym.slice(0, 4), m = +ym.slice(5) + n; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return y + '-' + String(m).padStart(2, '0'); }
  function vRecords() {
    var w = me(), mi = OS.monthInfo(w.id, recYm), list = mi.list, fw = OS.firstWork(w.id);
    var minYm = mi.startYm, maxYm = OS.NOW_DATE.slice(0, 7);
    var mName = (+recYm.slice(5)) + '월', cur = recYm === maxYm;
    var html = header('출근 기록', { right: bell() });
    html += '<div class="monthnav"><button type="button" class="iconbtn" id="m-prev" aria-label="이전 달"' + (recYm <= minYm ? ' disabled' : '') + '>' + I('chevL') + '</button><strong>' + recYm.slice(0, 4) + '년 ' + mName + '</strong><button type="button" class="iconbtn" id="m-next" aria-label="다음 달"' + (recYm >= maxYm ? ' disabled' : '') + '>' + I('chevR') + '</button></div>';
    var lastRec = list[list.length - 1];
    // 날짜 표기는 앱 전체 한 규칙: 'M월 D일 (요)' + 시각 'HH:MM'
    html += '<div class="sec" style="margin-top:24px"><h2>' + (cur ? '이번 달' : mName) + '</h2></div><div class="wrap">' +
      '<section class="card"><div class="card-head"><span class="card-label">근로 요약</span><span class="meta">' + (mi.empty ? '' : OS.mdw(mi.from) + (mi.from !== mi.to ? ' ~ ' + OS.mdw(mi.to) : '')) + '</span></div>' +
      '<div class="kv"><span class="k">' + I('cal', 20) + '근로일수</span><span class="v big">' + list.length + '일</span></div>' +
      '<div class="kv"><span class="k">' + I('clock', 20) + '마지막 출근</span><span class="v">' + (lastRec ? OS.mdw(lastRec.date) + ' ' + hm(lastRec.arr) : '—') + '</span></div>' +
      '<div class="kv"><span class="k">' + I('helmet', 20) + '첫 출근</span><span class="v">' + (fw ? OS.mdw(fw) + ' ' + hm(OS.arrival(w.id, fw)) : '예정 ' + OS.mdw(mi.planned)) + '</span></div></section>' +
      (mi.planned ? '<section class="card"><p class="card-label">첫 출근 예정</p><div class="kv"><span class="v" style="text-align:left;font-size:17px">' + OS.mdw(mi.planned) + '부터 근무해요</span><span class="chip acc">현장에 들어오면 자동 기록</span></div></section>'
        : '<section class="card"><p class="card-label">쉰 날</p><div class="kv"><span class="v" style="text-align:left;font-size:17px">' + mName + ' 쉰 날 ' + mi.miss.length + '일</span><span class="chip off">휴무 ' + mi.off.length + '일 제외</span></div></section>') + '</div>';
    html += '<div class="sec"><h2>근로 날짜<em>' + list.length + '</em></h2></div><div class="wrap"><section class="card">';
    if (!list.length) html += '<div class="empty" style="padding:8px 0">' + ST('empty', 20) + (mi.planned ? '첫 출근 뒤부터 여기에 쌓여요' : '이 달에는 근로 기록이 없어요') + '</div>';
    list.slice().reverse().forEach(function (r) {
      html += '<div class="rrow" data-ref="record-row"><span class="tile' + (r.today ? ' today' : '') + '"><b>' + (+r.date.slice(8)) + '</b><small>' + OS.DOW[OS.dow(r.date)] + '</small></span><div class="t"><strong>현장 안 ' + dur(r.last - r.arr) + '</strong><span>' + (r.today ? '지금까지 · ' : '마지막 확인 ' + hm(r.last) + ' · ') + '전송 ' + r.cnt + '회</span></div><span class="chip acc">' + hm(r.arr) + ' 출근</span></div>';
    });
    html += '</section></div><div class="pad-bottom"></div>';
    return { html: html, after: function () {
      var p = document.getElementById('m-prev'), n = document.getElementById('m-next');
      p.addEventListener('click', function () { if (!p.disabled) { recYm = ymAdd(recYm, -1); render(true); } });
      n.addEventListener('click', function () { if (!n.disabled) { recYm = ymAdd(recYm, 1); render(true); } });
    } };
  }

  /* ---------- 알림(흰 바탕, 원본 05) ---------- */
  var alertTab = 'all';
  function vAlerts() {
    var p = prefs();
    var list = p.alerts.filter(function (a) { return alertTab === 'all' || a.kind === alertTab; });
    var fresh = list.filter(function (a) { return a.unread; }), old = list.filter(function (a) { return !a.unread; });
    var html = header('알림', { right: '<button type="button" class="txtbtn" id="read-all">모두 읽음</button>' });
    html += '<div class="tabs" role="tablist">' + [['all', '전체'], ['approval', '승인'], ['notice', '공지']].map(function (t) { return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (alertTab === t[0]) + '"><span>' + t[1] + '</span></button>'; }).join('') + '</div>';
    function rowH(a) {
      var rel = a.date === OS.NOW_DATE ? '오늘' : a.date === OS.addDays(OS.NOW_DATE, -1) ? '어제' : OS.mdw(a.date);
      return '<button type="button" class="nrow' + (a.unread ? '' : ' read') + '" data-alert="' + a.id + '">' + ST(a.unread ? 'empty' : 'done', 20) +
        '<span class="body"><span class="ttl">' + E(a.title) + '</span><span class="metas"><span class="pill">' + I(a.kind === 'approval' ? 'check' : 'user', 14) + E(a.from) + '</span><span class="pill">' + I('clock', 14) + OS.mdw(a.date) + ' ' + a.time + '</span></span></span><span class="when">' + rel + '</span><span class="sr">' + (a.unread ? '안 읽음' : '읽음') + '</span></button>';
    }
    html += '<div class="wsec"><h2>새 알림<em>' + fresh.length + '</em></h2></div>';
    html += fresh.length ? '<div class="rows">' + fresh.map(rowH).join('') + '</div>' : '<div class="empty">' + ST('done', 20) + '새 알림을 모두 확인했어요</div>';
    html += '<div class="divider" style="margin-top:16px"></div><div class="wsec"><h2>지난 알림<em>' + old.length + '</em></h2></div><div class="rows">';
    var lastM = '';
    old.forEach(function (a) { var m = (+a.date.slice(5, 7)) + '월'; if (m !== lastM) { html += '<div class="datesep">' + a.date.slice(0, 4) + '년 ' + m + '</div>'; lastM = m; } html += rowH(a); });
    html += '</div><div class="pad-bottom"></div>';
    return { html: html, white: true, after: function () {
      $view.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { alertTab = b.getAttribute('data-tab'); render(true); }); });
      $view.querySelectorAll('[data-alert]').forEach(function (b) {
        b.addEventListener('click', function () {
          var a = p.alerts.find(function (x) { return x.id === b.getAttribute('data-alert'); });
          a.unread = !a.unread; if (a.id === 'n8') p.todo.notice = !a.unread; OS.save(); render(true);
        });
      });
      document.getElementById('read-all').addEventListener('click', function () {
        var n = 0; p.alerts.forEach(function (a) { if (a.unread) { a.unread = false; n++; if (a.id === 'n8') p.todo.notice = true; } }); OS.save(); render(true);
        toast(n ? '알림 ' + n + '건을 읽음으로 바꿨어요' : '새 알림이 없어요');
      });
    } };
  }

  /* ---------- 내 정보 ---------- */
  function vMe() {
    var w = me(), p = prefs(), c = OS.company(w.company);
    var photo = w.id === 'w-017' ? '<img src="assets/img/worker-avatar.webp" alt="' + E(w.name) + ' 프로필 사진" width="64" height="64">' : '<span class="initial" aria-hidden="true">' + E(w.name.slice(1, 2)) + '</span>';
    var html = header('내 정보');
    html += '<div class="wrap"><section class="card"><div class="profile">' + photo + '<div><h2>' + E(w.name) + '<span class="chip ok">' + ST('done', 14) + '승인됨</span></h2><p>' + E(c.name) + ' · ' + E(OS.trade(w.company, w.trade)) + '</p><p style="color:var(--a-meta)">' + OS.mask(w.phone) + '</p></div></div></section>' +
      '<section class="card"><p class="card-label">위치 전송</p>' +
      '<a class="kv" href="#/permission"><span class="k">' + I('shield', 20) + '위치 권한</span><span class="v' + (p.permission === 'always' ? '' : ' err') + '">' + permLabel(p.permission) + ' ' + I('chevR', 16) + '</span></a>' +
      '<div class="kv"><span class="k" id="lb-bat">' + I('battery', 20) + '배터리 절전 예외</span><button type="button" class="switch" role="switch" aria-labelledby="lb-bat" aria-checked="' + p.battery + '" data-sw="battery"><i></i></button></div>' +
      '<div class="kv"><span class="k" id="lb-noti">' + I('bell', 20) + '알림 받기</span><button type="button" class="switch" role="switch" aria-labelledby="lb-noti" aria-checked="' + p.notify + '" data-sw="notify"><i></i></button></div>' +
      '<div class="kv"><span class="k">' + I('building', 20) + '현장</span><span class="v">' + E(db().settings.siteName) + '</span></div></section>' +
      '<section class="card"><a class="kv" href="#/privacy"><span class="k">' + I('doc', 20) + '개인정보·위치정보 처리방침</span><span class="v">' + I('chevR', 16) + '</span></a>' +
      '<a class="kv" href="admin.html"><span class="k">' + I('external', 20) + '관리자 웹</span><span class="v">' + I('chevR', 16) + '</span></a></section>' +
      '<div style="margin-top:16px"><button type="button" class="btn" data-action="logout">' + I('logout', 20) + '로그아웃</button></div></div>' +
      '<footer class="foot" id="me-foot"><p>오늘현장 1.0 · 시연용 프로토타입 · 샘플 데이터</p></footer>';
    return { html: html, after: function () {
      $view.querySelectorAll('[data-sw]').forEach(function (b) {
        b.addEventListener('click', function () {
          var k = b.getAttribute('data-sw'); p[k] = !p[k]; if (k === 'battery') p.todo.battery = p[k]; OS.save();
          b.setAttribute('aria-checked', String(p[k]));
          toast(k === 'battery' ? (p[k] ? '절전 예외로 설정했어요 · 화면이 꺼져도 전송돼요' : '절전 예외를 껐어요 · 전송이 늦어질 수 있어요') : (p[k] ? '알림을 받아요' : '알림을 받지 않아요'));
        });
      });
    } };
  }

  /* ---------- 위치 권한 ---------- */
  function vPermission(arg) {
    var p = prefs(), start = arg === 'start';
    var html = header('위치 권한', { back: start ? '#/approved' : '#/today' });
    html += '<div class="wrap" style="margin-top:8px"><section class="card"><p class="card-label">이렇게 쓰여요</p>' +
      '<div class="kv"><span class="k">' + I('moon', 20) + '앱을 닫아도 ' + db().settings.interval + '분마다 위치를 보내요</span></div>' +
      '<div class="kv"><span class="k">' + I('clock', 20) + '근무 시간(' + E(db().settings.hours) + ') 동안 ' + db().settings.interval + '분마다 기록해요 · 현장 밖이면 현장 밖으로 표시</span></div>' +
      '<div class="kv"><span class="k">' + I('battery', 20) + '배터리는 하루 약 3% 더 써요</span></div></section>' +
      '<section class="card"><div class="kv"><span class="k">현재 상태</span>' + (p.permission === 'always' ? '<span class="chip ok">' + ST('done', 14) + '항상 허용</span>' : '<span class="chip err">' + ST('warn', 14) + permLabel(p.permission) + '</span>') + '</div></section>' +
      '<section class="card"><p class="card-label">휴대폰 위치 설정</p><div role="radiogroup" aria-label="위치 접근 허용">' +
      [['always', '항상 허용', '앱을 닫아도 전송 — 출근 자동 기록에 필요해요'], ['while', '앱 사용 중에만', '앱을 닫으면 전송이 멈춰요'], ['none', '허용 안 함', '출근이 기록되지 않아요']].map(function (o) {
        return '<button type="button" class="radio-row" role="radio" aria-checked="' + (p.permission === o[0]) + '" data-perm="' + o[0] + '"><span class="rd"></span><span>' + o[1] + '<small>' + o[2] + '</small></span></button>';
      }).join('') + '</div></section></div>' +
      '<div class="form-actions">' + (p.permission !== 'always' || start ? '<button type="button" class="btn primary" id="perm-go">' + (start ? '항상 허용으로 설정하고 시작' : '항상 허용으로 설정') + '</button>' : '<a class="btn" href="#/today">오늘 화면으로</a>') + '</div>';
    return { html: html, tabs: !start, after: function () {
      function setP(v, msg) { p.permission = v; p.todo.perm = v === 'always'; OS.save(); toast(msg); }
      $view.querySelectorAll('[data-perm]').forEach(function (b) {
        b.addEventListener('click', function () { var v = b.getAttribute('data-perm'); setP(v, { always: '항상 허용으로 바꿨어요 · 앱을 닫아도 전송돼요', while: '앱 사용 중에만 허용으로 바꿨어요 · 앱을 닫으면 전송이 멈춰요', none: '위치 권한을 껐어요 · 출근이 기록되지 않아요' }[v]); render(true); });
      });
      var g = document.getElementById('perm-go');
      if (g) g.addEventListener('click', function () {
        setP('always', '위치 전송을 시작했어요 · ' + db().settings.interval + '분마다');
        if (start) { var s = sess(); delete s.onboarding; setSess(s); var d = device(); d.seen = true; setDevice(d); go('today'); } else render(true);
      });
    } };
  }

  /* ---------- 현장 안내·처리방침 ---------- */
  function vGuide() {
    var w = me(), lp = OS.lastPt(w.id), site = db().site;
    var poly = site.boundary.map(function (p) { return (p[0] * 100) + ',' + (p[1] * 100); }).join(' ');
    var html = header('현장 안내', { back: '#/today' });
    html += '<div class="wrap" style="margin-top:8px"><section class="card"><div class="mini-map"><img src="assets/img/site-aerial.webp" alt="' + E(site.name) + ' 항공 사진"><svg class="bound" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="' + poly + '" fill="rgba(255,255,255,.08)" stroke="#fff" stroke-width=".5" stroke-dasharray="1.6 1.2" vector-effect="non-scaling-stroke"/></svg>' +
      (lp ? '<span class="me" style="left:' + lp[1] * 100 + '%;top:' + lp[2] * 100 + '%"></span><span class="cap">내 위치 · ' + hm(lp[0]) + '</span>' : '<span class="cap">흰 점선 안이 현장이에요</span>') + '</div>' +
      '<div class="kv" style="margin-top:8px"><span class="k">' + I('building', 20) + '현장</span><span class="v">' + E(db().settings.siteName) + '</span></div>' +
      '<div class="kv"><span class="k">' + I('pin', 20) + '주소</span><span class="v">' + E(db().settings.siteAddr) + '</span></div>' +
      '<div class="kv"><span class="k">' + I('clock', 20) + '근무 시간</span><span class="v">' + E(db().settings.hours) + '</span></div>' +
      '<div class="kv"><span class="k">' + I('helmet', 20) + '원청</span><span class="v">' + E(site.owner) + ' · 안전관리팀</span></div></section>' +
      '<section class="card"><p class="card-label">출근은 이렇게 기록돼요</p><div class="prose"><ul style="padding-left:20px;margin-top:8px"><li>흰 점선(현장 경계) 안에서 처음 보낸 위치 시각이 그날 출근 시각이에요.</li><li>출근 단추를 누를 필요가 없어요.</li><li>' + db().settings.staleMin + '분 넘게 위치가 오지 않으면 관리자 화면에 \'전송 없음\'으로 보여요.</li></ul></div></section></div><div class="pad-bottom"></div>';
    return { html: html };
  }
  function vPrivacy() {
    var html = header('처리방침', { back: '#/me' });
    html += '<div class="wrap" style="margin-top:8px"><section class="card prose"><p class="card-label">개인정보·위치정보 처리방침 요약</p>' +
      '<h3>모으는 정보</h3><p>이름, 휴대폰 번호, 소속 업체, 직종, 근무 시간(' + E(db().settings.hours) + ') 동안의 위치(' + db().settings.interval + '분 간격, 현장 밖이면 현장 밖으로 표시). 근무 시간 밖에는 기록하지 않아요.</p>' +
      '<h3>쓰는 곳</h3><ul><li>출근 기록과 근로 날짜 확인</li><li>현장 안전 관리(위치 확인)</li></ul>' +
      '<h3>보관 기간</h3><p>근무 기록은 공사 기간 동안, 위치 기록은 현장 관리자가 정한 보관 기간(기본 90일)이 지나면 지워요.</p>' +
      '<h3>문의</h3><p>' + E(db().site.owner) + ' 안전관리팀</p></section></div><div class="pad-bottom"></div>';
    return { html: html };
  }

  /* ---------- 로그인 ---------- */
  function vLogin() {
    var d = device();
    var html = '<div class="login">' + brand() + '<h1 data-ref="page-title">휴대폰 번호로 로그인</h1><p class="lead">가입할 때 쓴 번호로 인증해 주세요.</p>' +
      '<form id="login-form" novalidate><label class="field"><span class="lb">휴대폰 번호</span><div class="inrow"><input class="input" id="login-phone" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000" value="' + E(d.lastPhone || '') + '"><button type="button" class="btn" id="login-send">인증번호 받기</button></div><span class="err" id="e-lphone"></span></label>' +
      '<label class="field"><span class="lb">인증번호</span><input class="input" id="login-code" inputmode="numeric" maxlength="6" placeholder="6자리"><span class="err" id="e-lcode"></span></label>' +
      '<div style="margin-top:8px"><button type="submit" class="btn primary">로그인</button><button type="button" class="btn" data-action="go-signup">가입하기</button></div></form>' +
      '<p class="alt">관리자이신가요?<a href="admin.html" data-link="admin">관리자 화면으로</a></p></div>';
    return { html: html, tabs: false, white: true, after: function () {
      var ph = document.getElementById('login-phone'), cd = document.getElementById('login-code'), sent = false;
      document.querySelector('[data-action=go-signup]').addEventListener('click', function () { go('signup'); });
      function err(id, m) { var e = document.getElementById(id); e.textContent = m || ''; }
      ph.addEventListener('input', function () { err('e-lphone'); });
      cd.addEventListener('input', function () { err('e-lcode'); });
      document.getElementById('login-send').addEventListener('click', function () {
        var v = normPhone(ph.value); if (!v) { err('e-lphone', '휴대폰 번호를 010-0000-0000 형식으로 입력해 주세요'); return; }
        var b = this; b.disabled = true; b.textContent = '보내는 중…';
        setTimeout(function () { b.disabled = false; b.textContent = '다시 받기'; cd.value = '482915'; sent = true; err('e-lcode'); toast('인증번호를 보냈어요'); }, 600);
      });
      document.getElementById('login-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var v = normPhone(ph.value);
        if (!v) { err('e-lphone', '휴대폰 번호를 010-0000-0000 형식으로 입력해 주세요'); ph.focus(); return; }
        if (!sent || cd.value !== '482915') { err('e-lcode', sent ? '인증번호가 맞지 않아요' : '인증번호를 먼저 받아 주세요'); cd.focus(); return; }
        var w = db().workers.find(function (x) { return x.phone === v; });
        var d = device(); d.lastPhone = v; setDevice(d);
        if (w) { setSess({ kind: 'worker', id: w.id }); go('today'); toast(w.name + '님, 다시 오셨네요'); return; }
        var apps = db().applications.filter(function (a) { return a.phone === v; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
        if (apps.length) { setSess({ kind: 'app', appId: apps[0].id }); route(); return; }
        err('e-lphone', '가입된 번호가 아니에요. 아래 가입하기를 눌러 주세요');
      });
    } };
  }
  function normPhone(v) { var d = String(v).replace(/\D/g, ''); return /^010\d{8}$/.test(d) ? d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7) : null; }

  /* ---------- 가입 신청(다안 A·B·C) ---------- */
  function vSignup() {
    var s = sess(), edit = s.kind === 'app' ? appRec(s.appId) : (s.prefill ? appRec(s.prefill) : null);
    var isEdit = edit && edit.status === 'pending';
    var f = edit || {};
    var comps = db().companies;
    var F = {
      name: '<label class="field"><span class="lb">이름</span><input class="input" id="signup-name" autocomplete="name" placeholder="실명을 입력해 주세요" value="' + E(f.name || '') + '" aria-describedby="e-name"><span class="err" id="e-name"></span></label>',
      phone: '<div class="field"><label class="lb" for="signup-phone">휴대폰 번호</label><div class="inrow"><input class="input" id="signup-phone" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000" value="' + E(f.phone || '') + '" aria-describedby="e-phone"><button type="button" class="btn" data-action="send-code">인증번호 받기</button></div><span class="err" id="e-phone"></span></div>',
      code: '<label class="field"><span class="lb">인증번호</span><input class="input" id="signup-code" inputmode="numeric" maxlength="6" placeholder="문자로 받은 6자리" value="' + (isEdit ? '482915' : '') + '" aria-describedby="e-code"><span class="err" id="e-code"></span></label>',
      company: '<label class="field"><span class="lb">소속 업체</span><select class="select" id="signup-company" aria-describedby="e-company"><option value="">업체를 고르세요</option>' + comps.map(function (c) { return '<option value="' + c.key + '"' + (f.company === c.key ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join('') + '</select><span class="err" id="e-company"></span></label>',
      trade: '<label class="field"><span class="lb">직종</span><select class="select" id="signup-trade" aria-describedby="e-trade"></select><span class="err" id="e-trade"></span></label>',
      agree: '<div class="field"><label class="check"><input type="checkbox" id="signup-agree"' + (isEdit ? ' checked' : '') + ' aria-describedby="e-agree">개인정보·위치정보 수집에 동의해요 (필수)</label>' +
        '<details class="terms"><summary>내용 보기 ' + I('chevD', 16) + '</summary><ul><li>모으는 정보: 이름, 휴대폰 번호, 소속 업체, 직종, 근무 시간(' + E(db().settings.hours) + ') 동안 위치(' + db().settings.interval + '분 간격, 현장 밖이면 현장 밖으로 표시)</li><li>쓰는 곳: 출근 기록, 근로 날짜 확인, 현장 안전 관리</li><li>보관: 근무 기록은 공사 기간 동안, 위치 기록은 현장 관리자가 정한 보관 기간(기본 90일) 뒤 삭제</li></ul></details><span class="err" id="e-agree"></span></div>'
    };
    var submitTxt = isEdit ? '수정 내용 저장' : '가입 신청';
    var back = isEdit ? '#/pending' : '#/login';
    var html = header(isEdit ? '신청 내용 고치기' : '가입 신청', { back: back }) +
      '<p class="plain-lead">' + E(db().settings.siteName) + ' 현장 출근 기록에 쓰여요. 관리자가 승인하면 바로 쓸 수 있어요.</p>' +
      '<form id="signup-form" class="plain" novalidate><div class="plain-body">' + F.name + F.phone + F.code + F.company + F.trade + F.agree + '</div>' +
      '<div class="form-actions sticky"><button type="submit" class="btn primary" data-action="submit-signup">' + submitTxt + '</button></div></form>';
    return { html: html, tabs: false, white: true, after: function () { bindSignup(f, edit, isEdit); } };
  }
  function bindSignup(f, edit, isEdit) {
    var $ = function (id) { return document.getElementById(id); };
    var nm = $('signup-name'), ph = $('signup-phone'), cd = $('signup-code'), co = $('signup-company'), tr = $('signup-trade'), ag = $('signup-agree');
    var sent = !!isEdit, sending = null;
    function fillTrades(sel) {
      var c = OS.company(co.value);
      tr.innerHTML = '<option value="">' + (c ? '직종을 고르세요' : '업체를 먼저 고르세요') + '</option>' + (c ? c.trades.map(function (t) { return '<option value="' + t.key + '"' + (sel === t.key ? ' selected' : '') + '>' + E(t.name) + '</option>'; }).join('') : '');
      tr.disabled = !c;
    }
    fillTrades(f.trade);
    var rules = {
      name: function () { return nm.value.trim().length >= 2 ? '' : '이름을 2자 이상 입력해 주세요'; },
      phone: function () {
        var v = normPhone(ph.value); if (!v) return '휴대폰 번호를 010-0000-0000 형식으로 입력해 주세요';
        if (db().workers.some(function (w) { return w.phone === v; })) return '이미 가입된 번호예요. 로그인해 주세요';
        if (db().applications.some(function (a) { return a.phone === v && a.status === 'pending' && (!edit || a.id !== edit.id); })) return '승인을 기다리는 신청이 이미 있어요';
        return '';
      },
      code: function () { if (!sent) return '인증번호를 먼저 받아 주세요'; return cd.value.trim() === '482915' ? '' : '인증번호가 맞지 않아요 (문자로 받은 6자리)'; },
      company: function () { return co.value ? '' : '소속 업체를 골라 주세요'; },
      trade: function () { return tr.value ? '' : '직종을 골라 주세요'; },
      agree: function () { return ag.checked ? '' : '동의해야 가입할 수 있어요'; }
    };
    var els = { name: nm, phone: ph, code: cd, company: co, trade: tr, agree: ag };
    function show(k, m) { $('e-' + k).textContent = m; els[k].setAttribute('aria-invalid', m ? 'true' : 'false'); }
    function recheck(k) { if ($('e-' + k).textContent) show(k, rules[k]()); }
    Object.keys(els).forEach(function (k) { els[k].addEventListener(k === 'agree' || k === 'company' || k === 'trade' ? 'change' : 'input', function () { recheck(k); }); });
    co.addEventListener('change', function () { fillTrades(''); recheck('trade'); });
    ph.addEventListener('input', function () { if (!isEdit) { sent = false; } });
    document.querySelector('[data-action=send-code]').addEventListener('click', function () {
      var m = rules.phone(); show('phone', m); if (m) { ph.focus(); return; }
      var b = this; b.disabled = true; b.textContent = '보내는 중…';
      sending = new Promise(function (res) { setTimeout(function () { b.disabled = false; b.textContent = '다시 받기'; cd.value = '482915'; sent = true; sending = null; recheck('code'); toast('인증번호를 보냈어요'); res(); }, 600); });
    });
    $('signup-form').addEventListener('submit', function (e) {
      e.preventDefault();
      (sending || Promise.resolve()).then(function () {
        var first = null;
        Object.keys(rules).forEach(function (k) { var m = rules[k](); show(k, m); if (m && !first) first = els[k]; });
        if (first) { first.focus(); return; }
        var data = { name: nm.value.trim(), phone: normPhone(ph.value), company: co.value, trade: tr.value };
        var a;
        if (isEdit) { a = edit; a.name = data.name; a.phone = data.phone; a.company = data.company; a.trade = data.trade; OS.save(); toast('신청 내용을 고쳤어요'); }
        else { a = OS.addApplication(data); toast('가입 신청을 보냈어요'); }
        setSess({ kind: 'app', appId: a.id }); var d = device(); d.appId = a.id; d.seen = false; d.lastPhone = a.phone; setDevice(d);
        go('pending');
      });
    });
  }

  /* ---------- 승인 대기·승인·반려 ---------- */
  function infoRows(a) {
    var c = OS.company(a.company);
    return '<div class="kv"><span class="k">이름</span><span class="v">' + E(a.name) + '</span></div>' +
      '<div class="kv"><span class="k">휴대폰</span><span class="v">' + OS.mask(a.phone) + '</span></div>' +
      '<div class="kv"><span class="k">소속 업체</span><span class="v">' + E(c.name) + '</span></div>' +
      '<div class="kv"><span class="k">직종</span><span class="v">' + E(OS.trade(a.company, a.trade)) + '</span></div>' +
      '<div class="kv"><span class="k">신청 시각</span><span class="v">' + OS.stamp(a.at) + '</span></div>';
  }
  // 승인 대기·승인 화면이 같은 항목을 같은 순서로 보여 준다
  function appDl(a, approval) {
    var c = OS.company(a.company);
    return '<dl class="dl">' +
      '<div><dt>이름</dt><dd>' + E(a.name) + '</dd></div>' +
      '<div><dt>휴대폰</dt><dd>' + OS.mask(a.phone) + '</dd></div>' +
      '<div><dt>소속 업체</dt><dd>' + E(c.name) + '</dd></div>' +
      '<div><dt>직종</dt><dd>' + E(OS.trade(a.company, a.trade)) + '</dd></div>' +
      '<div><dt>신청 시각</dt><dd>' + OS.stamp(a.at) + '</dd></div>' +
      '<div><dt>승인</dt><dd>' + approval + '</dd></div></dl>';
  }
  function statusHead(chip, title, text) {
    return '<div class="st-head"><div class="st-site"><span>' + I('pin', 16) + E(db().settings.siteName) + '</span>' + chip + '</div>' +
      '<h2>' + title + '</h2><p>' + text + '</p></div>';
  }
  function vPending() {
    var a = appRec(sess().appId);
    var html = header('승인 대기') + '<div data-screen="pending">' +
      statusHead('<span class="chip wait">' + ST('half', 14) + '승인 대기</span>', '관리자 승인을 기다리고 있어요', '보통 당일 처리돼요. 승인되면 알림으로 알려 드려요.') +
      appDl(a, '<span class="muted-v">기다리는 중</span>') +
      '<p class="next-step">' + I('locate', 18) + '<span>승인되면 <b>위치 권한</b>을 한 번 설정하고 바로 시작해요</span></p>' +
      '<div class="form-actions" style="padding:16px 24px 24px"><a class="btn" href="#/signup">' + I('edit', 20) + '신청 내용 고치기</a><button type="button" class="btn" data-action="logout">' + I('logout', 20) + '로그아웃</button></div></div>';
    return { html: html, tabs: false, white: true };
  }
  function vApproved() {
    var w = me(), a = appRec(w.appId) || { name: w.name, phone: w.phone, company: w.company, trade: w.trade, at: w.approvedAt };
    var when = OS.stamp(a.doneAt || w.approvedAt);
    var html = header('승인 완료') + '<div data-screen="approved">' +
      statusHead('<span class="chip ok">' + ST('done', 14) + '승인됨</span>', '승인되었어요', '위치 권한을 설정하면 출근이 자동으로 기록돼요.') +
      appDl(a, when + ' · ' + E(a.by || '관리자')) +
      '<p class="next-step">' + I('locate', 18) + '<span>앱을 닫아도 <b>' + db().settings.interval + '분마다</b> 위치를 보내요</span></p>' +
      '<div class="form-actions" style="padding:16px 24px 24px"><a class="btn primary" href="#/permission/start">위치 권한 설정하고 시작</a></div></div>';
    return { html: html, tabs: false, white: true };
  }
  function vRejected() {
    var a = appRec(sess().appId);
    var html = header('가입 신청') + '<div class="wrap" data-screen="rejected"><section class="card"><div class="card-head"><span class="card-label">' + E(db().settings.siteName) + '</span><span class="chip err">' + ST('warn', 14) + '반려</span></div>' +
      '<strong style="display:block;font-size:22px;line-height:30px;font-weight:700;margin:12px 0 4px">가입이 반려되었어요</strong>' +
      '<p style="margin:0;color:var(--a-label);font-size:15px;line-height:22px">사유: <b style="color:var(--err)">' + E(a.reason || '') + '</b><br>내용을 고쳐 다시 신청하거나 소속 업체 반장에게 문의해 주세요.</p></section>' +
      '<section class="card"><p class="card-label">신청 정보</p>' + infoRows(a) + '</section><div style="margin-top:16px"><button type="button" class="btn primary" id="re-apply">다시 신청</button><button type="button" class="btn" data-action="logout">로그아웃</button></div></div>';
    return { html: html, tabs: false, after: function () {
      document.getElementById('re-apply').addEventListener('click', function () {
        var d = device(); d.seenRej = true; setDevice(d); setSess({ kind: 'none', prefill: a.id }); go('signup');
      });
    } };
  }

  /* ---------- 라우터 ---------- */
  var VIEWS = { today: vToday, transmit: vTransmit, records: vRecords, alerts: vAlerts, me: vMe, permission: vPermission, guide: vGuide, privacy: vPrivacy, login: vLogin, signup: vSignup, pending: vPending, approved: vApproved, rejected: vRejected };
  var WORKER = ['today', 'transmit', 'records', 'alerts', 'me', 'permission', 'guide', 'privacy'];
  var lastRoute = '';
  function parseHash() { var h = location.hash.replace(/^#\/?/, '') || 'today'; var p = h.split('/'); return { name: p[0], arg: p[1] }; }
  function route() {
    var r = parseHash(), s = sess();
    if (!VIEWS[r.name]) { go('today', true); return; }
    if (s.kind === 'none') {
      var d = device(), a = d.appId && appRec(d.appId);
      if (a && a.status === 'approved' && !d.seen && OS.worker(a.workerId)) { setSess({ kind: 'worker', id: a.workerId, onboarding: true }); return go('approved', true); }
      if (a && a.status === 'rejected' && !d.seenRej) { setSess({ kind: 'app', appId: a.id }); return go('rejected', true); }
      if (r.name !== 'login' && r.name !== 'signup') return go('login', true);
    } else if (s.kind === 'app') {
      var ap = appRec(s.appId);
      if (!ap) { setSess({ kind: 'none' }); return go('login', true); }
      if (ap.status === 'approved' && OS.worker(ap.workerId)) { setSess({ kind: 'worker', id: ap.workerId, onboarding: true }); var dv = device(); dv.appId = ap.id; setDevice(dv); return go('approved', true); }
      if (ap.status === 'rejected' && r.name !== 'rejected') return go('rejected', true);
      if (ap.status === 'pending' && r.name !== 'pending' && r.name !== 'signup') return go('pending', true);
    } else {
      if (!OS.worker(s.id)) { setSess({ kind: 'none' }); return go('login', true); }
      if (r.name === 'approved' && !s.onboarding) return go('today', true);
      if (['login', 'signup', 'pending', 'rejected'].indexOf(r.name) >= 0) return go('today', true);
      if (s.onboarding && r.name !== 'approved' && r.name !== 'permission') return go('approved', true);
    }
    render(false);
  }
  function render(keepScroll) {
    var r = parseHash();
    var key = r.name + '/' + (r.arg || '');
    var v = VIEWS[r.name](r.arg);
    var scroller = H.classList.contains('bare') ? document.scrollingElement : $view;
    var y = scroller.scrollTop;
    $view.innerHTML = v.html;
    var tabs = v.tabs !== false && WORKER.indexOf(r.name) >= 0;
    $screen.classList.toggle('no-tabs', !tabs);
    $screen.classList.toggle('white', !!v.white);
    H.classList.toggle('white-page', !!v.white);
    document.querySelectorAll('.tabbar a').forEach(function (a) {
      var n = a.getAttribute('data-nav'), on = n === r.name;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      a.querySelector('svg').outerHTML = I(n, 24);
    });
    $view.querySelectorAll('[data-action=logout]').forEach(function (b) { b.addEventListener('click', function () { var w = me(); var d = device(); if (w) d.lastPhone = w.phone; setDevice(d); setSess({ kind: 'none' }); go('login'); }); });
    if (v.after) v.after();
    if (keepScroll && key === lastRoute) scroller.scrollTop = y;
    else { scroller.scrollTop = 0; if (lastRoute) { $view.classList.remove('view-enter'); void $view.offsetWidth; $view.classList.add('view-enter'); } }
    lastRoute = key;
    document.title = (r.name === 'today' ? '오늘' : (($view.querySelector('h1') || {}).textContent || '')) + ' · 오늘현장';
    syncReset();
  }
  addEventListener('hashchange', route);
  addEventListener('storage', function (e) { if (e.key && e.key.indexOf(OS.KEY) === 0) { OS.load(); route(); } });

  /* ---------- 초기화 단추(DemoKit) ---------- */
  var footObs = null;
  function syncReset() {
    if (footObs) { footObs.disconnect(); footObs = null; }
    H.classList.remove('show-reset');
    var f = document.getElementById('me-foot');
    if (H.classList.contains('bare') && f && 'IntersectionObserver' in window) {
      footObs = new IntersectionObserver(function (en) { H.classList.toggle('show-reset', en[0].intersectionRatio >= 0.99); }, { threshold: [0, 0.99, 1], rootMargin: '0px 0px -56px 0px' });
      footObs.observe(f);
    }
  }
  function mountReset() {
    if (!window.DemoKit || !DemoKit.reset) return setTimeout(mountReset, 30);
    DemoKit.reset({ onReset: function () { OS.resetAll(); location.replace(location.pathname + location.search + '#/today'); location.reload(); } });
  }

  layout(); route(); mountReset();
})();
