/* 공사온 — 샘플 데이터(시드 고정 생성) + 저장소(localStorage `gongsaon:*`). 외부 요청 없음. */
(function (root) {
  'use strict';
  var GS = root.GS = {};

  /* ---------- 기본 목록 ---------- */
  GS.REGIONS = [
    ['seoul', '서울'], ['gyeonggi', '경기'], ['incheon', '인천'], ['busan', '부산'], ['daegu', '대구'], ['gwangju', '광주'],
    ['daejeon', '대전'], ['ulsan', '울산'], ['sejong', '세종'], ['gangwon', '강원'], ['chungbuk', '충북'], ['chungnam', '충남'],
    ['jeonbuk', '전북'], ['jeonnam', '전남'], ['gyeongbuk', '경북'], ['gyeongnam', '경남'], ['jeju', '제주']
  ].map(function (r) { return { code: r[0], name: r[1] }; });
  GS.TYPES = [
    ['civil', '토목', '토목공사업'], ['arch', '건축', '건축공사업'], ['elec', '전기', '전기공사업'], ['comm', '통신', '정보통신공사업'],
    ['fire', '소방', '소방시설공사업'], ['landscape', '조경', '조경공사업'], ['pave', '포장', '포장공사업'], ['rc', '철근콘크리트', '철근·콘크리트공사업'],
    ['plumb', '상하수도설비', '상하수도설비공사업'], ['mech', '기계설비', '기계설비공사업'], ['interior', '실내건축', '실내건축공사업'], ['steel', '철강재설치', '철강구조물공사업']
  ].map(function (t) { return { code: t[0], name: t[1], license: t[2] }; });
  GS.KINDS = [{ code: 'bid', name: '입찰공고' }, { code: 'rebid', name: '재공고' }, { code: 'revise', name: '정정공고' }, { code: 'pre', name: '사전규격' }];
  GS.METHODS = ['적격심사', '종합심사낙찰제', '최저가'];
  var byCode = function (list) { var m = {}; list.forEach(function (x) { m[x.code] = x; }); return m; };
  GS.R = byCode(GS.REGIONS); GS.T = byCode(GS.TYPES); GS.K = byCode(GS.KINDS);
  GS.regionName = function (c) { return (GS.R[c] || {}).name || c; };
  GS.typeName = function (c) { return (GS.T[c] || {}).name || '미분류'; };

  /* ---------- 날짜·숫자 형식 (한 가지 형식만: '12월 30일(화) 10:00', '18억 4,320만 원') ---------- */
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  var t0 = new Date(); t0.setHours(0, 0, 0, 0);
  GS.today = t0;
  GS.dayOffset = function (n, h, m) { var d = new Date(t0); d.setDate(d.getDate() + n); d.setHours(h || 0, m || 0, 0, 0); return d; };
  var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  GS.fmtDay = function (d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일(' + DOW[d.getDay()] + ')'; };
  GS.fmtShort = function (d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; };
  GS.fmtTime = function (d) { return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
  GS.fmtDate = function (d) { return GS.fmtDay(d) + ' ' + GS.fmtTime(d); };
  GS.isoDate = function (d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  GS.comma = function (n) { return Math.round(n).toLocaleString('en-US'); };
  GS.fmtMoney = function (won) {
    var eok = Math.floor(won / 1e8), man = Math.round((won - eok * 1e8) / 1e4);
    if (man === 10000) { eok += 1; man = 0; }
    if (!eok) return GS.comma(man) + '만 원';
    return eok.toLocaleString('en-US') + '억' + (man ? ' ' + GS.comma(man) + '만' : '') + ' 원';
  };
  GS.fmtWon = function (won) { return GS.comma(won) + '원'; };
  GS.daysLabel = function (n) { return n <= 0 ? 'D-day' : 'D-' + n; };
  GS.relTime = function (mins) {
    if (mins < 1) return '방금';
    if (mins < 60) return mins + '분 전';
    if (mins < 60 * 24) return Math.floor(mins / 60) + '시간 전';
    return Math.floor(mins / 1440) + '일 전';
  };

  /* ---------- 시드 난수 ---------- */
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  GS.hash = function (s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  GS.rng = function (seed) { return mulberry(typeof seed === 'string' ? GS.hash(seed) : seed); };
  var rnd = GS.rng(160296);
  var pick = function (arr, r) { return arr[Math.floor((r || rnd)() * arr.length)]; };
  var wpick = function (pairs, r) { var tot = 0, i; for (i = 0; i < pairs.length; i++) tot += pairs[i][1]; var x = (r || rnd)() * tot; for (i = 0; i < pairs.length; i++) { x -= pairs[i][1]; if (x < 0) return pairs[i][0]; } return pairs[0][0]; };
  var bad = function (v) { return String(v).indexOf('404') >= 0; };   // '찾을 수 없음' 오탐 방지
  var safeInt = function (n, step) { n = Math.round(n); while (bad(n) || bad(GS.comma(n)) || bad(GS.fmtMoney(n))) n += (step || 1); return n; };
  GS.safeInt = safeInt;

  /* ---------- 지역별 지명·발주기관 ---------- */
  var PLACES = {
    seoul: [['마곡', '강서구'], ['상계', '노원구'], ['신내', '중랑구'], ['구로', '구로구'], ['수서', '강남구'], ['불광', '은평구'], ['망원', '마포구'], ['가양', '강서구']],
    gyeonggi: [['별내', '남양주시'], ['다산', '남양주시'], ['동탄', '화성시'], ['광교', '수원시'], ['운정', '파주시'], ['고덕', '평택시'], ['미사', '하남시'], ['민락', '의정부시'], ['갈매', '구리시'], ['옥정', '양주시'], ['배곧', '시흥시'], ['장기', '김포시']],
    incheon: [['송도', '인천광역시 연수구'], ['청라', '인천광역시 서구'], ['검단', '인천도시공사'], ['영종', '인천광역시 중구']],
    busan: [['명지', '부산광역시 강서구'], ['정관', '기장군'], ['센텀', '해운대구'], ['다대', '사하구']],
    daegu: [['수성', '대구광역시 수성구'], ['테크노폴리스', '달성군'], ['칠곡', '대구광역시 북구']],
    gwangju: [['첨단', '광주광역시 광산구'], ['효천', '광주광역시 남구']],
    daejeon: [['도안', '대전광역시 유성구'], ['관저', '대전광역시 서구']],
    ulsan: [['송정', '울산광역시 북구'], ['다운', '울산광역시 중구']],
    sejong: [['나성', '세종특별자치시'], ['반곡', '행정중심복합도시건설청']],
    gangwon: [['퇴계', '춘천시'], ['단구', '원주시'], ['교동', '강릉시']],
    chungbuk: [['오송', '청주시'], ['호암', '충주시']],
    chungnam: [['불당', '천안시'], ['내포', '충청남도 건설본부'], ['탕정', '아산시']],
    jeonbuk: [['에코시티', '전주시'], ['수송', '군산시']],
    jeonnam: [['남악', '무안군'], ['신대', '순천시'], ['상동', '목포시']],
    gyeongbuk: [['양덕', '포항시'], ['옥계', '구미시'], ['용상', '안동시']],
    gyeongnam: [['양산', '양산시'], ['대방', '창원시'], ['가호', '진주시']],
    jeju: [['노형', '제주특별자치도'], ['대정', '서귀포시']]
  };
  var TITLES = {
    civil: ['{p} 하수관로 정비공사', '{p} 도로 확장공사', '{p}천 생태하천 복원공사', '{p} 교량 보수보강공사', '{p} 상수도 관로 교체공사', '{p} 배수지 신설공사', '{p} 농로 확포장공사', '{p} 우수저류시설 설치공사', '{p} 소규모 위험시설 정비공사'],
    arch: ['{p} 행정복지센터 신축공사', '{p}초 다목적강당 증축 건축공사', '{p} 공공도서관 리모델링공사', '{p} 청소년수련관 증축공사', '{p} 경로당 신축 건축공사', '{p} 공영주차장 복합청사 신축공사'],
    elec: ['{p} 가로등 LED 교체 전기공사', '{p} 변전설비 개량공사', '{p} 공공청사 태양광 발전설비 설치공사', '{p} 전기차 충전시설 설치공사'],
    comm: ['{p} CCTV 통합관제 통신공사', '{p} 공공와이파이 확충 통신공사', '{p} 재난방송 설비 교체공사', '{p} 스마트 횡단보도 구축공사'],
    fire: ['{p} 공동주택 소방시설 개선공사', '{p} 전통시장 스프링클러 설치공사', '{p} 지하주차장 소방설비 보강공사'],
    landscape: ['{p} 근린공원 조성공사', '{p} 가로수 정비 조경공사', '{p} 하천변 산책로 조경공사', '{p} 어린이공원 리모델링 조경공사'],
    pave: ['{p} 노후 도로 재포장공사', '{p} 보도 정비 포장공사', '{p} 자전거도로 포장공사'],
    rc: ['{p} 옹벽 보강 철근콘크리트공사', '{p} 지하차도 구조물 보수공사'],
    plumb: ['{p} 하수처리장 설비 개량공사', '{p} 정수장 여과지 설비 교체공사', '{p} 마을상수도 설비 개선공사'],
    mech: ['{p} 공공청사 냉난방설비 교체공사', '{p} 체육관 환기설비 개선공사'],
    interior: ['{p} 주민센터 실내 환경개선공사', '{p} 작은도서관 실내건축공사'],
    steel: ['{p} 보행육교 철골 보강공사', '{p} 방음벽 철강재 설치공사']
  };
  var REGION_W = [['gyeonggi', 22], ['seoul', 13], ['incheon', 6], ['busan', 6], ['daegu', 4], ['gwangju', 3], ['daejeon', 3], ['ulsan', 3], ['sejong', 2], ['gangwon', 5], ['chungbuk', 4], ['chungnam', 5], ['jeonbuk', 4], ['jeonnam', 5], ['gyeongbuk', 6], ['gyeongnam', 6], ['jeju', 2]];
  var TYPE_W = [['civil', 26], ['arch', 18], ['elec', 12], ['comm', 8], ['fire', 6], ['landscape', 7], ['pave', 6], ['rc', 4], ['plumb', 5], ['mech', 4], ['interior', 2], ['steel', 2]];
  var KIND_W = [['bid', 80], ['rebid', 8], ['revise', 8], ['pre', 4]];

  function makeBudget(r) {
    var lo = Math.log(0.4e8), hi = Math.log(260e8);
    var v = Math.exp(lo + (hi - lo) * Math.pow(r(), 1.25));
    return safeInt(Math.round(v / 1e4) * 1e4 + Math.floor(r() * 9) * 1e4, 1e4);
  }
  function methodFor(b, r) { if (b >= 100e8) return '종합심사낙찰제'; if (b < 2e8 && r() < 0.3) return '최저가'; return '적격심사'; }
  function finish(n) {
    n.est = safeInt(Math.round(n.budget * 0.9091 / 1e4) * 1e4, 1e4);
    n.regionLimit = n.budget < 100e8;
    n.license = (GS.T[n.type] || {}).license || '해당 공종 면허';
    n.joint = n.budget >= 30e8 ? '공동도급 허용(분담이행)' : '공동도급 불허';
    n.deadline = GS.dayOffset(n.daysLeft, n.hour || 10, 0);
    n.open = GS.dayOffset(n.daysLeft, (n.hour || 10) + 1, 0);
    n.reg = GS.dayOffset(-n.regDaysAgo, 9 + (GS.hash(n.id) % 8), (GS.hash(n.id) % 4) * 15);
    n.status = n.status || '게시중';
    n.source = n.source || '수집';
    return n;
  }
  GS.finishNotice = finish;

  /* ---------- 공고 생성 ---------- */
  var HAND = [
    ['R26BK00418211', '별내지구 하수관로 정비공사', '남양주시', 'gyeonggi', 'civil', 1843200000, 2, 0, 128],
    ['R26BK00418237', '다산신도시 우수관로 개량공사', '남양주시', 'gyeonggi', 'civil', 976100000, 6, 1, 41],
    ['R26BK00418252', '동탄2 공영주차장 진입도로 확장공사', '화성시', 'gyeonggi', 'civil', 2638500000, 11, 1, 63],
    ['R26BK00418268', '운정 소하천 정비 및 호안 보강공사', '파주시', 'gyeonggi', 'civil', 719400000, 4, 2, 27],
    ['R26BK00418283', '평택 고덕 배수지 연결관로 부설공사', '평택시', 'gyeonggi', 'civil', 4120700000, 17, 3, 88],
    ['R26BK00418297', '광교 저류지 준설 및 정비공사', '수원시', 'gyeonggi', 'civil', 385600000, 9, 0, 19],
    ['R26BK00418312', '하남 미사 강변 산책로 조경공사', '하남시', 'gyeonggi', 'landscape', 523000000, 8, 0, 22],
    ['R26BK00418339', '의정부 민락 보행환경 개선 토목공사', '의정부시', 'gyeonggi', 'civil', 1264800000, 21, 2, 35],
    ['R26BK00418351', '마곡 열린공원 수경시설 조경공사', '서울특별시 강서구', 'seoul', 'landscape', 691400000, 12, 0, 17],
    ['R26BK00418366', '상계동 노후 상수관 교체공사', '서울특별시 노원구', 'seoul', 'civil', 1428600000, 3, 0, 52],
    ['R26BK00418378', '구리 갈매 근린공원 조성공사', '구리시', 'gyeonggi', 'landscape', 1130700000, 14, 0, 30],
    ['R26BK00418385', '김포 장기동 수변 데크로드 보수공사', '김포시', 'gyeonggi', 'civil', 281500000, 1, 0, 14],
    ['R26BK00418393', '하남 미사 행복주택 커뮤니티센터 신축공사', '하남시', 'gyeonggi', 'arch', 2215300000, 15, 0, 46],
    ['R26BK00418418', '상계 청소년문화의집 증축 건축공사', '서울특별시 노원구', 'seoul', 'arch', 867200000, 10, 0, 21],
    ['R26BK00418427', '옥정 공공체육관 신축공사', '양주시', 'gyeonggi', 'arch', 3762900000, 19, 0, 39]
  ];
  var BASE = [];
  HAND.forEach(function (h) {
    BASE.push(finish({ id: h[0], title: h[1], agency: h[2], region: h[3], type: h[4], kind: 'bid', budget: h[5], daysLeft: h[6], regDaysAgo: h[7], watchers: h[8], method: methodFor(h[5], function () { return 0.9; }), hour: 10, corrections: h[0] === 'R26BK00418211' ? 2 : 0, qna: h[0] === 'R26BK00418211' ? 5 : 1 }));
  });
  var used = {}; BASE.forEach(function (n) { used[n.id] = 1; });
  var titleSeen = {};
  for (var i = 0; i < 1300; i++) {
    var region = wpick(REGION_W), type = wpick(TYPE_W);
    var pl = pick(PLACES[region]);
    var title = pick(TITLES[type]).replace('{p}', pl[0]);
    if (titleSeen[title]) title = title.replace('공사', '공사(' + (titleSeen[title] + 1) + '차)');
    titleSeen[title.replace(/\(\d차\)/, '')] = (titleSeen[title.replace(/\(\d차\)/, '')] || 0) + 1;
    var idn = 400000 + i * 7 + Math.floor(rnd() * 5), id; do { id = 'R26BK' + String(idn++).padStart(8, '0'); } while (used[id] || bad(id)); used[id] = 1;
    var budget = makeBudget(rnd);
    var daysLeft = Math.floor(rnd() * 41);
    var regDaysAgo = Math.floor(rnd() * 21);
    var pref = (region === 'gyeonggi' || region === 'seoul') && (type === 'civil' || type === 'landscape');
    if (pref && regDaysAgo === 0) regDaysAgo = 1 + Math.floor(rnd() * 5);   // 오늘 새 맞춤 공고 수를 고정(손으로 만든 7건)
    if (pref && daysLeft < 3) daysLeft = 3 + Math.floor(rnd() * 6);          // 첫 추천 공고(D-2)보다 마감이 이른 일치 공고를 만들지 않음
    if ((region === 'gyeonggi' || region === 'seoul') && type === 'arch' && regDaysAgo === 0) regDaysAgo = 1;
    BASE.push(finish({
      id: id, title: title, agency: pl[1], region: region, type: type, kind: wpick(KIND_W), budget: budget, daysLeft: daysLeft, regDaysAgo: regDaysAgo,
      watchers: safeInt(Math.floor(rnd() * 90) + 3), method: methodFor(budget, rnd), hour: pick([10, 10, 11, 14, 15]), corrections: rnd() < 0.15 ? 1 : 0, qna: Math.floor(rnd() * 4)
    }));
  }

  /* ---------- 입찰 결과(개찰된 지난 공고) ---------- */
  var CO_A = ['해밀', '가온', '도담', '새솔', '누리온', '다온', '한빛', '청우', '서해', '태평', '보람', '정우', '미르', '세움', '바른', '늘봄', '이음', '한마루', '동진', '우림'];
  var CO_B = ['토건', '건설', '종합건설', '산업개발', '이엔씨', '건영', '개발', '기업'];
  var coRnd = GS.rng('companies');
  GS.companies = [];
  for (var c = 0; c < 80; c++) { var nm = pick(CO_A, coRnd) + pick(CO_B, coRnd); if (GS.companies.indexOf(nm) < 0 && nm !== '한결종합건설') GS.companies.push(nm); }
  var RES = [];
  var rr = GS.rng('results');
  for (var j = 0; j < 250; j++) {
    var rg = wpick(REGION_W, rr), tp = wpick(TYPE_W, rr), pl2 = pick(PLACES[rg], rr);
    var ridn = 390000 + j * 7 + Math.floor(rr() * 7), rid; do { rid = 'R26BK' + String(ridn++).padStart(8, '0'); } while (bad(rid));
    var b = makeBudget(rr);
    var meth = methodFor(b, rr);
    var st = wpick([['개찰완료', 86], ['유찰', 9], ['재입찰', 5]], rr);
    var low = meth === '종합심사낙찰제' ? 0 : 87.745;
    var rate = meth === '종합심사낙찰제' ? 91 + rr() * 4 : low + Math.abs((rr() + rr() + rr() - 1.5)) * 1.2;
    var assess = 98.6 + rr() * 2.8;
    var openAgo = 1 + Math.floor(Math.pow(rr(), 1.3) * 120);
    if (j < 12) { rg = 'gyeonggi'; pl2 = pick(PLACES.gyeonggi, rr); tp = j % 3 ? 'civil' : 'landscape'; }
    var res = {
      id: rid, title: pick(TITLES[tp], rr).replace('{p}', pl2[0]), agency: pl2[1], region: rg, type: tp, kind: 'bid', budget: b, method: meth,
      status: st, openAgo: openAgo, open: GS.dayOffset(-openAgo, 11, 0), bidders: safeInt(st === '유찰' ? 1 : 24 + Math.floor(rr() * 340)),
      rate: Math.round(rate * 1000) / 1000, assess: Math.round(assess * 1000) / 1000, winner: st === '개찰완료' ? pick(GS.companies, rr) : '', mine: j < 14 && j % 2 === 0 || j === 3 || j === 9
    };
    res.planned = Math.round(b * res.assess / 100);
    res.winBid = st === '개찰완료' ? safeInt(Math.round(res.planned * res.rate / 100), 1) : 0;
    RES.push(res);
  }
  RES.sort(function (a, b2) { return a.openAgo - b2.openAgo; });
  // 결과 상세 순위표 상위 10(결과마다 시드 고정)
  GS.ranking = function (res) {
    var r = GS.rng(res.id), rows = [], names = GS.companies.slice();
    var rate = res.rate;
    for (var k = 0; k < Math.min(10, res.bidders); k++) {
      var nm = k === 0 ? res.winner : names.splice(Math.floor(r() * names.length), 1)[0];
      if (res.mine && k === (GS.hash(res.id) % 6) + 1) nm = '한결종합건설';
      var rt = k === 0 ? rate : rate + (k * 0.011 + r() * 0.06) * (k % 3 === 2 ? -1 : 1);
      if (rt < 87.745 && res.method !== '종합심사낙찰제') rt = 87.745 - 0.4 - r() * 1.2;
      rows.push({ rank: k + 1, company: nm, rate: Math.round(rt * 1000) / 1000, bid: safeInt(Math.round(res.planned * rt / 100)), assess: Math.round((res.assess + (r() - 0.5) * 0.2) * 1000) / 1000, note: rt < 87.745 && res.method !== '종합심사낙찰제' ? '하한 미달' : (k === 0 ? '낙찰' : '') });
    }
    rows.sort(function (a, b3) { if (a.note === '하한 미달') return 1; if (b3.note === '하한 미달') return -1; return Math.abs(a.rate - 87.745) - Math.abs(b3.rate - 87.745); });
    rows.forEach(function (x, i2) { x.rank = i2 + 1; x.note = x.note === '하한 미달' ? x.note : (i2 === 0 ? '낙찰' : ''); });
    return rows;
  };
  GS.results = function () { return RES; };
  GS.resultById = function (id) { for (var k = 0; k < RES.length; k++) if (RES[k].id === id) return RES[k]; return null; };

  /* ---------- 저장소 ---------- */
  var PFX = 'gongsaon:';
  GS.get = function (k, d) { try { var v = localStorage.getItem(PFX + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  GS.set = function (k, v) { try { localStorage.setItem(PFX + k, JSON.stringify(v)); } catch (e) { /* 저장 공간 없음 */ } };
  GS.sget = function (k) { try { return sessionStorage.getItem(PFX + k); } catch (e) { return null; } };
  GS.sset = function (k, v) { try { if (v == null) sessionStorage.removeItem(PFX + k); else sessionStorage.setItem(PFX + k, v); } catch (e) { /* 무시 */ } };
  GS.resetAll = function () {
    var ks = []; for (var k = 0; k < localStorage.length; k++) { var key = localStorage.key(k); if (key && key.indexOf(PFX) === 0) ks.push(key); }
    ks.forEach(function (x) { localStorage.removeItem(x); });
    try { var ss = []; for (var s = 0; s < sessionStorage.length; s++) { var sk = sessionStorage.key(s); if (sk && sk.indexOf(PFX) === 0) ss.push(sk); } ss.forEach(function (x) { sessionStorage.removeItem(x); }); } catch (e) { /* 무시 */ }
  };

  /* 공고: 생성본 + 관리자 변경분(추가·수정·삭제) */
  var DRAFTS = [
    { id: 'R26BK00418441', title: '별내동 공공청사 주차장 확장공사', agency: '남양주시', region: 'gyeonggi', type: 'civil', kind: 'bid', budget: 657300000, daysLeft: 24, regDaysAgo: 1, status: '임시저장', source: '직접', method: '적격심사', watchers: 0, hour: 10, corrections: 0, qna: 0 },
    { id: 'R26BK00418456', title: '가양 빗물펌프장 전기설비 교체공사', agency: '서울특별시 강서구', region: 'seoul', type: 'elec', kind: 'bid', budget: 1189600000, daysLeft: 18, regDaysAgo: 2, status: '임시저장', source: '직접', method: '적격심사', watchers: 0, hour: 10, corrections: 0, qna: 0 },
    { id: 'R26BK00418462', title: '송도 해안산책로 조명 개선공사', agency: '인천광역시 연수구', region: 'incheon', type: 'elec', kind: 'pre', budget: 472800000, daysLeft: 30, regDaysAgo: 3, status: '임시저장', source: '직접', method: '적격심사', watchers: 0, hour: 10, corrections: 0, qna: 0 }
  ].map(finish);
  function revive(n) {
    n.deadline = new Date(n.deadline); n.open = new Date(n.open); n.reg = new Date(n.reg);
    var dd = new Date(n.deadline); dd.setHours(0, 0, 0, 0); n.daysLeft = Math.round((dd - t0) / 864e5);
    var rd = new Date(n.reg); rd.setHours(0, 0, 0, 0); n.regDaysAgo = Math.max(0, Math.round((t0 - rd) / 864e5));
    return n;
  }
  var cache = null;
  GS.invalidate = function () { cache = null; };
  GS.allNotices = function () {
    if (cache) return cache;
    var added = GS.get('notices.added', []).map(revive), edited = GS.get('notices.edited', {}), deleted = GS.get('notices.deleted', []);
    var del = {}; deleted.forEach(function (x) { del[x] = 1; });
    var list = added.concat(DRAFTS, BASE).filter(function (n) { return !del[n.id]; }).map(function (n) {
      var e = edited[n.id]; if (!e) return n;
      var m = {}; for (var k in n) m[k] = n[k]; for (var k2 in e) m[k2] = e[k2];
      if (e.daysLeft != null || e.hour != null) { m.deadline = GS.dayOffset(m.daysLeft, m.hour || 10, 0); m.open = GS.dayOffset(m.daysLeft, (m.hour || 10) + 1, 0); }
      return finish(m);
    });
    cache = list;
    return list;
  };
  GS.notices = function () { return GS.allNotices().filter(function (n) { return n.status === '게시중' && n.daysLeft >= 0; }); };
  GS.noticeById = function (id) { var l = GS.allNotices(); for (var k = 0; k < l.length; k++) if (l[k].id === id) return l[k]; return null; };
  GS.saveNotice = function (n, isNew) {
    if (isNew) { var a = GS.get('notices.added', []); a.unshift(n); GS.set('notices.added', a); }
    else {
      var added = GS.get('notices.added', []), hit = false;
      added = added.map(function (x) { if (x.id === n.id) { hit = true; return n; } return x; });
      if (hit) GS.set('notices.added', added);
      else { var ed = GS.get('notices.edited', {}); ed[n.id] = { title: n.title, agency: n.agency, region: n.region, type: n.type, kind: n.kind, budget: n.budget, daysLeft: n.daysLeft, hour: n.hour, method: n.method, status: n.status, docs: n.docs }; GS.set('notices.edited', ed); }
    }
    GS.invalidate();
  };
  GS.deleteNotices = function (ids) { var d = GS.get('notices.deleted', []); ids.forEach(function (x) { if (d.indexOf(x) < 0) d.push(x); }); GS.set('notices.deleted', d); GS.invalidate(); };
  GS.newId = function () { var n = GS.get('notices.seq', 418470); n += 7; while (bad(n)) n++; GS.set('notices.seq', n); return 'R26BK' + String(n).padStart(8, '0'); };

  /* 계정·선호 */
  GS.DEFAULT_PROFILE = { company: '한결종합건설', bizType: '종합건설업', licenses: ['civil', 'landscape'], manager: '윤서진', role: '입찰 담당', phone: '031-555-0142', email: 'seojin.yoon@hangyeol.example' };
  GS.DEFAULT_PREFS = { regions: ['gyeonggi', 'seoul'], types: ['civil', 'landscape'], budgetMin: 5, budgetMax: 50, methods: ['적격심사', '종합심사낙찰제'] };
  GS.DEFAULT_ALERTCFG = { newMatch: true, d3: true, result: true, revise: false, time: '08:30' };
  GS.profile = function () { return GS.get('profile', GS.DEFAULT_PROFILE); };
  GS.prefs = function () { return GS.get('prefs', GS.DEFAULT_PREFS); };
  GS.alertCfg = function () { return GS.get('alertcfg', GS.DEFAULT_ALERTCFG); };

  /* 맞춤 추천 점수(규칙 기반, 가정 A3) — 이유는 실제 일치 항목에서만 만든다 */
  GS.score = function (n, prefs, profile) {
    prefs = prefs || GS.prefs(); profile = profile || GS.profile();
    var s = 0, why = [];
    if (prefs.regions.indexOf(n.region) >= 0) { s += 30; why.push('선호 지역 ' + GS.regionName(n.region)); }
    if (prefs.types.indexOf(n.type) >= 0) { s += 30; why.push('선호 공종 ' + GS.typeName(n.type)); }
    var eok = n.budget / 1e8;
    if (eok >= prefs.budgetMin && eok <= prefs.budgetMax) { s += 15; why.push('예산 범위 안'); }
    if (profile.licenses.indexOf(n.type) >= 0) { s += 5; if (why.length < 3) why.push('면허 공종 ' + GS.typeName(n.type)); }
    return { score: s, reasons: why.slice(0, 3) };
  };
  GS.recoSort = function (a, b) { return b._s - a._s || a.regDaysAgo - b.regDaysAgo || a.daysLeft - b.daysLeft || (a.id < b.id ? -1 : 1); };
  GS.withScores = function (list) { var pr = GS.prefs(), pf = GS.profile(); return list.map(function (n) { var sc = GS.score(n, pr, pf); n._s = sc.score; n._why = sc.reasons; return n; }); };

  /* 관심·열람·내려받기 */
  GS.watch = function () { return GS.get('watch', ['R26BK00418211', 'R26BK00418268', 'R26BK00418366', 'R26BK00418283', 'R26BK00418351']); };
  GS.isWatched = function (id) { return GS.watch().indexOf(id) >= 0; };
  GS.toggleWatch = function (id) { var w = GS.watch(), i2 = w.indexOf(id); if (i2 >= 0) w.splice(i2, 1); else w.unshift(id); GS.set('watch', w); return i2 < 0; };
  GS.viewed = function () { return GS.get('viewed', ['R26BK00418252', 'R26BK00418297', 'R26BK00418339']); };
  GS.markViewed = function (id) { var v = GS.viewed().filter(function (x) { return x !== id; }); v.unshift(id); GS.set('viewed', v.slice(0, 12)); };

  /* 알림 */
  function seedAlerts() {
    var a = [], ar = GS.rng('alerts'), pool = BASE.filter(function (n) { return (n.region === 'gyeonggi' || n.region === 'seoul') && (n.type === 'civil' || n.type === 'landscape'); });
    var kinds = ['new', 'deadline', 'result', 'revise'];
    var mins = [12, 47, 95, 180, 260, 390, 520, 700, 900, 1250, 1500, 1800, 2300, 2900, 3500, 4300, 5200, 6100, 7300, 8600, 9900, 11500, 13200, 15800];
    for (var k = 0; k < 24; k++) {
      var kind = k === 0 ? 'new' : k === 1 ? 'deadline' : k === 2 ? 'result' : kinds[Math.floor(ar() * 4)];
      var n = k === 0 ? BASE[0] : k === 1 ? BASE[9] : pool[Math.floor(ar() * pool.length)];
      var r2 = RES[Math.floor(ar() * 40)];
      a.push({ id: 'a' + (100 + k), kind: kind, target: kind === 'result' ? r2.id : n.id, title: kind === 'result' ? r2.title : n.title, at: Date.now() - mins[k] * 60000, read: k >= 3 });
    }
    return a;
  }
  GS.alerts = function () { var a = GS.get('alerts', null); if (!a) { a = seedAlerts(); GS.set('alerts', a); } return a; };
  GS.saveAlerts = function (a) { GS.set('alerts', a); };
  GS.pushAlert = function (al) { var a = GS.alerts(); al.id = 'a' + Date.now(); al.at = Date.now(); al.read = false; a.unshift(al); GS.saveAlerts(a); return al; };
  GS.ALERT_KIND = { new: ['새 맞춤 공고', 'i-megaphone'], deadline: ['마감 임박', 'i-hourglass-end'], result: ['결과 발표', 'i-gavel'], revise: ['정정', 'i-pencil'] };
  GS.alertText = function (a) {
    return a.kind === 'new' ? '선호 조건에 맞는 새 공고가 올라왔어요' : a.kind === 'deadline' ? '관심 공고 입찰 마감이 3일 남았어요' : a.kind === 'result' ? '참여·관심 공고의 개찰 결과가 나왔어요' : '관심 공고의 공고 내용이 정정됐어요';
  };

  /* 저장한 분석 */
  GS.savedViews = function () {
    return GS.get('views', [
      { id: 'v1', name: '경기 토목 투찰률(3개월)', view: 'bidrate', period: '3m', type: 'civil', region: 'gyeonggi', compare: 'none', metric: 'rate' },
      { id: 'v2', name: '조경 공고 동향 · 전년 비교', view: 'trend', period: '6m', type: 'landscape', region: 'all', compare: 'yoy', metric: 'count' },
      { id: 'v3', name: '남양주시 기관 하한율 근접도', view: 'agency', period: '1y', type: 'all', region: 'gyeonggi', compare: 'none', metric: 'near' }
    ]);
  };

  /* 관리자: 미분류·수집 */
  GS.unclassified = function () {
    var done = GS.get('classified', {}), ur = GS.rng('uncls'), out = [];
    var raw = ['{p} 일대 정비공사', '{p} 시설물 개선공사', '{p} 환경개선 사업', '{p} 기반시설 보수', '{p} 복합시설 조성', '{p} 안전시설 설치'];
    for (var k = 0; k < 27; k++) {
      var rg = wpick(REGION_W, ur), pl3 = pick(PLACES[rg], ur);
      var id = 'R26BK' + String(418500 + k * 3).padStart(8, '0');
      if (bad(id)) id = 'R26BK' + String(418500 + k * 3 + 1).padStart(8, '0');
      out.push({ id: id, title: pick(raw, ur).replace('{p}', pl3[0]), agency: pl3[1], region: rg, budget: makeBudget(ur), guess: wpick(TYPE_W, ur), at: GS.dayOffset(0, 6 + Math.floor(k / 4), (k * 7) % 60) });
    }
    return out.filter(function (u) { return !done[u.id]; });
  };
  GS.classify = function (id, type) { var d = GS.get('classified', {}); d[id] = type; GS.set('classified', d); };
  GS.classifiedCounts = function () { var d = GS.get('classified', {}), m = {}; for (var k in d) m[d[k]] = (m[d[k]] || 0) + 1; return m; };
  GS.jobs = function () {
    var fixed = GS.get('jobsFixed', {});
    var src = ['조달청 입찰공고 API', '조달청 낙찰정보 API', '지자체 계약정보 수집', '공공기관 전자조달 수집', '조달청 사전규격 API'];
    var jr = GS.rng('jobs'), out = [];
    for (var k = 0; k < 10; k++) {
      var at = GS.dayOffset(0, 9 - Math.floor(k * 0.9), (k * 17) % 60);
      if (k >= 6) at = GS.dayOffset(-1, 22 - (k - 6) * 3, 0);
      var err = (k === 2 || k === 5) && !fixed['j' + k];
      out.push({ id: 'j' + k, source: src[k % src.length], at: at, count: err ? 0 : safeInt(80 + Math.floor(jr() * 420)), ok: !err, msg: err ? (k === 2 ? '응답 시간 초과(30초)' : '인증키 만료 예정 경고 후 응답 없음') : '정상', retried: !!fixed['j' + k] });
    }
    return out;
  };

  /* 분석 데이터 — 지표·기간·공종·지역·비교에 따라 시드 고정으로 만든다 */
  var PERIODS = { '1m': ['최근 1개월', 5], '3m': ['최근 3개월', 13], '6m': ['최근 6개월', 26], '1y': ['최근 1년', 52] };
  GS.PERIODS = PERIODS;
  GS.analysis = function (o) {
    var key = [o.view, o.period, o.type, o.region, o.metric].join('|');
    var r = GS.rng(key), rc = GS.rng(key + '|cmp');
    var weeks = PERIODS[o.period][1];
    var tMul = o.type === 'all' ? 1 : ({ civil: 0.32, arch: 0.22, elec: 0.14, comm: 0.09, fire: 0.07, landscape: 0.08 }[o.type] || 0.05);
    var rMul = o.region === 'all' ? 1 : ({ gyeonggi: 0.24, seoul: 0.14 }[o.region] || 0.06);
    var out = { labels: [], values: [], compare: [], kind: 'bar' };
    var k;
    if (o.view === 'trend' || o.view === 'bidders') {
      var start = GS.dayOffset(-7 * weeks + 1);
      var bpw = o.view === 'bidders' ? 1 : 520 * tMul * rMul;
      for (k = 0; k < weeks; k++) {
        var d = new Date(start); d.setDate(d.getDate() + k * 7);
        out.labels.push(GS.fmtShort(d));
        var season = 1 + 0.25 * Math.sin((d.getMonth() + 1) / 12 * Math.PI * 2 + 1.2);
        if (o.view === 'bidders') { out.values.push(Math.round((150 + 60 * season + r() * 50) * (o.type === 'all' ? 1 : 0.8))); out.compare.push(Math.round(140 + 50 * season + rc() * 40)); }
        else if (o.metric === 'amount') { out.values.push(Math.round(bpw * season * (0.7 + r() * 0.6) * 9.6) / 10); out.compare.push(Math.round(bpw * season * (0.6 + rc() * 0.6) * 9.1) / 10); }
        else { out.values.push(Math.max(1, Math.round(bpw * season * (0.7 + r() * 0.6)))); out.compare.push(Math.max(1, Math.round(bpw * season * (0.62 + rc() * 0.55)))); }
      }
      out.kind = o.view === 'bidders' ? 'line' : 'bar';
      out.unit = o.view === 'bidders' ? '개사' : o.metric === 'amount' ? '억 원' : '건';
      out.yLabel = o.view === 'bidders' ? '평균 참여업체 수' : o.metric === 'amount' ? '공고 금액(억 원)' : '공고 건수';
      out.xLabel = '주(시작일)';
    } else if (o.view === 'bidrate' || o.view === 'assess') {
      var lo = o.view === 'bidrate' ? 87.6 : 98.6, step = o.view === 'bidrate' ? 0.1 : 0.2, n = o.view === 'bidrate' ? 24 : 15;
      var peak = o.view === 'bidrate' ? 3 + Math.floor(r() * 2) : 7;
      var vol = Math.round(40 * weeks * tMul * rMul) + 20;
      for (k = 0; k < n; k++) {
        out.labels.push((lo + k * step).toFixed(1));
        var dist = Math.exp(-Math.pow(k - peak, 2) / (o.view === 'bidrate' ? 18 : 12));
        out.values.push(Math.round(vol * dist * (0.8 + r() * 0.4) / 6));
        out.compare.push(Math.round(vol * Math.exp(-Math.pow(k - peak - 1.5, 2) / 20) * (0.75 + rc() * 0.4) / 6));
      }
      out.unit = '건'; out.yLabel = '개찰 건수'; out.xLabel = o.view === 'bidrate' ? '투찰률 구간(%)' : '사정률 구간(%)';
    } else if (o.view === 'agency') {
      var ags = (PLACES[o.region === 'all' ? 'gyeonggi' : o.region] || PLACES.gyeonggi).map(function (x) { return x[1]; }).filter(function (v, i3, a) { return a.indexOf(v) === i3; }).slice(0, 8);
      ags.forEach(function (ag) { out.labels.push(ag); out.values.push(Math.round((0.05 + r() * 0.5) * 1000) / 1000); out.compare.push(Math.round((0.08 + rc() * 0.55) * 1000) / 1000); });
      out.unit = '%p'; out.yLabel = '하한율과 낙찰률 차이(%p)'; out.xLabel = '발주기관';
    }
    return out;
  };
})(window);
