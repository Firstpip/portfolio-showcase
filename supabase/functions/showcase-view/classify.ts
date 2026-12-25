// 방문 한 건을 봇·팀으로 나누는 판단 — index.ts 에서 분리 (시험 classify.test.ts)

// daum(?!apps): 크롤러(Daum/4.1·Daumoa)만 — 다음 앱 내부 브라우저(DaumApps)는 사람이다
const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|kakaotalk-scrap|yeti|daum(?!apps)|headless|lighthouse|pingdom|uptime|curl|wget|python|node-fetch|axios|go-http/i;
export const isBot = (ua: string | null) => !ua || BOT_RE.test(ua);

// 팀으로 뺀 이유 — 잘못 뺀 방문을 나중에 가려내 되돌릴 수 있게 남긴다 (showcase_visits.internal_reason)
//   browser: 팀 브라우저 표식 / network: 방문 때 이미 팀 네트워크 / network_retro: 나중에 등록된 네트워크라 소급
export type InternalReason = "browser" | "network" | "network_retro";
export const internalReason = (browserMark: boolean, teamNetwork: boolean): InternalReason | null =>
  browserMark ? "browser" : teamNetwork ? "network" : null;

// 소급 범위 — 워크룸을 열기 직전에 같은 자리에서 결과물을 확인한 팀원만 잡는다.
//   제한이 없으면 발주처 사무실 와이파이에서 워크룸을 한 번 여는 것만으로 그 발주처의 지난 방문이 모두 사라진다.
export const RETRO_MS = 2 * 3600_000;
export const retroSince = (now: number) => new Date(now - RETRO_MS).toISOString();
