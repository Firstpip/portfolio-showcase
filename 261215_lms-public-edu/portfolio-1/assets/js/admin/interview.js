/* 기업과 합격자, 면접 교육비, 면접 대화 */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, N = S.admin, F = S.fmt, esc = S.esc, icon = S.icon, DATA = S.data;

  // 이미 합격한 졸업생 이름(가상). 기업별 합격 수와 같다
  var PASSED = { c1: ['염수빈', '하지훈', '명예은', '도승아', '천유진', '선우빈'], c2: ['맹지호', '채수아', '위동현', '감나연'], c3: ['연지민', '용하은', '빈세영'], c4: ['추다인', '경민재'], c5: ['단은서'] };
  N.screens.companies = function (p, ui) {
    var s = S.store.get(); ui.c = ui.c || 'c1'; var c = s.companies.find(function (x) { return x.id === ui.c; }) || s.companies[0], res = s.results.filter(function (r) { return r.c === c.id; }).map(function (r) { return [r.name, r.res, F.md(r.at)]; }).concat((PASSED[c.id] || []).map(function (n) { return [n, '합격', '2026년 상반기']; }));
    var T = s.companies.reduce(function (t, x) { return [t[0] + x.applied, t[1] + x.passed]; }, [0, 0]);
    return { title: '기업과 합격자', html: N.head('기업과 합격자', '지원 ' + T[0] + '명 · 합격 ' + T[1] + '명', N.btn('기업 추가', 'co-new') + N.btn('합격 결과 입력', 'co-res', { cls: 'pri' })) + '<div class="split"><section>' + N.table(['기업', '분야', '지원|num', '합격|num', '다음 필기시험'], s.companies.map(function (x) { return { cls: x === c ? 'on' : '', c: ['<button type="button" class="nm" data-act="co-s" data-id="' + x.id + '" data-k="co-' + x.id + '" aria-pressed="' + (x === c) + '">' + esc(x.name) + '</button>', esc(x.field), x.applied + '명', '<b>' + x.passed + '명</b>', esc(x.next)] }; })) + '</section><aside class="panel"><h2>' + esc(c.name) + ' 결과</h2>' + (res.length ? N.table(['이름', '결과', '시기'], res.map(function (r) { return ['<b>' + esc(r[0]) + '</b>', r[1], r[2]]; })) : '<div class="empty"><p>아직 입력한 결과가 없습니다.</p></div>') + '</aside></div>' };
  };
  R.acts['co-s'] = function (d) { R.ui.c = d.id; R.paint(); };
  R.acts['co-new'] = function () { S.sheet({ title: '기업 추가', body: S.field({ name: 'name', label: '기업 이름' }) + '<div class="grid2">' + S.field({ name: 'field', label: '분야', ph: '예: 전력' }) + S.field({ name: 'next', label: '다음 필기시험', type: 'date', value: '2027-04-24' }) + '</div>', foot: N.save('추가', 'co-save') }); };
  R.acts['co-save'] = function (d, el) { var f = S.formOf(el), v = S.values(f), e = {}; if (!v.name) e.name = '기업 이름을 적어 주세요.'; else if (S.store.get().companies.some(function (c) { return c.name === v.name; })) e.name = '이미 있는 기업입니다.'; if (!v.field) e.field = '분야를 적어 주세요.'; if (S.errors(f, e)) return; S.close(); S.store.update(function (s) { var id = 'c' + (++s.seq); R.ui.c = id; s.companies.push({ id: id, name: v.name, field: v.field, applied: 0, passed: 0, next: v.next ? F.md(v.next) : '미정' }); }); S.toast('기업을 추가했습니다'); };
  R.acts['co-res'] = function () { var s = S.store.get(); S.sheet({ title: '합격 결과 입력', body: S.field({ name: 'c', label: '기업', type: 'select', opts: s.companies.map(function (c) { return [c.id, c.name]; }), value: R.ui.c }) + S.field({ name: 'name', label: '학생', type: 'select', opts: M.feeStudents().map(function (x) { return [x.name, x.name + ' · ' + x.no]; }), value: '백시윤' }) + S.field({ name: 'res', label: '결과', type: 'select', opts: [['합격', '합격'], ['불합격', '불합격']] }) + S.check({ name: 'isNew', label: '지원자 수에 아직 없는 학생' }), foot: N.save('저장', 'co-res-ok') }); };
  R.acts['co-res-ok'] = function (d, el) { var v = S.values(S.formOf(el)); S.close(); R.ui.c = v.c; M.addResult(v.c, v); S.toast(v.name + ' · ' + S.josa(v.res, '로') + ' 저장했습니다'); };

  var FS = { none: '<b>청구 전</b>', sent: '<b>납부 대기</b>', paid: '납부 완료' };
  N.screens.fees = function (p, ui) {
    var all = M.fees(), n = { all: all.length }; all.forEach(function (f) { n[f.status] = (n[f.status] || 0) + 1; }); ui.f = ui.f || 'all'; var L = all.filter(function (f) { return ui.f === 'all' || f.status === ui.f; }).sort(function (a, b) { var o = { none: 1, sent: 1, paid: 2 }; return (a.st === 'han' ? 0 : o[a.status]) - (b.st === 'han' ? 0 : o[b.status]); });
    return { title: '면접 교육비', html: N.head('면접 교육비', '받은 교육비 ' + F.won((n.paid || 0) * DATA.COACH_FEE) + ' · 받을 교육비 ' + F.won(((n.none || 0) + (n.sent || 0)) * DATA.COACH_FEE)) + '<div class="tools">' + N.chips([['all', '전체 ' + n.all], ['none', '청구 전 ' + (n.none || 0)], ['sent', '납부 대기 ' + (n.sent || 0)], ['paid', '납부 완료 ' + (n.paid || 0)]], ui.f, 'fe-f') + '</div>' + (L.length ? N.table(['과정', '금액|num', '학생', '면접', '상태', '청구한 때', '낸 때', '|act'], L.map(function (f) { var q = M.bookingsOf(f.st).length; return [f.title, F.won(DATA.COACH_FEE), '<a class="nm" href="#/students/' + f.st + '">' + esc(M.nameOf(f.st)) + '</a>', q + '회 예약', FS[f.status], '<span class="nw">' + F.dt(f.sentAt) + '</span>', '<span class="nw">' + F.dt(f.paidAt) + '</span>', f.status === 'none' ? N.btn('청구하기', 'fe-send', { id: f.id, cls: 'line sm' }) : f.status === 'sent' ? N.btn('수납 확인', 'fe-paid', { id: f.id, cls: 'line sm' }) : '']; })) : '<div class="empty"><p>해당하는 교육비가 없습니다.</p></div>') };
  };
  R.acts['fe-f'] = function (d) { R.ui.f = d.id; R.paint(); };
  var fee = function (id) { return M.fees().find(function (f) { return f.id === id; }); };
  R.acts['fe-send'] = function (d) { S.confirm({ title: M.nameOf(fee(d.id).st) + '에게 교육비를 청구할까요?', box: '<b>면접 4회 과정 ' + F.won(DATA.COACH_FEE) + '</b>', lines: ['결제선생으로 청구서를 보냅니다.'], ok: '청구하기', onOk: function () { M.setFee(d.id, 'sent'); S.toast('청구했습니다'); } }); };
  R.acts['fe-paid'] = function (d) { S.confirm({ title: '수납을 확인했나요?', lines: [M.nameOf(fee(d.id).st) + ' · ' + F.won(DATA.COACH_FEE), '납부 완료로 바꾸면 면접을 예약할 수 있습니다.'], ok: '수납 완료', onOk: function () { M.setFee(d.id, 'paid'); S.toast('수납을 확인했습니다'); } }); };

  // 대화 화면: 관리자와 코치가 함께 쓴다. by = 'admin' | 'coach'
  N.chat = function (by, threads, ui, act) {
    var t = threads.find(function (x) { return x.id === ui.t; }) || threads[0]; if (!t) return '<div class="empty"><p>아직 대화가 없습니다.</p></div>';
    var un = {}; threads.forEach(function (x) { un[x.id] = M.unread(x, by); }); if (ui.t) M.readThread(t.id, by); else { ui.t = t.id; ui.first = un[t.id]; }
    var c = DATA.COACHES[t.coach];
    return '<div class="chatw"><div class="li">' + threads.map(function (x) { var m = x.msgs[x.msgs.length - 1], n = un[x.id]; return '<button type="button" data-act="' + act + '" data-id="' + x.id + '" data-k="th-' + x.id + '" aria-pressed="' + (x === t) + '"><b>' + esc(M.nameOf(x.st)) + (by === 'admin' ? ' · ' + DATA.COACHES[x.coach].name + ' 코치' : '') + '</b>' + (n ? ' <span class="badge">새 메시지 ' + n + '</span>' : '') + '<p>' + (m ? esc(m.text) : '아직 메시지가 없습니다') + '</p></button>'; }).join('') + '</div><div class="bd"><div class="talk">' + (t.msgs.length ? t.msgs.map(function (m) { var me = m.by === by; return '<div class="msg' + (me ? ' me' : '') + '"><p class="who"><b>' + (m.by === 'student' ? esc(M.nameOf(t.st)) + ' · 수강생' : m.by === 'coach' ? c.name + ' · 코치' : (m.who || '정다현') + ' · 운영팀') + '</b> ' + F.ago(m.at) + '</p><p class="bub">' + esc(m.text) + '</p></div>'; }).join('') : '<p class="sub">첫 메시지를 보내 보세요.</p>') + '</div><form class="compose" data-form><label class="vh" for="f-say">메시지</label><input id="f-say" name="say" placeholder="' + esc(M.nameOf(t.st)) + (by === 'admin' ? ', ' + c.name + ' 코치에게' : '에게') + ' 쓰기" autocomplete="off"><button type="button" class="btn" data-submit data-act="say" data-id="' + t.id + '" data-s="' + by + '" data-edit>보내기</button></form></div></div>';
  };
  R.acts.say = function (d) { var i = document.getElementById('f-say'), v = i.value.trim(); if (!v) { i.focus(); return S.toast('보낼 말을 적어 주세요'); } R.fresh = true; M.say(d.id, d.s, v); document.getElementById('f-say').focus(); };
  N.screens.chats = function (p, ui) {
    var td = p[0] === 'today', all = S.store.get().threads, L = td ? all.filter(function (t) { return M.todayInterviews().some(function (b) { return b.st === t.st; }); }) : all;
    return { title: '면접 대화', html: N.head('면접 대화', '학생, 코치, 운영팀이 같은 대화를 봅니다.') + (td ? '<h2 class="s first">오늘 면접 ' + M.todayInterviews().length + '건</h2>' + N.table(['시간', '학생', '코치', '자리'], M.todayInterviews().map(function (b) { return ['<b>' + F.time(b.time) + '</b>', esc(M.nameOf(b.st)), DATA.COACHES[b.coach].name, '3층 2호실']; })) + '<div style="height:24px"></div>' : '') + N.chat('admin', L, ui, 'ch-a') };
  };
  R.acts['ch-a'] = function (d) { R.ui.t = d.id; R.paint(); };
})();
