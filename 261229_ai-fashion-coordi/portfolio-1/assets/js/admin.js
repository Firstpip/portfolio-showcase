/* 아침옷장 운영 관리자 — 앱과 같은 저장소(w160341.v1)를 읽고 쓴다 */
(function () {
  'use strict';
  var S = W.load(); W._state = S;
  var view = document.getElementById('view'), layer = document.getElementById('layer');
  var I = window.ICON;
  var Q = new URLSearchParams(location.search);
  function commit() { W.save(S); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function it(id) { return W.byId(id, S.catalog); }
  function img(id) { var x = it(id); return '<img src="' + x.img + '" alt="' + esc(x.name) + '" loading="lazy">'; }
  function toast(m) { var w = document.getElementById('toasts'); w.innerHTML = '<div class="toast" role="status" data-testid="toast">' + esc(m) + '</div>'; clearTimeout(toast.t); toast.t = setTimeout(function () { w.innerHTML = ''; }, 2500); }
  function fmtDT(d, t) { return W.fmt(d + (t ? ' ' + t : '')); }
  var STB = { '접수': 'b-gray', '안내 중': 'b-yellow', '안내 완료': 'b-green', '취소': 'b-red' };
  window.addEventListener('storage', function (e) { if (e.key === W.KEY) { S = W.load(); W._state = S; render(); } });

  /* ---------- 옆 메뉴 ---------- */
  var NAV = [['dashboard', '#/', '대시보드', 'chart'], ['catalog', '#/catalog', '카탈로그', 'tag'], ['rules', '#/rules', '룰 관리', 'sliders'], ['preview', '#/preview', '코디 프리뷰', 'eye'],
    ['rentals', '#/rentals', '렌탈 문의', 'inbox'], ['erasure', '#/erasure', '파기 로그', 'shield'], ['settings', '#/settings', '설정', 'gear']];
  function sideHTML(cur) {
    var newR = S.rentals.filter(function (r) { return r.status === '접수'; }).length;
    var h = '<div class="brand"><span class="mk">아</span><span>아침옷장<small>운영 관리자</small></span></div><nav class="nav">';
    NAV.forEach(function (n, i) {
      if (i === 4) h += '<div class="nav-h">운영</div>';
      if (i === 6) h += '<div class="nav-h">서비스</div>';
      h += '<a href="' + n[1] + '" data-testid="admin-nav-' + n[0] + '"' + (cur === n[0] ? ' aria-current="page"' : '') + '>' + I(n[3], 20) + n[2] + (n[0] === 'rentals' && newR ? '<span class="cnt num" aria-label="접수 ' + newR + '건">' + newR + '</span>' : '') + '</a>';
    });
    h += '</nav><div class="grow"></div><nav class="nav"><a href="index.html#/" data-testid="link-app">' + I('phone', 20) + '앱 보기</a></nav>';
    h += '<div class="who"><span class="av">김</span><span><b>김도현</b><small>운영자 · ops@achimotjang.example</small></span></div>';
    h += '<div class="demo-note">시연용 프로토타입 · 샘플 데이터</div><div class="reset-slot"></div>';
    return h;
  }
  var side = document.getElementById('side'), drawer = document.getElementById('drawer'), menuBtn = document.getElementById('menu-btn');
  menuBtn.innerHTML = I('menu');
  function placeReset() {
    var b = document.querySelector('.kit-reset'); if (!b) return;
    var slot = (!drawer.hidden ? drawer : side).querySelector('.reset-slot'); if (slot && b.parentNode !== slot) slot.appendChild(b);
  }
  menuBtn.onclick = function () {
    drawer.hidden = false; drawer.innerHTML = '<div class="scrim" data-act="drawer-close"></div><aside class="side" aria-label="관리자 메뉴">' + sideHTML(curNav) + '</aside>';
    menuBtn.setAttribute('aria-expanded', 'true'); placeReset(); var a = drawer.querySelector('a'); if (a) a.focus();
  };
  function closeDrawer() { if (drawer.hidden) return; var b = drawer.querySelector('.kit-reset'); if (b) side.querySelector('.reset-slot').appendChild(b); drawer.hidden = true; drawer.innerHTML = ''; menuBtn.setAttribute('aria-expanded', 'false'); }

  /* ---------- 대화상자 ---------- */
  var lastFocus;
  function confirmBox(title, body, ok, fn, danger) {
    lastFocus = document.activeElement;
    layer.innerHTML = '<div class="scrim" data-act="close-layer"></div><div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dt"><h2 id="dt" tabindex="-1">' + title + '</h2><p>' + body + '</p><div class="row"><button type="button" class="btn plain" data-act="close-layer">취소</button><button type="button" class="btn' + (danger ? ' red' : '') + '" id="dok">' + ok + '</button></div></div>';
    layer.hidden = false; document.getElementById('dt').focus();
    document.getElementById('dok').onclick = function () { closeLayer(); fn(); };
  }
  function closeLayer() { layer.hidden = true; layer.innerHTML = ''; if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); }

  /* ---------- 라우터 ---------- */
  var routes = [], curNav = 'dashboard';
  function route(re, nav, fn, after) { routes.push({ re: re, nav: nav, fn: fn, after: after }); }
  function parseHash() { var h = location.hash.replace(/^#/, '') || '/'; var i = h.indexOf('?'); return { path: i < 0 ? h : h.slice(0, i), q: new URLSearchParams(i < 0 ? '' : h.slice(i + 1)) }; }
  var moved = false;
  function render() {
    var r = parseHash(); closeLayer(); closeDrawer();
    for (var i = 0; i < routes.length; i++) {
      var m = r.path.match(routes[i].re);
      if (m) {
        curNav = routes[i].nav; var kb = document.querySelector('.kit-reset'); if (kb) document.body.appendChild(kb); side.innerHTML = sideHTML(curNav);
        view.innerHTML = routes[i].fn(m, r.q);
        if (routes[i].after) routes[i].after(m, r.q);
        placeReset(); scrollCues(); window.scrollTo(0, 0);
        var h1 = view.querySelector('h1'); if (h1 && moved) h1.focus({ preventScroll: true }); moved = true;
        return;
      }
    }
    view.innerHTML = '<h1 tabindex="-1">화면을 찾을 수 없어요</h1><p><a class="btn" href="#/">대시보드로</a></p>';
  }
  window.addEventListener('hashchange', render);
  /* 가로로 넘치는 표: 위에 안내 줄 + 오른쪽 그림자(끝까지 밀면 사라짐) */
  function scrollCues() {
    view.querySelectorAll('.tbl-wrap').forEach(function (w) {
      var hint = w.previousElementSibling && w.previousElementSibling.classList.contains('scroll-hint') ? w.previousElementSibling : null;
      if (!hint) { hint = document.createElement('p'); hint.className = 'scroll-hint'; hint.innerHTML = '표를 옆으로 밀면 나머지 칸이 보여요' + I('chevR', 16); w.parentNode.insertBefore(hint, w); }
      function upd() { var over = w.scrollWidth > w.clientWidth + 1; hint.classList.toggle('on', over); w.classList.toggle('more', over && w.scrollLeft + w.clientWidth < w.scrollWidth - 2); }
      if (!w.dataset.cue) { w.dataset.cue = '1'; w.addEventListener('scroll', upd, { passive: true }); }
      upd();
    });
  }
  window.addEventListener('resize', function () { scrollCues(); });
  function h1(t) { return '<h1 tabindex="-1">' + t + '</h1>'; }
  function pager(total, page, per, act) {
    var n = Math.max(1, Math.ceil(total / per)), h = '<div class="pager"><span class="num">' + total.toLocaleString('ko-KR') + '건 중 ' + Math.min(total, (page - 1) * per + 1).toLocaleString('ko-KR') + '–' + Math.min(total, page * per).toLocaleString('ko-KR') + '</span><div class="pg">';
    var from = Math.max(1, Math.min(page - 2, n - 4)), to = Math.min(n, from + 4);
    h += '<button type="button" data-act="' + act + '" data-p="' + Math.max(1, page - 1) + '" aria-label="이전 쪽"' + (page === 1 ? ' aria-disabled="true"' : '') + '>' + I('chevL', 20) + '</button>';
    for (var p = from; p <= to; p++) h += '<button type="button" class="num" data-act="' + act + '" data-p="' + p + '"' + (p === page ? ' aria-current="page"' : '') + '>' + p + '</button>';
    h += '<button type="button" data-act="' + act + '" data-p="' + Math.min(n, page + 1) + '" aria-label="다음 쪽"' + (page === n ? ' aria-disabled="true"' : '') + '>' + I('chevR', 20) + '</button></div></div>';
    return h;
  }

  /* =====================================================================
     대시보드
     ===================================================================== */
  var span = 30;
  function rate(n, d) { return d ? n / d * 100 : 0; }
  function delta(c, p) { var d = Math.round((c - p) * 10) / 10; if (!d) return '<span class="badge b-gray num">변화 없음</span>'; return '<span class="badge ' + (d > 0 ? 'b-green' : 'b-red') + ' num">' + (d > 0 ? '+' : '−') + Math.abs(d).toFixed(1) + '%p</span>'; }
  route(/^\/$/, 'dashboard', function () {
    var M = W.metrics(S, span), c = M.cur, p = M.prev;
    var on = rate(c.done, c.signupsWithDemo), onP = rate(p.done, p.signups);
    var op = rate(c.opened, c.sent), opP = rate(p.opened, p.sent);
    var fbr = rate(c.fb, c.expo), fbP = rate(p.fb, p.expo);
    var cv = rate(c.conv, c.expo), cvP = rate(p.conv, p.expo);
    var ok = rate(c.sent - c.banner, c.sent), okP = rate(p.sent - p.banner, p.sent);
    var ot = rate(c.onTime, c.sent), otP = rate(p.onTime, p.sent);
    var r7 = M.ret[7], r1 = M.ret[1], r30 = M.ret[30];
    var mon = S.rentals.filter(function (r) { return r.at.slice(0, 7) === '2026-12'; }).length, monNew = S.rentals.filter(function (r) { return r.status === '접수'; }).length;
    function st(lb, v, d, extra) { return '<div class="stat"><div class="lb">' + lb + '</div><b class="v num" data-testid="stat-value">' + v + '</b><div class="d">' + (d || '') + (extra ? '<span class="num">' + extra + '</span>' : '') + '</div></div>'; }
    var cmp = span === 30 ? '' : ' 직전 7일 대비';
    var h = h1('안녕하세요, 김도현 님');
    h += '<div class="head" style="margin-top:32px"><h2>개요 <span class="muted num" style="font-weight:400">· ' + W.md(W.addDays(W.todayIso, -span + 1)) + ' ~ ' + W.md(W.todayIso) + '</span></h2><div class="acts"><label class="sr" for="span">기간</label><select class="sel" id="span" data-act-change="span"><option value="7"' + (span === 7 ? ' selected' : '') + '>최근 7일</option><option value="30"' + (span === 30 ? ' selected' : '') + '>최근 30일</option></select></div></div>';
    h += '<div class="stats">' +
      st('온보딩 완료율', on.toFixed(1) + '%', span === 7 ? delta(on, onP) : '', '가입 ' + c.signupsWithDemo.toLocaleString('ko-KR') + '명 중 ' + c.done.toLocaleString('ko-KR') + '명') +
      st('푸시 열람률', op.toFixed(1) + '%', span === 7 ? delta(op, opP) : '', '발송 ' + c.sent.toLocaleString('ko-KR') + '건') +
      st('피드백율', fbr.toFixed(1) + '%', span === 7 ? delta(fbr, fbP) : '', '피드백 ' + c.fb.toLocaleString('ko-KR') + '건') +
      st('전환율(제휴몰 이동)', cv.toFixed(1) + '%', span === 7 ? delta(cv, cvP) : '', '이동 ' + c.conv.toLocaleString('ko-KR') + '건') +
      st('리텐션 D1 · D7', rate(r1[0], r1[1]).toFixed(1) + '% · ' + rate(r7[0], r7[1]).toFixed(1) + '%', '', r30[1] ? 'D30 ' + rate(r30[0], r30[1]).toFixed(1) + '%' : 'D30은 가입 30일이 지난 사용자가 생기는 12월 30일부터') +
      st('푸시 발송 성공률', ok.toFixed(2) + '%', span === 7 ? delta(ok, okP) : '', '재시도 후 실패 ' + c.banner + '건 → 인앱 배너') +
      st('발송 시각 ±5분 준수율', ot.toFixed(2) + '%', span === 7 ? delta(ot, otP) : '', '목표 99%') +
      st('이번 달 렌탈 문의', mon + '건', '<span class="badge b-gray num">접수 ' + monNew + '</span>', '') + '</div>';
    h += '<div class="head" style="margin-top:56px"><h2>최근 렌탈 문의</h2><a class="btn out" href="#/rentals">전체 보기</a></div>';
    h += '<div class="tbl-wrap"><table><thead><tr><th>번호</th><th>문의일</th><th>문의자</th><th>아이템</th><th>희망 날짜</th><th>상태</th></tr></thead><tbody>';
    S.rentals.slice().reverse().slice(0, 5).forEach(function (r) {
      h += '<tr><td><a class="rl num" href="#/rentals/' + r.id + '">' + r.id + '</a></td><td class="num">' + W.md(r.at) + '</td><td>' + esc(r.name) + '</td><td>' + it(r.item).name + '</td><td class="num">' + W.mdw(r.want) + '</td><td><span class="badge ' + STB[r.status] + '">' + r.status + '</span></td></tr>';
    });
    h += '</tbody></table></div><p class="muted" style="margin-top:24px;font-size:12px;line-height:16px">지표는 가입자 ' + W.N_USERS.toLocaleString('ko-KR') + '명의 이벤트 기록(진단 완료·푸시 발송·열람·피드백·제휴몰 이동·재방문)에서 계산해요. 앱에서 한 조작은 바로 더해져요.</p>';
    return h;
  }, function () { document.getElementById('span').addEventListener('change', function (e) { span = +e.target.value; render(); }); });

  /* =====================================================================
     카탈로그
     ===================================================================== */
  var catPage = 1, catQ = '', catG = '';
  function catalogSorted() { return S.catalog.slice().sort(function (a, b) { return b.reg.localeCompare(a.reg) || b.id.localeCompare(a.id); }); }
  function usedIn(id) { var n = 0; W.OUTFIT_SETS.forEach(function (s) { s.forEach(function (o) { if (o.indexOf(id) >= 0) n++; }); }); Object.keys(W.EVENT_POOLS).forEach(function (k) { W.EVENT_POOLS[k].forEach(function (o) { if (o.indexOf(id) >= 0) n++; }); }); return n; }
  route(/^\/catalog$/, 'catalog', function () {
    var list = catalogSorted().filter(function (x) { return (!catQ || x.name.indexOf(catQ) >= 0) && (!catG || x.gender === catG); });
    var per = 10, pages = Math.max(1, Math.ceil(list.length / per)); if (catPage > pages) catPage = pages;
    var cnt = { '여성': 0, '남성': 0, '공용': 0 }; S.catalog.forEach(function (x) { cnt[x.gender]++; });
    var h = '<div class="head"><div>' + h1('카탈로그') + '<p class="sub-t num">아이템 ' + S.catalog.length + '개(여성 ' + cnt['여성'] + ' · 공용 ' + cnt['공용'] + ' · 남성 ' + cnt['남성'] + ') · 배경 제거 필요 ' + S.catalog.filter(function (x) { return x.bg !== '완료'; }).length + ' · 추천 대상(배경 제거 완료) 여성 모드 ' + W.recCount(S.catalog, 'female') + ' · 남성 모드 ' + W.recCount(S.catalog, 'male') + '</p></div><div class="acts">' +
      '<label class="sr" for="cq">이름 검색</label><input class="inp" id="cq" type="search" placeholder="이름 검색" value="' + esc(catQ) + '" style="width:200px">' +
      '<label class="sr" for="cg">성별</label><select class="sel" id="cg"><option value="">성별 전체</option>' + W.VOCAB.gender.map(function (g) { return '<option' + (g === catG ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select>' +
      '<a class="btn" href="#/catalog/new">' + I('plus', 20) + '아이템 추가</a></div></div>';
    h += '<div class="tbl-wrap"><table><thead><tr><th><span class="sr">이미지</span></th><th>이름</th><th>분류</th><th>색상</th><th>실루엣</th><th>소재</th><th>두께</th><th>무드</th><th>성별</th><th>배경 제거</th><th class="r">가격</th></tr></thead><tbody>';
    if (!list.length) h += '<tr><td colspan="11" class="muted" style="text-align:center;padding:32px 0">조건에 맞는 아이템이 없어요</td></tr>';
    list.slice((catPage - 1) * per, catPage * per).forEach(function (x) {
      h += '<tr class="click" data-testid="catalog-row" data-href="#/catalog/' + x.id + '"><td class="img">' + img(x.id) + '</td><td><a class="rl" href="#/catalog/' + x.id + '" title="' + esc(x.name) + '"><span class="ell" style="max-width:180px">' + esc(x.name) + '</span></a></td><td>' + x.category + '</td><td>' + x.color + '</td><td>' + x.silhouette + '</td><td>' + x.material + '</td><td>' + x.thickness + '</td><td>' + x.mood + '</td><td>' + x.gender + '</td><td><span class="badge ' + (x.bg === '완료' ? 'b-green' : 'b-yellow') + '">' + (x.bg === '완료' ? I('check', 14) : I('alert', 14)) + x.bg + '</span></td><td class="r num">' + W.won(x.price) + '</td></tr>';
    });
    h += '</tbody></table></div>' + pager(list.length, catPage, per, 'cat-page');
    return h;
  }, function () {
    var q = document.getElementById('cq'), g = document.getElementById('cg');
    q.addEventListener('input', function () { catQ = q.value.trim(); catPage = 1; var pos = q.selectionStart; render(); var n = document.getElementById('cq'); n.focus(); n.setSelectionRange(pos, pos); });
    g.addEventListener('change', function () { catG = g.value; catPage = 1; render(); });
  });
  var draft = null;
  route(/^\/catalog\/(\w+)$/, 'catalog', function (m) {
    var isNew = m[1] === 'new', x = isNew ? null : S.catalog.filter(function (c) { return c.id === m[1]; })[0];
    if (!isNew && !x) return h1('없는 아이템이에요') + '<p><a class="btn out" href="#/catalog">카탈로그로</a></p>';
    if (!draft || draft._for !== m[1]) draft = isNew ? { _for: 'new', id: 'i20', name: '', img: '', category: '', color: '', silhouette: '', material: '', thickness: '', mood: '', gender: '', bg: '수동 처리 필요', mall: 'moa', price: '' } : JSON.parse(JSON.stringify(x));
    draft._for = m[1];
    var d = draft;
    var h = '<a class="back" href="#/catalog">' + I('chevL', 18) + '카탈로그</a><div class="head"><div style="display:flex;gap:12px;align-items:center">' + h1(isNew ? '아이템 추가' : esc(x.name)) + (isNew ? '' : '<span class="badge ' + (x.bg === '완료' ? 'b-green' : 'b-yellow') + '">배경 제거 ' + x.bg + '</span>') + '</div></div>';
    if (!isNew) {
      h += '<div class="meta-l"><span>' + I('tag', 18) + x.id + '</span><span class="num">' + I('calendar', 18) + W.md(x.reg) + ' 등록</span><span>' + I('bag', 18) + W.MALLS.filter(function (ml) { return ml.id === x.mall; })[0].name + '</span></div>';
      h += '<div class="kpis"><div class="stat"><div class="lb">사용된 코디 수</div><b class="v num">' + usedIn(x.id) + '안</b><div class="d">오늘 코디·이벤트 코디 후보 기준</div></div><div class="stat"><div class="lb">이번 달 제휴몰 이동</div><b class="v num">' + W.clicksFor(x.id, S).toLocaleString('ko-KR') + '건</b><div class="d">대시보드 전환 기록과 같은 출처</div></div><div class="stat"><div class="lb">가격</div><b class="v num">' + W.won(x.price) + '</b><div class="d">규칙 가격 ' + W.won(W.price(x)) + '</div></div></div>';
    }
    h += '<div id="err-sum"></div><form id="cform" novalidate>';
    h += '<div class="form-sec"><div class="lb"><h2>이미지</h2><p>정사각 1장. 배경 제거는 운영자가 직접 처리하고 상태를 바꿔 주세요.</p></div><div class="fx"><div style="display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap"><div class="pic" id="pic">' + (d.img ? '<img src="' + d.img + '" alt="">' : '이미지를 골라 주세요') + '</div>' + (isNew ? '<button type="button" class="btn out" data-act="pick-img">' + I('image', 20) + '샘플 이미지 선택</button>' : '') + '</div><div class="err" id="e-img"></div>' +
      '<div><div style="font-weight:500;margin-bottom:4px" id="bg-lb">배경 제거</div><div class="radios" role="radiogroup" aria-labelledby="bg-lb">' + W.VOCAB.bg.map(function (v) { return '<button type="button" class="radio" role="radio" data-act="radio" data-k="bg" data-v="' + v + '" aria-checked="' + (d.bg === v) + '"><span class="dot"></span>' + v + '</button>'; }).join('') + '</div></div></div></div>';
    h += '<div class="form-sec"><div class="lb"><h2>기본 정보</h2><p>이름과 판매 정보. 가격은 분류·소재·길이 규칙 가격을 기본으로 써요.</p></div><div class="fx"><label class="f">이름<input class="inp" id="f-name" value="' + esc(d.name) + '" maxlength="30"><span class="err" id="e-name"></span></label>' +
      '<div class="grid2"><label class="f">가격(원)<input class="inp num" id="f-price" inputmode="numeric" value="' + esc(d.price) + '"><span class="err" id="e-price"></span></label><label class="f">대표 제휴몰<select class="sel" id="f-mall">' + W.MALLS.map(function (ml) { return '<option value="' + ml.id + '"' + (d.mall === ml.id ? ' selected' : '') + '>' + ml.name + '</option>'; }).join('') + '</select></label></div></div></div>';
    h += '<div class="form-sec"><div class="lb"><h2>태그 6개 항목</h2><p>지정 어휘에서만 골라요. 자유 입력은 받지 않아요. 6개가 모두 있어야 추천에 쓰여요.</p></div><div class="fx"><div class="grid2">' +
      ['category', 'color', 'silhouette', 'material', 'thickness', 'mood'].map(function (k) { return '<label class="f">' + W.VOCAB_LABEL[k] + '<select class="sel" id="f-' + k + '"><option value="">선택</option>' + W.VOCAB[k].map(function (v) { return '<option' + (d[k] === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select><span class="err" id="e-' + k + '"></span></label>'; }).join('') + '</div></div></div>';
    h += '<div class="form-sec"><div class="lb"><h2>성별 태그</h2><p>여성 모드는 여성·공용, 남성 모드는 남성·공용 아이템만 추천해요.</p></div><div class="fx"><div class="radios" role="radiogroup" aria-label="성별 태그">' + W.VOCAB.gender.map(function (v) { return '<button type="button" class="radio" role="radio" data-act="radio" data-k="gender" data-v="' + v + '" aria-checked="' + (d.gender === v) + '"><span class="dot"></span>' + v + '</button>'; }).join('') + '</div><span class="err" id="e-gender"></span></div></div>';
    h += '<div class="form-foot"><a class="btn plain" href="#/catalog">취소</a><button type="submit" class="btn">' + (isNew ? '추가하기' : '저장') + '</button></div></form>';
    return h;
  }, function (m) {
    var f = document.getElementById('cform'); if (!f) return;
    f.addEventListener('input', function (e) { var k = e.target.id.replace('f-', ''); if (k in draft) draft[k] = e.target.value; validateField(k); });
    f.addEventListener('change', function (e) { var k = e.target.id.replace('f-', ''); if (k in draft) draft[k] = e.target.value; validateField(k); if (['category', 'material'].indexOf(k) >= 0 && m[1] === 'new' && !draft._priceTouched) suggestPrice(); });
    document.getElementById('f-price').addEventListener('input', function () { draft._priceTouched = true; });
    f.addEventListener('submit', function (e) { e.preventDefault(); saveItem(m[1]); });
  });
  function suggestPrice() { if (!draft.category || !draft.material) return; var p = W.price({ category: draft.category, material: draft.material, padding: false, shirt: false, long: /롱/.test(draft.name) }); draft.price = String(p); document.getElementById('f-price').value = p; validateField('price'); }
  /* 값이 바뀔 때마다(사람이 입력하든 규칙이 채우든) 그 칸의 검증 상태를 다시 계산한다 */
  function fieldError(k) {
    var d = draft;
    if (k === 'price') return /^\d{4,7}$/.test(String(d.price).replace(/,/g, '')) ? '' : '숫자로 입력해 주세요(원)';
    if (k === 'name') return d.name.trim() ? '' : '이름을 입력해 주세요';
    if (k === 'img') return d.img ? '' : '이미지를 골라 주세요';
    if (k === 'gender') return d.gender ? '' : '성별 태그를 골라 주세요';
    if (W.VOCAB_LABEL[k]) return d[k] ? '' : W.jw(W.VOCAB_LABEL[k], '을') + ' 골라 주세요';
    return '';
  }
  function validateField(k) {
    var er = document.getElementById('e-' + k), inp = document.getElementById('f-' + k);
    if (!er || !er.innerHTML) return;   // 제출 전에는 오류를 먼저 띄우지 않는다
    var msg = fieldError(k);
    er.innerHTML = msg ? I('alert', 14) + msg : '';
    if (inp) { if (msg) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); }
    var sum = document.getElementById('err-sum');
    if (sum && sum.innerHTML) {   // 위 요약도 지금 남은 오류로 다시 쓴다
      var errs = {};
      ['img', 'name', 'price', 'gender'].concat(TAG_KEYS).forEach(function (q) { var e = document.getElementById('e-' + q); if (e && e.innerHTML) errs[q] = fieldError(q); });
      sum.innerHTML = Object.keys(errs).length ? errSummary(errs) : '';
    }
  }
  var TAG_KEYS = ['category', 'color', 'silhouette', 'material', 'thickness', 'mood'];
  function errSummary(errs) {
    var miss = TAG_KEYS.filter(function (k) { return errs[k]; });
    return '<div class="err-box" role="alert">' + I('alert', 20) + '<span>저장하지 못했어요. ' + (miss.length ? '6개 항목 중 ' + miss.length + '개가 비었어요: ' + miss.map(function (k) { return W.VOCAB_LABEL[k]; }).join(', ') + '. ' : '') + Object.keys(errs).filter(function (k) { return miss.indexOf(k) < 0; }).map(function (k) { return errs[k]; }).join(' · ') + '</span></div>';
  }
  function saveItem(id) {
    var d = draft, miss = [];
    ['category', 'color', 'silhouette', 'material', 'thickness', 'mood'].forEach(function (k) { if (!d[k]) miss.push(k); });
    var errs = {};
    ['img', 'name', 'price', 'gender'].concat(miss).forEach(function (k) { var e = fieldError(k); if (e) errs[k] = e; });
    Object.keys(errs).forEach(function (k) { var e = document.getElementById('e-' + k); if (e) e.innerHTML = I('alert', 14) + errs[k]; var inp = document.getElementById('f-' + k); if (inp) inp.setAttribute('aria-invalid', 'true'); });
    var sum = document.getElementById('err-sum');
    if (Object.keys(errs).length) {
      sum.innerHTML = errSummary(errs);
      sum.scrollIntoView({ block: 'center' }); return;
    }
    var item = { id: d.id, name: d.name.trim(), img: d.img, category: d.category, color: d.color, silhouette: d.silhouette, material: d.material, thickness: d.thickness, mood: d.mood, gender: d.gender, bg: d.bg, mall: d.mall, price: +String(d.price).replace(/,/g, ''), reg: id === 'new' ? W.todayIso : d.reg };
    if (id === 'new') {
      var n = 20; S.catalog.forEach(function (c) { var k = +c.id.slice(1); if (k >= n) n = k + 1; }); item.id = 'i' + n; if (n === 20) item.id = 'i20';
      S.catalog.push(item); commit(); draft = null; catPage = 1; catQ = ''; catG = ''; toast(W.jw(item.name, '을') + ' 카탈로그 맨 위에 추가했어요'); location.hash = '#/catalog';
    } else {
      S.catalog = S.catalog.map(function (c) { return c.id === id ? item : c; }); commit(); draft = null; toast('저장했어요'); location.hash = '#/catalog';
    }
  }

  /* =====================================================================
     룰 관리 · 코디 프리뷰
     ===================================================================== */
  var rdraft = null, cond = { season: '가을 뮤트', body: 'H', temp: -5, taste: 'me' };
  var TASTE_PRESET = { me: ['기본 취향', null], fit: ['여유 핏 선호', { color: 0.4, fit: 0.9, formal: 0.3, warm: 0.6 }], formal: ['격식 선호', { color: 0.3, fit: 0.3, formal: 0.9, warm: 0.5 }] };
  function tasteOf(k) { return TASTE_PRESET[k][1] || S.taste; }
  function ensureDraft() { if (!rdraft) rdraft = { rules: JSON.parse(JSON.stringify(S.rules)), params: JSON.parse(JSON.stringify(S.params)) }; return rdraft; }
  function dirty() { return rdraft && JSON.stringify(rdraft.rules) + JSON.stringify(rdraft.params) !== JSON.stringify(S.rules) + JSON.stringify(S.params); }
  function matrixHTML() {
    var d = ensureDraft(), groups = [['상의', 3], ['하의', 4], ['원피스', 2]];
    var h = '<div class="tbl-wrap"><table class="matrix compact"><thead><tr class="grp"><th></th>' + groups.map(function (g) { return '<th colspan="' + g[1] + '">' + g[0] + '</th>'; }).join('') + '</tr><tr><th>체형</th>' + W.RULE_COLS.map(function (c) { return '<th>' + c.sil + '</th>'; }).join('') + '</tr></thead><tbody>';
    W.BODY_ORDER.forEach(function (b) {
      h += '<tr><td style="font-weight:500">' + W.BODY[b] + '</td>' + d.rules[b].map(function (v, i) {
        var ch = v !== S.rules[b][i];
        return '<td><button type="button" class="mc m' + v + (ch ? ' changed' : '') + '" data-act="cell" data-b="' + b + '" data-i="' + i + '" aria-label="' + W.BODY[b] + ' × ' + W.RULE_COLS[i].group + ' ' + W.RULE_COLS[i].sil + ': ' + W.MATCH[v] + '. 누르면 바뀜"><span class="sym" aria-hidden="true">' + W.MATCH_SYM[v] + '</span><span class="tx">' + W.MATCH[v] + '</span></button></td>';
      }).join('') + '</tr>';
    });
    h += '</tbody></table></div><div class="legend"><span>● 추천 — 점수 가산</span><span>◐ 허용</span><span>○ 피함 — 그 실루엣이 든 코디는 추천에서 뺌</span><span>칸을 누를 때마다 추천 → 허용 → 피함 순으로 바뀌어요</span></div>';
    return h;
  }
  function paramsHTML() {
    var p = ensureDraft().params, sum = Math.round((+p.wWeather + +p.wDiag + +p.wTaste) * 100) / 100;
    function num(k, lb, hint, step) { return '<label>' + lb + '<input class="inp num" type="number" step="' + (step || 0.05) + '" min="0" max="' + (step === 1 ? 30 : 1) + '" data-p="' + k + '" value="' + (step === 1 ? p[k] : (+p[k]).toFixed(2)) + '"><small>' + hint + '</small></label>'; }
    var h = '<div class="params">' + num('wWeather', '날씨 가중치', '기온·두께 맞춤') + num('wDiag', '진단 가중치', '퍼스널컬러·체형 룰') + num('wTaste', '취향 가중치', '피드백으로 바뀐 취향 벡터') +
      '<label>재생성 한도(1일)<select class="sel num" data-p="regenLimit">' + [1, 2, 3, 4, 5].map(function (n) { return '<option' + (+p.regenLimit === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select><small>앱 홈의 남은 재생성에 바로 반영</small></label>' +
      num('tCold', '아주 두꺼움 경계(°)', '이 기온 미만', 1) + num('tCool', '두꺼움 경계(°)', '이 기온 미만', 1) + num('tMild', '보통 경계(°)', '이 기온 미만, 이상은 얇음', 1) +
      '<div style="display:grid;gap:4px;align-content:start"><span style="font-weight:500">가중치 합</span><b class="num" id="wsum" style="height:44px;display:flex;align-items:center">' + sum.toFixed(2) + (sum === 1 ? '' : ' · 1.00이 되게 맞춰 주세요') + '</b></div></div>';
    return h;
  }
  function logHTML() { return '<ul class="log">' + S.rulesLog.slice(0, 5).map(function (l) { return '<li><span class="t num">' + W.fmt(l.at) + '</span><span>' + esc(l.what) + ' <span class="muted">· ' + l.by + '</span></span></li>'; }).join('') + '</ul>'; }
  function saveBar() { return '<div class="form-foot" style="border-top:1px solid var(--a-row);margin-top:24px"><span class="muted" style="margin-right:auto;align-self:center" id="dirty">' + (dirty() ? '저장하지 않은 변경이 있어요' : '저장된 상태예요') + '</span><button type="button" class="btn plain" data-act="rules-undo">되돌리기</button><button type="button" class="btn" data-act="rules-save">저장</button></div>'; }
  function condHTML(btn) {
    return '<div class="cond"><label>퍼스널컬러<select class="sel" data-c="season">' + W.SEASONS.map(function (s) { return '<option' + (cond.season === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' +
      '<label>체형<select class="sel" data-c="body">' + W.BODY_ORDER.map(function (b) { return '<option value="' + b + '"' + (cond.body === b ? ' selected' : '') + '>' + W.BODY[b] + '</option>'; }).join('') + '</select></label>' +
      '<label>기온<select class="sel num" data-c="temp">' + [-10, -5, 0, 5, 10, 15, 20, 25].map(function (t) { return '<option value="' + t + '"' + (cond.temp === t ? ' selected' : '') + '>' + W.deg(t) + '</option>'; }).join('') + '</select></label>' +
      '<label>취향 예시<select class="sel" data-c="taste">' + Object.keys(TASTE_PRESET).map(function (k) { return '<option value="' + k + '"' + (cond.taste === k ? ' selected' : '') + '>' + TASTE_PRESET[k][0] + '</option>'; }).join('') + '</select></label>' + (btn ? '<button type="button" class="btn" data-act="preview-run">' + I('eye', 20) + '미리보기</button>' : '') + '</div>';
  }
  function runPreview(useDraft) {
    var src = useDraft ? ensureDraft() : { rules: S.rules, params: S.params };
    var p = {}; Object.keys(src.params).forEach(function (k) { p[k] = +src.params[k]; });
    return W.preview({ season: cond.season, body: cond.body, temp: +cond.temp, taste: tasteOf(cond.taste) }, src.rules, p, S.catalog);
  }
  function rulesPage() {
    ensureDraft();
    var h = '<div class="head"><div>' + h1('룰 관리') + '<p class="sub-t">체형 7종 × 실루엣 매칭표와 점수 파라미터. 저장하면 다음 코디 생성부터 쓰여요.</p></div><div class="acts"><a class="btn out" href="#/preview">' + I('eye', 20) + '코디 프리뷰</a></div></div>';
    h += '<div class="rules-grid"><section class="r-m"><h2>체형 × 실루엣 매칭표</h2>' + matrixHTML() + '</section>' +
      '<aside class="live" aria-label="편집 중인 룰로 본 미리보기"><h2>편집 중 미리보기</h2><p class="muted" style="margin:4px 0 0;font-size:12px;line-height:16px">저장 전 값으로 바로 계산해요</p>' + liveHTML() + '</aside>' +
      '<section class="r-rest"><hr class="hr"><h2 style="margin-bottom:16px">점수 파라미터</h2>' + paramsHTML() + saveBar() + '<hr class="hr"><h2>변경 이력</h2>' + logHTML() + '</section></div>';
    return h;
  }
  function liveHTML() {
    var res = runPreview(true), base = runPreview(false);
    return condHTML(false).replace('class="cond"', 'class="cond two"') + '<ol>' + res.top.map(function (r, i) {
      var was = base.top.map(function (b) { return b.ids.join(); }).indexOf(r.ids.join());
      return '<li><b class="num">' + (i + 1) + '</b><span class="th4">' + r.ids.map(img).join('') + '</span><span class="num" style="text-align:right">' + r.total.toFixed(3) + '<br><small class="muted">' + (was === i ? '변동 없음' : was < 0 ? '새로 진입' : (was + 1) + '위 → ' + (i + 1) + '위') + '</small></span></li>';
    }).join('') + '</ol><p class="muted num" style="margin:12px 0 0;font-size:12px;line-height:16px">후보 ' + res.total + '안 · 룰 통과 ' + res.passed + ' · 피함으로 제외 ' + res.filtered + '</p>';
  }
  function previewPage() {
    var res = runPreview(false), P = S.params;
    var h = '<div class="head"><div>' + h1('코디 프리뷰') + '<p class="sub-t">저장된 룰로 조건별 추천 3안과 점수 내역을 확인해요.</p></div><div class="acts"><a class="btn out" href="#/rules">' + I('sliders', 20) + '룰 관리</a></div></div>';
    h += '<div class="split cond-left" style="margin-top:24px"><div class="pv-cond"><h2>조건</h2>' + condHTML(true) + '<p class="muted num" style="margin:16px 0 0;font-size:12px;line-height:16px">후보 ' + res.total + '안 · 룰 통과 ' + res.passed + ' · 피함으로 제외 ' + res.filtered + '<br>가중치 날씨 ' + (+P.wWeather).toFixed(2) + ' · 진단 ' + (+P.wDiag).toFixed(2) + ' · 취향 ' + (+P.wTaste).toFixed(2) + '</p></div><div><h2>추천 3안</h2>' + prowsHTML(res, P) + '</div></div>';
    return h;
  }
  function prowsHTML(res, params) {
    if (!res.top.length) return '<p class="muted" style="margin-top:24px">룰을 통과한 코디가 없어요. 피함 칸을 줄여 보세요.</p>';
    return '<ol class="prows">' + res.top.map(function (r, i) {
      return '<li class="prow"><div class="rk"><b>' + (i + 1) + '순위</b><span class="num">' + r.total.toFixed(3) + '</span></div><div class="th4">' + r.ids.map(img).join('') + '</div>' +
        '<div class="bd"><div class="nm">' + r.ids.map(function (id) { return it(id).name; }).join(' · ') + '</div><dl class="num"><div><dt>날씨</dt><dd>' + r.weather.toFixed(2) + ' × ' + (+params.wWeather).toFixed(2) + ' = <b>' + (r.weather * params.wWeather).toFixed(3) + '</b></dd></div><div><dt>진단</dt><dd>' + r.diag.toFixed(2) + ' × ' + (+params.wDiag).toFixed(2) + ' = <b>' + (r.diag * params.wDiag).toFixed(3) + '</b></dd></div><div><dt>취향</dt><dd>' + r.taste.toFixed(2) + ' × ' + (+params.wTaste).toFixed(2) + ' = <b>' + (r.taste * params.wTaste).toFixed(3) + '</b></dd></div></dl></div></li>';
    }).join('') + '</ol>';
  }
  function bindRules() {
    view.querySelectorAll('[data-p]').forEach(function (el) {
      el.addEventListener('change', function () {
        var d = ensureDraft(); d.params[el.dataset.p] = el.dataset.p === 'regenLimit' ? +el.value : +el.value;
        var y = window.scrollY; render(); window.scrollTo(0, y); var n = view.querySelector('[data-p="' + el.dataset.p + '"]'); if (n) n.focus();
      });
    });
    bindCond();
  }
  function bindCond() {
    view.querySelectorAll('[data-c]').forEach(function (el) {
      el.addEventListener('change', function () { cond[el.dataset.c] = el.dataset.c === 'temp' ? +el.value : el.value; var y = window.scrollY; render(); window.scrollTo(0, y); var n = view.querySelector('[data-c="' + el.dataset.c + '"]'); if (n) n.focus(); });
    });
  }
  route(/^\/rules$/, 'rules', rulesPage, bindRules);
  route(/^\/preview$/, 'preview', previewPage, bindCond);

  /* =====================================================================
     렌탈 문의
     ===================================================================== */
  var rf = '전체';
  route(/^\/rentals$/, 'rentals', function () {
    var all = S.rentals.slice().reverse(), c = { '전체': all.length }; W.RENTAL_STATUS.forEach(function (s) { c[s] = all.filter(function (r) { return r.status === s; }).length; });
    var list = rf === '전체' ? all : all.filter(function (r) { return r.status === rf; });
    var h = '<div class="head"><div>' + h1('렌탈 문의') + '<p class="sub-t">1회성 문의예요. 운영자가 연락처로 대여 가능 여부를 안내하고 상태를 바꿔 주세요.</p></div></div>';
    h += '<div class="tabs" role="tablist" aria-label="상태 필터">' + ['전체'].concat(W.RENTAL_STATUS).map(function (s) { return '<button type="button" role="tab" data-act="rf" data-v="' + s + '" aria-selected="' + (rf === s) + '">' + s + '<span class="n">' + c[s] + '</span></button>'; }).join('') + '</div>';
    h += '<div class="tbl-wrap" style="margin-top:8px"><table><thead><tr><th>번호</th><th>문의일</th><th>문의자</th><th>아이템</th><th>희망 날짜</th><th>연락</th><th>요청 사항</th><th>상태</th></tr></thead><tbody>';
    if (!list.length) h += '<tr><td colspan="8" class="muted" style="text-align:center;padding:32px 0">' + rf + ' 상태의 문의가 없어요</td></tr>';
    list.forEach(function (r) {
      var x = it(r.item);
      h += '<tr class="click" data-testid="rental-row" data-href="#/rentals/' + r.id + '"><td><a class="rl num" href="#/rentals/' + r.id + '">' + r.id + '</a></td><td class="num">' + W.md(r.at) + '</td><td>' + esc(r.name) + '</td><td><span style="display:flex;gap:8px;align-items:center"><img src="' + x.img + '" alt="" style="width:32px;height:32px;border-radius:6px;object-fit:cover;background:#F4F4F5">' + x.name + '</span></td><td class="num">' + W.mdw(r.want) + '</td><td class="num">' + r.method + ' · ' + r.phone + '</td><td><span class="ell" data-testid="rental-note-cell" title="' + esc(r.note) + '" style="max-width:200px">' + esc(r.note) + '</span></td><td><span class="badge ' + STB[r.status] + '">' + r.status + '</span></td></tr>';
    });
    return h + '</tbody></table></div>';
  });
  route(/^\/rentals\/([\w-]+)$/, 'rentals', function (m) {
    var r = S.rentals.filter(function (x) { return x.id === m[1]; })[0];
    if (!r) return h1('없는 문의예요') + '<p><a class="btn out" href="#/rentals">목록으로</a></p>';
    var x = it(r.item), dd = W.diffDays(W.todayIso, r.want), nth = S.rentals.filter(function (q) { return q.name === r.name && q.at <= r.at; }).length;
    var next = r.status === '접수' ? '안내 중' : r.status === '안내 중' ? '안내 완료' : null;
    var h = '<a class="back" href="#/rentals">' + I('chevL', 18) + '렌탈 문의</a><div class="head"><div style="display:flex;gap:12px;align-items:center">' + h1('문의 ' + r.id) + '<span class="badge ' + STB[r.status] + '">' + r.status + '</span></div><div class="acts">' +
      (r.status === '취소' || r.status === '안내 완료' ? '' : '<button type="button" class="btn red" data-act="r-cancel" data-id="' + r.id + '">취소 처리</button>') + (next ? '<button type="button" class="btn" data-act="r-status" data-id="' + r.id + '" data-v="' + next + '">' + W.jw(next, '로') + '</button>' : '') + '</div></div>';
    h += '<div class="meta-l"><span class="num">' + I('calendar', 18) + W.md(r.at) + ' 문의</span><span>' + I('user', 18) + esc(r.name) + '</span><span class="num">' + I('phone', 18) + r.method + ' · ' + r.phone + '</span></div>';
    h += '<div class="kpis"><div class="stat"><div class="lb">희망일까지</div><b class="v num">' + (dd > 0 ? dd + '일' : dd === 0 ? '오늘' : '지남') + '</b><div class="d num">' + W.mdw(r.want) + '</div></div><div class="stat"><div class="lb">아이템 가격</div><b class="v num">' + W.won(x.price) + '</b><div class="d">' + x.name + '</div></div><div class="stat"><div class="lb">이 문의자의 문의</div><b class="v num">' + nth + '번째</b><div class="d">같은 이름 기준</div></div></div>';
    h += '<hr class="hr"><h2>문의 내용</h2><dl class="sum"><dt>아이템</dt><dd><span style="display:flex;gap:12px;align-items:center"><img src="' + x.img + '" alt="" style="width:40px;height:40px;border-radius:8px;object-fit:cover;background:#F4F4F5">' + x.name + ' · ' + x.category + '</span></dd><dt>희망 날짜</dt><dd class="num">' + W.mdw(r.want) + '</dd><dt>연락 방법</dt><dd class="num">' + r.method + ' · ' + r.phone + '</dd><dt>요청 사항</dt><dd>' + (esc(r.note) || '<span class="muted">없음</span>') + '</dd></dl>';
    h += '<hr class="hr"><h2>운영 메모</h2><p class="muted" style="margin:4px 0 12px">앱의 문의 내역에 \'운영자 안내\'로 보여요.</p><label class="sr" for="memo">운영 메모</label><textarea class="inp" id="memo" maxlength="300" placeholder="예: 1월 8일 18시 이후 퀵 수령 가능 안내">' + esc(r.memo) + '</textarea><div class="form-foot"><button type="button" class="btn" data-act="r-memo" data-id="' + r.id + '">메모 저장</button></div>';
    return h;
  });

  /* =====================================================================
     파기 로그
     ===================================================================== */
  var ek = '전체', ep = 1, eSpan = 30;
  route(/^\/erasure$/, 'erasure', function () {
    var rows = W.erasureBase().concat(S.erasureExtra), from = W.addDays(W.todayIso, -eSpan + 1);
    rows = rows.filter(function (r) { return (ek === '전체' || r.kind === ek) && r.date >= from; }).sort(function (a, b) { return (b.date + b.time).localeCompare(a.date + a.time); });
    var per = 20, pages = Math.max(1, Math.ceil(rows.length / per)); if (ep > pages) ep = pages;
    var cnt = { '셀피 원본': 0, '탈퇴': 0 }; W.erasureBase().concat(S.erasureExtra).forEach(function (r) { if (r.date >= from) cnt[r.kind]++; });
    var h = '<div class="head"><div>' + h1('개인정보 파기 로그') + '<p class="sub-t">셀피 원본은 분석 직후, 탈퇴 회원의 진단 지표·피드백·문의 연락처는 탈퇴 즉시 파기하고 기록해요.</p></div><div class="acts"><label class="sr" for="espan">기간</label><select class="sel" id="espan"><option value="7"' + (eSpan === 7 ? ' selected' : '') + '>최근 7일</option><option value="30"' + (eSpan === 30 ? ' selected' : '') + '>최근 30일</option></select></div></div>';
    h += '<div class="tabs" role="tablist" aria-label="종류">' + [['전체', cnt['셀피 원본'] + cnt['탈퇴']], ['셀피 원본', cnt['셀피 원본']], ['탈퇴', cnt['탈퇴']]].map(function (t) { return '<button type="button" role="tab" data-act="ek" data-v="' + t[0] + '" aria-selected="' + (ek === t[0]) + '">' + t[0] + '<span class="n">' + t[1].toLocaleString('ko-KR') + '</span></button>'; }).join('') + '</div>';
    h += '<div class="tbl-wrap" style="margin-top:8px"><table><thead><tr><th>파기 일시</th><th>종류</th><th>대상 ID</th><th>파기 항목</th><th>처리</th><th>결과</th></tr></thead><tbody>';
    rows.slice((ep - 1) * per, ep * per).forEach(function (r) {
      h += '<tr><td class="num">' + W.fmt(r.date + ' ' + r.time) + '</td><td><span class="badge ' + (r.kind === '탈퇴' ? 'b-dark' : 'b-gray') + '">' + r.kind + '</span></td><td class="num">' + r.target.slice(0, 4) + '**</td><td>' + r.items + '</td><td class="muted">' + r.by + '</td><td><span class="badge b-green">' + I('check', 14) + r.result + '</span></td></tr>';
    });
    return h + '</tbody></table></div>' + pager(rows.length, ep, per, 'e-page');
  }, function () { document.getElementById('espan').addEventListener('change', function (e) { eSpan = +e.target.value; ep = 1; render(); }); });

  /* =====================================================================
     설정 — 남성 모드
     ===================================================================== */
  var gPick = null;
  route(/^\/settings$/, 'settings', function () {
    var cur = S.config.gender; if (!gPick) gPick = cur;
    var cF = W.recCount(S.catalog, 'female'), cM = W.recCount(S.catalog, 'male'), nBg = S.catalog.filter(function (x) { return x.bg !== '완료'; }).length;
    var h = h1('설정') + '<p class="sub-t">서버 설정값만 바꿔 서비스 대상을 전환해요. 앱을 다시 배포하지 않아도 돼요.</p>';
    h += '<div class="form-sec wide-l"><div class="lb"><h2>서비스 성별 모드</h2><p>추천에 쓸 카탈로그 성별 태그와 체형 분류표 세트를 정해요. 온보딩에는 성별 선택 화면이 없어요.</p></div><div class="fx"><div class="radios" role="radiogroup" aria-label="서비스 성별 모드">' +
      [['female', '여성 모드'], ['male', '남성 모드']].map(function (g) { return '<button type="button" class="radio" role="radio" data-act="gpick" data-v="' + g[0] + '" aria-checked="' + (gPick === g[0]) + '"><span class="dot"></span>' + g[1] + (cur === g[0] ? ' <span class="badge b-green">현재</span>' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="impact"><div><span>추천 카탈로그</span><b class="num">' + (gPick === 'female' ? '여성+공용 ' + cF : '남성+공용 ' + cM) + '개</b><span class="num">' + (gPick === cur ? '현재 값' : (cur === 'female' ? cF : cM) + '개에서 바뀜') + ' · 배경 제거 완료만 셈' + (nBg ? '(필요 ' + nBg + '개 제외)' : '') + '</span></div><div><span>체형 분류표 세트</span><b>' + (gPick === 'female' ? '여성 7종' : '남성 체형표') + '</b><span>' + (gPick === 'female' ? '룰 관리의 매칭표' : '남성 분류표 작성 후 적용') + '</span></div><div><span>온보딩</span><b>변화 없음</b><span>성별 선택 화면 없음</span></div></div>' +
      '<div class="form-foot" style="padding-top:8px"><button type="button" class="btn" data-act="gapply" aria-disabled="' + (gPick === cur) + '">적용</button></div></div></div>';
    h += '<div class="form-sec wide-l" style="border-bottom:0"><div class="lb"><h2>변경 이력</h2><p>누가 언제 바꿨는지 남겨요.</p></div><div class="fx"><ul class="log">' + S.config.log.slice().reverse().map(function (l) { return '<li><span class="t num">' + W.fmt(l.at) + '</span><span>' + esc(l.what) + ' <span class="muted">· ' + l.by + '</span></span></li>'; }).join('') + '</ul></div></div>';
    return h;
  });

  /* ---------- 동작 ---------- */
  var A = {
    'close-layer': closeLayer, 'drawer-close': closeDrawer,
    'cat-page': function (el) { if (el.getAttribute('aria-disabled') === 'true') return; catPage = +el.dataset.p; render(); },
    'e-page': function (el) { if (el.getAttribute('aria-disabled') === 'true') return; ep = +el.dataset.p; render(); },
    'pick-img': function () { draft.img = W.NEW_ITEM.img; if (!draft.name) draft.name = W.NEW_ITEM.name; document.getElementById('pic').innerHTML = '<img src="' + draft.img + '" alt="">'; document.getElementById('f-name').value = draft.name; validateField('img'); validateField('name'); if (draft.category && draft.material && !draft._priceTouched) suggestPrice(); toast('샘플 이미지(' + W.NEW_ITEM.name + ')를 골랐어요'); },
    radio: function (el) { draft[el.dataset.k] = el.dataset.v; el.parentNode.querySelectorAll('.radio').forEach(function (b) { b.setAttribute('aria-checked', b === el); }); validateField(el.dataset.k); },
    cell: function (el) { var d = ensureDraft(), b = el.dataset.b, i = +el.dataset.i; d.rules[b][i] = (d.rules[b][i] + 2) % 3; var y = window.scrollY; render(); window.scrollTo(0, y); var n = view.querySelector('[data-act=cell][data-b="' + b + '"][data-i="' + i + '"]'); if (n) n.focus(); },
    'rules-undo': function () { rdraft = null; render(); toast('저장된 값으로 되돌렸어요'); },
    'rules-save': function () {
      var d = ensureDraft(), p = d.params, sum = Math.round((+p.wWeather + +p.wDiag + +p.wTaste) * 100) / 100;
      if (sum !== 1) { toast('가중치 합을 1.00으로 맞춰 주세요(지금 ' + sum.toFixed(2) + ')'); return; }
      if (!(+p.tCold < +p.tCool && +p.tCool < +p.tMild)) { toast('기온 경계는 아주 두꺼움 < 두꺼움 < 보통 순서여야 해요'); return; }
      if (!dirty()) { toast('바뀐 값이 없어요'); return; }
      var what = [];
      W.BODY_ORDER.forEach(function (b) { d.rules[b].forEach(function (v, i) { if (v !== S.rules[b][i]) what.push(W.BODY[b] + ' × ' + W.RULE_COLS[i].group + ' ' + W.RULE_COLS[i].sil + ': ' + W.MATCH[S.rules[b][i]] + ' → ' + W.MATCH[v]); }); });
      var lab = { wWeather: '날씨', wDiag: '진단', wTaste: '취향', tCold: '아주 두꺼움 경계', tCool: '두꺼움 경계', tMild: '보통 경계', regenLimit: '재생성 한도' };
      Object.keys(p).forEach(function (k) { if (+p[k] !== +S.params[k]) what.push(lab[k] + ' ' + S.params[k] + ' → ' + p[k]); });
      S.rules = JSON.parse(JSON.stringify(d.rules)); Object.keys(p).forEach(function (k) { S.params[k] = +p[k]; });
      S.rulesLog.unshift({ at: W.todayIso + ' 07:50', by: '운영자 김도현', what: what.join(', ') });
      rdraft = null; commit(); render(); toast('룰을 저장했어요 · 변경 ' + what.length + '건');
    },
    'preview-run': function () { render(); toast('미리보기를 새로 계산했어요'); },
    rf: function (el) { rf = el.dataset.v; render(); },
    ek: function (el) { ek = el.dataset.v; ep = 1; render(); },
    'r-status': function (el) { var r = S.rentals.filter(function (x) { return x.id === el.dataset.id; })[0]; r.status = el.dataset.v; commit(); render(); toast(r.id + ' 상태를 ' + W.jw('\'' + r.status + '\'', '로') + ' 바꿨어요'); },
    'r-cancel': function (el) { confirmBox(el.dataset.id + ' 문의를 취소 처리할까요?', '앱의 문의 내역에도 취소로 보여요. 문의자에게는 따로 연락해 주세요.', '취소 처리', function () { var r = S.rentals.filter(function (x) { return x.id === el.dataset.id; })[0]; r.status = '취소'; commit(); render(); toast(r.id + ' 문의를 취소 처리했어요'); }, true); },
    'r-memo': function (el) { var r = S.rentals.filter(function (x) { return x.id === el.dataset.id; })[0]; r.memo = document.getElementById('memo').value.trim(); commit(); toast('메모를 저장했어요'); },
    gpick: function (el) { gPick = el.dataset.v; render(); },
    gapply: function (el) {
      if (el.getAttribute('aria-disabled') === 'true') return;
      var to = gPick, nm = to === 'male' ? '남성 모드' : '여성 모드';
      confirmBox(W.jw(nm, '로') + ' 바꿀까요?', '다음 코디 생성부터 ' + (to === 'male' ? '남성·공용' : '여성·공용') + ' 카탈로그와 ' + W.jw(to === 'male' ? '남성 체형표' : '여성 7종 분류표', '을') + ' 써요. 언제든 되돌릴 수 있어요.', '적용', function () {
        S.config.log.push({ at: '2026-12-29 07:52', by: '운영자 김도현', what: '서비스 성별 모드: ' + (S.config.gender === 'male' ? '남성' : '여성') + ' → ' + (to === 'male' ? '남성' : '여성') });
        S.config.gender = to; commit(); render(); toast(W.jw(nm, '을') + ' 적용했어요');
      });
    }
  };
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (el && A[el.dataset.act]) { if (el.tagName === 'BUTTON') e.preventDefault(); A[el.dataset.act](el, e); return; }
    var tr = e.target.closest('tr[data-href]'); if (tr && !e.target.closest('a,button')) location.hash = tr.dataset.href;
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (!layer.hidden) closeLayer(); else closeDrawer(); } });

  if (window.DemoKit && DemoKit.reset) DemoKit.reset({ onReset: function () { localStorage.removeItem(W.KEY); location.hash = '#/'; location.reload(); } });
  render();
})();
