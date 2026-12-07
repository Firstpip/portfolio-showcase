/* Tidewind Travel(가상) 시연용 샘플 데이터 — 실제 고객·거래 아님.
 * 값 배열은 [한국어, 繁體中文, English, 日本語] 순서. 가격·원가 단위 TWD(가정 A11).
 * 첫 진입·[초기화] 때 localStorage 'w159982.v1'에 복사된다. */
(function (root) {
  'use strict';

  var PRODUCTS = [
    {
      id: 'T01', code: 'TW11', img: 'trip-t01-grandloop', region: 'north', days: 11, hours: 0,
      places: ['taipei', 'jiufen', 'hualien', 'sunmoonlake', 'tainan', 'kaohsiung', 'kenting'],
      name: ['대만 일주 11일', '環島探索 11 天', 'Taiwan Grand Loop 11 Days', '台湾一周 11日間'],
      tagline: ['야시장에서 시작하는 일주', '從夜市出發的環島', 'Loop the island from the night markets', '夜市から始まる一周旅'],
      base: 38800, list: 46500, cost: 24600, single: 9000, status: 'on', deal: true, lastMinute: true, premium: false, isNew: false,
      style: 'small-group', styleName: ['오리지널', '經典', 'Original', 'オリジナル'], theme: ['탐험', '探索', 'Explorer', '探検'],
      physical: 3, rating: 4.8, reviews: 312, minAge: 15, group: [1, 12],
      start: ['타이베이', '台北', 'Taipei', '台北'], end: ['타이베이', '台北', 'Taipei', '台北'],
      desc: [
        '타이베이 야시장에서 출발해 타이루거 협곡, 일월담, 타이난 골목, 컨딩 해안까지 섬 한 바퀴를 11일 동안 돕니다. 현지 가이드가 기차·전용 차량으로 이동을 맡고, 4개 언어로 예약과 상담을 도와드립니다.',
        '從台北夜市出發，11 天走訪太魯閣峽谷、日月潭、台南巷弄與墾丁海岸，環島一圈。在地導遊安排火車與專車移動，並提供四種語言的預訂與諮詢。',
        'Start at a Taipei night market and circle the island in 11 days — Taroko Gorge, Sun Moon Lake, the alleys of Tainan and the Kenting coast. Local guides handle trains and private transfers, with booking and support in four languages.',
        '台北の夜市から出発し、タロコ峡谷、日月潭、台南の路地、墾丁の海岸まで11日間で島を一周します。現地ガイドが鉄道と専用車で移動をサポートし、4言語で予約・相談に対応します。'
      ],
      love: [
        ['야시장 투어로 대만 음식을 처음부터 제대로', '用夜市導覽認識台灣美食', 'Get to know Taiwanese food on a night market walk', '夜市ツアーで台湾グルメを満喫'],
        ['타이루거 협곡 트레일을 현지 가이드와 함께 걷기', '與在地導遊走太魯閣步道', 'Walk Taroko Gorge trails with a local guide', '現地ガイドとタロコ峡谷を歩く'],
        ['일월담 호숫가 자전거 길', '日月潭環湖單車道', 'Cycle the Sun Moon Lake shore', '日月潭の湖畔サイクリング'],
        ['타이난 옛 골목에서 맛보는 국수와 간식', '台南老巷的麵食與小吃', 'Noodles and snacks in old Tainan alleys', '台南の路地で麺と小吃'],
        ['컨딩 해안에서 보내는 마지막 이틀', '在墾丁海岸度過最後兩天', 'Two final days on the Kenting coast', '最後の2日間は墾丁の海岸で']
      ],
      itinerary: [
        ['타이베이 도착 · 환영 야시장', '抵達台北・夜市迎賓', 'Arrive Taipei · Welcome night market', '台北到着・歓迎の夜市'],
        ['타이베이 시내와 지우펀', '台北市區與九份', 'Taipei city and Jiufen', '台北市内と九份'],
        ['기차로 화롄 이동', '搭火車前往花蓮', 'Train to Hualien', '列車で花蓮へ'],
        ['타이루거 협곡 트레킹', '太魯閣峽谷健行', 'Taroko Gorge hike', 'タロコ峡谷トレッキング'],
        ['동부 해안 도로', '東海岸公路', 'East coast road', '東海岸ドライブ'],
        ['일월담 자전거와 차밭', '日月潭單車與茶園', 'Sun Moon Lake cycling and tea', '日月潭サイクリングと茶畑'],
        ['타이난 옛 거리 미식', '台南古街美食', 'Tainan old-town food', '台南古い街並みグルメ'],
        ['가오슝 항구', '高雄港', 'Kaohsiung harbour', '高雄の港'],
        ['컨딩 해안 자유 시간', '墾丁海岸自由活動', 'Free time on the Kenting coast', '墾丁海岸で自由時間'],
        ['고속철도로 타이베이 복귀', '搭高鐵返回台北', 'High-speed rail back to Taipei', '高速鉄道で台北へ'],
        ['타이베이 출발', '台北賦歸', 'Depart Taipei', '台北出発']
      ],
      departures: [
        ['2027-01-11', 0, 12, 9], ['2027-02-17', 0, 12, 12], ['2027-03-04', 1000, 12, 2], ['2027-03-08', 1000, 12, 5],
        ['2027-03-10', 1000, 12, 8], ['2027-03-15', 1700, 12, 3], ['2027-03-18', 1700, 12, 9], ['2027-03-22', 2400, 12, 4],
        ['2027-04-08', 2400, 12, 1], ['2027-04-12', 1000, 12, 0]
      ]
    },
    {
      id: 'T02', code: 'TP04', img: 'trip-t02-jiufen', region: 'north', days: 4, hours: 0,
      places: ['taipei', 'jiufen'],
      name: ['타이베이·지우펀·스펀 4일', '台北·九份·十分 4 天', 'Taipei, Jiufen & Shifen 4 Days', '台北・九份・十分 4日間'],
      tagline: ['홍등이 켜지는 산비탈 마을', '紅燈籠亮起的山城', 'Lantern-lit hillside towns', '提灯が灯る山の町'],
      base: 15900, list: 17900, cost: 9800, single: 1000, status: 'on', deal: true, lastMinute: false, premium: false, isNew: false,
      style: 'small-group', styleName: ['오리지널', '經典', 'Original', 'オリジナル'], theme: ['도시', '城市', 'City', 'シティ'],
      physical: 2, rating: 4.7, reviews: 268, minAge: 10, group: [1, 14],
      start: ['타이베이', '台北', 'Taipei', '台北'], end: ['타이베이', '台北', 'Taipei', '台北'],
      desc: ['타이베이 시내와 지우펀 옛 거리, 스펀 천등 마을을 4일 동안 둘러봅니다.', '四天走訪台北市區、九份老街與十分天燈小鎮。', 'Four days of Taipei, the old streets of Jiufen and the lantern village of Shifen.', '台北市内、九份の古い街並み、十分の天燈の村を4日間で巡ります。'],
      itinerary: [['타이베이 도착', '抵達台北', 'Arrive Taipei', '台北到着'], ['타이베이 시내', '台北市區', 'Taipei city', '台北市内'], ['지우펀과 스펀', '九份與十分', 'Jiufen and Shifen', '九份と十分'], ['타이베이 출발', '台北賦歸', 'Depart Taipei', '台北出発']],
      departures: [['2026-12-19', 0, 14, 6], ['2027-01-09', 0, 14, 3], ['2027-01-23', 500, 14, 10], ['2027-02-13', 1000, 14, 2], ['2027-03-06', 0, 14, 0]]
    },
    {
      id: 'T03', code: 'HL03', img: 'trip-t03-taroko', region: 'east', days: 3, hours: 0,
      places: ['hualien'],
      name: ['화롄·타이루거 협곡 3일', '花蓮·太魯閣峽谷 3 天', 'Hualien & Taroko Gorge 3 Days', '花蓮・タロコ峡谷 3日間'],
      tagline: ['대리석 협곡을 걷는 사흘', '漫步大理石峽谷三天', 'Three days in a marble gorge', '大理石の峡谷を歩く3日間'],
      base: 12400, list: 13900, cost: 7600, single: 2500, status: 'on', deal: true, lastMinute: false, premium: false, isNew: true,
      style: 'small-group', styleName: ['오리지널', '經典', 'Original', 'オリジナル'], theme: ['자연', '自然', 'Nature', '自然'],
      physical: 3, rating: 4.9, reviews: 154, minAge: 12, group: [1, 12],
      start: ['화롄', '花蓮', 'Hualien', '花蓮'], end: ['화롄', '花蓮', 'Hualien', '花蓮'],
      desc: ['화롄에서 출발해 타이루거 협곡의 트레일과 동부 해안을 사흘 동안 걷습니다.', '從花蓮出發，三天走訪太魯閣步道與東海岸。', 'Three days on the trails of Taroko Gorge and the east coast from Hualien.', '花蓮を拠点にタロコ峡谷のトレイルと東海岸を3日間歩きます。'],
      itinerary: [['화롄 도착 · 칠성담 해변', '抵達花蓮・七星潭', 'Arrive Hualien · Qixingtan beach', '花蓮到着・七星潭'], ['타이루거 협곡 트레킹', '太魯閣峽谷健行', 'Taroko Gorge hike', 'タロコ峡谷トレッキング'], ['화롄 출발', '花蓮賦歸', 'Depart Hualien', '花蓮出発']],
      departures: [['2026-12-12', 0, 12, 4], ['2027-01-16', 0, 12, 2], ['2027-02-06', 600, 12, 0], ['2027-03-13', 600, 12, 1]]
    },
    {
      id: 'T04', code: 'AL02', img: 'trip-t04-alishan', region: 'central', days: 2, hours: 0,
      places: ['alishan'],
      name: ['아리산 일출·삼림철도 2일', '阿里山日出·森林鐵路 2 天', 'Alishan Sunrise & Forest Railway 2 Days', '阿里山の日の出と森林鉄道 2日間'],
      tagline: ['운해 위로 뜨는 해', '雲海上的日出', 'Sunrise above the clouds', '雲海から昇る朝日'],
      base: 8900, list: 0, cost: 5400, single: 1800, status: 'on', deal: false, lastMinute: false, premium: false, isNew: false,
      style: 'small-group', styleName: ['베이식', '輕旅', 'Basix', 'ベーシック'], theme: ['자연', '自然', 'Nature', '自然'],
      physical: 2, rating: 4.6, reviews: 97, minAge: 8, group: [1, 16],
      start: ['자이', '嘉義', 'Chiayi', '嘉義'], end: ['자이', '嘉義', 'Chiayi', '嘉義'],
      desc: ['자이에서 삼림철도를 타고 아리산에 올라 운해 위 일출을 봅니다.', '從嘉義搭森林鐵路上阿里山，欣賞雲海日出。', 'Ride the forest railway from Chiayi up to Alishan for sunrise over a sea of clouds.', '嘉義から森林鉄道で阿里山へ。雲海の上の日の出を見ます。'],
      itinerary: [['자이 출발 · 삼림철도', '嘉義出發・森林鐵路', 'Chiayi · Forest railway', '嘉義出発・森林鉄道'], ['아리산 일출 · 자이 복귀', '阿里山日出・返回嘉義', 'Alishan sunrise · Back to Chiayi', '阿里山の日の出・嘉義へ']],
      departures: [['2026-12-20', 0, 16, 5], ['2027-01-10', 0, 16, 8], ['2027-02-21', 400, 16, 1], ['2027-03-21', 0, 16, 0]]
    },
    {
      id: 'T05', code: 'SM02', img: 'trip-t05-sunmoonlake', region: 'central', days: 2, hours: 0,
      places: ['sunmoonlake'],
      name: ['일월담 자전거·차밭 2일', '日月潭單車·茶園 2 天', 'Sun Moon Lake Cycling & Tea 2 Days', '日月潭サイクリングと茶畑 2日間'],
      tagline: ['호숫가를 달리고 차를 따는 이틀', '環湖騎車與採茶', 'Ride the lake, pick the tea', '湖畔を走り、茶を摘む'],
      base: 7600, list: 0, cost: 4500, single: 1500, status: 'on', deal: false, lastMinute: false, premium: false, isNew: false,
      style: 'small-group', styleName: ['오리지널', '經典', 'Original', 'オリジナル'], theme: ['자전거', '單車', 'Cycling', 'サイクリング'],
      physical: 3, rating: 4.7, reviews: 121, minAge: 12, group: [1, 12],
      start: ['타이중', '台中', 'Taichung', '台中'], end: ['타이중', '台中', 'Taichung', '台中'],
      desc: ['일월담 호숫가 자전거 길을 달리고 홍차 농장에서 찻잎을 따 봅니다.', '騎單車環日月潭，並到紅茶園體驗採茶。', 'Cycle the Sun Moon Lake shore and pick leaves at a black tea farm.', '日月潭の湖畔をサイクリングし、紅茶農園で茶摘みを体験します。'],
      itinerary: [['타이중 출발 · 호숫가 자전거', '台中出發・環湖單車', 'Taichung · Lakeside cycling', '台中出発・湖畔サイクリング'], ['홍차 농장 · 타이중 복귀', '紅茶園・返回台中', 'Black tea farm · Back to Taichung', '紅茶農園・台中へ']],
      departures: [['2026-12-27', 0, 12, 3], ['2027-01-23', 0, 12, 6], ['2027-02-27', 300, 12, 2], ['2027-03-27', 300, 12, 0]]
    },
    {
      id: 'T06', code: 'KT05', img: 'trip-t06-kenting', region: 'south', days: 5, hours: 0,
      places: ['kaohsiung', 'kenting'],
      name: ['가오슝·컨딩 해안 5일', '高雄·墾丁海岸 5 天', 'Kaohsiung & Kenting Coast 5 Days', '高雄・墾丁海岸 5日間'],
      tagline: ['남쪽 끝 바다로', '前往最南端的海', 'To the southern sea', '最南端の海へ'],
      base: 19800, list: 22400, cost: 12300, single: 4000, status: 'on', deal: true, lastMinute: false, premium: true, isNew: false,
      style: 'premium', styleName: ['프리미엄', '尊享', 'Premium', 'プレミアム'], theme: ['해안', '海岸', 'Coast', '海岸'],
      physical: 2, rating: 4.8, reviews: 88, minAge: 10, group: [1, 12],
      start: ['가오슝', '高雄', 'Kaohsiung', '高雄'], end: ['가오슝', '高雄', 'Kaohsiung', '高雄'],
      desc: ['가오슝 항구 도시와 컨딩 국립공원 해안을 5일 동안 여유롭게 둘러봅니다.', '五天悠閒走訪高雄港都與墾丁國家公園海岸。', 'Five easy days between the port city of Kaohsiung and the Kenting National Park coast.', '港町・高雄と墾丁国家公園の海岸を5日間ゆったり巡ります。'],
      itinerary: [['가오슝 도착', '抵達高雄', 'Arrive Kaohsiung', '高雄到着'], ['가오슝 항구와 예술 거리', '高雄港與藝術特區', 'Harbour and art district', '港とアート地区'], ['컨딩 이동 · 등대', '前往墾丁・燈塔', 'To Kenting · Lighthouse', '墾丁へ・灯台'], ['해안 자유 시간', '海岸自由活動', 'Free time on the coast', '海岸で自由時間'], ['가오슝 출발', '高雄賦歸', 'Depart Kaohsiung', '高雄出発']],
      departures: [['2027-01-14', 0, 12, 4], ['2027-02-11', 800, 12, 7], ['2027-03-11', 0, 12, 2], ['2027-04-15', 800, 12, 0]]
    },
    {
      id: 'T07', code: 'TN03', img: 'trip-t07-tainan', region: 'south', days: 3, hours: 0,
      places: ['tainan'],
      name: ['타이난 미식 골목 3일', '台南美食巷弄 3 天', 'Tainan Food Alleys 3 Days', '台南グルメ路地 3日間'],
      tagline: ['오래된 골목의 국수 한 그릇', '老巷裡的一碗麵', 'A bowl of noodles in an old alley', '路地裏の一杯の麺'],
      base: 10500, list: 0, cost: 6300, single: 2100, status: 'on', deal: false, lastMinute: false, premium: false, isNew: true,
      style: 'small-group', styleName: ['오리지널', '經典', 'Original', 'オリジナル'], theme: ['미식', '美食', 'Food', 'グルメ'],
      physical: 1, rating: 4.9, reviews: 76, minAge: 8, group: [1, 10],
      start: ['타이난', '台南', 'Tainan', '台南'], end: ['타이난', '台南', 'Tainan', '台南'],
      desc: ['대만에서 가장 오래된 도시 타이난의 골목을 사흘 동안 걸으며 맛봅니다.', '三天漫步台灣最古老城市台南的巷弄與美食。', 'Three days eating your way through the alleys of Tainan, Taiwan\'s oldest city.', '台湾最古の都市・台南の路地を3日間食べ歩きます。'],
      itinerary: [['타이난 도착 · 옛 거리', '抵達台南・老街', 'Arrive Tainan · Old streets', '台南到着・古い街並み'], ['아침 시장과 요리 수업', '早市與料理課', 'Morning market and cooking class', '朝市と料理教室'], ['타이난 출발', '台南賦歸', 'Depart Tainan', '台南出発']],
      departures: [['2026-12-18', 0, 10, 2], ['2027-01-22', 0, 10, 5], ['2027-02-19', 500, 10, 0], ['2027-03-19', 0, 10, 0]]
    },
    {
      id: 'T08', code: 'NM01', img: 'trip-t08-nightmarket', region: 'north', days: 0, hours: 4,
      places: ['taipei'],
      name: ['타이베이 야시장 미식 투어', '台北夜市美食導覽', 'Taipei Night Market Food Tour', '台北夜市グルメツアー'],
      tagline: ['저녁 네 시간, 야시장 한 바퀴', '四小時夜市巡禮', 'Four hours, one night market', '4時間で夜市を一周'],
      base: 2400, list: 0, cost: 1300, single: 0, status: 'on', deal: false, lastMinute: false, premium: false, isNew: false,
      style: 'small-group', styleName: ['당일', '一日遊', 'Day tour', '日帰り'], theme: ['미식', '美食', 'Food', 'グルメ'],
      physical: 1, rating: 4.8, reviews: 402, minAge: 6, group: [1, 10],
      start: ['타이베이', '台北', 'Taipei', '台北'], end: ['타이베이', '台北', 'Taipei', '台北'],
      desc: ['현지 가이드와 야시장 노점 여덟 곳을 돌며 대표 간식을 맛봅니다.', '跟著在地導遊走訪八個夜市攤位，品嚐代表小吃。', 'Taste signature snacks at eight night market stalls with a local guide.', '現地ガイドと夜市の屋台8軒を巡り、名物の小吃を味わいます。'],
      itinerary: [['집결 · 야시장 노점 여덟 곳 · 해산', '集合・八個夜市攤位・解散', 'Meet · Eight stalls · Finish', '集合・屋台8軒・解散']],
      departures: [['2026-12-11', 0, 10, 4], ['2026-12-18', 0, 10, 1], ['2027-01-08', 0, 10, 0], ['2027-01-15', 0, 10, 0], ['2027-01-29', 0, 10, 0], ['2027-02-12', 0, 10, 0]]
    }
  ];

  function addDays(iso, n) {
    var d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }

  // 샘플 예약 10건(관리자). 결제 수단 LINE Pay 4 · 해외 카드 4 · 국내 카드 2 / 결제 완료 8 · 부분 환불 1 · 취소 1.
  // [예약번호, 상품, 출발 순번, 고객명, 국적, 인원, 객실, 수단, 통화, 상태, 환불액, 생성일, 샘플 고객 여부, 이메일]
  var BOOKINGS = [
    ['TW-2611-0001', 'T01', 0, 'Kim Ji-woo', 'KR', 2, 'twin', 'card', 'KRW', 'paid', 0, '2026-11-02T10:12:00+08:00', false],
    ['TW-2611-0002', 'T03', 1, 'Sato Haruka', 'JP', 2, 'twin', 'card', 'JPY', 'paid', 0, '2026-11-05T14:40:00+08:00', false],
    ['TW-2611-0003', 'T02', 0, 'Chen Yu-ting', 'TW', 1, 'twin', 'linepay', 'TWD', 'paid', 0, '2026-11-08T09:05:00+08:00', false],
    ['TW-2611-0004', 'T06', 0, 'Emily Carter', 'US', 2, 'twin', 'card', 'USD', 'partial_refund', 5000, '2026-11-11T21:18:00+08:00', false],
    ['TW-2611-0005', 'T05', 1, 'Lin Mei-Hua', 'TW', 2, 'twin', 'card', 'KRW', 'paid', 0, '2026-11-14T11:30:00+08:00', true],
    ['TW-2611-0006', 'T08', 0, 'Wang Jun-hao', 'TW', 3, 'twin', 'domestic', 'TWD', 'paid', 0, '2026-11-17T18:02:00+08:00', false],
    ['TW-2611-0007', 'T02', 1, 'Park Seo-yeon', 'KR', 1, 'single', 'linepay', 'TWD', 'paid', 0, '2026-11-20T13:44:00+08:00', false],
    ['TW-2611-0008', 'T07', 0, 'Tanaka Ken', 'JP', 2, 'twin', 'linepay', 'TWD', 'cancelled', 0, '2026-11-23T16:25:00+08:00', false],
    ['TW-2611-0009', 'T04', 0, 'Huang Li-wen', 'TW', 2, 'twin', 'domestic', 'TWD', 'paid', 0, '2026-11-26T08:50:00+08:00', false],
    ['TW-2611-0010', 'T05', 0, 'Lee Do-hyun', 'KR', 1, 'twin', 'linepay', 'TWD', 'paid', 0, '2026-11-29T19:37:00+08:00', false]
  ];

  var RATES = { TWD: 1, KRW: 45, USD: 0.031, JPY: 4.8 };
  function conv(twd, cur) { var v = twd * RATES[cur]; return cur === 'USD' ? Math.round(v * 100) / 100 : Math.round(v); }

  function fullPass(i) { return 'X' + (10000000 + i * 1234567).toString().slice(0, 8); }
  // 관리자 권한 설정·데이터 백업 샘플(가상 직원 · example.com)
  var PERMS = [['products', '상품 편집'], ['bookings', '예약·환불 관리'], ['passport', '여권 전체 보기'], ['settle', '정산 확정']];
  function adminSeed() {
    return {
      staff: [
        { id: 'S01', name: '운영 담당자(샘플)', email: 'ops@example.com', role: 'owner', me: true, perms: { products: true, bookings: true, passport: true, settle: true }, sample: true },
        { id: 'S02', name: '김서연(샘플)', email: 'seoyeon.kim@example.com', role: 'booking', perms: { products: false, bookings: true, passport: true, settle: false }, sample: true },
        { id: 'S03', name: 'Chen Yi-Ting(샘플)', email: 'yiting.chen@example.com', role: 'finance', perms: { products: false, bookings: false, passport: false, settle: true }, sample: true },
        { id: 'S04', name: '佐藤 健(샘플)', email: 'ken.sato@example.com', role: 'support', perms: { products: false, bookings: false, passport: false, settle: false }, sample: true }
      ],
      backup: {
        freq: 'daily', time: '03:00', keep: 30,
        history: [
          { id: 'B-0003', at: '2026-12-05T03:00:00+08:00', kind: 'auto', size: 21800, status: 'ok', name: 'tidewind-20261205-0300.json' },
          { id: 'B-0002', at: '2026-12-04T03:00:00+08:00', kind: 'auto', size: 21500, status: 'ok', name: 'tidewind-20261204-0300.json' },
          { id: 'B-0001', at: '2026-12-03T15:20:00+08:00', kind: 'manual', size: 21300, status: 'ok', name: 'tidewind-20261203-1520.json' }
        ]
      }
    };
  }

  function build() {
    var products = PRODUCTS.map(function (p) {
      var o = JSON.parse(JSON.stringify(p));
      var span = p.days ? p.days - 1 : 0;
      o.departures = p.departures.map(function (d, i) {
        return { id: p.id + '-D' + String(i + 1).padStart(2, '0'), start: d[0], end: addDays(d[0], span), delta: d[1], seats: d[2], booked: d[3] };
      });
      return o;
    });
    var byId = {}; products.forEach(function (p) { byId[p.id] = p; });
    var bookings = [], payments = [], pg = 1;
    function txn(o) { o.id = 'PG-' + String(88000 + pg++); payments.push(o); return o; }
    BOOKINGS.forEach(function (b) {
      var p = byId[b[1]], dep = p.departures[b[2]];
      var per = p.base + dep.delta, amount = per * b[5] + (b[6] === 'single' ? p.single * b[5] : 0);
      var bk = {
        ref: b[0], productId: p.id, depId: dep.id, pax: b[5], room: b[6],
        lead: { name: b[3], email: b[3].toLowerCase().replace(/[^a-z]+/g, '.') + '@example.com', phone: '+000 0000 0000', nationality: b[4], passport: maskPassport(fullPass(bookings.length)), passportFull: fullPass(bookings.length) },
        amount: amount, method: b[7], currency: b[8], paid: conv(amount, b[8]),
        status: b[9], refunds: [], createdAt: b[11], mine: b[12], sample: true
      };
      bookings.push(bk);
      var at = b[11];
      // 0007: 거래 금액 불일치(15,900 vs 예약 16,900 — 싱글 추가분이 빠진 거래) / 0010: 주문번호 없는 거래
      if (b[0] === 'TW-2611-0007') {
        txn({ kind: 'payment', orderRef: b[0], method: b[7], currency: 'TWD', amount: 15900, at: at, status: 'pending', matchedRef: null, reason: null });
      } else if (b[0] === 'TW-2611-0010') {
        txn({ kind: 'payment', orderRef: '', method: 'linepay', currency: 'TWD', amount: 7600, at: at, status: 'pending', matchedRef: null, reason: null });
      } else {
        txn({ kind: 'payment', orderRef: b[0], method: b[7], currency: b[8], amount: conv(amount, b[8]), at: at, status: 'pending', matchedRef: null, reason: null });
      }
      if (b[9] === 'partial_refund') {
        bk.refunds.push({ amount: b[10], at: '2026-11-25T10:00:00+08:00', full: false });
        txn({ kind: 'refund', orderRef: b[0], method: b[7], currency: b[8], amount: -conv(b[10], b[8]), at: '2026-11-25T10:00:00+08:00', status: 'pending', matchedRef: null, reason: null });
      }
      if (b[9] === 'cancelled') {
        bk.refunds.push({ amount: amount, at: '2026-11-24T09:30:00+08:00', full: true });
        txn({ kind: 'refund', orderRef: b[0], method: b[7], currency: b[8], amount: -conv(amount, b[8]), at: '2026-11-24T09:30:00+08:00', status: 'pending', matchedRef: null, reason: null });
      }
    });
    var chats = [{
      id: 'C-0001', customer: 'Lin Mei-Hua', lang: 'zh-TW', sample: true, at: '2026-11-14T11:02:00+08:00', status: 'answered',
      messages: [
        { from: 'user', text: '日月潭行程可以用韓元刷卡嗎？', at: '2026-11-14T11:02:00+08:00' },
        { from: 'bot', text: '可以。海外發行信用卡可選擇 TWD、KRW、USD、JPY 付款，付款前會顯示各幣別金額。', at: '2026-11-14T11:02:05+08:00' }
      ]
    }];
    return {
      version: 1,
      prefs: { lang: 'ko', currency: 'TWD' },
      products: products, bookings: bookings, payments: payments, chats: chats,
      settlement: { '2026-11': { confirmed: false, costs: {} }, '2026-12': { confirmed: false, costs: {} } },
      reconcile: { lastRun: null },
      staff: adminSeed().staff, backup: adminSeed().backup,
      seq: { booking: 11, pg: pg, chat: 2, staff: 5, backup: 4 }
    };
  }

  function maskPassport(p) { return p.length < 5 ? '****' : p.slice(0, 2) + '****' + p.slice(-3); }

  root.W_SEED = { build: build, adminSeed: adminSeed, PERMS: PERMS, RATES: RATES, conv: conv, maskPassport: maskPassport, addDays: addDays };
})(window);
