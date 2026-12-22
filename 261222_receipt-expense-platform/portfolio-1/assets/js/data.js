/* 모음셈 — 공용 데이터·계산·영수증 그림 (사용자 index.html · 관리자 admin.html 공용)
 * 저장: localStorage 'moeum.v1' 한 덩어리. 모든 값은 가상의 샘플 데이터.
 */
(function (root) {
  'use strict';
  var KEY = 'moeum.v1';
  var M = root.Moeum = {};

  /* ---------- 표기 ---------- */
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  M.won = function (n) { return (Math.round(n) || 0).toLocaleString('ko-KR') + '원'; };
  M.num = function (n) { return (Math.round(n) || 0).toLocaleString('ko-KR'); };
  M.pct = function (n, d) { return (isFinite(n) ? n : 0).toFixed(d == null ? 1 : d) + '%'; };
  M.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  /* 날짜 문자열은 'YYYY-MM-DDTHH:MM' 하나만 저장 → 화면 '2026.12.22 14:05' */
  M.iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  M.nowIso = function () { return M.iso(new Date()); };
  M.date = function (s) { return s ? s.slice(0, 10).replace(/-/g, '.') : ''; };
  M.time = function (s) { return s && s.length > 11 ? s.slice(11, 16) : ''; };
  M.dt = function (s) { return s ? M.date(s) + (M.time(s) ? ' ' + M.time(s) : '') : ''; };
  M.month = function (s) { return s ? s.slice(0, 7) : ''; };

  /* ---------- 결정적 난수 ---------- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- 영수증 사진(빈 종이) 위치: 이미지 대비 % ---------- */
  M.PHOTOS = {
    'rcpt-oak-desk': { x: 32.4, y: 13.6, w: 36, h: 73.2 },
    'rcpt-cafe-table': { x: 21.8, y: 18.8, w: 58.6, h: 66.6 },
    'rcpt-sideways': { x: 11.8, y: 40.2, w: 76.8, h: 23.6, rot: 90 },
    'rcpt-hand': { x: 31.8, y: 17.2, w: 39.6, h: 51.6 },
    'rcpt-crumpled': { x: 20, y: 21.2, w: 60.2, h: 58.6 },
    'rcpt-gray-desk': { x: 28, y: 21.6, w: 46, h: 56 },
    'rcpt-clipboard': { x: 21.4, y: 24.4, w: 59, h: 59.4 },
    'rcpt-linen': { x: 24.6, y: 19.8, w: 51.2, h: 60.2 }
  };
  var CYCLE = ['rcpt-oak-desk', 'rcpt-hand', 'rcpt-crumpled', 'rcpt-gray-desk', 'rcpt-clipboard', 'rcpt-linen'];

  /* ---------- 지출 유형·세율·규칙 기본값 ---------- */
  M.TYPES = [
    { id: 'general', label: '일반 경비' },
    { id: 'lecture', label: '강사료(사업소득)' },
    { id: 'other', label: '기타소득' }
  ];
  M.typeLabel = function (id) { for (var i = 0; i < M.TYPES.length; i++) if (M.TYPES[i].id === id) return M.TYPES[i].label; return id; };

  function defaultRates() {
    return {
      general: { income: 0, local: 0, vat: true },
      lecture: { income: 3, local: 0.3, vat: false },
      other: { income: 8, local: 0.8, vat: false },
      from: '2026-01-01'
    };
  }
  function defaultRules() { return { nightFrom: '22:00', nightTo: '06:00', keywords: ['주류', '유흥', '상품권'], perLimit: 300000, monthPct: 100 }; }

  /* 세금 계산: 일반 경비 = 부가세 공제(공급가액 10%), 강사료·기타소득 = 원천세(소득세 + 지방소득세), 원 단위 10원 미만 버림 */
  M.calc = function (amount, type, rates) {
    amount = Math.max(0, Math.round(Number(amount) || 0));
    var r = (rates || defaultRates())[type] || { income: 0, local: 0, vat: false };
    var supply = amount, vat = 0;
    if (r.vat) { supply = Math.round(amount / 1.1); vat = amount - supply; }
    var income = Math.floor(amount * r.income / 100 / 10) * 10;
    var local = Math.floor(amount * r.local / 100 / 10) * 10;
    return { amount: amount, supply: supply, vat: vat, deduct: vat, income: income, local: local, withholding: income + local, net: amount - income - local, rate: r.income + r.local };
  };

  function inNight(time, rules) {
    if (!/^\d\d:\d\d$/.test(time || '')) return false;
    var t = time, a = rules.nightFrom, b = rules.nightTo;
    return a > b ? (t >= a || t < b) : (t >= a && t < b);
  }
  /* 규칙 경고: [{id, label, detail}] */
  M.warnings = function (f, rules, extra) {
    rules = rules || defaultRules();
    var out = [];
    if (inNight(f.time, rules)) out.push({ id: 'night', label: '심야 사용', detail: '결제 시각 ' + f.time + ' — 심야(' + rules.nightFrom + '~' + rules.nightTo + ') 사용' });
    var text = (f.items || '') + ' ' + (f.merchant || '');
    var hit = rules.keywords.filter(function (k) { return k && text.indexOf(k) >= 0; });
    if (hit.length) out.push({ id: 'keyword', label: '주의 키워드', detail: '품목에 「' + hit.join('」·「') + '」 포함' });
    if (f.type === 'general' && Number(f.amount) > rules.perLimit) out.push({ id: 'limit', label: '1건 한도 초과', detail: '일반 경비 1건 한도 ' + M.won(rules.perLimit) + ' 초과(' + M.won(f.amount) + ')' });
    if (extra && extra.monthOver) out.push({ id: 'month', label: '그룹 월 한도', detail: extra.monthOver });
    return out;
  };

  /* ---------- 시드 데이터 ---------- */
  var REGIONS = ['중앙권', '서북권', '동북권', '서남권', '동남권', '강서권', '강동권', '북부권', '남부권', '도심권', '경기북부권', '경기남부권', '인천권', '강원권', '충북권', '충남권', '대전권', '전북권', '전남권', '광주권', '대구권', '경북권', '부산권', '제주권'];
  var MANAGERS = ['김태호', '이수민', '박도윤', '정하은', '최재원', '강민지', '조성훈', '윤지아', '장우진', '임서윤', '한도경', '오예준', '서민재', '신유정', '권태민', '황수빈', '안정우', '송하영', '류진호', '전소연', '홍민석', '고나래', '문지훈', '양서진'];
  var BUDGETS = [18640000, 12370000, 15360000, 9870000, 21450000, 8230000, 16780000, 11940000, 13520000, 23180000, 10460000, 19730000, 8960000, 14270000, 17850000, 12690000, 9340000, 20560000, 15930000, 11280000, 22710000, 13840000, 10150000, 16420000];
  var RATES = [64.2, 38.7, 47.3, 81.6, 22.4, 55.9, 71.2, 12.8, 43.5, 59.1, 90.6, 33.8, 68.4, 27.9, 49.7, 76.3, 18.5, 61.4, 84.9, 36.2, 52.6, 73.1, 25.4, 45.8];
  var MEMBERS = [6, 5, 7, 4, 8, 5, 6, 4, 5, 7, 3, 6, 5, 4, 6, 5, 4, 7, 5, 4, 6, 5, 3, 5];
  var CODES = ['HG1-4072', 'HG2-8815', 'HG3-2611', 'HG4-3390', 'HG5-6027', 'HG6-1948', 'HG7-5263', 'HG8-7731', 'HG9-0846', 'HG10-3572', 'HG11-9104', 'HG12-2687', 'HG13-6419', 'HG14-0935', 'HG15-7258', 'HG16-4801', 'HG17-1369', 'HG18-5724', 'HG19-8052', 'HG20-2496', 'HG21-6183', 'HG22-3907', 'HG23-7645', 'HG24-0218'];

  var USERS = [
    ['u01', '김서연', 'g03', '010-2611-0000'], ['u02', '최유진', 'g03', '010-4182-3307'], ['u03', '정민호', 'g03', '010-7720-1946'],
    ['u04', '강하늘', 'g01', '010-3054-8812'], ['u05', '윤서준', 'g02', '010-9416-2083'], ['u06', '심수아', 'g02', '010-2287-6450'],
    ['u07', '장예린', 'g04', '010-6631-0794'], ['u08', '임도현', 'g05', '010-5108-4426'], ['u09', '한지우', 'g06', '010-8873-1560'],
    ['u10', '오승민', 'g07', '010-1945-7302'], ['u11', '서다은', 'g07', '010-4460-9187'], ['u12', '신재윤', 'g08', '010-7392-0615'],
    ['u13', '권나연', 'g09', '010-2516-8843'], ['u14', '황준서', 'g10', '010-6087-3129'], ['u15', '이준혁', 'g10', '010-3349-5571'],
    ['u16', '안소율', 'g11', '010-9821-4406'], ['u17', '송지호', 'g12', '010-1173-6698'], ['u18', '류하린', 'g12', '010-5530-2914'],
    ['u19', '전시우', 'g13', '010-8264-7035'], ['u20', '홍채원', 'g14', '010-4618-9952'], ['u21', '고은호', 'g15', '010-2095-3367'],
    ['u22', '문서아', 'g16', '010-7751-0428'], ['u23', '양태윤', 'g17', '010-3906-8214'], ['u24', '손유나', 'g18', '010-6342-1759'],
    ['u25', '배건우', 'g18', '010-9178-5063'], ['u26', '조아린', 'g19', '010-1487-2690'], ['u27', '백승현', 'g20', '010-5923-4178'],
    ['u28', '허지안', 'g21', '010-8650-3341'], ['u29', '남궁민', 'g22', '010-2734-9806'], ['u30', '노하율', 'g23', '010-6219-5487'],
    ['u31', '하은찬', 'g24', '010-4093-7621']
  ];

  /* 가맹점 묶음: [가맹점, 사업자번호, 품목, 최소, 최대, 유형, 식당 여부] */
  var SHOPS = [
    ['오피스알파 노원점', '217-08-41526', '파일·바인더 외 4', 21000, 68000, 'general'],
    ['한빛인쇄 도봉점', '210-11-73094', '리플릿 300부', 85000, 240000, 'general'],
    ['소담한식 중랑점', '204-23-58117', '점심 식사 6', 54000, 108000, 'general', 1],
    ['봄날김밥 창동점', '210-37-92651', '김밥 10 외 2', 32000, 61000, 'general', 1],
    ['모퉁이카페 수유점', '209-14-36728', '회의 음료 4', 16000, 34000, 'general', 1],
    ['바른약국 상계점', '217-90-15384', '구급약품 세트', 23000, 47000, 'general'],
    ['늘봄철물 석계점', '209-52-84730', '공구·소모품 외 3', 27000, 96000, 'general'],
    ['새벽빵집 공릉점', '217-31-60492', '행사 간식 12', 38000, 72000, 'general', 1],
    ['빠른택배 상계점', '217-65-29018', '택배 12건', 41000, 66000, 'general'],
    ['하늘꽃집 쌍문점', '210-48-17365', '행사 꽃 2', 60000, 120000, 'general'],
    ['맑은생수 북부지점', '209-76-50281', '생수 2L 20병', 18000, 26000, 'general'],
    ['숲속문화센터', '204-82-63157', '강의실 대관 3시간', 90000, 180000, 'general'],
    ['나눔렌터카 왕십리점', '206-19-48270', '승합차 대여 1일', 110000, 168000, 'general'],
    ['강사 강의료 — 박은영', '', '교육 강의 2시간', 300000, 500000, 'lecture'],
    ['자문 수당 — 이정훈', '', '사업 자문 1회', 200000, 300000, 'other']
  ];
  var SHOP_ADDR = '서울 노원구 동일로 ';

  function mkReceipt(o) {
    var r = {
      id: o.id, userId: o.userId, groupId: o.groupId,
      merchant: o.merchant, bizNo: o.bizNo || '', paidAt: o.paidAt, amount: o.amount, items: o.items || '', type: o.type || 'general',
      img: o.img, src: 'sample', fields: o.fields || { merchant: 'auto', bizNo: o.bizNo ? 'auto' : 'manual', paidAt: 'auto', amount: 'auto', items: 'auto' },
      reason: o.reason || '', warnings: [], status: o.status, submittedAt: o.submittedAt, history: [], request: o.request || '', deletedAt: o.deletedAt || null,
      faded: o.faded || null, card: o.card || String(30000000 + Math.floor((o.amount * 7919) % 69999999)).slice(0, 8)
    };
    return r;
  }

  function seed() {
    var R = rng(2026122);
    var groups = REGIONS.map(function (reg, i) {
      var id = 'g' + pad(i + 1), budget = BUDGETS[i], rate = RATES[i];
      var cum = Math.round(budget * rate / 100 / 10) * 10;
      var dec = Math.round(cum * (0.07 + (i % 5) * 0.012) / 10) * 10;
      var nov = Math.round(cum * (0.11 + (i % 4) * 0.01) / 10) * 10;
      var oct = Math.round(cum * (0.10 + (i % 3) * 0.013) / 10) * 10;
      return { id: id, no: i + 1, name: (i + 1) + '그룹 ' + reg, region: reg, manager: MANAGERS[i], members: MEMBERS[i], budget: budget, code: CODES[i], active: true,
        agg: { before: cum - dec - nov - oct, '2026-10': oct, '2026-11': nov, '2026-12': dec }, createdAt: '2026-03-02T09:00' };
    });
    var users = USERS.map(function (u) { return { id: u[0], name: u[1], groupId: u[2], phone: u[3], status: 'active', joinedAt: '2026-03-' + pad(4 + (parseInt(u[0].slice(1), 10) % 20)) + 'T10:00' }; });
    var rules = defaultRules(), rates = defaultRates();
    var list = [];

    /* 김서연(u01) 8건 */
    list.push(mkReceipt({ id: 'R-2612-0377', userId: 'u01', groupId: 'g03', merchant: '그린인쇄소 성북점', bizNo: '209-35-1·····', paidAt: '2026-12-15T15:22', amount: 64000, items: '현수막 출력 2', img: 'rcpt-crumpled', status: 'needs-fix', submittedAt: '2026-12-15T15:40',
      fields: { merchant: 'auto', bizNo: 'missing', paidAt: 'auto', amount: 'auto', items: 'auto' }, faded: 'bizNo',
      request: '사업자번호가 흐리게 찍혀 확인이 어렵습니다. 사업자번호를 직접 입력하고, 가능하면 영수증을 다시 찍어 올려 주세요.' }));
    list.push(mkReceipt({ id: 'R-2612-0402', userId: 'u01', groupId: 'g03', merchant: '한솔카페 성신여대점', bizNo: '209-61-30475', paidAt: '2026-12-18T16:40', amount: 27500, items: '회의 음료 5', img: 'rcpt-cafe-table', status: 'pending', submittedAt: '2026-12-18T17:02' }));
    list.push(mkReceipt({ id: 'R-2612-0431', userId: 'u01', groupId: 'g03', merchant: '서울개인택시', bizNo: '204-12-88319', paidAt: '2026-12-20T23:12', amount: 18300, items: '택시 요금 1', img: 'rcpt-hand', status: 'pending', submittedAt: '2026-12-21T09:15', reason: '행사 종료 후 장비 운반 — 대중교통 운행 종료' }));
    list.push(mkReceipt({ id: 'R-2612-0288', userId: 'u01', groupId: 'g03', merchant: '오피스알파 노원점', bizNo: '217-08-41526', paidAt: '2026-12-08T11:20', amount: 42900, items: '파일·바인더 외 4', img: 'rcpt-oak-desk', status: 'approved', submittedAt: '2026-12-08T11:41' }));
    list.push(mkReceipt({ id: 'R-2612-0241', userId: 'u01', groupId: 'g03', merchant: '한마음식당 월계점', bizNo: '217-44-90213', paidAt: '2026-12-05T12:30', amount: 96000, items: '점심 식사 8', img: 'rcpt-cafe-table', status: 'approved', submittedAt: '2026-12-05T13:05' }));
    list.push(mkReceipt({ id: 'R-2611-0917', userId: 'u01', groupId: 'g03', merchant: '숲속문화센터', bizNo: '204-82-63157', paidAt: '2026-11-28T14:00', amount: 150000, items: '강의실 대관 3시간', img: 'rcpt-clipboard', status: 'approved', submittedAt: '2026-11-28T17:20' }));
    list.push(mkReceipt({ id: 'R-2612-0196', userId: 'u01', groupId: 'g03', merchant: '두리마트 석관점', bizNo: '209-27-55180', paidAt: '2026-12-03T21:05', amount: 32800, items: '간식 외 상품권 1', img: 'rcpt-linen', status: 'rejected', submittedAt: '2026-12-03T21:30', reason: '참여자 다과 구입' }));
    list.push(mkReceipt({ id: 'R-2612-0405', userId: 'u01', groupId: 'g03', merchant: '한솔카페 성신여대점', bizNo: '209-61-30475', paidAt: '2026-12-18T16:40', amount: 27500, items: '회의 음료 5', img: 'rcpt-gray-desk', status: 'deleted', submittedAt: '2026-12-18T17:05', deletedAt: '2026-12-18T17:09' }));
    /* 관리자 대조용 고정 건 */
    list.push(mkReceipt({ id: 'R-2612-0418', userId: 'u02', groupId: 'g03', merchant: '빛나라전자 상봉점', bizNo: '206-58-71432', paidAt: '2026-12-19T15:47', amount: 380000, items: '무선 마이크 세트 1', img: 'rcpt-oak-desk', status: 'pending', submittedAt: '2026-12-21T10:32', reason: '행사용 마이크 고장 — 같은 모델로 교체 구입' }));

    /* 나머지 */
    var plan = [
      // [userId, groupId, status]
      ['u03', 'g03', 'pending'], ['u10', 'g07', 'pending'], ['u11', 'g07', 'pending'], ['u17', 'g12', 'pending'], ['u18', 'g12', 'pending'],
      ['u24', 'g18', 'pending'], ['u25', 'g18', 'pending'], ['u04', 'g01', 'pending'], ['u14', 'g10', 'pending'],
      ['u13', 'g09', 'needs-fix'], ['u20', 'g14', 'needs-fix'],
      ['u08', 'g05', 'rejected'], ['u28', 'g21', 'rejected'],
      ['u22', 'g16', 'deleted']
    ];
    var approvers = ['u04', 'u05', 'u06', 'u07', 'u08', 'u09', 'u10', 'u12', 'u13', 'u14', 'u15', 'u16', 'u17', 'u19', 'u20', 'u21', 'u22', 'u23', 'u24', 'u26', 'u27', 'u28', 'u29', 'u30', 'u31', 'u02', 'u03', 'u05', 'u11', 'u18', 'u25', 'u09', 'u12', 'u21', 'u27', 'u29', 'u30'];
    approvers.forEach(function (u) { plan.push([u, USERS.filter(function (x) { return x[0] === u; })[0][2], 'approved']); });

    var seqDec = 120, seqNov = 640, cyc = 0;
    plan.forEach(function (p, i) {
      var shop = SHOPS[Math.floor(R() * SHOPS.length)];
      if (p[2] === 'rejected' && p[0] === 'u08') shop = ['한마루호프 광장점', '206-33-47821', '안주 4 · 주류 3', 78000, 78000, 'general', 1];
      var amount = Math.round((shop[3] + R() * (shop[4] - shop[3])) / 100) * 100;
      var dec = p[2] !== 'approved' || R() < 0.55;
      var day = p[2] === 'pending' ? 14 + Math.floor(R() * 8) : (dec ? 1 + Math.floor(R() * 18) : 3 + Math.floor(R() * 26));
      var hh = 9 + Math.floor(R() * 11), mm = Math.floor(R() * 60);
      if (p[2] === 'rejected' && p[0] === 'u08') { hh = 22; mm = 48; }
      var ym = dec ? '2026-12' : '2026-11';
      var paidAt = ym + '-' + pad(day) + 'T' + pad(hh) + ':' + pad(mm);
      var sub = ym + '-' + pad(day) + 'T' + pad(Math.min(23, hh + 1)) + ':' + pad((mm + 17) % 60);
      var img = shop[6] ? 'rcpt-cafe-table' : CYCLE[cyc++ % CYCLE.length];
      var id = dec ? 'R-2612-0' + (seqDec += 7 + Math.floor(R() * 9)) : 'R-2611-0' + (seqNov += 9 + Math.floor(R() * 11));
      var r = mkReceipt({ id: id, userId: p[0], groupId: p[1], merchant: shop[0], bizNo: shop[1], paidAt: paidAt, amount: amount, items: shop[2], type: shop[5], img: img, status: p[2], submittedAt: sub });
      if (p[2] === 'needs-fix') r.request = i % 2 ? '품목이 영수증과 다릅니다. 품목 칸을 영수증 내용대로 고쳐 다시 제출해 주세요.' : '결제 금액이 잘려 보입니다. 영수증 전체가 보이게 다시 찍어 올려 주세요.';
      if (p[2] === 'deleted') r.deletedAt = sub;
      if (r.type === 'lecture' || r.type === 'other') r.fields.bizNo = 'manual';
      list.push(r);
    });

    /* 경고·계산·이력 */
    var adminFor = function (gid, i) { return i % 3 === 0 ? { name: '이하준', role: '총괄' } : { name: groups[parseInt(gid.slice(1), 10) - 1].manager, role: '그룹 관리자' }; };
    list.forEach(function (r, i) {
      var f = { time: M.time(r.paidAt), items: r.items, merchant: r.merchant, amount: r.amount, type: r.type };
      r.warnings = M.warnings(f, rules);
      if (r.warnings.length && !r.reason) r.reason = r.warnings[0].id === 'limit' ? '행사 장비 — 견적 비교 후 최저가 구입' : '행사 진행 중 사용';
      r.calc = M.calc(r.amount, r.type, rates);
      var u = users.filter(function (x) { return x.id === r.userId; })[0];
      var h = [];
      h.push({ at: r.submittedAt, who: u.name, role: '사용자', action: 'submitted', label: '등록', note: '사진 1장 · 자동 압축' });
      var miss = Object.keys(r.fields).filter(function (k) { return r.fields[k] === 'missing'; });
      h.push({ at: r.submittedAt, who: '시스템', role: 'OCR', action: 'ocr', label: 'OCR 자동 인식', note: miss.length ? '인식 못 한 칸: ' + miss.map(fieldLabel).join(', ') : '가맹점·결제 일시·금액 인식' });
      if (r.warnings.length) h.push({ at: r.submittedAt, who: u.name, role: '사용자', action: 'reason', label: '경고 사유 입력', note: r.reason });
      var at = addHours(r.submittedAt, 18 + (i % 5) * 7);
      if (at > '2026-12-22T09:00') at = '2026-12-22T09:0' + (i % 9);
      var a = adminFor(r.groupId, i);
      if (r.status === 'approved') h.push({ at: at, who: a.name, role: a.role, action: 'approved', label: '승인', note: '' });
      if (r.status === 'rejected') h.push({ at: at, who: a.name, role: a.role, action: 'rejected', label: '반려', note: r.merchant.indexOf('두리') === 0 ? '상품권은 지원금 사용 대상이 아닙니다.' : (r.merchant.indexOf('한마루') === 0 ? '주류 구입은 지원금 사용 대상이 아닙니다.' : '사업 목적과 관련 없는 지출입니다.') });
      if (r.status === 'needs-fix') { var pa = r.groupId === 'g03' ? { name: '박도윤', role: '그룹 관리자' } : a; h.push({ at: r.id === 'R-2612-0377' ? '2026-12-16T09:24' : at, who: pa.name, role: pa.role, action: 'needs-fix', label: '보완 요청', note: r.request }); }
      if (r.status === 'deleted') { h.push({ at: r.deletedAt, who: u.name, role: '사용자', action: 'deleted', label: '사용자 삭제', note: '삭제 사유: 중복' }); }
      r.history = h.reverse();
      if (r.status === 'deleted') { r.status = 'pending'; r.deletedReason = '중복'; }
    });

    var exportsLog = [
      { id: 'X-0007', at: '2026-12-19T16:20', who: '이하준', kind: 'csv', label: '엑셀 CSV', cond: { groups: ['all'], period: 'last', status: 'approved', form: 'org' }, count: 0, file: '' },
      { id: 'X-0006', at: '2026-12-12T10:05', who: '박도윤', kind: 'pdf', label: '증빙 PDF', cond: { groups: ['g03'], period: 'last', status: 'approved', form: 'org' }, count: 0, file: '' }
    ];
    var access = [
      { at: '2026-12-22T08:52', who: '이하준', role: '총괄', screen: '대시보드', act: '로그인' },
      { at: '2026-12-21T18:03', who: '박도윤', role: '그룹 관리자', screen: '검수 상세', act: '조회 R-2612-0418' },
      { at: '2026-12-21T17:40', who: '이하준', role: '총괄', screen: '설정', act: '검증 규칙 조회' },
      { at: '2026-12-19T16:20', who: '이하준', role: '총괄', screen: '내보내기', act: '엑셀 CSV 내려받기 (전체 그룹 · 2026.11 · 승인)' },
      { at: '2026-12-16T09:24', who: '박도윤', role: '그룹 관리자', screen: '검수 상세', act: '보완 요청 R-2612-0377' },
      { at: '2026-12-12T10:05', who: '박도윤', role: '그룹 관리자', screen: '내보내기', act: '증빙 PDF 만들기 (3그룹 동북권 · 2026.11 · 승인)' },
      { at: '2026-12-11T14:31', who: '이하준', role: '총괄', screen: '그룹·계정', act: '초대코드 다시 만들기 (11그룹 경기북부권)' }
    ];
    return {
      v: 1,
      session: { userId: 'u01', at: '2026-12-22T08:40' },
      adminSession: { id: 'admin', role: 'super', at: '2026-12-22T08:52' },
      groups: groups, users: users, receipts: list, rules: rules, taxRates: rates,
      taxHistory: [{ at: '2026-01-02T09:00', who: '이하준', note: '2026년 세율 등록 — 사업소득 3% + 0.3%, 기타소득 8% + 0.8%' }],
      exports: exportsLog, accessLog: access, retention: { years: 5, region: '서울(국내 리전)', backupAt: '2026-12-22T03:00', backupKeep: 30 }
    };
  }
  function addHours(s, h) { var d = new Date(s.replace('T', ' ').replace(/-/g, '/')); d.setHours(d.getHours() + h); return M.iso(d); }
  function fieldLabel(k) { return { merchant: '가맹점', bizNo: '사업자번호', paidAt: '결제 일시', amount: '금액', items: '품목' }[k] || k; }
  M.fieldLabel = fieldLabel;

  /* ---------- 저장 ---------- */
  var cache = null;
  M.load = function () {
    if (cache) return cache;
    try { cache = JSON.parse(localStorage.getItem(KEY)); } catch (e) { cache = null; }
    if (!cache || cache.v !== 1) { cache = seed(); M.save(); }
    return cache;
  };
  M.save = function () {
    try { localStorage.setItem(KEY, JSON.stringify(cache)); return true; }
    catch (e) { if (root.UI) root.UI.toast('저장 공간이 부족합니다. 직접 찍은 사진을 몇 장 지워 주세요.'); return false; }
  };
  M.reload = function () { cache = null; return M.load(); };
  M.reset = function () { localStorage.removeItem(KEY); cache = null; };
  root.addEventListener('storage', function (e) { if (e.key === KEY) { cache = null; if (M.onExternalChange) M.onExternalChange(); } });

  /* ---------- 조회 ---------- */
  M.group = function (id) { var s = M.load(); for (var i = 0; i < s.groups.length; i++) if (s.groups[i].id === id) return s.groups[i]; return null; };
  M.user = function (id) { var s = M.load(); for (var i = 0; i < s.users.length; i++) if (s.users[i].id === id) return s.users[i]; return null; };
  M.receipt = function (id) { var s = M.load(); for (var i = 0; i < s.receipts.length; i++) if (s.receipts[i].id === id) return s.receipts[i]; return null; };
  M.STATUS = { pending: '검수 대기', 'needs-fix': '보완 요청', approved: '승인', rejected: '반려', deleted: '삭제' };
  M.statusOf = function (r) { return r.deletedAt ? 'deleted' : r.status; };

  /* 기간: this(2026-12) / last(2026-11) / quarter(10~12) / all */
  M.PERIODS = [
    { id: 'this', label: '이번 달 (2026.12)', months: ['2026-12'] },
    { id: 'last', label: '지난달 (2026.11)', months: ['2026-11'] },
    { id: 'quarter', label: '이번 분기 (2026.10~12)', months: ['2026-10', '2026-11', '2026-12'] },
    { id: 'all', label: '사업 기간 전체', months: null }
  ];
  M.period = function (id) { for (var i = 0; i < M.PERIODS.length; i++) if (M.PERIODS[i].id === id) return M.PERIODS[i]; return M.PERIODS[0]; };
  M.inPeriod = function (iso, pid) { var p = M.period(pid); return !p.months || p.months.indexOf(M.month(iso)) >= 0; };

  /* 집계: 기간 집행액 = 미리 모은 월 집행 + 승인 영수증, 누적 집행률 = 기간 끝까지 누적 / 예산 */
  M.groupStats = function (g, pid) {
    var s = M.load(), p = M.period(pid);
    var months = p.months || ['before', '2026-10', '2026-11', '2026-12'];
    var spent = 0, cum = g.agg.before, end = p.id === 'last' ? '2026-11' : '2026-12';
    months.forEach(function (m) { spent += g.agg[m] || 0; });
    ['2026-10', '2026-11', '2026-12'].forEach(function (m) { if (m <= end) cum += g.agg[m] || 0; });
    var pending = 0;
    s.receipts.forEach(function (r) {
      if (r.groupId !== g.id || r.deletedAt) return;
      if (r.status === 'approved') {
        if (!p.months || p.months.indexOf(M.month(r.paidAt)) >= 0) spent += r.amount;
        if (M.month(r.paidAt) <= end) cum += r.amount;
      }
      if (r.status === 'pending') pending++;
    });
    return { spent: spent, cum: cum, rate: g.budget ? cum / g.budget * 100 : 0, pending: pending };
  };
  M.monthSpent = function (gid, ym) {
    var g = M.group(gid); if (!g) return 0; var t = g.agg[ym] || 0;
    M.load().receipts.forEach(function (r) { if (r.groupId === gid && !r.deletedAt && r.status === 'approved' && M.month(r.paidAt) === ym) t += r.amount; });
    return t;
  };
  /* 그룹 월 한도 경고 문구 (없으면 '') */
  M.monthOver = function (gid, ym, amount) {
    var s = M.load(), g = M.group(gid); if (!g) return '';
    var cap = Math.round(g.budget / 12 * s.rules.monthPct / 100);
    var after = M.monthSpent(gid, ym) + Number(amount || 0);
    return after > cap ? '이번 달 그룹 집행 ' + M.won(after) + ' — 월 한도 ' + M.won(cap) + ' 초과' : '';
  };

  M.addHistory = function (r, who, role, action, label, note) { r.history.unshift({ at: M.nowIso(), who: who, role: role, action: action, label: label, note: note || '' }); };
  M.log = function (who, role, screen, act) { var s = M.load(); s.accessLog.unshift({ at: M.nowIso(), who: who, role: role, screen: screen, act: act }); };
  M.nextId = function () {
    var s = M.load(), max = 0;
    s.receipts.forEach(function (r) { if (r.id.indexOf('R-2612-') === 0) max = Math.max(max, parseInt(r.id.slice(7), 10)); });
    return 'R-2612-' + ('0000' + (max + 1)).slice(-4);
  };

  /* ---------- 업로드 샘플 3장(OCR 결과 고정) ---------- */
  M.SAMPLES = [
    { key: 'S1', img: 'rcpt-oak-desk', merchant: '동네문구 성수점', bizNo: '206-27-81534', date: '2026-12-22', time: '10:14', amount: 18600, items: '복사용지 외 2', type: 'general',
      lines: [['복사용지 A4 1박스', 12900], ['수정테이프 2', 3200], ['클립 1', 2500]], fields: { merchant: 'auto', bizNo: 'auto', paidAt: 'auto', amount: 'auto', items: 'auto' },
      size: '4.2MB', small: '0.6MB', fixed: false },
    { key: 'S2', img: 'rcpt-cafe-table', merchant: '마루식당 왕십리점', bizNo: '206-41-29658', date: '2026-12-19', time: '', printTime: '23:40', amount: 142000, items: '정식 5 · 주류 2', type: 'general',
      lines: [['한정식 정식 5', 120000], ['주류 2', 22000]], fields: { merchant: 'auto', bizNo: 'auto', paidAt: 'missing', amount: 'auto', items: 'auto' }, faded: 'time',
      size: '3.8MB', small: '0.5MB', fixed: false },
    { key: 'S3', img: 'rcpt-sideways', merchant: '외부 강사 강의료', bizNo: '', date: '2026-12-17', time: '16:00', amount: 1000000, items: '청년 재무교육 강의 2시간', type: 'lecture', simple: true,
      lines: [['강의료(2시간)', 1000000]], fields: { merchant: 'auto', bizNo: 'manual', paidAt: 'auto', amount: 'auto', items: 'auto' },
      size: '5.1MB', small: '0.7MB', fixed: true }
  ];
  /* 사용자가 직접 고른 사진에 채우는 샘플 OCR 결과 */
  M.PHOTO_RESULT = { merchant: '한빛오피스 성수점', bizNo: '206-19-30742', date: '2026-12-22', time: '11:02', amount: 24000, items: '사무용품 외 3', type: 'general', fields: { merchant: 'auto', bizNo: 'auto', paidAt: 'auto', amount: 'auto', items: 'auto' } };

  /* ---------- 영수증 그림: 사진(AI 빈 종이) + 인쇄 글자층(SVG) ---------- */
  function linesFor(r) {
    var L = [];
    var simple = r.simple || r.type === 'lecture' || r.type === 'other';
    L.push({ t: simple ? '간 이 영 수 증' : r.merchant, b: 1, c: 1, s: 1.15 });
    if (simple) { L.push({ t: r.merchant, c: 1 }); }
    else { L.push({ t: '사업자 ' + (r.bizNo || ''), c: 1, fade: r.faded === 'bizNo' }); L.push({ t: SHOP_ADDR + (100 + (r.amount % 97)), c: 1, s: 0.9 }); }
    var d = (r.date || M.date(r.paidAt)).replace(/-/g, '.'), tm = r.printTime || r.time || M.time(r.paidAt);
    L.push({ t: '일시 ' + d, t2: tm, fade2: r.faded === 'time' });
    L.push({ hr: 1 });
    var lines = r.lines || [[r.items || '품목', r.amount]];
    lines.forEach(function (x) { L.push({ t: x[0], v: M.num(x[1]) }); });
    L.push({ hr: 1 });
    if (!simple) {
      var sup = Math.round(r.amount / 1.1);
      L.push({ t: '공급가액', v: M.num(sup) }); L.push({ t: '부가세', v: M.num(r.amount - sup) });
    }
    L.push({ t: '합계', v: M.num(r.amount), b: 1, s: 1.1 });
    if (!simple) L.push({ t: '카드 승인 ' + (r.card || '30417726'), s: 0.9 });
    else L.push({ t: '위 금액을 영수합니다.', s: 0.9 });
    return L;
  }
  function svgText(r) {
    var p = M.PHOTOS[r.img]; if (!p) return '';
    var W = 900, H = 1200;
    var bx = p.x / 100 * W, by = p.y / 100 * H, bw = p.w / 100 * W, bh = p.h / 100 * H;
    var pw = p.rot ? bh : bw, ph = p.rot ? bw : bh;      // 똑바로 선 종이 기준 폭·높이
    var L = linesFor(r);
    var fs = Math.min(pw / 15.5, ph / (L.length * 1.62 + 2.4));
    var lh = fs * 1.6, mx = fs * 1.1, y = fs * 1.9;
    var out = [];
    L.forEach(function (l) {
      var size = fs * (l.s || 1);
      if (l.hr) { out.push('<line x1="' + mx + '" x2="' + (pw - mx) + '" y1="' + (y - fs * 0.45) + '" y2="' + (y - fs * 0.45) + '" stroke="#3a3a3a" stroke-width="' + (fs * 0.07) + '" stroke-dasharray="' + fs * 0.35 + ' ' + fs * 0.25 + '"/>'); y += lh * 0.55; return; }
      var w = l.b ? ' font-weight="600"' : '';
      if (l.c) out.push('<text x="' + pw / 2 + '" y="' + y + '" text-anchor="middle" font-size="' + size + '"' + w + (l.fade ? ' opacity=".16"' : '') + '>' + M.esc(l.t) + '</text>');
      else out.push('<text x="' + mx + '" y="' + y + '" font-size="' + size + '"' + w + '>' + M.esc(l.t) + (l.t2 ? '<tspan dx="' + fs * 0.5 + '"' + (l.fade2 ? ' opacity=".1"' : '') + '>' + M.esc(l.t2) + '</tspan>' : '') + '</text>');
      if (l.v) out.push('<text x="' + (pw - mx) + '" y="' + y + '" text-anchor="end" font-size="' + size + '"' + w + '>' + M.esc(l.v) + '</text>');
      y += lh * (l.s || 1);
    });
    var tr = p.rot ? 'translate(' + (bx + bw / 2) + ' ' + (by + bh / 2) + ') rotate(' + p.rot + ') translate(' + (-pw / 2) + ' ' + (-ph / 2) + ')' : 'translate(' + bx + ' ' + by + ')';
    return '<g transform="' + tr + '" fill="#2f2f2f" font-family="DemoKit Sans KR, Pretendard, system-ui, sans-serif" style="font-variant-numeric:tabular-nums">' + out.join('') + '</g>';
  }
  /* opts: cls, rot(-90|0|90), alt, eager */
  M.figure = function (r, opts) {
    opts = opts || {};
    var rot = opts.rot != null ? opts.rot : (r.rotate || 0);
    var alt = opts.alt != null ? opts.alt : '영수증 사진 — ' + r.merchant + ' ' + M.won(r.amount);
    var src = r.photo || ('assets/img/' + r.img + '.webp');
    var svg = r.photo ? '' : '<svg viewBox="0 0 900 1200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + svgText(r) + '</svg>';
    return '<div class="rc ' + (opts.cls || '') + '" data-rot="' + rot + '"><div class="rc-in"><img src="' + M.esc(src) + '" alt="' + M.esc(alt) + '"' + (opts.eager ? '' : ' loading="lazy"') + ' draggable="false">' + svg + '</div></div>';
  };
  /* 샘플 S1~S3을 영수증 모양 객체로 */
  M.sampleAsReceipt = function (s) {
    return { merchant: s.merchant, bizNo: s.bizNo, paidAt: s.date + 'T' + (s.printTime || s.time || '00:00'), date: s.date, time: s.time, printTime: s.printTime, amount: s.amount, items: s.items, type: s.type, img: s.img, lines: s.lines, faded: s.faded, simple: s.simple, card: '30418852' };
  };

  /* ---------- 내보내기: CSV·XLSX ---------- */
  M.EXPORT_COLS = ['번호', '접수번호', '그룹', '사용자', '결제일', '가맹점', '사업자번호', '품목', '지출 유형', '금액', '공급가액', '부가세(공제액)', '원천세', '실지급액', '상태', '처리자', '처리일'];
  M.exportRows = function (list) {
    return list.map(function (r, i) {
      var g = M.group(r.groupId), u = M.user(r.userId), c = r.calc || M.calc(r.amount, r.type);
      var done = r.history.filter(function (h) { return h.action === 'approved' || h.action === 'rejected' || h.action === 'needs-fix'; })[0];
      return [i + 1, r.id, g ? g.name : '', u ? u.name : '', M.date(r.paidAt), r.merchant, r.bizNo, r.items, M.typeLabel(r.type), r.amount, c.supply, c.deduct, c.withholding, c.net, M.STATUS[M.statusOf(r)], done ? done.who : '', done ? M.date(done.at) : ''];
    });
  };
  M.csv = function (rows) {
    var q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return '\ufeff' + [M.EXPORT_COLS].concat(rows).map(function (r) { return r.map(q).join(','); }).join('\r\n');
  };
  M.download = function (name, data, type) {
    var blob = data instanceof Blob ? data : new Blob([data], { type: type || 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  };

  /* 최소 XLSX(무압축 ZIP + inlineStr) */
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], off = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, 0, true); h.setUint16(12, 0x5A21, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
      h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, 0, true); c.setUint16(14, 0x5A21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    });
    var csize = central.reduce(function (s, p) { return s + p.length; }, 0);
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  M.xlsx = function (rows, sheetName) {
    var x = function (v) { return M.esc(v).replace(/&#39;/g, '&apos;'); };
    var col = function (i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
    var all = [M.EXPORT_COLS].concat(rows);
    var sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
      all.map(function (r, ri) {
        return '<row r="' + (ri + 1) + '">' + r.map(function (v, ci) {
          var ref = col(ci) + (ri + 1);
          return typeof v === 'number' ? '<c r="' + ref + '"><v>' + v + '</v></c>' : '<c r="' + ref + '" t="inlineStr"><is><t>' + x(v) + '</t></is></c>';
        }).join('') + '</row>';
      }).join('') + '</sheetData></worksheet>';
    return zip([
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + x(sheetName || '증빙 목록') + '" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>' },
      { name: 'xl/worksheets/sheet1.xml', data: sheet }
    ]);
  };

  /* ---------- 사진 압축(긴 변 1,280px · JPEG 0.7) ---------- */
  M.compress = function (file, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var s = Math.min(1, 1280 / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        var url = c.toDataURL('image/jpeg', 0.7);
        var after = Math.round(url.length * 0.75);
        // 줄인 결과가 원본보다 크면 원본을 그대로 저장한다
        if (after >= file.size && /^data:image\/(jpeg|png|webp)/.test(fr.result)) cb(null, { url: fr.result, before: file.size, after: file.size, kept: true, w: img.width, h: img.height, name: file.name });
        else cb(null, { url: url, before: file.size, after: after, w: c.width, h: c.height, name: file.name });
      };
      img.onerror = function () { cb(new Error('이미지를 읽을 수 없습니다.')); };
      img.src = fr.result;
    };
    fr.onerror = function () { cb(new Error('파일을 읽을 수 없습니다.')); };
    fr.readAsDataURL(file);
  };
  M.bytes = function (n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB'; };

})(window);
