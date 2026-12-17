// 2026-12-17 포스트잇 언급(@이름)
//   붙이기·댓글·수정 칸에서 '@' → 팀원 목록(나 빼고), 이어 치면 좁혀짐, ↑↓·Enter/탭으로 넣기, Esc 는 목록만 닫음,
//   본문·댓글의 '@이름' 강조(나는 더 진하게), 메일 주소는 아님, 개인 보드는 목록 없음. 알림 판단은 calendar-push/notes.test.ts.
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
(async () => {
  const b = await chromium.launch(); const errs = []; const out = []; const ok = (n, c, x = '') => out.push(`${c ? 'PASS' : 'FAIL'}  ${n}${x !== '' ? '  | ' + x : ''}`);
  const BASE = (process.env.QA_URL || 'http://127.0.0.1:8791') + '/index.html';
  const names = async p => { await p.waitForTimeout(120); return p.$$eval('.fpn-ment [role=option]', bs => bs.map(x => x.textContent.trim().slice(1))); };
  const inView = p => p.evaluate(() => { const r = document.querySelector('.fpn-ment')?.getBoundingClientRect(); return !!r && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth; });
  const C = 'textarea[aria-label="포스트잇 내용"]';

  for (const [name, vp, touch] of [['PC', { width: 1440, height: 900 }, false], ['폰', { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, locale: 'ko-KR', timezoneId: 'Asia/Seoul', hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(BASE + '?reset=1#notes'); await p.waitForSelector('.fpn .card');
    const pick = async who => touch ? p.tap(`.fpn-ment [role=option]:has-text("${who}")`) : p.click(`.fpn-ment [role=option]:has-text("${who}")`);

    ok(`${name} 붙이기 칸 안내에 @이름 언급`, (await p.getAttribute(C, 'placeholder')).includes('@이름'));
    await p.click(C); await p.keyboard.type('회의 @');
    ok(`${name} @ 치면 목록: 나(이나래) 빼고 팀원`, JSON.stringify(await names(p)) === JSON.stringify(['김가람', '박다온', '최라온']), JSON.stringify(await names(p)));
    ok(`${name} 목록이 화면 안`, await inView(p));
    await p.keyboard.type('박');
    ok(`${name} 이어 치면 좁혀짐`, JSON.stringify(await names(p)) === '["박다온"]', JSON.stringify(await names(p)));
    if (touch) await pick('박다온'); else await p.keyboard.press('Enter');
    await p.waitForTimeout(150);
    ok(`${name} 고르면 '@박다온 '으로 바뀌고 목록 닫힘, 칸에 커서`, (await p.inputValue(C)) === '회의 @박다온 ' && !(await p.$('.fpn-ment')) && await p.evaluate(() => document.activeElement?.getAttribute('aria-label') === '포스트잇 내용'), JSON.stringify(await p.inputValue(C)));
    ok(`${name} 고를 때 붙이지 않음(Enter 가 목록에 먼저)`, !(await p.$('.fpn .card:has-text("회의 @박다온")')));
    if (!touch) {
      await p.keyboard.type('@'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Tab');
      ok('PC ↓↓ Tab → 세 번째(최라온)', (await p.inputValue(C)) === '회의 @박다온 @최라온 ', JSON.stringify(await p.inputValue(C)));
      await p.keyboard.type('@김'); await p.keyboard.press('Escape');
      ok('PC Esc 는 목록만 닫고 글은 그대로', !(await p.$('.fpn-ment')) && (await p.inputValue(C)) === '회의 @박다온 @최라온 @김');
      await p.keyboard.press('Backspace'); await p.keyboard.press('Backspace');
    }
    await p.keyboard.type('@이나래 a@b.com 메일');
    ok(`${name} 메일 주소의 @ 는 목록 없음`, !(await p.$('.fpn-ment')));
    await p.click('.fpn form.cmp button[type=submit]'); await p.waitForTimeout(400);
    const card = p.locator('.fpn .card', { hasText: '회의 @박다온' }).first();
    const ments = await card.locator('.ment').evaluateAll(es => es.map(e => [e.textContent, e.classList.contains('me')]));
    const want = touch ? [['@박다온', false], ['@이나래', true]] : [['@박다온', false], ['@최라온', false], ['@이나래', true]];
    ok(`${name} 카드에 @이름 강조, 나를 언급하면 더 진하게, 메일 주소는 그냥 글자`, JSON.stringify(ments) === JSON.stringify(want), JSON.stringify(ments));

    // 댓글(크게 보기 창)
    await card.locator('button:has-text("댓글")').first().click(); await p.waitForSelector('.fpn-zoom input[aria-label="댓글"]');
    const ci = '.fpn-zoom input[aria-label="댓글"]';
    await p.click(ci); await p.keyboard.type('@김');
    ok(`${name} 댓글 칸에서도 목록, 화면 안`, JSON.stringify(await names(p)) === '["김가람"]' && await inView(p));
    if (!touch) {
      await p.keyboard.press('Escape'); await p.waitForTimeout(100);
      ok('PC 크게 보기: Esc 는 목록만 닫고 창은 그대로', !(await p.$('.fpn-ment')) && !!(await p.$('.fpn-zoom')));
      await p.keyboard.type('a');  await p.keyboard.press('Backspace'); await p.keyboard.press('Backspace'); await p.keyboard.type('김');
    }
    await pick('김가람'); await p.keyboard.type('확인 부탁'); await p.waitForTimeout(100);
    ok(`${name} 댓글에 넣어짐`, (await p.inputValue(ci)) === '@김가람 확인 부탁', JSON.stringify(await p.inputValue(ci)));
    await p.click('.fpn-zoom button:has-text("등록")'); await p.waitForTimeout(500);
    ok(`${name} 댓글의 @이름 강조`, (await p.$$eval('.fpn-zoom .cmt-body .ment', es => es.map(e => e.textContent))).includes('@김가람'));
    // 수정
    await p.click('.fpn-zoom button[aria-label="더 보기"]'); await p.click('.fpn-zoom .menu button:has-text("수정")'); await p.waitForTimeout(200);
    await p.focus('.fpn-zoom textarea[aria-label="포스트잇 수정"]'); await p.keyboard.press('End'); await p.keyboard.type(' @최');
    ok(`${name} 수정 칸에서도 목록`, JSON.stringify(await names(p)) === '["최라온"]');
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(250);

    // 개인 보드
    await p.click('.fpn .scope button:has-text("개인")'); await p.waitForTimeout(200);
    await p.click(C); await p.keyboard.type('@');
    ok(`${name} 개인 보드: @ 쳐도 목록 없음, 안내도 없음`, !(await p.$('.fpn-ment')) && !(await p.getAttribute(C, 'placeholder')).includes('@'));
    await p.fill(C, '');
    await p.screenshot({ path: `tools/calendar-qa/tests/shots/qa49-${touch ? 'phone' : 'pc'}.png` });
    await ctx.close();
  }
  ok('콘솔 오류 없음', errs.length === 0, errs.slice(0, 3).join(' / '));
  console.log(out.join('\n')); await b.close();
})();
