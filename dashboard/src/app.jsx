import { CalendarPage, CalendarToday, openPushSheet } from './calendar.jsx';
import { NotesPage, useNotesBadge } from './notes.jsx';
// 날짜 규칙(한국 달력일) — 'YYYY-MM-DD' 를 만들거나 비교하는 코드는 전부 이 모듈을 쓴다 (src/dates.mjs 머리말 참조)
import { runMove } from './move.mjs';
import { installKeyboardFit } from './keyboard.mjs';
import { freeMaintInfo, freeMaintDefault, freeMaintInitialChoice, freeMaintUntilToStore, addFreeDays, parseFreeDays, FREE_MAINT_PRESETS, FREE_MAINT_SMALL_LIMIT, FREE_MAINT_MAX_DAYS } from './maintenance.mjs';
import { kstParts, kstToIso, kstDateStr, kstStartOfDay, isYmd, addDaysYmd, daysBetweenYmd, daysBetweenKst, scheduleFrom } from './dates.mjs';
import { visitSessions, buildCross } from './visits.mjs';
import { markTeamOpen } from './demolink.mjs';
import { formatMeetingAt, sameInstant, latestMeetingMemo, meetingTypeLabel, planMeetingSave, planMeetingDelete, meetingIsOut } from './meeting.mjs';
import { planMeetingLoc, applyMeetingLoc, teamAt, officeOfPlace, changeText, fmtDay, OFFICE_LABEL } from './meetloc.mjs';
import { PAID_TERM_PRESETS, PAID_MAX_MONTHS, paidUntil, parsePaidMonths, feeLabel, feeOther, termLabel, suggestedAnnual, paidMaintInfo, paidBadge, defaultPaidStart, planPaidMaint, renewalDraft } from './paidmaint.mjs';
const { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } = React;

// ─── Supabase ───
const SUPABASE_URL = 'https://ucwtmheysdrgrmeaubuy.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVjd3RtaGV5c2RyZ3JtZWF1YnV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUxMDczOTUsImV4cCI6MjA5MDY4MzM5NX0.C1SaCMLXhNSlDtnPsFcF0Cb1K0ZTITmBnma0nwg2_Uw';
if (!window.supabase) {
  document.getElementById('root').innerHTML = '<div style="color:#e17055;padding:3rem;text-align:center;font-family:sans-serif"><h2>Supabase SDK 로드 실패</h2><p>브라우저를 새로고침하거나 광고 차단기를 확인해주세요.</p></div>';
  throw new Error('Supabase SDK not loaded');
}
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);
// 로그아웃할 때 이 기기의 캘린더 알림 구독도 끊는다 — 공용 PC 등에서 로그아웃한 뒤에도 팀 일정·근무지 알림이 뜨지 않게 (2026-11-03)
// 서버(PostgREST)는 요청한 limit 과 상관없이 한 번에 최대 1000행만 준다 — .limit(20000) 은 조용히 1000행에서 잘린다.
//   받은 만큼 offset 을 옮겨 가며 빈 쪽이 올 때까지(또는 max 까지) 나눠 읽는다. 서버 한도가 바뀌어도 맞게 (2026-11-05)
async function selectAll(build, max = 20000) {
  const out = [];
  while (out.length < max) {
    const { data, error } = await build().range(out.length, Math.min(out.length + 999, max - 1));
    if (error) return { data: null, error };
    if (!data || !data.length) break;
    out.push(...data);
  }
  return { data: out, error: null };
}

async function signOutClean() {
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.();
    const sub = await reg?.pushManager?.getSubscription();
    if (sub) { await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); }
  } catch (e) { console.warn('알림 구독 해제 실패:', e); }
  await supabase.auth.signOut();
}
const TABLE = 'wishket_projects';
const TEAM_TABLE = 'team_members';
const MILESTONES_TABLE = 'project_milestones';
// 결과물(쇼케이스) 방문 + 위시켓 '지원서 열람' (2026-10-21, migration 20261021120000_showcase_visits)
const VISITS_TABLE = 'showcase_visits';
const VISIT_SUMMARY_VIEW = 'showcase_visit_summary';
const PROPOSAL_VIEWS_TABLE = 'proposal_views';
const VisitCtx = React.createContext({ summary: {}, views: {}, visitsBySlug: {}, cross: {} });

// ─── Constants ───
const STATUS_META = {
  generated:    { label: '생성 완료',    emoji: '📥', color: '#636e72' },
  applied:      { label: '지원 완료',    emoji: '📤', color: '#6c5ce7' },
  interview:    { label: '미팅 예정',    emoji: '📅', color: '#fdcb6e' },
  meeting_done: { label: '미팅 완료',    emoji: '🤝', color: '#74b9ff' },
  won:          { label: '계약 논의 중', emoji: '💬', color: '#00b894' }, // (구)수주 성공+계약 완료 통합
  contracted:   { label: '계약 완료',  emoji: '📝', color: '#0984e3' }, // legacy: won으로 통합됨 — 과거 history 표시용으로만 유지
  in_progress:  { label: '개발 중',    emoji: '⚙️',  color: '#a29bfe' },
  maintenance_free: { label: '유지보수 (무상)', emoji: '🔧', color: '#f39c12' },
  maintenance_paid: { label: '유지보수 (유상)', emoji: '🛠️', color: '#e84393' },
  delivered:    { label: '납품 완료',  emoji: '📦', color: '#be2edd' },
  settled:      { label: '정산 완료',  emoji: '✅', color: '#00cec9' },
  lost:         { label: '미선정',     emoji: '❌', color: '#e17055' },
};
const STATUS_ORDER = ['generated','applied','interview','meeting_done','won','in_progress','maintenance_free','maintenance_paid','delivered','settled'];
const POST_WON = ['in_progress','maintenance_free','maintenance_paid','delivered','settled']; // stats: 계약 논의(won) 후 진행 단계
// 수주 성공으로 세는 상태 — 퍼널·월별 차트·예산 구간·KPI 가 모두 이 하나를 쓴다 (기준 불일치 방지, 2026-09-20)
const SECURED_STATUSES = ['won', ...POST_WON];
// 전환율 분모 — '미팅 완료' 이후만. 아직 미팅을 하지 않은 '미팅 예정'은 결과가 나오지 않아 제외한다.
const MEETING_REACHED_STATUSES = ['meeting_done', ...SECURED_STATUSES];
const HAS_MILESTONES = ['won','in_progress','maintenance_free','maintenance_paid','delivered','settled']; // 마일스톤 트래커 노출 대상
const ACTIVE_WORK = ['won','in_progress']; // 상단 '내 담당 프로젝트' 카드 노출 대상 — 납품·정산 완료 제외
const POST_DEV = ['maintenance_free','maintenance_paid','delivered','settled']; // 개발 종료 후 상태 — 주차 진행/마감 초과 등 실시간 일정 표시 숨김
// 목록의 날짜 칸은 상태마다 다른 날짜를 보인다 (2026-11-06 사용자 요청):
//   개발 중 → 개발완료(예정)일(마감일) · 유지보수(무상) → 무상 만료일(src/maintenance.mjs) · 그 밖의 개발 종료 → 개발완료일 · 나머지 → 미팅일
// 유지보수(유상)는 개발완료일 대신 유지보수 계약 만료일 (2026-11-24, src/paidmaint.mjs)
const dateColKind = (status) => status === 'in_progress' ? 'dev_due' : status === 'maintenance_free' ? 'free_until' : status === 'maintenance_paid' ? 'paid_until' : POST_DEV.includes(status) ? 'dev_done' : 'meeting';
const dateColLabel = (filter) => filter === 'all' ? '일정' : ({ dev_due:'개발완료일', free_until:'무상 만료일', paid_until:'계약만료일', dev_done:'개발완료일', meeting:'미팅일' })[dateColKind(filter)];
const paidMaintOf = (r) => paidMaintInfo(r, kstDateStr());
const freeMaintOf = (r) => freeMaintInfo(r, parseBudgetNum(r.budget), kstDateStr());
const dateSortValue = (r) => { const k = dateColKind(r.current_status); return (k === 'free_until' ? freeMaintOf(r).until : k === 'paid_until' ? paidMaintOf(r).until : k === 'meeting' ? r.meeting_at : r.deadline) || ''; };
// 무상 만료일 배지 문구 — 기간 중엔 '무상 중', 30일 이내 '만료 임박', 지나면 '무상 만료' (2026-11-10)
const freeMaintBadge = (left) => left < 0 ? '무상 만료' : left <= 30 ? '만료 임박' : '무상 중';
// 남은 날: D-n · 오늘 · n일 지남(초과)
const dLeftLabel = (n, past = '지남') => n == null ? '' : n < 0 ? `${-n}일 ${past}` : n === 0 ? '오늘' : `D-${n}`;
// 무상 만료일이 어떻게 정해졌는지 (목록 칸 툴팁·정보 탭 안내)
const freeMaintWhy = (fm, manwon) => {
  const rule = fm.legacy ? `${fm.contractDate} 계약 — 2026-10-15 이전 계약은 금액과 상관없이 180일`
    : `계약금액 ${manwon.toLocaleString('ko-KR')}만원 · 1,000만원 ${manwon < FREE_MAINT_SMALL_LIMIT ? '미만' : '이상'}`;
  const calc = fm.auto ? `개발완료일 ${fm.base} + ${fm.term}일 (${rule})` : null;
  if (fm.manual) return `직접 입력한 날짜${calc ? ` — 회사 기준으로는 ${fm.auto} (${calc})` : ''}`;
  if (calc) return `회사 기준: ${calc}`;
  return !fm.base ? FREE_MAINT_NO_DONE_MSG
    : '계약금액(예산)이 없어 무상 기간을 정할 수 없습니다 — 정보 탭에서 금액이나 무상 만료일을 입력하세요';
};
// 개발완료일이 없으면 무상 만료일을 계산하지 않는다(상태 바꾼 날로 짐작하지 않음, 2026-11-10) — 목록·정보 탭 안내
const FREE_MAINT_NO_DONE_MSG = '개발완료일이 지정되지 않아 무상 만료일을 계산할 수 없습니다 — 프로젝트를 열어 정보 탭 「개발완료일」에 실제로 개발이 끝난 날을 입력하세요';
// 무상 만료일을 못 정할 때 목록 칸 표시: 개발완료일 없음 → '개발완료일 미지정', 금액 없음 → '금액 없음'
const freeMaintMissing = (fm) => !fm.base ? '개발완료일 미지정' : '계약금액 없음';
// 무상 만료일 직접 고치는 칸을 보일 상태 — 개발 중(계약서에 기간이 따로 있으면 미리 입력)·유지보수(무상)
const FREE_MAINT_EDIT = ['in_progress', 'maintenance_free'];
// 능동(계약~정산) 상태 — 일괄삭제에서 제외 + DB 트리거/엣지함수 보호 대상과 동일하게 유지.
// (단일 '프로젝트 삭제'는 슬러그 입력 확인 후 force로 이 보호를 의도적으로 우회한다.)
const PROTECTED_DELETE_STATUSES = ['won','contracted','in_progress','maintenance_free','maintenance_paid','delivered','settled'];
// ─── 위시켓 수수료 차감 — '계약 논의 중'(won) 이후 상태에서 예산 대신 표시하는 계약대금(부가세 제외) ───
// 수수료: 지원가 500만원 이하 25% / 500만원 초과 20% → 차감액 (부가세 별도, 표시 금액은 부가세 제외)
// ⚠️ DB의 budget은 원본(지원가)을 그대로 보존 — 저장값 변환 금지, 표시 시점에만 계산 (통계 왜곡·상태 되돌림 오염 방지)
const CONTRACT_NET_STATUSES = ['won', ...POST_WON];
const wishketFeeRate = (manwon) => manwon <= 500 ? 0.25 : 0.20;
const contractNet = (manwon) => manwon > 0 ? Math.round(manwon * (1 - wishketFeeRate(manwon)) * 10) / 10 : 0; // 0.1만원 단위, 부가세 제외
const fmtManwon = (n) => n.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
// 위시켓 외 직계약은 수수료 미적용 — 기록 금액 그대로가 계약대금.
//  ① wishket_url 자체가 없거나, ② direct_contract=true (위시켓 공고 URL은 참고로 남기되
//     위시켓 외 경로로 직접 계약한 건 — 편집 모달의 '직계약' 체크박스로 토글).
const isDirectContract = (p) => p.direct_contract === true || !p.wishket_url;
const projectNet = (p) => { const bn = parseBudgetNum(p.budget); return isDirectContract(p) ? bn : contractNet(bn); };
// 우리 쇼케이스 배포 링크 패턴 — [1]=slug, [2]=portfolio-N (배포까지 삭제 버튼 노출 판별용)
const SHOWCASE_LINK_RE = /^https?:\/\/firstpip\.github\.io\/portfolio-showcase\/([^/]+)\/(portfolio-\d+)\/?$/i;
// 위시켓 공고 URL — 자동정리·cascade·중복 보호가 전부 이 URL 의 공고 id 로 매칭하므로, 위시켓 건(직계약 아님)으로
// 등록할 땐 id 가 뽑히는 형식이어야 한다. (wishket-portfolio-system extractProjectId 와 같은 패턴)
const WISHKET_PROJECT_URL_RE = /wishket\.com\/project\/(?:view\/)?\d+/i;
// 담당 컬럼·담당 필터·멤버 바의 단일 소스. 필터별로 노출/매칭할 담당 역할을 정의한다.
// role.statuses 가 있으면 해당 행 상태에서만 그 역할이 적용됨('전체' 뷰의 행별 구분용).
// - '전체'        : PM(수주 후 건) + 미팅 주(미팅예정 건만)
// - 수주 후        : PM(assigned_manager)
// - 미팅예정/완료  : 미팅 주(main)/보조(sub)
// - 생성/지원      : 미배정 → 빈 배열(컬럼·필터 숨김)
const assignRolesFor = (f) => {
  if (f === 'all') return [
    { field:'assigned_manager', label:'PM',   statuses: HAS_MILESTONES },
    { field:'assigned_main',    label:'미팅', statuses: ['interview'] },
  ];
  if (HAS_MILESTONES.includes(f)) return [{ field:'assigned_manager', label:'PM' }];
  if (f === 'interview' || f === 'meeting_done') return [
    { field:'assigned_main', label:'주' },
    { field:'assigned_sub',  label:'부' },
  ];
  return [];
};
const roleAppliesToRow = (role, row) => !role.statuses || role.statuses.includes(row.current_status);
const assignColLabel = (f) => f === 'all' ? '담당' : (HAS_MILESTONES.includes(f) ? '담당 (PM)' : '담당 (미팅)');
// 미선정/삭제는 별도의 '미선정·프로젝트 삭제' 버튼으로 처리 — 상태 전환에는 포함하지 않음.
const TRANSITION_TARGETS = {
  generated:   ['applied'],
  applied:     ['interview'],
  interview:   ['meeting_done'],
  meeting_done:['interview','won'],
  won:         ['in_progress'],
  // 개발 중 → 유지보수(무상)/유지보수(유상)/납품 완료 수동 선택 가능.
  // 유지보수(무상)·유지보수(유상)·납품 완료 3개 상태는 서로 자유롭게 전환 가능.
  // 납품 완료 → 정산 완료 전환은 불필요하여 제외 (기존 settled 데이터 표시는 유지).
  in_progress:      ['maintenance_free','maintenance_paid','delivered'],
  maintenance_free: ['maintenance_paid','delivered'],
  maintenance_paid: ['maintenance_free','delivered'],
  delivered:        ['maintenance_free','maintenance_paid'],
  settled:     [],
};
// 직거래(위시켓 외) 프로젝트는 미팅 없이 계약까지 가는 경우가 있어 '지원 완료'에서 미팅 완료·계약 논의 중으로
// 바로 갈 수 있다. 위시켓 건은 미팅을 거쳐야 계약이 성립하므로 기본 표를 그대로 쓴다 (2026-10-01).
// '미팅 예정' 진입의 미팅 일시 필수 가드(handleSave)는 직거래에도 그대로 적용된다.
const DIRECT_APPLIED_TARGETS = ['interview','meeting_done','won'];
const transitionTargetsFor = (p) => (p.current_status === 'applied' && isDirectContract(p)) ? DIRECT_APPLIED_TARGETS : (TRANSITION_TARGETS[p.current_status] || []);
const MEETING_TYPES = [
  { key: 'video',    label: '화상', emoji: '💻' },
  { key: 'inperson', label: '대면', emoji: '🏢' },
  { key: 'phone',    label: '전화', emoji: '📞' },
];
const MEMBER_COLORS = ['#6c5ce7','#00b894','#e17055','#fdcb6e','#74b9ff','#fd79a8','#a29bfe','#00cec9'];

// ─── Button style helpers — 인라인 style 객체 중복 제거용 ───
const btn = {
  primary: (over={}) => ({ padding:'var(--space-2) var(--space-4)', borderRadius:'var(--radius-lg)',
    border:'none', background:'var(--accent)', color:'#fff', cursor:'pointer',
    fontSize:'var(--text-base)', fontWeight:600, ...over }),
  secondary: (over={}) => ({ padding:'var(--space-2) var(--space-3)', borderRadius:'var(--radius-lg)',
    border:'1px solid var(--border)', background:'transparent', color:'var(--text2)',
    cursor:'pointer', fontSize:'var(--text-base)', ...over }),
  ghost: (over={}) => ({ padding:'var(--space-2) var(--space-3)', borderRadius:'var(--radius-md)',
    border:'none', background:'transparent', color:'var(--text2)',
    cursor:'pointer', fontSize:'var(--text-base)', ...over }),
  danger: (over={}) => ({ padding:'var(--space-2) var(--space-3)', borderRadius:'var(--radius-lg)',
    border:'1px solid var(--surface-danger-mid)', background:'transparent', color:'var(--red)',
    cursor:'pointer', fontSize:'var(--text-base)', ...over }),
};

// ─── Milestones ───
const MILESTONE_STAGES = {
  planned:     { label: '예정',   color: '#636e72', emoji: '⚪' },
  in_progress: { label: '진행중', color: '#74b9ff', emoji: '🔵' },
  done:        { label: '완료',   color: '#00b894', emoji: '✅' },
};
const MILESTONE_STAGE_ORDER = ['planned','in_progress','done'];
const MILESTONE_TEMPLATES = {
  web_standard: {
    label: '웹 표준',
    phases: [
      { key: 'plan',    label: '기획 확정',  default_days: 3  },
      { key: 'design',  label: '디자인',     default_days: 7  },
      { key: 'publish', label: '퍼블리싱',   default_days: 5  },
      { key: 'front',   label: '프론트엔드', default_days: 10 },
      { key: 'back',    label: '백엔드',     default_days: 10 },
      { key: 'qa',      label: 'QA',         default_days: 3  },
      { key: 'deploy',  label: '배포',       default_days: 1  },
    ],
  },
};



// 착수일~마감일에서 전체 주차 산출 — getCurrentWeek와 동일한 산식(마감일이 속한 주차 = 전체 주차).
// 주차 계획(weekly_plan/마일스톤)이 없어도 착수·마감일만 있으면 주차 진행률을 보여주기 위한 fallback.
function totalWeeksBetween(startDate, deadline) {
  if (!startDate || !deadline) return 0;
  const d = daysBetween(startDate, deadline);
  return d >= 0 ? Math.floor(d / 7) + 1 : 0;
}

// 착수일 기준 현재 몇 주차인지 계산 (1-based, 착수 전이면 null)
function getCurrentWeek(startDate) {
  if (!isYmd(startDate)) return null;
  const diffDays = daysBetweenYmd(startDate, kstDateStr());   // 오늘(한국 달력일) − 착수일
  if (diffDays == null || diffDays < 0) return null;
  return Math.floor(diffDays / 7) + 1;
}

// ─── 반응형 — 640px 이하는 '모바일': 목록은 카드, 칸반은 1열, 모달은 바텀시트 (2026-09-18) ───
const MOBILE_MQ = '(max-width: 640px)';
function useMediaQuery(query) {
  const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false);
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    if (!window.matchMedia) return;
    const mql = window.matchMedia(query);
    const h = e => setMatches(e.matches);
    mql.addEventListener ? mql.addEventListener('change', h) : mql.addListener(h);
    setMatches(mql.matches);
    return () => { mql.removeEventListener ? mql.removeEventListener('change', h) : mql.removeListener(h); };
  }, [query]);
  return matches;
}

// ─── Theme ───
function useTheme() {
  const [theme, setThemeState] = useState(() => document.documentElement.getAttribute('data-theme') || 'dark');
  const setTheme = useCallback((t) => {
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('dashboard_theme', t);
    setThemeState(t);
  }, []);
  const toggle = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [theme, setTheme]);
  return { theme, toggle };
}

// ─── Utils ───
// ─── 미팅 시각 유틸 — 모든 미팅 시각은 Asia/Seoul 고정 (브라우저 시간대 무관, 2026-09-18).
//     kstParts·kstToIso·kstDateStr 는 2026-11-02 에 src/dates.mjs 로 옮겼다(날짜 규칙을 한곳에 두고 node 로 검증하기 위해).
// formatMeetingAt·sameInstant·latestMeetingMemo·meetingTypeLabel 은 src/meeting.mjs (캘린더 수주 미팅과 같은 규칙, 2026-11-23)
// 예정/완료 뱃지 — 시각 비교가 아니라 프로젝트 상태 기준 (상태와 표시 불일치 방지)
function getMeetingStatus(meetingAt, currentStatus) {
  if (!meetingAt) return null;
  if (currentStatus === 'meeting_done') return 'done';
  if (currentStatus === 'interview') return 'upcoming';
  const d = new Date(meetingAt);
  return isNaN(d) ? null : d > new Date() ? 'upcoming' : 'done';
}
// 오늘/내일 긴급 표시 — KST 날짜 기준
function getMeetingUrgency(meetingAt) {
  const p = kstParts(meetingAt);
  if (!p) return null;
  if (p.date === kstDateStr()) return 'today';
  if (p.date === kstDateStr(new Date(Date.now() + 86400000))) return 'tomorrow';
  return null;
}
// 주말·업무시간 외 경고 문구 (저장은 허용, 안내만)
function meetingTimeWarnings(iso) {
  const p = kstParts(iso);
  if (!p) return [];
  const w = [];
  const dow = new Date(`${p.date}T12:00:00+09:00`).getUTCDay();
  if (dow === 0 || dow === 6) w.push('주말 일정입니다');
  const h = Number(p.time.slice(0,2));
  if (h < 8 || h >= 20) w.push('업무시간(08~20시) 외 일정입니다');
  return w;
}
// 미팅 이력을 meeting_at 단위로 묶기 — 종류/메모는 최신값, 노트는 최신 노트. 최신 미팅이 먼저
function groupMeetingHistory(history) {
  const map = new Map();
  (history || []).forEach(h => {
    if (!h.meeting_at) return;
    const t = new Date(h.meeting_at).getTime();
    if (isNaN(t)) return;
    const g = map.get(t) || { meeting_at:h.meeting_at, meeting_type:null, meeting_memo:'', note:'', count:0 };
    if (h.meeting_type) g.meeting_type = h.meeting_type;
    if (h.meeting_memo) g.meeting_memo = h.meeting_memo;
    // 장소·끝나는 시각(2026-11-23~ 이력에 함께 남김) — 마지막으로 저장한 값. 지운 경우(null)도 반영한다
    if ('meeting_place' in h) g.meeting_place = h.meeting_place || '';
    if ('meeting_end_at' in h) g.meeting_end_at = h.meeting_end_at || null;
    if (h.note) g.note = h.note;
    g.count++;
    map.set(t, g);
  });
  return [...map.entries()].sort((a,b) => b[0]-a[0]).map(([,g]) => g);
}
// 예산 문자열 → 만원 단위 숫자. 범위 표기("1,000~3,000만원", "1000-3000만원")는 하한값.
// 콤마는 천 단위 구분자로 먼저 제거(이전 구현은 "1,000~3,000"을 1로 읽었음 — 2026-09-18 수정).
const BUDGET_RANGE_RE = /(\d)\s*[~\-–]\s*(\d)/;
const isBudgetRange = (v) => BUDGET_RANGE_RE.test(String(v||'').replace(/,/g, ''));
// 예산 문자열 표시용 정규화 — 저장 경로마다 형식이 달라("2000만원" / "2,000만원" / "1000~3000만원")
// 화면에서 천 단위 콤마가 들쭉날쭉했다. 4자리 이상 숫자에만 콤마를 넣고 나머지 글자(만원·협의·~)는 그대로 둔다.
// 소수부(앞이 '.')는 건드리지 않는다. DB 원본은 바꾸지 않음(표시 시점 변환).
const fmtBudget = (v) => String(v ?? '').replace(/(?<![\d.])\d[\d,]*/g, (m) => {
  const d = m.replace(/,/g, '');
  return d.length >= 4 && !/^0\d/.test(d) ? Number(d).toLocaleString('ko-KR') : m;
});
function parseBudgetNum(v) {
  const s = String(v||'').replace(/,/g, '');
  if (!s) return 0;
  const first = isBudgetRange(s) ? s.split(/[~\-–]/)[0] : s;
  const digits = first.replace(/[^0-9]/g, '');
  return digits ? Number(digits) : 0;
}
// Supabase/PostgreSQL 에러를 사용자 친화 메시지로 변환
// supabase.functions.invoke 의 non-2xx 오류는 message 가 고정 문구라 함수가 body 에 담은 reason/error 를 꺼낸다
async function edgeErrorMessage(fnErr) {
  try {
    const body = fnErr?.context && typeof fnErr.context.json === 'function' ? await fnErr.context.clone().json() : null;
    if (body?.reason || body?.error) return `${body.reason || body.error}${body.reqId ? ` (req ${body.reqId})` : ''}`;
  } catch {}
  return fnErr?.message || '엣지 함수 호출 실패';
}
function friendlyError(error) {
  if (!error) return '알 수 없는 오류가 발생했습니다.';
  const code = error.code || '';
  const msg = error.message || '';
  if (code === '42P01' || /does not exist|relation/.test(msg)) return '데이터베이스 테이블이 준비되지 않았습니다. 관리자에게 문의하세요.';
  if (code === '42703') return '데이터베이스 스키마가 최신 상태가 아닙니다. 관리자에게 문의하세요.';
  if (code === '23505') return '이미 존재하는 값입니다. 중복되지 않는 값으로 다시 시도해주세요.';
  if (code === '23503') return '참조 중인 데이터가 있어 처리할 수 없습니다.';
  if (code === '23502') return '필수 입력 항목이 누락되었습니다.';
  if (code === 'PGRST116') return '대상 데이터를 찾을 수 없습니다.';
  if (code === '42501' || /permission|policy/i.test(msg)) return '권한이 없습니다. 로그인 상태를 확인해주세요.';
  if (/network|fetch|Failed to fetch/i.test(msg)) return '네트워크 연결이 불안정합니다. 잠시 후 다시 시도해주세요.';
  // PGRST303 = "JWT issued at future" — 만료가 아니라 **서버(PostgREST) 시각이 뒤처져**
  // 방금 발급된 토큰을 '미래에 발급된 것'으로 오판해 거부하는 상태다. 아래 generic JWT 분기에
  // 걸리면 "만료됐으니 다시 로그인하라"는 정반대 안내가 나가고, 재로그인은 iat를 더 미래로
  // 만들 뿐이라 영원히 풀리지 않는다. (2026-08-28 사고: 워크룸 전면 마비 — 로그인은 성공하는데
  //  데이터만 401. 발급 5분 지난 토큰도 거부됐고, Supabase 프로젝트 Restart로 즉시 복구.)
  if (code === 'PGRST303' || /issued at future/i.test(msg)) {
    return '서버 시각 오류로 인증 토큰이 거부되었습니다 (PGRST303). 재로그인으로는 해결되지 않습니다 — Supabase 프로젝트를 재시작해야 합니다.';
  }
  if (/JWT|token|auth/i.test(msg)) return '인증이 만료되었습니다. 다시 로그인해주세요.';
  return msg || '요청을 처리할 수 없습니다.';
}
// 두 시각/날짜 사이의 한국 달력일 차이. 'YYYY-MM-DD'·ISO·Date 섞여도 된다. (예전엔 브라우저 로컬 달력일이었다)
function daysBetween(d1, d2) { return daysBetweenKst(d1, d2); }

// 결과물 방문 등급 판정은 visits.mjs (npm test 로 실데이터 사례 검증)
const fmtViewedAt = (pv) => pv?.viewed_at ? fmtWhen(pv.viewed_at) : fmtViewedOn(pv?.viewed_on);
const VISIT_LEVEL = {
  likely:  { label: '발주처 유력', color: 'var(--green)', tip: '지원서 열람 24시간 안(또는 위시켓 경유·유력이던 사람의 재방문)에 실제로 본 방문 — 눌러서 보기' },
  unknown: { label: '미확인', color: 'var(--yellow)', tip: '발주처인지 알 수 없는 외부 방문(열람 하루 뒤 직접 접속·메신저·검색 경유·바로 나감) — 눌러서 보기' },
  skip:    { label: '제외', color: 'var(--text2)', tip: '우리 쪽(생성 자동화가 돈 곳)·크롤러·지원 전·지원서 열람 전 방문 — 눌러서 보기' },
};
const fmtDwell = (ms) => { const s = Math.round((ms || 0) / 1000); return s < 60 ? `${s}초` : `${Math.floor(s / 60)}분 ${s % 60}초`; };
const fmtWhen = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const fmtViewedOn = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || ''); return m ? `${+m[2]}/${+m[3]}` : ''; };

// 목록 행 배지 — 지원서 열람일 + 결과물 방문
//   '발주처 유력' 방문이 있으면 그 첫 방문 날짜를 초록으로, 미확인 외부 방문만 있으면 회색 물음표로. 둘 다 없으면 달지 않는다(2026-12-25).
function VisitBadge({ project }) {
  const { summary, views, visitsBySlug, cross } = React.useContext(VisitCtx);
  const slug = project.slug;
  const sv = summary[slug], pv = views[slug];
  const rows = visitsBySlug[slug];
  const visits = React.useMemo(() => (rows ? visitSessions(rows, project, pv, cross) : null), [rows, project, pv, cross]);
  if (!sv && !rows && !pv?.viewed_on) return null;
  const likely = (visits || []).filter(v => v.level === 'likely'), unknown = (visits || []).filter(v => v.level === 'unknown');
  const lv = likely.length ? 'likely' : 'unknown', shown = likely.length ? likely : unknown;
  const first = shown[shown.length - 1];   // 시작 역순 정렬 → 마지막이 첫 방문
  return (
    <>
      {pv?.viewed_on && <span style={{ fontSize:'0.7rem', color:'var(--accent2)', fontWeight:500 }} title={`위시켓 지원서 열람 ${pv.viewed_at ? fmtWhen(pv.viewed_at) : pv.viewed_on}`}>📨{fmtViewedOn(pv.viewed_on)}</span>}
      {first && <span style={{ fontSize:'0.7rem', color: lv === 'likely' ? 'var(--green)' : 'var(--text2)', fontWeight: lv === 'likely' ? 700 : 500 }}
            title={`${VISIT_LEVEL[lv].label} 방문 ${shown.length}회 — 첫 방문 ${fmtWhen(first.start)}${first.reasons.length ? ` (${first.reasons.join(' · ')})` : ''}${lv === 'likely' && unknown.length ? ` · 미확인 ${unknown.length}회 별도` : ''}`}>👀{lv === 'unknown' ? '?' : ''}{fmtWhen(first.start).split(' ')[0]}{shown.length > 1 ? ` ×${shown.length}` : ''}</span>}
    </>
  );
}

// 상세 모달 패널 — 열람일 + 발주처 유력/미확인/제외 횟수. 누르면 그 방문(근거·체류·조작)이 바로 밑에 펼쳐진다.
function VisitPanel({ project }) {
  const { views, cross } = React.useContext(VisitCtx);
  const pv = views[project.slug];
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState(null);
  const [openLevel, setOpenLevel] = useState(undefined);   // 펼친 쪽 (한 번에 하나, null = 모두 접음) — 고르기 전엔 유력, 없으면 미확인을 펼친다
  useEffect(() => {
    let alive = true;
    supabase.from(VISITS_TABLE)
      .select('portfolio,session_id,ip_hash,ua,viewport,lang,tz,referrer_origin,created_at,last_seen_at,dwell_ms,max_scroll_pct,interactions,is_bot,is_automation,is_internal')
      .eq('slug', project.slug).order('created_at', { ascending:false }).limit(200)
      .then(({ data, error }) => { if (!alive) return; if (error) setErr(error); else setRows(data || []); });
    return () => { alive = false; };
  }, [project.slug]);
  if (err) return null;   // 테이블 미배포 등 — 패널만 숨긴다
  const external = (rows || []).filter(r => !r.is_bot && !r.is_automation && !r.is_internal);
  const excluded = (rows || []).length - external.length;
  // 생성 자동화가 돈 IP 는 목록 로드 때 모은 것(cross.ownIps)에 이 공고 행의 자동화 IP 를 더한다
  const ownIps = new Set([...(cross?.ownIps || []), ...(rows || []).filter(r => r.is_automation && r.ip_hash).map(r => r.ip_hash)]);
  const visits = rows ? visitSessions(external, project, pv, { ...cross, ownIps }) : [];
  if (rows && !visits.length && !pv && !excluded) return null;
  const shownLevel = openLevel !== undefined ? openLevel : ['likely', 'unknown'].find(lv => visits.some(v => v.level === lv)) || null;
  return (
    <div style={{ marginBottom:'0.75rem', padding:'0.6rem 0.75rem', borderRadius:8, background:'var(--surface2)', border:'1px solid var(--border)', fontSize:'0.8rem' }}>
      <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:6, fontWeight:600 }}>
        <span>👀 결과물 방문</span>
        <span style={{ marginLeft:'auto', fontWeight:400, color:'var(--text2)' }}>
          {pv ? (pv.viewed_on ? `📨 지원서 열람 ${fmtViewedAt(pv)}` : '📨 지원서 열람 전') : ''}
        </span>
      </div>
      {!rows ? <div style={{ color:'var(--text2)' }}>불러오는 중…</div>
        : !visits.length ? <div style={{ color:'var(--text2)' }}>외부 방문 없음{excluded ? ` (팀·자동화·봇 ${excluded}건 제외)` : ''}</div>
        : (
          <>
            <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
              {['likely', 'unknown', 'skip'].map(lv => {
                const n = visits.filter(v => v.level === lv).length, on = shownLevel === lv;
                return (
                  <button key={lv} disabled={!n} aria-expanded={on} onClick={() => setOpenLevel(on ? null : lv)}
                    title={VISIT_LEVEL[lv].tip}
                    style={{ display:'inline-flex', alignItems:'center', gap:5, padding:'0.25rem 0.6rem', borderRadius:6, fontSize:'0.8rem',
                      border:`1px solid ${on ? VISIT_LEVEL[lv].color : 'var(--border)'}`, background: on ? 'var(--surface)' : 'transparent',
                      color: n ? VISIT_LEVEL[lv].color : 'var(--text2)', fontWeight:600, cursor: n ? 'pointer' : 'default', opacity: n ? 1 : 0.5 }}>
                    {VISIT_LEVEL[lv].label} {n}회{n ? <span style={{ fontSize:'0.65rem' }}>{on ? '▲' : '▼'}</span> : null}
                  </button>
                );
              })}
            </div>
            {shownLevel && visits.filter(v => v.level === shownLevel).map(v => (
              <div key={v.id} style={{ display:'flex', alignItems:'center', flexWrap:'wrap', columnGap:8, rowGap:2, padding:'3px 0', borderTop:'1px solid var(--border)', marginTop:4 }}>
                <span style={{ fontFamily:'monospace', color:'var(--text2)', whiteSpace:'nowrap' }}>{fmtWhen(v.start)}</span>
                <span style={{ whiteSpace:'nowrap' }}>{[...v.portfolios].sort().map(n => `P${n}`).join('·')}</span>
                <span style={{ color:'var(--text2)', whiteSpace:'nowrap' }}>{fmtDwell(v.dwell)} · 조작 {v.ix} · 스크롤 {v.scroll}%</span>
                {v.reasons.length > 0 && <span style={{ color: VISIT_LEVEL[v.level].color, whiteSpace:'nowrap' }}>{v.reasons.join(' · ')}</span>}
                <span style={{ marginLeft:'auto', color:'var(--text2)', whiteSpace:'nowrap' }}>{v.fromWishket ? '위시켓' : v.otherRef ? '기타' : '직접'}</span>
              </div>
            ))}
            <div style={{ marginTop:6, color:'var(--text2)', fontSize:'0.75rem' }}>
              '발주처 유력'은 지원서 열람 하루 안에(또는 위시켓을 거쳐, 또는 다시) 들어와 실제로 본 방문입니다. 추정이며 본인 확인은 아닙니다{excluded ? ` · 팀 네트워크·자동화·봇 ${excluded}건은 처음부터 뺌` : ''}
            </div>
          </>
        )}
    </div>
  );
}

// DB 에 저장된 URL 을 그대로 href 에 넣으면 javascript: 같은 스킴도 실행 가능 → http(s) 만 통과 (2026-09-20)
function safeHttpUrl(u) {
  const s = String(u || '').trim();
  if (!s) return null;
  try { const x = new URL(s); return (x.protocol === 'http:' || x.protocol === 'https:') ? x.href : null; }
  catch { return null; }
}
// 사람이 'example.com' 처럼 스킴 없이 입력한 경우 https 를 붙여 준다(저장 시점 정규화용)
function normalizeUrlInput(u) {
  const s = String(u || '').trim();
  if (!s) return '';
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s)) return safeHttpUrl(s) || '';
  return safeHttpUrl('https://' + s) || '';
}

// (구) 미팅 알림 — 워크룸 화면이 열려 있을 때 수주 미팅 하루 전·1시간 전 브라우저 알림 (2026-09-20 추가, 2026-11-04 삭제)
//   사용자 결정: 미팅 전 알림은 두지 않는다(캘린더 🔔 서버 푸시로 일원화). 남은 브라우저 저장값만 한 번 지운다.
try { localStorage.removeItem('meeting_notify'); localStorage.removeItem('meeting_notified'); } catch {}

// ─── 사내 캘린더 (2026-10-30 추가, 2026-10-31 전원 공개) ───
// 공개 전엔 ?cal=1 플래그 뒤에 있었다. 알림·홈 화면 앱 주소의 ?cal=1 은 이제 아무 일도 하지 않는다.
const CAL_ENABLED = true;

// ─── 포스트잇 (2026-12-10 추가, 아직 공개 전) ───
// 운영에선 ?notes=1 로 켜고(이 브라우저에 기억), ?notes=0 으로 끈다. 로컬(127.0.0.1·localhost·file:)은 항상 켜짐.
// 포스트잇: 2026-12-10 전원 공개(플래그 해제). 다시 숨기려면 이 값을 false 로.
const NOTES_ENABLED = true;

// ─── Hash routing ───
const SORT_KEYS = ['created_at','meeting_at','budget','title','status'];
// 표 화면의 필터 상태를 해시 쿼리로 읽고 쓴다 — 새로고침·뒤로가기·링크 공유에서 보존 (2026-09-20)
function parseTableQuery() {
  const h = (window.location.hash || '').replace(/^#/, '');
  const qi = h.indexOf('?');
  if (qi < 0) return null;
  const sp = new URLSearchParams(h.slice(qi + 1));
  const f = sp.get('f') || 'all';
  const [sk, so] = (sp.get('s') || '').split(':');
  return {
    filter: (f === 'all' || STATUS_ORDER.includes(f)) ? f : 'all',
    search: sp.get('q') || '',
    memberFilter: sp.get('m') || '',
    sortKey: SORT_KEYS.includes(sk) ? sk : 'created_at',
    sortOrder: so === 'asc' ? 'asc' : 'desc',
  };
}
function buildTableHash({ filter, search, memberFilter, sortKey, sortOrder }) {
  const sp = new URLSearchParams();
  if (filter && filter !== 'all') sp.set('f', filter);
  if (search) sp.set('q', search);
  if (memberFilter) sp.set('m', memberFilter);
  if (sortKey !== 'created_at' || sortOrder !== 'desc') sp.set('s', `${sortKey}:${sortOrder}`);
  const q = sp.toString();
  return q ? `#table?${q}` : '';
}

function parseHash() {
  const h = (window.location.hash || '').replace(/^#/, '');
  if (CAL_ENABLED && /^calendar(?:[/?]|$)/.test(h)) {
    // #calendar?d=YYYY-MM-DD — 워크룸에서 미팅 날짜를 눌러 그 날로 바로 가기 (2026-11-04)
    const d = new URLSearchParams(h.split('?')[1] || '').get('d');
    return isYmd(d || '') ? { name: 'calendar', date: d } : { name: 'calendar' };
  }
  if (NOTES_ENABLED && /^notes(?:[/?]|$)/.test(h)) return { name: 'notes' };
  const m = h.match(/^project\/([^/]+)\/tasks$/);
  if (m) {
    let slug;
    try { slug = decodeURIComponent(m[1]); } catch { return { name: 'table' }; }
    if (!/^[a-zA-Z0-9_-]+$/.test(slug)) return { name: 'table' };
    return { name: 'project', slug };
  }
  return { name: 'table' };
}
function navigate(route) {
  if (route.name === 'project') window.location.hash = `project/${encodeURIComponent(route.slug)}/tasks`;
  else if (route.name === 'calendar') window.location.hash = route.date ? `calendar?d=${route.date}` : 'calendar';
  else if (route.name === 'notes') window.location.hash = 'notes';
  else window.location.hash = '';
}

// ─── ConfirmModal ───
// confirmInput: { label, match } 설정 시 텍스트 입력 일치 여부로 확인 버튼 활성화
// 모달 포커스 트랩: 열려 있는 동안 Tab 순환을 패널 안에 가두고, 닫히면 직전 포커스 복원.
// active=false면 비활성(항상 마운트되는 ConfirmModal처럼 state로 토글되는 경우 사용).
function useFocusTrap(active = true) {
  const ref = useRef(null);
  useEffect(() => {
    if (!active) return;
    const node = ref.current;
    if (!node) return;
    const prev = document.activeElement;
    const SEL = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
    const focusable = () => Array.from(node.querySelectorAll(SEL)).filter(el => el.offsetParent !== null);
    // 이미 내부에 포커스가 있으면(autoFocus 등) 존중, 아니면 첫 요소(없으면 패널)에 포커스
    if (!node.contains(document.activeElement)) {
      const f = focusable();
      if (f[0]) f[0].focus(); else { node.setAttribute('tabindex', '-1'); node.focus(); }
    }
    const onKey = (e) => {
      if (e.key !== 'Tab') return;
      const f = focusable();
      if (f.length === 0) { e.preventDefault(); return; }
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !node.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !node.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    };
    node.addEventListener('keydown', onKey);
    return () => {
      node.removeEventListener('keydown', onKey);
      if (prev && typeof prev.focus === 'function') prev.focus();
    };
  }, [active]);
  return ref;
}

function ConfirmModal({ state, onCancel }) {
  const trapRef = useFocusTrap(!!state);
  const [inputVal, setInputVal] = useState('');
  useEffect(() => {
    if (state) setInputVal('');
  }, [state]);
  useEffect(() => {
    if (!state) return;
    // capture 단계에서 소비 — 뒤에 열린 모달(StatusModal 등)의 window keydown 리스너까지 ESC 가 전파되지 않게
    const h = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); onCancel(); } };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, [state, onCancel]);
  if (!state) return null;
  const { title, message, confirmLabel = '확인', cancelLabel = '취소', destructive, onConfirm, confirmInput } = state;
  const accent = destructive ? 'var(--red)' : 'var(--accent)';
  const inputMatch = !confirmInput || inputVal === confirmInput.match;
  return (
    <div onClick={onCancel} style={{ position:'fixed', inset:0, background:'var(--overlay)', backdropFilter:'blur(3px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:2000, padding:'1rem' }}>
      <div ref={trapRef} role="dialog" aria-modal="true" onClick={e => e.stopPropagation()} style={{
        background:'var(--surface)', borderRadius:14, width:'100%', maxWidth:420,
        border:'1px solid var(--border)', animation:'slideUp 0.2s ease-out',
        boxShadow:'0 20px 50px var(--shadow)', overflow:'hidden',
      }}>
        <div style={{ padding:'1.1rem 1.3rem 0.8rem' }}>
          <div style={{ fontSize:'1rem', fontWeight:600, color:'var(--text)', marginBottom:6 }}>{title}</div>
          <div style={{ fontSize:'0.85rem', color:'var(--text2)', lineHeight:1.55, whiteSpace:'pre-wrap' }}>{message}</div>
          {confirmInput && (
            <div style={{ marginTop:12 }}>
              <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginBottom:6 }}>{confirmInput.label}</div>
              <input
                autoFocus
                type="text"
                value={inputVal}
                onChange={e => setInputVal(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && inputMatch) { onConfirm && onConfirm(); onCancel(); } }}
                placeholder={confirmInput.match}
                style={{ width:'100%', padding:'0.5rem 0.7rem', borderRadius:8, border:`1px solid ${inputMatch && inputVal ? 'var(--red)' : 'var(--border)'}`, background:'var(--surface2)', color:'var(--text)', fontSize:'0.85rem', outline:'none', fontFamily:'inherit' }}
              />
            </div>
          )}
        </div>
        <div style={{ display:'flex', gap:8, padding:'0.9rem 1.1rem 1rem', justifyContent:'flex-end' }}>
          <button onClick={onCancel}
            style={btn.secondary({ padding:'0.55rem 1.1rem' })}>{cancelLabel}</button>
          <button onClick={() => { onConfirm && onConfirm(); onCancel(); }} disabled={!inputMatch}
            style={btn.primary({
              padding:'0.55rem 1.2rem',
              background: inputMatch ? accent : 'var(--border)',
              color: inputMatch ? '#fff' : 'var(--text2)',
              cursor: inputMatch ? 'pointer' : 'not-allowed',
              transition: 'background 0.15s',
            })}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── 유상 유지보수 계약 입력 (2026-11-24) ───
// 상태 전환 확인 창과 정보 탭이 같은 입력을 쓴다. v = { start, choice:'12'|'24'|'other', other, fee, unit }
const paidDraftOf = (p, today, freeUntil) => {
  const i = paidMaintInfo(p, today);
  const months = i.months, preset = months && PAID_TERM_PRESETS.includes(months);
  return { start: i.start || defaultPaidStart({ freeUntil, devDone: p?.deadline, today }), choice: months ? (preset ? String(months) : 'other') : '12',
    other: months && !preset ? String(months) : '', fee: i.fee != null ? String(i.fee) : '', unit: i.unit || 'month' };
};
const paidMonthsOf = (v) => v.choice === 'other' ? parsePaidMonths(v.other) : Number(v.choice);
const paidPlanOf = (v) => planPaidMaint({ start: v.start, months: paidMonthsOf(v) ?? v.other, fee: v.fee, unit: v.unit });
function PaidMaintFields({ v, set, devManwon, showErrors }) {
  const plan = paidPlanOf(v), err = plan.errors || {}, months = paidMonthsOf(v);
  const until = paidUntil(v.start, months);
  const sug = suggestedAnnual(devManwon);
  const lbl = { fontSize:'0.8rem', fontWeight:600, color:'var(--text)', marginBottom:6 };
  const inp = { width:'100%', padding:'0.5rem 0.7rem', borderRadius:8, border:'1px solid var(--border)', background:'var(--surface2)', color:'var(--text)', fontSize:'0.9rem', outline:'none', fontFamily:'inherit', boxSizing:'border-box' };
  const bad = (k) => showErrors && err[k];
  const pill = (on) => ({ flex:'1 1 0', minWidth:0, padding:'0.5rem 0.4rem', borderRadius:10, cursor:'pointer', textAlign:'center', fontSize:'0.88rem', fontWeight:on?600:500, color:'var(--text)',
    border:`2px solid ${on ? 'var(--accent)' : 'var(--border)'}`, background: on ? 'var(--surface-info-mid)' : 'var(--surface2)' });
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
      <div>
        <div style={lbl}>계약 체결일 <span style={{ color:'var(--red)' }}>*</span></div>
        <input type="date" aria-label="유지보수 계약 체결일" value={v.start} onChange={e => set({ start:e.target.value })} style={{ ...inp, borderColor: bad('start') ? 'var(--red)' : 'var(--border)' }} />
        {bad('start') && <div style={{ fontSize:'0.75rem', marginTop:5, color:'var(--red)' }}>{err.start}</div>}
      </div>
      <div>
        <div style={lbl}>계약 기간 <span style={{ color:'var(--red)' }}>*</span></div>
        <div role="radiogroup" aria-label="유지보수 계약 기간" style={{ display:'flex', gap:8 }}>
          {PAID_TERM_PRESETS.map(m => <button key={m} type="button" role="radio" aria-checked={v.choice === String(m)} onClick={() => set({ choice:String(m) })} style={pill(v.choice === String(m))}>{termLabel(m)}</button>)}
          <button type="button" role="radio" aria-checked={v.choice === 'other'} onClick={() => set({ choice:'other' })} style={pill(v.choice === 'other')}>기타</button>
        </div>
        {v.choice === 'other' && (
          <div style={{ display:'flex', alignItems:'center', gap:6, marginTop:8 }}>
            <input type="text" inputMode="numeric" aria-label="계약 기간(개월)" placeholder="예: 6, 18" value={v.other} onChange={e => set({ other:e.target.value })} style={{ ...inp, maxWidth:110, borderColor: bad('months') ? 'var(--red)' : 'var(--border)' }} />
            <span style={{ fontSize:'0.85rem', color:'var(--text2)' }}>개월 (1~{PAID_MAX_MONTHS})</span>
          </div>
        )}
        <div style={{ fontSize:'0.8rem', marginTop:6, color: until ? 'var(--text)' : bad('months') ? 'var(--red)' : 'var(--text2)' }}>
          {until ? <>계약 만료일 <b>{until}</b> <span style={{ color:'var(--text2)' }}>· {v.start} ~ {until} ({termLabel(months)}, 체결일 포함)</span></> : bad('months') ? err.months : '체결일과 기간을 정하면 만료일이 자동으로 계산됩니다'}
        </div>
      </div>
      <div>
        <div style={lbl}>유지보수 계약대금 <span style={{ color:'var(--red)' }}>*</span> <span style={{ fontWeight:400, color:'var(--text2)' }}>공급가 · 부가세 별도</span></div>
        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
          <div role="radiogroup" aria-label="계약대금 단위" style={{ display:'flex', gap:6, flexShrink:0 }}>
            {[['month','월'],['year','연']].map(([k,l]) => <button key={k} type="button" role="radio" aria-checked={v.unit === k} onClick={() => set({ unit:k })} style={{ ...pill(v.unit === k), flex:'0 0 auto', padding:'0.5rem 0.9rem' }}>{l}</button>)}
          </div>
          <input type="text" inputMode="decimal" aria-label="유지보수 계약대금(만원)" placeholder={v.unit === 'year' ? '예: 360' : '예: 30'} value={v.fee} onChange={e => set({ fee:e.target.value })} style={{ ...inp, flex:1, borderColor: bad('fee') ? 'var(--red)' : 'var(--border)' }} />
          <span style={{ fontSize:'0.85rem', color:'var(--text2)', flexShrink:0 }}>만원</span>
        </div>
        <div style={{ fontSize:'0.75rem', marginTop:5, color: bad('fee') ? 'var(--red)' : 'var(--text2)', lineHeight:1.5 }}>
          {bad('fee') ? err.fee : plan.fields ? `${feeLabel(plan.fields.paid_maint_fee, v.unit)} = ${feeOther(plan.fields.paid_maint_fee, v.unit)}` : null}
          {!bad('fee') && <>{plan.fields ? ' · ' : ''}사내 기준 연 {sug.toLocaleString('ko-KR')}만원(월 {Math.round(sug / 12 * 10) / 10}만원) — 개발 계약금액 10%, 연 180만 원 하한 <button type="button" onClick={() => set(v.unit === 'year' ? { fee:String(sug) } : { fee:String(Math.round(sug / 12 * 10) / 10) })} style={{ border:'none', background:'none', padding:0, color:'var(--accent)', cursor:'pointer', fontSize:'inherit' }}>넣기</button></>}
        </div>
      </div>
    </div>
  );
}

// ─── DevDoneModal ───
// '개발 중' → 유지보수(무상)·유지보수(유상)·납품 완료로 넘길 때 실제 개발 완료일을 한 번 더 확인받는다 (2026-11-10).
// 확인하면 그 날짜가 마감일(deadline) 칸에 들어가 '개발완료일'이 된다(예정일 → 실제 완료일).
// 유지보수(무상)로 갈 때는 무상 기간도 일수로 고른다 — 60일·90일·180일·기타(일수 직접 입력) (2026-11-11, 그 전엔 3·6개월).
//   기본값은 사내 기준(src/maintenance.mjs freeMaintDefault — 2026-10-15 이전 계약 180일, 이후 1,000만원 미만 90일·이상 180일).
//   개발 중에 정보 탭에서 무상 만료일을 미리 넣어 둔 건은 그 날짜에 맞는 일수로 골라 둔다(freeMaintInitialChoice).
const DEV_DONE_TARGETS = ['maintenance_free', 'maintenance_paid', 'delivered'];
function DevDoneModal({ project, newStatus, onCancel, onConfirm }) {
  const trapRef = useFocusTrap(true);
  const today = kstDateStr();
  const manwon = parseBudgetNum(project.budget);
  const def = useMemo(() => freeMaintDefault(project, manwon), [project, manwon]);
  const init = useMemo(() => freeMaintInitialChoice(project, manwon, today), []);   // 처음 연 순간 값만 — 고른 뒤 바뀌지 않게
  const [done, setDone] = useState(today);
  const [choice, setChoice] = useState(init.choice);   // '60'|'90'|'180'|'other'|''
  const [other, setOther] = useState(init.other);      // '기타' 일수 입력(문자열 그대로 — 지우는 중에도 막지 않음)
  const otherRef = useRef(null);
  useEffect(() => {
    const h = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); onCancel(); } };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, [onCancel]);
  const sm = STATUS_META[newStatus];
  const isFree = newStatus === 'maintenance_free';
  // '개발 중'에서 넘길 때만 개발 완료일을 묻는다. 유지보수(유상)로 갈 때는 어디서 오든 계약(체결일·기간·대금)을 필수로 받는다 (2026-11-24)
  const showDev = project.current_status === 'in_progress';
  const isPaid = newStatus === 'maintenance_paid';
  const [paid, setPaid0] = useState(() => paidDraftOf(project, today, freeMaintInfo(project, manwon, today).until));
  const [paidTried, setPaidTried] = useState(false);
  const setPaid = (patch) => setPaid0(v => ({ ...v, ...patch }));
  const paidPlan = isPaid ? paidPlanOf(paid) : null;
  const doneOk = !showDev || (isYmd(done) && done <= today && (!project.start_date || done >= project.start_date));
  const days = choice === 'other' ? parseFreeDays(other) : choice ? Number(choice) : null;
  const otherErr = choice === 'other' && other.trim() !== '' && days == null ? `1~${FREE_MAINT_MAX_DAYS.toLocaleString('ko-KR')} 사이의 정수(일)로 입력하세요` : '';
  const until = !isFree || !doneOk || days == null ? null : addFreeDays(done, days);
  const ok = doneOk && (!isFree || !!until) && (!isPaid || !!paidPlan?.fields);
  const doneErr = !isYmd(done) ? '날짜를 입력하세요' : done > today ? '오늘 이후 날짜는 완료일이 될 수 없습니다'
    : project.start_date && done < project.start_date ? `착수일(${project.start_date})보다 앞설 수 없습니다` : '';
  const submit = () => {
    if (isPaid && !paidPlan?.fields) { setPaidTried(true); return; }
    if (!ok) return;
    const extra = showDev ? { fields: { deadline: done }, entry: { dev_done: done } } : {};
    let noteAdd = showDev ? `개발완료일 ${done}` : '';
    if (isFree) {
      const store = freeMaintUntilToStore(done, days, def.days);
      if (store === undefined) return;   // ok 가 막지만 한 번 더 — 잘못된 값으로 저장하지 않는다
      if (store !== (project.free_maint_until || null)) extra.preFields = { free_maint_until: store };
      noteAdd += ` · 무상 ${days}일 ~${until}`;
    }
    if (isPaid) { extra.preFields = { ...(extra.preFields || {}), ...paidPlan.fields }; noteAdd = [noteAdd, paidPlan.summary].filter(Boolean).join(' · '); }
    extra.noteAdd = noteAdd;
    onConfirm(extra);
  };
  const lbl = { fontSize:'0.8rem', fontWeight:600, color:'var(--text)', marginBottom:6 };
  const inp = { width:'100%', padding:'0.5rem 0.7rem', borderRadius:8, border:'1px solid var(--border)', background:'var(--surface2)', color:'var(--text)', fontSize:'0.9rem', outline:'none', fontFamily:'inherit', boxSizing:'border-box' };
  const opt = (val, label, sub) => {
    const on = choice === val;
    return (
      <label key={val} style={{ flex:'1 1 0', minWidth:0, whiteSpace:'nowrap', display:'flex', flexDirection:'column', gap:2, padding:'0.55rem 0.6rem', borderRadius:10, cursor:'pointer',
        border:`2px solid ${on ? 'var(--accent)' : 'var(--border)'}`, background: on ? 'var(--surface-info-mid)' : 'var(--surface2)' }}>
        <span style={{ display:'flex', alignItems:'center', gap:6, fontSize:'0.88rem', fontWeight:on?600:500, color:'var(--text)' }}>
          <input type="radio" name="free-days" value={val} checked={on} onChange={() => { setChoice(val); if (val === 'other') setTimeout(() => otherRef.current?.focus(), 0); }} style={{ margin:0 }} />{label}
        </span>
        {sub && <span style={{ fontSize:'0.72rem', color:'var(--accent)', fontWeight:600 }}>{sub}</span>}
      </label>
    );
  };
  return (
    <div onClick={onCancel} style={{ position:'fixed', inset:0, background:'var(--overlay)', backdropFilter:'blur(3px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:2000, padding:'1rem' }}>
      <div ref={trapRef} role="dialog" aria-modal="true" aria-label="개발 완료일 확인" onClick={e => e.stopPropagation()} style={{
        background:'var(--surface)', borderRadius:14, width:'100%', maxWidth:440, border:'1px solid var(--border)', animation:'slideUp 0.2s ease-out', boxShadow:'0 20px 50px var(--shadow)', overflow:'hidden' }}>
        <div style={{ padding:'1.1rem 1.3rem 0.4rem' }}>
          <div style={{ fontSize:'1rem', fontWeight:600, color:'var(--text)', marginBottom:4 }}>{showDev ? (isPaid ? '개발 완료일 · 유지보수 계약' : '개발 완료일 확인') : '유상 유지보수 계약'}</div>
          <div style={{ fontSize:'0.82rem', color:'var(--text2)', lineHeight:1.55 }}>
            {showDev ? <>'{sm.label}'(으)로 넘기기 전에 실제로 개발이 끝난 날을 정해 주세요. 이 날짜가 개발완료일로 저장되고{isFree ? ', 무상 유지보수 기간도 이날부터 계산됩니다' : ''}.</> : null}
            {isPaid ? <>{showDev ? ' ' : ''}유상 유지보수 계약의 체결일·기간·계약대금을 정해 주세요. 목록에는 개발완료일 대신 계약 만료일이, 금액 칸에는 유지보수 계약대금이 보입니다.</> : null}
          </div>
        </div>
        <div style={{ padding:'0.8rem 1.3rem 0.2rem', display:'flex', flexDirection:'column', gap:14, maxHeight:'70vh', overflowY:'auto' }}>
          {showDev && (<div>
            <div style={lbl}>개발 완료일</div>
            <input type="date" aria-label="개발 완료일" autoFocus value={done} max={today} min={project.start_date || undefined} onChange={e => setDone(e.target.value)}
              style={{ ...inp, borderColor: doneErr ? 'var(--red)' : 'var(--border)' }} />
            <div style={{ fontSize:'0.75rem', marginTop:5, color: doneErr ? 'var(--red)' : 'var(--text2)' }}>
              {doneErr || <>예정 마감일 {project.deadline || '없음'}{project.start_date ? ` · 착수 ${project.start_date}` : ''}{project.deadline && project.deadline !== done && project.deadline <= today
                ? <> · <button type="button" onClick={() => setDone(project.deadline)} style={{ border:'none', background:'none', padding:0, color:'var(--accent)', cursor:'pointer', fontSize:'inherit', textDecoration:'underline' }}>예정일로 맞추기</button></> : null}</>}
            </div>
          </div>)}
          {isFree && (
            <div>
              <div style={lbl}>무상 유지보수 기간</div>
              <div role="radiogroup" aria-label="무상 유지보수 기간" style={{ display:'flex', gap:8 }}>
                {FREE_MAINT_PRESETS.map(n => opt(String(n), `${n}일`, def.days === n ? '사내 기준' : null))}
                {opt('other', '기타', null)}
              </div>
              {choice === 'other' && (
                <div style={{ marginTop:8 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <input ref={otherRef} type="text" inputMode="numeric" pattern="[0-9]*" maxLength={5} aria-label="무상 유지보수 일수 직접 입력" placeholder="예: 120" value={other}
                      aria-invalid={!!otherErr} onChange={e => setOther(e.target.value.replace(/[^0-9]/g, ''))}
                      onKeyDown={e => { if (e.key === 'Enter' && ok) { e.preventDefault(); submit(); } }}
                      style={{ ...inp, flex:1, borderColor: otherErr ? 'var(--red)' : 'var(--border)' }} />
                    <span style={{ fontSize:'0.9rem', color:'var(--text)', flexShrink:0 }}>일</span>
                  </div>
                  {otherErr && <div style={{ fontSize:'0.75rem', marginTop:5, color:'var(--red)' }}>{otherErr}</div>}
                </div>
              )}
              <div style={{ fontSize:'0.75rem', color:'var(--text2)', marginTop:6, lineHeight:1.5 }}>사내 기준: {def.reason}</div>
              {init.note && <div style={{ fontSize:'0.75rem', color:'var(--text2)', marginTop:2, lineHeight:1.5 }}>{init.note}</div>}
              <div style={{ marginTop:10, padding:'0.6rem 0.75rem', borderRadius:8, background:'var(--surface2)', fontSize:'0.85rem', color:'var(--text)' }}>
                {until ? <>무상 유지보수 <b>{done} ~ {until}</b> <span style={{ color:'var(--text2)', fontSize:'0.78rem' }}>({dLeftLabel(daysBetweenYmd(today, until))})</span></>
                  : <span style={{ color:'var(--text2)' }}>{!doneOk ? '개발 완료일을 먼저 바르게 넣어 주세요' : choice === 'other' ? '무상 일수를 입력하세요' : '기간을 고르세요'}</span>}
              </div>
            </div>
          )}
        </div>
        {isPaid && (
          <div style={{ padding:'0.4rem 1.3rem 0.2rem' }}>
            {showDev && <div style={{ fontSize:'0.85rem', fontWeight:600, color:'var(--text)', margin:'0.4rem 0 0.6rem', borderTop:'1px solid var(--border)', paddingTop:'0.8rem' }}>유상 유지보수 계약</div>}
            <PaidMaintFields v={paid} set={setPaid} devManwon={manwon} showErrors={paidTried || !!(paid.fee || paid.other)} />
          </div>
        )}
        <div style={{ display:'flex', gap:8, padding:'1rem 1.1rem 1rem', justifyContent:'flex-end' }}>
          <button onClick={onCancel} style={btn.secondary({ padding:'0.55rem 1.1rem' })}>취소</button>
          <button onClick={submit} disabled={!doneOk || (isFree && !until)}
            style={btn.primary({ padding:'0.55rem 1.2rem', background: ok ? 'var(--accent)' : 'var(--border)', color: ok ? '#fff' : 'var(--text2)', cursor: ok ? 'pointer' : 'not-allowed' })}>
            {sm.emoji} {sm.label}(으)로 변경
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── ShortcutHelp ───
function ShortcutHelp({ onClose }) {
  const trapRef = useFocusTrap();
  useEffect(() => {
    const h = e => { if (e.key === 'Escape' || e.key === '?') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  const shortcuts = [
    { key: '/', desc: '검색 포커스' },
    { key: '[ / ]', desc: '주차 필터 이전/다음 (프로젝트뷰)' },
    { key: 'Esc', desc: '모달/패널 닫기' },
    { key: '?', desc: '이 도움말 토글' },
  ];
  const rowS = { display:'flex', justifyContent:'space-between', alignItems:'center', padding:'0.55rem 0', borderBottom:'1px solid var(--border)' };
  const kbdS = { padding:'0.2rem 0.55rem', borderRadius:5, background:'var(--surface2)', border:'1px solid var(--border)', fontSize:'0.8rem', fontWeight:600, fontFamily:'monospace', color:'var(--text)' };
  return (
    <div onClick={onClose} style={{ position:'fixed', inset:0, background:'var(--overlay)', backdropFilter:'blur(3px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:2500 }}>
      <div ref={trapRef} role="dialog" aria-modal="true" onClick={e => e.stopPropagation()} style={{ background:'var(--surface)', borderRadius:14, width:'100%', maxWidth:360, border:'1px solid var(--border)', boxShadow:'0 20px 50px var(--shadow)', animation:'slideUp 0.2s ease-out' }}>
        <div style={{ padding:'1rem 1.25rem', borderBottom:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <span style={{ fontWeight:700, fontSize:'0.95rem' }}>키보드 단축키</span>
          <button onClick={onClose} style={btn.ghost({ padding:0, fontSize:'1rem' })}>✕</button>
        </div>
        <div style={{ padding:'0.5rem 1.25rem 1.25rem' }}>
          {shortcuts.map((s, i) => (
            <div key={i} style={{ ...rowS, borderBottom: i === shortcuts.length - 1 ? 'none' : rowS.borderBottom }}>
              <span style={{ fontSize:'0.85rem', color:'var(--text2)' }}>{s.desc}</span>
              <kbd style={kbdS}>{s.key}</kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Toast ───
function ToastContainer({ toasts, onDismiss }) {
  return (
    <div className="toast-container" role="status" aria-live="polite" style={{ position:'fixed', bottom:24, right:24, zIndex:9999, display:'flex', flexDirection:'column', gap:8 }}>
      {toasts.map(t => (
        <div key={t.id} onClick={() => onDismiss && onDismiss(t.id)} title="클릭하면 닫기" style={{
          padding:'0.7rem 1.2rem', borderRadius:10, cursor:'pointer', maxWidth:'min(92vw, 460px)',
          background: t.type==='error' ? 'var(--red)' : t.type==='success' ? 'var(--green)' : 'var(--surface2)',
          // info 는 표면색 배경이라 흰 글자면 라이트 모드에서 거의 안 보임 → 본문색 + 테두리 (2026-09-20)
          color: t.type==='info' ? 'var(--text)' : '#fff',
          border: t.type==='info' ? '1px solid var(--border)' : 'none',
          fontSize:'0.85rem', fontWeight:500, lineHeight:1.5, whiteSpace:'pre-wrap',
          boxShadow:'0 4px 20px var(--shadow)', animation:'toastIn 0.25s ease-out',
        }}>{t.message}</div>
      ))}
    </div>
  );
}
function useToast() {
  const [toasts, setToasts] = useState([]);
  const add = useCallback((message, type='info') => {
    // 충돌 없는 고유 id (Date.now()는 같은 ms 동시 토스트 시 key 중복 → 둘 다 제거됨)
    const id = (crypto.randomUUID && crypto.randomUUID()) || `${Date.now()}-${Math.random()}`;
    setToasts(prev => [...prev, { id, message, type }]);
    // 오류는 읽을 시간이 필요하고 안내는 짧게 — 타입별 표시 시간 (2026-09-20)
    const ms = type === 'error' ? 8000 : type === 'info' ? 5000 : 3000;
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), ms);
  }, []);
  const dismiss = useCallback((id) => setToasts(prev => prev.filter(t => t.id !== id)), []);
  return { toasts, toast: add, dismissToast: dismiss };
}

// ─── Loading ───
function Loading() {
  // 스켈레톤: 스피너 대신 실제 레이아웃(헤더·필터·표) 형태로 체감 지연·레이아웃 시프트 감소
  const sk = (w, h=16, mb=0) => <div style={{ width:w, height:h, marginBottom:mb, borderRadius:6, background:'var(--surface2)', animation:'pulse 1.4s ease-in-out infinite', flexShrink:0 }} />;
  return (
    <div style={{ paddingTop:'1rem' }} aria-busy="true" aria-label="불러오는 중">
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1.5rem' }}>
        {sk(180, 28)}
        <div style={{ display:'flex', gap:8 }}>{sk(72, 32)}{sk(40, 32)}{sk(120, 32)}</div>
      </div>
      <div style={{ display:'flex', gap:8, marginBottom:'1rem', flexWrap:'wrap' }}>
        {sk(260, 34)}{sk(64, 30)}{sk(72, 30)}{sk(72, 30)}{sk(72, 30)}
      </div>
      <div style={{ background:'var(--surface)', border:'1px solid var(--border)', borderRadius:12, overflow:'hidden' }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} style={{ display:'flex', alignItems:'center', gap:16, padding:'0.9rem 1rem', borderBottom: i < 7 ? '1px solid var(--border)' : 'none', opacity: 1 - i * 0.07 }}>
            {sk(88, 20)}
            <div style={{ flex:1, minWidth:0 }}>{sk('55%', 14, 6)}{sk('32%', 10)}</div>
            {sk(64, 14)}{sk(80, 14)}{sk(56, 14)}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── LiveDot ───
function LiveDot({ connected }) {
  return (
    <span title={connected ? 'Live · 실시간 동기화 중' : 'Offline · 연결 끊김'}
      style={{ width:7, height:7, borderRadius:'50%', display:'inline-block',
        background: connected ? 'var(--green)' : 'var(--red)',
        animation: connected ? 'pulse 2s infinite' : 'none', flexShrink:0 }} />
  );
}

// ─── UserMenu ───
// ─── 납품 포트폴리오 만들기 시작 문장 복사 ───
// 예전 버튼은 긴 캡처 프롬프트(dashboard/prompts/delivered-capture.md)를 복사했다. 2026-11-18 부터는 SI Hub 문서로 시작하는 한 문장만 복사한다.
// prompts/delivered-capture.md 사본은 그대로 둔다 — 정본 일치 검사(wishket selftest-prompt-vendor)가 보고, 옛 링크로 여는 사람이 있을 수 있다.
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (_) {}
  // Safari 권한 거부·비보안 컨텍스트 폴백
  try {
    const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); document.body.removeChild(ta); return ok;
  } catch (_) { return false; }
}
// 2026-11-18: 납품 포트폴리오는 만든 사람이 캡처부터 게시까지 한다 — 입구를 하나로. 버튼은 긴 캡처 프롬프트 대신
//   SI Hub 「납품 포트폴리오 제작」 문서로 시작하는 한 문장(+ 워크룸 프로젝트 줄)을 복사한다. 순서·규칙은 그 문서와 제작 레포 런북에 있다
//   (wishket-portfolio-system prompts/delivered-maker.md). 컴퓨터가 준비되지 않았으면 Claude 가 캡처만 하고 수령함으로 넘긴다.
const PORTFOLIO_START_SENTENCE = 'SI Hub 의 「납품 포트폴리오 제작」 문서를 읽고 그대로 진행해 줘. 문서를 읽지 못하면 진행하지 말고 알려 줘.';
// 워크룸이 아는 날짜를 계약 기간 후보로 같이 넘긴다 — 세션이 다시 묻지 않고 "이 날짜가 맞나요"만 확인한다(값은 후보일 뿐, 확정은 사람).
function portfolioStartText(project) {
  if (!project) return PORTFOLIO_START_SENTENCE;
  const ymd = (v) => (/^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? String(v).slice(0, 10) : '');
  const from = ymd(project.start_date); const to = ymd(project.deadline);
  const dates = [from && `시작일 ${from}`, to && `마감(완료)일 ${to}`].filter(Boolean).join(' · ');
  return `[워크룸 프로젝트] ${project.title} (워크룸 슬러그: ${project.slug})\n`
    + (dates ? `[워크룸 일정] ${dates} — 계약 기간 후보, 확인 필요\n` : '')
    + PORTFOLIO_START_SENTENCE;
}
function CapturePromptButton({ project, onAppendHistory, style, label = '📋 포트폴리오 만들기 시작 문장 복사' }) {
  const [state, setState] = useState('idle');   // idle | copied | failed
  const copy = async () => {
    const ok = await copyText(portfolioStartText(project));
    setState(ok ? 'copied' : 'failed');
    // 누가 포트폴리오 제작을 시작했는지 이력에 남긴다 (상태는 그대로)
    if (ok && project && onAppendHistory) onAppendHistory(project, [{ status: project.current_status, note: '포트폴리오 만들기 시작 문장 복사 — 포트폴리오 제작 시작' }], {});
    setTimeout(() => setState('idle'), 2500);
  };
  const text = state === 'copied' ? '✓ 복사됨 — 납품한 레포의 Claude Code 에 붙여넣으세요' : state === 'failed' ? '복사 실패 — 아래 문장을 직접 복사하세요' : label;
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-start', gap:6, ...style }}>
      <button type="button" onClick={copy}
        title="납품한 레포에서 Claude Code 를 열고 붙여넣으면, Claude 가 SI Hub 문서대로 캡처부터 게시까지 순서대로 진행합니다."
        style={btn.secondary({ padding:'0.4rem 0.75rem', background: state === 'copied' ? 'var(--surface-success-soft, var(--surface2))' : 'var(--surface2)', color: state === 'failed' ? 'var(--red)' : 'var(--text)', fontWeight:500 })}>
        {text}
      </button>
      {state === 'failed' && <code style={{ fontSize:'0.72rem', whiteSpace:'pre-wrap', userSelect:'all', color:'var(--text2)' }}>{portfolioStartText(project)}</code>}
    </div>
  );
}
/** 버튼 아래 한 줄 안내 — 처음 하는 사람이 막히는 곳(SI Hub 연결)과 사람용 순서 문서 */
function PortfolioStartHelp() {
  return (
    <div style={{ fontSize:'0.75rem', color:'var(--text2)', marginTop:6, lineHeight:1.55 }}>
      납품한 레포에서 Claude Code 를 열고 붙여넣으면 캡처 → 문안·이미지 → 검사 → 게시를 순서대로 진행합니다. 순서와 준비는 SI Hub 「납품 포트폴리오 가이드 (캡처·제작·게시)」.
      <br />처음이면: Claude Code 의 firstpip-core 플러그인에 SI Hub API 키가 있어야 문서를 읽습니다(SI Hub 웹 → 내 API 키).
    </div>
  );
}

// ─── 상단 공통: 제목 + 화면 탭 (2026-11-04) ───
// 워크룸 목록과 캘린더가 같은 자리·같은 모양으로 쓴다. 전에는 캘린더가 아이콘 버튼 사이의 '📅 캘린더'와 '← 워크룸'으로만
// 이어져 다른 사이트처럼 보였다. 캘린더에서는 calendar.jsx 헤더 칸에 포털로 들어간다(.fpcal 초기화 CSS 를 이기도록 모두 인라인 스타일).
function AppBrand({ connected, current, onGo, notesNew = 0 }) {
  const tab = (name, label, badge = 0) => {
    const on = current === name;
    return (
      <button key={name} type="button" aria-current={on ? 'page' : undefined} onClick={() => { if (!on) onGo(name); }}
        style={{ margin:0, padding:'0.34rem 0.85rem', borderRadius:7, border:'none', lineHeight:1.35, whiteSpace:'nowrap',
          background: on ? 'var(--surface)' : 'transparent', color: on ? 'var(--text)' : 'var(--text2)',
          fontSize:'0.86rem', fontWeight: on ? 600 : 500, cursor: on ? 'default' : 'pointer',
          boxShadow: on ? '0 1px 3px var(--shadow)' : 'none', fontFamily:'inherit', position:'relative' }}>{label}{badge > 0 && !on &&
          // 탭 폭을 늘리지 않게 오른쪽 위 모서리에 겹쳐 띄운다 — 폭이 늘면 좁은 화면에서 캘린더 상단이 두 줄이 된다
          <span aria-label={`새 글 ${badge}개`} style={{ position:'absolute', top:-5, right:-4, minWidth:16, padding:'0 4px', borderRadius:8, background:'var(--accent)', color:'#fff',
            fontSize:'0.66rem', fontWeight:700, lineHeight:'16px', textAlign:'center', fontVariantNumeric:'tabular-nums', boxShadow:'0 0 0 2px var(--surface2)', pointerEvents:'none' }}>{badge > 9 ? '9+' : badge}</span>}</button>
    );
  };
  return (
    <div className="app-brand" style={{ display:'flex', alignItems:'center', gap:12, margin:0, padding:0, minWidth:0 }}>
      <h1 className="app-brand-title" style={{ margin:0, padding:0, fontSize:'1.3rem', fontWeight:700, letterSpacing:'-0.02em', lineHeight:1.3,
        display:'flex', alignItems:'center', gap:8, whiteSpace:'nowrap' }}>퍼스트핍 워크룸 <LiveDot connected={connected} /></h1>
      <nav aria-label="화면" style={{ display:'inline-flex', gap:2, padding:2, margin:0, borderRadius:9,
        background:'var(--surface2)', border:'1px solid var(--border)' }}>
        {tab('table', '프로젝트')}{tab('calendar', '캘린더')}{NOTES_ENABLED && tab('notes', '포스트잇', notesNew)}
      </nav>
    </div>
  );
}

function UserMenu({ session, currentMember, displayName, isAdmin, onTeamMgr, onDeleted, onShortcuts, onSignOut }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const itemStyle = { display:'flex', alignItems:'center', gap:8, width:'100%', padding:'0.55rem 0.85rem',
    background:'transparent', border:'none', color:'var(--text)', cursor:'pointer', fontSize:'0.85rem',
    textAlign:'left', borderRadius:6 };
  const onItemHover = (e, on) => { e.currentTarget.style.background = on ? 'var(--surface2)' : 'transparent'; };
  const select = (fn) => () => { setOpen(false); fn && fn(); };

  return (
    <div ref={ref} style={{ position:'relative' }}>
      <button onClick={() => setOpen(o => !o)}
        style={{ display:'flex', alignItems:'center', gap:6, padding:'0.3rem 0.5rem 0.3rem 0.35rem', margin:0,
          borderRadius:8, border:'1px solid var(--border)', background: open?'var(--surface2)':'transparent',
          color:'var(--text)', cursor:'pointer', fontSize:'0.85rem', lineHeight:1.2, fontFamily:'inherit' }}>
        {currentMember && <MemberAvatar member={currentMember} size={22} />}
        <span className="um-name" style={{ fontWeight:500 }}>{displayName}</span>
        <span style={{ color:'var(--text2)', fontSize:'0.7rem', marginLeft:2, transform: open?'rotate(180deg)':'none', transition:'transform 0.15s' }}>▾</span>
      </button>
      {open && (
        <div style={{ position:'absolute', top:'calc(100% + 6px)', right:0, minWidth:240,
          background:'var(--surface)', border:'1px solid var(--border)', borderRadius:10,
          boxShadow:'0 12px 30px var(--shadow)', padding:6, zIndex:100,
          animation:'slideUp 0.15s ease-out' }}>
          <div style={{ padding:'0.6rem 0.85rem 0.7rem' }}>
            <div style={{ fontSize:'0.9rem', fontWeight:600, color:'var(--text)' }}>{displayName}</div>
            <div style={{ fontSize:'0.75rem', color:'var(--text2)', marginTop:2 }}>{session?.user?.email}</div>
            {isAdmin && <span style={{ display:'inline-block', marginTop:6, fontSize:'0.65rem', padding:'0.1rem 0.4rem',
              borderRadius:4, background:'color-mix(in srgb, var(--accent) 19%, transparent)', color:'var(--accent)', fontWeight:600 }}>관리자</span>}
          </div>
          {isAdmin && (
            <>
              <div style={{ height:1, background:'var(--border)', margin:'2px 6px' }} />
              <button onClick={select(onTeamMgr)} style={itemStyle}
                onMouseEnter={e=>onItemHover(e,true)} onMouseLeave={e=>onItemHover(e,false)}>
                <span style={{ width:18 }}>👥</span> 팀원 관리
              </button>
            </>
          )}
          <div style={{ height:1, background:'var(--border)', margin:'2px 6px' }} />
          {/* 워크룸에 없는 프로젝트용 전역 진입점 — 워크룸 프로젝트 줄 없이 시작 문장만 복사 */}
          <div style={{ ...itemStyle, cursor:'default', flexDirection:'column', alignItems:'flex-start', gap:4 }}>
            <div style={{ display:'flex', alignItems:'center', gap:6 }}><span style={{ width:18 }}>📋</span> 납품 포트폴리오 만들기</div>
            <CapturePromptButton label="시작 문장 복사 (워크룸에 없는 프로젝트)" style={{ paddingLeft:24 }} />
          </div>
          <button onClick={select(onDeleted)} style={itemStyle}
            onMouseEnter={e=>onItemHover(e,true)} onMouseLeave={e=>onItemHover(e,false)}>
            <span style={{ width:18 }}>🗑</span> 최근 삭제
          </button>
          <div style={{ height:1, background:'var(--border)', margin:'2px 6px' }} />
          <button onClick={select(onShortcuts)} style={itemStyle}
            onMouseEnter={e=>onItemHover(e,true)} onMouseLeave={e=>onItemHover(e,false)}>
            <span style={{ width:18 }}>⌨︎</span> 단축키 도움말
            <kbd style={{ marginLeft:'auto', padding:'0.05rem 0.35rem', borderRadius:4, background:'var(--surface2)',
              border:'1px solid var(--border)', fontSize:'0.7rem', fontFamily:'monospace' }}>?</kbd>
          </button>
          <div style={{ height:1, background:'var(--border)', margin:'2px 6px' }} />
          <button onClick={select(onSignOut)} style={{ ...itemStyle, color:'var(--red)' }}
            onMouseEnter={e=>onItemHover(e,true)} onMouseLeave={e=>onItemHover(e,false)}>
            <span style={{ width:18 }}>↪</span> 로그아웃
          </button>
        </div>
      )}
    </div>
  );
}

// ─── StatCard ───
function StatCard({ title, value, sub, color, delay }) {
  return (
    <div className={`fade-in delay-${delay}`} style={{
      background:'var(--surface)', borderRadius:12, padding:'1.25rem 1.5rem',
      border:'1px solid var(--border)', flex:'1 1 180px', minWidth:160,
    }}>
      <div style={{ fontSize:'0.85rem', color:'var(--text2)', marginBottom:4 }}>{title}</div>
      <div style={{ fontSize:'1.8rem', fontWeight:700, color:color||'var(--text)', lineHeight:1.2 }}>{value}</div>
      {sub && <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginTop:4 }}>{sub}</div>}
    </div>
  );
}


// ─── MonthlyChart ───
// ─── 지원 퍼널 (2026-10-22, migration 20261022150000_wishket_funnel_events) ───
// 위시켓 수주가 줄어든 원인이 '어느 단계'에서 생겼는지 보기 위한 표. 원천은 위시켓 알림(지원·열람·미팅·계약) —
// 워크룸 row 는 지원종료 정리로 지워져 분모가 남지 않으므로 쓰지 않는다.
// 정의 (지원 건 하나를 지원월 코호트에 넣고, 같은 공고 제목의 이후 이벤트를 잇는다 — 'apply' 알림엔 공고 id 가 없다):
//   열람 = 지원 후 7일 안 · 미팅 = 30일 안(미팅 제안/일정 안내) · 계약 = 60일 안 체결
//   기간이 아직 다 지나지 않은 지원이 20% 넘게 섞인 칸은 회색 + '반영 N%' — 덜 익은 코호트가 하락처럼 보이는 착시 방지.
//   데모 방문 = 지원 후 30일 안에 그 공고 데모(결과물)에 외부 방문(visitSessions 의 유력 + 미확인 — 우리 쪽·크롤러·열람 전 제외)이 있었나 — 방문 수집이 10/21 부터라 그 이후 지원만.
// 표본이 작다(월 40~80 지원, 계약 0~4) — 월별 계약률은 흔들림이 크니 90일 비교와 건수를 함께 볼 것.
const FUNNEL_H = { view: 7, meeting: 30, contract: 60, high: 30 };   // 일
const FUNNEL_MATURE = 0.8;
const SHOWCASE_TRACK_START = Date.parse('2026-10-21T00:00:00+09:00');
const DAY = 86400000;

// 공고 제목 비교 키 — 위시켓이 알림 종류마다 제목을 다르게 인코딩한다(실측 2026-11-12: 지원·미팅 알림 '비긴 -&gt; 데이터라이즈',
//   열람 알림 '비긴 -> 데이터라이즈'). 'apply' 알림엔 공고 id 가 없어 제목이 유일한 연결 고리라, 엔티티·공백을 풀어서 비교한다.
const FUNNEL_ENTITY = { '&gt;': '>', '&lt;': '<', '&amp;': '&', '&quot;': '"', '&#39;': "'", '&#x27;': "'", '&nbsp;': ' ' };
const funnelTitleKey = (t) => String(t || '').replace(/&(?:gt|lt|amp|quot|nbsp|#39|#x27);/g, m => FUNNEL_ENTITY[m]).replace(/\s+/g, ' ').trim();

function buildFunnelCohorts(rawEvents, projects, visitCtx) {
  const events = rawEvents.map(e => ({ ...e, project_title: funnelTitleKey(e.project_title) }));
  const byTitle = new Map();
  for (const e of events) {
    let m = byTitle.get(e.project_title);
    if (!m) byTitle.set(e.project_title, (m = { view: [], meeting: [], contract: [] }));
    if (m[e.kind]) m[e.kind].push(Date.parse(e.occurred_at));
  }
  // 공고 → 워크룸 slug (결과물 방문 단계용): 열람 알림의 공고 id → wishket_url, 없으면 제목 일치
  const slugById = new Map(), slugByTitle = new Map(), projBySlug = new Map();
  for (const p of projects) {
    projBySlug.set(p.slug, p);
    const id = (String(p.wishket_url || '').match(/\/project\/(?:view\/)?(\d+)/) || [])[1];
    if (id) slugById.set(id, p.slug);
    if (p.title) slugByTitle.set(funnelTitleKey(p.title), p.slug);
  }
  const idByTitle = new Map();
  for (const e of events) if (e.wishket_project_id && !idByTitle.has(e.project_title)) idByTitle.set(e.project_title, e.wishket_project_id);
  const highCache = new Map();
  const highAt = (slug) => {
    if (!highCache.has(slug)) {
      const rows = visitCtx.visitsBySlug?.[slug], p = projBySlug.get(slug);
      const hs = rows && p ? visitSessions(rows, p, visitCtx.views?.[slug], visitCtx.cross).filter(v => v.level !== 'skip') : [];
      highCache.set(slug, hs.map(v => Date.parse(v.start)));
    }
    return highCache.get(slug);
  };
  const first = (arr, t0, days) => { const hit = (arr || []).filter(t => t >= t0 - 3600000 && t <= t0 + days * DAY); return hit.length ? Math.min(...hit) : null; };
  return events.filter(e => e.kind === 'apply').map(e => {
    const t0 = Date.parse(e.occurred_at), m = byTitle.get(e.project_title) || {};
    const slug = slugById.get(idByTitle.get(e.project_title)) || slugByTitle.get(e.project_title);
    const at = {
      view: first(m.view, t0, FUNNEL_H.view),
      meeting: first(m.meeting, t0, FUNNEL_H.meeting),
      contract: first(m.contract, t0, FUNNEL_H.contract),
      high: t0 >= SHOWCASE_TRACK_START && slug ? first(highAt(slug), t0, FUNNEL_H.high) : null,
    };
    const lat = Object.fromEntries(Object.entries(at).map(([k, v]) => [k, v == null ? null : Math.max(0, (v - t0) / DAY)]));
    return {
      t0, title: e.project_title, lat,
      view: at.view != null,
      meeting: at.meeting != null,
      contract: at.contract != null,
      high: t0 >= SHOWCASE_TRACK_START ? (slug ? at.high != null : null) : undefined,
    };
  });
}

// 단계별 '지원 → 첫 이벤트' 걸린 일수의 누적 분포. 기간이 다 지난 지원만 쓴다(최근 지원을 넣으면 빨리 온 건만 섞여 앞으로 쏠린다).
//   반환 (stage, ageDays) → 기간 안에 결국 일어난 이벤트 중 지원 후 ageDays 안에 일어난 비율. 표본이 5건 미만이면 null.
function funnelLatencyCdf(cohorts, now = Date.now()) {
  const sorted = {};
  for (const stage of Object.keys(FUNNEL_H)) {
    sorted[stage] = cohorts.filter(c => c.t0 + FUNNEL_H[stage] * DAY <= now && c.lat?.[stage] != null).map(c => c.lat[stage]).sort((a, b) => a - b);
  }
  return (stage, ageDays) => {
    const xs = sorted[stage];
    if (!xs || xs.length < 5) return null;
    if (ageDays >= FUNNEL_H[stage]) return 1;
    let lo = 0, hi = xs.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (xs[mid] <= ageDays) lo = mid + 1; else hi = mid; }
    return lo / xs.length;
  };
}

// rs 중 stage 기간이 다 지난 건만으로 비율. 덜 익은 건이 20% 넘으면 회색 칸 — 그래도 지금까지의 건수(k/n)는 사실이니 보여 주고,
//   cdf 가 있으면 '반영'(과거 지원 기준으로 지금쯤 결과의 몇 %가 들어왔어야 하나 = 지원별 경과일의 누적 분포 평균)을 붙인다.
//   반영이 낮은 칸의 비율은 아직 오를 수 있는 하한 — 다 지난 달과 나란히 비교하면 하락처럼 보이는 착시가 생긴다.
function funnelRate(rs, stage, base = null, now = Date.now(), cdf = null) {
  const pool = rs.filter(r => (base ? r[base] : true) && (stage !== 'high' || r.high !== undefined));
  if (!pool.length) return null;
  const mature = pool.filter(r => r.t0 + FUNNEL_H[stage] * DAY <= now && r[stage] !== null);
  if (mature.length < pool.length * FUNNEL_MATURE) {
    const known = pool.filter(r => r[stage] !== null);
    const k = known.filter(r => r[stage]).length, n = known.length;
    const fs = cdf ? known.map(r => cdf(stage, (now - r.t0) / DAY)) : [];
    const done = fs.length && fs.every(f => f != null) ? fs.reduce((a, b) => a + b, 0) / fs.length : null;
    return { pending: true, k, n, pct: n ? (100 * k / n) : 0, done };
  }
  const k = mature.filter(r => r[stage]).length;
  return { k, n: mature.length, pct: mature.length ? (100 * k / mature.length) : 0 };
}

function FunnelCell({ r, strong }) {
  if (r === null) return <span style={{ color:'var(--text2)' }}>—</span>;
  if (r.pending && !r.n) return <span style={{ color:'var(--text2)' }} title="아직 판정할 수 있는 지원이 없음">—</span>;
  if (r.pending) {
    const tip = `기간이 아직 다 지나지 않음 — 지금까지 ${r.k}/${r.n}건` + (r.done != null ? `. 과거 지원 기준으로 지금쯤 결과의 약 ${Math.round(r.done * 100)}%가 들어왔어야 함 (나머지는 앞으로 더 생길 수 있음)` : '');
    return (
      <span style={{ whiteSpace:'nowrap', color:'var(--text2)' }} title={tip}>
        <span style={{ fontWeight:500 }}>{r.pct.toFixed(0)}%</span>
        <span style={{ fontSize:'0.75rem' }}> {r.k}/{r.n}</span>
        {r.done != null && <div style={{ fontSize:'0.7rem' }}>반영 {Math.round(r.done * 100)}%</div>}
      </span>
    );
  }
  return (
    <span style={{ whiteSpace:'nowrap' }}>
      <b style={{ fontWeight: strong ? 700 : 600 }}>{r.pct.toFixed(0)}%</b>
      <span style={{ color:'var(--text2)', fontSize:'0.75rem' }}> {r.k}/{r.n}</span>
    </span>
  );
}

function FunnelAnalysis({ data }) {
  const visitCtx = React.useContext(VisitCtx);
  const [events, setEvents] = useState(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    selectAll(() => supabase.from('wishket_funnel_events').select('kind,project_title,wishket_project_id,occurred_at').order('occurred_at').order('event_key'))
      .then(({ data: ev, error }) => { if (error) setErr(true); else setEvents(ev || []); });
  }, []);
  const cohorts = useMemo(() => (events ? buildFunnelCohorts(events, data, visitCtx) : []), [events, data, visitCtx]);
  const cdf = useMemo(() => funnelLatencyCdf(cohorts), [cohorts]);
  if (err) return null;   // 테이블 미배포 등 — 카드만 숨긴다
  const now = Date.now();
  // 최근 8개월 (KST 월 키)
  const [y0, m0] = kstDateStr().split('-').map(Number);
  const months = [];
  for (let i = 7; i >= 0; i--) { const idx = y0 * 12 + (m0 - 1) - i; months.push(`${Math.floor(idx / 12)}-${String(idx % 12 + 1).padStart(2, '0')}`); }
  const monthOf = (t) => kstDateStr(new Date(t)).slice(0, 7);
  const byMonth = Object.fromEntries(months.map(k => [k, cohorts.filter(c => monthOf(c.t0) === k)]));
  // 최근 90일 vs 직전 90일 — 단계마다 '기간이 다 지난' 가장 최근 90일 지원끼리 비교한다.
  //   예: 미팅(30일)은 30~120일 전 지원 vs 120~210일 전 지원. 그냥 최근 90일을 쓰면 미팅·계약은 늘 덜 찬 값이 된다.
  const win = (from, to) => cohorts.filter(c => c.t0 >= now - to * DAY && c.t0 < now - from * DAY);
  const fmtD = (daysAgo) => { const d = new Date(now - daysAgo * DAY + 9 * 3600000); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
  const stages = [
    { key: 'view', label: '열람', sub: '7일 안' },
    { key: 'high', label: '데모 방문', sub: '10/21~' },
    { key: 'meeting', label: '미팅', sub: '30일 안' },
    { key: 'contract', label: '계약', sub: '60일 안' },
  ];
  const conv = [
    { key: 'meeting', base: 'view', label: '열람→미팅' },
    { key: 'contract', base: 'meeting', label: '미팅→계약' },
  ];
  const th = { padding:'0.4rem 0.5rem', textAlign:'right', fontWeight:600, color:'var(--text2)', fontSize:'0.75rem', whiteSpace:'nowrap', borderBottom:'1px solid var(--border)' };
  const td = { padding:'0.4rem 0.5rem', textAlign:'right', fontSize:'0.85rem', borderBottom:'1px solid var(--border)' };
  const stickyCol = { textAlign:'left', position:'sticky', left:0, background:'var(--surface)', zIndex:1 };   // 모바일 가로 스크롤 중에도 월이 보이게
  return (
    <div style={{ background:'var(--surface)', borderRadius:12, padding:'1.5rem', border:'1px solid var(--border)', marginTop:'1rem' }}>
      <div style={{ display:'flex', alignItems:'baseline', justifyContent:'space-between', marginBottom:'1rem', flexWrap:'wrap', gap:8 }}>
        <h3 style={{ fontSize:'1rem', fontWeight:600, margin:0 }}>지원 퍼널</h3>
        <span style={{ fontSize:'0.75rem', color:'var(--text2)' }}>지원월 기준 · 위시켓 알림 원천 (삭제된 공고 포함)</span>
      </div>
      {!events ? <div style={{ fontSize:'0.85rem', color:'var(--text2)' }}>불러오는 중…</div> : (
        <>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(150px, 1fr))', gap:8, marginBottom:'1.25rem' }}>
            {[...stages.filter(s => s.key !== 'high'), ...conv].map(s => {
              const h = FUNNEL_H[s.key];
              const [cur, prev] = [win(h, h + 90), win(h + 90, h + 180)].map(rs => funnelRate(rs, s.key, s.base || null, now));
              const delta = cur && prev && !cur.pending && !prev.pending ? cur.pct - prev.pct : null;
              return (
                <div key={s.label} style={{ padding:'0.6rem 0.75rem', borderRadius:8, background:'var(--surface2)', border:'1px solid var(--border)' }}>
                  <div style={{ fontSize:'0.75rem', color:'var(--text2)' }} title={`${fmtD(h + 90)}~${fmtD(h)} 지원 (기간이 다 지난 최근 90일) vs 그 직전 90일`}>
                    {s.label}{s.sub ? ` (${s.sub})` : ''} · {fmtD(h + 90)}~{fmtD(h)} 지원
                  </div>
                  <div style={{ fontSize:'1.15rem', marginTop:2 }}><FunnelCell r={cur} strong /></div>
                  <div style={{ fontSize:'0.75rem', color:'var(--text2)', marginTop:2 }}>
                    직전 90일 {prev && !prev.pending ? `${prev.pct.toFixed(0)}%` : '—'}
                    {delta != null && <span style={{ marginLeft:6, fontWeight:600, color: delta < 0 ? 'var(--red)' : 'var(--green)' }}>{delta > 0 ? '▲' : delta < 0 ? '▼' : ''}{Math.abs(delta).toFixed(0)}%p</span>}
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', minWidth:640 }}>
              <thead>
                <tr>
                  <th style={{ ...th, ...stickyCol }}>지원월</th>
                  <th style={th}>지원</th>
                  {stages.map(s => <th key={s.key} style={th}>{s.label}<div style={{ fontWeight:400 }}>{s.sub}</div></th>)}
                  {conv.map(s => <th key={s.label} style={th}>{s.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {months.map(k => {
                  const rs = byMonth[k];
                  return (
                    <tr key={k}>
                      <td style={{ ...td, ...stickyCol, fontFamily:'monospace', color:'var(--text2)' }}>{k}</td>
                      <td style={{ ...td, fontWeight:600 }}>{rs.length || '—'}</td>
                      {stages.map(s => <td key={s.key} style={td}>{rs.length ? <FunnelCell r={funnelRate(rs, s.key, null, now, cdf)} /> : '—'}</td>)}
                      {conv.map(s => <td key={s.label} style={td}>{rs.length ? <FunnelCell r={funnelRate(rs, s.key, s.base, now, cdf)} /> : '—'}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop:8, fontSize:'0.75rem', color:'var(--text2)', lineHeight:1.6 }}>
            위 카드는 단계마다 기간이 다 지난 가장 최근 90일 지원을 그 직전 90일과 비교합니다(그래서 단계별 날짜 범위가 다름).
            같은 공고 제목으로 지원 이후 이벤트를 잇습니다. 회색 칸은 기간이 아직 다 지나지 않은 달의 현재까지 값입니다. '반영'은 과거 지원 기준으로 지금쯤 결과의 몇 %가 들어왔어야 하는지 — 낮을수록 앞으로 더 오를 수 있으니 다 지난 달과 바로 비교하지 마세요.
            '열람'은 위시켓 첫 열람 알림 기준입니다 — 다시 열어 본 것은 알림이 없어 셀 수 없고, 7일 안에 전체 열람의 약 95%가 들어옵니다.
            알림이 오지 않는 열람도 있어(미팅까지 갔는데 열람 알림이 없는 건 존재) 실제보다 약간 낮게 나옵니다.
            '데모 방문'은 지원 후 30일 안에 그 공고 데모에 외부 방문(우리 쪽·크롤러·열람 전을 뺀 방문 — '발주처 유력'과 '미확인' 모두)이 있었던 비율로, 방문 수집이 시작된 10/21 이후 지원만 셉니다. 월 지원 수십 건·계약 몇 건 규모라 월별 계약률은 흔들림이 큽니다 — 90일 비교와 건수를 함께 보세요.
          </div>
        </>
      )}
    </div>
  );
}

// ─── 미팅 후 미선정 사유 (2026-10-23, migration 20261023120000_lost_reasons) ───
// 지원 퍼널에서 '미팅 → 계약' 이 가장 크게 무너졌는데 그 이유는 어디에도 남지 않았다. 미선정 건은 삭제 버튼·자동정리로
// row 가 사라지므로, 감사 로그 삭제 스냅샷에서 '미팅까지 갔다가 수주 없이 삭제된 건'을 뽑아(lost_after_meeting) 사유를 받는다.
// 사유는 여러 개 고를 수 있고, 모르면 '모름'도 기록이다 — 빈칸과 구분해야 집계가 정직하다.
const LOST_REASONS = [
  { key: 'price',       label: '가격' },
  { key: 'schedule',    label: '일정·납기' },
  { key: 'capability',  label: '기술·역량 신뢰' },
  { key: 'reference',   label: '레퍼런스 부족' },
  { key: 'competitor',  label: '경쟁사 선정' },
  { key: 'client_hold', label: '클라이언트 보류·취소' },
  { key: 'scope',       label: '요구사항 불일치' },
  { key: 'impression',  label: '미팅 인상·소통' },
  { key: 'unknown',     label: '모름' },
];
const LOST_LABEL = Object.fromEntries(LOST_REASONS.map(r => [r.key, r.label]));
// 2026-10-23 숨김 — 사용자 결정(사유를 기록하지 않음). 테이블·RPC 는 남겨 두었으니 true 로 되돌리면 다시 보인다.
const SHOW_LOST_REASONS = false;

function LostReasonRow({ item, saved, onSave }) {
  const [sel, setSel] = useState(saved?.reasons || []);
  const [note, setNote] = useState(saved?.note || '');
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify([...sel].sort()) !== JSON.stringify([...(saved?.reasons || [])].sort()) || note !== (saved?.note || '');
  const toggle = (k) => setSel(s => s.includes(k) ? s.filter(x => x !== k) : [...s, k]);
  return (
    <div style={{ padding:'0.6rem 0.75rem', borderRadius:8, background:'var(--surface2)', border:'1px solid var(--border)' }}>
      <div style={{ display:'flex', alignItems:'baseline', gap:8, flexWrap:'wrap', marginBottom:6 }}>
        <span style={{ fontWeight:600, fontSize:'0.85rem', flex:'1 1 200px', minWidth:0 }}>{item.title || item.slug}</span>
        <span style={{ fontSize:'0.75rem', color:'var(--text2)', whiteSpace:'nowrap' }}>
          {item.budget ? `${fmtBudget(item.budget)} · ` : ''}미팅 {item.meeting_at ? String(item.meeting_at).slice(0, 10) : '—'} · 정리 {String(item.deleted_at).slice(0, 10)}{item.direct ? ' · 직거래' : ''}
        </span>
      </div>
      <div style={{ display:'flex', gap:4, flexWrap:'wrap', marginBottom:6 }}>
        {LOST_REASONS.map(r => {
          const on = sel.includes(r.key);
          return (
            <button key={r.key} onClick={() => toggle(r.key)} aria-pressed={on}
              style={{ padding:'0.2rem 0.55rem', borderRadius:12, fontSize:'0.75rem', cursor:'pointer',
                border:`1px solid ${on ? 'var(--accent)' : 'var(--border)'}`, background: on ? 'var(--surface-accent-mid)' : 'transparent', color: on ? 'var(--text)' : 'var(--text2)' }}>
              {r.label}
            </button>
          );
        })}
      </div>
      <div style={{ display:'flex', gap:6 }}>
        <input value={note} onChange={e => setNote(e.target.value)} placeholder="메모 (선택)" title="예: 클라이언트가 2,000만 이하 원함"
          style={{ flex:1, minWidth:0, padding:'0.3rem 0.5rem', borderRadius:6, border:'1px solid var(--border)', background:'var(--surface)', color:'var(--text)', fontSize:'0.8rem' }} />
        <button disabled={!sel.length || !dirty || busy} onClick={async () => { setBusy(true); await onSave(item, sel, note.trim()); setBusy(false); }}
          style={btn.secondary({ fontSize:'0.75rem', padding:'0.3rem 0.7rem', opacity: (!sel.length || !dirty) ? 0.5 : 1 })}>
          {busy ? '저장 중…' : saved ? '수정' : '저장'}
        </button>
      </div>
    </div>
  );
}

function LostReasonsCard({ session }) {
  const [items, setItems] = useState(null);
  const [saved, setSaved] = useState({});
  const [err, setErr] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [showAllPending, setShowAllPending] = useState(false);   // 미기록은 처음 3건만 — 카드가 길어지지 않게
  useEffect(() => {
    Promise.all([supabase.rpc('lost_after_meeting'), supabase.from('lost_reasons').select('*')]).then(([l, r]) => {
      if (l.error || r.error) { setErr(true); return; }
      setItems((l.data || []).filter(x => !x.direct));   // 직거래는 위시켓 퍼널 밖
      setSaved(Object.fromEntries((r.data || []).map(x => [x.slug, x])));
    });
  }, []);
  const save = async (item, reasons, note) => {
    const row = { slug: item.slug, title: item.title, reasons, note: note || null, recorded_by: session?.user?.email || null, recorded_at: new Date().toISOString() };
    const { error } = await supabase.from('lost_reasons').upsert(row, { onConflict: 'slug' });
    if (!error) setSaved(s => ({ ...s, [item.slug]: row }));
  };
  if (err) return null;   // 테이블·함수 미배포 등
  const pending = (items || []).filter(x => !saved[x.slug]);
  const done = (items || []).filter(x => saved[x.slug]);
  const counts = {};
  for (const x of done) for (const k of saved[x.slug].reasons || []) counts[k] = (counts[k] || 0) + 1;
  const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return (
    <div style={{ background:'var(--surface)', borderRadius:12, padding:'1.5rem', border:'1px solid var(--border)', marginTop:'1rem' }}>
      <div style={{ display:'flex', alignItems:'baseline', justifyContent:'space-between', marginBottom:'0.75rem', flexWrap:'wrap', gap:8 }}>
        <h3 style={{ fontSize:'1rem', fontWeight:600, margin:0 }}>미팅 후 미선정 사유</h3>
        <span style={{ fontSize:'0.75rem', color:'var(--text2)' }}>미팅까지 갔다가 수주 없이 정리된 위시켓 건 · {items ? `기록 ${done.length}/${items.length}` : ''}</span>
      </div>
      {!items ? <div style={{ fontSize:'0.85rem', color:'var(--text2)' }}>불러오는 중…</div> : (
        <>
          {ranked.length > 0 ? (
            <div style={{ display:'flex', flexDirection:'column', gap:6, marginBottom:'1rem' }}>
              {ranked.map(([k, n]) => (
                <div key={k} style={{ display:'flex', alignItems:'center', gap:12 }}>
                  <div style={{ width:110, fontSize:'0.8rem', color:'var(--text2)', textAlign:'right', flexShrink:0 }}>{LOST_LABEL[k] || k}</div>
                  <div style={{ flex:1, background:'var(--surface2)', borderRadius:4, height:20, overflow:'hidden' }}>
                    <div style={{ width:`${Math.max(100 * n / done.length, 4)}%`, height:'100%', background: k === 'unknown' ? 'var(--text2)' : 'var(--red)', borderRadius:4 }} />
                  </div>
                  <div style={{ width:70, fontSize:'0.8rem', color:'var(--text2)', flexShrink:0 }}>{n}건 · {Math.round(100 * n / done.length)}%</div>
                </div>
              ))}
              <div style={{ fontSize:'0.75rem', color:'var(--text2)' }}>한 건에 사유 여러 개 가능 — 비율은 기록된 {done.length}건 대비</div>
            </div>
          ) : <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginBottom:'0.75rem' }}>아직 기록된 사유가 없습니다. 기억나는 건부터 골라 주세요 — 모르면 '모름'도 기록입니다.</div>}
          {pending.length > 0 && <div style={{ fontSize:'0.8rem', fontWeight:600, color:'var(--text2)', margin:'0.25rem 0 6px' }}>사유 미기록 {pending.length}건</div>}
          <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
            {(showAllPending ? pending : pending.slice(0, 3)).map(x => <LostReasonRow key={x.slug} item={x} saved={null} onSave={save} />)}
          </div>
          {pending.length > 3 && (
            <button onClick={() => setShowAllPending(v => !v)} style={btn.ghost({ fontSize:'0.8rem', marginTop:8, padding:'0.2rem 0', display:'block' })}>
              {showAllPending ? '▲ 미기록 접기' : `▼ 미기록 ${pending.length - 3}건 더 보기`}
            </button>
          )}
          {done.length > 0 && (
            <button onClick={() => setShowDone(v => !v)} style={btn.ghost({ fontSize:'0.8rem', marginTop:8, padding:'0.2rem 0' })}>
              {showDone ? '▲' : '▼'} 기록한 건 {done.length}개 {showDone ? '접기' : '보기·수정'}
            </button>
          )}
          {showDone && <div style={{ display:'flex', flexDirection:'column', gap:6, marginTop:6 }}>
            {done.map(x => <LostReasonRow key={x.slug} item={x} saved={saved[x.slug]} onSave={save} />)}
          </div>}
        </>
      )}
    </div>
  );
}

function MonthlyChart({ data, convStats }) {
  // 월별 **수주** 추이만 그린다 (2026-10-01). 이전엔 지원 건수 막대 위에 수주를 겹쳤는데, 미팅 없이 떨어진 건은
  // 지원종료 자동정리로 row 가 사라져 오래된 달일수록 지원 막대가 실제보다 낮았다(퍼널에서 지원 단계를 뺀 것과 같은 이유).
  // 월 기준도 지원일이 아니라 **수주 전환 시점**(history 의 첫 won 이상 날짜) — 6월 지원·9월 수주가 6월에 찍히던 문제.
  // 모집단은 상단 KPI 와 동일(convStats.rows: 라이브 ∪ 삭제 스냅샷, 직계약 제외). 없으면 라이브 row 로 대체.
  const monthData = useMemo(() => {
    // 최근 6개월 키를 KST 연·월 산술로 만든다. 이전의 setUTCMonth + kstDateStr 조합은 KST 자정이 UTC 로는 전날이라
    // 월초(1일)에 달이 하나씩 밀리고 키가 겹쳐 6월·9월 칸이 사라졌다 (2026-10-01 실측).
    const months = {};
    const [y0, m0] = kstDateStr().split('-').map(Number);
    for (let i = 5; i >= 0; i--) {
      const idx = y0 * 12 + (m0 - 1) - i;
      months[`${Math.floor(idx / 12)}-${String(idx % 12 + 1).padStart(2, '0')}`] = { won:0, amount:0 };
    }
    if (convStats?.rows) {
      for (const r of convStats.rows) {
        if (!r.secured || !r.secured_month || !months[r.secured_month]) continue;
        months[r.secured_month].won++;
        months[r.secured_month].amount += contractNet(parseBudgetNum(r.budget));   // 위시켓 건만이라 수수료 차감 일괄 적용
      }
    } else {
      data.forEach(d => {
        if (!SECURED_STATUSES.includes(d.current_status) || isDirectContract(d)) return;
        const m = (d.history||[]).find(h => SECURED_STATUSES.includes(h.status))?.date?.slice(0,7);
        if (!m || !months[m]) return;
        months[m].won++; months[m].amount += contractNet(parseBudgetNum(d.budget));
      });
    }
    return Object.entries(months).sort((a,b) => a[0].localeCompare(b[0]));
  }, [data, convStats]);
  if (monthData.length === 0) return null;
  const maxVal = Math.max(...monthData.map(([,v]) => v.won), 1);
  const total = monthData.reduce((s,[,v]) => s+v.won, 0);
  return (
    <div style={{ background:'var(--surface)', borderRadius:12, padding:'1.5rem', border:'1px solid var(--border)', marginTop:'1rem' }}>
      <div style={{ display:'flex', alignItems:'baseline', justifyContent:'space-between', marginBottom:'1.25rem', flexWrap:'wrap', gap:8 }}>
        <h3 style={{ fontSize:'1rem', fontWeight:600, margin:0 }}>월별 수주 (최근 6개월)</h3>
        <span style={{ fontSize:'0.75rem', color:'var(--text2)' }}>수주 전환 시점 기준 · 위시켓 건 · {convStats ? '삭제분 포함' : '라이브만'} · 합계 {total}건</span>
      </div>
      <div style={{ display:'flex', alignItems:'flex-end', gap:8, height:140 }}>
        {monthData.map(([month,v]) => (
          <div key={month} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
            <div style={{ fontSize:'0.8rem', color: v.won>0 ? 'var(--green)' : 'var(--text2)', fontWeight: v.won>0 ? 600 : 400 }}>{v.won}</div>
            <div style={{ width:'100%', display:'flex', flexDirection:'column', alignItems:'center' }}>
              <div title={v.amount>0 ? `계약대금 ${fmtManwon(v.amount)}만원 (수수료 차감)` : undefined}
                style={{ width:'70%', height:Math.max((v.won/maxVal)*100,4), background: v.won>0 ? 'var(--green)' : 'var(--surface2)', borderRadius:'4px 4px 0 0' }} />
            </div>
            <div style={{ fontSize:'0.8rem', color:'var(--text2)' }}>{month.substring(5)}월</div>
            {v.amount > 0 && <div style={{ fontSize:'0.72rem', color:'var(--text2)' }}>{fmtManwon(v.amount)}만</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── BudgetAnalysis ───
function BudgetAnalysis({ data, convStats }) {
  // 예산 구간별 **미팅 → 수주** 전환율 (2026-10-01). 이전엔 분모가 '지원 완료 이후 전부'였는데, 지원 후 떨어진 건은
  // 삭제돼 빠지고 결과 없는 지원 완료 건은 남아 "지원 대비"도 "미팅 대비"도 아닌 값이었다. 상단 KPI 와 같은 모집단·정의.
  const ranges = useMemo(() => {
    const buckets = [
      { label:'~500만',      min:0,    max:500 },
      { label:'500~1000만',  min:500,  max:1000 },
      { label:'1000~2000만', min:1000, max:2000 },
      { label:'2000~5000만', min:2000, max:5000 },
      { label:'5000만+',     min:5000, max:Infinity },
    ];
    const rows = convStats?.rows
      ? convStats.rows.map(r => ({ budget: r.budget, secured: !!r.secured }))
      : data.filter(d => !isDirectContract(d) && (MEETING_REACHED_STATUSES.includes(d.current_status) || (d.history||[]).some(h => MEETING_REACHED_STATUSES.includes(h.status))))
            .map(d => ({ budget: d.budget, secured: SECURED_STATUSES.includes(d.current_status) }));
    return buckets.map(b => {
      const inRange = rows.filter(r => { const n = parseBudgetNum(r.budget); return n > 0 && n >= b.min && n < b.max; });
      const won = inRange.filter(r => r.secured).length;
      return { ...b, total:inRange.length, won, rate: inRange.length > 0 ? ((won/inRange.length)*100).toFixed(0) : '—' };
    }).filter(b => b.total > 0);
  }, [data, convStats]);
  if (ranges.length === 0) return null;
  return (
    <div style={{ background:'var(--surface)', borderRadius:12, padding:'1.5rem', border:'1px solid var(--border)', marginTop:'1rem' }}>
      <div style={{ display:'flex', alignItems:'baseline', justifyContent:'space-between', marginBottom:'1rem', flexWrap:'wrap', gap:8 }}>
        <h3 style={{ fontSize:'1rem', fontWeight:600, margin:0 }}>예산 구간별 미팅 → 수주 전환율</h3>
        <span style={{ fontSize:'0.75rem', color:'var(--text2)' }}>분모 = 미팅 완료 이상 · 위시켓 건 · {convStats ? '삭제분 포함' : '라이브만'}</span>
      </div>
      <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
        {ranges.map(r => (
          <div key={r.label} style={{ display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ width:90, fontSize:'0.8rem', color:'var(--text2)', textAlign:'right', flexShrink:0 }}>{r.label}</div>
            <div style={{ flex:1, background:'var(--surface2)', borderRadius:4, height:24, overflow:'hidden' }}>
              {r.total > 0 && <div style={{ width:`${Math.max((r.won/r.total)*100,3)}%`, height:'100%', background:'var(--green)', borderRadius:4, minWidth:r.won>0?20:0 }} />}
            </div>
            <div style={{ width:50, fontSize:'0.8rem', color:'var(--text2)', flexShrink:0 }}>{r.rate}%</div>
            <div style={{ width:50, fontSize:'0.8rem', color:'var(--text2)', flexShrink:0 }}>{r.won}/{r.total}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── FilterTabs ───
function FilterTabs({ active, onChange, counts }) {
  const tabs = [{ key:'all', label:'전체' }, ...STATUS_ORDER.map(s => ({ key:s, label:STATUS_META[s].label }))];
  const isMobile = useMediaQuery(MOBILE_MQ);
  return (
    <div className={isMobile ? 'hscroll' : undefined} style={{ display:'flex', gap:8, flexWrap:isMobile?'nowrap':'wrap', flex:isMobile?'1 1 100%':undefined, minWidth:0 }}>
      {tabs.map(t => {
        const count = t.key === 'all' ? counts.total : (counts[t.key]||0);
        if (t.key !== 'all' && count === 0) return null;
        const isActive = active === t.key;
        return (
          <button key={t.key} onClick={() => onChange(t.key)} style={btn.primary({
            padding:'0.45rem 0.9rem', fontSize:'var(--text-sm)', fontWeight:isActive?600:400,
            transition:'all 0.15s',
            background:isActive?'var(--accent)':'var(--surface2)', color:isActive?'#fff':'var(--text2)',
          })}>
            {t.key !== 'all' && STATUS_META[t.key]?.emoji+' '}{t.label} {count}
          </button>
        );
      })}
    </div>
  );
}

// ─── InlineMemo ───
function InlineMemo({ value, onSave }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value||'');
  const inputRef = useRef(null);
  useEffect(() => { if (editing && inputRef.current) inputRef.current.focus(); }, [editing]);
  if (!editing) {
    return (
      <span onClick={e => { e.stopPropagation(); setVal(value||''); setEditing(true); }}
        style={{ cursor:'text', minWidth:40, display:'inline-block' }}
        title="클릭하여 메모 편집">{value||'—'}</span>
    );
  }
  return (
    <input ref={inputRef} type="text" value={val}
      onClick={e => e.stopPropagation()}
      onChange={e => setVal(e.target.value)}
      onBlur={() => { if (val !== (value||'')) onSave(val); setEditing(false); }}
      onKeyDown={e => { if (e.key==='Enter') { if (val !== (value||'')) onSave(val); setEditing(false); } if (e.key==='Escape') setEditing(false); }}
      style={{ width:'100%', padding:'0.2rem 0.4rem', borderRadius:4, border:'1px solid var(--accent)', background:'var(--surface2)', color:'var(--text)', fontSize:'0.8rem', outline:'none' }}
    />
  );
}

// ─── MemberAvatar ───
function MemberAvatar({ member, size=20 }) {
  if (!member) return null;
  return (
    <span style={{
      width:size, height:size, borderRadius:'50%',
      background:member.color, color:'#fff',
      display:'inline-flex', alignItems:'center', justifyContent:'center',
      fontSize:size*0.5, fontWeight:700, flexShrink:0,
    }}>{member.name.charAt(0)}</span>
  );
}

// ─── MemberBadge ───
function MemberBadge({ member, role }) {
  if (!member) return null;
  return (
    <span style={{
      display:'inline-flex', alignItems:'center', gap:4,
      padding:'0.1rem 0.5rem 0.1rem 0.25rem', borderRadius:20,
      fontSize:'0.8rem', fontWeight:600,
      background:member.color+'30', color:member.color,
      border:`1px solid ${member.color}44`,
    }}>
      <MemberAvatar member={member} size={16} />
      {member.name}
      {role && <span style={{ fontSize:'0.8rem', opacity:0.7, marginLeft:1 }}>{role==='mgr'?'PM':role==='main'?'주':'부'}</span>}
    </span>
  );
}

// ─── AssignPicker ───
function AssignPicker({ label, members, value, onChange, exclude }) {
  const active = members.filter(m => m.is_active && m.id !== exclude);
  return (
    <div>
      <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginBottom:6, fontWeight:500 }}>{label}</div>
      <div style={{ display:'flex', gap:5, flexWrap:'wrap' }}>
        <button onClick={() => onChange(null)} style={{
          padding:'0.3rem 0.65rem', borderRadius:20, cursor:'pointer',
          border: !value ? '1px solid var(--accent)' : '1px solid var(--border)',
          background: !value ? 'color-mix(in srgb, var(--accent) 19%, transparent)' : 'transparent',
          color: !value ? 'var(--accent)' : 'var(--text2)',
          fontSize:'0.8rem', fontWeight: !value ? 600 : 400,
        }}>없음</button>
        {active.map(m => {
          const sel = value === m.id;
          return (
            <button key={m.id} onClick={() => onChange(sel ? null : m.id)} style={{
              padding:'0.25rem 0.6rem 0.25rem 0.3rem', borderRadius:20, cursor:'pointer',
              border: sel ? `1px solid ${m.color}` : '1px solid transparent',
              background: sel ? m.color+'30' : 'var(--surface2)',
              display:'inline-flex', alignItems:'center', gap:5,
            }}>
              <MemberAvatar member={m} size={16} />
              <span style={{ fontSize:'0.8rem', fontWeight:sel?600:400, color:sel?m.color:'var(--text2)' }}>{m.name}</span>
            </button>
          );
        })}
        {active.length === 0 && <span style={{ fontSize:'0.8rem', color:'var(--text2)', padding:'0.3rem 0', fontStyle:'italic' }}>팀원 없음 — 팀원 관리에서 추가하세요</span>}
      </div>
    </div>
  );
}

// ─── DeletedProjectsModal (최근 삭제 복원) ───

function DeletedProjectsModal({ onClose, onRestored, toast }) {
  const trapRef = useFocusTrap();
  const [list, setList] = useState(null);   // null=loading
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(null);   // 복원 진행 중인 slug

  const fetchList = useCallback(async () => {
    const { data, error } = await supabase.rpc('list_deleted_projects');
    if (error) { setErr(error.message); setList([]); return; }
    setErr(null); setList(data || []);
  }, []);

  useEffect(() => { fetchList(); }, [fetchList]);
  useEffect(() => {
    const h = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  const restore = async (slug) => {
    if (!window.confirm(`'${slug}'를 워크룸에 복원합니다.\n생성일·상태·미팅일 등 삭제 직전 값 그대로 되살아납니다. 계속할까요?`)) return;
    setBusy(slug);
    const { error } = await supabase.rpc('restore_deleted_project', { p_slug: slug });
    setBusy(null);
    if (error) { toast('복원 실패: ' + error.message, 'error'); return; }
    toast(`복원 완료 (${slug})`, 'success');
    setList(prev => prev.filter(r => r.slug !== slug));
    onRestored && onRestored();
  };

  const fmt = t => t ? String(t).slice(0, 16).replace('T', ' ') : '-';

  return (
    <div onClick={onClose} style={{ position:'fixed', inset:0, background:'var(--overlay)', backdropFilter:'blur(4px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1100 }}>
      <div ref={trapRef} role="dialog" aria-modal="true" onClick={e => e.stopPropagation()} style={{
        background:'var(--surface)', borderRadius:16, width:'100%', maxWidth:560,
        border:'1px solid var(--border)', animation:'slideUp 0.25s ease-out',
        boxShadow:'0 20px 60px var(--shadow)', maxHeight:'80vh', display:'flex', flexDirection:'column' }}>
        <div style={{ padding:'1.25rem 1.5rem', borderBottom:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center', flexShrink:0 }}>
          <div>
            <div style={{ fontWeight:700, fontSize:'1rem' }}>🗑 최근 삭제</div>
            <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginTop:2 }}>삭제된 프로젝트를 워크룸 DB에만 원상 복원합니다 (포트폴리오/배포 제외)</div>
          </div>
          <button onClick={onClose} style={btn.ghost({ fontSize:'1.1rem', padding:'2px 4px' })}>✕</button>
        </div>
        <div style={{ padding:'1rem 1.5rem', overflowY:'auto' }}>
          {list === null && !err && <div style={{ color:'var(--text2)', fontSize:'0.85rem' }}>불러오는 중…</div>}
          {err && (
            <div style={{ fontSize:'0.8rem', color:'var(--text2)' }}>
              <div style={{ color:'var(--red)', marginBottom:8, fontWeight:600 }}>삭제 기록을 불러오지 못했습니다.</div>
              <div>{err}</div>
              <div style={{ marginTop:6 }}>DB 구성이 레포 기준(supabase/migrations)과 다를 수 있습니다. 관리자에게 알려 주세요.</div>
            </div>
          )}
          {list && list.length === 0 && !err && <div style={{ color:'var(--text2)', fontSize:'0.85rem' }}>삭제된 프로젝트가 없습니다.</div>}
          {list && list.map(r => (
            <div key={r.slug + r.deleted_at} style={{ display:'flex', alignItems:'center', gap:10, padding:'0.6rem 0', borderBottom:'1px solid var(--border)' }}>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:'0.85rem', fontWeight:600, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{r.title || r.slug}</div>
                <div style={{ fontSize:'0.72rem', color:'var(--text2)', marginTop:2, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                  {r.slug} · 상태 {r.current_status || '-'} · 삭제 {fmt(r.deleted_at)}{r.deleted_by ? ' · ' + r.deleted_by : ''}
                </div>
              </div>
              <button onClick={() => restore(r.slug)} disabled={busy === r.slug}
                style={btn.primary({ padding:'0.3rem 0.75rem', borderRadius:'var(--radius-md)', fontSize:'0.78rem', cursor:busy===r.slug?'default':'pointer', opacity:busy===r.slug?0.6:1, flexShrink:0 })}>
                {busy === r.slug ? '복원 중…' : '복원'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── TeamMgrModal ───
function TeamMgrModal({ members, projects, onClose, onAdd, onUpdate, onDeactivate }) {
  const trapRef = useFocusTrap();
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(MEMBER_COLORS[0]);
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const handler = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const workload = useMemo(() => {
    const wl = {};
    if (!projects) return wl;
    projects.filter(p => ['interview','meeting_done'].includes(p.current_status)).forEach(p => {
      if (p.assigned_manager) wl[p.assigned_manager] = (wl[p.assigned_manager]||0) + 1;
      if (p.assigned_main)    wl[p.assigned_main]    = (wl[p.assigned_main]   ||0) + 1;
      if (p.assigned_sub)     wl[p.assigned_sub]     = (wl[p.assigned_sub]    ||0) + 1;
    });
    return wl;
  }, [projects]);

  const handleAdd = async () => {
    if (!newName.trim() || saving) return;   // Enter 연타로 중복 생성 방지
    setSaving(true);
    await onAdd({ name: newName.trim(), color: newColor });
    setNewName(''); setNewColor(MEMBER_COLORS[0]);
    setSaving(false);
  };

  const handleUpdate = async (id) => {
    if (!editName.trim()) return;
    setSaving(true);
    await onUpdate(id, { name: editName.trim(), color: editColor });
    setEditId(null); setSaving(false);
  };

  const active   = members.filter(m =>  m.is_active);
  const inactive = members.filter(m => !m.is_active);

  const inputS = { flex:1, padding:'0.45rem 0.7rem', borderRadius:8, border:'1px solid var(--border)', background:'var(--surface2)', color:'var(--text)', fontSize:'0.85rem', outline:'none' };
  // 팀원 행 버튼 — 전역 btn 헬퍼 기반. 과거 지역 헬퍼는 `1px solid ${col}44` 로 테두리를 만들었는데
  // col 이 var(--x) 토큰이 되면서 CSS 가 무효가 돼(0px none) 테두리가 사라져 있었다.
  const rowBtn = { padding:'0.25rem 0.6rem', borderRadius:'var(--radius-md)', fontSize:'var(--text-sm)', fontWeight:600 };

  return (
    <div onClick={onClose} style={{ position:'fixed', inset:0, background:'var(--overlay)', backdropFilter:'blur(4px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1100 }}>
      <div ref={trapRef} role="dialog" aria-modal="true" onClick={e => e.stopPropagation()} style={{
        background:'var(--surface)', borderRadius:16, width:'100%', maxWidth:460,
        border:'1px solid var(--border)', animation:'slideUp 0.25s ease-out',
        boxShadow:'0 20px 60px var(--shadow)', maxHeight:'80vh', display:'flex', flexDirection:'column',
      }}>
        <div style={{ padding:'1.25rem 1.5rem', borderBottom:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center', flexShrink:0 }}>
          <div>
            <div style={{ fontWeight:700, fontSize:'1rem' }}>팀원 관리</div>
            <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginTop:2 }}>미팅 담당자로 배정할 팀원을 관리합니다</div>
          </div>
          <button onClick={onClose} style={btn.ghost({ fontSize:'1.1rem', padding:'2px 4px' })}>✕</button>
        </div>

        <div style={{ padding:'1.25rem 1.5rem', overflowY:'auto', flex:1 }}>
          {/* Add */}
          <div style={{ marginBottom:'1.5rem' }}>
            <div style={{ fontSize:'0.8rem', fontWeight:600, color:'var(--text2)', marginBottom:8 }}>새 팀원 추가</div>
            <div style={{ display:'flex', gap:6, alignItems:'center', flexWrap:'wrap' }}>
              <input value={newName} onChange={e => setNewName(e.target.value)}
                onKeyDown={e => e.key==='Enter' && handleAdd()}
                placeholder="이름 입력"
                style={inputS} />
              <div style={{ display:'flex', gap:3, flexShrink:0 }}>
                {MEMBER_COLORS.map(c => (
                  <button key={c} onClick={() => setNewColor(c)} style={{
                    width:18, height:18, borderRadius:'50%', background:c,
                    border: newColor===c ? '2px solid #fff' : '2px solid transparent',
                    cursor:'pointer', padding:0, outline:'none',
                  }} />
                ))}
              </div>
              <button onClick={handleAdd} disabled={saving||!newName.trim()} style={{
                padding:'0.45rem 0.85rem', borderRadius:8, border:'none',
                cursor:newName.trim()?'pointer':'not-allowed',
                background:'var(--accent)', color:'#fff', fontSize:'0.8rem', fontWeight:600,
                opacity:saving||!newName.trim()?0.5:1, flexShrink:0,
              }}>추가</button>
            </div>
          </div>

          {/* Active */}
          {active.length > 0 && (
            <div style={{ marginBottom:'1rem' }}>
              <div style={{ fontSize:'0.8rem', fontWeight:600, color:'var(--text2)', marginBottom:8 }}>활성 팀원 ({active.length})</div>
              <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                {active.map(m => {
                  const wl = workload[m.id]||0;
                  const isEditing = editId === m.id;
                  return (
                    <div key={m.id} style={{ padding:'0.65rem 0.85rem', borderRadius:10, background:'var(--surface2)', border:'1px solid var(--border)', display:'flex', alignItems:'center', gap:10 }}>
                      {isEditing ? (
                        <>
                          <div style={{ display:'flex', gap:3, flexShrink:0 }}>
                            {MEMBER_COLORS.map(c => (
                              <button key={c} onClick={() => setEditColor(c)} style={{ width:16, height:16, borderRadius:'50%', background:c, border:editColor===c?'2px solid #fff':'2px solid transparent', cursor:'pointer', padding:0 }} />
                            ))}
                          </div>
                          <input value={editName} onChange={e => setEditName(e.target.value)}
                            onKeyDown={e => { if(e.key==='Enter') handleUpdate(m.id); if(e.key==='Escape') setEditId(null); }}
                            autoFocus
                            style={{ flex:1, padding:'0.3rem 0.5rem', borderRadius:6, border:'1px solid var(--accent)', background:'var(--surface)', color:'var(--text)', fontSize:'0.85rem', outline:'none' }} />
                          <button onClick={() => handleUpdate(m.id)} disabled={saving} style={btn.primary(rowBtn)}>저장</button>
                          <button onClick={() => setEditId(null)} style={btn.secondary(rowBtn)}>취소</button>
                        </>
                      ) : (
                        <>
                          <MemberAvatar member={m} size={30} />
                          <div style={{ flex:1, minWidth:0 }}>
                            <div style={{ fontWeight:600, fontSize:'0.9rem', color:m.color }}>{m.name}</div>
                            <div style={{ fontSize:'0.8rem', color:'var(--text2)' }}>
                              {wl > 0 ? `활성 미팅 ${wl}건` : '배정 없음'}
                            </div>
                          </div>
                          <button onClick={() => { setEditId(m.id); setEditName(m.name); setEditColor(m.color); }}
                            style={btn.secondary(rowBtn)}>수정</button>
                          <button onClick={() => { if(confirm(`'${m.name}' 비활성화하시겠습니까?\n기존 배정 내역은 유지됩니다.`)) onDeactivate(m.id); }}
                            style={btn.danger(rowBtn)}>비활성</button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {active.length === 0 && (
            <div style={{ textAlign:'center', padding:'1.5rem', color:'var(--text2)', fontSize:'0.85rem', background:'var(--surface2)', borderRadius:10, marginBottom:'1rem' }}>
              등록된 팀원이 없습니다<br /><span style={{ fontSize:'0.8rem' }}>위에서 팀원을 추가해주세요</span>
            </div>
          )}

          {/* Inactive */}
          {inactive.length > 0 && (
            <div>
              <div style={{ fontSize:'0.8rem', fontWeight:600, color:'var(--text2)', marginBottom:8 }}>비활성 팀원</div>
              <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
                {inactive.map(m => (
                  <div key={m.id} style={{ padding:'0.5rem 0.75rem', borderRadius:8, background:'var(--surface2)', border:'1px solid var(--border)', display:'flex', alignItems:'center', gap:8, opacity:0.55 }}>
                    <MemberAvatar member={m} size={22} />
                    <span style={{ flex:1, fontSize:'0.85rem', color:'var(--text2)' }}>{m.name}</span>
                    <button onClick={() => onUpdate(m.id, { is_active:true })} style={btn.secondary({ ...rowBtn, border:'1px solid var(--surface-success-mid)', color:'var(--green)' })}>복구</button>
                  </div>
                ))}
              </div>
            </div>
          )}
          <TeamNetworksSection />
        </div>
      </div>
    </div>
  );
}

// ─── 팀 네트워크 (2026-10-22, migration 20261022130000_team_networks) ───
// 결과물 방문에서 팀을 빼는 공인 IP 목록. 대시보드를 열면 그 네트워크가 자동 등록되고(30일 만료),
// 여기서 장소 이름을 붙이고 '고정'하면 만료 없이 유지된다. IP 위치 조회는 틀려서 쓰지 않는다 — 이름이 정답.
const TEAM_NET_ACTIVE_DAYS = 30;   // showcase-view TEAM_ACTIVE_MS 와 같은 값
function TeamNetworksSection() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState(null);
  const load = useCallback(() => {
    supabase.from('team_networks').select('ip_hash,ip,isp,label,pinned,hits,last_seen_at')
      .then(({ data, error }) => { if (error) setErr(error); else setRows(data || []); });
  }, []);
  useEffect(() => { load(); }, [load]);
  const save = async (hash, patch) => {
    setRows(rs => rs.map(r => r.ip_hash === hash ? { ...r, ...patch } : r));
    const { error } = await supabase.from('team_networks').update(patch).eq('ip_hash', hash);
    if (error) load();   // 실패하면 서버 값으로 되돌린다
  };
  if (err) return null;   // 테이블 미배포 등 — 섹션만 숨긴다
  const daysLeft = (r) => TEAM_NET_ACTIVE_DAYS - Math.floor((Date.now() - new Date(r.last_seen_at)) / 86400000);
  const sorted = (rows || []).slice().sort((a, b) => (b.pinned - a.pinned) || (a.last_seen_at < b.last_seen_at ? 1 : -1));
  return (
    <div style={{ marginTop:'1.5rem' }}>
      <div style={{ fontSize:'0.8rem', fontWeight:600, color:'var(--text2)', marginBottom:4 }}>팀 네트워크 {rows ? `(${rows.length})` : ''}</div>
      <div style={{ fontSize:'0.75rem', color:'var(--text2)', marginBottom:8 }}>
        결과물 방문 집계에서 빠지는 공인 IP — 대시보드를 연 와이파이가 자동 등록되고 {TEAM_NET_ACTIVE_DAYS}일 안 쓰면 풀립니다. 자주 쓰는 곳은 이름을 붙이고 고정하세요.
      </div>
      {!rows ? <div style={{ fontSize:'0.8rem', color:'var(--text2)' }}>불러오는 중…</div> : (
        <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
          {sorted.map(r => {
            const left = daysLeft(r), expired = !r.pinned && left <= 0;
            return (
              <div key={r.ip_hash} style={{ padding:'0.5rem 0.75rem', borderRadius:8, background:'var(--surface2)', border:'1px solid var(--border)', display:'flex', alignItems:'center', flexWrap:'wrap', columnGap:8, rowGap:4, opacity:expired ? 0.55 : 1 }}>
                <input defaultValue={r.label || ''} placeholder="장소 이름 (예: 패스트파이브 서울숲)" aria-label={`${r.ip} 장소 이름`}
                  onBlur={e => { const v = e.target.value.trim(); if (v !== (r.label || '')) save(r.ip_hash, { label: v || null }); }}
                  onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                  style={{ flex:'1 1 160px', minWidth:0, padding:'0.3rem 0.5rem', borderRadius:6, border:'1px solid var(--border)', background:'var(--surface)', color:'var(--text)', fontSize:'0.85rem' }} />
                <span style={{ fontFamily:'monospace', fontSize:'0.8rem', color:'var(--text2)', whiteSpace:'nowrap' }}>{r.ip}</span>
                <span style={{ fontSize:'0.75rem', color:'var(--text2)', whiteSpace:'nowrap' }}>{r.isp || ''} · 최근 {fmtWhen(r.last_seen_at)} · 접속 {r.hits}회</span>
                <span style={{ marginLeft:'auto', display:'inline-flex', alignItems:'center', gap:6, whiteSpace:'nowrap' }}>
                  <span style={{ fontSize:'0.75rem', fontWeight:600, color: r.pinned ? 'var(--green)' : expired ? 'var(--text2)' : 'var(--yellow)' }}>
                    {r.pinned ? '고정' : expired ? '만료' : `${left}일 남음`}
                  </span>
                  <button onClick={() => save(r.ip_hash, { pinned: !r.pinned })}
                    style={btn.secondary({ fontSize:'0.75rem', padding:'0.2rem 0.5rem' })}>{r.pinned ? '고정 해제' : '고정'}</button>
                </span>
              </div>
            );
          })}
          {!sorted.length && <div style={{ fontSize:'0.8rem', color:'var(--text2)' }}>등록된 네트워크 없음</div>}
        </div>
      )}
    </div>
  );
}

// ─── DBSetupBanner ───
// 팀원 테이블을 읽지 못할 때. 예전엔 SQL 을 복사해 SQL 편집기에 붙이게 했지만, 그렇게 만든 객체가 권한 회수 없이 남아
//   로그인 없이 실행되는 구멍이 됐다(2026-11-05). DB 변경은 supabase/migrations 로만 한다.
function DBSetupBanner() {
  return (
    <div style={{ padding:'1rem 1.25rem', borderRadius:10, background:'var(--surface-warning-soft)', border:'1px solid var(--surface-warning-mid)', marginBottom:'1rem' }}>
      <div style={{ fontSize:'0.85rem', fontWeight:600, color:'var(--yellow)', marginBottom:6 }}>⚙️ 팀원 정보를 불러오지 못했습니다</div>
      <div style={{ fontSize:'0.8rem', color:'var(--text2)' }}>DB 구성이 레포 기준(supabase/migrations)과 다를 수 있습니다. 관리자에게 알려 주세요.</div>
    </div>
  );
}

// ─── WeeklyMilestoneInput ───
// 형식: "N주차: 제목" 한 줄씩 — AI에게 이 형식으로 생성 요청 후 붙여넣기
const WEEKLY_MILESTONE_EXAMPLE = `1주차: 기획 및 설계
2주차: 디자인
3주차: 프론트엔드 개발
4주차: 백엔드 개발
5주차: QA 및 배포`;

function WeeklyMilestoneInput({ project, saving, milestones, onBulkCreate, onClearPlan, onClose, onRequestConfirm }) {
  const existingPlan = Array.isArray(project?.weekly_plan) && project.weekly_plan.length > 0
    ? project.weekly_plan : null;
  const isEdit = !!existingPlan;

  const getInitialText = () => {
    if (!existingPlan) return WEEKLY_MILESTONE_EXAMPLE;
    return existingPlan.map(w => `${w.week != null ? w.week : '?'}주차: ${w.title || ''}`).join('\n');
  };

  const [text, setText] = useState(getInitialText);
  const baselineRef = useRef(text);
  const isDirty = text.trim() !== baselineRef.current.trim();

  const parsed = useMemo(() => {
    const lines = text.split('\n');
    const weeks = [];
    for (const line of lines) {
      const m = line.trim().match(/^(\d+)주차\s*[:：]?\s*(.*)$/);
      if (m) weeks.push({ week: parseInt(m[1]), title: (m[2] || '').trim() });
    }
    return weeks;
  }, [text]);

  const hasPlan = parsed.length > 0;

  const duplicateWeeks = useMemo(() => {
    const seen = new Set(), dups = new Set();
    parsed.forEach(w => { if (seen.has(w.week)) dups.add(w.week); else seen.add(w.week); });
    return [...dups].sort((a,b)=>a-b);
  }, [parsed]);

  const canSave = hasPlan && duplicateWeeks.length === 0;

  const safeClose = useCallback(() => {
    if (!isDirty) { onClose(); return; }
    if (onRequestConfirm) {
      onRequestConfirm({
        title: '저장하지 않은 변경사항',
        message: '편집 중인 내용이 있습니다.\n저장하지 않고 닫을까요?',
        confirmLabel: '닫기',
        destructive: true,
        onConfirm: () => onClose(),
      });
    } else {
      onClose();
    }
  }, [isDirty, onClose, onRequestConfirm]);

  const handleSubmit = useCallback(() => {
    if (saving || !canSave) return;
    baselineRef.current = text;
    onBulkCreate(project.slug, parsed);
  }, [saving, canSave, text, parsed, onBulkCreate, project?.slug]);

  // Cmd+Enter → 저장, Escape → 닫기 — textarea에 직접 붙여서 전역 오염 없음
  const handleTextareaKeyDown = useCallback((e) => {
    if (e.key === 'Escape') { e.stopPropagation(); safeClose(); return; }
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); handleSubmit(); }
  }, [safeClose, handleSubmit]);

  const textareaRef = useRef(null);
  useEffect(() => {
    if (textareaRef.current) { textareaRef.current.focus(); if (!isEdit) textareaRef.current.select(); }
  }, [isEdit]);

  const macKey = typeof navigator !== 'undefined' && navigator.platform?.includes('Mac') ? '⌘' : 'Ctrl';

  return (
    <div style={{ padding:'1rem', borderRadius:12, background:'var(--surface)', border:'1px solid var(--border)', marginBottom:16 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
        <div style={{ fontSize:'0.9rem', fontWeight:600 }}>
          📅 주차별 마일스톤 {isEdit ? '수정' : '등록'}
          {isDirty && <span style={{ marginLeft:6, color:'var(--yellow)', fontSize:'0.8rem' }}>● 편집 중</span>}
        </div>
        <button onClick={safeClose} style={{ background:'transparent', border:'none', color:'var(--text2)', cursor:'pointer', fontSize:'0.85rem' }}>✕</button>
      </div>
      <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginBottom:8, lineHeight:1.6 }}>
        Claude에게 <b>"이 프로젝트 특성에 맞춰 아래 형식으로 주차별 마일스톤 만들어줘"</b> 요청 후 붙여넣으세요.
      </div>
      <div style={{ marginBottom:8, padding:'0.45rem 0.7rem', borderRadius:6, background:'var(--surface2)', border:'1px solid var(--border)', fontSize:'0.8rem', color:'var(--text2)', fontFamily:'monospace', lineHeight:1.7 }}>
        1주차: 기획 및 설계<br/>2주차: 디자인<br/>3주차: 개발<br/><span style={{ opacity:0.5 }}>…</span>
      </div>
      <textarea ref={textareaRef} value={text} onChange={e => setText(e.target.value)}
        onKeyDown={handleTextareaKeyDown}
        style={{ width:'100%', minHeight:180, padding:'0.75rem 0.9rem', borderRadius:8, border:'1px solid var(--border)', background:'var(--bg)', color:'var(--text)', fontSize:'0.85rem', resize:'vertical', fontFamily:'monospace', lineHeight:1.9, outline:'none' }} />
      {duplicateWeeks.length > 0 && (
        <div style={{ marginTop:8, padding:'0.45rem 0.7rem', borderRadius:6, background:'var(--surface-danger-soft)', border:'1px solid var(--surface-danger-strong)', fontSize:'0.8rem', color:'var(--red)' }}>
          ⚠️ 중복된 주차 번호: {duplicateWeeks.join(', ')}주차
        </div>
      )}
      {hasPlan && (
        <div style={{ marginTop:8, padding:'0.55rem 0.8rem', borderRadius:8, background:'var(--surface2)', border:'1px solid var(--border)' }}>
          <div style={{ fontSize:'0.8rem', fontWeight:600, marginBottom:5 }}>미리보기: 총 {parsed.length}주차</div>
          <div style={{ display:'flex', flexWrap:'wrap', gap:'4px 10px' }}>
            {parsed.map(w => (
              <div key={w.week} style={{ fontSize:'0.8rem', color:'var(--text2)' }}>
                <span style={{ fontWeight:700, color:'var(--accent2)' }}>{w.week}주차</span> {w.title || <span style={{ opacity:0.4 }}>제목 없음</span>}
              </div>
            ))}
          </div>
        </div>
      )}
      <div style={{ display:'flex', gap:8, marginTop:12, justifyContent:'flex-end', alignItems:'center' }}>
        {isEdit && onClearPlan && (
          <button onClick={() => onClearPlan(project.slug)} disabled={saving}
            style={btn.danger({ padding:'0.5rem 0.9rem', borderRadius:8, border:'1px solid var(--surface-danger-strong)', fontSize:'0.8rem', marginRight:'auto' })}>
            🗑️ 계획 전체 삭제
          </button>
        )}
        <button onClick={safeClose} style={btn.secondary({ padding:'0.5rem 1rem', borderRadius:8, fontSize:'0.85rem' })}>취소</button>
        <button onClick={handleSubmit} disabled={saving || !canSave}
          title={duplicateWeeks.length > 0 ? `중복된 주차: ${duplicateWeeks.join(', ')}주차` : !hasPlan ? '주차 계획을 입력하세요' : `${macKey}+Enter로 저장`}
          style={btn.primary({ padding:'0.5rem 1.2rem', borderRadius:8, fontSize:'0.85rem', background: canSave ? 'var(--accent)' : 'var(--border)', cursor: canSave ? 'pointer' : 'not-allowed' })}>
          📅 {parsed.length}주차 계획 {isEdit ? '업데이트' : '저장'}
        </button>
      </div>
    </div>
  );
}

// ─── WeeklyProgressBars ───
// weeklyPlan: [{week, title, description}] — epics defined on project.weekly_plan
// milestones: individual task tickets; progress = done tickets / tickets assigned to the week
// onAddTicket(label, weekNumber): optional — shows "+ 티켓" action on description items
function WeeklyProgressBars({ weeklyPlan, milestones, onAddTicket, onFilterWeek, activeFilter, focusWeek, startDate }) {
  const [expandedWeek, setExpandedWeek] = useState(null);
  const calWeek = getCurrentWeek(startDate); // 착수일 기준 오늘이 몇 주차인지
  const planWeeks = Array.isArray(weeklyPlan) && weeklyPlan.length > 0 ? weeklyPlan : null;
  const weeks = useMemo(() => {
    if (planWeeks) {
      return [...planWeeks].sort((a,b) => (a.week||0) - (b.week||0)).map(w => ({
        week: w.week,
        title: w.title || '',
        description: Array.isArray(w.description) ? w.description : [],
      }));
    }
    const nums = new Set();
    (milestones||[]).forEach(m => { if (m.week_number != null) nums.add(m.week_number); });
    return [...nums].sort((a,b)=>a-b).map(w => ({ week:w, title:'', description:[] }));
  }, [planWeeks, milestones]);

  if (weeks.length === 0) return null;

  const counts = {};
  const labelsByWeek = {};
  const blockedByWeek = {};
  const norm = (s) => (s||'').trim().toLowerCase();
  (milestones||[]).forEach(m => {
    if (m.week_number == null) return;
    if (!counts[m.week_number]) counts[m.week_number] = { total:0, done:0 };
    counts[m.week_number].total++;
    if (m.status === 'done') counts[m.week_number].done++;
    if (m.blocked) blockedByWeek[m.week_number] = (blockedByWeek[m.week_number] || 0) + 1;
    if (!labelsByWeek[m.week_number]) labelsByWeek[m.week_number] = new Set();
    labelsByWeek[m.week_number].add(norm(m.phase_label));
  });

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:3 }}>
      {weeks.map(({ week, title, description }) => {
        const c = counts[week] || { total:0, done:0 };
        const pct = c.total > 0 ? Math.round((c.done/c.total)*100) : 0;
        const allDone = c.total > 0 && c.done === c.total;
        const empty = c.total === 0;
        const blockedCount = blockedByWeek[week] || 0;
        const isExpanded = expandedWeek === week;
        const isFocus = focusWeek === week;
        const isToday = calWeek === week;
        const isActive = activeFilter === week;
        const barColor = blockedCount > 0 ? 'var(--red)' : allDone ? 'var(--green)' : isFocus ? 'var(--accent)' : 'var(--text2)';
        const rowBg = isToday ? 'color-mix(in srgb, var(--green) 9%, transparent)' : isFocus ? 'color-mix(in srgb, var(--accent) 9%, transparent)' : 'transparent';
        const rowBorderColor = isToday ? 'var(--green)' : isFocus ? 'var(--accent)' : 'transparent';
        return (
          <div key={week} style={{ borderRadius:7, border:`1px solid ${isToday ? 'color-mix(in srgb, var(--green) 20%, transparent)' : isFocus ? 'color-mix(in srgb, var(--accent) 19%, transparent)' : 'transparent'}`, background: rowBg, overflow:'hidden' }}>
            {/* 주차 헤더 행 */}
            <div style={{ display:'flex', alignItems:'center', gap:8, padding:'6px 8px', borderLeft:`3px solid ${rowBorderColor}` }}>
              {/* 주차 배지 */}
              <div style={{ flexShrink:0, display:'flex', alignItems:'center', gap:4 }}>
                <span style={{
                  display:'inline-block', padding:'1px 7px', borderRadius:10,
                  fontSize:'0.8rem', fontWeight:700, letterSpacing:'0.01em',
                  background: allDone ? 'color-mix(in srgb, var(--green) 19%, transparent)' : isToday ? 'color-mix(in srgb, var(--green) 19%, transparent)' : isFocus ? 'color-mix(in srgb, var(--accent) 19%, transparent)' : 'var(--surface2)',
                  color: allDone ? 'var(--green)' : isToday ? 'var(--green)' : isFocus ? 'var(--accent2)' : 'var(--text2)',
                  border: `1px solid ${allDone ? 'color-mix(in srgb, var(--green) 20%, transparent)' : isToday ? 'color-mix(in srgb, var(--green) 27%, transparent)' : isFocus ? 'color-mix(in srgb, var(--accent) 20%, transparent)' : 'var(--border)'}`,
                }}>
                  {allDone ? '✓' : isToday ? '📍' : isFocus ? '▶' : ''}{week}주
                </span>
              </div>
              {/* 마일스톤 제목 */}
              <div style={{ flex:1, minWidth:0 }}>
                {title
                  ? <div style={{ fontSize:'0.8rem', fontWeight:500, color: allDone ? 'var(--text2)' : 'var(--text)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', opacity: allDone ? 0.55 : 1, textDecoration: allDone ? 'line-through' : 'none' }}>{title}</div>
                  : <div style={{ fontSize:'0.8rem', color:'var(--text2)', opacity:0.4 }}>마일스톤 없음</div>
                }
              </div>
              {/* 진행률 숫자 */}
              <div style={{ flexShrink:0, fontSize:'0.8rem', fontWeight:600, color: allDone ? 'var(--green)' : blockedCount > 0 ? 'var(--red)' : 'var(--text2)', minWidth:36, textAlign:'right', opacity: empty ? 0.35 : 1 }}>
                {empty ? '—' : allDone ? '완료' : `${c.done}/${c.total}`}
              </div>
              {blockedCount > 0 && <span title={`${blockedCount}개 블로킹됨`} style={{ fontSize:'0.8rem', color:'var(--red)', flexShrink:0 }}>🔴</span>}
              {onFilterWeek && !empty && (
                <button onClick={(e) => { e.stopPropagation(); onFilterWeek(isActive ? 'all' : week); }}
                  title={isActive ? '필터 해제' : '이 주차만 보기'}
                  style={{ padding:'2px 7px', borderRadius:4, border:`1px solid ${isActive ? 'var(--accent)' : 'var(--border)'}`, background: isActive ? 'color-mix(in srgb, var(--accent) 19%, transparent)' : 'transparent', color: isActive ? 'var(--accent2)' : 'var(--text2)', cursor:'pointer', fontSize:'0.8rem', flexShrink:0, fontWeight: isActive ? 600 : 400 }}>
                  {isActive ? '해제' : '필터'}
                </button>
              )}
            </div>
            {/* 프로그레스 바 */}
            {!empty && (
              <div style={{ height:5, background:'var(--bg)', margin:'0 8px 7px' }}>
                <div style={{ width:pct+'%', height:'100%', background: barColor, borderRadius:3, transition:'width 0.4s ease' }} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── PhaseDetail (right panel in ProjectView) ───
function PhaseDetail({ milestone, teamMembers, saving, onUpdate, onDelete, weekOptions }) {
  const m = milestone;

  const initDraft = (m) => ({
    phase_label: m.phase_label,
    status: m.status,
    blocked: !!m.blocked,
    blocked_reason: m.blocked_reason || '',
    assignee: m.assignee || '',
    week_number: m.week_number == null ? '' : m.week_number,
    note: m.note || '',
    actual_start: m.actual_start ? m.actual_start.split('T')[0] : '',
    actual_end: m.actual_end ? m.actual_end.split('T')[0] : '',
  });

  const [draft, setDraft] = useState(() => initDraft(m));
  // 티켓을 처음 열었을 때(또는 저장 직후) 의 원본 스냅샷 — 사용자 수정 여부 판단 기준
  const baseRef = useRef(initDraft(m));

  useEffect(() => {
    const fresh = initDraft(m);
    // 다른 티켓으로 전환: 전면 초기화
    baseRef.current = fresh;
    setDraft(fresh);
  }, [m.id]);

  useEffect(() => {
    // 같은 티켓에 외부(Realtime) 업데이트가 들어왔을 때
    // 사용자가 직접 수정하지 않은 필드만 최신값으로 갱신
    const fresh = initDraft(m);
    setDraft(prev => {
      const merged = { ...fresh };
      Object.keys(prev).forEach(k => {
        const userEdited = String(prev[k]) !== String(baseRef.current[k]);
        if (userEdited) merged[k] = prev[k]; // 사용자 편집값 보존
      });
      return merged;
    });
  }, [m.phase_label, m.status, m.blocked, m.blocked_reason, m.assignee, m.week_number, m.note, m.actual_start, m.actual_end]);

  const set = (key, val) => setDraft(prev => ({ ...prev, [key]: val }));

  const orig = {
    phase_label: m.phase_label,
    status: m.status,
    blocked: !!m.blocked,
    blocked_reason: m.blocked_reason || '',
    assignee: m.assignee || '',
    week_number: m.week_number == null ? '' : m.week_number,
    note: m.note || '',
    actual_start: m.actual_start ? m.actual_start.split('T')[0] : '',
    actual_end: m.actual_end ? m.actual_end.split('T')[0] : '',
  };

  const changedFields = Object.keys(draft).filter(k => {
    if (k === 'week_number') return String(draft[k]) !== String(orig[k]);
    if (k === 'blocked_reason' && !draft.blocked) return !!orig.blocked;   // 해제 상태의 사유 텍스트는 저장 대상이 아님
    return draft[k] !== orig[k];
  });
  const hasPending = changedFields.length > 0;

  const handleSave = () => {
    if (!draft.phase_label.trim()) return;
    const fields = {};
    if (draft.phase_label !== orig.phase_label) fields.phase_label = draft.phase_label.trim();
    if (draft.status !== orig.status) fields.status = draft.status;
    if (draft.blocked !== orig.blocked) { fields.blocked = draft.blocked; if (!draft.blocked) fields.blocked_reason = null; }
    if (draft.blocked && draft.blocked_reason !== orig.blocked_reason) fields.blocked_reason = draft.blocked_reason || null;
    if (draft.assignee !== orig.assignee) fields.assignee = draft.assignee || null;
    if (String(draft.week_number) !== String(orig.week_number)) fields.week_number = draft.week_number === '' ? null : parseInt(draft.week_number);
    if (draft.note !== orig.note) fields.note = draft.note || null;
    if (draft.actual_start !== orig.actual_start) fields.actual_start = draft.actual_start ? draft.actual_start + 'T00:00:00.000Z' : null;
    if (draft.actual_end !== orig.actual_end) fields.actual_end = draft.actual_end ? draft.actual_end + 'T00:00:00.000Z' : null;
    if (Object.keys(fields).length > 0) {
      onUpdate(m, fields);
      // 저장 기준점 갱신 — 이후 Realtime 업데이트와 사용자 편집 판별에 사용
      baseRef.current = { ...draft, phase_label: draft.phase_label.trim() };
    }
  };

  const inputS = { width:'100%', padding:'0.55rem 0.75rem', borderRadius:8, border:'1px solid var(--border)', background:'var(--bg)', color:'var(--text)', fontSize:'0.85rem', outline:'none', fontFamily:'inherit' };
  const labelS = { fontSize:'0.8rem', color:'var(--text2)', fontWeight:600, marginBottom:6, textTransform:'uppercase', letterSpacing:'0.04em' };

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:18 }}>
      <input type="text" value={draft.phase_label} onChange={e => set('phase_label', e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }}
        style={{ ...inputS, padding:'0.7rem 0.9rem', fontSize:'1.15rem', fontWeight:600, border: draft.phase_label !== orig.phase_label ? '1px solid var(--accent)' : '1px solid var(--border)' }} />

      <div>
        <div style={labelS}>상태</div>
        <div style={{ display:'flex', gap:6 }}>
          {MILESTONE_STAGE_ORDER.map(s => {
            const st = MILESTONE_STAGES[s];
            const sel = draft.status === s;
            const changed = s === draft.status && draft.status !== orig.status;
            return (
              <button key={s} onClick={() => set('status', s)}
                style={{ flex:1, padding:'0.75rem', borderRadius:8, border: sel ? `2px solid ${st.color}` : '2px solid var(--border)', background: sel ? st.color+'30' : 'transparent', color: sel ? st.color : 'var(--text2)', cursor:'pointer', fontSize:'0.9rem', fontWeight: sel ? 700 : 500, transition:'all 0.1s', position:'relative' }}>
                {st.emoji} {st.label}
                {changed && <span style={{ position:'absolute', top:4, right:4, width:6, height:6, borderRadius:'50%', background:'var(--accent)' }} />}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label style={{ display:'flex', alignItems:'center', gap:6, fontSize:'0.85rem', color:'var(--text2)', cursor:'pointer' }}>
          <input type="checkbox" checked={draft.blocked} onChange={e => set('blocked', e.target.checked)} style={{ accentColor:'var(--red)' }} />
          🔴 블로킹 표시
        </label>
        {draft.blocked && (
          <input type="text" placeholder="블로킹 사유" value={draft.blocked_reason} onChange={e => set('blocked_reason', e.target.value)}
            style={{ ...inputS, marginTop:6, border:'1px solid var(--surface-danger-strong)' }} />
        )}
      </div>

      {teamMembers && teamMembers.length > 0 && (
        <div>
          <div style={labelS}>담당</div>
          <select value={draft.assignee} onChange={e => set('assignee', e.target.value)}
            style={{ ...inputS, border: draft.assignee !== orig.assignee ? '1px solid var(--accent)' : '1px solid var(--border)' }}>
            <option value="">— 미지정 —</option>
            {teamMembers.filter(tm => tm.is_active).map(tm => <option key={tm.id} value={tm.id}>{tm.name}</option>)}
          </select>
        </div>
      )}

      {weekOptions && weekOptions.length > 0 && (
        <div>
          <div style={labelS}>주차 (Epic)</div>
          <select value={draft.week_number} onChange={e => set('week_number', e.target.value)}
            style={{ ...inputS, border: String(draft.week_number) !== String(orig.week_number) ? '1px solid var(--accent)' : '1px solid var(--border)' }}>
            <option value="">— 미지정 —</option>
            {weekOptions.map(w => <option key={w.week} value={w.week}>{w.week}주차{w.title ? ` — ${w.title}` : ''}</option>)}
          </select>
        </div>
      )}

      <div>
        <div style={labelS}>메모 / 서브태스크</div>
        <textarea value={draft.note} onChange={e => set('note', e.target.value)}
          placeholder={"- [ ] 서브태스크 1\n- [ ] 서브태스크 2\n\n자유롭게 메모..."}
          style={{ ...inputS, minHeight:200, resize:'vertical', lineHeight:1.6, border: draft.note !== orig.note ? '1px solid var(--accent)' : '1px solid var(--border)' }} />
      </div>

      <div style={{ display:'flex', gap:10 }}>
        <div style={{ flex:1 }}>
          <div style={labelS}>착수일</div>
          <div style={{ display:'flex', gap:6, alignItems:'center' }}>
            <input type="date" value={draft.actual_start} onChange={e => set('actual_start', e.target.value)}
              style={{ ...inputS, border: draft.actual_start !== orig.actual_start ? '1px solid var(--accent)' : '1px solid var(--border)' }} />
            {draft.actual_start && <button onClick={() => set('actual_start', '')} title="착수일 삭제"
              style={{ padding:'0.45rem 0.6rem', borderRadius:8, border:'1px solid var(--border)', background:'transparent', color:'var(--text2)', cursor:'pointer', fontSize:'0.8rem', flexShrink:0 }}>✕</button>}
          </div>
          {!draft.actual_start && <div style={{ marginTop:4, fontSize:'0.8rem', color:'var(--text2)', opacity:0.5 }}>진행중으로 변경 시 자동 기록</div>}
        </div>
        <div style={{ flex:1 }}>
          <div style={labelS}>완료일</div>
          <div style={{ display:'flex', gap:6, alignItems:'center' }}>
            <input type="date" value={draft.actual_end} onChange={e => set('actual_end', e.target.value)}
              style={{ ...inputS, border: draft.actual_end !== orig.actual_end ? '1px solid var(--accent)' : '1px solid var(--border)' }} />
            {draft.actual_end && <button onClick={() => set('actual_end', '')} title="완료일 삭제"
              style={{ padding:'0.45rem 0.6rem', borderRadius:8, border:'1px solid var(--border)', background:'transparent', color:'var(--text2)', cursor:'pointer', fontSize:'0.8rem', flexShrink:0 }}>✕</button>}
          </div>
          {!draft.actual_end && <div style={{ marginTop:4, fontSize:'0.8rem', color:'var(--text2)', opacity:0.5 }}>완료로 변경 시 자동 기록</div>}
        </div>
      </div>
      {draft.actual_start && draft.actual_end && (
        <div style={{ fontSize:'0.8rem', color:'var(--accent2)', fontWeight:600, textAlign:'right' }}>
          {daysBetween(draft.actual_start, draft.actual_end)}일 소요
        </div>
      )}

      <div style={{ borderTop:'1px solid var(--border)', paddingTop:16, display:'flex', gap:8, alignItems:'center' }}>
        {hasPending && (
          <button onClick={handleSave} disabled={saving || !draft.phase_label.trim()}
            style={btn.primary({ flex:1, padding:'0.65rem 1rem', borderRadius:8, fontSize:'0.9rem', fontWeight:700, opacity: saving ? 0.6 : 1 })}>
            {saving ? '저장 중...' : `저장 (${changedFields.length}개 수정)`}
          </button>
        )}
        {hasPending && (
          <button onClick={() => setDraft(initDraft(m))} disabled={saving}
            style={btn.secondary({ padding:'0.65rem 0.8rem', borderRadius:8, fontSize:'0.85rem' })}>
            되돌리기
          </button>
        )}
        <button onClick={() => onDelete(m)}
          style={btn.danger({ padding:'0.6rem 1rem', borderRadius:8, border:'1px solid var(--surface-danger-strong)', fontSize:'0.85rem', fontWeight:500, marginLeft: hasPending ? 0 : 'auto' })}>
          작업 삭제
        </button>
      </div>
    </div>
  );
}

// ─── MilestoneEditModal ───
function MilestoneEditModal({ milestone, teamMembers, saving, onUpdate, onDelete, onClose, weekOptions }) {
  const trapRef = useFocusTrap();
  useEffect(() => {
    const h = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  if (!milestone) return null;
  const stage = MILESTONE_STAGES[milestone.status] || MILESTONE_STAGES.planned;

  const wrappedDelete = async (m) => { const ok = await onDelete(m); if (ok) onClose(); };   // 취소/실패 시 편집 모달 유지

  return (
    <div onClick={onClose} style={{ position:'fixed', inset:0, background:'var(--overlay)', backdropFilter:'blur(4px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1500, padding:'2rem 1rem' }}>
      <div ref={trapRef} role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()} style={{
        background:'var(--surface)', borderRadius:16, width:'100%', maxWidth:640,
        border:'1px solid var(--border)', animation:'slideUp 0.25s ease-out',
        boxShadow:'0 20px 60px var(--shadow)', maxHeight:'90vh', display:'flex', flexDirection:'column',
      }}>
        <div style={{ padding:'0.95rem 1.25rem', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', gap:10, flexShrink:0 }}>
          <span style={{ fontSize:'1.2rem' }}>{milestone.blocked?'🔴':stage.emoji}</span>
          <span style={{ fontSize:'0.8rem', fontWeight:700, color:stage.color, textTransform:'uppercase', letterSpacing:'0.05em', padding:'0.22rem 0.6rem', borderRadius:12, background:stage.color+'30', flexShrink:0 }}>{stage.label}</span>
          <div style={{ flex:1 }} />
          <button onClick={onClose} title="닫기 (Esc)" style={{ background:'none', border:'none', color:'var(--text2)', cursor:'pointer', fontSize:'1.1rem', padding:'4px 8px', lineHeight:1 }}>✕</button>
        </div>
        <div style={{ padding:'1.3rem 1.4rem', overflowY:'auto', flex:1 }}>
          <PhaseDetail milestone={milestone} teamMembers={teamMembers} saving={saving} onUpdate={onUpdate} onDelete={wrappedDelete} weekOptions={weekOptions} />
        </div>
      </div>
    </div>
  );
}

// ─── ProjectView (Jira-style full-screen project page) ───
function ProjectView({ project, milestones, setupNeeded, teamMembers, saving, onUpdate, onDelete, onAdd, onBulkAdd, onReorder, onCreateFromTemplate, onBack, onBulkCreateWeekly, onClearWeeklyPlan, onBackfillAssignees, onRequestConfirm, onFieldSave, onAppendHistory }) {
  // Sort: by week_number asc (unassigned last), then by order_idx asc.
  // 같은 컬럼 안에서 주차별로 자동 클러스터링되어 시각적으로 묶임.
  const sortedAll = useMemo(() => {
    const wkKey = (m) => (m.week_number == null ? Number.POSITIVE_INFINITY : m.week_number);
    return [...(milestones||[])].sort((a,b) => {
      const wa = wkKey(a), wb = wkKey(b);
      if (wa !== wb) return wa - wb;
      return (a.order_idx||0) - (b.order_idx||0);
    });
  }, [milestones]);
  const [editingId, setEditingId] = useState(null);
  const [newLabel, setNewLabel] = useState('');
  const [newWeek, setNewWeek] = useState('');
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);
  const [showWeeklyInput, setShowWeeklyInput] = useState(false);
  const [weekFilter, setWeekFilter] = useState('all'); // 'all' | number | 'none'
  const isMobile = useMediaQuery(MOBILE_MQ);
  const [editStart, setEditStart] = useState(project?.start_date || '');
  const [editDeadline, setEditDeadline] = useState(project?.deadline || '');
  // 외부(Realtime)로 착수/마감일이 바뀌면, 사용자가 손대지 않은 필드만 입력값을 재동기화한다.
  // (이전엔 ProjectView가 remount되지 않아 stale 값이 남았고, 그대로 저장하면 남의 변경을 덮어썼음)
  const dateSyncRef = useRef({ start: project?.start_date || '', deadline: project?.deadline || '' });
  useEffect(() => {
    const seen = dateSyncRef.current;
    const ns = project?.start_date || '', nd = project?.deadline || '';
    if (ns !== seen.start) setEditStart(prev => prev === seen.start ? ns : prev);
    if (nd !== seen.deadline) setEditDeadline(prev => prev === seen.deadline ? nd : prev);
    dateSyncRef.current = { start: ns, deadline: nd };
  }, [project?.start_date, project?.deadline]);

  const sorted = useMemo(() => {
    if (weekFilter === 'all') return sortedAll;
    if (weekFilter === 'none') return sortedAll.filter(m => m.week_number == null);
    return sortedAll.filter(m => m.week_number === weekFilter);
  }, [sortedAll, weekFilter]);

  const weekOptions = useMemo(() => {
    if (Array.isArray(project?.weekly_plan) && project.weekly_plan.length > 0) {
      return [...project.weekly_plan].sort((a,b)=>(a.week||0)-(b.week||0)).map(w => ({ week:w.week, title:w.title||'' }));
    }
    const nums = new Set();
    (milestones||[]).forEach(m => { if (m.week_number != null) nums.add(m.week_number); });
    return [...nums].sort((a,b)=>a-b).map(w => ({ week:w, title:'' }));
  }, [project?.weekly_plan, milestones]);

  const handleDragStart = (e, m) => {
    setDraggingId(m.id);
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', m.id); } catch (err) {}
  };
  const handleDragEnd = () => { setDraggingId(null); setDragOverCol(null); };
  const handleColDragOver = (e, stageKey) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverCol !== stageKey) setDragOverCol(stageKey);
  };
  const handleColDrop = (e, stageKey) => {
    e.preventDefault();
    const id = draggingId;
    setDraggingId(null); setDragOverCol(null);
    if (!id) return;
    // sorted는 주차 필터가 적용된 배열이므로 필터 밖 카드를 못 찾음 → sortedAll 사용
    const m = sortedAll.find(x => x.id === id);
    if (m && m.status !== stageKey) onUpdate(m, { status: stageKey });
  };

  // If the currently-edited milestone is deleted elsewhere, close modal
  useEffect(() => {
    if (editingId && !sortedAll.find(m => m.id === editingId)) setEditingId(null);
  }, [sortedAll, editingId]);

  // Keyboard navigation: [ / ] to step through week filter (skips when typing or modal open)
  useEffect(() => {
    const handler = (e) => {
      if (e.key !== '[' && e.key !== ']') return;
      if (editingId || showWeeklyInput) return;
      const tag = (e.target?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (weekOptions.length === 0) return;
      const order = weekOptions.map(w => w.week);
      const noneCount = sortedAll.filter(m => m.week_number == null).length;
      if (noneCount > 0) order.push('none');
      const idx = weekFilter === 'all' ? -1 : order.indexOf(weekFilter);
      if (e.key === ']') {
        const next = idx < 0 ? order[0] : (idx < order.length - 1 ? order[idx + 1] : null);
        if (next != null) { e.preventDefault(); setWeekFilter(next); }
      } else {
        if (idx > 0) { e.preventDefault(); setWeekFilter(order[idx - 1]); }
        else if (idx === 0) { e.preventDefault(); setWeekFilter('all'); }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [weekFilter, weekOptions, sortedAll, editingId, showWeeklyInput]);

  const editing = sortedAll.find(m => m.id === editingId);
  const doneCount = sortedAll.filter(m => m.status==='done').length;
  const pct = sortedAll.length ? Math.round((doneCount/sortedAll.length)*100) : 0;
  const hasBlocked = sortedAll.some(m => m.blocked);

  // Week progress: 완료된 주차 수 / 전체 주차
  // 한 주차가 "완료"되려면 그 주차에 티켓이 있고 모두 done이어야 함.
  // 고아 티켓(weekOptions에 없는 week_number)은 무시.
  const totalWeeks = weekOptions.length;
  const { completedWeeks, focusWeek, staleWeeks } = (() => {
    if (totalWeeks === 0) return { completedWeeks: 0, focusWeek: null, staleWeeks: [] };
    const tally = {};
    weekOptions.forEach(w => { tally[w.week] = { total: 0, done: 0 }; });
    sortedAll.forEach(m => {
      if (m.week_number != null && tally[m.week_number]) {
        tally[m.week_number].total++;
        if (m.status === 'done') tally[m.week_number].done++;
      }
    });
    let completed = 0;
    let focus = null;
    const sortedWeekNums = weekOptions.map(w => w.week);
    sortedWeekNums.forEach(wn => {
      const t = tally[wn];
      if (t.total > 0 && t.done === t.total) completed++;
      else if (focus == null) focus = wn;
    });
    // Stale: 이 주차가 미완료인데, 이후 주차에 done 티켓이 존재하는 경우
    const stale = [];
    sortedWeekNums.forEach((wn, i) => {
      const t = tally[wn];
      const isUnfinished = !(t.total > 0 && t.done === t.total);
      if (!isUnfinished) return;
      const laterHasDone = sortedWeekNums.slice(i+1).some(wn2 => tally[wn2].done > 0);
      if (laterHasDone) stale.push(wn);
    });
    return { completedWeeks: completed, focusWeek: focus, staleWeeks: stale };
  })();
  const weekPct = totalWeeks > 0 ? Math.round((completedWeeks / totalWeeks) * 100) : 0;
  // 타임라인(시간 경과) 진행률의 전체 주차 — 완료일(deadline) 기준이라 완료일 연장을 즉시 반영한다.
  // (완료된 주차 수 weekPct·주차 계획 입력은 주차 계획 콘텐츠 기준이라 totalWeeks(weekOptions.length)를 그대로 사용)
  const scheduleWeeks = (project?.start_date && project?.deadline)
    ? totalWeeksBetween(project.start_date, project.deadline)
    : totalWeeks;

  const cycleStatus = (m) => {
    const next = m.status === 'planned' ? 'in_progress' : m.status === 'in_progress' ? 'done' : 'planned';
    onUpdate(m, { status: next });
  };

  const meta = STATUS_META[project?.current_status] || {};
  const mgrM  = teamMembers?.find(tm => tm.id===project?.assigned_manager);
  const mainM = teamMembers?.find(tm => tm.id===project?.assigned_main);
  const subM  = teamMembers?.find(tm => tm.id===project?.assigned_sub);

  const backBtn = (
    <button onClick={onBack} style={btn.secondary({ padding:'0.5rem 0.85rem', background:'var(--surface)', color:'var(--text)', fontWeight:500, flexShrink:0 })}>← 대시보드로</button>
  );

  if (!project) {
    return (
      <div style={{ maxWidth:800, margin:'0 auto', padding:'2rem 1rem' }}>
        {backBtn}
        <div style={{ marginTop:24, padding:'2rem', textAlign:'center', color:'var(--text2)', background:'var(--surface)', borderRadius:12, border:'1px solid var(--border)' }}>프로젝트를 찾을 수 없습니다</div>
      </div>
    );
  }

  if (setupNeeded) {
    return (
      <div style={{ maxWidth:900, margin:'0 auto', padding:'1.5rem 1rem' }}>
        <div style={{ display:'flex', gap:12, alignItems:'center', marginBottom:16 }}>
          {backBtn}
          <h1 style={{ fontSize:'1.15rem', fontWeight:600, margin:0 }}>{project.title||project.slug}</h1>
        </div>
        <div style={{ padding:'0.9rem 1.1rem', borderRadius:10, background:'var(--surface-warning-soft)', border:'1px solid var(--surface-warning-mid)', marginBottom:'0.75rem' }}>
          <div style={{ fontSize:'0.9rem', fontWeight:600, color:'var(--yellow)', marginBottom:4 }}>⚠️ DB 설정 필요</div>
          <div style={{ fontSize:'0.8rem', color:'var(--text2)', lineHeight:1.5 }}>작업 트래커 테이블(project_milestones)을 읽지 못했습니다.</div>
        </div>
        <div style={{ fontSize:'0.8rem', color:'var(--text2)' }}>DB 구성이 레포 기준(supabase/migrations)과 다를 수 있습니다. 관리자에게 알려 주세요.</div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth:1400, margin:'0 auto', padding:'1rem 1.25rem' }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:10, flexWrap:'wrap' }}>
        {backBtn}
        <h1 style={{ fontSize:'1.2rem', fontWeight:600, margin:0, flex:1, minWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{project.title || project.slug}</h1>
        <span style={{ padding:'0.3rem 0.7rem', borderRadius:6, fontSize:'0.8rem', fontWeight:500, background:meta.color+'30', color:meta.color, border:`1px solid ${meta.color}44`, flexShrink:0 }}>
          {meta.emoji} {meta.label}
        </span>
        {mgrM && <MemberBadge member={mgrM} role="mgr" />}
        {mainM && <MemberBadge member={mainM} role="main" />}
        {subM && <MemberBadge member={subM} role="sub" />}
        {POST_DEV.includes(project.current_status) && <CapturePromptButton project={project} onAppendHistory={onAppendHistory} style={{ flexShrink:0 }} />}
        {project.start_date && !POST_DEV.includes(project.current_status) && (() => {
          const cw = getCurrentWeek(project.start_date);
          if (cw == null) return null;
          const totalW = scheduleWeeks;
          const overdue = totalW > 0 && cw > totalW;
          return (
            <span title={`착수일: ${project.start_date} 기준`}
              style={{ padding:'0.25rem 0.6rem', borderRadius:6, fontSize:'0.8rem', fontWeight:600, background: overdue ? 'var(--surface-danger-mid)' : 'color-mix(in srgb, var(--green) 19%, transparent)', color: overdue ? 'var(--red)' : 'var(--green)', border:`1px solid ${overdue ? 'var(--surface-danger-strong)' : 'color-mix(in srgb, var(--green) 27%, transparent)'}`, flexShrink:0, whiteSpace:'nowrap' }}>
              📍 {cw}주차 진행 중{overdue && ` (총 ${totalW}주 초과)`}
            </span>
          );
        })()}
      </div>
      <div style={{ fontSize:'0.8rem', color:'var(--text2)', fontFamily:'monospace', marginBottom:14, paddingLeft:2, display:'flex', alignItems:'center', gap:6, flexWrap:'wrap' }}>
        {project.slug}
        {safeHttpUrl(project.wishket_url) && <> · <a href={safeHttpUrl(project.wishket_url)} target="_blank" rel="noopener noreferrer" style={{ color:'var(--yellow)', textDecoration:'none' }}>위시켓 공고 ↗</a></>}
      </div>
      {/* 착수일 / 마감일 */}
      {onFieldSave && (() => {
        const changed = editStart !== (project?.start_date || '') || editDeadline !== (project?.deadline || '');
        const computeDeadline = (startVal) => {
          if (!isYmd(startVal) || totalWeeks === 0) return '';
          return addDaysYmd(startVal, totalWeeks * 7 - 1) || '';   // N주 = 착수일 포함 7N일 → 마감은 7N-1일 뒤 (totalWeeksBetween 과 정합)
        };
        const handleStartChange = (val) => {
          setEditStart(val);
          // 완료일이 진행률의 기준이므로, 이미 입력된 마감일은 착수일 변경으로 덮어쓰지 않는다.
          // 마감일이 비어 있을 때만 주차계획 기준으로 초기 자동 채움(편의 기능).
          if (val && totalWeeks > 0 && !editDeadline) setEditDeadline(computeDeadline(val));
        };
        // 마감일이 착수일보다 빠르면 totalWeeksBetween=0이 되어 타임라인이 말없이 사라지므로 저장 차단.
        const dateInvalid = !!editStart && !!editDeadline && editDeadline < editStart;
        const dlDiff = (() => {
          if (!isYmd(editDeadline)) return null;
          return daysBetweenYmd(kstDateStr(), editDeadline);   // 마감일 − 오늘(한국 달력일)
        })();
        const dlColor = dlDiff != null ? (dlDiff < 0 ? 'var(--red)' : dlDiff <= 7 ? 'var(--yellow)' : 'var(--text2)') : null;
        const dlLabel = (dlDiff != null && !POST_DEV.includes(project?.current_status)) ? (dlDiff < 0 ? `+${-dlDiff}일 초과` : dlDiff === 0 ? '오늘 마감' : `D-${dlDiff}`) : null;
        return (
          <div style={{ display:'flex', gap:10, alignItems:'center', marginBottom:14, padding:'0.6rem 0.9rem', borderRadius:10, background:'var(--surface)', border:'1px solid var(--border)', flexWrap:'wrap' }}>
            <div style={{ display:'flex', alignItems:'center', gap:6 }}>
              <span style={{ fontSize:'0.75rem', color:'var(--text2)', fontWeight:500, whiteSpace:'nowrap' }}>착수</span>
              <input type="date" value={editStart} onChange={e => handleStartChange(e.target.value)}
                style={{ padding:'0.3rem 0.5rem', borderRadius:6, border:'1px solid var(--border)', background:'var(--surface2)', color:'var(--text)', fontSize:'0.8rem', outline:'none', fontFamily:'inherit' }} />
            </div>
            <span style={{ color:'var(--border)', fontSize:'0.8rem' }}>→</span>
            <div style={{ display:'flex', alignItems:'center', gap:6 }}>
              <span style={{ fontSize:'0.75rem', color:'var(--text2)', fontWeight:500, whiteSpace:'nowrap' }}>마감</span>
              <input type="date" value={editDeadline} onChange={e => setEditDeadline(e.target.value)}
                style={{ padding:'0.3rem 0.5rem', borderRadius:6, border:'1px solid var(--border)', background:'var(--surface2)', color:'var(--text)', fontSize:'0.8rem', outline:'none', fontFamily:'inherit' }} />
              {dlLabel && <span style={{ fontSize:'0.7rem', fontWeight:600, color:dlColor, whiteSpace:'nowrap' }}>{dlLabel}</span>}
            </div>
            {totalWeeks > 0 && editStart && <span style={{ fontSize:'0.7rem', color:'var(--accent2)', opacity:0.8, whiteSpace:'nowrap' }}>{totalWeeks}주 기준</span>}
            {dateInvalid && <span style={{ fontSize:'0.72rem', fontWeight:600, color:'var(--red)', whiteSpace:'nowrap' }}>⚠️ 마감일이 착수일보다 빠릅니다</span>}
            {changed && (
              <button onClick={() => {
                if (dateInvalid) return;
                const fields = {};
                if (editStart !== (project?.start_date || '')) fields.start_date = editStart || null;
                if (editDeadline !== (project?.deadline || '')) fields.deadline = editDeadline || null;
                onFieldSave(project, fields);
              }} disabled={saving || dateInvalid} title={dateInvalid ? '마감일이 착수일보다 빠릅니다' : ''} style={{ padding:'0.3rem 0.7rem', borderRadius:6, border:'none', background:dateInvalid?'var(--surface2)':'var(--accent)', color:dateInvalid?'var(--text2)':'#fff', cursor:(saving||dateInvalid)?'not-allowed':'pointer', fontSize:'0.8rem', fontWeight:600, whiteSpace:'nowrap', marginLeft:'auto', opacity:saving?0.7:1 }}>
                {saving ? '저장 중...' : '저장'}
              </button>
            )}
          </div>
        );
      })()}

      {/* Weekly milestone input */}
      {showWeeklyInput && (
        <div style={{ marginBottom:14 }}>
          <WeeklyMilestoneInput project={project} saving={saving} milestones={milestones} onBulkCreate={async (slug, weeks) => { const ok = await onBulkCreateWeekly(slug, weeks); if (ok) setShowWeeklyInput(false); }} onClearPlan={(slug) => { onClearWeeklyPlan && onClearWeeklyPlan(slug); setShowWeeklyInput(false); }} onClose={() => setShowWeeklyInput(false)} onRequestConfirm={onRequestConfirm} />
        </div>
      )}

      {/* Progress summary */}
      <div style={{ padding:'0.9rem 1.1rem', borderRadius:12, background:'var(--surface)', border:'1px solid var(--border)', marginBottom:14 }}>
        {/* Week timeline (primary) — 전체 주차는 완료일(deadline) 기준 scheduleWeeks */}
        {scheduleWeeks > 0 && (
          <div style={{ marginBottom:12 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
              <div style={{ fontSize:'0.95rem', fontWeight:700 }}>
                📅 타임라인 {(() => { const cw = getCurrentWeek(project?.start_date); return cw != null ? `${cw}/${scheduleWeeks}주차` : `0/${scheduleWeeks}주차`; })()}
                {focusWeek != null && (
                  <button onClick={() => setWeekFilter(weekFilter === focusWeek ? 'all' : focusWeek)}
                    title="이 주차로 칸반 필터링"
                    style={{ marginLeft:8, padding:'1px 6px', borderRadius:4, border:'1px solid color-mix(in srgb, var(--accent) 27%, transparent)', background: weekFilter===focusWeek ? 'color-mix(in srgb, var(--accent) 19%, transparent)' : 'transparent', color:'var(--accent2)', cursor:'pointer', fontSize:'0.8rem', fontWeight:600, textTransform:'none', letterSpacing:0 }}>
                    👉 다음 {focusWeek}주차
                  </button>
                )}
              </div>
              {(() => { const cw = getCurrentWeek(project?.start_date); const timePct = cw != null ? Math.min(Math.round((cw/scheduleWeeks)*100),100) : 0; const overdue = cw != null && cw > scheduleWeeks; return <div style={{ fontSize:'1.2rem', fontWeight:700, color:overdue?'var(--red)':'var(--accent2)' }}>{timePct}%</div>; })()}
            </div>
            {(() => { const cw = getCurrentWeek(project?.start_date); const timePct = cw != null ? Math.min(Math.round((cw/scheduleWeeks)*100),100) : 0; const overdue = cw != null && cw > scheduleWeeks; return (
              <div style={{ height:10, background:'var(--bg)', borderRadius:5, overflow:'hidden' }}>
                <div style={{ width:timePct+'%', height:'100%', background:overdue?'var(--red)':'var(--accent2)', transition:'width 0.3s' }} />
              </div>
            ); })()}
            {staleWeeks.length > 0 && (
              <div style={{ marginTop:6, fontSize:'0.8rem', color:'var(--yellow)', opacity:0.85 }}>
                ⚠️ {staleWeeks.join(', ')}주차가 미완료인데 이후 주차 작업이 진행됨 — 작업 순서 점검 필요
              </div>
            )}
          </div>
        )}
        {/* Ticket completion (secondary) */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
          <div style={{ fontSize:'0.8rem', fontWeight:500, color:'var(--text2)' }}>
            🎫 티켓 완료 {sortedAll.length === 0 ? <span style={{ fontWeight:400, fontSize:'0.8rem' }}>없음</span> : `${doneCount}/${sortedAll.length}`}
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            {(() => {
              const isActive = (id) => !!id && !!teamMembers?.find(tm => tm.id === id && tm.is_active);
              const needsFill = sortedAll.filter(m => !isActive(m.assignee)).length;
              const hasDefault = isActive(project?.assigned_main) || isActive(project?.assigned_sub);
              if (needsFill === 0 || !hasDefault || !onBackfillAssignees) return null;
              return (
                <button
                  onClick={() => {
                    if (onRequestConfirm) {
                      onRequestConfirm({
                        title: '담당자 일괄 배정',
                        message: `담당자 미지정/유효하지 않은 티켓 ${needsFill}개를 프로젝트 담당자로 배정합니다.\n(프로젝트 전체 기준 — 주차 필터와 무관)\n\n계속할까요?`,
                        confirmLabel: '배정',
                        onConfirm: () => onBackfillAssignees(project.slug),
                      });
                    } else {
                      onBackfillAssignees(project.slug);
                    }
                  }}
                  disabled={saving}
                  title={`미지정·고아 담당 ${needsFill}개를 프로젝트 담당자로 일괄 배정 (전체 기준)`}
                  style={{ padding:'0.3rem 0.65rem', borderRadius:6, border:'1px solid color-mix(in srgb, var(--accent2) 27%, transparent)', background:'color-mix(in srgb, var(--accent2) 7%, transparent)', color:'var(--accent2)', cursor:'pointer', fontSize:'0.8rem', fontWeight:600 }}>
                  👤 담당자 백필 ({needsFill})
                </button>
              );
            })()}
            {weekOptions.length === 0 && (
              <button onClick={() => setShowWeeklyInput(true)} style={{ padding:'0.3rem 0.65rem', borderRadius:6, border:'1px solid color-mix(in srgb, var(--accent) 27%, transparent)', background:'transparent', color:'var(--accent2)', cursor:'pointer', fontSize:'0.8rem', fontWeight:500 }}>📅 주차 계획 등록</button>
            )}
            {sortedAll.length > 0 && <div style={{ fontSize:'0.8rem', fontWeight:600, color:hasBlocked?'var(--red)':'var(--text2)' }}>{pct}%</div>}
          </div>
        </div>
        <div style={{ height:4, background:'var(--bg)', borderRadius:2, overflow:'hidden' }}>
          <div style={{ width:pct+'%', height:'100%', background:hasBlocked?'var(--red)':'var(--green)', opacity:0.6, transition:'width 0.3s' }} />
        </div>
        {hasBlocked && <div style={{ marginTop:8, fontSize:'0.8rem', color:'var(--red)' }}>🔴 블로킹된 작업이 있습니다</div>}
        {/* Per-week breakdown (detail of the timeline shown above) */}
        {weekOptions.length > 0 && (
          <div style={{ marginTop:12, paddingTop:10, borderTop:'1px dashed var(--border)' }}>
            <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:6 }}>
              <button onClick={() => setShowWeeklyInput(true)} style={{ padding:'0.2rem 0.55rem', borderRadius:5, border:'1px solid var(--border)', background:'transparent', color:'var(--text2)', cursor:'pointer', fontSize:'0.8rem' }}>주차 계획 수정</button>
            </div>
            <WeeklyProgressBars weeklyPlan={project?.weekly_plan} milestones={sortedAll} focusWeek={focusWeek} activeFilter={weekFilter} onFilterWeek={setWeekFilter} onAddTicket={(label, week) => onAdd(project.slug, label, week)} startDate={project?.start_date} />
          </div>
        )}
      </div>

      {/* Week filter bar */}
      {weekOptions.length > 0 && sortedAll.length > 0 && (
        <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:12, flexWrap:'wrap' }}>
          <span style={{ fontSize:'0.8rem', color:'var(--text2)', marginRight:4 }}>주차 필터</span>
          {(() => {
            const chipStyle = (active) => btn.secondary({
              padding:'0.25rem 0.65rem', borderRadius:14, fontSize:'var(--text-sm)', fontWeight:500,
              border: active ? '1px solid var(--accent)' : '1px solid var(--border)',
              background: active ? 'color-mix(in srgb, var(--accent) 19%, transparent)' : 'var(--surface)',
              color: active ? 'var(--accent2)' : 'var(--text2)',
            });
            const chips = [
              <button key="all" onClick={() => setWeekFilter('all')} style={chipStyle(weekFilter==='all')}>전체 ({sortedAll.length})</button>,
              ...weekOptions.map(w => {
                const count = sortedAll.filter(m => m.week_number === w.week).length;
                return (
                  <button key={w.week} onClick={() => setWeekFilter(w.week)} title={w.title} style={chipStyle(weekFilter===w.week)}>
                    {w.week}주차 ({count})
                  </button>
                );
              }),
            ];
            const noneCount = sortedAll.filter(m => m.week_number == null).length;
            if (noneCount > 0) chips.push(
              <button key="none" onClick={() => setWeekFilter('none')} style={chipStyle(weekFilter==='none')}>미지정 ({noneCount})</button>
            );
            return chips;
          })()}
        </div>
      )}

      {/* Active filter banner — makes the hidden context obvious */}
      {weekFilter !== 'all' && sortedAll.length > 0 && (() => {
        const activeLabel = weekFilter === 'none' ? '주차 미지정' :
          (() => {
            const w = weekOptions.find(o => o.week === weekFilter);
            return w ? `${w.week}주차${w.title ? ` · ${w.title}` : ''}` : `${weekFilter}주차`;
          })();
        const hidden = sortedAll.length - sorted.length;
        // prev/next: weekOptions 순서 기반. 'none'은 마지막에 위치한다고 간주.
        const filterOrder = [...weekOptions.map(w => w.week)];
        const noneCount = sortedAll.filter(m => m.week_number == null).length;
        if (noneCount > 0) filterOrder.push('none');
        const idx = filterOrder.indexOf(weekFilter);
        const prevFilter = idx > 0 ? filterOrder[idx - 1] : null;
        const nextFilter = idx >= 0 && idx < filterOrder.length - 1 ? filterOrder[idx + 1] : null;
        const navBtn = (enabled) => btn.secondary({
          padding:'0.25rem 0.55rem', borderRadius:'var(--radius-md)',
          border:'1px solid color-mix(in srgb, var(--accent) 27%, transparent)',
          background: enabled ? 'var(--surface)' : 'transparent', color: enabled ? 'var(--accent2)' : 'var(--text2)',
          cursor: enabled ? 'pointer' : 'not-allowed', fontSize:'var(--text-sm)', fontWeight:600, opacity: enabled ? 1 : 0.4,
        });
        return (
          <div style={{ display:'flex', alignItems:'center', gap:10, padding:'0.5rem 0.8rem', marginBottom:10, borderRadius:8, background:'color-mix(in srgb, var(--accent) 13%, transparent)', border:'1px solid color-mix(in srgb, var(--accent) 27%, transparent)' }}>
            <span style={{ fontSize:'0.8rem', color:'var(--accent2)', fontWeight:600 }}>🔍 {activeLabel} 필터링 중</span>
            <span style={{ fontSize:'0.8rem', color:'var(--text2)' }}>{sorted.length}개 표시 · {hidden}개 숨김</span>
            <div style={{ flex:1 }} />
            <button onClick={() => prevFilter != null && setWeekFilter(prevFilter)} disabled={prevFilter == null}
              title="이전 주차 (단축키: [)" style={navBtn(prevFilter != null)}>← 이전</button>
            <button onClick={() => nextFilter != null && setWeekFilter(nextFilter)} disabled={nextFilter == null}
              title="다음 주차 (단축키: ])" style={navBtn(nextFilter != null)}>다음 →</button>
            <button onClick={() => setWeekFilter('all')}
              style={{ padding:'0.25rem 0.7rem', borderRadius:6, border:'1px solid color-mix(in srgb, var(--accent) 27%, transparent)', background:'var(--surface)', color:'var(--accent2)', cursor:'pointer', fontSize:'0.8rem', fontWeight:600 }}>
              ✕ 해제
            </button>
          </div>
        );
      })()}

      {sortedAll.length === 0 ? (
        <div style={{ padding:'3rem 1.5rem', textAlign:'center', background:'var(--surface)', borderRadius:12, border:'1px solid var(--border)' }}>
          <div style={{ fontSize:'3rem', marginBottom:12 }}>📋</div>
          <div style={{ fontSize:'1rem', marginBottom:6, color:'var(--text)' }}>등록된 작업이 없습니다</div>
          <div style={{ fontSize:'0.85rem', color:'var(--text2)', marginBottom:24 }}>
            {(() => {
              const planItems = (project?.weekly_plan || []).reduce((s, w) => s + (Array.isArray(w.description) ? w.description.length : 0), 0);
              return planItems > 0
                ? `등록된 주차 계획에 ${planItems}개의 항목이 있습니다 — 한 번에 티켓으로 만들 수 있어요`
                : '템플릿으로 시작하거나 직접 추가할 수 있어요';
            })()}
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:8, maxWidth:360, margin:'0 auto' }}>
            {(() => {
              const plan = project?.weekly_plan || [];
              const allItems = plan.flatMap(w => (w.description || []).map(label => ({ label, week: w.week })));
              if (allItems.length === 0) return null;
              return (
                <button onClick={() => {
                  const doBulk = () => {
                    if (onBulkAdd) onBulkAdd(project.slug, allItems);
                    else allItems.forEach(it => onAdd(project.slug, it.label, it.week));
                  };
                  if (onRequestConfirm) {
                    onRequestConfirm({
                      title: '주차 계획에서 티켓 생성',
                      message: `${allItems.length}개의 항목을 티켓으로 생성합니다.\n각 티켓은 해당 주차에 자동 배정됩니다.`,
                      confirmLabel: '생성',
                      onConfirm: doBulk,
                    });
                  } else {
                    doBulk();
                  }
                }} disabled={saving}
                  style={{ padding:'0.8rem', borderRadius:10, border:'1px solid var(--accent2)', background:'color-mix(in srgb, var(--accent2) 13%, transparent)', color:'var(--accent2)', cursor:'pointer', fontSize:'0.9rem', fontWeight:600 }}>
                  ✨ 주차 계획에서 {allItems.length}개 티켓 일괄 생성
                </button>
              );
            })()}
            <button onClick={() => setShowWeeklyInput(true)} disabled={saving}
              style={{ padding:'0.8rem', borderRadius:10, border:'1px solid var(--accent)', background:'color-mix(in srgb, var(--accent) 13%, transparent)', color:'var(--accent2)', cursor:'pointer', fontSize:'0.9rem', fontWeight:600 }}>
              📅 주차 계획 (Epic) {(project?.weekly_plan || []).length > 0 ? '수정' : '등록'}
            </button>
            {Object.entries(MILESTONE_TEMPLATES).map(([key,tpl]) => (
              <button key={key} onClick={() => onCreateFromTemplate(project.slug, key)} disabled={saving}
                style={{ padding:'0.8rem', borderRadius:10, border:'none', background:'var(--accent)', color:'#fff', cursor:'pointer', fontSize:'0.9rem', fontWeight:600 }}>
                📋 {tpl.label} 템플릿 ({tpl.phases.length}개 작업)
              </button>
            ))}
          </div>
          <div style={{ marginTop:20, maxWidth:360, margin:'20px auto 0', display:'flex', gap:6 }}>
            <input type="text" placeholder="또는 직접 작업 이름 입력" value={newLabel} onChange={e=>setNewLabel(e.target.value)}
              onKeyDown={e=>{ if(e.key==='Enter' && newLabel.trim()){ onAdd(project.slug,newLabel); setNewLabel(''); } }}
              style={{ flex:1, padding:'0.6rem 0.8rem', borderRadius:8, border:'1px solid var(--border)', background:'var(--surface2)', color:'var(--text)', fontSize:'0.85rem', outline:'none' }} />
            <button onClick={()=>{ if(newLabel.trim()){ onAdd(project.slug,newLabel); setNewLabel(''); } }} disabled={!newLabel.trim()} style={{ padding:'0.6rem 1rem', borderRadius:8, border:'none', background:newLabel.trim()?'var(--surface2)':'var(--border)', color:'var(--text)', cursor:newLabel.trim()?'pointer':'not-allowed', fontSize:'0.85rem' }}>+ 추가</button>
          </div>
        </div>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:isMobile?'1fr':'repeat(3, minmax(0, 1fr))', gap:14 }}>
          {MILESTONE_STAGE_ORDER.map(stageKey => {
            const stage = MILESTONE_STAGES[stageKey];
            const cards = sorted.filter(m => m.status === stageKey);
            const isPlannedCol = stageKey === 'planned';
            const isDragOver = dragOverCol === stageKey && draggingId && sorted.find(x=>x.id===draggingId)?.status !== stageKey;
            return (
              <div key={stageKey}
                onDragOver={(e) => handleColDragOver(e, stageKey)}
                onDrop={(e) => handleColDrop(e, stageKey)}
                style={{
                  background: isDragOver ? stage.color+'10' : 'var(--surface)',
                  border: `${isDragOver ? '2px dashed ' + stage.color : '1px solid var(--border)'}`,
                  borderRadius:12,
                  padding: isDragOver ? '0.88rem 0.78rem' : '0.95rem 0.85rem', // compensate border width change
                  display:'flex', flexDirection:'column', minHeight:320,
                  transition:'background 0.12s',
                }}>
                {/* Column header */}
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0.15rem 0.35rem 0.7rem', borderBottom:`2px solid ${stage.color}33`, marginBottom:10, flexShrink:0 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:7, minWidth:0 }}>
                    <span style={{ fontSize:'0.95rem' }}>{stage.emoji}</span>
                    <span style={{ fontSize:'0.8rem', fontWeight:700, color:stage.color, textTransform:'uppercase', letterSpacing:'0.05em', whiteSpace:'nowrap' }}>{stage.label}</span>
                  </div>
                  <span style={{ fontSize:'0.8rem', fontWeight:700, color:stage.color, padding:'0.12rem 0.55rem', borderRadius:10, background:stage.color+'30', flexShrink:0 }}>{cards.length}</span>
                </div>
                {/* Cards */}
                <div style={{ display:'flex', flexDirection:'column', gap:8, overflowY:'auto', maxHeight:'65vh', paddingRight:2, flex:1 }}>
                  {cards.length === 0 ? (
                    <div style={{ padding:'1.1rem 0.5rem', textAlign:'center', color:'var(--text2)', fontSize:'0.8rem', opacity:0.4, border:'1px dashed var(--border)', borderRadius:6 }}>
                      {weekFilter !== 'all' && sortedAll.filter(m => m.status === stageKey).length > 0 ? '필터에 해당 없음' : '비어 있음'}
                    </div>
                  ) : cards.map((m, ci) => {
                    const prev = ci > 0 ? cards[ci - 1] : null;
                    const showWeekDivider = weekFilter === 'all' && (!prev || prev.week_number !== m.week_number);
                    const assignee = teamMembers?.find(tm => tm.id === m.assignee);
                    const nextStageLabel = m.status==='planned'?'진행중':m.status==='in_progress'?'완료':'예정';
                    const noteHasSub = m.note && m.note.includes('- [');
                    const isDragging = draggingId === m.id;
                    return (
                      <React.Fragment key={m.id}>
                      {showWeekDivider && (
                        <div style={{ display:'flex', alignItems:'center', gap:6, padding:'2px 2px', marginTop: ci === 0 ? 0 : 4 }}>
                          <span style={{ fontSize:'0.8rem', fontWeight:600, color:'var(--text2)', letterSpacing:'0.04em', textTransform:'uppercase', opacity:0.6 }}>
                            {m.week_number != null ? `${m.week_number}주차` : '주차 미지정'}
                          </span>
                          <div style={{ flex:1, height:1, background:'var(--border)', opacity:0.5 }} />
                        </div>
                      )}
                      <div
                        draggable
                        onDragStart={(e)=>handleDragStart(e, m)}
                        onDragEnd={handleDragEnd}
                        onClick={()=>setEditingId(m.id)}
                        style={{
                          borderRadius:8,
                          border: m.blocked?'1px solid var(--surface-danger-strong)':'1px solid var(--border)',
                          background: m.blocked?'var(--surface-danger-soft)':'var(--surface2)',
                          cursor: isDragging ? 'grabbing' : 'grab',
                          padding:'0.75rem 0.85rem',
                          transition:'transform 0.1s, box-shadow 0.1s, border-color 0.1s, opacity 0.1s',
                          display:'flex', flexDirection:'column', gap:6,
                          opacity: isDragging ? 0.4 : 1,
                        }}
                        onMouseEnter={e=>{ if(!isDragging){ e.currentTarget.style.transform='translateY(-1px)'; e.currentTarget.style.boxShadow='0 4px 10px var(--shadow)'; e.currentTarget.style.borderColor=m.blocked?'color-mix(in srgb, var(--red) 67%, transparent)':'color-mix(in srgb, var(--accent) 53%, transparent)'; } }}
                        onMouseLeave={e=>{ e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow='none'; e.currentTarget.style.borderColor=m.blocked?'var(--surface-danger-strong)':'var(--border)'; }}
                        title="드래그로 컬럼 이동 · 클릭으로 상세 편집">
                        {/* Line 1: emoji + label + delete */}
                        <div style={{ display:'flex', alignItems:'flex-start', gap:8 }}>
                          <button onClick={(e)=>{ e.stopPropagation(); cycleStatus(m); }} disabled={saving}
                            title={`→ ${nextStageLabel}(으)로 이동`}
                            style={{ background:'transparent', border:'none', cursor:'pointer', padding:0, fontSize:'1.1rem', lineHeight:1.2, flexShrink:0 }}>
                            {m.blocked ? '🔴' : stage.emoji}
                          </button>
                          <div style={{ flex:1, minWidth:0, fontSize:'0.9rem', fontWeight:500, color:m.status==='done'?'var(--text2)':'var(--text)', textDecoration:m.status==='done'?'line-through':'none', lineHeight:1.45, wordBreak:'break-word' }}>
                            {m.phase_label}
                          </div>
                          <button onClick={(e)=>{ e.stopPropagation(); onDelete(m); }}
                            style={{ background:'transparent', border:'none', cursor:'pointer', padding:'0 3px', color:'var(--text2)', fontSize:'0.8rem', lineHeight:1, flexShrink:0, opacity:0.4 }}
                            onMouseEnter={e=>{ e.stopPropagation(); e.currentTarget.style.opacity='1'; e.currentTarget.style.color='var(--red)'; }}
                            onMouseLeave={e=>{ e.currentTarget.style.opacity='0.4'; e.currentTarget.style.color='var(--text2)'; }}
                            title="삭제">✕</button>
                        </div>
                        {/* Line 2: badges */}
                        {(assignee || noteHasSub || m.week_number != null) && (
                          <div style={{ display:'flex', alignItems:'center', gap:6, flexWrap:'wrap', paddingLeft:23 }}>
                            {m.week_number != null && <span style={{ padding:'0.08rem 0.4rem', borderRadius:4, background:'color-mix(in srgb, var(--accent) 19%, transparent)', color:'var(--accent2)', fontWeight:600, fontSize:'0.8rem' }}>{m.week_number}W</span>}
                            {assignee && <MemberAvatar member={assignee} size={14} />}
                            {noteHasSub && <span title="서브태스크 있음" style={{ fontSize:'0.8rem', color:'var(--text2)', opacity:0.7 }}>📝</span>}
                          </div>
                        )}
                        {/* Blocked reason */}
                        {m.blocked && m.blocked_reason && (
                          <div style={{ fontSize:'0.8rem', color:'var(--red)', paddingLeft:23, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }} title={m.blocked_reason}>{m.blocked_reason}</div>
                        )}
                        {/* actual dates (auto-stamped on status change) */}
                        {(m.actual_start || m.actual_end) && (
                          <div style={{ fontSize:'0.8rem', color:'var(--text2)', opacity:0.65, paddingLeft:23, lineHeight:1.4, display:'flex', gap:8 }}>
                            {m.actual_start && <span>착수 {m.actual_start.split('T')[0].slice(5)}</span>}
                            {m.actual_end && <span>완료 {m.actual_end.split('T')[0].slice(5)}</span>}
                          </div>
                        )}
                      </div>
                      </React.Fragment>
                    );
                  })}
                </div>
                {/* Add card (only in planned column) */}
                {isPlannedCol && (
                  <div style={{ marginTop:10, padding:'0.45rem 0.55rem', borderRadius:6, border:'1px dashed var(--border)', display:'flex', flexDirection:'column', gap:4, flexShrink:0, transition:'border-color 0.15s' }}
                    onMouseEnter={e=>e.currentTarget.style.borderColor='color-mix(in srgb, var(--accent) 40%, transparent)'}
                    onMouseLeave={e=>e.currentTarget.style.borderColor='var(--border)'}>
                    <div style={{ display:'flex', gap:6, alignItems:'center' }}>
                      <span style={{ fontSize:'0.95rem', color:'var(--text2)', lineHeight:1, flexShrink:0 }}>＋</span>
                      <input type="text" placeholder="작업 추가 (Enter)" value={newLabel} onChange={e=>setNewLabel(e.target.value)}
                        onKeyDown={e=>{ if(e.key==='Enter' && newLabel.trim()){ onAdd(project.slug,newLabel,newWeek?parseInt(newWeek):null); setNewLabel(''); setNewWeek(''); } }}
                        style={{ flex:1, minWidth:0, padding:'0.28rem 0.4rem', borderRadius:4, border:'none', background:'transparent', color:'var(--text)', fontSize:'0.8rem', outline:'none', fontFamily:'inherit' }} />
                      {weekOptions.length > 0 && (
                        <select value={newWeek} onChange={e=>setNewWeek(e.target.value)}
                          style={{ padding:'0.2rem 0.3rem', borderRadius:4, border:'1px solid var(--border)', background:'var(--surface2)', color:'var(--text2)', fontSize:'0.8rem', outline:'none', flexShrink:0 }}>
                          <option value="">주차</option>
                          {weekOptions.map(w => <option key={w.week} value={w.week} title={w.title}>{w.week}W</option>)}
                        </select>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Card edit modal */}
      {editing && (
        <MilestoneEditModal
          milestone={editing}
          teamMembers={teamMembers}
          saving={saving}
          onUpdate={onUpdate}
          onDelete={onDelete}
          onClose={() => setEditingId(null)}
          weekOptions={weekOptions}
        />
      )}
    </div>
  );
}

// ─── StatusModal ───
// ─── 미팅 일시 피커 — 날짜 + 30분 단위 프리셋(08:00~20:00) + 직접 입력. value/onChange는 ISO(UTC) (2026-09-18) ───
const MEETING_TIME_PRESETS = (() => {
  const a = [];
  for (let h = 8; h <= 20; h++) { a.push(`${String(h).padStart(2,'0')}:00`); if (h < 20) a.push(`${String(h).padStart(2,'0')}:30`); }
  return a;
})();
function MeetingDateTimePicker({ value, onChange, inputStyle, disabled }) {
  const init = kstParts(value);
  const [date, setDate] = useState(init?.date || '');
  const [time, setTime] = useState(init?.time || '');
  const [custom, setCustom] = useState(!!init && !MEETING_TIME_PRESETS.includes(init.time));
  // 외부 value가 바뀌면(저장 후 갱신·일정 삭제) 동기화. 로컬 입력 중(날짜만 입력 등)엔 건드리지 않음
  useEffect(() => {
    if (kstToIso(date, time) === (value || null)) return;
    const p = kstParts(value);
    setDate(p?.date || ''); setTime(p?.time || '');
    setCustom(!!p && !MEETING_TIME_PRESETS.includes(p.time));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const emit = (d, t) => onChange(kstToIso(d, t));
  const quick = (days) => { const d = kstDateStr(new Date(Date.now() + days*86400000)); setDate(d); emit(d, time); };
  const chip = (active=false) => ({ padding:'0.2rem 0.55rem', borderRadius:6, fontSize:'0.75rem', cursor:disabled?'default':'pointer',
    border:`1px solid ${active?'var(--yellow)':'var(--border)'}`, background:active?'var(--surface-warning-soft)':'var(--surface2)', color:active?'var(--yellow)':'var(--text2)' });
  const fieldS = { ...inputStyle, width:'auto', fontFamily:'inherit' };
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
      <div style={{ display:'flex', gap:6, flexWrap:'wrap', alignItems:'center' }}>
        <input type="date" value={date} disabled={disabled} aria-label="미팅 날짜"
          onChange={e => { setDate(e.target.value); emit(e.target.value, time); }} style={{ ...fieldS, flex:'1 1 150px' }} />
        {custom ? (
          <input type="time" step="300" value={time} disabled={disabled} aria-label="미팅 시각 (직접 입력)"
            onChange={e => { setTime(e.target.value); emit(date, e.target.value); }} style={{ ...fieldS, flex:'1 1 110px' }} />
        ) : (
          <select value={time} disabled={disabled} aria-label="미팅 시각"
            onChange={e => { const v = e.target.value; if (v === '__custom') { setCustom(true); return; } setTime(v); emit(date, v); }}
            style={{ ...fieldS, flex:'1 1 110px' }}>
            <option value="">시각 선택</option>
            {MEETING_TIME_PRESETS.map(t => <option key={t} value={t}>{t}</option>)}
            <option value="__custom">직접 입력…</option>
          </select>
        )}
        {custom && (
          <button type="button" disabled={disabled} style={chip()} title="30분 단위 프리셋으로 돌아가기"
            onClick={() => { setCustom(false); if (!MEETING_TIME_PRESETS.includes(time)) { setTime(''); emit(date, ''); } }}>30분 단위</button>
        )}
      </div>
      <div style={{ display:'flex', gap:4, flexWrap:'wrap' }}>
        {[['오늘',0],['내일',1],['모레',2],['다음주',7]].map(([l,o]) => {
          const d = kstDateStr(new Date(Date.now() + o*86400000));
          return <button type="button" key={l} disabled={disabled} onClick={() => quick(o)} style={chip(date===d)}>{l}</button>;
        })}
        {(date || time) && <button type="button" disabled={disabled} style={{ ...chip(), marginLeft:'auto' }}
          onClick={() => { setDate(''); setTime(''); setCustom(false); onChange(null); }}>지우기</button>}
      </div>
    </div>
  );
}

function StatusModal({ project, onClose, onSave, onFieldSave, onAppendHistory, meetingLoc, onDelete, saving, teamMembers, milestones, milestonesSetupNeeded, onMilestoneUpdate, onMilestoneDelete, onMilestoneAdd, onMilestoneReorder, onCreateFromTemplate, onOpenProjectView, onBulkCreateWeekly, onClearWeeklyPlan, onRequestConfirm, onBackfillAssignees }) {
  const trapRef = useFocusTrap();
  const isPostWon = HAS_MILESTONES.includes(project?.current_status);
  const [tab, setTab] = useState(
    // 미팅예정·미팅완료만 미팅 탭이 디폴트, 그 외 모든 상태는 정보 탭 (2026-06-05)
    ['interview','meeting_done'].includes(project?.current_status) ? 'meeting' : 'info'
  );
  const [newStatus, setNewStatus] = useState('');
  const [note, setNote] = useState('');
  const [devDoneOpen, setDevDoneOpen] = useState(false);   // '개발 중' → 다음 상태: 개발 완료일 확인 창
  const [editTitle, setEditTitle] = useState(project?.title||'');
  const [editBudget, setEditBudget] = useState(project?.budget||'');
  const [editTimeline, setEditTimeline] = useState(project?.timeline||'');
  // 생성일은 timestamptz — date 입력엔 KST 날짜만 바인딩하고, 저장 시 기존 시각(정렬 정밀도)을 보존한다 (2026-09-18)
  const createdDateStr = kstParts(project?.created_at)?.date || (project?.created_at||'').slice(0,10);
  const [editDate, setEditDate] = useState(createdDateStr);
  const [editStartDate, setEditStartDate] = useState(project?.start_date||'');
  const [startDateChanged, setStartDateChanged] = useState(false);
  const [editDeadline, setEditDeadline] = useState(project?.deadline||'');
  const [deadlineChanged, setDeadlineChanged] = useState(false);
  // 무상 유지보수 만료일 — 비워 두면 회사 기준 자동 계산(src/maintenance.mjs), 입력하면 그 날짜가 우선 (2026-11-06)
  const [editFreeUntil, setEditFreeUntil] = useState(project?.free_maint_until||'');
  const [freeUntilChanged, setFreeUntilChanged] = useState(false);
  // 유상 유지보수 계약 (2026-11-24) — 정보 탭에서 고치거나 갱신
  const [editPaid, setEditPaid0] = useState(() => paidDraftOf(project || {}, kstDateStr(), project ? freeMaintInfo(project, parseBudgetNum(project.budget), kstDateStr()).until : null));
  const [paidChanged, setPaidChanged] = useState(false);
  const setEditPaid = (patch) => { setEditPaid0(v => ({ ...v, ...patch })); setPaidChanged(true); };
  // 미팅 폼 모드: '미팅 완료' + 기존 미팅 있음 → "추가 미팅 등록"(새 미팅, 빈 폼). 그 외 → 현재 미팅 수정(프리필)
  const isAddMode = project?.current_status === 'meeting_done' && !!project?.meeting_at;
  const [editMeeting, setEditMeeting] = useState(isAddMode ? '' : (project?.meeting_at || ''));   // ISO(UTC) 또는 ''
  const [editMeetingType, setEditMeetingType] = useState(isAddMode ? '' : (project?.meeting_type || ''));
  // 장소·끝나는 시간·대면 외부 여부 (2026-11-23, 캘린더 미팅과 같은 칸)
  const [editMeetingPlace, setEditMeetingPlace] = useState(isAddMode ? '' : (project?.meeting_place || ''));
  const [editMeetingEnd, setEditMeetingEnd] = useState(isAddMode ? '' : (kstParts(project?.meeting_end_at)?.time || ''));   // 'HH:MM' 또는 ''
  const [editMeetingOut, setEditMeetingOut] = useState(isAddMode || project?.meeting_type !== 'inperson' ? null : meetingIsOut(project));   // 대면: true=외부, false=우리 사무실
  // 근무지도 함께 바꿀지 묻는 중 (2026-11-23) — { mode:'save'|'delete', plan, sig, choice:{change,revert} }
  const [locAsk, setLocAsk] = useState(null);
  const [locBusy, setLocBusy] = useState(false);
  useEffect(() => { setLocAsk(a => a?.mode === 'save' ? null : a); }, [editMeeting, editMeetingType, editMeetingPlace, editMeetingOut]);
  const [editMemo, setEditMemo] = useState(project?.memo||'');
  const [memoChanged, setMemoChanged] = useState(false);
  const [editUrl, setEditUrl] = useState(project?.wishket_url||'');
  const [urlChanged, setUrlChanged] = useState(false);
  const [editDirect, setEditDirect] = useState(project?.direct_contract===true);
  const [directChanged, setDirectChanged] = useState(false);
  const [editLinks, setEditLinks] = useState(() => {
    const saved = project?.portfolio_links || [];
    return saved.map(l => ({...l}));
  });
  const [linksChanged, setLinksChanged] = useState(false);
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [linkErr, setLinkErr] = useState('');
  const [editingLinkIdx, setEditingLinkIdx] = useState(-1);
  const [deployBusy, setDeployBusy] = useState(false);   // 배포까지 삭제 진행 중
  const [deployErr, setDeployErr] = useState('');
  const [infoChanged, setInfoChanged] = useState(false);
  const [dateChanged, setDateChanged] = useState(false);
  const [meetingChanged, setMeetingChanged] = useState(false);
  const [editMeetingMemo, setEditMeetingMemo] = useState(() => isAddMode ? '' : latestMeetingMemo(project?.history, project?.meeting_at));
  // 추가 등록 모드에서 직전(완료) 미팅의 결과 메모를 따로 수정
  const [resultMemo, setResultMemo] = useState(() => isAddMode ? latestMeetingMemo(project?.history, project?.meeting_at) : '');
  const [resultMemoChanged, setResultMemoChanged] = useState(false);

  const budgetIsRange = isBudgetRange(project?.budget);
  const parseBN = (v) => { if (isBudgetRange(v)) return fmtBudget(v); const n = parseBudgetNum(v); return n ? n.toLocaleString('ko-KR') : ''; };
  const [budgetNum, setBudgetNum] = useState(() => parseBN(project?.budget));
  // Assignment
  const [assignManager, setAssignManager] = useState(project?.assigned_manager||null);
  const [assignMain,    setAssignMain]    = useState(project?.assigned_main||null);
  const [assignSub,     setAssignSub]     = useState(project?.assigned_sub ||null);
  const [assignChanged, setAssignChanged] = useState(false);

  // ── 미저장 변경 통합 플래그 — 닫기 가드 + 외부 변경 경고에 사용 (2026-06-07) ──
  const anyDirty = infoChanged||dateChanged||startDateChanged||deadlineChanged||freeUntilChanged||urlChanged||memoChanged||linksChanged||assignChanged||meetingChanged||resultMemoChanged||directChanged||!!newLinkUrl.trim()||!!note.trim()||!!newStatus;

  // 편집 중(미저장 변경 존재)에 project prop이 Realtime 외부 갱신으로 교체되면 경고 배너.
  // 자기 저장은 dirty 플래그를 같은 배치에서 해제하므로 echo에는 발화하지 않음.
  const [externalChanged, setExternalChanged] = useState(false);
  const projRef = useRef(project);
  useEffect(() => {
    if (projRef.current !== project) {
      projRef.current = project;
      if (anyDirty && !saving) setExternalChanged(true);
    }
  }, [project, anyDirty, saving]);

  // 닫기 가드 — 미저장 변경이 있으면 확인 후 닫기 (ESC/오버레이/✕ 모든 경로 공통)
  const guardedClose = useCallback(() => {
    if (!anyDirty) { onClose(); return; }
    if (onRequestConfirm) {
      onRequestConfirm({
        title: '저장하지 않은 변경사항',
        message: '저장하지 않은 변경사항이 있습니다.\n닫으면 사라집니다. 닫을까요?',
        confirmLabel: '닫기',
        onConfirm: onClose,
      });
    } else onClose();
  }, [anyDirty, onClose, onRequestConfirm]);

  useEffect(() => {
    const handler = e => { if (e.key === 'Escape') guardedClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [guardedClose]);

  // 작업 페이지로 이동도 닫기와 같은 가드를 거친다 (미저장 편집 소실 방지)
  const openProjectViewGuarded = useCallback(() => {
    const go = () => { onOpenProjectView(project.slug); onClose(); };
    if (!anyDirty) { go(); return; }
    if (onRequestConfirm) onRequestConfirm({ title:'저장하지 않은 변경사항', message:'저장하지 않은 변경사항이 있습니다.\n작업 페이지로 이동하면 사라집니다. 이동할까요?', confirmLabel:'이동', onConfirm:go });
    else go();
  }, [anyDirty, onOpenProjectView, onClose, onRequestConfirm, project]);

  if (!project) return null;
  const targets = transitionTargetsFor(project);
  // 직전 상태(되돌리기 대상): history 역순의 최근 다른 상태(STATUS_ORDER에 있는 것), 없으면 STATUS_ORDER상 한 단계 이전.
  const prevStatus = (() => {
    const hist = project.history || [];
    const ci = STATUS_ORDER.indexOf(project.current_status);
    for (let i = hist.length - 1; i >= 0; i--) {
      const s = hist[i].status;
      // 되돌리기 후보는 STATUS_ORDER 상 현재보다 앞 단계만 — 되돌린 직후 history 최근값이 다음 단계라서
      // 정방향 전환이 '되돌리기'로 표시되던 오류 방지 (2026-09-18)
      if (s && s !== project.current_status && STATUS_ORDER.includes(s) && STATUS_ORDER.indexOf(s) < ci) return s;
    }
    return ci > 0 ? STATUS_ORDER[ci - 1] : null;
  })();
  // 되돌려도 자동 전환이 곧바로 되돌려 놓는(핑퐁) 경우는 버튼을 막고 이유를 보여준다
  const revertBlocked = !prevStatus ? null
    : prevStatus === 'interview' && !(project.meeting_at && new Date(project.meeting_at) > new Date())
      ? '미팅 일시가 없거나 이미 지났습니다. 미팅 탭에서 새 일정을 등록하면 자동으로 미팅 예정이 됩니다.'
    : null;   // (2026-11-10) 마감일 경과 자동 무상 전환을 없애 '개발 중'으로 되돌리기는 막지 않는다
  const canRevert = !!prevStatus;
  // 전진 후보에서 직전 상태는 제외 — 되돌리기 버튼이 담당하므로 같은 상태가 중복 노출되지 않게 한다.
  const forwardTargets = targets.filter(s => s !== prevStatus);
  const meta    = STATUS_META[project.current_status]||{};

  const inputS  = { width:'100%', padding:'0.5rem 0.7rem', borderRadius:8, fontSize:'0.85rem', border:'1px solid var(--border)', background:'var(--surface2)', color:'var(--text)', outline:'none' };
  const labelS  = { fontSize:'0.8rem', color:'var(--text2)', marginBottom:6, fontWeight:500 };
  // 저장 계열 버튼 프리셋 — 전역 btn.primary 기반. 호출부는 {...saveBtnS(act), ...} 로 스프레드해 쓴다.
  const saveBtnS = (act) => btn.primary({ padding:'0.5rem 0.85rem', fontSize:'var(--text-sm)',
    background:act?'var(--blue)':'var(--surface2)', color:act?'#fff':'var(--text2)', opacity:saving?0.7:1 });
  // 링크 추가 — http(s) 만, 중복 금지. 성공 시 true (호출부에서 입력칸 초기화 여부 판단)
  const addLink = () => {
    const url = normalizeUrlInput(newLinkUrl);
    if (!url) { setLinkErr('http:// 또는 https:// 로 시작하는 주소만 추가할 수 있습니다'); return false; }
    if (editLinks.some(l => (l.url || '').replace(/\/$/, '') === url.replace(/\/$/, ''))) { setLinkErr('이미 추가된 링크입니다'); return false; }
    setEditLinks([...editLinks, { label: newLinkLabel.trim() || url, url }]);
    setNewLinkLabel(''); setNewLinkUrl(''); setLinksChanged(true); setLinkErr('');
    return true;
  };
  const checkInfo = (t,b,tl) => setInfoChanged(t!==(project.title||'') || b!==(project.budget||'') || tl!==(project.timeline||''));

  const handleBudgetChange = (val) => {
    const digits = val.replace(/[^0-9]/g,'');
    const formatted = digits ? Number(digits).toLocaleString('ko-KR') : '';
    setBudgetNum(formatted);
    const full = formatted ? formatted+'만원' : '';
    setEditBudget(full);
    checkInfo(editTitle, full, editTimeline);
  };

  const managerMember = teamMembers?.find(m => m.id === project.assigned_manager);
  const mainMember    = teamMembers?.find(m => m.id === project.assigned_main);
  const subMember     = teamMembers?.find(m => m.id === project.assigned_sub);
  const hasTeam = teamMembers && teamMembers.length > 0;

  const tabs = [
    { key:'info', label:'정보' },
    { key:'meeting', label:'미팅' },
    ...(isPostWon ? [{ key:'tasks', label:'작업' }] : []),
    { key:'status', label:'상태' },
  ];

  return (
    <div onClick={guardedClose} style={{ position:'fixed', inset:0, background:'var(--overlay)', backdropFilter:'blur(4px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 }}>
      <div ref={trapRef} role="dialog" aria-modal="true" onClick={e => e.stopPropagation()} style={{
        background:'var(--surface)', borderRadius:16, width:'100%', maxWidth:500,
        border:'1px solid var(--border)', animation:'slideUp 0.25s ease-out',
        boxShadow:'0 20px 60px var(--shadow)', maxHeight:'88vh', display:'flex', flexDirection:'column',
      }}>
        {/* Header */}
        <div style={{ padding:'1.25rem 1.5rem 0', flexShrink:0 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'0.75rem' }}>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontWeight:600, fontSize:'1rem', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{project.title||project.slug}</div>
              <div style={{ display:'flex', gap:6, alignItems:'center', marginTop:4, flexWrap:'wrap' }}>
                <span style={{ fontSize:'0.8rem', color:'var(--text2)', fontFamily:'monospace' }}>{project.slug}</span>
                <span style={{ display:'inline-block', padding:'0.1rem 0.45rem', borderRadius:5, fontSize:'0.8rem', fontWeight:500, background:meta.color+'30', color:meta.color }}>{meta.emoji} {meta.label}</span>
                {/* 담당자 뱃지 우선순위: PM → (없으면) 미팅 주 → (없으면) 미표시 */}
                {managerMember
                  ? <MemberBadge member={managerMember} role="mgr" />
                  : (mainMember && <MemberBadge member={mainMember} role="main" />)
                }
              </div>
            </div>
            <button onClick={guardedClose} style={btn.ghost({ fontSize:'1.1rem', padding:'2px 4px', flexShrink:0 })}>&#x2715;</button>
          </div>

          {project.wishket_url && (
            <a href={safeHttpUrl(project.wishket_url) || undefined} title={safeHttpUrl(project.wishket_url) ? undefined : "잘못된 주소 형식 — 링크로 열 수 없습니다"} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}
              style={{ display:'flex', alignItems:'center', gap:6, padding:'0.5rem 0.75rem', borderRadius:8, fontSize:'0.8rem', fontWeight:500, background:'var(--surface-warning-soft)', color:'var(--yellow)', textDecoration:'none', border:'1px solid var(--surface-warning-mid)', marginBottom:'0.5rem' }}
            >📋 위시켓 공고 보기 <span style={{ fontSize:'0.8rem', color:'var(--text2)', marginLeft:'auto' }}>{project.wishket_url.split('/project/')[1]?.replace('/','')}</span></a>
          )}

          {((project.portfolio_links||[]).length > 0) && (
            <div style={{ display:'flex', gap:4, marginBottom:'0.75rem', flexWrap:'wrap' }}>
              {(project.portfolio_links||[]).map((link, i) => (
                <a key={`cl-${i}`} href={safeHttpUrl(link.url) || undefined} title={safeHttpUrl(link.url) ? undefined : "잘못된 주소 형식 — 링크로 열 수 없습니다"} target="_blank" rel="noopener noreferrer" onClick={e => { e.stopPropagation(); markTeamOpen(e); }} onAuxClick={markTeamOpen}
                  title={link.url}
                  style={{ flex:1, padding:'0.3rem', borderRadius:6, fontSize:'0.8rem', fontWeight:500, background:'var(--surface2)', color:'var(--accent2)', textDecoration:'none', textAlign:'center', border:'1px solid var(--border)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}
                >{link.label}</a>
              ))}
            </div>
          )}

          {((project.portfolio_links||[]).length > 0) && <VisitPanel project={project} />}

          {/* 작업페이지 바로가기 — 수주 후 단계 프로젝트에 한해 노출 */}
          {HAS_MILESTONES.includes(project.current_status) && !milestonesSetupNeeded && (
            <button onClick={openProjectViewGuarded}
              style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:6, width:'100%', padding:'0.55rem 0.75rem', borderRadius:8, fontSize:'0.85rem', fontWeight:600, background:'var(--accent)', color:'#fff', border:'none', cursor:'pointer', marginBottom:'0.75rem' }}>
              🛠 작업페이지 열기 →
            </button>
          )}

          {/* 외부 변경 경고 — 편집 중에 자동화/다른 기기가 이 프로젝트를 갱신한 경우 (2026-06-07) */}
          {externalChanged && (
            <div style={{ marginBottom:8, padding:'0.5rem 0.75rem', borderRadius:8, background:'var(--surface-warning-soft)', border:'1px solid var(--surface-warning-strong)', color:'var(--yellow)', fontSize:'0.8rem', display:'flex', alignItems:'flex-start', gap:8 }}>
              <span style={{ flex:1 }}>⚠ 이 프로젝트가 방금 외부(자동화·다른 기기)에서 변경되었습니다. 지금 저장하면 그 변경을 덮어쓸 수 있습니다 — 모달을 닫았다 다시 열면 최신값으로 편집할 수 있습니다.</span>
              <button onClick={() => setExternalChanged(false)} style={btn.ghost({ color:'var(--yellow)', padding:0, flexShrink:0 })} title="경고 닫기">&#x2715;</button>
            </div>
          )}

          {/* 착수일/마감일 미설정 안내 (수주 후 단계인데 누락됐을 때) */}
          {HAS_MILESTONES.includes(project.current_status) && (!project.start_date || !project.deadline) && tab !== 'info' && (
            <div onClick={() => setTab('info')}
              style={{ marginBottom:8, padding:'0.5rem 0.75rem', borderRadius:8, background:'var(--surface-warning-soft)', border:'1px solid var(--surface-warning-strong)', color:'var(--yellow)', fontSize:'0.8rem', cursor:'pointer', display:'flex', alignItems:'center', gap:6 }}
              title="클릭하면 정보 탭으로 이동">
              ⚠ {!project.start_date && !project.deadline ? '착수일·마감일 미설정' : !project.start_date ? '착수일 미설정' : '마감일 미설정'} — 정보 탭에서 입력
            </div>
          )}

          <div style={{ display:'flex', borderBottom:'1px solid var(--border)' }}>
            {tabs.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)} style={{
                flex:1, padding:'0.55rem', background:'none', border:'none',
                borderBottom: tab===t.key ? '2px solid var(--accent)' : '2px solid transparent',
                color: tab===t.key ? 'var(--text)' : 'var(--text2)',
                fontSize:'0.85rem', fontWeight:tab===t.key?600:400, cursor:'pointer',
              }}>{t.label}</button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div style={{ padding:'1.25rem 1.5rem', overflowY:'auto', flex:1 }}>

          {/* 정보 탭 */}
          {tab === 'info' && (
            <>
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                <div>
                  <div style={labelS}>프로젝트명</div>
                  <input type="text" value={editTitle} onChange={e => { setEditTitle(e.target.value); checkInfo(e.target.value,editBudget,editTimeline); }} style={inputS} />
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
                  <div>
                    <div style={labelS}>예산</div>
                    <div style={{ display:'flex', alignItems:'center' }}>
                      <input type="text" value={budgetNum} placeholder="2,000" readOnly={budgetIsRange}
                        title={budgetIsRange ? '범위 예산은 여기서 수정할 수 없습니다. 통계·정렬에는 하한값이 쓰입니다.' : undefined}
                        onChange={e => { if (!budgetIsRange) handleBudgetChange(e.target.value); }}
                        style={{ ...inputS, borderTopRightRadius:0, borderBottomRightRadius:0, borderRight:'none', opacity:budgetIsRange?0.7:1, cursor:budgetIsRange?'not-allowed':'text' }} />
                      <span style={{ padding:'0.5rem 0.6rem', borderRadius:'0 8px 8px 0', fontSize:'0.85rem', background:'var(--border)', color:'var(--text2)', border:'1px solid var(--border)', lineHeight:1.5, whiteSpace:'nowrap' }}>만원</span>
                    </div>
                    {CONTRACT_NET_STATUSES.includes(project.current_status) && !isDirectContract({ wishket_url: editUrl, direct_contract: editDirect }) && parseBudgetNum(editBudget) > 0 && (() => {
                      const bn = parseBudgetNum(editBudget);
                      return <div style={{ fontSize:'0.72rem', color:'var(--text2)', marginTop:4 }}>
                        계약대금 <b style={{ color:'var(--green)' }}>{fmtManwon(contractNet(bn))}만원</b> — 수수료 {wishketFeeRate(bn)*100}% 차감 (부가세 제외)
                      </div>;
                    })()}
                  </div>
                  <div>
                    <div style={labelS}>기간</div>
                    <input type="text" value={editTimeline} placeholder="90일" onChange={e => { setEditTimeline(e.target.value); checkInfo(editTitle,editBudget,e.target.value); }} style={inputS} />
                  </div>
                </div>
                <div>
                  <div style={labelS}>생성일</div>
                  <input type="date" value={editDate} onChange={e => { setEditDate(e.target.value); setDateChanged(e.target.value!==createdDateStr); }} style={inputS} />
                </div>
                {HAS_MILESTONES.includes(project.current_status) && (
                  <div style={{ display:'flex', gap:10 }}>
                    <div style={{ flex:1 }}>
                      <div style={{ ...labelS, display:'flex', alignItems:'center', gap:5 }}>
                        착수일
                        <span style={{ fontSize:'0.8rem', color:'var(--text2)', fontWeight:400, opacity:0.8 }}>주차 자동 계산 기준</span>
                      </div>
                      <input type="date" value={editStartDate} onChange={e => { setEditStartDate(e.target.value); setStartDateChanged(e.target.value!==(project.start_date||'')); }} style={inputS} />
                      {editStartDate && !POST_DEV.includes(project.current_status) && (() => { const cw = getCurrentWeek(editStartDate); return cw != null ? (
                        <div style={{ marginTop:4, fontSize:'0.8rem', color:'var(--green)', opacity:0.9 }}>→ 오늘 기준 {cw}주차 진행 중</div>
                      ) : (
                        <div style={{ marginTop:4, fontSize:'0.8rem', color:'var(--text2)', opacity:0.7 }}>→ 아직 착수 전 날짜</div>
                      ); })()}
                    </div>
                    <div style={{ flex:1 }}>
                      <div style={{ ...labelS }}>{POST_DEV.includes(project.current_status) ? '개발완료일' : '마감일'}</div>
                      <input type="date" aria-label={POST_DEV.includes(project.current_status) ? '개발완료일' : '마감일'} value={editDeadline} onChange={e => { setEditDeadline(e.target.value); setDeadlineChanged(e.target.value!==(project.deadline||'')); }} style={inputS} />
                      {editDeadline && !POST_DEV.includes(project.current_status) && (() => {
                        const diff = daysBetweenYmd(kstDateStr(), editDeadline);   // 마감일 − 오늘(한국 달력일)
                        if (diff == null) return null;
                        if (diff < 0) return <div style={{ marginTop:4, fontSize:'0.8rem', color:'var(--red)', opacity:0.9 }}>→ {-diff}일 초과</div>;
                        if (diff === 0) return <div style={{ marginTop:4, fontSize:'0.8rem', color:'var(--yellow)', opacity:0.9 }}>→ 오늘 마감</div>;
                        return <div style={{ marginTop:4, fontSize:'0.8rem', color:'var(--text2)', opacity:0.7 }}>→ D-{diff}</div>;
                      })()}
                    </div>
                  </div>
                )}
                {FREE_MAINT_EDIT.includes(project.current_status) && (() => {
                  const manwon = parseBudgetNum(editBudget);
                  const fm = freeMaintInfo({ ...project, deadline: editDeadline || null, free_maint_until: editFreeUntil || null }, manwon, kstDateStr());
                  return (
                    <div>
                      <div style={{ ...labelS, display:'flex', alignItems:'center', gap:5 }}>
                        무상 유지보수 만료일
                        <span style={{ fontSize:'0.8rem', color:'var(--text2)', fontWeight:400, opacity:0.8 }}>비워 두면 회사 기준으로 자동 계산</span>
                      </div>
                      <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                        <input type="date" aria-label="무상 유지보수 만료일" value={editFreeUntil} onChange={e => { setEditFreeUntil(e.target.value); setFreeUntilChanged(e.target.value!==(project.free_maint_until||'')); }} style={{ ...inputS, flex:1 }} />
                        {editFreeUntil && (
                          <button type="button" onClick={() => { setEditFreeUntil(''); setFreeUntilChanged(!!project.free_maint_until); }}
                            style={{ flexShrink:0, padding:'0.45rem 0.7rem', borderRadius:6, border:'1px solid var(--border)', background:'transparent', color:'var(--text2)', fontSize:'0.8rem', cursor:'pointer', whiteSpace:'nowrap' }}>자동 계산으로</button>
                        )}
                      </div>
                      <div style={{ marginTop:4, fontSize:'0.8rem', color: fm.until ? 'var(--text2)' : 'var(--yellow)', lineHeight:1.5 }}>
                        {fm.until && <>→ {fm.until}{fm.left != null ? ` (${dLeftLabel(fm.left)})` : ''} · </>}{freeMaintWhy(fm, manwon)}
                      </div>
                      <div style={{ marginTop:2, fontSize:'0.75rem', color:'var(--text2)', opacity:0.75 }}>회사 기준: 개발완료일부터 180일, 계약금액(공급가) 1,000만 원 미만은 90일(2026-10-15 이후 계약). 그 전 계약은 금액과 상관없이 180일 — 계약서 기간이 다르면 직접 입력</div>
                    </div>
                  );
                })()}
                {project.current_status === 'maintenance_paid' && (() => {
                  const cur = paidMaintOf(project), plan = paidPlanOf(editPaid), rn = renewalDraft(cur);
                  return (
                    <div style={{ border:'1px solid var(--border)', borderRadius:10, padding:'0.8rem 0.9rem' }}>
                      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, marginBottom:10 }}>
                        <div>
                          <div style={{ ...labelS, marginBottom:2 }}>유상 유지보수 계약</div>
                          <div style={{ fontSize:'0.8rem', color: cur.missing.length ? 'var(--yellow)' : 'var(--text2)' }}>
                            {cur.missing.length ? `미입력: ${cur.missing.join('·')} — 아래에 입력하고 저장하세요` : `${cur.start} ~ ${cur.until} · ${feeLabel(cur.fee, cur.unit)} · ${paidBadge(cur.left)} ${dLeftLabel(cur.left)}`}
                          </div>
                        </div>
                        {rn && !paidChanged && (
                          <button type="button" onClick={() => setEditPaid({ start:rn.start, choice: PAID_TERM_PRESETS.includes(rn.months) ? String(rn.months) : 'other', other: PAID_TERM_PRESETS.includes(rn.months) ? '' : String(rn.months), fee:String(rn.fee ?? ''), unit:rn.unit })}
                            title={`${rn.start}부터 같은 기간·금액으로 새 계약 — 고친 뒤 저장`}
                            style={{ flexShrink:0, padding:'0.4rem 0.7rem', borderRadius:6, border:'1px solid var(--accent)', background:'transparent', color:'var(--accent)', fontSize:'0.8rem', cursor:'pointer', whiteSpace:'nowrap' }}>계약 갱신</button>
                        )}
                      </div>
                      <PaidMaintFields v={editPaid} set={setEditPaid} devManwon={parseBudgetNum(editBudget)} showErrors={paidChanged || cur.missing.length > 0} />
                      {paidChanged && plan.fields && <div style={{ marginTop:8, fontSize:'0.8rem', color:'var(--text)' }}>저장하면: {plan.summary}</div>}
                    </div>
                  );
                })()}
                <div>
                  <div style={labelS}>위시켓 공고 URL</div>
                  <input type="url" value={editUrl} placeholder="https://www.wishket.com/project/..." onChange={e => { setEditUrl(e.target.value); setUrlChanged(e.target.value!==(project.wishket_url||'')); }} style={inputS} />
                </div>
                <div>
                  <label style={{ display:'flex', alignItems:'center', gap:8, cursor:'pointer', fontSize:'0.85rem', color:'var(--text)' }}>
                    <input type="checkbox" checked={editDirect} onChange={e => { setEditDirect(e.target.checked); setDirectChanged(e.target.checked!==(project.direct_contract===true)); }} style={{ width:16, height:16, cursor:'pointer', accentColor:'var(--green)' }} />
                    직계약 <span style={{ fontSize:'0.78rem', color:'var(--text2)' }}>(위시켓 외 직접 계약 — URL은 유지하되 수수료 미적용)</span>
                  </label>
                  {/* 해제 + URL 없음은 저장 불가 — 저장돼도 !wishket_url 로 직거래 취급돼 체크박스만 꺼진 표시 불일치가 생긴다 (2026-10-01) */}
                  {!editDirect && !editUrl.trim() && (
                    <div style={{ fontSize:'0.75rem', color:'var(--red)', marginTop:6 }}>⚠ 위시켓 공고 URL 없이 직계약을 해제할 수 없습니다. 위시켓 건이면 URL을 입력하세요.</div>
                  )}
                </div>
                {POST_DEV.includes(project.current_status) && (
                  <div>
                    <div style={labelS}>납품 포트폴리오 제작</div>
                    <CapturePromptButton project={project} onAppendHistory={onAppendHistory} />
                    <PortfolioStartHelp />
                  </div>
                )}
                <div>
                  <div style={labelS}>메모</div>
                  <textarea value={editMemo} placeholder="자유롭게 메모..." onChange={e => { setEditMemo(e.target.value); setMemoChanged(e.target.value!==(project.memo||'')); }}
                    style={{ ...inputS, minHeight:56, resize:'vertical', fontFamily:'inherit', lineHeight:1.5 }} />
                </div>
                {/* 포트폴리오 링크 관리 */}
                <div>
                  <div style={{ ...labelS, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                    <span>포트폴리오 링크</span>
                    <span style={{ fontSize:'0.75rem', color:'var(--text2)', fontWeight:400 }}>{editLinks.length}개</span>
                  </div>
                  {editLinks.length > 0 && (
                    <div style={{ display:'flex', flexDirection:'column', gap:6, marginBottom:8 }}>
                      {editLinks.map((link, idx) => (
                        <div key={idx} style={{ display:'flex', alignItems:'center', gap:6, padding:'0.4rem 0.6rem', borderRadius:8, background:'var(--surface2)', border:'1px solid var(--border)' }}>
                          {editingLinkIdx === idx ? (
                            <>
                              <div style={{ flex:1, display:'flex', flexDirection:'column', gap:4 }}>
                                <input type="text" value={link.label} placeholder="라벨" onChange={e => {
                                  const next = [...editLinks]; next[idx] = { ...next[idx], label: e.target.value };
                                  setEditLinks(next); setLinksChanged(true);
                                }} style={{ ...inputS, fontSize:'0.8rem', padding:'0.3rem 0.5rem' }} />
                                <input type="url" value={link.url} placeholder="https://..." onChange={e => {
                                  const next = [...editLinks]; next[idx] = { ...next[idx], url: e.target.value };
                                  setEditLinks(next); setLinksChanged(true);
                                }} style={{ ...inputS, fontSize:'0.8rem', padding:'0.3rem 0.5rem' }} />
                              </div>
                              <button onClick={() => setEditingLinkIdx(-1)} style={btn.ghost({ color:'var(--green)', fontSize:'var(--text-md)', padding:'4px', flexShrink:0 })} title="완료">&#x2714;</button>
                            </>
                          ) : (
                            <>
                              <a href={safeHttpUrl(link.url) || undefined} title={safeHttpUrl(link.url) ? undefined : "잘못된 주소 형식 — 링크로 열 수 없습니다"} target="_blank" rel="noopener noreferrer" onClick={e => { e.stopPropagation(); markTeamOpen(e); }} onAuxClick={markTeamOpen}
                                style={{ flex:1, minWidth:0, textDecoration:'none', color:'var(--accent2)', fontSize:'0.8rem', fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}
                                title={link.url}
                              >{link.label || link.url}</a>
                              <button onClick={() => setEditingLinkIdx(idx)} style={btn.ghost({ fontSize:'0.75rem', padding:'2px 4px', flexShrink:0 })} title="수정">&#x270E;</button>
                              {(() => {
                                // 삭제 버튼은 행마다 하나만: 쇼케이스 배포 링크(이 프로젝트 slug와 일치) → 🗑(배포까지 삭제),
                                // 그 외(외부 링크 등) → ✕(링크만 삭제). 쇼케이스 링크를 ✕로 지우면 배포만 남는
                                // "잊혀진 공개 페이지"가 생기므로 쇼케이스 행에는 ✕를 노출하지 않는다.
                                const m = (link.url||'').match(SHOWCASE_LINK_RE);
                                if (!m || m[1].toLowerCase() !== project.slug.toLowerCase()) {
                                  return <button onClick={() => {
                                    const next = editLinks.filter((_, i) => i !== idx);
                                    setEditLinks(next); setLinksChanged(true); setEditingLinkIdx(-1);
                                  }} style={{ background:'none', border:'none', color:'var(--red)', cursor:'pointer', fontSize:'0.8rem', padding:'2px 4px', flexShrink:0 }} title="링크 삭제">&#x2715;</button>;
                                }
                                const sub = m[2].toLowerCase();
                                const doDeployDelete = async () => {
                                  setDeployBusy(true); setDeployErr('');
                                  try {
                                    const { data:fnData, error:fnErr } = await supabase.functions.invoke('delete-portfolios', { body:{ slug: project.slug, path: sub } });
                                    if (fnErr) throw new Error(await edgeErrorMessage(fnErr));
                                    if (!fnData?.deleted) throw new Error(fnData?.reason || '배포 파일 삭제 실패');
                                    // 배포 삭제 성공 → 링크 제거 + count 감소를 즉시 저장 (대기 중이던 다른 링크 편집도 함께 저장됨)
                                    const next = editLinks.filter((_, i) => i !== idx);
                                    setEditLinks(next); setEditingLinkIdx(-1); setLinksChanged(false);
                                    onFieldSave(project, { portfolio_links: next, portfolio_count: Math.max(0, (project.portfolio_count||0) - 1) });
                                  } catch(err) { setDeployErr(String(err?.message||err)); }
                                  finally { setDeployBusy(false); }
                                };
                                return <button disabled={deployBusy} onClick={() => {
                                  const msg = `"${link.label||sub}"의 깃헙 페이지 배포 파일이 삭제됩니다.\n(${project.slug}/${sub} — Pages 빌드 후 404)\n링크도 제거되어 즉시 저장됩니다.\n\n계속할까요?`;
                                  if (onRequestConfirm) onRequestConfirm({ title:'배포까지 삭제', message: msg, confirmLabel:'배포 삭제', onConfirm: doDeployDelete });
                                  else if (window.confirm(msg)) doDeployDelete();
                                }} style={{ background:'none', border:'none', color:'var(--red)', cursor:deployBusy?'wait':'pointer', fontSize:'0.8rem', padding:'2px 4px', flexShrink:0, opacity:deployBusy?0.5:1 }} title="배포까지 삭제 (깃헙 페이지 제거 + 링크 저장)">&#x1F5D1;</button>;
                              })()}
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {deployErr && (
                    <div style={{ fontSize:'0.75rem', color:'var(--red)', marginBottom:8 }}>⚠ 배포 삭제 실패: {deployErr}</div>
                  )}
                  <div style={{ display:'flex', gap:6 }}>
                    <input type="text" value={newLinkLabel} placeholder="라벨 (예: P1 데모)" onChange={e => setNewLinkLabel(e.target.value)}
                      style={{ ...inputS, flex:'0 0 35%', fontSize:'0.8rem', padding:'0.4rem 0.6rem' }} />
                    <input type="url" value={newLinkUrl} placeholder="https://..." onChange={e => { setNewLinkUrl(e.target.value); setLinkErr(''); }}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && newLinkUrl.trim()) addLink();
                      }}
                      style={{ ...inputS, flex:1, fontSize:'0.8rem', padding:'0.4rem 0.6rem' }} />
                    <button onClick={addLink} disabled={!newLinkUrl.trim()} style={{
                      padding:'0.4rem 0.7rem', borderRadius:8, border:'1px solid var(--accent)',
                      background: newLinkUrl.trim() ? 'var(--accent)' : 'var(--surface2)',
                      color: newLinkUrl.trim() ? '#fff' : 'var(--text2)',
                      cursor: newLinkUrl.trim() ? 'pointer' : 'default',
                      fontSize:'0.8rem', fontWeight:600, flexShrink:0,
                    }}>+</button>
                  </div>
                  {linkErr && <div style={{ fontSize:'0.75rem', color:'var(--red)', marginTop:6 }}>⚠ {linkErr}</div>}
                </div>
              </div>
              {(infoChanged||dateChanged||startDateChanged||deadlineChanged||freeUntilChanged||paidChanged||urlChanged||memoChanged||linksChanged||directChanged) && (
                <button onClick={() => {
                  const fields = {};
                  if (infoChanged) { fields.title=editTitle; fields.budget=editBudget; fields.timeline=editTimeline; }
                  if (dateChanged) fields.created_at = editDate ? kstToIso(editDate, kstParts(project.created_at)?.time || '12:00') : project.created_at;
                  if (startDateChanged) fields.start_date = editStartDate || null;
                  if (deadlineChanged) fields.deadline = editDeadline || null;
                  if (freeUntilChanged) fields.free_maint_until = editFreeUntil || null;
                  let paidNote = null;
                  if (paidChanged) {
                    const pp = paidPlanOf(editPaid); if (!pp.fields) return;   // 필수 값 — 버튼도 막혀 있다
                    Object.assign(fields, pp.fields);
                    const prevU = paidMaintOf(project).until, renewed = prevU && pp.fields.paid_maint_start > prevU;
                    paidNote = `${renewed ? '유지보수 계약 갱신' : '유지보수 계약 변경'} — ${pp.summary}`;
                    setPaidChanged(false);
                  }
                  if (urlChanged)  fields.wishket_url = editUrl;
                  if (memoChanged) fields.memo = editMemo;
                  if (directChanged) fields.direct_contract = editDirect;
                  if (linksChanged) fields.portfolio_links = editLinks;
                  // 이력은 칸 저장이 끝난 뒤에 남긴다 — 동시에 보내면 이력 RPC 가 돌려준 옛 행이 방금 저장한 계약 칸을 화면에서 덮는다
                  Promise.resolve(onFieldSave(project, fields)).then(() => { if (paidNote) onAppendHistory?.({ ...project, ...fields }, [{ status: project.current_status, note: paidNote }]); });
                  setInfoChanged(false); setDateChanged(false); setStartDateChanged(false); setDeadlineChanged(false); setFreeUntilChanged(false); setUrlChanged(false); setMemoChanged(false); setLinksChanged(false); setDirectChanged(false);
                }} disabled={saving || (!editDirect && !editUrl.trim()) || (paidChanged && !paidPlanOf(editPaid).fields)} style={{ ...saveBtnS(true), width:'100%', marginTop:10, ...((!editDirect && !editUrl.trim()) ? { opacity:0.5, cursor:'not-allowed' } : {}) }}>
                  {saving ? '저장 중...' : '저장'}
                </button>
              )}
              {/* 매니저 지정 */}
              {hasTeam && (
                <div style={{ marginTop:'1.25rem', borderTop:'1px solid var(--border)', paddingTop:'1.25rem' }}>
                  <div style={{ fontSize:'0.85rem', fontWeight:600, marginBottom:10 }}>프로젝트 매니저</div>
                  <AssignPicker
                    label="Manager (프로젝트 총괄)"
                    members={teamMembers||[]}
                    value={assignManager}
                    onChange={id => { setAssignManager(id); setAssignChanged(id!==(project.assigned_manager||null) || assignMain!==(project.assigned_main||null) || assignSub!==(project.assigned_sub||null)); }}
                    exclude={null}
                  />
                  {assignChanged && assignManager !== (project.assigned_manager||null) && (
                    <button onClick={() => {
                      const mgrName = (teamMembers||[]).find(m => m.id===assignManager)?.name;
                      const noteStr = mgrName ? `매니저 배정 — ${mgrName}` : '매니저 해제';
                      onAppendHistory(project, [{ status:project.current_status, note:noteStr }], { assigned_manager:assignManager||null });
                      setAssignChanged(false);
                    }} disabled={saving} style={{ ...saveBtnS(true), width:'100%', marginTop:10, background:'var(--accent)' }}>
                      {saving?'저장 중...':'매니저 저장'}
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {/* 미팅 탭 */}
          {tab === 'meeting' && (() => {
            const st = project.current_status;
            const meetingHistory = groupMeetingHistory(project.history);
            const currentMeeting = project.meeting_at ? { meeting_at:project.meeting_at, meeting_type:project.meeting_type } : null;
            const nowMs = Date.now();
            const selMs = editMeeting ? new Date(editMeeting).getTime() : null;
            const isFuture = selMs != null && selMs > nowMs;
            const isPast   = selMs != null && selMs <= nowMs;
            const timeWarns = editMeeting ? meetingTimeWarnings(editMeeting) : [];
            // 미래 일시 등록 시 '미팅 예정'으로 전환되는 상태: 지원(applied) / 미팅 완료(meeting_done)
            const willTransition = isFuture && (st === 'applied' || st === 'meeting_done');
            const missing = [];
            if (!editMeeting) missing.push('일시');
            if (!editMeetingType) missing.push('종류');
            if (editMeetingType === 'inperson' && editMeetingOut == null) missing.push('장소 구분(우리 사무실·외부)');
            const startHm = editMeeting ? kstParts(editMeeting)?.time : '';
            if (editMeetingEnd && startHm && editMeetingEnd <= startHm) missing.push('시작보다 늦은 끝나는 시간');
            const canSave = meetingChanged && missing.length === 0 && !saving;
            const formTitle = isAddMode ? '추가 미팅 등록' : currentMeeting ? '미팅 수정' : '미팅 등록';
            const bannerS = (kind) => ({
              padding:'0.5rem 0.7rem', borderRadius:8, marginBottom:'0.75rem', fontSize:'0.8rem', lineHeight:1.5,
              background:`var(--surface-${kind}-soft)`, border:`1px solid var(--surface-${kind}-mid)`,
              color: kind==='success'?'var(--green)':kind==='warning'?'var(--yellow)':kind==='danger'?'var(--red)':'var(--text2)',
            });
            const saveMeeting = async () => {
              // 저장 규칙은 src/meeting.mjs — 캘린더 '수주 미팅'과 같은 계산 (2026-11-23)
              const endIso = editMeetingEnd ? kstToIso(kstParts(editMeeting).date, editMeetingEnd) : null;
              const { entries, fields } = planMeetingSave(project, { iso:editMeeting, type:editMeetingType, memo:editMeetingMemo, place:editMeetingPlace, endIso, autoOut:editMeetingOut });
              // 근무지 영향(src/meetloc.mjs): 처음 누르면 묻고, 같은 내용으로 한 번 더 누르면 고른 대로 함께 저장
              setLocBusy(true);
              const plan = meetingLoc ? await meetingLoc.plan(project, { k: kstParts(editMeeting).date, type: editMeetingType, autoOut: editMeetingType==='inperson' ? editMeetingOut : null, place: editMeetingPlace }) : null;
              setLocBusy(false);
              const sig = plan ? JSON.stringify(plan) : '';
              if (plan && (plan.change || plan.revert) && !(locAsk?.mode === 'save' && locAsk.sig === sig)) { setLocAsk({ mode:'save', plan, sig, choice:{ change:true, revert:true } }); return; }
              const choice = locAsk?.choice || {};
              // 저장 요청과 같은 순간에 '편집 중'을 끈다 — 기다린 뒤 끄면 저장 결과로 바뀐 프로젝트를 남의 변경으로 보고 경고가 뜬다
              setLocAsk(null); setMeetingChanged(false);
              const row = await onAppendHistory(project, entries, fields);
              if (row && plan) await meetingLoc.apply(plan, choice, project);
            };
            const deleteMeeting = async () => {
              // '미팅 예정'에서 일정만 지우면 일정 없는 예정 상태에 갇힘 → 지원 완료로 함께 되돌림 (이력에 명시)
              const { entries, fields, revert } = planMeetingDelete(project);
              const plan = meetingLoc ? await meetingLoc.plan(project, null) : null;
              const ask = plan?.revert ? { mode:'delete', plan, sig:JSON.stringify(plan), choice:{ revert:true } } : null;
              const go = async (choice) => {
                const row = await onAppendHistory(project, entries, fields);
                if (row && plan?.revert && choice?.revert) await meetingLoc.apply(plan, { revert:true }, project);
                setLocAsk(null);
                setEditMeeting(''); setEditMeetingType(''); setEditMeetingMemo(''); setEditMeetingPlace(''); setEditMeetingEnd(''); setEditMeetingOut(null); setMeetingChanged(false);
              };
              if (ask) { setLocAsk({ ...ask, go }); return; }   // 근무지 되돌리기를 같은 화면에서 고른 뒤 삭제
              const msg = `${formatMeetingAt(currentMeeting.meeting_at)} 일정을 삭제합니다.\n이력은 남고, 프로젝트의 미팅 일시만 비워집니다.` + (revert ? `\n\n일정이 없는 '미팅 예정'은 유지할 수 없어 상태가 '지원 완료'로 돌아갑니다. 새 일정을 잡으면 다시 '미팅 예정'으로 전환됩니다.` : '');
              if (onRequestConfirm) onRequestConfirm({ title: revert ? '미팅 일정 삭제 + 지원 완료로 되돌리기' : '미팅 일정 삭제', message: msg, confirmLabel:'삭제', destructive:true, onConfirm:() => go({}) });
              else go({});
            };
            // 근무지 질문 패널 — 캘린더 저장 창과 같은 문구
            const segS = (sel) => ({ flex:1, padding:'0.45rem', borderRadius:8, border:`1px solid ${sel?'var(--accent)':'var(--border)'}`, background: sel?'var(--surface-info-soft)':'var(--surface2)', color: sel?'var(--text)':'var(--text2)', fontWeight: sel?600:400, cursor:'pointer' });
            const setChoice = (k, v) => setLocAsk(a => a ? { ...a, choice:{ ...a.choice, [k]:v } } : a);
            const locPanel = locAsk && (
              <div role="group" aria-label="근무지도 함께 바꿀까요" style={{ ...bannerS('info'), display:'flex', flexDirection:'column', gap:8, color:'var(--text)' }}>
                <div style={{ fontWeight:600 }}>{locAsk.mode === 'delete' ? '미팅을 지우면서 근무지도 되돌릴까요?' : '근무지도 함께 바꿀까요?'}</div>
                {locAsk.plan.change && (<div>
                  <div style={{ marginBottom:4 }}>{changeText(locAsk.plan.change, project.title)}</div>
                  <div style={{ display:'flex', gap:6 }}>
                    <button onClick={() => setChoice('change', true)} style={segS(locAsk.choice.change)}>팀 근무지 {OFFICE_LABEL[locAsk.plan.change.to]}(으)로</button>
                    <button onClick={() => setChoice('change', false)} style={segS(!locAsk.choice.change)}>그대로</button>
                  </div></div>)}
                {locAsk.plan.revert && (<div>
                  <div style={{ marginBottom:4 }}>{fmtDay(locAsk.plan.revert.k)} 팀 근무지가 {OFFICE_LABEL[locAsk.plan.revert.from] || locAsk.plan.revert.from}(으)로 바뀌어 있어요. 미팅이 빠졌으니 평소({OFFICE_LABEL[locAsk.plan.revert.usual] || locAsk.plan.revert.usual})로 되돌릴까요?</div>
                  <div style={{ display:'flex', gap:6 }}>
                    <button onClick={() => setChoice('revert', true)} style={segS(locAsk.choice.revert)}>평소대로 {OFFICE_LABEL[locAsk.plan.revert.usual] || locAsk.plan.revert.usual}</button>
                    <button onClick={() => setChoice('revert', false)} style={segS(!locAsk.choice.revert)}>그대로 두기</button>
                  </div></div>)}
                <div style={{ fontSize:'0.75rem', color:'var(--text2)' }}>고른 근무지 변경은 미팅과 함께 저장되고, 담당자 알림도 한 번에 갑니다.</div>
                {locAsk.mode === 'delete' && (
                  <div style={{ display:'flex', gap:6 }}>
                    <button onClick={() => locAsk.go(locAsk.choice)} disabled={saving} style={{ ...saveBtnS(true), flex:1, margin:0, background:'var(--red)' }}>{st === 'interview' ? '미팅 일정 삭제 (지원 완료로 돌아감)' : '미팅 일정 삭제'}</button>
                    <button onClick={() => setLocAsk(null)} style={{ ...btn.secondary({ margin:0 }) }}>취소</button>
                  </div>)}
              </div>
            );
            return (
              <>
                {currentMeeting && (() => {
                  const ms = getMeetingStatus(currentMeeting.meeting_at, st);
                  const mt = MEETING_TYPES.find(t => t.key===currentMeeting.meeting_type);
                  const mStr = formatMeetingAt(currentMeeting.meeting_at);
                  const isDone = ms === 'done';
                  const urg = !isDone ? getMeetingUrgency(currentMeeting.meeting_at) : null;
                  return (
                    <div style={{ padding:'0.7rem 0.9rem', borderRadius:8, background:isDone?'var(--surface-info-soft)':'var(--surface-warning-soft)', border:`1px solid ${isDone?'var(--surface-info-mid)':'var(--surface-warning-mid)'}`, marginBottom:'1rem' }}>
                      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8 }}>
                        <div>
                          <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginBottom:2 }}>{isDone?'최근 미팅':'다음 미팅'}</div>
                          <div style={{ fontSize:'0.9rem', fontWeight:600, color:isDone?'var(--blue)':'var(--yellow)' }}>
                            {mt&&mt.emoji+' '}{mStr}{project.meeting_end_at && kstParts(project.meeting_end_at) ? `–${kstParts(project.meeting_end_at).time}` : ''}
                            {urg && <span style={{ marginLeft:8, padding:'0.1rem 0.4rem', borderRadius:4, fontSize:'0.75rem', background:'var(--surface-warning-mid)' }}>{urg==='today'?'오늘':'내일'}</span>}
                          </div>
                          {(project.meeting_place || meetingIsOut(project)) && <div style={{ fontSize:'0.78rem', color:'var(--text2)', marginTop:2 }}>{[project.meeting_place, project.meeting_type==='inperson' ? (meetingIsOut(project) ? '외부 · 담당자 외근' : '우리 사무실') : null].filter(Boolean).join(' · ')}</div>}
                        </div>
                        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                          <span style={{ padding:'0.15rem 0.45rem', borderRadius:5, fontSize:'0.8rem', fontWeight:600, background:isDone?'var(--surface-info-mid)':'var(--surface-warning-mid)', color:isDone?'var(--blue)':'var(--yellow)' }}>{isDone?'완료':'예정'}</span>
                          {!isDone && st !== 'meeting_done' && (
                            <button onClick={deleteMeeting} disabled={saving} title="미팅 일정 삭제"
                              style={{ padding:'0.15rem 0.45rem', borderRadius:5, fontSize:'0.75rem', border:'1px solid var(--border)', background:'transparent', color:'var(--text2)', cursor:'pointer' }}>일정 삭제</button>
                          )}
                        </div>
                      </div>
                      {isAddMode && (
                        <div style={{ marginTop:8 }}>
                          <div style={{ fontSize:'0.75rem', color:'var(--text2)', marginBottom:4 }}>미팅 결과 메모</div>
                          <textarea value={resultMemo} placeholder="논의 내용, 고객 반응, 다음 액션…"
                            onChange={e => { setResultMemo(e.target.value); setResultMemoChanged(true); }}
                            style={{ ...inputS, minHeight:56, resize:'vertical', fontFamily:'inherit', lineHeight:1.5 }} />
                          {resultMemoChanged && (
                            <button disabled={saving} style={{ ...saveBtnS(true), marginTop:6 }}
                              onClick={() => {
                                onAppendHistory(project, [{ status:st, note:'미팅 결과 메모 수정', meeting_at:currentMeeting.meeting_at, meeting_type:currentMeeting.meeting_type||null, meeting_memo:resultMemo.trim()||null }], {});
                                setResultMemoChanged(false);
                              }}>{saving?'저장 중...':'결과 메모 저장'}</button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {st === 'interview' && !currentMeeting && (
                  <div style={bannerS('danger')}>⚠️ '미팅 예정' 상태인데 등록된 일정이 없습니다. 일시를 등록하거나 상태 탭에서 상태를 되돌리세요.</div>
                )}

                {meetingHistory.length > 0 && (
                  <div style={{ marginBottom:'1rem' }}>
                    <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginBottom:6, fontWeight:600 }}>미팅 이력 ({meetingHistory.length})</div>
                    <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
                      {meetingHistory.map((h,i) => {
                        const mt = MEETING_TYPES.find(t => t.key===h.meeting_type);
                        const isCur = currentMeeting && sameInstant(h.meeting_at, currentMeeting.meeting_at);
                        // 지금 미팅은 프로젝트 칸이 기준, 지난 미팅은 이력에 남은 값 (예전 이력에는 없을 수 있음)
                        const place = isCur ? project.meeting_place : h.meeting_place, endT = kstParts(isCur ? project.meeting_end_at : h.meeting_end_at)?.time;
                        return (
                          <div key={i} style={{ padding:'0.45rem 0.6rem', borderRadius:6, background:'var(--surface2)', fontSize:'0.8rem', border:isCur?'1px solid var(--border)':'1px solid transparent' }}>
                            {/* 날짜·방식·장소는 줄이지 않고, 남는 폭은 이력 메모가 쓴다(길면 …) — 2026-11-24 장소 추가 뒤 날짜가 세로로 접히던 것 */}
                            <div style={{ display:'flex', alignItems:'center', gap:8, minWidth:0 }}>
                              <span style={{ flexShrink:0 }}>{mt?mt.emoji:'📅'}</span>
                              <span style={{ color:'var(--text2)', flexShrink:0, whiteSpace:'nowrap' }}>{formatMeetingAt(h.meeting_at)}{endT ? `–${endT}` : ''}</span>
                              {mt && <span style={{ color:'var(--text2)', opacity:0.7, flexShrink:0, whiteSpace:'nowrap' }}>{mt.label}</span>}
                              {place && <span style={{ color:'var(--text2)', opacity:0.85, flexShrink:1, minWidth:40, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:160 }} title={place}>· {place}</span>}
                              {h.note && <span title={h.note} style={{ color:'var(--text2)', opacity:0.6, fontSize:'0.8rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', flex:'1 1 0', minWidth:0 }}>— {h.note}</span>}
                            </div>
                            {h.meeting_memo && <div style={{ marginTop:4, fontSize:'0.8rem', color:'var(--text2)', lineHeight:1.5, paddingLeft:22, whiteSpace:'pre-wrap' }}>{h.meeting_memo}</div>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div style={{ fontSize:'0.85rem', fontWeight:600, marginBottom:8 }}>{formTitle}</div>

                {locAsk?.mode === 'delete' && locPanel}
                {/* 상태별 안내 — 저장하면 무슨 일이 생기는지 미리 알린다 */}
                {editMeeting ? (
                  isFuture ? (
                    willTransition
                      ? <div style={bannerS('success')}>✅ 미래 일정 — 저장 시 '미팅 예정' 상태로 자동 전환됩니다</div>
                      : null
                  ) : st === 'interview' ? (
                    <div style={bannerS('warning')}>⏱ 이미 지난 시각입니다. 저장하면 잠시 후 '미팅 완료'로 자동 전환됩니다. 앞으로 잡힌 미팅이면 일시를 다시 확인하세요.</div>
                  ) : (
                    <div style={bannerS('neutral')}>ℹ️ 과거 일정 — 상태 전환 없이 미팅 기록만 저장됩니다</div>
                  )
                ) : (
                  (st === 'applied' || st === 'meeting_done')
                    ? <div style={bannerS('warning')}>💡 미래 일정을 등록·저장하면 자동으로 '미팅 예정'으로 전환됩니다</div>
                    : null
                )}
                {timeWarns.length > 0 && (
                  <div style={bannerS('warning')}>{timeWarns.map(w => `⚠️ ${w}`).join(' · ')}</div>
                )}

                <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                  <div>
                    <div style={labelS}>미팅 일시 <span style={{ color:'var(--red)' }}>*</span></div>
                    <MeetingDateTimePicker value={editMeeting} inputStyle={inputS} disabled={saving}
                      onChange={iso => { setEditMeeting(iso || ''); setMeetingChanged(true); }} />
                  </div>
                  <div>
                    <div style={labelS}>미팅 종류 <span style={{ color:'var(--red)' }}>*</span></div>
                    <div style={{ display:'flex', gap:6 }} role="radiogroup" aria-label="미팅 종류">
                      {MEETING_TYPES.map(mt => {
                        const sel = editMeetingType===mt.key;
                        return (<button key={mt.key} role="radio" aria-checked={sel} onClick={() => { setEditMeetingType(sel ? '' : mt.key); setMeetingChanged(true); }} title={sel ? '다시 클릭하면 선택 해제' : undefined} style={{ flex:1, padding:'0.5rem', borderRadius:8, fontSize:'0.85rem', cursor:'pointer', border:sel?'2px solid var(--yellow)':'2px solid transparent', transition:'all 0.15s', background:sel?'color-mix(in srgb, var(--yellow) 19%, transparent)':'var(--surface2)', color:sel?'var(--yellow)':'var(--text2)', fontWeight:sel?600:400 }}>{mt.emoji} {mt.label}</button>);
                      })}
                    </div>
                  </div>
                  <div>
                    <div style={labelS}>끝나는 시간 <span style={{ color:'var(--text2)', fontWeight:400 }}>(선택)</span></div>
                    <div style={{ display:'flex', gap:6, alignItems:'center' }}>
                      <input type="time" step={600} value={editMeetingEnd} disabled={saving || !editMeeting} aria-label="끝나는 시간"
                        onChange={e => { setEditMeetingEnd(e.target.value); setMeetingChanged(true); }} style={{ ...inputS, maxWidth:160 }} />
                      {editMeetingEnd && <button type="button" onClick={() => { setEditMeetingEnd(''); setMeetingChanged(true); }} style={{ ...btn.secondary({ padding:'0.35rem 0.6rem', margin:0 }) }}>지우기</button>}
                    </div>
                  </div>
                  {editMeetingType === 'inperson' && (
                    <div>
                      <div style={labelS}>어디서 <span style={{ color:'var(--red)' }}>*</span></div>
                      <div style={{ display:'flex', gap:6 }} role="radiogroup" aria-label="대면 미팅 장소 구분">
                        {[[false,'우리 사무실'],[true,'외부']].map(([v,l]) => {
                          const sel = editMeetingOut === v;
                          return (<button key={l} role="radio" aria-checked={sel} onClick={() => { setEditMeetingOut(v); setMeetingChanged(true); }}
                            style={{ flex:1, padding:'0.5rem', borderRadius:8, border:`1px solid ${sel?'var(--accent)':'var(--border)'}`, background: sel?'var(--surface-info-soft)':'var(--surface2)', color: sel?'var(--text)':'var(--text2)', fontWeight: sel?600:400, cursor:'pointer' }}>{l}</button>);
                        })}
                      </div>
                      <div style={{ fontSize:'0.75rem', color:'var(--text2)', marginTop:4 }}>외부면 담당자가 시작 시각부터 외근으로 캘린더에 보입니다.</div>
                    </div>
                  )}
                  <div>
                    <div style={labelS}>{editMeetingType === 'video' ? '화상 링크' : '장소'} <span style={{ color:'var(--text2)', fontWeight:400 }}>(선택)</span></div>
                    <input value={editMeetingPlace} disabled={saving} placeholder={editMeetingType === 'video' ? '예: Zoom·Meet 링크' : editMeetingType === 'phone' ? '예: 고객 담당자 연락처 메모' : '예: 고객사 본사, 시청역 회의실'}
                      onChange={e => { setEditMeetingPlace(e.target.value); setMeetingChanged(true); }} style={inputS} />
                  </div>
                  <div>
                    <div style={labelS}>미팅 메모</div>
                    <textarea value={editMeetingMemo} placeholder={isAddMode ? '다음 미팅 안건, 준비 사항…' : '논의 내용, 다음 액션 등...'}
                      onChange={e => { setEditMeetingMemo(e.target.value); setMeetingChanged(true); }}
                      style={{ ...inputS, minHeight:72, resize:'vertical', fontFamily:'inherit', lineHeight:1.5 }} />
                  </div>
                </div>
                {locAsk?.mode === 'save' && locPanel}
                {meetingChanged && (
                  <>
                    {missing.length > 0 && (
                      <div style={{ marginTop:8, fontSize:'0.8rem', color:'var(--red)' }}>미팅 {missing.join('·')}을(를) 입력해야 저장할 수 있습니다</div>
                    )}
                    <button onClick={saveMeeting} disabled={!canSave} style={{ ...saveBtnS(canSave), width:'100%', marginTop:missing.length?6:12, cursor:canSave?'pointer':'not-allowed' }}>
                      {saving||locBusy?'저장 중...':locAsk?.mode==='save'?'확인하고 저장':willTransition?'📅 미팅 등록 + 미팅 예정 전환':isAddMode?'지난 미팅 기록 저장':currentMeeting?'미팅 변경 저장':'미팅 저장'}
                    </button>
                  </>
                )}

                {/* 담당자 지정 */}
                <div style={{ marginTop:'1.25rem', borderTop:'1px solid var(--border)', paddingTop:'1.25rem' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
                    <div style={{ fontSize:'0.85rem', fontWeight:600 }}>담당자 지정</div>
                    {!hasTeam && (
                      <span style={{ fontSize:'0.8rem', color:'var(--text2)' }}>팀원 관리에서 팀원을 먼저 추가하세요</span>
                    )}
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                    <AssignPicker
                      label="주 담당자 (Main)"
                      members={teamMembers||[]}
                      value={assignMain}
                      onChange={id => { setAssignMain(id); setAssignChanged(id!==(project.assigned_main||null) || assignSub!==(project.assigned_sub||null) || assignManager!==(project.assigned_manager||null)); }}
                      exclude={assignSub}
                    />
                    <AssignPicker
                      label="보조 담당자 (Sub)"
                      members={teamMembers||[]}
                      value={assignSub}
                      onChange={id => { setAssignSub(id); setAssignChanged(assignMain!==(project.assigned_main||null) || id!==(project.assigned_sub||null) || assignManager!==(project.assigned_manager||null)); }}
                      exclude={assignMain}
                    />
                  </div>
                  {assignChanged && (assignMain!==(project.assigned_main||null) || assignSub!==(project.assigned_sub||null)) && (
                    <button onClick={() => {
                      const mName = (teamMembers||[]).find(m => m.id===assignMain)?.name;
                      const sName = (teamMembers||[]).find(m => m.id===assignSub)?.name;
                      const parts = [];
                      if (mName) parts.push(`주담당: ${mName}`);
                      if (sName) parts.push(`보조: ${sName}`);
                      const noteStr = parts.length ? `미팅 담당 배정 — ${parts.join(', ')}` : '미팅 담당자 해제';
                      onAppendHistory(project, [{ status:project.current_status, note:noteStr }], { assigned_main:assignMain||null, assigned_sub:assignSub||null });
                      setAssignChanged(false);
                    }} disabled={saving} style={{ ...saveBtnS(true), width:'100%', marginTop:10, background:'var(--accent)' }}>
                      {saving?'저장 중...':'담당자 저장'}
                    </button>
                  )}
                </div>

                {st === 'interview' && (
                  <div style={{ marginTop:'1.5rem', borderTop:'1px solid var(--border)', paddingTop:'1rem' }}>
                    <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginBottom:8 }}>빠른 상태 변경</div>
                    <div style={{ display:'flex', gap:8 }}>
                      <button disabled={saving} style={{ flex:1, padding:'0.5rem', borderRadius:8, border:'none', fontSize:'0.85rem', fontWeight:600, cursor:'pointer', background:'var(--surface-info-mid)', color:'var(--blue)' }}
                        onClick={() => {
                          const go = () => onSave(project,'meeting_done','미팅 완료');
                          const fut = currentMeeting && new Date(currentMeeting.meeting_at) > new Date();
                          if (fut && onRequestConfirm) onRequestConfirm({
                            title:'미팅 완료 처리',
                            message:`예정 시각(${formatMeetingAt(currentMeeting.meeting_at)})이 아직 지나지 않았습니다.\n완료 처리하면 미팅 시각이 지금으로 기록됩니다. 계속할까요?`,
                            confirmLabel:'완료 처리', onConfirm:go,
                          });
                          else go();
                        }}>🤝 미팅 완료로 변경</button>
                    </div>
                  </div>
                )}
              </>
            );
          })()}

          {/* 작업 탭 - 요약 + 전체 화면 링크 */}
          {tab === 'tasks' && (() => {
            const list = [...(milestones||[])].sort((a,b)=>(a.order_idx||0)-(b.order_idx||0));
            const doneCount = list.filter(m => m.status==='done').length;
            const pct = list.length ? Math.round((doneCount/list.length)*100) : 0;
            const hasBlocked = list.some(m => m.blocked);
            const current = list.find(m => m.status==='in_progress') || list.find(m => m.status!=='done');
            const openFull = openProjectViewGuarded;
            if (milestonesSetupNeeded) {
              return (
                <div>
                  <div style={{ padding:'0.7rem 0.9rem', borderRadius:8, background:'var(--surface-warning-soft)', border:'1px solid var(--surface-warning-mid)', marginBottom:'0.75rem' }}>
                    <div style={{ fontSize:'0.85rem', fontWeight:600, color:'var(--yellow)', marginBottom:4 }}>⚠️ DB 설정 필요</div>
                    <div style={{ fontSize:'0.8rem', color:'var(--text2)', lineHeight:1.5 }}>전체 화면에서 설정 SQL을 복사할 수 있습니다.</div>
                  </div>
                  <button onClick={openFull} style={{ width:'100%', padding:'0.75rem', borderRadius:10, border:'none', background:'var(--accent)', color:'#fff', cursor:'pointer', fontSize:'0.9rem', fontWeight:600 }}>🎯 전체 화면에서 열기</button>
                </div>
              );
            }
            return (
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {list.length > 0 ? (
                  <>
                    <div style={{ padding:'0.9rem 1rem', borderRadius:10, background:'var(--surface2)', border:'1px solid var(--border)' }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
                        <div style={{ fontSize:'0.85rem', fontWeight:600 }}>진행률 {doneCount}/{list.length}</div>
                        <div style={{ fontSize:'0.95rem', fontWeight:700, color:hasBlocked?'var(--red)':'var(--green)' }}>{pct}%</div>
                      </div>
                      <div style={{ height:6, background:'var(--bg)', borderRadius:3, overflow:'hidden' }}>
                        <div style={{ width:pct+'%', height:'100%', background:hasBlocked?'var(--red)':'var(--green)', transition:'width 0.3s' }} />
                      </div>
                      {current && (
                        <div style={{ marginTop:10, fontSize:'0.8rem', color:'var(--text2)' }}>
                          현재 작업: <b style={{ color: hasBlocked&&current.blocked?'var(--red)':MILESTONE_STAGES[current.status]?.color }}>
                            {current.blocked?'🔴 ':''}{current.phase_label}
                          </b>
                        </div>
                      )}
                      {hasBlocked && <div style={{ marginTop:6, fontSize:'0.8rem', color:'var(--red)' }}>🔴 블로킹된 작업이 있습니다</div>}
                      {/* Weekly progress in summary */}
                      {(() => {
                        const hasPlan = Array.isArray(project?.weekly_plan) && project.weekly_plan.length > 0;
                        const hasWeeks = hasPlan || list.some(m => m.week_number != null);
                        if (!hasWeeks) return null;
                        return (
                          <div style={{ marginTop:8, paddingTop:6, borderTop:'1px solid var(--border)' }}>
                            <div style={{ fontSize:'0.8rem', color:'var(--text2)', fontWeight:600, marginBottom:4 }}>주차별 (Epic)</div>
                            <WeeklyProgressBars weeklyPlan={project?.weekly_plan} milestones={list} startDate={project?.start_date} />
                          </div>
                        );
                      })()}
                      {/* 백필 버튼 */}
                      {(() => {
                        if (!onBackfillAssignees || !teamMembers) return null;
                        const isActive = (id) => !!id && !!teamMembers.find(tm => tm.id === id && tm.is_active);
                        const needsFill = list.filter(m => !isActive(m.assignee)).length;
                        const hasDefault = isActive(project?.assigned_main) || isActive(project?.assigned_sub);
                        if (needsFill === 0 || !hasDefault) return null;
                        return (
                          <button
                            onClick={() => {
                              if (onRequestConfirm) {
                                onRequestConfirm({
                                  title: '담당자 일괄 배정',
                                  message: `미지정·유효하지 않은 티켓 ${needsFill}개를 프로젝트 담당자로 배정합니다.\n\n계속할까요?`,
                                  confirmLabel: '배정',
                                  onConfirm: () => onBackfillAssignees(project.slug),
                                });
                              } else {
                                onBackfillAssignees(project.slug);
                              }
                            }}
                            style={{ marginTop:8, width:'100%', padding:'0.4rem', borderRadius:6, border:'1px solid color-mix(in srgb, var(--accent2) 27%, transparent)', background:'color-mix(in srgb, var(--accent2) 7%, transparent)', color:'var(--accent2)', cursor:'pointer', fontSize:'0.8rem', fontWeight:600 }}>
                            👤 담당자 백필 ({needsFill})
                          </button>
                        );
                      })()}
                    </div>
                  </>
                ) : (
                  <div style={{ padding:'1.25rem', borderRadius:10, background:'var(--surface2)', border:'1px solid var(--border)', textAlign:'center', color:'var(--text2)' }}>
                    <div style={{ fontSize:'1.8rem', marginBottom:6 }}>📋</div>
                    <div style={{ fontSize:'0.85rem' }}>등록된 작업이 없습니다</div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* 상태 탭 */}
          {tab === 'status' && (
            <>
              {project.history && project.history.length > 0 && (
                <div style={{ marginBottom:'1.25rem' }}>
                  <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginBottom:8, fontWeight:600 }}>변경 이력</div>
                  <div style={{ maxHeight:160, overflowY:'auto', display:'flex', flexDirection:'column', gap:6 }}>
                    {[...(project.history||[])].reverse().map((h,i) => {
                      const hm = STATUS_META[h.status]||{};
                      return (
                        <div key={i} style={{ fontSize:'0.8rem', color:'var(--text2)', display:'flex', gap:8, padding:'0.3rem 0', borderBottom:'1px solid var(--surface2)' }}>
                          <span style={{ color:hm.color }}>{hm.emoji||'·'}</span>
                          <span style={{ flexShrink:0 }}>{h.date}</span>
                          <span style={{ color:'var(--text)', fontWeight:500 }}>{hm.label||'—'}</span>
                          {h.note && <span style={{ opacity:0.6, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>— {h.note}</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {forwardTargets.length > 0 ? (
                <>
                  <div style={{ fontSize:'0.85rem', fontWeight:600, marginBottom:8 }}>상태 변경</div>
                  <div style={{ display:'flex', gap:8, marginBottom:'1rem', flexWrap:'wrap' }}>
                    {forwardTargets.map(s => {
                      const sm = STATUS_META[s]; const selected = newStatus===s;
                      return (<button key={s} onClick={() => setNewStatus(s)} style={{ padding:'0.5rem 1rem', borderRadius:10, cursor:'pointer', transition:'all 0.15s', fontSize:'0.85rem', fontWeight:selected?600:400, background:selected?sm.color+'33':'var(--surface2)', color:selected?sm.color:'var(--text2)', border:selected?`2px solid ${sm.color}`:'2px solid transparent' }}>{sm.emoji} {sm.label}</button>);
                    })}
                  </div>
                  {(() => {
                    // 'won'은 마일스톤 템플릿 자동 생성이 일어나므로 confirm.
                    const triggerSave = () => {
                      if (!newStatus) return;
                      // 유지보수(유상)는 어디서 오든 계약(체결일·기간·대금) 입력 창을 거친다 (2026-11-24)
                      if ((project.current_status === 'in_progress' && DEV_DONE_TARGETS.includes(newStatus)) || newStatus === 'maintenance_paid') { setDevDoneOpen(true); return; }
                      if (newStatus==='won' && onRequestConfirm) {
                        const sm = STATUS_META[newStatus];
                        onRequestConfirm({
                          title: `${sm.emoji} ${sm.label}으로 전환`,
                          message: `'${sm.label}'(으)로 전환하면 마일스톤 템플릿이 자동 생성됩니다.\n계속할까요?`,
                          confirmLabel: `${sm.label} 전환`,
                          destructive: false,
                          onConfirm: () => onSave(project, newStatus, note),
                        });
                      } else {
                        onSave(project, newStatus, note);
                      }
                    };
                    return (
                      <>
                        <input type="text" placeholder="메모 (선택)" value={note} onChange={e => setNote(e.target.value)} style={{ ...inputS, marginBottom:'0.75rem' }}
                          onKeyDown={e => { if (e.key==='Enter') triggerSave(); }} />
                        <button onClick={triggerSave} disabled={!newStatus||saving}
                          style={{ width:'100%', padding:'0.65rem', borderRadius:10, border:'none', cursor:newStatus&&!saving?'pointer':'not-allowed', fontSize:'0.9rem', fontWeight:600, background:newStatus&&!saving?'var(--accent)':'var(--surface2)', color:newStatus&&!saving?'#fff':'var(--text2)', opacity:saving?0.7:1 }}>
                          {saving?'저장 중...':'상태 변경'}
                        </button>
                      </>
                    );
                  })()}
                </>
              ) : (!canRevert ? (
                <div style={{ textAlign:'center', padding:'1rem', color:'var(--text2)', fontSize:'0.85rem', background:'var(--surface2)', borderRadius:8 }}>현재 전환 가능한 상태가 없습니다</div>
              ) : null)}
              {devDoneOpen && newStatus && <DevDoneModal project={project} newStatus={newStatus} onCancel={() => setDevDoneOpen(false)}
                onConfirm={extra => { setDevDoneOpen(false); onSave(project, newStatus, note, extra); }} />}
              {canRevert && (() => {
                // ── 이전 상태로 되돌리기 ── (직전 상태 prevStatus는 위에서 hoist: history 최근값 또는 STATUS_ORDER 한 단계 이전)
                // 전진 후보(forwardTargets)에서 직전 상태를 제외했으므로 이 버튼과 중복되지 않는다.
                const pm = STATUS_META[prevStatus];
                const doRevert = () => {
                  // 유지보수(유상)로 되돌리는데 계약 정보가 비어 있으면 계약 입력 창부터 (필수 값)
                  const run = () => { if (prevStatus === 'maintenance_paid' && paidMaintOf(project).missing.length) { setNewStatus('maintenance_paid'); setNote('↩ 이전 상태로 되돌리기'); setDevDoneOpen(true); return; } onSave(project, prevStatus, '↩ 이전 상태로 되돌리기'); };
                  if (onRequestConfirm) {
                    const leavingWon = project.current_status === 'won';
                    // 개발 중 → 계약 논의 중 되돌리기: 착수일/마감일이 과거면 자동전환이 다시 끌어올리므로 날짜를 비운다.
                    const clearingDates = project.current_status === 'in_progress' && prevStatus === 'won' && (project.start_date || project.deadline);
                    onRequestConfirm({
                      title: '↩ 이전 상태로 되돌리기',
                      message: `'${meta.label}' → '${pm.label}'(으)로 되돌립니다.\n변경 이력에 기록으로 남습니다.${leavingWon ? '\n\n(이미 생성된 마일스톤은 그대로 유지됩니다)' : ''}${clearingDates ? '\n\n⚠️ 착수일·마감일이 함께 삭제됩니다 (재진행 시 다시 입력).' : ''}\n\n계속할까요?`,
                      confirmLabel: `${pm.emoji} ${pm.label}으로 되돌리기`,
                      onConfirm: run,
                    });
                  } else run();
                };
                return (
                  <div style={{ marginTop:'1.25rem', paddingTop:'1rem', borderTop:'1px solid var(--border)' }}>
                    <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginBottom:8 }}>되돌리기</div>
                    {revertBlocked && <div style={{ fontSize:'0.8rem', color:'var(--yellow)', marginBottom:8, lineHeight:1.5 }}>⚠️ {revertBlocked}</div>}
                    <button onClick={doRevert} disabled={saving || !!revertBlocked} title={revertBlocked || undefined}
                      style={{ width:'100%', padding:'0.6rem', borderRadius:10, cursor:(saving||revertBlocked)?'not-allowed':'pointer', opacity:revertBlocked?0.5:1, fontSize:'0.85rem', fontWeight:600, background:'var(--surface2)', color:pm.color, border:`1px solid ${pm.color}55`, opacity:saving?0.7:1 }}>
                      ↩ 이전 상태로 되돌리기 ({pm.emoji} {pm.label})
                    </button>
                  </div>
                );
              })()}
            </>
          )}
        </div>

        {/* Footer — 어떤 탭/상태에서도 항상 접근 가능한 파괴적 액션 */}
        <div style={{ padding:'0.75rem 1.5rem', borderTop:'1px solid var(--border)', flexShrink:0 }}>
          <button onClick={() => {
            if (onRequestConfirm) {
              onRequestConfirm({
                title: '❌ 미선정·프로젝트 삭제',
                message: `이 프로젝트를 '미선정'으로 확정하고 완전히 삭제합니다.\n연결된 모든 티켓·마일스톤·포트폴리오 파일과 함께,\n해당 포트폴리오의 위시켓 등록 카드 + 퍼스트핍 홈페이지 카드도 삭제됩니다.\n(개발중 등 보호상태도 이 버튼으로는 강제 삭제됩니다 — 되돌릴 수 없음)\n\n확인하려면 아래에 프로젝트 슬러그를 입력하세요.`,
                confirmLabel: '영구 삭제',
                destructive: true,
                confirmInput: { label: `슬러그 입력: ${project.slug}`, match: project.slug },
                onConfirm: () => onDelete(project),
              });
            } else {
              onDelete(project);
            }
          }} disabled={saving} style={{ width:'100%', padding:'0.5rem', borderRadius:8, border:'1px solid var(--surface-danger-strong)', background:'transparent', color:'var(--red)', cursor:'pointer', fontSize:'0.8rem', fontWeight:500 }}>
            ❌ 미선정·프로젝트 삭제
          </button>
        </div>
      </div>
    </div>
  );
}


// ─── EmptyState ───
// 데이터 0건/필터 0건 등을 시각적으로 안내. 토큰(P4-A) 기반.
function EmptyState({ icon, title, hint, primary, secondary }) {
  return (
    <div style={{
      display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
      padding:'2.5rem 1.5rem', gap:'0.75rem', textAlign:'center',
    }}>
      <div aria-hidden="true" style={{ fontSize:'2.4rem', lineHeight:1, opacity:0.85 }}>{icon}</div>
      <div style={{ fontSize:'0.95rem', fontWeight:600, color:'var(--text)' }}>{title}</div>
      {hint && <div style={{ fontSize:'0.8rem', color:'var(--text2)', maxWidth:360, lineHeight:1.5 }}>{hint}</div>}
      {(primary || secondary) && (
        <div style={{ display:'flex', gap:8, marginTop:'0.4rem' }}>
          {primary && (
            <button onClick={primary.onClick}
              style={btn.primary({ padding:'0.45rem 0.95rem' })}>{primary.label}</button>
          )}
          {secondary && (
            <button onClick={secondary.onClick}
              style={btn.secondary({ padding:'0.45rem 0.95rem', fontWeight:500 })}>{secondary.label}</button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── ProjectTable ───
const PAGE_SIZE = 30;
function ProjectTable({ data, filter, search, onRowClick, sortKey, sortOrder, onSort, onBatchDelete, onMemoSave, memberFilter, teamMembers, milestones, milestonesSetupNeeded, onQuickApplyTemplate, onOpenProject, onOpenCalendar, onAddNew, onResetFilters }) {
  // 미팅 일시를 누르면 캘린더 그 날로 (행 클릭 = 상세 창과 구분되게 점선 밑줄) (2026-11-04)
  const calLink = (iso, children) => onOpenCalendar ? (
    <button type="button" className="cal-link" title="캘린더에서 이 날 보기"
      onClick={e => { e.stopPropagation(); onOpenCalendar(iso); }} onKeyDown={e => e.stopPropagation()}>{children}</button>) : children;
  const [selected, setSelected] = useState(new Set());
  const [page, setPage] = useState(1);
  const toggleSelect = (slug, e) => { e.stopPropagation(); setSelected(prev => { const s=new Set(prev); s.has(slug)?s.delete(slug):s.add(slug); return s; }); };
  // 필터/검색/정렬 변경 시 1페이지로 자동 리셋 (빈 페이지 노출 방지)
  useEffect(() => { setPage(1); setSelected(new Set()); }, [filter, search, memberFilter, sortKey, sortOrder]);
  const isMobile = useMediaQuery(MOBILE_MQ);
  // 실시간 삭제 등으로 목록에서 사라진 슬러그는 선택에서도 제거
  useEffect(() => { setSelected(prev => { const live = new Set((data||[]).map(d => d.slug)); const next = new Set([...prev].filter(s => live.has(s))); return next.size === prev.size ? prev : next; }); }, [data]);
  // 오늘/내일 긴급 표시가 탭을 열어둔 채로도 갱신되도록 1분 tick
  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNowTick(Date.now()), 60000); return () => clearInterval(id); }, []);

  // 1) 필터링만
  const filteredOnly = useMemo(() => {
    let list = filter==='all' ? data : data.filter(d => d.current_status===filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(d => (d.title||'').toLowerCase().includes(q) || (d.slug||'').toLowerCase().includes(q) || (d.memo||'').toLowerCase().includes(q));
    }
    if (memberFilter) {
      // 현재 필터의 담당 역할(assignRolesFor) 중 하나라도 해당 행에 적용되고 그 담당이 선택값과 일치하면 통과
      list = list.filter(d => assignRolesFor(filter).some(role => roleAppliesToRow(role, d) && d[role.field]===memberFilter));
    }
    return list;
  }, [data, filter, search, memberFilter]);

  // 2) urgency/stale 마킹 (필터 결과만 변할 때 재계산)
  const enriched = useMemo(() => {
    const now = new Date();
    const urgent=[]; const rest=[];
    for (const r of filteredOnly) {
      const _stale = r.current_status==='applied' && r.created_at && daysBetween(r.created_at, now)>=30;
      // 긴급(오늘/내일) 표시는 '미팅 예정' 상태에만 — 완료된 미팅이 오늘이라고 깜빡이지 않게
      const urg = r.current_status==='interview' ? getMeetingUrgency(r.meeting_at) : null;
      if (urg) urgent.push({ ...r, _stale, _urgency:urg });
      else rest.push({ ...r, _stale });
    }
    urgent.sort((a,b) => new Date(a.meeting_at)-new Date(b.meeting_at));
    return { urgent, rest };
  }, [filteredOnly, nowTick]); // eslint-disable-line react-hooks/exhaustive-deps

  // 3) 정렬 (정렬 키만 바뀔 때 재계산)
  const filtered = useMemo(() => {
    const sortFn = (a,b) => {
      let va, vb;
      if (sortKey==='budget')     { const amt = r => { if (r.current_status === 'maintenance_paid') { const pm = paidMaintOf(r); return pm.fee ? (pm.unit === 'month' ? pm.fee * 12 : pm.fee) : 0; } return parseBudgetNum(r.budget); };   // 유상 유지보수는 연 환산 계약대금
                                    va=amt(a); vb=amt(b); }
      // 날짜 칸 정렬은 행마다 보이는 날짜 그대로 (dateColKind — 미팅일·개발완료일·무상 만료일)
      else if (sortKey==='meeting_at') { va=dateSortValue(a); vb=dateSortValue(b); }
      else { va=a.created_at||''; vb=b.created_at||''; }
      let cmp;
      if (typeof va === 'number') cmp = sortOrder==='desc' ? vb-va : va-vb;
      else cmp = sortOrder==='desc' ? vb.localeCompare(va) : va.localeCompare(vb);
      if (cmp !== 0) return cmp;
      // 동률 시 id desc로 tie-break (DB INSERT 순서 보존 — 같은 created_at 날짜 안에서 최신 등록이 위로)
      const ia = a.id||0, ib = b.id||0;
      return ib - ia;
    };
    const sortedRest = enriched.rest.slice().sort(sortFn);
    return [...enriched.urgent, ...sortedRest];
  }, [enriched, sortKey, sortOrder]);

  // 전체 선택은 '현재 페이지'만 — 보이지 않는 다른 페이지 행까지 잡히면 일괄 삭제 범위가 화면과 어긋남 (2026-09-18)
  const toggleAll = () => { setSelected(prev => { const ids = pagedRows.map(r=>r.slug); const all = ids.every(s => prev.has(s)); const next = new Set(prev); ids.forEach(s => all ? next.delete(s) : next.add(s)); return next; }); };

  // 페이지네이션: 50개 단위. 필터 결과가 50개 이하면 컨트롤 자동 숨김 (방해 안 됨)
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pagedRows = filtered.slice(pageStart, pageStart + PAGE_SIZE);
  // 미팅 예정 이전 단계(generated/applied)엔 미팅일·담당이 모두 의미 없음 → 컬럼 자체 숨김
  const preMeeting = filter === 'generated' || filter === 'applied';
  const hideMeeting  = preMeeting;
  const hideAssigned = preMeeting;
  const cols = [
    { key:'status',     label:'상태',  sortable:false, width:'120px' },
    { key:'title',      label:'프로젝트', sortable:false, width:'' },
    { key:'budget',     label:CONTRACT_NET_STATUSES.includes(filter)?'계약대금':'예산',  sortable:true,  width:'110px' },
    { key:'created_at', label:'생성일', sortable:true,  width:'100px' },
    // 날짜 칸 제목은 필터 상태에 맞게 (dateColLabel) — '전체'는 행마다 다른 날짜라 '일정'
    ...(hideMeeting  ? [] : [{ key:'meeting_at', label:dateColLabel(filter), sortable:true,  width:'215px' }]),   // 215px: '무상 만료 2026-09-19 48일 지남'이 한 줄에 들어가게
    ...(hideAssigned ? [] : [{ key:'assigned',   label:assignColLabel(filter), sortable:false, width:'130px' }]),
    { key:'note',       label:'메모',  sortable:false, width:'160px' },
  ];

  const emptyNode = (
    <>
    {data.length === 0 ? (
      <EmptyState
        icon="📋"
        title="첫 프로젝트를 등록해보세요"
        hint="위시켓에서 가져온 견적 요청이나 직접 입력한 프로젝트를 한 곳에서 관리할 수 있어요."
        primary={onAddNew ? { label:'＋ 프로젝트 등록', onClick:onAddNew } : null}
      />
    ) : (search.trim() || memberFilter || filter !== 'all') ? (
      <EmptyState
        icon="🔍"
        title="조건에 일치하는 프로젝트가 없습니다"
        hint="검색어·상태·기간·담당 필터를 조정하거나 초기화해보세요."
        primary={onResetFilters ? { label:'필터 초기화', onClick:onResetFilters } : null}
      />
    ) : (
      <EmptyState icon="📭" title="표시할 프로젝트가 없습니다" />
    )}
    </>
  );
  return (
    // overflow:hidden 은 스크롤 컨테이너를 만들어 thead sticky 를 무력화한다 → clip (2026-09-20)
    <div style={{ background:'var(--surface)', borderRadius:12, border:'1px solid var(--border)', overflow:'clip' }}>
      {selected.size > 0 && (
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0.6rem 1rem', background:'var(--surface-danger-soft)', borderBottom:'1px solid var(--surface-danger-mid)' }}>
          <span style={{ fontSize:'0.85rem', color:'var(--text)' }}>{selected.size}건 선택됨</span>
          <div style={{ display:'flex', gap:8 }}>
            <button onClick={() => setSelected(new Set())} style={btn.secondary({ padding:'0.35rem 0.7rem', borderRadius:'var(--radius-md)', fontSize:'var(--text-sm)' })}>선택 해제</button>
            <button onClick={() => { onBatchDelete([...selected]); setSelected(new Set()); }} style={btn.primary({ padding:'0.35rem 0.7rem', borderRadius:'var(--radius-md)', background:'var(--red)', fontSize:'var(--text-sm)' })}>일괄 삭제</button>
          </div>
        </div>
      )}
      {isMobile ? (
        <div>
          {/* 모바일: 정렬 컨트롤 (테이블 헤더 대체) */}
          <div style={{ display:'flex', alignItems:'center', gap:8, padding:'0.55rem 0.9rem', borderBottom:'1px solid var(--border)', fontSize:'0.8rem', color:'var(--text2)' }}>
            <span style={{ flexShrink:0 }}>정렬</span>
            <select value={sortKey} onChange={e => { if (e.target.value !== sortKey) onSort(e.target.value); }} aria-label="정렬 기준"
              style={{ flex:1, minWidth:0, padding:'0.35rem 0.5rem', borderRadius:8, border:'1px solid var(--border)', background:'var(--surface2)', color:'var(--text)', fontSize:'0.85rem' }}>
              {cols.filter(c => c.sortable).map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
            <button onClick={() => onSort(sortKey)} aria-label="정렬 방향 전환"
              style={btn.secondary({ flexShrink:0, padding:'0.35rem 0.6rem', background:'var(--surface2)', color:'var(--text)', fontSize:'var(--text-sm)' })}>
              {sortOrder==='desc' ? '▼ 내림차순' : '▲ 오름차순'}
            </button>
          </div>
          {filtered.length === 0 ? emptyNode : pagedRows.map(r => {
            const meta = STATUS_META[r.current_status]||{};
            const meetingStr = formatMeetingAt(r.meeting_at);
            const urgency = r._urgency||null;
            const ms = getMeetingStatus(r.meeting_at, r.current_status);
            const mt = MEETING_TYPES.find(t => t.key===r.meeting_type);
            const isPostDev = POST_DEV.includes(r.current_status);
            const entries = hideAssigned ? [] : assignRolesFor(filter)
              .filter(role => roleAppliesToRow(role, r))
              .map(role => ({ label: role.label, m: teamMembers?.find(tm => tm.id === r[role.field]) }))
              .filter(e => e.m);
            const bg = urgency==='today'?'var(--surface-warning-soft)':urgency==='tomorrow'?'var(--surface-info-soft)':r._stale?'var(--surface-danger-soft)':'transparent';
            const links = (r.portfolio_links||[]).length;
            const staleDays = r._stale ? daysBetween(r.created_at, new Date()) : 0;
            return (
              <div key={r.slug} role="button" tabIndex={0} onClick={() => onRowClick(r)}
                aria-label={`${meta.label||''} · ${r.title||r.slug}`}
                onKeyDown={e => { if (e.key==='Enter' && e.target===e.currentTarget) { e.preventDefault(); onRowClick(r); } }}
                style={{ padding:'0.75rem 0.9rem', borderBottom:'1px solid var(--border)', background:bg, cursor:'pointer' }}>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, marginBottom:6 }}>
                  <span style={{ display:'inline-flex', alignItems:'center', gap:5, padding:'0.2rem 0.55rem', borderRadius:6, fontSize:'0.75rem', fontWeight:600, background:meta.color+'30', color:meta.color, border:`1px solid ${meta.color}55`, whiteSpace:'nowrap' }}>
                    {meta.emoji} {meta.label}
                  </span>
                  {urgency ? (
                    <span style={{ padding:'0.15rem 0.45rem', borderRadius:5, fontSize:'0.75rem', fontWeight:700, background:urgency==='today'?'var(--surface-warning-mid)':'var(--surface-info-mid)', color:urgency==='today'?'var(--yellow)':'var(--blue)', animation:urgency==='today'?'pulse 2s infinite':'none' }}>
                      {urgency==='today'?'오늘 미팅':'내일 미팅'}
                    </span>
                  ) : r._stale ? (
                    <span style={{ fontSize:'0.75rem', color:'var(--red)', fontWeight:600 }} title="지원 후 30일 이상 무응답">⏰ {staleDays}일 무응답</span>
                  ) : null}
                </div>
                <div style={{ fontWeight:600, fontSize:'0.92rem', lineHeight:1.35, display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden', wordBreak:'break-word' }}>{r.title||r.slug}</div>
                <div style={{ display:'flex', gap:6, alignItems:'center', marginTop:3, minWidth:0 }}>
                  <span style={{ fontSize:'0.75rem', color:'var(--text2)', fontFamily:'monospace', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', minWidth:0 }}>{r.slug}</span>
                  {links > 0 && <span style={{ fontSize:'0.72rem', color:'var(--green)', fontWeight:500, flexShrink:0 }}>🔗{links}</span>}
                  {/* 지원서 열람 + 결과물 방문 — 데스크톱 표와 같은 배지 (slug 가 길면 slug 쪽이 줄어든다) */}
                  <span style={{ display:'inline-flex', alignItems:'center', gap:6, flexShrink:0 }}><VisitBadge project={r} /></span>
                </div>
                {(() => {
                  const parts = [];
                  const kind = dateColKind(r.current_status);
                  if (kind === 'free_until') {
                    const fm = freeMaintOf(r);
                    if (fm.until) parts.push(<span key="fm" style={{ color:fm.left<0?'var(--red)':fm.left<=30?'var(--yellow)':'var(--text2)', fontWeight:fm.left<=30?600:400 }}>🔧 {freeMaintBadge(fm.left)} {fm.until}{fm.manual?' ✎':''} · {dLeftLabel(fm.left)}</span>);
                    else parts.push(<span key="fm" style={{ color:'var(--yellow)', fontWeight:600 }}>⚠️ {freeMaintMissing(fm)} — 정보 탭에서 입력</span>);
                  }
                  else if (kind === 'paid_until') {
                    // 유지보수(유상): 계약 만료일·계약대금 (2026-11-24)
                    const pm = paidMaintOf(r);
                    if (pm.until) parts.push(<span key="pm" style={{ color:pm.left<0?'var(--red)':pm.left<=30?'var(--yellow)':'var(--text2)', fontWeight:pm.left<=30?600:400 }}>🛠️ {paidBadge(pm.left)} ~{pm.until} · {dLeftLabel(pm.left)}{pm.fee && pm.unit ? ` · ${feeLabel(pm.fee, pm.unit)}` : ''}</span>);
                    else parts.push(<span key="pm" style={{ color:'var(--yellow)', fontWeight:600 }}>⚠️ 계약 정보 없음 — 정보 탭에서 입력</span>);
                  }
                  else if (isPostDev) { if (r.deadline) parts.push(<span key="dl" style={{ color:'var(--green)' }}>✅ 개발완료 {r.deadline}</span>); }
                  else if (kind === 'dev_due') {
                    const left = r.deadline ? daysBetweenYmd(kstDateStr(), r.deadline) : null;
                    if (r.deadline) parts.push(<span key="dd" style={{ color:left<0?'var(--red)':'var(--text2)' }}>⚙️ 완료 예정 {r.deadline} · {dLeftLabel(left, '초과')}</span>);
                  }
                  else if (!hideMeeting && meetingStr) parts.push(<span key="mt" style={{ color:ms==='done'?'var(--text2)':'var(--yellow)', fontWeight:ms==='done'?400:600 }}>{mt?mt.emoji:'📅'} {calLink(r.meeting_at, meetingStr)}{ms==='done'?' · 완료':''}</span>);
                  if (!isPostDev && kind !== 'dev_due' && HAS_MILESTONES.includes(r.current_status) && r.deadline) parts.push(<span key="dd" style={{ color:'var(--text2)' }}>마감 {r.deadline}</span>);
                  entries.forEach((e, i) => parts.push(
                    <span key={'a'+i} style={{ display:'inline-flex', alignItems:'center', gap:3 }}>
                      <MemberAvatar member={e.m} size={14} />
                      <span style={{ color:e.m.color, fontWeight:600 }}>{e.m.name}</span>
                      <span style={{ color:'var(--text2)' }}>{e.label}</span>
                    </span>
                  ));
                  return parts.length ? <div style={{ display:'flex', flexWrap:'wrap', gap:'4px 12px', marginTop:6, fontSize:'0.8rem', alignItems:'center' }}>{parts}</div> : null;
                })()}
                {r.memo && <div style={{ marginTop:5, fontSize:'0.78rem', color:'var(--text2)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>📝 {r.memo}</div>}
                {HAS_MILESTONES.includes(r.current_status) && !milestonesSetupNeeded && (
                  <button onClick={e=>{ e.stopPropagation(); onOpenProject(r.slug); }}
                    style={{ marginTop:8, display:'inline-flex', alignItems:'center', gap:4, padding:'0.35rem 0.7rem', borderRadius:6, border:'1px solid var(--surface-accent-strong)', background:'var(--surface-accent-soft)', color:'var(--accent)', cursor:'pointer', fontSize:'0.78rem', fontWeight:600 }}>
                    🛠 작업페이지 →
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
      <div className="table-scroll">
        <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'0.85rem', tableLayout:'fixed' }}>
          <thead>
            <tr style={{ borderBottom:'1px solid var(--border)', background:'var(--surface)' }}>
              <th style={{ padding:'0.75rem 0.5rem 0.75rem 1rem', width:'36px', position:'sticky', top:'var(--filterbar-h, 0px)', background:'var(--surface)', zIndex:4 }}>
                <input type="checkbox" checked={filtered.length>0 && selected.size===filtered.length} onChange={toggleAll} style={{ cursor:'pointer', accentColor:'var(--accent)' }} />
              </th>
              {cols.map(c => (
                <th key={c.key} onClick={c.sortable?()=>onSort(c.key):undefined}
                  role={c.sortable?'button':undefined} tabIndex={c.sortable?0:undefined}
                  aria-sort={c.sortable ? (sortKey===c.key ? (sortOrder==='desc'?'descending':'ascending') : 'none') : undefined}
                  onKeyDown={c.sortable ? (e => { if (e.key==='Enter' || e.key===' ') { e.preventDefault(); onSort(c.key); } }) : undefined}
                  style={{ padding:'0.75rem 1rem', textAlign:'left', fontWeight:600, color:'var(--text2)', fontSize:'0.8rem', whiteSpace:'nowrap', width:c.width||'auto', cursor:c.sortable?'pointer':'default', userSelect:c.sortable?'none':'auto', position:'sticky', top:'var(--filterbar-h, 0px)', background:'var(--surface)', zIndex:4 }}>
                  {c.label}{c.sortable&&sortKey===c.key&&(sortOrder==='desc'?' ▼':' ▲')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={cols.length+1} style={{ padding:0 }}>
                {emptyNode}
              </td></tr>
            ) : pagedRows.map(r => {
              const meta = STATUS_META[r.current_status]||{};
              const meetingStr = formatMeetingAt(r.meeting_at);
              const urgency = r._urgency||null;
              const urgBg  = urgency==='today'?'var(--surface-warning-soft)':urgency==='tomorrow'?'var(--surface-info-soft)':r._stale?'var(--surface-danger-soft)':'transparent';
              const urgBdr = urgency==='today'?'var(--surface-warning-strong)':urgency==='tomorrow'?'var(--surface-info-mid)':r._stale?'var(--surface-danger-mid)':'var(--border)';
              return (
                <tr key={r.slug} onClick={() => onRowClick(r)}
                  tabIndex={0} role="button" aria-label={`${meta.label||''} · ${r.title||r.slug}`}
                  onKeyDown={e => { if ((e.key==='Enter') && e.target===e.currentTarget) { e.preventDefault(); onRowClick(r); } }}
                  style={{ borderBottom:`1px solid ${urgBdr}`, cursor:'pointer', transition:'background 0.1s', background:urgBg }}
                  onMouseEnter={e => e.currentTarget.style.background=urgency?(urgency==='today'?'var(--surface-warning-soft)':'var(--surface-info-soft)'):'var(--surface2)'}
                  onMouseLeave={e => e.currentTarget.style.background=urgBg}>
                  <td style={{ padding:'0.7rem 0.5rem 0.7rem 1rem', width:32 }} onClick={e => e.stopPropagation()}>
                    <input type="checkbox" checked={selected.has(r.slug)} onChange={e => toggleSelect(r.slug,e)} style={{ cursor:'pointer', accentColor:'var(--accent)' }} />
                  </td>
                  <td style={{ padding:'0.7rem 0.75rem 0.7rem 1rem', whiteSpace:'nowrap' }}>
                    <span style={{ display:'inline-flex', alignItems:'center', gap:5, padding:'0.3rem 0.7rem', borderRadius:6, fontSize:'0.8rem', fontWeight:500, background:meta.color+'30', color:meta.color, border:`1px solid ${meta.color}44` }}>
                      {meta.emoji} {meta.label}
                      {r._stale && <span title={`지원 후 ${daysBetween(r.created_at,new Date())}일 경과`} style={{ marginLeft:2, width:6, height:6, borderRadius:'50%', background:'var(--red)', animation:'pulse 2s infinite' }} />}
                    </span>
                  </td>
                  <td style={{ padding:'0.7rem 1rem', maxWidth:360 }}>
                    <div style={{ fontWeight:500, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{r.title||r.slug}</div>
                    <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                      <span style={{ fontSize:'0.8rem', color:'var(--text2)', fontFamily:'monospace' }}>{r.slug}</span>
                      {(r.portfolio_links||[]).length > 0 && <span style={{ fontSize:'0.7rem', color:'var(--green)', fontWeight:500 }} title={`포트폴리오 링크 ${r.portfolio_links.length}개`}>🔗{r.portfolio_links.length}</span>}
                      <VisitBadge project={r} />
                    </div>
                    {HAS_MILESTONES.includes(r.current_status) && !milestonesSetupNeeded && (
                      <div style={{ marginTop:6 }}>
                        <button onClick={e=>{ e.stopPropagation(); onOpenProject(r.slug); }}
                          title="작업 페이지 열기"
                          style={{ display:'inline-flex', alignItems:'center', gap:4, padding:'0.18rem 0.55rem', borderRadius:6, border:'1px solid color-mix(in srgb, var(--accent) 27%, transparent)', background:'color-mix(in srgb, var(--accent) 8%, transparent)', color:'var(--accent)', cursor:'pointer', fontSize:'0.78rem', fontWeight:600 }}
                          onMouseEnter={e=>e.currentTarget.style.background='color-mix(in srgb, var(--accent) 16%, transparent)'}
                          onMouseLeave={e=>e.currentTarget.style.background='color-mix(in srgb, var(--accent) 8%, transparent)'}>
                          🛠 작업페이지 →
                        </button>
                      </div>
                    )}
                  </td>
                  <td style={{ padding:'0.7rem 1rem', whiteSpace:'nowrap', fontSize:'0.8rem', color:r.budget?'var(--text)':'var(--text2)' }}>{(() => {
                    const bn = parseBudgetNum(r.budget);
                    // 유지보수(유상): 개발 대금 대신 유지보수 계약대금 (2026-11-24)
                    if (r.current_status === 'maintenance_paid') {
                      const pm = paidMaintOf(r);
                      return pm.fee && pm.unit
                        ? <span title={`유지보수 계약대금 ${feeLabel(pm.fee, pm.unit)} = ${feeOther(pm.fee, pm.unit)} (공급가·부가세 별도)${r.budget ? ` · 개발 계약 ${fmtBudget(r.budget)}` : ''}`}>{feeLabel(pm.fee, pm.unit)}</span>
                        : <span title="유지보수 계약대금을 정보 탭에서 입력하세요" style={{ color:'var(--yellow)' }}>미입력</span>;
                    }
                    if (bn > 0 && CONTRACT_NET_STATUSES.includes(r.current_status) && !isDirectContract(r)) {
                      return <span title={`지원가 ${fmtBudget(r.budget)} − 수수료 ${wishketFeeRate(bn)*100}% = ${fmtManwon(contractNet(bn))}만원 (부가세 제외)`}>
                        {fmtManwon(contractNet(bn))}만원
                      </span>;
                    }
                    return r.budget ? fmtBudget(r.budget) : '—';
                  })()}</td>
                  <td title={r.created_at ? formatMeetingAt(r.created_at) || r.created_at : ''} style={{ padding:'0.7rem 1rem', whiteSpace:'nowrap', fontSize:'0.8rem', color:'var(--text2)' }}>{r.created_at ? (r.created_at.length >= 10 ? r.created_at.slice(0,10) : r.created_at) : '—'}</td>
                  {!hideMeeting && (
                  <td style={{ padding:'0.7rem 1rem', whiteSpace:'nowrap', fontSize:'0.8rem' }}>
                    {dateColKind(r.current_status) === 'free_until' ? (() => {
                      const fm = freeMaintOf(r), why = freeMaintWhy(fm, parseBudgetNum(r.budget));
                      if (!fm.until) return (
                        <span title={why} style={{ display:'flex', alignItems:'center', gap:4 }}>
                          <span style={{ padding:'0.1rem 0.35rem', borderRadius:4, fontSize:'0.8rem', fontWeight:600, background:'var(--surface-warning-mid)', color:'var(--yellow)' }}>{freeMaintMissing(fm)}</span>
                          <span style={{ fontSize:'0.75rem', color:'var(--text2)' }}>정보 탭에서 입력</span>
                        </span>
                      );
                      const over = fm.left < 0, soon = !over && fm.left <= 30;
                      return (
                        <span title={why} style={{ display:'flex', alignItems:'center', gap:4 }}>
                          <span style={{ padding:'0.1rem 0.35rem', borderRadius:4, fontSize:'0.8rem', fontWeight:600, background:over?'var(--surface-danger-mid)':soon?'var(--surface-warning-mid)':'var(--surface-info-mid)', color:over?'var(--red)':soon?'var(--yellow)':'var(--blue)' }}>{freeMaintBadge(fm.left)}</span>
                          <span style={{ color:'var(--text2)' }}>{fm.until}{fm.manual && <span aria-label="직접 입력" style={{ marginLeft:2 }}>✎</span>}</span>
                          <span style={{ fontSize:'0.75rem', fontWeight:600, color:over?'var(--red)':soon?'var(--yellow)':'var(--text2)' }}>{dLeftLabel(fm.left)}</span>
                        </span>
                      );
                    })() : dateColKind(r.current_status) === 'paid_until' ? (() => {
                      // 유지보수(유상): 계약 만료일 (2026-11-24)
                      const pm = paidMaintOf(r);
                      if (!pm.until) return (
                        <span title="유상 유지보수 계약(체결일·기간·계약대금)을 정보 탭에서 입력하세요" style={{ display:'flex', alignItems:'center', gap:4 }}>
                          <span style={{ padding:'0.1rem 0.35rem', borderRadius:4, fontSize:'0.8rem', fontWeight:600, background:'var(--surface-warning-mid)', color:'var(--yellow)' }}>계약 정보 없음</span>
                          <span style={{ fontSize:'0.75rem', color:'var(--text2)' }}>정보 탭에서 입력</span>
                        </span>
                      );
                      const over = pm.left < 0, soon = !over && pm.left <= 30;
                      return (
                        <span title={`유지보수 계약 ${pm.start} ~ ${pm.until}${pm.months ? ` (${termLabel(pm.months)})` : ''}`} style={{ display:'flex', alignItems:'center', gap:4 }}>
                          <span style={{ padding:'0.1rem 0.35rem', borderRadius:4, fontSize:'0.8rem', fontWeight:600, background:over?'var(--surface-danger-mid)':soon?'var(--surface-warning-mid)':'var(--surface-info-mid)', color:over?'var(--red)':soon?'var(--yellow)':'var(--blue)' }}>{paidBadge(pm.left)}</span>
                          <span style={{ color:'var(--text2)' }}>{pm.until}</span>
                          <span style={{ fontSize:'0.75rem', fontWeight:600, color:over?'var(--red)':soon?'var(--yellow)':'var(--text2)' }}>{dLeftLabel(pm.left)}</span>
                        </span>
                      );
                    })() : dateColKind(r.current_status) === 'dev_due' ? (
                      r.deadline ? (() => {
                        const left = daysBetweenYmd(kstDateStr(), r.deadline), over = left != null && left < 0;
                        return (
                          <span title="개발 완료 예정일(정보 탭의 마감일)" style={{ display:'flex', alignItems:'center', gap:4 }}>
                            <span style={{ padding:'0.1rem 0.35rem', borderRadius:4, fontSize:'0.8rem', fontWeight:600, background:over?'var(--surface-danger-mid)':'var(--surface-info-mid)', color:over?'var(--red)':'var(--blue)' }}>완료 예정</span>
                            <span style={{ color:'var(--text2)' }}>{r.deadline}</span>
                            <span style={{ fontSize:'0.75rem', fontWeight:600, color:over?'var(--red)':'var(--text2)' }}>{dLeftLabel(left, '초과')}</span>
                          </span>
                        );
                      })() : <span title="정보 탭에서 마감일을 입력하세요" style={{ color:'var(--text2)' }}>— <span style={{ fontSize:'0.75rem' }}>마감일 없음</span></span>
                    ) : POST_DEV.includes(r.current_status) ? (
                      r.deadline ? (
                        <span style={{ display:'flex', alignItems:'center', gap:4 }}>
                          <span style={{ padding:'0.1rem 0.35rem', borderRadius:4, fontSize:'0.8rem', fontWeight:600, background:'var(--surface-success-mid)', color:'var(--green)' }}>개발완료</span>
                          <span style={{ color:'var(--text2)' }}>{r.deadline}</span>
                        </span>
                      ) : <span style={{ color:'var(--text2)' }}>—</span>
                    ) : meetingStr ? (() => {
                      const ms = getMeetingStatus(r.meeting_at, r.current_status);
                      const mt = MEETING_TYPES.find(t => t.key===r.meeting_type);
                      const isDone = ms==='done';
                      const urgLabel = urgency==='today'?'오늘':urgency==='tomorrow'?'내일':null;
                      return (
                        <span style={{ display:'flex', alignItems:'center', gap:4 }}>
                          {urgLabel ? (
                            <span style={{ padding:'0.1rem 0.35rem', borderRadius:4, fontSize:'0.8rem', fontWeight:700, background:urgency==='today'?'var(--surface-warning-mid)':'var(--surface-info-mid)', color:urgency==='today'?'var(--yellow)':'var(--blue)', animation:urgency==='today'?'pulse 2s infinite':'none' }}>{urgLabel}</span>
                          ) : (
                            <span style={{ padding:'0.1rem 0.35rem', borderRadius:4, fontSize:'0.8rem', fontWeight:600, background:isDone?'var(--surface-success-mid)':'var(--surface-warning-mid)', color:isDone?'var(--green)':'var(--yellow)' }}>{isDone?'완료':'예정'}</span>
                          )}
                          {mt && <span>{mt.emoji}</span>}
                          <span style={{ color:isDone?'var(--text2)':'var(--yellow)' }}>{calLink(r.meeting_at, meetingStr)}</span>
                        </span>
                      );
                    })() : <span style={{ color:'var(--text2)' }}>—</span>}
                  </td>
                  )}
                  {/* 담당 컬럼: 필터별 담당 역할(assignRolesFor)에 따라 표시.
                      '전체'=PM(수주 후 건)+미팅 주(미팅예정 건), 수주 후=PM, 미팅 단계=주/보조, 생성/지원=컬럼 숨김.
                      'PM 미배정' 경고는 PM이 필수인 '수주 후 상태 필터'에서만 (전체 뷰는 — 표시) */}
                  {!hideAssigned && (() => {
                    const entries = assignRolesFor(filter)
                      .filter(role => roleAppliesToRow(role, r))
                      .map(role => ({ label: role.label, m: teamMembers?.find(tm => tm.id === r[role.field]) }))
                      .filter(e => e.m);
                    const pmRequired = filter !== 'all' && HAS_MILESTONES.includes(r.current_status);
                    return (
                    <td style={{ padding:'0.7rem 1rem', whiteSpace:'nowrap' }}>
                      {entries.length > 0 ? (
                        <div style={{ display:'flex', flexDirection:'column', gap:3 }}>
                          {entries.map((e, i) => (
                            <span key={i} style={{ display:'inline-flex', alignItems:'center', gap:3 }}>
                              <MemberAvatar member={e.m} size={16} />
                              <span style={{ fontSize:'0.8rem', color:e.m.color, fontWeight:600 }}>{e.m.name}</span>
                              <span style={{ fontSize:'0.8rem', color:'var(--text2)' }}>{e.label}</span>
                            </span>
                          ))}
                        </div>
                      ) : pmRequired ? (
                        <span title="수주 후 PM 미배정 — 배정 필요" style={{ display:'inline-flex', alignItems:'center', gap:4, padding:'0.15rem 0.5rem', borderRadius:6, background:'var(--surface-warning-soft)', color:'var(--yellow)', fontSize:'0.75rem', fontWeight:600, border:'1px solid var(--surface-warning-strong)' }}>
                          ⚠ PM 미배정
                        </span>
                      ) : <span style={{ color:'var(--text2)', fontSize:'0.8rem' }}>—</span>}
                    </td>
                    );
                  })()}
                  <td style={{ padding:'0.7rem 1rem', fontSize:'0.8rem', color:'var(--text2)', maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                    <InlineMemo value={r.memo} onSave={val => onMemoSave(r,val)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
      <div style={{ padding:'0.7rem 1rem', borderTop:'1px solid var(--border)', fontSize:'0.8rem', color:'var(--text2)', display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, flexWrap:'wrap' }}>
        <span>
          {filtered.length === 0
            ? '0건'
            : totalPages > 1
              ? `${pageStart+1}–${Math.min(pageStart+PAGE_SIZE, filtered.length)} / 전체 ${filtered.length}건`
              : `${filtered.length}건 표시 중`}
        </span>
        {totalPages > 1 && (() => {
          // 페이지 번호 윈도우: 현재 페이지 ±2, 처음·끝 항상 표시
          const window = new Set([1, totalPages, safePage-2, safePage-1, safePage, safePage+1, safePage+2].filter(p => p >= 1 && p <= totalPages));
          const sorted = [...window].sort((a,b) => a-b);
          const items = [];
          let prev = 0;
          for (const p of sorted) {
            if (p - prev > 1) items.push('…');
            items.push(p);
            prev = p;
          }
          const pageBtn = (label, onClick, disabled, active) => (
            <button key={label+(active?'-a':'')} onClick={onClick} disabled={disabled}
              style={btn.secondary({ padding:'0.25rem 0.55rem', borderRadius:'var(--radius-md)',
                border:'1px solid '+(active?'var(--accent)':'var(--border)'),
                background:active?'var(--accent)':'transparent',
                color:active?'#fff':disabled?'var(--text2)':'var(--text)',
                cursor:disabled?'not-allowed':'pointer', fontSize:'0.75rem',
                fontWeight:active?600:400, opacity:disabled?0.4:1, minWidth:28 })}>
              {label}
            </button>
          );
          return (
            <div style={{ display:'flex', gap:4, alignItems:'center' }}>
              {pageBtn('‹', () => setPage(p => Math.max(1, p-1)), safePage===1, false)}
              {items.map((it, i) => it === '…'
                ? <span key={'e'+i} style={{ padding:'0 4px', color:'var(--text2)' }}>…</span>
                : pageBtn(String(it), () => setPage(it), false, it===safePage))}
              {pageBtn('›', () => setPage(p => Math.min(totalPages, p+1)), safePage===totalPages, false)}
            </div>
          );
        })()}
      </div>
    </div>
  );
}

// ─── App ───
function App({ session }) {
  const { theme, toggle: toggleTheme } = useTheme();
  const [data, setData]                   = useState(null);
  const dataRef = useRef(null);   // 비동기 핸들러에서 최신 data 를 동기적으로 읽기 위한 ref
  // 더블클릭/Enter 연타로 같은 작업이 두 번 실행되지 않게 — saving 플래그와 동기 ref 를 함께 세움
  const inflightRef = useRef(false);
  const withSaving = (fn) => async (...args) => {
    if (inflightRef.current) return false;
    inflightRef.current = true; setSaving(true);
    try { return await fn(...args); } finally { inflightRef.current = false; setSaving(false); }
  };
  useEffect(() => { dataRef.current = data; }, [data]);
  const [teamMembers, setTeamMembers]     = useState([]);
  const [teamSetupNeeded, setTeamSetupNeeded] = useState(false);
  const [milestones, setMilestones]       = useState({}); // { [slug]: Milestone[] }
  const [milestonesSetupNeeded, setMilestonesSetupNeeded] = useState(false);
  // 미팅→수주 전환율 — 삭제된 프로젝트(감사 로그 스냅샷)까지 포함한 서버 집계. null 이면 로드 전/실패 → 라이브 계산으로 대체.
  const [convStats, setConvStats] = useState(null);
  // row 수(등록/삭제/복원)뿐 아니라 상태 구성이 바뀔 때(미팅 완료→계약 논의 중 등)도 다시 집계해야 카드가 즉시 맞는다.
  const statusSig = useMemo(() => (data || []).map(d => d.current_status).sort().join(','), [data]);
  useEffect(() => {
    let alive = true;
    supabase.rpc('meeting_conversion_stats').then(({ data: s, error }) => {
      if (!alive) return;
      if (error || !s || typeof s !== 'object') { if (error) console.warn('meeting_conversion_stats 실패 — 라이브 계산으로 대체:', error.message); setConvStats(null); return; }
      setConvStats(s);
    });
    return () => { alive = false; };
  }, [data?.length, statusSig]);
  const [route, setRoute]                 = useState(() => parseHash());
  // 화면을 오갈 때 목록 스크롤 위치 기억 (2026-11-04) — 해시가 바뀌는 순간(아직 다시 그리기 전) 떠나는 화면의 위치를 적어 둔다.
  //   브라우저 자동 복원은 새 화면이 그려지기 전에 일어나 어긋나므로 끄고 직접 한다.
  const routeRef = useRef(route); routeRef.current = route;
  const scrollMem = useRef({});
  const routeKey = r => r.name === 'project' ? `project:${r.slug}` : r.name;
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const h = () => {
      scrollMem.current[routeKey(routeRef.current)] = window.scrollY;
      setRoute(parseHash());
      const q = parseTableQuery();
      if (q && parseHash().name === 'table') {
        setFilter(q.filter); setSearch(q.search); setMemberFilter(q.memberFilter);
        setSortKey(q.sortKey); setSortOrder(q.sortOrder);
      }
    };
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);
  const [showTeamMgr, setShowTeamMgr]     = useState(false);
  const [showDeleted, setShowDeleted]     = useState(false);
  const [showQuickAdd, setShowQuickAdd]   = useState(false);
  const initialQuery = useRef(parseTableQuery()).current;
  const [memberFilter, setMemberFilter]   = useState(initialQuery?.memberFilter || '');

  // ─── 로그인 사용자 ↔ 팀원 매칭 ───
  // app_metadata는 서비스 롤/대시보드에서만 쓸 수 있음. user_metadata는 사용자 본인이 수정 가능해 권한 판정에 부적합 (2026-09-18)
  const isAdmin = session?.user?.app_metadata?.role === 'admin';
  const currentMember = useMemo(() => {
    if (!session?.user?.id || !teamMembers.length) return null;
    return teamMembers.find(m => m.user_id === session.user.id) || null;
  }, [session?.user?.id, teamMembers]);
  const displayName = currentMember?.name || session?.user?.user_metadata?.display_name || session?.user?.email;
  const [filter, setFilter]               = useState(initialQuery?.filter || 'all');
  const [search, setSearch]               = useState(initialQuery?.search || '');
  const [selectedProject, setSelectedProject] = useState(null);
  const [saving, setSaving]               = useState(false);
  const [connected, setConnected]         = useState(false);
  const wasDisconnectedRef = useRef(false);
  const isMobile = useMediaQuery(MOBILE_MQ);
  // 표 헤더 sticky 가 필터 바에 가리지 않도록, 필터 바 높이를 CSS 변수로 노출 (2026-09-20)
  const filterBarRef = useRef(null);
  useEffect(() => {
    const el = filterBarRef.current;
    const apply = () => document.documentElement.style.setProperty('--filterbar-h', `${(!isMobile && el ? el.offsetHeight : 0)}px`);
    apply();
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(apply); ro.observe(el);
    return () => ro.disconnect();
  }, [isMobile, filter, memberFilter, search, data]);
  const [sortKey, setSortKey]             = useState(initialQuery?.sortKey || 'created_at');
  const [sortOrder, setSortOrder]         = useState(initialQuery?.sortOrder || 'desc');
  const [showStats, setShowStats]         = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const { toasts, toast, dismissToast } = useToast();
  const [confirmState, setConfirmState] = useState(null); // { title, message, confirmLabel, destructive, onConfirm }
  const searchRef = useRef(null);

  useEffect(() => {
    const handler = e => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key==='/' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault(); searchRef.current?.focus();
      }
      if (e.key==='?' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault(); setShowShortcuts(prev => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);


  const loadMilestones = useCallback(async () => {
    const { data:rows, error } = await supabase.from(MILESTONES_TABLE).select('*').order('order_idx', { ascending:true });
    if (error) {
      if (error.code==='42P01' || error.message?.includes('does not exist') || error.message?.includes('relation')) {
        setMilestonesSetupNeeded(true);
        setMilestones({});
      } else {
        toast('작업 티켓 로드 실패: '+friendlyError(error),'error');
      }
      return;
    }
    const grouped = {};
    (rows||[]).forEach(m => {
      if (!grouped[m.project_slug]) grouped[m.project_slug] = [];
      grouped[m.project_slug].push(m);
    });
    setMilestones(grouped);
    setMilestonesSetupNeeded(false);
  }, []);

  const loadTeamMembers = useCallback(async () => {
    const { data:rows, error } = await supabase.from(TEAM_TABLE).select('*').order('created_at', { ascending:true });
    if (error) {
      if (error.code==='42P01' || error.message?.includes('does not exist') || error.message?.includes('relation')) {
        setTeamSetupNeeded(true);
      } else {
        toast('팀원 정보 로드 실패: '+friendlyError(error),'error');
      }
    } else {
      setTeamMembers(rows||[]);
      setTeamSetupNeeded(false);
    }
  }, [toast]);

  // 결과물 방문 요약 + 지원서 열람 — 테이블이 아직 없거나 실패해도 조용히 빈 값 (보조 정보라 토스트 없음)
  const [visitData, setVisitData] = useState({ summary: {}, views: {}, visitsBySlug: {}, cross: {} });
  const loadVisits = useCallback(async () => {
    // 외부 방문 원본(목록 배지의 방문 판정 + 교차 방문 맵용) — 세션 판정에 필요한 열만, 최근 순 상한
    const [s, v, x, a] = await Promise.all([
      supabase.from(VISIT_SUMMARY_VIEW).select('*'),
      supabase.from(PROPOSAL_VIEWS_TABLE).select('slug,viewed_on,viewed_at,checked_at'),
      selectAll(() => supabase.from(VISITS_TABLE).select('slug,portfolio,session_id,ip_hash,ua,viewport,lang,tz,referrer_origin,created_at,last_seen_at,dwell_ms,max_scroll_pct,interactions')
        .eq('is_bot', false).eq('is_automation', false).eq('is_internal', false)
        .order('created_at', { ascending:false }).order('id'), 5000),
      // 생성 자동화가 돈 IP — 같은 IP 의 사람 방문을 '우리 쪽'으로 뺀다(워크룸을 안 여는 자리라 팀 네트워크로 등록되지 않음)
      selectAll(() => supabase.from(VISITS_TABLE).select('ip_hash').eq('is_automation', true).order('created_at', { ascending:false }).order('id'), 5000),
    ]);
    const summary = {}, views = {}, visitsBySlug = {};
    (s.error ? [] : s.data || []).forEach(r => { summary[r.slug] = r; });
    (v.error ? [] : v.data || []).forEach(r => { views[r.slug] = r; });
    const ext = x.error ? [] : x.data || [];
    ext.forEach(r => { (visitsBySlug[r.slug] ||= []).push(r); });
    // 같은 IP·같은 기기가 다른 공고 결과물을 언제 봤나 — 프로필을 둘러보는 사람을 가려낸다
    setVisitData({ summary, views, visitsBySlug, cross: buildCross(ext, a.error ? [] : a.data || []) });
  }, []);
  // 팀 브라우저 표식 — 같은 출처(firstpip.github.io)의 쇼케이스 페이지(assets/sv.js)가 읽어 내부 방문으로 분류한다
  //   새 주소(workroom.firstpip.co.kr)에서는 출처가 달라 효과가 없다 — 결과물 링크를 누를 때 심고(src/demolink.mjs) 팀 IP 등록이 보탠다
  useEffect(() => { try { localStorage.setItem('fp_internal', '1'); } catch {} }, []);
  // 팀 네트워크 등록 — 지금 공인 IP 를 team_networks 에 등록/갱신 → 같은 와이파이의 모든 기기·브라우저가 팀 방문으로 빠진다.
  //   브라우저 표식은 브라우저마다·시크릿 창·Safari 정리로 새기 쉬워 IP 단위로 보강 (2026-10-22). 실패는 무시.
  useEffect(() => { supabase.functions.invoke('showcase-view', { body: { t: 'team' } }).catch(() => {}); }, []);

  const loadData = useCallback(async () => {
    const { data:rows, error } = await supabase.from(TABLE).select('*').order('created_at', { ascending:false });
    if (error) { toast('데이터 로드 실패: '+friendlyError(error),'error'); setData([]); return; }
    const nowTs = Date.now();
    // 마이그레이션: portfolio_count만 있고 portfolio_links가 없는 프로젝트에 links 자동 생성 (세션당 1회)
    const migrateCooldown = 24 * 3600 * 1000;
    const lastMigrate = parseInt(localStorage.getItem('last_portfolio_migrate')||'0', 10);
    if (nowTs - lastMigrate > migrateCooldown) {
      const migrateTargets = rows.filter(r => (r.portfolio_count||0) > 0 && !(r.portfolio_links?.length > 0));
      if (migrateTargets.length > 0) {
        for (const r of migrateTargets) {
          const links = Array.from({ length: r.portfolio_count }, (_, i) => ({ label:`P${i+1}`, url:`https://Firstpip.github.io/portfolio-showcase/${r.slug}/portfolio-${i+1}/` }));
          r.portfolio_links = links;
          supabase.from(TABLE).update({ portfolio_links: links }).eq('slug', r.slug).then(({ error:e }) => { if (e) console.warn('portfolio_links 마이그레이션 실패:', r.slug, e.message); }).catch(err => console.warn('portfolio_links 마이그레이션 네트워크 오류:', r.slug, err.message));
        }
        localStorage.setItem('last_portfolio_migrate', String(nowTs));
      }
    }
    let finalRows = rows;
    // 시각/날짜 경과 시 status 자동 전환 (모두 단일 atomic SQL).
    // 전환된 row는 Realtime UPDATE 이벤트로 자동 동기화됨 (별도 setData 불필요).
    // 순차 실행 — 미팅 전이 직후 착수일 전이가 같은 행을 건드릴 수 있어 차례로 (2026-09-18)
    // 마감일 경과 → 유지보수(무상) 자동 전환은 없앴다(2026-11-10): 개발이 늦어져도 예정 마감일이 개발완료일로 굳어
    //   무상 기간이 틀어졌다. 개발 완료는 사람이 '상태 변경'에서 실제 완료일을 넣어 확정한다(DevDoneModal).
    //   서버 함수 transition_passed_deadlines 는 예전 화면이 불러도 아무것도 안 하도록 0 만 돌려준다.
    (async () => {
      const steps = [
        ['transition_passed_meetings',    n => `🤝 미팅 경과 자동 전환 ${n}건 → 미팅 완료`,        '미팅'],
        ['transition_passed_start_dates', n => `⚙️ 착수일 경과 자동 전환 ${n}건 → 개발 중`,        '착수일'],
      ];
      for (const [fn, msg, label] of steps) {
        const { data:n, error:e } = await supabase.rpc(fn);
        if (e) { console.warn(`${label} 자동 전환 RPC 실패:`, e.message); continue; }
        if (n > 0) toast(msg(n), 'info');
      }
    })();
    // (구) P2/P3 orphan 정리 cron(cleanup-p2p3.yml)은 제거됨 — 미선정은 이제 즉시 삭제
    // (handleDelete/handleBatchDelete)로 DB+파일을 함께 정리하므로 별도 정리 작업 불필요.
    setData(finalRows); setConnected(true);
  }, [toast]);

  // 필터 상태 → 해시 동기화. replaceState 라 히스토리가 쌓이지 않고 hashchange 도 발생하지 않는다.
  useEffect(() => {
    if (route.name !== 'table') return;
    const next = buildTableHash({ filter, search, memberFilter, sortKey, sortOrder });
    const cur = window.location.hash || '';
    if (cur !== next) window.history.replaceState(null, '', next || window.location.pathname + window.location.search);
  }, [route.name, filter, search, memberFilter, sortKey, sortOrder]);

  // 미팅 시각 경과 자동 전환 — 페이지 로드뿐 아니라 열어둔 탭에서도 1분 주기로 확인해 RPC 호출 (2026-09-18)
  const [meetingTick, setMeetingTick] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setMeetingTick(Date.now()), 60000); return () => clearInterval(id); }, []);
  const passedSigRef = useRef('');
  useEffect(() => {
    if (!data) return;
    const passed = data.filter(d => d.current_status==='interview' && d.meeting_at && new Date(d.meeting_at).getTime() <= meetingTick).map(d => d.slug).sort().join(',');
    if (!passed || passed === passedSigRef.current) return;
    passedSigRef.current = passed;
    supabase.rpc('transition_passed_meetings').then(({ data:n, error:e }) => {
      if (e) { console.warn('미팅 자동 전환 RPC 실패:', e.message); passedSigRef.current = ''; return; }
      if (n > 0) toast(`🤝 미팅 경과 자동 전환 ${n}건 → 미팅 완료`, 'info');
    });
  }, [data, meetingTick, toast]);

  // 알림도 1분 주기로 점검 — 탭을 열어둔 채로 리드타임이 지나면 그 시점에 발송

  useEffect(() => {
    loadData();
    loadTeamMembers();
    loadMilestones();
    loadVisits();
    const channel = supabase.channel(`wishket-realtime-${Math.random().toString(36).slice(2, 10)}`)
      .on('postgres_changes',{ event:'*', schema:'public', table:MILESTONES_TABLE },(payload) => {
        setMilestones(prev => {
          const next = { ...prev };
          if (payload.eventType==='DELETE') {
            const slug = payload.old?.project_slug;
            if (slug && next[slug]) next[slug] = next[slug].filter(m => m.id!==payload.old.id);
          } else {
            const row = payload.new;
            const slug = row.project_slug;
            const list = (next[slug]||[]).filter(m => m.id!==row.id);
            list.push(row);
            list.sort((a,b) => (a.order_idx||0)-(b.order_idx||0));
            next[slug] = list;
          }
          return next;
        });
      })
      .on('postgres_changes',{ event:'*', schema:'public', table:TABLE },(payload) => {
        if (payload.eventType==='UPDATE') {
          setData(prev => prev?prev.map(d => d.slug===payload.new.slug?payload.new:d):prev);
          // 열려있는 모달의 project prop도 최신화 — 이후 저장(상태전환 history append 등)이
          // 신선한 base를 쓰고, 모달이 편집 중이면 외부 변경 경고 배너가 발화함 (2026-06-07)
          setSelectedProject(prev => prev && prev.slug===payload.new.slug ? payload.new : prev);
        }
        // 빠른 등록은 REST 응답으로 이미 로컬에 추가되므로 같은 행의 Realtime INSERT는 무시 (중복 행 방지)
        else if (payload.eventType==='INSERT') setData(prev => !prev ? [payload.new] : prev.some(d => d.id===payload.new.id) ? prev : [payload.new,...prev]);
        else if (payload.eventType==='DELETE') {
          setData(prev => prev?prev.filter(d => d.id!==payload.old.id):prev);
          // 외부에서 row가 삭제되면 열려있는 모달도 닫음 (유령 모달 방지)
          setSelectedProject(prev => prev && prev.id===payload.old.id ? null : prev);
        }
      })
      .on('postgres_changes',{ event:'*', schema:'public', table:TEAM_TABLE },(payload) => {
        if (payload.eventType === 'INSERT') {
          setTeamMembers(prev => {
            const newItem = payload.new;
            if (prev.some(m => m.id === newItem.id)) return prev;  // 로컬 추가와 Realtime 이벤트 중복 방지
            const newTime = new Date(newItem.created_at).getTime();
            const idx = prev.findIndex(m => new Date(m.created_at).getTime() > newTime);
            if (idx === -1) return [...prev, newItem];
            const next = prev.slice(); next.splice(idx, 0, newItem); return next;
          });
        } else if (payload.eventType === 'UPDATE') {
          setTeamMembers(prev => prev.map(m => m.id === payload.new.id ? payload.new : m));
        } else if (payload.eventType === 'DELETE') {
          setTeamMembers(prev => prev.filter(m => m.id !== payload.old.id));
        } else {
          loadTeamMembers(); // 알 수 없는 이벤트는 전체 리로드 fallback
        }
      })
      .subscribe((status) => {
        // 채널 상태를 실제 연결 표시에 반영. 끊겼다 다시 붙으면 그 사이 이벤트가 유실됐을 수 있으니 전체 재로드
        const ok = status === 'SUBSCRIBED';
        if (ok && wasDisconnectedRef.current) { loadData(); loadMilestones(); loadTeamMembers(); }
        if (!ok) wasDisconnectedRef.current = true;
        setConnected(ok);
      });
    // 탭 복귀·네트워크 복구 시 재동기화 (2026-11-03 조정)
    // - 네트워크 복구(online): 바로 전체
    // - 탭 복귀: 실시간 채널이 있는 프로젝트·마일스톤은 2분 넘게 숨겨졌을 때만(짧은 탭 전환은 실시간 반영으로 충분),
    //   실시간 채널이 없는 방문 기록은 돌아올 때마다 읽되 30초에 한 번까지만
    let hiddenAt = document.hidden ? Date.now() : 0, visitsAt = Date.now();   // 백그라운드 탭에서 열렸으면 그때부터 숨김으로 친다
    const resync = (e) => {
      if (e?.type === 'online') { loadData(); loadMilestones(); loadVisits(); visitsAt = Date.now(); return; }
      if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
      if (hiddenAt && Date.now() - hiddenAt > 120000) { loadData(); loadMilestones(); }
      if (Date.now() - visitsAt > 30000) { visitsAt = Date.now(); loadVisits(); }
    };
    document.addEventListener('visibilitychange', resync);
    window.addEventListener('online', resync);
    return () => {
      supabase.removeChannel(channel);
      document.removeEventListener('visibilitychange', resync);
      window.removeEventListener('online', resync);
    };
  }, [loadData, loadTeamMembers, loadMilestones, loadVisits]);

  // Team CRUD
  const handleAddMember = useCallback(async (fields) => {
    const { data:newM, error } = await supabase.from(TEAM_TABLE).insert([fields]).select().single();
    if (error) { toast('팀원 추가 실패: '+friendlyError(error),'error'); return; }
    setTeamMembers(prev => [...prev,newM]);
    toast(`${fields.name} 추가 완료`,'success');
  }, [toast]);

  const handleUpdateMember = useCallback(async (id, fields) => {
    const { error } = await supabase.from(TEAM_TABLE).update(fields).eq('id',id);
    if (error) { toast('수정 실패: '+friendlyError(error),'error'); return; }
    setTeamMembers(prev => prev.map(m => m.id===id?{...m,...fields}:m));
    toast('수정 완료','success');
  }, [toast]);

  const handleDeactivateMember = useCallback(async (id) => {
    const { error } = await supabase.from(TEAM_TABLE).update({ is_active:false }).eq('id',id);
    if (error) { toast('비활성화 실패: '+friendlyError(error),'error'); return; }
    setTeamMembers(prev => prev.map(m => m.id===id?{...m,is_active:false}:m));
    toast('비활성화 완료','success');
  }, [toast]);

  // Default ticket assignee: main → sub (active members only).
  // assigned_manager는 "미팅 담당자(영업)"로 티켓 소유와 의미가 달라 폴백에서 제외.
  const defaultAssigneeFor = useCallback((slug) => {
    const project = data?.find(d => d.slug === slug);
    if (!project) return null;
    const isActive = (id) => !!id && !!teamMembers?.find(tm => tm.id === id && tm.is_active);
    if (isActive(project.assigned_main)) return project.assigned_main;
    if (isActive(project.assigned_sub))  return project.assigned_sub;
    return null;
  }, [data, teamMembers]);

  // Milestone CRUD
  const handleCreateMilestonesFromTemplate = useCallback(withSaving(async (slug, templateKey) => {
    const tpl = MILESTONE_TEMPLATES[templateKey];
    if (!tpl) return;
    const assignee = defaultAssigneeFor(slug);
    // 일정 앵커: 착수일(start_date)이 있으면 그날, 없으면 오늘 — 둘 다 한국 달력일.
    //   예전엔 브라우저 로컬 자정을 toISOString() 으로 바꿔 한국에선 전날(15:00Z)로 찍혔다 (2026-11-02 row 703 실측: 11/02 → 11/01).
    //   수주 전환 직후엔 보통 착수일이 아직 없어 '오늘'이 되고, 착수일을 먼저 적고 템플릿 버튼을 누르면 착수일부터 깔린다.
    const projectRow = (data || []).find(d => d.slug === slug);
    const anchor = isYmd(projectRow?.start_date) ? projectRow.start_date : kstDateStr();
    const plan = scheduleFrom(anchor, tpl.phases.map(p => p.default_days));
    const rows = tpl.phases.map((p,i) => ({
      project_slug: slug,
      phase_key: p.key,
      phase_label: p.label,
      order_idx: i,
      status: 'planned',
      blocked: false,
      planned_start: plan[i].planned_start,
      planned_end: plan[i].planned_end,
      assignee,
    }));
    const { data:inserted, error } = await supabase.from(MILESTONES_TABLE).insert(rows).select();
    if (error) {
      if (error.code==='42P01' || error.message?.includes('does not exist') || error.message?.includes('relation')) {
        setMilestonesSetupNeeded(true);
      }
      toast('마일스톤 생성 실패: '+friendlyError(error),'error');
      return;
    }
    setMilestones(prev => ({ ...prev, [slug]: [...(inserted||[])].sort((a,b)=>a.order_idx-b.order_idx) }));
    toast(`📋 ${tpl.label} 템플릿 적용 (${rows.length}개 작업)`,'success');
  }), [toast, defaultAssigneeFor, data]);

  // 다중 세션 history lost-update 방지 — 서버 RPC로 원자적 append + 동반 컬럼 set, 권위행 반환.
  // entries: history에 추가할 항목(객체 1개 또는 배열). fields: 함께 set할 컬럼(없으면 {}). date는 서버가 KST로 stamp.
  const handleAppendHistory = useCallback(async (project, entries, fields = {}) => {
    try {
      const { data:row, error } = await supabase.rpc('append_project_history', {
        p_slug: project.slug,
        p_entries: Array.isArray(entries) ? entries : [entries],
        p_fields: fields || {},
      });
      if (error) throw error;
      const r = Array.isArray(row) ? row[0] : row;  // RETURNS row를 객체/1-요소 배열 어느 쪽으로 주든 정규화
      if (r) {
        setData(prev => prev ? prev.map(d => d.slug===project.slug ? r : d) : prev);
        setSelectedProject(prev => prev && prev.slug===project.slug ? r : prev);
      }
      return r;
    } catch(err) { toast('저장 실패: '+friendlyError(err),'error'); return null; }
  }, [toast]);

  // 미팅 ↔ 팀 근무지 (2026-11-23) — 프로젝트 탭에서 미팅을 잡거나 옮기거나 지울 때 근무지 영향 계산(캘린더와 같은 규칙, src/meetloc.mjs).
  //   읽기 실패면 null(묻지 않고 미팅만 저장). next = { k, type, autoOut, place } 또는 null(삭제)
  const meetingLoc = useMemo(() => ({
    plan: async (project, next) => {
      const prevK = project.meeting_at ? kstParts(project.meeting_at)?.date : null;
      const prev = prevK ? { k:prevK, type:project.meeting_type, autoOut: project.meeting_auto_out ?? null, place: project.meeting_place } : null;
      const ks = [...new Set([prevK, next?.k].filter(Boolean))]; if (!ks.length) return null;
      try {
        const [r, o, h, e] = await Promise.all([
          supabase.from('team_work_routines').select('valid_from,days'),
          supabase.from('team_work_overrides').select('work_date,loc,branch,note').in('work_date', ks),
          supabase.from('calendar_holidays').select('holiday_date').in('holiday_date', ks),
          supabase.from('calendar_events').select('id,type,meeting_type,auto_out,place,event_date').eq('type','meeting').is('deleted_at', null).in('event_date', ks)]);
        if (r.error || o.error || h.error || e.error) return null;
        const routines = (r.data||[]).map(x => ({ from:x.valid_from, days:x.days })), overrides = (o.data||[]).map(x => ({ date:x.work_date, loc:x.loc, branch:x.branch, note:x.note }));
        const hol = new Set((h.data||[]).map(x => x.holiday_date));
        const sameOffice = (place, code) => (officeOfPlace(place) || code) === code;
        return planMeetingLoc(prev, next, { today: kstDateStr(), isOff: k => hol.has(k) || [0,6].includes(new Date(`${k}T12:00:00+09:00`).getUTCDay()),
          team: k => teamAt(routines, overrides, k),
          otherOfficeMeeting: (k, code) => (data||[]).some(p => p.slug!==project.slug && p.meeting_at && kstParts(p.meeting_at)?.date===k && p.meeting_type==='inperson' && !meetingIsOut(p) && sameOffice(p.meeting_place, code))
            || (e.data||[]).some(x => x.event_date===k && x.meeting_type==='inperson' && !x.auto_out && sameOffice(x.place, code)) });
      } catch (_) { return null; }
    },
    apply: async (plan, choice, project) => {
      try { const done = await applyMeetingLoc(supabase, plan, choice, { key:'wp:'+project.slug, title: project.title || project.slug }); return done.length ? ` · ${done.join(' · ')}` : ''; }
      catch (err) { toast('미팅은 저장했지만 근무지를 바꾸지 못했어요: '+friendlyError(err),'error'); return ''; }
    },
  }), [data, toast]);

  const handleMilestoneUpdate = useCallback(async (milestone, fields) => {
    setSaving(true);
    try {
    const payload = { ...fields, updated_at:new Date().toISOString() };
    // auto-set timestamps when status changes
    if (fields.status && fields.status !== milestone.status) {
      if (fields.status === 'in_progress' && !milestone.actual_start) payload.actual_start = new Date().toISOString();
      if (fields.status === 'done' && !milestone.actual_end) payload.actual_end = new Date().toISOString();
      // actual_end 는 done → 다른 상태로 되돌릴 때만 초기화 (진행 중 전환 시 날짜 보존)
      if (milestone.status === 'done' && fields.status !== 'done') payload.actual_end = null;
    }
    const { data:updated, error } = await supabase.from(MILESTONES_TABLE).update(payload).eq('id',milestone.id).select().single();
    if (error) { toast('저장 실패: '+friendlyError(error),'error'); return; }
    setMilestones(prev => {
      const next = { ...prev };
      const list = (next[milestone.project_slug]||[]).map(m => m.id===milestone.id?updated:m);
      next[milestone.project_slug] = list;
      return next;
    });
    // 마일스톤 완료를 프로젝트 history에 기록 — 서버 RPC 원자적 append(다중 세션 안전)
    if (fields.status === 'done' && milestone.status !== 'done') {
      // 프로젝트 현재 상태는 최신 로컬 상태에서 읽는다(closure stale 방지)
      const proj = dataRef.current?.find(d => d.slug === milestone.project_slug) || null;
      if (proj) handleAppendHistory(proj, [{ status: proj.current_status, note: `✅ ${milestone.phase_label} 완료` }]);
    }
    } finally { setSaving(false); }
  }, [toast, handleAppendHistory]);

  const handleMilestoneDelete = useCallback(withSaving(async (milestone) => {
    const ok = await new Promise(resolve => setConfirmState({
      title: '작업 삭제', message: `"${milestone.phase_label}" 작업을 삭제합니다.\n되돌릴 수 없습니다.`,
      confirmLabel: '삭제', destructive: true, onConfirm: () => resolve(true), onCancel: () => resolve(false),
    }));
    if (!ok) return false;
    const { error } = await supabase.from(MILESTONES_TABLE).delete().eq('id',milestone.id);
    if (error) { toast('삭제 실패: '+friendlyError(error),'error'); return false; }
    setMilestones(prev => {
      const next = { ...prev };
      next[milestone.project_slug] = (next[milestone.project_slug]||[]).filter(m => m.id!==milestone.id);
      return next;
    });
    toast('작업 삭제','success');
    return true;
  }), [toast]);

  const handleMilestoneReorder = useCallback(async (milestone, direction) => {
    const list = [...(milestones[milestone.project_slug]||[])].sort((a,b)=>(a.order_idx||0)-(b.order_idx||0));
    const idx = list.findIndex(m => m.id === milestone.id);
    const nIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || nIdx < 0 || nIdx >= list.length) return;
    const neighbor = list[nIdx];
    const aOrder = milestone.order_idx;
    const bOrder = neighbor.order_idx;
    // Optimistic swap
    setMilestones(prev => {
      const next = { ...prev };
      next[milestone.project_slug] = (next[milestone.project_slug]||[]).map(m => {
        if (m.id === milestone.id) return { ...m, order_idx: bOrder };
        if (m.id === neighbor.id) return { ...m, order_idx: aOrder };
        return m;
      }).sort((a,b)=>(a.order_idx||0)-(b.order_idx||0));
      return next;
    });
    // Two-step persist; temporarily park milestone at sentinel to avoid unique-order conflicts if ever enforced
    const [r1, r2] = await Promise.all([
      supabase.from(MILESTONES_TABLE).update({ order_idx: bOrder }).eq('id', milestone.id),
      supabase.from(MILESTONES_TABLE).update({ order_idx: aOrder }).eq('id', neighbor.id),
    ]);
    if (r1.error || r2.error) toast('순서 변경 실패: '+(r1.error||r2.error).message,'error');
  }, [milestones, toast]);

  const handleMilestoneAdd = useCallback(withSaving(async (slug, label, weekNumber) => {
    if (!label?.trim()) return;
    const existing = milestones[slug] || [];
    const maxOrder = existing.reduce((mx,m) => Math.max(mx, m.order_idx||0), -1);
    const row = {
      project_slug: slug,
      phase_key: 'custom_'+Date.now(),
      phase_label: label.trim(),
      order_idx: maxOrder+1,
      status: 'planned',
      blocked: false,
      assignee: defaultAssigneeFor(slug),
    };
    if (weekNumber != null) row.week_number = weekNumber;
    const { data:inserted, error } = await supabase.from(MILESTONES_TABLE).insert([row]).select().single();
    if (error) { toast('추가 실패: '+friendlyError(error),'error'); return; }
    setMilestones(prev => ({ ...prev, [slug]: [...(prev[slug]||[]), inserted] }));
  }), [milestones, toast, defaultAssigneeFor]);

  // Bulk add: 단일 DB insert로 order_idx 충돌 없이 여러 티켓을 한 번에 생성
  const handleMilestoneBulkAdd = useCallback(withSaving(async (slug, items) => {
    const cleaned = (items || []).filter(it => it?.label?.trim());
    if (cleaned.length === 0) return;
    const existing = milestones[slug] || [];
    const baseOrder = existing.reduce((mx,m) => Math.max(mx, m.order_idx||0), -1) + 1;
    const tsBase = Date.now();
    const assignee = defaultAssigneeFor(slug);
    const rows = cleaned.map((it, i) => {
      const row = {
        project_slug: slug,
        phase_key: 'custom_' + (tsBase + i),
        phase_label: it.label.trim(),
        order_idx: baseOrder + i,
        status: 'planned',
        blocked: false,
        assignee,
      };
      if (it.week != null) row.week_number = it.week;
      return row;
    });
    const { data:inserted, error } = await supabase.from(MILESTONES_TABLE).insert(rows).select();
    if (error) { toast('일괄 생성 실패: '+friendlyError(error),'error'); return; }
    setMilestones(prev => ({ ...prev, [slug]: [...(prev[slug]||[]), ...(inserted||[])] }));
    toast(`✨ ${inserted?.length||cleaned.length}개 티켓 생성 완료`,'success');
  }), [milestones, toast, defaultAssigneeFor]);

  // Backfill: 미지정/고아(삭제·비활성 멤버 참조) 담당자를 프로젝트 기본 담당자로 일괄 채움
  const backfillInFlightRef = useRef(new Set()); // slug 단위로 중복 방지
  const handleBackfillAssignees = useCallback(async (slug) => {
    if (backfillInFlightRef.current.has(slug)) return 0;
    const assignee = defaultAssigneeFor(slug);
    if (!assignee) { toast('프로젝트에 활성 담당자가 없습니다','error'); return 0; }
    const isActive = (id) => !!id && !!teamMembers?.find(tm => tm.id === id && tm.is_active);
    const targets = (milestones[slug] || []).filter(m => !isActive(m.assignee));
    if (targets.length === 0) { toast('백필할 티켓이 없습니다','info'); return 0; }
    backfillInFlightRef.current.add(slug);
    try {
      const ids = targets.map(m => m.id);
      const { error } = await supabase.from(MILESTONES_TABLE).update({ assignee, updated_at:new Date().toISOString() }).in('id', ids);
      if (error) {
        if (error.code === '42P01' || error.message?.includes('does not exist') || error.message?.includes('relation')) {
          setMilestonesSetupNeeded(true);
        }
        toast('백필 실패: '+friendlyError(error),'error');
        return 0;
      }
      setMilestones(prev => ({
        ...prev,
        [slug]: (prev[slug]||[]).map(m => ids.includes(m.id) ? { ...m, assignee } : m),
      }));
      toast(`👤 ${targets.length}개 티켓 담당자 배정 완료`,'success');
      return targets.length;
    } finally {
      backfillInFlightRef.current.delete(slug);
    }
  }, [milestones, teamMembers, toast, defaultAssigneeFor]);

  const handleBulkCreateWeekly = useCallback(withSaving(async (slug, weeks) => {
    if (!weeks || weeks.length === 0) return false;
    const project = data?.find(d => d.slug === slug);
    const prevPlan = Array.isArray(project?.weekly_plan) ? project.weekly_plan : [];
    // 주차 텍스트 편집기는 week/title 만 왕복하므로, 새 항목에 description 이 없으면 같은 주차의 기존 값을 보존한다 (2026-09-18)
    const weeklyPlan = weeks.map(w => ({
      week: w.week,
      title: w.title || '',
      description: Array.isArray(w.description) && w.description.length > 0
        ? w.description
        : (prevPlan.find(p => p.week === w.week)?.description || []),
    }));
    // Orphan detection: weeks that existed in the prior plan (or were referenced by tickets) but are missing from the new plan
    const newWeekSet = new Set(weeklyPlan.map(w => w.week));
    const ticketList = milestones[slug] || [];
    const orphanGroups = {};
    ticketList.forEach(t => {
      if (t.week_number != null && !newWeekSet.has(t.week_number)) {
        if (!orphanGroups[t.week_number]) orphanGroups[t.week_number] = [];
        orphanGroups[t.week_number].push(t);
      }
    });
    const totalOrphan = Object.values(orphanGroups).reduce((s, arr) => s + arr.length, 0);

    const doSave = async () => {
      const prevPlan = project.weekly_plan ?? null;
      const { error } = await supabase.from(TABLE).update({ weekly_plan: weeklyPlan, updated_at: kstDateStr() }).eq('slug', slug);
      if (error) {
        if (error.code === '42703' || /weekly_plan/.test(error.message||'')) {
          toast('weekly_plan 컬럼이 없습니다. 작업 트래커 설정 SQL을 다시 실행하세요 (전체 화면 → DB 설정).','error');
        } else {
          toast('주차별 계획 저장 실패: '+friendlyError(error),'error');
        }
        return false;
      }
      let orphanIds = [];
      if (totalOrphan > 0) {
        orphanIds = Object.values(orphanGroups).flat().map(t => t.id);
        const { error: mErr } = await supabase.from(MILESTONES_TABLE).update({ week_number: null }).in('id', orphanIds);
        if (mErr) {
          const { error: rollbackErr } = await supabase.from(TABLE).update({ weekly_plan: prevPlan }).eq('slug', slug);
          if (rollbackErr) {
            toast('고아 티켓 주차 해제 실패 + 롤백도 실패 — 페이지를 새로고침하고 주차 계획을 다시 확인하세요','error');
          } else {
            toast('고아 티켓 주차 해제 실패: '+mErr.message+' · 계획 저장 롤백됨','error');
          }
          return false;
        }
      }
      setData(prev => prev.map(d => d.slug===slug ? { ...d, weekly_plan: weeklyPlan } : d));
      setSelectedProject(prev => prev && prev.slug===slug ? { ...prev, weekly_plan: weeklyPlan } : prev);
      if (orphanIds.length > 0) {
        setMilestones(prev => ({
          ...prev,
          [slug]: (prev[slug]||[]).map(m => orphanIds.includes(m.id) ? { ...m, week_number: null } : m),
        }));
      }
      toast(`📅 ${weeks.length}주차 계획 저장 완료${totalOrphan>0 ? ` · ${totalOrphan}개 티켓 주차 해제` : ''}`,'success');
      return true;
    };

    if (totalOrphan > 0) {
      const weekList = Object.keys(orphanGroups).map(Number).sort((a,b)=>a-b).join(', ');
      // 확인/취소 결과를 호출자에게 돌려줘 입력 패널이 성공 시에만 닫히게 한다
      return await new Promise(resolve => setConfirmState({
        title: '사라지는 주차가 있습니다',
        message: `${weekList}주차가 새 계획에 포함되지 않습니다.\n해당 주차에 배정된 ${totalOrphan}개 티켓의 주차 연결이 해제됩니다.\n\n계속할까요?`,
        confirmLabel: '저장하고 주차 해제',
        destructive: true,
        // 확인창은 확인 후에도 onCancel 을 호출하므로, 확인 시 doSave 의 Promise 로 먼저 resolve 해 결과를 고정한다
        onConfirm: () => resolve(doSave()),
        onCancel: () => resolve(false),
      }));
    }
    return await doSave();
  }), [data, milestones, toast]);

  const handleClearWeeklyPlan = useCallback((slug) => {
    const linkedCount = (milestones[slug]||[]).filter(m => m.week_number != null).length;
    const prevPlan = data.find(d => d.slug===slug)?.weekly_plan ?? null;
    const doClear = async () => {
      const { error } = await supabase.from(TABLE).update({ weekly_plan: null, updated_at: kstDateStr() }).eq('slug', slug);
      if (error) {
        if (error.code === '42703' || /weekly_plan/.test(error.message||'')) {
          toast('weekly_plan 컬럼이 없습니다. 설정 SQL을 다시 실행하세요.','error');
        } else {
          toast('주차 계획 삭제 실패: '+friendlyError(error),'error');
        }
        return;
      }
      if (linkedCount > 0) {
        const { error: mErr } = await supabase.from(MILESTONES_TABLE).update({ week_number: null }).eq('project_slug', slug);
        if (mErr) {
          const { error: rollbackErr } = await supabase.from(TABLE).update({ weekly_plan: prevPlan }).eq('slug', slug);
          if (rollbackErr) {
            toast('티켓 주차 해제 실패 + 롤백도 실패 — 페이지를 새로고침하고 주차 계획을 다시 확인하세요','error');
          } else {
            toast('티켓 주차 해제 실패: '+mErr.message+' · 삭제 롤백됨','error');
          }
          return;
        }
      }
      setData(prev => prev.map(d => d.slug===slug ? { ...d, weekly_plan: null } : d));
      setSelectedProject(prev => prev && prev.slug===slug ? { ...prev, weekly_plan: null } : prev);
      if (linkedCount > 0) {
        setMilestones(prev => ({
          ...prev,
          [slug]: (prev[slug]||[]).map(m => m.week_number != null ? { ...m, week_number: null } : m),
        }));
      }
      toast('📅 주차 계획 삭제 완료','success');
    };
    setConfirmState({
      title: '주차 계획 전체 삭제',
      message: linkedCount > 0
        ? `주차 계획을 삭제합니다.\n배정된 ${linkedCount}개 티켓의 주차 연결도 모두 해제됩니다.`
        : '주차 계획을 삭제합니다.',
      confirmLabel: '삭제',
      destructive: true,
      onConfirm: () => { doClear(); },
    });
  }, [toast, milestones, data]);

  const handleRowClick    = useCallback((p)  => setSelectedProject(p), []);
  const handleCloseRegenerate = useCallback(()   => setRegenerateProject(null), []);

  const handleFieldSave = useCallback(async (project, fields) => {
    const today = kstDateStr();   // updated_at 은 한국 달력일 — 서버 RPC(append_project_history)와 같은 기준
    // 옵티미스틱: 로컬에 즉시 반영 (체감 지연 제거)
    setData(prev => prev.map(d => d.slug===project.slug ? {...d, ...fields, updated_at:today} : d));
    setSelectedProject(prev => prev && prev.slug===project.slug ? {...prev, ...fields, updated_at:today} : prev);
    setSaving(true);
    try {
      const { error } = await supabase.from(TABLE).update({ ...fields, updated_at:today }).eq('slug',project.slug);
      if (error) throw error;
      toast('저장 완료','success');
    } catch(err) {
      // 실패 → 직전 값으로 롤백 (project는 저장 전 스냅샷)
      const rollback = { updated_at: project.updated_at };
      Object.keys(fields).forEach(k => { rollback[k] = project[k]; });
      setData(prev => prev.map(d => d.slug===project.slug ? {...d, ...rollback} : d));
      setSelectedProject(prev => prev && prev.slug===project.slug ? {...prev, ...rollback} : prev);
      toast('저장 실패: '+friendlyError(err),'error');
    } finally { setSaving(false); }
  }, [toast]);

  const handleMemoSave = useCallback(async (project, memo) => {
    const today = kstDateStr();   // updated_at 은 한국 달력일 — 서버 RPC(append_project_history)와 같은 기준
    // 옵티미스틱: 즉시 반영, 실패 시 롤백
    setData(prev => prev.map(d => d.slug===project.slug ? {...d, memo, updated_at:today} : d));
    const { error } = await supabase.from(TABLE).update({ memo, updated_at:today }).eq('slug',project.slug);
    if (error) {
      setData(prev => prev.map(d => d.slug===project.slug ? {...d, memo:project.memo, updated_at:project.updated_at} : d));
      toast('메모 저장 실패','error'); return;
    }
    toast('메모 저장','success');
  }, [toast]);

  const handleBatchDelete = useCallback(async (slugs) => {
    // 능동(계약~정산) 상태는 일괄삭제에서 전부 제외 — 대량 작업의 실수 삭제 방지.
    // (개별 삭제가 필요하면 단일 '프로젝트 삭제' 버튼으로 슬러그 입력 후 force 삭제.)
    const protectedSkipped = slugs.filter(s => {
      const p = data.find(d => d.slug===s);
      return p && PROTECTED_DELETE_STATUSES.includes(p.current_status);
    });
    const targets = slugs.filter(s => {
      const p = data.find(d => d.slug===s);
      return p && !PROTECTED_DELETE_STATUSES.includes(p.current_status);
    });
    if (targets.length === 0) { toast(protectedSkipped.length ? `삭제 대상 없음 — 보호상태 ${protectedSkipped.length}건 제외됨` : '삭제할 프로젝트가 없습니다','info'); return; }
    if (protectedSkipped.length) toast(`보호상태(개발중·계약 등) ${protectedSkipped.length}건은 일괄삭제에서 제외됩니다`,'info');
    // 대상 목록을 보여주는 확인창 + 건수 입력 — 화면 밖 행이 섞여 삭제되는 사고 방지
    const titles = targets.map(s => { const p = data.find(d => d.slug===s); return `• ${p?.title || s}`; });
    const preview = titles.slice(0, 8).join('\n') + (titles.length > 8 ? `\n… 외 ${titles.length - 8}건` : '');
    const ok = await new Promise(resolve => setConfirmState({
      title: `프로젝트 ${targets.length}건 일괄 삭제`,
      message: `${preview}\n\nDB 레코드 + 포트폴리오 파일이 전부 제거되며 되돌릴 수 없습니다.`,
      confirmLabel: '삭제', destructive: true,
      confirmInput: { label: `확인을 위해 건수 ${targets.length} 를 입력하세요`, match: String(targets.length) },
      onConfirm: () => resolve(true), onCancel: () => resolve(false),
    }));
    if (!ok) return;
    setSaving(true);
    let success = 0, failSlugs = [];
    for (const slug of targets) {
      try {
        const { data:fnData, error:fnErr } = await supabase.functions.invoke('delete-portfolios', { body:{ slug } });
        if (fnErr) throw new Error(await edgeErrorMessage(fnErr));
        if (fnData?.cascade_enqueued === false) console.warn(`[batchDelete] ${slug} 캐스케이드 큐 적재 실패`, fnData.reqId);
        if (!fnData?.deleted) throw new Error(fnData?.reason || 'GitHub 파일 삭제 실패');
        if (!fnData?.db_updated) {
          const { error } = await supabase.from(TABLE).delete().eq('slug',slug);
          if (error) throw error;
        }
        success++;
      } catch (err) {
        failSlugs.push(slug);
        console.error(`[batchDelete] ${slug} 실패:`, err);
      }
    }
    setData(prev => prev.filter(d => !targets.includes(d.slug) || failSlugs.includes(d.slug)));
    setMilestones(prev => {
      const next = { ...prev };
      targets.forEach(s => { if (!failSlugs.includes(s)) delete next[s]; });
      return next;
    });
    setSaving(false);
    if (failSlugs.length === 0) toast(`${success}건 삭제 완료`,'success');
    else toast(`${success}건 삭제, ${failSlugs.length}건 실패: ${failSlugs.slice(0,3).join(', ')}${failSlugs.length>3?' …':''}`, failSlugs.length===targets.length?'error':'info');
  }, [data, toast]);

  const handleDelete = useCallback(async (project) => {
    setSaving(true);
    try {
      // 사람이 직접 누른 '프로젝트 삭제'는 의도적 행위 → force로 능동상태 보호(개발중 등)를 우회해
      // 4면(showcase·row·위시켓·홈페이지) 전부 삭제. (보호 트리거/가드는 스크립트·실수·직접삭제만 막음.)
      // 파일 → DB 순으로 함수가 책임짐. 실패 시 row 보존되어 재시도 가능.
      const { data:fnData, error:fnErr } = await supabase.functions.invoke('delete-portfolios', { body:{ slug:project.slug, force:true } });
      if (fnErr) throw new Error(await edgeErrorMessage(fnErr));
      if (!fnData?.deleted) throw new Error(fnData?.reason || 'GitHub 파일 삭제 실패');
      if (!fnData?.db_updated) {
        // 파일은 지워졌으나 DB row 삭제 실패 — force RPC로 명시적 fallback(보호 트리거 우회).
        const { error } = await supabase.rpc('delete_project_force', { p_slug: project.slug });
        if (error) throw error;
      }
      setData(prev => prev.filter(d => d.slug!==project.slug));
      setMilestones(prev => { const next = { ...prev }; delete next[project.slug]; return next; });
      setSelectedProject(null);
      toast(`프로젝트 삭제 완료 (${project.slug})`,'success');
      // 확인창이 약속한 '위시켓·홈페이지 카드 삭제'는 큐 적재에 달려 있다 — 실패·보존을 숨기지 않는다
      if (fnData.cascade_enqueued === false) toast(`⚠️ 위시켓·홈페이지 카드 삭제 큐 적재 실패 — 수동 정리 필요${fnData.reqId ? ` (req ${fnData.reqId})` : ''}`, 'error');
      if (fnData.showcase_kept) toast(`ℹ️ 다른 프로젝트가 참조 중이라 쇼케이스 파일은 보존됨${fnData.showcase_refs?.length ? `: ${fnData.showcase_refs.join(', ')}` : ''}`, 'info');
    } catch(err) { toast('삭제 실패: '+friendlyError(err),'error'); } finally { setSaving(false); }
  }, [toast]);

  // extra(선택, DevDoneModal): { fields:{deadline}, entry:{dev_done}, noteAdd, preFields:{free_maint_until} }
  //   preFields 는 상태 변경 RPC(append_project_history)가 다루지 않는 칸이라 먼저 따로 저장한다 — 실패하면 상태도 바꾸지 않음.
  const handleSave = useCallback(async (project, newStatus, note, extra = null) => {
    // '미팅 예정' 진입 가드 — 일정 없이/지난 일정으로 들어가면 자동 전환이 곧바로 되돌려(핑퐁) 상태가 꼬인다 (2026-09-18)
    if (newStatus === 'interview') {
      if (!project.meeting_at) { toast('미팅 일시를 먼저 등록하세요. 미팅 탭에서 미래 일정을 저장하면 자동으로 전환됩니다.', 'error'); return; }
      if (new Date(project.meeting_at) <= new Date()) { toast('등록된 미팅 시각이 이미 지났습니다. 미팅 탭에서 새 일시를 등록하세요.', 'error'); return; }
    }
    setSaving(true);
    try {
      if (extra?.preFields) {
        const { error } = await supabase.from(TABLE).update(extra.preFields).eq('slug', project.slug);
        if (error) throw error;
      }
      // 직거래가 '지원 완료'에서 미팅 기록 없이 바로 '미팅 완료'로 가면 이력에 그 사실을 남긴다 (meeting_at 없는 미팅 완료의 출처 표시)
      const skippedMeeting = newStatus === 'meeting_done' && project.current_status === 'applied' && !project.meeting_at;
      const baseNote = note || (skippedMeeting ? '미팅 기록 없이 완료 처리 (직거래)' : '');
      const entry = { status:newStatus, ...(extra?.entry || {}), note: extra?.noteAdd ? (baseNote ? `${baseNote} · ${extra.noteAdd}` : extra.noteAdd) : baseNote };
      if (newStatus==='meeting_done' && project.meeting_at) { entry.meeting_at=project.meeting_at; entry.meeting_type=project.meeting_type||null; }
      const fields = { current_status:newStatus, ...(extra?.fields || {}) };
      // 예정 시각 전에 완료 처리하면 미팅 시각을 지금으로 맞춤 — 완료 상태에 미래 일정이 남아 긴급표시/알림이 계속 뜨는 불일치 방지
      if (newStatus==='meeting_done' && project.meeting_at && new Date(project.meeting_at) > new Date()) fields.meeting_at = new Date().toISOString();
      // 개발 중 → 계약 논의 중 되돌리기: 착수일/마감일을 비워 시간기반 자동전환(won→in_progress)이 다시 끌어올리지 않게 한다.
      // (이 전이는 되돌리기 버튼으로만 발생 — 정방향 TRANSITION_TARGETS에는 in_progress→won 경로가 없음)
      if (project.current_status === 'in_progress' && newStatus === 'won') { fields.start_date = null; fields.deadline = null; }
      const row = await handleAppendHistory(project, [entry], fields);  // 서버 원자적 append + 권위행 반환
      if (!row) return;  // 실패 시 handleAppendHistory가 toast 처리
      const sm = STATUS_META[newStatus];
      toast(`${sm.emoji} ${project.slug} → ${sm.label}`,'success');
      const enteredWon = newStatus === 'won' && project.current_status !== 'won';
      if (enteredWon) {
        setSelectedProject(prev => prev ? row : prev);
        if (!milestonesSetupNeeded) {
          const existing = milestones[project.slug] || [];
          if (existing.length === 0) {
            handleCreateMilestonesFromTemplate(project.slug, 'web_standard');
          } else {
            toast('💡 기존 작업이 있어 템플릿 자동 생성을 건너뜁니다. 작업 탭 → 템플릿 버튼으로 직접 적용할 수 있습니다.', 'info');
          }
        }
      } else {
        setSelectedProject(null);
      }
    } catch(err) { toast('저장 실패: '+friendlyError(err),'error'); } finally { setSaving(false); }
  }, [toast, milestones, milestonesSetupNeeded, handleCreateMilestonesFromTemplate, handleAppendHistory]);

  const handleQuickAdd = useCallback(async (fields) => {
    setSaving(true);
    try {
      const { data:newRow, error } = await supabase.from(TABLE).insert([fields]).select().single();
      if (error) throw error;
      setData(prev => [newRow, ...prev]);
      toast(`✅ ${fields.title} 등록 완료`, 'success');
    } catch(err) { toast('등록 실패: '+err.message, 'error'); } finally { setSaving(false); }
  }, [toast]);

  const handleSort = useCallback((key) => {
    if (sortKey===key) setSortOrder(prev => prev==='desc'?'asc':'desc');
    else { setSortKey(key); setSortOrder('desc'); }
  }, [sortKey]);

  const milestoneStats = useMemo(() => {
    const stats = {};
    Object.entries(milestones).forEach(([slug, ms]) => {
      const list = ms || [];
      let done = 0;
      const weekSet = new Set();
      for (const m of list) {
        if (m.status === 'done') done++;
        if (m.week_number != null) weekSet.add(m.week_number);
      }
      stats[slug] = { total: list.length, done, uniqueWeeks: weekSet.size };
    });
    return stats;
  }, [milestones]);

  const avgWonDays = useMemo(() => {
    if (!data) return null;
    // won 단계 도달 이후 모든 프로젝트(contracted/in_progress/delivered/settled 포함) 평균
    const SECURED = ['won','in_progress','maintenance_free','maintenance_paid','delivered','settled'];
    const samples = [];
    data.forEach(d => {
      if (!SECURED.includes(d.current_status) || !d.created_at) return;
      if (isDirectContract(d)) return;  // 위시켓 리드타임 지표 — 직거래는 지원 단계가 형식상이라 제외 (2026-10-01)
      // 첫 won 엔트리 = 실제 상태 전환 시점. (.pop()이면 won 상태에서 매니저 배정 등
      // meta 이벤트가 status:'won'으로 추가될 때 그 날짜로 오염됨 — 2026-06-07 수정)
      const wonDate = (d.history||[]).find(h => h.status==='won')?.date;
      if (!wonDate) return;
      samples.push(daysBetween(d.created_at, wonDate));
    });
    if (samples.length === 0) return null;
    return { avg: Math.round(samples.reduce((a,b) => a+b, 0) / samples.length), n: samples.length };
  }, [data]);

  // 지원 → 미팅 평균: 지원일부터 첫 미팅 잡힐 때까지 (lead response 신호)
  // 미팅 도달한 모든 프로젝트가 대상 (현재 상태 무관, history에 interview 흔적이 있으면 포함)
  const avgInterviewDays = useMemo(() => {
    if (!data) return null;
    const samples = [];
    data.forEach(d => {
      if (!d.created_at) return;
      const interviewDate = (d.history||[]).find(h => h.status === 'interview')?.date;
      if (!interviewDate) return;
      samples.push(daysBetween(d.created_at, interviewDate));
    });
    if (samples.length === 0) return null;
    return { avg: Math.round(samples.reduce((a,b)=>a+b,0) / samples.length), n: samples.length };
  }, [data]);

  // 선택된 담당 필터가 현재 상태 필터에서 더 이상 유효하지 않으면(해당 단계에 배정 없음) 자동 해제
  useEffect(() => {
    if (!memberFilter || !data) return;
    const scoped = filter === 'all' ? data : data.filter(d => d.current_status === filter);
    const stillRelevant = scoped.some(d => assignRolesFor(filter).some(role => roleAppliesToRow(role, d) && d[role.field] === memberFilter));
    if (!stillRelevant) setMemberFilter('');
  }, [filter, memberFilter, data]);

  // 돌아온 화면의 스크롤 복원: 목록은 떠날 때 위치로, 처음 여는 화면·캘린더는 맨 위로 (데이터가 그려진 뒤에)
  const rk = routeKey(route);
  const notesNew = useNotesBadge(supabase, session?.user?.id, NOTES_ENABLED, route.name === 'notes');
  useLayoutEffect(() => {
    if (!data) return;
    window.scrollTo(0, rk === 'calendar' ? 0 : (scrollMem.current[rk] || 0));
  }, [rk, !!data]);
  // 창 제목 = 지금 화면 (설치한 앱 창 제목·브라우저 탭·방문 기록에서 구분되게)
  const projTitle = route.name === 'project' ? (data?.find(d => d.slug === route.slug)?.title || route.slug) : '';
  useEffect(() => {
    document.title = route.name === 'calendar' ? '캘린더 · 퍼스트핍 워크룸' : route.name === 'notes' ? '포스트잇 · 퍼스트핍 워크룸' : route.name === 'project' ? `${projTitle} · 퍼스트핍 워크룸` : '퍼스트핍 워크룸';
  }, [route.name, projTitle]);
  const openCalendarAt = (iso) => { const d = iso ? (isYmd(iso) ? iso : kstDateStr(new Date(iso))) : null; navigate(d ? { name:'calendar', date:d } : { name:'calendar' }); };

  if (!data) return <Loading />;

  // 사내 캘린더 route (#calendar) — 화면·저장은 calendar.jsx 가 담당, 여기서는 워크룸 데이터만 넘긴다
  if (route.name === 'calendar') {
    // 캘린더 헤더의 사용자 메뉴에서 여는 창(팀 관리·최근 삭제·단축키)도 여기서 그린다
    return (
      <>
      {showShortcuts && <ShortcutHelp onClose={() => setShowShortcuts(false)} />}
      {showTeamMgr && <TeamMgrModal members={teamMembers} projects={data} onClose={() => setShowTeamMgr(false)}
        onAdd={handleAddMember} onUpdate={handleUpdateMember} onDeactivate={handleDeactivateMember} />}
      {showDeleted && <DeletedProjectsModal onClose={() => setShowDeleted(false)} onRestored={loadData} toast={toast} />}
      <CalendarPage
        supabase={supabase}
        teamMembers={teamMembers}
        projects={data}
        currentMember={currentMember}
        securedStatuses={SECURED_STATUSES}
        isDirect={isDirectContract}
        initialDate={route.date}
        onBack={() => navigate({ name:'table' })}
        appNav={<AppBrand connected={connected} current="calendar" notesNew={notesNew} onGo={(name) => navigate({ name })} />}
        appRight={<>
          <button onClick={toggleTheme} title={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
            style={btn.secondary({ padding:'0.4rem 0.55rem', lineHeight:1, margin:0 })}>{theme === 'dark' ? '☀️' : '🌙'}</button>
          <UserMenu session={session} currentMember={currentMember} displayName={displayName} isAdmin={isAdmin}
            onTeamMgr={() => setShowTeamMgr(true)} onDeleted={() => setShowDeleted(true)}
            onShortcuts={() => setShowShortcuts(true)} onSignOut={signOutClean} />
        </>}
        onOpenProject={(slug) => { const p = data.find(d => d.slug === slug); navigate({ name:'table' }); if (p) setSelectedProject(p); }}
        onWishketMeeting={async ({ slug, action, date, time, end, type, memo, place, autoOut }) => {
          // 캘린더 '수주 미팅' — 프로젝트 탭과 같은 규칙(src/meeting.mjs)으로 프로젝트 미팅을 저장·삭제한다 (2026-11-23)
          const p = data.find(d => d.slug === slug); if (!p) { toast('프로젝트를 찾지 못했어요. 새로고침해 주세요','error'); return null; }
          const plan = action === 'delete' ? planMeetingDelete(p) : planMeetingSave(p, { iso: kstToIso(date, time), type, memo, place, endIso: end ? kstToIso(date, end) : null, autoOut });
          return handleAppendHistory(p, plan.entries, plan.fields);
        }}
      />
      </>
    );
  }

  // 포스트잇 route (#notes) — 화면·저장은 notes.jsx 가 담당. 상단은 워크룸 목록과 같다.
  if (route.name === 'notes') {
    return (
      <div>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        {showShortcuts && <ShortcutHelp onClose={() => setShowShortcuts(false)} />}
        {showTeamMgr && <TeamMgrModal members={teamMembers} projects={data} onClose={() => setShowTeamMgr(false)}
          onAdd={handleAddMember} onUpdate={handleUpdateMember} onDeactivate={handleDeactivateMember} />}
        {showDeleted && <DeletedProjectsModal onClose={() => setShowDeleted(false)} onRestored={loadData} toast={toast} />}
        <div className="fade-in app-top" style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1.25rem', flexWrap:'wrap', gap:'0.75rem', position:'relative', zIndex:50 }}>
          <AppBrand connected={connected} current="notes" onGo={(name) => navigate({ name })} />
          <div style={{ display:'flex', gap:8, alignItems:'center' }}>
            {/* 알림 설정 — 캘린더의 🔔 와 같은 창(calendar.jsx openPushSheet → push.mjs). 포스트잇 알림도 여기서 켜고 끈다 (2026-12-11) */}
            <button onClick={() => openPushSheet({ supabase, memberId: currentMember?.id || null, toast })} title="알림 설정" aria-label="알림 설정"
              style={btn.secondary({ padding:'0.4rem 0.55rem', lineHeight:1 })}>🔔</button>
            <button onClick={toggleTheme} title={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
              style={btn.secondary({ padding:'0.4rem 0.55rem', lineHeight:1 })}>{theme === 'dark' ? '☀️' : '🌙'}</button>
            <UserMenu session={session} currentMember={currentMember} displayName={displayName} isAdmin={isAdmin}
              onTeamMgr={() => setShowTeamMgr(true)} onDeleted={() => setShowDeleted(true)}
              onShortcuts={() => setShowShortcuts(true)} onSignOut={signOutClean} />
          </div>
        </div>
        <NotesPage supabase={supabase} teamMembers={teamMembers} userId={session?.user?.id} toast={toast} />
      </div>
    );
  }

  // Project view route
  if (route.name === 'project') {
    const proj = data.find(d => d.slug === route.slug);
    return (
      <div>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        <ConfirmModal state={confirmState} onCancel={() => { confirmState?.onCancel?.(); setConfirmState(null); }} />
        <ProjectView
          project={proj}
          onAppendHistory={handleAppendHistory}
          milestones={milestones[route.slug] || []}
          setupNeeded={milestonesSetupNeeded}
          teamMembers={teamMembers}
          saving={saving}
          onUpdate={handleMilestoneUpdate}
          onDelete={handleMilestoneDelete}
          onAdd={handleMilestoneAdd}
          onBulkAdd={handleMilestoneBulkAdd}
          onReorder={handleMilestoneReorder}
          onCreateFromTemplate={handleCreateMilestonesFromTemplate}
          onBulkCreateWeekly={handleBulkCreateWeekly}
          onClearWeeklyPlan={handleClearWeeklyPlan}
          onBackfillAssignees={handleBackfillAssignees}
          onRequestConfirm={setConfirmState}
          onFieldSave={handleFieldSave}
          onBack={() => navigate({ name:'table' })}
        />
      </div>
    );
  }

  const counts = { total:data.length };
  STATUS_ORDER.forEach(s => counts[s]=data.filter(d=>d.current_status===s).length);
  const appliedOrBeyond = data.filter(d=>d.current_status!=='generated').length;
  // 수주 = won 이후 모든 단계. 한 번 수주된 이상 진행 단계와 무관하게 카운트.

  // 수주율 분모 = "미팅을 거친 모든 프로젝트" (interview, meeting_done, 또는 수주 후 단계)
  const wonCount = data.filter(d => SECURED_STATUSES.includes(d.current_status)).length;
  // 전환율은 위시켓 건만 — 직거래는 미팅 없이 수주로 갈 수 있어 분자만 부풀린다. 수주대금(wonCount)은 직거래 포함.
  const wkData = data.filter(d => !isDirectContract(d));
  // 서버 집계(convStats)가 있으면 그것을 쓴다 — 미팅 후 미선정으로 자동정리된 row 가 분모에서 빠지는 생존자 편향 제거
  // (실측 2026-10-01: 라이브만 86.7% → 삭제분 포함 60.9%). 없으면 라이브 row 로 대체(status 기준, 편향 있음).
  const liveWon = wkData.filter(d => SECURED_STATUSES.includes(d.current_status)).length;
  const liveReached = wkData.filter(d => MEETING_REACHED_STATUSES.includes(d.current_status)).length;
  const wkWonCount = convStats ? convStats.secured : liveWon;
  const meetingReachedCount = convStats ? convStats.reached : liveReached;
  const winRate = meetingReachedCount > 0 ? ((wkWonCount/meetingReachedCount)*100).toFixed(1) : '0.0';
  const convSince = convStats?.since ? kstDateStr(new Date(convStats.since)) : null;
  const convTitle = convStats
    ? `'미팅 완료' 이상을 한 번이라도 거친 건 대비 수주(계약 논의 중 이상) 비율.\n미선정으로 삭제된 건도 삭제 직전 이력으로 집계 (삭제분 ${convStats.reached_deleted}건 중 수주 ${convStats.secured_deleted}건, 삭제된 '계약 논의 중'은 실패로 봄).\n직계약 제외 · ${convSince} 이후 삭제분부터 (그 이전 삭제 기록 없음).`
    : `'미팅 완료' 이후 단계에 도달한 건 대비 수주 성공 비율.\n아직 미팅 전인 '미팅 예정'은 분모에서 제외됩니다.\n※ 삭제분 집계를 불러오지 못해 살아있는 건만 계산 — 실제보다 높게 나올 수 있습니다.`;

  const now = new Date();
  // 이번 주(한국 시간, 일요일 시작) 남은 미팅 — 이미 끝난 미팅·지난 시각은 제외 (2026-09-20)
  const weekEndKst = (() => {
    const t = new Date(`${kstDateStr()}T00:00:00+09:00`);
    t.setDate(t.getDate() + (7 - t.getUTCDay() % 7));   // 다음 일요일 0시 KST
    return t;
  })();
  const thisWeekMeetings = data.filter(d => d.current_status === 'interview' && d.meeting_at
    && new Date(d.meeting_at) >= now && new Date(d.meeting_at) < weekEndKst);
  const staleCount = data.filter(d => d.current_status==='applied' && d.created_at && daysBetween(d.created_at,now)>=30).length;
  const activeMembers = teamMembers.filter(m => m.is_active);

  return (
    <VisitCtx.Provider value={visitData}>
    <div>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <ConfirmModal state={confirmState} onCancel={() => { confirmState?.onCancel?.(); setConfirmState(null); }} />
      {showShortcuts && <ShortcutHelp onClose={() => setShowShortcuts(false)} />}
      {selectedProject && (
        <StatusModal
          key={selectedProject.slug}
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
          onSave={handleSave}
          onFieldSave={handleFieldSave}
          onAppendHistory={handleAppendHistory}
          meetingLoc={meetingLoc}
          onDelete={handleDelete}
          saving={saving}
          teamMembers={teamMembers}
          milestones={milestones[selectedProject.slug]||[]}
          milestonesSetupNeeded={milestonesSetupNeeded}
          onMilestoneUpdate={handleMilestoneUpdate}
          onMilestoneDelete={handleMilestoneDelete}
          onMilestoneAdd={handleMilestoneAdd}
          onMilestoneReorder={handleMilestoneReorder}
          onCreateFromTemplate={handleCreateMilestonesFromTemplate}
          onBulkCreateWeekly={handleBulkCreateWeekly}
          onClearWeeklyPlan={handleClearWeeklyPlan}
          onOpenProjectView={(slug) => navigate({ name:'project', slug })}
          onRequestConfirm={setConfirmState}
          onBackfillAssignees={handleBackfillAssignees}
        />
      )}
      {showQuickAdd && (
        <QuickAddModal
          onClose={() => setShowQuickAdd(false)}
          onAdd={handleQuickAdd}
          saving={saving}
        />
      )}
      {showTeamMgr && (
        <TeamMgrModal
          members={teamMembers}
          projects={data}
          onClose={() => setShowTeamMgr(false)}
          onAdd={handleAddMember}
          onUpdate={handleUpdateMember}
          onDeactivate={handleDeactivateMember}
        />
      )}
      {showDeleted && (
        <DeletedProjectsModal
          onClose={() => setShowDeleted(false)}
          onRestored={loadData}
          toast={toast}
        />
      )}

      {/* Header */}
      <div className="fade-in app-top" style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1.25rem', flexWrap:'wrap', gap:'0.75rem', position:'relative', zIndex:50 }}>
        {CAL_ENABLED ? <AppBrand connected={connected} current="table" notesNew={notesNew} onGo={(name) => navigate({ name })} /> : (
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <h1 style={{ fontSize:'1.45rem', fontWeight:700, letterSpacing:'-0.02em' }}>퍼스트핍 워크룸</h1>
            <LiveDot connected={connected} />
          </div>)}
        <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
          <button onClick={() => setShowQuickAdd(true)}
            style={btn.primary({ padding:'0.4rem 0.85rem', display:'flex', alignItems:'center', gap:4 })}>＋ 등록</button>
          <button onClick={() => setShowDeleted(true)} title="최근 삭제 (복원)"
            style={btn.secondary({ padding:'0.4rem 0.55rem', lineHeight:1 })}>🗑</button>
          <button onClick={toggleTheme} title={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
            style={btn.secondary({ padding:'0.4rem 0.55rem', lineHeight:1 })}>
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <UserMenu
            session={session}
            currentMember={currentMember}
            displayName={displayName}
            isAdmin={isAdmin}
            onTeamMgr={() => setShowTeamMgr(true)}
            onDeleted={() => setShowDeleted(true)}
            onShortcuts={() => setShowShortcuts(true)}
            onSignOut={signOutClean}
          />
        </div>
      </div>

      {/* DB 설정 배너 */}
      {teamSetupNeeded && <DBSetupBanner />}

      {/* 오늘 요약 — 팀·내 근무지, 팀과 다른 팀원, 오늘 일정. 누르면 캘린더 그 날 (2026-11-04) */}
      {CAL_ENABLED && <CalendarToday supabase={supabase} teamMembers={teamMembers} projects={data} currentMember={currentMember}
        securedStatuses={SECURED_STATUSES} isDirect={isDirectContract} onOpen={openCalendarAt} />}

      {/* 내 담당 프로젝트 — 수주 후 작업 페이지 바로가기 */}
      {currentMember && (() => {
        const myProjects = data.filter(d =>
          ACTIVE_WORK.includes(d.current_status) && d.assigned_manager === currentMember.id
        ).sort((a, b) => {
          // 개발 중(in_progress) 먼저, 계약 논의 중(won) 나중
          const pa = a.current_status === 'in_progress' ? 0 : 1;
          const pb = b.current_status === 'in_progress' ? 0 : 1;
          if (pa !== pb) return pa - pb;
          if (pa === 0) {
            // 개발 중끼리는 마감 가까운 순 (마감 미지정은 맨 뒤)
            const da = a.deadline ? new Date(a.deadline).getTime() : Infinity;
            const db = b.deadline ? new Date(b.deadline).getTime() : Infinity;
            return da - db;
          }
          return 0; // 계약 논의 중끼리는 기존 순서 유지 (stable sort)
        });
        if (myProjects.length === 0) return null;
        return (
          <div className="fade-in" style={{ marginBottom:'1rem' }}>
            <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginBottom:6, fontWeight:500 }}>
              내 담당 프로젝트
            </div>
            <div style={{ display:'flex', gap:8, overflowX:'auto', paddingBottom:4 }}>
              {myProjects.map(p => {
                const meta = STATUS_META[p.current_status]||{};
                const stat = milestoneStats[p.slug] || { total:0, done:0, uniqueWeeks:0 };
                // 전체 주차: 완료일(deadline)이 진행률의 기준 — 착수·마감일에서 산출해 완료일 연장을 즉시 반영한다.
                // weekly_plan/마일스톤 주차는 한 번 생성되면 고정되는 스냅샷(내용 표시용)이라, 완료일이 없을 때만 폴백으로 쓴다.
                const totalWeeks = (p.start_date && p.deadline)
                  ? totalWeeksBetween(p.start_date, p.deadline)
                  : ((Array.isArray(p.weekly_plan) && p.weekly_plan.length > 0 ? p.weekly_plan.length : 0) || stat.uniqueWeeks);
                const curWeek = getCurrentWeek(p.start_date);
                const hasSchedule = totalWeeks > 0 && p.start_date;
                const weekPct = hasSchedule ? (curWeek != null ? Math.min(Math.round((curWeek / totalWeeks) * 100), 100) : 0) : -1;
                const overdue = hasSchedule && curWeek != null && curWeek > totalWeeks;
                const isBeforeStartDate = hasSchedule && curWeek == null;
                return (
                  <div key={p.slug} role="button" tabIndex={0}
                    aria-label={`${meta.label} - ${p.title||p.slug}${hasSchedule && curWeek != null ? `, ${overdue ? '일정 초과' : `${curWeek}/${totalWeeks}주차`}` : ''}`}
                    onClick={() => navigate({ name:'project', slug:p.slug })}
                    onKeyDown={e => { if (e.key==='Enter' || e.key===' ') { e.preventDefault(); navigate({ name:'project', slug:p.slug }); } }}
                    style={{
                      flex:'1 1 180px', minWidth:180, maxWidth:320, padding:'0.6rem 0.8rem', borderRadius:10,
                      background:'var(--surface)', border:`1px solid ${meta.color}33`,
                      cursor:'pointer', transition:'all 0.15s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor=meta.color+'88'; e.currentTarget.style.transform='translateY(-1px)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor=meta.color+'33'; e.currentTarget.style.transform='none'; }}>
                    <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:4 }}>
                      <span style={{ padding:'0.1rem 0.4rem', borderRadius:4, fontSize:'0.7rem', fontWeight:600, background:meta.color+'25', color:meta.color }}>{meta.emoji} {meta.label}</span>
                    </div>
                    <div style={{ fontSize:'0.8rem', fontWeight:600, color:'var(--text)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{p.title||p.slug}</div>
                    {weekPct >= 0 && (
                      <div style={{ marginTop:6, display:'flex', flexDirection:'column', gap:4 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                          <span style={{ fontSize:'0.65rem', color:'var(--text2)', width:14, flexShrink:0 }} aria-hidden="true">📅</span>
                          <div role="progressbar" aria-label="주차 진행률" aria-valuenow={weekPct} aria-valuemin={0} aria-valuemax={100} style={{ flex:1, height:4, borderRadius:2, background:'var(--surface2)', overflow:'hidden' }}>
                            <div style={{ width:weekPct+'%', height:'100%', borderRadius:2, background:overdue?'var(--red)':weekPct===100?'var(--green)':meta.color, transition:'width 0.3s' }} />
                          </div>
                          <span style={{ fontSize:'0.65rem', color:overdue?'var(--red)':'var(--text2)', flexShrink:0, fontWeight:overdue?600:400 }}>{isBeforeStartDate ? '착수 전' : overdue ? `⚠ ${curWeek}/${totalWeeks}주` : `${curWeek}/${totalWeeks}주`}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* 주간 알림 */}
      {(thisWeekMeetings.length>0||staleCount>0) && (
        <div className="fade-in" style={{ display:'flex', gap:'0.6rem', marginBottom:'1rem', flexWrap:'wrap' }}>
          {thisWeekMeetings.length>0 && (
            <div style={{ flex:'1 1 0', minWidth:0, padding:'0.5rem 0.8rem', borderRadius:8, background:'var(--surface-warning-soft)', border:'1px solid var(--surface-warning-mid)', fontSize:'0.8rem', color:'var(--yellow)', display:'flex', alignItems:'center', gap:6, flexWrap:'wrap' }}>
              <span style={{ fontWeight:600, flexShrink:0 }}>📅 이번 주 남은 미팅 {thisWeekMeetings.length}건</span>
              <span style={{ fontSize:'0.8rem', color:'var(--text2)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', minWidth:0, flex:1 }}>{thisWeekMeetings.map((m, i) => (
                <React.Fragment key={m.slug}>{i > 0 && ', '}<button type="button" className="cal-link" onClick={() => openCalendarAt(m.meeting_at)} title={`캘린더에서 ${formatMeetingAt(m.meeting_at)} 보기`}>{(m.title||m.slug).substring(0,15)}</button></React.Fragment>))}</span>
            </div>
          )}
          {staleCount>0 && (
            <div onClick={() => { setFilter('applied'); setSortKey('created_at'); setSortOrder('asc'); }} style={{ flexShrink:0, padding:'0.5rem 0.8rem', borderRadius:8, background:'var(--surface-danger-soft)', border:'1px solid var(--surface-danger-mid)', fontSize:'0.8rem', color:'var(--red)', cursor:'pointer', display:'flex', alignItems:'center', gap:6 }}>
              ⏰ 30일+ 무응답 {staleCount}건
            </div>
          )}
        </div>
      )}

      {/* 필터 바 (검색·상태·담당·기간) — 표 스크롤 시 블록 전체가 상단 sticky로 고정 */}
      <div ref={filterBarRef} className="fade-in delay-1" style={{ position:isMobile?'static':'sticky', top:0, background:'var(--bg)', zIndex:5, padding:'0.5rem 0', marginBottom:'1rem' }}>
      <div style={{ display:'flex', gap:'0.6rem', marginBottom:'0.5rem', flexWrap:'wrap', alignItems:'center' }}>
        <input ref={searchRef} type="text" placeholder="제목·슬러그·메모 검색 (/)" value={search} onChange={e => setSearch(e.target.value)}
          style={{ padding:'0.4rem 0.75rem', borderRadius:8, border:'1px solid var(--border)', background:'var(--surface2)', color:'var(--text)', fontSize:'0.8rem', flex:'1 1 180px', minWidth:180, maxWidth:280, outline:'none' }}
          onFocus={e => e.target.style.borderColor='var(--accent)'}
          onBlur={e  => e.target.style.borderColor='var(--border)'} />
        <FilterTabs active={filter} onChange={setFilter} counts={counts} />
      </div>

      {/* 담당 필터(좌) + 기간 필터(우) — 한 줄. 담당 pills는 현재 상태에 배정 있는 담당만, 없으면 숨김.
          기간 버튼은 항상 표시(담당이 숨겨져도). */}
      <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center' }}>
        {activeMembers.length > 0 && (() => {
          const scoped = filter === 'all' ? data : data.filter(d => d.current_status === filter);
          const counts = {};
          scoped.forEach(d => assignRolesFor(filter).forEach(role => {
            if (!roleAppliesToRow(role, d)) return;
            const id = d[role.field]; if (id) counts[id] = (counts[id]||0) + 1;
          }));
          const relevant = activeMembers.filter(m => counts[m.id] > 0);
          if (relevant.length === 0) return null;
          return (
          <div className={isMobile ? 'hscroll' : undefined} style={{ display:'flex', gap:8, alignItems:'center', flex:isMobile?'1 1 100%':'0 1 auto', minWidth:0 }}>
            <span style={{ fontSize:'0.8rem', color:'var(--text2)', flexShrink:0 }}>담당:</span>
            <button onClick={() => setMemberFilter('')} style={{
              padding:'0.25rem 0.65rem', borderRadius:20, cursor:'pointer',
              border:!memberFilter?'1px solid var(--accent)':'1px solid transparent',
              background:!memberFilter?'color-mix(in srgb, var(--accent) 19%, transparent)':'var(--surface2)',
              color:!memberFilter?'var(--accent)':'var(--text2)',
              fontSize:'0.8rem', fontWeight:!memberFilter?600:400,
            }}>전체</button>
            {relevant.map(m => {
              const sel = memberFilter===m.id;
              const cnt = counts[m.id];
              return (
                <button key={m.id} onClick={() => setMemberFilter(sel?'':m.id)} style={{
                  padding:'0.25rem 0.6rem 0.25rem 0.3rem', borderRadius:20, cursor:'pointer',
                  border:sel?`1px solid ${m.color}`:'1px solid transparent',
                  background:sel?m.color+'30':'var(--surface2)',
                  display:'inline-flex', alignItems:'center', gap:5,
                }}>
                  <MemberAvatar member={m} size={16} />
                  <span style={{ fontSize:'0.8rem', fontWeight:sel?600:400, color:sel?m.color:'var(--text2)' }}>{m.name}</span>
                  {cnt>0 && <span style={{ fontSize:'0.8rem', color:sel?m.color:'var(--text2)', opacity:0.8 }}>{cnt}</span>}
                </button>
              );
            })}
          </div>
          );
        })()}
      </div>
      </div>

      {/* 테이블 */}
      <div className="fade-in delay-2" style={{ marginBottom:'1.75rem' }}>
        <ProjectTable
          data={data} filter={filter} search={search}
          onRowClick={handleRowClick} sortKey={sortKey} sortOrder={sortOrder} onSort={handleSort}
          onBatchDelete={handleBatchDelete} onMemoSave={handleMemoSave}
          memberFilter={memberFilter} teamMembers={teamMembers}
          milestones={milestones}
          milestonesSetupNeeded={milestonesSetupNeeded}
          onQuickApplyTemplate={handleCreateMilestonesFromTemplate}
          onOpenProject={(slug) => navigate({ name:'project', slug })}
          onOpenCalendar={CAL_ENABLED ? openCalendarAt : null}
          onAddNew={() => setShowQuickAdd(true)}
          onResetFilters={() => { setFilter('all'); setSearch(''); setMemberFilter(''); }}
        />
      </div>

      {/* KPI 바 (상시 노출) */}
      {(() => {
        const wonBudgetTotal = data.filter(d=>SECURED_STATUSES.includes(d.current_status)).reduce((sum,d)=>sum+projectNet(d),0);
        const inProg = SECURED_STATUSES.reduce((s,k)=>s+(counts[k]||0),0);
        const kpiStyle = { flex:'1 1 0', minWidth:'fit-content', display:'flex', alignItems:'center', justifyContent:'center', gap:6, padding:'0.45rem 0.85rem', borderRadius:8, background:'var(--surface)', border:'1px solid var(--border)', fontSize:'0.8rem', whiteSpace:'nowrap' };
        const numStyle = (color) => ({ fontWeight:700, fontSize:'0.95rem', color });
        return (
          <div className="fade-in delay-2" style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:'1rem' }}>
            <div style={kpiStyle} title={convTitle}>
              <span style={{ color:'var(--text2)' }}>미팅 → 수주 전환율</span>
              <span style={numStyle('var(--green)')}>{winRate}%</span>
              <span style={{ color:'var(--text2)', fontSize:'0.8rem' }}>({wkWonCount}/{meetingReachedCount}{convStats ? '' : ' · 라이브만'})</span>
            </div>
            {wonBudgetTotal > 0 && (
              <div style={kpiStyle} title="위시켓 수수료(지원가 500만 이하 25% / 초과 20%) 차감 후 실지급 대금 합산 (부가세 제외)">
                <span style={{ color:'var(--text2)' }}>수주대금</span>
                <span style={numStyle('var(--green)')}>{fmtManwon(wonBudgetTotal)}만원</span>
              </div>
            )}
            {inProg > 0 && (
              <div style={kpiStyle}>
                <span style={{ color:'var(--text2)' }}>진행 중</span>
                <span style={numStyle('var(--accent2)')}>{inProg}건</span>
              </div>
            )}
            {avgInterviewDays && (
              <div style={kpiStyle} title="지원일 → '미팅 예정' 상태로 전환된 날까지의 평균 일수.&#10;즉 클라이언트 회신·미팅 일정 확정 시점 기준 (lead 응답 속도).&#10;※ 사용자가 status 갱신을 늦게 하면 실제보다 길게 집계됩니다.">
                <span style={{ color:'var(--text2)' }}>지원 → 미팅 잡힘</span>
                <span style={numStyle('var(--blue)')}>평균 {avgInterviewDays.avg}일</span>
                <span style={{ color:'var(--text2)', fontSize:'0.8rem' }}>({avgInterviewDays.n}건)</span>
              </div>
            )}
          </div>
        );
      })()}

      {/* 통계 상세 */}
      <div style={{ marginBottom:'1.5rem' }}>
        <button onClick={() => setShowStats(prev=>!prev)} style={{
          display:'flex', alignItems:'center', gap:6, background:'none', border:'none',
          color:'var(--text2)', cursor:'pointer', fontSize:'0.85rem', fontWeight:500, padding:'0.4rem 0',
        }}>
          <span style={{ transition:'transform 0.2s', transform:showStats?'rotate(90deg)':'rotate(0)', display:'inline-block' }}>&#9654;</span>
          상세 통계 {showStats?'':'(지원 퍼널 · 월별 수주 · 예산 구간별 전환율)'}
        </button>
        {showStats && (
          <div style={{ animation:'fadeIn 0.25s ease-out' }}>
            {(() => {
              const wonBudgetTotal = data.filter(d=>SECURED_STATUSES.includes(d.current_status)).reduce((sum,d)=>sum+projectNet(d),0);
              const wonBudgetStr = wonBudgetTotal>0?fmtManwon(wonBudgetTotal)+'만원':'—';
              return (
                <div style={{ display:'flex', gap:'0.75rem', flexWrap:'wrap', marginTop:'0.75rem', marginBottom:'1rem' }}>
                  <StatCard title="총 프로젝트" value={data.length} sub={`생성 ${counts.generated||0} / 지원 ${appliedOrBeyond}`} delay={1} />
                  <StatCard title="미팅 → 수주 전환율" value={`${winRate}%`} sub={convStats ? `${wkWonCount} / ${meetingReachedCount} · 삭제분 ${convStats.reached_deleted}건 포함 · 위시켓 건` : `${wkWonCount} / ${meetingReachedCount} · 라이브만 · 위시켓 건`} color="var(--green)" delay={1} />
                  <StatCard title="수주대금" value={wonBudgetStr} sub={`${wonCount}건 합산 · 수수료 차감 (부가세 제외)`} color="var(--green)" delay={1} />
                  <StatCard title="진행 중" value={SECURED_STATUSES.reduce((s,k)=>s+(counts[k]||0),0)}
                    sub={SECURED_STATUSES.map(k=>counts[k]>0?`${STATUS_META[k].label} ${counts[k]}`:'').filter(Boolean).join(' · ')||'없음'} color="var(--accent2)" delay={1} />
                  {avgInterviewDays && <StatCard title="지원 → 미팅 잡힘" value={`평균 ${avgInterviewDays.avg}일`} sub={`${avgInterviewDays.n}건 (미팅 예정 전환 시점 기준)`} color="var(--blue)" delay={1} />}
                  {avgWonDays!==null && <StatCard title="지원 → 수주" value={`평균 ${avgWonDays.avg}일`} sub={`${avgWonDays.n}건 기준 (전체 사이클 · 위시켓 건)`} color="var(--blue)" delay={1} />}
                </div>
              );
            })()}
            <FunnelAnalysis data={data} />
            {SHOW_LOST_REASONS && <LostReasonsCard session={session} />}
            <MonthlyChart data={data} convStats={convStats} />
            <BudgetAnalysis data={data} convStats={convStats} />
          </div>
        )}
      </div>

      <div style={{ textAlign:'center', padding:'1rem 0', color:'var(--text2)', fontSize:'0.8rem' }}>
        퍼스트핍 워크룸
      </div>
    </div>
    </VisitCtx.Provider>
  );
}

// ─── QuickAddModal ───
// ─── 슬러그 자동 생성 — `YYMMDD_영문-케밥` (배포 폴더명·전 시스템 조인 키. 등록 후 변경 불가) (2026-09-18) ───
// 한글은 국어의 로마자 표기법(2000) 단순 매핑으로 음절 단위 변환. 외부 API 없이 즉시 생성.
const RR_INITIALS = ['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'];
const RR_MEDIALS  = ['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'];
const RR_FINALS   = ['','k','k','k','n','n','n','t','l','k','m','l','l','l','p','l','m','p','p','t','t','ng','t','t','k','t','p','t'];
const SLUG_STOPWORDS = new Set(['개발','구축','제작','리뉴얼','의뢰','요청','및','작업','프로젝트','건','관련','용','위한','위해']);
// 자주 쓰는 외래어는 발음 로마자(hompeiji) 대신 원어 철자로 — 기존 슬러그 관례(homepage, saas, platform…)와 맞춤
const SLUG_LOANWORDS = { '홈페이지':'homepage','웹사이트':'website','사이트':'site','시스템':'system','플랫폼':'platform','앱':'app','어플':'app','웹':'web',
  '쇼핑몰':'shopping-mall','챗봇':'chatbot','렌탈':'rental','서비스':'service','솔루션':'solution','모바일':'mobile','데이터':'data','마케팅':'marketing',
  '디자인':'design','커뮤니티':'community','대시보드':'dashboard','포털':'portal','마켓플레이스':'marketplace','콘텐츠':'content','컨텐츠':'content',
  '온라인':'online','스토어':'store','매칭':'matching','키오스크':'kiosk','에이전트':'agent','블로그':'blog','랜딩':'landing','페이지':'page' };
const SLUG_RE = /^\d{6}_[a-z0-9]+(-[a-z0-9]+)*$/;
const SLUG_BODY_MAX = 40;
function romanizeToken(tk) {
  let out = '';
  for (const ch of tk) {
    const code = ch.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) {
      const i = code - 0xAC00;
      out += RR_INITIALS[Math.floor(i / 588)] + RR_MEDIALS[Math.floor((i % 588) / 28)] + RR_FINALS[i % 28];
    } else if (/[a-z0-9]/i.test(ch)) out += ch.toLowerCase();
  }
  return out;
}
// 제목 → 케밥 본문(날짜 접두어 제외). 불용어 제거 후 앞 4단어, 최대 40자
function slugBodyFromTitle(title) {
  const tokens = String(title || '').normalize('NFC').split(/[^0-9A-Za-z가-힣]+/).filter(Boolean);
  const words = [];
  for (const tk of tokens) {
    if (SLUG_STOPWORDS.has(tk)) continue;
    const r = SLUG_LOANWORDS[tk] || romanizeToken(tk);
    if (r) words.push(r);
    if (words.length >= 4) break;
  }
  return words.join('-');
}
// 직접 수정 입력값 정규화: 소문자·숫자·하이픈만, 하이픈 연속/양끝 제거
const normalizeSlugBody = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-/, '');
const slugDatePrefix = () => kstDateStr().replace(/-/g, '').slice(2);   // '2026-09-18' → '260918'

function QuickAddModal({ onClose, onAdd, saving }) {
  const trapRef = useFocusTrap();
  const [url, setUrl]     = useState('');
  const [title, setTitle] = useState('');
  const [budget, setBudget] = useState('');
  // 직계약 — 기본 체크(빠른 등록은 주로 직거래용). 해제하면 위시켓 건이므로 공고 URL 이 필수가 된다.
  // 위시켓 공고 URL 을 입력하면 자동으로 해제(사용자가 체크를 직접 만진 뒤엔 건드리지 않음) — 위시켓 건을
  // 직계약으로 잘못 등록하면 자동정리 영구 보호·수수료 미적용·통계 제외가 한꺼번에 어긋나므로. (2026-10-01)
  const [direct, setDirect] = useState(true);
  const [directTouched, setDirectTouched] = useState(false);
  const isWishketUrl = WISHKET_PROJECT_URL_RE.test(url);
  const urlInvalid = !direct && !isWishketUrl;   // 위시켓 건인데 공고 id 가 뽑히는 URL 이 아님
  const handleUrlChange = (v) => { setUrl(v); if (!directTouched && WISHKET_PROJECT_URL_RE.test(v)) setDirect(false); };
  const [manualSlug, setManualSlug] = useState(false);   // 직접 수정 모드
  const [slugBody, setSlugBody] = useState('');          // 직접 수정 모드의 본문
  const [slugErr, setSlugErr] = useState('');

  useEffect(() => {
    const handler = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const prefix = slugDatePrefix();
  const wishketId = (url.match(/\/project\/(\d+)/) || [])[1] || null;
  // 자동 생성 본문: 제목 로마자 케밥 + (URL 있으면) -w공고번호. 제목에서 아무것도 못 뽑으면 manual-난수
  const autoBody = useMemo(() => {
    let base = slugBodyFromTitle(title);
    if (wishketId) base = base ? `${base}-w${wishketId}` : `w${wishketId}`;
    if (!base) base = `manual-${Math.random().toString(36).slice(2, 6)}`;
    return base.slice(0, SLUG_BODY_MAX).replace(/-+$/, '');
  }, [title, wishketId]);
  const body = manualSlug ? slugBody : autoBody;
  const fullSlug = `${prefix}_${body}`;
  const slugValid = SLUG_RE.test(fullSlug) && body.length <= SLUG_BODY_MAX;

  const handleBudgetChange = (val) => {
    const digits = val.replace(/[^0-9]/g,'');
    setBudget(digits ? Number(digits).toLocaleString('ko-KR') : '');
  };

  // 저장 전 중복 확인 — 같은 슬러그가 있으면 -2, -3 … 접미어. 자동 모드에서만 (직접 수정은 사용자 의도 존중 → 오류로 안내)
  const resolveUniqueSlug = async (slug) => {
    const { data:rows, error } = await supabase.from(TABLE).select('slug').like('slug', `${slug}%`);
    if (error) throw error;
    const taken = new Set((rows || []).map(r => r.slug));
    if (!taken.has(slug)) return slug;
    if (manualSlug) return null;
    for (let n = 2; n < 100; n++) { const c = `${slug}-${n}`; if (!taken.has(c)) return c; }
    return null;
  };

  const handleSubmit = async () => {
    if (!slugValid || !title.trim() || saving) return;
    setSlugErr('');
    let slug;
    try { slug = await resolveUniqueSlug(fullSlug); }
    catch (e) { setSlugErr('슬러그 중복 확인 실패: ' + friendlyError(e)); return; }
    if (!slug) { setSlugErr('이미 존재하는 슬러그입니다. 다른 값으로 수정하세요.'); setManualSlug(true); setSlugBody(body); return; }
    const today = kstDateStr();
    const budgetVal = budget ? budget+'만원' : null;   // 편집 모달과 같은 형식(콤마 포함)으로 저장
    await onAdd({
      slug,
      title: title.trim(),
      budget: budgetVal,
      wishket_url: url.trim()||null,
      direct_contract: direct,
      current_status: 'applied',
      // created_at은 DB DEFAULT now()로 시각까지 자동 기록 (오버라이드 금지 — 정렬 정밀도 보존)
      updated_at: today,
      history: [{ status:'applied', date:today, note:`대시보드에서 등록 (${direct ? '직계약' : '위시켓'})` }],
    });
    onClose();
  };

  const inputS = { width:'100%', padding:'0.55rem 0.75rem', borderRadius:8, border:'1px solid var(--border)', background:'var(--surface2)', color:'var(--text)', fontSize:'0.85rem', outline:'none' };
  const canSubmit = slugValid && title.trim() && !urlInvalid && !saving;
  const focusOn  = e => e.target.style.borderColor='var(--accent)';
  const focusOff = e => e.target.style.borderColor='var(--border)';

  return (
    <div onClick={onClose} style={{ position:'fixed', inset:0, background:'var(--overlay)', backdropFilter:'blur(4px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1100 }}>
      <div ref={trapRef} role="dialog" aria-modal="true" onClick={e => e.stopPropagation()} style={{
        background:'var(--surface)', borderRadius:16, width:'100%', maxWidth:440,
        border:'1px solid var(--border)', animation:'slideUp 0.25s ease-out',
        boxShadow:'0 20px 60px var(--shadow)',
      }}>
        <div style={{ padding:'1.25rem 1.5rem', borderBottom:'1px solid var(--border)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div style={{ fontWeight:700, fontSize:'1rem' }}>프로젝트 빠른 등록</div>
          <button onClick={onClose} style={btn.ghost({ padding:0, fontSize:'1.1rem' })}>✕</button>
        </div>
        <div style={{ padding:'1.25rem 1.5rem', display:'flex', flexDirection:'column', gap:12 }}>
          <div>
            <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginBottom:5, fontWeight:500 }}>프로젝트명 <span style={{ color:'var(--red)' }}>*</span></div>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} autoFocus
              placeholder="병원 홈페이지 지역 SEO"
              onKeyDown={e => e.key==='Enter' && canSubmit && handleSubmit()}
              style={inputS} onFocus={focusOn} onBlur={focusOff} />
          </div>
          <div>
            <label style={{ display:'flex', alignItems:'flex-start', gap:8, fontSize:'0.85rem', color:'var(--text)', cursor:'pointer' }}>
              <input type="checkbox" checked={direct} onChange={e => { setDirect(e.target.checked); setDirectTouched(true); }} style={{ width:16, height:16, cursor:'pointer', accentColor:'var(--green)', flexShrink:0, marginTop:2 }} />
              <span>
                <span style={{ fontWeight:500, whiteSpace:'nowrap' }}>직계약</span>
                <span style={{ display:'block', fontSize:'0.75rem', color:'var(--text2)', marginTop:2, lineHeight:1.45 }}>위시켓 외 직접 계약 — 수수료 미적용, 미팅 없이 '계약 논의 중'으로 전환 가능. 해제하면 위시켓 공고 URL이 필수입니다.</span>
              </span>
            </label>
          </div>
          <div>
            <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginBottom:5, fontWeight:500 }}>
              위시켓 공고 URL {direct ? '(선택 · 참고용)' : <span style={{ color:'var(--red)' }}>*</span>}
            </div>
            <input type="url" value={url} onChange={e => handleUrlChange(e.target.value)}
              placeholder="https://www.wishket.com/project/123456/"
              style={{ ...inputS, borderColor: urlInvalid && url ? 'var(--red)' : undefined }} onFocus={focusOn} onBlur={focusOff} />
            {urlInvalid && (
              <div style={{ fontSize:'0.75rem', color:'var(--red)', marginTop:5 }}>
                ⚠ 위시켓 건은 공고 번호가 있는 URL(wishket.com/project/번호)이 필요합니다 — 자동정리·중복 보호가 이 번호로 매칭됩니다. 위시켓 밖 계약이면 '직계약'을 체크하세요.
              </div>
            )}
            {direct && isWishketUrl && (
              <div style={{ fontSize:'0.75rem', color:'var(--yellow)', marginTop:5 }}>
                ⚠ 위시켓 공고 URL인데 직계약으로 등록합니다 — 수수료 미적용·지원종료 자동정리 제외. 위시켓을 통한 계약이면 체크를 해제하세요.
              </div>
            )}
          </div>
          <div>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:5 }}>
              <div style={{ fontSize:'0.8rem', color:'var(--text2)', fontWeight:500 }}>슬러그 {manualSlug ? '(직접 수정)' : '(자동 생성)'}</div>
              <button type="button" onClick={() => { if (manualSlug) { setManualSlug(false); setSlugErr(''); } else { setManualSlug(true); setSlugBody(autoBody); } }}
                style={btn.secondary({ fontSize:'0.75rem', padding:'0.15rem 0.5rem', borderRadius:'var(--radius-md)' })}>
                {manualSlug ? '자동 생성으로' : '직접 수정'}
              </button>
            </div>
            {manualSlug ? (
              <div style={{ display:'flex', alignItems:'center' }}>
                <span style={{ padding:'0.55rem 0.6rem', borderRadius:'8px 0 0 8px', fontSize:'0.85rem', fontFamily:'monospace', background:'var(--border)', color:'var(--text2)', border:'1px solid var(--border)', borderRight:'none', whiteSpace:'nowrap' }}>{prefix}_</span>
                <input type="text" value={slugBody} onChange={e => { setSlugBody(normalizeSlugBody(e.target.value)); setSlugErr(''); }}
                  onBlur={e => { setSlugBody(normalizeSlugBody(e.target.value).replace(/-+$/, '')); focusOff(e); }}
                  placeholder="project-name" spellCheck={false} aria-label="슬러그 본문"
                  style={{ ...inputS, borderTopLeftRadius:0, borderBottomLeftRadius:0, fontFamily:'monospace' }} onFocus={focusOn} />
              </div>
            ) : (
              <div style={{ ...inputS, fontFamily:'monospace', color: title.trim() ? 'var(--text)' : 'var(--text2)', background:'var(--surface)', userSelect:'all' }}>
                {title.trim() || wishketId ? fullSlug : `${prefix}_… (프로젝트명을 입력하면 생성)`}
              </div>
            )}
            <div style={{ fontSize:'0.75rem', color: slugErr ? 'var(--red)' : (manualSlug && !slugValid) ? 'var(--red)' : 'var(--text2)', marginTop:4, lineHeight:1.5 }}>
              {slugErr
                ? slugErr
                : manualSlug && !slugValid
                  ? (body.length > SLUG_BODY_MAX ? `본문은 ${SLUG_BODY_MAX}자 이하` : '소문자 영문·숫자·하이픈만 사용, 하이픈으로 시작·끝 불가')
                  : '배포 폴더명과 연동 키로 쓰여 등록 후에는 변경할 수 없습니다. 중복 시 자동으로 -2, -3이 붙습니다.'}
            </div>
          </div>
          <div>
            <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginBottom:5, fontWeight:500 }}>예산 (선택)</div>
            <div style={{ display:'flex', alignItems:'center' }}>
              <input type="text" value={budget} onChange={e => handleBudgetChange(e.target.value)}
                placeholder="2,000"
                style={{ ...inputS, borderTopRightRadius:0, borderBottomRightRadius:0, borderRight:'none' }}
                onFocus={focusOn} onBlur={focusOff} />
              <span style={{ padding:'0.55rem 0.7rem', borderRadius:'0 8px 8px 0', fontSize:'0.85rem', background:'var(--border)', color:'var(--text2)', border:'1px solid var(--border)', whiteSpace:'nowrap' }}>만원</span>
            </div>
          </div>
          <button onClick={handleSubmit} disabled={!canSubmit} style={btn.primary({
            marginTop:4, padding:'0.65rem', borderRadius:10,
            cursor:canSubmit?'pointer':'not-allowed',
            background:canSubmit?'var(--accent)':'var(--surface2)',
            color:canSubmit?'#fff':'var(--text2)',
            fontSize:'var(--text-md)', fontWeight:700, opacity:saving?0.7:1,
          })}>
            {saving?'등록 중...':'등록 (지원완료 상태로 시작)'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── LoginScreen ───
const MAX_ATTEMPTS = 5;
const LOCKOUT_SEC  = 30;
const LS_KEY = 'dashboard_login_lock';

function readLockState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return { attempts: 0, lockedUntil: null };
    return JSON.parse(raw);
  } catch { return { attempts: 0, lockedUntil: null }; }
}

function writeLockState(state) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch {}
}

function clearLockState() {
  try { localStorage.removeItem(LS_KEY); } catch {}
}

function LoginScreen() {
  const { theme, toggle: toggleTheme } = useTheme();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [lockState, setLockState] = useState(() => readLockState());
  const [countdown, setCountdown] = useState(0);

  const { attempts, lockedUntil } = lockState;
  const isLocked = !!lockedUntil && Date.now() < lockedUntil;

  // 잠금 카운트다운 (새로고침 후에도 localStorage에서 복원)
  useEffect(() => {
    if (!lockedUntil) return;
    const tick = () => {
      const rem = Math.ceil((lockedUntil - Date.now()) / 1000);
      if (rem <= 0) {
        const next = { attempts: 0, lockedUntil: null };
        clearLockState();
        setLockState(next);
        setCountdown(0);
      } else {
        setCountdown(rem);
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [lockedUntil]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (isLocked) return;
    setLoading(true); setError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      const msg = error.message === 'Invalid login credentials' ? '이메일 또는 비밀번호가 올바르지 않습니다.' : error.message;
      const next = attempts + 1;
      const newState = next >= MAX_ATTEMPTS
        ? { attempts: next, lockedUntil: Date.now() + LOCKOUT_SEC * 1000 }
        : { attempts: next, lockedUntil: null };
      writeLockState(newState);
      setLockState(newState);
      if (next >= MAX_ATTEMPTS) {
        setError(`로그인 ${MAX_ATTEMPTS}회 실패 — ${LOCKOUT_SEC}초 후 다시 시도하세요.`);
      } else {
        setError(`${msg} (${next}/${MAX_ATTEMPTS}회)`);
      }
    } else {
      clearLockState();
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)', position:'relative' }}>
      <div style={{ width:'100%', maxWidth:360, padding:'0 1.5rem' }}>
        <div style={{ textAlign:'center', marginBottom:'2rem' }}>
          <div style={{ fontSize:'1.5rem', fontWeight:700, letterSpacing:'-0.02em', marginBottom:6 }}>퍼스트핍 워크룸</div>
          <div style={{ fontSize:'0.85rem', color:'var(--text2)' }}>내부 전용 도구</div>
        </div>
        <button onClick={toggleTheme} title={theme === 'dark' ? '라이트 모드' : '다크 모드'}
          style={{ position:'absolute', top:'1.5rem', right:'1.5rem', padding:'0.4rem 0.6rem', borderRadius:8, border:'1px solid var(--border)', background:'transparent', color:'var(--text2)', cursor:'pointer', fontSize:'0.85rem' }}>
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
        <form onSubmit={handleLogin} style={{ display:'flex', flexDirection:'column', gap:12 }}>
          <div>
            <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginBottom:5, fontWeight:500 }}>이메일</div>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoFocus
              placeholder="name@firstpip.co.kr"
              style={{ width:'100%', padding:'0.65rem 0.85rem', borderRadius:10, border:'1px solid var(--border)', background:'var(--surface)', color:'var(--text)', fontSize:'0.9rem', outline:'none' }}
              onFocus={e => e.target.style.borderColor='var(--accent)'}
              onBlur={e  => e.target.style.borderColor='var(--border)'} />
          </div>
          <div>
            <div style={{ fontSize:'0.8rem', color:'var(--text2)', marginBottom:5, fontWeight:500 }}>비밀번호</div>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
              placeholder="••••••••"
              style={{ width:'100%', padding:'0.65rem 0.85rem', borderRadius:10, border:'1px solid var(--border)', background:'var(--surface)', color:'var(--text)', fontSize:'0.9rem', outline:'none' }}
              onFocus={e => e.target.style.borderColor='var(--accent)'}
              onBlur={e  => e.target.style.borderColor='var(--border)'} />
          </div>
          {error && (
            <div style={{ padding:'0.6rem 0.85rem', borderRadius:8, background:'var(--surface-danger-soft)', border:'1px solid var(--surface-danger-strong)', fontSize:'0.8rem', color:'var(--red)' }}>
              {error}
            </div>
          )}
          <button type="submit" disabled={loading || isLocked} style={btn.primary({
            marginTop:4, padding:'0.7rem', borderRadius:10, fontSize:'0.95rem', fontWeight:700,
            background: isLocked ? 'var(--surface2)' : 'var(--accent)',
            color: isLocked ? 'var(--text2)' : '#fff',
            cursor:(loading||isLocked)?'not-allowed':'pointer',
            opacity:(loading||isLocked)?0.7:1, transition:'background 0.15s, opacity 0.15s',
          })}>
            {loading ? '로그인 중...' : isLocked ? `잠금 (${countdown}초)` : '로그인'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Root (Auth Gate) ───
function Root() {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  if (session === undefined) return <Loading />;
  if (!session) return <LoginScreen />;
  return <App session={session} />;
}

// 옛 주소(firstpip.github.io)면 새 주소로 옮기는 단계에 따라 띠를 띄우거나 정리 후 이동 — src/move.mjs
installKeyboardFit();   // 폰 자판에 아래 창(시트)이 가려지지 않게 — 모든 창 공통
if (!runMove(supabase)) ReactDOM.createRoot(document.getElementById('root')).render(<Root />);
