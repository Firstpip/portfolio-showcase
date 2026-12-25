import { internalReason, isBot, retroSince } from "./classify.ts";

const eq = (got: unknown, want: unknown) => {
  if (got !== want) throw new Error(`got ${got}, want ${want}`);
};

Deno.test("앱 내부 브라우저는 봇이 아니다", () => {
  eq(isBot("Mozilla/5.0 (Linux; Android 14; SM-S918N) Chrome/120 Mobile Safari/537.36 DaumApps/7.0"), false);
  eq(isBot("Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 KAKAOTALK 10.5"), false);
  eq(isBot("Mozilla/5.0 (iPhone) NAVER(inapp; search; 1000)"), false);
});
Deno.test("크롤러·UA 없음은 봇이다", () => {
  for (const ua of ["Mozilla/5.0 (compatible; Daum/4.1; +http://cs.daum.net/faq)", "Daumoa/3.0", "Mozilla/5.0 (compatible; Yeti/1.1)", "BingPreview/1.0b", "HeadlessChrome/120", null]) eq(isBot(ua), true);
});
Deno.test("팀으로 뺀 이유", () => {
  eq(internalReason(true, true), "browser");
  eq(internalReason(false, true), "network");
  eq(internalReason(false, false), null);
});
Deno.test("소급은 2시간까지만", () => {
  eq(retroSince(Date.parse("2026-12-25T12:00:00Z")), "2026-12-25T10:00:00.000Z");
});
