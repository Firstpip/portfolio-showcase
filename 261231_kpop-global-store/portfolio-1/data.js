/* ondo shop · 공용 데이터와 계산 (고객 index.html · 관리자 admin.html 이 함께 읽는다)
   모든 금액·무게·배송비·날짜는 이 파일의 규칙에서 계산한다. 열마다 따로 적은 숫자는 없다. */
(function (root) {
  'use strict';
  var KEY = 'w160360.v1';

  /* ---------- 고정 기준 ---------- */
  var TODAY = '2026-12-31';
  var HOLIDAYS = ['2026-12-25', '2027-01-01'];  /* 성탄절·신정: 출고 영업일에서 뺀다 */
  var ARTISTS = [
    { id: 'lumia', name: 'LUMIA', color: '#5B3A8E' },
    { id: 'oddhour', name: 'ODD HOUR', color: '#1F3A5F' },
    { id: 'seventhtide', name: 'SEVENTH TIDE', color: '#0F6E6A' },
    { id: 'mirae', name: 'MIRAE', color: '#A2452E' },
    { id: 'kite', name: 'KITE', color: '#3D5A1E' },
    { id: 'papermoon', name: 'PAPER MOON', color: '#6B5B3E' }
  ];
  var CURRENCIES = {
    USD: { sym: '$', dec: 2 }, JPY: { sym: '¥', dec: 0 }, CNY: { sym: '¥', dec: 0 }, MXN: { sym: '$', dec: 0 }
  };
  var COUNTRIES = {
    US: { cur: 'USD', lang: 'en', pays: ['card', 'paypal'] },
    JP: { cur: 'JPY', lang: 'ja', pays: ['paypay', 'konbini', 'card'] },
    CN: { cur: 'CNY', lang: 'zh-CN', pays: ['alipay', 'wechat'] },
    MX: { cur: 'MXN', lang: 'es', pays: ['card', 'oxxo'] }
  };
  var COUNTRY_ORDER = ['US', 'JP', 'CN', 'MX'];

  /* ---------- 상품 20개: 기준가(원) + 옵션 가격 차이, 상품 무게 + 옵션 추가 무게 ---------- */
  function P(id, artist, name, cat, line, krw, baseG, opts, extra) {
    var p = { id: id, artist: artist, name: name, cat: cat, line: line, krw: krw, baseG: baseG, img: 'assets/img/' + extra.img + '.webp',
      options: opts.map(function (o) { return { key: o[0], name: o[1], dKrw: o[2] || 0, addG: o[3] || 0, stock: o[4], units: o[5] || 1, qcode: o[6] === undefined ? null : o[6] }; }),
      limit: extra.limit || 10, preorder: extra.preorder || null, cancelable: extra.cancelable !== false,
      qoo10: extra.qoo10 !== false, sub: extra.sub, noShip: extra.noShip || [], malls: ['US', 'JP', 'CN', 'MX'],
      desc: extra.desc };
    p.options.forEach(function (o, i) { if (o.qcode === null) o.qcode = p.qoo10 ? 'Q' + id.slice(1) + '-' + String(i + 1).padStart(2, '0') : ''; });
    return p;
  }
  var SEED_PRODUCTS = [
    P('p01', 'lumia', '2nd Mini Album [Afterglow]', 'album', 'Afterglow', 19800, 180,
      [['photobook-a', 'Photobook A', 0, 240, 46], ['photobook-b', 'Photobook B', 0, 240, 31], ['jewel', 'Jewel', -6000, 0, 0]],
      { img: 'p01-afterglow-album', limit: 5, sub: { ja: '2ndミニアルバム', 'zh-CN': '第二张迷你专辑', es: '2.º mini álbum' },
        desc: 'Photobook versions include a 72-page photobook, CD, lyric paper and 1 random photo card. Jewel version includes CD and 1 photo card.' }),
    P('p02', 'lumia', '[Afterglow] LP', 'album', 'Afterglow', 46000, 610, [['single', 'LP', 0, 0, 12]],
      { img: 'p02-afterglow-lp', preorder: '2027-01-20', cancelable: false, sub: { ja: 'LPレコード', 'zh-CN': '黑胶唱片', es: 'Vinilo LP' },
        desc: '12-inch translucent lilac vinyl, gatefold jacket. Pre-order item: ships from Jan 20, 2027.' }),
    P('p03', 'lumia', 'Official Light Stick ver.2', 'merch', 'Official Goods', 52000, 390, [['single', 'Light Stick', 0, 0, 58]],
      { img: 'p03-lightstick', noShip: ['MX'], sub: { ja: '公式ペンライト ver.2', 'zh-CN': '官方应援棒 ver.2', es: 'Lightstick oficial ver.2' },
        desc: 'Bluetooth light stick, 3 AAA batteries (not included). Contains a battery compartment, so it cannot be shipped to Mexico.' }),
    P('p04', 'lumia', 'Photo Card Set', 'merch', 'Official Goods', 6000, 40,
      [['5', '5 cards', 0, 0, 120, 5], ['10', '10 cards', 5000, 30, 64, 10]],
      { img: 'p04-photocards', sub: { ja: 'フォトカードセット', 'zh-CN': '小卡套装', es: 'Set de photocards' },
        desc: 'Glossy photo cards, 55 × 85 mm, in a clear sleeve.' }),
    P('p05', 'lumia', 'Logo Hoodie', 'merch', 'Official Goods', 69000, 650,
      [['s', 'S', 0, 0, 14], ['m', 'M', 0, 0, 0], ['l', 'L', 0, 0, 22, 1, ''], ['xl', 'XL', 0, 0, 9]],
      { img: 'p05-hoodie', sub: { ja: 'ロゴパーカー', 'zh-CN': '标志连帽衫', es: 'Sudadera con logo' },
        desc: 'Cotton 80% / polyester 20%, unisex fit.' }),
    P('p06', 'lumia', 'Acrylic Stand', 'merch', 'Official Goods', 15000, 120,
      [['hana', 'HANA', 0, 0, 30], ['yuna', 'YUNA', 0, 0, 28], ['sora', 'SORA', 0, 0, 4], ['rin', 'RIN', 0, 0, 33], ['jia', 'JIA', 0, 0, 25]],
      { img: 'p06-acrylic-stand', sub: { ja: 'アクリルスタンド', 'zh-CN': '亚克力立牌', es: 'Soporte acrílico' },
        desc: 'Acrylic stand with base, approx. 15 cm tall.' }),
    P('p07', 'lumia', 'Slogan Towel', 'merch', 'Official Goods', 18000, 150, [['single', 'Towel', 0, 0, 40]],
      { img: 'p07-towel', sub: { ja: 'スローガンタオル', 'zh-CN': '应援毛巾', es: 'Toalla slogan' }, desc: 'Cotton slogan towel, 20 × 80 cm.' }),
    P('p08', 'lumia', '2027 Season\'s Greetings', 'merch', 'Season\'s Greetings', 39000, 980, [['single', 'Package', 0, 0, 70]],
      { img: 'p08-seasons-greetings', preorder: '2027-01-15', cancelable: false, sub: { ja: '2027 シーズングリーティング', 'zh-CN': '2027 季节问候', es: 'Season\'s Greetings 2027' },
        desc: 'Desk calendar, diary, photo cards and stickers. Pre-order item: ships from Jan 15, 2027.' }),
    P('p09', 'oddhour', '1st Album [Night Shift]', 'album', 'Night Shift', 22000, 480,
      [['day', 'Day ver.', 0, 0, 35], ['night', 'Night ver.', 0, 0, 41]],
      { img: 'p09-nightshift-album', sub: { ja: '1stアルバム', 'zh-CN': '首张正规专辑', es: '1.er álbum' }, desc: 'Photobook, CD, poster (folded) and 1 random photo card.' }),
    P('p10', 'oddhour', 'Canvas Tote Bag', 'merch', 'Official Goods', 25000, 260, [['single', 'Tote Bag', 0, 0, 26]],
      { img: 'p10-tote', sub: { ja: 'キャンバストート', 'zh-CN': '帆布托特包', es: 'Bolsa de lona' }, desc: 'Natural canvas, 38 × 40 cm.' }),
    P('p11', 'oddhour', 'Keyring', 'merch', 'Official Goods', 12000, 60,
      [['jun', 'JUN', 0, 0, 18], ['taeo', 'TAEO', 0, 0, 20], ['minseo', 'MINSEO', 0, 0, 3], ['ray', 'RAY', 0, 0, 15]],
      { img: 'p11-keyring', sub: { ja: 'キーリング', 'zh-CN': '钥匙扣', es: 'Llavero' }, desc: 'Acrylic keyring with silver ring.' }),
    P('p12', 'oddhour', '2026 Tour [Late Hours] DVD', 'dvd', 'Late Hours Tour', 42000, 320, [['single', 'DVD', 0, 0, 16]],
      { img: 'p12-tour-dvd', sub: { ja: 'ツアーDVD', 'zh-CN': '巡演DVD', es: 'DVD de la gira' }, desc: '2-disc DVD, region code ALL, subtitles EN/JA/ZH/ES.' }),
    P('p13', 'seventhtide', '3rd Mini [Low Tide] Digipack', 'album', 'Low Tide', 16500, 210,
      [['ebb', 'Ebb', 0, 0, 50], ['flow', 'Flow', 0, 0, 47], ['drift', 'Drift', 0, 0, 0]],
      { img: 'p13-lowtide-digipack', sub: { ja: '3rdミニ デジパック', 'zh-CN': '第三张迷你专辑 数码包', es: '3.er mini digipack' }, desc: 'Digipack CD, booklet and 1 photo card.' }),
    P('p14', 'seventhtide', 'Plush Doll', 'merch', 'Official Goods', 32000, 280, [['single', 'Plush Doll', 0, 0, 21]],
      { img: 'p14-plush', sub: { ja: 'ぬいぐるみ', 'zh-CN': '毛绒玩偶', es: 'Peluche' }, desc: 'Sea otter plush, 20 cm.' }),
    P('p15', 'seventhtide', 'Tour T-shirt', 'merch', 'Official Goods', 39000, 240,
      [['s', 'S', 0, 0, 12], ['m', 'M', 0, 0, 18], ['l', 'L', 0, 0, 10]],
      { img: 'p15-tshirt', sub: { ja: 'ツアーTシャツ', 'zh-CN': '巡演T恤', es: 'Camiseta de gira' }, desc: 'Cotton 100%, unisex fit.' }),
    P('p16', 'seventhtide', 'Sticker Pack', 'merch', 'Official Goods', 3000, 15,
      [['1', '1 sheet', 0, 0, 200, 1], ['3', '3 sheets', 5400, 25, 90, 3]],
      { img: 'p16-stickers', sub: { ja: 'ステッカーパック', 'zh-CN': '贴纸包', es: 'Paquete de pegatinas' }, desc: 'Removable vinyl sticker sheets, A6.' }),
    P('p17', 'mirae', 'Single [Paper Plane] CD', 'album', 'Paper Plane', 12800, 150, [['single', 'CD', 0, 0, 60]],
      { img: 'p17-paperplane-cd', qoo10: false, sub: { ja: 'シングルCD', 'zh-CN': '单曲CD', es: 'Sencillo en CD' }, desc: 'Jewel case CD with lyric booklet.' }),
    P('p18', 'mirae', 'Poster Set', 'merch', 'Official Goods', 9000, 180, [['single', '2 posters', 0, 0, 33]],
      { img: 'p18-poster-set', qoo10: false, sub: { ja: 'ポスターセット', 'zh-CN': '海报套装', es: 'Set de pósteres' }, desc: '2 rolled posters, A2, shipped in a tube.' }),
    P('p19', 'kite', 'Ball Cap', 'merch', 'Official Goods', 35000, 180, [['single', 'Ball Cap', 0, 0, 19]],
      { img: 'p19-ballcap', qoo10: false, sub: { ja: 'キャップ', 'zh-CN': '棒球帽', es: 'Gorra' }, desc: 'Cotton twill, adjustable strap.' }),
    P('p20', 'papermoon', 'Ceramic Mug', 'merch', 'Official Goods', 22000, 450, [['single', 'Mug', 0, 0, 24]],
      { img: 'p20-mug', qoo10: false, sub: { ja: 'マグカップ', 'zh-CN': '陶瓷马克杯', es: 'Taza de cerámica' }, desc: 'Ceramic mug, 350 ml. Fragile: double-boxed.' })
  ];

  /* ---------- 설정 기본값 ---------- */
  var SEED_SETTINGS = {
    fx: { USD: 1400, JPY: 9.30, CNY: 195, MXN: 76 },
    margin: 3,
    rounding: { USD: '99', JPY: '10', CNY: '1', MXN: '10' },
    leadDays: 2,
    transit: { US: [4, 7], JP: [2, 4], MX: [7, 12], CN: [1, 2] },
    cnDomesticKrw: 3500,
    allowCancel: true,
    payOff: {},              /* 'US-paypal': true 면 끔 */
    langs: { en: true, ja: true, 'zh-CN': true, es: true }
  };
  var RATE_BASE = { US: [28000, 40000], JP: [12000, 16000], MX: [34000, 50000] };
  function buildRates(k1, k2) {
    var B = (k2 - k1) / 10, A = k1 - 10 * B, arr = [];
    for (var n = 1; n <= 20; n++) arr.push(A + B * n);
    return { k1: k1, k2: k2, bands: arr };
  }

  /* ---------- 통화 계산(최소 단위 정수) ---------- */
  function roundLocal(x, cur, rule) {
    if (cur === 'USD') {
      var c = x * 100, r;
      if (rule === '99') { r = Math.ceil(x) * 100 - 1; if (r < c - 1e-9) r += 100; return r; }
      return Math.ceil(c - 1e-9);
    }
    var step = Number(rule) || 1;
    return Math.ceil(x / step - 1e-9) * step;
  }
  function priceLocal(state, krw, cur) {
    var s = state.settings;
    return roundLocal(krw * (1 + s.margin / 100) / s.fx[cur], cur, s.rounding[cur]);
  }
  function feeLocal(state, krw, cur) {
    var s = state.settings;
    return roundLocal(krw / s.fx[cur], cur, s.rounding[cur]);
  }
  function fmt(minor, cur, html) {
    var c = CURRENCIES[cur], v = c.dec ? minor / 100 : minor;
    var s = v.toLocaleString('en-US', { minimumFractionDigits: c.dec, maximumFractionDigits: c.dec });
    return html ? '<span class="cur">' + cur + '</span>' + c.sym + s : cur + c.sym + s;
  }
  function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }

  /* ---------- 무게·배송비 ---------- */
  function bandOf(grams) { return Math.max(1, Math.ceil(grams / 100)); }
  function shippingKrw(state, country, grams, shipType) {
    if (country === 'CN' || shipType === 'kr-forwarding') return state.settings.cnDomesticKrw;
    var t = state.rates[country], n = bandOf(grams);
    if (n <= 20) return t.bands[n - 1];
    var B = (t.k2 - t.k1) / 10;
    return t.bands[19] + B * (n - 20);
  }

  /* ---------- 날짜 ---------- */
  function d(s) { var a = s.split('-'); return new Date(Date.UTC(+a[0], +a[1] - 1, +a[2])); }
  function iso(dt) { return dt.toISOString().slice(0, 10); }
  function addDays(s, n) { var x = d(s); x.setUTCDate(x.getUTCDate() + n); return iso(x); }
  function addBizDays(s, n) {
    var cur = s, k = 0;
    while (k < n) { cur = addDays(cur, 1); var wd = d(cur).getUTCDay(); if (wd !== 0 && wd !== 6 && HOLIDAYS.indexOf(cur) < 0) k++; }
    return cur;
  }
  function shipDate(state, items, orderDate) {
    var base = addBizDays(orderDate || TODAY, state.settings.leadDays);
    items.forEach(function (it) { var p = product(state, it.pid); if (p && p.preorder && p.preorder > base) base = p.preorder; });
    return base;
  }
  function eta(state, country, items, orderDate, shipType) {
    var sd = shipDate(state, items, orderDate), t = state.settings.transit[(shipType === 'kr-forwarding') ? 'CN' : country];
    return { ship: sd, from: addDays(sd, t[0]), to: addDays(sd, t[1]) };
  }

  /* ---------- 상품 조회 ---------- */
  function product(state, id) { for (var i = 0; i < state.products.length; i++) if (state.products[i].id === id) return state.products[i]; return null; }
  function option(p, key) { for (var i = 0; i < p.options.length; i++) if (p.options[i].key === key) return p.options[i]; return null; }
  function optKrw(p, o) { return p.krw + (o.dKrw || 0); }
  function optGrams(p, o) { return p.baseG + (o.addG || 0); }
  function artist(id) { for (var i = 0; i < ARTISTS.length; i++) if (ARTISTS[i].id === id) return ARTISTS[i]; return null; }

  /* ---------- 장바구니·주문 계산 (모든 화면이 이 함수 하나를 쓴다) ---------- */
  function quote(state, items, country, cur, shipType) {
    var lines = [], sub = 0, grams = 0, krwSub = 0;
    items.forEach(function (it) {
      var p = product(state, it.pid); if (!p) return; var o = option(p, it.opt); if (!o) return;
      var unit = priceLocal(state, optKrw(p, o), cur), g = optGrams(p, o);
      lines.push({ pid: p.id, opt: o.key, qty: it.qty, unit: unit, amount: unit * it.qty, grams: g * it.qty, unitKrw: optKrw(p, o) });
      sub += unit * it.qty; grams += g * it.qty; krwSub += optKrw(p, o) * it.qty;
    });
    var shipK = shippingKrw(state, country, grams, shipType), ship = feeLocal(state, shipK, cur);
    return { lines: lines, sub: sub, grams: grams, band: bandOf(grams), shipKrw: shipK, ship: ship, total: sub + ship, cur: cur, krwSub: krwSub };
  }

  /* ---------- 고객·주문 시드 (번호 순으로 날짜·상태가 업무 순서) ---------- */
  var CUSTOMERS = {
    taylor: { name: 'Taylor Brooks', country: 'US', email: 'taylor.brooks@example.com' },
    marcus: { name: 'Marcus Bell', country: 'US', email: 'marcus.bell@example.com' },
    misaki: { name: 'Misaki Sato', country: 'JP', email: 'misaki.sato@example.jp' },
    haruto: { name: 'Haruto Kimura', country: 'JP', email: 'haruto.kimura@example.jp' },
    riko: { name: 'Riko Tanaka', country: 'JP', email: 'riko.tanaka@example.jp' },
    chen: { name: 'Chen Yutong', country: 'CN', email: 'chen.yutong@example.cn' },
    lin: { name: 'Lin Haoran', country: 'CN', email: 'lin.haoran@example.cn' },
    valeria: { name: 'Valeria Gómez', country: 'MX', email: 'valeria.gomez@example.mx' }
  };
  var ADDRESSES = {
    taylor: { US: '2150 Shattuck Ave, Apt 4B, Berkeley, CA 94704, United States', JP: '3-14-2 Jingumae, Shibuya-ku, Tokyo 150-0001, Japan', MX: 'Av. Álvaro Obregón 182, Roma Nte., 06700 Ciudad de México, Mexico' },
    marcus: { US: '418 W 23rd St, New York, NY 10011, United States' },
    misaki: { JP: '2-8-5 Umeda, Kita-ku, Osaka 530-0001, Japan' },
    haruto: { JP: '1-6-3 Tenjin, Chuo-ku, Fukuoka 810-0001, Japan' },
    riko: { JP: '4-2-1 Sakae, Naka-ku, Nagoya 460-0008, Japan' },
    valeria: { MX: 'Calle Morelos 54, Centro, 44100 Guadalajara, Jalisco, Mexico' }
  };
  var CN_FWD = {
    chen: { addr: '인천광역시 중구 공항동로 296번길 98-30 (물류센터 3층)', box: 'HZ-118204' },
    lin: { addr: '경기도 김포시 고촌읍 아라육로 152 (해운물류센터 B동)', box: 'SH-560731' }
  };
  /* 번호, 날짜, 시각, 고객, 결제수단, 상태, 품목[[상품,옵션,수량]] */
  var ORDER_SEED = [
    [1001, '2026-12-02', '09:14', 'misaki', 'paypay', 'delivered', [['p01', 'photobook-a', 1], ['p04', '5', 1]]],
    [1002, '2026-12-03', '21:40', 'marcus', 'card', 'delivered', [['p03', 'single', 1]]],
    [1003, '2026-12-04', '12:05', 'haruto', 'konbini', 'delivered', [['p09', 'day', 1], ['p09', 'night', 1]]],
    [1004, '2026-12-05', '10:22', 'chen', 'alipay', 'delivered', [['p13', 'ebb', 2]]],
    [1005, '2026-12-07', '19:31', 'riko', 'card', 'delivered', [['p06', 'hana', 1], ['p06', 'yuna', 1]]],
    [1006, '2026-12-08', '08:47', 'taylor', 'paypal', 'delivered', [['p01', 'photobook-a', 1], ['p07', 'single', 1]]],
    [1007, '2026-12-09', '16:12', 'valeria', 'oxxo', 'delivered', [['p15', 'm', 1], ['p16', '3', 1]]],
    [1008, '2026-12-10', '22:08', 'misaki', 'paypay', 'delivered', [['p04', '10', 1]]],
    [1009, '2026-12-11', '13:56', 'haruto', 'card', 'delivered', [['p11', 'jun', 2]]],
    [1010, '2026-12-14', '11:03', 'lin', 'wechat', 'delivered', [['p14', 'single', 1]]],
    [1011, '2026-12-16', '20:19', 'marcus', 'paypal', 'shipped', [['p12', 'single', 1], ['p10', 'single', 1]]],
    [1012, '2026-12-17', '07:58', 'riko', 'paypay', 'shipped', [['p01', 'photobook-b', 1]]],
    [1013, '2026-12-18', '18:44', 'valeria', 'card', 'shipped', [['p13', 'flow', 1], ['p14', 'single', 1]]],
    [1014, '2026-12-19', '23:10', 'misaki', 'konbini', 'shipped', [['p05', 'l', 1]]],
    [1015, '2026-12-21', '09:37', 'taylor', 'card', 'shipped', [['p09', 'night', 1]]],
    [1016, '2026-12-22', '15:26', 'chen', 'alipay', 'shipped', [['p17', 'single', 1], ['p18', 'single', 1]]],
    [1017, '2026-12-24', '10:51', 'haruto', 'paypay', 'ready', [['p06', 'rin', 1], ['p07', 'single', 1]]],
    [1018, '2026-12-25', '14:02', 'marcus', 'card', 'ready', [['p19', 'single', 1], ['p20', 'single', 1]]],
    [1019, '2026-12-27', '17:33', 'riko', 'card', 'cancelled', [['p04', '5', 2]]],
    [1020, '2026-12-28', '11:48', 'lin', 'wechat', 'ready', [['p01', 'photobook-a', 1], ['p03', 'single', 1]]],
    [1021, '2026-12-29', '08:16', 'misaki', 'paypay', 'paid', [['p08', 'single', 1], ['p04', '10', 1]]],
    [1022, '2026-12-29', '20:05', 'taylor', 'paypal', 'paid', [['p03', 'single', 1], ['p04', '5', 1]]],
    [1023, '2026-12-30', '12:30', 'taylor', 'card', 'paid', [['p02', 'single', 1]]],
    [1024, '2026-12-31', '09:41', 'valeria', 'oxxo', 'paid', [['p15', 'l', 1]]]
  ];
  function makeOrder(state, no, date, time, cust, pay, status, items, shipType, address, poBox) {
    var c = CUSTOMERS[cust], country = c.country, cur = COUNTRIES[country].cur;
    var q = quote(state, items, country, cur, shipType);
    var e = eta(state, country, items, date, shipType);
    return { no: 'OD-' + no, date: date, time: time, cust: cust, name: c.name, country: country, cur: cur, pay: pay, status: status,
      shipType: shipType, address: address, poBox: poBox || '', items: q.lines, sub: q.sub, grams: q.grams, band: q.band, shipKrw: q.shipKrw,
      ship: q.ship, total: q.total, krwSub: q.krwSub, fx: state.settings.fx[cur], eta: e, cancelable: items.every(function (it) { return product(state, it.pid).cancelable; }) };
  }
  /* 주문 상태 규칙(날짜에서 만든다): 출고일 전 = 결제 완료, 출고일 당일 = 출고 준비, 출고일 다음 날부터 = 출고 완료, 도착 예정 마지막 날 다음 날부터 = 배송 완료 */
  function statusByDate(e, today) {
    today = today || TODAY;
    if (today > e.to) return 'delivered';
    if (today > e.ship) return 'shipped';
    if (today === e.ship) return 'ready';
    return 'paid';
  }
  /* 원화 환산 = 결제 금액(결제 통화) × 주문 시점 환율, 1원 단위 반올림 */
  function krwOf(o) {
    var dec = CURRENCIES[o.cur].dec;
    return Math.round(o.total / Math.pow(10, dec) * o.fx);
  }
  /* 취소를 막는 규칙(먼저 걸리는 것 하나): 이미 취소 / 출고됨 / 몰 전체 취소 꺼짐 / 예약 상품 / 취소 불가 상품 */
  function cancelBlock(state, o) {
    if (o.status === 'cancelled' || o.status === 'cancelReq') return 'done';
    if (o.status === 'shipped' || o.status === 'delivered') return 'shipped';
    if (!state.settings.allowCancel) return 'shop';
    if (!o.cancelable) {
      var pre = o.items.some(function (l) { var p = product(state, l.pid); return p && p.preorder && !p.cancelable; });
      return pre ? 'preorder' : 'item';
    }
    return null;
  }

  /* ---------- 상태 만들기 ---------- */
  function seed() {
    var st = {
      v: 2, created: Date.now(),
      products: JSON.parse(JSON.stringify(SEED_PRODUCTS)),
      settings: JSON.parse(JSON.stringify(SEED_SETTINGS)),
      rates: {}, ratesSavedAt: '2026-12-18 16:20',
      orders: [],
      cart: [{ pid: 'p01', opt: 'photobook-a', qty: 1 }],
      session: { user: 'taylor' }, admin: { signedIn: true },
      prefs: { lang: 'en', country: 'US', cur: 'USD' },
      qoo10: { lastSync: '2026-12-31 13:45', log: [], stock: {}, fixed: {} }
    };
    Object.keys(RATE_BASE).forEach(function (k) { st.rates[k] = buildRates(RATE_BASE[k][0], RATE_BASE[k][1]); });
    ORDER_SEED.forEach(function (r) {
      var cust = r[3], country = CUSTOMERS[cust].country, items = r[6].map(function (x) { return { pid: x[0], opt: x[1], qty: x[2] }; });
      var shipType = country === 'CN' ? 'kr-forwarding' : 'intl', addr, box = '';
      if (country === 'CN') { addr = CN_FWD[cust].addr; box = CN_FWD[cust].box; } else addr = ADDRESSES[cust][country];
      var o = makeOrder(st, r[0], r[1], r[2], cust, r[4], r[5], items, shipType, addr, box);
      if (r[5] === 'cancelled') o.cancelledAt = r[1] + ' 18:02'; else o.status = statusByDate(o.eta);
      st.orders.push(o);
    });
    /* Qoo10: 연동 상품의 옵션별 Qoo10 재고 = 자사몰 재고(마지막 동기화 시점) */
    st.products.forEach(function (p) { if (p.qoo10) p.options.forEach(function (o) { st.qoo10.stock[p.id + '-' + o.key] = o.stock; }); });
    for (var i = 0; i < 10; i++) {
      var m = 45 - 15 * i, h = 13; while (m < 0) { m += 60; h--; }
      st.qoo10.log.push({ at: '2026-12-31 ' + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'), kind: '자동' });
    }
    return st;
  }
  function qooRows(state) {
    var rows = [];
    state.products.forEach(function (p) {
      if (!p.qoo10) return;
      p.options.forEach(function (o) {
        var k = p.id + '-' + o.key, q = state.qoo10.stock[k];
        var status = !o.qcode ? 'error' : (q !== o.stock ? 'pending' : 'ok');
        rows.push({ key: k, p: p, o: o, own: o.stock, q: q === undefined ? o.stock : q, status: status });
      });
    });
    return rows;
  }
  function load() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
    if (!raw || raw.v !== 2) { raw = seed(); save(raw); }
    return raw;
  }
  function save(st) { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* 저장 실패는 화면 흐름을 막지 않는다 */ } }
  function reset() { localStorage.removeItem(KEY); }
  /* 데모 시계: 상태를 만든 순간을 2026-12-31 13:52 로 두고 실제 경과 시간만큼 진행 */
  function now(state) {
    var mins = 13 * 60 + 52 + Math.floor((Date.now() - state.created) / 60000);
    mins = Math.min(mins, 23 * 60 + 59);
    return TODAY + ' ' + String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
  }
  function nextOrderNo(state) {
    var max = 0; state.orders.forEach(function (o) { var n = +o.no.slice(3); if (n > max) max = n; });
    return max + 1;
  }
  function placeOrder(state, args) {
    var cust = state.session.user, c = CUSTOMERS[cust];
    var no = nextOrderNo(state), t = now(state);
    var q = quote(state, state.cart, args.country, args.cur, args.shipType);
    var e = eta(state, args.country, state.cart, TODAY, args.shipType);
    var o = { no: 'OD-' + no, date: TODAY, time: t.slice(11), cust: cust, name: args.name || c.name, country: args.country, cur: args.cur, pay: args.pay,
      status: 'paid', shipType: args.shipType, address: args.address, poBox: args.poBox || '', items: q.lines, sub: q.sub, grams: q.grams, band: q.band,
      shipKrw: q.shipKrw, ship: q.ship, total: q.total, krwSub: q.krwSub, fx: state.settings.fx[args.cur], eta: e, lang: args.lang,
      cancelable: state.cart.every(function (it) { return product(state, it.pid).cancelable; }) };
    state.cart.forEach(function (it) { var p = product(state, it.pid), op = option(p, it.opt); op.stock = Math.max(0, op.stock - it.qty); });
    state.orders.push(o); state.cart = [];
    save(state);
    return o;
  }
  function ordersDesc(state) { return state.orders.slice().sort(function (a, b) { return (+b.no.slice(3)) - (+a.no.slice(3)); }); }
  function canCancel(state, o) { return cancelBlock(state, o) === null && (o.status === 'paid' || o.status === 'ready'); }
  function totalStock(p) { return p.options.reduce(function (s, o) { return s + o.stock; }, 0); }
  function weightRange(p) {
    var g = p.options.map(function (o) { return optGrams(p, o); }), mn = Math.min.apply(null, g), mx = Math.max.apply(null, g);
    return mn === mx ? mn + ' g' : mn + '–' + mx + ' g';
  }

  root.OD = {
    KEY: KEY, TODAY: TODAY, ARTISTS: ARTISTS, CURRENCIES: CURRENCIES, COUNTRIES: COUNTRIES, COUNTRY_ORDER: COUNTRY_ORDER, CUSTOMERS: CUSTOMERS,
    ADDRESSES: ADDRESSES, RATE_BASE: RATE_BASE,
    load: load, save: save, reset: reset, seed: seed, now: now,
    priceLocal: priceLocal, feeLocal: feeLocal, fmt: fmt, won: won, roundLocal: roundLocal,
    bandOf: bandOf, shippingKrw: shippingKrw, buildRates: buildRates,
    addDays: addDays, addBizDays: addBizDays, eta: eta, shipDate: shipDate,
    product: product, option: option, optKrw: optKrw, optGrams: optGrams, artist: artist,
    quote: quote, placeOrder: placeOrder, ordersDesc: ordersDesc, canCancel: canCancel, cancelBlock: cancelBlock, krwOf: krwOf, statusByDate: statusByDate, totalStock: totalStock, weightRange: weightRange,
    qooRows: qooRows, nextOrderNo: nextOrderNo
  };
})(window);
