/* 카드다리 공통: 저장소(localStorage carddari.v1)·샘플 데이터·형식·아이콘·UI 도구. index/admin/pay 세 페이지가 함께 쓴다. */
(function (W) {
  'use strict';
  var KEY = 'carddari.v1';
  var FEE_RATE = 0.03, MONTH_LIMIT = 30000000;
  var STATUS = ['승인 대기', '보완 필요', '결제 가능', '결제 완료', '송금 예약', '송금 완료', '송금 실패'];
  var TYPES = { rent: '임대료', payroll: '인건비', goods: '물품대금', etc: '기타' };
  var BANKS = ['국민은행', '신한은행', '우리은행', '하나은행', '기업은행', '농협은행', '카카오뱅크', '토스뱅크', 'SC제일은행', '부산은행'];

  /* ── 형식 ── */
  function pad(n) { return String(n).padStart(2, '0'); }
  function iso(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function fd(s) { return s ? s.slice(0, 10).replace(/-/g, '.') : ''; }
  function ft(s) { return s ? s.slice(11, 16) : ''; }
  function fdt(s) { return s ? fd(s) + ' ' + ft(s) : ''; }
  function num(n) { return Math.round(n || 0).toLocaleString('ko-KR'); }
  function won(n) { return num(n) + '원'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fee(a) { return Math.round(a * FEE_RATE); }
  function maskAcct(a) { var d = String(a || '').replace(/\D/g, ''); return d.length > 6 ? d.slice(0, 3) + '-••••-' + d.slice(-3) : d; }
  function initials(n) { return String(n || '?').replace(/[()（）\s]/g, '').slice(0, 1); }
  function tint(n) { var h = 0; String(n).split('').forEach(function (c) { h = (h + c.charCodeAt(0)) % 5; }); return 't' + (h + 1); }

  /* ── 샘플 데이터 ── */
  function seed() {
    var ev = function (name, size, kind) { return { name: name, size: size, kind: kind }; };
    var deals = [
      // 온결상사(u1)
      { id: 'DL-2412-0041', seq: 41, uid: 'u1', type: 'payroll', counterparty: '박서윤 (주방 보조)', bank: '우리은행', account: '1002-748-221903', holder: '박서윤', amount: 2186400, sender: '온결상사 12월 급여', status: '승인 대기', createdAt: '2026-12-22T09:12', evidence: [ev('근로계약서_박서윤.pdf', '412KB', 'contract'), ev('급여명세서_2026-12.pdf', '186KB', 'payslip')], reviewLog: [], recurring: null },
      { id: 'DL-2412-0039', seq: 39, uid: 'u1', type: 'goods', counterparty: '청솔포장재', bank: '기업은행', account: '284-019372-01-018', holder: '청솔포장재 주식회사', amount: 1327700, sender: '온결상사 포장재', status: '승인 대기', createdAt: '2026-12-21T16:40', evidence: [ev('세금계산서_청솔포장재_2412.pdf', '238KB', 'invoice')], reviewLog: [], recurring: null },
      { id: 'DL-2412-0036', seq: 36, uid: 'u1', type: 'rent', counterparty: '오재혁 (그린빌딩)', bank: '하나은행', account: '391-910248-77207', holder: '오재혁', amount: 3218500, sender: '온결상사 1월 임대료', status: '결제 가능', createdAt: '2026-12-19T10:05', evidence: [ev('임대차계약서_그린빌딩_1층.pdf', '1.2MB', 'lease')], reviewLog: [{ at: '2026-12-20T11:32', by: '심사팀 한도윤', action: '승인' }], recurring: { day: 5 } },
      { id: 'DL-2412-0033', seq: 33, uid: 'u1', type: 'goods', counterparty: '미르정육 상회', bank: '농협은행', account: '302-1184-5527-61', holder: '미르정육상회', amount: 864250, sender: '온결상사 정육', status: '보완 필요', createdAt: '2026-12-18T14:22', evidence: [ev('세금계산서_미르정육_1218.pdf', '204KB', 'invoice')], reviewLog: [{ at: '2026-12-19T09:48', by: '심사팀 한도윤', action: '보완 요청', reason: '세금계산서 공급가액(824,250원)과 등록 금액(864,250원)이 달라요. 금액을 고치거나 맞는 세금계산서를 올려 주세요.' }], recurring: null },
      { id: 'DL-2412-0030', seq: 30, uid: 'u1', type: 'payroll', counterparty: '김도현 (홀 매니저)', bank: '카카오뱅크', account: '3333-08-4471926', holder: '김도현', amount: 2412880, sender: '온결상사 12월 급여', status: '송금 예약', createdAt: '2026-12-16T18:03', evidence: [ev('근로계약서_김도현.pdf', '398KB', 'contract')], reviewLog: [{ at: '2026-12-17T10:14', by: '심사팀 한도윤', action: '승인' }], recurring: null,
        payment: { at: '2026-12-17T13:41', parts: [{ cardId: 'c1', amount: 2485266, inst: 3, approval: '30417726' }], fee: 72386, points: 0, total: 2485266, method: 'card' },
        transfer: { mode: 'scheduled', at: '2026-12-24T10:00', status: '예약', receipt: null } },
      { id: 'DL-2412-0024', seq: 24, uid: 'u1', type: 'rent', counterparty: '오재혁 (그린빌딩)', bank: '하나은행', account: '391-910248-77207', holder: '오재혁', amount: 3218500, sender: '온결상사 12월 임대료', status: '송금 완료', createdAt: '2026-12-02T09:40', evidence: [ev('임대차계약서_그린빌딩_1층.pdf', '1.2MB', 'lease')], reviewLog: [{ at: '2026-12-02T15:10', by: '심사팀 한도윤', action: '승인' }], recurring: { day: 5 },
        payment: { at: '2026-12-05T09:02', parts: [{ cardId: 'c1', amount: 3315055, inst: 0, approval: '29881402' }], fee: 96555, points: 0, total: 3315055, method: 'card' },
        transfer: { mode: 'now', at: '2026-12-05T09:03', status: '완료', receipt: 'TR-261205-0912' } },
      { id: 'DL-2412-0019', seq: 19, uid: 'u1', type: 'goods', counterparty: '새벽농산', bank: '농협은행', account: '351-0927-4418-03', holder: '새벽농산', amount: 1742600, sender: '온결상사 채소', status: '송금 완료', createdAt: '2026-12-01T11:18', evidence: [ev('세금계산서_새벽농산_1201.pdf', '221KB', 'invoice')], reviewLog: [{ at: '2026-12-01T16:02', by: '심사팀 한도윤', action: '승인' }], recurring: null,
        payment: { at: '2026-12-03T10:21', parts: [{ cardId: 'c2', amount: 1029000, inst: 0, approval: '29710385' }, { cardId: 'c1', amount: 765878, inst: 0, approval: '29710386' }], fee: 52278, points: 0, total: 1794878, method: 'split' },
        transfer: { mode: 'now', at: '2026-12-03T10:22', status: '완료', receipt: 'TR-261203-0441' } },
      { id: 'DL-2411-0087', seq: 12, uid: 'u1', type: 'payroll', counterparty: '박서윤 (주방 보조)', bank: '우리은행', account: '1002-748-221903', holder: '박서윤', amount: 2186400, sender: '온결상사 11월 급여', status: '송금 완료', createdAt: '2026-11-24T17:30', evidence: [ev('급여명세서_2026-11.pdf', '181KB', 'payslip')], reviewLog: [{ at: '2026-11-25T09:20', by: '심사팀 한도윤', action: '승인' }], recurring: null,
        payment: { at: '2026-11-25T10:05', parts: [{ cardId: 'c1', amount: 2247992, inst: 2, approval: '28120934' }], fee: 65592, points: 4000, total: 2247992, method: 'card' },
        transfer: { mode: 'now', at: '2026-11-25T10:06', status: '완료', receipt: 'TR-261125-1730' } },
      { id: 'DL-2411-0079', seq: 9, uid: 'u1', type: 'goods', counterparty: '청솔포장재', bank: '기업은행', account: '284-019372-01-018', holder: '청솔포장재 주식회사', amount: 968300, sender: '온결상사 포장재', status: '송금 완료', createdAt: '2026-11-19T13:12', evidence: [ev('세금계산서_청솔포장재_2411.pdf', '232KB', 'invoice')], reviewLog: [{ at: '2026-11-19T17:44', by: '심사팀 한도윤', action: '승인' }], recurring: null,
        payment: { at: '2026-11-20T08:55', parts: [{ cardId: 'c2', amount: 997349, inst: 0, approval: '27904118' }], fee: 29049, points: 0, total: 997349, method: 'card' },
        transfer: { mode: 'now', at: '2026-11-20T08:56', status: '완료', receipt: 'TR-261120-0855' } },
      // 다른 회원(운영자 화면)
      { id: 'DL-2412-0042', seq: 42, uid: 'u2', member: '해담베이커리', type: 'rent', counterparty: '윤가은 (망원동 상가)', bank: '국민은행', account: '612301-04-188274', holder: '윤가은', amount: 2640000, sender: '해담베이커리 1월 월세', status: '승인 대기', createdAt: '2026-12-22T08:31', evidence: [ev('임대차계약서_망원동.pdf', '980KB', 'lease')], reviewLog: [], recurring: null },
      { id: 'DL-2412-0037', seq: 37, uid: 'u3', member: '로운인테리어', type: 'goods', counterparty: '대진목재', bank: '신한은행', account: '140-012-883164', holder: '대진목재', amount: 4381900, sender: '로운인테리어 자재', status: '승인 대기', createdAt: '2026-12-21T11:05', evidence: [ev('세금계산서_대진목재.pdf', '244KB', 'invoice'), ev('거래명세서_대진목재.pdf', '173KB', 'statement')], reviewLog: [], recurring: null },
      { id: 'DL-2412-0028', seq: 28, uid: 'u4', member: '바른세무회계', type: 'payroll', counterparty: '이수아', bank: '토스뱅크', account: '1908-4477-3021', holder: '이수아', amount: 1955300, sender: '바른세무회계 급여', status: '송금 실패', createdAt: '2026-12-20T09:30', evidence: [ev('근로계약서_이수아.pdf', '366KB', 'contract')], reviewLog: [{ at: '2026-12-20T14:02', by: '심사팀 한도윤', action: '승인' }], recurring: null,
        payment: { at: '2026-12-22T09:58', parts: [{ cardId: 'x', amount: 2013959, inst: 0, approval: '31055207' }], fee: 58659, points: 0, total: 2013959, method: 'card' },
        transfer: { mode: 'now', at: '2026-12-22T10:00', status: '실패', receipt: null, fail: '받는 은행 점검 시간(00:00~00:30 아님) — 은행 응답 지연으로 이체 실패' } },
      { id: 'DL-2412-0021', seq: 21, uid: 'u2', member: '해담베이커리', type: 'goods', counterparty: '밀가루상회 한결', bank: '국민은행', account: '533701-01-402917', holder: '한결상회', amount: 1184300, sender: '해담베이커리 원재료', status: '송금 완료', createdAt: '2026-12-08T10:12', evidence: [ev('세금계산서_한결.pdf', '201KB', 'invoice')], reviewLog: [{ at: '2026-12-08T13:20', by: '심사팀 한도윤', action: '승인' }], recurring: null,
        payment: { at: '2026-12-09T09:30', parts: [{ cardId: 'x', amount: 1219829, inst: 0, approval: '29977431' }], fee: 35529, points: 0, total: 1219829, method: 'card' },
        transfer: { mode: 'now', at: '2026-12-09T09:31', status: '완료', receipt: 'TR-261209-0930' } }
    ];
    var requests = [
      { id: 'RQ-2412-0009', seq: 40, uid: 'u1', buyer: '소담한식 (대표 배하린)', phone: '010-2954-1187', amount: 892400, desc: '12월 반찬 용기·포장 납품', evidence: [ev('거래명세서_소담한식_1221.pdf', '158KB', 'statement')], status: '승인 대기', createdAt: '2026-12-21T17:55', sentAt: null, paid: null, reviewLog: [] },
      { id: 'RQ-2412-0008', seq: 38, uid: 'u1', buyer: '하루공방 (대표 신예린)', phone: '010-6612-4093', amount: 615000, desc: '공방 클래스용 원두 2kg × 15', evidence: [ev('거래명세서_하루공방.pdf', '149KB', 'statement')], status: '승인됨', createdAt: '2026-12-20T13:10', sentAt: null, paid: null, reviewLog: [{ at: '2026-12-21T10:02', by: '심사팀 한도윤', action: '승인' }] },
      { id: 'RQ-2412-0007', seq: 35, uid: 'u1', buyer: '라온카페 (대표 문지후)', phone: '010-4821-7306', amount: 1264000, desc: '12월 원두 납품 대금 (블렌드 40kg)', evidence: [ev('거래명세서_라온카페_1219.pdf', '162KB', 'statement')], status: '승인됨', createdAt: '2026-12-19T15:40', sentAt: '2026-12-21T15:20', paid: null, reviewLog: [{ at: '2026-12-20T10:41', by: '심사팀 한도윤', action: '승인' }] },
      { id: 'RQ-2412-0004', seq: 20, uid: 'u1', buyer: '모퉁이서점 (대표 고은채)', phone: '010-3307-5524', amount: 437800, desc: '서점 카페 코너 원두·시럽', evidence: [ev('거래명세서_모퉁이서점.pdf', '140KB', 'statement')], status: '승인됨', createdAt: '2026-12-11T11:20', sentAt: '2026-12-12T09:10', reviewLog: [{ at: '2026-12-11T16:30', by: '심사팀 한도윤', action: '승인' }],
        paid: { at: '2026-12-15T14:27', inst: 0, approval: '29230588', fee: 13134, total: 450934, card: '삼성카드 ••8812', transferAt: '2026-12-15T16:00' } }
    ];
    var cards = [
      { id: 'c1', uid: 'u1', last4: '4021', alias: '운영비 카드', issuer: '신한카드', kind: 'biz', holder: '정민서', status: '사용 중', isDefault: true, face: 'dark', limit: 10000000, exp: '2029.08' },
      { id: 'c2', uid: 'u1', last4: '7719', alias: '식자재 카드', issuer: 'KB국민카드', kind: 'biz', holder: '정민서', status: '사용 중', isDefault: false, face: 'dark', limit: 5000000, exp: '2028.11' },
      { id: 'c3', uid: 'u1', last4: '3307', alias: '대표 개인카드', issuer: '현대카드', kind: 'app', holder: '정민서', status: '사용 중', isDefault: false, face: 'light', limit: 3000000, exp: '2030.02' },
      { id: 'c4', uid: 'u1', last4: '5582', alias: '예비 카드', issuer: '하나카드', kind: 'biz', holder: '정민서', status: '정지', isDefault: false, face: 'light', limit: 2000000, exp: '2027.01' }
    ];
    var points = [
      { uid: 'u1', at: '2026-03-14T10:20', desc: '가입 적립', kind: '적립', amount: 5000 },
      { uid: 'u1', at: '2026-06-02T15:41', desc: '친구 초대 적립 — 해담베이커리 가입', kind: '적립', amount: 5000 },
      { uid: 'u1', at: '2026-09-18T11:07', desc: '친구 초대 적립 — 로운인테리어 가입', kind: '적립', amount: 5000 },
      { uid: 'u1', at: '2026-11-25T10:05', desc: '결제 사용 — 박서윤 (주방 보조) 11월 급여', kind: '사용', amount: -4000 },
      { uid: 'u1', at: '2026-12-01T09:00', desc: '초대 회원 송금 추가 적립(11월) — 해담베이커리', kind: '적립', amount: 4316 },
      { uid: 'u1', at: '2026-12-01T09:00', desc: '초대 회원 송금 추가 적립(11월) — 로운인테리어', kind: '적립', amount: 2738 }
    ];
    var invites = [
      { uid: 'u1', name: '해담베이커리', joined: '2026-06-02', sent: 4316400, bonus: 5000, extraTotal: 4316 },
      { uid: 'u1', name: '로운인테리어', joined: '2026-09-18', sent: 2738500, bonus: 5000, extraTotal: 2738 }
    ];
    var recipients = [
      { id: 'r1', uid: 'u1', name: '오재혁 (그린빌딩)', cat: '임대인', bank: '하나은행', account: '391-910248-77207', check: '확인 완료' },
      { id: 'r2', uid: 'u1', name: '박서윤 (주방 보조)', cat: '직원', bank: '우리은행', account: '1002-748-221903', check: '확인 완료' },
      { id: 'r3', uid: 'u1', name: '김도현 (홀 매니저)', cat: '직원', bank: '카카오뱅크', account: '3333-08-4471926', check: '확인 완료' },
      { id: 'r4', uid: 'u1', name: '청솔포장재', cat: '거래처', bank: '기업은행', account: '284-019372-01-018', check: '확인 완료' },
      { id: 'r5', uid: 'u1', name: '새벽농산', cat: '거래처', bank: '농협은행', account: '351-0927-4418-03', check: '확인 완료' },
      { id: 'r6', uid: 'u1', name: '미르정육 상회', cat: '거래처', bank: '농협은행', account: '302-1184-5527-61', check: '확인 중' },
      { id: 'r7', uid: 'u1', name: '이가온 (주말 아르바이트)', cat: '직원', bank: '토스뱅크', account: '1000-2284-7716', check: '확인 중' },
      { id: 'r8', uid: 'u1', name: '온결상사 (내 계좌)', cat: '거래처', bank: '국민은행', account: '412-0087-3301', check: '본인 계좌 — 송금 불가', self: true }
    ];
    var notices = [
      { uid: 'u1', at: '2026-12-20T11:32', title: '거래 승인', body: '[카드다리] 오재혁 (그린빌딩) 임대료 3,218,500원 거래가 승인됐어요. 지금 결제할 수 있어요.', read: false },
      { uid: 'u1', at: '2026-12-19T09:48', title: '보완 요청', body: '[카드다리] 미르정육 상회 물품대금 864,250원 거래에 보완 요청이 있어요. 사유: 세금계산서 공급가액과 등록 금액이 달라요.', read: false },
      { uid: 'u1', at: '2026-12-17T13:41', title: '송금 예약', body: '[카드다리] 김도현 (홀 매니저)님께 2,412,880원 송금이 12월 24일 10:00로 예약됐어요.', read: true }
    ];
    var board = {
      notices: [
        { id: 'n4', date: '2026-12-21', title: '12월 31일 은행 정기 점검 시간 송금 안내', isNew: true, body: '12월 31일(목) 23:30부터 1월 1일(금) 00:30까지 은행 정기 점검으로 즉시 송금이 지연될 수 있어요. 이 시간대에 예약한 송금은 점검이 끝난 뒤 순서대로 처리돼요. 급한 임대료·급여는 12월 31일 22시 전에 송금해 주세요.' },
        { id: 'n3', date: '2026-12-10', title: '예약 송금 시각을 10분 단위로 고를 수 있어요', isNew: false, body: '결제 완료 화면과 거래 상세에서 예약 송금을 고르면 날짜와 함께 10분 단위 시각을 지정할 수 있어요. 예약한 송금은 송금 내역의 예약 탭에서 취소할 수 있어요.' },
        { id: 'n2', date: '2026-11-28', title: '서비스 이용료 안내 (거래금액의 3.0%)', isNew: false, body: '카드다리 서비스 이용료는 거래금액의 3.0%(부가세 포함)예요. 결제 화면에서 거래금액·이용료·포인트 사용액·결제 금액을 항목별로 확인할 수 있어요. 받는 분께는 거래금액 전액이 송금돼요.' },
        { id: 'n1', date: '2026-11-03', title: '개인정보처리방침 개정 안내', isNew: false, body: '2026년 11월 17일부터 개정된 개인정보처리방침이 적용돼요. 주요 변경: 계좌 실명 확인 결과 보관 기간 명시, 알림톡 발송 위탁사 추가.' }
      ],
      faq: [
        { cat: '거래 등록', q: '어떤 증빙을 올려야 하나요?', a: '임대료는 임대차계약서, 인건비는 근로계약서나 급여명세서, 물품대금은 세금계산서나 거래명세서를 올려 주세요. PDF·JPG·PNG 파일을 10MB까지 올릴 수 있어요.' },
        { cat: '거래 등록', q: '내 계좌로는 왜 송금할 수 없나요?', a: '받는 계좌의 예금주나 사업자등록번호가 결제하는 회원과 같으면 동일인 거래로 보고 등록을 막아요. 카드 결제로 현금을 만드는 거래를 막기 위한 기준이에요.' },
        { cat: '결제', q: '이용료는 얼마인가요?', a: '거래금액의 3.0%(부가세 포함)예요. 예를 들어 1,850,000원 거래는 이용료 55,500원을 더해 1,905,500원을 결제해요.' },
        { cat: '결제', q: '여러 카드로 나눠 낼 수 있나요?', a: '결제 화면에서 \'여러 카드로 나눠 결제\'를 켜고 카드별 금액을 정하면 돼요. 나눈 금액의 합이 결제 금액과 같아야 결제할 수 있고, 받는 분께는 한 번에 송금돼요.' },
        { cat: '송금', q: '송금은 언제 되나요?', a: '결제가 끝나면 바로 송금하거나 날짜와 시각을 정해 예약할 수 있어요. 송금이 끝나면 이체증을 송금 내역에서 다시 볼 수 있어요.' },
        { cat: '포인트', q: '포인트는 어떻게 쌓이나요?', a: '가입하면 5,000P, 친구를 초대하면 두 분 모두 5,000P를 받아요. 초대한 회원이 송금하면 송금액의 0.1%를 추가로 적립해 드려요. 결제할 때 1P를 1원처럼 쓸 수 있어요.' }
      ]
    };
    var users = [
      { id: 'u1', company: '온결상사', name: '정민서', bizNo: '214-87-36019', email: 'minseo@ongyeol.example', phone: '010-5512-3048', joined: '2026-03-14', invite: 'ONGYEOL-5K2' },
      { id: 'u2', company: '해담베이커리', name: '윤해담', bizNo: '107-23-48810', email: 'hello@haedam.example', phone: '010-7720-1184', joined: '2026-06-02', invitedBy: 'u1' },
      { id: 'u3', company: '로운인테리어', name: '최로운', bizNo: '305-81-22947', email: 'rowoon@rowoon.example', phone: '010-9031-4466', joined: '2026-09-18', invitedBy: 'u1' },
      { id: 'u4', company: '바른세무회계', name: '송지후', bizNo: '220-14-70352', email: 'office@bareun.example', phone: '010-4485-2790', joined: '2026-07-09' },
      { id: 'u5', company: '모아플라워', name: '한소율', bizNo: '512-36-01928', email: 'moa@moaflower.example', phone: '010-2219-8803', joined: '2026-11-30', status: '가입 심사 중' }
    ];
    return { v: 1, seq: 42, session: { uid: 'u1' }, admin: { on: true, name: '심사팀 한도윤' }, users: users, deals: deals, requests: requests, cards: cards, points: points, invites: invites, recipients: recipients, notices: notices, board: board, sms: [] };
  }

  var S = null;
  function db() {
    if (!S) {
      try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
      if (!S || S.v !== 1) { S = seed(); save(); }
    }
    return S;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 공간 없음 */ } }
  function reload() { S = null; return db(); }
  function nextSeq() { var d = db(); d.seq += 1; return d.seq; }
  function newId(prefix) { var d = db(); var n = d.seq + 1; return prefix + '-2412-' + String(n).padStart(4, '0'); }
  function me() { var d = db(); return d.session ? d.users.find(function (u) { return u.id === d.session.uid; }) : null; }
  function mine(list) { var u = me(); return (list || []).filter(function (x) { return u && x.uid === u.id; }); }
  function deal(id) { return db().deals.find(function (x) { return x.id === id; }); }
  function req(id) { return db().requests.find(function (x) { return x.id === id; }); }
  function card(id) { return db().cards.find(function (x) { return x.id === id; }); }
  function memberName(x) { var u = db().users.find(function (u) { return u.id === x.uid; }); return u ? u.company : (x.member || ''); }
  function pointBalance(uid) { return db().points.filter(function (p) { return p.uid === uid; }).reduce(function (s, p) { return s + p.amount; }, 0); }
  function monthUsed(uid, ym) {
    ym = ym || iso().slice(0, 7);
    return db().deals.filter(function (x) { return x.uid === uid && x.status !== '보완 필요' && (x.createdAt.slice(0, 7) === ym || (x.payment && x.payment.at.slice(0, 7) === ym)); })
      .reduce(function (s, x) { return s + x.amount; }, 0);
  }
  function badgeCls(st) {
    return { '승인 대기': 'b-wait', '보완 필요': 'b-fix', '결제 가능': 'b-ok', '결제 완료': 'b-paid', '송금 예약': 'b-sched', '송금 완료': 'b-done', '송금 실패': 'b-fail', '승인됨': 'b-ok', '취소됨': 'b-paid' }[st] || '';
  }
  function badge(st, tid) { return '<span class="badge ' + badgeCls(st) + '"' + (tid ? ' data-testid="' + tid + '"' : '') + '>' + esc(st) + '</span>'; }

  /* ── 아이콘(선 아이콘, 데모 폴더 안 SVG) ── */
  var P = {
    home: 'M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
    tasks: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6',
    deals: 'M4 8h14l-3-3M20 16H6l3 3',
    transfers: 'M21 3 10 14M21 3l-7 18-4-7-7-4z',
    users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-3.9 3.1-7 7-7s7 3.1 7 7M16 3.5a4 4 0 0 1 0 7.5M18 14.5c2.4.8 4 3.2 4 6.5',
    card: 'M3 6h18v12H3zM3 10h18M7 15h4',
    inbox: 'M4 4h16v16H4zM4 14h4l2 3h4l2-3h4',
    received: 'M12 3v12m0 0-4-4m4 4 4-4M4 17v3h16v-3',
    gift: 'M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8S10 3 7.5 4 9 8 12 8zm0 0s2-5 4.5-4S15 8 12 8z',
    userplus: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-3.9 3.1-7 7-7 1.5 0 2.9.5 4 1.2M19 14v6M16 17h6',
    megaphone: 'M3 10v4h4l6 4V6L7 10zM17 9a4 4 0 0 1 0 6',
    help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01',
    book: 'M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 5v16M8 7h8',
    search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
    bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4',
    plus: 'M12 5v14M5 12h14',
    down: 'M6 9l6 6 6-6',
    right: 'M9 6l6 6-6 6',
    left: 'M15 6l-6 6 6 6',
    x: 'M6 6l12 12M18 6 6 18',
    upload: 'M12 16V4m0 0L8 8m4-4 4 4M4 16v4h16v-4',
    file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
    logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
    menu: 'M4 7h16M4 12h16M4 17h16',
    cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
    filter: 'M4 5h16l-6 8v6l-4-2v-4z',
    sort: 'M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0-3 3m3-3 3 3',
    check: 'M5 12l5 5 9-10',
    alert: 'M12 3 2 20h20zM12 10v4M12 17v.01',
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5v.01',
    lock: 'M6 11h12v10H6zM8 11V8a4 4 0 0 1 8 0v3',
    shield: 'M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6zM9 12l2 2 4-4',
    chart: 'M4 19 9 13l4 3 7-9',
    table: 'M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
    copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
    share: 'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
    bookmark: 'M6 3h12v18l-6-4-6 4z',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3',
    list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
    send: 'M5 12h14m0 0-6-6m6 6-6 6',
    repeat: 'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3',
    building: 'M4 21V4h10v17M14 9h6v12M7 8h4M7 12h4M7 16h4M2 21h20',
    person: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.4 3.6-8 8-8s8 3.6 8 8',
    box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
    dots: 'M12 5v.01M12 12v.01M12 19v.01',
    phone: 'M7 2h10v20H7zM11 18h2',
    coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 9.5c0-1 1.3-1.8 3-1.8s3 .8 3 1.8-1.3 1.6-3 2-3 1-3 2 1.3 1.8 3 1.8 3-.8 3-1.8M12 6v1.7M12 16.3V18',
    eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    print: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z',
    edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4'
  };
  function icon(name, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (P[name] || P.info) + '"/></svg>'; }

  /* ── UI 도구 ── */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function layer() { var l = document.getElementById('layer'); if (!l) { l = document.createElement('div'); l.id = 'layer'; document.body.appendChild(l); } return l; }
  var toastTimer = null;
  function toast(msg, kind) {
    var old = document.querySelector('.toast'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
    t.innerHTML = icon(kind === 'err' ? 'alert' : 'check') + '<span>' + msg + '</span>';
    document.body.appendChild(t); clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.remove(); }, 3200);
  }
  var lastFocus = null;
  function openModal(html, opts) {
    opts = opts || {};
    closeModal(true);
    lastFocus = document.activeElement;
    var l = layer();
    var cls = opts.drawer ? 'drawer' : 'modal' + (opts.wide ? ' wide' : '');
    l.innerHTML = '<div class="scrim" data-act="close-modal"></div><div class="' + cls + '" role="dialog" aria-modal="true" aria-labelledby="mdl-t"' + (opts.tid ? ' data-testid="' + opts.tid + '"' : '') + '>' +
      '<div class="modal-h"><h2 id="mdl-t">' + opts.title + '</h2><button class="icon-btn" data-act="close-modal" aria-label="닫기"><span>' + icon('x') + '</span></button></div>' +
      '<div class="modal-b">' + html + '</div>' + (opts.foot ? '<div class="modal-f">' + opts.foot + '</div>' : '') + '</div>';
    var f = l.querySelector('[autofocus]') || l.querySelector('.modal-b input,.modal-b select,.modal-b textarea,.modal-b button') || l.querySelector('[data-act=close-modal].icon-btn');
    if (f) setTimeout(function () { f.focus(); }, 20);
    return l.querySelector('.modal,.drawer');
  }
  function closeModal(silent) { var l = document.getElementById('layer'); if (l && l.innerHTML) { l.innerHTML = ''; if (!silent && lastFocus && lastFocus.focus) lastFocus.focus(); } }
  function confirmBox(opts) {
    return new Promise(function (res) {
      openModal('<p style="color:var(--text-2)">' + opts.body + '</p>', {
        title: opts.title,
        foot: '<button class="btn np" data-act="cf-no"><span>' + (opts.no || '취소') + '</span></button><button class="btn np ' + (opts.danger ? 'danger' : 'primary') + '" data-act="cf-yes"><span>' + (opts.yes || '확인') + '</span></button>'
      });
      confirmBox._res = res;
    });
  }
  function popMenu(anchor, items, onPick) {
    closePop();
    var r = anchor.getBoundingClientRect();
    var p = document.createElement('div'); p.className = 'pop'; p.setAttribute('role', 'menu'); p.id = 'pop';
    p.innerHTML = items.map(function (it, i) {
      if (it.head) return '<div class="hd">' + esc(it.head) + '</div>';
      return '<button role="menuitemradio" aria-checked="' + (!!it.on) + '" data-i="' + i + '">' + (it.icon ? icon(it.icon) : '') + '<span>' + esc(it.label) + '</span>' + (it.on ? '<span class="chk">' + icon('check') + '</span>' : '') + '</button>';
    }).join('');
    document.body.appendChild(p);
    var left = Math.min(r.left + scrollX, scrollX + innerWidth - p.offsetWidth - 8);
    p.style.left = Math.max(8, left) + 'px'; p.style.top = (r.bottom + scrollY + 2) + 'px';
    p.addEventListener('click', function (e) { var b = e.target.closest('button[data-i]'); if (!b) return; closePop(); onPick(items[+b.dataset.i]); anchor.focus(); });
    var fb = p.querySelector('button'); if (fb) fb.focus();
    setTimeout(function () { document.addEventListener('click', outside, true); }, 0);
    function outside(e) { if (!p.contains(e.target)) { closePop(); document.removeEventListener('click', outside, true); } }
  }
  function closePop() { var p = document.getElementById('pop'); if (p) p.remove(); }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (document.getElementById('pop')) closePop(); else closeModal(); }
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t) return;
    var a = t.dataset.act;
    if (a === 'close-modal') { closeModal(); if (confirmBox._res) { confirmBox._res(false); confirmBox._res = null; } }
    else if (a === 'cf-yes') { var r = confirmBox._res; confirmBox._res = null; closeModal(); if (r) r(true); }
    else if (a === 'cf-no') { var r2 = confirmBox._res; confirmBox._res = null; closeModal(); if (r2) r2(false); }
  });
  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.html = btn.innerHTML; btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.innerHTML = '<span><i class="spin" aria-hidden="true"></i>' + (label || '처리 중…') + '</span>'; }
    else { btn.disabled = false; btn.removeAttribute('aria-busy'); if (btn.dataset.html) btn.innerHTML = btn.dataset.html; }
  }
  function later(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function csv(name, rows) {
    var text = '\ufeff' + rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }

  /* 초기화 버튼: 본문 구역과 겹치면 구역 단위로 숨긴다(바닥글이 보일 때만 나타남 — 화면 폭 1/2 미만 본문 열이면 항상 보임) */
  function resetGuard() {
    var b = document.getElementById('kit-reset'); if (!b) return;
    var zone = document.querySelector('[data-reset-zone]');
    b.style.visibility = 'visible';
    var br = b.getBoundingClientRect();
    if (!zone) return;
    var z = zone.getBoundingClientRect();
    var hit = br.left < z.right && br.right > z.left && br.top < z.bottom && br.bottom > z.top;
    b.style.visibility = hit ? 'hidden' : 'visible';
  }
  function mountReset(onReset) {
    if (!W.DemoKit || !W.DemoKit.reset) { setTimeout(function () { mountReset(onReset); }, 50); return; }
    W.DemoKit.reset({ onReset: onReset });
    addEventListener('scroll', resetGuard, { passive: true }); addEventListener('resize', resetGuard);
    setTimeout(resetGuard, 0);
  }

  function evidenceDoc(x, page) {
    var ev = x.evidence[page] || x.evidence[0] || { kind: 'statement', name: '증빙' };
    var u = db().users.find(function (u) { return u.id === x.uid; }) || {};
    var amtShown = x.status === '보완 필요' && ev.kind === 'invoice' ? x.amount - 40000 : x.amount;
    var rows, title;
    if (ev.kind === 'lease') { title = '부동산 임대차 계약서'; rows = [['임대인', x.holder], ['임차인', (u.company || '') + ' 대표 ' + (u.name || '')], ['소재지', '서울특별시 성동구 성수이로 ' + (x.amount % 97 + 3) + ', 1층'], ['계약 기간', '2025.03.01 ~ 2027.02.28'], ['월 차임', num(amtShown) + '원 (부가세 포함, 매월 5일 지급)'], ['입금 계좌', x.bank + ' ' + x.account + ' (' + x.holder + ')']]; }
    else if (ev.kind === 'contract' || ev.kind === 'payslip') { title = ev.kind === 'payslip' ? '급여 명세서' : '근로 계약서'; rows = [['사업장', u.company || ''], ['근로자', x.holder], ['직무', x.counterparty.replace(/^.*\(|\)$/g, '') || '직원'], ['근로 기간', '2025.06.01 ~ 기간 정함 없음'], [ev.kind === 'payslip' ? '실지급액' : '월 급여', num(amtShown) + '원'], ['지급일', '매월 25일 · ' + x.bank + ' 계좌']]; }
    else { title = ev.kind === 'invoice' ? '전자 세금계산서' : '거래 명세서'; rows = [['공급자', x.isReq ? (u.company || '') + ' (' + (u.bizNo || '') + ')' : (x.holder || x.counterparty)], ['공급받는자', x.isReq ? x.counterparty : (u.company || '') + ' (' + (u.bizNo || '') + ')'], ['작성일', fd(x.createdAt)], ['품목', x.type === 'goods' ? '원재료·소모품 일괄' : '용역'], ['공급가액 합계', num(amtShown) + '원'], ['결제 조건', '카드 결제 후 계좌 송금']]; }
    return '<div class="doc" aria-label="증빙 미리보기: ' + esc(ev.name) + '"><div class="dt">' + title + '</div><table>' + rows.map(function (r) { var hl = /차임|급여|실지급액|공급가액/.test(r[0]) && amtShown !== x.amount; return '<tr><th>' + r[0] + '</th><td' + (hl ? ' class="hl"' : '') + '>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table><span class="stamp">' + esc((x.holder || '').slice(0, 4)) + ' 인</span></div>' +
      '<div class="doc-pages"><span>' + esc(ev.name) + ' · ' + esc(ev.size || '') + '</span><span class="tnum">' + ((page || 0) + 1) + ' / ' + x.evidence.length + '</span></div>';
  }

  /* 값을 고치면 그 칸의 오류 문구·빨간 테두리를 바로 지운다(모든 폼·모달 공통, 캡처 단계라 각 화면의 재검사보다 먼저 실행) */
  function clearFieldErr(e) {
    var el = e.target; if (!el || !el.matches || !el.matches('input, select, textarea')) return;
    el.classList.remove('err');
    var box = el.closest('form, .modal, [role=dialog], .auth-box, .page') || document, list = [];
    if (el.name) list = list.concat([].slice.call(box.querySelectorAll('[data-err="' + el.name + '"]')));
    (el.getAttribute('aria-describedby') || '').split(/\s+/).forEach(function (id) { var t = id && document.getElementById(id); if (t && t.classList.contains('errmsg')) list.push(t); });
    var fld = el.closest('.field'); if (fld) list = list.concat([].slice.call(fld.querySelectorAll('.errmsg')));
    ['login-err', 'rs-err', 'rv-err'].forEach(function (id) { var t = document.getElementById(id); if (t && box.contains(t)) list.push(t); });
    list.forEach(function (t) { t.innerHTML = ''; });
  }
  document.addEventListener('input', clearFieldErr, true);
  document.addEventListener('change', clearFieldErr, true);

  W.CD = {
    KEY: KEY, FEE_RATE: FEE_RATE, MONTH_LIMIT: MONTH_LIMIT, STATUS: STATUS, TYPES: TYPES, BANKS: BANKS,
    iso: iso, fd: fd, ft: ft, fdt: fdt, num: num, won: won, esc: esc, fee: fee, maskAcct: maskAcct, initials: initials, tint: tint,
    db: db, save: save, reload: reload, nextSeq: nextSeq, newId: newId, me: me, mine: mine, deal: deal, req: req, card: card, memberName: memberName,
    pointBalance: pointBalance, monthUsed: monthUsed, badge: badge, badgeCls: badgeCls, icon: icon,
    $: $, $$: $$, toast: toast, openModal: openModal, closeModal: closeModal, confirmBox: confirmBox, popMenu: popMenu, closePop: closePop,
    busy: busy, later: later, evidenceDoc: evidenceDoc, csv: csv, resetGuard: resetGuard, mountReset: mountReset, seed: seed
  };
})(window);
