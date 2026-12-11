// 2026-12-11 포스트잇 알림 — 화면 쪽: 모아 보기 완료에 같은 모아 보기 표시(meeting_id)·닫으면 끝냄 표시,
//   카드에서 완료는 표시 없음·다시 열면 지움, 알림을 눌러 들어오는 링크(#notes?n=… / ?v=closed), 알림 설정 안내 문구
//   (보낼지 판단은 서버 supabase/functions/calendar-push/notes.ts — notes.test.ts 가 시험)
const { chromium } = require(process.env.PW_CORE || 'playwright-core');
(async () => {
  const b = await chromium.launch(); const errs = []; const out = []; const ok = (n, c, x = '') => out.push(`${c ? 'PASS' : 'FAIL'}  ${n}${x !== '' ? '  | ' + x : ''}`);
  const BASE = (process.env.QA_URL || 'http://127.0.0.1:8791') + '/index.html';
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul' })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(BASE + '?reset=1#notes'); await p.waitForSelector('.fpn .card');
  const DB = t => p.evaluate(t => window.__mock.DB[t].map(r => ({ ...r })), t);
  const ME = '11111111-1111-1111-1111-111111111111';

  // 1) 모아 보기: 두 장 완료 → 같은 meeting_id, 진행 중엔 끝냄 없음, 닫으면 끝냄
  await p.click('.fpn .tools button:has-text("모아 보기")'); await p.waitForSelector('.fpn-meet');
  const first = await p.textContent('.fpn-meet .zoom-body');
  await p.fill('.fpn-meet input[aria-label="결론 (선택)"]', '다음 주에 정함'); await p.click('.fpn-meet button:has-text("완료")'); await p.waitForTimeout(250);
  const second = await p.textContent('.fpn-meet .zoom-body');
  await p.click('.fpn-meet button:has-text("완료")'); await p.waitForTimeout(250);
  let notes = await DB('team_notes'), meets = await DB('team_note_meetings');
  const a = notes.find(n => first.startsWith(n.body.split('\n')[0])), c = notes.find(n => second.startsWith(n.body.split('\n')[0]));
  ok('모아 보기 완료 두 장에 같은 모아 보기 표시', a?.meeting_id && a.meeting_id === c?.meeting_id && a.status === 'done' && c.status === 'done', JSON.stringify([a?.meeting_id, c?.meeting_id]));
  ok('모아 보기 기록 1개(시작한 사람 = 나, 진행 중엔 끝냄 없음)', meets.length === 1 && meets[0].id === a.meeting_id && meets[0].created_by === ME && !meets[0].ended_at, JSON.stringify(meets));
  await p.click('.fpn-meet [aria-label="모아 보기 닫기"]'); await p.waitForTimeout(400);
  meets = await DB('team_note_meetings');
  ok('닫으면 끝냄 표시', !!meets[0].ended_at);
  // 다음 모아 보기는 새 기록
  await p.click('.fpn .tools button:has-text("모아 보기")'); await p.waitForSelector('.fpn-meet');
  await p.click('.fpn-meet button:has-text("완료")'); await p.waitForTimeout(250);
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  meets = await DB('team_note_meetings');
  ok('다음 모아 보기는 새 기록·Esc 로 닫아도 끝냄', meets.length === 2 && meets[1].id !== meets[0].id && !!meets[1].ended_at);
  // 아무것도 완료하지 않은 모아 보기는 기록을 만들지 않음
  await p.click('.fpn .tools button:has-text("모아 보기")'); await p.waitForSelector('.fpn-meet');
  await p.click('.fpn-meet button:has-text("다음 ›")'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  ok('넘기기만 한 모아 보기는 기록 없음', (await DB('team_note_meetings')).length === 2);

  // 2) 카드에서 완료 → 표시 없음, 다시 열면 지움
  const card = p.locator('.fpn .card', { hasText: '시안 공유' });
  await card.locator('button:has-text("완료")').click(); await p.waitForSelector('.fpn-zoom');
  await p.click('.fpn-zoom button:has-text("완료")'); await p.waitForTimeout(250);
  notes = await DB('team_notes');
  ok('카드(크게 보기)에서 완료는 모아 보기 표시 없음', notes.find(n => n.body.startsWith('시안 공유')).meeting_id == null);
  await p.evaluate(async id => { const q = window.__mock.from('team_notes').update({ status: 'open' }).eq('id', id); await (q.exec ? q.exec() : q); }, a.id);
  ok('다시 열면 모아 보기 표시 지움', (await DB('team_notes')).find(n => n.id === a.id).meeting_id === null);

  // 3) 알림을 눌러 들어오는 링크
  await p.goto(BASE + '#calendar'); await p.waitForTimeout(800);
  await p.goto(BASE + '#notes?n=note-quote'); await p.waitForSelector('.fpn-zoom'); await p.waitForTimeout(200);
  ok('링크 ?n= → 그 포스트잇 크게 보기·주소 정리', (await p.textContent('.fpn-zoom .zoom-body')).includes('견적 산출 기준') && (await p.evaluate(() => location.hash)) === '#notes');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  // 같은 페이지에서 해시만 바뀌어도(이미 열린 앱에서 알림을 누른 경우)
  const closedId = c.id;
  await p.evaluate(id => { location.hash = 'notes?n=' + id; }, closedId); await p.waitForSelector('.fpn-zoom'); await p.waitForTimeout(200);
  ok('열린 화면에서 링크 → 정리된 것 칸으로·크게 보기', (await p.getAttribute('.fpn .seg button:has-text("정리된 것")', 'aria-pressed')) === 'true' && !!(await p.$('.fpn-zoom')));
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.evaluate(() => { location.hash = 'notes?n=note-mine-private'; }); await p.waitForSelector('.fpn-zoom'); await p.waitForTimeout(200);
  ok('내 개인 포스트잇 링크 → 개인 탭', (await p.getAttribute('.fpn .scope [role=tab]:has-text("개인")', 'aria-selected')) === 'true');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.evaluate(() => { location.hash = 'notes?v=closed'; }); await p.waitForTimeout(300);
  ok('링크 ?v=closed → 공유 탭 정리된 것', (await p.getAttribute('.fpn .scope [role=tab]:has-text("공유")', 'aria-selected')) === 'true' && (await p.getAttribute('.fpn .seg button:has-text("정리된 것")', 'aria-pressed')) === 'true');
  await p.evaluate(() => { location.hash = 'notes?n=note-other-private'; }); await p.waitForTimeout(400);
  ok('볼 수 없는 포스트잇 링크 → 안내만(오류 없음)', !(await p.$('.fpn-zoom')));

  // 4) 알림 설정: 포스트잇 알림 켜기/끄기(기기마다, 기본 켬) — 푸시 지원을 흉내 내 '받고 있어요' 상태로 연다
  const r = await (await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul' })).newPage();
  r.on('pageerror', e => errs.push('설정: ' + e.message));
  await r.addInitScript(() => { Object.defineProperty(Notification, 'permission', { get: () => 'granted' });
    if (window.PushManager) PushManager.prototype.getSubscription = async () => ({ endpoint: 'https://push.example.test/qa', toJSON() { return { endpoint: this.endpoint, keys: { p256dh: 'k', auth: 'a' } }; } }); });
  await r.goto(BASE + '?reset=1#calendar'); await r.waitForTimeout(1200);
  await r.click('#btn-push'); await r.waitForSelector('#p-notes');
  ok('알림 설정에 포스트잇 알림(기본 켬)', (await r.textContent('#sheet')).includes('포스트잇 알림') && await r.$eval('#p-notes', e => e.checked));
  await r.click('#p-notes'); await r.waitForTimeout(500);
  ok('끄면 이 기기 구독에 저장', await r.evaluate(() => window.__mock.DB.push_subscriptions.find(x => x.endpoint === 'https://push.example.test/qa')?.notes_alerts === false) && !(await r.$eval('#p-notes', e => e.checked)));
  // 포스트잇 탭에도 🔔(같은 알림 설정 창, push.mjs) — 2026-12-11
  await r.evaluate(() => { location.hash = 'notes'; }); await r.waitForSelector('.fpn .card');
  await r.click('button[aria-label="알림 설정"]'); await r.waitForSelector('.fpcal .ovl:not([hidden]) #p-notes');
  ok('포스트잇 탭 🔔 → 같은 알림 설정 창(방금 끈 포스트잇 알림이 꺼진 채)', !(await r.$eval('.fpcal .ovl:not([hidden]) #p-notes', e => e.checked)));
  await r.click('.fpcal .ovl:not([hidden]) #p-notes'); await r.waitForTimeout(500);
  ok('포스트잇 탭에서 켜도 저장', await r.evaluate(() => window.__mock.DB.push_subscriptions.find(x => x.endpoint === 'https://push.example.test/qa')?.notes_alerts === true));
  await r.keyboard.press('Escape'); await r.waitForTimeout(200);
  ok('Esc 로 닫히고 포스트잇 탭 그대로', await r.evaluate(() => document.querySelector('.fpcal .ovl').hidden && !!document.querySelector('.fpn')));
  // 휴지통 버튼: 정리된 것일 때 '붙어 있는 것/정리된 것' 줄 오른쪽 끝, 누르면 휴지통·다시 누르면 정리된 것
  await r.click('.fpn .seg button:has-text("정리된 것")'); await r.waitForTimeout(250);
  const tb = await r.evaluate(() => { const t = document.querySelector('.fpn .trashbtn').getBoundingClientRect(), sg = document.querySelector('.fpn .seg').getBoundingClientRect(), tools = document.querySelector('.fpn .tools').getBoundingClientRect();
    return { sameRow: Math.abs((t.top + t.bottom) / 2 - (sg.top + sg.bottom) / 2) < 4, right: Math.round(tools.right - t.right) }; });
  ok('휴지통 🗑: 보기 탭과 같은 줄 오른쪽 끝', tb.sameRow && tb.right <= 1, JSON.stringify(tb));
  await r.click('.fpn .trashbtn'); await r.waitForTimeout(200);
  ok('🗑 누르면 휴지통, 다시 누르면 정리된 것', !!(await r.$('.fpn section[aria-label="휴지통"]')) && (await r.click('.fpn .trashbtn'), await r.waitForTimeout(200), !(await r.$('.fpn section[aria-label="휴지통"]'))));

  // 5) 폰: 카드의 댓글·완료도 크게 보기 창으로(알림을 눌러 뜨는 창과 같은 곳, 2026-12-11). 본문을 누르면 접기/펼치기는 그대로
  const f = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul', hasTouch: true, isMobile: true })).newPage();
  f.on('pageerror', e => errs.push('폰: ' + e.message));
  await f.goto(BASE + '?reset=1#notes'); await f.waitForSelector('.fpn .card');
  const fc = f.locator('.fpn .card:has(button.chev)').first();
  await fc.locator('.body').first().click(); await f.waitForTimeout(200);
  ok('폰: 본문 누르면 펼치기만(창 안 뜸)', (await fc.locator('button.chev').getAttribute('aria-expanded')) === 'true' && !(await f.$('.fpn-zoom')));
  await fc.locator('.acts button:has-text("댓글")').click(); await f.waitForSelector('.fpn-zoom'); await f.waitForTimeout(250);
  ok('폰: 댓글 → 크게 보기 창, 댓글 입력칸에', await f.evaluate(() => document.activeElement?.getAttribute('aria-label') === '댓글' && !!document.activeElement.closest('.fpn-zoom')));
  await f.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + '/phone-zoom-comment.png' : '/dev/null' }).catch(() => {});
  await f.keyboard.press('Escape'); await f.waitForTimeout(250);
  await fc.locator('.acts button:has-text("완료")').click(); await f.waitForSelector('.fpn-zoom'); await f.waitForTimeout(250);
  ok('폰: 완료 → 크게 보기 창, 결론 칸에', await f.evaluate(() => !!document.activeElement?.closest('.fpn-zoom') && /결론/.test(document.activeElement.getAttribute('aria-label') || document.activeElement.placeholder || '')));
  await f.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + '/phone-zoom-resolve.png' : '/dev/null' }).catch(() => {});
  // 크게 보기의 댓글 줄·결론 줄: 입력칸 좌우 끝과 버튼 크기가 같아야 한다(2026-12-11 사용자 요청)
  const rows = await f.$$eval('.fpn-zoom .inrow', rs => rs.map(r => { const i = r.querySelector('.field').getBoundingClientRect(), bt = r.querySelector('button').getBoundingClientRect(); return [Math.round(i.left), Math.round(i.right), Math.round(i.height), Math.round(bt.width), Math.round(bt.height)]; }));
  ok('폰 크게 보기: 댓글·결론 두 줄의 입력칸·버튼 크기 같음', rows.length === 2 && JSON.stringify(rows[0]) === JSON.stringify(rows[1]) && rows[0][3] >= 44 && rows[0][4] >= 44, JSON.stringify(rows));
  ok('폰: 카드 안에 댓글·결론 입력칸이 펼쳐지지 않음', (await f.$$('.fpn .card .panel, .fpn .card input[aria-label="댓글"]')).length === 0);

  // 6) 폰 자판: 자판이 올라오면(보이는 영역만 줄어듦 — 아이폰 방식) 창이 보이는 영역에 맞고 입력칸이 자판 위에 보인다 (2026-12-11 사용자 제보)
  //   헤드리스엔 자판이 없어 visualViewport 를 흉내 낸다(앱보다 먼저 심어야 keyboard.mjs 가 이것을 잡는다)
  const kctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul', hasTouch: true, isMobile: true });
  await kctx.addInitScript(() => {
    const vv = new EventTarget(); Object.assign(vv, { height: 844, width: 390, offsetTop: 0, offsetLeft: 0, pageTop: 0, scale: 1 });
    Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true });
    window.__kb = (h, top = 0) => { vv.height = h; vv.offsetTop = top; vv.dispatchEvent(new Event('resize')); };
  });
  const k = await kctx.newPage(); k.on('pageerror', e => errs.push('자판: ' + e.message));
  await k.goto(BASE + '?reset=1#notes'); await k.waitForSelector('.fpn .card');
  const visible = async (sel, H, TOP = 0) => k.evaluate(([sel, H, TOP]) => {
    const r = document.querySelector(sel).getBoundingClientRect(); const f = document.activeElement.getBoundingClientRect();
    // 화면 안에 있어도 안쪽 스크롤 영역에 잘려 안 보일 수 있다 → 칸 가운데를 눌렀을 때 그 칸이 잡히는지까지 본다
    const a = document.activeElement, hit = document.elementFromPoint(f.left + f.width / 2, f.top + f.height / 2);
    return { sheetBottom: Math.round(r.bottom), fieldTop: Math.round(f.top), fieldBottom: Math.round(f.bottom), hit: hit === a || a.contains(hit), ok: r.bottom <= TOP + H + 1 && f.top >= TOP && f.bottom <= TOP + H && (hit === a || a.contains(hit)) };
  }, [sel, H, TOP]);
  // 댓글 많은 포스트잇: 댓글 3개를 더해 창이 길어지게
  const kc = k.locator('.fpn .card').first();
  await kc.locator('.acts button:has-text("댓글")').click(); await k.waitForSelector('.fpn-zoom');
  for (const t of ['첫째 의견입니다 조금 길게 적어 봅니다', '둘째 의견', '셋째 의견도 있습니다']) { await k.fill('.fpn-zoom input[aria-label="댓글"]', t); await k.keyboard.press('Enter'); await k.waitForTimeout(150); }
  await k.focus('.fpn-zoom input[aria-label="댓글"]');
  await k.evaluate(() => window.__kb(508)); await k.waitForTimeout(150);
  const v1 = await visible('.fpn-zoom .zoom', 508);
  ok('폰 자판: 크게 보기 창이 자판 위로, 댓글 칸이 보임', v1.ok && await k.evaluate(() => document.documentElement.classList.contains('kb-open')), JSON.stringify(v1));
  await k.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + '/phone-kb-comment.png' : '/dev/null', clip: { x: 0, y: 0, width: 390, height: 508 } }).catch(() => {});
  await k.focus('.fpn-zoom input[aria-label="결론 (선택)"]'); await k.waitForTimeout(150);
  const v2 = await visible('.fpn-zoom .zoom', 508);
  ok('폰 자판: 뜬 채로 결론 칸으로 옮겨도 보임', v2.ok, JSON.stringify(v2));
  const kpos = () => k.evaluate(() => ({ a: document.activeElement.getAttribute('aria-label'), top: Math.round(document.querySelector('.fpn-zoom .zoom').getBoundingClientRect().top), sc: document.querySelector('.fpn-zoom .zoom').scrollTop, card: Math.round(document.querySelector('.fpn .card').getBoundingClientRect().top) }));
  const kp1 = await kpos(); await k.tap('.fpn-zoom input[aria-label="댓글"]'); await k.waitForTimeout(150); const kp2 = await kpos();
  await k.tap('.fpn-zoom input[aria-label="결론 (선택)"]'); await k.waitForTimeout(150); const kp3 = await kpos();
  ok('폰 자판(신호 있음): 칸을 번갈아 눌러도 위치 그대로', kp2.a === '댓글' && kp3.a === '결론 (선택)' && kp1.top === kp2.top && kp2.top === kp3.top && kp1.sc === kp3.sc && kp1.card === kp3.card, JSON.stringify([kp1, kp2, kp3]));
  await k.evaluate(() => window.__kb(470, 60)); await k.waitForTimeout(150);
  const v3 = await visible('.fpn-zoom .zoom', 470, 60);
  ok('폰 자판: 아이폰이 화면을 밀어 올린 경우(offsetTop)도 맞춤', v3.ok, JSON.stringify(v3));
  await k.evaluate(() => window.__kb(844)); await k.waitForTimeout(150);
  ok('폰 자판: 내려가면 원래대로', await k.evaluate(() => !document.documentElement.classList.contains('kb-open') && Math.round(document.querySelector('.fpn-zoom').getBoundingClientRect().height) === 844));
  await k.keyboard.press('Escape'); await k.waitForTimeout(200);
  // 모아 보기도 같은 방식(전엔 따로 맞추던 것을 공통으로)
  await k.click('.fpn .tools button:has-text("모아 보기")'); await k.waitForSelector('.fpn-meet');
  await k.waitForTimeout(400);   // 여는 움직임이 끝난 뒤 잰다
  await k.focus('.fpn-meet input[aria-label="결론 (선택)"]'); await k.evaluate(() => window.__kb(508)); await k.waitForTimeout(300);
  const v4 = await visible('.fpn-meet .zoom', 508);
  ok('폰 자판: 모아 보기 결론 칸도 보임', v4.ok, JSON.stringify(v4));
  await k.evaluate(() => window.__kb(844)); await k.click('.fpn-meet [aria-label="모아 보기 닫기"]'); await k.waitForTimeout(300);

  // 7) 신호가 없는 곳(다른 화면 안에 끼워 연 경우 — claude.ai 아티팩트 등): 입력칸을 누르면 잠시 뒤 짐작으로 창을 펴서 입력칸을 화면 위쪽으로
  const g = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul', hasTouch: true, isMobile: true })).newPage();
  g.on('pageerror', e => errs.push('짐작: ' + e.message));
  await g.goto(BASE + '?reset=1#notes'); await g.waitForSelector('.fpn .card');
  await g.locator('.fpn .card').first().locator('.acts button:has-text("완료")').click(); await g.waitForSelector('.fpn-zoom'); await g.waitForTimeout(800);
  const gv = await g.evaluate(() => { const a = document.activeElement, f = a.getBoundingClientRect(), hit = document.elementFromPoint(f.left + f.width / 2, f.top + f.height / 2);
    return { guess: document.documentElement.classList.contains('kb-guess'), label: a.getAttribute('aria-label'), fieldBottom: Math.round(f.bottom), hit: hit === a || a.contains(hit) }; });
  ok('신호 없는 곳: 결론 칸을 화면 위쪽 40% 안으로', gv.guess && gv.fieldBottom <= 844 * 0.4 && gv.hit, JSON.stringify(gv));
  await g.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + '/phone-kb-guess.png' : '/dev/null' }).catch(() => {});
  await g.focus('.fpn-zoom input[aria-label="댓글"]'); await g.waitForTimeout(200);
  const gv2 = await g.evaluate(() => { const a = document.activeElement, f = a.getBoundingClientRect(); return { fieldBottom: Math.round(f.bottom), top: Math.round(f.top) }; });
  ok('신호 없는 곳: 댓글 칸으로 옮겨도 위쪽', gv2.fieldBottom <= 844 * 0.4 && gv2.top >= 0, JSON.stringify(gv2));
  await g.evaluate(() => document.activeElement.blur()); await g.waitForTimeout(150);
  ok('입력칸에서 나오면 원래대로', !(await g.evaluate(() => document.documentElement.classList.contains('kb-guess'))));
  // 8) 자판이 뜬 채 칸 바꾸기(댓글 ↔ 결론): 화면(창·뒤 목록)이 움직이지 않고 칸만 바뀐다 — 기본 포커스 이동을 막고 직접 옮김(2026-12-11 사용자 요청)
  //   헤드리스엔 아이폰의 '화면 밀기'가 없어, 그 원인인 기본 동작이 막혔는지(defaultPrevented)와 위치가 그대로인지를 본다
  await g.focus('.fpn-zoom input[aria-label="댓글"]'); await g.waitForTimeout(700);   // 앞에서 빠져나왔으니 다시 들어가 짐작 상태로
  await g.evaluate(() => { window.__prevented = []; window.addEventListener('touchend', e => window.__prevented.push(e.defaultPrevented)); });
  await g.tap('.fpn-zoom input[aria-label="결론 (선택)"]'); await g.waitForTimeout(150);   // 지금은 댓글 칸에 있음 → 결론으로
  const snap = () => g.evaluate(() => ({ active: document.activeElement.getAttribute('aria-label'), sheetTop: Math.round(document.querySelector('.fpn-zoom .zoom').getBoundingClientRect().top), sheetScroll: Math.round(document.querySelector('.fpn-zoom .zoom').scrollTop), winY: Math.round(scrollY), card: Math.round(document.querySelector('.fpn .card').getBoundingClientRect().top), prevented: window.__prevented.slice(-1)[0] }));
  const s1 = await snap();
  await g.tap('.fpn-zoom input[aria-label="댓글"]'); await g.waitForTimeout(150);
  const s2 = await snap();
  await g.tap('.fpn-zoom input[aria-label="결론 (선택)"]'); await g.waitForTimeout(150);
  const s3 = await snap();
  ok('칸 바꾸기: 결론↔댓글이 바뀌고 기본 화면 밀기는 막힘', s1.active === '결론 (선택)' && s2.active === '댓글' && s3.active === '결론 (선택)' && s1.prevented && s2.prevented && s3.prevented, JSON.stringify([s1.active, s2.active, s3.active, s1.prevented, s2.prevented]));
  ok('칸 바꾸기: 창·창 안·뒤 목록 위치 그대로', s1.sheetTop === s2.sheetTop && s2.sheetTop === s3.sheetTop && s1.sheetScroll === s2.sheetScroll && s2.sheetScroll === s3.sheetScroll && s1.winY === s3.winY && s1.card === s3.card, JSON.stringify([s1, s2, s3]));
  await g.keyboard.type('글자 들어감'); 
  ok('칸 바꾼 뒤 바로 입력됨', (await g.inputValue('.fpn-zoom input[aria-label="결론 (선택)"]')) === '글자 들어감');
  await g.tap('.fpn-zoom input[aria-label="결론 (선택)"]'); await g.waitForTimeout(100);
  ok('입력 중인 칸 안을 누르는 것은 그대로(막지 않음)', (await g.evaluate(() => window.__prevented.slice(-1)[0])) === false);
  // 끌어서 굴리는 중에 입력칸 위에서 손을 떼도 칸을 바꾸지 않는다
  const box = await g.$eval('.fpn-zoom input[aria-label="댓글"]', el => { const r = el.getBoundingClientRect(); return { x: r.left + 20, y: r.top + r.height / 2 }; });
  const cdp = await g.context().newCDPSession(g);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x, y: box.y + 60 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: box.x, y: box.y + 30 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: box.x, y: box.y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await g.waitForTimeout(150);
  ok('끌어서 굴리다 손을 떼면 칸 안 바꿈', (await g.evaluate(() => document.activeElement.getAttribute('aria-label'))) === '결론 (선택)');
  // PC(마우스)는 짐작하지 않음
  ok('PC 는 짐작 안 함', !(await p.evaluate(() => document.documentElement.classList.contains('kb-guess'))));

  ok('콘솔 오류 없음', errs.length === 0, errs.join(' / '));
  console.log(out.join('\n')); console.log(`\n${out.filter(l => l.startsWith('PASS')).length}/${out.length} PASS`); await b.close();
})();
