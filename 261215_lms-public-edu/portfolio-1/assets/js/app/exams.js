/* 시험, 시험 결과, 성적, 과제 */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, A = S.app, DATA = S.data, P = S.plan, F = S.fmt, esc = S.esc, icon = S.icon;

  A.screens.exams = function () {
    var a = M.acct(), open = M.exams().filter(function (e) { return e.status === 'open' && !a.subs[e.id] && e.questions.length; }), past = M.exams().filter(function (e) { return a.subs[e.id]; }).sort(function (x, y) { return a.subs[x.id].at < a.subs[y.id].at ? 1 : -1; });
    return { title: '시험', top: 'main', tab: 'exams', lined: true, html: A.head('시험') + '<h2 class="sec" style="padding-top:0">볼 시험</h2>' + (open.length ? A.rows(open.map(function (e) { return A.row({ to: 'exam/' + e.id, t: e.title + ' · ' + e.questions.length + '문항', s: e.min + '분 · ' + M.examTotal(e) + '점 만점' }); })) : A.empty('지금 볼 시험을 모두 마쳤어요.', '성적 보기', 'scores')) +
      '<h2 class="sec">지난 시험</h2>' + (past.length ? A.rows(past.map(function (e) { var s = a.subs[e.id]; return A.row({ to: 'exam/' + e.id + '/result', t: e.title, s: F.md(s.at.slice(0, 10)) + ' 제출', e: '<b>' + s.score + '점</b>' }); })) : A.empty('아직 본 시험이 없어요.')) + '<h2 class="sec">다른 할 일</h2>' + A.rows([A.row({ to: 'assignments', t: '과제' }), A.row({ to: 'scores', t: '성적' })]) };
  };

  var timer = null, N = ['1', '2', '3', '4', '5'];
  function draftOf(e) { var a = M.acct(); a.drafts = a.drafts || {}; return a.drafts[e.id] = a.drafts[e.id] || { i: 0, ans: [], cut: {}, flag: {}, left: e.min * 60 }; }
  A.screens.exam = function (p, ui) {
    var e = M.exam(p[0]), a = M.acct(); if (!e) return { redirect: 'exams' };
    if (p[1] === 'result') return a.subs[e.id] ? result(e, a, ui) : { redirect: 'exam/' + e.id };
    if (a.subs[e.id] && p[1] !== 'again') return { redirect: 'exam/' + e.id + '/result' };
    if (e.status !== 'open' || !e.questions.length) return { redirect: 'exams' };
    var d = draftOf(e), i = Math.min(d.i, e.questions.length - 1), x = e.questions[i], left = e.questions.filter(function (q, j) { return d.ans[j] === undefined || d.ans[j] === null; }).length;
    clearInterval(timer); timer = setInterval(function () { d.left--; var t = document.getElementById('ex-t'); if (t) t.textContent = F.clock(Math.max(0, d.left)); if (d.left <= 0) { clearInterval(timer); submit(e); S.toast('시간이 끝나 지금까지 고른 답을 제출했어요'); } }, 1000);
    A.leave = function () { clearInterval(timer); S.store.save(); };
    return { title: e.title, top: 'close', closeAct: 'ex-quit', topText: left ? left + '문제 남았어요' : '모두 풀었어요', right: '<span class="right" id="ex-t" role="timer">' + F.clock(d.left) + '</span>', progress: (e.questions.length - left) / e.questions.length * 100,
      html: '<div class="q"><h1 data-testid="screen-title" tabindex="-1">문제 ' + (i + 1) + '</h1><p>' + esc(x.q) + '</p></div><div role="radiogroup" aria-label="보기">' + x.opts.map(function (o, j) { var on = d.ans[i] === j, cut = d.cut[i + '-' + j]; return '<div class="opt' + (on ? ' on' : '') + (cut ? ' cut' : '') + '" data-testid="option-row"><button type="button" class="pick" role="radio" aria-checked="' + on + '" data-act="ex-pick" data-id="' + j + '" data-k="op-' + j + '"><span class="mk48" data-testid="option-mark">' + N[j] + '</span><span class="tx">' + esc(o) + '</span></button><button type="button" class="iconbtn" data-act="ex-cut" data-id="' + j + '" data-k="cut-' + j + '" aria-pressed="' + !!cut + '" aria-label="' + (j + 1) + '번 보기 지우기">' + icon('eyeoff') + '</button></div>'; }).join('') + '</div><div class="grow"></div><button type="button" class="nextq" data-act="ex-next" data-k="ex-next">' + (i < e.questions.length - 1 ? '다음 문제' : '제출') + '</button>',
      bottom: '<div class="under"><button type="button" data-act="ex-flag" data-k="ex-flag" aria-pressed="' + !!d.flag[i] + '">' + icon('mark') + '표시해 두기</button><button type="button" data-act="ex-list">' + icon('list') + '문항 목록</button></div>' };
  };
  var ex = function () { return M.exam(R.params[1]); }, again = function (top) { S.store.save(); R.paint(); if (top) document.getElementById('scroll').scrollTop = 0; };
  R.acts['ex-pick'] = function (d) { var t = draftOf(ex()); t.ans[t.i] = +d.id; delete t.cut[t.i + '-' + d.id]; again(); };
  R.acts['ex-cut'] = function (d) { var t = draftOf(ex()), k = t.i + '-' + d.id; if (t.cut[k]) delete t.cut[k]; else { t.cut[k] = 1; if (t.ans[t.i] === +d.id) t.ans[t.i] = null; } again(); };
  R.acts['ex-flag'] = function () { var t = draftOf(ex()); if (t.flag[t.i]) delete t.flag[t.i]; else t.flag[t.i] = 1; again(); };
  R.acts['ex-jump'] = function (d) { draftOf(ex()).i = +d.id; S.close(); again(1); };
  var blanks = function (e, t) { return e.questions.map(function (q, j) { return j; }).filter(function (j) { return t.ans[j] === undefined || t.ans[j] === null; }); };
  R.acts['ex-list'] = function () { var e = ex(), t = draftOf(e); S.sheet({ title: '문항 목록', body: '<ul class="rows" style="margin:0 -22px">' + e.questions.map(function (q, j) { var v = t.ans[j]; return A.row({ act: 'ex-jump', id: j, t: '문제 ' + (j + 1) + (t.flag[j] ? ' · 표시함' : ''), s: v === undefined || v === null ? '아직 안 풂' : (v + 1) + '번을 고름' }); }).join('') + '</ul>' }); };
  function submit(e) { var t = draftOf(e); M.submitExam(e.id, e.questions.map(function (q, j) { return t.ans[j] === undefined ? null : t.ans[j]; })); delete M.acct().drafts[e.id]; S.store.save(); R.go('exam/' + e.id + '/result'); }
  R.acts['ex-next'] = function () {
    var e = ex(), t = draftOf(e); if (t.i < e.questions.length - 1) { t.i++; return again(1); }
    var b = blanks(e, t); S.confirm({ title: b.length ? '안 푼 문항이 ' + b.length + '개 있어요' : '답안을 제출할까요?', lines: b.length ? [S.josa(b.map(function (j) { return j + 1 + '번'; }).join(', '), '은/는') + ' 0점으로 채점됩니다.', '문항 목록에서 바로 이동할 수 있어요.'] : [e.questions.length + '문항을 모두 풀었어요.', '제출하면 바로 채점하고 해설을 보여 드립니다.'], ok: b.length ? '그대로 제출' : '제출', cancel: '더 풀기', onOk: function () { submit(e); } });
  };
  R.acts['ex-quit'] = function () { S.confirm({ title: '시험을 나갈까요?', lines: ['고른 답과 남은 시간은 저장됩니다.'], ok: '나가기', cancel: '계속 풀기', onOk: function () { R.go('exams'); } }); };

  function result(e, a, ui) {
    var s = a.subs[e.id], ans = M.answersOf(a, e), st = M.examStats(e), right = e.questions.filter(function (q, j) { return ans[j] === q.ans; }).length;
    if (ui.i === undefined) { ui.i = e.questions.findIndex(function (q, j) { return ans[j] !== q.ans; }); if (ui.i < 0) ui.i = 0; }
    var q = e.questions[ui.i], mine = ans[ui.i], ok = mine === q.ans;
    return { title: e.title + ' 결과', top: 'close', closeAct: 'ex-out', topText: e.title, right: '<span class="right">' + right + ' / ' + e.questions.length + '</span>', progress: 100,
      html: '<div class="result" data-testid="result">' + icon('check') + '<p><b>' + s.score + '점</b>입니다. ' + e.questions.length + '문항 중 ' + right + '문항을 맞혔어요.' + (st.n > 1 ? ' 평균은 ' + st.avg.toFixed(1) + '점이에요.' : ' 이 시험에 처음 응시했어요.') + '</p></div>' +
        '<div class="days" style="padding-top:22px" role="radiogroup" aria-label="문항">' + e.questions.map(function (x, j) { var o = ans[j] === x.ans; return '<button type="button" role="radio" aria-checked="' + (j === ui.i) + '" data-act="rs-i" data-id="' + j + '" data-k="rs-' + j + '" aria-label="' + (j + 1) + '번 ' + (o ? '정답' : '오답') + '"><b>' + (j + 1) + '</b>' + (o ? '정답' : '오답') + '</button>'; }).join('') + '</div>' +
        '<div class="q" style="padding-top:22px"><h1 data-testid="screen-title" tabindex="-1">문제 ' + (ui.i + 1) + ' <span style="font-weight:400;font-size:15px;color:var(--sub)">' + M.snh(q.subj) + ' · ' + q.pts + '점</span></h1><p style="margin-top:14px">' + esc(q.q) + '</p></div>' +
        q.opts.map(function (o, j) { var c = j === q.ans, m = j === mine; return '<div class="ans' + (c ? ' ok' : m ? ' miss' : '') + '"><span class="mk48">' + (c ? icon('check') : m ? icon('x') : j + 1) + '</span><span>' + (c || m ? '<small>' + (c ? '정답' + (m ? ' · 내가 고른 답' : '') + (st.n > 1 ? ' · 응시자 ' + st.rates[ui.i] + '%가 맞힘' : '') : '내가 고른 답') + '</small>' : '') + esc(o) + '</span></div>'; }).join('') +
        '<div class="explain"><b>해설</b><br>' + esc(q.exp) + (mine === null ? ' 답을 고르지 않은 문항입니다.' : '') + '</div><div class="cta two"><button type="button" class="btn line" data-act="ex-again">다시 풀기</button><a class="btn" href="#/scores">성적 보기</a></div>' };
  }
  R.acts['rs-i'] = function (d) { R.ui.i = +d.id; R.paint(); };
  R.acts['ex-out'] = function () { R.go('exams'); };
  R.acts['ex-again'] = function () { var e = ex(); if (e.status === 'open') return R.go('exam/' + e.id + '/again'); R.ui.re = 1; S.sheet({ title: '틀린 문항 다시 보기', body: '<ul class="rows" style="margin:0 -22px">' + (function () { var ans = M.answersOf(M.acct(), e); return e.questions.map(function (q, j) { return ans[j] === q.ans ? '' : A.row({ act: 'rs-jump', id: j, t: '문제 ' + (j + 1) + ' · ' + M.sn(q.subj), s: q.q.slice(0, 34) + '…' }); }).join(''); })() + '</ul>' }); };
  R.acts['rs-jump'] = function (d) { S.close(); R.ui.i = +d.id; R.paint(); document.getElementById('scroll').scrollTop = 0; };

  A.screens.scores = function (p, ui) {
    var a = M.acct(), list = M.exams().filter(function (e) { return a.subs[e.id]; }).sort(function (x, y) { return a.subs[x.id].at < a.subs[y.id].at ? 1 : -1; });
    if (!list.length) return { title: '성적', lined: true, html: A.head('성적') + A.empty('아직 채점된 시험이 없어요.', '시험 보러 가기', 'exams') };
    var e = list.find(function (x) { return x.id === ui.e; }) || list[0], s = a.subs[e.id], ans = M.answersOf(a, e), st = M.examStats(e), by = {};
    e.questions.forEach(function (q, j) { var b = by[q.subj] = by[q.subj] || [0, 0]; b[1] += q.pts; if (ans[j] === q.ans) b[0] += q.pts; });
    var up = list.slice().reverse(), W = 342, X = function (i) { return up.length < 2 ? W / 2 : 24 + i * (W - 48) / (up.length - 1); }, pc = function (x) { return a.subs[x.id].score / a.subs[x.id].total * 100; }, Y = function (v) { return 118 - v; };
    var svg = '<svg class="trend" viewBox="0 0 342 150" role="img" aria-label="점수 추이"><path d="M0 118H342M0 68H342M0 18H342" stroke="#DADADA"/><polyline fill="none" stroke="#1465FF" stroke-width="2" points="' + up.map(function (x, i) { return X(i) + ',' + Y(pc(x)); }).join(' ') + '"/>' + up.map(function (x, i) { return '<circle cx="' + X(i) + '" cy="' + Y(pc(x)) + '" r="5" fill="' + (x === e ? '#1A1A1A' : '#1465FF') + '"/><text x="' + X(i) + '" y="' + (Y(pc(x)) - 12) + '" text-anchor="middle" font-size="14" font-weight="700" fill="#1A1A1A">' + a.subs[x.id].score + '</text><text x="' + X(i) + '" y="142" text-anchor="middle" font-size="13" fill="#585858">' + x.title.replace('문제해결능력 ', '').replace('모의시험', '모의') + '</text>'; }).join('') + '</svg>';
    return { title: '성적', gray: true, html: A.head('성적') + '<div class="scorebox"><p style="font-size:15px;color:var(--sub)">' + esc(e.title) + ' · ' + F.md(s.at.slice(0, 10)) + '</p><p class="n">' + s.score + '점' + (st.n > 1 ? ' <small>평균 ' + st.avg.toFixed(1) + '점</small>' : '') + '</p>' + svg + '</div><h2 class="sec">과목별</h2><div style="background:#fff;padding:8px 22px">' + Object.keys(by).map(function (k) { return '<div style="padding:8px 0"><p style="display:flex;justify-content:space-between;color:var(--ink)"><span>' + M.snh(k) + '</span><span>' + by[k][0] + ' / ' + by[k][1] + '점</span></p><span class="bar" style="margin-top:4px"><i style="width:' + by[k][0] / by[k][1] * 100 + '%"></i></span></div>'; }).join('') + '</div><h2 class="sec">시험 고르기</h2><ul class="rows">' + list.map(function (x) { return '<li><button type="button" class="row" style="min-height:60px" data-act="sc" data-id="' + x.id + '" data-k="sc-' + x.id + '" aria-pressed="' + (x === e) + '"><span class="m"><span class="t">' + esc(x.title) + '</span></span><span class="e"><b>' + a.subs[x.id].score + '점</b></span>' + (x === e ? icon('check') : A.chev) + '</button></li>'; }).join('') + '</ul><div class="cta"><a class="btn line" href="#/exam/' + e.id + '/result">' + esc(e.title) + ' 해설 보기</a></div>' };
  };
  R.acts.sc = function (d) { R.ui.e = d.id; R.paint(); document.getElementById('scroll').scrollTop = 0; };

  A.screens.assignments = function () {
    var a = M.acct(), todo = DATA.ASSIGNMENTS.filter(function (x) { return !a.assigns[x.id] && x.missing.indexOf(a.id) >= 0; }), done = DATA.ASSIGNMENTS.filter(function (x) { return a.assigns[x.id]; });
    return { title: '과제', lined: true, html: A.head('과제') + '<h2 class="sec" style="padding-top:0">낼 과제</h2>' + (todo.length ? A.rows(todo.map(function (x) { return A.row({ to: 'assignment/' + x.id, t: x.title, s: '오늘 ' + F.time(x.due.split(' ')[1]).replace(':00', '시') + ' 마감' }); })) : A.empty('낼 과제를 모두 냈어요.')) + (done.length ? '<h2 class="sec">낸 과제</h2>' + A.rows(done.map(function (x) { return A.row({ to: 'assignment/' + x.id, t: x.title, s: F.dt(a.assigns[x.id].at) + ' 제출' }); })) : '') };
  };
  A.screens.assignment = function (p, ui) {
    var x = DATA.ASSIGNMENTS.find(function (y) { return y.id === p[0]; }), a = M.acct(); if (!x) return { redirect: 'assignments' };
    var s = a.assigns[x.id], h = A.head(x.title, '마감 ' + F.dt(x.due)) + '<p class="body">' + esc(x.guide) + '</p>';
    if (s && !ui.edit) h += '<div class="result">' + icon('check') + '<p><b>' + F.dt(s.at) + '</b>에 제출했어요.</p></div><h2 class="sec">제출한 글</h2><p class="body">' + esc(s.text) + '</p>' + (s.file ? '<p class="body" style="padding-top:14px"><b>첨부</b> ' + esc(s.file) + '</p>' : '') + (x.due > DATA.NOW ? '<div class="cta"><button type="button" class="btn line" data-act="as-edit">고쳐서 다시 내기</button></div>' : '<div class="gap"></div>');
    else h += '<div class="pad" style="padding-top:28px" data-form><div>' + S.field({ name: 'text', label: '글', type: 'textarea', rows: 8, value: s ? s.text : '', ph: '여기에 씁니다.', attrs: ' data-count' }) + '</div><div style="padding-bottom:8px">' + S.filePick({ id: 'f-file', label: '파일 붙이기', change: 'as-file' }) + '<p class="err" id="as-fn">' + (ui.file || (s && s.file) ? esc(ui.file || s.file) + ' 첨부됨' : 'PDF, HWP, DOCX') + '</p></div><button type="button" class="btn" style="width:100%;min-height:58px;font-size:17px" data-act="as-send" data-id="' + x.id + '">제출</button><div class="gap"></div></div>';
    return { title: x.title, lined: true, topText: '과제', html: h };
  };
  R.live['as-file'] = function (e) { R.ui.file = e.files[0] ? e.files[0].name : ''; document.getElementById('as-fn').textContent = R.ui.file ? R.ui.file + ' 첨부됨' : 'PDF, HWP, DOCX'; };
  R.acts['as-edit'] = function () { R.ui.edit = true; R.paint(); };
  R.acts['as-send'] = function (d, el) { var f = S.formOf(el), v = S.values(f); if (S.errors(f, v.text ? {} : { text: '글을 쓴 뒤 제출할 수 있어요.' })) return; R.ui.edit = false; M.submitAssign(d.id, { text: v.text, file: R.ui.file || (M.acct().assigns[d.id] || {}).file || '' }); document.getElementById('scroll').scrollTop = 0; S.toast('과제를 제출했어요'); };
})();
