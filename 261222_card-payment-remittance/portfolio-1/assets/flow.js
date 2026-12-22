/* 사용자 핵심 흐름: 거래 등록 → 상세 → 결제 → PG → 결제 완료·송금 → 이체증 / 결제 요청 */
(function (W) {
  'use strict';
  var C = W.CD, S = W.Shell, U = W.UV, icon = C.icon, esc = C.esc, won = C.won, num = C.num, fd = C.fd, fdt = C.fdt, badge = C.badge;
  var head = U.head, btn = U.btn, av = U.av, empty = U.empty, route = U.route;

  /* ═════════ 거래 등록 ═════════ */
  var RF = null;
  var SAMPLE_EV = {
    rent: [{ name: '임대차계약서_2026.pdf', size: '1.2MB', kind: 'lease' }],
    payroll: [{ name: '근로계약서.pdf', size: '402KB', kind: 'contract' }, { name: '급여명세서_2026-12.pdf', size: '184KB', kind: 'payslip' }],
    goods: [{ name: '세금계산서_2412.pdf', size: '226KB', kind: 'invoice' }],
    etc: [{ name: '거래 증빙.pdf', size: '310KB', kind: 'statement' }]
  };
  function newForm(q) {
    var f = { type: '', counterparty: '', bank: '', account: '', holder: '', verified: false, self: false, amount: 0, evidence: [], sender: '', recurring: !!q.recurring, day: 5, err: {} };
    var src = q.from && C.deal(q.from);
    if (src) { f.type = src.type; f.counterparty = src.counterparty; f.bank = src.bank; f.account = src.account; f.sender = src.sender; f.from = src.id; }
    var r = q.r && C.db().recipients.find(function (x) { return x.id === q.r; });
    if (r) { f.counterparty = r.name; f.bank = r.bank; f.account = r.account; f.type = { '임대인': 'rent', '직원': 'payroll', '거래처': 'goods' }[r.cat]; }
    return f;
  }
  function errEl(k) { return '<div class="errmsg" id="err-' + k + '" role="alert">' + (RF.err[k] ? icon('alert', 's14') + esc(RF.err[k]) : '') + '</div>'; }
  function fType() {
    return '<div class="typeseg" role="radiogroup" aria-label="거래 유형">' + [['rent', '임대료', 'building'], ['payroll', '인건비', 'person'], ['goods', '물품대금', 'box'], ['etc', '기타', 'file']].map(function (t) {
      return '<button type="button" role="radio" data-act="rf-type" data-type="' + t[0] + '" data-testid="deal-type-' + t[0] + '" aria-pressed="' + (RF.type === t[0]) + '" aria-checked="' + (RF.type === t[0]) + '">' + icon(t[2]) + t[1] + '</button>';
    }).join('') + '</div>' + errEl('type');
  }
  function fCounterparty() { return '<input class="inp' + (RF.err.counterparty ? ' err' : '') + '" id="rf-counterparty" data-f="counterparty" data-testid="deal-counterparty" value="' + esc(RF.counterparty) + '" placeholder="예: 한빛상가 관리사무소" aria-describedby="err-counterparty">' + errEl('counterparty'); }
  function recipientPick() {
    var list = C.mine(C.db().recipients);
    return '<select class="inp" id="rf-pick" aria-label="받는 사람 불러오기"><option value="">저장한 받는 사람 불러오기</option>' + list.map(function (r) { return '<option value="' + r.id + '">' + esc(r.name) + ' · ' + esc(r.bank) + (r.self ? ' (내 계좌)' : '') + '</option>'; }).join('') + '</select>';
  }
  function fBank() { return '<select class="inp' + (RF.err.bank ? ' err' : '') + '" id="rf-bank" data-f="bank" data-testid="deal-bank" aria-label="은행"><option value="">은행 선택</option>' + C.BANKS.map(function (b) { return '<option' + (RF.bank === b ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select>' + errEl('bank'); }
  function fAccount() {
    return '<div class="row"><input class="inp grow' + (RF.err.account ? ' err' : '') + '" id="rf-account" data-f="account" data-testid="deal-account" inputmode="numeric" value="' + esc(RF.account) + '" placeholder="계좌번호 (- 없이 입력해도 돼요)" aria-label="계좌번호" aria-describedby="err-account">' +
      '<button type="button" class="btn np" data-act="rf-verify" data-testid="deal-account-verify"><span>실명 확인</span></button></div>' + errEl('account') + '<div id="rf-holder">' + holderHtml() + '</div>';
  }
  function holderHtml() {
    if (RF.vfail) return '<div class="verified" data-testid="deal-holder-failed"><span class="badge b-fix">' + icon('alert', 's14') + '확인 실패</span></div>';
    if (!RF.verified) return '<div class="verified"><span class="badge b-info">확인 전</span><span class="meta">실명 확인을 누르면 예금주가 나와요</span></div>';
    return '<div class="verified" data-testid="deal-holder-verified">' + (RF.self ? '<span class="badge b-fix">본인 계좌</span>' : '<span class="badge b-done">' + icon('check', 's14') + '실명 확인 완료</span>') + '<span>예금주 <strong style="font-weight:600">' + esc(RF.holder) + '</strong></span></div>';
  }
  function fAmount() {
    return '<div class="inp-wrap"><input class="inp amt' + (RF.err.amount ? ' err' : '') + '" id="rf-amount" data-f="amount" data-testid="deal-amount" inputmode="numeric" value="' + (RF.amount ? num(RF.amount) : '') + '" placeholder="0" aria-label="거래 금액" aria-describedby="err-amount rf-amt-hint"><span class="suffix">원</span></div>' + errEl('amount') +
      '<p class="hint" id="rf-amt-hint">' + amtHint() + '</p>';
  }
  function amtHint() {
    var used = C.monthUsed(C.me().id), left = C.MONTH_LIMIT - used;
    return RF.amount ? '이용료 3.0% ' + won(C.fee(RF.amount)) + ' · 예상 결제 금액 ' + won(RF.amount + C.fee(RF.amount)) + ' · 이번 달 남은 한도 ' + won(left) : '이번 달 남은 송금 한도 ' + won(left) + ' (월 ' + won(C.MONTH_LIMIT) + ')';
  }
  function fEvidence() {
    return '<div class="drop"><span class="grow">' + icon('upload', 's14') + ' PDF·JPG·PNG, 10MB까지</span><button type="button" class="btn np" data-act="file-pick" data-for="rf-file"><span>파일 선택</span></button><input type="file" id="rf-file" accept=".pdf,.jpg,.jpeg,.png" multiple hidden>' +
      '<button type="button" class="btn np" data-act="rf-sample" data-testid="deal-evidence-sample"><span>샘플 증빙 넣기</span></button></div>' +
      '<ul class="files" id="rf-files">' + filesHtml() + '</ul>' + errEl('evidence');
  }
  function filesHtml() {
    return RF.evidence.map(function (f, i) { return '<li>' + icon('file') + '<span class="nm">' + esc(f.name) + '</span><span class="sz">' + esc(f.size) + '</span><button type="button" class="row-ic" data-act="rf-del" data-i="' + i + '" aria-label="' + esc(f.name) + ' 삭제">' + icon('trash') + '</button></li>'; }).join('');
  }
  function fSender() { return '<input class="inp' + (RF.err.sender ? ' err' : '') + '" id="rf-sender" data-f="sender" data-testid="deal-sender-name" maxlength="20" value="' + esc(RF.sender) + '" placeholder="예: 온결상사 12월 임대료" aria-describedby="err-sender rf-cnt">' + '<div class="row" style="justify-content:space-between">' + errEl('sender') + '<span class="count" id="rf-cnt">' + RF.sender.length + '/20</span></div>'; }
  function recMonths() { var n = new Date(), out = []; for (var i = 1; i <= 3; i++) { var d = new Date(n.getFullYear(), n.getMonth() + i, 1); out.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')); } return out; }
  function recNext() {
    var p = RF.start.split('-'), y = +p[0], m = +p[1], out = [];
    for (var i = 0; i < 3; i++) { var d = new Date(y, m - 1 + i, RF.day); out.push(d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0')); }
    return '다음 결제 예정 ' + out.join(' · ');
  }
  function fRecurring() {
    var used = C.monthUsed(C.me().id), ms = recMonths();
    if (!RF.start) RF.start = ms[0];
    return '<button type="button" class="toggle" role="switch" data-act="rf-rec" aria-checked="' + RF.recurring + '" data-testid="deal-recurring"><span class="sw"></span>매달 같은 날 반복 결제</button>' +
      '<div id="rf-rec-box"' + (RF.recurring ? '' : ' hidden') + ' class="recbox"><div class="recgrid">' +
      '<label class="field" style="margin:0"><span class="lbl">주기</span><select class="inp" id="rf-cycle" aria-label="반복 주기"><option>매월</option></select></label>' +
      '<label class="field" style="margin:0"><span class="lbl">결제일</span><select class="inp" id="rf-day" aria-label="매월 결제일">' + Array.from({ length: 28 }, function (_, i) { return '<option value="' + (i + 1) + '"' + (RF.day === i + 1 ? ' selected' : '') + '>' + (i + 1) + '일</option>'; }).join('') + '</select></label>' +
      '<label class="field" style="margin:0"><span class="lbl">시작</span><select class="inp" id="rf-start" aria-label="반복 시작 월">' + ms.map(function (m) { return '<option value="' + m + '"' + (RF.start === m ? ' selected' : '') + '>' + m.replace('-', '년 ').replace(/ 0?/, ' ') + '월부터</option>'; }).join('') + '</select></label></div>' +
      '<p class="sub mt8 tnum" id="rf-rec-next">' + recNext() + '</p><p class="hint">처음 한 번 승인되면 같은 증빙으로 결제일에 진행돼요. 월 한도(' + won(C.MONTH_LIMIT) + ', 이번 달 ' + won(used) + ' 사용)를 넘는 달은 결제하지 않고 알려 드려요.</p></div>';
  }
  function selfAlert() { return '<div id="rf-self">' + (RF.err.self ? '<div class="alert neg" role="alert" data-testid="deal-self-block">' + icon('lock') + '<div><strong style="font-weight:600">본인 계좌로는 송금할 수 없어요.</strong><br>받는 계좌 예금주(' + esc(RF.holder) + ')가 결제하는 회원과 같아요. 동일인 거래는 등록할 수 없어요 — 다른 받는 계좌를 넣어 주세요.</div></div>' : '') + '</div>'; }
  function submitBtn() { return '<button type="button" class="btn np primary" data-act="rf-submit" data-testid="deal-submit"><span>등록</span></button>'; }

  function registerForm() { // 표 행형: 원본 표의 행 문법(왼쪽 라벨·오른쪽 입력, 1px 구분선), 등록 단추는 카드 아래 고정 바
    var row = function (lbl, help, ctl, cls) { return '<div class="frow' + (cls ? ' ' + cls : '') + '"><div><div class="flbl">' + lbl + '</div>' + (help ? '<p class="meta mt4">' + help + '</p>' : '') + '</div><div>' + ctl + '</div></div>'; };
    return '<section class="card mt24 fcard">' +
      row('거래 유형', '', fType()) +
      row('거래처', '', '<div class="fw-m">' + fCounterparty() + '</div>') +
      row('받는 계좌', '예금주를 실명 확인해야 등록돼요', recipientPick() + '<div class="cols3 bankrow mt8">' + '<div>' + fBank() + '</div><div>' + fAccount() + '</div></div>') +
      row('거래 금액', '', '<div class="fw-s">' + fAmount() + '</div>') +
      row('증빙', '계약서·세금계산서·급여명세서', fEvidence()) +
      row('송금자명', '', '<div class="fw-m">' + fSender() + '</div>') +
      row('반복 결제', '', fRecurring()) +
      '<div class="fbar">' + selfAlert() + '<div class="fbar-in"><p class="meta hide-m" id="rf-bar-sum">' + barSum() + '</p>' + btn('취소', { href: '#/deals' }) + submitBtn() + '</div></div></section>';
  }
  function barSum() { var a = RF.amount || 0; return a ? '예상 결제 금액 <strong class="tnum" style="color:var(--text-1);font-weight:600">' + won(a + C.fee(a)) + '</strong> · 등록하면 심사팀이 확인하고 문자로 알려 드려요' : '등록하면 심사팀이 증빙을 확인하고 문자로 알려 드려요'; }

  route(/^\/deals\/new$/, function (r) {
    if (!RF || r.q.from || r.q.r || r.q.recurring || !RF.keep) RF = newForm(r.q);
    RF.keep = false;
    var body = registerForm();
    var html = '<div class="page" data-reset-zone>' + head(RF.from ? '다시 거래 등록' : '거래 등록', { crumb: [['거래', '#/deals'], [RF.from ? '다시 거래' : '새 거래']] }) +
      (RF.from ? '<div class="alert info mt16">' + icon('repeat') + '<span>' + esc(C.deal(RF.from).counterparty) + ' 거래의 거래처·계좌·송금자명을 채워 뒀어요. 금액과 증빙만 확인해 주세요.</span></div>' : '') +
      '<p class="sub mt8">증빙과 함께 등록하면 심사팀이 확인한 뒤 결제할 수 있어요.</p>' + body + '</div>';
    return { title: '거래 등록', nav: 'deals', html: html, after: bindRegister };
  }, { auth: true });

  function refreshParts() {
    var s = document.getElementById('rf-bar-sum'); if (s) s.innerHTML = barSum();
    var h = document.getElementById('rf-amt-hint'); if (h) h.textContent = amtHint();
  }
  function setErr(k, m) {
    if (m) RF.err[k] = m; else delete RF.err[k];
    var e = document.getElementById('err-' + k); if (e) e.innerHTML = m ? icon('alert', 's14') + esc(m) : '';
    var map = { counterparty: 'rf-counterparty', bank: 'rf-bank', account: 'rf-account', amount: 'rf-amount', sender: 'rf-sender' };
    var i = map[k] && document.getElementById(map[k]); if (i) i.classList.toggle('err', !!m);
  }
  function clearSelf() { if (RF.err.self) { delete RF.err.self; document.getElementById('rf-self').innerHTML = ''; } }
  function bindRegister(v) {
    v.addEventListener('input', function (e) {
      var t = e.target, f = t.dataset.f; if (!f) return;
      if (f === 'amount') { var n = +t.value.replace(/\D/g, '') || 0; RF.amount = n; t.value = n ? num(n) : ''; setErr('amount'); }
      else RF[f] = t.value;
      if (f === 'sender') document.getElementById('rf-cnt').textContent = t.value.length + '/20';
      if (f === 'account' || f === 'bank') { if (RF.vfail) { RF.vfail = false; document.getElementById('rf-holder').innerHTML = holderHtml(); } if (RF.verified) { RF.verified = false; RF.self = false; document.getElementById('rf-holder').innerHTML = holderHtml(); } clearSelf(); }
      if (f !== 'amount') setErr(f);
      refreshParts();
    });
    v.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.f === 'bank') { RF.bank = t.value; setErr('bank'); }
      if (t.id === 'rf-day' || t.id === 'rf-start') { if (t.id === 'rf-day') RF.day = +t.value; else RF.start = t.value; document.getElementById('rf-rec-next').textContent = recNext(); }
      if (t.id === 'rf-pick' && t.value) {
        var r = C.db().recipients.find(function (x) { return x.id === t.value; });
        RF.counterparty = r.name; RF.bank = r.bank; RF.account = r.account; RF.verified = false; RF.self = false;
        if (!RF.type) RF.type = { '임대인': 'rent', '직원': 'payroll', '거래처': 'goods' }[r.cat];
        RF.keep = true; RF.err = {}; U.render();
      }
      if (t.id === 'rf-file' && t.files.length) {
        Array.prototype.forEach.call(t.files, function (f) { RF.evidence.push({ name: f.name, size: f.size > 1048576 ? (f.size / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(f.size / 1024)) + 'KB', kind: 'file' }); });
        t.value = ''; document.getElementById('rf-files').innerHTML = filesHtml(); setErr('evidence'); refreshParts();
      }
    });
  }
  var RA = {
    'rf-type': function (t) { RF.type = t.dataset.type; C.$$('[data-act=rf-type]').forEach(function (b) { var on = b === t; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-checked', String(on)); }); setErr('type'); refreshParts(); },
    'rf-verify': function (t) {
      if (!RF.bank) { setErr('bank', '은행을 골라 주세요'); return; }
      if (RF.account.replace(/\D/g, '').length < 8) { setErr('account', '계좌번호를 8자리 이상 입력해 주세요'); return; }
      C.busy(t, true, '확인 중…');
      C.later(600).then(function () {
        C.busy(t, false);
        var digits = RF.account.replace(/\D/g, ''), u = C.me();
        if (/0000$/.test(digits)) { RF.verified = false; RF.vfail = true; setErr('account', '예금주를 확인할 수 없어요. 은행과 계좌번호를 다시 확인해 주세요'); document.getElementById('rf-holder').innerHTML = holderHtml(); return; }
        var selfR = C.mine(C.db().recipients).find(function (x) { return x.self && x.account.replace(/\D/g, '') === digits; });
        RF.self = !!selfR || RF.counterparty.indexOf(u.company) >= 0 || RF.counterparty.indexOf(u.name) >= 0;
        RF.holder = RF.self ? u.name + ' (' + u.company + ')' : (RF.counterparty.replace(/\s*\(.*\)\s*/, '') || '예금주 확인됨');
        RF.verified = true; RF.vfail = false; setErr('account'); document.getElementById('rf-holder').innerHTML = holderHtml(); refreshParts();
      });
    },
    'rf-sample': function () { if (!RF.type) { setErr('type', '거래 유형을 먼저 골라 주세요 — 유형에 맞는 샘플 증빙을 넣어 드려요'); return; } SAMPLE_EV[RF.type].forEach(function (e) { if (!RF.evidence.some(function (x) { return x.name === e.name; })) RF.evidence.push(Object.assign({}, e)); }); document.getElementById('rf-files').innerHTML = filesHtml(); setErr('evidence'); refreshParts(); },
    'rf-del': function (t) {
      var i = +t.dataset.i, f = RF.evidence[i];
      C.confirmBox({ title: '증빙 파일을 뺄까요?', body: esc(f.name) + ' 파일을 이 거래에서 빼요.', yes: '빼기', danger: true }).then(function (ok) { if (!ok) return; RF.evidence.splice(i, 1); document.getElementById('rf-files').innerHTML = filesHtml(); refreshParts(); });
    },
    'rf-rec': function (t) { RF.recurring = !RF.recurring; t.setAttribute('aria-checked', String(RF.recurring)); document.getElementById('rf-rec-box').hidden = !RF.recurring; },
    'rf-submit': function (t) {
      var u = C.me(), ok = true;
      ['type', 'counterparty', 'bank', 'account', 'amount', 'evidence', 'sender'].forEach(function (k) { setErr(k); });
      clearSelf();
      if (!RF.type) { setErr('type', '거래 유형을 골라 주세요'); ok = false; }
      if (!RF.counterparty.trim()) { setErr('counterparty', '거래처 이름을 입력해 주세요'); ok = false; }
      if (!RF.bank) { setErr('bank', '은행을 골라 주세요'); ok = false; }
      if (!RF.account.trim()) { setErr('account', '계좌번호를 입력해 주세요'); ok = false; }
      else if (!RF.verified) { setErr('account', '실명 확인을 눌러 예금주를 확인해 주세요'); ok = false; }
      var left = C.MONTH_LIMIT - C.monthUsed(u.id);
      if (!RF.amount) { setErr('amount', '거래 금액을 입력해 주세요'); ok = false; }
      else if (RF.amount > left) { setErr('amount', '이번 달 송금 한도를 넘어요. 남은 한도는 ' + won(left) + '이에요'); ok = false; }
      if (!RF.evidence.length) { setErr('evidence', '증빙 파일을 1개 이상 올려 주세요'); ok = false; }
      if (!RF.sender.trim()) { setErr('sender', '송금자명을 입력해 주세요'); ok = false; }
      if (ok && RF.self) { RF.err.self = true; document.getElementById('rf-self').innerHTML = selfAlert().replace(/^<div id="rf-self">|<\/div>$/g, ''); ok = false; }
      if (!ok) { var first = document.querySelector('.errmsg:not(:empty), [data-testid=deal-self-block]'); if (first) first.scrollIntoView({ block: 'center' }); return; }
      C.busy(t, true, '등록 중…');
      C.later(400).then(function () {
        var d = C.db(), id = C.newId('DL'), seq = C.nextSeq();
        var x = { id: id, seq: seq, uid: u.id, type: RF.type, counterparty: RF.counterparty.trim(), bank: RF.bank, account: RF.account.trim(), holder: RF.holder, amount: RF.amount, sender: RF.sender.trim(), status: '승인 대기', createdAt: C.iso(), evidence: RF.evidence.slice(), reviewLog: [], recurring: RF.recurring ? { day: RF.day, start: RF.start } : null, from: RF.from || null };
        d.deals.push(x);
        if (!d.recipients.some(function (r) { return r.uid === u.id && r.account === x.account; })) d.recipients.unshift({ id: 'r' + seq, uid: u.id, name: x.counterparty, cat: { rent: '임대인', payroll: '직원', goods: '거래처', etc: '거래처' }[x.type], bank: x.bank, account: x.account, check: '확인 완료' });
        C.save(); RF = null;
        S.go('#/deals/' + id);
        setTimeout(function () { C.toast('거래를 등록했어요. 심사 결과는 문자로 알려 드려요'); }, 30);
      });
    }
  };
  Object.assign(U.actions, RA);

  /* ═════════ 거래 상세 ═════════ */
  function stepsHtml(x) {
    var order = ['등록', '승인', '결제', '송금'];
    var at = { '승인 대기': 1, '보완 필요': 1, '결제 가능': 2, '결제 완료': 3, '송금 예약': 3, '송금 실패': 3, '송금 완료': 4 }[x.status];
    return '<ol class="steps" aria-label="진행 단계">' + order.map(function (s, i) {
      var cls = i < at ? 'done' : i === at ? 'cur' : '';
      if (i === 1 && x.status === '보완 필요') cls = 'bad';
      var note = i === 0 ? fd(x.createdAt) : i === 1 ? (x.status === '보완 필요' ? '보완 필요' : at > 1 ? '승인됨' : '심사 중') : i === 2 ? (x.payment ? fd(x.payment.at) : '') : (x.transfer ? (x.transfer.status === '예약' ? fdt(x.transfer.at) + ' 예정' : x.transfer.status === '완료' ? fd(x.transfer.at) : '실패') : '');
      return '<li class="' + cls + '"><i></i><span class="s">' + (i < at ? icon('check', 's14') : '') + s + '</span><span class="meta">' + note + '</span></li>';
    }).join('') + '</ol>';
  }
  var evidenceDoc = C.evidenceDoc; U.evidenceDoc = evidenceDoc;
  U.stepsHtml = stepsHtml;

  route(/^\/deals\/([^/]+)$/, function (r) {
    var x = C.deal(r.parts[1]);
    if (!x || x.uid !== (C.me() || {}).id) return { title: '거래', nav: 'deals', html: '<div class="page">' + head('거래') + empty('삭제됐거나 볼 수 없는 거래예요', btn('거래 목록', { href: '#/deals' })) + '</div>' };
    var last = x.reviewLog[x.reviewLog.length - 1];
    var payReason = { '승인 대기': '심사팀이 증빙을 확인하고 있어요. 승인되면 결제할 수 있어요.', '보완 필요': '보완 요청을 처리해야 결제할 수 있어요.' }[x.status];
    var actions = '';
    if (x.status === '결제 가능') actions = btn('결제하기', { href: '#/deals/' + x.id + '/pay', cls: 'primary', icon: 'card', tid: 'pay-start' });
    else if (x.status === '승인 대기' || x.status === '보완 필요') actions = '<button type="button" class="btn" disabled data-testid="pay-start" aria-describedby="pay-why"><span>' + icon('lock', 's14') + '결제하기</span></button>' + (x.status === '보완 필요' ? btn('보완 제출', { act: 'resubmit', cls: 'primary', icon: 'upload', tid: 'resubmit' }) : '');
    else if (x.status === '결제 완료') actions = btn('송금하기', { href: '#/deals/' + x.id + '/done', cls: 'primary', icon: 'transfers' });
    else if (x.status === '송금 예약') actions = btn('예약 취소', { act: 'sched-cancel', attrs: ' data-id="' + x.id + '"' }) + btn('송금 내역', { href: '#/transfers?tab=' + encodeURIComponent('예약') });
    else if (x.status === '송금 완료') actions = btn('이체증 보기', { href: '#/deals/' + x.id + '/receipt', icon: 'file' }) + btn('다시 거래', { href: '#/deals/new?from=' + x.id, cls: 'primary', icon: 'repeat', tid: 'deal-repeat' });
    var pay = x.payment;
    var html = '<div class="page" data-reset-zone data-testid="deal-detail">' + head(x.counterparty, { crumb: [['거래', '#/deals'], [x.id]], after: badge(x.status, 'deal-detail-status'), right: actions }) +
      (payReason ? '<p class="sub mt8" id="pay-why">' + icon('info', 's14') + ' ' + payReason + '</p>' : '') +
      (x.status === '보완 필요' && last ? '<div class="alert neg mt16" role="alert">' + icon('alert') + '<div><strong style="font-weight:600">보완 요청 사유</strong> · ' + fdt(last.at) + '<br>' + esc(last.reason) + '</div></div>' : '') +
      '<section class="card mt24"><div class="card-b" style="padding-top:20px">' + stepsHtml(x) + '</div></section>' +
      '<div class="grid2 mt24"><section class="card"><div class="card-h"><h2 style="font-weight:600">거래 정보</h2><span class="meta">' + x.id + '</span></div><div class="card-b"><dl class="dl">' +
      '<dt>유형</dt><dd>' + C.TYPES[x.type] + (x.recurring ? ' · 매월 ' + x.recurring.day + '일 반복' + (x.recurring.start ? ' (' + x.recurring.start.replace('-', '.') + '부터)' : '') : '') + '</dd><dt>받는 계좌</dt><dd>' + esc(x.bank) + ' ' + esc(x.account) + '</dd><dt>예금주</dt><dd>' + esc(x.holder) + ' <span class="meta">실명 확인</span></dd>' +
      '<dt>거래 금액</dt><dd class="tnum" style="font-weight:600">' + won(x.amount) + '</dd><dt>송금자명</dt><dd>' + esc(x.sender) + '</dd><dt>등록</dt><dd class="tnum">' + fdt(x.createdAt) + '</dd></dl></div></section>' +
      '<section class="card"><div class="card-h"><h2 style="font-weight:600">증빙 ' + x.evidence.length + '건</h2></div><div class="card-b"><ul class="files" style="margin-top:0">' + x.evidence.map(function (f, i) { return '<li>' + icon('file') + '<span class="nm">' + esc(f.name) + '</span><span class="sz">' + esc(f.size) + '</span><button class="row-ic" data-act="ev-view" data-i="' + i + '" aria-label="' + esc(f.name) + ' 보기">' + icon('eye') + '</button></li>'; }).join('') + '</ul>' +
      '<h3 class="sub mt16" style="color:var(--text-2)">심사 기록</h3>' + (x.reviewLog.length ? '<ul class="list" style="margin-top:4px">' + x.reviewLog.map(function (l) { return '<li style="padding:8px 0"><span class="badge ' + (l.action === '승인' ? 'b-done' : l.action === '보완 제출' ? 'b-info' : 'b-fix') + '">' + esc(l.action) + '</span> <span class="meta tnum">' + fdt(l.at) + ' · ' + esc(l.by) + '</span>' + (l.reason ? '<p class="sub mt4">' + esc(l.reason) + '</p>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="meta mt4">아직 심사 기록이 없어요</p>') + '</div></section></div>' +
      (pay ? '<section class="card row-gap"><div class="card-h"><h2 style="font-weight:600">결제·송금 내역</h2></div><div class="card-b"><table class="money">' +
        '<tr><td class="k">거래 금액</td><td class="r">' + won(x.amount) + '</td></tr><tr><td class="k">이용료 3.0%</td><td class="r">' + won(pay.fee) + '</td></tr>' + (pay.points ? '<tr><td class="k">포인트 사용</td><td class="r">−' + won(pay.points) + '</td></tr>' : '') +
        '<tr class="tot"><td>결제 금액</td><td class="r">' + won(pay.total) + '</td></tr></table>' +
        '<ul class="list mt8">' + pay.parts.map(function (p) { var c = C.card(p.cardId); return '<li style="padding:8px 0" class="row"><span style="flex:1">' + (p.issuer ? esc(p.issuer) + ' 앱카드' : c ? esc(c.alias) + ' ••' + c.last4 : '카드') + ' · ' + (p.inst ? p.inst + '개월 할부' : '일시불') + ' <span class="meta">승인 ' + p.approval + '</span></span><span class="tnum">' + won(p.amount) + '</span></li>'; }).join('') + '</ul>' +
        (x.transfer ? '<p class="sub mt8">' + (x.transfer.status === '완료' ? '송금 완료 ' + fdt(x.transfer.at) + ' · 이체 번호 ' + x.transfer.receipt : x.transfer.status === '예약' ? '송금 예약 ' + fdt(x.transfer.at) : '송금 실패 — 카드다리가 다시 보내고 있어요') + '</p>' : '') + '</div></section>' : '') +
      '<div class="mt24">' + btn('거래 목록', { href: '#/deals', icon: 'left' }) + '</div></div>';
    return { title: x.counterparty, nav: 'deals', html: html, after: function () { if (U.openResubmit && x.status === '보완 필요') { U.openResubmit = false; U.actions.resubmit(); } } };
  }, { auth: true });

  Object.assign(U.actions, {
    'ev-view': function (t) { var x = C.deal(S.parse().parts[1]); C.openModal(evidenceDoc(x, +t.dataset.i), { title: '증빙 보기', wide: true }); },
    resubmit: function () {
      var x = C.deal(S.parse().parts[1]);
      C.openModal('<p class="sub">보완 사유를 확인하고 금액을 고치거나 증빙을 다시 올려 주세요.</p><div class="alert neg mt12">' + icon('alert') + '<span>' + esc(x.reviewLog[x.reviewLog.length - 1].reason) + '</span></div>' +
        '<label class="field mt16"><span class="lbl">거래 금액</span><div class="inp-wrap"><input class="inp amt" id="rs-amt" inputmode="numeric" value="' + num(x.amount) + '"><span class="suffix">원</span></div></label>' +
        '<div class="field"><span class="lbl">새 증빙</span><div class="drop"><span class="grow">고친 세금계산서·계약서</span><button type="button" class="btn np" data-act="rs-sample"><span>샘플 증빙 넣기</span></button></div><ul class="files" id="rs-files"></ul></div><div class="errmsg" id="rs-err"></div>',
        { title: '보완 제출', foot: '<button class="btn np" data-act="close-modal"><span>취소</span></button><button class="btn np primary" data-act="rs-save" data-testid="resubmit-save"><span>다시 심사 요청</span></button>' });
    },
    'rs-sample': function () { document.getElementById('rs-files').innerHTML = '<li data-name="세금계산서_수정본.pdf">' + icon('file') + '<span class="nm">세금계산서_수정본.pdf</span><span class="sz">219KB</span></li>'; document.getElementById('rs-err').innerHTML = ''; },
    'rs-save': function (t) {
      var x = C.deal(S.parse().parts[1]), amt = +document.getElementById('rs-amt').value.replace(/\D/g, ''), f = document.querySelector('#rs-files li');
      if (!f && amt === x.amount) { document.getElementById('rs-err').innerHTML = icon('alert', 's14') + '금액을 고치거나 새 증빙을 올려 주세요'; return; }
      C.busy(t, true, '제출 중…');
      C.later(400).then(function () {
        if (amt) x.amount = amt;
        if (f) x.evidence.push({ name: f.dataset.name, size: '219KB', kind: 'invoice' });
        x.status = '승인 대기'; x.seq = C.nextSeq(); x.reviewLog.push({ at: C.iso(), by: C.me().company, action: '보완 제출', reason: f ? '세금계산서 수정본을 올렸어요' : '금액을 ' + won(amt) + '으로 고쳤어요' });
        C.save(); C.closeModal(); U.render(); C.toast('보완 내용을 제출했어요. 다시 심사해 드릴게요');
      });
    }
  });

  /* ═════════ 결제 ═════════ */
  var PF = null;
  var ISSUERS = ['신한카드', 'KB국민카드', '현대카드', '삼성카드', '롯데카드', '하나카드', '우리카드', 'BC카드'];
  function payCards() { return C.mine(C.db().cards).filter(function (c) { return c.status !== '정지'; }); }
  function calc(x) {
    var A = x.amount, F = C.fee(A), P = PF.points || 0, T = A + F - P;
    var splitSum = Object.keys(PF.splits).reduce(function (s, k) { return s + (PF.splits[k] || 0); }, 0);
    var bal = C.pointBalance(C.me().id);
    var perr = P > bal ? '보유 포인트(' + num(bal) + 'P)보다 많이 쓸 수 없어요' : P > A + F ? '결제 금액보다 많이 쓸 수 없어요' : '';
    var ready = !perr && (PF.split ? splitSum === T && T > 0 : PF.mode === 'app' ? !!PF.issuer : !!PF.cardId);
    return { A: A, F: F, P: P, T: T, splitSum: splitSum, left: T - splitSum, perr: perr, ready: ready, bal: bal };
  }
  function leftHtml(c) { return c.left === 0 ? '<span class="pos">' + icon('check', 's14') + ' 나눈 금액이 결제 금액과 같아요</span>' : c.left > 0 ? '<span class="neg">남은 금액 ' + won(c.left) + '</span> <span class="meta">카드별 금액을 더 나눠 주세요</span>' : '<span class="neg">' + won(-c.left) + ' 더 많아요</span> <span class="meta">카드별 금액을 줄여 주세요</span>'; }
  function pointsBox(c) {
    return '<div class="row" style="align-items:center"><div class="inp-wrap grow"><input class="inp amt' + (c.perr ? ' err' : '') + '" id="pf-points" inputmode="numeric" value="' + (PF.points ? num(PF.points) : '') + '" placeholder="0" aria-label="사용할 포인트" aria-describedby="pf-perr"><span class="suffix">P</span></div><button type="button" class="btn np" data-act="pf-allpoints"><span>전액 사용</span></button></div>' +
      '<p class="hint">보유 ' + num(c.bal) + 'P · 1P = 1원</p><div class="errmsg" id="pf-perr" role="alert">' + (c.perr ? icon('alert', 's14') + c.perr : '') + '</div>';
  }
  function whyText(c) { return c.ready ? '결제대행사(PG) 결제창으로 이어져요. 결제가 끝나면 바로 송금할 수 있어요.' : PF.split ? '나눈 금액의 합이 결제 금액과 같아야 결제할 수 있어요' : c.perr ? '포인트 사용 금액을 확인해 주세요' : PF.mode === 'app' ? '앱카드를 쓸 카드사를 골라 주세요' : '결제할 카드를 골라 주세요'; }
  function submitArea(c) {
    return '<button type="button" class="btn np primary lg block" data-act="pf-submit" data-testid="pay-submit"' + (c.ready ? '' : ' disabled') + ' aria-describedby="pf-why"><span>' + won(c.T) + ' 결제하기</span></button>';
  }
  function instSel(id, on) {
    var v = PF.insts[id] || 0;
    return '<select class="inp sm" data-inst="' + id + '" aria-label="할부"' + (on ? '' : ' disabled') + '>' + [0, 2, 3, 6, 10, 12].map(function (m) { return '<option value="' + m + '"' + (v === m ? ' selected' : '') + '>' + (m ? m + '개월' : '일시불') + '</option>'; }).join('') + '</select>';
  }
  function radio(on, attrs, label) { return '<button type="button" class="row-ic rdo" role="radio" aria-checked="' + on + '" ' + attrs + ' aria-label="' + label + '"><span class="rd"></span></button>'; }
  function payForm(x, c, cards) { // 표형: 거래 목록 요약 띠 + 카드 표(행마다 할부·금액) + 합계 줄과 결제 단추
    var appOn = !PF.split && PF.mode === 'app';
    return '<div class="sumband payband" id="pf-band">' + bandHtml(c) + '</div>' +
      '<div class="row mt16" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><span class="sub">' + esc(x.counterparty) + ' · ' + esc(x.bank) + ' ' + C.maskAcct(x.account) + ' · 송금자명 ' + esc(x.sender) + '</span>' +
      '<button type="button" class="toggle" role="switch" data-act="pf-split" aria-checked="' + PF.split + '" data-testid="pay-split"><span class="sw"></span>여러 카드로 나눠 결제</button></div>' +
      '<table class="tbl cards paytbl mt8' + (PF.split ? ' split' : '') + '" data-testid="pay-card-table"><thead><tr><th class="chkc"><span class="sr">' + (PF.split ? '카드' : '선택') + '</span></th><th>카드</th><th>종류</th><th>할부</th><th class="r">결제 금액</th></tr></thead><tbody>' + cards.map(function (cd) {
        var on = !PF.split && PF.mode === 'card' && PF.cardId === cd.id, amt = PF.splits[cd.id] || 0;
        return '<tr class="' + (on ? 'sel' : '') + '"><td class="chkc c0">' + (PF.split ? '' : radio(on, 'data-act="pf-card" data-id="' + cd.id + '" data-testid="pay-card-' + cd.id + '"', esc(cd.alias) + ' ••' + cd.last4 + ' 선택')) + '</td>' +
          '<td class="c1"><div class="who">' + U.thumb(cd) + '<span class="nm">••' + cd.last4 + ' ' + esc(cd.alias) + '</span>' + (cd.isDefault ? '<span class="badge b-info hide-m">기본</span>' : '') + '</div></td><td class="mh">' + esc(cd.issuer) + ' · ' + (cd.kind === 'biz' ? '사업자' : '개인') + '</td>' +
          '<td class="c3">' + instSel(cd.id, PF.split ? amt > 0 : on) + '</td>' +
          '<td class="r c2">' + (PF.split ? '<div class="inp-wrap splitamt"><input class="inp amt" data-split="' + cd.id + '" inputmode="numeric" value="' + (amt ? num(amt) : '') + '" placeholder="0" aria-label="' + esc(cd.alias) + ' 결제 금액"><span class="suffix">원</span></div>' : '<span class="tnum"' + (on ? ' id="pf-row-amt"' : '') + '>' + (on ? won(c.T) : '<span class="meta">—</span>') + '</span>') + '</td></tr>';
      }).join('') +
      (PF.split ? '' : '<tr class="' + (appOn ? 'sel' : '') + '"><td class="chkc c0">' + radio(appOn, 'data-act="pf-app" data-testid="pay-appcard"', '개인카드 앱카드 선택') + '</td><td class="c1"><div class="who"><span class="thumb"><img src="assets/img/card-face-light.webp" alt=""></span><span class="nm">개인카드 앱카드</span></div>' + (appOn ? '<select class="inp sm mt8" id="pf-issuer-sel" aria-label="카드사"><option value="">카드사 선택</option>' + ISSUERS.map(function (i) { return '<option' + (PF.issuer === i ? ' selected' : '') + '>' + i + '</option>'; }).join('') + '</select>' : '') + '</td><td class="mh">카드사 앱 승인</td><td class="c3">' + instSel('app', appOn) + '</td><td class="r c2"><span class="tnum"' + (appOn ? ' id="pf-row-amt"' : '') + '>' + (appOn ? won(c.T) : '<span class="meta">—</span>') + '</span></td></tr>') +
      '</tbody>' + (PF.split ? '<tfoot><tr class="splitfoot"><td class="chkc mh"></td><td class="c1" colspan="3"><span id="pf-left" aria-live="polite">' + leftHtml(c) + '</span></td><td class="r c2 tnum" id="pf-splitsum">합계 ' + won(c.splitSum) + '</td></tr></tfoot>' : '') + '</table>' +
      '<div class="row mt8"><button type="button" class="text-link" data-act="pf-addcard">' + icon('plus', 's14') + '새 카드 등록</button></div>' +
      '<div class="paytot mt16"><div class="pt-pts"><div class="lbl">포인트 사용</div>' + pointsBox(c) + '</div>' +
      '<div class="pt-sum"><div class="row" style="justify-content:space-between;align-items:baseline;gap:16px"><span class="sub">결제 금액</span><span class="pt-amt tnum" id="pf-tot">' + won(c.T) + '</span></div>' +
      '<div id="pf-submit-wrap" class="mt12">' + submitArea(c) + '</div><p class="meta mt8" id="pf-why">' + whyText(c) + '</p></div></div>';
  }
  function bandHtml(c) { return '<div><div class="k">거래 금액</div><div class="v">' + won(c.A) + '</div></div><div><div class="k">이용료 3.0%</div><div class="v">+' + won(c.F) + '</div></div><div><div class="k">포인트</div><div class="v">−' + won(c.P) + '</div></div><div><div class="k">결제 금액</div><div class="v" style="color:var(--accent)" data-testid="pay-amount">' + won(c.T) + '</div></div>'; }

  route(/^\/deals\/([^/]+)\/pay$/, function (r) {
    var x = C.deal(r.parts[1]);
    if (!x || x.uid !== (C.me() || {}).id) return { title: '결제', nav: 'deals', html: '<div class="page">' + head('결제') + empty('볼 수 없는 거래예요', btn('거래 목록', { href: '#/deals' })) + '</div>' };
    if (x.status !== '결제 가능') return { title: '결제', nav: 'deals', html: '<div class="page" data-reset-zone>' + head('결제', { crumb: [['거래', '#/deals'], [x.counterparty, '#/deals/' + x.id], ['결제']] }) + '<div class="alert warn mt24">' + icon('lock') + '<span>' + (x.status === '승인 대기' || x.status === '보완 필요' ? '승인된 거래만 결제할 수 있어요. 지금 상태: ' + x.status : '이미 결제한 거래예요. 지금 상태: ' + x.status) + '</span></div><div class="mt16">' + btn('거래 상세로', { href: '#/deals/' + x.id, icon: 'left' }) + '</div></div>' };
    var cards = payCards();
    if (!PF || PF.dealId !== x.id) { var def = cards.find(function (c) { return c.isDefault; }) || cards[0]; PF = { dealId: x.id, mode: def ? 'card' : 'app', cardId: def ? def.id : '', issuer: '', insts: {}, split: false, splits: {}, points: 0 }; }
    var c = calc(x);
    var body = payForm(x, c, cards);
    var html = '<div class="page" data-reset-zone>' + head('결제', { crumb: [['거래', '#/deals'], [x.counterparty, '#/deals/' + x.id], ['결제']] }) + body + '</div>';
    return { title: '결제', nav: 'deals', html: html, after: bindPay };
  }, { auth: true });

  function payRefresh(full) {
    var x = C.deal(PF.dealId), c = calc(x);
    if (full) { U.render(); return; }
    var el;
    if ((el = document.getElementById('pf-band'))) el.innerHTML = bandHtml(c);
    if ((el = document.getElementById('pf-row-amt'))) el.textContent = won(c.T);
    if ((el = document.getElementById('pf-tot'))) el.textContent = won(c.T);
    if ((el = document.getElementById('pf-left'))) el.innerHTML = leftHtml(c);
    if ((el = document.getElementById('pf-splitsum'))) el.textContent = '합계 ' + won(c.splitSum);
    if ((el = document.getElementById('pf-perr'))) el.innerHTML = c.perr ? icon('alert', 's14') + c.perr : '';
    if ((el = document.getElementById('pf-points'))) el.classList.toggle('err', !!c.perr);
    if ((el = document.getElementById('pf-submit-wrap'))) el.innerHTML = submitArea(c);
    if ((el = document.getElementById('pf-why'))) el.textContent = whyText(c);
    if (PF.split) C.$$('[data-inst]').forEach(function (s) { s.disabled = !((PF.splits[s.dataset.inst] || 0) > 0); });
  }
  function bindPay(v) {
    v.addEventListener('input', function (e) {
      var t = e.target;
      if (t.id === 'pf-points') { var n = +t.value.replace(/\D/g, '') || 0; PF.points = n; t.value = n ? num(n) : ''; payRefresh(); }
      if (t.dataset.split) { var m = +t.value.replace(/\D/g, '') || 0; PF.splits[t.dataset.split] = m; t.value = m ? num(m) : ''; payRefresh(); }
    });
    v.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.inst) PF.insts[t.dataset.inst] = +t.value;
      if (t.id === 'pf-issuer-sel') { PF.issuer = t.value; payRefresh(); }
    });
  }
  function instTxt(k) { var m = PF.insts[k] || 0; return m ? m + '개월 할부' : '일시불'; }
  function seedSplit() {
    var x = C.deal(PF.dealId), c = calc(x), cards = payCards();
    PF.splits = {}; if (cards[0]) PF.splits[cards[0].id] = Math.floor(c.T * 0.6 / 1000) * 1000;
  }
  Object.assign(U.actions, {
    'pf-card': function (t) { PF.mode = 'card'; PF.cardId = t.dataset.id; PF.split = false; payRefresh(true); },
    'pf-app': function () { PF.mode = 'app'; PF.split = false; payRefresh(true); },
    'pf-split': function () { PF.split = !PF.split; if (PF.split) seedSplit(); payRefresh(true); },
    'pf-allpoints': function () { var x = C.deal(PF.dealId); PF.points = Math.min(C.pointBalance(C.me().id), x.amount + C.fee(x.amount)); var i = document.getElementById('pf-points'); if (i) i.value = num(PF.points); if (PF.split) seedSplit(); payRefresh(PF.split); },
    'pf-addcard': function () { U.afterCardAdd = function () { PF = null; U.render(); }; U.actions['card-add'](); },
    'pf-submit': function (t) {
      if (t.disabled || t.getAttribute('aria-busy') === 'true') return;
      var x = C.deal(PF.dealId), c = calc(x); if (!c.ready) return;
      C.busy(t, true, '결제창 여는 중…');
      C.later(600).then(function () {
        C.busy(t, false); t.disabled = false;
        var lines = PF.split ? Object.keys(PF.splits).filter(function (k) { return PF.splits[k] > 0; }).map(function (k) { var cd = C.card(k); return esc(cd.alias) + ' ••' + cd.last4 + ' · ' + won(PF.splits[k]) + ' · ' + instTxt(k); }) : [PF.mode === 'app' ? esc(PF.issuer) + ' 앱카드' : (function () { var cd = C.card(PF.cardId); return esc(cd.issuer) + ' ' + esc(cd.alias) + ' ••' + cd.last4; })()];
        C.openModal('<div class="pg"><div class="row" style="justify-content:space-between;align-items:center"><span class="sub">카드다리 안전결제 · 테스트 결제</span>' + icon('lock') + '</div>' +
          '<dl class="dl mt12"><dt>가맹점</dt><dd>카드다리</dd><dt>상품</dt><dd>' + esc(x.counterparty) + ' ' + C.TYPES[x.type] + '</dd><dt>결제 수단</dt><dd>' + lines.join('<br>') + '</dd>' + (PF.split ? '' : '<dt>할부</dt><dd>' + instTxt(PF.mode === 'app' ? 'app' : PF.cardId) + '</dd>') + '<dt>결제 금액</dt><dd class="tnum" style="font-weight:600;font-size:19px">' + won(c.T) + '</dd></dl>' +
          (PF.mode === 'app' && !PF.split ? '<div class="alert info mt12">' + icon('phone') + '<span>' + esc(PF.issuer) + ' 앱으로 승인 요청을 보냈어요. 앱에서 승인한 뒤 아래 단추를 눌러 주세요.</span></div>' : '<p class="meta mt12">카드 정보는 결제대행사가 암호화해 처리해요.</p>') + '</div>',
          { title: PF.mode === 'app' && !PF.split ? '앱카드 승인' : '카드 결제', tid: 'pg-modal', foot: '<button class="btn np" data-act="close-modal"><span>취소</span></button><button class="btn np primary" data-act="pg-ok" data-testid="pg-confirm"><span>' + (PF.mode === 'app' && !PF.split ? '앱에서 승인 완료' : '결제 승인') + '</span></button>' });
      });
    },
    'pg-ok': function (t) {
      if (t.getAttribute('aria-busy') === 'true') return;
      var x = C.deal(PF.dealId), c = calc(x), u = C.me();
      if (x.status !== '결제 가능') { C.closeModal(); return; }
      C.busy(t, true, '승인 중…');
      C.later(600).then(function () {
        var ap = function () { return String(30000000 + Math.floor(Math.random() * 9e6)); };
        var parts = PF.split ? Object.keys(PF.splits).filter(function (k) { return PF.splits[k] > 0; }).map(function (k) { return { cardId: k, amount: PF.splits[k], inst: PF.insts[k] || 0, approval: ap() }; })
          : PF.mode === 'app' ? [{ cardId: 'app', issuer: PF.issuer, amount: c.T, inst: PF.insts.app || 0, approval: ap() }] : [{ cardId: PF.cardId, amount: c.T, inst: PF.insts[PF.cardId] || 0, approval: ap() }];
        x.payment = { at: C.iso(), parts: parts, fee: c.F, points: c.P, total: c.T, method: PF.split ? 'split' : PF.mode === 'app' ? 'app' : 'card' };
        x.status = '결제 완료';
        var d = C.db();
        if (c.P) d.points.push({ uid: u.id, at: C.iso(), desc: '결제 사용 — ' + x.counterparty, kind: '사용', amount: -c.P });
        d.notices.push({ uid: u.id, at: C.iso(), title: '결제 완료', body: '[카드다리] ' + x.counterparty + ' ' + C.TYPES[x.type] + ' ' + won(c.T) + ' 결제가 끝났어요. 송금을 진행해 주세요.', read: true });
        C.save(); PF = null; C.closeModal(true);
        S.go('#/deals/' + x.id + '/done');
      });
    }
  });

  /* ═════════ 결제 완료·송금 ═════════ */
  route(/^\/deals\/([^/]+)\/done$/, function (r) {
    var x = C.deal(r.parts[1]);
    if (!x || !x.payment) return { title: '결제 완료', nav: 'deals', html: '<div class="page">' + head('결제 완료') + empty('결제 기록이 없는 거래예요', btn('거래 목록', { href: '#/deals' })) + '</div>' };
    var p = x.payment, today = C.iso().slice(0, 10);
    var tomorrow = C.iso(new Date(Date.now() + 864e5)).slice(0, 10);
    var html = '<div class="page" data-reset-zone>' + head(x.transfer ? '결제 완료' : '결제를 마쳤어요', { crumb: [['거래', '#/deals'], [x.counterparty, '#/deals/' + x.id], ['결제 완료']], after: badge(x.status) }) +
      '<div class="grid2 mt24"><section class="card"><div class="card-h"><h2 style="font-weight:600">카드 승인 결과</h2><span class="meta tnum">' + fdt(p.at) + '</span></div><div class="card-b"><ul class="list" style="margin-top:0">' + p.parts.map(function (pt) {
        var cd = C.card(pt.cardId);
        return '<li class="row" style="padding:10px 0;align-items:center">' + (cd ? U.thumb(cd) : '') + '<span style="flex:1">' + (pt.issuer ? esc(pt.issuer) + ' 앱카드' : cd ? esc(cd.alias) + ' ••' + cd.last4 : '카드') + '<br><span class="meta">' + (pt.inst ? pt.inst + '개월 할부' : '일시불') + ' · 승인 번호 ' + pt.approval + '</span></span><span class="badge b-done">승인</span><span class="tnum" style="min-width:110px;text-align:right">' + won(pt.amount) + '</span></li>';
      }).join('') + '</ul><table class="money mt8"><tr><td class="k">거래 금액</td><td class="r">' + won(x.amount) + '</td></tr><tr><td class="k">이용료</td><td class="r">' + won(p.fee) + '</td></tr>' + (p.points ? '<tr><td class="k">포인트</td><td class="r">−' + won(p.points) + '</td></tr>' : '') + '<tr class="tot"><td>결제 금액</td><td class="r">' + won(p.total) + '</td></tr></table></div></section>' +
      '<section class="card" data-testid="transfer-panel"><div class="card-h"><h2 style="font-weight:600">송금</h2></div><div class="card-b">' +
      (x.transfer ? '<p>' + (x.transfer.status === '예약' ? fdt(x.transfer.at) + '에 송금하도록 예약했어요.' : '송금을 마쳤어요.') + '</p><div class="row mt16">' + (x.transfer.status === '완료' ? btn('이체증 보기', { href: '#/deals/' + x.id + '/receipt', cls: 'primary', icon: 'file' }) : btn('예약 취소', { act: 'sched-cancel', attrs: ' data-id="' + x.id + '"' })) + '</div>' :
        '<dl class="dl"><dt>받는 분</dt><dd>' + esc(x.counterparty) + '</dd><dt>계좌</dt><dd>' + esc(x.bank) + ' ' + esc(x.account) + '</dd><dt>송금할 금액</dt><dd class="tnum" style="font-weight:600">' + won(x.amount) + '</dd><dt>송금자명</dt><dd>' + esc(x.sender) + '</dd></dl>' +
        (p.parts.length > 1 ? '<p class="sub mt8">' + icon('info', 's14') + ' 카드 ' + p.parts.length + '장으로 나눠 결제한 금액을 한 번에 송금해요.</p>' : '') +
        '<div class="row mt16" style="flex-wrap:wrap">' + btn('지금 송금', { act: 'tx-now', cls: 'primary', icon: 'transfers', tid: 'transfer-now' }) + btn('예약 송금', { act: 'tx-sched-open', icon: 'cal', tid: 'transfer-schedule' }) + '</div>' +
        '<div id="tx-sched" hidden class="mt16" style="border-top:1px solid var(--line);padding-top:16px"><div class="cols2"><label class="field"><span class="lbl">날짜</span><input class="inp" type="date" id="tx-date" min="' + today + '" value="' + tomorrow + '"></label><label class="field" style="margin-top:0"><span class="lbl">시각 (10분 단위)</span><select class="inp" id="tx-time">' + (function () { var o = ''; for (var h = 0; h < 24; h++) for (var m = 0; m < 60; m += 10) { var v = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); o += '<option' + (v === '10:00' ? ' selected' : '') + '>' + v + '</option>'; } return o; })() + '</select></label></div><div class="errmsg" id="tx-err"></div><div class="row mt12">' + btn('예약하기', { act: 'tx-sched', cls: 'primary', tid: 'transfer-schedule-save' }) + '</div></div>') +
      '</div></section></div></div>';
    return { title: '결제 완료', nav: 'deals', html: html };
  }, { auth: true });
  function receiptNo() { var s = C.iso(); return 'TR-' + s.slice(2, 4) + s.slice(5, 7) + s.slice(8, 10) + '-' + s.slice(11, 13) + s.slice(14, 16) + String(Math.floor(Math.random() * 90 + 10)); }
  Object.assign(U.actions, {
    'tx-now': function (t) {
      if (t.getAttribute('aria-busy') === 'true') return;
      var x = C.deal(S.parse().parts[1]);
      C.busy(t, true, '송금 중…');
      C.later(600).then(function () {
        x.transfer = { mode: 'now', at: C.iso(), status: '완료', receipt: receiptNo() }; x.status = '송금 완료';
        C.db().notices.push({ uid: x.uid, at: C.iso(), title: '송금 완료', body: '[카드다리] ' + x.counterparty + '님께 ' + won(x.amount) + ' 송금을 마쳤어요. 송금자명: ' + x.sender, read: false });
        C.save(); S.go('#/deals/' + x.id + '/receipt');
      });
    },
    'tx-sched-open': function (t) { var b = document.getElementById('tx-sched'); b.hidden = !b.hidden; t.setAttribute('aria-expanded', String(!b.hidden)); if (!b.hidden) document.getElementById('tx-date').focus(); },
    'tx-sched': function (t) {
      var x = C.deal(S.parse().parts[1]), dv = document.getElementById('tx-date').value, tv = document.getElementById('tx-time').value, at = dv + 'T' + tv;
      if (!dv || at <= C.iso()) { document.getElementById('tx-err').innerHTML = icon('alert', 's14') + '지금보다 뒤의 날짜와 시각을 골라 주세요'; return; }
      C.busy(t, true, '예약 중…');
      C.later(400).then(function () {
        x.transfer = { mode: 'scheduled', at: at, status: '예약', receipt: null }; x.status = '송금 예약';
        C.db().notices.push({ uid: x.uid, at: C.iso(), title: '송금 예약', body: '[카드다리] ' + x.counterparty + '님께 ' + won(x.amount) + ' 송금이 ' + fdt(at) + '로 예약됐어요.', read: false });
        C.save(); S.go('#/transfers?tab=' + encodeURIComponent('예약')); setTimeout(function () { C.toast(fdt(at) + '에 송금하도록 예약했어요'); }, 30);
      });
    }
  });

  /* ═════════ 이체증 ═════════ */
  route(/^\/deals\/([^/]+)\/receipt$/, function (r) {
    var x = C.deal(r.parts[1]);
    if (!x || !x.transfer || x.transfer.status !== '완료') return { title: '이체증', nav: 'transfers', html: '<div class="page">' + head('이체증') + empty('송금이 끝난 거래만 이체증이 있어요', btn('송금 내역', { href: '#/transfers' })) + '</div>' };
    var u = C.me();
    var html = '<div class="page" data-reset-zone>' + head('이체증', { crumb: [['송금 내역', '#/transfers'], [x.transfer.receipt]], right: btn('인쇄·PDF 저장', { act: 'print', icon: 'print' }) }) +
      '<section class="card mt24 receipt" data-testid="transfer-receipt" style="max-width:640px"><div class="card-h"><div><h2 style="font-weight:600;font-size:19px;line-height:28px">이체 확인증</h2><p class="meta">카드다리 정산 계좌에서 받는 분 계좌로 송금한 내역이에요</p></div><span class="badge b-done">' + icon('check', 's14') + '송금 완료</span></div><div class="card-b">' +
      '<div class="bigamt mt8" data-testid="receipt-amount">' + num(x.amount) + '<span class="u">원</span></div>' +
      '<dl class="dl mt16"><dt>이체 번호</dt><dd class="tnum">' + x.transfer.receipt + '</dd><dt>송금 일시</dt><dd class="tnum">' + fdt(x.transfer.at) + '</dd><dt>받는 분</dt><dd>' + esc(x.holder) + ' <span class="meta">(' + esc(x.counterparty) + ')</span></dd><dt>받는 계좌</dt><dd class="tnum">' + esc(x.bank) + ' ' + C.maskAcct(x.account) + '</dd>' +
      '<dt>송금자명</dt><dd data-testid="receipt-sender">' + esc(x.sender) + '</dd><dt>보낸 곳</dt><dd>카드다리 정산 계좌 (' + esc(u.company) + ' 요청)</dd><dt>거래 번호</dt><dd><a class="text-link accent" href="#/deals/' + x.id + '">' + x.id + '</a></dd><dt>결제</dt><dd class="tnum">' + won(x.payment.total) + ' (이용료 ' + won(x.payment.fee) + ' 포함)</dd></dl></div></section>' +
      '<div class="row mt24">' + btn('송금 내역', { href: '#/transfers', icon: 'list' }) + btn('거래 목록', { href: '#/deals' }) + '</div></div>';
    return { title: '이체증', nav: 'transfers', html: html };
  }, { auth: true });
  U.actions.print = function () { W.print(); };
  U.actions['file-pick'] = function (t) { var i = document.getElementById(t.dataset.for); if (i) i.click(); };

  /* ═════════ 결제 요청(판매자) ═════════ */
  function reqStatus(r) { return r.status === '취소됨' ? '취소됨' : r.paid ? '결제 완료 · 송금 완료' : r.sentAt ? '결제 기다림' : r.status === '승인됨' ? '발송 전' : r.status === '보완 필요' ? '보완 필요' : '심사 중'; }
  U.reqStatus = reqStatus;
  route(/^\/requests$/, function () {
    var list = C.mine(C.db().requests).sort(U.bySeq);
    var html = '<div class="page" data-reset-zone>' + head('결제 요청', { right: btn('결제 요청 만들기', { href: '#/requests/new', icon: 'plus', cls: 'primary', tid: 'request-new' }) }) +
      '<p class="sub mt8">받을 거래를 등록하면 심사 후 구매자에게 알림톡으로 카드 결제 링크를 보낼 수 있어요.</p>' +
      (list.length ? '<table class="tbl mt16" data-testid="request-table"><thead><tr><th>요청일</th><th>구매자</th><th class="r">금액</th><th>승인</th><th>알림톡</th><th>결제</th></tr></thead><tbody>' + list.map(function (r) {
        return '<tr data-href="#/requests/' + r.id + '" tabindex="0" data-testid="request-row"><td class="c3 tnum">' + fd(r.createdAt) + '</td><td class="c1"><div class="who">' + av(r.buyer) + '<span class="nm">' + esc(r.buyer) + '</span></div></td><td class="r c2 amt">' + won(r.amount) + '</td><td class="mh">' + badge(r.status === '승인됨' ? '승인됨' : r.status === '취소됨' ? '취소됨' : r.status === '보완 필요' ? '보완 필요' : '승인 대기') + '</td><td class="mh">' + (r.sentAt ? '<span class="tnum">' + fdt(r.sentAt) + '</span>' : '<span class="meta">발송 전</span>') + '</td><td class="c4">' + (r.paid ? badge('송금 완료', 'request-status') : '<span class="badge b-paid" data-testid="request-status">' + reqStatus(r) + '</span>') + '</td></tr>';
      }).join('') + '</tbody></table>' : empty('아직 만든 결제 요청이 없어요', btn('결제 요청 만들기', { href: '#/requests/new', icon: 'plus' }))) + '</div>';
    return { title: '결제 요청', nav: 'requests', html: html };
  }, { auth: true });
  route(/^\/requests\/new$/, function () {
    var html = '<div class="page" data-reset-zone>' + head('결제 요청 만들기', { crumb: [['결제 요청', '#/requests'], ['새 요청']] }) +
      '<section class="card mt24"><form id="rq-form" class="card-b" style="padding-top:20px" novalidate>' +
      '<div class="cols2"><label class="field"><span class="lbl">구매자 (상호·대표자)</span><input class="inp" name="buyer" placeholder="예: 라온카페 (대표 문지후)" data-testid="rq-buyer"><div class="errmsg" data-err="buyer"></div></label><label class="field" style="margin-top:0"><span class="lbl">구매자 휴대폰 (알림톡 받을 번호)</span><input class="inp" name="phone" inputmode="tel" placeholder="010-0000-0000" data-testid="rq-phone"><div class="errmsg" data-err="phone"></div></label></div>' +
      '<div class="cols2 mt16"><label class="field"><span class="lbl">요청 금액</span><div class="inp-wrap"><input class="inp amt" name="amount" inputmode="numeric" placeholder="0" data-testid="rq-amount"><span class="suffix">원</span></div><p class="hint" id="rq-hint">구매자가 이용료 3.0%를 더해 결제하고, 요청 금액 전액이 송금돼요.</p><div class="errmsg" data-err="amount"></div></label><label class="field" style="margin-top:0"><span class="lbl">거래 내용</span><input class="inp" name="desc" placeholder="예: 12월 원두 납품 대금" data-testid="rq-desc"><div class="errmsg" data-err="desc"></div></label></div>' +
      '<div class="field mt16"><span class="lbl">증빙 (거래명세서·세금계산서)</span><div class="drop"><span class="grow">' + icon('upload', 's14') + ' PDF·JPG·PNG, 10MB까지</span><button type="button" class="btn np" data-act="file-pick" data-for="rq-file"><span>파일 선택</span></button><input type="file" id="rq-file" hidden><button type="button" class="btn np" data-act="rq-sample" data-testid="rq-evidence-sample"><span>샘플 증빙 넣기</span></button></div><ul class="files" id="rq-files"></ul><div class="errmsg" data-err="evidence"></div></div>' +
      '<div class="row mt24" style="justify-content:flex-end">' + btn('취소', { href: '#/requests' }) + '<button type="submit" class="btn np primary" data-testid="rq-submit"><span>심사 요청</span></button></div></form></section></div>';
    return { title: '결제 요청 만들기', nav: 'requests', html: html, after: function (v) {
      var f = v.querySelector('#rq-form'), ev = [];
      var se = function (k, m) { var e = f.querySelector('[data-err=' + k + ']'); e.innerHTML = m ? icon('alert', 's14') + m : ''; if (f[k]) f[k].classList.toggle('err', !!m); };
      var paint = function () { document.getElementById('rq-files').innerHTML = ev.map(function (x, i) { return '<li>' + icon('file') + '<span class="nm">' + esc(x.name) + '</span><span class="sz">' + x.size + '</span><button type="button" class="row-ic" data-rqdel="' + i + '" aria-label="삭제">' + icon('trash') + '</button></li>'; }).join(''); };
      f.addEventListener('input', function (e) { var t = e.target; if (t.name === 'amount') { var n = +t.value.replace(/\D/g, '') || 0; t.value = n ? num(n) : ''; document.getElementById('rq-hint').textContent = n ? '구매자 결제 금액 ' + won(n + C.fee(n)) + ' (이용료 ' + won(C.fee(n)) + ') · 받을 금액 ' + won(n) : '구매자가 이용료 3.0%를 더해 결제하고, 요청 금액 전액이 송금돼요.'; } if (t.name) se(t.name, ''); });
      f.addEventListener('change', function (e) { if (e.target.id === 'rq-file' && e.target.files[0]) { var fl = e.target.files[0]; ev.push({ name: fl.name, size: Math.max(1, Math.round(fl.size / 1024)) + 'KB', kind: 'statement' }); paint(); se('evidence', ''); } });
      f.addEventListener('click', function (e) {
        if (e.target.closest('[data-act=rq-sample]')) { if (!ev.length) ev.push({ name: '거래명세서_' + C.iso().slice(5, 10).replace('-', '') + '.pdf', size: '152KB', kind: 'statement' }); paint(); se('evidence', ''); }
        var d = e.target.closest('[data-rqdel]'); if (d) { var i = +d.dataset.rqdel; C.confirmBox({ title: '증빙 파일을 뺄까요?', body: esc(ev[i].name) + ' 파일을 빼요.', yes: '빼기', danger: true }).then(function (ok) { if (ok) { ev.splice(i, 1); paint(); } }); }
      });
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var ok = true, amt = +f.amount.value.replace(/\D/g, '');
        if (!f.buyer.value.trim()) { se('buyer', '구매자를 입력해 주세요'); ok = false; }
        if (!/^01\d-?\d{3,4}-?\d{4}$/.test(f.phone.value.trim())) { se('phone', '휴대폰 번호를 확인해 주세요'); ok = false; }
        if (!amt) { se('amount', '요청 금액을 입력해 주세요'); ok = false; }
        if (!f.desc.value.trim()) { se('desc', '거래 내용을 입력해 주세요'); ok = false; }
        if (!ev.length) { se('evidence', '증빙 파일을 1개 이상 올려 주세요'); ok = false; }
        if (!ok) return;
        var d = C.db(), id = C.newId('RQ'), seq = C.nextSeq();
        d.requests.push({ id: id, seq: seq, uid: C.me().id, buyer: f.buyer.value.trim(), phone: f.phone.value.trim(), amount: amt, desc: f.desc.value.trim(), evidence: ev, status: '승인 대기', createdAt: C.iso(), sentAt: null, paid: null, reviewLog: [] });
        C.save(); S.go('#/requests/' + id); setTimeout(function () { C.toast('결제 요청을 심사에 올렸어요. 승인되면 알림톡을 보낼 수 있어요'); }, 30);
      });
    } };
  }, { auth: true });
  function kakaoHtml(r) {
    var link = new URL('pay.html#/' + r.id, location.href).href;
    return '<div class="kakao" data-testid="alimtalk-preview"><div class="kh">알림톡 · 카드다리</div><div class="kb">[카드다리] 결제 요청이 도착했어요\n\n' + esc(C.memberName(r)) + '에서 ' + esc(r.buyer.replace(/\s*\(.*\)/, '')) + '님께 카드 결제를 요청했어요.\n· 내용: ' + esc(r.desc) + '\n· 요청 금액: ' + won(r.amount) + '\n· 결제 금액: ' + won(r.amount + C.fee(r.amount)) + ' (이용료 포함)\n\n아래 단추를 눌러 카드로 결제해 주세요.</div><a class="kl btn np block" href="pay.html#/' + r.id + '" target="_blank" rel="noopener" data-testid="alimtalk-link"><span>결제하기</span></a></div><p class="meta mt8" style="word-break:break-all">결제 링크: ' + esc(link) + '</p>';
  }
  route(/^\/requests\/([^/]+)$/, function (p) {
    var r = C.req(p.parts[1]);
    if (!r || r.uid !== (C.me() || {}).id) return { title: '결제 요청', nav: 'requests', html: '<div class="page">' + head('결제 요청') + empty('볼 수 없는 결제 요청이에요', btn('목록으로', { href: '#/requests' })) + '</div>' };
    var steps = [['등록', true, fd(r.createdAt)], ['승인', r.status === '승인됨', r.status === '승인됨' ? '승인됨' : '심사 중'], ['알림톡', !!r.sentAt, r.sentAt ? fd(r.sentAt) : ''], ['구매자 결제', !!r.paid, r.paid ? fd(r.paid.at) : ''], ['송금', !!r.paid, r.paid ? fdt(r.paid.transferAt) : '']];
    var canSend = r.status === '승인됨' && !r.paid;
    var acts = r.status === '취소됨' ? '' : (r.paid ? '' : '<button type="button" class="btn ' + (canSend && !r.sentAt ? 'primary' : '') + '" data-act="rq-send" data-testid="alimtalk-send"' + (canSend ? '' : ' disabled aria-describedby="rq-why"') + '><span>' + icon('send', 's14') + (r.sentAt ? '알림톡 다시 보내기' : '알림톡 보내기') + '</span></button>') +
      (r.sentAt && !r.paid ? '<a class="btn" href="pay.html#/' + r.id + '" target="_blank" rel="noopener" data-testid="pay-link-open"><span>' + icon('share', 's14') + '결제 링크 열기</span></a>' : '') +
      (!r.paid ? btn('요청 취소', { act: 'rq-cancel', cls: 'ghost' }) : '');
    var html = '<div class="page" data-reset-zone data-testid="request-detail">' + head(r.buyer, { crumb: [['결제 요청', '#/requests'], [r.id]], after: '<span class="badge ' + (r.paid ? 'b-done' : r.status === '승인됨' ? 'b-ok' : r.status === '취소됨' ? 'b-paid' : 'b-wait') + '" data-testid="request-detail-status">' + reqStatus(r) + '</span>', right: acts }) +
      (!canSend && !r.paid && r.status !== '취소됨' ? '<p class="sub mt8" id="rq-why">' + icon('info', 's14') + ' 심사팀이 증빙을 승인하면 알림톡을 보낼 수 있어요.</p>' : '') +
      '<section class="card mt24"><div class="card-b" style="padding-top:20px"><ol class="steps" style="grid-template-columns:repeat(5,1fr)">' + steps.map(function (s) { return '<li class="' + (s[1] ? 'done' : '') + '"><i></i><span class="s">' + (s[1] ? icon('check', 's14') : '') + s[0] + '</span><span class="meta">' + s[2] + '</span></li>'; }).join('') + '</ol></div></section>' +
      '<div class="grid2 mt24"><section class="card"><div class="card-h"><h2 style="font-weight:600">요청 정보</h2><span class="meta">' + r.id + '</span></div><div class="card-b"><dl class="dl"><dt>구매자</dt><dd>' + esc(r.buyer) + '</dd><dt>휴대폰</dt><dd class="tnum">' + esc(r.phone) + '</dd><dt>내용</dt><dd>' + esc(r.desc) + '</dd><dt>요청 금액</dt><dd class="tnum" style="font-weight:600">' + won(r.amount) + '</dd><dt>구매자 결제</dt><dd class="tnum">' + won(r.amount + C.fee(r.amount)) + ' <span class="meta">(이용료 ' + won(C.fee(r.amount)) + ')</span></dd><dt>증빙</dt><dd>' + r.evidence.map(function (e) { return esc(e.name); }).join('<br>') + '</dd></dl></div></section>' +
      '<section class="card"><div class="card-h"><h2 style="font-weight:600">' + (r.paid ? '결제·송금 결과' : '알림톡') + '</h2></div><div class="card-b" id="rq-side">' +
      (r.paid ? '<dl class="dl"><dt>결제 일시</dt><dd class="tnum">' + fdt(r.paid.at) + '</dd><dt>결제 카드</dt><dd>' + esc(r.paid.card) + ' · ' + (r.paid.inst ? r.paid.inst + '개월' : '일시불') + '</dd><dt>결제 금액</dt><dd class="tnum">' + won(r.paid.total) + '</dd><dt>받은 금액</dt><dd class="tnum" style="font-weight:600">' + won(r.amount) + '</dd><dt>송금 받은 일시</dt><dd class="tnum">' + fdt(r.paid.transferAt) + '</dd></dl>' :
        r.sentAt ? '<p class="sub">' + fdt(r.sentAt) + '에 ' + esc(r.phone) + '로 보냈어요.</p><div class="mt12">' + kakaoHtml(r) + '</div>' : '<p class="sub">' + (canSend ? '알림톡을 보내면 구매자가 링크를 눌러 카드로 결제해요.' : '승인 후 보낼 수 있어요.') + '</p>') + '</div></section></div>' +
      '<div class="mt24">' + btn('목록으로', { href: '#/requests', icon: 'left' }) + '</div></div>';
    return { title: r.buyer, nav: 'requests', html: html };
  }, { auth: true });
  Object.assign(U.actions, {
    'rq-send': function (t) {
      var r = C.req(S.parse().parts[1]); if (!r || r.status !== '승인됨') return;
      C.busy(t, true, '보내는 중…');
      C.later(600).then(function () {
        r.sentAt = C.iso(); C.save(); U.render();
        C.openModal('<p class="sub">' + esc(r.phone) + '로 아래 알림톡을 보냈어요.</p><div class="mt12">' + kakaoHtml(r) + '</div>', { title: '알림톡 보냄', tid: 'alimtalk-modal' });
      });
    },
    'rq-cancel': function () {
      var r = C.req(S.parse().parts[1]);
      C.confirmBox({ title: '결제 요청을 취소할까요?', body: esc(r.buyer) + '님께 보낸 ' + won(r.amount) + ' 결제 요청을 취소해요. 이미 보낸 링크로는 결제할 수 없게 돼요.', yes: '요청 취소', no: '그대로 두기', danger: true }).then(function (ok) {
        if (!ok) return; r.status = '취소됨'; C.save(); U.render(); C.toast('결제 요청을 취소했어요');
      });
    }
  });
})(window);
