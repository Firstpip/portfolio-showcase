/* 구매자 결제(알림톡 링크) — 회원가입 없이 카드 결제, 결제 후 판매자에게 송금 */
(function (W) {
  'use strict';
  var C = W.CD, icon = C.icon, esc = C.esc, won = C.won, num = C.num, fd = C.fd, fdt = C.fdt;
  var ISS = ['BC카드', '신한카드', 'KB국민카드', '삼성카드', '현대카드', '롯데카드', '하나카드', '우리카드', 'NH농협카드', '씨티카드'];
  function rid() { return decodeURIComponent((location.hash || '').replace(/^#\/?/, '').split('?')[0]); }
  function shell(inner) {
    return '<div class="buyer"><header class="buyer-top"><span class="brand-mark" aria-hidden="true"><i></i></span><span class="brand-name" style="flex:none">카드다리</span><span class="sub" style="margin-left:auto;display:flex;align-items:center;gap:4px">' + icon('lock', 's14') + '안전 결제</span></header>' +
      '<main class="buyer-col" data-reset-zone>' + inner + '</main>' +
      '<footer class="foot"><a href="index.html#/terms">이용약관</a><a href="index.html#/privacy">개인정보처리방침</a><span class="sep"></span><span>시연용 프로토타입 · 샘플 데이터</span><span>© 카드다리</span></footer></div>';
  }
  function notice(title, body) { return shell('<section class="card" style="padding:32px 24px;text-align:center"><div style="color:var(--text-4)">' + icon('info') + '</div><h1 style="font-size:22px;line-height:30px;margin-top:8px">' + esc(title) + '</h1><p class="sub mt8">' + esc(body) + '</p></section>'); }
  function summary(r) {
    var F = C.fee(r.amount), T = r.amount + F, seller = C.memberName(r);
    return '<section class="card"><div class="card-b" style="padding-top:20px"><div class="row" style="align-items:center;gap:10px"><span class="av ' + C.tint(seller) + '" aria-hidden="true">' + esc(C.initials(seller)) + '</span><div><div style="font-weight:600">' + esc(seller) + '</div><div class="meta">요청 번호 ' + r.id + ' · ' + fd(r.sentAt || r.createdAt) + '</div></div></div>' +
      '<p class="sub mt16">결제 금액</p><div class="bigamt" data-testid="pay-total">' + num(T) + '<span class="u">원</span></div>' +
      '<table class="money mt8"><tr><td class="k">요청 금액</td><td class="r">' + won(r.amount) + '</td></tr><tr><td class="k">서비스 이용료 3.0%</td><td class="r">+' + won(F) + '</td></tr><tr class="tot"><td>결제 금액</td><td class="r">' + won(T) + '</td></tr></table>' +
      '<dl class="dl mt12"><dt>받는 분</dt><dd>' + esc(r.buyer) + '</dd><dt>내용</dt><dd>' + esc(r.desc) + '</dd><dt>증빙</dt><dd>' + r.evidence.map(function (e) { return esc(e.name); }).join('<br>') + '<br><span class="badge b-done" style="margin-top:4px">' + icon('shield', 's14') + '카드다리 심사 완료</span></dd></dl></div></section>';
  }
  var paidNow = false;
  function render() {
    var r = C.req(rid());
    var app = document.getElementById('app');
    if (!r) { app.innerHTML = notice('결제 요청 정보를 확인할 수 없어요', '알림톡의 링크를 다시 눌러 주세요. 계속 열리지 않으면 판매자에게 문의해 주세요.'); return done(); }
    if (r.status === '취소됨') { app.innerHTML = notice('판매자가 취소한 결제 요청이에요', '결제할 필요가 없어요. 궁금한 점은 판매자에게 문의해 주세요.'); return done(); }
    if (r.paid) {
      app.innerHTML = shell('<section class="card" data-testid="buyer-done"><div class="card-b" style="padding-top:24px;text-align:center"><div style="width:48px;height:48px;border-radius:50%;background:rgba(3,110,67,.10);color:var(--positive);display:grid;place-items:center;margin:0 auto">' + icon('check') + '</div>' +
        '<h1 style="font-size:22px;line-height:30px;margin-top:12px">' + (paidNow ? '결제를 마쳤어요' : '이미 결제한 요청이에요') + '</h1><p class="sub mt4">' + esc(C.memberName(r)) + '에 ' + won(r.amount) + '을 보냈어요.</p></div>' +
        '<div class="card-b"><dl class="dl"><dt>결제 금액</dt><dd class="tnum" style="font-weight:600" data-testid="pay-total">' + won(r.paid.total) + '</dd><dt>결제 카드</dt><dd>' + esc(r.paid.card) + ' · ' + (r.paid.inst ? r.paid.inst + '개월 할부' : '일시불') + '</dd><dt>승인 번호</dt><dd class="tnum">' + r.paid.approval + '</dd><dt>결제 일시</dt><dd class="tnum">' + fdt(r.paid.at) + '</dd><dt>판매자 송금</dt><dd><span class="badge b-done">송금 완료</span> <span class="tnum">' + fdt(r.paid.transferAt) + '</span></dd></dl>' +
        '<p class="meta mt12">카드 매출전표는 카드사 앱에서도 확인할 수 있어요. 이 화면은 닫아도 돼요.</p></div></section>');
      return done();
    }
    if (r.status !== '승인됨' || !r.sentAt) { app.innerHTML = notice('아직 결제할 수 없는 요청이에요', '판매자의 결제 요청이 심사 중이에요. 심사가 끝나면 알림톡을 다시 보내 드려요.'); return done(); }
    var T = r.amount + C.fee(r.amount);
    app.innerHTML = shell('<h1>카드 결제</h1><p class="sub mt4">' + esc(C.memberName(r)) + '에서 결제를 요청했어요. 회원가입 없이 카드로 결제할 수 있어요.</p><div class="mt16">' + summary(r) + '</div>' +
      '<section class="card mt16"><div class="card-h"><h2 style="font-weight:600">카드 정보</h2><span class="meta">개인·법인 카드</span></div><form class="card-b" id="bf" novalidate>' +
      '<label class="field"><span class="lbl">카드 번호</span><input class="inp tnum" name="no" inputmode="numeric" autocomplete="cc-number" placeholder="0000 0000 0000 0000" data-testid="buyer-card-no"><div class="errmsg" data-err="no"></div></label>' +
      '<div class="cols2 mt16"><label class="field"><span class="lbl">유효기간</span><input class="inp tnum" name="exp" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY" data-testid="buyer-card-exp"><div class="errmsg" data-err="exp"></div></label><label class="field" style="margin-top:0"><span class="lbl">비밀번호 앞 2자리</span><input class="inp tnum" name="pw" type="password" inputmode="numeric" maxlength="2" placeholder="••" data-testid="buyer-card-pw"><div class="errmsg" data-err="pw"></div></label></div>' +
      '<label class="field mt16"><span class="lbl">생년월일 6자리 (법인카드는 사업자번호 10자리)</span><input class="inp tnum" name="birth" inputmode="numeric" maxlength="12" placeholder="예: 880412" data-testid="buyer-card-birth"><div class="errmsg" data-err="birth"></div></label>' +
      '<label class="field"><span class="lbl">할부</span><select class="inp" name="inst" data-testid="buyer-inst">' + [0, 2, 3, 6, 10, 12].map(function (m) { return '<option value="' + m + '">' + (m ? m + '개월' : '일시불') + '</option>'; }).join('') + '</select></label>' +
      '<label class="row mt16" style="align-items:center;gap:4px"><span class="cb"><input type="checkbox" name="agree" aria-label="결제 대행 약관 동의" data-testid="buyer-agree"><i></i></span><span class="sub" style="color:var(--text-2)">결제 대행 서비스 약관과 개인정보 제3자 제공(결제대행사)에 동의해요</span></label><div class="errmsg" data-err="agree"></div>' +
      '<button type="submit" class="btn np primary block lg mt16" data-testid="buyer-pay"><span>' + won(T) + ' 결제하기</span></button><p class="meta mt8" style="text-align:center">결제가 끝나면 카드다리가 ' + esc(C.memberName(r)) + '에 ' + won(r.amount) + '을 바로 송금해요.</p></form></section>');
    bind(r);
    done();
  }
  function done() { C.resetGuard(); }
  function bind(r) {
    var f = document.getElementById('bf');
    var se = function (k, m) { var e = f.querySelector('[data-err=' + k + ']'); e.innerHTML = m ? icon('alert', 's14') + m : ''; if (f[k] && f[k].classList) f[k].classList.toggle('err', !!m); };
    f.addEventListener('input', function (e) {
      var t = e.target;
      if (t.name === 'no') { var d = t.value.replace(/\D/g, '').slice(0, 16); t.value = d.replace(/(\d{4})(?=\d)/g, '$1 '); }
      if (t.name === 'exp') { var x = t.value.replace(/\D/g, '').slice(0, 4); t.value = x.length > 2 ? x.slice(0, 2) + '/' + x.slice(2) : x; }
      if (t.name) se(t.name, '');
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var ok = true;
      var no = f.no.value.replace(/\D/g, ''), exp = f.exp.value.replace(/\D/g, ''), birth = f.birth.value.replace(/\D/g, '');
      if (no.length < 15) { se('no', '카드 번호 15~16자리를 입력해 주세요'); ok = false; }
      if (!/^(0[1-9]|1[0-2])\d{2}$/.test(exp)) { se('exp', 'MM/YY 형식으로 입력해 주세요'); ok = false; }
      if (!/^\d{2}$/.test(f.pw.value)) { se('pw', '비밀번호 앞 2자리를 입력해 주세요'); ok = false; }
      if (birth.length !== 6 && birth.length !== 10) { se('birth', '생년월일 6자리나 사업자번호 10자리를 입력해 주세요'); ok = false; }
      if (!f.agree.checked) { se('agree', '약관에 동의해야 결제할 수 있어요'); ok = false; }
      if (!ok) { var fe = f.querySelector('.err, .errmsg:not(:empty)'); if (fe) fe.scrollIntoView({ block: 'center' }); return; }
      var b = f.querySelector('[data-testid=buyer-pay]'); if (b.getAttribute('aria-busy') === 'true') return;
      C.busy(b, true, '결제창 여는 중…');
      C.later(600).then(function () {
        C.busy(b, false);
        var iss = ISS[+no[1] % ISS.length], T = r.amount + C.fee(r.amount), inst = +f.inst.value;
        C.openModal('<p class="sub">카드다리 안전결제 · 테스트 결제</p><dl class="dl mt12"><dt>가맹점</dt><dd>카드다리</dd><dt>카드</dt><dd>' + iss + ' ••' + no.slice(-4) + '</dd><dt>할부</dt><dd>' + (inst ? inst + '개월' : '일시불') + '</dd><dt>결제 금액</dt><dd class="tnum" style="font-weight:600;font-size:19px">' + won(T) + '</dd></dl><p class="meta mt12">카드 정보는 결제대행사가 암호화해 처리해요.</p>',
          { title: '카드 결제', tid: 'pg-modal', foot: '<button class="btn np" data-act="close-modal"><span>취소</span></button><button class="btn np primary" id="pg-ok" data-testid="pg-confirm"><span>결제 승인</span></button>' });
        document.getElementById('pg-ok').addEventListener('click', function () {
          var ok2 = this; if (ok2.getAttribute('aria-busy') === 'true') return; C.busy(ok2, true, '승인 중…');
          C.later(600).then(function () {
            var now = C.iso(), d = C.db(), rr = C.req(r.id);
            if (rr.paid) { C.closeModal(true); render(); return; }
            rr.paid = { at: now, inst: inst, approval: String(31000000 + Math.floor(Math.random() * 8e6)), fee: C.fee(rr.amount), total: T, card: iss + ' ••' + no.slice(-4), transferAt: now };
            d.notices.push({ uid: rr.uid, at: now, title: '결제 요청 결제됨', body: '[카드다리] ' + rr.buyer + '님이 ' + won(rr.amount) + ' 결제 요청을 결제했어요. 등록 계좌로 송금을 마쳤어요.', read: false });
            C.save(); paidNow = true; C.closeModal(true); render(); scrollTo(0, 0);
          });
        });
      });
    });
  }
  W.addEventListener('hashchange', render);
  W.addEventListener('storage', function (e) { if (e.key === C.KEY) { C.reload(); render(); } });
  document.addEventListener('DOMContentLoaded', function () {
    C.db(); render();
    C.mountReset(function () { localStorage.removeItem(C.KEY); location.reload(); });
  });
})(window);
