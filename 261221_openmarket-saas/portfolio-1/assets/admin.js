/* 담아올림 관리자 화면 (admin.html) */
(function () {
  'use strict';
  var A = App, esc = A.esc, won = A.won, $ = A.$, $$ = A.$$;
  var db = A.load(window.SEED);
  var CFG = {
    docTitle: '담아올림 관리자', brandLabel: '담아올림 관리자',
    user: { name: '박지훈', email: 'ops@example.com', img: 'assets/img/avatar-admin.webp' },
    footer: '<span>시연용 프로토타입 · 샘플 데이터</span><span aria-hidden="true">·</span><a href="index.html#/" data-testid="footer-seller-link">셀러 화면</a>',
    switcher: [
      { label: '셀러 화면', mark: true, href: 'index.html#/', testid: 'switch-seller' },
      { label: '관리자 화면', icon: 'shield', current: true, href: 'admin.html#/members' },
      '-',
      { label: '요금제 설정', icon: 'gear', href: '#/plans' }
    ],
    acctItems: [
      { label: '처리 이력', icon: 'clock', href: '#/audit' },
      '-',
      { label: '로그아웃', icon: 'logout', testid: 'logout', onClick: function () { db.auth.admin = false; A.save(); $('#root').innerHTML = ''; A.go('#/login'); } }
    ],
    nav: [
      { items: [
        { key: 'admin-members', label: '회원 관리', icon: 'users', href: '#/members' },
        { key: 'admin-billing', label: '결제·환불', icon: 'receipt', href: '#/billing' },
        { key: 'admin-plans', label: '요금제 설정', icon: 'sliders', href: '#/plans' },
        { key: 'admin-tickets', label: '문의 처리', icon: 'chat', href: '#/tickets' }
      ] },
      { heading: '바로가기', plain: true, items: [
        { key: 'admin-audit', label: '처리 이력', href: '#/audit' },
        { key: 'admin-m1024', label: '김서윤 · 서윤상회', href: '#/members/M-1024' }
      ] }
    ]
  };
  var PLAN = function (k) { return db.plans[k] ? db.plans[k].name : k; };
  function mem(id) { return db.members.filter(function (m) { return m.id === id; })[0]; }
  function stTone(s) { return s === '정상' || s === '체험 중' ? 'ok' : s === '유예 중' || s === '해지' || s === '해지 예정' ? 'bad' : 'idle'; }
  function on(root, sel, ev, fn) { $$(sel, root).forEach(function (el) { el.addEventListener(ev, function (e) { fn(e, el); }); }); }
  function rowNav(root) { on(root, 'tr[data-href]', 'click', function (e, tr) { if (e.target.closest('a,button,input,label,select,textarea')) return; A.go(tr.getAttribute('data-href')); }); }
  function page(key, title, html, after, narrow) { if (!db.auth.admin) { A.go('#/login'); return; } CFG._narrow = !!narrow; A.page(CFG, key, title, html, after); }
  function audit(member, what) { db.audit.unshift({ at: A.now(), by: '박지훈', member: member, what: what }); }
  function head(title, right) { return '<div class="head-row center"><h1>' + esc(title) + '</h1>' + (right ? '<div class="btns">' + right + '</div>' : '') + '</div>'; }

  function login(via) { db.auth.admin = true; A.save(); $('#root').innerHTML = ''; A.go('#/members'); A.toast('관리자 박지훈 님으로 로그인했습니다'); }
  ['login', 'register', 'forgot', 'verify'].forEach(function (k) { A.route(new RegExp('^/' + k + '$'), function () { A.authPage(k, { onLogin: login }); }); });

  /* M1 회원 관리 */
  var MQ = { q: '', plan: 'all' };
  A.route(/^\/members$/, function () {
    var list = db.members.filter(function (m) { return (!MQ.q || (m.name + m.shop + m.email + m.id).indexOf(MQ.q) >= 0) && (MQ.plan === 'all' || m.plan === MQ.plan); });
    var paid = db.members.filter(function (m) { return m.plan !== 'free'; }).length;
    page('admin-members', '회원 관리', '<h1>회원 관리</h1>' +
      '<div class="stats mt32">' + A.stat({ title: '전체 회원', value: db.members.length + '명', badge: '+2', tone: 'ok', note: '이번 달 가입' }) + A.stat({ title: '유료 구독', value: paid + '명', badge: Math.round(paid / db.members.length * 1000) / 10 + '%', tone: 'idle', note: '전체 대비' }) + A.stat({ title: '유예 중', value: db.members.filter(function (m) { return m.state === '유예 중'; }).length + '명', badge: '결제 실패', tone: 'bad', note: '3일 뒤 읽기 전용', href: '#/billing' }) + A.stat({ title: '해지 예정', value: db.members.filter(function (m) { return m.state === '해지 예정'; }).length + '명', badge: '주기 끝까지 이용', tone: 'idle', note: '' }) + '</div>' +
      '<div class="toolbar mt48"><div class="search">' + A.icon('search') + '<input class="inp" type="search" data-testid="list-search" placeholder="이름·상호·이메일·회원번호" aria-label="회원 검색" value="' + esc(MQ.q) + '"></div>' + A.select([['all', '플랜 전체'], ['free', '무료 체험'], ['basic', '베이직'], ['pro', '프로'], ['business', '비즈니스']], MQ.plan, ' id="mplan" aria-label="플랜"') + '<span class="meta num" style="margin-left:auto">' + list.length + '명</span></div>' +
      '<div class="mt16">' + (list.length ? A.table(['회원번호', '이름 · 상호', '이메일', '플랜', '상태', { t: '상품 수', cls: 'r' }, { t: 'AI 크레딧', cls: 'r' }, '가입일'], list.map(function (m) { return '<tr data-href="#/members/' + m.id + '"><td><a class="rowlink" href="#/members/' + m.id + '">' + m.id + '</a></td><td>' + esc(m.name) + ' <span class="mut">· ' + esc(m.shop) + '</span></td><td class="mut">' + esc(m.email) + '</td><td data-testid="member-plan-' + m.id + '">' + PLAN(m.plan) + '</td><td>' + A.badge(m.state, stTone(m.state)) + '</td><td class="r">' + A.n(m.products) + '</td><td class="r">' + m.credits + '</td><td class="num mut">' + m.joined + '</td></tr>'; }), ' data-testid="member-table"') : '<table data-testid="member-table" hidden></table><div class="empty">「' + esc(MQ.q) + '」 검색 결과가 없습니다 · <button type="button" class="tlink" data-act="clear">검색어 지우기</button></div>') + '</div>',
      function (pg) {
        rowNav(pg);
        var s = $('[data-testid=list-search]', pg);
        s.addEventListener('input', function () { MQ.q = s.value.trim(); var pos = s.selectionStart; A.render(); var n = $('[data-testid=list-search]'); n.focus(); n.setSelectionRange(pos, pos); });
        $('#mplan', pg).addEventListener('change', function (e) { MQ.plan = e.target.value; A.render(); });
        var c = $('[data-act=clear]', pg); if (c) c.addEventListener('click', function () { MQ.q = ''; A.render(); });
      });
  });

  /* M2 회원 상세 */
  A.route(/^\/members\/(M-\d+)$/, function (id) {
    var m = mem(id); if (!m) { A.go('#/members'); return; }
    var hist = db.audit.filter(function (a) { return a.member === id; });
    var pays = db.payments.filter(function (p) { return p.member === id; });
    if (id === 'M-1024') { m.plan = db.billing.plan; m.credits = db.credits; m.card = db.billing.card; }
    var key = id === 'M-1024' ? 'admin-m1024' : 'admin-members';
    page(key, m.name + ' 회원', '<a class="back" href="#/members" data-testid="back-link">' + A.icon('chevLeft') + '회원 관리</a>' +
      '<div class="dh-t mt16" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><h1>' + esc(m.name) + ' · ' + esc(m.shop) + '</h1><span class="badge ' + stTone(m.state) + '" data-testid="status-badge">' + m.state + '</span></div>' +
      '<div class="head-row center mt8"><div class="metaline meta"><span>' + A.icon('tag') + '<span data-testid="member-plan">' + PLAN(m.plan) + ' 플랜</span></span><span>' + A.icon('card') + esc(m.card) + '</span><span>' + A.icon('calendar') + '<span class="num">가입 ' + m.joined + '</span></span></div>' +
      '<div class="btns">' + A.btn('환불', { variant: 'outline', act: 'refund' }) + A.btn('플랜 변경', { variant: 'primary', testid: 'admin-plan-change' }) + '<button type="button" class="btn outline icon" aria-label="더 보기" aria-haspopup="menu" aria-expanded="false" data-act="more">' + A.icon('dots') + '</button></div></div>' +
      '<h2 class="h2 mt48">구독</h2><div class="sec-line"></div><dl class="dl"><dt>플랜</dt><dd>' + PLAN(m.plan) + ' · ' + won(db.plans[m.plan] ? db.plans[m.plan].price : 0) + '/월</dd><dt>상태</dt><dd>' + m.state + (m.state === '유예 중' ? ' · 2026.12.22까지 유예' : '') + '</dd><dt>AI 크레딧</dt><dd class="num" data-testid="member-credits">' + m.credits + '</dd><dt>쿠폰</dt><dd>' + (m.coupon ? esc(m.coupon) : '<span class="muted">없음</span>') + '</dd><dt>결제수단</dt><dd>' + esc(m.card) + '</dd></dl>' +
      '<h2 class="h2 mt48">데이터 요약</h2><div class="sec-line"></div><dl class="dl"><dt>상품</dt><dd class="num">' + A.n(m.products) + '개</dd><dt>마켓 계정</dt><dd class="num">' + m.accounts + '개</dd><dt>판매정책</dt><dd class="num">' + m.policies + '개</dd><dt>데이터 범위</dt><dd>이 회원의 데이터만 집계(회원별 분리 저장)</dd></dl>' +
      '<h2 class="h2 mt48">처리 이력</h2><div class="mt16">' + (hist.length ? A.table(['일시', '처리자', '내용'], hist.map(function (a) { return '<tr><td class="num mut">' + a.at + '</td><td>' + esc(a.by) + '</td><td>' + esc(a.what) + '</td></tr>'; })) : '<div class="empty">처리 이력이 없습니다.</div>') + '</div>' +
      (pays.length ? '<h2 class="h2 mt48">결제</h2><div class="mt16">' + A.table(['결제번호', '일시', { t: '금액', cls: 'r' }, '결과'], pays.map(function (p) { return '<tr><td class="mut">' + p.id + '</td><td class="num">' + p.at + '</td><td class="r">' + won(p.amt) + '</td><td>' + A.badge(p.result, p.result === '성공' ? 'ok' : p.result === '실패' ? 'bad' : 'idle') + '</td></tr>'; })) + '</div>' : ''),
      function (pg) {
        function commit(msg, what) { audit(id, what); if (id === 'M-1024') { db.billing.plan = m.plan; db.credits = m.credits; } A.save(); A.render(); A.toast(msg); }
        $('[data-testid=admin-plan-change]', pg).addEventListener('click', function () {
          A.modal({ title: m.name + ' 회원 플랜 변경', desc: '결제 없이 수동으로 바꿉니다. 셀러 화면의 구독·결제에도 바로 반영됩니다.', ok: '변경', okId: 'admin-plan-confirm',
            body: '<div class="field"><label class="label" for="ap">플랜</label>' + A.select(['free', 'basic', 'pro', 'business'].map(function (k) { return [k, PLAN(k) + ' · ' + won(db.plans[k].price) + '/월']; }), m.plan === 'business' ? 'pro' : 'business', ' id="ap" data-testid="admin-plan-select"') + '</div><div class="field mt16"><label class="label" for="ar">사유</label><input class="inp" id="ar" value="대량 등록 지원(운영 판단)"></div>',
            onOk: function (mm) { var k = $('#ap', mm).value, old = PLAN(m.plan); if (k === m.plan) return; m.plan = k; commit('플랜을 ' + PLAN(k) + '(으)로 바꿨습니다 · 회원 목록에 반영', '플랜 변경 ' + old + ' → ' + PLAN(k) + ' (' + $('#ar', mm).value + ')'); } });
        });
        $('[data-act=refund]', pg).addEventListener('click', function () {
          var last = db.payments.filter(function (p) { return p.member === id && p.result === '성공' && p.amt; })[0];
          A.modal({ title: '환불', desc: last ? last.id + ' · ' + won(last.amt) + ' 결제를 환불합니다. 되돌릴 수 없습니다.' : '환불할 결제가 없습니다.', ok: last ? won(last.amt) + ' 환불' : false, danger: true, okId: 'refund-confirm', cancel: last ? '취소' : '닫기',
            onOk: function () { last.result = '환불'; commit(won(last.amt) + '을 환불했습니다', last.id + ' 환불 ' + won(last.amt)); } });
        });
        var more = $('[data-act=more]', pg);
        more.addEventListener('click', function () {
          A.openMenu(more, [
            { label: 'AI 크레딧 지급', icon: 'sparkle', onClick: function () { A.modal({ title: 'AI 크레딧 지급', ok: '지급', okId: 'credit-confirm', body: '<div class="field"><label class="label" for="cr">지급할 크레딧</label><div class="suffix"><input class="inp" id="cr" inputmode="numeric" value="20"><span class="unit">개</span></div></div>', onOk: function (mm) { var n = +$('#cr', mm).value || 0; if (n <= 0) return false; m.credits += n; commit('AI 크레딧 ' + n + '을 지급했습니다 · 잔여 ' + m.credits, 'AI 크레딧 ' + n + ' 지급'); } }); } },
            { label: '쿠폰 지급', icon: 'tag', onClick: function () { A.modal({ title: '쿠폰 지급', ok: '지급', body: '<div class="field"><label class="label" for="cp">쿠폰</label>' + A.select(['다음 결제 20% 할인', '1개월 무료', '전송 한도 +2,000건(이번 달)'], '다음 결제 20% 할인', ' id="cp"') + '</div>', onOk: function (mm) { m.coupon = $('#cp', mm).value; commit('「' + m.coupon + '」 쿠폰을 지급했습니다', '쿠폰 지급 — ' + m.coupon); } }); } },
            '-',
            { label: '강제 해지', icon: 'x', onClick: function () { A.modal({ title: m.name + ' 회원을 강제 해지할까요?', desc: '즉시 무료 플랜(읽기 전용)으로 바뀌고 정기결제가 멈춥니다. 상품 데이터는 30일 보관 후 삭제됩니다.', ok: '강제 해지', danger: true, okId: 'force-cancel', onOk: function () { m.state = '해지'; m.plan = 'free'; commit(m.name + ' 회원을 해지했습니다', '강제 해지(운영 정책 위반 확인)'); } }); } }
          ], 'right');
        });
      });
  });

  /* M3 결제·환불 */
  A.route(/^\/billing$/, function () {
    page('admin-billing', '결제·환불', '<h1>결제·환불</h1><p class="meta mt8">정기결제는 매월 결제일 09:00에 실행됩니다. 실패하면 회원에게 알림을 보내고 ' + db.graceDays + '일 유예한 뒤 무료 플랜(읽기 전용)으로 바꿉니다.</p>' +
      '<div class="mt24">' + A.table(['결제번호', '회원', '플랜', { t: '금액', cls: 'r' }, '결과', '일시', { t: '', cls: 'r' }], db.payments.map(function (p, i) { var m = mem(p.member); return '<tr><td class="mut">' + p.id + '</td><td><a class="rowlink" href="#/members/' + p.member + '">' + esc(m ? m.name : p.member) + '</a></td><td>' + p.plan + '</td><td class="r">' + won(p.amt) + '</td><td>' + A.badge(p.result + (p.reason ? ' · ' + p.reason : ''), p.result === '성공' ? 'ok' : p.result === '실패' ? 'bad' : 'idle') + (p.grace ? '<div class="small muted">유예 ' + db.graceDays + '일 · ' + p.grace + '까지</div>' : '') + '</td><td class="num mut">' + p.at + '</td><td class="r">' + (p.result === '실패' ? A.btn('유예 연장', { variant: 'outline', attrs: ' data-grace="' + i + '"' }) : p.result === '성공' && p.amt ? A.btn('환불', { variant: 'plain', attrs: ' data-refund="' + i + '"' }) : A.btn('영수증', { variant: 'plain', attrs: ' data-rc="' + i + '"' })) + '</td></tr>'; }), ' data-testid="payment-table"') + '</div>',
      function (pg) {
        on(pg, '[data-grace]', 'click', function (e, b) { var p = db.payments[+b.getAttribute('data-grace')]; p.grace = '2026.12.25'; audit(p.member, '결제 유예 연장 → 2026.12.25'); A.save(); A.render(); A.toast('유예를 2026.12.25까지 늘렸습니다'); });
        on(pg, '[data-refund]', 'click', function (e, b) { var p = db.payments[+b.getAttribute('data-refund')]; A.modal({ title: p.id + ' 환불', desc: won(p.amt) + '을 환불합니다. 되돌릴 수 없습니다.', ok: '환불', danger: true, onOk: function () { p.result = '환불'; audit(p.member, p.id + ' 환불 ' + won(p.amt)); A.save(); A.render(); A.toast(won(p.amt) + '을 환불했습니다'); } }); });
        on(pg, '[data-rc]', 'click', function (e, b) { var p = db.payments[+b.getAttribute('data-rc')]; A.modal({ title: '영수증 ' + p.id, ok: false, cancel: '닫기', body: '<dl class="dl" style="grid-template-columns:120px 1fr"><dt>회원</dt><dd>' + esc((mem(p.member) || {}).name || p.member) + '</dd><dt>플랜</dt><dd>' + p.plan + '</dd><dt>금액</dt><dd>' + won(p.amt) + '</dd><dt>결과</dt><dd>' + p.result + '</dd><dt>일시</dt><dd>' + p.at + '</dd></dl>' }); });
      });
  });

  /* M4 요금제 설정 */
  A.route(/^\/plans$/, function () {
    var keys = ['free', 'basic', 'pro', 'business'], f = [['price', '월 요금', '원'], ['collect', '수집', '건'], ['send', '전송', '건'], ['markets', '마켓 수', '곳'], ['credits', 'AI 크레딧', '개'], ['sched', '업데이트 최소 주기', '시간']];
    page('admin-plans', '요금제 설정', '<h1>요금제 설정</h1><p class="meta mt8">월 한도입니다. 저장하면 셀러 화면의 플랜 비교와 사용량 한도에 바로 반영됩니다.</p>' +
      '<form id="pf" novalidate><div class="mt24">' + A.table(['플랜'].concat(f.map(function (x) { return { t: x[1] + ' <span class="muted" style="font-weight:400">(' + x[2] + ')</span>', cls: 'r' }; })), keys.map(function (k) { var p = db.plans[k]; return '<tr><td><b style="font-weight:500">' + p.name + '</b></td>' + f.map(function (x) { return '<td class="r" style="min-width:128px"><input class="inp num-r" inputmode="numeric" data-k="' + k + '" data-f="' + x[0] + '" value="' + p[x[0]] + '" aria-label="' + p.name + ' ' + x[1] + '(' + x[2] + ')"></td>'; }).join('') + '</tr>'; }), ' data-testid="plan-limits"') + '</div>' +
      '<div class="form-actions mt24">' + A.btn('되돌리기', { variant: 'plain', act: 'revert' }) + A.btn('변경 사항 저장', { variant: 'primary', type: 'submit', testid: 'plans-save' }) + '</div></form>',
      function (pg) {
        $('[data-act=revert]', pg).addEventListener('click', function () { A.render(); A.toast('저장된 값으로 되돌렸습니다'); });
        $('#pf', pg).addEventListener('submit', function (e) {
          e.preventDefault(); var n = 0;
          $$('[data-k]', pg).forEach(function (i) { var v = +i.value.replace(/[^\d]/g, '') || 0, p = db.plans[i.getAttribute('data-k')], fk = i.getAttribute('data-f'); if (p[fk] !== v) { p[fk] = v; n++; } });
          audit('—', '요금제 한도 ' + n + '개 항목 변경'); A.save(); A.render(); A.toast(n ? '한도 ' + n + '개 항목을 저장했습니다 · 셀러 화면에 반영' : '바뀐 값이 없습니다');
        });
      });
  });

  /* M5 문의 처리 */
  A.route(/^\/tickets$/, function () {
    page('admin-tickets', '문의 처리', '<h1>문의 처리</h1><p class="meta mt8">상태를 바꾸면 셀러 화면의 문의 목록에 바로 반영됩니다.</p>' +
      '<div class="mt24">' + A.table(['번호', '회원', '제목', '유형', '상태', '작성일', { t: '', cls: 'r' }], db.tickets.map(function (t, i) { var m = mem(t.member); return '<tr><td class="mut">' + t.id + '</td><td>' + esc(m ? m.name : t.member) + '</td><td style="white-space:normal;min-width:240px">' + esc(t.title) + (t.attach ? ' <span class="small muted">· ' + esc(t.attach) + '</span>' : '') + '</td><td>' + t.type + '</td><td style="width:150px">' + A.select(['접수됨', '처리 중', '완료'], t.status, ' data-ts="' + i + '" aria-label="' + t.id + ' 상태"') + '</td><td class="num mut">' + t.at + '</td><td class="r">' + A.btn('답변', { variant: 'outline', attrs: ' data-rep="' + i + '"' }) + '</td></tr>'; }), ' data-testid="admin-ticket-table"') + '</div>',
      function (pg) {
        on(pg, '[data-ts]', 'change', function (e, s) { var t = db.tickets[+s.getAttribute('data-ts')]; t.status = s.value; audit(t.member, t.id + ' 상태 → ' + s.value); A.save(); A.toast(t.id + ' 상태를 「' + s.value + '」(으)로 바꿨습니다'); });
        on(pg, '[data-rep]', 'click', function (e, b) { var t = db.tickets[+b.getAttribute('data-rep')]; A.modal({ title: t.id + ' 답변', desc: esc(t.title), ok: '답변 저장', body: '<label class="label" for="rp">답변</label><textarea class="ta mt8" id="rp" rows="4">' + esc(t.reply || '') + '</textarea>', onOk: function (m) { t.reply = $('#rp', m).value; if (t.status === '접수됨') t.status = '처리 중'; audit(t.member, t.id + ' 답변 등록'); A.save(); A.render(); A.toast(t.id + '에 답변을 저장했습니다'); } }); });
      });
  });

  /* M6 처리 이력 */
  var AQ = '';
  A.route(/^\/audit$/, function () {
    var list = db.audit.filter(function (a) { return !AQ || (a.what + a.member + a.by).indexOf(AQ) >= 0; });
    page('admin-audit', '처리 이력', '<h1>처리 이력</h1><div class="toolbar"><div class="search">' + A.icon('search') + '<input class="inp" type="search" data-testid="list-search" placeholder="회원번호·내용 검색" aria-label="처리 이력 검색" value="' + esc(AQ) + '"></div></div>' +
      '<div class="mt16">' + A.table(['일시', '처리자', '회원', '내용'], list.map(function (a) { var m = mem(a.member); return '<tr><td class="num mut">' + a.at + '</td><td>' + esc(a.by) + '</td><td>' + (m ? '<a class="rowlink" href="#/members/' + m.id + '">' + esc(m.name) + ' · ' + m.id + '</a>' : '<span class="mut">요금제</span>') + '</td><td>' + esc(a.what) + '</td></tr>'; }), ' data-testid="audit-table"') + '</div>' + (list.length ? '' : '<div class="empty">「' + esc(AQ) + '」 검색 결과가 없습니다</div>'),
      function (pg) { var s = $('[data-testid=list-search]', pg); s.addEventListener('input', function () { AQ = s.value.trim(); var pos = s.selectionStart; A.render(); var n = $('[data-testid=list-search]'); n.focus(); n.setSelectionRange(pos, pos); }); });
  });

  A.route(/^\/$/, function () { A.go('#/members'); });
  A.homeHash = '#/members';
  A.start();
})();
