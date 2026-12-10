/* 상담원 화면 index.html */
(function () {
  'use strict';
  var F = App.F, esc = F.esc, S = App.S, I = App.icon;
  var DAY = SEED.DAY, MIN = SEED.MIN;

  /* ---------- 옆 메뉴 ---------- */
  App.sidebarConfig = function () {
    var s = S();
    var unread = s.notices.filter(function (n) { return n.readBy.indexOf(App.me().id) < 0; }).length;
    var callState = s.call ? (s.call.state === 'ringing' ? '수신 중' : '통화 중') : (s.phonePaused ? '수신 멈춤' : '수신 대기');
    var head = [
      { label: '고객 검색', icon: 'search', act: 'open-search', testid: 'open-search' },
      { label: '전화 · ' + callState, icon: 'phone', act: 'phone-menu', testid: 'phone-status' }
    ];
    var recheck = [];
    s.consults.filter(function (c) { return c.recheck; }).sort(function (a, b) { return b.at - a.at; }).forEach(function (c) {
      if (recheck.some(function (x) { return x.cid === c.customerId; })) return;
      var cu = App.cust(c.customerId);
      recheck.push({ cid: c.customerId, label: cu.name + ' · ' + App.model(c.model).name, icon: 'flag', href: '#/customers/' + c.customerId, testid: 'recheck-item', path: '/customers/' + c.customerId });
    });
    var bottom = [{ label: '공지사항', icon: 'megaphone', href: '#/notices', testid: 'nav-notices', count: unread ? '새 글 ' + unread : '', match: function (p) { return p.indexOf('/notices') === 0; } }];
    if (App.isAdmin()) bottom.push({ label: '관리자 화면', icon: 'shield', href: 'admin.html#/', testid: 'nav-admin' });
    return {
      head: head,
      nav: [
        { label: '현황판', icon: 'home', href: '#/', path: '/', testid: 'nav-dashboard' },
        { label: '고객', icon: 'users', href: '#/customers', testid: 'nav-customers', match: function (p) { return p.indexOf('/customers') === 0; } },
        { label: '상담 이력', icon: 'chat', href: '#/consultations', path: '/consultations', testid: 'nav-consultations' },
        { label: 'AS 진행', icon: 'wrench', href: '#/as', testid: 'nav-as', match: function (p) { return p === '/as' || p.indexOf('/as/') === 0; } },
        { label: '통화 기록', icon: 'phone', href: '#/calls', path: '/calls', testid: 'nav-calls' },
        { label: '문자·알림톡', icon: 'message', href: '#/messages', path: '/messages', testid: 'nav-messages' },
        { label: '결제 내역', icon: 'card', href: '#/payments', path: '/payments', testid: 'nav-payments' },
        { label: '입금 내역', icon: 'bank', href: '#/deposits', path: '/deposits', testid: 'nav-deposits' }
      ],
      sections: [{ heading: '재확인 필요 ' + recheck.length + '건', items: recheck.slice(0, 3) }],
      bottom: bottom
    };
  };

  /* ---------- 공통 조각 ---------- */
  function custName(id) { var c = App.cust(id); return c ? c.name : '등록 안 된 번호'; }
  function backLink(href, label) { return '<a class="back-link" data-testid="back-link" href="' + href + '">' + I('chevLeft', 'i16') + esc(label) + '</a>'; }
  function head(title, right, extra) {
    return '<div class="page-head"><div class="grow"><h1>' + esc(title) + '</h1>' + (extra || '') + '</div>' + (right ? '<div class="gap-actions">' + right + '</div>' : '') + '</div>';
  }
  function primary(label, act, extra) { return '<button type="button" class="btn btn-primary" data-testid="primary-action" data-act="' + act + '"' + (extra || '') + '>' + esc(label) + '</button>'; }
  function inRange(t, period) {
    var t0 = App.today0();
    if (period === '오늘') return t >= t0;
    if (period === '최근 7일') return t >= t0 - 6 * DAY;
    if (period === '최근 30일') return t >= t0 - 29 * DAY;
    return true;
  }
  function matchQ(q, c) {
    if (!q) return true;
    if (!c) return false;
    var d = q.replace(/\D/g, '');
    return c.name.indexOf(q) >= 0 || (d.length >= 2 && c.phone.replace(/\D/g, '').indexOf(d) >= 0) || c.id.toLowerCase().indexOf(q.toLowerCase()) >= 0;
  }
  function payOfAs(asId) { return S().payments.filter(function (p) { return p.asId === asId; }).sort(function (a, b) { return b.at - a.at; })[0]; }
  function dirIcon(dir) { return dir === '수신' ? 'phoneIn' : dir === '발신' ? 'phoneOut' : 'phoneMiss'; }
  function onNav() { return App._loggedTick !== App._navTick; }

  /* ================= 현황판 ================= */
  App.route('/', function () {
    var s = S(), t0 = App.today0();
    var ui = App.ui_('dash', { period: '오늘' });
    var todayConsults = s.consults.filter(function (c) { return c.at >= t0; }).length;
    var todayCalls = s.calls.filter(function (c) { return c.at >= t0; });
    var missed = todayCalls.filter(function (c) { return c.dir === '부재중'; }).length;
    var waiting = s.as.filter(function (a) { return a.stage === '접수'; }).sort(function (a, b) { return b.receivedAt - a.receivedAt; });
    var todos = App.todos();
    var P = ui.period;
    var kc = P === '오늘' ? [todayConsults, todayCalls.length, '어제보다', todayConsults - 28, todayCalls.length - 57] : P === '어제' ? [28, 57, '그제보다', -3, 4] : [151, 287, '지난주보다', 12, -9];
    var lbl = P === '오늘' ? '오늘' : P === '어제' ? '어제' : '이번 주';
    var sign = function (n) { return (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n); };
    var html = '<h1>오늘의 상담 현황</h1>' +
      '<div class="row-between mt-8"><h2>' + esc(lbl) + ' 한눈에</h2><div style="width:160px">' + App.select('dash-period', ['오늘', '어제', '이번 주'], P, ' data-change="dash-period" aria-label="기간"') + '</div></div>' +
      '<div class="kpis">' +
      App.kpi(lbl + ' 상담', F.num(kc[0]) + '<small>건</small>', App.badge(sign(kc[3]), kc[3] >= 0 ? 'lime' : 'pink') + '<span>' + kc[2] + '</span>') +
      App.kpi(lbl + ' 통화', F.num(kc[1]) + '<small>통</small>', App.badge(sign(kc[4]), kc[4] >= 0 ? 'lime' : 'pink') + '<span>' + (P === '오늘' ? '부재중 ' + missed + '통' : kc[2]) + '</span>') +
      App.kpi('처리 대기 접수', waiting.length + '<small>건</small>', App.badge('접수 단계', 'zinc') + '<span>수거 전 AS</span>') +
      App.kpi('내가 처리할 일', todos.length + '<small>건</small>', App.badge(todos.length ? '확인 필요' : '없음', todos.length ? 'amber' : 'lime') + '<span>' + esc(App.me().name) + ' 담당</span>') +
      '</div>';
    html += '<h2 class="mt-14">내가 처리할 일</h2>' + App.table({
      cols: [{ h: '구분' }, { h: '할 일' }, { h: '고객' }, { h: '기한' }],
      rows: todos.map(function (t) {
        return { href: t.href, label: t.kind + ' · ' + custName(t.cid), cells: [App.badge(t.kind), esc(t.text), esc(custName(t.cid)), '<span class="muted">' + esc(t.due) + '</span>'],
          card: { title: esc(t.text), meta: esc(custName(t.cid)) + ' · ' + esc(t.due), side: App.badge(t.kind) } };
      }),
      empty: { text: '지금 처리할 일이 없습니다' }
    });
    html += '<div class="row-between mt-14"><h2>현재 들어온 접수</h2></div>' + App.table({
      cols: [{ h: '접수번호' }, { h: '접수 시각' }, { h: '고객' }, { h: '제품군' }, { h: '증상' }, { h: '단계' }],
      rows: waiting.map(function (a) {
        return { href: '#/as/' + a.id, label: a.id + ' 상세', cells: [esc(a.id), '<span class="muted">' + F.dt(a.receivedAt) + '</span>', esc(custName(a.customerId)), esc(App.model(a.model).group), '<span class="ellip" style="display:inline-block;max-width:320px;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom">' + esc(a.symptom) + '</span>', App.stageBadge(a)],
          card: { title: esc(custName(a.customerId)) + ' · ' + esc(App.model(a.model).name), meta: esc(a.id) + ' · ' + F.dt(a.receivedAt), meta2: esc(a.symptom), side: App.stageBadge(a) } };
      }),
      empty: { text: '새로 들어온 접수가 없습니다' }
    });
    return { title: '현황판', html: html };
  });
  App.acts['dash-period'] = function (el) { App.ui.dash.period = el.value; App.refresh(); };

  /* ================= 고객 목록 ================= */
  App.route('/customers', function () {
    var s = S(); App.lastList = { href: '#/customers', label: '고객' };
    var ui = App.ui_('customers', { q: '', sort: '최근 상담 순' });
    var last = {}; var cnt = {};
    s.consults.forEach(function (c) { cnt[c.customerId] = (cnt[c.customerId] || 0) + 1; if (!last[c.customerId] || last[c.customerId] < c.at) last[c.customerId] = c.at; });
    var list = s.customers.filter(function (c) { return matchQ(ui.q.trim(), c); });
    list.sort(function (a, b) {
      if (ui.sort === '이름 순') return a.name.localeCompare(b.name, 'ko');
      if (ui.sort === '등록일 순') return b.since.localeCompare(a.since);
      return (last[b.id] || 0) - (last[a.id] || 0);
    });
    var html = '<div class="page-head"><div class="grow"><h1>고객</h1><div class="toolbar">' + App.searchBox('cust-q', ui.q, '전화번호 일부나 이름으로 검색') +
      App.select('cust-sort', ['최근 상담 순', '이름 순', '등록일 순'], ui.sort, ' data-change="cust-sort" aria-label="정렬"') + '</div></div><div class="gap-actions">' + primary('고객 등록', 'new-customer') + '</div></div>';
    html += '<div class="mt-8">' + App.table({
      cols: [{ h: '이름' }, { h: '전화번호' }, { h: '주소' }, { h: '보유 제품' }, { h: '최근 상담일' }, { h: '상담 수', right: true }],
      rows: list.map(function (c) {
        var dup = App.sameNumber(c).length;
        var dupB = dup > 1 ? ' ' + App.badge('같은 번호 ' + dup + '명', 'amber') : '';
        return { href: '#/customers/' + c.id, label: c.name + ' 고객 화면', cells: ['<span class="strong" style="font-weight:500">' + esc(c.name) + '</span>' + dupB, esc(F.mask(c.phone)), '<span class="muted">' + esc(c.address.split(' ').slice(0, 2).join(' ')) + '</span>', esc(c.products.map(function (p) { return App.model(p.model).name; }).join(', ')), '<span class="muted">' + (last[c.id] ? F.date(last[c.id]) : '—') + '</span>', (cnt[c.id] || 0) + '건'],
          card: { title: esc(c.name) + dupB, meta: esc(F.mask(c.phone)) + ' · ' + esc(c.products.map(function (p) { return App.model(p.model).name; }).join(', ')), meta2: '최근 상담 ' + (last[c.id] ? F.date(last[c.id]) : '—') } };
      }),
      empty: { text: (ui.q ? '"' + ui.q + '"' : '조건') + '에 맞는 고객이 없습니다', action: '<button type="button" class="btn" data-act="cust-clear">검색 지우기</button><button type="button" class="btn" data-act="new-customer">새 고객 등록</button>' }
    }) + '</div>';
    return { title: '고객', html: html };
  });
  var debounce;
  function liveInput(key, field) {
    return function (el) {
      App.ui[key][field] = el.value;
      clearTimeout(debounce);
      debounce = setTimeout(function () {
        var pos = el.selectionStart; App.refresh();
        var n = document.querySelector('[data-input="' + el.getAttribute('data-input') + '"]');
        if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* type=search */ } }
      }, 180);
    };
  }
  App.acts['cust-q'] = liveInput('customers', 'q');
  App.acts['cust-sort'] = function (el) { App.ui.customers.sort = el.value; App.refresh(); };
  App.acts['cust-clear'] = function () { App.ui.customers.q = ''; App.refresh(); };

  /* ================= 고객 통합 화면 ================= */
  App.route('/customers/:id', function (id) {
    var s = S(); var c = App.cust(id);
    if (!c) return { title: '고객 없음', html: backLink('#/customers', '고객') + '<h1 class="mt-8">고객을 찾지 못했습니다</h1><p class="text mt-4">' + esc(id) + ' 고객이 없거나 삭제되었습니다.</p>' };
    if (onNav()) { App._loggedTick = App._navTick; App.logView(c.id, s.call && s.call.customerId === c.id ? '수신 전화 자동 표시' : '고객 통합 화면'); App.save(); }
    var ui = App.ui_('cust-' + id, { tab: '통화', open: null, more: false, reveal: false });
    var consults = s.consults.filter(function (x) { return x.customerId === id; }).sort(function (a, b) { return b.at - a.at; });
    var calls = s.calls.filter(function (x) { return x.customerId === id || (!x.customerId && x.phone === c.phone); }).sort(function (a, b) { return b.at - a.at; });
    var msgs = s.messages.filter(function (x) { return x.customerId === id; }).sort(function (a, b) { return b.at - a.at; });
    var pays = s.payments.filter(function (x) { return x.customerId === id; });
    var asList = s.as.filter(function (a) { return a.customerId === id; }).sort(function (a, b) { return b.receivedAt - a.receivedAt; });
    var dup = App.sameNumber(c);
    var hasRecheck = consults.some(function (x) { return x.recheck; });
    var back = App.lastList || { href: '#/customers', label: '고객' };
    var phoneShown = ui.reveal ? esc(c.phone) : esc(F.mask(c.phone));
    var html = '<div data-testid="customer-page">' + backLink(back.href, back.label);
    html += '<div class="title-row mt-8"><h1>' + esc(c.name) + '</h1>' +
      (dup.length > 1 ? '<button type="button" class="badge-btn" data-act="dup-list" data-id="' + c.id + '" aria-label="같은 번호 고객 ' + dup.length + '명 보기">' + App.badge('같은 번호 ' + dup.length + '명', 'amber') + '</button>' : '') +
      (hasRecheck ? App.badge('재확인 필요', 'amber') : '') + (s.call && s.call.state === 'active' && s.call.customerId === id ? App.badge('통화 중', 'zinc') : '') + '</div>';
    html += '<div class="detail-head"><div class="meta-line">' +
      '<span class="m">' + I('phone', 'i16') + '<span>' + phoneShown + '</span>' + (ui.reveal ? '' : '<button type="button" class="linkish" data-act="reveal-phone" data-id="' + c.id + '">보기</button>') + '</span>' +
      '<span class="m">' + I('idcard', 'i16') + esc(c.id) + '</span><span class="m">' + I('calendar', 'i16') + '등록 ' + esc(c.since) + '</span><span class="m">' + I('chat', 'i16') + '상담 ' + consults.length + '건</span></div>' +
      '<div class="gap-actions"><button type="button" class="btn" data-act="send-message" data-id="' + c.id + '">문자 보내기</button><button type="button" class="btn" data-act="pay-request" data-id="' + c.id + '">결제 요청</button><button type="button" class="btn btn-primary" data-testid="open-consult-form" data-act="consult-form" data-id="' + c.id + '">상담 등록</button></div></div>';

    // 왼쪽: 지난 상담 + 통화·문자·결제
    var shown = ui.more ? consults : consults.slice(0, 5);
    var left = '<div><div><div class="row-between"><h2>지난 상담</h2><span class="text">' + consults.length + '건 · 행을 누르면 메모</span></div>' + App.table({
      cols: [{ h: '일시' }, { h: '구분' }, { h: '제품' }, { h: '증상·문의' }, { h: '상태' }, { h: '담당' }],
      rows: shown.map(function (x) {
        var open = ui.open === x.id;
        var det = open ? '<tr class="detail-row"><td colspan="6" class="consult-detail">' + consultDetail(x) + '</td></tr>' : '';
        return { act: 'toggle-consult', actAttrs: ' data-cid="' + c.id + '" data-id="' + x.id + '" aria-expanded="' + open + '"', label: F.dt(x.at) + ' 상담 메모 ' + (open ? '접기' : '펼치기'), cls: open ? 'selected' : '', attrs: ' data-testid="consult-row" data-id="' + x.id + '"',
          cells: ['<span class="muted">' + F.dt(x.at) + '</span>', App.typeBadge(x.type), esc(x.model || '—'), '<span style="display:inline-block;max-width:200px;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom" data-field="symptom">' + esc(x.symptom) + '</span>', App.badge(x.status) + (x.recheck ? ' ' + App.badge('재확인', 'amber') : ''), esc(App.staff(x.staff).name)],
          cardAttrs: ' data-testid="consult-card"', after: det, cardAfter: open ? '<div class="consult-detail" style="padding:12px 0;border-bottom:1px solid var(--c-line-soft)">' + consultDetail(x, true) + '</div>' : '',
          card: { title: esc(x.type) + (x.model ? ' · ' + esc(x.model) : '') + ' · ' + esc(x.symptom), meta: F.dt(x.at) + ' · ' + esc(App.staff(x.staff).name), side: App.badge(x.status) + (x.recheck ? App.badge('재확인', 'amber') : '') } };
      }),
      empty: { text: '아직 상담 기록이 없습니다', action: '<button type="button" class="btn" data-act="consult-form" data-id="' + c.id + '">상담 등록</button>' }
    }) + (consults.length > 5 ? '<div class="mt-2"><button type="button" class="btn btn-plain" data-act="consult-more" data-id="' + c.id + '">' + (ui.more ? '최근 5건만 보기' : '전체 ' + consults.length + '건 보기') + '</button></div>' : '') + '</div>';
    var tabs = [['통화', calls.length], ['문자', msgs.length], ['결제', pays.length]];
    left += '<div class="mt-10"><div class="tabs" role="tablist" aria-label="통화·문자·결제 내역">' + tabs.map(function (t) {
      return '<button type="button" class="tab" role="tab" id="tab-' + t[0] + '" aria-controls="panel-' + t[0] + '" aria-selected="' + (ui.tab === t[0]) + '" data-act="cust-tab" data-cid="' + c.id + '" data-v="' + t[0] + '">' + t[0] + ' <span class="cnt">' + t[1] + '</span></button>';
    }).join('') + '</div>';
    var panel = function (name, inner) { return '<div role="tabpanel" id="panel-' + name + '" aria-labelledby="tab-' + name + '"' + (ui.tab === name ? '' : ' hidden') + ' style="margin-top:-16px">' + inner + '</div>'; };
    left += panel('통화', App.table({
      cols: [{ h: '시각' }, { h: '구분' }, { h: '통화 시간' }, { h: '담당' }, { h: '녹음', right: true, tdcls: 'act' }],
      rows: calls.slice(0, 6).map(function (x) { return { attrs: ' data-testid="call-row"', cells: ['<span class="muted">' + F.dt(x.at) + '</span>', '<span class="cell-person">' + I(dirIcon(x.dir), 'i16') + esc(x.dir) + '</span>', x.dur ? F.dur(x.dur) : '—', esc(App.staff(x.staff).name), player(x)], card: { title: esc(x.dir) + ' · ' + (x.dur ? F.dur(x.dur) : '—'), meta: F.dt(x.at) + ' · ' + esc(App.staff(x.staff).name), side: player(x) } }; }),
      empty: { text: '통화 기록이 없습니다' } }));
    left += panel('문자', App.table({
      cols: [{ h: '발송 시각' }, { h: '종류' }, { h: '문구' }, { h: '방식' }, { h: '결과' }],
      rows: msgs.slice(0, 6).map(function (x) { return { act: 'msg-detail', actAttrs: ' data-id="' + x.id + '"', label: x.template + ' 내용 보기', attrs: ' data-testid="message-row"', cells: ['<span class="muted">' + F.dt(x.at) + '</span>', esc(x.kind), '<span data-field="template">' + esc(x.template) + '</span>', x.auto ? '자동' : '직접', App.badge(x.result) + (x.reason ? ' <span class="muted small">' + esc(x.reason) + '</span>' : '')], card: { title: esc(x.template) + ' · ' + esc(x.kind), meta: F.dt(x.at) + ' · ' + (x.auto ? '자동' : '직접'), side: App.badge(x.result) } }; }),
      empty: { text: '보낸 문자가 없습니다' } }));
    left += panel('결제', App.table({
      cols: [{ h: '요청 시각' }, { h: 'AS 번호' }, { h: '금액', right: true }, { h: '상태' }, { h: '확인', right: true, tdcls: 'act' }],
      rows: pays.map(function (p) { return { cells: ['<span class="muted">' + F.dt(p.at) + '</span>', esc(p.asId || '—'), F.won(p.amount), App.badge(p.status) + (p.paidAt ? ' <span class="muted small">' + F.time(p.paidAt) + ' 승인</span>' : ''), payAction(p)], card: { title: F.won(p.amount) + ' · ' + esc(p.asId || '기타'), meta: F.dt(p.at), side: App.badge(p.status) + payAction(p) } }; }),
      empty: { text: '결제 내역이 없습니다' } })) + '</div></div>';
    // 오른쪽: 고객 정보 · 진행 중인 AS · 보유 제품
    var right = '<div><h2>고객 정보</h2><hr class="hr mt-4"><dl class="dl tight">' +
      '<dt>전화번호</dt><dd>' + phoneShown + '</dd><dt>주소</dt><dd>' + esc(c.address) + '</dd><dt>등록일</dt><dd>' + esc(c.since) + '</dd>' +
      '<dt>같은 번호</dt><dd>' + (dup.length > 1 ? dup.filter(function (x) { return x.id !== c.id; }).map(function (x) { return '<a class="linkish" style="min-height:24px;margin:-10px 0;padding:10px 0;box-sizing:content-box" href="#/customers/' + x.id + '">' + esc(x.name) + '</a>'; }).join(', ') : '<span class="muted">없음</span>') + '</dd>' +
      '<dt>메모</dt><dd>' + (c.note ? esc(c.note) : '<span class="muted">없음</span>') + '</dd></dl>';
    var openAs = asList.filter(function (a) { return !a.done; });
    right += '<h2 class="mt-10">진행 중인 AS</h2><hr class="hr mt-4"><div>' + (openAs.length ? openAs.map(function (a) {
      var p = payOfAs(a.id);
      return '<div class="as-mini"><div class="t"><a href="#/as/' + a.id + '">' + esc(a.id) + ' · ' + esc(App.model(a.model).name) + '</a>' + App.stageBadge(a) + '</div><div class="pay">' +
        (p ? '수리비 ' + F.won(p.amount) + ' ' + App.badge(p.status) + (p.status === '결제 대기' ? '<button type="button" class="btn" data-act="pay-check" data-id="' + p.id + '">결제 상태 확인</button>' : p.paidAt ? '<span>' + F.time(p.paidAt) + ' 승인 · ' + esc(p.card) + '</span>' : '<button type="button" class="btn" data-act="pay-request" data-id="' + c.id + '" data-as="' + a.id + '">결제 링크 다시 보내기</button>')
          : (a.fee ? '수리비 ' + F.won(a.fee) + ' · 결제 요청 전 <button type="button" class="btn" data-act="pay-request" data-id="' + c.id + '" data-as="' + a.id + '">결제 요청</button>' : '수리비 산정 전')) + '</div></div>';
    }).join('') : '<p class="text" style="padding:12px 0">진행 중인 AS가 없습니다</p>') + '</div>';
    right += '<h2 class="mt-10">보유 제품</h2><hr class="hr mt-4"><ul class="prod-list">' + c.products.map(function (p) {
      var m = App.model(p.model);
      return '<li><img src="' + App.img(m.img) + '" alt="' + esc(m.name) + ' ' + esc(p.model) + '" width="64" height="43"><div><div class="p-name">' + esc(m.name) + ' ' + esc(p.model) + '</div><div class="p-meta">구매 ' + esc(p.bought) + '</div></div></li>';
    }).join('') + '</ul></div>';
    html += '<div class="cols-2-1">' + left + right + '</div></div>';
    return { title: c.name, html: html };
  });
  function consultDetail(x, mobile) {
    var me = App.me();
    return '<div class="cols-2-1" style="margin-top:0;gap:32px"><div><dl class="dl tight"><dt>상담번호</dt><dd>' + esc(x.id) + '</dd><dt>증상·문의</dt><dd>' + esc(x.symptom) + '</dd><dt>처리 방법</dt><dd>' + esc(x.resolution) + '</dd>' +
      (x.asId ? '<dt>AS</dt><dd><a class="linkish" style="min-height:24px;margin:-10px 0;padding:10px 0;box-sizing:content-box" href="#/as/' + x.asId + '">' + esc(x.asId) + '</a></dd>' : '') + '</dl>' +
      '<div class="mt-4"><button type="button" class="switch" role="switch" aria-checked="' + x.recheck + '" data-act="toggle-recheck" data-id="' + x.id + '"><span class="track"></span>재확인 필요</button></div></div>' +
      '<div><div class="h2" style="font-size:14px">메모 ' + x.memos.length + '개</div><ul class="memo-list mt-2">' + (x.memos.length ? x.memos.map(function (m) { return '<li><div>' + esc(m.text) + '</div><div class="mm">' + esc(App.staff(m.by).name) + ' · ' + F.dt(m.at) + '</div></li>'; }).join('') : '<li class="muted">메모가 없습니다</li>') + '</ul>' +
      '<form class="memo-add" data-memo-form="' + x.id + '"' + (mobile ? ' data-m="1"' : '') + '><input class="input" name="memo-text" aria-label="메모 내용" placeholder="' + esc(me.name) + ' 이름으로 메모 추가"><button type="submit" class="btn">메모 추가</button></form></div></div>';
  }
  function payAction(p) {
    if (p.status === '결제 대기') return '<button type="button" class="btn lift" data-act="pay-check" data-id="' + p.id + '">결제 상태 확인</button>';
    if (p.status === '기한 만료') return '<button type="button" class="btn lift" data-act="pay-request" data-id="' + p.customerId + '" data-as="' + (p.asId || '') + '" data-amount="' + p.amount + '">다시 보내기</button>';
    return '<span class="muted">' + esc(p.card || '카드') + '</span>';
  }
  App.acts['toggle-consult'] = function (el) { var ui = App.ui['cust-' + el.getAttribute('data-cid')]; var id = el.getAttribute('data-id'); ui.open = ui.open === id ? null : id; App.refresh(); var b = vis('[data-act=toggle-consult][data-id="' + id + '"]'); if (b) b.focus(); };
  function vis(sel) { return Array.prototype.filter.call(document.querySelectorAll(sel), function (n) { return n.offsetParent !== null; })[0]; }
  App.acts['consult-more'] = function (el) { var ui = App.ui['cust-' + el.getAttribute('data-id')]; ui.more = !ui.more; App.refresh(); };
  App.acts['cust-tab'] = function (el) { App.ui['cust-' + el.getAttribute('data-cid')].tab = el.getAttribute('data-v'); App.refresh(); var t = document.getElementById('tab-' + el.getAttribute('data-v')); if (t) t.focus(); };
  App.acts['reveal-phone'] = function (el) {
    var id = el.getAttribute('data-id'); App.ui['cust-' + id].reveal = true;
    App.logView(id, '고객 통합 화면', '전화번호 전체 보기'); App.save(); App.refresh();
    App.toast('전화번호 전체를 표시했습니다', '열람 기록에 남았습니다');
  };
  App.acts['toggle-recheck'] = function (el) {
    var x = S().consults.filter(function (c) { return c.id === el.getAttribute('data-id'); })[0];
    x.recheck = !x.recheck; App.save(); App.refresh();
    App.toast(x.recheck ? '재확인 필요로 표시했습니다' : '재확인 표시를 해제했습니다', '현황판 내가 처리할 일과 옆 메뉴에 반영됩니다');
  };
  document.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-memo-form]'); if (!f) return;
    e.preventDefault();
    var inp = f.querySelector('[name=memo-text]'); var v = inp.value.trim();
    if (!v) { inp.setAttribute('aria-invalid', 'true'); inp.placeholder = '메모 내용을 입력하세요'; inp.focus(); inp.addEventListener('input', function () { inp.removeAttribute('aria-invalid'); }, { once: true }); return; }
    var x = S().consults.filter(function (c) { return c.id === f.getAttribute('data-memo-form'); })[0];
    x.memos.push({ at: App.stamp(), by: App.me().id, text: v }); App.save(); App.refresh();
    App.toast('메모를 추가했습니다', '메모 ' + x.memos.length + '개');
    var n = vis('[data-memo-form="' + x.id + '"] input'); if (n) n.focus();
  });
  App.acts['dup-list'] = function (el) { dupChooser(App.sameNumber(App.cust(el.getAttribute('data-id'))), null); };
  function dupChooser(list, onPick, title) {
    App.dialog({ title: title || '같은 번호 고객 ' + list.length + '명', desc: esc(F.mask(list[0].phone)) + ' 번호로 등록된 고객입니다. 상담할 고객을 고르세요.',
      body: '<ul class="result-list">' + list.map(function (c) {
        var last = S().consults.filter(function (x) { return x.customerId === c.id; }).sort(function (a, b) { return b.at - a.at; })[0];
        return '<li><button type="button" class="row-link" style="border:0;background:none;padding:0" data-pick="' + c.id + '" aria-label="' + esc(c.name) + ' 선택"></button><div class="rl-main"><b>' + esc(c.name) + '</b> <span class="muted">' + esc(c.id) + '</span><div class="rl-meta">' + esc(c.products.map(function (p) { return App.model(p.model).name + ' ' + p.model; }).join(', ')) + (last ? ' · 최근 상담 ' + F.date(last.at) : '') + '</div></div>' + I('chevRight', 'i16') + '</li>';
      }).join('') + '</ul>',
      actions: '<button type="button" class="btn btn-plain" data-close>닫기</button>',
      onMount: function (h) { h.el.addEventListener('click', function (e) { var b = e.target.closest('[data-pick]'); if (!b) return; h.close(true); if (onPick) onPick(b.getAttribute('data-pick')); else App.go('#/customers/' + b.getAttribute('data-pick')); }); } });
  }

  /* ---------- 상담 등록 ---------- */
  App.acts['consult-form'] = function (el) { consultForm(el.getAttribute('data-id')); };
  function consultForm(cid, presetType) {
    var c = App.cust(cid);
    var prods = c.products.map(function (p) { return [p.model, App.model(p.model).name + ' ' + p.model]; }).concat([['', '보유 제품 아님·해당 없음']]);
    var body = '<form id="consult-f" novalidate><div class="grid2"><div class="field"><label for="cf-type">구분</label>' + App.select('consult-type', [['AS', 'AS'], ['주문', '주문'], ['일반', '일반']], presetType || 'AS', ' id="cf-type"') + '</div>' +
      '<div class="field"><label for="cf-prod">제품 모델</label>' + App.select('product', prods, prods[0][0], ' id="cf-prod"') + '</div></div>' +
      '<div class="field"><label for="cf-sym">증상·문의 내용</label><textarea class="textarea" id="cf-sym" name="symptom" rows="3" placeholder="고객이 말한 증상이나 문의를 적으세요"></textarea></div>' +
      '<div class="grid2 mt-6"><div class="field"><label for="cf-res">처리 방법</label>' + App.select('resolution', ['전화 안내', '방문 수리', '택배 수거', '교환'], '전화 안내', ' id="cf-res"') + '</div>' +
      '<div class="field"><label for="cf-st">진행 상태</label>' + App.select('status', ['접수', '처리 중', '완료'], '완료', ' id="cf-st"') + '</div></div>' +
      '<div class="field"><label for="cf-memo">메모</label><input class="input" id="cf-memo" name="memo" placeholder="다음 상담원이 알아야 할 내용"></div>' +
      '<div class="mt-4"><label class="check"><input type="checkbox" name="recheck"><span class="box">' + App.checkSvg() + '</span><span class="lbl">재확인 필요</span><span class="desc">현황판 내가 처리할 일과 옆 메뉴 재확인 목록에 올라갑니다.</span></label></div>' +
      '<p class="text mt-2" id="cf-auto"></p></form>';
    App.dialog({ title: '상담 등록', desc: esc(c.name) + ' 고객 · ' + esc(F.mask(c.phone)) + (S().call && S().call.customerId === cid ? ' · 통화 중' : ''), body: body, wide: true,
      actions: '<button type="button" class="btn btn-plain" data-close>취소</button><button type="button" class="btn btn-primary" data-testid="save-consult" data-save>저장</button>',
      onMount: function (h) {
        var f = h.el.querySelector('#consult-f');
        var hint = function () {
          var as = f.elements['consult-type'].value === 'AS' && f.elements.resolution.value !== '전화 안내' && f.elements.status.value !== '완료';
          var rule = S().autoSend['접수 안내'];
          h.el.querySelector('#cf-auto').textContent = as ? 'AS 건이 접수 단계로 만들어지고' + (rule.on ? ' 고객에게 접수 안내 알림톡이 자동 발송됩니다.' : ', 접수 안내 자동 발송은 꺼져 있습니다.') : '';
        };
        f.addEventListener('change', function (e) {
          if (e.target.name === 'resolution' && (e.target.value === '방문 수리' || e.target.value === '택배 수거') && f.elements.status.value === '완료') f.elements.status.value = '접수';
          hint();
        });
        hint();
        h.el.querySelector('[data-save]').addEventListener('click', function () {
          var sym = f.elements.symptom;
          if (!sym.value.trim()) return App.fieldError(sym, '증상이나 문의 내용을 입력하세요');
          var r = App.createConsult({ customerId: cid, type: f.elements['consult-type'].value, model: f.elements.product.value, symptom: sym.value.trim(), resolution: f.elements.resolution.value, status: f.elements.status.value, memo: f.elements.memo.value.trim(), recheck: f.elements.recheck.checked });
          h.close(true);
          var ui = App.ui_('cust-' + cid, { tab: '통화', open: null, more: false, reveal: false });
          if (r.msg) ui.tab = '문자';
          if (location.hash !== '#/customers/' + cid) { App._loggedTick = App._navTick + 1; location.hash = '#/customers/' + cid; } else App.refresh();
          App.toast('상담을 저장했습니다', r.as ? r.as.id + ' 접수' + (r.msg ? ' · 접수 안내 알림톡 발송' : '') : r.consult.id);
        });
      } });
  }

  /* ---------- 고객 검색 ---------- */
  App.acts['open-search'] = function () { customerSearch(); };
  function customerSearch(onPick, title) {
    var s = S();
    App.dialog({ title: title || '고객 검색', desc: '전화번호 일부(4자리 이상)나 이름으로 찾습니다.', innerTestid: 'search-dialog',
      body: '<div class="input-group">' + I('search', 'i16') + '<input class="input" type="search" name="q" aria-label="전화번호나 이름" placeholder="예: 0934, 박정훈" autofocus></div><div class="mt-4" id="sr"></div>',
      actions: '<button type="button" class="btn btn-plain" data-close>닫기</button><button type="button" class="btn" data-newc>새 고객 등록</button>',
      onMount: function (h) {
        var inp = h.el.querySelector('[name=q]'), out = h.el.querySelector('#sr');
        var row = function (c) {
          var dup = App.sameNumber(c).length;
          return '<li><button type="button" class="row-link" style="border:0;background:none;padding:0" data-pick="' + c.id + '" aria-label="' + esc(c.name) + ' 열기"></button><div class="rl-main"><b>' + esc(c.name) + '</b> ' + (dup > 1 ? App.badge('같은 번호 ' + dup + '명', 'amber') : '') + '<div class="rl-meta">' + esc(F.mask(c.phone)) + ' · ' + esc(c.products.map(function (p) { return App.model(p.model).name; }).join(', ')) + '</div></div>' + I('chevRight', 'i16') + '</li>';
        };
        var draw = function () {
          var q = inp.value.trim();
          if (!q) { out.innerHTML = '<div class="text">최근 본 고객</div><ul class="result-list mt-2">' + s.recent.map(App.cust).filter(Boolean).slice(0, 3).map(row).join('') + '</ul>'; return; }
          var list = s.customers.filter(function (c) { return matchQ(q, c); });
          out.innerHTML = list.length ? '<div class="text">검색 결과 ' + list.length + '명</div><ul class="result-list mt-2">' + list.slice(0, 6).map(row).join('') + '</ul>'
            : '<div class="empty" style="padding:16px 0"><div>' + esc(q) + ' 로 등록된 고객이 없습니다</div><div class="gap-actions"><button type="button" class="btn" data-newc>새 고객 등록</button></div></div>';
        };
        inp.addEventListener('input', draw); draw();
        h.el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-pick]');
          if (b) { h.close(true); if (onPick) onPick(b.getAttribute('data-pick')); else App.go('#/customers/' + b.getAttribute('data-pick')); return; }
          if (e.target.closest('[data-newc]')) { var q = inp.value.trim(); h.close(true); newCustomer(/\d{4,}/.test(q) ? q : '', /\d/.test(q) ? '' : q, onPick); }
        });
      } });
  }
  App.acts['new-customer'] = function () { newCustomer('', ''); };
  function normPhone(v) { var d = v.replace(/\D/g, ''); if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7); if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6); return v.trim(); }
  function newCustomer(phone, name, onDone) {
    var opts = [['', '나중에 등록']].concat(Object.keys(SEED.MODELS).map(function (k) { return [k, SEED.MODELS[k].name + ' ' + k]; }));
    App.dialog({ title: '새 고객 등록', desc: '전화번호는 010-0000-0000 형식으로 정리해 저장합니다.',
      body: '<form novalidate id="nc-f"><div class="field"><label for="nc-name">이름</label><input class="input" id="nc-name" name="name" value="' + esc(name) + '"></div>' +
        '<div class="field"><label for="nc-phone">전화번호</label><input class="input" id="nc-phone" name="phone" inputmode="tel" value="' + esc(phone) + '"></div>' +
        '<div class="field"><label for="nc-addr">주소</label><input class="input" id="nc-addr" name="addr"></div>' +
        '<div class="field"><label for="nc-prod">보유 제품</label>' + App.select('nc-product', opts, '', ' id="nc-prod"') + '</div></form>',
      actions: '<button type="button" class="btn btn-plain" data-close>취소</button><button type="button" class="btn btn-primary" data-save>등록</button>',
      onMount: function (h) {
        h.el.querySelector('[data-save]').addEventListener('click', function () {
          var f = h.el.querySelector('#nc-f');
          if (!f.elements.name.value.trim()) return App.fieldError(f.elements.name, '이름을 입력하세요');
          var ph = normPhone(f.elements.phone.value);
          if (!/^0\d{1,2}-\d{3,4}-\d{4}$/.test(ph)) return App.fieldError(f.elements.phone, '전화번호를 확인하세요(숫자 10~11자리)');
          var s = S(); var id = 'C-' + (s.nextIds.customer++);
          var c = { id: id, name: f.elements.name.value.trim(), phone: ph, address: f.elements.addr.value.trim() || '주소 미입력', since: F.date(App.stamp()), products: f.elements['nc-product'].value ? [{ model: f.elements['nc-product'].value, bought: '확인 전' }] : [], note: '' };
          s.customers.unshift(c);
          if (s.call && s.call.phone === ph) s.call.customerId = id;
          App.save(); h.close(true);
          var dup = App.sameNumber(c).length;
          App.toast('고객을 등록했습니다', c.name + ' · ' + id + (dup > 1 ? ' · 같은 번호 ' + dup + '명' : ''));
          if (onDone) onDone(id); else App.go('#/customers/' + id);
        });
      } });
  }

  /* ---------- 문자 보내기 ---------- */
  App.acts['send-message'] = function (el) { messageDialog(el.getAttribute('data-id')); };
  function messageDialog(cid) {
    var c = App.cust(cid); var s = S();
    var openAs = s.as.filter(function (a) { return a.customerId === cid && !a.done; })[0];
    var extra = { model: openAs ? openAs.model : (c.products[0] && c.products[0].model), asId: openAs ? openAs.id : '-', amount: openAs ? openAs.fee : 0 };
    var tplOpts = s.templates.map(function (t) { return [t.id, t.name + ' · ' + t.kind]; });
    App.dialog({ title: '문자 보내기', desc: esc(c.name) + ' 고객 · ' + esc(F.mask(c.phone)) + ' 으로 보냅니다.',
      body: '<form novalidate id="ms-f"><div class="field"><div class="label" id="ms-kind-l">종류</div><div class="seg" role="radiogroup" aria-labelledby="ms-kind-l"><label class="seg-btn"><input type="radio" name="kind" value="알림톡" checked>알림톡</label><label class="seg-btn"><input type="radio" name="kind" value="문자">문자</label></div></div>' +
        '<div class="field"><label for="ms-tpl">자주 쓰는 문구</label>' + App.select('template', [['', '직접 입력']].concat(tplOpts), 'T-07', ' id="ms-tpl"') + '<div class="hint">고객 이름·모델·접수번호는 자동으로 채워집니다.</div></div>' +
        '<div class="field"><label for="ms-body">내용</label><textarea class="textarea" id="ms-body" name="body" rows="5"></textarea></div></form>',
      actions: '<button type="button" class="btn btn-plain" data-close>취소</button><button type="button" class="btn btn-primary" data-save>보내기</button>',
      onMount: function (h) {
        var f = h.el.querySelector('#ms-f');
        var apply = function () { var t = App.tpl(f.elements.template.value); if (t) { f.elements.body.value = App.fill(t.body, c, extra); var r = f.querySelector('input[value="' + t.kind + '"]'); if (r) r.checked = true; } };
        f.elements.template.addEventListener('change', apply); apply();
        h.el.querySelector('[data-save]').addEventListener('click', function () {
          if (!f.elements.body.value.trim()) return App.fieldError(f.elements.body, '보낼 내용을 입력하세요');
          var t = App.tpl(f.elements.template.value);
          var m = App.sendMessage({ customerId: cid, kind: f.querySelector('[name=kind]:checked').value, templateId: t ? t.id : null, templateName: t ? t.name : '직접 입력', body: f.elements.body.value, auto: false });
          App.save(); h.close(true);
          var ui = App.ui_('cust-' + cid, { tab: '통화', open: null, more: false, reveal: false }); ui.tab = '문자';
          App.refresh(); App.toast(App.josa(m.kind, '을/를') + ' 보냈습니다', m.template + ' · 발송 완료');
        });
      } });
  }

  /* ---------- 결제 요청 ---------- */
  App.acts['pay-request'] = function (el) { payDialog(el.getAttribute('data-id'), el.getAttribute('data-as'), el.getAttribute('data-amount')); };
  function payDialog(cid, asId, amount) {
    var c = App.cust(cid); var s = S();
    var asOpts = s.as.filter(function (a) { return a.customerId === cid && !a.done; }).map(function (a) { return [a.id, a.id + ' · ' + App.model(a.model).name + ' · ' + a.stage]; });
    var sel = asId || (asOpts[0] && asOpts[0][0]) || '';
    var a0 = sel ? App.asById(sel) : null;
    App.dialog({ title: '결제 요청', desc: esc(c.name) + ' 고객에게 수리비 결제 링크를 문자로 보냅니다. 고객이 링크에서 카드로 결제하면 결제 완료로 바뀝니다.',
      body: '<form novalidate id="py-f"><div class="field"><label for="py-as">AS 건</label>' + App.select('pay-as', asOpts.length ? asOpts : [['', '진행 중인 AS 없음(기타 비용)']], sel, ' id="py-as"') + '</div>' +
        '<div class="field"><label for="py-amt">금액(원)</label><input class="input" id="py-amt" name="amount" inputmode="numeric" value="' + F.num(amount ? +amount : (a0 && a0.fee) || 38000) + '"></div>' +
        '<div class="field"><div class="label">보낼 문자 미리보기</div><div class="preview-box" id="py-prev"></div></div></form>',
      actions: '<button type="button" class="btn btn-plain" data-close>취소</button><button type="button" class="btn btn-primary" data-save>결제 링크 보내기</button>',
      onMount: function (h) {
        var f = h.el.querySelector('#py-f');
        var prev = function () {
          var a = App.asById(f.elements['pay-as'].value); var amt = +f.elements.amount.value.replace(/\D/g, '') || 0;
          h.el.querySelector('#py-prev').textContent = App.fill(App.tplByName('비용 안내').body, c, { model: a ? a.model : null, asId: a ? a.id : '-', amount: amt, link: 'pay.moaon-as.example/p/' + (s.nextIds.pay).toString(36).toUpperCase() });
        };
        f.addEventListener('input', prev); f.addEventListener('change', function (e) { if (e.target.name === 'pay-as') { var a = App.asById(e.target.value); if (a && a.fee) f.elements.amount.value = F.num(a.fee); } prev(); }); prev();
        h.el.querySelector('[data-save]').addEventListener('click', function () {
          var amt = +f.elements.amount.value.replace(/\D/g, '');
          if (!amt) return App.fieldError(f.elements.amount, '금액을 입력하세요');
          var r = App.requestPayment({ customerId: cid, asId: f.elements['pay-as'].value || null, amount: amt });
          h.close(true);
          var ui = App.ui_('cust-' + cid, { tab: '통화', open: null, more: false, reveal: false }); ui.tab = '결제';
          App.refresh(); App.toast('결제 링크를 보냈습니다', F.won(amt) + ' · 결제 대기');
        });
      } });
  }
  App.acts['pay-check'] = function (el) {
    var p = S().payments.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    if (App.checkPayment(p)) { App.refresh(); App.toast('결제 완료를 확인했습니다', F.won(p.amount) + ' · ' + p.card + ' · ' + F.time(p.paidAt) + ' 승인'); }
  };

  /* ================= 상담 이력 ================= */
  App.route('/consultations', function () {
    var s = S(); App.lastList = { href: '#/consultations', label: '상담 이력' };
    var ui = App.ui_('consults', { q: '', type: '전체', status: '전체', period: '오늘' });
    if (location.hash !== App._consultQ && (App.hashQuery('status') || App.hashQuery('period'))) { App._consultQ = location.hash; ui.status = App.hashQuery('status') || ui.status; ui.period = App.hashQuery('period') || ui.period; ui.type = App.hashQuery('type') || '전체'; }
    var list = s.consults.filter(function (c) {
      var cu = App.cust(c.customerId);
      if (ui.type !== '전체' && c.type !== ui.type) return false;
      if (ui.status === '재확인 필요' ? !c.recheck : (ui.status !== '전체' && c.status !== ui.status)) return false;
      if (!inRange(c.at, ui.period)) return false;
      if (ui.q.trim() && !(matchQ(ui.q.trim(), cu) || c.symptom.indexOf(ui.q.trim()) >= 0 || (c.model || '').indexOf(ui.q.trim().toUpperCase()) >= 0)) return false;
      return true;
    }).sort(function (a, b) { return b.at - a.at; });
    var html = '<div class="page-head"><div class="grow"><h1>상담 이력</h1><div class="toolbar" style="max-width:none">' + App.searchBox('cs-q', ui.q, '고객·전화번호·증상 검색') +
      App.select('cs-type', [['전체', '구분 전체'], 'AS', '주문', '일반'], ui.type, ' data-change="cs-type" aria-label="구분"') +
      App.select('cs-status', [['전체', '상태 전체'], '접수', '처리 중', '완료', '재확인 필요'], ui.status, ' data-change="cs-status" aria-label="상태"') +
      App.select('cs-period', ['오늘', '최근 7일', '최근 30일', '전체'], ui.period, ' data-change="cs-period" aria-label="기간"') + '</div></div><div class="gap-actions">' + primary('상담 등록', 'consult-new') + '</div></div>';
    html += '<p class="text mt-6">' + list.length + '건</p>' + App.table({
      cols: [{ h: '상담번호' }, { h: '일시' }, { h: '고객' }, { h: '구분' }, { h: '제품 모델' }, { h: '증상·문의' }, { h: '상태' }, { h: '담당' }],
      rows: list.slice(0, 60).map(function (c) {
        var cu = App.cust(c.customerId);
        return { href: '#/customers/' + c.customerId, label: cu.name + ' 상담 ' + c.id, attrs: ' data-testid="consult-row" data-id="' + c.id + '"',
          cells: ['<span class="muted">' + esc(c.id) + '</span>', '<span class="muted">' + F.dt(c.at) + '</span>', esc(cu.name), App.typeBadge(c.type), esc(c.model || '—'), '<span style="display:inline-block;max-width:260px;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom" data-field="symptom">' + esc(c.symptom) + '</span>', App.badge(c.status) + (c.recheck ? ' <span class="badge amber" data-testid="badge">' + I('flag', 'i16') + '재확인</span>' : ''), App.person(c.staff)],
          card: { title: esc(cu.name) + ' · ' + esc(c.type) + (c.model ? ' · ' + esc(c.model) : ''), meta: esc(c.symptom), meta2: F.dt(c.at) + ' · ' + esc(App.staff(c.staff).name), side: App.badge(c.status) + (c.recheck ? App.badge('재확인', 'amber') : '') } };
      }),
      empty: { text: '조건에 맞는 상담이 없습니다', action: '<button type="button" class="btn" data-act="cs-clear">필터 지우기</button>' }
    });
    if (list.length > 60) html += '<p class="text mt-4">최근 60건을 보여 줍니다. 기간이나 검색으로 좁혀 보세요.</p>';
    return { title: '상담 이력', html: html };
  });
  App.acts['cs-q'] = liveInput('consults', 'q');
  ['type', 'status', 'period'].forEach(function (k) { App.acts['cs-' + k] = function (el) { App.ui.consults[k] = el.value; App.refresh(); }; });
  App.acts['cs-clear'] = function () { App.ui.consults = { q: '', type: '전체', status: '전체', period: '전체' }; App.refresh(); };
  App.acts['consult-new'] = function () { customerSearch(function (cid) { consultForm(cid); }, '상담할 고객 찾기'); };

  /* ================= AS 진행 ================= */
  App.route('/as', function () {
    var s = S(); App.lastAs = '#/as';
    var ui = App.ui_('as', { q: '', sort: '최근 접수 순', stage: '전체' });
    var counts = { '전체': s.as.length }; App.STAGES.forEach(function (st) { counts[st] = s.as.filter(function (a) { return a.stage === st; }).length; });
    var list = s.as.filter(function (a) {
      if (ui.stage !== '전체' && a.stage !== ui.stage) return false;
      var cu = App.cust(a.customerId);
      var q = ui.q.trim();
      return !q || matchQ(q, cu) || a.id.indexOf(q.toUpperCase()) >= 0 || a.model.indexOf(q.toUpperCase()) >= 0 || App.model(a.model).name.indexOf(q) >= 0;
    });
    list.sort(function (a, b) {
      if (ui.sort === '오래된 접수 순') return a.receivedAt - b.receivedAt;
      if (ui.sort === '단계 순') return App.STAGES.indexOf(a.stage) - App.STAGES.indexOf(b.stage) || b.receivedAt - a.receivedAt;
      return b.receivedAt - a.receivedAt;
    });
    var html = '<div class="page-head"><div class="grow"><h1>AS 진행</h1><div class="toolbar">' + App.searchBox('as-q', ui.q, '접수번호·고객·모델 검색') +
      App.select('as-sort', ['최근 접수 순', '오래된 접수 순', '단계 순'], ui.sort, ' data-change="as-sort" aria-label="정렬"') + '</div></div><div class="gap-actions">' + primary('AS 접수', 'as-new') + '</div></div>';
    html += '<div class="mt-6">' + App.seg('as-stage', [['전체', '전체', counts['전체']], ['접수', '접수', counts['접수']], ['수거', '수거', counts['수거']], ['수리', '수리', counts['수리']], ['발송', '발송', counts['발송']]], ui.stage, 'AS 단계') + '</div>';
    html += '<ul class="as-list" data-testid="as-list" style="margin-top:24px">' + (list.length ? list.map(function (a) {
      var cu = App.cust(a.customerId); var m = App.model(a.model); var p = payOfAs(a.id);
      return '<li class="as-row" data-testid="as-row" data-id="' + a.id + '"><a class="row-link" href="#/as/' + a.id + '" aria-label="' + a.id + ' ' + esc(m.name) + ' 상세"></a><div class="in"><div class="l"><img src="' + App.img(m.img) + '" alt="' + esc(m.name) + ' ' + a.model + '" width="128" height="85"><div style="min-width:0"><div class="t1">' + esc(m.name) + ' ' + a.model + '</div>' +
        '<div class="t2">' + a.id + ' · ' + esc(cu.name) + ' · 접수 ' + F.date(a.receivedAt) + ' · ' + esc(a.resolution) + '</div><div class="t3">' + esc(a.symptom) + ' · 담당 ' + esc(App.staff(a.staff).name) + (p ? ' · 수리비 ' + esc(p.status) : '') + '</div></div></div>' +
        '<div class="r"><span data-field="stage" class="badge ' + (a.stage === '발송' ? 'lime' : 'zinc') + '" data-testid="badge">' + (a.done ? '발송 완료' : a.stage) + '</span><button type="button" class="icon-btn lift" data-act="as-row-menu" data-id="' + a.id + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + a.id + ' 더 보기">' + I('dots') + '</button></div></div></li>';
    }).join('') : '<li>' + App.emptyHTML({ text: '조건에 맞는 AS 건이 없습니다', action: '<button type="button" class="btn" data-act="as-clear">필터 지우기</button>' }) + '</li>') + '</ul>';
    return { title: 'AS 진행', html: html };
  });
  App.acts['as-q'] = liveInput('as', 'q');
  App.acts['as-sort'] = function (el) { App.ui.as.sort = el.value; App.refresh(); };
  App.acts['as-stage'] = function (el) { App.ui.as.stage = el.getAttribute('data-v'); App.refresh(); var b = document.querySelector('[data-act=as-stage][data-v="' + el.getAttribute('data-v') + '"]'); if (b) b.focus(); };
  App.acts['as-clear'] = function () { App.ui.as = { q: '', sort: '최근 접수 순', stage: '전체' }; App.refresh(); };
  App.acts['as-new'] = function () { customerSearch(function (cid) { consultForm(cid, 'AS'); }, 'AS 접수할 고객 찾기'); };
  App.acts['as-row-menu'] = function (el) {
    var a = App.asById(el.getAttribute('data-id')); var nx = App.nextStageLabel(a);
    var items = [];
    if (nx) items.push({ label: '다음 단계로: ' + nx, icon: 'chevRight', act: 'stage-confirm', attrs: ' data-id="' + a.id + '"' });
    items.push({ label: '상세 보기', icon: 'doc', href: '#/as/' + a.id });
    items.push({ label: '고객 화면', icon: 'userCircle', href: '#/customers/' + a.customerId });
    items.push({ label: '결제 요청', icon: 'card', act: 'pay-request', attrs: ' data-id="' + a.customerId + '" data-as="' + a.id + '"' });
    App.openMenu(el, items, 'right', 224);
  };
  App.acts['stage-confirm'] = function (el) { stageConfirm(App.asById(el.getAttribute('data-id'))); };
  function stageConfirm(a) {
    var nx = App.nextStageLabel(a); if (!nx) return;
    var situ = nx === '수거' ? '수거 안내' : nx === '발송' ? '발송 안내' : null;
    var rule = situ ? S().autoSend[situ] : null;
    App.confirm(nx === '발송 완료' ? 'AS를 마칠까요?' : '다음 단계로 넘길까요?', esc(a.id) + ' · ' + esc(App.model(a.model).name) + ' · <b>' + esc(a.stage) + ' → ' + esc(nx) + '</b>' + (rule ? (rule.on ? '<br>고객에게 ' + situ + ' 알림톡이 자동 발송됩니다.' : '<br>' + situ + ' 자동 발송은 꺼져 있습니다.') : ''), nx === '발송 완료' ? 'AS 마치기' : App.josa(nx, '으로/로') + ' 변경', function () {
      var m = App.advanceStage(a);
      App.refresh();
      App.toast(a.done ? 'AS를 마쳤습니다' : '단계를 ' + App.josa(a.stage, '으로/로') + ' 바꿨습니다', a.id + (m ? ' · ' + m.template + ' 발송' : ''));
    }, { okTestid: 'confirm-stage' });
  }

  /* ---------- AS 상세 ---------- */
  App.route('/as/:id', function (id) {
    var a = App.asById(id);
    if (!a) return { title: 'AS 없음', html: backLink('#/as', 'AS 진행') + '<h1 class="mt-8">AS 건을 찾지 못했습니다</h1>' };
    var cu = App.cust(a.customerId); var m = App.model(a.model); var p = payOfAs(a.id); var nx = App.nextStageLabel(a);
    var html = backLink(App.lastAs || '#/as', 'AS 진행');
    html += '<div class="page-head mt-4" style="align-items:flex-end"><div style="display:flex;flex-wrap:wrap;align-items:center;gap:24px"><img class="thumb-lg" data-testid="detail-thumb" src="' + App.img(m.img) + '" alt="' + esc(m.name) + ' ' + a.model + '" width="128" height="85">' +
      '<div><div class="title-row"><h1>' + esc(m.name) + ' ' + a.model + '</h1>' + App.stageBadge(a) + (p ? App.badge(p.status) : '') + '</div><p class="text mt-2">' + a.id + ' · ' + esc(cu.name) + ' 고객 · 접수 ' + F.date(a.receivedAt) + ' · ' + esc(a.resolution) + '</p></div></div>' +
      '<div class="gap-actions">' + (p && p.status === '결제 대기' ? '<button type="button" class="btn" data-act="pay-check" data-id="' + p.id + '">결제 상태 확인</button>' : (!p || p.status === '기한 만료') ? '<button type="button" class="btn" data-act="pay-request" data-id="' + cu.id + '" data-as="' + a.id + '">결제 요청</button>' : '') +
      (nx ? '<button type="button" class="btn btn-primary" data-testid="stage-next" data-act="stage-confirm" data-id="' + a.id + '">다음 단계로: ' + nx + '</button>' : '<button type="button" class="btn btn-primary" disabled>AS 종료됨</button>') + '</div></div>';
    html += stageBlock(a);
    html += '<h2 class="mt-12">처리 이력</h2>' + App.table({
      cols: [{ h: '시각' }, { h: '단계' }, { h: '내용' }, { h: '담당' }],
      rows: a.history.slice().reverse().map(function (hh) { return { cells: ['<span class="muted">' + F.dt(hh.at) + '</span>', esc(hh.stage), esc(hh.text), App.person(hh.by)], card: { title: esc(hh.stage) + ' · ' + esc(hh.text), meta: F.dt(hh.at) + ' · ' + esc(App.staff(hh.by).name) } }; })
    });
    html += '<h2 class="mt-12">접수 정보</h2><hr class="hr mt-4"><dl class="dl"><dt>고객</dt><dd><a class="linkish" style="min-height:24px;margin:-10px 0;padding:10px 0;box-sizing:content-box" href="#/customers/' + cu.id + '">' + esc(cu.name) + '</a> · ' + esc(F.mask(cu.phone)) + '</dd><dt>증상</dt><dd>' + esc(a.symptom) + '</dd><dt>처리 방법</dt><dd>' + esc(a.resolution) + '</dd>' +
      '<dt>수리비</dt><dd>' + (p ? F.won(p.amount) + ' · ' + esc(p.status) + (p.paidAt ? ' · ' + F.dt(p.paidAt) + ' ' + esc(p.card) : '') : a.fee ? F.won(a.fee) + ' · 결제 요청 전' : '산정 전') + '</dd><dt>담당</dt><dd>' + esc(App.staff(a.staff).name) + '</dd><dt>주소</dt><dd>' + esc(cu.address) + '</dd></dl>';
    return { title: a.id, html: html };
  });
  function stageTimes(a) { var t = {}; a.history.forEach(function (hh) { if (!t[hh.stage]) t[hh.stage] = hh.at; }); return t; }
  /* AS 단계 진행 표시: 한 줄 단계 + 처리 이력 */
  function stageBlock(a) {
    var t = stageTimes(a); var cur = App.STAGES.indexOf(a.stage);
    return '<ol class="stage-line" aria-label="AS 진행 단계">' + App.STAGES.map(function (st, i) {
      var done = i < cur || (i === cur && a.done); var isCur = i === cur && !a.done; var next = !a.done && i === cur + 1;
      var mark = done ? I('check', 'i16') : '<span class="num" aria-hidden="true">' + (i + 1) + '</span>';
      var sub = t[st] ? F.dt(t[st]) + (isCur ? ' 시작' : '') : next ? '다음 단계' : '예정';
      return '<li class="st' + (done ? ' done' : isCur ? ' cur' : ' todo') + '"' + (isCur ? ' aria-current="step"' : '') + '><span class="st-name">' + mark + esc(st) + (isCur ? App.badge('진행 중', 'amber') : '') + (done ? '<span class="sr-only">완료</span>' : '') + '</span><small>' + sub + '</small></li>' + (i < 3 ? '<li class="sep" aria-hidden="true">' + I('chevRight', 'i16') + '</li>' : '');
    }).join('') + '</ol>';
  }

  /* ================= 통화 기록 ================= */
  App.route('/calls', function () {
    var s = S(); App.lastList = { href: '#/calls', label: '통화 기록' };
    var ui = App.ui_('calls', { dir: '전체', q: '', period: '오늘' });
    var base = s.calls.filter(function (c) { return inRange(c.at, ui.period); });
    var cnt = { '전체': base.length }; ['수신', '발신', '부재중'].forEach(function (d) { cnt[d] = base.filter(function (c) { return c.dir === d; }).length; });
    var list = base.filter(function (c) { return (ui.dir === '전체' || c.dir === ui.dir) && (!ui.q.trim() || matchQ(ui.q.trim(), App.cust(c.customerId)) || c.phone.replace(/\D/g, '').indexOf(ui.q.replace(/\D/g, '') || '@') >= 0); }).sort(function (a, b) { return b.at - a.at; });
    var html = '<div class="page-head"><div class="grow"><h1>통화 기록</h1><div class="toolbar">' + App.searchBox('calls-q', ui.q, '전화번호·고객 검색') + App.select('calls-period', ['오늘', '최근 7일', '전체'], ui.period, ' data-change="calls-period" aria-label="기간"') + '</div></div></div>';
    html += '<div class="mt-6">' + App.seg('calls-dir', [['전체', '전체', cnt['전체']], ['수신', '수신', cnt['수신']], ['발신', '발신', cnt['발신']], ['부재중', '부재중', cnt['부재중']]], ui.dir, '통화 구분') + '</div>';
    html += '<div class="mt-4">' + App.table({
      cols: [{ h: '시각' }, { h: '구분' }, { h: '전화번호' }, { h: '고객' }, { h: '통화 시간' }, { h: '담당' }, { h: '녹음', right: true }],
      rows: list.slice(0, 50).map(function (c) {
        var cu = App.cust(c.customerId);
        return { href: cu ? '#/customers/' + cu.id : null, label: (cu ? cu.name : c.phone) + ' 통화', attrs: ' data-testid="call-row"',
          cells: ['<span class="muted">' + F.dt(c.at) + '</span>', '<span class="cell-person">' + I(dirIcon(c.dir), 'i16') + esc(c.dir) + '</span>', esc(F.mask(c.phone)), cu ? esc(cu.name) : '<span class="muted">등록 안 된 번호</span>', c.dur ? F.dur(c.dur) : '—', App.person(c.staff), '<span class="lift" style="display:inline-block">' + player(c) + '</span>'],
          card: { title: (cu ? esc(cu.name) : '등록 안 된 번호') + ' · ' + esc(c.dir), meta: F.dt(c.at) + ' · ' + (c.dur ? F.dur(c.dur) : '—'), side: '<span class="lift">' + player(c) + '</span>' } };
      }),
      empty: { text: '조건에 맞는 통화가 없습니다', action: '<button type="button" class="btn" data-act="calls-clear">필터 지우기</button>' }
    }).replace(/<td class="right ">(<span class="lift")/g, '<td class="right act">$1') + '</div>';
    return { title: '통화 기록', html: html };
  });
  App.acts['calls-q'] = liveInput('calls', 'q');
  App.acts['calls-dir'] = function (el) { App.ui.calls.dir = el.getAttribute('data-v'); App.refresh(); };
  App.acts['calls-period'] = function (el) { App.ui.calls.period = el.value; App.refresh(); };
  App.acts['calls-clear'] = function () { App.ui.calls = { dir: '전체', q: '', period: '전체' }; App.refresh(); };

  /* 녹음 재생(샘플 — 소리 파일 대신 진행 표시) */
  var PL = { id: null, pos: 0, playing: false, timer: null };
  function player(c) {
    if (!c.rec) return '<span class="muted">—</span>';
    var on = PL.id === c.id; var total = c.dur || 60;
    return '<span class="player" data-player="' + c.id + '"><button type="button" class="btn sm-ghost" data-act="play" data-id="' + c.id + '" data-total="' + total + '" aria-pressed="' + (on && PL.playing) + '" aria-label="녹음 ' + (on && PL.playing ? '일시정지' : '재생') + '">' + I(on && PL.playing ? 'pause' : 'play', 'i16') + (on && PL.playing ? '일시정지' : '재생') + '</button>' +
      (on ? '<span class="pbar" aria-hidden="true"><i style="width:' + (PL.pos / total * 100) + '%"></i></span><span class="ptime">' + F.clock(PL.pos) + ' / ' + F.clock(total) + '</span>' : '') + '</span>';
  }
  App.acts['play'] = function (el) {
    var id = el.getAttribute('data-id'); var total = +el.getAttribute('data-total');
    if (PL.id !== id) { PL.id = id; PL.pos = 0; PL.playing = true; }
    else PL.playing = !PL.playing;
    clearInterval(PL.timer);
    if (PL.playing) PL.timer = setInterval(function () { PL.pos += 1; if (PL.pos >= total) { PL.pos = total; PL.playing = false; clearInterval(PL.timer); } drawPlayer(id, total); }, 1000);
    drawPlayer(id, total);
  };
  function drawPlayer(id, total) {
    document.querySelectorAll('[data-player]').forEach(function (n) {
      var cid = n.getAttribute('data-player'); var call = S().calls.filter(function (c) { return c.id === cid; })[0];
      if (call) { var tmp = document.createElement('span'); tmp.innerHTML = player(call); var nn = tmp.firstChild; var had = n.contains(document.activeElement); n.replaceWith(nn); if (had) nn.querySelector('button').focus(); }
    });
  }

  /* ================= 문자·알림톡 ================= */
  App.route('/messages', function () {
    var s = S();
    var ui = App.ui_('msgs', { result: '전체', kind: '전체', q: '' });
    var fails = s.messages.filter(function (m) { return m.result === '실패'; });
    var cnt = { '전체': s.messages.length, '완료': s.messages.length - fails.length, '실패': fails.length };
    var list = s.messages.filter(function (m) { return (ui.result === '전체' || m.result === ui.result) && (ui.kind === '전체' || m.kind === ui.kind) && (!ui.q.trim() || matchQ(ui.q.trim(), App.cust(m.customerId)) || m.template.indexOf(ui.q.trim()) >= 0); }).sort(function (a, b) { return b.at - a.at; });
    var html = '<div class="page-head"><div class="grow"><h1>발송 내역</h1><div class="toolbar">' + App.searchBox('msgs-q', ui.q, '받는 사람·문구 검색') + App.select('msgs-kind', [['전체', '종류 전체'], '알림톡', '문자'], ui.kind, ' data-change="msgs-kind" aria-label="종류"') + '</div></div><div class="gap-actions">' + primary('문자 보내기', 'msg-new') + '</div></div>';
    if (fails.length) {
      var f0 = fails[0]; var cu0 = App.cust(f0.customerId);
      html += '<div class="notice-inline" role="alert"><div class="ni-text">' + App.badge('실패') + '<span>발송 실패 ' + fails.length + '건 — ' + esc(cu0.name) + ' 고객 ' + esc(f0.template) + ' ' + esc(f0.kind) + ', ' + esc(f0.reason) + '</span></div><button type="button" class="btn" data-act="msg-resend" data-id="' + f0.id + '">다시 보내기</button></div>';
    }
    html += '<div class="mt-6">' + App.seg('msgs-result', [['전체', '전체', cnt['전체']], ['완료', '완료', cnt['완료']], ['실패', '실패', cnt['실패']]], ui.result, '발송 결과') + '</div>';
    html += '<div class="mt-4">' + App.table({
      cols: [{ h: '발송 시각' }, { h: '종류' }, { h: '받는 사람' }, { h: '문구 이름' }, { h: '방식' }, { h: '결과' }],
      rows: list.slice(0, 50).map(function (m) {
        var cu = App.cust(m.customerId);
        return { act: 'msg-detail', actAttrs: ' data-id="' + m.id + '"', label: m.template + ' 내용 보기', attrs: ' data-testid="message-row"',
          cells: ['<span class="muted">' + F.dt(m.at) + '</span>', esc(m.kind), esc(cu.name) + ' <span class="muted">' + esc(F.mask(m.phone)) + '</span>', '<span data-field="template">' + esc(m.template) + '</span>', m.auto ? '자동' : '직접', App.badge(m.result) + (m.reason ? ' <span class="muted small">' + esc(m.reason) + '</span>' : '')],
          card: { title: esc(cu.name) + ' · ' + esc(m.template), meta: F.dt(m.at) + ' · ' + esc(m.kind) + ' · ' + (m.auto ? '자동' : '직접'), side: App.badge(m.result) } };
      }),
      empty: { text: '조건에 맞는 발송 내역이 없습니다', action: '<button type="button" class="btn" data-act="msgs-clear">필터 지우기</button>' }
    }) + '</div>';
    return { title: '발송 내역', html: html };
  });
  App.acts['msgs-q'] = liveInput('msgs', 'q');
  App.acts['msgs-kind'] = function (el) { App.ui.msgs.kind = el.value; App.refresh(); };
  App.acts['msgs-result'] = function (el) { App.ui.msgs.result = el.getAttribute('data-v'); App.refresh(); };
  App.acts['msgs-clear'] = function () { App.ui.msgs = { result: '전체', kind: '전체', q: '' }; App.refresh(); };
  App.acts['msg-new'] = function () { customerSearch(function (cid) { messageDialog(cid); }, '문자 받을 고객 찾기'); };
  App.acts['msg-detail'] = function (el) {
    var m = S().messages.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; var cu = App.cust(m.customerId);
    App.dialog({ title: m.template + ' · ' + m.kind, desc: esc(cu.name) + ' · ' + esc(F.mask(m.phone)) + ' · ' + F.dt(m.at) + ' · ' + (m.auto ? '자동 발송' : '직접 발송'),
      body: '<div>' + App.badge(m.result) + (m.reason ? ' <span class="text">' + esc(m.reason) + '</span>' : '') + '</div><div class="preview-box mt-4">' + esc(m.body) + '</div>',
      actions: '<button type="button" class="btn btn-plain" data-close>닫기</button><a class="btn" href="#/customers/' + cu.id + '">고객 화면</a>' + (m.result === '실패' ? '<button type="button" class="btn btn-primary" data-act="msg-resend" data-id="' + m.id + '">다시 보내기</button>' : '') });
  };
  App.acts['msg-resend'] = function (el) {
    var m = S().messages.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; var cu = App.cust(m.customerId);
    App.closeDialogs();
    App.dialog({ title: '다시 보내기', desc: '받는 번호를 확인하세요. 저장된 고객 번호와 다르면 고객 번호로 바꿔 보냅니다.',
      body: '<form novalidate id="rs-f"><div class="field"><label for="rs-ph">받는 번호</label><input class="input" id="rs-ph" name="phone" value="' + esc(cu.phone) + '"><div class="hint">실패한 번호: ' + esc(m.phone) + ' (' + esc(m.reason) + ')</div></div></form>',
      actions: '<button type="button" class="btn btn-plain" data-close>취소</button><button type="button" class="btn btn-primary" data-save>다시 보내기</button>',
      onMount: function (h) {
        h.el.querySelector('[data-save]').addEventListener('click', function () {
          var ph = normPhone(h.el.querySelector('[name=phone]').value);
          if (!/^0\d{1,2}-\d{3,4}-\d{4}$/.test(ph)) return App.fieldError(h.el.querySelector('[name=phone]'), '전화번호를 확인하세요(숫자 10~11자리)');
          m.phone = ph; m.result = '완료'; m.reason = ''; m.at = App.stamp(); App.save(); h.close(true); App.refresh();
          App.toast('다시 보냈습니다', cu.name + ' · ' + m.template + ' · 발송 완료');
        });
      } });
  };

  /* ================= 결제 내역 ================= */
  App.route('/payments', function () {
    var s = S(); var t0 = App.today0(); App.lastList = { href: '#/payments', label: '결제 내역' };
    var ui = App.ui_('pays', { status: '전체' });
    var todayDone = s.payments.filter(function (p) { return p.status === '결제 완료' && p.paidAt >= t0; });
    var wait = s.payments.filter(function (p) { return p.status === '결제 대기'; }), exp = s.payments.filter(function (p) { return p.status === '기한 만료'; });
    var list = s.payments.filter(function (p) { return ui.status === '전체' || p.status === ui.status; }).sort(function (a, b) { return b.at - a.at; });
    var html = head('결제 내역', primary('결제 요청', 'pay-new'));
    html += '<div class="kpis c3 mt-8">' + App.kpi('오늘 결제 완료', F.won(todayDone.reduce(function (n, p) { return n + p.amount; }, 0)), App.badge(todayDone.length + '건', 'lime') + '<span>결제 링크 카드 결제</span>') +
      App.kpi('결제 대기', wait.length + '<small>건</small>', App.badge(F.won(wait.reduce(function (n, p) { return n + p.amount; }, 0)), 'amber') + '<span>링크 보낸 뒤 결제 전</span>') +
      App.kpi('기한 만료', exp.length + '<small>건</small>', App.badge('3일 지남', 'pink') + '<span>다시 보내기 필요</span>') + '</div>';
    html += '<div class="mt-10">' + App.seg('pays-status', [['전체', '전체', s.payments.length], ['결제 대기', '결제 대기', wait.length], ['결제 완료', '결제 완료', s.payments.length - wait.length - exp.length], ['기한 만료', '기한 만료', exp.length]], ui.status, '결제 상태') + '</div>';
    html += '<div class="mt-4">' + App.table({
      cols: [{ h: '결제번호' }, { h: '요청 시각' }, { h: '고객' }, { h: 'AS 번호' }, { h: '금액', right: true }, { h: '수단' }, { h: '상태' }, { h: '처리', right: true, tdcls: 'act' }],
      rows: list.map(function (p) {
        var cu = App.cust(p.customerId);
        return { href: '#/customers/' + cu.id, label: cu.name + ' 결제 ' + p.id, attrs: ' data-testid="payment-row" data-id="' + p.id + '"',
          cells: ['<span class="muted">' + p.id + '</span>', '<span class="muted">' + F.dt(p.at) + '</span>', esc(cu.name), esc(p.asId || '—'), F.won(p.amount), esc(p.method), App.badge(p.status) + (p.paidAt ? ' <span class="muted small">' + F.time(p.paidAt) + ' 승인</span>' : ''), payAction(p)],
          card: { title: esc(cu.name) + ' · ' + F.won(p.amount), meta: F.dt(p.at) + ' · ' + esc(p.asId || '기타'), side: App.badge(p.status) } };
      }),
      empty: { text: '조건에 맞는 결제가 없습니다' }
    }) + '</div>';
    return { title: '결제 내역', html: html };
  });
  App.acts['pays-status'] = function (el) { App.ui.pays.status = el.getAttribute('data-v'); App.refresh(); };
  App.acts['pay-new'] = function () { customerSearch(function (cid) { payDialog(cid); }, '결제 요청할 고객 찾기'); };

  /* ================= 입금 내역 ================= */
  var DEP_KEY = { '자동 확인': 'auto', '금액 불일치': 'mismatch', '확인 필요': 'need', '확인 완료': 'done' };
  App.route('/deposits', function () {
    var s = S(); var ui = App.ui_('deps', { status: '전체' });
    var mis = s.deposits.filter(function (d) { return d.status === '금액 불일치'; }), need = s.deposits.filter(function (d) { return d.status === '확인 필요'; });
    var list = s.deposits.filter(function (d) { return ui.status === '전체' || d.status === ui.status; }).sort(function (a, b) { return b.at - a.at; });
    var html = head('입금 내역');
    if (mis.length || need.length) html += '<div class="notice-inline" role="alert"><div class="ni-text">' + (mis.length ? App.badge('금액 불일치') + '<span>' + mis.length + '건</span>' : '') + (need.length ? App.badge('확인 필요') + '<span>' + need.length + '건</span>' : '') + '<span class="muted">은행 입금 알림을 받아 청구액과 자동 대조했습니다. 맞지 않는 건만 확인하세요.</span></div>' +
      (mis.length ? '<button type="button" class="btn" data-act="dep-open" data-id="' + mis[0].id + '">불일치 건 확인</button>' : '') + '</div>';
    var cnt = function (st) { return s.deposits.filter(function (d) { return d.status === st; }).length; };
    html += '<div class="mt-6">' + App.seg('deps-status', [['전체', '전체', s.deposits.length], ['자동 확인', '자동 확인', cnt('자동 확인')], ['금액 불일치', '금액 불일치', cnt('금액 불일치')], ['확인 필요', '확인 필요', cnt('확인 필요')], ['확인 완료', '확인 완료', cnt('확인 완료')]], ui.status, '확인 상태') + '</div>';
    html += '<div class="mt-4">' + App.table({
      cols: [{ h: '입금 시각' }, { h: '입금자명' }, { h: '은행' }, { h: '입금액', right: true }, { h: '청구액', right: true }, { h: '연결 AS' }, { h: '확인 상태' }],
      rows: list.map(function (d) {
        var st = d.status === '금액 불일치' ? '금액 불일치' : d.status;
        return { act: 'dep-open', actAttrs: ' data-id="' + d.id + '"', label: d.depositor + ' 입금 확인', attrs: ' data-testid="deposit-row" data-status="' + DEP_KEY[d.status] + '" data-id="' + d.id + '"',
          cells: ['<span class="muted">' + F.dt(d.at) + '</span>', esc(d.depositor), esc(d.bank), F.won(d.amount), d.billed ? F.won(d.billed) : '<span class="muted">—</span>', esc(d.asId || (d.note || '—')), '<span data-field="status" class="badge ' + ({ '자동 확인': 'lime', '확인 완료': 'lime', '금액 불일치': 'pink', '확인 필요': 'amber' })[d.status] + '" data-testid="badge">' + esc(st) + '</span>' + (d.status === '금액 불일치' ? ' <span class="muted small">청구 ' + F.won(d.billed) + ' / 입금 ' + F.won(d.amount) + '</span>' : d.status === '확인 완료' && d.note ? ' <span class="muted small">' + esc(d.note) + '</span>' : '')],
          card: { title: esc(d.depositor) + ' · ' + F.won(d.amount), meta: F.dt(d.at) + ' · ' + esc(d.bank) + (d.billed ? ' · 청구 ' + F.won(d.billed) : ''), side: '<span class="badge ' + ({ '자동 확인': 'lime', '확인 완료': 'lime', '금액 불일치': 'pink', '확인 필요': 'amber' })[d.status] + '">' + esc(st) + '</span>' }, cardAttrs: ' data-testid="deposit-card" data-status="' + DEP_KEY[d.status] + '"' };
      })
    }) + '</div>';
    return { title: '입금 내역', html: html };
  });
  App.acts['deps-status'] = function (el) { App.ui.deps.status = el.getAttribute('data-v'); App.refresh(); };
  App.acts['dep-open'] = function (el) {
    var s = S(); var d = s.deposits.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    if (d.status === '자동 확인' || d.status === '확인 완료') {
      var cu = d.customerId ? App.cust(d.customerId) : null;
      App.dialog({ title: '입금 ' + d.status, desc: esc(d.depositor) + ' · ' + esc(d.bank) + ' · ' + F.dt(d.at),
        body: '<dl class="dl tight"><dt>입금액</dt><dd>' + F.won(d.amount) + '</dd><dt>청구액</dt><dd>' + (d.billed ? F.won(d.billed) : '—') + '</dd><dt>연결</dt><dd>' + esc(d.asId || d.note || '—') + '</dd><dt>고객</dt><dd>' + (cu ? esc(cu.name) : '—') + '</dd></dl>',
        actions: '<button type="button" class="btn btn-plain" data-close>닫기</button>' + (cu ? '<a class="btn" href="#/customers/' + cu.id + '">고객 화면</a>' : '') });
      return;
    }
    var cands = s.as.filter(function (a) { return a.fee; }).map(function (a) { return [a.id, a.id + ' · ' + App.cust(a.customerId).name + ' · ' + F.won(a.fee)]; });
    var diff = d.billed ? d.billed - d.amount : 0;
    App.dialog({ title: d.status === '금액 불일치' ? '금액 불일치 확인' : '입금 대상 연결', desc: esc(d.depositor) + ' · ' + esc(d.bank) + ' · ' + F.dt(d.at) + ' · 입금 ' + F.won(d.amount) + (d.billed ? ' / 청구 ' + F.won(d.billed) + ' (차액 ' + F.won(Math.abs(diff)) + ')' : ''),
      body: '<form novalidate id="dp-f"><div class="field"><label for="dp-as">연결할 AS 건</label>' + App.select('dep-as', [['', 'AS 건 고르기']].concat(cands), d.asId || '', ' id="dp-as"') + '</div>' +
        '<div class="field"><label for="dp-note">처리 메모</label><input class="input" id="dp-note" name="note" value="' + (diff ? '차액 ' + F.num(Math.abs(diff)) + '원 ' + (diff > 0 ? '추가 입금 요청' : '환불 예정') : '') + '"></div></form>',
      actions: '<button type="button" class="btn btn-plain" data-close>취소</button><button type="button" class="btn btn-primary" data-save>확인 완료로 처리</button>',
      onMount: function (h) {
        h.el.querySelector('[data-save]').addEventListener('click', function () {
          var f = h.el.querySelector('#dp-f');
          if (!f.elements['dep-as'].value) return App.fieldError(f.elements['dep-as'], '연결할 AS 건을 고르세요');
          var a = App.asById(f.elements['dep-as'].value);
          d.asId = a.id; d.customerId = a.customerId; d.billed = d.billed || a.fee; d.status = '확인 완료'; d.note = f.elements.note.value.trim(); App.save(); h.close(true); App.refresh();
          App.toast('입금을 확인 완료로 처리했습니다', d.depositor + ' · ' + a.id + (d.note ? ' · ' + d.note : ''));
        });
      } });
  };

  /* ================= 공지사항 ================= */
  App.route('/notices', function () {
    var s = S(); var me = App.me();
    var list = s.notices.slice().sort(function (a, b) { return b.at - a.at; });
    var html = head('공지사항');
    html += '<ul class="mt-8" style="border-top:1px solid var(--c-line)">' + list.map(function (n) {
      var read = n.readBy.indexOf(me.id) >= 0;
      return '<li class="as-row" style="border-top:0;border-bottom:1px solid var(--c-line-soft)"><a class="row-link" href="#/notices/' + n.id + '" aria-label="' + esc(n.title) + (read ? '' : ' · 안 읽음') + '"></a><div style="padding:16px 0;display:flex;justify-content:space-between;gap:16px;align-items:center"><div style="min-width:0"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' + (read ? '' : App.badge('새 공지', 'amber')) + (n.important ? App.badge('중요', 'pink') : '') + '<span style="font-weight:' + (read ? 400 : 600) + '">' + esc(n.title) + '</span></div><div class="text small" style="margin-top:2px">' + esc(App.staff(n.by).name) + ' · ' + F.date(n.at) + (read ? ' · 읽음' : '') + '</div></div>' + I('chevRight', 'i16') + '</div></li>';
    }).join('') + '</ul>';
    return { title: '공지사항', html: html };
  });
  App.route('/notices/:id', function (id) {
    var s = S(); var n = s.notices.filter(function (x) { return x.id === id; })[0];
    if (!n) return { title: '공지 없음', html: backLink('#/notices', '공지사항') + '<h1 class="mt-8">공지를 찾지 못했습니다</h1>' };
    var me = App.me(); var first = n.readBy.indexOf(me.id) < 0;
    if (first) { n.readBy.push(me.id); App.save(); }
    var html = backLink('#/notices', '공지사항') + '<div class="title-row mt-8"><h1>' + esc(n.title) + '</h1>' + (n.important ? App.badge('중요', 'pink') : '') + '</div>' +
      '<p class="text mt-2">' + esc(App.staff(n.by).name) + ' · ' + F.dt(n.at) + ' · 읽은 직원 ' + n.readBy.length + '/' + s.staff.length + '</p><hr class="hr mt-8"><p class="mt-8" style="max-width:720px;white-space:pre-wrap">' + esc(n.body) + '</p>';
    return { title: n.title, html: html, mount: function () { if (first) setTimeout(function () { App.toast('읽음으로 표시했습니다', '관리자 공지 관리의 읽은 직원 수에 반영됩니다'); }, 0); } };
  });

  /* ================= 전화(인터넷전화 연동) ================= */
  var TEST = { known: '010-5521-0934', dup: '010-2384-7716', fresh: '010-3157-2280' };
  App.acts['phone-menu'] = function (el) {
    var s = S(); var me = App.me();
    var items = [{ head: '<b>내선 ' + esc(me.ext) + ' · ' + (s.call ? (s.call.state === 'ringing' ? '수신 중' : '통화 중') : s.phonePaused ? '수신 멈춤' : '수신 대기') + '</b>인터넷전화 연결됨 · 연결 점검 기능' }];
    if (s.call && s.call.state === 'active') items.push({ label: '통화 종료', icon: 'x', act: 'end-call' });
    items.push({ label: '테스트 전화 받기', icon: 'phoneIn', act: 'simulate-call', attrs: ' data-kind="known"', testid: 'simulate-call' });
    items.push({ label: '테스트 전화 · 같은 번호 고객', icon: 'phoneIn', act: 'simulate-call', attrs: ' data-kind="dup"' });
    items.push({ label: '테스트 전화 · 등록 안 된 번호', icon: 'phoneIn', act: 'simulate-call', attrs: ' data-kind="fresh"' });
    items.push({ sep: true });
    items.push({ label: s.phonePaused ? '수신 다시 받기' : '수신 잠시 멈춤', icon: s.phonePaused ? 'play' : 'pause', act: 'phone-pause' });
    App.openMenu(el, items, 'down', 256);
  };
  App.acts['phone-pause'] = function () { var s = S(); s.phonePaused = !s.phonePaused; App.save(); App.refresh(); App.toast(s.phonePaused ? '수신을 잠시 멈췄습니다' : '수신을 다시 받습니다', '내선 ' + App.me().ext); };
  App.acts['simulate-call'] = function (el) {
    var s = S();
    if (s.phonePaused) { App.toast('수신을 멈춘 상태입니다', '전화 메뉴에서 수신 다시 받기를 누르세요', true); return; }
    if (s.call && s.call.state === 'active') { App.toast('통화 중입니다', '통화를 종료한 뒤 다시 시도하세요', true); return; }
    var phone = TEST[el.getAttribute('data-kind') || 'known'];
    var matches = s.customers.filter(function (c) { return c.phone === phone; });
    s.call = { state: 'ringing', phone: phone, customerIds: matches.map(function (c) { return c.id; }), customerId: matches.length === 1 ? matches[0].id : null, ringAt: Date.now() };
    App.closeMobileNav(); App.save(); App.refresh();
  };
  function callInfo() {
    var s = S(); var c = s.call; var list = c.customerIds.map(App.cust);
    var main = list[0];
    var last = main ? s.consults.filter(function (x) { return x.customerId === main.id; }).sort(function (a, b) { return b.at - a.at; })[0] : null;
    var openAs = main ? s.as.filter(function (a) { return a.customerId === main.id && !a.done; })[0] : null;
    return {
      name: list.length === 0 ? '새 번호' : list.length === 1 ? main.name : list.map(function (x) { return x.name; }).join(' · '),
      dup: list.length > 1 ? list.length : 0,
      phone: c.phone,
      line1: list.length === 0 ? '등록된 고객이 없습니다. 받으면 새 고객 등록 창이 열립니다.' : list.length > 1 ? '같은 번호로 등록된 고객 ' + list.length + '명 — 받은 뒤 고객을 고릅니다.' : last ? F.date(last.at) + ' · ' + last.type + ' · ' + last.symptom : '상담 기록 없음',
      line2: openAs ? '진행 중인 AS ' + openAs.id + ' · ' + openAs.stage : (list.length === 1 ? '진행 중인 AS 없음' : '')
    };
  }
  function showRinging() {
    var s = S(); if (!s.call || s.call.state !== 'ringing') return;
    var ci = callInfo();
      App.dialog({ title: '전화가 왔습니다', innerTestid: 'incoming-call', dismiss: false,
        desc: esc(F.mask(ci.phone)) + ' · 내선 ' + esc(App.josa(App.me().ext, '으로/로')) + ' 수신 중',
        body: '<dl class="dl tight keep"><dt>고객</dt><dd><b style="font-weight:600">' + esc(ci.name) + '</b>' + (ci.dup ? ' ' + App.badge('같은 번호 ' + ci.dup + '명', 'amber') : '') + '</dd><dt>최근 상담</dt><dd>' + esc(ci.line1) + '</dd>' + (ci.line2 ? '<dt>AS</dt><dd>' + esc(ci.line2) + '</dd>' : '') + '</dl>',
        actions: '<button type="button" class="btn" data-act="decline-call">나중에</button><button type="button" class="btn btn-primary" data-testid="answer-call" data-act="answer-call">받기</button>' });
  }
  App.acts['answer-call'] = function () {
    var s = S(); if (!s.call) return;
    App.closeDialogs();
    s.call.state = 'active'; s.call.answeredAt = Date.now(); App.save();
    var ids = s.call.customerIds;
    if (ids.length === 1) { s.call.customerId = ids[0]; App.save(); App.go('#/customers/' + ids[0]); }
    else if (ids.length > 1) { App.refresh(); dupChooser(ids.map(App.cust), function (id) { s.call.customerId = id; App.save(); App.go('#/customers/' + id); }, '같은 번호 고객 ' + ids.length + '명 — 누구와 통화 중인가요?'); }
    else { App.refresh(); newCustomer(s.call.phone, '', function (id) { s.call.customerId = id; App.save(); App.go('#/customers/' + id); }); }
  };
  App.acts['decline-call'] = function () {
    var s = S(); if (!s.call) return;
    var c = s.call;
    s.calls.unshift({ id: 'CL-' + (s.nextIds.call++), at: App.stamp(), dir: '부재중', customerId: c.customerIds.length === 1 ? c.customerIds[0] : null, phone: c.phone, dur: 0, staff: App.me().id, rec: false });
    s.call = null; App.save(); App.closeDialogs(); App.refresh();
    App.toast('부재중으로 기록했습니다', '통화 기록에서 다시 걸 수 있습니다');
  };
  App.acts['end-call'] = function () {
    var s = S(); if (!s.call) return;
    var c = s.call; var dur = Math.max(1, Math.round((Date.now() - c.answeredAt) / 1000));
    s.calls.unshift({ id: 'CL-' + (s.nextIds.call++), at: App.stamp(), dir: '수신', customerId: c.customerId, phone: c.phone, dur: dur, staff: App.me().id, rec: true });
    s.call = null; App.save(); App.refresh();
    App.toast('통화를 종료했습니다', F.dur(dur) + ' · 녹음 저장 · 통화 기록에 추가');
  };
  function elapsed() { var c = S().call; return c && c.answeredAt ? (Date.now() - c.answeredAt) / 1000 : 0; }
  function activeName() { var c = S().call; var cu = c && c.customerId ? App.cust(c.customerId) : null; return cu ? cu.name : F.mask(c.phone); }
  /* 통화 중: 판 맨 위 통화 막대 */
  App.preContent = function () {
    var s = S(); if (!s.call || s.call.state !== 'active') return '';
    var c = s.call; var away = c.customerId && location.hash !== '#/customers/' + c.customerId;
    return '<div class="callbar" data-testid="call-bar" role="status" aria-label="통화 중"><div class="cb-main">' + App.badge('통화 중', 'zinc') + '<b class="cb-name">' + esc(activeName()) + '</b><span class="muted cb-phone">' + esc(F.mask(c.phone)) + ' · 녹음 중</span><span class="cb-time">경과 <span class="timer" data-timer>' + F.clock(elapsed()) + '</span></span></div>' +
      '<div class="cb-actions">' + (away ? '<a class="btn btn-plain cb-open" href="#/customers/' + c.customerId + '">고객 화면</a>' : '') + '<button type="button" class="btn" data-act="end-call" data-testid="end-call">통화 종료</button></div></div>';
  };
  App.onAfterRender = function () {
    var s = S();
    if (s.call && s.call.state === 'ringing' && s.session && !App.topDialog()) showRinging();
  };
  setInterval(function () { var c = S().call; if (!c || c.state !== 'active') return; document.querySelectorAll('[data-timer]').forEach(function (n) { n.textContent = F.clock(elapsed()); }); }, 1000);

  App.start('counselor');
})();
