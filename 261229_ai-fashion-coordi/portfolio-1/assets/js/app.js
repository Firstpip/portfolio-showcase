/* 아침옷장 사용자 앱 — 해시 라우터, 화면, 상태 저장(localStorage 한 키, 관리자와 공용) */
(function () {
  'use strict';
  var S = W.load(); W._state = S;
  var view = document.getElementById('view');
  var layer = document.getElementById('layer');
  var Q = new URLSearchParams(location.search);
  var NOW = '07:42';
  var mobile = window.matchMedia('(max-width: 599px)');
  function commit() { W.save(S); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nw(t) { return String(t).replace(/([^\s·]+(?:·[^\s·]+)+)/g, '<span class="nw">$1</span>'); }   // '카멜·크림'처럼 가운뎃점으로 묶인 말은 줄을 나누지 않음
  function it(id) { return W.byId(id, S.catalog); }
  function img(id, cls) { var x = it(id); return '<img src="' + x.img + '" alt="' + esc(x.name) + '"' + (cls ? ' class="' + cls + '"' : '') + ' loading="lazy">'; }
  var I = window.ICON;

  /* ---------- 틀 크기 ---------- */
  var phone = document.querySelector('.phone');
  function fit() {
    if (mobile.matches) { phone.style.height = ''; phone.style.transform = ''; return; }
    var frameH = Math.min(932, window.innerHeight - 32);
    if (frameH - 24 < 640) { phone.style.height = '664px'; phone.style.transform = 'scale(' + (frameH / 664) + ')'; }
    else { phone.style.height = frameH + 'px'; phone.style.transform = ''; }
  }
  window.addEventListener('resize', fit); fit();

  /* ---------- 공통 조각 ---------- */
  function unread() { return W.INBOX.filter(function (n) { return n.unread && !S.inboxRead[n.id]; }).length; }
  function myRentals() { return S.rentals.filter(function (r) { return r.name === S.session.name; }); }
  function avatar() { return '<span class="avatar"><img src="assets/img/selfie-user.webp" alt=""></span>'; }
  function topBar(title) {
    var n = unread();
    return '<header class="top"><h1 class="title" data-testid="screen-title" tabindex="-1">' + title + '</h1><div class="acts">' +
      '<a class="ibtn" href="#/calendar" aria-label="캘린더">' + I('calendar') + '</a>' +
      '<a class="ibtn" href="#/my/inbox" aria-label="알림함' + (n ? ', 읽지 않은 알림 ' + n + '개' : '') + '">' + I('bell') + (n ? '<span class="badge num">' + n + '</span>' : '') + '</a>' +
      '<a class="ibtn" href="#/my" data-testid="go-my" aria-label="마이">' + avatar() + '</a></div></header>';
  }
  function subBar(fallback, mid, right) {
    return '<header class="sub"><button type="button" class="ibtn" data-act="back" data-fallback="' + (fallback || '#/') + '" aria-label="뒤로">' + I('back') + '</button>' +
      '<span class="mid">' + (mid || '') + '</span>' + (right || '<span style="width:44px"></span>') + '</header>';
  }
  function pageTitle(t, desc) { return '<h1 class="page-title" data-testid="screen-title" tabindex="-1">' + t + '</h1>' + (desc ? '<p class="page-desc">' + desc + '</p>' : ''); }
  function toast(msg) {
    var w = document.getElementById('toasts');
    w.style.bottom = '';
    w.innerHTML = '<div class="toast" role="status" data-testid="toast">' + esc(msg) + '</div>';
    liftToast(w);
    clearTimeout(toast.t); toast.t = setTimeout(function () { w.innerHTML = ''; }, 2500);
  }
  /* 알림이 화면 아래 고정 버튼 줄(.sticky-foot)을 가리지 않게 그 줄 위로 띄운다 */
  function liftToast(w) {
    var t = w.firstChild; if (!t) return;
    var foot = Array.prototype.filter.call(document.querySelectorAll('.sticky-foot'), function (f) { var r = f.getBoundingClientRect(); return r.height && r.bottom > 0 && r.top < innerHeight; })[0];
    if (!foot) return;
    var tr = t.getBoundingClientRect(), fr = foot.getBoundingClientRect(), k = tr.height / t.offsetHeight || 1;
    var over = tr.bottom - (fr.top - 8);
    if (over > 0) w.style.bottom = (parseFloat(getComputedStyle(w).bottom) + over / k) + 'px';
  }
  var lastFocus = null;
  function openLayer(html, center) {
    lastFocus = document.activeElement;
    layer.className = 'layer' + (center ? ' center' : '');
    layer.innerHTML = '<div class="scrim" data-act="close-layer"></div>' + html;
    layer.hidden = false;
    var h = layer.querySelector('h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); }
  }
  function closeLayer() { layer.hidden = true; layer.innerHTML = ''; if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); }
  function confirmBox(title, body, okLabel, onOk, danger) {
    openLayer('<div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t">' + title + '</h2><p>' + body + '</p>' +
      '<div class="btn-row"><button type="button" class="btn sec" data-act="close-layer">취소</button><button type="button" class="btn' + (danger ? ' danger' : '') + '" id="dlg-ok">' + okLabel + '</button></div></div>', true);
    document.getElementById('dlg-ok').onclick = function () { closeLayer(); onOk(); };
  }
  function sheet(html) { openLayer('<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>' + html + '</div>'); }
  function grid4(ids) { return ids.slice(0, 4).map(function (id) { return img(id); }).join(''); }

  /* ---------- 라우터 ---------- */
  var routes = [];
  function route(re, fn, opt) { routes.push({ re: re, fn: fn, opt: opt || {} }); }
  function parseHash() {
    var h = location.hash.replace(/^#/, '') || '/';
    var qi = h.indexOf('?');
    return { path: qi < 0 ? h : h.slice(0, qi), q: new URLSearchParams(qi < 0 ? '' : h.slice(qi + 1)) };
  }
  var depth = 0;
  function render() {
    var r = parseHash();
    closeLayer();
    var rb = document.querySelector('.kit-reset'); if (rb && view.contains(rb)) document.body.appendChild(rb);
    if (!S.session.in && r.path !== '/login') { location.replace('#/login'); return; }
    for (var i = 0; i < routes.length; i++) {
      var m = r.path.match(routes[i].re);
      if (m) {
        var o = routes[i].opt;
        document.body.classList.toggle('has-tabs', !!o.tab);
        setTab(o.tab);
        view.innerHTML = routes[i].fn(m, r.q) || '';
        view.scrollTop = 0; window.scrollTo(0, 0);
        if (routes[i].opt.after) routes[i].opt.after(m, r.q);
        var t = view.querySelector('[data-testid=screen-title]');
        if (t && render.moved) t.focus({ preventScroll: true });
        render.moved = true;
        placeReset();
        return;
      }
    }
    view.innerHTML = subBar('#/') + pageTitle('화면을 찾을 수 없어요') + '<div class="wrap"><a class="btn" href="#/">홈으로</a></div>';
  }
  function setTab(tab) {
    document.querySelectorAll('.tabbar a').forEach(function (a) { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }
  window.addEventListener('hashchange', function () { depth++; render(); });
  function go(h) { location.hash = h; }

  /* ---------- 초기화 버튼(DemoKit) ---------- */
  function placeReset() {
    var b = document.querySelector('.kit-reset'), slot = view.querySelector('.reset-slot');
    if (b && slot) slot.appendChild(b);
  }

  /* =====================================================================
     홈
     ===================================================================== */
  var fb = { key: null, type: null, tags: [] };
  function regenLeft() { if (S.regen.date !== W.todayIso) { S.regen = { date: W.todayIso, used: 0 }; } return Math.max(0, S.params.regenLimit - S.regen.used); }
  function curSet() { return W.OUTFIT_SETS[S.setIdx % W.OUTFIT_SETS.length]; }
  function home() {
    if (!S.profile || !S.profile.season) {
      return topBar('안녕하세요, ' + esc(S.session.name.slice(1)) + '님') +
        '<div class="notice" style="margin-top:8px">' + I('info', 20) + '<span>진단을 마치면 날씨와 진단에 맞춘 오늘 코디 3안을 받을 수 있어요.</span></div>' +
        '<div class="cta"><a class="btn" href="#/onboarding/consent">진단 받기</a></div>';
    }
    var set = curSet(), wear = W.wearHistory(S);
    var html = topBar('안녕하세요, ' + esc(S.session.name.slice(1)) + '님');
    if (!S.bannerClosed) {
      html += '<section class="banner" data-testid="push-banner" aria-label="알림 안내"><button type="button" class="bmain" data-act="banner-go">' + I('bell', 20) + '<b>07:00 알림 전달 실패</b><span class="sr">07:01 재시도도 실패해 홈에서 알려 드려요.</span><u>오늘 코디 보기</u></button>' +
        '<button type="button" class="ibtn" data-act="banner-close" aria-label="배너 닫기">' + I('close', 20) + '</button></section>';
    }
    // 주간 줄
    html += '<div class="week" role="list" aria-label="이번 주 코디 기록">';
    for (var k = -2; k <= 4; k++) {
      var d = W.addDays(W.todayIso, k), p = W.parse(d), worn = wear[d];
      var head = '<span class="w">' + W.dow(d) + '</span><span class="n num">' + p.getUTCDate() + '</span>';
      if (k === 0) {
        html += '<button type="button" class="day today' + (worn ? ' worn' : '') + '" role="listitem" data-act="wear" aria-label="오늘 ' + (worn ? '입은 코디 기록됨' : '입을 코디 기록하기') + '" style="border:0;font:inherit">' + head +
          (worn ? '<span class="th">' + grid4(worn) + '</span>' : '<span class="add">' + I('plus', 20) + '</span>') + '<span class="dot"></span></button>';
      } else {
        html += '<div class="day" role="listitem">' + head + '<span class="th">' + (worn ? grid4(worn) : '') + '</span></div>';
      }
    }
    html += '</div>';
    var wx = W.WEATHER_TODAY;
    html += '<div class="meta"><div class="date"><span>' + W.mdw(W.todayIso) + '</span><small>' + I('bell', 16) + '<span class="num">내일 아침 코디 ' + S.pushTime + ' 도착</span></small></div>' +
      '<div class="row">' + I('sun', 20) + '<span class="num">' + W.deg(wx.low) + ' / ' + W.deg(wx.high) + '</span><span class="sep"></span>' + I('pin', 20) + '<span>' + wx.place + '</span><span class="src">' + wx.src + ' 기준</span></div>' +
      '<div class="row">' + I('calendar', 20) + '<span>내일 팀 송년회 <span class="num">(19:00)</span></span></div></div>';
    // 코디 카드
    html += '<div class="carousel" id="carousel" aria-label="오늘 코디 3안" tabindex="0">';
    set.forEach(function (o, i) {
      html += '<article class="ocard" data-testid="outfit-card" data-i="' + i + '" aria-label="' + (i + 1) + '안">' +
        (i === S.cur ? '<span class="flag">추천 코디</span>' : '') +
        o.map(function (id) { return '<button type="button" class="it" data-testid="item-open" data-act="item" data-id="' + id + '" aria-label="' + esc(it(id).name) + ' 보기">' + img(id) + '</button>'; }).join('') + '</article>';
    });
    html += '</div><div id="oc-detail">' + ocDetail() + '</div>';
    // 다가오는 일정
    var ups = W.CAL_EVENTS.filter(function (e) { return e.kw; });
    html += '<div class="gap-56"></div><div class="sec-h"><h2>다가오는 일정 코디</h2><a href="#/calendar">전체</a></div><div class="upcoming">';
    ups.forEach(function (e) {
      var o = W.eventOutfits(e.purpose, '단정한', e.date)[0];
      html += '<a class="utile" href="#/event?date=' + e.date + '&purpose=' + encodeURIComponent(e.purpose) + '&from=' + e.id + '"><span class="th4">' + o.items.map(function (id) { return img(id); }).join('') + '</span><b>' + e.title + '</b><span class="num">' + W.mdw(e.date) + ' · D-' + W.diffDays(W.todayIso, e.date) + '</span></a>';
    });
    html += '</div><div class="gap-32"></div>';
    return html;
  }
  function ocDetail() {
    var set = curSet(), i = S.cur, key = S.setIdx + '-' + i, done = S.feedback[key], left = regenLeft();
    var worn = S.wear && S.wear.date === W.todayIso && S.wear.key === key;
    var h = '<div class="dots" role="group" aria-label="코디 안 선택">';
    set.forEach(function (o, j) { h += '<button type="button" data-act="dot" data-i="' + j + '" aria-label="' + (j + 1) + '안 보기"' + (j === i ? ' aria-current="true"' : '') + '><i></i></button>'; });
    h += '</div><p class="reason">' + nw(esc(W.OUTFIT_REASONS[S.setIdx % 4][i])) + '</p>';
    h += '<div class="cta btn-row"><button type="button" class="btn sec" data-testid="regen-btn" data-act="regen" aria-disabled="' + (left === 0) + '">' + I('refresh', 20) + '다른 코디 보기</button>' +
      '<button type="button" class="btn" data-testid="wear-cta" data-act="wear" aria-pressed="' + !!worn + '">' + (worn ? I('check', 20) + '오늘 입은 코디' : '이 코디 입기') + '</button></div>';
    if (left === 0) h += '<p class="limit-note">오늘 재생성을 다 썼어요. 내일 ' + S.pushTime + '에 새 코디가 도착해요.</p>';
    if (done) {
      h += '<div class="done-line" data-testid="feedback-done">' + I('check', 20) + '<span>취향에 반영했어요 · ' + esc(done.labels.join(', ')) + '</span><a href="#/my/taste">내 취향</a></div>';
    } else {
      if (fb.key !== key) fb = { key: key, type: null, tags: [] };
      h += '<div class="react"><button type="button" class="chip" data-testid="react-like" data-act="react" data-type="like" aria-pressed="' + (fb.type === 'like') + '">' + I('like', 20) + '좋아요</button>' +
        '<button type="button" class="chip" data-testid="react-dislike" data-act="react" data-type="dislike" aria-pressed="' + (fb.type === 'dislike') + '">' + I('dislike', 20) + '별로예요</button>' +
        '<span class="left num" data-testid="regen-left">오늘 남은 재생성 ' + left + '/' + S.params.regenLimit + '</span></div>';
      if (fb.type) {
        h += '<div class="tags"><p class="q">' + (fb.type === 'like' ? '어떤 점이 좋았나요?' : '어떤 점이 별로였나요?') + ' <span style="font-weight:400;color:var(--ink-3);font-size:13px">여러 개 고를 수 있어요</span></p><div class="grid">';
        W.TAGS[fb.type].forEach(function (t) {
          var on = fb.tags.indexOf(t[0]) >= 0;
          h += '<button type="button" class="chip" data-testid="reason-tag" data-tag="' + t[0] + '" data-act="tag" aria-pressed="' + on + '"><svg data-testid="check-icon" class="ic ck" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' + t[1] + '</button>';
        });
        h += '</div><div class="send"><button type="button" class="btn sec" data-act="react-cancel">취소</button><button type="button" class="btn" data-testid="feedback-submit" data-act="fb-send" aria-disabled="' + (fb.tags.length === 0) + '">보내기</button></div></div>';
      }
    }
    if (done) h += '<div class="react" style="justify-content:flex-end"><span class="left num" data-testid="regen-left">오늘 남은 재생성 ' + left + '/' + S.params.regenLimit + '</span></div>';
    return h;
  }
  function refreshDetail() {
    var el = document.getElementById('oc-detail'); if (el) el.innerHTML = ocDetail();
    document.querySelectorAll('.ocard').forEach(function (c) {
      var f = c.querySelector('.flag'); var i = +c.dataset.i;
      if (i === S.cur && !f) c.insertAdjacentHTML('afterbegin', '<span class="flag">추천 코디</span>');
      if (i !== S.cur && f) f.remove();
    });
  }
  function centerCard(i, smooth) {
    var c = document.getElementById('carousel'); if (!c) return;
    var card = c.children[i]; if (!card) return;
    var x = card.offsetLeft - (c.clientWidth - card.offsetWidth) / 2;
    c.scrollTo({ left: x, behavior: smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  }
  function homeAfter() {
    var c = document.getElementById('carousel'); if (!c) return;
    centerCard(S.cur, false);
    var t;
    c.addEventListener('scroll', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var mid = c.scrollLeft + c.clientWidth / 2, best = 0, bd = 1e9;
        [].forEach.call(c.children, function (card, i) { var cm = card.offsetLeft + card.offsetWidth / 2; var dd = Math.abs(cm - mid); if (dd < bd) { bd = dd; best = i; } });
        if (best !== S.cur) { S.cur = best; commit(); refreshDetail(); }
      }, 90);
    });
    c.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var n = Math.max(0, Math.min(2, S.cur + (e.key === 'ArrowRight' ? 1 : -1))); S.cur = n; commit(); refreshDetail(); centerCard(n, true); }
    });
  }
  route(/^\/$/, home, { tab: 'home', after: homeAfter });

  /* =====================================================================
     옷장
     ===================================================================== */
  var COLS = {
    basic: { name: '내 기본템' },
    work: { name: '출근', ids: ['i03', 'i06', 'i07', 'i09', 'i11', 'i14', 'i17', 'i05', 'i01', 'i08', 'i13'] },
    weekend: { name: '주말', ids: ['i02', 'i04', 'i10', 'i15', 'i19', 'i05', 'i08', 'i16', 'i17'] },
    event: { name: '행사', ids: ['i12', 'i11', 'i13', 'i16', 'i03', 'i01', 'i07', 'i17'] }
  };
  function colIds(k) { return k === 'basic' ? S.basics : COLS[k].ids; }
  route(/^\/closet$/, function () {
    var h = topBar('옷장');
    h += '<nav class="shortcuts" aria-label="바로가기">' +
      '<a href="#/basics"><span class="circ">' + I('hanger', 28) + '</span>기본템 고르기</a>' +
      '<a href="#/my/taste"><span class="circ">' + I('sliders', 28) + '</span>내 취향</a>' +
      '<a href="#/saved"><span class="circ">' + I('heart', 28) + '</span>저장한 코디</a>' +
      '<a href="#/my?sec=rentals"><span class="circ">' + I('bag', 28) + '</span>렌탈 문의</a></nav>';
    h += '<div class="colgrid">';
    Object.keys(COLS).forEach(function (k) {
      var ids = colIds(k);
      h += '<a class="colcard" href="#/closet/' + k + '"><span class="th">' + ids.slice(0, 4).map(function (id) { return img(id); }).join('') + '</span><div class="nm">' + COLS[k].name + '</div><div class="ct num">아이템 ' + ids.length + '개</div></a>';
    });
    h += '<a class="colcard dash" href="#/basics"><span class="th">' + I('plus', 28) + '기본템 고르기</span><div class="nm">&nbsp;</div></a></div><div class="gap-32"></div>';
    return h;
  }, { tab: 'closet' });
  route(/^\/closet\/(\w+)$/, function (m) {
    var k = m[1]; if (!COLS[k]) return '';
    var ids = colIds(k);
    var h = subBar('#/closet', '', k === 'basic' ? '<a class="ibtn" href="#/basics" aria-label="기본템 고르기">' + I('plus') + '</a>' : '') + pageTitle(COLS[k].name, '아이템 ' + ids.length + '개');
    h += '<div class="igrid">' + ids.map(function (id) { var x = it(id); return '<a class="icell" href="#/item/' + id + '"><span class="ph">' + img(id) + '</span><div class="nm">' + x.name + '</div><div class="pr num">' + W.won(x.price) + '</div></a>'; }).join('') + '</div><div class="gap-32"></div>';
    return h;
  });

  /* 기본템 고르기 */
  var pick = null, pickCat = '전체';
  route(/^\/basics$/, function (m, q) {
    if (!pick) pick = S.basics.slice();
    var cats = ['전체'].concat(W.VOCAB.category);
    var list = S.catalog.filter(function (x) { return W.recEligible(x, S.config.gender) && (pickCat === '전체' || x.category === pickCat); });
    var from = q.get('from');
    var h = subBar(from === 'report' ? '#/report' : '#/closet') + pageTitle('기본템 고르기', '자주 입는 옷을 고르면 오늘 코디에 먼저 넣어요.');
    h += '<div class="chips-x" role="group" aria-label="분류">' + cats.map(function (c) { return '<button type="button" class="chip" data-act="pick-cat" data-c="' + c + '" aria-pressed="' + (c === pickCat) + '">' + c + '</button>'; }).join('') + '</div>';
    h += '<div class="igrid">' + list.map(function (x) {
      var on = pick.indexOf(x.id) >= 0;
      return '<button type="button" class="icell" role="checkbox" aria-checked="' + on + '" data-act="pick" data-id="' + x.id + '"><span class="ph">' + img(x.id) + '</span><span class="box">' + I('check', 16) + '</span><div class="nm">' + x.name + '</div><div class="pr">' + x.category + ' · ' + x.color + '</div></button>';
    }).join('') + '</div>';
    h += '<div class="sticky-foot"><div style="font-size:13px;color:var(--ink-3);margin-bottom:8px" class="num" id="pick-n">' + pick.length + '개 선택</div><div class="btn-row"><button type="button" class="btn sec" data-act="pick-later" data-from="' + (from || '') + '">나중에</button><button type="button" class="btn" data-act="pick-save" data-from="' + (from || '') + '">저장</button></div></div>';
    return h;
  });

  /* =====================================================================
     아이템 상세 · 제휴몰 · 렌탈 문의
     ===================================================================== */
  route(/^\/item\/(\w+)$/, function (m) {
    var x = it(m[1]); if (!x) return '';
    var worn = 0, wh = W.wearHistory(S); Object.keys(wh).forEach(function (d) { if (d.slice(0, 7) === '2026-12' && wh[d].indexOf(x.id) >= 0) worn++; });
    var h = subBar('#/', '', '');
    h += '<div class="hero-img">' + img(x.id) + '</div>';
    h += '<h1 class="page-title" data-testid="screen-title" tabindex="-1" style="margin-top:20px">' + x.name + '</h1><p class="page-desc">' + x.category + ' · ' + x.mood + ' · ' + W.MALLS.filter(function (ml) { return ml.id === x.mall; })[0].name + ' 대표 판매</p>';
    h += '<div class="kpis"><div class="kpi"><span>가격</span><b class="num">' + W.won(x.price) + '</b></div><div class="kpi"><span>12월에 입은 날</span><b class="num">' + worn + '일</b></div><div class="kpi"><span>맞는 기온</span><b class="num">' + W.THICK_RANGE[x.thickness] + '</b></div></div>';
    h += '<ul class="taglist" aria-label="아이템 태그">' + ['color', 'silhouette', 'material', 'thickness'].map(function (k) { return '<li>' + W.VOCAB_LABEL[k] + ' ' + x[k] + '</li>'; }).join('') + '</ul>';
    h += '<div class="gap-32"></div><div class="sec-h"><h2>구매 가능한 제휴몰</h2></div><ul class="rows">';
    var malls = W.MALLS.slice().sort(function (a, b) { return (b.id === x.mall) - (a.id === x.mall); });
    malls.forEach(function (ml) {
      h += '<li><button type="button" class="rowi" data-testid="affiliate-btn" data-act="mall" data-mall="' + ml.id + '" data-id="' + x.id + '"><span class="logo-c">' + ml.name.slice(0, 1) + '</span><span class="tx"><small class="num">' + W.won(W.mallPrice(x, ml.id)) + ' · ' + ml.ship + '</small><b>' + ml.name + '에서 보기</b></span>' + I('chevR', 20) + '</button></li>';
    });
    h += '</ul><div class="gap-24"></div><div class="wrap"><a class="btn sec" href="#/rental/new?item=' + x.id + '" data-testid="rental-open">' + I('bag', 20) + '렌탈 문의</a><p style="font-size:13px;color:var(--ink-3);line-height:18px;margin:8px 0 0">행사 하루만 빌리고 싶다면 문의를 남겨 주세요. 운영자가 가능 여부를 안내해요.</p></div><div class="gap-32"></div>';
    return h;
  });
  function mallSheet(mid, id) {
    var ml = W.MALLS.filter(function (x) { return x.id === mid; })[0], x = it(id);
    var url = 'https://' + ml.domain + '/p/' + id + '?utm_source=achimotjang&utm_medium=app&utm_campaign=outfit_20261229&utm_content=' + id;
    sheet('<h2>' + W.jw(ml.name, '로') + ' 이동할까요?</h2><p>' + x.name + ' 상품 페이지가 ' + ml.name + ' 앱이나 웹에서 열려요. 어느 코디에서 이동했는지 알 수 있도록 추적 값이 붙어요.</p><div class="url">' + esc(url) + '</div>' +
      '<div class="btn-row"><button type="button" class="btn sec" data-act="close-layer">취소</button><button type="button" class="btn" data-act="mall-go" data-id="' + id + '" data-mall="' + mid + '">' + I('external', 20) + '이동</button></div>');
  }
  var rentalForm = {};
  route(/^\/rental\/new$/, function (m, q) {
    var x = it(q.get('item') || 'i01');
    rentalForm = { item: x.id, method: '전화' };
    var h = subBar('#/item/' + x.id) + pageTitle('렌탈 문의', '운영자가 연락처로 대여 가능 여부와 방법을 직접 안내해요.');
    h += '<div class="summary-item">' + img(x.id) + '<div><b>' + x.name + '</b><span class="num">' + W.won(x.price) + ' · ' + x.category + '</span></div></div>';
    h += '<form id="rental-form" novalidate>' +
      '<div class="field"><label for="r-date">희망 날짜</label><input class="inp num" id="r-date" type="date" data-testid="rental-date" min="2026-12-30" max="2027-03-31" aria-describedby="e-date"><div class="err" id="e-date" role="alert"></div></div>' +
      '<div class="field"><span class="lb" id="m-lb">연락 방법</span><div class="seg" role="radiogroup" aria-labelledby="m-lb"><button type="button" class="chip" role="radio" data-act="r-method" data-v="전화" aria-checked="true">' + I('check', 16, 'ck') + '전화</button><button type="button" class="chip" role="radio" data-act="r-method" data-v="카카오톡" aria-checked="false">' + I('check', 16, 'ck') + '카카오톡</button></div></div>' +
      '<div class="field"><label for="r-contact">연락처</label><input class="inp num" id="r-contact" type="tel" inputmode="tel" data-testid="rental-contact" placeholder="010-0000-0000" autocomplete="tel" aria-describedby="e-contact"><div class="err" id="e-contact" role="alert"></div></div>' +
      '<div class="field"><label for="r-note">요청 사항 <span style="font-weight:400;color:var(--ink-3)">(선택)</span></label><textarea class="inp" id="r-note" data-testid="rental-note" maxlength="200" placeholder="사이즈, 받는 시간 등"></textarea></div>' +
      '<div class="notice">' + I('info', 20) + '<span>앱에서 결제·배송을 하지 않아요. 문의 1건마다 운영자가 확인해 연락드려요.</span></div>' +
      '<div class="cta"><button type="submit" class="btn" data-testid="rental-submit">문의 보내기</button></div></form><div class="gap-32"></div>';
    return h;
  }, { after: function () {
    var f = document.getElementById('rental-form');
    f.addEventListener('submit', function (e) { e.preventDefault(); submitRental(); });
    ['r-date', 'r-contact'].forEach(function (id) { document.getElementById(id).addEventListener('input', function () { validateRental(id); }); });
  } });
  function validateRental(only) {
    var ok = true, d = document.getElementById('r-date'), c = document.getElementById('r-contact');
    function set(el, errId, msg) { if (only && only !== el.id) return; var e = document.getElementById(errId); e.innerHTML = msg ? I('alert', 16) + msg : ''; el.setAttribute('aria-invalid', msg ? 'true' : 'false'); }
    var dv = d.value, dm = !dv ? '희망 날짜를 골라 주세요' : dv < '2026-12-30' ? '내일(12월 30일) 이후 날짜를 골라 주세요' : '';
    var cv = c.value.replace(/\s/g, ''), cm = !cv ? '연락처를 입력해 주세요' : !/^01[016789]-?\d{3,4}-?\d{4}$/.test(cv) ? '휴대폰 번호 형식으로 입력해 주세요 (예: 010-1234-5678)' : '';
    if (dm || cm) ok = false;
    set(d, 'e-date', dm); set(c, 'e-contact', cm);
    return ok;
  }
  function submitRental() {
    if (!validateRental()) { var bad = document.querySelector('[aria-invalid=true]'); if (bad) bad.focus(); return; }
    var c = document.getElementById('r-contact').value.replace(/\D/g, '');
    var n = 1201 + S.rentals.length;
    var r = { id: 'RQ-' + n, at: W.todayIso, name: S.session.name, item: rentalForm.item, want: document.getElementById('r-date').value, method: rentalForm.method, phone: c.slice(0, 3) + '-****-' + c.slice(-4), note: document.getElementById('r-note').value.trim(), status: '접수', memo: '' };
    S.rentals.push(r); commit();
    go('#/rental/done/' + r.id);
  }
  route(/^\/rental\/done\/([\w-]+)$/, function (m) {
    var r = S.rentals.filter(function (x) { return x.id === m[1]; })[0]; if (!r) return '';
    var x = it(r.item);
    return subBar('#/') + '<div data-testid="rental-done"><div class="done-box"><span class="mark">' + I('check', 28) + '</span><h2 data-testid="screen-title" tabindex="-1">문의를 보냈어요</h2><p>운영자가 확인하면 ' + W.jw(r.method, '로') + ' 연락드려요. 진행 상태는 마이 › 렌탈 문의에서 볼 수 있어요.</p></div>' +
      '<dl class="dl"><div><dt>문의 번호</dt><dd class="num">' + r.id + '</dd></div><div><dt>아이템</dt><dd>' + x.name + '</dd></div><div><dt>희망 날짜</dt><dd class="num">' + W.mdw(r.want) + '</dd></div><div><dt>연락</dt><dd class="num">' + r.method + ' · ' + r.phone + '</dd></div><div><dt>상태</dt><dd><span class="st s0">접수</span></dd></div></dl>' +
      '<div class="cta btn-row"><a class="btn sec" href="#/">홈으로</a><a class="btn" href="#/my" data-testid="go-my">마이에서 확인하기</a></div></div><div class="gap-32"></div>';
  });

  /* =====================================================================
     이벤트 코디(버튼 대화)
     ===================================================================== */
  var ev = null;
  function evReset(q) {
    ev = { date: null, purpose: null, mood: null, from: null, pickDate: false, title: null, kept: [], savedId: null, prev: {} };
    if (q && q.get('date')) {
      ev.date = q.get('date'); ev.purpose = q.get('purpose'); ev.from = q.get('from');
      var ce = W.CAL_EVENTS.filter(function (e) { return e.id === ev.from; })[0]; if (ce) ev.title = ce.title;
    }
  }
  function evStep() { return !ev.date ? 1 : !ev.purpose ? 2 : !ev.mood ? 3 : 4; }
  function dateOptions() {
    var det = W.CAL_EVENTS.filter(function (e) { return e.kw; }).slice(0, 2);
    var o = det.map(function (e) { return { date: e.date, label: W.mdw(e.date), sub: e.title + ' · 감지한 일정', purpose: e.purpose, from: e.id, title: e.title }; });
    o.push({ date: '2027-01-02', label: W.mdw('2027-01-02'), sub: '이번 주말' });
    return o;
  }
  function chipBtn(act, v, label, on, extra) { return '<button type="button" class="chip" data-act="' + act + '" data-v="' + esc(v) + '"' + (extra || '') + ' aria-pressed="' + !!on + '">' + label + '</button>'; }
  function dateGrid() {
    var h = '<div class="date-grid">';
    for (var k = 1; k <= 28; k++) { var d = W.addDays(W.todayIso, k), p = W.parse(d); h += '<button type="button" class="chip num" data-act="ev-date" data-v="' + d + '" aria-pressed="false"><b>' + (p.getUTCMonth() + 1) + '/' + p.getUTCDate() + '</b>' + W.dow(d) + '</button>'; }
    return h + '</div>';
  }
  function evHead() {
    var t = ev.title || (ev.purpose ? ev.purpose : '');
    return t;
  }
  function evResults() {
    var w = W.weatherFor(ev.date), outs = W.eventOutfits(ev.purpose, ev.mood, ev.date), kept = ev.kept || [];
    var h = '<div class="ev-weather" style="margin-top:24px"><div class="t">' + I('sun', 24) + '<span class="num">' + W.deg(w.low) + ' / ' + W.deg(w.high) + '</span></div><small class="num">' + W.mdw(ev.date) + ' · ' + w.src + '</small></div>' +
      '<p class="page-desc" style="color:var(--ink)">' + esc((ev.title || ev.purpose)) + '에 맞춰 ' + ev.mood + ' 분위기로 3안을 골랐어요. 마음에 드는 안만 저장해도 돼요.</p>';
    outs.forEach(function (o, i) {
      var on = kept.indexOf(i) >= 0;
      h += '<article class="res-card"><div class="lbl">' + (i + 1) + '안</div><div class="g">' + o.items.map(function (id) { return '<button type="button" data-act="item" data-id="' + id + '" aria-label="' + esc(it(id).name) + ' 보기">' + img(id) + '</button>'; }).join('') + '</div><p class="why">' + esc(o.reason) + '</p>' +
        '<div class="acts"><button type="button" class="chip keep" data-act="ev-keep" data-i="' + i + '" aria-pressed="' + on + '" data-testid="event-keep">' + I(on ? 'check' : 'heart', 18) + '<span>' + (on ? (i + 1) + '안 저장됨' : '이 안 저장') + '</span></button></div></article>';
    });
    h += '<div class="sticky-foot"><div class="btn-row"><button type="button" class="btn sec" data-act="ev-restart">처음부터</button><button type="button" class="btn" data-act="ev-save" data-testid="event-save">' + (kept.length ? '저장한 코디 보기' : '3안 모두 저장') + '</button></div></div>';
    return h;
  }
  function eventScreen(m, q) {
    if (!ev || q.get('date') || q.get('new')) evReset(q);
    return '<div data-testid="screen-event">' + eventFlow() + '</div>';
  }
  /* 질문 한 화면씩: 고른 답은 위 요약 칩(눌러서 바꾸기), 선택지는 고르는 카드 */
  function eventFlow() {
    var st = evStep();
    var h = topBar('이벤트 코디');
    h += '<div class="steps3" role="img" aria-label="' + Math.min(st, 3) + '/3단계">' + [1, 2, 3].map(function (n) { return '<i class="' + (n < st ? 'on' : n === st ? 'cur' : '') + '"></i>'; }).join('') + '</div>';
    var ans = [];
    if (ev.date) ans.push('<button type="button" data-act="ev-edit" data-k="date" aria-label="날짜 바꾸기">날짜 <b class="num">' + W.mdw(ev.date) + '</b>' + I('edit', 16) + '</button>');
    if (ev.purpose) ans.push('<button type="button" data-act="ev-edit" data-k="purpose" aria-label="목적 바꾸기">목적 <b>' + esc(ev.purpose) + '</b>' + I('edit', 16) + '</button>');
    if (ev.mood) ans.push('<button type="button" data-act="ev-edit" data-k="mood" aria-label="분위기 바꾸기">분위기 <b>' + esc(ev.mood) + '</b>' + I('edit', 16) + '</button>');
    if (ans.length) h += '<div class="answered">' + ans.join('') + '</div>';
    if (st === 4) return h + evResults();
    var q = ['', '언제 입을 코디인가요?', '어떤 자리인가요?', '어떤 분위기로 입고 싶나요?'][st];
    var prev = (ev.prev || {})[['', 'date', 'purpose', 'mood'][st]];
    h += '<h2 class="qtitle"><span class="num qn">' + st + '/3</span>' + q + '</h2><ul class="opts" role="list">';
    function row(act, v, b, s, extra) { var on = prev && prev === v; return '<li><button type="button" class="opt" data-act="' + act + '" data-v="' + esc(v) + '"' + (extra || '') + ' aria-pressed="' + !!on + '"><span class="rd">' + I('check', 16) + '</span><span class="tx"><b>' + b + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span></button></li>'; }
    if (st === 1) {
      if (ev.pickDate) h += '</ul><div class="wrap">' + dateGrid() + '</div><ul class="opts">';
      else { dateOptions().forEach(function (o) { h += row('ev-date', o.date, '<span class="num">' + o.label + '</span>', o.sub, o.from ? ' data-from="' + o.from + '"' : ''); }); h += row('ev-pickdate', '', '다른 날짜 고르기', '오늘부터 4주 안의 날짜'); }
    } else if (st === 2) W.PURPOSES.forEach(function (p) { h += row('ev-purpose', p, p, W.PURPOSE_NOTE[p]); });
    else W.MOODS.forEach(function (p) { h += row('ev-mood', p, p, W.MOOD_NOTE[p]); });
    h += '</ul>';
    if (ev.date) { var w = W.weatherFor(ev.date); h += '<div class="ev-hint">' + I('sun', 20) + '<span class="num"><b>' + W.mdw(ev.date) + ' ' + W.deg(w.low) + ' / ' + W.deg(w.high) + '</b> · ' + w.src + '. 이 기온에 맞는 두께로 골라요.</span></div>'; } else if (!ev.pickDate) h += '<div class="ev-hint">' + I('calendar', 20) + '<span>캘린더에서 찾은 행사 일정을 먼저 보여 드려요. 날짜를 고르면 그날 예보(없으면 평년 기온)에 맞춰 두께를 골라요.</span></div>';
    return h + '<div class="gap-32"></div>';
  }
  route(/^\/event$/, eventScreen, { tab: 'event' });

  /* =====================================================================
     저장한 이벤트 코디
     ===================================================================== */
  function savedOutfits(e) { return e.outfits || W.eventOutfits(e.purpose, e.mood, e.date).map(function (o) { return o.items; }); }
  route(/^\/saved$/, function () {
    var list = S.saved.slice().sort(function (a, b) { return b.savedAt.localeCompare(a.savedAt) || b.id.localeCompare(a.id); });
    var h = topBar('코디');
    h += '<div class="sec-h" style="margin-top:4px"><h2 class="num">저장한 이벤트 코디 ' + list.length + '</h2><a href="#/event?new=1">새로 만들기</a></div>';
    if (!list.length) return h + '<div class="done-box"><p>저장한 이벤트 코디가 없어요.</p><div class="gap-16"></div><a class="btn" href="#/event?new=1">이벤트 코디 만들기</a></div>';
    h += '<div>' + list.map(function (e) {
      var o = savedOutfits(e)[0], dd = W.diffDays(W.todayIso, e.date);
      return '<a class="sv" href="#/saved/' + e.id + '"><span class="th">' + grid4(o) + '</span><span class="tx"><b>' + esc(e.title) + '</b><small class="num">' + W.mdw(e.date) + ' · ' + e.purpose + ' · ' + e.mood + '</small><small class="num">' + W.md(e.savedAt) + ' 저장 · 3안</small></span><span class="dday num">' + (dd > 0 ? 'D-' + dd : dd === 0 ? '오늘' : '지남') + '</span></a>';
    }).join('') + '</div><div class="gap-32"></div>';
    return h;
  }, { tab: 'saved' });
  var savedTab = 'outfit';
  route(/^\/saved\/(\w+)$/, function (m) {
    var e = S.saved.filter(function (x) { return x.id === m[1]; })[0];
    if (!e) return subBar('#/saved') + pageTitle('삭제된 코디예요') + '<div class="wrap"><a class="btn" href="#/saved">코디 목록으로</a></div>';
    var outs = savedOutfits(e), w = W.weatherFor(e.date), dd = W.diffDays(W.todayIso, e.date);
    var items = []; outs.forEach(function (o) { o.forEach(function (id) { if (items.indexOf(id) < 0) items.push(id); }); });
    var h = subBar('#/saved', '', '<button type="button" class="ibtn" data-act="saved-del" data-id="' + e.id + '" aria-label="이 코디 삭제">' + I('trash') + '</button>');
    h += '<div class="trip-head"><h1 data-testid="screen-title" tabindex="-1">' + esc(e.title) + '</h1>' +
      '<div class="ln">' + I('calendar', 20) + '<span class="num">' + W.mdw(e.date) + '</span></div>' + (e.place ? '<div class="ln">' + I('pin', 20) + '<span>' + esc(e.place) + '</span></div>' : '') +
      '<div class="ln">' + I('doc', 20) + '<span>' + e.purpose + ' · ' + e.mood + '</span></div></div>';
    h += '<div class="kpis"><div class="kpi big"><span>남은 날</span><b class="num">' + (dd > 0 ? 'D-' + dd : dd === 0 ? '오늘' : '지남') + '</b></div><div class="kpi big"><span>아침 최저</span><b class="num">' + W.deg(w.low) + '</b></div><div class="kpi big"><span>코디</span><b class="num">' + (e.nos ? e.nos.join('·') + '안' : '3안') + '</b></div></div>';
    h += '<div class="tabs" role="tablist"><button type="button" role="tab" data-act="saved-tab" data-v="outfit" aria-selected="' + (savedTab === 'outfit') + '">코디<span class="num">' + outs.length + '</span></button><button type="button" role="tab" data-act="saved-tab" data-v="items" aria-selected="' + (savedTab === 'items') + '">아이템<span class="num">' + items.length + '</span></button></div>';
    if (savedTab === 'outfit') {
      h += '<div class="daytitle num">' + W.fmt(e.date) + '</div><div class="meta" style="padding-top:8px"><div class="row" style="margin-top:0">' + (e.place ? I('pin', 20) + '<span>' + esc(e.place.split(' ')[0]) + '</span><span class="sep"></span>' : '') + I('sun', 20) + '<span class="num">' + W.deg(w.low) + ' / ' + W.deg(w.high) + '</span><span class="src">' + w.src + '</span></div></div>';
      h += '<div class="outfit-mini-grid">' + outs.map(function (o, i) { return '<a class="omini-w" href="#/item/' + o[0] + '" aria-label="' + (e.nos ? e.nos[i] : i + 1) + '안 첫 아이템 보기"><span class="omini">' + grid4(o) + '</span><span class="lab">' + (e.nos ? e.nos[i] : i + 1) + '안</span></a>'; }).join('') + '</div><div class="gap-56"></div>';
    } else {
      h += '<div class="igrid">' + items.map(function (id) { var x = it(id); return '<a class="icell" href="#/item/' + id + '"><span class="ph">' + img(id) + '</span><div class="nm">' + x.name + '</div><div class="pr num">' + W.won(x.price) + '</div></a>'; }).join('') + '</div><div class="gap-32"></div>';
    }
    return h;
  });

  /* =====================================================================
     캘린더(읽기 전용)
     ===================================================================== */
  var calMonth = '2026-12';
  route(/^\/calendar$/, function () {
    var h = topBar('캘린더');
    if (!S.calLinked) {
      return h + '<div class="done-box" style="padding-top:32px"><span class="mark" style="background:var(--tile);color:var(--ink)">' + I('calendar', 28) + '</span><h2>기기 캘린더를 연결해 주세요</h2><p>결혼식·면접 같은 일정을 찾아 14일 전과 3일 전에 코디를 제안해요. 캘린더는 읽기만 하고 수정하지 않아요.</p></div><div class="cta"><button type="button" class="btn" data-act="cal-link">캘린더 연결</button></div>';
    }
    var y = +calMonth.slice(0, 4), mo = +calMonth.slice(5), first = W.dt(y, mo, 1), days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    var wear = W.wearHistory(S);
    h += '<div class="mon-h"><button type="button" class="ibtn" data-act="cal-mon" data-v="2026-12" aria-label="이전 달"' + (calMonth === '2026-12' ? ' aria-disabled="true"' : '') + '>' + I('chevL') + '</button><b class="num">' + y + '년 ' + mo + '월</b><button type="button" class="ibtn" data-act="cal-mon" data-v="2027-01" aria-label="다음 달"' + (calMonth === '2027-01' ? ' aria-disabled="true"' : '') + '>' + I('chevR') + '</button></div>';
    h += '<div class="cal" role="grid" aria-label="' + y + '년 ' + mo + '월">' + W.DOW.map(function (d) { return '<div class="wd">' + d + '</div>'; }).join('');
    for (var b = 0; b < first.getUTCDay(); b++) h += '<div></div>';
    for (var d = 1; d <= days; d++) {
      var ds = W.iso(W.dt(y, mo, d)), wr = wear[ds], evs = W.CAL_EVENTS.filter(function (e) { return e.date === ds; });
      h += '<div class="cell' + (ds === W.todayIso ? ' today' : '') + '"><span class="dn num">' + d + '</span>' + (wr ? '<span class="mini">' + grid4(wr) + '</span>' : '') + (evs.length ? '<span class="evdot">' + (evs[0].kw ? '● ' : '') + esc(evs[0].title) + '</span>' : '') + '</div>';
    }
    h += '</div>';
    var decDays = Object.keys(wear).filter(function (k) { return k.slice(0, 7) === '2026-12'; });
    var cnt = {}; decDays.forEach(function (k) { wear[k].forEach(function (id) { cnt[id] = (cnt[id] || 0) + 1; }); });
    var top = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || a.localeCompare(b); })[0];
    var det = W.CAL_EVENTS.filter(function (e) { return e.kw; });
    h += '<div class="stats"><div class="stat"><span>12월 기록</span><b class="num">' + decDays.length + '일</b></div><div class="stat"><span>많이 입은 옷</span>' + img(top) + '</div><div class="stat"><span>감지한 일정</span><b class="num">' + det.length + '건</b></div></div>';
    h += '<div class="gap-32"></div><div class="sec-h"><h2>다가오는 일정</h2><span style="font-size:13px;color:var(--ink-3)">읽기 전용</span></div>';
    W.CAL_EVENTS.forEach(function (e) {
      var p = W.parse(e.date), sg = W.suggestions(e);
      h += '<button type="button" class="evrow" data-testid="calendar-event" data-act="cal-ev" data-id="' + e.id + '"><span class="dd"><b class="num">' + p.getUTCDate() + '</b><span>' + (p.getUTCMonth() + 1) + '월 ' + W.dow(e.date) + '</span></span><span class="tx"><b>' + esc(e.title) + '</b><small class="num">' + (e.time ? e.time + ' · ' : '') + 'D-' + W.diffDays(W.todayIso, e.date) + '</small>' +
        (sg ? '<span class="kw">' + I('check', 14) + e.kw + ' 감지</span><small class="num"><span class="nw">D-14 ' + W.md(sg.d14) + ' ' + sg.s14 + '</span> · <span class="nw">D-3 ' + W.md(sg.d3) + ' ' + sg.s3 + '</span></small>' : '') + '</span>' + I('chevR', 20) + '</button>';
    });
    h += '<div class="foot" style="padding-top:20px">기기 캘린더와 읽기 전용으로 연결됨 · 일정을 바꾸거나 지우지 않아요<div class="gap-8"></div><button type="button" class="link-btn" data-act="cal-unlink">연결 해제</button></div>';
    return h;
  }, { tab: 'calendar' });

  /* =====================================================================
     마이와 하위 화면
     ===================================================================== */
  route(/^\/my$/, function () {
    var p = S.profile || {}, mr = myRentals().length, n = unread();
    var h = subBar('#/', '마이') + '<h1 class="sr" data-testid="screen-title" tabindex="-1">마이</h1>';
    h += '<div class="acct">' + avatar() + '<div class="tx"><b>' + esc(S.session.name) + '</b><small class="num">' + (S.session.provider === 'kakao' ? '카카오' : 'Apple') + ' 계정 연결 · <span class="nw">' + W.md(S.session.joined) + ' 가입</span></small></div><button type="button" class="chip" data-act="logout">' + I('logout', 18) + '로그아웃</button></div>';
    if (p.season) h += '<div class="dx"><a href="#/report"><span>퍼스널컬러</span><b>' + p.season + '</b></a><a href="#/report"><span>체형</span><b>' + W.BODY[p.body] + '</b></a></div>';
    var rl = myRentals().slice().reverse();
    h += '<section class="my-rentals" id="my-rentals" aria-labelledby="mr-h"><div class="sec-h"><h2 id="mr-h" class="num">렌탈 문의 ' + mr + '</h2><a href="#/closet">아이템 보기</a></div>' +
      (rl.length ? '<ul class="rows">' + rl.map(function (r) { var x = it(r.item); return '<li><button type="button" class="rowi" data-act="my-rental" data-id="' + r.id + '"><span class="summary-item" style="margin:0;padding:0;border:0">' + img(r.item) + '</span><span class="tx"><small class="num">' + r.id + ' · ' + W.md(r.at) + ' 문의</small><b>' + x.name + '</b><small class="num">희망 ' + W.mdw(r.want) + '</small></span><span class="st s' + W.RENTAL_STATUS.indexOf(r.status) + '">' + r.status + '</span></button></li>'; }).join('') + '</ul>' : '<p class="page-desc">보낸 렌탈 문의가 없어요. 아이템 상세에서 렌탈을 문의할 수 있어요.</p>') + '</section>';
    h += '<ul class="menu"><li class="grp">진단과 취향</li>' +
      '<li><a href="#/onboarding/consent?retake=1">' + I('refresh', 22) + '진단 다시 받기<span class="v">' + I('chevR', 18) + '</span></a></li>' +
      '<li><a href="#/my/taste">' + I('sliders', 22) + '내 취향<span class="v">' + I('chevR', 18) + '</span></a></li>' +
      '<li><a href="#/basics">' + I('hanger', 22) + '기본템<span class="v num">' + S.basics.length + '개' + I('chevR', 18) + '</span></a></li>' +
      '<li class="grp">알림</li>' +
      '<li><a href="#/my/notifications">' + I('clock', 22) + '알림 설정<span class="v num">매일 ' + S.pushTime + I('chevR', 18) + '</span></a></li>' +
      '<li><a href="#/my/inbox">' + I('bell', 22) + '알림함<span class="v num">' + (n ? '새 알림 ' + n : '') + I('chevR', 18) + '</span></a></li>' +
      '<li class="grp">계정</li>' +
      '<li><a href="#/my/privacy">' + I('lock', 22) + '개인정보 · 저장 항목<span class="v">' + I('chevR', 18) + '</span></a></li>' +
      '<li><a href="#/my/withdraw">' + I('user', 22) + '탈퇴하기<span class="v">' + I('chevR', 18) + '</span></a></li>' +
      '<li class="grp">운영</li>' +
      '<li><a href="admin.html#/" data-testid="link-admin">' + I('grid', 22) + '관리자 웹<span class="v">' + I('chevR', 18) + '</span></a></li></ul>';
    h += '<div class="foot">아침옷장 1.0.0<br>시연용 프로토타입 · 샘플 데이터<div class="reset-slot"></div></div>';
    return h;
  }, { after: function (m, q) { if (q && q.get('sec') === 'rentals') { var t = document.getElementById('my-rentals'); if (t) { if (mobile.matches) window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - 8); else view.scrollTop = t.offsetTop - 8; } } } });
  route(/^\/my\/notifications$/, function () {
    var opts = ''; for (var mm = 420; mm <= 540; mm += 10) { var t = W.pad(Math.floor(mm / 60)) + ':' + W.pad(mm % 60); opts += '<option value="' + t + '"' + (t === S.pushTime ? ' selected' : '') + '>' + t + '</option>'; }
    var h = subBar('#/my') + pageTitle('알림 설정', '매일 아침 오늘 코디 3안을 알림으로 보내요.');
    h += '<div class="field"><label for="push-time">아침 코디 알림 시각</label><select class="inp num" id="push-time" data-testid="push-time">' + opts + '</select><div class="hint">07:00~09:00 사이에서 10분 단위로 고를 수 있어요.</div></div>';
    h += '<div class="checks"><button type="button" class="ckrow" role="checkbox" data-act="toggle-evpush" aria-checked="' + S.eventPush + '"><span class="bx">' + I('check', 16) + '</span><span class="tx"><b>일정 코디 제안</b><span>결혼식·면접 등 감지한 일정의 14일 전·3일 전 08:00에 알려요</span></span></button></div>';
    h += '<div class="notice">' + I('info', 20) + '<span>정한 시각 ±5분 안에 보내요. 전달에 실패하면 1번 다시 보내고, 그래도 안 되면 앱을 열 때 홈 배너로 알려 드려요.</span></div>';
    h += '<div class="cta"><button type="button" class="btn" data-testid="push-save" data-act="push-save">저장</button></div><div class="gap-32"></div>';
    return h;
  });
  route(/^\/my\/inbox$/, function () {
    var h = subBar('#/my') + pageTitle('알림함');
    var groups = {}; W.INBOX.forEach(function (n) { (groups[n.date] = groups[n.date] || []).push(n); });
    Object.keys(groups).sort().reverse().forEach(function (d) {
      h += '<div class="band num" role="separator">' + (d === W.todayIso ? '오늘 · ' : '') + W.mdw(d) + '</div><ul class="rows">';
      groups[d].forEach(function (n) {
        var href = n.kind === 'event' ? '#/event?date=2027-01-09&purpose=' + encodeURIComponent('결혼식 하객') + '&from=c5' : n.kind === 'rental' ? '#/my?sec=rentals' : '#/';
        var isNew = n.unread && !S.inboxRead[n.id];
        h += '<li><a class="rowi" href="' + href + '" style="align-items:flex-start"><span class="logo-c" style="width:44px;height:44px">' + I(n.kind === 'event' ? 'calendar' : n.kind === 'rental' ? 'bag' : 'sun', 22) + '</span><span class="tx"><small class="num">' + n.time + (isNew ? ' · <b style="display:inline;font-size:13px;color:var(--ink)">새 알림</b>' : '') + '</small><b>' + n.title + '</b><small>' + n.body + '</small></span><span class="st ' + (n.state === '배너로 안내' ? 's3' : n.state === '안 봄' ? 's0' : 's2') + '">' + n.state + '</span></a></li>';
      });
      h += '</ul>';
    });
    return h + '<div class="gap-32"></div>';
  }, { after: function () { W.INBOX.forEach(function (n) { if (n.unread) S.inboxRead[n.id] = true; }); commit(); } });
  route(/^\/my\/taste$/, function () {
    var h = subBar('#/my') + pageTitle('내 취향', '코디에 남긴 반응 태그 하나마다 0.1씩 바뀌어요.');
    h += '<div class="bars">' + W.TASTE_AXES.map(function (a) {
      var v = S.taste[a[0]];
      var ends = { color: ['톤온톤', '대비 강함'], fit: ['몸에 맞게', '여유 있게'], formal: ['편하게', '격식 있게'], warm: ['가볍게', '따뜻하게'] }[a[0]];
      return '<div class="bar"><div class="lb"><span>' + a[1] + '</span><b class="num">' + v.toFixed(2) + '</b></div><div class="tr" role="meter" aria-valuemin="0" aria-valuemax="1" aria-valuenow="' + v.toFixed(2) + '" aria-label="' + a[1] + '"><i style="width:' + (v * 100) + '%"></i></div><div class="ends"><span>' + ends[0] + '</span><span>' + ends[1] + '</span></div></div>';
    }).join('') + '</div>';
    h += '<div class="sec-h"><h2>반영 기록</h2></div><ul class="rows">';
    S.tasteLog.slice().reverse().forEach(function (l) { h += '<li class="rowi"><span class="tx"><small class="num">' + W.fmt(l.at) + '</small><b>' + esc(l.what) + '</b><small>' + esc(l.delta) + '</small></span></li>'; });
    h += '<li class="rowi"><span class="tx"><small class="num">' + W.fmt(S.profile && S.profile.diagnosedAt || S.session.joined) + '</small><b>진단 완료 · 시작값</b><small>색 대비 0.40 · 핏 여유 0.55 · 격식 0.50 · 보온 0.60</small></span></li></ul><div class="gap-32"></div>';
    return h;
  });
  route(/^\/my\/privacy$/, function () {
    var p = S.profile || {};
    var h = subBar('#/my') + pageTitle('개인정보 · 저장 항목', '진단에 쓰는 민감정보는 따로 동의를 받고, 꼭 필요한 값만 저장해요.');
    h += '<div class="ptable">' +
      '<div><b>셀피 원본</b><span>저장하지 않아요 · 분석 직후 삭제' + (p.diagnosedAt ? ' (' + W.fmt(p.diagnosedAt) + ' 파기 기록)' : '') + '</span></div>' +
      '<div><b>파생 지표</b><span>' + (p.derived ? '피부 언더톤 · 명도 ' + p.derived.value + ' · 채도 ' + p.derived.chroma + ' — 암호화 저장' : '없음') + '</span></div>' +
      '<div><b>진단 결과</b><span>' + (p.season ? p.season + ' · ' + W.BODY[p.body] : '없음') + '</span></div>' +
      '<div><b>퀴즈 답</b><span>' + (p.quiz ? p.quiz.map(function (a, i) { return W.QUIZ[i].a[a]; }).join(' · ') : '없음') + '</span></div>' +
      '<div><b>코디 반응</b><span class="num">' + S.tasteLog.length + '건 · 취향 벡터 4개 값</span></div>' +
      '<div><b>렌탈 문의 연락처</b><span class="num">' + myRentals().length + '건 · 안내 완료 후 30일 뒤 파기</span></div>' +
      '<div><b>민감정보 동의</b><span class="num">' + (p.consentAt ? W.fmt(p.consentAt) + ' 동의' : '없음') + '</span></div></div>';
    h += '<div class="cta"><a class="btn sec" href="#/my/withdraw">탈퇴하고 모두 파기하기</a></div><div class="gap-32"></div>';
    return h;
  });
  var wd = { reason: null, ok: false };
  route(/^\/my\/withdraw$/, function () {
    var reasons = ['코디가 마음에 들지 않아요', '알림이 너무 많아요', '다른 서비스를 써요', '개인정보가 걱정돼요', '기타'];
    var h = subBar('#/my') + pageTitle('탈퇴하기', '탈퇴하면 아래 정보가 바로 파기되고, 파기 기록이 남아요.');
    h += '<div class="ptable"><div><b>진단 파생 지표 · 진단 결과</b><span>퍼스널컬러·체형, 피부 톤 값</span></div><div><b>코디 반응 · 취향 벡터</b><span class="num">' + Object.keys(S.feedback).length + '건</span></div><div><b>렌탈 문의 연락처</b><span class="num">' + myRentals().length + '건(문의 내용은 운영 기록으로 가림 처리)</span></div></div>';
    h += '<div class="field"><span class="lb" id="wr-lb">탈퇴 이유</span><div class="opts" role="radiogroup" aria-labelledby="wr-lb" style="margin:0">' + reasons.map(function (r) { return '<button type="button" class="opt" role="radio" data-act="wd-reason" data-v="' + r + '" aria-checked="' + (wd.reason === r) + '"><span class="rd">' + I('check', 14) + '</span>' + r + '</button>'; }).join('') + '</div></div>';
    h += '<div class="checks"><button type="button" class="ckrow" role="checkbox" data-act="wd-ok" aria-checked="' + wd.ok + '"><span class="bx">' + I('check', 16) + '</span><span class="tx"><b>안내를 확인했어요</b><span>파기한 정보는 되돌릴 수 없어요</span></span></button></div>';
    h += '<div class="cta"><button type="button" class="btn" data-act="wd-go" aria-disabled="' + !(wd.reason && wd.ok) + '">탈퇴하기</button></div><div class="gap-32"></div>';
    return h;
  });

  /* =====================================================================
     로그인
     ===================================================================== */
  route(/^\/login$/, function () {
    var h = '<div style="min-height:100%;display:flex;flex-direction:column">';
    h += '<div style="padding:96px 24px 0;flex:1"><h1 data-testid="screen-title" tabindex="-1" style="font-size:28px;line-height:36px;margin:0">아침옷장</h1><p class="page-desc" style="margin:8px 0 0">날씨와 내 진단에 맞춘 코디 3안을 매일 아침 받아 보세요.</p>' +
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:32px">' + ['i01', 'i04', 'i08', 'i14'].map(function (id) { return '<span style="background:var(--tile);border-radius:12px;overflow:hidden;aspect-ratio:1">' + img(id) + '</span>'; }).join('') + '</div></div>';
    h += '<div style="padding:24px 16px 32px"><button type="button" class="btn kakao" data-act="login" data-p="kakao">' + I('event', 20) + '카카오로 계속하기</button><div class="gap-8"></div><button type="button" class="btn" data-act="login" data-p="apple">Apple로 계속하기</button>' +
      '<p style="font-size:13px;color:var(--ink-3);text-align:center;margin:16px 0 0;line-height:18px">계속하면 <button type="button" class="link-btn" style="font-size:13px" data-act="terms" data-v="이용약관">이용약관</button>과 <button type="button" class="link-btn" style="font-size:13px" data-act="terms" data-v="개인정보 처리방침">개인정보 처리방침</button>에 동의하게 돼요.</p></div></div>';
    return h;
  });

  /* =====================================================================
     온보딩: 동의 → 퀴즈 5 → 셀피 → 리포트
     ===================================================================== */
  function onb() { if (!S.onb) S.onb = { c1: false, c2: false, quiz: [null, null, null, null, null], photo: null, phase: 'pick' }; return S.onb; }
  function obBar(pct, fallback) { return subBar(fallback || '#/my', '<span class="num">진단</span>') + '<div class="progress" aria-hidden="true"><i style="width:' + pct + '%"></i></div>'; }
  route(/^\/onboarding\/consent$/, function (m, q) {
    if (q.get('retake') || q.get('new')) { S.onb = null; history.replaceState(null, '', location.pathname + location.search + '#/onboarding/consent'); }
    var o = onb(); commit();
    var all = o.c1 && o.c2;
    var h = obBar(8, S.session.in && S.profile && S.profile.season ? '#/my' : '#/') + pageTitle('민감정보 수집에 동의해 주세요', '퍼스널컬러 진단에는 얼굴 사진이 필요해요. 일반 약관과 따로 동의를 받아요.');
    h += '<div class="checks"><button type="button" class="ckrow all" role="checkbox" data-act="cs-all" aria-checked="' + all + '"><span class="bx">' + I('check', 16) + '</span><span class="tx"><b>모두 동의</b></span></button>' +
      '<button type="button" class="ckrow" role="checkbox" data-act="cs" data-k="c1" aria-checked="' + o.c1 + '"><span class="bx">' + I('check', 16) + '</span><span class="tx"><b>(필수) 얼굴 사진 분석</b><span>셀피 1장으로 피부 톤을 분석해요. 원본 사진은 분석 직후 삭제해요.</span></span></button>' +
      '<button type="button" class="ckrow" role="checkbox" data-act="cs" data-k="c2" aria-checked="' + o.c2 + '"><span class="bx">' + I('check', 16) + '</span><span class="tx"><b>(필수) 파생 지표 저장</b><span>피부 톤·명도·채도 값만 암호화해 저장하고, 탈퇴하면 함께 파기해요.</span></span></button></div>';
    h += '<div class="notice">' + I('info', 20) + '<span>동의하지 않아도 앱은 쓸 수 있지만, 진단과 오늘 코디는 받을 수 없어요. 마이에서 언제든 다시 시작할 수 있어요.</span></div>';
    h += '<div class="cta"><button type="button" class="btn" data-act="cs-next" aria-disabled="' + !all + '">동의하고 계속</button><div class="gap-8"></div><a class="btn sec" href="' + (S.profile && S.profile.season ? '#/my' : '#/') + '">나중에</a></div><div class="gap-32"></div>';
    return h;
  });
  route(/^\/onboarding\/quiz\/([1-5])$/, function (m) {
    var n = +m[1], o = onb(), qz = W.QUIZ[n - 1], a = o.quiz[n - 1];
    var h = obBar(8 + n * 14, n === 1 ? '#/onboarding/consent' : '#/onboarding/quiz/' + (n - 1));
    h += '<p class="step-no">질문 ' + n + '/5</p><h1 class="qtitle" style="margin-top:4px" data-testid="screen-title" tabindex="-1">' + qz.q + '</h1>';
    h += '<div class="opts" role="radiogroup">' + qz.a.map(function (t, i) { return '<button type="button" class="opt" role="radio" data-act="quiz" data-n="' + n + '" data-i="' + i + '" aria-checked="' + (a === i) + '"><span class="rd">' + I('check', 14) + '</span>' + t + '</button>'; }).join('') + '</div>';
    h += '<div class="cta btn-row"><a class="btn sec" href="' + (n === 1 ? '#/onboarding/consent' : '#/onboarding/quiz/' + (n - 1)) + '">이전</a><button type="button" class="btn" data-act="quiz-next" data-n="' + n + '" aria-disabled="' + (a == null) + '">' + (n === 5 ? '셀피로 넘어가기' : '다음') + '</button></div><div class="gap-32"></div>';
    return h;
  });
  route(/^\/onboarding\/selfie$/, function () {
    var o = onb();
    var h = obBar(86, '#/onboarding/quiz/5') + pageTitle('셀피 1장을 올려 주세요');
    if (o.phase === 'pick' || o.phase === 'error') h += '<ul class="guide"><li>' + I('sun', 20) + '창가처럼 밝고 고른 빛에서 찍어 주세요</li><li>' + I('user', 20) + '안경·모자 없이 정면을 봐 주세요</li><li>' + I('lock', 20) + '원본은 분석 직후 삭제하고 저장하지 않아요</li></ul>';
    h += '<div class="selfie">';
    if (o.phase === 'done') h += '<div class="ph-empty">' + I('lock', 32) + '<b style="color:var(--ink)">원본 사진 삭제됨</b><span>파생 지표만 암호화해 저장했어요</span></div>';
    else if (o.photo) h += '<img src="assets/img/selfie-user.webp" alt="고른 셀피"' + (o.photo === 'blur' ? ' class="blur"' : '') + '><span class="badge-b">내 사진</span>';
    else h += '<div class="ph-empty">' + I('camera', 32) + '<span>아직 고른 사진이 없어요</span></div>';
    if (o.phase === 'scan') h += '<div class="scan" role="status"><span class="spinner" aria-hidden="true"></span>피부 톤을 분석하고 있어요</div>';
    h += '</div>';
    if (o.phase === 'error') h += '<div class="err" style="margin:12px 16px 0" role="alert">' + I('alert', 16) + '얼굴을 찾지 못했어요. 흔들리지 않은 정면 사진으로 다시 골라 주세요.</div>';
    if (o.phase === 'done') {
      h += '<div class="notice" role="status">' + I('shield', 20) + '<span><b style="color:var(--ink)">원본 사진은 분석 직후 삭제했어요</b><br>피부 톤 등 파생 지표만 암호화해 저장했어요.</span></div><div class="cta"><button type="button" class="btn" data-act="to-report">진단 리포트 보기</button></div>';
    } else {
      h += '<div class="cta btn-row"><button type="button" class="btn sec" data-act="selfie-pick">' + I('image', 20) + (o.phase === 'error' ? '다른 사진 선택' : '사진 선택') + '</button><button type="button" class="btn" data-act="selfie-scan" aria-disabled="' + (!o.photo || o.phase !== 'pick') + '">분석하기</button></div>';
    }
    return h + '<div class="gap-32"></div>';
  });

  /* =====================================================================
     진단 리포트
     ===================================================================== */
  function reportData() {
    var p = S.profile, pal = W.PALETTE[p.season] || W.PALETTE['가을 뮤트'], bn = W.BODY_NOTE[p.body] || W.BODY_NOTE.H, sd = W.styleDirection(p.quiz, p.body);
    return { p: p, pal: pal, bn: bn, sd: sd };
  }
  function swatches(list, no) { return '<div class="swatches">' + list.map(function (c) { return '<div class="sw' + (no ? ' no' : '') + '"><i style="background:' + c[0] + '"></i>' + c[1] + '</div>'; }).join('') + '</div>'; }
  function silFig(ids, whys) { return '<div class="sil">' + ids.map(function (id, i) { return '<figure>' + img(id) + '<figcaption><b>' + it(id).silhouette + ' ' + it(id).category + '</b>' + whys[i] + '</figcaption></figure>'; }).join('') + '</div>'; }
  function rCard1(d) {
    return '<p class="rp-eye">퍼스널컬러</p><h2 class="rp-title">' + d.p.season + '</h2><p class="rp-sub">' + d.pal.sub + '</p>' +
      '<h3 class="rp-h">특징</h3><ul class="rp-list">' + d.pal.traits.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
      '<h3 class="rp-h">잘 어울리는 색</h3>' + swatches(d.pal.best) + '<h3 class="rp-h">피하면 좋은 색</h3>' + swatches(d.pal.worst, true);
  }
  function rCard2(d) {
    return '<p class="rp-eye">체형</p><h2 class="rp-title">' + W.BODY[d.p.body] + '</h2><p class="rp-sub">' + d.bn.line + '</p>' +
      '<h3 class="rp-h">추천 실루엣</h3>' + silFig(d.bn.rec, d.bn.recWhy) + '<h3 class="rp-h">함께 챙길 점</h3>' + silFig(d.bn.avoid, d.bn.avoidWhy);
  }
  function rCard3(d) {
    return '<p class="rp-eye">추천 스타일 방향</p><h2 class="rp-title">' + d.sd.keywords[0] + ' · ' + d.sd.keywords[2] + '</h2><p class="rp-sub">퀴즈 답과 진단 결과로 정했어요</p>' +
      '<h3 class="rp-h">키워드</h3><div class="kwds">' + d.sd.keywords.map(function (k) { return '<span>' + k + '</span>'; }).join('') + '</div>' +
      '<h3 class="rp-h">먼저 갖추면 좋은 기본템</h3><div class="sil four">' + d.sd.basics.map(function (id) { return '<figure>' + img(id) + '<figcaption>' + it(id).name + '</figcaption></figure>'; }).join('') + '</div>';
  }
  function reportBtns() { return '<div class="btn-row"><a class="btn sec" href="#/">건너뛰기</a><a class="btn" href="#/basics?from=report">기본템 등록하기</a></div>'; }
  route(/^\/report$/, function () {
    if (!S.profile || !S.profile.season) { location.replace('#/onboarding/consent'); return ''; }
    var d = reportData(), h;
    // 세로 문서 + 위 구역 칩(번호가 위치 표시: 지금 읽는 구역이 검정 칩)
    h = '<header class="sub"><a class="ibtn" href="#/" aria-label="닫기">' + I('close') + '</a><span class="mid">진단 리포트</span><span style="width:44px"></span></header>';
    h += '<h1 class="sr" data-testid="screen-title" tabindex="-1">진단 리포트</h1>';
    h += '<nav class="chips-x rp-nav" aria-label="리포트 구역">' + ['퍼스널컬러', '체형', '스타일 방향'].map(function (t, i) { return '<a class="chip" href="#rc' + i + '" data-act="rp-jump" data-i="' + i + '"' + (i ? '' : ' aria-current="true"') + '><span class="num">' + (i + 1) + '</span>' + t + '</a>'; }).join('') + '</nav>';
    [rCard1, rCard2, rCard3].forEach(function (f, i) { h += '<article class="wrap rp-sec' + (i ? '' : ' first') + '" id="rc' + i + '" data-testid="report-card">' + f(d) + '</article>'; });
    h += '<div class="sticky-foot rp-foot">' + reportBtns() + '</div>';
    return h;
  }, { after: function () {
    var secs = [].slice.call(document.querySelectorAll('.rp-sec')), chips = [].slice.call(document.querySelectorAll('.rp-nav .chip'));
    if (!secs.length) return;
    var sc = mobile.matches ? window : view;
    function mark() {
      var nav = document.querySelector('.rp-nav'); if (!nav) { sc.removeEventListener('scroll', mark); return; }
      var line = nav.getBoundingClientRect().bottom + 24, cur = 0;
      secs.forEach(function (s, i) { if (s.getBoundingClientRect().top <= line) cur = i; });
      var atEnd = mobile.matches ? (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) : (view.scrollTop + view.clientHeight >= view.scrollHeight - 4);
      if (atEnd) cur = secs.length - 1;
      chips.forEach(function (c, i) { if (i === cur) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
    }
    sc.addEventListener('scroll', mark, { passive: true }); mark();
  } });

  /* =====================================================================
     동작(위임)
     ===================================================================== */
  function addTaste(type, tags) { return W.applyTags(S.taste, type, tags); }
  var A = {
    back: function (el) { if (depth > 0) history.back(); else go(el.dataset.fallback); },
    'close-layer': closeLayer,
    'banner-close': function () { S.bannerClosed = true; W.bump(S, 'pushBanner', 0); commit(); var b = document.querySelector('[data-testid=push-banner]'); if (b) b.remove(); toast('배너를 닫았어요. 알림함에 기록이 남아 있어요'); },
    'banner-go': function () { S.bannerClosed = true; W.bump(S, 'pushOpen'); commit(); var b = document.querySelector('[data-testid=push-banner]'); if (b) b.remove(); var c = document.getElementById('carousel'); if (c) c.scrollIntoView({ block: 'start' }); },
    item: function (el) { go('#/item/' + el.dataset.id); },
    dot: function (el) { S.cur = +el.dataset.i; commit(); refreshDetail(); centerCard(S.cur, true); },
    react: function (el) { fb.type = fb.type === el.dataset.type ? null : el.dataset.type; fb.tags = []; refreshDetail(); var f = document.querySelector('[data-testid=reason-tag]'); if (f) f.focus(); },
    'react-cancel': function () { fb.type = null; fb.tags = []; refreshDetail(); },
    tag: function (el) { var t = el.dataset.tag, i = fb.tags.indexOf(t); if (i >= 0) fb.tags.splice(i, 1); else fb.tags.push(t); el.setAttribute('aria-pressed', i < 0); var s = document.querySelector('[data-testid=feedback-submit]'); s.setAttribute('aria-disabled', fb.tags.length === 0); },
    'fb-send': function (el) {
      if (el.getAttribute('aria-disabled') === 'true') { toast('이유를 하나 이상 골라 주세요'); return; }
      var key = S.setIdx + '-' + S.cur, r = addTaste(fb.type, fb.tags);
      S.feedback[key] = { type: fb.type, tags: fb.tags.slice(), labels: r.labels, at: W.todayIso + ' ' + NOW };
      S.tasteLog.push({ at: W.todayIso + ' ' + NOW, what: (fb.type === 'like' ? '좋아요' : '별로예요') + ' · ' + r.labels.join(', '), delta: r.deltas.join(' · ') });
      W.bump(S, 'feedback'); commit(); fb = { key: null, type: null, tags: [] };
      refreshDetail(); toast('취향에 반영했어요');
    },
    regen: function (el) {
      if (el.getAttribute('aria-disabled') === 'true') { toast('오늘 재생성을 다 썼어요'); return; }
      regenLeft(); S.regen.used++; S.setIdx = S.setIdx + 1; S.cur = 0; W.bump(S, 'expo'); commit();
      render(); var l = regenLeft(); toast(l ? '새 코디 3안을 만들었어요 · 남은 재생성 ' + l + '회' : '새 코디 3안을 만들었어요 · 오늘 재생성을 다 썼어요');
    },
    wear: function () {
      var key = S.setIdx + '-' + S.cur;
      if (S.wear && S.wear.date === W.todayIso && S.wear.key === key) { S.wear = null; commit(); render(); toast('오늘 코디 기록을 지웠어요'); return; }
      S.wear = { date: W.todayIso, key: key, items: curSet()[S.cur].slice() }; commit(); render(); toast('오늘 입은 코디로 기록했어요');
    },
    mall: function (el) { mallSheet(el.dataset.mall, el.dataset.id); },
    'mall-go': function (el) {
      W.bump(S, 'clickout'); S.demo.clickByItem = S.demo.clickByItem || {}; S.demo.clickByItem[el.dataset.id] = (S.demo.clickByItem[el.dataset.id] || 0) + 1; commit();
      closeLayer(); toast(W.jw(W.MALLS.filter(function (m) { return m.id === el.dataset.mall; })[0].name, '로') + ' 이동했어요 · 이동 기록을 남겼어요');
    },
    'r-method': function (el) { rentalForm.method = el.dataset.v; el.parentNode.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-checked', c === el); }); },
    'pick-cat': function (el) { pickCat = el.dataset.c; var y = view.scrollTop; render(); view.scrollTop = y; },
    pick: function (el) { var id = el.dataset.id, i = pick.indexOf(id); if (i >= 0) pick.splice(i, 1); else pick.push(id); el.setAttribute('aria-checked', i < 0); document.getElementById('pick-n').textContent = pick.length + '개 선택'; },
    'pick-save': function (el) { S.basics = pick.slice(); commit(); pick = null; toast('기본템 ' + S.basics.length + '개를 저장했어요'); go(el.dataset.from === 'report' ? '#/' : '#/closet'); },
    'pick-later': function (el) { pick = null; go(el.dataset.from === 'report' ? '#/' : '#/closet'); },
    'ev-date': function (el) { evPick(el, function () { ev.date = el.dataset.v; ev.pickDate = false; var ce = W.CAL_EVENTS.filter(function (e) { return e.id === el.dataset.from; })[0]; ev.from = ce ? ce.id : null; ev.title = ce ? ce.title : null; if (ce && !ev.purpose) ev.purpose = ce.purpose; }); },
    'ev-pickdate': function () { ev.pickDate = !ev.pickDate; ev.date = null; rerenderKeep(); },
    'ev-purpose': function (el) { evPick(el, function () { ev.purpose = el.dataset.v; }); },
    'ev-mood': function (el) { evPick(el, function () { ev.mood = el.dataset.v; ev.kept = []; ev.savedId = null; }, true); },
    'ev-edit': function (el) { var k = el.dataset.k; ev.prev = ev.prev || {}; ev.prev[k] = ev[k]; ev.kept = []; ev.savedId = null; if (k === 'date') { ev.date = null; ev.from = null; ev.title = null; ev.purpose = null; ev.mood = null; } if (k === 'purpose') { ev.purpose = null; ev.mood = null; } if (k === 'mood') ev.mood = null; rerenderKeep(false, true); },
    'ev-restart': function () { evReset(); rerenderKeep(false, true); },
    'ev-keep': function (el) {
      var i = +el.dataset.i; ev.kept = ev.kept || []; var at = ev.kept.indexOf(i);
      if (at >= 0) ev.kept.splice(at, 1); else ev.kept.push(i);
      ev.kept.sort();
      var outs = W.eventOutfits(ev.purpose, ev.mood, ev.date);
      if (!ev.savedId && ev.kept.length) { ev.savedId = evNewId(); S.saved.push({ id: ev.savedId, date: ev.date, title: ev.title || ev.purpose + ' 코디', place: '', purpose: ev.purpose, mood: ev.mood, savedAt: W.todayIso, outfits: [] }); }
      var e = S.saved.filter(function (x) { return x.id === ev.savedId; })[0];
      if (e) { if (ev.kept.length) { e.outfits = ev.kept.map(function (k) { return outs[k].items; }); e.nos = ev.kept.map(function (k) { return k + 1; }); } else { S.saved = S.saved.filter(function (x) { return x.id !== ev.savedId; }); ev.savedId = null; } }
      commit(); rerenderKeep();
      toast(at >= 0 ? (i + 1) + '안 저장을 취소했어요' : (i + 1) + '안을 코디 탭에 저장했어요');
    },
    'ev-save': function () {
      if (ev.savedId) { var id = ev.savedId; evReset(); go('#/saved/' + id); return; }
      var e = { id: evNewId(), date: ev.date, title: ev.title || ev.purpose + ' 코디', place: '', purpose: ev.purpose, mood: ev.mood, savedAt: W.todayIso, outfits: W.eventOutfits(ev.purpose, ev.mood, ev.date).map(function (o) { return o.items; }) };
      S.saved.push(e); commit(); evReset(); toast('3안을 코디 탭에 저장했어요'); go('#/saved');
    },
    'saved-tab': function (el) { savedTab = el.dataset.v; render(); },
    'saved-del': function (el) { confirmBox('이 코디를 삭제할까요?', '저장한 3안이 목록에서 사라져요.', '삭제', function () { S.saved = S.saved.filter(function (e) { return e.id !== el.dataset.id; }); commit(); toast('삭제했어요'); go('#/saved'); }, true); },
    'cal-mon': function (el) { if (el.getAttribute('aria-disabled') === 'true') return; calMonth = el.dataset.v; render(); },
    'cal-ev': function (el) {
      var e = W.CAL_EVENTS.filter(function (x) { return x.id === el.dataset.id; })[0];
      if (e.kw) { go('#/event?date=' + e.date + '&purpose=' + encodeURIComponent(e.purpose) + '&from=' + e.id); return; }
      sheet('<h2>' + esc(e.title) + '</h2><p class="num">' + W.mdw(e.date) + (e.time ? ' ' + e.time : '') + ' · 감지 키워드(결혼식·면접·상견례·돌잔치 등)가 없어 코디 제안 알림은 보내지 않아요.</p><div class="btn-row"><button type="button" class="btn sec" data-act="close-layer">닫기</button><a class="btn" href="#/event?date=' + e.date + '&purpose=' + encodeURIComponent('모임·송년회') + '">이 날 코디 만들기</a></div>');
    },
    'cal-unlink': function () { confirmBox('캘린더 연결을 해제할까요?', '일정 감지와 D-14·D-3 코디 제안이 멈춰요. 기기 캘린더의 일정은 그대로예요.', '해제', function () { S.calLinked = false; commit(); render(); toast('캘린더 연결을 해제했어요'); }); },
    'cal-link': function () { sheet('<h2>“아침옷장”이 캘린더에 접근하려고 해요</h2><p>일정 제목과 날짜만 읽어 행사 코디를 제안해요. 일정을 만들거나 바꾸지 않아요.</p><div class="btn-row"><button type="button" class="btn sec" data-act="close-layer">허용 안 함</button><button type="button" class="btn" data-act="cal-allow">읽기만 허용</button></div>'); },
    'cal-allow': function () { S.calLinked = true; commit(); closeLayer(); render(); toast('캘린더를 연결했어요 · 감지한 일정 4건'); },
    logout: function () { confirmBox('로그아웃할까요?', '다시 로그인하면 진단 결과와 저장한 코디를 그대로 볼 수 있어요.', '로그아웃', function () { S.session.in = false; commit(); go('#/login'); toast('로그아웃했어요'); }); },
    'push-save': function () { S.pushTime = document.getElementById('push-time').value; commit(); toast('아침 코디 알림을 매일 ' + S.pushTime + '에 보낼게요'); },
    'toggle-evpush': function (el) { S.eventPush = !S.eventPush; el.setAttribute('aria-checked', S.eventPush); commit(); },
    'my-rental': function (el) {
      var r = S.rentals.filter(function (x) { return x.id === el.dataset.id; })[0], x = it(r.item);
      sheet('<h2>' + x.name + ' 렌탈 문의</h2><dl class="dl" style="margin:8px 0 16px"><div><dt>문의 번호</dt><dd class="num">' + r.id + '</dd></div><div><dt>문의일</dt><dd class="num">' + W.mdw(r.at) + '</dd></div><div><dt>희망 날짜</dt><dd class="num">' + W.mdw(r.want) + '</dd></div><div><dt>상태</dt><dd><span class="st s' + W.RENTAL_STATUS.indexOf(r.status) + '">' + r.status + '</span></dd></div><div><dt>요청 사항</dt><dd>' + (esc(r.note) || '없음') + '</dd></div>' + (r.memo ? '<div><dt>운영자 안내</dt><dd>' + esc(r.memo) + '</dd></div>' : '') + '</dl><button type="button" class="btn sec" data-act="close-layer">닫기</button>');
    },
    'wd-reason': function (el) { wd.reason = el.dataset.v; render(); },
    'wd-ok': function () { wd.ok = !wd.ok; render(); },
    'wd-go': function (el) {
      if (el.getAttribute('aria-disabled') === 'true') { toast('탈퇴 이유와 안내 확인을 골라 주세요'); return; }
      confirmBox('정말 탈퇴할까요?', '진단 지표·피드백·문의 연락처를 바로 파기해요.', '탈퇴하기', function () {
        var t = W.todayIso;
        S.erasureExtra.push({ id: 'WD' + Date.now(), kind: '탈퇴', target: S.session.uid, items: '진단 지표 · 피드백 · 문의 연락처', date: t, time: NOW + ':10', result: '파기 완료', by: '시스템(탈퇴 처리)' });
        S.session.in = false; S.withdrawn = true; S.profile = null; S.feedback = {}; S.tasteLog = []; S.taste = JSON.parse(JSON.stringify(W.TASTE_START)); S.basics = [];
        commit(); wd = { reason: null, ok: false }; go('#/login'); toast('탈퇴했어요. 파기 기록을 남겼어요');
      }, true);
    },
    login: function (el) {
      var p = el.dataset.p, nm = p === 'kakao' ? '카카오' : 'Apple';
      sheet('<h2>' + nm + ' 계정으로 계속하기</h2><p>' + nm + ' 인증 후 돌아와요. 이 기기에 저장된 계정을 골라 주세요.</p><ul class="rows" style="margin:0 -16px 16px">' +
        '<li><button type="button" class="rowi" data-act="login-as" data-p="' + p + '" data-who="me">' + avatar() + '<span class="tx"><b>윤서아</b><small>' + (p === 'kakao' ? 'seoa.y***@kakao.com' : 's***@icloud.com') + '</small></span>' + I('chevR', 20) + '</button></li>' +
        '<li><button type="button" class="rowi" data-act="login-as" data-p="' + p + '" data-who="new"><span class="avatar" style="display:flex;align-items:center;justify-content:center">' + I('plus', 18) + '</span><span class="tx"><b>다른 ' + nm + ' 계정</b><small>처음 가입하는 계정</small></span>' + I('chevR', 20) + '</button></li></ul><button type="button" class="btn sec" data-act="close-layer">취소</button>');
    },
    'login-as': function (el) {
      var isNew = el.dataset.who === 'new' || S.withdrawn;
      S.session = { in: true, name: el.dataset.who === 'new' ? '이하린' : '윤서아', provider: el.dataset.p, joined: isNew ? W.todayIso : '2026-12-03', uid: isNew ? 'u-1241' : W.YUN_UID };
      if (isNew) { S.profile = null; S.basics = []; S.feedback = {}; S.withdrawn = false; }
      commit(); closeLayer();
      if (isNew) go('#/onboarding/consent?new=1'); else { go('#/'); toast(S.session.name + '님, 다시 오셨네요'); }
    },
    terms: function (el) { sheet('<h2>' + el.dataset.v + '</h2><p>아침옷장은 코디 추천에 필요한 최소한의 정보만 받아요. 민감정보(얼굴 사진 분석)는 진단 시작 전에 따로 동의를 받고, 원본 사진은 분석 직후 삭제해요.</p><button type="button" class="btn sec" data-act="close-layer">닫기</button>'); },
    'cs-all': function () { var o = onb(), v = !(o.c1 && o.c2); o.c1 = o.c2 = v; commit(); render(); },
    cs: function (el) { var o = onb(); o[el.dataset.k] = !o[el.dataset.k]; commit(); render(); },
    'cs-next': function (el) { if (el.getAttribute('aria-disabled') === 'true') { toast('필수 항목 2개에 동의해 주세요'); return; } onb().consentAt = W.todayIso + ' ' + NOW; commit(); go('#/onboarding/quiz/1'); },
    quiz: function (el) { var o = onb(); o.quiz[+el.dataset.n - 1] = +el.dataset.i; commit(); el.parentNode.querySelectorAll('.opt').forEach(function (b) { b.setAttribute('aria-checked', b === el); }); document.querySelector('[data-act=quiz-next]').setAttribute('aria-disabled', 'false'); },
    'quiz-next': function (el) { if (el.getAttribute('aria-disabled') === 'true') { toast('답을 하나 골라 주세요'); return; } var n = +el.dataset.n; go(n === 5 ? '#/onboarding/selfie' : '#/onboarding/quiz/' + (n + 1)); },
    'selfie-pick': function () {
      sheet('<h2>사진 선택</h2><p>최근 사진에서 얼굴이 잘 보이는 1장을 골라 주세요.</p><div class="samples"><button type="button" data-act="selfie-use" data-v="ok"><img src="assets/img/selfie-user.webp" alt=""><span>정면 셀피<small>12월 29일 07:31</small></span></button><button type="button" data-act="selfie-use" data-v="blur"><img class="blur" src="assets/img/selfie-user.webp" alt=""><span>흔들린 사진<small>12월 28일 22:05</small></span></button></div><div class="gap-16"></div><button type="button" class="btn sec" data-act="close-layer">취소</button>');
    },
    'selfie-use': function (el) { var o = onb(); o.photo = el.dataset.v; o.phase = 'pick'; commit(); closeLayer(); render(); },
    'selfie-scan': function (el) {
      if (el.getAttribute('aria-disabled') === 'true') { toast('먼저 사진을 골라 주세요'); return; }
      var o = onb(); o.phase = 'scan'; render();
      setTimeout(function () {
        if (o.photo === 'blur') { o.phase = 'error'; o.photo = null; }
        else {
          o.phase = 'done'; o.photo = null;
          var der = W.SAMPLE_DERIVED;
          S.profile = { consentAt: o.consentAt || W.todayIso + ' ' + NOW, quiz: o.quiz.map(function (a) { return a == null ? 0 : a; }), derived: der, season: W.season(der), body: W.bodyType(o.quiz.map(function (a) { return a == null ? 0 : a; })), diagnosedAt: W.todayIso + ' 07:44' };
          S.erasureExtra.push({ id: 'SD' + Date.now(), kind: '셀피 원본', target: S.session.uid, items: '셀피 원본 이미지 1장', date: W.todayIso, time: '07:44:05', result: '파기 완료', by: '시스템(분석 직후)' });
          if (S.session.uid !== W.YUN_UID) W.bump(S, 'onboard');
        }
        commit(); if (parseHash().path === '/onboarding/selfie') render();
      }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 1600);
    },
    'to-report': function () { S.onb = null; commit(); go('#/report'); },
    'rp-jump': function (el, e) { e.preventDefault(); var t = document.getElementById('rc' + el.dataset.i); if (t) { var nav = document.querySelector('.rp-nav'), off = nav ? nav.offsetHeight : 0; var pad = +el.dataset.i ? 32 : 0; if (mobile.matches) window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - off + pad, behavior: reduceMo() ? 'auto' : 'smooth' }); else view.scrollTo({ top: t.offsetTop - off + pad, behavior: reduceMo() ? 'auto' : 'smooth' }); } }
  };
  function reduceMo() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function evNewId() { var n = 1; S.saved.forEach(function (e) { if (e.id[0] !== 'e') return; var k = +e.id.slice(1); if (k >= n) n = k + 1; }); return 'e' + n; }
  function evPick(el, apply, toResults) {
    el.setAttribute('aria-pressed', 'true');
    var later = function () { apply(); rerenderKeep(toResults, !toResults); };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) later(); else setTimeout(later, 160);
  }
  function rerenderKeep(toResults, toTop) {
    var y = mobile.matches ? window.scrollY : view.scrollTop;
    view.innerHTML = eventScreen(null, new URLSearchParams(''));
    if (toResults) { var r = view.querySelector('.ev-weather'); if (r) r.scrollIntoView({ block: 'start' }); return; }
    if (toTop) y = 0;
    if (mobile.matches) window.scrollTo(0, y); else view.scrollTop = y;
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]'); if (!el) return;
    var fn = A[el.dataset.act]; if (!fn) return;
    if (el.tagName === 'BUTTON' || el.dataset.act === 'rp-jump') e.preventDefault();
    fn(el, e);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !layer.hidden) closeLayer(); });

  /* ---------- 시작 ---------- */
  if (window.DemoKit && DemoKit.reset) {
    DemoKit.reset({ onReset: function () { localStorage.removeItem(W.KEY); location.hash = '#/'; location.reload(); } });
  } else {
    document.addEventListener('DOMContentLoaded', function () { DemoKit.reset({ onReset: function () { localStorage.removeItem(W.KEY); location.hash = '#/'; location.reload(); } }); placeReset(); });
  }
  render.moved = false;
  render();
})();
