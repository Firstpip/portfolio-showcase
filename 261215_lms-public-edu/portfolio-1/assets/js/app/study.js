/* 캘린더, 학습 기록, 진단 결과 */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, A = S.app, DATA = S.data, P = S.plan, F = S.fmt, D = S.date, esc = S.esc, icon = S.icon;
  var subjOpts = function () { return Object.keys(P.SUBJECTS).concat(M.mySubjects(M.acct()).filter(function (x) { return !x.map; }).map(function (x) { return x.id; })).map(function (k) { return [k, M.sn(k)]; }); };

  A.screens.calendar = function (p, ui) {
    var a = M.acct();
    ui.day = ui.day || (/^\d{4}-\d\d-\d\d$/.test(p[0] || '') ? p[0] : DATA.TODAY); ui.ym = ui.ym || ui.day.slice(0, 7);
    var first = ui.ym + '-01', start = D.monday(first), cells = '', n = 0, items = M.dayItems(a, ui.day);
    var last = D.add(D.add(first, 31).slice(0, 7) + '-01', -1), rows = Math.ceil((D.dow(first) + +last.slice(8)) / 7);
    for (var i = 0; i < rows * 7; i++) {
      var d = D.add(start, i); if (d.slice(0, 7) !== ui.ym) { cells += '<span></span>'; continue; }
      var it = M.dayItems(a, d), ev = it.some(function (x) { return x.kind !== '계획' && x.kind !== '할 일' && x.kind !== '기록'; }), st = it.some(function (x) { return x.kind === '계획' || x.kind === '할 일' || x.kind === '기록'; });
      cells += '<button type="button" data-act="cal-day" data-id="' + d + '" data-k="d-' + d + '" aria-pressed="' + (d === ui.day) + '" class="' + (D.dow(d) === 6 ? 'off ' : '') + (d === DATA.TODAY ? 'today' : '') + '" aria-label="' + F.mdw(d) + ' ' + it.length + '건"><i>' + (+d.slice(8)) + '</i><u>' + (st ? '<b></b>' : '') + (ev ? '<b class="k"></b>' : '') + '</u></button>'; n++;
    }
    var h = A.head('학습 캘린더') + '<div class="calnav"><strong>' + (+ui.ym.slice(0, 4)) + '년 ' + F.month(ui.ym) + '</strong><div><button type="button" class="iconbtn" data-act="cal-move" data-id="-1" aria-label="이전 달"' + (ui.ym <= '2026-11' ? ' disabled style="opacity:.35"' : '') + '>' + icon('back') + '</button><button type="button" class="iconbtn" data-act="cal-move" data-id="1" aria-label="다음 달">' + icon('next') + '</button></div></div><div class="cal">' + '월화수목금토일'.split('').map(function (w) { return '<span>' + w + '</span>'; }).join('') + cells + '</div>';
    h += '<div class="sec flex"><h2 style="font-size:18px">' + F.mdw(ui.day) + ' · ' + items.length + '건</h2><button type="button" class="txtbtn" data-act="ev-new">' + icon('plus') + '일정 추가</button></div>';
    h += items.length ? '<ul class="rows" style="margin-top:8px">' + items.map(function (x) { return x.id ? '<li class="row"><span class="m"><span class="s">' + x.kind + '</span><span class="t">' + esc(x.title) + '</span><span class="s">' + esc(x.sub) + '</span></span><button type="button" class="iconbtn" data-act="ev-del" data-id="' + x.id + '" aria-label="' + esc(x.title) + ' 삭제">' + icon('trash') + '</button></li>' : '<li><a class="row" href="#/' + x.to + '"><span class="m"><span class="t">' + esc(x.title) + '</span><span class="s">' + x.kind + ' · ' + esc(x.sub) + '</span></span>' + A.chev + '</a></li>'; }).join('') + '</ul>' : '<div class="empty"><p>이날은 일정이 없어요.</p></div>';
    return { title: '학습 캘린더', lined: true, html: h + '<div class="gap"></div>' };
  };
  R.acts['cal-day'] = function (d) { R.ui.day = d.id; R.paint(); };
  R.acts['cal-move'] = function (d) { var t = D.add(R.ui.ym + '-15', 30 * d.id).slice(0, 7); R.ui.ym = t; R.ui.day = t === DATA.TODAY.slice(0, 7) ? DATA.TODAY : t + '-01'; R.paint(); };
  R.acts['ev-new'] = function () { S.sheet({ title: '일정 추가', body: S.field({ name: 'title', label: '무슨 일인가요?', ph: '예: 가족 여행' }) + S.field({ name: 'date', label: '날짜', type: 'date', value: R.ui.day, attrs: ' min="' + DATA.TODAY + '"' }) + S.field({ name: 'time', label: '시작 시각 (없으면 비워 두기)', type: 'time' }) + S.check({ name: 'block', label: '이날은 공부를 쉬어요', on: true }), foot: '<button type="button" class="btn" data-submit data-act="ev-save">추가</button>' }); };
  R.acts['ev-save'] = function (d, el) {
    var f = S.formOf(el), v = S.values(f), e = {}; if (!v.title) e.title = '일정 이름을 적어 주세요.'; if (!v.date) e.date = '날짜를 골라 주세요.'; else if (v.date < DATA.TODAY) e.date = '오늘부터 고를 수 있어요.';
    if (S.errors(f, e)) return;
    var a = M.acct(), wk = function () { return a.plan ? M.plan().weeks.find(function (w) { return v.date >= w.start && v.date <= w.end; }) : null; }, b = wk(), was = a.plan && M.plan().total;
    S.close(); R.ui.day = v.date; R.ui.ym = v.date.slice(0, 7); M.addEvent(v); var n = wk();
    S.toast(b && n && b.hours !== n.hours ? n.no + '주차 공부를 ' + F.dur(b.hours * 60) + '에서 ' + S.josa(F.dur(n.hours * 60), '로') + ' 줄였어요' + (M.plan().total !== was ? ' · 총 ' + M.plan().total + '주' : '') : '일정을 추가했어요');
  };
  R.acts['ev-del'] = function (d) { var e = M.acct().events.find(function (x) { return x.id === d.id; }); S.confirm({ title: '일정을 지울까요?', lines: [F.mdw(e.date) + ' · ' + e.title, e.block ? '그 주의 공부 시간이 다시 늘어납니다.' : '공부 시간은 바뀌지 않습니다.'], ok: '지우기', onOk: function () { M.removeEvent(d.id); S.toast('일정을 지웠어요'); } }); };

  A.screens.records = function (p, ui) {
    var a = M.acct(), m0 = D.monday(DATA.TODAY), groups = [], i;
    ui.mode = ui.mode || 'week';
    if (ui.mode === 'week') for (i = 4; i >= 0; i--) { var s = D.add(m0, -7 * i); groups.push({ k: s, from: s, to: D.add(s, 6), label: i ? F.mdShort(s) : '이번 주', name: i ? F.range(s, D.add(s, 6)) : '이번 주' }); }
    else ['2026-11', '2026-12'].forEach(function (k) { groups.push({ k: k, from: k + '-01', to: k + '-31', label: F.month(k), name: F.month(k) }); });
    groups.forEach(function (g) { g.logs = M.logsIn(a, g.from, g.to); g.min = M.sumMin(g.logs); });
    var max = Math.max.apply(null, groups.map(function (g) { return g.min; }).concat(60)), cur = groups.find(function (g) { return g.k === ui.sel; }) || groups[groups.length - 1], by = {};
    cur.logs.forEach(function (l) { by[l.subj] = (by[l.subj] || 0) + l.min; });
    var h = A.head('학습 기록') + '<div class="seg" role="tablist">' + [['week', '주간'], ['month', '월간']].map(function (x) { return '<button type="button" role="tab" aria-selected="' + (ui.mode === x[0]) + '" data-act="rec-mode" data-id="' + x[0] + '" data-k="m-' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    h += '<p class="rm-n pad" style="padding-top:28px"><strong style="font-size:26px;line-height:36px">' + cur.name + ' ' + F.dur(cur.min) + '</strong></p><div class="bars">' + groups.map(function (g) { return '<button type="button" data-act="rec-sel" data-id="' + g.k + '" data-k="b-' + g.k + '" aria-pressed="' + (g === cur) + '">' + '<em>' + (F.dur(g.min).replace(' ', '</em><em>')) + '</em><i style="height:' + Math.round(g.min / max * 92) + 'px"></i><span>' + g.label + '</span></button>'; }).join('') + '</div>';
    h += '<dl>' + Object.keys(by).map(function (k) { return '<div class="kv"><dt>' + M.snh(k) + '</dt><dd>' + F.dur(by[k]) + '</dd></div>'; }).join('') + '</dl>';
    h += '<div class="sec flex"><h2 style="font-size:18px">기록 ' + cur.logs.length + '개</h2><button type="button" class="txtbtn" data-act="rec-new">' + icon('plus') + '기록 추가</button></div>';
    h += cur.logs.length ? '<ul class="rows" style="margin-top:8px">' + cur.logs.slice().reverse().sort(function (x, y) { return x.date < y.date ? 1 : x.date > y.date ? -1 : 0; }).map(function (l) { return '<li class="row"><span class="m"><span class="t" style="font-size:16px">' + esc(l.title) + '</span><span class="s">' + F.mdShort(l.date) + ' · ' + M.snh(l.subj) + '</span></span><span class="e"><b style="font-size:16px">' + F.dur(l.min) + '</b></span>' + (l.src === 'manual' ? '<button type="button" class="iconbtn" data-act="rec-del" data-id="' + l.id + '" aria-label="' + esc(l.title) + ' 기록 삭제">' + icon('trash') + '</button>' : '') + '</li>'; }).join('') + '</ul>' : '<div class="empty"><p>아직 기록이 없어요. 할 일을 마치거나 직접 추가하면 여기에 쌓입니다.</p></div>';
    return { title: '학습 기록', lined: true, html: h + '<div class="gap"></div>' };
  };
  R.acts['rec-mode'] = function (d) { R.ui.mode = d.id; R.ui.sel = null; R.paint(); };
  R.acts['rec-sel'] = function (d) { R.ui.sel = d.id; R.paint(); };
  R.acts['rec-new'] = function () { S.sheet({ title: '기록 추가', body: S.field({ name: 'subj', label: '과목', type: 'select', opts: subjOpts(), value: 'math' }) + S.field({ name: 'title', label: '공부한 내용', ph: '예: 증감률 문제 20개' }) + S.field({ name: 'min', label: '공부한 시간(분)', type: 'number', attrs: ' inputmode="numeric" min="1" max="600"' }) + S.field({ name: 'date', label: '날짜', type: 'date', value: DATA.TODAY, attrs: ' max="' + DATA.TODAY + '"' }), foot: '<button type="button" class="btn" data-submit data-act="rec-save">추가</button>' }); };
  R.acts['rec-save'] = function (d, el) { var f = S.formOf(el), v = S.values(f), e = {}; v.min = +v.min; if (!v.title) e.title = '공부한 내용을 적어 주세요.'; if (!(v.min > 0 && v.min <= 600)) e.min = '1분부터 600분까지 적어 주세요.'; if (!v.date || v.date > DATA.TODAY) e.date = '오늘까지의 날짜를 골라 주세요.'; if (S.errors(f, e)) return; S.close(); M.addLog(v); S.toast('기록을 추가했어요' + (P.SUBJECTS[v.subj] ? ' · 이번 주 ' + M.weekRate(M.acct()) + '%' : '')); };
  R.acts['rec-del'] = function (d) { S.confirm({ title: '기록을 지울까요?', lines: ['지운 시간은 달성률에서도 빠집니다.'], ok: '지우기', onOk: function () { M.removeLog(d.id); S.toast('기록을 지웠어요'); } }); };

  A.screens.diagnosis = function (p, ui) {
    var a = M.acct(), pl = a.plan || a.draft, order = ['math', 'major', 'problem', 'lang', 'resource'], hrs = P.subjectHours({ levels: pl.levels }), TXT = { high: '강의 시간을 줄였어요', low: '시간을 더 배정했어요' };
    ui.s = ui.s || order.find(function (k) { return pl.levels[k] === 'low'; }) || 'math';
    return { title: '진단 결과', lined: true, html: A.head('진단 결과', '', a.plan ? '과목을 누르면 약한 단원과 로드맵에 반영된 시간이 보여요.' : '과목을 누르면 약한 단원이 보여요. 학습 계획을 만들면 이 시간이 로드맵에 들어가요.') + '<ul class="rows">' + order.map(function (k) {
      var g = DATA.DIAG[a.id][k], lv = pl.levels[k], on = ui.s === k;
      return '<li><button type="button" class="row" data-act="dg" data-id="' + k + '" data-k="dg-' + k + '" aria-expanded="' + on + '"><span class="m"><span class="t">' + M.snh(k) + ' · ' + P.LEVELS[lv].name + '</span><span class="s">' + hrs[k] + '시간 배정</span></span>' + icon(on ? 'up' : 'down') + '</button>' + (on ? '<div class="pad" style="padding-bottom:22px"><p style="line-height:26px;margin-bottom:14px">' + g.note + '</p>' + g.weak.map(function (w) { return '<div style="padding:8px 0"><p style="display:flex;justify-content:space-between;color:var(--ink)"><span>' + w[0] + '</span><span>정답률 ' + w[1] + '%</span></p><span class="bar" style="margin-top:4px"><i style="width:' + w[1] + '%"></i></span></div>'; }).join('') + '<p class="softbox" style="margin-top:14px">' + (hrs[k] === P.SUBJECTS[k].base ? '<b>기본 ' + hrs[k] + '시간</b>을 그대로 배정했어요.' : '기본 ' + P.SUBJECTS[k].base + '시간 → <b>' + hrs[k] + '시간</b>. ' + TXT[lv] + '.') + '</p></div>' : '') + '</li>';
    }).join('') + '</ul><div class="cta"><a class="btn line" href="#/setup">과목별 수준 바꾸기</a></div>' };
  };
  R.acts.dg = function (d) { R.ui.s = R.ui.s === d.id ? 'none' : d.id; R.paint(); };
})();
