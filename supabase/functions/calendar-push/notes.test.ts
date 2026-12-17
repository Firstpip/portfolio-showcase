// 포스트잇 알림 판단 시험 — deno test supabase/functions/calendar-push/notes.test.ts
import { mentionedNames as uiMentioned } from "../../../dashboard/src/notes.mjs";
import { buildNoteAlerts, mentionedNames, MEETING_IDLE_MS, MEETING_MAX_IDLE_MS, MEETING_REJOIN_MS, MEETING_STALE_MS, noteAlertItems, type NInput } from "./notes.ts";

const eq = (a: unknown, b: unknown, msg: string) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}\n  실제: ${JSON.stringify(a)}\n  기대: ${JSON.stringify(b)}`); };
const NOW = Date.parse("2026-12-11T05:00:00Z");
const ago = (min: number) => new Date(NOW - min * 60_000).toISOString();
const members = [{ id: "m1", name: "김가람", user_id: "u1" }, { id: "m2", name: "이나래", user_id: "u2" }, { id: "m3", name: "박다온", user_id: "u3" }];
const note = (id: string, by: string, o: Record<string, unknown> = {}) => ({ id, body: `${id} 본문 첫 줄\n둘째 줄`, created_by: by, visibility: "team", status: "open", closed_at: null, closed_by: null, deleted_at: null, deleted_by: null, meeting_id: null, resolution: null, ...o });
const run = (inp: Partial<NInput>, now = NOW) => noteAlertItems({ members, notes: [], comments: [], meetings: [], ...inp }, now);
const keys = (inp: Partial<NInput>, now = NOW) => run(inp, now).map((x) => `${x.member}:${x.kind}`).sort();

Deno.test("댓글: 남이 단 것만 적은 사람에게, 내 댓글·지운 댓글·막 단 댓글은 아님", () => {
  const n = note("a", "u1");
  eq(keys({ notes: [n], comments: [
    { id: "c1", note_id: "a", body: "의견", created_by: "u2", created_at: ago(3), deleted_at: null },
    { id: "c2", note_id: "a", body: "내 것", created_by: "u1", created_at: ago(3), deleted_at: null },
    { id: "c3", note_id: "a", body: "지움", created_by: "u3", created_at: ago(3), deleted_at: ago(2) },
    { id: "c4", note_id: "a", body: "방금", created_by: "u3", created_at: ago(0.5), deleted_at: null },
  ] }), ["m1:comment"], "댓글 1건만");
});

Deno.test("완료·삭제: 남이 한 것만, 되돌린 것·내가 한 것은 아님", () => {
  eq(keys({ notes: [
    note("d1", "u1", { status: "done", closed_at: ago(5), closed_by: "u2" }),
    note("d2", "u1", { status: "done", closed_at: ago(5), closed_by: "u1" }),          // 내가 완료
    note("d3", "u1", { status: "open" }),                                              // 되돌림(다시 열림) — 상태가 open
    note("x1", "u2", { deleted_at: ago(5), deleted_by: "u3" }),
    note("x2", "u2", { deleted_at: ago(5), deleted_by: "u2" }),                        // 내가 지움
    note("x3", "u3", { status: "done", closed_at: ago(6), closed_by: "u1", deleted_at: ago(5), deleted_by: "u1" }),  // 완료 후 삭제 → 삭제만
  ] }), ["m1:done", "m2:deleted", "m3:deleted"], "남이 한 완료·삭제");
});

Deno.test("개인 포스트잇·퇴사자·오래된 일·막 일어난 일은 아님", () => {
  eq(keys({ notes: [
    note("p", "u1", { visibility: "private", status: "done", closed_at: ago(5), closed_by: "u2" }),
    note("z", "u9", { status: "done", closed_at: ago(5), closed_by: "u2" }),
    note("o", "u1", { status: "done", closed_at: ago(60 * 24 * 4), closed_by: "u2" }),
    note("j", "u1", { status: "done", closed_at: ago(0.5), closed_by: "u2" }),
  ] }), [], "대상 없음");
});

Deno.test("지워진 포스트잇의 댓글은 알리지 않음(삭제 알림이 대신)", () => {
  eq(keys({ notes: [note("a", "u1", { deleted_at: ago(2), deleted_by: "u2" })],
    comments: [{ id: "c1", note_id: "a", body: "x", created_by: "u3", created_at: ago(3), deleted_at: null }] }), ["m1:deleted"], "삭제만");
});

Deno.test("모아 보기: 끝나기 전엔 기다리고, 끝내면(또는 10분 조용) 사람마다 한 건", () => {
  const ns = [
    note("a", "u1", { status: "done", closed_at: ago(4), closed_by: "u2", meeting_id: "M" }),
    note("b", "u1", { status: "done", closed_at: ago(3), closed_by: "u2", meeting_id: "M", resolution: "다음 주에" }),
    note("c", "u3", { status: "done", closed_at: ago(2), closed_by: "u2", meeting_id: "M" }),
    note("d", "u2", { status: "done", closed_at: ago(2), closed_by: "u2", meeting_id: "M" }),   // 진행자 본인 것
  ];
  eq(keys({ notes: ns, meetings: [{ id: "M", started_by: "u2", started_at: ago(6), ended_at: null }] }), [], "진행 중이면 보류");
  eq(keys({ notes: ns, meetings: [{ id: "M", started_by: "u2", started_at: ago(6), ended_at: ago(1.5) }] }), [], "끝낸 직후엔 5분 기다림(다시 열 수 있으니)");
  const ended = run({ notes: ns, meetings: [{ id: "M", started_by: "u2", started_at: ago(6), ended_at: ago(1.5) }] }, NOW + MEETING_REJOIN_MS);
  const al = buildNoteAlerts(ended, members);
  eq(al.map((a) => [a.member, a.title, a.items.length]), [["m1", "✅ 모아 보기에서 내 포스트잇 2건 완료", 2], ["m3", "✅ 모아 보기에서 내 포스트잇 1건 완료", 1]], "사람마다 한 건");
  eq(al[0].body, "이나래 진행 · “a 본문 첫 줄”, “b 본문 첫 줄”", "본문");
  // 진행 중 표시 없는 옛 기록·표 없음 → 마지막 완료 뒤 10분 조용 + 5분
  eq(keys({ notes: ns, meetings: [] }, NOW + MEETING_IDLE_MS + MEETING_REJOIN_MS).length, 3, "표 없음");
});

Deno.test("묶기: 같은 포스트잇의 완료+댓글은 한 건, 댓글 여러 개는 '댓글 N개'", () => {
  const n = note("a", "u1", { status: "done", closed_at: ago(3), closed_by: "u2", resolution: "v2 로 간다" });
  const cs = [{ id: "c1", note_id: "a", body: "좋아요", created_by: "u2", created_at: ago(4), deleted_at: null }];
  const al = buildNoteAlerts(run({ notes: [n], comments: cs }), members);
  eq(al.map((a) => [a.title, a.body]), [["✅ 이나래님이 내 포스트잇을 완료", "“a 본문 첫 줄” → v2 로 간다\n💬 이나래: 좋아요"]], "완료+댓글");
  const m = note("b", "u1");
  const cs2 = [1, 2, 3, 4].map((i) => ({ id: `k${i}`, note_id: "b", body: `의견${i}`, created_by: i % 2 ? "u2" : "u3", created_at: ago(10 - i), deleted_at: null }));
  const al2 = buildNoteAlerts(run({ notes: [m], comments: cs2 }), members);
  eq(al2.map((a) => [a.title, a.body, a.url, a.tag]), [["💬 내 포스트잇에 댓글 4개", "박다온: 의견2\n이나래: 의견3\n박다온: 의견4\n외 1개\n“b 본문 첫 줄”", "./?cal=1#notes?n=b", "nn:nc:k1"]], "댓글 여러 개");
  const one = buildNoteAlerts(run({ notes: [m], comments: [cs2[0]] }), members);
  eq([one[0].title, one[0].body], ["💬 이나래님이 내 포스트잇에 댓글", "의견1\n“b 본문 첫 줄”"], "댓글 1개");
  const del = buildNoteAlerts(run({ notes: [note("x", "u1", { deleted_at: ago(5), deleted_by: "u3" })] }), members);
  eq([del[0].title, del[0].body], ["🗑 박다온님이 내 포스트잇을 삭제", "“x 본문 첫 줄” · 휴지통에서 복구할 수 있어요"], "삭제 문구");
});

Deno.test("한 사람에게 4건 이상이면 한 건으로 합침(모아 보기 알림은 따로)", () => {
  const ns = ["a", "b", "c", "d"].map((id) => note(id, "u1", { status: "done", closed_at: ago(5), closed_by: "u2" }));
  ns.push(note("e", "u1", { status: "done", closed_at: ago(20), closed_by: "u3", meeting_id: "M" }));
  const al = buildNoteAlerts(run({ notes: ns, meetings: [{ id: "M", started_by: "u3", started_at: ago(30), ended_at: ago(15) }] }), members);
  eq(al.map((a) => [a.title, a.items.length]), [["✅ 모아 보기에서 내 포스트잇 1건 완료", 1], ["📌 내 포스트잇 소식 4건", 4]], "합침");
  eq(al[1].body.split("\n")[0], "이나래님이 내 포스트잇을 완료", "합친 본문은 제목에서 그림 뺌");
});

Deno.test("모아 보기 진행 중 표시: 한 장을 오래 이야기해도 쪼개지지 않고, 표시가 끊기면 보냄", () => {
  const ns = [note("a", "u1", { status: "done", closed_at: ago(30), closed_by: "u2", meeting_id: "M" })];
  const M = (alive: number) => [{ id: "M", started_by: "u2", started_at: ago(31), ended_at: null, alive_at: ago(alive) }];
  eq(keys({ notes: ns, meetings: M(0.5) }), [], "30분째 이야기 중(표시 살아 있음) → 보류");
  eq(keys({ notes: ns, meetings: M(4) }), [], "표시 4분 끊김 → 아직");
  eq(keys({ notes: ns, meetings: M(MEETING_STALE_MS / 60_000 + MEETING_REJOIN_MS / 60_000) }), ["m1:done"], "끊긴 뒤 5분 + 5분 → 보냄");
  // 켜 둔 채 잊음: 표시는 살아 있어도 마지막 완료 뒤 1시간 + 5분
  const late = NOW + MEETING_MAX_IDLE_MS + MEETING_REJOIN_MS - 30 * 60_000;
  eq(keys({ notes: ns, meetings: [{ id: "M", started_by: "u2", started_at: ago(31), ended_at: null, alive_at: new Date(late).toISOString() }] }, late), ["m1:done"], "켜 둔 채 1시간");
});

Deno.test("같은 사람이 닫고 5분 안에 다시 열면 한 번의 모아 보기", () => {
  const ns = [
    note("a", "u1", { status: "done", closed_at: ago(20), closed_by: "u2", meeting_id: "M1" }),
    note("b", "u1", { status: "done", closed_at: ago(10), closed_by: "u2", meeting_id: "M2" }),
  ];
  const ms = [
    { id: "M1", started_by: "u2", started_at: ago(21), ended_at: ago(18), alive_at: ago(18) },
    { id: "M2", started_by: "u2", started_at: ago(15), ended_at: ago(8), alive_at: ago(8) },
  ];
  const al = buildNoteAlerts(run({ notes: ns, meetings: ms }), members);
  eq(al.map((a) => [a.title, a.items.length]), [["✅ 모아 보기에서 내 포스트잇 2건 완료", 2]], "이어 붙여 한 건");
  // 다시 연 것이 아직 진행 중이면 앞의 것도 기다림
  eq(keys({ notes: ns, meetings: [ms[0], { ...ms[1], ended_at: null, alive_at: ago(0.5) }] }), [], "이어진 것이 진행 중이면 보류");
  // 10분 뒤에 다시 열면 따로
  const far = [{ ...ms[0], started_at: ago(40), ended_at: ago(30), alive_at: ago(30) }, ms[1]];
  const ns2 = [{ ...ns[0], closed_at: ago(35) }, ns[1]];
  eq(buildNoteAlerts(run({ notes: ns2, meetings: far }), members).map((a) => a.items.length), [1, 1], "따로 두 건");
});

Deno.test("나뉘어 나가면 두 번째는 '더 완료', 알림마다 tag 가 다름, 켠 시각 전 일은 아님", () => {
  const ns = [note("a", "u1", { status: "done", closed_at: ago(20), closed_by: "u2", meeting_id: "M" })];
  const items = run({ notes: ns, meetings: [{ id: "M", started_by: "u2", started_at: ago(21), ended_at: ago(10), alive_at: ago(10) }] });
  const al = buildNoteAlerts(items, members, new Set(["m1|M"]));
  eq(al[0].title, "✅ 모아 보기에서 내 포스트잇 1건 더 완료", "더");
  const n2 = [note("x", "u1", { status: "done", closed_at: ago(5), closed_by: "u2" }), note("y", "u1", { status: "done", closed_at: ago(6), closed_by: "u3" })];
  const tags = buildNoteAlerts(run({ notes: n2 }), members).map((a) => a.tag);
  eq(new Set(tags).size, 2, "tag 서로 다름");
  eq(keys({ notes: n2, since: NOW - 5.5 * 60_000 }), ["m1:done"], "켠 시각(5.5분 전) 전의 완료는 빼고");
});

Deno.test("언급: 이름 찾기 규칙이 화면(notes.mjs)과 같음", () => {
  const names = ["김가람", "이나래", "김가람솔"];
  for (const txt of ["@김가람님 확인", "(@이나래) a@김가람 @김가람솔", "kim@이나래.com", "@없는사람 @", "줄\n@이나래,@김가람"])
    eq(mentionedNames(txt, names), uiMentioned(txt, names), txt);
});

Deno.test("언급: 본문에 @이름 → 그 사람에게(본인·개인·지운 것·켠 시각 전·막 쓴 것은 아님)", () => {
  const mk = (id: string, body: string, o: Record<string, unknown> = {}) => note(id, "u1", { body, created_at: ago(5), shared_at: ago(5), updated_at: ago(5), ...o });
  eq(keys({ notes: [
    mk("a", "@이나래 @박다온 확인 부탁"),
    mk("b", "@김가람 내가 나를"),                                   // 본인
    mk("p", "@이나래", { visibility: "private", shared_at: null }),  // 개인
    mk("x", "@이나래", { deleted_at: ago(2), deleted_by: "u1" }),    // 지움
    mk("j", "@이나래", { created_at: ago(0.5), shared_at: ago(0.5), updated_at: ago(0.5) }),  // 막 씀
    mk("e", "kim@이나래.com"),                                       // 메일 주소
  ] }), ["m2:mention", "m3:mention"], "a 의 두 사람만");
  eq(keys({ notes: [mk("a", "@이나래")], mentionSince: NOW - 3 * 60_000 }), [], "언급 알림 켜기 전 글은 아님");
});

Deno.test("언급: 고쳐서 생긴 언급(붙어 있는 것만), 오래된 글 공유 시각 기준", () => {
  const old = { created_at: ago(60 * 24 * 10), shared_at: ago(60 * 24 * 10) };
  eq(keys({ notes: [note("a", "u1", { body: "@이나래 보세요", ...old, updated_at: ago(3) })] }), ["m2:mention"], "고침");
  eq(keys({ notes: [note("a", "u1", { body: "@이나래 보세요", ...old, updated_at: ago(3), status: "done", closed_at: ago(3), closed_by: "u1" })] }), [], "오래된 글을 완료만 한 것은 아님");
  eq(keys({ notes: [note("a", "u1", { body: "@이나래 보세요", created_at: ago(60 * 24 * 10), shared_at: ago(3), updated_at: ago(3) })] }), ["m2:mention"], "개인 → 공유");
  const it = run({ notes: [note("a", "u1", { body: "@이나래 보세요", ...old, updated_at: ago(3) })] });
  eq(it[0].key, "nt:a:m2", "키는 포스트잇·사람마다 하나(다시 고쳐도 한 번)");
});

Deno.test("언급: 댓글의 @이름 → 그 사람에게, 적은 사람은 댓글 알림만", () => {
  const n = note("a", "u1");
  const items = run({ notes: [n], comments: [
    { id: "c1", note_id: "a", body: "@박다온 @김가람 어때요", created_by: "u2", created_at: ago(3), deleted_at: null },
    { id: "c2", note_id: "a", body: "@이나래 나 말고", created_by: "u2", created_at: ago(3), deleted_at: null },
  ] });
  eq(items.map((x) => `${x.member}:${x.kind}`).sort(), ["m1:comment", "m1:comment", "m3:cmention"], "적은 사람 m1 은 댓글 2건, m3 은 언급");
  const al = buildNoteAlerts(items, members);
  const m3 = al.find((a) => a.member === "m3")!;
  eq([m3.title, m3.body, m3.url], ["📣 이나래님이 댓글에서 나를 언급", "@박다온 @김가람 어때요\n“a 본문 첫 줄”", "./?cal=1#notes?n=a"], "문구");
  eq(al.find((a) => a.member === "m1")!.title, "💬 내 포스트잇에 댓글 2개", "적은 사람 문구 그대로");
});

Deno.test("언급: 본문 + 댓글 언급이 같은 포스트잇이면 한 건, 많으면 '포스트잇 소식'", () => {
  const n = note("a", "u1", { body: "@이나래 일정 확인", created_at: ago(5), shared_at: ago(5), updated_at: ago(5) });
  const items = run({ notes: [n], comments: [{ id: "c1", note_id: "a", body: "@이나래 내일까지", created_by: "u3", created_at: ago(3), deleted_at: null }] });
  const al = buildNoteAlerts(items, members);
  eq(al.filter((a) => a.member === "m2").map((a) => [a.member, a.title, a.body, a.items.length]), [["m2", "📣 김가람님이 포스트잇에서 나를 언급", "@이나래 일정 확인\n💬 박다온: @이나래 내일까지", 2]], "언급받은 사람에겐 한 건(적은 사람 m1 은 댓글 알림 따로)");
  const many = ["a", "b", "c", "d"].map((id) => note(id, "u1", { body: `${id} @이나래`, created_at: ago(5), shared_at: ago(5), updated_at: ago(5) }));
  const al2 = buildNoteAlerts(run({ notes: many }), members);
  eq([al2.length, al2[0].title], [1, "📌 포스트잇 소식 4건"], "합침");
});
