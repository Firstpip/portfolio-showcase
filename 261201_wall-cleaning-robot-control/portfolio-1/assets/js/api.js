/* WALLNOVA 관제 — 데이터 계층(api.js)
 * 화면은 이 파일의 함수만 부른다. 실제 백엔드·로봇 통신(REST/MQTT 등)으로 바꿀 자리를 한 곳에 모아 둔 구조다.
 * 시연에서는 샘플 데이터 + localStorage(키 wallnova.v1.*)로 동작한다.
 */
(function (root) {
  'use strict';
  var PREFIX = 'wallnova.v1.';
  var TODAY = '2026-12-07';

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function load(key, seed) {
    try { var raw = localStorage.getItem(PREFIX + key); if (raw) return JSON.parse(raw); } catch (e) { /* 손상된 값은 샘플로 */ }
    return clone(seed);
  }
  function save(key, value) { try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) { /* 저장 불가 환경 */ } }

  /* ---------- 샘플 데이터 ---------- */
  var USERS = [
    { name: '김서연', role: '관제 운영자', perm: '관리자', control: true, email: 'seoyeon.kim@wallnova.example', phone: '010-0000-1201', team: '관제실' },
    { name: '박현우', role: '안전관리자', perm: '안전 점검·보고서', control: false, email: 'hyunwoo.park@wallnova.example', phone: '010-0000-1202', team: '안전팀' },
    { name: '이준호', role: '현장 반장', perm: '현장 제어', control: true, email: 'junho.lee@wallnova.example', phone: '010-0000-1203', team: '현장 1팀' },
    { name: '최유나', role: '관리자', perm: '관리자', control: true, email: 'yuna.choi@wallnova.example', phone: '010-0000-1204', team: '운영지원' },
    { name: '정민재', role: '조회 전용', perm: '조회', control: false, email: 'minjae.jung@wallnova.example', phone: '010-0000-1205', team: '고객 담당' }
  ];

  var BUILDINGS = [
    { id: 'hanbit', name: '한빛타워', addr: '서울 중구', floors: 32, area: 8520, customer: '한빛자산운용', faces: ['동측', '서측', '남측', '북측'], img: 'facade-hanbit-east' },
    { id: 'seum', name: '세움센터', addr: '성남 분당', floors: 21, area: 5340, customer: '세움건설', faces: ['남측', '북측'], img: 'facade-seum-south' },
    { id: 'nuri', name: '누리파크 오피스', addr: '인천 송도', floors: 15, area: 3960, customer: '누리리츠', faces: ['서측', '동측'], img: 'facade-nuri-west' }
  ];
  var CUSTOMERS = [
    { name: '한빛자산운용', contact: '오세진 시설팀장', building: '한빛타워', projects: 3, email: 'facility@hanbit-am.example', phone: '02-0000-3101' },
    { name: '세움건설', contact: '한지민 관리소장', building: '세움센터', projects: 2, email: 'office@seum-cnc.example', phone: '031-000-3102' },
    { name: '누리리츠', contact: '강도윤 자산관리 매니저', building: '누리파크 오피스', projects: 2, email: 'asset@nuri-reits.example', phone: '032-000-3103' }
  ];

  var ROBOTS = [
    { id: 'SR-01', model: 'WN-200', building: 'seum', site: '세움센터 남측', status: 'moving', battery: 64, motorTemp: 38, progress: 22, location: '9층 B구간 이동 중', controller: null, cam: 'cam-sr01-front', fw: '2.4.1', img: 'robot-wn200' },
    { id: 'SR-02', model: 'WN-200', building: 'nuri', site: '누리파크 서측', status: 'offline', battery: null, motorTemp: null, progress: 47, location: '7층 D구간(마지막 수신)', controller: null, cam: null, lastSeen: '14:02', fw: '2.4.0', img: 'robot-wn200-side' },
    { id: 'SR-03', model: 'WN-200', building: 'hanbit', site: '한빛타워 동측면', status: 'cleaning', battery: 76, motorTemp: 41, progress: 58, location: '18층 C구간', controller: null, cam: 'cam-sr03-front', camDown: 'cam-sr03-down', fw: '2.4.1', img: 'robot-wn200' },
    { id: 'SR-04', model: 'WN-200', building: 'seum', site: '세움센터 남측', status: 'error', battery: 52, motorTemp: 78, progress: 31, location: '12층 E구간', controller: null, cam: 'cam-sr01-front', error: '모터 과열 78℃', fw: '2.3.9', img: 'robot-wn200-side' },
    { id: 'SR-05', model: 'WN-200', building: 'hanbit', site: '한빛타워 옥상', status: 'idle', battery: 98, motorTemp: 24, progress: 0, location: '옥상 거치대', controller: '이준호', cam: 'cam-sr03-front', fw: '2.4.1', img: 'robot-wn200' }
  ];

  var STATUS = {
    cleaning: { label: '청소 중', color: 'blue', shape: 'dot' },
    moving: { label: '운행', color: 'azure', shape: 'dot' },
    idle: { label: '대기', color: 'secondary', shape: 'ring' },
    paused: { label: '일시정지', color: 'yellow', shape: 'square' },
    stopped: { label: '정지', color: 'yellow', shape: 'square' },
    error: { label: '오류', color: 'red', shape: 'triangle' },
    offline: { label: '오프라인', color: 'secondary', shape: 'dashed' }
  };

  /* 현장별 풍속(m/s) — 실시간 관제 타일의 기상 경고 */
  var SITE_WIND = { hanbit: 12.4, seum: 6.8, nuri: 4.9 };

  /* 시스템 설정 기본값 */
  var SETTINGS = { company: '월노바', biz: '000-00-00000', tz: '서울(UTC+9)', contactEmail: 'ops@wallnova.example', wind: 10, gust: 14, battery: 20, motorTemp: 75, interval: 1, lease: 10, proto: 'MQTT', singleControl: true,
    template: { header: '월노바 WALLNOVA 관제실 · 외벽청소 작업 보고', sign1: '작성', sign2: '검토(안전관리자)', sign3: '확인(고객)' } };

  /* 역할별 인원(사용자·권한·관리 현황 공통) */
  var ROLE_COUNTS = [['관제 운영자', 6], ['안전관리자', 3], ['현장 반장', 4], ['관리자', 2], ['조회 전용', 5]];

  /* 대시보드 기간별 KPI */
  var KPI_RANGE = {
    '7': { label: '최근 7일', area: 6840, areaPct: 76, areaTrend: ['12%', true], hours: 41.5, hoursTrend: ['6%', true], hoursSeries: [4, 6, 5, 7, 6, 8, 5.5], alerts: 9, alertsTrend: ['-3', true], alertSeries: [2, 1, 0, 2, 1, 0, 3, 1, 2, 0, 1, 1, 0, 2, 3, 1, 0, 1, 2, 1], comm: 99.2, commTrend: ['0.4%', true], commSeries: [98, 99, 100, 97, 99, 100, 99, 98, 100, 99, 96, 100, 99, 99, 100, 98, 99, 100, 99, 97, 99, 98, 100, 99] },
    '30': { label: '최근 30일', area: 27450, areaPct: 82, areaTrend: ['9%', true], hours: 176, hoursTrend: ['4%', true], hoursSeries: [5, 6, 4, 7, 6, 5, 7, 8, 6, 5, 7, 6, 4, 6, 7, 8, 5, 6, 7, 6, 5, 4, 6, 7, 6, 8, 7, 5, 6, 5.5], alerts: 38, alertsTrend: ['+5', false], alertSeries: [1, 2, 1, 3, 2, 1, 0, 2, 1, 1, 3, 2, 1, 0, 1, 2, 2, 1, 3, 1, 0, 2, 1, 1, 2, 1, 0, 1, 2, 1], comm: 98.9, commTrend: ['-0.2%', false], commSeries: [99, 98, 97, 99, 100, 98, 99, 99, 97, 98, 100, 99, 98, 99, 97, 99, 100, 98, 99, 99, 98, 96, 99, 100, 99, 98, 99, 99, 98, 99] },
    '90': { label: '최근 3개월', area: 79300, areaPct: 71, areaTrend: ['18%', true], hours: 512, hoursTrend: ['11%', true], hoursSeries: [30, 34, 38, 36, 41, 39, 44, 42, 40, 45, 43, 41.5], alerts: 121, alertsTrend: ['-14', true], alertSeries: [14, 12, 11, 13, 10, 9, 11, 8, 9, 10, 7, 9], comm: 98.6, commTrend: ['1.1%', true], commSeries: [97, 97, 98, 98, 99, 98, 99, 99, 98, 99, 99, 99] }
  };

  var WEATHER = { place: '서울 중구', wind: 12.4, gust: 15.1, rain: 0, temp: 3, humidity: 41, limit: 10, gustLimit: 14, updated: '14:37' };

  var ALERTS = [
    { id: 'A1', type: 'weather', icon: 'wind', color: 'red', title: '풍속 12.4 m/s', body: '한빛타워 작업 중지 권고', site: '한빛타워', time: '3분 전', unread: true, link: '#/safety' },
    { id: 'A2', type: 'robot', icon: 'temperature', color: 'red', title: 'SR-04 모터 과열 78℃', body: '세움센터 남측 12층 E구간 · 자동 정지', site: '세움센터', time: '12분 전', unread: true, link: '#/robots/SR-04' },
    { id: 'A3', type: 'comm', icon: 'wifi-off', color: 'secondary', title: 'SR-02 통신 끊김', body: '누리파크 서측 · 마지막 수신 14:02', site: '누리파크 오피스', time: '35분 전', unread: true, link: '#/robots/SR-02' },
    { id: 'A4', type: 'weather', icon: 'wind', color: 'yellow', title: '돌풍 15.1 m/s 관측', body: '한빛타워 옥상 풍속계', site: '한빛타워', time: '18분 전', unread: false, link: '#/safety' },
    { id: 'A5', type: 'robot', icon: 'battery-3', color: 'yellow', title: 'SR-03 배터리 80% 미만', body: '한빛타워 동측 · 교체 예상 15:40', site: '한빛타워', time: '40분 전', unread: false, link: '#/robots/SR-03' },
    { id: 'A6', type: 'comm', icon: 'antenna-bars-5', color: 'yellow', title: 'SR-01 통신 지연 1.2초', body: '세움센터 남측 · 자동 복구됨', site: '세움센터', time: '52분 전', unread: false, link: '#/robots/SR-01' },
    { id: 'A7', type: 'robot', icon: 'hand-stop', color: 'secondary', title: 'SR-05 제어권 이전', body: '김서연 → 이준호 · 옥상 장비 점검', site: '한빛타워', time: '1시간 전', unread: false, link: '#/robots/SR-05' },
    { id: 'A8', type: 'weather', icon: 'cloud-rain', color: 'secondary', title: '강수 예보 없음', body: '인천 송도 · 오후 작업 가능', site: '누리파크 오피스', time: '2시간 전', unread: false, link: '#/safety' },
    { id: 'A9', type: 'robot', icon: 'circle-check', color: 'green', title: 'SR-03 17층 구간 청소 완료', body: '한빛타워 동측 · 44.5㎡', site: '한빛타워', time: '2시간 전', unread: false, link: '#/zones' }
  ];

  var CHECKS = [
    { id: 'C-1207-01', date: '12/7 08:40', site: '한빛타워', items: 4, action: '로프 고정점 재확인 · 이상 없음', owner: '박현우' },
    { id: 'C-1206-02', date: '12/6 13:10', site: '세움센터', items: 4, action: '하부 통제구역 펜스 1개 보강', owner: '이준호' },
    { id: 'C-1206-01', date: '12/6 08:30', site: '누리파크 오피스', items: 4, action: '급수 호스 연결부 교체', owner: '박현우' }
  ];
  var CHECK_ITEMS = ['로프·와이어 고정 상태', '하부 통제구역 설정', '풍속·기상 확인', '비상정지 동작 시험'];

  var HAZARDS = [
    { name: '한빛타워 동측 보도', level: '통제', note: '하부 통제구역 반경 6m' },
    { name: '세움센터 2층 돌출 차양', level: '수동', note: '로봇 진입 불가 · 수동작업' },
    { name: '누리파크 서측 옥상 난간', level: '주의', note: '거치대 고정 상태 확인' }
  ];

  var REPORTS = [
    { id: 'R-1205-02', kind: 'done', title: '누리파크 서측 작업 완료 보고서', site: '누리파크 오피스', date: '2026-12-05', author: '김서연', status: '발행', pages: 6 },
    { id: 'R-1204-01', kind: 'risk', title: '세움센터 남측 위험성평가', site: '세움센터', date: '2026-12-04', author: '박현우', status: '발행', pages: 4 },
    { id: 'R-1203-03', kind: 'safety', title: '한빛타워 12월 1주 안전보고서', site: '한빛타워', date: '2026-12-03', author: '박현우', status: '발행', pages: 5 },
    { id: 'R-1202-01', kind: 'done', title: '세움센터 북측 작업 완료 보고서', site: '세움센터', date: '2026-12-02', author: '김서연', status: '발행', pages: 6 },
    { id: 'R-1128-02', kind: 'risk', title: '한빛타워 동측 위험성평가', site: '한빛타워', date: '2026-11-28', author: '박현우', status: '발행', pages: 4 },
    { id: 'R-1121-01', kind: 'done', title: '한빛타워 외벽 정기 청소(1차) 완료 보고서', site: '한빛타워', date: '2026-11-21', author: '김서연', status: '발행', pages: 8 },
    { id: 'R-1106-02', kind: 'done', title: '한빛타워 저층부 곤돌라 보조 청소 완료 보고서', site: '한빛타워', date: '2026-11-06', author: '이준호', status: '발행', pages: 3 },
    { id: 'R-1126-01', kind: 'safety', title: '누리파크 11월 4주 안전보고서', site: '누리파크 오피스', date: '2026-11-26', author: '박현우', status: '발행', pages: 5 }
  ];
  var REPORT_PENDING = [
    { title: '한빛타워 동측 작업 완료 보고서', site: '한빛타워', note: '구역 진행 58% · 오늘 작업분' },
    { title: '세움센터 남측 오류 경위 보고', site: '세움센터', note: 'SR-04 모터 과열' }
  ];

  var PROJECTS = [
    { id: 'P-07', col: 'todo', name: '한빛타워 서측 외벽 정기 청소', building: 'hanbit', period: '12/14 ~ 12/18', robots: ['SR-03', 'SR-05'], progress: 0, img: null, note: '사전 점검 12/11' },
    { id: 'P-08', col: 'todo', name: '세움센터 북측 사전 점검', building: 'seum', period: '12/21 ~ 12/22', robots: ['SR-01'], progress: 0, img: null, note: '돌출 차양 수동작업 구역 확인' },
    { id: 'P-01', col: 'doing', name: '한빛타워 외벽 정기 청소(2차)', building: 'hanbit', period: '12/1 ~ 12/10', robots: ['SR-03', 'SR-05'], progress: 58, img: 'facade-hanbit-east', note: '동측 진행 중' },
    { id: 'P-02', col: 'doing', name: '세움센터 남측 외벽 청소', building: 'seum', period: '12/3 ~ 12/9', robots: ['SR-01', 'SR-04'], progress: 31, img: 'facade-seum-south', note: 'SR-04 오류 조치 대기' },
    { id: 'P-03', col: 'doing', name: '누리파크 서측 유리 청소', building: 'nuri', period: '12/4 ~ 12/8', robots: ['SR-02'], progress: 47, img: 'facade-nuri-west', note: '통신 장애로 중단' },
    { id: 'P-04', col: 'done', name: '누리파크 동측 유리 청소', building: 'nuri', period: '11/24 ~ 11/28', robots: ['SR-02'], progress: 100, img: null, note: '보고서 R-1205-02' },
    { id: 'P-05', col: 'done', name: '세움센터 북측 외벽 청소', building: 'seum', period: '11/25 ~ 12/1', robots: ['SR-01'], progress: 100, img: null, note: '보고서 R-1202-01' },
    { id: 'P-06', col: 'done', name: '한빛타워 외벽 정기 청소(1차)', building: 'hanbit', period: '11/10 ~ 11/20', robots: ['SR-03'], progress: 100, img: null, note: '보고서 발행 완료' },
    { id: 'P-09', col: 'done', name: '한빛타워 저층부 곤돌라 보조 청소', building: 'hanbit', period: '11/3 ~ 11/5', robots: ['SR-05'], progress: 100, img: null, note: '1~4층 · 협력사 곤돌라' }
  ];

  var HISTORY = (function () {
    var rows = [
      ['W-1207-03', '한빛타워', '동측 C구간', 'SR-03', 44.5, '1시간 52분', '진행 중', 58],
      ['W-1207-02', '세움센터', '남측 E구간', 'SR-04', 18.0, '0시간 47분', '오류 정지', 31],
      ['W-1207-01', '세움센터', '남측 B구간', 'SR-01', 66.0, '2시간 10분', '완료', 100],
      ['W-1206-05', '누리파크 오피스', '서측 D구간', 'SR-02', 52.0, '1시간 31분', '중단', 47],
      ['W-1206-04', '한빛타워', '동측 B구간', 'SR-03', 132.0, '3시간 05분', '완료', 100],
      ['W-1206-03', '한빛타워', '동측 A구간', 'SR-05', 128.5, '3시간 12분', '완료', 100],
      ['W-1206-02', '세움센터', '남측 A구간', 'SR-01', 88.0, '2시간 26분', '완료', 100],
      ['W-1206-01', '세움센터', '남측 C구간', 'SR-04', 92.5, '2시간 41분', '완료', 100],
      ['W-1205-04', '누리파크 오피스', '서측 C구간', 'SR-02', 110.0, '3시간 02분', '완료', 100],
      ['W-1205-03', '누리파크 오피스', '서측 B구간', 'SR-02', 104.0, '2시간 50분', '완료', 100],
      ['W-1205-02', '한빛타워', '동측 A구간', 'SR-03', 140.0, '3시간 30분', '완료', 100],
      ['W-1205-01', '세움센터', '남측 D구간', 'SR-01', 76.0, '2시간 04분', '완료', 100],
      ['W-1204-03', '누리파크 오피스', '서측 A구간', 'SR-02', 98.0, '2시간 39분', '완료', 100],
      ['W-1204-02', '한빛타워', '저층부 1~4층', 'SR-05', 95.0, '2시간 48분', '완료', 100],
      ['W-1204-01', '세움센터', '남측 F구간', 'SR-04', 40.0, '1시간 20분', '부분 완료', 72],
      ['W-1203-02', '한빛타워', '옥상 거치 점검', 'SR-05', 0, '0시간 35분', '점검', 100]
    ];
    return rows.map(function (r) { return { id: r[0], building: r[1], zone: r[2], robot: r[3], area: r[4], time: r[5], status: r[6], progress: r[7] }; });
  })();

  var CMDLOG = [
    { t: '14:21:08', robot: 'SR-03', cmd: 'START', label: '작업 시작', result: '완료', latency: 0.7, user: '김서연' },
    { t: '13:58:42', robot: 'SR-04', cmd: 'AUTO_STOP', label: '자동 정지(모터 과열)', result: '로봇 보고', latency: 0.0, user: '시스템' },
    { t: '13:40:15', robot: 'SR-05', cmd: 'CONTROL', label: '제어권 이전', result: '완료', latency: 0.5, user: '이준호' },
    { t: '13:12:30', robot: 'SR-01', cmd: 'MOVE', label: '구간 이동(B구간)', result: '완료', latency: 1.2, user: '김서연' },
    { t: '11:20:40', robot: 'SR-03', cmd: 'RESUME', label: '재개', result: '완료', latency: 0.9, user: '김서연' },
    { t: '11:05:12', robot: 'SR-03', cmd: 'PAUSE', label: '일시정지', result: '완료', latency: 0.8, user: '김서연' },
    { t: '09:00:03', robot: 'SR-03', cmd: 'START', label: '작업 시작', result: '완료', latency: 0.6, user: '김서연' }
  ];

  var APPLOG = [
    ['2026-12-07 14:37:02', 'WARNING', 'weather', '풍속 12.4 m/s > 임계값 10 m/s (site=hanbit)'],
    ['2026-12-07 14:36:58', 'INFO', 'telemetry', 'SR-03 battery=76 motor_temp=41 pos=18F-C'],
    ['2026-12-07 14:35:11', 'INFO', 'gateway', 'MQTT 세션 유지 robots=4/5 rtt_avg=0.62s'],
    ['2026-12-07 14:02:00', 'ERROR', 'gateway', 'SR-02 heartbeat 끊김 last_seen=14:02:00 retry=3'],
    ['2026-12-07 13:58:42', 'ERROR', 'robot', 'SR-04 motor_temp=78 > 75 자동 정지'],
    ['2026-12-07 13:40:15', 'INFO', 'control', 'SR-05 control_owner 김서연 -> 이준호'],
    ['2026-12-07 13:12:30', 'DEBUG', 'control', 'SR-01 MOVE zone=B ack=1.2s'],
    ['2026-12-07 12:50:04', 'WARNING', 'gateway', 'SR-01 rtt=1.2s > 1.0s 지연'],
    ['2026-12-07 12:10:44', 'INFO', 'report', 'R-1205-02 PDF 생성 6p'],
    ['2026-12-07 09:00:01', 'INFO', 'scheduler', '작업 지시 W-1207-01~03 배정'],
    ['2026-12-07 08:40:22', 'INFO', 'safety', 'C-1207-01 안전점검 기록 저장 owner=박현우'],
    ['2026-12-07 08:12:09', 'DEBUG', 'auth', 'login user=김서연 role=operator']
  ];

  var SCHEDULE_SEED = [
    { d: 1, label: 'SR-03 한빛타워 동측', kind: 'blue', span: 1 },
    { d: 2, label: '세움센터 남측 시작', kind: 'azure', span: 1 },
    { d: 3, label: 'SR-01 세움센터 남측', kind: 'azure', span: 3 },
    { d: 4, label: 'SR-02 누리파크 서측', kind: 'green', span: 2 },
    { d: 7, label: 'SR-03·SR-05 한빛타워 동측', kind: 'blue', span: 4 },
    { d: 8, label: 'SR-04 정비 점검', kind: 'red', span: 1 },
    { d: 11, label: '한빛타워 서측 사전 점검', kind: 'yellow', span: 1 },
    { d: 14, label: 'SR-03·SR-05 한빛타워 서측', kind: 'blue', span: 5 },
    { d: 15, label: '월간 안전 교육', kind: 'yellow', span: 1 },
    { d: 21, label: '세움센터 북측 사전 점검', kind: 'azure', span: 2 },
    { d: 28, label: '정기 장비 점검(전체)', kind: 'red', span: 1 }
  ];

  var SCHEDULE = SCHEDULE_SEED.map(function (e) { e.y = 2026; e.m = 11; return e; });

  var PHOTOS = [
    { img: 'site-p01-overview', cap: '12/6 · 한빛타워 · 작업 전' },
    { img: 'site-p05-rope', cap: '12/6 · 한빛타워 · 로프·와이어 점검' },
    { img: 'cam-sr03-front', cap: '12/7 · SR-03 전방 카메라' },
    { img: 'site-p07-dirt', cap: '12/7 · 오염 상태(구역 C-18-03)' },
    { img: 'site-p08-wind', cap: '12/7 · 옥상 풍속계' },
    { img: 'robot-wn200-side', cap: '12/5 · SR-04 반입' },
    { img: 'site-p03-zone', cap: '12/7 · 한빛타워 · 하부 통제구역' },
    { img: 'cam-sr03-down', cap: '12/7 · SR-03 하방 카메라' },
    { img: 'site-p09-check', cap: '12/7 · 작업 전 안전점검' },
    { img: 'site-p10-water', cap: '12/6 · 급수 장비' },
    { img: 'cam-sr01-front', cap: '12/7 · SR-01 전방 카메라' },
    { img: 'site-p06-brush', cap: '12/6 · 브러시 상태' },
    { img: 'site-p04-beforeafter', cap: '12/6 · 청소 전후 비교' },
    { img: 'site-p02-rooftop', cap: '12/5 · 옥상 거치 장비' }
  ];

  /* ---------- 작업구역(한빛타워 동측) — 16행(2개 층씩) × 6구간 ---------- */
  var COLS = ['A', 'B', 'C', 'D', 'E', 'F'];
  function floorLabel(r) { var top = 32 - r * 2; return (top - 1) + '~' + top + '층'; }
  function seedZones() {
    var manual = { '9-E': 1, '9-F': 1, '10-E': 1, '10-F': 1, '13-A': 1, '13-B': 1 };
    var obstacle = { '9-E': '돌출 차양', '9-F': '돌출 차양', '10-E': '외부 피난 계단', '10-F': '외부 피난 계단', '13-A': '로비 캐노피', '13-B': '로비 캐노피', '4-D': '안테나 브래킷', '6-B': '환기구 그릴' };
    var cells = [], doneCount = 0;
    for (var r = 0; r < 16; r++) {
      for (var c = 0; c < 6; c++) {
        var key = r + '-' + COLS[c];
        var state = 'planned';
        if (r < 7 || r >= 14 || (r === 7 && c < 2)) state = 'done';
        if (r === 7 && c === 2) state = 'active';
        var seed = (r * 7 + c * 13) % 10;
        cells.push({ key: key, row: r, col: COLS[c], floor: floorLabel(r), state: state, manual: !!manual[key], obstacle: obstacle[key] || null,
          dirt: state === 'done' ? (seed > 7 ? 2 : 1) : (seed > 6 ? 3 : seed > 2 ? 2 : 1), robot: state === 'active' ? 'SR-03' : (state === 'done' ? (r >= 14 ? 'SR-05' : 'SR-03') : (manual[key] ? '수동(곤돌라)' : 'SR-03')) });
        if (state === 'done') doneCount++;
      }
    }
    // 면적: 완료 56칸 = 1,240㎡(40칸×22 + 16칸×22.5), 나머지 40칸 = 890㎡(22.25) → 합 2,130㎡
    var i = 0;
    cells.forEach(function (z) { if (z.state === 'done') { z.area = i < 40 ? 22 : 22.5; i++; } else z.area = 22.25; });
    return cells;
  }
  var ZONES = seedZones();

  /* ---------- 상태(저장소) ---------- */
  var state = {
    robots: load('robots', ROBOTS),
    zones: load('zones', ZONES),
    checks: load('checks', CHECKS),
    reports: load('reports', REPORTS),
    projects: load('projects', PROJECTS),
    cmdlog: load('cmdlog', CMDLOG),
    session: load('session', { user: '김서연', role: '관제 운영자', loggedIn: true }),
    alertsRead: load('alertsRead', {}),
    schedule: load('schedule', SCHEDULE),
    photos: load('photos', PHOTOS),
    users: load('users', USERS),
    buildings: load('buildings', BUILDINGS),
    customers: load('customers', CUSTOMERS),
    settings: load('settings', SETTINGS),
    kpiRange: load('kpiRange', {})
  };

  var listeners = [];
  function emit() { listeners.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } }); }

  function delay(ms, v) { return new Promise(function (ok) { setTimeout(function () { ok(v); }, ms); }); }
  function nowHMS() { var d = new Date(); return [d.getHours(), d.getMinutes(), d.getSeconds()].map(function (n) { return String(n).padStart(2, '0'); }).join(':'); }

  var CMD_LABEL = { PAUSE: '일시정지', RESUME: '재개', STOP: '작업 종료', ESTOP: '비상정지', TAKE: '제어권 받기', RELEASE: '제어권 반납', CLEAR_REQ: '오류 해제 요청' };
  function nowHM() { var d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  var CMD_RESULT_STATUS = { PAUSE: 'paused', RESUME: 'cleaning', STOP: 'stopped', ESTOP: 'stopped' };

  var api = {
    TODAY: TODAY, STATUS: STATUS, COLS: COLS, CHECK_ITEMS: CHECK_ITEMS, CMD_LABEL: CMD_LABEL,
    onChange: function (fn) { listeners.push(fn); },
    // 세션
    getSession: function () { return state.session; },
    login: function (id) { state.session = { user: '김서연', role: '관제 운영자', loggedIn: true, id: id || 'seoyeon.kim' }; save('session', state.session); },
    logout: function () { state.session = { user: '김서연', role: '관제 운영자', loggedIn: false }; save('session', state.session); state.robots.forEach(function (r) { if (r.controller === '김서연') r.controller = null; }); save('robots', state.robots); },
    // 로봇
    getRobots: function () { return state.robots; },
    getRobot: function (id) { return state.robots.filter(function (r) { return r.id === id; })[0] || null; },
    takeControl: function (id) {
      var r = api.getRobot(id); if (!r) return Promise.reject(new Error('없는 로봇'));
      return delay(400).then(function () {
        r.controller = state.session.user; save('robots', state.robots);
        api._log(id, 'TAKE', '완료', 0.4); emit(); return r;
      });
    },
    releaseControl: function (id) { var r = api.getRobot(id); if (r && r.controller === state.session.user) { r.controller = null; save('robots', state.robots); api._log(id, 'RELEASE', '완료', 0.3); emit(); } },
    sendCommand: function (id, cmd) {
      var r = api.getRobot(id); if (!r) return Promise.reject(new Error('없는 로봇'));
      if (r.controller !== state.session.user) return Promise.reject(new Error('제어권이 없습니다'));
      return delay(800).then(function () {
        r.status = CMD_RESULT_STATUS[cmd] || r.status;
        r.lastCmd = cmd; r.estop = cmd === 'ESTOP';
        save('robots', state.robots);
        api._log(id, cmd, '완료', 0.8); emit();
        return { ok: true, latency: 0.8, status: r.status };
      });
    },
    requestErrorClear: function (id, note) {
      var r = api.getRobot(id); if (!r) return Promise.reject(new Error('없는 로봇'));
      return delay(500).then(function () {
        r.clearReq = { t: nowHM(), by: state.session.user, note: note || '', state: '접수' };
        save('robots', state.robots);
        state.cmdlog.unshift({ t: nowHMS(), robot: id, cmd: 'CLEAR_REQ', label: '오류 해제 요청', result: '접수', latency: 0.5, user: state.session.user });
        state.cmdlog = state.cmdlog.slice(0, 30); save('cmdlog', state.cmdlog); emit();
        return r;
      });
    },
    getSiteWind: function (buildingId) { return SITE_WIND[buildingId]; },
    addRobot: function (p) {
      var n = state.robots.length + 1, id = 'SR-' + String(n).padStart(2, '0');
      while (api.getRobot(id)) { n++; id = 'SR-' + String(n).padStart(2, '0'); }
      var b = api.getBuilding(p.building) || BUILDINGS[0];
      var item = { id: id, model: p.model || 'WN-200', building: b.id, site: b.name + ' 거치대', status: 'idle', battery: 100, motorTemp: 22, progress: 0, location: '거치대 대기', controller: null, cam: 'cam-sr03-front', fw: p.fw || '2.4.1', img: 'robot-wn200', isNew: true };
      state.robots.push(item); save('robots', state.robots); emit(); return delay(200, item);
    },
    reconnect: function (id) { return delay(1500).then(function () { throw new Error('통신 장애 — 현장 확인 필요'); }); },
    _log: function (robot, cmd, result, latency) {
      state.cmdlog.unshift({ t: nowHMS(), robot: robot, cmd: cmd, label: CMD_LABEL[cmd] || cmd, result: result, latency: latency, user: state.session.user });
      state.cmdlog = state.cmdlog.slice(0, 30); save('cmdlog', state.cmdlog);
    },
    getCommandLog: function (robot) { return robot ? state.cmdlog.filter(function (c) { return c.robot === robot; }) : state.cmdlog; },
    // 구역
    getZones: function () { return state.zones; },
    saveZone: function (key, patch) {
      var z = state.zones.filter(function (x) { return x.key === key; })[0]; if (!z) return Promise.reject(new Error('없는 구역'));
      Object.keys(patch).forEach(function (k) { z[k] = patch[k]; });
      save('zones', state.zones); emit(); return delay(200, z);
    },
    zoneSummary: function () {
      var t = 0, d = 0, m = 0;
      state.zones.forEach(function (z) { t += z.area; if (z.state === 'done') d += z.area; if (z.manual) m++; });
      return { total: Math.round(t), done: Math.round(d), pct: Math.round(d / t * 100), manual: m, count: state.zones.length };
    },
    // 안전
    getWeather: function () { return WEATHER; },
    getAlerts: function () { return ALERTS.map(function (a) { var c = clone(a); if (state.alertsRead[a.id]) c.unread = false; return c; }); },
    markAlertRead: function (id) { if (state.alertsRead[id]) return; state.alertsRead[id] = true; save('alertsRead', state.alertsRead); emit(); },
    getAlert: function (id) { return api.getAlerts().filter(function (a) { return a.id === id; })[0] || null; },
    markAlertsRead: function () { ALERTS.forEach(function (a) { state.alertsRead[a.id] = true; }); save('alertsRead', state.alertsRead); emit(); },
    getChecks: function () { return state.checks; },
    saveCheck: function (rec) {
      var n = state.checks.filter(function (c) { return c.id.indexOf('C-1207') === 0; }).length + 1;
      var d = new Date();
      var item = { id: 'C-1207-' + String(n).padStart(2, '0'), date: '12/7 ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), site: rec.site, items: 4, action: rec.action, owner: rec.owner, isNew: true };
      state.checks.unshift(item); save('checks', state.checks); emit(); return delay(150, item);
    },
    getHazards: function () { return HAZARDS; },
    // 보고서
    getReports: function () { return state.reports; },
    getPendingReports: function () { var issued = state.reports.some(function (r) { return r.id === 'R-1207-01'; }); return issued ? REPORT_PENDING.slice(1) : REPORT_PENDING; },
    issueReport: function () {
      var exists = state.reports.filter(function (r) { return r.id === 'R-1207-01'; })[0];
      if (!exists) { exists = { id: 'R-1207-01', kind: 'done', title: '한빛타워 동측 작업 완료 보고서', site: '한빛타워', date: TODAY, author: state.session.user, status: '발행', pages: 3, isNew: true }; state.reports.unshift(exists); save('reports', state.reports); emit(); }
      return delay(300, exists);
    },
    // 프로젝트
    getProjects: function () { return state.projects; },
    addProject: function (p) { var item = { id: 'P-' + (10 + state.projects.length), col: 'todo', name: p.name, building: p.building, period: p.period, robots: p.robots || [], progress: 0, img: null, note: '신규 등록', isNew: true }; state.projects.unshift(item); save('projects', state.projects); emit(); return delay(150, item); },
    // 그 밖의 읽기
    getUsers: function () { return state.users; },
    updateUser: function (name, patch) {
      var u = state.users.filter(function (x) { return x.name === name; })[0]; if (!u) return Promise.reject(new Error('없는 사용자'));
      Object.keys(patch).forEach(function (k) { u[k] = patch[k]; }); u.edited = true;
      save('users', state.users); emit(); return delay(200, u);
    },
    inviteUser: function (p) {
      if (state.users.some(function (x) { return x.email === p.email; })) return Promise.reject(new Error('이미 등록된 이메일입니다'));
      var perm = { '관제 운영자': '관리자', '안전관리자': '안전 점검·보고서', '현장 반장': '현장 제어', '관리자': '관리자', '조회 전용': '조회' }[p.role] || '조회';
      var u = { name: p.name, role: p.role, perm: perm, control: ['관제 운영자', '현장 반장', '관리자'].indexOf(p.role) >= 0, email: p.email, phone: '', team: p.team || '', invited: true, isNew: true };
      state.users.push(u); save('users', state.users); emit(); return delay(250, u);
    },
    getRoleCounts: function (fromUsers) {
      if (fromUsers) { var n = {}; fromUsers.forEach(function (u) { n[u.role] = (n[u.role] || 0) + 1; }); return ROLE_COUNTS.map(function (c) { return [c[0], n[c[0]] || 0]; }); }
      var extra = {}; state.users.forEach(function (u) { if (u.invited) extra[u.role] = (extra[u.role] || 0) + 1; });
      return ROLE_COUNTS.map(function (c) { return [c[0], c[1] + (extra[c[0]] || 0)]; });
    },
    getBuildings: function () { return state.buildings; },
    getBuilding: function (id) { return state.buildings.filter(function (b) { return b.id === id; })[0]; },
    addBuilding: function (p) {
      var item = { id: 'b' + Date.now().toString(36), name: p.name, addr: p.addr, floors: +p.floors || 10, area: +p.area || 1000, customer: p.customer, faces: ['남측'], img: 'facade-seum-south', isNew: true };
      state.buildings.push(item); save('buildings', state.buildings); emit(); return delay(200, item);
    },
    getCustomers: function () { return state.customers; },
    addCustomer: function (p) {
      var item = { name: p.name, contact: p.contact, building: p.building || '미지정', projects: 0, email: p.email, phone: p.phone, isNew: true };
      state.customers.push(item); save('customers', state.customers); emit(); return delay(200, item);
    },
    getHistory: function () { return HISTORY; },
    getAppLog: function () { return APPLOG; },
    getSchedule: function (y, m) { return state.schedule.filter(function (e) { return y == null || (e.y === y && e.m === m); }); },
    addSchedule: function (p) {
      var item = { y: p.y, m: p.m, d: p.d, span: Math.max(1, +p.span || 1), label: p.label, kind: p.kind || 'blue', isNew: true };
      state.schedule.push(item); state.schedule.sort(function (a, b) { return (a.y - b.y) || (a.m - b.m) || (a.d - b.d); });
      save('schedule', state.schedule); emit(); return delay(200, item);
    },
    getPhotos: function () { return state.photos; },
    addPhoto: function (p) {
      var d = new Date();
      var item = { img: p.img, cap: '12/7 ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' · ' + p.site + ' · ' + p.cap, isNew: true, by: state.session.user };
      state.photos.unshift(item); save('photos', state.photos); emit(); return delay(400, item);
    },
    getSettings: function () { return state.settings; },
    saveSettings: function (patch) { Object.keys(patch).forEach(function (k) { state.settings[k] = patch[k]; }); save('settings', state.settings); emit(); return delay(150, state.settings); },
    getKpiRange: function (card) { return state.kpiRange[card] || '7'; },
    setKpiRange: function (card, v) { state.kpiRange[card] = v; save('kpiRange', state.kpiRange); },
    KPI_RANGE: KPI_RANGE,
    // 초기화
    resetAll: function () { ticking = false; Object.keys(localStorage).forEach(function (k) { if (k.indexOf(PREFIX) === 0) localStorage.removeItem(k); }); }
  };
  root.api = api;

  /* 실시간 진행률: 청소 중 로봇만 3초마다 1%씩 오른다(일시정지·정지·오류·오프라인은 멈춤). 저장해 화면 간·새로고침 후 값이 같다. */
  var ticking = true;
  setInterval(function () {
    if (!ticking) return;
    var changed = [];
    state.robots.forEach(function (r) { if (r.status === 'cleaning' && r.progress < 99) { r.progress += 1; changed.push(r); } });
    if (!changed.length) return;
    save('robots', state.robots);
    changed.forEach(function (r) { try { root.dispatchEvent(new CustomEvent('wn:progress', { detail: { id: r.id, progress: r.progress } })); } catch (e) { /* 이벤트 미지원 */ } });
  }, 3000);
})(window);
