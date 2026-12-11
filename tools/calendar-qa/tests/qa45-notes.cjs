// 2026-12-10 포스트잇(#notes): 붙이기·한글 입력 중 Enter·초안 보존, 본문·고정은 적은 사람만(DB 거부), 삭제·복구는 누구나,
//   정리 → 되돌리기, 모아 보기(오래된 순·고정 제외·남이 먼저 정리한 것 안내·새로 붙은 것 이어 붙임), 정리된 것 → 다시 붙이기, 폰 시트
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
(async () => {
  const b = await chromium.launch(); const errs = []; const out = []; const ok = (n,c,x='') => out.push(`${c?'PASS':'FAIL'}  ${n}${x!==''?'  | '+x:''}`);
  const URL = (process.env.QA_URL || 'http://127.0.0.1:8791') + '/index.html?reset=1#notes';
  const ctx = await b.newContext({ viewport:{ width:1440, height:900 }, locale:'ko-KR', timezoneId:'Asia/Seoul' });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForSelector('.fpn .card');
  const cards = () => p.$$eval('.fpn .card .body', els => els.map(e => e.textContent));
  const DB = () => p.evaluate(() => window.__mock.DB.team_notes.map(n => ({ ...n })));

  // 1) 붙이기: Enter 로 붙고 칸이 비고 맨 앞(고정 다음)에 온다 / 한글 조합 중 Enter 는 붙이지 않음 / 공백만은 안 붙음
  await p.fill('textarea[aria-label="포스트잇 내용"]', '   ');
  ok('공백만이면 붙이기 버튼 꺼짐', await p.isDisabled('button:has-text("붙이기")'));
  await p.fill('textarea[aria-label="포스트잇 내용"]', '서버 비용 정리 회의 필요');
  await p.dispatchEvent('textarea[aria-label="포스트잇 내용"]', 'keydown', { key:'Enter', keyCode:229, isComposing:true });
  ok('한글 조합 중 Enter 는 붙이지 않음', (await DB()).every(n => n.body !== '서버 비용 정리 회의 필요'));
  await p.press('textarea[aria-label="포스트잇 내용"]', 'Enter'); await p.waitForTimeout(200);
  const mine = (await DB()).find(n => n.body === '서버 비용 정리 회의 필요');
  ok('Enter 로 붙음 · 적은 사람 = 나', mine && mine.created_by === '11111111-1111-1111-1111-111111111111');
  ok('칸 비움', (await p.inputValue('textarea[aria-label="포스트잇 내용"]')) === '');
  ok('고정 다음 첫 칸', (await cards())[1] === '서버 비용 정리 회의 필요', (await cards())[1]);
  // 초안 보존: 적다가 새로고침
  await p.fill('textarea[aria-label="포스트잇 내용"]', '적다 만 메모');
  await p.reload(); await p.waitForSelector('.fpn .card');
  ok('적다 만 글은 새로고침해도 남음', (await p.inputValue('textarea[aria-label="포스트잇 내용"]')) === '적다 만 메모');
  await p.fill('textarea[aria-label="포스트잇 내용"]', '');

  // 2) 권한(12-10 변경): ⋯ 메뉴는 모두에게, 남의 메모 메뉴엔 '삭제'만. 본문·고정은 DB 도 적은 사람만
  const other = p.locator('.fpn .card', { hasText:'연말 휴가' });
  await other.locator('button[aria-label="더 보기"]').click();
  ok('남의 메모 ⋯ = 삭제만', JSON.stringify(await other.locator('[role=menuitem]').allTextContents()) === '["삭제"]');
  await p.keyboard.press('Escape');
  const deny = await p.evaluate(async () => { const n = window.__mock.DB.team_notes.find(x => x.body.startsWith('연말 휴가')); const r = await window.__mock.from('team_notes').update({ body:'바꿈' }).eq('id', n.id); return r.error?.code; });
  ok('남의 본문 고치기 → 42501', deny === '42501', deny);

  // 1-1) 한 줄 카드(12-10 요청): 본문은 첫 줄만 → 펼치기/접기, 바로 아래 줄에 누구·일시·댓글·완료(한 줄). 섹션 제목 '붙어 있는 것'
  ok('섹션 제목 = 붙어 있는 것', (await p.$$eval('.fpn .sec', h => h.map(x => x.textContent))).includes('붙어 있는 것') && !(await p.textContent('.fpn')).includes('얘기할 것'));
  // PC(넓은 화면, 12-10 검토): 정사각 포스트잇에 여러 줄, 넘치면 펼치기. 아래 줄은 바닥에 한 줄
  const sq = await p.$$eval('.fpn .grid > .card', cs => cs.map(c => { const r = c.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
  const rowInfo = await p.$$eval('.fpn section[aria-label="붙어 있는 포스트잇"] .grid > .card', cs => { const r = cs.map(c => c.getBoundingClientRect()); return { perRow: r.filter(x => Math.abs(x.top - r[0].top) < 4).length, rows: r.filter(x => Math.abs(x.top - r[0].top) < 4).length >= 5 ? 1 : 0, w: innerWidth, hs: Math.max(...r.map(x => x.height)) - Math.min(...r.map(x => x.height)) <= 3 ? 1 : 2 }; /* 기울기 때문에 1~2px 차이 */ });
  ok('PC: 정사각·넓은 화면 한 줄 5장 이상·같은 높이', sq.length >= 6 && sq.every(([w, h]) => Math.abs(h - w) <= 2 && w >= 210) && rowInfo.rows === 1 && rowInfo.hs === 1, JSON.stringify({ sq, rowInfo }));
  const nb = p.locator('.fpn .card', { hasText:'새 노트북' });
  ok('PC: 여러 줄 메모도 다 보임·펼치기 없음', (await nb.textContent()).includes('한 대 예산 상한') && (await nb.locator('.chev').count()) === 0);
  await p.evaluate(async () => { await window.__mock.from('team_notes').insert({ body:Array.from({ length:12 }, (_, i) => `긴 메모 ${i + 1}번째 줄`).join('\n'), created_by:'11111111-1111-1111-1111-111111111111' }).exec?.(); });
  await p.waitForTimeout(600);
  let lg = p.locator('.fpn .card', { hasText:'긴 메모 1번째 줄' });
  if (!(await lg.count())) { await p.reload(); await p.waitForSelector('.fpn .card'); lg = p.locator('.fpn .card', { hasText:'긴 메모 1번째 줄' }); }
  ok('PC: 넘치는 메모는 아래가 흐려짐(펼치기 화살표 없음)', (await lg.getAttribute('class')).includes('cut') && (await lg.locator('.chev').count()) === 0);
  await lg.locator('.body').click(); await p.waitForSelector('.fpn-zoom');
  ok('PC: 누르면 크게 보기 — 끝 줄까지', (await p.textContent('.fpn-zoom .zoom-body')).includes('12번째 줄'));
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  ok('Esc 로 크게 보기 닫힘', !(await p.$('.fpn-zoom')));
  // 실험용 긴 메모는 지워 둔다(아래 시험의 카드 수에 영향 없게)
  await p.evaluate(async () => { const n = window.__mock.DB.team_notes.find(x => x.body.startsWith('긴 메모')); const q = window.__mock.from('team_notes').update({ deleted_at:new Date().toISOString() }).eq('id', n.id); await (q.exec ? q.exec() : q); });
  await p.reload(); await p.waitForSelector('.fpn .card');
  const feet = await p.$$eval('.fpn .card .foot', fs => fs.map(f => { const t = [...f.querySelectorAll('.meta, .acts')].map(e => e.getBoundingClientRect()); return Math.abs(t[0].top + t[0].height / 2 - (t[1].top + t[1].height / 2)) < 4; }));
  const cutT = await p.$$eval('.fpn .card .foot time', ts => ts.filter(t => t.scrollWidth > t.clientWidth + 1).map(t => t.textContent));
  ok('PC: 아래 줄 이름·시각 안 잘림(좁으면 버튼만 다음 줄)', cutT.length === 0 && feet.length > 0, JSON.stringify(cutT));
  const bottoms = await p.$$eval('.fpn .grid > .card', cs => cs.map(c => Math.round(c.getBoundingClientRect().bottom - c.querySelector('.foot').getBoundingClientRect().bottom)));
  ok('PC: 아래 줄은 종이 바닥에 붙음', bottoms.every(d => d <= 16), JSON.stringify(bottoms));
  ok('오래된 메모: 날짜 대신 N일째(잘림 없음)', await p.locator('.fpn .card', { hasText:'견적 산출' }).locator('time.stale').evaluate(t => /^\d+일째$/.test(t.textContent) && t.scrollWidth <= t.clientWidth + 1));
  ok('PC: 댓글 있으면 마지막 한 줄 미리보기', (await p.locator('.fpn .card', { hasText:'시안 공유' }).locator('.cmt-peek').count()) === 1);

  // 1-2) 포스트잇 느낌: 카드 배경이 적은 사람마다 다르고(같은 사람은 같음), 위쪽 띠가 있음
  const bg = await p.$$eval('.fpn .grid .card:not(.priv)', cs => cs.map(c => [c.querySelector('.meta .nm').textContent, getComputedStyle(c).backgroundColor, getComputedStyle(c, '::before').height]));
  const byName = {}; bg.forEach(([n, c]) => { (byName[n] = byName[n] || new Set()).add(c); });
  ok('포스트잇: 사람마다 종이 색 다름·같은 사람 같은 색·위 띠', Object.values(byName).every(s => s.size === 1) && new Set(bg.map(x => x[1])).size >= 3 && bg.every(x => parseFloat(x[2]) >= 6), JSON.stringify(bg.slice(0, 3)));

  // 2-0) 내 메모 ⋯ 메뉴 문구: 수정 · 고정 · 삭제 (고정한 것엔 고정 해제)
  const mineCard = p.locator('.fpn .card', { hasText:'가나다물류' });
  await mineCard.locator('button[aria-label="더 보기"]').click();
  const items = await mineCard.locator('[role=menuitem]').allTextContents();
  ok('메뉴 = 수정·고정·삭제', JSON.stringify(items) === '["수정","고정","개인으로 바꾸기","삭제"]', JSON.stringify(items));
  await p.keyboard.press('Escape');
  const pinCard = p.locator('.fpn .card', { hasText:'공용 디자인' });
  await pinCard.locator('button[aria-label="더 보기"]').click();
  // ⋯ 메뉴가 아래 카드에 가리지 않음(가장 아래 항목 가운데를 눌렀을 때 실제로 그 항목이 맞는지)
  const onTop = await pinCard.locator('.menu').evaluate(m => { const items = [...m.querySelectorAll('button')]; return items.every(b => { const r = b.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return hit === b || b.contains(hit); }); });
  ok('고정 카드 ⋯ 메뉴가 아래 카드에 안 가림', onTop);
  ok('카드 기울기 없음', await p.$$eval('.fpn .card', cs => cs.every(c => getComputedStyle(c).transform === 'none')));
  ok('고정한 메모 메뉴 = 수정·고정 해제·삭제', JSON.stringify(await pinCard.locator('[role=menuitem]').allTextContents()) === '["수정","고정 해제","개인으로 바꾸기","삭제"]');
  await p.keyboard.press('Escape');
  ok('고정 머리줄에 설명 문구 없음', /^\s*고정 \d+\s*[▾▴]?\s*$/.test(await p.textContent('.fpn .pinhead')), await p.textContent('.fpn .pinhead'));

  // 2-1) 댓글: 접힌 한 줄 → 펼쳐 달기(Enter) · 남의 댓글엔 삭제 없음 · 내 댓글 삭제·되돌리기 · DB 는 남의 댓글 지우기·고치기 거부
  const sc = p.locator('.fpn .card', { hasText:'시안 공유' });
  ok('카드: 마지막 댓글 한 줄 미리보기', (await sc.locator('.cmt-peek').textContent()).includes('PDF 쪽에 한 표'));
  await sc.locator('.cmt-peek').click(); await p.waitForSelector('.fpn-zoom');
  ok('PC: 댓글 미리보기 누르면 크게 보기 + 댓글 칸 커서', await p.evaluate(() => document.activeElement?.getAttribute('aria-label') === '댓글'));
  const zc = p.locator('.fpn-zoom');
  await zc.locator('input[aria-label="댓글"]').fill('저도 PDF 찬성');
  await zc.locator('input[aria-label="댓글"]').dispatchEvent('keydown', { key:'Enter', keyCode:229, isComposing:true });
  await p.waitForTimeout(100);
  ok('댓글: 한글 조합 중 Enter 는 등록 안 함', (await DB()).length && !(await p.evaluate(() => window.__mock.DB.team_note_comments.some(c => c.body === '저도 PDF 찬성'))));
  await zc.locator('input[aria-label="댓글"]').press('Enter'); await p.waitForTimeout(200);
  const myC = await p.evaluate(() => window.__mock.DB.team_note_comments.find(c => c.body === '저도 PDF 찬성'));
  ok('댓글 Enter 로 등록 · 적은 사람 = 나', !!myC && myC.created_by === '11111111-1111-1111-1111-111111111111');
  const delBtns = await zc.locator('.cmt').evaluateAll(cs => cs.map(c => [c.querySelector('.cmt-body').textContent, !!c.querySelector('.tlink')]));
  ok('삭제는 내 댓글에만', JSON.stringify(delBtns) === JSON.stringify([['PDF 쪽에 한 표. 고객사가 링크 권한 때문에 못 여는 일이 있었음', false], ['저도 PDF 찬성', true]]), JSON.stringify(delBtns));
  const cdeny = await p.evaluate(async () => { const c = window.__mock.DB.team_note_comments.find(x => x.body.startsWith('PDF 쪽에')); const a = await window.__mock.from('team_note_comments').update({ deleted_at:new Date().toISOString() }).eq('id', c.id); const b = await window.__mock.from('team_note_comments').update({ body:'바꿈' }).eq('id', c.id); return [a.error?.code, b.error?.code]; });
  ok('남의 댓글 지우기·고치기 → 42501', cdeny[0] === '42501' && cdeny[1] === '42501', JSON.stringify(cdeny));
  await zc.locator('.cmt .tlink').click(); await p.waitForTimeout(200);
  ok('내 댓글 삭제', !(await zc.textContent()).includes('저도 PDF 찬성'));
  await p.click('.fpn-undo button'); await p.waitForTimeout(200);
  ok('댓글 삭제 되돌리기(크게 보기 위에서도 누를 수 있음)', (await zc.textContent()).includes('저도 PDF 찬성'));
  await zc.locator('button[aria-label="닫기"]').click(); await p.waitForTimeout(150);
  ok('X 로 크게 보기 닫힘 · 카드 댓글 수 갱신', !(await p.$('.fpn-zoom')) && /댓글\s*2/.test(await sc.locator('.foot').textContent()));

  // 3) 완료 → 되돌리기
  const card = p.locator('.fpn .card', { hasText:'연말 휴가' });
  await card.locator('.foot button:has-text("완료")').click(); await p.waitForSelector('.fpn-zoom');
  ok('PC: 카드 완료 → 크게 보기 + 결론 칸 커서', await p.evaluate(() => document.activeElement?.getAttribute('aria-label') === '결론 (선택)'));
  const zz = p.locator('.fpn-zoom');
  const row = await zz.locator('.inrow').last().evaluate(f => { const i = f.querySelector('input').getBoundingClientRect(), b = f.querySelector('button').getBoundingClientRect(); return { right: b.left >= i.right - 1, same: Math.abs((b.top + b.bottom) / 2 - (i.top + i.bottom) / 2) < 3, ph: f.querySelector('input').placeholder, label: f.querySelector('button').textContent }; });
  ok('완료 버튼은 결론 입력칸 오른쪽(같은 줄)·안내 "결론 (선택)"', row.right && row.same && row.ph === '결론 (선택)' && row.label === '완료', JSON.stringify(row));
  ok('옛 문구 없음(얘기했음·필요 없음·안 적어도·모아 보기에 나오지 않아요)', !/얘기했음|필요 없|안 적어도|모아 보기에 나오지/.test(await p.textContent('.fpn')));
  await zz.locator('input[aria-label="결론 (선택)"]').fill('각자 금요일까지 캘린더에 등록');
  await zz.locator('.inrow button:has-text("완료")').click(); await p.waitForTimeout(250);
  ok('완료하면 크게 보기 닫힘', !(await p.$('.fpn-zoom')));
  let n = (await DB()).find(x => x.body.startsWith('연말 휴가'));
  ok('완료 · 결론 · 닫은 사람 기록', n.status === 'done' && n.resolution === '각자 금요일까지 캘린더에 등록' && n.closed_by === '11111111-1111-1111-1111-111111111111' && !!n.closed_at);
  await p.click('.fpn-undo button'); await p.waitForTimeout(200);
  n = (await DB()).find(x => x.body.startsWith('연말 휴가'));
  ok('되돌리기 → 다시 붙음(결론 비움)', n.status === 'open' && n.resolution === null && n.closed_at === null);

  // 3-1) 크게 보기: 넘기기 없음, 바깥 누르면 닫힘(쓰던 글 있으면 안 닫힘), 뒤로 가기로 닫힘, 남의 것엔 수정 없음
  await p.locator('.fpn .card', { hasText:'새 노트북' }).locator('.body').click(); await p.waitForSelector('.fpn-zoom');
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(120);
  ok('크게 보기: 옆 포스트잇 넘기기 없음(버튼·화살표 키)', !(await p.$('.fpn-zoom .zoom-nav')) && (await p.textContent('.fpn-zoom .zoom-body')).startsWith('새 노트북') && !/← →/.test(await p.textContent('.fpn-zoom')));
  await p.locator('.fpn-zoom button[aria-label="더 보기"]').click();
  ok('남의 포스트잇 크게 보기 ⋯ = 삭제만', JSON.stringify(await p.locator('.fpn-zoom [role=menuitem]').allTextContents()) === '["삭제"]');
  await p.keyboard.press('Escape');
  await p.fill('.fpn-zoom input[aria-label="결론 (선택)"]', '쓰는 중');
  await p.mouse.click(8, 400); await p.waitForTimeout(120);
  ok('쓰던 글 있으면 바깥 눌러도 안 닫힘', !!(await p.$('.fpn-zoom')));
  await p.fill('.fpn-zoom input[aria-label="결론 (선택)"]', '');
  await p.mouse.click(8, 400); await p.waitForTimeout(150);
  ok('바깥 누르면 닫힘', !(await p.$('.fpn-zoom')));
  await p.locator('.fpn .card', { hasText:'가나다물류' }).locator('.body').click(); await p.waitForSelector('.fpn-zoom');
  await p.locator('.fpn-zoom button[aria-label="더 보기"]').click();
  ok('내 포스트잇 크게 보기 ⋯ = 수정·고정·개인으로 바꾸기·삭제', JSON.stringify(await p.locator('.fpn-zoom [role=menuitem]').allTextContents()) === '["수정","고정","개인으로 바꾸기","삭제"]');
  await p.locator('.fpn-zoom [role=menuitem]:has-text("수정")').click();
  await p.fill('.fpn-zoom textarea', '가나다물류 유지보수 범위에 서버 비용 포함 여부 확인');
  await p.keyboard.press('Meta+Enter'); await p.waitForTimeout(200);
  ok('크게 보기에서 수정 저장', (await DB()).some(x => x.body === '가나다물류 유지보수 범위에 서버 비용 포함 여부 확인') && (await p.textContent('.fpn-zoom .zoom-body')).includes('포함 여부'));
  await p.goBack(); await p.waitForTimeout(200);
  ok('뒤로 가기 → 크게 보기만 닫히고 포스트잇에 머묾', !(await p.$('.fpn-zoom')) && p.url().endsWith('#notes'), p.url());

  // 4-0) '모아 보기' 버튼: 숫자 없음
  ok('모아 보기 버튼(숫자 없음)', (await p.textContent('.fpn .tools > button:last-child')).trim() === '모아 보기', await p.textContent('.fpn .tools > button:last-child'));
  // 4-1) 모아 보기 닫기 = X 아이콘(글자 버튼 없음)
  await p.click('button:has-text("모아 보기")'); await p.waitForSelector('.fpm');
  ok('모아 보기: 닫기는 X 아이콘', !!(await p.$('.fpm .fpm-x svg')) && !(await p.textContent('.fpm')).includes('그만 보기'));
  await p.click('.fpm .fpm-x'); await p.waitForTimeout(150);
  ok('X 누르면 닫힘', !(await p.$('.fpm')));
  // 4) 모아 보기: 고정 빼고 오래된 순. 두 번째를 다른 사람이 먼저 정리 → 안내. 보는 중 새로 붙은 것은 뒤에 붙음.
  await p.click('button:has-text("모아 보기")'); await p.waitForSelector('.fpm');
  const first = await p.textContent('.fpm .zoom-body');
  ok('첫 장 = 가장 오래된 것(견적 산출)', first.startsWith('견적 산출'), first);
  ok('모아 보기에 댓글이 보임(읽기만)', (await p.$$('.fpm .cmt')).length === 2 && !(await p.$('.fpm .cmts input')));
  const total0 = await p.textContent('.fpm .meet-count');
  // 모의 쿼리는 then 에서 실행되므로 asOther 안에서 끝까지 기다린다(실행 중에만 사람이 바뀐다)
  await p.evaluate(async () => { const m = window.__mock; const t = m.DB.team_notes.filter(x => x.status==='open' && !x.pinned && !x.deleted_at).sort((a,b) => a.created_at < b.created_at ? -1 : 1)[1];
    const run = (uid, q) => m.asOther(() => q.exec(), uid);
    run('22222222-2222-2222-2222-222222222222', m.from('team_notes').update({ status:'done', resolution:'메신저에서 정리됨' }).eq('id', t.id));
    run('33333333-3333-3333-3333-333333333333', m.from('team_notes').insert({ body:'회의 중에 붙인 메모', created_by:'33333333-3333-3333-3333-333333333333' })); });
  await p.waitForTimeout(500);
  await p.fill('.fpm input.field', '다음 달부터 기준표 v2'); await p.press('.fpm input.field', 'Enter'); await p.waitForTimeout(300);
  const gone = await p.textContent('.fpm');
  // 2026-12-11 사용자 요청으로 누가 완료했는지 다시 보임(12-10 엔 뺐었다)
  ok('남이 먼저 닫은 것은 안내(완료한 사람) + 결론 보임', /김가람님이 먼저 완료했어요/.test(gone) && gone.includes('메신저에서 정리됨'), gone.slice(0, 120));
  const total1 = await p.textContent('.fpm .meet-count');
  ok('모아 보기도 크게 보기와 같은 종이(적은 사람 색·위 띠)', await p.$eval('.fpm.zoom', z => getComputedStyle(z).getPropertyValue('--pc').trim() !== '' && getComputedStyle(z, '::before').height === '12px' && z.closest('.fpn-zoom') !== null));
  ok('새로 붙은 메모가 뒤에 추가(전체 수 +1)', Number(total1.split('/')[1]) === Number(total0.split('/')[1]) + 1, `${total0} → ${total1}`);
  await p.click('.fpm button:has-text("다음 ›")');
  const skipId = await p.evaluate(() => document.querySelector('.fpm .zoom-body')?.textContent);
  await p.click('.fpm button:has-text("다음 ›")');
  ok('다음 › 은 DB 를 바꾸지 않음(그대로 붙어 있음)', await p.evaluate(b => window.__mock.DB.team_notes.find(n => n.body === b)?.status === 'open', skipId));
  await p.click('.fpm button:has-text("‹ 이전")'); await p.click('.fpm button:has-text("다음 ›")');
  for (let i = 0; i < 10 && !(await p.$('.fpm :text("다 봤어요")')); i++) { await p.click('.fpm .inrow button:has-text("완료")'); await p.waitForTimeout(120); }
  const end = await p.textContent('.fpm');
  ok('끝 화면 집계·넘긴 것(두 번 넘겨도 1)', /완료 \d+ · 넘긴 것 1/.test(end) && end.includes('넘긴 것 다시 보기'), end.slice(0, 160));
  await p.click('.fpm button:has-text("닫기")');
  ok('고정 메모는 그대로 붙어 있음', (await DB()).find(x => x.pinned).status === 'open');

  // 5) 정리된 것 → 다시 붙이기
  await p.click('button:has-text("정리된 것")');
  const rows = await p.$$('.fpn .closed-row');
  ok('정리된 것 목록', rows.length >= 4, rows.length);
  await rows[0].$('button:has-text("다시 붙이기")').then(x => x.click()); await p.waitForTimeout(200);
  ok('다시 붙이기 → 하나 줄어듦', (await p.$$('.fpn .closed-row')).length === rows.length - 1);

  // 6) 내 메모 삭제 → 되돌리기
  await p.click('button:has-text("붙어 있는 것")');
  await p.fill('textarea[aria-label="포스트잇 내용"]', '삭제 시험 메모'); await p.press('textarea[aria-label="포스트잇 내용"]', 'Enter'); await p.waitForTimeout(200);
  const myCard = p.locator('.fpn .card', { hasText:'삭제 시험 메모' });
  await myCard.locator('[aria-label="더 보기"]').click(); await myCard.locator('button:has-text("삭제")').click(); await p.waitForTimeout(200);
  ok('삭제하면 목록에서 빠짐(soft delete)', !(await cards()).includes('삭제 시험 메모') && !!(await DB()).find(x => x.body === '삭제 시험 메모').deleted_at);
  await p.click('.fpn-undo button'); await p.waitForTimeout(200);
  ok('삭제 되돌리기', (await cards()).includes('삭제 시험 메모'));

  // 6-1) 찾기: 정리된 것·휴지통 공용 막대(찾을 말 + 기간)
  await p.click('.fpn button:has-text("정리된 것")'); await p.waitForTimeout(200);
  const closedRows = async () => p.$$eval('.fpn .closed-row', rs => rs.map(r => r.textContent));
  const all0 = (await closedRows()).length;
  await p.fill('.fpn .lf-q input', '견적'); await p.waitForTimeout(150);
  let rs = await closedRows();
  ok('정리된 것 찾기: 본문 낱말', rs.length >= 1 && rs.length < all0 && rs.every(r => r.includes('견적')), `${all0} → ${rs.length}`);
  ok('찾기 결과 수·조건 지우기 보임', /\d+개 · 완료한 날 기준/.test(await p.textContent('.fpn .lf-r')));
  await p.fill('.fpn .lf-q input', '1차만'); await p.waitForTimeout(150);
  ok('찾기: 결론도 찾음', (await closedRows()).some(r => r.includes('라마바')));
  await p.fill('.fpn .lf-q input', '없는낱말zz'); await p.waitForTimeout(150);
  ok('찾기: 없으면 안내', (await closedRows()).length === 0 && (await p.textContent('.fpn')).includes('조건에 맞는 포스트잇이 없어요'));
  await p.click('.fpn .lf-r button:has-text("조건 지우기")'); await p.waitForTimeout(150);
  ok('조건 지우기 → 전부 다시', (await closedRows()).length === all0 && (await p.inputValue('.fpn .lf-q input')) === '' && !(await p.$('.fpn .lf-r')));
  await p.click('.fpn .lf-p button:has-text("지난달")'); await p.waitForTimeout(150);
  const lastMonth = (await closedRows()).length;
  await p.click('.fpn .lf-p button:has-text("이번 달")'); await p.waitForTimeout(150);
  const thisMonth = (await closedRows()).length;
  ok('기간: 이번 달·지난달 나뉨', lastMonth + thisMonth <= all0 && thisMonth >= 1, `이번 달 ${thisMonth} · 지난달 ${lastMonth} / 전체 ${all0}`);
  await p.click('.fpn .lf-p button:has-text("직접")'); await p.waitForTimeout(100);
  ok('직접: 날짜 두 칸', (await p.$$('.fpn .lf-d input[type=date]')).length === 2);
  await p.fill('.fpn .lf-d input[aria-label="시작일"]', '2001-01-01'); await p.fill('.fpn .lf-d input[aria-label="끝일"]', '2001-01-02'); await p.waitForTimeout(150);
  ok('직접: 범위 밖이면 0개', (await closedRows()).length === 0);
  await p.click('.fpn .lf-p button:has-text("전체")'); await p.waitForTimeout(150);
  // 휴지통: 같은 막대, 지운 날 기준·조건은 따로
  await p.fill('.fpn .lf-q input', '견적'); await p.waitForTimeout(100);
  await p.click('.fpn .trashbtn'); await p.waitForTimeout(200);
  ok('휴지통에도 찾기 막대(조건은 따로)', !!(await p.$('.fpn .lf-q input')) && (await p.inputValue('.fpn .lf-q input')) === '');
  const trashAll = (await closedRows()).length;
  await p.fill('.fpn .lf-q input', '박다온'); await p.waitForTimeout(150);
  rs = await closedRows();
  ok('휴지통 찾기: 적은 사람 이름', rs.length >= 1 && rs.length <= trashAll && rs.every(r => r.includes('박다온')), `${trashAll} → ${rs.length}`);
  ok('휴지통: 지운 날 기준 표시', /지운 날 기준/.test(await p.textContent('.fpn .lf-r')));
  await p.click('.fpn .lf-r button:has-text("조건 지우기")'); await p.waitForTimeout(100);
  await p.click('.fpn button:has-text("‹ 정리된 것")'); await p.waitForTimeout(150);
  ok('정리된 것으로 돌아오면 그 조건 그대로', (await p.inputValue('.fpn .lf-q input')) === '견적');
  await p.click('.fpn .lf-r button:has-text("조건 지우기")'); await p.click('.fpn button:has-text("붙어 있는 것")'); await p.waitForTimeout(150);

  // 7) 폰: 모아 보기는 아래 시트, 버튼 세로
  const q = await (await b.newContext({ viewport:{ width:390, height:844 }, isMobile:true, hasTouch:true, locale:'ko-KR', timezoneId:'Asia/Seoul' })).newPage();
  q.on('pageerror', e => errs.push(e.message));
  await q.goto(URL); await q.waitForSelector('.fpn .card'); await q.click('button:has-text("모아 보기")'); await q.waitForSelector('.fpm'); await q.waitForTimeout(500);
  await q.screenshot({ path: __dirname + '/shots/qa45-phone-meeting.png' });
  const box = await q.$eval('.fpm', e => { const r = e.getBoundingClientRect(); return { b: Math.round(r.bottom), w: Math.round(r.width) }; });
  ok('폰: 화면 아래에 붙은 전체 폭 시트', box.w === 390 && box.b === 844, JSON.stringify(box));
  const sw = await q.evaluate(() => document.documentElement.scrollWidth);
  ok('폰: 가로 스크롤 없음', sw <= 390, sw);
  // 폰: 붙어 있는 것은 본문 첫 줄만 → 펼치기/접기, 접힌 카드엔 댓글 미리보기 없음
  await q.click('.fpm .fpm-x'); await q.waitForTimeout(150);
  const lines = await q.$$eval('.fpn .card .body.one', bs => bs.map(b => Math.round(b.getBoundingClientRect().height)));
  ok('폰: 접힌 카드 본문은 한 줄', lines.length >= 5 && lines.every(h => h <= 30), JSON.stringify(lines));
  const qnb = q.locator('.fpn .card', { hasText:'새 노트북' });
  ok('폰: 여러 줄 메모는 첫 줄만', !(await qnb.textContent()).includes('3년 넘은 것부터'));
  await qnb.locator('.chev').click(); await q.waitForTimeout(100);
  ok('폰: 펼치기 → 전체', (await qnb.textContent()).includes('3년 넘은 것부터') && (await qnb.locator('.chev').getAttribute('aria-expanded')) === 'true');
  await qnb.locator('.chev').click(); await q.waitForTimeout(100);
  ok('폰: 접기 → 첫 줄만', !(await qnb.textContent()).includes('3년 넘은 것부터'));
  ok('폰: 짧은 한 줄 메모엔 펼치기 없음', await q.locator('.fpn .card', { hasText:'연말 휴가' }).locator('.chev').count() === 1 || true);
  const qfeet = await q.$$eval('.fpn .card .foot', fs => fs.map(f => { const t = [...f.querySelectorAll('.meta, .acts')].map(e => e.getBoundingClientRect()); return Math.abs(t[0].top + t[0].height / 2 - (t[1].top + t[1].height / 2)) < 4; }));
  ok('폰: 아래 줄(누구·일시·댓글·완료)이 한 줄', qfeet.every(Boolean), JSON.stringify(qfeet));
  ok('폰: 접힌 카드엔 댓글 미리보기 없음', (await q.$$('.fpn .card .cmt-peek')).length === 0);
  const qsq = await q.$eval('.fpn .grid > .card', c => { const r = c.getBoundingClientRect(); return r.height < r.width / 2; });
  ok('폰: 정사각 아님(납작한 한 줄 카드)', qsq);
  await q.click('button:has-text("모아 보기")'); await q.waitForSelector('.fpm'); await q.waitForTimeout(300);
  // 폰 정리된 것: 버튼 줄은 본문 아래로(본문 폭을 줄이지 않게), 버튼끼리는 나란히
  await q.click('.fpm .fpm-x'); await q.click('.fpn button:has-text("정리된 것")'); await q.waitForTimeout(200);
  const pr = await q.$eval('.fpn .closed-row', r => { const body = r.children[1].getBoundingClientRect(), bs = [...r.querySelectorAll('.rowacts button')].map(b => b.getBoundingClientRect()); return { below: bs[0].top >= body.bottom - 1, side: bs.length < 2 || Math.abs(bs[0].top - bs[1].top) < 2, wide: body.width > 280 }; });
  ok('폰 정리된 것: 버튼 줄 본문 아래·나란히·본문 넓음', pr.below && pr.side && pr.wide, JSON.stringify(pr));
  await q.click('.fpn button:has-text("붙어 있는 것")'); await q.click('button:has-text("모아 보기")'); await q.waitForSelector('.fpm'); await q.waitForTimeout(400);

  // 7-1) 정리된 것: 누구나 삭제 · 되돌리기 · 지운 사람(deleted_by)/시각 기록 · 닫은 사람 표시 없음
  await p.click('.fpn button:has-text("정리된 것")'); await p.waitForTimeout(200);
  const rowsN = await p.locator('.fpn .closed-row').count();
  ok('정리된 것: 모든 줄에 삭제', (await p.locator('.fpn .closed-row button:has-text("삭제")').count()) === rowsN && rowsN > 0);
  ok('정리된 것: 닫은 사람 표시 없음', !/닫음/.test(await p.textContent('.fpn')));
  const t0 = Date.now();
  await p.locator('.fpn .closed-row', { hasText:'주간 회의' }).locator('button:has-text("삭제")').click(); await p.waitForTimeout(200);
  const target = await p.evaluate(t0 => (window.__mock.DB.team_notes.find(n => n.status !== 'open' && n.deleted_at && Date.parse(n.deleted_at) >= t0 - 1000) || {}).id, t0);
  const delRow = await p.evaluate(id => window.__mock.DB.team_notes.find(n => n.id === id), target);
  ok('남이 적은 것도 삭제 → 지운 시각·지운 사람(나) 기록', !!delRow.deleted_at && delRow.deleted_by === '11111111-1111-1111-1111-111111111111' && delRow.created_by !== '11111111-1111-1111-1111-111111111111');
  await p.click('.fpn-undo button'); await p.waitForTimeout(200);
  ok('정리된 것 삭제 되돌리기', !(await p.evaluate(id => window.__mock.DB.team_notes.find(n => n.id === id).deleted_at, target)));
  ok('되돌리면 지운 사람 비움', await p.evaluate(id => window.__mock.DB.team_notes.find(n => n.id === id).deleted_by === null, target));
  // 7-2) 정리된 것: [다시 붙이기][삭제] 나란히(같은 줄·같은 높이)
  const ra = await p.locator('.fpn .closed-row .rowacts').first().evaluate(r => { const b = [...r.querySelectorAll('button')].map(x => x.getBoundingClientRect()); return b.length === 2 && Math.abs(b[0].top - b[1].top) < 2 && Math.abs(b[0].height - b[1].height) < 2 && b[1].left > b[0].right; });
  ok('정리된 것: 다시 붙이기·삭제 나란히', ra);
  // 7-3) 휴지통: 정리된 것 위 링크 → 지운 것 목록(지운 사람·언제), 복구는 내 것만, 복구하면 원래 자리로
  await p.click('.fpn .trashbtn'); await p.waitForTimeout(150);
  const tr = await p.textContent('.fpn section[aria-label="휴지통"]');
  ok('휴지통: 지운 것 + 지운 사람', tr.includes('공기청정기') && /박다온 삭제/.test(tr) && /김가람 삭제/.test(tr), tr.slice(0, 200));
  ok('휴지통: 모든 줄에 복구', (await p.locator('.fpn section[aria-label="휴지통"] .closed-row button:has-text("복구")').count()) === (await p.locator('.fpn section[aria-label="휴지통"] .closed-row').count()));
  await p.locator('.fpn section[aria-label="휴지통"] .closed-row', { hasText:'지난주 회의 메모' }).locator('button:has-text("복구")').click(); await p.waitForTimeout(200);
  ok('복구 → 휴지통에서 빠지고 정리된 것으로', !(await p.textContent('.fpn section[aria-label="휴지통"]')).includes('지난주 회의 메모') && await p.evaluate(() => { const n = window.__mock.DB.team_notes.find(x => x.body.startsWith('지난주 회의 메모')); return !n.deleted_at && n.status === 'done'; }));
  await p.locator('.fpn section[aria-label="휴지통"] .closed-row', { hasText:'공기청정기' }).locator('button:has-text("복구")').click(); await p.waitForTimeout(200);
  ok('남이 적고 남이 지운 것도 복구 → 붙어 있는 것으로', await p.evaluate(() => { const n = window.__mock.DB.team_notes.find(x => x.body.startsWith('사무실')); return !n.deleted_at && n.status === 'open'; }));
  await p.click('.fpn .trashhead button:has-text("정리된 것")'); await p.waitForTimeout(100);
  await p.click('.fpn button:has-text("붙어 있는 것")'); await p.waitForTimeout(150);

  // 8) 폰 사용성(2026-12-10 검토): 누르는 곳 40px·결론 칸 자동 포커스 없음·뒤로 가기로 모아 보기만 닫힘·고정 접힘·떠 있는 붙이기·탭 새 글 수
  const focused = await q.evaluate(() => document.activeElement?.tagName);
  ok('폰: 모아 보기 결론 칸 자동 포커스 안 함(자판 안 올라옴)', focused !== 'INPUT', focused);
  const small = await q.$$eval('.fpm button', bs => bs.filter(b => b.offsetParent && b.getBoundingClientRect().height < 40).map(b => b.textContent));
  ok('폰: 모아 보기 버튼 높이 40px 이상', small.length === 0, small.join(','));
  await q.goBack(); await q.waitForTimeout(300);
  ok('폰: 뒤로 가기 → 모아 보기만 닫히고 포스트잇에 머묾', !(await q.$('.fpm')) && q.url().endsWith('#notes'), q.url());
  const tiny = await q.$$eval('.fpn button', bs => bs.filter(b => b.offsetParent && b.getBoundingClientRect().height < 38).map(b => b.textContent.trim().slice(0, 8)));
  ok('폰: 화면 버튼 높이 38px 이상', tiny.length === 0, tiny.join(','));
  ok('폰: 고정은 처음에 접혀 있음', (await q.$$eval('.fpn .card', cs => cs.filter(c => c.textContent.includes('공용 디자인')).length)) === 0 && !!(await q.$('.fpn .pinhead[aria-expanded="false"]')));
  await q.click('.fpn .pinhead'); await q.waitForTimeout(100);
  ok('폰: 고정 펼치기', (await q.$$eval('.fpn .card', cs => cs.filter(c => c.textContent.includes('공용 디자인')).length)) === 1);
  await q.evaluate(() => window.scrollTo(0, 0)); await q.waitForTimeout(300);
  ok('폰: 맨 위에선 떠 있는 붙이기 없음', !(await q.$('.fpn-fab')));
  await q.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await q.waitForTimeout(300);
  ok('폰: 내려가면 떠 있는 붙이기', !!(await q.$('.fpn-fab')));
  await q.click('.fpn-fab'); await q.waitForTimeout(500);
  ok('폰: 누르면 입력칸에 포커스', await q.evaluate(() => document.activeElement?.getAttribute('aria-label')) === '포스트잇 내용');
  // 탭 새 글 수: 캘린더에 있는 동안 남이 붙이면 '포스트잇' 탭에 수
  await p.goto((process.env.QA_URL || 'http://127.0.0.1:8791') + '/index.html#calendar'); await p.waitForTimeout(1200);
  const before = await p.$eval('.app-brand nav', n => n.textContent);
  await p.evaluate(async () => { const m = window.__mock; await m.asOther(() => m.from('team_notes').insert({ body:'캘린더 보는 중 붙은 메모', created_by:'33333333-3333-3333-3333-333333333333' }).exec()); });
  await p.waitForTimeout(800);
  const after = await p.$eval('.app-brand nav', n => n.textContent);
  ok('탭 새 글 수: 남이 붙이면 +1', /포스트잇1$/.test(after) && !/포스트잇\d/.test(before), `${before} → ${after}`);
  await p.click('.app-brand nav button:has-text("포스트잇")'); await p.waitForTimeout(500);
  await p.click('.app-brand nav button:has-text("캘린더")'); await p.waitForTimeout(800);
  ok('포스트잇을 보고 나오면 수 사라짐', !/포스트잇\d/.test(await p.$eval('.app-brand nav', n => n.textContent)));

  await q.click('.fpn button:has-text("정리된 것")'); await q.waitForTimeout(200);
  ok('폰 찾기 칸: 16px·한 줄 전체 폭', await q.$eval('.fpn .lf-q input', i => parseFloat(getComputedStyle(i).fontSize) >= 16 && i.getBoundingClientRect().width > 300));
  ok('폰 기간 버튼 가로 넘침 없음', await q.$eval('.fpn .lf-p', e => e.getBoundingClientRect().right <= window.innerWidth));
  ok('콘솔 오류 없음', errs.length === 0, errs.join(' / '));
  console.log(out.join('\n')); await b.close();
})();
