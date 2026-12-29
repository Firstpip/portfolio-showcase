// 이 기기 푸시 알림 켜기·끄기·설정 창 (2026-12-11 캘린더에서 떼어 냄 — 캘린더와 포스트잇이 같은 창을 연다)
// 아이폰은 Safari 에서 '홈 화면에 추가'한 앱 안에서만 알림을 받을 수 있다 (iOS 16.4+). 권한 요청은 반드시 버튼 클릭 안에서.
// 기기 등록은 register_push_subscription RPC — 팀원 연결은 서버가 로그인 계정으로 정한다. 발송은 엣지 함수 calendar-push.
// 창 열기·닫기·알림 문구는 쓰는 쪽이 넘긴다: createPush({ sb, me, toast, run, db, openSheet, byId, whenText }).
//   캘린더는 자기 시트(openSheet)로, 포스트잇은 calendar.jsx 의 openPushSheet 가 만든 작은 시트로 연다.
//   기기 하나에 구독도 하나라 서비스 워커·구독 행(pushRow)은 이 모듈에 하나만 둔다.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
let swPromise = null, pushRow = null;

export function createPush({ sb, me, toast, run, db, openSheet, byId, whenText }) {
  const VAPID_PUBLIC_KEY = 'BCaQ2NbcCki8sOC4t3vU860TtVGF82ljC8H2hUewWCQsJdEwLUhU3afAYuQLwuNQY26XsnYEv97OdM3s7J0WTkk';
  function pushEnv(){
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    return { ios, standalone, supported, perm: supported ? Notification.permission : 'unsupported',
      platform: ios ? (standalone ? 'ios-home' : 'ios-safari') : /Android/i.test(ua) ? 'android' : 'desktop' };
  }
  const b64uToBytes = s => { const b = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
  const swReg = () => (swPromise ||= ('serviceWorker' in navigator ? navigator.serviceWorker.register('sw.js').catch(e => { console.warn('서비스 워커 등록 실패:', e); swPromise = null; return null; }) : Promise.resolve(null)));
  async function currentSub(){ const reg = await swReg(); return reg ? reg.pushManager.getSubscription() : null; }
  async function saveSub(sub){
    const j = sub.toJSON(), env = pushEnv();
    const { data, error } = await sb.rpc('register_push_subscription', { p_endpoint:j.endpoint, p_p256dh:j.keys.p256dh, p_auth:j.keys.auth, p_platform:env.platform, p_user_agent:navigator.userAgent.slice(0,300) });
    if (error) throw error; pushRow = data; return data;
  }
  // 열 때마다: 이미 허용한 기기면 구독을 DB와 맞춘다 (구독 재발급·다른 계정 로그인 대비)
  async function syncPush(){
    const env = pushEnv(); if (!env.supported || env.perm !== 'granted' || !me()) return;
    try { const sub = await currentSub(); if (sub) await saveSub(sub); } catch (e) { console.warn('알림 동기화 실패:', e); }
  }
  async function enablePush(){
    if (!me()) { toast('팀원 계정과 연결된 사람만 알림을 켤 수 있어요'); return; }
    let perm;
    try { perm = await Notification.requestPermission(); } catch (_) { perm = 'denied'; }
    if (perm !== 'granted') { toast('알림이 허용되지 않았어요'); openPush(); return; }
    await run(async () => {
      const reg = await swReg(); if (!reg) throw new Error('서비스 워커를 등록하지 못했어요');
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly:true, applicationServerKey:b64uToBytes(VAPID_PUBLIC_KEY) });
      await saveSub(sub); toast('이 기기에서 알림을 켰어요');
    });
    openPush();
  }
  async function disablePush(){
    await run(async () => {
      const sub = await currentSub();
      if (sub) { await db(() => sb.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)); await sub.unsubscribe(); }
      pushRow = null; toast('이 기기 알림을 껐어요');
    });
    openPush();
  }
  async function setPushPref(patch){
    if (!pushRow) return;
    await run(async () => { pushRow = await db(() => sb.from('push_subscriptions').update(patch).eq('id', pushRow.id).select().single()); });
    openPush();
  }
  async function testPush(){
    const sub = await currentSub();
    const { data, error } = await sb.functions.invoke('calendar-push', { body:{ test:true, endpoint: sub?.endpoint } });
    if (error) toast('테스트 알림을 보내지 못했어요');
    else toast(data?.sent ? '테스트 알림을 보냈어요. 잠시 후 도착합니다' : '이 기기를 찾지 못했어요. 알림을 껐다 다시 켜 주세요');
  }
  // 알림이 차단된 기기에서 푸는 방법 — 기기·브라우저·앱 창 여부마다 다르다 (2026-11-04: 맥 크롬 앱 창엔 주소창이 없어 '자물쇠' 안내로는 못 풀었음)
  function blockedHelp(env){
    const ua = navigator.userAgent, edge = /Edg\//.test(ua), chromium = edge || /Chrome\/|Chromium/.test(ua), mac = /Macintosh/.test(ua);
    const os = mac ? `맥 시스템 설정 → 알림 → ${edge ? 'Microsoft Edge' : 'Google Chrome'}` : `윈도우 설정 → 시스템 → 알림 → ${edge ? 'Microsoft Edge' : 'Google Chrome'}`;
    if (env.ios) return '아이폰 설정 → 알림 → 워크룸 → 알림 허용을 켠 뒤 앱을 다시 열어 주세요.';
    if (/Android/i.test(ua)) return '크롬 주소창 왼쪽 아이콘(또는 홈 화면 앱이면 휴대폰 설정 → 애플리케이션 → 워크룸 → 알림)에서 알림을 허용한 뒤 새로고침해 주세요.';
    if (chromium && env.standalone) return `앱 창 오른쪽 위 ⋮ → '앱 정보' → 알림을 '허용'으로 바꾼 뒤 새로고침해 주세요. 메뉴가 안 보이면 ${edge ? '엣지' : '크롬'} 주소창에 <b>${edge ? 'edge' : 'chrome'}://settings/content/notifications</b> 를 열고 차단 목록의 ${location.hostname} 를 허용으로 바꿉니다. ${os} 도 켜져 있어야 합니다.`;
    if (chromium) return `주소창 왼쪽 아이콘(사이트 정보) → 알림 → 허용으로 바꾼 뒤 새로고침해 주세요. ${os} 도 켜져 있어야 합니다.`;
    if (/Safari\//.test(ua) && env.standalone) return '맥 시스템 설정 → 알림 → 워크룸 → 알림 허용을 켠 뒤 앱을 다시 열어 주세요.';
    if (/Safari\//.test(ua)) return `Safari 메뉴 → 설정 → 웹사이트 → 알림 → ${location.hostname} 를 허용으로 바꾼 뒤 새로고침해 주세요.`;
    return '주소창 왼쪽 사이트 정보(자물쇠)에서 알림을 허용한 뒤 새로고침해 주세요.';
  }
  async function openPush(){
    const env = pushEnv();
    const head = `<h2>알림 설정<button class="x" aria-label="닫기">✕</button></h2>`;
    const what = `<div class="hint" style="margin-bottom:.9rem">받는 알림: 근무일 저녁 6시 다음 근무일 안내(내가 갈 곳·내 일정·팀원 모두의 근무지), 다음 근무일까지의 팀·팀원 근무지와 휴가가 바뀌었을 때, 남이 내 근무지·휴가·일정을 바꿨을 때(날짜 상관없이), 내 포스트잇에 남이 댓글을 달거나 완료·삭제했을 때, 포스트잇·댓글에서 누가 나를 @언급했을 때. 바꾼 사람에겐 가지 않고, 밤 10시~아침 7시 30분 변경은 아침에 옵니다.</div>`;
    const stat = (c, t) => `<div class="pstat" style="--c:${c}"><i></i>${t}</div>`;
    let body;
    if (env.ios && !env.standalone) {
      body = stat('var(--yellow)', '아이폰은 홈 화면 앱에서만 알림을 받을 수 있어요') + `<ol class="steps">
        <li>Safari 아래쪽 <b>공유 버튼</b>(네모에 화살표)을 누릅니다.</li>
        <li><b>홈 화면에 추가</b>를 누르고 이름 '워크룸'으로 추가합니다.</li>
        <li>홈 화면의 <b>워크룸</b> 아이콘으로 열고 로그인합니다. (Safari 와 로그인이 따로입니다)</li>
        <li>캘린더나 포스트잇 오른쪽 위 🔔 를 눌러 <b>알림 켜기</b>를 누릅니다.</li></ol>
        <div class="hint">iOS 16.4 이상이 필요합니다. 크롬 앱이 아니라 Safari 에서 추가해야 합니다.</div>`;
    } else if (!env.supported) {
      body = stat('var(--text2)', '이 브라우저는 푸시 알림을 지원하지 않아요') + `<div class="hint">아이폰은 홈 화면 앱, PC 는 크롬·엣지·사파리에서 켤 수 있어요.</div>`;
    } else if (env.perm === 'denied') {
      body = stat('var(--red)', '이 기기에서 알림이 차단돼 있어요') + `<div class="hint">${blockedHelp(env)}</div>
        <div class="hint" style="margin-top:.4rem">한 번 차단하면 화면에서 다시 물어볼 수 없어 설정에서 직접 풀어야 해요. 푼 뒤 🔔 → '이 기기에서 알림 켜기'를 누르세요.</div>`;
    } else {
      // 열 때마다 구독 행을 새로 읽는다 — 마지막으로 받은 알림 시각이 페이지를 연 시점에 멈춰 있지 않게
      let sub = null; try { sub = await currentSub(); if (sub && env.perm === 'granted') await saveSub(sub); } catch (e) { console.warn(e); }
      if (sub && pushRow && env.perm === 'granted') {
        // morning_brief 컬럼 = '다음 근무일 안내' 켜기/끄기 (이름은 첫 설계 때 것)
        body = stat('var(--green)', '이 기기에서 알림을 받고 있어요') + `
          <div class="fld"><label class="ck"><input type="checkbox" id="p-brief" ${pushRow.morning_brief?'checked':''}>저녁 6시 다음 근무일 안내 <small style="color:var(--text2)">· 근무일마다 내가 갈 곳·내 일정·팀원 모두의 근무지 (안내 뒤 바뀌면 변경 알림)</small></label></div>
          <div class="fld"><label class="ck"><input type="checkbox" id="p-change" ${pushRow.change_alerts?'checked':''}>근무지·휴가·내 일정 변경, 유지보수 만료 알림 <small style="color:var(--text2)">· 다음 근무일까지의 팀·팀원 근무지와 휴가, 남이 바꾼 내 근무지·휴가·일정 · 내가 PM인 프로젝트의 유지보수 만료(2주 전·전날, 쉬는 날이면 직전 근무일) · 밤 10시~아침 7시 30분 변경은 아침에</small></label></div>
          <div class="fld"><label class="ck"><input type="checkbox" id="p-notes" ${pushRow.notes_alerts!==false?'checked':''}>포스트잇 알림 <small style="color:var(--text2)">· 내 포스트잇에 남이 댓글을 달거나 완료·삭제했을 때, 나를 @언급했을 때 (모아 보기로 완료된 것은 끝난 뒤 한 번에) · 밤에는 아침에</small></label></div>
          <div class="hint">${pushRow.last_sent_at ? `이 기기가 마지막으로 받은 알림: <b>${esc(whenText(pushRow.last_sent_at))}</b> · ` : '이 기기는 아직 받은 알림이 없어요 · '}다음 근무일 안내는 근무일 저녁 6시에 옵니다. 안 오면 '테스트 알림'으로 확인하세요.</div>
          <div class="hint">설정은 기기마다 따로입니다. 다른 기기에서도 받으려면 그 기기에서 켜 주세요.</div>
          <div class="actions"><button class="btn" id="p-test">테스트 알림</button><button class="btn danger" id="p-off">이 기기 알림 끄기</button></div>`;
      } else {
        body = stat('var(--text2)', '이 기기에서는 아직 알림이 꺼져 있어요') + what + `<div class="actions"><button class="btn primary" id="p-on">이 기기에서 알림 켜기</button></div>`;
      }
    }
    if (!me()) body = stat('var(--yellow)', '팀원 계정과 연결된 사람만 알림을 켤 수 있어요') + `<div class="hint">워크룸 메뉴의 팀 관리에서 로그인 계정을 연결해 주세요.</div>`;
    openSheet(head + body + `<div class="hint" id="p-health" style="margin-top:.6rem"></div>`);
    // 알림 서버(5분마다 실행) 상태 — '평소와 다를 때만' 오는 알림이라 멈춰도 모를 수 있어 마지막 실행 시각을 보여 주고 15분 넘으면 경고 (2026-11-03)
    sb.rpc('calendar_push_status').then(({ data, error }) => { const el = byId('p-health'); if (!el || error || !data?.at) return;
      const m = Math.max(0, Math.round((Date.now() - Date.parse(data.at)) / 60000));
      if (m <= 15) el.textContent = `알림 서버 정상 · ${m < 1 ? '방금' : m + '분 전'} 실행`;
      else { el.className = 'hint warn'; el.textContent = `알림 서버가 ${m >= 120 ? Math.round(m / 60) + '시간' : m + '분'}째 실행되지 않았어요. 관리자에게 알려 주세요.`; } });
    const q = id => byId(id);
    if (q('p-on')) q('p-on').onclick = enablePush;
    if (q('p-off')) q('p-off').onclick = disablePush;
    if (q('p-test')) q('p-test').onclick = testPush;
    if (q('p-brief')) q('p-brief').onchange = e => setPushPref({ morning_brief:e.target.checked });
    if (q('p-change')) q('p-change').onchange = e => setPushPref({ change_alerts:e.target.checked });
    if (q('p-notes')) q('p-notes').onchange = e => setPushPref({ notes_alerts:e.target.checked });
  }
  return { openPush, syncPush, swReg, pushEnv };
}
