/* 모아린 AS센터 — 샘플 데이터(가상). 실제 인물·회사·연락처 아님. 두 화면(index·admin)이 localStorage 'w160100.v1'로 공유한다.
 * 시연 기준 시각: 2026-12-10 14:40(KST). 화면 어디에도 '404' 글자가 나오지 않게 값을 골랐다(죽은 링크 점검과 충돌). */
(function () {
  'use strict';
  var D = '2026-12-';
  function t(s) { return (s.length <= 11 ? D + s : s) + ':00'; }      // '10 14:21' → '2026-12-10 14:21:00'
  function n(s) { return '2026-11-' + s + ':00'; }

  var products = {
    'WM-2410': { name: '드럼세탁기', img: 'product-washer' },
    'RF-8600': { name: '양문형 냉장고', img: 'product-fridge' },
    'AP-330': { name: '공기청정기', img: 'product-air-purifier' },
    'RV-720': { name: '로봇청소기', img: 'product-robot-vacuum' },
    'EC-106': { name: '전기밥솥', img: 'product-rice-cooker' },
    'DW-1200': { name: '식기세척기', img: 'product-dishwasher' },
    'DH-160': { name: '제습기', img: 'product-dehumidifier' },
    'VC-950': { name: '무선청소기', img: 'product-stick-vacuum' }
  };

  var staff = [
    { id: 'S1', name: '박서연', login: 'seoyeon.park', role: 'admin', title: '상담 팀장', ext: '201', status: 'available', img: 'staff-park-seoyeon', done: 9, last: t('10 08:52') },
    { id: 'S2', name: '최도윤', login: 'doyun.choi', role: 'admin', title: '운영 관리자', ext: '202', status: 'away', img: 'staff-choi-doyun', done: 4, last: t('10 08:47') },
    { id: 'S3', name: '김하늘', login: 'haneul.kim', role: 'agent', title: '상담원', ext: '203', status: 'oncall', img: 'staff-kim-haneul', done: 11, last: t('10 08:55') },
    { id: 'S4', name: '이준호', login: 'junho.lee', role: 'agent', title: '상담원', ext: '205', status: 'available', img: 'staff-lee-junho', done: 8, last: t('10 08:58') },
    { id: 'S5', name: '정유나', login: 'yuna.jung', role: 'agent', title: '상담원', ext: '206', status: 'oncall', img: 'staff-jung-yuna', done: 7, last: t('10 09:01') },
    { id: 'S6', name: '오세린', login: 'serin.oh', role: 'agent', title: '상담원', ext: '207', status: 'available', img: 'staff-oh-serin', done: 6, last: t('10 08:50') },
    { id: 'S7', name: '한지우', login: 'jiwoo.han', role: 'agent', title: '상담원(오전)', ext: '208', status: 'off', img: 'staff-han-jiwoo', done: 5, last: t('10 08:49') }
  ];

  function C(id, name, phone, addr, since, prods, memo, dup) {
    return { id: id, name: name, phone: phone, addr: addr, since: since, memo: memo || '', dup: dup || null,
      products: prods.map(function (p) { return { model: p[0], bought: p[1] }; }) };
  }
  var customers = [
    C('C001', '김민준', '010-2481-7735', '서울 마포구 성미산로12길 8', '2019-04-12', [['WM-2410', '2023-03-18'], ['AP-330', '2024-06-02']], '평일 오후 통화 선호'),
    C('C002', '박지은', '010-3392-1048', '경기 성남시 분당구 정자일로 45', '2020-08-03', [['RF-8600', '2022-09-11']]),
    C('C003', '이수빈', '010-5527-9013', '서울 송파구 오금로 31', '2021-02-17', [['RF-8600', '2021-02-17'], ['EC-106', '2025-01-20']], '수거 시 경비실 맡김 가능'),
    C('C004', '정현우', '010-7713-2290', '인천 연수구 송도과학로 16', '2018-11-25', [['DW-1200', '2024-08-30']]),
    C('C005', '강예린', '010-2206-5871', '서울 강서구 공항대로 210', '2022-05-09', [['RV-720', '2025-03-02']]),
    C('C006', '윤성호', '010-8841-3375', '대전 유성구 대학로 99', '2017-09-30', [['WM-2410', '2021-07-14'], ['DH-160', '2023-06-21']]),
    C('C007', '최영희', '010-6650-2217', '부산 해운대구 센텀중앙로 55', '2016-03-14', [['EC-106', '2022-12-03']], '', 'G1'),
    C('C008', '최영희', '010-6650-2217', '부산 해운대구 센텀중앙로 55, 1203호', '2023-10-02', [['VC-950', '2023-10-02']], '온라인 몰 가입 시 새로 등록됨', 'G1'),
    C('C009', '한도경', '010-9183-0562', '광주 서구 상무중앙로 7', '2020-12-21', [['AP-330', '2023-11-05']]),
    C('C010', '송미라', '010-4429-6638', '경기 고양시 일산동구 중앙로 1275', '2019-07-08', [['DH-160', '2022-07-19']]),
    C('C011', '임재성', '010-1234-567', '서울 관악구 남부순환로 1820', '2024-01-15', [['VC-950', '2024-01-15']], '번호 자릿수 확인 필요(엑셀 이전 자료)'),
    C('C012', '오하준', '02-335-1290', '서울 서대문구 연희로 88', '2015-06-19', [['WM-2410', '2020-05-27']]),
    C('C013', '서지호', '010-3170-6624', '경기 수원시 영통구 광교중앙로 140', '2021-10-10', [['EC-106', '2024-02-14'], ['DW-1200', '2026-12-01']]),
    C('C014', '문채원', '010-2958-1137', '서울 은평구 통일로 684', '2023-04-28', [['AP-330', '2025-09-09']]),
    C('C015', '배승민', '010-6083-5521', '울산 남구 삼산로 274', '2019-12-02', [['WM-2410', '2022-01-28']]),
    C('C016', '조아라', '010-7395-2846', '경기 용인시 수지구 포은대로 499', '2020-03-15', [['WM-2410', '2020-03-15'], ['EC-106', '2023-08-08']]),
    C('C017', '홍민석', '010-5812-7790', '대구 수성구 동대구로 330', '2022-06-17', [['DH-160', '2024-06-30']]),
    C('C018', '신유진', '010-8257-3319', '서울 성동구 왕십리로 222', '2024-09-03', [['RV-720', '2024-09-03']]),
    C('C019', '권태윤', '010-9634-1082', '경기 화성시 동탄대로 181', '2021-05-21', [['VC-950', '2023-02-11']]),
    C('C020', '류하린', '010-2719-8853', '세종 한누리대로 2130', '2018-08-08', [['RF-8600', '2019-01-04']]),
    C('C021', '남궁선', '010-4185-2976', '전북 전주시 완산구 홍산로 245', '2017-02-26', [['WM-2410', '2019-10-18']]),
    C('C022', '안지후', '010-7542-6618', '서울 노원구 동일로 1414', '2022-11-12', [['RV-720', '2023-05-05']]),
    C('C023', '장서영', '010-3846-9271', '충북 청주시 흥덕구 대농로 17', '2020-01-30', [['AP-330', '2021-12-24']]),
    C('C024', '백준혁', '010-6391-2257', '경기 부천시 길주로 210', '2023-07-07', [['EC-106', '2023-07-07']]),
    C('C025', '하은별', '010-5068-3392', '서울 동작구 상도로 369', '2021-09-14', [['WM-2410', '2021-09-14']]),
    C('C026', '노경민', '010-8920-4716', '경남 창원시 성산구 중앙대로 151', '2019-03-03', [['DW-1200', '2023-03-12']]),
    C('C027', '유나래', '010-2375-6189', '서울 광진구 능동로 120', '2024-02-19', [['RV-720', '2024-02-19']]),
    C('C028', '전성훈', '010-6728-5503', '강원 춘천시 중앙로 23', '2016-10-05', [['AP-330', '2022-04-16']]),
    C('C029', '구민지', '010-9452-1738', '경기 안양시 동안구 시민대로 230', '2022-08-29', [['VC-950', '2025-06-07']]),
    C('C030', '마동현', '010-3619-8825', '제주 제주시 연북로 60', '2018-05-16', [['RF-8600', '2020-12-12']])
  ];

  // 상담 24건 — [id, 일시, 고객, 유형, 모델, 증상, 처리, 상태, 담당, 재확인, AS번호, 메모]
  var consultRows = [
    ['K01', t('10 14:21'), 'C005', 'as', 'RV-720', '충전 거치대를 인식하지 못함', '원격 점검 후 수거 결정', '접수', 'S1', false, 'AS-2612-0209', '거치대 사진 문자로 받음'],
    ['K02', t('10 13:58'), 'C013', 'order', 'DW-1200', '식기세척기 설치 일정 문의', '설치 기사 일정 안내', '접수', 'S4', false, null, ''],
    ['K03', t('10 13:30'), 'C009', 'as', 'AP-330', '필터 교체 알림이 꺼지지 않음', '센서 초기화 안내, 계속되면 수거', '접수', 'S1', true, 'AS-2612-0208', '재확인: 초기화 후 결과 내일 오전 통화'],
    ['K04', t('10 12:47'), 'C014', 'general', 'AP-330', '보증 기간 확인 문의', '구입일 기준 보증 기간 안내', '완료', 'S3', false, null, ''],
    ['K05', t('10 11:20'), 'C015', 'as', 'WM-2410', '배수 오류 표시가 반복됨', '방문 수거 접수', '접수', 'S5', false, 'AS-2612-0207', ''],
    ['K06', t('10 10:42'), 'C016', 'order', 'EC-106', '내솥 부품 주문', '부품 주문 접수, 결제 안내 예정', '처리 중', 'S6', false, null, ''],
    ['K07', t('10 10:05'), 'C017', 'as', 'DH-160', '물통 가득 표시가 꺼지지 않음', '수거 접수', '접수', 'S6', false, 'AS-2612-0206', ''],
    ['K08', t('10 09:31'), 'C018', 'general', 'RV-720', '서비스 지점 위치 문의', '가까운 지점 안내', '완료', 'S4', false, null, ''],
    ['K09', t('10 09:12'), 'C019', 'as', 'VC-950', '흡입력이 약해짐', '배터리 점검 수거', '접수', 'S3', false, 'AS-2612-0205', ''],
    ['K10', t('09 17:40'), 'C020', 'as', 'RF-8600', '냉동실 성에가 많이 낌', '방문 수거 접수', '접수', 'S5', false, 'AS-2612-0203', ''],
    ['K11', t('09 15:12'), 'C003', 'as', 'RF-8600', '냉장실 온도가 올라감', '방문 수거 12/11 오전', '수거', 'S1', true, 'AS-2612-0198', '재확인: 수거 시간 고객과 다시 맞추기'],
    ['K12', t('09 11:03'), 'C002', 'as', 'RF-8600', '제빙기가 작동하지 않음', '센터 수리 진행', '수리', 'S2', false, 'AS-2612-0195', ''],
    ['K13', t('08 16:25'), 'C004', 'as', 'DW-1200', '세척 중 물이 샘', '급수 밸브 교체', '수리', 'S3', false, 'AS-2612-0193', ''],
    ['K14', t('08 10:10'), 'C006', 'as', 'DH-160', '작동 소음이 큼', '팬 모터 교체', '발송', 'S4', false, 'AS-2612-0190', ''],
    ['K15', t('07 14:44'), 'C012', 'general', 'WM-2410', '통세척 방법 문의', '통세척 순서 안내', '완료', 'S5', true, null, '재확인: 통세척 후 냄새 남는지 확인 전화'],
    ['K16', t('06 13:15'), 'C010', 'as', 'DH-160', '전원이 켜지지 않음', '메인보드 교체', '수리', 'S1', false, 'AS-2612-0188', '무통장 입금 예정이라고 함'],
    ['K17', t('05 11:52'), 'C011', 'as', 'VC-950', '충전이 되지 않음', '충전기 교체 후 발송', '발송', 'S6', false, 'AS-2612-0186', ''],
    ['K18', t('04 15:30'), 'C007', 'order', 'EC-106', '밥솥 패킹 주문', '부품 발송 완료', '완료', 'S3', false, null, ''],
    ['K19', n('28 10:20'), 'C001', 'as', 'WM-2410', '탈수할 때 덜컹거림', '수평 조정·완충 부품 교체 후 발송 완료', '완료', 'S4', false, 'AS-2611-0161', '보증 기간 내 무상 처리'],
    ['K20', n('27 16:02'), 'C008', 'general', 'VC-950', '예비 배터리 구매 문의', '온라인 몰 구매 방법 안내', '완료', 'S5', false, null, ''],
    ['K21', n('25 09:48'), 'C021', 'as', 'WM-2410', '문이 잠긴 채 열리지 않음', '도어 잠금 장치 교체', '수리', 'S2', false, 'AS-2611-0175', ''],
    ['K22', n('20 14:05'), 'C001', 'general', 'AP-330', '교체용 필터 문의', '정품 필터 모델 안내', '완료', 'S3', false, null, ''],
    ['K23', n('18 10:33'), 'C022', 'as', 'RV-720', '바퀴가 자주 걸림', '바퀴 모듈 교체', '발송', 'S6', false, 'AS-2611-0172', ''],
    ['K24', n('15 13:27'), 'C023', 'as', 'AP-330', '작동 중 냄새가 남', '탈취 필터 교체', '완료', 'S4', false, 'AS-2611-0158', '']
  ];
  var staffName = {}; staff.forEach(function (s) { staffName[s.id] = s.name; });
  var consults = consultRows.map(function (r, i) {
    return { id: r[0], at: r[1], customerId: r[2], type: r[3], model: r[4], symptom: r[5], action: r[6], status: r[7], staffId: r[8], recheck: r[9], asId: r[10],
      memos: r[11] ? [{ at: r[1], by: r[8], text: r[11] }] : [], seq: 100 - i };
  });

  // AS 23건(진행 중) + 완료 2건 — [번호, 고객, 모델, 단계, 접수 일시, 상담ID, 담당]
  var stageOrder = ['receive', 'pickup', 'repair', 'ship'];
  var asRows = [
    ['AS-2612-0209', 'C005', 'RV-720', 'receive', t('10 14:21'), 'K01', 'S1'],
    ['AS-2612-0208', 'C009', 'AP-330', 'receive', t('10 13:30'), 'K03', 'S1'],
    ['AS-2612-0207', 'C015', 'WM-2410', 'receive', t('10 11:20'), 'K05', 'S5'],
    ['AS-2612-0206', 'C017', 'DH-160', 'receive', t('10 10:05'), 'K07', 'S6'],
    ['AS-2612-0205', 'C019', 'VC-950', 'receive', t('10 09:12'), 'K09', 'S3'],
    ['AS-2612-0203', 'C020', 'RF-8600', 'receive', t('09 17:40'), 'K10', 'S5'],
    ['AS-2612-0201', 'C024', 'EC-106', 'pickup', t('09 13:20'), null, 'S4'],
    ['AS-2612-0200', 'C025', 'WM-2410', 'pickup', t('09 11:45'), null, 'S3'],
    ['AS-2612-0198', 'C003', 'RF-8600', 'pickup', t('09 15:12'), 'K11', 'S1'],
    ['AS-2612-0197', 'C026', 'DW-1200', 'pickup', t('08 17:02'), null, 'S6'],
    ['AS-2612-0196', 'C027', 'RV-720', 'pickup', t('08 15:30'), null, 'S5'],
    ['AS-2612-0195', 'C002', 'RF-8600', 'repair', t('09 11:03'), 'K12', 'S2'],
    ['AS-2612-0193', 'C004', 'DW-1200', 'repair', t('08 16:25'), 'K13', 'S3'],
    ['AS-2612-0192', 'C028', 'AP-330', 'repair', t('08 09:50'), null, 'S4'],
    ['AS-2612-0191', 'C029', 'VC-950', 'repair', t('07 16:18'), null, 'S6'],
    ['AS-2612-0189', 'C030', 'RF-8600', 'repair', t('06 10:27'), null, 'S5'],
    ['AS-2612-0188', 'C010', 'DH-160', 'repair', t('06 13:15'), 'K16', 'S1'],
    ['AS-2612-0185', 'C013', 'EC-106', 'repair', t('05 09:36'), null, 'S3'],
    ['AS-2611-0175', 'C021', 'WM-2410', 'repair', n('25 09:48'), 'K21', 'S2'],
    ['AS-2612-0190', 'C006', 'DH-160', 'ship', t('08 10:10'), 'K14', 'S4'],
    ['AS-2612-0186', 'C011', 'VC-950', 'ship', t('05 11:52'), 'K17', 'S6'],
    ['AS-2612-0183', 'C016', 'WM-2410', 'ship', t('04 14:12'), null, 'S3'],
    ['AS-2611-0172', 'C022', 'RV-720', 'ship', n('18 10:33'), 'K23', 'S6'],
    ['AS-2611-0161', 'C001', 'WM-2410', 'done', n('28 10:20'), 'K19', 'S4'],
    ['AS-2611-0158', 'C023', 'AP-330', 'done', n('15 13:27'), 'K24', 'S4']
  ];
  var invoices = {   // 수리비(부품+공임)
    'AS-2612-0195': [118000, 34000], 'AS-2612-0193': [42000, 25000], 'AS-2612-0192': [72000, 28000], 'AS-2612-0191': [38000, 20000],
    'AS-2612-0189': [96000, 32000], 'AS-2612-0188': [168000, 42000], 'AS-2612-0185': [24000, 15000], 'AS-2611-0175': [30000, 15000],
    'AS-2612-0190': [93000, 35000], 'AS-2612-0186': [64000, 25000], 'AS-2612-0183': [540000, 70000], 'AS-2611-0172': [262000, 50000]
  };
  function addHours(ts, h) {   // 단순 시각 더하기(시연용)
    var d = new Date(ts.replace(' ', 'T') + '+09:00'); d = new Date(d.getTime() + h * 3600000 + 9 * 3600000);
    function p(x) { return String(x).padStart(2, '0'); }
    return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) + ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + ':00';
  }
  var asCases = asRows.map(function (r) {
    var stage = r[3]; var hist = [{ stage: 'receive', at: r[4], by: r[6] }];
    var upto = stage === 'done' ? 4 : stageOrder.indexOf(stage);
    for (var i = 1; i <= upto && i < 4; i++) hist.push({ stage: stageOrder[i], at: addHours(r[4], i * 20 + 2), by: r[6] });
    if (stage === 'done') hist.push({ stage: 'done', at: addHours(r[4], 100), by: r[6] });
    var inv = invoices[r[0]];
    var c = { id: r[0], customerId: r[1], model: r[2], stage: stage, receivedAt: r[4], consultId: r[5], staffId: r[6], history: hist,
      invoice: inv ? { parts: inv[0], labor: inv[1] } : null, payId: null, courier: '', tracking: '' };
    if (r[0] === 'AS-2612-0198') hist[1] = { stage: 'pickup', at: t('10 09:40'), by: 'S1' };
    if (stage === 'ship' || stage === 'done') { c.courier = '모아택배'; c.tracking = '6120' + r[0].slice(-4) + '3318'; }
    if (r[0] === 'AS-2611-0161') { c.invoice = { parts: 0, labor: 0, free: true }; }
    return c;
  });

  // 결제 10건 — 결제 완료 합계(12월) 1,284,000원
  var payRows = [
    ['P01', t('10 13:40'), 'C002', 'AS-2612-0195', 152000, 'card', 'pending', ''],
    ['P02', t('10 11:05'), 'C004', 'AS-2612-0193', 67000, 'card', 'pending', ''],
    ['P03', t('09 16:20'), 'C010', 'AS-2612-0188', 210000, 'bank', 'pending', ''],
    ['P04', t('08 15:10'), 'C021', 'AS-2611-0175', 45000, 'card', 'paid', '27193568'],
    ['P05', t('09 10:30'), 'C006', 'AS-2612-0190', 128000, 'card', 'paid', '31620957'],
    ['P06', t('06 14:02'), 'C011', 'AS-2612-0186', 89000, 'bank', 'paid', ''],
    ['P07', t('03 11:47'), 'C022', 'AS-2611-0172', 312000, 'card', 'paid', '18852031'],
    ['P08', t('05 16:35'), 'C016', 'AS-2612-0183', 610000, 'card', 'paid', '52278619'],
    ['P09', t('09 15:58'), 'C028', 'AS-2612-0192', 100000, 'bank', 'paid', ''],
    ['P10', t('07 17:20'), 'C029', 'AS-2612-0191', 58000, 'card', 'expired', '']
  ];
  var payments = payRows.map(function (r) {
    return { id: r[0], at: r[1], customerId: r[2], asId: r[3], amount: r[4], method: r[5], status: r[6], approval: r[7], paidAt: r[6] === 'paid' ? addHours(r[1], 2) : '' };
  });
  payments.forEach(function (p) { var a = asCases.filter(function (x) { return x.id === p.asId; })[0]; if (a) a.payId = p.id; });
  // P04 금액 45,000 = 부품 30,000 + 공임 15,000 (AS-2611-0175)

  // 입금 10건: 자동 확인 7 · 금액 불일치 2 · 미확인 1
  var deposits = [
    { id: 'D01', at: t('10 14:32'), who: '송미라', bank: '누리은행', amount: 205000, claim: { asId: 'AS-2612-0188', payId: 'P03', amount: 210000, customerId: 'C010' }, status: 'mismatch', memo: '' },
    { id: 'D02', at: t('10 11:18'), who: '정은숙', bank: '하늘은행', amount: 67000, claim: null, guess: 'C004', status: 'unconfirmed', memo: '' },
    { id: 'D03', at: t('09 17:05'), who: '전성훈', bank: '모아은행', amount: 100000, claim: { asId: 'AS-2612-0192', payId: 'P09', amount: 100000, customerId: 'C028' }, status: 'auto', memo: '' },
    { id: 'D04', at: t('09 10:40'), who: '하은별', bank: '누리은행', amount: 33000, claim: { asId: 'AS-2612-0200', payId: null, amount: 38000, customerId: 'C025', label: '출장 점검비' }, status: 'mismatch', memo: '' },
    { id: 'D05', at: t('06 15:22'), who: '임재성', bank: '하늘은행', amount: 89000, claim: { asId: 'AS-2612-0186', payId: 'P06', amount: 89000, customerId: 'C011' }, status: 'auto', memo: '' },
    { id: 'D06', at: t('05 13:08'), who: '최영희', bank: '모아은행', amount: 18000, claim: { asId: null, payId: null, amount: 18000, customerId: 'C007', label: '부품 주문(패킹)' }, status: 'auto', memo: '' },
    { id: 'D07', at: t('04 10:51'), who: '서지호', bank: '누리은행', amount: 26000, claim: { asId: null, payId: null, amount: 26000, customerId: 'C013', label: '부품 주문(필터)' }, status: 'auto', memo: '' },
    { id: 'D08', at: t('03 16:27'), who: '배승민', bank: '하늘은행', amount: 52000, claim: { asId: null, payId: null, amount: 52000, customerId: 'C015', label: '부품 주문(호스)' }, status: 'auto', memo: '' },
    { id: 'D09', at: t('02 11:14'), who: '조아라', bank: '모아은행', amount: 31000, claim: { asId: null, payId: null, amount: 31000, customerId: 'C016', label: '부품 주문(내솥)' }, status: 'auto', memo: '' },
    { id: 'D10', at: t('01 09:58'), who: '노경민', bank: '누리은행', amount: 47000, claim: { asId: null, payId: null, amount: 47000, customerId: 'C026', label: '부품 주문(바구니)' }, status: 'auto', memo: '' }
  ];

  // 통화 20건 — [일시, 구분, 번호, 고객, 초, 상담원]
  var callRows = [
    [t('10 14:18'), 'in', '010-2206-5871', 'C005', 312, 'S1'], [t('10 13:52'), 'out', '010-3170-6624', 'C013', 148, 'S4'],
    [t('10 13:27'), 'in', '010-9183-0562', 'C009', 265, 'S1'], [t('10 13:05'), 'missed', '010-7395-2846', 'C016', 0, 'S5'],
    [t('10 12:44'), 'in', '010-2958-1137', 'C014', 131, 'S3'], [t('10 11:16'), 'in', '010-6083-5521', 'C015', 287, 'S5'],
    [t('10 10:58'), 'out', '010-7713-2290', 'C004', 96, 'S3'], [t('10 10:39'), 'in', '010-7395-2846', 'C016', 203, 'S6'],
    [t('10 10:02'), 'in', '010-5812-7790', 'C017', 244, 'S6'], [t('10 09:40'), 'out', '010-5527-9013', 'C003', 118, 'S1'],
    [t('10 09:28'), 'in', '010-8257-3319', 'C018', 87, 'S4'], [t('10 09:10'), 'in', '010-9634-1082', 'C019', 226, 'S3'],
    [t('10 09:02'), 'missed', '010-2719-8853', 'C020', 0, 'S5'], [t('09 17:36'), 'in', '010-2719-8853', 'C020', 251, 'S5'],
    [t('09 16:15'), 'out', '010-4429-6638', 'C010', 173, 'S1'], [t('09 15:08'), 'in', '010-5527-9013', 'C003', 298, 'S1'],
    [t('09 11:00'), 'in', '010-3392-1048', 'C002', 342, 'S2'], [t('08 16:21'), 'in', '010-7713-2290', 'C004', 276, 'S3'],
    [n('28 10:16'), 'in', '010-2481-7735', 'C001', 384, 'S4'], [n('20 14:02'), 'in', '010-2481-7735', 'C001', 157, 'S3']
  ];
  var calls = callRows.map(function (r, i) { return { id: 'L' + String(i + 1).padStart(2, '0'), at: r[0], dir: r[1], phone: r[2], customerId: r[3], sec: r[4], staffId: r[5], rec: r[4] > 0, seq: 100 - i }; });

  // 알림톡 문구 6개
  var templates = [
    { id: 'T1', name: '접수 안내', kind: 'as-received', review: 'approved', body: '[모아린 AS센터] #{고객명}님, #{제품명} AS 접수가 완료되었습니다.\n접수 번호: #{접수번호}\n수거 일정은 담당 상담원이 다시 안내드립니다.' },
    { id: 'T2', name: '수거 일정 안내', kind: 'pickup', review: 'approved', body: '[모아린 AS센터] #{고객명}님, #{제품명} 방문 수거가 #{수거일}로 잡혔습니다.\n변경이 필요하면 이 번호로 연락 주세요.' },
    { id: 'T3', name: '비용 안내', kind: 'cost', review: 'approved', body: '[모아린 AS센터] #{고객명}님, #{접수번호} 수리비는 #{금액}입니다.\n(부품 #{부품비} + 공임 #{공임})' },
    { id: 'T4', name: '결제 링크', kind: 'pay-link', review: 'approved', body: '[모아린 AS센터] #{고객명}님, 수리비 #{금액} 결제 링크입니다.\n#{결제링크}\n결제 후 수리 제품을 바로 발송합니다.' },
    { id: 'T5', name: '발송 안내', kind: 'ship-notice', review: 'approved', body: '[모아린 AS센터] #{고객명}님, 수리한 #{제품명}을 발송했습니다.\n#{택배사} 송장 번호 #{송장번호}' },
    { id: 'T6', name: '만족도 조사', kind: 'survey', review: 'pending', body: '[모아린 AS센터] #{고객명}님, 이번 AS는 어떠셨나요?\n1분 설문에 답해 주시면 서비스 개선에 반영하겠습니다.' }
  ];

  // 문자·알림톡 16건 (실패 2)
  var msgRows = [
    [t('10 14:22'), 'alimtalk', 'C005', 'T1', 'as-received', true, 'sent', ''],
    [t('10 13:41'), 'sms', 'C002', 'T4', 'pay-link', false, 'sent', ''],
    [t('10 13:31'), 'alimtalk', 'C009', 'T1', 'as-received', true, 'sent', ''],
    [t('10 12:10'), 'alimtalk', 'C011', 'T5', 'ship-notice', true, 'failed', '번호 형식 오류(자릿수 부족)'],
    [t('10 11:21'), 'alimtalk', 'C015', 'T1', 'as-received', true, 'sent', ''],
    [t('10 11:06'), 'sms', 'C004', 'T4', 'pay-link', false, 'sent', ''],
    [t('10 10:06'), 'alimtalk', 'C017', 'T1', 'as-received', true, 'sent', ''],
    [t('10 09:41'), 'alimtalk', 'C003', 'T2', 'pickup', true, 'sent', ''],
    [t('10 09:13'), 'alimtalk', 'C019', 'T1', 'as-received', true, 'sent', ''],
    [t('09 17:41'), 'alimtalk', 'C020', 'T1', 'as-received', true, 'sent', ''],
    [t('09 16:21'), 'alimtalk', 'C010', 'T3', 'cost', true, 'sent', ''],
    [t('09 15:13'), 'alimtalk', 'C003', 'T1', 'as-received', true, 'sent', ''],
    [t('09 14:02'), 'sms', 'C025', 'T2', 'pickup', false, 'failed', '통신사 일시 오류'],
    [t('08 10:31'), 'alimtalk', 'C006', 'T5', 'ship-notice', true, 'sent', ''],
    [n('30 10:00'), 'alimtalk', 'C001', 'T6', 'survey', true, 'sent', ''],
    [n('28 15:10'), 'alimtalk', 'C001', 'T5', 'ship-notice', true, 'sent', '']
  ];
  var messages = msgRows.map(function (r, i) {
    return { id: 'M' + String(i + 1).padStart(2, '0'), at: r[0], channel: r[1], customerId: r[2], templateId: r[3], kind: r[4], auto: r[5], status: r[6], reason: r[7], staffId: r[5] ? null : 'S1', seq: 100 - i, text: '' };
  });

  var autoRules = [
    { id: 'R1', when: 'AS 상담을 접수로 저장할 때', templateId: 'T1', channel: '알림톡', on: true, trigger: 'as-received' },
    { id: 'R2', when: '수거 단계로 바뀔 때', templateId: 'T2', channel: '알림톡', on: true, trigger: 'pickup' },
    { id: 'R3', when: '수리비가 확정될 때', templateId: 'T3', channel: '알림톡', on: false, trigger: 'cost' },
    { id: 'R4', when: '발송 단계로 바뀔 때', templateId: 'T5', channel: '알림톡', on: true, trigger: 'ship-notice' },
    { id: 'R5', when: 'AS 완료 3일 뒤', templateId: 'T6', channel: '알림톡', on: false, trigger: 'survey' },
    { id: 'R6', when: '입금 금액이 청구액과 다를 때', templateId: null, channel: '상담원 화면 알림', on: true, trigger: 'mismatch' }
  ];

  var notices = [
    { id: 'N1', at: t('10 08:30'), title: '12월 셋째 주 수거 기사 배정 변경', author: 'S2', target: '전체', important: true, readBy: ['S2', 'S3', 'S4'], body: '12월 15일(월)부터 서울 서부권 수거는 오후 1시~5시로 바뀝니다.\n고객에게 수거 일정을 안내할 때 오전 방문은 동부권만 가능하다고 안내해 주세요.' },
    { id: 'N2', at: t('09 17:10'), title: '알림톡 「비용 안내」 문구 개정', author: 'S2', target: '상담원', important: false, readBy: ['S2', 'S3', 'S5', 'S6', 'S7'], body: '비용 안내 문구에 부품비와 공임을 나눠 적도록 바꿨습니다.\n관리자 화면 알림톡 문구에서 새 문구를 확인할 수 있습니다.' },
    { id: 'N3', at: t('05 09:00'), title: '연말 AS 접수 마감 일정', author: 'S1', target: '전체', important: true, readBy: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'], body: '12월 31일은 오후 3시에 방문 수거 접수를 마감합니다. 전화 상담은 평소대로 오후 6시까지입니다.' },
    { id: 'N4', at: t('01 10:20'), title: '고객정보 열람 사유 입력 안내', author: 'S2', target: '전체', important: false, readBy: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'], body: '고객 통합 화면 열람은 모두 기록됩니다. 상담과 무관한 열람은 하지 말아 주세요.' },
    { id: 'N5', at: n('25 14:00'), title: '신규 모델 RV-720 상담 가이드', author: 'S1', target: '상담원', important: false, readBy: ['S1', 'S3', 'S4', 'S5', 'S6', 'S7'], body: '로봇청소기 RV-720의 자주 묻는 증상과 원격 점검 순서를 정리했습니다. 충전 거치대 인식 문제는 먼저 거치대 위치를 확인하게 안내해 주세요.' }
  ];

  var accessLogs = [
    [t('10 14:19'), 'S1', 'C005', '수신 팝업'], [t('10 14:19'), 'S1', 'C005', '고객 통합 화면'], [t('10 13:53'), 'S4', 'C013', '고객 통합 화면'],
    [t('10 13:28'), 'S1', 'C009', '고객 통합 화면'], [t('10 12:45'), 'S3', 'C014', '수신 팝업'], [t('10 11:17'), 'S5', 'C015', '고객 통합 화면'],
    [t('10 10:59'), 'S3', 'C004', '상담 상세'], [t('10 10:40'), 'S6', 'C016', '고객 통합 화면'], [t('10 10:03'), 'S6', 'C017', '수신 팝업'],
    [t('10 09:41'), 'S1', 'C003', '고객 통합 화면'], [t('10 09:29'), 'S4', 'C018', '고객 통합 화면'], [t('10 09:11'), 'S3', 'C019', '수신 팝업'],
    [t('09 17:37'), 'S5', 'C020', '고객 통합 화면'], [t('09 16:16'), 'S1', 'C010', '상담 상세'], [t('09 15:09'), 'S1', 'C003', '수신 팝업']
  ].map(function (r, i) { return { id: 'A' + (i + 1), at: r[0], staffId: r[1], customerId: r[2], screen: r[3], ip: '10.20.3.' + (11 + Number(r[1].slice(1))), seq: 100 - i }; });

  var loginLogs = [
    [t('10 13:02'), 'S7', 'logout'], [t('10 09:01'), 'S5', 'login'], [t('10 08:58'), 'S4', 'login'], [t('10 08:56'), 'S4', 'fail'],
    [t('10 08:55'), 'S3', 'login'], [t('10 08:52'), 'S1', 'login'], [t('10 08:50'), 'S6', 'login'], [t('10 08:49'), 'S7', 'login'],
    [t('10 08:47'), 'S2', 'login'], [t('10 08:31'), 'S2', 'logout'], [t('10 08:12'), 'S2', 'login'], [t('10 07:58'), 'S1', 'login']
  ].map(function (r, i) { return { id: 'G' + (i + 1), at: r[0], staffId: r[1], kind: r[2], ip: '10.20.3.' + (11 + Number(r[1].slice(1))), device: '상담석 PC ' + r[1].slice(1) + '번 · 웹 브라우저', seq: 100 - i }; });

  var migration = {
    file: '상담기록_2016-2026.xlsx 외 2개', uploadedAt: t('08 18:20'), total: 70312, migrated: 69874, customers: 45186, needCheck: 438,
    issues: [
      { row: 12087, field: '전화번호', before: '010-1234-567', after: '확인 필요(자릿수 부족)', fixable: false },
      { row: 23310, field: '접수일', before: '24.13.02', after: '확인 필요(13월)', fixable: false },
      { row: 31852, field: '전화번호', before: '0107713229O', after: '010-7713-2290', fixable: true },
      { row: 40227, field: '접수일', before: '2023년3월5일', after: '2023-03-05', fixable: true },
      { row: 51963, field: '고객명', before: '최 영희', after: '최영희', fixable: true },
      { row: 66018, field: '전화번호', before: '+82 10 5527 9013', after: '010-5527-9013', fixable: true }
    ]
  };

  window.SEED = {
    products: products, staff: staff, customers: customers, consults: consults, asCases: asCases, payments: payments, deposits: deposits,
    calls: calls, messages: messages, templates: templates, autoRules: autoRules, notices: notices, accessLogs: accessLogs, loginLogs: loginLogs,
    migration: migration,
    api: { key: 'mrn_sk_5f2a9c71e8d3b06a1f7c', keyIssued: '2026-09-01', logs: [
      { at: t('10 14:05'), api: 'customers', status: 200, ms: 42, by: '쇼핑몰 주문 시스템' },
      { at: t('10 13:47'), api: 'consultations', status: 201, ms: 88, by: '쇼핑몰 주문 시스템' },
      { at: t('10 11:30'), api: 'customers', status: 200, ms: 39, by: '쇼핑몰 주문 시스템' }
    ], todayCalls: { customers: 1286, consultations: 213 } },
    security: { autoLogout: '30', reasonRequired: true, adminOnly: ['직원 관리', '통계', '고객정보 열람 기록', '접속 기록', '보안 설정', '데이터 이전', '외부 연동 API'] },
    session: { userId: 'S1' },
    kpiBase: { consultsToday: 38, callsToday: 81, missedToday: 6 }
  };
})();
