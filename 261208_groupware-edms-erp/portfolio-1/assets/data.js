/* 결온 그룹웨어 시연데모 — 샘플 데이터와 저장소(localStorage 'w160064.v1')
   사용자 화면(index.html)과 관리자 화면(admin.html)이 같은 저장소를 읽는다. 모든 이름·숫자는 샘플(가상)이다. */
(function (root) {
  'use strict';
  var KEY = 'w160064.v1';
  var IMG = 'assets/img/';

  var PEOPLE = {
    kim:  { name: '김서연', dept: '경영지원팀', org: 'mgmt', title: '팀장', img: 'avatar-kim-seoyeon', ext: '3101', email: 'seoyeon.kim@saebit.example', extra: '겸직: 새빛에듀서비스' },
    lee:  { name: '이도현', dept: '경영지원팀', org: 'mgmt', title: '대리', img: 'avatar-lee-dohyun', ext: '3104', email: 'dohyun.lee@saebit.example' },
    choi: { name: '최민준', dept: '경영지원팀', org: 'mgmt', title: '주임', img: 'avatar-choi-minjun', ext: '3106', email: 'minjun.choi@saebit.example' },
    jung: { name: '정하은', dept: '경영지원팀', org: 'mgmt', title: '사원', img: 'avatar-jung-haeun', ext: '3108', email: 'haeun.jung@saebit.example' },
    kang: { name: '강지우', dept: '경영지원팀', org: 'mgmt', title: '과장', img: 'avatar-kang-jiwoo', ext: '3102', email: 'jiwoo.kang@saebit.example' },
    han:  { name: '한예린', dept: '경영지원팀', org: 'mgmt', title: '대리', img: 'avatar-han-yerin', ext: '3105', email: 'yerin.han@saebit.example' },
    moon: { name: '문재혁', dept: '경영지원팀', org: 'mgmt', title: '과장', img: 'avatar-moon-jaehyuk', ext: '3103', email: 'jaehyuk.moon@saebit.example' },
    jo:   { name: '조유나', dept: '경영지원팀', org: 'mgmt', title: '차장', img: 'avatar-jo-yuna', ext: '3107', email: 'yuna.jo@saebit.example' },
    yoon: { name: '윤서준', dept: '인증사업원', org: 'cert', title: '원장', img: 'avatar-yoon-seojun', ext: '3001', email: 'seojun.yoon@saebit.example' },
    bae:  { name: '배성호', dept: '대표', org: 'root', title: '이사장', img: 'avatar-bae-sungho', ext: '1001', email: 'sungho.bae@saebit.example' },
    lim:  { name: '임수아', dept: '총무팀', org: 'general', title: '팀장', img: 'avatar-lim-sua', ext: '5101', email: 'sua.lim@saebit.example' },
    oh:   { name: '오태윤', dept: '교육운영팀', org: 'eduops', title: '팀장', img: 'avatar-oh-taeyun', ext: '4101', email: 'taeyun.oh@saebit.example' },
    shin: { name: '신우진', dept: '교육운영팀', org: 'eduops', title: '사원', img: 'avatar-shin-woojin', ext: '4105', email: 'woojin.shin@saebit.example' },
    hong: { name: '홍다인', dept: '인증심사팀', org: 'audit', title: '사원', img: 'avatar-hong-dain', ext: '3205', email: 'dain.hong@saebit.example' },
    seo:  { name: '서지민', dept: '새빛 중국법인', org: 'cn', title: '매니저', img: 'avatar-seo-jimin', ext: '8601', email: 'jimin.seo@saebit.example', extra: '새빛 중국법인' },
    park: { name: '박도윤', dept: '정보보안팀', org: 'security', title: '통합 관리자', img: 'avatar-park-doyun', ext: '5201', email: 'doyun.park@saebit.example' },
    song: { name: '송민재', dept: '인증심사팀', org: 'audit', title: '팀장', img: null, ext: '3201', email: 'minjae.song@saebit.example' },
    ryu:  { name: '류지환', dept: '교육개발팀', org: 'edudev', title: '팀장', img: null, ext: '4201', email: 'jihwan.ryu@saebit.example' },
    nam:  { name: '남궁별', dept: '교육개발팀', org: 'edudev', title: '대리', img: null, ext: '4203', email: 'byeol.nam@saebit.example' },
    yang: { name: '양소희', dept: '총무팀', org: 'general', title: '주임', img: null, ext: '5103', email: 'sohee.yang@saebit.example' },
    kwon: { name: '권태호', dept: '경영기획원', org: 'plan', title: '원장', img: null, ext: '5001', email: 'taeho.kwon@saebit.example' },
    min:  { name: '민하준', dept: '교육사업원', org: 'edu', title: '원장', img: null, ext: '4001', email: 'hajun.min@saebit.example' }
  };

  var ORG = [
    { id: 'root', name: '대표', parent: null },
    { id: 'cert', name: '인증사업원', parent: 'root' },
    { id: 'mgmt', name: '경영지원팀', parent: 'cert' },
    { id: 'audit', name: '인증심사팀', parent: 'cert' },
    { id: 'edu', name: '교육사업원', parent: 'root' },
    { id: 'eduops', name: '교육운영팀', parent: 'edu' },
    { id: 'edudev', name: '교육개발팀', parent: 'edu' },
    { id: 'plan', name: '경영기획원', parent: 'root' },
    { id: 'general', name: '총무팀', parent: 'plan' },
    { id: 'security', name: '정보보안팀', parent: 'plan' },
    { id: 'cn', name: '새빛 중국법인', parent: null }
  ];

  function seed() {
    return {
      v: 2,
      session: { user: true, admin: true, corp: '새빛인증교육재단', adminCorp: '전체 법인', lang: 'ko' },
      approval: {
        docs: [
          { id: 'AP-2026-0412', form: '지출결의서', cat: 'expense', title: '12월 교육장 대관료', drafter: 'lee', date: '2026-12-08', amount: 1250000, box: 'wait', status: '결재 대기', unread: true,
            items: [['교육장 대관료', '인증심사원 보수교육 12/15~12/19(5일)', 1, 1000000], ['음향·영상 장비 대여', '무선 마이크 4, 프로젝터 1', 1, 150000], ['다과 준비', '교육생 40명 × 5일', 1, 100000]],
            rule: '위임전결규정 제7조 별표1 — 200만 원 이하: 팀장 전결', attach: ['교육장 대관 견적서.pdf', '대관 계약서(안).hwp'] },
          { id: 'AP-2026-0409', form: '출장비 정산', cat: 'trip', title: '부산 인증심사 출장비 정산', drafter: 'choi', date: '2026-12-05', amount: 486000, box: 'wait', status: '결재 대기', unread: true,
            items: [['교통비', 'KTX 서울–부산 왕복', 1, 119600], ['숙박비', '2박', 2, 110000], ['일비', '3일', 3, 25000], ['식비', '3일', 3, 15466]],
            rule: '위임전결규정 제7조 별표1 — 출장비 100만 원 미만: 팀장 전결', attach: ['출장 영수증 묶음.pdf'] },
          { id: 'AP-2026-0405', form: '반출 신청', cat: 'export', title: '심사 결과 보고서 외부 반출(선결재·USB)', drafter: 'jung', date: '2026-12-04', amount: 0, box: 'wait', status: '결재 대기', unread: false,
            items: [['반출 파일', '2026 하반기 심사 결과 보고서.pdf', 1, 0]], rule: '문서 반출 규정 제4조 — 부서 문서 반출: 팀장 승인', attach: ['2026 하반기 심사 결과 보고서.pdf'] },
          { id: 'AP-2026-0401', form: '구매요청서', cat: 'purchase', title: '교육용 노트북 10대 구매', drafter: 'kim', date: '2026-12-03', amount: 13500000, box: 'progress', status: '진행 중', next: '윤서준 원장',
            items: [['노트북', '교육장 실습용 15인치', 10, 1350000]], rule: '위임전결규정 제7조 별표1 — 1,000만 원 초과: 대표 결재', attach: [] },
          { id: 'AP-2026-0397', form: '법인카드 정산', cat: 'card', title: '11월 법인카드 사용 내역', drafter: 'kang', date: '2026-12-02', amount: 2184000, box: 'progress', status: '진행 중', next: '윤서준 원장',
            items: [['법인카드', '11월 사용분 38건', 1, 2184000]], rule: '위임전결규정 제7조 별표1 — 법인카드: 원장 결재', attach: ['11월 카드 사용 내역.xlsx'] },
          { id: 'AP-2026-0393', form: '휴가 신청', cat: 'leave', title: '연차 휴가(12월 24일)', drafter: 'han', date: '2026-12-01', amount: 0, box: 'progress', status: '진행 중', next: '김서연 팀장 (합의)',
            items: [['연차', '2026-12-24 (1일)', 1, 0]], rule: '복무규정 제12조 — 연차: 팀장 결재', attach: [] },
          { id: 'AP-2026-0388', form: '지출결의서', cat: 'expense', title: '인증심사 위원 자문료', drafter: 'moon', date: '2026-11-28', amount: 3600000, box: 'progress', status: '진행 중', next: '윤서준 원장',
            items: [['자문료', '외부 위원 6명', 6, 600000]], rule: '위임전결규정 제7조 별표1 — 200만 원 초과: 원장 결재', attach: [] },
          { id: 'AP-2026-0384', form: '구매요청서', cat: 'purchase', title: '회의실 의자 교체', drafter: 'kim', date: '2026-11-26', amount: 4200000, box: 'rejected', status: '반려', reason: '2027 예산 반영 후 재기안 바랍니다.',
            items: [['회의 의자', '대회의실', 20, 210000]], rule: '위임전결규정 제7조 별표1 — 200만 원 초과: 원장 결재', attach: [] },
          { id: 'AP-2026-0420', form: '업무 보고', cat: 'report', title: '12월 1주 인증심사 진행 현황 보고', drafter: 'choi', date: '2026-12-08', amount: 0, box: 'done', status: '완료', doneAt: '12.08 08:52', comment: '확인했습니다.',
            items: [['보고', '심사 진행 14건 · 완료 9건', 1, 0]], rule: '업무 보고 — 팀장 결재', attach: ['12월 1주 심사 현황.xlsx'] },
          { id: 'AP-2026-0414', form: '지출결의서', cat: 'expense', title: '12월 교육 다과·음료비', drafter: 'kang', date: '2026-12-07', amount: 268000, box: 'done', status: '완료', voucher: 'GL-2026-12-0414', doneAt: '12.07 17:10',
            items: [['다과·음료', '12월 교육 3회차', 3, 89333]], rule: '위임전결규정 제7조 별표1 — 200만 원 이하: 팀장 전결', attach: ['다과 영수증.pdf'] },
          { id: 'AP-2026-0410', form: '구매요청서', cat: 'purchase', title: '복합기 토너 교체분 구매', drafter: 'han', date: '2026-12-06', amount: 540000, box: 'done', status: '완료', voucher: 'GL-2026-12-0410', doneAt: '12.06 10:24',
            items: [['토너', '복합기 4색 세트', 3, 180000]], rule: '위임전결규정 제7조 별표1 — 200만 원 이하: 팀장 전결', attach: [] },
          { id: 'AP-2026-0407', form: '업무 보고', cat: 'report', title: '11월 경영지원팀 업무 실적 보고', drafter: 'kim', date: '2026-12-05', amount: 0, box: 'done', status: '완료', doneAt: '12.05 16:30',
            line: [{ role: '결재', who: '윤서준', title: '원장', state: '완료', at: '12.05 16:30' }], items: [['보고', '11월 실적 요약 1부', 1, 0]], rule: '업무 보고 — 원장 결재', attach: ['11월 실적 보고.hwp'] },
          { id: 'AP-2026-0380', form: '지출결의서', cat: 'expense', title: '11월 사무용품 구입', drafter: 'jung', date: '2026-11-25', amount: 386000, box: 'done', status: '완료', voucher: 'GL-2026-11-0380',
            items: [['사무용품', 'A4 용지·토너 외', 1, 386000]], rule: '위임전결규정 제7조 별표1 — 200만 원 이하: 팀장 전결', attach: [] },
          { id: 'AP-2026-0372', form: '출장비 정산', cat: 'trip', title: '광주 교육 출장비 정산', drafter: 'lee', date: '2026-11-20', amount: 312000, box: 'done', status: '완료', voucher: 'GL-2026-11-0372',
            items: [['교통비', 'KTX 왕복', 1, 98600], ['숙박비', '1박', 1, 95000], ['일비·식비', '2일', 2, 59200]], rule: '위임전결규정 제7조 별표1 — 출장비 100만 원 미만: 팀장 전결', attach: [] },
          { id: 'AP-2026-0399', form: '공지 회람', cat: 'notice', title: '2027 예산 편성 지침 회람', drafter: 'kwon', date: '2026-12-02', amount: 0, box: 'cc', status: '회람', items: [['회람', '예산 편성 지침 1부', 1, 0]], rule: '회람 문서', attach: ['2027 예산 편성 지침.hwp'] },
          { id: 'AP-2026-0395', form: '보고서', cat: 'notice', title: '하반기 보안 점검 결과 공유', drafter: 'park', date: '2026-11-30', amount: 0, box: 'cc', status: '참조', items: [['참조', '보안 점검 결과 1부', 1, 0]], rule: '참조 문서', attach: [] },
          { id: 'TMP-01', form: '지출결의서', cat: 'expense', title: '1월 교육 강사료 지급(작성 중)', drafter: 'kim', date: '2026-12-07', amount: 900000, box: 'temp', status: '임시저장', items: [['강사료', '외부 강사 3명', 3, 300000]], rule: '', attach: [] }
        ],
        letters: [
          { no: '새빛-2026-118', to: '교육부 평생교육과', title: '2027년 인증교육 운영계획 제출', date: '2026-12-03', status: '발송 완료', by: '김서연' },
          { no: '새빛-2026-117', to: '가온인정센터(샘플)', title: '인증심사원 명단 회신', date: '2026-11-28', status: '발송 완료', by: '김서연' },
          { no: '새빛-2026-116', to: '서울시 교육청', title: '교육장 협조 요청', date: '2026-11-21', status: '접수', by: '이도현' }
        ]
      },
      drive: {
        files: [
          { id: 'f1', folder: 'mgmt', name: '2027 예산안_경영지원팀.hwp', type: 'hwp', ver: 3, date: '2026-12-07', size: '1.2MB', perm: '읽기·쓰기', owner: 'kim' },
          { id: 'f2', folder: 'mgmt', name: '12월 교육장 대관 계약서.pdf', type: 'pdf', ver: 1, date: '2026-12-06', size: '842KB', perm: '읽기·쓰기', owner: 'lee' },
          { id: 'f3', folder: 'mgmt', name: '2026 하반기 교육 현장.jpg', type: 'jpg', ver: 1, date: '2026-12-04', size: '3.1MB', perm: '읽기', owner: 'shin' },
          { id: 'f4', folder: 'mgmt', name: '법인카드 사용 내역_11월.xlsx', type: 'xlsx', ver: 2, date: '2026-12-02', size: '96KB', perm: '읽기·쓰기', owner: 'kang' },
          { id: 'f5', folder: 'mgmt', name: '조직 개편안_검토.docx', type: 'docx', ver: 4, date: '2026-11-27', size: '220KB', perm: '읽기·쓰기', owner: 'kim' },
          { id: 'a1', folder: 'mgmt-approval', name: 'AP-2026-0380.pdf', type: 'pdf', ver: 1, date: '2026-11-25', size: '188KB', perm: '읽기', owner: 'sys', auto: true },
          { id: 'a2', folder: 'mgmt-approval', name: 'AP-2026-0372.pdf', type: 'pdf', ver: 1, date: '2026-11-20', size: '205KB', perm: '읽기', owner: 'sys', auto: true },
          { id: 'a3', folder: 'mgmt-approval', name: 'AP-2026-0365.pdf', type: 'pdf', ver: 1, date: '2026-11-14', size: '176KB', perm: '읽기', owner: 'sys', auto: true },
          { id: 'a4', folder: 'mgmt-approval', name: 'AP-2026-0358.pdf', type: 'pdf', ver: 1, date: '2026-11-10', size: '192KB', perm: '읽기', owner: 'sys', auto: true },
          { id: 'a5', folder: 'mgmt-approval', name: 'AP-2026-0352.pdf', type: 'pdf', ver: 1, date: '2026-11-05', size: '163KB', perm: '읽기', owner: 'sys', auto: true },
          { id: 'c1', folder: 'mgmt-contract', name: '교육장 임대차 계약서_2026.pdf', type: 'pdf', ver: 1, date: '2026-03-02', size: '1.4MB', perm: '읽기', owner: 'jo' },
          { id: 'c2', folder: 'mgmt-contract', name: '인증시스템 유지보수 계약.hwp', type: 'hwp', ver: 2, date: '2026-01-15', size: '310KB', perm: '읽기', owner: 'jo' },
          { id: 'b1', folder: 'mgmt-budget', name: '2026 예산 집행 현황.xlsx', type: 'xlsx', ver: 7, date: '2026-12-01', size: '128KB', perm: '읽기·쓰기', owner: 'kang' },
          { id: 'm1', folder: 'my', name: '업무 메모_12월.docx', type: 'docx', ver: 2, date: '2026-12-07', size: '24KB', perm: '소유자', owner: 'kim' },
          { id: 'm2', folder: 'my', name: '팀 회의록_1202.hwp', type: 'hwp', ver: 1, date: '2026-12-02', size: '58KB', perm: '소유자', owner: 'kim' },
          { id: 's1', folder: 'shared', name: '2027 사업계획 초안.pptx', type: 'pptx', ver: 5, date: '2026-12-05', size: '4.8MB', perm: '읽기', owner: 'yoon' },
          { id: 's2', folder: 'shared', name: '인증심사 체크리스트.xlsx', type: 'xlsx', ver: 3, date: '2026-12-01', size: '74KB', perm: '읽기·쓰기', owner: 'hong' },
          { id: 'p1', folder: 'public', name: '사내 규정집_2026.pdf', type: 'pdf', ver: 3, date: '2026-07-01', size: '2.2MB', perm: '읽기', owner: 'lim', locked: true },
          { id: 'p2', folder: 'public', name: '보고서 표준 양식.hwp', type: 'hwp', ver: 2, date: '2026-05-12', size: '44KB', perm: '읽기', owner: 'lim', locked: true },
          { id: 't1', folder: 'tft', name: '인증제도 개편 TFT 회의록.hwp', type: 'hwp', ver: 4, date: '2026-12-03', size: '81KB', perm: '읽기·쓰기', owner: 'song' },
          { id: 'u1', folder: 'cert-audit', name: '2026 하반기 심사 결과 보고서.pdf', type: 'pdf', ver: 2, date: '2026-12-01', size: '2.6MB', perm: '읽기', owner: 'hong' },
          { id: 'e1', folder: 'edu', name: '2027 교육과정 편성안.hwp', type: 'hwp', ver: 1, date: '2026-11-30', size: '92KB', perm: '목록', owner: 'oh' },
          { id: 'g1', folder: 'plan', name: '2027 예산 편성 지침.hwp', type: 'hwp', ver: 1, date: '2026-12-02', size: '66KB', perm: '읽기', owner: 'kwon' }
        ],
        trash: [
          { id: 'x1', folder: 'mgmt', name: '이전 예산안_초안.hwp', type: 'hwp', ver: 1, date: '2026-11-18', size: '1.0MB', perm: '읽기·쓰기', owner: 'kim', deleted: '2026-12-01' },
          { id: 'x2', folder: 'my', name: '메모_임시.txt', type: 'txt', ver: 1, date: '2026-11-11', size: '2KB', perm: '소유자', owner: 'kim', deleted: '2026-11-20' }
        ],
        exports: [
          { id: 'EX-2026-031', file: '인증심사원 교육 수료 명단.xlsx', mode: '후결재 · 메일 첨부', to: '가온인정센터(샘플) 담당자', status: '사후 승인 완료', date: '2026-11-24' }
        ],
        versions: {
          f1: [{ v: 3, date: '2026-12-07 16:20', by: '김서연', note: '인건비 항목 조정' }, { v: 2, date: '2026-12-03 10:05', by: '강지우', note: '사업비 반영' }, { v: 1, date: '2026-11-28 09:40', by: '김서연', note: '최초 작성' }],
          f5: [{ v: 4, date: '2026-11-27 18:02', by: '김서연', note: '검토 의견 반영' }, { v: 3, date: '2026-11-25 14:10', by: '조유나', note: '부서 배치 수정' }, { v: 2, date: '2026-11-21 11:30', by: '김서연', note: '초안 보완' }, { v: 1, date: '2026-11-19 09:12', by: '김서연', note: '최초 작성' }]
        },
        acl: {
          mgmt: [{ who: '경영지원팀 (8명)', perm: ['목록', '읽기', '쓰기', '다운로드'], inherit: true, until: '' }, { who: '윤서준 원장', perm: ['목록', '읽기', '다운로드'], inherit: true, until: '' }]
        },
        shareReq: [
          { name: '2027 인증제도 개편 TFT', depts: '경영지원팀 · 인증심사팀 · 교육개발팀', period: '2026-10-01 ~ 2027-03-31', status: '승인' }
        ],
        sync: { pending: 2, last: '12월 8일 08:52' },
        inheritOff: {}
      },
      mail: {
        items: [
          { id: 'm1', box: 'inbox', from: '가온인정센터(샘플)', subject: '2027년 인증심사 일정 안내', preview: '첨부 2건 — 2027년 정기 인증심사 일정표와 준비 서류 목록을 보내드립니다.', date: '12월 8일', unread: true, label: '' },
          { id: 'm2', box: 'inbox', from: '윤서준', subject: '연말 업무 보고 일정', preview: '각 팀장님은 12월 19일까지 올해 실적 보고서를 제출해 주세요.', date: '12월 8일', unread: true, label: 'work' },
          { id: 'm3', box: 'inbox', from: '오태윤', subject: '1월 보수교육 강사 섭외 결과', preview: '강사 3명 확정되었습니다. 강사료 기안 부탁드립니다.', date: '12월 7일', unread: true, label: 'edu' },
          { id: 'm4', box: 'inbox', from: '임수아', subject: '[총무] 연말 대청소 및 문서 정리의 날', preview: '12월 26일 오후 3시부터 부서별 문서 정리를 진행합니다.', date: '12월 6일', unread: true, label: 'notice' },
          { id: 'm5', box: 'inbox', from: '홍다인', subject: '심사 체크리스트 최신본 공유', preview: '공유 폴더에 v3 올렸습니다. 확인 부탁드립니다.', date: '12월 5일', unread: true, label: 'cert' },
          { id: 'm6', box: 'inbox', from: '교육생 문의', subject: '수료증 재발급 문의', preview: '11월 과정 수료증을 다시 받을 수 있을까요?', date: '12월 4일', unread: false, label: 'ext' },
          { id: 'm7', box: 'inbox', from: '이도현', subject: '교육장 대관 견적 비교', preview: '세 곳 견적 비교표 첨부합니다.', date: '12월 3일', unread: false, label: 'work', star: true },
          { id: 'm8', box: 'inbox', from: '강지우', subject: '11월 법인카드 영수증 제출', preview: '38건 영수증 스캔본을 공유 폴더에 올렸습니다.', date: '12월 2일', unread: false, label: 'work' },
          { id: 'm9', box: 'inbox', from: '협력 교육기관(샘플)', subject: '2027 공동 교육과정 일정 협의', preview: '1월 중 실무 협의 일정을 제안드립니다.', date: '12월 1일', unread: false, label: 'ext' },
          { id: 'm10', box: 'inbox', from: '총무팀', subject: '[공지] 연말연시 휴무 안내', preview: '12월 31일~1월 1일 휴무, 긴급 연락처를 안내드립니다.', date: '11월 30일', unread: false, label: 'notice', star: true },
          { id: 's1', box: 'sent', from: '김서연', to: '경영지원팀', subject: '12월 팀 회의 안건', preview: '이번 주 회의 안건 공유드립니다.', date: '12월 2일', unread: false },
          { id: 's2', box: 'sent', from: '김서연', to: '윤서준', subject: '구매요청 건 보고', preview: '노트북 구매요청 상신했습니다.', date: '12월 3일', unread: false },
          { id: 'd1', box: 'draft', from: '김서연', to: '오태윤', subject: '강사료 기안 관련', preview: '(작성 중)', date: '12월 7일', unread: false },
          { id: 'd2', box: 'draft', from: '김서연', to: '', subject: '연말 감사 인사', preview: '(작성 중)', date: '12월 5일', unread: false },
          { id: 'r1', box: 'scheduled', from: '김서연', to: '경영지원팀', subject: '[예약] 12월 4주차 업무 공지', preview: '12월 22일 08:30 발송 예정', date: '12월 22일', unread: false },
          { id: 'sp1', box: 'spam', from: 'promo@unknown.example', subject: '무료 쿠폰 지급 이벤트!!', preview: '지금 바로 확인하세요', date: '12월 8일', unread: true },
          { id: 'sp2', box: 'spam', from: 'billing@unknown.example', subject: '[긴급] 계정 결제 실패 안내', preview: '첨부 파일을 열어 확인하세요', date: '12월 7일', unread: true },
          { id: 'sp3', box: 'spam', from: '교육 협력기관(샘플)', subject: '교육 협력 제안서 송부', preview: '협력 제안서를 보내드립니다.', date: '12월 6일', unread: true },
          { id: 't1', box: 'trash', from: '광고', subject: '연말 특가 안내', preview: '', date: '12월 1일', unread: false }
        ],
        outOfOffice: false
      },
      chat: {
        rooms: [
          { id: 'r1', name: '경영지원팀 (5명)', img: 'avatar-lee-dohyun', last: '이도현: 지출결의 올렸습니다', time: '09:12',
            msgs: [
              { by: 'kang', t: '09:02', text: '오늘 10시 주간회의 회의실은 소회의실 A입니다.' },
              { by: 'kim', t: '09:04', text: '네, 안건은 연말 예산 집행 점검으로 하겠습니다.' },
              { by: 'han', t: '09:07', text: '집행 현황 파일은 예산 폴더에 최신본 올려 두었어요.' },
              { by: 'lee', t: '09:11', text: '12월 교육장 대관료 지출결의 올렸습니다. 확인 부탁드립니다.' },
              { by: 'lee', t: '09:12', text: '지출결의 올렸습니다', card: { doc: 'AP-2026-0412', title: '지출결의서 · 12월 교육장 대관료', amount: '1,250,000원' } }
            ] },
          { id: 'r2', name: '강지우', img: 'avatar-kang-jiwoo', last: '법인카드 정산 기안했습니다.', time: '어제', msgs: [{ by: 'kang', t: '17:40', text: '법인카드 정산 기안했습니다.' }] },
          { id: 'r3', name: '한예린', img: 'avatar-han-yerin', last: '24일 연차 합의 부탁드려요', time: '어제', msgs: [{ by: 'han', t: '16:12', text: '24일 연차 합의 부탁드려요' }] },
          { id: 'r4', name: '오태윤', img: 'avatar-oh-taeyun', last: '강사 섭외 완료했습니다', time: '12/7', msgs: [{ by: 'oh', t: '15:20', text: '강사 섭외 완료했습니다' }] },
          { id: 'r5', name: '신우진', img: 'avatar-shin-woojin', last: '교육 현장 사진 드라이브에 올렸어요', time: '12/4', msgs: [{ by: 'shin', t: '11:03', text: '교육 현장 사진 드라이브에 올렸어요' }] },
          { id: 'r6', name: '홍다인', img: 'avatar-hong-dain', last: '체크리스트 v3 확인 부탁드립니다', time: '12/5', msgs: [{ by: 'hong', t: '10:40', text: '체크리스트 v3 확인 부탁드립니다' }] },
          { id: 'r7', name: '서지민', img: 'avatar-seo-jimin', last: '중국법인 연말 보고 일정 공유드려요', time: '12/3', msgs: [{ by: 'seo', t: '14:05', text: '중국법인 연말 보고 일정 공유드려요' }] },
          { id: 'r8', name: '최민준', img: 'avatar-choi-minjun', last: '출장비 정산 올렸습니다', time: '12/5', msgs: [{ by: 'choi', t: '09:30', text: '출장비 정산 올렸습니다' }] }
        ]
      },
      board: {
        posts: [
          { id: 1, board: 'notice', corp: '모법인', title: '[필독] 2026년 하반기 보안 점검 안내', file: 'HWP', author: '총무팀', date: '12월 5일', views: 214, pinned: true },
          { id: 2, board: 'notice', corp: '모법인', title: '연말연시 휴무 및 비상연락망 안내', file: 'PDF', author: '총무팀', date: '12월 3일', views: 187 },
          { id: 3, board: 'notice', corp: '모법인', title: '2027년 조직 개편 설명회 개최', file: '', author: '경영기획원', date: '11월 28일', views: 302 },
          { id: 4, board: 'notice', corp: '자회사', title: '새빛에듀서비스 12월 급여 지급일 안내', file: '', author: '새빛에듀서비스 인사팀', date: '12월 2일', views: 66 },
          { id: 5, board: 'notice', corp: '중국법인', title: '中国法人 年终总结会议 通知', file: '', author: '새빛 중국법인', date: '12월 1일', views: 21 },
          { id: 6, board: 'dept', corp: '모법인', title: '경영지원팀 12월 업무 분장', file: 'XLSX', author: '김서연', date: '12월 1일', views: 12 },
          { id: 7, board: 'free', corp: '모법인', title: '사내 동호회 연말 모임 안내', file: '', author: '신우진', date: '12월 4일', views: 58 },
          { id: 8, board: 'biz', corp: '모법인', title: '인증심사원 보수교육 운영 결과', file: 'HWP', author: '교육운영팀', date: '11월 30일', views: 41 },
          { id: 9, board: 'archive', corp: '모법인', title: '보고서 표준 양식 (2026 개정)', file: 'HWP', author: '총무팀', date: '11월 15일', views: 133 }
        ]
      },
      cal: {
        show: { personal: true, dept: true, share: true },
        events: [
          { id: 1, d: 1, t: '10:00', title: '월간 업무 계획 회의', type: 'dept' },
          { id: 2, d: 3, t: '14:00', title: '교육부 공문 회신 마감', type: 'personal' },
          { id: 3, d: 8, t: '10:00', title: '경영지원팀 주간회의', type: 'dept' },
          { id: 4, d: 8, t: '14:00', title: '인증심사 사전점검(화상)', type: 'share', zoom: true },
          { id: 5, d: 10, t: '11:00', title: '예산 집행 점검', type: 'dept' },
          { id: 6, d: 15, t: '09:30', title: '보수교육 개강', type: 'share' },
          { id: 7, d: 19, t: '17:00', title: '연말 실적 보고 제출', type: 'personal' },
          { id: 8, d: 22, t: '15:00', title: '2027 예산 설명회', type: 'share' },
          { id: 9, d: 24, t: '종일', title: '한예린 연차', type: 'dept' },
          { id: 10, d: 26, t: '15:00', title: '문서 정리의 날', type: 'share' }
        ]
      },
      booking: {
        rooms: [
          { id: 'big', name: '대회의실', cap: '20인', busy: [10, 11, 15], mine: [] },
          { id: 'sa', name: '소회의실 A', cap: '8인', busy: [13], mine: [10] },
          { id: 'sb', name: '소회의실 B', cap: '6인', busy: [9, 16, 17], mine: [] },
          { id: 'edu', name: '교육장', cap: '40인', busy: [9, 10, 11, 12, 13, 14, 15, 16, 17], mine: [] },
          { id: 'vc', name: '화상회의실', cap: '6인', busy: [], mine: [14] }
        ],
        equip: [
          { name: '빔프로젝터 #2', status: '대여 가능' }, { name: '노트북 (교육용) 5대', status: '대여 가능' }, { name: '무선 마이크 세트', status: '대여 중' },
          { name: '화상회의 카메라', status: '대여 가능' }, { name: '휴대용 스피커', status: '대여 가능' }, { name: '업무 차량 (12가 3456)', status: '대여 가능' }, { name: '촬영용 카메라', status: '대여 가능' }
        ]
      },
      hr: {
        leaveLeft: 11.5, leaveUsed: 3.5,
        leaves: [
          { type: '연차', from: '2026-10-17', to: '2026-10-17', days: 1, status: '승인' },
          { type: '반차(오후)', from: '2026-09-05', to: '2026-09-05', days: 0.5, status: '승인' },
          { type: '연차', from: '2026-07-28', to: '2026-07-29', days: 2, status: '승인' }
        ],
        certs: [
          { no: 'CT-2026-0871', type: '재직증명서', corp: '새빛인증교육재단', use: '금융기관 제출', date: '2026-11-12' },
          { no: 'CT-2026-0640', type: '원천징수영수증', corp: '새빛인증교육재단', use: '연말정산', date: '2026-09-02' }
        ],
        requests: { family: [], grant: [{ name: '자기계발 지원금', amt: '300,000원', status: '심사 중', date: '2026-11-29' }], refund: [{ name: '교육비 환급', amt: '120,000원', status: '지급 예정', date: '2026-12-01' }], resort: [] }
      },
      ai: {
        threads: [
          { id: 1, q: '출장비 정산 기한은?' }, { id: 2, q: '법인카드 사용 한도' }, { id: 3, q: '보안 USB 반출 절차' }
        ],
        current: []
      },
      work: {
        reports: [
          { id: 1, who: 'kim', title: '경영지원팀 12월 2주차 보고', col: 'draft', date: '12월 12일', body: '예산 집행 점검, 교육장 대관 계약', img: null },
          { id: 2, who: 'oh', title: '교육 과정 운영', col: 'doing', date: '12월 12일', body: '보수교육 강사 섭외 완료, 교재 인쇄 발주', img: 'weekly-training' },
          { id: 3, who: 'hong', title: '인증심사 준비', col: 'doing', date: '12월 12일', body: '2027 정기심사 체크리스트 v3 공유', img: 'weekly-audit' },
          { id: 4, who: 'lim', title: '총무팀 주간 보고', col: 'done', date: '12월 11일', body: '보안 점검 결과 공지, 연말 문서 정리의 날 준비', img: null },
          { id: 5, who: 'song', title: '인증심사팀 주간 보고', col: 'done', date: '12월 11일', body: '부산 현장심사 2건 완료', img: null },
          { id: 6, who: 'ryu', title: '교육개발팀 주간 보고', col: 'draft', date: '12월 12일', body: '2027 교육과정 편성안 검토', img: null }
        ],
        surveys: [
          { id: 1, title: '2026 연말 워크숍 장소 선호', due: '12월 12일', rate: 62, done: false, options: ['강원 평창 연수원', '경기 가평 리조트', '서울 사내 교육장'], votes: [21, 14, 9] },
          { id: 2, title: '사내 메신저 사용 만족도', due: '12월 15일', rate: 48, done: false, options: ['매우 만족', '만족', '보통', '불만족'], votes: [12, 30, 15, 3] },
          { id: 3, title: '보수교육 운영 개선 의견', due: '12월 20일', rate: 31, done: false, options: ['교재 개선', '실습 확대', '온라인 병행'], votes: [8, 12, 10] }
        ]
      },
      meetings: [
        { id: 1, title: '인증심사 사전점검(화상)', when: '12월 8일 14:00', host: '송민재', link: 'zoom.example/j/88213004' , tool: 'Zoom 연동' },
        { id: 2, title: '중국법인 연말 보고', when: '12월 11일 16:00', host: '서지민', link: 'zoom.example/j/88213051', tool: 'Zoom 연동' },
        { id: 3, title: '교육과정 편성 회의', when: '12월 16일 10:00', host: '류지환', link: 'meet.gyeolon.example/edu-1216', tool: '자체 화상회의' }
      ],
      notifications: [
        { id: 1, icon: 'file-certificate', color: 'blue', title: '결재 요청', text: '이도현 · AP-2026-0412 지출결의서', time: '09:12', href: '#/approval/doc/AP-2026-0412', unread: true },
        { id: 2, icon: 'calendar-event', color: 'green', title: '일정 알림', text: '10:00 경영지원팀 주간회의 (소회의실 A)', time: '08:50', href: '#/calendar', unread: true },
        { id: 3, icon: 'file-export', color: 'orange', title: '반출 승인 요청', text: '정하은 · 심사 결과 보고서 반출', time: '어제', href: '#/approval/doc/AP-2026-0405', unread: true },
        { id: 4, icon: 'mail', color: 'azure', title: '새 메일', text: '가온인정센터(샘플) · 2027년 인증심사 일정 안내', time: '어제', href: '#/mail', unread: false }
      ],
      admin: {
        corps: [
          { id: 'parent', name: '새빛인증교육재단', type: '모법인', bizno: '101-82-1XXXX', lang: '한국어', users: 214, depts: 11 },
          { id: 'sub', name: '새빛에듀서비스', type: '자회사', bizno: '220-86-3XXXX', lang: '한국어', users: 41, depts: 4 },
          { id: 'cn', name: '새빛 중국법인', type: '중국법인', bizno: '91310000MAXXXXX', lang: '简体中文', users: 15, depts: 2 }
        ],
        sync: { last: '12월 8일 08:30', result: '입사 0 · 퇴사 0 · 발령 0 반영' },
        hrEvents: [
          { who: '양소희', dept: '총무팀', kind: '퇴사 예정(12월 31일)', heir: '', status: '승계 대기' },
          { who: '남궁별', dept: '교육개발팀', kind: '인사이동 → 교육운영팀(1월 1일)', heir: '자동 권한 변경', status: '예약됨' }
        ],
        users: [
          { name: '김서연', dept: '경영지원팀 팀장', type: '그룹웨어', corp: '새빛인증교육재단', extra: '겸직(새빛에듀서비스)', status: '사용' },
          { name: '이도현', dept: '경영지원팀 대리', type: '그룹웨어', corp: '새빛인증교육재단', extra: '', status: '사용' },
          { name: '윤서준', dept: '인증사업원 원장', type: '그룹웨어', corp: '새빛인증교육재단', extra: '겸직(새빛에듀서비스 이사)', status: '사용' },
          { name: '서지민', dept: '새빛 중국법인 매니저', type: '그룹웨어', corp: '새빛 중국법인', extra: '', status: '사용' },
          { name: '교육생지원1', dept: '교육운영팀 (공용)', type: '메일 전용', corp: '새빛인증교육재단', extra: '', status: '사용' },
          { name: '심사원 김OO', dept: '외부 인증심사원', type: '메일 전용', corp: '새빛인증교육재단', extra: '', status: '사용' },
          { name: '양소희', dept: '총무팀 주임', type: '그룹웨어', corp: '새빛인증교육재단', extra: '', status: '퇴사 예정' },
          { name: '오태윤', dept: '교육운영팀 팀장', type: '그룹웨어', corp: '새빛인증교육재단', extra: '겸직(새빛에듀서비스)', status: '사용' }
        ],
        counts: { all: 270, gw: 120, mailonly: 150, concurrent: 6 },
        devices: [
          { who: '김서연', model: '휴대폰 (iOS)', reg: '2026-03-04', last: '12월 8일 08:41', status: '승인됨' },
          { who: '이도현', model: '휴대폰 (Android)', reg: '2026-05-11', last: '12월 8일 09:10', status: '승인됨' },
          { who: '최민준', model: '태블릿 (Android)', reg: '2026-12-07', last: '12월 7일 18:22', status: '승인 대기' },
          { who: '한예린', model: '휴대폰 (iOS)', reg: '2025-11-20', last: '12월 6일 21:03', status: '분실 신고' }
        ],
        roles: {
          names: ['일반 직원', '보직자', '대외 공문 담당', '메일 전용', '관리자'],
          menus: ['전자결재', '문서관리', '메일', '메신저', '일정', '자원예약', '게시판', '조직도', '인사·급여', 'AI 도우미', '대외 공문', '관리자 화면'],
          m: [[1,1,1,1,1],[1,1,1,0,1],[1,1,1,1,1],[1,1,1,0,1],[1,1,1,0,1],[1,1,1,0,1],[1,1,1,0,1],[1,1,1,1,1],[1,1,1,0,1],[1,1,1,0,1],[0,0,1,0,1],[0,0,0,0,1]]
        },
        policy: {
          quota: { personal: 40, team: 500, division: 100 },
          trashDays: 180,
          exportMode: { pre: true, post: true },
          sites: ['gov.example.kr', 'edu-partner.example'],
          security: { watermark: true, usbBlock: true, capture: true, ransom: true },
          ransomAlert: true,
          ai: { externalTraining: false, region: '국내 리전(가정)', retention: '90일' }
        },
        forms: [
          { name: '지출결의서', erp: 'ERP 전표 연동', on: true, line: '금액별 자동' },
          { name: '법인카드 정산', erp: 'ERP 전표 연동', on: true, line: '원장 결재' },
          { name: '출장비 정산', erp: 'ERP 전표 연동', on: true, line: '금액별 자동' },
          { name: '구매요청서', erp: 'ERP 전표 연동', on: true, line: '금액별 자동' },
          { name: '휴가 신청', erp: 'ERP 연차 연동', on: true, line: '팀장 결재' },
          { name: '반출 신청', erp: '—', on: true, line: '팀장 승인' },
          { name: '대외 공문', erp: '웹한글 기안기', on: true, line: '원장 결재' }
        ],
        rules: [
          { item: '지출결의', cond: '200만 원 이하', line: '팀장 전결' },
          { item: '지출결의', cond: '200만 원 초과 1,000만 원 이하', line: '팀장 → 원장 결재' },
          { item: '지출결의', cond: '1,000만 원 초과', line: '팀장 → 원장 → 대표 결재' },
          { item: '출장비', cond: '100만 원 미만', line: '팀장 전결' },
          { item: '휴가', cond: '전체', line: '팀장 결재 (부재 시 후결)' }
        ],
        integrations: [
          { id: 'voucher', name: '전표 생성 API', uptime: 98.3, bad: { 41: 'y', 58: 'r' } },
          { id: 'org', name: '조직 동기화', uptime: 100, bad: {} },
          { id: 'leave', name: '연차 연동', uptime: 99.6, bad: { 22: 'y' } },
          { id: 'payslip', name: '급여명세 수신', uptime: 97.1, bad: { 12: 'y', 59: 'y' } },
          { id: 'mailsrv', name: '메일 서버', uptime: 99.9, bad: {} },
          { id: 'storage', name: '스토리지', uptime: 100, bad: {} }
        ],
        errors: [
          { id: 'E1', title: '전표 생성 API 시간 초과', ref: 'AP-2026-0398 · 지출결의서', time: '12월 8일 07:58', status: '실패', svc: 'voucher' },
          { id: 'E2', title: '급여명세 수신 지연', ref: '11월분 3명', time: '12월 8일 06:10', status: '실패', svc: 'payslip' }
        ],
        sent: [
          { time: '12월 8일 08:31', what: '조직 동기화', ref: '변경 없음', result: '성공' },
          { time: '12월 8일 07:58', what: '전표 생성', ref: 'AP-2026-0398', result: '실패' },
          { time: '12월 7일 17:20', what: '전표 생성', ref: 'AP-2026-0380', result: '성공' }
        ],
        todaySent: 412,
        logs: {
          access: [
            { t: '12월 8일 09:14:22', lv: '정보', who: '김서연', what: '로그인 (웹, 10.20.3.41)' },
            { t: '12월 8일 09:10:05', lv: '정보', who: '이도현', what: '로그인 (모바일 앱)' },
            { t: '12월 8일 08:57:40', lv: '경고', who: '알 수 없음', what: '로그인 실패 5회 — 계정 잠금 (sohee.yang)' },
            { t: '12월 8일 08:41:12', lv: '정보', who: '박도윤', what: '관리자 화면 접속' }
          ],
          change: [
            { t: '12월 7일 18:20:11', lv: '경고', who: '박도윤', what: '메뉴 권한 변경 — 메일 전용: 게시판 끔' },
            { t: '12월 7일 11:02:43', lv: '정보', who: '박도윤', what: '문서함 정책 — 휴지통 보관 180일' },
            { t: '12월 6일 16:45:09', lv: '정보', who: '시스템', what: '조직 동기화 — 발령 2건 반영' },
            { t: '12월 5일 10:12:30', lv: '정보', who: '박도윤', what: '계정 추가 — 심사원 김OO (메일 전용)' },
            { t: '12월 4일 15:40:02', lv: '경고', who: '박도윤', what: '단말 원격 삭제 — 문재혁 업무용 휴대폰 (분실 신고)' },
            { t: '12월 3일 09:05:47', lv: '정보', who: '박도윤', what: '결재 양식 수정 — 출장비 정산 결재선' }
          ],
          privacy: [
            { t: '12월 8일 09:01:55', lv: '정보', who: '조유나', what: '인사기록 조회 — 대상 2명 (사유: 연말 평가)' },
            { t: '12월 5일 14:22:31', lv: '경고', who: '강지우', what: '주민등록번호 포함 파일 다운로드 — 승인 필요' }
          ],
          doc: [
            { t: '12월 8일 08:55:12', lv: '정보', who: '홍다인', what: '열람 — 인증심사 체크리스트.xlsx', kind: '열람' },
            { t: '12월 7일 17:30:48', lv: '정보', who: '강지우', what: '다운로드 — 법인카드 사용 내역_11월.xlsx', kind: '다운로드' },
            { t: '12월 7일 15:12:03', lv: '경고', who: '김서연', what: '권한 변경 — 경영지원팀 > 계약 (상속 해제)', kind: '권한 변경' },
            { t: '11월 24일 10:20:15', lv: '정보', who: '정하은', what: '반출 — 인증심사원 교육 수료 명단.xlsx (후결재·메일)', kind: '반출' },
            { t: '11월 20일 09:05:44', lv: '오류', who: '이도현', what: '삭제 시도 거부 — 공용 문서함 (권한 없음)', kind: '삭제' }
          ]
        },
        migration: { pct: 72, folders: '18,240 / 25,300', perms: '99.8%', size: '1.73TB / 2.4TB' }
      }
    };
  }

  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 2) return s; } catch (e) { /* 손상 시 새로 */ }
    var d = seed(); try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
    return d;
  }

  var Store = {
    KEY: KEY, IMG: IMG, PEOPLE: PEOPLE, ORG: ORG,
    S: load(),
    save: function () { try { localStorage.setItem(KEY, JSON.stringify(Store.S)); } catch (e) {} },
    reset: function () { localStorage.removeItem(KEY); },
    reload: function () { Store.S = load(); }
  };
  root.Store = Store;
  // 다른 탭(사용자↔관리자)에서 바꾼 값을 다시 읽는다
  root.addEventListener('storage', function (e) { if (e.key === KEY) { Store.reload(); if (root.App) root.App.render(); } });
})(window);
