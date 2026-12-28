/* 모아관제 샘플 데이터 — 한 벌의 기록(현장·공간·설비·포인트·원본·원본 항목·경보·이력)을 결정적으로 만들고,
 * 화면의 모든 건수·상태·값은 이 기록에서 계산한다(화면마다 따로 적은 숫자 없음).
 * 기준 시각 2026-12-28 14:05:00 KST + 실제 경과 시간(첫 열람 시각을 state.clockStart에 저장). */
(function (root) {
  'use strict';
  var MOA = root.MOA = root.MOA || {};
  var SEC = 1000, MIN = 60 * SEC, H = 60 * MIN, D = 24 * H;
  var BASE = Date.UTC(2026, 11, 28, 5, 5, 0); // 14:05 KST
  var KEY = 'w160329.moa.v1';
  MOA.KEY = KEY; MOA.BASE = BASE; MOA.MIN = MIN; MOA.H = H; MOA.D = D;

  // ---------- 결정적 난수 ----------
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = typeof seed === 'string' ? hash(seed) : seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function noise(id, bucket) { return rng(hash(id) ^ Math.imul(bucket | 0, 2654435761))() * 2 - 1; }
  // 부드러운 흔들림: 5분 마디 사이를 이어 붙인다
  function smooth(id, t) { var b = t / (5 * MIN), i = Math.floor(b), f = b - i, u = f * f * (3 - 2 * f); return noise(id, i) * (1 - u) + noise(id, i + 1) * u; }
  MOA.rng = rng; MOA.hash = hash;

  // ---------- 시각 ----------
  function kparts(t) { var d = new Date(t + 9 * H); return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds() }; }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  MOA.kparts = kparts;
  MOA.fmtDT = function (t) { var k = kparts(t); return k.y + '-' + p2(k.mo) + '-' + p2(k.d) + ' ' + p2(k.h) + ':' + p2(k.mi); };
  MOA.fmtT = function (t) { if (t == null) return '—'; var k = kparts(t); return p2(k.h) + ':' + p2(k.mi); };
  MOA.fmtTS = function (t) { if (t == null) return '—'; var k = kparts(t); return p2(k.h) + ':' + p2(k.mi) + ':' + p2(k.s); };
  MOA.fmtD = function (t) { var k = kparts(t); return k.y + '-' + p2(k.mo) + '-' + p2(k.d); };
  MOA.dayKey = function (t) { var k = kparts(t); return k.y * 10000 + k.mo * 100 + k.d; };
  MOA.dayStart = function (t) { var k = kparts(t); return Date.UTC(k.y, k.mo - 1, k.d, 0, 0, 0) - 9 * H; };
  MOA.fmtDur = function (ms) {
    ms = Math.max(0, ms); var m = Math.floor(ms / MIN);
    if (m < 1) return Math.max(1, Math.round(ms / SEC)) + '초';
    if (m < 60) return m + '분';
    var h = Math.floor(m / 60); m = m % 60;
    if (h < 24) return h + '시간' + (m ? ' ' + m + '분' : '');
    var d = Math.floor(h / 24); h = h % 24; return d + '일' + (h ? ' ' + h + '시간' : '');
  };
  function at(day, hh, mm, ss) { return Date.UTC(2026, 11, day, hh, mm, ss || 0) - 9 * H; } // KST 12월 day일
  MOA.at = at;

  // ---------- 측정 종류(단위·자릿수·정상 범위) ----------
  var KINDS = {
    sat: { name: '급기 온도', unit: '℃', dec: 1, lo: 26, hi: 30, base: 28, amp: 1.1, nz: 0.25 },
    rat: { name: '환기 온도', unit: '℃', dec: 1, lo: 20, hi: 23, base: 21.6, amp: 0.6, nz: 0.2 },
    rh: { name: '실내 습도', unit: '%', dec: 0, lo: 25, hi: 40, base: 31, amp: 4, nz: 1.5 },
    fdp: { name: '필터 차압', unit: 'Pa', dec: 0, lo: 120, hi: 250, base: 176, amp: 3, nz: 2.5 },
    fan: { name: '팬 운전', unit: '', dec: 0, enumv: true },
    fspd: { name: '급기 팬 속도', unit: '%', dec: 0, lo: 40, hi: 80, base: 61, amp: 9, nz: 2.5 },
    bst: { name: '공급 온도', unit: '℃', dec: 1, lo: 60, hi: 75, base: 68.2, amp: 2.6, nz: 0.4 },
    brt: { name: '환수 온도', unit: '℃', dec: 1, lo: 45, hi: 60, base: 53.4, amp: 2.2, nz: 0.4 },
    bpr: { name: '압력', unit: 'kPa', dec: 0, lo: 150, hi: 250, base: 197, amp: 11, nz: 3 },
    lvl: { name: '집수정 수위', unit: '%', dec: 0, lo: 20, hi: 80 },
    prun: { name: '운전', unit: '', dec: 0, enumv: true },
    kw: { name: '유효전력', unit: 'kW', dec: 1 },
    kwmax: { name: '최대 수요 전력', unit: 'kW', dec: 1 },
    kwh: { name: '누적 전력량', unit: 'kWh', dec: 0 },
    pf: { name: '역률', unit: 'PF', dec: 2, lo: 0.9, hi: 0.99, base: 0.952, amp: 0.012, nz: 0.006 },
    co2: { name: 'CO₂', unit: 'ppm', dec: 0, lo: 450, hi: 1000, base: 690, amp: 170, nz: 40 },
    pm25: { name: 'PM2.5', unit: 'µg/m³', dec: 0, lo: 5, hi: 35, base: 17, amp: 7, nz: 3 },
    vrun: { name: '운전', unit: '', dec: 0, enumv: true },
    vdp: { name: '차압', unit: 'Pa', dec: 0, lo: 20, hi: 60, base: 41, amp: 6, nz: 2 },
    crun: { name: '운전', unit: '', dec: 0, enumv: true }
  };
  MOA.KINDS = KINDS;
  // 단위 → 측정 종류 무리(검산·매핑 단위 선택용)
  MOA.UNIT_GROUP = { '℃': 'temp', '%': 'ratio', 'Pa': 'press', 'kPa': 'press', 'kW': 'power', 'W': 'power', 'kWh': 'energy', 'Wh': 'energy', 'MWh': 'energy', 'PF': 'pf', 'ppm': 'gas', 'µg/m³': 'dust', '': 'state' };
  MOA.KIND_GROUP = { sat: 'temp', rat: 'temp', bst: 'temp', brt: 'temp', rh: 'ratio', fspd: 'ratio', lvl: 'ratio', fdp: 'press', vdp: 'press', bpr: 'press', kw: 'power', kwmax: 'power', kwh: 'energy', pf: 'pf', co2: 'gas', pm25: 'dust', fan: 'state', prun: 'state', vrun: 'state', crun: 'state' };
  MOA.UNIT_DEC = { '℃': 1, '%': 0, 'Pa': 0, 'kPa': 0, 'kW': 1, 'W': 0, 'kWh': 0, 'Wh': 0, 'MWh': 2, 'PF': 2, 'ppm': 0, 'µg/m³': 0 };

  // ---------- 고정 구성 ----------
  function seedStatic() {
    var sites = [
      { id: 'HB-UG', name: '한빛 중앙지하상가', short: '중앙지하상가', floors: [{ id: 'B1', name: '지하 1층' }, { id: 'B2', name: '지하 2층' }], contract: 500 },
      { id: 'HB-HALL', name: '한빛시 시민회관', short: '시민회관', floors: [{ id: '1F', name: '1층' }, { id: 'B1', name: '지하 1층' }], contract: 300 },
      { id: 'HB-TC', name: '한빛 환승센터', short: '환승센터', floors: [{ id: 'B1', name: '지하 1층' }, { id: '1F', name: '1층' }], contract: 350 }
    ];
    var spaces = [
      { id: 'UG-B1', site: 'HB-UG', floor: 'B1', name: 'B1 상가 통로' },
      { id: 'UG-B2', site: 'HB-UG', floor: 'B2', name: 'B2 상가 통로' },
      { id: 'UG-MR', site: 'HB-UG', floor: 'B2', name: 'B2 기계실' },
      { id: 'UG-ER', site: 'HB-UG', floor: 'B2', name: '전기실' },
      { id: 'HL-LB', site: 'HB-HALL', floor: '1F', name: '1층 로비' },
      { id: 'HL-AU', site: 'HB-HALL', floor: '1F', name: '대공연장' },
      { id: 'HL-MR', site: 'HB-HALL', floor: 'B1', name: 'B1 기계실' },
      { id: 'TC-CC', site: 'HB-TC', floor: 'B1', name: 'B1 대합실' },
      { id: 'TC-VR', site: 'HB-TC', floor: 'B1', name: 'B1 환기실' },
      { id: 'TC-PF', site: 'HB-TC', floor: '1F', name: '1층 승차장' }
    ];
    // 설비 18
    var E = function (id, name, type, space, source, img, kinds) { return { id: id, name: name, type: type, space: space, source: source, img: img, kinds: kinds }; };
    var AHU = ['sat', 'rat', 'rh', 'fdp', 'fan', 'fspd'];
    var equipment = [
      E('EQ-UG-AHU1', '공조기 AHU-1', '공조기', 'UG-MR', 'S1', 'eq-ahu', AHU),
      E('EQ-UG-AHU2', '공조기 AHU-2', '공조기', 'UG-MR', 'S1', 'eq-ahu', AHU),
      E('EQ-HL-AHU1', '공조기 AHU-1', '공조기', 'HL-MR', 'S1', 'eq-ahu', AHU),
      E('EQ-HL-AHU2', '공조기 AHU-2', '공조기', 'HL-MR', 'S1', 'eq-ahu', AHU),
      E('EQ-HL-BLR', '온수 보일러', '보일러', 'HL-MR', 'S1', 'eq-boiler', ['bst', 'brt', 'bpr']),
      E('EQ-UG-PMP1', '배수펌프 1', '배수펌프', 'UG-MR', 'S1', 'eq-pump', ['lvl', 'prun']),
      E('EQ-UG-PMP2', '배수펌프 2', '배수펌프', 'UG-MR', 'S1', 'eq-pump', ['lvl', 'prun']),
      E('EQ-UG-CH1', '냉동기 1', '냉동기', 'UG-MR', 'S1', 'eq-chiller', ['crun']),
      E('EQ-UG-SWG1', '수배전반 1', '수배전반', 'UG-ER', 'S2', 'eq-switchgear', ['kw', 'kwmax', 'kwh', 'pf']),
      E('EQ-HL-SWG1', '수배전반 1', '수배전반', 'HL-MR', 'S2', 'eq-switchgear', ['kw', 'kwmax', 'kwh', 'pf']),
      E('EQ-TC-SWG1', '수배전반 1', '수배전반', 'TC-VR', 'S2', 'eq-switchgear', ['kw', 'kwmax', 'kwh', 'pf']),
      E('EQ-UG-DB1', '분전반 B1', '분전반', 'UG-ER', 'S2', 'eq-panel', ['kw', 'kwh']),
      E('EQ-HL-DB1', '분전반 L1', '분전반', 'HL-LB', 'S2', 'eq-panel', ['kw', 'kwh']),
      E('EQ-UG-ENV1', '공기질 센서 B1-01', '공기질 센서', 'UG-B1', 'S3', 'eq-airsensor', ['co2', 'pm25']),
      E('EQ-UG-ENV3', '공기질 센서 B2-03', '공기질 센서', 'UG-B2', 'S3', 'eq-airsensor', ['co2', 'pm25']),
      E('EQ-TC-ENV1', '공기질 센서 1F-01', '공기질 센서', 'TC-PF', 'S3', 'eq-airsensor', ['co2', 'pm25']),
      E('EQ-TC-FAN1', '급배기 환기팬 1', '환기팬', 'TC-VR', 'S4', 'eq-fan', ['vrun', 'vdp']),
      E('EQ-TC-FAN2', '급배기 환기팬 2', '환기팬', 'TC-VR', 'S4', 'eq-fan', ['vrun', 'vdp'])
    ];
    // 포인트 58
    var KSUF = { sat: 'SAT', rat: 'RAT', rh: 'RH', fdp: 'FDP', fan: 'FAN', fspd: 'FSPD', bst: 'SUP', brt: 'RET', bpr: 'PRS', lvl: 'LVL', prun: 'RUN', kw: 'KW', kwmax: 'KWMAX', kwh: 'KWH', pf: 'PF', co2: 'CO2', pm25: 'PM25', vrun: 'RUN', vdp: 'DP', crun: 'RUN' };
    var points = [];
    equipment.forEach(function (e) {
      e.kinds.forEach(function (k) {
        var K = KINDS[k];
        points.push({ id: 'P-' + e.id.slice(3) + '-' + KSUF[k], eq: e.id, kind: k, name: K.name, unit: K.unit, source: e.source, item: null });
      });
      delete e.kinds;
    });
    return { sites: sites, spaces: spaces, equipment: equipment, points: points };
  }

  function seedSources() {
    return [
      { id: 'S1', name: '기계설비 BMS', type: 'db', typeName: '읽기 전용 DB 뷰', period: 60, verify: true,
        conn: { method: '읽기 전용 계정 + 제공 뷰 조회', driver: 'PostgreSQL JDBC 호환 드라이버(pg)', version: 'PostgreSQL 14.10', address: 'bms-db.hanbit.local:5432 / bms', account: 'moa_reader (SELECT 권한만)', target: '뷰 v_bms_point_latest' },
        store: { out: 'ts_point_value (시계열), ev_point_event (이벤트)', tz: '원본 KST → 저장 UTC, 표시 KST', dup: '같은 포인트·같은 측정 시각은 첫 값만 저장' },
        status: 'run', since: at(20, 10, 12), pausedAt: null, gaps: [], lastFile: null },
      { id: 'S2', name: '전력 계측 API', type: 'http', typeName: 'HTTP JSON API', period: 60, verify: true,
        conn: { method: 'HTTPS GET 폴링(토큰 헤더)', driver: '내장 HTTP 수집기 + JSON 경로 매핑', version: 'API v1', address: 'https://meter-api.hanbit.local/api/v1/meters/latest', account: 'Bearer 토큰(관리 화면에서 교체)', target: '응답 $.meters[*] → id·ts·value·q' },
        store: { out: 'ts_point_value (시계열)', tz: '원본 ISO 8601(+09:00) → 저장 UTC', dup: '같은 측정 시각 값 재수신 시 폐기·처리 기록' },
        status: 'run', since: at(20, 14, 30), pausedAt: null, gaps: [], lastFile: null },
      { id: 'S3', name: '공기질 센서 CSV', type: 'csv', typeName: 'CSV 파일', period: 300, verify: false,
        conn: { method: 'SFTP 폴더 정기 수신(5분)', driver: '내장 CSV 수집기', version: 'UTF-8, 쉼표 구분, 머리줄 1행', address: 'sftp://env-gw.hanbit.local/inbox/env/*.csv', account: 'env_upload (폴더 읽기 전용)', target: '열 ts(UTC)·sensor_id·co2_ppm·pm25_ugm3·pm10_ugm3' },
        store: { out: 'ts_point_value (시계열)', tz: '원본 UTC → 표시 KST(+9시간)', dup: '늦게 온 파일의 과거 값은 이력에만 반영, 최신값은 바꾸지 않음' },
        status: 'run', since: at(21, 9, 0), pausedAt: null, gaps: [], lastFile: BASE - 11 * MIN },
      { id: 'S4', name: '환기 Modbus 게이트웨이', type: 'modbus', typeName: 'Modbus TCP', period: 30, verify: false,
        conn: { method: 'Modbus TCP 폴링(홀딩 레지스터 읽기 전용)', driver: '내장 Modbus 수집기', version: 'Modbus TCP, 유닛 1~4', address: '10.20.4.11:502', account: '— (게이트웨이 IP 허용 목록)', target: '레지스터 40001~40004' },
        store: { out: 'ts_point_value (시계열)', tz: '수집 서버 시각(KST)으로 측정 시각 기록', dup: '30초 주기, 같은 시각 값은 첫 값만 저장' },
        status: 'down', since: at(22, 10, 12), downAt: at(28, 13, 42), pausedAt: null, gaps: [{ from: at(26, 3, 12), to: at(26, 3, 35) }], lastFile: null }
    ];
  }

  // 원본 항목 61 = 매핑됨 57 + 미매핑 3 + 충돌 1
  function seedItems(points) {
    var items = [];
    var raw = {
      sat: ['SAT_X10', '℃×10', 0.1], rat: ['RAT_X10', '℃×10', 0.1], rh: ['RH', '%', 1], fdp: ['FILTER_DP', 'Pa', 1], fan: ['FAN_ST', '0/1', 1], fspd: ['FAN_SPD', '%', 1],
      bst: ['SUP_T_X10', '℃×10', 0.1], brt: ['RET_T_X10', '℃×10', 0.1], bpr: ['PRESS', 'kPa', 1], lvl: ['SUMP_LVL', '%', 1], prun: ['RUN_ST', '0/1', 1], crun: ['RUN_ST', '0/1', 1],
      kw: ['KW', 'kW', 1], kwmax: ['KW_DMD_MAX', 'kW', 1], kwh: ['TOTAL_KWH', 'kWh', 1], pf: ['PF', 'PF', 1],
      co2: ['co2_ppm', 'ppm', 1], pm25: ['pm25_ugm3', 'µg/m³', 1], vrun: ['HR', '0/1', 1], vdp: ['HR', 'Pa×10', 0.1]
    };
    var reg = 40001;
    points.forEach(function (p) {
      if (p.id === 'P-UG-DB1-KWH') return; // 포인트만 등록, 원본 항목 미연결
      var r = raw[p.kind], tag = p.eq.slice(3).replace(/-/g, '_');
      var name;
      if (p.source === 'S1') name = tag + '_' + r[0];
      else if (p.source === 'S2') name = 'EM_' + tag.replace(/^(UG|HL|TC)_/, '$1_') + '_' + r[0];
      else if (p.source === 'S3') name = p.eq.replace('EQ-', '').replace('UG-ENV1', 'ENV-UG-B1-01').replace('UG-ENV3', 'ENV-UG-B2-03').replace('TC-ENV1', 'ENV-TC-1F-01') + '.' + r[0];
      else name = 'HR' + (reg++);
      var it = { id: name, source: p.source, rawUnit: r[1], point: p.id, status: 'mapped', unit: p.unit, scale: r[2], tz: p.source === 'S3' ? 'UTC' : 'KST', quality: p.source === 'S1' ? 'GOOD→Q-00, BAD→Q-11, UNCERTAIN→Q-13' : p.source === 'S2' ? 'q=0→Q-00, q=1→Q-11' : p.source === 'S3' ? '빈 값→Q-11' : '예외 응답→Q-11', mappedAt: p.source === 'S4' ? at(22, 10, 40) : at(21, 11, 0) };
      p.item = it.id;
      items.push(it);
    });
    items.push({ id: 'EM_B1_TOTAL_WH', source: 'S2', rawUnit: 'Wh', point: null, status: 'unmapped', unit: '', scale: 1, tz: 'KST', quality: 'q=0→Q-00, q=1→Q-11', rawSample: 41250000, mappedAt: null, firstSeen: at(28, 8, 55) });
    items.push({ id: 'EM_B1_PF_X100', source: 'S2', rawUnit: 'PF×100', point: null, status: 'unmapped', unit: '', scale: 1, tz: 'KST', quality: 'q=0→Q-00, q=1→Q-11', rawSample: 94, mappedAt: null, firstSeen: at(28, 8, 55) });
    items.push({ id: 'ENV-UG-B2-03.pm10_ugm3', source: 'S3', rawUnit: 'µg/m³', point: null, status: 'unmapped', unit: '', scale: 1, tz: 'UTC', quality: '빈 값→Q-11', rawSample: 38, mappedAt: null, firstSeen: at(27, 16, 20) });
    items.push({ id: 'EM_UG_AHU1_INV_SPD', source: 'S2', rawUnit: '%', point: null, target: 'P-UG-AHU1-FSPD', status: 'conflict', unit: '%', scale: 1, tz: 'KST', quality: 'q=0→Q-00, q=1→Q-11', rawSample: 63, mappedAt: null, firstSeen: at(27, 14, 2) });
    return items;
  }

  var USERS = [
    { id: 'admin01', name: '김서윤', role: 'admin', email: 'seoyun.kim@moa-sample.kr', avatar: 'avatar-kim', team: '관제 운영팀' },
    { id: 'ops01', name: '박도현', role: 'ops', email: 'dohyun.park@moa-sample.kr', avatar: 'avatar-park', team: '관제 운영팀' },
    { id: 'ops02', name: '이하은', role: 'ops', email: 'haeun.lee@moa-sample.kr', avatar: null, team: '관제 운영팀' },
    { id: 'ops03', name: '정민재', role: 'ops', email: 'minjae.jung@moa-sample.kr', avatar: null, team: '야간 관제' },
    { id: 'admin02', name: '최유나', role: 'admin', email: 'yuna.choi@moa-sample.kr', avatar: null, team: '연동 담당' },
    { id: 'view01', name: '한지석', role: 'viewer', email: 'jiseok.han@moa-sample.kr', avatar: null, team: '한빛시 시설과' }
  ];
  MOA.ROLE_NAME = { admin: '관리자', ops: '운영자', viewer: '조회자' };
  MOA.MENUS = [
    { id: 'home', name: '관제 현황', page: 'ops' }, { id: 'equipment', name: '설비', page: 'ops' }, { id: 'points', name: '포인트', page: 'ops' },
    { id: 'alarms', name: '경보', page: 'ops' }, { id: 'alarm-act', name: '경보 처리(확인·조치·해제)', page: 'ops' }, { id: 'history', name: '운영 이력', page: 'ops' }, { id: 'space', name: '공간', page: 'ops' },
    { id: 'sources', name: '데이터 원본', page: 'admin' }, { id: 'mapping', name: '항목 매핑', page: 'admin' }, { id: 'collection', name: '수집 상태', page: 'admin' }, { id: 'roles', name: '권한', page: 'admin' }
  ];
  function seedRoles() {
    var r = { admin: {}, ops: {}, viewer: {} };
    MOA.MENUS.forEach(function (m) {
      r.admin[m.id] = true;
      r.ops[m.id] = m.page === 'ops';
      r.viewer[m.id] = m.page === 'ops' && m.id !== 'alarm-act';
    });
    return r;
  }

  // ---------- 사건 → 경보·추이·처리 기록·운영 이력(한 기록에서 함께 만든다) ----------
  // over: 값이 경보 상한을 넘는 구간(추이 값에 그대로 더해짐) · range: 범위 밖 값(오류 Q-12, 저장 보류)
  // srcLate: CSV 파일 지연(마지막 파일 + 15분에 경보) · srcDown: 원본 연결 끊김
  var HANDLERS = { night: ['ops03'], day: ['ops01', 'ops02'], eve: ['ops02', 'ops03'] };
  function shiftOf(t) { var h = kparts(t).h; return h < 9 ? 'night' : h < 18 ? 'day' : 'eve'; }
  var S3_OFF = ((BASE - 11 * MIN) % (5 * MIN) + 5 * MIN) % (5 * MIN); // S3 파일 시각(5분 간격)
  function stepOf(p) { return p.source === 'S3' ? 5 * MIN : MIN; }
  function gridUp(p, t) { var s = stepOf(p), off = p.source === 'S3' ? S3_OFF : 0; return Math.ceil((t - off) / s) * s + off; }
  function cross(p, a, b, pred) { for (var t = gridUp(p, a), s = stepOf(p); t <= b; t += s) { if (pred(MOA.valueAt(p, t))) return t; } return null; }
  var ACT_NOTE = {
    co2: ['site-check', '급기 댐퍼 개도 30%→60% 조정, 환기량 증가'],
    fdp: ['site-check', '프리필터 오염 확인 — 프리필터 교체'],
    lvl: ['site-check', '배수펌프 수동 기동, 교대 운전 설정'],
    kw: ['config', '공조기 순차 운전으로 전환해 수요 전력 분산'],
    range: ['source-check', '센서 배선 접촉 불량 조치'],
    late: ['source-check', 'CSV 송신 서버 담당에게 재전송 요청'],
    down: ['source-check', '게이트웨이 전원 재투입']
  };
  function overText(p, v, thr, dec) {
    var f = function (x) { return MOA.fmtNum(x, x === v ? dec : KINDS[p.kind].dec); };
    if (p.kind === 'kw') { return '유효전력 ' + f(v) + ' kW — 기준 ' + f(thr) + ' kW 초과'; }
    if (p.kind === 'fdp') return '필터 차압 ' + f(v) + ' Pa — 기준 ' + f(thr) + ' Pa 초과';
    if (p.kind === 'lvl') return '집수정 수위 ' + f(v) + '% — 상한 ' + f(thr) + '% 초과';
    return KINDS[p.kind].name + ' ' + f(v) + ' ' + p.unit + ' — 상한 ' + f(thr) + ' ' + p.unit + ' 초과';
  }
  var RANGE_VALID = { '℃': '유효 0~150 ℃', '%': '유효 0~100%', 'PF': '유효 0~1', 'ppm': '센서 초기화 값' };

  function seedEvents(st) {
    var INC = st.incidents = [], A = [], PROC = [];
    index(st);
    var r = rng('events-v2'), hc = 0;
    var ri = function (a, b) { return a + Math.floor(r() * (b - a + 1)); };
    var who = function (t) { var l = HANDLERS[shiftOf(t)]; return l[(hc++) % l.length]; };
    var busy = {}; // 대상(포인트·원본)별 마지막 사건 끝 — 같은 대상의 활성 경보는 하나
    var free = function (key, t) { return !(busy[key] > t - H); };
    function finish(a, c, o, ackAt, actAt, kindKey) {
      var by = o.by || who(ackAt);
      a.steps.push({ kind: 'ack', at: ackAt, by: by });
      if (o.stage === 'new') return;
      a.steps.push({ kind: 'action', at: actAt, by: by, type: (o.note || ACT_NOTE[kindKey])[0], note: (o.note || ACT_NOTE[kindKey])[1] });
    }
    function over(pid, from, riseMin, peak, o) {
      o = o || {};
      var p = MOA.idx.points[pid], thr = MOA.alarmLimit(p);
      var c = { type: 'over', point: pid, from: from, peakAt: from + riseMin * MIN, peak: peak, relAt: null, to: null };
      INC.push(c); incIndex(INC);
      var occ = cross(p, from, c.peakAt + 5 * MIN, function (v) { return v > thr; });
      var raw = MOA.valueAt(p, occ), dec = KINDS[p.kind].dec; if (MOA.round(raw, dec) <= thr) dec++;
      var a = { occurred: occ, target: { point: pid }, value: MOA.round(raw, dec), dec: dec, unit: p.unit, sev: p.kind === 'lvl' ? 'crit' : 'warn', steps: [], status: 'new' };
      a.text = overText(p, a.value, thr, dec);
      A.push(a); busy[pid] = Infinity; if (p.source === 'S3') busy.S3 = Infinity;
      if (o.stage === 'new') return a;
      var ackAt = occ + (o.ack || ri(2, 9)) * MIN, actAt = o.act || ackAt + ri(9, 24) * MIN;
      finish(a, c, o, ackAt, actAt, p.kind);
      if (o.relief !== false) { c.relAt = Math.max(actAt, c.peakAt); c.to = c.relAt + (o.decay || ri(20, 40)) * MIN; incIndex(INC); }
      if (o.stage === 'action') return a;
      var back = cross(p, c.relAt, c.to + 3 * H, function (v) { return v <= thr * 0.985; });
      var resAt = gridUp(p, back + ri(2, 6) * MIN);
      a.steps.push({ kind: 'resolve', at: resAt, by: a.steps[0].by });
      busy[pid] = Math.max(resAt, c.to); if (p.source === 'S3') busy.S3 = busy[pid];
      return a;
    }
    function range(pid, from, durMin, raw, o) {
      o = o || {};
      var p = MOA.idx.points[pid];
      from = gridUp(p, from);
      var c = { type: 'range', point: pid, from: from, to: o.stage === 'new' ? null : from + durMin * MIN, raw: raw };
      INC.push(c); incIndex(INC);
      var a = { occurred: from, target: { point: pid }, value: raw, dec: KINDS[p.kind].dec, unit: p.unit, sev: 'warn', steps: [], status: 'new', text: '센서 값 범위 밖(' + MOA.fmtNum(raw, KINDS[p.kind].dec) + (p.unit === '%' ? '%' : ' ' + p.unit) + ') — 오류 Q-12' };
      A.push(a); busy[pid] = Infinity; if (p.source === 'S3') busy.S3 = Infinity;
      PROC.push({ at: from, reason: 'range', source: p.source, item: p.item, text: '범위 밖 값 ' + MOA.fmtNum(raw, KINDS[p.kind].dec) + ' ' + p.unit + '(' + RANGE_VALID[p.unit] + ') — 오류 Q-12 표시, 저장 보류', alarm: a });
      if (o.stage === 'new') return a;
      var ackAt = from + ri(2, 8) * MIN, actAt = Math.min(c.to - 2 * MIN, ackAt + ri(6, 18) * MIN);
      finish(a, c, o, ackAt, actAt, 'range');
      var resAt = gridUp(p, c.to + ri(2, 5) * MIN);
      a.steps.push({ kind: 'resolve', at: resAt, by: a.steps[0].by });
      busy[pid] = resAt; if (p.source === 'S3') busy.S3 = resAt;
      return a;
    }
    function late(lastFile, resume, o) {
      o = o || {};
      var c = { type: 'srcLate', source: 'S3', lastFile: lastFile, from: lastFile + 15 * MIN, to: resume };
      INC.push(c);
      var a = { occurred: c.from, target: { source: 'S3' }, value: null, unit: '', sev: 'info', steps: [], status: 'new', text: '파일 수신 지연 — 마지막 파일 ' + MOA.fmtT(lastFile) };
      A.push(a); c.alarm = a;
      var cols = ['ENV-UG-B2-03.co2_ppm', 'ENV-UG-B1-01.pm25_ugm3', 'ENV-TC-1F-01.co2_ppm', 'ENV-UG-B1-01.co2_ppm', 'ENV-TC-1F-01.pm25_ugm3'];
      var nf = Math.floor((resume - lastFile) / (5 * MIN)) - 1;
      PROC.push({ at: resume, reason: 'late', source: 'S3', item: cols[ri(0, cols.length - 1)], text: '늦게 온 파일 ' + nf + '건(측정 ' + MOA.fmtT(lastFile + 5 * MIN) + '–' + MOA.fmtT(resume - 5 * MIN) + ') — 이력에만 반영, 최신값 유지', alarm: a });
      c.files = nf;
      var ackAt = c.from + ri(3, 8) * MIN, actAt = o.act || Math.min(resume - 4 * MIN, ackAt + ri(8, 20) * MIN);
      finish(a, c, o, ackAt, actAt, 'late');
      busy.S3 = o.stage === 'action' ? Infinity : resume + 15 * MIN;
      if (o.stage === 'action') return a;
      a.steps.push({ kind: 'resolve', at: resume + ri(3, 8) * MIN, by: a.steps[0].by });
      return a;
    }
    function down(sid, from, to, o) {
      o = o || {};
      var c = { type: 'srcDown', source: sid, from: from, to: to };
      INC.push(c);
      var a = { occurred: from + MIN, target: { source: sid }, value: null, unit: '', sev: 'crit', steps: [], status: 'new', text: '원본 연결 끊김 — 응답 시간 초과(재시도 1분)' };
      A.push(a); c.alarm = a;
      PROC.push({ at: from, reason: 'recover', source: sid, item: '—', text: '누락 구간 시작 — 연결 시간 초과(5초)', alarm: a });
      if (to) PROC.push({ at: to, reason: 'recover', source: sid, item: '—', text: '복구 — 누락 ' + Math.round((to - from) / MIN) + '분 구간(' + MOA.fmtT(from) + '–' + MOA.fmtT(to) + ')', alarm: a });
      if (o.stage === 'new') return a;
      var ackAt = from + 4 * MIN, actAt = to - 6 * MIN;
      finish(a, c, o, ackAt, actAt, 'down');
      a.steps.push({ kind: 'resolve', at: to + 6 * MIN, by: a.steps[0].by });
      return a;
    }

    // 지난 6일(12/22~12/27) 해제 24 = 무작위 23 + 12/26 S4 끊김 1
    var HOURS = { co2: [10, 18], kw: [11, 15], fdp: [7, 18], lvl: [0, 21], range: [0, 21], late: [0, 21] };
    var CAND = {
      co2: ['P-UG-ENV1-CO2', 'P-UG-ENV3-CO2', 'P-TC-ENV1-CO2'],
      fdp: ['P-UG-AHU1-FDP', 'P-UG-AHU2-FDP', 'P-HL-AHU1-FDP', 'P-HL-AHU2-FDP'],
      lvl: ['P-UG-PMP1-LVL', 'P-UG-PMP2-LVL'],
      kw: ['P-UG-SWG1-KW', 'P-HL-SWG1-KW', 'P-TC-SWG1-KW'],
      range: [['P-UG-AHU1-RH', -3, -1], ['P-UG-AHU2-RH', -3, -1], ['P-HL-AHU1-RH', -2, -1], ['P-TC-SWG1-PF', 1.21, 1.31], ['P-UG-ENV1-CO2', 0, 0]]
    };
    var ORDER = ['co2', 'fdp', 'lvl', 'kw', 'range', 'late'], k = 0, used = { co2: 0, fdp: 0, lvl: 0, kw: 0, range: 0, late: 0 };
    down('S4', at(26, 3, 12), at(26, 3, 35), { by: 'ops03' });
    busy.S4 = at(26, 3, 50);
    [[22, 4], [23, 3], [24, 5], [25, 4], [26, 3], [27, 4]].forEach(function (d) {
      var day = d[0], n = d[1], wkend = day === 26 || day === 27;
      for (var i = 0; i < n; i++) {
        var order = ORDER.slice().sort(function (a, b) { return used[a] - used[b] || ((ORDER.indexOf(a) - k + 60) % 6) - ((ORDER.indexOf(b) - k + 60) % 6); });
        for (var tries = 0; tries < order.length; tries++) {
          var tp = order[tries];
          if (wkend && tp === 'kw') continue;
          var hr = HOURS[tp], slot0 = Math.floor(i * 24 / n), slot1 = Math.floor((i + 1) * 24 / n) - 1;
          var h0 = Math.max(hr[0], slot0), h1 = Math.min(hr[1], slot1); if (h0 > h1) continue;
          var start = at(day, ri(h0, h1), ri(0, 50));
          if (tp === 'late') {
            if (!free('S3', start) || start > at(day, 21, 0)) continue;
            late(start, start + ri(40, 70) * MIN);
          } else if (tp === 'range') {
            var cs = CAND.range.filter(function (x) { return free(x[0], start) && (MOA.idx.points[x[0]].source !== 'S3' || free('S3', start)); });
            if (!cs.length) continue;
            var x = cs[ri(0, cs.length - 1)], raw = x[1] === x[2] ? x[1] : MOA.round(x[1] + r() * (x[2] - x[1]), KINDS[MOA.idx.points[x[0]].kind].dec);
            range(x[0], start, ri(25, 60), raw);
          } else {
            var ps = CAND[tp].filter(function (pid) { return free(pid, start) && (MOA.idx.points[pid].source !== 'S3' || free('S3', start)); });
            if (!ps.length) continue;
            var pid = ps[ri(0, ps.length - 1)], p = MOA.idx.points[pid], thr = MOA.alarmLimit(p);
            var pk = tp === 'co2' ? ri(106, 132) * 10 : tp === 'fdp' ? ri(262, 300) : tp === 'lvl' ? ri(82, 88) : MOA.round(thr + 2 + r() * 10, 1);
            over(pid, start, tp === 'lvl' ? ri(25, 45) : ri(40, 75), pk);
          }
          used[tp]++;
          break;
        }
        k++;
      }
    });

    // 오늘(12/28): 해제 5 + 처리 중 7
    late(at(28, 7, 58), at(28, 8, 52), { stage: 'action', by: 'ops03', act: at(28, 8, 41) });
    range('P-UG-AHU2-RH', at(28, 8, 37), 33, -2, { by: 'ops01' });
    over('P-UG-PMP2-LVL', at(28, 9, 10), 45, 84, { stage: 'action', by: 'ops01', act: at(28, 9, 58), decay: 32 });
    over('P-UG-PMP1-LVL', at(28, 9, 40), 35, 85, { by: 'ops02' });
    over('P-UG-AHU1-FDP', at(28, 10, 20), 60, 276, { by: 'ops01' });
    over('P-HL-AHU2-FDP', at(28, 10, 50), 60, 318, { stage: 'action', by: 'ops02', relief: false, note: ['site-check', '프리필터 오염 확인 — 필터 교체 작업 요청(16:00 예정)'] });
    over('P-HL-SWG1-KW', at(28, 11, 10), 45, 292, { by: 'ops02' });
    over('P-UG-SWG1-KW', at(28, 11, 35), 50, 481, { stage: 'action', by: 'ops01', act: at(28, 12, 31), decay: 45 });
    over('P-UG-ENV1-CO2', at(28, 12, 25), 40, 1180, { by: 'ops01' });
    range('P-HL-BLR-RET', at(28, 13, 31), 0, 812.0, { stage: 'new' });
    down('S4', at(28, 13, 42), null, { stage: 'new' });
    over('P-UG-ENV3-CO2', at(28, 13, 30), 50, 1400, { stage: 'new' });

    // 번호: 발생 순서대로(12/22부터 0107 …), 상태는 마지막 단계
    A.sort(function (a, b) { return a.occurred - b.occurred; });
    A.forEach(function (a, i) {
      var kp = kparts(a.occurred);
      a.id = 'AL-' + p2(kp.mo) + p2(kp.d) + '-' + String(107 + i).padStart(4, '0');
      var last = a.steps[a.steps.length - 1];
      a.status = !last ? 'new' : last.kind === 'resolve' ? 'resolved' : last.kind;
    });
    PROC.forEach(function (x) { x.alarmId = x.alarm.id; delete x.alarm; });
    INC.forEach(function (c) { if (c.alarm) { c.alarmId = c.alarm.id; delete c.alarm; } });
    // 경보와 무관한 처리 기록(중복 폐기·충돌 보류)
    [[28, 13, 12], [28, 10, 41], [28, 7, 3], [27, 22, 18], [27, 15, 9], [26, 18, 44], [25, 11, 27], [24, 9, 50]].forEach(function (x, i) {
      var meters = ['EM_UG_SWG1_KW', 'EM_HL_SWG1_TOTAL_KWH', 'EM_TC_SWG1_PF', 'EM_UG_DB1_KW', 'EM_HL_DB1_TOTAL_KWH'];
      PROC.push({ at: at(x[0], x[1], x[2]), reason: 'dup', source: 'S2', item: meters[i % meters.length], text: '같은 측정 시각 값 2회 수신 — 두 번째 값 폐기' });
    });
    PROC.push({ at: at(27, 14, 2), reason: 'conflict', source: 'S2', item: 'EM_UG_AHU1_INV_SPD', text: 'S1 UG_AHU1_FAN_SPD와 같은 포인트(공조기 AHU-1 · 급기 팬 속도)에 매핑 시도 — 보류' });
    PROC.sort(function (a, b) { return b.at - a.at; });
    st.proc = PROC;
    A.sort(function (a, b) { return b.occurred - a.occurred; });
    return A;
  }

  // 설정 변경 기록(각 기록은 원본·원본 항목·사용자·포인트 중 하나에 속함)
  function seedChanges() {
    return [
      { at: at(22, 10, 12), by: 'admin01', type: 'config', text: '원본 추가 — 환기 Modbus 게이트웨이(S4)', ref: { source: 'S4' } },
      { at: at(22, 10, 40), by: 'admin01', type: 'config', text: '항목 매핑 저장 — S4 레지스터 4개 → 급배기 환기팬 1·2', ref: { source: 'S4' } },
      { at: at(24, 15, 20), by: 'admin02', type: 'config', text: '역할 변경 — 한지석: 운영자 → 조회자', ref: { user: 'view01' } },
      { at: at(27, 16, 5), by: 'admin02', type: 'config', text: '항목 매핑 저장 — ENV-UG-B2-03.co2_ppm 시각 기준 UTC 지정', ref: { item: 'ENV-UG-B2-03.co2_ppm' } },
      { at: at(28, 9, 2), by: 'admin02', type: 'config', text: '포인트 등록 — 분전반 B1 · 누적 전력량(원본 항목 연결 전)', ref: { point: 'P-UG-DB1-KWH' } }
    ];
  }

  MOA.seed = function () {
    var st = seedStatic();
    st.v = 3;
    st.clockStart = Date.now();
    st.sources = seedSources();
    st.items = seedItems(st.points);
    st.users = USERS.map(function (u) { return Object.assign({}, u); });
    st.roles = seedRoles();
    st.changes = seedChanges();
    st.alarms = seedEvents(st); // 경보·처리 기록(st.proc)·사건(st.incidents)을 함께 만든다
    st.events = []; // 조작으로 생긴 수집 기록(중지·재개)
    st.prefs = { site: 'all' };
    st.alarmSeq = 143;
    return st;
  };

  // ---------- 저장 ----------
  MOA.load = function () {
    var st = null;
    try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { st = null; }
    if (!st || st.v !== 3) { st = MOA.seed(); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* 저장 불가 */ } }
    MOA.state = st; index(st); incIndex(st.incidents); return st;
  };
  MOA.save = function () { try { localStorage.setItem(KEY, JSON.stringify(MOA.state)); } catch (e) { /* 저장 불가 */ } };
  MOA.now = function () { return BASE + Math.max(0, Date.now() - MOA.state.clockStart); };

  function index(st) {
    var m = {};
    ['sites', 'spaces', 'equipment', 'points', 'sources', 'items', 'users', 'alarms'].forEach(function (k) { m[k] = {}; (st[k] || []).forEach(function (x) { m[k][x.id] = x; }); });
    MOA.idx = m;
  }
  MOA.reindex = function () { index(MOA.state); };
  MOA.get = function (kind, id) { return MOA.idx[kind][id]; };
  MOA.eqSite = function (e) { return MOA.idx.spaces[e.space].site; };
  MOA.pointSite = function (p) { return MOA.eqSite(MOA.idx.equipment[p.eq]); };

  // ---------- 값 모형 ----------
  // 날마다 다른 조건(결정적 규칙): 요일(이용객), 날씨(하루 기준값 이동), 하루 변동 폭, 정점 시각. 정오 기준으로 이어 붙여 자정에 값이 튀지 않음
  function hourOf(t) { var k = kparts(t); return k.h + k.mi / 60 + k.s / 3600; }
  function diurnal(t, peak) { return Math.sin(2 * Math.PI * (hourOf(t) - (peak - 6)) / 24); } // peak 시에 최대
  function dayIndex(t) { return Math.floor((t + 9 * H) / D); }
  function dowOf(i) { return (i + 4) % 7; } // 0=일 … 6=토
  function dayBlend(fn, t) { var x = (t + 9 * H) / D - 0.5, i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return fn(i) * (1 - u) + fn(i + 1) * u; }
  function dayRand(key, i) { return rng(hash(key) ^ Math.imul(i, 2654435761))(); } // 0~1
  function people(i) { var w = dowOf(i); return w === 0 ? 0.62 : w === 6 ? 0.78 : 0.94 + 0.06 * dayRand('people', i); }
  function dayAmp(id, t) { return dayBlend(function (i) { return 0.86 + 0.14 * dayRand(id + '|amp', i); }, t); }
  function dayShift(id, t) { return dayBlend(function (i) { return dayRand('weather', i) * 2 - 1 + 0.3 * (dayRand(id + '|sh', i) * 2 - 1); }, t); }
  function peakShift(id, t) { return dayBlend(function (i) { return dayRand(id + '|pk', i) * 2 - 1; }, t); }
  function occ(t) { return dayBlend(people, t); }
  var SITE_KW = { 'HB-UG': [390, 62], 'HB-HALL': [190, 55], 'HB-TC': [250, 55] };
  var KWH_BASE = { 'EQ-UG-SWG1': 1846200, 'EQ-HL-SWG1': 922450, 'EQ-TC-SWG1': 1213870, 'EQ-UG-DB1': 0, 'EQ-HL-DB1': 156320 };
  function kwBase(eqId, t) {
    var e = MOA.idx.equipment[eqId], o = occ(t), a = dayAmp(eqId + 'kw', t), pk = 15 + 0.8 * peakShift(eqId, t);
    if (e.type === '분전반') return 38 * (0.9 + 0.1 * o) + 13 * o * a * diurnal(t, pk) + 3 * smooth(eqId + 'kw', t);
    var s = SITE_KW[MOA.eqSite(e)];
    return s[0] * (0.9 + 0.1 * o) + s[1] * o * a * diurnal(t, pk) + 9 * smooth(eqId + 'kw', t);
  }
  function kwhOf(p, t) {
    var e = MOA.idx.equipment[p.eq], site = MOA.eqSite(e);
    var avg = e.type === '분전반' ? 38 : SITE_KW[site][0], amp = e.type === '분전반' ? 13 : SITE_KW[site][1];
    var hrs = (t - BASE) / H, w = 2 * Math.PI / 24;
    // 평균 부하의 적분(단조 증가) — 누적값이라 하루 변동은 작게 반영
    return KWH_BASE[p.eq] + avg * hrs - amp / w * (Math.cos(w * (hourOf(t) - 9)) - Math.cos(w * (hourOf(BASE) - 9)));
  }
  // 집수정: 하루마다 유입량이 달라 채움 주기(62~96분)가 바뀜 — 위상을 날짜별로 누적해 끊김 없이
  var LVL_REF = dayIndex(Date.UTC(2026, 11, 1) - 9 * H);
  function lvlCycle(eqId, i) { return 62 + 34 * dayRand(eqId + '|inflow', i); }
  function lvlPhase(eqId, t) {
    var i0 = dayIndex(t), ph = eqId === 'EQ-UG-PMP2' ? 0.4 : 0;
    for (var i = LVL_REF; i < i0; i++) ph += 1440 / lvlCycle(eqId, i);
    return ph + ((t + 9 * H) - i0 * D) / MIN / lvlCycle(eqId, i0);
  }
  function lvlBase(eqId, t) { var m = lvlPhase(eqId, t) % 1; return m < 0.86 ? 25 + 35 * (m / 0.86) : 60 - 35 * ((m - 0.86) / 0.14); }

  // 사건 색인(포인트별)
  var INC_BY_PT = {};
  function incIndex(list) { INC_BY_PT = {}; (list || []).forEach(function (c) { if (c.point) (INC_BY_PT[c.point] = INC_BY_PT[c.point] || []).push(c); }); }
  function sstep(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function incW(c, t) {
    if (t <= c.from) return 0;
    if (t < c.peakAt) return sstep((t - c.from) / (c.peakAt - c.from));
    if (!c.relAt || t <= c.relAt) return 1;
    if (t < c.to) return 1 - sstep((t - c.relAt) / (c.to - c.relAt));
    return 0;
  }
  function overlay(id, t, v) { var L = INC_BY_PT[id]; if (!L) return v; L.forEach(function (c) { if (c.type === 'over') { var w = incW(c, t); if (w > 0) v = v + (c.peak - v) * w; } }); return v; }
  MOA.incidentsOf = function (pid) { return INC_BY_PT[pid] || []; };
  MOA.rangeAt = function (pid, t) { var L = INC_BY_PT[pid] || []; for (var i = 0; i < L.length; i++) { var c = L[i]; if (c.type === 'range' && t >= c.from && (c.to == null || t < c.to)) return c; } return null; };
  // 경보 상한(경보를 만드는 규칙) — 추이 차트의 상한선과 같은 값
  MOA.alarmLimit = function (p) {
    if (p.kind === 'co2') return 1000; if (p.kind === 'fdp') return 250; if (p.kind === 'lvl') return 80;
    if (p.kind === 'kw') { var e = MOA.idx.equipment[p.eq]; return e.type === '수배전반' ? MOA.round(MOA.idx.sites[MOA.eqSite(e)].contract * 0.95, 1) : null; }
    return null;
  };
  function baseValue(p, t) {
    var K = KINDS[p.kind], e = MOA.idx.equipment[p.eq];
    switch (p.kind) {
      case 'fan': return '운전';
      case 'vrun': return '운전';
      case 'crun': return '정지';
      case 'prun': return lvlPhase(p.eq, t) % 1 >= 0.86 ? '운전' : '정지';
      case 'lvl': return lvlBase(p.eq, t) + 0.6 * smooth(p.id, t);
      case 'kw': return kwBase(p.eq, t);
      case 'kwmax': { var kp = 'P-' + p.eq.slice(3) + '-KW', ds = MOA.dayStart(t), mx = 0; for (var x = ds; x <= t; x += 5 * MIN) mx = Math.max(mx, MOA.valueAt(MOA.idx.points[kp], x)); return Math.max(mx, MOA.valueAt(MOA.idx.points[kp], t)); }
      case 'kwh': return kwhOf(p, t);
      case 'fdp': {
        var base = { 'EQ-UG-AHU1': 168, 'EQ-UG-AHU2': 194, 'EQ-HL-AHU1': 152, 'EQ-HL-AHU2': 205 }[p.eq];
        return base + (t - at(21, 0, 0)) / D * 2.2 + 4 * dayShift(p.id, t) + K.nz * smooth(p.id, t);
      }
      case 'co2': {
        var b = MOA.eqSite(e) === 'HB-TC' ? 620 : 700;
        return b + K.amp * occ(t) * dayAmp(p.id, t) * diurnal(t, 14 + 0.7 * peakShift(p.id, t)) + K.nz * smooth(p.id, t);
      }
      default: {
        var peak = p.kind === 'sat' || p.kind === 'bst' || p.kind === 'brt' ? 13 : 15;
        return K.base + K.amp * 0.15 * dayShift(p.id, t) + K.amp * dayAmp(p.id, t) * diurnal(t, peak + 0.5 * peakShift(p.id, t)) + K.nz * smooth(p.id, t);
      }
    }
  }
  // 원값(표준 단위) — t 시각의 측정값. 상태 값(운전/정지)은 문자열. 사건(over)은 추이에 그대로 더해짐
  MOA.valueAt = function (p, t) { var v = baseValue(p, t); return typeof v === 'number' ? overlay(p.id, t, v) : v; };
  // 매핑된 원본 항목 기준의 표시값(EM_B1_TOTAL_WH처럼 원값×배율로 들어오는 포인트)
  function mappedRaw(item, t) { // Wh 원값
    return 41250000 + Math.max(0, t - (item.mappedAt || t)) / H * 36000;
  }
  MOA.round = function (v, dec) { var f = Math.pow(10, dec); return Math.round(v * f) / f; };
  MOA.fmtNum = function (v, dec) { return Number(v).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }); };
  MOA.unitDec = function (p) { var it = p.item && MOA.idx.items[p.item]; var u = it && it.unit ? it.unit : p.unit; var K = KINDS[p.kind]; return u === K.unit ? K.dec : (MOA.UNIT_DEC[u] != null ? MOA.UNIT_DEC[u] : 2); };
  MOA.unitOf = function (p) { var it = p.item && MOA.idx.items[p.item]; return it && it.unit ? it.unit : p.unit; };
  MOA.displayValue = function (p, t) {
    var it = p.item && MOA.idx.items[p.item];
    if (it && it.rawSample != null && it.mappedAt) return mappedRaw(it, t) * it.scale;
    return MOA.valueAt(p, t);
  };
  MOA.fmtValue = function (p, v) {
    if (typeof v === 'string') return v;
    return MOA.fmtNum(MOA.round(v, MOA.unitDec(p)), MOA.unitDec(p));
  };

  // ---------- 원본 상태 ----------
  // 정상 원본은 10초마다 새 값이 들어온 것으로 본다(샘플 타이머).
  MOA.sourceState = function (s, t) {
    t = t || MOA.now();
    if (s.created && !s.pausedAt) {
      var mapped = MOA.state.items.some(function (i) { return i.source === s.id && i.status === 'mapped'; });
      if (!mapped) return { code: 'wait', label: '대기', last: null, note: '매핑된 항목 없음 — 첫 수신 전' };
      if (t < s.created + 5000) return { code: 'wait', label: '대기', last: null, note: '첫 수신 대기' };
    }
    if (s.pausedAt) return { code: 'stop', label: '중단', last: s.pausedAt, note: '수집 중지 ' + MOA.fmtT(s.pausedAt) + ' (' + userName(s.pausedBy) + ')', paused: true };
    if (s.status === 'down') return { code: 'stop', label: '중단', last: s.downAt, note: '연결 시간 초과 ' + MOA.fmtT(s.downAt) + '부터' };
    if (s.lastFile) {
      var age = t - s.lastFile, p = s.period * SEC;
      if (age <= 2 * p) return { code: 'ok', label: '정상', last: s.lastFile };
      if (age <= 15 * MIN) return { code: 'late', label: '지연', last: s.lastFile, note: '마지막 파일 ' + MOA.fmtT(s.lastFile) };
      return { code: 'missing', label: '미수신', last: s.lastFile, note: '마지막 파일 ' + MOA.fmtT(s.lastFile) };
    }
    var off = (hash(s.id) % 7) * SEC; // 원본마다 수신 시점이 조금씩 다름
    var last = Math.floor((t - off) / (10 * SEC)) * 10 * SEC + off;
    return { code: 'ok', label: '정상', last: last };
  };
  function userName(id) { var u = MOA.idx.users[id]; return u ? u.name : '—'; }
  MOA.userName = userName;

  // ---------- 포인트 데이터 상태 ----------
  // q: ok | late | missing | error
  MOA.pointState = function (p, t) {
    t = t || MOA.now();
    var s = MOA.idx.sources[p.source];
    var ss = MOA.sourceState(s, t);
    if (!p.item) return { q: 'missing', badge: '미수신', value: null, sub: '수신 기록 없음', last: null };
    var it = MOA.idx.items[p.item];
    if (it.mappedAt && it.mappedAt > t) return { q: 'missing', badge: '미수신', value: null, sub: '수신 기록 없음', last: null };
    if (ss.code === 'stop') return { q: 'missing', badge: '미수신', value: null, sub: '원본 중단(' + s.name + ')', last: ss.last, stopped: true };
    var rg = MOA.rangeAt(p.id, t); if (rg) return { q: 'error', badge: '오류 Q-12', value: null, sub: '범위 밖 값 ' + MOA.fmtNum(rg.raw, KINDS[p.kind].dec) + ' ' + p.unit, last: Math.min(ss.last, t) };
    var last = ss.last;
    if (it.mappedAt && last < it.mappedAt) last = it.mappedAt;
    var v = MOA.displayValue(p, last);
    if (ss.code === 'late') { var m = Math.max(1, Math.floor((t - last) / MIN)); return { q: 'late', badge: '지연 ' + m + '분', value: v, sub: m + '분 전 값', last: last }; }
    if (ss.code === 'missing') return { q: 'missing', badge: '미수신', value: null, sub: '마지막 수신 ' + MOA.fmtT(last), last: last };
    return { q: 'ok', badge: '수신 정상', value: v, sub: '', last: last };
  };

  // 추이: [from,to] 구간을 n칸으로 나눈 점(없는 구간은 null) + 끊긴 구간 목록
  MOA.series = function (p, from, to, n) {
    var s = MOA.idx.sources[p.source], it = p.item && MOA.idx.items[p.item];
    var gaps = (s.gaps || []).slice();
    if (s.status === 'down' && s.downAt) gaps.push({ from: s.downAt, to: to, open: true });
    if (s.pausedAt) gaps.push({ from: s.pausedAt, to: to, open: true });
    var ss = MOA.sourceState(s, to);
    if (s.lastFile && (ss.code === 'late' || ss.code === 'missing')) gaps.push({ from: s.lastFile, to: to, open: true, late: ss.code === 'late' });
    var noData = !it ? { from: from, to: to } : (it.mappedAt && it.mappedAt > from ? { from: from, to: it.mappedAt } : null);
    if (noData) gaps.push({ from: noData.from, to: noData.to, never: true });
    var pts = [], errs = [], ts = [];
    for (var i = 0; i <= n; i++) ts.push(from + (to - from) * i / n);
    MOA.incidentsOf(p.id).forEach(function (c) { if (c.type !== 'over') return; [c.peakAt].concat(MOA.state.alarms.filter(function (a) { return a.target.point === p.id; }).map(function (a) { return a.occurred; })).forEach(function (x) { if (x > from && x < to) ts.push(x); }); });
    ts.sort(function (a, b) { return a - b; });
    for (i = 0; i < ts.length; i++) {
      var t = ts[i], v = null;
      var inGap = gaps.some(function (g) { return t >= g.from && t <= g.to; });
      if (!inGap) {
        if (MOA.rangeAt(p.id, t)) errs.push(t);
        else { v = MOA.displayValue(p, t); if (typeof v === 'string') v = v === '운전' ? 1 : 0; }
      }
      pts.push({ t: t, v: v });
    }
    return { pts: pts, gaps: gaps.filter(function (g) { return g.to > from && g.from < to; }), errs: errs };
  };

  // ---------- 경보 ----------
  MOA.alarmTargetName = function (a) {
    if (a.target.source) { var s = MOA.idx.sources[a.target.source]; return '원본 ' + s.id + ' ' + s.name; }
    var p = MOA.idx.points[a.target.point], e = MOA.idx.equipment[p.eq];
    return e.name + ' · ' + p.name;
  };
  MOA.sourceSites = function (sid) { var m = {}; MOA.state.points.forEach(function (p) { if (p.source === sid) m[MOA.pointSite(p)] = 1; }); return Object.keys(m); };
  MOA.alarmSite = function (a) { // 표시용 대표 현장(원본 경보는 없음)
    if (a.target.source) return null;
    return MOA.pointSite(MOA.idx.points[a.target.point]);
  };
  // 현장 필터용: 포인트 경보는 그 현장, 원본 경보는 그 원본의 포인트가 있는 현장들
  MOA.alarmSites = function (a) { return a.target.source ? MOA.sourceSites(a.target.source) : [MOA.alarmSite(a)]; };
  MOA.alarmEq = function (a) { return a.target.point ? MOA.idx.equipment[MOA.idx.points[a.target.point].eq] : null; };
  MOA.STATUS_NAME = { 'new': '미확인', ack: '확인', action: '조치 중', resolved: '해제' };
  MOA.SEV_NAME = { crit: '긴급', warn: '주의', info: '정보' };
  MOA.ACTION_TYPE = { 'site-check': '현장 점검', config: '설정 변경', 'source-check': '원본 점검', other: '기타' };

  // 현장 필터 적용
  MOA.siteOK = function (x, f) { f = f || MOA.state.prefs.site; if (f === 'all' || x == null) return true; return Array.isArray(x) ? x.indexOf(f) >= 0 : x === f; };
  MOA.alarmsFiltered = function (f) { return MOA.state.alarms.filter(function (a) { return MOA.siteOK(MOA.alarmSites(a), f); }); };
  MOA.sourcesFiltered = function (f) { return MOA.state.sources.filter(function (s) { return (f || MOA.state.prefs.site) === 'all' || MOA.siteOK(MOA.sourceSites(s.id), f); }); };
  MOA.pointsFiltered = function (f) { return MOA.state.points.filter(function (p) { return MOA.siteOK(MOA.pointSite(p), f); }); };
  MOA.equipmentFiltered = function (f) { return MOA.state.equipment.filter(function (e) { return MOA.siteOK(MOA.eqSite(e), f); }); };

  // ---------- 운영 이력(모든 행은 경보·원본·매핑·사용자 기록에서 만든다) ----------
  MOA.history = function () {
    var st = MOA.state, rows = [];
    st.alarms.forEach(function (a) {
      var site = MOA.alarmSites(a), tn = MOA.alarmTargetName(a);
      rows.push({ at: a.occurred, type: 'alarm', what: '경보 발생 — ' + a.text, target: tn, by: '시스템', site: site, ref: a.id });
      a.steps.forEach(function (s) {
        if (s.kind === 'ack') rows.push({ at: s.at, type: 'alarm', what: '경보 확인 — ' + a.id, target: tn, by: userName(s.by), site: site, ref: a.id });
        if (s.kind === 'action') rows.push({ at: s.at, type: 'action', what: '조치 기록(' + MOA.ACTION_TYPE[s.type] + ') — ' + s.note, target: tn, by: userName(s.by), site: site, ref: a.id });
        if (s.kind === 'resolve') rows.push({ at: s.at, type: 'alarm', what: '경보 해제 — ' + a.id, target: tn, by: userName(s.by), site: site, ref: a.id });
      });
    });
    var src = function (id) { var s = MOA.idx.sources[id]; return '원본 ' + s.id + ' ' + s.name; };
    (st.incidents || []).forEach(function (c) {
      if (c.type === 'srcDown') {
        rows.push({ at: c.from, type: 'collect', what: '원본 연결 끊김 — 연결 시간 초과(5초)', target: src(c.source), by: '시스템', site: MOA.sourceSites(c.source), ref: c.alarmId });
        if (c.to) rows.push({ at: c.to, type: 'collect', what: '수집 복구 — 누락 ' + Math.round((c.to - c.from) / MIN) + '분 구간(' + MOA.fmtT(c.from) + '–' + MOA.fmtT(c.to) + ')', target: src(c.source), by: '시스템', site: MOA.sourceSites(c.source), ref: c.alarmId });
      } else if (c.type === 'srcLate') {
        rows.push({ at: c.from, type: 'collect', what: '파일 수신 지연 — 마지막 파일 ' + MOA.fmtT(c.lastFile), target: src(c.source), by: '시스템', site: MOA.sourceSites(c.source), ref: c.alarmId });
        rows.push({ at: c.to, type: 'collect', what: '파일 수신 재개 — 늦게 온 파일 ' + c.files + '건 이력 반영', target: src(c.source), by: '시스템', site: MOA.sourceSites(c.source), ref: c.alarmId });
      }
    });
    st.events.forEach(function (e) { rows.push({ at: e.at, type: 'collect', what: e.text, target: src(e.source), by: userName(e.by), site: MOA.sourceSites(e.source), ref: e.source }); });
    st.changes.forEach(function (c) {
      var tg = c.ref.source ? src(c.ref.source) : c.ref.user ? '사용자 ' + userName(c.ref.user) : c.ref.item ? '원본 항목 ' + c.ref.item : c.ref.point ? MOA.idx.equipment[MOA.idx.points[c.ref.point].eq].name + ' · ' + MOA.idx.points[c.ref.point].name : '—';
      rows.push({ at: c.at, type: 'config', what: c.text, target: tg, by: userName(c.by), site: c.ref.point ? MOA.pointSite(MOA.idx.points[c.ref.point]) : c.ref.source ? MOA.sourceSites(c.ref.source) : null, ref: JSON.stringify(c.ref) });
    });
    rows.sort(function (a, b) { return b.at - a.at; });
    return rows;
  };
  MOA.HIST_TYPE = { alarm: '경보', action: '조치', collect: '수집', config: '설정 변경' };

  // ---------- 집계(관제 현황·목록이 같은 함수를 쓴다) ----------
  MOA.counts = function (f) {
    var t = MOA.now();
    var al = MOA.alarmsFiltered(f), pts = MOA.pointsFiltered(f), srcs = MOA.sourcesFiltered(f);
    var c = { alarmNew: 0, alarmAck: 0, alarmAction: 0, alarmResolved: 0, alarmCrit: 0, alarmTotal: al.length, q: { ok: 0, late: 0, missing: 0, error: 0 }, points: pts.length, srcBad: 0, srcStop: 0, srcLate: 0, srcWait: 0, sources: srcs.length, resolvedToday: 0 };
    var ds = MOA.dayStart(t);
    al.forEach(function (a) {
      if (a.status === 'new') { c.alarmNew++; if (a.sev === 'crit') c.alarmCrit++; }
      else if (a.status === 'ack') c.alarmAck++;
      else if (a.status === 'action') c.alarmAction++;
      else { c.alarmResolved++; var r = a.steps.find(function (s) { return s.kind === 'resolve'; }); if (r && r.at >= ds) c.resolvedToday++; }
    });
    pts.forEach(function (p) { c.q[MOA.pointState(p, t).q]++; });
    srcs.forEach(function (s) { var x = MOA.sourceState(s, t); if (x.code === 'wait') { c.srcWait++; return; } if (x.code !== 'ok') c.srcBad++; if (x.code === 'stop') c.srcStop++; if (x.code === 'late' || x.code === 'missing') c.srcLate++; });
    c.alarmOpen = c.alarmNew + c.alarmAck + c.alarmAction;
    return c;
  };
})(window);
