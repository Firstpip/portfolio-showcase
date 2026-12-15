/* 결제, 내 정보, 로그인 */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, A = S.app, DATA = S.data, F = S.fmt, esc = S.esc, icon = S.icon;

  function bills(id) {   // 수강료와 면접 교육비를 한 목록으로
    var out = []; ['2027-01', '2026-12'].forEach(function (m) { var v = M.invoice(id, m); if (v.status !== 'none') out.push({ k: m, t: F.month(m) + ' 수강료', amt: DATA.FEE, v: v, due: m === '2027-01' ? '2026-12-22' : '2026-11-25' }); });
    M.fees().filter(function (f) { return f.st === id && f.status !== 'none'; }).forEach(function (f) { out.push({ k: 'fee:' + f.id, t: f.title, amt: DATA.COACH_FEE, v: f, due: '2026-12-22' }); });
    return out;
  }
  A.screens.pay = function () {
    var a = M.acct(), L = bills(a.id), open = L.filter(function (b) { return b.v.status !== 'paid'; }), paid = L.filter(function (b) { return b.v.status === 'paid'; });
    var h = A.head('결제');
    if (M.locked(a.id)) h += '<p class="pad bad" style="padding-bottom:14px;font-weight:600">강의·자료·시험이 잠겨 있어요. 결제하면 바로 열립니다.</p>';
    open.forEach(function (b) { h += '<section style="margin:0 22px 28px;border:1px solid var(--ink);border-radius:4px;padding:22px"><p style="font-size:15px;font-weight:600;color:var(--sub)">납부할 청구서</p><p style="font-size:18px;line-height:28px;font-weight:700;color:var(--ink)">' + b.t + '</p><p style="font-size:38px;line-height:52px;font-weight:700;color:var(--ink)">' + F.won(b.amt) + '</p><p style="margin-bottom:14px">기한 ' + F.md(b.due) + ' · 결제선생 청구서</p><button type="button" class="btn" style="width:100%;min-height:58px;font-size:17px" data-act="pay" data-id="' + b.k + '">결제하기</button></section>'; });
    if (paid.length) h += '<h2 class="sec" style="padding-top:0">납부 내역</h2><ul class="rows">' + paid.map(function (b) { return '<li><button type="button" class="row" data-act="receipt" data-id="' + b.k + '"><span class="m"><span class="t">' + b.t + '</span><span class="s">' + F.dt(b.v.paidAt) + ' 납부 완료</span></span><span class="e"><b>' + F.won(b.amt) + '</b></span>' + A.chev + '</button></li>'; }).join('') + '</ul>';
    else if (!open.length) h += A.empty('아직 받은 청구서가 없어요. 청구서가 오면 알림으로 알려 드려요.');
    return { title: '결제', lined: true, html: h + '<div class="gap"></div>' };
  };
  var find = function (k) { return bills(M.acct().id).find(function (b) { return b.k === k; }); };
  R.acts.pay = function (d) {
    var b = find(d.id);
    S.sheet({ title: b.t + ' 결제', body: '<div class="softbox"><b>' + F.won(b.amt) + '</b></div>' + S.field({ name: 'way', label: '결제 방법', type: 'select', opts: [['card', '신용·체크카드'], ['bank', '계좌 이체'], ['kakao', '카카오페이']], value: 'card' }) + '<ul class="dots"><li>결제가 끝나면 영수증이 납부 내역에 남습니다.</li><li>결과는 운영팀에도 바로 전해집니다.</li></ul>', foot: '<button type="button" class="btn line" data-act="close">취소</button><button type="button" class="btn" data-act="pay-ok" data-id="' + d.id + '">' + F.won(b.amt) + ' 결제</button>' });
  };
  R.acts['pay-ok'] = function (d) { var id = M.acct().id, was = M.locked(id); S.close(); if (d.id.indexOf('fee:') === 0) { M.setFee(d.id.slice(4), 'paid'); S.toast('결제했어요 · 면접을 예약할 수 있어요', { act: 'go', id: 'interview/book', label: '예약' }); } else { M.payInvoice(id, d.id); S.toast(was ? '결제했어요 · 강의가 다시 열렸어요' : '결제했어요'); } };
  R.acts.receipt = function (d) { var b = find(d.id), me = M.student(M.acct().id); S.sheet({ title: '영수증', body: '<dl style="margin:0 -22px">' + [['내용', b.t], ['금액', F.won(b.amt)], ['낸 날', F.dt(b.v.paidAt)], ['낸 사람', me.name + ' · ' + me.no], ['받는 곳', DATA.BRAND]].map(function (x) { return '<div class="kv"><dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' }); };

  A.screens.my = function () {
    var a = M.acct(), x = M.student(a.id);
    return { title: '내 정보', lined: true, html: A.head('내 정보') + '<div class="pad" style="padding-bottom:22px"><p style="font-size:20px;line-height:30px;font-weight:700;color:var(--ink)">' + esc(x.name) + '</p><p>학번 ' + x.no + '</p></div><dl style="border-top:1px solid var(--line)">' + [['학년', x.grade], ['반', x.cls], ['연락처', x.phone], ['로그인', x.login + ' 계정'], ['등록일', F.md(x.joined)]].map(function (r) { return '<div class="kv"><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl><div class="pad" style="padding-top:8px"><button type="button" class="txtbtn" data-act="my-edit">연락처 바꾸기</button></div>' + '<div style="height:14px"></div>' + A.rows([A.row({ to: 'setup', t: '학습 설정 다시 하기' }), A.row({ to: 'alerts', t: '받을 알림' }), A.row({ to: 'pay', t: '결제' })]) + '<div class="cta"><button type="button" class="btn line" data-act="logout">로그아웃</button></div>' };
  };
  R.acts['my-edit'] = function () { S.sheet({ title: '연락처 바꾸기', body: S.field({ name: 'phone', label: '휴대전화 번호', type: 'tel', value: M.student(M.acct().id).phone, hint: '예: 010-0000-0418' }), foot: '<button type="button" class="btn" data-submit data-act="my-save">저장</button>' }); };
  R.acts['my-save'] = function (d, el) { var f = S.formOf(el), v = S.values(f), x = M.student(M.acct().id); if (S.errors(f, /^010-\d{4}-\d{4}$/.test(v.phone) ? {} : { phone: '010-0000-0000 모양으로 적어 주세요.' })) return; S.close(); M.updateStudent(x.id, { phone: v.phone }, x.name + '(본인)'); S.toast('연락처를 저장했어요'); };
  R.acts.logout = function () { S.confirm({ title: '로그아웃할까요?', lines: ['학습 기록은 그대로 남아 있어요.'], ok: '로그아웃', onOk: function () { S.store.update(function (s) { s.session.app = null; }, true); R.go('login'); } }); };

  A.screens.login = function () {
    return { title: '로그인', top: 'none', html: '<div class="login"><p class="brand">공기업 준비,<br>이번 주에 할 만큼만<b>솔채 공채학습</b></p><h1 class="vh" data-testid="screen-title" tabindex="-1">로그인</h1><div class="grow" style="min-height:88px"></div><button type="button" class="btn kakao" data-act="login" data-id="han">' + icon('chat') + '카카오로 시작</button><button type="button" class="btn apple" data-act="login" data-id="se">Apple로 시작</button><p style="padding:14px 0 0;font-size:15px;line-height:22px;color:var(--sub)">처음이면 학습 설정부터 시작합니다.</p></div><footer class="foot"><p>시연용 프로토타입 · 샘플 데이터</p><a href="admin.html#/login">관리자·코치 로그인</a></footer>' };
  };
  R.acts.login = function (d) { S.store.update(function (s) { s.session.app = d.id; }, true); R.go(M.acct().plan ? 'home' : 'setup'); S.toast(M.student(d.id).name + '님으로 로그인했어요'); };
})();
