/* 사용자(사업자 회원) 서비스 — 틀·홈·목록·혜택·도움말·계정. 거래 등록·상세·결제·결제 요청은 flow.js */
(function (W) {
  'use strict';
  var C = W.CD, S = W.Shell, icon = C.icon, esc = C.esc, won = C.won, num = C.num, fd = C.fd, fdt = C.fdt, badge = C.badge;
  var U = W.UV = { routes: [] };
  function route(re, fn, opt) { U.routes.push({ re: re, fn: fn, opt: opt || {} }); }
  U.route = route;

  var bySeq = function (a, b) { return b.seq - a.seq; };
  U.bySeq = bySeq;
  function sum(list, f) { return list.reduce(function (s, x) { return s + (f ? f(x) : x); }, 0); }
  U.sum = sum;
  function myDeals() { return C.mine(C.db().deals).sort(bySeq); }
  U.myDeals = myDeals;

  /* ── 메뉴 ── */
  var SECTIONS = [
    { key: 'send', label: '보내기', items: [
      { key: 'home', label: '홈', icon: 'home', href: '#/home', tid: 'nav-home' },
      { key: 'tasks', label: '할 일', icon: 'tasks', href: '#/tasks', tid: 'nav-tasks' },
      { div: true },
      { key: 'deals', label: '거래', icon: 'deals', href: '#/deals', tid: 'nav-deals' },
      { key: 'transfers', label: '송금 내역', icon: 'transfers', href: '#/transfers', tid: 'nav-transfers' },
      { key: 'recipients', label: '받는 사람', icon: 'users', href: '#/recipients', tid: 'nav-recipients' },
      { key: 'cards', label: '카드', icon: 'card', href: '#/cards', tid: 'nav-cards' }] },
    { key: 'recv', label: '받기', items: [
      { key: 'requests', label: '결제 요청', icon: 'inbox', href: '#/requests', tid: 'nav-requests' },
      { key: 'received', label: '받은 돈', icon: 'received', href: '#/received', tid: 'nav-received' }] },
    { key: 'perk', label: '혜택', items: [
      { key: 'points', label: '포인트', icon: 'coin', href: '#/points', tid: 'nav-points' },
      { key: 'invite', label: '친구 초대', icon: 'userplus', href: '#/invite', tid: 'nav-invite' }] }
  ];
  var SEC_HOME = { send: '#/home', recv: '#/requests', perk: '#/points' };
  var NAV_SEC = { home: 'send', tasks: 'send', deals: 'send', transfers: 'send', recipients: 'send', cards: 'send', requests: 'recv', received: 'recv', points: 'perk', invite: 'perk' };
  var curSection = 'send';

  function tasks() {
    var d = C.db(), out = [];
    myDeals().forEach(function (x) {
      var tp = C.TYPES[x.type];
      var last = x.reviewLog[x.reviewLog.length - 1];
      if (x.status === '보완 필요') out.push({ icon: 'alert', kind: '보완 요청', text: x.counterparty + ' ' + tp + ' ' + won(x.amount) + ' 거래에 보완 요청이 왔어요 · ' + (last && last.reason ? last.reason.split('.')[0] : '증빙을 다시 올려 주세요'), at: last ? last.at : x.createdAt, href: '#/deals/' + x.id });
      if (x.status === '결제 가능') out.push({ icon: 'card', kind: '결제', text: x.counterparty + ' ' + tp + ' ' + won(x.amount) + ' 거래가 승인됐어요 — 결제할 수 있어요', at: last ? last.at : x.createdAt, href: '#/deals/' + x.id });
      if (x.status === '결제 완료') out.push({ icon: 'transfers', kind: '송금', text: x.counterparty + ' ' + won(x.amount) + ' 결제를 마쳤어요 — 송금을 진행해 주세요', at: x.payment.at, href: '#/deals/' + x.id + '/done' });
      if (x.status === '송금 예약') out.push({ icon: 'clock', kind: '송금', text: fdt(x.transfer.at) + ' 예약 송금 · ' + x.counterparty + ' ' + won(x.amount) + ' — 예정 시각을 확인해 주세요', at: x.payment.at, href: '#/transfers?tab=예약' });
      if (x.status === '송금 완료') out.push({ icon: 'check', kind: '송금', text: x.counterparty + '님께 ' + won(x.amount) + ' 송금을 마쳤어요 · 이체증 ' + x.transfer.receipt, at: x.transfer.at, href: '#/deals/' + x.id + '/receipt', done: true });
    });
    C.mine(d.requests).forEach(function (r) {
      if (r.status === '승인됨' && !r.sentAt) out.push({ icon: 'inbox', kind: '결제 요청', text: r.buyer + ' 결제 요청 ' + won(r.amount) + '이 승인됐어요 — 알림톡을 보내 주세요', at: r.reviewLog.length ? r.reviewLog[r.reviewLog.length - 1].at : r.createdAt, href: '#/requests/' + r.id });
      if (r.paid) out.push({ icon: 'check', kind: '결제 요청', text: r.buyer + '님이 ' + won(r.amount) + '을 결제했어요 · 송금 받음', at: r.paid.at, href: '#/requests/' + r.id, done: true });
    });
    C.mine(d.cards).forEach(function (c) {
      if (c.exp <= '2027.02') out.push({ icon: 'card', kind: '카드', text: c.alias + ' ••' + c.last4 + ' 유효기간이 ' + c.exp + '에 끝나요 — 새 카드를 등록해 주세요', at: '2026-12-15T09:00', href: '#/cards' });
    });
    return out;
  }
  U.tasks = tasks;

  function unread() { return C.mine(C.db().notices).filter(function (n) { return !n.read; }).length; }

  /* ── 틀 ── */
  function shellHtml() {
    var u = C.me();
    var acct = '<div class="side-acct"><img class="avatar-img" src="assets/img/avatar-owner.webp" alt=""><span class="grow">' + esc(u.company + ' ' + u.name) + '</span><button class="btn np" data-act="logout"><span>로그아웃</span></button></div>';
    return '<aside class="sidebar" id="sb" data-testid="sidebar" aria-label="메뉴"></aside>' +
      '<div class="main"><header class="topbar">' +
      '<button class="icon-btn tb-menu" data-act="menu" aria-label="메뉴 열기" aria-expanded="false"><span>' + icon('menu') + '</span></button>' +
      '<a class="tb-brand" href="#/home"><span class="brand-mark" aria-hidden="true"><i></i></span>카드다리</a>' +
      '<label class="tb-search">' + icon('search', 's14') + '<input id="q" type="search" placeholder="거래처·거래 번호 검색" aria-label="거래처·거래 번호 검색" autocomplete="off"></label>' +
      '<div class="tb-right">' +
      '<button class="icon-btn tb-search-m" style="display:none" data-act="msearch" aria-label="검색"><span>' + icon('search') + '</span></button>' +
      '<a class="tb-link" href="#/deals/new"><span>' + icon('deals', 's14') + '<span class="hide-m">거래 등록</span><span class="only-m">등록</span></span></a>' +
      '<button class="icon-btn" data-act="bell" id="bell" aria-label="알림"><span>' + icon('bell') + '</span></button>' +
      '<span class="tb-name" id="tbname">' + esc(u.company + ' ' + u.name) + '</span>' +
      '<a class="icon-btn" href="#/account" aria-label="내 정보"><img class="avatar-img" src="assets/img/avatar-owner.webp" alt=""></a>' +
      '<button class="btn np tb-logout" data-act="logout"><span>' + icon('logout', 's14') + '로그아웃</span></button>' +
      '</div></header><main id="view" class="view"></main>' +
      '<footer class="foot"><a href="#/terms">이용약관</a><a href="#/privacy">개인정보처리방침</a><a href="admin.html#/queue" data-testid="footer-admin">관리자</a><span class="sep"></span><span>시연용 프로토타입 · 샘플 데이터</span><span>© 카드다리</span></footer></div>' +
      '<div id="sb-scrim" class="scrim" data-act="menu-close" hidden></div>' + '<template id="acct-tpl">' + acct + '</template>';
  }
  function paintSidebar(active) {
    var d = C.db();
    var t = tasks().filter(function (x) { return !x.done; }).length;
    SECTIONS[0].items[1].count = t || '';
    var nb = d.board.notices.some(function (n) { return n.isNew; });
    var help = { label: '도움말', items: [
      { key: 'notices', label: '공지사항', icon: 'megaphone', href: '#/notices', isNew: nb, tid: 'nav-notices' },
      { key: 'faq', label: '자주 묻는 질문', icon: 'help', href: '#/faq', tid: 'nav-faq' },
      { key: 'guide', label: '이용 가이드', icon: 'book', href: '#/guide', tid: 'nav-guide' }] };
    var tpl = document.getElementById('acct-tpl');
    document.getElementById('sb').innerHTML = S.sidebar({ brandBadge: '사업자', homeHref: '#/home', sections: SECTIONS, section: curSection, active: active, help: help, acct: tpl ? tpl.innerHTML : '' });
    var n = unread(), b = document.getElementById('bell');
    b.innerHTML = '<span>' + icon('bell') + '</span>' + (n ? '<i class="dot">' + n + '</i>' : '');
    b.setAttribute('aria-label', '알림' + (n ? ' ' + n + '건 안 읽음' : ''));
  }

  /* ── 공용 조각 ── */
  function head(title, o) {
    o = o || {};
    return (o.crumb ? '<nav class="crumb" aria-label="위치">' + o.crumb.map(function (c, i) { return c[1] ? '<a href="' + c[1] + '">' + esc(c[0]) + '</a>' + icon('right', 's14') : '<span>' + esc(c[0]) + '</span>'; }).join('') + '</nav>' : '') +
      '<div class="title-row"><div class="grow"><h1>' + esc(title) + '</h1>' + (o.after || '') + '</div>' + (o.right ? '<div class="row" style="align-items:center">' + o.right + '</div>' : '') + '</div>';
  }
  U.head = head;
  function btn(label, o) {
    o = o || {};
    var attrs = (o.tid ? ' data-testid="' + o.tid + '"' : '') + (o.act ? ' data-act="' + o.act + '"' : '') + (o.disabled ? ' disabled' : '') + (o.attrs || '');
    var inner = '<span>' + (o.icon ? icon(o.icon, 's14') : '') + esc(label) + '</span>';
    var cls = 'btn' + (o.icon ? '' : ' np') + (o.cls ? ' ' + o.cls : '');
    return o.href ? '<a class="' + cls + '" href="' + o.href + '"' + attrs + '>' + inner + '</a>' : '<button type="button" class="' + cls + '"' + attrs + '>' + inner + '</button>';
  }
  U.btn = btn;
  function chip(label, act, on, extra) { return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-act="' + act + '"' + (extra || '') + ' aria-haspopup="menu"><span>' + esc(label) + icon('down', 's14') + '</span></button>'; }
  U.chip = chip;
  function av(name) { return '<span class="av ' + C.tint(name) + '" aria-hidden="true">' + esc(C.initials(name)) + '</span>'; }
  U.av = av;
  function empty(msg, action) { return '<div class="empty">' + icon('search') + '<p>' + esc(msg) + '</p>' + (action || '') + '</div>'; }
  U.empty = empty;
  function cb(attr, label) { return '<label class="cb"><input type="checkbox" ' + attr + ' aria-label="' + esc(label) + '"><i></i></label>'; }
  U.cb = cb;
  function payMethod(x) {
    if (!x.payment) return '<span class="meta">—</span>';
    var p = x.payment;
    if (p.method === 'split') return '카드 ' + p.parts.length + '장 나눠 결제';
    if (p.method === 'app') return esc(p.parts[0].issuer || '앱카드') + ' 앱카드';
    var c = C.card(p.parts[0].cardId);
    return (c ? esc(c.alias) + ' ••' + c.last4 : '사업자 카드') + (p.parts[0].inst ? ' · ' + p.parts[0].inst + '개월' : ' · 일시불');
  }
  U.payMethod = payMethod;
  function dealTable(list, o) {
    o = o || {};
    if (!list.length) return empty(o.emptyMsg || '조건에 맞는 거래가 없어요', o.emptyAction || '');
    return '<table class="tbl" data-testid="deal-table"><thead><tr>' + (o.noChk ? '' : '<th class="chkc">' + cb('data-act="chk-all"', '모두 선택') + '</th>') + '<th>날짜</th><th>거래처</th><th>유형</th><th class="r">금액</th><th>상태</th><th>결제 수단</th></tr></thead><tbody>' +
      list.map(function (x) {
        return '<tr data-testid="deal-row" data-href="#/deals/' + x.id + '" tabindex="0" aria-label="' + esc(x.counterparty + ' ' + won(x.amount) + ' ' + x.status) + '">' +
          (o.noChk ? '' : '<td class="chkc mh">' + cb('data-chk="' + x.id + '"', x.counterparty + ' 선택') + '</td>') +
          '<td class="c3 tnum">' + fd(x.createdAt) + '</td>' +
          '<td class="c1"><div class="who">' + av(x.counterparty) + '<span class="nm" data-testid="deal-counterparty-cell">' + esc(x.counterparty) + '</span></div></td>' +
          '<td class="mh">' + C.TYPES[x.type] + '</td>' +
          '<td class="r c2 amt">' + won(x.amount) + '</td>' +
          '<td class="c4">' + badge(x.status, 'deal-status') + '</td>' +
          '<td class="mh">' + payMethod(x) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  U.dealTable = dealTable;
  function cardFace(c, small) {
    var img = c.face === 'light' ? 'card-face-light' : 'card-face-dark';
    return '<div class="cardface' + (c.face === 'light' ? ' light' : '') + '" style="background-image:url(assets/img/' + img + '.webp)' + (small ? ';width:160px;height:101px' : '') + '" role="img" aria-label="' + esc(c.issuer + ' 카드 끝자리 ' + c.last4) + '"><span class="shade"></span>' +
      '<span class="cf-t">' + (c.status === '정지' ? '정지' : '사용 중') + '</span><span class="cf-r">' + esc(c.issuer) + '</span><span class="cf-chip"></span><span class="cf-n">•••• ' + c.last4 + '</span></div>';
  }
  U.cardFace = cardFace;
  function thumb(c) { return '<span class="thumb' + (c.status === '정지' ? ' off' : '') + '"><img src="assets/img/' + (c.face === 'light' ? 'card-face-light' : 'card-face-dark') + '.webp" alt=""></span>'; }
  U.thumb = thumb;
  function cardMonth(c) {
    var ym = C.iso().slice(0, 7), s = 0;
    C.db().deals.forEach(function (x) { if (x.payment && x.payment.at.slice(0, 7) === ym) x.payment.parts.forEach(function (p) { if (p.cardId === c.id) s += p.amount; }); });
    return s;
  }
  U.cardMonth = cardMonth;

  /* ── 홈 ── */
  route(/^\/(home)?$/, function () {
    var u = C.me(), list = myDeals(), ym = C.iso().slice(0, 7);
    var done = list.filter(function (x) { return x.transfer && x.transfer.status === '완료'; });
    var sentMonth = sum(done.filter(function (x) { return x.transfer.at.slice(0, 7) === ym; }), function (x) { return x.amount; });
    var paid30 = 0, sent30 = 0, now = new Date(), from = new Date(now.getTime() - 29 * 864e5);
    var days = [];
    for (var i = 0; i < 30; i++) { var dd = new Date(from.getTime() + i * 864e5); days.push(C.iso(dd).slice(0, 10)); }
    var series = days.map(function () { return 0; });
    list.forEach(function (x) {
      if (x.payment && x.payment.at.slice(0, 10) >= days[0]) paid30 += x.payment.total;
      if (x.transfer && x.transfer.status === '완료' && x.transfer.at.slice(0, 10) >= days[0]) { sent30 += x.amount; var k = days.indexOf(x.transfer.at.slice(0, 10)); if (k >= 0) series[k] += x.amount; }
    });
    var acc = 0, cum = series.map(function (v) { acc += v; return acc; });
    var max = Math.max(cum[cum.length - 1], 1);
    var pts = cum.map(function (v, i) { return (i / 29 * 100).toFixed(2) + ',' + (92 - v / max * 78).toFixed(2); }).join(' ');
    var used = C.monthUsed(u.id), pct = Math.min(100, used / C.MONTH_LIMIT * 100);
    var groups = ['승인 대기', '보완 필요', '결제 가능', '송금 예약'].map(function (st) {
      var g = list.filter(function (x) { return x.status === st; });
      return { st: st, n: g.length, amt: sum(g, function (x) { return x.amount; }) };
    });
    var gi = { '승인 대기': 'clock', '보완 필요': 'alert', '결제 가능': 'card', '송금 예약': 'cal' };
    var cards = C.mine(C.db().cards), c1 = cards.find(function (c) { return c.isDefault; }) || cards[0];
    var lab = [0, 7, 14, 21, 28].map(function (k) { var s = days[k]; return (+s.slice(5, 7)) + '.' + (+s.slice(8, 10)); });
    var html = '<div class="page" data-reset-zone>' +
      '<div class="title-row"><h1>안녕하세요, ' + esc(u.name) + ' 대표님</h1></div>' +
      '<div class="actions">' + btn('거래 등록', { href: '#/deals/new', cls: 'primary', icon: 'plus', tid: 'action-new-deal' }) +
      '<span class="more-d">' + btn('증빙 올리기', { act: 'home-upload', icon: 'upload' }) + btn('결제하기', { act: 'home-pay', icon: 'card' }) + btn('송금하기', { act: 'home-send', icon: 'transfers' }) + btn('결제 요청', { href: '#/requests/new', icon: 'inbox' }) + '</span>' +
      '<button type="button" class="btn np more-m" data-act="home-more" aria-haspopup="menu"><span>더 보기' + icon('down', 's14') + '</span></button></div>' +
      '<div class="grid2 mt24">' +
      '<section class="card" data-testid="card" aria-labelledby="h-bal"><div class="card-h"><div><h2 id="h-bal">이번 달 송금</h2></div>' +
      '<div class="vtoggle" role="group" aria-label="보기 방식"><button data-act="bal-view" data-v="chart" aria-pressed="true" aria-label="그래프로 보기">' + icon('chart') + '</button><button data-act="bal-view" data-v="table" aria-pressed="false" aria-label="표로 보기">' + icon('table') + '</button></div></div>' +
      '<div class="padx"><div class="bigamt bal-amt">' + num(sentMonth) + '<span class="u">원</span></div>' +
      '<div class="row mt4" style="justify-content:space-between;align-items:center;flex-wrap:wrap;column-gap:16px;row-gap:0"><span class="sub">최근 30일</span><span class="sub tnum"><span class="pos">↗ 결제 ' + won(paid30) + '</span>&nbsp;&nbsp;<span class="neg">↘ 송금 ' + won(sent30) + '</span></span></div></div>' +
      '<div id="bal-chart"><div class="chart-wrap"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="최근 30일 누적 송금 ' + won(sent30) + '"><polyline points="' + pts + '" fill="none" stroke="#5266EB" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg></div>' +
      '<div class="xlab">' + lab.map(function (l) { return '<span>' + l + '</span>'; }).join('') + '</div></div>' +
      '<div id="bal-table" hidden class="padx" style="padding-top:8px;padding-bottom:16px">' + (done.filter(function (x) { return x.transfer.at.slice(0, 10) >= days[0]; }).map(function (x) { return '<div class="row" style="justify-content:space-between;padding:8px 0;border-top:1px solid var(--line)"><span>' + fd(x.transfer.at) + ' · ' + esc(x.counterparty) + '</span><span class="tnum">' + won(x.amount) + '</span></div>'; }).join('') || '<p class="sub">최근 30일 송금이 없어요</p>') + '</div>' +
      '<div class="padx" style="padding-top:4px;padding-bottom:20px"><div class="row" style="justify-content:space-between;flex-wrap:wrap"><span class="sub">월 송금 한도</span><span class="sub tnum">' + won(used) + ' / ' + won(C.MONTH_LIMIT) + '</span></div><div class="bar mt8' + (pct > 85 ? ' warn' : '') + '" role="progressbar" aria-valuenow="' + Math.round(pct) + '" aria-valuemin="0" aria-valuemax="100" aria-label="월 송금 한도 사용률"><i style="width:' + pct.toFixed(1) + '%"></i></div></div>' +
      '</section>' +
      '<section class="card" aria-labelledby="h-prog"><div class="card-h"><h2 id="h-prog">진행 중 거래</h2><a class="plus-btn" href="#/deals/new" aria-label="거래 등록"><span>' + icon('plus', 's14') + '</span></a></div>' +
      '<div class="card-b"><ul class="acct-rows">' + groups.map(function (g) {
        return '<li><a href="#/deals?status=' + encodeURIComponent(g.st) + '"><span class="ci">' + icon(gi[g.st], 's14') + '</span><span class="l">' + g.st + ' <span class="sub">' + g.n + '건</span></span><span class="tnum">' + won(g.amt) + '</span></a></li>';
      }).join('') + '<li><a href="#/deals"><span class="ci" style="background:var(--fill);border:0">' + icon('list', 's14') + '</span><span class="l">거래 전체 보기</span><span class="sub">' + list.length + '건</span></a></li></ul>' +
      '<div class="mt12" style="border-top:1px solid var(--line);padding-top:8px"><a class="text-link" href="#/tasks">' + icon('tasks', 's14') + '할 일 ' + tasks().filter(function (x) { return !x.done; }).length + '건 확인하기</a></div></div></section></div>' +
      (c1 ? '<section class="card row-gap" aria-labelledby="h-card"><div class="row cardrow"><div class="cardstack">' + cardFace(c1) + '</div>' +
        '<div style="flex:1;min-width:220px"><h2 id="h-card">' + esc(c1.alias) + ' ••' + c1.last4 + ' <span class="badge b-info">' + (c1.kind === 'biz' ? '사업자 카드' : '개인 앱카드') + '</span></h2><p class="sub mt4">' + esc(c1.issuer) + ' · 기본 결제 카드 · 간편결제 등록됨</p>' +
        '<p class="sub mt24">이번 달 결제액</p><div style="font-size:19px;line-height:28px;font-weight:600" class="tnum">' + won(cardMonth(c1)) + '</div>' +
        '<div class="bar mt8" aria-hidden="true"><i style="width:' + Math.min(100, cardMonth(c1) / c1.limit * 100).toFixed(1) + '%"></i></div><p class="meta mt4">카드 한도 ' + won(c1.limit) + ' 중 사용</p></div>' +
        '<a class="btn np" href="#/cards"><span>카드 관리</span></a></div></section>' : '') +
      '<section class="card row-gap" aria-labelledby="h-recent"><div class="card-h"><h2 id="h-recent">최근 거래</h2><a class="text-link" href="#/deals">거래 전체 보기' + icon('right', 's14') + '</a></div><div style="padding:4px 8px 8px">' + dealTable(list.slice(0, 5), { noChk: true, emptyMsg: '아직 등록한 거래가 없어요' }) + '</div></section>' +
      '</div>';
    return { title: '홈', nav: 'home', html: html };
  }, { auth: true });

  /* ── 할 일 ── */
  var TF = { done: '미완료', kind: '전체', sort: '오래된 순' };
  route(/^\/tasks$/, function () {
    var all = tasks();
    var list = all.filter(function (t) { return TF.done === '전체' || (TF.done === '완료' ? t.done : !t.done); })
      .filter(function (t) { return TF.kind === '전체' || t.kind === TF.kind; })
      .sort(function (a, b) { return TF.sort === '오래된 순' ? (a.at < b.at ? -1 : 1) : (a.at < b.at ? 1 : -1); });
    var html = '<div class="page" data-reset-zone>' + head('할 일') +
      '<div class="filters">' + chip(TF.done, 'tf-done', TF.done !== '미완료') + chip(TF.kind === '전체' ? '유형' : TF.kind, 'tf-kind', TF.kind !== '전체') +
      '<div class="right">' + '<button type="button" class="chip" data-act="tf-sort" aria-haspopup="menu"><span>' + icon('sort', 's14') + esc(TF.sort) + icon('down', 's14') + '</span></button></div></div>' +
      (list.length ? '<ul class="list" data-testid="task-list">' + list.map(function (t) {
        return '<li data-testid="task-row"><a class="li" href="' + t.href + '">' + icon(t.icon) + '<span class="tx">' + esc(t.text) + '</span><span class="dt">' + fd(t.at) + '</span></a></li>';
      }).join('') + '</ul>' : '<div data-testid="task-list">' + empty('조건에 맞는 할 일이 없어요', btn('필터 지우기', { act: 'tf-clear' })) + '</div>') + '</div>';
    return { title: '할 일', nav: 'tasks', html: html };
  }, { auth: true });

  /* ── 거래 목록 ── */
  var DF = { period: '전체 기간', type: '전체', status: '전체', amount: '전체', q: '' };
  function dealsFiltered() {
    var ym = C.iso().slice(0, 7), prev = '2026-11';
    return myDeals().filter(function (x) {
      if (DF.period === '이번 달' && x.createdAt.slice(0, 7) !== ym) return false;
      if (DF.period === '지난달' && x.createdAt.slice(0, 7) !== prev) return false;
      if (DF.type !== '전체' && C.TYPES[x.type] !== DF.type) return false;
      if (DF.status !== '전체' && x.status !== DF.status) return false;
      if (DF.amount === '100만 원 미만' && x.amount >= 1e6) return false;
      if (DF.amount === '100만~300만 원' && (x.amount < 1e6 || x.amount > 3e6)) return false;
      if (DF.amount === '300만 원 초과' && x.amount <= 3e6) return false;
      if (DF.q && (x.counterparty + x.id).indexOf(DF.q) < 0) return false;
      return true;
    });
  }
  route(/^\/deals$/, function (r) {
    if (r.q.status) { DF.status = r.q.status; }
    if (r.q.q !== undefined) DF.q = r.q.q;
    var all = myDeals(), list = dealsFiltered(), ym = C.iso().slice(0, 7);
    var paidM = sum(all.filter(function (x) { return x.payment && x.payment.at.slice(0, 7) === ym; }), function (x) { return x.payment.total; });
    var sentM = sum(all.filter(function (x) { return x.transfer && x.transfer.status === '완료' && x.transfer.at.slice(0, 7) === ym; }), function (x) { return x.amount; });
    var waitM = sum(all.filter(function (x) { return ['승인 대기', '보완 필요', '결제 가능'].indexOf(x.status) >= 0; }), function (x) { return x.amount; });
    var any = DF.period !== '전체 기간' || DF.type !== '전체' || DF.status !== '전체' || DF.amount !== '전체' || DF.q;
    var html = '<div class="page wide" data-reset-zone>' + head('거래', { right: btn('거래 등록', { href: '#/deals/new', icon: 'plus' }) }) +
      '<div class="filters">' + chip(DF.period === '전체 기간' ? '기간' : DF.period, 'df-period', DF.period !== '전체 기간') + '<span class="vdiv" aria-hidden="true"></span>' +
      chip(DF.type === '전체' ? '유형' : DF.type, 'df-type', DF.type !== '전체') + chip(DF.status === '전체' ? '상태' : DF.status, 'df-status', DF.status !== '전체') + chip(DF.amount === '전체' ? '금액' : DF.amount, 'df-amount', DF.amount !== '전체') +
      '<label class="chip chip-in">' + '<span>' + icon('search', 's14') + '<input id="df-q" value="' + esc(DF.q) + '" placeholder="거래처 검색" aria-label="거래처 검색" style="width:110px"></span></label>' +
      (any ? '<button type="button" class="text-link" data-act="df-clear" style="margin-left:4px">필터 지우기</button>' : '') +
      '<div class="right">' + btn('내려받기', { act: 'df-csv', icon: 'upload', cls: 'ghost' }) + '</div></div>' +
      '<div class="sumband"><div><div class="k">이번 달 결제 금액</div><div class="v">' + won(paidM) + '</div></div><div><div class="k">송금 완료</div><div class="v pos">' + won(sentM) + '</div></div><div><div class="k">처리 대기</div><div class="v">' + won(waitM) + '</div></div></div>' +
      '<div id="sel-bar" class="sub" hidden style="padding:8px 0"></div>' +
      '<div class="mt8">' + dealTable(list, { emptyAction: btn('필터 지우기', { act: 'df-clear' }) }) + '</div></div>';
    return { title: '거래', nav: 'deals', html: html, after: function (v) {
      var q = v.querySelector('#df-q'), t;
      q.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { DF.q = q.value.trim(); U.render(); var n = document.getElementById('df-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); });
    } };
  }, { auth: true });

  /* ── 송금 내역 ── */
  route(/^\/transfers$/, function (r) {
    var tab = r.q.tab || '전체';
    var all = myDeals().filter(function (x) { return x.transfer; }).sort(function (a, b) { return a.transfer.at < b.transfer.at ? 1 : -1; });
    var map = { '전체': all, '예약': all.filter(function (x) { return x.transfer.status === '예약'; }), '완료': all.filter(function (x) { return x.transfer.status === '완료'; }), '실패': all.filter(function (x) { return x.transfer.status === '실패'; }) };
    var list = map[tab] || all;
    var html = '<div class="page" data-reset-zone>' + head('송금 내역', { right: btn('내려받기', { act: 'tr-csv', icon: 'upload' }) }) +
      '<div class="tabs" role="tablist">' + ['전체', '예약', '완료', '실패'].map(function (k) { return '<button role="tab" data-act="tr-tab" data-tab="' + k + '" aria-selected="' + (k === tab) + '">' + k + '<span class="c">' + map[k].length + '</span></button>'; }).join('') + '</div>' +
      (list.length ? '<table class="tbl mt8" data-testid="transfer-table"><thead><tr><th>송금 일시</th><th>받는 사람</th><th>계좌</th><th class="r">금액</th><th>송금자명</th><th>상태</th><th class="r"><span class="sr">동작</span></th></tr></thead><tbody>' + list.map(function (x) {
        var st = { '예약': '송금 예약', '완료': '송금 완료', '실패': '송금 실패' }[x.transfer.status];
        var act = x.transfer.status === '완료' ? '<a class="btn np" href="#/deals/' + x.id + '/receipt" data-testid="receipt-link"><span>이체증</span></a>' : x.transfer.status === '예약' ? '<button type="button" class="btn np" data-act="sched-cancel" data-id="' + x.id + '"><span>예약 취소</span></button>' : '';
        return '<tr data-href="#/deals/' + x.id + '" tabindex="0"><td class="c3 tnum">' + fdt(x.transfer.at) + '</td><td class="c1"><div class="who">' + av(x.counterparty) + '<span class="nm">' + esc(x.counterparty) + '</span></div></td><td class="mh tnum">' + esc(x.bank) + ' ' + C.maskAcct(x.account) + '</td><td class="r c2 amt">' + won(x.amount) + '</td><td class="mh">' + esc(x.sender) + '</td><td class="c4">' + badge(st) + '</td><td class="r c5">' + act + '</td></tr>';
      }).join('') + '</tbody></table>' : empty(tab === '실패' ? '실패한 송금이 없어요' : tab === '예약' ? '예약한 송금이 없어요' : '송금 내역이 없어요', btn('전체 보기', { act: 'tr-tab', attrs: ' data-tab="전체"' }))) + '</div>';
    return { title: '송금 내역', nav: 'transfers', html: html };
  }, { auth: true });

  /* ── 받는 사람 ── */
  var RF = { cat: '전체', q: '' };
  route(/^\/recipients$/, function () {
    var d = C.db(), deals = myDeals();
    var list = C.mine(d.recipients).filter(function (r) { return (RF.cat === '전체' || r.cat === RF.cat) && (!RF.q || r.name.indexOf(RF.q) >= 0); });
    var html = '<div class="page" data-reset-zone>' + head('받는 사람', { after: '<button class="icon-btn filled" data-act="toast" data-msg="받는 사람 목록을 즐겨찾기에 넣었어요" aria-label="즐겨찾기"><span>' + icon('bookmark', 's14') + '</span></button>', right: btn('받는 사람 추가', { act: 'rc-add', icon: 'plus' }) }) +
      '<div class="filters"><div class="seg" role="group" aria-label="분류">' + ['전체', '임대인', '직원', '거래처'].map(function (k) { return '<button type="button" data-act="rc-cat" data-cat="' + k + '" aria-pressed="' + (k === RF.cat) + '"><span>' + k + '</span></button>'; }).join('') + '</div>' +
      '<span class="vdiv" aria-hidden="true"></span><label class="chip chip-in">' + '<span>' + icon('filter', 's14') + '<input id="rc-q" value="' + esc(RF.q) + '" placeholder="이름 검색" aria-label="받는 사람 이름 검색" style="width:96px"></span></label>' +
      '<div class="right">' + btn('내려받기', { act: 'rc-csv', icon: 'upload', cls: 'ghost' }) + '</div></div>' +
      (list.length ? '<table class="tbl mt8 rc" data-testid="recipient-table"><thead><tr><th class="chkc">' + cb('data-act="chk-all"', '모두 선택') + '</th><th>이름</th><th class="r">누적 송금액</th><th>최근 송금일</th><th>계좌 상태</th><th>증빙</th><th class="r"><span class="sr">동작</span></th></tr></thead><tbody>' + list.map(function (r) {
        var mine = deals.filter(function (x) { return x.counterparty === r.name; });
        var paid = sum(mine.filter(function (x) { return x.transfer && x.transfer.status === '완료'; }), function (x) { return x.amount; });
        var last = mine.filter(function (x) { return x.transfer && x.transfer.status === '완료'; }).map(function (x) { return x.transfer.at; }).sort().pop();
        var ev = sum(mine, function (x) { return x.evidence.length; });
        var st = r.check === '확인 완료' ? '<span class="meta">확인 완료</span>' : r.self ? '<span class="badge b-fix">' + esc(r.check) + '</span>' : '<span class="badge b-info">' + esc(r.check) + '</span>';
        return '<tr><td class="chkc mh">' + cb('data-chk="' + r.id + '"', r.name + ' 선택') + '</td><td class="c1"><div class="who">' + av(r.name) + '<span class="nm">' + esc(r.name) + '</span></div><div class="meta only-m">' + esc(r.bank) + ' · ' + esc(r.cat) + '</div></td><td class="r c2 amt">' + (paid ? won(paid) : '<span class="meta">—</span>') + '</td><td class="mh tnum">' + (last ? fd(last) : '<span class="meta">—</span>') + '</td><td class="mh">' + st + '</td><td class="mh tnum">' + (ev ? ev + '건' : '<span class="meta">—</span>') + '</td>' +
          '<td class="r c4 icons" style="white-space:nowrap"><a class="row-ic" href="#/deals?q=' + encodeURIComponent(r.name) + '" aria-label="' + esc(r.name) + ' 거래 내역">' + icon('list') + '</a>' + (r.self ? '<button class="row-ic" data-act="toast" data-err="1" data-msg="본인 계좌로는 송금할 수 없어요 (동일인 거래 차단)" aria-label="다시 보내기 불가">' + icon('lock') + '</button>' : '<a class="row-ic" href="#/deals/new?r=' + r.id + '" aria-label="' + esc(r.name) + '에게 다시 보내기">' + icon('transfers') + '</a>') + '</td></tr>';
      }).join('') + '</tbody></table>' : empty('조건에 맞는 받는 사람이 없어요', btn('필터 지우기', { act: 'rc-clear' }))) + '</div>';
    return { title: '받는 사람', nav: 'recipients', html: html, after: function (v) {
      var q = v.querySelector('#rc-q'), t;
      q.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { RF.q = q.value.trim(); U.render(); var n = document.getElementById('rc-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); });
    } };
  }, { auth: true });

  /* ── 카드 ── */
  var CF = { tab: 'manage', kind: '전체' };
  route(/^\/cards$/, function (r) {
    if (r.q.tab) CF.tab = r.q.tab;
    var u = C.me(), cards = C.mine(C.db().cards).filter(function (c) { return CF.kind === '전체' || (CF.kind === '사업자 카드' ? c.kind === 'biz' : c.kind === 'app'); });
    var body;
    if (CF.tab === 'manage') {
      body = '<div class="filters" style="margin-top:8px">' + '<button type="button" class="btn ghost" data-act="cf-filter" aria-haspopup="menu" style="background-color:var(--fill)"><span>' + icon('filter', 's14') + '필터 추가</span></button><span class="vdiv" aria-hidden="true"></span><span class="sub">' + (CF.kind === '전체' ? '필터 없음' : '종류: ' + CF.kind) + '</span>' + (CF.kind !== '전체' ? '<button class="text-link" data-act="cf-clear">지우기</button>' : '') + '</div>' +
        (cards.length ? '<table class="tbl cards mt8" data-testid="card-table"><thead><tr><th>명의</th><th>카드</th><th>결제 방식</th><th class="r">이번 달 결제액</th><th>종류</th><th>기본 카드</th></tr></thead><tbody>' + cards.map(function (c, i) {
          return '<tr data-act="card-open" data-id="' + c.id + '" tabindex="0" style="cursor:pointer"><td class="mh">' + (i === 0 ? esc(c.holder) + ' <span class="badge b-info">본인</span>' : '') + '</td><td class="c1"><div class="who">' + thumb(c) + '<span class="nm">••' + c.last4 + ' ' + esc(c.alias) + '</span>' + (c.status === '정지' ? '<span class="badge b-wait">정지</span>' : '') + '</div></td><td class="c3">' + (c.kind === 'app' ? '앱카드' : '간편결제') + ' · ' + esc(c.issuer) + '</td><td class="r c2 amt">' + won(cardMonth(c)) + '</td><td class="mh">' + (c.kind === 'biz' ? '사업자' : '개인') + '</td><td class="c4">' + (c.isDefault ? '<span class="badge b-ok">' + icon('check', 's14') + '기본</span>' : '<span class="meta">—</span>') + '</td></tr>';
        }).join('') + '</tbody></table>' : empty('조건에 맞는 카드가 없어요', btn('카드 등록', { act: 'card-add', icon: 'plus' })));
    } else {
      var rec = myDeals().filter(function (x) { return x.recurring; });
      var seen = {}, uniq = rec.filter(function (x) { if (seen[x.counterparty]) return false; seen[x.counterparty] = 1; return true; });
      var used = C.monthUsed(u.id);
      body = '<div class="card mt16"><div class="card-b" style="padding-top:20px"><div class="row" style="justify-content:space-between"><span class="sub">이번 달 송금 한도 사용</span><span class="sub tnum">' + won(used) + ' / ' + won(C.MONTH_LIMIT) + '</span></div><div class="bar mt8"><i style="width:' + Math.min(100, used / C.MONTH_LIMIT * 100).toFixed(1) + '%"></i></div><p class="meta mt4">반복 결제는 월 송금 한도 안에서만 진행돼요. 남은 한도 ' + won(C.MONTH_LIMIT - used) + '</p></div></div>' +
        (uniq.length ? '<table class="tbl mt16"><thead><tr><th>받는 사람</th><th>유형</th><th class="r">매월 금액</th><th>결제일</th><th>다음 결제</th><th>결제 카드</th></tr></thead><tbody>' + uniq.map(function (x) {
          var day = x.recurring.day, next = '2027-01-' + String(day).padStart(2, '0');
          return '<tr data-href="#/deals/' + x.id + '" tabindex="0"><td class="c1"><div class="who">' + av(x.counterparty) + '<span class="nm">' + esc(x.counterparty) + '</span></div></td><td class="mh">' + C.TYPES[x.type] + '</td><td class="r c2 amt">' + won(x.amount) + '</td><td class="mh">매월 ' + day + '일</td><td class="c3 tnum">' + fd(next) + '</td><td class="c4">운영비 카드 ••4021</td></tr>';
        }).join('') + '</tbody></table>' : empty('반복 결제로 등록한 거래가 없어요', btn('반복 거래 등록', { href: '#/deals/new?recurring=1', icon: 'repeat' })));
    }
    var html = '<div class="page" data-reset-zone>' + head('카드', { right: btn('카드 등록', { act: 'card-add', icon: 'plus' }) }) +
      '<div class="tabs" role="tablist"><button role="tab" data-act="cf-tab" data-tab="manage" aria-selected="' + (CF.tab === 'manage') + '">등록 카드</button><button role="tab" data-act="cf-tab" data-tab="recurring" aria-selected="' + (CF.tab === 'recurring') + '">반복 결제</button></div>' + body + '</div>';
    return { title: '카드', nav: 'cards', html: html };
  }, { auth: true });

  /* ── 받은 돈 ── */
  route(/^\/received$/, function () {
    var list = C.mine(C.db().requests).filter(function (r) { return r.paid; }).sort(function (a, b) { return a.paid.at < b.paid.at ? 1 : -1; });
    var ym = C.iso().slice(0, 7), month = list.filter(function (r) { return r.paid.at.slice(0, 7) === ym; });
    var waiting = C.mine(C.db().requests).filter(function (r) { return r.sentAt && !r.paid && r.status === '승인됨'; });
    var html = '<div class="page" data-reset-zone>' + head('받은 돈', { right: btn('결제 요청 만들기', { href: '#/requests/new', icon: 'plus' }) }) +
      '<div class="grid3 mt24">' +
      '<div class="card"><div class="card-b" style="padding-top:20px"><p class="sub">이번 달 받은 금액</p><div class="bigamt mt4">' + num(sum(month, function (r) { return r.amount; })) + '<span class="u">원</span></div></div></div>' +
      '<div class="card"><div class="card-b" style="padding-top:20px"><p class="sub">구매자 결제</p><div class="bigamt mt4">' + month.length + '<span class="u">건</span></div></div></div>' +
      '<div class="card"><div class="card-b" style="padding-top:20px"><p class="sub">결제 기다리는 요청</p><div class="bigamt mt4">' + num(sum(waiting, function (r) { return r.amount; })) + '<span class="u">원</span></div><p class="meta">' + waiting.length + '건 · 알림톡 발송됨</p></div></div></div>' +
      '<h2 class="mt40" style="font-weight:600">정산 내역</h2>' +
      (list.length ? '<table class="tbl mt8"><thead><tr><th>구매자 결제일</th><th>구매자</th><th class="r">요청 금액</th><th class="r">구매자 부담 이용료</th><th>결제 카드</th><th>송금 받은 일시</th><th>상태</th></tr></thead><tbody>' + list.map(function (r) {
        return '<tr data-href="#/requests/' + r.id + '" tabindex="0"><td class="c3 tnum">' + fdt(r.paid.at) + '</td><td class="c1"><div class="who">' + av(r.buyer) + '<span class="nm">' + esc(r.buyer) + '</span></div></td><td class="r c2 amt">' + won(r.amount) + '</td><td class="r mh amt">' + won(r.paid.fee) + '</td><td class="mh">' + esc(r.paid.card) + '</td><td class="mh tnum">' + fdt(r.paid.transferAt) + '</td><td class="c4">' + badge('송금 완료') + '</td></tr>';
      }).join('') + '</tbody></table>' : empty('아직 받은 돈이 없어요')) + '</div>';
    return { title: '받은 돈', nav: 'received', html: html };
  }, { auth: true });

  /* ── 포인트 ── */
  route(/^\/points$/, function () {
    var u = C.me(), hist = C.mine(C.db().points).sort(function (a, b) { return a.at < b.at ? -1 : 1; });
    var bal = 0, rows = hist.map(function (p) { bal += p.amount; return { p: p, bal: bal }; }).reverse();
    var earned = sum(hist.filter(function (p) { return p.amount > 0; }), function (p) { return p.amount; });
    var html = '<div class="page" data-reset-zone>' + head('포인트') +
      '<div class="grid2 mt24"><section class="card" data-testid="points-balance"><div class="card-h"><h2>사용 가능 포인트</h2><span class="badge b-info">1P = 1원</span></div><div class="card-b"><div class="bigamt">' + num(C.pointBalance(u.id)) + '<span class="u">P</span></div><p class="sub mt8">결제할 때 이용료를 포함한 결제 금액에서 바로 빼서 쓸 수 있어요.</p>' +
      '<div class="row mt16">' + btn('결제에 쓰기', { act: 'home-pay', icon: 'card' }) + btn('친구 초대로 더 받기', { href: '#/invite', icon: 'userplus' }) + '</div></div></section>' +
      '<section class="card"><div class="card-h"><h2>적립 기준</h2></div><div class="card-b"><ul class="acct-rows">' +
      '<li><a href="#/points" data-act="toast" data-msg="가입 적립 5,000P는 가입한 날 바로 들어와요"><span class="ci">' + icon('person', 's14') + '</span><span class="l">가입</span><span class="tnum">5,000P</span></a></li>' +
      '<li><a href="#/invite"><span class="ci">' + icon('userplus', 's14') + '</span><span class="l">친구 초대 (두 분 모두)</span><span class="tnum">5,000P</span></a></li>' +
      '<li><a href="#/invite"><span class="ci">' + icon('transfers', 's14') + '</span><span class="l">초대 회원 송금액</span><span class="tnum">0.1%</span></a></li></ul><p class="meta mt8">지금까지 받은 포인트 ' + num(earned) + 'P</p></div></section></div>' +
      '<h2 class="mt40" style="font-weight:600">적립·사용 내역</h2>' +
      (rows.length ? '<table class="tbl mt8" data-testid="points-table"><thead><tr><th>날짜</th><th>내용</th><th>구분</th><th class="r">포인트</th><th class="r">잔액</th></tr></thead><tbody>' + rows.map(function (x) {
        return '<tr><td class="c3 tnum">' + fd(x.p.at) + '</td><td class="c1">' + esc(x.p.desc) + '</td><td class="c4"><span class="badge ' + (x.p.amount > 0 ? 'b-done' : 'b-paid') + '">' + x.p.kind + '</span></td><td class="r c2 amt ' + (x.p.amount > 0 ? 'pos' : '') + '">' + (x.p.amount > 0 ? '+' : '−') + num(Math.abs(x.p.amount)) + 'P</td><td class="r mh amt">' + num(x.bal) + 'P</td></tr>';
      }).join('') + '</tbody></table>' : empty('포인트 내역이 없어요')) + '</div>';
    return { title: '포인트', nav: 'points', html: html };
  }, { auth: true });

  /* ── 친구 초대 ── */
  route(/^\/invite$/, function () {
    var u = C.me(), inv = C.mine(C.db().invites), code = u.invite || ('CD-' + u.id.toUpperCase() + '7Q');
    var html = '<div class="page" data-reset-zone>' + head('친구 초대') +
      '<section class="card mt24"><div class="row" style="padding:24px;gap:40px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:240px"><p class="sub">내 초대 코드</p><div class="bigamt mt4" style="letter-spacing:.04em" data-testid="invite-code">' + esc(code) + '</div>' +
      '<p class="sub mt8">초대한 분과 가입한 분 모두 5,000P를 받아요. 초대한 회원이 송금하면 송금액의 0.1%를 매달 1일에 추가로 적립해 드려요.</p></div>' +
      '<div class="row">' + btn('코드 복사', { act: 'inv-copy', icon: 'copy', attrs: ' data-code="' + esc(code) + '"' }) + btn('공유 링크', { act: 'inv-share', icon: 'share', cls: 'primary', attrs: ' data-code="' + esc(code) + '"' }) + '</div></div></section>' +
      '<h2 class="mt40" style="font-weight:600">초대한 회원 <span class="sub">' + inv.length + '명</span></h2>' +
      (inv.length ? '<table class="tbl mt8" data-testid="invite-table"><thead><tr><th>회원</th><th>가입일</th><th class="r">누적 송금액</th><th class="r">초대 적립</th><th class="r">추가 적립(0.1%)</th></tr></thead><tbody>' + inv.map(function (x) {
        return '<tr><td class="c1"><div class="who">' + av(x.name) + '<span class="nm">' + esc(x.name) + '</span></div></td><td class="c3 tnum">' + fd(x.joined) + '</td><td class="r mh amt">' + won(x.sent) + '</td><td class="r mh amt">' + num(x.bonus) + 'P</td><td class="r c2 amt">' + num(x.extraTotal) + 'P</td></tr>';
      }).join('') + '<tr><td class="c1" style="font-weight:600">합계</td><td class="mh"></td><td class="r mh amt">' + won(sum(inv, function (x) { return x.sent; })) + '</td><td class="r mh amt">' + num(sum(inv, function (x) { return x.bonus; })) + 'P</td><td class="r c2 amt" style="font-weight:600">' + num(sum(inv, function (x) { return x.extraTotal; })) + 'P</td></tr></tbody></table>' : empty('아직 초대한 회원이 없어요')) + '</div>';
    return { title: '친구 초대', nav: 'invite', html: html };
  }, { auth: true });

  /* ── 도움말 ── */
  route(/^\/notices$/, function () {
    var list = C.db().board.notices;
    var html = '<div class="page" data-reset-zone>' + head('공지사항') + '<ul class="list" data-testid="notice-list">' + list.map(function (n) {
      return '<li><a class="li" href="#/notices/' + n.id + '">' + icon('megaphone') + '<span class="tx">' + esc(n.title) + (n.isNew ? ' <span class="badge b-new">새 글</span>' : '') + '</span><span class="dt">' + fd(n.date) + '</span></a></li>';
    }).join('') + '</ul></div>';
    return { title: '공지사항', nav: 'notices', html: html };
  });
  route(/^\/notices\/(.+)$/, function (r) {
    var n = C.db().board.notices.find(function (x) { return x.id === r.parts[1]; });
    if (!n) return { title: '공지사항', nav: 'notices', html: '<div class="page">' + head('공지사항') + empty('삭제됐거나 없는 공지예요', btn('목록으로', { href: '#/notices' })) + '</div>' };
    var html = '<div class="page" data-reset-zone>' + head(n.title, { crumb: [['공지사항', '#/notices'], [fd(n.date)]] }) + '<article class="legal mt24" style="max-width:720px"><p>' + esc(n.body) + '</p></article><div class="mt40">' + btn('목록으로', { href: '#/notices', icon: 'left' }) + '</div></div>';
    return { title: n.title, nav: 'notices', html: html };
  });
  var FQ = { cat: '전체', open: 0 };
  route(/^\/faq$/, function () {
    var list = C.db().board.faq.filter(function (f) { return FQ.cat === '전체' || f.cat === FQ.cat; });
    var html = '<div class="page" data-reset-zone>' + head('자주 묻는 질문') +
      '<div class="filters"><div class="seg" role="group" aria-label="분류">' + ['전체', '거래 등록', '결제', '송금', '포인트'].map(function (k) { return '<button type="button" data-act="fq-cat" data-cat="' + k + '" aria-pressed="' + (k === FQ.cat) + '"><span>' + k + '</span></button>'; }).join('') + '</div></div>' +
      '<ul class="list" data-testid="faq-list">' + list.map(function (f, i) {
        var open = FQ.open === i;
        return '<li><button class="faq-q" data-act="fq-open" data-i="' + i + '" aria-expanded="' + open + '" aria-controls="fa' + i + '"><span class="faq-cat">' + esc(f.cat) + '</span><span>' + esc(f.q) + '</span>' + icon('plus') + '</button><div class="faq-a" id="fa' + i + '"' + (open ? '' : ' hidden') + ' style="padding-left:84px">' + esc(f.a) + '</div></li>';
      }).join('') + '</ul></div>';
    return { title: '자주 묻는 질문', nav: 'faq', html: html };
  });
  route(/^\/guide$/, function () {
    var steps = [
      ['거래 등록', '임대료·인건비·물품대금 중 유형을 고르고, 받는 계좌를 실명 확인한 뒤 증빙(계약서·세금계산서)과 송금자명을 넣어 등록해요.', '#/deals/new', '거래 등록 열기'],
      ['증빙 심사·승인', '카드다리 심사팀이 증빙과 등록 정보를 건별로 대조해요. 결과는 문자로 알려 드리고, 보완이 필요하면 사유를 함께 보내 드려요.', '#/tasks', '할 일 보기'],
      ['카드 결제', '승인된 거래만 결제할 수 있어요. 거래금액에 이용료 3.0%를 더한 금액을 일시불·할부로, 필요하면 여러 카드로 나눠 결제해요.', '#/deals?status=' + encodeURIComponent('결제 가능'), '결제 가능한 거래'],
      ['송금·이체증', '결제가 끝나면 바로 송금하거나 날짜·시각을 정해 예약해요. 송금이 끝나면 이체증을 송금 내역에서 언제든 다시 볼 수 있어요.', '#/transfers', '송금 내역 보기']
    ];
    var html = '<div class="page" data-reset-zone>' + head('이용 가이드') + '<p class="sub mt8">증빙을 올려 승인을 받고, 카드로 결제한 뒤 받는 분께 송금하기까지 4단계예요.</p><ol class="guide" data-testid="guide-steps">' + steps.map(function (s, i) {
      return '<li><span class="n">' + (i + 1) + '</span><div><h2>' + s[0] + '</h2><p class="sub mt4" style="font-size:15px;line-height:24px">' + s[1] + '</p></div>' + btn(s[3], { href: s[2] }) + '</li>';
    }).join('') + '</ol></div>';
    return { title: '이용 가이드', nav: 'guide', html: html };
  });
  function legal(title, nav, secs) {
    return { title: title, nav: nav, html: '<div class="page" data-reset-zone>' + head(title, { after: '<span class="meta" style="margin-left:8px">시행일 2026.11.17</span>' }) +
      '<div class="doc-layout"><ul class="toc" aria-label="목차">' + secs.map(function (s, i) { return '<li><a href="#/' + nav + '?s=' + i + '" data-act="toc" data-i="' + i + '">' + esc(s[0]) + '</a></li>'; }).join('') + '</ul>' +
      '<article class="legal">' + secs.map(function (s, i) { return '<h2 id="sec' + i + '">' + esc(s[0]) + '</h2>' + s[1].map(function (p) { return '<p>' + esc(p) + '</p>'; }).join(''); }).join('') + '</article></div></div>' };
  }
  route(/^\/terms$/, function () {
    return legal('이용약관', 'terms', [
      ['제1조 목적', ['이 약관은 카드다리(이하 "회사")가 제공하는 사업자 카드결제·송금 서비스의 이용 조건과 절차, 회사와 회원의 권리·의무를 정합니다.']],
      ['제2조 정의', ['"거래"란 회원이 임대료·인건비·물품대금 등을 받는 사람에게 지급하기 위해 등록한 건을 말합니다.', '"증빙"이란 임대차계약서·근로계약서·세금계산서·거래명세서 등 거래 사실을 확인할 수 있는 서류를 말합니다.']],
      ['제3조 거래 승인', ['회사는 회원이 등록한 증빙과 거래 정보를 건별로 확인한 뒤 승인 또는 보완 요청을 합니다. 승인된 거래만 결제할 수 있습니다.', '받는 계좌의 예금주 또는 사업자등록번호가 회원과 같은 거래는 등록할 수 없습니다.']],
      ['제4조 이용료', ['서비스 이용료는 거래금액의 3.0%(부가세 포함)이며, 결제 화면에 항목별로 표시합니다.']],
      ['제5조 송금과 정산', ['회사는 카드 결제가 끝난 거래의 거래금액 전액을 받는 사람 계좌로 송금합니다. 회원은 즉시 송금 또는 예약 송금을 선택할 수 있습니다.', '송금이 실패하면 회사는 회원에게 알리고 다시 송금합니다.']],
      ['제6조 포인트', ['포인트는 가입·초대·초대 회원 송금에 따라 적립되며, 결제 금액에서 1포인트당 1원으로 사용할 수 있습니다.']]
    ]);
  });
  route(/^\/privacy$/, function () {
    return legal('개인정보처리방침', 'privacy', [
      ['1. 수집하는 항목', ['사업자등록번호, 상호, 대표자명, 휴대폰 번호, 이메일, 받는 계좌 정보(은행·계좌번호·예금주), 거래 증빙 파일, 카드 정보(결제대행사 빌링키 형태로만 보관).']],
      ['2. 이용 목적', ['회원 가입과 본인 확인, 거래 증빙 심사, 카드 결제와 송금, 결과 문자·알림톡 발송, 분쟁 처리와 법령상 의무 이행.']],
      ['3. 보관 기간', ['거래 기록과 증빙은 전자금융거래법에 따라 5년간 보관합니다. 계좌 실명 확인 결과는 거래 종료 후 1년간 보관합니다.']],
      ['4. 처리 위탁', ['카드 결제: 결제대행사(PG) / 문자·알림톡 발송: 메시지 발송 대행사 / 계좌 실명 확인·이체: 펌뱅킹 대행사.']],
      ['5. 문의', ['개인정보 보호책임자: 카드다리 정보보호팀 (privacy@carddari.example)']]
    ]);
  });

  /* ── 계정 ── */
  route(/^\/account$/, function () {
    var u = C.me();
    var html = '<div class="page" data-reset-zone>' + head('내 정보') +
      '<section class="card mt24" style="max-width:640px"><div class="row" style="padding:24px;align-items:center;gap:16px"><img class="avatar-img" style="width:64px;height:64px" src="assets/img/avatar-owner.webp" alt=""><div><div style="font-weight:600">' + esc(u.company) + '</div><div class="sub">대표 ' + esc(u.name) + ' · 가입 ' + fd(u.joined) + '</div></div></div>' +
      '<form class="card-b" id="acct-form" style="border-top:1px solid var(--line);padding-top:20px">' +
      '<div class="cols2"><label class="field"><span class="lbl">사업자등록번호</span><input class="inp" value="' + esc(u.bizNo) + '" readonly aria-readonly="true"></label><label class="field" style="margin-top:0"><span class="lbl">상호</span><input class="inp" name="company" value="' + esc(u.company) + '"></label></div>' +
      '<div class="cols2 mt16"><label class="field"><span class="lbl">휴대폰</span><input class="inp" name="phone" value="' + esc(u.phone) + '"></label><label class="field" style="margin-top:0"><span class="lbl">이메일</span><input class="inp" name="email" value="' + esc(u.email) + '"></label></div>' +
      '<div class="row mt24" style="justify-content:space-between">' + btn('로그아웃', { act: 'logout', icon: 'logout' }) + '<button class="btn np primary" type="submit"><span>저장</span></button></div></form></section></div>';
    return { title: '내 정보', nav: '', html: html, after: function (v) {
      v.querySelector('#acct-form').addEventListener('submit', function (e) {
        e.preventDefault(); var f = e.target; u.company = f.company.value.trim() || u.company; u.phone = f.phone.value.trim(); u.email = f.email.value.trim(); C.save();
        document.getElementById('tbname').textContent = u.company + ' ' + u.name; C.toast('회원 정보를 저장했어요');
      });
    } };
  }, { auth: true });

  /* ── 로그인·회원가입 ── */
  function authWrap(inner) {
    return '<div class="auth"><div class="auth-top"><a class="brand" href="#/login" style="padding:0"><span class="brand-mark" aria-hidden="true"><i></i></span><span class="brand-name">카드다리</span></a></div>' + inner +
      '<footer class="foot" style="margin-top:auto"><a href="#/terms">이용약관</a><a href="#/privacy">개인정보처리방침</a><a href="admin.html#/queue" data-testid="footer-admin">관리자</a><span class="sep"></span><span>시연용 프로토타입 · 샘플 데이터</span><span>© 카드다리</span></footer></div>';
  }
  route(/^\/login$/, function () {
    var html = authWrap('<main class="auth-box" data-reset-zone><h1>로그인</h1><p class="sub">사업자 회원 계정으로 로그인해 주세요.</p>' +
      '<form id="login-form" class="mt24" novalidate><label class="field"><span class="lbl">이메일</span><input class="inp" name="email" type="email" value="minseo@ongyeol.example" autocomplete="username" data-testid="login-email"></label>' +
      '<label class="field"><span class="lbl">비밀번호</span><input class="inp" name="pw" type="password" value="demo1234" autocomplete="current-password" data-testid="login-password"></label><div class="errmsg" id="login-err"></div>' +
      '<button class="btn np primary block lg mt16" type="submit" data-testid="login-submit"><span>로그인</span></button></form>' +
      '<div class="row mt16" style="justify-content:space-between;align-items:center"><span class="sub">아직 회원이 아니신가요?</span><a class="text-link accent" href="#/signup">사업자 회원가입</a></div></main>');
    return { title: '로그인', bare: true, html: html, after: function (v) {
      v.querySelector('#login-form').addEventListener('submit', function (e) {
        e.preventDefault(); var f = e.target, d = C.db();
        var u = d.users.find(function (x) { return x.email === f.email.value.trim(); });
        var err = document.getElementById('login-err');
        if (!u || f.pw.value.length < 4) { err.innerHTML = icon('alert', 's14') + '이메일 또는 비밀번호가 맞지 않아요'; f.email.classList.add('err'); return; }
        d.session = { uid: u.id }; C.save();
        var ret = sessionStorage.getItem('cd.ret'); sessionStorage.removeItem('cd.ret');
        U.shellOn = false; S.go(ret && ret !== '#/login' ? ret : '#/home');
      });
      v.querySelector('#login-form').addEventListener('input', function (e) { e.target.classList.remove('err'); document.getElementById('login-err').innerHTML = ''; });
    } };
  });
  route(/^\/signup$/, function () {
    var html = authWrap('<main class="auth-box" data-reset-zone style="width:min(520px,calc(100vw - 32px))"><h1>사업자 회원가입</h1><p class="sub">사업자등록번호로 가입하면 5,000P를 바로 드려요.</p>' +
      '<form id="su-form" class="mt24" novalidate>' +
      '<label class="field"><span class="lbl">사업자등록번호</span><input class="inp" name="bizNo" inputmode="numeric" placeholder="000-00-00000" data-testid="su-bizno"><div class="errmsg" data-err="bizNo"></div></label>' +
      '<div class="cols2 mt16"><label class="field"><span class="lbl">상호</span><input class="inp" name="company" data-testid="su-company"><div class="errmsg" data-err="company"></div></label><label class="field" style="margin-top:0"><span class="lbl">대표자명</span><input class="inp" name="name" data-testid="su-name"><div class="errmsg" data-err="name"></div></label></div>' +
      '<label class="field mt16"><span class="lbl">휴대폰 본인인증</span><div class="row"><input class="inp grow" name="phone" inputmode="tel" placeholder="010-0000-0000" data-testid="su-phone"><button type="button" class="btn np" data-act="su-verify" data-testid="su-verify"><span>인증번호 받기</span></button></div><div id="su-ver"></div><div class="errmsg" data-err="phone"></div></label>' +
      '<div class="cols2 mt16"><label class="field"><span class="lbl">이메일</span><input class="inp" name="email" type="email" data-testid="su-email"><div class="errmsg" data-err="email"></div></label><label class="field" style="margin-top:0"><span class="lbl">비밀번호</span><input class="inp" name="pw" type="password" placeholder="8자 이상" data-testid="su-pw"><div class="errmsg" data-err="pw"></div></label></div>' +
      '<label class="field mt16"><span class="lbl">초대 코드 <span class="opt">선택</span></span><input class="inp" name="invite" placeholder="예: ONGYEOL-5K2" data-testid="su-invite"><p class="hint">초대 코드를 넣으면 5,000P를 더 받아요.</p></label>' +
      '<fieldset class="mt16" style="border:1px solid var(--line-2);border-radius:8px;padding:4px 12px;margin-left:0;margin-right:0"><legend class="sr">약관 동의</legend>' +
      '<label class="row" style="align-items:center;gap:4px;font-weight:600">' + '<span class="cb"><input type="checkbox" data-act="su-all" aria-label="전체 동의"><i></i></span>전체 동의</label>' +
      '<label class="row" style="align-items:center;gap:4px;border-top:1px solid var(--line)"><span class="cb"><input type="checkbox" name="t1" class="su-t" aria-label="이용약관 동의(필수)"><i></i></span>이용약관 동의 <span class="opt meta">필수</span></label>' +
      '<label class="row" style="align-items:center;gap:4px"><span class="cb"><input type="checkbox" name="t2" class="su-t" aria-label="개인정보 수집·이용 동의(필수)"><i></i></span>개인정보 수집·이용 동의 <span class="opt meta">필수</span></label>' +
      '<label class="row" style="align-items:center;gap:4px"><span class="cb"><input type="checkbox" name="t3" class="su-t" aria-label="혜택 알림 수신 동의(선택)"><i></i></span>혜택 알림 수신 <span class="opt meta">선택</span></label></fieldset><div class="errmsg" data-err="terms"></div>' +
      '<button class="btn np primary block lg mt16" type="submit" data-testid="su-submit"><span>가입하기</span></button></form>' +
      '<div class="row mt16" style="justify-content:space-between;align-items:center"><span class="sub">이미 회원이신가요?</span><a class="text-link accent" href="#/login">로그인</a></div></main>');
    return { title: '회원가입', bare: true, html: html, after: function (v) {
      var f = v.querySelector('#su-form'), verified = false;
      function setErr(k, m) { var e = f.querySelector('[data-err="' + k + '"]'); if (e) e.innerHTML = m ? icon('alert', 's14') + m : ''; var i = f[k]; if (i && i.classList) i.classList.toggle('err', !!m); }
      f.addEventListener('input', function (e) { if (e.target.name) setErr(e.target.name, ''); if (e.target.classList.contains('su-t')) setErr('terms', ''); });
      v.addEventListener('click', function (e) {
        var t = e.target.closest('[data-act]'); if (!t) return;
        if (t.dataset.act === 'su-verify') {
          if (!/^01\d-?\d{3,4}-?\d{4}$/.test(f.phone.value.trim())) { setErr('phone', '휴대폰 번호를 확인해 주세요'); return; }
          C.busy(t, true, '보내는 중…');
          C.later(600).then(function () { C.busy(t, false); verified = true; document.getElementById('su-ver').innerHTML = '<div class="okmsg">' + icon('shield', 's14') + '본인인증을 마쳤어요</div>'; setErr('phone', ''); });
        }
        if (t.dataset.act === 'su-all') { C.$$('.su-t', f).forEach(function (c) { c.checked = t.checked; }); setErr('terms', ''); }
      });
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var ok = true, d = C.db();
        var biz = f.bizNo.value.replace(/\D/g, '');
        if (biz.length !== 10) { setErr('bizNo', '사업자등록번호 10자리를 입력해 주세요'); ok = false; }
        if (!f.company.value.trim()) { setErr('company', '상호를 입력해 주세요'); ok = false; }
        if (!f.name.value.trim()) { setErr('name', '대표자명을 입력해 주세요'); ok = false; }
        if (!verified) { setErr('phone', '휴대폰 본인인증을 해 주세요'); ok = false; }
        if (!/.+@.+\..+/.test(f.email.value)) { setErr('email', '이메일 형식을 확인해 주세요'); ok = false; }
        if (f.pw.value.length < 8) { setErr('pw', '비밀번호를 8자 이상 입력해 주세요'); ok = false; }
        if (!f.t1.checked || !f.t2.checked) { setErr('terms', '필수 약관에 동의해 주세요'); ok = false; }
        if (!ok) { var fe = f.querySelector('.err'); if (fe) fe.focus(); return; }
        var id = 'u' + (d.users.length + 1) + Date.now().toString(36).slice(-3);
        var u = { id: id, company: f.company.value.trim(), name: f.name.value.trim(), bizNo: biz.replace(/(\d{3})(\d{2})(\d{5})/, '$1-$2-$3'), email: f.email.value.trim(), phone: f.phone.value.trim(), joined: C.iso().slice(0, 10), invite: 'CD-' + id.toUpperCase() };
        d.users.push(u);
        d.points.push({ uid: id, at: C.iso(), desc: '가입 적립', kind: '적립', amount: 5000 });
        var code = f.invite.value.trim().toUpperCase();
        var inviter = code && d.users.find(function (x) { return x.invite === code; });
        if (inviter) { d.points.push({ uid: id, at: C.iso(), desc: '초대 코드 가입 적립 — ' + inviter.company, kind: '적립', amount: 5000 }); d.points.push({ uid: inviter.id, at: C.iso(), desc: '친구 초대 적립 — ' + u.company + ' 가입', kind: '적립', amount: 5000 }); d.invites.push({ uid: inviter.id, name: u.company, joined: u.joined, sent: 0, bonus: 5000, extraTotal: 0 }); }
        d.notices.push({ uid: id, at: C.iso(), title: '가입 완료', body: '[카드다리] ' + u.company + '님, 가입을 환영해요. 가입 포인트 5,000P를 드렸어요.', read: false });
        d.session = { uid: id }; C.save(); U.shellOn = false;
        S.go('#/home'); setTimeout(function () { C.toast('가입을 마쳤어요. 가입 포인트 ' + (inviter ? '10,000P' : '5,000P') + '를 드렸어요'); }, 50);
      });
    } };
  });

  /* ── 렌더 ── */
  function match(p) { for (var i = 0; i < U.routes.length; i++) { var m = p.path.match(U.routes[i].re); if (m) return U.routes[i]; } return null; }
  U.shellOn = false;
  function render() {
    C.closePop();
    var l = document.getElementById('layer'); if (l) l.innerHTML = '';
    var p = S.parse(), rt = match(p);
    if (!rt) { S.go('#/home'); return; }
    if (rt.opt.auth && !C.me()) { sessionStorage.setItem('cd.ret', location.hash); U.shellOn = false; S.go('#/login'); return; }
    var out = rt.fn(p);
    var app = document.getElementById('app');
    var publicDoc = !C.me() && !out.bare;
    if (out.bare || publicDoc) {
      U.shellOn = false; app.classList.remove('has-side');
      app.innerHTML = out.bare ? out.html : '<div class="auth"><div class="auth-top"><a class="brand" href="#/login" style="padding:0"><span class="brand-mark" aria-hidden="true"><i></i></span><span class="brand-name">카드다리</span></a><span style="margin-left:auto">' + btn('로그인', { href: '#/login' }) + '</span></div><div style="background:#fff;flex:1">' + out.html + '</div><footer class="foot"><a href="#/terms">이용약관</a><a href="#/privacy">개인정보처리방침</a><a href="admin.html#/queue" data-testid="footer-admin">관리자</a><span class="sep"></span><span>시연용 프로토타입 · 샘플 데이터</span><span>© 카드다리</span></footer></div>';
    } else {
      if (!U.shellOn) { app.innerHTML = shellHtml(); U.shellOn = true; } app.classList.add('has-side');
      if (NAV_SEC[out.nav]) curSection = NAV_SEC[out.nav];
      paintSidebar(out.nav);
      document.getElementById('view').innerHTML = out.html;
      closeMenu();
    }
    document.title = out.title + ' · 카드다리';
    if (!U.keepScroll) scrollTo(0, 0);
    U.keepScroll = false;
    if (out.after) out.after(document.getElementById('view') || app);
    var h1 = document.querySelector('h1'); if (h1 && U.focusTitle) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    U.focusTitle = true;
    C.resetGuard();
  }
  U.render = function (keep) { U.keepScroll = keep !== false; U.focusTitle = false; render(); };
  function closeMenu() { var sb = document.getElementById('sb'); if (sb) sb.classList.remove('open'); var s = document.getElementById('sb-scrim'); if (s) s.hidden = true; var m = document.querySelector('.tb-menu'); if (m) m.setAttribute('aria-expanded', 'false'); }

  /* ── 공용 동작 ── */
  function pickMenu(t, items, cur, fn) { C.popMenu(t, items.map(function (x) { return { label: x, on: x === cur }; }), function (it) { fn(it.label); U.render(); }); }
  var A = U.actions = {
    menu: function () { var sb = document.getElementById('sb'); sb.classList.add('open'); document.getElementById('sb-scrim').hidden = false; document.querySelector('.tb-menu').setAttribute('aria-expanded', 'true'); var f = sb.querySelector('a,button'); if (f) f.focus(); },
    'menu-close': closeMenu,
    sec: function (t) { curSection = t.dataset.sec; S.go(SEC_HOME[curSection]); },
    logout: function () { C.confirmBox({ title: '로그아웃할까요?', body: '다시 들어오려면 로그인해야 해요.', yes: '로그아웃' }).then(function (ok) { if (!ok) return; C.db().session = null; C.save(); U.shellOn = false; S.go('#/login'); C.toast('로그아웃했어요'); }); },
    toast: function (t) { C.toast(t.dataset.msg, t.dataset.err ? 'err' : ''); },
    bell: function () {
      var list = C.mine(C.db().notices).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
      C.openModal(list.length ? '<ul class="list" data-testid="notice-drawer" style="margin-top:0">' + list.map(function (n) { return '<li style="padding:12px 0"><div class="row" style="justify-content:space-between"><span style="font-weight:600">' + esc(n.title) + (n.read ? '' : ' <span class="badge b-new">새 알림</span>') + '</span><span class="meta tnum">' + fdt(n.at) + '</span></div><div class="sms mt8"><div class="from">문자 · 카드다리</div>' + esc(n.body) + '</div></li>'; }).join('') + '</ul>' : empty('새 알림이 없어요'), { title: '알림', drawer: true });
      list.forEach(function (n) { n.read = true; }); C.save(); paintSidebar(curActive());
    },
    msearch: function () {
      C.openModal('<label class="field"><span class="lbl">거래처·거래 번호</span><input class="inp" id="mq" type="search" autofocus placeholder="예: 그린빌딩, DL-2412"></label><div id="mres" class="mt8"></div>', { title: '검색' });
      var q = document.getElementById('mq'); q.addEventListener('input', function () { document.getElementById('mres').innerHTML = searchHtml(q.value); });
    },
    'home-more': function (t) {
      C.popMenu(t, [{ label: '증빙 올리기', icon: 'upload' }, { label: '결제하기', icon: 'card' }, { label: '송금하기', icon: 'transfers' }, { label: '결제 요청', icon: 'inbox' }], function (it) {
        ({ '증빙 올리기': A['home-upload'], '결제하기': A['home-pay'], '송금하기': A['home-send'], '결제 요청': function () { S.go('#/requests/new'); } })[it.label]();
      });
    },
    'home-upload': function () { var x = myDeals().find(function (d) { return d.status === '보완 필요'; }); if (x) { U.openResubmit = true; S.go('#/deals/' + x.id); } else S.go('#/deals/new'); },
    'home-pay': function () { var x = myDeals().find(function (d) { return d.status === '결제 가능'; }); S.go(x ? '#/deals/' + x.id + '/pay' : '#/deals?status=' + encodeURIComponent('결제 가능')); if (!x) C.toast('결제할 수 있는 거래가 아직 없어요. 승인되면 문자로 알려 드려요'); },
    'home-send': function () { var x = myDeals().find(function (d) { return d.status === '결제 완료'; }); if (x) S.go('#/deals/' + x.id + '/done'); else { S.go('#/transfers'); C.toast('송금할 결제 건이 없어요. 송금 내역을 보여 드릴게요'); } },
    'bal-view': function (t) { var v = t.dataset.v; C.$$('[data-act=bal-view]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); }); document.getElementById('bal-chart').hidden = v !== 'chart'; document.getElementById('bal-table').hidden = v !== 'table'; },
    'tf-done': function (t) { pickMenu(t, ['미완료', '완료', '전체'], TF.done, function (v) { TF.done = v; }); },
    'tf-kind': function (t) { pickMenu(t, ['전체', '보완 요청', '결제', '송금', '결제 요청', '카드'], TF.kind, function (v) { TF.kind = v; }); },
    'tf-sort': function (t) { pickMenu(t, ['오래된 순', '최근 순'], TF.sort, function (v) { TF.sort = v; }); },
    'tf-clear': function () { TF.done = '미완료'; TF.kind = '전체'; U.render(); },
    'df-period': function (t) { pickMenu(t, ['전체 기간', '이번 달', '지난달'], DF.period, function (v) { DF.period = v; }); },
    'df-type': function (t) { pickMenu(t, ['전체', '임대료', '인건비', '물품대금', '기타'], DF.type, function (v) { DF.type = v; }); },
    'df-status': function (t) { pickMenu(t, ['전체'].concat(C.STATUS), DF.status, function (v) { DF.status = v; if (location.hash.indexOf('?') > 0) history.replaceState(null, '', '#/deals'); }); },
    'df-amount': function (t) { pickMenu(t, ['전체', '100만 원 미만', '100만~300만 원', '300만 원 초과'], DF.amount, function (v) { DF.amount = v; }); },
    'df-clear': function () { DF.period = '전체 기간'; DF.type = '전체'; DF.status = '전체'; DF.amount = '전체'; DF.q = ''; history.replaceState(null, '', '#/deals'); U.render(); },
    'df-csv': function () { var l = dealsFiltered(); C.csv('카드다리_거래_' + C.iso().slice(0, 10) + '.csv', [['거래 번호', '날짜', '거래처', '유형', '금액', '상태']].concat(l.map(function (x) { return [x.id, fd(x.createdAt), x.counterparty, C.TYPES[x.type], x.amount, x.status]; }))); C.toast('거래 ' + l.length + '건을 CSV 파일로 내려받았어요'); },
    'tr-tab': function (t) { S.go('#/transfers?tab=' + encodeURIComponent(t.dataset.tab)); },
    'tr-csv': function () { var l = myDeals().filter(function (x) { return x.transfer; }); C.csv('카드다리_송금내역.csv', [['이체 번호', '송금 일시', '받는 사람', '은행', '금액', '송금자명', '상태']].concat(l.map(function (x) { return [x.transfer.receipt || '', fdt(x.transfer.at), x.counterparty, x.bank, x.amount, x.sender, x.transfer.status]; }))); C.toast('송금 내역 ' + l.length + '건을 내려받았어요'); },
    'sched-cancel': function (t) {
      var x = C.deal(t.dataset.id);
      C.confirmBox({ title: '예약 송금을 취소할까요?', body: fdt(x.transfer.at) + '에 ' + esc(x.counterparty) + '님께 보낼 ' + won(x.amount) + ' 송금 예약을 취소해요. 결제는 그대로 남고, 나중에 다시 송금할 수 있어요.', yes: '예약 취소', no: '그대로 두기', danger: true }).then(function (ok) {
        if (!ok) return; x.transfer = null; x.status = '결제 완료'; C.save(); U.render(); C.toast('예약 송금을 취소했어요. 거래 상세에서 다시 송금할 수 있어요');
      });
    },
    'rc-cat': function (t) { RF.cat = t.dataset.cat; U.render(); },
    'rc-clear': function () { RF.cat = '전체'; RF.q = ''; U.render(); },
    'rc-csv': function () { var l = C.mine(C.db().recipients); C.csv('카드다리_받는사람.csv', [['이름', '분류', '은행', '계좌', '계좌 상태']].concat(l.map(function (r) { return [r.name, r.cat, r.bank, r.account, r.check]; }))); C.toast('받는 사람 ' + l.length + '명을 내려받았어요'); },
    'rc-add': function () {
      C.openModal('<form id="rc-form" novalidate><label class="field"><span class="lbl">이름</span><input class="inp" name="name" autofocus placeholder="예: 이가온 (주말 아르바이트)"><div class="errmsg" data-err="name"></div></label>' +
        '<label class="field"><span class="lbl">분류</span><select class="inp" name="cat"><option>거래처</option><option>임대인</option><option>직원</option></select></label>' +
        '<div class="cols3 mt16" style="grid-template-columns:1fr 1.4fr"><label class="field"><span class="lbl">은행</span><select class="inp" name="bank">' + C.BANKS.map(function (b) { return '<option>' + b + '</option>'; }).join('') + '</select></label><label class="field" style="margin-top:0"><span class="lbl">계좌번호</span><input class="inp" name="account" inputmode="numeric"><div class="errmsg" data-err="account"></div></label></div></form>',
        { title: '받는 사람 추가', foot: '<button class="btn np" data-act="close-modal"><span>취소</span></button><button class="btn np primary" data-act="rc-save"><span>실명 확인 후 추가</span></button>' });
    },
    'rc-save': function (t) {
      var f = document.getElementById('rc-form'), ok = true;
      ['name', 'account'].forEach(function (k) { var e = f.querySelector('[data-err=' + k + ']'); if (!f[k].value.trim()) { e.innerHTML = icon('alert', 's14') + (k === 'name' ? '이름을 입력해 주세요' : '계좌번호를 입력해 주세요'); f[k].classList.add('err'); ok = false; } else { e.innerHTML = ''; f[k].classList.remove('err'); } });
      if (!ok) return;
      C.busy(t, true, '실명 확인 중…');
      C.later(600).then(function () {
        var d = C.db(); d.recipients.unshift({ id: 'r' + Date.now().toString(36), uid: C.me().id, name: f.name.value.trim(), cat: f.cat.value, bank: f.bank.value, account: f.account.value.trim(), check: '확인 완료' });
        C.save(); C.closeModal(); RF.cat = '전체'; U.render(); C.toast(esc(f.name.value.trim()) + '님을 받는 사람에 추가했어요. 실명 확인을 마쳤어요');
      });
    },
    'cf-tab': function (t) { CF.tab = t.dataset.tab; history.replaceState(null, '', '#/cards'); U.render(); },
    'cf-filter': function (t) { pickMenu(t, ['전체', '사업자 카드', '개인 앱카드'], CF.kind, function (v) { CF.kind = v; }); },
    'cf-clear': function () { CF.kind = '전체'; U.render(); },
    'card-add': function () {
      C.openModal('<form id="card-form" novalidate><label class="field"><span class="lbl">카드 번호</span><input class="inp" name="no" inputmode="numeric" autofocus placeholder="0000 0000 0000 0000" data-testid="card-no"><div class="errmsg" data-err="no"></div></label>' +
        '<div class="cols2 mt16"><label class="field"><span class="lbl">유효기간</span><input class="inp" name="exp" placeholder="MM/YY" data-testid="card-exp"><div class="errmsg" data-err="exp"></div></label><label class="field" style="margin-top:0"><span class="lbl">별칭</span><input class="inp" name="alias" placeholder="예: 공과금 카드" data-testid="card-alias"></label></div>' +
        '<div class="field mt16"><span class="lbl">카드 종류</span><div class="seg" role="radiogroup"><button type="button" role="radio" data-act="card-kind" data-k="biz" aria-pressed="true"><span>사업자 카드 (간편결제)</span></button><button type="button" role="radio" data-act="card-kind" data-k="app" aria-pressed="false"><span>개인 앱카드</span></button></div></div>' +
        '<button type="button" class="toggle mt8" role="switch" aria-checked="false" data-act="sw"><span class="sw"></span>기본 결제 카드로 쓰기</button>' +
        '<p class="hint">카드 정보는 결제대행사(PG)에 빌링키로 등록되고 카드다리에는 끝 4자리만 남아요.</p></form>',
        { title: '카드 등록', foot: '<button class="btn np" data-act="close-modal"><span>취소</span></button><button class="btn np primary" data-act="card-save" data-testid="card-save"><span>등록</span></button>' });
    },
    'card-kind': function (t) { C.$$('[data-act=card-kind]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); }); },
    sw: function (t) { t.setAttribute('aria-checked', String(t.getAttribute('aria-checked') !== 'true')); },
    'card-save': function (t) {
      var f = document.getElementById('card-form'), no = f.no.value.replace(/\D/g, ''), ok = true;
      var se = function (k, m) { f.querySelector('[data-err=' + k + ']').innerHTML = m ? icon('alert', 's14') + m : ''; f[k].classList.toggle('err', !!m); };
      if (no.length < 15) { se('no', '카드 번호 15~16자리를 입력해 주세요'); ok = false; } else se('no', '');
      if (!/^(0[1-9]|1[0-2])\/?\d{2}$/.test(f.exp.value.trim())) { se('exp', 'MM/YY 형식으로 입력해 주세요'); ok = false; } else se('exp', '');
      if (!ok) return;
      var kind = document.querySelector('[data-act=card-kind][aria-pressed=true]').dataset.k, def = document.querySelector('[data-act=sw]').getAttribute('aria-checked') === 'true';
      C.busy(t, true, 'PG 등록 중…');
      C.later(600).then(function () {
        var d = C.db(), u = C.me();
        if (def) C.mine(d.cards).forEach(function (c) { c.isDefault = false; });
        var e = f.exp.value.replace(/\D/g, '');
        d.cards.push({ id: 'c' + Date.now().toString(36), uid: u.id, last4: no.slice(-4), alias: f.alias.value.trim() || (kind === 'app' ? '개인 앱카드' : '사업자 카드'), issuer: ['신한카드', 'KB국민카드', '삼성카드', '현대카드', '롯데카드', '하나카드', '우리카드', 'BC카드'][+no[5] % 8], kind: kind, holder: u.name, status: '사용 중', isDefault: def || !C.mine(d.cards).length, face: kind === 'app' ? 'light' : 'dark', limit: 5000000, exp: '20' + e.slice(2, 4) + '.' + e.slice(0, 2) });
        C.save(); C.closeModal(); CF.tab = 'manage'; CF.kind = '전체'; if (location.hash.indexOf('#/cards') === 0) U.render(); C.toast('카드 ••' + no.slice(-4) + '를 등록했어요. 이제 간편결제로 쓸 수 있어요');
        if (U.afterCardAdd) { var cb = U.afterCardAdd; U.afterCardAdd = null; cb(); }
      });
    },
    'card-open': function (t) {
      var c = C.card(t.dataset.id);
      C.openModal('<div class="row" style="gap:16px;align-items:center">' + cardFace(c, true) + '<div><div style="font-weight:600">' + esc(c.alias) + ' ••' + c.last4 + '</div><div class="sub">' + esc(c.issuer) + ' · ' + (c.kind === 'biz' ? '사업자 카드' : '개인 앱카드') + '</div><div class="sub">유효기간 ' + c.exp + '</div></div></div>' +
        '<dl class="dl mt16"><dt>상태</dt><dd>' + (c.status === '정지' ? '<span class="badge b-wait">정지</span>' : '사용 중') + '</dd><dt>이번 달 결제액</dt><dd class="tnum">' + won(cardMonth(c)) + '</dd><dt>카드 한도</dt><dd class="tnum">' + won(c.limit) + '</dd></dl>',
        { title: '카드 정보', drawer: true, foot: '<button class="btn np" data-act="card-del" data-id="' + c.id + '"><span>삭제</span></button>' + '<button class="btn np" data-act="card-stop" data-id="' + c.id + '"><span>' + (c.status === '정지' ? '정지 풀기' : '정지') + '</span></button>' + (c.isDefault ? '' : '<button class="btn np primary" data-act="card-def" data-id="' + c.id + '"><span>기본 카드로</span></button>') });
    },
    'card-def': function (t) { C.mine(C.db().cards).forEach(function (c) { c.isDefault = c.id === t.dataset.id; }); C.save(); C.closeModal(); U.render(); C.toast('기본 결제 카드를 바꿨어요'); },
    'card-stop': function (t) { var c = C.card(t.dataset.id); c.status = c.status === '정지' ? '사용 중' : '정지'; C.save(); C.closeModal(); U.render(); C.toast(c.status === '정지' ? '카드를 정지했어요. 결제 화면에 나오지 않아요' : '카드 정지를 풀었어요'); },
    'card-del': function (t) {
      var c = C.card(t.dataset.id);
      C.confirmBox({ title: '카드를 삭제할까요?', body: esc(c.alias) + ' ••' + c.last4 + ' 간편결제 등록을 지워요. 지난 결제 내역은 남아요.', yes: '삭제', danger: true }).then(function (ok) {
        if (!ok) return; var d = C.db(); d.cards = d.cards.filter(function (x) { return x.id !== c.id; }); C.save(); U.render(); C.toast('카드를 삭제했어요');
      });
    },
    'inv-copy': function (t) { var c = t.dataset.code; if (navigator.clipboard) navigator.clipboard.writeText(c).catch(function () {}); C.toast('초대 코드 ' + esc(c) + '를 복사했어요'); },
    'inv-share': function (t) {
      var link = 'https://carddari.example/join?code=' + t.dataset.code;
      C.openModal('<p class="sub">아래 문구가 복사돼요. 메신저나 문자로 보내 주세요.</p><div class="kakao mt12"><div class="kh">카드다리 초대장</div><div class="kb">' + esc(C.me().company) + '님이 카드다리에 초대했어요.\n임대료·인건비·물품대금을 사업자 카드로 결제하고 받는 분께는 현금으로 송금해요.\n가입하면 두 분 모두 5,000P를 받아요.</div><span class="kl btn np block" style="pointer-events:none"><span>' + esc(link) + '</span></span></div>',
        { title: '초대 링크 공유', foot: '<button class="btn np primary" data-act="inv-copy-link" data-link="' + esc(link) + '"><span>링크 복사</span></button>' });
    },
    'inv-copy-link': function (t) { if (navigator.clipboard) navigator.clipboard.writeText(t.dataset.link).catch(function () {}); C.closeModal(); C.toast('초대 링크를 복사했어요'); },
    'fq-cat': function (t) { FQ.cat = t.dataset.cat; FQ.open = -1; U.render(); },
    'fq-open': function (t) { var i = +t.dataset.i, open = t.getAttribute('aria-expanded') === 'true'; t.setAttribute('aria-expanded', String(!open)); document.getElementById('fa' + i).hidden = open; FQ.open = open ? -1 : i; },
    toc: function (t, e) { e.preventDefault(); var s = document.getElementById('sec' + t.dataset.i); if (s) s.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
    'chk-all': function (t) { var tb = t.closest('table'); C.$$('[data-chk]', tb).forEach(function (c) { c.checked = t.checked; c.closest('tr').classList.toggle('sel', t.checked); }); selBar(tb); }
  };
  function selBar(tb) {
    var n = C.$$('[data-chk]:checked', tb).length, bar = document.getElementById('sel-bar');
    if (bar) { bar.hidden = !n; bar.innerHTML = n + '건 선택 · 합계 ' + won(sum(C.$$('[data-chk]:checked', tb).map(function (c) { var x = C.deal(c.dataset.chk); return x ? x.amount : 0; }))); }
  }
  function curActive() { var a = document.querySelector('.nav a[aria-current=page]'); return a ? (a.getAttribute('href') || '').replace('#/', '') : ''; }

  function searchHtml(q) {
    q = (q || '').trim(); if (!q) return '';
    var deals = myDeals().filter(function (x) { return (x.counterparty + ' ' + x.id).indexOf(q) >= 0; }).slice(0, 5);
    var reqs = C.mine(C.db().requests).filter(function (r) { return (r.buyer + ' ' + r.id).indexOf(q) >= 0; }).slice(0, 3);
    if (!deals.length && !reqs.length) return '<p class="sub" style="padding:10px">"' + esc(q) + '"와 맞는 거래가 없어요</p>';
    return (deals.length ? '<div class="grp">거래</div>' + deals.map(function (x) { return '<a href="#/deals/' + x.id + '">' + av(x.counterparty) + '<span>' + esc(x.counterparty) + ' · ' + won(x.amount) + '</span><span class="meta">' + x.id + '</span></a>'; }).join('') : '') +
      (reqs.length ? '<div class="grp">결제 요청</div>' + reqs.map(function (r) { return '<a href="#/requests/' + r.id + '">' + icon('inbox') + '<span>' + esc(r.buyer) + ' · ' + won(r.amount) + '</span><span class="meta">' + r.id + '</span></a>'; }).join('') : '');
  }

  /* 위임 이벤트 */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    if (t && A[t.dataset.act]) { if (t.tagName === 'A' && t.dataset.act !== 'toc') e.preventDefault(); A[t.dataset.act](t, e); return; }
    if (e.target.closest('.cb')) { var c = e.target.closest('.cb').querySelector('input[data-chk]'); if (c && e.target === c) { c.closest('tr').classList.toggle('sel', c.checked); selBar(c.closest('table')); } return; }
    var tr = e.target.closest('tr[data-href]'); if (tr && !e.target.closest('a,button')) S.go(tr.dataset.href);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var tr = e.target.closest && e.target.closest('tr[data-href],tr[data-act]');
    if (tr && e.target === tr) { e.preventDefault(); if (tr.dataset.href) S.go(tr.dataset.href); else A[tr.dataset.act](tr, e); }
  });
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'q') return;
    var q = e.target.value; C.closePop();
    if (!q.trim()) return;
    var p = document.createElement('div'); p.className = 'pop search-pop'; p.id = 'pop'; p.setAttribute('data-testid', 'search-results'); p.innerHTML = searchHtml(q);
    var host = e.target.closest('.tb-search'); host.appendChild(p);
  });
  document.addEventListener('focusout', function (e) { if (e.target.id === 'q') setTimeout(function () { var p = document.getElementById('pop'); if (p && !p.contains(document.activeElement)) C.closePop(); }, 150); });

  W.addEventListener('hashchange', function () { U.focusTitle = true; render(); });
  W.addEventListener('storage', function (e) { if (e.key === C.KEY) { C.reload(); U.render(); } });
  document.addEventListener('DOMContentLoaded', function () {
    C.db();
    U.focusTitle = false;
    render();
    C.mountReset(function () { localStorage.removeItem(C.KEY); location.hash = '#/home'; location.reload(); });
  });
})(window);
