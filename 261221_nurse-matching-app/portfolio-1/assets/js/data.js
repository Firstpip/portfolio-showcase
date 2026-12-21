/* 닿음 — 샘플 데이터와 저장소(localStorage). 앱(index.html)과 관리자(admin.html)가 같은 데이터를 읽는다. */
(function (root) {
  'use strict';
  var KEY = 'w160239.daheum.v1';
  var SPECIALTIES = ['재활', '상처·욕창', '당뇨', '호흡기', '치매', '안과', '호스피스', '투석'];
  var DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  var OUR = '닿음방문간호센터';

  function seed() {
    return {
      session: { role: 'guardian', guardian: '김지현', nurseId: 'n01', loggedIn: true },
      guardian: { name: '김지현', phone: '010-4821-7730', recipient: { name: '이순자', age: 84, grade: '장기요양 3등급', address: '서울 노원구 상계동 1128-4, 2층', note: '왼쪽 고관절 수술 후 재활 중' } },
      nurses: [
        { id: 'n01', name: '박서연', age: 46, career: 17, specialties: ['재활', '상처·욕창'], center: OUR, dong: '상계동', dist: '0.8km', days: '월~금', time: '09:00 ~ 18:00', reviews: 14, visits: 230, monthVisits: 18, active: true, photo: 'nurse-n01', seen: '1시간 전 활동', areas: ['상계동', '중계동', '하계동'],
          intro: '대학병원 재활병동에서 9년, 방문간호 8년째 일하고 있어요. 고관절·척추 수술 뒤 집에서 다시 걷는 연습을 함께하고, 욕창 예방을 위해 자세 바꾸기와 피부 관리를 보호자분께도 알려 드립니다.',
          history: [{ place: '한빛대학병원 재활의학과 병동', period: '2009년 3월 ~ 2018년 2월' }, { place: OUR, period: '2018년 3월 ~ 현재' }] },
        { id: 'n02', name: '최윤희', age: 52, career: 24, specialties: ['재활', '치매'], center: OUR, dong: '중계동', dist: '1.6km', days: '월·수·금', time: '08:00 ~ 14:00', reviews: 31, visits: 612, monthVisits: 22, active: true, photo: 'nurse-n02', seen: '3시간 전 활동', areas: ['중계동', '상계동'],
          intro: '치매가 있는 어르신의 재활 운동을 오래 맡아 왔어요. 같은 시간에 같은 순서로 방문해 어르신이 낯설어하지 않도록 합니다.',
          history: [{ place: '노원새솔요양병원', period: '2002년 5월 ~ 2015년 8월' }, { place: OUR, period: '2015년 9월 ~ 현재' }] },
        { id: 'n03', name: '정다은', age: 34, career: 7, specialties: ['재활', '호흡기'], center: OUR, dong: '하계동', dist: '2.1km', days: '화·목·토', time: '10:00 ~ 19:00', reviews: 5, visits: 88, monthVisits: 9, active: true, photo: 'nurse-n03', seen: '어제 활동', areas: ['하계동', '공릉동'],
          intro: '호흡 재활과 가래 배출 관리를 주로 해요. 산소 치료 중인 어르신 댁에 주 3회 방문하고 있습니다.',
          history: [{ place: '다온재활병원 호흡재활실', period: '2019년 1월 ~ 2023년 6월' }, { place: OUR, period: '2023년 7월 ~ 현재' }] },
        { id: 'n04', name: '강민호', age: 41, career: 13, specialties: ['재활', '당뇨'], center: '늘봄재가간호센터', dong: '공릉동', dist: '3.4km', days: '월~토', time: '07:00 ~ 15:00', reviews: 9, visits: 176, monthVisits: 15, active: true, photo: 'nurse-n04', seen: '2시간 전 활동', areas: ['공릉동', '하계동', '월계동'],
          intro: '당뇨 발 관리와 인슐린 교육, 뇌졸중 뒤 재활 운동을 함께 봐 드려요. 이른 아침 방문이 가능합니다.',
          history: [{ place: '성북중앙병원 내과', period: '2013년 2월 ~ 2020년 12월' }, { place: '늘봄재가간호센터', period: '2021년 1월 ~ 현재' }] },
        { id: 'n05', name: '오경숙', age: 61, career: 27, specialties: ['호스피스'], center: OUR, dong: '상계동', dist: '1.1km', days: '월~금', time: '09:00 ~ 17:00', reviews: 41, visits: 1083, monthVisits: 20, active: true, photo: 'nurse-n05', seen: '30분 전 활동', areas: ['상계동', '중계동'],
          intro: '집에서 마지막 시간을 보내시는 분과 가족 곁을 지켜 왔어요. 통증 조절과 가족 상담을 함께합니다.',
          history: [{ place: '한빛대학병원 호스피스병동', period: '1999년 3월 ~ 2014년 2월' }, { place: OUR, period: '2014년 3월 ~ 현재' }] },
        { id: 'n06', name: '한소라', age: 38, career: 9, specialties: ['안과', '당뇨'], center: OUR, dong: '월계동', dist: '2.8km', days: '수~일', time: '11:00 ~ 20:00', reviews: 7, visits: 142, monthVisits: 12, active: true, photo: 'nurse-n06', seen: '5시간 전 활동', areas: ['월계동', '공릉동'],
          intro: '안과 수술 뒤 안약 넣기와 당뇨망막병증 관리를 맡고 있어요. 주말 방문도 가능합니다.',
          history: [{ place: '맑은눈안과의원', period: '2017년 4월 ~ 2022년 3월' }, { place: OUR, period: '2022년 4월 ~ 현재' }] },
        { id: 'n07', name: '윤지영', age: 45, career: 16, specialties: ['상처·욕창'], center: '푸른손방문간호', dong: '중계동', dist: '1.9km', days: '월·화·목', time: '09:00 ~ 13:00', reviews: 22, visits: 357, monthVisits: 14, active: true, photo: 'nurse-n07', seen: '어제 활동', areas: ['중계동', '상계동'],
          intro: '욕창 3~4단계 드레싱과 장루 관리를 해 왔어요. 사진으로 상처 변화를 기록해 보호자분과 공유합니다.',
          history: [{ place: '노원새솔요양병원 상처전담팀', period: '2010년 6월 ~ 2019년 9월' }, { place: '푸른손방문간호', period: '2019년 10월 ~ 현재' }] },
        { id: 'n08', name: '임채원', age: 36, career: 8, specialties: ['호흡기'], center: OUR, dong: '상계동', dist: '0.5km', days: '화~토', time: '13:00 ~ 21:00', reviews: 3, visits: 61, monthVisits: 8, active: true, photo: 'nurse-n08', seen: '2일 전 활동', areas: ['상계동'],
          intro: '기관절개관 관리와 흡인을 주로 합니다. 저녁 시간 방문이 필요한 댁에 맞춰 드려요.',
          history: [{ place: '한빛대학병원 호흡기내과', period: '2018년 3월 ~ 2024년 2월' }, { place: OUR, period: '2024년 3월 ~ 현재' }] },
        { id: 'n09', name: '서동현', age: 49, career: 19, specialties: ['투석'], center: '늘봄재가간호센터', dong: '도봉동', dist: '4.2km', days: '월·수·금', time: '06:00 ~ 12:00', reviews: 18, visits: 412, monthVisits: 16, active: true, photo: 'nurse-n09', seen: '4시간 전 활동', areas: ['도봉동', '창동'],
          intro: '복막투석 교육과 투석 뒤 몸 상태 확인을 해 드려요. 투석일 아침 방문이 가능합니다.',
          history: [{ place: '한빛대학병원 인공신장실', period: '2007년 1월 ~ 2020년 6월' }, { place: '늘봄재가간호센터', period: '2020년 7월 ~ 현재' }] },
        { id: 'n10', name: '배수진', age: 55, career: 21, specialties: ['치매', '안과'], center: OUR, dong: '창동', dist: '3.7km', days: '월~금', time: '10:00 ~ 16:00', reviews: 26, visits: 519, monthVisits: 19, active: true, photo: 'nurse-n10', seen: '1시간 전 활동', areas: ['창동', '상계동'],
          intro: '치매 어르신의 복약과 생활 리듬을 챙기고, 백내장 수술 뒤 관리도 함께 봐 드려요.',
          history: [{ place: '소나무요양원', period: '2005년 3월 ~ 2016년 12월' }, { place: OUR, period: '2017년 1월 ~ 현재' }] },
        { id: 'n11', name: '노은비', age: 39, career: 11, specialties: ['당뇨', '상처·욕창'], center: '푸른손방문간호', dong: '하계동', dist: '2.3km', days: '목~월', time: '09:00 ~ 18:00', reviews: 0, visits: 12, monthVisits: 6, active: true, photo: 'nurse-n11', seen: '방금 활동', areas: ['하계동', '중계동'],
          intro: '이번 달부터 방문간호를 시작했어요. 내분비내과 병동에서 당뇨발 상처 관리를 11년 했습니다.',
          history: [{ place: '성북중앙병원 내분비내과 병동', period: '2015년 2월 ~ 2026년 11월' }, { place: '푸른손방문간호', period: '2026년 12월 ~ 현재' }] },
        { id: 'n12', name: '문혜린', age: 43, career: 15, specialties: ['안과', '재활'], center: OUR, dong: '중계동', dist: '1.4km', days: '월·목·금', time: '14:00 ~ 20:00', reviews: 11, visits: 203, monthVisits: 11, active: true, photo: 'nurse-n12', seen: '6시간 전 활동', areas: ['중계동', '하계동'],
          intro: '눈 수술 뒤 회복과 넘어짐 예방 운동을 같이 봐 드려요. 오후 늦게 방문할 수 있습니다.',
          history: [{ place: '맑은눈안과의원', period: '2011년 3월 ~ 2019년 2월' }, { place: OUR, period: '2019년 3월 ~ 현재' }] }
      ],
      applications: [
        { id: 'a01', name: '김나래', age: 33, career: 8, workplace: '노원새솔요양병원 병동', specialties: ['상처·욕창', '재활'], areas: ['상계동', '중계동'], days: '월·수·금', time: '14:00 ~ 18:00', match: true, intents: 0, mine: false, status: 'new', photo: 'applicant-a01', submitted: '12월 18일(금)',
          history: [{ place: '노원새솔요양병원 병동', period: '2018년 4월 ~ 현재' }], intro: '병동 근무가 없는 오후에 방문간호를 하고 싶어요. 욕창 드레싱을 매일 하고 있습니다.' },
        { id: 'a02', name: '조현숙', age: 57, career: 29, workplace: '은행나무재가센터', specialties: ['치매', '호스피스'], areas: ['창동', '쌍문동'], days: '화·목', time: '09:00 ~ 13:00', match: false, intents: 2, mine: false, status: 'linked', photo: 'applicant-a02', submitted: '12월 2일(수)',
          history: [{ place: '은행나무재가센터', period: '2012년 1월 ~ 현재' }], intro: '치매 어르신 댁 방문을 오래 했어요. 오전 시간에만 가능합니다.' },
        { id: 'a03', name: '류재성', age: 44, career: 18, workplace: '한빛대학병원 신장내과', specialties: ['투석', '당뇨'], areas: ['상계동', '월계동'], days: '토·일', time: '08:00 ~ 17:00', match: false, intents: 0, mine: false, status: 'new', photo: 'applicant-a03', submitted: '12월 20일(일)',
          history: [{ place: '한빛대학병원 신장내과', period: '2008년 3월 ~ 현재' }], intro: '주말에 투석 환자 댁을 방문할 수 있어요.' },
        { id: 'a04', name: '신유진', age: 29, career: 5, workplace: '다온재활병원', specialties: ['재활'], areas: ['상계동', '하계동'], days: '월~금', time: '18:00 ~ 21:00', match: true, intents: 1, mine: false, status: 'intent', photo: 'applicant-a04', submitted: '12월 15일(화)',
          history: [{ place: '다온재활병원 물리치료 협력 병동', period: '2021년 9월 ~ 현재' }], intro: '퇴근 뒤 저녁 시간에 재활 운동을 도와드릴 수 있어요.' },
        { id: 'a05', name: '고미영', age: 48, career: 14, workplace: '소나무요양원', specialties: ['치매', '상처·욕창'], areas: ['도봉동'], days: '월~금', time: '09:00 ~ 18:00', match: false, intents: 0, mine: false, status: 'new', photo: 'applicant-a05', submitted: '12월 11일(금)',
          history: [{ place: '소나무요양원', period: '2016년 6월 ~ 현재' }], intro: '요양원에서 치매 어르신 상처 관리를 맡고 있어요.' },
        { id: 'a06', name: '엄소희', age: 37, career: 10, workplace: '하늘보건지소 방문보건팀', specialties: ['호흡기', '당뇨'], areas: ['중계동', '상계동'], days: '화·목·토', time: '10:00 ~ 15:00', match: true, intents: 1, mine: true, status: 'intent', photo: 'applicant-a06', submitted: '12월 9일(수)',
          history: [{ place: '하늘보건지소 방문보건팀', period: '2016년 3월 ~ 현재' }], intro: '보건지소에서 만성질환 어르신 댁을 방문하고 있어요.' }
      ],
      requests: [
        { id: 'r01', guardian: '김지현', recipient: '이순자', recipientAge: 84, dong: '상계동', nurseId: 'n02', days: '월·수·금', time: '09:00 ~ 11:00', status: 'matched', nurseResponse: 'accepted', created: '12월 14일(월)', firstVisit: '12월 16일(수)', nextVisit: '12월 23일(수)', note: '' },
        { id: 'r02', guardian: '김지현', recipient: '이순자', recipientAge: 84, dong: '상계동', nurseId: 'n07', days: '화·목', time: '10:00 ~ 12:00', status: 'ended', nurseResponse: 'accepted', created: '8월 24일(월)', period: '9월 1일(화) ~ 11월 27일(금)', note: '' },
        { id: 'r03', guardian: '오세진', recipient: '오말순', recipientAge: 88, dong: '상계동', nurseId: 'n01', days: '화·목', time: '14:00 ~ 16:00', status: 'requested', nurseResponse: null, created: '12월 20일(일)', note: '휠체어를 쓰셔서 엘리베이터 없는 3층까지 와 주셔야 해요.' },
        { id: 'r04', guardian: '이도윤', recipient: '이춘자', recipientAge: 81, dong: '중계동', nurseId: 'n01', days: '월·수', time: '09:00 ~ 10:30', status: 'requested', nurseResponse: null, created: '12월 19일(토)', note: '' },
        { id: 'r05', guardian: '정민수', recipient: '정복례', recipientAge: 79, dong: '하계동', nurseId: 'n05', days: '월~금', time: '15:00 ~ 16:00', status: 'requested', nurseResponse: 'accepted', created: '12월 17일(목)', note: '' },
        { id: 'r06', guardian: '한지원', recipient: '한영길', recipientAge: 86, dong: '창동', nurseId: 'n09', days: '월·수·금', time: '07:00 ~ 08:00', status: 'matched', nurseResponse: 'accepted', created: '12월 10일(목)', firstVisit: '12월 14일(월)', nextVisit: '12월 23일(수)', note: '' }
      ],
      myApplications: [],
      centers: [
        { id: 'c1', name: '늘봄재가간호센터', owner: '김혜숙', phone: '02-934-2716', plan: 'plus', nurses: 34, next: '1월 5일(화)', pay: 'paid', since: '2025년 3월' },
        { id: 'c2', name: '푸른손방문간호', owner: '박정란', phone: '02-951-0384', plan: 'basic', nurses: 21, next: '1월 12일(화)', pay: 'paid', since: '2025년 8월' },
        { id: 'c3', name: '하람방문간호센터', owner: '이수경', phone: '02-3391-5520', plan: 'basic', nurses: 17, next: '12월 28일(월)', pay: 'due', since: '2026년 1월' },
        { id: 'c4', name: '온새미재가센터', owner: '최영자', phone: '031-872-6609', plan: 'plus', nurses: 46, next: '1월 2일(토)', pay: 'paid', since: '2024년 11월' },
        { id: 'c5', name: '소담방문간호', owner: '정미라', phone: '02-976-1147', plan: 'basic', nurses: 12, next: '12월 19일(토)', pay: 'failed', since: '2026년 6월' }
      ],
      likes: ['n05'],
      notify: { request: true, match: true, applicant: false, night: false }
    };
  }

  var PLANS = { basic: { name: '기본', price: 99000, limit: '간호사 30명까지' }, plus: { name: '확장', price: 199000, limit: '간호사 수 제한 없음' } };

  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.nurses) return s; } catch (e) { /* 새로 채움 */ }
    var d = seed(); save(d); return d;
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* 저장 공간 없음 */ } }
  function won(n) { return n.toLocaleString('ko-KR') + '원'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // 오늘(시연 기준일) 2026년 12월 21일(월). 희망 요일 중 가장 가까운 다음 날짜를 첫 방문일로 잡는다.
  var TODAY = new Date(2026, 11, 21);
  function fmtDate(d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일(' + '일월화수목금토'[d.getDay()] + ')'; }
  function expandDays(str) {
    if (!str) return [];
    if (str.indexOf('~') > 0) { var a = DAYS.indexOf(str[0]), b = DAYS.indexOf(str[str.length - 1]); var out = []; for (var i = a; ; i = (i + 1) % 7) { out.push(DAYS[i]); if (i === b) break; } return out; }
    return str.split('·');
  }
  function joinDays(list) {
    var idx = list.map(function (d) { return DAYS.indexOf(d); }).sort(function (x, y) { return x - y; });
    var run = idx.length >= 3 && idx[idx.length - 1] - idx[0] === idx.length - 1;
    return run ? DAYS[idx[0]] + '~' + DAYS[idx[idx.length - 1]] : idx.map(function (i) { return DAYS[i]; }).join('·');
  }
  function nextDate(daysStr, after) {
    var want = expandDays(daysStr); var d = new Date(after || TODAY);
    for (var i = 1; i <= 7; i++) { d.setDate(d.getDate() + 1); if (want.indexOf('일월화수목금토'[d.getDay()]) >= 0) return fmtDate(d); }
    return fmtDate(d);
  }

  root.Store = { KEY: KEY, load: load, save: save, seed: seed, SPECIALTIES: SPECIALTIES, DAYS: DAYS, PLANS: PLANS, OUR: OUR, won: won, esc: esc, fmtDate: fmtDate, TODAY: TODAY, expandDays: expandDays, joinDays: joinDays, nextDate: nextDate,
    reset: function () { localStorage.removeItem(KEY); } };
})(window);
