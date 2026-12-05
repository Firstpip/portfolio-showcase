/* 관리자 화면(한국어): 대시보드 · 상품 · 예약·환불 · 결제 대사 · 매출·정산 · 상담 내역 · 권한/백업(협의 후 구현)
 * 사용자 화면과 같은 Store(localStorage 'w159982.v1')를 읽고 쓴다. */
(function (root) {
  'use strict';
  var UI = root.UI, Store = root.Store, esc = UI.esc;
  function S() { return Store.state(); }
  function L(a) { return a ? a[0] : ''; }
  function twd(n) { return UI.money(n, 'TWD'); }
  function fd(iso) { return UI.fdate(iso, 'ko', { wd: false }); }
  function fdt(iso) { var t = Store.toLocal(iso); return t.slice(5, 10).replace('-', '.') + ' ' + t.slice(11, 16); }
  function fmt(s, o) { return String(s).replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }
  var METHOD = { linepay: 'LINE Pay', card: '해외 발행 카드', domestic: '대만 국내 카드' };
  var REGION = { north: '타이베이·북부', east: '화롄·동부', central: '중부(일월담·아리산)', south: '남부(타이난·가오슝·컨딩)' };
  var NAT = { TW: '대만', KR: '대한민국', JP: '일본', US: '미국', HK: '홍콩', SG: '싱가포르', OT: '기타' };
  var IMGS = ['trip-t01-grandloop', 'trip-t02-jiufen', 'trip-t03-taroko', 'trip-t04-alishan', 'trip-t05-sunmoonlake', 'trip-t06-kenting', 'trip-t07-tainan', 'trip-t08-nightmarket', 'dest-taipei', 'dest-jiufen', 'dest-hualien', 'dest-sunmoonlake', 'dest-alishan', 'dest-kenting'];
  function thumb(p) { return '<img class="thumb' + (p.img === 'trip-t08-nightmarket' ? ' crop-nm' : '') + '" src="assets/img/' + p.img + '.webp" alt="">'; }
  function stChip(b) {
    if (b.status === 'paid') return '<span class="st ok"><span class="ic-check-circle" aria-hidden="true"></span>결제 완료</span>';
    if (b.status === 'partial_refund') return '<span class="st warn"><span class="ic-undo" aria-hidden="true"></span>부분 환불</span>';
    return '<span class="st mute"><span class="ic-cross-small" aria-hidden="true"></span>취소</span>';
  }
  function pgChip(t) {
    if (t.status === 'matched') return '<span class="st ok"><span class="ic-check-circle" aria-hidden="true"></span>매칭</span>';
    if (t.status === 'manual') return '<span class="st info"><span class="ic-link" aria-hidden="true"></span>수동 연결</span>';
    if (t.status === 'exception' && t.reason === 'amount_mismatch') return '<span class="st err"><span class="ic-triangle-warning" aria-hidden="true"></span>금액 불일치</span>';
    if (t.status === 'exception') return '<span class="st err"><span class="ic-exclamation" aria-hidden="true"></span>예약 없음</span>';
    return '<span class="st mute"><span class="ic-clock" aria-hidden="true"></span>대기</span>';
  }
  function unmatched() { return S().payments.filter(function (t) { return t.status !== 'matched' && t.status !== 'manual'; }).length; }

  // ── 틀 ─────────────────────────────
  var NAV = [
    ['dashboard', 'ic-apps', '대시보드'], ['products', 'ic-box', '상품 관리'], ['bookings', 'ic-receipt', '예약 관리'],
    ['reconcile', 'ic-shuffle', '결제 대사'], ['settlement', 'ic-chart-line-up', '매출·정산'], ['chats', 'ic-comments', '상담 내역'],
    ['roles', 'ic-lock', '권한 설정'], ['backup', 'ic-database', '데이터 백업']
  ];
  function shell(cur, body) {
    var um = unmatched();
    return '<header class="a-hdr" data-testid="admin-header"><a class="logo" href="#/dashboard" aria-label="Tidewind 관리자 대시보드">' + UI.LOGO + '<span>Tidewind</span></a><span class="role">관리자</span><span class="sp"></span>' +
      '<span class="who"><span class="av" aria-hidden="true"><span class="ic-user"></span></span>운영 담당자(샘플)</span>' +
      '<a class="btn-sm" href="index.html#/" data-testid="admin-view-site"><span class="v"><span class="ic-arrow-up-right-from-square" aria-hidden="true"></span>사이트 보기</span></a></header>' +
      '<div class="a-shell"><aside class="a-side"><nav class="a-nav" data-testid="admin-nav" aria-label="관리자 메뉴"><div class="grp">운영</div>' +
      NAV.map(function (n, i) {
        var extra = n[0] === 'reconcile' && um ? '<span class="cnt" aria-label="미매칭 ' + um + '건">' + um + '</span>' : (n[0] === 'roles' || n[0] === 'backup') ? '<span class="tag">협의 후 구현</span>' : '';
        return (i === 6 ? '<div class="grp">설정</div>' : '') + '<a href="#/' + n[0] + '"' + (cur === n[0] ? ' aria-current="page"' : '') + '><span class="' + n[1] + '" aria-hidden="true"></span>' + n[2] + extra + '</a>';
      }).join('') +
      '<div class="grp">바로가기</div><a href="index.html#/"><span class="ic-home" aria-hidden="true"></span>사이트 보기</a></nav></aside>' +
      '<main class="a-main" id="main" tabindex="-1">' + body +
      '<footer class="a-foot"><b>시연용 프로토타입 · 샘플 데이터</b><span>Tidewind Travel · 潮風旅行社(가상 회사)</span><span>결제·환불은 실제로 이루어지지 않습니다</span><span>Icons: Flaticon Uicons (flaticon.com)</span></footer></main></div>';
  }
  function head(title, desc, acts, crumb) {
    return '<div class="a-head"><div>' + (crumb || '') + '<h1>' + title + '</h1>' + (desc ? '<p>' + desc + '</p>' : '') + '</div>' + (acts ? '<div class="acts">' + acts + '</div>' : '') + '</div>';
  }

  // ── 대시보드 ─────────────────────────────
  function dashboard() {
    var bs = S().bookings, today = Store.TODAY;
    var todayB = bs.filter(function (b) { return b.createdAt.slice(0, 10) === today; });
    var since = Store.addDays(today, -30);
    var rev30 = bs.filter(function (b) { return b.createdAt.slice(0, 10) > since; }).reduce(function (s, b) { return s + b.amount - Store.refunded(b); }, 0);
    var um = unmatched();
    var rf = bs.filter(function (b) { return b.status !== 'paid'; }).length;
    var recent = bs.slice().sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; }).slice(0, 6);
    var byM = { linepay: 0, card: 0, domestic: 0 }, totM = 0;
    bs.forEach(function (b) { if (b.status !== 'cancelled') { byM[b.method] += b.amount; totM += b.amount; } });
    var soon = [];
    S().products.forEach(function (p) { p.departures.forEach(function (d) { if (d.start > today && d.start <= Store.addDays(today, 45)) soon.push({ p: p, d: d }); }); });
    soon.sort(function (a, b) { return a.d.start < b.d.start ? -1 : 1; });
    var html = head('대시보드', '데모 기준일 ' + fd(today) + ' · 사용자 화면의 예약·결제가 바로 반영됩니다.') +
      '<div class="kpis">' +
        kpi('ic-ticket', '오늘 예약', todayB.length + '<small style="margin-left:4px">건</small>', todayB.length ? '최근: ' + todayB[todayB.length - 1].ref : '아직 오늘 들어온 예약이 없습니다', '#/bookings', '예약 관리') +
        kpi('ic-coins', '최근 30일 매출', '<small>TWD</small>' + UI.num(rev30), '환불 차감 · 예약 생성일 기준', '#/settlement', '매출·정산') +
        kpi('ic-shuffle', '미매칭 결제', um + '<small style="margin-left:4px">건</small>', S().reconcile.lastRun ? '마지막 대사 ' + fdt(S().reconcile.lastRun) : '자동 매칭을 아직 실행하지 않았습니다', '#/reconcile', '결제 대사', um > 0) +
        kpi('ic-undo', '환불·취소', rf + '<small style="margin-left:4px">건</small>', '부분 환불 ' + bs.filter(function (b) { return b.status === 'partial_refund'; }).length + ' · 취소 ' + bs.filter(function (b) { return b.status === 'cancelled'; }).length, '#/bookings', '예약 관리') +
      '</div>' +
      '<div class="grid2" style="margin-top:20px"><section class="card" aria-labelledby="rc-h"><div class="card-h"><h2 id="rc-h">최근 예약</h2><a class="btn-sm" href="#/bookings"><span class="v">전체 보기</span></a></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">예약번호</th><th scope="col">고객</th><th scope="col">상품</th><th scope="col" class="num">금액</th><th scope="col">상태</th></tr></thead><tbody>' +
        recent.map(function (b) { var p = Store.product(b.productId); return '<tr' + (b.sample ? '' : ' class="new"') + '><td class="nowrap">' + b.ref + (b.sample ? '' : ' <span class="st info" style="height:22px;font-size:12px">신규</span>') + '<span class="sub">' + fdt(b.createdAt) + '</span></td><td class="nowrap">' + esc(b.lead.name) + '</td><td>' + esc(p ? L(p.name) : '') + '</td><td class="num">' + twd(b.amount) + '</td><td>' + stChip(b) + '</td></tr>'; }).join('') +
        '</tbody></table></div></section>' +
        '<section class="card" aria-labelledby="pm-h"><h2 id="pm-h">결제 수단 비중</h2><div class="bars">' +
          ['linepay', 'card', 'domestic'].map(function (m, i) { var pc = totM ? Math.round(byM[m] / totM * 100) : 0; return '<div class="r"><span>' + METHOD[m] + '</span><span class="track" aria-hidden="true"><span class="fill c' + (i + 1) + '" style="width:' + pc + '%;display:block"></span></span><span class="num">' + pc + '% · ' + UI.num(byM[m]) + '</span></div>'; }).join('') +
        '</div><p class="muted" style="font-size:13px;margin:16px 0 0">취소 제외 결제 금액(TWD) 기준</p>' +
        '<h2 style="margin-top:28px">출발 임박(45일 이내)</h2><ul class="list-a">' + soon.slice(0, 5).map(function (x) { var left = Store.seatsLeft(x.d); return '<li><span><b style="font-weight:600">' + fd(x.d.start) + '</b> · ' + esc(L(x.p.name)) + '</span><span class="st ' + (left === 0 ? 'mute' : left <= 4 ? 'warn' : 'ok') + '">' + (left === 0 ? '마감' : '잔여 ' + left + '석') + '</span></li>'; }).join('') + '</ul></section></div>';
    return { title: '대시보드', html: html };
  }
  function kpi(ic, k, v, s, href, lnk, alert) {
    return '<div class="kpi' + (alert ? ' alert' : '') + '" data-testid="kpi"><div class="k"><span class="' + ic + '" aria-hidden="true"></span>' + k + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div><a class="lnk" href="' + href + '">' + lnk + ' 열기</a></div>';
  }

  // ── 상품 ─────────────────────────────
  function products() {
    var ps = S().products;
    var html = head('상품 관리', '상품명(4개 언어)·가격·출발일을 고치면 사용자 화면에 바로 반영됩니다.', '<a class="btn btn-primary" href="#/products/new"><span class="ic-plus" aria-hidden="true"></span>새 상품 등록</a>') +
      '<section class="card"><div class="tbl-wrap"><table class="tbl"><caption class="sr-only">상품 목록</caption><thead><tr><th scope="col">상품</th><th scope="col">코드</th><th scope="col">지역</th><th scope="col">기간</th><th scope="col" class="num">기본가</th><th scope="col" class="num">정가</th><th scope="col" class="num">1인 원가</th><th scope="col" class="num">출발일</th><th scope="col">판매</th><th scope="col"><span class="sr-only">작업</span></th></tr></thead><tbody>' +
      ps.map(function (p) {
        var open = p.departures.filter(Store.depOpen).length;
        return '<tr data-testid="product-row"><td><div style="display:flex;gap:12px;align-items:center">' + thumb(p) + '<a class="rowlink" href="#/products/' + p.id + '">' + esc(L(p.name)) + '</a></div></td><td class="nowrap">' + p.code + '</td><td class="nowrap">' + (REGION[p.region] || '') + '</td><td class="nowrap">' + (p.days ? p.days + '일' : p.hours + '시간') + '</td>' +
          '<td class="num">' + twd(p.base) + '</td><td class="num muted">' + (p.list ? twd(p.list) : '—') + '</td><td class="num">' + twd(p.cost) + '</td><td class="num">' + open + ' / ' + p.departures.length + '</td>' +
          '<td>' + (p.status === 'off' ? '<span class="st mute"><span class="ic-eye" aria-hidden="true"></span>숨김</span>' : '<span class="st ok"><span class="ic-check-circle" aria-hidden="true"></span>판매 중</span>') + '</td>' +
          '<td><div class="acts"><a class="btn-sm" href="#/products/' + p.id + '"><span class="v"><span class="ic-edit" aria-hidden="true"></span>수정</span></a></div></td></tr>';
      }).join('') + '</tbody></table></div></section>';
    return { title: '상품 관리', html: html };
  }
  var draft = null;
  function blankProduct() {
    var n = S().products.length + 1, id = 'T' + String(n).padStart(2, '0');
    while (Store.product(id)) { n++; id = 'T' + String(n).padStart(2, '0'); }
    return {
      id: id, code: 'NEW' + String(n).padStart(2, '0'), img: 'dest-taipei', region: 'north', days: 3, hours: 0, places: ['taipei'],
      name: ['', '', '', ''], tagline: ['새 여행', '新行程', 'New trip', '新しい旅'], base: 0, list: 0, cost: 0, single: 0, status: 'on', deal: false, lastMinute: false, premium: false, isNew: true,
      style: 'small-group', styleName: ['오리지널', '經典', 'Original', 'オリジナル'], theme: ['탐험', '探索', 'Explorer', '探検'], physical: 2, rating: 5.0, reviews: 0, minAge: 12, group: [1, 12],
      start: ['타이베이', '台北', 'Taipei', '台北'], end: ['타이베이', '台北', 'Taipei', '台北'],
      desc: ['', '', '', ''], itinerary: [['1일차', '第 1 天', 'Day 1', '1日目'], ['2일차', '第 2 天', 'Day 2', '2日目'], ['3일차', '第 3 天', 'Day 3', '3日目']],
      departures: [], _new: true
    };
  }
  var LANGS4 = [['ko', '한국어'], ['zh', '繁體中文'], ['en', 'English'], ['ja', '日本語']];
  function productEdit(id) {
    var isNew = id === 'new';
    var src = isNew ? null : Store.product(id);
    if (!isNew && !src) return null;
    if (!draft || draft._for !== id) { draft = JSON.parse(JSON.stringify(src || blankProduct())); draft._for = id; draft._err = {}; }
    var p = draft, e = p._err;
    function err(k) { return '<div class="err-a" id="' + k + '-err">' + (e[k] ? '<span class="ic-exclamation" aria-hidden="true"></span>' + esc(e[k]) : '') + '</div>'; }
    function ia(k) { return (e[k] ? ' aria-invalid="true"' : '') + ' aria-describedby="' + k + '-err"'; }
    var html = head(isNew ? '새 상품 등록' : esc(L(src.name)), isNew ? '필수 항목을 채우고 저장하면 사용자 목록에 바로 나타납니다.' : '상품 코드 ' + p.code + ' · 저장하면 사용자 상세·목록 가격이 바뀝니다.',
        isNew ? '' : '<a class="btn btn-outline" href="index.html#/trip/' + p.id + '" data-testid="view-on-site"><span class="ic-arrow-up-right-from-square" aria-hidden="true"></span>사이트에서 보기</a>',
        '<div class="crumb"><a href="#/products">상품 관리</a><span class="ic-angle-small-right" aria-hidden="true"></span><span>' + (isNew ? '새 상품' : p.code) + '</span></div>') +
      '<form id="pf" novalidate>' +
      '<section class="card" aria-labelledby="pf-b"><h2 id="pf-b">기본 정보</h2><div class="form-a">' +
        '<div class="f4">' + LANGS4.map(function (l, i) { return '<div class="field"><label for="nm-' + l[0] + '">상품명 · ' + l[1] + (i === 0 ? '<span class="req">*</span>' : '') + '</label><input class="inp" id="nm-' + l[0] + '" data-name="' + i + '" value="' + esc(p.name[i]) + '"' + (i === 0 ? ia('nm-ko') : '') + '>' + (i === 0 ? err('nm-ko') : '<div class="err-a"></div>') + '</div>'; }).join('') + '</div>' +
        '<div class="field"><label for="pf-region">지역</label><select class="sel" id="pf-region">' + Object.keys(REGION).map(function (k) { return '<option value="' + k + '"' + (p.region === k ? ' selected' : '') + '>' + REGION[k] + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="pf-days">기간(일, 당일 상품은 0)</label><input class="inp" id="pf-days" type="number" min="0" max="30" inputmode="numeric" value="' + p.days + '"></div>' +
        '<div class="field"><label for="pf-img">대표 사진</label><select class="sel" id="pf-img">' + IMGS.map(function (im) { return '<option value="' + im + '"' + (p.img === im ? ' selected' : '') + '>' + im + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="pf-status">판매 상태</label><select class="sel" id="pf-status"><option value="on"' + (p.status !== 'off' ? ' selected' : '') + '>판매 중</option><option value="off"' + (p.status === 'off' ? ' selected' : '') + '>숨김(사용자 화면에서 안 보임)</option></select></div>' +
        '<div class="field full"><label for="pf-desc">소개(한국어)</label><textarea class="inp" id="pf-desc">' + esc(p.desc[0]) + '</textarea></div>' +
      '</div></section>' +
      '<section class="card" aria-labelledby="pf-p"><h2 id="pf-p">가격(TWD)</h2><div class="form-a"><div class="f4">' +
        '<div class="field"><label for="base-price">기본가(TWD)<span class="req">*</span></label><input class="inp" id="base-price" type="number" min="1" step="100" inputmode="numeric" value="' + (p.base || '') + '"' + ia('base-price') + '>' + err('base-price') + '</div>' +
        '<div class="field"><label for="pf-list">정가(할인 전, 없으면 비움)</label><input class="inp" id="pf-list" type="number" min="0" step="100" inputmode="numeric" value="' + (p.list || '') + '"' + ia('pf-list') + '>' + err('pf-list') + '</div>' +
        '<div class="field"><label for="pf-cost">1인 원가</label><input class="inp" id="pf-cost" type="number" min="0" step="100" inputmode="numeric" value="' + (p.cost || '') + '"><div class="err-a"></div></div>' +
        '<div class="field"><label for="pf-single">싱글 추가 요금</label><input class="inp" id="pf-single" type="number" min="0" step="100" inputmode="numeric" value="' + (p.single || '') + '"><div class="err-a"></div></div>' +
      '</div><label class="cbx-row full"><input type="checkbox" class="cbx" id="pf-deal"' + (p.deal ? ' checked' : '') + '>연말 특가 표시(목록·상세에 특가 배지)</label></div></section>' +
      '<section class="card" aria-labelledby="pf-d"><div class="card-h"><h2 id="pf-d">출발일</h2><button type="button" class="btn-sm" data-add-dep><span class="v"><span class="ic-plus" aria-hidden="true"></span>출발일 추가</span></button></div>' +
        '<p class="muted" style="font-size:13px;margin:0 0 8px">출발일 가격 = 기본가 + 추가 금액. 예약이 있는 출발일은 삭제할 수 없습니다.</p>' +
        '<div class="tbl-wrap"><table class="tbl dep-tbl"><thead><tr><th scope="col">출발일</th><th scope="col" class="num">추가 금액</th><th scope="col" class="num">판매가</th><th scope="col" class="num">좌석</th><th scope="col" class="num">예약</th><th scope="col">상태</th><th scope="col"><span class="sr-only">삭제</span></th></tr></thead><tbody>' +
        (p.departures.length ? p.departures.map(function (d, i) {
          var left = Math.max(0, d.seats - d.booked), past = d.start <= Store.TODAY;
          return '<tr><td><label class="sr-only" for="dd-' + i + '">출발일 ' + (i + 1) + '</label><input class="inp" type="date" id="dd-' + i + '" data-dep-f="start" data-i="' + i + '" value="' + d.start + '"></td>' +
            '<td class="num"><label class="sr-only" for="dp-' + i + '">추가 금액 ' + (i + 1) + '</label><input class="inp n" type="number" step="100" id="dp-' + i + '" data-dep-f="delta" data-i="' + i + '" value="' + d.delta + '"></td>' +
            '<td class="num" data-sale="' + i + '">' + twd((p.base || 0) + (+d.delta || 0)) + '</td>' +
            '<td class="num"><label class="sr-only" for="ds-' + i + '">좌석 ' + (i + 1) + '</label><input class="inp n" type="number" min="1" id="ds-' + i + '" data-dep-f="seats" data-i="' + i + '" value="' + d.seats + '"></td>' +
            '<td class="num">' + d.booked + '</td><td>' + (past ? '<span class="st mute">지난 출발</span>' : left === 0 ? '<span class="st mute">마감</span>' : left <= 4 ? '<span class="st warn">잔여 ' + left + '석</span>' : '<span class="st ok">판매 중</span>') + '</td>' +
            '<td><button type="button" class="icon-btn" data-del-dep="' + i + '" aria-label="' + d.start + ' 출발일 삭제"><span class="ic-trash" aria-hidden="true"></span></button></td></tr>';
        }).join('') : '<tr><td colspan="7" class="muted" style="text-align:center">출발일이 없습니다. [출발일 추가]를 누르세요.</td></tr>') +
        '</tbody></table></div>' + err('deps') + '</section>' +
      '<div class="save-bar"><span class="sp" id="save-note">' + (isNew ? '새 상품' : '마지막 저장 값이 사용자 화면에 보입니다') + '</span><a class="btn btn-outline" href="#/products">취소</a><button type="submit" class="btn btn-primary" data-testid="product-save">저장</button></div></form>';
    return {
      title: isNew ? '새 상품 등록' : L(src.name), html: html,
      mount: function (el) {
        var f = el.querySelector('#pf');
        function read() {
          p.name = [0, 1, 2, 3].map(function (i) { return el.querySelector('[data-name="' + i + '"]').value.trim(); });
          p.region = el.querySelector('#pf-region').value; p.days = Math.max(0, parseInt(el.querySelector('#pf-days').value, 10) || 0);
          if (!p.days && !p.hours) p.hours = 4;
          p.img = el.querySelector('#pf-img').value; p.status = el.querySelector('#pf-status').value; p.desc[0] = el.querySelector('#pf-desc').value.trim();
          p.base = parseInt(el.querySelector('#base-price').value, 10) || 0; p.list = parseInt(el.querySelector('#pf-list').value, 10) || 0;
          p.cost = parseInt(el.querySelector('#pf-cost').value, 10) || 0; p.single = parseInt(el.querySelector('#pf-single').value, 10) || 0; p.deal = el.querySelector('#pf-deal').checked;
          el.querySelectorAll('[data-dep-f]').forEach(function (x) { var d = p.departures[+x.dataset.i]; if (!d) return; if (x.dataset.depF === 'start') d.start = x.value; else d[x.dataset.depF] = parseInt(x.value, 10) || 0; });
        }
        function rerender(focus) { read(); render({ keepScroll: true }); if (focus) { var t = document.querySelector(focus); if (t) t.focus(); } }
        f.addEventListener('input', function (ev) {
          if (ev.target.id === 'base-price' || ev.target.dataset.depF === 'delta') {
            var b = parseInt(el.querySelector('#base-price').value, 10) || 0;
            el.querySelectorAll('[data-sale]').forEach(function (td) { var dl = el.querySelector('#dp-' + td.dataset.sale); td.textContent = twd(b + (parseInt(dl.value, 10) || 0)); });
          }
        });
        f.addEventListener('click', function (ev) {
          if (ev.target.closest('[data-add-dep]')) {
            read();
            var last = p.departures.length ? p.departures[p.departures.length - 1].start : Store.TODAY;
            var start = Store.addDays(last > Store.TODAY ? last : Store.TODAY, 14), n = p.departures.length + 1, idn;
            do { idn = p.id + '-D' + String(n++).padStart(2, '0'); } while (p.departures.some(function (d) { return d.id === idn; }));
            p.departures.push({ id: idn, start: start, end: start, delta: 0, seats: 12, booked: 0 });
            render({ keepScroll: true }); var t = document.getElementById('dd-' + (p.departures.length - 1)); if (t) t.focus();
            return;
          }
          var del = ev.target.closest('[data-del-dep]');
          if (del) {
            read(); var i = +del.dataset.delDep, d = p.departures[i];
            var used = S().bookings.some(function (b) { return b.depId === d.id; }) || d.booked > 0;
            if (used) { p._err = { deps: '예약이 있는 출발일은 삭제할 수 없습니다' }; render({ keepScroll: true }); var m = document.getElementById('deps-err'); if (m) m.scrollIntoView({ block: 'center' }); return; }
            p.departures.splice(i, 1); p._err = {}; render({ keepScroll: true });
          }
        });
        f.addEventListener('submit', function (ev) {
          ev.preventDefault(); read();
          var er = {};
          if (!p.name[0]) er['nm-ko'] = '한국어 상품명을 입력하세요';
          if (!(p.base > 0)) er['base-price'] = '기본가는 0보다 커야 저장할 수 있습니다';
          if (p.list && p.list < p.base) er['pf-list'] = '정가는 기본가보다 크거나 비워 두세요';
          p._err = er;
          if (Object.keys(er).length) { rerender(); var first = document.querySelector('[aria-invalid=true]'); if (first) first.focus(); return; }
          var span = p.days ? p.days - 1 : 0;
          p.departures.forEach(function (d) { d.end = Store.addDays(d.start, span); });
          p.departures.sort(function (a, b) { return a.start < b.start ? -1 : 1; });
          [1, 2, 3].forEach(function (i) { if (!p.name[i]) p.name[i] = p.name[0]; });
          [1, 2, 3].forEach(function (i) { if (!p.desc[i]) p.desc[i] = p.desc[0]; });
          if (p.days && p.itinerary.length !== p.days) { p.itinerary = []; for (var k = 1; k <= p.days; k++) p.itinerary.push([k + '일차', '第 ' + k + ' 天', 'Day ' + k, k + '日目']); }
          var clean = JSON.parse(JSON.stringify(p)); delete clean._for; delete clean._err; delete clean._new;
          var list = S().products, at = -1;
          list.forEach(function (x, i) { if (x.id === clean.id) at = i; });
          if (at >= 0) list[at] = clean; else list.push(clean);
          Store.commit();
          draft = null;
          UI.toast('저장되었습니다');
          if (isNew) go('#/products/' + clean.id); else render({ keepScroll: true });
        });
      }
    };
  }

  // ── 예약 관리 ─────────────────────────────
  var BQ = { tab: 'all', q: '' };
  function bookings() {
    var all = S().bookings.slice().sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; });
    var cnt = { all: all.length, paid: 0, partial_refund: 0, cancelled: 0 };
    all.forEach(function (b) { cnt[b.status]++; });
    var q = BQ.q.trim().toLowerCase();
    var rows = all.filter(function (b) { return (BQ.tab === 'all' || b.status === BQ.tab) && (!q || (b.ref + ' ' + b.lead.name + ' ' + b.lead.email).toLowerCase().indexOf(q) >= 0); });
    var tabs = [['all', '전체'], ['paid', '결제 완료'], ['partial_refund', '부분 환불'], ['cancelled', '취소']];
    var html = head('예약 관리', '사용자 화면에서 결제한 예약이 맨 위에 추가됩니다. 여권번호는 가려서 보여 줍니다.') +
      '<section class="card"><div class="tabs-a" role="tablist" aria-label="예약 상태">' + tabs.map(function (t) { return '<button type="button" role="tab" data-btab="' + t[0] + '" aria-selected="' + (BQ.tab === t[0]) + '">' + t[1] + '<span class="n">' + cnt[t[0]] + '</span></button>'; }).join('') + '</div>' +
      '<div class="toolbar"><div class="search"><span class="ic-search" aria-hidden="true"></span><label class="sr-only" for="bq">예약 검색</label><input class="inp" id="bq" type="search" placeholder="예약번호·고객명·이메일" value="' + esc(BQ.q) + '"></div><span class="muted" style="font-size:13px" aria-live="polite">' + rows.length + '건</span></div>' +
      '<div class="tbl-wrap"><table class="tbl"><caption class="sr-only">예약 목록</caption><thead><tr><th scope="col">예약번호</th><th scope="col">고객</th><th scope="col">상품 · 출발일</th><th scope="col" class="num">인원</th><th scope="col">결제</th><th scope="col" class="num">금액(TWD)</th><th scope="col" class="num">환불</th><th scope="col">상태</th><th scope="col"><span class="sr-only">작업</span></th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (b) {
        var x = Store.departure(b.depId), p = x ? x.p : Store.product(b.productId), rf = Store.refunded(b);
        return '<tr data-testid="admin-booking-row" data-status="' + b.status + '" data-ref="' + b.ref + '"' + (b.sample ? '' : ' class="new"') + '><td class="nowrap"><b style="font-weight:600">' + b.ref + '</b>' + (b.sample ? '' : ' <span class="st info" style="height:22px;font-size:12px">신규</span>') + '<span class="sub">' + fdt(b.createdAt) + '</span></td>' +
          '<td class="nowrap">' + esc(b.lead.name) + '<span class="sub">' + (NAT[b.lead.nationality] || '') + '</span></td><td>' + esc(p ? L(p.name) : '') + '<span class="sub">' + (x ? fd(x.d.start) : '') + '</span></td><td class="num">' + b.pax + '</td>' +
          '<td class="nowrap">' + METHOD[b.method] + '<span class="sub">' + UI.money(b.paid, b.currency) + '</span></td><td class="num">' + twd(b.amount) + '</td><td class="num' + (rf ? ' neg' : ' muted') + '">' + (rf ? '−' + UI.num(rf) : '—') + '</td><td>' + stChip(b) + '</td>' +
          '<td><div class="acts"><button type="button" class="btn-sm" data-detail="' + b.ref + '"><span class="v">상세</span></button><button type="button" class="btn-sm" data-testid="refund-open" data-refund="' + b.ref + '"' + (Store.refundable(b) > 0 ? '' : ' disabled') + '><span class="v"><span class="ic-undo" aria-hidden="true"></span>환불</span></button></div></td></tr>';
      }).join('') : '<tr><td colspan="9" class="muted" style="text-align:center">조건에 맞는 예약이 없습니다</td></tr>') +
      '</tbody></table></div></section>';
    return {
      title: '예약 관리', html: html,
      mount: function (el) {
        el.addEventListener('click', function (e) {
          var t = e.target.closest('[data-btab]'); if (t) { BQ.tab = t.dataset.btab; render({ keepScroll: true }); var n = document.querySelector('[data-btab="' + BQ.tab + '"]'); if (n) n.focus(); return; }
          var d = e.target.closest('[data-detail]'); if (d) { drawer(d.dataset.detail); return; }
          var r = e.target.closest('[data-refund]'); if (r && !r.disabled) { refundModal(r.dataset.refund); }
        });
        var qi = el.querySelector('#bq');
        qi.addEventListener('input', function () { BQ.q = qi.value; render({ keepScroll: true }); var n = document.getElementById('bq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); });
      }
    };
  }
  function drawer(ref) {
    var b = Store.booking(ref); if (!b) return;
    var x = Store.departure(b.depId), p = x ? x.p : Store.product(b.productId);
    var prev = document.activeElement;
    var sc = document.createElement('div'); sc.className = 'drawer-scrim';
    sc.innerHTML = '<div class="drawer" role="dialog" aria-modal="true" aria-labelledby="dr-h"><div class="dh"><h2 id="dr-h">예약 ' + b.ref + '</h2><button type="button" class="icon-btn" data-x aria-label="닫기"><span class="ic-cross" aria-hidden="true"></span></button></div><div class="db">' +
      '<div style="margin-bottom:16px">' + stChip(b) + '</div><dl class="dl">' +
      '<dt>상품</dt><dd>' + esc(p ? L(p.name) : '') + '</dd><dt>출발·도착</dt><dd>' + (x ? fd(x.d.start) + ' – ' + fd(x.d.end) : '') + '</dd><dt>인원·객실</dt><dd>' + b.pax + '명 · ' + (b.room === 'single' ? '싱글' : '트윈') + '</dd><dt>예약 일시</dt><dd>' + Store.toLocal(b.createdAt) + ' (GMT+8)</dd></dl>' +
      '<h3>대표 여행자</h3><dl class="dl"><dt>이름</dt><dd>' + esc(b.lead.name) + '</dd><dt>국적</dt><dd>' + (NAT[b.lead.nationality] || '') + '</dd><dt>이메일</dt><dd>' + esc(b.lead.email) + '</dd><dt>휴대폰</dt><dd>' + esc(b.lead.phone) + '</dd>' +
      '<dt>여권번호</dt><dd>' + esc(b.lead.passport) + '<span class="lock"><span class="ic-lock" aria-hidden="true"></span>전체 보기 권한 필요</span><div style="margin-top:6px"><button type="button" class="btn-sm" disabled aria-describedby="perm-n"><span class="v">전체 보기</span></button> <span class="muted" id="perm-n" style="font-size:12px">권한 설정에서 허용된 직원만(협의 후 구현)</span></div></dd></dl>' +
      '<h3>결제</h3><dl class="dl"><dt>결제 수단</dt><dd>' + METHOD[b.method] + '</dd><dt>결제 금액</dt><dd>' + UI.money(b.paid, b.currency) + (b.currency !== 'TWD' ? ' (= ' + twd(b.amount) + ')' : '') + '</dd><dt>환불 가능</dt><dd>' + twd(Store.refundable(b)) + '</dd></dl>' +
      (b.refunds.length ? '<h3>환불 내역</h3><ul class="list-a">' + b.refunds.map(function (r) { return '<li><span>' + Store.toLocal(r.at) + '</span><span class="neg" style="color:var(--c-err)">' + (r.full ? '전액 취소 ' : '부분 환불 ') + '−' + twd(r.amount) + '</span></li>'; }).join('') + '</ul>' : '') +
      '</div><div class="df"><button type="button" class="btn btn-outline" data-x>닫기</button>' + (Store.refundable(b) > 0 ? '<button type="button" class="btn btn-ink" data-dr-refund>환불</button>' : '') + '</div></div>';
    document.body.appendChild(sc);
    function close() { document.removeEventListener('keydown', key, true); sc.remove(); if (prev && document.contains(prev)) prev.focus(); }
    function key(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') { var f = sc.querySelectorAll('button:not([disabled])'); var a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    }
    document.addEventListener('keydown', key, true);
    sc.addEventListener('mousedown', function (e) { if (e.target === sc) close(); });
    sc.addEventListener('click', function (e) { if (e.target.closest('[data-x]')) close(); if (e.target.closest('[data-dr-refund]')) { close(); refundModal(ref); } });
    sc.querySelector('[data-x]').focus();
  }
  function refundModal(ref) {
    var b = Store.booking(ref); if (!b) return;
    var max = Store.refundable(b), mode = 'partial';
    var m = UI.modal('<div class="modal-h"><h2>환불 · ' + b.ref + '</h2><button type="button" class="icon-btn" data-close aria-label="닫기"><span class="ic-cross" aria-hidden="true"></span></button></div><div class="modal-b">' +
      '<div class="seg-a" role="group" aria-label="환불 방식"><button type="button" data-mode="partial" aria-pressed="true">부분 환불</button><button type="button" data-mode="full" aria-pressed="false">전액 취소</button></div>' +
      '<div class="amt-box"><span>환불 가능 금액</span><b>' + twd(max) + '</b></div>' +
      '<div class="field" id="ra-f"><label for="refund-amount">환불 금액(TWD)</label><input class="inp" id="refund-amount" type="number" min="1" max="' + max + '" step="100" inputmode="numeric" aria-describedby="ra-err ra-hint"><div class="err-a" id="ra-err" aria-live="polite"></div>' +
      '<div class="muted" id="ra-hint" style="font-size:13px;line-height:20px">' + METHOD[b.method] + '(' + b.currency + ')로 돌려줍니다. 처리하면 예약 상태·결제 대사·정산에 반영됩니다.</div></div>' +
      '</div><div class="modal-f"><button type="button" class="btn btn-outline" data-close>닫기</button><button type="button" class="btn btn-primary" data-testid="refund-confirm" disabled>환불 처리</button></div>', { cls: 'refund-m', label: '환불 ' + b.ref, focus: '#refund-amount' });
    var inp = m.el.querySelector('#refund-amount'), btn = m.el.querySelector('[data-testid=refund-confirm]'), er = m.el.querySelector('#ra-err');
    function check() {
      if (mode === 'full') { btn.disabled = false; er.innerHTML = ''; return true; }
      var v = parseInt(inp.value, 10), msg = '';
      if (inp.value === '') msg = '';
      else if (!(v > 0)) msg = '0보다 큰 금액을 입력하세요';
      else if (v > max) msg = '환불 가능 금액(' + twd(max) + ')을 넘을 수 없습니다';
      er.innerHTML = msg ? '<span class="ic-exclamation" aria-hidden="true"></span>' + msg : '';
      inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
      var ok = !msg && v > 0; btn.disabled = !ok; return ok;
    }
    inp.addEventListener('input', check);
    m.el.addEventListener('click', function (e) {
      var md = e.target.closest('[data-mode]'); if (!md) return;
      mode = md.dataset.mode;
      m.el.querySelectorAll('[data-mode]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === md)); });
      m.el.querySelector('#ra-f').hidden = mode === 'full';
      btn.textContent = mode === 'full' ? '전액 취소' : '환불 처리';
      check();
    });
    btn.addEventListener('click', function () {
      if (!check()) return;
      if (mode === 'full') {
        m.close();
        UI.confirmDlg({ title: '전액 취소할까요?', body: b.ref + ' 예약을 취소하고 ' + twd(max) + '을 환불합니다. 되돌릴 수 없습니다.', yes: '전액 취소', no: '돌아가기', danger: true }).then(function (ok) {
          if (!ok) return; Store.refund(ref, max, true); render({ keepScroll: true }); UI.toast(b.ref + ' 전액 취소 · ' + twd(max) + ' 환불 처리');
        });
        return;
      }
      var v = parseInt(inp.value, 10);
      m.close();
      var r = Store.refund(ref, v, false);
      render({ keepScroll: true });
      if (r) UI.toast(b.ref + ' 부분 환불 ' + twd(r.amount) + ' 처리됨');
    });
  }

  // ── 결제 대사 ─────────────────────────────
  var RQ = { tab: 'all' };
  function reconcile() {
    var st = S(), sum = Store.summary(), done = !!st.reconcile.lastRun;
    var pays = st.payments.slice().sort(function (a, b) { var o = { exception: 0, pending: 1, manual: 2, matched: 3 }; return (o[a.status] - o[b.status]) || (a.at < b.at ? 1 : -1); });
    var tabs = [['all', '전체', pays.length], ['exception', '예외', sum.exceptions], ['matched', '매칭', sum.matched], ['pending', '대기', sum.pending]];
    var rows = pays.filter(function (t) { return RQ.tab === 'all' || (RQ.tab === 'matched' ? (t.status === 'matched' || t.status === 'manual') : t.status === RQ.tab); });
    var html = head('결제 대사', 'PG 결제·환불 거래를 예약과 맞춥니다. 사용자 결제와 관리자 환불은 거래로 자동 추가됩니다.', '<button type="button" class="btn btn-primary" data-testid="match-run"><span class="ic-shuffle" aria-hidden="true"></span>자동 매칭 실행</button>') +
      '<section class="card"><div class="rule"><span class="ic-info" aria-hidden="true"></span><div><b>매칭 규칙</b> · 주문번호와 TWD 환산 금액이 같으면 <b>매칭</b> · 주문번호는 같은데 금액이 다르면 <b>금액 불일치</b> · 주문번호가 없거나 예약이 없으면 <b>예약 없음</b>(같은 수단·금액의 후보 예약 제시). 예외는 [수동 연결]로 처리합니다.</div></div>' +
      '<div class="match-sum" data-testid="match-summary" data-done="' + done + '" data-matched="' + sum.matched + '" data-exceptions="' + sum.exceptions + '" aria-live="polite">' +
        '<span class="pill ok"><span class="ic-check-circle" aria-hidden="true"></span>매칭 ' + sum.matched + '건</span><span class="pill err"><span class="ic-triangle-warning" aria-hidden="true"></span>예외 ' + sum.exceptions + '건</span><span class="pill mute"><span class="ic-clock" aria-hidden="true"></span>대기 ' + sum.pending + '건</span>' +
        '<span class="when">' + (done ? '마지막 실행 ' + Store.toLocal(st.reconcile.lastRun) + ' (GMT+8)' : '아직 실행하지 않았습니다') + '</span></div></section>' +
      '<section class="card"><div class="tabs-a" role="tablist" aria-label="거래 상태">' + tabs.map(function (t) { return '<button type="button" role="tab" data-rtab="' + t[0] + '" aria-selected="' + (RQ.tab === t[0]) + '">' + t[1] + '<span class="n">' + t[2] + '</span></button>'; }).join('') + '</div>' +
      '<div class="tbl-wrap"><table class="tbl"><caption class="sr-only">PG 거래 목록</caption><thead><tr><th scope="col">거래 ID</th><th scope="col">일시</th><th scope="col">구분·수단</th><th scope="col">주문번호</th><th scope="col" class="num">거래 금액</th><th scope="col" class="num">TWD 환산</th><th scope="col" class="num">예약 금액</th><th scope="col">상태</th><th scope="col">연결 예약 · 처리</th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (t) {
        var b = t.orderRef ? Store.booking(t.orderRef) : null, tw = Store.toTWD(t.amount, t.currency);
        var expAmt = b ? (t.kind === 'refund' ? '−' + UI.num(Math.abs(tw)) : UI.num(b.amount)) : '—';
        var act;
        if (t.status === 'exception') act = '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' + (t.candidate ? '<span class="muted" style="font-size:13px">후보 ' + t.candidate + '</span>' : '') + '<button type="button" class="btn-sm ink" data-link="' + t.id + '"><span class="v"><span class="ic-link" aria-hidden="true"></span>수동 연결</span></button></div>';
        else if (t.matchedRef) act = '<span class="nowrap">' + t.matchedRef + '</span>';
        else act = '<span class="muted">—</span>';
        return '<tr' + (t.status === 'exception' ? ' class="hl"' : '') + '><td class="nowrap">' + t.id + '</td><td class="nowrap">' + fdt(t.at) + '</td><td class="nowrap">' + (t.kind === 'refund' ? '환불' : '결제') + '<span class="sub">' + METHOD[t.method] + '</span></td>' +
          '<td class="nowrap">' + (t.orderRef || '<span class="muted">(없음)</span>') + '</td><td class="num">' + UI.money(t.amount, t.currency) + '</td><td class="num">' + UI.num(Math.round(tw)) + '</td><td class="num' + (t.reason === 'amount_mismatch' ? ' neg' : '') + '">' + expAmt + '</td><td>' + pgChip(t) + '</td><td>' + act + '</td></tr>';
      }).join('') : '<tr><td colspan="9" class="muted" style="text-align:center">해당 거래가 없습니다</td></tr>') +
      '</tbody></table></div></section>';
    return {
      title: '결제 대사', html: html,
      mount: function (el) {
        el.addEventListener('click', function (e) {
          if (e.target.closest('[data-testid=match-run]')) { var s = Store.runReconcile(); render({ keepScroll: true }); UI.toast('자동 매칭 완료 · 매칭 ' + s.matched + '건 · 예외 ' + s.exceptions + '건'); var b = document.querySelector('[data-testid=match-run]'); if (b) b.focus(); return; }
          var t = e.target.closest('[data-rtab]'); if (t) { RQ.tab = t.dataset.rtab; render({ keepScroll: true }); var n = document.querySelector('[data-rtab="' + RQ.tab + '"]'); if (n) n.focus(); return; }
          var l = e.target.closest('[data-link]'); if (l) linkModal(l.dataset.link);
        });
      }
    };
  }
  function linkModal(pgId) {
    var t = S().payments.filter(function (x) { return x.id === pgId; })[0]; if (!t) return;
    var opts = S().bookings.slice().sort(function (a, b) { return a.ref === t.candidate ? -1 : b.ref === t.candidate ? 1 : (a.createdAt < b.createdAt ? 1 : -1); });
    var m = UI.modal('<div class="modal-h"><h2>수동 연결 · ' + t.id + '</h2><button type="button" class="icon-btn" data-close aria-label="닫기"><span class="ic-cross" aria-hidden="true"></span></button></div><div class="modal-b">' +
      '<div class="amt-box"><span>' + METHOD[t.method] + ' · ' + (t.orderRef || '주문번호 없음') + '</span><b>' + UI.money(t.amount, t.currency) + '</b></div>' +
      (t.reason === 'amount_mismatch' ? '<div class="rule"><span class="ic-triangle-warning" aria-hidden="true"></span><div>예약 금액과 ' + twd(Math.abs(Store.booking(t.orderRef).amount - Store.toTWD(t.amount, t.currency))) + ' 차이가 납니다. 차액을 확인한 뒤 연결하세요(예: 싱글 추가분 별도 결제).</div></div>' : '') +
      '<div class="field"><label for="link-ref">연결할 예약</label><select class="sel" id="link-ref">' + opts.map(function (b) { return '<option value="' + b.ref + '"' + (b.ref === (t.candidate || t.orderRef) ? ' selected' : '') + '>' + b.ref + ' · ' + esc(b.lead.name) + ' · ' + METHOD[b.method] + ' · ' + twd(b.amount) + (b.ref === t.candidate ? ' (후보)' : '') + '</option>'; }).join('') + '</select></div>' +
      '<div class="field" style="margin-top:12px"><label for="link-memo">메모(선택)</label><input class="inp" id="link-memo" placeholder="예: 고객 확인 완료"></div></div>' +
      '<div class="modal-f"><button type="button" class="btn btn-outline" data-close>닫기</button><button type="button" class="btn btn-ink" id="link-ok">연결</button></div>', { label: '수동 연결 ' + t.id, focus: '#link-ref' });
    m.el.querySelector('#link-ok').onclick = function () { var ref = m.el.querySelector('#link-ref').value; m.close(); Store.manualLink(pgId, ref); render({ keepScroll: true }); UI.toast(t.id + ' → ' + ref + ' 수동 연결됨'); };
  }

  // ── 매출·정산 ─────────────────────────────
  var SM = { month: null };
  function settlement() {
    var months = Store.months();
    if (!SM.month || months.indexOf(SM.month) < 0) SM.month = Store.latestMonth();
    var r = Store.settle(SM.month), t = r.total, locked = r.confirmed;
    var payout = t.revenue - t.pgFee - t.fxFee - t.refund;
    var html = head('매출·정산', '예약 생성 월 기준. 순이익 = 매출 − 원가 − PG 수수료 − 환전 수수료 − 환불. 수수료율·환율은 샘플 값입니다.',
        '<div class="field" style="flex-direction:row;align-items:center;gap:8px"><label for="sm-month" style="white-space:nowrap">정산 월</label><select class="sel" id="sm-month" style="width:160px">' + months.map(function (m) { return '<option value="' + m + '"' + (m === SM.month ? ' selected' : '') + '>' + UI.fmonth(m, 'ko') + '</option>'; }).join('') + '</select></div>' +
        (locked ? '<span class="st ok" style="height:44px;padding:0 16px"><span class="ic-badge-check" aria-hidden="true"></span>정산 확정됨</span>' : '<button type="button" class="btn btn-ink" data-confirm-settle>정산 확정</button>')) +
      '<div class="kpis">' +
        skpi('ic-coins', '매출', t.revenue, t.count + '건 · ' + t.pax + '명') + skpi('ic-box', '원가', t.cost, '1인 원가 × 인원(취소 제외)') +
        skpi('ic-credit-card', 'PG 수수료 + 환전 수수료', t.pgFee + t.fxFee, 'PG ' + UI.num(t.pgFee) + ' · 환전 ' + UI.num(t.fxFee)) + skpi('ic-hand-holding-usd', '순이익', t.net, '환불 ' + UI.num(t.refund) + ' 차감', t.net < 0) +
      '</div>' +
      '<section class="card" style="margin-top:20px" aria-labelledby="st-h"><div class="card-h"><h2 id="st-h">상품별 정산 · ' + UI.fmonth(SM.month, 'ko') + '</h2><span class="muted" style="font-size:13px">' + (locked ? '확정된 달은 원가를 고칠 수 없습니다' : '1인 원가를 고치면 바로 다시 계산합니다') + '</span></div>' +
      '<div class="tbl-wrap"><table class="tbl" data-testid="settle-table"><caption class="sr-only">상품별 매출·원가·수수료·순이익(TWD)</caption><thead><tr><th scope="col">상품</th><th scope="col" class="num">예약</th><th scope="col" class="num">인원</th><th scope="col" class="num">매출</th><th scope="col" class="num">1인 원가</th><th scope="col" class="num">원가</th><th scope="col" class="num">PG 수수료</th><th scope="col" class="num">환전 수수료</th><th scope="col" class="num">환불</th><th scope="col" class="num">순이익</th></tr></thead><tbody>' +
      r.rows.map(function (x) {
        return '<tr data-testid="settle-row"><td>' + esc(L(x.p.name)) + '<span class="sub">' + x.p.code + '</span></td><td class="num">' + x.count + '</td><td class="num">' + x.pax + '</td><td class="num">' + UI.num(x.revenue) + '</td>' +
          '<td class="num"><label class="sr-only" for="uc-' + x.p.id + '">' + esc(L(x.p.name)) + ' 1인 원가</label><input class="inp cost-inp" type="number" min="0" step="100" id="uc-' + x.p.id + '" data-cost="' + x.p.id + '" value="' + x.unitCost + '"' + (locked ? ' disabled' : '') + '></td>' +
          '<td class="num">' + UI.num(x.cost) + '</td><td class="num">' + UI.num(x.pgFee) + '</td><td class="num">' + UI.num(x.fxFee) + '</td><td class="num' + (x.refund ? ' neg' : '') + '">' + (x.refund ? '−' + UI.num(x.refund) : '0') + '</td><td class="num"><b class="' + (x.net < 0 ? 'neg' : '') + '">' + UI.num(x.net) + '</b></td></tr>';
      }).join('') + '</tbody><tfoot><tr><td>합계</td><td class="num">' + t.count + '</td><td class="num">' + t.pax + '</td><td class="num">' + UI.num(t.revenue) + '</td><td></td><td class="num">' + UI.num(t.cost) + '</td><td class="num">' + UI.num(t.pgFee) + '</td><td class="num">' + UI.num(t.fxFee) + '</td><td class="num">' + (t.refund ? '−' + UI.num(t.refund) : '0') + '</td><td class="num">' + UI.num(t.net) + '</td></tr></tfoot></table></div></section>' +
      '<div class="grid2 even" style="margin-top:20px"><section class="card" aria-labelledby="bm-h"><h2 id="bm-h">결제 수단별 수수료</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">수단</th><th scope="col" class="num">수수료율(샘플)</th><th scope="col" class="num">결제액</th><th scope="col" class="num">수수료</th></tr></thead><tbody>' +
        '<tr><td>LINE Pay</td><td class="num">3.0%</td><td class="num">' + UI.num(r.byMethod.linepay.revenue) + '</td><td class="num">' + UI.num(r.byMethod.linepay.fee) + '</td></tr>' +
        '<tr><td>해외 발행 카드</td><td class="num">3.5% + 환전 1.5%</td><td class="num">' + UI.num(r.byMethod.card.revenue) + '</td><td class="num">' + UI.num(r.byMethod.card.fee + r.byMethod.card.fx) + '</td></tr>' +
        '<tr><td>대만 국내 카드</td><td class="num">2.4%</td><td class="num">' + UI.num(r.byMethod.domestic.revenue) + '</td><td class="num">' + UI.num(r.byMethod.domestic.fee) + '</td></tr>' +
        '</tbody></table></div><p class="muted" style="font-size:13px;margin:12px 0 0">환전 수수료는 해외 발행 카드로 TWD 외 통화를 결제한 건에만 붙습니다.</p></section>' +
        '<section class="card" aria-labelledby="po-h"><h2 id="po-h">PG 정산 예정액</h2><ul class="list-a"><li><span>매출</span><b>' + twd(t.revenue) + '</b></li><li><span>PG 수수료</span><span class="neg" style="color:var(--c-err)">−' + twd(t.pgFee) + '</span></li><li><span>환전 수수료</span><span style="color:var(--c-err)">−' + twd(t.fxFee) + '</span></li><li><span>환불</span><span style="color:var(--c-err)">−' + twd(t.refund) + '</span></li><li><span><b>정산 예정액</b></span><b style="font-size:20px">' + twd(payout) + '</b></li></ul>' +
        '<p class="muted" style="font-size:13px;margin:12px 0 0">' + (locked ? '정산 확정 ' + Store.toLocal(S().settlement[SM.month].confirmedAt || '') : '[정산 확정]을 누르면 이 달의 원가가 잠깁니다.') + '</p></section></div>';
    return {
      title: '매출·정산', html: html,
      mount: function (el) {
        el.querySelector('#sm-month').addEventListener('change', function (e) { SM.month = e.target.value; render({ keepScroll: true }); var s = document.getElementById('sm-month'); if (s) s.focus(); });
        el.addEventListener('change', function (e) {
          var c = e.target.closest('[data-cost]'); if (!c) return;
          var v = parseInt(c.value, 10); if (!(v >= 0)) { c.value = Store.costOf(SM.month, Store.product(c.dataset.cost)); return; }
          Store.setCost(SM.month, c.dataset.cost, v); render({ keepScroll: true }); var n = document.getElementById(c.id); if (n) n.focus(); UI.toast('원가를 반영해 다시 계산했습니다');
        });
        var cb = el.querySelector('[data-confirm-settle]');
        if (cb) cb.addEventListener('click', function () {
          UI.confirmDlg({ title: UI.fmonth(SM.month, 'ko') + ' 정산을 확정할까요?', body: '정산 예정액 ' + twd(payout) + ' · 확정 후에는 이 달의 원가를 고칠 수 없습니다.', yes: '정산 확정', no: '취소' }).then(function (ok) {
            if (!ok) return; Store.confirmSettlement(SM.month); render({ keepScroll: true }); UI.toast(UI.fmonth(SM.month, 'ko') + ' 정산 확정됨');
          });
        });
      }
    };
  }
  function skpi(ic, k, v, s, neg) {
    return '<div class="kpi' + (neg ? ' alert' : '') + '"><div class="k"><span class="' + ic + '" aria-hidden="true"></span>' + k + '</div><div class="v"><small>TWD</small>' + UI.num(v) + '</div><div class="s">' + s + '</div></div>';
  }

  // ── 상담 내역 · 협의 후 구현 ─────────────────────────────
  var LANGN = { ko: '한국어', 'zh-TW': '繁體中文', en: 'English', ja: '日本語' };
  function chats() {
    var cs = (S().chats || []).slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var html = head('상담 내역', '사용자 채팅 대화를 읽기 전용으로 봅니다. 답장은 협의 후 구현입니다.', '<span class="st mute" style="height:36px"><span class="ic-info" aria-hidden="true"></span>답장은 협의 후 구현</span>') +
      (cs.length ? cs.map(function (c) {
        return '<section class="card" aria-label="상담 ' + c.id + '"><div class="card-h"><h2>' + c.id + ' · ' + esc(c.customer) + '</h2><span style="display:flex;gap:8px;flex-wrap:wrap"><span class="st info">' + (LANGN[c.lang] || c.lang) + '</span>' + (c.status === 'waiting' ? '<span class="st warn"><span class="ic-clock" aria-hidden="true"></span>상담원 연결 대기 중</span>' : '<span class="st ok"><span class="ic-check-circle" aria-hidden="true"></span>자동 응답 완료</span>') + '</span></div>' +
          '<div class="chat-log">' + c.messages.map(function (m) { return '<div class="m ' + m.from + '"><span class="sr-only">' + (m.from === 'user' ? '고객' : m.from === 'agent' ? '상담원 요청' : '자동 응답') + ': </span>' + esc(m.text) + '<span class="t">' + Store.toLocal(m.at) + '</span></div>'; }).join('') + '</div></section>';
      }).join('') : '<section class="card"><p class="muted" style="margin:0">상담 내역이 없습니다.</p></section>');
    return { title: '상담 내역', html: html };
  }
  function soon(key) {
    var o = key === 'roles' ? {
      t: '권한 설정', ic: 'ic-lock', d: '직원별로 메뉴 접근과 개인정보(여권번호) 전체 보기 권한을 나눕니다.',
      li: ['역할: 대표 관리자 · 예약 담당 · 정산 담당 · 상담 담당', '여권번호 전체 보기는 허용된 역할만, 열람 기록 남김', '환불 처리 금액 한도와 승인 단계']
    } : {
      t: '데이터 백업', ic: 'ic-database', d: '상품·예약·결제 데이터를 정기적으로 백업하고 필요할 때 복원합니다.',
      li: ['매일 자동 백업, 30일 보관', '개인정보 항목은 암호화된 상태로 백업', '복원은 대표 관리자 승인 후 실행']
    };
    var html = head(o.t, '') + '<section class="card soon"><span class="ic" aria-hidden="true"><span class="' + o.ic + '"></span></span><div><span class="st mute">협의 후 구현</span></div><h2>' + o.t + '</h2><p>' + o.d + ' 이 시연에서는 화면 자리만 보여 드리며 세부 사항은 협의 후 구현합니다.</p><ul>' + o.li.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></section>';
    return { title: o.t, html: html };
  }

  // ── 라우터 ─────────────────────────────
  var current = null;
  function render(opt) {
    opt = opt || {};
    var h = location.hash.replace(/^#\/?/, '').split('?')[0], parts = h.split('/').filter(Boolean), name = parts[0] || 'dashboard';
    var page = null;
    if (name === 'dashboard') page = dashboard();
    else if (name === 'products' && parts[1]) page = productEdit(parts[1]);
    else if (name === 'products') page = products();
    else if (name === 'bookings') page = bookings();
    else if (name === 'reconcile') page = reconcile();
    else if (name === 'settlement') page = settlement();
    else if (name === 'chats') page = chats();
    else if (name === 'roles' || name === 'backup') page = soon(name);
    if (!page) { location.replace(location.pathname + '#/dashboard'); return; }
    if (name !== 'products' || !parts[1]) draft = null;
    current = page;
    document.title = page.title + ' | Tidewind 관리자';
    var app = document.getElementById('app');
    app.innerHTML = shell(name, page.html);
    if (page.mount) page.mount(document.getElementById('main'));
    if (!opt.keepScroll) root.scrollTo(0, 0);
  }
  root.onStoreChange = function () { draft = null; render({ keepScroll: true }); };
  root.addEventListener('hashchange', function () { render(); var m = document.getElementById('main'); if (m) m.focus({ preventScroll: true }); });
  function boot() {
    if (root.DemoKit && root.DemoKit.reset) root.DemoKit.reset({ position: 'bottom-left', confirm: '샘플 데이터로 초기화할까요? 예약·상품 변경이 모두 처음 상태로 돌아갑니다.', onReset: function () { localStorage.removeItem(Store.KEY); location.hash = '#/dashboard'; location.reload(); } });
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);
