// 워크룸에서 여는 결과물 링크 — 누르는 순간에만 ?internal=1 을 붙여 그 브라우저에 팀 표식을 심는다 (assets/sv.js).
//   왜: 표식은 결과물과 같은 출처(firstpip.github.io)에 있어야 하는데 워크룸은 다른 출처로 옮겨 직접 심을 수 없다.
//   href 에 늘 붙여 두지 않는다 — 링크를 복사해 발주처에 보내면 발주처가 팀으로 빠진다. 열린 뒤엔 sv.js 가 주소에서 지운다.
export function internalDemoUrl(url) {
  let u;
  try { u = new URL(String(url || '')); } catch { return null; }
  if (u.protocol !== 'https:' || u.hostname !== 'firstpip.github.io') return null;
  if (!/^\/portfolio-showcase\/[^/]+\/portfolio-\d+(\/|$)/.test(u.pathname)) return null;
  u.searchParams.set('internal', '1');
  return u.href;
}

// <a> 의 onClick·onAuxClick(가운데 버튼). 기본 동작을 막지 않아 새 탭·Ctrl 클릭이 그대로 된다.
export function markTeamOpen(e) {
  const a = e.currentTarget, href = a.getAttribute('href'), marked = internalDemoUrl(href);
  if (!marked || e.button === 2) return;
  a.setAttribute('href', marked);
  setTimeout(() => a.setAttribute('href', href), 0);
}
