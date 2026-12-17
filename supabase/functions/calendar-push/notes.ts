// 포스트잇 앱 알림 판단 (2026-12-11 사용자 요청) — index.ts 가 5분마다 부른다, 시험은 notes.test.ts
//
// 내 포스트잇(팀 공유)에 남이 한 일을 적은 사람에게 알린다:
//   댓글 · 완료 · 삭제. 모아 보기로 완료된 것은 그 모아 보기가 끝난 뒤 사람마다 'N건 완료' 한 건.
// 감사 로그가 아니라 지금 상태(최근 3일)를 보고, 보낸 것은 항목 키(push_sent)로 기억한다:
//   - 완료·삭제를 6초 안에 되돌리면(되돌리기 버튼) 상태가 이미 돌아와 있어 보내지 않는다(SETTLE 60초).
//   - 댓글을 곧바로 지우면 보내지 않는다. 포스트잇이 지워졌으면 그 댓글 알림은 보내지 않는다(삭제 알림이 대신).
//   - 같은 포스트잇에 일어난 일은 한 건으로 묶고(완료 + 댓글 등), 한 사람에게 한 번에 4건 이상이면 한 건으로 합친다.
//   - 나만 보기(개인) 포스트잇은 남이 손댈 수 없어 대상이 아니다. 내가 내 것에 한 일도 알리지 않는다.
//   - 밤(22:00~07:30)에는 index.ts 가 부르지 않는다 → 아침 첫 실행에 한꺼번에(아직 안 보낸 항목이 그대로 남아 있으므로).
//   - 모아 보기 '한 번'(검토 뒤 보강): 화면이 열려 있는 동안 1분마다 alive_at 을 남긴다. 끝냄 표시가 있거나 그 표시가 5분 끊기면 끝.
//     한 장을 10분 넘게 이야기해도 쪼개지지 않게. 같은 사람이 닫고 5분 안에 다시 열면 같은 모아 보기로 이어 본다(그래서 끝난 뒤 5분 기다림).
//     켜 둔 채 잊으면 마지막 완료 뒤 1시간에 보낸다. 그래도 나뉘어 나가면(앱을 오래 내려 둠 등) 두 번째부터 'N건 더 완료'.
//   - 알림마다 tag 를 달리한다 — 같은 tag 는 휴대폰에서 앞 알림을 덮어써, 읽기 전 댓글 알림이 완료 알림에 지워졌다.
//   - since: 이 기능을 켠 시각(index.ts 가 처음 실행 때 기록). 그 전 일은 알리지 않는다(첫 배포에 지난 사흘 치가 쏟아지지 않게).
// 키: 댓글 nc:<댓글id> · 완료 nd:<포스트잇id>:<닫은 시각> · 삭제 nx:<포스트잇id>:<지운 시각>
//   — 다시 열고 또 완료하거나, 복구 뒤 또 지우면 시각이 달라 새로 한 번 간다.
//
// 언급(@이름, 2026-12-17 사용자 요청): 공유 포스트잇 본문·댓글에 '@팀원이름'이 있으면 그 사람에게(쓴 사람 본인은 빼고).
//   DB 칸 없이 글자에서 찾는다 — 화면 dashboard/src/notes.mjs mentionMatches 와 같은 규칙(notes.test.ts 가 대조).
//   본문: 공유된(새로 붙이거나 개인→공유) 지 얼마 안 됐거나, 붙어 있는 포스트잇을 고쳐 언급이 생겼을 때. 키 nt:<포스트잇id>:<사람id> — 한 포스트잇에서 한 사람에게 한 번.
//   댓글: 키 nk:<댓글id>:<사람id>. 그 포스트잇을 적은 사람은 댓글 알림을 이미 받으므로 언급 알림을 따로 보내지 않는다.
//   지워진 포스트잇·개인 포스트잇은 대상 아님. mentionSince(언급 알림을 켠 시각) 전 글은 알리지 않는다.

type Row = Record<string, any>;
export type NMember = { id: string; name: string; user_id: string | null };
export type NInput = { members: NMember[]; notes: Row[]; comments: Row[]; meetings: Row[]; since?: number; mentionSince?: number };
export type NItem = {
  key: string; member: string; note: Row; kind: "comment" | "done" | "deleted" | "mention" | "cmention";
  actor: string; at: string; meeting?: string; comment?: Row;
};
// key 는 기록·재시도 구분용(중복 방지는 items 의 항목 키가 한다)
export type NAlert = { key: string; member: string; title: string; body: string; url: string; tag: string; items: string[] };

export const NOTES_LOOKBACK_MS = 3 * 864e5;   // 이보다 오래된 일은 알리지 않는다(서버가 오래 멈췄다 돌아와도 옛 소식을 쏟지 않게)
export const NOTES_SETTLE_MS = 60_000;        // 되돌리기(6초)·곧바로 지운 댓글을 기다린다
export const MEETING_STALE_MS = 5 * 60_000;   // 화면이 1분마다 남기는 '진행 중'(alive_at)이 이만큼 끊기면 끝난 것으로
export const MEETING_REJOIN_MS = 5 * 60_000;  // 끝난 뒤 같은 사람이 이 안에 다시 열면 같은 모아 보기 — 그만큼 기다렸다 보낸다
export const MEETING_IDLE_MS = 10 * 60_000;   // '진행 중' 표시가 없는 모아 보기(옛 화면·표 없음)는 마지막 완료 뒤 이만큼 조용하면 끝
export const MEETING_MAX_IDLE_MS = 60 * 60_000; // 켜 둔 채 잊은 모아 보기: 마지막 완료 뒤 이만큼 지나면 끝
export const MERGE_FROM = 4;                  // 한 사람에게 한 번에 이만큼 이상이면 한 건으로 합친다
const URL_NOTES = "./?cal=1#notes";

const t = (s: string | null | undefined) => (s ? Date.parse(s) : NaN);
const first = (s: string, n = 40) => { const l = String(s || "").split("\n")[0].trim(); return l.length > n ? l.slice(0, n - 1) + "…" : l; };
const q = (s: string, n = 40) => `“${first(s, n)}”`;

// 글 속 언급된 이름 — 화면 notes.mjs mentionMatches 와 같은 규칙('@' 앞이 글자·숫자면 메일 주소로 보고 뺌, 긴 이름 먼저)
const MENTION_BEFORE = /[0-9A-Za-z가-힣_.\-]/;
export function mentionedNames(text: string, names: string[]): string[] {
  const s = String(text || ""), list = [...new Set(names.filter(Boolean))].sort((a, b) => b.length - a.length);
  const out = new Set<string>();
  for (let i = s.indexOf("@"); i !== -1; i = s.indexOf("@", i + 1)) {
    if (i > 0 && MENTION_BEFORE.test(s[i - 1])) continue;
    const name = list.find((n) => s.startsWith(n, i + 1));
    if (name) { out.add(name); i += name.length; }
  }
  return [...out];
}

// 지금 보낼 수 있는 항목(아직 안 보낸 것인지는 index.ts 가 키로 가린다)
export function noteAlertItems(inp: NInput, now: number): NItem[] {
  const by = new Map(inp.members.filter((m) => m.user_id).map((m) => [m.user_id as string, m]));
  const notesById = new Map(inp.notes.map((n) => [n.id, n]));
  const from = Math.max(now - NOTES_LOOKBACK_MS, inp.since ?? -Infinity);
  const inWindow = (s: string | null | undefined) => { const x = t(s); return x >= from && x <= now - NOTES_SETTLE_MS; };
  const session = meetingSessions(inp, now);
  const items: NItem[] = [];
  const owner = (n: Row) => (n && n.visibility !== "private" ? by.get(n.created_by) : undefined);
  for (const n of inp.notes) {
    const o = owner(n); if (!o) continue;
    if (n.deleted_at) {
      // 남이 지움(지운 사람이 기록돼 있고 적은 사람이 아님)
      if (n.deleted_by && n.deleted_by !== n.created_by && inWindow(n.deleted_at))
        items.push({ key: `nx:${n.id}:${n.deleted_at}`, member: o.id, note: n, kind: "deleted", actor: n.deleted_by, at: n.deleted_at });
      continue;   // 지워진 포스트잇의 완료는 알리지 않는다
    }
    if (n.status !== "open" && n.closed_by && n.closed_by !== n.created_by && inWindow(n.closed_at)) {
      const ses = n.meeting_id ? session(n.meeting_id) : null;
      if (ses && !ses.over) continue;   // 모아 보기가 끝나면 한꺼번에
      items.push({ key: `nd:${n.id}:${n.closed_at}`, member: o.id, note: n, kind: "done", actor: n.closed_by, at: n.closed_at, meeting: ses?.id });
    }
  }
  for (const c of inp.comments) {
    if (c.deleted_at || !inWindow(c.created_at)) continue;
    const n = notesById.get(c.note_id); const o = owner(n as Row);
    if (!n || !o || n.deleted_at || c.created_by === n.created_by) continue;
    items.push({ key: `nc:${c.id}`, member: o.id, note: n, kind: "comment", actor: c.created_by, at: c.created_at, comment: c });
  }
  // 언급
  const names = inp.members.map((m) => m.name).filter(Boolean);
  const byName = new Map(inp.members.filter((m) => m.user_id).map((m) => [m.name, m]));
  const mFrom = Math.max(from, inp.mentionSince ?? -Infinity);
  const mWindow = (s: string | null | undefined) => { const x = t(s); return x >= mFrom && x <= now - NOTES_SETTLE_MS; };
  const targets = (text: string, actor: string) => mentionedNames(text, names).map((nm) => byName.get(nm)).filter((m): m is NMember => !!m && m.user_id !== actor);
  for (const n of inp.notes) {
    if (!owner(n) || n.deleted_at) continue;
    // 새로 공유됐거나(닫힌 뒤여도), 붙어 있는 것을 고쳤을 때(updated_at — 같은 사람에겐 키로 한 번만)
    const fresh = mWindow(n.shared_at || n.created_at), edited = n.status === "open" && mWindow(n.updated_at);
    if (!fresh && !edited) continue;
    for (const m of targets(n.body, n.created_by))
      items.push({ key: `nt:${n.id}:${m.id}`, member: m.id, note: n, kind: "mention", actor: n.created_by, at: fresh ? (n.shared_at || n.created_at) : n.updated_at });
  }
  for (const c of inp.comments) {
    if (c.deleted_at || !mWindow(c.created_at)) continue;
    const n = notesById.get(c.note_id);
    if (!n || !owner(n) || n.deleted_at) continue;
    for (const m of targets(c.body, c.created_by)) {
      if (m.user_id === n.created_by) continue;   // 적은 사람은 댓글 알림으로 받는다
      items.push({ key: `nk:${c.id}:${m.id}`, member: m.id, note: n, kind: "cmention", actor: c.created_by, at: c.created_at, comment: c });
    }
  }
  return items;
}

// 모아 보기 → 한 번의 모아 보기(같은 사람이 닫고 곧 다시 연 것은 이어 붙임)와 그것이 끝났는지
function meetingSessions(inp: NInput, now: number) {
  const lastAct = new Map<string, number>();
  for (const n of inp.notes) if (n.meeting_id && n.closed_at) lastAct.set(n.meeting_id, Math.max(lastAct.get(n.meeting_id) ?? 0, t(n.closed_at)));
  // 한 모아 보기가 끝난 시각(아직이면 null)
  const endOf = (id: string, m?: Row): number | null => {
    if (m?.ended_at) return t(m.ended_at);
    const last = Math.max(lastAct.get(id) ?? 0, m ? t(m.started_at) : 0);
    if (m?.alive_at) {
      const alive = t(m.alive_at);
      if (alive <= now - MEETING_STALE_MS) return alive;
      return last > 0 && last <= now - MEETING_MAX_IDLE_MS ? last + MEETING_MAX_IDLE_MS : null;
    }
    return last > 0 && last <= now - MEETING_IDLE_MS ? last : null;
  };
  // 같은 사람의 모아 보기를 시작 순으로 보며, 앞의 것이 끝나기 전이거나 끝난 뒤 5분 안에 시작한 것은 이어 붙인다
  const sid = new Map<string, string>(), sEnd = new Map<string, number | null>();
  const byStarter = new Map<string, Row[]>();
  for (const m of inp.meetings) { if (!byStarter.has(m.started_by)) byStarter.set(m.started_by, []); byStarter.get(m.started_by)!.push(m); }
  for (const ms of byStarter.values()) {
    ms.sort((a, b) => t(a.started_at) - t(b.started_at));
    let cur: string | null = null, end: number | null = null;
    for (const m of ms) {
      const e = endOf(m.id, m);
      if (cur !== null && (end === null || t(m.started_at) - end <= MEETING_REJOIN_MS)) {
        end = end === null || e === null ? null : Math.max(end, e);
      } else { cur = m.id; end = e; }
      sid.set(m.id, cur!); sEnd.set(cur!, end);
    }
  }
  return (meetingId: string) => {
    const id = sid.get(meetingId) ?? meetingId;
    const end = sEnd.has(id) ? sEnd.get(id)! : endOf(meetingId);
    return { id, over: end !== null && end <= now - MEETING_REJOIN_MS };
  };
}

// 보낼 항목(키를 잡은 것)을 사람마다 알림으로 묶는다.
// prior: 이미 한 번 알린 모아 보기('<사람id>|<모아 보기id>') — 그 뒤 나뉘어 나가는 것은 'N건 더 완료'
export function buildNoteAlerts(items: NItem[], members: NMember[], prior: Set<string> = new Set()): NAlert[] {
  const name = (uid: string) => members.find((m) => m.user_id === uid)?.name || "팀원";
  const out: NAlert[] = [];
  const byMember = new Map<string, NItem[]>();
  for (const it of items) { if (!byMember.has(it.member)) byMember.set(it.member, []); byMember.get(it.member)!.push(it); }
  for (const [member, list] of byMember) {
    const perNote: NAlert[] = [];
    // ① 모아 보기 완료: 모아 보기마다 한 건
    const meet = new Map<string, NItem[]>();
    for (const it of list) if (it.kind === "done" && it.meeting) { if (!meet.has(it.meeting)) meet.set(it.meeting, []); meet.get(it.meeting)!.push(it); }
    for (const [mid, ms] of meet) {
      ms.sort((a, b) => t(a.at) - t(b.at));
      const who = [...new Set(ms.map((x) => name(x.actor)))].join(", ");
      const shown = ms.slice(0, 3).map((x) => q(x.note.body, 24)).join(", ");
      const one = ms.length === 1 && ms[0].note.resolution ? ` → ${first(ms[0].note.resolution, 60)}` : "";
      out.push({ key: `nm:${ms[0].key}`, member, title: `✅ 모아 보기에서 내 포스트잇 ${ms.length}건 ${prior.has(`${member}|${mid}`) ? "더 " : ""}완료`,
        body: `${who} 진행 · ${shown}${ms.length > 3 ? ` 외 ${ms.length - 3}건` : ""}${one}`, url: `${URL_NOTES}?v=closed`, tag: `nm:${ms[0].key}`, items: ms.map((x) => x.key) });
    }
    // ② 나머지: 포스트잇마다 한 건(삭제 > 완료 > 댓글)
    const rest = new Map<string, NItem[]>();
    for (const it of list) { if (it.kind === "done" && it.meeting) continue; if (!rest.has(it.note.id)) rest.set(it.note.id, []); rest.get(it.note.id)!.push(it); }
    for (const [nid, xs] of rest) {
      const n = xs[0].note, del = xs.find((x) => x.kind === "deleted"), done = xs.find((x) => x.kind === "done");
      const cs = xs.filter((x) => x.kind === "comment").sort((a, b) => t(a.at) - t(b.at));
      const cLines = cs.slice(-3).map((x) => `${name(x.actor)}: ${first(x.comment!.body, 60)}`);
      // 언급(남의 포스트잇 — 적은 사람 몫인 댓글·완료·삭제와는 섞이지 않는다)
      const mn = xs.find((x) => x.kind === "mention");
      const cm = xs.filter((x) => x.kind === "cmention").sort((a, b) => t(a.at) - t(b.at));
      const cmLines = cm.slice(-3).map((x) => `${name(x.actor)}: ${first(x.comment!.body, 60)}`);
      let title: string, body: string;
      if (mn) {
        title = `📣 ${name(mn.actor)}님이 포스트잇에서 나를 언급`;
        body = first(n.body, 80) + (cm.length ? `\n💬 ${cmLines.join("\n💬 ")}` : "");
      } else if (cm.length === 1) {
        title = `📣 ${name(cm[0].actor)}님이 댓글에서 나를 언급`; body = `${first(cm[0].comment!.body, 80)}\n${q(n.body)}`;
      } else if (cm.length) {
        title = `📣 댓글에서 나를 언급 ${cm.length}개`; body = `${cmLines.join("\n")}${cm.length > 3 ? `\n외 ${cm.length - 3}개` : ""}\n${q(n.body)}`;
      } else if (del) { title = `🗑 ${name(del.actor)}님이 내 포스트잇을 삭제`; body = `${q(n.body)} · 휴지통에서 복구할 수 있어요`; }
      else if (done) {
        title = `✅ ${name(done.actor)}님이 내 포스트잇을 완료`;
        body = q(n.body) + (n.resolution ? ` → ${first(n.resolution, 60)}` : "") + (cs.length ? `\n💬 ${cLines.join("\n💬 ")}` : "");
      } else if (cs.length === 1) { title = `💬 ${name(cs[0].actor)}님이 내 포스트잇에 댓글`; body = `${first(cs[0].comment!.body, 80)}\n${q(n.body)}`; }
      else { title = `💬 내 포스트잇에 댓글 ${cs.length}개`; body = `${cLines.join("\n")}${cs.length > 3 ? `\n외 ${cs.length - 3}개` : ""}\n${q(n.body)}`; }
      perNote.push({ key: `nn:${xs[0].key}`, member, title, body,
        url: `${URL_NOTES}?n=${nid}`, tag: `nn:${xs[0].key}`, items: xs.map((x) => x.key) });
    }
    // ③ 한 번에 너무 많으면 한 건으로
    if (perNote.length >= MERGE_FROM) {
      out.push({ key: `ns:${perNote[0].items[0]}`, member, title: `📌 ${perNote.some((a) => a.title.startsWith("📣")) ? "" : "내 "}포스트잇 소식 ${perNote.length}건`,
        body: perNote.slice(0, 4).map((a) => a.title.replace(/^\S+\s/, "")).join("\n") + (perNote.length > 4 ? `\n외 ${perNote.length - 4}건` : ""),
        url: URL_NOTES, tag: `ns:${perNote[0].items[0]}`, items: perNote.flatMap((a) => a.items) });
    } else out.push(...perNote);
  }
  return out;
}
