// 포스트잇 판단 코드 시험 (2026-12-10) — 세 시간대에서 돌린다(package.json test)
import { boardOf, meetingQueue, closedGroups, noteAge, dayHeading, splitLinks, cleanBody, isMine, commentsByNote, hasNewComment, STATUS_LABEL, periodRange, noteMatches, filterNotes, filterActive, isPrivate, sharedAt, canMakePrivate, mentionMatches, mentionedNames, mentionQuery, mentionCandidates, insertMention, splitRich } from './notes.mjs';

let pass = 0, fail = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : fail++;
  console.log(`${ok ? '✅' : '❌'} ${name}${ok ? '' : `\n   got  ${JSON.stringify(got)}\n   want ${JSON.stringify(want)}`}`);
};
// kst: 'MM-DD HH:mm' (2026년, 한국 시각)
const at = (kst, y = 2026) => new Date(`${y}-${kst.replace(' ', 'T')}:00+09:00`).toISOString();
const note = (id, kst, o = {}) => ({ id, body: id, status: 'open', pinned: false, created_at: at(kst), created_by: 'u1', ...o });

// 1) 목록·같이 보기 순서
{
  const ns = [note('a', '12-01 09:00'), note('b', '12-03 09:00'), note('p', '11-20 09:00', { pinned: true }),
    note('c', '11-30 09:00'), note('x', '11-01 09:00', { deleted_at: at('12-02 10:00') }),
    note('d', '11-02 09:00', { status: 'done', closed_at: at('12-04 10:00') })];
  eq('목록: 고정 따로, 나머지는 최신 먼저(지운 것·닫힌 것 뺌)', (({ pinned, loose }) => [pinned.map(n => n.id), loose.map(n => n.id)])(boardOf(ns)), [['p'], ['b', 'a', 'c']]);
  eq('같이 보기: 고정 빼고 오래된 것부터', meetingQueue(ns), ['c', 'a', 'b']);
}

// 2) 정리된 것: 한국 날짜로 묶음 (자정 넘긴 직후 = 그날)
{
  const ns = [note('a', '12-01 09:00', { status: 'done', closed_at: at('12-09 00:10') }),
    note('b', '12-01 09:00', { status: 'dropped', closed_at: at('12-08 23:50') }),
    note('c', '12-01 09:00', { status: 'done', closed_at: at('12-09 15:00') }),
    note('o', '12-01 09:00')];
  eq('닫힌 날별 묶음, 최근 먼저', closedGroups(ns).map(g => [g.date, g.items.map(n => n.id)]), [['2026-12-09', ['c', 'a']], ['2026-12-08', ['b']]]);
}

// 3) 언제 적었나
{
  const now = new Date(at('12-10 15:00'));
  const L = kst => noteAge(at(kst), now);
  eq('30초 전 → 방금', noteAge(new Date(now - 30000).toISOString(), now).label, '방금');
  eq('12분 전', L('12-10 14:48').label, '12분 전');
  eq('오늘 이른 시각 → 오늘 09:05', L('12-10 09:05').label, '오늘 09:05');
  eq('어제 23:59 → 어제(1일)', [L('12-09 23:59').label, L('12-09 23:59').days], ['어제', 1]);
  eq('6일 전', L('12-04 10:00').label, '6일 전');
  eq('7일 넘으면 날짜', L('11-28 10:00').label, '11월 28일');
  eq('작년은 연도까지', noteAge(at('12-03 10:00', 2025), now).label, '2025. 12. 3.');
  eq('14일째부터 stale', [L('11-27 10:00').stale, L('11-26 10:00').stale], [false, true]);
  eq('날짜 머리글', [dayHeading('2026-12-10', now), dayHeading('2026-12-09', now), dayHeading('2026-12-02', now), dayHeading('2025-12-30', now)],
    ['오늘', '어제', '12월 2일 (수)', '2025년 12월 30일 (화)']);
}

// 4) 링크
{
  eq('문장 끝 마침표는 링크에서 뺌', splitLinks('참고 https://a.com/x. 끝'), [{ t: 'text', v: '참고 ' }, { t: 'link', v: 'https://a.com/x' }, { t: 'text', v: '. 끝' }]);
  eq('괄호 안 링크', splitLinks('(https://a.com)'), [{ t: 'text', v: '(' }, { t: 'link', v: 'https://a.com' }, { t: 'text', v: ')' }]);
  eq('짝 맞는 괄호는 유지', splitLinks('https://ko.wikipedia.org/wiki/A_(B)'), [{ t: 'link', v: 'https://ko.wikipedia.org/wiki/A_(B)' }]);
  eq('javascript: 는 링크 아님', splitLinks('javascript:alert(1)'), [{ t: 'text', v: 'javascript:alert(1)' }]);
  eq('링크 없음', splitLinks('그냥 메모'), [{ t: 'text', v: '그냥 메모' }]);
}

// 5) 본문 정리·권한
{
  eq('공백만 → null', cleanBody('  \n  '), null);
  eq('빈 줄 여럿 → 한 줄', cleanBody(' a\r\n\r\n\r\n\r\nb '), 'a\n\nb');
  eq('내 메모', [isMine({ created_by: 'u1' }, 'u1'), isMine({ created_by: 'u1' }, 'u2'), isMine({ created_by: 'u1' }, null)], [true, false, false]);
}

// 6) 댓글·상태 문구
{
  const cs = [{ id: 'c2', note_id: 'a', created_at: at('12-10 10:00'), created_by: 'u2' }, { id: 'c1', note_id: 'a', created_at: at('12-10 09:00'), created_by: 'u1' },
    { id: 'c3', note_id: 'b', created_at: at('12-10 11:00'), created_by: 'u1', deleted_at: at('12-10 11:05') }];
  const m = commentsByNote(cs);
  eq('메모별 묶음·오래된 것부터·지운 것 뺌', [m.get('a').map(c => c.id), m.has('b')], [['c1', 'c2'], false]);
  eq('새 댓글: 본 뒤 남이 단 것만', [hasNewComment(m.get('a'), at('12-10 09:30'), 'u1'), hasNewComment(m.get('a'), at('12-10 09:30'), 'u2'), hasNewComment(m.get('a'), null, 'u1')], [true, false, false]);
  eq('상태 문구', [STATUS_LABEL.done, STATUS_LABEL.dropped], ['완료', '필요 없음']);
}

// 7) 찾기: 기간·찾을 말
{
  const now = new Date(at('12-10 09:00'));                         // 2026-12-10 (목)
  eq('이번 주 = 월요일~오늘', periodRange('week', now), { from: '2026-12-07', to: '2026-12-10' });
  eq('일요일의 이번 주 = 지난 월요일부터', periodRange('week', new Date(at('12-13 23:30'))), { from: '2026-12-07', to: '2026-12-13' });
  eq('이번 달', periodRange('month', now), { from: '2026-12-01', to: '2026-12-10' });
  eq('지난달(1월이면 작년 12월)', [periodRange('last', now), periodRange('last', new Date(at('01-05 09:00', 2027)))], [{ from: '2026-11-01', to: '2026-11-30' }, { from: '2026-12-01', to: '2026-12-31' }]);
  eq('직접: 거꾸로 넣어도·한쪽만', [periodRange('custom', now, '2026-12-09', '2026-12-01'), periodRange('custom', now, '2026-12-05', ''), periodRange('custom', now, '', '')], [{ from: '2026-12-01', to: '2026-12-09' }, { from: '2026-12-05', to: '9999-12-31' }, null]);
  eq('전체 = 제한 없음', periodRange('all', now), null);
  const n = { id: 'a', body: '견적 산출 기준 다시', resolution: 'v2 로 간다', created_by: 'u1' };
  eq('찾을 말: 본문·결론·댓글·이름, 낱말 모두(AND), 대소문자 무시', [
    noteMatches(n, '견적 V2'), noteMatches(n, '견적 없는말'), noteMatches(n, 'PDF', { comments: [{ body: 'pdf 찬성' }] }), noteMatches(n, '김가람', { names: ['김가람'] }), noteMatches(n, '  ')],
    [true, false, true, true, true]);
  const ns = [{ id: 'x', body: '12월 7일 닫음', closed_at: at('12-07 00:10') }, { id: 'y', body: '12월 6일 밤 닫음', closed_at: at('12-06 23:50') }, { id: 'z', body: '닫은 날 없음' }];
  eq('기간은 한국 날짜로(자정 경계)·날짜 없으면 뺌', filterNotes(ns, { period: 'week' }, { dateKey: 'closed_at', now }).map(x => x.id), ['x']);
  eq('기간 + 찾을 말 함께', filterNotes(ns, { period: 'month', q: '밤' }, { dateKey: 'closed_at', now }).map(x => x.id), ['y']);
  eq('거르는 중인지', [filterActive({ q: '' , period: 'all' }), filterActive({ q: ' a ' }), filterActive({ period: 'custom', from: '', to: '' }), filterActive({ period: 'week' })], [false, true, false, true]);
}

// 8) 나만 보기 (2026-12-11)
{
  const ns = [note('t', '12-01 09:00'), note('p', '11-01 09:00', { visibility: 'private' }), note('pp', '11-02 09:00', { visibility: 'private', pinned: true }),
    note('o', '12-02 09:00', { created_by: 'u2' })];
  eq('모아 보기에 나만 보기는 빠짐', meetingQueue(ns), ['t', 'o']);
  eq('목록에는 그대로(고정 나만 보기는 고정 칸)', (({ pinned, loose }) => [pinned.map(n => n.id), loose.map(n => n.id)])(boardOf(ns)), [['pp'], ['o', 't', 'p']]);
  eq('isPrivate: 칸 없는 옛 행은 팀', [isPrivate(ns[0]), isPrivate(ns[1]), isPrivate({})], [false, true, false]);
  eq('sharedAt: 공유한 때, 없으면 적은 때', [sharedAt({ created_at: 'a', shared_at: 'b' }), sharedAt({ created_at: 'a' })], ['b', 'a']);
  const n = { created_by: 'u1' };
  eq('나만 보기로 되돌리기: 남 댓글 있으면 불가(지운 것·내 것은 괜찮음)', [
    canMakePrivate(n, []), canMakePrivate(n, [{ created_by: 'u1' }]), canMakePrivate(n, [{ created_by: 'u2', deleted_at: 'x' }]), canMakePrivate(n, [{ created_by: 'u2' }])],
    [true, true, true, false]);
}

// 9) 언급 @이름 (2026-12-17)
{
  const names = ['김가람', '이나래', '김가람솔'];
  eq('언급 찾기: 앞이 공백·줄 시작·괄호면 언급, 메일 주소는 아님, 긴 이름 먼저', mentionedNames('@김가람님 확인\n(@이나래) a@김가람 @김가람솔 @없는사람', names), ['김가람', '이나래', '김가람솔']);
  eq('메일 주소만 있으면 없음', mentionedNames('kim@이나래.com', names), []);
  eq('자리', mentionMatches('x @이나래 y', names), [{ start: 2, end: 6, name: '이나래' }]);
  eq('입력 중 찾는 말', [mentionQuery('회의 @김', 5), mentionQuery('@', 1), mentionQuery('a@b', 3), mentionQuery('@김가람 ', 5), mentionQuery('회의 @김가람', 3)],
    [{ start: 3, q: '김' }, { start: 0, q: '' }, null, null, null]);
  const ms = [{ name: '김가람' }, { name: '이나래' }, { name: '박가온' }];
  eq('고를 사람: 앞에서 맞는 사람 먼저', mentionCandidates(ms, '가').map(m => m.name), ['김가람', '박가온']);
  eq('고를 사람: 빈 찾는 말은 전원', mentionCandidates(ms, '').length, 3);
  eq('넣기: 뒤가 공백이면 그대로', insertMention('회의 @김 할까', 3, 5, '김가람'), { text: '회의 @김가람 할까', caret: 7 });
  eq('넣기: 끝에서', insertMention('@이', 0, 2, '이나래'), { text: '@이나래 ', caret: 5 });
  eq('그리기: 링크·언급·글자', splitRich('@이나래 https://a.io 봐 주세요', names).map(p => p.t), ['mention', 'text', 'link', 'text']);
}

console.log(`\n${pass} 통과 / ${fail} 실패`);
if (fail) process.exit(1);
