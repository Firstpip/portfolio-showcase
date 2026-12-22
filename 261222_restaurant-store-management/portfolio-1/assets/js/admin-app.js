/* 솔담 매장관리 — 본사 통합 관리자 admin.html */
(function () {
  'use strict';
  var esc = UI.esc, icon = UI.icon, won = UI.won;
  var TODAY = DB.TODAY;
  function stores() { return DB.S.stores; }
  function imgOf(s) { return s.img ? 'assets/img/' + s.img + '.webp' : ''; }
  function crumb(x) { return ['솔담외식 본사', x]; }
  var STATUS = { open: ['영업 중', 'good'], preparing: ['개점 준비', 'neutral'], paused: ['운영 중지', 'bad'] };

  function cfg() {
    return {
      switcher: { label: '솔담외식 본사', href: '#/hq', menu: function () {
        return '<div class="dd-head">본사 관리자</div><a class="dd-item" href="index.html">' + icon('shop') + '매장 화면으로</a><div class="dd-sep"></div><button type="button" class="dd-item" data-logout>' + icon('sign-out-alt') + '로그아웃</button>';
      } },
      nav: [{ href: '#/', label: '대시보드', icon: 'home' }, { href: '#/stores', label: '매장', icon: 'shop' }, { href: '#/stats', label: '통계', icon: 'chart-histogram' }, { href: '#/staff', label: '직원 현황', icon: 'users' }],
      section: { title: '매장', items: stores().map(function (s) { return { href: '#/stores/' + s.id, label: s.name }; }) },
      foot: [{ href: '#/help', label: '도움말', icon: 'interrogation' }, { href: '#/changelog', label: '업데이트 내역', icon: 'sparkles' }],
      account: { name: '정하윤', sub: '운영지원팀', img: 'assets/img/avatar-hq-jeonghayun.webp', menu: function () {
        return '<button type="button" class="dd-item" data-me>' + icon('user') + '내 정보</button><a class="dd-item" href="index.html">' + icon('shop') + '매장 화면으로</a><div class="dd-sep"></div><button type="button" class="dd-item" data-logout>' + icon('sign-out-alt') + '로그아웃</button>';
      } }
    };
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-logout]')) { DB.S.session.admin = false; DB.save(); location.hash = '#/login'; return; }
    if (e.target.closest('[data-me]')) UI.dialog({ title: '내 정보', body: '<dl class="dl"><dt>이름</dt><dd>정하윤</dd><dt>소속</dt><dd>솔담외식 운영지원팀</dd><dt>권한</dt><dd>전 매장 조회·매장 추가·통계</dd><dt>아이디</dt><dd>jeong.hayun</dd></dl>', actions: [{ label: '닫기', kind: 'primary' }] });
  });
  function put(html) { var v = UI.shell(cfg()); v.innerHTML = html + UI.footer(); return v; }
  function stat(label, value, foot) { return '<div><hr class="hr"><div class="stat-label">' + esc(label) + '</div><div class="stat-value" data-kpi-value>' + value + '</div><div class="stat-foot">' + foot + '</div></div>'; }
  function thumb24(s) { return imgOf(s) ? '<img class="thumb24" src="' + imgOf(s) + '" alt="">' : '<span class="ini" aria-hidden="true">' + esc(s.short.charAt(0)) + '</span>'; }
  function staffCount(id) { return DB.staffOf(id).length; }
  function monthHours(p) {
    var att = DB.S.attendance.filter(function (a) { return a.staff === p.id && a.out; });
    if (att.length) return att.reduce(function (h, a) { return h + Math.max(0, DB.toMin(a.out) - DB.toMin(a.in)) / 60; }, 0);
    var x = 0; for (var i = 0; i < p.id.length; i++) x = (x * 17 + p.id.charCodeAt(i)) % 997;
    return p.type === '정규직' ? 128 + x % 19 + (x % 7) / 2 : 54 + x % 61 + (x % 3) / 2;
  }

  /* ---------- 대시보드 ---------- */
  UI.route(/^\/$/, function () {
    var period = UI.params().p || 'today'; var labels = { today: '오늘', yesterday: '어제', d7: '최근 7일', d30: '최근 30일' };
    var cur = DB.period(null, period), prev, suffix;
    if (period === 'today') { prev = DB.yesterdaySameTime(null); suffix = '어제 같은 시각보다'; }
    else if (period === 'yesterday') { prev = DB.period(null, 'daybefore'); suffix = '그제보다'; }
    else if (period === 'd7') { prev = DB.period(null, 'prev7'); suffix = '이전 7일보다'; }
    else { prev = DB.period(null, 'prev30'); suffix = '이전 30일보다'; }
    var lowStores = stores().filter(function (s) { return DB.lowCount(s.id) > 0; }).length;
    var working = stores().reduce(function (a, s) { return a + DB.workingNow(s.id); }, 0);
    var rows = stores().map(function (s) {
      var p = DB.period(s.id, period); var low = DB.lowCount(s.id);
      return { href: '#/stores/' + s.id, attrs: 'data-store-row', cells: ['<span class="cell-flex">' + thumb24(s) + esc(s.name) + '</span>', esc(s.typeLabel), won(p.sales), UI.num(p.orders) + '건',
        low ? UI.badge('부족 ' + low, 'warn') : (s.status === 'preparing' ? UI.badge('개점 준비', 'neutral') : UI.badge('정상', 'good')), DB.workingNow(s.id) + '명'],
        m2: esc(s.typeLabel) + ' · ' + UI.num(p.orders) + '건 · 근무 ' + DB.workingNow(s.id) + '명' };
    });
    put(UI.pageHead({ crumb: crumb('대시보드'), title: '전 매장 현황 · ' + UI.dateDow(TODAY), primary: '<a class="btn btn-primary" data-primary href="#/stores/new">' + icon('plus') + '매장 추가</a>' }) +
      '<div class="row-between mt-8" data-first-line><h2 class="sub">전 매장 개요 · ' + labels[period] + '</h2><label class="sr" for="adm-period">기간</label><select class="select auto" id="adm-period">' +
      Object.keys(labels).map(function (k) { return '<option value="' + k + '"' + (k === period ? ' selected' : '') + '>' + labels[k] + '</option>'; }).join('') + '</select></div>' +
      '<div class="stats">' + stat('전 매장 매출', UI.wonKpi(cur.sales), UI.delta(cur.sales, prev.sales, suffix)) + stat('주문 수', UI.num(cur.orders) + '<small>건</small>', UI.delta(cur.orders, prev.orders, suffix)) +
      stat('재고 경고 매장', lowStores + '<small>곳</small>', '<span class="badge b-warn" data-badge>' + stores().length + '곳 중</span><span class="muted">현재 기준</span>') +
      stat('근무 중 직원', working + '<small>명</small>', '<span class="badge b-neutral" data-badge>' + DB.nowHM() + ' 기준</span><span class="muted">전 매장</span>') + '</div>' +
      '<div class="row-between mt-14"><h2 class="sub">매장별 현황</h2><a class="btn btn-plain" href="#/stores">매장 목록' + icon('angle-small-right') + '</a></div><div class="table-wrap">' +
      UI.table([{ label: '매장', m: 'main' }, { label: '업종' }, { label: '매출', cls: 'num', m: 'end' }, { label: '주문', cls: 'num' }, { label: '재고 경고', m: 'end' }, { label: '근무 인원', cls: 'num' }], rows, {}) + '</div>');
    document.getElementById('adm-period').onchange = function (e) { location.hash = '#/' + (e.target.value === 'today' ? '' : '?p=' + e.target.value); };
  });

  /* ---------- 본사 정보(사이드바 맨 위 '솔담외식 본사') — 본사 개요·운영 매장·담당자와 권한 ---------- */
  UI.route(/^\/hq$/, function () {
    var all = stores(); var open = all.filter(function (s) { return s.status === 'open'; }).length;
    var staffN = all.reduce(function (a, s) { return a + staffCount(s.id); }, 0);
    var pos = all.reduce(function (a, s) { return a + s.pos; }, 0), kds = all.reduce(function (a, s) { return a + s.kds; }, 0);
    var owners = [{ name: '정하윤', img: 'assets/img/avatar-hq-jeonghayun.webp', role: '본사 운영지원팀', scope: '전 매장', perm: '전 매장 조회 · 매장 추가 · 통계' },
      { name: '김다은', img: 'assets/img/avatar-owner-kimdaeun.webp', role: '점주', scope: '성수점 · 연남점', perm: '소속 매장 매출·매입·재고·직원 관리' }];
    put(UI.pageHead({ crumb: crumb('본사 정보'), title: '솔담외식 본사', badge: UI.badge('직영 ' + all.length + '곳', 'neutral'),
      under: '<p class="text mt-2" data-first-line>서울·경기 직영 매장 운영 · 운영지원팀 평일 09:00 – 18:00</p>',
      actions: '<a class="btn btn-outline" href="index.html">' + icon('shop') + '매장 화면으로</a>', primary: '<a class="btn btn-primary" data-primary href="#/stores/new">' + icon('plus') + '매장 추가</a>' }) +
      '<ul class="hq-strip mt-8" data-hq-strip aria-label="운영 매장 사진">' + all.map(function (s) {
        return '<li><a href="#/stores/' + s.id + '">' + (imgOf(s) ? '<img src="' + imgOf(s) + '" alt="">' : '<span class="thumb-ph">' + icon('shop') + '</span>') + '<span class="hq-strip-nm">' + esc(s.short) + '</span></a></li>';
      }).join('') + '</ul>' +
      '<div class="stats mt-8">' + stat('운영 매장', open + '<small>곳</small>', '<span class="badge b-good" data-badge>영업 중</span><span class="muted">전체 ' + all.length + '곳</span>') +
      stat('전 매장 직원', staffN + '<small>명</small>', '<span class="badge b-neutral" data-badge>등록 기준</span>') +
      stat('POS 기기', pos + '<small>대</small>', '<span class="badge b-neutral" data-badge>카운터</span>') +
      stat('주방 화면', kds + '<small>대</small>', '<span class="badge b-neutral" data-badge>매장당 1대</span>') + '</div>' +
      '<h2 class="sub mt-14">운영 매장 <span class="muted">' + all.length + '곳</span></h2><div class="table-wrap" data-hq-stores>' +
        UI.table([{ label: '매장', m: 'main' }, { label: '업종' }, { label: '개점일' }, { label: '직원', cls: 'num' }, { label: '기기' }, { label: '상태', m: 'end' }, { label: '바로가기', m: 'ctl' }],
          all.map(function (s) { var st = STATUS[s.status] || STATUS.open; return { href: '#/stores/' + s.id, cells: [esc(s.name), esc(s.typeLabel), s.opened.split('-')[0] + '년 ' + UI.date(s.opened), staffCount(s.id) + '명', 'POS ' + s.pos + ' · 주방 ' + s.kds, UI.badge(st[0], st[1]), '<a class="btn btn-outline" href="index.html?store=' + s.id + '#/" aria-label="' + esc(s.name) + ' 매장 화면 보기">매장 화면 보기</a>'], m2: esc(s.typeLabel) + ' · 직원 ' + staffCount(s.id) + '명' }; }), {}) + '</div>' +
      '<h2 class="sub mt-14">담당자와 권한</h2><div class="table-wrap">' + UI.table([{ label: '이름', m: 'main' }, { label: '역할' }, { label: '담당 매장', m: 'end' }, { label: '권한' }],
        owners.map(function (o) { return { cells: ['<span class="cell-flex"><img class="thumb24" src="' + o.img + '" alt="">' + esc(o.name) + '</span>', esc(o.role), esc(o.scope), esc(o.perm)], m2: esc(o.role) + ' · ' + esc(o.perm) }; }), {}) + '</div>');
  });

  /* ---------- 매장 목록 ---------- */
  UI.route(/^\/stores$/, function () {
    var prm = UI.params(); var q = (prm.q || '').trim(); var sort = prm.s || 'name';
    var list = stores().filter(function (s) { return !q || (s.name + s.address + s.typeLabel).indexOf(q) >= 0; });
    list = list.slice().sort(function (a, b) {
      if (sort === 'sales') return DB.period(b.id, 'today').sales - DB.period(a.id, 'today').sales;
      if (sort === 'opened') return a.opened < b.opened ? 1 : -1;
      return a.name < b.name ? -1 : 1;
    });
    var open = stores().filter(function (s) { return s.status === 'open'; }).length, prep = stores().length - open;
    var v = put('<div class="head"><div class="head-l" style="flex:1"><p class="crumb" data-crumb>솔담외식 본사<span class="sep" aria-hidden="true">/</span>매장</p><h1 class="title">매장</h1>' +
      '<div class="first-line mt-4" data-first-line><div class="search" style="flex:1;max-width:420px">' + icon('search') + '<label class="sr" for="st-q">매장 검색</label><input class="input" id="st-q" placeholder="매장 이름·주소 검색" value="' + esc(q) + '"></div>' +
      '<label class="sr" for="st-sort">정렬</label><select class="select auto" id="st-sort"><option value="name"' + (sort === 'name' ? ' selected' : '') + '>이름순</option><option value="sales"' + (sort === 'sales' ? ' selected' : '') + '>오늘 매출순</option><option value="opened"' + (sort === 'opened' ? ' selected' : '') + '>최근 개점순</option></select>' +
      '<span class="summary">운영 <b>' + open + '곳</b>' + (prep ? ' · 개점 준비 <b>' + prep + '곳</b>' : '') + '</span></div></div>' +
      '<div class="head-actions"><a class="btn btn-primary" data-primary href="#/stores/new">' + icon('plus') + '매장 추가</a></div></div>' +
      (list.length ? '<ul class="list">' + list.map(function (s) {
        var st = STATUS[s.status] || STATUS.open; var t = DB.period(s.id, 'today');
        return '<li data-store-row="' + s.id + '"><div class="list-row"><div class="list-main"><a class="list-thumb" href="#/stores/' + s.id + '" aria-label="' + esc(s.name) + ' 상세">' +
          (imgOf(s) ? '<img data-store-thumb src="' + imgOf(s) + '" alt="">' : '<span class="thumb-ph" data-store-thumb>' + icon('shop') + '</span>') + '</a>' +
          '<div><a class="list-title" href="#/stores/' + s.id + '">' + esc(s.name) + '</a><p class="list-meta">' + esc(s.address) + ' · ' + esc(s.typeLabel) + '</p><p class="list-meta">직원 ' + staffCount(s.id) + '명 · POS ' + s.pos + '대 · 주방 화면 ' + s.kds + '대 · 오늘 ' + won(t.sales) + '</p></div></div>' +
          '<div class="list-end">' + UI.badge(st[0], st[1]) + '<button type="button" class="icon-btn" data-more="' + s.id + '" aria-label="' + esc(s.name) + ' 더 보기" aria-haspopup="menu" aria-expanded="false">' + icon('menu-dots-vertical', 'i-16') + '</button></div></div></li>';
      }).join('') + '</ul>' : '<div class="empty">조건에 맞는 매장이 없습니다 <a class="btn btn-outline" href="#/stores">검색어 지우기</a></div>'));
    var t; v.querySelector('#st-q').oninput = function (e) { clearTimeout(t); var val = e.target.value; t = setTimeout(function () { location.hash = '#/stores' + (val ? '?q=' + encodeURIComponent(val) : ''); setTimeout(function () { var i = document.getElementById('st-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); }, 350); };
    v.querySelector('#st-sort').onchange = function (e) { location.hash = '#/stores' + (e.target.value !== 'name' ? '?s=' + e.target.value : ''); };
    v.querySelectorAll('[data-more]').forEach(function (b) { b.onclick = function () {
      var s = DB.store(b.getAttribute('data-more'));
      var m = UI.menu(b, '<a class="dd-item" href="#/stores/' + s.id + '">' + icon('info') + '상세 보기</a><button type="button" class="dd-item" data-dev>' + icon('tablet') + 'POS 기기</button><div class="dd-sep"></div><button type="button" class="dd-item" data-pause>' + icon('ban') + (s.status === 'paused' ? '운영 재개' : '운영 중지') + '</button>', 'right');
      m.querySelector('[data-dev]').onclick = function () { UI.dialog({ title: s.name + ' · 기기', body: '<dl class="dl"><dt>POS</dt><dd>' + s.pos + '대 (카운터 ' + Array.apply(null, Array(s.pos)).map(function (_, i) { return i + 1; }).join('·') + ')</dd><dt>주방 화면</dt><dd>' + s.kds + '대</dd><dt>마지막 접속</dt><dd>' + UI.date(TODAY) + ' ' + DB.nowHM() + '</dd></dl>', actions: [{ label: '닫기' }, { label: 'POS 1대 추가', kind: 'primary', action: function () { s.pos++; DB.save(); UI.toast(s.name + '에 POS를 1대 추가했습니다'); UI.render(true); } }] }); };
      m.querySelector('[data-pause]').onclick = function () {
        var resume = s.status === 'paused';
        UI.dialog({ title: resume ? '운영을 재개할까요?' : s.name + ' 운영을 중지할까요?', desc: resume ? '매장 상태가 영업 중으로 바뀝니다.' : 'POS 주문 받기가 멈추고 통계에서 ‘운영 중지’로 표시됩니다. 데이터는 남습니다.',
          actions: [{ label: '취소' }, { label: resume ? '운영 재개' : '운영 중지', kind: resume ? 'primary' : 'danger', action: function () { s.status = resume ? 'open' : 'paused'; DB.save(); UI.toast(s.name + (resume ? ' 운영을 재개했습니다' : ' 운영을 중지했습니다')); UI.render(true); } }] });
      };
    }; });
  });

  /* ---------- 매장 추가 ---------- */
  UI.route(/^\/stores\/new$/, function () {
    function row(label, desc, control, first) { return '<section class="set-row"' + (first ? ' data-first-line' : '') + '><div><h2 class="sub">' + label + '</h2><p class="text">' + desc + '</p></div><div>' + control + '</div></section><hr class="hr soft set-hr">'; }
    var v = put('<div class="narrow-wrap"><div class="back-row"><a class="back" href="#/stores" data-crumb>' + icon('angle-small-left') + '매장</a></div><h1 class="title mt-4">매장 추가</h1><hr class="hr mt-6 set-hr">' +
      row('매장 이름', '매장 목록·통계·POS 영수증에 표시됩니다.', '<div class="field"><label class="sr" for="store-name">매장 이름</label><input class="input" id="store-name" placeholder="예: 솔담 버거 잠실점"><p class="err"></p></div>', true) +
      row('업종', '업종에 맞는 기본 메뉴·재고 품목을 불러올 수 있습니다.', '<label class="sr" for="store-type">업종</label><select class="select" id="store-type">' + DB.TYPES.map(function (t) { return '<option value="' + t.id + '"' + (t.id === 'burger' ? ' selected' : '') + '>' + esc(t.label) + '</option>'; }).join('') + '</select>') +
      row('주소', '도로명 주소를 입력하세요.', '<div class="field"><label class="sr" for="store-address">주소</label><input class="input" id="store-address" placeholder="예: 서울 송파구 올림픽로 300"><p class="err"></p></div>') +
      row('대표 사진', '매장 목록과 상세 머리에 쓰입니다.', '<div class="radio-list"><label><input type="radio" name="store-photo" value="sample" checked><span>업종 샘플 사진 쓰기</span></label><label><input type="radio" name="store-photo" value="later"><span>개점 후 직접 올리기</span></label></div>') +
      row('메뉴 시작 방법', '매장마다 메뉴가 다릅니다. 시작점만 고르고 매장 설정에서 고칩니다.', '<label class="sr" for="store-menu-template">메뉴 시작 방법</label><select class="select" id="store-menu-template"><option value="type-default">업종 기본 메뉴</option><option value="copy">다른 매장 메뉴 복사</option><option value="empty">빈 메뉴</option></select>' +
        '<div class="mt-4" id="copy-wrap" hidden><label class="sr" for="store-copy">복사할 매장</label><select class="select" id="store-copy">' + stores().map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + '</option>'; }).join('') + '</select></div>') +
      row('재고 품목 시작 방법', '매입·재고 화면의 품목 목록입니다.', '<label class="sr" for="store-inv-template">재고 품목 시작 방법</label><select class="select" id="store-inv-template"><option value="type-default">업종 기본 품목</option><option value="empty">빈 목록</option></select>') +
      row('점주 계정', '점주에게 로그인 안내 문자가 갑니다.', '<label class="sr" for="store-owner">점주 이름</label><input class="input" id="store-owner" placeholder="점주 이름"><label class="sr" for="store-owner-phone">점주 휴대폰</label><input class="input mt-4" id="store-owner-phone" inputmode="tel" placeholder="010-0000-0000">') +
      row('기기와 개점일', 'POS·주방 화면 기기 수와 개점 예정일입니다.', '<div class="grid2"><div><label class="label" for="store-pos">POS</label><select class="select mt-3" id="store-pos"><option value="1">1대</option><option value="2" selected>2대</option><option value="3">3대</option></select></div><div><label class="label" for="store-kds">주방 화면</label><select class="select mt-3" id="store-kds"><option value="1" selected>1대</option><option value="2">2대</option></select></div></div><label class="label mt-6" style="display:block" for="store-open">개점 예정일</label><div class="mt-3">' + UI.dateSel('store-open', '2027-01-15', '2026-12-28', 60) + '</div>') +
      '<div class="set-actions"><a class="btn btn-plain" href="#/stores">취소</a><button type="button" class="btn btn-primary" data-action="save-store">매장 등록</button></div></div>');
    var tpl = v.querySelector('#store-menu-template'); tpl.onchange = function () { v.querySelector('#copy-wrap').hidden = tpl.value !== 'copy'; };
    v.querySelector('[data-action="save-store"]').onclick = function () {
      var nm = v.querySelector('#store-name');
      var ok = UI.req(nm, '매장 이름을 입력하세요');
      if (ok) ok = UI.req(nm, '이미 있는 매장 이름입니다', function (x) { return !stores().some(function (s) { return s.name === x.trim(); }); });
      ok = UI.req(v.querySelector('#store-address'), '주소를 입력하세요') && ok;
      if (!ok) { (v.querySelector('[aria-invalid=true]') || nm).focus(); return; }
      var type = v.querySelector('#store-type').value;
      var s = DB.newStoreFromTemplate({ name: nm.value.trim(), type: type, address: v.querySelector('#store-address').value.trim(), menuTemplate: tpl.value, copyFrom: v.querySelector('#store-copy').value,
        invTemplate: v.querySelector('#store-inv-template').value, pos: v.querySelector('#store-pos').value, kds: v.querySelector('#store-kds').value, opened: v.querySelector('#store-open').value, owner: v.querySelector('#store-owner').value.trim() });
      if (v.querySelector('input[name=store-photo]:checked').value === 'later') { s.img = ''; DB.save(); }
      if (s.img === '' && type !== 'burger' && v.querySelector('input[name=store-photo]:checked').value === 'sample') { s.img = { pasta: 'store-s1-pasta', korean: 'store-s2-hansang', noodle: 'store-s3-noodle', pizza: 'store-s4-pizza', donburi: 'store-s5-donburi', brunch: 'store-s6-brunch' }[type] || ''; DB.save(); }
      UI.toast(s.name + '을 등록했습니다 · 메뉴 ' + DB.menu(s.id).length + '개, 재고 품목 ' + (DB.S.inv[s.id] || []).length + '개');
      location.hash = '#/stores';
    };
  });

  /* ---------- 매장 상세 ---------- */
  UI.route(/^\/stores\/(s\d+)$/, function (id) {
    var s = DB.store(id); if (!s) return notFound();
    var st = STATUS[s.status] || STATUS.open; var t = DB.period(id, 'today'); var y = DB.yesterdaySameTime(id); var low = DB.lowCount(id);
    var orders = DB.orders(id, TODAY).slice(0, 8); var menu = DB.menu(id); var inv = DB.inv(id); var staff = DB.staffOf(id); var cats = DB.cats(id);
    var v = put('<div class="back-row lg-only"><a class="back" href="#/stores" data-crumb>' + icon('angle-small-left') + '매장</a></div>' +
      '<div class="detail-head"><div class="detail-id">' + (imgOf(s) ? '<img src="' + imgOf(s) + '" alt="">' : '<span class="thumb-ph">' + icon('shop') + '</span>') +
      '<div><div class="title-row"><h1 class="title">' + esc(s.name) + '</h1>' + UI.badge(st[0], st[1]) + '</div><p class="text mt-2" data-first-line>' + esc(s.address) + ' · ' + esc(s.typeLabel) + ' · ' + esc(s.hours) + '</p></div></div>' +
      '<div class="head-actions"><button type="button" class="btn btn-outline" data-edit>정보 수정</button><a class="btn btn-primary" data-primary href="index.html?store=' + id + '#/">매장 화면 보기</a></div></div>' +
      '<div class="stats three mt-8">' + stat('오늘 매출', UI.wonKpi(t.sales), s.status === 'preparing' ? '<span class="badge b-neutral" data-badge>개점 전</span>' : UI.delta(t.sales, y.sales, '어제 같은 시각보다')) +
      stat('주문 수', UI.num(t.orders) + '<small>건</small>', s.status === 'preparing' ? '<span class="badge b-neutral" data-badge>개점 전</span>' : UI.delta(t.orders, y.orders, '어제 같은 시각보다')) +
      stat('재고 경고', low + '<small>품목</small>', '<span class="badge ' + (low ? 'b-warn' : 'b-good') + '" data-badge>' + (low ? '부족 ' + low : '정상') + '</span><span class="muted">재고 품목 ' + inv.length + '개 중</span>') + '</div>' +
      '<h2 class="sub mt-14">최근 주문</h2><div class="table-wrap">' + UI.table([{ label: '주문번호', m: 'main' }, { label: '시각' }, { label: '테이블' }, { label: '메뉴' }, { label: '금액', cls: 'num', m: 'end' }, { label: '상태', m: 'end' }],
        orders.map(function (o) { var n = o.items.reduce(function (a, it) { return a + it.qty; }, 0); return { cells: [String(o.no), '<span class="muted">' + o.time + '</span>', o.table === '포장' ? '포장' : o.table + '번', esc(o.items[0].name) + (n > 1 ? ' 외 ' + (n - 1) : ''), won(o.total), UI.statusBadge(o.status)], m2: o.time + ' · ' + esc(o.items[0].name) }; }), { empty: '오늘 주문이 없습니다' }) + '</div>' +
      '<h2 class="sub mt-14">메뉴 <span class="muted">' + menu.length + '개</span></h2><div class="table-wrap">' + UI.table([{ label: '메뉴', m: 'main' }, { label: '분류' }, { label: '가격', cls: 'num', m: 'end' }, { label: '상태', m: 'end' }],
        menu.map(function (m) { var c = (cats.filter(function (x) { return x.id === m.cat; })[0] || {}).label || '식사'; return { cells: [esc(m.name), esc(c), won(m.price), m.soldout ? UI.badge('품절', 'neutral') : UI.badge('판매 중', 'good')], m2: esc(c) }; }), { empty: '메뉴가 없습니다' }) + '</div>' +
      '<h2 class="sub mt-14">재고 품목 <span class="muted">' + inv.length + '개</span></h2><div class="table-wrap">' + UI.table([{ label: '품목', m: 'main' }, { label: '단위' }, { label: '현재 수량', cls: 'num', m: 'end' }, { label: '적정 수량', cls: 'num' }, { label: '상태', m: 'end' }],
        inv.map(function (i) { return { cells: [esc(i.name), esc(i.unit), UI.qty(i.qty), UI.qty(i.par), '<span class="badge ' + (i.low ? 'b-warn' : 'b-good') + '" data-badge>' + (i.low ? '부족' : '정상') + '</span>'], m2: '적정 ' + UI.qty(i.par) + i.unit }; }), { empty: '재고 품목이 없습니다' }) + '</div>' +
      '<h2 class="sub mt-14">직원 <span class="muted">' + staff.length + '명</span></h2><div class="table-wrap">' + UI.table([{ label: '이름', m: 'main' }, { label: '직무' }, { label: '고용 형태' }, { label: '계약 상태', m: 'end' }],
        staff.map(function (p) { var c = UI.CONTRACT[(DB.S.contracts[p.id] || {}).status || 'draft']; return { href: '#/staff/' + p.id, cells: ['<span class="cell-flex">' + UI.ini(p.name) + esc(p.name) + '</span>', esc(p.role), esc(p.type), UI.badge(c[0], c[1])], m2: esc(p.role) + ' · ' + esc(p.type) }; }), { empty: '등록된 직원이 없습니다 · 점주가 매장 화면에서 등록합니다' }) + '</div>');
    v.querySelector('[data-edit]').onclick = function () {
      UI.dialog({ title: '매장 정보 수정', body: '<div class="field"><label class="label" for="ed-name">매장 이름</label><input class="input" id="ed-name" value="' + esc(s.name) + '"><p class="err"></p></div><div class="field"><label class="label" for="ed-addr">주소</label><input class="input" id="ed-addr" value="' + esc(s.address) + '"></div><div class="field"><label class="label" for="ed-hours">영업시간</label><input class="input" id="ed-hours" value="' + esc(s.hours) + '"></div>',
        actions: [{ label: '취소' }, { label: '저장', kind: 'primary', action: function (el) {
          if (!UI.req(el.querySelector('#ed-name'), '매장 이름을 입력하세요')) return false;
          s.name = el.querySelector('#ed-name').value.trim(); s.address = el.querySelector('#ed-addr').value.trim(); s.hours = el.querySelector('#ed-hours').value.trim(); DB.save(); UI.toast('매장 정보를 저장했습니다'); UI.render(true);
        } }] });
    };
  });

  /* ---------- 통계 ---------- */
  function menuRank(ids, key) {
    var out = [];
    ids.forEach(function (id) {
      var p = DB.period(id, key); var menu = DB.menu(id); if (!menu.length) return;
      var w = menu.map(function (m, i) { var x = 0; for (var k = 0; k < m.id.length; k++) x = (x * 31 + m.id.charCodeAt(k)) % 1009; return 0.4 + (x % 100) / 60 + (i < 3 ? 0.9 : 0); });
      var tw = w.reduce(function (a, b) { return a + b; }, 0);
      menu.forEach(function (m, i) { var q = Math.round(p.orders * 1.6 * w[i] / tw); out.push({ name: m.name, store: DB.store(id).short, qty: q, sales: q * m.price }); });
    });
    return out.sort(function (a, b) { return b.sales - a.sales; }).slice(0, 10);
  }
  function statsData(key, sid) {
    var ids = sid ? [sid] : stores().map(function (s) { return s.id; });
    var prevKey = { d7: 'prev7', d30: 'prev30', month: 'prevmonth' }[key];
    var cur = { sales: 0, orders: 0, labor: 0 }, prev = { sales: 0, orders: 0, labor: 0 };
    var per = ids.map(function (id) { var c = DB.period(id, key), p = DB.period(id, prevKey); ['sales', 'orders', 'labor'].forEach(function (k) { cur[k] += c[k]; prev[k] += p[k]; }); return { s: DB.store(id), c: c }; });
    return { ids: ids, cur: cur, prev: prev, per: per, rank: menuRank(ids, key) };
  }
  UI.route(/^\/stats$/, function () {
    var prm = UI.params(); var key = prm.p || 'd7'; var sid = prm.store || '';
    var labels = { d7: '최근 7일', d30: '최근 30일', month: '이번 달' }; var suffix = { d7: '이전 7일보다', d30: '이전 30일보다', month: '지난달 같은 기간보다' }[key];
    var d = statsData(key, sid);
    var avg = d.cur.orders ? d.cur.sales / d.cur.orders : 0, pavg = d.prev.orders ? d.prev.sales / d.prev.orders : 0;
    var lr = d.cur.sales ? d.cur.labor / d.cur.sales * 100 : 0, plr = d.prev.sales ? d.prev.labor / d.prev.sales * 100 : 0;
    var total = d.cur.sales || 1;
    var byType = {}; d.per.forEach(function (x) { var k = x.s.typeLabel; byType[k] = byType[k] || { n: 0, sales: 0 }; byType[k].n++; byType[k].sales += x.c.sales; });
    function bar(p) { return '<span class="bar"><span class="bar-track"><span class="bar-fill" style="width:' + p.toFixed(1) + '%"></span></span><span class="bar-num">' + p.toFixed(1) + '%</span></span>'; }
    var v = put(UI.pageHead({ crumb: crumb('통계'), title: '통계', primary: '<button type="button" class="btn btn-primary" data-primary data-download>' + icon('download') + '내려받기</button>' }) +
      '<div class="first-line mt-4" data-first-line><label class="sr" for="stat-p">기간</label><select class="select auto" id="stat-p">' + Object.keys(labels).map(function (k) { return '<option value="' + k + '"' + (k === key ? ' selected' : '') + '>' + labels[k] + '</option>'; }).join('') + '</select>' +
      '<label class="sr" for="stat-store">매장</label><select class="select auto" id="stat-store"><option value="">전체 매장 ' + stores().length + '곳</option>' + stores().map(function (s) { return '<option value="' + s.id + '"' + (s.id === sid ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>' +
      '<span class="summary">' + (key === 'month' ? '12월 1일 – 22일' : key === 'd7' ? '12월 15일 – 21일' : '11월 22일 – 12월 21일') + ' 기준</span></div>' +
      '<div class="stats">' + stat('매출', UI.wonKpi(d.cur.sales), UI.delta(d.cur.sales, d.prev.sales, suffix)) + stat('주문 수', UI.num(d.cur.orders) + '<small>건</small>', UI.delta(d.cur.orders, d.prev.orders, suffix)) +
      stat('객단가', UI.wonKpi(avg), UI.delta(avg, pavg, suffix)) + stat('인건비 비율', lr.toFixed(1) + '<small>%</small>', '<span class="badge ' + (lr <= plr ? 'b-good' : 'b-bad') + '" data-badge>' + (lr - plr >= 0 ? '+' : '') + (lr - plr).toFixed(1) + '%p</span><span class="muted">' + suffix + '</span>') + '</div>' +
      '<h2 class="sub mt-14">매장별 매출</h2><div class="table-wrap stats-tbl">' + UI.table([{ label: '매장', m: 'main' }, { label: '업종' }, { label: '매출', cls: 'num', m: 'end' }, { label: '비중' }, { label: '주문', cls: 'num' }, { label: '객단가', cls: 'num' }],
        d.per.slice().sort(function (a, b) { return b.c.sales - a.c.sales; }).map(function (x) { return { href: '#/stores/' + x.s.id, cells: ['<span class="cell-flex">' + thumb24(x.s) + esc(x.s.name) + '</span>', esc(x.s.typeLabel), won(x.c.sales), bar(x.c.sales / total * 100), UI.num(x.c.orders) + '건', x.c.orders ? won(x.c.sales / x.c.orders) : '—'], m2: (x.c.sales / total * 100).toFixed(1) + '% · ' + UI.num(x.c.orders) + '건' }; }), {}) + '</div>' +
      '<h2 class="sub mt-14">업종별 비중</h2><div class="table-wrap stats-tbl">' + UI.table([{ label: '업종', m: 'main' }, { label: '매장 수', cls: 'num' }, { label: '매출', cls: 'num', m: 'end' }, { label: '비중' }],
        Object.keys(byType).sort(function (a, b) { return byType[b].sales - byType[a].sales; }).map(function (k) { return { cells: [esc(k), byType[k].n + '곳', won(byType[k].sales), bar(byType[k].sales / total * 100)], m2: byType[k].n + '곳 · ' + (byType[k].sales / total * 100).toFixed(1) + '%' }; }), {}) + '</div>' +
      '<h2 class="sub mt-14">메뉴 순위 <span class="muted">매출 상위 10</span></h2><div class="table-wrap">' + UI.table([{ label: '순위', m: 'main' }, { label: '메뉴' }, { label: '매장' }, { label: '판매 수량', cls: 'num' }, { label: '매출', cls: 'num', m: 'end' }],
        d.rank.map(function (r, i) { return { cells: [(i + 1) + '위', esc(r.name), esc(r.store), UI.num(r.qty) + '개', won(r.sales)], m2: esc(r.name) + ' · ' + esc(r.store) + ' · ' + UI.num(r.qty) + '개' }; }), { empty: '판매 기록이 없습니다' }) + '</div>');
    function go() { var q = []; var p = v.querySelector('#stat-p').value, s = v.querySelector('#stat-store').value; if (p !== 'd7') q.push('p=' + p); if (s) q.push('store=' + s); location.hash = '#/stats' + (q.length ? '?' + q.join('&') : ''); }
    v.querySelector('#stat-p').onchange = go; v.querySelector('#stat-store').onchange = go;
    v.querySelector('[data-download]').onclick = function () {
      var csv = '\ufeff매장,업종,매출,주문,객단가\n' + d.per.map(function (x) { return [x.s.name, x.s.typeLabel, x.c.sales, x.c.orders, x.c.orders ? Math.round(x.c.sales / x.c.orders) : 0].join(','); }).join('\n');
      download('통계_2026-12_' + labels[key].replace(/\s/g, '') + '.csv', csv); UI.toast('통계_2026-12_' + labels[key].replace(/\s/g, '') + '.csv 저장됨');
    };
  });
  function download(name, text) {
    try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); } catch (e) { /* 내려받기 막힌 환경 */ }
  }

  /* ---------- 직원 현황 ---------- */
  UI.route(/^\/staff$/, function () {
    var prm = UI.params(); var sid = prm.store || ''; var type = prm.t || '';
    var all = DB.staffOf(); var list = all.filter(function (p) { return (!sid || p.store === sid) && (!type || p.type === type); });
    var pend = list.filter(function (p) { var c = DB.S.contracts[p.id]; return c && c.status !== 'signed'; }).length;
    var v = put(UI.pageHead({ crumb: crumb('직원 현황'), title: '직원 현황', primary: '<button type="button" class="btn btn-primary" data-primary data-export>' + icon('download') + '직원 내보내기</button>' }) +
      '<div class="first-line mt-4" data-first-line><label class="sr" for="as-store">매장</label><select class="select auto" id="as-store"><option value="">전체 매장</option>' + stores().map(function (s) { return '<option value="' + s.id + '"' + (s.id === sid ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>' +
      '<label class="sr" for="as-type">고용 형태</label><select class="select auto" id="as-type"><option value="">고용 형태 전체</option><option' + (type === '정규직' ? ' selected' : '') + '>정규직</option><option' + (type === '시급제' ? ' selected' : '') + '>시급제</option></select>' +
      '<p class="summary">' + (sid ? esc(DB.store(sid).short) : '전 매장') + ' <b>' + list.length + '명</b> · 정규직 ' + list.filter(function (p) { return p.type === '정규직'; }).length + ' · 시급제 ' + list.filter(function (p) { return p.type === '시급제'; }).length + ' · 계약 확인 필요 <b>' + pend + '건</b></p></div>' +
      '<div class="table-wrap mt-8">' + UI.table([{ label: '이름', m: 'main' }, { label: '매장' }, { label: '직무' }, { label: '고용 형태' }, { label: '계약 상태', m: 'end' }, { label: '이번 달 근무', cls: 'num' }],
        list.map(function (p) { var c = UI.CONTRACT[(DB.S.contracts[p.id] || {}).status || 'draft']; var s = DB.store(p.store); return { href: '#/staff/' + p.id, cells: ['<span class="cell-flex">' + UI.ini(p.name) + esc(p.name) + '</span>', esc(s ? s.short : ''), esc(p.role), esc(p.type), UI.badge(c[0], c[1]), UI.qty(monthHours(p)) + '시간'], m2: esc(s ? s.short : '') + ' · ' + esc(p.role) + ' · ' + esc(p.type) }; }),
        { empty: '조건에 맞는 직원이 없습니다 <a class="btn btn-outline" href="#/staff">필터 지우기</a>' }) + '</div>');
    function go() { var q = []; var s = v.querySelector('#as-store').value, t = v.querySelector('#as-type').value; if (s) q.push('store=' + s); if (t) q.push('t=' + encodeURIComponent(t)); location.hash = '#/staff' + (q.length ? '?' + q.join('&') : ''); }
    v.querySelector('#as-store').onchange = go; v.querySelector('#as-type').onchange = go;
    v.querySelector('[data-export]').onclick = function () {
      download('직원현황_2026-12.csv', '\ufeff이름,매장,직무,고용 형태,계약 상태\n' + list.map(function (p) { return [p.name, DB.store(p.store).name, p.role, p.type, UI.CONTRACT[(DB.S.contracts[p.id] || {}).status || 'draft'][0]].join(','); }).join('\n'));
      UI.toast('직원현황_2026-12.csv 저장됨 · ' + list.length + '명');
    };
  });
  UI.route(/^\/staff\/(st-[\w-]+)$/, function (id) {
    var p = DB.person(id); if (!p) return notFound();
    var s = DB.store(p.store); var c = DB.S.contracts[id] || { status: 'draft' }; var cb = UI.CONTRACT[c.status];
    put(UI.pageHead({ back: { href: '#/staff', label: '직원 현황' }, title: p.name, badge: UI.badge(cb[0], cb[1]),
      under: '<div class="meta-row" data-first-line><span>' + icon('shop') + esc(s.name) + '</span><span>' + icon('user') + esc(p.role) + ' · ' + esc(p.type) + '</span><span>' + icon('calendar') + UI.dateY(p.joined) + ' 입사</span></div>',
      primary: '<a class="btn btn-primary" data-primary href="#/stores/' + s.id + '">매장 상세</a>' }) +
      '<h2 class="sub mt-12">기본 정보</h2><hr class="hr mt-4"><dl class="dl"><dt>소속 매장</dt><dd>' + esc(s.name) + '</dd><dt>직무</dt><dd>' + esc(p.role) + '</dd><dt>고용 형태</dt><dd>' + esc(p.type) + '</dd><dt>' + (p.type === '정규직' ? '월급' : '시급') + '</dt><dd>' + won(p.pay) + '</dd><dt>이번 달 근무</dt><dd>' + UI.qty(monthHours(p)) + '시간</dd><dt>연락처</dt><dd>' + esc(p.phone) + '</dd></dl>' +
      '<h2 class="sub mt-12">근로계약서</h2><hr class="hr mt-4"><dl class="dl"><dt>상태</dt><dd>' + UI.badge(cb[0], cb[1]) + '</dd><dt>계약 기간</dt><dd>' + (c.start ? UI.dateY(c.start) : '—') + ' – ' + (c.end && c.end.indexOf('-') > 0 ? UI.dateY(c.end) : esc(c.end || '')) + '</dd><dt>근무일</dt><dd>' + esc(c.days || '') + '</dd><dt>작성·수정</dt><dd>점주가 매장 화면에서 합니다(본사는 조회)</dd></dl>');
  });

  /* ---------- 도움말·업데이트 내역 ---------- */
  var FAQ = [
    ['새 매장은 어떻게 추가하나요?', '매장 › [매장 추가]에서 이름·업종·주소와 메뉴 시작 방법을 고르고 등록합니다. 목록·통계·사이드바에 바로 나타납니다.'],
    ['매장마다 메뉴가 다르게 관리되나요?', '네. 메뉴와 재고 품목은 매장별로 따로 저장됩니다. 등록할 때 업종 기본값이나 다른 매장 메뉴를 복사해 시작합니다.'],
    ['통계의 매출은 언제 기준인가요?', '통계는 어제까지 마감된 매출, 대시보드의 ‘오늘’은 POS에서 들어온 주문 기준입니다.'],
    ['인건비 비율은 어떻게 계산하나요?', '근무표·근태 기록의 근무시간 × 시급(정규직은 월급 환산)을 매출로 나눈 값입니다.'],
    ['점주 권한은 어디까지인가요?', '점주는 자기 매장의 매출·매입·재고·직원·근무를 관리합니다. 다른 매장과 본사 통계는 볼 수 없습니다.'],
    ['직원 계약 상태는 누가 바꾸나요?', '근로계약서 작성과 서명 요청은 점주가 합니다. 본사는 전 매장 계약 상태를 조회합니다.'],
    ['통계를 엑셀로 받을 수 있나요?', '통계 › [내려받기]로 지금 보이는 기간·매장 기준 CSV 파일을 받습니다.'],
    ['매장 운영을 잠시 멈추려면?', '매장 목록의 ⋯ 메뉴 › [운영 중지]를 누릅니다. 데이터는 그대로 남고 언제든 재개할 수 있습니다.']
  ];
  UI.route(/^\/help$/, function () {
    var q = (UI.params().q || '').trim(); var list = FAQ.filter(function (f) { return !q || (f[0] + f[1]).indexOf(q) >= 0; });
    var v = put(UI.pageHead({ crumb: crumb('도움말'), title: '도움말' }) +
      '<div class="search mt-6" data-first-line style="max-width:576px">' + icon('search') + '<label class="sr" for="help-q">도움말 검색</label><input class="input" id="help-q" placeholder="무엇을 도와드릴까요" value="' + esc(q) + '"></div>' +
      '<h2 class="sub mt-10">본사 관리자 자주 묻는 질문</h2><hr class="hr mt-4">' + (list.length ? '<dl class="dl faq">' + list.map(function (f) { return '<dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd>'; }).join('') + '</dl>' : '<div class="empty">검색 결과가 없습니다 <a class="btn btn-outline" href="#/help">검색어 지우기</a></div>'));
    var t; v.querySelector('#help-q').oninput = function (e) { clearTimeout(t); var val = e.target.value; t = setTimeout(function () { location.hash = '#/help' + (val ? '?q=' + encodeURIComponent(val) : ''); setTimeout(function () { var i = document.getElementById('help-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); }, 350); };
  });
  var CHANGES = [
    ['2026-12-15', '재고 실사 일괄 입력', '매장 재고 화면에서 여러 품목의 실사 수량을 한 번에 저장합니다.'],
    ['2026-12-10', '통계 인건비 비율', '통계 지표에 인건비 비율과 이전 기간 대비 변화가 추가되었습니다.'],
    ['2026-12-01', '매장 추가 시 메뉴 복사', '새 매장을 등록할 때 다른 매장 메뉴를 복사해 시작할 수 있습니다.'],
    ['2026-11-19', '매입 스프레드시트 가져오기', '매장에서 쓰던 매입 장부를 가져올 수 있습니다.'],
    ['2026-11-03', '근로계약서 문자 서명', '전 매장 계약 상태를 직원 현황에서 확인합니다.']
  ];
  UI.route(/^\/changelog$/, function () {
    put(UI.pageHead({ crumb: crumb('업데이트 내역'), title: '업데이트 내역' }) +
      '<p class="summary mt-4" data-first-line>최신 버전 <b>' + UI.date(CHANGES[0][0]) + ' · ' + CHANGES[0][1] + '</b></p><ul class="list" style="margin-top:24px">' +
      CHANGES.map(function (c) { return '<li><div class="list-row" style="display:block"><p class="list-meta">' + UI.dateY(c[0]) + '</p><p class="strong">' + esc(c[1]) + '</p><p class="text">' + esc(c[2]) + '</p></div></li>'; }).join('') + '</ul>');
  });

  UI.before(function (path) { if (path === '/login') return null; if (!DB.S.session.admin) return '/login'; return null; });
  UI.route(/^\/login$/, function () {
    UI.login({ brand: '솔담 매장관리', title: '본사 관리자 로그인', id: 'jeong.hayun', onLogin: function () { DB.S.session.admin = true; DB.save(); UI.toast('정하윤 님, 로그인했습니다'); location.hash = '#/'; } });
  });
  function notFound() { put(UI.pageHead({ crumb: crumb('알 수 없는 주소'), title: '페이지를 찾을 수 없습니다', primary: '<a class="btn btn-primary" data-primary href="#/">대시보드로</a>' }) + '<p class="text mt-4" data-first-line>주소가 바뀌었거나 삭제된 화면입니다.</p>'); }
  UI.notFound(notFound);
  UI.initReset({ position: 'bottom-right' });
  UI.start();
})();
