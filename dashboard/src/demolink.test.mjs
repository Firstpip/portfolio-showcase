import assert from 'node:assert/strict';
import { internalDemoUrl, markTeamOpen } from './demolink.mjs';

const P = 'https://firstpip.github.io/portfolio-showcase/261224_a/portfolio-1/';
assert.equal(internalDemoUrl(P), P + '?internal=1');
assert.equal(internalDemoUrl(P.replace('firstpip', 'Firstpip')), P + '?internal=1');
assert.equal(internalDemoUrl(P + '?k=1#top'), P + '?k=1&internal=1#top');
for (const u of ['https://example.com/portfolio-showcase/a/portfolio-1/', 'https://firstpip.github.io/demos/a/', 'javascript:alert(1)', '', null]) assert.equal(internalDemoUrl(u), null);

const link = (href) => ({ href, getAttribute() { return this.href; }, setAttribute(_, v) { this.href = v; } });
const a = link(P);
markTeamOpen({ currentTarget: a, button: 0 });
assert.equal(a.href, P + '?internal=1');
await new Promise(r => setTimeout(r, 5));
assert.equal(a.href, P);   // 복사되는 주소는 깨끗하게 돌아온다
markTeamOpen({ currentTarget: a, button: 2 });
assert.equal(a.href, P);
console.log('결과물 링크 팀 표식: 통과');
