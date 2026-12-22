/* 솔담 매장관리 — 샘플 데이터와 저장소(localStorage 'soldam.v1').
   네 페이지(index·admin·pos·kds)가 같은 키를 읽고 쓴다. 다른 탭의 변경은 storage 이벤트로 받는다.
   데모의 '오늘'은 2026-12-22(화) 고정. 시각은 14:32에서 시작해 실제 흐른 분만큼 늘어난다. */
(function (root) {
  'use strict';
  var KEY = 'soldam.v1';
  var TODAY = '2026-12-22';
  var START_MIN = 14 * 60 + 32;

  /* ---------- 결정적 난수 ---------- */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hm(min) { return pad(Math.floor(min / 60)) + ':' + pad(min % 60); }
  function toMin(s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; }
  function addDays(iso, d) {
    var t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + d);
    return t.toISOString().slice(0, 10);
  }
  function dow(iso) { return new Date(iso + 'T00:00:00Z').getUTCDay(); }

  /* ---------- 매장 ---------- */
  var STORES = [
    { id: 's1', name: '솔담 파스타바 성수점', short: '성수점', type: 'pasta', typeLabel: '양식(파스타)', address: '서울 성동구 연무장길 41-2', opened: '2023-03-10', img: 'store-s1-pasta', status: 'open', pos: 2, kds: 1, phone: '02-466-3172', hours: '11:00 – 22:00' },
    { id: 's2', name: '솔담 한상 광화문점', short: '광화문점', type: 'korean', typeLabel: '한식', address: '서울 종로구 새문안로 76', opened: '2021-09-01', img: 'store-s2-hansang', status: 'open', pos: 2, kds: 1, phone: '02-735-2219', hours: '10:30 – 21:00' },
    { id: 's3', name: '솔담 국수집 판교점', short: '판교점', type: 'noodle', typeLabel: '한식(면)', address: '경기 성남시 분당구 판교역로 152', opened: '2022-04-18', img: 'store-s3-noodle', status: 'open', pos: 1, kds: 1, phone: '031-781-5530', hours: '10:30 – 20:30' },
    { id: 's4', name: '솔담 화덕피자 연남점', short: '연남점', type: 'pizza', typeLabel: '양식(피자)', address: '서울 마포구 동교로 251', opened: '2024-02-23', img: 'store-s4-pizza', status: 'open', pos: 1, kds: 1, phone: '02-332-8716', hours: '11:30 – 22:30' },
    { id: 's5', name: '솔담 덮밥 여의도점', short: '여의도점', type: 'donburi', typeLabel: '일식(덮밥)', address: '서울 영등포구 국제금융로 8', opened: '2022-11-07', img: 'store-s5-donburi', status: 'open', pos: 2, kds: 1, phone: '02-783-6125', hours: '10:30 – 20:00' },
    { id: 's6', name: '솔담 브런치 한남점', short: '한남점', type: 'brunch', typeLabel: '브런치·카페', address: '서울 용산구 이태원로 227', opened: '2025-05-15', img: 'store-s6-brunch', status: 'open', pos: 1, kds: 1, phone: '02-794-3381', hours: '09:00 – 17:00' }
  ];

  var TYPES = [
    { id: 'pasta', label: '양식(파스타)' }, { id: 'korean', label: '한식' }, { id: 'noodle', label: '한식(면)' },
    { id: 'pizza', label: '양식(피자)' }, { id: 'donburi', label: '일식(덮밥)' }, { id: 'brunch', label: '브런치·카페' },
    { id: 'burger', label: '버거' }
  ];

  /* 메뉴: [이름, 가격, 분류] */
  var MENU_SRC = {
    s1: [['알리오 올리오', 15000, 'pasta', 'menu-s1-aglio'], ['까르보나라', 17000, 'pasta', 'menu-s1-carbonara'], ['봉골레', 18000, 'pasta', 'menu-s1-vongole'], ['라구 볼로네제', 18500, 'pasta', 'menu-s1-ragu'],
      ['트러플 크림 리조또', 19000, 'risotto', 'menu-s1-truffle-risotto'], ['버섯 리조또', 17500, 'risotto', 'menu-s1-mushroom-risotto'],
      ['시저 샐러드', 12000, 'side', 'menu-s1-caesar'], ['부라타 샐러드', 16000, 'side', 'menu-s1-burrata'], ['트러플 감자튀김', 8000, 'side', 'menu-s1-truffle-fries'],
      ['티라미수', 8500, 'dessert', 'menu-s1-tiramisu'], ['레몬에이드', 6000, 'dessert', 'menu-s1-lemonade'], ['하우스 와인 잔', 9000, 'dessert', 'menu-s1-house-wine']],
    s2: [['제육 한상', 13000, 'main'], ['고등어구이 한상', 14500, 'main'], ['불고기 한상', 15000, 'main'], ['된장찌개 한상', 11000, 'main'], ['김치찌개 한상', 11000, 'main'],
      ['비빔밥 한상', 12000, 'main'], ['갈치조림 한상', 17000, 'main'], ['계란말이', 7000, 'side'], ['해물파전', 14000, 'side'], ['식혜', 3500, 'drink']],
    s3: [['잔치국수', 7500, 'main'], ['비빔국수', 8000, 'main'], ['멸치칼국수', 9000, 'main'], ['들깨칼국수', 10000, 'main'], ['콩국수', 11000, 'main'],
      ['김밥', 4500, 'side'], ['만두(6개)', 6500, 'side'], ['수정과', 3000, 'drink']],
    s4: [['마르게리타', 19000, 'main'], ['비스마르크', 23000, 'main'], ['콰트로 포르마지', 24000, 'main'], ['루꼴라 프로슈토', 25000, 'main'], ['디아볼라', 22000, 'main'],
      ['화덕 감자', 9000, 'side'], ['카프레제', 14000, 'side'], ['젤라토', 6500, 'drink'], ['에이드', 6000, 'drink'], ['병맥주', 7000, 'drink']],
    s5: [['규동', 10500, 'main'], ['사케동', 15500, 'main'], ['가츠동', 11000, 'main'], ['텐동', 13000, 'main'], ['오야코동', 10000, 'main'], ['에비동', 14000, 'main'],
      ['미소시루', 2000, 'side'], ['가라아게', 7000, 'side'], ['녹차', 2500, 'drink']],
    s6: [['에그 베네딕트', 16500, 'main'], ['프렌치 토스트', 14000, 'main'], ['리코타 팬케이크', 15500, 'main'], ['아보카도 토스트', 13500, 'main'], ['그래놀라 볼', 11000, 'main'],
      ['브런치 플레이트', 18000, 'main'], ['시금치 오믈렛', 13000, 'main'], ['아메리카노', 4500, 'drink'], ['카페라테', 5000, 'drink'], ['오렌지 주스', 6500, 'drink'], ['스콘', 4000, 'side']],
    burger: [['클래식 버거', 9800, 'main'], ['치즈 버거', 10800, 'main'], ['베이컨 버거', 12300, 'main'], ['더블 버거', 14500, 'main'],
      ['감자튀김', 4500, 'side'], ['어니언링', 5500, 'side'], ['콜라', 2500, 'drink'], ['밀크셰이크', 6000, 'drink']]
  };
  var CATS = {
    s1: [{ id: 'pasta', label: '파스타' }, { id: 'risotto', label: '리조또' }, { id: 'side', label: '샐러드·사이드' }, { id: 'dessert', label: '디저트·음료' }],
    other: [{ id: 'main', label: '식사' }, { id: 'side', label: '곁들임' }, { id: 'drink', label: '음료' }]
  };

  /* 재고: [이름, 단위, 현재(실사 기준), 적정] */
  var INV_SRC = {
    s1: [['스파게티면', 'kg', 18, 15], ['생크림', 'L', 4, 10], ['파르미지아노', 'kg', 3.2, 2.5], ['바지락', 'kg', 2.5, 6], ['마늘', 'kg', 4.8, 3], ['올리브유', 'L', 9, 6],
      ['아르보리오 쌀', 'kg', 11, 8], ['양송이', 'kg', 3.6, 3], ['로메인', 'kg', 4.2, 3], ['부라타', '개', 3, 10], ['마스카포네', 'kg', 2.4, 2], ['레몬', '개', 26, 20]],
    s2: [['쌀', 'kg', 42, 30], ['돼지 앞다리살', 'kg', 7.5, 8], ['고등어', '마리', 28, 20], ['불고기용 소고기', 'kg', 9.2, 6], ['된장', 'kg', 6, 4], ['묵은지', 'kg', 11, 8],
      ['두부', '모', 18, 12], ['계란', '판', 5, 4], ['애호박', '개', 14, 10], ['갈치', '마리', 6, 8], ['참기름', 'L', 2.4, 2]],
    s3: [['소면', 'kg', 16, 10], ['중면', 'kg', 12, 8], ['칼국수면', 'kg', 9, 10], ['멸치', 'kg', 3.1, 2], ['들깨가루', 'kg', 2.2, 2], ['콩물', 'L', 14, 10],
      ['김', '속', 9, 5], ['냉동 만두', '봉', 11, 6], ['애호박', '개', 12, 8]],
    s4: [['도우볼', '개', 46, 40], ['모차렐라', 'kg', 6.4, 5], ['토마토 소스', 'L', 7, 6], ['바질', '단', 3, 5], ['프로슈토', 'kg', 1.8, 1.5], ['루꼴라', 'kg', 1.6, 1.2],
      ['살라미', 'kg', 2.1, 1.5], ['고르곤졸라', 'kg', 1.3, 1], ['밀가루', 'kg', 24, 20], ['올리브', 'kg', 2.6, 2]],
    s5: [['쌀', 'kg', 38, 30], ['소고기 목심', 'kg', 8.4, 6], ['연어', 'kg', 3.8, 5], ['돈가스용 등심', '장', 34, 25], ['새우', '마리', 120, 80], ['닭다리살', 'kg', 7, 6],
      ['계란', '판', 6, 4], ['양파', 'kg', 15, 10], ['덮밥 소스', 'L', 9, 6], ['미소', 'kg', 3.3, 2]],
    s6: [['식빵', '봉', 9, 6], ['계란', '판', 7, 5], ['리코타', 'kg', 2.9, 2], ['아보카도', '개', 14, 12], ['베이컨', 'kg', 3.2, 2], ['시금치', 'kg', 1.7, 1.5],
      ['원두', 'kg', 5.5, 4], ['우유', 'L', 18, 15], ['오렌지', '개', 22, 30], ['그래놀라', 'kg', 3, 2], ['버터', 'kg', 2.6, 2], ['메이플 시럽', 'L', 1.4, 1]],
    burger: [['번', '개', 120, 100], ['소고기 패티', '장', 140, 100], ['체다 치즈', '장', 150, 100], ['베이컨', 'kg', 4, 3], ['양상추', 'kg', 5, 4], ['토마토', 'kg', 6, 4],
      ['감자', 'kg', 30, 20], ['양파', 'kg', 12, 8], ['콜라 시럽', 'L', 10, 6]]
  };
  /* 성수점 메뉴 1개당 재고 차감(단순 비율): 메뉴 번호 → [재고 번호, 양] */
  var RECIPE_S1 = {
    'm01': [['i01', 0.12], ['i05', 0.02], ['i06', 0.03]], 'm02': [['i01', 0.12], ['i02', 0.08], ['i03', 0.02]],
    'm03': [['i01', 0.12], ['i04', 0.18], ['i05', 0.02]], 'm04': [['i01', 0.13], ['i03', 0.01]],
    'm05': [['i07', 0.09], ['i02', 0.1], ['i03', 0.02]], 'm06': [['i07', 0.09], ['i08', 0.08], ['i02', 0.06]],
    'm07': [['i09', 0.15], ['i03', 0.01]], 'm08': [['i10', 1], ['i09', 0.05], ['i06', 0.02]],
    'm09': [['i06', 0.02], ['i03', 0.01]], 'm10': [['i11', 0.07]], 'm11': [['i12', 1]], 'm12': []
  };

  /* 직원 */
  var STAFF_S1 = [
    ['서지훈', '점장', '정규직', '2023-03-02', 3420000, 'signed'],
    ['문가영', '주방장', '정규직', '2023-03-02', 3280000, 'signed'],
    ['탁준서', '조리', '정규직', '2024-05-13', 2760000, 'signed'],
    ['나윤슬', '조리', '시급제', '2025-08-04', 10800, 'signed'],
    ['박지호', '카운터', '시급제', '2025-02-17', 10500, 'signed'],
    ['염세아', '홀', '시급제', '2025-11-03', 10320, 'pending'],
    ['함도윤', '홀', '시급제', '2024-09-23', 10450, 'expiring'],
    ['변하린', '조리', '시급제', '2025-06-09', 10600, 'signed'],
    ['육시우', '홀', '시급제', '2026-10-06', 10030, 'signed']
  ];
  var SURNAMES = ['강', '곽', '구', '권', '길', '남궁', '노', '도', '마', '맹', '모', '민', '반', '방', '배', '봉', '빈', '석', '선', '설', '성', '소', '송', '승', '시', '신', '심', '안', '양', '어', '엄', '여', '연', '예', '오', '옥', '왕', '용', '우', '원', '위', '유', '윤', '은', '음', '이', '인', '임', '장', '전', '정', '제', '조', '주', '지', '진', '차', '채', '천', '최', '추', '편', '표', '하', '한', '허', '현', '호', '홍', '황'];
  var GIVEN = ['가온', '건우', '나래', '다원', '도경', '라온', '민결', '보람', '서율', '선재', '소이', '수안', '시온', '아린', '연우', '예준', '온유', '유진', '윤재', '은호', '이든', '재희', '정민', '주원', '지안', '채윤', '태린', '하람', '한결', '해솔', '현서', '혜원', '희재', '규리', '단비', '로운', '무진', '별하', '산하', '세린', '승아', '여름', '우담', '은솔', '재경', '찬영', '초아', '하빈'];
  var ROLE_BY_STORE = ['점장', '주방장', '조리', '조리', '홀', '홀', '카운터', '조리', '홀', '홀'];
  var STAFF_COUNT = { s2: 10, s3: 7, s4: 9, s5: 8, s6: 9 };

  function money500(x) { return Math.round(x / 500) * 500; }

  /* ---------- 주문 생성 ---------- */
  function makeOrder(store, no, min, items, table, pay, status) {
    var total = items.reduce(function (s, it) { return s + it.price * it.qty; }, 0);
    return { id: store + '-' + no, store: store, no: no, date: TODAY, time: hm(min), min: min, table: table, pay: pay, items: items, total: total, status: status,
      startedMin: status === 'cooking' || status === 'done' ? min + 1 + no % 3 : null, doneMin: status === 'done' ? min + 8 + (no * 7) % 13 : null, memo: '' };
  }
  function itemsFrom(menu, idxs) {
    var map = {};
    idxs.forEach(function (i) { var m = menu[i]; map[m.id] = map[m.id] || { menuId: m.id, name: m.name, price: m.price, qty: 0, opt: '' }; map[m.id].qty++; });
    return Object.keys(map).map(function (k) { return map[k]; });
  }
  var PAYS = ['card', 'card', 'card', 'card', 'easy', 'easy', 'cash'];
  var OPTS_S1 = { 's1-m01': '맵게', 's1-m02': '면 추가', 's1-m07': '드레싱 따로', 's1-m05': '' };

  function genS1Orders(menu) {
    var TARGET = 1084500, N = 47;
    for (var seed = 11; seed < 4000; seed++) {
      var r = rng(seed); var orders = []; var sum = 0;
      for (var k = 0; k < N - 1; k++) {
        var n = r() < 0.45 ? 1 : (r() < 0.8 ? 2 : 3); var idxs = [];
        for (var j = 0; j < n; j++) idxs.push(r() < 0.62 ? Math.floor(r() * 6) : 6 + Math.floor(r() * 6));
        var its = itemsFrom(menu, idxs); var t = its.reduce(function (s, it) { return s + it.price * it.qty; }, 0);
        orders.push(its); sum += t;
      }
      var R = TARGET - sum;
      if (R < 12000 || R > 60000) continue;
      // 마지막 주문을 메뉴 가격 조합으로 정확히 맞춤(최대 4개)
      var found = null;
      for (var a = 0; a < 12 && !found; a++) for (var b = a; b < 12 && !found; b++) {
        if (menu[a].price === R) found = [a];
        if (menu[a].price + menu[b].price === R) found = [a, b];
        for (var c = b; c < 12 && !found; c++) { if (menu[a].price + menu[b].price + menu[c].price === R) found = [a, b, c]; }
      }
      if (!found) continue;
      orders.push(itemsFrom(menu, found));
      // 시각: 11:02 ~ 14:29
      var mins = []; var r2 = rng(seed * 7 + 3);
      for (var q = 0; q < N; q++) mins.push(662 + Math.floor(Math.pow(r2(), 0.85) * 205));
      mins.sort(function (x, y) { return x - y; }); mins[N - 1] = 869; mins[N - 2] = 864; mins[N - 3] = 859;
      for (var q2 = 1; q2 < N; q2++) if (mins[q2] <= mins[q2 - 1]) mins[q2] = mins[q2 - 1] + 1;
      var tables = rng(seed + 99);
      return orders.map(function (its, i) {
        var no = 1001 + i; var st = no === 1045 ? 'cooking' : (no >= 1046 ? 'wait' : 'done');
        its.forEach(function (it) { if (OPTS_S1[it.menuId] && tables() < 0.4) it.opt = OPTS_S1[it.menuId]; });
        var o = makeOrder('s1', no, mins[i], its, tables() < 0.18 ? '포장' : String(1 + Math.floor(tables() * 14)), pick(tables, PAYS), st);
        if (no === 1047) o.memo = '아이 의자 필요';
        return o;
      });
    }
    throw new Error('seed');
  }
  function genOtherOrders(store, menu, n, seed) {
    var r = rng(seed); var out = [];
    var mins = [];
    var open = toMin(STORES.filter(function (s) { return s.id === store; })[0].hours.split(' – ')[0]);
    for (var q = 0; q < n; q++) mins.push(open + 15 + Math.floor(r() * (860 - open - 15)));
    mins.sort(function (x, y) { return x - y; });
    for (var i = 0; i < n; i++) {
      var k = 1 + Math.floor(r() * 3); var idxs = [];
      for (var j = 0; j < k; j++) idxs.push(Math.floor(r() * menu.length));
      var no = 1001 + i; var st = i === n - 1 ? 'wait' : (i === n - 2 ? 'cooking' : 'done');
      out.push(makeOrder(store, no, mins[i], itemsFrom(menu, idxs), String(1 + Math.floor(r() * 12)), pick(r, PAYS), st));
    }
    return out;
  }

  /* ---------- 지난 60일 일별 기록 ---------- */
  var BASE = { s1: [2150000, 79, 27100], s2: [1780000, 112, 15900], s3: [1320000, 148, 8900], s4: [1960000, 61, 32100], s5: [1540000, 119, 12900], s6: [1690000, 74, 22800] };
  var WEEK = { // 일~토
    s1: [1.18, 0.82, 0.88, 0.92, 0.97, 1.12, 1.31], s2: [0.62, 1.08, 1.05, 1.07, 1.04, 1.12, 0.78], s3: [0.96, 0.98, 1.01, 0.97, 1.0, 1.06, 1.08],
    s4: [1.24, 0.76, 0.81, 0.86, 0.95, 1.21, 1.38], s5: [0.38, 1.17, 1.15, 1.19, 1.14, 1.09, 0.45], s6: [1.46, 0.71, 0.74, 0.77, 0.8, 0.92, 1.58]
  };
  function genHistory(store, seed) {
    var r = rng(seed); var b = BASE[store]; var out = [];
    for (var d = 60; d >= 1; d--) {
      var date = addDays(TODAY, -d); var w = WEEK[store][dow(date)];
      var weather = 1 + (r() - 0.5) * 0.24; var trend = 1 + (60 - d) * 0.0011;
      var sales = money500(b[0] * w * weather * trend);
      var orders = Math.max(8, Math.round(sales / (b[2] * (0.93 + r() * 0.14))));
      var staffDays = Math.max(3, Math.round(4 + w * 3 + (r() - 0.5) * 2));
      var labor = Math.round(staffDays * (78000 + r() * 21000) / 10) * 10;
      out.push({ date: date, sales: sales, orders: orders, staffDays: staffDays, labor: labor });
    }
    return out;
  }

  /* ---------- 매입(성수점은 손으로 맞춘 18건, 다른 매장은 생성) ---------- */
  var PUR_S1 = [
    ['2026-12-01', '한빛식자재', 'i01', 20, 3200, ''], ['2026-12-01', '유제품 상회', 'i02', 12, 6800, ''], ['2026-12-02', '서해수산', 'i04', 20, 14500, '해감 완료품'],
    ['2026-12-03', '청과 도매', 'i09', 6, 9200, ''], ['2026-12-04', '유제품 상회', 'i10', 20, 4900, ''], ['2026-12-05', '한빛식자재', 'i06', 36, 13800, '엑스트라버진'],
    ['2026-12-06', '유제품 상회', 'i03', 4, 38500, ''], ['2026-12-08', '한빛식자재', 'i07', 10, 8700, ''], ['2026-12-09', '서해수산', 'i04', 24, 14200, '주말 대비'],
    ['2026-12-10', '청과 도매', 'i08', 8, 11400, ''], ['2026-12-11', '유제품 상회', 'i11', 5, 21600, ''], ['2026-12-12', '청과 도매', 'i05', 6, 9800, '깐마늘'],
    ['2026-12-13', '한빛식자재', 'i01', 30, 3150, ''], ['2026-12-15', '유제품 상회', 'i02', 24, 6750, ''], ['2026-12-16', '청과 도매', 'i12', 60, 650, ''],
    ['2026-12-17', '이탈리아 식품 수입', 'i03', 10, 37900, '24개월 숙성'], ['2026-12-19', '서해수산', 'i04', 22, 14300, ''], ['2026-12-20', '한빛식자재', 'i06', 33, 15100, '연말 물량']
  ];
  var VENDORS = ['한빛식자재', '서해수산', '유제품 상회', '청과 도매', '동부 정육', '새벽 농산'];

  /* ---------- 근무·휴가·근태 ---------- */
  var WEEK_DAYS = []; for (var wd = 0; wd < 7; wd++) WEEK_DAYS.push(addDays(TODAY, wd));
  // 성수점 직원별 근무 패턴(요일 0=일): [시작, 끝, 근무 요일]
  var PATTERN_S1 = {
    'st-s1-01': ['10:00', '19:00', [1, 2, 3, 4, 5]], 'st-s1-02': ['10:00', '19:00', [0, 2, 3, 4, 6]], 'st-s1-03': ['13:00', '22:00', [0, 1, 3, 5, 6]],
    'st-s1-04': ['11:00', '16:00', [1, 2, 4, 5, 6]], 'st-s1-05': ['11:00', '17:00', [0, 2, 3, 5, 6]], 'st-s1-06': ['17:00', '22:00', [2, 3, 4, 5, 6]],
    'st-s1-07': ['11:30', '16:30', [0, 1, 4, 5, 6]], 'st-s1-08': ['16:00', '22:00', [0, 1, 2, 5, 6]], 'st-s1-09': ['17:00', '22:00', [0, 3, 4, 6]]
  };

  function buildStaff() {
    var staff = []; var r = rng(77); var used = {};
    STAFF_S1.forEach(function (s, i) {
      staff.push({ id: 'st-s1-' + pad(i + 1), store: 's1', name: s[0], role: s[1], type: s[2], joined: s[3], pay: s[4], contract: s[5],
        phone: '010-' + (2100 + i * 731) % 9000 + 1000 + '-' + (3300 + i * 487) % 9000 + 1000 + '' });
      used[s[0]] = 1;
    });
    staff.forEach(function (s, i) { s.phone = '010-' + (2000 + (i * 3571 + 1234) % 7900) + '-' + (1000 + (i * 2917 + 567) % 8900); });
    ['s2', 's3', 's4', 's5', 's6'].forEach(function (sid, si) {
      for (var i = 0; i < STAFF_COUNT[sid]; i++) {
        var nm; do { nm = pick(r, SURNAMES) + pick(r, GIVEN); } while (used[nm]); used[nm] = 1;
        var role = ROLE_BY_STORE[i % ROLE_BY_STORE.length];
        var regular = i < 3;
        staff.push({ id: 'st-' + sid + '-' + pad(i + 1), store: sid, name: nm, role: role, type: regular ? '정규직' : '시급제',
          joined: (2021 + Math.floor(r() * 5)) + '-' + pad(1 + Math.floor(r() * 12)) + '-' + pad(1 + Math.floor(r() * 27)),
          pay: regular ? (2700000 + Math.round(r() * 80) * 10000) : (10030 + Math.round(r() * 90) * 10),
          contract: (si === 2 && i === 5) ? 'pending' : ((si === 4 && i === 6) ? 'expiring' : 'signed'),
          phone: '010-' + (2000 + ((si + 3) * 1931 + i * 3571) % 7900) + '-' + (1000 + ((si + 5) * 2711 + i * 2917) % 8900) });
      }
    });
    return staff;
  }
  /* 연남점(s4)은 패턴을 만들어 씀 */
  var PATTERN_S4 = {};
  for (var p4 = 1; p4 <= 9; p4++) {
    var days4 = [[0, 1, 2, 5, 6], [0, 3, 4, 5, 6], [1, 2, 3, 5, 6], [0, 2, 4, 6], [1, 3, 5, 6], [0, 2, 3, 5], [0, 1, 4, 6], [2, 4, 5, 6], [0, 1, 3, 6]][p4 - 1];
    var t4 = p4 <= 3 ? ['11:00', '20:00'] : (p4 % 2 ? ['11:30', '16:30'] : ['17:00', '22:30']);
    PATTERN_S4['st-s4-0' + p4] = [t4[0], t4[1], days4];
  }
  function buildShifts() {
    var out = []; var n = 0;
    Object.keys(PATTERN_S4).forEach(function (sid) {
      var p = PATTERN_S4[sid];
      WEEK_DAYS.forEach(function (d) { if (p[2].indexOf(dow(d)) >= 0) out.push({ id: 'sh4' + (++n), store: 's4', staff: sid, date: d, start: p[0], end: p[1] }); });
    });
    Object.keys(PATTERN_S1).forEach(function (sid) {
      var p = PATTERN_S1[sid];
      WEEK_DAYS.forEach(function (d) { if (p[2].indexOf(dow(d)) >= 0) out.push({ id: 'sh' + (++n), store: 's1', staff: sid, date: d, start: p[0], end: p[1] }); });
    });
    return out;
  }
  function buildAttendance() {
    var out = []; var n = 0; var r = rng(4242);
    for (var d = 21; d >= 1; d--) {
      var date = addDays(TODAY, -d);
      Object.keys(PATTERN_S1).forEach(function (sid) {
        var p = PATTERN_S1[sid]; if (p[2].indexOf(dow(date)) < 0) return;
        var inM = toMin(p[0]) - Math.floor(r() * 9); var outM = toMin(p[1]) + Math.floor(r() * 7);
        out.push({ id: 'at' + (++n), store: 's1', staff: sid, date: date, sched: p[0] + '–' + p[1], in: hm(inM), out: hm(outM), status: 'ok' });
      });
    }
    for (var d4 = 21; d4 >= 1; d4--) {
      var date4 = addDays(TODAY, -d4);
      Object.keys(PATTERN_S4).forEach(function (sid) {
        var p = PATTERN_S4[sid]; if (p[2].indexOf(dow(date4)) < 0) return;
        out.push({ id: 'at' + (++n), store: 's4', staff: sid, date: date4, sched: p[0] + '–' + p[1], in: hm(toMin(p[0]) - Math.floor(r() * 9)), out: hm(toMin(p[1]) + Math.floor(r() * 7)), status: 'ok' });
      });
    }
    // 오늘(진행 중): 이미 출근한 사람
    Object.keys(PATTERN_S1).forEach(function (sid) {
      var p = PATTERN_S1[sid]; if (p[2].indexOf(dow(TODAY)) < 0 || toMin(p[0]) > START_MIN) return;
      out.push({ id: 'at' + (++n), store: 's1', staff: sid, date: TODAY, sched: p[0] + '–' + p[1], in: hm(toMin(p[0]) - 4), out: '', status: 'ok' });
    });
    // 지각 2건, 누락 1건
    function mark(date, sid, fn) { out.forEach(function (a) { if (a.date === date && a.staff === sid) fn(a); }); }
    mark('2026-12-19', 'st-s1-06', function (a) { a.in = '17:12'; a.status = 'late'; });
    mark('2026-12-16', 'st-s1-04', function (a) { a.in = '11:09'; a.status = 'late'; });
    mark('2026-12-20', 'st-s1-08', function (a) { a.out = ''; a.status = 'missing'; });
    return out;
  }

  function seed() {
    var S = { v: 1, seededAt: Date.now(), stores: [], menus: {}, inv: {}, orders: [], history: {}, purchases: [], staff: [], shifts: [], leaves: [], attendance: [],
      payroll: null, contracts: {}, ownerStore: 's1', session: { store: true, admin: true, pos: true, kds: true }, nextPurchase: 1, nextShift: 1000, hoursSaved: {} };
    STORES.forEach(function (s) { S.stores.push(JSON.parse(JSON.stringify(s))); });
    Object.keys(MENU_SRC).forEach(function (k) {
      if (k === 'burger') return;
      S.menus[k] = MENU_SRC[k].map(function (m, i) { return { id: k + '-m' + pad(i + 1), name: m[0], price: m[1], cat: m[2], img: m[3] || '', soldout: false }; });
    });
    Object.keys(INV_SRC).forEach(function (k) {
      if (k === 'burger') return;
      S.inv[k] = INV_SRC[k].map(function (m, i) { return { id: k + '-i' + pad(i + 1), name: m[0], unit: m[1], base: m[2], par: m[3] }; });
    });
    S.orders = genS1Orders(S.menus.s1);
    var counts = { s2: 38, s3: 52, s4: 29, s5: 44, s6: 33 }; var sd = 500;
    Object.keys(counts).forEach(function (k) { S.orders = S.orders.concat(genOtherOrders(k, S.menus[k], counts[k], sd++)); });
    S.stores.forEach(function (s, i) { S.history[s.id] = genHistory(s.id, 900 + i); });
    // 성수점 재고 기준값: '현재 수량'이 표의 값이 되도록 오늘 차감량을 더해 둔다
    var use = usageS1(S);
    S.inv.s1.forEach(function (it) { it.base = round1(it.base + (use[it.id] || 0)); });
    PUR_S1.forEach(function (p, i) {
      var it = S.inv.s1.filter(function (x) { return x.id === 's1-' + p[2]; })[0];
      S.purchases.push({ id: 'p' + (i + 1), store: 's1', date: p[0], vendor: p[1], item: it.id, itemName: it.name, unit: it.unit, qty: p[3], price: p[4], amount: p[3] * p[4], memo: p[5] });
    });
    var r = rng(31337); var pn = 100;
    ['s2', 's3', 's4', 's5', 's6'].forEach(function (sid) {
      for (var i = 0; i < 9 + Math.floor(r() * 8); i++) {
        var it = pick(r, S.inv[sid]); var q = 2 + Math.floor(r() * 20); var pr = money500(2000 + r() * 30000) + 100 * Math.floor(r() * 5);
        S.purchases.push({ id: 'p' + (++pn), store: sid, date: addDays('2026-12-01', Math.floor(r() * 20)), vendor: pick(r, VENDORS), item: it.id, itemName: it.name, unit: it.unit, qty: q, price: pr, amount: q * pr, memo: '' });
      }
    });
    S.nextPurchase = 1000;
    S.staff = buildStaff();
    S.shifts = buildShifts();
    S.leaves = [
      { id: 'lv1', store: 's1', staff: 'st-s1-02', date: '2026-12-26', kind: '연차', reason: '가족 행사', status: 'approved', asked: '2026-12-12' },
      { id: 'lv2', store: 's1', staff: 'st-s1-04', date: '2026-12-24', kind: '연차', reason: '개인 사정', status: 'pending', asked: '2026-12-19' },
      { id: 'lv3', store: 's1', staff: 'st-s1-07', date: '2026-12-27', kind: '반차(오후)', reason: '병원 진료', status: 'pending', asked: '2026-12-21' }
    ];
    // 승인된 휴가 날의 근무는 비움
    S.shifts = S.shifts.filter(function (s) { return !(s.staff === 'st-s1-02' && s.date === '2026-12-26'); });
    S.attendance = buildAttendance();
    S.staff.forEach(function (s) {
      S.contracts[s.id] = { status: s.contract, place: storeName(S, s.store), duty: s.role, wage: s.pay, wageType: s.type === '정규직' ? '월급' : '시급',
        days: s.type === '정규직' ? '주 5일' : '주 4~5일(근무표에 따름)', start: s.joined, end: s.contract === 'expiring' ? '2026-12-31' : (s.type === '정규직' ? '기간 정함 없음' : '2027-06-30'), sentAt: s.contract === 'pending' ? '2026-12-18' : null };
    });
    return S;
  }
  function round1(x) { return Math.round(x * 10) / 10; }
  function storeName(S, id) { var s = S.stores.filter(function (x) { return x.id === id; })[0]; return s ? s.name : id; }
  function usageS1(S) {
    var use = {};
    S.orders.forEach(function (o) {
      if (o.store !== 's1' || o.date !== TODAY || o.status === 'cancel') return;
      o.items.forEach(function (it) {
        var rec = RECIPE_S1[it.menuId.slice(3)] || [];
        rec.forEach(function (rc) { var k = 's1-' + rc[0]; use[k] = (use[k] || 0) + rc[1] * it.qty; });
      });
    });
    return use;
  }

  /* ---------- 저장소 ---------- */
  var S = null; var subs = [];
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { S = JSON.parse(raw); if (S && S.v === 1) return S; } } catch (e) { /* 손상 시 새로 */ }
    S = seed(); persist(); return S;
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 공간 부족은 무시 */ } }
  function save() { persist(); subs.forEach(function (f) { f('local'); }); }
  window.addEventListener('storage', function (e) {
    if (e.key !== KEY) return;
    if (!e.newValue) { S = seed(); persist(); } else { try { S = JSON.parse(e.newValue); } catch (x) { return; } }
    subs.forEach(function (f) { f('remote'); });
  });

  var DB = {
    KEY: KEY, TODAY: TODAY, TYPES: TYPES, VENDORS: VENDORS, WEEK_DAYS: WEEK_DAYS, MENU_SRC: MENU_SRC, INV_SRC: INV_SRC, CATS: CATS,
    get S() { return S || load(); },
    load: load, save: save,
    on: function (f) { subs.push(f); },
    reset: function () { localStorage.removeItem(KEY); S = seed(); persist(); },
    nowMin: function () { var s = DB.S; var m = START_MIN + Math.floor((Date.now() - s.seededAt) / 60000); return Math.min(m, 23 * 60 + 50); },
    nowHM: function () { return hm(DB.nowMin()); },
    hm: hm, toMin: toMin, addDays: addDays, dow: dow, pad: pad, round1: round1,
    store: function (id) { return DB.S.stores.filter(function (s) { return s.id === id; })[0]; },
    menu: function (sid) { return DB.S.menus[sid] || []; },
    cats: function (sid) { return sid === 's1' ? CATS.s1 : CATS.other; },
    inv: function (sid) {
      var list = DB.S.inv[sid] || []; var use = sid === 's1' ? usageS1(DB.S) : {};
      return list.map(function (it) {
        var u = round1(use[it.id] || 0); var cur = round1(it.base - u);
        return { id: it.id, name: it.name, unit: it.unit, par: it.par, base: it.base, used: u, qty: cur, low: cur < it.par };
      });
    },
    setCount: function (sid, itemId, qty) {
      var it = DB.S.inv[sid].filter(function (x) { return x.id === itemId; })[0]; if (!it) return;
      var u = sid === 's1' ? (usageS1(DB.S)[itemId] || 0) : 0; it.base = round1(qty + u);
    },
    orders: function (sid, date) {
      return DB.S.orders.filter(function (o) { return (!sid || o.store === sid) && (!date || o.date === date); })
        .sort(function (a, b) { return b.min - a.min || b.no - a.no; });
    },
    order: function (sid, no) { return DB.S.orders.filter(function (o) { return o.store === sid && String(o.no) === String(no); })[0]; },
    addOrder: function (sid, items, table, pay, memo) {
      var list = DB.S.orders.filter(function (o) { return o.store === sid; });
      var no = list.reduce(function (m, o) { return Math.max(m, o.no); }, 1000) + 1;
      var now = DB.nowMin();
      var o = { id: sid + '-' + no, store: sid, no: no, date: TODAY, time: hm(now), min: now, table: table, pay: pay,
        items: items.map(function (it) { return { menuId: it.menuId, name: it.name, price: it.price, qty: it.qty, opt: it.opt || '' }; }),
        total: items.reduce(function (s, it) { return s + it.price * it.qty; }, 0), status: 'wait', startedMin: null, doneMin: null, memo: memo || '', fresh: true };
      DB.S.orders.push(o); save(); return o;
    },
    setStatus: function (sid, no, status) {
      var o = DB.order(sid, no); if (!o) return null;
      o.status = status; o.fresh = false;
      if (status === 'cooking') { o.startedMin = DB.nowMin(); o.doneMin = null; }
      if (status === 'done') { o.doneMin = DB.nowMin(); if (o.startedMin == null) o.startedMin = o.doneMin; }
      if (status === 'wait') { o.startedMin = null; o.doneMin = null; }
      save(); return o;
    },
    /* 기간 합계: 'today' | 'yesterday' | 'd7' | 'd30' | 'month' */
    period: function (sid, key) {
      var ids = sid ? [sid] : DB.S.stores.map(function (s) { return s.id; });
      var res = { sales: 0, orders: 0, staffDays: 0, labor: 0, days: 0 };
      ids.forEach(function (id) {
        var h = DB.S.history[id] || [];
        if (key === 'today') {
          DB.orders(id, TODAY).forEach(function (o) { if (o.status !== 'cancel') { res.sales += o.total; res.orders++; } });
          res.days = 1; return;
        }
        var from, to = addDays(TODAY, -1);
        if (key === 'yesterday') from = to;
        else if (key === 'd7') from = addDays(TODAY, -7);
        else if (key === 'd30') from = addDays(TODAY, -30);
        else if (key === 'month') from = '2026-12-01';
        else if (key === 'prev7') { from = addDays(TODAY, -14); to = addDays(TODAY, -8); }
        else if (key === 'prev30') { from = addDays(TODAY, -60); to = addDays(TODAY, -31); }
        else if (key === 'daybefore') { from = to = addDays(TODAY, -2); }
        else if (key === 'prevmonth') { from = '2026-11-01'; to = '2026-11-21'; }
        h.forEach(function (d) { if (d.date >= from && d.date <= to) { res.sales += d.sales; res.orders += d.orders; res.staffDays += d.staffDays; res.labor += d.labor; } });
        if (key === 'month') DB.orders(id, TODAY).forEach(function (o) { if (o.status !== 'cancel') { res.sales += o.total; res.orders++; } });
      });
      return res;
    },
    yesterdaySameTime: function (sid) {
      var ids = sid ? [sid] : DB.S.stores.map(function (s) { return s.id; });
      var r = { sales: 0, orders: 0 };
      ids.forEach(function (id) { var h = DB.S.history[id]; if (!h || !h.length) return; var y = h[h.length - 1]; r.sales += Math.round(y.sales * 0.47 / 100) * 100; r.orders += Math.round(y.orders * 0.47); });
      return r;
    },
    workingNow: function (sid) {
      var now = DB.nowHM();
      if (sid === 's1' || sid === 's4') return DB.S.shifts.filter(function (s) { return s.store === sid && s.date === TODAY && s.start <= now && s.end > now; }).length;
      var base = { s2: 6, s3: 4, s5: 5, s6: 6 }; return base[sid] || 0;
    },
    lowCount: function (sid) { return DB.inv(sid).filter(function (i) { return i.low; }).length; },
    staffOf: function (sid) { return DB.S.staff.filter(function (s) { return !sid || s.store === sid; }); },
    person: function (id) { return DB.S.staff.filter(function (s) { return s.id === id; })[0]; },
    usageS1: function () { return usageS1(DB.S); },
    newStoreFromTemplate: function (form) {
      var n = DB.S.stores.length + 1; var id = 's' + n;
      while (DB.store(id)) { n++; id = 's' + n; }
      var tpl = form.menuTemplate === 'type-default' ? (MENU_SRC[form.type] ? form.type : 'burger') : null;
      var src = form.menuTemplate === 'copy' && form.copyFrom ? DB.S.menus[form.copyFrom].map(function (m) { return [m.name, m.price, m.cat]; }) : (tpl ? MENU_SRC[tpl === 's1' ? 's1' : tpl] : []);
      if (form.menuTemplate === 'type-default' && !MENU_SRC[form.type]) src = MENU_SRC.burger;
      var typeKey = { pasta: 's1', korean: 's2', noodle: 's3', pizza: 's4', donburi: 's5', brunch: 's6', burger: 'burger' }[form.type];
      if (form.menuTemplate === 'type-default') src = MENU_SRC[typeKey];
      DB.S.menus[id] = (src || []).map(function (m, i) { return { id: id + '-m' + pad(i + 1), name: m[0], price: m[1], cat: typeKey === 's1' ? 'main' : m[2], img: '', soldout: false }; });
      var invSrc = form.invTemplate === 'empty' ? [] : (INV_SRC[typeKey] || []);
      DB.S.inv[id] = invSrc.map(function (m, i) { return { id: id + '-i' + pad(i + 1), name: m[0], unit: m[1], base: m[2], par: m[3] }; });
      var tl = TYPES.filter(function (t) { return t.id === form.type; })[0];
      var store = { id: id, name: form.name, short: form.name.replace(/^솔담\s+\S+\s+/, ''), type: form.type, typeLabel: tl ? tl.label : form.type, address: form.address,
        opened: form.opened || '2027-01-15', img: form.type === 'burger' ? 'store-s7-burger' : '', status: 'preparing', pos: +form.pos || 1, kds: +form.kds || 1, phone: '', hours: '11:00 – 21:00', owner: form.owner || '' };
      DB.S.stores.push(store);
      DB.S.history[id] = [];
      save(); return store;
    }
  };
  root.DB = DB;
})(window);
