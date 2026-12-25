// 결과물 방문 배지·상세: 발주처 유력 / 미확인 / 제외 (?demo=visits)
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
(async () => {
  const b = await chromium.launch(); const errs = []; const ok = (n, c, x = '') => console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${x !== '' ? '  | ' + x : ''}`);
  for (const [name, viewport] of [['PC', { width:1440, height:900 }], ['폰', { width:390, height:844 }]]) {
    const ctx = await b.newContext({ viewport, locale:'ko-KR', timezoneId:'Asia/Seoul' });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto((process.env.QA_URL || 'http://127.0.0.1:8791') + '/index.html?n=4&demo=visits');
    await p.locator('[title^="발주처 유력 방문"]:visible').first().waitFor({ timeout:8000 });
    const badge = t => p.locator(`[title^="${t}"]:visible`);
    const g = await badge('발주처 유력 방문').first(), u = await badge('미확인 방문').first();
    ok(`${name}: 유력 배지 1개(미확인은 툴팁에)`, await badge('발주처 유력 방문').count() === 1 && /1회.*미확인 2회 별도/.test(await g.getAttribute('title')), await g.innerText());
    ok(`${name}: 미확인만 있으면 물음표 배지`, await badge('미확인 방문').count() === 1 && /^👀\?\d+\/\d+$/.test(await u.innerText()), await u.innerText());
    if (process.env.SHOT) await p.screenshot({ path:`${process.env.SHOT}/${name === 'PC' ? 'pc' : 'phone'}-list.png` });
    await p.locator('text=가나다 물류 배차 관리').locator('visible=true').first().click();
    const btn = t => p.getByRole('button', { name:new RegExp(`^${t} \\d+회`) });
    await btn('발주처 유력').waitFor({ timeout:8000 });
    const n = async t => (await btn(t).innerText()).match(/(\d+)회/)[1];
    ok(`${name}: 상세 유력 1 · 미확인 2 · 제외 3`, [await n('발주처 유력'), await n('미확인'), await n('제외')].join() === '1,2,3', [await n('발주처 유력'), await n('미확인'), await n('제외')].join());
    ok(`${name}: 유력이 처음부터 펼쳐짐`, await btn('발주처 유력').getAttribute('aria-expanded') === 'true');
    await btn('미확인').click();
    ok(`${name}: 미확인을 누르면 바뀌고 다시 누르면 접힘`, await btn('미확인').getAttribute('aria-expanded') === 'true' && await btn('발주처 유력').getAttribute('aria-expanded') === 'false');
    if (process.env.SHOT) await p.screenshot({ path:`${process.env.SHOT}/${name === 'PC' ? 'pc' : 'phone'}-detail.png` });
    await btn('미확인').click(); ok(`${name}: 접힘`, await btn('미확인').getAttribute('aria-expanded') === 'false');
    await ctx.close();
  }
  console.log('ERR', JSON.stringify(errs)); await b.close();
})().catch(e => { console.log('FAIL  실행 오류 | ' + e.message); process.exit(1); });
