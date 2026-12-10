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

  ok('콘솔 오류 없음', errs.length === 0, errs.join(' / '));
  console.log(out.join('\n')); console.log(`\n${out.filter(l => l.startsWith('PASS')).length}/${out.length} PASS`); await b.close();
})();
