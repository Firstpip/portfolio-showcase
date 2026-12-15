/* 수강생 명부·상세·엑셀 등록, 수강료 결제 */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, N = S.admin, F = S.fmt, D = S.date, P = S.plan, esc = S.esc, icon = S.icon, DATA = S.data;

  N.screens.students = function (p, ui) {
    if (p[0] === 'import') return imp(ui);
    if (p[0] === 'class') { if (ui.cls === undefined) ui.cls = M.cls(p[1]) ? p[1] : ''; } else if (p[0]) return detail(p[0]);
    ui.q = ui.q || ''; ui.cls = ui.cls || ''; ui.page = ui.page || 0;
    var all = M.students(), L = all.filter(function (x) { return (!ui.cls || x.cid === ui.cls) && (!ui.q || (x.name + ' ' + x.no + ' ' + x.phone).indexOf(ui.q) >= 0); });
    var add = L.filter(function (x) { return /^x/.test(x.id); }), list = add.length && !ui.q ? L.filter(function (x) { return x.id === 'han'; }).concat(add, L.filter(function (x) { return x.id !== 'han' && !/^x/.test(x.id); })) : L, rows = list.slice(ui.page * 20, ui.page * 20 + 20);
    return { title: '수강생', html: N.head('수강생', '재원생 ' + F.n(all.length) + '명', '<a class="btn line" href="#/students/import" data-edit>' + icon('file') + '엑셀 등록</a>' + N.btn('명부 내려받기', 'st-csv', { view: 1 })) + '<div class="tools"><div class="search">' + icon('search') + '<label class="vh" for="st-q">이름, 학번, 연락처 검색</label><input id="st-q" type="search" placeholder="이름, 학번, 연락처" data-live="st-q" value="' + esc(ui.q) + '"></div><label class="vh" for="st-c">반</label><select id="st-c" data-change="st-c"><option value="">모든 반</option>' + M.classes().map(function (c) { return '<option value="' + c.id + '"' + (ui.cls === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></div>' +
      (rows.length ? N.table(['이름', '학년', '학번', '반', '연락처', '12월 수강료', '이용'], rows.map(function (x) { var v = M.invoice(x.id, '2026-12').status; return ['<a class="nm" href="#/students/' + x.id + '">' + esc(x.name) + '</a>', x.grade, x.no, esc(x.cls), x.phone, v === 'late' ? '<b class="bad">연체</b>' : v === 'paid' ? '납부' : '없음', M.locked(x.id) ? '제한' : '정상']; })) + N.pager(ui.page, L.length, 'st-page') : '<div class="empty"><p>' + (ui.q ? '‘' + esc(ui.q) + '’에 맞는 수강생이 없습니다.' : '이 반에는 아직 수강생이 없습니다.') + '</p>' + N.btn(ui.q ? '검색 지우기' : '모든 반 보기', 'st-clear', { view: 1 }) + '</div>') };
  };
  R.live['st-q'] = function (e) { R.ui.q = e.value.trim(); R.ui.page = 0; R.paint(); };
  R.live['st-c'] = function (e) { R.ui.cls = e.value; R.ui.page = 0; R.paint(); };
  R.acts['st-page'] = function (d) { R.ui.page += +d.id; R.paint(); scrollTo(0, 0); };
  R.acts['st-clear'] = function () { R.ui.q = ''; R.ui.cls = ''; R.paint(); };
  R.acts['st-csv'] = function () { S.csv('수강생_명부.csv', [['이름', '학년', '학번', '반', '연락처']].concat(M.students().map(function (x) { return [x.name, x.grade, x.no, x.cls, x.phone]; }))); S.toast('명부 ' + F.n(M.students().length) + '명을 내려받았습니다'); };

  function detail(id) {
    var x = M.student(id); if (!x) return { redirect: 'students' };
    var a = S.store.get().accounts[id], r = M.risk(id), v = M.invoice(id, '2026-12').status, pl = a && a.plan ? M.plan(a) : null;
    var f = '<div data-form><div class="grid2">' + S.field({ name: 'name', label: '이름', value: x.name }) + S.field({ name: 'phone', label: '연락처', type: 'tel', value: x.phone }) + S.field({ name: 'grade', label: '학년', type: 'select', opts: P.GRADES.map(function (g) { return [g, g]; }), value: x.grade }) + S.field({ name: 'cls', label: '반', type: 'select', opts: M.classes().map(function (c) { return [c.id, c.name]; }), value: x.cid }) + S.field({ name: 'parent', label: '보호자 연락처 (선택)', type: 'tel', value: x.parent }) + '</div>' + N.btn('저장', 'st-save', { id: id, cls: 'pri' }) + '</div>';
    var rows = [['학번', x.no], ['등록일', F.md(x.joined)], ['로그인', x.login], ['마지막 접속', x.away ? x.away + '일 전' : '오늘'], ['수강료', v === 'late' ? '12월 연체' : v === 'paid' ? '12월 납부' : '청구 없음'], ['이용', M.locked(id) ? '제한 중' : '정상']];
    if (a) rows.push(['학습 계획', pl ? '총 ' + pl.total + '주, ' + F.md(pl.end) + ' 끝' : '아직 만들지 않음'], ['이번 주', pl ? M.weekRate(a) + '% 달성' : '—']);
    return { title: x.name, html: N.head(x.name, x.grade + ' · ' + esc(x.cls), (r ? '<a class="btn line" href="#/risk/' + id + '">이탈 위험 ' + r.level + '</a>' : '') + '<a class="btn line" href="#/payments">결제</a>', ['students', '수강생']) + '<div class="split"><section><h2 class="s first">기본 정보</h2>' + f + '<h2 class="s">변경 이력</h2>' + N.table(['때', '바꾼 사람', '항목', '전', '후'], M.history(id).map(function (h) { return ['<span class="nw">' + F.dt(h.at) + '</span>', esc(h.who), h.field, esc(h.from), '<b>' + esc(h.to) + '</b>']; })) + '</section><aside><h2 class="s first">현황</h2><dl class="kvs" style="border-top:1px solid var(--ink)">' + rows.map(function (z) { return '<div><dt>' + z[0] + '</dt><dd>' + esc(z[1]) + '</dd></div>'; }).join('') + '</dl></aside></div>' };
  }
  R.acts['st-save'] = function (d, el) {
    var f = S.formOf(el), v = S.values(f), e = {}, tel = /^01\d-\d{4}-\d{4}$/; if (!v.name) e.name = '이름을 적어 주세요.'; if (!tel.test(v.phone)) e.phone = '010-0000-0000 모양으로 적어 주세요.'; if (v.parent && !tel.test(v.parent)) e.parent = '010-0000-0000 모양으로 적어 주세요.';
    if (S.errors(f, e)) return; var n = M.updateStudent(d.id, v); S.toast(n ? n + '개 항목을 저장했습니다 · 변경 이력에 남았습니다' : '바뀐 내용이 없습니다');
  };

  /* 엑셀 등록 */
  var SAMPLE = '문하린,고3,26-0881,k2,010-0000-0881|우지훈,졸업,26-0882,k3,010-0000-0882|편서아,고2,26-0883,k2,010-0000-0883|제갈윤,졸업,26-0884,k3,010-0000-0884|국도현,고3,26-0885,k4,010-0000-0885|반나은,고3,26-0886,k2,010-0000-088|어진서,졸업,26-0887,k3,010-0000-0887|모은채,고1,26-0888,k2,010-0000-0888|복태윤,고3,26-0889,k4,010-0000-0889|설지아,졸업,26-0890,k3,010-0000-0890|탁준우,고2,26-0891,k2,010-0000-0891|형다인,고3,26-0418,k2,010-0000-0892|금서진,졸업,26-0893,k4,010-0000-0893|인유나,고3,26-0894,k2,010-0000-0894|옥승현,졸업,26-0895,k3,010-0000-0895|기예린,고2,26-0896,k2,010-0000-0896|피건우,고3,26-0897,k4,010-0000-0897|목가은,졸업,26-0898,k3,010-0000-0898|소재민,고3,26-0899,k2,010-0000-0899|봉하율,고1,26-0900,k2,010-0000-0900';
  function checkRows(rows) {
    var nos = {}, cid = {}; M.classes().forEach(function (c) { cid[c.name.replace(/\s/g, '')] = c.id; }); M.students().forEach(function (x) { nos[x.no] = 1; });
    return rows.map(function (r) { var o = { name: r[0], grade: r[1], no: r[2], cls: r[3], phone: r[4] }, e = []; if (!o.name) e.push('이름 없음'); if (!/^01\d-\d{4}-\d{4}$/.test(o.phone || '')) e.push('전화번호 자릿수'); if (!/^\d\d-\d{4}$/.test(o.no || '')) e.push('학번 모양'); else if (nos[o.no]) e.push('학번 중복'); if (P.GRADES.indexOf(o.grade) < 0) e.push('학년 확인'); o.cid = cid[(o.cls || '').replace(/\s/g, '')]; if (!o.cid) e.push('없는 반'); if (!e.length) nos[o.no] = 1; o.err = e.join(', '); return o; });
  }
  function imp(ui) {
    var R0 = ui.rows, ok = R0 ? R0.filter(function (r) { return !r.err; }).length : 0;
    var h = N.head('엑셀로 수강생 등록', '양식을 채운 엑셀 파일(.xlsx)이나 CSV를 올립니다. 오류가 있는 행은 등록하지 않습니다.', '', ['students', '수강생']) + '<div class="tools">' + N.btn('양식 내려받기', 'im-form', { icon: 'down2' }) + '<span data-edit>' + S.filePick({ id: 'im-file', label: '파일 고르기', change: 'im-file', accept: '.xlsx,.csv' }) + '</span>' + N.btn('샘플 파일 불러오기', 'im-sample', { cls: R0 ? 'line' : 'pri' }) + '</div>' + (ui.bad ? '<p class="imerr" role="alert">' + icon('alert') + '<span><b>' + esc(ui.name) + '</b> ' + esc(ui.bad) + '</span></p>' : '');
    if (ui.done) h += '<div class="empty"><p><b style="color:var(--ink)">' + ui.done + '명을 등록했습니다.</b> 재원생은 ' + F.n(M.students().length) + '명입니다.</p><a class="btn line" href="#/students">명부 보기</a></div>';
    else if (R0) h += '<h2 class="s" style="margin-top:24px">' + esc(ui.name) + ' · ' + R0.length + '행 중 정상 ' + ok + ', 오류 ' + (R0.length - ok) + '</h2>' + N.table(['행|num', '이름', '학년', '학번', '반', '연락처', '확인'], R0.map(function (r, i) { return { cls: r.err ? 'err-row' : '', c: [i + 2, esc(r.name), esc(r.grade), esc(r.no), esc(r.cls), esc(r.phone), r.err ? '<b class="bad">' + r.err + '</b>' : '정상'] }; })) + '<div class="tools" style="margin-top:16px">' + N.btn('정상 ' + ok + '명 등록', 'im-go', { cls: 'pri', off: !ok }) + N.btn('취소', 'im-cancel') + '</div>';
    else h += N.table(['열 이름', '넣을 값', '예'], [['이름', '필수', '김하늘'], ['학년', '고1 · 고2 · 고3 · 졸업', '고3'], ['학번', '두 자리-네 자리, 겹치지 않게', '26-0881'], ['반', M.classes().map(function (c) { return esc(c.name); }).join(' · '), esc(M.classes()[0].name)], ['연락처', '숫자 11자리와 붙임표', '010-0000-0881']]);
    return { title: '엑셀 등록', html: h };
  }
  var COLS = ['이름', '학년', '학번', '반', '연락처'];
  R.acts['im-form'] = function () { S.download('수강생_등록_양식.xlsx', S.xlsx.write('수강생', [COLS])); S.toast('엑셀 양식을 내려받았습니다'); };
  function load(name, rows, bad) { var u = R.ui; u.done = 0; u.name = name; u.bad = bad || ''; u.rows = bad ? null : checkRows(rows); R.paint(); }
  R.acts['im-sample'] = function () { load('12월_신규_수강생.xlsx', SAMPLE.split('|').map(function (r) { r = r.split(','); r[3] = (M.cls(r[3]) || M.classes()[0]).name; return r; })); };
  R.live['im-file'] = function (e) {
    var f = e.files[0]; if (!f) return; e.value = '';
    S.xlsx.read(f).then(function (all) {
      var h = all[0] || [], at = COLS.map(function (c) { return h.indexOf(c); }), miss = COLS.filter(function (c, i) { return at[i] < 0; });
      if (miss.length) throw Error('첫 행에 ‘' + miss.join(', ') + '’ 열이 없습니다. 양식을 내려받아 채워 주세요.');
      var rows = all.slice(1).filter(function (r) { return r.some(Boolean); }).map(function (r) { r = at.map(function (i) { return r[i] || ''; }); r[4] = tel(r[4]); return r; });
      if (!rows.length) throw Error('등록할 행이 없습니다. 둘째 행부터 채워 주세요.');
      load(f.name, rows);
    }).catch(function (x) { load(f.name, null, x.message); });
  };
  function tel(t) { var n = t.replace(/\D/g, ''); if (/^1\d{9}$/.test(n)) n = '0' + n; return /^01\d{9}$/.test(n) ? n.slice(0, 3) + '-' + n.slice(3, 7) + '-' + n.slice(7) : t; }   // 엑셀이 지운 맨 앞 0을 되살린다
  R.acts['im-go'] = function () { var ok = R.ui.rows.filter(function (r) { return !r.err; }); R.ui.done = ok.length; R.ui.rows = null; M.importRows(ok); S.toast(ok.length + '명을 등록했습니다'); };
  R.acts['im-cancel'] = function () { R.ui.rows = null; R.paint(); };

  /* 결제 */
  var ST = { none: '발송 전', sent: '발송 · 납부 대기', late: '연체', paid: '납부 완료' };
  function pageIds(rows) { return rows.filter(function (x) { return M.invoice(x.id, '2027-01').status === 'none'; }).map(function (x) { return x.id; }); }
  N.screens.payments = function (p, ui) {
    if (!ui.f) { ui.f = p[0] === 'late' ? 'late' : 'jan'; ui.page = 0; ui.q = ''; }
    var all = M.students(), late = all.filter(function (x) { return M.unpaid(x.id); }), month = ui.f === 'jan' ? '2027-01' : '2026-12', L = (ui.f === 'late' ? late : ui.f === 'lock' ? all.filter(function (x) { return M.locked(x.id); }) : all.filter(function (x) { return ui.f === 'jan' || M.invoice(x.id, month).status !== 'none'; })).filter(function (x) { return !ui.q || (x.name + x.no).indexOf(ui.q) >= 0; }), rows = L.slice(ui.page * 20, ui.page * 20 + 20), wait = all.filter(function (x) { return M.invoice(x.id, '2027-01').status === 'none'; }).length;
    return { title: '수강료 결제', html: N.head('수강료 결제', '월 ' + F.won(DATA.FEE) + ' · 1월 청구 전 ' + F.n(wait) + '명 · 12월 연체 ' + late.length + '명', ui.f === 'jan' && pageIds(rows).length ? N.btn('이 페이지 ' + pageIds(rows).length + '명에게 보내기', 'pm-all', { icon: 'send' }) : '') + '<div class="tools">' + N.chips([['jan', '1월 수강료'], ['dec', '12월 수강료'], ['late', '연체 ' + late.length], ['lock', '이용 제한 ' + all.filter(function (x) { return M.locked(x.id); }).length]], ui.f, 'pm-f') + '<div class="search" style="width:220px">' + icon('search') + '<label class="vh" for="pm-q">이름이나 학번 검색</label><input id="pm-q" type="search" placeholder="이름, 학번" data-live="pm-q" value="' + esc(ui.q) + '"></div></div>' +
      (rows.length ? N.table(['청구', '학생', '금액|num', '상태', '보낸 때', '낸 때', '이용', '|act'], rows.map(function (x) { var m = ui.f === 'lock' && M.invoice(x.id, '2026-12').status !== 'late' ? '2027-01' : month, v = M.invoice(x.id, m), lk = M.locked(x.id); return [F.month(m) + ' 수강료', '<a class="nm" href="#/students/' + x.id + '">' + esc(x.name) + '</a>', F.won(DATA.FEE), v.status === 'late' ? '<b class="bad">연체</b>' : v.status === 'paid' ? ST.paid : '<b>' + ST[v.status] + '</b>', '<span class="nw">' + F.dt(v.sentAt) + '</span>', '<span class="nw">' + F.dt(v.paidAt) + '</span>', lk ? '<b>제한 중</b>' : '정상', (v.status === 'none' ? N.btn('청구서 보내기', 'pm-send', { id: x.id, cls: 'line sm' }) : v.status === 'paid' ? '' : N.btn('납부 확인', 'pm-paid', { id: x.id, s: m, cls: 'line sm' })) + N.btn(lk ? '제한 풀기' : '이용 제한', 'pm-lock', { id: x.id, cls: 'line sm' })]; })) + N.pager(ui.page, L.length, 'st-page') : '<div class="empty"><p>조건에 맞는 학생이 없습니다.</p></div>') };
  };
  R.acts['pm-f'] = function (d) { R.ui.f = d.id; R.ui.page = 0; R.paint(); };
  R.live['pm-q'] = function (e) { R.ui.q = e.value.trim(); R.ui.page = 0; R.paint(); };
  R.acts['pm-send'] = function (d) { S.confirm({ title: M.nameOf(d.id) + '에게 청구서를 보낼까요?', box: '<b>1월 수강료 ' + F.won(DATA.FEE) + '</b>', lines: ['결제선생으로 보내고 알림톡과 앱 알림이 함께 갑니다.', '납부 기한은 12월 22일입니다.'], ok: '보내기', onOk: function () { M.sendInvoices([d.id], '2027-01'); S.toast('청구서를 보냈습니다'); } }); };
  R.acts['pm-all'] = function () { var ids = pageIds(M.students().filter(function (x) { return !R.ui.q || (x.name + x.no).indexOf(R.ui.q) >= 0; }).slice(R.ui.page * 20, R.ui.page * 20 + 20)); S.confirm({ title: ids.length + '명에게 청구서를 보낼까요?', box: '<b>합계 ' + F.won(ids.length * DATA.FEE) + '</b>', lines: ['1월 수강료, 납부 기한 12월 22일'], ok: '보내기', onOk: function () { M.sendInvoices(ids, '2027-01'); S.toast(ids.length + '명에게 보냈습니다'); } }); };
  R.acts['pm-paid'] = function (d) { S.confirm({ title: '납부를 확인했나요?', lines: [M.nameOf(d.id) + ' · ' + F.month(d.s) + ' 수강료 ' + F.won(DATA.FEE), '납부 완료로 바꾸고 이용 제한도 풉니다.'], ok: '납부 완료로 바꾸기', onOk: function () { M.payInvoice(d.id, d.s); S.toast('납부 완료로 바꿨습니다'); } }); };
  R.acts['pm-lock'] = function (d) { var on = !M.locked(d.id), n = M.nameOf(d.id), un = M.invoice(d.id, '2026-12').status !== 'late' && M.invoice(d.id, '2027-01').status === 'none'; S.confirm({ title: n + (on ? ' 이용을 제한할까요?' : ' 이용 제한을 풀까요?'), lines: on ? ['앱에서 강의, 자료, 시험이 잠깁니다.', '공지, 질문, 결제는 계속 쓸 수 있습니다.'].concat(un ? ['1월 청구서를 함께 보냅니다. 내면 바로 풀립니다.'] : []) : ['강의, 자료, 시험을 다시 볼 수 있습니다.', '납부 상태는 바뀌지 않습니다.'], ok: on ? '제한하기' : '제한 풀기', onOk: function () { M.setLock(d.id, on); S.toast(on ? '이용을 제한했습니다' : '이용 제한을 풀었습니다'); } }); };
})();
