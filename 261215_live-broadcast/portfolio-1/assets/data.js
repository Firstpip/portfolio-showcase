/* 새김라이브 — 샘플 데이터와 저장소(localStorage 접두사 w160135.). 두 페이지(index·admin)가 같은 저장소를 읽는다. */
(function (root) {
  'use strict';
  var P = 'w160135.';
  var DEMO_NOW = new Date('2026-12-15T14:30:00');   // 데모 시계(plan.md 1절): 실제 시계와 무관
  var LOADED = Date.now();

  var TENANTS = [
    { id: 'haeon', name: '해온평생교육원', kind: '평생교육원', capacity: 1500 },
    { id: 'dodam', name: '도담에너지', kind: '기업 설명회', capacity: 3000 },
    { id: 'saebom', name: '새봄수학학원', kind: '학원', capacity: 300 }
  ];
  var ACCOUNTS = {   // 고객사별 사용자 화면 샘플 계정(강사)
    haeon: { name: '김서연', email: 'seoyeon.kim@haeon.example', img: 'avatar-seoyeon' },
    dodam: { name: '배수현', email: 'suhyun.bae@dodam.example' },
    saebom: { name: '윤태성', email: 'taesung.yun@saebom.example' }
  };
  var HOSTS = {
    haeon: ['김서연', '이도윤', '정하늘', '오민지', '한예린', '문재현'],
    dodam: ['배수현', '노경민'],
    saebom: ['윤태성', '조은비']
  };
  var KEYCH = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  function rkey(seed) {
    var s = seed || Math.floor(Math.random() * 1e9), out = '';
    for (var i = 0; i < 20; i++) { s = (s * 1103515245 + 12345) % 2147483648; out += KEYCH[s % KEYCH.length]; }
    return 'sk_' + out;
  }
  function bc(o) {
    return Object.assign({ desc: '', visibility: 'members', mode: 'auto', record: true, viewers: 0, peak: 0, img: null, avgWatch: 0, dur: 0, createdBy: 'seed' }, o);
  }
  var SEED_BROADCASTS = [
    bc({ id: 'b-1001', tenant: 'haeon', title: '엑셀 실무 3강 · 피벗 테이블', host: '김서연', status: 'live', start: '2026-12-15T14:00', viewers: 186, peak: 203, capacity: 300, img: 'bc-excel', avgWatch: 19, pc: 63, desc: '피벗 테이블로 월별 매출 요약표를 만들고 슬라이서로 거르는 방법을 실습합니다.', streamKey: rkey(1001) }),
    bc({ id: 'b-1002', tenant: 'haeon', title: '2027학년도 신입생 입학설명회', host: '이도윤', status: 'live', start: '2026-12-15T14:10', viewers: 742, peak: 781, capacity: 1500, img: 'bc-admission', visibility: 'public', avgWatch: 12, pc: 47, desc: '모집 학과, 전형 일정, 장학 제도를 안내하고 질문에 답합니다.', streamKey: rkey(1002) }),
    bc({ id: 'b-1006', tenant: 'haeon', title: '엑셀 실무 4강 · 데이터 유효성 검사', host: '김서연', status: 'scheduled', start: '2026-12-22T14:00', capacity: 300, img: 'bc-excel4', desc: '입력 규칙과 드롭다운 목록으로 잘못된 값을 막는 방법을 실습합니다.', streamKey: rkey(1006) }),
    bc({ id: 'b-1003', tenant: 'haeon', title: '파이썬 기초 5강 · 반복문', host: '정하늘', status: 'scheduled', start: '2026-12-17T19:30', capacity: 300, img: 'bc-python', desc: 'for·while 반복문과 range 함수를 예제로 익힙니다.', streamKey: rkey(1003) }),
    bc({ id: 'b-1004', tenant: 'haeon', title: '요양보호사 실기 시험 안내', host: '오민지', status: 'scheduled', start: '2026-12-18T10:00', capacity: 500, img: 'bc-care', desc: '실기 시험 순서와 채점 기준, 준비물을 안내합니다.', streamKey: rkey(1004) }),
    bc({ id: 'b-1005', tenant: 'haeon', title: '수채화 입문 2강 · 번지기', host: '한예린', status: 'scheduled', start: '2026-12-19T14:00', capacity: 200, img: 'bc-watercolor', desc: '젖은 종이 위 번지기 기법으로 하늘과 숲을 그립니다.', streamKey: rkey(1005) }),
    bc({ id: 'b-0998', tenant: 'haeon', title: '개인 세무 기초 특강', host: '문재현', status: 'ended', start: '2026-12-12T10:00', capacity: 300, peak: 263, img: 'bc-tax', visibility: 'public', avgWatch: 48, pc: 58, dur: 6728, desc: '종합소득세 신고 흐름과 공제 항목을 정리합니다.', streamKey: rkey(998) }),
    bc({ id: 'b-0993', tenant: 'haeon', title: '파이썬 기초 4강 · 조건문', host: '정하늘', status: 'ended', start: '2026-12-10T19:30', capacity: 300, peak: 142, img: 'rec-python4', avgWatch: 37, pc: 66, dur: 3912, streamKey: rkey(993) }),
    bc({ id: 'b-0991', tenant: 'haeon', title: '엑셀 실무 2강 · 함수 기초', host: '김서연', status: 'ended', start: '2026-12-08T14:00', capacity: 300, peak: 171, img: 'rec-excel2', avgWatch: 41, pc: 64, dur: 5504, streamKey: rkey(991) }),
    bc({ id: 'b-0986', tenant: 'haeon', title: '학부모 대상 입학설명회 1차', host: '이도윤', status: 'ended', start: '2026-12-05T10:00', capacity: 1500, peak: 612, img: 'rec-parents', visibility: 'public', avgWatch: 29, pc: 44, dur: 3510, streamKey: rkey(986) }),
    bc({ id: 'b-0984', tenant: 'haeon', title: '요양보호사 이론 2강', host: '오민지', status: 'ended', start: '2026-12-04T10:00', capacity: 500, peak: 58, img: 'rec-care-theory', visibility: 'private', avgWatch: 52, pc: 51, dur: 6003, streamKey: rkey(984) }),
    bc({ id: 'b-2001', tenant: 'dodam', title: '2026 하반기 경영 실적 설명회', host: '배수현', status: 'scheduled', start: '2026-12-22T15:00', capacity: 2000, img: 'bc-ir', visibility: 'public', desc: '하반기 실적과 내년 사업 계획을 주주와 투자자에게 설명합니다.', streamKey: rkey(2001) }),
    bc({ id: 'b-2003', tenant: 'dodam', title: '신입사원 직무 교육 오리엔테이션', host: '노경민', status: 'ended', start: '2026-12-15T10:00', capacity: 300, peak: 126, img: 'bc-orientation', avgWatch: 27, pc: 81, dur: 3012, streamKey: rkey(2003) }),
    bc({ id: 'b-2002', tenant: 'dodam', title: '임직원 대상 안전 교육 설명회', host: '노경민', status: 'ended', start: '2026-12-11T14:00', capacity: 1000, peak: 418, img: 'bc-safety', avgWatch: 28, pc: 74, dur: 2794, streamKey: rkey(2002) }),
    bc({ id: 'b-2000', tenant: 'dodam', title: '2026 상반기 경영 실적 설명회', host: '배수현', status: 'ended', start: '2026-08-14T15:00', capacity: 2000, peak: 1386, img: 'bc-ir-h1', visibility: 'public', avgWatch: 36, pc: 69, dur: 4127, streamKey: rkey(2000) }),
    bc({ id: 'b-3001', tenant: 'saebom', title: '고1 수학 · 이차함수 총정리', host: '윤태성', status: 'live', start: '2026-12-15T14:10', viewers: 94, peak: 101, capacity: 200, img: 'bc-math', avgWatch: 13, pc: 55, streamKey: rkey(3001) }),
    bc({ id: 'b-3000', tenant: 'saebom', title: '중2 수학 · 일차함수 그래프', host: '조은비', status: 'ended', start: '2026-12-11T18:00', capacity: 200, peak: 87, img: 'bc-math2', avgWatch: 41, pc: 52, dur: 4860, record: false, streamKey: rkey(3000) })
  ];
  function rec(o) { return Object.assign({ status: 'ready' }, o); }
  var SEED_RECORDINGS = [
    rec({ id: 'r-2041', tenant: 'haeon', bcId: 'b-0998', title: '개인 세무 기초 특강', host: '문재현', date: '2026-12-12', dur: 6728, size: 2.4, views: 1204, visibility: 'public', img: 'bc-tax' }),
    rec({ id: 'r-2040', tenant: 'haeon', bcId: 'b-0991', title: '엑셀 실무 2강 · 함수 기초', host: '김서연', date: '2026-12-08', dur: 5504, size: 1.9, views: 386, visibility: 'members', img: 'rec-excel2' }),
    rec({ id: 'r-2039', tenant: 'haeon', bcId: 'b-0993', title: '파이썬 기초 4강 · 조건문', host: '정하늘', date: '2026-12-10', dur: 3912, size: 1.4, views: 271, visibility: 'members', img: 'rec-python4' }),
    rec({ id: 'r-2038', tenant: 'haeon', bcId: 'b-0986', title: '학부모 대상 입학설명회 1차', host: '이도윤', date: '2026-12-05', dur: 3510, size: 1.2, views: 948, visibility: 'public', img: 'rec-parents' }),
    rec({ id: 'r-2037', tenant: 'haeon', bcId: 'b-0984', title: '요양보호사 이론 2강', host: '오민지', date: '2026-12-04', dur: 6003, size: 2.1, views: 57, visibility: 'private', img: 'rec-care-theory' }),
    rec({ id: 'r-2003', tenant: 'dodam', bcId: 'b-2003', title: '신입사원 직무 교육 오리엔테이션', host: '노경민', date: '2026-12-15', dur: 3012, size: 1.1, views: 64, visibility: 'members', img: 'bc-orientation' }),
    rec({ id: 'r-2002', tenant: 'dodam', bcId: 'b-2002', title: '임직원 대상 안전 교육 설명회', host: '노경민', date: '2026-12-11', dur: 2794, size: 1.0, views: 348, visibility: 'members', img: 'bc-safety' }),
    rec({ id: 'r-2001', tenant: 'dodam', bcId: 'b-2000', title: '2026 상반기 경영 실적 설명회', host: '배수현', date: '2026-08-14', dur: 4127, size: 1.5, views: 2318, visibility: 'public', img: 'bc-ir-h1' })
  ];
  var NAMES = ['박민준', '최유나', '윤서진', '장태오', '임하은', '송지후', '강다인', '조현우', '신예은', '권도현', '황수아', '안지민', '오세훈', '배나연', '서동현', '홍지우', '유하린', '전우진', '남궁현', '문채원', '백승호', '고은별', '심재윤', '노수빈', '하준서', '곽민지', '차은수', '구본석', '진소라', '마재희'];
  function m(t, name, text, extra) { return Object.assign({ t: t, name: name, text: text }, extra || {}); }
  var SEED_CHAT = {
    'b-1002': { notice: '질문은 채팅창에 남겨 주세요. 설명회 끝에 모아서 답변합니다.', messages: [
      m('14:12', '최유나', '안녕하세요, 지방에서 접속했어요. 소리 잘 들립니다.'),
      m('14:13', '박민준', '수시 전형 일정은 언제 나오나요?'),
      m('14:14', '이도윤', '수시 일정은 설명회 중간에 화면으로 보여 드릴게요.', { host: true }),
      m('14:16', '윤서진', '장학금 신청 조건도 설명해 주시나요'),
      m('14:18', '장태오', '기숙사 신청은 합격 후에 하는 건가요?'),
      m('14:21', '임하은', '화면 공유 자료 나중에 받을 수 있나요?'),
      m('14:23', '송지후', '*** 문의는 쪽지 주세요', { masked: true }),
      m('14:25', '강다인', '간호학과 실습 병원은 어디인지 궁금합니다'),
      m('14:27', '조현우', '정시 비율이 작년과 같나요?'),
      m('14:29', '신예은', '오늘 설명회 다시보기도 올라오나요?')
    ] },
    'b-1001': { notice: '실습 파일은 강의 자료실에 올려 두었습니다. 내려받아 함께 따라 하세요.', messages: [
      m('14:02', '권도현', '자료 내려받았습니다!'),
      m('14:05', '황수아', '피벗 테이블 필드 목록이 안 보여요'),
      m('14:06', '김서연', '표 안쪽 아무 칸이나 누르면 오른쪽에 필드 목록이 다시 나옵니다.', { host: true }),
      m('14:11', '안지민', '값 필드를 합계 대신 평균으로 바꾸려면요?'),
      m('14:15', '박민준', '슬라이서 두 개 연결하는 것도 보여 주세요'),
      m('14:22', '최유나', '따라 하니까 잘 됩니다 감사합니다'),
      m('14:27', '윤서진', '월별로 묶는 건 그룹화 메뉴인가요?')
    ] },
    'b-3001': { notice: null, messages: [m('14:12', '이서준', '판서 잘 보여요'), m('14:20', '김하린', '꼭짓점 구하는 식 다시 설명해 주세요')] },
    'b-0998': { notice: '강의 자료는 녹화본 설명란에 있습니다.', messages: [
      m('10:03', '송지후', '안녕하세요'), m('10:15', '강다인', '인적공제 기준 나이가 어떻게 되나요?'), m('10:16', '문재현', '부양가족은 만 20세 이하, 만 60세 이상이 기준입니다.', { host: true }),
      m('10:42', '조현우', '의료비 공제 한도도 알려 주세요'), m('11:05', '신예은', '사업소득 있는 경우 따로 신고하나요'), m('11:31', '권도현', '오늘 정리 감사합니다')
    ] }
  };
  /* 방송별 채팅 기록: 위의 대화 + 주제 질문 + 짧은 반응을 방송 길이 안에 시각순으로 놓는다.
     화면의 건수·가린 건수·CSV 행은 모두 이 기록을 세어 나온다. */
  var TOPIC = {
    'b-1001': ['데이터 범위가 늘어나면 새로 고침만 하면 되나요?', '행 레이블 순서를 바꾸고 싶어요', '빈 셀은 0으로 나오게 할 수 있나요?', '표 서식으로 먼저 바꾸는 게 좋은가요?', '맥용 엑셀도 메뉴 위치가 같나요?', '부분합 줄은 어떻게 없애요?', '원본 시트를 지우면 피벗도 깨지나요?', '천 단위 쉼표는 어디서 넣나요?', '매출 요약표 완성했습니다', '필드 목록 글자가 너무 작게 보여요'],
    'b-1002': ['면접 날짜는 개인별로 안내되나요?', '컴퓨터공학과 모집 인원이 궁금합니다', '교과 성적은 몇 학기까지 반영하나요?', '검정고시 출신도 지원할 수 있나요?', '성적 장학금은 매 학기 새로 신청하나요?', '통학버스 노선도 알려 주세요', '원서 접수는 온라인으로만 하나요?', '학부모도 같이 듣고 있습니다', '자기소개서는 이제 안 내는 건가요?', '등록금 분할 납부 되나요?', '야간 수업 있는 학과도 있나요?', '입학 설명 자료집은 우편으로도 받을 수 있나요?'],
    'b-3001': ['축의 방정식 공식 한 번만 더요', 'a가 음수면 위로 볼록 맞죠?', '3번 문제 답 2 나왔어요', '완전제곱식으로 바꾸는 데서 막혔어요', '최솟값은 꼭짓점 y좌표인가요?', '판서 사진 찍어도 되나요?', '저는 -1 나왔는데 부호가 틀렸나 봐요', 'x절편 구할 때 인수분해부터 하나요?'],
    'b-0998': ['월세 세액공제 조건이 궁금합니다', '프리랜서 3.3% 뗀 것도 신고 대상인가요?', '부모님 병원비를 제가 냈으면 공제되나요?', '중도 퇴사하면 연말정산은 어디서 해요?', '기부금 영수증은 어디서 내려받나요?', '홈택스 화면으로 보여 주셔서 이해가 잘 돼요', '체크카드가 공제율이 더 높은 거 맞죠?', '경비율은 업종마다 다른가요?', '신고 기한 넘기면 가산세가 얼마나 붙나요?', '안경 구입비도 의료비에 들어가나요?', '자녀 학원비는 공제가 안 되나요?', '강의 자료 3쪽 표가 제일 도움 됐어요'],
    'b-0993': ['elif는 여러 개 써도 되나요?', '들여쓰기 오류가 나요', '콜론을 빼먹었네요, 해결했습니다', 'and랑 or 같이 쓰면 순서가 어떻게 되나요?', 'input으로 받은 값이 문자라서 비교가 안 돼요', 'int로 감싸니까 됩니다', '같다는 등호 두 개 맞죠?', '과제 2번 힌트 조금만 주세요', '조건식 안에 조건식 넣어도 되나요?'],
    'b-0991': ['절대 참조는 F4 누르는 거 맞나요?', 'IF 안에 IF 넣을 때 괄호가 헷갈려요', 'SUMIF 범위가 자꾸 밀려요', '달러 표시 넣으니까 해결됐어요', 'VLOOKUP이 #N/A로 나와요', '찾는 값이 첫 열에 있어야 하는 거군요', 'COUNTA랑 COUNT 차이가 뭔가요?', '평균에서 빈칸은 빼고 계산되나요?', '회사 파일에 바로 써 봤어요', '오류일 때 빈칸으로 보이게 하려면요?'],
    'b-0986': ['2차 설명회는 언제 하나요?', '내신 반영 비율 표 다시 보여 주세요', '아이가 예체능인데 전형이 다른가요?', '맞벌이라 저녁 시간 상담도 있으면 좋겠어요', '수능 최저 기준이 있는 학과가 어디죠?', '기숙사는 신입생 우선인가요?', '농어촌 전형 서류가 궁금합니다', '형제가 같이 다니면 장학금이 있나요?', '캠퍼스 방문은 주말에도 되나요?', '지역인재 전형 거주 기간 조건은요?', '편의 시설도 사진으로 보니 좋네요', '상담 전화번호 남겨 주세요'],
    'b-0984': ['욕창 예방 체위 변경은 몇 시간마다인가요?', '치매 어르신 대응 부분 다시 듣고 싶어요', '이론 시험은 몇 문제인가요?', '교재 몇 쪽인지 알려 주세요', '낙상 예방이 자주 나온다고 하셨죠?', '활력 징후 정상 범위 적어 두었습니다'],
    'b-2003': ['사번은 언제 나오나요?', '복리후생 포인트는 다음 달부터인가요?', '보안 교육은 따로 듣는 건가요?', '부서 배치표 다시 볼 수 있을까요?', '재택 근무 신청은 수습 기간에도 되나요?', '메신저 초대 아직 못 받았습니다', '명함 신청 방법 확인했습니다'],
    'b-2002': ['보호구 교체 주기가 바뀐 건가요?', '3공장은 대피 경로가 다르지 않나요?', '소화기 점검표는 어디에 올리나요?', '협력사 직원도 같은 교육을 받나요?', '아차 사고 신고는 앱으로 하면 되나요?', '밀폐 공간 작업 전 측정 순서 다시 부탁드립니다', '지게차 구역 표시가 잘 안 보입니다', '이수 확인은 자동으로 되나요?'],
    'b-2000': ['하반기 배당 계획이 있나요?', '신재생 부문 이익률이 낮아진 이유가 궁금합니다', '설비 투자 규모는 작년과 비슷한가요?', '환율 영향은 어느 정도 반영된 수치인가요?', '해외 수주 잔고를 공개할 수 있나요?', '자사주 매입 계획 질문드립니다', '원재료 가격 상승분은 판매가에 반영했나요?', '2분기 일회성 비용이 무엇인가요?', '발표 자료는 홈페이지에 올라오나요?', '부채 비율 목표가 있는지요?'],
    'b-3000': ['기울기는 y 증가량 나누기 x 증가량 맞죠?', 'y절편이 음수면 아래에서 시작하나요?', '평행하면 기울기가 같은 거네요', '5번 문제 그래프가 안 그려져요', '두 점만 찍으면 되는 거였네요', '오늘 숙제 12쪽까지인가요?', '기울기가 0이면 가로선이에요?']
  };
  var HI = ['안녕하세요', '안녕하세요, 처음 들어요', '소리 잘 들립니다', '화면 잘 나와요', '방금 들어왔어요', '출석합니다', '저도 왔어요', '소리가 조금 작아요', '이제 잘 들려요', '휴대폰으로 보고 있어요', '시작했나요?', '반갑습니다'];
  var MID = ['네', '아하', '이해했어요', '저도 같은 질문이요', '조금만 천천히 부탁드려요', '방금 부분 다시 설명해 주세요', '오 그렇군요', '글자가 조금 더 컸으면 좋겠어요', '지금 잘 보여요', '저만 잠깐 끊겼나요?', '새로 고침하니까 괜찮아요', '메모했습니다', '설명이 쉬워요', '필기 중입니다', '네네', '맞아요', '감사합니다!', '앗 놓쳤어요', '다시보기로 한 번 더 볼게요', 'ㅎㅎ', '저는 잘 들립니다', '궁금했던 내용이에요', '답변 감사합니다', '화면 전환이 빨라요'];
  var BYE = ['오늘도 감사합니다', '수고하셨습니다', '잘 들었습니다', '많이 배웠어요', '다음 시간에 봬요', '도움이 많이 됐습니다', '다시보기 기다릴게요', '고생하셨어요', '좋은 하루 보내세요', '유익했어요'];
  var SPAM = ['*** 문의는 쪽지 주세요', '*** 사이트 링크 보냅니다', '무료 *** 받아 가세요', '*** 참여하면 선물 드려요'];
  // [전체 건수, 가린 건수]
  var CHAT_SIZE = { 'b-1002': [57, 1], 'b-1001': [43, 0], 'b-3001': [31, 0], 'b-0998': [58, 3], 'b-0993': [37, 0], 'b-0991': [46, 1], 'b-0986': [61, 4], 'b-0984': [23, 0], 'b-2003': [29, 0], 'b-2002': [38, 1], 'b-2000': [52, 2], 'b-3000': [34, 0] };
  function rnd(seed) { var s = 7; for (var i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) % 233280; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function pick(list, n, r) { var a = list.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(r() * a.length), 1)[0]); return out; }
  function seedSecs(b) { return b.status === 'live' ? (DEMO_NOW - new Date(b.start)) / 1000 : b.dur; }
  SEED_BROADCASTS.forEach(function (b) {
    var size = CHAT_SIZE[b.id]; if (!size) return;
    var base = new Date(b.start), secs = seedSecs(b), live = b.status === 'live', r = rnd('chat' + b.id);
    var c = SEED_CHAT[b.id] || (SEED_CHAT[b.id] = { notice: null, messages: [] });
    c.messages.forEach(function (x) { var hm = x.t.split(':'), d = new Date(base); d.setHours(+hm[0], +hm[1], 0, 0); x.off = Math.max(0, (d - base) / 1000) + Math.floor(r() * 50); });
    function put(text, from, to, masked) {
      var off = Math.round(secs * (from + (to - from) * r())), d = new Date(base.getTime() + off * 1000);
      c.messages.push({ t: (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes(), name: NAMES[Math.floor(r() * NAMES.length)], text: text, off: off, masked: !!masked });
    }
    var had = c.messages.filter(function (x) { return x.masked; }).length;
    pick(SPAM, size[1] - had, r).forEach(function (x) { put(x, .2, .85, true); });
    (TOPIC[b.id] || []).forEach(function (x) { put(x, .15, live ? .93 : .88); });
    var left = size[0] - c.messages.length, hi = Math.min(HI.length, Math.round(left * .3)), bye = live ? 0 : Math.min(BYE.length, Math.round(left * .25));
    pick(HI, hi, r).forEach(function (x) { put(x, .01, .12); });
    pick(BYE, bye, r).forEach(function (x) { put(x, .95, .995); });
    pick(MID, left - hi - bye, r).forEach(function (x) { put(x, .12, live ? .95 : .93); });
    c.messages.sort(function (x, y) { return x.off - y.off; });
  });
  var INCOMING = {
    'b-1002': ['기숙사 비용은 학기당 얼마인가요?', '전과 제도도 있나요?', '설명 잘 들었습니다', '면접은 대면으로 보나요?', '교환학생 프로그램 궁금해요', '모바일에서도 잘 보여요', '자료 화면이 잘 보입니다', '편입 모집도 하나요?'],
    'b-1001': ['슬라이서 연결 방법 다시 한 번 부탁드려요', '피벗 차트도 만들 수 있나요?', '새로 고침 버튼은 어디 있나요', '오늘 실습 파일 2번 시트 맞나요?', '잘 따라가고 있어요'],
    'b-3001': ['판별식이 음수면요?', '오늘 숙제는 몇 쪽까지인가요?'],
    _default: ['소리 잘 들려요', '화면 잘 보입니다', '안녕하세요', '오늘 자료는 어디에서 받나요?', '질문은 지금 해도 되나요?', '감사합니다']
  };
  var DEFAULTS = {
    broadcasts: SEED_BROADCASTS,
    recordings: SEED_RECORDINGS,
    chatRules: { banned: ['광고', '도박', '바보'] },
    viewerPrefs: { mode: 'auto' },
    embedPrefs: { bc: 'b-1002', size: 'responsive', chat: true, autoplay: false, tab: 'iframe' },
    tenant: 'haeon',
    session: { user: true, admin: true },
    settings: {
      haeon: { name: '해온평생교육원', bio: '직장인과 지역 주민을 위한 실무·자격증 강의를 저녁과 주말에 생중계합니다.', visibility: 'members', capacity: 300, hlsAt: 500, chatWho: 'members', banned: '광고, 도박, 바보', autoRecord: true, recVisibility: 'members' },
      dodam: { name: '도담에너지', bio: '분기별 경영 실적 설명회를 생중계합니다.', visibility: 'public', capacity: 2000, hlsAt: 500, chatWho: 'all', banned: '광고, 도박', autoRecord: true, recVisibility: 'public' },
      saebom: { name: '새봄수학학원', bio: '중·고등 수학 정규 수업과 보충 수업을 생중계합니다.', visibility: 'members', capacity: 200, hlsAt: 500, chatWho: 'members', banned: '광고, 바보', autoRecord: true, recVisibility: 'members' }
    },
    apiKey: 'ak_live_7GmQ2xRt9LpV4cWz8NbK',
    studio: { bc: 'b-1006', camDev: 'builtin', cam: true, mic: true, screen: false, tab: 'browser', obsChecks: 0 }
  };
  var VER = 2;
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  var Store = {
    get: function (k) {
      try { var raw = localStorage.getItem(P + k); if (raw != null) return JSON.parse(raw); } catch (e) { /* 저장소 사용 불가 시 기본값 */ }
      if (k.indexOf('chat.') === 0) { var id = k.slice(5); return clone(SEED_CHAT[id] || { notice: null, messages: [] }); }
      return DEFAULTS[k] !== undefined ? clone(DEFAULTS[k]) : null;
    },
    set: function (k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { /* 무시 */ } },
    clearAll: function () {
      try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(P) === 0) localStorage.removeItem(k); }); } catch (e) { /* 무시 */ }
    }
  };

  if (localStorageVer() !== VER) { Store.clearAll(); Store.set('ver', VER); }   // 예전 형식으로 저장된 값은 처음 상태로
  function localStorageVer() { return Store.get('ver'); }

  /* ---------- 형식(한 형식만 — plan.md T14) ---------- */
  var DOW = '일월화수목금토';
  function parse(s) { return new Date(s.length <= 10 ? s + 'T00:00' : s); }
  function date(s) { var d = parse(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DOW[d.getDay()] + ')'; }
  function time(s) { var d = parse(s); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function dt(s) { return date(s) + ' ' + time(s); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function num(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function dur(sec) { sec = Math.max(0, Math.round(sec)); var h = Math.floor(sec / 3600), mi = Math.floor(sec % 3600 / 60), s = sec % 60; return (h ? h + ':' + pad(mi) : mi) + ':' + pad(s); }
  function clock(sec) { sec = Math.max(0, Math.floor(sec)); return pad(Math.floor(sec / 3600)) + ':' + pad(Math.floor(sec % 3600 / 60)) + ':' + pad(sec % 60); }
  function mins(m) { m = Math.round(m); if (m < 60) return m + '분'; var h = Math.floor(m / 60), r = m % 60; return num(h) + '시간' + (r ? ' ' + r + '분' : ''); }
  function now() { return new Date(DEMO_NOW.getTime() + (Date.now() - LOADED)); }
  function nowLocal() { var d = now(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function nowISO() { var d = now(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + nowLocal(); }
  function elapsed(b) {
    if (b.startedReal) return (Date.now() - b.startedReal) / 1000;
    return (DEMO_NOW - parse(b.start)) / 1000 + (Date.now() - LOADED) / 1000;
  }
  var VIS = { public: '전체 공개', members: '회원 공개', private: '비공개' };
  var VIS_CLS = { public: 'b-lime', members: 'b-zinc', private: 'b-zinc' };
  var MODE = { auto: '자동', low: '저지연', hls: '안정(HLS)' };
  var MODE_DELAY = { auto: '지연 약 2초', low: '지연 약 1초', hls: '지연 약 8초' };
  var STATUS = { live: '방송 중', scheduled: '예정', ended: '종료' };
  function mask(text, banned) {
    var hit = false;
    (banned || []).forEach(function (w) {
      if (!w) return;
      var esc = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      var re = new RegExp(esc, 'g');
      if (re.test(text)) { hit = true; text = text.replace(new RegExp(esc, 'g'), '***'); }
    });
    return { text: text, masked: hit };
  }

  /* ---------- 집계: 대시보드·통계·방송 상세·녹화본이 모두 이 함수의 값을 쓴다 ---------- */
  var TODAY = iso(DEMO_NOW), NOW_HM = time('2026-12-15T14:30');
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return iso(d); }
  /* 방송 하나: 10분 간격 동시 시청자(pts), 최고, 누적 시청자(joined), 평균 시청 시간(분), 총 시청 시간 = 누적 × 평균 */
  function session(b) {
    if (!b || b.status === 'scheduled') return null;
    var peak = Math.max(b.peak || 0, b.viewers || 0), live = b.status === 'live';
    var secs = b.startedReal ? (live ? elapsed(b) : b.dur) : live ? (DEMO_NOW - parse(b.start)) / 1000 : b.dur;
    var m = Math.max(1, secs / 60), pts = [], avg, joined;
    if (b.startedReal) {          // 시연 중 시작한 방송은 '지금' 한 칸에 모은다
      pts.push({ at: NOW_HM, v: peak });
      avg = peak ? Math.max(1, Math.round(m * 0.6)) : 0; joined = peak;
    } else {
      var n = Math.floor(m / 10), r = rnd('pts' + b.id), raw = [], top = 0, i, last = live ? b.viewers : b.lastViewers;
      for (i = 0; i <= n; i++) { var x = n ? i / n : 1; raw.push((x < .4 ? .5 + 1.2 * x : x < .75 ? .98 : .98 - (x - .75) * 1.1) * (.95 + r() * .06)); }
      if (last != null && n > 0) raw[n] = 0;
      raw.forEach(function (v, k) { if (v > raw[top]) top = k; });
      raw.forEach(function (v, k) {
        var d = new Date(parse(b.start).getTime() + k * 600000);
        pts.push({ at: pad(d.getHours()) + ':' + pad(d.getMinutes()), v: last != null && k === n ? last : k === top ? b.peak : Math.round(b.peak * v / raw[top]) });
      });
      var area = 0; for (i = 0; i < pts.length; i++) area += (i < pts.length - 1 ? (pts[i].v + pts[i + 1].v) / 2 * 10 : pts[i].v * (m - n * 10));
      avg = b.avgWatch; joined = avg ? Math.max(peak, Math.round(area / avg)) : 0;
    }
    return { peak: peak, pts: pts, avg: avg, joined: joined, watch: joined * avg, len: m };
  }
  /* 녹화본 조회 수를 공개 뒤 날짜별로 나눈다(합 = 조회 수). 최근 공개일수록 앞쪽에 몰린다 */
  function viewsByDay(r) {
    var days = Math.round((parse(TODAY) - parse(r.date)) / 864e5) + 1, w = [], sum = 0, acc = 0, used = 0, out = {};
    for (var i = 0; i < days; i++) { var v = 1 / (i + 2) + .02; w.push(v); sum += v; }
    for (i = 0; i < days; i++) { acc += w[i]; var upto = Math.round((r.views || 0) * acc / sum); out[addDays(r.date, i)] = upto - used; used = upto; }
    return out;
  }
  var DAYS = { today: 1, week: 7, month: 30 };
  function summary(tid, period, bcId, back) {
    var n = DAYS[period], end = addDays(TODAY, -n * (back || 0)), start = addDays(end, 1 - n);
    var inR = function (s) { var d = s.slice(0, 10); return d >= start && d <= end; };
    var list = Store.get('broadcasts').filter(function (b) { return b.tenant === tid && b.status !== 'scheduled' && inR(b.start) && (!bcId || bcId === 'all' || b.id === bcId); })
      .sort(function (a, b) { return a.start < b.start ? 1 : -1; });
    var rows = list.map(function (b) { var s = session(b), c = chatStat(b.id); return { b: b, s: s, chat: c.count }; });
    var joined = 0, watch = 0, pc = 0, hls = 0, dist = [0, 0, 0, 0], at = settings(tid).hlsAt, bars = [], i;
    rows.forEach(function (x) {
      var s = x.s, k = Math.max(.05, s.len / (s.avg || 1) - 1), stay = function (t) { return t >= s.len ? 0 : Math.pow(1 - t / s.len, k); };
      joined += s.joined; watch += s.watch; pc += s.joined * (x.b.pc || 57) / 100;
      hls += s.joined * (x.b.mode === 'hls' ? 1 : x.b.mode === 'auto' && s.peak > at ? (s.peak - at) / s.peak : 0);
      [1 - stay(10), stay(10) - stay(30), stay(30) - stay(60), stay(60)].forEach(function (v, j) { dist[j] += v * s.joined; });
    });
    if (period === 'today') {
      var first = rows.reduce(function (a, x) { return x.s.pts[0].at < a ? x.s.pts[0].at : a; }, NOW_HM);
      for (i = Math.max(0, Number(first.slice(0, 2)) - 1) * 60; i <= 14 * 60 + 30; i += 10) bars.push({ x: pad(Math.floor(i / 60)) + ':' + pad(i % 60), v: 0 });
      rows.forEach(function (x) { x.s.pts.forEach(function (p) { bars.forEach(function (q) { if (q.x === p.at) q.v = Math.max(q.v, p.v); }); }); });
    } else {
      for (i = 0; i < n; i++) { var d = addDays(start, i); bars.push({ x: date(d), v: rows.reduce(function (a, x) { return x.b.start.slice(0, 10) === d ? Math.max(a, x.s.peak) : a; }, 0) }); }
    }
    var views = Store.get('recordings').filter(function (r) { return r.tenant === tid; }).reduce(function (a, r) { var v = viewsByDay(r); return a + Object.keys(v).reduce(function (q, k) { return q + (inR(k) ? v[k] : 0); }, 0); }, 0);
    return { start: start, end: end, rows: rows, count: rows.length, joined: joined, watch: watch, avg: joined ? watch / joined : 0, views: views, bars: bars,
      peak: bars.reduce(function (a, q) { return Math.max(a, q.v); }, 0), dist: percents(dist), pc: joined ? Math.round(pc / joined * 100) : 0, hls: joined ? Math.round(hls / joined * 100) : 0 };
  }
  function percents(a) {        // 합이 100이 되게 큰 나머지부터 올림
    var sum = a.reduce(function (x, y) { return x + y; }, 0); if (!sum) return a.map(function () { return 0; });
    var f = a.map(function (v, i) { var p = v / sum * 100; return { i: i, n: Math.floor(p), r: p - Math.floor(p) }; });
    var left = 100 - f.reduce(function (x, y) { return x + y.n; }, 0);
    f.slice().sort(function (x, y) { return y.r - x.r; }).slice(0, left).forEach(function (x) { x.n++; });
    return f.map(function (x) { return x.n; });
  }
  function chatStat(id) { var ms = Store.get('chat.' + id).messages; return { count: ms.length, masked: ms.filter(function (x) { return x.masked; }).length }; }

  /* ---------- 고객사 설정 ---------- */
  function settings(tid) { return Store.get('settings')[tid] || DEFAULTS.settings[tid] || DEFAULTS.settings.haeon; }
  function modeText(b) { return b.mode === 'auto' ? '자동 · 동시 시청 ' + num(settings(b.tenant).hlsAt) + '명을 넘으면 안정(HLS) 방식을 함께 엽니다' : MODE[b.mode] + '만 사용'; }
  function banned(tid) { var r = Store.get('chatRules'); return (tid && tid !== 'haeon' ? (r[tid] || DEFAULTS.settings[tid].banned.split(', ')) : r.banned); }
  function setBanned(tid, list) { var r = Store.get('chatRules'); r[tid === 'haeon' ? 'banned' : tid] = list; Store.set('chatRules', r); }

  root.Demo = {
    P: P, DEMO_NOW: DEMO_NOW, TENANTS: TENANTS, HOSTS: HOSTS, ACCOUNTS: ACCOUNTS, NAMES: NAMES, INCOMING: INCOMING, Store: Store, rkey: rkey,
    fmt: { date: date, time: time, dt: dt, num: num, dur: dur, clock: clock, mins: mins, pad: pad },
    now: now, nowLocal: nowLocal, nowISO: nowISO, TODAY: TODAY,
    session: session, summary: summary, chatStat: chatStat, settings: settings, modeText: modeText, elapsed: elapsed, mask: mask, parse: parse,
    VIS: VIS, VIS_CLS: VIS_CLS, MODE: MODE, MODE_DELAY: MODE_DELAY, STATUS: STATUS,
    img: function (name) { return 'assets/img/' + name + '.webp'; },
    tenant: function (id) { var t = TENANTS.filter(function (x) { return x.id === id; })[0] || TENANTS[0]; return Object.assign({}, t, { name: settings(t.id).name }); },
    broadcasts: function () { return Store.get('broadcasts'); },
    saveBroadcasts: function (list) { Store.set('broadcasts', list); },
    bc: function (id) { return Store.get('broadcasts').filter(function (b) { return b.id === id; })[0] || null; },
    updateBc: function (id, patch) {
      var list = Store.get('broadcasts'), b = null;
      list.forEach(function (x) { if (x.id === id) { Object.assign(x, patch); b = x; } });
      Store.set('broadcasts', list); return b;
    },
    recordings: function () { return Store.get('recordings'); },
    saveRecordings: function (list) { Store.set('recordings', list); },
    rec: function (id) { return Store.get('recordings').filter(function (r) { return r.id === id; })[0] || null; },
    updateRec: function (id, patch) {
      var list = Store.get('recordings'), r = null;
      list.forEach(function (x) { if (x.id === id) { Object.assign(x, patch); r = x; } });
      Store.set('recordings', list); return r;
    },
    chat: function (id) { return Store.get('chat.' + id); },
    saveChat: function (id, c) { Store.set('chat.' + id, c); },
    banned: banned, setBanned: setBanned
  };
})(window);
