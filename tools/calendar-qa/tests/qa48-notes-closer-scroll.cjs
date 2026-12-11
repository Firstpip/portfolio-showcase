// 2026-12-11 포스트잇 개선 두 가지
//   ① 정리된 것: 결론 앞에 쓴 사람 배지(= 완료한 사람), 아래 줄은 '○○ 적음' 대신 '○○ 완료 · HH:MM'. 개인 보드엔 이름 없음. 찾기에 완료한 사람 이름.
//   ② 크게 보기·모아 보기: 본문이 아주 길어도 입력 줄(댓글·결론·다음)이 본문에 겹치지 않음 — 본문·댓글만 굴리고 입력 줄은 창 아래에 붙음.
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
(async () => {
  const b = await chromium.launch(); const errs = []; const out = []; const ok = (n, c, x = '') => out.push(`${c ? 'PASS' : 'FAIL'}  ${n}${x !== '' ? '  | ' + x : ''}`);
  const BASE = (process.env.QA_URL || 'http://127.0.0.1:8791') + '/index.html';
  const LONG = Array.from({ length: 30 }, (_, i) => `${i + 1}번째 줄: 긴 본문 내용을 확인하기 위한 문장입니다. 이 줄은 꽤 길게 적어서 줄바꿈도 일어나게 합니다.`).join('\n');
  // 겹침 검사: 가운데 칸 아래 끝 <= 입력 줄 위 끝, 입력 줄은 화면 안, 본문 글자가 가운데 칸 밖으로 그려지지 않음
  const layout = (p, root) => p.evaluate(root => {
    const z = document.querySelector(root + ' .zoom'), s = z.querySelector('.zoom-scroll'), f = z.querySelector('.zoom-foot'), body = z.querySelector('.zoom-body');
    const R = e => e.getBoundingClientRect(), sr = R(s), fr = R(f), zr = R(z);
    return { noOverlap: sr.bottom <= fr.top + 0.5, footIn: fr.bottom <= Math.min(innerHeight, zr.bottom) + 0.5 && fr.top >= zr.top,
      bodyFits: body.scrollHeight <= body.clientHeight + 1, scrolls: s.scrollHeight > s.clientHeight + 1, cls: s.className, footMore: f.classList.contains('more') };
  }, root);

  for (const [name, vp, touch] of [['PC', { width: 1440, height: 900 }, false], ['폰', { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, locale: 'ko-KR', timezoneId: 'Asia/Seoul', hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(BASE + '?reset=1#notes'); await p.waitForSelector('.fpn .card');
    await p.fill('textarea[aria-label="포스트잇 내용"]', LONG); await p.click('.fpn form.cmp button[type=submit]'); await p.waitForTimeout(400);
    const card = p.locator('.fpn .card', { hasText: '1번째 줄' }).first();

    // ② 크게 보기
    await card.locator('button:has-text("댓글")').first().click(); await p.waitForSelector('.fpn-zoom .zoom-foot');
    await p.evaluate(() => document.documentElement.classList.remove('kb-guess')); await p.waitForTimeout(600);
    let L = await layout(p, '.fpn-zoom');
    ok(`${name} 크게 보기: 입력 줄이 본문에 겹치지 않음`, L.noOverlap && L.footIn && L.bodyFits, JSON.stringify(L));
    ok(`${name} 크게 보기: 본문만 굴러감 + 아래 흐림·선`, L.scrolls && /down/.test(L.cls) && L.footMore, JSON.stringify(L));
    ok(`${name} 크게 보기: 댓글 칸에 커서`, (await p.evaluate(() => document.activeElement?.getAttribute('aria-label'))) === '댓글');
    await p.fill('.fpn-zoom input[aria-label="댓글"]', '긴 글 아래 새 댓글'); await p.click('.fpn-zoom button:has-text("등록")'); await p.waitForTimeout(900);
    ok(`${name} 크게 보기: 댓글 달면 목록 끝(새 댓글)이 보임`, await p.evaluate(() => { const s = document.querySelector('.fpn-zoom .zoom-scroll'), c = [...s.querySelectorAll('.cmt')].pop().getBoundingClientRect(), r = s.getBoundingClientRect(); return c.bottom <= r.bottom + 1 && c.top >= r.top; }));
    await p.click('.fpn-zoom button[aria-label="더 보기"]'); await p.click('.fpn-zoom .menu button:has-text("수정")'); await p.waitForTimeout(300);
    ok(`${name} 수정: 저장·취소가 아래 줄, 댓글·결론 칸 숨김`, !!(await p.$('.fpn-zoom .zoom-foot button:has-text("저장")')) && !(await p.$('.fpn-zoom input[aria-label="댓글"]')) && !(await p.$('.fpn-zoom input[aria-label="결론 (선택)"]')));
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    // 짧은 메모는 창이 작게(가운데 칸 안 굴러감)
    await p.locator('.fpn .card', { hasText: '견적 산출 기준' }).first().locator('button:has-text("완료")').click(); await p.waitForSelector('.fpn-zoom .zoom-foot');
    // 폰은 칸에 커서가 들어가면 450ms 뒤 자판 짐작(kb-guess)이 켜진다 — 그 뒤 커서를 빼고 걷어 낸 모양을 잰다
    await p.waitForTimeout(600); await p.evaluate(() => { document.activeElement?.blur(); document.documentElement.classList.remove('kb-guess'); }); await p.waitForTimeout(200);
    L = await layout(p, '.fpn-zoom');
    const zh = await p.evaluate(() => document.querySelector('.fpn-zoom .zoom').getBoundingClientRect().height);
    ok(`${name} 짧은 메모: 안 굴러가고 창이 내용만큼`, !L.scrolls && !L.footMore && zh < vp.height * 0.75, `h=${Math.round(zh)}`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);

    // ② 모아 보기
    await p.click('.fpn .tools button:has-text("모아 보기")'); await p.waitForSelector('.fpn-meet');
    for (let k = 0; k < 12 && !(await p.textContent('.fpn-meet .zoom-body').catch(() => '')).includes('1번째 줄'); k++) { await p.click('.fpn-meet button:has-text("다음 ›")'); await p.waitForTimeout(100); }
    await p.evaluate(() => { document.activeElement?.blur(); document.documentElement.classList.remove('kb-guess'); }); await p.waitForTimeout(300);
    L = await layout(p, '.fpn-meet');
    ok(`${name} 모아 보기: 결론·다음 줄이 본문에 겹치지 않음`, L.noOverlap && L.footIn && L.bodyFits && L.scrolls, JSON.stringify(L));
    await p.fill('.fpn-meet input[aria-label="결론 (선택)"]', '긴 글 결론'); await p.click('.fpn-meet button:has-text("완료")'); await p.waitForTimeout(300);
    await p.click('.fpn-meet button[aria-label="모아 보기 닫기"]'); await p.waitForTimeout(300);

    // ① 정리된 것
    await p.click('.fpn button:has-text("정리된 것")'); await p.waitForTimeout(300);
    const rows = await p.$$eval('.fpn .closed-row', rs => rs.map(r => ({ body: r.querySelector('.body').textContent.slice(0, 12), by: r.querySelector('.res .by')?.getAttribute('aria-label')?.replace(' 작성', '') || null, byText: r.querySelector('.res .by')?.textContent || null,
      res: r.querySelector('.res .res-t')?.textContent || null, meta: r.querySelector('.meta').textContent })));
    const mine = rows.find(r => r.body.startsWith('1번째 줄')), other = rows.find(r => r.body.startsWith('라마바 예약앱')), noRes = rows.find(r => r.body.startsWith('주간 회의'));
    ok(`${name} 정리된 것: 결론 앞 배지 = 완료한 사람(이름 글자 없이 동그라미만)`, mine?.by === '이나래' && mine.byText === '이' && mine.res === '긴 글 결론' && other?.by === '김가람' && other.byText === '김', JSON.stringify([mine, other]));
    ok(`${name} 정리된 것: 아래 줄 '○○ 완료 · HH:MM', '적음'·'완료' 알약 없음`, rows.every(r => !r.meta.includes('적음')) && /^이나래 완료 · \d\d:\d\d$/.test(mine.meta) && /^김가람 완료 · \d\d:\d\d$/.test(noRes?.meta || ''), JSON.stringify(rows.map(r => r.meta)));
    ok(`${name} 정리된 것: 결론 없으면 배지 없음`, noRes && noRes.by === null && noRes.res === null);
    // 긴 본문은 4줄까지만 + [더 보기]/[접기], 짧은 것엔 버튼 없음
    const longRow = p.locator('.fpn .closed-row', { hasText: '1번째 줄' });
    const bodyH = () => longRow.locator('.body').evaluate(e => ({ h: e.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(e).lineHeight) }));
    let bh = await bodyH();
    ok(`${name} 정리된 것: 긴 본문 4줄까지만 + 더 보기`, bh.h <= bh.lh * 4 + 2 && (await longRow.locator('button:has-text("더 보기")').count()) === 1, JSON.stringify(bh));
    await longRow.locator('button:has-text("더 보기")').click(); await p.waitForTimeout(150); bh = await bodyH();
    ok(`${name} 정리된 것: 더 보기 → 전부, 접기 → 다시 4줄`, bh.h > bh.lh * 20 && (await longRow.locator('button:has-text("접기")').count()) === 1 &&
      (await (async () => { await longRow.locator('button:has-text("접기")').click(); await p.waitForTimeout(150); const x = await bodyH(); return x.h <= x.lh * 4 + 2; })()));
    ok(`${name} 정리된 것: 짧은 본문엔 더 보기 없음`, (await p.locator('.fpn .closed-row', { hasText: '주간 회의 따로' }).locator('button:has-text("더 보기")').count()) === 0);
    await p.fill('.fpn .lf-q input', '25번째'); await p.waitForTimeout(250); bh = await bodyH();
    ok(`${name} 정리된 것: 찾기 중엔 다 펼침(찾은 말이 4줄 밖이어도 보임), 버튼 없음`, bh.h > bh.lh * 20 && (await longRow.locator('button.more-t').count()) === 0);
    await p.fill('.fpn .lf-q input', '김가람'); await p.waitForTimeout(250);
    const found = await p.$$eval('.fpn .closed-row .body', ms => ms.map(m => m.textContent.slice(0, 12)));
    ok(`${name} 찾기: 완료한 사람 이름으로도 찾힘(적은 사람은 다름)`, found.some(t => t.startsWith('주간 회의')) && found.some(t => t.startsWith('라마바')), JSON.stringify(found));
    await p.fill('.fpn .lf-q input', '');
    // 휴지통 찾기는 적은 사람 이름만 — 완료한 사람은 휴지통에 안 보이므로 그 이름으로 걸리면 안 됨
    p.once('dialog', d => d.accept());
    await p.locator('.fpn .closed-row', { hasText: '라마바 예약앱' }).locator('button:has-text("삭제")').click(); await p.waitForTimeout(400);
    await p.click('.fpn .trashbtn'); await p.waitForTimeout(300);
    const inTrash = async q => { await p.fill('.fpn section[aria-label="휴지통"] .lf-q input', q); await p.waitForTimeout(250); return p.$$eval('.fpn .closed-row .body', ms => ms.some(m => m.textContent.startsWith('라마바'))); };
    ok(`${name} 휴지통 찾기: 완료한 사람(안 보임) 이름으론 안 걸리고 적은 사람 이름으론 걸림`, !(await inTrash('김가람')) && (await inTrash('이나래')));
    await p.fill('.fpn section[aria-label="휴지통"] .lf-q input', ''); await p.click('.fpn button:has-text("정리된 것")'); await p.waitForTimeout(250);

    // 개인 보드: 이름 없이 '완료 · HH:MM'
    await p.click('.fpn .scope [role=tab]:has-text("개인")'); await p.waitForTimeout(150);
    const ta = 'textarea[aria-label="포스트잇 내용"]';
    await p.fill(ta, '개인 정리 시험'); await p.click('.fpn form.cmp button[type=submit]'); await p.waitForTimeout(300);
    await p.click('.fpn button:has-text("붙어 있는 것")').catch(() => {}); await p.waitForTimeout(150);
    await p.locator('.fpn .card', { hasText: '개인 정리 시험' }).first().locator('button:has-text("완료")').click(); await p.waitForSelector('.fpn-zoom .zoom-foot');
    await p.fill('.fpn-zoom input[aria-label="결론 (선택)"]', '혼자 정리'); await p.click('.fpn-zoom button:has-text("완료")'); await p.waitForTimeout(300);
    await p.click('.fpn button:has-text("정리된 것")'); await p.waitForTimeout(250);
    const pr = await p.$$eval('.fpn .closed-row', rs => rs.map(r => ({ by: !!r.querySelector('.res .by'), meta: r.querySelector('.meta').textContent })));
    ok(`${name} 개인 보드: 이름·배지 없이 '완료 · HH:MM'`, pr.length > 0 && pr.every(r => !r.by && /^완료 · \d\d:\d\d$/.test(r.meta)), JSON.stringify(pr));
    await ctx.close();
  }
  ok('콘솔 오류 없음', errs.length === 0, errs.join(' | '));
  console.log(out.join('\n')); await b.close();
})();
