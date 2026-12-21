/* 담아올림 샘플 데이터(시연용). 셀러·관리자 화면이 같은 localStorage 키(w160218.v1)를 쓴다. */
(function () {
  'use strict';
  var IMG = 'assets/img/';
  var imgs = {
    'P-2041': 'p-2041-tumbler', 'P-2042': 'p-2042-glass-containers', 'P-2043': 'p-2043-mini-fan', 'P-2044': 'p-2044-phone-mount',
    'P-2045': 'p-2045-microfiber-cloths', 'P-2046': 'p-2046-mood-lamp', 'P-2047': 'p-2047-ceramic-mug', 'P-2048': 'p-2048-bamboo-board',
    'P-2049': 'p-2049-hand-cream-set', 'P-2050': 'p-2050-desk-organizer', 'P-2051': 'p-2051-sleep-socks', 'P-2052': 'p-2052-foam-roller',
    'P-2053': 'p-2053-yoga-mat', 'P-2054': 'p-2054-camping-lantern', 'P-2055': 'p-2055-dog-leash', 'P-2056': 'p-2056-baby-bib',
    'P-3001': 'p-3001-kitchen-tongs', 'P-3002': 'p-3002-laundry-basket', 'P-3003': 'p-3003-vitamin-ampoule', 'P-3004': 'p-3004-sunscreen'
  };
  window.IMG_OF = function (id) { return IMG + (imgs[id] || 'p-2041-tumbler') + '.webp'; };
  /* 연동 대상 6곳. 화면에서 쓰는 MARKETS는 '연동 정상' 계정이 있는 마켓만(seller.js syncMarkets) */
  window.MARKETS_ALL = [
    { key: 'ss', name: '스마트스토어', fee: 5.5 },
    { key: 'st', name: '11번가', fee: 13 },
    { key: 'gm', name: '지마켓', fee: 12 },
    { key: 'au', name: '옥션', fee: 12 },
    { key: 'lo', name: '롯데온', fee: 10 },
    { key: 'ts', name: '토스쇼핑', fee: 8 }
  ];
  window.MARKETS = window.MARKETS_ALL.slice(0, 3);
  window.MARKET_NAMES = window.MARKETS_ALL.map(function (m) { return m.name; });
  window.CODES = {
    'E-CATEGORY-MAP': '카테고리 매핑 없음',
    'E-IMAGE-SIZE': '대표 이미지 1:1 아님',
    'E-BANNED-WORD': '금지어 포함'
  };

  function p(id, name, src, cost, price, stock, cat, mk, opts, created) {
    return { id: id, name: name, src: src, cost: cost, price: price, stock: stock, cat: cat, mk: mk, opts: opts || [], created: created, img: IMG_OF(id), policy: price ? 'POL-01' : null };
  }
  var ON3 = { ss: 'on', st: 'on', gm: 'on' };
  window.COLLECTED = {
    'P-3001': { id: 'P-3001', name: '실리콘 주방 집게 2개입', src: '쿠팡', cost: 3200, cat: '주방용품>조리도구', opts: [['그레이', 0, 140], ['베이지', 0, 96]], detailImgs: 6, url: 'https://www.coupang.com/vp/products/(샘플 상품)', info: '제조사 리빙팩토리 · 원산지 중국 · 소재 스테인리스·실리콘' },
    'P-3002': { id: 'P-3002', name: '접이식 빨래 바구니 대용량 최저가', src: '쿠팡', cost: 6400, cat: '생활용품>세탁·수납', opts: [['라이트그레이', 0, 75], ['민트', 500, 40]], detailImgs: 9, url: 'https://www.coupang.com/vp/products/(샘플 상품)', info: '제조사 홈앤하우스 · 원산지 중국 · 소재 실리콘·PP' },
    'P-3003': { id: 'P-3003', name: '비타민C 15% 앰플 30ml', src: '올리브영', cost: 12800, cat: '뷰티>스킨케어>앰플', opts: [['단품', 0, 58]], detailImgs: 7, url: 'https://www.oliveyoung.co.kr/store/goods/(샘플 상품)', info: '제조판매업자 (샘플) · 사용기한 제조일로부터 24개월' },
    'P-3004': { id: 'P-3004', name: '무기자차 수분 선크림 50ml', src: '올리브영', cost: 9900, cat: '뷰티>선케어', opts: [['단품', 0, 112], ['1+1 기획', 8900, 30]], detailImgs: 8, url: 'https://www.oliveyoung.co.kr/store/goods/(샘플 상품)', info: '제조판매업자 (샘플) · SPF50+ PA++++' }
  };

  window.SEED = function () {
    var products = [
      p('P-2041', '스테인리스 진공 텀블러 500ml 세이지 그린', '쿠팡', 8400, 14900, 132, '주방용품>텀블러', { ss: 'on', st: 'on', gm: 'on' }, [['세이지 그린', 0, 80], ['아이보리', 0, 52], ['차콜', 500, 0]], '2026.12.02'),
      p('P-2042', '유리 밀폐용기 4종 세트', '쿠팡', 11200, 19800, 48, '주방용품>보관용기', { ss: 'on', st: null, gm: 'on' }, [['4종 세트', 0, 48]], '2026.12.02'),
      p('P-2043', '무선 미니 탁상 선풍기', '네이버', 9700, 17500, 87, '가전>계절가전', ON3, [['화이트', 0, 51], ['민트', 0, 36]], '2026.12.03'),
      p('P-2044', '차량용 송풍구 휴대폰 거치대', '쿠팡', 3900, 8900, 215, '자동차용품>거치대', { ss: 'on', st: null, gm: null }, [], '2026.12.04'),
      p('P-2045', '극세사 행주 10매', '쿠팡', 4300, 9200, 340, '주방용품>행주', { ss: null, st: null, gm: null }, [], '2026.12.05'),
      p('P-2046', '원목 LED 무드등', '네이버', 12600, 23900, 29, '인테리어>조명', { ss: 'on', st: 'on', gm: 'fail' }, [['월넛', 0, 17], ['오크', 0, 12]], '2026.12.05'),
      p('P-2047', '무광 세라믹 머그 350ml', '네이버', 5100, 10900, 96, '주방용품>컵', ON3, [], '2026.12.07'),
      p('P-2048', '대나무 원목 도마 대', '쿠팡', 7800, 15400, 0, '주방용품>도마', { ss: 'stop', st: 'stop', gm: 'stop' }, [], '2026.12.08'),
      p('P-2049', '핸드크림 3종 선물세트', '올리브영', 10500, 18900, 64, '뷰티>바디케어', { ss: 'on', st: 'on', gm: null }, [], '2026.12.09'),
      p('P-2050', '서랍형 데스크 정리함', '쿠팡', 6900, 13500, 73, '생활용품>정리함', { ss: null, st: null, gm: null }, [], '2026.12.10'),
      p('P-2051', '코튼 수면 양말 5켤레', '네이버', 5600, 11900, 158, '패션잡화>양말', ON3, [['여성 230~250', 0, 91], ['남성 260~280', 0, 67]], '2026.12.11'),
      p('P-2052', 'EVA 마사지 폼롤러 45cm', '쿠팡', 6200, 12800, 41, '스포츠>요가·필라테스', { ss: 'fail', st: 'fail', gm: 'on' }, [], '2026.12.12'),
      p('P-2053', 'TPE 요가 매트 6mm', '네이버', 13900, 24900, 37, '스포츠>요가·필라테스', { ss: 'on', st: null, gm: 'on' }, [['라벤더', 0, 20], ['딥그린', 0, 17]], '2026.12.13'),
      p('P-2054', '충전식 캠핑 LED 랜턴', '쿠팡', 9300, 18500, 66, '캠핑>랜턴', ON3, [], '2026.12.14'),
      p('P-2055', '반려견 반사띠 리드줄 1.5m', '네이버', 4800, 10500, 119, '반려동물>산책용품', { ss: 'on', st: null, gm: null }, [], '2026.12.15'),
      p('P-2056', '아기 실리콘 이유식 턱받이', '쿠팡', 3600, 8400, 182, '출산·육아>턱받이', { ss: null, st: null, gm: null }, [], '2026.12.16')
    ];
    function res(pids, mks, fails) {
      var out = [];
      pids.forEach(function (pid) { mks.forEach(function (m) { var f = fails[pid + ':' + m]; out.push({ pid: pid, mk: m, ok: !f, code: f || null }); }); });
      return out;
    }
    var jobs = [
      { id: 'J-0412', at: '2026.12.18 16:42', kind: '신규 등록', mks: ['ss', 'st', 'gm'], pids: ['P-2046', 'P-2052', 'P-2043', 'P-2047'], status: '일부 실패', results: res(['P-2046', 'P-2052', 'P-2043', 'P-2047'], ['ss', 'st', 'gm'], { 'P-2046:gm': 'E-IMAGE-SIZE', 'P-2052:st': 'E-CATEGORY-MAP', 'P-2052:ss': 'E-BANNED-WORD' }) },
      { id: 'J-0411', at: '2026.12.18 11:05', kind: '가격·재고 수정', mks: ['ss', 'st', 'gm'], pids: ['P-2041', 'P-2051', 'P-2054'], status: '완료', results: res(['P-2041', 'P-2051', 'P-2054'], ['ss', 'st', 'gm'], {}) },
      { id: 'J-0410', at: '2026.12.17 15:20', kind: '신규 등록', mks: ['ss', 'gm'], pids: ['P-2053', 'P-2042'], status: '완료', results: res(['P-2053', 'P-2042'], ['ss', 'gm'], {}) },
      { id: 'J-0409', at: '2026.12.16 10:12', kind: '판매중지', mks: ['ss', 'st', 'gm'], pids: ['P-2048'], status: '완료', results: res(['P-2048'], ['ss', 'st', 'gm'], {}) },
      { id: 'J-0408', at: '2026.12.15 14:48', kind: '정보 수정', mks: ['ss'], pids: ['P-2044', 'P-2055'], status: '완료', results: res(['P-2044', 'P-2055'], ['ss'], {}) },
      { id: 'J-0407', at: '2026.12.14 09:31', kind: '신규 등록', mks: ['ss', 'st', 'gm'], pids: ['P-2047', 'P-2051', 'P-2049'], status: '완료', results: res(['P-2047', 'P-2051'], ['ss', 'st', 'gm'], {}).concat(res(['P-2049'], ['ss', 'st'], {})) }
    ];
    return {
      auth: { seller: true, admin: true, via: '이메일' },
      user: { name: '김서윤', shop: '서윤상회', email: 'seoyun.shop@example.com', id: 'M-1024' },
      products: products,
      queue: ['P-3001', 'P-3002', 'P-3003', 'P-3004'],
      collectJobs: [
        { id: 'C-0108', title: '올리브영 스킨케어 목록', at: '2026.12.21 09:12', src: '올리브영', mode: '대량 수집', got: 2, total: 2, status: '완료', img: IMG_OF('P-3003'), note: '저장 대기 2' },
        { id: 'C-0107', title: '쿠팡 주방·생활 목록', at: '2026.12.21 09:05', src: '쿠팡', mode: '대량 수집', got: 2, total: 2, status: '완료', img: IMG_OF('P-3001'), note: '저장 대기 2' },
        { id: 'C-0106', title: '네이버 계절 가전 기획전', at: '2026.12.17 13:40', src: '네이버', mode: '대량 수집', got: 18, total: 20, status: '일부 실패', img: IMG_OF('P-2043'), note: '품절 2건 제외' },
        { id: 'C-0105', title: '쿠팡 생활용품 베스트', at: '2026.12.12 10:26', src: '쿠팡', mode: '대량 수집', got: 48, total: 50, status: '완료', img: IMG_OF('P-2041'), note: '중복 2건 건너뜀' },
        { id: 'C-0104', title: '올리브영 선물세트', at: '2026.12.09 16:03', src: '올리브영', mode: '대량 수집', got: 12, total: 12, status: '완료', img: IMG_OF('P-2049'), note: '' },
        { id: 'C-0103', title: '네이버 반려용품 단일 상품', at: '2026.12.05 11:47', src: '네이버', mode: '개별 수집', got: 1, total: 1, status: '완료', img: IMG_OF('P-2055'), note: '' }
      ],
      policies: [
        { id: 'POL-01', name: '기본 마진 25%', method: 'rate', margin: 25, marginWon: 3000, minMargin: 3000, discount: 0, listUp: 10, ship: 'paid', shipFee: 3000, fee: { ss: 5.5, st: 13, gm: 12 }, mks: ['ss', 'st', 'gm'] },
        { id: 'POL-02', name: '최소 마진 3,000원', method: 'fixed', margin: 20, marginWon: 3000, minMargin: 3000, discount: 0, listUp: 0, ship: 'paid', shipFee: 3000, fee: { ss: 5.5, st: 13, gm: 12 }, mks: ['ss', 'gm'] },
        { id: 'POL-03', name: '11번가 수수료 반영', method: 'rate', margin: 20, marginWon: 3000, minMargin: 2500, discount: 5, listUp: 15, ship: 'paid', shipFee: 3000, fee: { ss: 5.5, st: 13, gm: 12 }, mks: ['st'] },
        { id: 'POL-04', name: '무료배송 묶음', method: 'rate', margin: 22, marginWon: 3000, minMargin: 3000, discount: 0, listUp: 0, ship: 'free', shipFee: 3000, fee: { ss: 5.5, st: 13, gm: 12 }, mks: ['ss', 'st', 'gm'] }
      ],
      jobs: jobs,
      markets: [
        { id: 'MA-1', mk: '스마트스토어', acc: 'seoyun_store', alias: '서윤상회 본점', key: '••••3f9a', state: '정상', checked: '2026.12.21 08:00' },
        { id: 'MA-2', mk: '스마트스토어', acc: 'seoyun_outlet', alias: '서윤상회 아울렛', key: '••••81c2', state: '정상', checked: '2026.12.21 08:00' },
        { id: 'MA-3', mk: '11번가', acc: 'seoyun11', alias: '서윤상회', key: '••••0d47', state: '정상', checked: '2026.12.21 08:00' },
        { id: 'MA-4', mk: '지마켓', acc: 'seoyungm', alias: '서윤상회', key: '••••b6e9', state: '정상', checked: '2026.12.21 08:00' }
      ],
      banned: [
        { w: '최저가', act: '삭제', rep: '', last: '2026.12.21 · P-3002 수집 결과' },
        { w: '100% 정품', act: '치환', rep: '정품', last: '2026.12.18 · P-2052 상세' },
        { w: '무료 증정', act: '치환', rep: '사은품 포함', last: '2026.12.11 · P-2049 상품명' },
        { w: '치료', act: '삭제', rep: '', last: '2026.11.29 · P-2052 상세' },
        { w: '공식 판매처', act: '삭제', rep: '', last: '검출 없음' }
      ],
      tpl: {
        mk: 'all',
        top: '<p><b>서윤상회</b> · 평일 15시 이전 주문은 당일 출고합니다.</p>',
        bottom: '<p>상품 문의는 마켓 문의 게시판으로 남겨 주세요. 영업일 기준 24시간 안에 답변합니다.</p>',
        ship: '택배사 CJ대한통운 · 기본 배송비 3,000원(3만 원 이상 무료) · 제주·도서산간 추가 3,000원',
        ret: '수령 후 7일 이내 교환·반품 가능 · 단순 변심 반품 배송비 6,000원'
      },
      settings: { path: '상품이미지/{도매처}/{수집일}', fname: '{상품ID}_{순번}', resize: '1000', interval: '6', reflectPrice: true, reflectStock: true, soldout: true, nextCheck: '14:00' },
      account: { kakao: true, naver: false, pwChanged: '2026.10.02' },
      credits: 46,
      billing: { plan: 'pro', card: '신용카드 •••• 1254', next: '2027.01.18', cancelled: false, pays: [
        { id: 'PAY-26121801', at: '2026.12.18', plan: '프로', amt: 59000, ok: true },
        { id: 'PAY-26111801', at: '2026.11.18', plan: '프로', amt: 59000, ok: true },
        { id: 'PAY-26101801', at: '2026.10.18', plan: '베이직', amt: 29000, ok: true },
        { id: 'PAY-26091801', at: '2026.09.18', plan: '베이직', amt: 29000, ok: true }
      ] },
      plans: {
        free: { name: '무료 체험', price: 0, collect: 100, send: 200, markets: 1, credits: 10, sched: 24 },
        basic: { name: '베이직', price: 29000, collect: 1000, send: 2000, markets: 2, credits: 50, sched: 12 },
        pro: { name: '프로', price: 59000, collect: 3000, send: 5000, markets: 4, credits: 200, sched: 6 },
        business: { name: '비즈니스', price: 119000, collect: 10000, send: 20000, markets: 6, credits: 600, sched: 1 }
      },
      usage: { collect: 1240, send: 2318 },
      tickets: [
        { id: 'T-1031', title: '11번가 전송 시 카테고리 오류가 반복됩니다', type: '오류 접수', status: '처리 중', at: '2026.12.18', member: 'M-1024', body: 'J-0409 이후 11번가 전송에서 같은 오류가 납니다.', reply: '카테고리 매핑표를 확인하고 있습니다.' },
        { id: 'T-1029', title: '쿠팡 수집 시 옵션 이미지가 빠집니다', type: '문의', status: '완료', at: '2026.12.12', member: 'M-1024', body: '옵션별 이미지가 대표 이미지로만 들어옵니다.', reply: '12.13 수집기 업데이트로 옵션 이미지도 수집됩니다.' },
        { id: 'T-1027', title: '세금계산서 발행을 요청합니다', type: '결제', status: '완료', at: '2026.12.03', member: 'M-1024', body: '11월 결제분 세금계산서가 필요합니다.', reply: '등록된 이메일로 발행했습니다.' },
        { id: 'T-1033', title: '지마켓 재인증 후에도 연동 점검이 실패합니다', type: '오류 접수', status: '접수됨', at: '2026.12.20', member: 'M-1009', body: '', reply: '' },
        { id: 'T-1032', title: '요금제 변경 시 남은 기간 정산이 궁금합니다', type: '문의', status: '접수됨', at: '2026.12.19', member: 'M-1031', body: '', reply: '' }
      ],
      members: [
        { id: 'M-1024', name: '김서윤', shop: '서윤상회', email: 'seoyun.shop@example.com', plan: 'pro', state: '정상', joined: '2026.06.03', credits: 46, products: 16, accounts: 4, policies: 4, card: '신용카드 •••• 1254' },
        { id: 'M-1031', name: '이도현', shop: '도현마켓', email: 'dohyun.mk@example.com', plan: 'basic', state: '정상', joined: '2026.07.21', credits: 12, products: 214, accounts: 2, policies: 2, card: '신용카드 •••• 7730' },
        { id: 'M-1018', name: '박하은', shop: '하은리빙', email: 'haeun.living@example.com', plan: 'business', state: '정상', joined: '2026.05.14', credits: 431, products: 2861, accounts: 6, policies: 9, card: '신용카드 •••• 0418' },
        { id: 'M-1009', name: '정유나', shop: '유나네', email: 'yuna.ne@example.com', plan: 'pro', state: '유예 중', joined: '2026.04.02', credits: 88, products: 973, accounts: 3, policies: 5, card: '신용카드 •••• 5512' },
        { id: 'M-1042', name: '최민준', shop: '민준상사', email: 'minjun.trade@example.com', plan: 'free', state: '체험 중', joined: '2026.12.14', credits: 7, products: 38, accounts: 1, policies: 1, card: '—' },
        { id: 'M-1036', name: '강태오', shop: '태오스토어', email: 'taeo.store@example.com', plan: 'basic', state: '해지 예정', joined: '2026.08.30', credits: 0, products: 145, accounts: 2, policies: 1, card: '신용카드 •••• 2269' },
        { id: 'M-1047', name: '윤지아', shop: '지아공방', email: 'jia.craft@example.com', plan: 'basic', state: '정상', joined: '2026.11.27', credits: 31, products: 62, accounts: 2, policies: 2, card: '신용카드 •••• 9083' },
        { id: 'M-1015', name: '오세진', shop: '세진유통', email: 'sejin.dist@example.com', plan: 'business', state: '정상', joined: '2026.05.02', credits: 287, products: 4127, accounts: 5, policies: 12, card: '신용카드 •••• 6371' }
      ],
      payments: [
        { id: 'PAY-26121901', member: 'M-1009', plan: '프로', amt: 59000, result: '실패', reason: '카드 한도 초과', at: '2026.12.19 09:00', grace: '2026.12.22' },
        { id: 'PAY-26121801', member: 'M-1024', plan: '프로', amt: 59000, result: '성공', at: '2026.12.18 09:00' },
        { id: 'PAY-26121701', member: 'M-1018', plan: '비즈니스', amt: 119000, result: '성공', at: '2026.12.17 09:00' },
        { id: 'PAY-26121501', member: 'M-1015', plan: '비즈니스', amt: 119000, result: '성공', at: '2026.12.15 09:00' },
        { id: 'PAY-26121401', member: 'M-1042', plan: '무료 체험', amt: 0, result: '성공', at: '2026.12.14 13:22' },
        { id: 'PAY-26121101', member: 'M-1031', plan: '베이직', amt: 29000, result: '성공', at: '2026.12.11 09:00' },
        { id: 'PAY-26113001', member: 'M-1036', plan: '베이직', amt: 29000, result: '환불', at: '2026.11.30 09:00' }
      ],
      audit: [
        { at: '2026.12.20 17:12', by: '박지훈', member: 'M-1009', what: '결제 실패 — 유예 3일 시작(2026.12.22까지)' },
        { at: '2026.12.19 10:40', by: '박지훈', member: 'M-1042', what: 'AI 크레딧 5 지급(체험 문의 보상)' },
        { at: '2026.12.12 15:03', by: '박지훈', member: 'M-1036', what: '구독 해지 접수 — 2026.12.30까지 이용' },
        { at: '2026.12.01 09:58', by: '박지훈', member: 'M-1024', what: '플랜 변경 베이직 → 프로' }
      ],
      graceDays: 3
    };
  };
})();
