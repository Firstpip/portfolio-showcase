/* 공사온 이용자 화면 — 1부: 껍데기·로그인 상태·공고 검색·공고 상세·입찰 결과 */
(function (root) {
  'use strict';
  var U = root.U = { screens: {} };
  var esc = UI.esc, I = UI.icon, $ = UI.$, $$ = UI.$$;
  var ORG = '한결종합건설';

  U.loggedIn = function () { return GS.sget('auth') !== 'out'; };
  U.unread = function () { return GS.alerts().filter(function (a) { return !a.read; }).length; };
  U.todayNew = function () { return GS.notices().filter(function (n) { return n.regDaysAgo === 0; }).length; };

  function tabs() {
    return [
      { id: 'home', label: '홈', icon: 'home', href: '#/home' },
      { id: 'search', label: '공고 검색', icon: 'search', href: '#/search', count: U.todayNew() },
      { id: 'results', label: '입찰 결과', icon: 'gavel', href: '#/results' },
      { id: 'analysis', label: '분석', icon: 'chart-histogram', href: '#/analysis' },
      { id: 'notifications', label: '알림', icon: 'bell', href: '#/notifications', count: U.unread() || '', countQa: 'tab-unread' },
      { id: 'me', label: '내 정보', icon: 'user', href: '#/me' }
    ];
  }
  function headerRight() {
    var p = GS.profile(), un = U.unread();
    return '<form class="hd-search" role="search" data-hd-search>' + I('search') + '<input type="search" name="q" placeholder="공고명·발주기관·공고번호" aria-label="공고 검색어"></form>' +
      '<span class="menu-wrap"><button type="button" class="icon-btn bell" data-qa="notif-bell" aria-label="알림' + (un ? ', 읽지 않음 ' + un + '건' : '') + '" aria-haspopup="true" aria-expanded="false"><span class="b">' + I('bell') +
      '<span class="counter bell-count num" data-qa="notif-badge"' + (un ? '' : ' hidden') + '>' + un + '</span></span></button></span>' +
      '<span class="menu-wrap"><button type="button" class="acct" data-acct aria-haspopup="true" aria-expanded="false"><img src="assets/img/avatar-user.webp" alt=""><span data-qa="account-name">' + esc(p.manager) + '</span><span class="org nm-org">' + esc(p.company) + '</span>' + I('angle-small-down') + '</button></span>' +
      UI.btn('로그아웃', { cls: 'sm', attrs: 'data-qa="logout"' });
  }
  U.footerLinks = [['이용약관', '#/terms'], ['개인정보처리방침', '#/privacy'], ['도움말', '#/help'], ['관리자 페이지', 'admin.html#/dashboard']];

  /* ---------- 렌더 ---------- */
  var lastPath = null;
  U.render = function () {
    UI.closeMenu();
    var r = UI.route(), name = r.parts[0] || 'home';
    var open = { login: 1, signup: 1, terms: 1, privacy: 1, help: 1 };
    if (!U.loggedIn() && !open[name]) { location.replace('#/login?next=' + encodeURIComponent('#/' + r.raw)); return; }
    var fn = U.screens[name] || U.screens.home;
    if (!U.screens[name]) { r.parts = ['home']; name = 'home'; }
    var s = fn(r);
    var app = document.getElementById('app');
    if (s.bare) app.innerHTML = s.html;
    else {
      app.innerHTML = UI.header({ brand: '공사온', home: '#/home', crumbs: [[ORG, '#/home']].concat(s.crumbs || []), tab: s.tab, tabs: tabs(), right: headerRight() }) +
        '<div class="page"><main id="main">' + s.html + '</main>' + UI.footer({ links: U.footerLinks }) + '</div>';
    }
    document.title = (s.title || '공사온') + ' · 공사온';
    if (s.after) s.after();
    UI.mountReset(function () { GS.resetAll(); location.hash = '#/home'; location.reload(); });
    var key = r.parts.join('/');
    if (key !== lastPath) { window.scrollTo(0, 0); lastPath = key; }
  };
  U.refreshBadges = function () {
    var un = U.unread(), b = $('[data-qa=notif-badge]');
    if (b) { b.textContent = un; b.hidden = !un; }
    var bell = $('[data-qa=notif-bell]'); if (bell) bell.setAttribute('aria-label', '알림' + (un ? ', 읽지 않음 ' + un + '건' : ''));
    var tc = $('[data-tab=notifications] .counter');
    if (tc) { tc.textContent = un; tc.hidden = !un; }
    $$('[data-unread]').forEach(function (x) { x.textContent = un; });
  };

  /* 머리 이벤트(위임) */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var bell = t.closest('[data-qa=notif-bell]');
    if (bell) { e.preventDefault(); openBell(bell); return; }
    var acct = t.closest('[data-acct]');
    if (acct) {
      e.preventDefault();
      UI.menu(acct, '<div class="mh">' + esc(GS.profile().company) + ' · ' + esc(GS.profile().role) + '</div>' +
        '<a class="mi" href="#/me">' + I('user') + '내 정보</a><a class="mi" href="#/results?m=watch">' + I('star') + '관심 공고</a><a class="mi" href="#/analysis?view=saved">' + I('chart-histogram') + '내 분석</a><hr>' +
        '<a class="mi" href="admin.html#/dashboard">' + I('settings') + '관리자 페이지</a><button type="button" class="mi" data-logout2>' + I('sign-out-alt') + '로그아웃</button>');
      return;
    }
    if (t.closest('[data-qa=logout]') || t.closest('[data-logout2]')) { e.preventDefault(); U.logout(); return; }
    var al = t.closest('[data-alert-open]');
    if (al) { var id = al.getAttribute('data-alert-open'); var a = GS.alerts(); a.forEach(function (x) { if (x.id === id) x.read = true; }); GS.saveAlerts(a); UI.closeMenu(); U.refreshBadges(); }
  });
  document.addEventListener('submit', function (e) {
    if (e.target.matches('[data-hd-search]')) { e.preventDefault(); var v = e.target.q.value.trim(); location.hash = '#/search' + UI.qs({ q: v }); }
  });
  function openBell(btn) {
    var list = GS.alerts().slice().sort(function (a, b) { return (a.read - b.read) || (b.at - a.at); }).slice(0, 5);
    var html = '<div class="mh">알림 · 읽지 않음 ' + U.unread() + '건</div>' + list.map(function (a) {
      var k = GS.ALERT_KIND[a.kind];
      return '<a class="mi" style="white-space:normal;align-items:flex-start;padding:8px" href="' + alertHref(a) + '" data-alert-open="' + a.id + '">' + I(k[1].slice(2)) +
        '<span style="flex:1;min-width:0"><span style="display:block;font-weight:' + (a.read ? 400 : 600) + '">' + esc(a.title) + '</span><span class="small muted">' + k[0] + ' · ' + GS.relTime(Math.round((Date.now() - a.at) / 60000)) + '</span></span>' + (a.read ? '' : '<span class="pill accent">새 알림</span>') + '</a>';
    }).join('') + '<hr><a class="mi" href="#/notifications">' + I('list') + '알림 전체 보기</a>';
    var m = UI.menu(btn, html); if (m) m.style.width = '340px';
  }
  function alertHref(a) { return a.kind === 'result' ? '#/results/' + a.target : '#/notice/' + a.target; }
  U.alertHref = alertHref;
  U.logout = function () {
    var cur = location.hash || '#/home';
    GS.sset('auth', 'out');
    location.hash = '#/login?next=' + encodeURIComponent(cur);
  };

  /* 실시간 알림(시연 중 첫 진입 20초 뒤 1건) + 다른 탭(관리자)에서 온 알림 */
  U.startLive = function () {
    if (!GS.get('liveAlertDone', false)) {
      setTimeout(function () {
        if (GS.get('liveAlertDone', false) || !U.loggedIn()) return;
        GS.set('liveAlertDone', true);
        var n = GS.noticeById('R26BK00418237');
        if (!n) return;
        GS.pushAlert({ kind: 'new', target: n.id, title: n.title });
        U.refreshBadges();
        UI.toast('새 맞춤 공고 알림이 도착했어요 · ' + esc(n.title), { icon: 'bell', link: ['보기', '#/notice/' + n.id], ms: 8000 });
        if (/^#\/notifications/.test(location.hash)) U.render();
      }, 20000);
    }
    root.addEventListener('storage', function (e) {
      if (!e.key || e.key.indexOf('gongsaon:') !== 0) return;
      GS.invalidate();
      if (e.key === 'gongsaon:alerts') {
        var a = GS.alerts()[0];
        if (a && !a.read && Date.now() - a.at < 10000) UI.toast('새 맞춤 공고 알림이 도착했어요 · ' + esc(a.title), { icon: 'bell', link: ['보기', alertHref(a)], ms: 8000 });
        U.refreshBadges();
      }
    });
  };

  /* ---------- 공통 조각 ---------- */
  U.ini = function (agency) { return '<span class="ini" aria-hidden="true">' + esc(agency.replace(/^(서울특별시|인천광역시|부산광역시|대구광역시|광주광역시|대전광역시|울산광역시|세종특별자치시|제주특별자치도|충청남도)\s*/, '').charAt(0)) + '</span>'; };
  U.badges = function (n) {
    var b = '';
    if (n.daysLeft <= 3) b += '<span class="pill attn">' + I('hourglass-end') + '마감 임박 ' + GS.daysLabel(n.daysLeft) + '</span>';
    if (n.kind !== 'bid') b += '<span class="pill">' + GS.K[n.kind].name + '</span>';
    return b;
  };
  U.summaryLine = function (n) { return n.method + ' · ' + (n.regionLimit ? GS.regionName(n.region) + ' 지역제한' : '전국') + ' · ' + n.license + ' 면허'; };
  function hiTitle(t, kw) { if (!kw) return esc(t); var i = t.indexOf(kw); if (i < 0) return esc(t); return esc(t.slice(0, i)) + '<b>' + esc(kw) + '</b>' + esc(t.slice(i + kw.length)); }
  U.card = function (n, o) {
    o = o || {};
    var w = GS.isWatched(n.id);
    return '<article class="rcard" data-qa="result-item" data-id="' + n.id + '" data-region="' + n.region + '" data-type="' + n.type + '" data-budget="' + n.budget + '" data-days-left="' + n.daysLeft + '">' +
      '<div class="rc-main"><div class="rc-t">' + U.ini(n.agency) + '<a class="rc-title" data-qa="result-title" href="#/notice/' + n.id + '">' + hiTitle(n.title, o.kw) + '</a>' + U.badges(n) + '</div>' +
      '<p class="rc-desc">' + esc(U.summaryLine(n)) + '</p>' +
      (o.why ? '<div class="rc-why">' + n._why.map(function (x) { return '<span class="topic" data-qa="reco-reason">' + esc(x) + '</span>'; }).join('') + '</div>' : '') +
      '<ul class="rc-meta" data-qa="result-meta"><li>' + esc(n.agency) + '</li><li>' + GS.typeName(n.type) + '</li><li>' + GS.regionName(n.region) + '</li><li>마감 ' + GS.fmtDate(n.deadline) + '</li><li>' + n.id + '</li></ul></div>' +
      '<div class="rc-side">' + watchBtn(n.id, w) + '<div class="amt-wrap"><div class="amt">' + GS.fmtMoney(n.budget) + '</div><div class="amt-sub">기초금액</div></div></div></article>';
  };
  function watchBtn(id, w, count) {
    return UI.btn(w ? '관심 중' : '관심', { cls: 'sm', icon: 'star', iconCls: w ? 'star-on' : '', counter: count, attrs: 'data-watch="' + id + '" aria-pressed="' + w + '" aria-label="관심 공고 ' + (w ? '해제' : '등록') + '"' });
  }
  U.watchBtn = watchBtn;
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-watch]'); if (!b) return;
    e.preventDefault();
    var id = b.getAttribute('data-watch'), on = GS.toggleWatch(id), n = GS.noticeById(id);
    var hasCount = !!b.querySelector('.counter'), qa = b.getAttribute('data-qa');
    var nb = document.createElement('span');
    nb.innerHTML = watchBtn(id, on, hasCount && n ? U.watchCount(n) : undefined);
    nb = nb.firstChild; if (qa) nb.setAttribute('data-qa', qa);
    b.parentNode.replaceChild(nb, b); nb.focus();
    UI.toast(on ? '관심 공고에 담았어요' : '관심 공고에서 뺐어요', { icon: 'star', link: on ? ['관심 공고 보기', '#/results?m=watch'] : null, ms: 3000 });
  });
  var INIT_WATCH = ['R26BK00418211', 'R26BK00418268', 'R26BK00418366', 'R26BK00418283', 'R26BK00418351'];
  function wasInitial(id) { return INIT_WATCH.indexOf(id) >= 0; }
  U.watchCount = function (n) { var on = GS.isWatched(n.id), init = wasInitial(n.id); return n.watchers + (on && !init ? 1 : 0) - (!on && init ? 1 : 0); };

  U.pager = function (page, pages, hrefFn) {
    if (pages <= 1) return '';
    var h = '<nav class="pager" aria-label="페이지">';
    h += page > 1 ? '<a href="' + hrefFn(page - 1) + '" aria-label="이전 페이지"><em>' + I('angle-small-left') + ' 이전</em></a>' : '<span class="pg dis"><em>' + I('angle-small-left') + ' 이전</em></span>';
    var nums = [], k;
    for (k = 1; k <= pages; k++) if (k <= 2 || k > pages - 2 || Math.abs(k - page) <= 1) nums.push(k);
    var prev = 0;
    nums.forEach(function (x) { if (x - prev > 1) h += '<span class="gap">…</span>'; h += '<a href="' + hrefFn(x) + '"' + (x === page ? ' aria-current="page"' : '') + '><em>' + x + '</em></a>'; prev = x; });
    h += page < pages ? '<a href="' + hrefFn(page + 1) + '" aria-label="다음 페이지"><em>다음 ' + I('angle-small-right') + '</em></a>' : '<span class="pg dis"><em>다음 ' + I('angle-small-right') + '</em></span>';
    return h + '</nav>';
  };

  /* ---------- U2 공고 검색 ---------- */
  var DL = [['all', '전체'], ['3d', '3일 이내'], ['7d', '7일 이내'], ['30d', '30일 이내'], ['custom', '직접 입력']];
  var SORTS = [['reco', '추천순'], ['due', '마감 임박순'], ['budget', '예산 큰 순'], ['new', '최신 등록순']];
  function readState(q) {
    return {
      kind: q.kind || 'bid', regions: q.regions ? q.regions.split(',') : [], types: q.types ? q.types.split(',') : [], dl: q.dl || 'all', from: q.from || '', to: q.to || '',
      bmin: q.bmin || '', bmax: q.bmax || '', q: q.q || '', sort: q.sort || 'reco', page: +q.page || 1, more: q.more || ''
    };
  }
  function stateQs(s) { return UI.qs({ kind: s.kind === 'bid' ? '' : s.kind, regions: s.regions.join(','), types: s.types.join(','), dl: s.dl === 'all' ? '' : s.dl, from: s.dl === 'custom' ? s.from : '', to: s.dl === 'custom' ? s.to : '', bmin: s.bmin, bmax: s.bmax, q: s.q, sort: s.sort === 'reco' ? '' : s.sort, page: s.page > 1 ? s.page : '' }); }
  U.searchHref = function (o) { return '#/search' + stateQs(readState(o || {})); };
  function matches(n, s, skip) {
    if (skip !== 'kind' && n.kind !== s.kind) return false;
    if (skip !== 'regions' && s.regions.length && s.regions.indexOf(n.region) < 0) return false;
    if (skip !== 'types' && s.types.length && s.types.indexOf(n.type) < 0) return false;
    if (s.dl === '3d' && n.daysLeft > 3) return false;
    if (s.dl === '7d' && n.daysLeft > 7) return false;
    if (s.dl === '30d' && n.daysLeft > 30) return false;
    if (s.dl === 'custom') { var iso = GS.isoDate(n.deadline); if (s.from && iso < s.from) return false; if (s.to && iso > s.to) return false; }
    var eok = n.budget / 1e8;
    if (s.bmin !== '' && eok < +s.bmin) return false;
    if (s.bmax !== '' && eok > +s.bmax) return false;
    if (s.q) { var hay = n.title + ' ' + n.agency + ' ' + n.id; if (hay.indexOf(s.q) < 0) return false; }
    return true;
  }
  function countBy(list, key) { var m = {}; list.forEach(function (n) { m[n[key]] = (m[n[key]] || 0) + 1; }); return m; }

  U.screens.search = function (r) {
    var s = readState(r.q);
    var html = '<h1 class="sr-only" data-qa="page-title">공고 검색</h1><div class="search-layout">' +
      '<div class="sheet-scrim" data-sheet-close></div><aside class="facet-pane" data-qa="facet-pane" id="facet-pane" aria-label="검색 조건"></aside>' +
      '<div class="search-main"><section class="sr-col" id="sr-col" aria-label="검색 결과"></section>' +
      '<aside class="sr-aside" id="sr-aside" aria-label="내 공고 요약"></aside></div></div>';
    return {
      title: '공고 검색', tab: 'search', crumbs: [['공고 검색']], html: html,
      after: function () { searchMount(s); }
    };
  };
  function searchMount(s) {
    var pane = $('#facet-pane'), col = $('#sr-col'), aside = $('#sr-aside');
    var all = GS.withScores(GS.notices());
    var pending = { bmin: s.bmin, bmax: s.bmax, from: s.from, to: s.to };

    function facetHtml() {
      var kc = countBy(all.filter(function (n) { return matches(n, s, 'kind'); }), 'kind');
      var rc = countBy(all.filter(function (n) { return matches(n, s, 'regions'); }), 'region');
      var tc = countBy(all.filter(function (n) { return matches(n, s, 'types'); }), 'type');
      var regs = GS.REGIONS.slice().sort(function (a, b) { return (rc[b.code] || 0) - (rc[a.code] || 0); });
      var showAllR = s.more.indexOf('r') >= 0, showAllT = s.more.indexOf('t') >= 0;
      var regShow = showAllR ? regs : regs.slice(0, 6);
      s.regions.forEach(function (c) { if (regShow.every(function (x) { return x.code !== c; })) regShow.push(GS.R[c]); });
      var typeShow = showAllT ? GS.TYPES : GS.TYPES.slice(0, 6);
      s.types.forEach(function (c) { if (typeShow.every(function (x) { return x.code !== c; })) typeShow.push(GS.T[c]); });
      var bErr = budgetErr(), dErr = dateErr();
      return '<div class="fp-hd"><h2>조건</h2>' + UI.btn('전체 초기화', { cls: 'sm invisible', attrs: 'data-qa="clear-all"' }) + '<button type="button" class="icon-btn x" data-sheet-close aria-label="조건 닫기">' + I('cross-small') + '</button></div>' +
        '<div class="facet-group" role="group" aria-label="공고 구분">' + GS.KINDS.map(function (k) {
          return '<button type="button" class="facet-item" data-qa="facet-item" data-kind="' + k.code + '" aria-pressed="' + (s.kind === k.code) + '">' + I(k.code === 'bid' ? 'document' : k.code === 'rebid' ? 'refresh' : k.code === 'revise' ? 'pencil' : 'list-check') + '<span>' + k.name + '</span><span class="counter num" data-qa="facet-count">' + GS.comma(kc[k.code] || 0) + '</span></button>';
        }).join('') + '</div>' +
        '<div class="facet-group"><h3 id="fg-type">공종</h3><div role="group" aria-labelledby="fg-type">' + typeShow.map(function (t) {
          return '<label class="ck-item facet-check"><input type="checkbox" data-qa="f-type-' + t.code + '" data-f="types" value="' + t.code + '"' + (s.types.indexOf(t.code) >= 0 ? ' checked' : '') + '><span class="box"></span><span class="t">' + t.name + '</span><span class="counter num">' + GS.comma(tc[t.code] || 0) + '</span></label>';
        }).join('') + '</div><button type="button" class="facet-more" data-more="t" aria-expanded="' + showAllT + '">' + I(showAllT ? 'angle-small-down' : 'plus') + (showAllT ? '공종 접기' : '공종 더 보기') + '</button></div>' +
        '<div class="facet-group"><h3 id="fg-reg">지역</h3><div role="group" aria-labelledby="fg-reg">' + regShow.map(function (g) {
          return '<label class="ck-item facet-check"><input type="checkbox" data-qa="f-region-' + g.code + '" data-f="regions" value="' + g.code + '"' + (s.regions.indexOf(g.code) >= 0 ? ' checked' : '') + '><span class="box"></span><span class="t">' + g.name + '</span><span class="counter num">' + GS.comma(rc[g.code] || 0) + '</span></label>';
        }).join('') + '</div><button type="button" class="facet-more" data-more="r" aria-expanded="' + showAllR + '">' + I(showAllR ? 'angle-small-down' : 'plus') + (showAllR ? '지역 접기' : '지역 더 보기') + '</button></div>' +
        '<div class="facet-group"><h3 id="fg-dl">입찰 마감일</h3><div style="padding:0 8px">' + UI.select(DL, s.dl, { cls: 'field h32', attrs: 'data-qa="f-deadline" id="f-deadline"', aria: '입찰 마감일' }) + '</div>' +
        (s.dl === 'custom' ? '<div class="range"><label class="inp' + (dErr ? ' invalid' : '') + '" style="flex:1"><input type="date" data-range="from" value="' + esc(pending.from) + '" aria-label="마감일 시작"></label><span class="tilde">~</span><label class="inp' + (dErr ? ' invalid' : '') + '" style="flex:1"><input type="date" data-range="to" value="' + esc(pending.to) + '" aria-label="마감일 끝"></label></div>' +
          '<div class="range-err"><p class="field-err" id="err-date">' + (dErr ? I('exclamation') + dErr : '') + '</p></div>' : '') + '</div>' +
        '<div class="facet-group"><h3 id="fg-b">예산(억 원)</h3><div class="range"><label class="inp' + (bErr ? ' invalid' : '') + '"><input type="number" inputmode="decimal" min="0" step="0.1" data-qa="f-budget-min" data-range="bmin" value="' + esc(pending.bmin) + '" placeholder="최소" aria-label="예산 최소(억 원)" aria-describedby="err-b"><span class="unit">억</span></label><span class="tilde">~</span>' +
        '<label class="inp' + (bErr ? ' invalid' : '') + '"><input type="number" inputmode="decimal" min="0" step="0.1" data-qa="f-budget-max" data-range="bmax" value="' + esc(pending.bmax) + '" placeholder="최대" aria-label="예산 최대(억 원)" aria-describedby="err-b"><span class="unit">억</span></label></div>' +
        '<div class="range-err"><p class="field-err" id="err-b">' + (bErr ? I('exclamation') + bErr : '') + '</p></div>' +
        '<div class="range-actions">' + UI.btn('적용', { attrs: 'data-qa="apply-range"' + (bErr || dErr ? ' disabled' : '') }) + '<span class="small muted">기초금액 기준</span></div></div>' +
        '<div class="fp-foot">' + UI.btn('결과 ' + GS.comma(filtered().length) + '건 보기', { cls: 'primary block', attrs: 'data-sheet-close' }) + '</div>';
    }
    function budgetErr() { var a = pending.bmin, b = pending.bmax; if (a !== '' && +a < 0 || b !== '' && +b < 0) return '0 이상으로 입력해 주세요'; if (a !== '' && b !== '' && +a > +b) return '최소 예산이 최대 예산보다 커요'; return ''; }
    function dateErr() { if (s.dl !== 'custom') return ''; if (pending.from && pending.to && pending.from > pending.to) return '끝 날짜가 시작 날짜보다 빨라요'; return ''; }
    function filtered() { return all.filter(function (n) { return matches(n, s); }); }
    function sorted(list) {
      var l = list.slice();
      if (s.sort === 'due') l.sort(function (a, b) { return a.daysLeft - b.daysLeft || a.deadline - b.deadline; });
      else if (s.sort === 'budget') l.sort(function (a, b) { return b.budget - a.budget; });
      else if (s.sort === 'new') l.sort(function (a, b) { return a.regDaysAgo - b.regDaysAgo || b.reg - a.reg; });
      else l.sort(GS.recoSort);
      return l;
    }
    function chipsHtml() {
      var c = [];
      s.regions.forEach(function (x) { c.push(['regions', x, GS.regionName(x)]); });
      s.types.forEach(function (x) { c.push(['types', x, GS.typeName(x)]); });
      if (s.dl !== 'all') c.push(['dl', '', s.dl === 'custom' ? '마감 ' + (s.from || '처음') + ' ~ ' + (s.to || '끝') : '마감 ' + DL.filter(function (d) { return d[0] === s.dl; })[0][1]]);
      if (s.bmin !== '' || s.bmax !== '') c.push(['budget', '', (s.bmin !== '' ? s.bmin + '억' : '') + '~' + (s.bmax !== '' ? s.bmax + '억' : '')]);
      if (s.q) c.push(['q', '', '검색어 "' + s.q + '"']);
      if (!c.length) return '';
      return '<div class="chips" aria-label="적용한 조건">' + c.map(function (x) { return '<button type="button" class="chip" data-qa="chip" data-chip="' + x[0] + '" data-v="' + esc(x[1]) + '" aria-label="' + esc(x[2]) + ' 조건 빼기"><span>' + esc(x[2]) + I('cross-small') + '</span></button>'; }).join('') +
        UI.btn('전체 초기화', { cls: 'sm', attrs: 'data-clear2' }) + '</div>';
    }
    function resultsHtml() {
      var t0 = performance.now();
      var list = filtered();
      var reco = [], rest;
      var prefs = GS.prefs();
      if (list.length >= 6 && !s.q) reco = list.filter(function (n) { return n._s >= 60; }).sort(GS.recoSort).slice(0, 3);
      var rid = {}; reco.forEach(function (n) { rid[n.id] = 1; });
      rest = sorted(list.filter(function (n) { return !rid[n.id]; }));
      var per = 10, pages = Math.max(1, Math.ceil(rest.length / per)); if (s.page > pages) s.page = pages;
      var pg = rest.slice((s.page - 1) * per, s.page * per);
      var ms = Math.max(0.01, (performance.now() - t0) / 1000).toFixed(2);
      var kindName = GS.K[s.kind].name;
      var h = '<div class="sr-mbar"><span class="lab">구분:</span>' + UI.select(GS.KINDS.map(function (k) { return [k.code, k.name]; }), s.kind, { cls: 'sm', attrs: 'data-mkind', aria: '공고 구분' }) +
        '<span class="sp"></span>' + UI.btn('조건', { cls: 'sm', icon: 'filter', counter: (s.regions.length + s.types.length + (s.dl !== 'all') + (s.bmin !== '' || s.bmax !== '')) || null, attrs: 'data-sheet-open aria-controls="facet-pane"' }) + '</div>' +
        '<div class="sr-bar"><p class="cnt" data-qa="result-count" aria-live="polite">' + kindName + ' 검색 결과 ' + GS.comma(list.length) + '건 <span class="muted">(' + ms + '초)</span></p><span class="sp"></span>' +
        UI.select(SORTS, s.sort, { cls: 'sm', label: '정렬:', attrs: 'data-qa="sort"', aria: '정렬' }) + '</div>' + chipsHtml();
      if (!list.length) {
        var tries = [], k;
        var keys = [['budget', '예산 조건'], ['dl', '마감일 조건'], ['types', '공종 조건'], ['regions', '지역 조건'], ['q', '검색어']];
        keys.forEach(function (kk) {
          var t = JSON.parse(JSON.stringify(s));
          if (kk[0] === 'budget') { if (s.bmin === '' && s.bmax === '') return; t.bmin = ''; t.bmax = ''; }
          else if (kk[0] === 'dl') { if (s.dl === 'all') return; t.dl = 'all'; }
          else if (kk[0] === 'q') { if (!s.q) return; t.q = ''; }
          else { if (!s[kk[0]].length) return; t[kk[0]] = []; }
          tries.push([kk, all.filter(function (n) { return matches(n, t); }).length]);
        });
        tries.sort(function (a, b) { return b[1] - a[1]; });
        k = tries[0];
        h += '<div class="empty-card">' + I('search') + '<h3>조건에 맞는 공고가 없어요</h3><p>조건을 하나 빼면 결과가 나올 수 있어요.</p>' +
          (k && k[1] ? UI.btn(k[0][1] + ' 빼기 → ' + GS.comma(k[1]) + '건', { attrs: 'data-relax="' + k[0][0] + '"' }) : UI.btn('전체 초기화', { attrs: 'data-clear2' })) + '</div>';
        return h;
      }
      if (reco.length) {
        h += '<section class="reco" data-qa="reco-section" aria-labelledby="reco-h"><div class="reco-hd"><h2 id="reco-h">' + I('bookmark') + '맞춤 추천 ' + reco.length + '건</h2>' +
          '<p>' + esc(GS.profile().manager) + ' 님 선호 조건(' + prefs.regions.map(GS.regionName).join('·') + ' · ' + prefs.types.map(GS.typeName).join('·') + ' · ' + prefs.budgetMin + '억~' + prefs.budgetMax + '억)과 맞는 공고</p>' +
          '<a href="#/me">선호 조건 바꾸기</a></div>' + reco.map(function (n) { return '<div data-qa="reco-item">' + U.card(n, { why: true }) + '</div>'; }).join('') + '</section>';
      }
      if (reco.length) h += '<h2 class="rlist-hd">전체 결과 <span class="counter num">' + GS.comma(rest.length) + '</span><span class="small muted" style="font-weight:400">맞춤 추천 ' + reco.length + '건 제외</span></h2>';
      h += '<div class="rlist" data-qa="result-list">' + pg.map(function (n) { return U.card(n, { kw: s.q }); }).join('') + '</div>';
      h += U.pager(s.page, pages, function (p) { var t = JSON.parse(JSON.stringify(s)); t.page = p; return '#/search' + stateQs(t); });
      return h;
    }
    function asideHtml() {
      var w = GS.watch().map(GS.noticeById).filter(function (n) { return n && n.daysLeft <= 7 && n.daysLeft >= 0; }).sort(function (a, b) { return a.daysLeft - b.daysLeft; });
      var v = GS.viewed().map(GS.noticeById).filter(Boolean).slice(0, 4);
      return '<div class="aside-box"><h2>' + I('hourglass-end') + '마감 임박 내 관심 공고 <span class="counter">' + w.length + '</span></h2><p class="ds">7일 안에 입찰이 마감되는 관심 공고</p>' +
        (w.length ? '<ul class="aside-list">' + w.map(function (n) { return '<li><a href="#/notice/' + n.id + '"><span class="tt">' + esc(n.title) + '</span><span class="mm"><span>' + GS.fmtDate(n.deadline) + '</span><b class="num" style="color:var(--attention)">' + GS.daysLabel(n.daysLeft) + '</b></span></a></li>'; }).join('') + '</ul>' : '<p class="muted">마감 임박 관심 공고가 없어요.</p>') + '</div>' +
        '<div class="aside-box"><h2>' + I('time-past') + '최근 본 공고</h2>' + (v.length ? '<ul class="aside-list">' + v.map(function (n) { return '<li><a href="#/notice/' + n.id + '"><span class="tt">' + esc(n.title) + '</span><span class="mm"><span>' + esc(n.agency) + '</span><span class="num">' + GS.fmtMoney(n.budget) + '</span></span></a></li>'; }).join('') + '</ul>' : '<p class="muted">아직 본 공고가 없어요.</p>') + '</div>' +
        '<p class="protip">' + I('info') + '<span><b>검색 팁</b> 공고번호(R26BK…)나 발주기관 이름으로도 찾을 수 있어요.</span></p>';
    }
    function paint(which) {
      if (which !== 'results') pane.innerHTML = facetHtml();
      col.innerHTML = resultsHtml();
      if (!which) aside.innerHTML = asideHtml();
      var fpCount = pane.querySelector('.fp-foot .t'); if (fpCount) fpCount.textContent = '결과 ' + GS.comma(filtered().length) + '건 보기';
    }
    function commit(which, keepFocusSel) {
      s.page = which === 'page' ? s.page : 1;
      history.replaceState(null, '', '#/search' + stateQs(s));
      var af = document.activeElement, sel = keepFocusSel || (af && af.getAttribute('data-qa') ? '[data-qa="' + af.getAttribute('data-qa') + '"]' : null);
      paint(which === 'facet' ? 'all' : which);
      if (sel) { var el = document.querySelector(sel); if (el) el.focus(); }
    }
    paint();
    pane.addEventListener('change', function (e) {
      var t = e.target;
      if (t.matches('[data-f]')) { var arr = s[t.getAttribute('data-f')], v = t.value, i = arr.indexOf(v); if (t.checked && i < 0) arr.push(v); if (!t.checked && i >= 0) arr.splice(i, 1); commit('facet'); }
      else if (t.matches('[data-qa=f-deadline]')) { s.dl = t.value; if (s.dl !== 'custom') { s.from = ''; s.to = ''; pending.from = ''; pending.to = ''; } commit('facet', '[data-qa=f-deadline]'); }
    });
    pane.addEventListener('input', function (e) {
      var t = e.target; if (!t.matches('[data-range]')) return;
      pending[t.getAttribute('data-range')] = t.value;
      var be = budgetErr(), de = dateErr();
      var eb = $('#err-b'); if (eb) eb.innerHTML = be ? I('exclamation') + be : '';
      $$('[data-range=bmin],[data-range=bmax]', pane).forEach(function (x) { x.parentNode.classList.toggle('invalid', !!be); });
      var ed = $('#err-date'); if (ed) ed.innerHTML = de ? I('exclamation') + de : '';
      $$('[data-range=from],[data-range=to]', pane).forEach(function (x) { x.parentNode.classList.toggle('invalid', !!de); });
      var ap = $('[data-qa=apply-range]', pane); if (ap) ap.disabled = !!(be || de);
      if ((t.getAttribute('data-range') === 'from' || t.getAttribute('data-range') === 'to') && !de) { s.from = pending.from; s.to = pending.to; commit('results'); }
    });
    pane.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('[data-range]')) { e.preventDefault(); var ap = $('[data-qa=apply-range]', pane); if (ap && !ap.disabled) ap.click(); } });
    function onClick(e) {
      var t = e.target, b;
      if ((b = t.closest('[data-kind]'))) { s.kind = b.getAttribute('data-kind'); commit('facet', '[data-kind="' + s.kind + '"]'); return; }
      if ((b = t.closest('[data-more]'))) { var m = b.getAttribute('data-more'); s.more = s.more.indexOf(m) >= 0 ? s.more.replace(m, '') : s.more + m; paint('all'); var nb = pane.querySelector('[data-more="' + m + '"]'); if (nb) nb.focus(); return; }
      if (t.closest('[data-qa=apply-range]')) { if (budgetErr() || dateErr()) return; s.bmin = pending.bmin; s.bmax = pending.bmax; s.from = pending.from; s.to = pending.to; commit('results'); return; }
      if (t.closest('[data-qa=clear-all]') || t.closest('[data-clear2]')) { s.kind = 'bid'; s.regions = []; s.types = []; s.dl = 'all'; s.from = s.to = s.bmin = s.bmax = s.q = ''; pending = { bmin: '', bmax: '', from: '', to: '' }; commit('facet'); return; }
      if ((b = t.closest('[data-chip]'))) {
        var k = b.getAttribute('data-chip'), v = b.getAttribute('data-v');
        if (k === 'regions' || k === 'types') s[k] = s[k].filter(function (x) { return x !== v; });
        else if (k === 'dl') { s.dl = 'all'; s.from = s.to = pending.from = pending.to = ''; }
        else if (k === 'budget') { s.bmin = s.bmax = pending.bmin = pending.bmax = ''; }
        else if (k === 'q') s.q = '';
        commit('facet'); var c = col.querySelector('[data-qa=chip]'); (c || col.querySelector('[data-qa=sort]')).focus(); return;
      }
      if ((b = t.closest('[data-relax]'))) {
        var rk = b.getAttribute('data-relax');
        if (rk === 'budget') { s.bmin = s.bmax = pending.bmin = pending.bmax = ''; } else if (rk === 'dl') { s.dl = 'all'; } else if (rk === 'q') s.q = ''; else s[rk] = [];
        commit('facet'); return;
      }
      if (t.closest('[data-sheet-open]')) { pane.classList.add('open'); $('.sheet-scrim').classList.add('open'); var f = pane.querySelector('button,input'); if (f) f.focus(); return; }
      if (t.closest('[data-sheet-close]')) { pane.classList.remove('open'); $('.sheet-scrim').classList.remove('open'); var ob = col.querySelector('[data-sheet-open]'); if (ob && innerWidth < 768) ob.focus(); return; }
      var pa = t.closest('.pager a'); if (pa) { e.preventDefault(); s.page = +(/page=(\d+)/.exec(pa.getAttribute('href')) || [0, 1])[1]; commit('page'); col.scrollIntoView(); }
    }
    pane.addEventListener('click', onClick);
    col.addEventListener('click', onClick);
    $('.sheet-scrim').addEventListener('click', onClick);
    col.addEventListener('change', function (e) {
      if (e.target.matches('[data-qa=sort]')) { s.sort = e.target.value; commit('results', '[data-qa=sort]'); }
      if (e.target.matches('[data-mkind]')) { s.kind = e.target.value; commit('facet', '[data-mkind]'); }
    });
    // 검색어: 머리 검색창 + 결과 화면 검색어 입력([data-qa=f-keyword])
    var hs = $('[data-hd-search] input');
    if (hs) { hs.value = s.q; hs.setAttribute('data-qa', 'f-keyword'); }
    var form = $('[data-hd-search]');
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); e.stopPropagation(); s.q = hs.value.trim(); commit('facet'); }, true);
    if (innerWidth < 1012) {   // 머리 검색창이 숨는 폭: 결과 위에 같은 검색어 입력을 둔다
      var kw = document.createElement('form'); kw.className = 'hd-search'; kw.style.cssText = 'display:flex;width:100%;margin:-8px 0 8px';
      kw.innerHTML = I('search') + '<input type="search" data-qa="f-keyword" placeholder="공고명·발주기관·공고번호" aria-label="공고 검색어" value="' + esc(s.q) + '">';
      if (hs) hs.removeAttribute('data-qa');
      col.parentNode.insertBefore(kw, col);
      kw.style.gridColumn = '1/-1';
      kw.addEventListener('submit', function (e) { e.preventDefault(); s.q = kw.querySelector('input').value.trim(); commit('facet'); });
    }
  }

  /* ---------- U3 공고 상세 ---------- */
  U.docs = function (n) {
    return [
      { name: '입찰공고문.pdf', icon: 'file-pdf', desc: '공고 본문 · 입찰 참가 자격과 일정', size: '412KB', type: 'pdf' },
      { name: '공종별 내역서.csv', icon: 'file-csv', desc: '공종별 수량·단가 내역(표 파일)', size: '86KB', type: 'csv' },
      { name: '현장설명서.pdf', icon: 'file-pdf', desc: '현장 위치·작업 조건·안전 유의 사항', size: '1.3MB', type: 'pdf' }
    ];
  };
  U.docBlob = function (n, d) {
    if (d.type === 'csv') {
      var r = GS.rng(n.id + 'csv'), rows = [['공종', '세부 공종', '단위', '수량', '단가(원)', '금액(원)']], items = ['터파기', '관 부설', '되메우기', '포장 복구', '가시설', '부대공'];
      items.forEach(function (it) { var q = 10 + Math.floor(r() * 900), u = 10000 + Math.floor(r() * 300) * 1000; rows.push([GS.typeName(n.type), it, it === '관 부설' ? 'm' : 'm³', q, u, q * u]); });
      return UI.csv([['공사온 샘플 내역서 — ' + n.title + ' (' + n.id + ')']].concat(rows));
    }
    return UI.pdf(['Gongsaon sample document (demo data)', 'Notice ID: ' + n.id, 'File: ' + (d.name.indexOf('현장') === 0 ? 'Site briefing' : 'Bid notice'), 'Base amount (KRW): ' + GS.comma(n.budget), 'Deadline: ' + GS.isoDate(n.deadline) + ' ' + GS.fmtTime(n.deadline), 'This file is a placeholder for the demo.']);
  };
  U.screens.notice = function (r) {
    var n = GS.noticeById(r.parts[1]);
    if (!n || n.status !== '게시중') {
      return { title: '공고 없음', tab: 'search', crumbs: [['공고 검색', '#/search'], ['공고']], html: '<div class="wrap"><div class="empty-card">' + I('document') + '<h3>삭제되었거나 게시가 끝난 공고예요</h3><p>공고 번호 ' + esc(r.parts[1] || '') + '</p>' + UI.btn('공고 검색으로', { href: '#/search', cls: 'primary' }) + '</div></div>' };
    }
    GS.markViewed(n.id);
    GS.withScores([n]);
    var docs = U.docs(n), dls = GS.get('downloads', {})[n.id] || [];
    var sim = GS.withScores(GS.notices().filter(function (x) { return x.id !== n.id && x.type === n.type && x.region === n.region; })).sort(function (a, b) { return Math.abs(a.budget - n.budget) - Math.abs(b.budget - n.budget); });
    var bidrate = GS.analysis({ view: 'bidrate', period: '3m', type: n.type, region: n.region, metric: 'rate' });
    var avgRate = (87.745 + (GS.hash(n.id) % 900) / 1000).toFixed(3);
    var expect = GS.safeInt(80 + GS.hash(n.id + 'b') % 220);
    var alertsOn = (GS.get('noticeAlerts', [])).indexOf(n.id) >= 0;
    var html = '<div class="wrap-1216"><div class="repo-hd">' + U.ini(n.agency) + '<h1 data-qa="notice-title">' + esc(n.title) + '</h1><span class="pill">' + GS.K[n.kind].name + '</span>' + (n.daysLeft <= 3 ? '<span class="pill attn">' + I('hourglass-end') + '마감 임박 ' + GS.daysLabel(n.daysLeft) + '</span>' : '') +
      '<div class="acts">' + UI.btn(alertsOn ? '알림 받는 중' : '알림 받기', { cls: 'sm', icon: 'bell', attrs: 'data-nalert aria-pressed="' + alertsOn + '"' }) +
      '<span data-qa="watch-toggle-wrap">' + watchBtn(n.id, GS.isWatched(n.id), U.watchCount(n)).replace('data-watch=', 'data-qa="watch-toggle" data-watch=') + '</span>' +
      UI.btn('링크 복사', { cls: 'sm', icon: 'link', attrs: 'data-copy' }) + '</div></div>' +
      '<div class="repo-grid"><div class="repo-main"><div class="repo-tools">' +
      UI.select([['v2', n.corrections ? '정정 ' + n.corrections + '차 공고' : '1차 공고'], ['v1', '1차 공고(최초)']], 'v2', { cls: 'sm', attrs: 'data-ver', aria: '공고 차수' }) +
      '<button type="button" class="lnk" data-hist>' + I('time-past') + '정정 이력 <span class="muted">' + n.corrections + '</span></button><button type="button" class="lnk" data-qna>' + I('interrogation') + '질의응답 <span class="muted">' + n.qna + '</span></button><span class="sp"></span>' +
      '<label class="inp" style="width:200px"><span class="pre">' + I('search') + '</span><input type="search" data-docq placeholder="서류 찾기" aria-label="서류 찾기"></label>' +
      UI.btn('서류 모두 내려받기', { cls: 'primary', icon: 'download', attrs: 'data-qa="primary-action" data-dl-all' }) + '</div>' +
      '<div class="doc-box"><div class="doc-commit">' + I('pencil') + '<span class="msg">' + (n.corrections ? '<b>정정</b> 개찰일시 ' + GS.fmtDate(n.open) + '로 변경' : '<b>최초 공고</b> 등록 ' + GS.fmtDate(n.reg)) + '</span><span class="small muted">' + GS.fmtDay(n.reg) + '</span>' +
      '<button type="button" class="lnk btn-hist" data-hist style="display:inline-flex;align-items:center;gap:6px;min-height:44px;border:0;background:none;cursor:pointer;font-weight:600">' + I('time-past') + '이력 ' + n.corrections + '</button></div>' +
      '<table class="doc-table" data-qa="doc-table"><tbody>' + docs.map(function (d, i) {
        var done = dls.indexOf(d.name) >= 0;
        return '<tr data-doc="' + i + '"><td class="fi">' + I(d.icon) + '</td><td class="fn">' + esc(d.name) + '</td><td class="fd">' + esc(d.desc) + '</td><td class="fdt">' + GS.fmtShort(n.reg) + '</td><td class="fs">' + d.size + '</td>' +
          '<td class="fa"><span class="dl-cell"><span class="dl-done' + (done ? ' on' : '') + '"' + (i === 0 || done ? ' data-qa="download-done"' : '') + ' data-done="' + i + '">' + I('check') + '내려받음</span>' + UI.btn('내려받기', { cls: 'sm', icon: 'download', attrs: 'data-qa="doc-download" data-dl="' + i + '" aria-label="' + esc(d.name) + ' 내려받기"' }) + '</span></td></tr>';
      }).join('') + '<tr class="doc-empty" hidden><td colspan="6" class="muted" style="text-align:center">이름이 맞는 서류가 없어요</td></tr></tbody></table></div>' +
      '<div class="readme"><div class="readme-hd">' + I('list') + '입찰 개요</div><div class="readme-bd"><h2>' + esc(n.title) + '</h2><p>' + esc(n.agency) + '이(가) 발주한 ' + GS.typeName(n.type) + ' 공사입니다. ' + (n.regionLimit ? GS.regionName(n.region) + ' 지역 업체만 참가할 수 있고, ' : '') + n.license + ' 면허가 필요합니다.</p>' +
      '<dl class="defs"><dt>공고번호</dt><dd>' + n.id + '</dd><dt>공고 구분</dt><dd>' + GS.K[n.kind].name + '</dd><dt>계약방법</dt><dd>' + n.method + '</dd><dt>기초금액</dt><dd>' + GS.fmtMoney(n.budget) + '</dd><dt>추정가격</dt><dd>' + GS.fmtMoney(n.est) + '</dd>' +
      '<dt>입찰마감</dt><dd>' + GS.fmtDate(n.deadline) + '</dd><dt>개찰일시</dt><dd>' + GS.fmtDate(n.open) + '</dd><dt>지역제한</dt><dd>' + (n.regionLimit ? GS.regionName(n.region) : '전국') + '</dd><dt>면허 요건</dt><dd>' + n.license + '</dd><dt>공동도급</dt><dd>' + n.joint + '</dd></dl></div></div></div>' +
      '<aside class="about" aria-label="공고 요약"><h2>공고 요약</h2><p class="lead">' + esc(U.summaryLine(n)) + '</p><p class="big">' + GS.fmtMoney(n.budget) + ' <span class="small muted" style="font-weight:400">기초금액</span></p>' +
      '<div class="topics"><span class="topic">' + GS.typeName(n.type) + '</span><span class="topic">' + GS.regionName(n.region) + '</span><span class="topic">' + n.method + '</span></div>' +
      '<ul class="stats"><li>' + I('hourglass-end') + '<span>마감 <b>' + GS.daysLabel(n.daysLeft) + '</b> · ' + GS.fmtDate(n.deadline) + '</span></li><li>' + I('building') + '<span>' + esc(n.agency) + '</span></li><li>' + I('users-alt') + '<span>예상 참여 <b class="num">' + expect + '</b>개사</span></li>' +
      '<li>' + I('chart-histogram') + '<span>유사 공고 평균 투찰률 <b class="num">' + avgRate + '%</b></span></li><li>' + I('star') + '<span>관심 <b class="num" data-wc>' + U.watchCount(n) + '</b>명</span></li></ul><hr>' +
      '<h2>이 공고 분석</h2><p class="small muted">' + GS.regionName(n.region) + ' · ' + GS.typeName(n.type) + ' 최근 3개월 투찰률 분포</p><div class="mini" data-chart="mini"></div>' +
      '<a class="more" href="#/analysis?view=bidrate&type=' + n.type + '&region=' + n.region + '">분석에서 보기 ' + I('angle-small-right') + '</a><hr>' +
      '<h2>유사 공고 <span class="counter">' + Math.min(8, sim.length) + '</span></h2><ul class="simlist">' + sim.slice(0, 4).map(function (x) { return '<li><a href="#/notice/' + x.id + '"><span class="tt">' + esc(x.title) + '</span><span class="mm">' + GS.fmtMoney(x.budget) + ' · 마감 ' + GS.fmtDay(x.deadline) + '</span></a></li>'; }).join('') + '</ul></aside></div></div>';
    return {
      title: n.title, tab: 'search', crumbs: [['공고 검색', '#/search'], [n.id]], html: html,
      after: function () {
        var mini = $('[data-chart=mini]'); mini._draw = function () { UI.drawChart(mini, bidrate, { height: 96, small: true, noX: true, aria: '유사 공고 투찰률 분포' }); }; mini._draw();
        var main = $('#main');
        function mark(i) {
          var all = GS.get('downloads', {}), list = all[n.id] || []; if (list.indexOf(docs[i].name) < 0) list.push(docs[i].name); all[n.id] = list; GS.set('downloads', all);
          var el = main.querySelector('[data-done="' + i + '"]'); el.classList.add('on'); el.setAttribute('data-qa', 'download-done');
        }
        main.addEventListener('click', function (e) {
          var t = e.target, b;
          if ((b = t.closest('[data-dl]'))) { var i = +b.getAttribute('data-dl'); UI.download(docs[i].name, U.docBlob(n, docs[i])); mark(i); UI.toast(esc(docs[i].name) + ' 내려받기를 시작했어요', { icon: 'download', ms: 3000 }); return; }
          if (t.closest('[data-dl-all]')) {
            Promise.all(docs.map(function (d) { return UI.blobBytes(U.docBlob(n, d)); })).then(function (bytes) {
              UI.download(n.id + '_입찰서류.zip', UI.zip(docs.map(function (d, i) { return { name: d.name, data: bytes[i] }; })));
              docs.forEach(function (d, i) { mark(i); });
              UI.toast('서류 ' + docs.length + '개를 묶어 내려받았어요', { icon: 'download', ms: 3000 });
            });
            return;
          }
          if ((b = t.closest('[data-nalert]'))) {
            var l = GS.get('noticeAlerts', []), on = l.indexOf(n.id) < 0; if (on) l.push(n.id); else l.splice(l.indexOf(n.id), 1); GS.set('noticeAlerts', l);
            b.outerHTML = UI.btn(on ? '알림 받는 중' : '알림 받기', { cls: 'sm', icon: 'bell', attrs: 'data-nalert aria-pressed="' + on + '"' });
            UI.toast(on ? '정정·마감·결과 알림을 받아요' : '이 공고 알림을 껐어요', { icon: 'bell', ms: 3000 }); var nb = main.querySelector('[data-nalert]'); if (nb) nb.focus(); return;
          }
          if (t.closest('[data-copy]')) {
            var url = location.href; var ok = function () { UI.toast('공고 링크를 복사했어요', { icon: 'link', ms: 3000 }); };
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, ok); else ok();
            return;
          }
          if (t.closest('[data-hist]')) {
            UI.dialog({ title: '정정 이력 ' + n.corrections + '건', ok: false, cancel: '닫기', body: n.corrections ? '<ul class="aside-list">' + '<li><a href="#/notice/' + n.id + '" onclick="return false"><span class="tt">개찰일시 변경</span><span class="mm"><span>' + GS.fmtDate(GS.dayOffset(n.daysLeft, 10)) + ' → ' + GS.fmtDate(n.open) + '</span><span>' + GS.fmtShort(n.reg) + '</span></span></a></li>' + (n.corrections > 1 ? '<li><a href="#/notice/' + n.id + '" onclick="return false"><span class="tt">현장설명서 교체(공사 구간 도면 추가)</span><span class="mm"><span>현장설명서.pdf</span><span>' + GS.fmtShort(GS.dayOffset(-n.regDaysAgo - 1)) + '</span></span></a></li>' : '') + '</ul>' : '<p class="muted">정정된 내용이 없어요.</p>' });
            return;
          }
          if (t.closest('[data-qna]')) {
            UI.dialog({ title: '질의응답 ' + n.qna + '건', ok: false, cancel: '닫기', body: n.qna ? '<dl class="defs"><dt>질의</dt><dd>공동도급 시 분담 비율 제한이 있나요?</dd><dt>답변</dt><dd>' + n.joint + '이며, 대표사 지분은 50% 이상입니다.</dd><dt>질의</dt><dd>현장설명회 참석이 필수인가요?</dd><dt>답변</dt><dd>필수가 아니며 현장설명서로 대신합니다.</dd></dl>' : '<p class="muted">등록된 질의가 없어요.</p>' });
          }
        });
        main.addEventListener('change', function (e) { if (e.target.matches('[data-ver]')) UI.toast(e.target.value === 'v1' ? '최초 공고 기준으로 서류 목록을 보고 있어요' : '최신 정정 공고 기준으로 보고 있어요', { icon: 'info', ms: 3000 }); });
        var dq = main.querySelector('[data-docq]');
        dq.addEventListener('input', function () { var v = dq.value.trim(), any = false; $$('tr[data-doc]', main).forEach(function (tr) { var hit = !v || tr.textContent.indexOf(v) >= 0; tr.hidden = !hit; any = any || hit; }); main.querySelector('.doc-empty').hidden = any; });
        main.addEventListener('click', function (e) { if (e.target.closest('[data-watch]')) setTimeout(function () { var wc = main.querySelector('[data-wc]'); if (wc) wc.textContent = U.watchCount(n); var wb = main.querySelector('[data-watch]'); if (wb && !wb.hasAttribute('data-qa')) wb.setAttribute('data-qa', 'watch-toggle'); }, 0); });
      }
    };
  };

  /* ---------- U4 입찰 결과 ---------- */
  var RMENU = [['all', '전체 결과', 'gavel', '입찰 결과'], ['mine', '내가 참여한 공고', 'briefcase', '내가 참여한 공고'], ['watch', '관심 공고 결과', 'star', '관심 공고 결과'], ['recent', '최근 본 결과', 'time-past', '최근 본 결과'], ['-'], ['saved', '저장한 조건', 'bookmark', '저장한 조건'], ['agency', '발주기관별', 'building', '발주기관별 결과']];
  function resultSide(m) {
    return '<aside class="side"><nav class="side-nav" aria-label="입찰 결과 메뉴">' + RMENU.map(function (x) {
      if (x[0] === '-') return '<hr>';
      return '<a href="#/results' + (x[0] === 'all' ? '' : '?m=' + x[0]) + '"' + (m === x[0] ? ' aria-current="page"' : '') + '>' + I(x[2]) + x[1] + (x[0] === 'saved' ? '<span class="counter">' + savedQueries().length + '</span>' : '') + '</a>';
    }).join('') + '</nav></aside>';
  }
  function savedQueries() { return GS.get('resultQueries', [{ name: '경기 토목 최근 30일', q: '상태:개찰완료 기간:최근30일 지역:경기 공종:토목' }, { name: '조경 유찰 공고', q: '상태:유찰 공종:조경' }, { name: '남양주시 발주 결과', q: '기간:최근90일 기관:남양주시' }]); }
  function parseQ(str) {
    var o = { st: '전체', per: '전체', type: '', region: '', agency: '', method: '', text: [] };
    str.split(/\s+/).forEach(function (tok) {
      if (!tok) return; var m = /^(상태|기간|공종|지역|기관|계약):(.+)$/.exec(tok);
      if (!m) { o.text.push(tok); return; }
      if (m[1] === '상태') o.st = m[2]; else if (m[1] === '기간') o.per = m[2]; else if (m[1] === '공종') o.type = m[2]; else if (m[1] === '지역') o.region = m[2]; else if (m[1] === '기관') o.agency = m[2]; else o.method = m[2];
    });
    return o;
  }
  function buildQ(o) { var a = []; if (o.st && o.st !== '전체') a.push('상태:' + o.st); if (o.per && o.per !== '전체') a.push('기간:' + o.per); if (o.type) a.push('공종:' + o.type); if (o.region) a.push('지역:' + o.region); if (o.agency) a.push('기관:' + o.agency); if (o.method) a.push('계약:' + o.method); return a.concat(o.text).join(' '); }
  function resMatch(x, o, skipSt) {
    if (!skipSt && o.st !== '전체' && x.status !== o.st) return false;
    var days = { '최근7일': 7, '최근30일': 30, '최근90일': 90 }[o.per]; if (days && x.openAgo > days) return false;
    if (o.type && GS.typeName(x.type) !== o.type) return false;
    if (o.region && GS.regionName(x.region) !== o.region) return false;
    if (o.agency && x.agency.indexOf(o.agency) < 0) return false;
    if (o.method && x.method !== o.method) return false;
    for (var i = 0; i < o.text.length; i++) if ((x.title + x.agency + x.id + x.winner).indexOf(o.text[i]) < 0) return false;
    return true;
  }
  function stIcon(st) { return st === '개찰완료' ? I('check-circle') : st === '유찰' ? I('ban', 'fail') : I('refresh', 'muted'); }
  function resRow(x, mode) {
    var right;
    if (mode === 'mine') { var rk = GS.ranking(x), me = rk.filter(function (y) { return y.company === '한결종합건설'; })[0]; right = '<div><div class="amt">' + (me ? me.rank + '위' : '—') + '</div><div class="amt-sub">내 투찰률 ' + (me ? me.rate.toFixed(3) + '%' : '—') + ' · 참여 ' + GS.comma(x.bidders) + '개사</div></div>'; }
    else right = '<div><div class="amt">' + (x.winBid ? GS.fmtMoney(x.winBid) : '—') + '</div><div class="amt-sub">' + (x.status === '개찰완료' ? '투찰률 ' + x.rate.toFixed(3) + '%' : x.status) + ' · 참여 ' + GS.comma(x.bidders) + '개사</div></div>';
    return '<div class="ls-row"><span class="st" aria-label="' + x.status + '">' + stIcon(x.status) + '</span><div><a class="row-title" data-qa="row-title" href="#/results/' + x.id + '">' + esc(x.title) + '</a>' +
      '<p class="meta">' + x.id + ' · ' + esc(x.agency) + ' · 개찰 ' + GS.fmtDay(x.open) + ' · ' + x.status + (x.winner ? ' · 낙찰 ' + esc(x.winner) : '') + '</p></div><div class="right">' + right + '</div></div>';
  }
  U.screens.results = function (r) {
    if (r.parts[1]) return resultDetail(r.parts[1]);
    var m = r.q.m || 'all';
    var item = RMENU.filter(function (x) { return x[0] === m; })[0] || RMENU[0];
    var body = '', title = item[3];
    var all = GS.results();
    if (m === 'all' || m === 'mine') {
      var qstr = r.q.q != null ? r.q.q : (m === 'mine' ? '기간:최근90일' : '상태:개찰완료 기간:최근30일');
      var o = parseQ(qstr);
      var base = m === 'mine' ? all.filter(function (x) { return x.mine; }) : all;
      var pre = base.filter(function (x) { return resMatch(x, o, true); });
      var cnt = { '개찰완료': 0, '유찰': 0, '재입찰': 0 }; pre.forEach(function (x) { cnt[x.status]++; });
      var list = pre.filter(function (x) { return o.st === '전체' || x.status === o.st; });
      var sort = r.q.sort || 'open';
      list = list.slice().sort(function (a, b) { return sort === 'rate' ? b.rate - a.rate : sort === 'amt' ? b.winBid - a.winBid : sort === 'bidders' ? b.bidders - a.bidders : a.openAgo - b.openAgo; });
      var page = +r.q.page || 1, per = 25, pages = Math.max(1, Math.ceil(list.length / per)); if (page > pages) page = pages;
      var view = r.q.view || 'list';
      var qs = function (ex) { var b2 = { m: m === 'all' ? '' : m, q: qstr, sort: sort === 'open' ? '' : sort, view: view === 'list' ? '' : view }; for (var k in ex) b2[k] = ex[k]; return '#/results' + UI.qs(b2); };
      var mineWon = m === 'mine' ? list.filter(function (x) { var rk = GS.ranking(x); return rk[0] && rk[0].company === '한결종합건설'; }).length : 0;
      var states = m === 'mine' ? [['전체', '참여 전체', pre.length], ['개찰완료', '개찰 완료', cnt['개찰완료']], ['유찰', '유찰', cnt['유찰']]] : [['개찰완료', '개찰 완료', cnt['개찰완료']], ['유찰', '유찰', cnt['유찰']], ['재입찰', '재입찰', cnt['재입찰']]];
      var agencies = {}; base.forEach(function (x) { agencies[x.agency] = (agencies[x.agency] || 0) + 1; });
      var topAg = Object.keys(agencies).sort(function (a, b) { return agencies[b] - agencies[a]; }).slice(0, 8);
      var filters = [['type', '공종', GS.TYPES.slice(0, 8).map(function (t) { return t.name; }), o.type], ['region', '지역', GS.REGIONS.map(function (g) { return g.name; }), o.region], ['agency', '발주기관', topAg, o.agency], ['method', '계약방법', GS.METHODS, o.method], ['per', '기간', ['최근7일', '최근30일', '최근90일', '전체'], o.per]];
      body = '<div class="page-hd"><h1 data-qa="page-title">' + title + '</h1><span class="sp"></span>' + (m === 'all' ? UI.btn('현재 조건 저장', { icon: 'bookmark', attrs: 'data-saveq' }) : '') + UI.btn('엑셀로 내려받기', { cls: 'primary', icon: 'download', attrs: 'data-csv' }) + '</div>' +
        (m === 'mine' ? '<p class="lede">' + ORG + '이(가) 투찰한 공고 ' + base.length + '건 중 낙찰 ' + mineWon + '건 · 최근 90일 기준</p>' : '') +
        '<form class="qbar" data-qform><label class="inp"><span class="pre">' + I('filter') + '</span><input type="search" name="q" value="' + esc(qstr) + '" aria-label="결과 검색식" data-qinput></label>' + UI.btn('', { icon: 'search', type: 'submit', attrs: 'aria-label="검색식 적용"' }) + '</form>' +
        '<div class="list-surface" data-qa="list-surface"><div class="ls-hd"><div class="states" role="tablist">' + states.map(function (st) { return '<a class="state-tab" role="tab" href="' + qs({ q: buildQ(Object.assign({}, o, { st: st[0] })) }) + '" aria-selected="' + (o.st === st[0]) + '">' + st[1] + ' <span class="counter num">' + GS.comma(st[2]) + '</span></a>'; }).join('') + '</div>' +
        filters.map(function (f) { return '<span class="menu-wrap">' + UI.btn(f[1] + (f[3] && f[3] !== '전체' ? ': ' + f[3] : ''), { cls: 'invisible', caret: true, attrs: 'data-qa="filter-button" data-filter="' + f[0] + '" aria-haspopup="true" aria-expanded="false"' }) + '</span>'; }).join('') +
        '<span class="menu-wrap">' + UI.btn({ open: '개찰일 최신순', rate: '투찰률 높은순', amt: '낙찰가 큰 순', bidders: '참여업체 많은 순' }[sort], { cls: 'invisible', icon: 'sort-alt', caret: true, attrs: 'data-rsort aria-haspopup="true" aria-expanded="false"' }) + '</span>' +
        UI.btn('', { cls: 'invisible' + (view === 'list' ? ' on' : ''), icon: 'list', attrs: 'data-view="list" aria-label="목록 보기" aria-pressed="' + (view === 'list') + '"' }) + UI.btn('', { cls: 'invisible' + (view === 'table' ? ' on' : ''), icon: 'table-list', attrs: 'data-view="table" aria-label="표 보기" aria-pressed="' + (view === 'table') + '"' }) + '</div>';
      var pg = list.slice((page - 1) * per, page * per);
      if (!pg.length) body += '<div class="ls-empty">' + I('search') + '<h3>조건에 맞는 결과가 없어요</h3><p>검색식에서 조건을 하나 지워 보세요.</p>' + UI.btn('기본 조건으로', { href: '#/results' + (m === 'mine' ? '?m=mine' : '') }) + '</div>';
      else if (view === 'table') body += '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>상태</th><th>공고명</th><th>발주기관</th><th>개찰일</th><th class="r">낙찰가</th><th class="r">투찰률</th><th class="r">참여</th></tr></thead><tbody>' + pg.map(function (x) { return '<tr><td>' + x.status + '</td><td><a data-qa="row-title" href="#/results/' + x.id + '" style="display:inline-flex;min-height:44px;align-items:center">' + esc(x.title) + '</a></td><td>' + esc(x.agency) + '</td><td>' + GS.fmtDay(x.open) + '</td><td class="r">' + (x.winBid ? GS.fmtWon(x.winBid) : '—') + '</td><td class="r">' + (x.status === '개찰완료' ? x.rate.toFixed(3) + '%' : '—') + '</td><td class="r">' + GS.comma(x.bidders) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      else body += pg.map(function (x) { return resRow(x, m); }).join('');
      body += '</div>' + U.pager(page, pages, function (p) { return qs({ page: p }); });
      return {
        title: title, tab: 'results', crumbs: [['입찰 결과', '#/results']].concat(m === 'all' ? [] : [[item[1]]]), html: '<div class="layout-side">' + resultSide(m) + '<div class="side-main">' + body + '</div></div>',
        after: function () {
          var main = $('#main');
          main.querySelector('[data-qform]').addEventListener('submit', function (e) { e.preventDefault(); location.hash = qs({ q: e.target.q.value.trim(), page: '' }); });
          main.addEventListener('click', function (e) {
            var t = e.target, b;
            if ((b = t.closest('[data-filter]'))) {
              var f = filters.filter(function (x) { return x[0] === b.getAttribute('data-filter'); })[0];
              var mm = UI.menu(b, '<div class="mh">' + f[1] + '로 거르기</div>' + UI.menuItems([['', '전체']].concat(f[2].map(function (v) { return [v, v]; })), f[3] === '전체' ? '' : f[3]), { left: true });
              if (mm) mm.addEventListener('click', function (ev) { var it = ev.target.closest('.mi'); if (!it) return; var oo = JSON.parse(JSON.stringify(o)); oo[f[0]] = it.getAttribute('data-v') || (f[0] === 'per' ? '전체' : ''); UI.closeMenu(); location.hash = qs({ q: buildQ(oo), page: '' }); });
              return;
            }
            if ((b = t.closest('[data-rsort]'))) {
              var ms = UI.menu(b, '<div class="mh">정렬</div>' + UI.menuItems([['open', '개찰일 최신순'], ['rate', '투찰률 높은순'], ['amt', '낙찰가 큰 순'], ['bidders', '참여업체 많은 순']], sort));
              if (ms) ms.addEventListener('click', function (ev) { var it = ev.target.closest('.mi'); if (!it) return; UI.closeMenu(); location.hash = qs({ sort: it.getAttribute('data-v') === 'open' ? '' : it.getAttribute('data-v'), page: '' }); });
              return;
            }
            if ((b = t.closest('[data-view]'))) { location.hash = qs({ view: b.getAttribute('data-view') === 'list' ? '' : 'table' }); return; }
            if (t.closest('[data-csv]')) {
              UI.download('입찰결과_' + GS.isoDate(GS.today) + '.csv', UI.csv([['공고번호', '공고명', '발주기관', '상태', '개찰일', '낙찰업체', '낙찰가(원)', '투찰률(%)', '참여업체 수']].concat(list.map(function (x) { return [x.id, x.title, x.agency, x.status, GS.isoDate(x.open), x.winner, x.winBid, x.status === '개찰완료' ? x.rate.toFixed(3) : '', x.bidders]; }))));
              UI.toast('결과 ' + GS.comma(list.length) + '건을 표 파일로 내려받았어요', { icon: 'download', ms: 3000 }); return;
            }
            if (t.closest('[data-saveq]')) {
              UI.dialog({ title: '현재 조건 저장', ok: '저장', body: '<label class="field-label" for="sq-name">이름</label><label class="inp h40"><input id="sq-name" value="' + esc(qstr.replace(/상태:|기간:/g, '').trim() || '내 조건') + '"></label><p class="field-err" id="sq-err"></p><p class="field-help">검색식: ' + esc(qstr) + '</p>',
                validate: function (s2) { var v = s2.querySelector('#sq-name').value.trim(), err = !v ? '이름을 입력해 주세요' : savedQueries().some(function (x) { return x.name === v; }) ? '같은 이름이 있어요' : ''; s2.querySelector('#sq-err').innerHTML = err ? I('exclamation') + err : ''; return !err; },
                collect: function (s2) { return s2.querySelector('#sq-name').value.trim(); } }).then(function (name) { if (!name) return; var l = savedQueries(); l.unshift({ name: name, q: qstr }); GS.set('resultQueries', l); U.render(); UI.toast('조건을 저장했어요', { link: ['저장한 조건', '#/results?m=saved'] }); });
            }
          });
        }
      };
    }
    if (m === 'watch' || m === 'recent') {
      var items, rows;
      if (m === 'watch') {
        items = GS.watch().map(GS.noticeById).filter(Boolean);
        rows = items.map(function (n) { return '<div class="ls-row"><span class="st" aria-label="개찰 전">' + I('clock', 'muted') + '</span><div><a class="row-title" data-qa="row-title" href="#/notice/' + n.id + '">' + esc(n.title) + '</a><p class="meta">' + n.id + ' · ' + esc(n.agency) + ' · 개찰 예정 ' + GS.fmtDate(n.open) + '</p></div><div class="right"><div><div class="amt">' + GS.fmtMoney(n.budget) + '</div><div class="amt-sub">기초금액 · 마감 ' + GS.daysLabel(n.daysLeft) + '</div></div>' + watchBtn(n.id, true) + '</div></div>'; }).join('');
        body = '<div class="page-hd"><h1 data-qa="page-title">' + title + '</h1><span class="sp"></span>' + UI.btn('공고 검색에서 더 담기', { href: '#/search', icon: 'search' }) + '</div><p class="lede">관심 공고 ' + items.length + '건 · 개찰되면 결과가 여기에 이어서 표시돼요</p>' +
          '<div class="list-surface" data-qa="list-surface"><div class="ls-hd"><div class="states"><span class="state-tab" aria-selected="true">개찰 전 <span class="counter">' + items.length + '</span></span><span class="state-tab">개찰 완료 <span class="counter">0</span></span></div></div>' +
          (rows || '<div class="ls-empty">' + I('star') + '<h3>관심 공고가 없어요</h3><p>공고 카드의 ‘관심’을 누르면 여기에 모여요.</p>' + UI.btn('공고 검색', { href: '#/search', cls: 'primary' }) + '</div>') + '</div>';
      } else {
        var vr = GS.get('viewedResults', [all[5].id, all[9].id, all[14].id, all[21].id]);
        items = vr.map(GS.resultById).filter(Boolean);
        body = '<div class="page-hd"><h1 data-qa="page-title">' + title + '</h1><span class="sp"></span>' + UI.btn('기록 지우기', { icon: 'trash', attrs: 'data-clear-recent' }) + '</div><p class="lede">최근에 열어 본 입찰 결과 ' + items.length + '건</p>' +
          '<div class="list-surface" data-qa="list-surface">' + (items.length ? items.map(function (x, i) { return resRow(x).replace('<p class="meta">', '<p class="meta">' + ['오늘', '오늘', '어제', '2일 전'][i] + ' 열어 봄 · '); }).join('') : '<div class="ls-empty">' + I('time-past') + '<h3>최근 본 결과가 없어요</h3><p>입찰 결과를 열면 여기에 남아요.</p>' + UI.btn('입찰 결과', { href: '#/results' }) + '</div>') + '</div>';
      }
      return { title: title, tab: 'results', crumbs: [['입찰 결과', '#/results'], [item[1]]], html: '<div class="layout-side">' + resultSide(m) + '<div class="side-main">' + body + '</div></div>',
        after: function () { var c = $('[data-clear-recent]'); if (c) c.onclick = function () { GS.set('viewedResults', []); U.render(); UI.toast('최근 본 기록을 지웠어요'); }; } };
    }
    if (m === 'saved') {
      var sq = savedQueries();
      body = '<div class="page-hd"><h1 data-qa="page-title">' + title + '</h1><span class="sp"></span>' + UI.btn('새 조건 만들기', { cls: 'primary', icon: 'plus', href: '#/results' }) + '</div><p class="lede">자주 보는 결과 검색식을 저장해 두고 한 번에 적용해요</p>' +
        '<div class="list-surface" data-qa="list-surface">' + (sq.length ? sq.map(function (x, i) {
          var n = GS.results().filter(function (y) { return resMatch(y, parseQ(x.q)); }).length;
          return '<div class="ls-row"><span class="st">' + I('bookmark', 'muted') + '</span><div><a class="row-title" data-qa="row-title" href="#/results' + UI.qs({ q: x.q }) + '">' + esc(x.name) + '</a><p class="meta"><code>' + esc(x.q) + '</code></p></div><div class="right"><div><div class="amt">' + GS.comma(n) + '건</div><div class="amt-sub">지금 조건에 맞는 결과</div></div>' + UI.btn('적용', { href: '#/results' + UI.qs({ q: x.q }) }) + UI.btn('', { cls: 'danger', icon: 'trash', attrs: 'data-delq="' + i + '" aria-label="' + esc(x.name) + ' 삭제"' }) + '</div></div>';
        }).join('') : '<div class="ls-empty">' + I('bookmark') + '<h3>저장한 조건이 없어요</h3><p>입찰 결과에서 ‘현재 조건 저장’을 눌러 보세요.</p>' + UI.btn('입찰 결과', { href: '#/results' }) + '</div>') + '</div>';
      return { title: title, tab: 'results', crumbs: [['입찰 결과', '#/results'], [item[1]]], html: '<div class="layout-side">' + resultSide(m) + '<div class="side-main">' + body + '</div></div>',
        after: function () { $('#main').addEventListener('click', function (e) { var b = e.target.closest('[data-delq]'); if (!b) return; var i = +b.getAttribute('data-delq'), l = savedQueries(); UI.confirm('저장한 조건 삭제', '‘' + esc(l[i].name) + '’ 조건을 삭제할까요?').then(function (ok) { if (!ok) return; l.splice(i, 1); GS.set('resultQueries', l); U.render(); UI.toast('조건을 삭제했어요', { icon: 'trash' }); }); }); } };
    }
    // 발주기관별
    var ag = {}; all.forEach(function (x) { var a = ag[x.agency] || (ag[x.agency] = { n: 0, rate: 0, rn: 0, bid: 0, last: 999, region: x.region }); a.n++; a.bid += x.bidders; if (x.status === '개찰완료' && x.method !== '종합심사낙찰제') { a.rate += x.rate; a.rn++; } a.last = Math.min(a.last, x.openAgo); });
    var names = Object.keys(ag).sort(function (a, b) { return ag[b].n - ag[a].n; });
    body = '<div class="page-hd"><h1 data-qa="page-title">' + title + '</h1></div><p class="lede">최근 120일 개찰 결과를 발주기관별로 모았어요 · 기관 ' + names.length + '곳</p>' +
      '<div class="tbl-wrap" data-qa="list-surface"><table class="tbl"><thead><tr><th>발주기관</th><th>지역</th><th class="r">개찰 건수</th><th class="r">평균 투찰률(적격심사)</th><th class="r">평균 참여업체</th><th class="r">최근 개찰</th></tr></thead><tbody>' +
      names.slice(0, 30).map(function (nm) { var a = ag[nm]; return '<tr><td><a data-qa="row-title" style="display:inline-flex;align-items:center;min-height:44px;font-weight:600" href="#/results' + UI.qs({ q: '기간:최근90일 기관:' + nm }) + '">' + esc(nm) + '</a></td><td>' + GS.regionName(a.region) + '</td><td class="r">' + a.n + '</td><td class="r">' + (a.rn ? (a.rate / a.rn).toFixed(3) + '%' : '—') + '</td><td class="r">' + GS.comma(a.bid / a.n) + '개사</td><td class="r">' + GS.fmtDay(GS.dayOffset(-a.last)) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    return { title: title, tab: 'results', crumbs: [['입찰 결과', '#/results'], [item[1]]], html: '<div class="layout-side">' + resultSide(m) + '<div class="side-main">' + body + '</div></div>' };
  };
  function resultDetail(id) {
    var x = GS.resultById(id);
    if (!x) return { title: '결과 없음', tab: 'results', crumbs: [['입찰 결과', '#/results'], [id]], html: '<div class="wrap"><div class="empty-card"><h3>결과 정보가 없어요</h3>' + UI.btn('입찰 결과로', { href: '#/results' }) + '</div></div>' };
    var vr = GS.get('viewedResults', null) || []; vr = vr.filter(function (y) { return y !== id; }); vr.unshift(id); GS.set('viewedResults', vr.slice(0, 10));
    var rk = x.status === '유찰' ? [] : GS.ranking(x);
    var same = GS.results().filter(function (y) { return y.agency === x.agency && y.id !== x.id; }).slice(0, 4);
    var html = '<div class="wrap-1216"><div class="repo-hd">' + U.ini(x.agency) + '<h1 data-qa="page-title">' + esc(x.title) + '</h1><span class="pill' + (x.status === '유찰' ? ' danger' : x.status === '재입찰' ? ' attn' : '') + '">' + stIcon(x.status).replace('class="i', 'class="i') + x.status + '</span>' +
      '<div class="acts">' + UI.btn('목록으로', { cls: 'sm', icon: 'angle-small-left', href: 'javascript:history.back()', attrs: 'data-back' }) + UI.btn('결과표 내려받기', { cls: 'sm', icon: 'download', attrs: 'data-rcsv' }) + '</div></div>' +
      '<div class="repo-grid"><div class="repo-main"><div class="doc-box"><div class="doc-commit">' + I('gavel') + '<span class="msg"><b>' + (x.status === '개찰완료' ? '낙찰 ' + esc(x.winner) : x.status) + '</b> · 개찰 ' + GS.fmtDate(x.open) + '</span><span class="small muted">참여 ' + GS.comma(x.bidders) + '개사</span></div>' +
      (rk.length ? '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>순위</th><th>업체</th><th class="r">투찰금액</th><th class="r">투찰률</th><th class="r">사정률</th><th>비고</th></tr></thead><tbody>' + rk.map(function (y) { return '<tr' + (y.company === '한결종합건설' ? ' style="background:var(--accent-subtle)"' : '') + '><td class="r" style="text-align:left">' + y.rank + '</td><td>' + esc(y.company) + (y.company === '한결종합건설' ? ' <span class="pill accent">우리 회사</span>' : '') + '</td><td class="r">' + GS.fmtWon(y.bid) + '</td><td class="r">' + y.rate.toFixed(3) + '%</td><td class="r">' + y.assess.toFixed(3) + '%</td><td>' + (y.note ? '<span class="pill' + (y.note === '낙찰' ? ' ok' : '') + '">' + y.note + '</span>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="ls-empty"><h3>유찰된 공고예요</h3><p>참여 업체가 1곳이라 재공고 예정이에요.</p></div>') + '</div>' +
      '<div class="readme"><div class="readme-hd">' + I('list') + '결과 개요</div><div class="readme-bd"><dl class="defs"><dt>공고번호</dt><dd>' + x.id + '</dd><dt>발주기관</dt><dd>' + esc(x.agency) + '</dd><dt>계약방법</dt><dd>' + x.method + '</dd><dt>기초금액</dt><dd>' + GS.fmtWon(x.budget) + '</dd><dt>예정가격</dt><dd>' + GS.fmtWon(x.planned) + '</dd><dt>낙찰 하한율</dt><dd>' + (x.method === '종합심사낙찰제' ? '해당 없음' : '87.745%') + '</dd></dl></div></div></div>' +
      '<aside class="about"><h2>낙찰 정보</h2><p class="big">' + (x.winBid ? GS.fmtMoney(x.winBid) : '—') + ' <span class="small muted" style="font-weight:400">낙찰가</span></p><ul class="stats"><li>' + I('building') + '<span>' + (x.winner ? esc(x.winner) : '낙찰자 없음') + '</span></li><li>' + I('chart-histogram') + '<span>투찰률 <b class="num">' + (x.status === '개찰완료' ? x.rate.toFixed(3) + '%' : '—') + '</b></span></li><li>' + I('stats') + '<span>사정률 <b class="num">' + x.assess.toFixed(3) + '%</b></span></li><li>' + I('users-alt') + '<span>참여 <b class="num">' + GS.comma(x.bidders) + '</b>개사</span></li><li>' + I('calendar') + '<span>개찰 ' + GS.fmtDate(x.open) + '</span></li></ul>' +
      '<hr><a class="more" href="#/analysis?view=bidrate&type=' + x.type + '&region=' + x.region + '">비슷한 공고 투찰률 분석 ' + I('angle-small-right') + '</a><hr><h2>같은 기관 다른 결과</h2><ul class="simlist">' + same.map(function (y) { return '<li><a href="#/results/' + y.id + '"><span class="tt">' + esc(y.title) + '</span><span class="mm">' + y.status + ' · ' + GS.fmtDay(y.open) + '</span></a></li>'; }).join('') + '</ul></aside></div></div>';
    return { title: x.title, tab: 'results', crumbs: [['입찰 결과', '#/results'], [x.id]], html: html,
      after: function () {
        var bk = $('[data-back]'); if (bk) bk.addEventListener('click', function (e) { e.preventDefault(); if (history.length > 1) history.back(); else location.hash = '#/results'; });
        $('[data-rcsv]').onclick = function () { UI.download(x.id + '_개찰결과.csv', UI.csv([['순위', '업체', '투찰금액(원)', '투찰률(%)', '사정률(%)', '비고']].concat(rk.map(function (y) { return [y.rank, y.company, y.bid, y.rate.toFixed(3), y.assess.toFixed(3), y.note]; })))); UI.toast('개찰 결과표를 내려받았어요', { icon: 'download', ms: 3000 }); };
      } };
  }
})(window);
