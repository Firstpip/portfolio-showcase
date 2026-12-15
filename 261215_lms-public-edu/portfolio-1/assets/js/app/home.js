/* 홈(오늘 할 일)과 전체 메뉴 */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, A = S.app, DATA = S.data, P = S.plan, F = S.fmt, esc = S.esc, icon = S.icon;
  var VERB = { lecture: '강의', exam: '시험', assignment: '과제' };
  function check(t, text) { return '<button type="button" class="chk" role="checkbox" aria-checked="' + t.done + '" data-act="todo" data-id="' + t.id + '" data-testid="todo-check-' + t.id + '" aria-label="' + esc(t.title) + ' 완료"><span class="box">' + icon('check') + '</span>' + (text || '') + '</button>'; }
  function ring(p) { var c = 2 * Math.PI * 17; return '<svg viewBox="0 0 46 46" width="46" height="46" aria-hidden="true"><circle cx="23" cy="23" r="17" fill="none" stroke="#D3E3FD" stroke-width="10"/><circle cx="23" cy="23" r="17" fill="none" stroke="#1465FF" stroke-width="10" stroke-dasharray="' + c * p / 100 + ' ' + c + '" transform="rotate(-90 23 23)"/></svg>'; }

  A.screens.home = function () {
    var a = M.acct();
    if (!a.plan) return { title: '오늘 할 일', top: 'main', tab: 'home', gray: true,
      html: '<div class="greet">' + esc(M.student(a.id).name) + '님의 <h1 data-testid="screen-title">오늘 할 일</h1>은<br><b>계획을 만들면 여기에 생겨요.</b></div><div class="pad"><p style="font-size:16px;line-height:26px;margin-bottom:28px">학년, 목표 시기, 학습 페이스를 고르고 교재 받는 날을 알려 주세요. 주차별로 무엇을 공부할지 계산해 드립니다.</p><a class="btn" style="width:100%;min-height:58px;font-size:17px" href="#/setup">학습 계획 만들기</a></div>' };
    var pl = M.plan(a), left = a.todos.filter(function (t) { return !t.done; }), next = left[0], rest = a.todos.filter(function (t) { return t !== next; }).sort(function (x, y) { return (x.done ? 1 : 0) - (y.done ? 1 : 0); });
    var dday = S.date.diff(DATA.TODAY, pl.goal.date), rate = M.weekRate(a), books = a.plan.books || {}, soon = Object.keys(books).filter(function (k) { return books[k] > DATA.TODAY; }).sort(function (x, y) { return books[x] < books[y] ? -1 : 1; })[0];
    var h = '<div class="greet">목표일까지 ' + dday + '일<br><h1 data-testid="screen-title">오늘 할 일</h1><b>' + (left.length ? '이 ' + left.length + '개 남았어요.' : '을 모두 마쳤어요.') + '</b></div>';
    h += '<div class="tiles"><div class="tile tile-main" data-testid="tile-main"><div class="r1"><span>로드맵</span><span class="badge">' + pl.gapWeeks + '주 ' + (pl.over ? '초과' : '여유') + '</span></div><div><div class="big">' + icon('trend') + '<strong>' + (a.past.length + 1) + '</strong><span>/ ' + pl.total + '주</span></div><div class="r3" style="margin-top:8px"><span>진도 <b>' + M.progress(a) + '%</b></span><span><b>' + F.mdShort(pl.end) + '</b> 끝</span></div></div></div>';
    h += '<div class="tile tile-sub" data-testid="tile-sub"><p>연속 학습<strong>' + M.streak(a) + '일</strong></p></div>';
    h += '<div class="tile tile-sub"><span class="mk">' + ring(rate) + '</span><p>이번 주 달성률<strong data-testid="week-rate">' + rate + '%</strong></p></div></div>';
    if (next) h += '<section class="task" data-testid="task-card"><div class="tx"><p class="meta">' + VERB[next.kind] + (next.min ? ' <span style="color:#767676">|</span> ' + next.min + '분' : '') + '</p><h2>' + esc(next.kind === 'lecture' ? next.sub : next.title) + '</h2><div class="tr"><span class="tag">' + esc(next.kind === 'lecture' ? next.title : next.kind === 'exam' ? next.sub : '오늘 오후 11시 마감') + '</span>' + check(next, '완료') + '</div></div><a class="play" data-testid="play" href="#/' + M.todoRoute(next) + '" aria-label="' + esc(next.title) + ' 시작">' + icon(next.kind === 'lecture' ? 'play' : 'edit') + '</a></section>';
    else h += '<section class="task" data-testid="task-card"><div class="tx"><p class="meta">오늘 ' + F.dur(M.sumMin(M.logsIn(a, DATA.TODAY, DATA.TODAY))) + ' 공부했어요</p><h2>내일은 ' + (M.dayPlan(a, '2026-12-16').map(function (x) { return M.snh(x.subj) + ' ' + x.min + '분'; }).join(', ') || '쉬는 날') + '</h2></div><a class="play" data-testid="play" href="#/roadmap" aria-label="로드맵 보기">' + icon('route') + '</a></section>';
    if (soon) h += '<a class="banner" href="#/calendar/' + books[soon] + '"><div><b>' + M.snh(soon) + ' 교재 ' + F.md(books[soon]) + ' 도착</b><span>받는 주부터 전공 공부를 시작해요</span></div><img src="assets/img/books-major.webp" alt=""></a>'.replace('전공 공부를', soon === 'major' ? '전공 공부를' : '이 과목을');
    h += '<h2 class="sec">' + (next ? '이어서 할 일' : '오늘 마친 일') + '</h2><ul class="rows">' + rest.map(function (t) {
      return '<li class="row' + (t.done ? ' done' : '') + '">' + check(t) + '<a class="m" style="min-height:48px" href="#/' + M.todoRoute(t) + '"><span class="t">' + esc(t.title) + '</span><span class="s">' + esc(t.sub) + (t.min ? ' · ' + t.min + '분' : '') + '</span></a>' + icon('next') + '</li>';
    }).join('') + '</ul><div class="gap"></div>';
    return { title: '오늘 할 일', top: 'main', tab: 'home', gray: true, html: h };
  };
  R.acts.todo = function (d) { var done = M.toggleTodo(d.id), a = M.acct(), t = a.todos.find(function (x) { return x.id === d.id; }); S.toast(t.title + (done ? ' 완료 · 이번 주 ' + M.weekRate(a) + '%' : ' 완료를 취소했어요'), done ? { act: 'todo', id: d.id, label: '취소' } : null); };

  A.screens.all = function () {
    var s = S.store.get(), a = M.acct(), q = s.qna.filter(function (x) { return x.st === a.id && !x.a; }).length;
    var pl = a.plan && M.plan(a), due = M.invoice(a.id, '2027-01').status === 'sent', sv = M.surveysFor(a).filter(function (v) { return !v.done[a.id]; }).length, th = s.threads.filter(function (t) { return t.st === a.id; }).reduce(function (n, t) { return n + M.unread(t, 'student'); }, 0);
    var info = { setup: pl ? a.plan.grade + ' · ' + P.pace(a.plan.pace).name : '아직 없음', roadmap: pl ? (a.past.length + 1) + '/' + pl.total + '주' : '', records: F.dur(M.sumMin(M.weekLogs(a))), saved: M.mySaved(a).length + '개', assignments: a.assigns['essay-1'] ? '제출함' : a.id === 'han' ? '오늘 마감' : '', pay: due ? '납부할 청구서 1' : '', surveys: sv ? sv + '개' : '', qna: q ? '답변 대기 ' + q : '', notices: s.notices.filter(function (n) { return a.readNotices.indexOf(n.id) < 0; }).length + '개 안 읽음', alerts: a.inbox.filter(function (x) { return !x.read; }).length + '개', chat: th ? '새 메시지 ' + th : '', interview: M.bookingsOf(a.id).filter(function (b) { return b.state === 'on'; }).map(function (b) { return F.md(b.date); })[0] || '' };
    return { title: '전체 메뉴', top: 'main', tab: 'all', lined: true,
      html: A.head('전체 메뉴') + DATA.APP_MENU.map(function (g) { return '<h2 class="sec">' + g[0] + '</h2><ul class="rows">' + g[1].map(function (m) { return '<li><a class="row" style="min-height:60px" href="#/' + m[0] + '" data-testid="menu-' + m[0] + '"><span class="m"><span class="t">' + m[1] + '</span></span><span class="e">' + esc(info[m[0]] || '') + '</span>' + A.chev + '</a></li>'; }).join('') + '</ul>'; }).join('') +
        '<footer class="foot"><p>시연용 프로토타입 · 샘플 데이터</p><a href="admin.html#/dashboard">관리자 화면 열기</a></footer>' };
  };
})();
