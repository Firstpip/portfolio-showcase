/* 강의 목록·재생, 자료실, 저장한 강의 */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, A = S.app, DATA = S.data, P = S.plan, F = S.fmt, D = S.date, esc = S.esc, icon = S.icon;

  A.screens.lectures = function (p, ui) {
    var a = M.acct(), k = p[0];
    if (k) {
      if (!M.takes(a, k)) return { redirect: 'lectures' };
      var L = M.lectures(k), n = M.doneCount(a, k), next = L.find(function (l) { return !M.watched(a, l).done; }), sb = M.subj(k);
      return { title: sb.name, lined: true, topText: '강의', html: A.head(sb.name, sb.teacher + ' 강사 · ' + n + '/' + L.length + '강 완강', sb.map ? '' : '로드맵 밖 과목이에요. 본 시간은 학습 기록에만 남아요.') + (next ? '<div class="pad" style="padding-bottom:22px"><a class="btn" style="width:100%;min-height:58px;font-size:17px" href="#/lecture/' + next.id + '">' + next.pos + '강 ' + (M.watched(a, next).pct ? '이어보기' : '보기') + '</a></div>' : '') + (L.length ? '<ul class="rows">' + L.map(function (l) {
        var w = M.watched(a, l); return A.row({ to: 'lecture/' + l.id, t: l.pos + '강 ' + l.title, s: l.min + '분' + (w.done ? ' · 완강' : w.pct ? ' · ' + w.pct + '% 봄' : '') });
      }).join('') + '</ul>' : A.empty('아직 올라온 강의가 없어요.', '다른 과목 보기', 'lectures')) };
    }
    var all = 0, dn = 0, rows = M.mySubjects(a).map(function (x) {
      var t = M.lectures(x.id).length, n = M.doneCount(a, x.id), im = M.thumb(x.id); all += t; dn += n;
      return '<li><a class="row" href="#/lectures/' + x.id + '">' + (im ? '<img class="thumb" src="' + im + '" alt="">' : '<span class="thumb no">' + icon('book') + '</span>') + '<span class="m"><span class="t">' + esc(x.name) + ' · ' + n + '/' + t + '강</span><span class="s">' + esc(x.teacher) + ' 강사' + (x.map ? '' : ' · <span class="nw">로드맵 밖 과목</span>') + '</span><span class="bar"><i style="width:' + (t ? n / t * 100 : 0) + '%"></i></span></span></a></li>';
    }).join('');
    return { title: '강의', top: 'main', tab: 'lectures', lined: true, html: A.head('강의', '', M.student(a.id).cls + ' · ' + all + '강 중 ' + dn + '강 완강') + '<ul class="rows">' + rows + '</ul><h2 class="sec">더 보기</h2>' + A.rows([A.row({ to: 'materials', t: '학습 자료실', s: 'PDF ' + M.myMaterials(a).length + '개' }), A.row({ to: 'saved', t: '저장한 강의', s: M.mySaved(a).length + '개' })]) };
  };

  /* 재생: 실제 영상 대신 정지 이미지. 1초에 20초씩 흐르고, 실제로 본 구간만 합친다 */
  var timer = null;
  function stop() { clearInterval(timer); timer = null; }
  function segs(a, l) { var w = a.watch[l.id], t = l.min * 60; if (M.watched(a, l).pct === 100 && !w) return '<i style="left:0;width:100%"></i>'; return (w ? w.segs : []).map(function (x) { return '<i style="left:' + x[0] / t * 100 + '%;width:' + (x[1] - x[0]) / t * 100 + '%"></i>'; }).join(''); }
  function status(w) { return w.done ? '완강 · 본 구간 ' + w.pct + '%' : '본 구간 ' + w.pct + '% · 90%부터 완강'; }
  A.screens.lecture = function (p, ui) {
    var l = M.lecture(p[0]), a = M.acct(); if (!l || !M.takes(a, l.subj)) return { redirect: 'lectures' };
    var w = M.watched(a, l), T = M.subj(l.subj).teacher, im = M.thumb(l.subj), saved = a.offline.some(function (o) { return o.lec === l.id; }), notes = DATA.NOTES[l.id] || DATA.SUBJ_NOTES[l.subj] || [], L = M.lectures(l.subj), nx = L[l.pos];
    A.leave = stop;
    return { title: l.title, top: 'close', topText: M.sn(l.subj) + ' ' + l.pos + '강', right: '<button type="button" class="right act" data-act="back">학습 종료</button>',
      html: '<div class="video" data-testid="video" ' + (im ? 'style="background-image:url(' + im + ')"' : '') + '><div class="slate"><small>' + M.snh(l.subj) + '</small><b>' + esc(l.title) + '</b><span>' + esc(notes[1] && notes[1].length < 46 ? S.eq(notes[1]) : T + ' 강사') + '</span></div></div>' +
        '<div class="ctl"><button type="button" class="iconbtn" data-act="v-play" data-k="v-play" aria-label="' + (ui.on ? '일시 정지' : '재생') + '">' + icon(ui.on ? 'pause' : 'play') + '</button><button type="button" class="iconbtn" data-act="v-skip" data-id="-10" aria-label="10초 뒤로">' + icon('rew') + '</button><button type="button" class="iconbtn" data-act="v-skip" data-id="10" aria-label="10초 앞으로">' + icon('fwd') + '</button><span class="tag">20배속</span><span class="time"><span id="v-now">' + F.clock(w.pos) + '</span> / ' + F.clock(l.min * 60) + '</span></div>' +
        '<input class="seek" id="v-seek" type="range" min="0" max="' + l.min * 60 + '" step="10" value="' + w.pos + '" data-change="v-seek" aria-label="재생 위치"><div class="seen" id="v-seen" aria-hidden="true">' + segs(a, l) + '</div>' +
        '<div class="sec flex" style="padding-top:8px"><span id="v-pct" style="font-size:15px;font-weight:600;color:var(--sub)">' + status(w) + '</span><button type="button" class="txtbtn" data-act="v-save" data-id="' + l.id + '">' + icon(saved ? 'trash' : 'down2') + (saved ? '저장 삭제' : '강의 저장') + '</button></div>' +
        '<div class="head" style="padding-top:22px"><p class="eye">강의 보기</p><h1 data-testid="screen-title" tabindex="-1">' + esc(l.title) + '</h1></div>' + (notes.length ? '<h2 class="sec" style="padding-top:0">강의 요점</h2>' : '') + '<ol class="pad">' + notes.map(function (t, i) { return '<li style="padding:8px 0;font-size:17px;line-height:30px">' + (i + 1) + '. ' + esc(S.eq(t)) + '</li>'; }).join('') + '</ol><div class="gap"></div>' + A.rows([A.row({ to: 'qna', t: '이 강의 질문하기' })].concat(nx ? [A.row({ to: 'lecture/' + nx.id, t: '다음 · ' + (l.pos + 1) + '강 ' + nx.title, s: nx.min + '분' })] : [])) + '<div class="gap"></div>' };
  };
  function sync(l) { var a = M.acct(), w = M.watched(a, l), $ = function (i) { return document.getElementById(i); }; if (!$('v-now')) return; $('v-now').textContent = F.clock(w.pos); $('v-seek').value = w.pos; $('v-seen').innerHTML = segs(a, l); $('v-pct').textContent = status(w); }
  function cur() { return M.lecture(R.params[1]); }
  R.acts['v-play'] = function () {
    if (timer) { stop(); R.ui.on = false; return R.paint(); }
    var l = cur(), end = l.min * 60; if (M.watched(M.acct(), l).pos >= end) M.saveWatch(l.id, 0, 0, true);
    R.ui.on = true; R.paint();
    timer = setInterval(function () {
      var pos = M.watched(M.acct(), l).pos, to = Math.min(end, pos + 5), fin = M.saveWatch(l.id, pos, to, true); sync(l);
      if (to >= end) { stop(); R.ui.on = false; R.paint(); }
      if (fin) { R.paint(); S.toast('완강했어요 · ' + (P.SUBJECTS[l.subj] ? '이번 주 ' + M.weekRate(M.acct()) + '%' : '학습 기록에 남겼어요')); }
    }, 250);
  };
  function jump(to) { var l = cur(); to = Math.max(0, Math.min(l.min * 60, to)); M.saveWatch(l.id, to, to, true); sync(l); }
  R.acts['v-skip'] = function (d) { var p = M.watched(M.acct(), cur()).pos; jump(p + +d.id); S.toast(+d.id > 0 ? '10초 건너뛰었어요 · 건너뛴 구간은 본 시간에 넣지 않아요' : '10초 앞으로 돌아갔어요'); };
  R.live['v-seek'] = function (e) { jump(+e.value); S.toast(F.clock(+e.value) + ' 위치로 옮겼어요 · 건너뛴 구간은 본 시간에 넣지 않아요'); };
  var del = function (id) { var l = M.lecture(id); S.confirm({ title: '저장한 강의를 지울까요?', lines: [M.sn(l.subj) + ' ' + l.pos + '강 ' + l.title, '시청 기록은 그대로 남습니다.'], ok: '지우기', onOk: function () { M.toggleOffline(id); S.toast('저장한 강의를 지웠어요'); } }); };
  R.acts['v-save'] = function (d) { var has = M.acct().offline.some(function (o) { return o.lec === d.id; }); if (has) return del(d.id); M.toggleOffline(d.id); S.toast('저장했어요 · 12월 22일까지 인터넷 없이 볼 수 있어요', { act: 'go', id: 'saved', label: '보기' }); };
  R.acts['sv-del'] = function (d) { del(d.id); };

  A.screens.saved = function () {
    var a = M.acct(), own = M.mySaved(a), mb = own.reduce(function (t, o) { return t + o.mb; }, 0);
    return { title: '저장한 강의', lined: true, html: A.head('저장한 강의', '', own.length ? '저장한 날부터 7일 동안 인터넷 없이 볼 수 있어요.' : '') + (own.length ? '<p class="rm-n pad" style="padding-bottom:22px"><strong style="font-size:26px;line-height:36px">사용 중 ' + mb + 'MB · ' + own.length + '개</strong></p><ul class="rows">' + own.map(function (o) { var l = M.lecture(o.lec), n = D.diff(DATA.TODAY, o.until); return '<li class="row" style="padding-right:12px"><a class="m" href="#/lecture/' + l.id + '"><span class="t">' + esc(l.title) + '</span><span class="s">' + M.snh(l.subj) + ' ' + l.pos + '강 · ' + o.mb + 'MB</span><span class="s">' + n + '일 남음 · ' + F.md(o.until) + '까지</span></a><button type="button" class="iconbtn" data-act="sv-del" data-id="' + l.id + '" aria-label="' + esc(l.title) + ' 삭제">' + icon('trash') + '</button></li>'; }).join('') + '</ul><p class="pad" style="padding-top:22px;font-size:15px;line-height:22px;color:var(--sub)">인터넷 없이 본 기록은 다음에 연결될 때 합쳐서 완강을 판정합니다.</p>' : A.empty('저장한 강의가 없어요. 강의 화면에서 ‘강의 저장’을 누르면 여기에 모입니다.', '강의 고르기', 'lectures')) };
  };

  A.screens.materials = function () {
    var s = S.store.get(), me = M.student(s.session.app);
    return { title: '학습 자료실', lined: true, html: A.head('학습 자료실', '', '받은 PDF에는 이름과 학번이 찍혀요.') + '<ul class="rows">' + M.myMaterials(M.acct()).map(function (m) { var got = s.pdfIssues.find(function (x) { return x.mat === m.id && x.no === me.no; }); return '<li class="row"><span class="m"><span class="t">' + esc(m.title) + '</span><span class="s">' + M.snh(m.subj) + ' · ' + m.pages + '쪽' + (got ? ' · ' + F.mdShort(got.at.slice(0, 10)) + ' 받음' : '') + '</span></span><button type="button" class="btn line" style="padding:0 14px" data-act="pdf" data-id="' + m.id + '" aria-label="' + esc(m.title) + ' PDF 받기">' + icon('down2') + '받기</button></li>'; }).join('') + '</ul><div class="gap"></div>' };
  };
  var issue = null;
  R.acts.pdf = function (d) {
    var m = S.store.get().materials.find(function (x) { return x.id === d.id; }), me = M.student(S.store.get().session.app), who = me.name + ' · ' + me.no + ' · ' + F.dt(DATA.NOW);
    var draw = function () {
      issue = { m: m, who: who, me: me, p: 1 }; M.issuePdf(m.id);
      S.sheet({ title: m.title, body: '<p style="margin-bottom:14px">' + esc(S.josa('‘' + who + '’', '이/가')) + ' 모든 쪽에 찍힙니다.</p><img class="prevw" id="pdf-v"><div class="pdfnav"><button type="button" class="iconbtn" data-act="pdf-p" data-id="-1" aria-label="앞쪽">' + icon('back') + '</button><span id="pdf-n" aria-live="polite"></span><button type="button" class="iconbtn" data-act="pdf-p" data-id="1" aria-label="뒤쪽">' + icon('next') + '</button></div>', foot: '<button type="button" class="btn" data-act="pdf-save">파일로 저장</button>' }); show();
    };
    if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('700 40px "DemoKit Sans KR"'), document.fonts.load('400 40px "DemoKit Sans KR"')]).then(draw, draw); else draw();
  };
  function show() {
    var v = document.getElementById('pdf-v'), b = document.querySelectorAll('[data-act=pdf-p]'); v.src = S.page(issue.m, issue.who, issue.p).toDataURL('image/jpeg', 0.8); v.alt = '워터마크가 찍힌 ' + issue.p + '쪽';
    document.getElementById('pdf-n').textContent = issue.p + ' / ' + issue.m.pages + '쪽'; b[0].disabled = issue.p === 1; b[1].disabled = issue.p === issue.m.pages;
  }
  R.acts['pdf-p'] = function (d) { issue.p = Math.max(1, Math.min(issue.m.pages, issue.p + +d.id)); show(); };
  R.acts['pdf-save'] = function (d, el) {
    var m = issue.m, me = issue.me; el.disabled = true; el.textContent = m.pages + '쪽 만드는 중';
    S.pdf(m, issue.who, function (blob) { S.download(m.title.replace(/\s/g, '_') + '_' + me.no + '.pdf', blob); S.close(); S.toast('PDF ' + m.pages + '쪽을 저장했어요 · 발급 기록이 남았습니다'); });
  };
})();
