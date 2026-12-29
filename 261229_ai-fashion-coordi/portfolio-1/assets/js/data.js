/* 아침옷장 — 앱·관리자 공용 데이터와 규칙(한 벌의 기록에서 모든 숫자를 계산). 외부 요청 없음. */
(function (root) {
  'use strict';
  var KEY = 'w160341.v1';
  var TODAY = { y: 2026, m: 12, d: 29 };            // 데모의 오늘(화) 07:42, 서울 마포구
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];

  /* ---------- 날짜 ---------- */
  function dt(y, m, d) { return new Date(Date.UTC(y, m - 1, d)); }
  function iso(date) { return date.toISOString().slice(0, 10); }
  function parse(s) { var p = s.split('-').map(Number); return dt(p[0], p[1], p[2]); }
  function addDays(s, n) { var x = parse(s); x.setUTCDate(x.getUTCDate() + n); return iso(x); }
  function diffDays(a, b) { return Math.round((parse(b) - parse(a)) / 86400000); }
  /* 날짜 표기는 이 함수 하나: 'M월 D일 (요일)', 시각이 있으면 뒤에 'HH:MM' */
  function fmt(s, opt) {
    var x = parse(s.slice(0, 10)), t = s.length > 10 ? s.slice(11, 16) : '';
    var out = (x.getUTCMonth() + 1) + '월 ' + x.getUTCDate() + '일' + (opt && opt.noDow ? '' : ' (' + DOW[x.getUTCDay()] + ')');
    return t ? out + ' ' + t : out;
  }
  function md(s) { return fmt(s); }
  function mdw(s) { return fmt(s); }
  function dow(s) { return DOW[parse(s).getUTCDay()]; }
  var todayIso = iso(dt(TODAY.y, TODAY.m, TODAY.d));
  function won(n) { return n.toLocaleString('ko-KR') + '원'; }
  function pct(n, d) { return d ? (Math.round(n / d * 1000) / 10).toFixed(1) + '%' : '0.0%'; }
  function deg(n) { return (n < 0 ? '-' : '') + Math.abs(n) + '°'; }

  /* ---------- 조사(받침 판별) — 모든 동적 문구는 이 함수로 붙인다 ---------- */
  var JOSA = { '을': ['를', '을'], '를': ['를', '을'], '이': ['가', '이'], '가': ['가', '이'], '은': ['는', '은'], '는': ['는', '은'],
    '과': ['와', '과'], '와': ['와', '과'], '으로': ['로', '으로'], '로': ['로', '으로'], '이에요': ['예요', '이에요'], '예요': ['예요', '이에요'] };
  var DIGIT_JONG = { '0': 21, '1': 8, '2': 0, '3': 16, '4': 0, '5': 0, '6': 1, '7': 8, '8': 8, '9': 0 };   // 영·일·이·삼·사·오·육·칠·팔·구
  function jong(w) {   // 마지막 글자의 받침 번호(0 = 없음, 8 = ㄹ). 괄호·기호는 건너뜀
    w = String(w).replace(/[\s)\]』」'"’”·.,!?]+$/, '');
    var ch = w.charAt(w.length - 1), c = ch.charCodeAt(0) - 0xAC00;
    if (c >= 0 && c <= 11171) return c % 28;
    if (DIGIT_JONG[ch] !== undefined) return DIGIT_JONG[ch];
    if (/[lmnrLMNR]/.test(ch)) return /[lrLR]/.test(ch) ? 8 : 4;
    return 0;
  }
  /* josa('하루클로젯', '로') → '으로'. 옛 호출 josa(w, 받침없음형, 받침형)도 받는다 */
  function josa(w, a, b) {
    var pair = b ? [a, b] : JOSA[a]; if (!pair) return a;
    var j = jong(w);
    if (pair[0] === '로') return j && j !== 8 ? pair[1] : pair[0];
    return j ? pair[1] : pair[0];
  }
  function jw(w, a) { return w + josa(w, a); }

  /* ---------- 지정 어휘 ---------- */
  var VOCAB = {
    category: ['아우터', '상의', '하의', '원피스', '신발', '가방'],
    color: ['웜뉴트럴', '쿨뉴트럴', '라이트', '딥', '뮤트', '브라이트'],
    silhouette: ['오버', '레귤러', '슬림', '와이드', '스트레이트', 'A라인'],
    material: ['울', '니트', '면', '데님', '가죽', '합성'],
    thickness: ['얇음', '보통', '두꺼움', '아주 두꺼움'],
    mood: ['미니멀', '클래식', '캐주얼', '페미닌', '포멀'],
    gender: ['여성', '남성', '공용'],
    bg: ['완료', '수동 처리 필요']
  };
  var VOCAB_LABEL = { category: '분류', color: '색상', silhouette: '실루엣', material: '소재', thickness: '두께', mood: '무드' };
  var THICK_RANGE = { '얇음': '20° 이상', '보통': '10~19°', '두꺼움': '0~9°', '아주 두꺼움': '0° 미만' };
  var MALLS = [
    { id: 'moa', name: '모아몰', domain: 'moamall.example', ship: '무료배송' },
    { id: 'daily', name: '데일리웨어', domain: 'dailywear.example', ship: '배송비 3,000원' },
    { id: 'haru', name: '하루클로젯', domain: 'harucloset.example', ship: '배송비 2,500원' }
  ];
  /* 몰별 판매가: 대표 판매몰은 정가, 다른 몰은 몰 할인율(모아 1% · 데일리 3% · 하루 2%)을 100원 단위로 내림 */
  var MALL_OFF = { moa: 0.01, daily: 0.03, haru: 0.02 };
  function mallPrice(it, mallId) { return it.mall === mallId ? it.price : Math.floor(it.price * (1 - MALL_OFF[mallId]) / 100) * 100; }

  /* ---------- 가격 규칙 ---------- */
  var BASE = { '아우터': 89000, '상의': 29000, '하의': 39000, '원피스': 69000, '신발': 79000, '가방': 59000 };
  function price(it) {
    var p = BASE[it.category], m = it.material, c = it.category;
    if (m === '울') p += c === '아우터' ? 60000 : c === '하의' ? 20000 : 0;
    if (it.padding) p += 40000;
    if (m === '니트') p += 20000;
    if (it.shirt) p += 10000;
    if (m === '데님') p += 10000;
    if (m === '가죽') p += c === '신발' ? 20000 : c === '가방' ? 40000 : 0;
    if (it.long) p += 20000;
    return p;
  }

  /* 추천 대상 정의(한 곳): 배경 제거 완료 + 성별 모드에 맞는 태그(여성 모드 = 여성·공용, 남성 모드 = 남성·공용) */
  function recEligible(it, mode) { var g = mode === 'male' ? '남성' : '여성'; return it.bg === '완료' && (it.gender === g || it.gender === '공용'); }
  function recCount(catalog, mode) { return catalog.filter(function (x) { return recEligible(x, mode); }).length; }

  /* ---------- 카탈로그 ---------- */
  function I(id, name, file, category, color, silhouette, material, thickness, mood, gender, bg, mall, extra, reg) {
    var it = { id: id, name: name, img: 'assets/img/' + file + '.webp', category: category, color: color, silhouette: silhouette, material: material,
      thickness: thickness, mood: mood, gender: gender, bg: bg, mall: mall, reg: reg };
    for (var k in extra) it[k] = extra[k];
    it.price = price(it);
    return it;
  }
  var CATALOG = [
    I('i01', '카멜 울 롱코트', 'item-i01-camel-wool-coat', '아우터', '웜뉴트럴', '레귤러', '울', '아주 두꺼움', '클래식', '여성', '완료', 'moa', { long: true }, '2026-11-20'),
    I('i02', '블랙 숏패딩', 'item-i02-black-short-padding', '아우터', '딥', '오버', '합성', '아주 두꺼움', '캐주얼', '공용', '완료', 'daily', { padding: true }, '2026-11-20'),
    I('i03', '네이비 울 블레이저', 'item-i03-navy-wool-blazer', '아우터', '딥', '레귤러', '울', '보통', '포멀', '여성', '완료', 'moa', {}, '2026-11-21'),
    I('i04', '크림 케이블 니트', 'item-i04-cream-cable-knit', '상의', '라이트', '오버', '니트', '두꺼움', '캐주얼', '여성', '완료', 'daily', {}, '2026-11-21'),
    I('i05', '그레이 터틀넥 니트', 'item-i05-gray-turtleneck', '상의', '뮤트', '슬림', '니트', '두꺼움', '미니멀', '여성', '완료', 'moa', {}, '2026-11-23'),
    I('i06', '화이트 셔츠', 'item-i06-white-shirt', '상의', '쿨뉴트럴', '레귤러', '면', '얇음', '미니멀', '공용', '완료', 'daily', { shirt: true }, '2026-11-24'),
    I('i07', '라이트블루 셔츠', 'item-i07-lightblue-shirt', '상의', '라이트', '레귤러', '면', '얇음', '클래식', '여성', '완료', 'daily', { shirt: true }, '2026-11-24'),
    I('i08', '베이지 와이드 슬랙스', 'item-i08-beige-wide-slacks', '하의', '웜뉴트럴', '와이드', '울', '보통', '클래식', '여성', '완료', 'moa', {}, '2026-11-26'),
    I('i09', '블랙 스트레이트 슬랙스', 'item-i09-black-straight-slacks', '하의', '딥', '스트레이트', '합성', '보통', '포멀', '공용', '완료', 'daily', {}, '2026-11-26'),
    I('i10', '진청 스트레이트 데님', 'item-i10-dark-denim', '하의', '딥', '스트레이트', '데님', '보통', '캐주얼', '여성', '완료', 'haru', {}, '2026-11-28'),
    I('i11', '차콜 울 미디 스커트', 'item-i11-charcoal-midi-skirt', '하의', '뮤트', 'A라인', '울', '보통', '페미닌', '여성', '완료', 'moa', {}, '2026-12-01'),
    I('i12', '버건디 니트 원피스', 'item-i12-burgundy-knit-dress', '원피스', '딥', 'A라인', '니트', '두꺼움', '페미닌', '여성', '완료', 'haru', {}, '2026-12-03'),
    I('i13', '블랙 앵클부츠', 'item-i13-black-ankle-boots', '신발', '딥', '슬림', '가죽', '두꺼움', '클래식', '여성', '완료', 'moa', {}, '2026-12-05'),
    I('i14', '블랙 로퍼', 'item-i14-black-loafers', '신발', '딥', '레귤러', '가죽', '보통', '클래식', '공용', '완료', 'daily', {}, '2026-12-08'),
    I('i15', '아이보리 스니커즈', 'item-i15-ivory-sneakers', '신발', '라이트', '레귤러', '합성', '보통', '캐주얼', '공용', '완료', 'haru', {}, '2026-12-10'),
    I('i16', '브라운 가죽 토트백', 'item-i16-brown-leather-tote', '가방', '웜뉴트럴', '레귤러', '가죽', '보통', '클래식', '여성', '완료', 'moa', {}, '2026-12-12'),
    I('i17', '블랙 숄더백', 'item-i17-black-shoulder-bag', '가방', '딥', '슬림', '합성', '보통', '미니멀', '여성', '완료', 'haru', {}, '2026-12-15'),
    I('i18', '그레이 울 가디건', 'item-i18-gray-wool-cardigan', '상의', '뮤트', '레귤러', '니트', '두꺼움', '미니멀', '남성', '수동 처리 필요', 'daily', {}, '2026-12-17'),
    I('i19', '네이비 롱패딩', 'item-i19-navy-long-padding', '아우터', '딥', '오버', '합성', '아주 두꺼움', '캐주얼', '공용', '완료', 'haru', { padding: true, long: true }, '2026-12-20')
  ];
  var NEW_ITEM = I('i20', '브라운 롱부츠', 'item-i20-brown-long-boots', '신발', '웜뉴트럴', '슬림', '가죽', '두꺼움', '클래식', '여성', '수동 처리 필요', 'moa', { long: true }, todayIso);

  /* ---------- 오늘 코디(4벌: 처음 + 재생성 1~3) ---------- */
  var OUTFIT_SETS = [
    [['i01', 'i04', 'i08', 'i14'], ['i02', 'i05', 'i10', 'i15'], ['i19', 'i12', 'i13', 'i16']],
    [['i19', 'i05', 'i08', 'i15'], ['i01', 'i12', 'i13', 'i17'], ['i02', 'i04', 'i11', 'i13']],
    [['i01', 'i07', 'i10', 'i14'], ['i02', 'i12', 'i13', 'i16'], ['i19', 'i04', 'i09', 'i15']],
    [['i01', 'i05', 'i11', 'i13'], ['i19', 'i06', 'i10', 'i14'], ['i02', 'i12', 'i13', 'i17']]
  ];
  var OUTFIT_REASONS = [
    ['-5° 아침엔 울 롱코트, 카멜·크림 톤에 와이드 슬랙스로 볼륨을 줬어요.',
     '낮 최고 2°라 숏패딩에 터틀넥을 받치고, 진청 데님으로 색을 눌렀어요.',
     '찬 바람엔 롱패딩으로 다리까지 덮고, A라인 니트 원피스로 허리선을 살렸어요.'],
    ['롱패딩 안은 회색 터틀넥·베이지 슬랙스로 가을 뮤트의 낮은 채도에 맞췄어요.',
     '카멜 코트·버건디 원피스는 가을 뮤트 색이고, 앵클부츠로 발목 바람을 막아요.',
     '숏패딩엔 A라인 미디 스커트로 길이를 맞추고, 크림 니트로 얼굴을 밝혔어요.'],
    ['-5° 출근길엔 롱코트, 안에는 난방에 맞춘 얇은 라이트블루 셔츠를 입어요.',
     '숏패딩 아래로 니트 원피스를 드러내고, 토트백은 따뜻한 브라운으로 맞췄어요.',
     '롱패딩에 크림 니트로 보온을 챙기고, 블랙 슬랙스로 선을 곧게 정리했어요.'],
    ['회색 터틀넥·차콜 스커트를 같은 채도로 맞추고, 카멜 코트로 온도를 챙겼어요.',
     '롱패딩 안은 화이트 셔츠로 가볍게, 로퍼로 사무실에서도 편하게 걸어요.',
     '활동이 많은 날엔 숏패딩과 니트 원피스, 숄더백으로 두 손을 비웠어요.']
  ];
  var WEATHER_TODAY = { now: -5, low: -6, high: 2, sky: '맑음', rain: 10, place: '마포구', src: '기상청 단기예보' };

  /* '이 코디 입기' 기록: 12월 3일 이후 12일, 날짜 d → 처음 3안 중 (d mod 3)+1번 */
  var WEAR_DAYS = [3, 5, 8, 9, 11, 15, 16, 18, 22, 23, 26, 28];
  function wearHistory(state) {
    var out = {};
    WEAR_DAYS.forEach(function (d) { out[iso(dt(2026, 12, d))] = OUTFIT_SETS[0][d % 3]; });
    if (state && state.wear && state.wear.date === todayIso) out[todayIso] = state.wear.items;
    return out;
  }

  /* ---------- 캘린더(읽기 전용, 기기 캘린더 샘플) ---------- */
  var CAL_EVENTS = [
    { id: 'c1', date: '2026-12-30', time: '19:00', title: '팀 송년회' },
    { id: 'c2', date: '2026-12-31', time: '18:30', title: '가족 저녁' },
    { id: 'c3', date: '2027-01-02', time: '10:00', title: '필라테스' },
    { id: 'c4', date: '2027-01-06', time: '15:00', title: '치과' },
    { id: 'c5', date: '2027-01-09', time: '12:30', title: '대학 동기 결혼식', kw: '결혼식', purpose: '결혼식 하객' },
    { id: 'c6', date: '2027-01-12', time: '14:00', title: '2차 면접', kw: '면접', purpose: '면접' },
    { id: 'c7', date: '2027-01-16', time: '12:00', title: '상견례', kw: '상견례', purpose: '상견례' },
    { id: 'c8', date: '2027-01-20', time: '', title: '프로젝트 마감' },
    { id: 'c9', date: '2027-01-23', time: '11:30', title: '조카 돌잔치', kw: '돌잔치', purpose: '돌잔치' },
    { id: 'c10', date: '2027-01-28', time: '19:00', title: '친구 생일 저녁' }
  ];
  var KEYWORDS = ['결혼식', '웨딩', '면접', '상견례', '돌잔치', '졸업식'];
  function suggestions(ev) {   // D-14·D-3 제안 푸시, 08:00 발송
    if (!ev.kw) return null;
    var d14 = addDays(ev.date, -14), d3 = addDays(ev.date, -3);
    function st(d) { var g = diffDays(todayIso, d); return g < 0 ? '보냄' : g === 0 ? '오늘 08:00 발송 예정' : '예정'; }
    return { d14: d14, d3: d3, s14: st(d14), s3: st(d3) };
  }

  /* ---------- 날씨(샘플) ---------- */
  var FORECAST = { '2026-12-29': [-6, 2], '2026-12-30': [-4, 4], '2026-12-31': [-7, 0], '2027-01-01': [-8, -1], '2027-01-02': [-5, 3] };
  function weatherFor(s) {
    var g = diffDays(todayIso, s);
    if (FORECAST[s]) return { low: FORECAST[s][0], high: FORECAST[s][1], src: g <= 3 ? '기상청 단기예보' : '기상청 중기예보' };
    var n = diffDays('2027-01-01', s);           // 평년값(샘플): 1월 중순이 가장 추움
    var low = -6 - (n % 3), high = low + 7;
    return { low: low, high: high, src: g <= 10 ? '기상청 중기예보' : '평년 기온(기상청)' };
  }

  /* ---------- 이벤트 코디 ---------- */
  var PURPOSES = ['결혼식 하객', '면접', '상견례', '데이트', '모임·송년회', '돌잔치'];
  var MOODS = ['단정한', '깔끔한', '화사한', '편안한', '격식 있는'];
  var EVENT_POOLS = {
    '결혼식 하객': [['i03', 'i07', 'i11', 'i16'], ['i01', 'i12', 'i13', 'i17'], ['i03', 'i06', 'i09', 'i14']],
    '면접': [['i03', 'i06', 'i09', 'i14'], ['i01', 'i05', 'i09', 'i13'], ['i03', 'i07', 'i11', 'i14']],
    '상견례': [['i01', 'i12', 'i13', 'i16'], ['i03', 'i07', 'i08', 'i14'], ['i01', 'i05', 'i11', 'i13']],
    '데이트': [['i01', 'i04', 'i10', 'i15'], ['i19', 'i12', 'i13', 'i17'], ['i02', 'i05', 'i11', 'i13']],
    '모임·송년회': [['i02', 'i04', 'i10', 'i15'], ['i01', 'i05', 'i08', 'i14'], ['i19', 'i12', 'i13', 'i16']],
    '돌잔치': [['i01', 'i07', 'i08', 'i14'], ['i03', 'i04', 'i11', 'i13'], ['i01', 'i12', 'i13', 'i16']]
  };
  var MOOD_LINE = { '단정한': '선이 곧은 실루엣', '깔끔한': '색을 두 가지 안으로 줄인 조합', '화사한': '얼굴 가까이에 밝은 색', '편안한': '여유 있는 핏', '격식 있는': '포멀 무드 아이템' };
  var PURPOSE_NOTE = { '결혼식 하객': '흰색은 피하고 차분한 색 위주로', '면접': '셔츠·슬랙스 중심의 단정한 차림', '상견례': '단정하면서 부드러운 색으로', '데이트': '편한 핏에 포인트 한 가지', '모임·송년회': '실내외를 오가기 좋은 레이어드', '돌잔치': '밝고 움직이기 편한 차림' };
  var SHOE_LINE = { i13: '굽이 낮은 앵클부츠라 오래 서 있어도 편해요.', i14: '로퍼라 실내에서 신발을 벗을 일이 있어도 깔끔해요.', i15: '스니커즈라 이동이 많은 날에도 편해요.', i16: '토트백에 봉투·소지품이 넉넉히 들어가요.', i17: '작은 숄더백이라 두 손이 자유로워요.' };
  /* 분위기 맞춤: 실제 아이템 속성으로 점수를 매겨 1안을 고르고, 같은 속성으로 이유를 쓴다 */
  function moodFit(mood, its) {
    var light = its.filter(function (x) { return x.color === '라이트' || x.color === '브라이트'; });
    var colors = its.map(function (x) { return x.color; }).filter(function (c, i, a) { return a.indexOf(c) === i; });
    if (mood === '화사한') return light.length ? { score: light.length, line: jw(light[0].name, '로') + ' 얼굴 가까이에 밝은 색을 두었어요' } : null;
    if (mood === '단정한') { var st = its.filter(function (x) { return x.category !== '신발' && x.category !== '가방' && (x.silhouette === '스트레이트' || x.silhouette === '레귤러' || x.silhouette === '슬림'); }); return st.length >= 2 ? { score: st.length, line: st.slice(0, 2).map(function (x) { return x.name; }).join('·') + '의 곧은 선으로 단정하게 맞췄어요' } : null; }
    if (mood === '깔끔한') return colors.length <= 3 ? { score: 4 - colors.length, line: '색을 ' + colors.join('·') + ' ' + colors.length + '가지 톤으로 줄였어요' } : null;
    if (mood === '편안한') { var ez = its.filter(function (x) { return x.silhouette === '오버' || x.silhouette === '와이드' || x.id === 'i15'; }); ez = ez.slice(-2); return ez.length ? { score: ez.length, line: ez.map(function (x) { return x.name; }).join('·') + josa(ez[ez.length - 1].name, '로') + ' 몸에 여유를 두었어요' } : null; }
    var fm = its.filter(function (x) { return x.mood === '포멀' || x.mood === '클래식'; });
    return fm.length >= 2 ? { score: fm.length, line: '포멀·클래식 아이템 ' + fm.length + '가지로 격식을 갖췄어요' } : null;
  }
  function eventOutfits(purpose, mood, date) {
    var pool = EVENT_POOLS[purpose] || EVENT_POOLS['모임·송년회'];
    var ranked = pool.map(function (ids, i) { var f = moodFit(mood, ids.map(byId)); return { ids: ids, i: i, f: f }; });
    ranked.sort(function (a, b) { return ((b.f ? b.f.score : 0) - (a.f ? a.f.score : 0)) || a.i - b.i; });
    var w = weatherFor(date);
    return ranked.map(function (r, i) {
      var items = r.ids, outer = byId(items[0]);
      var warm = outer.thickness === '아주 두꺼움'
        ? jw(outer.name, '로') + ' ' + deg(w.low) + ' 아침을 막고'
        : '실내 행사라 ' + jw(outer.name, '을') + ' 겉옷으로 두고(이동할 땐 코트를 더하세요)';
      var b = byId(items[1]), c = byId(items[2]), sh = byId(items[3]), reason;
      if (i === 0) reason = warm + ', ' + (r.f ? r.f.line : '색과 선을 차분하게 정리했어요') + '.';
      else if (i === 1) reason = jw(b.name, '과') + ' ' + jw(c.name, '을') + ' ' + (b.color === c.color ? '같은 톤' : '가까운 톤') + '으로 맞춰 사진에서 차분해 보이고, ' + jw(sh.name, '로') + ' ' + (sh.category === '가방' ? '소지품까지 정리했어요.' : '마무리했어요.');
      else { var lo = items.map(byId).filter(function (x) { return x.category === '하의' || x.category === '원피스'; })[0] || b; reason = jw(lo.name, '이') + ' ' + ({ '스트레이트': '다리 선을 곧게 이어 주고', 'A라인': '허리선을 잡아 주고', '와이드': '아래에 볼륨을 더해 주고', '슬림': '선을 가늘게 정리해 주고' }[lo.silhouette] || '몸의 선을 정리해 주고') + ', ' + SHOE_LINE[items[3]]; }
      return { items: items, reason: reason };
    });
  }

  /* ---------- 진단 규칙 ---------- */
  var QUIZ = [
    { q: '평소 가장 자주 입는 스타일은 무엇인가요?', a: ['미니멀', '클래식', '캐주얼', '페미닌'] },
    { q: '어떤 핏을 가장 편하게 느끼나요?', a: ['허리가 들어간 핏', '위아래 일자 핏', '여유 있는 오버핏'] },
    { q: '옷으로 가리고 싶은 부위가 있나요?', a: ['어깨·팔뚝', '배·허리', '허벅지·엉덩이', '옆구리·등', '특별히 없음'] },
    { q: '주로 어떤 상황에서 옷을 고르나요?', a: ['출근', '학교·공부', '주말 외출', '모임·약속'] },
    { q: '손이 자주 가는 색 계열은 무엇인가요?', a: ['베이지·브라운', '블랙·그레이', '네이비·블루', '파스텔'] }
  ];
  var BODY = { V: '역삼각(V)', O: '둥근(O)', A: '삼각(A)', D: '다이아몬드', X: '모래시계(X)', H: '직사각형(H)', I: '가는 직선형(I)' };
  var BODY_ORDER = ['X', 'A', 'V', 'H', 'O', 'D', 'I'];
  function bodyType(quiz) {
    var q3 = QUIZ[2].a[quiz[2]], q2 = QUIZ[1].a[quiz[1]];
    if (q3 === '어깨·팔뚝') return 'V';
    if (q3 === '배·허리') return 'O';
    if (q3 === '허벅지·엉덩이') return 'A';
    if (q3 === '옆구리·등') return 'D';
    if (q2 === '허리가 들어간 핏') return 'X';
    if (q2 === '여유 있는 오버핏') return 'I';
    return 'H';
  }
  var SEASONS = ['봄 라이트', '봄 웜', '봄 브라이트', '여름 라이트', '여름 쿨', '여름 뮤트', '가을 뮤트', '가을 웜', '가을 딥', '겨울 딥', '겨울 쿨', '겨울 브라이트'];
  /* 파생 지표(피부 언더톤·명도·채도) → 계절 */
  function season(der) {
    var fam = der.undertone === 'warm' ? (der.value >= 60 ? '봄' : '가을') : (der.value >= 60 ? '여름' : '겨울');
    var sub;
    if (fam === '봄') sub = der.chroma >= 55 ? '브라이트' : der.value >= 70 ? '라이트' : '웜';
    else if (fam === '가을') sub = der.chroma < 40 ? '뮤트' : der.value < 45 ? '딥' : '웜';
    else if (fam === '여름') sub = der.chroma < 40 ? '뮤트' : der.value >= 70 ? '라이트' : '쿨';
    else sub = der.chroma >= 55 ? '브라이트' : der.value < 45 ? '딥' : '쿨';
    return fam + ' ' + sub;
  }
  var SAMPLE_DERIVED = { undertone: 'warm', value: 52, chroma: 34 };   // 샘플 셀피 분석값(파생 지표)
  var PALETTE = {
    '가을 뮤트': {
      sub: '차분하고 낮은 채도의 따뜻한 색', best: [['#A47E5B', '카멜'], ['#8C8A62', '올리브'], ['#B08A88', '더스티 로즈'], ['#6F6157', '토프'], ['#C9B08C', '샌드 베이지']],
      worst: [['#FF3D8B', '네온 핑크'], ['#1F4BFF', '코발트'], ['#F8F9FF', '푸른 흰색']],
      traits: ['피부 언더톤이 따뜻하고 명도는 중간, 채도는 낮게 나왔어요.', '회색이 살짝 섞인 흙빛 색이 얼굴을 고르게 보이게 해요.', '쨍한 원색과 차가운 흰색은 얼굴빛을 떠 보이게 할 수 있어요.']
    }
  };
  var COLOR_FIT = {   // 계절 계열 × 색상 어휘 적합도
    '봄': { '웜뉴트럴': 0.8, '쿨뉴트럴': 0.3, '라이트': 1, '딥': 0.3, '뮤트': 0.4, '브라이트': 0.9 },
    '여름': { '웜뉴트럴': 0.3, '쿨뉴트럴': 0.9, '라이트': 1, '딥': 0.4, '뮤트': 0.8, '브라이트': 0.4 },
    '가을': { '웜뉴트럴': 1, '쿨뉴트럴': 0.3, '라이트': 0.5, '딥': 0.8, '뮤트': 1, '브라이트': 0.2 },
    '겨울': { '웜뉴트럴': 0.3, '쿨뉴트럴': 1, '라이트': 0.4, '딥': 1, '뮤트': 0.3, '브라이트': 0.9 }
  };
  var BODY_NOTE = {
    X: { line: '어깨와 엉덩이 폭이 비슷하고 허리가 잘록해요', rec: ['i05', 'i11', 'i12'], recWhy: ['슬림 상의로 허리선', 'A라인으로 곡선 살림', '원피스로 곡선 강조'], avoid: ['i02', 'i04'], avoidWhy: ['오버 아우터는 짧게', '오버 니트는 앞만 넣기'] },
    A: { line: '어깨보다 엉덩이·허벅지 쪽이 넓어요', rec: ['i04', 'i08', 'i11'], recWhy: ['오버 상의로 위 볼륨', '와이드로 선 정리', 'A라인으로 허벅지 커버'], avoid: ['i05', 'i10'], avoidWhy: ['슬림 상의는 겉옷과', '데님은 발목 길이로'] },
    V: { line: '엉덩이보다 어깨 쪽이 넓어요', rec: ['i08', 'i11', 'i12'], recWhy: ['와이드로 아래 볼륨', 'A라인으로 균형', '원피스로 아래 볼륨'], avoid: ['i02', 'i05'], avoidWhy: ['오버 아우터는 피하기', '슬림 상의는 겉옷과'] },
    H: { line: '어깨·허리·엉덩이 폭이 비슷한 일자형이에요', rec: ['i08', 'i11', 'i12'], recWhy: ['와이드로 아래 볼륨', 'A라인으로 허리선', '원피스로 곡선 만들기'], avoid: ['i05', 'i09'], avoidWhy: ['슬림 상의는 겉옷과', '스트레이트는 짧은 상의와'] },
    O: { line: '허리·배 쪽이 가장 넓은 편이에요', rec: ['i06', 'i08', 'i12'], recWhy: ['셔츠로 세로 선', '와이드로 선 정리', '원피스로 선 정리'], avoid: ['i05', 'i11'], avoidWhy: ['슬림 상의는 겉옷과', 'A라인은 허리 위로'] },
    D: { line: '허리 쪽이 넓고 팔다리가 가는 편이에요', rec: ['i07', 'i09', 'i12'], recWhy: ['셔츠로 일자 선', '스트레이트로 균형', '원피스로 선 정리'], avoid: ['i05', 'i10'], avoidWhy: ['슬림 상의는 겉옷과', '데님은 진한 색으로'] },
    I: { line: '전체적으로 가늘고 곧은 선이에요', rec: ['i04', 'i08', 'i11'], recWhy: ['오버 니트로 볼륨', '와이드로 아래 볼륨', 'A라인으로 곡선'], avoid: ['i05', 'i09'], avoidWhy: ['슬림 상의는 레이어드', '스트레이트는 크롭으로'] }
  };
  var BODY_KW = { X: '허리선 살리기', A: '위쪽에 볼륨', V: '아래에 볼륨', H: '허리선 만들기', O: '세로 선 만들기', D: '일자 선 정리', I: '볼륨 더하기' };
  function styleDirection(quiz, body) {
    var mood = QUIZ[0].a[quiz[0]];
    return { keywords: [mood, BODY_KW[body] || '균형 맞추기', '차분한 뉴트럴'], basics: ['i01', 'i08', 'i11', 'i14'] };
  }

  /* ---------- 룰 테이블(체형 7 × 실루엣) ---------- */
  var RULE_COLS = [
    { key: 'top-오버', group: '상의', sil: '오버' }, { key: 'top-레귤러', group: '상의', sil: '레귤러' }, { key: 'top-슬림', group: '상의', sil: '슬림' },
    { key: 'bot-와이드', group: '하의', sil: '와이드' }, { key: 'bot-스트레이트', group: '하의', sil: '스트레이트' }, { key: 'bot-슬림', group: '하의', sil: '슬림' }, { key: 'bot-A라인', group: '하의', sil: 'A라인' },
    { key: 'one-A라인', group: '원피스', sil: 'A라인' }, { key: 'one-슬림', group: '원피스', sil: '슬림' }
  ];
  var RULE_DEFAULT = {   // 2 추천 · 1 허용 · 0 피함
    X: [0, 2, 2, 2, 1, 2, 2, 2, 2], A: [2, 2, 1, 2, 2, 0, 2, 2, 0], V: [0, 2, 1, 2, 1, 1, 2, 2, 1], H: [1, 2, 1, 2, 2, 0, 2, 2, 0],
    O: [1, 2, 0, 2, 2, 0, 1, 2, 0], D: [1, 2, 0, 2, 2, 1, 1, 2, 0], I: [2, 2, 1, 2, 2, 1, 2, 2, 1]
  };
  var PARAMS_DEFAULT = { wWeather: 0.40, wDiag: 0.35, wTaste: 0.25, tCold: 0, tCool: 10, tMild: 20, regenLimit: 3 };
  var MATCH = ['피함', '허용', '추천'];
  var MATCH_SYM = ['○', '◐', '●'];
  function colKey(it) {
    if (it.category === '상의') return 'top-' + it.silhouette;
    if (it.category === '하의') return 'bot-' + it.silhouette;
    if (it.category === '원피스') return 'one-' + it.silhouette;
    return null;
  }

  /* ---------- 코디 점수(프리뷰) ---------- */
  var TH_IDX = { '얇음': 0, '보통': 1, '두꺼움': 2, '아주 두꺼움': 3 };
  function tempBand(t, p) { return t < p.tCold ? 3 : t < p.tCool ? 2 : t < p.tMild ? 1 : 0; }
  function scoreOutfit(ids, cond, rules, params, catalog) {
    var items = ids.map(function (id) { return byId(id, catalog); });
    var band = tempBand(cond.temp, params);
    // 날씨: 겹쳐 입은 두께 합(아우터 1.5, 옷 1, 신발 0.5, 가방 0)이 기온 구간의 필요량에 얼마나 가까운가
    var need = [3, 5, 7, 9][band];
    var warmSum = items.reduce(function (s, i) { var f = i.category === '아우터' ? 1.5 : i.category === '신발' ? 0.5 : i.category === '가방' ? 0 : 1; return s + f * TH_IDX[i.thickness]; }, 0);
    var w = Math.max(0, 1 - Math.abs(warmSum - need) / need);
    var fam = cond.season.split(' ')[0];
    var color = items.reduce(function (s, i) { return s + COLOR_FIT[fam][i.color]; }, 0) / items.length;
    var row = rules[cond.body], avoided = [], bodyS = 0, n = 0;
    items.forEach(function (i) {
      var k = colKey(i); if (!k) return;
      var v = row[RULE_COLS.map(function (c) { return c.key; }).indexOf(k)];
      if (v === undefined) return;
      if (v === 0) avoided.push(i.name);
      bodyS += v === 2 ? 1 : 0.6; n++;
    });
    var diag = 0.6 * color + 0.4 * (n ? bodyS / n : 0.6);
    var t = cond.taste;
    var feat = {
      color: Math.min(1, new Set(items.map(function (i) { return i.color; })).size / 4),
      fit: items.filter(function (i) { return i.silhouette === '오버' || i.silhouette === '와이드' || i.silhouette === 'A라인'; }).length / items.length * 1.6,
      formal: items.filter(function (i) { return i.mood === '포멀' || i.mood === '클래식'; }).length / items.length,
      warm: items.reduce(function (s, i) { return s + TH_IDX[i.thickness]; }, 0) / items.length / 3
    };
    feat.fit = Math.min(1, feat.fit);
    var taste = 1 - (Math.abs(t.color - feat.color) + Math.abs(t.fit - feat.fit) + Math.abs(t.formal - feat.formal) + Math.abs(t.warm - feat.warm)) / 4;
    var total = params.wWeather * w + params.wDiag * diag + params.wTaste * taste;
    return { ids: ids, weather: w, diag: diag, taste: taste, total: total, avoided: avoided, pass: avoided.length === 0 };
  }
  function previewPool() {
    var pool = [], seen = {};
    OUTFIT_SETS.forEach(function (s) { s.forEach(function (o) { var k = o.join(); if (!seen[k]) { seen[k] = 1; pool.push(o); } }); });
    Object.keys(EVENT_POOLS).forEach(function (p) { EVENT_POOLS[p].forEach(function (o) { var k = o.join(); if (!seen[k]) { seen[k] = 1; pool.push(o); } }); });
    return pool;
  }
  function preview(cond, rules, params, catalog) {
    var all = previewPool().filter(function (ids) {
      return ids.every(function (id) { var it = byId(id, catalog); return it && recEligible(it, 'female'); });
    }).map(function (ids) { return scoreOutfit(ids, cond, rules, params, catalog); });
    var passed = all.filter(function (r) { return r.pass; }).sort(function (a, b) { return b.total - a.total || a.ids.join().localeCompare(b.ids.join()); });
    return { top: passed.slice(0, 3), passed: passed.length, filtered: all.length - passed.length, total: all.length };
  }

  /* ---------- 취향 벡터 ---------- */
  var TASTE_AXES = [['color', '색 대비'], ['fit', '핏 여유'], ['formal', '격식'], ['warm', '보온']];
  var TASTE_START = { color: 0.40, fit: 0.55, formal: 0.50, warm: 0.60 };
  var TAGS = {
    like: [['combo', '색 조합', 'color', 0.1], ['fit', '핏', 'fit', 0.1], ['weather', '날씨에 맞음', 'warm', 0.1], ['comfort', '편함', 'fit', 0.1]],
    dislike: [['color', '색이 안 맞음', 'color', -0.1], ['fit', '핏이 안 맞음', 'fit', -0.1], ['weather', '날씨에 안 맞음', 'warm', 0.1], ['style', '내 스타일 아님', 'formal', -0.1]]
  };

  /* ---------- 렌탈 문의 12건 ---------- */
  var RENTALS = [
    ['RQ-1201', '2026-12-10', '김하은', 'i03', '2026-12-20', '카카오톡', '010-****-2184', '회사 송년회에 입을 블레이저가 필요해요. 55 사이즈 있나요?', '안내 완료'],
    ['RQ-1202', '2026-12-12', '박지민', 'i01', '2026-12-23', '전화', '010-****-7712', '2박 3일 여행 동안만 빌리고 싶어요.', '안내 완료'],
    ['RQ-1203', '2026-12-14', '윤서아', 'i12', '2026-12-24', '카카오톡', '010-****-5038', '크리스마스 이브 저녁 약속용이에요. 기장이 무릎 아래인지 궁금해요.', '안내 완료'],
    ['RQ-1204', '2026-12-15', '이수빈', 'i16', '2026-12-31', '전화', '010-****-3391', '연말 모임에 들 가방을 찾고 있어요.', '안내 완료'],
    ['RQ-1205', '2026-12-17', '정다인', 'i03', '2027-01-05', '카카오톡', '010-****-0927', '면접용으로 하루 빌릴 수 있을까요?', '안내 완료'],
    ['RQ-1206', '2026-12-18', '최유나', 'i11', '2026-12-27', '전화', '010-****-4650', '일정이 바뀌어서 취소하려고 해요.', '취소'],
    ['RQ-1207', '2026-12-20', '한지우', 'i01', '2027-01-03', '카카오톡', '010-****-8143', '키 160인데 코트 기장이 너무 길지 않을지 알려 주세요.', '안내 중'],
    ['RQ-1208', '2026-12-22', '오서연', 'i12', '2027-01-09', '카카오톡', '010-****-2296', '결혼식 하객으로 입으려고 해요.', '안내 중'],
    ['RQ-1209', '2026-12-23', '강민서', 'i03', '2027-01-12', '전화', '010-****-6071', '면접 전날 받을 수 있으면 좋겠어요.', '안내 중'],
    ['RQ-1210', '2026-12-25', '서예린', 'i16', '2027-01-10', '카카오톡', '010-****-1538', '돌잔치 참석용 가방이에요.', '접수'],
    ['RQ-1211', '2026-12-27', '윤서아', 'i01', '2027-01-09', '카카오톡', '010-****-5038', '대학 동기 결혼식에 입을 코트예요. 1월 8일 저녁에 받을 수 있을까요?', '접수'],
    ['RQ-1212', '2026-12-28', '장하린', 'i12', '2027-01-16', '전화', '010-****-9402', '상견례 자리에 입을 원피스를 찾고 있어요.', '접수']
  ].map(function (r) { return { id: r[0], at: r[1], name: r[2], item: r[3], want: r[4], method: r[5], phone: r[6], note: r[7], status: r[8], memo: '' }; });
  var RENTAL_STATUS = ['접수', '안내 중', '안내 완료', '취소'];

  /* ---------- 저장 이벤트 코디 3건 ---------- */
  var SAVED = [
    { id: 'e1', date: '2027-01-09', title: '대학 동기 결혼식', place: '강남구 논현동', purpose: '결혼식 하객', mood: '단정한', savedAt: '2026-12-26' },
    { id: 'e2', date: '2027-01-12', title: '2차 면접', place: '종로구 청진동', purpose: '면접', mood: '깔끔한', savedAt: '2026-12-27' },
    { id: 'e3', date: '2026-12-30', title: '팀 송년회', place: '마포구 서교동', purpose: '모임·송년회', mood: '편안한', savedAt: '2026-12-28' },
    { id: 'p5', date: '2026-12-24', title: '크리스마스 이브 저녁', place: '용산구 한남동', purpose: '데이트', mood: '화사한', savedAt: '2026-12-20' },
    { id: 'p4', date: '2026-12-19', title: '회사 송년 워크숍', place: '마포구 상암동', purpose: '모임·송년회', mood: '편안한', savedAt: '2026-12-15' },
    { id: 'p3', date: '2026-12-13', title: '사촌 조카 돌잔치', place: '송파구 잠실동', purpose: '돌잔치', mood: '단정한', savedAt: '2026-12-08' },
    { id: 'p2', date: '2026-12-10', title: '1차 면접', place: '종로구 청진동', purpose: '면접', mood: '깔끔한', savedAt: '2026-12-06' },
    { id: 'p1', date: '2026-12-06', title: '고등학교 동창 결혼식', place: '서초구 반포동', purpose: '결혼식 하객', mood: '화사한', savedAt: '2026-12-04' }
  ];

  /* ---------- 알림함 11건(12/21~12/29) ---------- */
  var INBOX = [
    { id: 'n1', date: '2026-12-29', time: '07:00', kind: 'morning', title: '오늘 아침 코디', body: '발송 실패 → 07:01 재시도 실패 → 앱을 열 때 홈 배너로 안내했어요', state: '배너로 안내', unread: true },
    { id: 'n2', date: '2026-12-28', time: '07:00', kind: 'morning', title: '오늘 아침 코디', body: '-3° / 5° · 롱코트와 와이드 슬랙스 코디가 도착했어요', state: '열어 봄' },
    { id: 'n3', date: '2026-12-27', time: '07:00', kind: 'morning', title: '오늘 아침 코디', body: '-1° / 6° · 숏패딩과 데님 코디가 도착했어요', state: '열어 봄' },
    { id: 'n4', date: '2026-12-26', time: '08:00', kind: 'event', title: '대학 동기 결혼식 D-14', body: '1월 9일 (토) 결혼식 하객 코디를 미리 골라 볼까요?', state: '열어 봄' },
    { id: 'n5', date: '2026-12-26', time: '07:00', kind: 'morning', title: '오늘 아침 코디', body: '-4° / 3° · 롱패딩과 니트 원피스 코디가 도착했어요', state: '열어 봄' },
    { id: 'n6', date: '2026-12-25', time: '07:00', kind: 'morning', title: '오늘 아침 코디', body: '0° / 7° · 블레이저와 슬랙스 코디가 도착했어요', state: '안 봄', unread: true },
    { id: 'n7', date: '2026-12-24', time: '07:00', kind: 'morning', title: '오늘 아침 코디', body: '-2° / 4° · 카멜 코트와 크림 니트 코디가 도착했어요', state: '열어 봄' },
    { id: 'n8', date: '2026-12-23', time: '07:00', kind: 'morning', title: '오늘 아침 코디', body: '-5° / 1° · 롱패딩과 터틀넥 코디가 도착했어요', state: '열어 봄' },
    { id: 'n9', date: '2026-12-22', time: '15:20', kind: 'rental', title: '렌탈 문의 안내 완료', body: 'RQ-1203 버건디 니트 원피스 문의에 운영자가 안내했어요', state: '열어 봄' },
    { id: 'n11', date: '2026-12-22', time: '07:00', kind: 'morning', title: '오늘 아침 코디', body: '-7° / -1° · 카멜 코트와 터틀넥 코디가 도착했어요', state: '열어 봄' },
    { id: 'n10', date: '2026-12-21', time: '07:00', kind: 'morning', title: '오늘 아침 코디', body: '-6° / 0° · 숏패딩과 터틀넥 코디가 도착했어요', state: '열어 봄' }
  ];

  /* ---------- 사용자 1,240명 이벤트 기록 한 벌 → 지표·파기 로그·아이템별 이동 ----------
     고정 시드 난수로 사용자마다 가입 시각·진단 완료·푸시 수신·매일의 방문/열람/반응/이동/탈퇴를 한 번 만들고,
     대시보드(7일·30일)·파기 로그·카탈로그 이동 수는 모두 이 기록을 센다. 윤서아(u-0731)도 이 기록 안의 한 명이다. */
  var N_USERS = 1240, START = '2026-11-30', LAST = 29, NOW_MIN = 7 * 60 + 42;   // 일차 0 = 11/30, 29 = 12/29 07:42
  var YUN = 731, YUN_UID = 'u-0731';
  var YUN_OPEN = { 21: 1, 22: 1, 23: 1, 24: 1, 25: 0, 26: 1, 27: 1, 28: 1 };   // 알림함과 같은 열람 기록
  var FB_HIST = [   // 윤서아가 남긴 코디 반응(취향 벡터 반영 기록)
    { at: '2026-12-09 07:52', type: 'like', tags: ['weather'] },
    { at: '2026-12-16 08:05', type: 'dislike', tags: ['color'] },
    { at: '2026-12-23 07:48', type: 'like', tags: ['combo', 'fit'] }
  ];
  var HOUR_W = [2, 1, 0.6, 0.3, 0.3, 0.8, 3, 8, 9, 6, 4, 4, 7, 6, 4, 4, 4, 5, 6, 7, 8, 9, 8, 5];
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pick(r, w) { var t = 0, i; for (i = 0; i < w.length; i++) t += w[i]; var x = r() * t; for (i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return i; } return w.length - 1; }
  function hms(sec) { return pad(Math.floor(sec / 3600)) + ':' + pad(Math.floor(sec / 60) % 60) + ':' + pad(sec % 60); }
  var _rec = null;
  function baseRecords() {
    if (_rec) return _rec;
    var r = rng(160348), shown = [];
    OUTFIT_SETS.forEach(function (set) { set.forEach(function (o) { shown.push(o); }); });
    Object.keys(EVENT_POOLS).forEach(function (k) { EVENT_POOLS[k].forEach(function (o) { shown.push(o); }); });
    var dayW = []; for (var d = 0; d <= LAST; d++) dayW.push(1 + d / 30 + ([5, 6].indexOf(parse(addDays(START, d)).getUTCDay() % 7) >= 0 ? 0.35 : 0) + (d === LAST ? -0.6 : 0));
    var days = []; for (d = 0; d <= LAST; d++) days.push({ signups: 0, done: 0, sent: 0, opened: 0, fail: 0, retryOk: 0, banner: 0, onTime: 0, expo: 0, fb: 0, conv: 0 });
    var users = [], expoByItem = {}, convByItem = {}, erasure = [];
    for (var u = 1; u <= N_USERS; u++) {
      var s, sec;
      do { s = pick(r, dayW); sec = pick(r, HOUR_W) * 3600 + Math.floor(r() * 3600); } while (s === LAST && sec > NOW_MIN * 60 - 300);
      var done = r() < 0.74, push = done && r() < 0.91, prop = 0.55 + r() * 0.9;
      var wd = r() < 0.0075 && s < LAST - 1 ? s + 1 + Math.floor(r() * (LAST - 1 - s)) : -1;   // 탈퇴는 어제까지
      if (u === YUN) { s = 3; sec = 9 * 3600 + 10 * 60 + 41; done = true; push = true; prop = 1.2; wd = -1; }
      var uid = 'u-' + String(u).padStart(4, '0'), user = { u: u, s: s, act: {} };
      days[s].signups++;
      if (done) {
        days[s].done++;
        var ds = u === YUN ? 9 * 3600 + 14 * 60 + 7 : sec + 90 + Math.floor(r() * 300);
        erasure.push({ id: 'S' + u, kind: '셀피 원본', target: uid, items: '셀피 원본 이미지 1장', date: addDays(START, s), time: hms(ds), result: '파기 완료', by: '시스템(분석 직후)' });
      }
      for (d = s + 1; d <= LAST; d++) {
        if (wd >= 0 && d >= wd) break;
        var k = d - s, today = d === LAST;
        var pAct = Math.min(0.95, (0.26 + 0.34 * Math.exp(-(k - 1) / 6)) * prop) * (today ? 0.45 : 1);
        var act = r() < pAct, opened = false;
        if (push) {
          days[d].sent++;
          var yunToday = u === YUN && today, fail = yunToday || r() < 0.0055;   // 윤서아의 오늘 07:00 알림: 실패 → 07:01 재시도 실패 → 홈 배너
          if (fail) { days[d].fail++; if (!yunToday && r() < 0.66) days[d].retryOk++; else days[d].banner++; }
          if (r() < 0.993) days[d].onTime++;
          opened = act ? r() < 0.8 : r() < 0.04;
        }
        if (u === YUN) {
          if (d === LAST) { act = false; opened = false; }
          else if (YUN_OPEN[d] !== undefined) { opened = !!YUN_OPEN[d]; act = opened; }
          if (FB_HIST.some(function (f) { return diffDays(START, f.at.slice(0, 10)) === d; })) { act = true; opened = true; }
        }
        if (opened) { days[d].opened++; act = true; }
        if (act) user.act[k] = 1;
        if (act && done) {
          days[d].expo++;
          var fbNow = u === YUN ? FB_HIST.some(function (f) { return diffDays(START, f.at.slice(0, 10)) === d; }) : r() < 0.21;
          if (fbNow) days[d].fb++;
          for (var o = 0; o < 3; o++) {
            var outfit = shown[Math.floor(r() * shown.length)];
            for (var q = 0; q < 4; q++) {
              var id = outfit[q]; expoByItem[id] = (expoByItem[id] || 0) + 1;
              if (u !== YUN && r() < 0.0085) { days[d].conv++; convByItem[id] = (convByItem[id] || 0) + 1; }
            }
          }
        }
      }
      if (wd >= 0) {
        var wsec = pick(r, HOUR_W) * 3600 + Math.floor(r() * 3600);
        erasure.push({ id: 'W' + u, kind: '탈퇴', target: uid, items: '진단 지표 · 피드백 · 문의 연락처', date: addDays(START, wd), time: hms(wsec), result: '파기 완료', by: '시스템(탈퇴 처리)' });
        user.wd = wd;
      }
      users.push(user);
    }
    erasure.sort(function (a, b) { return (b.date + b.time).localeCompare(a.date + a.time); });
    _rec = { days: days, users: users, expoByItem: expoByItem, convByItem: convByItem, erasure: erasure };
    return _rec;
  }
  /* 리텐션: 기간 안에 'Dn 날'이 오는 가입자 중 그날 앱을 연 비율 — 기간마다 따로 센다 */
  function retention(span) {
    var b = baseRecords(), from = LAST - span + 1, out = {};
    [1, 7, 30].forEach(function (kk) {
      var n = 0, a = 0;
      b.users.forEach(function (us) { var d = us.s + kk; if (d >= from && d <= LAST && !(us.wd >= 0 && d >= us.wd)) { n++; if (us.act[kk]) a++; } });
      out[kk] = [a, n];
    });
    return out;
  }
  function metrics(state, span) {
    var b = baseRecords(), from = LAST - span + 1, pfrom = from - span;
    function sum(a, z, key) { var t = 0; for (var d = Math.max(0, a); d <= z; d++) t += b.days[d][key]; return t; }
    var demo = state.demo || {};
    function block(a, z, isCur) {
      var add = function (k) { return isCur ? (demo[k] || 0) : 0; };
      var sent = sum(a, z, 'sent') + add('pushSent');
      var fail = sum(a, z, 'fail') + add('pushFail'), banner = sum(a, z, 'banner') + add('pushBanner');
      return {
        signups: sum(a, z, 'signups'), done: sum(a, z, 'done') + add('onboard'), sent: sent, opened: sum(a, z, 'opened') + add('pushOpen'),
        fail: fail, banner: banner, onTime: sum(a, z, 'onTime') + add('pushOnTime'), expo: sum(a, z, 'expo') + add('expo'),
        fb: sum(a, z, 'fb') + add('feedback'), conv: sum(a, z, 'conv') + add('clickout')
      };
    }
    var c = block(from, LAST, true), p = block(pfrom, from - 1, false);
    c.signupsWithDemo = c.signups + (demo.onboard || 0);
    return { cur: c, prev: p, ret: retention(span), span: span };
  }
  function clicksFor(itemId, state) {
    var b = baseRecords(); var n = b.convByItem[itemId] || 0;
    var demo = (state && state.demo && state.demo.clickByItem) || {};
    return n + (demo[itemId] || 0);
  }
  function exposuresFor(itemId) { return baseRecords().expoByItem[itemId] || 0; }

  /* 파기 로그: 진단 완료(셀피 분석 직후) + 탈퇴 — 위 기록에서 그대로 */
  function erasureBase() { return baseRecords().erasure.slice(); }
  function pad(n) { return String(n).padStart(2, '0'); }

  /* 반응 기록 → 취향 벡터(태그 하나에 ±0.1)와 반영 기록 */
  function applyTags(taste, type, tags) {
    var labels = [], deltas = [];
    tags.forEach(function (tg) {
      var t = TAGS[type].filter(function (x) { return x[0] === tg; })[0], ax = t[2];
      taste[ax] = Math.round(Math.max(0, Math.min(1, taste[ax] + t[3])) * 100) / 100;
      labels.push(t[1]);
      deltas.push(TASTE_AXES.filter(function (a) { return a[0] === ax; })[0][1] + ' ' + (t[3] > 0 ? '+' : '−') + '0.1');
    });
    return { labels: labels, deltas: deltas };
  }
  function tasteFrom(hist) {
    var taste = JSON.parse(JSON.stringify(TASTE_START)), log = [];
    hist.forEach(function (f) { var r = applyTags(taste, f.type, f.tags); log.push({ at: f.at, what: (f.type === 'like' ? '좋아요' : '별로예요') + ' · ' + r.labels.join(', '), delta: r.deltas.join(' · ') }); });
    return { taste: taste, log: log };
  }

  /* ---------- 저장소 ---------- */
  function initial() {
    return {
      v: 1,
      session: { in: true, name: '윤서아', provider: 'kakao', joined: '2026-12-03', uid: YUN_UID },
      profile: { consentAt: '2026-12-03 09:12', quiz: [0, 1, 4, 0, 0], derived: SAMPLE_DERIVED, season: '가을 뮤트', body: 'H', diagnosedAt: '2026-12-03 09:14' },
      basics: ['i01', 'i04', 'i05', 'i06', 'i08', 'i09', 'i10', 'i13', 'i14', 'i15'],
      regen: { date: todayIso, used: 0 }, setIdx: 0, cur: 0,
      feedback: {}, taste: tasteFrom(FB_HIST).taste, tasteLog: tasteFrom(FB_HIST).log,
      wear: null, pushTime: '07:00', eventPush: true, bannerClosed: false,
      saved: JSON.parse(JSON.stringify(SAVED)), calLinked: true,
      inboxRead: {}, rentals: JSON.parse(JSON.stringify(RENTALS)),
      catalog: JSON.parse(JSON.stringify(CATALOG)),
      rules: JSON.parse(JSON.stringify(RULE_DEFAULT)), params: JSON.parse(JSON.stringify(PARAMS_DEFAULT)),
      rulesLog: [{ at: '2026-12-18 16:40', by: '운영자 김도현', what: '둥근(O) × 하의 슬림: 허용 → 피함' }, { at: '2026-12-11 10:05', by: '운영자 김도현', what: '가중치 날씨 0.45 → 0.40, 진단 0.30 → 0.35' }],
      config: { gender: 'female', log: [{ at: '2026-12-01 09:00', by: '운영자 김도현', what: '서비스 성별 모드: 여성(출시 설정)' }] },
      erasureExtra: [], demo: {}, withdrawn: false
    };
  }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) { /* 처음 상태 */ }
    return initial();
  }
  function save(s) { localStorage.setItem(KEY, JSON.stringify(s)); }
  function byId(id, catalog) {
    var list = catalog || (root.W && root.W._state && root.W._state.catalog) || CATALOG;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    if (id === 'i20') return NEW_ITEM;
    for (i = 0; i < CATALOG.length; i++) if (CATALOG[i].id === id) return CATALOG[i];
    return null;
  }
  function bump(s, key, n) { s.demo = s.demo || {}; s.demo[key] = (s.demo[key] || 0) + (n || 1); }

  root.W = {
    KEY: KEY, todayIso: todayIso, DOW: DOW, dt: dt, iso: iso, parse: parse, addDays: addDays, diffDays: diffDays, fmt: fmt, md: md, mdw: mdw, dow: dow, josa: josa, jw: jw,
    won: won, pct: pct, deg: deg, pad: pad,
    VOCAB: VOCAB, VOCAB_LABEL: VOCAB_LABEL, THICK_RANGE: THICK_RANGE, MALLS: MALLS, mallPrice: mallPrice, recEligible: recEligible, recCount: recCount, price: price, CATALOG: CATALOG, NEW_ITEM: NEW_ITEM,
    OUTFIT_SETS: OUTFIT_SETS, OUTFIT_REASONS: OUTFIT_REASONS, WEATHER_TODAY: WEATHER_TODAY, WEAR_DAYS: WEAR_DAYS, wearHistory: wearHistory,
    CAL_EVENTS: CAL_EVENTS, KEYWORDS: KEYWORDS, suggestions: suggestions, weatherFor: weatherFor,
    PURPOSES: PURPOSES, MOODS: MOODS, PURPOSE_NOTE: PURPOSE_NOTE, MOOD_NOTE: MOOD_LINE, EVENT_POOLS: EVENT_POOLS, eventOutfits: eventOutfits,
    QUIZ: QUIZ, BODY: BODY, BODY_ORDER: BODY_ORDER, bodyType: bodyType, SEASONS: SEASONS, season: season, SAMPLE_DERIVED: SAMPLE_DERIVED,
    PALETTE: PALETTE, COLOR_FIT: COLOR_FIT, BODY_NOTE: BODY_NOTE, styleDirection: styleDirection,
    RULE_COLS: RULE_COLS, RULE_DEFAULT: RULE_DEFAULT, PARAMS_DEFAULT: PARAMS_DEFAULT, MATCH: MATCH, MATCH_SYM: MATCH_SYM, colKey: colKey,
    scoreOutfit: scoreOutfit, preview: preview, previewPool: previewPool,
    TASTE_AXES: TASTE_AXES, TASTE_START: TASTE_START, TAGS: TAGS,
    RENTALS: RENTALS, RENTAL_STATUS: RENTAL_STATUS, SAVED: SAVED, INBOX: INBOX,
    N_USERS: N_USERS, START: START, LAST: LAST, metrics: metrics, baseRecords: baseRecords, clicksFor: clicksFor, exposuresFor: exposuresFor, erasureBase: erasureBase,
    YUN_UID: YUN_UID, FB_HIST: FB_HIST, applyTags: applyTags,
    initial: initial, load: load, save: save, byId: byId, bump: bump
  };
})(window);
