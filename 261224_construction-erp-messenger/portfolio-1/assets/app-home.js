/* 홈(모드별 4종, 공사담당 홈 a·b·c안) · 결재·문서함 · 문서 상세 */
(function (root) {
  'use strict';
  var App = root.App, Calc = Moru.Calc, Fmt = Moru.Fmt, esc = Fmt.esc, A = App.actions;

  function counts(uid) {
    var c = Calc.docCounts(App.S, uid);
    var it = [['approve', '승인할'], ['ref', '참조'], ['reject', '반려'], ['recv', '수신']];
    return '<div class="counts">' + it.map(function (x) {
      return '<a href="#/docs?tab=' + x[0] + '" aria-label="' + x[1] + ' ' + c[x[0]] + '건"><b data-count="' + x[0] + '"' + (x[0] === 'approve' && c.approve ? ' class="hot"' : '') + '>' + c[x[0]] + '</b><span>' + x[1] + '</span></a>';
    }).join('') + '</div>';
  }
  App.counts = counts;
  function evCls(c) { return c.projectId ? 'c-' + c.projectId : 'c-d'; }
  function schedRows(list, empty) {
    if (!list.length) return '<div class="empty">' + (empty || '오늘 일정이 없습니다') + '</div>';
    var now = Fmt.nowIso().slice(11, 16);
    return list.map(function (c) {
      var p = c.projectId ? Calc.project(App.S, c.projectId) : null;
      return '<a class="sched-row' + (c.end < now ? ' past' : '') + '" href="#/schedule?d=' + c.date + '"><span class="time">' + c.time + '</span><span class="ev ' + evCls(c) + '"><b>' + esc(c.title) + '</b><span>' + esc(c.place) + (p ? ' · ' + esc(p.short) : '') + '</span></span>' + icon('right', 20, 'chev') + '</a>';
    }).join('');
  }
  App.schedRows = schedRows;
  function todayTrades(p) {
    var t = Fmt.todayKey();
    return p.trades.filter(function (x) { return x.start.slice(0, 10) <= t && x.end.slice(0, 10) >= t; });
  }
  function tradeTag(t) {
    if (t.progress >= 100) return App.statusTag('완료');
    if (Calc.isDelayed(t)) return App.statusTag('지연');
    if (Calc.planned(t) === 0) return App.statusTag('예정');
    return App.statusTag('진행 중');
  }
  App.tradeTag = tradeTag;
  function tradeRows(p) {
    var list = todayTrades(p);
    return list.map(function (t) {
      return '<a class="row one" href="#/project/' + p.id + '"><span class="t" style="flex:none;width:84px">' + esc(t.name) + '</span><span class="prog-line" style="flex:1"><span class="bar"><i style="width:' + t.progress + '%' + (Calc.isDelayed(t) ? ';background:#C9372C' : '') + '"></i></span><b>' + t.progress + '%</b></span>' + tradeTag(t) + '</a>';
    }).join('');
  }
  function shortcuts(list) {
    return '<div class="shortcuts">' + list.map(function (s) { return '<a href="' + s[0] + '">' + icon(s[1], 26) + '<span>' + s[2] + '</span></a>'; }).join('') + '</div>';
  }
  var SC = [['#/log/new?p=p1', 'log', '현장일지'], ['#/workers?p=p1', 'worker', '일용직관리'], ['#/expense/new?p=p1', 'won', '현장공사비'], ['#/photos/new?p=p1', 'photoAdd', '사진 등록']];
  function myProject(me) { return Calc.projectsOf(App.S, me.companyId).filter(function (p) { return p.owner === me.id && p.status === '진행 중'; })[0] || Calc.projectsOf(App.S, me.companyId).filter(function (p) { return p.status === '진행 중'; })[0]; }
  function scFor(p) { return SC.map(function (s) { return [s[0].replace('p=p1', 'p=' + p.id), s[1], s[2]]; }); }
  function dPlus(p) { return Fmt.diffDays(p.start, Fmt.todayKey()); }
  function dLeft(p) { return Fmt.diffDays(Fmt.todayKey(), p.end); }

  /* ---------- 공사담당 홈 ---------- */
  function siteHome(me) {
    var p = myProject(me), att = Calc.attendance(App.S, p.id), sc = Calc.todaySchedules(App.S, me.id), tt = todayTrades(p);
    return '<div class="band">내 공사</div>' +
      '<a class="summary" href="#/project/' + p.id + '"><span class="l1"><span class="t">' + esc(p.name) + '</span>' + (Calc.delays(p) ? App.statusTag('지연') : App.statusTag('진행 중')) + '</span>' +
      '<span class="m" style="display:block">착공 D+' + dPlus(p) + ' · 준공까지 ' + dLeft(p) + '일 · ' + esc(App.ufull(p.owner)) + '</span>' +
      '<span class="kpis"><span class="kpi"><b data-kpi="progress">' + Fmt.pct(Calc.progress(p)) + '</b><span>공정률</span></span><span class="kpi"><b data-kpi="margin">' + Fmt.pct(Calc.margin(App.S, p)) + '</b><span>예상이익률</span></span><span class="kpi"><b>' + Calc.delays(p) + '</b><span>지연 공종</span></span></span>' +
      '<span class="bar" style="display:block"><i style="width:' + Calc.progress(p) + '%"></i></span></a>' +
      shortcuts(scFor(p)) +
      '<a class="row one" href="#/workers?p=' + p.id + '">' + icon('worker') + '<span class="t">오늘 출역</span><span class="val">금일 <b data-att="today-total">' + att.today + '</b>명 · 누계 <b data-att="cum-total">' + att.cum + '</b>명</span>' + icon('right', 20, 'chev') + '</a>' +
      '<div class="gap"></div><div class="band">결재·문서함</div>' + counts(me.id) +
      '<div class="gap"></div><div class="band">오늘 일정 ' + sc.length + '</div>' + schedRows(sc) +
      '<div class="gap"></div><div class="band">오늘 공정 ' + tt.length + '</div>' + tradeRows(p);
  }
  /* ---------- 본사공사관리 · 본사일반 · 설계관리자 홈(a안 문법) ---------- */
  function hqPmHome(me) {
    var ps = Calc.projectsOf(App.S, me.companyId).filter(function (p) { return p.status === '진행 중'; });
    var adj = App.S.adjustments.filter(function (a) { return ps.some(function (p) { return p.id === a.projectId; }); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var sc = Calc.todaySchedules(App.S, me.id);
    return '<div class="band">결재·문서함</div>' + counts(me.id) +
      '<div class="band">공사 현황 ' + ps.length + '</div>' + ps.map(function (p) {
        return '<a class="row two" href="#/project/' + p.id + '" data-project="' + p.id + '"><span class="l1"><span class="t">' + esc(p.name) + '</span><span class="tm">준공까지 ' + dLeft(p) + '일</span></span>' +
          '<span class="l2"><span class="s">공정률 <b data-kpi="progress">' + Fmt.pct(Calc.progress(p)) + '</b> · 예상이익률 <b data-kpi="margin">' + Fmt.pct(Calc.margin(App.S, p)) + '</b></span>' + (Calc.delays(p) ? '<span class="tag red">지연 ' + Calc.delays(p) + '</span>' : App.statusTag('진행 중')) + '</span></a>';
      }).join('') +
      '<div class="band">최근 실행조정</div>' + adj.map(adjRow).join('') +
      '<div class="band">오늘 일정 ' + sc.length + '</div>' + schedRows(sc);
  }
  function adjRow(a) {
    var p = Calc.project(App.S, a.projectId), st = Calc.adjStatus(App.S, a), d = a.after - a.before;
    var tag = st === '승인 완료' ? App.statusTag('승인 완료') : st === '반려' ? App.statusTag('반려') : App.statusTag('품의 중');
    return '<a class="row task" href="#/doc/' + a.docId + '"><span class="l1"><span class="t">' + esc(p.short + ' ' + a.trade) + '</span><span class="tm">' + Fmt.when(a.at) + '</span></span>' +
      '<span class="l2">' + tag + '<span class="s tnum">' + Fmt.num(a.before) + ' → ' + Fmt.num(a.after) + '</span><span class="rs tnum" style="color:' + (d > 0 ? '#C9372C' : '#2F7D22') + '">' + (d > 0 ? '▲ +' : '▼ −') + Fmt.num(Math.abs(d)) + '</span></span>' +
      '<span class="l3"><span class="m">' + esc(a.reason) + '</span></span></a>';
  }
  App.adjRow = adjRow;
  function hqGenHome(me) {
    var sc = Calc.todaySchedules(App.S, me.id);
    var adv = App.S.advances.filter(function (v) { return Calc.advBalance(v) > 0 && Calc.user(App.S, v.user).companyId === me.companyId; });
    var room = App.S.rooms.filter(function (r) { return r.kind === 'dept' && r.members.indexOf(me.id) >= 0; })[0];
    var msgs = room ? App.S.messages.filter(function (m) { return m.room === room.id; }).slice(-3).reverse() : [];
    return '<div class="band">결재·문서함</div>' + counts(me.id) +
      '<div class="band">오늘 일정 ' + sc.length + '</div>' + schedRows(sc) +
      '<div class="band">가지급금 정산 대기 ' + adv.length + '</div>' + adv.map(function (v) {
        var p = Calc.project(App.S, v.projectId);
        return '<a class="row two" href="#/project/' + v.projectId + '?tab=cost"><span class="l1"><span class="t">' + esc(App.ufull(v.user)) + ' · ' + esc(p.short) + '</span><span class="tm">' + Fmt.when(v.at) + '</span></span><span class="l2"><span class="s tnum">지급 ' + Fmt.won(v.amount) + ' · 잔액 ' + Fmt.won(Calc.advBalance(v)) + '</span></span></a>';
      }).join('') +
      (room ? '<div class="band">' + esc(room.name) + ' 최근 대화</div>' + msgs.map(function (m) {
        return '<a class="row two' + (m.readBy.indexOf(me.id) < 0 && m.from !== me.id ? ' unread' : '') + '" href="#/room/' + room.id + '"><span class="l1"><span class="t">' + esc(App.uname(m.from)) + '</span><span class="tm">' + Fmt.when(m.at) + '</span></span><span class="l2"><span class="s">' + esc(m.text || (m.file && m.file.name) || '') + '</span></span></a>';
      }).join('') : '');
  }
  function designHome(me) {
    var ds = App.S.designs.filter(function (d) { return d.owner === me.id; });
    var rv = App.S.reviews.filter(function (r) { return r.status === '검토 요청' && ds.some(function (d) { return d.id === r.designId; }); });
    var ch = App.S.designChanges.filter(function (x) { return ds.some(function (d) { return d.id === x.designId; }); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 2);
    var sc = App.S.schedules.filter(function (c) { return c.design && c.who.indexOf(me.id) >= 0 && c.date >= Fmt.todayKey(); }).sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });
    if (!ds.length) return '<div class="empty">담당 설계가 없습니다</div>';
    return '<div class="band">담당 설계 진행률</div>' + ds.map(function (d) {
      var pr = Calc.designProgress(d), done = d.drawings.filter(function (x) { return x.status === '완료'; }).length;
      return '<a class="row two" href="#/design/' + d.id + '" data-design="' + d.id + '"><span class="l1"><span class="t">' + esc(d.title) + '</span><span class="tm">마감 ' + Fmt.md(d.due) + '</span></span><span class="l2"><span class="prog-line" style="flex:1"><span class="bar"><i style="width:' + pr + '%"></i></span><b data-kpi="design">' + Math.round(pr) + '%</b></span><span class="rm">도면 ' + done + '/' + d.drawings.length + '</span></span></a>';
    }).join('') +
      '<div class="band">검토 요청 <span data-count="review">' + rv.length + '</span></div>' + (rv.length ? rv.map(function (r) {
        return '<a class="row task unread" href="#/review/' + r.id + '"><span class="udot"></span><span class="l1"><span class="t">' + esc(r.title) + '</span><span class="tm">' + Fmt.when(r.at) + '</span></span><span class="l2">' + App.statusTag(r.due < Fmt.todayKey() ? '기한 지남' : '검토 요청') + '<span class="s">' + esc(r.drawing) + '</span></span><span class="l3"><span class="m">' + esc(App.ufull(r.from)) + ' · 기한 ' + (r.due === Fmt.todayKey() ? '오늘' : Fmt.md(r.due)) + '</span></span></a>';
      }).join('') : '<div class="empty">검토할 요청이 없습니다</div>') +
      '<div class="band">설계변경</div>' + ch.map(function (x) {
        return '<a class="row two" href="#/design/' + x.designId + '?tab=changes"><span class="l1"><span class="t">' + esc(x.title) + '</span><span class="tm">' + Fmt.when(x.at) + '</span></span><span class="l2">' + App.statusTag(x.status) + '<span class="s">' + esc(App.ufull(x.by)) + '</span></span></a>';
      }).join('') +
      '<div class="band">설계 일정</div>' + sc.map(function (c) {
        return '<a class="sched-row" href="#/schedule?d=' + c.date + '"><span class="time">' + Fmt.md(c.date) + '</span><span class="ev ' + evCls(c) + '"><b>' + esc(c.title) + '</b><span>' + c.time + ' · ' + esc(c.place) + '</span></span>' + icon('right', 20, 'chev') + '</a>';
      }).join('');
  }

  App.route(/^\/?$/, function () {
    var me = App.me(), m = App.S.session.mode, body;
    if (m === 'site') body = siteHome(me);
    else if (m === 'hq-pm') body = hqPmHome(me);
    else if (m === 'hq-general') body = hqGenHome(me);
    else body = designHome(me);
    return { bar: App.bar({ title: '홈', hideTitle: true }), body: '<div data-home="' + m + '">' + body + '</div>', tab: 'home', title: '홈' };
  });

  /* ---------- 결재·문서함 ---------- */
  var TABS = [['approve', '승인할'], ['ref', '참조'], ['reject', '반려'], ['recv', '수신']];
  function docRow(d, me, tab) {
    var unread = (tab === 'ref' && d.refs.some(function (r) { return r.u === me.id && !r.checked; })) || (tab === 'recv' && d.recv.some(function (r) { return r.u === me.id && !r.opened; }));
    var drafter = Calc.user(App.S, d.drafter), place = d.projectId ? Calc.project(App.S, d.projectId).short + ' 현장' : App.S.depts.filter(function (x) { return x.id === d.deptId; })[0].name;
    return '<a class="row doc' + (unread ? ' unread' : '') + '" href="#/doc/' + d.id + '" data-row="doc" data-doc-id="' + d.id + '">' + (unread ? '<span class="udot" aria-label="새 문서"></span>' : '') +
      '<span class="l1"><span class="t">' + esc(d.title) + '</span><span class="tm">' + Fmt.when(d.at) + '</span></span>' +
      '<span class="l2"><span class="s">' + esc(d.kind) + '</span><span class="rs">' + esc(place) + '</span></span>' +
      '<span class="l3"><span class="m">' + esc(drafter.name + ' ' + drafter.title) + '</span><span class="rm">' + (d.attach.length ? icon('clip', 18) + '<span class="sr">첨부 ' + d.attach.length + '</span>' : '') + App.statusTag(d.status) + '</span></span></a>';
  }
  App.route(/^\/docs$/, function (r) {
    var me = App.me(), tab = r.q.get('tab') || 'approve', lists = Calc.docLists(App.S, me.id), c = Calc.docCounts(App.S, me.id);
    var list = lists[tab] || [];
    var empty = { approve: '승인할 문서가 없습니다', ref: '참조 문서가 없습니다', reject: '반려된 문서가 없습니다', recv: '수신 문서가 없습니다' }[tab];
    var first = !App.mem.docsLoaded; App.mem.docsLoaded = true;
    var body = first ? '<div class="skel" id="docs-skel"><i></i><i></i><i></i></div><div id="docs-list" hidden>' : '<div id="docs-list">';
    body += (list.length ? list.map(function (d) { return docRow(d, me, tab); }).join('') : '<div class="empty">' + empty + '</div>') + '</div>';
    body += '<div class="syncline" id="docs-sync">' + (first ? '' : 'ERP 동기화 ' + (App.mem.syncAt || Fmt.nowIso().slice(11, 16))) + '</div>';
    return {
      bar: App.bar({ title: '결재·문서함', right: '<a class="avatar-btn" href="#/settings" aria-label="내 계정">' + App.av(me, 32) + '</a>' }) + App.tabs(TABS.map(function (t) { return [t[0], t[1], c[t[0]]]; }), tab, '#/docs?tab='),
      body: body, tab: 'home', title: '결재·문서함',
      after: first ? function () { setTimeout(function () { var s = document.getElementById('docs-skel'), l = document.getElementById('docs-list'); if (s) s.remove(); if (l) l.hidden = false; App.mem.syncAt = Fmt.nowIso().slice(11, 16); var y = document.getElementById('docs-sync'); if (y) y.textContent = 'ERP 동기화 ' + App.mem.syncAt; }, 400); } : null
    };
  });

  /* ---------- 문서 상세 ---------- */
  function lineSteps(d) {
    var steps = d.line.map(function (l) {
      var st = l.kind === 'draft' ? '기안' : l.st === 'approved' ? '승인' : l.st === 'rejected' ? '반려' : l.st === 'wait' ? '대기' : '예정';
      var tag = l.kind === 'draft' ? '<span class="tag">기안</span>' : App.statusTag(st === '대기' ? '대기' : st === '승인' ? '승인 완료' : st);
      return '<div class="st">' + App.av(Calc.user(App.S, l.u), 40) + '<b>' + esc(App.uname(l.u)) + '</b><span>' + (l.at ? Fmt.when(l.at) : '&nbsp;') + '</span>' + tag + '</div>';
    });
    d.recv.forEach(function (r) { steps.push('<div class="st">' + App.av(Calc.user(App.S, r.u), 40) + '<b>' + esc(App.uname(r.u)) + '</b><span>' + (r.opened ? '열람' : '&nbsp;') + '</span><span class="tag">수신</span></div>'); });
    d.refs.forEach(function (r) { steps.push('<div class="st">' + App.av(Calc.user(App.S, r.u), 40) + '<b>' + esc(App.uname(r.u)) + '</b><span>' + (r.checked ? '확인' : '&nbsp;') + '</span><span class="tag">참조</span></div>'); });
    return '<div class="steps" aria-label="결재선">' + steps.join('') + '</div>';
  }
  App.expenseTable = function (e) {
    var sup = Calc.expenseSupply(e), vat = Calc.expenseVat(e);
    return '<table class="tbl"><thead><tr><th>품목</th><th>단가</th><th>수량</th><th>금액</th></tr></thead><tbody>' + e.lines.map(function (l) {
      return '<tr><td>' + esc(l.item) + '</td><td>' + Fmt.num(l.price) + '</td><td>' + l.qty + (l.unit ? '<small>' + esc(l.unit) + '</small>' : '') + '</td><td>' + Fmt.num(l.price * l.qty) + '</td></tr>';
    }).join('') + '</tbody><tfoot><tr><td colspan="3">공급가</td><td>' + Fmt.num(sup) + '</td></tr><tr><td colspan="3">부가세' + (e.vatManual ? ' (직접 수정)' : ' 10%') + '</td><td>' + Fmt.num(vat) + '</td></tr><tr><td colspan="3">합계</td><td>' + Fmt.num(sup + vat) + '</td></tr></tfoot></table>';
  };
  var ACC = { 'site-waste': '현장경비-폐기물처리', 'site-supply': '현장경비-소모품', 'site-freight': '현장경비-운반비', 'site-safety': '현장경비-안전관리', 'site-material': '재료비-자재', 'site-meal': '현장경비-식대' };
  App.ACC = ACC;
  App.PAYREF = { 'card-3021': '솔마루 법인 ****-3021', 'card-7714': '솔마루 법인 ****-7714', 'acct-1': '솔마루 운영 계좌 ***-**-4821', 'acct-c2': '한빛담 운영 계좌 ***-**-1190' };
  function docBody(d) {
    var b = d.body || {}, h = '';
    if (b.text) h += '<div class="prose">' + esc(b.text) + '</div>';
    if (b.expense) {
      var e = App.S.expenses.filter(function (x) { return x.id === b.expense; })[0];
      if (e) h += '<div class="band left"><span>지출 내역</span></div>' + App.expenseTable(e) +
        '<div class="kv"><span>계정과목</span><b>' + esc(ACC[e.account] || e.account) + '</b></div><div class="kv"><span>결제 수단</span><b>' + (e.pay === 'card' ? '법인카드' : '계좌') + ' · ' + esc(App.PAYREF[e.payRef] || '') + '</b></div>';
    }
    if (b.adjust) {
      var a = App.S.adjustments.filter(function (x) { return x.id === b.adjust; })[0], p = Calc.project(App.S, a.projectId);
      h += '<div class="band left"><span>실행예산 조정</span></div><div class="kv"><span>공사·공종</span><b>' + esc(p.short + ' · ' + a.trade) + '</b></div><div class="kv"><span>변경 전</span><b>' + Fmt.won(a.before) + '</b></div><div class="kv"><span>변경 후</span><b>' + Fmt.won(a.after) + '</b></div><div class="kv"><span>증감</span><b>' + (a.after > a.before ? '+' : '−') + Fmt.won(Math.abs(a.after - a.before)) + '</b></div><div class="kv"><span>예상이익률(승인 반영 시)</span><b>' + Fmt.pct(Calc.margin(App.S, p)) + (Calc.adjStatus(App.S, a) === '승인 완료' ? ' (반영됨)' : ' → ' + Fmt.pct((Calc.contract(p) - Calc.execBudget(App.S, p) - (a.after - a.before)) / Calc.contract(p) * 100)) + '</b></div>';
    }
    if (b.pay) {
      var c = App.S.contracts.filter(function (x) { return x.id === b.pay.contract; })[0], pt = App.S.partners.filter(function (x) { return x.id === c.partner; })[0];
      h += '<div class="band left"><span>기성 지급</span></div><div class="kv"><span>협력업체</span><b>' + esc(pt.name + ' · ' + c.trade) + '</b></div><div class="kv"><span>계약</span><b>' + Fmt.won(c.amount) + '</b></div><div class="kv"><span>기지급</span><b>' + Fmt.won(Calc.paid(c)) + '</b></div><div class="kv"><span>이번 요청</span><b>' + Fmt.won(b.pay.amount) + '</b></div>';
    }
    if (d.attach.length) h += '<div class="band left"><span>첨부 ' + d.attach.length + '</span></div>' + d.attach.map(function (f) { return '<button type="button" class="row one" data-action="open-file" data-name="' + esc(f) + '">' + icon('file') + '<span class="t">' + esc(f) + '</span>' + icon('download', 20, 'chev') + '</button>'; }).join('');
    var comments = d.line.filter(function (l) { return l.comment; });
    if (comments.length) h += '<div class="band left"><span>의견</span></div>' + comments.map(function (l) { return '<div class="row two"><span class="l1"><span class="t">' + esc(App.ufull(l.u)) + '</span><span class="tm">' + Fmt.when(l.at) + '</span></span><span class="l2"><span class="s">' + esc(l.comment) + '</span></span></div>'; }).join('');
    return h;
  }
  App.route(/^\/doc\/(\w+)$/, function (r, m) {
    var d = Calc.doc(App.S, m[1]), me = App.me();
    if (!d) return { bar: App.bar({ left: 'back', title: '문서', fallback: '#/docs', right: '' }), body: '<div class="empty">문서가 삭제되었거나 권한이 없습니다</div>', noTabbar: true };
    var rv = d.recv.filter(function (x) { return x.u === me.id && !x.opened; })[0];
    if (rv && d.status === '승인 완료') { rv.opened = true; App.save(); }
    var cur = Calc.currentStep(d), canApprove = d.status === '진행 중' && cur && cur.u === me.id;
    var ref = d.refs.filter(function (x) { return x.u === me.id; })[0];
    var cta = '';
    if (canApprove) cta = '<div class="cta"><button type="button" class="btn secondary" style="flex:0 0 120px" data-action="reject" data-id="' + d.id + '">반려</button><button type="button" class="btn primary" data-action="approve" data-id="' + d.id + '">승인</button></div>';
    else if (ref && !ref.checked) cta = '<div class="cta"><button type="button" class="btn primary" data-action="check-ref" data-id="' + d.id + '">확인</button></div>';
    var place = d.projectId ? Calc.project(App.S, d.projectId).name : App.S.depts.filter(function (x) { return x.id === d.deptId; })[0].name;
    var body = '<div class="dhead"><div class="k"><span>' + esc(d.kind) + '</span><span data-doc-status class="tag ' + ({ '진행 중': 'blue', '승인 완료': 'green', '반려': 'red' }[d.status] || '') + '">' + esc(d.status) + '</span></div><h2>' + esc(d.title) + '</h2><div class="m">' + esc(App.ufull(d.drafter)) + ' · ' + Fmt.dateTime(d.at) + ' · ' + esc(place) + '</div></div>' +
      lineSteps(d) + docBody(d) + (d.projectId ? '<a class="row one" href="#/project/' + d.projectId + '">' + icon('building') + '<span class="t">관련 공사 보기</span>' + icon('right', 20, 'chev') + '</a>' : '') + cta;
    return { bar: App.bar({ left: 'back', title: '문서', fallback: '#/docs', line: true, right: '<button type="button" class="ibtn" data-action="forward" data-kind="doc" data-id="' + d.id + '" aria-label="대화방에 전달">' + icon('forward') + '</button>' }), body: body, tab: 'home', title: d.title };
  });

  function finishDoc(d, ok, comment) {
    var me = App.me(), cur = Calc.currentStep(d), now = Fmt.nowIso();
    cur.st = ok ? 'approved' : 'rejected'; cur.at = now; cur.comment = comment || '';
    if (!ok) d.status = '반려';
    else if (!Calc.currentStep(d)) d.status = '승인 완료';
    if (d.status === '승인 완료' && d.body && d.body.pay) {
      var c = App.S.contracts.filter(function (x) { return x.id === d.body.pay.contract; })[0];
      c.pays.push({ label: d.body.pay.label, amount: d.body.pay.amount, at: now.slice(0, 10) });
    }
    if (d.body && d.body.expense) { var e = App.S.expenses.filter(function (x) { return x.id === d.body.expense; })[0]; if (e) e.status = d.status === '승인 완료' ? '승인 완료' : d.status === '반려' ? '반려' : '결재 중'; }
    App.notify(d.drafter, { kind: 'doc', who: me.id, title: d.title, sub: d.kind + ' · ' + (ok ? '승인 완료' : '반려'), body: me.name + ' ' + me.title + '이(가) ' + (ok ? '승인했습니다.' : '반려했습니다. ' + comment), link: '#/doc/' + d.id, action: 'open' });
    if (ok && d.status === '승인 완료') d.recv.forEach(function (r) { App.notify(r.u, { kind: 'doc', who: d.drafter, title: d.title, sub: d.kind + ' · 수신', body: '결재가 끝난 문서가 도착했습니다.', link: '#/doc/' + d.id, action: 'open' }); });
    if (d.projectId) App.erpCard(d.projectId, (ok ? '결재 승인 완료' : '결재 반려') + ' — ' + d.kind, d.title + ' · ' + me.name + ' ' + me.title, '#/doc/' + d.id);
    App.save();
    App.render(true);
    App.toast(ok ? '승인했습니다 · ' + d.title : '반려했습니다');
    App.banner(ok ? '결재 승인 완료' : '결재 반려', d.title, App.ufull(d.drafter) + '에게 보냄', '#/doc/' + d.id);
  }
  A.approve = function (el) { var d = Calc.doc(App.S, el.getAttribute('data-id')); if (d) finishDoc(d, true); };
  A.reject = function (el) {
    var id = el.getAttribute('data-id');
    App.sheet('반려 사유', '<div class="field"><label for="rej-reason">사유(필수)</label><textarea class="ta" id="rej-reason" placeholder="예: 견적 3곳 이상 첨부 필요"></textarea><div class="errmsg" id="rej-err" aria-live="polite"></div></div>',
      '<button type="button" class="btn secondary" data-action="close-sheet">취소</button><button type="button" class="btn primary" data-action="reject-confirm" data-id="' + id + '">반려</button>',
      { after: function (sh) { sh.querySelector('#rej-reason').addEventListener('input', function () { this.classList.remove('err'); document.getElementById('rej-err').innerHTML = ''; }); } });
  };
  A['reject-confirm'] = function (el) {
    var t = document.getElementById('rej-reason'), v = t.value.trim();
    if (!v) { t.classList.add('err'); document.getElementById('rej-err').innerHTML = icon('alert', 16) + '반려 사유를 입력하세요'; t.focus(); return; }
    App.closeSheet(); finishDoc(Calc.doc(App.S, el.getAttribute('data-id')), false, v);
  };
  A['check-ref'] = function (el) {
    var d = Calc.doc(App.S, el.getAttribute('data-id')), me = App.me();
    d.refs.forEach(function (r) { if (r.u === me.id) r.checked = true; }); App.save(); App.render(true); App.toast('확인 표시했습니다');
  };
  A['open-file'] = function (el) { App.toast(el.getAttribute('data-name') + ' 파일을 내려받았습니다'); };
})(window);
