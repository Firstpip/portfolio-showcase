/* 학습 로드맵 */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, A = S.app, DATA = S.data, P = S.plan, F = S.fmt, esc = S.esc, icon = S.icon;
  var name = function (k) { return M.snh(k); };
  function paceSeg(a) { return '<div class="seg" role="radiogroup" aria-label="학습 페이스">' + P.PACES.map(function (p) { return '<button type="button" role="radio" aria-checked="' + (a.plan.pace === p.id) + '" data-act="pace" data-id="' + p.id + '" data-k="pace-' + p.id + '">' + p.name + '</button>'; }).join('') + '</div>'; }
  R.acts.pace = function (d) { M.setPace(d.id); var pl = M.plan(); S.toast(S.josa(P.pace(d.id).name, '로') + ' 바꿨어요 · 총 ' + pl.total + '주, ' + F.md(pl.end) + '에 끝나요'); };
  function verdict(a, pl) {
    var r = pl.over && M.recommend(a);
    return '<p class="vd' + (pl.over ? ' bad' : '') + '">' + icon(pl.over ? 'alert' : 'check') + '<span><b>' + pl.gapWeeks + '주 ' + (pl.over ? '초과' : '여유') + '</b> ' + F.mdShort(pl.goal.date) + ' 시험보다 ' + (pl.over ? '늦게' : '일찍') + ' 끝나요</span></p>' + (r ? '<button type="button" class="txtbtn" data-act="pace" data-id="' + r.pace.id + '">' + S.josa('‘' + r.pace.name + '’', '로') + ' 바꾸면 ' + F.md(r.result.end) + '에 끝나요' + icon('next') + '</button>' : '');
  }
  /* 전체 흐름 띠: 한 칸이 한 주. 지난 주 · 이번 주 · 남은 주 · 여유(또는 시험 뒤로 넘긴 주) */
  function band(a, pl) {
    var done = a.past.length, first = done ? a.past[0].start : pl.weeks[0].start, n = pl.total + (pl.over ? 0 : pl.gapWeeks), late = pl.over ? pl.total - pl.gapWeeks : n, cells = '', months = '', seen = '';
    for (var i = 0; i < n; i++) {
      var m = S.date.add(first, i * 7).slice(0, 7), c = i < done ? 'p' : i === done ? 'n' : i >= pl.total ? 'f' : i >= late ? 'x' : '';
      cells += '<i class="' + c + '"></i>';
      if (m !== seen) { if (n - i > 1) months += '<span style="left:' + i / n * 100 + '%">' + +m.slice(5) + '월</span>'; seen = m; }
    }
    var key = [done ? ['p', '지난 ' + done + '주'] : 0, ['n', '이번 주'], ['', '남은 ' + (pl.total - done - 1 - (pl.over ? pl.gapWeeks : 0)) + '주'], pl.gapWeeks ? (pl.over ? ['x', '초과 ' + pl.gapWeeks + '주'] : ['f', '여유 ' + pl.gapWeeks + '주']) : 0].filter(Boolean);
    return '<div class="band"><div class="bd-c" aria-hidden="true">' + cells + '</div><div class="bd-m' + (n > 26 ? ' tight' : '') + '" aria-hidden="true">' + months + '</div><p class="bd-k">' + key.map(function (k) { return '<span><i class="' + k[0] + '"></i>' + k[1] + '</span>'; }).join('') + '</p></div>';
  }
  function marks(w) { return (w.books.length ? '<span class="tag">' + w.books.map(name).join(', ') + ' 교재 도착</span>' : '') + (w.exam ? '<span class="tag">학교 시험 기간</span>' : '') + (w.idle ? '<span class="tag">교재를 기다리는 시간 ' + w.idle + '시간</span>' : ''); }
  function detail(a, pl, w) {
    var L = M.weekLectures(a, pl, w);
    return '<dl class="wk-d">' + w.items.map(function (i) { return '<div><dt>' + name(i.subj) + (L[i.subj] ? '<small>' + L[i.subj] + '</small>' : '') + '</dt><dd>' + i.h + '시간</dd></div>'; }).join('') + (w.days < 7 ? '<div><dt>공부하는 날</dt><dd>' + w.days + '일</dd></div>' : '') + '</dl>';
  }
  function past(a) { return A.rows(a.past.map(function (w) { var t = w.items.reduce(function (x, i) { return x + i.h; }, 0); return A.row({ t: w.no + '주차 · ' + F.range(w.start, S.date.add(w.start, 6)), s: w.items.map(function (i) { return M.sn(i.subj) + ' ' + i.h; }).join(' · '), e: t + '시간' }); })); }
  function pastBlock(a, ui) { return a.past.length ? '<div class="pad" style="padding-top:14px"><button type="button" class="txtbtn dark" data-act="rm-past" aria-expanded="' + !!ui.past + '">지난 ' + a.past.length + '주 기록' + icon(ui.past ? 'up' : 'down') + '</button></div>' + (ui.past ? past(a) : '') : ''; }
  R.acts['rm-past'] = function () { R.ui.past = !R.ui.past; R.paint(); };
  R.acts['rm-week'] = function (d) { R.ui.open = R.ui.open === +d.id ? 0 : +d.id; R.paint(); };

  /* 주차 행: 원에 주차, 첫 줄에 기간과 시간, 둘째 줄에 과목별 시간 */
  function weekRow(a, pl, w, i, on) {
    return '<li class="wk' + (on ? ' on' : '') + '"><button type="button" class="wk-h" data-act="rm-week" data-id="' + w.no + '" data-k="wk-' + w.no + '" aria-expanded="' + on + '"><span class="mk48' + (i ? '' : ' now') + '">' + w.no + '<small>주</small></span><span class="m"><span class="l1"><span class="t">' + F.range(w.start, w.end) + '</span><span class="e">' + w.hours + '시간</span></span><span class="s">' + (i ? '' : '<em>이번 주</em>') + (on ? '' : w.items.map(function (x) { return '<span class="nw">' + name(x.subj) + ' ' + x.h + '</span>'; }).join(' · ')) + '</span></span>' + icon(on ? 'up' : 'down') + '</button>' + (marks(w) ? '<p class="wk-m">' + marks(w) + '</p>' : '') + (on ? detail(a, pl, w) : '') + '</li>';
  }
  A.screens.roadmap = function (p, ui) {
    var a = M.acct(); if (!a.plan) return Object.assign(A.needPlan('학습 로드맵', '아직 만든 계획이 없어요. 네 가지만 고르면 주차별로 나눠 드립니다.'), { top: 'main', tab: 'roadmap', lined: true });
    var pl = M.plan(a); if (ui.open === undefined) ui.open = pl.weeks[0].no;
    return { title: '학습 로드맵', top: 'main', tab: 'roadmap', lined: true, html: A.head('학습 로드맵') +
      '<div class="pad"><p class="rm-n"><strong>총 <span data-testid="plan-weeks">' + pl.total + '</span>주</strong><span><b data-testid="plan-end">' + F.md(pl.end) + '</b>에 끝나요</span></p>' + verdict(a, pl) + band(a, pl) + '</div>' + paceSeg(a) + '<div style="height:22px"></div><ul class="rows">' +
      pl.weeks.map(function (w, i) { return weekRow(a, pl, w, i, ui.open === w.no); }).join('') + '</ul>' + pastBlock(a, ui) +
      '<div class="pad" style="padding-top:14px;padding-bottom:28px"><a class="btn line" href="#/setup" style="width:100%;min-height:58px">학년·목표·교재 바꾸기</a></div>' };
  };
})();
