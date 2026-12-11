// 2026-12-11 포스트잇 공유·개인: 화면 맨 위 [공유 | 개인] 탭으로 보드를 나눔(기본 공유, PC·폰 같은 모양·전체 폭 반반).
//   남의 개인 메모는 안 내려옴(모의 RLS), 보드마다 목록·붙이기·초안·정리된 것·휴지통이 따로, 개인 보드엔 모아 보기·사람 칩 없음,
//   공유하기/개인으로 바꾸기(남 댓글 있으면 막힘)·되돌리기, 탭 새 글 수(남 개인 메모 안 셈·공유하면 셈), 점선 없음
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
(async () => {
  const b = await chromium.launch(); const errs = []; const out = []; const ok = (n, c, x = '') => out.push(`${c ? 'PASS' : 'FAIL'}  ${n}${x !== '' ? '  | ' + x : ''}`);
  const BASE = (process.env.QA_URL || 'http://127.0.0.1:8791') + '/index.html';
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(BASE + '?reset=1#notes'); await p.waitForSelector('.fpn .card');
  const DB = () => p.evaluate(() => window.__mock.DB.team_notes.map(n => ({ ...n })));
  const TA = 'textarea[aria-label="포스트잇 내용"]';
  const tab = v => `.fpn .scope [role=tab]:has-text("${v}")`;
  const go = async v => { await p.click(tab(v)); await p.waitForTimeout(150); };
  const onTab = async () => (await p.getAttribute(tab('개인'), 'aria-selected')) === 'true' ? '개인' : '공유';
  const has = t => p.locator('.fpn .card', { hasText: t }).count();

  // 1) 맨 위 탭: 기본 공유, 전체 폭 반반, 입력칸 위
  ok('열면 공유 탭', (await onTab()) === '공유');
  const lay = await p.evaluate(() => { const t = document.querySelector('.fpn .scope').getBoundingClientRect(), f = document.querySelector('.fpn form.cmp').getBoundingClientRect(), bs = [...document.querySelectorAll('.fpn .scope [role=tab]')].map(x => x.getBoundingClientRect());
    return { above: t.bottom <= f.top, alignL: Math.abs(t.left - f.left) < 1, w: Math.round(t.width), half: Math.abs(bs[0].width - bs[1].width) < 2, left: bs[0].left < bs[1].left, h: Math.round(bs[0].height) }; });
  ok('PC: 탭은 입력칸 위 왼쪽·알맞은 폭(200~320px)·같은 크기 두 칸(공유 왼쪽)', lay.above && lay.alignL && lay.w >= 200 && lay.w <= 320 && lay.half && lay.left && lay.h >= 38, JSON.stringify(lay));
  ok('공유 보드: 개인 메모 없음', (await has('제안서 초안 목차')) === 0 && (await p.$$('.fpn .card.priv')).length === 0);
  ok('남의 개인 메모는 어디에도 없음', !(await p.textContent('.fpn')).includes('박다온 개인 메모'));
  ok('공유 보드: 사람 칩·모아 보기 있음, 공유/개인 칩 없음', !!(await p.$('.fpn .who')) && !!(await p.$('.fpn .tools button:has-text("모아 보기")')) && !(await p.textContent('.fpn .who')).includes('개인'));
  ok('점선 없음(입력칸·탭)', await p.evaluate(() => [...document.querySelectorAll('.fpn form.cmp, .fpn .scope, .fpn .scope button')].every(e => getComputedStyle(e).borderTopStyle !== 'dashed' && getComputedStyle(e).outlineStyle !== 'dashed')));

  // 2) 개인 보드
  await go('개인');
  ok('개인 보드: 내 개인 메모만', (await has('제안서 초안 목차')) === 1 && (await p.$$eval('.fpn .card', cs => cs.every(c => c.classList.contains('priv')))));
  ok('개인 보드: 모아 보기·사람 칩 없음', !(await p.$('.fpn .tools button:has-text("모아 보기")')) && !(await p.$('.fpn .who')));
  ok('개인 보드: 안내 문구', (await p.getAttribute(TA, 'placeholder')).includes('나만 보는'));
  const mineP = p.locator('.fpn .card', { hasText: '제안서 초안 목차' });
  ok('개인 카드: 실선·자물쇠 개인(이름 대신)', await mineP.evaluate(c => getComputedStyle(c).borderTopStyle === 'solid') && (await mineP.locator('.meta .lock').textContent()) === '개인' && (await mineP.locator('.meta .nm').count()) === 0);
  await p.fill(TA, '개인 할 일: 견적서 서식 정리'); await p.press(TA, 'Enter'); await p.waitForTimeout(200);
  let row = (await DB()).find(n => n.body === '개인 할 일: 견적서 서식 정리');
  ok('개인 보드에서 붙이면 개인(visibility·shared_at)', row?.visibility === 'private' && row.shared_at === null && (await has('개인 할 일')) === 1);
  await go('공유');
  ok('공유 보드엔 안 보임', (await has('개인 할 일')) === 0);
  await p.fill(TA, '공유 보드에서 붙인 메모'); await p.press(TA, 'Enter'); await p.waitForTimeout(200);
  ok('공유 보드에서 붙이면 공유', (await DB()).find(n => n.body === '공유 보드에서 붙인 메모')?.visibility === 'team');

  // 3) 초안은 보드마다 따로(탭을 바꿔 다른 보드로 붙는 일이 없게), 새로 열면 공유 탭
  await p.fill(TA, '공유 초안');
  await go('개인'); ok('탭 바꾸면 그 보드의 초안(개인은 비어 있음)', (await p.inputValue(TA)) === '');
  await p.fill(TA, '개인 초안');
  await go('공유'); ok('공유로 돌아오면 공유 초안', (await p.inputValue(TA)) === '공유 초안');
  await go('개인'); await p.reload(); await p.waitForSelector('.fpn .card');
  ok('새로고침하면 공유 탭·공유 초안', (await onTab()) === '공유' && (await p.inputValue(TA)) === '공유 초안');
  await go('개인'); ok('개인 초안도 남음', (await p.inputValue(TA)) === '개인 초안');
  await p.fill(TA, ''); await go('공유'); await p.fill(TA, ''); await p.waitForTimeout(50);
  ok('초안 지우면 기억도 지움', await p.evaluate(() => localStorage.getItem('fp_notes_draft') === null && localStorage.getItem('fp_notes_draft:private') === null));

  // 4) 모아 보기: 공유만
  const teamOpen = (await DB()).filter(n => !n.deleted_at && n.status === 'open' && !n.pinned && n.visibility !== 'private').length;
  await p.click('.fpn .tools button:has-text("모아 보기")'); await p.waitForSelector('.fpn-meet');
  ok('모아 보기 장 수 = 공유만', (await p.textContent('.fpn-meet .meet-count')).endsWith(`/ ${teamOpen}`));
  let sawPriv = false;
  for (let i = 0; i < teamOpen; i++) { if (/제안서 초안|개인 할 일/.test(await p.textContent('.fpn-meet .zoom-body'))) sawPriv = true; await p.click('.fpn-meet button:has-text("다음 ›")'); await p.waitForTimeout(80); }
  ok('모아 보기에 개인 메모 안 나옴', !sawPriv);
  await p.click('.fpn-meet [aria-label="모아 보기 닫기"]'); await p.waitForTimeout(200);

  // 5) 개인 → 공유하기 → 되돌리기
  await go('개인');
  await mineP.locator('button[aria-label="더 보기"]').click();
  ok('개인 메모 메뉴 = 수정·고정·공유하기·삭제', JSON.stringify(await mineP.locator('[role=menuitem]').allTextContents()) === '["수정","고정","공유하기","삭제"]');
  await mineP.locator('[role=menuitem]:has-text("공유하기")').click(); await p.waitForTimeout(200);
  row = (await DB()).find(n => n.id === 'note-mine-private');
  ok('공유하기: visibility team·shared_at 지금', row.visibility === 'team' && Date.now() - new Date(row.shared_at) < 10000);
  ok('개인 보드에서 빠짐·안내 "공유 탭으로 옮겼어요"', (await has('제안서 초안 목차')) === 0 && (await p.textContent('.fpn-undo')).includes('공유 탭으로 옮겼어요'));
  await p.click('.fpn-undo button'); await p.waitForTimeout(250);
  ok('되돌리기 → 다시 개인 보드에', (await DB()).find(n => n.id === 'note-mine-private').visibility === 'private' && (await has('제안서 초안 목차')) === 1);

  // 6) 공유 → 개인으로 바꾸기: 남 댓글 없으면 됨, 있으면 막힘
  await go('공유');
  const teamCard = p.locator('.fpn .card', { hasText: '가나다물류' });
  await teamCard.locator('button[aria-label="더 보기"]').click();
  await teamCard.locator('[role=menuitem]:has-text("개인으로 바꾸기")').click(); await p.waitForTimeout(200);
  ok('내 공유 메모 → 개인 탭으로', (await DB()).find(n => n.body.startsWith('가나다물류')).visibility === 'private' && (await has('가나다물류')) === 0 && (await p.textContent('.fpn-undo')).includes('개인 탭으로 옮겼어요'));
  await p.click('.fpn-undo button'); await p.waitForTimeout(250);
  ok('되돌리기 → 다시 공유', (await DB()).find(n => n.body.startsWith('가나다물류')).visibility === 'team' && (await has('가나다물류')) === 1);
  await p.evaluate(async () => { const m = window.__mock; const n = m.DB.team_notes.find(x => x.body.startsWith('가나다물류')); await m.asOther(() => m.from('team_note_comments').insert({ note_id: n.id, body: '계약서 3조 보면 돼요', created_by: '33333333-3333-3333-3333-333333333333' }).exec()); });
  await p.waitForTimeout(500);
  await teamCard.locator('button[aria-label="더 보기"]').click();
  const dis = teamCard.locator('[role=menuitem]:has-text("개인으로 바꾸기")');
  ok('남 댓글 있으면 개인으로 바꾸기 꺼짐·이유', (await dis.isDisabled()) && (await dis.textContent()).includes('다른 사람 댓글이 있어'));
  await p.keyboard.press('Escape');
  const deny = await p.evaluate(async () => { const m = window.__mock; const n = m.DB.team_notes.find(x => x.body.startsWith('가나다물류')); const r = await m.from('team_notes').update({ visibility: 'private' }).eq('id', n.id); return r.error?.code; });
  ok('DB(모의 트리거)도 막음', deny === '42501', deny);
  const deny2 = await p.evaluate(async () => { const m = window.__mock; const n = m.DB.team_notes.find(x => x.body.startsWith('연말 휴가')); const r = await m.from('team_notes').update({ visibility: 'private' }).eq('id', n.id); return r.error?.code; });
  ok('남의 메모 공개 범위는 못 바꿈', deny2 === '42501', deny2);

  // 7) 크게 보기(개인)
  await go('개인');
  await mineP.locator('.body').click(); await p.waitForSelector('.fpn-zoom');
  ok('크게 보기: 머리줄 자물쇠 개인·점선 없음', (await p.textContent('.fpn-zoom .zoom-head')).includes('개인') && await p.$eval('.fpn-zoom .zoom', z => getComputedStyle(z).borderTopStyle === 'solid'));
  await p.click('.fpn-zoom [aria-label="더 보기"]');
  ok('크게 보기 메뉴에도 공유하기', (await p.locator('.fpn-zoom [role=menuitem]').allTextContents()).includes('공유하기'));
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);

  // 8) 정리된 것·휴지통도 보드마다
  await p.locator('.fpn .card', { hasText: '개인 할 일: 견적서' }).locator('button:has-text("완료")').click();
  await p.waitForSelector('.fpn-zoom'); await p.click('.fpn-zoom button:has-text("완료")'); await p.waitForTimeout(250);
  await p.locator('.fpn .card', { hasText: '제안서 초안 목차' }).locator('button[aria-label="더 보기"]').click();
  await p.locator('.fpn .card', { hasText: '제안서 초안 목차' }).locator('[role=menuitem]:has-text("삭제")').click(); await p.waitForTimeout(250);
  await p.click('.fpn .seg button:has-text("정리된 것")'); await p.waitForTimeout(200);
  ok('개인 정리된 것 = 개인 것만', (await p.$$eval('.fpn .closed-row', rs => rs.map(r => r.textContent))).every(t => t.includes('개인 할 일')) && (await p.$$('.fpn .closed-row')).length === 1);
  await p.click('.fpn .trashbtn'); await p.waitForTimeout(150);
  ok('개인 휴지통 = 개인 것만', (await p.$$eval('.fpn .closed-row', rs => rs.map(r => r.textContent))).every(t => t.includes('제안서 초안')) && (await p.$$('.fpn .closed-row')).length === 1);
  await go('공유');
  ok('공유 휴지통엔 개인 것 없음', !(await p.textContent('.fpn')).includes('제안서 초안 목차'));
  await p.click('.fpn .tlink:has-text("정리된 것")'); await p.waitForTimeout(150);
  ok('공유 정리된 것엔 개인 것 없음', !(await p.textContent('.fpn')).includes('개인 할 일'));
  await p.click('.fpn .seg button:has-text("붙어 있는 것")'); await p.waitForTimeout(150);

  // 9) 탭 새 글 수: 남의 개인 메모는 세지 않고, 남이 오래된 개인 메모를 공유하면 셈
  await p.goto(BASE + '#calendar'); await p.waitForTimeout(1200);
  const nav = () => p.$eval('.app-brand nav', n => n.textContent);
  await p.evaluate(async () => { const m = window.__mock; await m.asOther(() => m.from('team_notes').insert({ body: '다온 혼자 보는 메모', visibility: 'private', created_by: '33333333-3333-3333-3333-333333333333' }).exec()); });
  await p.waitForTimeout(800);
  ok('남의 개인 메모는 탭 수에 안 셈', !/포스트잇\d/.test(await nav()), await nav());
  await p.evaluate(async () => { const m = window.__mock; const n = m.DB.team_notes.find(x => x.id === 'note-other-private'); await m.asOther(() => m.from('team_notes').update({ visibility: 'team' }).eq('id', n.id).exec()); });
  await p.waitForTimeout(800);
  ok('남이 개인 메모를 공유하면 +1(적은 때가 오래돼도)', /포스트잇1$/.test(await nav()), await nav());
  await p.click('.app-brand nav button:has-text("포스트잇")'); await p.waitForSelector('.fpn .card');
  const shared = p.locator('.fpn .card', { hasText: '박다온 개인 메모' });
  ok('공유된 메모는 공유 보드에 새 글로', (await shared.count()) === 1 && (await shared.locator('.newdot').count()) === 1);

  // 10) 폰: 탭은 입력칸 위 같은 폭 반반, 입력칸 넓음
  const q = await (await b.newContext({ viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul' })).newPage();
  q.on('pageerror', e => errs.push('폰: ' + e.message));
  await q.goto(BASE + '?reset=1#notes'); await q.waitForSelector('.fpn .card');
  const ph = await q.evaluate(() => { const t = document.querySelector('.fpn .scope').getBoundingClientRect(), f = document.querySelector('.fpn form.cmp'), fr = f.getBoundingClientRect(), bs = [...document.querySelectorAll('.fpn .scope [role=tab]')].map(x => x.getBoundingClientRect());
    return { above: t.bottom <= fr.top, sameW: Math.abs(t.width - fr.width) < 1, half: Math.abs(bs[0].width - bs[1].width) < 2, h: Math.round(bs[0].height), over: f.scrollWidth > f.clientWidth + 1 || fr.right > innerWidth, ta: Math.round(f.querySelector('textarea').getBoundingClientRect().width) }; });
  ok('폰: 탭은 입력칸 위·같은 폭·반반·40px', ph.above && ph.sameW && ph.half && ph.h >= 40, JSON.stringify(ph));
  ok('폰: 붙이기 칸 넘침 없음·입력칸 250px 이상', !ph.over && ph.ta >= 250, JSON.stringify(ph));
  await q.click('.fpn .scope [role=tab]:has-text("개인")'); await q.waitForTimeout(150);
  ok('폰: 개인 카드 아래 줄 안 잘림', await q.locator('.fpn .card.priv').first().evaluate(c => { const m = c.querySelector('.foot .meta'); return m.scrollWidth <= m.clientWidth + 1; }));
  const tiny = await q.$$eval('.fpn button', bs => bs.filter(b => b.offsetParent && b.getBoundingClientRect().height < 38).map(b => b.textContent.trim().slice(0, 8)));
  ok('폰: 버튼 높이 38px 이상', tiny.length === 0, tiny.join(','));

  ok('콘솔 오류 없음', errs.length === 0, errs.join(' / '));
  console.log(out.join('\n')); console.log(`\n${out.filter(l => l.startsWith('PASS')).length}/${out.length} PASS`); await b.close();
})();
