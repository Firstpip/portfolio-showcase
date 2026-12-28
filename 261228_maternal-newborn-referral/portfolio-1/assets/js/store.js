/* 아람 — 한 벌의 기록(병원·병상·기준·사용자·의뢰·열람 기록)과 그 기록에서 계산하는 함수.
   직원 앱(index.html)과 관리자 웹(admin.html)이 같은 파일을 읽는다. 화면에 따로 적는 숫자는 없다.
   저장: localStorage 접두사 'w160310.' — 등록번호만 sessionStorage. */
(function (root) {
  'use strict';
  var P = 'w160310.';
  var D = function (d, h, m) { return new Date(2026, 11, d, h, m).getTime(); };
  var SEED_NOW = D(28, 12, 40);
  var MIN = 60000;

  /* ---------- 고정 기준(병원·좌표) ---------- */
  var HOSPITALS = [
    { id: 'hanbit', name: '한빛대학교병원', kind: '대학병원', x: 0, y: 0, phone: '02-6200-1000', addr: '중앙구 한빛로 120', img: 'hosp-hanbit', link: '공공자료 연동' },
    { id: 'seoha', name: '서하대학교병원', kind: '대학병원', x: 3.1, y: 4.2, phone: '02-6300-2000', addr: '북구 서하대로 45', img: 'hosp-seoha', link: '공공자료 연동' },
    { id: 'daon', name: '다온여성병원', kind: '여성병원', x: 1.2, y: -1.9, phone: '02-6410-3300', addr: '남구 다온길 18', img: 'hosp-daon', link: '공공자료 연동' },
    { id: 'bomgyeol', name: '봄결여성병원', kind: '여성병원', x: -2.8, y: 1.5, phone: '02-6520-4400', addr: '서구 봄결로 77', img: 'hosp-bomgyeol', link: '공공자료 연동' },
    { id: 'haesol', name: '해솔여성병원', kind: '여성병원', x: 4.6, y: -3.3, phone: '02-6630-5500', addr: '동구 해솔대로 210', img: 'hosp-haesol', link: '공공자료 연동' },
    { id: 'raon', name: '라온산부인과의원', kind: '산부인과의원', x: -0.9, y: -1.1, phone: '02-6740-6600', addr: '중앙구 라온길 9', img: 'clinic-raon', link: '직접 입력' },
    { id: 'sodam', name: '소담산부인과의원', kind: '산부인과의원', x: -5.2, y: -4.0, phone: '02-6850-7700', addr: '서구 소담로 33', img: 'clinic-sodam', link: '직접 입력' },
    { id: 'ieum', name: '이음산부인과의원', kind: '산부인과의원', x: 2.4, y: 6.9, phone: '02-6960-8800', addr: '북구 이음길 52', img: 'clinic-ieum', link: '직접 입력' }
  ];
  var BED_TYPES = [
    { id: 'nicu', name: 'NICU', long: '신생아중환자실(NICU)', source: 'api' },
    { id: 'maternal', name: '산모병상', long: '고위험 산모 집중치료 병상', source: 'manual' },
    { id: 'delivery', name: '분만실', long: '분만실', source: 'api' }
  ];
  var STATUS_WORD = { pending: '응답 대기', accepted: '수용', held: '보류', transferring: '이송 중', done: '완료', cancelled: '취소', rereferred: '재의뢰됨' };
  var EVENT_STATUS = { created: 'pending', accepted: 'accepted', held: 'held', start: 'transferring', done: 'done', cancelled: 'cancelled', rereferred: 'rereferred' };

  /* ---------- 시드 ---------- */
  function seedBeds() {
    // [총, 사용 중] — 규모에 맞게 손으로 정한 값. 빈 병상 = 총 − 사용 중.
    var t = {
      hanbit: { nicu: [26, 22], maternal: [10, 7], delivery: [9, 6] },
      seoha: { nicu: [24, 24], maternal: [12, 9], delivery: [8, 7] },
      daon: { nicu: [8, 5], maternal: [5, 5], delivery: [6, 4] },
      bomgyeol: { nicu: [6, 5], maternal: [4, 1], delivery: [5, 1] },
      haesol: { nicu: [4, 4], maternal: [3, 1], delivery: [4, 4] },
      raon: { nicu: [0, 0], maternal: [2, 0], delivery: [3, 0] },
      sodam: { nicu: [0, 0], maternal: [0, 0], delivery: [2, 1] },
      ieum: { nicu: [0, 0], maternal: [1, 1], delivery: [3, 3] }
    };
    var manualBy = { hanbit: ['u2', D(28, 11, 20)], seoha: ['u6', D(28, 10, 5)], daon: ['u8', D(28, 9, 42)], bomgyeol: ['u12', D(28, 11, 48)], haesol: ['u13', D(28, 8, 55)], raon: ['u15', D(28, 12, 2)], sodam: ['u17', D(28, 7, 30)], ieum: ['u18', D(28, 11, 5)] };
    var beds = {};
    HOSPITALS.forEach(function (h) {
      beds[h.id] = {};
      BED_TYPES.forEach(function (bt) {
        var v = t[h.id][bt.id];
        var manual = bt.source === 'manual' || h.link === '직접 입력';
        var mb = manualBy[h.id];
        beds[h.id][bt.id] = { total: v[0], used: v[1], source: manual ? 'manual' : 'api', by: manual ? mb[0] : null, at: manual ? mb[1] : null };
      });
    });
    return beds;
  }
  function seedThresholds() {
    var th = {};
    HOSPITALS.forEach(function (h) {
      th[h.id] = { nicu: { free: h.kind === '대학병원' ? 4 : 3, full: 0 }, maternal: { free: 3, full: 0 }, delivery: { free: 3, full: 0 } };
    });
    return th;
  }
  function seedUsers() {
    var u = function (id, name, hospital, role, job, dept, status, applied) { return { id: id, name: name, hospital: hospital, role: role, job: job, dept: dept, status: status, applied: applied }; };
    return [
      u('u1', '김서윤', 'hanbit', 'staff', '간호사', '신생아중환자실', 'approved', D(3, 9, 12)),
      u('u2', '정민재', 'hanbit', 'staff', '의사', '산부인과', 'approved', D(3, 9, 40)),
      u('u3', '이도현', 'hanbit', 'admin', '행정', '진료협력센터', 'approved', D(1, 10, 0)),
      u('u4', '한지우', 'hanbit', 'staff', '간호사', '분만실', 'pending', D(28, 11, 42)),
      u('u19', '유소민', 'hanbit', 'staff', '간호사', '분만실', 'approved', D(3, 10, 5)),
      u('u5', '최하린', 'seoha', 'staff', '의사', '신생아과', 'approved', D(4, 14, 5)),
      u('u6', '오세진', 'seoha', 'staff', '간호사', '산과병동', 'approved', D(4, 15, 20)),
      u('u7', '윤채원', 'seoha', 'admin', '행정', '진료협력팀', 'approved', D(1, 11, 30)),
      u('u8', '강예린', 'daon', 'staff', '의사', '산부인과', 'approved', D(5, 10, 10)),
      u('u9', '문태오', 'daon', 'staff', '간호사', '신생아실', 'pending', D(28, 10, 26)),
      u('u10', '배수아', 'daon', 'admin', '행정', '원무과', 'approved', D(2, 9, 0)),
      u('u11', '임도윤', 'bomgyeol', 'staff', '의사', '산부인과', 'approved', D(6, 13, 0)),
      u('u12', '조은서', 'bomgyeol', 'staff', '간호사', '분만실', 'approved', D(6, 13, 25)),
      u('u13', '신유나', 'haesol', 'staff', '간호사', '신생아실', 'approved', D(7, 9, 50)),
      u('u14', '장현우', 'haesol', 'staff', '의사', '산부인과', 'approved', D(7, 10, 15)),
      u('u15', '송가은', 'raon', 'staff', '의사', '산부인과', 'approved', D(8, 16, 40)),
      u('u16', '노준혁', 'raon', 'admin', '행정', '원무', 'pending', D(28, 9, 58)),
      u('u17', '황보미', 'sodam', 'staff', '의사', '산부인과', 'approved', D(9, 11, 5)),
      u('u18', '권나연', 'ieum', 'staff', '간호사', '외래', 'approved', D(9, 17, 20))
    ];
  }
  // 담당 배정 규칙 — 의뢰 대상·병상에 맞는 부서의 직원이 등록·처리·열람한다(없으면 그 병원의 다른 진료 직원).
  var DEPT_OF = { nicu: ['신생아중환자실', '신생아과', '신생아실'], maternal: ['산부인과', '산과병동'], delivery: ['분만실', '산부인과'] };
  function handlerOf(hid, r, list) {
    var st = (list || users()).filter(function (x) { return x.hospital === hid && x.status === 'approved' && x.role === 'staff'; });
    var want = DEPT_OF[(r && r.bed) || 'nicu'];
    for (var i = 0; i < want.length; i++) { var m = st.filter(function (x) { return x.dept === want[i]; })[0]; if (m) return m; }
    return st[0] || null;
  }
  var OPERATOR = { id: 'm1', name: '박지후', org: '운영팀', role: 'master' };

  // 의뢰 — 단계 기록(events)만 저장하고 상태는 마지막 단계에서 계산한다.
  function seedReferrals(users) {
    var R = [];
    function staffOf(h) { return users.filter(function (x) { return x.hospital === h && x.status === 'approved'; }); }
    function sentTo(h, urgent) { var n = staffOf(h).length; return { push: n, sms: urgent ? n : 0, dnd: !!urgent }; }
    function byOf(h, k, p) { return handlerOf(h, p, users).id; }
    function add(id, from, to, p, steps) {
      var ev = [];
      steps.forEach(function (s) {
        var who = s[0] === 'created' || s[0] === 'cancelled' || s[0] === 'rereferred' ? from : to;
        var e = { type: s[0], at: s[1], by: byOf(who, s[3] || 0, p) };
        if (s[2]) e.reason = s[2];
        var other = who === from ? to : from;
        e.sent = sentTo(other, p.urgent && s[0] === 'created');
        ev.push(e);
      });
      var r = { id: id, from: from, to: to, events: ev };
      for (var k in p) r[k] = p[k];
      R.push(r);
      return r;
    }
    var nb = function (w, g, a1, a5, resp) { return { kind: 'neonate', bed: 'nicu', gaW: w, gaD: 0, weight: g, apgar1: a1, apgar5: a5, resp: resp }; };
    var mt = function (w, d, sym, bed, bp, fhr) { return { kind: 'maternal', bed: bed, gaW: w, gaD: d, symptom: sym, bp: bp, fhr: fhr }; };
    function X(o, extra) { for (var k in extra) o[k] = extra[k]; return o; }

    add('R-1226-01', 'bomgyeol', 'hanbit', X(nb(33, 1820, 7, 8, 'CPAP'), { urgent: false, memo: '출생 후 호흡곤란, 산소 요구 증가' }), [['created', D(26, 9, 12)], ['accepted', D(26, 9, 21)], ['start', D(26, 9, 48)], ['done', D(26, 10, 31)]]);
    add('R-1226-02', 'raon', 'seoha', X(mt(34, 2, '조기진통', 'maternal', '128/82', 142), { urgent: false, memo: '자궁 수축 5분 간격' }), [['created', D(26, 15, 40)], ['accepted', D(26, 15, 52)], ['start', D(26, 16, 20)], ['done', D(26, 17, 5)]]);
    var r1 = add('R-1227-01', 'haesol', 'seoha', X(nb(29, 1090, 4, 6, '기관 삽관'), { urgent: true, memo: '출생 직후 기관 삽관, 계면활성제 1회 투여' }), [['created', D(27, 10, 5)], ['held', D(27, 10, 17), 'NICU 인공호흡기 부족'], ['rereferred', D(27, 10, 20)]]);
    var r2 = add('R-1227-02', 'haesol', 'hanbit', X(nb(29, 1090, 4, 6, '기관 삽관'), { urgent: true, memo: '출생 직후 기관 삽관, 계면활성제 1회 투여' }), [['created', D(27, 10, 21)], ['accepted', D(27, 10, 27)], ['start', D(27, 10, 50)], ['done', D(27, 11, 43)]]);
    r1.rereferredTo = r2.id; r2.rereferredFrom = r1.id;
    add('R-1227-03', 'sodam', 'haesol', X(mt(38, 4, '분만 진행', 'delivery', '118/76', 138), { urgent: false, memo: '자궁경부 6cm 개대' }), [['created', D(27, 15, 30)], ['cancelled', D(27, 15, 41), '자체 분만 진행']]);
    add('R-1227-04', 'ieum', 'daon', X(mt(38, 2, '분만 진행', 'delivery', '122/80', 140), { urgent: false, memo: '양막 파열, 진통 3분 간격' }), [['created', D(27, 22, 48)], ['accepted', D(27, 22, 55)], ['start', D(27, 23, 12)], ['done', D(28, 0, 5)]]);
    add('R-1227-05', 'raon', 'hanbit', X(mt(32, 4, '조기진통', 'maternal', '124/78', 146), { urgent: false, memo: '자궁경부 길이 15mm' }), [['created', D(27, 23, 30)], ['accepted', D(27, 23, 41)], ['start', D(28, 0, 6)], ['done', D(28, 0, 58)]]);
    add('R-1228-01', 'daon', 'seoha', X(nb(35, 2450, 8, 9, '산소 투여'), { urgent: false, memo: '저혈당 반복, 산소 2L' }), [['created', D(28, 5, 50)], ['accepted', D(28, 6, 2)], ['start', D(28, 6, 30)], ['done', D(28, 7, 22)]]);
    add('R-1228-02', 'sodam', 'bomgyeol', X(mt(36, 5, '전치태반 출혈', 'maternal', '110/70', 150), { urgent: true, memo: '질 출혈 약 200mL' }), [['created', D(28, 7, 10)], ['accepted', D(28, 7, 16)], ['start', D(28, 7, 35)], ['done', D(28, 8, 21)]]);
    add('R-1228-03', 'bomgyeol', 'hanbit', X(nb(32, 1710, 6, 8, 'CPAP'), { urgent: false, memo: '쌍둥이 중 둘째, 무호흡 발작' }), [['created', D(28, 8, 5)], ['accepted', D(28, 8, 13)], ['start', D(28, 8, 37)], ['done', D(28, 9, 29)]]);
    add('R-1228-04', 'hanbit', 'seoha', X(mt(30, 3, '중증 전자간증', 'maternal', '168/110', 136), { urgent: false, memo: '단백뇨 3+, 두통 호소 · 산과 의료진 응급수술 중' }), [['created', D(28, 9, 5)], ['held', D(28, 9, 19), '산모병상 담당 의료진 부재']]);
    add('R-1228-05', 'haesol', 'daon', X(nb(34, 2210, 7, 9, '산소 투여'), { urgent: false, memo: '빈호흡, 산소포화도 91%' }), [['created', D(28, 10, 40)], ['held', D(28, 10, 52), '담당 의료진 수술 중']]);
    add('R-1228-06', 'bomgyeol', 'seoha', X(mt(34, 0, '임신중독증', 'maternal', '152/98', 140), { urgent: false, memo: '혈압 조절 안 됨' }), [['created', D(28, 11, 20)], ['accepted', D(28, 11, 29)], ['start', D(28, 12, 18)]]);
    add('R-1228-07', 'daon', 'hanbit', X(nb(30, 1380, 5, 7, 'CPAP'), { urgent: true, memo: '출생 후 호흡곤란, CPAP 적용 중' }), [['created', D(28, 12, 6)]]);
    add('R-1228-08', 'raon', 'hanbit', X(mt(33, 2, '조기진통', 'maternal', '126/80', 148), { urgent: false, memo: '자궁 수축 7분 간격' }), [['created', D(28, 12, 12)]]);
    add('R-1228-09', 'hanbit', 'bomgyeol', X(mt(35, 1, '조기진통', 'delivery', '120/76', 144), { urgent: false, memo: '자궁경부 4cm 개대 · 보호자 거주지 인근 분만 희망' }), [['created', D(28, 12, 18)], ['accepted', D(28, 12, 26)]]);
    add('R-1228-10', 'ieum', 'hanbit', X(mt(33, 6, '자궁경부무력증', 'maternal', '118/74', 152), { urgent: false, memo: '양막 돌출' }), [['created', D(28, 12, 22)], ['accepted', D(28, 12, 31)]]);
    add('R-1228-11', 'hanbit', 'bomgyeol', X(mt(36, 3, '분만 진행', 'delivery', '124/80', 140), { urgent: false, memo: '저위험 산모 · 보호자 거주지 인근 분만 희망' }), [['created', D(28, 12, 33)]]);
    return R;
  }
  // 열람 기록 — 의뢰 단계 기록에서 만든다(처리한 사람이 처리 1분 전에 상세를 열었다).
  function seedAccess(refs) {
    var L = [];
    refs.forEach(function (r) {
      r.events.forEach(function (e) {
        if (e.type === 'created') return;
        L.push({ at: e.at - MIN, user: e.by, hospital: userHospital(e.by), ref: r.id, action: '상세 열람' });
      });
    });
    L.sort(function (a, b) { return b.at - a.at; });
    return L;
  }
  function seedBackups() {
    var L = [];
    for (var i = 0; i < 7; i++) L.push({ at: D(28 - i, 3, 0) + ((i * 7) % 5) * MIN, sizeMb: 412 - i * 6 - (i % 3), result: 'ok', kind: '자동' });
    return L;
  }
  var TERMS = {
    service: { title: '이용약관', version: '1.0', effective: '2026년 12월 1일', body: [
      ['제1조 (목적)', '이 약관은 아람(이하 "서비스")이 참여 병원 직원에게 제공하는 병상 현황 공유와 환자 의뢰 기능의 이용 조건을 정합니다.'],
      ['제2조 (이용 대상)', '서비스는 참여 병원에 소속되어 병원 관리자의 승인을 받은 의사·간호사·행정 직원만 이용할 수 있습니다.'],
      ['제3조 (환자 정보)', '의뢰에는 환자 이름·주민등록번호를 입력하지 않으며, 의뢰 번호로만 식별합니다. 병원 등록번호는 보내는 병원의 기기와 인쇄본에만 남습니다.'],
      ['제4조 (열람 기록)', '환자 자료를 열람하거나 인쇄하면 일시·사용자·병원·의뢰 번호가 기록되며, 소속 병원 관리자가 확인할 수 있습니다.'],
      ['제5조 (알림)', '긴급 의뢰 알림은 방해 금지 시간에도 웹 푸시와 문자로 발송됩니다.']
    ] },
    privacy: { title: '개인정보 처리방침', version: '1.0', effective: '2026년 12월 1일', body: [
      ['1. 수집하는 항목', '직원: 이름, 소속 병원, 직군, 부서, 카카오 계정 식별값. 환자: 주수·체중·증상 등 이송 판단 요약(이름 없음).'],
      ['2. 이용 목적', '병상 현황 공유, 환자 의뢰와 이송 처리, 알림 발송, 통계 작성.'],
      ['3. 보관 기간', '의뢰 기록은 이송 완료 후 5년, 열람 기록은 3년 보관 후 파기합니다.'],
      ['4. 병원별 분리', '병원 관리자는 자기 병원이 보내거나 받은 의뢰와 그 열람 기록만 볼 수 있습니다.'],
      ['5. 백업', '모든 자료는 매일 03:00에 자동 백업됩니다.']
    ] }
  };

  /* ---------- 저장소 ---------- */
  function get(k, d) { try { var v = localStorage.getItem(P + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { localStorage.setItem(P + k, JSON.stringify(v)); }
  function ensure() {
    if (get('seeded')) return;
    var users = seedUsers();
    var refs = seedReferrals(users);
    set('hospitals', HOSPITALS);
    set('beds', seedBeds());
    set('thresholds', seedThresholds());
    set('users', users);
    set('referrals', refs);
    set('accessLog', seedAccess(refs));
    set('backups', seedBackups());
    set('terms', TERMS);
    set('evaluations', {});
    set('readAlerts', []);
    set('notifyPrefs', { created: true, response: true, transfer: true, beds: true, notice: true, dnd: true, dndStart: '22:00', dndEnd: '07:00' });
    set('session', { user: 'u1' });
    set('adminSession', { account: 'm1' });
    set('sync', { at: null, ok: true });
    set('clock', { start: Date.now(), last: SEED_NOW });
    set('seeded', 1);
  }
  function resetAll() {
    var ks = [];
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(P) === 0) ks.push(k); }
    ks.forEach(function (k) { localStorage.removeItem(k); });
    var ss = [];
    for (var j = 0; j < sessionStorage.length; j++) { var s = sessionStorage.key(j); if (s && s.indexOf(P) === 0) ss.push(s); }
    ss.forEach(function (k) { sessionStorage.removeItem(k); });
  }

  /* ---------- 시계(시연 시각: 12월 28일 12:40에서 실제 흐른 시간만큼, 최대 6시간) ---------- */
  function floorMin(t) { return Math.floor(t / MIN) * MIN; }
  function now() { var c = get('clock', { start: Date.now(), last: SEED_NOW }); return floorMin(Math.max(SEED_NOW + Math.min(Date.now() - c.start, 6 * 3600000), c.last)); }
  function tick() { var c = get('clock', { start: Date.now(), last: SEED_NOW }); var t = Math.max(now(), c.last + MIN); c.last = t; set('clock', c); return t; }
  function isToday(t) { var a = new Date(t), b = new Date(now()); return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function hm(t) { var d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function md(t) { var d = new Date(t); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
  function when(t) { return isToday(t) ? hm(t) : md(t) + ' ' + hm(t); }

  /* ---------- 조회 ---------- */
  function hospitals() { return get('hospitals', HOSPITALS); }
  function hospital(id) { return hospitals().filter(function (h) { return h.id === id; })[0]; }
  function users() { return get('users', []); }
  function user(id) { if (id === 'm1') return { id: 'm1', name: OPERATOR.name, hospital: null, role: 'master', job: '운영', dept: OPERATOR.org, status: 'approved' }; return users().filter(function (u) { return u.id === id; })[0]; }
  function userHospital(id) { var u = (get('users', null) || seedUsers()).filter(function (x) { return x.id === id; })[0]; return u ? u.hospital : null; }
  function referrals() { return get('referrals', []); }
  function referral(id) { return referrals().filter(function (r) { return r.id === id; })[0]; }
  function statusOf(r) { return EVENT_STATUS[r.events[r.events.length - 1].type]; }
  function eventOf(r, type) { for (var i = r.events.length - 1; i >= 0; i--) if (r.events[i].type === type) return r.events[i]; return null; }
  function distance(a, b) { var A = hospital(a), B = hospital(b); if (!A || !B) return 0; return Math.round(Math.sqrt(Math.pow(A.x - B.x, 2) + Math.pow(A.y - B.y, 2)) * 10) / 10; }
  function bed(hid, type) { var b = get('beds', {}); return b[hid] && b[hid][type]; }
  function free(hid, type) { var b = bed(hid, type); return b ? b.total - b.used : 0; }
  function threshold(hid, type) { var t = get('thresholds', {}); return (t[hid] && t[hid][type]) || { free: 3, full: 0 }; }
  // 상태 계산: 총 0 → 없음, 빈 ≤ 포화 기준 → 포화, 빈 ≥ 여유 기준 → 여유, 그 사이 → 혼잡
  function bedStatus(hid, type, override) {
    var b = bed(hid, type); if (!b || b.total === 0) return 'none';
    var f = override != null ? override : b.total - b.used;
    var t = threshold(hid, type);
    if (f <= t.full) return 'full';
    if (f >= t.free) return 'ok';
    return 'busy';
  }
  var BED_WORD = { ok: '여유', busy: '혼잡', full: '포화', none: '없음' };
  function refsFor(hid) { return referrals().filter(function (r) { return !hid || r.from === hid || r.to === hid; }); }
  // 오늘 이송 완료 기록 — 홈 카드·오늘 이송 목록·관리자 현황이 같은 함수로 센다(hid 없으면 참여 병원 전체).
  function doneTodayRefs(hid) { return refsFor(hid).filter(function (r) { var d = eventOf(r, 'done'); return d && isToday(d.at); }).sort(function (a, b) { return eventOf(b, 'done').at - eventOf(a, 'done').at; }); }
  // 지표 — 모든 화면이 이 함수만 부른다.
  function metrics(hid) {
    var rs = refsFor(hid);
    var recv = hid ? rs.filter(function (r) { return r.to === hid; }) : rs;
    var m = {
      pendingReceived: recv.filter(function (r) { return statusOf(r) === 'pending'; }).length,
      transferring: rs.filter(function (r) { return statusOf(r) === 'transferring'; }).length,
      doneToday: doneTodayRefs(hid).length,
      createdToday: rs.filter(function (r) { return isToday(r.events[0].at); }).length
    };
    return m;
  }
  function bedTotals(type) {
    var s = { total: 0, free: 0, ok: 0, busy: 0, full: 0, none: 0 };
    hospitals().forEach(function (h) { var b = bed(h.id, type); if (!b) return; s.total += b.total; s.free += b.total - b.used; s[bedStatus(h.id, type)]++; });
    return s;
  }
  function sync() { var s = get('sync', { at: null, ok: true }); var at = s.at || Math.floor(now() / (5 * MIN)) * 5 * MIN; return { at: at, next: at + 5 * MIN, ok: s.ok !== false }; }

  // 알림 — 의뢰 단계 기록에서 만든다(상대 병원이 한 일만).
  var ALERT_TEXT = {
    created: function (r, h) { return (r.urgent ? '긴급 의뢰' : '새 의뢰') + ' · ' + h.name; },
    accepted: function (r, h) { return h.name + '에서 수용했어요'; },
    held: function (r, h) { return h.name + '에서 보류했어요'; },
    start: function (r, h) { return h.name + '에서 이송을 시작했어요'; },
    done: function (r, h) { return h.name + '에서 이송 완료를 기록했어요'; },
    cancelled: function (r, h) { return h.name + '에서 의뢰를 취소했어요'; },
    rereferred: function (r, h) { return h.name + '에서 다른 병원에 재의뢰했어요'; }
  };
  function alertsFor(hid) {
    var read = get('readAlerts', []);
    var cutoff = new Date(2026, 11, 28, 12, 0).getTime();
    var out = [];
    refsFor(hid).forEach(function (r) {
      r.events.forEach(function (e, i) {
        var actor = userHospital(e.by);
        if (actor === hid) return;
        if (e.type === 'created' && r.to !== hid) return;
        var key = r.id + '#' + i;
        out.push({ key: key, at: e.at, type: e.type, ref: r.id, urgent: !!r.urgent && e.type === 'created', title: ALERT_TEXT[e.type](r, hospital(actor)), reason: e.reason, read: e.at < cutoff || read.indexOf(key) >= 0 });
      });
    });
    out.sort(function (a, b) { return b.at - a.at; });
    return out;
  }
  function markRead(keys) { var read = get('readAlerts', []); keys.forEach(function (k) { if (read.indexOf(k) < 0) read.push(k); }); set('readAlerts', read); }

  /* ---------- 변경 ---------- */
  function saveRefs(list) { set('referrals', list); }
  function addEvent(id, type, by, extra) {
    var list = referrals(); var r = list.filter(function (x) { return x.id === id; })[0];
    var actor = userHospital(by); var other = actor === r.from ? r.to : r.from;
    var n = users().filter(function (u) { return u.hospital === other && u.status === 'approved'; }).length;
    var urgent = !!r.urgent && (type === 'created');
    var e = { type: type, at: tick(), by: by, sent: { push: n, sms: urgent ? n : 0, dnd: urgent } };
    if (extra && extra.reason) e.reason = extra.reason;
    r.events.push(e);
    // 이송 완료 → 받는 병원의 해당 병상 사용 중 +1(같은 기록이 홈·병상·통계에 반영)
    if (type === 'done') { var b = get('beds', {}); var x = b[r.to][r.bed]; if (x && x.used < x.total) { x.used += 1; if (x.source === 'api') x.at = e.at; } set('beds', b); }
    saveRefs(list);
    return r;
  }
  function nextId() {
    var t = new Date(now()); var pre = 'R-' + String(t.getMonth() + 1).padStart(2, '0') + String(t.getDate()).padStart(2, '0') + '-';
    var n = referrals().filter(function (r) { return r.id.indexOf(pre) === 0; }).length + 1;
    return pre + String(n).padStart(2, '0');
  }
  function createReferral(data, by) {
    var list = referrals();
    var id = nextId();
    var n = users().filter(function (u) { return u.hospital === data.to && u.status === 'approved'; }).length;
    var r = { id: id, from: userHospital(by), to: data.to, events: [{ type: 'created', at: tick(), by: by, sent: { push: n, sms: data.urgent ? n : 0, dnd: !!data.urgent } }] };
    ['kind', 'bed', 'gaW', 'gaD', 'weight', 'apgar1', 'apgar5', 'resp', 'symptom', 'bp', 'fhr', 'memo', 'urgent', 'rereferredFrom', 'autoReplyAt'].forEach(function (k) { if (data[k] !== undefined && data[k] !== '') r[k] = data[k]; });
    list.push(r);
    if (data.rereferredFrom) {
      var o = list.filter(function (x) { return x.id === data.rereferredFrom; })[0];
      o.rereferredTo = id;
      o.events.push({ type: 'rereferred', at: r.events[0].at, by: by, sent: { push: 0, sms: 0, dnd: false } });
    }
    saveRefs(list);
    return r;
  }
  function logAccess(userId, refId, action) {
    var L = get('accessLog', []);
    L.unshift({ at: now(), user: userId, hospital: userHospital(userId), ref: refId, action: action });
    set('accessLog', L);
  }
  function setBedFree(hid, type, freeN, by) {
    var b = get('beds', {}); var x = b[hid][type];
    x.used = Math.max(0, Math.min(x.total, x.total - freeN)); x.source = 'manual'; x.by = by; x.at = tick();
    set('beds', b);
  }
  function syncNow(ok) { var s = { at: tick(), ok: ok !== false }; if (!s.ok) s.at = sync().at; set('sync', s); return sync(); }

  // 통계(관리자) — 받는 병원 기준
  function stats(fromT, toT, scope) {
    // 받는 병원 기준. 받은 의뢰 = 기간 안에 등록된 건, 수용·보류·재의뢰·완료 = 기간 안에 일어난 단계(홈·현황의 '오늘 완료'와 같은 셈)
    var inP = function (t) { return t >= fromT && t < toT; };
    var cnt = function (rs, type) { return rs.filter(function (r) { return r.events.some(function (e) { return e.type === type && inP(e.at); }); }).length; };
    var respOf = function (rs) { var v = []; rs.forEach(function (r) { var e = r.events.filter(function (x) { return x.type === 'accepted' || x.type === 'held'; })[0]; if (e && inP(e.at)) v.push((e.at - r.events[0].at) / MIN); }); return v.length ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length) : null; };
    var rows = hospitals().filter(function (h) { return !scope || h.id === scope; }).map(function (h) {
      var rs = referrals().filter(function (r) { return r.to === h.id; });
      return { id: h.id, name: h.name, kind: h.kind, received: rs.filter(function (r) { return inP(r.events[0].at); }).length, accepted: cnt(rs, 'accepted'), held: cnt(rs, 'held'), rereferred: cnt(rs, 'rereferred'), done: cnt(rs, 'done'), avgResp: respOf(rs) };
    });
    var sum = { received: 0, accepted: 0, held: 0, rereferred: 0, done: 0 };
    rows.forEach(function (r) { for (var k in sum) sum[k] += r[k]; });
    sum.avgResp = respOf(referrals().filter(function (r) { return !scope || r.to === scope; }));
    return { rows: rows, sum: sum };
  }
  function daily(fromT, toT, scope) {
    var days = [];
    for (var t = fromT; t < toT; t += 86400000) {
      var e = t + 86400000; var rs = referrals().filter(function (r) { return !scope || r.to === scope; });
      days.push({ at: t, received: rs.filter(function (r) { return r.events[0].at >= t && r.events[0].at < e; }).length, done: rs.filter(function (r) { var d = eventOf(r, 'done'); return d && d.at >= t && d.at < e; }).length });
    }
    return days;
  }

  root.Aram = {
    P: P, MIN: MIN, SEED_NOW: SEED_NOW, D: D, BED_TYPES: BED_TYPES, STATUS_WORD: STATUS_WORD, BED_WORD: BED_WORD, OPERATOR: OPERATOR,
    get: get, set: set, ensure: ensure, resetAll: resetAll,
    now: now, tick: tick, isToday: isToday, hm: hm, md: md, when: when,
    hospitals: hospitals, hospital: hospital, users: users, user: user, userHospital: userHospital,
    referrals: referrals, referral: referral, statusOf: statusOf, eventOf: eventOf, distance: distance,
    bed: bed, free: free, threshold: threshold, bedStatus: bedStatus, bedTotals: bedTotals, metrics: metrics, refsFor: refsFor, doneTodayRefs: doneTodayRefs, handlerOf: handlerOf,
    sync: sync, syncNow: syncNow, alertsFor: alertsFor, markRead: markRead,
    addEvent: addEvent, createReferral: createReferral, logAccess: logAccess, setBedFree: setBedFree,
    stats: stats, daily: daily
  };
})(window);
