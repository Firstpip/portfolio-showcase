// 포스트잇(팀 메모·회의 안건) 판단 코드 — 화면(notes.jsx)과 시험(notes.test.mjs)이 같이 쓴다 (2026-12-10)
//
// 메모 한 장 = team_notes 한 줄. 상태는 open(붙어 있음) / done(완료) / dropped(필요 없음).
// 댓글 = team_note_comments 한 줄(짧은 한 줄 의견, 수정 없이 삭제만).
// 고정(pinned)한 메모는 메모장 용도라 모아 보기(회의)에 나오지 않고 닫을 필요도 없다.
// 공개 범위(2026-12-11): visibility = team(팀 공유, 기본) | private(나만 보기 — DB RLS 가 적은 사람에게만 내준다).
//   화면은 맨 위 [공유|개인] 탭으로 보드를 나눈다. 개인은 모아 보기에 나오지 않는다. 팀 → 나만 보기는 남이 단 댓글이 없을 때만(DB 트리거도 같은 규칙).
import { kstDateStr, kstParts, daysBetweenYmd } from './dates.mjs';

export const MAX_BODY = 2000;      // DB 제약과 같게(migrations/20261210120000_team_notes.sql)
export const MAX_RESOLUTION = 500;
export const MAX_COMMENT = 300;    // DB 제약과 같게
export const STALE_DAYS = 14;      // 이만큼 붙어 있으면 '○일째'를 눈에 띄게

// 화면 문구(2026-12-10 사용자 검토): '얘기했음·필요 없어짐' → '완료·필요 없음'.
//   그 뒤 사용자 결정: '필요 없음'으로 닫는 버튼은 없앰(결론 없이 완료와 같고, 필요 없으면 삭제). dropped 는 DB 값으로만 남는다.
export const STATUS_LABEL = { open: '붙어 있음', done: '완료', dropped: '필요 없음' };

const alive = n => !n.deleted_at;

// 목록: 고정 → 나머지(최신 먼저). 둘 다 붙어 있는 것만.
export function boardOf(notes) {
  const open = notes.filter(n => alive(n) && n.status === 'open');
  const newest = (a, b) => (b.created_at > a.created_at ? 1 : b.created_at < a.created_at ? -1 : 0);
  return { pinned: open.filter(n => n.pinned).sort(newest), loose: open.filter(n => !n.pinned).sort(newest) };
}

export const isPrivate = n => n?.visibility === 'private';
// 팀에 보이기 시작한 때(공유 전 개인 메모는 created_at 이 오래됐어도 공유한 때가 '새 글' 기준). 칸이 없던 옛 행은 created_at.
export const sharedAt = n => n.shared_at || n.created_at;
// 나만 보기로 되돌릴 수 있나: 남이 단(지우지 않은) 댓글이 없어야 — 남의 의견이 말없이 사라지면 안 된다
export const canMakePrivate = (note, comments = []) => !comments.some(c => !c.deleted_at && c.created_by !== note.created_by);
// 모아 보기 순서: 고정 아닌 팀 공유 붙어 있는 메모, 오래된 것부터(먼저 적은 사람이 먼저 기다렸다)
export function meetingQueue(notes) {
  return notes.filter(n => alive(n) && n.status === 'open' && !n.pinned && !isPrivate(n))
    .sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0))
    .map(n => n.id);
}

// 정리된 것: 닫힌 날(한국 날짜)별로 묶어 최근 날부터
export function closedGroups(notes) {
  const rows = notes.filter(n => alive(n) && n.status !== 'open' && n.closed_at)
    .sort((a, b) => (b.closed_at > a.closed_at ? 1 : b.closed_at < a.closed_at ? -1 : 0));
  const out = [];
  for (const n of rows) {
    const d = kstDateStr(new Date(n.closed_at));
    if (!out.length || out[out.length - 1].date !== d) out.push({ date: d, items: [] });
    out[out.length - 1].items.push(n);
  }
  return out;
}

// '방금 · 12분 전 · 오늘 14:20 · 어제 · 3일 전 · 11월 28일 · 2025. 12. 3.' + 며칠째인지
export function noteAge(iso, now = new Date()) {
  const t = new Date(iso);
  const mins = Math.floor((now - t) / 60000);
  const days = Math.max(0, daysBetweenYmd(kstDateStr(t), kstDateStr(now)));
  const p = kstParts(t), [y, mo, d] = p.date.split('-').map(Number);
  let label;
  if (mins < 1) label = '방금';
  else if (mins < 60) label = `${mins}분 전`;
  else if (days === 0) label = `오늘 ${p.time}`;
  else if (days === 1) label = '어제';
  else if (days < 7) label = `${days}일 전`;
  else if (p.date.slice(0, 4) === kstDateStr(now).slice(0, 4)) label = `${mo}월 ${d}일`;
  else label = `${y}. ${mo}. ${d}.`;
  return { label, days, stale: days >= STALE_DAYS };
}

// 날짜 머리글: '오늘 · 어제 · 12월 3일 (수)'
export function dayHeading(ymd, now = new Date()) {
  const today = kstDateStr(now), diff = daysBetweenYmd(ymd, today);
  if (diff === 0) return '오늘';
  if (diff === 1) return '어제';
  const [y, m, d] = ymd.split('-').map(Number);
  const wd = '일월화수목금토'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${y === Number(today.slice(0, 4)) ? '' : `${y}년 `}${m}월 ${d}일 (${wd})`;
}

// 본문 속 링크를 누를 수 있게: http(s) 주소만, 끝의 문장부호·닫는 괄호(짝 없는 것)는 링크에서 뺀다
const URL_RE = /https?:\/\/[^\s<>"']+/g;
export function splitLinks(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(URL_RE)) {
    let url = m[0];
    while (/[.,;:!?。、)\]]$/.test(url)) {
      if (url.endsWith(')') && (url.match(/\(/g) || []).length >= (url.match(/\)/g) || []).length) break;
      url = url.slice(0, -1);
    }
    if (m.index > last) out.push({ t: 'text', v: text.slice(last, m.index) });
    out.push({ t: 'link', v: url });
    last = m.index + url.length;
  }
  if (last < text.length) out.push({ t: 'text', v: text.slice(last) });
  return out;
}

// 저장 전 본문 정리: 앞뒤 공백·빈 줄 3개 이상 정리. 비면 null.
export function cleanBody(s) {
  const v = String(s || '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return v ? v : null;
}

// 본문·고정·삭제는 적은 사람만(DB 트리거가 같은 규칙으로 막는다). 상태·결론은 누구나.
export const isMine = (note, uid) => !!uid && note.created_by === uid;

// 댓글: 메모별로 묶어 오래된 것부터(대화 순서). 지운 것 뺌.
export function commentsByNote(comments) {
  const m = new Map();
  for (const c of comments) {
    if (c.deleted_at) continue;
    if (!m.has(c.note_id)) m.set(c.note_id, []);
    m.get(c.note_id).push(c);
  }
  for (const list of m.values()) list.sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0));
  return m;
}

// 지난번 본 뒤 남이 단 댓글이 있나 (처음 여는 사람에게는 표시하지 않음)
export const hasNewComment = (list, seen, uid) => !!seen && (list || []).some(c => c.created_by !== uid && c.created_at > seen);

// ───────── 찾기(정리된 것·휴지통 공용, 2026-12-10) ─────────
// 기간: 한국 날짜 기준, 양 끝 포함. 이번 주는 월요일부터.
export const PERIODS = [
  { k: 'all', label: '전체' }, { k: 'week', label: '이번 주' }, { k: 'month', label: '이번 달' },
  { k: 'last', label: '지난달' }, { k: 'custom', label: '직접' },
];
const ymd = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
export function periodRange(k, now = new Date(), from = '', to = '') {
  const today = kstDateStr(now), [y, m, d] = today.split('-').map(Number);
  if (k === 'week') {
    const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();          // 0=일
    const mon = new Date(Date.UTC(y, m - 1, d - ((wd + 6) % 7)));
    return { from: ymd(mon.getUTCFullYear(), mon.getUTCMonth() + 1, mon.getUTCDate()), to: today };
  }
  if (k === 'month') return { from: ymd(y, m, 1), to: today };
  if (k === 'last') {
    const ly = m === 1 ? y - 1 : y, lm = m === 1 ? 12 : m - 1;
    return { from: ymd(ly, lm, 1), to: ymd(ly, lm, new Date(Date.UTC(ly, lm, 0)).getUTCDate()) };
  }
  if (k === 'custom' && (from || to)) {
    const [a, b] = from && to && from > to ? [to, from] : [from, to];  // 거꾸로 넣어도 맞게
    return { from: a || '0000-01-01', to: b || '9999-12-31' };
  }
  return null;
}
// 찾을 말: 띄어 쓴 낱말이 모두 들어 있어야(대소문자 무시). 본문·결론·댓글·적은 사람 이름에서.
export function noteMatches(note, q, { comments = [], names = [] } = {}) {
  const terms = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const hay = [note.body, note.resolution, ...comments.map(c => c.body), ...names].filter(Boolean).join('\n').toLowerCase();
  return terms.every(t => hay.includes(t));
}
// 목록 거르기: dateKey(closed_at·deleted_at)가 기간 안이고 찾을 말이 맞는 것
export function filterNotes(notes, { q = '', period = 'all', from = '', to = '' } = {}, { dateKey, now = new Date(), commentsOf = () => [], namesOf = () => [] } = {}) {
  const r = periodRange(period, now, from, to);
  return notes.filter(n => {
    if (r) { const d = n[dateKey] ? kstDateStr(new Date(n[dateKey])) : null; if (!d || d < r.from || d > r.to) return false; }
    return noteMatches(n, q, { comments: commentsOf(n.id), names: namesOf(n) });
  });
}
export const filterActive = f => !!(f && (String(f.q || '').trim() || (f.period && f.period !== 'all' && periodRange(f.period, new Date(), f.from, f.to))));

// 정리된 것에서 완료한 시각(같은 날 묶음 아래라 'HH:MM'만, 한국 시각)
export const kstTime = iso => kstParts(iso)?.time || '';

// ───────── 언급(@이름, 2026-12-17 사용자 요청) ─────────
// 본문·댓글 글자 속 '@팀원이름'이 언급이다(DB 칸 없음 — 알림 함수 supabase/functions/calendar-push/notes.ts 도 같은 규칙으로 글자에서 찾는다).
//   '@' 앞이 글자·숫자면 언급이 아니다(메일 주소 a@b.com). 이름 뒤에는 무엇이 와도 된다('@김가람님', '@김가람,').
//   이름이 겹치면(김가람 / 김가람솔) 긴 이름부터 맞춘다.
const MENTION_BEFORE = /[0-9A-Za-z가-힣_.\-]/;
export function mentionMatches(text, names) {
  const s = String(text || ''), list = [...new Set((names || []).filter(Boolean))].sort((a, b) => b.length - a.length);
  const out = [];
  if (!list.length) return out;
  for (let i = s.indexOf('@'); i !== -1; i = s.indexOf('@', i + 1)) {
    if (i > 0 && MENTION_BEFORE.test(s[i - 1])) continue;
    const name = list.find(n => s.startsWith(n, i + 1));
    if (name) { out.push({ start: i, end: i + 1 + name.length, name }); i += name.length; }
  }
  return out;
}
export const mentionedNames = (text, names) => [...new Set(mentionMatches(text, names).map(m => m.name))];

// 입력 중인 '@찾는말' (커서 바로 앞). 없으면 null. start = '@' 자리.
export function mentionQuery(text, caret) {
  const before = String(text || '').slice(0, caret ?? String(text || '').length);
  const m = before.match(/(^|[^0-9A-Za-z가-힣_.\-])@([^\s@]{0,12})$/);
  return m ? { start: before.length - m[2].length - 1, q: m[2] } : null;
}
// 고를 사람: 찾는 말이 이름에 들어 있는 사람(앞에서부터 맞는 사람 먼저)
export function mentionCandidates(members, q) {
  const k = String(q || '').toLowerCase();
  return (members || []).filter(m => m?.name && m.name.toLowerCase().includes(k))
    .sort((a, b) => (a.name.toLowerCase().startsWith(k) ? 0 : 1) - (b.name.toLowerCase().startsWith(k) ? 0 : 1));
}
// '@찾는말'을 '@이름 '으로 바꾼다 → 새 글과 커서 자리
export function insertMention(text, start, caret, name) {
  const s = String(text || ''), rest = s.slice(caret);
  const ins = `@${name}` + (/^\s/.test(rest) ? '' : ' ');
  return { text: s.slice(0, start) + ins + rest, caret: start + ins.length };
}
// 본문 그리기용: 링크 + 언급 + 글자
export function splitRich(text, names) {
  const out = [];
  for (const p of splitLinks(String(text || ''))) {
    if (p.t !== 'text') { out.push(p); continue; }
    let last = 0;
    for (const m of mentionMatches(p.v, names)) {
      if (m.start > last) out.push({ t: 'text', v: p.v.slice(last, m.start) });
      out.push({ t: 'mention', v: p.v.slice(m.start, m.end), name: m.name });
      last = m.end;
    }
    if (last < p.v.length) out.push({ t: 'text', v: p.v.slice(last) });
  }
  return out;
}
