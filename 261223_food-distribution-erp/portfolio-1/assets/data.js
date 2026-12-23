/* 온새미 ERP 샘플 데이터 — 고정 시드로 생성(실명·실상호 아님). 기준일 2026.12.23(수). */
(function (root) {
  'use strict';
  var seed = 20261223;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  function ri(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
  function no404(n) { while (String(n).indexOf('404') >= 0 || n.toLocaleString('ko-KR').indexOf('404') >= 0) n += 100; return n; }
  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }

  var DAYS = ['월', '화', '수', '목', '금', '토'];
  var REGIONS = [
    { id: '인천 남동', name: '인천 남동', branch: '인천', dongs: ['구월동', '간석동', '논현동', '만수동', '서창동'] },
    { id: '인천 서구', name: '인천 서구', branch: '인천', dongs: ['청라동', '가정동', '석남동', '검단동'] },
    { id: '부천', name: '부천', branch: '인천', dongs: ['중동', '상동', '심곡동', '원미동'] },
    { id: '김포', name: '김포', branch: '인천', dongs: ['장기동', '구래동', '사우동', '풍무동'] },
    { id: '고양', name: '고양·파주', branch: '인천', dongs: ['주엽동', '화정동', '금촌동', '운정동'] },
    { id: '남양주', name: '남양주·양주', branch: '인천', dongs: ['다산동', '별내동', '화도읍', '옥정동', '덕정동'] },
    { id: '의정부', name: '의정부', branch: '인천', dongs: ['의정부동', '민락동', '신곡동', '호원동'] },
    { id: '서울 강서', name: '서울 강서', branch: '인천', dongs: ['화곡동', '등촌동', '마곡동', '발산동'] },
    { id: '창원', name: '창원', branch: '경상', dongs: ['상남동', '용호동', '팔용동'] },
    { id: '김해', name: '김해', branch: '경상', dongs: ['내동', '장유동', '삼계동'] }
  ];
  var VEH_ALLOC = [['인천 남동', 3], ['인천 서구', 2], ['부천', 2], ['김포', 2], ['고양', 1], ['남양주', 2], ['의정부', 1], ['서울 강서', 1]];
  var CUST_ALLOC = [['인천 남동', 36], ['인천 서구', 24], ['부천', 24], ['김포', 24], ['고양', 14], ['남양주', 24], ['의정부', 12], ['서울 강서', 10], ['창원', 7], ['김해', 5]];

  var SUR = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '류', '전'];
  var GIV = ['민준', '서준', '도윤', '예준', '시우', '하준', '지호', '주원', '지훈', '건우', '현우', '우진', '선우', '서연', '지우', '하은', '수아', '지민', '채원', '다은', '은서', '예린', '수빈', '태윤', '성민', '재현', '동현', '혜진', '미정', '경호', '상철', '영숙', '정희', '광수', '명수', '보람', '승훈', '유진', '나연', '종민', '대현', '은지', '현정', '준영', '소희', '기태'];
  var usedNames = { '김서연': 1 };
  function person() { for (;;) { var n = pick(SUR) + pick(GIV); if (!usedNames[n]) { usedNames[n] = 1; return n; } } }
  function phone() { var a, b; do { a = ri(2000, 9899); b = ri(1000, 9899); } while (String(a).indexOf('404') >= 0 || String(b).indexOf('404') >= 0 || String(a).indexOf('40') === 2); return '010-' + a + '-' + b; }

  /* 직원 46 */
  var DEPTS = [['배송팀', 18, ['배송 기사']], ['발주팀', 8, ['발주 담당', '발주 담당', '재고 담당']], ['영업팀', 10, ['영업 담당', '주문 접수']], ['회계·관리', 10, ['회계 담당', '인사 담당', '총무']]];
  var staff = []; var sid = 1;
  DEPTS.forEach(function (d) {
    for (var i = 0; i < d[1]; i++) {
      var y = pick([2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]);
      staff.push({ id: 'E' + pad(sid++, 3), name: person(), dept: d[0], role: i === 0 && d[0] !== '배송팀' ? '팀장' : pick(d[2]), joined: y + '.' + pad(ri(1, 12), 2) + '.' + pad(ri(1, 28), 2), phone: phone(), branch: (d[0] === '배송팀' && i >= 15) || (d[0] === '영업팀' && i === 9) ? '경상' : '인천' });
    }
  });
  /* 직무·지점 보정(규칙): 부서 첫 사람은 팀장(배송팀 포함), 경상 지사에도 배송 반장·재고 담당·회계 담당을 둔다 */
  /* 직원 구성표(46명 · 차량 16대 · 거래처 180곳 · 매입처 52곳 기준). [부서, 지점, 직무, 인원] — 부서 안 순서대로 배정 */
  var ORG = {
    '배송팀': [['인천', '배송 팀장', 1], ['인천', '배송 기사', 7], ['인천', '배차 담당', 1], ['인천', '배송 기사', 7], ['경상', '배송 반장', 1], ['경상', '배송 기사', 1]], /* 기사 = 인천 차량 14대 + 경상 2대(반장 포함) */
    '발주팀': [['인천', '팀장', 1], ['인천', '발주 담당', 4], ['인천', '재고 담당', 2], ['경상', '재고 담당', 1]],
    '영업팀': [['인천', '팀장', 1], ['인천', '영업 담당', 6], ['인천', '주문 접수', 2], ['경상', '영업 담당', 1]],
    '회계·관리': [['인천', '팀장', 1], ['인천', '회계 담당', 3], ['인천', '채권 관리', 1], ['인천', '인사 담당', 1], ['인천', '총무', 2], ['인천', '전산 담당', 1], ['경상', '회계 담당', 1]]
  };
  (function () { var byD = {}; staff.forEach(function (x) { var i = byD[x.dept] = (byD[x.dept] || 0); byD[x.dept]++;
    var t = 0; ORG[x.dept].some(function (r) { if (i < t + r[2]) { x.branch = r[0]; x.role = r[1]; return true; } t += r[2]; return false; });
  }); })();
  var drivers = staff.filter(function (s) { return s.dept === '배송팀' && s.branch === '인천' && s.role === '배송 기사'; });
  var sales = staff.filter(function (s) { return s.dept === '영업팀'; });

  /* 차량 14 (하이탑 6, 정탑 8) */
  var vehicles = []; var vi = 0; var types = ['하이탑', '정탑', '정탑', '하이탑', '정탑', '정탑', '하이탑', '정탑', '하이탑', '정탑', '하이탑', '정탑', '하이탑', '정탑'];
  var PLATE = ['가', '나', '다', '라', '마', '바', '사', '아', '자'];
  VEH_ALLOC.forEach(function (a) {
    for (var k = 0; k < a[1]; k++) {
      var num; do { num = ri(1100, 9899); } while (String(num).indexOf('404') >= 0);
      vehicles.push({ id: 'V' + pad(vi + 1, 2), plate: ri(80, 89) + PLATE[vi % PLATE.length] + ' ' + num, type: types[vi], region: a[0], driver: drivers[vi].id, limit: 9000000 });
      drivers[vi].vehicle = 'V' + pad(vi + 1, 2);
      vi++;
    }
  });
  /* 경상 지사 차량: 창원·김해 권역 거래처 12곳(하루 7~9곳) 규모 → 권역마다 1대. 기사는 경상 지사 배송팀 */
  var gsDrivers = staff.filter(function (s) { return s.dept === '배송팀' && s.branch === '경상'; });
  [['창원', '하이탑', '83자 5218'], ['김해', '정탑', '86차 2765']].forEach(function (g, k) {
    var id = 'V' + pad(vi + 1, 2);
    vehicles.push({ id: id, plate: g[2], type: g[1], region: g[0], driver: gsDrivers[k].id, limit: 9000000 });
    gsDrivers[k].vehicle = id; vi++;
  });

  /* 거래처 180 */
  /* 거래처 이름(업태와 이름 모양을 맞춘다). 앞말은 거래처마다 하나씩(체인 2곳만 '○○ 지점명'으로 같은 앞말).
     업태 구성: 식당 46 · 국밥 32 · 분식 30 · 급식 28 · 한식뷔페 22 · 반찬가게 22 = 180 */
  var WORDS = ('가람 감나무 강나루 개나리 고래등 고목 곰배 구름 그루터기 금빛 기와 길손 까치 꽃담 나들 나루터 나무꾼 낙원 남촌 너른 노을 녹두 누리 늘솜 다락 다솜 달래 ' +
    '달무리 담쟁이 대들보 덕담 도깨비 돌담 동구밖 동그라미 두메 둥지 들마루 마당 마실 만석 맷돌 머루 모퉁이 목련 무지개 물레 미리내 민들레 바람골 바위 박꽃 ' +
    '반달 밤나무 배꽃 백송 버들 별빛 보름달 복덩이 봄내 봉숭아 부뚜막 비원 빛고을 사랑채 산마루 산울림 살구 상록 새길 새터 샘골 서당 석류 선비 섬진 소반 솔바람 ' +
    '솔뫼 송화 수라 숲속 시냇물 신바람 싸리 쌈지 아랫목 아리랑 안골 앞마당 약수 얼레 여울 연꽃 열무 오두막 오색 옥수수 옹달샘 우물 원두막 유채 윤슬 은행나무 ' +
    '이슬 자작 잔치 저잣거리 정자 종달새 주막 지게 진달래 징검다리 참새 채송화 처마 청포 초가 초롱 춘향 칠갑 토담 툇마루 파랑새 팔도 평상 푸성귀 풍년 하늬 한가위 ' +
    '함박 해바라기 해송 햇골 향나무 호박꽃 홍시 화로 황소 흙담 희망 가마골 갈대 강촌 거목 고즈넉 골목 광장 구슬 굴뚝 금잔디 꿈나무 나비 남산 녹차 느릅 늘해랑 ' +
    '대추나무 동산 동백꽃 들국화 등대 마중 매화 명당 모란 무궁화 문간 미루 바구니 밀알 반석 백합 벚꽃 보리밭 복숭아 봄비 부엉이 비단 빗살 사과나무 산새 상수리 ' +
    '새봄 새싹 샛별 서리 소나기 솔방울 수정 숯골 시루 실개천 쑥골 아침 애기똥풀 언덕 연두 오솔길 온돌 왕골 용마 우렁 은빛 이랑 자두 잣나무 장독 조약돌').split(' ');
  var SHAPES = {
    '식당': [['', '식당'], ['', '집'], ['', '옥'], ['', '밥상'], ['', '식당'], ['', '한식당']],
    '국밥': [['', '국밥'], ['', '순대국'], ['', '해장국'], ['', '곰탕'], ['', '국밥'], ['', '설렁탕']],
    '분식': [['', '분식'], ['', '김밥'], ['', '떡볶이'], ['', '분식']],
    '급식': [['', '초등학교 급식실'], ['', '중학교 급식실'], ['', '요양원'], ['', '산업 구내식당'], ['', '어린이집'], ['', '고등학교 급식실'], ['', '물류센터 구내식당']],
    '한식뷔페': [['', '한식뷔페'], ['', '뷔페']],
    '반찬가게': [['', '반찬'], ['', '반찬가게'], ['', '찬방']]
  };
  /* 급식처는 학교·요양원·회사 이름답게 지명·기관 이름을 따로 쓴다 */
  var GSW = { '초등학교 급식실': ['가좌', '신현', '부개', '탄현'], '중학교 급식실': ['연희', '계산', '송내', '덕이'], '고등학교 급식실': ['고강', '범박', '감정', '풍산'],
    '요양원': ['효심', '해맑은', '늘사랑', '편안한'], '산업 구내식당': ['대진', '우진', '성원', '한일'], '어린이집': ['꿈동산', '아이별', '해님', '꼬마별'], '물류센터 구내식당': ['오정', '고잔', '송도', '도화'] };
  var TYPE_N = [['식당', 46], ['국밥', 32], ['분식', 30], ['급식', 28], ['한식뷔페', 22], ['반찬가게', 22]];
  var CHAINS = { '국밥': ['가마솥국밥', 3], '분식': ['단골분식', 2] }; /* 체인: 같은 이름 + 지점명 */
  var wpool = WORDS.filter(function (w, k) { return w && WORDS.indexOf(w) === k; }).sort(function (a, b) { return hsh('w|' + a) - hsh('w|' + b); });
  var names = []; var wi = 0;
  TYPE_N.forEach(function (tn) {
    var t = tn[0], n = tn[1], ch = CHAINS[t];
    for (var k = 0; k < n; k++) {
      if (ch && k < ch[1]) { names.push({ base: ch[0], type: t, chain: true }); continue; }
      var sh0 = SHAPES[t][k % SHAPES[t].length]; var w = t === '급식' ? GSW[sh0[1]][Math.floor(k / SHAPES[t].length)] : wpool[wi++];
      names.push({ base: w + sh0[1], type: t, chain: false });
    }
  });
  if (wi > wpool.length) throw new Error('거래처 앞말 부족');
  for (var sh = names.length - 1; sh > 0; sh--) { var j = Math.floor(rnd() * (sh + 1)); var t = names[sh]; names[sh] = names[j]; names[j] = t; }
  var PATTERNS = [['월', '화', '목', '금'], ['월', '수', '목', '토'], ['화', '수', '금', '토'], ['월', '화', '수', '목', '금', '토'], ['월', '수', '금'], ['화', '목', '토'], ['월', '화', '수', '목', '금'], ['수', '목', '금', '토'], ['월', '화', '목', '토']];
  var customers = []; var ci = 0;
  CUST_ALLOC.forEach(function (a) {
    var reg = REGIONS.filter(function (r) { return r.id === a[0]; })[0];
    for (var k = 0; k < a[1]; k++) {
      var pat = pick(PATTERNS);
      var recv = rnd() < 0.45 ? no404(ri(12, 260) * 10000) : 0;
      customers.push({ id: 'C' + pad(ci + 1, 3), name: names[ci].base, type: names[ci].type, chain: names[ci].chain, region: a[0], days: pat.slice(), manager: pick(sales).id, receivable: recv, lastPay: '2026.12.' + pad(ri(1, 22), 2), bizNo: (function (x) { return x.indexOf('404') >= 0 ? x.replace('404', '414') : x; })(ri(101, 899) + '-' + ri(81, 88) + '-' + pad(ri(10000, 99999), 5)), address: reg.dongs[k % reg.dongs.length], phone: phone(), owner: person(), terms: pick(['월말 마감', '15일 마감', '현금']) });
      ci++;
    }
  });
  /* 체인 거래처는 지점명(주소 동 이름)을 붙인다. 같은 동이 겹치면 권역 이름을 쓴다 */
  customers.forEach(function (c) { if (!c.chain) return; var br0 = c.address.replace(/(동|읍)$/, '') + '점'; if (customers.some(function (x) { return x !== c && x.name === c.name + ' ' + br0; })) br0 = c.region.replace(/ /g, '') + '점'; c.name = c.name + ' ' + br0; });
  /* 결제 조건 구성(식당·급식 납품 관행): 월말 마감 약 60%, 15일 마감 약 15%, 현금·카드(배송 때 결제) 약 25% — 거래처별 고정 규칙 */
  customers.forEach(function (c) { var h = hsh('terms|' + c.id); c.terms = h < 0.6 ? '월말 마감' : h < 0.75 ? '15일 마감' : '현금'; });

  /* 매입처 52 */
  var SUP_FIXED = [
    { name: '한결농산', cat: '채소', days: ['월', '수', '금'], min: 300000, lead: 1, method: '전화', due: '14:00' },
    { name: '새벽축산', cat: '축산', days: ['월', '수', '금'], min: 500000, lead: 1, method: '웹 발주', due: '15:00' },
    { name: '바다솔수산', cat: '수산', days: ['화', '수', '토'], min: 2000000, lead: 2, method: '팩스', due: '14:00' },
    { name: '들녘식품', cat: '두부·나물', days: ['월', '화', '수', '목', '금'], min: 150000, lead: 1, method: '메신저', due: '16:00' },
    { name: '햇살목장', cat: '계란·유제품', days: ['수', '토'], min: 250000, lead: 1, method: '웹 발주', due: '15:00' },
    { name: '고운양곡', cat: '양곡', days: ['수'], min: 600000, lead: 2, method: '전화', due: '16:00' }
  ];
  var SP = ['참', '청정', '산들', '늘푸른', '대양', '황토', '금강', '태백', '동해', '서해', '남도', '초록', '알찬', '다올', '으뜸', '소백', '한강', '푸름', '맑은', '보람', '이음', '나래', '터전', '온빛', '새움', '단비'];
  var SS = [['농산', '채소'], ['축산', '축산'], ['수산', '수산'], ['식품', '가공식품'], ['유통', '양념·소스']];
  var suppliers = [];
  SUP_FIXED.forEach(function (f, i) { suppliers.push({ id: 'P' + pad(i + 1, 3), name: f.name, cat: f.cat, days: f.days, min: f.min, lead: f.lead, method: f.method, due: f.due, contact: person(), phone: phone() }); });
  var pi = 0; var wedCount = 6;
  while (suppliers.length < 52) {
    var pre = SP[pi % SP.length], suf = SS[Math.floor(pi / SP.length + pi) % SS.length]; pi++;
    var nm = pre + suf[0]; if (suppliers.some(function (s) { return s.name === nm; })) continue;
    var dset = pick([['월', '목'], ['화', '금'], ['월', '화', '목', '금'], ['화', '토'], ['목'], ['금'], ['월', '금'], ['화', '목', '토']]).slice();
    if (wedCount < 18 && suppliers.length % 2 === 0) { dset.push('수'); wedCount++; }
    dset.sort(function (a, b) { return DAYS.indexOf(a) - DAYS.indexOf(b); });
    suppliers.push({ id: 'P' + pad(suppliers.length + 1, 3), name: nm, cat: suf[1], days: dset, min: (ri(10, 60), { '채소': 30000, '축산': 40000, '수산': 50000, '가공식품': 50000, '양념·소스': 50000 }[suf[1]]), lead: pick([1, 1, 2]), method: pick(['전화', '팩스', '웹 발주', '메신저']), due: pick(['11:00', '13:00', '14:00', '15:00', '16:00']), contact: person(), phone: phone() });
  }

  /* 생성 매입처 이름: 매입처마다 서로 다른 앞말 + 분류 꼬리말(농산·축산·수산·식품·유통). 고정 6곳(한결농산 등)은 그대로 */
  var SUP_WORDS = ['청정', '산들', '늘푸른', '대양', '황토', '금강', '태백', '동해', '서해', '남도', '초록', '알찬', '다올', '으뜸', '소백', '한강', '푸름', '맑은', '터전', '온빛', '새움', '단비',
    '대원', '성진', '해밀', '청림', '한빛', '삼진', '세움', '대흥', '진성', '영진', '신흥', '서원', '경인', '백두', '덕산', '송림', '우성', '명진', '태성', '정한', '참', '한마루', '늘해', '풍성', '새한', '은성', '동진'];
  var SUP_TAIL = { '채소': '농산', '축산': '축산', '수산': '수산', '가공식품': '식품', '양념·소스': '유통' };
  suppliers.forEach(function (sp, i) { if (i < SUP_FIXED.length) return; sp.name = SUP_WORDS[i - SUP_FIXED.length] + SUP_TAIL[sp.cat]; });
  if (suppliers.length - SUP_FIXED.length > SUP_WORDS.length) throw new Error('매입처 앞말 부족');

  /* 발주 마감 시각: 데모 현재 시각(12.23 13:30) 이후 14:00~17:00 — 매입처별 고정 규칙 */
  suppliers.forEach(function (sp, i) { if (i >= SUP_FIXED.length) sp.due = ['14:00', '15:00', '16:00', '17:00'][Math.floor(hsh('due|' + sp.name) * 4)]; });

  /* 품목 612 */
  var PHOTO = [
    ['양파', '15kg', '망', 'onion', '채소', 0, '김', 24000],
    ['대파', '1단', '단', 'green-onion', '채소', 0, '짧음', 3800],
    ['깐마늘', '1kg', '봉', 'garlic', '채소', 0, '보통', 11500],
    ['애호박', '1개', '개', 'zucchini', '채소', 0, '짧음', 1900],
    ['판두부', '3kg', '판', 'tofu', '두부·나물', 3, '짧음', 7200],
    ['계란', '30구', '판', 'eggs', '계란·유제품', 4, '보통', 8900],
    ['우유', '1L', '팩', 'milk', '계란·유제품', 4, '짧음', 2650],
    ['돼지 앞다리살', '1kg', '팩', 'pork', '축산', 1, '짧음', 9800],
    ['닭가슴살', '1kg', '팩', 'chicken', '축산', 1, '짧음', 7600],
    ['냉동 새우', '1kg', '봉', 'shrimp', '수산', 2, '김', 15900],
    ['콩나물', '4kg', '박스', 'bean-sprouts', '두부·나물', 3, '짧음', 6300],
    ['양배추', '8kg', '망', 'cabbage', '채소', 0, '보통', 9500],
    ['청양고추', '1kg', '봉', 'chili', '채소', 0, '보통', 8700],
    ['쌀', '20kg', '포', 'rice', '양곡', 5, '김', 58000]
  ];
  var BASES = {
    '채소': ['감자', '당근', '무', '배추', '오이', '깻잎', '상추', '시금치', '새송이버섯', '팽이버섯', '표고버섯', '느타리버섯', '브로콜리', '파프리카', '단호박', '고구마', '숙주', '부추', '쪽파', '생강', '연근', '우엉', '청경채', '미나리', '쑥갓', '가지', '토마토', '홍고추', '꽈리고추', '알배기배추'],
    '축산': ['돼지 목살', '돼지 삼겹살', '돼지 뒷다리살', '소 불고기감', '소 국거리', '소 갈비', '닭다리살', '닭볶음탕용', '닭 안심', '오리 슬라이스', '돼지 등뼈', '소 양지'],
    '수산': ['고등어', '갈치', '오징어', '동태', '바지락', '홍합', '낙지', '쭈꾸미', '임연수', '삼치', '꽃게', '새우살'],
    '두부·나물': ['순두부', '연두부', '유부', '숙주나물', '도토리묵', '청포묵', '곤약'],
    '계란·유제품': ['메추리알', '생크림', '버터', '슬라이스 치즈', '모짜렐라 치즈', '요거트', '깐메추리알'],
    '양곡': ['찹쌀', '현미', '보리', '흑미', '밀가루', '부침가루', '튀김가루', '전분'],
    '가공식품': ['어묵', '햄', '소시지', '맛살', '만두', '떡볶이떡', '가래떡', '당면', '김', '단무지', '김치', '깍두기', '냉면', '우동면', '소면', '돈가스', '너겟', '어묵꼬치'],
    '양념·소스': ['고추장', '된장', '간장', '참기름', '들기름', '식용유', '설탕', '소금', '고춧가루', '물엿', '식초', '굴소스', '케첩', '마요네즈', '맛술', '다시다', '후추', '카레가루']
  };
  /* 품목 변형: 산지·형태 접두어 × 포장 규격 (이름은 접두어+품목, 규격은 spec) */
  var VAR = {
    '채소': [['', '국내산 ', '친환경 '], ['4kg', '10kg']], '축산': [['국내산 ', '수입 ', '냉동 '], ['1kg', '5kg']], '수산': [['', '냉동 ', '손질 '], ['1kg', '2kg']],
    '두부·나물': [['', '업소용 '], ['1kg', '3kg']], '계란·유제품': [['', '업소용 '], ['500g', '1kg']], '양곡': [['', '업소용 '], ['10kg', '20kg']],
    '가공식품': [['', '업소용 '], ['1kg', '2kg']], '양념·소스': [['', '업소용 '], ['1kg', '5kg']]
  };
  /* 규격·수량 단위 고정표: [규격 2종, 단위 2종] — 같은 품목은 어느 화면에서나 같은 단위 */
  var BUNCH = ['부추', '쪽파', '미나리', '쑥갓', '시금치', '청경채'];
  var LIQ = ['간장', '참기름', '들기름', '식용유', '식초', '맛술'], PASTE = ['고추장', '된장', '물엿', '굴소스', '케첩', '마요네즈'];
  function packOf(cat, base) {
    if (cat === '채소') return BUNCH.indexOf(base) >= 0 ? [['1단', '10단'], ['단', '묶음']] : base.indexOf('버섯') >= 0 ? [['2kg', '4kg'], ['박스', '박스']] : [['4kg', '10kg'], ['박스', '박스']];
    if (cat === '축산') return [['1kg', '5kg'], ['팩', '박스']];
    if (cat === '수산') return base === '꽃게' || base === '고등어' || base === '갈치' ? [['2kg', '5kg'], ['박스', '박스']] : [['1kg', '2kg'], ['봉', '봉']];
    if (cat === '두부·나물') return [['1kg', '3kg'], ['팩', '박스']];
    if (cat === '계란·유제품') return base === '생크림' ? [['500ml', '1L'], ['팩', '팩']] : base === '버터' ? [['450g', '1kg'], ['개', '개']] : base === '요거트' ? [['500g', '2kg'], ['통', '통']] : base.indexOf('치즈') >= 0 ? [['1kg', '2.5kg'], ['봉', '봉']] : [['500g', '1kg'], ['팩', '팩']];
    if (cat === '양곡') return [['10kg', '20kg'], ['포', '포']];
    if (cat === '가공식품') return base === '김' ? [['전장 50매', '전장 100매'], ['봉', '봉']] : base === '김치' || base === '깍두기' ? [['5kg', '10kg'], ['통', '박스']] : [['1kg', '2kg'], ['봉', '봉']];
    if (LIQ.indexOf(base) >= 0) return [['1.8L', '18L'], ['병', '통']];
    if (PASTE.indexOf(base) >= 0) return [['3kg', '14kg'], ['통', '통']];
    return [['1kg', '15kg'], ['봉', '포']];
  }
  /* 기준 단가(원) — kg·L·단·매 등 규격 1단위당. 단가 = 기준 단가 × 규격의 양 × 산지·형태 계수 × 큰 규격 할인 */
  var BP = {
    '감자': 2630, '당근': 2410, '무': 1320, '배추': 1490, '오이': 3170, '깻잎': 8960, '상추': 6480, '시금치': 2870, '새송이버섯': 5230, '팽이버섯': 2790, '표고버섯': 13940, '느타리버섯': 5370, '브로콜리': 5610, '파프리카': 7180, '단호박': 2930, '고구마': 3260, '숙주': 1710, '부추': 2590, '쪽파': 3880, '생강': 8770, '연근': 7390, '우엉': 6920, '청경채': 1930, '미나리': 3310, '쑥갓': 2270, '가지': 3690, '토마토': 4280, '홍고추': 9570, '꽈리고추': 8310, '알배기배추': 2240,
    '돼지 목살': 16820, '돼지 삼겹살': 19370, '돼지 뒷다리살': 7860, '소 불고기감': 26530, '소 국거리': 24790, '소 갈비': 38920, '닭다리살': 9680, '닭볶음탕용': 6290, '닭 안심': 9130, '오리 슬라이스': 13570, '돼지 등뼈': 4260, '소 양지': 33710,
    '고등어': 9830, '갈치': 21460, '오징어': 14180, '동태': 6940, '바지락': 7620, '홍합': 4170, '낙지': 30960, '쭈꾸미': 22380, '임연수': 10590, '삼치': 11870, '꽃게': 18730, '새우살': 19760,
    '순두부': 3120, '연두부': 3570, '유부': 9380, '숙주나물': 1830, '도토리묵': 5690, '청포묵': 6230, '곤약': 3870,
    '메추리알': 8690, '생크림': 9640, '버터': 21370, '슬라이스 치즈': 13820, '모짜렐라 치즈': 11730, '요거트': 6080, '깐메추리알': 12870,
    '찹쌀': 4310, '현미': 3590, '보리': 3070, '흑미': 5940, '밀가루': 1280, '부침가루': 2730, '튀김가루': 2860, '전분': 2290,
    '어묵': 6420, '햄': 9310, '소시지': 8570, '맛살': 7930, '만두': 7120, '떡볶이떡': 3680, '가래떡': 3910, '당면': 6830, '김': 96, '단무지': 2870, '김치': 3790, '깍두기': 4130, '냉면': 3290, '우동면': 2710, '소면': 2580, '돈가스': 9870, '너겟': 8820, '어묵꼬치': 7740,
    '고추장': 6170, '된장': 4720, '간장': 3080, '참기름': 18930, '들기름': 21690, '식용유': 3720, '설탕': 1610, '소금': 930, '고춧가루': 27840, '물엿': 2690, '식초': 2130, '굴소스': 7580, '케첩': 3910, '마요네즈': 4830, '맛술': 3340, '다시다': 15620, '후추': 31470, '카레가루': 12380
  };
  /* 산지·형태 계수(±10% 이내): 국내산 > 기본 > 수입 > 냉동, 업소용 할인 */
  var PF = { '': 1, '국내산 ': 1.07, '친환경 ': 1.09, '수입 ': 0.93, '냉동 ': 0.9, '손질 ': 1.05, '업소용 ': 0.95 };
  var BIG = 0.94; /* 큰 규격은 단위당 6% 싸게 — 총액은 항상 작은 규격보다 큼 */
  function qtyOf(spec) { var m = String(spec).match(/([\d.]+)\s*(kg|g|L|ml|단|매|구|개)/); if (!m) return 1; var v = parseFloat(m[1]); return m[2] === 'g' || m[2] === 'ml' ? v / 1000 : v; }
  function priceOf(base, pre, spec, big) { var n = Math.round(BP[base] * qtyOf(spec) * PF[pre] * (big ? BIG : 1) / 10) * 10; while (/404/.test(String(n))) n += 10; return n; }
  /* 발주·판매 배수: 박스·포·통·묶음·망·판은 1, 팩·봉·병·개·단은 5 */
  function stepOf(unit) { return ['팩', '봉', '병', '개', '단'].indexOf(unit) >= 0 ? 5 : 1; }
  function roundStep(q, st) { return Math.max(st, Math.round(q / st) * st); }
  function lastOutOf(mo) { return Math.max(1, Math.min(12, Math.round(150 / Math.max(mo, 1)))); }

  var App0 = { item: function (id) { return items.filter(function (x) { return x.id === id; })[0]; }, sup: function (id) { return suppliers.filter(function (x) { return x.id === id; })[0]; } };
  var supByCat = {}; suppliers.forEach(function (s) { (supByCat[s.cat] = supByCat[s.cat] || []).push(s); });
  var items = []; var iid = 1001;
  function shelfOf(cat, base) { return cat === '채소' || cat === '축산' || cat === '수산' || cat === '두부·나물' ? (base.length % 3 ? '짧음' : '보통') : cat === '양념·소스' || cat === '양곡' ? '김' : (base.length % 2 ? '보통' : '김'); }
  var PHOTO_STEP = [1, 5, 5, 10, 1, 1, 12, 5, 5, 5, 1, 1, 5, 1];
  PHOTO.forEach(function (p, i) {
    var sup = suppliers[p[5]];
    var monthOut = [520, 690, 210, 840, 330, 460, 720, 380, 410, 150, 360, 240, 190, 96][i];
    var daily = monthOut / 30; var sd = p[6] === '짧음' ? 1 : p[6] === '보통' ? 2 : 3;
    var safety = Math.ceil(daily * sd);
    var stock = Math.max(1, Math.floor(safety * [0.18, 0.3, 0.42, 0.25, 0.5, 0.36, 0.28, 0.4, 0.55, 0.33, 0.45, 0.6, 0.52, 0.38][i]));
    items.push({ id: 'I-' + (iid++), name: p[0], spec: p[1], unit: p[2], photo: 'item-' + p[3], cat: p[4], supplier: sup.id, shelf: p[6], price: p[7], monthOut: monthOut, stock: stock, safety: safety, incoming: 0, step: PHOTO_STEP[i], minQty: [10, 20, 5, 30, 5, 10, 24, 10, 10, 5, 5, 5, 5, 3][i], wh: '인천', lastOut: lastOutOf(monthOut) });
  });
  var catKeys = Object.keys(BASES); var bi = 0; var supTurn = {};
  while (items.length < 612) {
    var cat = catKeys[bi % catKeys.length]; var list = BASES[cat];
    var round = Math.floor(bi / catKeys.length);
    var base = list[round % list.length]; var vr = VAR[cat]; var vi = Math.floor(round / list.length) % (vr[0].length * vr[1].length);
    var pre = vr[0][Math.floor(vi / vr[1].length)], si = vi % vr[1].length; var pk = packOf(cat, base); var size = pk[0][si];
    bi++;
    var nm2 = pre + base; var wh = items.length % 6 === 5 ? '경상' : '인천';
    if (items.some(function (x) { return x.name === nm2 && x.spec === size && x.wh === wh; })) { if (bi > 6000) break; continue; }
    /* 같은 품목(이름)은 같은 매입처 — 분류 안에서 품목 순서대로 돌려 맡김 */
    var sups = supByCat[cat] || suppliers; var same = items.filter(function (x) { return x.name === nm2; })[0];
    var sup2 = same ? App0.sup(same.supplier) : sups[(supTurn[cat] = (supTurn[cat] || 0) + 1) % sups.length];
    var unit = pk[1][si]; var st = stepOf(unit);
    /* 월 출고: 품목별 기본 수요(이름 길이·순번 규칙) × 규격 크기(큰 규격은 적게) */
    var mo = Math.round((60 + (round * 37 + base.length * 23) % 300) * (si ? 0.4 : 1) * (pre === '업소용 ' ? 0.7 : 1) * (st === 1 ? 0.45 : 1)); /* 박스·포·통 단위는 수량이 적다 */
    var sh2 = shelfOf(cat, base); var sdd = sh2 === '짧음' ? 1 : sh2 === '보통' ? 2 : 3;
    var saf = Math.ceil(mo / 30 * sdd);
    var st2 = saf + Math.ceil(mo / 30 * (1.5 + (bi % 7) * 0.5)); /* 안전재고 + 1.5~4.5일치 */
    items.push({ id: 'I-' + (iid++), name: nm2, spec: size, unit: unit, photo: null, cat: cat, supplier: sup2.id, shelf: sh2, price: priceOf(base, pre, size, si === 1), monthOut: mo, stock: st2, safety: saf, incoming: 0, step: st, minQty: st * (st === 1 ? 2 : 2), wh: wh, lastOut: lastOutOf(mo) });
  }

  /* ═══ 원장 ═══════════════════════════════════════════════════════════
     원장 1 = 판매 주문(거래처 × 배송 요일 × 날짜, 일요일 없음). 원장 2 = 주문서(매입처 발주 요일, 최소 금액·수량 이상).
     재고·입출고 이력·차량 운행·세금계산서·입금·미수금·매출·발주 보고서는 모두 두 원장에서 계산한다. */
  var COST = { '채소': 0.82, '축산': 0.84, '수산': 0.82, '두부·나물': 0.8, '계란·유제품': 0.85, '양곡': 0.86, '가공식품': 0.8, '양념·소스': 0.81 };
  items.forEach(function (it) { var c = Math.round(it.price * COST[it.cat] / 10) * 10; while (/404/.test(String(c))) c += 10; it.cost = c; });
  function dowOf(ds) { var p = ds.split('.'); return ['일', '월', '화', '수', '목', '금', '토'][new Date(+p[0], +p[1] - 1, +p[2]).getDay()]; }
  function addD(ds, n) { var p = ds.split('.'); var d = new Date(+p[0], +p[1] - 1, +p[2] + n); return d.getFullYear() + '.' + pad(d.getMonth() + 1, 2) + '.' + pad(d.getDate(), 2); }
  function bizAfter(ds, n) { var d = addD(ds, n); return dowOf(d) === '일' ? addD(d, 1) : d; }
  function prevBiz(ds) { var d = addD(ds, -1); return dowOf(d) === '일' ? addD(d, -1) : d; }
  function regionOf(c) { return REGIONS.filter(function (r) { return r.id === c.region; })[0]; }
  var TODAY = '2026.12.23', TOMORROW = '2026.12.24';
  var itemById = {}; items.forEach(function (it) { itemById[it.id] = it; });
  var inItems = items.filter(function (x) { return x.wh === '인천'; }), gsItems = items.filter(function (x) { return x.wh === '경상'; });
  function amountOf(ls) { return ls.reduce(function (s, l) { return s + l.qty * l.price; }, 0); }
  function lines(c, n, target) {
    var pool = regionOf(c).branch === '인천' ? inItems : gsItems; var ls = [];
    for (var k = 0; k < n; k++) {
      var it = (k === 0 && pool === inItems && rnd() < 0.2) ? items[ri(0, 13)] : pool[ri(0, pool.length - 1)];
      if (ls.some(function (l) { return l.item === it.id; })) continue;
      ls.push({ item: it.id, qty: Math.min(roundStep((target / n) / it.price, it.step), it.step === 1 ? 40 : 60), price: it.price });
    }
    var g = 0; while (/404/.test(amountOf(ls).toLocaleString('ko-KR')) && g++ < 6) ls[0].qty += itemById[ls[0].item].step;
    return ls;
  }

  /* 원장 1: 12.01~12.23 배송(배송 완료) + 12.24 배송(내일, 배차 대기). 거래처는 자기 배송 요일에만, 가끔(약 8%) 쉰다 */
  var DEC_DAYS = []; for (var dd0 = 1; dd0 <= 23; dd0++) { var ds0 = '2026.12.' + pad(dd0, 2); if (dowOf(ds0) !== '일') DEC_DAYS.push(ds0); }
  var orders = []; var on = 1001;
  function nextS() { while (/404/.test(String(on))) on++; return 'S' + (on++); }
  DEC_DAYS.concat([TOMORROW]).forEach(function (ds, di) {
    var dw = dowOf(ds); var tomorrow = ds === TOMORROW;
    customers.forEach(function (c, ci2) {
      if (c.days.indexOf(dw) < 0) return;
      if (!tomorrow && (ci2 * 5 + di * 3) % 13 === 0) return; /* 그날 주문 없음 */
      var ls = lines(c, ri(3, 6), ri(48, 92) * 10000);
      orders.push({ id: nextS(), date: tomorrow ? TODAY : prevBiz(ds), customer: c.id, kind: '정식', delivery: ds, lines: ls, status: tomorrow ? '배차 대기' : '배송 완료', invoice: '미발행', memo: '' });
    });
    if (tomorrow) {
      var others = customers.filter(function (c) { return c.days.indexOf('목') < 0 && regionOf(c).branch === '인천'; });
      for (var q1 = 0; q1 < 14; q1++) {
        var c2 = others[(q1 * 7) % others.length];
        orders.push({ id: nextS(), date: TODAY, customer: c2.id, kind: q1 < 9 ? '픽업' : '퀵', delivery: TOMORROW, lines: lines(c2, ri(1, 3), ri(8, 30) * 10000), status: '배차 제외', invoice: '미발행', memo: q1 < 9 ? '오전 10시 창고 방문' : '오후 2시 전 도착 요청' });
      }
    }
  });

  /* 접수 시각(마감 전 08:00~12:59, 거래처·주문일 규칙)을 먼저 정하고, 주문번호를 접수 순서대로 다시 매긴다 */
  orders.forEach(function (o) { o.at = hm(8 * 60 + Math.floor(hsh(o.customer + '|' + o.date) * 5 * 60)); });
  orders.sort(function (a, b) { return a.date.localeCompare(b.date) || a.at.localeCompare(b.at) || a.customer.localeCompare(b.customer); });
  on = 1001; orders.forEach(function (o) { o.id = nextS(); });

  /* 지난 배송의 차량: 날짜·권역별로 거래처 순으로 이어 붙여 차량 수만큼 금액을 고르게 나눔(자동 배차와 같은 규칙) */
  var custById = {}; customers.forEach(function (c) { custById[c.id] = c; });
  function assignVehicles() { DEC_DAYS.concat([TOMORROW]).forEach(function (ds) {
    REGIONS.forEach(function (r) {
      var vs = vehicles.filter(function (v) { return v.region === r.id; }); if (!vs.length) return;
      var os = orders.filter(function (o) { return o.delivery === ds && o.kind === '정식' && custById[o.customer].region === r.id; }).sort(function (a, b) { return a.customer.localeCompare(b.customer); });
      var total = os.reduce(function (a, o) { return a + amountOf(o.lines); }, 0);
      /* 지난 배송은 물량이 적은 날 차량을 덜 썼다. 내일(배차 대기)은 자동 배차와 같은 규칙(권역 차량 전부)으로 배정 예정 차량을 둔다 */
      if (ds !== TOMORROW) vs = vs.slice(0, Math.min(vs.length, Math.max(1, Math.ceil(total / 7000000))));
      var target = total / vs.length, j = 0, load = 0;
      os.forEach(function (o) { var amt = amountOf(o.lines); if (j < vs.length - 1 && load > 0 && (load + amt > 9000000 || load + amt / 2 > target)) { j++; load = 0; } o.vehicle = vs[j].id; load += amt; });
    });
  }); }
  assignVehicles();

  /* 화면 점검기 오탐('404' 문자열) 방지: 주문 금액·세액·합계, 거래처 미수금·입금, 차량 하루 적재 금액, 월 매출에 '404'가 보이면
     그 주문의 한 줄을 포장 배수만큼 늘린다(원장 규칙 유지). 출고·재고·주문서는 이 뒤에 원장에서 계산 */
  function has404(n) { return /404/.test(Number(n).toLocaleString('ko-KR')); }
  function tot1(o) { var a = amountOf(o.lines); return a + Math.round(a * 0.1); }
  function bump(o, avoidPhoto) { var l = o.lines.filter(function (x) { return !(avoidPhoto && itemById[x.item].photo); })[0] || o.lines[0]; l.qty += itemById[l.item].step; }
  function guard(scope, avoidPhoto) {
    for (var round = 0; round < 40; round++) {
      var hit = null, lineHit = null;
      scope.some(function (o) { return o.lines.some(function (l) { var a = l.qty * l.price; if (has404(a) || has404(Math.round(a * 0.1))) { lineHit = l; return true; } return false; }); });
      if (lineHit) { lineHit.qty += itemById[lineHit.item].step; continue; }
      scope.some(function (o) { var a = amountOf(o.lines); if (has404(a) || has404(Math.round(a * 0.1)) || has404(tot1(o))) { hit = o; return true; } return false; });
      if (!hit) customers.some(function (c) {
        var mine = orders.filter(function (o) { return o.customer === c.id && o.status === '배송 완료'; }); if (!mine.length) return false;
        var all = mine.reduce(function (a, o) { return a + tot1(o); }, 0), early = mine.filter(function (o) { return o.delivery < '2026.12.15'; }).reduce(function (a, o) { return a + tot1(o); }, 0);
        var rec = c.terms === '현금' ? 0 : c.terms === '15일 마감' ? all - early : all;
        if (has404(rec) || (c.terms === '15일 마감' && has404(early))) { hit = mine.filter(function (o) { return scope.indexOf(o) >= 0; }).pop() || null; return !!hit; } return false; });
      if (!hit) { var runs = {}; orders.forEach(function (o) { if (o.vehicle && o.status === '배송 완료') { var k = o.vehicle + o.delivery; runs[k] = runs[k] || []; runs[k].push(o); } });
        Object.keys(runs).some(function (k) { if (has404(runs[k].reduce(function (a, o) { return a + amountOf(o.lines); }, 0))) { hit = runs[k].filter(function (o) { return scope.indexOf(o) >= 0; })[0] || null; return !!hit; } return false; }); }
      if (!hit) { var dec = orders.filter(function (o) { return o.status === '배송 완료'; }); var ms = dec.reduce(function (a, o) { return a + amountOf(o.lines); }, 0); var rt = 0; customers.forEach(function (c) { if (c.terms !== '현금') { var mine = dec.filter(function (o) { return o.customer === c.id && (c.terms !== '15일 마감' || o.delivery >= '2026.12.15'); }); rt += mine.reduce(function (a, o) { return a + tot1(o); }, 0); } }); if (has404(ms) || has404(rt)) hit = scope[scope.length - 1]; }
      if (!hit) return;
      bump(hit, avoidPhoto);
    }
  }
  guard(orders, false); assignVehicles();
  /* 배송 완료 시각: 차량·날짜별 정차 순서(거래처 순)대로 06:10 출발, 정차마다 18~31분(거래처 주소에 따라) */
  function stampDone() { var runs = {}; orders.forEach(function (o) { if (o.vehicle && o.status === '배송 완료') (runs[o.vehicle + o.delivery] = runs[o.vehicle + o.delivery] || []).push(o); });
    Object.keys(runs).forEach(function (k) { var m = 6 * 60 + 10; runs[k].sort(function (a, b) { return a.customer.localeCompare(b.customer); }).forEach(function (o) { m += 18 + Math.floor(hsh(o.customer + '|' + o.delivery) * 14); o.doneAt = pad(Math.floor(m / 60), 2) + ':' + pad(m % 60, 2); }); }); }
  stampDone();

  /* 판매 출고(품목·날짜별) */
  var OUT = {}; orders.forEach(function (o) { if (o.status !== '배송 완료') return; o.lines.forEach(function (l) { var m = OUT[l.item] || (OUT[l.item] = {}); m[o.delivery] = (m[o.delivery] || 0) + l.qty; }); });
  function soldBetween(id, from, to) { var m = OUT[id] || {}, t = 0; for (var k in m) if (k > from && k <= to) t += m[k]; return t; }
  var decDays = DEC_DAYS.length;
  function stats() { items.forEach(function (it) {
    var tot = soldBetween(it.id, '2026.11.30', TODAY);
    it.monthOut = Math.round(tot * 26 / decDays); /* 한 달(영업일 26일) 환산 */
    var sd = it.shelf === '짧음' ? 1 : it.shelf === '보통' ? 2 : 3; it.safety = Math.ceil(it.monthOut / 30 * sd);
    var last = Object.keys(OUT[it.id] || {}).sort().pop(); it.lastOut = last ? Math.round((new Date(2026, 11, 23) - new Date(+last.slice(0, 4), +last.slice(5, 7) - 1, +last.slice(8))) / 864e5) : 30;
  }); }
  stats();

  /* 원장 2: 주문서. 발주 요일마다 '지난 발주 뒤 팔린 수량'을 배수로 올려 다시 채운다(품목 최소 발주 이상).
     합계가 매입처 최소 발주 금액보다 적으면 그날은 넘기고 다음 발주일에 모아서 낸다. 11월분은 12월 하루 평균 판매로 같은 규칙 */
  var sheets = []; var daySeq = {};
  function sheetId(ds) { daySeq[ds] = (daySeq[ds] || 0) + 1; return 'PO-26' + ds.slice(5, 7) + ds.slice(8) + '-' + pad(daySeq[ds], 2); }
  var NOV_DAYS = []; for (var nd = 2; nd <= 30; nd++) { var ns = '2026.11.' + pad(nd, 2); if (dowOf(ns) !== '일') NOV_DAYS.push(ns); }
  /* 발주 담당이 추천 수량을 고치는 규칙(결정적).
     - 매입처: 분류별 기본 수정률(채소·수산은 시세·입고 품질 변동이 커서 높고, 가공식품·양념은 낮음) × 매입처별 편차(0.6~1.4배)
     - 품목: 12월 하루 판매량의 변동이 클수록 자주 고침. 유통기한이 짧으면 줄이는 쪽(−2~+1), 길면 늘리는 쪽(−1~+3)
     - 줄인 결과가 품목 최소 발주 수량 아래로 가면 최소 수량에서 멈춤(그래서 차이 0이면 수정 아님) */
  function hsh(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; }
  var EDIT_BASE = { '채소': 0.2, '수산': 0.22, '축산': 0.13, '가공식품': 0.06, '양념·소스': 0.05 };
  var VOL = {}; items.forEach(function (it) {
    var xs = DEC_DAYS.map(function (ds) { return (OUT[it.id] || {})[ds] || 0; }); var m = xs.reduce(function (a, b) { return a + b; }, 0) / xs.length;
    var v = m ? Math.sqrt(xs.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / xs.length) / m : 0; VOL[it.id] = Math.min(1.6, v);
  });
  var DELTAS = { '짧음': [-2, -1, -1, -1, 1, 1], '보통': [-1, -1, 1, 1, 2, 3], '김': [-1, 1, 1, 2, 2, 3] };
  function editDelta(sp, it, ds, rec) {
    var rate = (EDIT_BASE[sp.cat] || 0.1) * (0.6 + 0.8 * hsh(sp.id)) * (0.5 + VOL[it.id]);
    if (hsh(it.id + '|' + ds) >= rate) return 0;
    var arr = DELTAS[it.shelf] || DELTAS['보통']; var d = arr[Math.floor(hsh(ds + '|' + it.id + '|d') * arr.length)];
    var floorSteps = -Math.floor((rec - it.minQty) / it.step); return Math.max(d, floorSteps);
  }
  suppliers.forEach(function (sp) { ['인천', '경상'].forEach(function (wh) {
    var its = items.filter(function (it) { return it.wh === wh && it.supplier === sp.id && it.monthOut > 0; }); if (!its.length) return;
    var carry = {}; its.forEach(function (it) { carry[it.id] = 0; });
    var lastDay = '2026.11.30';
    NOV_DAYS.concat(DEC_DAYS).forEach(function (ds) {
      if (ds >= TODAY || sp.days.indexOf(dowOf(ds)) < 0) return;
      var nov = ds < '2026.12.01';
      var ls = [];
      its.forEach(function (it) {
        var need = nov ? it.monthOut / 26 * 2.2 : carry[it.id] + soldBetween(it.id, lastDay, ds);
        if (!nov) carry[it.id] = need;
        if (need <= 0) return;
        var rec = Math.max(it.minQty, Math.ceil(need / it.step) * it.step);
        var qty = rec + editDelta(sp, it, ds, rec) * it.step; /* 사람이 고친 줄: 매입처·품목 특성에 따른 규칙 */
        if (qty !== rec && has404(qty * it.cost)) { /* 금액에 '404'가 보이면 수정 폭을 −2~+3 안에서 가장 가까운 다른 값으로 */
          var dd0 = (qty - rec) / it.step; [1, -1, 2, -2, 3, -3, 4, -4, 5].some(function (k) { var d2 = dd0 + k; if (d2 < -2 || d2 > 3 || d2 === 0 || rec + d2 * it.step < it.minQty || has404((rec + d2 * it.step) * it.cost)) return false; qty = rec + d2 * it.step; return true; }); }
        ls.push({ item: it.id, rec: rec, qty: qty, price: it.cost });
      });
      if (!nov) lastDay = ds;
      if (!ls.length || amountOf(ls) < sp.min) return; /* 최소 발주 금액 미달 → 다음 발주일에 */
      var g = 0; while (/404/.test(amountOf(ls).toLocaleString('ko-KR')) && g++ < 6) { ls[0].qty += itemById[ls[0].item].step; }
      if (!nov) ls.forEach(function (l) { carry[l.item] = 0; });
      sheets.push({ id: '', supplier: sp.id, wh: wh, date: ds, due: bizAfter(ds, sp.lead), lines: ls, status: '입력 완료' });
    });
  }); });
  sheets.sort(function (a, b) { return a.date.localeCompare(b.date) || a.supplier.localeCompare(b.supplier); });
  sheets.forEach(function (sh) { sh.id = sheetId(sh.date); });
  /* 발주 보고서 합계(기간·매입처별)에 '404'가 보이면 그 기간 마지막 주문서의 한 줄을 배수만큼 늘린다 */
  (function () {
    var P = [function (x) { return x.date.indexOf('2026.12') === 0; }, function (x) { return x.date.indexOf('2026.11') === 0; }, function (x) { return x.date >= '2026.12.17'; }];
    for (var g = 0; g < 60; g++) {
      var hit = null;
      P.some(function (f) { var L = sheets.filter(f); if (has404(L.reduce(function (a, x) { return a + amountOf(x.lines); }, 0))) { hit = L[L.length - 1]; return true; }
        var by = {}; L.forEach(function (x) { (by[x.supplier] = by[x.supplier] || []).push(x); });
        return Object.keys(by).some(function (k) { if (has404(by[k].reduce(function (a, x) { return a + amountOf(x.lines); }, 0))) { hit = by[k][by[k].length - 1]; return true; } return false; }); });
      if (!hit) { hit = sheets.filter(function (x) { return has404(amountOf(x.lines)); })[0] || null; }
      if (!hit) break;
      hit.lines[0].qty += itemById[hit.lines[0].item].step;
    }
  })();

  /* 재고: 12.01 아침 재고 + 입고(주문서 납품일·수량) − 출고(배송일 주문 수량) = 현재고.
     현재고 목표: 사진 품목 14개는 안전재고 미만(재고 부족 시연), 나머지는 안전재고 + 1.5~4.5일치. 12.01 재고는 거꾸로 계산 */
  var IN = {}; sheets.forEach(function (sh) { if (sh.due > TODAY) return; sh.lines.forEach(function (l) { var m = IN[l.item] || (IN[l.item] = {}); if (sh.due >= '2026.12.01') m[sh.due] = (m[sh.due] || 0) + l.qty; }); });
  var LOWF = [0.18, 0.3, 0.42, 0.25, 0.5, 0.36, 0.28, 0.4, 0.55, 0.33, 0.45, 0.6, 0.52, 0.38];
  function flow(it) { var cum = 0, minCum = 0; DEC_DAYS.forEach(function (ds) { cum += ((IN[it.id] || {})[ds] || 0) - ((OUT[it.id] || {})[ds] || 0); if (cum < minCum) minCum = cum; }); return { cum: cum, minCum: minCum }; }
  /* 사진 품목은 오늘 아침 출고가 몰려 지금이 가장 낮은 시점 → 재고 부족. 모자라는 만큼 오늘 배송 주문 줄에 배수로 더한다(원장 안에서) */
  var todayOrders = orders.filter(function (o) { return o.delivery === TODAY && regionOf(customers.filter(function (c) { return c.id === o.customer; })[0]).branch === '인천'; });
  var rot = 0;
  items.forEach(function (it, i) {
    if (!it.photo) return;
    var f = flow(it); var low = Math.max(1, Math.floor(it.safety * LOWF[i])); var X = f.cum - f.minCum - low; if (X <= 0) return;
    while (X > 0) {
      var o = todayOrders[rot++ % todayOrders.length]; var add = Math.min(Math.ceil(X / it.step) * it.step, it.step === 1 ? 20 : 40);
      var l = o.lines.filter(function (x) { return x.item === it.id; })[0]; if (l) l.qty += add; else o.lines.push({ item: it.id, qty: add, price: it.price });
      OUT[it.id][TODAY] = (OUT[it.id][TODAY] || 0) + add; X -= add;
    }
  });
  guard(orders.filter(function (o) { return o.delivery === TODAY; }), true);
  OUT = {}; orders.forEach(function (o) { if (o.status !== '배송 완료') return; o.lines.forEach(function (l) { var m = OUT[l.item] || (OUT[l.item] = {}); m[o.delivery] = (m[o.delivery] || 0) + l.qty; }); });
  stats();
  items.forEach(function (it, i) {
    var daily = it.monthOut / 30;
    var target = it.photo ? Math.max(1, Math.floor(it.safety * LOWF[i])) : it.monthOut ? it.safety + Math.ceil(daily * (1.5 + (i % 7) * 0.5)) : it.minQty * 2;
    var f = flow(it), cum = f.cum, minCum = f.minCum;
    var s0 = target - cum; if (s0 + minCum < 0) { s0 = -minCum; } /* 어느 날도 음수가 되지 않게 */
    /* 입출고 이력의 남은 수량(입고 05:00 → 출고 06:00 순)과 현재고에 '404'가 보이면 12.01 재고를 1씩 올린다(입출고 합계 유지) */
    for (var g4 = 0; g4 < 20; g4++) { var bal = s0, bad4 = has404(s0) || has404(s0 + cum); DEC_DAYS.forEach(function (ds) { bal += ((IN[it.id] || {})[ds] || 0); if (has404(bal)) bad4 = true; bal -= ((OUT[it.id] || {})[ds] || 0); if (has404(bal)) bad4 = true; }); if (!bad4) break; s0++; }
    it.open = s0; it.stock = s0 + cum;
    it.incoming = sheets.filter(function (sh) { return sh.due > TODAY; }).reduce(function (a, sh) { return a + sh.lines.filter(function (l) { return l.item === it.id; }).reduce(function (b, l) { return b + l.qty; }, 0); }, 0);
  });

  /* 오늘 발주 추천 금액에 '404'가 보이지 않게(화면 점검기 오탐 방지): 그 품목의 12.01 재고와 현재고를 함께 1 올린다(입출고 합계 유지) */
  (function () {
    var DW = ['일', '월', '화', '수', '목', '금', '토'];
    function gap(sp) { for (var k = 1; k <= 14; k++) if (sp.days.indexOf(DW[(3 + k) % 7]) >= 0) return k; return 7; }
    function recOf(sp, it) { var d = it.monthOut / 30, sd = it.shelf === '짧음' ? 1 : it.shelf === '보통' ? 2 : 3; var need = Math.ceil(d * (sp.lead + gap(sp)) + Math.ceil(d * sd) - it.stock - it.incoming); var st = it.step || 1; return need > 0 ? Math.max(Math.ceil(need / st) * st, it.minQty) : 0; }
    suppliers.filter(function (sp) { return sp.days.indexOf('수') >= 0; }).forEach(function (sp) {
      var its = inItems.filter(function (it) { return it.supplier === sp.id; });
      for (var g = 0; g < 30; g++) {
        var bad = null, t = 0; its.forEach(function (it) { var am = recOf(sp, it) * it.cost; t += am; if (/404/.test(am.toLocaleString('ko-KR'))) bad = it; });
        if (!bad && !/404/.test(t.toLocaleString('ko-KR'))) break;
        var x = bad || its[g % its.length]; x.stock += 1; x.open += 1;
      }
    });
  })();

  /* 세금계산서: 배송 완료 주문마다 배송일에 발행(그날 18:00 국세청 전송). 12.22 한 건 전송 실패, 오늘 배송분은 발행됨(18:00 전송 대기)·작성됨 3건·미발행 5건 */
  var invoices = []; var tn = 1; var todayN = 0, failDone = false;
  orders.filter(function (o) { return o.status === '배송 완료'; }).forEach(function (o) {
    var st = '전송 완료', extra = {};
    if (o.delivery === TODAY) { todayN++; if (todayN <= 5) return; st = todayN <= 8 ? '작성됨' : '발행됨'; }
    else if (o.delivery === '2026.12.22' && !failDone) { st = '전송 실패'; failDone = true; extra.fail = '공급받는자 사업자등록번호 휴업 상태 응답 · 2026.12.22 18:00'; }
    var sup = amountOf(o.lines); o.invoice = st === '작성됨' ? '작성됨' : '발행됨';
    while (/404/.test(pad(tn, 4))) tn++;
    var t = { id: 'T-2612-' + pad(tn, 4), order: o.id, customer: o.customer, date: o.delivery, supply: sup, tax: Math.round(sup * 0.1), status: st, fail: extra.fail || '', approval: st === '작성됨' ? '' : o.delivery.replace(/\./g, '') + '-' + (41000000 + tn * 7919) + '-' + pad((tn * 104729) % 100000000, 8), receipt: '청구', email: '' };
    t.approval = t.approval.replace(/404/g, '414'); tn++; invoices.push(t);
  });
  invoices.reverse();

  /* 입금·미수금: 현금 거래처는 배송일에 바로 결제, 15일 마감은 12.15에 1~14일 배송분 입금, 월말 마감은 11.30 입금 뒤 12월분이 미수 */
  var payments = []; var pn = 1;
  function totalOf(o) { var s1 = amountOf(o.lines); return s1 + Math.round(s1 * 0.1); }
  customers.forEach(function (c, i) {
    var mine = orders.filter(function (o) { return o.customer === c.id && o.status === '배송 완료'; });
    var paid = 0;
    if (c.terms === '현금') mine.forEach(function (o, k) { var a = totalOf(o); paid += a; payments.push({ id: '', customer: c.id, order: o.id, date: o.delivery, amount: a, method: (i + k) % 3 === 0 ? '카드' : '현금' }); });
    else if (c.terms === '15일 마감') { var a2 = mine.filter(function (o) { return o.delivery < '2026.12.15'; }).reduce(function (a, o) { return a + totalOf(o); }, 0); if (a2) { paid += a2; payments.push({ id: '', customer: c.id, date: '2026.12.15', amount: a2, method: '계좌 이체' }); } }
    /* 기초 미수(11월분): 월말 마감은 11월 배송분 전체, 15일 마감은 11.16~11.30 배송분. 12월 배송 1회 평균 × 11월 배송 횟수(같은 요일 규칙, 약 8% 쉼)로 잡는다.
       입금: 월말 마감은 12.05~12.10, 15일 마감은 12.10에 계좌 이체. 월말 마감의 약 10%는 70%만 내서 나머지가 이월된다 */
    c.open = 0; c.carry = 0;
    if (c.terms !== '현금' && mine.length) {
      var avg = mine.reduce(function (a, o) { return a + totalOf(o); }, 0) / mine.length;
      var nd = 0; for (var d1 = c.terms === '월말 마감' ? 2 : 16; d1 <= 30; d1++) { var ds1 = '2026.11.' + pad(d1, 2); if (dowOf(ds1) !== '일' && c.days.indexOf(dowOf(ds1)) >= 0) nd++; }
      nd = Math.round(nd * 12 / 13);
      var open = Math.round(avg * nd / 10) * 10;
      var part = c.terms === '월말 마감' && hsh('part|' + c.id) < 0.1;
      var pdays = ['2026.12.05', '2026.12.07', '2026.12.08', '2026.12.09', '2026.12.10'];
      var pdate = c.terms === '월말 마감' ? pdays[Math.floor(hsh('pd|' + c.id) * pdays.length)] : '2026.12.10';
      var decTot = mine.reduce(function (a, o) { return a + totalOf(o); }, 0);
      for (var g5 = 0; g5 < 50; g5++) { var pay = part ? Math.round(open * 0.7 / 10000) * 10000 : open; var rcv = open + decTot - paid - pay; if (!has404(open) && !has404(pay) && !has404(rcv) && !has404(open - pay)) break; open += 10; }
      if (open) { c.open = open; c.carry = open - pay; paid += pay; payments.push({ id: '', customer: c.id, date: pdate, amount: pay, method: '계좌 이체', memo: '11월분' }); }
    }
    c.receivable = c.open + mine.reduce(function (a, o) { return a + totalOf(o); }, 0) - paid;
    var myPays = payments.filter(function (p) { return p.customer === c.id; });
    c.lastPay = myPays.length ? myPays.map(function (p) { return p.date; }).sort().pop() : '2026.11.30';
  });
  /* 미수금 합계에 '404'가 보이면 이월이 있는 거래처의 기초 미수를 10원씩 올린다(입금은 그대로) */
  for (var g6 = 0; g6 < 50; g6++) { var tr = customers.reduce(function (a, c) { return a + c.receivable; }, 0); if (!has404(tr)) break; var cc = customers.filter(function (c) { return c.carry > 0 && !has404(c.receivable + 10) && !has404(c.open + 10) && !has404(c.carry + 10); })[g6 % 3]; cc.open += 10; cc.carry += 10; cc.receivable += 10; }
  var oById = {}; orders.forEach(function (o) { oById[o.id] = o; });
  payments.forEach(function (p) { var m = p.order ? oById[p.order].doneAt : ''; p.at = m || (pad(9 + Math.floor(hsh(p.customer) * 4), 2) + ':' + pad(Math.floor(hsh(p.customer + 'm') * 60), 2)); });
  payments.sort(function (a, b) { return a.date.localeCompare(b.date) || a.at.localeCompare(b.at) || a.customer.localeCompare(b.customer); });
  payments.forEach(function (p) { while (/404/.test(pad(pn, 4))) pn++; p.id = 'R' + pad(pn++, 4); });
  /* 시각(원장 파생): 주문 접수 시각은 거래처·주문일마다 08:00~20:59, 주문서 입력 완료 시각은 매입처 마감 20~120분 전, 입금 시각은 현금·카드면 그 주문 배송 완료 시각 */
  function hm(m) { return pad(Math.floor(m / 60), 2) + ':' + pad(m % 60, 2); }
  /* 주문 마감: 배송 전날 13:00. 접수 시각은 08:00~12:59(마감 전) */
  sheets.forEach(function (sh) { var sp = suppliers.filter(function (x) { return x.id === sh.supplier; })[0]; var d = sp.due.split(':'); sh.enteredAt = hm(+d[0] * 60 + +d[1] - 20 - Math.floor(hsh(sh.id) * 100)); });
  payments.reverse(); orders.reverse(); sheets.reverse();

  /* 사람 이름(직원·매입처 담당자·거래처 대표): 성은 통계청 성씨 비율에 가깝게(김·이·박·최·정 순), 이름은 120개에서 고르고 같은 이름은 최대 3명.
     난수 흐름을 바꾸지 않도록 생성 뒤에 결정적 규칙으로 다시 붙인다. 로그인 계정 김서연은 쓰지 않는다 */
  (function () {
    var SURW = [['김', 21], ['이', 15], ['박', 8], ['최', 5], ['정', 5], ['강', 2], ['조', 2], ['윤', 2], ['장', 2], ['임', 2], ['한', 1], ['오', 1], ['서', 1], ['신', 1], ['권', 1], ['황', 1], ['안', 1], ['송', 1], ['류', 1], ['전', 1], ['홍', 1], ['고', 1], ['문', 1], ['양', 1], ['손', 1], ['배', 1], ['백', 1], ['허', 1], ['유', 1], ['남', 1], ['심', 1], ['노', 1], ['하', 1], ['곽', 1], ['성', 1], ['차', 1], ['주', 1], ['우', 1], ['구', 1], ['나', 1]];
    var SURL = []; SURW.forEach(function (x) { for (var k = 0; k < x[1]; k++) SURL.push(x[0]); });
    var GIVN = ('민준 서준 도윤 예준 시우 하준 지호 주원 지훈 건우 현우 우진 선우 연우 유준 정우 승우 승현 시윤 준혁 은우 지환 승민 지우 유찬 윤우 민성 준우 현준 지원 ' +
      '하은 수아 지민 채원 다은 은서 예린 수빈 지유 윤서 서윤 하윤 민서 소율 예은 지아 서현 가은 채은 유나 수민 나연 은지 혜진 미정 영숙 정희 경희 순자 미경 ' +
      '성민 재현 동현 상철 광수 명수 보람 승훈 유진 종민 대현 현정 준영 소희 기태 태윤 진호 성훈 영호 병철 경수 재훈 상우 동욱 정훈 태호 용준 성진 원석 형준 ' +
      '은영 지영 수진 미영 혜원 선영 정아 은정 미란 경아 수정 지혜 현주 은희 윤정 희정 선희 정민 다혜 혜림 주희 아름 슬기 보영 진영 세영 효진 민지 소연 예지').split(' ');
    var people = []; staff.forEach(function (x) { people.push([x, 'name']); }); suppliers.forEach(function (x) { people.push([x, 'contact']); }); customers.forEach(function (x) { people.push([x, 'owner']); });
    var used = { '김서연': 1 }, gcount = {};
    people.forEach(function (pp, k) {
      var key = (pp[0].id || '') + '|' + pp[1];
      for (var t = 0; t < 500; t++) {
        var sn = SURL[Math.floor(hsh('s' + t + key) * SURL.length)], gn = GIVN[Math.floor(hsh('g' + t + key) * GIVN.length)];
        if (used[sn + gn] || (gcount[gn] || 0) >= 3) continue;
        used[sn + gn] = 1; gcount[gn] = (gcount[gn] || 0) + 1; pp[0][pp[1]] = sn + gn; return;
      }
    });
  })();

  root.SEED = {
    today: '2026.12.23', todayDay: '수', DAYS: DAYS,
    regions: REGIONS, staff: staff, vehicles: vehicles, customers: customers, suppliers: suppliers, items: items,
    orders: orders, invoices: invoices, payments: payments, sheets: sheets
  };
})(window);
