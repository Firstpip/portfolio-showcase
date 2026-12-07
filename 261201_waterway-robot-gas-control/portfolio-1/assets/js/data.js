/* 관로온 시연 — 샘플 데이터(가상 관로·가상 기관). 실제 현장·기업 정보가 아니다. */
(function (root) {
  'use strict';
  root.DATA = {
    robots: [
      { id: 'SR-01', model: 'SR-600 바퀴형', fw: '2.4.1', battery: 94, seg: 'A-1', dist: 0, site: '대기 · 차량 적재', online: true, wired: '정상', wifi: '-55 dBm' },
      { id: 'SR-02', model: 'SR-600 바퀴형', fw: '2.4.1', battery: 72, seg: 'B-3', dist: 182, site: '중앙로 B-3', online: true, wired: '정상', wifi: '-61 dBm' },
      { id: 'SR-03', model: 'SR-450 궤도형', fw: '2.3.8', battery: 38, seg: 'B-1', dist: 96, site: '중앙로 B-1 → M3', online: true, wired: '정상', wifi: '-68 dBm' },
      { id: 'SR-04', model: 'SR-450 궤도형', fw: '2.3.5', battery: 51, seg: 'C-1', dist: 0, site: '마지막 수신 09:20', online: false, wired: '끊김', wifi: '신호 없음' }
    ],
    /* 가상 관로: 한빛시 중앙로 하수관로 1계통(맨홀 8, 구간 7). 좌표는 관로도 SVG(600×300) 기준 */
    manholes: {
      M1: [40, 216], M2: [140, 216], M3: [236, 216], M4: [322, 216], M5: [406, 150], M6: [494, 150], M7: [566, 76], M8: [406, 276]
    },
    segments: [
      { id: 'A-1', a: 'M1', b: 'M2', len: 260, dia: 800, mat: '철근콘크리트관', st: 'done', h2s: 1.8 },
      { id: 'A-2', a: 'M2', b: 'M3', len: 310, dia: 800, mat: '철근콘크리트관', st: 'done', h2s: 2.4 },
      { id: 'B-1', a: 'M3', b: 'M4', len: 240, dia: 1000, mat: '흄관', st: 'done', h2s: 3.9 },
      { id: 'B-2', a: 'M4', b: 'M5', len: 280, dia: 1000, mat: '흄관', st: 'done', h2s: 4.6 },
      { id: 'B-3', a: 'M5', b: 'M6', len: 284, dia: 1000, mat: '흄관', st: 'run', h2s: 6.2, prog: 64 },
      { id: 'B-4', a: 'M6', b: 'M7', len: 300, dia: 1200, mat: '박스 암거', st: 'plan', h2s: null },
      { id: 'C-1', a: 'M4', b: 'M8', len: 246, dia: 600, mat: 'PE관', st: 'plan', h2s: null }
    ],
    defects: [
      { seg: 'A-2', t: 0.55, kind: '균열', sev: '중' }, { seg: 'B-1', t: 0.3, kind: '이음부 이탈', sev: '상' },
      { seg: 'B-2', t: 0.7, kind: '침전물', sev: '하' }, { seg: 'B-3', t: 0.42, kind: '뿌리 침입', sev: '중' }
    ],
    media: [
      { img: 'media-01', kind: '영상', dur: '02:14', robot: 'SR-02', seg: 'B-3', pos: '178 m', t: '12-06 09:41', st: '분석 완료', dets: [{ l: '균열', c: 94, b: [22, 26, 46, 40], at: '00:48' }] },
      { img: 'media-02', kind: '이미지', robot: 'SR-02', seg: 'B-3', pos: '121 m', t: '12-06 09:33', st: '분석 완료', dets: [{ l: '침전물', c: 88, b: [14, 58, 72, 30], at: '—' }] },
      { img: 'media-03', kind: '영상', dur: '01:37', robot: 'SR-02', seg: 'B-2', pos: '232 m', t: '12-04 15:12', st: '분석 완료', dets: [{ l: '이음부 이탈', c: 91, b: [30, 18, 40, 64], at: '01:02' }] },
      { img: 'media-04', kind: '이미지', robot: 'SR-03', seg: 'B-3', pos: '119 m', t: '12-04 14:20', st: '분석 완료', dets: [{ l: '뿌리 침입', c: 86, b: [28, 8, 44, 52], at: '—' }] },
      { img: 'media-05', kind: '영상', dur: '00:52', robot: 'SR-03', seg: 'B-1', pos: 'M3 수직부', t: '12-04 11:05', st: '분석 중', dets: [] },
      { img: 'media-06', kind: '이미지', robot: 'SR-01', seg: 'A-2', pos: '88 m', t: '11-28 16:40', st: '분석 완료', dets: [] },
      { img: 'media-07', kind: '영상', dur: '03:05', robot: 'SR-01', seg: 'A-2', pos: '171 m', t: '11-28 15:58', st: '분석 완료', dets: [{ l: '균열', c: 79, b: [18, 20, 50, 48], at: '02:11' }, { l: '철근 노출', c: 72, b: [55, 46, 30, 34], at: '02:14' }] },
      { img: 'media-08', kind: '이미지', robot: 'SR-01', seg: 'A-1', pos: '203 m', t: '11-28 14:31', st: '분석 완료', dets: [{ l: '지관 연결부', c: 90, b: [36, 30, 30, 40], at: '—' }] },
      { img: 'media-09', kind: '이미지', robot: 'SR-01', seg: 'A-1', pos: 'M1 투입', t: '11-28 09:02', st: '분석 제외', dets: [] }
    ],
    tasks: [
      { col: 'plan', client: '한빛시 하수도사업소', title: '중앙로 B-4 구간 탐사', img: 'site-manhole', date: '12월 9일', robot: 'SR-02', who: ['avatar-01', 'avatar-03'], steps: [['사전 가스 측정 계획', 1], ['로봇 배차', 1], ['교통 통제 협의', 0]] },
      { col: 'plan', client: '가람구청', title: '북부 우수관로 1차 탐사', date: '12월 14일', robot: 'SR-01', who: ['avatar-05'], note: '관경 1,200 mm 박스 암거, 총 640 m' },
      { col: 'plan', client: '한빛시 하수도사업소', title: '남부 하수관 정밀 점검', date: '12월 21일', robot: 'SR-03', who: ['avatar-04', 'avatar-07'], note: '민원 접수 구간(악취) 우선' },
      { col: 'run', client: '한빛시 하수도사업소', title: '중앙로 B-3 구간 탐사', img: 'site-entry', date: '12월 6일', robot: 'SR-02', prog: 64, who: ['avatar-01', 'avatar-03'], steps: [['사전 가스 측정', 1], ['로봇 투입', 1], ['구간 탐사 182 / 284 m', 0], ['결과 보고서', 0]] },
      { col: 'run', client: '가람구청', title: '역전 지하차도 배수로 점검', date: '12월 5일', robot: 'SR-03', prog: 30, who: ['avatar-05', 'avatar-06'], note: '복귀 중 · 배터리 38 %' },
      { col: 'done', client: '한빛시 하수도사업소', title: '중앙로 A구간 탐사', img: 'site-briefing', date: '11월 28일', robot: 'SR-01', who: ['avatar-02'], note: '보고서 RPT-2026-118 발행' },
      { col: 'done', client: '한빛시 하수도사업소', title: '중앙로 B-1~B-2 구간 탐사', date: '12월 4일', robot: 'SR-02', who: ['avatar-01', 'avatar-08'], steps: [['사전 가스 측정', 1], ['구간 탐사 520 m', 1], ['결함 4건 분석', 1]] },
      { col: 'done', client: '가람구청', title: '시장 골목 하수관 탐사', date: '11월 20일', robot: 'SR-03', who: ['avatar-07'], note: '침전물 2건 · 준설 요청 완료' }
    ],
    /* 관리자 기준 정보(가상 기관·현장). 현장 이름은 사용자 '접근 현장'과 같은 6곳 */
    clients: [
      { id: 'C-01', name: '한빛시 하수도사업소', type: '지자체 사업소', who: '최은정', whoRole: '하수시설팀장', img: 'avatar-06', tel: '000-0000-1101(가상)', contract: '연간 단가 계약', kind: 'ok', since: '2026-03' },
      { id: 'C-02', name: '가람구청', type: '구청 건설과', who: '오승민', whoRole: '시설 주무관', img: 'avatar-05', tel: '000-0000-2202(가상)', contract: '건별 계약', kind: 'ok', since: '2026-07' },
      { id: 'C-03', name: '누리군 상하수도과', type: '군청 상하수도과', who: '강민재', whoRole: '하수 담당 주무관', img: '', tel: '000-0000-3303(가상)', contract: '견적 제출 · 협의 중', kind: 'warn', since: '—' }
    ],
    sites: [
      { id: 'S-01', name: '한빛시 중앙로 하수관로', client: '한빛시 하수도사업소', loc: '중앙로 M1~M8 (가상)', segs: 7, len: 1920, robot: 'SR-02', st: 'run', prog: 64, next: '12월 9일 B-4 구간' },
      { id: 'S-02', name: '한빛시 남부 하수관', client: '한빛시 하수도사업소', loc: '남부순환로 (가상)', segs: 5, len: 1180, robot: 'SR-03', st: 'plan', next: '12월 21일 정밀 점검' },
      { id: 'S-03', name: '한빛시 동부 합류식 관로', client: '한빛시 하수도사업소', loc: '동부 합류식 1계통 (가상)', segs: 6, len: 1460, robot: '', st: 'wait', next: '일정 협의 중' },
      { id: 'S-04', name: '가람구청 북부 우수관로', client: '가람구청', loc: '북부 우수 간선 (가상)', segs: 4, len: 640, robot: 'SR-01', st: 'plan', next: '12월 14일 1차 탐사' },
      { id: 'S-05', name: '가람구청 역전 지하차도', client: '가람구청', loc: '역전 지하차도 배수로 (가상)', segs: 3, len: 420, robot: 'SR-03', st: 'run', prog: 30, next: '복귀 후 재투입' },
      { id: 'S-06', name: '가람구청 시장 골목', client: '가람구청', loc: '시장 골목 하수관 (가상)', segs: 2, len: 310, robot: '', st: 'done', next: '11월 20일 완료' }
    ],
    /* 가스 센서 10개. days = 마지막 교정 후 경과일(기준일 12-06), 교정 주기 90일 */
    sensors: [
      { id: 'GS-01', robot: 'SR-01', gas: 'H₂S', range: '0~100 ppm', days: 33 },
      { id: 'GS-02', robot: 'SR-01', gas: 'LEL', range: '0~100 %LEL', days: 52 },
      { id: 'GS-03', robot: 'SR-01', gas: 'O₂', range: '0~30 %', days: 33 },
      { id: 'GS-04', robot: 'SR-02', gas: 'H₂S', range: '0~100 ppm', days: 78 },
      { id: 'GS-05', robot: 'SR-02', gas: 'O₂', range: '0~30 %', days: 41 },
      { id: 'GS-06', robot: 'SR-02', gas: 'CO', range: '0~500 ppm', days: 12 },
      { id: 'GS-07', robot: 'SR-03', gas: 'CO', range: '0~500 ppm', days: 90 },
      { id: 'GS-08', robot: 'SR-03', gas: 'CO₂', range: '0~5 %', days: 24 },
      { id: 'GS-09', robot: 'SR-04', gas: 'H₂S', range: '0~100 ppm', days: 61 },
      { id: 'GS-10', robot: 'SR-04', gas: 'O₂', range: '0~30 %', days: 84 }
    ],
    users: [
      { img: 'avatar-01', name: '김현우', org: '관제센터 · 관제 운영자', role: '운영자', sites: 3 },
      { img: 'avatar-02', name: '이서연', org: '관로온 · 시스템 관리자', role: '관리자', sites: 6 },
      { img: 'avatar-03', name: '박지훈', org: '현장팀 · 현장 감독', role: '운영자', sites: 2 },
      { img: 'avatar-04', name: '정다은', org: '관제센터 · 관제 운영자', role: '운영자', sites: 2 },
      { img: 'avatar-05', name: '오승민', org: '가람구청 · 시설 주무관', role: '열람자', sites: 1 },
      { img: 'avatar-06', name: '최은정', org: '한빛시 하수도사업소 · 팀장', role: '열람자', sites: 3 },
      { img: 'avatar-07', name: '한도윤', org: '현장팀 · 로봇 정비', role: '운영자', sites: 4 },
      { img: 'avatar-08', name: '윤미경', org: '안전관리 · 안전관리자', role: '관리자', sites: 6 }
    ]
  };
})(window);
