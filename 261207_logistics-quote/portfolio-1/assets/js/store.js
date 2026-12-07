/* 온길 바로견적 — 공용 샘플 데이터·운임 계산·저장(localStorage 'ongil-demo.v1'). 모든 이름·번호·금액은 가상. */
(function (root) {
  'use strict';
  var KEY = 'ongil-demo.v1';
  var TODAY = '2026-12-07';
  var FX = 1390;

  var PLACES = [
    { code: 'CNSHA', name: '상하이항', short: '상하이항', sub: '중국 상하이', group: 'sea', region: 'CN' },
    { code: 'CNNGB', name: '닝보항', short: '닝보항', sub: '중국 저장성 닝보', group: 'sea', region: 'CN' },
    { code: 'CNTAO', name: '칭다오항', short: '칭다오항', sub: '중국 산둥성 칭다오', group: 'sea', region: 'CN' },
    { code: 'CNSZX', name: '선전(옌톈)항', short: '선전항', sub: '중국 광둥성 선전', group: 'sea', region: 'CN' },
    { code: 'VNSGN', name: '호찌민(깟라이)항', short: '호찌민항', sub: '베트남 호찌민', group: 'sea', region: 'VN' },
    { code: 'VNHPH', name: '하이퐁항', short: '하이퐁항', sub: '베트남 하이퐁', group: 'sea', region: 'VN' },
    { code: 'KRPUS', name: '부산항', short: '부산항', sub: '부산 · 신항/북항', group: 'kport', region: 'KR' },
    { code: 'KRINC', name: '인천항', short: '인천항', sub: '인천 · 내항/신항', group: 'kport', region: 'KR' },
    { code: 'KRPTK', name: '평택항', short: '평택항', sub: '경기 평택시', group: 'kport', region: 'KR' },
    { code: 'KR-PT-POSEUNG', name: '경기 평택시 포승읍', short: '평택 포승', sub: '평택항 CY', group: 'addr', region: 'KR' },
    { code: 'KR-GG-ICHEON', name: '경기 이천시 마장면', short: '이천 마장', sub: '물류센터', group: 'addr', region: 'KR' },
    { code: 'KR-CB-EUMSEONG', name: '충북 음성군 대소면', short: '음성 대소', sub: '공장', group: 'addr', region: 'KR' },
    { code: 'KR-GG-GWANGJU', name: '경기 광주시 오포읍', short: '광주 오포', sub: '창고', group: 'addr', region: 'KR' }
  ];
  var PLACE = {}; PLACES.forEach(function (p) { PLACE[p.code] = p; });
  var GROUPS = [['sea', '해외 항구'], ['kport', '국내 항구'], ['addr', '국내 주소 · 내륙 운송']];
  var ADDR_PORT = { 'KR-PT-POSEUNG': 'KRPTK', 'KR-GG-ICHEON': 'KRPUS', 'KR-CB-EUMSEONG': 'KRPUS', 'KR-GG-GWANGJU': 'KRINC' };

  function isKR(code) { return !!code && code.indexOf('KR') === 0; }
  function isAddr(code) { return !!code && code.indexOf('KR-') === 0; }
  function pname(code) { return PLACE[code] ? PLACE[code].name : '—'; }
  function pshort(code) { return PLACE[code] ? PLACE[code].short : '—'; }

  /* ---------- 운임표(샘플, 부가세 별도) ---------- */
  function defaultRates() {
    return {
      appliedAt: '2026-12-01 09:00',
      fcl: [
        { id: 'CNNGB>KRPUS', d20: 350, d40: 600, v40: 520, days: 4 },
        { id: 'CNSHA>KRPUS', d20: 360, d40: 620, v40: 540, days: 5 },
        { id: 'CNTAO>KRINC', d20: 300, d40: 540, v40: 470, days: 3 },
        { id: 'CNSZX>KRPUS', d20: 420, d40: 760, v40: 660, days: 6 },
        { id: 'VNSGN>KRPUS', d20: 480, d40: 860, v40: 750, days: 9 },
        { id: 'VNHPH>KRPUS', d20: 450, d40: 820, v40: 710, days: 8 }
      ],
      lcl: [
        { id: 'CNSHA>KRPUS', direct: 28, via: 22, days: 5 },
        { id: 'CNNGB>KRPUS', direct: 27, via: 21, days: 4 },
        { id: 'CNTAO>KRINC', direct: 26, via: 20, days: 3 },
        { id: 'CNSZX>KRPUS', direct: 32, via: 25, days: 6 },
        { id: 'VNSGN>KRPUS', direct: 38, via: 30, days: 9 },
        { id: 'VNHPH>KRPUS', direct: 36, via: 29, days: 8 }
      ],
      fees: { thc20: 130000, thc40: 180000, doc: 50000, customs: 33000, cfs: 25000 },
      inland: [
        { id: 'KR-PT-POSEUNG>KR-CB-EUMSEONG', base5: 420000 },
        { id: 'KRPUS>KR-GG-ICHEON', base5: 520000 },
        { id: 'KRINC>KR-GG-ICHEON', base5: 330000 },
        { id: 'KRPTK>KR-GG-GWANGJU', base5: 360000 },
        { id: 'KRINC>KR-GG-GWANGJU', base5: 310000 }
      ],
      door: { lclTruck: 180000, fcl20: 520000, fcl40: 650000 }
    };
  }
  var TON = { '1': 0.45, '2.5': 0.6, '5': 1, '11': 1.5, '25': 2.1 };
  var BODY = { '카고': 0.95, '윙바디': 1, '탑차': 1, '냉장·냉동': 1.3 };
  var FCLT = { '20': "20'", '40': "40'", '40HC': "40'HC", '45HC': "45'HC" };

  function r10(n) { return Math.round(n / 10) * 10; }
  function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
  function findRate(list, a, b) {
    var k1 = a + '>' + b, k2 = b + '>' + a;
    for (var i = 0; i < list.length; i++) if (list[i].id === k1 || list[i].id === k2) return list[i];
    return null;
  }
  function seaPair(o, d) {
    var over = isKR(o) ? d : o, kr = isKR(o) ? o : d;
    var port = isAddr(kr) ? ADDR_PORT[kr] : kr;
    return { over: over, port: port, kr: kr };
  }
  function lclRate(rates, over, port) {
    return findRate(rates.lcl, over, port) || (function () {
      var same = rates.lcl.filter(function (r) { return r.id.indexOf(over) === 0; })[0];
      if (same) return same;
      return PLACE[over] && PLACE[over].region === 'VN' ? { direct: 38, via: 30, days: 9 } : { direct: 30, via: 24, days: 5 };
    })();
  }
  function fclRate(rates, over, port) {
    return findRate(rates.fcl, over, port) || rates.fcl.filter(function (r) { return r.id.indexOf(over) === 0; })[0] ||
      (PLACE[over] && PLACE[over].region === 'VN' ? { d20: 480, d40: 860, v40: 750, days: 9 } : { d20: 360, d40: 620, v40: 540, days: 5 });
  }
  function inlandBase(rates, a, b) { var r = findRate(rates.inland, a, b); return r ? r.base5 : 380000; }

  /* 화물 요약 */
  function cbmOf(rows) { return rows.reduce(function (s, r) { return s + (r.length * r.width * r.height / 1e6) * r.qty; }, 0); }
  function kgOf(rows) { return rows.reduce(function (s, r) { return s + r.weight * r.qty; }, 0); }
  function fmtCbm(n) { return (Math.round(n * 100) / 100).toFixed(2); }
  function fmtKg(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function loadSummary(load) {
    if (!load) return '';
    if (load.mode === 'fcl') return (load.lines || []).concat([load]).map(function (g) { return g.qty + " × " + FCLT[g.ctype] + ' 컨테이너' + (g.overweight ? ' · 중량 초과' : ''); }).join(' + ');
    if (load.mode === 'inland') return load.ton + '톤 ' + load.body + ' × ' + load.qty + '대';
    if (load.packing) {
      var p = load.packing; var boxes = p.rows.reduce(function (s, r) { return s + r.qty; }, 0);
      return p.rows.length + '품목 · ' + boxes + '박스 | ' + fmtCbm(cbmOf(p.rows)) + ' CBM · ' + fmtKg(kgOf(p.rows)) + ' kg';
    }
    var t = lclTotals(load);
    return t.qty + (load.pkg === 'pallet' && !(load.lines || []).length ? '팔레트' : '개') + ' | ' + fmtCbm(t.cbm) + ' CBM · ' + fmtKg(t.kg) + ' kg';
  }
  function lclTotals(load) {
    if (load.packing) return { cbm: Math.round(cbmOf(load.packing.rows) * 1000) / 1000, kg: kgOf(load.packing.rows), qty: load.packing.rows.reduce(function (s, r) { return s + r.qty; }, 0) };
    var cbm = 0, kg = 0, qty = 0;
    (load.lines || []).forEach(function (l) { cbm += l.cbm; kg += l.kg; qty += l.qty; });
    if (load.calc === 'total') { cbm += +load.totalCbm || 0; kg += +load.totalKg || 0; qty += +load.qty || 0; }
    else { var q = +load.qty || 0; cbm += ((+load.l || 0) * (+load.w || 0) * (+load.h || 0) / 1e6) * q; kg += (+load.kg || 0) * q; qty += q; }
    return { cbm: Math.round(cbm * 1000) / 1000, kg: kg, qty: qty };
  }

  /* 즉시 견적 계산 → 3안 */
  function calcQuote(st, o, d, load) {
    var rates = st.rates, f = rates.fees, opts = [];
    function opt(key, name, tag, days, desc, items) {
      var total = r10(items.reduce(function (s, it) { return s + it[1]; }, 0));
      opts.push({ key: key, name: name, tag: tag, days: days, desc: desc, items: items, total: total });
    }
    if (load.mode === 'inland') {
      var base = inlandBase(rates, o, d) * (TON[load.ton] || 1) * (BODY[load.body] || 1);
      base = r10(base); var n = +load.qty || 1;
      var main = ['기본 운임 (' + load.ton + '톤 ' + load.body + ' × ' + n + '대)', base * n];
      opt('normal', '일반 배차', '추천', '당일·익일 상차', '지정한 일시에 단독 차량으로 상차합니다.', [main]);
      opt('express', '급송 배차', '가장 빠름', '4시간 안 상차', '가까운 차량을 바로 배정합니다.', [main, ['급송 할증 (+20%)', Math.round(base * n * 0.2)]]);
      opt('mixed', '혼적 배차', '가장 저렴', '1~2일 안 상차', '같은 방향 화물과 함께 싣습니다.', [main, ['혼적 할인 (−30%)', -Math.round(base * n * 0.3)]]);
      return opts;
    }
    var sp = seaPair(o, d), doorCost = 0, doorLabel = '';
    var domestic = [['서류 발급', f.doc], ['통관 수수료', f.customs]];
    if (load.mode === 'lcl') {
      var t = lclTotals(load); var rt = Math.max(t.cbm, t.kg / 1000); rt = Math.round(rt * 1000) / 1000;
      var lr = lclRate(rates, sp.over, sp.port);
      var cfs = ['CFS 작업료 (' + won(f.cfs) + ' × ' + rt + ' R/T)', Math.round(f.cfs * rt)];
      var sea = function (usd) { return ['해상 운임 (USD ' + usd + ' × ' + rt + ' R/T)', Math.round(usd * FX * rt)]; };
      doorCost = rates.door.lclTruck; doorLabel = '내륙 운송 (' + pshort(sp.port) + ' CFS → 이천, 1톤 탑차)';
      var addr = isAddr(sp.kr) ? [['내륙 운송 (' + pshort(sp.port) + ' CFS → ' + pshort(sp.kr) + ', 1톤 탑차)', rates.door.lclTruck]] : [];
      opt('direct', '빠른 직항', '추천', lr.days + '일', '직항 혼재선 · 매주 화·금 출항', [sea(lr.direct), cfs].concat(domestic, addr));
      opt('via', '경제 경유', '가장 저렴', (lr.days + 3) + '일', '경유 혼재선 · 매주 목 출항', [sea(lr.via), cfs].concat(domestic, addr));
      if (!addr.length) opt('door', '문앞 배송 포함', '한 번에', (lr.days + 1) + '일', '직항 + 도착 후 지정 주소까지 배송', [sea(lr.direct), cfs].concat(domestic, [[doorLabel, doorCost]]));
      else opt('door', '문앞 배송 + 하차 지원', '한 번에', (lr.days + 1) + '일', '직항 + 하차 인력 1명 지원', [sea(lr.direct), cfs].concat(domestic, addr, [['하차 지원', 60000]]));
      return opts;
    }
    var fr = fclRate(rates, sp.over, sp.port);
    var groups = (load.lines || []).concat([{ qty: load.qty, ctype: load.ctype, overweight: load.overweight }]);
    var seaD = [], seaV = [], thcs = [], ows = [], doors = [], addrF = [], addrMode = isAddr(sp.kr);
    groups.forEach(function (g) {
      var q = +g.qty || 1, ct = g.ctype || '40';
      var usdD = ct === '20' ? fr.d20 : ct === '40' ? fr.d40 : ct === '40HC' ? Math.round(fr.d40 * 1.05) : Math.round(fr.d40 * 1.25);
      var usdV = ct === '20' ? Math.round(fr.d20 * 0.87) : ct === '40' ? fr.v40 : ct === '40HC' ? Math.round(fr.v40 * 1.05) : Math.round(fr.v40 * 1.25);
      var thc = ct === '20' ? f.thc20 : f.thc40;
      var seaF = function (usd) { return ['해상 운임 (USD ' + usd + ' × ' + q + '대, ' + FCLT[ct] + ')', Math.round(usd * FX * q)]; };
      seaD.push(seaF(usdD)); seaV.push(seaF(usdV));
      thcs.push(['터미널 작업비 THC (' + won(thc) + ' × ' + q + (groups.length > 1 ? ', ' + FCLT[ct] : '') + ')', thc * q]);
      if (g.overweight) ows.push(['중량 초과 할증 (USD 100 × ' + q + (groups.length > 1 ? ', ' + FCLT[ct] : '') + ')', 100 * FX * q]);
      var doorF = (ct === '20' ? rates.door.fcl20 : rates.door.fcl40) * q;
      if (addrMode) addrF.push(['내륙 컨테이너 운송 (' + pshort(sp.port) + ' → ' + pshort(sp.kr) + (groups.length > 1 ? ', ' + FCLT[ct] + ' × ' + q : '') + ')', doorF]);
      doors.push(['내륙 컨테이너 운송 (' + pshort(sp.port) + ' → 이천, ' + FCLT[ct] + ' × ' + q + ')', doorF]);
    });
    var common = thcs.concat(domestic, ows);
    opt('direct', '빠른 직항', '추천', fr.days + '일', '직항 정기선 · 매주 월·목 출항', seaD.concat(common, addrF));
    opt('via', '경제 경유', '가장 저렴', (fr.days + 4) + '일', '경유 정기선 · 매주 수 출항', seaV.concat(common, addrF));
    opt('door', addrF.length ? '직항 + 하차 지원' : '문앞 배송 포함', '한 번에', (fr.days + 1) + '일', addrF.length ? '직항 + 하차 인력 지원' : '직항 + 도착 후 이천 물류센터까지 컨테이너 운송',
      seaD.concat(common, addrF.length ? addrF.concat([['하차 지원', 90000]]) : doors));
    return opts;
  }
  function validateRoute(o, d, mode) {
    if (!o || !d) return null;
    if (o === d) return '출발지와 도착지가 같습니다';
    if (mode === 'inland') return isKR(o) && isKR(d) ? null : '국내 내륙 운송은 출발지와 도착지가 모두 국내일 때 고를 수 있습니다';
    if (isKR(o) && isKR(d)) return '국내 구간은 화물에서 [국내 내륙]을 골라 주세요';
    if (!isKR(o) && !isKR(d)) return '출발지와 도착지 중 한 곳은 국내여야 합니다';
    return null;
  }

  /* ---------- 날짜·번호 ---------- */
  function addDays(iso, n) { var t = new Date(iso + 'T00:00:00'); t.setDate(t.getDate() + n); return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); }
  function md(iso) { return iso ? iso.slice(5).replace('-', '.') : ''; }
  function nowHM() { var t = new Date(); return ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2); }
  function nextId(list, prefix) {
    var max = 0; list.forEach(function (x) { if (x.id.indexOf(prefix) === 0) max = Math.max(max, +x.id.slice(prefix.length)); });
    return prefix + ('000' + (max + 1)).slice(-4);
  }

  /* ---------- 샘플 패킹리스트 (AI 인식 결과, 두 칸 오인식) ---------- */
  var SAMPLE_PACKING = {
    file: '새봄리빙_PL_1203.xlsx',
    truth: [
      { name: '원목 수납장', pkg: '박스', qty: 18, length: 60, width: 45, height: 80, weight: 32 },
      { name: '패브릭 쿠션', pkg: '박스', qty: 20, length: 50, width: 50, height: 40, weight: 8.5 },
      { name: '철제 선반 프레임', pkg: '박스', qty: 4, length: 120, width: 40, height: 20, weight: 45 }
    ],
    read: [
      { name: '원목 수납장', pkg: '박스', qty: 18, length: 60, width: 45, height: 80, weight: 32, conf: { all: 98 } },
      { name: '패브릭 쿠션', pkg: '박스', qty: 20, length: 50, width: 50, height: 40, weight: 85, conf: { all: 97, weight: 62 } },
      { name: '철제 선반 프레임', pkg: '박스', qty: 4, length: 120, width: 40, height: 28, weight: 45, conf: { all: 96, height: 71 } }
    ]
  };

  /* ---------- 시드 ---------- */
  var CUSTOMERS = ['(주)새봄리빙', '(주)한누리전자', '다온푸드(주)', '그린웨이스포츠', '(주)바른공구', '하늘정밀(주)', '(주)모아키친', '세움산업(주)'];
  var STAFF = ['정하린', '박민재', '최유나', '한도현'];

  function seedQuotes(st) {
    var specs = [
      ['Q-2612-0041', '2026-12-06', 'CNTAO', 'KRINC', { mode: 'fcl', qty: 2, ctype: '20', overweight: false }, '발송 완료', 0],
      ['Q-2612-0039', '2026-12-04', 'CNSHA', 'KRPUS', { mode: 'lcl', calc: 'total', qty: 24, pkg: 'box', totalCbm: 3.4, totalKg: 1260 }, '발송 완료', 0],
      ['Q-2612-0036', '2026-12-02', 'KR-PT-POSEUNG', 'KR-CB-EUMSEONG', { mode: 'inland', ton: '5', body: '윙바디', qty: 1 }, '의뢰 접수', 0],
      ['Q-2611-0130', '2026-11-28', 'CNNGB', 'KRPUS', { mode: 'fcl', qty: 1, ctype: '40', overweight: false }, '발송 완료', 1],
      ['Q-2611-0118', '2026-11-21', 'VNSGN', 'KRPUS', { mode: 'lcl', calc: 'total', qty: 30, pkg: 'box', totalCbm: 5.2, totalKg: 1830 }, '발송 완료', 0],
      ['Q-2611-0097', '2026-11-14', 'CNSZX', 'KRPUS', { mode: 'fcl', qty: 1, ctype: '40HC', overweight: false }, '발송 완료', 0],
      ['Q-2611-0071', '2026-11-03', 'VNHPH', 'KRPUS', { mode: 'lcl', calc: 'total', qty: 12, pkg: 'pallet', totalCbm: 7.8, totalKg: 2950 }, '만료', 1]
    ];
    return specs.map(function (s) {
      var options = calcQuote(st, s[2], s[3], s[4]);
      return { id: s[0], date: s[1], time: '10:20', origin: s[2], dest: s[3], load: s[4], summary: loadSummary(s[4]), options: options, chosen: s[6],
        status: s[5], sentTo: s[5] === '만료' || s[5] === '발송 완료' || s[5] === '의뢰 접수' ? 'seoyeon.kim@saebom-living.example' : '', validUntil: addDays(s[1], 7), goods: s[4].mode === 'inland' ? '가구 완제품' : '가구·생활용품' };
    });
  }

  function seedRequests() {
    // 오늘(12.07) 18건: R-2612-0031 ~ 0048 (0048이 가장 최근)
    var rows = [
      ['0048', '(주)한누리전자', '이준호', 'fcl', 'CNNGB', 'KRPUS', "2 × 40' 컨테이너", '신규', '미지정', '11:52', 2194000],
      ['0047', '다온푸드(주)', '오세진', 'lcl', 'VNSGN', 'KRPUS', '2.10 CBM · 820 kg', '신규', '미지정', '11:31', 302150],
      ['0046', '그린웨이스포츠', '윤가람', 'inland', 'KRINC', 'KR-GG-GWANGJU', '2.5톤 카고 × 1대', '검토 중', '박민재', '11:05', 176700],
      ['0045', '(주)바른공구', '서동훈', 'fcl', 'CNSHA', 'KRPUS', "1 × 40'HC 컨테이너", '견적 발송', '최유나', '10:47', 1167570],
      ['0044', '하늘정밀(주)', '김태윤', 'lcl', 'CNSZX', 'KRPUS', '4.85 CBM · 1,320 kg', '견적 발송', '한도현', '10:32', 755600],
      ['0043', '(주)모아키친', '이수빈', 'fcl', 'CNTAO', 'KRINC', "1 × 20' 컨테이너", '견적 발송', '박민재', '10:18', 680000],
      ['0042', '세움산업(주)', '장민석', 'inland', 'KRPUS', 'KR-GG-ICHEON', '11톤 윙바디 × 1대', '의뢰 확정', '정하린', '10:02', 780000],
      ['0041', '(주)한누리전자', '이준호', 'lcl', 'CNNGB', 'KRPUS', '1.60 CBM · 540 kg', '견적 발송', '최유나', '09:55', 211070],
      ['0040', '다온푸드(주)', '오세진', 'fcl', 'VNHPH', 'KRPUS', "1 × 40' 컨테이너", '견적 발송', '한도현', '09:41', 1402800],
      ['0039', '(주)새봄리빙', '김서연', 'fcl', 'CNTAO', 'KRINC', "2 × 20' 컨테이너", '견적 발송', '정하린', '09:30', 1177000],
      ['0038', '(주)새봄리빙', '김서연', 'lcl', 'VNSGN', 'KRPUS', '3품목 · 42박스 · 6.43 CBM · 2,456 kg', '신규', '미지정', '09:24', 0],
      ['0037', '그린웨이스포츠', '윤가람', 'fcl', 'CNSHA', 'KRPUS', "1 × 40' 컨테이너", '견적 발송', '박민재', '09:12', 1124800],
      ['0036', '(주)바른공구', '서동훈', 'lcl', 'CNTAO', 'KRINC', '0.95 CBM · 310 kg', '견적 발송', '최유나', '09:03', 166660],
      ['0035', '하늘정밀(주)', '김태윤', 'inland', 'KR-PT-POSEUNG', 'KR-CB-EUMSEONG', '5톤 윙바디 × 2대', '견적 발송', '한도현', '08:51', 840000],
      ['0034', '(주)모아키친', '이수빈', 'lcl', 'CNSHA', 'KRPUS', '2.75 CBM · 960 kg', '견적 발송', '정하린', '08:40', 264000],
      ['0033', '세움산업(주)', '장민석', 'fcl', 'CNSZX', 'KRPUS', "1 × 40' 컨테이너", '견적 발송', '박민재', '08:33', 1319400],
      ['0032', '(주)한누리전자', '이준호', 'fcl', 'CNNGB', 'KRPUS', "1 × 20' 컨테이너", '견적 발송', '최유나', '08:21', 699500],
      ['0031', '다온푸드(주)', '오세진', 'lcl', 'VNHPH', 'KRPUS', '1.20 CBM · 450 kg', '견적 발송', '한도현', '08:10', 160200]
    ];
    var older = [
      ['0030', '(주)새봄리빙', '김서연', 'lcl', 'CNSHA', 'KRPUS', '3.40 CBM · 1,260 kg', '의뢰 확정', '정하린', '2026-12-04', 381300],
      ['0029', '그린웨이스포츠', '윤가람', 'fcl', 'CNNGB', 'KRPUS', "1 × 40' 컨테이너", '종료', '박민재', '2026-12-04', 1097000],
      ['0028', '(주)한누리전자', '이준호', 'inland', 'KRPUS', 'KR-GG-ICHEON', '5톤 윙바디 × 1대', '종료', '최유나', '2026-12-03', 520000],
      ['0027', '하늘정밀(주)', '김태윤', 'lcl', 'VNSGN', 'KRPUS', '2.30 CBM · 880 kg', '종료', '한도현', '2026-12-03', 327800],
      ['0026', '(주)새봄리빙', '김서연', 'inland', 'KR-PT-POSEUNG', 'KR-CB-EUMSEONG', '5톤 윙바디 × 1대', '의뢰 확정', '정하린', '2026-12-02', 420000],
      ['0025', '(주)모아키친', '이수빈', 'fcl', 'CNTAO', 'KRINC', "1 × 20' 컨테이너", '종료', '박민재', '2026-12-01', 630000]
    ];
    var out = rows.map(function (r) {
      return { id: 'R-2612-' + r[0], company: r[1], contact: r[2], mode: r[3], origin: r[4], dest: r[5], summary: r[6], status: r[7], owner: r[8], date: TODAY, time: r[9], amount: r[10],
        channel: '즉시 견적', memo: r[0] === '0038' ? '패킹리스트 AI 인식 확인 필요 2칸 — 검수 후 견적 작성' : '', quoteId: '' };
    });
    older.forEach(function (r) {
      out.push({ id: 'R-2612-' + r[0], company: r[1], contact: r[2], mode: r[3], origin: r[4], dest: r[5], summary: r[6], status: r[7], owner: r[8], date: r[9], time: '14:10', amount: r[10], channel: '즉시 견적', memo: '', quoteId: '' });
    });
    out.forEach(function (r) { if (r.id === 'R-2612-0039') r.quoteId = 'Q-2612-0041'; });
    return out;
  }

  function seedMails() {
    var to = { '(주)한누리전자': 'jh.lee@hannuri-elec.example', '다온푸드(주)': 'sj.oh@daonfood.example', '그린웨이스포츠': 'garam@greenway-sports.example',
      '(주)바른공구': 'dh.seo@bareun-tools.example', '하늘정밀(주)': 'ty.kim@haneul-prec.example', '(주)모아키친': 'sb.lee@moa-kitchen.example',
      '세움산업(주)': 'ms.jang@seum-ind.example', '(주)새봄리빙': 'seoyeon.kim@saebom-living.example' };
    var list = [
      ['11:48', '(주)바른공구', 'Q-2612-0058', '열람'], ['11:36', '하늘정밀(주)', 'Q-2612-0057', '발송됨'], ['11:20', '(주)모아키친', 'Q-2612-0056', '열람'],
      ['11:02', '(주)한누리전자', 'Q-2612-0055', '열람'], ['10:51', '다온푸드(주)', 'Q-2612-0054', '발송됨'], ['10:40', '(주)새봄리빙', 'Q-2612-0041', '열람'],
      ['10:22', '그린웨이스포츠', 'Q-2612-0053', '열람'], ['10:05', '(주)바른공구', 'Q-2612-0052', '열람'], ['09:58', '하늘정밀(주)', 'Q-2612-0051', '발송됨'],
      ['09:44', '(주)모아키친', 'Q-2612-0050', '열람'], ['09:30', '세움산업(주)', 'Q-2612-0049', '열람'], ['09:16', '(주)한누리전자', 'Q-2612-0048', '열람'],
      ['09:05', '다온푸드(주)', 'Q-2612-0047', '열람'], ['08:52', '그린웨이스포츠', 'Q-2612-0046', '발송됨'], ['08:31', '하늘정밀(주)', 'Q-2612-0045', '열람']
    ];
    var out = list.map(function (m, i) { return { id: 'M-' + (5100 - i), date: TODAY, time: m[0], company: m[1], to: to[m[1]], quoteId: m[2], status: m[3] }; });
    [['2026-12-06', '17:12', '(주)새봄리빙', 'Q-2612-0040'], ['2026-12-06', '15:40', '세움산업(주)', 'Q-2612-0038'], ['2026-12-05', '16:25', '(주)한누리전자', 'Q-2612-0037'],
      ['2026-12-05', '11:03', '(주)모아키친', 'Q-2612-0035'], ['2026-12-04', '14:48', '(주)새봄리빙', 'Q-2612-0039']].forEach(function (m, i) {
      out.push({ id: 'M-' + (5080 - i), date: m[0], time: m[1], company: m[2], to: to[m[2]], quoteId: m[3], status: '열람' });
    });
    return out;
  }

  function seedDispatches() {
    var d = [
      ['0024', '다온푸드(주)', 'KRPUS', 'KR-GG-ICHEON', '11', '윙바디', '2026-12-08 07:00', '배차 대기'],
      ['0022', '그린웨이스포츠', 'KRINC', 'KR-GG-GWANGJU', '2.5', '카고', '2026-12-08 09:00', '배차 대기'],
      ['0021', '(주)바른공구', 'KRPTK', 'KR-GG-GWANGJU', '5', '카고', '2026-12-08 13:00', '배차 대기'],
      ['0016', '(주)새봄리빙', 'KRINC', 'KR-GG-ICHEON', '1', '탑차', '2026-12-09 10:00', '배차 대기'],
      ['0023', '하늘정밀(주)', 'KR-PT-POSEUNG', 'KR-CB-EUMSEONG', '5', '윙바디', '2026-12-07 15:00', '배정 중'],
      ['0019', '(주)새봄리빙', 'KR-PT-POSEUNG', 'KR-CB-EUMSEONG', '5', '윙바디', '2026-12-07 08:00', '배차 완료', '이○수', '경기12사3456', '화물맨'],
      ['0020', '(주)한누리전자', 'KRPUS', 'KR-GG-ICHEON', '11', '윙바디', '2026-12-07 06:30', '배차 완료', '박○호', '부산81아2207', '전국24시콜'],
      ['0018', '(주)모아키친', 'KRINC', 'KR-GG-ICHEON', '2.5', '탑차', '2026-12-06 14:00', '배차 완료', '김○진', '인천85바1180', '화물맨'],
      ['0017', '세움산업(주)', 'KRPTK', 'KR-GG-GWANGJU', '5', '카고', '2026-12-06 09:00', '배차 완료', '정○우', '경기90자5521', '화물맨'],
      ['0015', '그린웨이스포츠', 'KRINC', 'KR-GG-GWANGJU', '1', '탑차', '2026-12-05 16:00', '배차 완료', '최○민', '인천82사7713', '전국24시콜'],
      ['0014', '다온푸드(주)', 'KRPUS', 'KR-GG-ICHEON', '5', '냉장·냉동', '2026-12-05 07:30', '배차 완료', '한○석', '부산86자3390', '화물맨'],
      ['0013', '(주)새봄리빙', 'KR-PT-POSEUNG', 'KR-CB-EUMSEONG', '5', '윙바디', '2026-12-04 08:00', '배차 완료', '이○수', '경기12사3456', '화물맨'],
      ['0012', '하늘정밀(주)', 'KRPTK', 'KR-GG-GWANGJU', '2.5', '카고', '2026-12-04 13:00', '배차 완료', '윤○현', '경기88바6625', '전국24시콜'],
      ['0011', '(주)바른공구', 'KRINC', 'KR-GG-ICHEON', '1', '탑차', '2026-12-03 10:00', '배차 완료', '오○준', '인천87아2251', '화물맨'],
      ['0010', '(주)한누리전자', 'KRPUS', 'KR-GG-ICHEON', '25', '윙바디', '2026-12-03 06:00', '배차 완료', '강○희', '부산83사9917', '화물맨'],
      ['0009', '(주)모아키친', 'KRINC', 'KR-GG-GWANGJU', '2.5', '탑차', '2026-12-02 15:00', '배차 완료', '서○영', '인천89자3318', '전국24시콜'],
      ['0008', '세움산업(주)', 'KRPTK', 'KR-GG-GWANGJU', '11', '카고', '2026-12-02 08:30', '배차 완료', '문○길', '경기93아7120', '화물맨']
    ];
    return d.map(function (x) {
      return { id: 'D-2612-' + x[0], company: x[1], from: x[2], to: x[3], ton: x[4], body: x[5], at: x[6], status: x[7], driver: x[8] || '', plate: x[9] || '', net: x[10] || '', qty: 1,
        memo: '', fare: 0, sms: x[7] === '배차 완료' ? '문자 발송 ' + x[6].slice(11) : '' };
    });
  }

  var STEPS = ['예약 확정', '출항', '입항', '통관', '배송 완료'];
  function seedShipments() {
    var s = [
      ['S-2611-0207', '(주)새봄리빙', 'CNSHA', 'KRPUS', 'LCL · 6.10 CBM', 2, '2026-12-09'],
      ['S-2611-0198', '(주)새봄리빙', 'CNNGB', 'KRPUS', "FCL · 40' × 1", 1, '2026-12-10'],
      ['S-2612-0011', '(주)새봄리빙', 'CNTAO', 'KRINC', "FCL · 20' × 2", 3, '2026-12-08'],
      ['S-2612-0015', '(주)새봄리빙', 'VNSGN', 'KRPUS', 'LCL · 3.20 CBM', 0, '2026-12-19'],
      ['S-2612-0017', '(주)새봄리빙', 'CNSHA', 'KRPUS', 'LCL · 2.80 CBM', 0, '2026-12-16'],
      ['S-2611-0201', '(주)한누리전자', 'CNNGB', 'KRPUS', "FCL · 40' × 2", 2, '2026-12-08'],
      ['S-2611-0205', '다온푸드(주)', 'VNHPH', 'KRPUS', "FCL · 40' × 1", 1, '2026-12-12'],
      ['S-2612-0003', '그린웨이스포츠', 'CNSHA', 'KRPUS', 'LCL · 1.90 CBM', 1, '2026-12-11'],
      ['S-2612-0006', '(주)바른공구', 'CNTAO', 'KRINC', "FCL · 20' × 1", 3, '2026-12-08'],
      ['S-2612-0008', '하늘정밀(주)', 'CNSZX', 'KRPUS', 'LCL · 4.85 CBM', 2, '2026-12-09'],
      ['S-2612-0009', '(주)모아키친', 'CNTAO', 'KRINC', "FCL · 20' × 1", 1, '2026-12-10']
    ];
    return s.map(function (x) {
      var ev = [], base = ['2026-11-28', '2026-12-01', '2026-12-04', '2026-12-05', '2026-12-08'];
      for (var i = 0; i <= x[5]; i++) ev.push({ step: i, at: base[i] + ' ' + ['09:10', '18:40', '06:25', '14:05', '11:30'][i] });
      return { id: x[0], company: x[1], origin: x[2], dest: x[3], cargo: x[4], step: x[5], eta: x[6], events: ev, updated: '12:40' };
    });
  }

  function seedPacking() {
    return [
      { id: 'P-1203', file: '새봄리빙_PL_1203.xlsx', company: '(주)새봄리빙', reqId: 'R-2612-0038', flags: 2, conf: 91, status: '검수 대기', at: '12.07 09:24', rows: JSON.parse(JSON.stringify(SAMPLE_PACKING.read)) },
      { id: 'P-1206', file: '한누리전자_PL_1206.pdf', company: '(주)한누리전자', reqId: 'R-2612-0048', flags: 1, conf: 94, status: '검수 대기', at: '12.07 11:52', rows: [
        { name: '모니터 패널', pkg: '팔레트', qty: 6, length: 120, width: 100, height: 110, weight: 410, conf: { all: 97 } },
        { name: '전원 모듈', pkg: '박스', qty: 40, length: 40, width: 30, height: 25, weight: 9, conf: { all: 95, qty: 68 } }] },
      { id: 'P-1207', file: '다온푸드_PL_1207.xlsx', company: '다온푸드(주)', reqId: 'R-2612-0047', flags: 1, conf: 89, status: '검수 대기', at: '12.07 11:31', rows: [
        { name: '건조 과일 박스', pkg: '박스', qty: 60, length: 40, width: 30, height: 20, weight: 6.5, conf: { all: 96 } },
        { name: '소스 병 세트', pkg: '박스', qty: 30, length: 35, width: 25, height: 30, weight: 12, conf: { all: 92, length: 58 } }] }
    ];
  }

  function seedUsers() {
    var out = [], i, cust = [
      ['김서연', '(주)새봄리빙', 'seoyeon.kim@saebom-living.example', '고객 관리자'], ['문지후', '(주)새봄리빙', 'jihoo.moon@saebom-living.example', '고객 담당자'],
      ['이준호', '(주)한누리전자', 'jh.lee@hannuri-elec.example', '고객 관리자'], ['배소연', '(주)한누리전자', 'sy.bae@hannuri-elec.example', '고객 담당자'],
      ['오세진', '다온푸드(주)', 'sj.oh@daonfood.example', '고객 관리자'], ['윤가람', '그린웨이스포츠', 'garam@greenway-sports.example', '고객 관리자'],
      ['서동훈', '(주)바른공구', 'dh.seo@bareun-tools.example', '고객 관리자'], ['김태윤', '하늘정밀(주)', 'ty.kim@haneul-prec.example', '고객 관리자'],
      ['이수빈', '(주)모아키친', 'sb.lee@moa-kitchen.example', '고객 관리자'], ['장민석', '세움산업(주)', 'ms.jang@seum-ind.example', '고객 관리자']
    ];
    var fam = ['강', '조', '임', '신', '유', '홍', '전', '고', '권', '남', '송', '안', '양', '백'], given = ['하은', '도윤', '서준', '지아', '예린', '시우', '민서', '현우', '수아', '건우', '나연', '태오', '다인', '유진'];
    var companies = ['(주)새봄리빙', '(주)한누리전자', '다온푸드(주)', '그린웨이스포츠', '(주)바른공구', '하늘정밀(주)', '(주)모아키친'];
    for (i = 0; i < 14; i++) cust.push([fam[i] + given[i], companies[i % 7], 'user' + (i + 11) + '@customer.example', '고객 담당자']);
    cust.forEach(function (c, k) { out.push({ id: 'U-C' + (101 + k), type: 'customer', name: c[0], org: c[1], email: c[2], role: c[3], status: k === 23 ? '비활성' : '사용', last: k < 6 ? '12.07' : '12.0' + (1 + (k % 6)) }); });
    var staff = [['정하린', '영업지원팀', '관리자'], ['박민재', '영업1팀', '영업 담당'], ['최유나', '영업1팀', '영업 담당'], ['한도현', '영업2팀', '영업 담당']];
    var sf = ['김', '이', '박', '최', '정', '윤', '장', '임'], sg = ['지훈', '수민', '영호', '은지', '상우', '보람', '재원', '혜진'];
    var teams = ['영업1팀', '영업2팀', '운송관리팀', '통관팀', '정산팀'];
    for (i = 0; i < 16; i++) staff.push([sf[i % 8] + sg[(i + 3) % 8], teams[i % 5], i % 4 === 3 ? '조회 전용' : '영업 담당']);
    staff.forEach(function (s, k) { out.push({ id: 'U-S' + (201 + k), type: 'staff', name: s[0], org: s[1], email: 'staff' + (201 + k) + '@ongil.example', role: s[2], status: '사용', last: k < 8 ? '12.07' : '12.06' }); });
    return out;
  }

  function seed() {
    var st = {
      v: 1, today: TODAY, loggedIn: true,
      account: { company: '(주)새봄리빙', name: '김서연', title: '과장', email: 'seoyeon.kim@saebom-living.example', bizNo: '123-45-67890', phone: '02-0000-1234',
        address: '경기 이천시 마장면 물류로 12(가상)', emails: ['seoyeon.kim@saebom-living.example', 'import@saebom-living.example'] },
      draft: { origin: '', dest: '', load: null, goods: null },
      rates: defaultRates(),
      recent: [{ origin: 'CNSHA', dest: 'KRPUS' }, { origin: 'CNTAO', dest: 'KRINC' }, { origin: 'KR-PT-POSEUNG', dest: 'KR-CB-EUMSEONG' }],
      lastQuoteId: '',
      mailStats: { month: 132, opened: 97 },
      sync: { at: '12:40', count: 0 },
      notices: 3
    };
    st.quotes = seedQuotes(st);
    st.requests = seedRequests();
    st.mails = seedMails();
    st.dispatches = seedDispatches();
    st.shipments = seedShipments();
    st.packing = seedPacking();
    st.packingHistory = [
      { file: '모아키친_PL_1205.xlsx', company: '(주)모아키친', at: '12.05 15:20', by: '최유나', fixed: 1 },
      { file: '바른공구_PL_1204.pdf', company: '(주)바른공구', at: '12.04 10:12', by: '박민재', fixed: 3 }
    ];
    st.users = seedUsers();
    st.deliveredCount = 12;
    return st;
  }

  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { var s = JSON.parse(raw); if (s && s.v === 1) return s; } } catch (e) { /* 손상 시 시드 */ }
    var s2 = seed(); save(s2); return s2;
  }
  function save(st) { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* 저장 공간 없음 */ } }

  /* 고객 검색 1회 = 견적 1건 + 관리자 견적 요청 1건 */
  function createQuote(st, load) {
    var d = st.draft, opts = calcQuote(st, d.origin, d.dest, load);
    var qid = nextId(st.quotes.concat([{ id: 'Q-2612-0058' }]), 'Q-2612-');
    var rid = nextId(st.requests, 'R-2612-');
    var q = { id: qid, reqId: rid, date: TODAY, time: nowHM(), origin: d.origin, dest: d.dest, load: JSON.parse(JSON.stringify(load)), summary: loadSummary(load),
      options: opts, chosen: -1, status: '견적 확인', sentTo: '', validUntil: addDays(TODAY, 7), goods: d.goods ? d.goods.name : '' };
    st.quotes.unshift(q);
    var req = { id: rid, quoteId: qid, company: st.account.company, contact: st.account.name, mode: load.mode, origin: d.origin, dest: d.dest, summary: q.summary.replace(/^.*\| /, '').replace(/ \| /, ' · '),
      status: '신규', owner: '미지정', date: TODAY, time: q.time, amount: opts[0].total, channel: '즉시 견적', memo: '', packing: load.packing ? JSON.parse(JSON.stringify(load.packing)) : null };
    if (load.mode !== 'lcl' || !load.packing) req.summary = q.summary;
    st.requests.unshift(req);
    st.lastQuoteId = qid;
    var key = d.origin + '>' + d.dest;
    st.recent = [{ origin: d.origin, dest: d.dest }].concat(st.recent.filter(function (r) { return r.origin + '>' + r.dest !== key; })).slice(0, 3);
    return q;
  }
  function sendQuoteMail(st, q, optIndex, to, by) {
    q.chosen = optIndex; q.status = q.status === '의뢰 접수' ? q.status : '발송 완료'; q.sentTo = to; q.sentAt = nowHM();
    var req = st.requests.filter(function (r) { return r.id === q.reqId; })[0];
    if (req && (req.status === '신규' || req.status === '검토 중')) { req.status = '견적 발송'; req.amount = q.options[optIndex].total; }
    st.mails.unshift({ id: mailId(st), date: TODAY, time: q.sentAt, company: st.account.company, to: to, quoteId: q.id, status: '발송됨', by: by || '자동 발송' });
    st.mailStats.month += 1;
  }

  function mailId(st) { var m = 0; st.mails.forEach(function (x) { m = Math.max(m, +x.id.slice(2)); }); return 'M-' + (m + 1); }

  root.Ongil = {
    mailId: mailId,
    KEY: KEY, TODAY: TODAY, PLACES: PLACES, PLACE: PLACE, GROUPS: GROUPS, STEPS: STEPS, STAFF: STAFF, CUSTOMERS: CUSTOMERS, FCLT: FCLT, TON: TON, BODY: BODY,
    SAMPLE_PACKING: SAMPLE_PACKING, isKR: isKR, isAddr: isAddr, pname: pname, pshort: pshort, won: won, md: md, nowHM: nowHM, addDays: addDays, nextId: nextId,
    cbmOf: cbmOf, kgOf: kgOf, fmtCbm: fmtCbm, fmtKg: fmtKg, loadSummary: loadSummary, lclTotals: lclTotals, calcQuote: calcQuote, validateRoute: validateRoute,
    inlandBase: inlandBase, load: load, save: save, seed: seed, createQuote: createQuote, sendQuoteMail: sendQuoteMail, r10: r10
  };
})(window);
