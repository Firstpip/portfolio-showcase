/* 모음셈 사용자(휴대폰 웹) — index.html. 관리자 화면과 같은 localStorage(moeum.v1)를 쓴다. */
(function () {
  'use strict';
  var M = window.Moeum, UI = window.UI, esc = M.esc, ic = UI.icon;
  var app = document.getElementById('app');
  var S = function () { return M.load(); };
  var me = function () { var s = S().session; return s ? M.user(s.userId) : null; };
  var mine = function () { var u = me(); return S().receipts.filter(function (r) { return u && r.userId === u.id; }); };
  var byPaid = function (a, b) { return a.submittedAt < b.submittedAt ? 1 : -1; };
  var AVATAR = { u01: 'avatar-kim-seoyeon' };
  var avatar = function (u) { return AVATAR[u.id] ? 'assets/img/' + AVATAR[u.id] + '.webp' : ''; };

  /* ---------------- 셸 ---------------- */
  function header() {
    var u = me();
    return '<header class="mh"><button type="button" class="mh-btn" data-testid="nav-open" data-act="drawer" aria-label="메뉴 열기">' + ic('menu-burger') + '</button>' +
      '<span class="menu-anchor"><button type="button" class="mh-acct" data-menu="u-acct" aria-haspopup="menu" aria-expanded="false" aria-controls="u-acct" aria-label="계정 메뉴 — ' + esc(u.name) + '">' + esc(u.name) +
      (avatar(u) ? '<img src="' + avatar(u) + '" alt="">' : '<span class="ginit" style="width:32px;height:32px;border-radius:6px;font-size:13px">' + esc(u.name.slice(0, 1)) + '</span>') + '</button>' +
      '<div class="menu" id="u-acct" role="menu" aria-label="계정 메뉴" style="right:0;top:48px">' +
      '<button type="button" class="mi" role="menuitem" data-act="go" data-to="#/me">' + ic('user') + '내 정보</button>' +
      '<button type="button" class="mi" role="menuitem" data-act="go" data-to="#/privacy">' + ic('lock') + '개인정보 처리방침</button><div class="msep" role="separator"></div>' +
      '<button type="button" class="mi" role="menuitem" data-act="logout">' + ic('sign-out-alt') + '로그아웃</button></div></span></header>';
  }
  function navHtml(cur) {
    var u = me(), g = u && u.groupId ? M.group(u.groupId) : null;
    var item = function (id, href, icon, label) { return '<a class="si" href="' + href + '" data-nav="' + id + '"' + (cur === id ? ' aria-current="page"' : '') + '>' + ic(icon) + '<span class="lbl">' + label + '</span></a>'; };
    return '<div class="drawer-x"><button type="button" class="mh-btn" data-act="drawer-close" aria-label="메뉴 닫기">' + ic('cross') + '</button></div>' +
      '<div class="side-h" style="padding:16px 16px 16px"><div class="si" style="cursor:default"><span class="logo" aria-hidden="true">모</span><span class="lbl">모음셈 · ' + esc(g ? g.name : '그룹 없음') + '</span></div></div>' +
      '<nav class="side-b" aria-label="메뉴"><div class="side-sec">' + item('home', '#/', 'home', '홈') + item('receipts', '#/receipts', 'receipt', '내 증빙') + item('upload', '#/upload', 'camera', '영수증 올리기') + item('group', '#/group', 'users-alt', '그룹 정보') +
      '</div><div class="side-spacer"></div><div class="side-sec">' + item('help', '#/help', 'interrogation', '도움말') + item('to-admin', 'admin.html#/', 'dashboard', '관리자 화면') + '</div></nav>';
  }
  function foot() {
    return '<footer class="foot"><span>시연용 프로토타입 · 샘플 데이터</span><span class="foot-r"><span>아이콘: Uicons by Flaticon</span><a class="link" href="admin.html#/" data-testid="to-admin">관리자</a></span></footer>';
  }
  function shell(cur, inner) {
    return '<div class="app">' + header() + '<main class="mp">' + inner + foot() + '</main></div><div class="drawer" id="drawer"></div>';
  }
  function backLink(href, label) { return '<a class="back" href="' + href + '">' + ic('angle-small-left') + esc(label) + '</a>'; }
  function srcBadge(src) { return src === 'missing' ? UI.badge('yellow', '확인 필요') : src === 'manual' ? UI.badge('zinc', '직접 입력') : '<span class="small muted">자동 인식</span>'; }

  function item(r) {
    var s = M.statusOf(r);
    return '<li><a class="urow" href="#/receipts/' + r.id + '" data-testid="receipt-item" data-merchant="' + esc(r.merchant) + '">' + M.figure(r, { cls: 'rc-sm' }) +
      '<span class="urow-b"><span class="urow-t">' + esc(r.merchant) + '</span><span class="urow-m tnum">' + M.date(r.paidAt) + ' · ' + M.won(r.amount) + '</span><span class="urow-c">' + UI.chip(s) + (r.warnings && r.warnings.length && s !== 'deleted' ? UI.badge('yellow', '경고 ' + r.warnings.length) : '') + '</span></span>' + ic('angle-small-right', 'urow-i') + '</a></li>';
  }

  /* ---------------- 홈 ---------------- */
  function home(q) {
    var u = me(), g = M.group(u.groupId), pid = q.get('p') || 'this';
    var list = mine().filter(function (r) { return !r.deletedAt; });
    var inP = list.filter(function (r) { return pid === 'all' || M.inPeriod(r.paidAt, pid); });
    var cnt = function (s) { return inP.filter(function (r) { return r.status === s; }).length; };
    var sum = inP.reduce(function (a, r) { return a + r.amount; }, 0), apSum = inP.filter(function (r) { return r.status === 'approved'; }).reduce(function (a, r) { return a + r.amount; }, 0);
    var stat = function (l, v, s) { return '<div class="stat"><hr class="divider"><div class="stat-l">' + l + '</div><div class="stat-v">' + v + '</div><div class="stat-s">' + s + '</div></div>'; };
    var h = '<h1 class="h1">내 증빙</h1><p class="text" style="margin-top:4px">' + esc(u.name) + ' · ' + esc(g ? g.name : '그룹 없음') + '</p>' +
      '<a class="btn btn-dark btn-block" href="#/upload" data-testid="upload-open" style="margin-top:24px">' + ic('camera') + '영수증 올리기</a>' +
      '<div class="sec-row" style="margin-top:40px"><h2 class="h2">' + (pid === 'this' ? '이번 달' : pid === 'last' ? '지난달' : '전체 기간') + '</h2><span style="width:164px">' +
      UI.select('aria-label="기간" data-act="qset" data-key="p"', [['this', '이번 달'], ['last', '지난달'], ['all', '전체 기간']], pid) + '</span></div>' +
      '<div class="stats ustats">' +
      stat('제출 금액', M.won(sum), '<span>' + inP.length + '건</span>') +
      stat('승인', cnt('approved') + '건', '<span class="tnum">' + M.won(apSum) + '</span>') +
      stat('검수 대기', cnt('pending') + '건', '<span>관리자 확인 중</span>') +
      stat('보완 요청', cnt('needs-fix') + '건', cnt('needs-fix') ? UI.badge('yellow', '고쳐서 다시 제출') : '<span>없음</span>') + '</div>' +
      '<div class="sec-row" style="margin-top:48px"><h2 class="h2">최근 증빙</h2><a class="link" href="#/receipts" style="font-size:14px">전체 보기</a></div>' +
      (list.length ? '<ul class="ulist" style="margin-top:8px">' + list.sort(byPaid).slice(0, 3).map(item).join('') + '</ul>' : '<div class="empty" style="margin-top:16px"><p class="text">아직 올린 영수증이 없습니다.</p></div>');
    return { nav: 'home', title: '내 증빙', html: h };
  }

  /* ---------------- 내 증빙 목록 ---------------- */
  var UTABS = [['all', '전체'], ['pending', '검수 대기'], ['needs-fix', '보완 요청'], ['approved', '승인'], ['rejected', '반려']];
  function receipts(q) {
    var st = q.get('status') || 'all', term = (q.get('q') || '').trim(), sort = q.get('sort') || 'new', del = q.get('deleted') === '1';
    var all = mine(), base = all.filter(function (r) { return del ? !!r.deletedAt : !r.deletedAt; });
    if (term) base = base.filter(function (r) { return (r.merchant + ' ' + r.items + ' ' + r.id).indexOf(term) >= 0; });
    var cnt = { all: base.length }; UTABS.slice(1).forEach(function (t) { cnt[t[0]] = base.filter(function (r) { return r.status === t[0]; }).length; });
    var list = del ? base : base.filter(function (r) { return st === 'all' || r.status === st; });
    list.sort(sort === 'amount' ? function (a, b) { return b.amount - a.amount; } : byPaid);
    var h = (del ? backLink('#/receipts', '내 증빙 목록') + '<h1 class="h1" style="margin-top:16px">삭제한 증빙</h1><p class="text" style="margin-top:4px">삭제해도 처리 이력은 남습니다. 관리자도 볼 수 있습니다.</p>' : '<h1 class="h1">내 증빙 목록</h1>') +
      '<div class="row" style="margin-top:16px;gap:16px"><span class="input">' + ic('search') + '<input type="search" placeholder="가맹점·품목" aria-label="내 증빙 찾기" data-act="search" data-key="q" value="' + esc(term) + '"></span>' +
      '<span style="flex:0 0 136px">' + UI.select('aria-label="정렬" data-act="qset" data-key="sort"', [['new', '최신순'], ['amount', '금액 큰 순']], sort) + '</span></div>';
    if (!del) h += '<div class="tabs" role="tablist" aria-label="상태" style="margin-top:24px">' + UTABS.map(function (t) {
      return '<button type="button" class="tab" role="tab" aria-selected="' + (st === t[0]) + '" data-act="qset" data-key="status" data-val="' + t[0] + '">' + t[1] + ' <span class="cnt">' + cnt[t[0]] + '</span></button>';
    }).join('') + '</div>';
    if (!list.length) {
      var label = (UTABS.filter(function (t) { return t[0] === st; })[0] || ['', ''])[1];
      h += '<div class="empty" style="margin-top:' + (del ? 24 : 0) + 'px;border-top:0"><p class="text">' + (term ? '「' + esc(term) + '」에 맞는 증빙이 없습니다.' : del ? '삭제한 증빙이 없습니다.' : st === 'all' ? '아직 올린 영수증이 없습니다.' : ({ pending: '검수 대기 중인 증빙이 없습니다.', 'needs-fix': '보완 요청한 증빙이 없습니다.', approved: '승인된 증빙이 없습니다.', rejected: '반려된 증빙이 없습니다.' }[st] || label + ' 증빙이 없습니다.')) + '</p>' +
        (st === 'all' && !del && !term ? '<a class="btn btn-dark" href="#/upload" style="margin-top:16px">영수증 올리기</a>' : '') + '</div>';
    } else h += '<ul class="ulist' + (del ? ' is-del' : '') + '">' + list.map(item).join('') + '</ul>';
    if (!del) h += '<a class="link" href="#/receipts?deleted=1" style="margin-top:16px;font-size:14px">' + '삭제한 증빙 보기 (' + all.filter(function (r) { return r.deletedAt; }).length + ')</a>';
    return { nav: 'receipts', title: '내 증빙 목록', html: h };
  }

  /* ---------------- 상세 ---------------- */
  function detail(id) {
    var r = M.receipt(id), u = me();
    if (!r || r.userId !== u.id) return notFound();
    var s = M.statusOf(r), g = M.group(r.groupId), c = r.calc || M.calc(r.amount, r.type, S().taxRates), f = r.fields || {};
    var dl = function (rows) { return '<dl class="dl">' + rows.map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + x[1] + '</dd>'; }).join('') + '</dl>'; };
    var h = backLink(r.deletedAt ? '#/receipts?deleted=1' : '#/receipts', r.deletedAt ? '삭제한 증빙' : '내 증빙 목록') +
      '<div class="title-row" style="margin-top:16px;gap:12px"><h1 class="h1">영수증 ' + r.id + '</h1>' + UI.chip(s) + '</div>' +
      '<div class="umeta"><span>' + ic('money-bill-wave') + '<span class="tnum">' + M.won(r.amount) + '</span></span><span>' + ic('shop') + esc(r.merchant) + '</span><span>' + ic('calendar') + '<span class="tnum">' + M.dt(r.paidAt) + '</span></span></div>';
    if (s === 'needs-fix') h += '<div class="notice"><b>보완 요청</b><p>' + esc(r.request) + '</p></div>';
    var acts = '';
    if (s === 'needs-fix') acts += '<a class="btn btn-dark" href="#/receipts/' + r.id + '/edit" data-testid="resubmit">다시 제출</a>';
    if (s === 'pending' || s === 'needs-fix') acts += '<button type="button" class="btn btn-outline" data-act="delete" data-id="' + r.id + '" data-testid="delete-receipt">삭제</button>';
    if (acts) h += '<div class="actions" style="margin-top:24px">' + acts + '</div>';
    h += '<button type="button" class="ufig" data-act="photo" data-id="' + r.id + '" aria-label="영수증 사진 크게 보기">' + M.figure(r, { cls: 'rc-detail', rot: r.rotate || 0 }) + '</button>';
    h += '<h2 class="h2 sec-h">인식 값</h2><hr class="divider">' + dl([
      ['가맹점', esc(r.merchant) + ' ' + srcBadge(f.merchant)], ['사업자번호', '<span class="tnum">' + esc(r.bizNo || '없음(간이영수증)') + '</span> ' + srcBadge(f.bizNo)],
      ['결제 일시', '<span class="tnum">' + M.dt(r.paidAt) + '</span> ' + srcBadge(f.paidAt)], ['품목', esc(r.items) + ' ' + srcBadge(f.items)], ['지출 유형', M.typeLabel(r.type)], ['그룹', esc(g ? g.name : '')]]);
    if (r.warnings && r.warnings.length) h += '<h2 class="h2 sec-h">규칙 경고</h2><hr class="divider">' + dl(r.warnings.map(function (w) { return [UI.badge('yellow', '경고') + ' ' + esc(w.label), esc(w.detail)]; }).concat([['내가 쓴 사유', esc(r.reason || '—')]]));
    h += '<h2 class="h2 sec-h">세금 계산</h2><hr class="divider">' + dl([['공급가액', '<span class="tnum">' + M.won(c.supply) + '</span>'], ['부가세(공제액)', '<span class="tnum">' + M.won(c.deduct) + '</span>'],
      ['원천세', '<span class="tnum">' + M.won(c.withholding) + '</span>' + (c.withholding ? ' <span class="muted">(소득세 ' + M.won(c.income) + ' + 지방 ' + M.won(c.local) + ')</span>' : '')], ['실지급액', '<b class="tnum" style="font-weight:600">' + M.won(c.net) + '</b>']]);
    h += '<h2 class="h2 sec-h">처리 이력</h2><hr class="divider"><ol class="uhist">' + r.history.map(function (x) {
      return '<li data-testid="history-item" data-action="' + x.action + '"><span class="uhist-t tnum">' + M.dt(x.at) + ' · ' + esc(x.who) + ' <span class="muted">' + esc(x.role) + '</span></span><b>' + esc(x.label) + '</b>' + (x.note ? '<span class="muted">' + esc(x.note) + '</span>' : '') + '</li>';
    }).join('') + '</ol>';
    return { nav: 'receipts', title: '영수증 ' + r.id, html: h };
  }

  /* ---------------- 올리기 ---------------- */
  var draft = null;   // { items:[{...}], idx, done:[], editId }
  function upload() {
    var h = '<h1 class="h1">영수증 올리기</h1><p class="text" style="margin-top:4px">찍거나 고르면 자동으로 줄이고 돌려 세운 뒤 가맹점·일시·금액을 읽습니다.</p>' +
      '<div class="ubtns"><label class="btn btn-dark">' + ic('camera') + '촬영<input type="file" accept="image/*" capture="environment" data-act="pick" data-testid="upload-camera"></label>' +
      '<label class="btn btn-outline">' + ic('images') + '앨범에서 여러 장<input type="file" accept="image/*" multiple data-act="pick" data-testid="upload-album"></label></div>' +
      '<div class="sec-row" style="margin-top:40px"><h2 class="h2">샘플 영수증으로 해 보기</h2></div><hr class="divider" style="margin-top:16px">' +
      '<ul class="samples">' + M.SAMPLES.map(function (s, i) {
        var r = M.sampleAsReceipt(s);
        return '<li><button type="button" class="sample" data-act="sample" data-i="' + i + '" data-testid="upload-sample-' + (i + 1) + '">' + M.figure(r, { cls: 'rc-sm', alt: '샘플 영수증 ' + s.merchant }) +
          '<span class="urow-b"><span class="urow-t">' + esc(s.merchant) + '</span><span class="urow-m tnum">' + M.won(s.amount) + ' · ' + (i === 0 ? '모두 인식' : i === 1 ? '결제 시각 흐림' : '옆으로 찍힘 · 강사료') + '</span></span>' + ic('angle-small-right', 'urow-i') + '</button></li>';
      }).join('') + '</ul>' +
      '<button type="button" class="btn btn-outline btn-block" data-act="sample-all" data-testid="upload-sample-all" style="margin-top:16px">' + ic('images') + '샘플 3장 한꺼번에 올리기</button>' +
      '<h2 class="h2 sec-h">올리기 안내</h2><hr class="divider"><dl class="dl"><dt>자동 압축</dt><dd>긴 변 1,280px로 줄여 올립니다. 원본은 5년 보관됩니다.</dd><dt>회전 보정</dt><dd>옆으로 찍힌 사진은 똑바로 세웁니다. 직접 90°씩 돌릴 수도 있습니다.</dd><dt>잘 찍는 법</dt><dd>영수증 전체가 보이게, 어두운 바탕 위에서 찍으면 잘 읽힙니다.</dd></dl>';
    return { nav: 'upload', title: '영수증 올리기', html: h };
  }
  function newItem(sample) {
    var s = sample;
    return { sample: s, f: { merchant: s.merchant, bizNo: s.bizNo, date: s.date, time: s.time, amount: s.amount, items: s.items, type: s.type }, fields: JSON.parse(JSON.stringify(s.fields)), rot: s.fixed ? -90 : 0, reason: '', size: s.size, small: s.small, fixed: s.fixed };
  }
  function startDraft(items) { draft = { items: items, idx: 0, done: [] }; location.hash = '#/upload/check'; }
  function check() {
    if (!draft) return redirect('#/upload');
    var it = draft.items[draft.idx], r = itemReceipt(it);
    var h = backLink('#/upload', '영수증 올리기') + '<div class="title-row" style="margin-top:16px;gap:12px"><h1 class="h1">사진 확인</h1>' + (draft.items.length > 1 ? UI.badge('zinc', (draft.idx + 1) + ' / ' + draft.items.length) : '') + '</div>' +
      '<div class="ucheck">' + M.figure(r, { cls: 'rc-check', rot: 0, eager: true }) + '</div>' +
      '<p class="text tnum" id="ck-size" style="margin-top:16px">원본 ' + it.size + (it.photo && it.photo.kept ? ' 확인 중…' : ' → ' + it.small + ' 줄이는 중…') + '</p>' +
      '<div class="progress" aria-hidden="true"><span></span></div><p class="small muted" id="ck-ocr" role="status">OCR 읽는 중 — 가맹점·결제 일시·금액 · 클로바 OCR</p>';
    return { nav: 'upload', title: '사진 확인', html: h, after: function () {
      var fig = app.querySelector('.rc-check'), quick = UI.reduced();
      setTimeout(function () {
        if (it.rot) fig.setAttribute('data-rot', String(it.rot));
        var sz = document.getElementById('ck-size'); if (sz) sz.textContent = '원본 ' + it.size + (it.photo && it.photo.kept ? ' · 이미 작아 그대로 저장' : ' → ' + it.small) + (it.rot ? ' · 회전 보정됨' : ' · 회전 보정 필요 없음');
      }, quick ? 100 : 500);
      setTimeout(function () { if (UI.route().path === '/upload/check') location.replace('#/upload/review'); }, quick ? 500 : 1400);
    } };
  }
  function itemReceipt(it) {
    if (it.photo) return { merchant: it.f.merchant, amount: it.f.amount, photo: it.photo.url, img: '', paidAt: it.f.date + 'T' + (it.f.time || '00:00') };
    var r = M.sampleAsReceipt(it.sample); return r;
  }

  /* 입력 확인(D1: a/b/c) — 공용 필드·계산 */
  var FIELDS = [['merchant', '가맹점', 'text'], ['bizNo', '사업자번호', 'text'], ['date', '결제일', 'date'], ['time', '결제 시각', 'time'], ['amount', '금액', 'amount'], ['items', '품목', 'text']];
  var srcKey = function (k) { return k === 'date' || k === 'time' ? 'paidAt' : k; };
  function fieldState(it, k) {
    var sk = srcKey(k), src = it.fields[sk];
    if (k === 'date' && src === 'missing' && it.f.date) return 'auto';
    if (k === 'time' && src === 'missing' && !it.f.time) return 'missing';
    if (k === 'time' && src === 'missing') return 'manual';
    return src;
  }
  function inputHtml(it, k, type, label, extra) {
    var v = it.f[k], st = fieldState(it, k);
    var cls = 'input' + (type === 'amount' ? ' has-suffix' : '') + (st === 'missing' ? ' need' : '');
    var val = type === 'amount' ? (v ? M.num(v) : '') : type === 'date' ? M.date(v || '') : (v || '');
    var ph = type === 'date' ? '2026.12.22' : type === 'time' ? '예: 23:40' : st === 'missing' ? '직접 입력' : '';
    return '<span class="' + cls + '"' + (extra || '') + '><input id="f-' + k + '" data-f="' + k + '" type="text"' + (type === 'amount' || type === 'date' || type === 'time' ? ' inputmode="numeric"' : '') + (type === 'time' ? ' maxlength="5"' : type === 'date' ? ' maxlength="10"' : '') + ' value="' + esc(val) + '" aria-label="' + label + '"' + (st === 'missing' ? ' aria-describedby="f-' + k + '-st"' : '') + (ph ? ' placeholder="' + ph + '"' : '') + '>' + (type === 'amount' ? '<span class="input-suffix">원</span>' : '') + '</span>';
  }
  function fieldBlock(it, k) {
    var d = FIELDS.filter(function (x) { return x[0] === k; })[0];
    return '<div class="field ufield"><div class="ufield-h"><label class="label" for="f-' + k + '">' + d[1] + '</label><span data-src="' + k + '" id="f-' + k + '-st">' + srcBadge(fieldState(it, k)) + '</span></div>' + inputHtml(it, k, d[2], d[1]) + '</div>';
  }
  function typeSelect(it) {
    return '<div class="field ufield"><div class="ufield-h"><label class="label" for="f-type">지출 유형</label></div>' + UI.select('id="f-type" data-f="type"', M.TYPES.map(function (t) { return [t.id, t.label]; }), it.f.type) + '</div>';
  }
  function photoCaption(it) { return it.photo ? (it.photo.kept ? '원본 ' + M.bytes(it.photo.before) + ' · 이미 작아 그대로 저장' : '원본 ' + M.bytes(it.photo.before) + ' → ' + M.bytes(it.photo.after) + ' · 긴 변 1,280px') : '원본 ' + it.size + ' → ' + it.small + (it.rot ? ' · 회전 보정됨' : ''); }
  function stepper() {
    if (draft.items.length < 2) return '';
    return '<div class="ustep"><button type="button" class="btn btn-plain btn-icon" data-act="step" data-d="-1" aria-label="이전 장"' + (draft.idx ? '' : ' disabled') + '>' + ic('angle-small-left') + '</button><span class="tnum" data-testid="draft-index">' + (draft.idx + 1) + ' / ' + draft.items.length + '</span>' +
      '<button type="button" class="btn btn-plain btn-icon" data-act="step" data-d="1" aria-label="다음 장"' + (draft.idx < draft.items.length - 1 ? '' : ' disabled') + '>' + ic('angle-small-right') + '</button></div>';
  }
  function warnBlock(compact) {
    return '<div data-slot="warn" class="uwarn' + (compact ? ' compact' : '') + '"></div>';
  }
  function reviewScreen() {
    if (!draft) return redirect('#/upload');
    var it = draft.items[draft.idx], r = itemReceipt(it), edit = !!draft.editId;
    var head = backLink(edit ? '#/receipts/' + draft.editId : '#/upload', edit ? '영수증 ' + draft.editId : '영수증 올리기') +
      '<div class="title-row" style="margin-top:16px;gap:12px;justify-content:space-between"><h1 class="h1">' + (edit ? '고쳐서 다시 제출' : '입력 확인') + '</h1>' + stepper() + '</div>';
    var label = edit ? '다시 제출' : draft.items.length > 1 ? '이 장 제출 (' + (draft.idx + 1) + '/' + draft.items.length + ')' : '제출';
    // 사진 줄 → 인식 값(핵심 칸, 나머지는 펼치기) → 규칙 경고 → 세금 계산 → 아래 고정 줄(실지급액 + 제출 + 막힌 이유)
    var h = head + '<div class="uc-top"><button type="button" class="ufig" data-act="draft-photo" aria-label="사진 크게 보기">' + M.figure(r, { cls: 'rc-mini', rot: it.rot, eager: true }) + '</button>' +
      '<div class="uc-top-r"><p class="small muted tnum">' + photoCaption(it) + '</p><div class="uc-tools"><button type="button" class="btn btn-plain" data-act="draft-photo">' + ic('zoom-in') + '크게 보기</button><button type="button" class="btn btn-plain" data-act="rot">' + ic('rotate-right') + '90° 돌리기</button></div></div></div>' +
      '<h2 class="h2 sec-h">인식 값</h2><hr class="divider"><div class="ufields">' + fieldBlock(it, 'merchant') + '<div class="row ufield-row">' + fieldBlock(it, 'date') + fieldBlock(it, 'time') + '</div>' + fieldBlock(it, 'amount') + typeSelect(it) + '</div>' +
      '<details class="uc-more"' + (it.more_fields || fieldState(it, 'bizNo') === 'missing' || fieldState(it, 'items') === 'missing' ? ' open' : '') + ' data-more="fields"><summary>사업자번호·품목 <span class="small muted tnum" style="font-weight:400;margin-left:8px">' + esc(it.f.items || '') + '</span></summary><div class="ufields">' + fieldBlock(it, 'bizNo') + fieldBlock(it, 'items') + '</div></details>' +
      '<div class="sec-row sec-h"><h2 class="h2">규칙 경고</h2><span data-slot="warn-n"></span></div><hr class="divider">' + warnBlock() +
      '<h2 class="h2 sec-h">세금 계산</h2><hr class="divider"><div class="uc-sum" data-slot="sum"></div>' +
      '<details class="uc-more"' + (it.more_calc ? ' open' : '') + ' data-more="calc"><summary>계산 자세히 — 공급가액·부가세·원천세</summary><div data-slot="calc"></div></details>' +
      '<button type="button" class="btn btn-plain btn-block" data-act="cancel" style="margin-top:24px">취소</button>' +
      '<div class="ubar"><div class="ubar-net"><span class="small muted">실지급액</span><b class="tnum" data-slot="net" data-testid="calc-net"></b></div><button type="button" class="btn btn-dark" data-act="submit" data-testid="submit-receipt">' + label + '</button>' +
      '<p class="ubar-why" data-slot="why" id="why" aria-live="polite"></p></div>';
    return { nav: 'upload', title: '입력 확인', html: '<div data-testid="ocr-form" class="uform">' + h + '</div>', after: function () {
      refresh(true);
      app.querySelectorAll('details[data-more]').forEach(function (d) { d.addEventListener('toggle', function () { it['more_' + d.getAttribute('data-more')] = d.open; }); });
    } };
  }
  /* 값이 바뀔 때: 경고·계산·제출 가능 여부만 다시 그림(입력 칸은 그대로) */
  function refresh(first) {
    var it = draft.items[draft.idx], s = S(), u = me();
    var ym = (it.f.date || '').slice(0, 7);
    var monthOver = ym ? M.monthOver(u.groupId, ym, it.f.amount) : '';
    var warns = M.warnings(it.f, s.rules, { monthOver: monthOver });
    it.warnings = warns;
    var c = M.calc(it.f.amount, it.f.type, s.taxRates); it.calc = c;
    var w = app.querySelector('[data-slot=warn]');
    if (w) {
      // 걸린 경고는 묶어서, 값을 고쳐 풀린 경고는 '해제'로 남겨 둔다
      var seen = it.seen || (it.seen = {});
      warns.forEach(function (x) { seen[x.id] = x; });
      var off = Object.keys(seen).filter(function (id) { return !warns.some(function (x) { return x.id === id; }); }).map(function (id) { return seen[id]; });
      var ta = w.querySelector('textarea');
      var list = (warns.length || off.length) ? '<ul class="uwarn-l">' + warns.map(function (x) { return '<li data-warn="' + x.id + '">' + UI.badge('yellow', x.label) + '<span>' + esc(x.detail) + '</span></li>'; }).join('') +
        off.map(function (x) { return '<li class="off" data-warn="' + x.id + '">' + UI.badge('lime', '해제') + '<span><s>' + esc(x.label) + '</s> — 고친 값으로는 걸리지 않습니다</span></li>'; }).join('') + '</ul>' : '';
      var reasonField = '<div class="field uwarn-r"><label class="label" for="f-reason">사유 <span class="muted" style="font-weight:400">(경고 ' + warns.length + '건을 한 번에 설명)</span></label><span class="input ta" style="margin-top:12px"><textarea id="f-reason" data-f="reason" rows="2" maxlength="120" placeholder="예: 행사 종료 후 참여자 귀가 지원">' + esc(it.reason) + '</textarea></span></div>';
      if (warns.length && ta) { var ul = w.querySelector('.uwarn-l'); if (ul) ul.outerHTML = list; w.querySelector('.uwarn-r .label').innerHTML = '사유 <span class="muted" style="font-weight:400">(경고 ' + warns.length + '건을 한 번에 설명)</span>'; }
      else if (warns.length) w.innerHTML = list + reasonField;
      else w.innerHTML = list + '<p class="text uwarn-none">' + (off.length ? '남은 경고 없음 — 사유 없이 제출할 수 있습니다.' : '경고 없음 — 시간·키워드·한도 규칙에 걸리지 않았습니다.') + '</p>';
    }
    var wn = app.querySelector('[data-slot=warn-n]');
    if (wn) wn.innerHTML = warns.length ? UI.badge('yellow', warns.length + '건') : UI.badge('lime', '없음');
    var cb = app.querySelector('[data-slot=calc]');
    if (cb) cb.innerHTML = '<dl class="dl ucalc"><dt>금액</dt><dd class="tnum">' + M.won(c.amount) + '</dd><dt>공급가액</dt><dd class="tnum">' + M.won(c.supply) + '</dd><dt>부가세(공제액)</dt><dd class="tnum">' + M.won(c.deduct) + '</dd>' +
      '<dt>원천세</dt><dd class="tnum" data-testid="calc-withholding">' + M.won(c.withholding) + (c.withholding ? ' <span class="muted">(소득세 ' + M.won(c.income) + ' + 지방 ' + M.won(c.local) + ')</span>' : '') + '</dd><dt>실지급액</dt><dd><b class="tnum" style="font-weight:600">' + M.won(c.net) + '</b></dd></dl>';
    var sum = app.querySelector('[data-slot=sum]');
    if (sum) sum.innerHTML = '<span><span class="small muted">부가세(공제액)</span><b class="tnum">' + M.won(c.deduct) + '</b></span><span><span class="small muted">원천세</span><b class="tnum" data-testid="calc-withholding-sum">' + M.won(c.withholding) + '</b></span>';
    var net = app.querySelector('[data-slot=net]'); if (net) net.textContent = M.won(c.net);
    // 출처 표시
    FIELDS.forEach(function (d) { var el = app.querySelector('[data-src=' + d[0] + ']'); if (el) el.innerHTML = srcBadge(fieldState(it, d[0])); var inp = app.querySelector('#f-' + d[0]); if (inp) inp.parentNode.classList.toggle('need', fieldState(it, d[0]) === 'missing'); });
    // 제출 가능 여부와 이유(이전 문구는 지운다)
    var why = [];
    if (!it.f.merchant) why.push('가맹점');
    if (!it.f.date) why.push('결제일');
    if (!/^\d\d:\d\d$/.test(it.f.time || '')) why.push('결제 시각');
    if (!(Number(it.f.amount) > 0)) why.push('금액');
    var msg = why.length ? '제출하려면 ' + why.join('·') + ' 칸을 채워 주세요.' : (warns.length && !it.reason.trim() ? '경고가 있어 사유를 적어야 제출할 수 있습니다.' : '');
    app.querySelectorAll('[data-slot=why]').forEach(function (x) { x.textContent = msg; });
    app.querySelectorAll('[data-act=submit]').forEach(function (b) { b.disabled = !!msg; if (msg) b.setAttribute('aria-describedby', 'why'); });
  }
  function submitDraft() {
    var it = draft.items[draft.idx], s = S(), u = me(), now = M.nowIso();
    var edit = draft.editId ? M.receipt(draft.editId) : null;
    if (it.photo && !edit && s.receipts.filter(function (r) { return r.photo; }).length >= 10) { UI.toast('직접 찍은 사진은 이 기기에 10장까지 저장됩니다. 시연 데이터를 초기화하거나 샘플을 써 주세요.'); return; }
    var fields = JSON.parse(JSON.stringify(it.fields));
    if (fields.paidAt === 'missing') fields.paidAt = 'manual';
    var r = edit || { id: M.nextId(), userId: u.id, groupId: u.groupId, src: it.photo ? 'photo' : 'sample', history: [] };
    r.merchant = it.f.merchant; r.bizNo = it.f.bizNo; r.paidAt = it.f.date + 'T' + it.f.time; r.amount = Number(it.f.amount); r.items = it.f.items; r.type = it.f.type;
    r.fields = fields; r.warnings = it.warnings; r.reason = it.warnings.length ? it.reason.trim() : ''; r.calc = it.calc; r.rotate = it.rot; r.status = 'pending'; r.submittedAt = now;
    if (it.photo) { r.photo = it.photo.url; r.aspect = it.photo.w / it.photo.h; r.img = ''; } else if (!edit) { r.img = it.sample.img; r.lines = it.sample.lines; r.faded = it.sample.faded; r.simple = it.sample.simple; r.card = '30418852'; }
    var manual = Object.keys(fields).filter(function (k) { return fields[k] === 'manual' && k !== 'bizNo'; });
    if (edit) {
      M.addHistory(r, u.name, '사용자', 'resubmitted', '재제출', '보완 요청 반영' + (manual.length ? ' — ' + manual.map(M.fieldLabel).join(', ') + ' 직접 입력' : ''));
    } else {
      r.history = [];
      M.addHistory(r, u.name, '사용자', 'submitted', '등록', (it.photo ? '직접 찍은 사진' : '샘플 사진') + ' · 자동 압축' + (it.rot ? ' · 회전 보정' : ''));
      M.addHistory(r, '시스템', 'OCR', 'ocr', 'OCR 자동 인식', it.sample && it.sample.fields.paidAt === 'missing' ? '인식 못 한 칸: 결제 시각' : '가맹점·결제 일시·금액 인식');
      if (manual.length) M.addHistory(r, u.name, '사용자', 'manual', '직접 입력', manual.map(M.fieldLabel).join(', '));
      if (r.warnings.length) M.addHistory(r, u.name, '사용자', 'reason', '경고 사유 입력', r.reason);
      s.receipts.push(r);
    }
    if (!M.save()) return;
    draft.done.push(r.id);
    if (!edit && draft.idx < draft.items.length - 1) {
      draft.items.splice(draft.idx, 1);
      UI.toast(esc(r.merchant) + ' 제출 — 남은 ' + draft.items.length + '장');
      render(); window.scrollTo(0, 0); return;
    }
    var done = draft.done; draft = { items: [], idx: 0, done: done, finished: true, edit: !!edit };
    location.hash = '#/upload/done';
  }
  function doneScreen() {
    if (!draft || !draft.finished) return redirect('#/receipts');
    var list = draft.done.map(M.receipt).filter(Boolean), sum = list.reduce(function (a, r) { return a + r.amount; }, 0), one = list.length === 1 ? list[0] : null;
    var h = '<div data-testid="submit-done"><div class="title-row" style="gap:12px"><h1 class="h1">' + (draft.edit ? '다시 제출했습니다' : '제출했습니다') + '</h1>' + UI.chip('pending') + '</div>' +
      '<p class="text" style="margin-top:8px">관리자가 원본을 확인한 뒤 승인·보완 요청·반려 중 하나로 처리합니다. 처리되면 내 증빙 목록의 상태가 바뀝니다.</p>' +
      '<h2 class="h2 sec-h">제출 내용</h2><hr class="divider"><dl class="dl"><dt>건수</dt><dd class="tnum">' + list.length + '건</dd><dt>합계</dt><dd class="tnum">' + M.won(sum) + '</dd>' +
      list.map(function (r) { return '<dt>' + r.id + '</dt><dd>' + esc(r.merchant) + ' · <span class="tnum">' + M.won(r.amount) + '</span></dd>'; }).join('') + '</dl>' +
      '<div class="udone-btns">' + (one ? '<a class="btn btn-dark btn-block" href="#/receipts/' + one.id + '">상세 보기</a>' : '') +
      '<a class="btn btn-outline btn-block" href="#/receipts?status=pending" data-testid="go-list">내 증빙 목록으로</a><a class="btn btn-plain btn-block" href="#/upload">다른 영수증 올리기</a></div></div>';
    return { nav: 'upload', title: '제출 완료', html: h };
  }
  function editScreen(id) {
    var r = M.receipt(id), u = me();
    if (!r || r.userId !== u.id || r.status !== 'needs-fix' || r.deletedAt) return redirect('#/receipts/' + id);
    if (!draft || draft.editId !== id) {
      var t = r.paidAt.split('T'); var f = JSON.parse(JSON.stringify(r.fields));
      draft = { editId: id, idx: 0, done: [], items: [{ sample: { img: r.img, merchant: r.merchant, bizNo: r.bizNo, date: t[0], time: t[1], amount: r.amount, items: r.items, type: r.type, lines: r.lines, faded: r.faded, fields: f }, f: { merchant: r.merchant, bizNo: f.bizNo === 'missing' ? '' : r.bizNo, date: t[0], time: t[1], amount: r.amount, items: r.items, type: r.type }, fields: f, rot: r.rotate || 0, reason: r.reason || '', size: '3.1MB', small: '0.4MB', photo: r.photo ? { url: r.photo, before: 3100000, after: 420000, w: 3, h: 4 } : null }] };
    }
    var v = reviewScreen(); v.title = '고쳐서 다시 제출'; return v;
  }

  /* ---------------- 그룹 정보·도움말·내 정보·문서 ---------------- */
  function group() {
    var u = me(), g = M.group(u.groupId), s = S();
    if (!g) return redirect('#/join');
    var st = M.groupStats(g, 'this'), r = s.rules, t = s.taxRates;
    var h = '<h1 class="h1">' + esc(g.name) + '</h1><p class="text" style="margin-top:4px">한결지원사업단 · 초대코드로 참여한 그룹</p>' +
      '<h2 class="h2 sec-h">그룹</h2><hr class="divider"><dl class="dl"><dt>관리자</dt><dd>' + esc(g.manager) + '</dd><dt>인원</dt><dd class="tnum">' + Math.max(g.members, s.users.filter(function (x) { return x.groupId === g.id; }).length) + '명</dd>' +
      '<dt>그룹 예산</dt><dd class="tnum">' + M.won(g.budget) + '</dd><dt>누적 집행률</dt><dd class="tnum">' + M.pct(st.rate) + ' <span class="muted">(이번 달 ' + M.won(st.spent) + ')</span></dd><dt>초대코드</dt><dd class="tnum">' + esc(g.code) + '</dd></dl>' +
      '<h2 class="h2 sec-h">사용 규칙</h2><hr class="divider"><dl class="dl"><dt>심야 시간대</dt><dd class="tnum">' + r.nightFrom + '~' + r.nightTo + ' 결제는 「심야 사용」 경고 + 사유</dd>' +
      '<dt>주의 키워드</dt><dd>' + r.keywords.map(function (k) { return UI.badge('zinc', k); }).join(' ') + '</dd><dt>일반 경비 1건 한도</dt><dd class="tnum">' + M.won(r.perLimit) + '</dd>' +
      '<dt>원천세</dt><dd class="tnum">강사료(사업소득) ' + t.lecture.income + '% + 지방 ' + t.lecture.local + '% · 기타소득 ' + t.other.income + '% + 지방 ' + t.other.local + '%</dd><dt>1계정 1그룹</dt><dd>다른 그룹으로 옮기려면 그룹 관리자에게 요청합니다.</dd></dl>';
    return { nav: 'group', title: g.name, html: h };
  }
  function help() {
    var qa = [
      ['영수증을 잘 찍으려면?', '영수증 전체가 화면에 들어오게, 접히지 않게 펴서 찍어 주세요. 어두운 책상 위가 잘 읽힙니다. 옆으로 찍혀도 자동으로 세웁니다.'],
      ['자동 인식 값이 틀렸어요', '입력 확인 화면에서 그 칸을 눌러 고치면 「직접 입력」으로 표시되고, 관리자 검수 화면에도 직접 고친 칸이 보입니다.'],
      ['「확인 필요」 칸은 무엇인가요?', 'OCR이 읽지 못한 칸입니다. 영수증을 보고 직접 적어야 제출할 수 있습니다.'],
      ['경고가 뜨면 제출할 수 없나요?', '제출할 수 있습니다. 심야·주의 키워드·한도 경고가 있으면 사유를 적어야 하고, 관리자가 사유와 함께 검수합니다.'],
      ['보완 요청을 받았어요', '내 증빙 목록의 「보완 요청」 탭에서 건을 열고 요청 내용을 확인한 뒤 [다시 제출]을 누르세요.'],
      ['잘못 올린 영수증을 지우려면?', '검수 대기·보완 요청 상태에서만 삭제할 수 있습니다. 삭제해도 처리 이력은 남고 「삭제한 증빙」에서 볼 수 있습니다.']
    ];
    var h = '<h1 class="h1">도움말</h1><p class="text" style="margin-top:4px">자주 묻는 질문</p><hr class="divider" style="margin-top:24px"><div class="faq">' +
      qa.map(function (x, i) { return '<details' + (i === 0 ? ' open' : '') + '><summary>' + esc(x[0]) + ic('angle-small-down', 'faq-i') + '</summary><p>' + esc(x[1]) + '</p></details>'; }).join('') + '</div>';
    return { nav: 'help', title: '도움말', html: h };
  }
  function meScreen() {
    var u = me(), g = M.group(u.groupId), s = S().session;
    var h = '<div class="title-row" style="gap:16px">' + (avatar(u) ? '<img src="' + avatar(u) + '" alt="" style="width:64px;height:64px;border-radius:12px;object-fit:cover">' : '') + '<div><h1 class="h1">내 정보</h1><p class="text">' + esc(u.name) + '</p></div></div>' +
      '<h2 class="h2 sec-h">계정</h2><hr class="divider"><dl class="dl"><dt>이름</dt><dd>' + esc(u.name) + '</dd><dt>휴대폰</dt><dd class="tnum">' + esc(u.phone.replace(/(\d{3})-(\d{4})-(\d{4})/, '$1-$2-****')) + '</dd><dt>인증 방식</dt><dd>휴대폰 본인인증 (PASS)</dd>' +
      '<dt>소속</dt><dd>' + esc(g ? g.name : '그룹 없음') + '</dd><dt>로그인 기기</dt><dd class="tnum">이 브라우저 · ' + M.dt(s.at) + '</dd></dl>' +
      '<div class="actions" style="margin-top:32px"><button type="button" class="btn btn-outline" data-act="logout">로그아웃</button></div>';
    return { nav: '', title: '내 정보', html: h };
  }
  function privacy() {
    var p = function (t, b) { return '<h2 class="h2 sec-h">' + t + '</h2><hr class="divider"><p class="doc-p">' + b + '</p>'; };
    var h = '<h1 class="h1">개인정보 처리방침</h1><p class="text" style="margin-top:4px">한결지원사업단(가상) · 샘플 문서</p>' +
      p('수집하는 정보', '이름, 휴대폰 번호(본인인증), 소속 그룹, 영수증 사진과 인식 값, 처리 이력. 주민등록번호와 카드 전체 번호는 받지 않습니다.') +
      p('이용 목적', '지원금 집행 증빙의 등록·검수·정산과 기관 제출 자료 작성.') +
      p('보관 기간', '증빙 원본과 처리 이력은 사업 종료 후 5년 보관하고 자동 삭제합니다.') +
      p('내 권리', '내 정보와 증빙을 볼 수 있고, 검수 전 증빙은 직접 삭제할 수 있습니다(이력은 보존).');
    return { nav: '', title: '개인정보 처리방침', html: h };
  }

  /* ---------------- 로그인·그룹 참여 ---------------- */
  function authWrap(inner) { return '<div class="app"><main class="mp uauth">' + inner + foot() + '</main></div>'; }
  function login() {
    var h = '<form id="ulogin" class="auth-form" novalidate><span class="wordmark"><span class="mk" aria-hidden="true">모</span>모음셈</span><div><h1 class="h1">모음셈 시작하기</h1><p class="text" style="margin-top:4px">휴대폰 본인인증으로 로그인합니다.</p></div>' +
      '<div><div class="field"><label class="label" for="ul-name">이름</label><span class="input" style="margin-top:12px"><input id="ul-name" name="name" value="김서연" autocomplete="name"></span></div>' +
      '<div class="field"><label class="label" for="ul-phone">휴대폰 번호</label><span class="input" style="margin-top:12px"><input id="ul-phone" name="phone" inputmode="tel" value="010-2611-0000" autocomplete="tel"></span></div>' +
      '<button type="button" class="btn btn-outline btn-block" data-act="send-code" style="margin-top:24px">인증번호 받기</button>' +
      '<div class="field" id="code-f" hidden><label class="label" for="ul-code">인증번호 6자리</label><span class="input" style="margin-top:12px"><input id="ul-code" name="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></span><p class="hint" id="code-hint" role="status"></p></div>' +
      '<div class="err-slot" id="ul-err" aria-live="polite"></div></div>' +
      '<button type="submit" class="btn btn-dark btn-block" data-testid="login-submit" disabled>확인</button>' +
      '<p class="text">관리자이신가요? <a class="link" href="admin.html#/login" style="color:#09090b">관리자 로그인</a></p></form>';
    return { auth: true, title: '모음셈 시작하기', html: authWrap(h), after: function () {
      var f = document.getElementById('ulogin');
      f.addEventListener('input', function () { document.getElementById('ul-err').innerHTML = ''; f.querySelectorAll('.err').forEach(function (x) { x.classList.remove('err'); }); f.querySelector('[type=submit]').disabled = !/^\d{6}$/.test(f.elements.code.value); });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = f.elements.name.value.trim(), phone = f.elements.phone.value.trim(), s = S();
        if (!name) { f.elements.name.parentNode.classList.add('err'); document.getElementById('ul-err').innerHTML = '<p class="err-msg">이름을 적어 주세요.</p>'; return; }
        var u = s.users.filter(function (x) { return x.name === name; })[0];
        if (!u) { u = { id: 'u' + (s.users.length + 1), name: name, phone: phone || '010-0000-0000', groupId: null, status: 'active', joinedAt: M.nowIso() }; s.users.push(u); }
        s.session = { userId: u.id, at: M.nowIso() }; M.save();
        location.hash = u.groupId ? '#/' : '#/join';
      });
    } };
  }
  function join(q) {
    var u = me(), g = u && u.groupId ? M.group(u.groupId) : null, code = q.get('code') || '';
    var h = '<form id="ujoin" class="auth-form" novalidate><span class="wordmark"><span class="mk" aria-hidden="true">모</span>모음셈</span><div><h1 class="h1">그룹 참여</h1><p class="text" style="margin-top:4px">그룹 관리자에게 받은 초대코드를 넣으세요. 한 계정은 한 그룹에만 참여합니다.</p></div>' +
      (g ? '<div class="notice"><b>이미 ' + esc(g.name) + '에 참여 중입니다</b><p>1계정 1그룹이라 다른 그룹에 참여하려면 그룹 관리자에게 이동을 요청해 주세요.</p></div><a class="btn btn-dark btn-block" href="#/">내 증빙으로</a>' :
        '<div class="field"><label class="label" for="uj-code">초대코드</label><span class="input" style="margin-top:12px"><input id="uj-code" name="code" value="' + esc(code) + '" placeholder="예: HG3-2611" autocapitalize="characters"></span><div class="err-slot" id="uj-err" aria-live="polite"></div></div>' +
        '<div id="uj-found"></div><button type="submit" class="btn btn-dark btn-block" data-testid="join-submit">' + (code ? '코드 확인' : '코드 확인') + '</button>') +
      '<p class="text">초대 링크로 열면 코드가 미리 채워집니다.</p></form>';
    return { auth: true, title: '그룹 참여', html: authWrap(h), after: function () {
      var f = document.getElementById('ujoin'); if (g) return;
      var found = null;
      f.addEventListener('input', function () { document.getElementById('uj-err').innerHTML = ''; f.querySelector('.input').classList.remove('err'); found = null; document.getElementById('uj-found').innerHTML = ''; f.querySelector('[type=submit]').textContent = '코드 확인'; });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var c = f.elements.code.value.trim().toUpperCase(), s = S();
        if (found) { var uu = me(); uu.groupId = found.id; M.save(); UI.toast(esc(found.name) + '에 참여했습니다.'); location.hash = '#/'; return; }
        var gg = s.groups.filter(function (x) { return x.code === c; })[0];
        if (!gg) { f.querySelector('.input').classList.add('err'); document.getElementById('uj-err').innerHTML = '<p class="err-msg">찾을 수 없는 코드입니다. 대소문자와 하이픈(-)을 확인해 주세요.</p>'; return; }
        found = gg;
        document.getElementById('uj-found').innerHTML = '<dl class="dl"><dt>그룹</dt><dd><b style="font-weight:600">' + esc(gg.name) + '</b></dd><dt>관리자</dt><dd>' + esc(gg.manager) + '</dd></dl>';
        f.querySelector('[type=submit]').textContent = gg.name + ' 참여';
      });
      if (code) f.requestSubmit();
    } };
  }
  function notFound() { return { nav: '', title: '없는 화면', html: '<h1 class="h1">찾을 수 없는 화면입니다</h1><a class="btn btn-outline" href="#/" style="margin-top:24px">홈으로</a>' }; }
  function redirect(h) { setTimeout(function () { location.replace(h); }, 0); return { nav: '', title: '', html: '' }; }

  /* ---------------- 라우팅 ---------------- */
  var lastPath = null;
  function render(keep) {
    UI.closeMenus();
    document.documentElement.style.removeProperty('--kit-reset-bottom');
    var rt = UI.route(), p = rt.parts, v;
    if (rt.path !== '/login' && !me()) { location.replace('#/login'); return; }
    if (rt.path !== '/login' && rt.path !== '/join' && me() && !me().groupId) { location.replace('#/join'); return; }
    if (rt.path === '/login') v = login();
    else if (rt.path === '/join') v = join(rt.q);
    else if (!p.length) v = home(rt.q);
    else if (p[0] === 'receipts' && p[1] && p[2] === 'edit') v = editScreen(p[1]);
    else if (p[0] === 'receipts' && p[1]) v = detail(p[1]);
    else if (p[0] === 'receipts') v = receipts(rt.q);
    else if (p[0] === 'upload' && p[1] === 'check') v = check();
    else if (p[0] === 'upload' && p[1] === 'review') v = reviewScreen();
    else if (p[0] === 'upload' && p[1] === 'done') v = doneScreen();
    else if (p[0] === 'upload') v = upload();
    else if (p[0] === 'group') v = group();
    else if (p[0] === 'help') v = help();
    else if (p[0] === 'me') v = meScreen();
    else if (p[0] === 'privacy') v = privacy();
    else v = notFound();
    var y = window.scrollY, fk = document.activeElement && document.activeElement.getAttribute('data-key');
    app.innerHTML = v.auth ? v.html : shell(v.nav, v.html);
    if (v.title) document.title = v.title + ' · 모음셈';
    if (v.after) v.after();
    if (keep || lastPath === rt.path) window.scrollTo(0, y); else window.scrollTo(0, 0);
    if (fk) { var el = app.querySelector('[data-key="' + fk + '"]'); if (el && el.tagName === 'INPUT') { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
    lastPath = rt.path;
    placeReset();
  }
  function setQ(key, val) { var rt = UI.route(); if (!val || val === 'all') rt.q.delete(key); else rt.q.set(key, val); var qs = rt.q.toString(); location.hash = '#' + rt.path + (qs ? '?' + qs : ''); }

  /* ---------------- 조작 ---------------- */
  var st;
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.getAttribute('data-act') === 'search') { clearTimeout(st); st = setTimeout(function () { setQ(t.getAttribute('data-key'), t.value.trim()); }, 250); }
    var k = t.getAttribute('data-f');
    if (k && draft && draft.items[draft.idx]) {
      var it = draft.items[draft.idx];
      if (k === 'reason') it.reason = t.value;
      else if (k === 'amount') { var n = parseInt(t.value.replace(/[^\d]/g, ''), 10) || 0; it.f.amount = n; var pos = t.value.length; t.value = n ? M.num(n) : ''; if (document.activeElement === t) t.setSelectionRange(t.value.length, t.value.length); markManual(it, k); }
      else if (k === 'date') { var d = t.value.replace(/[^\d]/g, ''); it.f.date = d.length === 8 ? d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6) : ''; if (d.length === 8 && !/\./.test(t.value)) t.value = M.date(it.f.date); markManual(it, k); }
      else if (k === 'time') { var tm = t.value.replace(/[^\d]/g, '').slice(0, 4); var ok = tm.length === 4 && +tm.slice(0, 2) < 24 && +tm.slice(2) < 60; it.f.time = ok ? tm.slice(0, 2) + ':' + tm.slice(2) : ''; if (ok && t.value.indexOf(':') < 0) t.value = it.f.time; markManual(it, k); }
      else { it.f[k] = t.value; markManual(it, k); }
      refresh();
    }
  });
  function markManual(it, k) {
    var sk = srcKey(k);
    if (k === 'type') return;
    if (it.fields[sk] === 'missing' && (k === 'time' || k === 'date')) return; // 결제 일시는 fieldState가 판단
    if (it.fields[sk] === 'auto' || it.fields[sk] === 'missing') it.fields[sk] = 'manual';
  }
  document.addEventListener('change', function (e) {
    var t = e.target, a = t.getAttribute('data-act');
    if (a === 'qset') setQ(t.getAttribute('data-key'), t.value);
    if (t.getAttribute('data-f') === 'type' && draft) { draft.items[draft.idx].f.type = t.value; refresh(); }
    if (a === 'pick' && t.files && t.files.length) {
      var files = [].slice.call(t.files, 0, 10), items = [], left = files.length;
      UI.toast(files.length + '장을 줄이는 중…');
      files.forEach(function (file, i) {
        M.compress(file, function (err, res) {
          if (!err) { var pr = M.PHOTO_RESULT; items[i] = { photo: res, f: { merchant: pr.merchant, bizNo: pr.bizNo, date: pr.date, time: pr.time, amount: pr.amount, items: pr.items, type: pr.type }, fields: JSON.parse(JSON.stringify(pr.fields)), rot: 0, reason: '', size: M.bytes(res.before), small: M.bytes(res.after) }; }
          if (--left === 0) { items = items.filter(Boolean); if (items.length) startDraft(items); else UI.toast('사진을 읽지 못했습니다. 다른 사진을 골라 주세요.'); }
        });
      });
      t.value = '';
    }
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t || t.tagName === 'SELECT' || t.tagName === 'INPUT') return;
    var a = t.getAttribute('data-act'), id = t.getAttribute('data-id');
    if (a === 'go') location.hash = t.getAttribute('data-to');
    if (a === 'qset' && t.getAttribute('data-val')) setQ(t.getAttribute('data-key'), t.getAttribute('data-val'));
    if (a === 'drawer') openDrawer();
    if (a === 'drawer-close') closeDrawer();
    if (a === 'logout') UI.confirm('로그아웃할까요?', '다시 들어올 때는 휴대폰 본인인증을 합니다.', '로그아웃', function () { S().session = null; M.save(); draft = null; location.hash = '#/login'; }, 'confirm-logout');
    if (a === 'sample') startDraft([newItem(M.SAMPLES[+t.getAttribute('data-i')])]);
    if (a === 'sample-all') startDraft(M.SAMPLES.map(newItem));
    if (a === 'step') { draft.idx = Math.max(0, Math.min(draft.items.length - 1, draft.idx + +t.getAttribute('data-d'))); render(); }
    if (a === 'rot') { var it = draft.items[draft.idx]; it.rot = it.rot === -90 ? 0 : it.rot === 0 ? 90 : it.rot === 90 ? 180 : -90; app.querySelectorAll('.uform .rc').forEach(function (x) { x.setAttribute('data-rot', it.rot); }); }
    if (a === 'open-field') { var it2 = draft.items[draft.idx]; it2.open = it2.open || {}; it2.open[t.getAttribute('data-k')] = true; render(true); var inp = document.getElementById('f-' + t.getAttribute('data-k')); if (inp) inp.focus(); }
    if (a === 'submit') { if (!t.disabled) submitDraft(); }
    if (a === 'cancel') UI.confirm('올리기를 그만둘까요?', '작성 중인 내용이 사라집니다.', '그만두기', function () { var back = draft && draft.editId ? '#/receipts/' + draft.editId : '#/upload'; draft = null; location.hash = back; });
    if (a === 'send-code') {
      var cf = document.getElementById('code-f'), code = document.getElementById('ul-code'); cf.hidden = false; t.textContent = '인증번호 다시 받기';
      document.getElementById('code-hint').textContent = '인증번호를 보냈습니다.';
      setTimeout(function () { code.value = '261104'; code.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('code-hint').textContent = '인증번호가 입력되었습니다. [확인]을 누르세요.'; }, UI.reduced() ? 50 : 700);
    }
    if (a === 'delete') {
      var r = M.receipt(id);
      UI.dialog({ title: '이 증빙을 삭제할까요?', desc: '목록에서 빠지고 「삭제한 증빙」으로 옮겨집니다. 처리 이력은 남아 관리자도 볼 수 있습니다.',
        body: '<fieldset class="radios"><legend class="label">삭제 사유</legend>' + ['잘못 올림', '중복', '기타'].map(function (x, i) { return '<label class="check"><input type="radio" name="del-r" value="' + x + '"' + (i === 0 ? ' checked' : '') + '><span class="box round"></span>' + x + '</label>'; }).join('') + '</fieldset>',
        actions: [{ label: '취소', kind: 'plain' }, { label: '삭제', testid: 'confirm-delete', onClick: function (c, w) {
          var why = w.querySelector('input[name=del-r]:checked').value; r.deletedAt = M.nowIso(); r.deletedReason = why;
          M.addHistory(r, me().name, '사용자', 'deleted', '사용자 삭제', '삭제 사유: ' + why); M.save(); location.hash = '#/receipts'; UI.toast('삭제했습니다. 「삭제한 증빙」에서 볼 수 있습니다.');
        } }] });
    }
    if (a === 'photo' || a === 'draft-photo') {
      var rr = a === 'photo' ? M.receipt(id) : itemReceipt(draft.items[draft.idx]), rot = a === 'photo' ? (rr.rotate || 0) : draft.items[draft.idx].rot;
      UI.dialog({ title: '영수증 사진', body: '<div class="ubig">' + M.figure(rr, { cls: 'rc-big', rot: rot, eager: true }) + '</div>' });
    }
  });

  function openDrawer() {
    var d = document.getElementById('drawer'); if (!d) return;
    var cur = { '': 'home', receipts: 'receipts', upload: 'upload', group: 'group', help: 'help' }[UI.route().parts[0] || ''] || '';
    d.innerHTML = '<div class="drawer-back" data-act="drawer-close"></div><div class="drawer-p"><div class="drawer-in" role="dialog" aria-modal="true" aria-label="메뉴">' + navHtml(cur) + '</div></div>';
    d.classList.add('on');
    d.querySelectorAll('a').forEach(function (x) { x.addEventListener('click', closeDrawer); });
    var first = d.querySelector('.si[href]'); if (first) first.focus();
  }
  function closeDrawer() { var d = document.getElementById('drawer'); if (d && d.classList.contains('on')) { d.classList.remove('on'); d.innerHTML = ''; var b = document.querySelector('[data-testid=nav-open]'); if (b) b.focus(); } }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });

  var resetBtn = DemoKit.reset({ onReset: function () { M.reset(); draft = null; location.hash = '#/'; location.reload(); } });
  var narrow = window.matchMedia('(max-width: 480px)');
  /* 휴대폰 폭: 초기화 버튼을 바닥글 안에 둬 목록·버튼을 가리지 않게. 넓은 화면: 휴대폰 폭 바깥 오른쪽 아래에 떠 있음 */
  function placeReset() { var f = app.querySelector('.foot .foot-r'); if (narrow.matches && f) f.appendChild(resetBtn); else if (resetBtn.parentNode !== document.body) document.body.appendChild(resetBtn); }
  narrow.addEventListener('change', placeReset);
  M.onExternalChange = function () { if (!/^\/upload\/(review|check)/.test(UI.route().path)) render(true); };
  window.addEventListener('hashchange', function () { closeDrawer(); render(); });
  render();
})();
