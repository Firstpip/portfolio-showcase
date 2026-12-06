/* KORVIX 관제(가상) — 샘플 데이터와 저장소. 모든 인물·회사·주소는 가상이다.
   저장: localStorage 'w159941.state'(제품 데이터), 'w159941.session'(로그인). DemoKit.reset은 'w159941.' 접두사만 지운다. */
(function (root) {
  'use strict';
  var KEY = 'w159941.state', SKEY = 'w159941.session', VER = 3;

  var ACCOUNTS = {
    doyun: { id: 'doyun', name: '김도윤', title: '관제 책임자', email: 'doyun.kim@korvix.example', avatar: 'assets/img/avatar-01.webp', admin: true },
    seoyeon: { id: 'seoyeon', name: '이서연', title: '관제 운영자', email: 'seoyeon.lee@korvix.example', avatar: 'assets/img/avatar-02.webp', admin: false }
  };
  var PASSWORD = 'demo1234';

  var RISK = {
    critical: { label: '긴급', cls: 'bg-danger-lt', icon: 'alert', order: 0 },
    high: { label: '높음', cls: 'bg-orange-lt', icon: 'arrowUp', order: 1 },
    caution: { label: '주의', cls: 'bg-warning-lt', icon: 'alertCircle', order: 2 },
    info: { label: '정보', cls: 'bg-info-lt', icon: 'info', order: 3 }
  };
  var EV_STATE = { 'new': '접수', dispatched: '대응 출동', resolved: '조치 완료' };
  var ROBOT_STATE = {
    patrol: { label: '순찰 중', cls: 'c-patrol' }, idle: { label: '대기', cls: 'c-idle' }, charging: { label: '충전', cls: 'c-charging' },
    dispatched: { label: '대응 출동', cls: 'c-dispatched' }, error: { label: '오류', cls: 'c-error' }, offline: { label: '오프라인', cls: 'c-offline' },
    paused: { label: '일시정지', cls: 'c-paused' }, estop: { label: '비상정지', cls: 'c-estop' }, returning: { label: '복귀 중', cls: 'c-idle' }
  };
  var REPORT_STATE = { draft: { label: '작성 중', cls: 'bg-gray-lt' }, review: { label: '검토 중', cls: 'bg-warning-lt' }, approved: { label: '승인', cls: 'bg-info-lt' }, published: { label: '발행', cls: 'bg-success-lt' } };

  function seed() {
    return {
      v: VER,
      theme: 'light',
      events: [
        { id: 'EV-1206-014', type: '열 이상', icon: 'temp', floor: '2F', loc: '2F 랙 B-07 후면', risk: 'high', state: 'new', time: '14:52', detector: 'R-02 열화상 카메라', robot: 'R-02', value: '74.2℃', threshold: '45℃', img: 'thermal-rack-b07', rgb: 'rgb-rack-b07', progress: 0, note: '',
          history: [{ t: '14:52:08', who: 'R-02 순찰 2호기', text: '열화상 탐지 — 랙 B-07 후면 74.2℃ (임계 45℃)' }, { t: '14:52:10', who: '시스템', text: '이벤트 접수, 관제 경고 발송(화면·소리)' }] },
        { id: 'EV-1206-013', type: '비인가 인원', icon: 'userX', floor: '2F', loc: '2F 출입구 C 전실', risk: 'critical', state: 'dispatched', time: '14:31', detector: 'R-01 RGB 카메라 · 얼굴인식 연동', robot: 'R-01', value: '미등록 인원 1명', threshold: '출입 권한 없음', img: 'snap-intruder', rgb: 'snap-intruder', progress: 60, note: '', dispatchedTo: '경비 2조',
          history: [{ t: '14:31:40', who: 'R-01 순찰 1호기', text: '얼굴인식 결과 미등록 인원 탐지' }, { t: '14:31:42', who: '시스템', text: '이벤트 접수, 출입통제시스템 기록 조회' }, { t: '14:33:05', who: '박지훈', text: '대응 출동 지시 — 경비 2조' }] },
        { id: 'EV-1206-012', type: '랙 도어 개방', icon: 'door', floor: '2F', loc: '2F 랙 D-03 전면', risk: 'caution', state: 'resolved', time: '13:05', detector: 'R-02 RGB 카메라', robot: 'R-02', value: '도어 개방 6분', threshold: '3분', img: 'snap-rack-door-open', rgb: 'snap-rack-door-open', progress: 100, note: '작업자 점검 후 닫힘 확인',
          history: [{ t: '13:05:12', who: 'R-02 순찰 2호기', text: '랙 도어 개방 탐지' }, { t: '13:05:14', who: '시스템', text: '이벤트 접수' }, { t: '13:09:30', who: '이서연', text: '대응 출동 지시 — R-02' }, { t: '13:18:02', who: '이서연', text: '조치 완료 — 작업자 점검 후 닫힘 확인' }] },
        { id: 'EV-1206-011', type: '누수 감지', icon: 'droplet', floor: '1F', loc: '1F 항온항습기 CRAC-2 하부', risk: 'caution', state: 'new', time: '12:40', detector: '누수 센서 WL-07 + R-05 확인 대기', robot: 'R-05', value: '누수 감지선 2구간', threshold: '1구간', img: 'snap-water-leak', rgb: 'snap-water-leak', progress: 0, note: '',
          history: [{ t: '12:40:31', who: '누수 센서 WL-07', text: '누수 감지(2구간)' }, { t: '12:40:33', who: '시스템', text: '이벤트 접수, 시설팀 문자 발송' }] },
        { id: 'EV-1206-010', type: '연기 감지', icon: 'flame', floor: '1F', loc: '1F 배터리실', risk: 'critical', state: 'resolved', time: '09:12', detector: '화재수신반 연동 + R-04 영상 확인', robot: 'R-04', value: '연기 감지기 1개 동작', threshold: '—', img: 'snap-smoke-battery', rgb: 'snap-smoke-battery', progress: 100, note: '오탐 — 공조 점검 중 먼지 유입, 감지기 청소',
          history: [{ t: '09:12:02', who: '화재수신반', text: '연기 감지기 SD-1F-04 동작' }, { t: '09:12:04', who: '시스템', text: '이벤트 접수, 긴급 경고' }, { t: '09:13:20', who: '김도윤', text: '대응 출동 지시 — R-04' }, { t: '09:21:45', who: '김도윤', text: '조치 완료 — 오탐(먼지 유입)' }] },
        { id: 'EV-1206-009', type: '과전류', icon: 'bolt', floor: '1F', loc: '1F UPS-B 분전반', risk: 'high', state: 'resolved', time: '07:48', detector: '전력감시(EPMS) 연동 + R-04 열화상', robot: 'R-04', value: '정격 대비 118%', threshold: '110%', img: 'snap-ups-thermal', rgb: 'snap-ups-thermal', progress: 100, note: '부하 분산 후 정상',
          history: [{ t: '07:48:15', who: '전력감시(EPMS)', text: '분전반 UPS-B 과전류' }, { t: '07:48:17', who: '시스템', text: '이벤트 접수' }, { t: '07:50:02', who: '한지민', text: '대응 출동 지시 — R-04' }, { t: '08:15:40', who: '한지민', text: '조치 완료 — 부하 분산 후 정상' }] },
        { id: 'EV-1206-008', type: '열 이상', icon: 'temp', floor: '2F', loc: '2F 랙 A-12 후면', risk: 'caution', state: 'resolved', time: '03:20', detector: 'R-01 열화상 카메라', robot: 'R-01', value: '43.1℃', threshold: '40℃', img: 'thermal-rack-b07', rgb: 'rgb-rack-b07', progress: 100, note: '팬 속도 조정 후 38℃',
          history: [{ t: '03:20:44', who: 'R-01 순찰 1호기', text: '열화상 탐지 — 43.1℃' }, { t: '03:20:46', who: '시스템', text: '이벤트 접수' }, { t: '03:31:10', who: '한지민', text: '조치 완료 — 팬 속도 조정' }] }
      ],
      robots: [
        { id: 'R-01', name: '순찰 1호기', state: 'patrol', battery: 78, floor: '2F', loc: '2F A열', x: 700, y: 224, comm: 95, latency: 105, warn: '', controller: 'park', spark: [92, 90, 88, 86, 84, 82, 81, 80, 79, 78] },
        { id: 'R-02', name: '순찰 2호기', state: 'patrol', battery: 64, floor: '2F', loc: '2F C열', x: 940, y: 464, comm: 92, latency: 110, warn: '', controller: '', spark: [88, 85, 82, 79, 76, 73, 70, 68, 66, 64] },
        { id: 'R-03', name: '순찰 3호기', state: 'idle', battery: 91, floor: '2F', loc: '2F 대기 구역', x: 470, y: 680, comm: 98, latency: 96, warn: '', controller: '', spark: [70, 74, 78, 82, 85, 88, 90, 91, 91, 91] },
        { id: 'R-04', name: '순찰 4호기', state: 'charging', battery: 23, floor: '1F', loc: '1F 충전 스테이션', x: 490, y: 668, comm: 97, latency: 101, warn: '', controller: '', spark: [60, 52, 44, 36, 28, 19, 15, 17, 20, 23] },
        { id: 'R-05', name: '순찰 5호기', state: 'error', battery: 55, floor: '1F', loc: '1F 배터리실 앞', x: 920, y: 410, comm: 88, latency: 140, warn: '라이다 이상', controller: '', spark: [80, 77, 74, 70, 66, 62, 58, 56, 55, 55] },
        { id: 'R-06', name: '순찰 6호기', state: 'offline', battery: 41, floor: '1F', loc: '1F 전력실', x: 600, y: 290, comm: 0, latency: null, warn: '통신 장애', controller: '', lastSeen: '12분 전', spark: [66, 62, 58, 55, 52, 49, 46, 43, 41, 41] }
      ],
      commands: [
        { t: '14:48:20', robot: 'R-02', text: '순찰 시작 — 경로 B', by: '김도윤', status: 'done' },
        { t: '14:20:03', robot: 'R-02', text: '지정 위치 이동 — 2F C열', by: '박지훈', status: 'done' },
        { t: '13:09:31', robot: 'R-02', text: '대응 출동 — 랙 D-03', by: '이서연', status: 'done' }
      ],
      quote: { area: 3000, robots: 3, hours: '24', months: 12, savedAt: '' },
      reports: [
        { id: 'RP-1205', kind: '이벤트 대응 결과', period: '2026-12-05', author: '김도윤', state: 'approved', updated: '12-05 18:20', log: ['12-05 17:40 작성 김도윤', '12-05 17:55 검토 요청', '12-05 18:20 승인 최유나'] },
        { id: 'RP-W49', kind: '주간 운영보고서', period: '2026-11-30 ~ 12-06', author: '이서연', state: 'review', updated: '12-06 09:10', log: ['12-06 08:40 작성 이서연', '12-06 09:10 검토 요청'] },
        { id: 'RP-W48', kind: '주간 운영보고서', period: '2026-11-23 ~ 11-29', author: '이서연', state: 'published', updated: '11-30 10:02', log: ['11-30 09:00 작성', '11-30 09:20 검토 요청', '11-30 09:48 승인', '11-30 10:02 발행'] },
        { id: 'RP-2611', kind: '월간 운영보고서', period: '2026-11', author: '김도윤', state: 'published', updated: '12-01 11:30', log: ['12-01 09:30 작성', '12-01 10:10 검토 요청', '12-01 11:05 승인', '12-01 11:30 발행'] },
        { id: 'RP-SQ4', kind: '중대재해 예방 보고서', period: '2026년 4분기(중간)', author: '최유나', state: 'draft', updated: '12-04 16:00', log: ['12-04 16:00 작성 최유나'] }
      ],
      reportSeq: 1,
      schedules: [],
      safety: [
        { id: 'S1', col: 'assess', title: '배터리실 로봇 진입 시 열폭주 위험', risk: 'high', owner: '최유나', due: '12-12', checks: [['배터리 랙 온도 기준 재설정', false], ['로봇 진입 제한구역 검토', false]] },
        { id: 'S2', col: 'assess', title: '안전교육 — 로봇 동선 내 작업자 충돌 예방', risk: 'caution', owner: '정민수', due: '12-10', img: 'safety-training', checks: [['2F 작업자 12명 교육', false]] },
        { id: 'S3', col: 'action', title: '고전압 분전반 주변 접근 제한 표지', risk: 'high', owner: '정민수', due: '12-09', checks: [['표지 6개 부착', true], ['평면도 위험구역 반영', false]] },
        { id: 'S4', col: 'action', title: '비상조치 훈련 — 화재 시 대피 경로', risk: 'caution', owner: '오세훈', due: '12-15', img: 'safety-drill', checks: [['대피 경로 로봇 안내 시나리오', true], ['훈련 결과 기록', false]] },
        { id: 'S5', col: 'done', title: '랙 열 통로 바닥 케이블 정리', risk: 'caution', owner: '한지민', due: '12-02', checks: [['C·D열 정리', true], ['사진 기록', true]] },
        { id: 'S6', col: 'done', title: '항온항습기 하부 누수 센서 추가 설치', risk: 'caution', owner: '정민수', due: '11-28', checks: [['CRAC-1~3 하부 설치', true]] }
      ],
      users: [
        { id: 'u1', name: '김도윤', title: '관제 책임자', role: 'lead', admin: true, avatar: 'avatar-01', sites: ['pg1', 'gs2'], active: true },
        { id: 'u2', name: '이서연', title: '관제 운영자', role: 'operator', admin: false, avatar: 'avatar-02', sites: ['pg1'], active: true },
        { id: 'u3', name: '박지훈', title: '관제 운영자', role: 'operator', admin: false, avatar: 'avatar-03', sites: ['pg1'], active: true },
        { id: 'u4', name: '최유나', title: '운영 관리자', role: 'admin', admin: true, avatar: 'avatar-04', sites: ['pg1', 'gs2', 'pt1', 'sd1'], active: true },
        { id: 'u5', name: '정민수', title: '시설 담당', role: 'viewer', admin: false, avatar: 'avatar-05', sites: ['pg1'], active: true },
        { id: 'u6', name: '한지민', title: '관제 운영자', role: 'operator', admin: false, avatar: 'avatar-06', sites: ['pg1', 'gs2'], active: true },
        { id: 'u7', name: '오세훈', title: '보안 담당', role: 'operator', admin: false, avatar: 'avatar-07', sites: ['pg1'], active: true },
        { id: 'u8', name: '윤하은', title: '고객사 담당(가람클라우드)', role: 'viewer', admin: false, avatar: 'avatar-08', sites: ['pg1'], active: true }
      ],
      sites: [
        { id: 'pg1', client: '가람클라우드(가상)', name: '판교 제1센터', addr: '경기 성남시 분당구(가상 주소)', area: 3000, robots: 6, sensors: 48, status: 'on' },
        { id: 'gs2', client: '가람클라우드(가상)', name: '가산 제2센터', addr: '서울 금천구(가상 주소)', area: 2200, robots: 4, sensors: 36, status: 'on' },
        { id: 'pt1', client: '누리데이터(가상)', name: '평택 DR센터', addr: '경기 평택시(가상 주소)', area: 1800, robots: 3, sensors: 28, status: 'on' },
        { id: 'sd1', client: '다온IDC(가상)', name: '송도 엣지센터', addr: '인천 연수구(가상 주소)', area: 900, robots: 2, sensors: 16, status: 'build' }
      ],
      maintenance: [
        { d: '2026-12-03', robot: 'R-05', kind: '정기 점검', text: '라이다 센서 오염 — 세척 후 재보정 예정', by: '정민수' },
        { d: '2026-11-28', robot: 'R-02', kind: '부품 교체', text: '왼쪽 앞다리 관절 패드 교체', by: '정민수' },
        { d: '2026-11-20', robot: 'R-04', kind: '배터리 점검', text: '배터리 셀 편차 2% — 정상', by: '정민수' },
        { d: '2026-11-14', robot: 'R-01', kind: '정기 점검', text: '열화상 카메라 보정', by: '정민수' }
      ],
      floor: null,
      floorDraft: null,
      settings: { siteName: '판교 제1센터', tz: 'Asia/Seoul (UTC+9)', refresh: '5', alerts: { critical: [1, 1, 1], high: [1, 1, 0], caution: [1, 0, 0], info: [1, 0, 0] }, tCaution: 40, tHigh: 45, tCritical: 60, retention: '180', pwPolicy: '10자 이상 · 영문·숫자·기호', session: 30, ips: '10.20.0.0/16\n192.168.10.0/24' },
      integrations: { acs: { ms: [12, 31, 48, 96], last: '14:58:02' }, fire: { ms: [8, 22, 30, 61], last: '14:58:10' }, epms: { ms: null, last: '14:40:11', timeout: false } }
    };
  }

  function floorSeed() {
    return {
      zones: [
        { id: 'z-ups', floor: '2F', name: 'UPS 전기실(고전압)', type: 'hazard', x: 1130, y: 420, w: 210, h: 170 },
        { id: 'z-gate', floor: '2F', name: '출입구 C 전실', type: 'normal', x: 1130, y: 620, w: 210, h: 100 },
        { id: 'z-wait', floor: '2F', name: '대기 구역', type: 'normal', x: 410, y: 620, w: 130, h: 100 },
        { id: 'z-power', floor: '1F', name: '전력실', type: 'hazard', x: 420, y: 90, w: 330, h: 270 },
        { id: 'z-battery', floor: '1F', name: '배터리실', type: 'hazard', x: 780, y: 90, w: 280, h: 270 },
        { id: 'z-crac', floor: '1F', name: '항온항습기 구역', type: 'normal', x: 1090, y: 90, w: 250, h: 170 },
        { id: 'z-charge', floor: '1F', name: '충전 스테이션', type: 'normal', x: 420, y: 600, w: 160, h: 110 }
      ],
      checkpoints: [
        { id: 'cp1', floor: '2F', x: 500, y: 224 }, { id: 'cp2', floor: '2F', x: 1090, y: 224 }, { id: 'cp3', floor: '2F', x: 1090, y: 344 }, { id: 'cp4', floor: '2F', x: 500, y: 344 },
        { id: 'cp5', floor: '2F', x: 500, y: 464 }, { id: 'cp6', floor: '2F', x: 1090, y: 464 }, { id: 'cp7', floor: '2F', x: 1090, y: 584 }, { id: 'cp8', floor: '2F', x: 500, y: 584 },
        { id: 'cp9', floor: '1F', x: 600, y: 410 }, { id: 'cp10', floor: '1F', x: 920, y: 410 }, { id: 'cp11', floor: '1F', x: 1210, y: 410 }
      ],
      extraRacks: [],
      background: ''
    };
  }

  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || s.v !== VER) s = seed();
    if (!s.floor) s.floor = floorSeed();
    if (!s.floorDraft) s.floorDraft = JSON.parse(JSON.stringify(s.floor));
    return s;
  }
  var state = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 저장 공간 부족: 메모리 상태만 유지 */ } }

  function session() {
    var raw = localStorage.getItem(SKEY);
    if (raw === null) return ACCOUNTS.doyun;                // 처음 열면 샘플 계정으로 로그인된 상태
    try { var o = JSON.parse(raw); return o && o.user ? ACCOUNTS[o.user] || null : null; } catch (e) { return ACCOUNTS.doyun; }
  }
  function setSession(id) { localStorage.setItem(SKEY, JSON.stringify({ user: id || null })); }
  function login(email, pw) {
    var e = String(email || '').trim().toLowerCase();
    for (var k in ACCOUNTS) if (ACCOUNTS[k].email === e && pw === PASSWORD) { setSession(k); return ACCOUNTS[k]; }
    return null;
  }
  function resetAll() {
    Object.keys(localStorage).forEach(function (k) { if (k.indexOf('w159941.') === 0) localStorage.removeItem(k); });
  }

  function now() { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function nowS() { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function ev(id) { for (var i = 0; i < state.events.length; i++) if (state.events[i].id === id) return state.events[i]; return null; }
  function robot(id) { for (var i = 0; i < state.robots.length; i++) if (state.robots[i].id === id) return state.robots[i]; return null; }
  function openEvents() { return state.events.filter(function (e) { return e.state !== 'resolved'; }); }
  function focusEvent() {           // 가장 먼저 손댈 이벤트: 접수 상태 중 위험등급 순, 없으면 대응 출동 중 위험등급 순
    var o = openEvents().slice().sort(function (a, b) {
      var sa = a.state === 'new' ? 0 : 1, sb = b.state === 'new' ? 0 : 1;
      return sa - sb || RISK[a.risk].order - RISK[b.risk].order || (a.time < b.time ? 1 : -1);
    });
    return o[0] || null;
  }

  root.DB = {
    state: function () { return state; }, save: save, ACCOUNTS: ACCOUNTS, RISK: RISK, EV_STATE: EV_STATE, ROBOT_STATE: ROBOT_STATE, REPORT_STATE: REPORT_STATE,
    session: session, setSession: setSession, login: login, resetAll: resetAll, now: now, nowS: nowS, pad: pad,
    ev: ev, robot: robot, openEvents: openEvents, focusEvent: focusEvent, floorSeed: floorSeed
  };
})(window);
