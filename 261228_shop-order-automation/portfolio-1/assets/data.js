/* 하루곳간 주문센터 — 샘플 데이터 한 벌 + 상태 저장(index.html·admin.html 공용).
   모든 숫자(홈·목록·이력·리포트·출고)는 여기 state.orders / state.history 를 세어 만든다. */
(function (root) {
  'use strict';
  var KEY = 'hg.v1', SKEY = 'hg.session';
  var START_CLOCK = mins(28, 14, 20);   // 시연 시작 시각 2026.12.28 14:20
  var TODAY = 28;
  // 자동 수집 일정 — 안내 문구·홈 회차·다음 수집·실패 기록이 모두 여기서 계산된다
  var SCHEDULE = [8, 11, 15];
  var FAIL = { at: (27 - 1) * 1440 + 15 * 60 };   // 어제 15:00 회차 스마트스토어 수집 실패(인증 만료)
  // 출고 양식 이름·파일 이름 — 지난 생성 기록과 오늘 내려받기가 같은 정의를 쓴다
  var FORM_META = {
    invoice: { name: '송장(엑셀·구글 시트)', short: '송장' },
    logistics: { name: '물류사 출고 요청서', short: '물류사' },
    ship_godo: { name: '발송처리 · 고도몰', short: '발송처리_고도몰', channel: 'godo' },
    ship_smartstore: { name: '발송처리 · 스마트스토어', short: '발송처리_스마트스토어', channel: 'smartstore' }
  };

  /* ---------- 시간: 2026.12.01 00:00 기준 분 ---------- */
  function mins(d, h, m) { return (d - 1) * 1440 + h * 60 + (m || 0); }
  function dayOf(t) { return Math.floor(t / 1440) + 1; }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function dateStr(d) { return d > 31 ? '2027.01.' + p2(d - 31) : '2026.12.' + p2(d); }
  function fmt(t) { var d = dayOf(t), r = t - (d - 1) * 1440; return dateStr(d) + ' ' + p2(Math.floor(r / 60)) + ':' + p2(r % 60); }
  function fmtTime(t) { var r = t - (dayOf(t) - 1) * 1440; return p2(Math.floor(r / 60)) + ':' + p2(r % 60); }
  function fmtDay(d) { return dateStr(d); }
  function weekday(d) { return ['일', '월', '화', '수', '목', '금', '토'][(d + 1) % 7]; }
  function formFile(key, d, round) { return FORM_META[key].short + '_' + ymd(d) + '_' + round + '차.csv'; }
  // 양식별 행 수: 송장·발송처리는 주문 단위, 물류사는 상품 줄 단위
  function formRows(key, list) {
    var m = FORM_META[key]; if (m.channel) list = list.filter(function (o) { return o.channel === m.channel; });
    return key === 'logistics' ? list.reduce(function (a, o) { return a + o.processed.lines.length; }, 0) : list.length;
  }
  function ymd(d) { return d > 31 ? '202701' + p2(d - 31) : '202612' + p2(d); }

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function pick(r, a) { return a[Math.floor(r() * a.length)]; }
  function shuffle(r, a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  /* ---------- 상품: 단가 = 기준 단위당 값 × 규격 양 ---------- */
  // specs: [규격 이름, 기준 단위 양, 기준 단위당 값, SKU 끝, 규격 안 개수]
  var PRODUCTS = [
    { code: 'GR-BR', name: '유기농 현미', out: '현미(유기농)', cat: 'grain', pack: '포', base: 'kg', opt: '중량', maxQty: { '10kg': 2 }, specs: [['1kg', 1, 6400, '01', 1], ['4kg', 4, 5900, '04', 1], ['10kg', 10, 5500, '10', 1]] },
    { code: 'GR-GL', name: '무농약 햇찹쌀', out: '찹쌀(무농약)', cat: 'grain', pack: '포', base: 'kg', opt: '중량', specs: [['2kg', 2, 6900, '02', 1], ['5kg', 5, 6500, '05', 1]] },
    { code: 'NT-AL', name: '구운 아몬드', out: '아몬드(구운)', cat: 'nut', pack: '봉', base: '100g', opt: '중량', specs: [['250g', 2.5, 3200, '025', 1], ['500g', 5, 2900, '050', 1], ['1kg', 10, 2600, '100', 1]] },
    { code: 'NT-WN', name: '호두', out: '호두', cat: 'nut', pack: '봉', base: '100g', opt: '중량', specs: [['250g', 2.5, 3600, '025', 1]] },
    { code: 'NT-CS', name: '캐슈넛', out: '캐슈넛', cat: 'nut', pack: '봉', base: '100g', opt: '중량', specs: [['250g', 2.5, 3400, '025', 1]] },
    { code: 'ST-NT3', name: '견과 3종 세트', out: '견과 3종 세트', cat: 'set', pack: '세트', base: '세트', opt: '구성', specs: [['250g×3', 1, 24000, '', 1]], parts: ['NT-AL-025', 'NT-WN-025', 'NT-CS-025'] },
    { code: 'SY-MS', name: '매실청', out: '매실청', cat: 'syrup', pack: '병', base: 'L', opt: '용량', specs: [['0.5L', 0.5, 18000, '05', 1], ['1L', 1, 16500, '10', 1], ['2L', 2, 15000, '20', 1]] },
    { code: 'DF-AN', name: '국물용 멸치', out: '멸치(국물용)', cat: 'dried', pack: '봉', base: '100g', opt: '중량', specs: [['300g', 3, 4000, '03', 1], ['1kg', 10, 3500, '10', 1]] },
    { code: 'RM-CK', name: '닭가슴살 스테이크', out: '닭가슴살 스테이크', cat: 'frozen', pack: '팩', base: '팩', opt: '구성', specs: [['5팩', 5, 2400, '05', 5], ['10팩', 10, 2200, '10', 10], ['20팩', 20, 2000, '20', 20]] },
    { code: 'FR-MD', name: '제주 감귤', out: '감귤(제주)', cat: 'fruit', pack: '박스', base: 'kg', opt: '중량', maxQty: { '10kg': 2 }, specs: [['3kg', 3, 4300, '03', 1], ['5kg', 5, 3980, '05', 1], ['10kg', 10, 3590, '10', 1]] },
    { code: 'RM-GB', name: '수제 김부각', out: '김부각(수제)', cat: 'snack', pack: '봉', base: '봉', opt: '구성', specs: [['1봉(50g)', 1, 4500, '01', 1], ['3봉', 3, 4200, '03', 3]] }
  ];
  var SKU = {};
  PRODUCTS.forEach(function (p) {
    p.specs.forEach(function (s, i) {
      var sku = s[3] ? p.code + '-' + s[3] : p.code;
      SKU[sku] = { sku: sku, product: p, label: s[0], amount: s[1], per: s[2], price: Math.round(s[1] * s[2]), inner: s[4], idx: i,
        unit: s[4] > 1 ? p.base : p.pack, out: p.out + ' ' + s[0] };
    });
  });
  function smallestPrice(p) { return SKU[p.specs[0][3] ? p.code + '-' + p.specs[0][3] : p.code].price; }
  function rawName(channel, s) {
    var p = s.product;
    if (channel === 'godo') return p.name;
    if (p.specs.length === 1) return '[하루곳간] ' + p.name + ' ' + s.label;
    return '[하루곳간] ' + p.name + ' ' + p.specs.map(function (x) { return x[0]; }).join('/') + ' 골라담기';
  }
  function rawOption(channel, s) {
    var p = s.product;
    if (channel === 'godo') return p.opt + ': ' + s.label;
    if (p.specs.length === 1) return '';
    var add = s.price - smallestPrice(p);
    return '선택: ' + s.label + (add > 0 ? ' (+' + add.toLocaleString('ko-KR') + '원)' : '');
  }

  /* ---------- 사람·주소 ---------- */
  var SURN = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '류', '전', '홍', '고', '문', '양', '손', '배', '백', '허', '유', '남', '심', '노', '하', '곽', '성', '차', '주', '우', '구', '민'];
  var GIVEN = ['서연', '민준', '지우', '하준', '도현', '서윤', '예준', '지호', '수아', '지민', '은우', '하린', '시우', '유나', '건우', '채원', '현우', '지아', '우진', '다은', '선우', '예린', '주원', '소율', '민서', '태윤', '나은', '지환', '나연', '승민', '가은', '정우', '하율', '준서', '서진', '은채', '동현', '유진', '재윤', '세아', '경수', '수빈', '시윤', '아린', '태민', '연우', '지후', '다인', '준혁', '채윤', '성민', '혜원', '경민', '보람', '상우', '미소', '영훈', '지석', '소희', '다온'];
  function personName(i) { var s = i % 40, k = Math.floor(i / 40); return SURN[s] + GIVEN[(13 * s + 47 * k) % 60]; }
  var ROADS = ['서울 마포구 성미산로', '서울 강동구 천호대로', '서울 관악구 봉천로', '경기 성남시 분당구 정자일로', '경기 고양시 일산동구 중앙로', '인천 연수구 컨벤시아대로', '부산 해운대구 센텀중앙로', '대구 수성구 달구벌대로', '대전 유성구 대학로', '광주 서구 상무중앙로', '경기 수원시 영통구 광교중앙로', '울산 남구 삼산로', '경기 용인시 수지구 풍덕천로', '세종 한누리대로', '충북 청주시 흥덕구 대농로', '전북 전주시 완산구 홍산로'];
  var DETAILS = ['101동 1203호', '3층', '2층 201호', '504호', '1층 상가', '207동 803호', '301호', '12층 1204호', '2동 405호', '지하 1층'];

  /* ---------- 계정 ---------- */
  var ACCOUNTS = [
    { id: 'dy.park', name: '박도윤', role: 'admin', title: '출고팀장', active: true },
    { id: 'sj.yoon', name: '윤서진', role: 'admin', title: '운영 책임', active: true },
    { id: 'he.choi', name: '최하은', role: 'staff', title: '주문 담당', active: true },
    { id: 'mj.jung', name: '정민재', role: 'staff', title: '주문 담당', active: true },
    { id: 'ja.han', name: '한지아', role: 'viewer', title: '회계', active: true }
  ];
  var INVITES = [{ id: 'yr.kang', name: '강예린', role: 'staff', sent: mins(26, 10, 12) }];
  var REVIEWERS = ['dy.park', 'he.choi', 'mj.jung', 'sj.yoon'];

  /* ---------- 기준정보 ---------- */
  var EXC_TYPES = [
    { key: 'memo', name: '메모 반영 필요', cond: '주문메모에 구성·수량·포장 변경 요청이 있음', msg: '주문메모에 따라 출고 구성을 바꿔야 합니다', auto: false, tone: 'warn' },
    { key: 'combo', name: '복합 구성', cond: '세트 상품을 낱개 구성으로 펼쳐야 함', msg: '세트 구성을 펼쳐 재고를 확인해야 합니다', auto: false, tone: 'warn' },
    { key: 'address', name: '주소 오류', cond: '도로명 번호·상세주소·시군구 중 하나가 비어 있음', msg: '배송지 주소가 완전하지 않습니다', auto: false, tone: 'err' },
    { key: 'date', name: '배송일 오류', cond: '희망일이 휴무일(1/1)이거나 주문일보다 앞섬', msg: '배송 희망일을 지킬 수 없습니다', auto: false, tone: 'warn' },
    { key: 'missing', name: '필수값 누락', cond: '수령인 또는 연락처가 비어 있음', msg: '수령인 또는 연락처가 비어 있어 확정할 수 없습니다', auto: false, tone: 'err' }
  ];
  var PACKING = [
    { key: 'frozen', name: '냉동 상품 먼저 따로', desc: '닭가슴살 스테이크는 아이스박스에 담아 다른 상품과 나눕니다' },
    { key: 'glass', name: '유리병 완충 포장', desc: '매실청은 완충재로 감싸 상자 가운데에 둡니다' },
    { key: 'heavy', name: '곡물은 상자 아래', desc: '현미·찹쌀처럼 무거운 상품을 맨 아래에 둡니다' },
    { key: 'dry', name: '견과·건어물·간편식', desc: '봉지 상품은 곡물 위에 세워 담습니다' },
    { key: 'fruit', name: '과일은 맨 위', desc: '감귤 박스는 눌리지 않게 마지막에 올립니다' }
  ];
  var CAT_GROUP = { grain: 'heavy', nut: 'dry', set: 'dry', dried: 'dry', snack: 'dry', syrup: 'glass', frozen: 'frozen', fruit: 'fruit' };

  function buildRules() {
    var rules = [], n = 1;
    ['godo', 'smartstore'].forEach(function (ch) {
      Object.keys(SKU).forEach(function (k) {
        var s = SKU[k];
        rules.push({ id: 'M-' + ('00' + n).slice(-3), channel: ch, pname: rawName(ch, s), option: rawOption(ch, s), sku: s.sku, out: s.product.parts ? '세트 구성 펼침(아몬드·호두·캐슈넛 250g)' : s.out, mult: s.inner, updated: mins(3 + (n * 7) % 18, 10, 0) });
        n++;
      });
    });
    return rules;
  }

  /* ---------- 주문 생성 ---------- */
  var MEMO_OK = ['부재 시 문 앞에 놓아 주세요', '경비실에 맡겨 주세요', '배송 전 연락 부탁드립니다', '', '', '', '', ''];
  var MEMO_CASES = [
    { lines: [['ST-NT3', 1]], memo: '아몬드 빼고 호두로 바꿔 주세요', reason: '메모 요청대로 세트 구성 중 아몬드 250g을 호두 250g으로 바꿨습니다', apply: function (pl) { pl.forEach(function (l) { if (l.sku === 'NT-AL-025') { l.sku = 'NT-WN-025'; l.out = SKU['NT-WN-025'].out; l.changed = '아몬드 250g → 호두 250g'; } }); return '세트 구성 교체: 아몬드 → 호두'; } },
    { lines: [['GR-BR-04', 1], ['DF-AN-03', 1]], memo: '현미 4kg는 1kg 네 봉으로 나눠 주세요', reason: '현미 4kg 1포를 1kg 4포로 나누는 요청 — 규격이 바뀌어 금액 확인이 필요합니다', apply: function (pl) { pl.forEach(function (l) { if (l.sku === 'GR-BR-04') { l.sku = 'GR-BR-01'; l.out = SKU['GR-BR-01'].out; l.shipQty = 4; l.changed = '4kg 1포 → 1kg 4포'; } }); return '규격 분할: 현미 4kg → 1kg × 4'; } },
    { lines: [['SY-MS-10', 1], ['NT-WN-025', 2]], memo: '선물용이에요. 가격표와 영수증은 빼 주세요', reason: '선물 포장 요청 — 출고 메모에 가격표·영수증 제외를 넣었습니다', apply: function () { return '출고 메모: 가격표·영수증 제외'; } },
    { lines: [['SY-MS-05', 2], ['GR-GL-02', 1]], memo: '매실청은 깨지지 않게 따로 포장 부탁드려요', reason: '유리병 별도 포장 요청 — 포장 기준 2순위(유리병 완충)로 나눴습니다', apply: function () { return '출고 메모: 유리병 완충 포장, 따로 담기'; } },
    { lines: [['FR-MD-05', 2]], memo: '감귤은 한 박스만 보내 주세요. 두 개 잘못 눌렀어요', reason: '수량 정정 요청 — 출고 수량을 2박스에서 1박스로 줄였습니다(결제 금액 차이 확인 필요)', apply: function (pl) { pl.forEach(function (l) { if (l.sku === 'FR-MD-05') { l.shipQty = 1; l.changed = '2박스 → 1박스'; } }); return '수량 정정: 감귤 5kg 2 → 1'; } },
    { lines: [['ST-NT3', 2]], memo: '세트에서 캐슈넛 대신 아몬드로 넣어 주세요', reason: '메모 요청대로 세트 구성 중 캐슈넛 250g을 아몬드 250g으로 바꿨습니다', apply: function (pl) { pl.forEach(function (l) { if (l.sku === 'NT-CS-025') { l.sku = 'NT-AL-025'; l.out = SKU['NT-AL-025'].out; l.changed = '캐슈넛 250g → 아몬드 250g'; } }); return '세트 구성 교체: 캐슈넛 → 아몬드'; } },
    { lines: [['RM-CK-10', 1], ['RM-GB-03', 1]], memo: '닭가슴살은 다른 상품과 따로 포장해 주세요', reason: '냉동 상품 분리 요청 — 포장 기준 1순위와 같아 그대로 반영했습니다', apply: function () { return '출고 메모: 냉동 상품 따로 포장'; } }
  ];

  // 지난 날짜 검수에서 담당자가 메모 유형 주문을 고친 내용 — 그 주문의 메모 요청과 AI가 반영한 출고 메모(o.processed.memoApplied)에서 만든다
  var MEMO_EDITS = {
    '아몬드 빼고 호두로 바꿔 주세요': ['세트 상자 대신 낱개 봉투로 포장', '호두 2봉이 세트 상자 칸에 맞지 않아 포장 방식 변경'],
    '현미 4kg는 1kg 네 봉으로 나눠 주세요': [null, '규격 변경 차액 고객 확인'],
    '선물용이에요. 가격표와 영수증은 빼 주세요': ['선물 포장지 동봉', '선물용 요청이라 포장지 추가'],
    '매실청은 깨지지 않게 따로 포장 부탁드려요': ['에어캡 2겹', '유리병 요청에 맞춰 완충재 보강'],
    '감귤은 한 박스만 보내 주세요. 두 개 잘못 눌렀어요': [null, '수량 정정분 부분 환불 접수'],
    '세트에서 캐슈넛 대신 아몬드로 넣어 주세요': ['세트 상자 대신 낱개 봉투로 포장', '아몬드 2봉이 세트 상자 칸에 맞지 않아 포장 방식 변경'],
    '닭가슴살은 다른 상품과 따로 포장해 주세요': ['아이스팩 2개 추가', '냉동 상품 따로 포장 요청에 맞춰 보냉 보강']
  };
  function memoEdit(o) {
    var m = MEMO_EDITS[o.raw.memo], before = o.processed.memoApplied, add = m[0];
    if (!add && /현미/.test(o.raw.memo)) add = '차액 ' + (SKU['GR-BR-01'].price * 4 - SKU['GR-BR-04'].price).toLocaleString('ko-KR') + '원 고객 부담 동의';
    if (!add && /감귤/.test(o.raw.memo)) add = '1박스 ' + SKU['FR-MD-05'].price.toLocaleString('ko-KR') + '원 부분 환불 접수';
    return { field: '출고 메모', before: before, after: before + ' · ' + add, note: m[1] };
  }
  // 주소 오류 수정 — 오류 종류(o._addr.v)에 맞춰 빠진 부분만 채운다
  function addressEdit(o) {
    var a = o._addr, before = o.raw.address.trim(), after, note;
    if (a.v === 0) { after = a.road + ' ' + a.num + ' ' + a.det; note = '고객 통화로 도로명 번호·상세주소 확인'; }
    else if (a.v === 1) { after = before + ' ' + (3 + o.idx % 9) + '0' + (1 + o.idx % 4) + '호'; note = '고객 통화로 호수 확인'; }
    else { after = a.road + ' ' + a.num + ' ' + a.det; note = '도로명으로 시·군·구 찾아 보충'; }
    return { field: '배송지', before: before, after: after, note: note };
  }
  // 배송일 오류 수정 — 수정 전 값은 주문의 실제 희망일
  function dateEdit(o, k) {
    var before = fmtDay(o.raw.hope);
    if (o.raw.hope === 32) return k % 2 ? { field: '배송 희망일', before: before, after: fmtDay(31), note: '휴무일 → 하루 앞당김(고객 동의)' } : { field: '배송 희망일', before: before, after: fmtDay(33), note: '휴무일 → 다음 영업일' };
    return { field: '배송 희망일', before: before, after: fmtDay(dayOf(o.collected_at) + 1), note: '입력 실수로 확인 — 가장 빠른 출고일로' };
  }

  function lineOf(channel, sku, qty) {
    var s = SKU[sku];
    return { sku: sku, pname: rawName(channel, s), option: rawOption(channel, s), qty: qty, price: s.price, amount: s.price * qty };
  }
  function process(order, rulesIdx) {
    var pl = [];
    order.raw.lines.forEach(function (l) {
      var rule = rulesIdx[order.channel + '|' + l.pname + '|' + l.option];
      var s = SKU[rule ? rule.sku : l.sku];
      if (s.product.parts) {
        s.product.parts.forEach(function (ps) { pl.push({ sku: ps, out: SKU[ps].out, shipQty: l.qty, unit: SKU[ps].unit, rule: rule ? rule.id : '', fromSet: true }); });
      } else {
        pl.push({ sku: s.sku, out: s.out, shipQty: l.qty * (rule ? rule.mult : s.inner), unit: s.unit, rule: rule ? rule.id : '' });
      }
    });
    return pl;
  }

  function mergeLines(pl) {
    var out = [];
    pl.forEach(function (l) {
      var same = out.filter(function (x) { return x.sku === l.sku; })[0];
      if (same) { same.shipQty += l.shipQty; if (l.changed) same.changed = l.changed; } else out.push(l);
    });
    return out;
  }
  function makeOrder(o, r, type, memoCase, rulesIdx) {
    var lines = [];
    if (memoCase) {
      lines = memoCase.lines.map(function (x) { return lineOf(o.channel, x[0], x[1]); });
    } else {
      var n = r() < 0.55 ? 1 : (r() < 0.8 ? 2 : 3);
      var used = {};
      var pool = Object.keys(SKU).filter(function (k) { return k !== 'ST-NT3'; });
      if (type === 'combo') { var q0 = r() < 0.6 ? 1 : 2; lines.push(lineOf(o.channel, 'ST-NT3', q0)); used['ST-NT3'] = 1; used['ST'] = 1; n = Math.max(1, n - 1); }
      while (lines.length < n + (type === 'combo' ? 1 : 0)) {
        var k = pick(r, pool), s = SKU[k];
        if (used[s.product.code]) continue;
        used[s.product.code] = 1;
        var mx = (s.product.maxQty && s.product.maxQty[s.label]) || 3;
        lines.push(lineOf(o.channel, k, 1 + Math.floor(r() * mx)));
      }
      if (type === 'combo' && lines.length > 2) lines.length = 2;
    }
    var road = pick(r, ROADS), num = 10 + Math.floor(r() * 290), det = pick(r, DETAILS);
    o.raw = {
      lines: lines,
      memo: memoCase ? memoCase.memo : (type ? '' : pick(r, MEMO_OK)),
      recipient: o.recipient, phone: '010-' + (2000 + Math.floor(r() * 7999)) + '-' + (1000 + Math.floor(r() * 8999)),
      address: road + ' ' + num + ' ' + det,
      hope: Math.min(dayOf(o.collected_at) + 1 + Math.floor(r() * 3), 34)
    };
    o.total = lines.reduce(function (a, l) { return a + l.amount; }, 0);
    o.processed = { lines: process(o, rulesIdx), memoApplied: '', errors: [] };
    o.ai = { decision: type ? 'review' : 'auto', type: type || '', reason: '', confidence: 0, input: ['채널 상품명', '옵션명', '수량', '주문메모', '배송 희망일'], excluded: ['수령인', '연락처', '주소'] };
    if (!type) {
      o.ai.confidence = 0.91 + Math.floor(r() * 9) / 100;
      o.ai.reason = o.raw.memo ? '배송 메모(“' + o.raw.memo + '”)는 출고 구성에 영향이 없어 매핑 규칙대로 확정했습니다' : '모든 줄이 매핑 규칙과 일치하고 메모가 없어 그대로 확정했습니다';
      o.processed.memoApplied = o.raw.memo ? '배송 메모로 전달' : '';
    } else {
      o.ai.confidence = { memo: 0.74, combo: 0.81, address: 0.66, date: 0.7, missing: 0.62 }[type] + Math.floor(r() * 7) / 100;
      if (type === 'memo') { o.processed.memoApplied = memoCase.apply(o.processed.lines); o.processed.lines = mergeLines(o.processed.lines); o.ai.reason = memoCase.reason; }
      if (type === 'combo') { o.ai.reason = '세트 상품을 아몬드·호두·캐슈넛 250g으로 펼쳤습니다 — 낱개 재고와 맞는지 확인이 필요합니다'; o.processed.memoApplied = ''; }
      if (type === 'address') {
        var v = o.idx % 3; o._addr = { v: v, road: road, num: num, det: det };
        o.raw.address = v === 0 ? road + ' ' : v === 1 ? road + ' ' + num + ' 207동' : road.split(' ').slice(-1)[0] + ' ' + num + ' ' + det;
        o.processed.errors.push({ field: 'address', text: v === 0 ? '도로명 번호와 상세주소가 없습니다' : v === 1 ? '동은 있으나 호수가 없습니다' : '시·군·구가 없습니다' });
        o.ai.reason = '주소 형식 검사(규칙)에서 걸렸습니다 — 주소는 AI에 보내지 않습니다';
      }
      if (type === 'date') {
        var od = dayOf(o.ordered_at);
        o.raw.hope = o.idx % 2 === 0 ? 32 : od - 3;
        o.processed.errors.push({ field: 'hope', text: o.raw.hope === 32 ? '2027.01.01은 택배 휴무일입니다' : '희망일이 주문일보다 앞섭니다' });
        o.ai.reason = o.raw.hope === 32 ? '희망일이 휴무일이라 다음 영업일(2026.12.31 또는 2027.01.02) 중 고객 확인이 필요합니다' : '희망일이 주문일 이전 날짜입니다 — 입력 실수로 보여 가장 빠른 출고일로 제안합니다';
      }
      if (type === 'missing') {
        if (o.idx % 3 === 2) { o.raw.recipient = ''; o.processed.errors.push({ field: 'recipient', text: '수령인이 비어 있습니다' }); }
        else { o.raw.phone = ''; o.processed.errors.push({ field: 'phone', text: '연락처가 비어 있습니다' }); }
        o.ai.reason = '필수값 검증에서 걸려 확정할 수 없습니다 — 채널 주문서에서 확인해 입력하세요';
      }
    }
  }

  // 지난 13일 + 오늘. n = 주문 수, rv = 검수 건수, mis = 자동확정 오분류 수
  var PAST = [
    { d: 15, n: 23, rv: 9, mis: 1 }, { d: 16, n: 21, rv: 8, mis: 0 }, { d: 17, n: 25, rv: 10, mis: 1 }, { d: 18, n: 22, rv: 8, mis: 0 },
    { d: 19, n: 18, rv: 7, mis: 1 }, { d: 20, n: 16, rv: 6, mis: 0 }, { d: 21, n: 27, rv: 11, mis: 1 },
    { d: 22, n: 24, rv: 8, mis: 1 }, { d: 23, n: 22, rv: 7, mis: 0 }, { d: 24, n: 26, rv: 9, mis: 1 }, { d: 25, n: 8, rv: 2, mis: 0 },
    { d: 26, n: 19, rv: 6, mis: 1 }, { d: 27, n: 17, rv: 6, mis: 0 }
  ];
  var TYPES = ['memo', 'combo', 'address', 'date', 'missing'];
  var TODAY_TYPES = ['memo', 'combo', 'address', 'memo', 'date', 'combo', 'missing', 'memo', 'address', 'combo', 'memo', 'date', 'combo', 'missing', 'memo', 'address', 'combo', 'memo', 'date', 'missing', 'combo', 'address', 'memo'];
  var MIS_CASES = [
    { memo: '감귤은 1박스만 보내 주세요', lines: [['FR-MD-05', 2]], field: '출고 수량', before: '감귤(제주) 5kg 2박스', after: '감귤(제주) 5kg 1박스', note: '메모의 수량 정정 요청을 배송 메모로 보고 지나침' },
    { memo: '20팩짜리로 바꿔 주실 수 있나요', lines: [['RM-CK-10', 1]], field: '출고 상품', before: '닭가슴살 스테이크 10팩', after: '닭가슴살 스테이크 20팩', note: '규격 변경 요청을 문의로 분류함' },
    { memo: '받는 곳을 회사로 바꿔요: 정자일로 95 4층', lines: [['GR-GL-05', 1], ['DF-AN-10', 1]], field: '배송지', before: '기존 주소', after: '경기 성남시 분당구 정자일로 95 4층', note: '메모 속 주소 변경을 배송 메모로 처리함' },
    { memo: '아몬드 500g 말고 1kg로요', lines: [['NT-AL-050', 1]], field: '출고 상품', before: '아몬드(구운) 500g', after: '아몬드(구운) 1kg', note: '규격 변경 메모를 놓침' },
    { memo: '매실청 한 병만요', lines: [['SY-MS-10', 2]], field: '출고 수량', before: '매실청 1L 2병', after: '매실청 1L 1병', note: '수량 정정 메모를 놓침' },
    { memo: '김부각 3봉짜리로 부탁해요', lines: [['RM-GB-01', 1]], field: '출고 상품', before: '김부각(수제) 1봉(50g)', after: '김부각(수제) 3봉', note: '규격 변경 메모를 놓침' },
    { memo: '현미 10kg 1포만', lines: [['GR-BR-10', 2]], field: '출고 수량', before: '현미(유기농) 10kg 2포', after: '현미(유기농) 10kg 1포', note: '수량 정정 메모를 놓침' }
  ];
  var EDIT_TEXT = {
    memo: [memoEdit],
    combo: [
      function (o) { return { field: '세트 구성', before: '캐슈넛 250g × ' + o.raw.lines[0].qty, after: '아몬드 250g × ' + o.raw.lines[0].qty, note: '캐슈넛 품절 — 아몬드로 대체' }; },
      function (o) { return { field: '세트 구성', before: '호두 250g × ' + o.raw.lines[0].qty, after: '호두 250g × ' + o.raw.lines[0].qty + ' (새 입고분)', note: '유통기한 짧은 재고 제외' }; }
    ],
    address: [addressEdit],
    date: [function (o) { return dateEdit(o, o.idx); }],
    missing: [
      function (o) { return { field: '연락처', before: '(비어 있음)', after: o._phone, note: '채널 주문서에서 확인 후 입력' }; },
      function (o) { return { field: '수령인', before: '(비어 있음)', after: o._recipient, note: '주문자와 같은 사람으로 확인' }; }
    ]
  };
  var HOLD_REASONS = ['고객에게 교체 여부 확인 중', '재고 입고 시각 확인 중', '채널 문의 답변 대기'];

  function seed() {
    var r = rng(20261228);
    function failBatch() { return { id: 'B-' + ymd(dayOf(FAIL.at)) + '-' + fmtTime(FAIL.at).replace(':', '') + '-SS', at: FAIL.at, channelCounts: { godo: 0, smartstore: 0 }, result: 'fail', failChannel: 'smartstore', failText: (dayOf(FAIL.at) === TODAY - 1 ? '어제' : fmtDay(dayOf(FAIL.at))) + ' ' + fmtTime(FAIL.at) + ' 수집 실패(인증 만료) — 스마트스토어 인증이 만료됐습니다', orderIds: [] }; }
    var rules = buildRules(), rulesIdx = {};
    rules.forEach(function (x) { rulesIdx[x.channel + '|' + x.pname + '|' + x.option] = x; });
    var orders = [], history = [], batches = [], exportsLog = [], person = 0, hseq = 0, typeCursor = 0, misCursor = 0, nonForced = 0, editVar = {};
    function H(e) { e.seq = ++hseq; history.push(e); return e; }
    // 자동확정은 수집 회차마다 한 줄로 남긴다(주문별 판단은 주문 기록의 ai에 있음)
    var autoRows = {};
    function autoLog(o) {
      var r0 = autoRows[o.batch];
      if (!r0) { r0 = autoRows[o.batch] = H({ at: o.confirmed_at, type: 'auto', orderId: null, channel: '', actor: 'ai', batch: o.batch, count: 0, confSum: 0, ids: [] }); }
      r0.count++; r0.confSum += o.ai.confidence; r0.ids.push(o.id); r0.at = Math.max(r0.at, o.confirmed_at);
      r0.text = fmtTime(o.collected_at) + ' 수집분 ' + r0.count + '건 자동확정 · 평균 신뢰도 ' + Math.round(r0.confSum / r0.count * 100) + '%';
    }

    function dayOrders(d, plan) {
      // plan: [{time, godo, ss, rvGodo, rvSs}]
      var seq = 0;
      plan.forEach(function (b) {
        var slots = [];
        for (var i = 0; i < b.godo; i++) slots.push({ ch: 'godo', rv: i < b.rvGodo });
        for (var j = 0; j < b.ss; j++) slots.push({ ch: 'smartstore', rv: j < b.rvSs });
        shuffle(r, slots);
        var prev = b.prev, times = slots.map(function () { return prev + 5 + Math.floor(r() * (b.time - prev - 10)); }).sort(function (a, b2) { return a - b2; });
        var batch = { id: 'B-' + ymd(d) + '-' + fmtTime(b.time).replace(':', ''), at: b.time, channelCounts: { godo: b.godo, smartstore: b.ss }, result: 'ok', orderIds: [] };
        slots.forEach(function (sl, k) {
          seq++;
          var o = { id: 'HG-' + ymd(d) + '-' + ('000' + seq).slice(-4), idx: orders.length, channel: sl.ch, ordered_at: times[k], collected_at: b.time, batch: batch.id, recipient: personName(person++) };
          o.ai_at = b.time + 1 + Math.floor(r() * 3);
          o.assignee = sl.ch === 'godo' ? 'he.choi' : 'mj.jung';
          o._rv = sl.rv;
          orders.push(o); batch.orderIds.push(o.id);
          b.list.push(o);
        });
        batches.push(batch);
      });
    }

    // 지난 13일
    PAST.forEach(function (day) {
      var d = day.d, n = day.n;
      var b1 = Math.round(n * 0.4), b2 = Math.round(n * 0.35), b3 = n - b1 - b2;
      var rv1 = Math.round(day.rv * 0.4), rv2 = Math.round(day.rv * 0.35), rv3 = day.rv - rv1 - rv2;
      var list = [];
      var S = SCHEDULE, last = S[S.length - 1];
      var plan = [[mins(d, S[0]), b1, rv1, mins(d - 1, last)], [mins(d, S[1]), b2, rv2, mins(d, S[0])], [mins(d, S[2]), b3, rv3, mins(d, S[1])]].map(function (x) {
        var g = Math.round(x[1] * 0.42), rg = Math.min(g, Math.round(x[2] * 0.4));
        if (x[0] === FAIL.at) { g = x[1]; rg = x[2]; }   // 스마트스토어 수집이 실패한 회차는 고도몰 주문만 들어온다
        return { time: x[0], godo: g, ss: x[1] - g, rvGodo: rg, rvSs: x[2] - rg, prev: x[3], list: list };
      });
      dayOrders(d, plan);
      if (d === dayOf(FAIL.at)) batches.push(failBatch());
      var misLeft = day.mis, exportAt = mins(d, 17, 0);
      list.forEach(function (o) {
        if (o._rv) {
          var type = TYPES[typeCursor++ % 5];
          var memoCase = type === 'memo' ? MEMO_CASES[(typeCursor + o.idx) % MEMO_CASES.length] : null;
          makeOrder(o, r, type, memoCase, rulesIdx);
          o._phone = '010-' + (3000 + o.idx * 7 % 6000) + '-' + (1000 + o.idx * 13 % 8000);
          o._recipient = personName(o.idx + 300);
          o.assignee = REVIEWERS[o.idx % 4];
          o.confirmed_at = o.collected_at + 12 + Math.floor(r() * 84);
          var forced = type === 'address' || type === 'missing';
          var edit = forced || ((nonForced++ * 9) % 23 < 9);
          if (type === 'memo' && o.idx % 5 === 0) {
            H({ at: o.collected_at + 6, type: 'hold', orderId: o.id, channel: o.channel, actor: o.assignee, text: '보류: ' + HOLD_REASONS[o.idx % 3] });
            o.confirmed_at = Math.max(o.confirmed_at, o.collected_at + 40);
          }
          if (edit) {
            var vs = EDIT_TEXT[type]; editVar[type] = (editVar[type] || 0) + 1;
            var c = vs[editVar[type] % vs.length](o);
            if (type === 'missing') { if (o.raw.phone === '') { c = vs[0](o); o.raw.phone = o._phone; } else { c = vs[1](o); o.raw.recipient = o._recipient; } }
            o.final = c;
            if (type === 'memo') o.processed.memoApplied = c.after;
            o.status = 'exported';
            H({ at: o.confirmed_at, type: 'edit', orderId: o.id, channel: o.channel, actor: o.assignee, field: c.field, before: c.before, after: c.after, text: c.note });
          } else {
            o.status = 'exported';
            H({ at: o.confirmed_at, type: 'confirm', orderId: o.id, channel: o.channel, actor: o.assignee, text: 'AI 판단 그대로 확정' + (type === 'memo' ? ' — ' + o.processed.memoApplied : '') });
          }
          o.reviewed = edit ? 'edit' : 'confirm';
        } else {
          var mis = null;
          if (misLeft > 0 && o.collected_at === mins(d, 11)) { mis = MIS_CASES[misCursor++ % MIS_CASES.length]; misLeft--; }
          makeOrder(o, r, '', mis ? { lines: mis.lines, memo: mis.memo, reason: '', apply: function () { return ''; } } : null, rulesIdx);
          if (mis) {
            o.ai.decision = 'auto'; o.ai.type = ''; o.ai.confidence = 0.9 + (o.idx % 4) / 100;
            o.ai.reason = '메모를 배송 메모로 보고 매핑 규칙대로 확정했습니다'; o.processed.memoApplied = '배송 메모로 전달';
          }
          o.confirmed_at = o.ai_at + 1;
          o.status = 'exported';
          autoLog(o);
          if (mis) {
            o.misclassified = { field: mis.field, before: mis.before, after: mis.after, note: mis.note, by: REVIEWERS[o.idx % 4] };
            if (mis.field === '배송지') o.misclassified.before = o.raw.address;
            H({ at: o.confirmed_at + 70 + (o.idx % 30), type: 'edit', orderId: o.id, channel: o.channel, actor: o.misclassified.by, field: mis.field, before: o.misclassified.before, after: mis.after, text: '자동확정 오류 바로잡음 — ' + mis.note });
          }
        }
        o.exported_at = exportAt;
        delete o._rv;
      });
      // 그날 출고 양식 4종 — 그날 출고한 주문 기록에서 행 수를 세고, 같은 기록을 이력에도 남긴다
      Object.keys(FORM_META).forEach(function (key, i) {
        var m = FORM_META[key];
        var e = { id: 'X-' + ymd(d) + '-' + i, at: exportAt + i * 2, form: key, label: m.name, rows: formRows(key, list), actor: d % 2 ? 'dy.park' : 'sj.yoon', file: formFile(key, d, 1) };
        exportsLog.push(e);
        H({ at: e.at, type: 'export', orderId: null, channel: m.channel || '', actor: e.actor, text: e.label + ' ' + e.rows + '행 내려받기', count: e.rows, exportId: e.id });
      });
    });

    // 오늘: 08:00 35(14+21), 11:00 29(12+17)
    var todayList = [];
    dayOrders(TODAY, [
      { time: mins(28, SCHEDULE[0]), godo: 14, ss: 21, rvGodo: 5, rvSs: 8, prev: mins(27, SCHEDULE[2]), list: todayList },
      { time: mins(28, SCHEDULE[1]), godo: 12, ss: 17, rvGodo: 4, rvSs: 6, prev: mins(28, SCHEDULE[0]), list: todayList }
    ]);
    var rvIdx = 0, memoIdx = 0;
    todayList.forEach(function (o) {
      if (o._rv) {
        var type = TODAY_TYPES[rvIdx];
        makeOrder(o, r, type, type === 'memo' ? MEMO_CASES[memoIdx++] : null, rulesIdx);
        o.assignee = REVIEWERS[rvIdx % 4];
        o.status = 'needs_review';
        rvIdx++;
      } else {
        makeOrder(o, r, '', null, rulesIdx);
        o.confirmed_at = o.ai_at + 1;
        o.status = 'auto_confirmed';
        autoLog(o);
      }
      delete o._rv;
    });
    H({ at: mins(28, 8, 6), type: 'assign', orderId: null, channel: '', actor: 'dy.park', text: '08:00 수집분 검수 13건 담당 배정(박도윤·최하은·정민재·윤서진)', count: 13 });
    H({ at: mins(28, 11, 5), type: 'assign', orderId: null, channel: '', actor: 'dy.park', text: '11:00 수집분 검수 10건 담당 배정', count: 10 });
    H({ at: mins(23, 16, 40), type: 'rule', orderId: null, channel: 'smartstore', actor: 'sj.yoon', text: '매핑 규칙 수정 M-' + ('00' + (rules.length - 3)).slice(-3) + ' 옵션명 표기 변경 반영' });
    H({ at: mins(26, 9, 30), type: 'rule', orderId: null, channel: '', actor: 'dy.park', text: '예외 유형 \'배송일 오류\' 감지 조건에 휴무일 2027.01.01 추가' });

    return {
      v: 2, clock: START_CLOCK, orders: orders, history: history, batches: batches, exports: exportsLog,
      rules: rules, packing: PACKING.map(function (p) { return p.key; }), excTypes: EXC_TYPES.map(function (t) { return { key: t.key, msg: t.msg, auto: t.auto }; }),
      notify: { daily: true, failure: true, weekly: false },
      accounts: ACCOUNTS.map(function (a) { return Object.assign({}, a); }), invites: INVITES.map(function (a) { return Object.assign({}, a); }),
      collectRuns: 0, sheet: null, hseq: hseq
    };
  }

  /* ---------- 상태 ---------- */
  var state = null;
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 2) { state = s; return state; } } catch (e) { /* 깨진 저장값은 새로 만든다 */ }
    state = seed(); save(); return state;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 저장 공간 부족 시 메모리 상태로 계속 */ } }
  function tick(n) { state.clock += (n || 1); return state.clock; }
  function addHistory(e) { e.seq = ++state.hseq; state.history.push(e); return e; }

  /* ---------- 세션 ---------- */
  function session() {
    var raw = localStorage.getItem(SKEY);
    if (raw === null) { localStorage.setItem(SKEY, JSON.stringify({ user: 'dy.park' })); return account('dy.park'); }
    try { var s = JSON.parse(raw); return s && s.user ? account(s.user) : null; } catch (e) { return null; }
  }
  function account(id) { return (state || load()).accounts.filter(function (a) { return a.id === id; })[0] || null; }
  function login(id, pw) {
    var a = account(id.trim());
    if (!a) return { field: 'id', error: '등록되지 않은 아이디입니다' };
    if (!a.active) return { field: 'id', error: '비활성화된 계정입니다 — 관리자에게 문의하세요' };
    if ((pw || '').length < 4) return { field: 'pw', error: '비밀번호를 4자 이상 입력하세요' };
    localStorage.setItem(SKEY, JSON.stringify({ user: a.id }));
    return { ok: true, account: a };
  }
  function logout() { localStorage.setItem(SKEY, JSON.stringify({ user: null })); }
  function nameOf(id) { if (id === 'ai') return 'AI 자동확정'; var a = account(id); return a ? a.name : id; }

  /* ---------- 집계(모두 state에서 계산) ---------- */
  function excType(key) { var base = EXC_TYPES.filter(function (t) { return t.key === key; })[0]; var st = state.excTypes.filter(function (t) { return t.key === key; })[0]; return base ? Object.assign({}, base, st || {}) : null; }
  function today() { return state.orders.filter(function (o) { return dayOf(o.collected_at) === TODAY; }); }
  function pendingList() {
    return state.orders.filter(function (o) { return o.status === 'needs_review' || o.status === 'held'; })
      .sort(function (a, b) { return (a.status === 'held') - (b.status === 'held') || a.collected_at - b.collected_at || (a.id < b.id ? -1 : 1); });
  }
  function exportTargets() {
    var t = today().filter(function (o) { return o.status === 'auto_confirmed' || o.status === 'confirmed'; });
    var order = state.packing;
    function grp(o) { return Math.min.apply(null, o.processed.lines.map(function (l) { return order.indexOf(CAT_GROUP[SKU[l.sku].product.cat]); })); }
    return t.map(function (o) { return { o: o, g: grp(o) }; }).sort(function (a, b) { return a.g - b.g || (a.o.id < b.o.id ? -1 : 1); }).map(function (x, i) { x.o._pack = i + 1; x.o._packGroup = state.packing[x.g]; return x.o; });
  }
  function homeStats() {
    var t = today();
    var g = t.filter(function (o) { return o.channel === 'godo'; }).length;
    var auto = t.filter(function (o) { return o.ai.decision === 'auto'; }).length;
    var pend = pendingList().length;
    var reviewedToday = t.filter(function (o) { return o.ai.decision === 'review' && (o.status === 'confirmed' || o.status === 'exported'); }).length;
    var lastBatch = state.batches.filter(function (b) { return b.result === 'ok' && dayOf(b.at) === TODAY; }).sort(function (a, b) { return b.at - a.at; })[0];
    var y = state.orders.filter(function (o) { return dayOf(o.collected_at) === TODAY - 1; });
    var yAuto = y.filter(function (o) { return o.ai.decision === 'auto'; }).length;
    var targets = exportTargets();
    var forms = {};
    ['invoice', 'logistics', 'ship'].forEach(function (f) { forms[f] = targets.filter(function (o) { return o.forms && (f === 'ship' ? o.forms.ship : o.forms[f]); }).length; });
    return { collected: t.length, godo: g, smartstore: t.length - g, auto: auto, pending: pend, reviewed: reviewedToday, lastBatch: lastBatch, yCollected: y.length, yAutoRate: y.length ? yAuto / y.length : 0, autoRate: t.length ? auto / t.length : 0, targets: targets.length, forms: forms, yPending: y.filter(function (o) { return o.ai.decision === 'review'; }).length };
  }
  function dayList(from, to) { var a = []; for (var d = from; d <= to; d++) a.push(d); return a; }
  function dailySeries(days) {
    return days.map(function (d) {
      var os = state.orders.filter(function (o) { return dayOf(o.collected_at) === d; });
      var auto = os.filter(function (o) { return o.ai.decision === 'auto'; }).length;
      var rv = os.filter(function (o) { return o.ai.decision === 'review' && o.confirmed_at; });
      var avg = rv.length ? rv.reduce(function (s, o) { return s + (o.confirmed_at - o.collected_at); }, 0) / rv.length : null;
      return { d: d, n: os.length, auto: auto, rate: os.length ? auto / os.length : null, avg: avg, reviewed: rv.length };
    });
  }
  function accuracy(from, to) {
    var os = state.orders.filter(function (o) { var d = dayOf(o.collected_at); return d >= from && d <= to; });
    var auto = os.filter(function (o) { return o.ai.decision === 'auto'; });
    var autoDone = auto.filter(function (o) { return o.status === 'exported'; });
    var mis = autoDone.filter(function (o) { return o.misclassified; });
    var rv = os.filter(function (o) { return o.ai.decision === 'review'; });
    var rvDone = rv.filter(function (o) { return o.confirmed_at; });
    var avg = rvDone.length ? rvDone.reduce(function (s, o) { return s + (o.confirmed_at - o.collected_at); }, 0) / rvDone.length : 0;
    function byCh(list, ch) { return list.filter(function (o) { return o.channel === ch; }).length; }
    return {
      total: os.length, auto: auto.length, autoRate: os.length ? auto.length / os.length : 0,
      autoDone: autoDone.length, mis: mis.length, accuracy: autoDone.length ? (autoDone.length - mis.length) / autoDone.length : 0,
      review: rv.length, reviewRate: os.length ? rv.length / os.length : 0, avg: avg, reviewedDone: rvDone.length,
      ch: { godo: { total: byCh(os, 'godo'), auto: byCh(auto, 'godo'), review: byCh(rv, 'godo'), mis: byCh(mis, 'godo'), autoDone: byCh(autoDone, 'godo') },
            smartstore: { total: byCh(os, 'smartstore'), auto: byCh(auto, 'smartstore'), review: byCh(rv, 'smartstore'), mis: byCh(mis, 'smartstore'), autoDone: byCh(autoDone, 'smartstore') } }
    };
  }
  function cases(from, to) {
    var out = [];
    state.orders.forEach(function (o) {
      var d = dayOf(o.collected_at); if (d < from || d > to) return;
      if (o.misclassified) out.push({ kind: 'mis', o: o, at: o.confirmed_at, field: o.misclassified.field, ai: o.misclassified.before, final: o.misclassified.after, note: o.misclassified.note, by: o.misclassified.by });
      else if (o.final && o.ai.decision === 'review') out.push({ kind: 'edit', o: o, at: o.confirmed_at, field: o.final.field, ai: o.final.before, final: o.final.after, note: o.final.note, by: o.assignee });
    });
    return out.sort(function (a, b) { return (a.kind === 'mis' ? 0 : 1) - (b.kind === 'mis' ? 0 : 1) || b.at - a.at; });
  }
  // 적용 건수 = 그 규칙으로 가공된 주문 수(규칙 추가 직후 '다시 가공' 건수와 같은 계산)
  function ruleUse(rule) {
    return state.orders.filter(function (o) { return o.processed.lines.some(function (l) { return l.rule === rule.id; }); }).length;
  }
  function schedule() {
    var now = state.clock, d = dayOf(now), runs = SCHEDULE.map(function (h) { return mins(d, h); });
    var autoDone = state.batches.filter(function (b) { return dayOf(b.at) === d && !b.manual && b.result !== 'fail'; }).length;
    var manual = state.batches.filter(function (b) { return dayOf(b.at) === d && b.manual; }).length;
    var next = runs.filter(function (t) { return t > now; })[0];
    return { hours: SCHEDULE.map(function (h) { return p2(h) + ':00'; }), total: SCHEDULE.length, autoDone: autoDone, manual: manual, next: next ? fmtTime(next) : '내일 ' + p2(SCHEDULE[0]) + ':00' };
  }
  function historySorted() { return state.history.slice().sort(function (a, b) { return b.at - a.at || b.seq - a.seq; }); }
  function order(id) { return state.orders.filter(function (o) { return o.id === id; })[0] || null; }

  /* ---------- 변경 ---------- */
  function confirmOrder(id, actor, edits) {
    var o = order(id); if (!o || (o.status !== 'needs_review' && o.status !== 'held')) return null;
    var at = tick(1);
    o.prev = { status: o.status, raw: JSON.parse(JSON.stringify(o.raw)), processed: JSON.parse(JSON.stringify(o.processed)) };
    o.status = 'confirmed'; o.confirmed_at = at; o.confirmedBy = actor;
    var e;
    if (edits && edits.length) {
      edits.forEach(function (x) { if (x.apply) x.apply(o); });
      o.processed.errors = [];
      o.final = { field: edits.map(function (x) { return x.field; }).join(', '), before: edits.map(function (x) { return x.before; }).join(' / '), after: edits.map(function (x) { return x.after; }).join(' / '), note: '담당자 수정 후 확정' };
      o.reviewed = 'edit';
      e = addHistory({ at: at, type: 'edit', orderId: id, channel: o.channel, actor: actor, field: o.final.field, before: o.final.before, after: o.final.after, text: '수정 후 확정' });
    } else {
      o.reviewed = 'confirm';
      e = addHistory({ at: at, type: 'confirm', orderId: id, channel: o.channel, actor: actor, text: 'AI 판단 그대로 확정' + (o.processed.memoApplied ? ' — ' + o.processed.memoApplied : '') });
    }
    save(); return e;
  }
  function undoConfirm(id, actor) {
    var o = order(id); if (!o || o.status !== 'confirmed' || !o.prev) return false;
    o.status = o.prev.status; o.raw = o.prev.raw; o.processed = o.prev.processed; delete o.prev; delete o.confirmed_at; delete o.final; delete o.reviewed; delete o.confirmedBy;
    addHistory({ at: tick(1), type: 'undo', orderId: id, channel: o.channel, actor: actor, text: '확정 되돌림 — 검수 대기로 복귀' });
    save(); return true;
  }
  function holdOrder(id, actor, reason) {
    var o = order(id); if (!o) return;
    o.status = 'held'; o.holdReason = reason;
    addHistory({ at: tick(1), type: 'hold', orderId: id, channel: o.channel, actor: actor, text: '보류: ' + reason });
    save();
  }
  function assign(ids, who, actor) {
    ids.forEach(function (id) { var o = order(id); if (o) o.assignee = who; });
    addHistory({ at: tick(1), type: 'assign', orderId: ids.length === 1 ? ids[0] : null, channel: '', actor: actor, text: (ids.length === 1 ? '' : ids.length + '건 ') + '담당 지정 → ' + nameOf(who), count: ids.length });
    save();
  }
  function collectNow(actor) {
    var r = rng(9000 + state.collectRuns);
    var at = tick(1);
    var rulesIdx = {}; state.rules.forEach(function (x) { rulesIdx[x.channel + '|' + x.pname + '|' + x.option] = x; });
    var seq = today().length;
    var slots = shuffle(r, [{ ch: 'godo', rv: 'memo' }, { ch: 'godo' }, { ch: 'godo' }, { ch: 'godo' }, { ch: 'smartstore', rv: 'address' }, { ch: 'smartstore', rv: 'combo' }, { ch: 'smartstore' }, { ch: 'smartstore' }, { ch: 'smartstore' }]);
    var batch = { id: 'B-' + ymd(TODAY) + '-' + fmtTime(at).replace(':', ''), at: at, channelCounts: { godo: 4, smartstore: 5 }, result: 'ok', orderIds: [], manual: true };
    var autoN = 0, rvN = 0, confSum = 0;
    slots.forEach(function (sl, k) {
      seq++;
      var o = { id: 'HG-' + ymd(TODAY) + '-' + ('000' + seq).slice(-4), idx: state.orders.length, channel: sl.ch, ordered_at: mins(28, 11, 10) + k * 17 + Math.floor(r() * 10), collected_at: at, batch: batch.id, recipient: personName(400 + state.orders.length) };
      o.ai_at = at; o.assignee = sl.ch === 'godo' ? 'he.choi' : 'mj.jung';
      var type = sl.rv || '';
      if (type && excType(type).auto) type = '';
      makeOrder(o, r, type, type === 'memo' ? MEMO_CASES[(state.collectRuns + 2) % MEMO_CASES.length] : null, rulesIdx);
      if (type) { o.status = 'needs_review'; o.assignee = REVIEWERS[(seq) % 4]; rvN++; }
      else { o.status = 'auto_confirmed'; o.confirmed_at = at; autoN++; confSum += o.ai.confidence; }
      state.orders.push(o); batch.orderIds.push(o.id);
    });
    if (autoN) addHistory({ at: at, type: 'auto', orderId: null, channel: '', actor: 'ai', batch: batch.id, count: autoN, text: fmtTime(at) + ' 수동 수집분 ' + autoN + '건 자동확정 · 평균 신뢰도 ' + Math.round(confSum / autoN * 100) + '%' });
    state.batches.push(batch); state.collectRuns++;
    save();
    return { batch: batch, total: slots.length, auto: autoN, review: rvN };
  }
  function retryFailed(batchId, actor) {
    var b = state.batches.filter(function (x) { return x.id === batchId; })[0]; if (!b) return null;
    b.result = 'recovered'; b.recoveredAt = tick(1); b.recoveredBy = actor;
    save(); return b;
  }
  function markForm(form, channel, actor, rows, label, file) {
    var at = tick(1);
    exportTargets().forEach(function (o) {
      if (channel && o.channel !== channel) return;
      o.forms = o.forms || {};
      if (form === 'ship') o.forms.ship = at; else o.forms[form] = at;
      if (form === 'invoice' && !o.tracking) o.tracking = '6' + String(408000000000 + o.idx * 7919).slice(0, 11);
    });
    var e = { id: 'X-' + at, at: at, form: form + (channel ? '_' + channel : ''), label: label, rows: rows, actor: actor, file: file };
    state.exports.push(e);
    addHistory({ at: at, type: 'export', orderId: null, channel: channel || '', actor: actor, text: label + ' ' + rows + '행 ' + (file ? '내려받기' : '구글 시트 반영'), count: rows, exportId: e.id });
    save(); return e;
  }
  function addRule(rule, actor) {
    var n = state.rules.length + 1;
    rule.id = 'M-' + ('00' + n).slice(-3); rule.updated = state.clock;
    state.rules.unshift(rule);
    var touched = 0;
    pendingList().forEach(function (o) {
      if (o.channel !== rule.channel) return;
      var hit = false;
      o.raw.lines.forEach(function (l) { if (l.option === rule.option && (!rule.pname || l.pname === rule.pname)) hit = true; });
      if (hit) {
        var idx = {}; state.rules.forEach(function (x) { if (!idx[x.channel + '|' + x.pname + '|' + x.option]) idx[x.channel + '|' + x.pname + '|' + x.option] = x; });
        o.raw.lines.forEach(function (l) { if (l.option === rule.option && (!rule.pname || l.pname === rule.pname)) idx[o.channel + '|' + l.pname + '|' + l.option] = rule; });
        o.processed.lines = process(o, idx); touched++;
      }
    });
    addHistory({ at: tick(1), type: 'rule', orderId: null, channel: rule.channel, actor: actor, text: '매핑 규칙 추가 ' + rule.id + ' · ' + (rule.option || rule.pname) + ' → ' + rule.out + ' (검수 대기 ' + touched + '건 다시 가공)' });
    save(); return touched;
  }

  root.HG = {
    KEY: KEY, SKEY: SKEY, TODAY: TODAY, PRODUCTS: PRODUCTS, SKU: SKU, EXC_TYPES: EXC_TYPES, PACKING: PACKING, CAT_GROUP: CAT_GROUP,
    SCHEDULE: SCHEDULE, FORM_META: FORM_META, formFile: formFile, formRows: formRows, schedule: schedule,
    mins: mins, dayOf: dayOf, fmt: fmt, fmtTime: fmtTime, fmtDay: fmtDay, weekday: weekday, ymd: ymd, dateStr: dateStr,
    load: load, save: save, get state() { return state; }, tick: tick, addHistory: addHistory, seed: seed,
    session: session, account: account, login: login, logout: logout, nameOf: nameOf,
    excType: excType, today: today, pendingList: pendingList, exportTargets: exportTargets, homeStats: homeStats,
    dayList: dayList, dailySeries: dailySeries, accuracy: accuracy, cases: cases, ruleUse: ruleUse, historySorted: historySorted, order: order,
    confirmOrder: confirmOrder, undoConfirm: undoConfirm, holdOrder: holdOrder, assign: assign, collectNow: collectNow, retryFailed: retryFailed,
    markForm: markForm, addRule: addRule, process: process, rawName: rawName, rawOption: rawOption,
    resetAll: function () { localStorage.removeItem(KEY); localStorage.removeItem(SKEY); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
