/* 업무 규칙. 화면은 여기 있는 함수로만 읽고 쓴다. 지표는 상수가 아니라 목록에서 센다. */
(function (root) {
  'use strict';
  var S = root.S, DATA = S.data, P = S.plan, D = S.date, store = S.store;
  var M = S.api = {};
  var st = function () { return store.get(); };
  var NOW = DATA.NOW, TODAY = DATA.TODAY;

  var clock = function (from, n, r) { return String(from + Math.floor(r() * n)).padStart(2, '0') + ':' + String(Math.floor(r() * 60)).padStart(2, '0'); };   // from시부터 n시간 안의 한 때

  /* ---------- 학생 ---------- */
  M.students = function () {
    var s = st();
    return DATA.students.concat(s.added).map(function (x) { return view(x, s); });
  };
  // cid는 클래스 id, cls는 지금 클래스 이름
  function view(x, s) { var o = Object.assign({}, x, s.students[x.id]), c = M.cls(o.cls); o.cid = o.cls; o.cls = c ? c.name : '반 없음'; return o; }
  M.student = function (id) { var s = st(), f = function (x) { return x.id === id; }, x = DATA.students.find(f) || s.added.find(f); return x && view(x, s); };
  M.nameOf = function (id) { var x = M.student(id); return x ? x.name : id; };
  M.actor = function () { var a = M.staffById(st().session.admin); return a ? a.name : '정다현'; };
  M.updateStudent = function (id, patch, who) {
    var old = M.student(id), label = { name: '이름', phone: '연락처', grade: '학년', cls: '반', parent: '보호자 연락처' }, n = 0;
    store.update(function (s) {
      Object.keys(patch).forEach(function (k) {
        if ((k === 'cls' ? old.cid : old[k] || '') === patch[k]) return; n++;
        if (!s.history[id]) s.history[id] = M.history(id).slice();
        s.history[id].unshift({ at: NOW, who: who || M.actor(), field: label[k], from: old[k] || '—', to: (k === 'cls' ? M.cls(patch[k]).name : patch[k]) || '—' });
        (s.students[id] = s.students[id] || {})[k] = patch[k];
      });
    });
    return n;
  };
  M.history = function (id) { if (st().history[id]) return st().history[id]; var x = M.student(id), r = DATA.rng(+x.no.slice(3) + 5); return [{ at: (x.joined || TODAY) + ' ' + clock(9, 9, r), who: r() < 0.4 ? '안소율' : '정다현', field: '등록', from: '—', to: '수강생 등록' }]; };
  M.importRows = function (rows) {
    store.update(function (s) {
      rows.forEach(function (r) {
        var id = 'x' + (++s.seq);
        s.added.push({ id: id, name: r.name, no: r.no, grade: r.grade, cls: r.cid, phone: r.phone, parent: '', login: '—', away: 0, behind: 0, unpaid: false, joined: TODAY });
        s.history[id] = [{ at: NOW, who: M.actor(), field: '등록', from: '—', to: '엑셀 일괄 등록' }];
      });
    });
  };

  /* ---------- 학습 계획 ---------- */
  M.acct = function (id) { return st().accounts[id || st().session.app || 'han']; };
  M.planInput = function (a, over) {
    var p = Object.assign({}, a.plan || a.draft, over || {}), done = {};
    a.past.forEach(function (w) { w.items.forEach(function (i) { done[i.subj] = (done[i.subj] || 0) + i.h; }); });
    return { grade: p.grade || '졸업', goal: p.goal || '2027h1', pace: p.pace || 'normal', levels: p.levels, off: p.off || [], books: p.books, done: done, past: a.past.length, from: TODAY,
      blocked: a.events.filter(function (e) { return e.block; }).map(function (e) { return e.date; }) };
  };
  M.plan = function (a, over) { a = a || M.acct(); return P.build(M.planInput(a, over)); };
  M.recommend = function (a, over) { return P.recommend(M.planInput(a, over)); };
  M.weekMinutes = function (a) { var w = M.plan(a).weeks[0]; return w ? w.hours * 60 : 0; };
  M.logsIn = function (a, from, to) { return a.logs.filter(function (l) { return l.date >= from && l.date <= to; }); };
  M.sumMin = function (logs) { return logs.reduce(function (t, l) { return t + l.min; }, 0); };
  var onMap = function (logs) { return logs.filter(function (l) { return P.SUBJECTS[l.subj]; }); };   // 로드맵 밖 과목은 계획 계산에 넣지 않는다
  M.weekLogs = function (a) { var m = D.monday(TODAY); return M.logsIn(a, m, D.add(m, 6)); };
  M.weekDone = function (a) { return M.sumMin(onMap(M.weekLogs(a))); };
  M.weekRate = function (a) { var t = M.weekMinutes(a); return t ? Math.min(100, Math.round(M.weekDone(a) / t * 100)) : 0; };
  M.progress = function (a) { var h = M.plan(a).hours, t = Object.keys(h).reduce(function (x, k) { return x + h[k]; }, 0); return Math.min(100, Math.round(M.sumMin(onMap(a.logs)) / 60 / t * 100)); };
  M.streak = function (a) {
    var has = {}; a.logs.forEach(function (l) { has[l.date] = 1; });
    var off = (a.plan && a.plan.off) || [], n = 0, d = TODAY;
    for (var i = 0; i < 400; i++, d = D.add(d, -1)) { if (has[d]) n++; else if (d !== TODAY && off.indexOf(D.dow(d)) < 0) break; }
    return n;
  };
  M.weekLectures = function (a, plan, week) {   // 그 주에 들을 강의 번호 범위
    var out = {};
    week.items.forEach(function (it) {
      if (P.STUDY.indexOf(it.subj) < 0) return;
      var all = 0, before = 0, start = Math.max(0, a.doneUpTo[it.subj] - (it.subj === 'math' && a.id === 'han' ? 1 : 0)), n = M.lectures(it.subj).length - start;
      plan.weeks.forEach(function (w) { w.items.forEach(function (x) { if (x.subj === it.subj) { all += x.h; if (w.no < week.no) before += x.h; } }); });
      var f = start + Math.floor(before / all * n) + 1, t = start + Math.floor((before + it.h) / all * n);
      out[it.subj] = t < f ? '복습' : f === t ? f + '강' : f + '~' + t + '강';
    });
    return out;
  };
  M.dayPlan = function (a, date) {   // 앞으로 할 공부: 날짜별 과목과 분
    if (!a.plan || date <= TODAY) return [];
    var pl = M.plan(a), w = pl.weeks.find(function (x) { return date >= x.start && date <= x.end; }), off = a.plan.off || [];
    var shut = function (d) { return off.indexOf(D.dow(d)) >= 0 || a.events.some(function (e) { return e.block && e.date === d; }); };
    if (!w || shut(date) || !w.hours) return [];
    var days = 0, first = w.start <= TODAY; for (var i = 0; i < 7; i++) { var d = D.add(w.start, i); if (!shut(d) && (!first || d > TODAY)) days++; }
    var past = first ? { total: M.sumMin(onMap(M.logsIn(a, w.start, D.add(TODAY, -1)))) + a.todos.reduce(function (t, x) { return t + x.min; }, 0) } : { total: 0 };
    var left = Math.max(0, w.hours * 60 - past.total), all = w.items.reduce(function (t, x) { return t + x.h; }, 0);
    return w.items.map(function (x) { return { subj: x.subj, min: Math.round(left * x.h / all / days / 5) * 5 }; }).filter(function (x) { return x.min > 0; });
  };
  M.createPlan = function (draft) {
    store.update(function (s) {
      var a = s.accounts[s.session.app], first = !a.plan;
      a.plan = { grade: draft.grade, goal: draft.goal, pace: draft.pace, levels: draft.levels, off: draft.off, books: draft.books, made: TODAY };
      if (s.students[a.id] || draft.grade !== DATA.students.find(function (x) { return x.id === a.id; }).grade) (s.students[a.id] = s.students[a.id] || {}).grade = draft.grade;
      if (first) {
        var items = M.plan(a).weeks[0].items.slice(0, 2);
        items.forEach(function (it) { if (P.STUDY.indexOf(it.subj) < 0) return; M.lectures(it.subj).slice(0, 2).forEach(function (l) { a.todos.push({ id: l.id, kind: 'lecture', ref: l.id, subj: l.subj, title: M.sn(l.subj) + ' ' + l.pos + '강', sub: l.title, min: l.min, done: false }); }); });
      }
    });
  };
  M.setPace = function (id) { store.update(function (s) { s.accounts[s.session.app].plan.pace = id; }); };
  var mark = function (a, todo, done) {
    if (todo.done === done) return; todo.done = done;
    var lid = 'todo-' + todo.id;
    a.logs = a.logs.filter(function (l) { return l.id !== lid; });
    if (done && todo.min) a.logs.push({ id: lid, date: TODAY, subj: todo.subj, title: todo.kind === 'lecture' ? todo.title.replace(/^.* (?=\d+강)/, '') + ' ' + todo.sub : todo.title, min: todo.min, src: 'todo' });
  };
  M.toggleTodo = function (id) { return store.update(function (s) { var a = s.accounts[s.session.app], t = a.todos.find(function (x) { return x.id === id; }); mark(a, t, !t.done); return t.done; }); };
  var finishRef = function (a, kind, ref) { var t = a.todos.find(function (x) { return x.kind === kind && x.ref === ref; }); if (t) mark(a, t, true); return !!t; };
  M.addLog = function (o) { store.update(function (s) { var a = s.accounts[s.session.app]; a.logs.push({ id: 'l' + (++s.seq), date: o.date, subj: o.subj, title: o.title, min: o.min, src: 'manual' }); }); };
  M.removeLog = function (id) { store.update(function (s) { var a = s.accounts[s.session.app]; a.logs = a.logs.filter(function (l) { return l.id !== id; }); }); };
  M.addEvent = function (o) { store.update(function (s) { var a = s.accounts[s.session.app]; a.events.push(Object.assign({ id: 'e' + (++s.seq) }, o)); }); };
  M.removeEvent = function (id) { store.update(function (s) { var a = s.accounts[s.session.app]; a.events = a.events.filter(function (e) { return e.id !== id; }); }); };
  M.dayItems = function (a, date) {
    var out = [], add = function (kind, title, sub, to, id) { out.push({ kind: kind, title: title, sub: sub, to: to, id: id }); };
    if (date === TODAY) a.todos.forEach(function (t) { add('할 일', t.title, t.sub + (t.min ? ' · ' + t.min + '분' : '') + (t.done ? ' · 완료' : ''), M.todoRoute(t)); });
    if (date < TODAY) M.logsIn(a, date, date).forEach(function (l) { add('기록', l.title, M.sn(l.subj) + ' · ' + l.min + '분', 'records'); });
    a.events.filter(function (e) { return e.date === date; }).forEach(function (e) { add('내 일정', e.title, (e.time ? S.fmt.time(e.time) + ' · ' : '') + (e.block ? '공부를 쉬는 날' : '공부 시간 유지'), null, e.id); });
    M.bookingsOf(a.id).filter(function (b) { return b.date === date; }).forEach(function (b) { add('면접', '모의면접 · ' + DATA.COACHES[b.coach].name + ' 코치', S.fmt.time(b.time), 'interview'); });
    if (a.plan) {
      var bk = Object.keys(a.plan.books || {}).filter(function (k) { return a.plan.books[k] === date; });
      if (bk.length) add('교재', bk.map(function (k) { return M.sn(k); }).join(', ') + ' 교재 도착', '이 주부터 시작할 수 있어요', 'roadmap');
      var inv = M.invoice(a.id, '2027-01'); if (inv.status === 'sent' && date === '2026-12-22') add('결제', '1월 수강료 납부 기한', S.fmt.won(DATA.FEE), 'pay');
      if (date === '2026-12-19') add('시험', '모의시험 3회', '오전 10:00 · 60분', 'exams');
      if (date === P.goal(a.plan.goal).date) add('목표', P.goal(a.plan.goal).name + ' 필기시험', '목표일', 'roadmap');
      M.dayPlan(a, date).forEach(function (x) { add('계획', M.sn(x.subj), x.min + '분', 'roadmap'); });
    }
    return out;
  };
  M.todoRoute = function (t) { return { lecture: 'lecture/', exam: 'exam/', assignment: 'assignment/' }[t.kind] + t.ref; };

  /* ---------- 클래스와 교과목 ---------- */
  M.classes = function () { return st().classes; };
  M.cls = function (id) { return st().classes.find(function (c) { return c.id === id; }); };
  M.classCount = function () { var n = {}; M.students().forEach(function (x) { n[x.cid] = (n[x.cid] || 0) + 1; }); return n; };
  M.saveClass = function (o) { store.update(function (s) { var c = M.cls(o.id); if (!c) s.classes.push(c = { id: 'k' + (++s.seq) }); Object.assign(c, { name: o.name, start: o.start, end: o.end, subjects: s.subjects.filter(function (x) { return x.map || o.subjects.indexOf(x.id) >= 0; }).map(function (x) { return x.id; }) }); }); };
  M.removeClass = function (id) { store.update(function (s) { s.classes = s.classes.filter(function (c) { return c.id !== id; }); }); };
  M.subjects = function () { return st().subjects; };
  M.subj = function (id) { return st().subjects.find(function (x) { return x.id === id; }); };
  M.sn = function (id) { var x = M.subj(id); return x ? x.name : P.SUBJECTS[id] ? P.SUBJECTS[id].name : st().subjGone[id] || '지운 교과목'; };
  M.thumb = function (id) { var k = DATA.TEACHERS[id] ? id : Object.keys(DATA.TEACHERS).find(function (t) { var x = M.subj(id); return x && M.subj(t).teacher === x.teacher; }); return k ? 'assets/img/' + DATA.TEACHERS[k].img + '.webp' : ''; };
  M.saveSubject = function (o) {
    return store.update(function (s) {
      var x = M.subj(o.id); if (!x) s.subjects.push(x = { id: 'sb' + (++s.seq), map: false });
      x.name = o.name; x.teacher = o.teacher;
      if (!x.map) s.classes.forEach(function (c) { var i = c.subjects.indexOf(x.id), on = o.classes.indexOf(c.id) >= 0; if (on && i < 0) c.subjects.push(x.id); if (!on && i >= 0) c.subjects.splice(i, 1); });
      names(s); return x.id;
    });
  };
  M.removeSubject = function (id) { store.update(function (s) { s.subjGone[id] = M.sn(id); s.subjects = s.subjects.filter(function (x) { return x.id !== id; }); s.classes.forEach(function (c) { c.subjects = c.subjects.filter(function (k) { return k !== id; }); }); }); };
  M.mySubjects = function (a) { var c = M.cls(M.student(a.id).cid); return st().subjects.filter(function (x) { return c && c.subjects.indexOf(x.id) >= 0; }); };
  M.takes = function (a, subj) { return M.mySubjects(a).some(function (x) { return x.id === subj; }); };
  M.myMaterials = function (a) { return st().materials.filter(function (m) { return M.takes(a, m.subj); }); };
  M.mySaved = function (a) { return a.offline.filter(function (o) { var l = M.lecture(o.lec); return l && M.takes(a, l.subj); }); };

  /* ---------- 강의 ---------- */
  M.lectures = function (subj) {   // pos는 지금 순서, no는 처음 올린 번호(시청 기록의 열쇠)
    var s = st(), o = s.lectureOrder[subj], at = function (l) { var i = o.indexOf(l.id); return i < 0 ? 999 : i; };
    var L = (DATA.LECTURES[subj] || []).concat(s.lectures.filter(function (l) { return l.subj === subj; })).filter(function (l) { return !s.lecGone[l.id]; });
    if (o) L.sort(function (a, b) { return at(a) - at(b); });
    return L.map(function (l, i) { return Object.assign({}, l, s.lecEdit[l.id], { pos: i + 1 }); });
  };
  M.lecture = function (id) { var out = null; st().subjects.forEach(function (x) { M.lectures(x.id).forEach(function (l) { if (l.id === id) out = l; }); }); return out; };
  M.addLecture = function (o) { return store.update(function (s) { var l = { id: 'lec' + (++s.seq), subj: o.subj, no: M.lectures(o.subj).length + 1, title: o.title, min: o.min, vimeo: o.vimeo }; s.lectures.push(l); if (s.lectureOrder[o.subj]) s.lectureOrder[o.subj].push(l.id); return l; }); };
  M.editLecture = function (id, o) { store.update(function (s) { var was = M.lecture(id).min; s.lecEdit[id] = { title: o.title, min: o.min, vimeo: o.vimeo }; names(s);
    // 길이를 고쳤을 때만, 강의를 통째로 보는 남은 할 일의 시간을 바꾼다. 이어보기는 남은 분량이라 그대로 둔다
    if (o.min !== was) Object.keys(s.accounts).forEach(function (k) { s.accounts[k].todos.forEach(function (t) { if (t.kind === 'lecture' && t.ref === id && !t.done && !/이어보기$/.test(t.title)) t.min = o.min; }); });
  }); };
  M.lectureUse = function (l) {   // 지울 수 없는 까닭. 없으면 ''
    var A = st().accounts, any = function (f) { return Object.keys(A).some(function (k) { return f(A[k]); }); };
    if (any(function (a) { var w = M.watched(a, l); return w.pct || w.pos; }) || M.watchers(l).some(function (w) { return w.pct; })) return '시청 기록이 있어';
    if (any(function (a) { return a.todos.some(function (t) { return t.ref === l.id; }); })) return '수강생의 할 일에 들어 있어';
    return any(function (a) { return a.offline.some(function (o) { return o.lec === l.id; }); }) ? '저장한 수강생이 있어' : '';
  };
  M.removeLecture = function (id) { store.update(function (s) { s.lecGone[id] = 1; names(s); }); };
  // 할 일에 적어 둔 과목 이름·강의 번호·제목을 지금 값으로 맞춘다
  function names(s) {
    Object.keys(s.accounts).forEach(function (k) {
      s.accounts[k].todos.forEach(function (t) { var l = t.kind === 'lecture' && M.lecture(t.ref); if (!l) return; t.title = (/이어보기$/.test(t.title) ? '' : M.sn(l.subj) + ' ') + l.pos + '강' + (/이어보기$/.test(t.title) ? ' 이어보기' : ''); t.sub = l.title; });
    });
  }
  M.moveLecture = function (id, dir) {
    store.update(function (s) {
      var l = M.lecture(id), ids = M.lectures(l.subj).map(function (x) { return x.id; }), i = ids.indexOf(id), j = i + dir;
      if (j < 0 || j >= ids.length) return; ids[i] = ids[j]; ids[j] = id; s.lectureOrder[l.subj] = ids; names(s);
    });
  };
  var union = function (segs) { var t = 0, e = -1; segs.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (x) { var f = Math.max(x[0], e); if (x[1] > f) t += x[1] - f; e = Math.max(e, x[1]); }); return t; };
  M.watched = function (a, l) {   // {pct, pos, done}
    var w = a.watch[l.id], base = /-\d+$/.test(l.id) && l.no <= a.doneUpTo[l.subj];
    var pct = base ? 100 : w ? Math.min(100, Math.floor(union(w.segs) / (l.min * 60) * 100)) : 0;
    return { pct: pct, pos: w ? w.pos : 0, done: pct >= 90 };
  };
  M.doneCount = function (a, subj) { return M.lectures(subj).filter(function (l) { return M.watched(a, l).done; }).length; };
  M.saveWatch = function (lecId, from, to, quiet) {   // from~to초를 실제로 봄. from===to면 위치만 옮김
    return store.update(function (s) {
      var a = s.accounts[s.session.app], l = M.lecture(lecId), was = M.watched(a, l).done, w = a.watch[lecId] = a.watch[lecId] || { segs: [], pos: 0 };
      if (to > from) { var last = w.segs[w.segs.length - 1]; if (last && last[1] === from) last[1] = to; else w.segs.push([from, to]); }
      w.pos = to;
      var now = M.watched(a, l).done;
      if (now && !was && !finishRef(a, 'lecture', lecId)) a.logs.push({ id: 'w' + (++s.seq), date: TODAY, subj: l.subj, title: l.pos + '강 ' + l.title, min: l.min, src: 'watch' });
      return now && !was;
    }, quiet);
  };
  M.lectureMb = function (l) { return Math.round(l.min * 9.3); };
  M.toggleOffline = function (id) { return store.update(function (s) { var a = s.accounts[s.session.app], i = a.offline.findIndex(function (o) { return o.lec === id; }); if (i >= 0) { a.offline.splice(i, 1); return false; } a.offline.push({ lec: id, until: D.add(TODAY, 7), mb: M.lectureMb(M.lecture(id)) }); return true; }); };
  M.cameOn = function (x, ago) { return ago === x.away || (ago > x.away && (ago * 7 + x.no.charCodeAt(5)) % 5 !== 0); };   // ago일 전에 접속했나. 이탈 위험의 접속 띠와 시청 기록이 같이 쓴다
  M.watchers = function (lec) {   // 관리자 시청 기록: 그 교과목을 쓰는 반의 앞 24명. 앱 계정은 실제 값
    var r = DATA.rng(lec.no * 31 + lec.subj.length * 7), old = !!DATA.LECTURES[lec.subj] && /-\d+$/.test(lec.id), list = M.students().filter(function (x) { var c = M.cls(x.cid); return c && c.subjects.indexOf(lec.subj) >= 0; }).slice(0, 24);
    return list.map(function (x) {
      var a = st().accounts[x.id]; if (a) { var w = M.watched(a, lec).pct; return { st: x, pct: w, at: w ? (lec.id === 'math-13' ? '2026-12-15 10:20' : lastLog(a, lec) || NOW) : '' }; }
      var v = r(), late = x.behind > 20 ? 0.35 : 0, pct = !old ? 0 : lec.no > 14 ? (v > 0.8 ? Math.floor(v * 60) : 0) : v > 0.42 + late ? 100 : v > 0.2 + late ? Math.floor(30 + r() * 65) : 0;
      var ago = x.away + Math.floor(r() * 4); while (!M.cameOn(x, ago)) ago--;
      return { st: x, pct: pct, at: pct ? D.add(TODAY, -ago) + ' ' + (ago ? clock(17, 7, r) : clock(8, 6, r)) : '' };
    });
  };
  function lastLog(a, lec) { var m = a.logs.filter(function (l) { return l.subj === lec.subj && l.title.indexOf(lec.title) >= 0 && l.date < TODAY; }).pop(); return m && !a.watch[lec.id] ? m.date + ' 21:' + (10 + lec.no) : ''; }
  M.issuePdf = function (mat) { var x = M.student(st().session.app); store.update(function (s) { s.pdfIssues.unshift({ student: x.name, no: x.no, mat: mat, at: NOW }); }); };
  M.addMaterial = function (o) { store.update(function (s) { s.materials.unshift({ id: 'mt' + (++s.seq), title: o.title, subj: o.subj, pages: o.pages, at: TODAY, body: o.body.split('\n').filter(Boolean) }); }); };

  M.removeMaterial = function (id) { store.update(function (s) { s.materials = s.materials.filter(function (m) { return m.id !== id; }); }); };

  /* ---------- 시험·과제 ---------- */
  M.exams = function () { var s = st(); return DATA.EXAMS.concat(s.newExams).map(function (e) { return s.exams[e.id] ? Object.assign({}, e, s.exams[e.id]) : e; }); };
  M.exam = function (id) { return M.exams().find(function (e) { return e.id === id; }); };
  M.examTotal = function (e) { return e.questions.reduce(function (t, x) { return t + x.pts; }, 0); };
  M.patchExam = function (id, fn) { store.update(function (s) { var e = JSON.parse(JSON.stringify(M.exam(id))); fn(e); var n = s.newExams.findIndex(function (x) { return x.id === id; }); if (n >= 0) s.newExams[n] = e; else s.exams[id] = { title: e.title, min: e.min, status: e.status, questions: e.questions, date: e.date }; }); };
  M.createExam = function (o) { return store.update(function (s) { var id = 'ex' + (++s.seq); s.newExams.push({ id: id, title: o.title, min: o.min, status: 'draft', date: o.date, questions: [] }); return id; }); };
  M.grade = function (e, ans) { return e.questions.reduce(function (t, x, i) { return t + (ans[i] === x.ans ? x.pts : 0); }, 0); };
  M.submitExam = function (id, ans) { store.update(function (s) { var a = s.accounts[s.session.app], e = M.exam(id); a.subs[id] = { score: M.grade(e, ans), total: M.examTotal(e), at: NOW, ans: ans }; finishRef(a, 'exam', id); }); };
  M.answersOf = function (a, e) {   // 지난 시험은 저장된 오답표에서 되살린다
    var sub = a.subs[e.id]; if (!sub) return null; if (sub.ans) return sub.ans;
    var w = DATA.HAN_WRONG[e.id] || {}; return e.questions.map(function (x, i) { return i in w ? w[i] : x.ans; });
  };
  var statCache = {};
  M.examStats = function (e) {
    var subs = [], right = e.questions.map(function () { return 0; });
    var push = function (id, marks) { var t = 0; marks.forEach(function (m, i) { if (m) { right[i]++; t += e.questions[i].pts; } }); subs.push({ st: id, score: t }); };
    if (e.seed) {
      var c = statCache[e.id] || (statCache[e.id] = (function () {
        var r = DATA.rng(e.seed), diff = e.questions.map(function () { return 0.42 + r() * 0.42; }), rows = [];
        for (var i = 0; i < 61; i++) { var ab = (r() - 0.5) * 0.5; rows.push(e.questions.map(function (x, j) { return r() < diff[j] + ab; })); }
        return rows;
      })());
      c.forEach(function (row, i) { push('m' + i, row); });
    }
    Object.keys(st().accounts).forEach(function (id) { var ans = M.answersOf(st().accounts[id], e); if (ans) push(id, e.questions.map(function (x, i) { return ans[i] === x.ans; })); });
    var n = subs.length;
    return { n: n, total: M.examTotal(e), avg: n ? subs.reduce(function (t, x) { return t + x.score; }, 0) / n : 0, max: Math.max.apply(null, [0].concat(subs.map(function (x) { return x.score; }))), rates: right.map(function (x) { return n ? Math.round(x / n * 100) : 0; }), subs: subs };
  };
  M.submitAssign = function (id, o) { store.update(function (s) { var a = s.accounts[s.session.app]; a.assigns[id] = { text: o.text, file: o.file, at: NOW }; finishRef(a, 'assignment', id); }); };
  M.missing = function (asgId) { var A = DATA.ASSIGNMENTS.find(function (x) { return x.id === asgId; }), s = st(); return A.missing.filter(function (id) { return !(s.accounts[id] && s.accounts[id].assigns[asgId]); }); };
  M.missingCount = function (stId) { return DATA.ASSIGNMENTS.filter(function (A) { return M.missing(A.id).indexOf(stId) >= 0; }).length; };
  M.noticeSent = function (asgId, stId) { var k = st().missNotice || {}; return k[asgId + '|' + stId]; };
  M.sendMissing = function (asgId, ids) { var A = DATA.ASSIGNMENTS.find(function (x) { return x.id === asgId; }); store.update(function (s) { s.missNotice = s.missNotice || {}; ids.forEach(function (i) { s.missNotice[asgId + '|' + i] = NOW; if (s.accounts[i]) inbox(s.accounts[i], 'study', S.josa(A.title, '을/를') + ' 아직 제출하지 않았어요', '마감 ' + S.fmt.dt(A.due), 'assignment/' + asgId); }); log(s, '과제 미제출 안내', ids.length === 1 ? M.nameOf(ids[0]) : '미제출 ' + ids.length + '명', '알림톡+푸시', ids.length); }); };

  /* ---------- 이탈 위험 ---------- */
  M.risks = function () {
    var s = st();
    return M.students().filter(function (x) { return x.away >= 7 || x.behind >= 20 || M_missing(x.id) >= 2 || M.unpaid(x.id); }).map(function (x) {
      var miss = M_missing(x.id), un = M.unpaid(x.id), why = [], score = 0;
      if (x.away >= 7) { score += 3; why.push({ k: 'away', t: x.away + '일째 접속 없음' }); }
      if (x.behind >= 20) { score += 3; why.push({ k: 'behind', t: '계획보다 ' + x.behind + '%p 뒤처짐' }); }
      if (miss >= 2) { score += 2; why.push({ k: 'missing', t: '과제 ' + miss + '건 미제출' }); }
      if (un) { score += 1; why.push({ k: 'unpaid', t: '12월 수강료 연체' }); }
      var acts = s.risk[x.id] || [];
      return { st: x, score: score, level: score >= 5 ? '높음' : '주의', why: why, missing: miss, unpaid: un, actions: acts, status: acts.some(function (a) { return a.type !== '메모'; }) ? '조치 중' : '조치 전' };
    }).filter(function (r) { return r.score >= 3; }).sort(function (a, b) { return b.score - a.score || RORD.indexOf(a.st.id) - RORD.indexOf(b.st.id); });
  };
  var RORD = DATA.RISK.map(function (r) { return r[0]; });
  function M_missing(id) { return M.missingCount(id); }
  M.risk = function (id) { return M.risks().find(function (r) { return r.st.id === id; }); };
  M.riskAct = function (id, type, text) {
    store.update(function (s) { (s.risk[id] = s.risk[id] || []).unshift({ at: NOW, who: M.actor(), type: type, text: text }); if (type === '알림톡') { log(s, '이탈 위험 안내', M.nameOf(id), '알림톡', 1); } });
  };

  /* ---------- 결제 ---------- */
  M.invoice = function (id, month) {
    var o = (st().invoices[id] || {})[month]; if (o) return o;
    var x = DATA.students.find(function (s) { return s.id === id; });
    if (month === '2026-12' && x && x.id !== 'se') {   // 11월 18일에 한꺼번에 청구. 그 뒤에 온 학생은 등록한 날 청구
      var r = DATA.rng(+x.no.slice(3) * 17), day = x.joined > '2026-11-18' ? x.joined : '2026-11-18', sent = day + ' 10:00';
      if (x.unpaid) return { status: 'late', sentAt: sent };
      var n = Math.floor(r() * r() * 8); return { status: 'paid', sentAt: sent, paidAt: D.add(day, n) + ' ' + clock(n ? 8 : 11, n ? 15 : 12, r) };
    }
    return { status: 'none' };
  };
  M.unpaid = function (id) { return M.invoice(id, '2026-12').status === 'late'; };
  M.locked = function (id) { var v = st().locks[id]; return v === undefined ? M.unpaid(id) : v; };
  M.sendInvoices = function (ids, month) {
    store.update(function (s) {
      ids.forEach(function (id) { (s.invoices[id] = s.invoices[id] || {})[month] = { status: 'sent', sentAt: NOW }; if (s.accounts[id]) inbox(s.accounts[id], 'pay', S.fmt.month(month) + ' 수강료 청구서가 도착했어요', S.fmt.won(DATA.FEE) + ' · 기한 12월 22일', 'pay', 'r-bill'); });
      log(s, '수강료 청구서', ids.length === 1 ? M.nameOf(ids[0]) : ids.length + '명', '알림톡+푸시', ids.length);
    });
  };
  M.payInvoice = function (id, month) { store.update(function (s) { var v = Object.assign({}, M.invoice(id, month), { status: 'paid', paidAt: NOW }); (s.invoices[id] = s.invoices[id] || {})[month] = v; s.locks[id] = false; if (s.accounts[id]) inbox(s.accounts[id], 'pay', S.fmt.month(month) + ' 수강료를 냈어요', S.fmt.won(DATA.FEE), 'pay'); }); };
  M.setLock = function (id, on) {
    store.update(function (s) {
      s.locks[id] = on;
      if (on && M.invoice(id, '2026-12').status !== 'late' && M.invoice(id, '2027-01').status === 'none') (s.invoices[id] = s.invoices[id] || {})['2027-01'] = { status: 'sent', sentAt: NOW };
      if (s.accounts[id]) inbox(s.accounts[id], 'pay', on ? '강의 이용이 잠겼어요' : '강의를 다시 볼 수 있어요', on ? '결제하면 바로 열립니다' : '강의·자료·시험', on ? 'pay' : 'lectures');
    });
  };

  /* ---------- 면접 ---------- */
  M.coachOf = function (staff) { return staff && staff.coach; };
  M.feeStudents = function () { return M.students().filter(function (x) { return x.id === 'han' || ['baek', 'do', 'cha', 'bang', 'yeom'].indexOf(x.id) >= 0 || /^s\d+$/.test(x.id) && +x.id.slice(1) <= 28; }); };
  M.fees = function () {
    var f = st().fees, def = { s2: 'none', s5: 'none', s7: 'sent', s11: 'sent' };   // 예약이 있는 학생은 모두 낸 상태
    return M.feeStudents().map(function (x) { var r = DATA.rng(+x.no.slice(3) * 29), n = Math.floor(r() * 5); return Object.assign({ id: x.id, st: x.id, title: '면접 4회 과정', status: def[x.id] || 'paid', sentAt: def[x.id] === 'none' ? '' : '2026-12-01 10:00', paidAt: def[x.id] ? '' : '2026-12-0' + (1 + n) + ' ' + clock(n ? 8 : 11, n ? 15 : 12, r) }, f[x.id] || {}); }).concat(st().extraFees);
  };
  M.setFee = function (id, status) { store.update(function (s) { var p = status === 'paid' ? { status: 'paid', paidAt: NOW } : { status: status, sentAt: NOW }, e = s.extraFees.find(function (x) { return x.id === id; }); if (e) Object.assign(e, p); else s.fees[id] = Object.assign(s.fees[id] || {}, p); }); };
  M.applyCourse = function () { store.update(function (s) { s.extraFees.push({ id: 'fx' + (++s.seq), st: s.session.app, title: '면접 4회 과정', status: 'sent', sentAt: NOW, paidAt: '' }); }); };
  M.bookingsOf = function (id) { return st().bookings.filter(function (b) { return b.st === id; }).sort(function (a, b) { return a.date + a.time < b.date + b.time ? -1 : 1; }); };
  M.quota = function (id) { var paid = M.fees().filter(function (f) { return f.st === id && f.status === 'paid'; }).length * 4; return { total: paid, used: M.bookingsOf(id).length, left: paid - M.bookingsOf(id).length }; };
  M.slot = function (coach, date, time) {   // 'open' | 'closed' | 예약
    if (D.dow(date) === 6) return 'closed';
    var b = st().bookings.find(function (x) { return x.coach === coach && x.date === date && x.time === time; }); if (b) return b;
    var c = st().closed[coach + '|' + date + '|' + time]; if (c !== undefined) return c ? 'closed' : 'open';
    return date < TODAY ? 'closed' : date === TODAY && time < '15:00' ? 'closed' : 'open';
  };
  M.toggleSlot = function (coach, date, time) { store.update(function (s) { s.closed[coach + '|' + date + '|' + time] = M.slot(coach, date, time) === 'open' ? 1 : 0; }); };
  M.book = function (coach, date, time) {
    store.update(function (s) {
      var a = s.accounts[s.session.app]; s.bookings.push({ id: 'bk' + (++s.seq), st: a.id, coach: coach, date: date, time: time, state: 'on' });
      inbox(a, 'interview', '모의면접을 예약했어요', S.fmt.md(date) + ' ' + S.fmt.time(time) + ' · ' + DATA.COACHES[coach].name + ' 코치', 'interview', 'r-interview');
      if (!s.threads.some(function (t) { return t.st === a.id && t.coach === coach; })) s.threads.push({ id: 't' + (++s.seq), st: a.id, coach: coach, read: { student: 0, coach: 0, admin: 0 }, msgs: [] });
    });
  };
  M.cancelBooking = function (id) { store.update(function (s) { s.bookings = s.bookings.filter(function (b) { return b.id !== id; }); }); };
  M.say = function (tid, by, text) { store.update(function (s) { var t = s.threads.find(function (x) { return x.id === tid; }); t.msgs.push({ by: by, text: text, at: NOW, who: by === 'admin' ? M.actor() : '' }); t.read[by] = t.msgs.length; var a = s.accounts[t.st]; if (a && by !== 'student') inbox(a, 'interview', S.josa(by === 'coach' ? DATA.COACHES[t.coach].name + ' 코치' : '운영팀', '이/가') + ' 메시지를 보냈어요', text.slice(0, 40), 'chat'); }); };
  M.readThread = function (tid, by) { var t = st().threads.find(function (x) { return x.id === tid; }); if (t && t.read[by] < t.msgs.length) { t.read[by] = t.msgs.length; store.save(); } };
  M.unread = function (t, by) { return t.msgs.slice(t.read[by]).filter(function (m) { return m.by !== by; }).length; };
  M.addNote = function (o) { store.update(function (s) { s.coachNotes.unshift(Object.assign({ at: NOW }, o)); }); };
  M.addResult = function (cid, o) { store.update(function (s) { var c = s.companies.find(function (x) { return x.id === cid; }); s.results.unshift({ c: cid, name: o.name, res: o.res, at: TODAY }); if (o.res === '합격') c.passed++; if (o.isNew) c.applied++; }); };

  /* ---------- 소통 ---------- */
  function inbox(a, cat, text, sub, to, rule) {
    if (a.alertPrefs[cat] === false) return;
    if (rule) { var r = st().notifyRules.find(function (x) { return x.id === rule; }); if (r && !r.on) return; }
    a.inbox.unshift({ id: 'i' + (++st().seq), cat: cat, text: text, sub: sub, to: to, at: NOW, read: false });
  }
  function log(s, rule, to, ch, ok, fail) { s.notifyLogs.unshift({ at: NOW, rule: rule, to: to, ch: ch, ok: ok, fail: fail || 0 }); }
  M.notices = function () { return st().notices.slice().sort(function (a, b) { return (b.pin ? 1 : 0) - (a.pin ? 1 : 0); }); };
  M.addNotice = function (o) {
    store.update(function (s) {
      var id = 'nt' + (++s.seq); s.notices.unshift({ id: id, title: o.title, body: o.body, pin: !!o.pin, at: NOW, who: M.actor(), views: 0 });
      Object.keys(s.accounts).forEach(function (k) { inbox(s.accounts[k], 'notice', '새 공지: ' + o.title, o.body.split('\n')[0].slice(0, 40), 'notice/' + id, 'r-notice'); });
      var r = s.notifyRules.find(function (x) { return x.id === 'r-notice'; }); if (r.on) log(s, '새 공지', '전체 ' + M.students().length + '명', r.ch, M.students().length);
    });
  };
  M.readNotice = function (id) { var a = M.acct(); if (a.readNotices.indexOf(id) < 0) { a.readNotices.push(id); var n = st().notices.find(function (x) { return x.id === id; }); if (n) n.views++; store.save(); } };
  M.ask = function (o) { store.update(function (s) { s.qna.unshift({ id: 'q' + (++s.seq), st: s.session.app, subj: o.subj, title: o.title, body: o.body, at: NOW }); }); };
  M.waiting = function () { return st().qna.filter(function (q) { return !q.a; }); };
  M.answer = function (id, text) { store.update(function (s) { var q = s.qna.find(function (x) { return x.id === id; }); q.a = text; q.aAt = NOW; q.aBy = M.actor(); if (s.accounts[q.st]) inbox(s.accounts[q.st], 'study', '질문에 답변이 달렸어요', q.title, 'qna', 'r-qna'); }); };
  M.surveysFor = function (a) { var iv = M.fees().some(function (f) { return f.st === a.id; }); return st().surveys.filter(function (v) { return iv || v.kind === '학습'; }); };   // 면접 설문은 면접 과정을 신청한 학생에게만
  M.answerSurvey = function (id, ans) { store.update(function (s) { var v = s.surveys.find(function (x) { return x.id === id; }); v.n++; v.done[s.session.app] = ans; }); };
  M.addSurvey = function (o) { store.update(function (s) { s.surveys.unshift({ id: 'sv' + (++s.seq), title: o.title, kind: o.kind, target: o.kind === '학습' ? M.students().length : 34, n: 0, qs: o.qs, done: {} }); }); };
  M.testSend = function (rid) { store.update(function (s) { var r = s.notifyRules.find(function (x) { return x.id === rid; }); log(s, r.name + ' ' + r.when + ' (시험)', '한지우', r.ch, 1); var a = s.accounts.han; a.inbox.unshift({ id: 'i' + (++s.seq), cat: 'study', text: r.text.replace('#{과제명}', '자기소개서 1번 문항').replace('#{남은시간}', '9시간').replace('#{월}', '1월').replace('#{기한}', '12월 22일').replace('#{날짜}', '12월 18일').replace('#{제목}', M.notices()[0].title).replace('#{이름}', '한지우'), sub: '시험 발송', to: 'alerts', at: NOW, read: false }); }); };

  /* ---------- 계정·권한 ---------- */
  M.staff = function () { return DATA.STAFF.concat(st().staffAdded); };
  M.staffById = function (id) { return M.staff().find(function (x) { return x.id === id; }); };
  M.PERM_ROWS = (function () { var o = []; DATA.ADMIN_MENU.forEach(function (g) { g[1].forEach(function (m) { if (m[0] !== 'dashboard' && m[0] !== 'permissions') o.push([m[0], m[1]]); }); }); DATA.COACH_MENU[0][1].forEach(function (m) { o.push(m); }); return o; })();
  var DEF = {
    manager: { none: ['payments', 'fees', 'staff', 'crm', 'integrations'], view: ['companies'] },
    billing: { none: ['risk', 'lectures', 'watch', 'materials', 'exams', 'scores', 'missing', 'companies', 'chats', 'surveys', 'staff', 'crm', 'integrations'], view: ['students', 'notices', 'qna'] }
  };
  M.perm = function (role, menu) {
    var coachMenu = menu.indexOf('coach/') === 0;
    if (role === 'owner') return coachMenu ? 'none' : 'edit';
    if (menu === 'dashboard') return role === 'coach' ? 'none' : 'edit';
    if (menu === 'permissions') return 'none';
    var p = st().perms; if (p && p[role] && p[role][menu]) return p[role][menu];
    if (role === 'coach') return coachMenu ? 'edit' : 'none';
    if (coachMenu) return 'none';
    return DEF[role].none.indexOf(menu) >= 0 ? 'none' : DEF[role].view.indexOf(menu) >= 0 ? 'view' : 'edit';
  };
  M.savePerms = function (draft) { store.update(function (s) { s.perms = s.perms || {}; Object.keys(draft).forEach(function (k) { var p = k.split('|'); (s.perms[p[0]] = s.perms[p[0]] || {})[p[1]] = draft[k]; }); }); };
  M.todayInterviews = function (coach) { return st().bookings.filter(function (b) { return b.date === TODAY && (!coach || b.coach === coach); }).sort(function (a, b) { return a.time < b.time ? -1 : 1; }); };
  M.metrics = function () {
    var r = M.risks();
    return { risk: r.filter(function (x) { return x.status === '조치 전'; }).length, riskAll: r.length, unpaid: M.students().filter(function (x) { return M.unpaid(x.id); }).length, missing: M.missing('essay-1').length, waiting: M.waiting().length, today: M.todayInterviews().length };
  };
})(typeof window === 'undefined' ? globalThis : window);
