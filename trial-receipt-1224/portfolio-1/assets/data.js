/* 모아영수 — 샘플 기록 한 벌과 공통 계산(사용자·관리자 화면이 함께 씀).
 * 규칙: 금액·세금은 계산으로 만든다(합계 = 공급가액 + 부가세, 부가세 = round(공급가액 × 0.1), 원천세 = floor(지급액 × 세율 / 10) × 10).
 * 화면의 건수·합계는 모두 이 기록을 세어서 낸다. 저장 키 moa.v1 (localStorage). */
(function (root) {
  'use strict';
  var KEY = 'moa.v1';
  var BASE_DATE = '2026-12-24';

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ipOf(id) { // 계정마다 고정된 접속 대역(사무실 유선 또는 휴대폰 통신망) — 마지막 자리는 가림
    var h = 0; for (var i = 0; i < String(id).length; i++) h = (h * 31 + String(id).charCodeAt(i)) >>> 0;
    var nets = ['211.36.', '121.134.', '58.229.', '175.198.', '118.235.', '223.38.'];
    return nets[h % nets.length] + (12 + (h >>> 3) % 230) + '.*';
  }
  function addDays(d, n) { var t = new Date(d + 'T00:00:00'); t.setDate(t.getDate() + n); while (t.getDay() === 0 || t.getDay() === 6) t.setDate(t.getDate() + 1); return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function parse(s) { var p = s.split(/[-T:]/).map(Number); return new Date(p[0], p[1] - 1, p[2], p[3] || 0, p[4] || 0); }
  function addMin(s, m) { var d = parse(s); d.setMinutes(d.getMinutes() + m); return iso(d); }

  /* ---------- 금액 규칙 ---------- */
  function vatSplit(total) { // 과세: 공급가액 + round(공급가액 × 0.1) = 합계 를 만족하는 공급가액
    var s0 = Math.round(total / 1.1);
    for (var d = 0; d <= 2; d++) {
      var c = [s0 - d, s0 + d];
      for (var i = 0; i < 2; i++) { if (c[i] + Math.round(c[i] * 0.1) === total) return { supply: c[i], vat: total - c[i] }; }
    }
    return null;
  }
  function withholding(gross, rate) { // 원천세 = floor(지급액 × 세율 / 10) × 10 (세율은 % 소수 첫째 자리까지)
    var r10 = Math.round(rate * 10);
    return Math.floor(gross * r10 / 10000) * 10;
  }

  /* ---------- 사람·그룹 ---------- */
  var GROUP_NAMES = ['청소년 진로 프로그램', '어르신 방문 돌봄', '지역 아동센터 급식', '다문화 가족 한국어 교실', '장애인 활동 지원', '마을 도서관 운영',
    '청년 창업 상담', '경력 단절 여성 재취업', '방과 후 공부방', '독거 어르신 안부 확인', '발달장애 청소년 미술', '한부모 가정 상담',
    '주민 건강 걷기 모임', '노인 일자리 텃밭', '학교 밖 청소년 쉼터', '이주 노동자 법률 상담', '푸드뱅크 나눔', '저소득 가정 학습 멘토링',
    '마을 공동체 축제', '어린이 숲 체험', '시니어 디지털 교육', '청소년 오케스트라', '지역 환경 정화', '자원봉사자 교육'];
  var SUR = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '류', '전', '고', '문', '양', '손', '배', '백', '허', '남', '심', '노', '하', '곽', '성', '차', '주', '우', '민', '진', '지', '엄', '채', '원', '천', '방', '공', '현', '함', '염', '여', '추', '도', '소', '석', '선', '설', '마', '연', '위', '표', '명'];
  var GIVEN = ['서윤', '민준', '지우', '하은', '도윤', '서연', '예준', '수아', '시우', '지민', '주원', '하린', '건우', '지아', '우진', '채원', '선우', '윤서', '현우', '다은',
    '유준', '소율', '정우', '예린', '승현', '가은', '준혁', '나연', '태윤', '수빈', '재원', '은채', '민재', '서진', '동현', '혜원', '성민', '유나', '지호', '세아',
    '경수', '미경', '영숙', '정희', '상철', '순자', '명호', '은주', '재훈', '보람', '한결', '다인', '규리', '태경', '연우', '아름', '종민', '혜진', '광수', '미란'];

  /* ---------- 가맹점·품목 (업종에 맞게) ---------- */
  var SHOPS = {
    '식비': [
      { m: '한마음 분식', items: [['김밥', 3500], ['라볶이', 6000], ['돈가스', 8500], ['쫄면', 6500]] },
      { m: '다온 도시락 성수점', items: [['제육 도시락', 7900], ['치킨마요 도시락', 6900], ['불고기 도시락', 8400]] },
      { m: '골목 칼국수', items: [['바지락 칼국수', 9000], ['비빔 칼국수', 9500], ['만두', 6000]] },
      { m: '정직한 백반', items: [['오늘의 백반', 9000], ['김치찌개', 9500], ['계란말이', 7000]] },
      { m: '온기 김치찌개', items: [['김치찌개', 9000], ['부대찌개', 10000], ['공깃밥', 1000]] },
      { m: '마포 순두부집', items: [['해물 순두부', 10000], ['순두부 정식', 11000]] },
      { m: '푸른솔 한식뷔페', items: [['한식뷔페', 8000]] }
    ],
    '식비-심야': [
      { m: '새벽 국밥', items: [['돼지국밥', 9500], ['순대국', 9000], ['수육 小', 18000]] },
      { m: '한강 포차', items: [['해물파전', 16000], ['생맥주 500cc', 5000], ['어묵탕', 15000]] }
    ],
    '식비-고액': [
      { m: '청담 한우마당', items: [['한우 국밥 정식', 18000], ['육회 비빔밥', 19000]] }
    ],
    '회의비': [
      { m: '카페 오후세시', items: [['아메리카노', 4500], ['카페라테', 5000], ['허브티', 5000], ['조각 케이크', 6500]] },
      { m: '숲속 커피 대학로점', items: [['아메리카노', 4300], ['바닐라라테', 5300], ['스콘', 3800]] },
      { m: '모퉁이 베이커리', items: [['샌드위치', 6800], ['소금빵', 3200], ['오렌지주스', 5500]] },
      { m: '달빛 다과점', items: [['떡 다과 세트', 12000], ['식혜', 3000]] }
    ],
    '교통비': [
      { m: '서울 개인택시', taxFree: true, items: [['택시 요금', 0]] },
      { m: '동행 콜택시', taxFree: true, items: [['택시 요금', 0]] }
    ],
    '소모품': [
      { m: '한빛문구 종로점', items: [['A4 복사용지 500매', 6500], ['네임펜 12색', 9800], ['포스트잇 세트', 4200], ['보드마카 4색', 5600], ['클리어파일 20매', 3900]] },
      { m: '모아 오피스', items: [['토너 카트리지', 48000], ['라벨 용지', 12500], ['파일 박스', 7800]] },
      { m: '바른 인쇄소', items: [['안내문 컬러 인쇄', 450], ['현수막 1.8m', 38000], ['수료증 인쇄', 1200]] },
      { m: '생활마트 온누리', items: [['물티슈 10팩', 8900], ['종이컵 1000개', 15900], ['위생장갑', 4500], ['쓰레기봉투 50L', 9600]] },
      { m: '해솔 문구', items: [['색종이 묶음', 3000], ['스케치북', 2500], ['물감 세트', 14000], ['크레파스 24색', 6000]] }
    ]
  };
  var LECTURE = ['진로 특강', '미술 치료 수업', '한국어 수업', '디지털 기초 교육', '건강 체조 지도', '법률 상담 진행', '악기 지도', '숲 해설'];
  var IMG_BY_TYPE = { '식비': ['receipt-crumpled', 'receipt-desk-1'], '식비-심야': ['receipt-hand-tilted', 'receipt-crumpled'], '회의비': ['receipt-cafe'], '교통비': ['receipt-taxi'], '소모품': ['receipt-desk-1', 'receipt-crumpled'], '강사료': ['receipt-desk-2'] };
  var PURPOSE = { '식비': ['프로그램 참여자 점심', '봉사자 식사', '현장 활동 후 식사', '야간 상담 후 식사'], '회의비': ['월간 운영 회의', '사례 회의', '협력 기관 간담회', '보호자 면담'], '교통비': ['가정 방문 이동', '협력 기관 방문', '물품 운반'], '소모품': ['프로그램 재료 구입', '사무실 소모품', '안내문 인쇄', '행사 준비물'], '강사료': ['외부 강사 1회 수업', '특강 진행'] };
  var METHODS = ['법인카드', '개인 카드(정산)', '현금'];

  function defaultRules() {
    return [
      { id: 'r-night', name: '심야 사용', kind: 'time', from: '22:00', to: '06:00', types: ['전체'], on: true },
      { id: 'r-keyword', name: '제한 품목·업종', kind: 'keyword', words: ['주류', '맥주', '소주', '유흥', '담배'], types: ['전체'], on: true },
      { id: 'r-meal', name: '식비 1인 한도', kind: 'limit', per: 'person', amount: 15000, types: ['식비'], on: true },
      { id: 'r-meeting', name: '회의비 1건 한도', kind: 'limit', per: 'case', amount: 50000, types: ['회의비'], on: true }
    ];
  }
  function defaultTax() {
    return [
      { id: 'business', type: '강사료', income: '사업소득', rate: 3.3, from: '2026-01-01', note: '소득세 3% + 지방소득세 0.3%' },
      { id: 'other', type: '강사료(일시 사례비)', income: '기타소득', rate: 8.8, from: '2026-01-01', note: '소득세 8% + 지방소득세 0.8%' }
    ];
  }

  /* 경고 판정 — 규칙 기록으로 */
  function evalWarnings(r, rules) {
    var out = [];
    rules.forEach(function (ru) {
      if (!ru.on) return;
      if (ru.types.indexOf('전체') < 0 && ru.types.indexOf(r.type) < 0) return;
      if (ru.kind === 'time' && r.usedAt) {
        var hm = r.usedAt.slice(11, 16);
        var night = ru.from > ru.to ? (hm >= ru.from || hm < ru.to) : (hm >= ru.from && hm < ru.to);
        if (night) out.push({ rule: ru.id, label: ru.from + '~' + ru.to + ' 사용' });
      } else if (ru.kind === 'keyword') {
        var text = r.merchant + ' ' + (r.items || []).map(function (i) { return i.name; }).join(' ');
        var hit = ru.words.filter(function (w) { return w && text.indexOf(w) >= 0; });
        if (hit.length) out.push({ rule: ru.id, label: '\'' + hit[0] + '\' 포함' });
      } else if (ru.kind === 'limit') {
        var base = ru.per === 'person' ? Math.round(r.total / Math.max(1, r.headcount || 1)) : r.total;
        if (base > ru.amount) out.push({ rule: ru.id, label: (ru.per === 'person' ? '1인 ' : '1건 ') + won(ru.amount) + ' 초과' });
      }
    });
    return out;
  }

  /* ---------- 샘플 생성 ---------- */
  function seed() {
    var R = rng(20261224);
    function pick(a) { return a[Math.floor(R() * a.length)]; }
    function int(a, b) { return a + Math.floor(R() * (b - a + 1)); }
    var nameIdx = 0, usedNames = {};
    function nextName() {
      for (;;) {
        var n = SUR[(nameIdx * 7) % SUR.length] + GIVEN[(nameIdx * 13 + Math.floor(nameIdx / GIVEN.length)) % GIVEN.length];
        nameIdx++;
        if (!usedNames[n] && n[0] !== n[1]) { usedNames[n] = 1; return n; }
      }
    }
    var groups = [], users = [], admins = [];
    var RD = rng(918); // 날짜 전용 — 다른 샘플 값의 순서를 흔들지 않게 따로 둔다
    admins.push({ id: 'a-root', login: 'admin', name: '정민호', role: 'super', groupId: null, phone: '010-2471-5530', joinedAt: '2026-08-18' });
    GROUP_NAMES.forEach(function (gn, gi) {
      var gid = 'g' + pad(gi + 1);
      var mgr = { id: 'a-' + gid, login: 'mgr' + pad(gi + 1), name: nextName(), role: 'manager', groupId: gid, phone: '010-' + (3100 + gi * 37) + '-' + (4000 + gi * 211) % 10000 };
      admins.push(mgr);
      var code = ('MOA' + (gi * 7919 + 4127).toString(36).toUpperCase()).slice(0, 8);
      groups.push({ id: gid, name: gn, managerId: mgr.id, budget: 0, code: code, createdAt: gi < 9 ? addDays('2026-08-24', Math.floor(RD() * 6)) : gi < 19 ? addDays('2026-09-01', Math.floor(RD() * 9)) : addDays('2026-09-21', Math.floor(RD() * 12)) });
      mgr.joinedAt = groups[groups.length - 1].createdAt; // 사업 착수 전 1차 개설(8월 말) → 사업 시작 주(9월 초) → 추가 모집(9월 하순~10월 초)
      var n = 3 + (gi * 5) % 3; if (gi === 0) n = 5;
      for (var u = 0; u < n; u++) {
        var uid = 'u' + pad(gi + 1) + u;
        users.push({ id: uid, name: nextName(), groupId: gid, phone: '010-' + (5000 + gi * 113 + u * 7) % 10000 + '-' + (1000 + gi * 389 + u * 977) % 10000, joinedAt: addDays(groups[groups.length - 1].createdAt, 1 + Math.floor(RD() * 15)) });
      }
    });
    // 로그인 사용자: 첫 그룹 첫 사용자
    users[0].name = '이서윤'; users[0].phone = '010-4825-1907';
    var receipts = [];
    var seq = 1;
    function makeReceipt(user, type, usedAt, opt) {
      opt = opt || {};
      var key = opt.shopKey || type;
      var shop = opt.shop || (SHOPS[key] ? pick(SHOPS[key]) : null);
      var r = { id: 'R' + (2000 + seq++), userId: user.id, groupId: user.groupId, type: type, usedAt: usedAt, headcount: 1, items: [], method: pick(METHODS), purpose: pick(PURPOSE[type]), memo: '', ocr: { merchant: true, usedAt: true, total: true }, history: [] };
      if (type === '강사료') {
        var gross = opt.gross || [200000, 250000, 300000, 350000, 400000, 450000, 500000][int(0, 6)];
        var person = nextName();
        r.merchant = '강사 ' + person;
        r.items = [{ name: pick(LECTURE) + ' ' + int(1, 2) * 2 + '시간', qty: 1, price: gross }];
        r.income = opt.income || (R() < 0.8 ? 'business' : 'other');
        r.rate = r.income === 'business' ? 3.3 : 8.8;
        r.total = gross; r.supply = gross; r.vat = 0;
        r.withholding = withholding(gross, r.rate); r.net = gross - r.withholding;
        r.method = '계좌 이체'; r.bizNo = '개인(주민번호 뒷자리 비공개)';
      } else {
        r.merchant = shop.m;
        if (type === '교통비') {
          var fare = opt.fare || (int(48, 380) * 100 + int(0, 9) * 10);
          r.items = [{ name: '택시 요금', qty: 1, price: fare }];
          r.total = fare; r.supply = fare; r.vat = 0; r.taxFree = true;
        } else {
          var head = type === '식비' ? (opt.head || int(1, 6)) : (type === '회의비' ? int(2, 8) : 1);
          r.headcount = head;
          var its = opt.items || [];
          if (!its.length) {
            var lines = type === '소모품' ? int(1, 3) : (head >= 3 ? int(1, 2) : 1);
            if (type === '회의비') head = r.headcount = int(2, 6);
            var pool = shop.items.slice();
            for (var k = 0; k < lines && pool.length; k++) {
              var it = pool.splice(Math.floor(R() * pool.length), 1)[0];
              var q = type === '소모품' ? (it[1] < 2000 ? int(20, 120) : int(1, 6)) : (k === 0 ? head : int(1, 2));
              its.push({ name: it[0], qty: q, price: it[1] });
            }
          }
          r.items = its;
          var total = its.reduce(function (s, i) { return s + i.qty * i.price; }, 0);
          var sp = vatSplit(total);
          while (!sp) { its[0].price += 100; total += its[0].qty * 100; sp = vatSplit(total); }
          r.total = total; r.supply = sp.supply; r.vat = sp.vat;
        }
        r.bizNo = (100 + (seq * 37) % 800) + '-' + pad((seq * 11) % 90 + 10) + '-' + (10000 + (seq * 7919) % 89999);
      }
      r.img = opt.img || pick(IMG_BY_TYPE[key === '식비-고액' ? '식비' : key]);
      return r;
    }
    var start = parse('2026-10-01T00:00');
    var rates = {};
    users.forEach(function (user, ui) {
      var g = groups.filter(function (x) { return x.id === user.groupId; })[0];
      var mineU = user.id === 'u010', count = mineU ? 14 : int(2, 4);
      for (var c = 0; c < count; c++) {
        var day = mineU ? (c < 9 ? int(54, 83) : int(0, 53)) : int(0, 84); // 10-01 ~ 12-24
        var d = new Date(start.getTime()); d.setDate(d.getDate() + day);
        var roll = R();
        var type = roll < 0.30 ? '식비' : roll < 0.48 ? '회의비' : roll < 0.62 ? '교통비' : roll < 0.84 ? '소모품' : '강사료';
        var hour = type === '식비' ? pick([11, 12, 12, 13, 18, 19]) : int(9, 18);
        d.setHours(hour, int(0, 11) * 5);
        var usedAt = iso(d);
        if (usedAt.slice(0, 10) > BASE_DATE || (usedAt.slice(0, 10) === BASE_DATE && hour > 6)) { d.setDate(d.getDate() - 2); usedAt = iso(d); }
        receipts.push(makeReceipt(user, type, usedAt));
      }
    });
    // 규칙에 걸리는 건(각 규칙이 실제로 걸리도록) — 실제 사용자에게 배정
    var extra = [
      [users[7], '식비', '2026-12-18T23:10', { shopKey: '식비-심야', shop: SHOPS['식비-심야'][0], head: 2, items: [{ name: '돼지국밥', qty: 2, price: 9500 }, { name: '순대국', qty: 1, price: 9000 }] }],
      [users[19], '식비', '2026-12-20T22:40', { shopKey: '식비-심야', shop: SHOPS['식비-심야'][1], head: 3, items: [{ name: '해물파전', qty: 1, price: 16000 }, { name: '생맥주 500cc', qty: 3, price: 5000 }, { name: '어묵탕', qty: 1, price: 15000 }] }],
      [users[33], '식비', '2026-12-16T12:30', { shopKey: '식비-고액', shop: SHOPS['식비-고액'][0], head: 2, items: [{ name: '한우 국밥 정식', qty: 2, price: 18000 }] }],
      [users[48], '회의비', '2026-12-21T15:20', { shop: SHOPS['회의비'][3], items: [{ name: '떡 다과 세트', qty: 5, price: 12000 }, { name: '식혜', qty: 4, price: 3000 }] }],
      [users[60], '식비', '2026-11-12T23:30', { shopKey: '식비-심야', shop: SHOPS['식비-심야'][0], head: 1, items: [{ name: '순대국', qty: 1, price: 9000 }] }],
      [users[2], '회의비', '2026-12-22T16:05', { shop: SHOPS['회의비'][0], items: [{ name: '카페라테', qty: 8, price: 5000 }, { name: '조각 케이크', qty: 3, price: 6500 }] }]
    ];
    extra.forEach(function (e) { var r = makeReceipt(e[0], e[1], e[2], e[3]); if (e[2] >= '2026-12') r._pend = true; receipts.push(r); });

    var rules = defaultRules();
    receipts.forEach(function (r) { r.warnings = evalWarnings(r, rules); });

    // 제출·처리 시각, 상태 — 업무 순서대로
    var adminsBy = {}; admins.forEach(function (a) { adminsBy[a.id] = a; });
    receipts.forEach(function (r) {
      var g = groups.filter(function (x) { return x.id === r.groupId; })[0];
      var LIMIT = '2026-12-23T20:30';
      function work(t) { // 근무 시간(08:30~21:00)으로 밀기
        var hm = t.slice(11, 16);
        if (hm < '08:30') t = t.slice(0, 11) + pad(int(9, 19)) + ':' + pad(int(0, 59));
        else if (hm > '21:00') { var d = parse(t); d.setDate(d.getDate() + 1); t = iso(d).slice(0, 11) + pad(int(9, 19)) + ':' + pad(int(0, 59)); }
        return t;
      }
      var sub = work(addMin(r.usedAt, int(10, 60 * 24 * 3)));
      if (sub > LIMIT) sub = r.usedAt > '2026-12-23T08:30' ? addMin(r.usedAt, int(15, 40)) : work(addMin(LIMIT, -int(30, 600)));
      if (sub <= r.usedAt) sub = addMin(r.usedAt, int(15, 40));
      r.submittedAt = sub;
      r.history.push({ at: sub, by: r.userId, action: 'submit' });
      var dec = r.usedAt.slice(0, 7) === '2026-12';
      var roll = R();
      var status;
      if (!dec) status = roll < 0.06 ? 'rejected' : (roll < 0.16 ? 'revised-approved' : 'approved');
      else status = roll < 0.32 ? 'pending' : roll < 0.40 ? 'revise' : roll < 0.44 ? 'rejected' : (roll < 0.50 ? 'revised-approved' : 'approved');
      if (r.warnings.length && dec && status === 'approved') status = 'pending';
      if (r._pend) { status = 'pending'; delete r._pend; }
      var processor = R() < 0.65 ? g.managerId : 'a-root';
      function procAt(from) {
        var t = work(addMin(from, int(120, 60 * 24 * 4)));
        if (t > LIMIT || t <= from) { t = addMin(from, Math.max(20, Math.floor((parse(LIMIT) - parse(from)) / 60000 * R()))); }
        if (t > '2026-12-23T23:00') t = addMin(from, 20);
        return t;
      }
      if (status === 'pending') { r.status = 'pending'; return; }
      var t1 = procAt(sub);
      if (status === 'revise' || status === 'revised-approved') {
        var reason = pick(['영수증 하단 합계 부분이 잘려 있어요. 전체가 보이게 다시 찍어 주세요.', '사용 목적을 구체적으로 적어 주세요(참석자 포함).', '카드 매출전표 대신 간이영수증이에요. 매출전표를 첨부해 주세요.', '참석 인원을 적어 주세요.']);
        r.history.push({ at: t1, by: processor, action: 'revise', note: reason });
        if (status === 'revise') { r.status = 'revise'; r.reviseNote = reason; return; }
        var t2 = work(addMin(t1, int(60, 60 * 24 * 2))); if (t2 > LIMIT || t2 <= t1) t2 = addMin(t1, 40);
        r.history.push({ at: t2, by: r.userId, action: 'resubmit', note: '사진을 다시 찍어 올렸어요.' });
        var t3 = procAt(t2); if (t3 <= t2) t3 = addMin(t2, 30);
        r.history.push({ at: t3, by: processor, action: 'approve' });
        r.status = 'approved'; return;
      }
      if (status === 'rejected') {
        r.history.push({ at: t1, by: processor, action: 'reject', note: pick(['같은 영수증이 이미 제출되어 있어요(중복).', '그룹 사업과 관련 없는 지출이에요.', '개인 물품 구입으로 확인되어 지원 대상이 아니에요.']) });
        r.status = 'rejected'; return;
      }
      r.history.push({ at: t1, by: processor, action: 'approve' });
      r.status = 'approved';
    });
    // 로그인 사용자 기록: 모든 상태가 보이게 고정
    var mine = receipts.filter(function (r) { return r.userId === users[0].id; }).sort(function (a, b) { return a.usedAt < b.usedAt ? 1 : -1; });
    // 맨 최근 2건 대기, 3번째 보완 요청, 4번째 반려(12월이면)
    function force(r, st) {
      if (!r) return;
      r.history = r.history.slice(0, 1); var by = groups[0].managerId;
      var t = addMin(r.submittedAt, 300); if (t > '2026-12-23T20:30') t = addMin(r.submittedAt, 20);
      if (st === 'revise') { var note = '사용 목적을 구체적으로 적어 주세요(참석자 포함).'; r.history.push({ at: t, by: by, action: 'revise', note: note }); r.reviseNote = note; }
      if (st === 'rejected') r.history.push({ at: t, by: by, action: 'reject', note: '같은 영수증이 이미 제출되어 있어요(중복).' });
      if (st === 'approved') r.history.push({ at: t, by: by, action: 'approve' });
      r.status = st;
    }
    force(mine[0], 'pending'); force(mine[1], 'pending'); force(mine[2], 'revise'); force(mine[3], 'approved'); force(mine[5], 'rejected');
    receipts.forEach(function (r) { if (r.status !== 'revise') delete r.reviseNote; });

    // 사진: 제출 순서로 늘어놨을 때 같은 사진이 이어지지 않게
    receipts.sort(function (a, b) { return a.submittedAt < b.submittedAt ? 1 : -1; });
    var prev = '';
    receipts.forEach(function (r) {
      var key = r.type === '식비' && (r.usedAt.slice(11, 13) >= '21' || r.usedAt.slice(11, 13) < '06') ? '식비-심야' : r.type;
      var c = IMG_BY_TYPE[key];
      r.img = c.filter(function (x) { return x !== prev; })[0] || c[0];
      prev = r.img;
    });

    // 예산: 그룹마다 분기 300만 ~ 1,200만(10만 원 단위). 집행액은 승인 합계에서 계산(여기서는 예산만 정함)
    groups.forEach(function (g, gi) {
      var ap = receipts.filter(function (r) { return r.groupId === g.id && r.status === 'approved'; }).reduce(function (s, r) { return s + r.total; }, 0);
      var target = [0.32, 0.55, 0.71, 0.86, 0.94, 0.47, 0.63][gi % 7];
      var b = Math.ceil(ap / target / 100000) * 100000;
      g.budget = Math.min(12000000, Math.max(3000000, b));
    });

    // 내보내기 이력(과거 1건) — 그 시점 승인 건을 세어서
    var exports = [];
    function pastExport(at, by, groupIds, from, to, fmt) {
      var rows = receipts.filter(function (r) {
        var ap = r.history.filter(function (h) { return h.action === 'approve'; }).pop();
        return r.status === 'approved' && ap && ap.at <= at && groupIds.indexOf(r.groupId) >= 0 && r.usedAt.slice(0, 10) >= from && r.usedAt.slice(0, 10) <= to;
      });
      exports.push({ id: 'E' + (exports.length + 1), at: at, by: by, groupIds: groupIds, from: from, to: to, status: 'approved', format: fmt, count: rows.length, total: rows.reduce(function (s, r) { return s + r.total; }, 0), ids: rows.map(function (r) { return r.id; }) });
    }
    var all = groups.map(function (g) { return g.id; });
    pastExport('2026-11-03T10:12', 'a-root', all, '2026-10-01', '2026-10-31', 'csv');
    pastExport('2026-12-02T09:40', 'a-root', all, '2026-11-01', '2026-11-30', 'csv');
    pastExport('2026-12-02T09:44', 'a-root', all, '2026-11-01', '2026-11-30', 'pdf');
    exports.reverse();

    // 접근 로그 — 처리 이력과 내보내기에서 만든다
    var logs = [];
    receipts.forEach(function (r) {
      r.history.forEach(function (h) {
        if (adminsBy[h.by] && h.at >= '2026-12-15') logs.push({ at: h.at, by: h.by, action: { approve: '승인', revise: '보완 요청', reject: '반려' }[h.action], target: r.id + ' ' + r.merchant, ip: ipOf(h.by) });
      });
    });
    exports.forEach(function (e) { logs.push({ at: e.at, by: e.by, action: '내보내기', target: e.format.toUpperCase() + ' ' + e.count + '건', ip: ipOf(e.by) }); });
    ['2026-12-22T08:51', '2026-12-23T08:47', '2026-12-24T07:05'].forEach(function (t) { logs.push({ at: t, by: 'a-root', action: '로그인', target: '관리자 웹', ip: ipOf('a-root') }); });
    logs.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    // 참여일은 첫 사용일보다 늦을 수 없다(그룹 개설일 ≤ 참여일 ≤ 첫 영수증 사용일)
    var firstUse = {}; receipts.forEach(function (r) { if (!firstUse[r.userId] || r.usedAt < firstUse[r.userId]) firstUse[r.userId] = r.usedAt.slice(0, 10); });
    users.forEach(function (u) { var g = byId(groups, u.groupId); if (firstUse[u.id] && u.joinedAt > firstUse[u.id]) u.joinedAt = firstUse[u.id] < g.createdAt ? g.createdAt : firstUse[u.id]; });

    return {
      v: 1, groups: groups, users: users, admins: admins, receipts: receipts, rules: rules, tax: defaultTax(), exports: exports, logs: logs,
      session: { user: users[0].id, admin: 'a-root' }, adminView: 'a-root', clock: BASE_DATE + 'T08:00',
      notify: { status: true, revise: true, weekly: false }
    };
  }

  /* ---------- 저장 ---------- */
  var cache = null;
  function load() {
    if (cache) return cache;
    try { cache = JSON.parse(localStorage.getItem(KEY)); } catch (e) { cache = null; }
    if (!cache || cache.v !== 1) { cache = seed(); save(); }
    return cache;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { /* 저장 실패 시 메모리로 계속 */ } }
  function reset() { localStorage.removeItem(KEY); cache = null; }
  window.addEventListener('storage', function (e) { if (e.key === KEY) cache = null; });

  /* 시연 시계: 기준일 2026-12-24, 시각은 지금 시각(08:00 이전이면 08:00부터), 항상 앞으로만 간다 */
  function now() {
    var s = load();
    var d = new Date();
    var t = BASE_DATE + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (t < BASE_DATE + 'T08:00') t = BASE_DATE + 'T08:00';
    if (t <= s.clock) t = addMin(s.clock, 1);
    s.clock = t;
    return t;
  }

  /* ---------- 표기 ---------- */
  function won(n) { return (n < 0 ? '-' : '') + Math.abs(Math.round(n)).toLocaleString('ko-KR') + '원'; }
  function num(n) { return Math.round(n).toLocaleString('ko-KR'); }
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function dt(s) { if (!s) return '-'; var d = parse(s); return (d.getMonth() + 1) + '.' + pad(d.getDate()) + ' (' + DOW[d.getDay()] + ') ' + s.slice(11, 16); }
  function dtFull(s) { if (!s) return '-'; var d = parse(s); return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) + '(' + DOW[d.getDay()] + ') ' + s.slice(11, 16); }
  function dateOnly(s) { var d = parse(s); return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) + '(' + DOW[d.getDay()] + ')'; }
  var STATUS = { pending: '검수 대기', revise: '보완 요청', approved: '승인', rejected: '반려', deleted: '삭제' };
  var ACTION = { submit: '제출', resubmit: '다시 제출', revise: '보완 요청', approve: '승인', reject: '반려', delete: '삭제', cancel: '승인 취소' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]; }); }

  /* ---------- 조회 ---------- */
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function person(id) { var s = load(); return byId(s.users, id) || byId(s.admins, id); }
  function group(id) { return byId(load().groups, id); }
  function receipt(id) { return byId(load().receipts, id); }
  function spent(groupId, from, to) { // 집행액 = 그 그룹 승인 영수증 합계
    return load().receipts.filter(function (r) { return r.groupId === groupId && r.status === 'approved' && (!from || r.usedAt.slice(0, 10) >= from) && (!to || r.usedAt.slice(0, 10) <= to); }).reduce(function (s, r) { return s + r.total; }, 0);
  }
  function addLog(by, action, target) { var s = load(); s.logs.unshift({ at: now(), by: by, action: action, target: target, ip: ipOf(by) }); }

  /* 영수증 사진 위 글자(SVG) — 사진 속 글자 = 인식값 = 관리자 화면 값 */
  var QUADS = {
    'receipt-cafe': { x: 215, y: 318, w: 352, h: 440, r: 0 },
    'receipt-crumpled': { x: 160, y: 240, w: 455, h: 560, r: -0.6 },
    'receipt-desk-1': { x: 175, y: 205, w: 410, h: 630, r: 0.4 },
    'receipt-desk-2': { x: 150, y: 245, w: 470, h: 560, r: 0 },
    'receipt-hand-tilted': { x: 250, y: 200, w: 205, h: 400, r: -8 },
    'receipt-taxi': { x: 262, y: 322, w: 226, h: 400, r: 0 }
  };
  function receiptSvg(r, opt) {
    opt = opt || {};
    var q = QUADS[r.img] || QUADS['receipt-desk-1'];
    var lines = [];
    var narrow = q.w < 260;
    var fs = narrow ? 13 : 17, lh = fs * 1.45;
    var y = 0;
    function line(t, o) { o = o || {}; lines.push({ t: t, y: y, size: o.size || fs, anchor: o.anchor || 'start', x: o.x, weight: o.weight || 400, blur: o.blur }); y += (o.size || fs) * 1.45; }
    var W = q.w - 24;
    if (r.type === '강사료') {
      line('강사료 지급 확인서', { size: fs + 5, weight: 700, anchor: 'middle', x: W / 2 }); y += 6;
      line('강사  ' + r.merchant.replace('강사 ', ''));
      line('내용  ' + r.items[0].name);
      line('일시  ' + (opt.hideDate ? '' : dtFull(r.usedAt)), { blur: opt.hideDate });
      y += 6; line('지급액', {}); y -= lh; line(num(r.total) + '원', { anchor: 'end', x: W });
      line('원천징수(' + r.rate + '%)'); y -= lh; line(num(r.withholding) + '원', { anchor: 'end', x: W });
      line('실지급액', { weight: 700 }); y -= lh; line(num(r.net) + '원', { anchor: 'end', x: W, weight: 700 });
      y += 10; line('위 금액을 정히 영수함.', { size: fs - 2 });
      line('수령인 ' + r.merchant.replace('강사 ', '') + ' (서명)', { size: fs - 2 });
    } else {
      line(r.merchant, { size: fs + 3, weight: 700, anchor: 'middle', x: W / 2 });
      line('사업자 ' + r.bizNo, { size: fs - 3, anchor: 'middle', x: W / 2 });
      line(opt.hideDate ? '2026-12-2? ??:??' : r.usedAt.replace('T', ' '), { size: fs - 2, anchor: 'middle', x: W / 2, blur: opt.hideDate });
      line('- - - - - - - - - - - - - - - - - - - -', { size: fs - 4 });
      var maxItems = narrow ? 3 : 4;
      r.items.slice(0, maxItems).forEach(function (it) {
        var nm = narrow && it.name.length > 6 ? it.name.slice(0, 6) : it.name;
        line(nm + (it.qty > 1 ? ' x' + it.qty : ''), { size: fs - 1 }); y -= (fs - 1) * 1.45;
        line(num(it.qty * it.price), { size: fs - 1, anchor: 'end', x: W });
      });
      line('- - - - - - - - - - - - - - - - - - - -', { size: fs - 4 });
      if (!r.taxFree) {
        line('공급가액', { size: fs - 2 }); y -= (fs - 2) * 1.45; line(num(r.supply), { size: fs - 2, anchor: 'end', x: W });
        line('부가세', { size: fs - 2 }); y -= (fs - 2) * 1.45; line(num(r.vat), { size: fs - 2, anchor: 'end', x: W });
      } else { line('면세', { size: fs - 2 }); }
      line('합계', { weight: 700, size: fs + 2 }); y -= (fs + 2) * 1.45; line(num(r.total), { anchor: 'end', x: W, weight: 700, size: fs + 2 });
      line(r.method === '현금' ? '현금 결제' : '카드 승인 ' + String(r.bizNo).slice(-4) + '****', { size: fs - 3 });
    }
    var scale = Math.min(1, (q.h - 20) / (y + 10));
    var cx = q.x + q.w / 2, cy = q.y + q.h / 2;
    var out = '<svg class="rc-svg" viewBox="0 0 768 1024" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="0.35"/></filter><filter id="smear"><feGaussianBlur stdDeviation="3.2"/></filter></defs>' +
      '<g transform="rotate(' + q.r + ' ' + cx + ' ' + cy + ') translate(' + (q.x + 12) + ' ' + (q.y + 14) + ') scale(' + scale.toFixed(3) + ')" fill="#3a3a3a" font-family="\'DemoKit Sans KR\', monospace" filter="url(#ink)" style="mix-blend-mode:multiply">';
    lines.forEach(function (l) {
      var x = l.x != null ? l.x : 0;
      out += '<text x="' + x + '" y="' + (l.y + l.size).toFixed(1) + '" font-size="' + l.size + '" font-weight="' + l.weight + '" text-anchor="' + l.anchor + '"' + (l.blur ? ' filter="url(#smear)" opacity=".55"' : '') + ' style="font-variant-numeric:tabular-nums">' + esc(l.t) + '</text>';
    });
    return out + '</g></svg>';
  }
  function receiptFigure(r, opt) {
    opt = opt || {};
    return '<div class="rc-fig' + (opt.cls ? ' ' + opt.cls : '') + '"' + (opt.style ? ' style="' + opt.style + '"' : '') + '><img src="assets/img/' + r.img + '.webp" alt="' + esc(r.merchant) + ' 영수증 사진" loading="lazy" decoding="async">' + receiptSvg(r, opt) + '</div>';
  }

  /* 등록 샘플 사진 3장(앨범) — 인식 결과는 정해져 있음 */
  function samples() {
    return {
      s1: { key: 's1', label: '12.23 14:21', img: 'receipt-desk-1', type: '소모품', merchant: '한빛문구 종로점', bizNo: '101-24-58113', usedAt: '2026-12-23T14:20', ocr: { merchant: true, usedAt: false, total: true }, items: [{ name: 'A4 복사용지 500매', qty: 4, price: 6500 }, { name: '네임펜 12색', qty: 2, price: 9800 }, { name: '포스트잇 세트', qty: 3, price: 4200 }], method: '법인카드', headcount: 1, purpose: '', size: [3.2, 0.64], rotated: false },
      s2: { key: 's2', label: '12.22 16:05', img: 'receipt-desk-2', type: '강사료', merchant: '강사 윤소희', bizNo: '개인(주민번호 뒷자리 비공개)', usedAt: '2026-12-22T15:00', ocr: { merchant: true, usedAt: true, total: true }, items: [{ name: '진로 특강 2시간', qty: 1, price: 300000 }], method: '계좌 이체', headcount: 1, income: 'business', purpose: '', size: [4.1, 0.71], rotated: false },
      s3: { key: 's3', label: '12.21 23:07', img: 'receipt-hand-tilted', type: '식비', merchant: '새벽 국밥', bizNo: '214-81-30927', usedAt: '2026-12-21T23:05', ocr: { merchant: true, usedAt: true, total: true }, items: [{ name: '돼지국밥', qty: 2, price: 9500 }, { name: '순대국', qty: 1, price: 9000 }], method: '법인카드', headcount: 3, purpose: '', size: [5.8, 0.82], rotated: true }
    };
  }
  /* 샘플 → 계산된 금액 */
  function computeAmounts(r, taxRates) {
    if (r.type === '강사료') {
      var itemSum = (r.items || []).reduce(function (s, i) { return s + i.qty * i.price; }, 0);
      var gross = r.total > 0 ? Math.round(r.total) : itemSum; // 입력(수정)한 지급액이 기준
      if (gross !== itemSum) r.items = [{ name: (r.items && r.items[0] && r.items[0].name) || '강사료', qty: 1, price: gross }];
      var rate = r.rate != null ? r.rate : (byId(taxRates, r.income || 'business') || { rate: 3.3 }).rate;
      r.total = gross; r.supply = gross; r.vat = 0; r.rate = rate; r.withholding = withholding(gross, rate); r.net = gross - r.withholding; r.taxFree = false;
    } else if (r.type === '교통비') {
      r.supply = r.total; r.vat = 0; r.taxFree = true;
    } else {
      var sp = vatSplit(r.total) || { supply: Math.round(r.total / 1.1), vat: r.total - Math.round(r.total / 1.1) };
      r.supply = sp.supply; r.vat = sp.vat; r.taxFree = false;
      delete r.withholding; delete r.net; delete r.rate;
    }
    return r;
  }

  root.Moa = {
    KEY: KEY, BASE_DATE: BASE_DATE, load: load, save: save, reset: reset, now: now,
    won: won, num: num, dt: dt, dtFull: dtFull, dateOnly: dateOnly, esc: esc, pad: pad, parse: parse, iso: iso, addMin: addMin, DOW: DOW,
    STATUS: STATUS, ACTION: ACTION, person: person, group: group, receipt: receipt, byId: byId, spent: spent, addLog: addLog,
    evalWarnings: evalWarnings, vatSplit: vatSplit, withholding: withholding, receiptSvg: receiptSvg, receiptFigure: receiptFigure,
    samples: samples, computeAmounts: computeAmounts, ipOf: ipOf, TYPES: ['식비', '회의비', '교통비', '소모품', '강사료']
  };
})(window);
