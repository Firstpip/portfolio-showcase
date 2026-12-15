/* 대시보드: 지표는 모두 목록에서 센 값이고, 누르면 같은 건수의 목록으로 간다 */
(function () {
  'use strict';
  var S = window.S, M = S.api, N = S.admin, F = S.fmt, esc = S.esc, DATA = S.data;
  N.screens.dashboard = function () {
    var m = M.metrics(), role = N.who().role, can = function (k) { return M.perm(role, k) !== 'none'; };
    var L = [['risk', '이탈 위험 조치 전', m.risk, '명', 'risk/pending', 'metric-risk', '전체 ' + m.riskAll + '명'], ['payments', '12월 수강료 연체', m.unpaid, '명', 'payments/late', 'metric-unpaid', F.won(m.unpaid * DATA.FEE)], ['missing', '오늘 마감 과제 미제출', m.missing, '명', 'missing', 'metric-missing', '오후 11:00 마감'], ['qna', '답변 대기', m.waiting, '건', 'qna', 'metric-qna', '가장 오래된 질문 어제'], ['chats', '오늘 면접', m.today, '건', 'chats/today', 'metric-today', '서문경 코치']].filter(function (x) { return can(x[0]); });
    if (!m.waiting) L.forEach(function (x) { if (x[0] === 'qna') x[6] = '모두 답변함'; });
    var h = N.head('오늘 확인할 일', '12월 15일 화요일 오후 2:00 기준') + '<div class="metrics">' + L.map(function (x) { return '<a href="#/' + x[4] + '" data-testid="' + x[5] + '"><span>' + x[1] + '</span><strong' + (x[0] === 'risk' && x[2] ? ' class="hot"' : '') + '><span style="display:inline;color:inherit" data-testid="' + x[5] + '-value">' + x[2] + '</span></strong> <small>' + x[3] + '</small><span class="small">' + x[6] + '</span></a>'; }).join('') + '</div>';
    if (can('risk')) {
      var r = M.risks().filter(function (x) { return x.status === '조치 전'; }).slice(0, 5);
      h += '<h2 class="s">먼저 챙길 학생</h2>' + N.table(['학생', '이유', '위험', '마지막 접속'], r.map(function (x) { return ['<a class="nm" href="#/risk/' + x.st.id + '">' + esc(x.st.name) + '</a> <span class="sub">' + x.st.grade + '</span>', x.why.map(function (w) { return w.t; }).join(', '), '<span class="lv' + (x.level === '높음' ? '' : ' mid') + '">' + x.level + '</span>', x.st.away ? x.st.away + '일 전' : '오늘']; }));
    }
    h += '<div class="split" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)">';
    if (can('chats')) h += '<section><h2 class="s">오늘 면접</h2>' + N.table(['시간', '학생', '코치'], M.todayInterviews().map(function (b) { return ['<b>' + F.time(b.time) + '</b>', esc(M.nameOf(b.st)), DATA.COACHES[b.coach].name]; })) + '</section>';
    if (can('qna')) h += '<section><h2 class="s">답변을 기다리는 질문</h2>' + (m.waiting ? N.table(['질문', '학생', '올린 때'], M.waiting().map(function (q) { return ['<a class="nm" href="#/qna/' + q.id + '">' + esc(q.title) + '</a>', esc(M.nameOf(q.st)), '<span class="nw">' + F.ago(q.at) + '</span>']; })) : '<div class="empty"><p>기다리는 질문이 없습니다.</p></div>') + '</section>';
    return { title: '대시보드', html: h + '</div>' };
  };
})();
