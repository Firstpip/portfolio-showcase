// 폰 자판이 올라와도 화면 아래 창(시트)과 입력칸이 가려지지 않게 (2026-12-11 사용자 제보: 포스트잇 크게 보기에서 댓글·결론 칸이 자판에 가려짐)
//
// 원인: 아이폰 사파리(안드로이드 크롬 108 이후도 기본값)는 자판이 올라와도 레이아웃 화면 높이는 그대로 두고
//   눈에 보이는 영역(visualViewport)만 줄인다. 창 바탕은 position:fixed; inset:0 이라 레이아웃 화면 기준이고,
//   100dvh 도 자판 높이를 빼지 않는다 → 바닥에 붙은 시트의 아래쪽(입력칸·버튼)이 자판 밑에 깔린다.
//   전엔 모아 보기만 따로 맞췄고 크게 보기·캘린더 시트는 빠져 있었다 → 창마다 고치지 않고 여기 한 곳에서 맞춘다.
// 처방 두 겹:
//   ① 재기: 보이는 영역이 줄었다는 신호(visualViewport)가 오면 창 바탕을 그 영역에 맞추고(시트는 자판 바로 위),
//      입력칸이 보이도록 창 안쪽만 굴린다(문서 전체를 굴리면 iOS 에서 화면이 튄다).
//   ② 짐작: 그 신호가 안 오는 곳이 있다 — 다른 화면 안에 끼워 연 경우(iframe: claude.ai 아티팩트, 일부 앱 안 브라우저).
//      2026-12-11 아티팩트로 확인하니 ①만으로는 여전히 가려졌다. 손가락 기기에서 창 안 입력칸을 눌렀는데
//      잠시 뒤에도 신호가 없으면 자판이 화면 아래 절반쯤을 덮었다고 보고, 창을 화면 꼭대기까지 펴서 입력칸을 위쪽으로 올린다.
//      나중에 신호가 오면 ①로 바뀐다. 입력칸에서 나오면 원래대로.
//   ③ 칸 바꾸기에 화면이 흔들리지 않게(같은 날 사용자 요청): 자판이 뜬 채 창 안의 다른 입력칸(댓글 ↔ 결론)을 누르면
//      아이폰은 그 칸을 화면 가운데로 끌어오려고 문서·보이는 영역을 통째로 밀어 창 뒤 목록까지 움직인다.
//      → 그 탭의 기본 동작(포커스 이동)을 막고 focus({preventScroll}) 로 직접 옮긴다. 칸은 이미 보이는 자리에 있으니 굴릴 필요가 없다.
//      손가락을 끌어 창을 굴리는 중이면 건드리지 않고, 이미 입력 중인 칸 안을 누르는 것(커서 옮기기·글자 고르기)도 그대로 둔다.
//      [등록]·[완료] 버튼은 건드리지 않는다(누르는 동안 자판을 붙잡으려면 버튼 기본 동작을 막아야 해 한글 조합 중인 마지막 글자가 빠질 수 있다).
const SHEETS = '.fpm-back, .fpcal .ovl';
const BOX = '.zoom, .fpm, .sheet';
const KB_MIN = 120;      // 보이는 영역이 이보다 더 줄면 자판으로 본다(주소창 접힘 등 작은 변화는 무시)
const GUESS_WAIT = 450;  // 입력칸을 누른 뒤 신호를 기다리는 시간(ms) — 자판이 올라오는 동안
export const GUESS_LINE = 0.4;  // 짐작할 때 입력칸 아래 끝을 화면 위에서 이 비율 안으로(폰 자판 + 추천 줄 ≈ 화면의 45~50%)

const SHEET_BOXES = '.fpn-zoom .zoom, .fpm-back > .fpm, .fpcal .ovl .sheet';
export const keyboardCss = `html.kb-open :is(${SHEETS}){top:var(--vv-top,0px)!important;bottom:auto!important;height:var(--vv-h,100%)!important;max-height:none!important}
html.kb-open .fpn-zoom .zoom{max-height:100%!important}
html.kb-open .fpcal .ovl .sheet{max-height:100%!important}
html.kb-guess :is(${SHEET_BOXES}){height:100%!important;max-height:100%!important;overflow-y:auto!important}
html.kb-guess :is(${SHEET_BOXES})::after{content:'';display:block;flex:none;height:60vh}`;

// 글자를 적는 칸만(날짜·체크·선택 상자는 기기 고유 고르개가 떠서 다르게 움직인다)
const TEXT_TYPES = /^(text|search|email|number|tel|url|password)$/;
const isTextField = el => !!el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && TEXT_TYPES.test(el.type || 'text'))) && !el.disabled && !el.readOnly;
const isField = el => !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !!el.closest(SHEETS);

// 자판이 떠 있나: 확대(핀치)로 보이는 영역이 줄어든 것은 자판이 아니다
export function keyboardOpen(innerHeight, vv) {
  return !!vv && (vv.scale || 1) < 1.05 && innerHeight - vv.height > KB_MIN;
}

// 창 안쪽 스크롤만으로 입력칸을 보이게 할 만큼(+ 위로, − 아래로). 이미 보이면 0
export function scrollDelta(field, box, pad = 12) {
  if (field.bottom > box.bottom - pad) return Math.min(field.bottom - box.bottom + pad, field.top - box.top - pad);
  if (field.top < box.top + pad) return field.top - box.top - pad;
  return 0;
}

export function installKeyboardFit(win = window) {
  const doc = win.document, vv = win.visualViewport, root = doc.documentElement;
  if (root.dataset.kbFit) return;
  root.dataset.kbFit = '1';
  const st = doc.createElement('style'); st.textContent = keyboardCss; doc.head.appendChild(st);
  const touch = () => !!win.matchMedia?.('(pointer: coarse)').matches;

  // 입력칸을 감싼 스크롤 영역을 안쪽부터 창까지 차례로 굴린다(댓글 목록처럼 창 안에 또 스크롤 영역이 있을 수 있다).
  // limit 이 있으면(짐작) 창은 입력칸 아래 끝이 화면 위에서 limit 픽셀 안에 오도록 더 굴린다.
  const reveal = (limit) => {
    const el = doc.activeElement; if (!isField(el)) return;
    const top = el.closest(BOX); if (!top) return;
    for (let box = el.parentElement; box; box = box.parentElement) {
      const oy = win.getComputedStyle(box).overflowY;
      if (box === top || (/(auto|scroll)/.test(oy) && box.scrollHeight > box.clientHeight + 1)) {
        const f = el.getBoundingClientRect(), b = box.getBoundingClientRect();
        const view = box === top && limit ? { top: b.top, bottom: Math.min(b.bottom, limit) } : b;
        const d = scrollDelta(f, view);
        if (d) box.scrollTop += d;
      }
      if (box === top) break;
    }
  };

  let raf = 0, guessT = 0;
  const unguess = () => { clearTimeout(guessT); root.classList.remove('kb-guess'); };
  const fit = () => {
    cancelAnimationFrame(raf);
    raf = win.requestAnimationFrame(() => {
      const open = keyboardOpen(win.innerHeight, vv);
      root.classList.toggle('kb-open', open);
      if (open) { unguess(); root.style.setProperty('--vv-top', vv.offsetTop + 'px'); root.style.setProperty('--vv-h', vv.height + 'px'); win.requestAnimationFrame(() => reveal()); }
      else { root.style.removeProperty('--vv-top'); root.style.removeProperty('--vv-h'); }
    });
  };
  const guess = () => {
    if (root.classList.contains('kb-open') || !isField(doc.activeElement)) return;
    root.classList.add('kb-guess');
    win.requestAnimationFrame(() => reveal(Math.round(win.innerHeight * GUESS_LINE)));
  };
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  doc.addEventListener('focusin', e => {
    if (!isField(e.target)) return;
    if (root.classList.contains('kb-open')) { win.requestAnimationFrame(() => reveal()); return; }
    if (root.classList.contains('kb-guess')) { win.requestAnimationFrame(() => reveal(Math.round(win.innerHeight * GUESS_LINE))); return; }
    if (!touch()) return;
    clearTimeout(guessT); guessT = setTimeout(guess, GUESS_WAIT);
  });
  // ③ 자판이 뜬 채 창 안의 다른 글자 칸을 톡 누르면: 기본 포커스 이동(화면 밀기)을 막고 직접 옮긴다
  const kbUp = () => root.classList.contains('kb-open') || root.classList.contains('kb-guess');
  const switchTo = (e, target) => {
    const cur = doc.activeElement;
    if (!kbUp() || !isField(cur)) return false;
    const f = target?.closest?.('input, textarea');
    if (!f || f === cur || !isTextField(f) || !f.closest(SHEETS)) return false;
    e.preventDefault();
    f.focus({ preventScroll: true });
    try { const n = f.value.length; f.setSelectionRange(n, n); } catch {}
    return true;
  };
  let tap = null;
  doc.addEventListener('touchstart', e => { const t = e.touches[0]; tap = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, target: e.target } : null; }, { capture: true, passive: true });
  doc.addEventListener('touchmove', e => { const t = e.touches[0]; if (tap && Math.hypot(t.clientX - tap.x, t.clientY - tap.y) > 10) tap = null; }, { capture: true, passive: true });
  doc.addEventListener('touchend', e => { const t = tap; tap = null; if (t) switchTo(e, t.target); }, { capture: true, passive: false });
  // 마우스로 흉내 내는 기기(일부 안드로이드)·펜
  doc.addEventListener('mousedown', e => { switchTo(e, e.target); }, true);
  // 입력칸에서 나오면(다른 칸으로 옮기는 중이 아니면) 짐작을 거둔다
  doc.addEventListener('focusout', () => { setTimeout(() => { if (!isField(doc.activeElement)) unguess(); }, 0); });
  fit();
}
