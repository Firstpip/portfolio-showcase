/* 페이스결(FACEGYEOL) 원장 태블릿 — 시연용 프로토타입(샘플 데이터). 외부 요청 없음, file:// 동작. */
(function () {
  'use strict';

  /* ---------------- 저장소 ---------------- */
  var K = { auth: 'fg.auth', session: 'fg.session.current', records: 'fg.records', styles: 'fg.styles', next: 'fg.next' };
  function lget(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 불가 환경 */ } }
  function ldel(k) { try { localStorage.removeItem(k); } catch (e) { /* */ } }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function nowStamp() { var d = new Date(); return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function nowTime() { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  var IMG = 'assets/img/';

  /* ---------------- 샘플 데이터 ---------------- */
  var SHAPES = [
    { id: 'natural', name: '내추럴', img: 'brow-natural' },
    { id: 'straight', name: '일자', img: 'brow-straight' },
    { id: 'soft-arch', name: '소프트 아치', img: 'brow-soft-arch' },
    { id: 'high-arch', name: '하이 아치', img: 'brow-high-arch' },
    { id: 'round', name: '라운드', img: 'brow-round' },
    { id: 'angled', name: '각진', img: 'brow-angled' },
    { id: 'tapered', name: '꼬리 얇은', img: 'brow-tapered' }
  ];
  var COLORS = [
    { name: '원래 눈썹', hex: null },
    { name: '다크 브라운', hex: '#3B2A20' },
    { name: '브라운', hex: '#5A3A28' },
    { name: '소프트 브라운', hex: '#7A5238' },
    { name: '애시 브라운', hex: '#6E6258' },
    { name: '그레이 브라운', hex: '#55504A' },
    { name: '블랙 브라운', hex: '#2A211C' }
  ];
  var TEXTURES = [{ id: 'matte', name: '매트' }, { id: 'powder', name: '파우더' }];
  var ADJ = [
    { id: 'arch', name: '아치', ends: ['낮게', '높게'] },
    { id: 'thickness', name: '두께', ends: ['얇게', '두껍게'] },
    { id: 'density', name: '농도', ends: ['옅게', '진하게'] },
    { id: 'definition', name: '선명도', ends: ['부드럽게', '또렷하게'] },
    { id: 'gap', name: '간격', ends: ['좁게', '넓게'] },
    { id: 'height', name: '높이', ends: ['아래', '위'] }
  ];
  var LIP_COLORS = [
    { name: '원래 입술', hex: null }, { name: '코랄 핑크', hex: '#E8606A' }, { name: '로즈', hex: '#C8455F' }, { name: '체리 레드', hex: '#B3122E' },
    { name: '버건디', hex: '#7A1F33' }, { name: '핑크', hex: '#E55A93' }, { name: '푸시아', hex: '#C8327A' }, { name: '레드', hex: '#D21F3C' },
    { name: '브릭', hex: '#A0281E' }, { name: '말린 장미', hex: '#B85563' }, { name: '핫 핑크', hex: '#F2508A' }, { name: '베이비 핑크', hex: '#DE8BA8' },
    { name: '누드 로즈', hex: '#C98A8C' }, { name: '피치', hex: '#F0A0A0' }, { name: '코랄', hex: '#F2706A' }, { name: '로즈 핑크', hex: '#E46682' }
  ];
  var LIP_TEX = [
    { id: 'matte', name: '매트', op: 0.82, gloss: 0 }, { id: 'sheer', name: '시어', op: 0.42, gloss: 0.15 },
    { id: 'gloss', name: '글로시', op: 0.66, gloss: 0.55 }, { id: 'satin', name: '새틴', op: 0.74, gloss: 0.22 },
    { id: 'shimmer', name: '시머', op: 0.68, gloss: 0.4 }, { id: 'metallic', name: '메탈릭', op: 0.76, gloss: 0.45 },
    { id: 'holo', name: '홀로그래픽', op: 0.62, gloss: 0.5 }
  ];
  var CUSTOMERS = {
    c1: { name: '김지우', img: 'cust-01-before', note: '30대 · 눈썹 1차' },
    c2: { name: '박서연', img: 'cust-02', note: '20대 · 입술' },
    c3: { name: '이정민', img: 'cust-03', note: '40대 · 눈썹 리터치' },
    c4: { name: '최민준', img: 'cust-04', note: '30대 · 남성 눈썹' },
    c5: { name: '정유나', img: 'cust-05', note: '30대 · 눈썹 리터치' },
    c6: { name: '한예린', img: 'cust-06', note: '20대 · 눈썹 1차' },
    c7: { name: '오미숙', img: 'cust-07', note: '50대 · 눈썹 2차' },
    c8: { name: '윤하늘', img: 'cust-08', note: '30대 · 눈썹 1차' }
  };
  var CUST_ORDER = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'];
  var DEFAULT_STYLES = [
    { id: 'my-1', name: '서진 시그니처 아치', base: 'soft-arch', arch: 62, thickness: 48, uses: 41 },
    { id: 'my-2', name: '여리 일자', base: 'straight', arch: 30, thickness: 40, uses: 27 },
    { id: 'my-3', name: '데일리 내추럴', base: 'natural', arch: 50, thickness: 56, uses: 35 },
    { id: 'my-4', name: '또렷 하이 아치', base: 'high-arch', arch: 72, thickness: 58, uses: 12 },
    { id: 'my-5', name: '부드러운 라운드', base: 'round', arch: 44, thickness: 50, uses: 18 },
    { id: 'my-6', name: '남성 각진 결', base: 'angled', arch: 56, thickness: 72, uses: 9 },
    { id: 'my-7', name: '가는 꼬리 결', base: 'tapered', arch: 50, thickness: 34, uses: 15 }
  ];
  var SEED_RECORDS = [
    { id: 's1', date: '2026.12.05 16:20', cust: 'c8', type: 'brow', shape: 'angled', color: 1, texture: 'matte' },
    { id: 's2', date: '2026.12.05 11:00', cust: 'c2', type: 'lip', lipColor: 3, lipTex: 'gloss' },
    { id: 's3', date: '2026.12.04 15:40', cust: 'c5', type: 'brow', shape: 'round', color: 2, texture: 'powder' },
    { id: 's4', date: '2026.12.03 13:10', cust: 'c3', type: 'brow', shape: 'high-arch', color: 6, texture: 'matte' },
    { id: 's5', date: '2026.12.02 17:30', cust: 'c6', type: 'brow', shape: 'straight', color: 4, texture: 'matte' },
    { id: 's6', date: '2026.11.29 12:00', cust: 'c7', type: 'lip', lipColor: 9, lipTex: 'satin' },
    { id: 's7', date: '2026.11.28 10:30', cust: 'c4', type: 'brow', shape: 'natural', color: 5, texture: 'matte' }
  ];
  var DEFAULT_ADJ = { arch: 50, thickness: 50, density: 70, definition: 60, gap: 50, height: 50 };
  function defaultSession() {
    return {
      photo: 'waiting', at: '13:52',
      brow: { shape: 'natural', color: 2, texture: 'matte', adjust: clone(DEFAULT_ADJ), view: 'after', savedId: null, reopened: null },
      lip: { color: 1, tex: 'satin', mode: 'one', view: 'after', savedId: null },
      guide: 0, guideLines: true
    };
  }
  function S() { var s = lget(K.session, null); if (!s) s = defaultSession(); return s; }
  function saveS(s) { lset(K.session, s); }
  function styles() { return lget(K.styles, null) || clone(DEFAULT_STYLES); }
  function saveStyles(a) { lset(K.styles, a); }
  function records() { return lget(K.records, null) || clone(SEED_RECORDS); }
  function saveRecords(a) { lset(K.records, a); }
  function loggedIn() { return lget(K.auth, 'in') !== 'out'; }

  function allShapes() {
    return SHAPES.map(function (s) { return { id: s.id, name: s.name, img: s.img, mine: false }; })
      .concat(styles().map(function (st) { var b = shapeById(st.base); return { id: st.id, name: st.name, img: b.img, mine: true, style: st }; }));
  }
  function shapeById(id) { for (var i = 0; i < SHAPES.length; i++) if (SHAPES[i].id === id) return SHAPES[i]; return null; }
  function anyShape(id) { var a = allShapes(); for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }

  /* ---------------- 아이콘(자체 SVG) ---------------- */
  var I = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    checkDark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v6H4V6h6"/></svg>',
    face: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M16 4c-6 0-9 4.5-9 10.5S10.5 28 16 28s9-7.5 9-13.5S22 4 16 4z"/><path d="M7.5 12c4-1 7-3.5 8.5-6 1.5 2.5 4.5 5 8.5 6"/></svg>',
    eye: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 16s5-8 13-8 13 8 13 8-5 8-13 8S3 16 3 16z"/><circle cx="16" cy="16" r="4"/></svg>',
    brow: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 18c5-6 14-7 24-3"/><path d="M8 22h16" stroke-width="1.4" stroke-dasharray="2 3"/></svg>',
    lip: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 16c3-4 6-6 9-6 2 0 3 1 4 1s2-1 4-1c3 0 6 2 9 6-3 4-7 7-13 7S6 20 3 16z"/><path d="M3 16h26"/></svg>',
    skin: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="16" cy="16" r="11"/><path d="M16 5a11 11 0 0 1 0 22z" fill="currentColor" opacity=".25"/></svg>',
    link: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M9 7h11l5 5v13H9z"/><path d="M12 15h10M12 19h10M12 23h6"/></svg>',
    cam: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="9" y="3" width="14" height="26" rx="3"/><circle cx="16" cy="12" r="3.5"/><path d="M14 25h4"/></svg>',
    send: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 16l24-11-7 24-5-9z"/><path d="M16 20l12-15"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3L1.5 21h21z"/><path d="M12 10v5" stroke="#fff" stroke-width="2"/><circle cx="12" cy="17.6" r="1.1" fill="#fff"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".6" fill="currentColor"/></svg>',
    err: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M12 7v6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="16.8" r="1.3" fill="#fff"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    tri: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 4l9 15H3z"/></svg>'
  };

  /* 가짜 QR(장식) — 고정 패턴 */
  function qrSvg() {
    var n = 25, cells = '', seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    function finder(x, y) { return '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="#111"/><rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#fff"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="#111"/>'; }
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var inF = (x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16);
      if (!inF && rnd() > 0.52) cells += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
    }
    return '<svg class="qr" viewBox="0 0 25 25" role="img" aria-label="태블릿 연결용 QR 코드(샘플)" shape-rendering="crispEdges"><g fill="#111">' + cells + '</g>' + finder(0, 0) + finder(18, 0) + finder(0, 18) + '</svg>';
  }

  /* ---------------- 얼굴 좌표(대표 고객 정면 사진, % 기준) ---------------- */
  var FACE = {
    browL: { head: [46.5, 36], peak: [37, 34.5], tail: [29.5, 36.5] },
    browR: { head: [56.5, 36], peak: [63, 34.5], tail: [71, 36.5] },
    eyeOut: [[32, 40.5], [69, 40.5]], nose: [[44, 53], [56, 53]], mouth: [[41, 61.5], [59, 61.5]],
    thirds: [17, 35.5, 54, 73]
  };
  var Y = 4 / 3; // viewBox 100 x 133.33
  function pt(p, cls) { return '<circle cx="' + p[0] + '" cy="' + (p[1] * Y).toFixed(2) + '" r="0.95" fill="#fff" stroke="#F23B77" stroke-width="0.45"' + (cls ? ' class="' + cls + '"' : '') + '/>'; }
  function marksSvg() {
    var s = '<svg class="marks" viewBox="0 0 100 133.33" aria-hidden="true">';
    FACE.thirds.forEach(function (y) { s += '<line x1="18" x2="82" y1="' + (y * Y) + '" y2="' + (y * Y) + '" stroke="#fff" stroke-width="0.3" stroke-dasharray="1.2 1"/>'; });
    s += '<line x1="50" x2="50" y1="' + (14 * Y) + '" y2="' + (76 * Y) + '" stroke="#fff" stroke-width="0.3" stroke-dasharray="1.2 1"/>';
    s += '<line x1="44" y1="' + (53 * Y) + '" x2="28.2" y2="' + (35.2 * Y) + '" stroke="#F23B77" stroke-width="0.3" stroke-dasharray="0.8 0.8"/>';
    s += '<line x1="56" y1="' + (53 * Y) + '" x2="72.3" y2="' + (35.2 * Y) + '" stroke="#F23B77" stroke-width="0.3" stroke-dasharray="0.8 0.8"/>';
    s += '<line x1="38" y1="' + (41 * Y) + '" x2="38" y2="' + (32 * Y) + '" stroke="#F23B77" stroke-width="0.3" stroke-dasharray="0.8 0.8"/>';
    s += '<line x1="62" y1="' + (41 * Y) + '" x2="62" y2="' + (32 * Y) + '" stroke="#F23B77" stroke-width="0.3" stroke-dasharray="0.8 0.8"/>';
    ['head', 'peak', 'tail'].forEach(function (k) { s += pt(FACE.browL[k]) + pt(FACE.browR[k]); });
    FACE.eyeOut.concat(FACE.nose, FACE.mouth).forEach(function (p) { s += pt(p); });
    var labels = [['상안부', 25.5], ['중안부', 44.7], ['하안부', 63.5]];
    labels.forEach(function (l) { s += '<text x="81" y="' + (l[1] * Y + 1) + '" font-size="2.7" fill="#fff" stroke="#333" stroke-width="0.5" paint-order="stroke" text-anchor="end" font-family="sans-serif">' + l[0] + '</text>'; });
    return s + '</svg>';
  }

  /* ---------------- 공통 조각 ---------------- */
  function tabBtn(id, label, sel, attr) {
    return '<button type="button" class="tab" role="tab" data-ref="result-tab" ' + attr + '="' + id + '" aria-selected="' + (sel ? 'true' : 'false') + '">' + label + '</button>';
  }
  function attrRow(icon, head, items, one) {
    return '<div class="attr-row"><div class="attr-h" data-ref="attr-header">' + I[icon] + '<span>' + head + '</span></div><div class="attr-t' + (one ? ' one' : '') + '">' +
      items.map(function (it) { return '<div class="attr"><p class="attr__n">' + it[0] + '</p><p class="attr__v">' + it[1] + '</p></div>'; }).join('') + '</div></div>';
  }
  function thumbs(selected, action) {
    return '<div class="thumbs">' + CUST_ORDER.map(function (id) {
      var c = CUSTOMERS[id];
      return '<button type="button" class="thumb" data-ref="thumb" data-action="' + action + '" data-cust="' + id + '" aria-pressed="' + (id === selected) + '" aria-label="' + c.name + ' 고객' + (id === 'c1' ? ' (대표 샘플)' : '') + '"><img src="' + IMG + c.img + '.webp" alt=""><span class="ckb">' + I.check + '</span></button>';
    }).join('') + '</div>';
  }
  function seg(items) { // [{action, label, pressed, attrs}]
    return '<div class="seg" role="group">' + items.map(function (b) {
      return '<button type="button" ' + (b.attrs || '') + ' aria-pressed="' + (!!b.pressed) + '"><span class="ck">' + I.checkDark + '</span>' + b.label + '</button>';
    }).join('') + '</div>';
  }

  /* ---------------- 화면: 고객 상담 홈 ---------------- */
  var homeTab = 'resv';
  var TODAY = [
    { t: '11:00', c: 'c2', svc: '입술 1차 상담', st: 'done' },
    { t: '12:30', c: 'c7', svc: '눈썹 2차 리터치', st: 'done' },
    { t: '14:00', c: 'c1', svc: '눈썹 1차 상담 · 입술 2차', st: 'kim' },
    { t: '15:30', c: 'c4', svc: '남성 눈썹 1차 상담', st: 'resv' },
    { t: '17:00', c: 'c5', svc: '눈썹 리터치', st: 'resv' }
  ];
  function viewHome() {
    var s = S(), arrived = s.photo !== 'waiting';
    var left;
    if (!arrived) {
      left = '<div class="recv" id="recv">' + qrSvg() +
        '<h2>사진 수신 대기</h2><p>휴대폰 카메라로 QR을 찍거나 연결 코드를 입력하세요</p>' +
        '<div class="code" aria-label="연결 코드 482 913">482 913</div><p>연결 코드 · 5분마다 바뀜</p>' +
        '<div class="conn"><span class="st-dot">연결됨</span> · 김지우 고객 휴대폰(직원 촬영) 대기 중</div></div>' +
        '<div class="under"><button type="button" class="btn-primary" data-ref="primary-btn" data-action="receive-sample">샘플 사진 받기</button><div class="status-line"><span class="info">휴대폰 전송을 흉내 냅니다(샘플)</span></div></div>';
    } else {
      left = '<div class="recv arrived' + (s.justArrived ? ' anim-in' : '') + '" data-ref="incoming" id="recv"><div class="face-wrap"><img src="' + IMG + 'cust-01-before.webp" alt="김지우 고객 정면 사진(AI 생성 샘플)"></div>' +
        '<div class="meta"><h2><span class="badge ok">' + I.ok.replace('<svg', '<svg style="width:14px;height:14px"') + ' 새 사진 도착</span></h2>' +
        '<p>김지우 고객 · 정면 · ' + esc(s.at) + ' 수신 · 900×1200</p></div></div>' +
        '<div class="under"><button type="button" class="btn-primary" data-ref="primary-btn" data-action="open-analysis">얼굴 분석 시작</button><div class="status-line"><span class="info">' + (s.photo === 'opened' ? '분석을 열어 본 사진입니다' : '사진을 받으면 얼굴 분석으로 넘어갑니다') + '</span></div></div>';
      if (s.justArrived) { s.justArrived = false; saveS(s); }
    }
    var kimSt = s.photo === 'waiting' ? '<span class="badge wait">사진 대기</span>' : s.photo === 'arrived' ? '<span class="badge new">사진 도착</span>' : '<span class="badge ok">진행 중</span>';
    var rows = TODAY.filter(function (r) {
      if (homeTab === 'done') return r.st === 'done';
      if (homeTab === 'ing') return r.st === 'kim' && s.photo !== 'waiting';
      return r.st !== 'done';
    });
    var body = rows.length ? '<table class="tbl"><thead><tr><th>시간</th><th>고객</th><th>시술</th><th>상태</th><th>바로가기</th></tr></thead><tbody>' + rows.map(function (r) {
      var c = CUSTOMERS[r.c];
      var st = r.st === 'done' ? '<span class="badge ok">완료</span>' : r.st === 'kim' ? kimSt : '<span class="badge plain">예약</span>';
      var go = r.st === 'kim' ? '<a class="btn-sm" href="#/analysis">얼굴 분석</a>' : r.st === 'done' ? '<a class="btn-sm" href="#/records">기록 보기</a>' : '<span class="help">—</span>';
      return '<tr><td class="mono"><b>' + r.t + '</b></td><td><div class="cust"><img src="' + IMG + c.img + '.webp" alt=""><div><b>' + c.name + '</b><span>' + c.note + '</span></div></div></td><td>' + r.svc + '</td><td>' + st + '</td><td>' + go + '</td></tr>';
    }).join('') + '</tbody></table>' : '<div class="empty" style="margin-top:12px">진행 중인 상담이 없습니다<br>사진을 받으면 여기에 표시됩니다</div>';
    return '<section data-screen="home">' +
      '<div class="banner banner--home"><img class="bg" src="' + IMG + 'banner-home.webp" alt=""><div class="banner__txt" style="--tw:52%;--tw-t:52%"><h1 class="banner__title" data-ref="banner-title">오늘 예약 5명</h1>' +
      '<div class="banner__row"><p class="banner__desc">다음 고객 <b>14:00 김지우</b> · 눈썹 1차</p><a class="banner__link" href="#/records">고객 기록 보기</a></div></div></div>' +
      '<div class="cols"><div class="photo-col" data-ref="photo-col">' + left +
      '<p class="thumbs-h">최근 고객</p>' + thumbs(null, 'home-cust') + '</div>' +
      '<div class="result-col" data-ref="result-col"><h2 class="screen-h" data-ref="screen-title">오늘 상담</h2>' +
      '<div class="tabs" role="tablist">' + tabBtn('resv', '예약', homeTab === 'resv', 'data-htab') + tabBtn('ing', '진행 중', homeTab === 'ing', 'data-htab') + tabBtn('done', '완료', homeTab === 'done', 'data-htab') + '</div>' +
      body + '<p class="note">예약·고객 정보는 시연용 샘플입니다. 예약 연동(외부 예약 앱)은 협의 후 구현.</p></div></div></section>';
  }

  /* ---------------- 화면: 기기 연결(원장 태블릿) ---------------- */
  var DEV_MODES = [
    { id: 'phone', name: '휴대폰 촬영 → 태블릿 표시', desc: '매장 휴대폰으로 찍어 이 태블릿으로 전송(기본·시연 방식)' },
    { id: 'camera', name: '태블릿 외장 카메라 연동', desc: '태블릿에 연결한 카메라로 바로 촬영 — 협의 후 구현' }
  ];
  function devicesArt() {
    return '<div class="dev-art" data-ref="face-photo" role="img" aria-label="태블릿과 휴대폰 연결 구성도"><svg viewBox="0 0 414 520" aria-hidden="true">' +
      '<rect x="40" y="150" width="250" height="180" rx="16" fill="#fff" stroke="#212529" stroke-width="3"/><rect x="54" y="164" width="222" height="152" rx="6" fill="#FFF6F4"/>' +
      '<circle cx="165" cy="225" r="34" fill="none" stroke="#9AA0A6" stroke-width="2"/><path d="M140 222 q12 -8 22 -1 M170 221 q10 -7 22 1" stroke="#5A3A28" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<rect x="110" y="282" width="110" height="18" rx="9" fill="#E10062"/>' +
      '<rect x="300" y="96" width="74" height="140" rx="12" fill="#fff" stroke="#212529" stroke-width="3"/><rect x="308" y="110" width="58" height="104" rx="4" fill="#E9E9EB"/><circle cx="337" cy="150" r="14" fill="none" stroke="#9AA0A6" stroke-width="2"/>' +
      '<path d="M300 200 C 270 210, 270 230, 292 240" fill="none" stroke="#F23B77" stroke-width="2.5" stroke-dasharray="6 5"/><path d="M286 232 l8 9 l3 -12" fill="none" stroke="#F23B77" stroke-width="2.5"/>' +
      '<rect x="300" y="290" width="74" height="40" rx="8" fill="#fff" stroke="#9AA0A6" stroke-width="2" stroke-dasharray="5 4"/><circle cx="337" cy="310" r="10" fill="none" stroke="#9AA0A6" stroke-width="2"/>' +
      '<text x="165" y="370" text-anchor="middle" font-size="16" font-weight="700" fill="#2B2B2B">상담실 태블릿 1</text><text x="337" y="262" text-anchor="middle" font-size="13" fill="#212529">매장 휴대폰</text><text x="337" y="350" text-anchor="middle" font-size="13" fill="#5F6368">외장 카메라(협의)</text>' +
      '<circle cx="60" cy="430" r="6" fill="#1E7F4F"/><text x="74" y="435" font-size="15" fill="#1E7F4F" font-weight="700">휴대폰 1대 연결됨</text><text x="40" y="465" font-size="14" fill="#5F6368">같은 매장 Wi-Fi · 연결 코드 방식(샘플)</text></svg></div>';
  }
  function viewDevices() {
    var s = S(), mode = s.devMode || 'phone', code = s.devCode || '482 913';
    var opts = DEV_MODES.map(function (m) {
      return '<button type="button" class="dev-opt" data-action="dev-mode" data-mode="' + m.id + '" aria-pressed="' + (m.id === mode) + '"><span class="dev-opt__ck">' + I.checkDark + '</span><span><b>' + m.name + '</b>' + (m.id === 'camera' ? ' <span class="badge plain">협의 후 구현</span>' : ' <span class="badge ok">기본</span>') + '<br><span class="dev-opt__d">' + m.desc + '</span></span></button>';
    }).join('');
    var log = [];
    if (s.photo !== 'waiting') log.push(['2026.12.06 ' + s.at, '김지우', '매장 휴대폰', '정면 1장 · 900×1200', '<span class="badge ok">수신</span>']);
    log.push(['2026.12.06 12:31', '오미숙', '매장 휴대폰', '정면 1장 · 시술 중 2장', '<span class="badge ok">수신</span>'], ['2026.12.06 11:02', '박서연', '매장 휴대폰', '정면 1장', '<span class="badge ok">수신</span>'], ['2026.12.05 16:05', '윤하늘', '매장 휴대폰', '정면 1장', '<span class="badge ok">수신</span>']);
    return '<section data-screen="devices"><div class="cols"><div class="photo-col" data-ref="photo-col">' + devicesArt() +
      '<div class="under"><button type="button" class="btn-primary" data-ref="primary-btn" data-action="new-code">연결 코드 새로 만들기</button><div class="status-line"><span class="info">새 코드를 만들면 이전 휴대폰 연결은 끊깁니다(샘플)</span></div></div></div>' +
      '<div class="result-col" data-ref="result-col"><h1 class="screen-h" data-ref="screen-title">기기 연결</h1>' +
      '<p style="margin:4px 8px 12px;font-size:16px">이 태블릿과 촬영 기기를 연결합니다. 촬영 기기 구성은 발주처와 정할 항목이라 두 방식을 함께 보여 드립니다.</p>' +
      '<div class="attrs">' +
      attrRow('link', '이 태블릿', [['기기 이름', '상담실 태블릿 1 · 11형 가로'], ['로그인 계정', '한서진 원장 · 결 브로우 스튜디오']]) +
      '<div class="attr-row"><div class="attr-h" data-ref="attr-header">' + I.cam + '<span>연결된 휴대폰</span></div><div class="attr-t dev-phone">' + qrSvg() + '<div class="attr"><p class="attr__n">연결 코드</p><p class="dev-code mono">' + esc(code) + '</p><p class="attr__v"><span class="st-dot" style="color:#1E7F4F">연결됨</span> 매장 휴대폰(직원) · 마지막 전송 ' + esc(s.photo !== 'waiting' ? s.at : '12:31') + '</p></div></div></div>' +
      '</div>' +
      '<div class="panel-h"><h3>촬영 기기 구성</h3></div><div class="dev-opts" role="group" aria-label="촬영 기기 구성">' + opts + '</div>' +
      (mode === 'camera' ? '<div class="notice">' + I.info + '<span><b>외장 카메라 연동은 협의 후 구현</b>합니다. 시연은 휴대폰 촬영 방식으로 진행합니다.</span></div>' : '') +
      '<div class="panel-h"><h3>사진 전송 기록</h3></div><table class="tbl"><thead><tr><th>받은 시각</th><th>고객</th><th>보낸 기기</th><th>내용</th><th>상태</th></tr></thead><tbody>' +
      log.map(function (r) { return '<tr><td class="mono">' + r[0] + '</td><td><b>' + r[1] + '</b></td><td>' + r[2] + '</td><td>' + r[3] + '</td><td>' + r[4] + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<p class="note">기기·전송 기록은 시연용 샘플입니다.</p></div></div></section>';
  }

  /* ---------------- 화면: 휴대폰 촬영 ---------------- */
  function viewCapture() {
    return '<section data-screen="capture"><div class="cols"><div class="photo-col" data-ref="photo-col">' +
      '<div class="phone" aria-label="휴대폰 촬영 화면 모형"><div class="phone__scr" data-ref="face-photo"><img src="' + IMG + 'cust-01-before.webp" alt="촬영 중인 고객 정면(AI 생성 샘플)">' +
      '<svg viewBox="0 0 100 216" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%" aria-hidden="true"><ellipse cx="50" cy="80" rx="27" ry="40" fill="none" stroke="#fff" stroke-width="0.9" stroke-dasharray="3 2"/><line x1="14" x2="86" y1="72" y2="72" stroke="#7CE0A6" stroke-width="0.6"/><line x1="50" x2="50" y1="36" y2="124" stroke="#fff" stroke-width="0.4" stroke-dasharray="2 2"/></svg>' +
      '<div class="phone__bar">정면을 봐 주세요<br><span style="font-weight:400;font-size:12px">이마와 눈썹이 보이게 머리를 넘겨 주세요</span></div>' +
      '<div class="phone__lvl"><span>수평 0.4° · 좋음</span></div><div class="phone__bot"><span class="phone__shutter"></span></div></div></div>' +
      '<div class="under"><button type="button" class="btn-primary" data-ref="primary-btn" data-action="send-sample">이 사진 보내기(샘플)</button><div class="status-line"><span class="info">보내면 원장 태블릿 홈에 ‘새 사진 도착’이 뜹니다</span></div></div></div>' +
      '<div class="result-col" data-ref="result-col"><h1 class="screen-h" data-ref="screen-title">휴대폰으로 촬영하기</h1>' +
      '<p style="margin:4px 8px 12px;font-size:16px">매장 휴대폰으로 고객 정면을 찍어 태블릿으로 보냅니다. 앱 설치 없이 휴대폰 브라우저에서 엽니다(제안 방식 — 협의 후 확정).</p>' +
      '<div class="attrs">' +
      attrRow('link', '연결', [['QR 또는 연결 코드', '태블릿 홈의 QR을 휴대폰 카메라로 찍거나 코드 6자리를 입력'], ['연결 상태', '<span class="st-dot" style="color:#1E7F4F">연결됨</span> 같은 매장 Wi-Fi(샘플)']]) +
      attrRow('cam', '촬영', [['정면 가이드', '얼굴 타원 안에 얼굴을 맞추고 수평 표시가 초록이면 촬영'], ['촬영 조건', '그림자 없는 정면 조명 · 이마·눈썹 노출 · 무표정']]) +
      attrRow('send', '전송', [['보내기', '촬영 직후 [이 사진 보내기] → 태블릿에 바로 표시'], ['보관', '고객 기록에 연결 · 보관 기간은 발주처 정책(협의)']]) +
      '</div><div class="steps-qr">' + qrSvg() + '<div><p class="attr__n">태블릿 연결 코드</p><div class="code">482 913</div><p class="note" style="margin:4px 0 0">결 브로우 스튜디오 · 원장 태블릿 1대 연결됨</p></div></div></div></div></section>';
  }

  /* ---------------- 화면: 얼굴 분석 ---------------- */
  var A = { mode: '2d', angle: '0', tab: 'ratio', marks: true, cust: 'c1' };
  function analysisImg() {
    if (A.mode === '3d') return A.angle === '-45' ? 'cust-01-right45' : A.angle === '45' ? 'cust-01-left45' : 'cust-01-before'; // 파일 방향 확인: left45 파일=화면 오른쪽을 봄 → +45°
    return CUSTOMERS[A.cust].img;
  }
  function viewAnalysis() {
    var s = S();
    var is3d = A.mode === '3d', isKim = A.cust === 'c1' || is3d;
    var showMarks = !is3d && A.marks && A.cust === 'c1';
    var photo = '<div class="photo" data-ref="face-photo"><div class="face-layer"><img class="face" src="' + IMG + analysisImg() + '.webp" alt="' + (isKim ? '김지우' : CUSTOMERS[A.cust].name) + ' 고객 ' + (is3d ? (A.angle === '0' ? '정면' : A.angle + '도') : '정면') + ' 사진(AI 생성 샘플)">' + (showMarks ? marksSvg() : '') + '</div>' +
      '<div class="photo__tl">' + seg([{ label: '2D 정면', pressed: !is3d, attrs: 'data-action="view-2d"' }, { label: '3D 미리보기', pressed: is3d, attrs: 'data-action="view-3d"' }]) + '</div>' +
      (!is3d && A.cust === 'c1' ? '<div class="photo__tr"><button type="button" class="toggle" data-action="toggle-marks" aria-pressed="' + A.marks + '">기준점</button></div>' : '') +
      '<div class="photo__bl">' + (is3d ? seg([{ label: '−45°', pressed: A.angle === '-45', attrs: 'data-angle="-45" aria-label="왼쪽으로 45도"' }, { label: '정면', pressed: A.angle === '0', attrs: 'data-angle="0" aria-label="정면"' }, { label: '+45°', pressed: A.angle === '45', attrs: 'data-angle="45" aria-label="오른쪽으로 45도"' }]) + '<span class="tag-chip">3D 미리보기(예시)</span>'
        : '<span class="tag-chip">' + (A.cust === 'c1' ? '2D 정면 · 기준점 11개' : CUSTOMERS[A.cust].name + ' · 사진만 교체(샘플)') + '</span>') + '</div></div>';
    var tabs = '<div class="tabs" role="tablist" aria-label="분석 결과">' + tabBtn('ratio', '얼굴 비율', A.tab === 'ratio', 'data-atab') + tabBtn('points', '눈썹 기준점', A.tab === 'points', 'data-atab') + tabBtn('tone', '피부 톤', A.tab === 'tone', 'data-atab') + '</div>';
    var table;
    if (A.tab === 'ratio') {
      table = attrRow('face', '얼굴', [['얼굴형', '계란형'], ['상안부 : 중안부 : 하안부', '1 : 1.00 : 1.03 (균형)'], ['얼굴 가로 : 세로', '1 : 1.36'], ['좌우 대칭', '98.2% (샘플)']]) +
        attrRow('eye', '눈', [['눈 사이 / 눈 폭', '1.04 (표준 1.0)'], ['눈꼬리 기울기', '+4° (살짝 올라감)']]) +
        attrRow('brow', '눈썹', [['현재 눈썹', '옅고 듬성함 · 좌우 높이 차 0.6mm'], ['눈썹 산 권장 위치', '눈동자 바깥 끝 수직선 + 2mm']]) +
        attrRow('lip', '입', [['입 폭 / 코 폭', '1.52'], ['입꼬리 각도', '+2° (평행)']]);
    } else if (A.tab === 'points') {
      table = attrRow('brow', '눈썹 머리', [['위치', '콧볼 바깥 수직선 위'], ['높이', '눈 안쪽 위 12mm']]) +
        attrRow('brow', '눈썹 산', [['위치', '눈동자 바깥 끝 수직선 + 2mm'], ['높이', '눈 위 18mm']]) +
        attrRow('brow', '눈썹 꼬리', [['위치', '콧볼–눈꼬리 연장선 끝'], ['높이', '머리보다 1mm 위']]) +
        attrRow('face', '추천', [['어울리는 모양', '소프트 아치 · 내추럴'], ['피할 모양', '각진 (얼굴형 대비 강함)']]);
    } else {
      table = attrRow('skin', '피부', [['피부 톤', '<span class="chip-color" style="background:#EBCDB8"></span>밝은 웜 (21호)'], ['언더톤', '웜 · 노란 기']]) +
        attrRow('brow', '눈썹 색', [['현재 눈썹 색', '<span class="chip-color" style="background:#8C6A55"></span>라이트 브라운'], ['추천 색', '<span class="chip-color" style="background:#7A5238"></span>소프트 브라운 · <span class="chip-color" style="background:#6E6258"></span>애시 브라운']]) +
        attrRow('lip', '입술 색', [['현재 입술 색', '<span class="chip-color" style="background:#D89A98"></span>누드 핑크'], ['추천 색', '<span class="chip-color" style="background:#E8606A"></span>코랄 핑크 · <span class="chip-color" style="background:#C8455F"></span>로즈']]);
    }
    return '<section data-screen="analysis"><div class="cols"><div class="photo-col" data-ref="photo-col">' + photo +
      '<div class="under"><button type="button" class="btn-primary" data-ref="primary-btn" data-action="go-brow">눈썹 디자인 시작</button></div>' +
      '<p class="thumbs-h">최근 고객</p>' + thumbs(A.cust, 'pick-cust') +
      '<div class="under" style="margin-top:20px"><button type="button" class="btn-line" data-action="re-receive">사진 다시 받기</button></div></div>' +
      '<div class="result-col" data-ref="result-col"><div class="banner banner--r"><img class="bg" src="' + IMG + 'banner-analysis-bg.webp" alt=""><div class="banner__txt"><h1 class="banner__title" data-ref="screen-title">얼굴 비율 분석</h1>' +
      '<p class="banner__desc">김지우 고객 · 정면 사진 <b>2026.12.06 ' + esc(s.at) + '</b> 수신 · 900×1200 · 기준점 11개 검출. 2D 정면과 3D(좌우 45°) 미리보기를 바꿔 볼 수 있습니다.</p></div></div>' +
      '<h2 class="result-title" data-ref="result-title">분석 결과</h2>' + tabs + '<div class="attrs" role="tabpanel">' + table + '</div>' +
      '<p class="note">값은 시연용 <b>샘플 값</b>입니다. 실제 랜드마크 정확도·mm 환산은 별도 검증 범위입니다.</p></div></div></section>';
  }

  /* ---------------- 화면: 눈썹 디자인(대표) ---------------- */
  function browOverlay() {
    return '<div class="overlay" id="browOverlay"><div class="brow l" id="browL"><img alt="" src=""></div><div class="brow r" id="browR"><img alt="" src=""></div></div>';
  }
  function applyBrow(b) {
    var ov = document.getElementById('browOverlay'); if (!ov) return;
    var sh = anyShape(b.shape) || anyShape('natural');
    var col = COLORS[b.color];
    ov.hidden = b.view === 'before' || !col.hex;
    if (col.hex) {
      var r = parseInt(col.hex.slice(1, 3), 16) / 255, g = parseInt(col.hex.slice(3, 5), 16) / 255, bl = parseInt(col.hex.slice(5, 7), 16) / 255;
      var m = document.getElementById('browMatrix');
      if (m) m.setAttribute('values', '0 0 0 0 ' + r.toFixed(3) + '  0 0 0 0 ' + g.toFixed(3) + '  0 0 0 0 ' + bl.toFixed(3) + '  -0.6 -0.6 -0.6 0 1.66');
    }
    var a = b.adjust;
    var gap = (a.gap - 50) / 50 * 2.2, dy = -(a.height - 50) / 50 * 1.8;
    var sy = (0.78 + a.arch / 100 * 0.5) * (a.thickness < 50 ? 1 + (a.thickness - 50) / 50 * 0.18 : 1);
    var thick = a.thickness > 50 ? (a.thickness - 50) / 50 * 1.3 : 0;
    var blur = (100 - a.definition) / 100 * 1.1 + (b.texture === 'powder' ? 0.45 : 0);
    var op = (0.3 + a.density / 100 * 0.65) * (b.texture === 'powder' ? 0.85 : 1);
    var shadow = col.hex ? col.hex : '#5A3A28';
    var filt = 'url(#browTint) blur(' + blur.toFixed(2) + 'px)' + (thick ? ' drop-shadow(0 ' + thick.toFixed(2) + 'px 0 ' + shadow + '99) drop-shadow(0 -' + thick.toFixed(2) + 'px 0 ' + shadow + '66)' : '');
    [['browL', 38 - gap, -1], ['browR', 63.5 + gap, 1]].forEach(function (d) {
      var el = document.getElementById(d[0]); if (!el) return;
      var img = el.querySelector('img');
      var src = IMG + sh.img + '.webp'; if (img.getAttribute('src') !== src) img.setAttribute('src', src);
      el.style.left = (d[1] - 16.5) + '%';
      el.style.top = (35.5 + dy - 7.4) + '%';
      el.style.transform = 'scaleY(' + sy.toFixed(3) + ')';
      el.style.transformOrigin = '50% 45%';
      el.style.opacity = op.toFixed(2);
      el.style.mixBlendMode = 'multiply';
      img.style.filter = filt;
    });
  }
  function browStatus(b) {
    if (b.savedId) return '<span class="ok" data-state="saved">' + I.ok + '저장됨 · 고객 기록에 추가</span>';
    if (b.reopened) return '<span class="info">' + I.info + ' 기록에서 다시 연 상담안 · ' + esc(b.reopened) + '</span>';
    return '<span class="info">저장하면 고객 기록 맨 위에 남습니다</span>';
  }
  function viewBrow() {
    var s = S(), b = s.brow;
    var shapes = allShapes();
    var cur = anyShape(b.shape) || shapes[0];
    var col = COLORS[b.color];
    var tiles = shapes.map(function (sh) {
      var st = sh.style, xf = st ? ' style="transform:scaleY(' + (0.8 + st.arch / 250).toFixed(2) + ') scaleX(' + (0.94 + st.thickness / 600).toFixed(2) + ')"' : '';
      return '<button type="button" class="tile" data-ref="shape-tile" data-shape="' + sh.id + '" aria-pressed="' + (sh.id === b.shape) + '" aria-label="' + esc(sh.name) + (sh.mine ? ' (내 스타일)' : '') + '" title="' + esc(sh.name) + '"><img src="' + IMG + sh.img + '.webp" alt=""' + xf + '>' + (sh.mine ? '<span class="mine"></span>' : '') + '<span class="ckb">' + I.check + '</span></button>';
    }).join('');
    var sw = COLORS.map(function (c, i) {
      return '<button type="button" class="swatch' + (c.hex ? '' : ' none') + '" data-ref="swatch" data-color="' + i + '" aria-pressed="' + (i === b.color) + '" aria-label="' + c.name + '" title="' + c.name + '"' + (c.hex ? ' style="--sw:' + c.hex + '"' : '') + '><span class="ck">' + (c.hex ? I.check : I.checkDark) + '</span></button>';
    }).join('');
    var tex = TEXTURES.map(function (t) { return '<button type="button" class="chip-btn" data-texture="' + t.id + '" aria-pressed="' + (t.id === b.texture) + '"><span class="chip" data-ref="chip">' + t.name + '</span></button>'; }).join('');
    var sl = ADJ.map(function (d) {
      var v = b.adjust[d.id];
      return '<div class="slider"><label for="adj-' + d.id + '">' + d.name + ' <output id="out-' + d.id + '" for="adj-' + d.id + '">' + v + '</output></label><input id="adj-' + d.id + '" type="range" min="0" max="100" step="1" value="' + v + '" data-adjust="' + d.id + '" style="--p:' + v + '%"><div class="ends" aria-hidden="true"><span>' + d.ends[0] + '</span><span>' + d.ends[1] + '</span></div></div>';
    }).join('');
    var label = b.view === 'before' || !col.hex ? '비포 · 원래 눈썹' : '애프터 · ' + cur.name + ' · ' + col.name;
    return '<section data-screen="brow">' +
      '<div class="banner" data-ref="banner"><img class="bg" src="' + IMG + 'banner-brow.webp" alt=""><div class="banner__txt"><h1 class="banner__title" data-ref="screen-title"><span data-ref="banner-title">눈썹 1차 상담 · 김지우 고객</span></h1>' +
      '<p class="banner__desc"><b>얼굴형 계란형</b> · 추천 소프트 아치·내추럴</p><a class="banner__link" href="#/records">고객 기록 보기</a></div></div>' +
      '<div class="cols"><div class="photo-col" data-ref="photo-col"><div class="photo" data-ref="face-photo"><div class="face-layer"><img class="face" src="' + IMG + 'cust-01-before.webp" alt="김지우 고객 정면 사진(AI 생성 샘플)">' + browOverlay() + '</div>' +
      '<div class="photo__tl">' + seg([{ label: '비포', pressed: b.view === 'before', attrs: 'data-action="toggle-before"' }, { label: '애프터', pressed: b.view !== 'before', attrs: 'data-action="toggle-after"' }]) + '</div>' +
      '<div class="photo__bl"><span class="tag-chip" id="browTag">' + esc(label) + '</span></div></div>' +
      '</div>' +
      '<div class="result-col" data-ref="result-col">' +
      '<div class="save-row"><div class="status-line" id="browStatus" aria-live="polite">' + browStatus(b) + '</div><button type="button" class="btn-primary" data-ref="primary-btn" data-action="save-consult">상담안 저장</button></div>' +
      '<div class="panel-h"><h3>모양 <small id="shapeName">' + esc(cur.name) + '</small></h3><a class="side-link" href="#/analysis">얼굴 분석 보기 ' + I.ext + '</a></div>' +
      '<div class="tiles" role="group" aria-label="눈썹 모양">' + tiles + '</div><p class="tiles-legend"><i></i>표시는 내 스타일 — ‘내 스타일’ 메뉴에서 추가·수정</p>' +
      '<div class="panel-h"><h3>색 <small id="colorName">' + esc(col.name) + '</small></h3></div><div class="swatches" role="group" aria-label="눈썹 색">' + sw + '</div>' +
      '<div class="panel-h"><h3>질감</h3></div><div class="chips" role="group" aria-label="질감">' + tex + '</div>' +
      '<div class="panel-h"><h3>조정</h3></div><div class="sliders">' + sl + '</div>' +
      '</div></div></section>';
  }

  /* ---------------- 화면: 입술 디자인 ---------------- */
  function lipSvg(l) {
    var c = LIP_COLORS[l.color], t = LIP_TEX.filter(function (x) { return x.id === l.tex; })[0] || LIP_TEX[0];
    if (!c.hex || l.view === 'before') return '';
    var up = 'M41,61.6 C43.5,60.2 45.5,59.2 47.3,59.3 C48.5,59.4 49.3,59.9 50,59.9 C50.7,59.9 51.5,59.4 52.7,59.3 C54.5,59.2 56.5,60.2 59,61.6 C56,62.05 53,61.75 50,61.95 C47,61.75 44,62.05 41,61.6 Z';
    var lo = 'M41.3,61.85 C44,62.15 47,62.05 50,62.15 C53,62.05 56,62.15 58.7,61.85 C57,63.7 54,64.45 50,64.45 C46,64.45 43,63.7 41.3,61.85 Z';
    var g = t.gloss ? '<ellipse cx="50" cy="63.2" rx="3.4" ry="0.45" fill="#fff" opacity="' + t.gloss + '"/>' + (t.id === 'shimmer' || t.id === 'holo' || t.id === 'metallic' ? '<ellipse cx="46" cy="60.6" rx="1.2" ry="0.25" fill="#fff" opacity="' + (t.gloss * 0.8) + '"/><ellipse cx="54" cy="60.6" rx="1.2" ry="0.25" fill="' + (t.id === 'holo' ? '#C9E8FF' : '#fff') + '" opacity="' + (t.gloss * 0.8) + '"/>' : '') : '';
    return '<svg class="lip-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g style="mix-blend-mode:multiply" opacity="' + t.op + '" fill="' + c.hex + '"><path d="' + up + '"/><path d="' + lo + '"/></g>' + g + '</svg>';
  }
  function viewLip() {
    var s = S(), l = s.lip;
    var t = LIP_TEX.filter(function (x) { return x.id === l.tex; })[0] || LIP_TEX[0];
    var c = LIP_COLORS[l.color];
    var tex = LIP_TEX.map(function (x) { return '<button type="button" class="chip-btn" data-liptex="' + x.id + '" aria-pressed="' + (x.id === l.tex) + '"><span class="chip" data-ref="chip">' + x.name + '</span></button>'; }).join('');
    var sw = LIP_COLORS.map(function (x, i) { return '<button type="button" class="swatch' + (x.hex ? '' : ' none') + '" data-ref="swatch" data-lipcolor="' + i + '" aria-pressed="' + (i === l.color) + '" aria-label="' + x.name + '" title="' + x.name + '"' + (x.hex ? ' style="--sw:' + x.hex + '"' : '') + '><span class="ck">' + (x.hex ? I.check : I.checkDark) + '</span></button>'; }).join('');
    var modeNote = l.mode === 'one' ? '' : '<div class="notice">' + I.info + '<span><b>' + (l.mode === 'dual' ? '투톤' : '그라데이션') + '</b>은 2차 범위로 협의 후 구현합니다. 지금은 단색 미리보기로 보여 드립니다.</span></div>';
    var label = l.view === 'before' || !c.hex ? '비포 · 원래 입술' : '애프터 · ' + c.name + ' · ' + t.name;
    return '<section data-screen="lip"><h1 class="page-title" data-ref="screen-title">입술 2차 상담 · 김지우 고객</h1>' +
      '<div class="cols"><div class="photo-col" data-ref="photo-col"><div class="photo" data-ref="face-photo"><div class="face-layer"><img class="face" src="' + IMG + 'cust-01-before.webp" alt="김지우 고객 정면 사진(AI 생성 샘플)">' + lipSvg(l) + '</div>' +
      '<div class="photo__tl">' + seg([{ label: '비포', pressed: l.view === 'before', attrs: 'data-action="lip-before"' }, { label: '애프터', pressed: l.view !== 'before', attrs: 'data-action="lip-after"' }]) + '</div>' +
      '<div class="photo__bl"><span class="tag-chip">' + esc(label) + '</span></div></div>' +
      '<div class="under"><button type="button" class="btn-primary" data-ref="primary-btn" data-action="save-lip">입술 상담안 저장</button><div class="status-line" aria-live="polite">' + (l.savedId ? '<span class="ok" data-state="saved">' + I.ok + '저장됨 · 고객 기록에 추가</span>' : '<span class="info">2차 대상 · 같은 상담 화면 틀로 확장</span>') + '</div></div></div>' +
      '<div class="result-col" data-ref="result-col"><div class="tabs-row"><div class="tabs" role="tablist" aria-label="입술 표현">' + tabBtn('one', '단색', l.mode === 'one', 'data-lmode') + tabBtn('dual', '투톤', l.mode === 'dual', 'data-lmode') + tabBtn('ombre', '그라데이션', l.mode === 'ombre', 'data-lmode') + '</div>' +
      '<a class="side-link" href="#/analysis">얼굴 분석 보기 ' + I.ext + '</a></div>' + modeNote +
      '<div class="chips" style="margin-top:14px"><span class="inline-label">질감</span>' + tex + '</div>' +
      '<div class="panel-h"><h3>색 <small>' + esc(c.name) + '</small></h3></div><div class="swatches" role="group" aria-label="입술 색">' + sw + '</div>' +
      '<p class="note">입술 색 합성은 2차 범위입니다. 피부 톤 분석의 추천 색: 코랄 핑크 · 로즈.</p></div></div></section>';
  }

  /* ---------------- 화면: 시술 가이드 ---------------- */
  var guideTab = 'sym';
  var GUIDE = [
    null,
    { img: 'cust-01-mid1', at: '14:32', rows: [['머리', 12.1, 12.4], ['산', 18.2, 18.6], ['꼬리', 14.4, 15.2], ['길이', 47.3, 47.6]], tilt: [2.1, 3.4],
      L: { head: [45, 31.3], peak: [36, 30.0], tail: [27.5, 31.7] }, R: { head: [55, 31.2], peak: [64, 29.7], tail: [72.5, 30.7] } },
    { img: 'cust-01-mid2', at: '14:48', rows: [['머리', 12.3, 12.4], ['산', 18.5, 18.6], ['꼬리', 15.0, 15.2], ['길이', 47.5, 47.6]], tilt: [3.2, 3.4],
      L: { head: [45.5, 36.2], peak: [36, 34.6], tail: [26, 36.4] }, R: { head: [54.5, 36.2], peak: [64, 34.5], tail: [74, 36.2] } }
  ];
  function guideLines(g) {
    var s = '<svg class="marks" viewBox="0 0 100 133.33" aria-hidden="true"><line x1="50" x2="50" y1="' + (12 * Y) + '" y2="' + (80 * Y) + '" stroke="#fff" stroke-width="0.45"/>';
    ['head', 'peak', 'tail'].forEach(function (k) {
      var l = g.L[k], r = g.R[k];
      s += '<line x1="' + (l[0] - 5) + '" x2="' + (l[0] + 5) + '" y1="' + (l[1] * Y) + '" y2="' + (l[1] * Y) + '" stroke="#F23B77" stroke-width="0.55"/>';
      s += '<line x1="' + (r[0] - 5) + '" x2="' + (r[0] + 5) + '" y1="' + (r[1] * Y) + '" y2="' + (r[1] * Y) + '" stroke="#38D0E0" stroke-width="0.55" stroke-dasharray="1.2 0.8"/>';
      s += '<circle cx="' + l[0] + '" cy="' + (l[1] * Y) + '" r="0.9" fill="#F23B77" stroke="#fff" stroke-width="0.3"/><rect x="' + (r[0] - 0.85) + '" y="' + (r[1] * Y - 0.85) + '" width="1.7" height="1.7" fill="#38D0E0" stroke="#fff" stroke-width="0.3"/>';
    });
    var hy = g.R.tail[1] * Y;
    s += '<line x1="18" x2="82" y1="' + hy + '" y2="' + hy + '" stroke="#fff" stroke-width="0.25" stroke-dasharray="0.6 0.9"/>';
    return s + '</svg>';
  }
  function viewGuide() {
    var s = S(), st = s.guide || 0, g = GUIDE[st], lines = s.guideLines !== false;
    var wait = '<div class="guide-wait"><svg viewBox="0 0 200 250" aria-hidden="true"><ellipse cx="100" cy="118" rx="62" ry="84" fill="#fff" stroke="#9AA0A6" stroke-width="1.5"/><line x1="100" y1="20" x2="100" y2="225" stroke="#F23B77" stroke-width="1.2"/>' +
      '<path d="M52 92 q22 -14 40 -2" fill="none" stroke="#5A3A28" stroke-width="5" stroke-linecap="round"/><path d="M108 90 q18 -12 40 2" fill="none" stroke="#5A3A28" stroke-width="5" stroke-linecap="round"/>' +
      '<line x1="40" y1="84" x2="160" y2="84" stroke="#38A3B0" stroke-width="1" stroke-dasharray="4 3"/><line x1="40" y1="94" x2="160" y2="94" stroke="#38A3B0" stroke-width="1" stroke-dasharray="4 3"/>' +
      '<ellipse cx="74" cy="108" rx="10" ry="4" fill="none" stroke="#9AA0A6"/><ellipse cx="126" cy="108" rx="10" ry="4" fill="none" stroke="#9AA0A6"/><path d="M92 160 q8 6 16 0" fill="none" stroke="#9AA0A6" stroke-width="1.5"/></svg>' +
      '<p class="guide-wait__t">시술 중 사진 대기</p><p class="guide-wait__d">휴대폰으로 시술 중 정면을 찍어 보내면<br>중심선과 눈썹 높이 기준선이 그려집니다</p></div>';
    var photo = '<div class="photo" data-ref="guide-photo">' + (g ? '<div class="face-layer"><img class="face" src="' + IMG + g.img + '.webp" alt="시술 중 ' + st + '번째 사진(AI 생성 샘플)">' + (lines ? guideLines(g) : '') + '</div>' : wait) +
      '<div class="photo__bl"><span class="tag-chip">' + (g ? st + '번째 중간 사진 · ' + g.at + ' 수신' : '기준 상담안 · ' + esc((anyShape(s.brow.shape) || SHAPES[0]).name)) + '</span>' + (g && lines ? '<span class="tag-chip">— 고객 오른쪽 · - - 왼쪽</span>' : '') + '</div></div>';
    var btn = st === 0 ? '중간 사진 받기' : st === 1 ? '두 번째 사진 받기' : '처음부터 다시';
    var table, advice;
    if (!g) {
      table = '<div class="empty" style="margin-top:12px">중간 사진을 받으면 좌우 눈썹의 머리·산·꼬리 높이를 비교합니다<br>기준 상담안: <b style="color:#212529">' + esc((anyShape(s.brow.shape) || SHAPES[0]).name) + ' · ' + esc(COLORS[s.brow.color].name) + '</b></div>';
      advice = '';
    } else if (guideTab === 'sym') {
      table = g.rows.map(function (r) {
        var d = Math.abs(r[2] - r[1]), bad = d >= 0.5;
        return '<div class="attr-row"><div class="attr-h" data-ref="attr-header">' + I.brow + '<span>' + r[0] + '</span></div><div class="attr-t" style="grid-template-columns:repeat(3,minmax(0,1fr))">' +
          '<div class="attr"><p class="attr__n">고객 오른쪽</p><p class="attr__v mono">' + r[1].toFixed(1) + 'mm</p></div><div class="attr"><p class="attr__n">고객 왼쪽</p><p class="attr__v mono">' + r[2].toFixed(1) + 'mm</p></div>' +
          '<div class="attr"><p class="attr__n">차이</p><p class="attr__v mono" style="color:' + (bad ? '#B54708' : '#1E7F4F') + ';font-weight:700">' + (bad ? I.tri.replace('<svg', '<svg style="width:12px;height:12px"') : I.checkDark.replace('<svg', '<svg style="width:14px;height:14px"')) + d.toFixed(1) + 'mm ' + (bad ? '조정' : '양호') + '</p></div></div></div>';
      }).join('');
    } else {
      table = '<div class="attr-row"><div class="attr-h" data-ref="attr-header">' + I.brow + '<span>기울기</span></div><div class="attr-t" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div class="attr"><p class="attr__n">고객 오른쪽</p><p class="attr__v mono">+' + g.tilt[0].toFixed(1) + '°</p></div><div class="attr"><p class="attr__n">고객 왼쪽</p><p class="attr__v mono">+' + g.tilt[1].toFixed(1) + '°</p></div><div class="attr"><p class="attr__n">차이</p><p class="attr__v mono">' + Math.abs(g.tilt[1] - g.tilt[0]).toFixed(1) + '°</p></div></div></div>' +
        '<div class="attr-row"><div class="attr-h" data-ref="attr-header">' + I.face + '<span>수평 기준</span></div><div class="attr-t"><div class="attr"><p class="attr__n">눈 안쪽 연결선</p><p class="attr__v">' + (st === 1 ? '1.8° 기울어짐 — 보정 후 계산' : '0.3° · 정상') + '</p></div><div class="attr"><p class="attr__n">중심선</p><p class="attr__v">콧대 중앙 · 미간 중앙 일치</p></div></div></div>';
    }
    if (g) {
      advice = st === 1 ? '<div class="notice warn">' + I.warn + '<span><b>오른쪽 꼬리 0.8mm 올리기</b> · 산은 0.4mm 차이로 허용 범위. 얼굴이 1.8° 기울어져 보정 후 계산했습니다 — 정확도를 높이려면 다시 촬영하세요.</span></div>'
        : '<div class="notice ok">' + I.ok + '<span><b>대칭 양호</b> · 모든 차이 0.2mm 이하. 마무리 단계로 진행하세요.</span></div>';
    }
    return '<section data-screen="guide"><div class="cols"><div class="photo-col" data-ref="photo-col">' + photo +
      '<div class="under"><button type="button" class="btn-primary" data-ref="primary-btn" data-action="receive-midphoto" style="min-width:230px">' + btn + '</button><div class="status-line"><span class="info">' + (st === 0 ? '시술 중 휴대폰으로 찍은 사진(샘플)' : '샘플 사진 ' + st + ' / 2') + '</span></div>' +
      '<button type="button" class="btn-line" data-action="toggle-lines" aria-pressed="' + (!lines) + '"' + (g ? '' : ' disabled') + '>' + (lines ? '기준선 숨기기' : '기준선 보이기') + '</button></div></div>' +
      '<div class="result-col" data-ref="result-col"><h1 class="screen-h" data-ref="screen-title">좌우 대칭 가이드</h1>' +
      '<p style="margin:4px 8px 10px;font-size:16px">세로 중심선과 눈썹 머리·산·꼬리의 수평선으로 좌우 높이 차이를 계산합니다. <span class="help">차이 0.5mm 이상이면 조정 안내</span></p>' +
      '<div class="tabs" role="tablist">' + tabBtn('sym', '대칭', guideTab === 'sym', 'data-gtab') + tabBtn('lvl', '높낮이', guideTab === 'lvl', 'data-gtab') + '</div>' +
      '<div class="attrs" data-ref="guide-diff">' + table + '</div>' + advice +
      '<p class="note">수치는 시연용 <b>샘플 값</b>(사진 2장 고정)입니다. 실제 계산·mm 보정은 별도 검증 범위입니다.</p></div></div></section>';
  }

  /* ---------------- 화면: 내 스타일 ---------------- */
  var editor = null; // { id|null, name, base, arch, thickness, dirty, error }
  var lastAdded = null;
  function viewStyles() {
    var list = styles();
    var cards = list.length ? '<div class="cards">' + list.map(function (st) {
      var b = shapeById(st.base) || SHAPES[0];
      return '<article class="card' + (st.id === lastAdded ? ' is-new' : '') + (editor && editor.id === st.id ? ' is-editing' : '') + '" data-style="' + st.id + '"><div class="card__img"><img src="' + IMG + b.img + '.webp" alt="" style="transform:scaleY(' + (0.8 + st.arch / 250).toFixed(2) + ')"></div>' +
        '<div class="card__body"><h3>' + esc(st.name) + (st.id === lastAdded ? ' <span class="badge new">새로 추가</span>' : '') + '</h3><p>기본 모양 ' + b.name + ' · 아치 ' + st.arch + ' · 두께 ' + st.thickness + '</p><p>상담에 쓴 횟수 ' + st.uses + '회</p></div>' +
        '<div class="card__act"><button type="button" class="btn-sm" data-action="edit-style" data-id="' + st.id + '">수정</button><button type="button" class="btn-sm danger" data-action="ask-delete-style" data-id="' + st.id + '">삭제</button></div></article>';
    }).join('') + '</div>' : '<div class="empty">첫 스타일을 만들어 보세요<br><button type="button" class="btn-sm pink" data-action="new-style">새 스타일</button></div>';
    var side;
    if (editor) {
      var eb = shapeById(editor.base) || SHAPES[0];
      side = '<form class="editor" id="styleForm" novalidate><h2>' + (editor.id ? '스타일 수정' : '새 스타일') + '</h2>' +
        '<div class="preview"><img src="' + IMG + eb.img + '.webp" alt="" id="stPrev" style="transform:scaleY(' + (0.8 + editor.arch / 250).toFixed(2) + ')"></div>' +
        '<div class="field"><label for="style-name">스타일 이름</label><input class="input" id="style-name" maxlength="20" autocomplete="off" value="' + esc(editor.name) + '" placeholder="예: 서진 소프트 결" aria-describedby="style-name-err"' + (editor.error ? ' aria-invalid="true"' : '') + '><div class="err" id="style-name-err" aria-live="polite">' + (editor.error ? I.err + esc(editor.error) : '') + '</div></div>' +
        '<div class="field"><span class="lbl">기본 모양 <small class="help">' + eb.name + '</small></span><div class="tiles" role="group" aria-label="기본 모양">' + SHAPES.map(function (sh) {
          return '<button type="button" class="tile" data-action="pick-base" data-base="' + sh.id + '" aria-pressed="' + (sh.id === editor.base) + '" aria-label="' + sh.name + '" title="' + sh.name + '"><img src="' + IMG + sh.img + '.webp" alt=""><span class="ckb">' + I.check + '</span></button>';
        }).join('') + '</div></div>' +
        ['arch', 'thickness'].map(function (k) { var nm = k === 'arch' ? '아치' : '두께'; return '<div class="field slider"><label for="ed-' + k + '">' + nm + ' <output id="edo-' + k + '">' + editor[k] + '</output></label><input id="ed-' + k + '" type="range" min="0" max="100" value="' + editor[k] + '" data-edit="' + k + '" style="--p:' + editor[k] + '%"></div>'; }).join('') +
        '<div class="acts"><button type="submit" class="btn-primary" data-action="save-style">저장</button><button type="button" class="btn-sm" data-action="cancel-style">취소</button>' + (editor.id ? '<button type="button" class="btn-sm danger" data-action="ask-delete-style" data-id="' + editor.id + '">삭제</button>' : '') + '</div></form>';
    } else {
      side = '<div class="editor"><h2>내 스타일 안내</h2><div class="help"><ul><li>여기서 만든 스타일은 <b style="color:#212529">눈썹 디자인</b> 모양 타일 끝에 나타납니다.</li><li>기본 모양 7가지 중 하나를 고르고 아치·두께를 정합니다.</li><li>상담안을 저장하면 쓴 횟수가 올라갑니다.</li></ul><p style="margin:12px 0 0">지금 스타일 ' + list.length + '개 · 원장 1명(한서진) 계정</p></div>' +
        '<div class="acts" style="margin-top:14px"><a class="btn-sm" href="#/brow">눈썹 디자인에서 보기</a></div></div>';
    }
    return '<section data-screen="styles"><div class="styles-top"><h1 class="page-title" data-ref="screen-title">내 디자인 스타일</h1><button type="button" class="btn-primary" data-action="new-style">새 스타일</button></div>' +
      '<div class="styles-grid"><div>' + cards + '</div><div>' + side + '</div></div></section>';
  }

  /* ---------------- 화면: 고객 기록 ---------------- */
  var recTab = 'all', recQuery = '';
  function recRows() {
    var q = recQuery.trim();
    return records().filter(function (r) {
      if (recTab !== 'all' && r.type !== recTab) return false;
      if (q && CUSTOMERS[r.cust].name.indexOf(q) < 0) return false;
      return true;
    });
  }
  function recTable() {
    var rows = recRows();
    if (!rows.length) return '<div class="empty" style="margin-top:12px">' + (recQuery ? '‘' + esc(recQuery) + '’ 고객 기록이 없습니다' : recTab === 'brow' ? '아직 저장한 눈썹 상담안이 없습니다' : '아직 저장한 입술 상담안이 없습니다') + '<br><a class="btn-sm" href="#/' + (recTab === 'lip' ? 'lip' : 'brow') + '">' + (recTab === 'lip' ? '입술 디자인으로' : '눈썹 디자인으로') + '</a></div>';
    return '<table class="tbl"><thead><tr><th>날짜</th><th>고객</th><th>시술</th><th>모양 · 색</th><th>질감</th><th>담당</th><th><span class="sr-only">동작</span></th></tr></thead><tbody>' + rows.map(function (r) {
      var c = CUSTOMERS[r.cust], what, tex;
      if (r.type === 'brow') { var sh = anyShape(r.shape); what = (sh ? sh.name : r.shapeName || r.shape) + ' · ' + COLORS[r.color].name; tex = (TEXTURES.filter(function (t) { return t.id === r.texture; })[0] || TEXTURES[0]).name; }
      else { what = '입술 · ' + LIP_COLORS[r.lipColor].name; tex = (LIP_TEX.filter(function (t) { return t.id === r.lipTex; })[0] || LIP_TEX[0]).name; }
      return '<tr data-record="' + r.id + '" data-shape="' + (r.type === 'brow' ? r.shape : 'lip') + '"' + (r.isNew ? ' class="is-new"' : '') + '><td class="mono">' + esc(r.date) + (r.isNew ? '<br><span class="badge new">새로 저장</span>' : '') + '</td>' +
        '<td><div class="cust"><img src="' + IMG + c.img + '.webp" alt=""><div><b>' + c.name + '</b><span>' + c.note + '</span></div></div></td><td>' + (r.type === 'brow' ? '눈썹' : '입술') + '</td><td>' + esc(what) + '</td><td>' + tex + '</td><td>한서진</td>' +
        '<td><button type="button" class="btn-sm" data-action="open-record" data-id="' + r.id + '">다시 열기</button></td></tr>';
    }).join('') + '</tbody></table>';
  }
  function viewRecords() {
    return '<section data-screen="records"><h1 class="page-title" data-ref="screen-title">고객 기록</h1>' +
      '<div class="rec-tools"><div class="tabs" role="tablist" aria-label="시술 구분">' + tabBtn('all', '전체', recTab === 'all', 'data-rtab') + tabBtn('brow', '눈썹', recTab === 'brow', 'data-rtab') + tabBtn('lip', '입술', recTab === 'lip', 'data-rtab') + '</div>' +
      '<div class="search">' + I.search + '<label class="sr-only" for="rec-search">고객 이름 검색</label><input class="input" id="rec-search" type="search" placeholder="고객 이름 검색" value="' + esc(recQuery) + '" autocomplete="off"></div></div>' +
      '<div id="recTable">' + recTable() + '</div><p class="note">‘다시 열기’를 누르면 저장할 때의 모양·색·조정 값으로 상담 화면이 열립니다. 샘플 기록 7건 포함.</p></section>';
  }

  /* ---------------- 화면: 로그인 ---------------- */
  var loginErr = '';
  function viewLogin() {
    return '<section data-screen="login"><div class="login"><img class="login__img" src="' + IMG + 'login-visual.webp" alt="눈썹 길이를 재는 원장의 손(AI 생성 이미지)">' +
      '<form class="login__form" id="loginForm" novalidate><div class="wm" aria-hidden="true">FACEGYEOL</div><h1 class="page-title" data-ref="screen-title">원장 로그인</h1><p class="sub">결 브로우 스튜디오 · 샘플 계정이 채워져 있습니다</p>' +
      '<div class="field"><label for="lg-id">아이디</label><input class="input" id="lg-id" value="seojin.han" autocomplete="username"></div>' +
      '<div class="field"><label for="lg-pw">비밀번호</label><input class="input" id="lg-pw" type="password" value="gyeol2026" autocomplete="current-password" aria-describedby="lg-err"' + (loginErr ? ' aria-invalid="true"' : '') + '><div class="err" id="lg-err" aria-live="polite">' + (loginErr ? I.err + esc(loginErr) : '') + '</div></div>' +
      '<button type="submit" class="btn-primary" data-action="login">로그인</button><p class="note" style="text-align:center;margin-top:14px">구독 계정 1개 = 원장 1명 · 실제 인증은 협의 후 구현</p></form></div></section>';
  }

  /* ---------------- 대화상자 ---------------- */
  function confirmDlg(o) {
    return new Promise(function (resolve) {
      var prev = document.activeElement;
      var back = document.createElement('div');
      back.className = 'dlg-back';
      back.innerHTML = '<div class="dlg" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t" aria-describedby="dlg-b"><h2 id="dlg-t">' + esc(o.title) + '</h2><p id="dlg-b">' + esc(o.body) + '</p><div class="acts">' +
        '<button type="button" class="btn-sm" data-dlg="no">' + esc(o.no) + '</button><button type="button" class="btn-sm ' + (o.danger ? 'danger' : 'pink') + '" data-dlg="yes">' + esc(o.yes) + '</button></div></div>';
      document.body.appendChild(back);
      var app = document.getElementById('app'); app.setAttribute('inert', '');
      var btns = back.querySelectorAll('button'); btns[0].focus();
      function done(v) { back.remove(); app.removeAttribute('inert'); document.removeEventListener('keydown', key, true); resolve(v); if (prev && prev.isConnected) prev.focus(); }
      function key(e) { if (e.key === 'Escape') { e.preventDefault(); done(false); } if (e.key === 'Tab') { var f = document.activeElement === btns[0] ? btns[1] : btns[0]; e.preventDefault(); f.focus(); } }
      document.addEventListener('keydown', key, true);
      back.addEventListener('click', function (e) { var b = e.target.closest('[data-dlg]'); if (b) done(b.getAttribute('data-dlg') === 'yes'); else if (e.target === back) done(false); });
    });
  }

  /* ---------------- 라우터 ---------------- */
  var VIEWS = { devices: viewDevices, home: viewHome, capture: viewCapture, analysis: viewAnalysis, brow: viewBrow, lip: viewLip, guide: viewGuide, styles: viewStyles, records: viewRecords, login: viewLogin };
  var current = null;
  function parse() { var h = (location.hash || '').replace(/^#\/?/, '').split('?')[0]; return h; }
  function focusKey(el) {
    if (!el || el === document.body) return null;
    var keys = ['data-action', 'data-shape', 'data-color', 'data-texture', 'data-adjust', 'data-angle', 'data-atab', 'data-htab', 'data-rtab', 'data-gtab', 'data-lmode', 'data-liptex', 'data-lipcolor', 'data-cust', 'data-base', 'data-id', 'data-edit', 'data-mode'];
    var sel = ''; keys.forEach(function (k) { if (el.hasAttribute(k)) sel += '[' + k + '="' + el.getAttribute(k) + '"]'; });
    if (el.id) sel = '#' + el.id;
    return sel || null;
  }
  function render(keepFocus) {
    var name = parse();
    if (!VIEWS[name]) { location.replace('#/home'); return; }
    if (!loggedIn() && name !== 'login') { lset(K.next, name); location.replace('#/login'); return; }
    if (loggedIn() && name === 'login') { location.replace('#/home'); return; }
    var fk = keepFocus ? focusKey(document.activeElement) : null;
    var changed = name !== current; current = name;
    var app = document.getElementById('app');
    app.innerHTML = VIEWS[name]();
    document.body.classList.toggle('is-login', name === 'login');
    document.getElementById('subnav').hidden = name === 'login';
    document.getElementById('pill').hidden = name === 'login';
    document.getElementById('acct').hidden = name === 'login';
    var s = S();
    document.querySelectorAll('#menu a').forEach(function (a) {
      var on = a.getAttribute('data-nav') === name;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      var dot = a.querySelector('.dot');
      var want = a.getAttribute('data-nav') === 'home' && s.photo === 'arrived';
      if (want && !dot) { var d = document.createElement('span'); d.className = 'dot'; d.setAttribute('aria-hidden', 'true'); a.appendChild(d); a.setAttribute('aria-label', '고객 상담 · 새 사진 도착'); }
      if (!want && dot) { dot.remove(); a.removeAttribute('aria-label'); }
    });
    document.querySelectorAll('#pill a').forEach(function (a) {
      var on = a.getAttribute('data-nav') === (name === 'devices' ? 'tablet' : name);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = (name === 'login' ? '원장 로그인' : (document.querySelector('[data-ref=screen-title]') || {}).textContent || '') + ' · 페이스결';
    if (name === 'brow') applyBrow(s.brow);
    if (changed) { window.scrollTo(0, 0); if (!keepFocus) app.focus({ preventScroll: true }); }
    if (fk) { var t = document.querySelector(fk); if (t) t.focus({ preventScroll: true }); }
  }
  function rerender() { render(true); }
  function go(name) { if (parse() === name) rerender(); else location.hash = '#/' + name; }

  /* ---------------- 동작 ---------------- */
  function updBrow(fn) { var s = S(); fn(s.brow); s.brow.savedId = null; saveS(s); rerender(); }
  var actions = {
    logout: function () { lset(K.auth, 'out'); loginErr = ''; location.hash = '#/login'; },
    'receive-sample': function () { var s = S(); s.photo = 'arrived'; s.at = nowTime(); s.justArrived = true; saveS(s); rerender(); },
    'send-sample': function () { var s = S(); s.photo = 'arrived'; s.at = nowTime(); s.justArrived = true; saveS(s); go('home'); },
    'open-analysis': function () { var s = S(); s.photo = 'opened'; saveS(s); A.mode = '2d'; A.cust = 'c1'; go('analysis'); },
    're-receive': function () { var s = S(); s.photo = 'waiting'; saveS(s); go('home'); },
    'home-cust': function (el) { go('records'); recQuery = CUSTOMERS[el.getAttribute('data-cust')].name; recTab = 'all'; rerender(); },
    'view-2d': function () { A.mode = '2d'; rerender(); },
    'view-3d': function () { A.mode = '3d'; A.angle = A.angle || '0'; rerender(); },
    'toggle-marks': function () { A.marks = !A.marks; rerender(); },
    'pick-cust': function (el) { A.cust = el.getAttribute('data-cust'); A.mode = '2d'; rerender(); },
    'go-brow': function () { go('brow'); },
    'dev-mode': function (el) { var s = S(); s.devMode = el.getAttribute('data-mode'); saveS(s); rerender(); },
    'new-code': function () { var s = S(); var n = String(100000 + Math.floor(Math.random() * 899999)); s.devCode = n.slice(0, 3) + ' ' + n.slice(3); saveS(s); rerender(); },
    'toggle-before': function () { var s = S(); s.brow.view = 'before'; saveS(s); rerender(); },
    'toggle-after': function () { var s = S(); s.brow.view = 'after'; saveS(s); rerender(); },
    'save-consult': function () {
      var s = S(), b = s.brow, list = records(), sh = anyShape(b.shape);
      var id = 'r' + Date.now();
      list.forEach(function (r) { r.isNew = false; });
      list.unshift({ id: id, date: nowStamp(), cust: 'c1', type: 'brow', shape: b.shape, shapeName: sh ? sh.name : b.shape, color: b.color, texture: b.texture, adjust: clone(b.adjust), isNew: true });
      saveRecords(list);
      if (sh && sh.mine) { var st = styles(); st.forEach(function (x) { if (x.id === sh.id) x.uses++; }); saveStyles(st); }
      b.savedId = id; b.reopened = null; saveS(s); rerender();
    },
    'lip-before': function () { var s = S(); s.lip.view = 'before'; saveS(s); rerender(); },
    'lip-after': function () { var s = S(); s.lip.view = 'after'; saveS(s); rerender(); },
    'save-lip': function () {
      var s = S(), l = s.lip, list = records(), id = 'r' + Date.now();
      list.forEach(function (r) { r.isNew = false; });
      list.unshift({ id: id, date: nowStamp(), cust: 'c1', type: 'lip', lipColor: l.color, lipTex: l.tex, isNew: true });
      saveRecords(list); l.savedId = id; saveS(s); rerender();
    },
    'receive-midphoto': function () { var s = S(); s.guide = ((s.guide || 0) + 1) % 3; s.guideLines = true; saveS(s); rerender(); },
    'toggle-lines': function () { var s = S(); s.guideLines = s.guideLines === false; saveS(s); rerender(); },
    'open-record': function (el) {
      var id = el.getAttribute('data-id'), r = records().filter(function (x) { return x.id === id; })[0]; if (!r) return;
      var s = S();
      if (r.type === 'brow') {
        var shape = anyShape(r.shape) ? r.shape : 'natural';
        s.brow = { shape: shape, color: r.color, texture: r.texture || 'matte', adjust: clone(r.adjust || DEFAULT_ADJ), view: 'after', savedId: null, reopened: r.date + ' · ' + CUSTOMERS[r.cust].name };
        saveS(s); go('brow');
      } else { s.lip = { color: r.lipColor, tex: r.lipTex, mode: 'one', view: 'after', savedId: null }; saveS(s); go('lip'); }
    },
    'new-style': function () { editor = { id: null, name: '', base: 'soft-arch', arch: 55, thickness: 50, dirty: false, error: '' }; go('styles'); rerender(); var i = document.getElementById('style-name'); if (i) i.focus(); },
    'edit-style': function (el) { var st = styles().filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (!st) return; editor = { id: st.id, name: st.name, base: st.base, arch: st.arch, thickness: st.thickness, dirty: false, error: '' }; rerender(); var i = document.getElementById('style-name'); if (i) i.focus(); },
    'pick-base': function (el) { editor.base = el.getAttribute('data-base'); editor.dirty = true; rerender(); },
    'save-style': function () {
      var nm = (document.getElementById('style-name') || {}).value || '';
      editor.name = nm; nm = nm.trim();
      if (!nm) { editor.error = '스타일 이름을 입력해 주세요'; rerender(); var i = document.getElementById('style-name'); if (i) i.focus(); return; }
      var list = styles();
      if (editor.id) { list.forEach(function (x) { if (x.id === editor.id) { x.name = nm; x.base = editor.base; x.arch = editor.arch; x.thickness = editor.thickness; } }); lastAdded = null; }
      else { var n = 0; list.forEach(function (x) { var k = parseInt(String(x.id).replace('my-', ''), 10); if (k > n) n = k; }); var id = 'my-' + (n + 1); list.push({ id: id, name: nm, base: editor.base, arch: editor.arch, thickness: editor.thickness, uses: 0 }); lastAdded = id; }
      saveStyles(list); editor = null; rerender();
    },
    'cancel-style': function () {
      if (!editor.dirty) { editor = null; rerender(); return; }
      confirmDlg({ title: '작성 중인 스타일을 버릴까요?', body: '저장하지 않은 이름·모양·조정 값이 사라집니다.', no: '계속 작성', yes: '버리기', danger: true }).then(function (ok) { if (ok) { editor = null; rerender(); } });
    },
    'ask-delete-style': function (el) {
      var id = el.getAttribute('data-id'), st = styles().filter(function (x) { return x.id === id; })[0]; if (!st) return;
      confirmDlg({ title: '‘' + st.name + '’ 스타일을 삭제할까요?', body: '눈썹 디자인의 모양 타일에서도 사라집니다. 이미 저장한 상담 기록은 그대로 남습니다.', no: '취소', yes: '삭제', danger: true }).then(function (ok) {
        if (!ok) return;
        saveStyles(styles().filter(function (x) { return x.id !== id; }));
        var s = S(); if (s.brow.shape === id) { s.brow.shape = 'natural'; saveS(s); }
        if (editor && editor.id === id) editor = null; if (lastAdded === id) lastAdded = null;
        rerender();
      });
    },
    login: function () {
      var idv = (document.getElementById('lg-id') || {}).value || '', pw = (document.getElementById('lg-pw') || {}).value || '';
      if (!idv.trim()) { loginErr = '아이디를 입력해 주세요'; rerender(); return; }
      if (!pw) { loginErr = '비밀번호를 입력해 주세요'; rerender(); var p = document.getElementById('lg-pw'); if (p) p.focus(); return; }
      loginErr = ''; lset(K.auth, 'in'); var nx = lget(K.next, 'home'); ldel(K.next); location.hash = '#/' + (VIEWS[nx] && nx !== 'login' ? nx : 'home');
    }
  };

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-action],[data-shape],[data-color],[data-texture],[data-angle],[data-atab],[data-htab],[data-rtab],[data-gtab],[data-lmode],[data-liptex],[data-lipcolor]');
    if (!t || !document.getElementById('app').contains(t) && !t.closest('header')) return;
    if (t.closest('tr[data-record]') && !t.hasAttribute('data-action')) return;
    var act = t.getAttribute('data-action');
    if (act && actions[act]) { if (t.type === 'submit') e.preventDefault(); actions[act](t, e); return; }
    if (t.hasAttribute('data-shape') && t.classList.contains('tile')) {
      var id = t.getAttribute('data-shape');
      updBrow(function (b) { b.shape = id; var sh = anyShape(id); if (sh && sh.style) { b.adjust.arch = sh.style.arch; b.adjust.thickness = sh.style.thickness; } if (!COLORS[b.color].hex) b.color = 2; b.view = 'after'; });
    } else if (t.hasAttribute('data-color')) { var c = +t.getAttribute('data-color'); updBrow(function (b) { b.color = c; if (c) b.view = 'after'; }); }
    else if (t.hasAttribute('data-texture')) { var tx = t.getAttribute('data-texture'); updBrow(function (b) { b.texture = tx; }); }
    else if (t.hasAttribute('data-angle')) { A.mode = '3d'; A.angle = t.getAttribute('data-angle'); rerender(); }
    else if (t.hasAttribute('data-atab')) { A.tab = t.getAttribute('data-atab'); rerender(); }
    else if (t.hasAttribute('data-htab')) { homeTab = t.getAttribute('data-htab'); rerender(); }
    else if (t.hasAttribute('data-rtab')) { recTab = t.getAttribute('data-rtab'); rerender(); }
    else if (t.hasAttribute('data-gtab')) { guideTab = t.getAttribute('data-gtab'); rerender(); }
    else if (t.hasAttribute('data-lmode')) { var s = S(); s.lip.mode = t.getAttribute('data-lmode'); saveS(s); rerender(); }
    else if (t.hasAttribute('data-liptex')) { var s2 = S(); s2.lip.tex = t.getAttribute('data-liptex'); s2.lip.savedId = null; s2.lip.view = 'after'; saveS(s2); rerender(); }
    else if (t.hasAttribute('data-lipcolor')) { var s3 = S(); s3.lip.color = +t.getAttribute('data-lipcolor'); s3.lip.savedId = null; if (s3.lip.color) s3.lip.view = 'after'; saveS(s3); rerender(); }
  });
  // 탭 목록: 방향키 이동
  document.addEventListener('keydown', function (e) {
    var t = e.target; if (!t.classList || !t.classList.contains('tab')) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var tabs = Array.prototype.slice.call(t.parentElement.querySelectorAll('.tab')), i = tabs.indexOf(t);
    var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; e.preventDefault(); n.click();
    var again = document.querySelector('.tab[aria-selected="true"]'); if (again) again.focus();
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-adjust')) {
      var k = t.getAttribute('data-adjust'), v = +t.value, s = S();
      s.brow.adjust[k] = v; var wasSaved = !!s.brow.savedId; s.brow.savedId = null; saveS(s);
      t.style.setProperty('--p', v + '%'); var o = document.getElementById('out-' + k); if (o) o.textContent = v;
      applyBrow(s.brow);
      if (wasSaved) { var st = document.getElementById('browStatus'); if (st) st.innerHTML = browStatus(s.brow); }
    } else if (t.hasAttribute('data-edit') && editor) {
      var ek = t.getAttribute('data-edit'); editor[ek] = +t.value; editor.dirty = true;
      t.style.setProperty('--p', t.value + '%'); var eo = document.getElementById('edo-' + ek); if (eo) eo.textContent = t.value;
      var pv = document.getElementById('stPrev'); if (pv && ek === 'arch') pv.style.transform = 'scaleY(' + (0.8 + editor.arch / 250).toFixed(2) + ')';
    } else if (t.id === 'style-name' && editor) { editor.name = t.value; editor.dirty = true; if (editor.error && t.value.trim()) { editor.error = ''; t.removeAttribute('aria-invalid'); document.getElementById('style-name-err').innerHTML = ''; } }
    else if (t.id === 'rec-search') { recQuery = t.value; document.getElementById('recTable').innerHTML = recTable(); }
    else if ((t.id === 'lg-pw' || t.id === 'lg-id') && loginErr) { loginErr = ''; t.removeAttribute('aria-invalid'); document.getElementById('lg-err').innerHTML = ''; }
  });
  document.addEventListener('submit', function (e) {
    e.preventDefault();
    if (e.target.id === 'loginForm') actions.login();
    if (e.target.id === 'styleForm') actions['save-style']();
  });

  window.addEventListener('hashchange', function () { if (parse() !== 'styles') { editor = null; lastAdded = null; } render(false); });
  function boot() {
    render(false);
    if (window.DemoKit && DemoKit.reset) {
      DemoKit.reset({ onReset: function () { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('fg.') === 0) localStorage.removeItem(k); }); location.hash = '#/home'; location.reload(); } });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
