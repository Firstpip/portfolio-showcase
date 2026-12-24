/* 모아영수 — 사용자 휴대폰 화면 */
(function () {
  'use strict';
  var M = window.Moa, esc = M.esc, won = M.won, num = M.num;
  var app = document.getElementById('app');
  var S = M.load();
  var drafts = {};
  var queue = [];
  try { queue = JSON.parse(sessionStorage.getItem('moa.queue') || '[]'); } catch (e) { queue = []; }
  var albumSel = [];
  var timers = [];

  function me() { return M.person(S.session.user); }
  function save() { M.save(); }
  function myReceipts(incDeleted) { var u = me(); return S.receipts.filter(function (r) { return r.userId === u.id && (incDeleted || r.status !== 'deleted'); }); }
  function chip(st) { return '<span class="chip ' + st + '">' + M.STATUS[st] + '</span>'; }
  function persistQueue() { try { sessionStorage.setItem('moa.queue', JSON.stringify(queue)); } catch (e) { /* */ } }
  function foot() { return '<footer class="foot"><span>시연용 프로토타입 · 샘플 데이터</span><a data-link="admin" href="admin.html">관리자 화면</a></footer>'; }
  function tabbar(cur) {
    var rv = myReceipts().filter(function (r) { return r.status === 'revise'; }).length;
    function t(key, href, icon, label, badge) { return '<a data-nav="' + key + '" href="' + href + '"' + (cur === key ? ' aria-current="page"' : '') + '>' + ico(icon) + label + (badge ? '<span class="badge" aria-label="보완 요청 ' + badge + '건">' + badge + '</span>' : '') + '</a>'; }
    return '<nav class="tabbar" aria-label="주 메뉴">' + t('home', '#/home', 'home', '홈') + t('list', '#/list', 'receipt', '내 증빙', rv) + t('me', '#/me', 'user', '내 정보') + '</nav>';
  }
  function topbar(title, back, right) {
    return '<header class="topbar">' + (back ? '<button class="tb-btn" data-action="back" data-fallback="' + back + '" aria-label="뒤로">' + ico('back') + '</button>' : '<span></span>') +
      '<h1 data-role="page-title">' + esc(title) + '</h1>' + (right || '<span></span>') + '</header>';
  }
  function toast(msg) {
    document.querySelectorAll('.toast').forEach(function (x) { x.remove(); });
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; t.dataset.t = Date.now();
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600);
  }
  function setReset(on, bottom) {
    document.body.setAttribute('data-reset', on ? 'on' : 'off');
    document.documentElement.style.setProperty('--kit-reset-bottom', bottom || '16px');
  }

  /* ---------- 라우터 ---------- */
  var lastKey = '';
  function parseHash() {
    var h = location.hash || '#/home';
    var s = h.slice(1).split('?');
    return { parts: s[0].split('/').filter(Boolean), q: new URLSearchParams(s[1] || ''), key: h };
  }
  function render() {
    // 화면이 바뀌면 이전 화면에서 띄운 안내를 지운다(방금 띄운 것 = 다음 화면으로 가져가는 안내만 남김)
    document.querySelectorAll('.toast').forEach(function (x) { if (Date.now() - (+x.dataset.t || 0) > 400) x.remove(); });
    S = M.load();
    var r = parseHash();
    if (lastKey) { try { sessionStorage.setItem('scroll:' + lastKey, String(window.scrollY)); } catch (e) { /* */ } }
    var p = r.parts[0] || 'home';
    if (!S.session.user && p !== 'login') { location.replace('#/login'); return; }
    closeOverlays();
    var html;
    setReset(false);
    switch (p) {
      case 'login': html = viewLogin(); setReset(true); break;
      case 'upload': html = viewUpload(); break;
      case 'confirm': html = viewConfirm(r.q); break;
      case 'done': html = viewDone(r.parts[1]); break;
      case 'list': html = viewList(r.q); break;
      case 'receipt': html = viewDetail(r.parts[1]); break;
      case 'me': html = viewMe(); setReset(true, '58px'); break;
      default: html = viewHome();
    }
    if (html == null) return;
    app.innerHTML = html;
    var y = 0; try { y = +sessionStorage.getItem('scroll:' + r.key) || 0; } catch (e) { /* */ }
    window.scrollTo(0, (p === 'list' || p === 'home') ? y : 0);
    lastKey = r.key;
    afterRender(p);
  }
  window.addEventListener('hashchange', render);

  function afterRender(p) {
    if (p === 'upload') renderQueue();
    if (p === 'confirm') { updateConfirm(); fitAmount(document.getElementById('f-amount')); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitAmount(document.getElementById('f-amount')); }); }
    if (p === 'receipt' && parseHash().q.get('fix') === '1') { var rr = M.receipt(parseHash().parts[1]); if (rr && rr.status === 'revise') openResubmit(rr.id); }
  }

  /* ---------- U1 홈 ---------- */
  function viewHome() {
    var u = me(), g = M.group(u.groupId), mgr = M.person(g.managerId);
    var mine = myReceipts();
    var dec = mine.filter(function (r) { return r.usedAt.slice(0, 7) === '2026-12'; });
    var cnt = function (list, st) { return list.filter(function (r) { return r.status === st; }).length; };
    var rv = cnt(mine, 'revise');
    var decSum = dec.reduce(function (s, r) { return s + r.total; }, 0);
    var sp = M.spent(g.id), rate = g.budget ? Math.round(sp / g.budget * 1000) / 10 : 0;
    var recent = mine.slice().sort(function (a, b) { return a.submittedAt < b.submittedAt ? 1 : -1; }).slice(0, 3);
    var banner = rv
      ? '<a class="banner" href="#/list?tab=revise"><img src="assets/img/banner-phone-hand.webp" alt=""><div><b>보완 요청이 <em>' + rv + '건</em> 있어요</b><span>사유를 확인하고 다시 제출해 주세요</span></div>' + ico('next') + '</a>'
      : '<a class="banner" href="#/list?tab=pending"><img src="assets/img/banner-phone-hand.webp" alt=""><div><b>검수 대기 ' + cnt(mine, 'pending') + '건</b><span>처리되면 알림으로 알려 드려요</span></div>' + ico('next') + '</a>';
    return '<div class="screen has-tabs">' +
      '<header class="apphead"><span class="logo" aria-label="모아영수"><b>모아</b>영수</span><span class="acct"><span class="acct-name">' + esc(u.name) + '</span><button class="acct-out" data-action="logout">로그아웃</button><button class="bell" data-action="notice" aria-label="알림">' + ico('bell') + '<i></i></button></span></header>' +
      '<div class="greet"><h1 data-role="page-title">' + esc(u.name) + '님의 증빙</h1><p>' + esc(g.name) + ' · 그룹 관리자 ' + esc(mgr.name) + '</p></div>' +
      banner +
      '<div class="sec-h"><h2>12월 제출</h2><a class="link" href="#/list">내 증빙 전체</a></div>' +
      '<div class="sum"><div class="lbl">이번 달 제출 금액 · ' + dec.length + '건</div><div class="big num">' + num(decSum) + ' <small>원</small></div></div>' +
      '<div class="stat3">' +
      '<a href="#/list?tab=pending"><span>검수 대기</span><b class="num">' + cnt(dec, 'pending') + '건</b></a>' +
      '<a href="#/list?tab=revise"><span>보완 요청</span><b class="num">' + cnt(dec, 'revise') + '건</b></a>' +
      '<a href="#/list?tab=approved"><span>승인</span><b class="num">' + cnt(dec, 'approved') + '건</b></a>' +
      '<a href="#/list?tab=rejected"><span>반려</span><b class="num">' + cnt(dec, 'rejected') + '건</b></a></div>' +
      '<div class="budget"><div style="display:flex;justify-content:space-between"><span>우리 그룹 4분기 집행률</span><b class="num" style="color:var(--ink)">' + rate.toFixed(1) + '%</b></div><div class="bar" role="img" aria-label="집행률 ' + rate.toFixed(1) + '%"><i style="width:' + Math.min(100, rate) + '%"></i></div><div class="num" style="margin-top:4px">' + num(sp) + '원 / 예산 ' + num(g.budget) + '원</div></div>' +
      '<div class="pad" style="padding-top:20px;padding-bottom:8px"><a class="btn go lg block" data-action="register" href="#/upload">' + ico('camera') + '영수증 등록</a></div>' +
      '<div class="band" style="margin-top:12px"></div>' +
      '<div class="sec-h"><h2>최근 제출</h2></div>' +
      '<ul class="rows">' + recent.map(rowHtml).join('') + '</ul>' +
      foot() + tabbar('home') + '</div>';
  }
  function rowHtml(r) {
    return '<li><a class="rrow" data-role="receipt-row" data-merchant="' + esc(r.merchant) + '" data-status="' + r.status + '" href="#/receipt/' + r.id + '">' +
      '<div class="m"><b>' + esc(r.merchant) + '</b><span>' + M.dt(r.usedAt) + ' · ' + r.type + '</span>' + (r.status === 'revise' && r.reviseNote ? '<span class="note">' + esc(r.reviseNote) + '</span>' : '') + '</div>' +
      '<div class="a"><b class="num">' + won(r.total) + '</b>' + chip(r.status) + '</div></a></li>';
  }

  /* ---------- U2 영수증 등록 ---------- */
  var STEP_LABEL = { uploading: '올리는 중', compress: '압축하는 중', retry: '용량이 커서 다시 압축하는 중', rotate: '기울기 바로잡는 중', ocr: '글자 읽는 중', done: '인식 완료', submitted: '제출 완료' };
  var STEP_PCT = { uploading: 20, compress: 45, retry: 50, rotate: 70, ocr: 85, done: 100, submitted: 100 };
  function viewUpload() {
    return '<div class="screen">' + topbar('영수증 등록', '#/home') +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px 20px 12px">' +
      '<button class="u2-tile" data-action="camera">' + ico('camera', 's24') + '<b>촬영하기</b><span>한 장씩 찍기</span></button>' +
      '<button class="u2-tile" data-action="gallery">' + ico('image', 's24') + '<b>앨범에서 선택</b><span>여러 장 한 번에</span></button></div>' +
      '<p class="u2-guide">' + ico('infoFill', 's16') + '영수증 네 모서리가 모두 보이게 찍어 주세요. 올리면 자동으로 압축하고 기울기를 바로잡아요.</p>' +
      '<div class="band"></div>' +
      '<div class="sec-h"><h2 data-role="queue-title">올린 영수증</h2></div>' +
      '<ul class="rows" data-role="upload-list"></ul><div class="up-sum" data-role="upload-sum" hidden></div>' + foot() + '</div>';
  }
  function stepsHtml(state, s) { // 처리 중일 때만 4단계 표시
    var order = ['uploading', 'compress', 'rotate', 'ocr'], idx = order.indexOf(state === 'retry' ? 'compress' : state);
    return '<ol class="up-steps" aria-label="처리 단계">' + ['올리기', '압축', '회전 보정', '인식'].map(function (l, k) {
      var cls = k < idx ? 'ok' : k === idx ? 'now' : '';
      if (k === 2 && !s.rotated && k <= idx) return '<li class="ok">' + l + ' 없음</li>';
      return '<li class="' + cls + '"' + (k === idx ? ' aria-current="step"' : '') + '>' + l + '</li>';
    }).join('') + '</ol>';
  }
  function renderQueue() {
    var ul = document.querySelector('[data-role=upload-list]');
    if (!ul) return;
    var sm = M.samples();
    var title = document.querySelector('[data-role=queue-title]');
    var doneN = queue.filter(function (x) { return x.state === 'done' || x.state === 'submitted'; }).length;
    if (title) title.textContent = '올린 영수증' + (queue.length ? ' ' + queue.length + '장' : '');
    if (!queue.length) {
      ul.innerHTML = '<li class="empty" style="padding:32px 20px"><b>아직 올린 영수증이 없어요</b>' + '촬영하거나 앨범에서 골라 주세요' + '</li>';
      return;
    }
    ul.innerHTML = queue.map(function (it, i) {
      var s = sm[it.key];
      var fake = { img: s.img, merchant: s.merchant, type: s.type, items: s.items, usedAt: s.usedAt, bizNo: s.bizNo, method: s.method, total: 0, supply: 0, vat: 0 };
      M.computeAmounts(Object.assign(fake, { total: s.items.reduce(function (a, b) { return a + b.qty * b.price; }, 0), rate: s.type === '강사료' ? 3.3 : null }), S.tax);
      var fixed = it.state !== 'uploading' && it.state !== 'compress' && it.state !== 'retry';
      var thumb = '<div class="up-thumb">' + M.receiptFigure(fake, { hideDate: !s.ocr.usedAt, style: s.rotated && fixed ? 'transform:rotate(8deg) scale(1.12)' : '' }) + '</div>';
      var sizeTxt = it.state === 'uploading' ? '원본 ' + s.size[0] + 'MB' : '원본 ' + s.size[0] + 'MB → ' + Math.round(s.size[1] * 1000) + 'KB';
      var tags = (s.rotated && fixed ? ' · <span style="color:var(--go);font-weight:600">회전 보정됨</span>' : '');
      var right;
      if (it.state === 'done') right = '<a class="small-btn' + (s.ocr.usedAt ? '' : ' fill') + '" data-action="open-confirm" href="#/confirm?sample=' + it.key + '"><span>' + (s.ocr.usedAt ? '확인하기' : '일시 입력') + '</span></a>';
      else if (it.state === 'submitted') right = '<span class="chip pending">제출 완료</span>';
      else right = '<span class="small-btn" aria-hidden="true"><span style="border-color:var(--line-input);color:var(--disabled)">확인하기</span></span>';
      var status = it.state === 'done' ? (s.ocr.usedAt ? '인식 완료' : '인식 완료 · 일시 확인 필요') : STEP_LABEL[it.state];
      return '<li class="rrow" style="cursor:default">' + thumb + '<div class="m"><b>사진 ' + (i + 1) + ' · ' + s.label + '</b><span class="num">' + sizeTxt + tags + '</span>' +
        '<span style="color:' + (it.state === 'retry' ? 'var(--st-revise)' : it.state === 'done' && !s.ocr.usedAt ? 'var(--st-revise)' : 'var(--ink-3)') + '">' + (it.state === 'done' || it.state === 'submitted' ? '' : '') + status + '</span>' +
        (it.state !== 'done' && it.state !== 'submitted' ? stepsHtml(it.state, s) : '') +
        '</div>' + right + '</li>';
    }).join('');
    var sum = document.querySelector('[data-role=upload-sum]');
    if (sum) {
      var ready = queue.filter(function (x) { return x.state === 'done'; });
      var busy = queue.filter(function (x) { return x.state !== 'done' && x.state !== 'submitted'; }).length;
      sum.hidden = !queue.length;
      sum.innerHTML = '<span class="num">' + queue.length + '장 중 ' + doneN + '장 인식 완료' + (busy ? ' · ' + busy + '장 처리 중' : '') + '</span>' +
        (ready.length ? '<a class="btn go lg block" href="#/confirm?sample=' + ready[0].key + '">' + (ready.length > 1 ? '첫 장부터 확인하기 (' + ready.length + '장)' : '확인하기') + '</a>' : (busy ? '<span class="btn soft lg block" aria-disabled="true">인식이 끝나면 확인할 수 있어요</span>' : '<a class="btn soft lg block" href="#/list?tab=pending">제출한 증빙 보기</a>'));
    }
  }
  function addToQueue(keys) {
    keys.sort();
    keys.forEach(function (k) { queue.push({ key: k, state: 'uploading' }); });
    persistQueue(); renderQueue(); runQueue();
  }
  function runQueue() {
    var sm = M.samples();
    queue.forEach(function (it, i) {
      if (it.running || it.state === 'done' || it.state === 'submitted') return;
      it.running = true;
      var s = sm[it.key];
      var seq = ['compress'].concat(s.size[0] > 5 ? ['retry'] : []).concat(s.rotated ? ['rotate'] : []).concat(['ocr', 'done']);
      var delay = 350 + i * 120;
      seq.forEach(function (st, k) {
        timers.push(setTimeout(function () { it.state = st; if (st === 'done') delete it.running; persistQueue(); renderQueue(); }, delay + k * 380));
      });
    });
  }
  // 새로고침으로 멈춘 항목 이어서
  queue.forEach(function (it) { delete it.running; });
  if (queue.some(function (it) { return it.state !== 'done' && it.state !== 'submitted'; })) runQueue();

  function openAlbum() {
    var sm = M.samples();
    albumSel = [];
    var tiles = ['s1', 's2', 's3'].map(function (k) {
      var s = sm[k];
      var fake = { img: s.img, merchant: s.merchant, type: s.type, items: s.items, usedAt: s.usedAt, bizNo: s.bizNo, method: s.method, total: s.items.reduce(function (a, b) { return a + b.qty * b.price; }, 0) };
      M.computeAmounts(fake, S.tax);
      return '<button data-sample="' + k + '" aria-pressed="false" aria-label="' + s.label + ' 사진 선택">' + M.receiptFigure(fake, { hideDate: !s.ocr.usedAt, style: s.rotated ? '' : '' }) + '<span class="pick" aria-hidden="true"></span><span class="cap">' + s.label + '</span></button>';
    }).join('');
    overlay('<div class="scrim" data-close><div class="sheet" role="dialog" aria-modal="true" aria-label="앨범에서 선택"><div class="sheet-h"><div><h2>앨범에서 선택</h2><p>영수증 사진을 여러 장 고를 수 있어요</p></div><button class="tb-btn" style="width:48px;height:48px;display:grid;place-items:center" data-action="close" aria-label="닫기">' + ico('x') + '</button></div>' +
      '<div class="sheet-b"><div class="album">' + tiles + '</div></div>' +
      '<div class="sheet-f"><button class="btn go lg" data-action="upload-selected" disabled>사진을 골라 주세요</button></div></div></div>');
  }
  function updateAlbum() {
    document.querySelectorAll('.album [data-sample]').forEach(function (b) {
      var i = albumSel.indexOf(b.dataset.sample);
      b.setAttribute('aria-pressed', i >= 0 ? 'true' : 'false');
      b.querySelector('.pick').textContent = i >= 0 ? (i + 1) : '';
    });
    var up = document.querySelector('[data-action=upload-selected]');
    up.disabled = !albumSel.length;
    up.textContent = albumSel.length ? albumSel.length + '장 올리기' : '사진을 골라 주세요';
  }
  function openCamera() {
    var sm = M.samples();
    var next = ['s1', 's2', 's3'].filter(function (k) { return !queue.some(function (q) { return q.key === k && q.state !== 'submitted'; }); })[0] || 's1';
    var s = sm[next];
    overlay('<div class="zoom" role="dialog" aria-modal="true" aria-label="카메라"><div class="zh"><span>영수증 촬영</span><button data-action="close" aria-label="닫기">' + ico('x') + '</button></div>' +
      '<div class="zb"><div class="vf-frame big">' + M.receiptFigure(M.computeAmounts({ img: s.img, merchant: s.merchant, type: s.type, items: s.items, usedAt: s.usedAt, bizNo: s.bizNo, method: s.method, total: s.items.reduce(function (a, b) { return a + b.qty * b.price; }, 0) }, S.tax), { hideDate: !s.ocr.usedAt }) + '<i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i></div></div>' +
      '<p style="color:#cfd4da;text-align:center;margin:0 0 8px;font-size:14px">네 모서리를 테두리에 맞추면 찍어요</p>' +
      '<div style="display:flex;justify-content:center;padding:8px 0 28px"><button class="shutter" data-action="shoot" data-key="' + next + '" aria-label="찍기"><i></i></button></div></div>');
  }

  /* ---------- U3 인식 결과 확인 ---------- */
  function draftFor(key) {
    if (drafts[key]) return drafts[key];
    var s = M.samples()[key]; if (!s) return null;
    var total = s.items.reduce(function (a, b) { return a + b.qty * b.price; }, 0);
    drafts[key] = { key: key, img: s.img, merchant: s.merchant, bizNo: s.bizNo, usedAt: s.ocr.usedAt ? s.usedAt : '', ocr: s.ocr, items: s.items, total: total, itemsTotal: total, type: s.type, headcount: s.headcount, method: s.method, income: s.income || 'business', purpose: '', memo: '', touched: {} };
    return drafts[key];
  }
  function viewConfirm(q) {
    var key = q.get('sample');
    if (!key) { var first = queue.filter(function (x) { return x.state === 'done'; })[0]; key = first ? first.key : 's1'; }
    var d = draftFor(key);
    if (!d) { location.replace('#/upload'); return null; }
    var miss = !d.usedAt;
    var auto = function (f) { return d.ocr[f] && !d.touched[f] ? '<span class="tag-auto">자동 인식</span>' : (d.touched[f] ? '<span class="tag-fix">수정함</span>' : ''); };
    var types = M.TYPES.map(function (t) { return '<button class="ochip" data-action="type" data-type="' + t + '" aria-pressed="' + (d.type === t) + '"><span>' + (d.type === t ? ico('check') : '') + t + '</span></button>'; }).join('');
    var fakeR = Object.assign({}, d, { items: d.items }); M.computeAmounts(fakeR, S.tax);
    return '<div class="screen has-cta">' + topbar('인식 결과 확인', '#/upload', '<button class="tb-btn" data-action="help" aria-label="도움말">' + ico('chat') + '</button>') +
      '<div class="rc-head"><div class="grow">' +
      '<label class="sr" for="f-merchant">가맹점</label><input id="f-merchant" class="merchant-in" data-field="merchant" value="' + esc(d.merchant) + '" autocomplete="off">' +
      '<div class="amount-in"><label class="sr" for="f-amount">금액</label><input id="f-amount" class="num" data-field="amount" inputmode="numeric" value="' + num(d.total) + '" style="width:' + amtW(num(d.total)) + '"><span>원</span></div>' +
      '<div style="margin-top:2px" id="auto-tags">' + auto('merchant') + '</div></div>' +
      '<button class="thumb-btn" data-action="zoom-photo" aria-label="영수증 사진 크게 보기">' + M.receiptFigure(fakeR, { hideDate: !d.ocr.usedAt }) + '<em>크게 보기</em></button></div>' +
      '<div class="kv"><label class="k" for="f-dt">사용일시</label><input id="f-dt" type="datetime-local" class="kv-input num' + (miss ? ' err' : '') + '" data-field="datetime" value="' + esc(d.usedAt) + '" min="2026-01-01T00:00" max="2026-12-24T23:59" aria-describedby="err-dt"></div>' +
      '<div class="field-err" id="err-dt" ' + (miss ? '' : 'hidden') + '>' + ico('alertLine') + '<span>영수증에서 읽지 못했어요. 직접 입력해 주세요</span></div>' +
      '<div class="kv"><span class="k">결제 수단</span><span class="v">' + esc(d.method) + '</span></div>' +
      '<div class="kv"><span class="k">사업자번호</span><span class="v num">' + esc(d.bizNo) + '</span></div>' +
      '<div id="vat-rows"></div>' +
      '<div class="band" style="margin-top:8px"></div>' +
      '<div id="warn-slot"></div>' +
      '<div class="sec-h"><h2>지출 유형<span class="req">(필수)</span></h2></div>' +
      '<div class="chips" role="group" aria-label="지출 유형">' + types + '</div>' +
      '<div id="type-extra"></div>' +
      '<div class="sec-h"><h2>사용 목적</h2></div>' +
      '<label class="sr" for="f-purpose">사용 목적</label><input id="f-purpose" class="txt" data-field="purpose" placeholder="예: 진로 프로그램 재료 구입" value="' + esc(d.purpose) + '">' +
      '<div class="sec-h" style="padding-top:0"><h2>메모</h2></div>' +
      '<label class="sr" for="f-memo">메모</label><textarea id="f-memo" class="txt" rows="2" data-field="memo" placeholder="관리자에게 남길 말(선택)">' + esc(d.memo) + '</textarea>' +
      foot() +
      '<div class="cta-bar"><button class="btn go lg" data-action="submit">제출하기</button></div></div>';
  }
  function amtW(v) { var d = (v.match(/[0-9]/g) || []).length, c = (v.match(/,/g) || []).length; return 'calc(' + (Math.max(2, d) * 0.64 + c * 0.34).toFixed(2) + 'em + 28px)'; }
  // 금액 입력칸 폭 = 실제 글자 폭 + 안쪽 여백(서체·화면 배율이 달라도 끝자리가 잘리지 않게 그려서 잰다)
  var amtCanvas;
  function fitAmount(el) {
    if (!el) return;
    var cs = getComputedStyle(el);
    amtCanvas = amtCanvas || document.createElement('canvas');
    var cx = amtCanvas.getContext('2d'); cx.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    var txt = el.value || el.placeholder || '0';
    var w = cx.measureText(txt).width + (parseFloat(cs.letterSpacing) || 0) * txt.length;
    el.style.width = Math.ceil(w + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth) + 8) + 'px';
  }
  function currentDraft() { var k = parseHash().q.get('sample'); if (!k) { var f = queue.filter(function (x) { return x.state === 'done'; })[0]; k = f ? f.key : 's1'; } return drafts[k]; }
  function updateConfirm() {
    var d = currentDraft(); if (!d) return;
    var r = { type: d.type, merchant: d.merchant, items: d.items, usedAt: d.usedAt, total: d.total, headcount: d.headcount, income: d.income };
    if (d.type === '강사료') r.rate = (M.byId(S.tax, d.income) || { rate: 3.3 }).rate;
    if (d.type === '교통비') r.total = d.total;
    M.computeAmounts(r, S.tax);
    var vat = document.getElementById('vat-rows');
    if (vat) vat.innerHTML = d.type === '강사료' ? '' : (r.taxFree ? '<div class="kv"><span class="k">공급가액</span><span class="v num">' + won(r.supply) + ' (면세)</span></div>' :
      '<div class="kv"><span class="k">공급가액</span><span class="v num">' + won(r.supply) + '</span></div><div class="kv"><span class="k">부가세</span><span class="v num">' + won(r.vat) + '</span></div>');
    var ws = M.evalWarnings(r, S.rules);
    var slot = document.getElementById('warn-slot');
    if (slot) slot.innerHTML = ws.length ? '<div class="warnbox" role="status"><b>' + ico('alert', 's16') + '검증 규칙에 걸렸어요</b><ul>' + ws.map(function (w) { var ru = M.byId(S.rules, w.rule); return '<li>' + esc(ru.name) + ' — ' + esc(w.label) + '</li>'; }).join('') + '</ul><div style="color:var(--ink-3);margin-top:8px;font-size:13px">제출은 할 수 있어요. 관리자가 사유를 확인해요.</div></div>' : '';
    var ex = document.getElementById('type-extra');
    if (ex) {
      if (d.type === '강사료') {
        ex.innerHTML = '<div class="sec-h" style="padding-top:0"><h2>소득 구분</h2></div><div class="chips" role="group" aria-label="소득 구분">' +
          S.tax.map(function (t) { return '<button class="ochip" data-action="income" data-income="' + t.id + '" aria-pressed="' + (d.income === t.id) + '"><span>' + (d.income === t.id ? ico('check') : '') + t.income + ' ' + t.rate + '%</span></button>'; }).join('') + '</div>' +
          '<div class="taxbox" aria-live="polite"><div class="kv"><span class="k">지급액</span><span class="v num">' + won(r.total) + '</span></div><div class="kv"><span class="k">원천세 (' + r.rate + '%)</span><span class="v num">−' + won(r.withholding) + '</span></div><div class="kv strong total"><span class="k">실지급액</span><span class="v num">' + won(r.net) + '</span></div></div>';
      } else if (d.type === '식비' || d.type === '회의비') {
        ex.innerHTML = '<div class="kv" style="margin:-8px 0 8px"><span class="k">인원</span><span class="stepper"><button data-action="head" data-d="-1" aria-label="인원 줄이기"><span>−</span></button><output class="num" aria-live="polite">' + d.headcount + '명</output><button data-action="head" data-d="1" aria-label="인원 늘리기"><span>+</span></button></span></div>' +
          '<div class="kv" style="margin-top:-8px;margin-bottom:8px"><span class="k">1인 금액</span><span class="v num">' + won(Math.round(r.total / Math.max(1, d.headcount))) + '</span></div>';
      } else ex.innerHTML = '';
    }
    var tags = document.getElementById('auto-tags');
    if (tags) tags.innerHTML = (d.ocr.merchant && !d.touched.merchant ? '<span class="tag-auto">가맹점·금액 자동 인식</span>' : '<span class="tag-fix">직접 수정함</span>') + (d.touched.usedAt ? ' <span class="tag-fix">일시 직접 입력</span>' : '');
  }
  function submitDraft() {
    var d = currentDraft(); if (!d) return;
    var errs = [];
    if (!d.merchant.trim()) errs.push('f-merchant');
    if (!d.usedAt) errs.push('f-dt');
    if (!(d.total > 0)) errs.push('f-amount');
    if (errs.length) {
      var el = document.getElementById(errs[0]);
      if (errs[0] === 'f-dt') { el.classList.add('err'); document.getElementById('err-dt').hidden = false; }
      el.scrollIntoView({ block: 'center' }); el.focus();
      toast('빠진 항목을 채워 주세요');
      return;
    }
    var u = me(), t = M.now();
    var items = d.total === d.itemsTotal ? d.items.map(function (i) { return Object.assign({}, i); }) : [{ name: d.type === '강사료' ? d.items[0].name : '합계 금액', qty: 1, price: d.total }];
    var maxId = S.receipts.reduce(function (m, r) { return Math.max(m, +r.id.slice(1)); }, 0);
    var r = { id: 'R' + (maxId + 1), userId: u.id, groupId: u.groupId, type: d.type, merchant: d.merchant.trim(), bizNo: d.bizNo, usedAt: d.usedAt, headcount: d.type === '식비' || d.type === '회의비' ? d.headcount : 1, items: items, method: d.method, purpose: d.purpose.trim(), memo: d.memo.trim(), img: d.img, ocr: d.ocr, corrected: Object.keys(d.touched), submittedAt: t, status: 'pending', history: [{ at: t, by: u.id, action: 'submit' }], total: d.total };
    if (r.type === '강사료') { r.income = d.income; r.rate = (M.byId(S.tax, d.income) || { rate: 3.3 }).rate; r.bizNo = r.bizNo || '개인'; }
    M.computeAmounts(r, S.tax);
    r.warnings = M.evalWarnings(r, S.rules);
    S.receipts.unshift(r);
    save();
    queue.forEach(function (it) { if (it.key === d.key && it.state === 'done') it.state = 'submitted'; });
    persistQueue();
    delete drafts[d.key];
    location.hash = '#/done/' + r.id;
  }
  function viewDone(id) {
    var r = M.receipt(id);
    if (!r) { location.replace('#/home'); return null; }
    var left = queue.filter(function (x) { return x.state === 'done'; });
    return '<div class="screen">' + topbar('제출 완료', null) +
      '<div class="done" data-role="submit-done"><div class="ok">' + ico('check') + '</div><h1>검수 대기로 제출했어요</h1><p>관리자가 확인하면 알림으로 알려 드려요</p></div>' +
      '<div class="done-card"><div class="kv"><span class="k">가맹점</span><span class="v">' + esc(r.merchant) + '</span></div><div class="kv"><span class="k">사용일시</span><span class="v num">' + M.dtFull(r.usedAt) + '</span></div><div class="kv"><span class="k">금액</span><span class="v num">' + won(r.total) + '</span></div>' +
      (r.type === '강사료' ? '<div class="kv"><span class="k">원천세 · 실지급액</span><span class="v num">' + won(r.withholding) + ' · ' + won(r.net) + '</span></div>' : '') +
      '<div class="kv"><span class="k">지출 유형</span><span class="v">' + r.type + '</span></div><div class="kv"><span class="k">상태</span><span class="v">' + chip('pending') + '</span></div></div>' +
      '<div class="done-actions">' + (left.length ? '<a class="btn go lg" href="#/confirm?sample=' + left[0].key + '">다음 영수증 확인하기 (' + left.length + '장 남음)</a>' : '<a class="btn go lg" href="#/upload">영수증 더 올리기</a>') +
      '<a class="btn line" href="#/receipt/' + r.id + '">제출한 증빙 보기</a><a class="btn soft" href="#/home">홈으로</a></div>' + foot() + '</div>';
  }

  /* ---------- U4 내 증빙 ---------- */
  var TABS = [['all', '전체'], ['pending', '검수 대기'], ['revise', '보완 요청'], ['approved', '승인'], ['rejected', '반려']];
  function listState(q) {
    var tab = q.get('tab') || 'all';
    var m = q.get('m') || '2026-12';
    var all = myReceipts(tab === 'deleted');
    var inMonth = all.filter(function (r) { return r.usedAt.slice(0, 7) === m; });
    var counts = {}; TABS.forEach(function (t) { counts[t[0]] = t[0] === 'all' ? inMonth.filter(function (r) { return r.status !== 'deleted'; }).length : inMonth.filter(function (r) { return r.status === t[0]; }).length; });
    counts.deleted = myReceipts(true).filter(function (r) { return r.status === 'deleted'; }).length;
    var rows = (tab === 'deleted' ? myReceipts(true).filter(function (r) { return r.status === 'deleted'; }) : inMonth.filter(function (r) { return tab === 'all' ? r.status !== 'deleted' : r.status === tab; }))
      .sort(function (a, b) { return a.usedAt < b.usedAt ? 1 : -1; });
    return { tab: tab, m: m, counts: counts, rows: rows, sum: rows.reduce(function (s, r) { return s + r.total; }, 0) };
  }
  function monthNav(st) {
    var ms = ['2026-10', '2026-11', '2026-12'], i = ms.indexOf(st.m);
    function href(m) { return '#/list?tab=' + st.tab + '&m=' + m; }
    return '<div class="monthnav"><button data-action="go" data-href="' + (i > 0 ? href(ms[i - 1]) : '') + '" aria-label="이전 달"' + (i > 0 ? '' : ' disabled') + '>' + ico('back') + '</button><b class="num">2026년 ' + (+st.m.slice(5)) + '월</b><button data-action="go" data-href="' + (i < 2 ? href(ms[i + 1]) : '') + '" aria-label="다음 달"' + (i < 2 ? '' : ' disabled') + '>' + ico('next') + '</button></div>';
  }
  function emptyFor(st) {
    var label = { all: '이 달에 제출한 증빙이 없어요', pending: '검수 대기 중인 증빙이 없어요', revise: '보완 요청이 없어요', approved: '승인된 증빙이 없어요', rejected: '반려된 증빙이 없어요', deleted: '삭제한 증빙이 없어요' }[st.tab];
    return '<li class="empty"><b>' + label + '</b>영수증을 올리면 여기에서 처리 상태를 볼 수 있어요<br><a class="btn go" href="#/upload">영수증 등록</a></li>';
  }
  function tabsHtml(st) {
    var tabs = TABS.slice(); if (st.tab === 'deleted') tabs.push(['deleted', '삭제']);
    return '<nav class="stabs" role="tablist" aria-label="처리 상태">' + tabs.map(function (t) {
      return '<a role="tab" data-tab="' + t[0] + '" href="#/list?tab=' + t[0] + '&m=' + st.m + '" aria-selected="' + (st.tab === t[0]) + '">' + t[1] + '<span class="cnt num">' + st.counts[t[0]] + '</span></a>';
    }).join('') + '</nav>';
  }
  function viewList(q) {
    return listC(listState(q));
  }
  function listC(st) {
    // 고칠 것 먼저: 보완 요청을 맨 위에(2건까지 카드, 나머지는 보완 요청 탭으로), 그 아래 상태 탭과 촘촘한 행
    var rv = myReceipts().filter(function (r) { return r.status === 'revise'; }).sort(function (a, b) { return a.usedAt < b.usedAt ? 1 : -1; });
    var top = rv.length && st.tab !== 'revise' ? '<div class="u4c-fix"><h2>' + ico('alert', 's16') + '고쳐서 다시 제출할 증빙 ' + rv.length + '건</h2>' + rv.slice(0, 2).map(function (r) {
      return '<div class="u4c-card"><div class="u4c-l"><b>' + esc(r.merchant) + '</b><span class="num">' + M.dt(r.usedAt) + ' · ' + won(r.total) + '</span><p>' + esc(r.reviseNote || '') + '</p></div><a class="small-btn navy" href="#/receipt/' + r.id + '?fix=1" aria-label="' + esc(r.merchant) + ' 고치기"><span>고치기</span></a></div>';
    }).join('') + (rv.length > 2 ? '<a class="u4c-more" href="#/list?tab=revise&m=' + st.m + '">보완 요청 ' + rv.length + '건 모두 보기' + ico('next', 's16') + '</a>' : '') + '</div>' : '';
    var rows = st.rows.length ? st.rows.map(function (r) {
      return '<li><a class="u4c-row" data-role="receipt-row" data-merchant="' + esc(r.merchant) + '" data-status="' + r.status + '" href="#/receipt/' + r.id + '">' + chip(r.status) + '<span class="mm"><b>' + esc(r.merchant) + '</b><small class="num">' + M.dt(r.usedAt) + ' · ' + r.type + '</small>' + (r.status === 'revise' && r.reviseNote ? '<span class="note">' + esc(r.reviseNote) + '</span>' : '') + '</span><b class="num">' + won(r.total) + '</b></a></li>';
    }).join('') : emptyFor(st);
    return '<div class="screen has-tabs">' + topbar('내 증빙', null) + top + tabsHtml(st) + monthNav(st) +
      '<div class="u4-sum"><span class="num">' + (st.tab === 'all' ? '' : TABS.concat([['deleted', '삭제']]).filter(function (t) { return t[0] === st.tab; })[0][1] + ' ') + st.rows.length + '건</span><b class="num">' + won(st.sum) + '</b></div>' +
      '<ul class="rows">' + rows + '</ul>' + foot() + tabbar('list') + '</div>';
  }

  /* ---------- U5 증빙 상세 ---------- */
  function viewDetail(id) {
    var r = M.receipt(id), u = me();
    if (!r || r.userId !== u.id) { location.replace('#/list'); return null; }
    var hist = r.history.slice().reverse();
    var keep = (+r.submittedAt.slice(0, 4) + 5) + '-12-31';
    var canDelete = r.status === 'pending' || r.status === 'revise';
    var warns = (r.warnings || []).map(function (w) { return '<span class="chip warn">' + ico('alert', 's16') + esc(w.label) + '</span>'; }).join(' ');
    return '<div class="screen">' + topbar('증빙 상세', '#/list') +
      '<div style="padding:4px 20px 12px"><div style="display:flex;align-items:center;gap:8px;margin-bottom:2px">' + chip(r.status) + '<span style="color:var(--muted);font-size:13px">' + r.id + '</span></div>' +
      '<div style="font-size:15px;color:var(--ink-2)">' + esc(r.merchant) + '</div><div class="num" style="font-size:26px;font-weight:700;letter-spacing:-.4px">' + won(r.total) + '</div></div>' +
      (r.status === 'revise' ? '<div class="revisebox"><b>보완 요청 사유</b>' + esc(r.reviseNote || '') + '</div>' : '') +
      (r.status === 'rejected' ? '<div class="revisebox" style="background:var(--st-rejected-bg)"><b style="color:var(--st-rejected)">반려 사유</b>' + esc((r.history.filter(function (h) { return h.action === 'reject'; }).pop() || {}).note || '') + '</div>' : '') +
      '<button data-action="zoom-photo" data-id="' + r.id + '" style="display:block;margin:0 20px 12px;width:calc(100% - 40px);border-radius:10px;overflow:hidden;position:relative" aria-label="영수증 사진 크게 보기">' + M.receiptFigure(r, { style: 'aspect-ratio:4/3' }) + '<span style="position:absolute;right:8px;bottom:8px;background:#3a3f47;color:#fff;font-size:12px;border-radius:4px;padding:4px 8px;display:flex;gap:4px;align-items:center">' + ico('expand', 's16') + '크게 보기</span></button>' +
      '<div class="kv"><span class="k">사용일시</span><span class="v num">' + M.dtFull(r.usedAt) + '</span></div>' +
      '<div class="kv"><span class="k">지출 유형</span><span class="v">' + r.type + (r.headcount > 1 ? ' · ' + r.headcount + '명' : '') + '</span></div>' +
      (r.type === '강사료' ? '<div class="kv"><span class="k">원천세 (' + r.rate + '%)</span><span class="v num">' + won(r.withholding) + '</span></div><div class="kv"><span class="k">실지급액</span><span class="v num">' + won(r.net) + '</span></div>' :
        '<div class="kv"><span class="k">공급가액 · 부가세</span><span class="v num">' + won(r.supply) + ' · ' + won(r.vat) + '</span></div>') +
      '<div class="kv"><span class="k">결제 수단</span><span class="v">' + esc(r.method) + '</span></div>' +
      (r.purpose ? '<div class="kv"><span class="k">사용 목적</span><span class="v">' + esc(r.purpose) + '</span></div>' : '') +
      (warns ? '<div class="kv"><span class="k">규칙 경고</span><span class="v" style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">' + warns + '</span></div>' : '') +
      '<div class="kv"><span class="k">보관 기한</span><span class="v num">' + keep + '까지 원본 보관</span></div>' +
      '<div class="band" style="margin-top:8px"></div>' +
      '<div class="sec-h"><h2>처리 이력</h2></div><ol class="timeline">' + hist.map(function (h) {
        var p = M.person(h.by) || { name: '-' };
        return '<li><b>' + M.ACTION[h.action] + '</b> <span class="t num">' + M.dtFull(h.at) + ' · ' + esc(p.name) + (p.role ? (p.role === 'super' ? ' (총괄 관리자)' : ' (그룹 관리자)') : '') + '</span>' + (h.note ? '<span class="n">' + esc(h.note) + '</span>' : '') + '</li>';
      }).join('') + '</ol>' +
      (canDelete || r.status === 'revise' ? '<div style="display:grid;gap:8px;padding:4px 20px 20px">' + (r.status === 'revise' ? '<button class="btn go lg" data-action="resubmit" data-id="' + r.id + '">고쳐서 다시 제출</button>' : '') + (canDelete ? '<button class="btn danger" data-action="delete" data-id="' + r.id + '">증빙 삭제</button>' : '') + '</div>' :
        (r.status === 'approved' ? '<p style="padding:0 20px 16px;margin:0;color:var(--muted);font-size:13px">승인된 증빙은 삭제할 수 없어요. 바꿀 내용이 있으면 그룹 관리자에게 알려 주세요.</p>' : '')) +
      foot() + '</div>';
  }
  function openResubmit(id) {
    var r = M.receipt(id);
    overlay('<div class="scrim" data-close><div class="sheet" role="dialog" aria-modal="true" aria-label="고쳐서 다시 제출"><div class="sheet-h"><h2>고쳐서 다시 제출</h2><button class="tb-btn" style="width:48px;height:48px;display:grid;place-items:center" data-action="close" aria-label="닫기">' + ico('x') + '</button></div>' +
      '<div class="sheet-b"><div class="revisebox" style="margin:0 0 16px"><b>보완 요청 사유</b>' + esc(r.reviseNote || '') + '</div>' +
      '<label class="lbl-in" for="rs-purpose">사용 목적</label><input class="in" id="rs-purpose" value="' + esc(r.purpose) + '" style="margin-bottom:12px">' +
      '<label class="lbl-in" for="rs-head">인원</label><input class="in num" id="rs-head" type="number" min="1" max="50" value="' + (r.headcount || 1) + '" style="margin-bottom:12px">' +
      '<label class="lbl-in" for="rs-memo">관리자에게 남길 말</label><textarea class="in" id="rs-memo" rows="3" style="height:auto;padding:12px 16px;margin-bottom:12px">참석자와 목적을 적었어요.</textarea>' +
      '<button class="btn line block" data-action="retake" aria-pressed="false">' + ico('camera') + '사진 다시 찍기</button></div>' +
      '<div class="sheet-f"><button class="btn line" data-action="close">취소</button><button class="btn go" data-action="do-resubmit" data-id="' + id + '">다시 제출</button></div></div></div>');
  }

  /* ---------- U6 내 정보 ---------- */
  function viewMe() {
    var u = me(), g = M.group(u.groupId), mgr = M.person(g.managerId);
    var del = myReceipts(true).filter(function (r) { return r.status === 'deleted'; }).length;
    function sw(key, label) { return '<div class="kv"><span class="k" style="color:var(--ink)">' + label + '</span><label class="switch"><input type="checkbox" data-action="notify" data-key="' + key + '"' + (S.notify[key] ? ' checked' : '') + ' aria-label="' + label + '"><i></i></label></div>'; }
    return '<div class="screen has-tabs me-screen">' + topbar('내 정보', null) +
      '<div style="padding:8px 20px 16px"><div style="font-size:22px;font-weight:700">' + esc(u.name) + '</div><div style="color:var(--ink-3);font-size:14px">' + esc(g.name) + ' · 사용자</div></div>' +
      '<div class="kv"><span class="k">휴대폰</span><span class="v num">' + esc(u.phone) + '</span></div>' +
      '<div class="kv"><span class="k">소속 그룹</span><span class="v">' + esc(g.name) + '</span></div>' +
      '<div class="kv"><span class="k">그룹 관리자</span><span class="v">' + esc(mgr.name) + '</span></div>' +
      '<div class="kv"><span class="k">참여일</span><span class="v num">' + u.joinedAt.replace(/-/g, '.') + '</span></div>' +
      '<div class="kv"><span class="k">그룹 바꾸기</span><button class="textlink" data-action="invite">초대코드 입력</button></div>' +
      '<div class="band" style="margin-top:8px"></div><div class="sec-h"><h2>알림</h2></div>' + sw('status', '처리 결과 알림') + sw('revise', '보완 요청 알림') + sw('weekly', '주간 미제출 알림') +
      '<div class="band" style="margin-top:8px"></div>' +
      '<div class="kv"><span class="k" style="color:var(--ink)">삭제한 증빙</span><a class="textlink" href="#/list?tab=deleted">' + del + '건 보기</a></div>' +
      '<div class="kv"><span class="k" style="color:var(--ink)">계정</span><button class="textlink" data-action="logout">로그아웃</button></div>' +
      foot() + '<div style="height:132px"></div>' + tabbar('me') + '</div>';
  }
  function openInvite() {
    overlay('<div class="scrim" data-close><div class="sheet" role="dialog" aria-modal="true" aria-label="초대코드로 참여"><div class="sheet-h"><div><h2>초대코드로 참여</h2><p>그룹 관리자에게 받은 코드를 넣어 주세요</p></div><button class="tb-btn" style="width:48px;height:48px;display:grid;place-items:center" data-action="close" aria-label="닫기">' + ico('x') + '</button></div>' +
      '<div class="sheet-b"><label class="lbl-in" for="inv">초대코드</label><input class="in" id="inv" placeholder="예: ' + S.groups[3].code + '" autocapitalize="characters" style="margin-bottom:8px"><p class="hint" id="inv-msg" style="margin:0 0 8px" aria-live="polite">한 계정은 한 그룹에만 속할 수 있어요.</p></div>' +
      '<div class="sheet-f"><button class="btn go lg" data-action="join">확인</button></div></div></div>');
  }

  /* ---------- U0 로그인 ---------- */
  var loginStep = 0;
  function viewLogin() {
    var u = S.users[0];
    return '<div class="screen"><header class="apphead"><span class="logo" aria-label="모아영수"><b>모아</b>영수</span></header><div class="login">' +
      '<h1 data-role="page-title">로그인</h1><p class="sub">휴대폰 번호로 간편하게 로그인해요</p>' +
      '<label class="lbl-in" for="ph">휴대폰 번호</label><div class="in-row"><input class="in num" id="ph" inputmode="tel" value="' + u.phone + '"><button class="btn line" data-action="send-code" style="height:48px">' + (loginStep ? '다시 받기' : '인증번호 받기') + '</button></div>' +
      (loginStep ? '<label class="lbl-in" for="code">인증번호</label><input class="in num" id="code" inputmode="numeric" value="482913" style="margin-bottom:16px"><p class="hint">샘플 인증번호가 자동으로 들어갔어요 · 남은 시간 2:59</p>' : '') +
      '<button class="btn go lg block" data-action="login"' + (loginStep ? '' : ' disabled') + '>로그인</button>' +
      '<div style="text-align:center;margin-top:12px"><button class="textlink" data-action="invite">초대코드로 그룹 참여</button></div></div>' + foot() + '</div>';
  }

  /* ---------- 겹침 창 ---------- */
  function overlay(html) { closeOverlays(); var d = document.createElement('div'); d.className = 'ov'; d.innerHTML = html; document.body.appendChild(d); var f = d.querySelector('button,input,textarea'); if (f) f.focus(); document.body.style.overflow = 'hidden'; }
  function closeOverlays() { document.querySelectorAll('.ov').forEach(function (o) { o.remove(); }); document.body.style.overflow = ''; }
  function zoomPhoto(r, hideDate) {
    var z = 1, rot = 0;
    overlay('<div class="zoom" role="dialog" aria-modal="true" aria-label="영수증 사진"><div class="zh"><span>' + esc(r.merchant) + '</span><button data-action="close" aria-label="닫기">' + ico('x') + '</button></div><div class="zb"><div id="zf" style="transition:transform .16s">' + M.receiptFigure(r, { hideDate: hideDate }) + '</div></div>' +
      '<div style="display:flex;justify-content:center;gap:8px;padding:8px 0 24px;color:#fff"><button class="tb-btn" style="color:#fff;width:48px;height:48px" data-action="z" data-z="-1" aria-label="축소">' + ico('zoomOut', 's24') + '</button><button class="tb-btn" style="color:#fff;width:48px;height:48px" data-action="z" data-z="1" aria-label="확대">' + ico('zoomIn', 's24') + '</button><button class="tb-btn" style="color:#fff;width:48px;height:48px" data-action="z" data-z="r" aria-label="회전">' + ico('rotate', 's24') + '</button></div></div>');
    document.querySelector('.ov').addEventListener('click', function (e) {
      var b = e.target.closest('[data-action=z]'); if (!b) return;
      if (b.dataset.z === 'r') rot = (rot + 90) % 360; else z = Math.max(1, Math.min(3, z + (+b.dataset.z) * 0.5));
      document.getElementById('zf').style.transform = 'scale(' + z + ') rotate(' + rot + 'deg)';
    });
  }
  function confirmDialog(title, body, okLabel, onOk, danger) {
    overlay('<div class="scrim center" data-close><div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t">' + title + '</h2><p>' + body + '</p><div class="row"><button class="btn soft" data-action="close">취소</button><button class="btn ' + (danger ? 'danger' : 'go') + '" data-action="dlg-ok">' + okLabel + '</button></div></div></div>');
    document.querySelector('[data-action=dlg-ok]').addEventListener('click', function () { closeOverlays(); onOk(); });
  }

  /* ---------- 이벤트 ---------- */
  document.addEventListener('click', function (e) {
    var scrim = e.target.closest('[data-close]');
    if (scrim && e.target === scrim) { closeOverlays(); return; }
    var a = e.target.closest('[data-action],[data-sample]');
    if (!a) return;
    if (a.hasAttribute('data-sample')) {
      var k = a.dataset.sample, i = albumSel.indexOf(k);
      if (i >= 0) albumSel.splice(i, 1); else albumSel.push(k);
      updateAlbum(); return;
    }
    var act = a.dataset.action, d;
    switch (act) {
      case 'back': e.preventDefault(); if (navCount > 0) { navCount -= 2; history.back(); } else location.hash = a.dataset.fallback; break;
      case 'close': closeOverlays(); break;
      case 'go': if (a.dataset.href) location.hash = a.dataset.href; break;
      case 'notice': toast(myReceipts().filter(function (r) { return r.status === 'revise'; }).length ? '보완 요청 알림이 있어요. 내 증빙에서 확인해 주세요' : '새 알림이 없어요'); break;
      case 'gallery': openAlbum(); break;
      case 'camera': openCamera(); break;
      case 'flash': a.setAttribute('aria-pressed', a.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); toast(a.getAttribute('aria-pressed') === 'true' ? '플래시를 켰어요' : '플래시를 껐어요'); break;
      case 'shoot': closeOverlays(); addToQueue([a.dataset.key]); toast('찍은 사진을 올리고 있어요'); break;
      case 'upload-selected': if (!albumSel.length) return; var sel = albumSel.slice(); closeOverlays(); addToQueue(sel); break;
      case 'help': toast('흐린 항목은 직접 고칠 수 있어요. 고친 항목은 관리자에게 표시돼요'); break;
      case 'type': d = currentDraft(); d.type = a.dataset.type; if (d.type === '교통비') d.headcount = 1; document.querySelectorAll('[data-action=type]').forEach(function (b) { var on = b.dataset.type === d.type; b.setAttribute('aria-pressed', on); b.firstChild.innerHTML = (on ? ico('check') : '') + b.dataset.type; }); updateConfirm(); break;
      case 'income': d = currentDraft(); d.income = a.dataset.income; updateConfirm(); break;
      case 'head': d = currentDraft(); d.headcount = Math.max(1, Math.min(30, d.headcount + (+a.dataset.d))); updateConfirm(); break;
      case 'submit': submitDraft(); break;
      case 'zoom-photo':
        if (a.dataset.id) zoomPhoto(M.receipt(a.dataset.id));
        else { d = currentDraft(); var fr = Object.assign({}, d); M.computeAmounts(fr, S.tax); zoomPhoto(fr, !d.ocr.usedAt); }
        break;
      case 'delete':
        confirmDialog('증빙을 삭제할까요?', '삭제해도 처리 이력은 남아요. 삭제한 증빙은 내 정보 &gt; 삭제한 증빙에서 볼 수 있어요.', '삭제', function () {
          var r = M.receipt(a.dataset.id); r.prevStatus = r.status; r.status = 'deleted'; r.history.push({ at: M.now(), by: me().id, action: 'delete' }); save();
          toast('삭제했어요. 처리 이력은 남아 있어요'); location.hash = '#/list';
        }, true); break;
      case 'resubmit': openResubmit(a.dataset.id); break;
      case 'retake': a.setAttribute('aria-pressed', 'true'); a.innerHTML = ico('check') + '새 사진으로 바꿨어요'; break;
      case 'do-resubmit':
        var r = M.receipt(a.dataset.id);
        r.purpose = document.getElementById('rs-purpose').value.trim();
        r.headcount = Math.max(1, +document.getElementById('rs-head').value || 1);
        r.warnings = M.evalWarnings(r, S.rules);
        r.history.push({ at: M.now(), by: me().id, action: 'resubmit', note: document.getElementById('rs-memo').value.trim() });
        r.status = 'pending'; delete r.reviseNote; save(); closeOverlays(); toast('다시 제출했어요. 검수 대기로 바뀌었어요'); render(); break;
      case 'notify': S.notify[a.dataset.key] = a.checked; save(); toast(a.checked ? '알림을 켰어요' : '알림을 껐어요'); break;
      case 'invite': openInvite(); break;
      case 'join':
        var code = document.getElementById('inv').value.trim().toUpperCase(), msg = document.getElementById('inv-msg');
        var g = S.groups.filter(function (x) { return x.code === code; })[0];
        var u = S.session.user ? me() : S.users[0];
        if (!g) { msg.style.color = 'var(--warn-ink)'; msg.textContent = '맞는 초대코드가 없어요. 다시 확인해 주세요.'; }
        else if (g.id === u.groupId) { msg.style.color = 'var(--go)'; msg.textContent = '\'' + g.name + '\' 그룹에 이미 참여해 있어요.'; }
        else { msg.style.color = 'var(--st-revise)'; msg.textContent = '\'' + g.name + '\' 그룹이에요. 이미 소속된 그룹(' + M.group(u.groupId).name + ')이 있어 바로 옮길 수 없어요. 그룹 관리자에게 이동을 요청해 주세요.'; }
        break;
      case 'logout': confirmDialog('로그아웃할까요?', '다시 로그인하면 기록은 그대로 있어요.', '로그아웃', function () { S.session.user = null; save(); location.hash = '#/login'; }); break;
      case 'send-code': loginStep = 1; render(); toast('인증번호를 보냈어요(샘플)'); break;
      case 'login': S.session.user = S.users[0].id; save(); loginStep = 0; location.hash = '#/home'; break;
    }
  });
  document.addEventListener('input', function (e) {
    var f = e.target.dataset && e.target.dataset.field; if (!f) return;
    var d = currentDraft(); if (!d) return;
    if (f === 'merchant') { d.merchant = e.target.value; d.touched.merchant = true; }
    if (f === 'datetime') { d.usedAt = e.target.value; d.touched.usedAt = true; var ok = !!d.usedAt; e.target.classList.toggle('err', !ok); document.getElementById('err-dt').hidden = ok; }
    if (f === 'amount') { var v = +e.target.value.replace(/[^0-9]/g, ''); d.total = v; e.target.value = v ? num(v) : ''; d.touched.total = true; fitAmount(e.target); updateConfirm(); }
    if (f === 'purpose') d.purpose = e.target.value;
    if (f === 'memo') d.memo = e.target.value;
    if (f !== 'purpose' && f !== 'memo') updateConfirm();
  });
  document.addEventListener('change', function (e) { if (e.target.dataset && e.target.dataset.field === 'amount') { var d = currentDraft(); if (d) e.target.value = num(d.total); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeOverlays(); });
  var navCount = 0;
  window.addEventListener('hashchange', function () { navCount++; });

  document.addEventListener('DOMContentLoaded', function () {
    if (window.DemoKit) DemoKit.reset({ onReset: function () { M.reset(); sessionStorage.clear(); location.hash = '#/home'; location.reload(); } });
  });
  render();
})();
