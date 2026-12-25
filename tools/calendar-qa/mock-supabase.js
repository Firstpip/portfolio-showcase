// 로그인 없이 워크룸을 띄우기 위한 메모리 Supabase (테스트 전용)
// - from().select/insert/update/upsert/delete + eq/is/in/order/limit, rpc, channel, auth, functions
// - 캘린더 테이블에 DB 트리거 흉내: created/updated, 감사 로그, 휴가 겹침(23P01), 고유키(23505), 실시간 이벤트
// QA: 알림 권한·앱 창 흉내 — ?perm=denied|granted|default, ?app=1(홈 화면·설치 앱 창), ?ua=mac-chrome|mac-safari|win-chrome|iphone|android
(function () { const q = new URLSearchParams(location.search);
  const perm = q.get('perm'); if (perm && 'Notification' in window) try { Object.defineProperty(Notification, 'permission', { get: () => perm }); } catch (_) {}
  if (q.get('app')) { const mm = window.matchMedia.bind(window); window.matchMedia = m => /display-mode: *standalone/.test(m) ? { matches:true, media:m, addListener(){}, removeListener(){}, addEventListener(){}, removeEventListener(){} } : mm(m); try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (_) {} }
  const UA = { 'mac-chrome':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    'mac-safari':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
    'win-chrome':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    'iphone':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    'android':'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' }[q.get('ua')];
  if (UA) try { Object.defineProperty(navigator, 'userAgent', { get: () => UA }); } catch (_) {}
})();
(function () {
  const ME_UID = '11111111-1111-1111-1111-111111111111';
  const iso = () => new Date().toISOString();
  const uuid = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random()*16|0; return (c==='x'?r:(r&3|8)).toString(16); });
  const day = n => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()+n); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  // 여는 요일과 상관없이 같은 모습이 되게: wday(n) = 오늘부터 n번째 평일(0 = 오늘이 평일이면 오늘), nextDow(w) = 내일 이후 첫 w요일
  const wday = n => { let i = 0, c = 0; for (;; i++) { const g = new Date(day(i)+'T00:00:00').getDay(); if (g>0 && g<6) { if (c===n) return day(i); c++; } } };
  const nextDow = w => { for (let i = 1; ; i++) if (new Date(day(i)+'T00:00:00').getDay()===w) return day(i); };
  const at = (n, hm) => new Date(`${day(n)}T${hm}:00+09:00`).toISOString();
  const M1='aaaaaaaa-0000-0000-0000-000000000001', M2='aaaaaaaa-0000-0000-0000-000000000002', M3='aaaaaaaa-0000-0000-0000-000000000003';
  const DB = {
    team_members: [
      { id:M1, name:'김가람', color:'#6c5ce7', is_active:true, user_id:'22222222-2222-2222-2222-222222222222', created_at:'2026-01-01T00:00:00Z' },
      { id:M2, name:'이나래', color:'#00b894', is_active:true, user_id:ME_UID, created_at:'2026-01-02T00:00:00Z' },
      { id:M3, name:'박다온', color:'#e17055', is_active:true, user_id:'33333333-3333-3333-3333-333333333333', created_at:'2026-01-03T00:00:00Z' },
    ],
    wishket_projects: [
      { slug:'261029_hotel-qr', title:'호텔 QR 로컬 가이드 앱', current_status:'interview', meeting_at:at(0,'14:00'), meeting_type:'video', assigned_main:M2, assigned_sub:M3, wishket_url:'https://www.wishket.com/project/1', created_at:'2026-10-29T00:00:00Z' },
      { slug:'261024_window', title:'B2B 창호 견적 시스템 고도화', current_status:'interview', meeting_at:at(5,'11:00'), meeting_type:'inperson', assigned_main:M1, wishket_url:'https://www.wishket.com/project/2', created_at:'2026-10-24T00:00:00Z' },
      { slug:'261020_clinic', title:'피부과 예약·CRM 통합', current_status:'in_progress', meeting_at:at(-2,'16:00'), meeting_type:'phone', assigned_main:M3, assigned_manager:M3, created_at:'2026-10-20T00:00:00Z' },
    ],
    team_work_routines: [{ id:uuid(), valid_from:'2026-01-01', days:{1:'cityhall',2:'cityhall',3:'home',4:'cityhall',5:'cityhall'}, change_note:'기본 패턴', created_by:null, created_at:'2026-01-01T00:00:00Z' }],
    team_work_overrides: [], member_work_overrides: [], team_leaves: [], calendar_events: [],
    calendar_holidays: [{ holiday_date:'2026-10-03', name:'개천절' }, { holiday_date:'2026-10-05', name:'대체공휴일' }, { holiday_date:'2026-10-09', name:'한글날' }, { holiday_date:'2026-12-25', name:'성탄절' }, { holiday_date:'2027-01-01', name:'신정' }, { holiday_date:'2027-02-06', name:'설날 연휴' }, { holiday_date:'2027-02-07', name:'설날' }, { holiday_date:'2027-02-08', name:'설날 연휴' }, { holiday_date:'2027-02-09', name:'대체공휴일 (설날)' }, { holiday_date:'2027-03-01', name:'삼일절' }, { holiday_date:'2027-05-01', name:'노동절' }, { holiday_date:'2027-05-03', name:'대체공휴일 (노동절)' }, { holiday_date:'2027-05-05', name:'어린이날' }, { holiday_date:'2027-05-13', name:'부처님오신날' }, { holiday_date:'2027-06-06', name:'현충일' }, { holiday_date:'2027-07-17', name:'제헌절' }, { holiday_date:'2027-07-19', name:'대체공휴일 (제헌절)' }, { holiday_date:'2027-08-15', name:'광복절' }, { holiday_date:'2027-08-16', name:'대체공휴일 (광복절)' }, { holiday_date:'2027-09-14', name:'추석 연휴' }, { holiday_date:'2027-09-15', name:'추석' }, { holiday_date:'2027-09-16', name:'추석 연휴' }, { holiday_date:'2027-10-03', name:'개천절' }, { holiday_date:'2027-10-04', name:'대체공휴일 (개천절)' }, { holiday_date:'2027-10-09', name:'한글날' }, { holiday_date:'2027-10-11', name:'대체공휴일 (한글날)' }, { holiday_date:'2027-12-25', name:'성탄절' }, { holiday_date:'2027-12-27', name:'대체공휴일 (성탄절)' }],
    project_audit_log: [],
    team_note_meetings: [],   // 포스트잇 모아 보기 한 번(알림 묶기, 2026-12-11)
    // 포스트잇(2026-12-10) — 가상 이름·내용. U1=김가람, ME=이나래, U3=박다온
    team_notes: (() => { const U1='22222222-2222-2222-2222-222222222222', U3='33333333-3333-3333-3333-333333333333';
      const ago = m => new Date(Date.now() - m*60000).toISOString();
      const n = (body, by, mAgo, o = {}) => ({ id:uuid(), body, created_by:by, updated_by:by, created_at:ago(mAgo), updated_at:ago(mAgo), pinned:false, status:'open', resolution:null, closed_at:null, closed_by:null, deleted_at:null, deleted_by:null, visibility:'team', shared_at:ago(mAgo), ...o });
      return [
        n('공용 디자인 파일: https://www.figma.com/files/team/0000/example\n회의실 예약은 지점 앱에서 (시청역 3층 B룸이 제일 조용함)', ME_UID, 60*24*30, { pinned:true }),
        n('견적 산출 기준 다시 볼 것 — 지난달부터 미팅 잡히는 비율이 줄었음', U1, 60*24*20, { id:'note-quote' }),
        n('가나다물류 유지보수 범위에 서버 비용이 들어가는지 계약서 확인 필요', ME_UID, 60*24 + 90),
        n('연말 휴가 미리 정하기 (12/24 ~ 1/2 사이 누가 언제 쉬는지)', U3, 60*24*3),
        n('새 노트북 지급 기준 얘기해요\n- 3년 넘은 것부터?\n- 한 대 예산 상한', U1, 120),
        n('시안 공유 방식이 고객사마다 섞여 있음: 디자인 파일 링크 vs PDF. 하나로 정하면 좋겠어요', U3, 40, { id:'note-share' }),
        n('라마바 예약앱 2차 견적 범위', ME_UID, 60*24*2, { status:'done', resolution:'관리자 화면은 2차로 미루고 1차만 견적', closed_at:ago(60*20), closed_by:U1 }),
        n('사무실 공기청정기 필터 교체 주기 정하기', U3, 60*24*9, { deleted_at:ago(60*24*2), deleted_by:U3, updated_by:U3 }),
        n('지난주 회의 메모 링크 모음', ME_UID, 60*24*12, { status:'done', closed_at:ago(60*24*10), closed_by:ME_UID, deleted_at:ago(60*24*3), deleted_by:U1 }),
        n('주간 회의 따로 잡을지', U3, 60*24*6, { status:'done', resolution:null, closed_at:ago(60*20 + 5), closed_by:U1 }),
        // 나만 보기(2026-12-11): 적은 사람에게만 내려온다(아래 select 의 RLS 흉내)
        n('제안서 초안 목차 다시 짜기 — 정리되면 팀에 공유', ME_UID, 60*5, { id:'note-mine-private', visibility:'private', shared_at:null }),
        n('박다온 개인 메모 — 이나래에게 보이면 안 됨', U3, 60*3, { id:'note-other-private', visibility:'private', shared_at:null }),
      ]; })(),
    team_note_comments: (() => { const U1='22222222-2222-2222-2222-222222222222', U3='33333333-3333-3333-3333-333333333333';
      const ago = m => new Date(Date.now() - m*60000).toISOString();
      const c = (note_id, body, by, mAgo) => ({ id:uuid(), note_id, body, created_by:by, created_at:ago(mAgo), deleted_at:null });
      return [
        c('note-quote', '지원금액 산출식 바꾼 시점이랑 겹치는지 같이 보면 좋겠어요', ME_UID, 60*24*18),
        c('note-quote', '월별 지원 수·미팅 수 뽑아 올게요', U1, 60*24*17),
        c('note-share', 'PDF 쪽에 한 표. 고객사가 링크 권한 때문에 못 여는 일이 있었음', U1, 20),
      ]; })(),
  };
  // 실제 DB처럼 새로고침해도 기기 등록은 남게 (테스트용)
  // QA: 이 탭 안에서는 새로고침해도 데이터 유지(sessionStorage). ?reset=1 이면 처음 데이터로.
  const QS = new URLSearchParams(location.search);
  let restored = false;
  if (QS.get('reset')) { try { sessionStorage.removeItem('__mockDB'); sessionStorage.removeItem('__qaCursor'); } catch (_) {}
    const u = new URL(location.href); u.searchParams.delete('reset'); u.searchParams.delete('empty'); history.replaceState(null, '', u.toString()); }
  else { try { const j = JSON.parse(sessionStorage.getItem('__mockDB')||'null'); if (j) { Object.keys(DB).forEach(k => delete DB[k]); Object.assign(DB, j); restored = true; } } catch (_) {} }
  const save = () => { try { sessionStorage.setItem('__mockDB', JSON.stringify(DB)); } catch (_) {} };
  window.addEventListener('pagehide', save); window.addEventListener('beforeunload', save);
  // ?demo=projects — 프로젝트 목록 날짜 칸(개발완료 예정일·무상 만료일) 눈으로 확인용 표본 (2026-11-06). 자동 시험(qa*)은 쓰지 않는다.
  //   무상 기준(일수): 개발완료일부터 180일, 계약금액 1,000만원 미만 90일, 2026-10-15 이전 계약은 일괄 180일(dashboard/src/maintenance.mjs). 날짜는 여는 날 기준.
  if (QS.get('demo') === 'projects' && !DB.wishket_projects.some(r => String(r.slug).startsWith('demo_'))) {
    const W = n => 'https://www.wishket.com/project/7' + n, base = { history:[], memo:null };
    DB.wishket_projects.push(...[
      { slug:'demo_dev_ok',      title:'[개발 중] 사내 예약 시스템 — 마감 20일 남음',          current_status:'in_progress',      budget:'1,500만원', start_date:day(-40), deadline:day(20) },
      { slug:'demo_dev_old',     title:'[개발 중] 예약 웹 — 500만원, 2026-04 계약(무상 기본 180일)', current_status:'in_progress', budget:'500만원', start_date:'2026-04-27', deadline:day(10), history:[{ date:'2026-04-16', status:'contracted', note:'' }, { date:'2026-04-27', status:'in_progress', note:'' }] },
      { slug:'demo_dev_small',   title:'[개발 중] 소개 사이트 — 700만원, 2026-10-20 계약(무상 기본 90일)', current_status:'in_progress', budget:'700만원', start_date:'2026-10-21', deadline:day(10), history:[{ date:'2026-10-20', status:'contracted', note:'' }, { date:'2026-10-21', status:'in_progress', note:'' }] },
      { slug:'demo_dev_late',    title:'[개발 중] 재고 관리 앱 — 마감 3일 지남',               current_status:'in_progress',      budget:'900만원',   start_date:day(-60), deadline:day(-3) },
      { slug:'demo_dev_none',    title:'[개발 중] 설문 플랫폼 — 마감일 없음',                  current_status:'in_progress',      budget:'1,200만원' },
      { slug:'demo_mf_soon',     title:'[무상] 시설 점검 앱 — 700만원, 곧 만료(90일)',         current_status:'maintenance_free', budget:'700만원',   start_date:day(-150), deadline:day(-80) },
      { slug:'demo_mf_ok',       title:'[무상] 교육 LMS — 1,800만원(180일)',                   current_status:'maintenance_free', budget:'1,800만원', start_date:day(-100), deadline:day(-10) },
      { slug:'demo_mf_trans',    title:'[무상] 뉴스레터 대시보드 — 개발완료일 미지정(계산 안 함)', current_status:'maintenance_free', budget:'500만원', history:[{ date:day(-200), status:'in_progress', note:'' }, { date:day(-30), status:'maintenance_free', note:'' }] },
      { slug:'demo_mf_manual',   title:'[무상] 쇼핑몰 리뉴얼 — 계약서 기간 직접 입력(1년)',      current_status:'maintenance_free', budget:'1,800만원', start_date:day(-90), deadline:day(-10), free_maint_until:day(355) },
      { slug:'demo_mf_legacy',   title:'[무상] 예약 관리 웹 — 500만원이지만 2026-10-15 이전 계약(180일)', current_status:'maintenance_free', budget:'500만원', deadline:day(-30), history:[{ date:'2026-04-16', status:'contracted', note:'' }, { date:day(-30), status:'maintenance_free', note:'' }] },
      { slug:'demo_mf_over',     title:'[무상] 워크북 웹 — 무상 기간 끝남',                    current_status:'maintenance_free', budget:'800만원',   start_date:day(-200), deadline:day(-120) },
      { slug:'demo_mf_nobudget', title:'[무상] 랜딩 페이지 — 금액 없음(기준 없음)',             current_status:'maintenance_free', budget:'',          start_date:day(-30), deadline:day(-15) },
      { slug:'demo_paid',        title:'[유상] 병원 홈페이지 — 개발완료일 그대로',               current_status:'maintenance_paid', budget:'1,000만원', deadline:day(-200) },
      { slug:'demo_deliv',       title:'[납품 완료] 포트폴리오 사이트 — 개발완료일 그대로',       current_status:'delivered',        budget:'60만원',    deadline:day(-50) },
    ].map((r, i) => ({ id:800 + i, created_at:`${day(-i)}T01:00:00Z`, wishket_url:W(i), ...base, ...r })));
  }
  // ?demo=visits — 결과물 방문 '발주처 유력 / 미확인 / 제외' 확인용 표본 (2026-12-25, qa50). 이름·IP 는 가상.
  if (QS.get('demo') === 'visits' && !DB.wishket_projects.some(r => r.slug === 'demo_visit_a')) {
    const T = (d, hm) => { const x = new Date(`${day(d)}T${hm}:00+09:00`); return x.toISOString(); };
    DB.wishket_projects.push(
      { id:900, slug:'demo_visit_a', portfolio_links:['https://firstpip.github.io/portfolio-showcase/demo_visit_a/portfolio-1/'], title:'[방문 표본] 가나다 물류 배차 관리 — 유력 1번·미확인 2번', current_status:'applied', wishket_url:'https://www.wishket.com/project/900', created_at:`${day(-3)}T01:00:00Z`, history:[{ date:day(-3), status:'applied', note:'' }], memo:null },
      { id:902, slug:'demo_visit_c', portfolio_links:[], title:'[방문 표본] 사아자 재고 앱 — 미확인만', current_status:'applied', wishket_url:'https://www.wishket.com/project/902', created_at:`${day(-3)}T01:00:00Z`, history:[{ date:day(-3), status:'applied', note:'' }], memo:null },
      { id:901, slug:'demo_visit_b', portfolio_links:['https://firstpip.github.io/portfolio-showcase/demo_visit_b/portfolio-1/'], title:'[방문 표본] 라마바 예약 앱 — 열람 전 방문만(팀원 폰)', current_status:'applied', wishket_url:'https://www.wishket.com/project/901', created_at:`${day(-1)}T01:00:00Z`, history:[{ date:day(-1), status:'applied', note:'' }], memo:null });
    DB.proposal_views = [{ slug:'demo_visit_a', viewed_on:day(-2), viewed_at:T(-2, '10:00'), checked_at:T(0, '09:30') }, { slug:'demo_visit_c', viewed_on:day(-2), viewed_at:T(-2, '10:00'), checked_at:T(0, '09:30') }, { slug:'demo_visit_b', viewed_on:null, viewed_at:null, checked_at:T(0, '09:30') }];
    const IPH = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Version/26.5 Mobile Safari/604.1', WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/157.0 Safari/537.36';
    const v = (slug, t, o) => ({ id:uuid(), slug, portfolio:1, session_id:uuid(), ip_hash:'h1', ua:WIN, viewport:'1920x911', lang:'ko-KR', tz:'Asia/Seoul', referrer_origin:'https://www.wishket.com', created_at:t, last_seen_at:t, dwell_ms:38000, max_scroll_pct:100, interactions:12, is_bot:false, is_automation:false, is_internal:false, ...o });
    DB.showcase_visits = [
      v('demo_visit_a', T(-2, '10:01')), v('demo_visit_a', T(-2, '10:02'), { portfolio:2, referrer_origin:'https://firstpip.github.io' }),
      v('demo_visit_a', T(-1, '15:20'), { ip_hash:'h2', dwell_ms:2000, interactions:0, referrer_origin:null }),
      v('demo_visit_a', T(0, '08:27'), { ip_hash:'h3', ua:IPH, viewport:'393x651', referrer_origin:'https://pf.kakao.com' }),
      v('demo_visit_a', T(-3, '13:00'), { ip_hash:'h4', ua:IPH, viewport:'393x651', referrer_origin:null }),
      v('demo_visit_a', T(-1, '11:00'), { ip_hash:'h5', tz:'Asia/Shanghai', dwell_ms:0, interactions:0, referrer_origin:null }),
      v('demo_visit_a', T(-1, '11:55'), { ip_hash:'h6' }), v('demo_visit_a', T(-1, '11:50'), { ip_hash:'h6', ua:'HeadlessChrome', is_automation:true }),
      v('demo_visit_a', T(-2, '09:00'), { ip_hash:'h7', is_internal:true }),
      v('demo_visit_c', T(-1, '16:00'), { ip_hash:'h9', referrer_origin:null }),
      v('demo_visit_b', T(-1, '18:13'), { ip_hash:'h8', ua:IPH, viewport:'393x651', referrer_origin:null }),
    ];
  }
  // QA: ?as=1,2,3… 로 로그인한 사람 바꾸기(팀원 목록 순서). 기본은 2번(이나래)
  const AS = Number(QS.get('as') || 0);
  const curUid = () => (AS && DB.team_members[AS-1]?.user_id) || ME_UID;
  const CAL = ['team_work_routines','team_work_overrides','member_work_overrides','team_leaves','calendar_events'];
  const UNIQUE = { team_work_routines:['valid_from'], team_work_overrides:['work_date'], member_work_overrides:['member_id','work_date'] };
  const listeners = [];
  let actor = ME_UID;
  // 실제 Supabase 처럼 바뀐 행(new·old)을 같이 보낸다 — 워크룸 본체는 payload.new 로 목록을 고친다 (2026-11-06)
  const emit = (table, eventType, row, old) => { const n = row ? JSON.parse(JSON.stringify(row)) : {}, o = old ? JSON.parse(JSON.stringify(old)) : {}; setTimeout(() => listeners.filter(l => !l.table || l.table===table).forEach(l => l.fn({ eventType, table, new:n, old:o })), 10); };
  const audit = (table, op, before, after) => { if (!CAL.includes(table) && table!=='wishket_projects') return; DB.project_audit_log.push({ id:DB.project_audit_log.length+1, at:iso(), table_name:table, op, row_pk:(after||before).id, actor_id:actor, actor_email: actor===ME_UID?'qa@example.test':'other@example.test', before: before?JSON.parse(JSON.stringify(before)):null, after: after?JSON.parse(JSON.stringify(after)):null }); };
  const err = (code, message) => ({ data:null, error:{ code, message } });
  // 포스트잇 트리거 흉내 (migrations/20261210120000_team_notes.sql tg_team_notes_guard 와 같은 규칙)
  function notesGuard(next, before){
    if (!before) { if (next.created_by !== actor) return err('42501','다른 사람 이름으로 적을 수 없습니다'); }
    else if (actor !== before.created_by && (next.body !== before.body || !!next.pinned !== !!before.pinned || (next.visibility||'team') !== (before.visibility||'team'))) return err('42501','내용·고정·공개 범위는 적은 사람만 바꿀 수 있습니다');
    // 공개 범위(migrations/20261211120000_team_notes_private.sql): 팀→나만은 남 댓글 없을 때만, shared_at 은 서버가 정함
    next.visibility = next.visibility || 'team';
    if (!before) next.shared_at = next.visibility === 'team' ? iso() : null;
    else if (next.visibility !== (before.visibility||'team')) {
      if (next.visibility === 'private' && DB.team_note_comments.some(c => c.note_id === before.id && !c.deleted_at && c.created_by !== before.created_by)) return err('42501','다른 사람이 댓글을 단 포스트잇은 나만 보기로 바꿀 수 없습니다');
      next.shared_at = next.visibility === 'team' ? iso() : null;
    } else next.shared_at = before.shared_at;
    // 지운 사람은 서버가 정한다(트리거와 같게)
    if (!next.deleted_at) next.deleted_by = null; else if (!before || !before.deleted_at) next.deleted_by = actor; else next.deleted_by = before.deleted_by;
    if (!next.body || !String(next.body).trim() || next.body.length > 2000) return err('23514','team_notes_body_check');
    next.pinned = !!next.pinned; next.status = next.status || 'open'; if (next.deleted_at === undefined) next.deleted_at = null;
    if (next.status === 'open') { next.closed_at = null; next.closed_by = null; next.resolution = null; next.meeting_id = null; }
    else if (!before || before.status !== next.status) { next.closed_at = iso(); next.closed_by = actor; }
    else { next.closed_at = before.closed_at; next.closed_by = before.closed_by; }
    if (next.resolution === undefined) next.resolution = null;
    return null;
  }
  // 댓글 트리거 흉내 (tg_team_note_comments_guard): 적은 사람만 지우기, 내용은 고칠 수 없음
  function commentGuard(next, before){
    if (!before) { if (next.created_by !== actor) return err('42501','다른 사람 이름으로 적을 수 없습니다'); if (!next.body || !String(next.body).trim() || next.body.length > 300) return err('23514','team_note_comments_body_check'); next.deleted_at = null; return null; }
    if (next.body !== before.body || next.note_id !== before.note_id) return err('42501','댓글은 고칠 수 없습니다');
    if (actor !== before.created_by) return err('42501','댓글은 적은 사람만 지울 수 있습니다');
    delete next.updated_at; delete next.updated_by; return null;
  }
  function check(table, row, selfId){
    if (table==='team_leaves' && !row.deleted_at) {
      if (row.to_date < row.from_date) return err('23514','tl_range');
      if (DB.team_leaves.some(l => l.id!==selfId && !l.deleted_at && l.member_id===row.member_id && l.from_date<=row.to_date && l.to_date>=row.from_date)) return err('23P01','같은 기간에 이미 등록된 휴가가 있습니다');
    }
    if (table==='calendar_events' && row.end_time && row.start_time && row.end_time <= row.start_time) return err('23514','ce_end_after');
    const u = UNIQUE[table]; if (u && DB[table].some(r => r.id!==selfId && u.every(c => r[c]===row[c]))) return 'dup';
    return null;
  }
  // PostgREST or=(…) 논리식 해석 (and/or 중첩, eq/gte/lte/gt/lt/is, not.)
  const splitTop = s => { const out=[]; let d=0, cur=''; for (const ch of s){ if (ch==='(') d++; if (ch===')') d--; if (ch===',' && d===0){ out.push(cur); cur=''; } else cur+=ch; } if (cur) out.push(cur); return out; };
  const cond = p => { const [col, ...rest] = p.split('.'); let neg=false; if (rest[0]==='not'){ neg=true; rest.shift(); } const op=rest[0], v=rest.slice(1).join('.');
    const f = r => { const x = r[col] ?? null; switch(op){ case 'is': return v==='null' ? x===null : String(x)===v; case 'eq': return String(x)===v; case 'gte': return x!==null && x>=v; case 'lte': return x!==null && x<=v; case 'gt': return x!==null && x>v; case 'lt': return x!==null && x<v; default: throw new Error('mock: 모르는 연산자 '+op); } };
    return neg ? r => !f(r) : f; };
  const logic = (kind, s) => { const ps = splitTop(s).map(p => { const m = p.match(/^(and|or)\((.*)\)$/); return m ? logic(m[1], m[2]) : cond(p); }); return kind==='and' ? r => ps.every(f=>f(r)) : r => ps.some(f=>f(r)); };
  class Q {
    constructor(t){ this.t=t; this.f=[]; this.op='select'; this._order=null; this._limit=null; }
    select(){ if (this.op==='select') this.op='select'; return this; }
    eq(c,v){ this.f.push(r => r[c]===v); return this; } neq(c,v){ this.f.push(r => r[c]!==v); return this; }
    is(c,v){ this.f.push(r => (r[c]??null)===v); return this; } not(c,op,v){ if (op==='is') this.f.push(r => (r[c]??null)!==v); else this.f.push(r => r[c]!==v); return this; } in(c,vs){ this.f.push(r => vs.includes(r[c])); return this; }
    gte(c,v){ this.f.push(r => r[c]>=v); return this; } lte(c,v){ this.f.push(r => r[c]<=v); return this; }
    or(expr){ this.f.push(logic('or', expr)); this._or=expr; return this; }
    order(c,o){ (this._orders ||= []).push([c, o?.ascending!==false]); return this; } limit(n){ this._limit=n; return this; }
    range(a,b){ this._range=[a,b]; return this; }
    single(){ this._single=true; return this; } maybeSingle(){ this._single=true; return this; }
    insert(v){ this.op='insert'; this.v=Array.isArray(v)?v:[v]; return this; }
    update(v){ this.op='update'; this.v=v; return this; }
    upsert(v,o){ this.op='upsert'; this.v=Array.isArray(v)?v:[v]; this.oc=(o?.onConflict||'id').split(','); return this; }
    delete(){ this.op='delete'; return this; }
    // ?lat=800 → 읽기마다 800ms 지연 (느린 네트워크에서 '불러오는 중'·다시 들어올 때 즉시 표시 확인용)
    then(res, rej){ const lat = this.op==='select' ? Number(QS.get('lat')||0) : 0; return (lat ? new Promise(r => setTimeout(r, lat)) : Promise.resolve()).then(() => this.exec()).then(res, rej); }
    exec(){
      const t = this.t; if (!DB[t]) DB[t] = [];
      const rows = DB[t];
      // RLS 흉내(나만 보기): 남의 개인 메모·그 댓글은 보이지도 고쳐지지도 않는다
      const hidden = r => (t==='team_notes' && r.visibility==='private' && r.created_by!==actor) || (t==='team_note_comments' && DB.team_notes.some(n => n.id===r.note_id && n.visibility==='private' && n.created_by!==actor));
      const match = r => !hidden(r) && this.f.every(f => f(r));
      if (this.op==='select') { (window.__mock.q ||= []).push(t); let out = rows.filter(match); if (this._orders) out = [...out].sort((x,y) => { for (const [c,a] of this._orders) { const d = (x[c]>y[c]?1:x[c]<y[c]?-1:0)*(a?1:-1); if (d) return d; } return 0; });
        // 실제 서버처럼 한 번에 최대 1000행 (limit·range 와 상관없이)
        if (this._range) out = out.slice(this._range[0], this._range[1]+1); if (this._limit) out = out.slice(0,this._limit); if (!this._single) out = out.slice(0, 1000); (window.__mock.rows ||= {})[t] = out.map(r=>r.title||r.work_date||r.from_date||r.id); return { data: JSON.parse(JSON.stringify(this._single ? out[0]||null : out)), error:null }; }
      if (this.op==='insert' || this.op==='upsert') {
        const out = [];
        for (const v of this.v) {
          const ex = this.op==='upsert' ? rows.find(r => this.oc.every(c => r[c]===v[c])) : null;
          if (ex) { const before = { ...ex }; const next = { ...ex, ...v, updated_at:iso(), updated_by:actor }; const c = check(t, next, ex.id); if (c && c!=='dup') return c; Object.assign(ex, next); audit(t,'UPDATE',before,ex); out.push(ex); emit(t,'UPDATE',ex,before); continue; }
          const row = { id:uuid(), created_at:iso(), updated_at:iso(), created_by:actor, updated_by:actor, exdates:t==='calendar_events'?[]:undefined, ...v };
          const c = check(t, row, row.id); if (c==='dup') return err('23505','duplicate key'); if (c) return c;
          if (t==='team_notes') { const g = notesGuard(row, null); if (g) return g; }
          if (t==='team_note_comments') { const g = commentGuard(row, null); if (g) return g; }
          rows.push(row); audit(t,'INSERT',null,row); out.push(row); emit(t,'INSERT',row);
        }
        return { data: JSON.parse(JSON.stringify(this._single ? out[0] || null : out)), error:null };   // .single() 이면 한 행(실제 서버와 같게)
      }
      if (this.op==='update') { const hit = rows.filter(match); for (const r of hit) { const before={...r}; const next = { ...r, ...this.v, updated_at:iso(), updated_by:actor }; const c = check(t, next, r.id); if (c==='dup') return err('23505','duplicate key'); if (c) return c; if (t==='team_notes') { const g = notesGuard(next, before); if (g) return g; } if (t==='team_note_comments') { const g = commentGuard(next, before); if (g) return g; } Object.assign(r, next); audit(t,'UPDATE',before,r); emit(t,'UPDATE',r,before); } return { data:hit, error:null }; }
      if (this.op==='delete') { const hit = rows.filter(match); DB[t] = rows.filter(r => !match(r)); hit.forEach(r => { audit(t,'DELETE',r,null); emit(t,'DELETE',null,r); }); return { data:hit, error:null }; }
    }
  }
  const sessionOf = () => { const uid = curUid(); actor = uid; return { user:{ id:uid, email:(DB.team_members.find(m=>m.user_id===uid)?.name||'qa')+'@example.test', app_metadata:{ role:'admin' }, user_metadata:{} } }; };
  window.supabase = { createClient: () => ({
    from: t => new Q(t),
    rpc: async (fn, args) => {
      if (fn === 'register_push_subscription') {
        const T = DB.push_subscriptions || (DB.push_subscriptions = []);
        const me = DB.team_members.find(m => m.user_id === actor);
        let r = T.find(x => x.endpoint === args.p_endpoint);
        if (r && r.user_id !== actor) { DB.push_subscriptions = T.filter(x => x !== r); r = null; }
        if (!r) { r = { id:uuid(), user_id:actor, endpoint:args.p_endpoint, lead_minutes:30, morning_brief:true, change_alerts:true, notes_alerts:true, fail_count:0, created_at:iso() }; DB.push_subscriptions.push(r); }
        Object.assign(r, { member_id: me?.id || null, p256dh:args.p_p256dh, auth:args.p_auth, platform:args.p_platform, user_agent:args.p_user_agent, updated_at:iso() });
        return { data: JSON.parse(JSON.stringify(r)), error:null };
      }
      // 반복 나누기(2026-11-06): 새 일정 INSERT + 원래 반복 UPDATE 를 한 번에. __mock.failSplit 이면 아무것도 쓰지 않고 실패(트랜잭션 롤백 흉내)
      if (fn === 'calendar_split_event') {
        if (window.__mock.failSplit) return err('08006', 'connection failure');
        if (!DB.calendar_events.some(r => r.id === args.p_parent && !r.deleted_at)) return err('P0002', '나눌 반복 일정을 찾지 못했습니다');
        const ins = await new Q('calendar_events').insert(args.p_row);
        if (ins.error) return ins;
        const patch = { exdates: args.p_parent_exdates || [], change_note: args.p_parent_note };
        if (args.p_parent_until) patch.repeat_until = args.p_parent_until;
        const up = await new Q('calendar_events').update(patch).eq('id', args.p_parent);
        if (up.error) return up;
        (window.__mock.splits ||= []).push(args);
        return { data: DB.calendar_events[DB.calendar_events.length - 1].id, error:null };
      }
      // 상태 변경(2026-11-10): 운영 append_project_history 와 같게 — 이력 항목 날짜는 오늘(KST), 허용된 칸만 바꾸고 바뀐 행을 돌려준다
      if (fn === 'append_project_history') {
        const r = DB.wishket_projects.find(x => x.slug === args.p_slug);
        if (!r) return { data:null, error:null };
        const ALLOWED = ['assigned_manager','assigned_main','assigned_sub','meeting_at','meeting_type','meeting_place','meeting_end_at','meeting_auto_out','current_status','start_date','deadline'];
        const patch = { history: [...(r.history || []), ...(args.p_entries || []).map(e => ({ ...e, date: day(0) }))] };
        for (const k of ALLOWED) if (args.p_fields && k in args.p_fields) patch[k] = args.p_fields[k];
        // 운영 RPC 와 같게(2026-11-23): meeting_at 을 바꾸면서 끝나는 시각을 안 보내면 비운다
        if (args.p_fields && 'meeting_at' in args.p_fields && !('meeting_end_at' in args.p_fields)) patch.meeting_end_at = null;
        const up = await new Q('wishket_projects').update(patch).eq('slug', args.p_slug);
        if (up.error) return up;
        (window.__mock.appends ||= []).push(args);
        return { data: JSON.parse(JSON.stringify(r)), error:null };
      }
      // 알림 서버 상태: 테스트가 페이지를 열기 전에 window.__qaHeartbeat 로 정할 수 있다(QA 패널·점검용)
      if (fn === 'calendar_push_status') return { data: window.__mock.heartbeat || window.__qaHeartbeat || null, error:null };
      return { data:0, error:null };
    },
    functions: { invoke: async (name, o) => { (window.__mock.invokes ||= []).push({ name, body:o?.body }); return name === 'calendar-push' && o?.body?.test ? { data:{ sent:(DB.push_subscriptions||[]).filter(x=>x.user_id===actor && (!o.body.endpoint || x.endpoint===o.body.endpoint)).length, failed:0 }, error:null } : { data:null, error:null }; } },
    channel: () => { const ch = { on(_e, o, fn){ listeners.push({ table:o?.table, fn }); return ch; }, subscribe(cb){ if (cb) { (window.__mock.chan ||= []).push(cb); cb('SUBSCRIBED'); } return ch; } }; return ch; },
    removeChannel: () => {},
    auth: { getSession: async () => ({ data:{ session: sessionOf() } }), onAuthStateChange: () => ({ data:{ subscription:{ unsubscribe(){} } } }), signOut: async () => ({}) },
  }) };
  // 테스트에서 다른 사람이 바꾼 상황을 만들 때 쓰는 손잡이
  window.__mock = { restored, save, DB, M1, M2, M3, day, wday, nextDow, asOther(fn, uid = '33333333-3333-3333-3333-333333333333'){ const prev = actor; actor = uid; try { return fn(); } finally { actor = prev; } }, from: t => new Q(t), emit };
})();
