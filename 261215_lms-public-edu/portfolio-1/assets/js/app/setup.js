/* 학습 설정 4단계: 학년 → 목표 시기 → 페이스 → 반영할 것 */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, A = S.app, DATA = S.data, P = S.plan, F = S.fmt, esc = S.esc, icon = S.icon;
  var Q = ['지금 학년을 골라 주세요', '언제 시험을 목표로 하나요?', '한 주에 얼마나 공부할까요?', '계획에 반영할 것을 확인해 주세요'];
  function draft(ui) {
    if (!ui.d) { var a = M.acct(), p = a.plan || a.draft; ui.d = { grade: p.grade || '', goal: p.goal || '', pace: p.pace || '', levels: Object.assign({}, p.levels), off: (p.off || []).slice(), books: Object.assign({}, p.books) }; ui.step = 1; }
    return ui.d;
  }
  var calc = function (d, over) { return M.plan(M.acct(), Object.assign({}, d, over || {})); };
  function options(d, step) {   // { k, v, t 큰 글자, s 보조, e 오른쪽, n 오른쪽 아래, bad, id testid }
    if (step === 1) return P.GRADES.map(function (g) { return { k: 'grade', v: g, t: g === '졸업' ? '졸업생' : '고등학교 ' + g.slice(1) + '학년', s: g === '졸업' ? '매주 같은 시간을 씁니다' : '학교 시험 기간에는 절반만 공부합니다' }; });
    if (step === 2) return P.GOALS.map(function (g) { return { k: 'goal', v: g.id, t: g.name, s: F.md(g.date) + ' 필기시험', e: Math.floor(S.date.diff(DATA.TODAY, g.date) / 7) + '주 남음' }; });
    return P.PACES.map(function (p) { var r = calc(d, { pace: p.id }); return { k: 'pace', v: p.id, t: p.name, s: '한 주 ' + p.hours + '시간 · ' + F.mdShort(r.end) + ' 끝', e: '총 ' + r.total + '주', n: r.gapWeeks + '주 ' + (r.over ? '초과' : '여유'), bad: r.over, id: 'pace-' + p.id }; });
  }
  function last(d) {
    return '<div class="s4"><h2 class="sec">과목별 수준</h2><p class="pad s4n">진단 결과를 넣어 두었어요. 다르면 바꿔 주세요.</p>' + P.STUDY.map(function (k) { return '<div class="lv"><span>' + M.snh(k) + '</span><div class="seg" role="radiogroup" aria-label="' + M.snh(k) + ' 수준">' + ['high', 'mid', 'low'].map(function (l) { return '<button type="button" role="radio" aria-checked="' + (d.levels[k] === l) + '" data-act="st-level" data-s="' + k + '" data-id="' + l + '" data-k="lv-' + k + l + '">' + P.LEVELS[l].name + '</button>'; }).join('') + '</div></div>'; }).join('') +
      '<h2 class="sec">공부하지 못하는 요일</h2><div class="wdays">' + [0, 1, 2, 3, 4, 5, 6].map(function (i) { var on = d.off.indexOf(i) >= 0; return '<button type="button" role="checkbox" aria-checked="' + on + '" data-act="st-off" data-id="' + i + '" data-k="off-' + i + '" aria-label="' + F.wd(i) + '요일">' + F.wd(i) + (on ? '<small>쉼</small>' : '') + '</button>'; }).join('') + '</div>' +
      '<h2 class="sec">교재 받는 날</h2><div class="pad" data-form>' + ['major', 'math', 'problem'].map(function (k) { return '<div class="bk"><label for="bk-' + k + '">' + M.snh(k) + '</label><input type="date" id="bk-' + k + '" data-change="st-book" data-s="' + k + '" value="' + (d.books[k] || '') + '" min="2026-11-01" max="2027-12-31"></div>'; }).join('') + '</div></div>';
  }
  function cta(ui, d) {
    var ok = ui.step === 4 || d[['grade', 'goal', 'pace'][ui.step - 1]];
    return '<div class="cta' + (ui.step > 1 ? ' two' : '') + '">' + (ui.step > 1 ? '<button type="button" class="btn line" data-act="st-prev">이전</button>' : '') + '<button type="button" class="btn" ' + (ui.step === 4 ? 'data-act="st-create" data-testid="setup-create">계획 만들기' : 'data-act="st-next" data-testid="setup-next"' + (ok ? '' : ' disabled') + '>다음') + '</button></div>';
  }
  /* 지금까지 고른 값의 결과. 단추 바로 위에 늘 같은 모양으로 둔다 */
  function result(d) {
    if (!d.grade || !d.goal || !d.pace) return '';
    var r = calc(d);
    return '<div class="st-r" aria-live="polite"><p><b>총 ' + r.total + '주</b> ' + F.md(r.end) + '에 끝나요</p><p class="' + (r.over ? 'bad' : '') + '">' + (r.over ? icon('alert') : '') + '시험보다 ' + r.gapWeeks + '주 ' + (r.over ? '늦게' : '일찍') + ' 끝나요</p></div>';
  }
  A.screens.setup = function (p, ui) {
    var d = draft(ui), s = ui.step, q = Q[s - 1];
    return { title: '학습 설정', top: 'close', topText: M.acct().plan ? '학습 설정 다시 하기' : '처음 시작 설정', progress: s * 25, right: '<span class="right">' + s + ' / 4</span>',
      html: '<div class="q st-q"><h1 data-testid="screen-title" tabindex="-1">' + q + '</h1></div>' + (s === 4 ? last(d) : '<div class="st-o" role="radiogroup" aria-label="' + q + '">' + options(d, s).map(function (o) {
        var on = d[o.k] === o.v;
        return '<div class="opt' + (on ? ' on' : '') + '"><button type="button" class="pick" role="radio" aria-checked="' + on + '" data-act="st-pick" data-s="' + o.k + '" data-id="' + o.v + '"' + (o.id ? ' data-testid="' + o.id + '"' : ' data-k="o-' + o.v + '"') + '><span class="mk48">' + (on ? icon('check') : '') + '</span><span class="m"><b>' + o.t + '</b><small>' + o.s + '</small></span>' + (o.e ? '<span class="e">' + o.e + (o.n ? '<small class="' + (o.bad ? 'bad' : '') + '">' + o.n + '</small>' : '') + '</span>' : '') + '</button></div>';
      }).join('') + '</div>'), bottom: '<div class="btm">' + result(d) + cta(ui, d) + '</div>' };
  };
  var repaint = function (top) { R.paint(); if (top) { document.getElementById('scroll').scrollTop = 0; var h = document.querySelector('[data-testid=screen-title]'); if (h) h.focus({ preventScroll: true }); } };
  R.acts['st-pick'] = function (d) { R.ui.d[d.s] = d.id; repaint(); };
  R.acts['st-next'] = function () { R.ui.step++; repaint(1); };
  R.acts['st-prev'] = function () { R.ui.step--; repaint(1); };
  R.acts['st-level'] = function (d) { R.ui.d.levels[d.s] = d.id; repaint(); };
  R.acts['st-off'] = function (d) { var o = R.ui.d.off, i = o.indexOf(+d.id); if (i >= 0) o.splice(i, 1); else if (o.length >= 6) return S.toast('공부할 요일이 하루는 있어야 해요'); else o.push(+d.id); repaint(); };
  R.live['st-book'] = function (e) { if (e.value) { R.ui.d.books[e.dataset.s] = e.value; repaint(); } else e.value = R.ui.d.books[e.dataset.s] || ''; };
  R.acts['st-create'] = function () {
    var d = R.ui.d, was = M.acct().plan ? M.plan() : null, now = calc(d);
    M.createPlan(d); R.go('roadmap'); S.toast(was && was.total !== now.total ? '계획을 바꿨어요 · ' + was.total + '주 → ' + now.total + '주' : '계획을 만들었어요 · 총 ' + now.total + '주');
  };
})();
