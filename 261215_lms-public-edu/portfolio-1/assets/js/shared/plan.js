/* 학습 계획 계산. 화면·저장소와 무관한 순수 함수만 둔다. 식은 plan.md '계산식'.
 * 날짜는 'YYYY-MM-DD' 문자열, 계산은 UTC로만 한다(기기 시계를 읽지 않음). */
(function (root) {
  'use strict';
  var S = root.S = root.S || {};
  var DAY = 86400000;
  var D = S.date = {
    ts: function (d) { var p = d.split('-'); return Date.UTC(+p[0], p[1] - 1, +p[2]); },
    iso: function (t) { return new Date(t).toISOString().slice(0, 10); },
    add: function (d, n) { return D.iso(D.ts(d) + n * DAY); },
    diff: function (a, b) { return Math.round((D.ts(b) - D.ts(a)) / DAY); },      // a → b 일수
    dow: function (d) { return (new Date(D.ts(d)).getUTCDay() + 6) % 7; },          // 0=월 … 6=일
    monday: function (d) { return D.add(d, -D.dow(d)); }
  };

  var P = S.plan = {};
  P.SUBJECTS = {
    major: { name: '전공 기초', base: 28, book: true },
    math: { name: '수리능력', base: 30, book: true },
    problem: { name: '문제해결능력', base: 26, book: true },
    lang: { name: '의사소통능력', base: 24 },
    resource: { name: '자원관리능력', base: 16 },
    mock: { name: '모의시험', base: 20 },
    interview: { name: '면접 준비', base: 16 }
  };
  P.STUDY = ['major', 'math', 'problem', 'lang', 'resource'];
  P.LAST = ['mock', 'interview'];
  P.PACES = [
    { id: 'slow', name: '천천히', hours: 6 }, { id: 'normal', name: '보통', hours: 10 },
    { id: 'fast', name: '빠르게', hours: 15 }, { id: 'intense', name: '집중', hours: 22 }
  ];
  P.GOALS = [
    { id: '2027h1', name: '2027 상반기', date: '2027-04-24' },
    { id: '2027h2', name: '2027 하반기', date: '2027-09-18' },
    { id: '2028h1', name: '2028 상반기', date: '2028-04-22' }
  ];
  P.GRADES = ['고1', '고2', '고3', '졸업'];
  P.LEVELS = { high: { name: '상', k: 0.7 }, mid: { name: '중', k: 1 }, low: { name: '하', k: 1.2 } };
  P.SCHOOL_EXAMS = [['2026-12-07', '2026-12-18'], ['2027-04-19', '2027-04-30'], ['2027-06-28', '2027-07-09'], ['2027-10-04', '2027-10-15'], ['2027-12-06', '2027-12-17']];

  P.round = function (x) { return Math.floor(2 * x + 0.5) / 2; };
  P.pace = function (id) { return P.PACES.find(function (p) { return p.id === id; }); };
  P.goal = function (id) { return P.GOALS.find(function (g) { return g.id === id; }); };

  P.subjectHours = function (input) {
    var out = {};
    Object.keys(P.SUBJECTS).forEach(function (k) {
      var lv = P.LEVELS[(input.levels || {})[k]] || P.LEVELS.mid;
      out[k] = P.round(P.SUBJECTS[k].base * (P.STUDY.indexOf(k) >= 0 ? lv.k : 1));
    });
    return out;
  };

  /* input: {grade, goal, pace, levels, off:[0~6], books:{major,math,problem}, blocked:[날짜], done:{과목:시간}, past:지난 주 수, from:기준일} */
  P.build = function (input) {
    var total = P.subjectHours(input), left = {}, pace = P.pace(input.pace).hours;
    Object.keys(total).forEach(function (k) { left[k] = Math.max(0, total[k] - ((input.done || {})[k] || 0)); });
    var weeks = [], start = D.monday(input.from), no = input.past || 0;
    var remain = function () { return Object.keys(left).reduce(function (a, k) { return a + left[k]; }, 0); };
    while (remain() > 0 && weeks.length < 400) {
      var end = D.add(start, 6), shut = {};
      (input.off || []).forEach(function (o) { shut[o] = 1; });
      (input.blocked || []).forEach(function (d) { if (d >= start && d <= end) shut[D.dow(d)] = 1; });
      var days = 7 - Object.keys(shut).length;
      var exam = input.grade !== '졸업' && P.SCHOOL_EXAMS.some(function (e) { return e[0] <= end && e[1] >= start; });
      var hours = P.round(pace * days / 7 * (exam ? 0.5 : 1)), rest = hours, use = {};
      var give = function (k, h) { h = Math.min(h, left[k], rest); if (h > 0) { left[k] -= h; rest -= h; use[k] = (use[k] || 0) + h; } };
      var open = P.STUDY.filter(function (k) { return left[k] > 0 && (!P.SUBJECTS[k].book || !(input.books || {})[k] || input.books[k] <= end); });
      if (open.length) {
        var first = Math.ceil(hours / 2 * 2) / 2, second = hours - first;
        if (open.length === 1) give(open[0], hours); else { give(open[0], first); give(open[1], second); }
        open.forEach(function (k) { give(k, rest); });   // 남는 시간은 앞 과목부터 차례로
      }
      if (P.STUDY.every(function (k) { return left[k] <= 0; })) P.LAST.forEach(function (k) { give(k, rest); });
      no++;
      weeks.push({ no: no, start: start, end: end, hours: hours, days: days, exam: exam, idle: remain() > 0 ? rest : 0,
        items: Object.keys(P.SUBJECTS).filter(function (k) { return use[k]; }).map(function (k) { return { subj: k, h: use[k] }; }),
        books: Object.keys(input.books || {}).filter(function (k) { var b = input.books[k]; return b && b >= start && b <= end; }) });
      start = D.add(start, 7);
    }
    var last = weeks[weeks.length - 1], goal = P.goal(input.goal), endDate = last ? last.end : D.add(D.monday(input.from), -1), gap = D.diff(endDate, goal.date);
    return { weeks: weeks, total: no, end: endDate, goal: goal, over: gap < 0, gapWeeks: gap < 0 ? Math.ceil(-gap / 7) : Math.floor(gap / 7), hours: total };
  };

  // 목표일 안에 끝나는 가장 느린 페이스
  P.recommend = function (input) {
    for (var i = 0; i < P.PACES.length; i++) {
      var r = P.build(Object.assign({}, input, { pace: P.PACES[i].id }));
      if (!r.over) return { pace: P.PACES[i], result: r };
    }
    return null;
  };
})(typeof window === 'undefined' ? globalThis : window);
