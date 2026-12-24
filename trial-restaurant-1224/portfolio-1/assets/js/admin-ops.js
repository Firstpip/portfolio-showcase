/* 통합관리 — 원본에 없는 화면: 전 매장 현황·근무표·매입 */
(function () {
  'use strict';
  var A = window.Admin; if (!A || A.blocked) return;
  var D = Data, U = UI, ic = U.icon, esc = U.esc, S = A.screens;

  /* ================= 전 매장 현황 ================= */
  function storeStats(s, d0, d1) {
    var db = D.db();
    var cut = d1 === D.TODAY ? D.nowMin() : 1440;
    var r = D.summarize(D.ordersOf(s.id, d0, d1));
    var pr = A.prevRange(d0, d1);
    var p = pr ? D.summarize(D.ordersOf(s.id, pr[0], pr[1]).filter(function (o) { return o.d < pr[1] || o.min <= cut; })) : null;
    var todays = db.shifts.filter(function (x) { return x.storeId === s.id && x.d === D.TODAY && !(x.leave && x.leave.days >= 1); });
    var working = todays.filter(function (x) { var a = db.attBy[x.id]; return a && a.inMin != null && a.outMin == null; }).length;
    var late = todays.filter(function (x) { var st = D.attStatus(x, db.attBy[x.id]); return st === '미출근' || st === '지각'; }).length;
    var low = D.lowItems(s.id);
    var leaves = db.leaves.filter(function (l) { return l.storeId === s.id && l.status === '승인 대기'; }).length;
    var purs = db.purchases.filter(function (x) { return x.storeId === s.id && x.status === '입고 대기'; }).length;
    var lateOrders = D.ordersOf(s.id, D.TODAY, D.TODAY).filter(function (o) { return o.status === '조리 중' && D.nowMin() - o.min >= (D.ch().settings.kdsLate || 15); }).length;
    return { s: s, r: r, diff: p ? r.gross - p.gross : null, working: working, planned: todays.length, lateStaff: late, low: low, leaves: leaves, purs: purs, lateOrders: lateOrders, issues: low.length + lateOrders + late };
  }
  function homePeriod() { return A.state('home', { period: 'today' }); }
  function homeRange() { var st = homePeriod(); var p = A.periods[st.period] || A.periods.today; return [p[1], p[2], p[0]]; }
  function diffText(v, label) { return '<span class="' + (v >= 0 ? 'up' : 'down') + '">' + label + ' ' + U.signedWon(v) + '</span>'; }
  function goStore(sid, hash) { A.setOrg(sid); if (hash) location.hash = hash; else window.scrollTo(0, 0); }
  function asOf() { return U.date(D.TODAY) + ' (' + U.wd(D.TODAY) + ') ' + U.time(D.nowMin()) + ' 기준'; }

  // 전 매장 현황 — 기간 칩 + 요약 상자 + 매장 비교 표(원본 매출현황 구성)
  function cell(label, html, cls) { return '<td data-label="' + label + '" class="num' + (cls ? ' ' + cls : '') + '"><span class="v">' + html + '</span></td>'; }
  function homeB(page) {
    var stores = A.stores(); var rg = homeRange();
    var rows = stores.map(function (s) { return storeStats(s, rg[0], rg[1]); }).map(function (x, i) { x.i = i; return x; }).sort(function (a, b) { return b.r.gross - a.r.gross || a.i - b.i; });
    var hasPrev = rows.length && rows[0].diff != null;
    var tot = rows.reduce(function (a, x) { a.gross += x.r.gross; a.count += x.r.count; a.active += x.r.active; a.diff += x.diff || 0; a.working += x.working; a.planned += x.planned; a.low += x.low.length; a.late += x.lateOrders; a.wait += x.leaves + x.purs; a.issues += x.issues; return a; }, { gross: 0, count: 0, active: 0, diff: 0, working: 0, planned: 0, low: 0, late: 0, wait: 0, issues: 0 });
    var max = Math.max.apply(null, rows.map(function (x) { return x.r.gross; }).concat([1]));
    var cmp = { today: '지난주 같은 시각', yesterday: '지난주 같은 요일', week: '지난주 같은 기간', lastweek: '그 전 주', month: '지난달 같은 기간' }[homePeriod().period] || '이전 기간';
    var sentence = '';
    if (rows.length > 1 && rows[0].r.gross > 0) {
      var down = rows.filter(function (x) { return x.diff != null && x.diff < 0; }).sort(function (a, b) { return a.diff - b.diff; })[0];
      sentence = esc(U.josa(rows[0].s.short || rows[0].s.name, '이/가')) + ' 매출 1위' + (hasPrev ? (down ? '이고,<br>' + esc(U.josa(down.s.short || down.s.name, '은/는')) + ' ' + cmp + '보다 ' + U.won(-down.diff) + ' 줄었어요' : '이고,<br>모든 매장이 ' + cmp + '보다 늘었어요') : '예요');
    }
    var CH = ['today', 'yesterday', 'week', 'month'];
    page.innerHTML = A.head('home') + '<div class="toolbar"><div class="chips" role="group" aria-label="기간">' + CH.map(function (k) { return '<button type="button" class="chip" data-hp="' + k + '" aria-pressed="' + (homePeriod().period === k) + '">' + A.periods[k][0] + '</button>'; }).join('') + '</div><span class="daterange" style="min-width:0">' + (rg[0] === rg[1] ? U.date(rg[0]) + ' (' + U.wd(rg[0]) + ')' : U.date(rg[0]) + ' – ' + U.md(rg[1])) + (rg[1] === D.TODAY ? ' ' + U.time(D.nowMin()) + ' 기준' : '') + '</span></div>' +
      '<div class="kpis kpis-m1" style="margin-bottom:16px"><div class="kpi"><div class="k-label">' + (stores.length > 1 ? '전 매장 ' : '') + '실매출</div><div class="k-val">' + U.won(tot.gross) + '</div><div class="k-sub">' + (hasPrev ? diffText(tot.diff, cmp + '보다') : '<span class="muted">' + A.noPrev() + '</span>') + '</div></div><div class="kpi"><div class="k-label">주문건 / 건당 평균가</div><div class="k-val">' + U.n(tot.count) + '건 / ' + U.won(tot.count ? Math.round(tot.gross / tot.count) : 0) + '</div><div class="k-sub muted">조리 중 ' + tot.active + '건</div></div>' +
      '<div class="kpi kpi-line"><div class="k-label">근무 중 / 오늘 예정</div><div class="k-val">' + tot.working + ' / ' + tot.planned + '명</div></div><div class="kpi kpi-line"><div class="k-label">확인할 일</div><div class="k-val">' + (tot.issues + tot.wait) + '건</div><div class="k-sub muted">지연·재고 부족 ' + tot.issues + ' · 승인·입고 대기 ' + tot.wait + '</div></div></div>' +
      (sentence ? '<p class="home-sum">' + sentence + '</p>' : '') +
      '<div class="box" style="padding:4px 16px 8px"><table class="tbl resp home-tbl"><thead><tr><th>매장</th><th style="width:26%">실매출</th><th class="num">' + (hasPrev ? '지난주 대비' : '비교') + '</th><th class="num">주문</th><th class="num">조리 중</th><th class="num">근무</th><th class="num">재고 부족</th><th class="num">대기</th></tr></thead><tbody>' +
      rows.map(function (x) { var s = x.s; var warn = x.lateOrders + x.low.length + x.lateStaff;
        return '<tr class="is-click' + (warn ? ' is-warn' : '') + '" tabindex="0" data-go="' + s.id + '" data-testid="store-card" data-store="' + s.id + '"><td class="lead"><div class="hs-name"><span class="t-name">' + esc(s.short || s.name) + '</span>' + (warn ? '<span class="warn-chip">' + ic('alert', 'ico-16') + '주의 ' + warn + '건</span>' : '') + '</div><div class="t-sub">' + esc(s.type) + '</div></td>' +
          '<td data-label="실매출"><div class="hs-bar"><div class="hbar"><i style="width:' + (x.r.gross / max * 100) + '%"></i></div><b class="tnum">' + U.won(x.r.gross) + '</b></div></td>' +
          cell(hasPrev ? '지난주 대비' : '비교', s.opened >= D.TODAY - 6 ? '<span class="muted">신규 매장</span>' : x.diff == null ? '<span class="muted">—</span>' : x.r.count || x.diff ? diffText(x.diff, '') : '<span class="muted">주문 전</span>', 'small') +
          cell('주문', '<span data-testid="store-today-orders" data-store="' + s.id + '">' + x.r.count + '</span>건') +
          cell('조리 중', x.r.active + '건' + (x.lateOrders ? ' <span class="warn-text">' + ic('alert', 'ico-16') + '지연 ' + x.lateOrders + '</span>' : '')) +
          cell('근무', x.working + ' / ' + x.planned + '명' + (x.lateStaff ? ' <span class="warn-text">' + ic('alert', 'ico-16') + '미출근 ' + x.lateStaff + '</span>' : '')) +
          cell('재고 부족', x.low.length ? '<span class="warn-text">' + ic('alert', 'ico-16') + x.low.length + '개</span>' : '0개') +
          cell('대기', (x.leaves + x.purs) + '건') + '</tr>'; }).join('') +
      '</tbody><tfoot><tr><td class="lead">합계 ' + rows.length + '곳</td>' + cell('실매출', U.won(tot.gross)) + cell(hasPrev ? '지난주 대비' : '비교', hasPrev ? U.signedWon(tot.diff) : '—') + cell('주문', U.n(tot.count) + '건') + cell('조리 중', tot.active + '건') + cell('근무', tot.working + ' / ' + tot.planned + '명') + cell('재고 부족', tot.low + '개') + cell('대기', tot.wait + '건') + '</tr></tfoot></table></div>' +
      '<p class="small muted" style="margin:8px 0 0">행을 누르면 그 매장으로 조직이 바뀌어요 · 분홍 행은 조리 지연·재고 부족·미출근이 있는 매장</p>';
    bindHome(page);
  }
  function bindHome(page) {
    page.querySelectorAll('[data-hp]').forEach(function (b) { b.onclick = function () { homePeriod().period = b.getAttribute('data-hp'); A.rerender(); }; });
    page.querySelectorAll('[data-go]').forEach(function (b) {
      var f = function () { var sid = b.getAttribute('data-go'); goStore(sid); U.toast(D.db().idx.store[sid].name + ' 현황으로 바꿨어요', 'store'); };
      b.onclick = f; if (b.tagName === 'TR') b.onkeydown = function (e) { if (e.key === 'Enter') f(); };
    });
    page.querySelectorAll('[data-go-sales]').forEach(function (b) { b.onclick = function () { goStore(b.getAttribute('data-go-sales'), '#/sales'); }; });
  }
  S.home = homeB;

  /* ================= 근무표 ================= */
  var DAYS = '월화수목금토일';
  function weekCtx() {
    var st = A.state('schedule', { week: 0, day: D.monIdx(D.TODAY) });
    var sid = A.storePick('schedule'); var store = D.db().idx.store[sid];
    var mon = D.TODAY - D.monIdx(D.TODAY) + st.week * 7;
    var staff = D.db().staff.filter(function (s) { return s.storeId === sid && s.status === '재직'; });
    var shifts = D.db().shifts.filter(function (s) { return s.storeId === sid && s.d >= mon && s.d < mon + 7; });
    var by = {}; shifts.forEach(function (s) { (by[s.staffId + '-' + s.d] = by[s.staffId + '-' + s.d] || []).push(s); });
    var hours = {}; staff.forEach(function (p) { hours[p.id] = 0; }); shifts.forEach(function (s) { if (!(s.leave && s.leave.days >= 1)) hours[s.staffId] = (hours[s.staffId] || 0) + D.shiftHours(s); });
    var perDay = []; for (var i = 0; i < 7; i++) perDay.push(shifts.filter(function (s) { return s.d === mon + i && !(s.leave && s.leave.days >= 1); }).length);
    return { st: st, sid: sid, store: store, mon: mon, staff: staff, shifts: shifts, by: by, hours: hours, perDay: perDay, closed: function (d) { return store.closedDow === D.dow(d); } };
  }
  function weekTabs(c) {
    return '<div class="subtabs" role="tablist">' + [[0, '이번 주'], [1, '다음 주']].map(function (w) { var m = D.TODAY - D.monIdx(D.TODAY) + w[0] * 7; return '<button type="button" class="tab ' + (w[0] === c.st.week ? 'is-on' : '') + '" role="tab" aria-selected="' + (w[0] === c.st.week) + '" data-week="' + w[0] + '">' + w[1] + '<span class="cnt" style="font-size:14px;color:var(--grey-600);font-weight:600">' + U.md(m) + ' – ' + U.md(m + 6) + '</span></button>'; }).join('') + '</div>';
  }
  function schedHead(c) {
    return A.head('schedule', '<button type="button" class="btn btn-primary" data-addshift>' + ic('plus') + '근무 추가</button>', c.store.name) + A.storeChips('schedule') + weekTabs(c);
  }
  function bindSched(page, c) {
    A.bindStoreChips(page, 'schedule');
    page.querySelectorAll('[data-week]').forEach(function (b) { b.onclick = function () { c.st.week = +b.getAttribute('data-week'); A.rerender(); }; });
    page.querySelectorAll('[data-addshift]').forEach(function (b) { b.onclick = function () { shiftModal(c, null, b.getAttribute('data-staff'), b.getAttribute('data-day') != null && b.getAttribute('data-day') !== '' ? +b.getAttribute('data-day') : null); }; });
    page.querySelectorAll('[data-shift]').forEach(function (b) { b.onclick = function () { shiftModal(c, D.db().idx.shift[b.getAttribute('data-shift')]); }; });
    page.querySelectorAll('[data-dayp]').forEach(function (b) { b.onclick = function () { c.st.day = +b.getAttribute('data-dayp'); A.rerender(); }; });
  }
  function shiftModal(c, s, staffId, day) {
    var isNew = !s;
    var d0 = s ? s.d : (day != null ? day : Math.max(c.mon, Math.min(c.mon + 6, D.TODAY + 1)));
    var p = s ? D.db().idx.staff[s.staffId] : D.db().idx.staff[staffId] || null;
    if (!s && !p) {   // 직원을 정하지 않고 열면: 그날(없으면 다음 날부터) 아직 근무가 없는 첫 직원을 고른다
      var busy = function (id, dd) { return D.db().shifts.some(function (x) { return x.staffId === id && x.d === dd; }); };
      for (var k = 0; k < 7 && !p; k++) { var dk = c.mon + ((d0 - c.mon + k) % 7); if (c.closed(dk)) continue; var free = c.staff.filter(function (x) { return !busy(x.id, dk); })[0]; if (free) { p = free; d0 = dk; } }
      p = p || c.staff[0];
    }
    if (!p) { U.toast('이 매장에 직원이 없어요. 직원을 먼저 추가해요', 'info'); return; }
    var opts = ''; for (var i = 0; i < 7; i++) { var dd = c.mon + i; opts += '<option value="' + dd + '"' + (dd === d0 ? ' selected' : '') + (c.closed(dd) ? ' disabled' : '') + '>' + U.md(dd) + ' (' + DAYS[i] + ')' + (c.closed(dd) ? ' 휴무' : '') + '</option>'; }
    U.modal({ title: isNew ? '근무 추가' : p.name + ' 근무', body: (s && s.leave ? '<p class="warn-text" style="margin:0 0 12px">' + ic('leave') + '이 날 ' + s.leave.kind + ' 승인됨 · ' + esc(s.leave.reason) + '</p>' : '') +
      '<div class="grid2"><div class="field"><label for="ss">직원</label><select class="select" id="ss" ' + (s ? 'disabled' : '') + '>' + c.staff.map(function (x) { return '<option value="' + x.id + '"' + (x.id === p.id ? ' selected' : '') + '>' + esc(x.name) + ' · ' + x.role + '</option>'; }).join('') + '</select></div><div class="field"><label for="sd">날짜</label><select class="select" id="sd">' + opts + '</select></div>' +
      '<div class="field"><label for="s0">시작</label>' + A.timeSel('id="s0"', s ? s.start : p.start, 30) + '</div><div class="field"><label for="s1">종료</label>' + A.timeSel('id="s1"', s ? s.end : p.end, 30) + '<div class="err"></div></div>' +
      '<div class="field"><label for="sb">휴게</label><select class="select" id="sb">' + [0, 30, 60, 90].map(function (b) { return '<option value="' + b + '"' + ((s ? s.brk : p.brk) === b ? ' selected' : '') + '>' + b + '분</option>'; }).join('') + '</select></div><div class="field"><label for="sp">포지션</label><select class="select" id="sp">' + ['홀', '주방', '카운터', '바', '제빵'].map(function (x) { return '<option' + ((s ? s.pos : p.pos) === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div></div><div class="err" data-dup style="margin-top:8px"></div>',
      foot: (isNew ? '' : '<button class="btn btn-danger" type="button" data-del>삭제</button>') + '<button class="btn" type="button" data-close>취소</button><button class="btn btn-primary" type="button" data-ok>' + (isNew ? '추가' : '저장') + '</button>',
      onMount: function (el, api) {
        el.querySelector('#ss').onchange = function (e) { var x = D.db().idx.staff[e.target.value]; el.querySelector('#s0').value = U.time(x.start); el.querySelector('#s1').value = U.time(x.end); el.querySelector('#sb').value = x.brk; el.querySelector('#sp').value = x.pos; };
        el.querySelector('[data-ok]').onclick = function () {
          var tm = function (v) { var q = v.split(':'); return +q[0] * 60 + +q[1]; };
          var a = tm(el.querySelector('#s0').value), b = tm(el.querySelector('#s1').value), sid = el.querySelector('#ss').value, dd = +el.querySelector('#sd').value;
          if (b <= a) { U.fieldError(el.querySelector('#s1'), '종료는 시작보다 늦어야 해요'); return; }
          var dup = D.db().shifts.some(function (x) { return x.staffId === sid && x.d === dd && (!s || x.id !== s.id) && x.start < b && a < x.end; });
          if (dup) { el.querySelector('[data-dup]').innerHTML = ic('alert') + '같은 시간에 이미 근무가 있어요'; return; }
          var data = { start: a, end: b, brk: +el.querySelector('#sb').value, pos: el.querySelector('#sp').value };
          api.close();
          if (isNew) { D.act.addShift(Object.assign({ storeId: c.sid, staffId: sid, d: dd }, data)); U.toast(D.db().idx.staff[sid].name + ' 님 ' + U.md(dd) + ' ' + U.time(a) + '–' + U.time(b) + ' 근무를 넣었어요'); }
          else { D.act.patchShift(s.id, Object.assign({ d: dd }, data)); U.toast('근무를 바꿨어요'); }
        };
        var del = el.querySelector('[data-del]'); if (del) del.onclick = function () { api.close(); U.confirm({ title: '이 근무를 삭제할까요?', body: p.name + ' 님 ' + U.date(s.d) + ' ' + U.time(s.start) + '–' + U.time(s.end), ok: '삭제', danger: true }).then(function (ok) { if (ok) { D.act.deleteShift(s.id); U.toast('근무를 삭제했어요', 'trash'); } }); };
      } });
  }
  function weekHoursBadge(h) { return h >= 15 ? '<span class="badge badge-blue" title="주 15시간 이상 — 주휴수당 대상">주휴</span>' : ''; }
  // A안 — 직원 × 요일 격자
  function schedA(page) {
    var c = weekCtx();
    var pend = {}; D.db().leaves.forEach(function (l) { if (l.status === '승인 대기' && l.storeId === c.sid) pend[l.staffId + '-' + l.d] = l; });
    var dayH = []; for (var i = 0; i < 7; i++) dayH.push(c.shifts.filter(function (s) { return s.d === c.mon + i && !(s.leave && s.leave.days >= 1); }).reduce(function (a, s) { return a + D.shiftHours(s); }, 0));
    var weekH = dayH.reduce(function (a, b) { return a + b; }, 0);
    var head = '<tr><th class="sg-who">직원 · 주간 시간</th>' + DAYS.split('').map(function (d, i) { var dd = c.mon + i; return '<th class="sg-day' + (dd === D.TODAY ? ' is-today' : '') + '">' + d + ' ' + U.md(dd).slice(3) + (dd === D.TODAY ? ' 오늘' : '') + '<div class="cap">' + (c.closed(dd) ? '휴무일' : c.perDay[i] + '명') + '</div></th>'; }).join('') + '</tr>';
    var body = c.staff.map(function (p) {
      return '<tr><td class="sg-who"><div class="cell-person">' + U.avatar(p, 32) + '<div><span class="t-name">' + esc(p.name) + '</span><div class="t-sub sg-h">' + U.hours(c.hours[p.id]) + weekHoursBadge(c.hours[p.id]) + '</div></div></div></td>' + DAYS.split('').map(function (d, i) {
        var dd = c.mon + i; var list = c.by[p.id + '-' + dd] || []; var pl = pend[p.id + '-' + dd];
        if (c.closed(dd)) return '<td class="sg-closed"></td>';
        return '<td class="sg-cell">' + list.map(function (s) {
          var lv = s.leave && s.leave.days >= 1;
          if (lv) return '<button type="button" class="sblk is-leave" data-shift="' + s.id + '" aria-label="' + esc(p.name) + ' ' + U.md(dd) + ' 휴가">' + '<b>' + ic('leave', 'ico-16') + '휴가</b><span>' + esc(s.leave.kind) + ' · 승인</span></button>';
          return '<button type="button" class="sblk" data-shift="' + s.id + '"><b>' + U.time(s.start) + '–' + U.time(s.end) + '</b><span>' + s.pos + (s.brk ? ' · 휴게 ' + s.brk + '분' : '') + (s.leave ? ' · ' + esc(s.leave.kind) : '') + '</span>' + (pl ? '<span class="sb-pend">휴가 신청 · 승인 대기</span>' : '') + '</button>';
        }).join('') + (list.length ? '' : (pl ? '<div class="sb-pend-only">휴가 신청 · 승인 대기</div>' : '') + '<button type="button" class="sadd" data-addshift data-staff="' + p.id + '" data-day="' + dd + '" aria-label="' + esc(p.name) + ' ' + U.md(dd) + ' 근무 추가">' + ic('plus', 'ico-20') + '</button>') + '</td>';
      }).join('') + '</tr>';
    }).join('');
    var foot = c.staff.length ? '<tfoot><tr><td class="sg-who"><b>합계</b><div class="t-sub">' + U.hours(weekH) + '</div></td>' + dayH.map(function (h, i) { return '<td class="sg-sum">' + (c.closed(c.mon + i) ? '—' : U.hours(h)) + '</td>'; }).join('') + '</tr></tfoot>' : '';
    page.innerHTML = schedHead(c) +
      '<p class="small muted" style="margin:0 0 8px">빈 칸을 누르면 근무를 넣어요 · 주 15시간 이상이면 \'주휴\' 표시 · 승인된 휴가는 그날 \'휴가\'로 보여요</p><div class="sgrid-outer"><div class="sgrid-wrap"><table class="sgrid"><thead>' + head + '</thead><tbody>' + (body || '<tr><td colspan="8"><div class="empty">' + ic('users') + '이 매장에 직원이 없어요</div></td></tr>') + '</tbody>' + foot + '</table></div></div>';
    var wrap = page.querySelector('.sgrid-wrap'), outer = page.querySelector('.sgrid-outer');
    var edge = function () { outer.classList.toggle('more-right', wrap.scrollLeft + wrap.clientWidth < wrap.scrollWidth - 2); outer.classList.toggle('more-left', wrap.scrollLeft > 2); };
    wrap.addEventListener('scroll', edge, { passive: true }); edge();
    bindSched(page, c);
  }
  S.schedule = schedA;

  /* ================= 매입 ================= */
  var PUR_PERIODS = { all: ['전체 기간', 0, 99999], week: ['이번 주', D.TODAY - D.monIdx(D.TODAY), D.TODAY], lastweek: ['지난주', D.TODAY - D.monIdx(D.TODAY) - 7, D.TODAY - D.monIdx(D.TODAY) - 1] };
  function purList() {
    var st = A.state('purchases', { tab: '전체', page: 1, sel: null, store: '', sup: '', period: 'all', q: '' });
    var db = D.db(); var ids = D.storeIds(A.org());
    if (st.store && ids.indexOf(st.store) < 0) st.store = '';
    var scope = db.purchases.filter(function (p) { return ids.indexOf(p.storeId) >= 0 && p.status !== '삭제'; });
    var sups = {}; scope.forEach(function (p) { if (!st.store || p.storeId === st.store) { var nm = supName(p); sups[nm] = 1; } });
    if (st.sup && !sups[st.sup]) st.sup = '';
    var pr = PUR_PERIODS[st.period] || PUR_PERIODS.all; var q = (st.q || '').trim();
    var all = scope.filter(function (p) {
      if (st.store && p.storeId !== st.store) return false;
      if (st.sup && supName(p) !== st.sup) return false;
      if (p.d < pr[1] || p.d > pr[2]) return false;
      if (q && (supName(p) + ' ' + p.id + ' ' + p.lines.map(function (l) { return itemName(l.itemId); }).join(' ')).indexOf(q) < 0) return false;
      return true;
    });
    var order = {}; db.stores.forEach(function (s, i) { order[s.id] = i; });
    all.sort(function (a, b) { return b.d - a.d || order[a.storeId] - order[b.storeId] || (a.id < b.id ? 1 : -1); });   // 주문일 최신순(입고 처리해도 행이 제자리에 남음)
    var cnt = { '전체': all.length, '입고 대기': 0, '입고 완료': 0 }; all.forEach(function (p) { cnt[p.status]++; });
    var list = all.filter(function (p) { return st.tab === '전체' || p.status === st.tab; });
    return { st: st, scope: scope, all: all, list: list, cnt: cnt, sups: Object.keys(sups).sort(), filtered: !!(st.store || st.sup || st.period !== 'all' || q) };
  }
  function kinds(p) { var m = {}; p.lines.forEach(function (l) { m[l.itemId] = 1; }); return Object.keys(m).length; }   // 서로 다른 품목 수
  function pTotal(p) { return p.lines.reduce(function (s, l) { return s + l.total; }, 0); }
  function supName(p) { return (D.db().idx.supplier[p.supplierId] || {}).name || '—'; }
  function itemName(id) { var it = D.db().idx.item[id]; return it ? it.name : id; }
  function purHead(ctx, extra) {
    var monthTotal = ctx.scope.filter(function (p) { return p.d >= D.DEC1; }).reduce(function (s, p) { return s + pTotal(p); }, 0);
    return A.head('purchases', '<button type="button" class="btn" data-csv>' + ic('download') + '엑셀 내려받기</button><button type="button" class="btn btn-primary" data-newpur>' + ic('plus') + '매입 등록</button>') +
      '<p class="small muted" style="margin:-8px 0 12px">' + esc(A.orgName()) + ' · 12월 매입 ' + U.n(ctx.scope.filter(function (p) { return p.d >= D.DEC1; }).length) + '건 ' + U.won(monthTotal) + '</p>' + (extra || '');
  }
  function statusTabs(ctx) {
    var st = ctx.st;
    var tabs = '<div class="subtabs" role="tablist">' + ['전체', '입고 대기', '입고 완료'].map(function (t) { return '<button type="button" class="tab ' + (t === st.tab ? 'is-on' : '') + '" role="tab" aria-selected="' + (t === st.tab) + '" data-ptab="' + t + '">' + t + '<span class="cnt">' + ctx.cnt[t] + '</span></button>'; }).join('') + '</div>';
    var f = '<div class="pur-filters" role="search" aria-label="매입 거르기">' +
      (A.org() === 'ALL' ? '<select class="select" data-pf="store" aria-label="매장"><option value="">전체 매장</option>' + A.stores().map(function (x) { return '<option value="' + x.id + '"' + (x.id === st.store ? ' selected' : '') + '>' + esc(x.short || x.name) + '</option>'; }).join('') + '</select>' : '') +
      '<select class="select" data-pf="sup" aria-label="거래처"><option value="">전체 거래처</option>' + ctx.sups.map(function (x) { return '<option' + (x === st.sup ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' +
      '<select class="select" data-pf="period" aria-label="기간">' + Object.keys(PUR_PERIODS).map(function (k) { return '<option value="' + k + '"' + (k === st.period ? ' selected' : '') + '>' + PUR_PERIODS[k][0] + '</option>'; }).join('') + '</select>' +
      '<label class="pur-q">' + ic('search', 'ico-20') + '<span class="sr-only">검색</span><input class="input" type="search" data-pf="q" placeholder="품목·거래처·전표" value="' + esc(st.q || '') + '"></label>' + '</div>';
    return '<div class="pur-bar">' + tabs + f + '</div>' + (ctx.filtered ? '<p class="small muted" style="margin:-4px 0 8px">거른 결과 ' + ctx.cnt['전체'] + '건 · <button type="button" class="btn-link" data-pclear>거르기 지우기</button></p>' : '');
  }
  function bindPur(page, ctx) {
    page.querySelectorAll('[data-ptab]').forEach(function (b) { b.onclick = function () { ctx.st.tab = b.getAttribute('data-ptab'); ctx.st.page = 1; ctx.st.sel = null; A.rerender(); }; });
    page.querySelectorAll('select[data-pf]').forEach(function (x) { x.onchange = function () { ctx.st[x.getAttribute('data-pf')] = x.value; ctx.st.page = 1; ctx.st.sel = null; A.rerender(); }; });
    var qi = page.querySelector('input[data-pf=q]'); if (qi) { var tmr = null; qi.oninput = function () { clearTimeout(tmr); tmr = setTimeout(function () { ctx.st.q = qi.value; ctx.st.page = 1; ctx.st.sel = null; A.rerender(); var n = document.querySelector('input[data-pf=q]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); }; }
    var pc = page.querySelector('[data-pclear]'); if (pc) pc.onclick = function () { ctx.st.store = ''; ctx.st.sup = ''; ctx.st.period = 'all'; ctx.st.q = ''; ctx.st.page = 1; A.rerender(); };
    U.bindPager(page, function (pg) { ctx.st.page = pg; A.rerender(); });
    page.querySelectorAll('[data-testid=receive]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); receiveModal(ctx.all.filter(function (p) { return p.id === b.getAttribute('data-pid'); })[0]); }; });
    page.querySelectorAll('[data-delpur]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); var p = ctx.all.filter(function (x) { return x.id === b.getAttribute('data-delpur'); })[0]; U.confirm({ title: p.id + ' 매입을 삭제할까요?', body: supName(p) + ' · ' + U.won(pTotal(p)) + ' · 입고 전이라 재고는 바뀌지 않아요.', ok: '삭제', danger: true }).then(function (ok) { if (ok) { D.act.deletePurchase(p.id); U.toast('매입을 삭제했어요', 'trash'); } }); }; });
    var cv = page.querySelector('[data-csv]'); if (cv) cv.onclick = function () { var rows = [['매입일', '전표', '매장', '거래처', '품목', '규격', '수량', '단가', '금액', '상태', '입고일']]; ctx.all.forEach(function (p) { p.lines.forEach(function (l) { rows.push([U.date(p.d), p.id, A.storeName(p.storeId), supName(p), itemName(l.itemId), l.spec, l.qty, l.unitPrice, l.total, p.status, p.receivedD != null ? U.date(p.receivedD) : '']); }); }); U.download('매입_' + A.iso(D.TODAY) + '.csv', rows); };
  }
  function receiveModal(p) {
    var recv = p.lines.map(function (l) { return l.qty; });
    U.modal({ title: p.id + ' 입고 확인', size: 'wide', body: '<p class="muted" style="margin:0 0 12px">' + esc(A.storeName(p.storeId)) + ' · ' + esc(supName(p)) + ' · ' + p.id + ' · ' + U.date(p.d) + ' 주문</p><table class="tbl"><thead><tr><th>품목</th><th>규격</th><th class="num">주문</th><th style="text-align:center">받은 수량</th><th class="num">재고 증가</th></tr></thead><tbody>' +
      p.lines.map(function (l, i) { var it = D.db().idx.item[l.itemId]; return '<tr><td class="t-name">' + esc(it.name) + '</td><td>' + esc(l.spec) + '</td><td class="num">' + l.qty + '</td><td style="text-align:center"><div class="stepper"><button type="button" data-rq="-1" data-i="' + i + '" aria-label="' + esc(it.name) + ' 하나 적게">' + ic('minus') + '</button><span class="sv" data-rv="' + i + '">' + l.qty + '</span><button type="button" data-rq="1" data-i="' + i + '" aria-label="' + esc(it.name) + ' 하나 더">' + ic('plus') + '</button></div></td><td class="num" data-inc="' + i + '">+' + U.qty(l.qty * l.amount, it.unit) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<div class="field" style="margin-top:16px"><div class="lbl">차이 사유(수량이 다를 때)</div><div class="chips">' + ['차이 없음', '일부 미입고', '파손·불량 반품'].map(function (r, i) { return '<button type="button" class="cchip" data-rr aria-pressed="' + (i === 0) + '">' + r + '</button>'; }).join('') + '</div></div>',
      foot: '<button class="btn" type="button" data-close>취소</button><button class="btn btn-primary" type="button" data-testid="confirm">입고 확정</button>',
      onMount: function (el, api) {
        el.querySelectorAll('[data-rq]').forEach(function (b) { b.onclick = function () { var i = +b.getAttribute('data-i'); var l = p.lines[i]; var it = D.db().idx.item[l.itemId]; recv[i] = Math.max(0, recv[i] + +b.getAttribute('data-rq')); el.querySelector('[data-rv="' + i + '"]').textContent = recv[i]; el.querySelector('[data-inc="' + i + '"]').textContent = '+' + U.qty(recv[i] * l.amount, it.unit); }; });
        el.querySelectorAll('[data-rr]').forEach(function (b) { b.onclick = function () { el.querySelectorAll('[data-rr]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }; });
        el.querySelector('[data-testid=confirm]').onclick = function () { api.close(); D.act.receivePurchase(p.id, recv); U.toast(p.id + ' 입고를 확정했어요 · 재고에 반영', 'box'); };
      } });
  }
  function pickStoreForNew() { var o = A.org(); return o === 'ALL' ? null : o; }
  /* 매입 등록: 표 행 입력 */
  function newPurchaseTable() {
    var stores = A.stores(); var sid = pickStoreForNew() || stores[0].id;
    var lines = [{ init: true }];
    var m = U.modal({ title: '매입 등록', size: 'xwide', body: '<div id="npbody"></div>', foot: '<button class="btn" type="button" data-close>취소</button><button class="btn btn-primary" type="button" data-save>저장</button>', onMount: function (el, api) {
      function sups() { return D.db().suppliers.filter(function (s) { return s.storeId === sid; }); }
      // 기본 거래처: 품목이 가장 많은 거래처(보통 식자재) — 한 품목뿐인 거래처면 행을 더할 수 없어서
      function mainSup() { var best = null, bn = -1; sups().forEach(function (sp) { var n = D.db().items.filter(function (it) { return it.storeId === sid && it.sup === sp.idx; }).length; if (n > bn) { bn = n; best = sp; } }); return best.id; }
      var supId = mainSup();
      function items() { var sp = D.db().idx.supplier[supId]; return D.db().items.filter(function (it) { return it.storeId === sid && it.sup === sp.idx; }); }
      function draw() {
        var its = items();
        lines.forEach(function (l, i) { var x = l.itemId && D.db().idx.item[l.itemId]; if (l.itemId && (!x || x.sup !== D.db().idx.supplier[supId].idx || x.storeId !== sid)) l.itemId = null; if (!l.itemId && l.init && i === 0) { l.itemId = its[0].id; l.spec = 0; l.qty = its[0].moq; } });
        var used = lines.map(function (l) { return l.itemId; }).filter(Boolean); var canAdd = its.some(function (x) { return used.indexOf(x.id) < 0; });
        var total = 0;
        el.querySelector('#npbody').innerHTML = '<div class="grid3"><div class="field"><label for="nps">매장</label><select class="select" id="nps" ' + (pickStoreForNew() ? 'disabled' : '') + '>' + stores.map(function (s) { return '<option value="' + s.id + '"' + (s.id === sid ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></div><div class="field"><label for="npp">거래처</label><select class="select" id="npp">' + sups().map(function (s) { return '<option value="' + s.id + '"' + (s.id === supId ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></div><div class="field"><label for="npd">입고 예정일</label>' + A.dateSel('id="npd"', D.TODAY + 1, D.TODAY, D.TODAY + 14) + '</div></div>' +
          '<table class="tbl resp nl" style="margin-top:16px"><thead><tr><th>품목</th><th>규격</th><th style="text-align:center">수량</th><th class="num">단가</th><th class="num">금액</th><th><span class="sr-only">삭제</span></th></tr></thead><tbody>' + lines.map(function (l, i) {
            var it = l.itemId ? D.db().idx.item[l.itemId] : null;
            if (!it) return '<tr class="nl-empty"><td class="lead"><span class="nl-no">품목 ' + (i + 1) + '</span><select class="select nl-item" data-li="' + i + '" aria-label="품목 ' + (i + 1) + '"><option value="">품목 선택</option>' + its.map(function (x) { var u = used.indexOf(x.id) >= 0; return '<option value="' + x.id + '"' + (u ? ' disabled' : '') + '>' + esc(x.name) + (u ? ' (이미 담음)' : '') + '</option>'; }).join('') + '</select></td><td data-label="규격" class="muted">품목을 고르면 규격이 나와요</td><td data-label="수량"></td><td class="num" data-label="단가">—</td><td class="num" data-label="금액">—</td><td><button type="button" class="icon-btn" data-ld="' + i + '" aria-label="행 삭제" ' + (lines.length === 1 ? 'disabled' : '') + '>' + ic('trash', 'ico-20') + '</button></td></tr>';
            var sp = it.specs[l.spec] || it.specs[0]; var amt = sp.price * l.qty; total += amt;
            return '<tr><td class="lead"><span class="nl-no">품목 ' + (i + 1) + '</span><select class="select nl-item" data-li="' + i + '" aria-label="품목 ' + (i + 1) + '">' + its.map(function (x) { var u = x.id !== l.itemId && used.indexOf(x.id) >= 0; return '<option value="' + x.id + '"' + (x.id === l.itemId ? ' selected' : '') + (u ? ' disabled' : '') + '>' + esc(x.name) + (u ? ' (이미 담음)' : '') + '</option>'; }).join('') + '</select></td><td data-label="규격"><select class="select" data-ls="' + i + '" aria-label="규격" style="min-width:150px">' + it.specs.map(function (s, k) { return '<option value="' + k + '"' + (k === l.spec ? ' selected' : '') + '>' + esc(s.label) + ' · ' + it.unit + '당 ' + U.n(Math.round(s.price / s.amount)) + '원</option>'; }).join('') + '</select></td><td data-label="수량" style="text-align:center"><div class="stepper"><button type="button" data-lq="-1" data-i="' + i + '" aria-label="수량 줄이기">' + ic('minus') + '</button><span class="sv">' + l.qty + '</span><button type="button" data-lq="1" data-i="' + i + '" aria-label="수량 늘리기">' + ic('plus') + '</button></div>' + (it.moq > 1 ? '<div class="cap">' + it.moq + '개 단위로 주문해요</div>' : '') + '</td><td class="num" data-label="단가">' + U.won(sp.price) + '</td><td class="num" data-label="금액"><b>' + U.won(amt) + '</b></td><td><button type="button" class="icon-btn" data-ld="' + i + '" aria-label="행 삭제" ' + (lines.length === 1 ? 'disabled' : '') + '>' + ic('trash', 'ico-20') + '</button></td></tr>';
          }).join('') + '</tbody></table><div class="row np-sum" style="justify-content:space-between;margin-top:12px"><button type="button" class="btn" data-addline ' + (canAdd ? '' : 'disabled') + '>' + ic('plus') + (canAdd ? '품목 행 추가' : '이 거래처 품목을 모두 담았어요') + '</button><span style="font-size:17px">합계 <b style="font-size:24px" class="tnum">' + U.won(total) + '</b></span></div><div class="err" data-nperr></div>';
        el.querySelector('#nps').onchange = function (e) { sid = e.target.value; supId = mainSup(); draw(); };
        el.querySelector('#npp').onchange = function (e) { supId = e.target.value; draw(); };
        el.querySelectorAll('[data-li]').forEach(function (s) { s.onchange = function () { var l = lines[+s.getAttribute('data-li')]; l.itemId = s.value || null; l.spec = 0; l.qty = s.value ? D.db().idx.item[s.value].moq : 0; draw(); }; });
        el.querySelectorAll('[data-ls]').forEach(function (s) { s.onchange = function () { lines[+s.getAttribute('data-ls')].spec = +s.value; draw(); }; });
        el.querySelectorAll('[data-lq]').forEach(function (b) { b.onclick = function () { var l = lines[+b.getAttribute('data-i')]; var it = D.db().idx.item[l.itemId]; l.qty = Math.max(it.moq, l.qty + it.moq * +b.getAttribute('data-lq')); draw(); }; });
        el.querySelectorAll('[data-ld]').forEach(function (b) { b.onclick = function () { lines.splice(+b.getAttribute('data-ld'), 1); draw(); }; });
        el.querySelector('[data-addline]').onclick = function () { if (!canAdd) return; lines.push({ itemId: null }); draw(); var sels = el.querySelectorAll('[data-li]'); sels[sels.length - 1].focus(); };
      }
      draw();
      el.querySelector('[data-save]').onclick = function () {
        var due = A.fromIso(el.querySelector('#npd').value);
        if (lines.some(function (l) { return !l.itemId; })) { el.querySelector('[data-nperr]').innerHTML = ic('alert') + '품목을 고르지 않은 행이 있어요. 고르거나 행을 지워 주세요'; var f = el.querySelector('.nl-empty select'); if (f) f.focus(); return; }
        var ls = lines.map(function (l) { var it = D.db().idx.item[l.itemId]; var sp = it.specs[l.spec]; return { itemId: it.id, spec: sp.label, amount: sp.amount, qty: l.qty, unitPrice: sp.price, total: sp.price * l.qty }; });
        api.close(); savePurchase(sid, supId, ls, due);
      };
    } });
  }
  function savePurchase(sid, supId, lines, due) {
    var p = D.act.addPurchase({ storeId: sid, supplierId: supId, lines: lines, due: due, memo: '' });
    var st = A.state('purchases', {}); st.tab = '입고 대기'; st.page = 1; st.sel = p.id;
    U.toast(p.id + ' 매입을 등록했어요 · 입고 대기');
  }
  // 매입 — 표 + 오른쪽 상세(휴대폰: 아래에서 올라오는 시트) + 표 행 입력 창
  function detailHtml(sel) {
    return '<dl class="dl" style="grid-template-columns:88px 1fr;margin-bottom:12px"><dt>매장</dt><dd>' + esc(A.storeName(sel.storeId)) + '</dd><dt>매입일</dt><dd>' + U.date(sel.d) + '</dd><dt>' + (sel.status === '입고 완료' ? '입고일' : '입고 예정') + '</dt><dd>' + U.date(sel.status === '입고 완료' ? sel.receivedD : sel.due) + '</dd></dl>' +
      sel.lines.map(function (l) { var it = D.db().idx.item[l.itemId]; return '<div class="ditem"><div><b>' + esc(it.name) + '</b><div class="small muted">' + esc(l.spec) + ' × ' + l.qty + ' · ' + U.won(l.unitPrice) + '</div></div><span class="tnum">' + U.won(l.total) + '</span></div>'; }).join('') +
      '<div class="row" style="justify-content:space-between;margin-top:12px"><span>합계</span><b style="font-size:20px" class="tnum">' + U.won(pTotal(sel)) + '</b></div>';
  }
  function actsHtml(sel) { return sel.status === '입고 대기' ? '<button type="button" class="btn btn-danger" data-delpur="' + sel.id + '">삭제</button><button type="button" class="btn btn-primary" data-testid="receive" data-pid="' + sel.id + '">입고 확인</button>' : '<a class="btn btn-white btn-block" href="#/stock">재고 이동 기록 보기</a>'; }
  function isPhone() { return matchMedia('(max-width: 760px)').matches; }
  function purA(page) {
    var ctx = purList(); var st = ctx.st; var per = 10;
    var pages = Math.max(1, Math.ceil(ctx.list.length / per)); if (st.page > pages) st.page = pages;
    if (!st.sel || !ctx.list.some(function (p) { return p.id === st.sel; })) st.sel = ctx.list[0] ? ctx.list[0].id : null;
    var sel = ctx.list.filter(function (p) { return p.id === st.sel; })[0];
    page.innerHTML = purHead(ctx) + statusTabs(ctx) + '<div class="split"><div>' + (ctx.list.length ? '<table class="tbl resp pur-tbl"><thead><tr><th>전표</th><th>거래처</th><th class="num">품목</th><th class="num">합계</th><th>상태</th><th><span class="sr-only">처리</span></th></tr></thead><tbody>' +
      ctx.list.slice((st.page - 1) * per, st.page * per).map(function (p) {
        return '<tr class="is-click" tabindex="0" data-testid="purchase-row" data-purchase-id="' + p.id + '" data-status="' + p.status + '" aria-selected="' + (p.id === st.sel) + '"><td class="lead"><span class="t-name">' + U.date(p.d) + '</span><div class="t-sub">' + p.id + (A.org() === 'ALL' ? ' · ' + esc(A.storeName(p.storeId)) : '') + '</div></td><td data-label="거래처" class="nw">' + esc(supName(p)) + '</td><td data-label="품목" class="num">' + kinds(p) + '종</td><td data-label="합계" class="num"><b>' + U.won(pTotal(p)) + '</b></td><td data-label="상태"><span class="pst">' + A.statusBadge(p.status) + '<span class="pdue">' + (p.status === '입고 완료' ? U.md(p.receivedD) + ' 입고' : U.md(p.due) + ' 입고 예정') + '</span></span></td><td class="pact">' + (p.status === '입고 대기' ? '<button type="button" class="btn btn-soft" data-testid="receive" data-pid="' + p.id + '">입고 확인</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>' + U.pager(ctx.list.length, st.page, per) : '<div class="empty">' + ic('truck') + (ctx.filtered ? '조건에 맞는 매입이 없어요' : '이 상태의 매입이 없어요') + '<button type="button" class="btn" ' + (ctx.filtered ? 'data-pclear' : 'data-ptab="전체"') + '>' + (ctx.filtered ? '거르기 지우기' : '전체 보기') + '</button></div>') + '</div>' +
      (sel ? '<aside class="panel pur-panel" aria-label="매입 상세"><div class="p-head" style="justify-content:space-between"><div><h2>' + esc(supName(sel)) + '</h2><span class="small muted">' + sel.id + '</span></div>' + A.statusBadge(sel.status) + '</div>' + detailHtml(sel) + '<div class="p-acts">' + actsHtml(sel) + '</div></aside>' : '<div></div>') + '</div>';
    bindPur(page, ctx);
    page.querySelectorAll('tr[data-purchase-id]').forEach(function (tr) {
      var f = function () {
        var id = tr.getAttribute('data-purchase-id'); st.sel = id;
        if (!isPhone()) { A.rerender(); return; }
        var p = ctx.list.filter(function (x) { return x.id === id; })[0];
        U.modal({ title: supName(p) + ' · ' + p.id, body: '<div style="margin-bottom:8px">' + A.statusBadge(p.status) + '</div>' + detailHtml(p), foot: actsHtml(p), onMount: function (el, api) { bindPur(el, ctx); el.querySelectorAll('[data-testid=receive],[data-delpur]').forEach(function (b) { var h = b.onclick; b.onclick = function (e) { api.close(); h(e); }; }); } });
      };
      tr.onclick = f; tr.onkeydown = function (e) { if (e.key === 'Enter') f(); };
    });
    page.querySelector('[data-newpur]').onclick = newPurchaseTable;
  }
  S.purchases = purA;

  A.start();
})();
