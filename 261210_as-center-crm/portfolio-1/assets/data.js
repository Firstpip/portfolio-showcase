/* 샘플 데이터(가상). 실제 고객·직원 정보 아님. 시연 당일을 '오늘'로 한 상대 날짜로 만든다. */
(function () {
  'use strict';
  var MIN = 60000, DAY = 86400000;

  var MODELS = {
    'WD-21S': { name: '드럼세탁기', group: '세탁기', img: 'product-washer-drum' },
    'TW-16A': { name: '통돌이 세탁기', group: '세탁기', img: 'product-washer-top' },
    'RF-84D': { name: '양문형 냉장고', group: '냉장고', img: 'product-fridge-side' },
    'KR-33S': { name: '김치냉장고', group: '냉장고', img: 'product-kimchi-fridge' },
    'DW-12B': { name: '식기세척기', group: '주방가전', img: 'product-dishwasher' },
    'AP-40': { name: '공기청정기', group: '공기청정기', img: 'product-air-purifier' },
    'RC-07': { name: '로봇청소기', group: '청소기', img: 'product-robot-vacuum' },
    'VC-22': { name: '무선청소기', group: '청소기', img: 'product-stick-vacuum' },
    'DR-19': { name: '의류건조기', group: '건조기', img: 'product-dryer' },
    'IH-3B': { name: '전기레인지', group: '주방가전', img: 'product-induction' }
  };

  var STAFF = [
    { id: 'sohee.yoon', name: '윤소희', role: '관리자', title: '상담 팀장', status: '상담 가능', ext: '203', photo: 'staff-yoon-sohee', joined: '2023.02.06', pw: 'moaon2026' },
    { id: 'dohyun.kim', name: '김도현', role: '관리자', title: '고객지원 매니저', status: '상담 가능', ext: '201', photo: 'staff-kim-dohyun', joined: '2022.09.19', pw: 'moaon2026' },
    { id: 'haeun.lee', name: '이하은', role: '상담원', title: '상담원', status: '통화 중', ext: '211', photo: 'staff-lee-haeun', joined: '2024.05.13', pw: 'moaon2026' },
    { id: 'junseo.park', name: '박준서', role: '상담원', title: '상담원', status: '상담 가능', ext: '212', photo: 'staff-park-junseo', joined: '2024.01.08', pw: 'moaon2026' },
    { id: 'yuna.choi', name: '최유나', role: '상담원', title: '상담원', status: '통화 중', ext: '213', photo: 'staff-choi-yuna', joined: '2023.07.24', pw: 'moaon2026' },
    { id: 'minjae.jung', name: '정민재', role: '상담원', title: '상담원', status: '상담 가능', ext: '214', photo: 'staff-jung-minjae', joined: '2025.03.03', pw: 'moaon2026' },
    { id: 'jiwoo.han', name: '한지우', role: '상담원', title: '상담원', status: '자리 비움', ext: '215', photo: 'staff-han-jiwoo', joined: '2023.11.20', pw: 'moaon2026' }
  ];

  var CUSTOMERS = [
    ['C-1042', '박정훈', '010-5521-0934', '서울 마포구 성산로 112, 304호', '2023.06.12', [['WD-21S', '2024.03.18'], ['AP-40', '2025.01.07']], '오후 통화 선호'],
    ['C-0877', '이수경', '010-2384-7716', '경기 성남시 분당구 정자일로 45', '2022.11.03', [['KR-33S', '2023.10.21'], ['DW-12B', '2024.06.02']], '가족 공용 번호(김정자 고객과 같은 번호)'],
    ['C-1310', '김정자', '010-2384-7716', '경기 성남시 분당구 정자일로 45', '2025.08.29', [['TW-16A', '2025.08.27']], '이수경 고객 어머니, 같은 번호 사용'],
    ['C-0951', '최윤아', '010-7710-2263', '서울 송파구 올림픽로 35길 8', '2023.01.15', [['RF-84D', '2023.01.10']], ''],
    ['C-1188', '정민호', '010-3920-5518', '인천 연수구 센트럴로 160', '2024.02.27', [['DR-19', '2024.02.20']], ''],
    ['C-0612', '강서연', '010-8841-2075', '서울 강서구 공항대로 227', '2022.05.30', [['RC-07', '2023.08.14'], ['VC-22', '2024.11.29']], '문자 안내 선호'],
    ['C-1255', '오태준', '010-6032-1187', '경기 고양시 일산동구 중앙로 1275', '2024.07.16', [['IH-3B', '2024.07.12']], ''],
    ['C-0734', '윤미래', '010-2259-8813', '부산 해운대구 센텀중앙로 79', '2022.08.08', [['WD-21S', '2022.08.01']], ''],
    ['C-1401', '한상우', '010-9127-3350', '대전 유성구 대학로 99', '2025.10.02', [['TW-16A', '2025.09.28']], ''],
    ['C-0588', '임지현', '010-4471-6620', '경기 수원시 영통구 광교중앙로 140', '2022.03.21', [['DW-12B', '2023.03.11']], ''],
    ['C-1096', '서동진', '010-5583-2915', '서울 노원구 동일로 1414', '2023.09.04', [['AP-40', '2023.09.01'], ['RC-07', '2024.12.20']], ''],
    ['C-0829', '배수민', '010-7395-1148', '광주 북구 첨단과기로 123', '2022.12.12', [['KR-33S', '2022.12.05']], ''],
    ['C-1167', '조은비', '010-3318-9072', '서울 은평구 통일로 684', '2024.01.22', [['VC-22', '2024.01.18']], ''],
    ['C-0915', '신현수', '010-6627-5501', '경기 용인시 수지구 포은대로 499', '2023.03.13', [['RF-84D', '2023.03.02']], ''],
    ['C-1233', '권나래', '010-2906-7735', '대구 수성구 동대구로 361', '2024.05.20', [['DR-19', '2024.05.11'], ['WD-21S', '2024.05.11']], '입금자명 남편 이름으로 들어올 수 있음'],
    ['C-0667', '황보석', '010-8152-3369', '울산 남구 삼산로 287', '2022.06.27', [['IH-3B', '2022.06.20']], ''],
    ['C-1372', '문채원', '010-5067-1922', '서울 동작구 상도로 369', '2025.04.14', [['RC-07', '2025.04.10']], ''],
    ['C-0790', '남궁민', '010-3741-8806', '경기 화성시 동탄대로 537', '2022.10.17', [['TW-16A', '2022.10.09']], ''],
    ['C-1120', '유가영', '010-9283-6157', '세종 한누리대로 2130', '2023.12.11', [['AP-40', '2023.12.04']], ''],
    ['C-0543', '노경태', '010-4415-2290', '충북 청주시 상당구 상당로 82', '2021.12.06', [['KR-33S', '2021.11.30']], ''],
    ['C-1288', '백소연', '010-7632-5081', '서울 관악구 관악로 145', '2024.09.09', [['DW-12B', '2024.09.03']], ''],
    ['C-0981', '전우성', '010-2178-6643', '전북 전주시 완산구 홍산로 245', '2023.02.20', [['WD-21S', '2023.02.14']], ''],
    ['C-1345', '송하린', '010-6609-3317', '경남 창원시 성산구 중앙대로 151', '2025.06.23', [['VC-22', '2025.06.20']], ''],
    ['C-0702', '안재민', '010-8820-1456', '제주 제주시 문연로 6', '2022.07.11', [['DR-19', '2022.07.04']], '']
  ];

  var SYMPTOMS = {
    '세탁기': ['탈수할 때 소음이 크게 납니다', '배수가 안 되고 물이 고여 있음', '문이 잠긴 채 열리지 않아요', '세탁 중 에러 코드 표시 후 멈춤', '헹굼 단계에서 물이 새는 것 같습니다', '전원은 들어오는데 시작 버튼이 반응하지 않음'],
    '냉장고': ['냉장실 온도가 오르지 않음', '냉동실에 성에가 많이 낍니다', '문을 닫아도 경고음이 계속 울려요', '김치 보관칸 온도가 들쭉날쭉함', '뒤쪽에서 웅웅거리는 소리', '제빙이 안 됩니다'],
    '주방가전': ['세척 후에도 그릇에 물기가 많이 남음', '급수 에러 표시', '상판 일부 화구가 켜지지 않음', '조작부 터치가 잘 안 먹힙니다', '건조 냄새가 남'],
    '공기청정기': ['필터 교체 알림이 꺼지지 않아요', '팬 소리가 갑자기 커짐', '먼지 센서 표시가 계속 빨간색', '필터 교체 주기 문의'],
    '청소기': ['충전이 끝까지 안 됩니다', '흡입력이 약해졌어요', '바퀴가 걸려서 돌아다니지 못함', '배터리 사용 시간이 10분 정도로 줄었음', '브러시가 돌지 않음'],
    '건조기': ['건조가 덜 되고 옷이 축축함', '먼지 필터 경고가 계속 뜸', '돌아갈 때 덜컹거림', '물통 비움 표시가 꺼지지 않음']
  };
  var ORDER_TOPICS = ['소모품(필터) 주문', '배터리 추가 구매', '거치대 주문', '세척 세제 정기 배송 신청', '연장 보증 상품 가입'];
  var GENERAL_TOPICS = ['보증 기간 문의', '설치 기사 방문 일정 문의', '사용 설명서 재발송 요청', '이사 후 재설치 비용 문의', '제품 등록 방법 문의', '영수증 재발행 요청'];
  var RESOLUTIONS = ['전화 안내', '방문 수리', '택배 수거', '교환'];

  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function build() {
    var r = rng(160100);
    var pick = function (a) { return a[Math.floor(r() * a.length)]; };
    var now = new Date();
    var base = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(); // 오늘 0시
    // 오늘 기록은 08:40 ~ 기준 시각 사이에 둔다. 기준 시각은 현재 시각(10:30~17:30 사이로 맞춤)
    var nowMin = now.getHours() * 60 + now.getMinutes();
    var anchor = Math.min(Math.max(nowMin - 5, 630), 1050);
    var todayAt = function (frac) { return base + Math.round((520 + (anchor - 520) * frac)) * MIN; };
    var dayAt = function (d, h, m) { return base - d * DAY + (h * 60 + m) * MIN; };

    var staffIds = STAFF.map(function (s) { return s.id; });
    var counselors = ['sohee.yoon', 'haeun.lee', 'junseo.park', 'yuna.choi', 'minjae.jung', 'jiwoo.han'];

    var customers = CUSTOMERS.map(function (c) {
      return { id: c[0], name: c[1], phone: c[2], address: c[3], since: c[4], products: c[5].map(function (p) { return { model: p[0], bought: p[1] }; }), note: c[6] };
    });
    var byId = {}; customers.forEach(function (c) { byId[c.id] = c; });

    // ---------- AS 18건 (접수 5 · 수거 4 · 수리 6 · 발송 3) ----------
    var asSpec = [
      // id, 고객, 모델, 단계, 접수일(일 전), 증상, 처리 방법, 수리비, 담당
      ['AS-24124', 'C-1401', 'TW-16A', '접수', 0, '전원은 들어오는데 시작 버튼이 반응하지 않음', '방문 수리', 0, 'junseo.park', 0.86],
      ['AS-24123', 'C-0588', 'DW-12B', '접수', 0, '급수 에러 표시', '택배 수거', 0, 'haeun.lee', 0.7],
      ['AS-24122', 'C-1372', 'RC-07', '접수', 0, '바퀴가 걸려서 돌아다니지 못함', '택배 수거', 0, 'yuna.choi', 0.52],
      ['AS-24121', 'C-0790', 'TW-16A', '접수', 0, '배수가 안 되고 물이 고여 있음', '방문 수리', 0, 'minjae.jung', 0.34],
      ['AS-24120', 'C-1345', 'VC-22', '접수', 1, '배터리 사용 시간이 10분 정도로 줄었음', '택배 수거', 0, 'sohee.yoon', 0.6],
      ['AS-24119', 'C-1167', 'VC-22', '수거', 1, '흡입력이 약해졌어요', '택배 수거', 0, 'sohee.yoon', 0.4],
      ['AS-24118', 'C-1120', 'AP-40', '수거', 2, '팬 소리가 갑자기 커짐', '택배 수거', 0, 'haeun.lee', 0.5],
      ['AS-24116', 'C-0829', 'KR-33S', '수거', 2, '김치 보관칸 온도가 들쭉날쭉함', '방문 수리', 0, 'junseo.park', 0.3],
      ['AS-24115', 'C-1096', 'RC-07', '수거', 3, '충전이 끝까지 안 됩니다', '택배 수거', 0, 'yuna.choi', 0.7],
      ['AS-24117', 'C-0951', 'RF-84D', '수리', 4, '냉장실 온도가 오르지 않음', '방문 수리', 38000, 'sohee.yoon', 0.45],
      ['AS-24114', 'C-1188', 'DR-19', '수리', 5, '건조가 덜 되고 옷이 축축함', '택배 수거', 52000, 'minjae.jung', 0.3],
      ['AS-24113', 'C-0612', 'RC-07', '수리', 5, '브러시가 돌지 않음', '택배 수거', 27000, 'haeun.lee', 0.55],
      ['AS-24112', 'C-0915', 'RF-84D', '수리', 6, '제빙이 안 됩니다', '방문 수리', 64000, 'junseo.park', 0.4],
      ['AS-24111', 'C-1255', 'IH-3B', '수리', 6, '상판 일부 화구가 켜지지 않음', '택배 수거', 45000, 'yuna.choi', 0.6],
      ['AS-24109', 'C-1233', 'DR-19', '수리', 7, '먼지 필터 경고가 계속 뜸', '택배 수거', 38000, 'jiwoo.han', 0.35],
      ['AS-24108', 'C-0734', 'WD-21S', '발송', 8, '세탁 중 에러 코드 표시 후 멈춤', '택배 수거', 41000, 'haeun.lee', 0.5],
      ['AS-24107', 'C-0543', 'KR-33S', '발송', 9, '뒤쪽에서 웅웅거리는 소리', '택배 수거', 0, 'junseo.park', 0.45],
      ['AS-24106', 'C-0981', 'WD-21S', '발송', 10, '문이 잠긴 채 열리지 않아요', '택배 수거', 33000, 'minjae.jung', 0.6]
    ];
    var STAGES = ['접수', '수거', '수리', '발송'];
    var as = asSpec.map(function (a) {
      var receivedAt = a[4] === 0 ? todayAt(a[9]) : dayAt(a[4], 9 + Math.floor(a[9] * 8), Math.floor(r() * 59));
      var stageIdx = STAGES.indexOf(a[3]);
      var history = [{ stage: '접수', at: receivedAt, text: '상담 중 AS 접수 · ' + a[6], by: a[8] }];
      var t = receivedAt;
      for (var i = 1; i <= stageIdx; i++) {
        t = a[4] - i > 0 ? dayAt(a[4] - i, 10 + i * 2, Math.floor(r() * 59)) : todayAt(0.1 + i * 0.05);
        var txt = i === 1 ? (a[6] === '방문 수리' ? '기사 방문 일정 확정' : '택배 기사 수거 완료') : i === 2 ? '수리 센터 입고, 부품 교체 진행' : '수리 완료 후 택배 발송 · 운송장 6082-' + (3110 + i * 17 + a[4]);
        history.push({ stage: STAGES[i], at: t, text: txt, by: a[8] });
      }
      return { id: a[0], customerId: a[1], model: a[2], stage: a[3], done: false, receivedAt: receivedAt, symptom: a[5], resolution: a[6], fee: a[7], staff: a[8], history: history, pickupDate: a[3] === '수거' || a[3] === '접수' ? base + DAY * (a[4] === 0 ? 1 : 0) : null };
    });
    // AS-24119 수거 일정은 오늘(내가 처리할 일)
    as.forEach(function (x) { if (x.id === 'AS-24119') x.pickupDate = base; });

    // ---------- 상담 ----------
    var consults = [];
    var cseq = 0;
    function addConsult(at, cid, type, model, symptom, resolution, status, staff, memos, recheck, asId) {
      cseq++;
      var d = new Date(at);
      consults.push({ id: 'CS-' + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + String(100 + cseq).slice(-3), at: at, customerId: cid, type: type, model: model, symptom: symptom, resolution: resolution, status: status, staff: staff, memos: memos || [], recheck: !!recheck, asId: asId || null });
    }
    // 박정훈 지난 상담 3건
    addConsult(dayAt(41, 14, 22), 'C-1042', 'AS', 'WD-21S', '탈수 시작할 때 진동이 심해 위치를 옮겨 달라는 문의', '전화 안내', '완료', 'haeun.lee', [{ at: dayAt(41, 14, 31), by: 'haeun.lee', text: '수평 조절 방법 안내, 재발 시 방문 접수하기로 함' }]);
    addConsult(dayAt(23, 10, 5), 'C-1042', '주문', 'AP-40', '공기청정기 필터 1개 주문(정기 교체)', '전화 안내', '완료', 'junseo.park', []);
    addConsult(dayAt(6, 16, 48), 'C-1042', '일반', 'WD-21S', '보증 기간이 언제까지인지 문의', '전화 안내', '완료', 'sohee.yoon', [{ at: dayAt(6, 16, 52), by: 'sohee.yoon', text: '2026.03.17까지 무상 보증 안내' }]);
    // AS 건과 연결된 상담
    as.forEach(function (a) {
      var mm = [];
      addConsult(a.receivedAt, a.customerId, 'AS', a.model, a.symptom, a.resolution, a.stage === '발송' ? '완료' : '처리 중', a.staff, mm, false, a.id);
    });
    // 같은 번호 고객 2명(오늘 상담)
    addConsult(todayAt(0.985), 'C-0877', '일반', 'KR-33S', '김치 보관칸 온도 설정 방법 문의', '전화 안내', '처리 중', 'sohee.yoon', [], false);
    addConsult(todayAt(0.975), 'C-1310', '일반', 'TW-16A', '같은 번호로 등록된 가족 정보 정리 요청', '전화 안내', '완료', 'sohee.yoon', [{ at: todayAt(0.98), by: 'sohee.yoon', text: '이수경 고객과 같은 번호 사용 확인, 두 고객 모두 유지' }], false);
    // 오늘 상담: 합계 32건
    var todayCount = consults.filter(function (c) { return c.at >= base; }).length;
    var others = customers.filter(function (c) { return c.id !== 'C-1042'; });
    // 오늘 연락한 고객은 일부(11명 + 같은 번호 고객)이고 접수·확인·회신으로 여러 번 연락
    var todayPool = [0, 2, 3, 5, 8, 11, 12, 13, 16, 19, 21].map(function (i) { return others[i % others.length]; });
    var todayQ = [3, 3, 3, 3, 3, 3, 2, 3, 3, 2, 2];
    var todaySeq = []; for (var q = 0; q < 3; q++) todayPool.forEach(function (c, i) { if (todayQ[i] > q) todaySeq.push(c); });
    for (var k = 0; todayCount + k < 32; k++) {
      var c = todaySeq[k % todaySeq.length];
      var prod = c.products[k % c.products.length];
      var grp = MODELS[prod.model].group;
      var roll = r();
      var type = roll < 0.45 ? 'AS' : roll < 0.68 ? '주문' : '일반';
      var sym = type === 'AS' ? pick(SYMPTOMS[grp]) : type === '주문' ? pick(ORDER_TOPICS) : pick(GENERAL_TOPICS);
      var res = type === 'AS' ? pick(['전화 안내', '전화 안내', '방문 수리']) : '전화 안내';
      var st = r() < 0.7 ? '완료' : '처리 중';
      addConsult(todayAt((k + 0.5) / 29), c.id, type, prod.model, sym, res, st, counselors[k % counselors.length], [], false);
    }
    // 지난 30일 상담
    var pastExtra = [2, 5, 9, 16, 5, 12, 7, 20, 2, 9, 11, 16, 0, 18, 5, 22, 13, 9, 3, 16, 7];
    for (var j = 0; j < 44; j++) {
      var c2 = j < others.length ? others[(j * 5 + 1) % others.length] : others[pastExtra[(j - others.length) % pastExtra.length] % others.length];
      var p2 = c2.products[j % c2.products.length];
      var g2 = MODELS[p2.model].group;
      var ro = r();
      var t2 = ro < 0.5 ? 'AS' : ro < 0.72 ? '주문' : '일반';
      addConsult(dayAt(1 + Math.floor(r() * 40), 9 + Math.floor(r() * 9), Math.floor(r() * 59)), c2.id, t2, p2.model, t2 === 'AS' ? pick(SYMPTOMS[g2]) : t2 === '주문' ? pick(ORDER_TOPICS) : pick(GENERAL_TOPICS), t2 === 'AS' ? pick(RESOLUTIONS) : '전화 안내', '완료', counselors[(j + 2) % counselors.length], [], false);
    }
    // 재확인 필요 3건(그중 1건은 내 담당)
    function markRecheck(cid, staff, memo, sym, type) {
      var list = consults.filter(function (x) { return x.customerId === cid && (!sym || x.symptom === sym) && (!type || x.type === type); }).sort(function (a, b) { return b.at - a.at; });
      if (!list.length) return;
      list[0].recheck = true; list[0].staff = staff;
      list[0].memos.push({ at: list[0].at + 7 * MIN, by: staff, text: memo });
    }
    markRecheck('C-0877', 'sohee.yoon', '김치냉장고 온도 설정 안내 후 내일 오전 다시 확인 전화 드리기로 함', '김치 보관칸 온도 설정 방법 문의');
    markRecheck('C-1188', 'minjae.jung', '건조기 수리비 금액 고객 확인 필요(보증 기간 경계)', null, 'AS');
    markRecheck('C-0612', 'haeun.lee', '로봇청소기 브러시 부품 재고 확인 후 회신', null, 'AS');

    // 상담번호는 날짜별 순번(시간 순)
    consults.sort(function (a, b) { return a.at - b.at; });
    var perDay = {};
    consults.forEach(function (x) {
      var d = new Date(x.at); var key = String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate());
      perDay[key] = (perDay[key] || 0) + 1;
      x.id = 'CS-' + key + '-' + String(perDay[key]).padStart(3, '0');
    });
    consults.reverse();

    // ---------- 통화 ----------
    var calls = [];
    var callSeq = 0;
    function addCall(at, dir, cid, phone, dur, staff, rec) {
      callSeq++;
      calls.push({ id: 'CL-' + (51200 + callSeq), at: at, dir: dir, customerId: cid, phone: phone, dur: dur, staff: staff, rec: !!rec });
    }
    addCall(dayAt(41, 14, 21), '수신', 'C-1042', '010-5521-0934', 312, 'haeun.lee', true);
    addCall(dayAt(23, 10, 4), '수신', 'C-1042', '010-5521-0934', 148, 'junseo.park', false);
    addCall(dayAt(6, 16, 47), '수신', 'C-1042', '010-5521-0934', 221, 'sohee.yoon', true);
    var unknownPhones = ['010-3157-2280', '02-6012-7735', '010-9031-5562'];
    for (var q = 0; q < 61; q++) {
      var cc = others[(q * 3 + 2) % others.length];
      var rr = r();
      var dir = q % 20 === 7 ? '부재중' : rr < 0.72 ? '수신' : '발신';
      var phone = q % 23 === 11 ? unknownPhones[q % 3] : cc.phone;
      var cid = phone === cc.phone ? cc.id : null;
      addCall(todayAt((q + 0.3) / 62), dir, cid, phone, dir === '부재중' ? 0 : 35 + Math.floor(r() * 380), counselors[q % counselors.length], dir !== '부재중' && r() < 0.8);
    }
    for (var q2 = 0; q2 < 22; q2++) {
      var c3 = others[(q2 * 7 + 4) % others.length];
      var d3 = r() < 0.7 ? '수신' : '발신';
      addCall(dayAt(1 + Math.floor(q2 / 3), 9 + (q2 % 8), Math.floor(r() * 59)), d3, c3.id, c3.phone, 40 + Math.floor(r() * 300), counselors[(q2 + 1) % counselors.length], r() < 0.8);
    }

    // ---------- 문구 ----------
    var templates = [
      { id: 'T-01', name: '접수 안내', kind: '알림톡', situation: 'AS 접수 시', body: '[모아온 AS센터] {고객명}님, {모델} AS 접수가 완료되었습니다.\n접수번호: {접수번호}\n수거·방문 일정은 담당자가 따로 안내드립니다.', updated: '2026.11.02' },
      { id: 'T-02', name: '수거 안내', kind: '알림톡', situation: 'AS 단계가 수거로 바뀔 때', body: '[모아온 AS센터] {고객명}님, {모델} 수거가 진행됩니다.\n접수번호: {접수번호}\n제품을 포장해 문 앞에 두시면 택배 기사가 방문합니다.', updated: '2026.11.02' },
      { id: 'T-03', name: '비용 안내', kind: '알림톡', situation: '결제 요청 시', body: '[모아온 AS센터] {고객명}님, {모델} 수리비는 {금액}원입니다.\n아래 링크에서 카드로 결제해 주세요.\n{결제링크}', updated: '2026.11.18' },
      { id: 'T-04', name: '발송 안내', kind: '알림톡', situation: 'AS 단계가 발송으로 바뀔 때', body: '[모아온 AS센터] {고객명}님, 수리가 끝난 {모델}을 발송했습니다.\n접수번호: {접수번호}\n1~2일 안에 도착합니다.', updated: '2026.11.02' },
      { id: 'T-05', name: '결제 완료 안내', kind: '알림톡', situation: '결제가 완료될 때', body: '[모아온 AS센터] {고객명}님, 수리비 {금액}원 결제가 확인되었습니다. 감사합니다.', updated: '2026.10.27' },
      { id: 'T-06', name: '부재중 안내', kind: '문자', situation: '직접 발송', body: '[모아온 AS센터] {고객명}님, 전화를 드렸으나 연결되지 않았습니다. 편하신 시간에 1588-0000으로 연락 주세요.', updated: '2026.09.14' },
      { id: 'T-07', name: '방문 일정 안내', kind: '문자', situation: '직접 발송', body: '[모아온 AS센터] {고객명}님, {모델} 방문 수리 일정은 내일 오전 10시~12시입니다. 변경이 필요하면 회신 주세요.', updated: '2026.10.05' },
      { id: 'T-08', name: '필터 교체 안내', kind: '문자', situation: '직접 발송', body: '[모아온 AS센터] {고객명}님, {모델} 필터 교체 시기가 되었습니다. 필요하시면 회신 주시면 주문을 도와드립니다.', updated: '2026.08.22' }
    ];
    var autoSend = {
      '접수 안내': { on: true, template: 'T-01', desc: '상담 등록에서 AS를 접수하면 고객에게 접수번호를 보냅니다.' },
      '수거 안내': { on: true, template: 'T-02', desc: 'AS 단계를 수거로 바꾸면 포장·수거 방법을 보냅니다.' },
      '비용 안내': { on: true, template: 'T-03', desc: '결제 요청을 하면 수리비와 결제 링크를 보냅니다.' },
      '발송 안내': { on: true, template: 'T-04', desc: 'AS 단계를 발송으로 바꾸면 발송 사실을 알립니다.' },
      '결제 완료 안내': { on: false, template: 'T-05', desc: '카드 결제나 입금이 확인되면 감사 문자를 보냅니다.' }
    };

    // ---------- 발송 ----------
    var messages = [];
    var mseq = 0;
    function addMsg(at, cid, tplId, auto, result, reason, kind, bodyOverride) {
      mseq++;
      var t = templates.filter(function (x) { return x.id === tplId; })[0];
      var c = byId[cid];
      messages.push({ id: 'MS-' + (88100 + mseq), at: at, customerId: cid, phone: c.phone, kind: kind || t.kind, template: t.name, auto: auto, result: result, reason: reason || '', body: bodyOverride || t.body });
    }
    addMsg(dayAt(41, 14, 40), 'C-1042', 'T-06', false, '완료');
    addMsg(dayAt(23, 10, 12), 'C-1042', 'T-08', false, '완료');
    addMsg(dayAt(6, 17, 1), 'C-1042', 'T-07', false, '완료');
    addMsg(dayAt(6, 17, 3), 'C-1042', 'T-06', false, '완료');
    as.forEach(function (a) {
      addMsg(a.receivedAt + 2 * MIN, a.customerId, 'T-01', true, '완료');
      if (['수거', '수리', '발송'].indexOf(a.stage) >= 0) addMsg(a.history[1].at + MIN, a.customerId, 'T-02', true, '완료');
      if (a.stage === '발송') addMsg(a.history[3].at + MIN, a.customerId, 'T-04', true, '완료');
    });
    addMsg(todayAt(0.62), 'C-1255', 'T-07', false, '실패', '수신 번호 오류');
    messages.forEach(function (m) { if (m.result === '실패') { m.phone = '010-6032-118'; } });

    // ---------- 결제 ----------
    var payments = [];
    var pseq = 0;
    function addPay(at, cid, asId, amount, status, paidAt, by) {
      pseq++;
      payments.push({ id: 'PL-' + (73300 + pseq * 7), at: at, customerId: cid, asId: asId, amount: amount, method: '결제 링크', status: status, paidAt: paidAt || null, card: status === '결제 완료' ? pick(['신한카드', '국민카드', '현대카드', '삼성카드', '우리카드']) : '', staff: by || 'sohee.yoon', link: 'pay.moaon-as.example/p/' + (73300 + pseq * 7).toString(36).toUpperCase() });
    }
    addPay(dayAt(3, 11, 20), 'C-0734', 'AS-24108', 41000, '결제 완료', dayAt(3, 11, 42), 'haeun.lee');
    addPay(dayAt(4, 15, 2), 'C-0981', 'AS-24106', 33000, '결제 완료', dayAt(4, 15, 9), 'minjae.jung');
    addPay(dayAt(1, 10, 33), 'C-1188', 'AS-24114', 52000, '결제 대기', null, 'sohee.yoon');
    addPay(dayAt(5, 9, 50), 'C-1255', 'AS-24111', 45000, '기한 만료', null, 'yuna.choi');
    addPay(todayAt(0.3), 'C-0612', 'AS-24113', 27000, '결제 완료', todayAt(0.36), 'haeun.lee');
    addPay(todayAt(0.18), 'C-0915', 'AS-24112', 64000, '결제 완료', todayAt(0.22), 'junseo.park');
    addPay(dayAt(12, 14, 15), 'C-0702', null, 29000, '결제 완료', dayAt(12, 14, 31), 'junseo.park');
    addPay(dayAt(15, 13, 5), 'C-1288', null, 36000, '결제 완료', dayAt(15, 13, 20), 'yuna.choi');
    addPay(dayAt(18, 10, 40), 'C-0588', null, 18000, '결제 완료', dayAt(18, 11, 2), 'haeun.lee');
    addPay(dayAt(21, 16, 10), 'C-1120', null, 22000, '결제 완료', dayAt(21, 16, 25), 'minjae.jung');
    addPay(dayAt(26, 11, 55), 'C-0829', null, 47000, '결제 완료', dayAt(26, 12, 13), 'sohee.yoon');
    addPay(dayAt(29, 15, 35), 'C-1372', null, 15000, '결제 완료', dayAt(29, 15, 47), 'junseo.park');
    payments.sort(function (a, b) { return b.at - a.at; });

    // ---------- 입금 ----------
    var deposits = [
      { id: 'DP-6631', at: todayAt(0.74), depositor: '권나래', bank: '국민은행', amount: 35000, billed: 38000, asId: 'AS-24109', customerId: 'C-1233', status: '금액 불일치', note: '' },
      { id: 'DP-6630', at: todayAt(0.55), depositor: '김ㅈㅈ', bank: '농협은행', amount: 41000, billed: null, asId: null, customerId: null, status: '확인 필요', note: '' },
      { id: 'DP-6629', at: todayAt(0.4), depositor: '황보석', bank: '신한은행', amount: 19000, billed: 19000, asId: null, customerId: 'C-0667', status: '자동 확인', note: '필터 주문' },
      { id: 'DP-6628', at: todayAt(0.12), depositor: '노경태', bank: '우리은행', amount: 26000, billed: 26000, asId: null, customerId: 'C-0543', status: '자동 확인', note: '부품 주문' },
      { id: 'DP-6627', at: dayAt(1, 15, 12), depositor: '전우성', bank: '하나은행', amount: 33000, billed: 33000, asId: 'AS-24106', customerId: 'C-0981', status: '자동 확인', note: '' },
      { id: 'DP-6626', at: dayAt(1, 11, 3), depositor: '배수민', bank: '광주은행', amount: 12000, billed: 12000, asId: null, customerId: 'C-0829', status: '자동 확인', note: '소모품' },
      { id: 'DP-6625', at: dayAt(2, 16, 41), depositor: '안재민', bank: '제주은행', amount: 29000, billed: 29000, asId: null, customerId: 'C-0702', status: '자동 확인', note: '' },
      { id: 'DP-6624', at: dayAt(3, 10, 18), depositor: '임지현', bank: '기업은행', amount: 18000, billed: 18000, asId: null, customerId: 'C-0588', status: '자동 확인', note: '' },
      { id: 'DP-6623', at: dayAt(5, 14, 55), depositor: '유가영', bank: '카카오뱅크', amount: 22000, billed: 22000, asId: null, customerId: 'C-1120', status: '자동 확인', note: '' },
      { id: 'DP-6622', at: dayAt(7, 9, 37), depositor: '백소연', bank: '토스뱅크', amount: 36000, billed: 36000, asId: null, customerId: 'C-1288', status: '자동 확인', note: '' }
    ];

    // ---------- 공지 ----------
    var notices = [
      { id: 'N-118', title: '연말 택배 물량 증가로 수거 일정 1일 지연 안내', body: '12월 셋째 주부터 택배 수거가 평소보다 하루 늦어질 수 있습니다. 수거 안내 시 고객에게 미리 알려 주세요.', important: true, at: dayAt(0, 8, 50), by: 'dohyun.kim', readBy: ['dohyun.kim', 'junseo.park'] },
      { id: 'N-117', title: '냉장고 RF-84D 제빙기 부품 입고 완료', body: '그동안 재고가 없던 RF-84D 제빙기 모듈이 입고되었습니다. 대기 중인 AS 건은 수리 단계로 진행해 주세요.', important: false, at: dayAt(1, 17, 20), by: 'sohee.yoon', readBy: ['sohee.yoon', 'dohyun.kim', 'junseo.park', 'yuna.choi'] },
      { id: 'N-116', title: '알림톡 비용 안내 문구 수정', body: '비용 안내 문구에 결제 링크 유효 기간(3일)을 추가했습니다.', important: false, at: dayAt(4, 10, 2), by: 'dohyun.kim', readBy: ['sohee.yoon', 'dohyun.kim', 'haeun.lee', 'junseo.park', 'yuna.choi', 'minjae.jung'] },
      { id: 'N-115', title: '12월 상담원 근무표', body: '12월 근무표를 공유합니다. 교대 요청은 팀장에게 말씀해 주세요.', important: false, at: dayAt(9, 9, 15), by: 'sohee.yoon', readBy: ['sohee.yoon', 'dohyun.kim', 'haeun.lee', 'junseo.park', 'yuna.choi', 'minjae.jung', 'jiwoo.han'] },
      { id: 'N-114', title: '개인정보 열람 기록 점검 일정', body: '분기별 고객 정보 열람 기록 점검을 이번 달 마지막 주에 진행합니다.', important: true, at: dayAt(13, 14, 0), by: 'dohyun.kim', readBy: ['sohee.yoon', 'dohyun.kim', 'haeun.lee', 'yuna.choi', 'minjae.jung', 'jiwoo.han'] },
      { id: 'N-113', title: '건조기 DR-19 먼지 필터 경고 대응 방법', body: '필터 청소 후에도 경고가 남으면 전원을 10초 이상 끈 뒤 다시 켜도록 안내해 주세요.', important: false, at: dayAt(20, 11, 40), by: 'sohee.yoon', readBy: ['sohee.yoon', 'dohyun.kim', 'haeun.lee', 'junseo.park', 'yuna.choi', 'minjae.jung', 'jiwoo.han'] }
    ];
    notices.forEach(function (n) { if (n.id === 'N-118') n.at = todayAt(0.02); });

    // ---------- 열람·접속 기록 ----------
    var viewLogs = [];
    var viewTargets = others.slice(0, 18);
    for (var v = 0; v < 20; v++) {
      var vc = viewTargets[(v * 5) % viewTargets.length];
      viewLogs.push({ at: v < 12 ? todayAt(0.95 - v * 0.07) : dayAt(1 + (v - 12), 10 + v % 6, (v * 13) % 59), staff: counselors[(v + 1) % counselors.length], customerId: vc.id, screen: v % 4 === 0 ? '고객 목록' : '고객 통합 화면', item: v % 6 === 2 ? '전화번호 전체 보기' : '기본 정보' });
    }
    var loginLogs = [];
    var ips = ['10.20.31.14', '10.20.31.15', '10.20.31.16', '10.20.31.21', '10.20.31.22', '10.20.31.23', '10.20.31.25'];
    var browsers = ['Chrome 131 · Windows', 'Edge 131 · Windows', 'Chrome 131 · macOS'];
    STAFF.forEach(function (s, i) {
      loginLogs.push({ at: base + (8 * 60 + 41 + i * 3) * MIN, staff: s.id, type: '로그인', ip: ips[i], browser: browsers[i % 3] });
    });
    loginLogs.push({ at: base + (8 * 60 + 39) * MIN, staff: 'jiwoo.han', type: '로그인 실패', ip: ips[6], browser: browsers[0] });
    loginLogs.push({ at: dayAt(1, 18, 4), staff: 'sohee.yoon', type: '로그아웃', ip: ips[0], browser: browsers[0] });
    loginLogs.push({ at: dayAt(1, 18, 2), staff: 'haeun.lee', type: '로그아웃', ip: ips[2], browser: browsers[2] });
    loginLogs.push({ at: dayAt(1, 17, 58), staff: 'junseo.park', type: '로그아웃', ip: ips[3], browser: browsers[1] });
    loginLogs.push({ at: dayAt(1, 17, 55), staff: 'yuna.choi', type: '로그아웃', ip: ips[4], browser: browsers[0] });
    loginLogs.push({ at: dayAt(1, 8, 47), staff: 'sohee.yoon', type: '로그인', ip: ips[0], browser: browsers[0] });
    loginLogs.push({ at: dayAt(1, 8, 44), staff: 'dohyun.kim', type: '로그인', ip: ips[1], browser: browsers[1] });
    loginLogs.push({ at: dayAt(1, 8, 42), staff: 'haeun.lee', type: '로그인', ip: ips[2], browser: browsers[2] });

    var apiLogs = [
      { at: todayAt(0.66), api: '고객 조회', method: 'GET', status: 200, ms: 84, by: '외부 시스템(테스트)' },
      { at: todayAt(0.31), api: '상담 등록', method: 'POST', status: 201, ms: 132, by: '외부 시스템(테스트)' },
      { at: dayAt(1, 15, 20), api: '고객 조회', method: 'GET', status: 200, ms: 77, by: '김도현' }
    ];

    var migrationIssues = [
      { row: '상담기록_2024.xlsx 1,284행', field: '전화번호', raw: '010-552-10934', reason: '자릿수 구분이 잘못됨', fixed: '010-5521-0934', done: false },
      { row: '상담기록_2024.xlsx 9,031행', field: '날짜', raw: '24.13.02', reason: '없는 월(13월)', fixed: '', done: false },
      { row: '상담기록_2025.xlsx 412행', field: '전화번호', raw: '5521 0934', reason: '앞자리(010) 없음', fixed: '010-5521-0934', done: false },
      { row: '상담기록_2025.xlsx 15,207행', field: '고객명', raw: '이수경/김정자', reason: '한 칸에 두 사람', fixed: '', done: false },
      { row: '상담기록_2023.xlsx 22,880행', field: '날짜', raw: '2023년 2월 30일', reason: '없는 날짜', fixed: '', done: false }
    ];

    return {
      version: 1,
      lastStamp: todayAt(1) + MIN,
      session: { userId: 'sohee.yoon' },
      staff: STAFF.map(function (s) { var o = {}; for (var k in s) o[k] = s[k]; return o; }),
      customers: customers, as: as, consults: consults, calls: calls, templates: templates, autoSend: autoSend,
      messages: messages, payments: payments, deposits: deposits, notices: notices, viewLogs: viewLogs,
      loginLogs: loginLogs, apiLogs: apiLogs, migrationIssues: migrationIssues, recent: ['C-0951', 'C-0877', 'C-1233'],
      call: null, phonePaused: false, apiKeyShown: false, nextIds: { as: 24125, customer: 1402, consult: 50, msg: 88300, pay: 73500, call: 51400 }
    };
  }

  window.SEED = { build: build, MODELS: MODELS, DAY: DAY, MIN: MIN };
})();
