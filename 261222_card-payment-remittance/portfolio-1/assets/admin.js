/* 운영자 콘솔 — 승인 대기(증빙 심사, 다안)·전체 거래·송금·정산·회원·공지·FAQ 관리 */
(function (W) {
  'use strict';
  var C = W.CD, S = W.Shell, icon = C.icon, esc = C.esc, won = C.won, num = C.num, fd = C.fd, fdt = C.fdt, badge = C.badge;
  var routes = [];
  function route(re, fn, auth) { routes.push({ re: re, fn: fn, auth: auth !== false }); }
  function sum(l, f) { return l.reduce(function (s, x) { return s + f(x); }, 0); }
  function av(n) { return '<span class="av ' + C.tint(n) + '" aria-hidden="true">' + esc(C.initials(n)) + '</span>'; }
  function btn(label, o) {
    o = o || {};
    var attrs = (o.tid ? ' data-testid="' + o.tid + '"' : '') + (o.act ? ' data-act="' + o.act + '"' : '') + (o.disabled ? ' disabled' : '') + (o.attrs || '');
    var inner = '<span>' + (o.icon ? icon(o.icon, 's14') : '') + esc(label) + '</span>';
    var cls = 'btn' + (o.icon ? '' : ' np') + (o.cls ? ' ' + o.cls : '');
    return o.href ? '<a class="' + cls + '" href="' + o.href + '"' + attrs + '>' + inner + '</a>' : '<button type="button" class="' + cls + '"' + attrs + '>' + inner + '</button>';
  }
  function head(title, o) {
    o = o || {};
    return (o.crumb ? '<nav class="crumb" aria-label="위치">' + o.crumb.map(function (c) { return c[1] ? '<a href="' + c[1] + '">' + esc(c[0]) + '</a>' + icon('right', 's14') : '<span>' + esc(c[0]) + '</span>'; }).join('') + '</nav>' : '') +
      '<div class="title-row"><div class="grow"><h1>' + esc(title) + '</h1>' + (o.after || '') + '</div>' + (o.right ? '<div class="row" style="align-items:center">' + o.right + '</div>' : '') + '</div>';
  }
  function empty(msg, a) { return '<div class="empty">' + icon('search') + '<p>' + esc(msg) + '</p>' + (a || '') + '</div>'; }
  function chip(label, act, on) { return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-act="' + act + '" aria-haspopup="menu"><span>' + esc(label) + icon('down', 's14') + '</span></button>'; }
  function user(uid) { return C.db().users.find(function (u) { return u.id === uid; }) || {}; }

  /* 심사 큐 */
  function queue() {
    var d = C.db(), out = [];
    d.deals.forEach(function (x) { if (x.status === '승인 대기') out.push(item(x, 'deal')); });
    d.requests.forEach(function (r) { if (r.status === '승인 대기') out.push(item(r, 'req')); });
    return out.sort(function (a, b) { return b.seq - a.seq; });
  }
  function item(x, kind) {
    var m = C.memberName(x);
    if (kind === 'deal') {
      var evk = x.evidence.map(function (e) { return { lease: '임대차계약서', contract: '근로계약서', payslip: '급여명세서', invoice: '세금계산서', statement: '거래명세서', file: '첨부 파일' }[e.kind] || '증빙'; });
      return { kind: kind, id: x.id, seq: x.seq, x: x, member: m, type: C.TYPES[x.type], ev: evk, at: x.createdAt, resub: x.reviewLog.some(function (l) { return l.action === '보완 제출'; }),
        text: m + '가 ' + x.counterparty + '에 ' + C.TYPES[x.type] + ' ' + won(x.amount) + ' 송금 요청' };
    }
    return { kind: kind, id: x.id, seq: x.seq, x: x, member: m, type: '결제 요청', ev: ['거래명세서'], at: x.createdAt, text: m + '가 ' + x.buyer + '에게 ' + won(x.amount) + ' 카드 결제 요청' };
  }
  function find(id) {
    var d = C.deal(id); if (d) return item(d, 'deal');
    var r = C.req(id); if (r) return item(r, 'req');
    return null;
  }

  /* ── 틀 ── */
  var shellOn = false;
  function shellHtml() {
    var a = C.db().admin;
    return '<aside class="sidebar" id="sb" data-testid="sidebar" aria-label="메뉴"></aside><div class="main"><header class="topbar">' +
      '<button class="icon-btn tb-menu" data-act="menu" aria-label="메뉴 열기" aria-expanded="false"><span>' + icon('menu') + '</span></button>' +
      '<a class="tb-brand" href="#/queue"><span class="brand-mark" aria-hidden="true"><i></i></span>카드다리</a>' +
      '<label class="tb-search">' + icon('search', 's14') + '<input id="aq" type="search" placeholder="회원·거래 번호 검색" aria-label="회원·거래 번호 검색" autocomplete="off"></label>' +
      '<div class="tb-right"><a class="tb-link" href="index.html#/home" data-testid="link-user-service"><span>' + icon('home', 's14') + '<span class="hide-m">사용자 서비스</span><span class="only-m">사용자</span></span></a>' +
      '<span class="tb-name">' + esc(a.name) + '</span><img class="avatar-img" src="assets/img/avatar-reviewer.webp" alt="" style="margin:0 6px">' +
      '<button class="btn np tb-logout" data-act="logout"><span>' + icon('logout', 's14') + '로그아웃</span></button></div></header><main id="view" class="view"></main>' +
      '<footer class="foot"><a href="index.html#/terms">이용약관</a><a href="index.html#/privacy">개인정보처리방침</a><a href="index.html#/home" data-testid="footer-user-service">사용자 서비스</a><span class="sep"></span><span>시연용 프로토타입 · 샘플 데이터</span><span>© 카드다리</span></footer></div>' +
      '<div id="sb-scrim" class="scrim" data-act="menu-close" hidden></div>';
  }
  function paintSidebar(active) {
    var fails = C.db().deals.filter(function (x) { return x.transfer && x.transfer.status === '실패'; }).length;
    var acct = '<div class="side-acct"><img class="avatar-img" src="assets/img/avatar-reviewer.webp" alt=""><span class="grow">' + esc(C.db().admin.name) + '</span><button class="btn np" data-act="logout"><span>로그아웃</span></button></div>';
    document.getElementById('sb').innerHTML = S.sidebar({ brandBadge: '운영', homeHref: '#/queue', active: active, acct: acct, items: [
      { key: 'queue', label: '승인 대기', icon: 'tasks', href: '#/queue', count: queue().length || '', tid: 'nav-queue' },
      { div: true },
      { key: 'deals', label: '전체 거래', icon: 'deals', href: '#/deals', tid: 'nav-all-deals' },
      { key: 'settlement', label: '송금·정산', icon: 'transfers', href: '#/settlement', count: fails ? '실패 ' + fails : '', tid: 'nav-settlement' },
      { key: 'members', label: '회원', icon: 'users', href: '#/members', tid: 'nav-members' },
      { div: true },
      { key: 'board', label: '공지·FAQ 관리', icon: 'megaphone', href: '#/board', tid: 'nav-board' }] });
  }

  /* ── 승인 대기 ── */
  var QF = { type: '전체', ev: '전체', sort: '최근 접수 순' };
  function queueFiltered() {
    return queue().filter(function (q) { return (QF.type === '전체' || q.type === QF.type) && (QF.ev === '전체' || q.ev.indexOf(QF.ev) >= 0); })
      .sort(function (a, b) { return QF.sort === '접수 오래된 순' ? a.seq - b.seq : b.seq - a.seq; });
  }
  function queueRows(list, cur, compact) {
    return '<ul class="list" data-testid="queue-list"' + (compact ? ' style="margin-top:8px"' : '') + '>' + list.map(function (q) {
      return '<li><a class="li" href="#/queue/' + q.id + '" data-testid="queue-item"' + (q.id === cur ? ' aria-current="true" style="background:var(--fill);border-radius:8px;padding:0 8px;margin:0 -8px;width:calc(100% + 16px)"' : '') + '>' + icon(q.kind === 'req' ? 'inbox' : q.x.type === 'rent' ? 'building' : q.x.type === 'payroll' ? 'person' : 'box') +
        '<span class="tx">' + esc(q.text) + ' · <span class="sub">' + q.ev.join('·') + ' ' + q.ev.length + '건</span>' + (q.resub ? ' <span class="badge b-info">보완 제출</span>' : '') + '</span>' + (compact ? '' : '<span class="dt">' + fdt(q.at) + '</span>') + '</a></li>';
    }).join('') + '</ul>';
  }
  route(/^\/(queue)?$/, function () {
    var list = queueFiltered();
    var html = '<div class="page" data-reset-zone>' + head('승인 대기', { after: '<span class="sub" style="margin-left:8px">' + list.length + '건</span>' }) +
      '<div class="filters">' + chip(QF.type === '전체' ? '유형' : QF.type, 'qf-type', QF.type !== '전체') + chip(QF.ev === '전체' ? '증빙 종류' : QF.ev, 'qf-ev', QF.ev !== '전체') +
      '<div class="right"><button type="button" class="chip" data-act="qf-sort" aria-haspopup="menu"><span>' + icon('sort', 's14') + esc(QF.sort) + icon('down', 's14') + '</span></button></div></div>' +
      (list.length ? queueRows(list) : empty(queue().length ? '조건에 맞는 심사 건이 없어요' : '심사할 거래가 없어요. 새 거래가 들어오면 여기에 보여요', queue().length ? btn('필터 지우기', { act: 'qf-clear' }) : '')) + '</div>';
    return { title: '승인 대기', nav: 'queue', html: html };
  });

  /* ── 심사 상세(다안) ── */
  var RV = { page: 0, mode: 'idle', reasons: [], memo: '', done: null };
  function crossRows(q) {
    var x = q.x, isReq = q.kind === 'req';
    var mismatch = x.status === '보완 필요' || (x.reviewLog || []).some(function (l) { return l.action === '보완 요청'; }) && !(x.reviewLog || []).some(function (l) { return l.action === '보완 제출'; });
    var ok = function (b, t) { return b ? '<span class="pos" style="display:inline-flex;gap:4px;align-items:center">' + icon('check', 's14') + (t || '일치') + '</span>' : '<span class="neg" style="display:inline-flex;gap:4px;align-items:center">' + icon('alert', 's14') + (t || '불일치') + '</span>'; };
    if (isReq) return [['구매자', esc(x.buyer), esc(x.buyer), ok(true)], ['요청 금액', won(x.amount), won(x.amount), ok(true)], ['거래 내용', esc(x.desc), '명세서 품목 일치', ok(true)], ['판매자', esc(q.member), esc(q.member), ok(true)]];
    var rows = [['예금주', esc(x.holder), esc(x.holder), ok(true)], ['금액', won(x.amount), won(mismatch ? x.amount - 40000 : x.amount), ok(!mismatch, mismatch ? won(40000) + ' 차이' : '')]];
    if (x.type === 'rent') rows.push(['입금 계좌', esc(x.bank) + ' ' + esc(x.account), esc(x.bank) + ' ' + esc(x.account), ok(true)], ['계약 기간', '—', '2025.03.01 ~ 2027.02.28', ok(true, '유효')]);
    else if (x.type === 'payroll') rows.push(['근로자', esc(x.counterparty), esc(x.holder), ok(true)], ['근로 상태', '—', '재직 (기간 정함 없음)', ok(true, '유효')]);
    else rows.push(['공급받는자', esc(q.member), esc(q.member), ok(true)], ['작성일', fd(x.createdAt), fd(x.createdAt), ok(true)]);
    return rows;
  }
  function crossTable(q, compact) {
    if (compact) return '<table class="tbl" data-testid="review-crosscheck"><thead><tr><th>항목</th><th>등록 정보 / 증빙</th><th class="r">대조</th></tr></thead><tbody>' + crossRows(q).map(function (r) { return '<tr><td class="c3" style="width:84px">' + r[0] + '</td><td class="c1" style="white-space:normal">' + r[1] + (r[2] !== r[1] ? '<div class="meta">증빙: ' + r[2] + '</div>' : '') + '</td><td class="r c4">' + r[3] + '</td></tr>'; }).join('') + '</tbody></table>';
    return '<table class="tbl" data-testid="review-crosscheck"><thead><tr><th>항목</th><th>등록 정보</th><th>증빙</th><th>대조</th></tr></thead><tbody>' + crossRows(q).map(function (r) { return '<tr><td class="c3">' + r[0] + '</td><td class="c1" style="white-space:normal">' + r[1] + '</td><td class="mh" style="white-space:normal">' + r[2] + '</td><td class="c4">' + r[3] + '</td></tr>'; }).join('') + '</tbody></table>';
  }
  function checks(q) {
    var x = q.x, u = user(x.uid), all = C.db().deals.filter(function (d) { return d.uid === x.uid; });
    var used = C.monthUsed(x.uid);
    var self = q.kind === 'deal' && (x.holder === u.name || x.holder.indexOf(u.company || '@@') >= 0);
    return '<ul class="acct-rows" data-testid="review-checks">' +
      '<li><a href="#/members?m=' + x.uid + '"><span class="ci">' + icon(self ? 'alert' : 'shield', 's14') + '</span><span class="l">동일인 점검 <span class="sub nw">예금주 ↔ 대표자·사업자</span></span>' + (self ? '<span class="badge b-fix">동일인 의심</span>' : '<span class="badge b-done">통과</span>') + '</a></li>' +
      '<li><a href="#/members?m=' + x.uid + '"><span class="ci">' + icon('person', 's14') + '</span><span class="l">회원 이력 <span class="sub">가입 ' + fd(u.joined) + '</span></span><span class="sub tnum">거래 ' + all.length + '건 · 보완 ' + all.filter(function (d) { return d.reviewLog.some(function (l) { return l.action === '보완 요청'; }); }).length + '건</span></a></li>' +
      '<li><a href="#/members?m=' + x.uid + '"><span class="ci">' + icon('chart', 's14') + '</span><span class="l">월 송금 한도</span><span class="sub tnum">' + won(used) + ' / ' + won(C.MONTH_LIMIT) + '</span></a></li></ul>';
  }
  function viewer(q) {
    var x = q.x, pseudo = q.kind === 'req' ? { isReq: true, uid: x.uid, holder: q.member, counterparty: x.buyer, amount: x.amount, type: 'goods', bank: '', account: '', createdAt: x.createdAt, evidence: x.evidence, status: x.status } : x;
    var n = x.evidence.length, p = Math.min(RV.page, n - 1);
    return '<div data-testid="review-evidence">' + C.evidenceDoc(pseudo, p) + (n > 1 ? '<div class="row mt8" style="justify-content:flex-end">' + '<button class="icon-btn filled" data-act="rv-page" data-d="-1" aria-label="이전 증빙"' + (p === 0 ? ' disabled' : '') + '><span>' + icon('left') + '</span></button><button class="icon-btn filled" data-act="rv-page" data-d="1" aria-label="다음 증빙"' + (p >= n - 1 ? ' disabled' : '') + '><span>' + icon('right') + '</span></button></div>' : '') + '</div>';
  }
  var REASONS = ['금액 불일치', '증빙 흐림·잘림', '예금주 불일치', '계약 기간 만료', '증빙 종류 다름'];
  function smsText(q, approved, reason) {
    var x = q.x;
    if (q.kind === 'req') return approved ? '[카드다리] ' + q.member + '님, ' + x.buyer.replace(/\s*\(.*\)/, '') + ' 결제 요청 ' + won(x.amount) + '이 승인됐어요. 이제 알림톡을 보낼 수 있어요.' : '[카드다리] ' + q.member + '님, ' + x.buyer.replace(/\s*\(.*\)/, '') + ' 결제 요청에 보완이 필요해요. 사유: ' + reason;
    return approved ? '[카드다리] ' + q.member + '님, ' + x.counterparty + ' ' + C.TYPES[x.type] + ' ' + won(x.amount) + ' 거래가 승인됐어요. 지금 결제할 수 있어요.' : '[카드다리] ' + q.member + '님, ' + x.counterparty + ' ' + C.TYPES[x.type] + ' ' + won(x.amount) + ' 거래에 보완이 필요해요. 사유: ' + reason;
  }
  function decision(q) {
    if (RV.done && RV.done.id === q.id) {
      var nx = queue()[0];
      return '<div data-testid="sms-preview" class="sms-result"><div class="alert ' + (RV.done.approved ? 'ok' : 'warn') + '">' + icon(RV.done.approved ? 'check' : 'alert') + '<span><strong style="font-weight:600">' + (RV.done.approved ? '승인했어요' : '보완을 요청했어요') + '</strong> · 회원에게 결과 문자를 보냈어요</span></div>' +
        '<div class="sms mt12"><div class="from">문자 · 받는 번호 ' + esc(user(q.x.uid).phone || '') + '</div>' + esc(RV.done.text) + '</div>' +
        '<div class="row mt16" style="flex-wrap:wrap">' + (nx ? btn('다음 심사 건', { href: '#/queue/' + nx.id, cls: 'primary', icon: 'right', tid: 'review-next' }) : '') + btn('승인 대기 목록', { href: '#/queue', icon: 'list' }) + '</div></div>';
    }
    var st = q.x.status;
    if (st !== '승인 대기') return '<div class="alert info">' + icon('info') + '<span>지금 상태: <strong style="font-weight:600">' + esc(st) + '</strong>. 심사가 끝난 건이에요.' + (q.x.transfer && q.x.transfer.status === '실패' ? ' 송금·정산에서 다시 보낼 수 있어요.' : '') + '</span></div>' + (q.x.transfer && q.x.transfer.status === '실패' ? '<div class="mt12">' + btn('송금·정산으로', { href: '#/settlement?tab=' + encodeURIComponent('실패'), icon: 'transfers' }) + '</div>' : '');
    if (RV.mode === 'reject') {
      return '<div data-testid="review-reject-form"><div class="lbl">보완 사유 (여러 개 고를 수 있어요)</div><div class="seg" role="group" aria-label="보완 사유">' + REASONS.map(function (r) { return '<button type="button" data-act="rv-reason" data-r="' + r + '" aria-pressed="' + (RV.reasons.indexOf(r) >= 0) + '"><span>' + r + '</span></button>'; }).join('') + '</div>' +
        '<label class="field mt12"><span class="lbl">회원에게 보낼 안내</span><textarea class="inp" id="rv-memo" rows="3" placeholder="예: 세금계산서 공급가액과 등록 금액이 달라요. 금액을 고치거나 맞는 세금계산서를 올려 주세요.">' + esc(RV.memo) + '</textarea></label><div class="errmsg" id="rv-err"></div>' +
        '<div class="row mt12" style="justify-content:flex-end">' + btn('취소', { act: 'rv-cancel' }) + btn('보완 요청 보내기', { act: 'rv-reject-send', cls: 'danger', tid: 'review-reject-send' }) + '</div></div>';
    }
    return '<div class="rv-btns">' + btn('보완 요청', { act: 'rv-reject', icon: 'alert', tid: 'review-reject', cls: 'lg' }) + btn('승인', { act: 'rv-approve', cls: 'primary lg', icon: 'check', tid: 'review-approve' }) + '</div><p class="meta mt8">대조와 점검을 확인한 뒤 처리해 주세요. 처리하면 회원에게 결과 문자가 바로 나가요.</p>';
  }
  function history(q) {
    var l = q.x.reviewLog || [];
    return l.length ? '<ul class="list" style="margin-top:0">' + l.map(function (h) { return '<li style="padding:8px 0"><span class="badge ' + (h.action === '승인' ? 'b-done' : h.action === '보완 제출' ? 'b-info' : 'b-fix') + '">' + esc(h.action) + '</span> <span class="meta tnum">' + fdt(h.at) + ' · ' + esc(h.by) + '</span>' + (h.reason ? '<p class="sub mt4">' + esc(h.reason) + '</p>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="meta">처음 심사하는 건이에요</p>';
  }
  function fitSide() { // 오른쪽 열이 화면보다 길면 고정을 풀고 자연 흐름으로(결정 카드가 점검 위에 겹치지 않게)
    var el = document.querySelector('.rv-side'); if (!el) return;
    el.classList.add('free'); // 고정을 푼 상태에서 실제 높이를 잰다
    if (el.offsetHeight <= innerHeight - 80) el.classList.remove('free');
  }
  W.addEventListener('resize', fitSide);
  function queueMini(list, cur) { // 큐: 두 줄 고정(거래처·유형 / 금액·증빙 수·접수 시각)
    return '<ul class="qmini" data-testid="queue-list">' + list.map(function (q) {
      var who = q.kind === 'req' ? q.x.buyer : q.x.counterparty;
      return '<li><a href="#/queue/' + q.id + '" data-testid="queue-item"' + (q.id === cur ? ' aria-current="true"' : '') + '>' + icon(q.kind === 'req' ? 'inbox' : q.x.type === 'rent' ? 'building' : q.x.type === 'payroll' ? 'person' : 'box') +
        '<span class="q1">' + esc(who) + ' · ' + esc(q.type) + (q.resub ? ' <span class="badge b-info">보완 제출</span>' : '') + '</span>' +
        '<span class="q2 tnum">' + won(q.x.amount) + ' · 증빙 ' + q.ev.length + '건 · ' + esc(q.member) + '</span></a></li>';
    }).join('') + '</ul>';
  }
  function crossCard(q) {
    var x = q.x, extra = q.kind === 'req' ? [['구매자 연락처', esc(x.phone)], ['접수 시각', fdt(x.createdAt)]] : [['받는 계좌', esc(x.bank) + ' ' + esc(x.account)], ['송금자명', esc(x.sender)], ['접수 시각', fdt(x.createdAt)]];
    return '<section class="card rv-cross"><div class="card-h"><h2 style="font-weight:600">등록 정보 대조</h2><span class="sub">' + esc(q.member) + '</span></div><div class="card-b" style="padding-left:8px;padding-right:8px">' + crossTable(q, true) +
      '<dl class="dl rv-extra">' + extra.map(function (e) { return '<dt>' + e[0] + '</dt><dd class="tnum">' + e[1] + '</dd>'; }).join('') + '</dl>' +
      '<h3 class="rv-h3">점검</h3>' + checks(q) + ((q.x.reviewLog || []).length ? '<h3 class="rv-h3">심사 기록</h3>' + history(q) : '') + '</div></section>';
  }
  function reviewView(q) { // 3분할: 왼쪽 큐 · 가운데 증빙 · 오른쪽 대조·점검 → 결정(오른쪽 열은 화면에 고정)
    return '<div class="rv-a mt16"><aside class="rv-q" aria-label="승인 대기 목록"><h2 class="rv-qh">승인 대기 <span class="tnum">' + queue().length + '</span>건</h2>' + queueMini(queue(), q.id) + '</aside>' +
      '<section class="rv-doc">' + viewer(q) + '</section>' +
      '<section class="rv-side">' + crossCard(q) +
      '<section class="card rv-dec" id="rv-decision-card"><div class="card-h"><h2>심사 결정</h2></div><div class="card-b" id="rv-decision">' + decision(q) + '</div></section></section></div>';
  }
  route(/^\/queue\/(.+)$/, function (p) {
    var q = find(p.parts[1]);
    if (!q) return { title: '심사', nav: 'queue', html: '<div class="page">' + head('심사') + empty('처리됐거나 없는 심사 건이에요', btn('승인 대기 목록', { href: '#/queue' })) + '</div>' };
    if (RV.id !== q.id) { RV = { id: q.id, page: 0, mode: 'idle', reasons: [], memo: '', done: RV.done && RV.done.id === q.id ? RV.done : null }; }
    var title = q.kind === 'req' ? q.x.buyer + ' 결제 요청' : q.x.counterparty + ' ' + C.TYPES[q.x.type];
    var html = '<div class="page wide" data-reset-zone data-testid="review-detail">' + head(title, { crumb: [['승인 대기', '#/queue'], [q.id]], after: badge(q.kind === 'req' ? (q.x.status === '승인됨' ? '승인됨' : q.x.status) : q.x.status) + ' <span class="sub tnum" style="margin-left:4px;white-space:nowrap">' + won(q.x.amount) + '</span>' }) +
      reviewView(q) + '</div>';
    return { title: title, nav: q.x.status === '승인 대기' ? 'queue' : 'deals', html: html, after: fitSide };
  });

  /* ── 전체 거래 ── */
  var AF = { status: '전체', member: '전체' };
  route(/^\/deals$/, function () {
    var d = C.db(), all = d.deals.slice().sort(function (a, b) { return b.seq - a.seq; });
    var list = all.filter(function (x) { return (AF.status === '전체' || x.status === AF.status) && (AF.member === '전체' || C.memberName(x) === AF.member); });
    var ym = C.iso().slice(0, 7);
    var html = '<div class="page wide" data-reset-zone>' + head('전체 거래', { right: btn('내려받기', { act: 'ad-csv', icon: 'upload' }) }) +
      '<div class="filters">' + chip(AF.status === '전체' ? '상태' : AF.status, 'af-status', AF.status !== '전체') + chip(AF.member === '전체' ? '회원' : AF.member, 'af-member', AF.member !== '전체') + (AF.status !== '전체' || AF.member !== '전체' ? '<button class="text-link" data-act="af-clear">필터 지우기</button>' : '') + '</div>' +
      '<div class="sumband"><div><div class="k">승인 대기</div><div class="v">' + won(sum(all.filter(function (x) { return x.status === '승인 대기'; }), function (x) { return x.amount; })) + '</div></div><div><div class="k">이번 달 결제</div><div class="v">' + won(sum(all.filter(function (x) { return x.payment && x.payment.at.slice(0, 7) === ym; }), function (x) { return x.payment.total; })) + '</div></div><div><div class="k">이번 달 이용료 매출</div><div class="v pos">' + won(sum(all.filter(function (x) { return x.payment && x.payment.at.slice(0, 7) === ym; }), function (x) { return x.payment.fee; })) + '</div></div></div>' +
      (list.length ? '<table class="tbl mt8" data-testid="admin-deal-table"><thead><tr><th>접수일</th><th>회원</th><th>거래처</th><th>유형</th><th class="r">금액</th><th>상태</th><th>거래 번호</th></tr></thead><tbody>' + list.map(function (x) {
        return '<tr data-href="#/queue/' + x.id + '" tabindex="0"><td class="c3 tnum">' + fd(x.createdAt) + '</td><td class="mh">' + esc(C.memberName(x)) + '</td><td class="c1"><div class="who">' + av(x.counterparty) + '<span class="nm">' + esc(x.counterparty) + '</span></div></td><td class="mh">' + C.TYPES[x.type] + '</td><td class="r c2 amt">' + won(x.amount) + '</td><td class="c4">' + badge(x.status) + '</td><td class="mh meta tnum">' + x.id + '</td></tr>';
      }).join('') + '</tbody></table>' : empty('조건에 맞는 거래가 없어요', btn('필터 지우기', { act: 'af-clear' }))) + '</div>';
    return { title: '전체 거래', nav: 'deals', html: html };
  });

  /* ── 송금·정산 ── */
  function pgDate(at) { var d = new Date(at.slice(0, 10) + 'T00:00'); d.setDate(d.getDate() + 2); return C.iso(d).slice(0, 10); }
  route(/^\/settlement$/, function (p) {
    var tab = p.q.tab || '송금 완료', d = C.db(), today = C.iso().slice(0, 10);
    var tx = d.deals.filter(function (x) { return x.transfer; });
    var rq = d.requests.filter(function (r) { return r.paid; });
    var map = {
      '송금 완료': tx.filter(function (x) { return x.transfer.status === '완료'; }),
      '예약': tx.filter(function (x) { return x.transfer.status === '예약'; }),
      '실패': tx.filter(function (x) { return x.transfer.status === '실패'; }),
      'PG 입금 예정': d.deals.filter(function (x) { return x.payment; })
    };
    var list = (map[tab] || []).slice().sort(function (a, b) { return (b.transfer || b.payment).at < (a.transfer || a.payment).at ? -1 : 1; });
    var pgDue = sum(d.deals.filter(function (x) { return x.payment && pgDate(x.payment.at) >= today; }), function (x) { return x.payment.total; }) + sum(rq.filter(function (r) { return pgDate(r.paid.at) >= today; }), function (r) { return r.paid.total; });
    var body;
    if (tab === 'PG 입금 예정') {
      var rows = list.map(function (x) { return { at: x.payment.at, who: C.memberName(x), what: x.counterparty, total: x.payment.total, fee: x.payment.fee, pg: pgDate(x.payment.at) }; })
        .concat(rq.map(function (r) { return { at: r.paid.at, who: r.buyer + ' → ' + C.memberName(r), what: '결제 요청 ' + r.id, total: r.paid.total, fee: r.paid.fee, pg: pgDate(r.paid.at) }; }))
        .sort(function (a, b) { return a.at < b.at ? 1 : -1; });
      body = '<table class="tbl mt8"><thead><tr><th>카드 결제일</th><th>결제자</th><th>내용</th><th class="r">카드 매출</th><th class="r">이용료</th><th>PG 입금 예정일</th><th>상태</th></tr></thead><tbody>' + rows.map(function (r) {
        var done = r.pg < today;
        return '<tr><td class="c3 tnum">' + fdt(r.at) + '</td><td class="c1">' + esc(r.who) + '</td><td class="mh">' + esc(r.what) + '</td><td class="r c2 amt">' + won(r.total) + '</td><td class="r mh amt">' + won(r.fee) + '</td><td class="mh tnum">' + fd(r.pg) + '</td><td class="c4"><span class="badge ' + (done ? 'b-done' : 'b-sched') + '">' + (done ? '입금 완료' : '입금 예정') + '</span></td></tr>';
      }).join('') + '</tbody></table>';
    } else {
      body = list.length ? '<table class="tbl mt8" data-testid="settlement-table"><thead><tr><th>결제 일시</th><th>회원</th><th>받는 사람</th><th class="r">결제 금액</th><th class="r">이용료</th><th class="r">송금 금액</th><th>운영사 송금</th><th>상태</th><th class="r"><span class="sr">동작</span></th></tr></thead><tbody>' + list.map(function (x) {
        var st = { '완료': '송금 완료', '예약': '송금 예약', '실패': '송금 실패' }[x.transfer.status];
        return '<tr><td class="mh tnum">' + fdt(x.payment.at) + '</td><td class="mh">' + esc(C.memberName(x)) + '</td><td class="c1"><div class="who">' + av(x.counterparty) + '<span class="nm">' + esc(x.counterparty) + '</span></div>' + (x.transfer.fail ? '<p class="meta" style="white-space:normal">' + esc(x.transfer.fail) + '</p>' : '') + '</td><td class="r mh amt">' + won(x.payment.total) + '</td><td class="r mh amt">' + won(x.payment.fee) + '</td><td class="r c2 amt">' + won(x.amount) + '</td><td class="c3 tnum">' + fdt(x.transfer.at) + '</td><td class="c4">' + badge(st) + '</td><td class="r c5">' + (x.transfer.status === '실패' ? btn('재송금', { act: 'resend', cls: 'primary', attrs: ' data-id="' + x.id + '"', tid: 'resend' }) : '') + '</td></tr>';
      }).join('') + '</tbody></table>' : empty(tab === '실패' ? '실패한 송금이 없어요' : '해당하는 송금이 없어요');
    }
    var html = '<div class="page wide" data-reset-zone>' + head('송금·정산', { right: btn('정산 내역 내려받기', { act: 'st-csv', icon: 'upload' }) }) +
      '<div class="sumband"><div><div class="k">PG 입금 예정 (오늘 이후)</div><div class="v">' + won(pgDue) + '</div></div><div><div class="k">운영사 송금 완료</div><div class="v pos">' + won(sum(map['송금 완료'], function (x) { return x.amount; }) + sum(rq, function (r) { return r.amount; })) + '</div></div><div><div class="k">예약 송금</div><div class="v">' + won(sum(map['예약'], function (x) { return x.amount; })) + '</div></div><div><div class="k">송금 실패</div><div class="v ' + (map['실패'].length ? 'neg' : '') + '">' + map['실패'].length + '건</div></div></div>' +
      '<div class="tabs" role="tablist">' + ['송금 완료', '예약', '실패', 'PG 입금 예정'].map(function (k) { return '<button role="tab" data-act="st-tab" data-tab="' + k + '" aria-selected="' + (k === tab) + '">' + k + '<span class="c">' + (k === 'PG 입금 예정' ? map[k].length + rq.length : map[k].length) + '</span></button>'; }).join('') + '</div>' + body +
      '<p class="meta mt16">정산 흐름: 회원 카드 결제 → PG사가 결제일 +2일에 운영사 계좌로 입금 → 운영사가 받는 사람 계좌로 거래금액을 송금해요. 송금이 실패하면 이 화면에서 다시 보내요.</p></div>';
    return { title: '송금·정산', nav: 'settlement', html: html };
  });

  /* ── 회원 ── */
  route(/^\/members$/, function (p) {
    var d = C.db(), ym = C.iso().slice(0, 7);
    var html = '<div class="page" data-reset-zone>' + head('회원', { after: '<span class="sub" style="margin-left:8px">' + d.users.length + '곳</span>' }) +
      '<table class="tbl mt24" data-testid="member-table"><thead><tr><th>상호</th><th>사업자등록번호</th><th>가입일</th><th class="r">이번 달 송금액</th><th class="r">초대</th><th>상태</th></tr></thead><tbody>' + d.users.map(function (u) {
        var sent = sum(d.deals.filter(function (x) { return x.uid === u.id && x.transfer && x.transfer.status === '완료' && x.transfer.at.slice(0, 7) === ym; }), function (x) { return x.amount; });
        var inv = d.users.filter(function (o) { return o.invitedBy === u.id; }).length + d.invites.filter(function (i) { return i.uid === u.id && !d.users.some(function (o) { return o.company === i.name; }); }).length;
        return '<tr data-act="member-open" data-id="' + u.id + '" tabindex="0" style="cursor:pointer"><td class="c1"><div class="who">' + av(u.company) + '<span class="nm">' + esc(u.company) + '</span></div></td><td class="mh tnum">' + esc(u.bizNo) + '</td><td class="c3 tnum">' + fd(u.joined) + '</td><td class="r c2 amt">' + won(sent) + '</td><td class="r mh tnum">' + inv + '명</td><td class="c4">' + (u.status === '가입 심사 중' ? '<span class="badge b-wait">가입 심사 중</span>' : '<span class="badge b-done">정상</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    return { title: '회원', nav: 'members', html: html, after: function () { if (p.q.m) A['member-open']({ dataset: { id: p.q.m } }); } };
  });

  /* ── 공지·FAQ 관리 ── */
  var BT = 'notice';
  route(/^\/board$/, function () {
    var b = C.db().board;
    var body = BT === 'notice' ? '<ul class="list" data-testid="board-list">' + b.notices.map(function (n) { return '<li><div class="li">' + icon('megaphone') + '<span class="tx">' + esc(n.title) + (n.isNew ? ' <span class="badge b-new">새 글</span>' : '') + '</span><span class="dt">' + fd(n.date) + '</span><button class="row-ic" data-act="bd-del" data-id="' + n.id + '" aria-label="' + esc(n.title) + ' 내리기">' + icon('trash') + '</button></div></li>'; }).join('') + '</ul>'
      : '<ul class="list" data-testid="board-list">' + b.faq.map(function (f, i) { return '<li><div class="li">' + icon('help') + '<span class="tx"><span class="faq-cat" style="display:inline-block">' + esc(f.cat) + '</span>' + esc(f.q) + '</span><button class="row-ic" data-act="fq-del" data-i="' + i + '" aria-label="질문 내리기">' + icon('trash') + '</button></div></li>'; }).join('') + '</ul>';
    var html = '<div class="page" data-reset-zone>' + head('공지·FAQ 관리', { right: btn(BT === 'notice' ? '새 공지' : '새 질문', { act: 'bd-new', icon: 'plus', cls: 'primary', tid: 'board-new' }) }) +
      '<div class="tabs" role="tablist"><button role="tab" data-act="bd-tab" data-t="notice" aria-selected="' + (BT === 'notice') + '">공지<span class="c">' + b.notices.length + '</span></button><button role="tab" data-act="bd-tab" data-t="faq" aria-selected="' + (BT === 'faq') + '">자주 묻는 질문<span class="c">' + b.faq.length + '</span></button></div>' + body +
      '<p class="meta mt16">게시하면 사용자 서비스의 도움말 메뉴에 바로 보여요.</p></div>';
    return { title: '공지·FAQ 관리', nav: 'board', html: html };
  });

  /* ── 로그인 ── */
  route(/^\/login$/, function () {
    var html = '<div class="auth"><div class="auth-top"><span class="brand" style="padding:0"><span class="brand-mark" aria-hidden="true"><i></i></span><span class="brand-name">카드다리</span><span class="brand-badge">운영</span></span></div>' +
      '<main class="auth-box" data-reset-zone><h1>운영자 로그인</h1><p class="sub">심사·정산 담당자 계정으로 로그인해 주세요.</p><form id="al-form" class="mt24"><label class="field"><span class="lbl">이메일</span><input class="inp" name="email" value="review@carddari.example" data-testid="admin-login-email"></label><label class="field"><span class="lbl">비밀번호</span><input class="inp" type="password" name="pw" value="review2026"></label>' +
      '<button class="btn np primary block lg mt16" type="submit" data-testid="admin-login-submit"><span>로그인</span></button></form><div id="al-otp" hidden><form id="al-otp-form" class="mt24" novalidate><p class="sub">인증 앱에 표시된 6자리 코드를 입력해 주세요. 코드는 30초마다 바뀌어요.</p><label class="field"><span class="lbl">인증 코드</span><input class="inp tnum" id="al-code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="6자리 숫자" value="204816" data-testid="admin-otp" aria-describedby="al-code-err"></label><div class="errmsg" id="al-code-err" role="alert"></div><button class="btn np primary block lg mt16" type="submit" data-testid="admin-otp-submit"><span>확인</span></button></form></div></main>' +
      '<footer class="foot" style="margin-top:auto"><a href="index.html#/terms">이용약관</a><a href="index.html#/privacy">개인정보처리방침</a><a href="index.html#/home" data-testid="footer-user-service">사용자 서비스</a><span class="sep"></span><span>시연용 프로토타입 · 샘플 데이터</span><span>© 카드다리</span></footer></div>';
    return { bare: true, title: '운영자 로그인', html: html, after: function (v) { v.querySelector('#al-form').addEventListener('submit', function (e) { e.preventDefault(); v.querySelector('#al-form').hidden = true; v.querySelector('#al-otp').hidden = false; v.querySelector('h1').textContent = '2단계 인증'; v.querySelector('.auth-box > .sub').textContent = 'review@carddari.example 계정의 본인 확인이에요.'; v.querySelector('#al-code').focus(); }); var code = v.querySelector('#al-code'), cerr = v.querySelector('#al-code-err'); code.addEventListener('input', function () { code.value = code.value.replace(/\D/g, ''); cerr.innerHTML = ''; code.classList.remove('err'); }); v.querySelector('#al-otp-form').addEventListener('submit', function (e) { e.preventDefault(); if (!/^\d{6}$/.test(code.value)) { cerr.innerHTML = icon('alert', 's14') + '인증 코드 6자리를 입력해 주세요'; code.classList.add('err'); return; } C.db().admin.on = true; C.save(); shellOn = false; S.go('#/queue'); C.toast('로그인했어요'); }); } };
  }, false);

  /* ── 렌더 ── */
  function render(keep) {
    C.closePop(); var l = document.getElementById('layer'); if (l) l.innerHTML = '';
    var p = S.parse(), rt = null;
    for (var i = 0; i < routes.length; i++) if (p.path.match(routes[i].re)) { rt = routes[i]; break; }
    if (!rt) { S.go('#/queue'); return; }
    if (rt.auth && !C.db().admin.on) { shellOn = false; S.go('#/login'); return; }
    var out = rt.fn(p), app = document.getElementById('app');
    if (out.bare) { shellOn = false; app.classList.remove('has-side'); app.innerHTML = out.html; }
    else {
      if (!shellOn) { app.innerHTML = shellHtml(); shellOn = true; } app.classList.add('has-side');
      paintSidebar(out.nav); document.getElementById('view').innerHTML = out.html; closeMenu();
    }
    document.title = out.title + ' · 카드다리 운영';
    if (!keep) scrollTo(0, 0);
    if (out.after) out.after(document.getElementById('view') || app);
    C.resetGuard();
  }
  function closeMenu() { var sb = document.getElementById('sb'); if (sb) sb.classList.remove('open'); var s = document.getElementById('sb-scrim'); if (s) s.hidden = true; }
  function pick(t, items, cur, fn) { C.popMenu(t, items.map(function (x) { return { label: x, on: x === cur }; }), function (it) { fn(it.label); render(true); }); }
  function curQ() { return find(S.parse().parts[1]); }
  function decide(approved, reason) {
    var q = curQ(), x = q.x, a = C.db().admin, d = C.db();
    x.reviewLog = x.reviewLog || [];
    x.reviewLog.push({ at: C.iso(), by: a.name, action: approved ? '승인' : '보완 요청', reason: approved ? undefined : reason });
    if (q.kind === 'req') x.status = approved ? '승인됨' : '보완 필요'; else x.status = approved ? '결제 가능' : '보완 필요';
    var text = smsText(q, approved, reason);
    d.notices.push({ uid: x.uid, at: C.iso(), title: approved ? '거래 승인' : '보완 요청', body: text, read: false });
    d.sms.push({ at: C.iso(), to: user(x.uid).phone, text: text });
    C.save();
    RV.done = { id: q.id, approved: approved, text: text }; RV.mode = 'idle';
    render(true);
    var sp = document.querySelector('[data-testid=sms-preview]'); if (sp) sp.scrollIntoView({ block: 'nearest' });
  }
  var A = {
    menu: function () { document.getElementById('sb').classList.add('open'); document.getElementById('sb-scrim').hidden = false; },
    'menu-close': closeMenu,
    logout: function () { C.confirmBox({ title: '로그아웃할까요?', body: '운영자 콘솔에서 나가요.', yes: '로그아웃' }).then(function (ok) { if (!ok) return; C.db().admin.on = false; C.save(); shellOn = false; S.go('#/login'); }); },
    'qf-type': function (t) { pick(t, ['전체', '임대료', '인건비', '물품대금', '결제 요청'], QF.type, function (v) { QF.type = v; }); },
    'qf-ev': function (t) { pick(t, ['전체', '임대차계약서', '근로계약서', '급여명세서', '세금계산서', '거래명세서'], QF.ev, function (v) { QF.ev = v; }); },
    'qf-sort': function (t) { pick(t, ['최근 접수 순', '접수 오래된 순'], QF.sort, function (v) { QF.sort = v; }); },
    'qf-clear': function () { QF.type = '전체'; QF.ev = '전체'; render(true); },
    'rv-page': function (t) { RV.page = Math.max(0, RV.page + +t.dataset.d); render(true); },
    'rv-approve': function (t) { C.busy(t, true, '승인 중…'); C.later(400).then(function () { decide(true); }); },
    'rv-reject': function () { RV.mode = 'reject'; document.getElementById('rv-decision').innerHTML = decision(curQ()); fitSide(); var b = document.querySelector('[data-act=rv-reason]'); if (b) b.focus(); },
    'rv-cancel': function () { RV.mode = 'idle'; RV.reasons = []; document.getElementById('rv-decision').innerHTML = decision(curQ()); fitSide(); },
    'rv-reason': function (t) { var r = t.dataset.r, i = RV.reasons.indexOf(r); if (i >= 0) RV.reasons.splice(i, 1); else RV.reasons.push(r); t.setAttribute('aria-pressed', String(i < 0)); var e = document.getElementById('rv-err'); if (e) e.innerHTML = ''; },
    'rv-reject-send': function (t) {
      var memo = (document.getElementById('rv-memo').value || '').trim();
      if (!RV.reasons.length && !memo) { document.getElementById('rv-err').innerHTML = icon('alert', 's14') + '보완 사유를 고르거나 안내를 적어 주세요'; return; }
      var reason = (RV.reasons.length ? RV.reasons.join(', ') + (memo ? ' — ' : '') : '') + memo;
      C.busy(t, true, '보내는 중…'); C.later(400).then(function () { decide(false, reason); });
    },
    'af-status': function (t) { pick(t, ['전체'].concat(C.STATUS), AF.status, function (v) { AF.status = v; }); },
    'af-member': function (t) { pick(t, ['전체'].concat(C.db().users.map(function (u) { return u.company; })), AF.member, function (v) { AF.member = v; }); },
    'af-clear': function () { AF.status = '전체'; AF.member = '전체'; render(true); },
    'ad-csv': function () { var l = C.db().deals; C.csv('카드다리_전체거래.csv', [['거래 번호', '접수일', '회원', '거래처', '유형', '금액', '상태']].concat(l.map(function (x) { return [x.id, fd(x.createdAt), C.memberName(x), x.counterparty, C.TYPES[x.type], x.amount, x.status]; }))); C.toast('전체 거래 ' + l.length + '건을 내려받았어요'); },
    'st-tab': function (t) { S.go('#/settlement?tab=' + encodeURIComponent(t.dataset.tab)); },
    'st-csv': function () { var l = C.db().deals.filter(function (x) { return x.payment; }); C.csv('카드다리_정산.csv', [['거래 번호', '결제 일시', '회원', '결제 금액', '이용료', '송금 금액', 'PG 입금 예정일', '송금 상태']].concat(l.map(function (x) { return [x.id, fdt(x.payment.at), C.memberName(x), x.payment.total, x.payment.fee, x.amount, pgDate(x.payment.at), x.transfer ? x.transfer.status : '대기']; }))); C.toast('정산 내역 ' + l.length + '건을 내려받았어요'); },
    resend: function (t) {
      var x = C.deal(t.dataset.id);
      C.confirmBox({ title: '다시 송금할까요?', body: esc(x.counterparty) + '님 ' + esc(x.bank) + ' 계좌로 ' + won(x.amount) + '을 다시 보내요. 같은 거래는 한 번만 송금돼요.', yes: '재송금' }).then(function (ok) {
        if (!ok) return;
        C.later(400).then(function () {
          var s = C.iso(); x.transfer = { mode: 'now', at: s, status: '완료', receipt: 'TR-' + s.slice(2, 4) + s.slice(5, 7) + s.slice(8, 10) + '-' + s.slice(11, 13) + s.slice(14, 16) + '77' }; x.status = '송금 완료';
          C.db().notices.push({ uid: x.uid, at: s, title: '송금 완료', body: '[카드다리] 지연됐던 ' + x.counterparty + '님 송금 ' + won(x.amount) + '을 마쳤어요.', read: false });
          C.save(); render(true); C.toast(esc(x.counterparty) + '님께 ' + won(x.amount) + '을 다시 보냈어요 (이체 번호 ' + x.transfer.receipt + ')');
        });
      });
    },
    'member-open': function (t) {
      var d = C.db(), u = d.users.find(function (x) { return x.id === t.dataset.id; }); if (!u) return;
      var deals = d.deals.filter(function (x) { return x.uid === u.id; }).sort(function (a, b) { return b.seq - a.seq; }).slice(0, 5);
      C.openModal('<dl class="dl"><dt>상호</dt><dd>' + esc(u.company) + '</dd><dt>대표자</dt><dd>' + esc(u.name) + '</dd><dt>사업자번호</dt><dd class="tnum">' + esc(u.bizNo) + '</dd><dt>연락처</dt><dd class="tnum">' + esc(u.phone) + '</dd><dt>이메일</dt><dd>' + esc(u.email) + '</dd><dt>가입일</dt><dd class="tnum">' + fd(u.joined) + '</dd></dl>' +
        '<h3 class="sub mt16" style="color:var(--text-2)">최근 거래</h3>' + (deals.length ? '<ul class="list" style="margin-top:4px">' + deals.map(function (x) { return '<li><a class="li" href="#/queue/' + x.id + '"><span class="tx">' + esc(x.counterparty) + ' · ' + won(x.amount) + '</span>' + badge(x.status) + '</a></li>'; }).join('') + '</ul>' : '<p class="meta">거래가 없어요</p>'),
        { title: '회원 정보', drawer: true, foot: u.status === '가입 심사 중' ? '<button class="btn np primary" data-act="member-ok" data-id="' + u.id + '"><span>가입 승인</span></button>' : '<button class="btn np" data-act="close-modal"><span>닫기</span></button>' });
    },
    'member-ok': function (t) { var u = C.db().users.find(function (x) { return x.id === t.dataset.id; }); u.status = ''; C.save(); C.closeModal(); render(true); C.toast(esc(u.company) + ' 가입을 승인했어요. 가입 안내 문자를 보냈어요'); },
    'bd-tab': function (t) { BT = t.dataset.t; render(true); },
    'bd-new': function () {
      if (BT === 'notice') C.openModal('<form id="bd-form" novalidate><label class="field"><span class="lbl">제목</span><input class="inp" name="title" autofocus data-testid="board-title"><div class="errmsg" data-err="title"></div></label><label class="field"><span class="lbl">내용</span><textarea class="inp" name="body" rows="5" data-testid="board-body"></textarea><div class="errmsg" data-err="body"></div></label><button type="button" class="toggle" role="switch" aria-checked="true" data-act="bd-sw"><span class="sw"></span>새 글 표시</button></form>', { title: '새 공지', wide: true, foot: '<button class="btn np" data-act="close-modal"><span>취소</span></button><button class="btn np primary" data-act="bd-save" data-testid="board-save"><span>게시</span></button>' });
      else C.openModal('<form id="bd-form" novalidate><label class="field"><span class="lbl">분류</span><select class="inp" name="cat"><option>거래 등록</option><option>결제</option><option>송금</option><option>포인트</option></select></label><label class="field"><span class="lbl">질문</span><input class="inp" name="title"><div class="errmsg" data-err="title"></div></label><label class="field"><span class="lbl">답변</span><textarea class="inp" name="body" rows="4"></textarea><div class="errmsg" data-err="body"></div></label></form>', { title: '새 질문', wide: true, foot: '<button class="btn np" data-act="close-modal"><span>취소</span></button><button class="btn np primary" data-act="bd-save"><span>게시</span></button>' });
    },
    'bd-sw': function (t) { t.setAttribute('aria-checked', String(t.getAttribute('aria-checked') !== 'true')); },
    'bd-save': function () {
      var f = document.getElementById('bd-form'), ok = true;
      ['title', 'body'].forEach(function (k) { var e = f.querySelector('[data-err=' + k + ']'); if (!f[k].value.trim()) { e.innerHTML = icon('alert', 's14') + (k === 'title' ? '제목을 입력해 주세요' : '내용을 입력해 주세요'); f[k].classList.add('err'); ok = false; } else { e.innerHTML = ''; f[k].classList.remove('err'); } });
      if (!ok) return;
      var b = C.db().board;
      if (BT === 'notice') b.notices.unshift({ id: 'n' + Date.now().toString(36), date: C.iso().slice(0, 10), title: f.title.value.trim(), body: f.body.value.trim(), isNew: document.querySelector('[data-act=bd-sw]').getAttribute('aria-checked') === 'true' });
      else b.faq.unshift({ cat: f.cat.value, q: f.title.value.trim(), a: f.body.value.trim() });
      C.save(); C.closeModal(); render(true); C.toast('게시했어요. 사용자 서비스 도움말에 바로 보여요');
    },
    'bd-del': function (t) { var b = C.db().board, n = b.notices.find(function (x) { return x.id === t.dataset.id; }); C.confirmBox({ title: '공지를 내릴까요?', body: '"' + esc(n.title) + '" 공지를 사용자 화면에서 내려요.', yes: '내리기', danger: true }).then(function (ok) { if (!ok) return; b.notices = b.notices.filter(function (x) { return x !== n; }); C.save(); render(true); C.toast('공지를 내렸어요'); }); },
    'fq-del': function (t) { var b = C.db().board, i = +t.dataset.i; C.confirmBox({ title: '질문을 내릴까요?', body: '"' + esc(b.faq[i].q) + '"를 사용자 화면에서 내려요.', yes: '내리기', danger: true }).then(function (ok) { if (!ok) return; b.faq.splice(i, 1); C.save(); render(true); C.toast('질문을 내렸어요'); }); }
  };
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    if (t && A[t.dataset.act]) { if (t.tagName === 'A') e.preventDefault(); A[t.dataset.act](t, e); return; }
    var tr = e.target.closest('tr[data-href]'); if (tr && !e.target.closest('a,button')) S.go(tr.dataset.href);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var tr = e.target.closest && e.target.closest('tr[data-href],tr[data-act]');
    if (tr && e.target === tr) { e.preventDefault(); if (tr.dataset.href) S.go(tr.dataset.href); else A[tr.dataset.act](tr, e); }
  });
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'aq') return;
    var q = e.target.value.trim(); C.closePop(); if (!q) return;
    var d = C.db();
    var deals = d.deals.filter(function (x) { return (x.id + x.counterparty + C.memberName(x)).indexOf(q) >= 0; }).slice(0, 6);
    var mem = d.users.filter(function (u) { return (u.company + u.bizNo).indexOf(q) >= 0; }).slice(0, 3);
    var p = document.createElement('div'); p.className = 'pop search-pop'; p.id = 'pop';
    p.innerHTML = (!deals.length && !mem.length) ? '<p class="sub" style="padding:10px">"' + esc(q) + '"와 맞는 결과가 없어요</p>' :
      (mem.length ? '<div class="grp">회원</div>' + mem.map(function (u) { return '<a href="#/members?m=' + u.id + '">' + av(u.company) + '<span>' + esc(u.company) + '</span><span class="meta">' + esc(u.bizNo) + '</span></a>'; }).join('') : '') +
      (deals.length ? '<div class="grp">거래</div>' + deals.map(function (x) { return '<a href="#/queue/' + x.id + '">' + av(x.counterparty) + '<span>' + esc(x.counterparty) + ' · ' + won(x.amount) + '</span><span class="meta">' + x.id + '</span></a>'; }).join('') : '');
    e.target.closest('.tb-search').appendChild(p);
  });
  W.addEventListener('hashchange', function () { render(); });
  W.addEventListener('storage', function (e) { if (e.key === C.KEY) { C.reload(); render(true); } });
  document.addEventListener('DOMContentLoaded', function () {
    C.db(); render();
    C.mountReset(function () { localStorage.removeItem(C.KEY); location.hash = '#/queue'; location.reload(); });
  });
})(window);
