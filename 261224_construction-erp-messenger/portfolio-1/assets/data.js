/* 모루워크 시연 데이터 — 기록 한 벌(시드)과 계산 규칙. index.html · qr.html · pc.html 공용.
 * 시드는 '여는 날' 기준 상대 날짜(D-3 17:20 식)로 적고 처음 열 때 실제 날짜로 바꿔 localStorage['moru.v1']에 둔다.
 * 홈 건수·공정률·예상이익률·출역 누계·안 읽음 수는 저장하지 않고 매번 계산한다. 모든 데이터는 가상의 샘플이다. */
(function (root) {
  'use strict';
  var KEY = 'moru.v1';

  /* ---------- 날짜 ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKey() { return dayKey(new Date()); }
  function addDays(key, n) { var p = key.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2] + n); return dayKey(d); }
  function D(off, t) { return addDays(todayKey(), off) + (t ? 'T' + t : ''); }
  function diffDays(a, b) { // b - a (일)
    var pa = a.slice(0, 10).split('-'), pb = b.slice(0, 10).split('-');
    return Math.round((new Date(+pb[0], +pb[1] - 1, +pb[2]) - new Date(+pa[0], +pa[1] - 1, +pa[2])) / 864e5);
  }
  function nowIso() { var d = new Date(); return dayKey(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }

  /* ---------- 회사·사람 ---------- */
  var companies = [
    { id: 'c1', code: 'solmaru', name: '솔마루건설(주)', short: '솔마루' },
    { id: 'c2', code: 'hanbit', name: '한빛담인테리어', short: '한빛담' }
  ];
  var depts = [
    { id: 'd1', companyId: 'c1', name: '공사관리팀' },
    { id: 'd2', companyId: 'c1', name: '경영지원팀' },
    { id: 'd3', companyId: 'c1', name: '설계팀' },
    { id: 'd4', companyId: 'c1', name: '현장(판교)' },
    { id: 'd5', companyId: 'c1', name: '현장(성수)' },
    { id: 'd9', companyId: 'c2', name: '공사팀' }
  ];
  var users = [
    { id: 'u1', companyId: 'c1', name: '박정우', title: '소장', deptId: 'd4', role: '공사담당', img: 'avatar-site-lead', login: 'jwpark' },
    { id: 'u2', companyId: 'c1', name: '최윤서', title: '팀장', deptId: 'd1', role: '본사공사관리', img: 'avatar-hq-manager', login: 'yschoi' },
    { id: 'u3', companyId: 'c1', name: '정하은', title: '주임', deptId: 'd2', role: '본사일반', img: 'avatar-hq-staff', login: 'hejung' },
    { id: 'u4', companyId: 'c1', name: '오태민', title: '실장', deptId: 'd3', role: '설계관리자', img: 'avatar-designer', login: 'tmoh' },
    { id: 'u5', companyId: 'c1', name: '김준호', title: '기사', deptId: 'd4', role: '현장 기사', img: 'avatar-site-engineer' },
    { id: 'u6', companyId: 'c1', name: '서민재', title: '대리', deptId: 'd1', role: '공사관리', img: 'avatar-hq-assistant' },
    { id: 'u7', companyId: 'c1', name: '강민석', title: '소장', deptId: 'd5', role: '공사담당', img: null },
    { id: 'u8', companyId: 'c1', name: '문상철', title: '반장', deptId: 'd4', role: '대성경량 · 협력', img: 'avatar-subcontractor', partner: 'daesung' },
    { id: 'u9', companyId: 'c1', name: '한지원', title: '소장', deptId: 'd3', role: '공간담 설계사무소 · 협력', img: 'avatar-interior-designer', partner: 'gonggan' },
    { id: 'u10', companyId: 'c1', name: '노은지', title: '사원', deptId: 'd2', role: '경영지원', img: null },
    { id: 'u11', companyId: 'c1', name: '배성훈', title: '과장', deptId: 'd2', role: '경영지원', img: null },
    { id: 'u20', companyId: 'c2', name: '이수민', title: '실장', deptId: 'd9', role: '공사담당', img: null, login: 'smlee' },
    { id: 'u21', companyId: 'c2', name: '윤재호', title: '대표', deptId: 'd9', role: '본사공사관리', img: null },
    { id: 'u22', companyId: 'c2', name: '김가은', title: '주임', deptId: 'd9', role: '본사일반', img: null }
  ];
  var modes = [
    { id: 'site', name: '공사담당', desc: '내 공사·현장일지·출역' },
    { id: 'hq-pm', name: '본사공사관리', desc: '공사 현황·결재·실행조정' },
    { id: 'hq-general', name: '본사일반', desc: '결재·일정·가지급금' },
    { id: 'design', name: '설계관리자', desc: '설계 진행·검토 요청' }
  ];
  var modeUser = { c1: { site: 'u1', 'hq-pm': 'u2', 'hq-general': 'u3', design: 'u4' },
                   c2: { site: 'u20', 'hq-pm': 'u21', 'hq-general': 'u22', design: 'u20' } };
  var partners = [
    { id: 'daesung', name: '대성경량', trade: '경량·천장' },
    { id: 'hanul', name: '한울전기', trade: '전기' },
    { id: 'jungwoo', name: '정우설비', trade: '설비' },
    { id: 'daehan', name: '대한철거', trade: '가설·철거' },
    { id: 'jeongja', name: '정자철거', trade: '철거', companyId: 'c2' },
    { id: 'bdseolbi', name: '분당설비', trade: '설비', companyId: 'c2' },
    { id: 'hangyeol', name: '한결타일', trade: '타일', companyId: 'c2' },
    { id: 'mokhyang', name: '목향목공', trade: '목공', companyId: 'c2' }
  ];

  /* ---------- 공사·공종 (공급가, 원) ---------- */
  function T(name, contract, budget0, prog, s, e, partner) { return { name: name, contract: contract, budget0: budget0, progress: prog, start: s, end: e, partner: partner || null }; }

  function seed() {
    var projects = [
      { id: 'p1', companyId: 'c1', name: '판교 테크원 오피스 3층 리모델링', short: '판교', owner: 'u1', deptId: 'd4', start: D(-30), end: D(22), status: '진행 중', site: '경기 성남시 분당구 판교로 (테크원 3층)',
        trades: [T('가설·철거', 32400000, 28100000, 100, D(-30), D(-20), 'daehan'), T('경량·천장', 58300000, 49900000, 70, D(-18), D(4), 'daesung'),
                 T('전기', 41800000, 36400000, 45, D(-10), D(10), 'hanul'), T('설비', 36200000, 31500000, 30, D(-8), D(12), 'jungwoo'),
                 T('도장·마감', 27600000, 23800000, 0, D(5), D(18)), T('바닥', 24900000, 21700000, 0, D(12), D(22))] },
      { id: 'p2', companyId: 'c1', name: '성수동 카페 신축', short: '성수', owner: 'u7', deptId: 'd5', start: D(-60), end: D(70), status: '진행 중', site: '서울 성동구 성수동2가',
        trades: [T('토공·기초', 38500000, 33900000, 100, D(-60), D(-40)), T('철골', 96200000, 84600000, 80, D(-38), D(2)),
                 T('외장', 54700000, 47100000, 10, D(-5), D(25)), T('전기', 22300000, 19600000, 0, D(20), D(50)),
                 T('설비', 19800000, 17500000, 0, D(22), D(52)), T('인테리어', 61400000, 52800000, 0, D(35), D(70))] },
      { id: 'p3', companyId: 'c2', name: '분당 아파트 302동 인테리어', short: '분당', owner: 'u20', deptId: 'd9', start: D(-20), end: D(25), status: '진행 중', site: '경기 성남시 분당구 정자동 302동',
        trades: [T('철거', 6200000, 5300000, 100, D(-20), D(-16), 'jeongja'), T('설비', 8400000, 7400000, 60, D(-15), D(0), 'bdseolbi'),
                 T('타일', 9800000, 8500000, 40, D(-6), D(6), 'hangyeol'), T('목공', 12600000, 10900000, 20, D(-3), D(12), 'mokhyang'), T('도배·마루', 10500000, 9100000, 0, D(13), D(25))] },
      { id: 'p4', companyId: 'c1', name: '광교 주택 리모델링', short: '광교', owner: 'u7', deptId: 'd5', start: D(-140), end: D(-35), status: '완료', site: '경기 수원시 영통구 이의동',
        trades: [T('철거', 8400000, 7300000, 100, D(-140), D(-128)), T('목공', 21600000, 18900000, 100, D(-126), D(-80)), T('마감', 15800000, 13600000, 100, D(-78), D(-35))] }
    ];

    var adjustments = [
      { id: 'A1', projectId: 'p1', trade: '경량·천장', before: 49900000, after: 52300000, reason: '3층 천장 높이 변경(2,700 → 2,600)에 따른 경량 천장틀 추가', docId: 'D2', at: D(-1, '16:40') },
      { id: 'A2', projectId: 'p1', trade: '전기', before: 36400000, after: 35200000, reason: '조명 사양 변경(매입등 → 라인 조명)', docId: 'D8', at: D(-7, '14:00') },
      { id: 'A3', projectId: 'p2', trade: '외장', before: 47100000, after: 50900000, reason: '외장재 변경(징크 → 세라믹 패널)', docId: 'D6', at: D(-4, '10:30') }
    ];

    var contracts = [
      { id: 'S1', projectId: 'p1', partner: 'daesung', trade: '경량·천장', amount: 49900000, changeDocId: 'D2', changeAmount: 52300000,
        pays: [{ label: '1차 기성', amount: 9980000, at: D(-11) }, { label: '2차 기성', amount: 14970000, at: D(-4) }] },
      { id: 'S2', projectId: 'p1', partner: 'hanul', trade: '전기', amount: 35200000, pays: [{ label: '1차 기성', amount: 7040000, at: D(-5) }, { label: '2차 기성', amount: 7040000, at: D(-2) }] },
      { id: 'S3', projectId: 'p1', partner: 'jungwoo', trade: '설비', amount: 31500000, pays: [{ label: '1차 기성', amount: 9450000, at: D(-5) }] },
      { id: 'S4', projectId: 'p1', partner: 'daehan', trade: '가설·철거', amount: 28100000, pays: [{ label: '착수금', amount: 14050000, at: D(-30) }, { label: '준공금', amount: 14050000, at: D(-19) }] }
    ];
    var advances = [
      { id: 'V1', projectId: 'p1', user: 'u1', amount: 3000000, at: D(-12), settles: [{ label: '안전용품(현금 구입)', amount: 1574900, at: D(-8) }, { label: '현장 식대(12월 3주)', amount: 342000, at: D(-5) }] },
      { id: 'V2', projectId: 'p1', user: 'u5', amount: 500000, at: D(-4), settles: [] }
    ];

    /* 다음 금요일까지 남은 날(오늘이 금요일이면 다음 주) — 공지 '매주 금요일 지급'과 맞춘다 */
    var FRI = (5 - new Date().getDay() + 7) % 7 || 7;

    /* 결재 문서: line = 기안·승인 단계(순서), refs = 참조(공람), recv = 수신 */
    function L(u, kind, st, at, comment) { return { u: u, kind: kind, st: st, at: at || null, comment: comment || '' }; }
    var docs = [
      { id: 'D2', title: '판교 경량·천장 실행예산 조정 품의', kind: '실행조정 품의', projectId: 'p1', drafter: 'u6', at: D(-1, '16:40'), status: '진행 중',
        line: [L('u6', 'draft', 'done', D(-1, '16:40')), L('u2', 'approve', 'wait')], refs: [], recv: [{ u: 'u3', opened: false }], attach: ['천장틀 추가 물량 산출서.xlsx'],
        body: { text: '3층 천장 높이 변경(2,700 → 2,600)에 따라 경량 천장틀 물량이 늘어 실행예산을 조정합니다.', adjust: 'A1' } },
      { id: 'D3', title: '대성경량 3차 기성 지급 요청(9,980,000원)', kind: '기성 지급', projectId: 'p1', drafter: 'u1', at: D(-1, '18:05'), status: '진행 중',
        line: [L('u1', 'draft', 'done', D(-1, '18:05')), L('u2', 'approve', 'wait')], refs: [], recv: [{ u: 'u3', opened: false }], attach: ['3차 기성 내역서.pdf', '공정 사진 6장.zip'],
        body: { text: '경량·천장 공종 3차 기성 지급을 요청합니다. 원 계약 49,900,000원 기준 진행률 70%(누적 지급 50% → 70%). 변경 계약(52,300,000원)은 품의 승인 후 다음 기성에 반영합니다.', pay: { contract: 'S1', label: '3차 기성', amount: 9980000 } } },
      { id: 'D4', title: '판교 현장 소모품 구입(71,000원 + 부가세 7,100원)', kind: '현장공사비 지출', projectId: 'p1', drafter: 'u1', at: D(-2, '17:20'), status: '진행 중',
        line: [L('u1', 'draft', 'done', D(-2, '17:20')), L('u2', 'approve', 'wait')], refs: [], recv: [{ u: 'u3', opened: false }], attach: ['영수증.jpg'],
        body: { expense: 'E2' } },
      { id: 'D5', title: '판교 12월 정기 안전교육 결과 보고', kind: '공람', projectId: 'p1', drafter: 'u5', at: D(-2, '15:10'), status: '공람',
        line: [L('u5', 'draft', 'done', D(-2, '15:10'))], refs: [{ u: 'u2', checked: false }, { u: 'u3', checked: false }], recv: [], attach: ['안전교육 서명지.pdf'],
        body: { text: '12월 정기 안전교육(고소작업·전기 안전)을 실시했습니다. 참석 14명, 미참석 1명은 다음 날 보충 교육 예정입니다.' } },
      { id: 'D6', title: '성수 외장재 변경 견적 비교', kind: '실행조정 품의', projectId: 'p2', drafter: 'u7', at: D(-4, '10:30'), status: '반려',
        line: [L('u7', 'draft', 'done', D(-4, '10:30')), L('u2', 'approve', 'rejected', D(-3, '09:15'), '견적 3곳 이상 첨부 필요')], refs: [], recv: [], attach: ['외장재 견적 2곳.pdf'],
        body: { text: '외장재를 징크에서 세라믹 패널로 바꾸는 견적 비교입니다.', adjust: 'A3' } },
      { id: 'D7', title: '12월 협력업체 공사비 지급 일정 안내', kind: '공지', deptId: 'd2', drafter: 'u3', at: D(-1, '09:00'), status: '승인 완료',
        line: [L('u3', 'draft', 'done', D(-1, '09:00'))], refs: [], recv: [{ u: 'u1', opened: false }, { u: 'u7', opened: false }, { u: 'u2', opened: false }], attach: ['12월 지급 일정표.pdf'],
        body: { text: '12월 협력업체 공사비는 기성 확정 후 매주 금요일에 지급합니다. 기성 지급 요청은 지급일 이틀 전까지 상신해 주세요.' } },
      { id: 'D8', title: '판교 조명 사양 변경 실행조정', kind: '실행조정 품의', projectId: 'p1', drafter: 'u6', at: D(-7, '14:00'), status: '승인 완료',
        line: [L('u6', 'draft', 'done', D(-7, '14:00')), L('u2', 'approve', 'approved', D(-6, '11:20'))], refs: [], recv: [{ u: 'u3', opened: false }], attach: [],
        body: { text: '조명 사양을 매입등에서 라인 조명으로 바꿔 전기 실행예산을 줄입니다.', adjust: 'A2' } },
      { id: 'D9', title: '판교 3층 천장 높이 변경 설계 확인', kind: '공람', projectId: 'p1', drafter: 'u4', at: D(-1, '11:00'), status: '공람',
        line: [L('u4', 'draft', 'done', D(-1, '11:00'))], refs: [{ u: 'u1', checked: false }, { u: 'u2', checked: false }], recv: [], attach: ['3층 천장 단면도.pdf'],
        body: { text: '설비 덕트 간섭으로 3층 천장 높이를 2,700에서 2,600으로 낮춥니다. 변경 도면을 확인해 주세요.' } },
      { id: 'D10', title: '판교 자재 운반비 지출(170,000원 + 부가세 17,000원)', kind: '현장공사비 지출', projectId: 'p1', drafter: 'u1', at: D(-4, '18:30'), status: '승인 완료',
        line: [L('u1', 'draft', 'done', D(-4, '18:30')), L('u2', 'approve', 'approved', D(-3, '10:05'))], refs: [], recv: [{ u: 'u3', opened: false }, { u: 'u1', opened: false }], attach: ['운송 영수증.jpg'],
        body: { expense: 'E1' } },
      { id: 'D11', title: '11월 법인카드 사용 내역 정산', kind: '경비 정산', deptId: 'd1', drafter: 'u6', at: D(-2, '10:00'), status: '진행 중',
        line: [L('u6', 'draft', 'done', D(-2, '10:00')), L('u3', 'approve', 'wait')], refs: [], recv: [], attach: ['11월 카드 사용 내역.xlsx'],
        body: { text: '11월 공사관리팀 법인카드 사용 내역(23건, 1,284,600원) 정산을 요청합니다.' } },
      { id: 'D12', title: '분당 302동 타일 추가 구매', kind: '현장공사비 지출', projectId: 'p3', drafter: 'u20', at: D(-1, '15:30'), status: '진행 중',
        line: [L('u20', 'draft', 'done', D(-1, '15:30')), L('u21', 'approve', 'wait')], refs: [], recv: [{ u: 'u22', opened: false }], attach: [],
        body: { expense: 'E3' } }
    ];

    /* 지출: 금액 = 단가 × 수량, 공급가 = Σ금액, 부가세 = round(공급가 × 0.1) */
    var expenses = [
      { id: 'E1', projectId: 'p1', user: 'u1', at: D(-4, '18:30'), title: '판교 자재 운반비', account: 'site-freight', pay: 'card', payRef: 'card-3021', docId: 'D10',
        lines: [{ item: '자재 운반(1톤 화물)', unit: '회', price: 85000, qty: 2 }], vat: 17000, vatManual: false },
      { id: 'E2', projectId: 'p1', user: 'u1', at: D(-2, '17:20'), title: '판교 현장 소모품 구입', account: 'site-supply', pay: 'card', payRef: 'card-3021', docId: 'D4',
        lines: [{ item: '절연 테이프', unit: '개', price: 1500, qty: 20 }, { item: '커터칼 날(10개입)', unit: '갑', price: 4100, qty: 10 }], vat: 7100, vatManual: false },
      { id: 'E3', projectId: 'p3', user: 'u20', at: D(-1, '15:30'), title: '분당 302동 타일 추가 구매', account: 'site-material', pay: 'account', payRef: 'acct-c2', docId: 'D12',
        lines: [{ item: '포세린 타일 600×600', unit: '박스', price: 38000, qty: 6 }, { item: '포세린 타일 600×1200', unit: '박스', price: 52000, qty: 4 }], vat: 43600, vatManual: false }
    ];
    /* 자재 단가표(지출 입력 추천) — 같은 품목은 큰 규격이 작은 규격보다 싸지 않다 */
    var catalog = [
      { item: '석고보드', spec: '9.5T', unit: '장', price: 6800 }, { item: '석고보드', spec: '12.5T', unit: '장', price: 8900 },
      { item: '경량 스터드', spec: '65형', unit: '본', price: 5200 }, { item: '경량 스터드', spec: '100형', unit: '본', price: 7400 },
      { item: '방진 마스크', spec: 'KF94', unit: '개', price: 3800 }, { item: '마대(폐기물)', spec: '대', unit: '장', price: 1200 },
      { item: '포세린 타일', spec: '600×600', unit: '박스', price: 38000 }, { item: '포세린 타일', spec: '600×1200', unit: '박스', price: 52000 }
    ];

    /* 일정 */
    var schedules = [
      { id: 'C1', title: '판교 아침 조회(TBM)', date: D(0), time: '07:30', end: '07:50', projectId: 'p1', who: ['u1', 'u5', 'u8'], place: '판교 현장 3층 입구' },
      { id: 'C2', title: '판교 2구역 천장틀 중간 검측', date: D(0), time: '14:00', end: '15:00', projectId: 'p1', who: ['u1', 'u5', 'u4'], place: '판교 현장 3층 2구역' },
      { id: 'C3', title: '성수 철골 접합부 검측', date: D(0), time: '14:00', end: '15:30', projectId: 'p2', who: ['u7', 'u2'], place: '성수 현장' },
      { id: 'C4', title: '본사 주간 공정회의', date: D(0), time: '16:30', end: '17:30', deptId: 'd1', who: ['u2', 'u6', 'u1', 'u7'], place: '본사 3층 회의실' },
      { id: 'C5', title: '12월 기성 지급 검토', date: D(0), time: '11:00', end: '12:00', deptId: 'd2', who: ['u3', 'u11'], place: '경영지원팀' },
      { id: 'C6', title: '판교 경량 스터드 100형 반입', date: D(1), time: '09:00', end: '10:00', projectId: 'p1', who: ['u1', 'u8'], place: '판교 하역장' },
      { id: 'C7', title: '성수 외장 견본 확인', date: D(2), time: '15:00', end: '16:00', projectId: 'p2', who: ['u7', 'u4', 'u2'], place: '성수 현장', design: true },
      { id: 'C8', title: '판교 전기 배관 검측', date: D(3), time: '10:30', end: '11:30', projectId: 'p1', who: ['u1', 'u5'], place: '판교 현장 3층' },
      { id: 'C9', title: '판교 마감재 확정 회의', date: D(5), time: '14:00', end: '15:00', projectId: 'p1', who: ['u1', 'u4', 'u2', 'u9'], place: '본사 2층 회의실', design: true },
      { id: 'C10', title: '협력업체 공사비 지급(금요일 지급분)', date: D(FRI), time: '13:00', end: '14:00', deptId: 'd2', who: ['u3', 'u10'], place: '경영지원팀' },
      { id: 'C11', title: '성수 철골 2층 보 설치', date: D(6), time: '08:00', end: '17:00', projectId: 'p2', who: ['u7'], place: '성수 현장' },
      { id: 'C12', title: '판교 설비 배관 압력 시험', date: D(-2), time: '13:30', end: '15:00', projectId: 'p1', who: ['u1', 'u5'], place: '판교 현장 3층' },
      { id: 'C13', title: '판교 실시설계 도면 검토', date: D(-3), time: '10:00', end: '11:30', projectId: 'p1', who: ['u4', 'u9', 'u1'], place: '공간담 설계사무소', design: true },
      { id: 'C14', title: '분당 302동 타일 검수', date: D(0), time: '15:00', end: '16:00', projectId: 'p3', who: ['u20'], place: '분당 302동' },
      { id: 'C15', title: '분당 302동 목공 반입', date: D(2), time: '09:00', end: '10:00', projectId: 'p3', who: ['u20', 'u21'], place: '분당 302동' }
    ];

    /* 출역: 공정표의 공종 기간 안에서만, 착공일부터 하루씩 규칙으로 만든다(착공일 기준 7일째마다 쉼 — 여는 날의 요일과 무관하게 같은 누계).
     * 업체별 일 인원 = 투입 초기 며칠은 적게, 그 뒤 고정. 오늘은 QR 출근 시각으로 기록(퇴근 전). '누계' = 착공일부터 오늘까지의 합 */
    var crews = {
      daesung: ['김영수', '이병철', '최동훈', '정만석', '오세진'], hanul: ['한상우', '임재경', '서동수'], jungwoo: ['백인호', '남궁철'],
      daehan: ['조성래', '유태식', '권혁진', '마동길', '신재우'],
      jeongja: ['문태현', '송기석', '하준영'], bdseolbi: ['구본찬', '엄태섭'], hangyeol: ['석진우', '황보민'], mokhyang: ['차성필', '노경환']
    };
    var CREW = { daesung: [3, 3, 4], hanul: [2, 2, 3], jungwoo: [2], daehan: [5], jeongja: [3], bdseolbi: [2], hangyeol: [2], mokhyang: [2] }; // [첫날, 둘째 날, … 이후 고정]
    var TODAY_IN = { daesung: ['07:21', '07:24', '07:28', '07:33'], hanul: ['07:35', '07:38', '07:41'], jungwoo: ['07:43', '07:46'],
                     bdseolbi: ['07:52', '07:55'], hangyeol: ['08:02', '08:04'], mokhyang: ['08:10', '08:13'] };
    var attendance = []; var n = 0;
    projects.forEach(function (p) {
      if (p.status !== '진행 중') return;
      p.trades.forEach(function (tr) {
        if (!tr.partner) return; var pid = tr.partner, work = 0;
        for (var off = Math.max(diffDays(todayKey(), tr.start), diffDays(todayKey(), p.start)); off <= Math.min(0, diffDays(todayKey(), tr.end)); off++) {
          var day = D(off);
          if (off === 0) {
            (TODAY_IN[pid] || []).forEach(function (t, k) { attendance.push({ id: 'WS' + (++n), projectId: p.id, date: day, partner: pid, trade: tr.name, name: crews[pid][k], in: t, out: null, source: 'QR' }); });
            continue;
          }
          if (diffDays(p.start, day) % 7 === 6) continue; // 착공일부터 7일째마다 하루 쉼
          var c = CREW[pid][Math.min(work, CREW[pid].length - 1)]; work++;
          for (var k = 0; k < c; k++) attendance.push({ id: 'WS' + (++n), projectId: p.id, date: day, partner: pid, trade: tr.name, name: crews[pid][k], in: '07:' + pad(20 + k * 4), out: '17:' + pad(5 + k * 3), source: 'QR' });
        }
      });
    });
    /* ERP 출역 집계 알림은 그 공사의 마지막 QR 출근 2분 뒤 */
    function attAt(pid) { var t = attendance.filter(function (a) { return a.projectId === pid && a.date === D(0); }).map(function (a) { return a.in; }).sort().pop(); var m = +t.slice(0, 2) * 60 + +t.slice(3) + 2; return D(0, pad(Math.floor(m / 60)) + ':' + pad(m % 60)); }
    var P1_ATT = attAt('p1');

    /* 대화방·메시지 */
    var rooms = [
      { id: 'r1', companyId: 'c1', kind: 'project', projectId: 'p1', name: '판교 테크원 오피스 3층 리모델링', members: ['u1', 'u5', 'u8', 'u2', 'u6', 'u4'], createdAt: D(-30, '08:00') },
      { id: 'r2', companyId: 'c1', kind: 'project', projectId: 'p2', name: '성수동 카페 신축', members: ['u7', 'u2', 'u6', 'u4'], createdAt: D(-60, '08:00') },
      { id: 'r3', companyId: 'c1', kind: 'dm', deptId: 'd1', name: '', members: ['u1', 'u2'], createdAt: D(-40, '09:00') },
      { id: 'r4', companyId: 'c1', kind: 'group', deptId: 'd1', name: '공무팀', members: ['u2', 'u6', 'u1', 'u7'], createdAt: D(-50, '09:00') },
      { id: 'r5', companyId: 'c1', kind: 'dept', deptId: 'd2', name: '경영지원팀', members: ['u3', 'u10', 'u11'], createdAt: D(-90, '09:00') },
      { id: 'r6', companyId: 'c1', kind: 'group', deptId: 'd3', name: '판교 설계 협의', members: ['u4', 'u9', 'u1'], createdAt: D(-20, '09:00') },
      { id: 'r7', companyId: 'c1', kind: 'project', projectId: 'p4', name: '광교 주택 리모델링', members: ['u7', 'u2'], createdAt: D(-140, '08:00') },
      { id: 'r9', companyId: 'c2', kind: 'project', projectId: 'p3', name: '분당 아파트 302동 인테리어', members: ['u20', 'u21', 'u22'], createdAt: D(-20, '08:00') }
    ];
    var mi = 0;
    function M(room, from, at, type, extra, readBy) {
      var m = { id: 'm' + (++mi), room: room, from: from, at: at, type: type, readBy: readBy, status: 'sent' };
      for (var k in extra) m[k] = extra[k];
      return m;
    }
    var R1 = ['u1', 'u5', 'u8', 'u2', 'u6', 'u4'];
    var messages = [
      M('r1', 'erp', D(-30, '08:00'), 'card', { card: { kind: 'ERP 알림', title: '공사가 등록되어 공사방이 열렸습니다', meta: '판교 테크원 오피스 3층 리모델링 · 담당 박정우', link: '#/project/p1' } }, R1),
      M('r1', 'u5', D(-1, '17:40'), 'text', { text: '오늘 1구역 천장틀 마무리했습니다. 내일 2구역 들어갑니다.' }, R1),
      M('r1', 'erp', D(-1, '18:10'), 'card', { card: { kind: 'ERP 알림', title: '현장일지 등록', meta: '박정우 · 금일 1구역 천장틀 완료', link: '#/logs/p1' } }, R1),
      M('r1', 'erp', P1_ATT, 'card', { card: { kind: 'ERP 알림', title: '출역 9명 기록(QR)', meta: '경량·천장 4 · 전기 3 · 설비 2', link: '#/workers?p=p1' } }, R1),
      M('r1', 'u5', D(0, '08:10'), 'photo', { img: 'site-ceiling-frame', text: '2구역 천장틀 설치 시작합니다' }, R1),
      M('r1', 'u8', D(0, '09:05'), 'text', { text: '석고보드 9.5T 120장 9시 반에 하역장으로 들어옵니다' }, ['u8', 'u1', 'u5', 'u2', 'u6']),
      M('r1', 'erp', D(0, '09:40'), 'card', { card: { kind: 'ERP 알림', title: '자재 입고 — 석고보드 9.5T 120장', meta: '대성경량 · 판교 하역장', img: 'site-material-delivery', link: '#/logs/p1' } }, ['u1', 'u5', 'u8', 'u2', 'u6']),
      M('r1', 'u5', D(0, '10:25'), 'photo', { img: 'site-defect', text: '1구역 천장 이음부 들뜬 곳 있습니다. 확인 부탁드립니다' }, ['u5', 'u1', 'u8', 'u2']),
      M('r1', 'u1', D(0, '10:31'), 'text', { text: '오후 검측 전에 보겠습니다', replyTo: 'm8' }, ['u1', 'u5', 'u2']),
      M('r1', 'u2', D(0, '11:20'), 'text', { text: '실행조정 품의 확인했습니다. 오늘 안에 처리할게요', mentions: ['u1'] }, ['u2', 'u6']),
      M('r1', 'u5', D(0, '11:26'), 'text', { text: '2구역 검측 준비 끝났습니다. 레이저 레벨 설치해 두었습니다.' }, ['u5']),
      M('r2', 'erp', D(-3, '09:15'), 'card', { card: { kind: 'ERP 알림', title: '실행조정 품의 반려(D6)', meta: '최윤서 · 견적 3곳 이상 첨부 필요', link: '#/doc/D6' } }, ['u7', 'u2', 'u6', 'u4']),
      M('r2', 'u7', D(-1, '16:20'), 'photo', { img: 'site-cafe-steel', text: '2층 보 설치 80% 진행했습니다' }, ['u7', 'u2', 'u6', 'u4']),
      M('r2', 'u2', D(-1, '16:45'), 'text', { text: '내일 접합부 검측 같이 보겠습니다.' }, ['u2', 'u7', 'u6']),
      M('r3', 'u2', D(-1, '10:12'), 'text', { text: '판교 3차 기성 요청서 오늘 올려 주실 수 있을까요?' }, ['u1', 'u2']),
      M('r3', 'u1', D(-1, '10:20'), 'text', { text: '네, 내역서 정리해서 저녁에 상신하겠습니다.' }, ['u1', 'u2']),
      M('r3', 'u2', D(-1, '10:21'), 'text', { text: '감사합니다. 사진도 같이 첨부 부탁드려요.' }, ['u1', 'u2']),
      M('r3', 'u1', D(-1, '18:06'), 'text', { text: '상신했습니다. 공정 사진 6장 압축해서 붙였습니다.' }, ['u1', 'u2']),
      M('r4', 'u6', D(-1, '15:00'), 'file', { file: { name: '주간 공정회의 자료(12월 4주).pdf', size: '2.4MB' } }, ['u6', 'u2', 'u1', 'u7']),
      M('r4', 'u7', D(-1, '15:20'), 'text', { text: '성수 철골 지연 사유 슬라이드 추가했습니다.' }, ['u7', 'u2', 'u6', 'u1']),
      M('r4', 'u6', D(0, '09:30'), 'text', { text: '오늘 회의는 16:30 그대로 진행합니다.' }, ['u6', 'u2', 'u7']),
      M('r5', 'u11', D(-1, '09:10'), 'text', { text: '12월 협력업체 지급 일정 공지 올렸습니다.' }, ['u11', 'u3', 'u10']),
      M('r5', 'u10', D(0, '08:50'), 'text', { text: '대성경량 3차 기성 결재 나면 금요일 지급분에 넣겠습니다.' }, ['u10', 'u11']),
      M('r6', 'u9', D(-1, '14:00'), 'file', { file: { name: '3층 회의실 조명 배치도_v2.pdf', size: '1.1MB' } }, ['u9', 'u4', 'u1']),
      M('r6', 'u4', D(-1, '14:30'), 'text', { text: '천장 높이 변경분 반영해서 내일까지 검토하겠습니다.' }, ['u4', 'u9', 'u1']),
      M('r6', 'u1', D(0, '09:15'), 'text', { text: '점검구 위치는 현장 기준으로 표시해서 다시 보내드릴게요.' }, ['u1', 'u9']),
      M('r7', 'erp', D(-35, '17:00'), 'card', { card: { kind: 'ERP 알림', title: '공사 완료 처리', meta: '광교 주택 리모델링 · 준공', link: '#/project/p4' } }, ['u7', 'u2']),
      M('r9', 'erp', D(-20, '08:00'), 'card', { card: { kind: 'ERP 알림', title: '공사가 등록되어 공사방이 열렸습니다', meta: '분당 아파트 302동 인테리어 · 담당 이수민', link: '#/project/p3' } }, ['u20', 'u21', 'u22']),
      M('r9', 'erp', attAt('p3'), 'card', { card: { kind: 'ERP 알림', title: '출역 6명 기록(QR)', meta: '설비 2 · 타일 2 · 목공 2', link: '#/workers?p=p3' } }, ['u20', 'u21', 'u22']),
      M('r9', 'u20', D(0, '09:20'), 'photo', { img: 'site-apt-tile', text: '욕실 벽 타일 절반 붙였습니다' }, ['u20', 'u21']),
      M('r9', 'u21', D(0, '10:05'), 'text', { text: '거실 마루 자재는 모레 들어옵니다.' }, ['u21', 'u22'])
    ];
    var tasks = [
      { id: 'K2', title: '분전반 위치 도면 회신', room: 'r1', msgId: null, from: 'u1', to: 'u4', due: D(-1), status: '진행', at: D(-3, '14:10'), projectId: 'p1', star: false },
      { id: 'K3', title: '안전교육 서명지 제출', room: 'r1', msgId: null, from: 'u1', to: 'u5', due: D(-2), status: '완료', at: D(-4, '09:00'), projectId: 'p1', star: false },
      { id: 'K4', title: '성수 외장 견적 1곳 추가 확보', room: 'r2', msgId: 'm12', from: 'u2', to: 'u7', due: D(2), status: '진행', at: D(-3, '09:20'), projectId: 'p2', star: false },
      { id: 'K5', title: '주간 공정회의 자료 취합', room: 'r4', msgId: null, from: 'u2', to: 'u6', due: D(0), status: '완료', at: D(-1, '11:00'), deptId: 'd1', star: false }
    ];
    messages.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });

    /* 현장일지 */
    var logs = [
      { id: 'G1', projectId: 'p1', date: D(-3), author: 'u1', at: D(-3, '18:00'), weather: { sky: '흐림', min: -1, max: 6, rain: 20 },
        today: '1구역 경량 천장틀 설치(60%), 전기 1구역 배관', tomorrow: '1구역 천장틀 마무리, 설비 배관 압력 시험 준비', note: '오전 자재 반입 지연 1시간', materials: [{ kind: '발주', name: '석고보드 9.5T', qty: 120, unit: '장', date: D(-3) }], photos: ['site-drywall'], status: '저장됨' },
      { id: 'G2', projectId: 'p1', date: D(-2), author: 'u1', at: D(-2, '18:05'), weather: { sky: '맑음', min: -4, max: 3, rain: 0 },
        today: '1구역 천장틀 설치(85%), 설비 배관 압력 시험', tomorrow: '1구역 천장틀 완료, 2구역 먹매김', note: '압력 시험 이상 없음', materials: [{ kind: '입고', name: '경량 스터드 65형', qty: 300, unit: '본', date: D(-2) }], photos: ['site-electrical'], status: '저장됨' },
      { id: 'G3', projectId: 'p1', date: D(-1), author: 'u1', at: D(-1, '18:10'), weather: { sky: '맑음', min: -5, max: 2, rain: 0 },
        today: '1구역 천장틀 완료, 2구역 먹매김', tomorrow: '2구역 천장틀 설치 시작, 2구역 검측', note: '1구역 천장 이음부 일부 들뜸 — 보수 예정', materials: [{ kind: '발주', name: '경량 스터드 100형', qty: 200, unit: '본', date: D(-1) }], photos: ['site-ceiling-frame'], status: '저장됨' }
    ];

    /* 사진(자료) */
    var photos = [
      { id: 'P1', projectId: 'p1', img: 'site-ceiling-frame', title: '2구역 천장틀 설치', by: 'u5', at: D(0, '08:10'), trade: '경량·천장' },
      { id: 'P2', projectId: 'p1', img: 'site-defect', title: '1구역 천장 이음부 들뜸', by: 'u5', at: D(0, '10:25'), trade: '경량·천장' },
      { id: 'P3', projectId: 'p1', img: 'site-material-delivery', title: '석고보드 입고', by: 'u8', at: D(0, '09:40'), trade: '경량·천장' },
      { id: 'P4', projectId: 'p1', img: 'site-drywall', title: '칸막이 벽체 석고보드', by: 'u5', at: D(-3, '15:20'), trade: '경량·천장' },
      { id: 'P5', projectId: 'p1', img: 'site-electrical', title: '천장 전선관 배관', by: 'u5', at: D(-2, '14:00'), trade: '전기' },
      { id: 'P6', projectId: 'p1', img: 'site-morning-meeting', title: '아침 조회(TBM)', by: 'u1', at: D(-1, '07:35'), trade: '공통' },
      { id: 'P7', projectId: 'p2', img: 'site-cafe-steel', title: '2층 보 설치', by: 'u7', at: D(-1, '16:20'), trade: '철골' },
      { id: 'P8', projectId: 'p2', img: 'site-cafe-slab', title: '1층 슬래브 타설', by: 'u7', at: D(-20, '11:00'), trade: '토공·기초' },
      { id: 'P9', projectId: 'p3', img: 'site-apt-tile', title: '욕실 벽 타일', by: 'u20', at: D(0, '09:20'), trade: '타일' },
      { id: 'P10', projectId: 'p3', img: 'site-apt-floor', title: '거실 마루 견본 시공', by: 'u20', at: D(-2, '16:00'), trade: '도배·마루' }
    ];
    var files = [
      { id: 'F1', projectId: 'p1', folder: '도면', name: '3층 평면도_변경.pdf', by: 'u4', at: D(-1, '11:00'), size: '3.2MB' },
      { id: 'F2', projectId: 'p1', folder: '문서', name: '공정표_12월.xlsx', by: 'u6', at: D(-5, '10:00'), size: '480KB' },
      { id: 'F3', projectId: 'p1', folder: '문서', name: '안전관리계획서.pdf', by: 'u5', at: D(-28, '09:00'), size: '1.8MB' },
      { id: 'F4', projectId: 'p2', folder: '도면', name: '외장 상세도.pdf', by: 'u4', at: D(-6, '15:00'), size: '2.7MB' }
    ];

    /* 설계 */
    function dw(name, st) { return { name: name, status: st }; }
    var designs = [
      { id: 'S-p1', projectId: 'p1', title: '판교 3층 실시설계', owner: 'u4', partner: 'u9', due: D(8),
        drawings: [dw('A-101 3층 평면도', '완료'), dw('A-102 천장도', '수정 중'), dw('A-103 회의실 조명 배치도', '검토 중'), dw('A-104 벽체 상세도', '완료'), dw('A-105 바닥 마감도', '완료'),
                   dw('A-201 단면도', '수정 중'), dw('A-301 창호도', '완료'), dw('E-101 전기 평면도', '완료'), dw('E-102 분전반 계통도', '완료'), dw('M-101 설비 평면도', '완료'), dw('M-102 덕트 계통도', '완료'), dw('I-101 가구 배치도', '완료')],
        materials: [{ name: '마감재 견본 보드(1차)', img: 'design-material-board', at: D(-4, '16:00') }, { name: '3층 평면 스케치', img: 'design-plan-sketch', at: D(-12, '10:00') }] },
      { id: 'S-p2', projectId: 'p2', title: '성수 인테리어 설계', owner: 'u4', partner: 'u9', due: D(30),
        drawings: [dw('I-101 1층 평면도', '완료'), dw('I-102 2층 평면도', '완료'), dw('I-103 천장도', '작성 중'), dw('I-104 카운터 상세도', '작성 중'), dw('I-105 조명 배치도', '작성 중'),
                   dw('I-106 벽체 마감도', '완료'), dw('I-107 바닥 마감도', '작성 중'), dw('I-108 가구 배치도', '완료'), dw('I-109 사인 계획도', '작성 중'), dw('I-110 외부 조경도', '작성 중')],
        materials: [{ name: '외장 세라믹 패널 견본', img: 'design-material-board', at: D(-6, '15:00') }] }
    ];
    var designChanges = [
      { id: 'X1', designId: 'S-p1', title: '3층 천장 높이 변경(2,700 → 2,600)', status: '승인', at: D(-1, '11:00'), docId: 'D9', by: 'u4' },
      { id: 'X2', designId: 'S-p2', title: '외장재 변경(징크 → 세라믹 패널)', status: '검토 중', at: D(-4, '10:30'), docId: 'D6', by: 'u7' }
    ];
    var reviews = [
      { id: 'Q1', designId: 'S-p1', title: '3층 회의실 조명 배치도 검토', from: 'u9', due: D(1), status: '검토 요청', drawing: 'A-103 회의실 조명 배치도', at: D(-1, '14:00'), comment: '' },
      { id: 'Q2', designId: 'S-p1', title: '천장 점검구 위치 확인', from: 'u1', due: D(0), status: '검토 요청', drawing: 'A-102 천장도', at: D(0, '09:15'), comment: '' }
    ];

    var notifications = [
      { id: 'N1', to: 'u1', at: D(0, '11:20'), kind: 'msg', who: 'u2', title: '판교 테크원 오피스 3층 리모델링', sub: '최윤서님이 회원님을 언급했습니다', body: '실행조정 품의 확인했습니다. 오늘 안에 처리할게요', link: '#/room/r1', read: false },
      { id: 'N2', to: 'u1', at: P1_ATT, kind: 'erp', title: '출역 9명 기록(QR)', sub: '판교 테크원 오피스 3층 리모델링', body: '경량·천장 4 · 전기 3 · 설비 2', link: '#/workers?p=p1', read: false },
      { id: 'N3', to: 'u1', at: D(-1, '09:00'), kind: 'doc', who: 'u3', title: '12월 협력업체 공사비 지급 일정 안내', sub: '공지 · 수신', body: '기성 지급 요청은 지급일 이틀 전까지 상신해 주세요.', link: '#/doc/D7', read: true, action: 'open' },
      { id: 'N4', to: 'u1', at: D(0, '07:00'), kind: 'sched', sched: 'C2', title: '판교 2구역 천장틀 중간 검측', sub: '14:00 ~ 15:00 · 판교 현장 3층 2구역', body: '박정우, 김준호, 오태민', link: '#/schedule', read: true, action: 'rsvp' },
      { id: 'N5', to: 'u2', at: D(-1, '18:05'), kind: 'doc', who: 'u1', title: '대성경량 3차 기성 지급 요청(9,980,000원)', sub: '기성 지급 · 승인 요청', body: '박정우 소장이 결재를 요청했습니다.', link: '#/doc/D3', read: false, action: 'open' },
      { id: 'N6', to: 'u2', at: D(-1, '16:40'), kind: 'doc', who: 'u6', title: '판교 경량·천장 실행예산 조정 품의', sub: '실행조정 품의 · 승인 요청', body: '서민재 대리가 결재를 요청했습니다.', link: '#/doc/D2', read: false, action: 'open' },
      { id: 'N7', to: 'u3', at: D(-2, '10:00'), kind: 'doc', who: 'u6', title: '11월 법인카드 사용 내역 정산', sub: '경비 정산 · 승인 요청', body: '서민재 대리가 결재를 요청했습니다.', link: '#/doc/D11', read: false, action: 'open' },
      { id: 'N8', to: 'u4', at: D(0, '09:15'), kind: 'task', who: 'u1', title: '천장 점검구 위치 확인', sub: '검토 요청 · 기한 오늘', body: '박정우 소장이 검토를 요청했습니다.', link: '#/design/S-p1?tab=reviews', read: false },
      { id: 'N9', to: 'u20', at: D(0, '10:05'), kind: 'msg', who: 'u21', title: '분당 아파트 302동 인테리어', sub: '윤재호', body: '거실 마루 자재는 모레 들어옵니다.', link: '#/room/r9', read: false }
    ];

    return {
      v: 1, baseDay: todayKey(),
      session: { loggedIn: true, keep: true, companyId: 'c1', mode: 'site' },
      settings: { push: true, pushDocs: true, pushMsgs: true, offlineTest: false, bio: true },
      companies: companies, depts: depts, users: users, partners: partners,
      projects: projects, adjustments: adjustments, contracts: contracts, advances: advances,
      docs: docs, expenses: expenses, catalog: catalog, schedules: schedules, attendance: attendance,
      rooms: rooms, messages: messages, tasks: tasks, logs: logs, photos: photos, files: files,
      designs: designs, designChanges: designChanges, reviews: reviews, notifications: notifications,
      blocked: [], drafts: {}, errors: [
        { at: D(-2, '08:14'), text: '메시지 전송 시간 초과(3G) — 다시 보내기 성공' },
        { at: D(-5, '17:52'), text: 'ERP 일지 저장 응답 지연 4.2초 — 임시 저장 후 전송' }
      ],
      qr: { worker: null, records: {} }, seq: 100
    };
  }

  /* 날짜가 바뀐 뒤 다시 열면 모든 날짜를 같은 만큼 옮겨 '오늘 기준' 관계를 유지한다 */
  function shiftDates(obj, delta) {
    if (Array.isArray(obj)) { for (var i = 0; i < obj.length; i++) obj[i] = shiftDates(obj[i], delta); return obj; }
    if (obj && typeof obj === 'object') { for (var k in obj) obj[k] = shiftDates(obj[k], delta); return obj; }
    if (typeof obj === 'string' && /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(obj)) return addDays(obj.slice(0, 10), delta) + obj.slice(10);
    return obj;
  }

  var Store = {
    key: KEY,
    load: function () {
      var s = null;
      try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
      if (!s || s.v !== 1) { s = seed(); Store.save(s); }
      var delta = diffDays(s.baseDay, todayKey());
      if (delta) { var base = s.baseDay; s = shiftDates(s, delta); s.baseDay = todayKey(); Store.save(s); }
      return s;
    },
    save: function (s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 저장 공간 없음 */ } },
    reset: function () { localStorage.removeItem(KEY); },
    seed: seed
  };

  /* ---------- 계산 ---------- */
  function sum(a, f) { var t = 0; for (var i = 0; i < a.length; i++) t += f ? f(a[i]) : a[i]; return t; }
  function by(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }

  var Calc = {
    user: function (s, id) { return by(s.users, id); },
    project: function (s, id) { return by(s.projects, id); },
    doc: function (s, id) { return by(s.docs, id); },
    me: function (s) { return by(s.users, modeUser[s.session.companyId][s.session.mode]); },
    modeUser: modeUser, modes: modes,
    contract: function (p) { return sum(p.trades, function (t) { return t.contract; }); },
    progress: function (p) { var c = Calc.contract(p); return c ? sum(p.trades, function (t) { return t.contract * t.progress / 100; }) / c * 100 : 0; },
    adjStatus: function (s, a) { var d = by(s.docs, a.docId); return d ? d.status : '진행 중'; },
    execBudget: function (s, p) {
      var b = sum(p.trades, function (t) { return t.budget0; });
      s.adjustments.forEach(function (a) { if (a.projectId === p.id && Calc.adjStatus(s, a) === '승인 완료') b += a.after - a.before; });
      return b;
    },
    tradeBudget: function (s, p, t) {
      var b = t.budget0;
      s.adjustments.forEach(function (a) { if (a.projectId === p.id && a.trade === t.name && Calc.adjStatus(s, a) === '승인 완료') b += a.after - a.before; });
      return b;
    },
    margin: function (s, p) { var c = Calc.contract(p); return c ? (c - Calc.execBudget(s, p)) / c * 100 : 0; },
    planned: function (t, day) {
      day = day || todayKey(); var total = diffDays(t.start, t.end); var past = diffDays(t.start, day);
      if (past <= 0) return 0; if (past >= total) return 100; return past / total * 100;
    },
    isDelayed: function (t) { return Math.round((Calc.planned(t) - t.progress) * 10) / 10 > 10; },
    delays: function (p) { return p.trades.filter(Calc.isDelayed).length; },
    projectsOf: function (s, cid) { return s.projects.filter(function (p) { return p.companyId === cid; }); },
    paid: function (c) { return sum(c.pays, function (x) { return x.amount; }); },
    advBalance: function (v) { return v.amount - sum(v.settles, function (x) { return x.amount; }); },

    /* 결재 건수(사용자 u) */
    currentStep: function (d) { for (var i = 0; i < d.line.length; i++) if (d.line[i].st === 'wait') return d.line[i]; return null; },
    docLists: function (s, uid) {
      var cid = by(s.users, uid).companyId; var o = { approve: [], ref: [], reject: [], recv: [] };
      s.docs.forEach(function (d) {
        var drafterCo = by(s.users, d.drafter).companyId; if (drafterCo !== cid) return;
        var cur = Calc.currentStep(d);
        if (d.status === '진행 중' && cur && cur.u === uid) o.approve.push(d);
        d.refs.forEach(function (r) { if (r.u === uid) o.ref.push(d); });
        if (d.status === '반려' && d.line.some(function (l) { return l.u === uid; })) o.reject.push(d);
        d.recv.forEach(function (r) { if (r.u === uid && d.status === '승인 완료') o.recv.push(d); });
      });
      Object.keys(o).forEach(function (k) { o[k].sort(function (a, b) { return a.at < b.at ? 1 : -1; }); });
      return o;
    },
    docCounts: function (s, uid) {
      var l = Calc.docLists(s, uid);
      return {
        approve: l.approve.length,
        ref: l.ref.filter(function (d) { return d.refs.some(function (r) { return r.u === uid && !r.checked; }); }).length,
        reject: l.reject.length,
        recv: l.recv.filter(function (d) { return d.recv.some(function (r) { return r.u === uid && !r.opened; }); }).length
      };
    },
    todaySchedules: function (s, uid) {
      var t = todayKey();
      return s.schedules.filter(function (c) { return c.date === t && c.who.indexOf(uid) >= 0; }).sort(function (a, b) { return a.time < b.time ? -1 : 1; });
    },
    attendance: function (s, pid) {
      var t = todayKey(); var rows = {};
      s.partners.forEach(function (p) { rows[p.id] = { partner: p.id, name: p.name, trade: p.trade, today: 0, cum: 0, prev: 0 }; });
      var list = s.attendance.filter(function (a) { return a.projectId === pid && a.date <= t; });
      list.forEach(function (a) { var r = rows[a.partner]; if (!r) return; r.cum++; if (a.date === t) r.today++; else r.prev++; });
      var arr = Object.keys(rows).map(function (k) { return rows[k]; }).filter(function (r) { return r.cum > 0; });
      return { rows: arr, today: sum(arr, function (r) { return r.today; }), cum: sum(arr, function (r) { return r.cum; }), prev: sum(arr, function (r) { return r.prev; }) };
    },
    roomsOf: function (s, uid) {
      return s.rooms.filter(function (r) { return r.members.indexOf(uid) >= 0; });
    },
    unreadIn: function (s, uid, rid) {
      return s.messages.filter(function (m) { return m.room === rid && m.from !== uid && m.readBy.indexOf(uid) < 0; }).length;
    },
    unread: function (s, uid) { return sum(Calc.roomsOf(s, uid), function (r) { return Calc.unreadIn(s, uid, r.id); }); },
    notifUnread: function (s, uid) { return s.notifications.filter(function (n) { return n.to === uid && !n.read; }).length; },
    designProgress: function (d) { return d.drawings.length ? d.drawings.filter(function (x) { return x.status === '완료'; }).length / d.drawings.length * 100 : 0; },
    expenseSupply: function (e) { return sum(e.lines, function (l) { return l.price * l.qty; }); },
    expenseVat: function (e) { return e.vatManual ? e.vat : Math.round(Calc.expenseSupply(e) * 0.1); },
    /* 공수: (근무 시간 − 점심 1시간) ÷ 8, 0 미만 없음, 소수 한 자리. 앱 일용직관리·QR 페이지가 같은 함수를 쓴다 */
    work: function (tin, tout) { function m(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; } var h = Math.max(0, (m(tout) - m(tin)) / 60 - 1); return { hours: Math.round(h * 10) / 10, gongsu: Math.round(h / 8 * 10) / 10 }; },
    taskState: function (k) { if (k.status !== '완료' && k.due < todayKey()) return '기한 지남'; return k.status; }
  };

  /* ---------- 표기 ---------- */
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var Fmt = {
    pad: pad, todayKey: todayKey, addDays: addDays, diffDays: diffDays, nowIso: nowIso, D: D,
    num: function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); },
    won: function (n) { return Fmt.num(n) + '원'; },
    pct: function (x) { return (Math.round(x * 10) / 10).toFixed(1) + '%'; },
    /* 목록 시각: 오늘 HH:mm · 올해 MM.DD · 다른 해 YYYY.MM.DD */
    when: function (iso) {
      var d = iso.slice(0, 10), t = todayKey();
      if (d === t) return iso.length > 10 ? iso.slice(11, 16) : '오늘';
      if (d.slice(0, 4) === t.slice(0, 4)) return d.slice(5, 7) + '.' + d.slice(8, 10);
      return d.replace(/-/g, '.');
    },
    date: function (iso) { var p = iso.slice(0, 10).split('-'); var w = new Date(+p[0], +p[1] - 1, +p[2]).getDay(); return p[0] + '.' + p[1] + '.' + p[2] + ' (' + WD[w] + ')'; },
    dateTime: function (iso) { return Fmt.date(iso) + (iso.length > 10 ? ' ' + iso.slice(11, 16) : ''); },
    /* 상대 날짜: 보는 시각 기준으로 계산(저장하지 않음) */
    relDay: function (iso) { var n = diffDays(todayKey(), iso.slice(0, 10)); return n === 0 ? '오늘' : n === 1 ? '내일' : n === -1 ? '어제' : iso.slice(5, 7) + '.' + iso.slice(8, 10) + ' (' + Fmt.wd(iso) + ')'; },
    md: function (iso) { return iso.slice(5, 7) + '.' + iso.slice(8, 10); },
    wd: function (iso) { var p = iso.slice(0, 10).split('-'); return WD[new Date(+p[0], +p[1] - 1, +p[2]).getDay()]; },
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  };

  root.Moru = { Store: Store, Calc: Calc, Fmt: Fmt, WEEKDAYS: WD };
})(window);
