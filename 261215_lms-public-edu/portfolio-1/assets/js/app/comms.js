/* 공지, 질문과 답변, 설문, 알림 */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, A = S.app, DATA = S.data, P = S.plan, F = S.fmt, esc = S.esc, icon = S.icon;

  A.screens.notices = function () {
    var a = M.acct();
    return { title: '공지', lined: true, html: A.head('공지') + A.rows(M.notices().map(function (n, i) { var un = a.readNotices.indexOf(n.id) < 0; return A.row({ to: 'notice/' + n.id, t: n.title, tt: i ? '' : 'notice-title', s: (n.pin ? '고정 · ' : '') + F.ago(n.at), e: un ? '<span class="badge">안 읽음</span>' : '' }); })) };
  };
  A.screens.notice = function (p) {
    var n = S.store.get().notices.find(function (x) { return x.id === p[0]; }); if (!n) return { redirect: 'notices' }; M.readNotice(n.id);
    var L = M.notices(), nx = L[L.indexOf(n) + 1];
    return { title: n.title, lined: true, topText: '공지', html: A.head(n.title, F.dt(n.at) + ' · ' + n.who) + '<p class="body">' + esc(n.body) + '</p><div class="gap"></div>' + A.rows((nx ? [A.row({ to: 'notice/' + nx.id, t: nx.title, s: '이전 공지' })] : []).concat([A.row({ to: 'notices', t: '공지 목록' })])) };
  };

  A.screens.qna = function (p, ui) {
    var a = M.acct(), L = S.store.get().qna.filter(function (q) { return q.st === a.id; });
    return { title: '질문과 답변', lined: true, html: A.head('질문과 답변') + '<div class="pad" style="padding-bottom:22px"><button type="button" class="btn" style="width:100%;min-height:58px;font-size:17px" data-act="q-new">질문 쓰기</button></div>' + (L.length ? '<ul class="rows">' + L.map(function (q, i) { var on = ui.o === q.id; return '<li><button type="button" class="row" data-act="q-open" data-id="' + q.id + '" data-k="q-' + q.id + '" aria-expanded="' + on + '"><span class="m"><span class="t">' + esc(q.title) + '</span><span class="s">' + M.snh(q.subj) + ' · ' + F.ago(q.at) + '</span></span><span class="badge' + (q.a ? '' : ' gray') + '">' + (q.a ? '답변 완료' : '답변 대기') + '</span></button>' + (on ? '<div class="pad" style="padding-bottom:22px"><p style="white-space:pre-line;line-height:26px">' + esc(q.body) + '</p>' + (q.a ? '<div class="softbox" style="margin-top:14px"><b>' + esc(q.aBy) + ' · ' + F.ago(q.aAt) + '</b><p style="line-height:26px;margin-top:4px;white-space:pre-line">' + esc(q.a) + '</p></div>' : '<p style="margin-top:14px;color:var(--sub);font-size:15px">답변이 달리면 알림으로 알려 드려요.</p>') + '</div>' : '') + '</li>'; }).join('') + '</ul>' : A.empty('아직 남긴 질문이 없어요.')) };
  };
  R.acts['q-open'] = function (d) { R.ui.o = R.ui.o === d.id ? null : d.id; R.paint(); };
  R.acts['q-new'] = function () { S.sheet({ title: '질문 쓰기', body: S.field({ name: 'subj', label: '과목', type: 'select', opts: M.mySubjects(M.acct()).map(function (x) { return [x.id, x.name]; }), value: 'math' }) + S.field({ name: 'title', label: '제목', ph: '무엇이 궁금한가요?' }) + S.field({ name: 'body', label: '내용', type: 'textarea', rows: 5 }), foot: '<button type="button" class="btn" data-submit data-act="q-save">질문 올리기</button>' }); };
  R.acts['q-save'] = function (d, el) { var f = S.formOf(el), v = S.values(f), e = {}; if (!v.title) e.title = '제목을 적어 주세요.'; if (!v.body) e.body = '내용을 적어 주세요.'; if (S.errors(f, e)) return; S.close(); M.ask(v); S.toast('질문을 올렸어요'); };

  A.screens.surveys = function (p, ui) {
    var a = M.acct(), L = M.surveysFor(a), v = L.find(function (x) { return x.id === p[0]; });
    if (v && !v.done[a.id]) {
      ui.a = ui.a || {};
      return { title: v.title, lined: true, topText: '설문', html: A.head(v.title, v.kind + ' · ' + v.qs.length + '문항') + '<div data-form class="pad">' + v.qs.map(function (q, i) {
        var h = '<h2 style="font-size:18px;line-height:26px;color:var(--ink);padding:14px 0 8px">' + (i + 1) + '. ' + esc(q[1]) + '</h2>';
        if (q[0] === 'scale') h += '<div class="scale" role="radiogroup" aria-label="' + esc(q[1]) + '">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" role="radio" aria-checked="' + (ui.a[i] === n) + '" data-act="sv-a" data-s="' + i + '" data-id="' + n + '" data-k="sa-' + i + n + '">' + n + '</button>'; }).join('') + '</div><p class="scalecap"><span>아니다</span><span>그렇다</span></p>';
        else if (q[0] === 'choice') h += '<div class="slots" style="padding:0;grid-template-columns:1fr 1fr" role="radiogroup" aria-label="' + esc(q[1]) + '">' + q[2].map(function (t, n) { return '<button type="button" role="radio" aria-checked="' + (ui.a[i] === t) + '" data-act="sv-c" data-s="' + i + '" data-id="' + n + '" data-k="sc-' + i + n + '">' + esc(t) + '</button>'; }).join('') + '</div>';
        else h += '<label class="vh" for="sv-t' + i + '">' + esc(q[1]) + '</label><div class="field"><textarea id="sv-t' + i + '" name="t' + i + '" rows="3"></textarea></div>';
        return h + '<p class="err" data-err="q' + i + '">' + (ui.err && ui.err[i] ? '<span class="bad">' + icon('alert') + '답을 골라 주세요.</span>' : q[0] === 'text' ? '쓰지 않아도 됩니다.' : '') + '</p>';
      }).join('') + '<button type="button" class="btn" style="width:100%;min-height:58px;font-size:17px;margin:14px 0 28px" data-act="sv-send" data-id="' + v.id + '">제출</button></div>' };
    }
    var open = L.filter(function (x) { return !x.done[a.id]; }), done = L.filter(function (x) { return x.done[a.id]; });
    return { title: '설문', lined: true, html: A.head('설문') + '<h2 class="sec" style="padding-top:0">응답할 설문</h2>' + (open.length ? A.rows(open.map(function (x) { return A.row({ to: 'surveys/' + x.id, t: x.title + ' · ' + x.qs.length + '문항', s: x.kind }); })) : A.empty('응답할 설문이 없어요.')) + (done.length ? '<h2 class="sec">응답한 설문</h2>' + A.rows(done.map(function (x) { return A.row({ t: x.title, s: x.kind, e: '제출함' }); })) : '') };
  };
  var setA = function (i, v) { R.ui.a[i] = v; if (R.ui.err) R.ui.err[i] = 0; R.paint(); };
  R.acts['sv-a'] = function (d) { setA(+d.s, +d.id); };
  R.acts['sv-c'] = function (d) { var v = S.store.get().surveys.find(function (x) { return x.id === R.params[1]; }); setA(+d.s, v.qs[+d.s][2][+d.id]); };
  R.acts['sv-send'] = function (d, el) {
    var v = S.store.get().surveys.find(function (x) { return x.id === d.id; }), f = S.values(S.formOf(el)), err = {}, n = 0, out = v.qs.map(function (q, i) { if (q[0] === 'text') return f['t' + i] || ''; if (R.ui.a[i] === undefined) { err[i] = 1; n++; } return R.ui.a[i]; });
    if (n) { R.ui.err = err; R.paint(); var b = document.querySelector('.err .bad'); if (b) b.scrollIntoView({ block: 'center' }); return S.toast('답하지 않은 문항이 ' + n + '개 있어요'); }
    M.answerSurvey(v.id, out); R.go('surveys'); S.toast('설문을 제출했어요');
  };

  var CAT = { study: ['학습', '할 일·시험·과제·답변'], pay: ['결제', '청구서·납부'], interview: ['면접', '예약·대화'], notice: ['공지', '새 공지'] };
  A.screens.alerts = function () {
    var a = M.acct(), un = a.inbox.filter(function (x) { return !x.read; }).length;
    return { title: '알림', lined: true, html: A.head('알림') + '<ul class="rows">' + a.inbox.map(function (x) { return '<li><button type="button" class="row" data-act="al" data-id="' + x.id + '"><span class="m"><span class="t"' + (x.read ? ' style="font-weight:400"' : '') + '>' + esc(x.text) + '</span><span class="s">' + esc(x.sub) + '</span><span class="s">' + CAT[x.cat][0] + ' · ' + F.ago(x.at) + '</span></span>' + (x.read ? '' : '<span class="badge">새 알림</span>') + '</button></li>'; }).join('') + '</ul>' + (un ? '<div class="pad" style="padding-top:8px"><button type="button" class="txtbtn" data-act="al-all">모두 읽음으로 표시</button></div>' : '') + '<h2 class="sec">받을 알림</h2><ul class="rows">' + Object.keys(CAT).map(function (k) { return '<li class="row"><span class="m"><span class="t" style="font-size:16px">' + CAT[k][0] + '</span><span class="s">' + CAT[k][1] + '</span></span><button type="button" class="chk" role="checkbox" aria-checked="' + (a.alertPrefs[k] !== false) + '" data-act="al-pref" data-id="' + k + '" data-k="ap-' + k + '" aria-label="' + CAT[k][0] + ' 알림 받기"><span class="box">' + icon('check') + '</span>받기</button></li>'; }).join('') + '</ul><div class="gap"></div>' };
  };
  R.acts.al = function (d) { var a = M.acct(), x = a.inbox.find(function (y) { return y.id === d.id; }); S.store.update(function () { x.read = true; }); R.go(x.to); };
  R.acts['al-all'] = function () { S.store.update(function () { M.acct().inbox.forEach(function (x) { x.read = true; }); }); S.toast('모두 읽음으로 표시했어요'); };
  R.acts['al-pref'] = function (d) { S.store.update(function () { var p = M.acct().alertPrefs; p[d.id] = p[d.id] === false; }); S.toast(CAT[d.id][0] + ' 알림을 ' + (M.acct().alertPrefs[d.id] ? '받아요' : '받지 않아요')); };
})();
