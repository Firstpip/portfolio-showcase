/* 통합관리 — 껍데기(상단 띠·옆 메뉴·바닥글·경로)와 공통 도우미. 화면은 admin-screens.js·admin-ops.js */
(function () {
  'use strict';
  var D = Data, U = UI, ic = U.icon, esc = U.esc;
  var A = window.Admin = { screens: {} };
  if (!U.guard('admin', 'admin.html')) { A.blocked = true; return; }
  var NAV = [
    { group: '운영', items: [['home', '전 매장 현황', 'home'], ['stats', '통계', 'chart']] },
    { group: '매출·매입', items: [['sales', '매출', 'won'], ['purchases', '매입', 'truck']] },
    { group: '재고·메뉴', items: [['stock', '재고', 'box'], ['menus', '메뉴', 'utensils']] },
    { group: '직원', items: [['staff', '직원', 'users'], ['contracts', '근로계약', 'sign'], ['schedule', '근무표', 'sched'], ['leaves', '휴가', 'leave'], ['attendance', '근태', 'clock'], ['payroll', '급여', 'wallet']] },
    { group: '설정', items: [['stores', '매장 관리', 'building']] }
  ];
  var TITLES = {}, GROUP = {}, ICONS = {};
  NAV.forEach(function (g) { g.items.forEach(function (it) { TITLES[it[0]] = it[1]; GROUP[it[0]] = g.group; ICONS[it[0]] = it[2]; }); });
  A.TITLES = TITLES;

  /* ---------- 세션: 계정·조직 ---------- */
  function sess() { return U.session('admin'); }
  A.role = function () { return sess().role === 'owner' ? 'owner' : 'hq'; };
  A.org = function () { if (A.role() === 'owner') return 'SS'; var o = sess().org || 'ALL'; return o === 'ALL' || D.db().idx.store[o] ? o : 'ALL'; };
  A.setOrg = function (o) { var s = sess(); s.org = o; U.setSession('admin', s); A.render(); };
  A.setRole = function (r) { var s = sess(); s.role = r; if (r === 'owner') s.org = 'SS'; else s.org = 'ALL'; U.setSession('admin', s); location.hash = '#/home'; A.render(); };
  A.user = function () { return A.role() === 'owner' ? D.OWNER_USER : D.ADMIN_USER; };
  A.stores = function () { var o = A.org(); return D.db().stores.filter(function (s) { return o === 'ALL' || s.id === o; }); };
  A.orgName = function () { var o = A.org(); return o === 'ALL' ? '누리외식 전체 매장 ' + D.db().stores.length + '곳' : D.db().idx.store[o].name; };

  /* ---------- 공통 도우미 ---------- */
  A.head = function (key, actions, sub) {
    return '<div class="crumb">통합관리' + ic('chevR') + esc(GROUP[key]) + (sub ? ic('chevR') + esc(sub) : '') + '</div><div class="phead"><h1>' + esc(TITLES[key]) + '</h1>' + (actions ? '<div class="acts">' + actions + '</div>' : '') + '</div>';
  };
  // 매장 하나가 필요한 화면(재고·메뉴·급여): 전체 매장이면 매장 칩, 아니면 그 매장
  var pickStore = {};
  A.storePick = function (key) {
    var o = A.org(); if (o !== 'ALL') return o;
    var sid = pickStore[key] || 'SS'; if (!D.db().idx.store[sid]) sid = 'SS'; return sid;
  };
  A.storeChips = function (key) {
    if (A.org() !== 'ALL') return '';
    var sid = A.storePick(key);
    return '<div class="chips" style="margin-bottom:16px" role="group" aria-label="매장 고르기">' + D.db().stores.map(function (s) { return '<button type="button" class="cchip" data-pick-store="' + s.id + '" aria-pressed="' + (s.id === sid) + '">' + esc(s.short || s.name) + '</button>'; }).join('') + '</div>';
  };
  A.bindStoreChips = function (main, key) { main.querySelectorAll('[data-pick-store]').forEach(function (b) { b.onclick = function () { pickStore[key] = b.getAttribute('data-pick-store'); A.render(); }; }); };
  var MON = D.TODAY - D.monIdx(D.TODAY);
  A.periods = { today: ['오늘', D.TODAY, D.TODAY], yesterday: ['어제', D.TODAY - 1, D.TODAY - 1], week: ['이번 주', MON, D.TODAY], lastweek: ['지난주', MON - 7, MON - 1], month: ['이번 달', D.DEC1, D.TODAY] };
  // 비교 기간: 같은 요일 기준 7일(또는 7의 배수) 앞. 기록 시작(11.25, 최근 30일) 전으로 넘어가면 비교하지 않는다(null)
  // 이전 기간이 기록 범위(최근 30일) 밖일 때의 문구 — 홈·매출·통계가 같은 문구를 쓴다
  A.noPrev = function () { return '비교할 이전 기록 없음(' + U.md(D.ORD_FROM) + '부터 집계)'; };
  A.prevRange = function (d0, d1) { if (d0 === D.DEC1 && d1 - d0 > 6) return d0 - 30 < D.ORD_FROM ? null : [d0 - 30, d1 - 30]; var sh = Math.max(7, Math.ceil((d1 - d0 + 1) / 7) * 7); return d0 - sh < D.ORD_FROM ? null : [d0 - sh, d1 - sh]; };
  A.iso = function (d) { var x = D.ymd(d); return x.y + '-' + String(x.m).padStart(2, '0') + '-' + String(x.d).padStart(2, '0'); };
  A.fromIso = function (s) { var p = s.split('-'); return D.dayFrom(+p[0], +p[1], +p[2]); };
  A.dateSel = function (attrs, val, d0, d1, cls, stepDays) {
    var h = '<select class="' + (cls || 'select') + '" ' + attrs + '>';
    for (var d = d0; d <= d1; d += (stepDays || 1)) h += '<option value="' + A.iso(d) + '"' + (d === val ? ' selected' : '') + '>' + U.date(d) + ' (' + U.wd(d) + ')</option>';
    if (stepDays && (val - d0) % stepDays) h += '<option value="' + A.iso(val) + '" selected>' + U.date(val) + ' (' + U.wd(val) + ')</option>';
    return h + '</select>';
  };
  A.timeSel = function (attrs, val, step, allowEmpty) {
    var h = '<select class="select" ' + attrs + '>' + (allowEmpty ? '<option value=""' + (val == null ? ' selected' : '') + '>기록 없음</option>' : '');
    var seen = false;
    for (var m = 5 * 60; m <= 24 * 60; m += step) { if (val != null && !seen && val < m && val > m - step) { h += '<option value="' + U.time(val) + '" selected>' + U.time(val) + '</option>'; seen = true; } h += '<option value="' + (m === 1440 ? '24:00' : U.time(m)) + '"' + (m === val ? ' selected' : '') + '>' + (m === 1440 ? '24:00' : U.time(m)) + '</option>'; }
    return h + '</select>';
  };
  A.storeName = function (id) { var s = D.db().idx.store[id]; return s ? (s.short || s.name) : id; };
  A.staffName = function (id) { var s = D.db().idx.staff[id]; return s ? s.name : id; };
  A.statusBadge = function (st) {
    var map = { '입고 대기': ['badge-blue', 'hourglass'], '입고 완료': ['', 'check'], '승인 대기': ['badge-blue', 'hourglass'], '승인': ['', 'check'], '반려': ['badge-red', 'x'], '작성 중': ['badge-line', 'edit'], '서명 요청': ['badge-blue', 'send'], '서명 완료': ['', 'check'], '만료 예정': ['badge-red', 'alert'], '만료': ['badge-line', 'clock'], '재직': ['', 'check'], '퇴사': ['badge-line', 'logout'], '확정': ['', 'check'], '작성 중 ': ['badge-blue', 'edit'], '영업 중': ['', 'check'], '오픈 예정': ['badge-line', 'clock'] };
    var m = map[st] || ['', 'info'];
    return '<span class="badge ' + m[0] + '">' + ic(m[1]) + esc(st) + '</span>';
  };
  var pageState = {};
  A.state = function (key, def) { if (!pageState[key]) pageState[key] = Object.assign({}, def); return pageState[key]; };

  /* ---------- 껍데기 ---------- */
  var app = document.getElementById('app');
  var tb = U.topbar({
    page: 'admin', store: '', user: A.user(),
    onMenu: function () { if (matchMedia('(max-width: 760px)').matches) openDrawer(); else { document.body.classList.toggle('side-collapsed'); } },
    notifs: notifs
  });
  document.body.insertBefore(tb, app);
  var shell = document.createElement('div'); shell.className = 'admin-shell';
  shell.innerHTML = '<nav class="sidenav" data-testid="sidenav" aria-label="통합관리 메뉴"></nav><div class="admin-main"><div id="screen"></div><footer class="footer"><a href="index.html">매장 POS 열기</a><a href="kds.html">주방 화면 열기</a><a href="#/stores">매장 관리</a><span class="f-note">시연용 프로토타입 · 샘플 데이터 · 오늘상(가상 제품) · 누리외식(가상 고객)</span><span data-reset-zone style="display:block;width:100%;height:1px"></span></footer></div>';
  app.appendChild(shell);
  var side = shell.querySelector('.sidenav');

  function navHtml(cur, drawerMode) {
    var role = A.role();
    var org = A.org();
    var orgBtn = '<button type="button" class="sn-org" data-org ' + (role === 'owner' ? 'disabled' : 'aria-haspopup="true" aria-expanded="false"') + '>' + ic('store') + '<span>' + esc(org === 'ALL' ? '전체 매장' : D.db().idx.store[org].name) + '<small>' + (role === 'owner' ? '점주 계정 · 자기 매장' : '조직 전환') + '</small></span>' + (role === 'owner' ? '' : ic('chevD')) + '</button>';
    var h = (drawerMode ? '' : '<div class="sn-title">통합관리</div>') + (drawerMode ? '<div class="dorg">' + orgBtn + '</div>' : orgBtn);
    NAV.forEach(function (g) {
      var items = g.items.filter(function (it) { return !(role === 'owner' && it[0] === 'stores'); });
      if (!items.length) return;
      h += drawerMode ? '<div class="dgroup">' + g.group + '</div>' : '<div class="sn-group">' + g.group + '</div>';
      items.forEach(function (it) {
        h += drawerMode ? '<a class="dsmall ' + (it[0] === cur ? 'is-on' : '') + '" href="#/' + it[0] + '" ' + (it[0] === cur ? 'aria-current="page"' : '') + '>' + ic(it[2]) + it[1] + '</a>'
          : '<a class="sn-item ' + (it[0] === cur ? 'is-on' : '') + '" href="#/' + it[0] + '" data-nav="' + it[0] + '" ' + (it[0] === cur ? 'aria-current="page"' : '') + '>' + it[1] + '</a>';
      });
    });
    var other = role === 'owner' ? '본사 관리자 ' + D.ADMIN_USER.name : '성수점 점주 ' + D.OWNER_USER.name;
    h += (drawerMode ? '<div class="dgroup">계정</div><div style="padding:0 16px">' : '<div class="sn-sep"></div>') + '<button type="button" class="sn-account" data-switch>' + ic('swap') + '계정 전환</button><div class="sn-who">' + esc(U.josa(other, '으로/로')) + ' 바꿔요</div>' + (drawerMode ? '</div>' : '');
    return h;
  }
  function bindNav(root) {
    var ob = root.querySelector('[data-org]:not([disabled])');
    if (ob) ob.onclick = function () {
      var org = A.org();
      var html = '<div class="pop-title">조직 전환</div>' + [['ALL', '전체 매장', D.db().stores.length + '곳 합계']].concat(D.db().stores.map(function (s) { return [s.id, s.name, s.type]; })).map(function (x) {
        return '<button type="button" class="pop-item" data-o="' + x[0] + '" aria-pressed="' + (x[0] === org) + '">' + (x[0] === org ? ic('check') : '<span class="ico"></span>') + '<span><b style="font-weight:600">' + esc(x[1]) + '</b> <span class="small muted">' + esc(x[2]) + '</span></span></button>';
      }).join('');
      var p = U.popover(ob, html, 300); if (!p) return;
      p.querySelectorAll('[data-o]').forEach(function (b) { b.onclick = function () { U.closePop(); var dr = document.querySelector('.drawer'); if (dr) { document.querySelector('.drawer-scrim').click(); } A.setOrg(b.getAttribute('data-o')); U.toast(b.getAttribute('data-o') === 'ALL' ? '전체 매장으로 바꿨어요' : U.josa(D.db().idx.store[b.getAttribute('data-o')].name, '으로/로') + ' 바꿨어요', 'store'); }; });
    };
    var sw = root.querySelector('[data-switch]');
    if (sw) sw.onclick = function () {
      var next = A.role() === 'owner' ? 'hq' : 'owner';
      var u = next === 'owner' ? D.OWNER_USER : D.ADMIN_USER;
      U.confirm({ title: u.name + ' 계정으로 바꿀까요?', body: next === 'owner' ? '성수점 점주 계정은 성수점 기록만 보이고 매장 관리 메뉴가 없어요.' : '본사 관리자 계정은 전체 매장을 보고 매장을 추가할 수 있어요.', ok: '계정 전환' }).then(function (ok) {
        if (!ok) return; var dr = document.querySelector('.drawer-scrim'); if (dr) dr.click(); A.setRole(next); location.reload();
      });
    };
  }
  function openDrawer() {
    var d = U.drawer({ title: '통합관리', html: '<div class="dnav">' + navHtml(cur(), true) + '</div>' });
    bindNav(d.el);
  }
  function notifs() {
    var d = D.db(), out = [], ids = D.storeIds(A.org());
    var set = {}; ids.forEach(function (i) { set[i] = 1; });
    var pl = d.leaves.filter(function (l) { return set[l.storeId] && l.status === '승인 대기'; });
    if (pl.length) out.push({ id: 'leave-' + pl.map(function (l) { return l.id; }).join(','), title: '휴가 승인 대기 ' + pl.length + '건', sub: pl.map(function (l) { return A.staffName(l.staffId); }).join(', '), href: '#/leaves', ic: 'leave' });
    var pp = d.purchases.filter(function (p) { return set[p.storeId] && p.status === '입고 대기'; });
    if (pp.length) out.push({ id: 'pur-' + pp.length + '-' + pp[0].id, title: '입고 대기 매입 ' + pp.length + '건', sub: '도착한 물품은 매입에서 입고 확정해요', href: '#/purchases', ic: 'truck' });
    var low = 0; ids.forEach(function (sid) { low += D.lowItems(sid).length; });
    if (low) out.push({ id: 'low-' + low + '-' + D.TODAY, title: '재고 부족 품목 ' + low + '개', sub: '안전재고 아래로 내려간 품목이 있어요', href: '#/stock', ic: 'alert', warn: true });
    var cs = d.contracts.filter(function (c) { return set[c.storeId] && (c.status === '서명 요청' || c.status === '만료 예정'); });
    if (cs.length) out.push({ id: 'con-' + cs.length, title: '확인할 근로계약 ' + cs.length + '건', sub: '서명 요청·만료 예정 계약', href: '#/contracts', ic: 'sign' });
    return out;
  }
  function cur() { var h = (location.hash || '').replace('#/', '').split('?')[0]; return TITLES[h] ? (A.role() === 'owner' && h === 'stores' ? 'home' : h) : 'home'; }
  A.cur = cur;

  var resetObserver = null;
  function setupResetZone() {
    // 본문 오른쪽 여백이 초기화 단추 폭보다 좁은 폭(1431px 이하): 단추는 바닥글 구역이 보일 때만 보인다(구역 단위로 숨김)
    var btn = document.getElementById('kit-reset'); var zone = document.querySelector('[data-reset-zone]');
    if (!btn || !zone || !('IntersectionObserver' in window)) return;
    var mq = matchMedia('(max-width: 1431px)');
    var vis = false;
    function apply() { btn.style.display = (!mq.matches || vis) ? '' : 'none'; }
    resetObserver = new IntersectionObserver(function (es) { vis = es[0].isIntersecting; apply(); }, { rootMargin: '0px 0px 0px 0px' });
    resetObserver.observe(zone); mq.addEventListener('change', apply); apply();
  }

  A.render = function () {
    var key = cur();
    var u = A.user();
    tb.querySelector('.tb-store').textContent = A.orgName();
    tb.setScreen(TITLES[key]); tb.refresh();
    side.innerHTML = navHtml(key, false); bindNav(side);
    var main = document.createElement('main'); main.setAttribute('data-screen', key); main.id = 'main';
    var page = document.createElement('div'); page.className = 'page'; main.appendChild(page);
    var fn = A.screens[key];
    try { fn(page); } catch (e) { console.error(e); page.innerHTML = '<div class="empty">' + ic('alert') + '화면을 그리지 못했어요</div>'; }
    if (key === 'home') {
      var ml = document.createElement('section'); ml.className = 'menu-list'; ml.setAttribute('aria-label', '전체 메뉴');
      ml.innerHTML = '<h2 class="sec-title" style="margin-bottom:8px">전체 메뉴</h2><div class="mnav-list">' + NAV.map(function (g) { return g.items.filter(function (it) { return it[0] !== 'home' && !(A.role() === 'owner' && it[0] === 'stores'); }).map(function (it) { return '<a href="#/' + it[0] + '">' + ic(it[2]) + it[1] + ic('chevR', 'ico-20') + '</a>'; }).join(''); }).join('') + '</div>';
      page.appendChild(ml);
    }
    var old = document.getElementById('main');
    var holder = shell.querySelector('#screen');
    holder.innerHTML = ''; holder.appendChild(main);
    if (A._scrollTop != null) { window.scrollTo(0, A._scrollTop); A._scrollTop = null; }
  };
  A.rerender = function () { A._scrollTop = window.scrollY; A.render(); };
  // 계정 메뉴 이름 갱신
  var accName = tb.querySelector('.tb-name'); if (accName) accName.textContent = A.user().name;
  var accImg = tb.querySelector('[data-testid=account-menu] .avatar'); if (accImg) accImg.src = 'assets/img/' + A.user().photo + '.webp';

  document.addEventListener('DOMContentLoaded', function () { });
  window.addEventListener('hashchange', function () { window.scrollTo(0, 0); A.render(); });
  D.onChange(function () { A.rerender(); });
  A.start = function () {
    if (!location.hash) history.replaceState(null, '', location.pathname + location.search + '#/home');
    A.render();
    U.setupReset('admin');
    setTimeout(setupResetZone, 0);
  };
})();
