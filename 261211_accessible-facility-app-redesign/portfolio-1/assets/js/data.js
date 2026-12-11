/* 모두의 길잡이 — 샘플 데이터(가상 지역 가온시 나래구, 가상 기관). 실제 기관·인물 아님. */
(function (root) {
  'use strict';

  /* 이미지 경로는 여기 한곳에서만 정한다.
     gen_images.js(assets-plan.md)로 만든 webp 사진을 쓴다. */
  var IMG_EXT = 'webp';
  var IMG_DIR = 'assets/img/';
  function img(name) { return IMG_DIR + name + '.' + IMG_EXT; }
  /* 표시할 때만 잘라 보여 줄 사진(파일은 그대로). w·h = 원본 픽셀, box = 보여도 되는 구역(비율 0~1: x0,x1,y0,y1),
     fx·fy = 가운데로 둘 지점. 승강기 두 장은 바깥 거리 배경이 보이지 않도록 안쪽만 보이게 한다. */
  var CROP = {
    'b01-elevator': { w: 1280, h: 1024, box: [0.335, 0.665, 0.15, 0.90], fx: 0.5, fy: 0.56 },
    'b01-elevator-panel': { w: 1024, h: 768, box: [0.335, 0.68, 0, 1], fx: 0.505, fy: 0.5 },
    'b01-grabbar': { w: 1024, h: 768, box: [0, 0.55, 0, 1], fx: 0.36, fy: 0.42 }
  };

  /* 편의시설 종류(픽토그램 키 = icons.js 이름) */
  var FAC = {
    path: { name: '주출입구 접근로', short: '접근로', icon: 'path', space: 'entrance' },
    step: { name: '주출입구 높이차', short: '높이차', icon: 'step', space: 'entrance' },
    door: { name: '출입문', short: '출입문', icon: 'door', space: 'entrance' },
    elevator: { name: '승강기', short: '승강기', icon: 'elevator', space: 'elevator' },
    toilet: { name: '장애인 화장실', short: '화장실', icon: 'toilet', space: 'toilet' },
    parking: { name: '장애인 전용 주차구역', short: '주차구역', icon: 'parking', space: 'parking' },
    braille: { name: '점자블록', short: '점자블록', icon: 'braille', space: 'entrance' },
    seat: { name: '관람석·열람석', short: '관람석', icon: 'seat', space: 'hall' },
    guide: { name: '안내 설비', short: '안내 설비', icon: 'guide', space: 'desk' },
    entrance: { name: '주출입구', short: '주출입구', icon: 'entrance', space: 'entrance' }
  };
  var FAC_ORDER = ['path', 'step', 'door', 'elevator', 'toilet', 'parking', 'braille', 'seat'];
  /* 상세 첫 화면 핵심 픽토그램 6개 */
  var HIGHLIGHT = ['entrance', 'elevator', 'toilet', 'parking', 'braille', 'guide'];

  var SPACE = {
    entrance: '주출입구', elevator: '승강기', toilet: '장애인 화장실', parking: '주차구역', desk: '안내데스크', hall: '열람실·관람석', exterior: '건물 외관'
  };

  var STATUS = { fit: '적합', unfit: '부적합', na: '비해당' };
  var LEVEL = { easy: '이용 쉬움', some: '일부 불편', hard: '이용 어려움' };
  var LEVEL_SHORT = { easy: '쉬움', some: '일부 불편', hard: '어려움' };

  /* 건물 6곳. x,y = 지도 그림(900×1000) 좌표 */
  var PLACES = [
    {
      id: 'b01', name: '나래구 통합민원센터', type: 'public', typeName: '공공기관', addr: '나래구 중앙로 120', dist: 350,
      level: 'some', x: 450, y: 410, biz: 0, surveyed: '2026.11.20',
      hours: '평일 09:00~18:00 · 토·일·공휴일 휴무', phone: '031-555-0120',
      desc: '본관 1층에 민원 창구와 로비 안내데스크가 있습니다. 안내데스크는 높은 카운터(약 1.0m)라 휠체어 이용자는 민원 창구를 이용하면 됩니다. 주출입구는 경사로와 자동문으로 들어갑니다. 별관 2~4층 상담실은 별관 승강기를 이용해야 하며, 승강기 안이 좁아 대형 전동휠체어는 본관 연결 통로(2층)를 이용하는 편이 낫습니다. 주차장 정문 쪽에 장애인 전용 주차구역 2면이 있습니다.',
      status: { path: 'fit', step: 'fit', door: 'fit', elevator: 'unfit', toilet: 'fit', parking: 'fit', braille: 'unfit', seat: 'na', guide: 'fit', entrance: 'fit' },
      detail: {
        path: { measure: '유효폭 1.8m · 기울기 1/18', rule: '유효폭 1.2m 이상, 기울기 1/12 이하', note: '정문 보도에서 경사로까지 단차 없이 이어짐', photo: 'b01-ramp' },
        step: { measure: '높이차 없음(경사로 설치)', rule: '높이차 2cm 이하 또는 경사로', note: '계단 옆 경사로 길이 9m, 양쪽 손잡이', photo: 'b01-ramp' },
        door: { measure: '유효폭 90cm · 자동문', rule: '유효폭 80cm 이상', note: '문턱 없음, 열림 버튼 높이 0.9m', photo: 'b01-door' },
        elevator: { measure: '별관 승강기 내부 깊이 1.2m', rule: '내부 깊이 1.35m 이상', note: '본관 승강기(깊이 1.4m)는 적합. 별관만 기준 미달', photo: 'b01-elevator' },
        toilet: { measure: '본관 1층 남녀 구분 · 손잡이 양쪽', rule: '대변기 양옆 손잡이, 회전 공간 1.4m', note: '비상 호출 장치 작동 확인', photo: 'b01-grabbar' },
        parking: { measure: '2면 · 폭 3.3m', rule: '1면 이상, 폭 3.3m 이상', note: '주출입구까지 20m, 높이차 없음', photo: 'b01-parking' },
        braille: { measure: '정문~안내데스크 일부 끊김(약 4m)', rule: '출입구에서 안내데스크까지 연속 설치', note: '로비 바닥 공사 구간에서 끊김', photo: 'b01-door' },
        seat: { measure: '해당 시설 없음', rule: '관람석·열람석이 있는 시설만 해당', note: '', photo: null }
      },
      wings: [
        { name: '본관', floors: '지하 1층~지상 4층', status: { entrance: 'fit', elevator: 'fit', toilet: 'fit', parking: 'fit' } },
        { name: '별관', floors: '지상 1층~4층', status: { entrance: 'fit', elevator: 'unfit', toilet: 'fit', parking: 'na' } }
      ],
      photos: [
        { img: 'b01-exterior', alt: '나래구 통합민원센터 외관과 정문 광장', space: 'exterior' },
        { img: 'b01-ramp', alt: '주출입구 경사로와 양쪽 손잡이', space: 'entrance' },
        { img: 'b01-door', alt: '문턱 없는 주출입구 자동문', space: 'entrance' },
        { img: 'b01-elevator', alt: '본관 승강기 내부', space: 'elevator' },
        { img: 'b01-grabbar', alt: '본관 1층 장애인 화장실 대변기 왼쪽 벽 고정 손잡이(양쪽 중 한쪽)', space: 'toilet' },
        { img: 'b01-parking', alt: '장애인 전용 주차구역 2면', space: 'parking' }
      ],
      tour: [
        { space: 'entrance', status: 'fit', big: 'b01-ramp', small: ['b01-door'], summary: '경사로 유효폭 1.8m · 출입문 유효폭 90cm — 적합', alt: ['주출입구 경사로', '주출입구 자동문'] },
        { space: 'elevator', status: 'unfit', big: 'b01-elevator', small: ['b01-elevator-panel'], summary: '별관 승강기 내부 깊이 1.2m · 기준 1.35m 이상 — 부적합', alt: ['본관 승강기', '승강기 호출 버튼과 점자'] },
        { space: 'toilet', status: 'fit', big: 'b01-grabbar', small: [], summary: '대변기 양옆 손잡이 · 회전 공간 1.5m — 적합', alt: ['대변기 왼쪽 벽 고정 손잡이(양쪽 중 한쪽)'] },
        { space: 'parking', status: 'fit', big: 'b01-parking', small: [], summary: '전용 주차구역 2면 · 폭 3.3m — 적합', alt: ['장애인 전용 주차구역'] },
        { space: 'desk', status: 'unfit', big: 'b01-desk', small: [], summary: '로비 안내데스크 높이 약 1.0m · 낮춘 구간·무릎 공간 없음 — 부적합', alt: ['로비 안내데스크(높이 한 가지)'] }
      ],
      nearby: [
        { icon: 'bus', text: '저상버스 정류장 「통합민원센터」', dist: '80m' },
        { icon: 'subway', text: '나래역 2번 출입구 엘리베이터', dist: '520m' }
      ]
    },
    {
      id: 'b02', name: '나래 공공도서관', type: 'culture', typeName: '문화', addr: '나래구 서림로 41', dist: 600,
      level: 'easy', x: 580, y: 400, biz: 0, surveyed: '2026.10.28',
      hours: '화~일 09:00~22:00 · 월요일 휴관', phone: '031-555-0141',
      desc: '거리와 같은 높이의 자동문으로 바로 들어갈 수 있고, 1층 안내데스크 옆에 낮은 대출 창구가 있습니다. 2층 열람실까지 승강기로 이동할 수 있습니다.',
      status: { path: 'fit', step: 'fit', door: 'fit', elevator: 'fit', toilet: 'fit', parking: 'fit', braille: 'fit', seat: 'fit', guide: 'fit', entrance: 'fit' },
      wings: [{ name: '건물 전체', floors: '지상 1층~2층', status: { entrance: 'fit', elevator: 'fit', toilet: 'fit', parking: 'fit' } }],
      photos: [
        { img: 'b02-exterior', alt: '나래 공공도서관 외관', space: 'exterior' },
        { img: 'b02-entrance', alt: '거리와 같은 높이의 도서관 자동문', space: 'entrance' }
      ],
      nearby: [{ icon: 'bus', text: '저상버스 정류장 「서림초교」', dist: '120m' }]
    },
    {
      id: 'b03', name: '가온 연합의원 건물', type: 'medical', typeName: '의료', addr: '나래구 중앙로 88', dist: 450,
      level: 'hard', x: 335, y: 570, biz: 4, surveyed: '2026.11.06',
      bizList: ['가온내과의원', '나래치과의원', '중앙한의원', '연합약국'],
      hours: '평일 09:00~18:30 · 토 09:00~13:00', phone: '031-555-0088',
      desc: '주출입구가 계단 4단으로만 되어 있고 경사로가 없습니다. 건물 안 승강기는 있으나 1층 승강기 앞까지 계단을 지나야 합니다. 의원 4곳과 약국 1곳이 같은 건물에 있습니다.',
      status: { path: 'fit', step: 'unfit', door: 'unfit', elevator: 'fit', toilet: 'unfit', parking: 'na', braille: 'unfit', seat: 'na', guide: 'unfit', entrance: 'unfit' },
      wings: [{ name: '건물 전체', floors: '지하 1층~지상 5층', status: { entrance: 'unfit', elevator: 'fit', toilet: 'unfit', parking: 'na' } }],
      photos: [
        { img: 'b03-exterior', alt: '가온 연합의원 건물 외관', space: 'exterior' },
        { img: 'b03-steps', alt: '경사로 없이 계단 4단으로 된 주출입구', space: 'entrance' }
      ],
      nearby: [{ icon: 'bus', text: '저상버스 정류장 「중앙시장」', dist: '150m' }]
    },
    {
      id: 'b04', name: '중앙로 상가 1동', type: 'food', typeName: '음식점·카페', addr: '나래구 중앙로 101', dist: 280,
      level: 'some', x: 455, y: 585, biz: 5, surveyed: '2026.09.14',
      bizList: ['카페 온기', '나래분식', '한상차림', '밀알베이커리', '꽃집 소담'],
      hours: '업소마다 다름 · 대체로 10:00~21:00', phone: '031-555-0101',
      desc: '1층 업소 5곳이 모여 있는 상가입니다. 카페 출입문에 낮은 문턱이 있어 이동식 경사로를 비치하고 있고, 건물 공용 화장실은 계단 위 2층에 있습니다.',
      status: { path: 'fit', step: 'fit', door: 'fit', elevator: 'na', toilet: 'unfit', parking: 'na', braille: 'fit', seat: 'na', guide: 'fit', entrance: 'fit' },
      wings: [{ name: '건물 전체', floors: '지상 1층~3층', status: { entrance: 'fit', elevator: 'na', toilet: 'unfit', parking: 'na' } }],
      photos: [
        { img: 'b04-exterior', alt: '중앙로 상가 1동 외관', space: 'exterior' },
        { img: 'b04-entrance', alt: '카페 출입문의 낮은 문턱과 이동식 경사로', space: 'entrance' }
      ],
      nearby: [{ icon: 'bus', text: '저상버스 정류장 「중앙시장」', dist: '60m' }]
    },
    {
      id: 'b05', name: '나래역 2번 출입구', type: 'transit', typeName: '교통', addr: '나래구 나래대로 지하 210', dist: 520,
      level: 'easy', x: 588, y: 548, biz: 0, surveyed: '2026.11.02',
      hours: '05:30~24:00', phone: '031-555-0210',
      desc: '계단 옆 유리 승강기로 대합실까지 바로 내려갑니다. 보도에서 승강기 문 앞까지 점자블록이 이어져 있습니다.',
      status: { path: 'fit', step: 'fit', door: 'na', elevator: 'fit', toilet: 'na', parking: 'na', braille: 'fit', seat: 'na', guide: 'fit', entrance: 'fit' },
      wings: [{ name: '출입구', floors: '지상~지하 1층', status: { entrance: 'fit', elevator: 'fit', toilet: 'na', parking: 'na' } }],
      photos: [
        { img: 'b05-exterior', alt: '나래역 2번 출입구와 유리 승강기', space: 'exterior' },
        { img: 'b05-elevator', alt: '문이 열린 역 승강기', space: 'elevator' }
      ],
      nearby: [{ icon: 'subway', text: '나래역 대합실 승강기', dist: '0m' }]
    },
    {
      id: 'b06', name: '나래 문화체육센터', type: 'culture', typeName: '문화', addr: '나래구 가온천로 15', dist: 900,
      level: 'some', x: 332, y: 405, biz: 0, surveyed: '2026.12.10',
      hours: '06:00~22:00 · 둘째·넷째 월요일 휴관', phone: '031-555-0015',
      desc: '넓은 차양 아래 주출입구까지 긴 경사로가 계단 옆으로 이어집니다. 체육관 관람석에 휠체어석 6석이 있습니다. 장애인 전용 주차구역은 1면이고 폭이 기준보다 좁습니다.',
      status: { path: 'fit', step: 'fit', door: 'fit', elevator: 'fit', toilet: 'fit', parking: 'unfit', braille: 'fit', seat: 'fit', guide: 'fit', entrance: 'fit' },
      wings: [
        { name: '본관', floors: '지상 1층~3층', status: { entrance: 'fit', elevator: 'fit', toilet: 'fit', parking: 'unfit' } },
        { name: '체육관', floors: '지상 1층~2층', status: { entrance: 'fit', elevator: 'fit', toilet: 'fit', parking: 'na' } }
      ],
      photos: [
        { img: 'b06-exterior', alt: '나래 문화체육센터 외관과 긴 경사로', space: 'exterior' },
        { img: 'b06-entrance', alt: '경사로가 이어진 주출입구 자동문', space: 'entrance' }
      ],
      nearby: [{ icon: 'bus', text: '저상버스 정류장 「문화체육센터」', dist: '40m' }]
    }
  ];

  /* 측정값 기본 문구(b01 외 건물) */
  var GENERIC = {
    path: { fit: ['유효폭 1.5m 이상', '보도에서 단차 없이 이어짐'], unfit: ['유효폭 0.9m', '보도 턱 있음'] },
    step: { fit: ['높이차 2cm 이하', '문턱 없음 또는 경사로'], unfit: ['계단 4단 · 경사로 없음', '이동식 경사로도 없음'] },
    door: { fit: ['유효폭 85cm 이상', '자동문 또는 미닫이'], unfit: ['유효폭 75cm · 여닫이', '손잡이가 둥근 형태'] },
    elevator: { fit: ['내부 깊이 1.4m · 폭 1.6m', '점자·음성 안내 있음'], unfit: ['내부 깊이 1.2m', '조작반 높이 1.3m'] },
    toilet: { fit: ['남녀 구분 · 손잡이 양쪽', '비상 호출 장치 있음'], unfit: ['장애인 화장실 없음', '공용 화장실이 계단 위 2층'] },
    parking: { fit: ['전용 주차구역 2면 · 폭 3.3m', '출입구까지 높이차 없음'], unfit: ['전용 주차구역 1면 · 폭 3.0m', '폭 기준 3.3m 미달'] },
    braille: { fit: ['출입구까지 연속 설치', '점형·선형 구분 정상'], unfit: ['출입구 앞 설치 없음', '보도에서 끊김'] },
    seat: { fit: ['휠체어석 6석', '출입구 가까운 곳 배치'], unfit: ['휠체어석 없음', ''] },
    guide: { fit: ['점자 안내판·음성 안내', ''], unfit: ['점자 안내판 없음', ''] }
  };
  var RULE = {
    path: '유효폭 1.2m 이상, 기울기 1/12 이하', step: '높이차 2cm 이하 또는 경사로', door: '유효폭 80cm 이상',
    elevator: '내부 깊이 1.35m 이상', toilet: '대변기 양옆 손잡이, 회전 공간 1.4m', parking: '1면 이상, 폭 3.3m 이상',
    braille: '출입구에서 안내데스크까지 연속 설치', seat: '관람석·열람석이 있는 시설만 해당', guide: '점자 안내판 또는 음성 안내'
  };
  PLACES.forEach(function (p) {
    if (p.detail) return;
    p.detail = {};
    FAC_ORDER.forEach(function (k) {
      var st = p.status[k];
      var g = GENERIC[k] && GENERIC[k][st === 'unfit' ? 'unfit' : 'fit'];
      var exPhoto = null;
      p.photos.forEach(function (ph) { if (ph.space === FAC[k].space || (k === 'step' && ph.space === 'entrance')) exPhoto = exPhoto || ph.img; });
      p.detail[k] = st === 'na'
        ? { measure: '해당 시설 없음', rule: RULE[k], note: '', photo: null }
        : { measure: g[0], rule: RULE[k], note: g[1], photo: exPhoto };
    });
    p.tour = [];
    p.photos.forEach(function (ph) {
      if (ph.space === 'exterior') return;
      var st = p.status[ph.space] || 'fit';
      var dk = ph.space === 'entrance' ? (p.status.door === 'na' || p.status.step === 'unfit' ? 'step' : 'door') : ph.space;
      var d = p.detail[dk];
      p.tour.push({ space: ph.space, status: st, big: ph.img, small: [], summary: d ? d.measure + ' — ' + STATUS[p.status[dk]] : '', alt: [ph.alt] });
    });
    p.tour.unshift({ space: 'exterior', status: null, big: p.photos[0].img, small: [], summary: p.addr, alt: [p.photos[0].alt] });
  });

  /* 조사원 — 조사 항목 12개 */
  var SURVEY_ITEMS = [
    { id: 'q1', space: 'entrance', icon: 'path', name: '접근로 유효폭', rule: '1.2m 이상', unit: 'm' },
    { id: 'q2', space: 'entrance', icon: 'step', name: '주출입구 높이차', rule: '2cm 이하 또는 경사로', unit: 'cm' },
    { id: 'q3', space: 'entrance', icon: 'door', name: '출입문 유효폭', rule: '0.8m 이상', unit: 'm' },
    { id: 'q4', space: 'entrance', icon: 'door', name: '출입문 형태', rule: '자동문·미닫이 권장', unit: null },
    { id: 'q5', space: 'elevator', icon: 'elevator', name: '승강기 설치', rule: '2층 이상 이용 시설', unit: null },
    { id: 'q6', space: 'elevator', icon: 'elevator', name: '승강기 내부 깊이', rule: '1.35m 이상', unit: 'm' },
    { id: 'q7', space: 'toilet', icon: 'toilet', name: '장애인 화장실 설치', rule: '층별 1곳 이상', unit: null },
    { id: 'q8', space: 'toilet', icon: 'toilet', name: '대변기 손잡이', rule: '양옆 설치', unit: null },
    { id: 'q9', space: 'parking', icon: 'parking', name: '전용 주차구역', rule: '1면 이상', unit: '면' },
    { id: 'q10', space: 'parking', icon: 'parking', name: '주차구역 폭', rule: '3.3m 이상', unit: 'm' },
    { id: 'q11', space: 'guide', icon: 'braille', name: '점자블록', rule: '출입구까지 연속 설치', unit: null },
    { id: 'q12', space: 'guide', icon: 'guide', name: '안내 설비', rule: '점자 안내판·음성 안내', unit: null }
  ];
  var SURVEY_SPACES = [
    { id: 'entrance', name: '주출입구', short: '출입구', icon: 'entrance' },
    { id: 'elevator', name: '승강기', short: '승강기', icon: 'elevator' },
    { id: 'toilet', name: '장애인 화장실', short: '화장실', icon: 'toilet' },
    { id: 'parking', name: '주차구역', short: '주차', icon: 'parking' },
    { id: 'guide', name: '안내 설비', short: '안내', icon: 'guide' }
  ];

  var SURVEYS = [
    { id: 's01', place: 'b06', name: '나래 문화체육센터', addr: '나래구 가온천로 15', dist: 900, floor: '본관·체육관', due: '2026.12.10', thumb: 'b06-exterior' },
    { id: 's02', place: 'b02', name: '나래 공공도서관', addr: '나래구 서림로 41', dist: 600, floor: '지상 1층~2층', due: '2026.12.12', thumb: 'b02-exterior' },
    { id: 's03', place: 'b04', name: '중앙로 상가 1동', addr: '나래구 중앙로 101', dist: 280, floor: '지상 1층 업소 5곳', due: '2026.12.15', thumb: 'b04-exterior' },
    { id: 's04', place: null, name: '나래구 보건지소', addr: '나래구 남동로 45', dist: 1200, floor: '지상 1층~2층', due: '2026.12.18', thumb: null }
  ];

  /* 사진 선택 시트의 샘플 사진(모두 s03 = 중앙로 상가 1동) */
  var SAMPLE_PHOTOS = [
    { id: 'p1', img: 'survey-door-measure', alt: '카페 출입문 폭을 줄자로 재는 사진', meta: '1층 · 주출입구 · 출입문' },
    { id: 'p2', img: 'survey-threshold', alt: '출입문 문턱 높이를 자로 재는 사진', meta: '1층 · 주출입구 · 문턱' },
    { id: 'p3', img: 'b04-entrance', alt: '카페 출입문과 이동식 경사로', meta: '1층 · 주출입구' },
    { id: 'p4', img: 'b04-exterior', alt: '중앙로 상가 1동 외관', meta: '건물 외관' }
  ];

  /* 처음 상태 */
  function initialState() {
    return {
      v: 1,
      fontScale: 100,
      saved: ['b02', 'b05'],
      savedHintShown: false,
      filters: { level: 'all', fac: [], types: [], dist: 'all' },
      query: '',
      loggedIn: true,
      surveys: {
        s01: { state: 'done', judged: 12, photos: 12, uploadedAt: '2026.12.10 16:40' },
        s02: { state: 'draft', judged: 5, photos: 3 },
        s03: { state: 'todo', judged: 0, photos: 0 },
        s04: { state: 'todo', judged: 0, photos: 0 }
      },
      drafts: {
        s02: { judge: { q1: 'fit', q2: 'fit', q3: 'fit', q4: 'fit', q5: 'fit' }, measure: { q1: '1.6', q2: '0', q3: '0.9' }, memo: '2층 열람실 확인 전', photos: ['b02-entrance', 'b02-exterior', 'b02-entrance'] }
      },
      history: [
        { date: '2026.12.10', time: '16:40', place: '나래 문화체육센터', photos: 12, judged: 12 },
        { date: '2026.12.09', time: '15:20', place: '나래역 2번 출입구', photos: 6, judged: 8 },
        { date: '2026.11.20', time: '14:05', place: '나래구 통합민원센터', photos: 9, judged: 12 }
      ],
      surveyedOverride: {}
    };
  }

  root.APPDATA = {
    img: img, IMG_EXT: IMG_EXT, CROP: CROP,
    FAC: FAC, FAC_ORDER: FAC_ORDER, HIGHLIGHT: HIGHLIGHT, SPACE: SPACE, STATUS: STATUS, LEVEL: LEVEL, LEVEL_SHORT: LEVEL_SHORT,
    PLACES: PLACES, SURVEY_ITEMS: SURVEY_ITEMS, SURVEY_SPACES: SURVEY_SPACES, SURVEYS: SURVEYS, SAMPLE_PHOTOS: SAMPLE_PHOTOS,
    initialState: initialState,
    TYPES: [
      { id: 'public', name: '공공기관' }, { id: 'medical', name: '의료' }, { id: 'culture', name: '문화' },
      { id: 'food', name: '음식점·카페' }, { id: 'transit', name: '교통' }
    ],
    ACCOUNT: { name: '박서윤', role: '현장 조사원', team: '한빛 무장애정보센터 현장조사팀', area: '나래구 중앙동·남동', id: 'hanbit-field-07' }
  };
})(window);
