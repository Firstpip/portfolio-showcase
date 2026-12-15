/* 코치 화면: 오늘 면접, 내 일정, 담당 학생, 학생과 대화 */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, N = S.admin, F = S.fmt, D = S.date, esc = S.esc, icon = S.icon, DATA = S.data;
  var WANT = { han: '가온전력공단', baek: '나래철도공단', do: '온누리주택공단', cha: '다솔수자원공단', bang: '가온전력공단', yeom: '새론도로공단' };
  var PREP = { baek: ['자기소개 1분 안으로', '철도 안전 관련 경험 하나'], do: ['상황 질문 세 개', '주거 복지 사업 한 문장 설명'], cha: ['지난번 답변 다시 보기', '협업에서 맡은 일'] };
  var mine = function () { var c = N.coachId(), o = []; S.store.get().bookings.forEach(function (b) { if (b.coach === c && o.indexOf(b.st) < 0) o.push(b.st); }); return o.sort(function (a, b) { return (a === 'han' ? 0 : 1) - (b === 'han' ? 0 : 1); }); };
  var notes = function (id) { return S.store.get().coachNotes.filter(function (n) { return n.st === id; }); };

  N.screens['coach/today'] = function () {
    var L = M.todayInterviews(N.coachId()), s = S.store.get();
    return { title: '오늘 면접', html: N.head('오늘 면접', '12월 15일 화요일 · ' + L.length + '건') + (L.length ? N.table(['시간', '학생', '지원 기업', '준비 자료', '상태', '|act'], L.map(function (b) { var past = b.time < '14:00', ok = s.prep[b.id]; return ['<b class="nw">' + F.time(b.time) + '</b>', '<b>' + esc(M.nameOf(b.st)) + '</b>', WANT[b.st] || '미정', (PREP[b.st] || ['자기소개서']).join('<br>'), past ? '마침' : ok ? '자료 확인함' : '<b>시작 전</b>', past ? N.btn('평가 쓰기', 'cn-new', { id: b.st, cls: 'line sm' }) : ok ? N.btn('확인 취소', 'cp', { id: b.id, cls: 'line sm' }) : N.btn('자료 확인', 'cp', { id: b.id, cls: 'line sm' })]; })) : '<div class="empty"><p>오늘은 예약된 면접이 없습니다.</p></div>') + '<h2 class="s">다음 예약</h2>' + next() };
  };
  function next() { var L = S.store.get().bookings.filter(function (b) { return b.coach === N.coachId() && b.date > DATA.TODAY; }).sort(function (a, b) { return a.date + a.time < b.date + b.time ? -1 : 1; }); return L.length ? N.table(['날짜', '시간', '학생', '지원 기업'], L.map(function (b) { return [F.mdw(b.date), '<b>' + F.time(b.time) + '</b>', esc(M.nameOf(b.st)), WANT[b.st] || '미정']; })) : '<div class="empty"><p>예약이 없습니다.</p></div>'; }
  R.acts.cp = function (d) { var on; S.store.update(function (s) { on = s.prep[d.id] = !s.prep[d.id]; }); S.toast(on ? '준비 자료를 확인했습니다' : '확인을 취소했습니다'); };

  N.screens['coach/schedule'] = function (p, ui) {
    var c = N.coachId(); ui.w = ui.w || D.monday(DATA.TODAY); var days = [0, 1, 2, 3, 4, 5].map(function (i) { return D.add(ui.w, i); });
    return { title: '내 일정', html: N.head('내 일정', '열린 시간만 학생이 예약할 수 있습니다. 칸을 누르면 열리고 닫힙니다.') + '<div class="tools"><button type="button" class="btn line sm" data-act="cs-w" data-id="-7"' + (ui.w <= D.monday(DATA.TODAY) ? ' disabled' : '') + '>이전 주</button><b style="font-size:16px;color:var(--ink);padding:0 8px">' + F.range(ui.w, D.add(ui.w, 6)) + '</b><button type="button" class="btn line sm" data-act="cs-w" data-id="7"' + (ui.w >= '2026-12-28' ? ' disabled' : '') + '>다음 주</button></div>' +
      '<div class="tw"><table class="week"><thead><tr><th scope="col" style="width:88px">시간</th>' + days.map(function (d) { return '<th scope="col" class="' + (d === DATA.TODAY ? 't' : '') + '">' + F.wd(D.dow(d)) + ' ' + (+d.slice(8)) + '일' + (d === DATA.TODAY ? ' · 오늘' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' + DATA.SLOTS.map(function (t) { return '<tr><td class="nw">' + F.time(t) + '</td>' + days.map(function (d) { var s = M.slot(c, d, t), past = d < DATA.TODAY || (d === DATA.TODAY && t < '14:00'); return '<td>' + (typeof s === 'object' ? '<span class="bk">' + esc(M.nameOf(s.st)) + '</span>' : past ? '<span class="sub small" style="display:block;text-align:center">지남</span>' : '<button type="button" class="' + s + '" data-act="cs-t" data-id="' + d + '" data-s="' + t + '" data-k="cs-' + d + t + '" aria-label="' + F.mdw(d) + ' ' + F.time(t) + ' ' + (s === 'open' ? '열림, 닫기' : '닫힘, 열기') + '">' + (s === 'open' ? '열림' : '닫힘') + '</button>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' };
  };
  R.acts['cs-w'] = function (d) { R.ui.w = D.add(R.ui.w, +d.id); R.paint(); };
  R.acts['cs-t'] = function (d) { var c = N.coachId(); M.toggleSlot(c, d.id, d.s); S.toast(F.md(d.id) + ' ' + S.josa(F.time(d.s), '을/를') + (M.slot(c, d.id, d.s) === 'open' ? ' 열었습니다 · 학생이 예약할 수 있습니다' : ' 닫았습니다 · 앱에서 고를 수 없습니다')); };

  N.screens['coach/students'] = function (p, ui) {
    var L = mine(), id = ui.s && L.indexOf(ui.s) >= 0 ? ui.s : L[0]; if (!id) return { title: '담당 학생', html: N.head('담당 학생') + '<div class="empty"><p>아직 맡은 학생이 없습니다.</p></div>' };
    var nt = notes(id), bs = M.bookingsOf(id).filter(function (b) { return b.coach === N.coachId(); });
    return { title: '담당 학생', html: N.head('담당 학생', L.length + '명', N.btn('평가 쓰기', 'cn-new', { id: id, cls: 'pri' })) + '<div class="split"><section>' + N.table(['학생', '지원 기업', '면접|num', '최근 평가'], L.map(function (i) { var n = notes(i)[0]; return { cls: i === id ? 'on' : '', c: ['<button type="button" class="nm" data-act="cs-s" data-id="' + i + '" data-k="cst-' + i + '" aria-pressed="' + (i === id) + '">' + esc(M.nameOf(i)) + '</button>', (WANT[i] || '미정') + ' 지원', M.bookingsOf(i).length + '회', n ? n.score + '점 · ' + F.md(n.at.slice(0, 10)) : '<span class="sub">없음</span>'] }; })) + '</section><aside class="panel"><h2>' + esc(M.nameOf(id)) + '</h2><p class="sub">' + (WANT[id] || '미정') + ' 지원 · ' + M.student(id).grade + '</p><h3 style="font-size:14px;color:var(--ink);margin-top:16px">면접</h3><ul class="log">' + bs.map(function (b) { return '<li><p>' + F.mdw(b.date) + ' ' + F.time(b.time) + '</p></li>'; }).join('') + '</ul><h3 style="font-size:14px;color:var(--ink);margin-top:24px">평가 ' + nt.length + '건</h3>' + (nt.length ? '<ul class="log">' + nt.map(function (n) { return '<li><small>' + F.dt(n.at) + ' · 5점 중 ' + n.score + '점</small><p>좋았던 점: ' + esc(n.good) + '</p><p>고칠 점: ' + esc(n.fix) + '</p></li>'; }).join('') + '</ul>' : '<p class="sub" style="padding:8px 0">아직 쓴 평가가 없습니다.</p>') + '</aside></div>' };
  };
  R.acts['cs-s'] = function (d) { R.ui.s = d.id; R.paint(); };
  R.acts['cn-new'] = function (d) { S.sheet({ title: M.nameOf(d.id) + ' 면접 평가', body: S.field({ name: 'score', label: '점수', type: 'select', opts: [[5, '5점 · 바로 실전 가능'], [4, '4점 · 조금만 다듬기'], [3, '3점 · 한 번 더 연습'], [2, '2점 · 답변 다시 짜기'], [1, '1점 · 처음부터 준비']], value: 4 }) + S.field({ name: 'good', label: '좋았던 점', type: 'textarea', rows: 3 }) + S.field({ name: 'fix', label: '고칠 점', type: 'textarea', rows: 3, hint: '학생 앱의 면접 교육에도 보입니다.' }), foot: N.save('저장', 'cn-save', d.id) }); };
  R.acts['cn-save'] = function (d, el) { var f = S.formOf(el), v = S.values(f), e = {}; if (!v.good) e.good = '좋았던 점을 적어 주세요.'; if (!v.fix) e.fix = '고칠 점을 적어 주세요.'; if (S.errors(f, e)) return; S.close(); R.ui.s = d.id; M.addNote({ st: d.id, score: +v.score, good: v.good, fix: v.fix }); S.toast('평가를 저장했습니다'); };

  N.screens['coach/chat'] = function (p, ui) { var L = S.store.get().threads.filter(function (t) { return t.coach === N.coachId(); }); return { title: '학생과 대화', html: N.head('학생과 대화', '운영팀도 같은 대화를 봅니다.') + N.chat('coach', L, ui, 'ch-c') }; };
  R.acts['ch-c'] = function (d) { R.ui.t = d.id; R.paint(); };
})();
