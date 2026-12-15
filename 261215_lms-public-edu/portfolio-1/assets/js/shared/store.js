/* 저장소. 앱과 관리자가 localStorage['solchae.v1'] 하나를 함께 쓴다. 다른 탭의 변경은 storage 이벤트로 받는다. */
(function (root) {
  'use strict';
  var S = root.S, DATA = S.data, KEY = 'solchae.v1';
  var subs = [], copy = function (o) { return JSON.parse(JSON.stringify(o)); };

  function seedLogs() {
    // 지난 4주 기록. 주별 8 · 7.5 · 8.5 · 7시간(plan.md)을 요일로 나눈다. 12월 5일(토)은 쉬어 연속 학습이 8일이 된다.
    var out = [], n = 0, no = { lang: 1, resource: 1, math: 1, problem: 1 };
    PAST.forEach(function (w) {
      var days = w.start === '2026-11-30' ? 5 : 6, left = w.items.map(function (i) { return { k: i.subj, m: i.h * 60 }; }), total = left.reduce(function (a, x) { return a + x.m; }, 0);
      for (var d = 0; d < days; d++) {
        var quota = d === days - 1 ? 1e9 : Math.round(total / days / 5) * 5;
        left.forEach(function (x) {
          var m = Math.min(x.m, quota); if (m <= 0) return; x.m -= m; quota -= m;
          var L = DATA.LECTURES[x.k], lec = L[Math.min(no[x.k], { lang: 9, resource: 6, math: 12, problem: 8 }[x.k]) - 1];
          out.push({ id: 'p' + (++n), date: S.date.add(w.start, d), subj: x.k, title: lec.no + '강 ' + lec.title, min: m, src: 'past' });
          if (m >= 30 || n % 2) no[x.k]++;
        });
      }
    });
    out.push({ id: 'm1', date: '2026-12-14', subj: 'math', title: '13강 비율의 기준값', min: 45, src: 'past' }, { id: 'm2', date: '2026-12-14', subj: 'problem', title: '8강 모순 찾기', min: 40, src: 'past' },
      { id: 'todo-math-13', date: '2026-12-15', subj: 'math', title: '13강 비율의 기준값 이어보기', min: 20, src: 'todo' });
    return out;
  }
  var PAST = [
    { no: 1, start: '2026-11-16', items: [{ subj: 'lang', h: 5 }, { subj: 'resource', h: 3 }] },
    { no: 2, start: '2026-11-23', items: [{ subj: 'math', h: 2.5 }, { subj: 'lang', h: 3 }, { subj: 'resource', h: 2 }] },
    { no: 3, start: '2026-11-30', items: [{ subj: 'math', h: 3.5 }, { subj: 'problem', h: 3 }, { subj: 'lang', h: 2 }] },
    { no: 4, start: '2026-12-07', items: [{ subj: 'math', h: 3 }, { subj: 'problem', h: 2 }, { subj: 'lang', h: 2 }] }
  ];
  var msg = function (by, text, at) { return { by: by, text: text, at: at }; };

  function seed() {
    var lv = {}; Object.keys(DATA.DIAG.han).forEach(function (k) { lv[k] = DATA.DIAG.han[k].level; });
    return {
      v: 1, seq: 100, session: { app: 'han', admin: 'jung' },
      accounts: {
        han: {
          id: 'han', plan: { grade: '졸업', goal: '2027h1', pace: 'normal', levels: lv, off: [6], books: { major: '2026-12-22', math: '2026-11-24', problem: '2026-11-24' }, made: '2026-11-16' },
          past: PAST, doneUpTo: { major: 0, math: 13, problem: 8, lang: 9, resource: 6 }, watch: {},
          todos: [
            { id: 'math-13', kind: 'lecture', ref: 'math-13', subj: 'math', title: '13강 이어보기', sub: '비율의 기준값', min: 20, done: true },
            { id: 'math-14', kind: 'lecture', ref: 'math-14', subj: 'math', title: '수리능력 14강', sub: '비율과 증감률', min: 25, done: false },
            { id: 'problem-9', kind: 'lecture', ref: 'problem-9', subj: 'problem', title: '문제해결능력 9강', sub: '조건 추리', min: 20, done: false },
            { id: 'ps-3', kind: 'exam', ref: 'ps-3', subj: 'problem', title: '문제해결능력 연습 3회', sub: '5문항', min: 20, done: false },
            { id: 'essay-1', kind: 'assignment', ref: 'essay-1', subj: 'interview', title: '자기소개서 1번 문항', sub: '오늘 오후 11시 마감', min: 0, done: false }],
          logs: seedLogs(), events: [], offline: [{ lec: 'problem-9', until: '2026-12-20', mb: 186 }, { lec: 'problem-10', until: '2026-12-21', mb: 226 }],
          subs: { 'mock-2': { score: 68, total: 100, at: '2026-12-04 11:02' }, 'mock-1': { score: 62, total: 100, at: '2026-11-20 10:54' } },
          assigns: { 'exp-1': { text: '학과 전시 준비에서 일정이 밀렸을 때, 남은 일을 하루 단위로 나누고 맡을 사람을 다시 정했습니다. 예정일 하루 전에 설치를 마쳤습니다.', file: '', at: '2026-12-08 21:14' }, 'job-1': { text: '설비 점검 계획, 자료 정리, 협력사 소통 세 가지를 골랐습니다.', file: '직무기술서_요약.pdf', at: '2026-11-30 19:40' }, 'why-1': { text: '전력 설비를 안전하게 유지하는 일에 보탬이 되고 싶어 지원합니다.', file: '', at: '2026-11-24 20:05' } },
          alertPrefs: { study: true, pay: true, interview: true, notice: true }, readNotices: ['n3', 'n4', 'n5'],
          inbox: [
            { id: 'a1', cat: 'study', text: '오늘 과제 마감이 9시간 남았어요', sub: '자기소개서 1번 문항', to: 'assignment/essay-1', at: '2026-12-15 14:00', read: false },
            { id: 'a2', cat: 'interview', text: '금요일 모의면접 3일 전이에요', sub: '12월 18일 오후 7:00 · 서문경 코치', to: 'interview', at: '2026-12-15 09:00', read: false },
            { id: 'a3', cat: 'study', text: '전공 교재가 12월 22일에 도착해요', sub: '받는 주부터 전공 기초를 시작합니다', to: 'roadmap', at: '2026-12-14 16:20', read: true },
            { id: 'a4', cat: 'study', text: '모의시험 2회 채점이 끝났어요', sub: '68점', to: 'exam/mock-2/result', at: '2026-12-04 11:02', read: true },
            { id: 'a5', cat: 'pay', text: '12월 수강료를 냈어요', sub: '320,000원', to: 'pay', at: '2026-11-21 10:31', read: true }]
        },
        se: {
          id: 'se', plan: null, draft: { levels: { math: 'mid', major: 'low', problem: 'mid', lang: 'high', resource: 'mid' }, books: { major: '2026-12-29', math: '2026-12-21', problem: '2026-12-21' } },
          past: [], doneUpTo: { major: 0, math: 0, problem: 0, lang: 0, resource: 0 }, watch: {}, todos: [], logs: [], events: [], offline: [], subs: {}, assigns: {},
          alertPrefs: { study: true, pay: true, interview: true, notice: true }, readNotices: [],
          inbox: [{ id: 'b1', cat: 'study', text: '학습 계획을 만들면 오늘 할 일이 생겨요', sub: '네 가지만 고르면 됩니다', to: 'setup', at: '2026-12-15 14:00', read: false }]
        }
      },
      students: {}, added: [],
      history: {
        han: [{ at: '2026-11-18 10:22', who: '안소율', field: '반', from: '졸업생 집중반', to: DATA.COURSE }, { at: '2026-11-16 09:05', who: '정다현', field: '등록', from: '—', to: '수강생 등록' }]
      },
      invoices: { han: { '2026-12': { status: 'paid', sentAt: '2026-11-18 10:00', paidAt: '2026-11-21 10:31' } } },
      locks: {}, risk: {
        ryu: [{ at: '2026-12-14 17:30', who: '안소율', type: '상담 배정', text: '안소율 매니저 · 12월 16일 전화 상담' }],
        shin: [{ at: '2026-12-13 10:15', who: '정다현', type: '알림톡', text: '이번 주 할 일이 3개 남았어요. 어려운 점이 있으면 답장해 주세요.' }]
      },
      lectures: [], lectureOrder: {}, lecEdit: {}, lecGone: {}, subjGone: {},
      classes: copy(DATA.CLASSES), subjects: copy(DATA.SUBJECTS),
      materials: [
        { id: 'mt1', title: '수리능력 공식 정리', subj: 'math', pages: 24, at: '2026-11-23', body: ['증감률 = (나중 값 − 처음 값) ÷ 처음 값 × 100', '농도 = 소금의 양 ÷ 소금물의 양 × 100', '거리 = 속력 × 시간', '일의 양 = 사람 수 × 걸린 날', '가중평균 = (값 × 비중)의 합'] },
        { id: 'mt2', title: '조건 추리 표 양식', subj: 'problem', pages: 6, at: '2026-12-02', body: ['조건을 번호로 적고 쓴 조건은 지웁니다.', '세로에는 사람, 가로에는 자리를 둡니다.', '확실한 칸부터 ○와 ×로 채웁니다.'] },
        { id: 'mt3', title: '공문서 표현 정리', subj: 'lang', pages: 18, at: '2026-11-17', body: ['‘~에 대하여’는 줄여 씁니다.', '날짜와 금액은 정해진 표기를 따릅니다.', '한 문장에는 한 가지 내용만 담습니다.'] },
        { id: 'mt4', title: '경영·경제 용어집', subj: 'major', pages: 24, at: '2026-12-10', body: ['탄력성: 가격이 변할 때 수요량이 변하는 정도', '기회비용: 포기한 것 가운데 가장 큰 가치', '손익분기점: 이익과 손실이 모두 0인 판매량'] }],
      pdfIssues: [{ student: '권시우', no: '', mat: 'mt1', at: '2026-12-15 11:42' }, { student: '표은재', no: '', mat: 'mt4', at: '2026-12-12 20:18' }, { student: '한지우', no: '26-0418', mat: 'mt3', at: '2026-11-18 19:30' }],
      exams: {}, newExams: [], examSubs: {},
      notifyLogs: [
        { at: '2026-12-15 14:00', rule: '과제 마감 9시간 전', to: '미제출 14명', ch: '알림톡+푸시', ok: 14, fail: 0 }, { at: '2026-12-15 09:00', rule: '면접 3일 전', to: '한지우', ch: '푸시', ok: 1, fail: 0 },
        { at: '2026-12-13 10:15', rule: '이탈 위험 안내', to: '신재이', ch: '알림톡', ok: 1, fail: 0 }, { at: '2026-12-11 10:00', rule: '수강료 연체 안내', to: '미결제 9명', ch: '알림톡', ok: 8, fail: 1 }],
      notifyRules: [
        { id: 'r-assign', name: '과제 마감', when: '9시간 전', ch: '알림톡+푸시', on: true, text: '#{과제명} 마감이 #{남은시간} 남았어요.' },
        { id: 'r-bill', name: '수강료 청구서', when: '보낸 즉시', ch: '알림톡+푸시', on: true, text: '#{월} 수강료 청구서가 도착했어요. 기한은 #{기한}입니다.' },
        { id: 'r-late', name: '수강료 연체', when: '기한 다음 날', ch: '알림톡', on: true, text: '#{월} 수강료가 아직 납부되지 않았습니다.' },
        { id: 'r-interview', name: '면접 일정', when: '3일 전', ch: '푸시', on: true, text: '#{날짜} 모의면접이 있어요. 준비 자료를 확인해 주세요.' },
        { id: 'r-notice', name: '새 공지', when: '등록 즉시', ch: '푸시', on: true, text: '새 공지: #{제목}' },
        { id: 'r-qna', name: '질문 답변', when: '등록 즉시', ch: '푸시', on: true, text: '질문에 답변이 달렸어요.' },
        { id: 'r-away', name: '장기 미접속', when: '7일째', ch: '알림톡', on: false, text: '#{이름}님, 이번 주 할 일이 기다리고 있어요.' }],
      companies: [
        { id: 'c1', name: '가온전력공단', field: '전력', applied: 38, passed: 6, next: '2027년 4월 24일' }, { id: 'c2', name: '나래철도공단', field: '철도', applied: 31, passed: 4, next: '2027년 4월 10일' },
        { id: 'c3', name: '다솔수자원공단', field: '물 관리', applied: 24, passed: 3, next: '2027년 5월 8일' }, { id: 'c4', name: '온누리주택공단', field: '주택', applied: 19, passed: 2, next: '2027년 3월 27일' },
        { id: 'c5', name: '새론도로공단', field: '도로', applied: 12, passed: 1, next: '2027년 5월 22일' }],
      results: [],
      fees: {}, extraFees: [],
      bookings: [
        { id: 'bk0', st: 'han', coach: 'seo', date: '2026-12-09', time: '19:00', state: 'done' }, { id: 'bk1', st: 'han', coach: 'seo', date: '2026-12-18', time: '19:00', state: 'on' },
        { id: 'bk2', st: 'baek', coach: 'seo', date: '2026-12-15', time: '10:00', state: 'on' }, { id: 'bk3', st: 'do', coach: 'seo', date: '2026-12-15', time: '16:00', state: 'on' }, { id: 'bk4', st: 'cha', coach: 'seo', date: '2026-12-15', time: '19:30', state: 'on' },
        { id: 'bk5', st: 'baek', coach: 'seo', date: '2026-12-17', time: '14:00', state: 'on' }, { id: 'bk6', st: 'bang', coach: 'ha', date: '2026-12-17', time: '15:00', state: 'on' }, { id: 'bk7', st: 'yeom', coach: 'min', date: '2026-12-18', time: '11:00', state: 'on' }],
      closed: { 'seo|2026-12-16|10:00': 1, 'seo|2026-12-16|11:00': 1, 'seo|2026-12-19|19:00': 1, 'seo|2026-12-19|19:30': 1, 'seo|2026-12-19|20:00': 1, 'ha|2026-12-17|10:00': 1 },
      prep: {}, coachNotes: [{ st: 'han', at: '2026-12-09 19:40', score: 3, good: '질문을 끝까지 듣고 짧게 답했습니다.', fix: '지원동기가 길어 핵심이 뒤에 나옵니다. 두 문장으로 줄여 보세요.' }, { st: 'baek', at: '2026-12-08 15:10', score: 4, good: '경험을 숫자로 설명했습니다.', fix: '마지막 질문에서 말이 빨라졌습니다.' }],
      threads: [
        { id: 't-han', st: 'han', coach: 'seo', read: { student: 2, coach: 2, admin: 3 }, msgs: [msg('coach', '지원동기를 두 문장으로 줄여서 금요일 전에 보내 주세요.', '2026-12-14 20:12'), msg('admin', '금요일 모의면접은 3층 2호실입니다. 10분 전에 와 주세요.', '2026-12-15 10:30'), msg('student', '네, 오늘 밤 과제와 같이 올리겠습니다.', '2026-12-15 12:48')] },
        { id: 't-baek', st: 'baek', coach: 'seo', read: { student: 2, coach: 2, admin: 2 }, msgs: [msg('student', '오늘 면접 때 자기소개를 1분으로 맞추면 될까요?', '2026-12-14 21:40'), msg('coach', '네. 1분 안으로, 경험은 하나만 말해 주세요.', '2026-12-14 22:05')] },
        { id: 't-do', st: 'do', coach: 'seo', read: { student: 1, coach: 1, admin: 1 }, msgs: [msg('coach', '상황 면접 질문 세 개를 자료실에 올려 두었습니다.', '2026-12-13 18:00')] },
        { id: 't-bang', st: 'bang', coach: 'ha', read: { student: 1, coach: 0, admin: 1 }, msgs: [msg('student', '목요일 3시 면접을 4시로 옮길 수 있을까요?', '2026-12-15 11:20')] }],
      surveys: [
        { id: 'sv1', title: '모의면접 1회 후기', kind: '면접 후기', target: 34, n: 21, qs: [['scale', '면접 시간은 알맞았나요?'], ['scale', '코치의 설명이 도움이 되었나요?'], ['choice', '다음에 더 연습하고 싶은 것은?', ['지원동기', '경험 질문', '상황 질문', '마지막 한마디']], ['text', '코치에게 남길 말이 있으면 적어 주세요.']], done: {} },
        { id: 'sv2', title: '겨울 학습 환경', kind: '학습', target: 487, n: 203, qs: [['choice', '주로 공부하는 곳은?', ['집', '독서실', '학교', '카페']], ['scale', '지금 학습량은 알맞은가요?'], ['text', '불편한 점을 적어 주세요.']], done: {} },
        { id: 'sv3', title: '하반기 면접 결과', kind: '면접 결과', target: 34, n: 34, qs: [['choice', '최종 결과는?', ['합격', '불합격', '대기']], ['text', '실제로 받은 질문을 적어 주세요.']], done: { han: 1 } }],
      notices: [
        { id: 'n1', title: '연말 학습실 운영 시간', body: '12월 24일과 31일은 오후 6시까지 엽니다. 12월 25일과 1월 1일은 쉽니다.\n온라인 강의와 질문은 평소처럼 이용할 수 있습니다.', at: '2026-12-14 10:00', who: '정다현', pin: false, views: 312 },
        { id: 'n2', title: '모의시험 3회 응시 안내', body: '12월 19일 토요일 오전 10시에 시작합니다. 시험 시간은 60분이고, 앱에서 답안을 제출하면 바로 채점됩니다.', at: '2026-12-11 14:20', who: '안소율', pin: false, views: 287 },
        { id: 'n3', title: '전공 교재 배송 일정', body: '전공 기초 교재는 12월 21일에 출고합니다. 받는 날은 지역에 따라 하루 정도 다를 수 있습니다.', at: '2026-12-10 16:05', who: '안소율', pin: false, views: 341 },
        { id: 'n4', title: '모의면접 2회차 예약 방법', body: '면접 교육 메뉴에서 코치와 시간을 고르면 바로 예약됩니다. 하루 전까지 취소할 수 있습니다.', at: '2026-12-07 09:30', who: '정다현', pin: false, views: 198 },
        { id: 'n5', title: '12월 수강료 납부 안내', body: '결제 메뉴에서 청구서를 확인해 주세요. 문의는 질문과 답변에 남겨 주세요.', at: '2026-11-18 10:00', who: '채민규', pin: false, views: 455 }],
      qna: [
        { id: 'q1', st: 'han', subj: 'math', title: '증감률 문제에서 기준값을 고르는 법', body: '‘전년 대비’라고 쓰여 있으면 항상 작년 값으로 나누면 되나요? 두 해를 건너뛴 문제에서 헷갈렸습니다.', at: '2026-12-15 09:12' },
        { id: 'q2', st: 'sim', subj: 'major', title: '재무 비율은 몇 개나 외워야 하나요', body: '자주 나오는 것만 먼저 외우고 싶습니다.', at: '2026-12-15 08:40' },
        { id: 'q3', st: 'byun', subj: 'problem', title: '조건이 5개일 때 표를 그리는 순서', body: '어떤 조건부터 쓰는지 궁금합니다.', at: '2026-12-14 22:17' },
        { id: 'q4', st: 'pyo', subj: 'lang', title: '문단 순서 문제에서 첫 문단 찾기', body: '접속어가 없을 때는 무엇을 보나요?', at: '2026-12-14 19:03' },
        { id: 'q5', st: 'han', subj: 'problem', title: '대우를 쓰면 항상 참인가요', body: '역과 이도 같이 참인 경우가 있나요?', at: '2026-12-09 21:30', a: '원래 명제가 참이면 대우는 항상 참입니다. 역과 이는 따로 확인해야 합니다. 2강 9분부터 다시 보세요.', aAt: '2026-12-10 10:15', aBy: '오승민' },
        { id: 'q6', st: 'kwon', subj: 'resource', title: '근무표 문제 시간 줄이기', body: '표를 매번 새로 그려야 하나요?', at: '2026-12-08 17:22', a: '조건이 가장 많은 사람 한 줄만 먼저 그리면 됩니다.', aAt: '2026-12-09 09:40', aBy: '장도현' }],
      staffAdded: [], perms: null,
      crm: { key: 'sk_sample_7f3a…c21', issued: '2026-12-01', logs: [{ at: '2026-12-15 08:30', no: '26-0418', code: 200, ms: 41 }, { at: '2026-12-14 08:30', no: '26-0502', code: 200, ms: 38 }] },
      integrations: { pay: '2026-12-15 09:00', talk: '2026-12-15 09:00', vimeo: '2026-12-15 08:30', login: '2026-12-14 18:00' }
    };
  }

  /* 클래스·교과목이 생기기 전에 저장한 자료를 잇는다: 반 이름 → 클래스 id. 두 번 불러도 같다 */
  function upgrade(o) {
    if (o.classes) return o;
    var d = seed(), x;
    ['classes', 'subjects', 'lecEdit', 'lecGone', 'subjGone'].forEach(function (k) { o[k] = d[k]; });
    var fix = function (x) {
      if (!x.cls) return;
      var c = o.classes.find(function (y) { return y.name === x.cls; });
      if (!c) { c = Object.assign(copy(DATA.CLASSES[0]), { id: 'k' + (++o.seq), name: x.cls }); o.classes.push(c); }
      x.cls = c.id;
    };
    Object.keys(o.students).forEach(function (k) { fix(o.students[k]); }); o.added.forEach(fix);
    if ((x = o.pdfIssues.find(function (y) { return y.student === '배서린' && y.at === '2026-12-12 20:18'; }))) x.student = '표은재';
    if ((x = o.surveys.find(function (y) { return y.id === 'sv3'; }))) delete x.done.se;
    return o;
  }
  var mem = null;
  function read() { try { var t = root.localStorage.getItem(KEY); var o = t && JSON.parse(t); if (o && o.v === 1) return upgrade(o); } catch (e) { /* 저장소를 못 쓰면 메모리로 */ } return null; }
  S.store = {
    KEY: KEY,
    get: function () { return mem || (mem = read() || seed()); },
    save: function () { try { root.localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* 메모리만 */ } },
    update: function (fn, quiet) { var r = fn(S.store.get()); S.store.save(); if (!quiet) subs.forEach(function (f) { f(); }); return r; },
    subscribe: function (f) { subs.push(f); },
    reset: function () { try { root.localStorage.removeItem(KEY); } catch (e) { /* 무시 */ } mem = null; },
    id: function (p) { var s = S.store.get(); s.seq++; return p + s.seq; }
  };
  if (root.addEventListener) root.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) { mem = read() || seed(); subs.forEach(function (f) { f('storage'); }); } });
})(typeof window === 'undefined' ? globalThis : window);
