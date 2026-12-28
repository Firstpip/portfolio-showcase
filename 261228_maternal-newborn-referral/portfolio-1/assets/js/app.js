/* 아람 직원 앱 — 해시 라우터 + 화면. 모든 숫자는 store.js의 기록에서 계산한다. */
(function () {
  'use strict';
  var A = window.Aram; A.ensure();
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ic = function (n, solid) { return '<i class="fi fi-' + (solid ? 'sr' : 'rr') + '-' + n + '" aria-hidden="true"></i>'; };
  var num = function (n) { return Number(n).toLocaleString('ko-KR'); };
  var BT = {}; A.BED_TYPES.forEach(function (b) { BT[b.id] = b; });
  var ui = { bedType: 'nicu', sort: 'dist', st: [], kind: 'all', box: 'recv', chip: 'all', limit: 6, draft: null, step: 1, bedDraft: null, evDraft: null, signup: null, lastRoute: null };

  var me = function () { return (A.get('session', {}) || {}).user; };
  var myH = function () { return A.userHospital(me()); };

  /* ---------- 공통 조각 ---------- */
  function stWord(s) { return '<span class="st st-' + s + '" data-m="status">' + A.BED_WORD[s] + '</span>'; }
  function refWord(s, mark) { return '<span class="st st-' + s + '"' + (mark ? ' data-m="ref-status"' : '') + '>' + A.STATUS_WORD[s] + '</span>'; }
  function urg(r) { return r.urgent ? '<span class="urgent">긴급</span>' : ''; }
  function summary(r) {
    if (r.kind === 'neonate') return '신생아 · 재태 ' + r.gaW + '주 · ' + num(r.weight) + 'g · ' + BT[r.bed].name;
    return '산모 · 임신 ' + r.gaW + '주 ' + r.gaD + '일 · ' + esc(r.symptom) + ' · ' + BT[r.bed].name;
  }
  function srcLine(hid, type) {
    var b = A.bed(hid, type); if (!b || b.total === 0) return BT[type].name + ' 병상 없음';
    if (b.source === 'api') return '공공자료 · ' + A.hm(b.at && b.at > A.sync().at ? b.at : A.sync().at) + ' 갱신';
    var u = A.user(b.by); return '직접 입력 · ' + (u ? u.name + ' ' : '') + A.when(b.at);
  }
  function bundle(hid, sel, dim) {
    return '<div class="bundle" data-m="bed-bundle" aria-label="빈 병상">' + A.BED_TYPES.map(function (t) {
      var b = A.bed(hid, t.id); var none = !b || b.total === 0;
      return '<div class="' + (t.id === sel ? 'sel' : dim ? 'dim' : '') + '">' + (none ? '<b class="nb">없음</b>' : '<b>' + (b.total - b.used) + '</b>') + '<span>' + (t.id === 'maternal' ? '산모' : t.id === 'delivery' ? '분만' : 'NICU') + '</span></div>';
    }).join('') + '</div>';
  }
  function metaNone(hid) { var t = A.BED_TYPES.filter(function (x) { var b = A.bed(hid, x.id); return b && b.total; }).map(function (x) { return x.name; }); return t.length ? t.join('·') + '만 운영' : '운영 병상 없음'; }
  function distText(hid) { return hid === myH() ? '<b>우리 병원</b>' : '<b>' + A.distance(myH(), hid).toFixed(1) + 'km</b>'; }
  function hospRowInner(h, type) {
    var b = A.bed(h.id, type); var s = A.bedStatus(h.id, type);
    return '<div class="row-main"><h3 class="row-title" data-m="row-title">' + esc(h.name) + '</h3>' +
      '<p class="row-line">' + stWord(s) + '<span class="sep">·</span>' + (s === 'none' ? BT[type].name + ' 운영 안 함' : BT[type].name + ' 빈 <b>' + (b.total - b.used) + '</b> / 총 ' + b.total) + '</p>' +
      '<p class="row-line">' + distText(h.id) + '<span class="sep">·</span>' + h.kind + '</p>' +
      '<p class="row-meta">' + (s === 'none' ? metaNone(h.id) : srcLine(h.id, type)) + '</p></div>' + bundle(h.id, type);
  }
  function refRow(r, box) {
    var other = box === 'sent' ? r.to : r.from; var H = A.hospital(other); var s = A.statusOf(r);
    return '<a class="row" data-m="row" data-id="' + r.id + '" href="#/referral/' + r.id + '"><div class="row-main">' +
      (r.urgent ? '<div class="row-tags">' + urg(r) + '</div>' : '') +
      '<h3 class="row-title" data-m="row-title">' + r.id + '</h3>' +
      '<p class="row-line"><span class="st st-' + s + '" data-m="status">' + A.STATUS_WORD[s] + '</span><span class="sep">·</span>' + A.when(r.events[r.events.length - 1].at) + '</p>' +
      '<p class="row-line">' + summary(r) + '</p>' +
      '<p class="row-meta">' + esc(H.name) + (box === 'sent' ? '(으)로 보냄' : '에서 받음') + ' · ' + A.distance(myH(), other).toFixed(1) + 'km</p>' +
      '</div></a>';
  }
  function header(opt) {
    var unread = A.alertsFor(myH()).filter(function (a) { return !a.read; }).length;
    return '<header class="app-header" data-m="app-header">' +
      (opt.back ? '<a class="icon-btn back" href="' + opt.back + '" aria-label="뒤로">' + ic('arrow-small-left') + '</a>' : '<a class="logo" href="#/home" aria-label="아람 홈">아람</a>') +
      '<div class="search" data-m="search" role="search">' + ic('search') + '<input id="q" type="search" placeholder="병원, 의뢰 번호 검색" aria-label="병원, 의뢰 번호 검색" autocomplete="off"><div id="qres" class="search-results" hidden></div></div>' +
      '<a class="icon-btn" href="#/alerts" aria-label="알림' + (unread ? ' (안 읽음 ' + unread + '건)' : '') + '">' + ic('bell') + (unread ? '<span class="badge">' + unread + '</span>' : '') + '</a>' +
      '</header>';
  }
  function tabbar(cur) {
    var pend = A.metrics(myH()).pendingReceived; var unread = A.alertsFor(myH()).filter(function (a) { return !a.read; }).length;
    var T = [['home', '홈', 'home'], ['beds', '병상', 'bed'], ['referrals', '의뢰', 'ambulance'], ['alerts', '알림', 'bell'], ['me', '내 정보', 'user']];
    return '<nav class="tabbar" aria-label="주 메뉴">' + T.map(function (t) {
      var on = t[0] === cur; var b = t[0] === 'referrals' ? pend : t[0] === 'alerts' ? unread : 0;
      return '<a href="#/' + t[0] + '" data-m="tab-' + t[0] + '"' + (on ? ' aria-current="page"' : '') + '>' + ic(t[2], on) + '<span>' + t[1] + '</span>' + (b ? '<span class="badge" aria-label="' + b + '건">' + b + '</span>' : '') + '</a>';
    }).join('') + '</nav>';
  }
  function foot(withReset) {
    return '<footer class="foot"><div class="foot-row"><div><p>시연용 프로토타입 · 샘플 데이터</p><p>병원·사람 이름은 모두 가상입니다. 아이콘 <a href="https://www.flaticon.com/uicons" rel="noopener" target="_blank">Uicons by Flaticon</a></p></div>' + (withReset ? '<span id="reset-slot"></span>' : '') + '</div></footer>';
  }

  /* ---------- 화면: 홈 ---------- */
  function home() {
    var h = myH(), H = A.hospital(h), u = A.user(me()), m = A.metrics(h), net = A.metrics(null);
    var pend = A.refsFor(h).filter(function (r) { return r.to === h && A.statusOf(r) === 'pending'; })
      .sort(function (a, b) { return (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || b.events[0].at - a.events[0].at; });
    var card = function (t) {
      var s = A.bedTotals(t.id);
      return '<a class="card home-card" data-m="home-card" href="#/beds?t=' + t.id + '"><h3>' + t.name + '</h3><p class="big">빈 <b>' + s.free + '</b> / 총 ' + s.total + '</p>' +
        '<p class="mix"><span class="st-ok">여유 ' + s.ok + '</span><span class="st-busy">혼잡 ' + s.busy + '</span><span class="st-full">포화 ' + s.full + '</span></p></a>';
    };
    return { tab: 'home', html: '<div class="view" data-screen="home">' +
      '<div class="home-head"><div class="title-row"><h1 class="t-page" data-m="page-title">' + esc(H.name) + '</h1><span class="t-page-sub">' + esc(u.dept) + '</span></div>' +
      '<p class="t-sub"><span data-m="account-name">' + esc(u.name) + '</span> ' + esc(u.job) + '님으로 로그인됨</p></div>' +
      '<a class="action" href="#/referral/new"><div class="action-txt"><p>이송이 필요한 환자가 있나요?</p><p>이름 없이 바로 의뢰하기</p></div><span class="action-ic">' + ic('ambulance') + '</span></a>' +
      '<section class="sec"><div class="sec-head"><h2 class="t-section" data-m="section-title">처리할 의뢰</h2><p class="t-sub">응답 대기 <b data-m="home-pending">' + m.pendingReceived + '</b>건</p></div>' +
      (pend.length ? '<div class="mini-rows">' + pend.slice(0, 3).map(function (r) {
        return '<a class="mrow" href="#/referral/' + r.id + '" data-id="' + r.id + '"><div class="row-main"><p>' + urg(r) + '<b class="t-row" style="font-size:16px;line-height:24px">' + r.id + '</b></p><p class="t-sub">' + summary(r) + '</p><p class="t-sub">' + esc(A.hospital(r.from).name) + ' · ' + A.hm(r.events[0].at) + ' 등록</p></div>' + refWord('pending') + '</a>';
      }).join('') + '</div>' : '<p class="empty" style="padding:24px 0">응답을 기다리는 의뢰가 없어요</p>') + '</section>' +
      '<section class="sec"><div class="sec-head"><h2 class="t-section" data-m="section-title">지금 병상 현황</h2><p class="t-sub">참여 병원 ' + A.hospitals().length + '곳</p></div><div class="cards">' +
      A.BED_TYPES.map(card).join('') +
      '<a class="card home-card" data-m="home-card" href="#/transfers"><h3>오늘 이송 <span class="scope">참여 병원 전체</span></h3><p class="big">완료 <b data-m="home-done">' + net.doneToday + '</b>건</p><p class="mix" style="display:block">이송 중 ' + net.transferring + '건<br>오늘 의뢰 ' + net.createdToday + '건</p></a>' +
      '</div><p class="t-meta" style="margin-top:12px">공공자료 ' + A.hm(A.sync().at) + ' 갱신 · 산모병상은 병원 직접 입력</p></section>' +
      '<section class="sec"><div class="sec-head"><h2 class="t-section" data-m="section-title">바로 가기</h2></div><div class="grid4">' +
      [['#/referral/new', 'paper-plane', '의뢰하기'], ['#/beds/input', 'bed', '병상 입력'], ['#/referrals?box=recv&chip=done', 'file-medical', '평가결과지'], ['#/settings/alerts', 'settings', '알림 설정']].map(function (g) {
        return '<a href="' + g[0] + '"><span class="tile">' + ic(g[1]) + '</span>' + g[2] + '</a>';
      }).join('') + '</div></section><div class="spacer"></div></div>' };
  }

  /* ---------- 화면: 병상 ---------- */
  function beds(q) {
    if (q.t && BT[q.t]) ui.bedType = q.t;
    var t = ui.bedType;
    var list = A.hospitals().filter(function (h) {
      if (ui.kind !== 'all' && h.kind !== ui.kind) return false;
      if (ui.st.length && ui.st.indexOf(A.bedStatus(h.id, t)) < 0) return false;
      return true;
    });
    list.sort(ui.sort === 'dist' ? function (a, b) { return A.distance(myH(), a.id) - A.distance(myH(), b.id); } : function (a, b) { return A.free(b.id, t) - A.free(a.id, t) || A.distance(myH(), a.id) - A.distance(myH(), b.id); });
    var s = A.sync();
    var chip = function (k, label) { var on = ui.st.indexOf(k) >= 0; return '<button type="button" class="chip" data-act="st" data-k="' + k + '" aria-pressed="' + on + '"' + (k === 'full' ? ' data-m="filter-full"' : '') + '><span class="chip-face" data-m="chip">' + label + '</span></button>'; };
    return { tab: 'beds', html: '<div class="view" data-screen="beds">' +
      '<div class="list-head"><div class="title-row">' +
      '<button type="button" class="dd" data-act="pick-type" aria-haspopup="dialog" aria-label="병상 종류: ' + BT[t].name + '">' + ic('bed') + '<span class="t-page" data-m="page-title">' + BT[t].name + '</span>' + ic('angle-small-down') + '</button>' +
      '<button type="button" class="dd" data-act="pick-sort" aria-haspopup="dialog"><span class="t-page-sub">' + (ui.sort === 'dist' ? '거리순' : '빈 병상 많은 순') + '</span>' + ic('angle-small-down') + '</button></div>' +
      '<div class="chips" role="group" aria-label="상태로 거르기">' + chip('ok', '여유') + chip('busy', '혼잡') + chip('full', '포화') +
      '<button type="button" class="chip" data-act="pick-kind" aria-haspopup="dialog"' + (ui.kind !== 'all' ? ' aria-pressed="true"' : '') + '><span class="chip-face" data-m="chip">' + (ui.kind === 'all' ? '병원 종류' : ui.kind) + ' ' + ic('angle-small-down') + '</span></button></div></div>' +
      (s.ok ? '<div class="sync" data-m="sync"><span class="sync-ic">' + ic('refresh') + '</span><div class="sync-txt"><p>국립중앙의료원 API · 5분 주기</p><p>' + A.hm(s.at) + ' 갱신 · 다음 ' + A.hm(s.next) + '</p></div><button type="button" class="bs" data-act="sync">지금 갱신</button></div>'
        : '<div class="sync sync-err" data-m="sync" role="alert"><span class="sync-ic">' + ic('info') + '</span><div class="sync-txt"><p>공공자료를 불러오지 못했어요</p><p>' + A.hm(s.at) + ' 자료 표시 중</p></div><button type="button" class="bs" data-act="sync-retry">다시 시도</button></div>') +
      (list.length ? '<div class="rows">' + list.map(function (h) { return '<a class="row" data-m="row" href="#/hospital/' + h.id + '">' + hospRowInner(h, t) + '</a>'; }).join('') + '</div>'
        : '<div class="empty"><p>조건에 맞는 병원이 없어요</p><button type="button" class="bs" data-act="clear-filter">조건 지우기</button></div>') +
      '</div>' };
  }

  /* ---------- 화면: 병원 상세 ---------- */
  function hospitalView(id) {
    var H = A.hospital(id); if (!H) return notFound();
    var mine = id === myH();
    var talk = A.referrals().filter(function (r) { return mine ? r.to === id : (r.from === myH() && r.to === id) || (r.to === myH() && r.from === id); }).sort(function (a, b) { return b.events[0].at - a.events[0].at; }).slice(0, 3);
    var can = [];
    var nb = A.bed(id, 'nicu'), mb = A.bed(id, 'maternal'), db = A.bed(id, 'delivery');
    if (nb.total) can.push('신생아 — ' + (H.kind === '대학병원' ? '재태 24주 이상, 기관 삽관 가능' : '재태 32주 이상, 산소 투여·CPAP'));
    if (mb.total) can.push('고위험 산모 — ' + (H.kind === '대학병원' ? '조기진통·중증 전자간증·전치태반 출혈' : '조기진통·임신중독증'));
    if (db.total) can.push('분만 — 분만 진행 산모(분만실 ' + db.total + '실)');
    var t = ui.bedType; var s = A.bedStatus(id, t);
    return { back: '#/beds', html: '<div class="view" data-screen="hospital">' +
      (H.img ? '<img class="hero" data-m="hero" src="assets/img/' + H.img + '.webp" alt="' + esc(H.name) + ' 사진" width="430" height="242">' : '<div class="hero" data-m="hero" role="img" aria-label="사진 등록 전" style="display:flex;align-items:center;justify-content:center;color:var(--text-sub)">' + ic('hospital') + '</div>') +
      '<div class="detail-head"><h1 class="t-detail" data-m="detail-name">' + esc(H.name) + '</h1><p class="t-sub">' + H.kind + '<span class="sep">·</span>' + H.link + (mine ? '<span class="sep">·</span>우리 병원' : '') + '</p></div>' +
      '<hr class="divider" style="margin:0 20px">' +
      '<ul class="info"><li>' + ic('phone-call') + '<span>' + H.phone + '</span></li>' +
      '<li>' + ic('clock') + '<span>' + stWord(s) + '<span class="sep">·</span>' + BT[t].name + (s === 'none' ? ' 병상 없음' : ' 빈 ' + A.free(id, t) + ' / 총 ' + A.bed(id, t).total) + '</span></li>' +
      '<li>' + ic('marker') + '<span>' + (mine ? '<b>우리 병원</b>' : '<b>' + A.distance(myH(), id).toFixed(1) + 'km</b>') + '<span class="sep">·</span>' + esc(H.addr) + '</span></li></ul>' +
      '<div class="gchips">' + A.BED_TYPES.map(function (bt) { var b = A.bed(id, bt.id); return '<span class="chip-gray">' + bt.name + ' ' + (b.total ? b.total + '병상' : '없음') + '</span>'; }).join('') + '</div>' +
      '<section class="sec"><div class="sec-head"><h2 class="t-section" data-m="section-title">병상 현황</h2>' + (mine ? '<a class="bs" href="#/beds/input">병상 입력</a>' : '') + '</div><div class="bed-rows">' +
      A.BED_TYPES.map(function (bt) {
        var b = A.bed(id, bt.id); var st = A.bedStatus(id, bt.id); var th = A.threshold(id, bt.id);
        return '<div class="brow"><div class="row-main"><h3>' + bt.long + '</h3><p class="t-meta">' + srcLine(id, bt.id) + (b.total ? ' · 여유 기준 ' + th.free + '개 이상' : '') + '</p></div><div class="val">' +
          (b.total ? '<p><span class="st st-' + st + '">' + A.BED_WORD[st] + '</span></p><p><b>' + (b.total - b.used) + '</b><span> / ' + b.total + '</span></p>' : '<p><span class="st st-none">없음</span></p>') + '</div></div>';
      }).join('') + '</div></section>' +
      '<section class="sec"><div class="sec-head"><h2 class="t-section">받을 수 있는 환자</h2></div><ul class="ul-dot">' + can.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ul></section>' +
      '<section class="sec"><div class="sec-head"><h2 class="t-section">' + (mine ? '최근 받은 의뢰' : '이 병원과 주고받은 의뢰') + '</h2></div>' +
      (talk.length ? '<div class="mini-rows">' + talk.map(function (r) { return '<a class="mrow" href="#/referral/' + r.id + '"><div class="row-main"><p>' + urg(r) + '<b style="font-weight:600;color:var(--text-title)">' + r.id + '</b></p><p class="t-sub">' + summary(r) + '</p></div>' + refWord(A.statusOf(r)) + '</a>'; }).join('') + '</div>' : '<p class="t-sub">아직 주고받은 의뢰가 없어요</p>') + '</section>' +
      '<div class="spacer"></div>' +
      '<div class="cta"><a class="btn btn-line btn-sq" href="tel:' + H.phone.replace(/-/g, '') + '" aria-label="' + esc(H.name) + '에 전화">' + ic('phone-call') + '</a>' +
      (mine ? '<a class="btn btn-primary" data-m="primary-cta" href="#/beds/input">병상 입력</a>' : '<a class="btn btn-primary" data-m="primary-cta" href="#/referral/new?to=' + id + '">이 병원에 의뢰하기</a>') + '</div>' +
      '</div>' };
  }

  /* ---------- 화면: 병상 입력 ---------- */
  function bedInput() {
    var h = myH(), H = A.hospital(h);
    if (!ui.bedDraft) { ui.bedDraft = {}; A.BED_TYPES.forEach(function (t) { ui.bedDraft[t.id] = A.free(h, t.id); }); }
    var changed = A.BED_TYPES.some(function (t) { return ui.bedDraft[t.id] !== A.free(h, t.id); });
    return { back: '#/hospital/' + h, html: '<div class="view" data-screen="bed-input">' +
      '<div class="home-head"><h1 class="t-page" data-m="page-title">병상 입력</h1><p class="t-sub">' + esc(H.name) + ' · 공공자료에 없는 병상은 여기서 직접 입력합니다</p></div>' +
      '<section class="sec" style="padding-top:24px"><div class="bed-rows">' + A.BED_TYPES.map(function (t) {
        var b = A.bed(h, t.id); var v = ui.bedDraft[t.id]; var st = A.bedStatus(h, t.id, v);
        return '<div class="brow" style="flex-wrap:wrap"><div class="row-main"><h3>' + t.long + '</h3><p class="t-meta">총 ' + b.total + '병상 · ' + srcLine(h, t.id) + '</p>' +
          '<p style="margin-top:4px"><span class="st st-' + st + '" data-m="status">' + A.BED_WORD[st] + '</span><span class="t-meta"> · 여유 ' + A.threshold(h, t.id).free + '개 이상, 포화 ' + A.threshold(h, t.id).full + '개</span></p></div>' +
          '<div class="stepper" role="group" aria-label="' + t.name + ' 빈 병상"><button type="button" data-act="bed-step" data-t="' + t.id + '" data-d="-1" aria-label="' + t.name + ' 빈 병상 1 줄이기"' + (v <= 0 ? ' disabled' : '') + '>' + ic('minus') + '</button><output aria-live="polite">' + v + '</output><button type="button" data-act="bed-step" data-t="' + t.id + '" data-d="1" aria-label="' + t.name + ' 빈 병상 1 늘리기"' + (v >= b.total ? ' disabled' : '') + '>' + ic('plus') + '</button></div></div>';
      }).join('') + '</div>' +
      '<div class="note" style="margin-top:20px">' + ic('info') + '<span>NICU·분만실은 국립중앙의료원 공공자료로 5분마다 갱신됩니다. 직접 입력하면 다음 갱신 전까지 입력한 값이 보입니다.</span></div></section>' +
      '<div class="spacer"></div><div class="cta"><button type="button" class="btn btn-primary" data-m="primary-cta" data-act="bed-save"' + (changed ? '' : ' disabled') + '>저장</button></div></div>' };
  }

  /* ---------- 화면: 의뢰 목록 ---------- */
  function referralsView(q) {
    if (q.box) ui.box = q.box; if (q.chip) ui.chip = q.chip;
    var h = myH();
    var all = A.referrals().filter(function (r) { return ui.box === 'sent' ? r.from === h : r.to === h; }).sort(function (a, b) { return b.events[0].at - a.events[0].at; });
    var C = [['all', '전체'], ['pending', '응답 대기'], ['accepted', '수용'], ['held', '보류'], ['transferring', '이송 중'], ['done', '완료'], ['urgent', '긴급']];
    var match = function (r, k) { return k === 'all' || (k === 'urgent' ? !!r.urgent : A.statusOf(r) === k); };
    var list = all.filter(function (r) { return match(r, ui.chip); });
    var shown = list.slice(0, ui.limit);
    var tb = function (k, label) { var on = ui.box === k; return '<button type="button" class="dd" data-act="box" data-k="' + k + '" aria-pressed="' + on + '"><span class="t-page' + (on ? '' : ' off') + ' box-t"' + (on ? ' data-m="page-title"' : '') + ' data-t="' + label + '">' + label + '</span></button>'; };
    return { tab: 'referrals', html: '<div class="view" data-screen="referrals">' +
      '<div class="list-head"><div class="title-row">' + tb('recv', '받은 의뢰') + tb('sent', '보낸 의뢰') + '</div>' +
      '<div class="chips" role="radiogroup" aria-label="상태로 거르기">' + C.map(function (c) {
        var n = all.filter(function (r) { return match(r, c[0]); }).length; var on = ui.chip === c[0];
        return '<button type="button" class="chip" role="radio" data-act="chip" data-k="' + c[0] + '" aria-checked="' + on + '"><span class="chip-face" data-m="chip">' + c[1] + ' <span class="count">' + n + '</span></span></button>';
      }).join('') + '</div></div>' +
      (shown.length ? '<div class="rows">' + shown.map(function (r) { return refRow(r, ui.box); }).join('') + '</div>' +
        (list.length > shown.length ? '<div class="pad" style="padding-bottom:24px"><button type="button" class="btn btn-line btn-block" data-act="more">더 보기 (' + (list.length - shown.length) + '건)</button></div>' : '')
        : '<div class="empty"><p>조건에 맞는 의뢰가 없어요</p><button type="button" class="bs" data-act="chip" data-k="all">전체 보기</button></div>') +
      '</div>' };
  }

  /* ---------- 오늘 이송 완료(참여 병원 전체) — 홈 카드와 같은 A.doneTodayRefs(null) ---------- */
  function transfersView() {
    var h = myH(), list = A.doneTodayRefs(null), net = A.metrics(null);
    return { back: '#/home', html: '<div class="view" data-screen="transfers"><div class="home-head"><h1 class="t-page" data-m="page-title">오늘 이송 완료</h1><p class="t-sub">참여 병원 전체 · ' + A.md(A.now()) + ' · 완료 <b data-m="transfers-count">' + list.length + '</b>건 (이송 중 ' + net.transferring + '건 · 오늘 의뢰 ' + net.createdToday + '건)</p></div>' +
      (list.length ? '<div class="pad"><div class="mini-rows">' + list.map(function (r) {
        var mine = r.from === h || r.to === h;
        var inner = '<div class="row-main"><p>' + urg(r) + '<b class="t-row" style="font-size:16px;line-height:24px">' + r.id + '</b></p><p class="t-sub">' + summary(r) + '</p><p class="t-sub">' + esc(A.hospital(r.from).name) + ' → ' + esc(A.hospital(r.to).name) + ' · ' + A.hm(A.eventOf(r, 'done').at) + ' 완료</p>' +
          (mine ? '' : '<p class="t-meta">다른 병원 간 이송 · 상세는 두 병원만 열람</p>') + '</div>' + refWord('done');
        return mine ? '<a class="mrow" data-m="transfer-row" href="#/referral/' + r.id + '">' + inner + '</a>' : '<div class="mrow" data-m="transfer-row">' + inner + '</div>';
      }).join('') + '</div></div>' : '<div class="empty"><p>오늘 이송을 마친 의뢰가 없어요</p></div>') + '<div class="spacer"></div></div>' };
  }

  /* ---------- 의뢰 상세(진행 단계 우선) ---------- */
  function stepsOf(r) {
    var ev = function (t) { return A.eventOf(r, t); };
    var c = ev('created'), acc = ev('accepted'), held = ev('held'), st = ev('start'), dn = ev('done'), cx = ev('cancelled'), rr = ev('rereferred');
    var S = [{ k: 'created', label: '의뢰 등록', e: c }];
    if (cx) { if (held) S.push({ k: 'held', label: '보류', e: held }); S.push({ k: 'cancelled', label: '의뢰 취소', e: cx }); return S; }
    if (rr) { S.push({ k: 'held', label: '보류', e: held }); S.push({ k: 'rereferred', label: '재의뢰', e: rr }); return S; }
    if (held) S.push({ k: 'held', label: '보류', e: held }); else S.push({ k: 'accepted', label: '수용', e: acc });
    if (!held) { S.push({ k: 'start', label: '이송 시작', e: st }); S.push({ k: 'done', label: '이송 완료', e: dn }); }
    return S;
  }
  function stepTime(s) { return s.e ? (s.k === 'done' ? '<span data-m="ref-step-done">' + A.when(s.e.at) + '</span>' : A.when(s.e.at)) : '대기'; }
  function whoText(e) { var u = A.user(e.by); var H = A.hospital(A.userHospital(e.by)); return (H ? H.name + ' ' : '') + (u ? u.name : ''); }
  function sentText(e, r) {
    var tgt = A.userHospital(e.by) === r.from ? r.to : r.from;
    if (!e.sent || !e.sent.push) return '';
    return esc(A.hospital(tgt).name) + '에 웹 푸시 ' + e.sent.push + '건' + (e.sent.sms ? ' · 문자 ' + e.sent.sms + '건' : '') + (e.sent.dnd ? ' (방해 금지 시간에도 발송)' : '');
  }
  function actionsOf(r) {
    var h = myH(), s = A.statusOf(r), isTo = r.to === h, ev = (A.get('evaluations', {}) || {})[r.id];
    var P = function (act, label, m) { return '<button type="button" class="btn btn-primary" data-act="' + act + '"' + (m ? ' data-m="' + m + '"' : '') + '>' + label + '</button>'; };
    var L = function (act, label, cls) { return '<button type="button" class="btn ' + (cls || 'btn-line') + '" data-act="' + act + '">' + label + '</button>'; };
    var link = function (href, label, cls, m) { return '<a class="btn ' + cls + '" href="' + href + '"' + (m ? ' data-m="' + m + '"' : '') + '>' + label + '</a>'; };
    if (isTo) {
      if (s === 'pending') return L('hold', '보류') + P('accept', '수용', 'accept');
      if (s === 'accepted') return link('#/print/' + r.id, '인쇄', 'btn-line') + P('start', '이송 시작', 'start-transfer');
      if (s === 'transferring') return link('#/print/' + r.id, '인쇄', 'btn-line') + P('done', '이송 완료', 'complete-transfer');
      if (s === 'done') return link('#/print/' + r.id, '인쇄 미리보기', 'btn-line') + link('#/evaluation/' + r.id, ev ? '평가결과지 보기' : '평가결과지 작성', 'btn-primary', 'eval-cta');
      return link('#/referrals', '의뢰 목록으로', 'btn-line');
    }
    if (s === 'pending') return L('cancel', '의뢰 취소', 'btn-danger') + link('#/print/' + r.id, '인쇄 미리보기', 'btn-line');
    if (s === 'held') return L('cancel', '의뢰 취소', 'btn-danger') + link('#/referral/new?from=' + r.id, '다른 병원에 재의뢰', 'btn-primary', 'rerefer');
    if (s === 'rereferred' && r.rereferredTo) return link('#/referral/' + r.rereferredTo, '재의뢰 건 보기 (' + r.rereferredTo + ')', 'btn-primary');
    if (s === 'done' && ev) return link('#/print/' + r.id, '인쇄 미리보기', 'btn-line') + link('#/evaluation/' + r.id, '평가결과지 보기', 'btn-primary');
    return link('#/print/' + r.id, '인쇄 미리보기', 'btn-line');
  }
  function kvSummary(r) {
    var rows = r.kind === 'neonate'
      ? [['대상', '신생아'], ['재태 주수', r.gaW + '주'], ['출생 체중', num(r.weight) + 'g'], ['아프가 점수', '1분 ' + r.apgar1 + ' · 5분 ' + r.apgar5], ['호흡 보조', r.resp], ['필요 병상', BT[r.bed].name]]
      : [['대상', '산모'], ['임신 주수', r.gaW + '주 ' + r.gaD + '일'], ['주 증상', r.symptom], ['혈압', r.bp + ' mmHg'], ['태아 심박', r.fhr + ' bpm'], ['필요 병상', BT[r.bed].name]];
    if (r.memo) rows.push(['메모', r.memo]);
    return rows;
  }
  function kvList(rows) { return '<dl class="kv">' + rows.map(function (k) { return '<dt>' + k[0] + '</dt><dd>' + esc(k[1]) + '</dd>'; }).join('') + '</dl>'; }
  function regnoBlock(r) {
    if (r.from !== myH()) return '';
    var v = sessionStorage.getItem(A.P + 'regno.' + r.id) || '';
    return '<section class="sec sec-40"><div class="sec-head"><h2 class="t-section">병원 등록번호</h2></div><p class="t-sub" style="margin-bottom:12px">보내는 병원 화면과 인쇄본에만 보이고, 서버에는 저장하지 않아요(이 기기에만 보관).</p>' +
      '<div style="display:flex;gap:8px"><input class="input" id="regno" inputmode="numeric" placeholder="예: 20261228-0412" aria-label="병원 등록번호" value="' + esc(v) + '"><button type="button" class="bs" data-act="regno" style="flex:none">저장</button></div>' +
      (v ? '<p class="t-meta" style="margin-top:8px">이 기기에 저장됨: ' + esc(v) + '</p>' : '') + '</section>';
  }
  function evalBlock(r) {
    var ev = (A.get('evaluations', {}) || {})[r.id];
    if (A.statusOf(r) !== 'done') return '';
    return '<section class="sec sec-40"><div class="sec-head"><h2 class="t-section">평가결과지</h2>' + (ev ? '<a class="bs" href="#/evaluation/' + r.id + '">보기</a>' : '') + '</div>' +
      (ev ? '<p class="t-body"><span class="st st-accepted" data-m="eval-status">작성됨</span><span class="sep">·</span>' + (ev.type === 'neonate' ? '신생아' : '산모') + ' 양식 · ' + esc(whoText(ev)) + ' · ' + A.when(ev.at) + '</p>'
        : '<p class="t-sub">' + (r.to === myH() ? '이송 완료 후 받는 병원이 작성합니다. 아래 [평가결과지 작성]을 누르세요.' : '받는 병원이 아직 작성하지 않았어요.') + '</p>') + '</section>';
  }
  // 기록 — 단계 변경과 알림 발송을 한 줄기로(최근 순)
  var EV_LABEL = { created: '의뢰 등록', accepted: '수용', held: '보류', start: '이송 시작', done: '이송 완료', cancelled: '의뢰 취소', rereferred: '다른 병원에 재의뢰' };
  function timeline(r) {
    var feed = r.events.map(function (e) { return { at: e.at, h: EV_LABEL[e.type], p: esc(whoText(e)) + (e.reason ? ' · 사유: ' + esc(e.reason) : '') + (sentText(e, r) ? '<br>' + sentText(e, r) : '') }; });
    var ev = (A.get('evaluations', {}) || {})[r.id];
    if (ev) feed.push({ at: ev.at, h: '평가결과지 작성', p: (ev.type === 'neonate' ? '신생아' : '산모') + ' 양식 · ' + esc(whoText(ev)) });
    feed.sort(function (a, b) { return b.at - a.at; });
    return '<section class="sec sec-40"><div class="sec-head"><h2 class="t-section">기록</h2><span class="t-sub">단계 변경·알림 발송 · 최근 순</span></div><ol class="feed">' +
      feed.map(function (f) { return '<li><time>' + A.hm(f.at) + '</time><div><h4>' + f.h + '</h4><p>' + f.p + '</p></div></li>'; }).join('') + '</ol></section>';
  }
  // 상태 문장 — 받는 쪽/보낸 쪽 역할에 맞게
  function headline(r, s, isTo) {
    var ev = (A.get('evaluations', {}) || {})[r.id];
    var T = isTo ? {
      pending: '수용 여부를 정해 주세요', accepted: '수용했어요 — 이송을 시작하세요', transferring: '이송 중이에요 — 도착하면 완료를 누르세요',
      done: ev ? '이송 완료 · 평가결과지 작성됨' : '이송 완료 — 평가결과지를 작성하세요', held: '보류했어요 — 보낸 병원이 재의뢰합니다', cancelled: '보낸 병원이 취소한 의뢰예요', rereferred: '보낸 병원이 다른 병원에 재의뢰했어요'
    } : {
      pending: '받는 병원의 응답을 기다리고 있어요', accepted: '받는 병원이 수용했어요', transferring: '받는 병원으로 이송 중이에요',
      done: '이송이 완료됐어요', held: '보류됐어요 — 재의뢰하거나 취소하세요', cancelled: '취소한 의뢰예요', rereferred: '다른 병원에 재의뢰했어요'
    };
    return T[s];
  }
  function referralView(id) {
    var r = A.referral(id); if (!r) return notFound();
    var h = myH();
    if (r.to !== h && r.from !== h) return notFound();
    var s = A.statusOf(r), isTo = r.to === h;
    var S = stepsOf(r); var held = A.eventOf(r, 'held'); var cx = A.eventOf(r, 'cancelled');
    var acts = actionsOf(r);
    var reason = (held ? '<div class="note" style="margin-top:20px">' + ic('info') + '<span>보류 사유: ' + esc(held.reason) + ' · ' + esc(whoText(held)) + '</span></div>' : '') +
      (cx ? '<div class="note" style="margin-top:8px">' + ic('info') + '<span>취소 사유: ' + esc(cx.reason || '보낸 병원 요청') + '</span></div>' : '') +
      (r.rereferredFrom ? '<div class="note" style="margin-top:8px">' + ic('refresh') + '<span><a href="#/referral/' + r.rereferredFrom + '" style="text-decoration:underline">' + r.rereferredFrom + '</a>에서 재의뢰된 건입니다.</span></div>' : '');
    var curIdx = S.filter(function (x) { return x.e; }).length;
    var body = '<div class="detail-head" style="padding-top:24px"><div class="row-tags">' + urg(r) + '<span class="t-sub">' + r.id + ' · ' + (isTo ? '받은 의뢰' : '보낸 의뢰') + '</span></div>' +
      '<h1 class="t-detail" data-m="detail-name">' + headline(r, s, isTo) + '</h1><p class="t-sub">상태 ' + refWord(s, true) + '<span class="sep">·</span>' + A.when(r.events[r.events.length - 1].at) + '</p></div>' +
      '<div class="pad"><ol class="hstep" aria-label="진행 단계">' + S.map(function (x, i) { return '<li class="' + (x.e ? 'on' : i === curIdx ? 'now' : '') + '"' + (i === curIdx ? ' aria-current="step"' : '') + '><span class="dotc">' + (x.e ? '✓' : i + 1) + '</span><b>' + x.label + '</b><span>' + stepTime(x) + '</span></li>'; }).join('') + '</ol>' + reason + '</div>' +
      '<section class="sec sec-40"><div class="sec-head"><h2 class="t-section" data-m="section-title">보낸 병원 → 받는 병원</h2><span class="t-sub">' + A.distance(r.from, r.to).toFixed(1) + 'km</span></div><div class="hosp-pair">' +
      [r.from, r.to].map(function (hid, i) { var H = A.hospital(hid); return '<a class="row" href="#/hospital/' + hid + '"><div class="row-main"><p class="t-meta">' + (i ? '받는 병원' : '보낸 병원') + (hid === h ? ' · 우리 병원' : '') + '</p><h3 class="row-title">' + esc(H.name) + '</h3><p class="row-line">' + BT[r.bed].name + ' 빈 <b>' + A.free(hid, r.bed) + '</b> / 총 ' + A.bed(hid, r.bed).total + '<span class="sep">·</span>' + stWord(A.bedStatus(hid, r.bed)).replace(' data-m="status"', '') + '</p></div>' + bundle(hid, r.bed, true) + '</a>'; }).join('') + '</div></section>' +
      '<section class="sec sec-40"><div class="sec-head"><h2 class="t-section">환자 요약</h2><span class="t-sub">이름 없음 · 의뢰 번호로 식별</span></div>' + kvList(kvSummary(r)) + '</section>' +
      evalBlock(r) + timeline(r) + regnoBlock(r);
    return { back: '#/referrals', html: '<div class="view" data-screen="referral">' + body + '<div class="spacer"></div><div class="cta">' + acts + '</div></div>' };
  }

  /* ---------- 의뢰 등록(가까운 빈 병상 병원 자동 추천) ---------- */
  var SYMPTOMS = ['조기진통', '조기양막파수', '전치태반 출혈', '중증 전자간증', '임신중독증', '분만 진행'];
  var RESP = ['없음', '산소 투여', 'CPAP', '기관 삽관'];
  var FIELD_NAME = { gaW: '주수', weight: '출생 체중', resp: '호흡 보조', symptom: '주 증상', to: '받는 병원' };
  function newDraft(q) {
    var d = { kind: 'neonate', urgent: false, gaW: '', gaD: 0, weight: '', apgar1: '', apgar5: '', resp: '', symptom: '', bp: '', fhr: '', bed: 'nicu', to: q.to || '', memo: '', errors: {} };
    if (q.from) {
      var o = A.referral(q.from);
      if (o) { ['kind', 'urgent', 'gaW', 'gaD', 'weight', 'apgar1', 'apgar5', 'resp', 'symptom', 'bp', 'fhr', 'bed', 'memo'].forEach(function (k) { if (o[k] !== undefined) d[k] = o[k]; }); d.rereferredFrom = o.id; d.exclude = o.to; d.to = ''; }
    }
    return d;
  }
  function validate(d) {
    var e = {};
    if (!d.gaW) e.gaW = '주수를 고르세요';
    if (d.kind === 'neonate') {
      var w = Number(d.weight);
      if (!d.weight) e.weight = '출생 체중을 입력하세요';
      else if (!(w >= 300 && w <= 5500)) e.weight = '300~5,500g 사이로 입력하세요';
      if (!d.resp) e.resp = '호흡 보조를 고르세요';
    } else if (!d.symptom) e.symptom = '주 증상을 고르세요';
    if (!d.to) e.to = '받는 병원을 고르세요';
    return e;
  }
  var REQ = '<span class="req" aria-hidden="true">*</span><span class="sr">(필수)</span>';
  function fieldWrap(key, inner, d) { return '<div class="field' + (d.errors[key] ? ' has-err' : '') + '" data-f="' + key + '">' + inner + '<p class="err" id="err-' + key + '" role="alert">' + (d.errors[key] || '') + '</p></div>'; }
  function opts(from, to, sel, suf) { var s = '<option value="">선택</option>'; for (var i = from; i <= to; i++) s += '<option value="' + i + '"' + (String(sel) === String(i) ? ' selected' : '') + '>' + i + (suf || '') + '</option>'; return s; }
  function chipSet(key, list, val) { return '<div class="chips wrap-chips" role="radiogroup">' + list.map(function (x) { return '<button type="button" class="chip" role="radio" data-act="d-set" data-k="' + key + '" data-v="' + esc(x) + '" aria-checked="' + (val === x) + '"><span class="chip-face">' + esc(x) + '</span></button>'; }).join('') + '</div>'; }
  function patientFields(d) {
    var f = fieldWrap('kind', '<span class="label">대상' + REQ + '</span><div class="seg" role="radiogroup" aria-label="대상">' + [['maternal', '산모'], ['neonate', '신생아']].map(function (k) { return '<button type="button" class="seg-btn" role="radio" data-act="d-kind" data-v="' + k[0] + '" aria-checked="' + (d.kind === k[0]) + '">' + k[1] + '</button>'; }).join('') + '</div>', d);
    if (d.kind === 'neonate') {
      f += fieldWrap('gaW', '<label class="label" for="f-gaW">재태 주수' + REQ + '</label><select class="select" id="f-gaW" data-d="gaW">' + opts(22, 42, d.gaW, '주') + '</select>', d);
      f += fieldWrap('weight', '<label class="label" for="f-weight">출생 체중' + REQ + '</label><span class="unit"><input class="input tnum" id="f-weight" data-d="weight" inputmode="numeric" placeholder="예: 1380" value="' + esc(d.weight) + '"><span>g</span></span>', d);
      f += '<div class="field"><span class="label">아프가 점수 <span class="opt">(선택)</span></span><div class="row2"><select class="select" data-d="apgar1" aria-label="아프가 1분">' + opts(0, 10, d.apgar1, '점 (1분)') + '</select><select class="select" data-d="apgar5" aria-label="아프가 5분">' + opts(0, 10, d.apgar5, '점 (5분)') + '</select></div></div>';
      f += fieldWrap('resp', '<span class="label">호흡 보조' + REQ + '</span>' + chipSet('resp', RESP, d.resp), d);
    } else {
      f += fieldWrap('gaW', '<span class="label">임신 주수' + REQ + '</span><div class="row2"><select class="select" id="f-gaW" data-d="gaW" aria-label="임신 주">' + opts(20, 42, d.gaW, '주') + '</select><select class="select" data-d="gaD" aria-label="임신 일">' + opts(0, 6, d.gaD, '일').replace('<option value="">선택</option>', '') + '</select></div>', d);
      f += fieldWrap('symptom', '<span class="label">주 증상' + REQ + '</span>' + chipSet('symptom', SYMPTOMS, d.symptom), d);
      f += '<div class="row2"><div class="field"><label class="label" for="f-bp">혈압 <span class="opt">(선택)</span></label><span class="unit"><input class="input tnum" id="f-bp" data-d="bp" placeholder="150/95" value="' + esc(d.bp) + '"><span>mmHg</span></span></div><div class="field"><label class="label" for="f-fhr">태아 심박 <span class="opt">(선택)</span></label><span class="unit"><input class="input tnum" id="f-fhr" data-d="fhr" inputmode="numeric" placeholder="140" value="' + esc(d.fhr) + '"><span>bpm</span></span></div></div>';
    }
    return f;
  }
  function urgentRow(d) {
    return '<div class="urgent-box' + (d.urgent ? ' on' : '') + '"><div class="sw-row"><div class="row-main"><h3>' + (d.urgent ? '<span class="urgent">긴급 의뢰 켜짐</span>' : '긴급 의뢰') + '</h3><p>' + (d.urgent ? '보내는 즉시 웹 푸시와 문자로 함께, 방해 금지 시간에도 알립니다' : '켜면 받는 병원에 웹 푸시와 문자로 함께, 방해 금지 시간에도 알립니다') + '</p></div>' +
      '<button type="button" class="switch switch-urgent" role="switch" aria-checked="' + d.urgent + '" aria-label="긴급 의뢰" data-act="d-urgent"><i></i></button></div></div>';
  }
  function bedField(d) { return '<div class="field"><span class="label">필요 병상' + REQ + '</span><div class="chips wrap-chips" role="radiogroup">' + A.BED_TYPES.map(function (t) { return '<button type="button" class="chip" role="radio" data-act="d-set" data-k="bed" data-v="' + t.id + '" aria-checked="' + (d.bed === t.id) + '"><span class="chip-face">' + t.name + '</span></button>'; }).join('') + '</div></div>'; }
  function candidates(d) {
    return A.hospitals().filter(function (h) { return h.id !== myH() && h.id !== d.exclude; }).sort(function (a, b) { return A.distance(myH(), a.id) - A.distance(myH(), b.id); });
  }
  // [변경] 시트의 짧은 행: 이름 · 상태 · 빈 병상 · 거리. 빈 병상 0·운영 안 함은 고를 수 없음
  function pickRow(h, d) {
    var b = A.bed(h.id, d.bed), f = A.free(h.id, d.bed), s = A.bedStatus(h.id, d.bed), dis = f <= 0;
    return '<button type="button" class="pick-mini" role="radio" data-act="d-to" data-v="' + h.id + '" aria-checked="' + (d.to === h.id) + '"' + (dis ? ' aria-disabled="true"' : '') + '><span class="radio" aria-hidden="true"></span><span class="row-main"><b>' + esc(h.name) + '</b><span class="t-sub">' +
      (dis ? (b.total ? '빈 병상 없음' : BT[d.bed].name + ' 운영 안 함') + ' · 고를 수 없음' : '<span class="st st-' + s + '">' + A.BED_WORD[s] + '</span> · ' + BT[d.bed].name + ' 빈 ' + f) + '</span></span><span class="km">' + A.distance(myH(), h.id).toFixed(1) + 'km</span></button>';
  }
  function memoField(d) { return '<div class="field"><label class="label" for="f-memo">메모 <span class="opt">(선택 · 환자 이름은 적지 마세요)</span></label><textarea class="textarea" id="f-memo" data-d="memo" placeholder="예: 출생 후 호흡곤란, CPAP 적용 중">' + esc(d.memo) + '</textarea></div>'; }
  function sendHint(d) {
    var e = validate(d); var miss = Object.keys(e).map(function (k) { return FIELD_NAME[k]; });
    if (miss.length) return '<span class="miss">필수 ' + miss.length + '개 남음</span> · ' + miss.join(', ');
    var n = A.users().filter(function (u) { return u.hospital === d.to && u.status === 'approved'; }).length;
    return esc(A.hospital(d.to).name) + '에 웹 푸시 ' + n + '건' + (d.urgent ? ' · 문자 ' + n + '건(방해 금지 무시)' : '') + ' 발송';
  }
  function updateHint() { var el = document.getElementById('cta-hint'); if (el && ui.draft) el.innerHTML = sendHint(ui.draft); }
  function referralNew(q) {
    var key = JSON.stringify(q);
    if (!ui.draft || ui.draftKey !== key) { ui.draft = newDraft(q); ui.draftKey = key; }
    var d = ui.draft;
    if (!d.to) { var c = candidates(d).filter(function (h) { return A.free(h.id, d.bed) > 0; })[0]; if (c) d.to = c.id; }
    var H = d.to && A.hospital(d.to);
    var title = d.rereferredFrom ? d.rereferredFrom + ' 재의뢰' : '의뢰 등록';
    var html = '<div class="home-head"><h1 class="t-page" data-m="page-title">' + title + '</h1><p class="t-sub">환자 이름 없이 이송 판단에 필요한 요약만 보냅니다 · <span class="req" aria-hidden="true">*</span> 필수</p></div>' +
      '<div class="form">' + urgentRow(d) +
      '<div class="group"><h2 class="t-section">환자 요약</h2>' + patientFields(d) + bedField(d) + '</div>' +
      '<div class="group"><h2 class="t-section">받는 병원' + REQ + '</h2><p class="t-sub group-sub">' + BT[d.bed].name + ' 빈 병상이 있는 가장 가까운 병원을 골라 두었어요</p>' +
      fieldWrap('to', H ? '<div class="pick-card"><div class="row-main"><h3 class="row-title">' + esc(H.name) + '</h3><p class="row-line">' + stWord(A.bedStatus(H.id, d.bed)) + '<span class="sep">·</span>' + BT[d.bed].name + ' 빈 <b>' + A.free(H.id, d.bed) + '</b><span class="sep">·</span>' + distText(H.id) + '</p></div><button type="button" class="bs" data-act="pick-hosp">변경</button></div>' : '<button type="button" class="btn btn-line btn-block" data-act="pick-hosp">받는 병원 고르기</button>', d) + '</div>' +
      '<div class="group"><h2 class="t-section">메모</h2>' + memoField(d) + '</div></div><div class="spacer"></div>' +
      '<div class="cta cta-wrap"><p class="cta-hint" id="cta-hint" aria-live="polite">' + sendHint(d) + '</p><button type="button" class="btn ' + (d.urgent ? 'btn-urgent' : 'btn-primary') + '" data-m="primary-cta" data-act="send">' + (d.urgent ? '긴급 의뢰 보내기' : '의뢰 보내기') + '</button></div>';
    return { back: d.rereferredFrom ? '#/referral/' + d.rereferredFrom : '#/home', html: '<div class="view" data-screen="referral-new">' + html + '</div>' };
  }

  /* ---------- 평가결과지 ---------- */
  function evaluation(id) {
    var r = A.referral(id); if (!r) return notFound();
    var saved = (A.get('evaluations', {}) || {})[id];
    if (!ui.evDraft || ui.evDraft.id !== id) {
      ui.evDraft = saved ? JSON.parse(JSON.stringify(saved)) : { id: id, type: r.kind, f: r.kind === 'neonate'
        ? { gaW: r.gaW, weight: r.weight, apgar1: r.apgar1, apgar5: r.apgar5, resp: r.resp, temp: '36.5', note: '' }
        : { gaW: r.gaW, gaD: r.gaD, bp: r.bp, protein: '음성', bleeding: '없음', contraction: '', fhr: r.fhr, note: '' } };
    }
    var e = ui.evDraft; var f = e.f;
    var inp = function (k, label, unit, ph) { return '<div class="field"><label class="label" for="e-' + k + '">' + label + '</label><span class="unit"><input class="input tnum" id="e-' + k + '" data-e="' + k + '" value="' + esc(f[k] == null ? '' : f[k]) + '"' + (ph ? ' placeholder="' + ph + '"' : '') + '><span>' + (unit || '') + '</span></span></div>'; };
    var pick = function (k, label, list) { return '<div class="field"><span class="label">' + label + '</span><div class="chips wrap-chips" role="radiogroup">' + list.map(function (x) { return '<button type="button" class="chip" role="radio" data-act="e-set" data-k="' + k + '" data-v="' + x + '" aria-checked="' + (f[k] === x) + '"><span class="chip-face">' + x + '</span></button>'; }).join('') + '</div></div>'; };
    var body = e.type === 'neonate'
      ? inp('gaW', '재태 주수', '주') + inp('weight', '출생 체중', 'g') + '<div class="row2">' + inp('apgar1', '아프가 1분', '점') + inp('apgar5', '아프가 5분', '점') + '</div>' + pick('resp', '호흡 보조', RESP) + inp('temp', '도착 시 체온', '℃')
      : '<div class="row2">' + inp('gaW', '임신 주', '주') + inp('gaD', '임신 일', '일') + '</div>' + inp('bp', '혈압', 'mmHg') + pick('protein', '단백뇨', ['음성', '1+', '2+', '3+']) + pick('bleeding', '질 출혈', ['없음', '소량', '다량']) + inp('contraction', '자궁 수축', '회/10분', '예: 3') + inp('fhr', '태아 심박', 'bpm');
    body += '<div class="field"><label class="label" for="e-note">처치·소견</label><textarea class="textarea" id="e-note" data-e="note" placeholder="도착 후 처치와 소견">' + esc(f.note || '') + '</textarea></div>';
    var readonly = r.to !== myH();
    return { back: '#/referral/' + id, html: '<div class="view" data-screen="evaluation">' +
      '<div class="home-head"><h1 class="t-page" data-m="page-title">평가결과지</h1><p class="t-sub">' + r.id + ' · ' + summary(r) + (saved ? ' · 작성됨 ' + A.when(saved.at) : '') + '</p></div>' +
      '<div class="form"><div class="field"><span class="label">양식</span><div class="seg" role="radiogroup" aria-label="양식">' + [['maternal', '산모(고위험 임산부)'], ['neonate', '신생아']].map(function (k) { return '<button type="button" class="seg-btn" role="radio" data-act="e-type" data-v="' + k[0] + '" aria-checked="' + (e.type === k[0]) + '"' + (readonly ? ' disabled' : '') + '>' + k[1] + '</button>'; }).join('') + '</div></div>' +
      '<fieldset style="border:0;margin:20px 0 0;padding:0"' + (readonly ? ' disabled' : '') + '>' + body + '</fieldset></div><div class="spacer"></div>' +
      '<div class="cta"><a class="btn btn-line" href="#/print/' + id + '">인쇄 미리보기</a>' + (readonly ? '' : '<button type="button" class="btn btn-primary" data-m="primary-cta" data-act="e-save">저장</button>') + '</div></div>' };
  }

  /* ---------- 인쇄 미리보기 ---------- */
  function printView(id) {
    var r = A.referral(id); if (!r) return notFound();
    var ev = (A.get('evaluations', {}) || {})[id];
    var reg = r.from === myH() ? sessionStorage.getItem(A.P + 'regno.' + id) : null;
    var rows = kvSummary(r);
    var EV = ev ? Object.keys(ev.f).filter(function (k) { return ev.f[k] !== '' && ev.f[k] != null; }).map(function (k) { return [{ gaW: '주수', gaD: '일', weight: '출생 체중(g)', apgar1: '아프가 1분', apgar5: '아프가 5분', resp: '호흡 보조', temp: '체온(℃)', bp: '혈압', protein: '단백뇨', bleeding: '질 출혈', contraction: '자궁 수축', fhr: '태아 심박', note: '처치·소견' }[k], ev.f[k]]; }) : [];
    return { back: '#/referral/' + id, html: '<div class="view" data-screen="print">' +
      '<div class="home-head"><h1 class="t-page" data-m="page-title">인쇄 미리보기</h1><p class="t-sub">' + (reg ? '보내는 병원 인쇄본 — 등록번호 포함' : '등록번호는 보내는 병원 인쇄본에만 들어갑니다') + '</p></div>' +
      '<article class="paper"><h1>환자 의뢰서</h1><dl class="kv"><dt>의뢰 번호</dt><dd>' + r.id + (r.urgent ? ' (긴급)' : '') + '</dd><dt>보낸 병원</dt><dd>' + esc(A.hospital(r.from).name) + '</dd><dt>받는 병원</dt><dd>' + esc(A.hospital(r.to).name) + '</dd><dt>상태</dt><dd>' + A.STATUS_WORD[A.statusOf(r)] + '</dd>' +
      (reg ? '<dt>병원 등록번호</dt><dd>' + esc(reg) + '</dd>' : '') + rows.map(function (k) { return '<dt>' + k[0] + '</dt><dd>' + esc(k[1]) + '</dd>'; }).join('') + '</dl>' +
      (ev ? '<h2>평가결과지 · ' + (ev.type === 'neonate' ? '신생아' : '산모') + '</h2><dl class="kv">' + EV.map(function (k) { return '<dt>' + k[0] + '</dt><dd>' + esc(k[1]) + '</dd>'; }).join('') + '</dl>' : '') +
      '<p class="t-meta" style="margin-top:20px">출력 ' + A.md(A.now()) + ' ' + A.hm(A.now()) + ' · ' + esc(A.user(me()).name) + ' · 환자 이름 없음</p></article>' +
      '<div class="spacer"></div><div class="cta"><button type="button" class="btn btn-primary" data-m="primary-cta" data-act="print">인쇄</button></div></div>' };
  }

  /* ---------- 알림함·설정 ---------- */
  var AL_IC = { created: 'paper-plane', accepted: 'check', held: 'clock', start: 'ambulance', done: 'check', cancelled: 'cross-small', rereferred: 'refresh' };
  function alerts() {
    var L = A.alertsFor(myH()); var unread = L.filter(function (a) { return !a.read; });
    var today = L.filter(function (a) { return A.isToday(a.at); }), prev = L.filter(function (a) { return !A.isToday(a.at); });
    var row = function (a) {
      var r = A.referral(a.ref);
      return '<a class="alert-row' + (a.read ? '' : ' unread') + (a.urgent ? ' urg' : '') + '" href="#/referral/' + a.ref + '" data-key="' + a.key + '"><span class="alert-ic">' + ic(a.urgent ? 'ambulance' : AL_IC[a.type]) + '</span><div class="row-main"><h3>' + esc(a.title) + '</h3><p>' + a.ref + ' · ' + summary(r) + (a.reason ? ' · ' + esc(a.reason) : '') + '</p><p>' + A.when(a.at) + '</p></div>' + (a.read ? '' : '<span class="unread-dot" role="img" aria-label="안 읽음"></span>') + '</a>';
    };
    return { tab: 'alerts', html: '<div class="view" data-screen="alerts">' +
      '<div class="home-head"><div class="sec-head" style="margin:0"><h1 class="t-page" data-m="page-title">알림</h1><a class="bs" href="#/settings/alerts">' + ic('settings') + '알림 설정</a></div>' +
      '<div class="sec-head" style="margin:4px 0 0"><p class="t-sub">안 읽음 <b class="tnum" style="color:var(--text-title)">' + unread.length + '</b>건</p>' + (unread.length ? '<button type="button" class="bs bs-text" data-act="read-all">모두 읽음</button>' : '') + '</div></div>' +
      (L.length ? (today.length ? '<h2 class="sub-head">오늘</h2>' + today.map(row).join('') : '') + (prev.length ? '<h2 class="sub-head">이전</h2>' + prev.map(row).join('') : '') : '<div class="empty">새 알림이 없어요</div>') +
      '<div class="spacer"></div></div>' };
  }
  function times(sel) { var o = ''; for (var i = 0; i < 48; i++) { var v = String(Math.floor(i / 2)).padStart(2, '0') + ':' + (i % 2 ? '30' : '00'); o += '<option value="' + v + '"' + (v === sel ? ' selected' : '') + '>' + v + '</option>'; } return o; }
  function alertSettings() {
    if (!ui.prefs) ui.prefs = JSON.parse(JSON.stringify(A.get('notifyPrefs', {})));
    var p = ui.prefs;
    var sw = function (k, t, s) { return '<div class="sw-row"><div class="row-main"><h3>' + t + '</h3><p>' + s + '</p></div><button type="button" class="switch" role="switch" aria-checked="' + !!p[k] + '" aria-label="' + t + '" data-act="pref" data-k="' + k + '"><i></i></button></div>'; };
    return { back: '#/alerts', html: '<div class="view" data-screen="alert-settings">' +
      '<div class="home-head"><h1 class="t-page" data-m="page-title">알림 설정</h1><p class="t-sub">이 기기 웹 푸시 · 허용됨</p></div>' +
      '<section class="sec" style="padding-top:24px"><div class="sec-head"><h2 class="t-section" data-m="section-title">받을 알림</h2></div>' +
      sw('created', '새 의뢰', '우리 병원으로 온 의뢰') + sw('response', '응답', '보낸 의뢰의 수용·보류') + sw('transfer', '이송 진행', '이송 시작·완료') + sw('beds', '병상 변동', '참여 병원이 포화로 바뀔 때') + sw('notice', '공지', '운영팀 공지') +
      '<div class="sw-row"><div class="row-main"><h3><span class="urgent">긴급 의뢰</span></h3><p>항상 알림 — 방해 금지 시간에도 웹 푸시와 문자로 함께 보냅니다(끌 수 없음)</p></div><button type="button" class="switch" role="switch" aria-checked="true" aria-label="긴급 의뢰 항상 알림(끌 수 없음)" disabled><i></i></button></div></section>' +
      '<section class="sec"><div class="sec-head"><h2 class="t-section">방해 금지 시간</h2></div>' + sw('dnd', '방해 금지', '이 시간에는 긴급 의뢰만 알립니다') +
      '<div class="row2" style="margin-top:12px"><div class="field"><label class="label" for="dnd-s">시작</label><select class="select tnum" id="dnd-s" data-p="dndStart"' + (p.dnd ? '' : ' disabled') + '>' + times(p.dndStart) + '</select></div><div class="field"><label class="label" for="dnd-e">끝</label><select class="select tnum" id="dnd-e" data-p="dndEnd"' + (p.dnd ? '' : ' disabled') + '>' + times(p.dndEnd) + '</select></div></div></section>' +
      '<section class="sec"><div class="sec-head"><h2 class="t-section">이 기기</h2></div><div class="sw-row"><div class="row-main"><h3>시험 알림</h3><p>이 기기로 웹 푸시 1건을 보내 확인합니다</p></div><button type="button" class="bs" data-act="test-push">보내기</button></div></section>' +
      '<div class="spacer"></div><div class="cta"><button type="button" class="btn btn-primary" data-m="primary-cta" data-act="pref-save">저장</button></div></div>' };
  }

  /* ---------- 내 정보·로그인·가입 ---------- */
  function meView() {
    var u = A.user(me()), H = A.hospital(u.hospital);
    var M = [['#/settings/alerts', 'bell', '알림 설정'], ['#/beds/input', 'bed', '병상 입력'], [null, 'mobile-notch', '홈 화면에 추가'], ['#/terms/service', 'document', '이용약관'], ['#/terms/privacy', 'shield-check', '개인정보 처리방침']];
    return { tab: 'me', html: '<div class="view" data-screen="me">' +
      '<div class="me-top"><h1 class="t-page" data-m="page-title"><span data-m="account-name">' + esc(u.name) + '</span> ' + esc(u.job) + '</h1><p class="t-sub">' + esc(H.name) + ' · ' + esc(u.dept) + ' · 카카오 계정 연결됨</p>' +
      '<div class="me-btns"><a class="btn btn-soft btn-block" href="admin.html#/overview">관리자 웹 열기</a></div></div>' +
      '<nav class="menu" aria-label="내 정보 메뉴">' + M.map(function (m) {
        return m[0] ? '<a class="menu-item" data-m="menu-item" href="' + m[0] + '">' + ic(m[1]) + m[2] + ic('angle-small-right').replace('fi ', 'fi chev ') + '</a>'
          : '<button type="button" class="menu-item" data-m="menu-item" data-act="a2hs">' + ic(m[1]) + m[2] + ic('angle-small-right').replace('fi ', 'fi chev ') + '</button>';
      }).join('') + '</nav>' +
      '<div class="me-bottom"><button type="button" class="btn btn-line btn-block" data-m="logout" data-act="logout">로그아웃</button></div>' +
      foot(true) + '</div>' };
  }
  function login() {
    return { bare: true, html: '<div class="view" data-screen="login">' +
      '<img class="login-hero" src="assets/img/login-nicu.webp" alt="신생아 집중치료실 인큐베이터를 살피는 간호사의 손" width="430" height="287">' +
      '<div class="login-body"><p class="logo">아람</p><h1 class="t-detail">산모·신생아 병상 공유와 환자 의뢰</h1><p class="t-sub" style="margin-top:4px">참여 병원 직원만 쓸 수 있어요. 가입 후 소속 병원 관리자가 승인합니다.</p>' +
      '<div class="login-btns"><button type="button" class="btn btn-primary" data-m="kakao-login" data-act="kakao">' + ic('user') + '카카오로 로그인</button><a class="btn btn-soft" href="#/signup">가입 신청</a></div>' +
      '<div class="links"><a href="#/terms/service">이용약관</a><a href="#/terms/privacy">개인정보 처리방침</a></div></div>' + foot(true) + '</div>' };
  }
  function signup() {
    var s = ui.signup || (ui.signup = { hospital: '', job: '', dept: '', who: '', errors: {} });
    var hs = A.hospitals();
    return { bare: false, back: '#/login', html: '<div class="view" data-screen="signup">' +
      '<div class="home-head"><h1 class="t-page" data-m="page-title">가입 신청</h1><p class="t-sub">카카오 계정 확인됨 · 소속 병원 관리자가 승인하면 쓸 수 있어요</p></div>' +
      '<div class="form">' + fieldWrap('hospital', '<label class="label" for="s-h">소속 병원</label><select class="select" id="s-h" data-s="hospital"><option value="">선택</option>' + hs.map(function (h) { return '<option value="' + h.id + '"' + (s.hospital === h.id ? ' selected' : '') + '>' + esc(h.name) + '</option>'; }).join('') + '</select>', s) +
      fieldWrap('job', '<span class="label">직군</span><div class="chips wrap-chips" role="radiogroup">' + ['의사', '간호사', '행정'].map(function (x) { return '<button type="button" class="chip" role="radio" data-act="s-job" data-v="' + x + '" aria-checked="' + (s.job === x) + '"><span class="chip-face">' + x + '</span></button>'; }).join('') + '</div>', s) +
      fieldWrap('dept', '<label class="label" for="s-d">부서</label><input class="input" id="s-d" data-s="dept" placeholder="예: 분만실" value="' + esc(s.dept) + '">', s) +
      fieldWrap('who', '<label class="label" for="s-w">직원 본인 성명</label><input class="input" id="s-w" data-s="who" placeholder="예: 문하은" value="' + esc(s.who) + '">', s) +
      '</div><div class="spacer"></div><div class="cta"><button type="button" class="btn btn-primary" data-m="primary-cta" data-act="s-submit">가입 신청</button></div></div>' };
  }
  function signupDone() {
    var id = A.get('pendingSignup'); var u = id && A.users().filter(function (x) { return x.id === id; })[0];
    if (!u) return login();
    var st = { pending: '승인 대기', approved: '승인됨', rejected: '반려됨' }[u.status];
    return { bare: false, back: '#/login', html: '<div class="view" data-screen="signup-done">' +
      '<div class="home-head"><h1 class="t-page" data-m="page-title">' + st + '</h1><p class="t-sub">' + esc(A.hospital(u.hospital).name) + ' 관리자가 확인하면 웹 푸시로 알려 드려요</p></div>' +
      '<section class="sec" style="padding-top:24px"><dl class="kv"><dt>신청인</dt><dd>' + esc(u.name) + '</dd><dt>소속 병원</dt><dd>' + esc(A.hospital(u.hospital).name) + '</dd><dt>직군·부서</dt><dd>' + esc(u.job) + ' · ' + esc(u.dept) + '</dd><dt>신청 시각</dt><dd>' + A.when(u.applied) + '</dd><dt>상태</dt><dd><span class="st st-' + (u.status === 'approved' ? 'accepted' : u.status === 'rejected' ? 'cancelled' : 'pending') + '">' + st + '</span></dd></dl></section>' +
      '<div class="spacer"></div><div class="cta"><a class="btn btn-line" href="#/login">로그인 화면으로</a></div></div>' };
  }
  function terms(kind) {
    var T = A.get('terms', {})[kind === 'privacy' ? 'privacy' : 'service'];
    return { back: me() ? '#/me' : '#/login', html: '<div class="view" data-screen="terms">' +
      '<div class="home-head"><h1 class="t-page" data-m="page-title">' + T.title + '</h1><p class="t-sub">버전 ' + T.version + ' · 시행 ' + T.effective + '</p></div>' +
      T.body.map(function (b, i) { return '<section class="sec" style="padding-top:' + (i ? 32 : 24) + 'px"><h2 class="t-body" style="font-weight:700;color:var(--text-strong)">' + b[0] + '</h2><p class="t-body" style="margin-top:8px">' + esc(b[1]) + '</p></section>'; }).join('') +
      '<div class="spacer"></div></div>' };
  }
  function notFound() { return { back: '#/home', html: '<div class="view" data-screen="missing"><div class="empty"><p>이 화면은 열 수 없어요</p><a class="bs" href="#/home">홈으로</a></div></div>' }; }

  /* ---------- 라우터 ---------- */
  function route() {
    var raw = location.hash.replace(/^#\/?/, ''); var qi = raw.indexOf('?');
    var path = (qi >= 0 ? raw.slice(0, qi) : raw).split('/').filter(Boolean); var q = {};
    if (qi >= 0) new URLSearchParams(raw.slice(qi + 1)).forEach(function (v, k) { q[k] = v; });
    return { p: path, q: q, key: raw };
  }
  var scroller, viewEl;
  function render(keepScroll) {
    var R = route(), p = R.p, s;
    var open = ['login', 'signup', 'terms'];
    if (!me() && open.indexOf(p[0]) < 0) { location.replace('#/login'); return; }
    if (me() && p[0] === 'login') { location.replace('#/home'); return; }
    var changed = ui.lastRoute !== R.key;
    if (changed) {
      if (p[0] !== 'referral' || p[1] !== 'new') ui.draft = null;
      if (p[0] !== 'beds' || p[1] !== 'input') ui.bedDraft = null;
      if (p[0] !== 'evaluation') ui.evDraft = null;
      if (!(p[0] === 'settings')) ui.prefs = null;
      if (p[0] === 'referrals' && !R.q.chip) { ui.limit = 6; }
    }
    if (changed && p[0] === 'referral' && p[1] !== 'new' && A.referral(p[1]) && me()) {
      A.logAccess(me(), p[1], '상세 열람');
      A.markRead(A.alertsFor(myH()).filter(function (a) { return a.ref === p[1]; }).map(function (a) { return a.key; }));
    }
    switch (p[0]) {
      case 'home': case undefined: s = home(); break;
      case 'beds': s = p[1] === 'input' ? bedInput() : beds(R.q); break;
      case 'hospital': s = hospitalView(p[1]); break;
      case 'referrals': s = referralsView(R.q); break;
      case 'transfers': s = transfersView(); break;
      case 'referral': s = p[1] === 'new' ? referralNew(R.q) : referralView(p[1]); break;
      case 'evaluation': s = evaluation(p[1]); break;
      case 'print': s = printView(p[1]); break;
      case 'alerts': s = alerts(); break;
      case 'settings': s = alertSettings(); break;
      case 'me': s = meView(); break;
      case 'login': s = login(); break;
      case 'signup': s = p[1] === 'done' ? signupDone() : signup(); break;
      case 'terms': s = terms(p[1]); break;
      default: s = notFound();
    }
    var top = keepScroll ? (window.innerWidth >= 600 ? scroller.scrollTop : window.scrollY) : 0;
    var TABOF = { home: 'home', transfers: 'home', beds: 'beds', hospital: 'beds', referrals: 'referrals', referral: 'referrals', evaluation: 'referrals', print: 'referrals', alerts: 'alerts', settings: 'alerts', me: 'me', terms: 'me' };
    var tab = me() && !s.bare ? (s.tab || TABOF[p[0]] || 'home') : null;
    scroller.classList.toggle('has-tab', !!tab);
    scroller.innerHTML = (s.bare ? '' : header({ back: s.back })) + '<main id="main">' + s.html + '</main>' + (tab ? tabbar(tab) : '');
    if (!keepScroll || changed) { scroller.scrollTop = 0; window.scrollTo(0, 0); } else { if (window.innerWidth >= 600) scroller.scrollTop = top; else window.scrollTo(0, top); }
    ui.lastRoute = R.key;
    placeReset();
  }
  function rerender() { render(true); }

  /* ---------- 시트·알림 띠 ---------- */
  var layer, toastEl, lastFocus, toastT;
  function sheet(html) {
    lastFocus = document.activeElement;
    layer.innerHTML = '<div class="scrim" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true">' + html + '</div>';
    layer.classList.add('open');
    var f = layer.querySelector('button, a, input, select'); if (f) f.focus();
  }
  function closeSheet() { layer.classList.remove('open'); layer.innerHTML = ''; if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) { /* */ } }
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2000); }
  function optSheet(title, list, cur, act) {
    sheet('<h2>' + title + '</h2><div class="opt-list" role="radiogroup">' + list.map(function (o) { return '<button type="button" class="opt-row" role="radio" data-act="' + act + '" data-v="' + o[0] + '" aria-checked="' + (o[0] === cur) + '">' + o[1] + '<span class="mark"></span></button>'; }).join('') + '</div><div class="sheet-actions one"><button type="button" class="btn btn-line" data-act="close">닫기</button></div>');
  }
  function reasonSheet(title, sub, reasons, act, danger) {
    sheet('<h2>' + title + '</h2><p class="t-sub">' + sub + '</p><div class="opt-list" role="radiogroup">' + reasons.map(function (x, i) { return '<button type="button" class="opt-row" role="radio" data-act="reason" data-v="' + esc(x) + '" aria-checked="' + (i === 0) + '">' + esc(x) + '<span class="mark"></span></button>'; }).join('') + '</div>' +
      '<div class="sheet-actions"><button type="button" class="btn btn-line" data-act="close">닫기</button><button type="button" class="btn ' + (danger ? 'btn-primary' : 'btn-primary') + '" data-act="' + act + '">' + title + '</button></div>');
  }

  /* ---------- 동작 ---------- */
  var ACT = {
    close: closeSheet,
    st: function (b) { var k = b.dataset.k; var i = ui.st.indexOf(k); if (i >= 0) ui.st.splice(i, 1); else ui.st.push(k); rerender(); },
    'clear-filter': function () { ui.st = []; ui.kind = 'all'; rerender(); },
    'pick-type': function () { optSheet('병상 종류', A.BED_TYPES.map(function (t) { return [t.id, t.long]; }), ui.bedType, 'set-type'); },
    'set-type': function (b) { ui.bedType = b.dataset.v; closeSheet(); if (route().q.t) location.hash = '#/beds'; else rerender(); },
    'pick-sort': function () { optSheet('정렬', [['dist', '거리순'], ['free', '빈 병상 많은 순']], ui.sort, 'set-sort'); },
    'set-sort': function (b) { ui.sort = b.dataset.v; closeSheet(); rerender(); },
    'pick-kind': function () { optSheet('병원 종류', [['all', '전체'], ['대학병원', '대학병원'], ['여성병원', '여성병원'], ['산부인과의원', '산부인과의원']], ui.kind, 'set-kind'); },
    'set-kind': function (b) { ui.kind = b.dataset.v; closeSheet(); rerender(); },
    // 샘플: 직전 수동 갱신 뒤 1분 안에 다시 누르면 공공 API 응답 지연으로 실패 → [다시 시도]로 복구
    sync: function () { var last = Number(A.get('syncPress', 0)); if (Date.now() - last < 60000) { A.syncNow(false); toast('공공자료를 불러오지 못했어요'); rerender(); return; } A.set('syncPress', Date.now()); var s = A.syncNow(); toast('공공자료를 새로 받았어요 · ' + A.hm(s.at)); rerender(); },
    'sync-retry': function () { A.set('syncPress', Date.now()); var s = A.syncNow(); toast('다시 받았어요 · ' + A.hm(s.at)); rerender(); },
    box: function (b) { ui.box = b.dataset.k; ui.chip = 'all'; ui.limit = 6; if (route().q.box) location.hash = '#/referrals'; else rerender(); },
    chip: function (b) { ui.chip = b.dataset.k; ui.limit = 6; if (route().q.chip) location.hash = '#/referrals'; else rerender(); },
    more: function () { ui.limit += 6; rerender(); },
    accept: function () { var id = route().p[1]; A.addEvent(id, 'accepted', me()); toast(id + ' 수용 · ' + A.hospital(A.referral(id).from).name + '에 알림을 보냈어요'); rerender(); },
    hold: function () { reasonSheet('보류', '보낸 병원에 사유와 함께 알립니다. 보낸 병원은 다른 병원에 재의뢰할 수 있어요.', ['빈 병상 없음', '담당 의료진 수술 중', '필요 장비 사용 중', '기타 — 전화로 안내'], 'hold-ok'); },
    'hold-ok': function () { var id = route().p[1]; var r = layer.querySelector('[aria-checked=true]'); A.addEvent(id, 'held', me(), { reason: r ? r.dataset.v : '' }); closeSheet(); toast(id + ' 보류 · 보낸 병원에 알렸어요'); rerender(); },
    cancel: function () { reasonSheet('의뢰 취소', '취소하면 되돌릴 수 없어요. 받는 병원에 알림이 갑니다.', ['환자 상태 호전', '자체 처치 가능', '보호자 요청', '기타'], 'cancel-ok', true); },
    'cancel-ok': function () { var id = route().p[1]; var r = layer.querySelector('[aria-checked=true]'); A.addEvent(id, 'cancelled', me(), { reason: r ? r.dataset.v : '' }); closeSheet(); toast(id + ' 의뢰를 취소했어요'); rerender(); },
    reason: function (b) { layer.querySelectorAll('[data-act=reason]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); }); },
    start: function () { var id = route().p[1]; A.addEvent(id, 'start', me()); toast(id + ' 이송을 시작했어요'); rerender(); },
    done: function () { var id = route().p[1]; A.addEvent(id, 'done', me()); toast(id + ' 이송 완료 · 평가결과지를 작성하세요'); rerender(); },
    regno: function () { var id = route().p[1]; var v = $('#regno').value.trim(); if (v) sessionStorage.setItem(A.P + 'regno.' + id, v); else sessionStorage.removeItem(A.P + 'regno.' + id); toast(v ? '등록번호를 이 기기에만 저장했어요' : '등록번호를 지웠어요'); rerender(); },
    print: function () { var id = route().p[1]; A.logAccess(me(), id, '인쇄'); window.print(); toast('인쇄 창을 열었어요'); },
    'bed-step': function (b) { var t = b.dataset.t; var tot = A.bed(myH(), t).total; ui.bedDraft[t] = Math.max(0, Math.min(tot, ui.bedDraft[t] + Number(b.dataset.d))); rerender(); },
    'bed-save': function () { var h = myH(); A.BED_TYPES.forEach(function (t) { if (ui.bedDraft[t.id] !== A.free(h, t.id)) A.setBedFree(h, t.id, ui.bedDraft[t.id], me()); }); ui.bedDraft = null; toast('병상 현황을 저장했어요'); location.hash = '#/hospital/' + h; },
    'read-all': function () { A.markRead(A.alertsFor(myH()).map(function (a) { return a.key; })); toast('모두 읽음으로 표시했어요'); rerender(); },
    pref: function (b) { ui.prefs[b.dataset.k] = !ui.prefs[b.dataset.k]; rerender(); },
    'pref-save': function () { A.set('notifyPrefs', ui.prefs); toast('알림 설정을 저장했어요'); },
    'test-push': function () { toast('시험 알림 1건을 이 기기로 보냈어요'); },
    a2hs: function () {
      sheet('<h2>홈 화면에 추가</h2><p class="t-sub">앱 설치 없이 아이콘으로 바로 열 수 있어요.</p><div style="margin-top:16px"><h3 class="t-body" style="font-weight:600;color:var(--text-title)">iPhone (Safari)</h3><p class="t-sub">아래 공유 단추 → [홈 화면에 추가] → [추가]</p><h3 class="t-body" style="margin-top:16px;font-weight:600;color:var(--text-title)">Android (Chrome)</h3><p class="t-sub">오른쪽 위 ⋮ → [홈 화면에 추가] → [설치]</p><h3 class="t-body" style="margin-top:16px;font-weight:600;color:var(--text-title)">PC (Chrome·Edge)</h3><p class="t-sub">주소창 오른쪽 설치 아이콘 → [설치]</p></div><div class="sheet-actions one"><button type="button" class="btn btn-primary" data-act="close">확인</button></div>');
    },
    logout: function () { A.set('session', { user: null }); toast('로그아웃했어요'); location.hash = '#/login'; },
    kakao: function () { A.set('session', { user: 'u1' }); location.hash = '#/home'; setTimeout(function () { toast('카카오 계정으로 로그인했어요 · ' + A.user('u1').name); }, 50); },
    's-job': function (b) { ui.signup.job = b.dataset.v; delete ui.signup.errors.job; rerender(); },
    's-submit': function () {
      var s = ui.signup, e = {};
      if (!s.hospital) e.hospital = '소속 병원을 고르세요'; if (!s.job) e.job = '직군을 고르세요'; if (!s.dept.trim()) e.dept = '부서를 입력하세요'; if (!s.who.trim()) e.who = '성명을 입력하세요';
      s.errors = e; if (Object.keys(e).length) { rerender(); focusErr(); return; }
      var us = A.users(); var id = 'u' + (us.length + 100);
      us.push({ id: id, name: s.who.trim(), hospital: s.hospital, role: 'staff', job: s.job, dept: s.dept.trim(), status: 'pending', applied: A.tick() });
      A.set('users', us); A.set('pendingSignup', id); ui.signup = null; location.hash = '#/signup/done';
    },
    'd-kind': function (b) { var d = ui.draft; d.kind = b.dataset.v; d.bed = d.kind === 'neonate' ? 'nicu' : (d.symptom === '분만 진행' ? 'delivery' : 'maternal'); d.gaW = ''; d.errors = {}; d.to = ''; rerender(); },
    'd-urgent': function () { ui.draft.urgent = !ui.draft.urgent; rerender(); },
    'd-set': function (b) { var d = ui.draft; d[b.dataset.k] = b.dataset.v; delete d.errors[b.dataset.k]; if (b.dataset.k === 'symptom') d.bed = b.dataset.v === '분만 진행' ? 'delivery' : 'maternal'; if ((b.dataset.k === 'bed' || b.dataset.k === 'symptom') && d.to && A.free(d.to, d.bed) <= 0) d.to = ''; rerender(); },
    'd-to': function (b) { if (b.getAttribute('aria-disabled') === 'true') { toast('이 병원은 ' + BT[ui.draft.bed].name + ' 빈 병상이 없어요'); return; } ui.draft.to = b.dataset.v; delete ui.draft.errors.to; if (layer.classList.contains('open')) closeSheet(); rerender(); },
    'pick-hosp': function () { var d = ui.draft; sheet('<h2>받는 병원 바꾸기</h2><p class="t-sub">' + BT[d.bed].name + ' · 가까운 순 · 빈 병상이 없는 곳은 고를 수 없어요</p><div role="radiogroup" aria-label="받는 병원" style="margin-top:8px">' + candidates(d).map(function (h) { return pickRow(h, d); }).join('') + '</div><div class="sheet-actions one"><button type="button" class="btn btn-line" data-act="close">닫기</button></div>'); },
    send: function () {
      var d = ui.draft; var e = validate(d); d.errors = e;
      if (Object.keys(e).length) { rerender(); focusErr(); return; }
      var data = {}; for (var k in d) data[k] = d[k];
      data.gaW = Number(d.gaW); data.gaD = Number(d.gaD || 0);
      if (d.kind === 'neonate') { data.weight = Number(d.weight); data.apgar1 = d.apgar1 === '' ? '-' : Number(d.apgar1); data.apgar5 = d.apgar5 === '' ? '-' : Number(d.apgar5); ['symptom', 'bp', 'fhr', 'gaD'].forEach(function (x) { delete data[x]; }); data.gaD = 0; }
      else { ['weight', 'apgar1', 'apgar5', 'resp'].forEach(function (x) { delete data[x]; }); data.bp = d.bp || '-'; data.fhr = d.fhr || '-'; }
      delete data.errors; delete data.exclude;
      data.autoReplyAt = Date.now() + 15000;   // 받는 병원 응답(샘플): 15초 뒤 수용
      var r = A.createReferral(data, me()); var ev = r.events[0];
      ui.draft = null;
      toast(r.id + ' 보냄 · 웹 푸시 ' + ev.sent.push + '건' + (ev.sent.sms ? ' · 문자 ' + ev.sent.sms + '건' : ''));
      location.hash = '#/referral/' + r.id;
    },
    'e-type': function (b) { var r = A.referral(ui.evDraft.id); ui.evDraft.type = b.dataset.v; ui.evDraft.f = b.dataset.v === 'neonate' ? { gaW: r.gaW, weight: r.weight || '', apgar1: r.apgar1 || '', apgar5: r.apgar5 || '', resp: r.resp || '', temp: '36.5', note: '' } : { gaW: r.gaW, gaD: r.gaD || 0, bp: r.bp || '', protein: '음성', bleeding: '없음', contraction: '', fhr: r.fhr || '', note: '' }; rerender(); },
    'e-set': function (b) { ui.evDraft.f[b.dataset.k] = b.dataset.v; rerender(); },
    'e-save': function () { var E = A.get('evaluations', {}); var e = ui.evDraft; E[e.id] = { id: e.id, type: e.type, f: e.f, at: A.tick(), by: me() }; A.set('evaluations', E); toast('평가결과지를 저장했어요'); location.hash = '#/referral/' + e.id; }
  };
  function focusErr() { var el = document.querySelector('.has-err'); if (el) { el.scrollIntoView({ block: 'center' }); var f = el.querySelector('input,select,button'); if (f) f.focus({ preventScroll: true }); } }

  /* ---------- 검색 ---------- */
  function searchResults(v) {
    var box = $('#qres'); if (!box) return;
    v = v.trim(); if (!v) { box.hidden = true; box.innerHTML = ''; return; }
    var h = myH(); var V2 = v.toUpperCase();
    var hs = A.hospitals().filter(function (x) { return x.name.indexOf(v) >= 0 || x.kind.indexOf(v) >= 0; }).slice(0, 4);
    var rs = A.refsFor(h).filter(function (r) { return r.id.indexOf(V2) >= 0 || r.id.replace(/-/g, '').indexOf(V2.replace(/-/g, '')) >= 0; }).slice(0, 4);
    box.innerHTML = hs.map(function (x) { return '<a href="#/hospital/' + x.id + '"><b class="t-body" style="font-weight:600;color:var(--text-title)">' + esc(x.name) + '</b><span class="t-sub">' + x.kind + ' · NICU 빈 ' + A.free(x.id, 'nicu') + '</span></a>'; }).join('') +
      rs.map(function (r) { return '<a href="#/referral/' + r.id + '"><b class="t-body" style="font-weight:600;color:var(--text-title)">' + r.id + '</b><span class="t-sub">' + A.STATUS_WORD[A.statusOf(r)] + ' · ' + summary(r) + '</span></a>'; }).join('') ||
      '<p class="t-sub" style="padding:14px 16px">결과가 없어요 · 병원 이름이나 의뢰 번호(예: 1228-07)로 찾으세요</p>';
    box.hidden = false;
  }

  /* ---------- 초기화 버튼 위치(틀 밖 오른쪽 아래 / 좁은 창은 바닥글) ---------- */
  var resetBtn;
  function placeReset() {
    if (!resetBtn) return;
    var slot = document.getElementById('reset-slot');
    if (window.innerWidth >= 760) { resetBtn.classList.remove('inline'); resetBtn.style.display = ''; if (resetBtn.parentNode !== document.body) document.body.appendChild(resetBtn); }
    else if (slot) { resetBtn.classList.add('inline'); resetBtn.style.display = ''; slot.appendChild(resetBtn); }
    else { resetBtn.style.display = 'none'; if (resetBtn.parentNode !== document.body) document.body.appendChild(resetBtn); }
  }
  function fit() {
    var f = document.querySelector('.frame');
    if (window.innerWidth < 600) { f.style.removeProperty('--fh'); f.style.removeProperty('--s'); f.classList.remove('scaled'); return; }
    var avail = window.innerHeight - 32; var fh = Math.min(932, avail); var s = 1;
    if (fh - 20 < 640) { fh = 660; s = avail / 660; }
    f.style.setProperty('--fh', fh + 'px'); f.style.setProperty('--s', s); f.classList.toggle('scaled', s < 1);
  }

  /* ---------- 시작 ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    scroller = $('#scroller'); layer = $('#layer'); toastEl = $('#toast');
    if (window.DemoKit && DemoKit.reset) resetBtn = DemoKit.reset({ onReset: function () { A.resetAll(); location.hash = '#/home'; location.reload(); } });
    fit(); window.addEventListener('resize', function () { fit(); placeReset(); });
    if (!location.hash) location.replace('#/home');
    render(false);
    window.addEventListener('hashchange', function () { closeSheet(); render(false); });
    document.addEventListener('click', function (ev) {
      var a = ev.target.closest('a.alert-row'); if (a) A.markRead([a.dataset.key]);
      var b = ev.target.closest('[data-act]'); if (!b) { if (!ev.target.closest('.search')) searchResults(''); return; }
      if (b.disabled) return;
      var f = ACT[b.dataset.act]; if (f) { ev.preventDefault(); f(b); }
    });
    document.addEventListener('input', function (ev) {
      var t = ev.target;
      if (t.id === 'q') { searchResults(t.value); return; }
      if (t.dataset.d && ui.draft) { ui.draft[t.dataset.d] = t.value; if (ui.draft.errors[t.dataset.d]) { delete ui.draft.errors[t.dataset.d]; var w = t.closest('.field'); if (w) w.classList.remove('has-err'); } updateHint(); }
      if (t.dataset.e && ui.evDraft) ui.evDraft.f[t.dataset.e] = t.value;
      if (t.dataset.p && ui.prefs) ui.prefs[t.dataset.p] = t.value;
      if (t.dataset.s && ui.signup) { ui.signup[t.dataset.s] = t.value; if (ui.signup.errors[t.dataset.s]) { delete ui.signup.errors[t.dataset.s]; var w2 = t.closest('.field'); if (w2) w2.classList.remove('has-err'); } }
    });
    document.addEventListener('change', function (ev) {
      var t = ev.target;
      if (t.dataset.d && ui.draft) { ui.draft[t.dataset.d] = t.value; delete ui.draft.errors[t.dataset.d]; var w = t.closest('.field'); if (w) w.classList.remove('has-err'); updateHint(); }
      if (t.dataset.s && ui.signup) { ui.signup[t.dataset.s] = t.value; delete ui.signup.errors[t.dataset.s]; var w2 = t.closest('.field'); if (w2) w2.classList.remove('has-err'); }
      if (t.dataset.p && ui.prefs) ui.prefs[t.dataset.p] = t.value;
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { if (layer.classList.contains('open')) closeSheet(); searchResults(''); }
      if (ev.key === 'Enter' && ev.target.id === 'q') { var first = $('#qres a'); if (first) { location.hash = first.getAttribute('href'); ev.target.blur(); } }
    });
    window.addEventListener('storage', function () { rerender(); });
    setInterval(autoReply, 3000);
  });

  /* ---------- 받는 병원 응답(샘플) ----------
     이 앱에서 보낸 의뢰는 15초 뒤 받는 병원 직원이 수용한 것으로 기록한다(받는 병원에 승인된 직원이 없으면 응답 없음). */
  function autoReply() {
    if (!me()) return;
    var due = A.referrals().filter(function (r) { return r.autoReplyAt && r.autoReplyAt <= Date.now(); });
    if (!due.length) return;
    var list = A.referrals();
    due.forEach(function (d) {
      var r = list.filter(function (x) { return x.id === d.id; })[0]; delete r.autoReplyAt;
    });
    A.set('referrals', list);
    var shown = [];
    due.forEach(function (d) {
      if (A.statusOf(A.referral(d.id)) !== 'pending') return;
      var staff = A.handlerOf(d.to, d);
      if (!staff) return;
      A.addEvent(d.id, 'accepted', staff.id); shown.push(d);
    });
    if (!shown.length) return;
    toast(shown[0].id + ' · ' + A.hospital(shown[0].to).name + '에서 수용했어요');
    var R = route(); var typing = (R.p[0] === 'referral' && R.p[1] === 'new') || (R.p[0] === 'beds' && R.p[1] === 'input') || R.p[0] === 'evaluation' || R.p[0] === 'settings' || layer.classList.contains('open');
    if (!typing) rerender();
  }
})();
