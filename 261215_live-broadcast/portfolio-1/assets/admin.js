/* 새김라이브 — 관리자 화면(admin.html): 대시보드·고객사·방송 관리·방송 만들기·방송 상세·다시보기 관리·통계·삽입 코드·API·운영 설정 */
(function () {
  'use strict';
  var D = window.Demo, U = window.UI, C = window.Common, esc = U.esc, icon = U.icon, $ = U.$, $$ = U.$$, F = D.fmt;
  var ME = { name: '박지훈', email: 'jihun.park@haeon.example', img: 'avatar-jihun' };
  var app = document.getElementById('app');
  function tenant() { return D.Store.get('tenant'); }
  function tBcs() { var t = tenant(); return D.broadcasts().filter(function (b) { return b.tenant === t; }); }
  function tRecs() { var t = tenant(); return C.settleRecordings().filter(function (r) { return r.tenant === t; }); }
  function byStart(a, b) { return a.start < b.start ? -1 : 1; }

  function cfg(current) {
    var t = D.tenant(tenant());
    var up = tBcs().filter(function (b) { return b.status === 'scheduled'; }).sort(byStart).slice(0, 4).map(function (b) { return { href: '#/broadcasts/' + b.id, title: b.title }; });
    return {
      head: '<a class="sb-item" href="#/tenants" data-testid="nav-tenant"' + (current === 'tenant' ? ' aria-current="page"' : '') + ' aria-label="' + esc(t.name) + ', 고객사 보기">' + U.LOGO + '<span class="lbl">' + esc(t.name) + '</span>' + icon('chevR') + '</a>',
      nav: [
        { id: 'dashboard', href: '#/', icon: 'home', label: '대시보드' },
        { id: 'broadcasts', href: '#/broadcasts', icon: 'live', label: '방송 관리' },
        { id: 'recordings', href: '#/recordings', icon: 'film', label: '다시보기 관리' },
        { id: 'stats', href: '#/stats', icon: 'chart', label: '통계' },
        { id: 'embed', href: '#/embed', icon: 'code', label: '삽입 코드·API' },
        { id: 'settings', href: '#/settings', icon: 'cog', label: '운영 설정' }
      ],
      current: current, upcoming: up,
      bottom: [{ href: 'index.html', icon: 'swap', label: '사용자 화면 보기', tid: 'link-user-page' }, { action: 'help', icon: 'help', label: '도움말' }],
      user: ME,
      footLink: '<a href="index.html" data-testid="link-user-page">사용자 화면</a>'
    };
  }
  function page(current, content) { app.innerHTML = U.layout(cfg(current), content); }
  function guard() { return C.needLogin('admin'); }
  /* 다른 고객사의 상세 주소를 열면 그 고객사로 전환한다(사이드바·사용자 화면과 어긋나지 않게) */
  function enter(x) { if (x.tenant !== tenant()) D.Store.set('tenant', x.tenant); }
  function viewUrl(kind, id) { return 'index.html#/' + kind + '/' + id + '?preview=1'; }

  app.addEventListener('click', function (e) {
    var a = e.target.closest('[data-action]'); if (!a) return;
    var k = a.getAttribute('data-action');
    if (k === 'drawer') U.openDrawer();
    if (k === 'help') { U.closeDrawer(); U.helpDialog(tenant()); }
    if (k === 'account') {
      U.closeDrawer();
      U.menu(a, '<a class="menu-item" role="menuitem" href="index.html">' + U.solid('swap') + '사용자 화면</a><a class="menu-item" role="menuitem" href="#/settings">' + U.solid('cog') + '운영 설정</a><div class="menu-div"></div><button type="button" class="menu-item" role="menuitem" data-v="logout">' + U.solid('logout') + '로그아웃</button>',
        a.classList.contains('sb-user') ? 'above-full' : 'right', function (v) { if (v === 'logout') { C.logout('admin'); U.toast('로그아웃했습니다'); } });
    }
  });

  function kpi(label, value, sub, main) {
    return '<div data-testid="kpi"><hr class="hr"><div class="kpi-l">' + label + '</div><div class="kpi-v num' + (main ? ' kpi-main' : '') + '" data-testid="kpi-value">' + value + '</div><div class="kpi-s">' + sub + '</div></div>';
  }
  /* 이전 같은 길이 기간과 비교. 감소는 중립색, 비교할 값이 없으면 배지 없이 글자로 */
  function delta(now, before, lbl, pct) {
    if (pct && !before) return '<span>' + lbl + ' 기록 없음</span>';
    var v = pct ? Math.round((now - before) / before * 1000) / 10 : now - before;
    return '<span class="badge ' + (v > 0 ? 'b-lime' : 'b-zinc') + '">' + (v > 0 ? '+' : '') + (v ? F.num(v) + (pct ? '%' : '건') : '변화 없음') + '</span><span>' + lbl + ' 대비</span>';
  }

  /* ---------- S7 대시보드 ---------- */
  var dashPeriod = 'week';
  var PLBL = { today: '어제', week: '이전 7일', month: '이전 30일' };
  function dashboard() {
    if (guard()) return;
    var bcs = tBcs(), live = bcs.filter(function (b) { return b.status === 'live'; });
    var now = live.reduce(function (s, b) { return s + b.viewers; }, 0);
    var d = D.summary(tenant(), dashPeriod), q = D.summary(tenant(), dashPeriod, 'all', 1), lbl = PLBL[dashPeriod];
    var recent = bcs.filter(function (b) { return b.status !== 'scheduled'; }).sort(function (a, b) { return a.start < b.start ? 1 : -1; }).slice(0, 5);
    page('dashboard',
      '<h1 class="h1" data-testid="page-title">대시보드</h1>' +
      '<div class="sub-row" data-testid="first-content"><h2 class="h2" data-testid="section-title">' + { today: '오늘 요약', week: '이번 주 요약', month: '최근 30일 요약' }[dashPeriod] + '</h2><div><label class="sr-only" for="dash-p">기간</label><select class="input" id="dash-p" style="width:auto;min-width:160px"><option value="today">오늘</option><option value="week">최근 7일</option><option value="month">최근 30일</option></select></div></div>' +
      '<div class="kpis">' +
      kpi('지금 동시 시청', F.num(now) + '명', live.length ? '<a href="#/broadcasts?status=live">방송 중 ' + live.length + '건' + icon('chevR', 's16') + '</a>' : '<span>지금 방송 중인 방송 없음</span>', true) +
      kpi('총 시청 시간', F.mins(d.watch), delta(d.watch, q.watch, lbl, true)) +
      kpi('방송 수', F.num(d.count) + '건', delta(d.count, q.count, lbl)) +
      kpi('다시보기 조회', F.num(d.views) + '회', delta(d.views, q.views, lbl, true)) + '</div>' +
      '<h2 class="h2" style="margin-top:56px">최근 방송</h2>' +
      (recent.length ? '<div class="table-wrap" tabindex="0" role="region" aria-label="최근 방송 표"><table class="table"><thead><tr><th data-testid="table-head-cell">방송 번호</th><th>방송일</th><th>강사</th><th>방송</th><th class="r">최대 동시 시청</th></tr></thead><tbody>' +
        recent.map(function (b) {
          return '<tr class="link-row" data-testid="table-row"><td><a class="row-link" href="#/broadcasts/' + b.id + '">' + b.id.toUpperCase() + '</a></td><td class="muted">' + F.date(b.start) + '</td><td>' + esc(b.host) + '</td><td><span class="cell-img">' + U.thumb(b.img, 'rimg') + esc(b.title) + (b.status === 'live' ? ' ' + U.statusBadge('live', false) : '') + '</span></td><td class="r num">' + F.num(D.session(b).peak) + '명</td></tr>';
        }).join('') + '</tbody></table></div>' : '<p class="text" style="margin-top:16px">아직 방송 기록이 없습니다.</p>'));
    $('#dash-p').value = dashPeriod;
    $('#dash-p').addEventListener('change', function () { dashPeriod = this.value; dashboard(); $('#dash-p').focus(); });
  }

  /* ---------- 고객사(전환) ---------- */
  function tenants() {
    if (guard()) return;
    var cur = tenant(), t = D.tenant(cur), all = D.broadcasts();
    function counts(id) {
      var n = { live: 0, scheduled: 0 };
      all.forEach(function (b) { if (b.tenant === id && b.status in n) n[b.status]++; });
      return '방송 중 ' + n.live + '건 · 예정 ' + n.scheduled + '건';
    }
    /* 대표 사진: 방송 중 → 예정 → 종료 순으로 첫 방송 */
    function cover(id) {
      var ord = { live: 0, scheduled: 1, ended: 2 };
      var b = all.filter(function (x) { return x.tenant === id && x.img; }).sort(function (a, b) { return ord[a.status] - ord[b.status] || byStart(a, b); })[0];
      return U.thumb(b && b.img, 'thumb');
    }
    var now = '<span class="badge b-lime" style="display:inline-flex">' + icon('check', 's16') + '현재</span>';
    page('tenant',
      '<h1 class="h1" data-testid="page-title">고객사</h1>' +
      '<section data-testid="first-content" style="margin-top:32px"><div class="sec-head" style="align-items:center"><div class="dh-tt"><h2 class="row-title" style="margin:0">' + esc(t.name) + '</h2><span class="badge b-lime">현재 보는 고객사</span></div><a class="btn btn-outline" href="#/settings">운영 설정</a></div>' +
      '<hr class="hr" style="margin-top:16px"><dl class="dl"><dt>유형</dt><dd>' + t.kind + '</dd><dt>계약 동시 시청</dt><dd class="num">' + F.num(t.capacity) + '명</dd><dt>방송</dt><dd class="num">' + counts(cur) + '</dd><dt>채널 소개</dt><dd>' + (esc(D.settings(cur).bio) || '없음') + '</dd></dl></section>' +
      '<section class="sec"><h2 class="h2" data-testid="section-title">고객사 목록</h2><ul class="rows tight t-rows" id="tlist">' + D.TENANTS.map(function (x, i) {
        x = D.tenant(x.id);
        return '<li data-testid="tenant-row"><hr class="hr' + (i ? ' soft' : '') + '"><div class="row-in"><div class="row-l"><div class="thumb-a">' + cover(x.id) + '</div><div class="row-t"><div class="row-title" style="align-self:flex-start" tabindex="-1" data-name="' + x.id + '">' + esc(x.name) + '</div>' + U.metas('meta', [x.kind, '계약 동시 시청 ' + F.num(x.capacity) + '명', counts(x.id)]) + '</div></div>' +
          '<div class="row-r">' + (x.id === cur ? now : '<button type="button" class="btn btn-outline" data-tenant="' + x.id + '" aria-label="' + esc(x.name) + ' 전환">전환</button>') + '</div></div></li>';
      }).join('') + '</ul></section>');
    $('#tlist').addEventListener('click', function (e) {
      var b = e.target.closest('[data-tenant]'); if (!b) return;
      var id = b.getAttribute('data-tenant'), y = window.scrollY;
      D.Store.set('tenant', id);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      /* 다시 그린 뒤에도 누른 행에 머문다 */
      window.scrollTo(0, y); $('[data-name="' + id + '"]').focus({ preventScroll: true });
      U.toast(D.tenant(id).name + '(으)로 전환했습니다');
    });
  }

  /* ---------- S8 방송 관리 ---------- */
  var bq = { q: '', sort: 'status', status: 'all' };
  function bcMeta2(b) {
    var cap = '최대 ' + F.num(b.capacity) + '명';
    return b.status === 'live' ? U.metas('meta2', ['시청 ' + F.num(b.viewers) + '명', cap], '/')
      : b.status === 'ended' ? U.metas('meta2', ['최대 동시 시청 ' + F.num(b.peak) + '명', cap], '/') : U.metas('meta2', [cap, D.VIS[b.visibility]]);
  }
  function broadcasts(q) {
    if (guard()) return;
    if (q && q.status) bq.status = q.status;
    page('broadcasts',
      '<div class="ph"><div class="ph-left"><h1 class="h1" data-testid="page-title">방송 관리</h1>' +
      '<div class="ph-tools" data-testid="first-content"><label class="search"><span class="sr-only">방송 검색</span>' + icon('search') + '<input class="input" type="search" id="bq" data-testid="list-search" placeholder="제목이나 강사로 찾기" value="' + esc(bq.q) + '"></label>' +
      '<div><label class="sr-only" for="bsort">정렬</label><select class="input" id="bsort"><option value="status">상태순</option><option value="date">최신순</option><option value="title">제목순</option></select></div></div></div>' +
      '<a class="btn btn-primary" href="#/broadcasts/new" data-testid="primary-action">방송 만들기</a></div>' +
      '<div class="filters" role="group" aria-label="상태로 거르기" id="bfil"></div><div id="blist"></div>');
    $('#bsort').value = bq.sort;
    draw();
    function draw() {
      var all = tBcs();
      var cnt = { all: all.length, live: 0, scheduled: 0, ended: 0 }; all.forEach(function (b) { cnt[b.status]++; });
      $('#bfil').innerHTML = [['all', '전체'], ['live', '방송 중'], ['scheduled', '예정'], ['ended', '종료']].map(function (f) {
        return '<button type="button" class="fchip" data-f="' + f[0] + '" aria-pressed="' + (bq.status === f[0]) + '">' + icon('check') + f[1] + ' ' + cnt[f[0]] + '</button>';
      }).join('');
      var q = bq.q.trim();
      var list = all.filter(function (b) { return (bq.status === 'all' || b.status === bq.status) && (!q || b.title.indexOf(q) >= 0 || b.host.indexOf(q) >= 0); });
      var ord = { live: 0, scheduled: 1, ended: 2 };
      list.sort(function (a, b) {
        if (bq.sort === 'title') return a.title.localeCompare(b.title, 'ko');
        if (bq.sort === 'date') return a.start < b.start ? 1 : -1;
        return ord[a.status] - ord[b.status] || (a.status === 'ended' ? (a.start < b.start ? 1 : -1) : (a.start < b.start ? -1 : 1));
      });
      var filtered = bq.status !== 'all' || q;
      $('#blist').innerHTML = (filtered ? '<p class="text" style="margin-top:16px" role="status">방송 ' + list.length + '건' + (q ? ' · ‘' + esc(q) + '’ 검색' : '') + '</p>' : '') +
        (list.length ? '<ul class="rows" style="margin-top:' + (filtered ? 16 : 40) + 'px">' + list.map(function (b, i) {
          return '<li data-testid="bc-row"><hr class="hr' + (i ? ' soft' : '') + '"><div class="row-in"><div class="row-l">' +
            '<a class="thumb-a" href="#/broadcasts/' + b.id + '" tabindex="-1" aria-hidden="true">' + U.thumb(b.img, 'thumb', 'bc-thumb') + '</a>' +
            '<div class="row-t"><div class="row-title"><a href="#/broadcasts/' + b.id + '">' + esc(b.title) + '</a></div>' + U.metas('meta', [F.dt(b.start), U.who(b.host)]) + bcMeta2(b) + '<div class="only-m">' + U.statusBadge(b.status, false) + '</div></div></div>' +
            '<div class="row-r">' + U.statusBadge(b.status, false) + '<button type="button" class="icon-btn" data-more="' + b.id + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(b.title) + ' 더 보기">' + icon('dots') + '</button></div></div></li>';
        }).join('') + '</ul>'
          : '<div class="empty"><hr class="hr" style="margin-bottom:40px"><p class="h2">조건에 맞는 방송이 없습니다</p><p class="text">상태 필터나 검색어를 바꿔 보세요.</p><button type="button" class="btn btn-outline" id="bclear" style="margin-top:16px">필터 지우기</button></div>');
      var cl = $('#bclear'); if (cl) cl.addEventListener('click', function () { bq.q = ''; bq.status = 'all'; $('#bq').value = ''; draw(); });
    }
    $('#bq').addEventListener('input', function () { bq.q = this.value; draw(); });
    $('#bsort').addEventListener('change', function () { bq.sort = this.value; draw(); });
    $('#bfil').addEventListener('click', function (e) { var f = e.target.closest('[data-f]'); if (!f) return; bq.status = f.getAttribute('data-f'); draw(); var n = $('[data-f="' + bq.status + '"]'); if (n) n.focus(); });
    $('#blist').addEventListener('click', function (e) {
      var m = e.target.closest('[data-more]'); if (!m) return;
      var id = m.getAttribute('data-more'), b = D.bc(id);
      U.menu(m, '<a class="menu-item" role="menuitem" href="#/broadcasts/' + id + '">' + icon('eye') + '상세 보기</a><a class="menu-item" role="menuitem" href="' + viewUrl('watch', id) + '">' + icon('live') + '시청 화면 열기</a><a class="menu-item" role="menuitem" href="#/broadcasts/' + id + '/edit">' + icon('pencil') + '편집</a><div class="menu-div"></div><button type="button" class="menu-item danger" role="menuitem" data-v="del">' + icon('trash') + '삭제</button>', 'right', function (v) {
        if (v !== 'del') return;
        if (b.status === 'live') { U.toast('방송 중에는 삭제할 수 없습니다 · 먼저 방송을 종료하세요'); return; }
        U.confirmDlg('방송을 삭제할까요?', '‘' + esc(b.title) + '’ 방송과 송출 키가 삭제됩니다. 이미 만든 녹화본은 다시보기 관리에 남습니다.', '삭제', function () {
          var list = D.broadcasts(), idx = -1; list.forEach(function (x, i) { if (x.id === id) idx = i; });
          var removed = list.splice(idx, 1)[0]; D.saveBroadcasts(list); draw();
          U.toast('방송을 삭제했습니다', { label: '되돌리기', onClick: function () { var l = D.broadcasts(); l.splice(idx, 0, removed); D.saveBroadcasts(l); draw(); U.toast('삭제를 되돌렸습니다'); } });
        });
      });
    });
  }

  /* ---------- S9 방송 만들기 / 편집 ---------- */
  function bcForm(id) {
    if (guard()) return;
    var edit = id ? D.bc(id) : null;
    if (id && !edit) return nf();
    if (edit) enter(edit);
    var t = tenant(), hosts = D.HOSTS[t], set = D.settings(t), max = D.tenant(t).capacity;
    var v = edit || { title: '', desc: '', host: hosts[0], start: '', visibility: set.visibility || 'members', capacity: set.capacity || 300, mode: 'auto', record: set.autoRecord !== false };
    function sec(title, desc, ctl, first) {
      return (first ? '' : '<hr class="hr soft form-div">') + '<section class="form-sec"><div class="desc"><h2 class="h2" data-testid="section-title">' + title + '</h2><p class="text">' + desc + '</p></div><div>' + ctl + '</div></section>';
    }
    var back = edit ? '#/broadcasts/' + edit.id : '#/broadcasts';
    page('broadcasts',
      '<form class="form" data-testid="form" id="bcf" novalidate>' +
      '<a class="back" href="' + back + '">' + icon('chevL', 's16') + (edit ? esc(edit.title) : '방송 관리') + '</a>' +
      '<h1 class="h1" data-testid="page-title" style="margin-top:16px">' + (edit ? '방송 편집' : '방송 만들기') + '</h1><hr class="hr" style="margin-top:24px">' +
      '<div style="margin-top:40px" data-testid="first-content">' + sec('방송 제목', '시청 화면과 방송 목록에 보이는 이름입니다.', '<label class="sr-only" for="f-title">방송 제목</label><input class="input" id="f-title" data-testid="bc-title" maxlength="60" value="' + esc(v.title) + '" placeholder="예: 12월 입학설명회" aria-describedby="e-title"><p class="err" id="e-title"></p>', true) + '</div>' +
      sec('설명', '시청 화면 제목 아래에 보입니다. 200자까지 쓸 수 있습니다.', '<label class="sr-only" for="f-desc">설명</label><textarea class="input" id="f-desc" maxlength="200" rows="3">' + esc(v.desc || '') + '</textarea>') +
      sec('강사', '송출 권한을 받는 강사입니다. 강사는 사용자 화면의 방송하기에서 송출합니다.', '<label class="sr-only" for="f-host">강사</label><select class="input" id="f-host">' + hosts.map(function (h) { return '<option' + (h === v.host ? ' selected' : '') + '>' + h + '</option>'; }).join('') + '</select>') +
      sec('예약 일시', '시청자 화면의 예정 방송에 이 일시로 보입니다.', '<label class="sr-only" for="f-start">예약 일시</label><input class="input" type="datetime-local" id="f-start" data-testid="bc-start" min="2026-12-15T14:30" value="' + esc(v.start) + '" aria-describedby="e-start"><p class="err" id="e-start"></p>') +
      sec('공개 범위', '녹화본은 자동 녹화 설정에 따라 ‘' + D.VIS[set.recVisibility] + '’로 올라가고, 비공개 방송의 녹화본은 비공개로 남습니다.', '<fieldset style="border:0;margin:0;padding:0"><legend class="sr-only">공개 범위</legend>' + U.radio('vis', 'public', '전체 공개', v.visibility === 'public', '로그인하지 않아도 볼 수 있습니다') + U.radio('vis', 'members', '회원 공개', v.visibility === 'members', '회원제 홈페이지 회원만 볼 수 있습니다') + U.radio('vis', 'private', '비공개', v.visibility === 'private', '관리자와 강사만 볼 수 있습니다') + '</fieldset>') +
      sec('최대 시청 인원', '방송 하나에 동시에 들어올 수 있는 인원입니다. ' + (max > 1000 ? '수백 명부터 1,000명 이상까지, ' : '') + '계약 규모 ' + F.num(max) + '명 안에서 정합니다.', '<label class="sr-only" for="f-cap">최대 시청 인원</label><input class="input" type="number" id="f-cap" min="10" max="' + max + '" step="10" value="' + v.capacity + '" aria-describedby="e-cap"><p class="err" id="e-cap"></p>') +
      sec('시청 방식', '시청자가 많을 때 안정(HLS) 방식을 함께 열지 정합니다.', '<fieldset style="border:0;margin:0;padding:0"><legend class="sr-only">시청 방식</legend>' + U.radio('mode', 'auto', '자동', v.mode === 'auto', '동시 시청 ' + F.num(set.hlsAt) + '명을 넘으면 안정(HLS) 방식을 함께 엽니다') + U.radio('mode', 'low', '저지연만', v.mode === 'low', 'WebRTC · 지연 약 1~2초') + U.radio('mode', 'hls', '안정(HLS)만', v.mode === 'hls', '지연 약 6~10초, 끊김이 적음') + '</fieldset>') +
      sec('자동 녹화', '방송을 마치면 녹화본이 다시보기에 자동으로 올라갑니다.', U.check('rec', '자동 녹화 켜기', v.record !== false)) +
      '<hr class="hr soft form-div"><div class="form-actions"><a class="btn btn-plain" href="' + back + '">취소</a><button type="submit" class="btn btn-primary" data-testid="bc-submit">' + (edit ? '저장' : '방송 만들기') + '</button></div></form>');
    var f = $('#bcf');
    function setErr(inp, errId, msg) { var e = $('#' + errId); e.innerHTML = msg ? icon('alert', 's16') + msg : ''; if (msg) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); }
    [['f-title', 'e-title'], ['f-start', 'e-start'], ['f-cap', 'e-cap']].forEach(function (p) { $('#' + p[0]).addEventListener('input', function () { setErr(this, p[1], ''); }); $('#' + p[0]).addEventListener('change', function () { setErr(this, p[1], ''); }); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var title = $('#f-title').value.trim(), start = $('#f-start').value, cap = Number($('#f-cap').value), bad = null;
      if (!title) { setErr($('#f-title'), 'e-title', '방송 제목을 입력하세요'); bad = bad || $('#f-title'); }
      if (!start) { setErr($('#f-start'), 'e-start', '예약 일시를 고르세요'); bad = bad || $('#f-start'); }
      else if (start < '2026-12-15T14:30' && !(edit && edit.status !== 'scheduled')) { setErr($('#f-start'), 'e-start', '지금(12월 15일 (화) 14:30) 이후 일시를 고르세요'); bad = bad || $('#f-start'); }
      if (!(cap >= 10 && cap <= max)) { setErr($('#f-cap'), 'e-cap', '10명에서 ' + F.num(max) + '명 사이로 입력하세요'); bad = bad || $('#f-cap'); }
      if (bad) { bad.focus(); return; }
      var data = { title: title, desc: $('#f-desc').value.trim(), host: $('#f-host').value, start: start, visibility: (f.querySelector('[name=vis]:checked') || {}).value || 'members', capacity: cap, mode: (f.querySelector('[name=mode]:checked') || {}).value || 'auto', record: f.querySelector('[name=rec]').checked };
      if (edit) { D.updateBc(edit.id, data); U.toast('방송 정보를 저장했습니다'); location.hash = '#/broadcasts/' + edit.id; return; }
      var list = D.broadcasts();
      var last = list.reduce(function (m, b) { var n = Number(b.id.slice(2)); return b.tenant === tenant() && n > m ? n : m; }, 0);
      var nb = Object.assign({ id: 'b-' + (last + 1), tenant: tenant(), status: 'scheduled', viewers: 0, peak: 0, img: null, avgWatch: 0, dur: 0, streamKey: D.rkey(), createdBy: 'admin' }, data);
      list.push(nb); D.saveBroadcasts(list);
      U.toast(data.visibility === 'private' ? '비공개 방송을 만들었습니다 · 사용자 화면 목록에는 보이지 않습니다' : '방송을 만들었습니다 · 사용자 화면 예정 방송에 나타납니다');
      location.hash = '#/broadcasts/' + nb.id;
    });
  }

  /* ---------- S10 방송 상세 ---------- */
  function maskKey(k) { return '••••••••••••' + String(k).slice(-4); }
  function bcDetail(id) {
    if (guard()) return;
    var b = D.bc(id); if (!b) return nf();
    enter(b);
    var c = D.chat(b.id), banned = D.banned(b.tenant), cs = D.chatStat(b.id), ss = D.session(b);
    var msgs = cs.count, masked = cs.masked;
    var k1 = b.status === 'live' ? kpi('동시 시청', F.num(b.viewers) + ' / ' + F.num(b.capacity) + '명', '<span class="badge b-lime">최고 ' + F.num(ss.peak) + '명</span><span>시작 후 최고 동시 시청</span>')
      : b.status === 'ended' ? kpi('최대 동시 시청', F.num(b.peak) + ' / ' + F.num(b.capacity) + '명', '<span>방송 종료 · ' + F.date(b.start) + '</span>')
      : kpi('동시 시청', '— / ' + F.num(b.capacity) + '명', '<span>' + F.dt(b.start) + ' 시작 예정</span>');
    var k2 = kpi('평균 시청 시간', ss && ss.avg ? F.mins(ss.avg) : '—', ss && ss.avg ? '<span>누적 시청자 ' + F.num(ss.joined) + '명 · 총 ' + F.mins(ss.watch) + '</span>' : '<span>방송 시작 후 집계</span>');
    var k3 = kpi('채팅 메시지', '<span id="k-chat">' + F.num(msgs) + '건</span>', masked ? '<span class="badge b-zinc">가림 ' + masked + '건</span><span>금지어 포함</span>' : '<span>가린 메시지 없음</span>');
    var whip = 'https://ingest.saegim.example/whip/' + b.id;
    page('broadcasts',
      '<a class="back" href="#/broadcasts">' + icon('chevL', 's16') + '방송 관리</a>' +
      '<div class="dh" data-testid="first-content"><div class="dh-l">' + U.thumb(b.img, 'thumb', 'bc-thumb') +
      '<div><div class="dh-tt"><h1 class="h1" data-testid="page-title">' + esc(b.title) + '</h1>' + U.statusBadge(b.status) + '</div>' + U.metas('dh-meta', [F.dt(b.start), U.who(b.host), '최대 ' + F.num(b.capacity) + '명']) + '</div></div>' +
      '<div class="dh-btns"><a class="btn btn-outline" href="#/broadcasts/' + b.id + '/edit">편집</a><a class="btn btn-primary" data-testid="primary-action" href="' + viewUrl('watch', b.id) + '">시청 화면 열기</a></div></div>' +
      '<div class="kpis k3" style="margin-top:32px">' + k1 + k2 + k3 + '</div>' +
      '<section class="sec"><div class="sec-head"><h2 class="h2" data-testid="section-title">송출 정보</h2></div><hr class="hr"><dl class="dl" data-testid="detail-list">' +
      '<dt>송출 방식</dt><dd>브라우저 송출(설치 없음) 또는 외부 프로그램(OBS 등 RTMP·WHIP)</dd>' +
      '<dt>RTMP 서버 주소</dt><dd class="dd-flex"><span class="mono">rtmp://ingest.saegim.example/live</span><button type="button" class="btn btn-outline copy-btn" data-copy="rtmp://ingest.saegim.example/live">' + icon('copy') + '<span class="lbl">복사</span></button></dd>' +
      '<dt>WHIP 주소</dt><dd class="dd-flex"><span class="mono">' + whip + '</span><button type="button" class="btn btn-outline copy-btn" data-copy="' + whip + '">' + icon('copy') + '<span class="lbl">복사</span></button></dd>' +
      '<dt>송출 키</dt><dd><div class="dd-flex"><span class="mono" data-testid="stream-key" id="skey" style="min-width:208px">' + maskKey(b.streamKey) + '</span><button type="button" class="btn btn-outline" id="skey-show" aria-pressed="false">' + icon('eye') + '<span class="lbl">보기</span></button><button type="button" class="btn btn-outline copy-btn" id="skey-copy">' + icon('copy') + '<span class="lbl">복사</span></button><button type="button" class="btn btn-outline" id="skey-new">' + icon('refresh') + '재발급</button></div><p class="meta" id="skey-note" style="margin:8px 0 0">' + (b.keyIssued ? '12월 15일 (화) ' + esc(b.keyIssued) + ' 재발급 · 이전 키는 더 이상 쓸 수 없습니다' : '강사에게만 전달하세요. 키가 새어 나가면 재발급하세요.') + '</p></dd>' +
      '<dt>시청 방식</dt><dd>' + D.modeText(b) + '</dd>' +
      '<dt>공개 범위 · 자동 녹화</dt><dd class="dd-flex">' + U.visBadge(b.visibility) + '<span>자동 녹화 ' + (b.record !== false ? '켜짐' : '꺼짐') + '</span></dd></dl></section>' +
      '<section class="sec"><h2 class="h2" data-testid="section-title">채팅 설정</h2><hr class="hr"><dl class="dl">' +
      '<dt>공지 고정</dt><dd><form class="dd-flex" id="nform"><label class="sr-only" for="n-in">고정할 공지</label><input class="input" id="n-in" maxlength="80" style="flex:1;min-width:200px" value="' + esc(c.notice || '') + '" placeholder="채팅 맨 위에 고정할 공지"><button type="submit" class="btn btn-outline">' + icon('pin') + '고정</button>' + (c.notice ? '<button type="button" class="btn btn-plain" id="n-off">해제</button>' : '') + '</form><p class="meta" style="margin:8px 0 0" id="n-state">' + (c.notice ? '지금 고정된 공지: ‘' + esc(c.notice) + '’' : '고정된 공지가 없습니다') + '</p></dd>' +
      '<dt>금지어<span class="meta" style="display:block">모든 방송 채팅에 적용</span></dt><dd><div class="chips" id="chips">' + banned.map(function (w) { return '<span class="chip">' + esc(w) + '<button type="button" class="icon-btn" data-rm="' + esc(w) + '" aria-label="금지어 ' + esc(w) + ' 삭제">' + icon('x', 's16') + '</button></span>'; }).join('') + '</div>' +
      '<form class="dd-flex" id="bform" style="margin-top:12px"><label class="sr-only" for="b-in">추가할 금지어</label><input class="input" id="b-in" maxlength="20" style="flex:1;min-width:200px" placeholder="추가할 낱말"><button type="submit" class="btn btn-outline">' + icon('plus') + '추가</button></form><p class="err" id="b-err"></p></dd>' +
      '<dt>채팅 내보내기</dt><dd class="dd-flex"><span>메시지 <span id="csv-n">' + F.num(msgs) + '</span>건 · ' + U.CSV_TEXT + '</span><button type="button" class="btn btn-outline" id="csv">' + icon('download') + '내보내기</button></dd></dl></section>');
    var shown = false;
    $$('[data-copy]').forEach(function (x) { x.addEventListener('click', function () { U.copyText(x.getAttribute('data-copy'), x); }); });
    $('#skey-show').addEventListener('click', function () { shown = !shown; var k = D.bc(b.id).streamKey; $('#skey').textContent = shown ? k : maskKey(k); this.setAttribute('aria-pressed', shown); $('.lbl', this).textContent = shown ? '숨기기' : '보기'; });
    $('#skey-copy').addEventListener('click', function () { U.copyText(D.bc(b.id).streamKey, this); });
    $('#skey-new').addEventListener('click', function () {
      U.confirmDlg('송출 키를 재발급할까요?', '재발급하면 지금 키는 바로 쓸 수 없게 됩니다. 강사의 송출 프로그램에도 새 키를 넣어야 합니다.', '재발급', function () {
        var nk = D.rkey(), tm = D.nowLocal(); D.updateBc(b.id, { streamKey: nk, keyIssued: tm });
        $('#skey').textContent = shown ? nk : maskKey(nk);
        $('#skey-note').textContent = '12월 15일 (화) ' + tm + ' 재발급 · 이전 키는 더 이상 쓸 수 없습니다';
        U.toast('새 송출 키를 발급했습니다 · 이전 키는 더 이상 쓸 수 없습니다');
      });
    });
    $('#nform').addEventListener('submit', function (e) {
      e.preventDefault(); var v = $('#n-in').value.trim(); var cc = D.chat(b.id);
      if (!v) { $('#n-in').setAttribute('aria-invalid', 'true'); $('#n-in').focus(); return; }
      cc.notice = v; D.saveChat(b.id, cc); U.toast('공지를 고정했습니다 · 시청 화면 채팅 맨 위에 보입니다'); bcDetail(b.id);
    });
    $('#n-in').addEventListener('input', function () { this.removeAttribute('aria-invalid'); });
    var off = $('#n-off'); if (off) off.addEventListener('click', function () { var cc = D.chat(b.id); cc.notice = null; D.saveChat(b.id, cc); U.toast('공지 고정을 해제했습니다'); bcDetail(b.id); });
    $('#chips').addEventListener('click', function (e) {
      var r = e.target.closest('[data-rm]'); if (!r) return; var w = r.getAttribute('data-rm');
      D.setBanned(b.tenant, D.banned(b.tenant).filter(function (x) { return x !== w; }));
      U.toast('금지어 ‘' + w + '’를 지웠습니다'); bcDetail(b.id);
    });
    $('#bform').addEventListener('submit', function (e) {
      e.preventDefault(); var w = $('#b-in').value.trim(), list = D.banned(b.tenant);
      if (!w) { $('#b-err').innerHTML = icon('alert', 's16') + '추가할 낱말을 입력하세요'; return; }
      if (list.indexOf(w) >= 0) { $('#b-err').innerHTML = icon('alert', 's16') + '이미 등록된 금지어입니다'; return; }
      D.setBanned(b.tenant, list.concat(w)); U.toast('금지어 ‘' + w + '’를 추가했습니다 · 채팅에서 ***로 가려집니다'); bcDetail(b.id);
      var bi = $('#b-in'); if (bi) bi.focus();
    });
    $('#b-in').addEventListener('input', function () { $('#b-err').textContent = ''; });
    $('#csv').addEventListener('click', function () { var n = F.num(U.chatCsv(b.id)); $('#csv-n').textContent = n; $('#k-chat').textContent = n + '건'; });
  }

  /* ---------- S11 다시보기 관리 ---------- */
  var rq = '';
  function recordings() {
    if (guard()) return;
    page('recordings',
      '<div class="ph" style="align-items:center"><h1 class="h1" data-testid="page-title">다시보기 관리</h1><button type="button" class="btn btn-primary" data-testid="primary-action" id="autorec">자동 녹화 설정</button></div>' +
      '<div class="ph-tools" data-testid="first-content" style="margin-top:24px"><label class="search"><span class="sr-only">녹화본 검색</span>' + icon('search') + '<input class="input" type="search" id="rq" data-testid="list-search" placeholder="제목이나 강사로 찾기" value="' + esc(rq) + '"></label></div>' +
      '<div id="rlist"></div>');
    function draw() {
      var q = rq.trim();
      var list = tRecs().filter(function (r) { return !q || r.title.indexOf(q) >= 0 || r.host.indexOf(q) >= 0; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.id < b.id ? 1 : -1); });
      $('#rlist').innerHTML = list.length ? '<div class="table-wrap" tabindex="0" role="region" aria-label="녹화본 표" style="margin-top:16px"><table class="table"><thead><tr><th data-testid="table-head-cell">녹화 번호</th><th>방송일</th><th>강사</th><th>방송</th><th class="r">길이</th><th class="r">조회 수</th><th>공개 범위</th></tr></thead><tbody>' +
        list.map(function (r) {
          var ready = r.status === 'ready';
          return '<tr class="link-row" data-testid="table-row"><td><a class="row-link" href="#/recordings/' + r.id + '">' + r.id.toUpperCase() + '</a></td><td class="muted">' + F.date(r.date) + '</td><td>' + esc(r.host) + '</td><td><span class="cell-img">' + U.thumb(r.img, 'rimg') + esc(r.title) + '</span></td><td class="r num">' + F.dur(r.dur) + '</td><td class="r num">' + F.num(r.views) + '회</td><td>' + (ready ? U.visBadge(r.visibility) : '<span class="badge b-zinc">처리 중</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div>'
        : '<div class="empty"><p class="h2">' + (q ? '‘' + esc(q) + '’에 맞는 녹화본이 없습니다' : '아직 녹화본이 없습니다') + '</p><p class="text">' + (q ? '다른 낱말로 찾거나 검색어를 지우세요.' : '방송을 마치면 자동으로 여기에 올라옵니다.') + '</p>' + (q ? '<button type="button" class="btn btn-outline" id="rclear" style="margin-top:16px">검색어 지우기</button>' : '') + '</div>';
      var wait = list.filter(function (r) { return r.status !== 'ready'; }).map(function (r) { return r.readyAt - Date.now(); });
      if (wait.length) U.later(Math.max(0, Math.max.apply(null, wait)) + 100, draw);
      var cl = $('#rclear'); if (cl) cl.addEventListener('click', function () { rq = ''; $('#rq').value = ''; draw(); $('#rq').focus(); });
    }
    $('#rq').addEventListener('input', function () { rq = this.value; draw(); });
    $('#autorec').addEventListener('click', function () {
      var all = D.Store.get('settings'), s = all[tenant()];
      U.dialog({ title: '자동 녹화 설정', desc: '자동 녹화는 새로 만드는 방송의 기본값이고, 공개 범위는 방송을 마칠 때 녹화본에 적용됩니다.',
        body: U.check('ar', '방송을 마치면 자동으로 녹화본 만들기', s.autoRecord) + '<fieldset style="border:0;margin:16px 0 0;padding:0"><legend class="label" style="margin-bottom:4px">녹화본 기본 공개 범위</legend>' + U.radio('arv', 'public', '전체 공개', s.recVisibility === 'public') + U.radio('arv', 'members', '회원 공개', s.recVisibility === 'members') + U.radio('arv', 'private', '비공개', s.recVisibility === 'private') + '</fieldset>',
        actions: [{ label: '취소', kind: 'plain', value: 'cancel' }, { label: '저장', kind: 'primary', value: 'ok', onClick: function (w) {
          s.autoRecord = $('[name=ar]', w).checked; s.recVisibility = ($('[name=arv]:checked', w) || {}).value || 'members'; all[tenant()] = s; D.Store.set('settings', all); U.toast('자동 녹화 설정을 저장했습니다');
        } }] });
    });
    draw();
  }

  /* ---------- 녹화본 상세 ---------- */
  function recDetail(id) {
    if (guard()) return;
    var r = D.rec(id); C.settleRecordings(); r = D.rec(id);
    if (!r) return nf();
    enter(r);
    var cs = D.chatStat(r.bcId), src = D.bc(r.bcId), avg = C.recAvg(r);
    page('recordings',
      '<a class="back" href="#/recordings">' + icon('chevL', 's16') + '다시보기 관리</a>' +
      '<div class="dh ord" style="align-items:center;justify-content:flex-start"><h1 class="h1" data-testid="page-title">녹화본 #' + r.id.toUpperCase() + '</h1><span id="vbadge">' + (r.status === 'ready' ? U.visBadge(r.visibility) : '<span class="badge b-zinc">처리 중</span>') + '</span></div>' +
      '<div class="ometa" data-testid="first-content"><div class="ometa-items"><span>' + icon('clock') + F.dur(r.dur) + '</span><span>' + icon('disk') + r.size.toFixed(1) + 'GB</span><span>' + icon('cal') + F.date(r.date) + '</span></div>' +
      '<div class="dh-btns"><button type="button" class="btn btn-outline" id="rdel">삭제</button><a class="btn btn-primary" data-testid="primary-action" href="' + viewUrl('replays', r.id) + '">다시보기 열기</a></div></div>' +
      '<section class="sec"><h2 class="h2" data-testid="section-title">요약</h2><hr class="hr"><dl class="dl" data-testid="detail-list">' +
      '<dt>방송</dt><dd>' + (src ? '<a href="#/broadcasts/' + r.bcId + '" class="cell-img" style="text-decoration:none;min-height:44px;margin:-10px 0">' + U.thumb(r.img, 'rimg') + esc(src.title) + '</a>' : '<span class="cell-img">' + U.thumb(r.img, 'rimg') + esc(r.title) + ' <span class="muted">(삭제한 방송)</span></span>') + '</dd>' +
      '<dt>강사</dt><dd>' + esc(r.host) + '</dd>' +
      '<dt>제목</dt><dd id="tcell"></dd>' +
      '<dt>길이</dt><dd class="num">' + F.dur(r.dur) + '</dd><dt>조회 수</dt><dd class="num">' + F.num(r.views) + '회</dd><dt>평균 시청 시간</dt><dd>' + (avg ? F.mins(avg) : '—') + '</dd>' +
      '<dt><label for="vsel">공개 범위</label></dt><dd><select class="input" id="vsel" data-testid="visibility-select" style="max-width:240px"><option value="public">전체 공개</option><option value="members">회원 공개</option><option value="private">비공개</option></select><p class="meta" style="margin:8px 0 0">바꾸면 바로 저장됩니다. 비공개 녹화본은 사용자 화면 다시보기 목록에서 숨겨집니다.</p></dd></dl></section>' +
      '<section class="sec"><h2 class="h2" data-testid="section-title">채팅 기록</h2><hr class="hr"><dl class="dl"><dt>메시지 수</dt><dd class="num" id="r-msgs">' + F.num(cs.count) + '건</dd><dt>가린 메시지</dt><dd class="num">' + F.num(cs.masked) + '건(금지어 포함)</dd><dt>내보내기</dt><dd class="dd-flex"><span>' + U.CSV_TEXT + '</span><button type="button" class="btn btn-outline" id="rcsv">' + icon('download') + '내보내기</button></dd></dl></section>');
    $('#vsel').value = r.visibility;
    $('#vsel').addEventListener('change', function () {
      var v = this.value; D.updateRec(r.id, { visibility: v });
      $('#vbadge').innerHTML = U.visBadge(v);
      U.toast('공개 범위를 ‘' + D.VIS[v] + '’(으)로 저장했습니다');
    });
    function titleView() {
      var cur = D.rec(r.id);
      $('#tcell').innerHTML = '<div class="dd-flex"><span>' + esc(cur.title) + '</span><button type="button" class="btn btn-plain" id="tedit">' + icon('pencil') + '수정</button></div>';
      $('#tedit').addEventListener('click', titleEdit);
    }
    function titleEdit() {
      var cur = D.rec(r.id);
      $('#tcell').innerHTML = '<form class="dd-flex" id="tform"><label class="sr-only" for="t-in">녹화본 제목</label><input class="input" id="t-in" maxlength="60" style="flex:1;min-width:200px" value="' + esc(cur.title) + '"><button type="submit" class="btn btn-outline">저장</button><button type="button" class="btn btn-plain" id="tcancel">취소</button></form><p class="err" id="t-err"></p>';
      $('#t-in').focus();
      $('#tcancel').addEventListener('click', titleView);
      $('#t-in').addEventListener('input', function () { $('#t-err').textContent = ''; this.removeAttribute('aria-invalid'); });
      $('#tform').addEventListener('submit', function (e) { e.preventDefault(); var v = $('#t-in').value.trim(); if (!v) { $('#t-err').innerHTML = icon('alert', 's16') + '제목을 입력하세요'; $('#t-in').setAttribute('aria-invalid', 'true'); return; } D.updateRec(r.id, { title: v }); U.toast('녹화본 제목을 저장했습니다'); titleView(); });
    }
    titleView();
    $('#rcsv').addEventListener('click', function () { $('#r-msgs').textContent = F.num(U.chatCsv(r.bcId, r.id)) + '건'; });
    $('#rdel').addEventListener('click', function () {
      U.confirmDlg('녹화본을 삭제할까요?', '‘' + esc(r.title) + '’ 녹화본이 다시보기에서 사라집니다. 알림의 되돌리기로 5초 안에 취소할 수 있습니다.', '삭제', function () {
        var list = D.recordings(), idx = -1; list.forEach(function (x, i) { if (x.id === r.id) idx = i; });
        var removed = list.splice(idx, 1)[0]; D.saveRecordings(list);
        location.hash = '#/recordings';
        setTimeout(function () { U.toast('녹화본을 삭제했습니다', { label: '되돌리기', onClick: function () { var l = D.recordings(); l.splice(idx, 0, removed); D.saveRecordings(l); window.dispatchEvent(new HashChangeEvent('hashchange')); U.toast('삭제를 되돌렸습니다'); } }); }, 50);
      });
    });
  }

  /* ---------- 통계 ---------- */
  var sp = { bc: 'all', period: 'today' };
  function stats() {
    if (guard()) return;
    var all = tBcs().filter(function (b) { return b.status !== 'scheduled'; }).sort(function (a, b) { return a.start < b.start ? 1 : -1; });
    if (sp.bc !== 'all' && !all.some(function (b) { return b.id === sp.bc; })) sp.bc = 'all';
    var d = D.summary(tenant(), sp.period, sp.bc), data = d.bars, n = data.length;
    var step = d.peak > 1000 ? 500 : d.peak > 200 ? 100 : 50, nice = Math.max(step, Math.ceil(d.peak / step) * step);
    var peakIdx = data.reduce(function (m, x, i) { return x.v > data[m].v ? i : m; }, 0);
    var every = sp.period === 'today' ? (n > 12 ? 6 : 1) : sp.period === 'week' ? 1 : 5, everyM = sp.period === 'today' ? (n > 12 ? 12 : 3) : sp.period === 'week' ? 3 : 10;
    var pLabel = { today: '오늘 14:30까지 10분 단위', week: '최근 7일 하루 최고', month: '최근 30일 하루 최고' }[sp.period];
    var one = sp.bc !== 'all' && D.bc(sp.bc);
    var val = function (x) { return x.v ? F.num(x.v) + '명' : '방송 없음'; };
    var chart = d.count ? '<div class="chart"><div class="bars" id="s-bars" tabindex="0" role="group" aria-label="동시 시청자 수 막대 그래프. 왼쪽·오른쪽 방향키로 값을 봅니다">' +
      '<div class="gl" style="top:8px"><span>' + F.num(nice) + '명</span></div><div class="gl" style="top:calc(8px + (100% - 8px) / 2)"><span>' + F.num(nice / 2) + '명</span></div>' +
      data.map(function (x, i) { return '<div class="bar' + (i === peakIdx ? ' peak' : '') + (i < n * .2 ? ' tl' : i > n * .8 ? ' tr' : '') + '" data-i="' + i + '" data-v="' + x.v + '"><i style="height:' + (x.v / nice * 100) + '%"></i><span class="tip">' + x.x + ' · ' + val(x) + '</span></div>'; }).join('') +
      '</div><div class="bars-x" aria-hidden="true">' + data.map(function (x, i) {
        if (i % every && i % everyM) return '';
        var edge = n > 12 && i === 0;
        return '<span class="' + (i % every ? 'only-n' : i % everyM ? 'only-w' : '') + (edge ? ' e0' : '') + '" style="left:' + (edge ? 0 : (i + .5) / n * 100) + '%">' + x.x + '</span>';
      }).join('') + '</div><p class="sr-only" role="status" id="s-live"></p></div>'
      : '<div class="empty"><p class="h2">이 기간에는 방송이 없습니다</p><p class="text">' + (one ? '‘' + esc(one.title) + '’ 방송은 ' + F.date(one.start) + '에 있었습니다.' : '기간을 넓혀 보세요.') + '</p></div>';
    page('stats',
      '<h1 class="h1" data-testid="page-title">통계</h1>' +
      '<div class="sub-row" data-testid="first-content" style="flex-wrap:wrap;align-items:center"><div><label class="sr-only" for="s-bc">방송</label><select class="input" id="s-bc" style="width:auto;max-width:360px"><option value="all">모든 방송</option>' + all.map(function (b) { return '<option value="' + b.id + '">' + esc(b.title) + '</option>'; }).join('') + '</select></div>' +
      '<div class="seg" role="group" aria-label="기간">' + [['today', '오늘'], ['week', '최근 7일'], ['month', '최근 30일']].map(function (p) { return '<button type="button" data-per="' + p[0] + '" aria-pressed="' + (sp.period === p[0]) + '">' + icon('check') + p[1] + '</button>'; }).join('') + '</div></div>' +
      '<section class="sec" style="margin-top:40px"><div class="sec-head"><div><h2 class="h2" data-testid="section-title">동시 시청자 추이</h2><p class="text">' + pLabel + (one ? '' : ' · 방송이 겹치면 가장 많은 방송 기준') + '</p></div>' +
      (d.count ? '<div style="text-align:right;flex:none"><div class="kpi-v num" style="margin-top:0" id="s-peak">' + F.num(d.peak) + '명</div><div class="meta">방송 최고 동시 시청 · ' + data[peakIdx].x + '</div></div>' : '') + '</div>' + chart + '</section>' +
      (d.count ? '<div class="grid2 sec">' +
      '<section><h2 class="h2">시청 시간 분포</h2><p class="text" id="s-total">누적 시청자 ' + F.num(d.joined) + '명 × 평균 ' + F.mins(d.avg) + ' · 총 ' + F.mins(d.watch) + '</p><hr class="hr" style="margin-top:16px"><div style="margin-top:8px">' + ['10분 미만', '10~30분', '30~60분', '60분 이상'].map(function (t, i) { return '<div class="hbar"><span>' + t + '</span><span class="tr"><i style="width:' + d.dist[i] + '%"></i></span><span class="num" style="text-align:right">' + d.dist[i] + '%</span></div>'; }).join('') + '</div></section>' +
      '<section><h2 class="h2">기기 비율</h2><p class="text">시청 시작 기준</p><hr class="hr" style="margin-top:16px"><div class="stack" role="img" aria-label="PC ' + d.pc + '%, 모바일 ' + (100 - d.pc) + '%"><i style="width:' + d.pc + '%;background:#18181b"></i><i style="width:' + (100 - d.pc) + '%;background:#a1a1aa"></i></div><div class="legend"><span><i style="background:#18181b"></i>PC ' + d.pc + '%</span><span><i style="background:#a1a1aa"></i>모바일 ' + (100 - d.pc) + '%</span></div>' +
      '<p class="meta" style="margin-top:12px">' + (d.hls ? '안정(HLS) 방식으로 본 시청자 ' + d.hls + '%' : '안정(HLS) 방식을 함께 연 방송 없음') + ' · 기준 ' + F.num(D.settings(tenant()).hlsAt) + '명 초과</p></section></div>' +
      '<section class="sec"><h2 class="h2">방송별 요약 <span class="meta num" style="margin-left:4px">' + d.count + '건</span></h2><div class="table-wrap" tabindex="0" role="region" aria-label="방송별 요약 표"><table class="table" id="s-table"><thead><tr><th>방송</th><th>방송일</th><th class="r">최대 동시 시청</th><th class="r">누적 시청자</th><th class="r">평균 시청 시간</th><th class="r">총 시청 시간</th><th class="r">채팅 메시지</th></tr></thead><tbody>' +
      d.rows.map(function (x) { var b = x.b, s = x.s; return '<tr class="link-row"><td><a class="row-link" href="#/broadcasts/' + b.id + '">' + esc(b.title) + '</a></td><td class="muted">' + F.date(b.start) + '</td><td class="r num">' + F.num(s.peak) + '명</td><td class="r num">' + F.num(s.joined) + '명</td><td class="r num">' + (s.avg ? F.mins(s.avg) : '—') + '</td><td class="r num">' + (s.watch ? F.mins(s.watch) : '—') + '</td><td class="r num">' + F.num(x.chat) + '건</td></tr>'; }).join('') +
      '</tbody></table></div></section>' : ''));
    var bars = $('#s-bars'), cur = -1;
    function mark(i) { $$('.bar.on', bars).forEach(function (x) { x.classList.remove('on'); }); cur = i; if (i < 0) return; $$('.bar', bars)[i].classList.add('on'); $('#s-live').textContent = data[i].x + ' ' + val(data[i]); }
    if (bars) {
      bars.addEventListener('keydown', function (e) { var k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!k) return; e.preventDefault(); mark(cur < 0 ? peakIdx : Math.max(0, Math.min(n - 1, cur + k))); });
      bars.addEventListener('click', function (e) { var x = e.target.closest('.bar'); if (x) mark(Number(x.getAttribute('data-i'))); });
      bars.addEventListener('blur', function () { mark(-1); });
    }
    $('#s-bc').value = sp.bc;
    $('#s-bc').addEventListener('change', function () { sp.bc = this.value; stats(); $('#s-bc').focus(); });
    $$('[data-per]').forEach(function (b) { b.addEventListener('click', function () { sp.period = b.getAttribute('data-per'); stats(); $('[data-per="' + sp.period + '"]').focus(); }); });
  }

  /* ---------- S12 삽입 코드·API ---------- */
  function embedCode(p) {
    var q = 'chat=' + (p.chat ? 1 : 0) + '&autoplay=' + (p.autoplay ? 1 : 0);
    var size = p.size === 'fixed' ? 'width="640" height="360"' : 'width="100%" style="aspect-ratio:16/9;border:0"';
    if (p.tab === 'script') {
      return '<div id="saegim-player"></div>\n<script src="https://play.saegim.example/sdk.js"></script>\n<script>\n  SaegimLive.mount("#saegim-player", {\n    broadcast: "' + p.bc + '",\n    chat: ' + p.chat + ',\n    autoplay: ' + p.autoplay + ',\n    size: "' + (p.size === 'fixed' ? '640x360' : 'responsive') + '",\n    memberToken: "{회원 토큰}"\n  });\n</script>';
    }
    return '<iframe\n  src="https://play.saegim.example/embed/' + p.bc + '?' + q + '&token={회원 토큰}"\n  ' + size + (p.size === 'fixed' ? ' style="border:0"' : '') + '\n  allow="autoplay; fullscreen" allowfullscreen>\n</iframe>';
  }
  function embedPreview(p) {
    var b = D.bc(p.bc);
    var pl = '<div class="player">' + (b && b.img ? '<img src="' + D.img(b.img) + '" alt="' + esc(b.title) + ' 미리보기">' : C.cover(tenant())) + '<div class="p-top"><span class="p-chip">' + esc(D.tenant(tenant()).name) + '</span>' + (b && b.status === 'live' ? '<span class="p-chip live">LIVE</span>' : '<span class="p-chip">' + (b ? D.STATUS[b.status] : '') + '</span>') + (p.autoplay ? '<span class="p-chip">자동 재생</span>' : '') + '</div>' + (p.autoplay ? '' : '<div class="p-cover"><div>' + icon('play') + '<span>누르면 재생</span></div></div>') + '</div>';
    var msgs = D.chat(p.bc).messages.slice(-3);
    var chat = p.chat ? '<div class="emb-chat" aria-hidden="true"><b>채팅</b>' + (msgs.length ? msgs.map(function (m) { return '<span><b>' + esc(m.name) + '</b> ' + esc(m.text) + '</span>'; }).join('') : '<span>방송이 시작되면 메시지가 보입니다</span>') + '</div>' : '';
    return '<div class="site" aria-label="회원제 홈페이지에 붙인 모습 미리보기" role="img"><div class="site-bar"><i></i><i></i><i></i><span class="url">www.' + tenant() + '.example/lecture/' + p.bc + '</span></div><div class="site-nav"><span class="bar" style="width:56px;background:#a1a1aa"></span><span class="bar" style="width:40px"></span><span class="bar" style="width:40px"></span><span class="bar" style="width:40px"></span></div><div class="site-body"><div class="site-h"></div><div class="' + (p.size === 'fixed' ? 'emb-fixed ' : '') + 'emb' + (p.chat ? ' with-chat' : '') + '">' + pl + chat + '</div></div></div>';
  }
  var ENDPOINTS = [
    ['GET', '/v1/broadcasts', '방송 목록(상태·일시·시청 주소)'],
    ['GET', '/v1/broadcasts/{id}', '방송 하나의 상태와 삽입 주소'],
    ['POST', '/v1/viewer-tokens', '회원 토큰 발급(회원 ID·만료 시각)'],
    ['GET', '/v1/recordings', '다시보기 목록(공개 범위 반영)']
  ];
  function embed() {
    if (guard()) return;
    var p = D.Store.get('embedPrefs'), bcs = tBcs().filter(function (b) { return b.status !== 'ended'; }).sort(byStart);
    if (!bcs.some(function (b) { return b.id === p.bc; })) p.bc = bcs[0] ? bcs[0].id : null;
    if (!p.bc) { page('embed', '<h1 class="h1" data-testid="page-title">삽입 코드·API</h1><div class="empty" data-testid="first-content"><p class="h2">삽입할 방송이 없습니다</p><p class="text">방송을 만들면 여기에서 코드를 고를 수 있습니다.</p><a class="btn btn-primary" href="#/broadcasts/new" style="margin-top:16px">방송 만들기</a></div>'); return; }
    var apiKey = D.Store.get('apiKey');
    var opts = '<div><label class="label" for="e-bc">방송</label><select class="input" id="e-bc">' + bcs.map(function (b) { return '<option value="' + b.id + '"' + (b.id === p.bc ? ' selected' : '') + '>' + esc(b.title) + ' · ' + D.STATUS[b.status] + '</option>'; }).join('') + '</select></div>';
    var size = '<fieldset style="border:0;margin:0;padding:0"><legend class="label" style="margin-bottom:4px">크기</legend><div class="inline-opts">' + U.radio('e-size', 'responsive', '반응형(폭에 맞춤)', p.size === 'responsive') + U.radio('e-size', 'fixed', '고정 640×360', p.size === 'fixed') + '</div></fieldset>';
    var flags = '<fieldset style="border:0;margin:0;padding:0"><legend class="label" style="margin-bottom:4px">함께 넣기</legend><div class="inline-opts">' + U.check('e-chat', '채팅 포함', p.chat) + U.check('e-auto', '자동 재생(소리 끔)', p.autoplay) + '</div></fieldset>';
    var tabs = '<div class="tabs" role="tablist" aria-label="코드 형식"><button type="button" class="tab" role="tab" data-etab="iframe" aria-selected="' + (p.tab === 'iframe') + '">iframe</button><button type="button" class="tab" role="tab" data-etab="script" aria-selected="' + (p.tab === 'script') + '">스크립트</button></div>';
    var code = '<div class="code-head">' + tabs + '<button type="button" class="btn btn-primary copy-btn" id="e-copy" data-testid="primary-action">' + icon('copy') + '<span class="lbl">코드 복사</span></button></div><pre class="code" id="e-code" tabindex="0" aria-label="삽입 코드">' + esc(embedCode(p)) + '</pre>';
    var api = '<section class="sec"><h2 class="h2">API</h2><hr class="hr"><dl class="dl">' +
      '<dt>API 키</dt><dd><div class="dd-flex"><span class="mono" id="api-key">' + maskKey(apiKey) + '</span><span class="btn-group"><button type="button" class="btn btn-outline" id="api-show" aria-pressed="false">' + icon('eye') + '<span class="lbl">보기</span></button><button type="button" class="btn btn-outline copy-btn" id="api-copy">' + icon('copy') + '<span class="lbl">복사</span></button></span></div><p class="meta" style="margin:8px 0 0">서버에서만 쓰세요. 브라우저 코드에 넣지 않습니다.</p></dd>' +
      '<dt>기본 주소</dt><dd class="mono">https://api.saegim.example</dd>' +
      ENDPOINTS.map(function (e) { return '<dt><span class="ep"><span class="badge ' + (e[0] === 'GET' ? 'b-zinc' : 'b-lime') + '">' + e[0] + '</span><span class="mono">' + e[1] + '</span></span></dt><dd>' + e[2] + '</dd>'; }).join('') + '</dl>' +
      '<h3 class="h2" style="margin-top:40px">회원 토큰 전달 예시</h3><p class="text">회원이 강의 페이지를 열면 홈페이지 서버가 토큰을 받아 삽입 코드의 {회원 토큰} 자리에 넣습니다.</p>' +
      '<div class="grid2" style="margin-top:16px;gap:16px"><pre class="code pre" tabindex="0" aria-label="요청 예시">POST /v1/viewer-tokens\nAuthorization: Bearer {API 키}\nContent-Type: application/json\n\n{\n  "member_id": "' + tenant() + '-48213",\n  "name": "최유나",\n  "broadcast": "' + p.bc + '",\n  "expires_in": 7200\n}</pre><pre class="code pre" tabindex="0" aria-label="응답 예시">200 OK\n\n{\n  "token": "vt_9fK2mQ7xLp",\n  "broadcast": "' + p.bc + '",\n  "can_chat": true,\n  "expires_at": "2026-12-15T16:30:00+09:00"\n}</pre></div></section>';
    var guide = '<dl class="dl" style="margin-top:16px"><dt>1. 회원 토큰 발급</dt><dd>회원제 홈페이지 서버가 아래 API로 회원 토큰을 받습니다</dd><dt>2. 코드에 넣기</dt><dd>삽입 코드의 {회원 토큰} 자리에 받은 토큰을 넣습니다</dd><dt>3. 강의 페이지에 붙이기</dt><dd>토큰이 없으면 전체 공개 방송만 재생됩니다</dd></dl>';
    var html = '<h1 class="h1" data-testid="page-title">삽입 코드·API</h1><p class="text" style="margin-top:4px">회원제 홈페이지 강의 페이지에 플레이어와 채팅을 붙입니다.</p>' +
      '<div class="embed2"><section><h2 class="h2" data-testid="section-title">삽입 코드</h2><hr class="hr" style="margin-top:16px"><div class="opts" data-testid="first-content" style="margin-top:24px">' + opts + size + flags + '</div><div style="margin-top:24px">' + code + '</div></section>' +
      '<section class="pv"><h2 class="h2">붙인 모습 미리보기</h2><hr class="hr" style="margin:16px 0 24px"><div id="e-pv">' + embedPreview(p) + '</div>' + guide + '</section></div>' + api;
    page('embed', html);
    function save() { D.Store.set('embedPrefs', p); $('#e-code').textContent = embedCode(p); $('#e-pv').innerHTML = embedPreview(p); }
    $('#e-bc').addEventListener('change', function () { p.bc = this.value; save(); });
    $$('[name=e-size]').forEach(function (r) { r.addEventListener('change', function () { p.size = this.value; save(); }); });
    $('[name=e-chat]').addEventListener('change', function () { p.chat = this.checked; save(); });
    $('[name=e-auto]').addEventListener('change', function () { p.autoplay = this.checked; save(); });
    $$('[data-etab]').forEach(function (t) { t.addEventListener('click', function () { p.tab = t.getAttribute('data-etab'); $$('[data-etab]').forEach(function (x) { x.setAttribute('aria-selected', x === t); }); save(); }); });
    $('#e-copy').addEventListener('click', function () { U.copyText(embedCode(p), this); U.toast('삽입 코드를 복사했습니다'); });
    var shown = false;
    $('#api-show').addEventListener('click', function () { shown = !shown; $('#api-key').textContent = shown ? apiKey : maskKey(apiKey); this.setAttribute('aria-pressed', shown); $('.lbl', this).textContent = shown ? '숨기기' : '보기'; });
    $('#api-copy').addEventListener('click', function () { U.copyText(apiKey, this); });
  }

  /* ---------- 운영 설정 ---------- */
  function settings() {
    if (guard()) return;
    var all = D.Store.get('settings'), t = tenant(), s = all[t];
    function sec(title, desc, ctl, first) { return (first ? '' : '<hr class="hr soft form-div">') + '<section class="form-sec"><div class="desc"><h2 class="h2" data-testid="section-title">' + title + '</h2><p class="text">' + desc + '</p></div><div>' + ctl + '</div></section>'; }
    page('settings',
      '<form class="form" data-testid="form" id="sf"><h1 class="h1" data-testid="page-title">운영 설정</h1><hr class="hr" style="margin-top:24px">' +
      '<div style="margin-top:40px" data-testid="first-content">' + sec('고객사 이름', '사용자 화면 채널 이름과 삽입 플레이어에 보입니다.', '<label class="sr-only" for="s-name">고객사 이름</label><input class="input" id="s-name" value="' + esc(s.name) + '"><p class="err" id="e-name"></p>', true) + '</div>' +
      sec('채널 소개', '사용자 화면 라이브의 제목 아래에 보이는 소개입니다. 240자까지 쓸 수 있습니다.', '<label class="sr-only" for="s-bio">채널 소개</label><textarea class="input" id="s-bio" maxlength="240" rows="3">' + esc(s.bio) + '</textarea>') +
      sec('기본 공개 범위', '방송 만들기의 공개 범위 기본값입니다.', '<fieldset style="border:0;margin:0;padding:0"><legend class="sr-only">기본 공개 범위</legend>' + U.radio('s-vis', 'public', '전체 공개', s.visibility === 'public') + U.radio('s-vis', 'members', '회원 공개', s.visibility === 'members') + U.radio('s-vis', 'private', '비공개', s.visibility === 'private') + '</fieldset>') +
      sec('기본 최대 시청 인원', '방송 하나의 동시 시청 기본값입니다. 계약 규모(' + F.num(D.tenant(t).capacity) + '명) 안에서 정합니다.', '<label class="sr-only" for="s-cap">기본 최대 시청 인원</label><input class="input" type="number" id="s-cap" min="10" max="' + D.tenant(t).capacity + '" step="10" value="' + s.capacity + '" aria-describedby="e-scap"><p class="err" id="e-scap"></p>') +
      sec('안정(HLS) 함께 열기 기준', '자동 시청 방식에서 동시 시청이 이 인원을 넘으면 HLS를 함께 엽니다.', '<label class="sr-only" for="s-hls">기준 인원</label><select class="input" id="s-hls"><option value="300">300명 초과</option><option value="500">500명 초과</option><option value="1000">1,000명 초과</option></select>') +
      sec('채팅 참여 조건', '로그인하지 않은 시청자는 채팅을 읽기만 할 수 있게 할지 정합니다.', '<fieldset style="border:0;margin:0;padding:0"><legend class="sr-only">채팅 참여 조건</legend>' + U.radio('s-chat', 'members', '회원만 채팅', s.chatWho === 'members', '비회원은 읽기만') + U.radio('s-chat', 'all', '모두 채팅', s.chatWho === 'all', '전체 공개 방송에서는 비회원도 채팅') + '</fieldset>') +
      '<hr class="hr soft form-div"><div class="form-actions"><button type="reset" class="btn btn-plain">되돌리기</button><button type="submit" class="btn btn-primary" data-testid="primary-action">저장</button></div></form>');
    $('#s-hls').value = String(s.hlsAt);
    $('#s-name').addEventListener('input', function () { $('#e-name').textContent = ''; this.removeAttribute('aria-invalid'); });
    $('#s-cap').addEventListener('input', function () { $('#e-scap').textContent = ''; this.removeAttribute('aria-invalid'); });
    $('#sf').addEventListener('reset', function () { setTimeout(function () { settings(); U.toast('저장 전 값으로 되돌렸습니다'); }, 0); });
    $('#sf').addEventListener('submit', function (e) {
      e.preventDefault();
      var nm = $('#s-name').value.trim(); if (!nm) { $('#e-name').innerHTML = icon('alert', 's16') + '고객사 이름을 입력하세요'; $('#s-name').setAttribute('aria-invalid', 'true'); $('#s-name').focus(); return; }
      var cap = Number($('#s-cap').value), lim = D.tenant(t).capacity;
      if (!(cap >= 10 && cap <= lim)) { $('#e-scap').innerHTML = icon('alert', 's16') + '10명에서 ' + F.num(lim) + '명 사이로 입력하세요'; $('#s-cap').setAttribute('aria-invalid', 'true'); $('#s-cap').focus(); return; }
      s.name = nm; s.bio = $('#s-bio').value.trim(); s.visibility = ($('[name=s-vis]:checked') || {}).value; s.capacity = cap; s.hlsAt = Number($('#s-hls').value); s.chatWho = ($('[name=s-chat]:checked') || {}).value;
      all[t] = s; D.Store.set('settings', all); settings(); U.toast('운영 설정을 저장했습니다');
    });
  }

  function nf() { page(null, C.notFound('#/', '대시보드로 가기')); }

  U.router([
    [/^\/$/, dashboard],
    [/^\/tenants$/, tenants],
    [/^\/broadcasts$/, function (m, q) { broadcasts(q); }],
    [/^\/broadcasts\/new$/, function () { bcForm(null); }],
    [/^\/broadcasts\/([\w-]+)\/edit$/, function (m) { bcForm(m[0]); }],
    [/^\/broadcasts\/([\w-]+)$/, function (m) { bcDetail(m[0]); }],
    [/^\/recordings$/, recordings],
    [/^\/recordings\/([\w-]+)$/, function (m) { recDetail(m[0]); }],
    [/^\/stats$/, stats],
    [/^\/embed$/, embed],
    [/^\/settings$/, settings],
    [/^\/login$/, function () { C.login({ key: 'admin', email: ME.email, name: ME.name, home: '#/' }); }]
  ], nf, 'admin');

  if (window.DemoKit && DemoKit.reset) DemoKit.reset({ onReset: function () { D.Store.clearAll(); sessionStorage.clear(); location.hash = '#/'; location.reload(); } });
})();
