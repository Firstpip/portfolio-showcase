/* 강의 관리(강의·교과목·클래스), 시청 기록, 학습 자료 */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, N = S.admin, F = S.fmt, esc = S.esc, icon = S.icon;
  var subjOpts = function () { return M.subjects().map(function (x) { return [x.id, x.name]; }); };
  var subjChips = function (cur, act) { return N.chips(subjOpts(), cur, act); };
  var pick = function (id, first) { return M.subj(id) ? id : M.subj(first) ? first : M.subjects()[0].id; };

  /* ---------- 강의 관리: 주소 lectures/<교과목> · lectures/subjects · lectures/classes ---------- */
  var TABS = [['lectures', '강의', '강의 추가', 'lc-new'], ['lectures/subjects', '교과목', '교과목 추가', 'sb-new'], ['lectures/classes', '클래스', '클래스 추가', 'cl-new']];
  N.screens.lectures = function (p, ui) {
    var k = p[0] === 'subjects' ? 1 : p[0] === 'classes' ? 2 : 0, t = TABS[k], n = [M.subjects().reduce(function (a, x) { return a + M.lectures(x.id).length; }, 0), M.subjects().length, M.classes().length];
    var tabs = '<nav class="tabs3" aria-label="강의 관리">' + TABS.map(function (x, i) { return '<a href="#/' + x[0] + '" data-k="tb-' + i + '"' + (i === k ? ' aria-current="page"' : '') + '>' + x[1] + ' <span>' + n[i] + '</span></a>'; }).join('') + '</nav>';
    return { title: '강의 관리', html: N.head('강의 관리', '클래스에 교과목을 연결하면 그 반 학생의 앱 강의 목록에 보입니다.', N.btn(t[2], t[3], { cls: 'pri', icon: 'plus' })) + tabs + [lectureTab, subjectTab, classTab][k](ui, p) };
  };
  var acts = function (what, id, name) { return N.btn('수정', what + '-edit', { id: id, cls: 'line sm', aria: name + ' 수정' }) + N.btn('삭제', what + '-del', { id: id, cls: 'line sm', aria: name + ' 삭제' }); };

  function lectureTab(ui, p) {
    ui.s = pick(ui.s || p[0], 'major'); var x = M.subj(ui.s), L = M.lectures(ui.s), im = M.thumb(ui.s);
    var mv = function (l, d, off) { return '<button type="button" class="iconbtn" data-edit data-act="lc-mv" data-id="' + l.id + '" data-s="' + d + '" data-k="' + (d < 0 ? 'up-' : 'dn-') + l.id + '" aria-label="' + esc(l.title) + (d < 0 ? ' 위로"' : ' 아래로"') + (off ? ' disabled' : '') + '>' + icon(d < 0 ? 'up' : 'down') + '</button>'; };
    return '<div class="tools">' + subjChips(ui.s, 'lc-s') + '</div><div class="nmav" style="margin:12px 0">' + (im ? '<img class="thumb" src="' + im + '" alt="">' : '') + '<p><b style="color:var(--ink)">' + esc(x.name) + '</b> · ' + esc(x.teacher) + ' 강사 · ' + L.length + '강' + (L.length ? ' · ' + F.dur(L.reduce(function (t, l) { return t + l.min; }, 0)) : '') + '</p></div>' +
      (L.length ? N.table(['순서|num', '강의', '길이|num', 'Vimeo 주소', '|act'], L.map(function (l, i) { return ['' + l.pos, '<b><span class="monly">' + l.pos + '강 </span>' + esc(l.title) + '</b>', l.min + '분', '<span class="sub">' + esc(l.vimeo) + '</span>', mv(l, -1, !i) + mv(l, 1, i === L.length - 1) + acts('lc', l.id, l.title)]; }), 'cards lec') : '<div class="empty"><p>아직 올린 강의가 없습니다.</p>' + N.btn('첫 강의 추가', 'lc-new') + '</div>');
  }
  function classNames(id) { var on = M.classes().filter(function (c) { return c.subjects.indexOf(id) >= 0; }); return on.length && on.length === M.classes().length ? '모든 클래스' : on.map(function (c) { return esc(c.name); }).join(', ') || '<span class="sub">없음</span>'; }
  function subjectTab() {
    return N.table(['교과목', '강사', '강의|num', '쓰는 클래스', '학습 로드맵', '|act'], M.subjects().map(function (x) { return ['<b>' + esc(x.name) + '</b>', esc(x.teacher), '<a class="nm" href="#/lectures/' + x.id + '" aria-label="' + esc(x.name) + ' 강의 보기">' + M.lectures(x.id).length + '강</a>', classNames(x.id), x.map ? '반영' : '<span class="sub">로드맵 밖</span>', acts('sb', x.id, x.name)]; }));
  }
  function classTab() {
    var n = M.classCount(), can = M.perm(N.who().role, 'students') !== 'none';
    return N.table(['클래스', '기간', '수강생|num', '교과목', '|act'], M.classes().map(function (c) { var k = F.n(n[c.id] || 0) + '명'; return ['<b>' + esc(c.name) + '</b>', '<span class="nw">' + F.ymd(c.start) + '</span> ~ <span class="nw">' + F.ymd(c.end) + '</span>', can ? '<a class="nm" href="#/students/class/' + c.id + '" aria-label="' + esc(c.name) + ' 수강생 보기">' + k + '</a>' : k, M.subjects().filter(function (x) { return c.subjects.indexOf(x.id) >= 0; }).map(function (x) { return '<span class="nw">' + esc(x.name) + '</span>'; }).join(', '), acts('cl', c.id, c.name)]; }));
  }
  // 지울 수 없는 까닭과 할 일을 알린다. 닫으면 아무것도 바뀌지 않는다
  function blocked(title, text, label, act, id) { S.sheet({ title: title, cls: 'small', body: '<p style="color:var(--ink)">' + esc(text) + '</p>', foot: '<button type="button" class="btn line" data-act="close">닫기</button>' + (label ? '<button type="button" class="btn" data-act="' + act + '" data-id="' + esc(id) + '">' + label + '</button>' : '') }); }
  R.acts['lc-to'] = function (d) { S.close(); R.go(d.id); };
  var dup = function (list, o) { return list.some(function (x) { return x.id !== o.id && x.name.replace(/\s/g, '') === o.name.replace(/\s/g, ''); }); };
  var boxes = function (label, name, html) { return '<fieldset class="field boxes"><legend>' + label + '</legend>' + html + '<p class="err" data-err="' + name + '"></p></fieldset>'; };
  var ticked = function (v, pre) { return Object.keys(v).filter(function (k) { return k.indexOf(pre) === 0 && v[k]; }).map(function (k) { return k.slice(pre.length); }); };

  /* 강의 */
  R.acts['lc-s'] = function (d) { R.ui.s = d.id; R.paint(); };
  R.acts['lc-mv'] = function (d) { var l = M.lecture(d.id); M.moveLecture(d.id, +d.s); S.toast(S.josa(l.title, '을/를') + ' ' + M.lecture(d.id).pos + '번째로 옮겼습니다'); };
  function lectureForm(l) { S.sheet({ title: l ? '강의 수정' : '강의 추가', body: (l ? '<p class="sub" style="margin-bottom:12px">' + M.snh(l.subj) + ' ' + l.pos + '강</p>' : S.field({ name: 'subj', label: '과목', type: 'select', opts: subjOpts(), value: R.ui.s })) + S.field({ name: 'title', label: '강의 제목', value: l && l.title }) + S.field({ name: 'vimeo', label: 'Vimeo 주소', ph: 'vimeo.com/123456789', hint: 'vimeo.com/ 뒤에 숫자가 오는 주소', value: l && l.vimeo }) + S.field({ name: 'min', label: '길이(분)', type: 'number', value: l ? l.min : 20 }), foot: N.save(l ? '저장' : '추가', 'lc-save', l ? l.id : '') }); }
  R.acts['lc-new'] = function () { lectureForm(); };
  R.acts['lc-edit'] = function (d) { lectureForm(M.lecture(d.id)); };
  R.acts['lc-save'] = function (d, el) {
    var f = S.formOf(el), v = S.values(f), e = {}; v.vimeo = v.vimeo.replace(/^https?:\/\/(www\.)?/, ''); v.min = +v.min;
    if (!v.title) e.title = '강의 제목을 적어 주세요.'; if (!/^(player\.)?vimeo\.com\/(video\/)?\d{6,}/.test(v.vimeo)) e.vimeo = 'Vimeo 주소가 아닙니다. 예: vimeo.com/123456789'; if (!(v.min > 0 && v.min < 300 && v.min % 1 === 0)) e.min = '1분부터 299분까지 적어 주세요.';
    if (S.errors(f, e)) return; S.close();
    if (d.id) { M.editLecture(d.id, v); return S.toast('강의를 저장했습니다 · 앱 강의 목록도 바뀌었습니다'); }
    R.ui.s = v.subj; M.addLecture(v); S.toast('강의를 추가했습니다 · 앱 강의 목록에도 보입니다');
  };
  R.acts['lc-del'] = function (d) {
    var l = M.lecture(d.id), use = M.lectureUse(l); if (use) return blocked('지울 수 없는 강의입니다', use + ' 지울 수 없습니다. 제목과 영상 주소는 고칠 수 있습니다.', '강의 수정', 'lc-edit', l.id);
    S.confirm({ title: '강의를 지울까요?', lines: [M.sn(l.subj) + ' ' + l.pos + '강 ' + l.title, '뒤 강의의 번호가 하나씩 당겨지고, 앱 강의 목록에서도 사라집니다.'], ok: '지우기', onOk: function () { M.removeLecture(l.id); S.toast('강의를 지웠습니다'); } });
  };

  /* 교과목 */
  function subjectForm(x) {
    S.sheet({ title: x ? '교과목 수정' : '교과목 추가', body: '<div class="grid2">' + S.field({ name: 'name', label: '교과목 이름', value: x && x.name }) + S.field({ name: 'teacher', label: '강사', value: x && x.teacher }) + '</div>' +
      boxes('쓰는 클래스' + (x && x.map ? ' <span class="tag">로드맵 과목</span>' : ''), 'classes', M.classes().map(function (c) { return S.check({ name: 'c-' + c.id, label: c.name, on: x && c.subjects.indexOf(x.id) >= 0, off: x && x.map }); }).join('')) + '<p class="sub">' + (x && x.map ? '학습 로드맵 계산에 쓰는 교과목이라 모든 클래스에 연결되어 있습니다.' : '새 교과목은 앱 강의 목록에만 보이고 학습 로드맵에는 넣지 않습니다.') + '</p>', foot: N.save(x ? '저장' : '추가', 'sb-save', x ? x.id : '') });
  }
  R.acts['sb-new'] = function () { subjectForm(); };
  R.acts['sb-edit'] = function (d) { subjectForm(M.subj(d.id)); };
  R.acts['sb-save'] = function (d, el) {
    var f = S.formOf(el), v = S.values(f), e = {}, o = { id: d.id, name: v.name, teacher: v.teacher, classes: ticked(v, 'c-') };
    if (!o.name) e.name = '교과목 이름을 적어 주세요.'; else if (dup(M.subjects(), o)) e.name = '같은 이름의 교과목이 있습니다.'; if (!o.teacher) e.teacher = '강사 이름을 적어 주세요.';
    if (S.errors(f, e)) return; S.close(); M.saveSubject(o); S.toast(d.id ? '교과목을 저장했습니다' : '교과목을 추가했습니다' + (o.classes.length ? ' · 고른 반의 앱 강의 목록에 보입니다' : ''));
  };
  R.acts['sb-del'] = function (d) {
    var x = M.subj(d.id), n = M.lectures(x.id).length, m = S.store.get().materials.filter(function (y) { return y.subj === x.id; }).length, t = '지울 수 없는 교과목입니다';
    if (x.map) return blocked(t, '학습 로드맵 계산에 쓰는 교과목이라 지울 수 없습니다. 이름과 강사는 고칠 수 있습니다.', '교과목 수정', 'sb-edit', x.id);
    if (n) return blocked(t, '강의 ' + n + '개' + (m ? '와 자료 ' + m + '개' : '') + '가 있어 지울 수 없습니다. ' + (m ? '강의와 자료를' : '강의를') + ' 먼저 지워 주세요.', '강의 보기', 'lc-to', 'lectures/' + x.id);
    if (m) return blocked(t, '자료 ' + m + '개가 있어 지울 수 없습니다. 자료를 먼저 지워 주세요.', M.perm(N.who().role, 'materials') === 'none' ? '' : '자료 보기', 'lc-to', 'materials');
    S.confirm({ title: '교과목을 지울까요?', lines: [x.name + ' · ' + x.teacher + ' 강사', '연결한 클래스에서도 빠지고, 앱 강의 목록에서 사라집니다.'], ok: '지우기', onOk: function () { M.removeSubject(x.id); S.toast('교과목을 지웠습니다'); } });
  };

  /* 클래스 */
  function classForm(c) {
    S.sheet({ title: c ? '클래스 수정' : '클래스 추가', body: S.field({ name: 'name', label: '클래스 이름', value: c && c.name }) + '<div class="grid2">' + S.field({ name: 'start', label: '시작일', type: 'date', value: c ? c.start : '2027-01-04' }) + S.field({ name: 'end', label: '종료일', type: 'date', value: c ? c.end : '2027-08-31' }) + '</div>' +
      boxes('교과목', 'subjects', M.subjects().map(function (x) { return S.check({ name: 's-' + x.id, label: x.name, on: x.map || (c && c.subjects.indexOf(x.id) >= 0), off: x.map, tag: x.map ? '로드맵 과목' : '' }); }).join('')), foot: N.save(c ? '저장' : '추가', 'cl-save', c ? c.id : '') });
  }
  R.acts['cl-new'] = function () { classForm(); };
  R.acts['cl-edit'] = function (d) { classForm(M.cls(d.id)); };
  R.acts['cl-save'] = function (d, el) {
    var f = S.formOf(el), v = S.values(f), e = {}, o = { id: d.id, name: v.name, start: v.start, end: v.end, subjects: ticked(v, 's-') };
    if (!o.name) e.name = '클래스 이름을 적어 주세요.'; else if (dup(M.classes(), o)) e.name = '같은 이름의 클래스가 있습니다.';
    if (!o.start) e.start = '시작일을 골라 주세요.'; if (!o.end) e.end = '종료일을 골라 주세요.'; else if (o.start && o.end < o.start) e.end = '종료일이 시작일보다 빠릅니다.'; if (!o.subjects.length) e.subjects = '교과목을 하나 이상 골라 주세요.';
    if (S.errors(f, e)) return; S.close(); M.saveClass(o); S.toast(d.id ? '클래스를 저장했습니다 · 명부와 앱에도 반영했습니다' : '클래스를 추가했습니다 · 수강생 정보와 엑셀 등록에서 고를 수 있습니다');
  };
  R.acts['cl-del'] = function (d) {
    var c = M.cls(d.id), n = M.classCount()[c.id] || 0, t = '지울 수 없는 클래스입니다';
    if (n) return blocked(t, '수강생 ' + F.n(n) + '명이 있어 지울 수 없습니다. 먼저 다른 반으로 옮겨 주세요.', M.perm(N.who().role, 'students') === 'none' ? '' : '수강생 보기', 'lc-to', 'students/class/' + c.id);
    if (M.classes().length === 1) return blocked(t, '클래스가 하나는 있어야 합니다. 새 클래스를 추가한 뒤 지워 주세요.');
    S.confirm({ title: '클래스를 지울까요?', lines: [c.name, '수강생이 없는 클래스입니다. 강의와 교과목은 그대로 남습니다.'], ok: '지우기', onOk: function () { M.removeClass(c.id); S.toast('클래스를 지웠습니다'); } });
  };

  /* ---------- 시청 기록 ---------- */
  N.screens.watch = function (p, ui) {
    ui.s = pick(ui.s, 'math'); var L = M.lectures(ui.s), l = L.find(function (x) { return x.id === ui.l; }) || L.find(function (x) { return x.id === 'math-13'; }) || L[0], h = N.head('시청 기록', '실제로 본 구간이 90% 이상이면 완강입니다. 건너뛴 구간은 세지 않습니다.') + '<div class="tools">' + subjChips(ui.s, 'wt-s');
    if (!l) return { title: '시청 기록', html: h + '</div><div class="empty"><p>아직 올린 강의가 없습니다.</p><a class="btn line" href="#/lectures/' + ui.s + '">강의 관리 열기</a></div>' };
    var W = M.watchers(l), done = W.filter(function (w) { return w.pct >= 90; }).length;
    return { title: '시청 기록', html: h + '<label class="vh" for="wt-l">강의</label><select id="wt-l" data-change="wt-l" style="width:260px">' + L.map(function (x) { return '<option value="' + x.id + '"' + (x.id === l.id ? ' selected' : '') + '>' + x.pos + '강 ' + esc(x.title) + '</option>'; }).join('') + '</select></div><h2 class="s" style="margin-top:24px">' + M.snh(ui.s) + ' ' + l.pos + '강 · ' + W.length + '명 중 완강 ' + done + '명</h2>' + (W.length ? N.table(['학생', '학번', '|viz', '본 비율|num', '판정', '마지막 시청'], W.map(function (w) { return ['<a class="nm" href="#/students/' + w.st.id + '">' + esc(w.st.name) + '</a>', w.st.no, '<span class="bar" style="width:260px;height:8px"><i style="width:' + w.pct + '%"></i></span>', w.pct + '%', w.pct >= 90 ? '<span class="badge">완강</span>' : w.pct ? '보는 중' : '<span class="sub">안 봄</span>', F.dt(w.at)]; })) : '<div class="empty"><p>이 교과목을 쓰는 반에 수강생이 없습니다.</p></div>') };
  };
  R.acts['wt-s'] = function (d) { R.ui.s = d.id; R.ui.l = null; R.paint(); };
  R.live['wt-l'] = function (e) { R.ui.l = e.value; R.paint(); };

  /* ---------- 학습 자료 ---------- */
  var issued = function (id) { return S.store.get().pdfIssues.filter(function (x) { return x.mat === id; }).length; };
  N.screens.materials = function (p, ui) {
    var s = S.store.get(), T = function (id) { var m = s.materials.find(function (x) { return x.id === id; }); return m ? m.title : ''; }, L = s.pdfIssues.filter(function (x) { return !ui.m || x.mat === ui.m; });
    return { title: '학습 자료', html: N.head('학습 자료', 'PDF를 받으면 이름·학번·받은 때가 모든 쪽에 찍힙니다.', N.btn('자료 추가', 'mt-new', { cls: 'pri', icon: 'plus' })) + N.table(['자료', '과목', '쪽수|num', '올린 날', '발급|num', '|act'], s.materials.map(function (m) { return ['<b>' + esc(m.title) + '</b>', M.snh(m.subj), m.pages + '쪽', F.md(m.at), issued(m.id) + '건', N.btn('기록 보기', 'mt-log', { id: m.id, cls: 'line sm', view: 1, aria: m.title + ' 발급 기록 보기' }) + N.btn('삭제', 'mt-del', { id: m.id, cls: 'line sm', aria: m.title + ' 삭제' })]; })) + '<h2 class="s">발급 기록' + (ui.m ? ' · ' + esc(T(ui.m)) : '') + ' ' + L.length + '건</h2>' + (ui.m ? '<div class="tools">' + N.btn('모든 자료 보기', 'mt-log', { id: '', view: 1 }) + '</div>' : '') + (L.length ? N.table(['받은 때', '학생', '학번', '자료', '워터마크'], L.map(function (x) { var st = M.students().find(function (y) { return y.name === x.student; }), no = x.no || (st && st.no) || ''; return [F.dt(x.at), '<b>' + esc(x.student) + '</b>', no, esc(T(x.mat)), '<span class="sub">' + esc(x.student) + ' · ' + no + ' · ' + F.dt(x.at) + '</span>']; })) : '<div class="empty"><p>아직 받은 학생이 없습니다.</p></div>') };
  };
  R.acts['mt-log'] = function (d) { R.ui.m = d.id; R.paint(); };
  R.acts['mt-del'] = function (d) {
    var m = S.store.get().materials.find(function (x) { return x.id === d.id; }), n = issued(m.id); if (n) return blocked('지울 수 없는 자료입니다', '받은 기록 ' + n + '건이 있어 지울 수 없습니다.', '기록 보기', 'mt-see', m.id);
    S.confirm({ title: '자료를 지울까요?', lines: [m.title, '앱 자료실에서도 사라집니다.'], ok: '지우기', onOk: function () { M.removeMaterial(m.id); S.toast('자료를 지웠습니다'); } });
  };
  R.acts['mt-see'] = function (d) { S.close(); R.ui.m = d.id; R.paint(); };
  R.acts['mt-new'] = function () { S.sheet({ title: '자료 추가', body: S.field({ name: 'title', label: '자료 이름' }) + '<div class="grid2">' + S.field({ name: 'subj', label: '과목', type: 'select', opts: subjOpts(), value: 'math' }) + S.field({ name: 'pages', label: '쪽수', type: 'number', value: 8 }) + '</div>' + S.field({ name: 'body', label: '첫 쪽 내용 (한 줄에 하나씩)', type: 'textarea', rows: 5 }), foot: N.save('추가', 'mt-save') }); };
  R.acts['mt-save'] = function (d, el) { var f = S.formOf(el), v = S.values(f), e = {}; v.pages = +v.pages; if (!v.title) e.title = '자료 이름을 적어 주세요.'; if (!(v.pages > 0 && v.pages <= 60 && v.pages % 1 === 0)) e.pages = '1~60 사이로 적어 주세요.'; if (!v.body) e.body = '첫 쪽에 들어갈 내용을 적어 주세요.'; if (S.errors(f, e)) return; S.close(); M.addMaterial(v); S.toast('자료를 추가했습니다 · 앱 자료실에도 보입니다'); };
})();
