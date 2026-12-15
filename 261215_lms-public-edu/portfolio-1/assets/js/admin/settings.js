/* 관리자와 코치, 메뉴별 권한, CRM 학생 조회, 외부 연동 */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, N = S.admin, F = S.fmt, esc = S.esc, icon = S.icon, DATA = S.data;

  N.screens.staff = function () {
    return { title: '관리자와 코치', html: N.head('관리자와 코치', '계정 ' + M.staff().length + '개', N.btn('계정 추가', 'sf-new', { cls: 'pri', icon: 'plus' })) + N.table(['이름', '역할', '이메일', '볼 수 있는 메뉴|num', '마지막 로그인'], M.staff().map(function (x) { var n = N.menus(x).reduce(function (t, g) { return t + g[1].length; }, 0), c = x.coach && DATA.COACHES[x.coach]; return [(c ? '<span class="nmav"><img class="av" src="assets/img/' + c.img + '.webp" alt=""><b>' + esc(x.name) + '</b></span>' : '<b>' + esc(x.name) + '</b>'), DATA.ROLES[x.role], esc(x.email), n + '개', x.last ? F.dt(x.last) : '아직 없음']; })) };
  };
  R.acts['sf-new'] = function () { S.sheet({ title: '계정 추가', body: S.field({ name: 'name', label: '이름' }) + S.field({ name: 'email', label: '이메일', type: 'email', ph: 'name@solchae.example' }) + S.field({ name: 'role', label: '역할', type: 'select', opts: Object.keys(DATA.ROLES).map(function (k) { return [k, DATA.ROLES[k]]; }), value: 'manager', hint: '역할에 따라 보이는 메뉴가 달라집니다.' }), foot: N.save('추가', 'sf-save') }); };
  R.acts['sf-save'] = function (d, el) { var f = S.formOf(el), v = S.values(f), e = {}; if (!v.name) e.name = '이름을 적어 주세요.'; if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) e.email = '이메일 모양이 아닙니다.'; else if (M.staff().some(function (x) { return x.email === v.email; })) e.email = '이미 쓰는 이메일입니다.'; if (S.errors(f, e)) return; S.close(); S.store.update(function (s) { var id = 'sf' + (++s.seq); s.staffAdded.push({ id: id, name: v.name, email: v.email, role: v.role, last: '', coach: v.role === 'coach' ? id : undefined }); }); S.toast(v.name + ' 계정을 추가했습니다 · 로그인 화면에서 들어갈 수 있습니다'); };

  var OPT = [['none', '없음'], ['view', '보기'], ['edit', '수정']];
  N.screens.permissions = function (p, ui) {
    ui.d = ui.d || {}; var n = Object.keys(ui.d).length, cell = function (role, m, t) { var k = role + '|' + m, v = ui.d[k] || M.perm(role, m); return '<select data-change="pr" data-k="pr-' + k + '" data-key="' + k + '" class="' + (ui.d[k] ? 'ch' : '') + '" aria-label="' + DATA.ROLES[role] + ' · ' + t + '">' + OPT.map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
    return { title: '메뉴별 권한', html: N.head('메뉴별 권한', '최고 관리자는 관리자 메뉴를 모두 수정할 수 있습니다. ‘없음’으로 두면 메뉴가 보이지 않습니다.', (n ? N.btn('되돌리기', 'pr-undo') : '') + N.btn(n ? '바뀐 권한 ' + n + '개 저장' : '저장', 'pr-save', { cls: 'pri', off: !n })) + N.table(['메뉴', '최고 관리자', '학습 매니저', '정산 담당', '코치'], M.PERM_ROWS.map(function (r) { return ['<b>' + r[1] + '</b>' + (r[0].indexOf('coach/') === 0 ? ' <span class="sub">코치 화면</span>' : ''), r[0].indexOf('coach/') === 0 ? '<span class="sub">없음</span>' : '수정', cell('manager', r[0], r[1]), cell('billing', r[0], r[1]), cell('coach', r[0], r[1])]; }), 'perm cards') };
  };
  R.live.pr = function (e) { var k = e.dataset.key, p = k.split('|'); if (M.perm(p[0], p[1]) === e.value) delete R.ui.d[k]; else R.ui.d[k] = e.value; R.paint(); };
  R.acts['pr-undo'] = function () { R.ui.d = {}; R.paint(); };
  R.acts['pr-save'] = function () { var d = R.ui.d, n = Object.keys(d).length; R.ui.d = {}; M.savePerms(d); S.toast('권한 ' + n + '개를 저장했습니다 · 그 역할이 다음에 화면을 열 때 적용됩니다'); };

  N.screens.crm = function (p, ui) {
    var c = S.store.get().crm, r = ui.res;
    return { title: 'CRM 학생 조회', html: N.head('CRM 학생 조회', 'CRM에서 학생 번호로 정보를 가져가는 API입니다.') + '<div class="split" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)"><section><h2 class="s first">학생 번호로 조회</h2><form data-form>' + S.field({ name: 'no', label: '학번', value: '26-0418', hint: '예: 26-0418' }) + '<button type="button" class="btn" data-submit data-act="cr-go">조회</button></form><h2 class="s">API 키</h2><p><b style="color:var(--ink)">' + c.key + '</b></p><p class="sub" style="margin-bottom:12px">' + F.md(c.issued) + ' 발급</p>' + N.btn('키 다시 발급', 'cr-key') + '</section><section><h2 class="s first">응답</h2><pre class="json" tabindex="0">' + esc(r || 'GET /v1/students/{학번}\n\n조회하면 여기에 응답이 보입니다.') + '</pre></section></div><h2 class="s">호출 기록 ' + c.logs.length + '건</h2>' + N.table(['때', '학번', '결과', '걸린 시간|num'], c.logs.map(function (l) { return [F.dt(l.at), l.no, l.code === 200 ? '정상' : '<b class="bad">학생 없음</b>', l.ms + 'ms']; })) };
  };
  R.acts['cr-go'] = function (d, el) {
    var f = S.formOf(el), v = S.values(f); if (S.errors(f, /^\d\d-\d{4}$/.test(v.no) ? {} : { no: '두 자리-네 자리로 적어 주세요. 예: 26-0418' })) return;
    var x = M.students().find(function (y) { return y.no === v.no; }), a = x && S.store.get().accounts[x.id], o = x ? { student_no: x.no, name: x.name, grade: x.grade, class: x.cls, phone: x.phone, joined_at: x.joined, tuition: { month: '2026-12', status: M.invoice(x.id, '2026-12').status }, access: M.locked(x.id) ? 'limited' : 'active', last_seen_days: x.away } : { error: 'student_not_found', message: '학생 없음' };
    if (a && a.plan) { var pl = M.plan(a); o.plan = { weeks: pl.total, ends_on: pl.end, week_rate: M.weekRate(a) }; }
    R.ui.res = 'GET /v1/students/' + v.no + '\n' + (x ? '200 OK' : '404 · 학생 없음') + '\n\n' + JSON.stringify(o, null, 2);
    S.store.update(function (s) { s.crm.logs.unshift({ at: DATA.NOW, no: v.no, code: x ? 200 : 404, ms: 34 + (s.crm.logs.length * 7) % 23 }); });
  };
  R.acts['cr-key'] = function () { S.confirm({ title: 'API 키를 다시 발급할까요?', lines: ['지금 키는 바로 쓸 수 없게 됩니다.', 'CRM에도 새 키를 넣어야 합니다.'], ok: '다시 발급', onOk: function () { S.store.update(function (s) { s.seq++; var h = (s.seq * 7919 % 65536).toString(16).padStart(4, '0'); s.crm.key = 'sk_sample_' + h + '…' + h.slice(1); s.crm.issued = DATA.TODAY; }); S.toast('새 키를 발급했습니다'); } }); };

  var IT = [['pay', '결제선생', '수강료와 면접 교육비 청구서를 보내고 납부 결과를 받습니다.'], ['talk', '카카오 알림톡', '과제 마감, 결제, 이탈 위험 안내를 보냅니다.'], ['vimeo', 'Vimeo', '강의 영상을 재생하고 본 구간을 기록합니다.'], ['login', '카카오·Apple 로그인', '수강생이 쓰던 계정으로 로그인합니다.']];
  N.screens.integrations = function () { var s = S.store.get().integrations; return { title: '외부 연동', html: N.head('외부 연동', '연결 상태를 확인합니다.', N.btn('모두 확인', 'it-all')) + N.table(['서비스', '하는 일', '상태', '마지막 확인', '|act'], IT.map(function (x) { return ['<b class="nw">' + x[1] + '</b>', x[2], '<span class="badge">연결됨</span>', '<span class="nw">' + F.dt(s[x[0]]) + '</span>', N.btn('연결 확인', 'it-c', { id: x[0], cls: 'line sm', aria: x[1] + ' 연결 확인' })]; })) }; };
  R.acts['it-c'] = function (d) { S.store.update(function (s) { s.integrations[d.id] = DATA.NOW; }); S.toast(IT.find(function (x) { return x[0] === d.id; })[1] + ' 연결을 확인했습니다 · ' + F.dt(DATA.NOW)); };
  R.acts['it-all'] = function () { S.store.update(function (s) { IT.forEach(function (x) { s.integrations[x[0]] = DATA.NOW; }); }); S.toast('네 가지 연결을 모두 확인했습니다'); };
})();
