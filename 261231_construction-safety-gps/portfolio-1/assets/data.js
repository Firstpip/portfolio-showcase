/* 오늘현장 — 한 벌의 기록(생성 규칙: plan.md 8절)과 계산 함수. 근로자 앱·관리자 웹이 함께 쓴다.
 * 원천 기록은 workers · applications · locations(오늘 5분 기록) · days(과거 날짜 요약 — 같은 생성기의 5분 기록에서 계산한 값) 뿐이다.
 * 화면의 숫자(오늘 출근·현장 안·전송 없음·근로일수·업체별 인원)는 모두 아래 계산 함수로만 나온다. */
(function (root) {
  'use strict';
  var KEY = 'onulsite.v1';
  var NOW_DATE = '2026-12-30', NOW_MIN = 640;           // 2026-12-30(수) 10:40 고정
  var WORK_START = 390, WORK_END = 1050;                // 근무 시간 06:30 ~ 17:30 — 이 시간 밖 위치 기록은 없다

  /* ---------- 날짜·시간 도구 ---------- */
  function ymd(d) { return d.toISOString().slice(0, 10); }
  function parse(s) { var p = s.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); }
  function addDays(s, n) { var d = parse(s); d.setUTCDate(d.getUTCDate() + n); return ymd(d); }
  function dow(s) { return parse(s).getUTCDay(); }
  function isWorkday(s) { return dow(s) !== 0 && s.slice(5) !== '12-25'; }
  function hm(min) { min = Math.round(min); var h = Math.floor(min / 60), m = min % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; }
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function md(s) { var p = s.split('-'); return +p[1] + '월 ' + +p[2] + '일'; }
  function mdw(s) { return md(s) + ' (' + DOW[dow(s)] + ')'; }
  function stamp(s) { return s ? mdw(s.slice(0, 10)) + ' ' + s.slice(11, 16) : ''; }   // 'YYYY-MM-DD HH:MM' → '12월 30일 (수) 10:40' (앱·관리자 공통)

  /* ---------- 결정적 난수(줄마다 따로 뽑지 않고, 목적별 씨앗 하나에서 순서대로) ---------- */
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = typeof seed === 'string' ? hash(seed) : seed; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(arr, r) { for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
  function tri(r, a, c, b) { var u = r(), f = (c - a) / (b - a); return u < f ? a + Math.sqrt(u * (b - a) * (c - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - c)); }

  /* ---------- 고정 정보 ---------- */
  var COMPANIES = [
    { key: 'seongjin', name: '성진철강', shape: 'circle', color: '#2563EB', trades: [['steel', '철골공', 14], ['weld', '용접공', 6], ['signal', '신호수', 4]], today: 21, zone: [0.40, 0.22, 0.62, 0.55] },
    { key: 'donghae', name: '동해철근', shape: 'square', color: '#D97706', trades: [['rebar', '철근공', 22], ['form', '형틀목공', 9]], today: 27, zone: [0.20, 0.40, 0.44, 0.80] },
    { key: 'hangyeol', name: '한결전기', shape: 'triangle', color: '#7C3AED', trades: [['elec', '전기공', 15]], today: 13, zone: [0.58, 0.18, 0.78, 0.45] },
    { key: 'woorim', name: '우림설비', shape: 'diamond', color: '#0891B2', trades: [['pipe', '배관공', 8], ['duct', '덕트공', 4]], today: 10, zone: [0.70, 0.48, 0.80, 0.66] },
    { key: 'saebom', name: '새봄토건', shape: 'pentagon', color: '#DB2777', trades: [['earth', '토공', 7], ['concrete', '콘크리트공', 8], ['operator', '장비 운전원', 3]], today: 16, zone: [0.52, 0.60, 0.72, 0.80] }
  ];
  var SITE = {
    id: 'site-1', name: '한빛 물류센터 신축공사', short: '한빛 물류센터', owner: '대운건설',
    addr: '경기 평택시 포승읍 한빛로 120 (가상 주소)',
    boundary: [[0.23, 0.13], [0.76, 0.135], [0.895, 0.52], [0.795, 0.855], [0.205, 0.85], [0.07, 0.555]],
    hours: '06:30~17:30'
  };
  // 성: 실제 한국 성 빈도(통계청 인구조사 상위 성 비중, %)를 따라 100명에 나눈다(최대 나머지 배분)
  var SURW = [['김', 21.5], ['이', 14.7], ['박', 8.4], ['최', 4.7], ['정', 4.3], ['강', 2.4], ['조', 2.1], ['윤', 2.0], ['장', 2.0], ['임', 1.7], ['한', 1.5], ['오', 1.5], ['서', 1.4], ['신', 1.4], ['권', 1.4], ['황', 1.4], ['안', 1.3], ['송', 1.3], ['류', 1.2], ['전', 1.1], ['홍', 1.1], ['고', 0.9], ['문', 0.9], ['양', 0.9], ['손', 0.9], ['배', 0.8], ['백', 0.8], ['허', 0.7], ['남', 0.6], ['심', 0.5], ['노', 0.5], ['하', 0.5], ['곽', 0.4], ['성', 0.4], ['차', 0.4], ['주', 0.4], ['우', 0.4], ['구', 0.4], ['민', 0.3], ['진', 0.3], ['나', 0.3], ['지', 0.3], ['엄', 0.3], ['채', 0.3], ['원', 0.3]];
  function surnameQuota(n) {
    var tot = SURW.reduce(function (s, x) { return s + x[1]; }, 0);
    var q = SURW.map(function (x, i) { var v = x[1] / tot * n; return { s: x[0], n: Math.floor(v), f: v - Math.floor(v), i: i }; });
    var left = n - q.reduce(function (s, x) { return s + x.n; }, 0);
    q.slice().sort(function (a, b) { return b.f - a.f || a.i - b.i; }).slice(0, left).forEach(function (x) { x.n++; });
    var out = []; q.forEach(function (x) { for (var k = 0; k < x.n; k++) out.push(x.s); });
    return out;
  }
  var GIVEN = ('민준 서준 도윤 예준 시우 하준 주원 지후 준우 준서 건우 현우 우진 선우 연우 유준 정우 승우 승현 시윤 준혁 은우 지환 승민 지훈 유찬 이준 민성 준영 시후 진우 지원 수호 재원 은찬 윤우 한결 동현 태윤 재민 민재 성현 영호 상훈 정훈 성호 동욱 재훈 병철 광수 영수 상철 기현 대현 종민 창호 경민 형준 석진 용준 진혁 철민 동수 승철 태호 한솔 민규 상우 재석 영진 경호 정민 성진 대호 인호 현수 기태 진수 종현 우석 희준 범수 명수 규현 상민 도현 준기 태훈 원석 영훈 정호 재형 문수 홍준 덕수 치훈 강민 인수 세훈 해준 의진 윤호 정석 상현 경수 용호 기범 순철 만수 혜진 수연 정희 미숙 경희').split(' ');

  function mask(phone) { return phone.replace(/^(\d{3})-\d{4}-(\d{4})$/, '$1-****-$2'); }
  function inPoly(x, y, poly) { var c = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c; } return c; }

  /* ---------- 생성기 ---------- */
  function generate() {
    var r = rng('w160363-names');
    // 근로자 100명의 이름: 성 셔플 × 이름 셔플(이름 겹침 없음)
    var given = shuffle(GIVEN.slice(), r), sur = shuffle(surnameQuota(100), r);
    var yu = sur.indexOf('윤'); var t0 = sur[16]; sur[16] = sur[yu]; sur[yu] = t0;   // 17번째 = 윤태석
    var names = [];
    for (var i = 0; i < 100; i++) names.push(sur[i] + given[i]);
    names[16] = '윤태석';

    // 업체·직종 자리 100개를 셔플해 배분(17번째 = 동해철근 철근공)
    var slots = [];
    COMPANIES.forEach(function (c) { c.trades.forEach(function (t) { for (var k = 0; k < t[2]; k++) slots.push([c.key, t[0]]); }); });
    var rs = rng('w160363-slots');
    shuffle(slots, rs);
    var yi = slots.findIndex(function (s) { return s[0] === 'donghae' && s[1] === 'rebar'; });
    var tmp = slots[16]; slots[16] = slots[yi]; slots[yi] = tmp;

    // 승인일: 1~16번 9/1~10/13, 17번 10/14, 18~97번 10/15~12/21, 98·99·100번 12/22·12/26·12/28
    function spread(from, to, n, rr) {
      var days = []; for (var d = from; d <= to; d = addDays(d, 1)) if (dow(d) !== 0 && d.slice(5) !== '12-25') days.push(d);
      var out = []; for (var k = 0; k < n; k++) { var pos = (k + 0.15 + rr() * 0.7) / n; out.push(days[Math.min(days.length - 1, Math.floor(pos * days.length))]); }
      return out;
    }
    var ra = rng('w160363-approve');
    var apprDates = spread('2026-09-01', '2026-10-13', 16, ra).concat(['2026-10-14']).concat(spread('2026-10-15', '2026-12-21', 80, ra)).concat(['2026-12-22', '2026-12-26', '2026-12-28']);

    var workers = [], applications = [], days = {};
    var rp = rng('w160363-phone');
    for (i = 0; i < 100; i++) {
      var id = 'w-' + String(i + 1).padStart(3, '0');
      var aDate = apprDates[i];
      var aMin = 450 + Math.floor(ra() * 600);              // 07:30 ~ 17:30
      var appDate, appMin;
      if (aMin < 600) { appDate = addDays(aDate, -1); appMin = 1080 + Math.floor(ra() * 240); }   // 전날 18:00~21:59 신청
      else { appDate = aDate; appMin = Math.max(390, aMin - 60 - Math.floor(ra() * 120)); }
      var phone = '010-' + String(2000 + Math.floor(rp() * 7900)) + '-' + String(1000 + Math.floor(rp() * 8999));
      if (i === 16) { aMin = 485; appDate = '2026-10-13'; appMin = 1180; phone = '010-7318-1952'; }
      var first = addDays(aDate, 1); while (!isWorkday(first)) first = addDays(first, 1);
      if (i === 16) first = aDate;                            // 윤태석: 10/14 08:05 승인 → 같은 날 08:31 첫 출근
      var appId = 'a-' + String(i + 1).padStart(3, '0');
      workers.push({ id: id, name: names[i], company: slots[i][0], trade: slots[i][1], phone: phone, appId: appId, approvedAt: aDate + ' ' + hm(aMin), firstDay: first });
      applications.push({ id: appId, name: names[i], phone: phone, company: slots[i][0], trade: slots[i][1], at: appDate + ' ' + hm(appMin), status: 'approved', doneAt: aDate + ' ' + hm(aMin), by: '정다은', workerId: id });
    }
    // 반려 2건, 대기 8건(최근 사흘, 업무 순서대로)
    applications.push({ id: 'a-101', name: '엄준호', phone: '010-4471-2208', company: 'woorim', trade: 'pipe', at: '2026-12-17 20:14', status: 'rejected', doneAt: '2026-12-18 09:12', by: '정다은', reason: '소속 업체 확인 불가' });
    applications.push({ id: 'a-102', name: '길도형', phone: '010-5932-6614', company: 'saebom', trade: 'earth', at: '2026-12-27 07:41', status: 'rejected', doneAt: '2026-12-27 10:03', by: '정다은', reason: '중복 신청' });
    applications.push({ id: 'a-103', name: '서민혁', phone: '010-3184-5527', company: 'hangyeol', trade: 'elec', at: '2026-12-29 18:20', status: 'pending' });
    applications.push({ id: 'a-104', name: '탁성민', phone: '010-6205-3391', company: 'saebom', trade: 'earth', at: '2026-12-30 06:52', status: 'pending' });
    applications.push({ id: 'a-105', name: '변지호', phone: '010-2867-4410', company: 'donghae', trade: 'form', at: '2026-12-30 07:05', status: 'pending' });
    applications.push({ id: 'a-106', name: '이재현', phone: '010-5126-7738', company: 'seongjin', trade: 'weld', at: '2026-12-28 19:12', status: 'pending' });
    applications.push({ id: 'a-107', name: '김성훈', phone: '010-9043-2215', company: 'woorim', trade: 'pipe', at: '2026-12-29 07:20', status: 'pending' });
    applications.push({ id: 'a-108', name: '박민호', phone: '010-3378-6602', company: 'saebom', trade: 'concrete', at: '2026-12-29 12:40', status: 'pending' });
    applications.push({ id: 'a-109', name: '최태민', phone: '010-8251-4907', company: 'donghae', trade: 'rebar', at: '2026-12-30 08:14', status: 'pending' });
    applications.push({ id: 'a-110', name: '정도훈', phone: '010-6619-0384', company: 'hangyeol', trade: 'elec', at: '2026-12-30 09:31', status: 'pending' });

    // 근로자별 성향: 평소 출근 시각, 출근 확률, 작업 위치
    var rt = rng('w160363-habit');
    var habit = workers.map(function (w, k) {
      var c = COMPANIES.find(function (x) { return x.key === w.company; });
      var z = c.zone;
      var hx = z[0] + rt() * (z[2] - z[0]), hy = z[1] + rt() * (z[3] - z[1]);
      return { base: tri(rt, 392, 428, 476), p: 0.80 + rt() * 0.16, hx: hx, hy: hy };
    });
    habit[16].base = 418;

    // 과거 날짜 요약(12/29까지): 같은 규칙으로 만든 5분 기록(출근 → 5분마다 → 마지막 현장 안)에서 첫 시각·마지막 시각·횟수를 남김
    var rd = rng('w160363-days');
    var yesterday = '2026-12-29';
    var yScore = workers.map(function (w, k) { return { k: k, s: rd() }; });
    var yForced = {}; [16, 97, 98, 99].forEach(function (k) { yForced[k] = true; });
    yScore.sort(function (a, b) { return (yForced[b.k] ? 2 : b.s) - (yForced[a.k] ? 2 : a.s); });
    var yesterdaySet = {}; yScore.slice(0, 84).forEach(function (o) { yesterdaySet[o.k] = true; });
    workers.forEach(function (w, k) {
      var h = habit[k], rec = {};
      for (var d = w.firstDay; d < NOW_DATE; d = addDays(d, 1)) {
        if (!isWorkday(d)) continue;
        var go;
        if (d === yesterday) go = !!yesterdaySet[k];
        else if (k === 16 && d.slice(0, 7) === '2026-12') go = ['2026-12-09', '2026-12-16', '2026-12-23'].indexOf(d) < 0;
        else if (k >= 97) go = true;
        else go = rd() < h.p;
        if (d === w.firstDay) go = true;
        if (!go) { rd(); continue; }
        var arr = Math.max(WORK_START, Math.round(h.base + (rd() - 0.5) * 16));
        if (d === w.firstDay) {
          var am = +w.approvedAt.slice(11, 13) * 60 + +w.approvedAt.slice(14, 16);
          if (w.approvedAt.slice(0, 10) === d) arr = Math.max(arr, am + 26);
        }
        var leave = 1000 + Math.floor(rd() * (WORK_END - 1000 + 1));   // 16:40 ~ 17:30(근무 시간 끝)
        var cnt = Math.floor((leave - arr) / 5) + 1, last = arr + (cnt - 1) * 5;
        rec[d] = [arr, last, cnt];
      }
      days[w.id] = rec;
    });

    // 오늘(12/30) 5분 위치 기록: 업체별 출근 인원 표(21·27·13·10·16 = 87)대로
    var rn = rng('w160363-today');
    var attend = {};
    COMPANIES.forEach(function (c) {
      var members = workers.map(function (w, k) { return k; }).filter(function (k) { return workers[k].company === c.key; });
      var keep = members.filter(function (k) { return k === 16 || k >= 97; });
      var rest = shuffle(members.filter(function (k) { return keep.indexOf(k) < 0; }), rn);
      keep.concat(rest).slice(0, c.today).forEach(function (k) { attend[k] = true; });
    });
    var attendList = Object.keys(attend).map(Number).sort(function (a, b) { return a - b; });
    var pool = shuffle(attendList.filter(function (k) { return k !== 16 && k < 97; }), rn);
    var stale = { }; stale[pool[0]] = 595; stale[pool[1]] = 605; stale[pool[2]] = 612;   // 마지막 전송 09:55 · 10:05 · 10:12
    var out = {}; out[pool[3]] = 560; out[pool[4]] = 602;                                  // 현장에서 나간 시각 09:20 · 10:02
    var late = {}; late[pool[5]] = 483; late[pool[6]] = 507; late[pool[7]] = 518;         // 지각 08:03 · 08:27 · 08:38
    var locations = {};
    attendList.forEach(function (k) {
      var w = workers[k], h = habit[k];
      var arr = k === 16 ? 418 : (late[k] || Math.round(Math.min(479, Math.max(WORK_START, h.base + (rn() - 0.5) * 18))));
      var end = NOW_MIN;
      if (stale[k] !== undefined) { arr = arr - (((arr - stale[k]) % 5) + 5) % 5; end = stale[k]; }
      if (out[k] !== undefined) arr = arr - (((arr - out[k]) % 5) + 5) % 5;
      while (arr < WORK_START) arr += 5;                       // 위상을 맞춘 뒤에도 06:30 전 기록은 만들지 않는다
      var pts = [], x = h.hx, y = h.hy, bgRun = 0;
      for (var t = arr; t <= end; t += 5) {
        var inside = true;
        if (out[k] !== undefined && t >= out[k]) { inside = false; x = 0.40 + rn() * 0.2; y = 0.93 + rn() * 0.03; }
        else { x = Math.min(0.88, Math.max(0.12, x + (rn() - 0.5) * 0.012)); y = Math.min(0.82, Math.max(0.16, y + (rn() - 0.5) * 0.012)); if (!inPoly(x, y, SITE.boundary)) { x = h.hx; y = h.hy; } }
        if (bgRun > 0) bgRun--; else if (rn() < 0.095) bgRun = 3 + Math.floor(rn() * 5);
        pts.push([t, Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000, inside ? 1 : 0, bgRun > 0 ? 1 : 0]);
      }
      // 지하·철골 내부 작업 중 전파가 약해 위치가 오지 않은 구간: 약 12%(윤태석 포함)가 오전에 10분(2회) 빠짐
      if (k === 16 || rn() < 0.12) {
        var cand = pts.map(function (p, ix) { return ix; }).filter(function (ix) { return ix > 2 && ix < pts.length - 3 && pts[ix][3] && pts[ix][0] >= 450 && pts[ix][0] <= 570; });
        if (cand.length) { var g0 = k === 16 ? cand.find(function (ix) { return pts[ix][0] >= 463; }) : cand[Math.floor(rn() * cand.length)]; if (g0 !== undefined) pts.splice(g0, 2); }
      }
      locations[w.id] = pts;
    });

    // 근로자 앱 알림(윤태석) 9건
    var alerts = [
      { id: 'n9', kind: 'notice', title: '12월 31일 (목) 오전 타워크레인 정기 점검 — 06:30~08:00 크레인 하부 출입 금지', from: '현장 사무실', date: '2026-12-30', time: '06:10', unread: true },
      { id: 'n8', kind: 'notice', title: '12월 안전 공지: 한파 대비 작업 중지 기준(영하 12도 이하)', from: '안전관리팀', date: '2026-12-29', time: '16:40', unread: true },
      { id: 'n7', kind: 'notice', title: '연말 휴무 안내: 1월 1일 (금) 현장 휴무', from: '현장 사무실', date: '2026-12-28', time: '17:05' },
      { id: 'n6', kind: 'approval', title: '위치 권한이 항상 허용으로 바뀌었어요. 앱을 닫아도 5분마다 전송돼요', from: '오늘현장', date: '2026-12-21', time: '07:02' },
      { id: 'n5', kind: 'notice', title: '동해철근 철근 반입 일정 변경 — 2동 북측 적치장 사용', from: '공무팀', date: '2026-12-18', time: '13:22' },
      { id: 'n4', kind: 'notice', title: '12월 정기 안전교육: 12월 12일 (토) 07:00 현장 사무실 앞', from: '안전관리팀', date: '2026-12-10', time: '18:30' },
      { id: 'n3', kind: 'notice', title: '현장 경계 조정: 남측 자재 적치장이 현장 안에 포함됩니다', from: '현장 사무실', date: '2026-11-25', time: '09:00' },
      { id: 'n2', kind: 'approval', title: '출근이 처음 기록되었어요 · 10월 14일 (수) 08:31', from: '오늘현장', date: '2026-10-14', time: '08:31' },
      { id: 'n1', kind: 'approval', title: '가입이 승인되었어요. 이제 위치 전송을 시작할 수 있어요', from: '정다은 · 대운건설', date: '2026-10-14', time: '08:05' }
    ];

    return {
      v: 3, now: { date: NOW_DATE, min: NOW_MIN }, site: SITE,
      companies: COMPANIES.map(function (c) { return { key: c.key, name: c.name, shape: c.shape, color: c.color, trades: c.trades.map(function (t) { return { key: t[0], name: t[1] }; }) }; }),
      workers: workers, applications: applications, days: days, locations: locations,
      clock: 0, settings: { interval: 5, staleMin: 15, siteName: SITE.name, siteAddr: SITE.addr, hours: SITE.hours },
      app: { permission: 'always', battery: false, notify: true, alerts: alerts, todo: { perm: true, notice: false, battery: false } },
      admin: { name: '정다은', team: '대운건설 안전관리팀', email: 'daeun.jung@onulsite.example' },
      notifyLog: []
    };
  }

  /* ---------- 저장소 ---------- */
  var db = null;
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { db = JSON.parse(raw); if (db && db.v === 3) return db; } } catch (e) { /* 손상되면 다시 만든다 */ }
    db = generate(); save(); return db;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 저장 공간 부족 시 메모리로만 */ } }
  function resetAll() { Object.keys(localStorage).filter(function (k) { return k.indexOf(KEY) === 0; }).forEach(function (k) { localStorage.removeItem(k); }); }

  /* ---------- 계산 함수(화면 숫자의 유일한 출처) ---------- */
  function company(key) { return db.companies.find(function (c) { return c.key === key; }); }
  function trade(ck, tk) { var c = company(ck); var t = c && c.trades.find(function (x) { return x.key === tk; }); return t ? t.name : ''; }
  function worker(id) { return db.workers.find(function (w) { return w.id === id; }); }
  function todayPts(id) { return db.locations[id] || null; }
  function lastPt(id) { var p = todayPts(id); return p && p.length ? p[p.length - 1] : null; }
  // 근로자 상태: inside(현장 안) · stale(전송 없음) · outside(현장 밖) · absent(미출근)
  function status(id) {
    var lp = lastPt(id); if (!lp) return 'absent';
    if (NOW_MIN - lp[0] > db.settings.staleMin) return 'stale';
    return lp[3] ? 'inside' : 'outside';
  }
  function arrival(id, date) {
    if (!date || date === NOW_DATE) { var p = todayPts(id); if (!p) return null; var f = p.find(function (x) { return x[3]; }); return f ? f[0] : null; }
    var d = db.days[id] && db.days[id][date]; return d ? d[0] : null;
  }
  function attendanceOn(date) {
    var rows = [];
    db.workers.forEach(function (w) {
      var a = arrival(w.id, date); if (a === null) return;
      var last, cnt;
      if (date === NOW_DATE) { var p = todayPts(w.id); last = p[p.length - 1][0]; cnt = p.length; }
      else { var d = db.days[w.id][date]; last = d[1]; cnt = d[2]; }
      rows.push({ w: w, arr: a, last: last, cnt: cnt, st: date === NOW_DATE ? status(w.id) : 'done' });
    });
    rows.sort(function (a, b) { return a.arr - b.arr || (a.w.id < b.w.id ? -1 : 1); });
    return rows;
  }
  function todayStats() {
    var s = { attended: 0, inside: 0, stale: 0, outside: 0 };
    db.workers.forEach(function (w) { var st = status(w.id); if (st === 'absent') return; s.attended++; s[st]++; });
    return s;
  }
  function workDays(id, ym) {   // ym 'YYYY-MM' → [{date, arr, last, cnt}]
    var out = [], d = db.days[id] || {};
    Object.keys(d).sort().forEach(function (k) { if (k.slice(0, 7) === ym) out.push({ date: k, arr: d[k][0], last: d[k][1], cnt: d[k][2] }); });
    if (NOW_DATE.slice(0, 7) === ym && todayPts(id)) { var p = todayPts(id); out.push({ date: NOW_DATE, arr: arrival(id), last: p[p.length - 1][0], cnt: p.length, today: true }); }
    return out;
  }
  function firstWork(id) { var d = db.days[id] || {}; var ks = Object.keys(d).sort(); return ks[0] || (todayPts(id) ? NOW_DATE : null); }
  /* 한 달 근로 요약(앱 출근 기록·관리자 근로자 상세가 함께 쓴다)
   * 기간: 그 달 1일과 승인일 중 늦은 날 ~ 그 달 말일과 오늘 중 이른 날. 승인 전 날짜는 세지 않는다.
   * work: 출근한 날, miss: 첫 근무일 이후 근로일인데 기록 없는 날(오늘 제외), off: 기간 안 휴무일(일요일·12/25),
   * possible: 첫 근무일 이후 근로일 수(오늘 포함), planned: 아직 첫 출근 전이면 첫 근무 예정일 */
  function monthEnd(ym) { return addDays((+ym.slice(5) === 12 ? (+ym.slice(0, 4) + 1) + '-01' : ym.slice(0, 5) + String(+ym.slice(5) + 1).padStart(2, '0')) + '-01', -1); }
  function monthInfo(id, ym) {
    var w = worker(id), appr = w.approvedAt.slice(0, 10), end = monthEnd(ym);
    var from = appr > ym + '-01' ? appr : ym + '-01', to = end < NOW_DATE ? end : NOW_DATE;
    var list = workDays(id, ym), map = {}; list.forEach(function (r) { map[r.date] = r; });
    var fw = firstWork(id), workFrom = fw || w.firstDay, miss = [], off = [], possible = 0;
    for (var d = from; d <= to; d = addDays(d, 1)) {
      if (!isWorkday(d)) { off.push(d); continue; }
      if (d < workFrom) continue;
      possible++;
      if (!map[d] && d < NOW_DATE) miss.push(d);
    }
    return { from: from, to: to, empty: from > to, list: list, map: map, miss: miss, off: off, possible: possible, planned: fw ? null : w.firstDay, startYm: appr.slice(0, 7) };
  }
  function pending() { return db.applications.filter(function (a) { return a.status === 'pending'; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }); }
  function processed() { return db.applications.filter(function (a) { return a.status !== 'pending'; }).sort(function (a, b) { return a.doneAt < b.doneAt ? 1 : -1; }); }
  function headcount(ck) { return db.workers.filter(function (w) { return !ck || w.company === ck; }).length; }
  // 조작 시각: 기준 시각 10:40에서 조작마다 흐르는 시계(신청 → 승인이 같은 분에 찍히지 않게)
  function tick(n) { db.clock = Math.min(600, (db.clock || 0) + (n || 1)); return nowStamp(); }
  function nowStamp() { return NOW_DATE + ' ' + hm(NOW_MIN + (db && db.clock || 0)); }

  /* 승인·반려(관리자) — 결과는 같은 기록에 남고 앱이 읽는다 */
  function approve(appId, by) {
    var a = db.applications.find(function (x) { return x.id === appId; }); if (!a || a.status !== 'pending') return null;
    var n = db.workers.length + 1, id = 'w-' + String(n).padStart(3, '0');
    while (worker(id)) { n++; id = 'w-' + String(n).padStart(3, '0'); }
    a.status = 'approved'; a.doneAt = tick(2); a.by = by; a.workerId = id; delete a.reason;
    var first = addDays(NOW_DATE, 1); while (!isWorkday(first)) first = addDays(first, 1);
    db.workers.push({ id: id, name: a.name, company: a.company, trade: a.trade, phone: a.phone, appId: a.id, approvedAt: a.doneAt, firstDay: first, added: true });
    db.days[id] = {};
    save(); return a;
  }
  function undoApprove(appId) {
    var a = db.applications.find(function (x) { return x.id === appId; }); if (!a || a.status !== 'approved' || !a.workerId) return;
    db.workers = db.workers.filter(function (w) { return w.id !== a.workerId; }); delete db.days[a.workerId];
    a.status = 'pending'; delete a.doneAt; delete a.by; delete a.workerId; save();
  }
  function reject(appId, reason, by) {
    var a = db.applications.find(function (x) { return x.id === appId; }); if (!a || a.status !== 'pending') return null;
    a.status = 'rejected'; a.reason = reason; a.doneAt = tick(2); a.by = by; save(); return a;
  }
  function addApplication(f) {
    var n = db.applications.length + 1, id = 'a-' + String(n).padStart(3, '0');
    while (db.applications.find(function (x) { return x.id === id; })) { n++; id = 'a-' + String(n).padStart(3, '0'); }
    var a = { id: id, name: f.name, phone: f.phone, company: f.company, trade: f.trade, at: tick(1), status: 'pending', mine: true };
    db.applications.push(a); save(); return a;
  }

  root.OS = {
    KEY: KEY, NOW_DATE: NOW_DATE, NOW_MIN: NOW_MIN, DOW: DOW,
    load: load, save: save, resetAll: resetAll, db: function () { return db; },
    hm: hm, md: md, mdw: mdw, stamp: stamp, addDays: addDays, dow: dow, isWorkday: isWorkday, mask: mask, inPoly: inPoly, parse: parse,
    company: company, trade: trade, worker: worker, todayPts: todayPts, lastPt: lastPt, status: status, arrival: arrival,
    attendanceOn: attendanceOn, todayStats: todayStats, workDays: workDays, firstWork: firstWork, monthInfo: monthInfo, monthEnd: monthEnd,
    WORK_START: WORK_START, WORK_END: WORK_END, tick: tick,
    pending: pending, processed: processed, headcount: headcount, nowStamp: nowStamp,
    approve: approve, undoApprove: undoApprove, reject: reject, addApplication: addApplication,
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  };
})(window);
