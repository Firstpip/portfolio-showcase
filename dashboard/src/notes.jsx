// 포스트잇 — 워크룸 #notes 화면 (2026-12-10)
//
// 생각날 때 한 줄 붙여 두고(누가 적었는지 남음) 팀원 모두가 본다. 모여서 얘기할 때 '모아 보기'로 하나씩 정리한다.
// 메모장 용도(공유 정보·링크)는 고정 — 모아 보기에 나오지 않는다.
// 공유 / 개인(2026-12-11 사용자 결정): 화면 맨 위 [공유 | 개인] 탭으로 보드를 나눈다(기본 공유).
//   개인 = 적은 사람에게만 보이는 메모(DB visibility 'private'). 탭에 따라 목록·정리된 것·휴지통·붙이기가 모두 그 보드 것.
//   개인 보드엔 모아 보기·사람 칩이 없다. 붙인 뒤 옮기기는 메뉴 '공유하기'·'개인으로 바꾸기'(남 댓글이 없을 때만).
//   가리는 일은 DB(RLS·감사 로그 정책, migrations/20261211120000_team_notes_private.sql)가 한다 — 화면은 표시만.
// DB: supabase/migrations/20261210120000_team_notes.sql (본문·고정·삭제는 적은 사람만 — 트리거가 막는다)
// 판단 코드: ./notes.mjs (notes.test.mjs 가 시험)
import { MAX_BODY, MAX_RESOLUTION, MAX_COMMENT, STATUS_LABEL, boardOf, meetingQueue, closedGroups, noteAge, dayHeading, splitLinks, cleanBody, isMine, kstTime, commentsByNote, hasNewComment, PERIODS, filterNotes, filterActive, isPrivate, sharedAt, canMakePrivate, mentionQuery, mentionCandidates, insertMention, splitRich } from './notes.mjs';
const { useContext: useContextN, useState: useStateN, useEffect: useEffectN, useLayoutEffect: useLayoutEffectN, useRef: useRefN, useMemo: useMemoN, useCallback: useCallbackN } = React;

const T = 'team_notes';
const TC = 'team_note_comments';
// 정리된 것·휴지통은 최근 것만 읽는다(찾기도 이 안에서). 세 명이 쓰면 몇 해 치다.
const CLOSED_LIMIT = 1000, TRASH_LIMIT = 500;
const DRAFT_KEY = 'fp_notes_draft';
const DRAFT_PRIV_KEY = 'fp_notes_draft:private';   // 개인 보드의 쓰던 글은 따로 — 탭을 바꿔 공유로 붙는 일이 없게
const SEEN_KEY = uid => `fp_notes_seen:${uid}`;
const isComposingKey = e => e.nativeEvent?.isComposing || e.keyCode === 229;   // 한글 입력 중 Enter 는 글자 확정이다
const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

const NOTES_CSS = `
/* 언급(@이름, 2026-12-17): 본문 속 강조 + 입력 중 고르는 창(body 로 띄움 — 크게 보기 창 안 굴리는 칸에 잘리지 않게) */
.ment{color:var(--accent2);font-weight:600}
.ment.me{background:color-mix(in srgb,var(--accent) 16%,transparent);border-radius:4px;padding:0 2px}
.fpn-ment{position:fixed;z-index:1000;min-width:170px;max-width:260px;max-height:220px;overflow-y:auto;background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:10px;box-shadow:0 12px 30px var(--shadow);padding:5px}
.fpn-ment button{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:.5rem .6rem;border:none;background:transparent;color:inherit;font:inherit;font-size:.9rem;border-radius:6px;cursor:pointer}
.fpn-ment button[aria-selected=true]{background:var(--surface2)}
@media (pointer:coarse){.fpn-ment button{min-height:40px;font-size:.95rem}}
.fpn{color:var(--text)}
.fpn button{font-family:inherit}
.fpn .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px;align-items:start}
/* 포스트잇 느낌(2026-12-10): 테마 색은 그대로 두고, 적은 사람 색(--pc)으로 종이를 옅게 물들인다.
   위쪽 접착 띠 + 아래로 살짝 뜬 그림자(기울기는 12-10 사용자 요청으로 뺌). */
.fpn .card{--pc:var(--text2);position:relative;background:color-mix(in srgb,var(--pc) 9%,var(--surface));
  border:1px solid color-mix(in srgb,var(--pc) 20%,var(--border));border-radius:4px 4px 10px 4px;
  padding:15px 14px 9px;display:flex;flex-direction:column;gap:6px;min-width:0;
  box-shadow:0 1px 1px rgba(0,0,0,.04),0 10px 14px -12px rgba(0,0,0,.28);
  transition:box-shadow .18s ease,border-color .15s}
.fpn .card::before{content:'';position:absolute;left:-1px;right:-1px;top:-1px;height:6px;border-radius:4px 4px 0 0;
  background:color-mix(in srgb,var(--pc) 34%,var(--surface))}
.fpn .card:hover,.fpn .card:focus-within,.fpn .card.open{box-shadow:0 1px 1px rgba(0,0,0,.05),0 14px 20px -12px rgba(0,0,0,.32)}
[data-theme="dark"] .fpn .card,:root:not([data-theme="light"]) .fpn .card{background:color-mix(in srgb,var(--pc) 13%,var(--surface));box-shadow:0 10px 16px -12px rgba(0,0,0,.7)}
.fpn .card.new{border-color:color-mix(in srgb,var(--accent) 60%,var(--border))}
.fpn .meta .lock,.fpn-zoom .lock{display:inline-flex;align-items:center;gap:4px;color:var(--text);font-weight:600}
/* 화면 맨 위 [공유 | 개인] 탭(12-11 사용자 결정): PC 는 왼쪽에 알맞은 크기, 폰은 입력칸과 같은 폭 반반 */
.fpn .scope{align-self:flex-start;display:inline-flex;gap:3px;padding:3px;border-radius:12px;background:var(--surface2);border:1px solid var(--border)}
.fpn .scope button{flex:0 0 auto;min-width:112px;padding:0 1.2rem;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:38px;border-radius:9px;border:none;background:transparent;color:var(--text2);font:inherit;font-size:.95rem;cursor:pointer}
@media (max-width:640px){
  .fpn .scope{align-self:stretch;display:flex}
  .fpn .scope button{flex:1 1 0;min-width:0}
}
.fpn .scope button:hover{color:var(--text)}
.fpn .scope button[aria-selected=true]{background:var(--surface);color:var(--text);font-weight:700;box-shadow:0 1px 3px var(--shadow)}
.fpn .scope button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.fpn .menu button:disabled{color:var(--text2);cursor:default;background:transparent}
.fpn .menu .why{display:block;font-size:.72rem;color:var(--text2);margin-top:2px;font-weight:400}
@media (prefers-reduced-motion:reduce){.fpn .card{transition:none}}
.fpn .body{white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere;font-size:1rem;line-height:1.6}
.fpn .line{display:flex;align-items:flex-start;gap:4px;min-width:0}
.fpn .line .body{flex:1;min-width:0}
.fpn .body.one{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fpn .body.sq{display:-webkit-box;-webkit-line-clamp:7;-webkit-box-orient:vertical;overflow:hidden}
/* PC: 정사각 포스트잇 — 본문 여러 줄, 아래 줄은 종이 바닥에 붙는다. 펼치면 아래로 길어짐 */
@media (min-width:720px){
  .fpn .grid{grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:20px 16px;align-items:start}
  /* 정확히 정사각(min-height:0 → 내용이 많아도 늘지 않음). 본문이 남는 칸을 쓰고 넘치면 펼치기. 펼치면 아래로 길어짐 */
  .fpn .grid > .card{aspect-ratio:1 / 1;min-height:0;padding:18px 16px 11px;gap:10px}
  .fpn .grid > .card.open{aspect-ratio:auto}
  .fpn .grid > .card .line{flex:1 1 auto;min-height:0}
  .fpn .grid > .card .body.sq{display:block;-webkit-line-clamp:unset;max-height:100%;overflow:hidden}
  .fpn .grid > .card .line:not(.open){overflow:hidden}
  /* 아래 줄: 들어가면 한 줄, 좁으면 버튼만 다음 줄 오른쪽으로(이름·시각은 잘리지 않게) */
  .fpn .grid > .card .foot{flex-wrap:wrap;row-gap:6px}
  .fpn .grid > .card .foot .meta{flex:1 0 auto}
  .fpn .grid > .card .body{font-size:1.04rem;line-height:1.6}
  .fpn .grid > .card .foot{margin-top:auto}
  .fpn .grid > .card::before{height:9px}
}
/* ⋯ 메뉴가 열린 카드는 옆·아래 카드보다 위로 — 메뉴가 다음 카드에 가리지 않게 */
.fpn .card:has(.menu),.fpn .card.menu-on{z-index:20}
.fpn .chev{flex:none;border:none;background:transparent;color:var(--text2);cursor:pointer;border-radius:8px;width:32px;height:32px;display:grid;place-items:center;margin:-4px -8px -4px 0}
.fpn .chev:hover{background:var(--surface2);color:var(--text)}
.fpn .body a{color:var(--accent2);text-decoration:underline;text-underline-offset:2px}
.fpn .meta{display:flex;align-items:center;gap:6px;font-size:.8rem;color:var(--text2);min-width:0}
.fpn .meta .nm{color:var(--text);font-weight:500}
.fpn .meta .stale{color:var(--yellow);font-weight:600}
.fpn .meta .newdot{color:var(--accent2);font-weight:600}
.fpn .mini,.fpn-zoom .mini{padding:.28rem .6rem;border-radius:8px;border:1px solid var(--border);background:transparent;color:var(--text2);font-size:.8rem;cursor:pointer;white-space:nowrap;line-height:1.35}
.fpn .mini:hover,.fpn-zoom .mini:hover{color:var(--text);background:var(--surface2)}
.fpn .mini.on,.fpn-zoom .mini.on{color:var(--accent2);border-color:color-mix(in srgb,var(--accent) 60%,var(--border));background:color-mix(in srgb,var(--accent) 10%,transparent)}
.fpn .icon{width:30px;height:30px;padding:0;display:inline-flex;align-items:center;justify-content:center;border-radius:8px;border:none;background:transparent;color:var(--text2);cursor:pointer}
.fpn .icon:hover{background:var(--surface2);color:var(--text)}
.fpn .menu{position:absolute;right:0;top:calc(100% + 4px);min-width:150px;background:var(--surface);border:1px solid var(--border);border-radius:10px;box-shadow:0 12px 30px var(--shadow);padding:5px;z-index:30}
.fpn .menu button{display:block;width:100%;text-align:left;padding:.5rem .7rem;border:none;background:transparent;color:var(--text);font-size:.85rem;border-radius:6px;cursor:pointer}
.fpn .menu button:hover{background:var(--surface2)}
.fpn .menu button.danger{color:var(--red)}
.fpn textarea.field,.fpn input.field{width:100%;box-sizing:border-box;resize:none;border:1px solid var(--border);background:var(--bg);color:var(--text);border-radius:10px;padding:.6rem .75rem;font:inherit;font-size:.95rem;line-height:1.55;outline:none}
.fpn textarea.field:focus,.fpn input.field:focus{border-color:var(--accent)}
.fpn .seg{display:inline-flex;gap:2px;padding:2px;border-radius:9px;background:var(--surface2);border:1px solid var(--border)}
.fpn .seg button{padding:.32rem .8rem;border-radius:7px;border:none;background:transparent;color:var(--text2);font-size:.85rem;cursor:pointer;white-space:nowrap}
.fpn .seg button[aria-pressed=true]{background:var(--surface);color:var(--text);font-weight:600;box-shadow:0 1px 3px var(--shadow)}
.fpn .chip{display:inline-flex;align-items:center;gap:5px;padding:.26rem .6rem .26rem .35rem;border-radius:20px;border:1px solid var(--border);background:transparent;color:var(--text2);font-size:.8rem;cursor:pointer;white-space:nowrap}
.fpn .chip.all{padding-left:.65rem}
.fpn .chip[aria-pressed=true]{color:var(--accent2);border-color:color-mix(in srgb,var(--accent) 60%,var(--border));background:color-mix(in srgb,var(--accent) 10%,transparent);font-weight:600}
.fpn .sec{font-size:.8rem;font-weight:600;color:var(--text2);margin:0 0 8px;display:flex;align-items:center;gap:6px}
.fpn .closed{max-width:960px}
.fpn .foot{display:flex;align-items:center;gap:8px;flex-wrap:nowrap}
.fpn .foot .meta{flex:1 1 auto;white-space:nowrap;overflow:hidden}
.fpn .foot .meta > *{flex:none}
.fpn .foot .meta time{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
.fpn .foot .acts{flex:none;display:flex;align-items:center;gap:6px;margin-left:auto}
.fpn .panel{display:flex;flex-direction:column;gap:6px;padding:10px;border-radius:10px;background:var(--surface2)}
.inrow{display:flex;gap:6px;align-items:center}
.inrow .field{flex:1;min-width:0}
.inrow .mini{flex:none}
.tlink{border:none;background:transparent;color:var(--text2);font:inherit;font-size:.8rem;padding:.25rem .4rem;border-radius:6px;cursor:pointer;white-space:nowrap}
.tlink:hover{color:var(--text);background:var(--surface2)}
.cmts{display:flex;flex-direction:column;gap:10px;padding-top:10px;border-top:1px solid var(--border)}
.cmt{display:flex;gap:8px;align-items:flex-start}
.cmt-head{display:flex;align-items:center;gap:6px;font-size:.78rem;color:var(--text2)}
.cmt-head .nm{color:var(--text);font-weight:600}
.cmt-head .tlink{margin-left:auto;font-size:.75rem;padding:.1rem .35rem}
.cmt-body{font-size:.9rem;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;word-break:keep-all}
.cmt-body a{color:var(--accent2)}
.fpn .cmt-peek{all:unset;cursor:pointer;display:flex;gap:6px;align-items:baseline;font-size:.85rem;color:var(--text2);padding:7px 10px;border-radius:8px;background:var(--surface2);min-width:0}
.fpn .cmt-peek .nm{color:var(--text);font-weight:600;flex:none}
.fpn .cmt-peek .txt{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fpn .cmt-peek .more{flex:none;font-variant-numeric:tabular-nums}
.fpn .cmt-peek:focus-visible{outline:2px solid var(--accent)}
.fpn .closed-row{display:flex;gap:12px;padding:12px 2px;border-bottom:1px solid var(--border)}
.fpn .closed-row:last-child{border-bottom:none}
.fpn .closed-row .body.clamp{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.fpn .closed-row .more-t{align-self:flex-start;margin:-4px 0 0 -6px;color:var(--accent2)}
.fpn .closed-row .res{display:flex;align-items:flex-start;gap:8px;font-size:.92rem;line-height:1.55;padding:6px 10px;border-radius:8px;background:var(--surface2);overflow-wrap:anywhere;word-break:keep-all}
.fpn .closed-row .res .by{flex:none;display:inline-flex;margin-top:1px}   /* 이름 없이 동그라미 배지만(12-11 사용자 요청), 이름은 아래 줄·마우스 올리면 */
.fpn .closed-row .res .res-t{flex:1;min-width:0}
.fpn .closed-row .meta .who-done{color:var(--text);font-weight:600}
.fpn .rowacts{flex:none;display:flex;gap:6px;align-items:flex-start}
.fpn .trashhead{display:flex;align-items:center;gap:8px;margin:0 0 8px;max-width:960px}
.fpn .trashhead .hint{margin-left:auto;font-size:.78rem;color:var(--text2)}
.fpn .lf{flex:1;min-width:0;display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin-bottom:4px}
.fpn .lf-q{position:relative;flex:0 1 300px;min-width:180px;display:flex;align-items:center}
.fpn .lf-q svg{position:absolute;left:10px;color:var(--text2);pointer-events:none}
.fpn .lf-q input{width:100%;box-sizing:border-box;padding:.45rem 2rem .45rem 2rem;border:1px solid var(--border);border-radius:9px;background:var(--surface);color:var(--text);font:inherit;font-size:.88rem;outline:none}
.fpn .lf-q input:focus{border-color:var(--accent)}
.fpn .lf-q input::-webkit-search-cancel-button{display:none}
.fpn .lf-x{position:absolute;right:4px;width:26px;height:26px;border:none;background:transparent;color:var(--text2);font-size:1.1rem;cursor:pointer;border-radius:6px}
.fpn .lf-x:hover{background:var(--surface2);color:var(--text)}
.fpn .lf-p{display:inline-flex;gap:2px;padding:3px;border-radius:9px;background:var(--surface2);overflow-x:auto;scrollbar-width:none;max-width:100%}
.fpn .lf-p button{border:none;background:transparent;color:var(--text2);font:inherit;font-size:.82rem;padding:.3rem .65rem;border-radius:7px;cursor:pointer;white-space:nowrap}
.fpn .lf-p button[aria-pressed="true"]{background:var(--surface);color:var(--text);font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.fpn .lf-d{display:inline-flex;align-items:center;gap:6px;color:var(--text2)}
.fpn .lf-d input{border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text);font:inherit;font-size:.85rem;padding:.3rem .5rem}
.fpn .lf-r{flex-basis:100%;display:flex;align-items:center;gap:8px;font-size:.82rem;color:var(--text2)}
.fpn .lf-r b{color:var(--text)}
.fpn .trashbtn{flex:none;margin-left:auto;padding:.4rem .55rem;line-height:1;border-radius:var(--radius-lg);border:1px solid var(--border);background:transparent;color:var(--text2);font-size:var(--text-base);cursor:pointer}
.fpn .trashbtn[aria-pressed="true"]{border-color:color-mix(in srgb,var(--accent) 60%,var(--border));background:color-mix(in srgb,var(--accent) 12%,transparent)}
@media (pointer:coarse){.fpn .trashbtn{min-width:44px;min-height:40px}}
.fpn section[aria-label="휴지통"] .lf{margin-bottom:10px}
.fpn .trashhead{flex-wrap:wrap}
@media (max-width:640px){
  .fpn .closed-row{flex-wrap:wrap;row-gap:8px}
  .fpn .closed-row > div:nth-child(2){flex:1 1 calc(100% - 40px) !important}
  .fpn .closed-row .rowacts{width:100%;justify-content:flex-end}
}
.fpn .pill{display:inline-block;font-size:.72rem;padding:.08rem .45rem;border-radius:10px;background:var(--surface2);color:var(--text2);white-space:nowrap}
.fpn-undo{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(24px + env(safe-area-inset-bottom,0px));z-index:9998;display:flex;align-items:center;gap:14px;padding:.6rem .6rem .6rem 1rem;border-radius:12px;background:var(--text);color:var(--bg);font-size:.88rem;box-shadow:0 8px 24px var(--shadow);animation:toastIn .2s ease-out;max-width:calc(100vw - 24px)}
.fpn-undo button{border:none;background:transparent;color:var(--bg);font-weight:700;font-size:.88rem;padding:.3rem .5rem;border-radius:6px;cursor:pointer;white-space:nowrap;font-family:inherit;text-decoration:underline;text-underline-offset:3px}
.fpm-back{position:fixed;inset:0;background:var(--overlay);z-index:200;display:flex;align-items:center;justify-content:center;padding:24px;animation:fadeIn .15s ease-out}
.fpm{width:min(720px,100%);max-height:calc(100dvh - 48px);overflow:auto;background:var(--surface);border:1px solid var(--border);border-radius:18px;box-shadow:0 20px 50px var(--shadow);padding:22px 26px 24px;display:flex;flex-direction:column;gap:18px;color:var(--text)}
.fpm button{font-family:inherit}
.fpm .bar{height:4px;border-radius:2px;background:var(--surface2);overflow:hidden}
.fpm .bar i{display:block;height:100%;background:var(--accent);transition:width .25s}
.fpm .big{font-size:1.35rem;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere;word-break:keep-all;min-height:4.5rem}
.fpm .big a{color:var(--accent2)}
.fpm input.field{width:100%;box-sizing:border-box;border:1px solid var(--border);background:var(--bg);color:var(--text);border-radius:10px;padding:.7rem .8rem;font:inherit;font-size:1rem;outline:none}
.fpm input.field:focus{border-color:var(--accent)}
.fpm .btn-primary{flex:none;padding:.7rem 1.2rem;border-radius:10px;border:none;background:var(--accent);color:#fff;font-weight:600;font-size:.95rem;cursor:pointer;white-space:nowrap}
.fpm .sub{padding:.7rem 1.1rem;border-radius:10px;border:1px solid var(--border);background:transparent;color:var(--text);font-size:.95rem;cursor:pointer;white-space:nowrap}
.fpm .sub.back{border:none;color:var(--text2)}
.fpm .acts{display:flex;gap:8px;align-items:center}
.fpm .acts .sp{flex:1}
.fpm-x{margin-left:auto;width:40px;height:40px;margin-right:-8px;display:grid;place-items:center;border:none;border-radius:10px;background:transparent;color:var(--text2);cursor:pointer}
.fpm-x:hover{background:var(--surface2);color:var(--text)}
@media (pointer:coarse){.fpm-x{width:44px;height:44px}}
.fpm .cmts{max-height:30vh;overflow:auto}
/* 크게 보기(PC) */
.fpn .card.zoomable{cursor:pointer}
.fpn .card.zoomable:hover{border-color:color-mix(in srgb,var(--pc) 45%,var(--border))}
.fpn .card.cut .body.sq{-webkit-mask-image:linear-gradient(to bottom,#000 72%,transparent);mask-image:linear-gradient(to bottom,#000 72%,transparent)}
.fpn-zoom{gap:14px}
.fpn-zoom .zoom{--pc:var(--text2);--zp:26px;position:relative;width:min(600px,100%);max-height:calc(100dvh - 48px);overflow:auto;outline:none;
  background:color-mix(in srgb,var(--pc) 9%,var(--surface));border:1px solid color-mix(in srgb,var(--pc) 22%,var(--border));border-radius:6px 6px 14px 6px;
  box-shadow:0 30px 60px -20px rgba(0,0,0,.45);padding:var(--zp) var(--zp) 20px;display:flex;flex-direction:column;gap:16px;color:var(--text);animation:fpnZoom .16s ease-out}
.fpn-zoom .zoom::before{content:'';position:sticky;display:block;top:calc(var(--zp) * -1);margin:calc(var(--zp) * -1) calc(var(--zp) * -1) 0;height:12px;z-index:1;background:color-mix(in srgb,var(--pc) 34%,var(--surface))}
[data-theme="dark"] .fpn-zoom .zoom,:root:not([data-theme="light"]) .fpn-zoom .zoom{background:color-mix(in srgb,var(--pc) 13%,var(--surface))}
@keyframes fpnZoom{from{transform:scale(.96);opacity:.4}to{transform:none;opacity:1}}
.fpn-zoom .zoom-head{display:flex;align-items:center;gap:6px;font-size:.88rem;color:var(--text2)}
.fpn-zoom .zoom-head .nm{color:var(--text);font-weight:600}
.fpn-zoom .zoom-head .stale{color:var(--yellow);font-weight:600}
.fpn-zoom .zoom-head .icon{width:40px;height:40px;display:grid;place-items:center;border:none;background:transparent;color:var(--text2);border-radius:8px;cursor:pointer}
@media (hover:hover){.fpn-zoom .zoom-head .icon:hover{background:color-mix(in srgb,var(--text) 8%,transparent);color:var(--text)}}   /* 손가락 기기는 누른 뒤에도 :hover 가 남아 회색 칸이 보였다 */
.fpn-zoom .menu{position:absolute;right:0;top:calc(100% + 4px);min-width:150px;background:var(--surface);border:1px solid var(--border);border-radius:10px;box-shadow:0 12px 30px var(--shadow);padding:5px;z-index:30}
.fpn-zoom .menu button{display:block;width:100%;text-align:left;padding:.5rem .7rem;border:none;background:transparent;color:var(--text);font-size:.88rem;border-radius:6px;cursor:pointer}
.fpn-zoom .menu button:hover{background:var(--surface2)}
.fpn-zoom .menu button.danger{color:var(--red)}
.fpn-zoom .menu button:disabled{color:var(--text2);cursor:default;background:transparent}
.fpn-zoom .menu .why{display:block;font-size:.75rem;color:var(--text2);margin-top:2px}
.fpn-zoom .zoom-body{font-size:1.22rem;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;word-break:keep-all;min-height:6rem}
.fpn-zoom .zoom-body a{color:var(--accent2);text-decoration:underline;text-underline-offset:2px}
.fpn-zoom .zoom-edit{width:100%;box-sizing:border-box;font-size:1.1rem;line-height:1.6;min-height:8rem;border:1px solid var(--accent);border-radius:10px;padding:.7rem .8rem;background:var(--surface);color:var(--text);font-family:inherit;resize:none;outline:none}
.fpn-zoom .zoom-gone{font-size:.92rem;padding:10px 12px;border-radius:10px;background:var(--surface2);color:var(--text2)}
.fpn-zoom .zoom-sec{font-size:.8rem;font-weight:600;color:var(--text2);margin-bottom:6px}
.fpn-zoom .zoom-cmts .cmts{border-top:none;padding-top:0}
/* 크게 보기·모아 보기 나눔(2026-12-11): 머리줄·아래 입력 줄은 붙박이, 가운데(본문·댓글)만 굴린다.
   아이들이 줄어들지 않게(flex:none) — 줄어든 상자 밖으로 글자가 넘쳐 아래 줄과 겹치던 원인. 가운데만 줄어들고 그 안에서 굴린다.
   창 자체 굴림(overflow:auto)은 남겨 둔다: 아주 낮은 화면(가로 폰 + 자판)에서 머리줄+입력 줄만으로도 넘치면 창째 굴러야 입력 줄에 닿는다. */
.fpn-zoom .zoom.split > *,.fpn-zoom .zoom.split::before{flex:none}
.fpn-zoom .zoom.split > .zoom-scroll{flex:0 1 auto;min-height:min(4.5rem,100%);overflow-y:auto;overscroll-behavior:contain;
  margin:-4px calc(var(--zp) * -1);padding:4px var(--zp);display:flex;flex-direction:column;gap:16px}
.fpn-zoom .zoom-scroll > *{flex:none}
.fpn-zoom .zoom-scroll.down{-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(to bottom,#000 calc(100% - 28px),transparent)}
.fpn-zoom .zoom-scroll.up{-webkit-mask-image:linear-gradient(to bottom,transparent,#000 20px);mask-image:linear-gradient(to bottom,transparent,#000 20px)}
.fpn-zoom .zoom-scroll.up.down{-webkit-mask-image:linear-gradient(to bottom,transparent,#000 20px,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(to bottom,transparent,#000 20px,#000 calc(100% - 28px),transparent)}
.fpn-zoom .zoom.split .cmts{max-height:none;overflow:visible}
.fpn-zoom .zoom-foot{display:flex;flex-direction:column;gap:8px;position:relative}
.fpn-zoom .zoom-foot.more::before{content:'';position:absolute;left:calc(var(--zp) * -1);right:calc(var(--zp) * -1);top:-9px;height:1px;background:color-mix(in srgb,var(--pc) 24%,var(--border))}
.fpn-zoom .zoom-cmts .field{width:100%;box-sizing:border-box;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;padding:.6rem .75rem;font:inherit;font-size:.95rem;outline:none}
.fpn-zoom .zoom-cmts .field:focus{border-color:var(--accent)}
.fpn-zoom .inrow input.field{background:var(--surface)}
.fpn-zoom .mini{font-family:inherit}
.fpn-meet .meet-count{font-size:.85rem;color:var(--text2);font-variant-numeric:tabular-nums;white-space:nowrap}
.fpn-meet .meet-count b{color:var(--text);font-weight:600}
.fpn-meet .bar{background:color-mix(in srgb,var(--pc) 18%,var(--surface2))}
.fpn-meet .zoom .sub{background:var(--surface)}
.fpn-meet .zoom .cmts{max-height:28vh}
@media (max-width:640px){
  .fpn-zoom .zoom{--zp:18px;width:100%;max-height:92dvh;border:none;border-radius:18px 18px 0 0;padding-bottom:calc(18px + env(safe-area-inset-bottom,0px));animation:none}
  .fpn-zoom .zoom::before{border-radius:18px 18px 0 0}
  .fpn-zoom .zoom-body{font-size:1.15rem}
  .fpn-meet .meet-count{font-size:.8rem}
}
.fpn-zoom .inrow .mini{min-height:40px;padding:.45rem .9rem}
/* 크게 보기·모아 보기: 댓글 줄과 결론 줄을 같은 틀로(2026-12-11 사용자 요청 — 등록·완료 버튼 크기가 달라 두 입력칸 좌우 끝이 어긋났다).
   버튼은 같은 폭·높이, 입력칸도 같은 높이. 버튼 색 규칙은 '지금 누를 수 있으면 채움': 완료는 결론 없이도 되니 늘 채움,
   등록은 댓글을 적었을 때만 채움(비어 있으면 옅게 — 눌리지 않는다). */
.fpn-zoom .inrow{gap:8px}
.fpn-zoom .inrow .field{height:44px;box-sizing:border-box;padding:0 .8rem;font-size:1rem;border-radius:10px}
.fpn-zoom .inrow > button{flex:none;width:72px;height:44px;min-height:0;padding:0;border-radius:10px;font-size:.95rem;font-weight:600;line-height:1}
.fpn-zoom .inrow > button.mini.on:not(:disabled){background:var(--accent);border-color:var(--accent);color:#fff}
.fpn-zoom .inrow > button.mini.on:not(:disabled):hover{background:var(--accent);filter:brightness(1.08)}
/* 손가락으로 누르는 기기: 누르는 곳 최소 40px, 글자 14px 이상 (2026-12-10 사용성 검토) */
@media (pointer:coarse){
  .fpn .mini{min-height:40px;padding:.45rem .85rem;font-size:14px;border-radius:10px}
  .fpn .icon{width:40px;height:40px}
  .fpn .chip{min-height:38px;font-size:14px;padding:.3rem .8rem .3rem .4rem}
  .fpn .chip.all{padding-left:.85rem}
  .fpn .seg button{min-height:38px;font-size:14px;padding:.4rem .9rem}
  .fpn .tools > button{min-height:40px;font-size:14px !important}
  .fpn .scope button{min-height:42px;font-size:15px}
  .fpn form button{min-height:42px;font-size:15px !important}
  .fpn .menu button{min-height:44px;font-size:15px}
  .fpn .meta{font-size:13px}
  .fpm button{min-height:46px}
}
.fpn .pinhead{all:unset;cursor:pointer;display:flex;align-items:center;gap:6px;font-size:.8rem;font-weight:600;color:var(--text2);margin:0 0 8px;min-height:28px}
@media (pointer:coarse){
  .fpn .pinhead{min-height:40px;font-size:13px}
  .tlink{min-height:40px;font-size:14px;padding:.4rem .6rem}
  .cmt-head .tlink{min-height:40px;font-size:13px;margin:-8px -6px -8px auto}   /* 누르는 곳 40px, 줄 높이는 그대로 */
  .fpn-zoom .zoom-head .icon{width:44px;height:44px}
  .inrow .mini{min-height:44px}
  .fpn .cmt-peek{min-height:40px;font-size:14px;box-sizing:border-box}
  .cmt-body{font-size:15px}
}
.fpn .pinhead:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}
.fpn-fab{position:fixed;right:16px;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:60;height:52px;padding:0 20px;border-radius:26px;border:none;background:var(--accent);color:#fff;font:inherit;font-size:15px;font-weight:600;box-shadow:0 8px 24px var(--shadow);cursor:pointer;animation:toastIn .18s ease-out}
.fpn-edit-hint{font-size:.75rem;color:var(--text2)}
@media (pointer:coarse){.fpn-edit-hint{display:none}}
@media (max-width:640px){
  .fpn .grid{grid-template-columns:1fr}
  .fpn{padding-bottom:76px}   /* 떠 있는 '붙이기' 버튼이 마지막 카드의 버튼을 가리지 않게 */
  .fpn .body{font-size:15px}
  .fpn .chev{width:44px;height:44px;margin:-10px -12px -10px 0}
  .fpn .chev svg{width:22px;height:22px}
  .fpn .tools .who{order:3;flex-basis:100% !important}
  .fpn .lf-q{flex:1 1 100%}
  .fpn .lf-q input{font-size:16px;min-height:42px}   /* 16px 미만이면 아이폰이 확대한다 */
  .fpn .lf-p button{min-height:36px;font-size:14px}
  .fpn .lf-d input{font-size:16px;min-height:40px}
  .fpn .trashhead{flex-wrap:wrap}
  .fpn .trashhead .lf{order:2;flex-basis:100%}
  .fpm-back{padding:0;align-items:stretch}
  .fpm{width:100%;border:none;padding:18px 18px calc(18px + env(safe-area-inset-bottom,0px))}
  .fpm .big{font-size:1.2rem}
  .fpm{height:auto}
  .fpm .acts .sp{display:none}
  .fpm .acts .sub:not(.back){flex:1}
  .fpn-undo{bottom:calc(16px + env(safe-area-inset-bottom,0px))}
}
`;

const PinIcon = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 17v5" /><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
  </svg>);
const LockIcon = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>);
const DotsIcon = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>);

function Avatar({ m, size = 20 }) {
  return (<span aria-hidden="true" style={{ width:size, height:size, borderRadius:'50%', background:m?.color || 'var(--text2)', color:'#fff', display:'inline-flex',
    alignItems:'center', justifyContent:'center', fontSize:size*0.5, fontWeight:700, flexShrink:0 }}>{(m?.name || '?').charAt(0)}</span>);
}

// 언급에 쓰는 팀원: names = 본문에서 강조할 이름(전원), pick = @ 로 고를 사람(재직·계정 있는 사람, 나 빼고), myName = 내 이름(나를 언급하면 더 눈에 띄게)
const MentionCtx = React.createContext({ names: [], pick: [], myName: null });

function Linked({ text }) {
  const { names, myName } = useContextN(MentionCtx);
  return splitRich(text, names).map((p, i) => p.t === 'link'
    ? <a key={i} href={p.v} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>{p.v}</a>
    : p.t === 'mention' ? <span key={i} className={`ment${p.name === myName ? ' me' : ''}`}>{p.v}</span>
    : <React.Fragment key={i}>{p.v}</React.Fragment>);
}

// ───────── 언급 고르기(@ 입력, 2026-12-17) ─────────
// 입력칸에서 '@'(앞이 띄어쓰기·줄 시작)를 치면 팀원 목록이 뜬다 → 고르면 '@이름 '으로 바뀐다. 이름을 이어 치면 좁혀진다.
//   ↑↓ 고르기 · Enter/Tab 넣기 · Esc 닫기(입력칸·창은 그대로). 한글 조합 중 Enter 는 글자 확정이라 건드리지 않는다.
//   목록은 입력칸 아래(자리가 없으면 위)에 body 로 띄운다. 개인 보드에선 끈다(남이 못 보는 글이라 알릴 사람이 없다).
// 쓰는 쪽: const m = useMention(value, setValue, ref, enabled) → 입력칸에 {...m.bind}, onKeyDown 맨 앞에서 if (m.key(e)) return; 그리고 {m.popup}
function useMention(value, setValue, ref, enabled = true) {
  const { pick } = useContextN(MentionCtx);
  const [st, setSt0] = useStateN(null);              // { start, q, idx, rect }
  // 키를 빨리 눌러도(↓ 다음 곧바로 Enter) 다시 그리기 전의 값으로 고르지 않게 지금 값을 ref 에도 둔다
  const stRef = useRefN(null), caretRef = useRefN(null);
  const setSt = v => { const n = typeof v === 'function' ? v(stRef.current) : v; stRef.current = n; setSt0(n); };
  const sync = useCallbackN(() => {
    const el = ref.current;
    if (!enabled || !el || document.activeElement !== el) { setSt(null); return; }
    const q = mentionQuery(el.value, el.selectionStart);
    const list = q ? mentionCandidates(pick, q.q) : [];
    if (!list.length) { setSt(null); return; }
    const r = el.getBoundingClientRect();
    setSt(s => ({ ...q, idx: s && s.start === q.start ? Math.min(s.idx, list.length - 1) : 0, rect: { left:r.left, top:r.top, bottom:r.bottom } }));
  }, [enabled, pick, ref]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 고른 뒤 커서를 넣은 이름 뒤로 — 그리기 직후(다음 글자를 치기 전)에
  useLayoutEffectN(() => {
    const el = ref.current, c = caretRef.current;
    if (el && c != null && el.value.length >= c) { caretRef.current = null; if (document.activeElement !== el) el.focus({ preventScroll:true }); try { el.setSelectionRange(c, c); } catch {} }
    sync();
  }, [value, sync]);
  // 떠 있는 동안 입력칸 자리를 매 프레임 재서 따라간다 — 굴리기·창 크기뿐 아니라 폰 자판 짐작(kb-guess)이 창을 CSS 로 올리는 것도 이벤트가 없다
  useEffectN(() => {
    if (!st) return;
    let raf = 0;
    const loop = () => {
      const el = ref.current, cur = stRef.current;
      if (el && cur) { const r = el.getBoundingClientRect(), o = cur.rect;
        if (Math.abs(r.left - o.left) > 0.5 || Math.abs(r.top - o.top) > 0.5 || Math.abs(r.bottom - o.bottom) > 0.5) setSt({ ...cur, rect:{ left:r.left, top:r.top, bottom:r.bottom } }); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [!!st]);   // eslint-disable-line react-hooks/exhaustive-deps
  const list = st ? mentionCandidates(pick, st.q) : [];
  const choose = m => {
    const el = ref.current, cur = stRef.current; if (!el || !cur) return;
    const r = insertMention(el.value, cur.start, el.selectionStart, m.name);
    caretRef.current = r.caret; setSt(null); setValue(r.text);
  };
  const key = e => {
    const cur = stRef.current;
    const ls = cur ? mentionCandidates(pick, cur.q) : [];
    if (!cur || !ls.length || isComposingKey(e)) return false;
    const k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); setSt(s => ({ ...s, idx:(s.idx + (k === 'ArrowDown' ? 1 : ls.length - 1)) % ls.length })); return true; }
    if (k === 'Enter' || k === 'Tab') { e.preventDefault(); choose(ls[cur.idx] || ls[0]); return true; }
    if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); setSt(null); return true; }
    return false;
  };
  const bind = { onClick: sync, onKeyUp: e => { if (/^(Arrow(Left|Right)|Home|End)$/.test(e.key)) sync(); }, onBlur: () => setTimeout(() => { if (document.activeElement !== ref.current) setSt(null); }, 250) };
  let popup = null;
  if (st && list.length) {
    const H = Math.min(220, list.length * 44 + 12), vh = window.visualViewport?.height || innerHeight;
    const down = st.rect.bottom + 4 + H <= vh || st.rect.top < H + 8;
    const style = { left:Math.max(8, Math.min(st.rect.left, innerWidth - 268)), ...(down ? { top:st.rect.bottom + 4 } : { top:Math.max(8, st.rect.top - 4 - H) }) };
    popup = ReactDOM.createPortal(
      <div className="fpn-ment" role="listbox" aria-label="언급할 팀원" style={style}>
        {list.map((m, i) => (
          <button key={m.user_id || m.id} type="button" role="option" aria-selected={i === st.idx}
            onMouseDown={e => e.preventDefault()} onClick={() => choose(m)}>
            <Avatar m={m} size={22} />{m.name}</button>))}
      </div>, document.body);
  }
  return { key, bind, popup, open: !!popup };
}

// 글 길이에 맞춰 늘어나는 입력칸
function useAutoGrow(value, max = 320) {
  const ref = useRefN(null);
  useEffectN(() => { const el = ref.current; if (!el) return; el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight + 2, max) + 'px'; el.style.overflowY = el.scrollHeight > max ? 'auto' : 'hidden'; }, [value]);
  return ref;
}

// 크게 보기·모아 보기의 가운데(본문·댓글) 칸이 위·아래로 더 굴릴 게 있는지 — 가장자리를 흐리게 하고 입력 줄 위에 선을 긋는 데 쓴다
function useScrollEdges(ref, deps) {
  const [edge, setEdge] = useStateN({ up:false, down:false });
  useLayoutEffectN(() => {
    const el = ref.current; if (!el) return;
    const f = () => { const up = el.scrollTop > 1, down = el.scrollTop + el.clientHeight < el.scrollHeight - 1; setEdge(e => (e.up === up && e.down === down ? e : { up, down })); };
    f(); el.addEventListener('scroll', f, { passive:true });
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(f) : null;
    if (ro) { ro.observe(el); for (const c of el.children) ro.observe(c); }
    return () => { el.removeEventListener('scroll', f); ro?.disconnect(); };
  }, deps);   // eslint-disable-line react-hooks/exhaustive-deps
  return edge;
}

// ───────── 붙이기 칸 ─────────
// 붙이는 곳은 지금 보는 보드(공유/개인). 쓰던 글도 보드마다 따로 남는다.
function Composer({ onSubmit, priv }) {
  const KEY = priv ? DRAFT_PRIV_KEY : DRAFT_KEY;
  const [text, setText] = useStateN(() => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } });
  const [busy, setBusy] = useStateN(false);
  const ref = useAutoGrow(text, 240);
  const ment = useMention(text, setText, ref, !priv);
  // 적다가 앱을 닫거나 저장이 실패해도 글은 남는다
  useEffectN(() => { try { text ? localStorage.setItem(KEY, text) : localStorage.removeItem(KEY); } catch {} }, [text]);
  const body = cleanBody(text), over = text.length > MAX_BODY;
  const submit = async () => {
    if (!body || over || busy) return;
    setBusy(true);
    const ok = await onSubmit(body, priv);
    setBusy(false);
    if (ok) { setText(''); ref.current?.focus(); }
  };
  return (
    <form onSubmit={e => { e.preventDefault(); submit(); }} className="cmp"
      style={{ display:'flex', gap:8, alignItems:'flex-end', background:'var(--surface)', border:'1px solid var(--border)', borderRadius:14, padding:10 }}>
      <div style={{ flex:1, minWidth:0 }}>
        <textarea ref={ref} className="field" rows={1} value={text} aria-label="포스트잇 내용"
          placeholder={priv ? '나만 보는 메모 적어두기' : '생각난 거 한 줄 적어두기 · @이름 언급'} enterKeyHint={coarse() ? 'enter' : 'send'}
          style={{ border:'none', background:'transparent', padding:'.45rem .4rem' }}
          onChange={e => setText(e.target.value)} {...ment.bind}
          onKeyDown={e => {
            if (ment.key(e)) return;
            if (e.key !== 'Enter' || isComposingKey(e)) return;
            // PC: Enter 붙이기 · Shift+Enter 줄바꿈 / 폰: Enter 줄바꿈 · 버튼으로 붙이기
            if ((e.metaKey || e.ctrlKey) || (!e.shiftKey && !coarse())) { e.preventDefault(); submit(); }
          }} />
        {text.length > MAX_BODY - 200 && <div style={{ fontSize:'.75rem', color: over ? 'var(--red)' : 'var(--text2)', padding:'0 .4rem' }}>
          {over ? `${(text.length - MAX_BODY).toLocaleString()}자 줄여 주세요 (최대 ${MAX_BODY.toLocaleString()}자)` : `${text.length.toLocaleString()} / ${MAX_BODY.toLocaleString()}자`}</div>}
        {ment.popup}
      </div>
      <button type="submit" disabled={!body || over || busy}
        style={{ padding:'.55rem 1rem', borderRadius:10, border:'none', background:'var(--accent)', color:'#fff', fontWeight:600, fontSize:'.9rem',
          cursor: !body || over || busy ? 'default' : 'pointer', opacity: !body || over ? 0.45 : 1, whiteSpace:'nowrap' }}>{busy ? '붙이는 중…' : '붙이기'}</button>
    </form>
  );
}

// ───────── 댓글 ─────────
// 한 줄 의견. 고치기 없이 지우기만(적은 사람). 입력칸 오른쪽에 [등록] — 결론 입력과 같은 모양.
// part: 'list'(목록만) | 'form'(입력 줄만) | 없음(둘 다). 크게 보기는 목록을 본문과 같이 굴리고 입력 줄은 창 아래에 붙여 둔다.
function Comments({ list, memberOf, userId, now, onAdd, onRemove, readOnly, autoFocus, big, part, mention = true }) {
  const [text, setText] = useStateN('');
  const [busy, setBusy] = useStateN(false);
  const inRef = useRefN(null);
  const ment = useMention(text, setText, inRef, mention && !readOnly);
  const body = text.trim();
  const submit = async () => {
    if (!body || busy) return;
    setBusy(true); const ok = await onAdd(body); setBusy(false);
    if (ok) setText('');
  };
  const form = !readOnly && part !== 'list' && (
    <form className="inrow" onSubmit={e => { e.preventDefault(); submit(); }}>
      <input ref={inRef} className="field" value={text} maxLength={MAX_COMMENT} placeholder={mention ? '댓글 달기 · @이름 언급' : '댓글 달기'} aria-label="댓글" autoFocus={autoFocus && !coarse()} enterKeyHint="send"
        onChange={e => setText(e.target.value)} {...ment.bind} onKeyDown={e => { if (ment.key(e)) return; if (e.key === 'Enter' && isComposingKey(e)) e.preventDefault(); }} />
      <button type="submit" className="mini on" disabled={!body || busy}>등록</button>
      {ment.popup}
    </form>);
  if (part === 'form') return form || null;
  return (
    <div className="cmts" style={big ? { fontSize:'1rem' } : null}>
      {list.map(c => { const m = memberOf(c.created_by); return (
        <div key={c.id} className="cmt">
          <Avatar m={m} size={big ? 22 : 18} />
          <div style={{ flex:1, minWidth:0 }}>
            <div className="cmt-head"><span className="nm">{m?.name || '알 수 없음'}</span><span>{noteAge(c.created_at, now).label}</span>
              {!readOnly && c.created_by === userId && <button type="button" className="tlink" onClick={() => onRemove(c)} aria-label="내 댓글 삭제">삭제</button>}</div>
            <div className="cmt-body"><Linked text={c.body} /></div>
          </div>
        </div>); })}
      {form}
    </div>
  );
}

// 결론 한 줄 + [완료] (입력칸 오른쪽). 카드·모아 보기 공용.
function ResolveRow({ value, onChange, onDone, busy, inputRef, autoFocus, big, onEsc }) {
  return (
    <form className={`inrow${big ? ' big' : ''}`} onSubmit={e => { e.preventDefault(); onDone(); }}>
      <input ref={inputRef} className="field" value={value} maxLength={MAX_RESOLUTION} placeholder="결론 (선택)" aria-label="결론 (선택)"
        autoFocus={autoFocus && !coarse()} enterKeyHint="done"
        onChange={e => onChange(e.target.value)}
        onKeyDown={e => { if (e.key === 'Escape' && onEsc) onEsc(); if (e.key === 'Enter' && isComposingKey(e)) e.preventDefault(); }} />
      <button type="submit" className={big ? 'btn-primary' : 'mini on'} disabled={busy}>완료</button>
    </form>
  );
}

// 정리된 것·휴지통의 본문: 4줄까지만, 넘치면 [더 보기]로 펼치기(2026-12-11 — 30줄 메모 하나가 목록을 폰 화면 몇 장씩 차지했다).
//   넘치는지는 그려 본 뒤 재고(글자 수로 짐작하면 폭·줄바꿈에 따라 틀린다), 폭이 바뀌면 다시 잰다.
//   찾기 중(full)엔 다 펼친다 — 찾은 말이 4줄 밖에 있으면 왜 걸렸는지 보이지 않는다.
function ClampBody({ text, style, full }) {
  const [opened, setOpen] = useStateN(false);
  const open = opened || !!full;
  const [over, setOver] = useStateN(false);
  const ref = useRefN(null);
  useLayoutEffectN(() => {
    const el = ref.current; if (!el || open) return;
    const f = () => setOver(el.scrollHeight > el.clientHeight + 1);
    f();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(f) : null; ro?.observe(el);
    return () => ro?.disconnect();
  }, [text, open]);
  return (<>
    <div ref={ref} className={`body${open ? '' : ' clamp'}`} style={style}><Linked text={text} /></div>
    {!full && (over || open) && <button type="button" className="tlink more-t" aria-expanded={open} onClick={() => setOpen(o => !o)}>{open ? '접기' : '더 보기'}</button>}
  </>);
}

// 정리된 것의 댓글: 'N개' 눌러 펼치기(읽기만)
function ClosedComments(props) {
  const [open, setOpen] = useStateN(false);
  return open ? <Comments {...props} readOnly /> : <button type="button" className="tlink" style={{ alignSelf:'flex-start' }} onClick={() => setOpen(true)}>댓글 {props.list.length}개</button>;
}

// ───────── 찾기 막대(정리된 것·휴지통 공용) ─────────
// 찾을 말(본문·결론·댓글·적은 사람) + 기간(전체·이번 주·이번 달·지난달·직접). 기간 기준은 화면마다(닫은 날·지운 날).
const NO_FILTER = { q:'', period:'all', from:'', to:'' };
function ListFilter({ value, onChange, dateLabel, found, capped }) {
  const v = value, set = o => onChange({ ...v, ...o });
  const active = filterActive(v);
  return (
    <div className="lf">
      <div className="lf-q">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <input type="search" value={v.q} placeholder="찾기 · 내용·결론·댓글·이름" aria-label="찾기" enterKeyHint="search"
          onChange={e => set({ q:e.target.value })} onKeyDown={e => { if (e.key === 'Escape' && v.q) { e.stopPropagation(); set({ q:'' }); } }} />
        {v.q && <button type="button" className="lf-x" aria-label="찾을 말 지우기" onClick={() => set({ q:'' })}>×</button>}
      </div>
      <div className="lf-p" role="group" aria-label={`기간(${dateLabel})`}>
        {PERIODS.map(p => <button key={p.k} type="button" aria-pressed={v.period === p.k} onClick={() => set({ period:p.k })}>{p.label}</button>)}
      </div>
      {v.period === 'custom' && (
        <div className="lf-d">
          <input type="date" value={v.from} aria-label="시작일" onChange={e => set({ from:e.target.value })} />
          <span aria-hidden="true">~</span>
          <input type="date" value={v.to} aria-label="끝일" onChange={e => set({ to:e.target.value })} />
        </div>
      )}
      {active && (
        <div className="lf-r" role="status">
          <span><b>{found}</b>개{capped ? ` · 최근 ${capped}개 안에서` : ''} · {dateLabel} 기준</span>
          <button type="button" className="tlink" onClick={() => onChange(NO_FILTER)}>조건 지우기</button>
        </div>
      )}
    </div>
  );
}

// 넓은 화면(PC·태블릿 가로)인지 — 카드 모양을 바꾼다
const WIDE_Q = '(min-width: 720px)';
function useWide() {
  const [w, setW] = useStateN(() => matchMedia(WIDE_Q).matches);
  useEffectN(() => { const m = matchMedia(WIDE_Q); const f = () => setW(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return w;
}

// ───────── 메모 한 장 ─────────
// 내 포스트잇 메뉴의 공개 범위 항목(카드·크게 보기 공용)
function VisItem({ note, comments, onVisibility, done }) {
  if (isPrivate(note)) return <button type="button" role="menuitem" onClick={() => { done(); onVisibility(note, 'team'); }}>공유하기</button>;
  const ok = canMakePrivate(note, comments);
  return <button type="button" role="menuitem" disabled={!ok} onClick={() => { if (!ok) return; done(); onVisibility(note, 'private'); }}>
    개인으로 바꾸기{!ok && <span className="why">다른 사람 댓글이 있어 바꿀 수 없어요</span>}</button>;
}

function NoteCard({ note, member, mine, isNew, now, comments, newComment, memberOf, userId, onClose, onEdit, onPin, onDelete, onComment, onUncomment, onZoom, onVisibility }) {
  const [menu, setMenu] = useStateN(false);
  const [mode, setMode] = useStateN(null);          // null | 'edit' | 'close'
  const [draft, setDraft] = useStateN('');
  const [more, setMore] = useStateN(false);
  const [busy, setBusy] = useStateN(false);
  const [showCmt, setShowCmt] = useStateN(false);
  const menuRef = useRefN(null);
  const editRef = useAutoGrow(mode === 'edit' ? draft : '', 360);
  const editMent = useMention(draft, setDraft, editRef, mode === 'edit' && !isPrivate(note));
  useEffectN(() => {
    if (!menu) return;
    const off = e => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false); };
    const esc = e => { if (e.key === 'Escape') setMenu(false); };
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
  }, [menu]);
  const age = noteAge(note.created_at, now);
  // 폰: 한 줄만(2026-12-10 사용자 요청). PC(넓은 화면): 정사각 종이에 여러 줄(넘치면 펼치기) — 같은 날 사용자 검토.
  const wide = useWide();
  const firstLine = note.body.split('\n')[0];
  const multi = note.body.includes('\n');
  const lineRef = useRefN(null);
  const [cut, setCut] = useStateN(false);
  useLayoutEffectN(() => {
    const el = lineRef.current; if (!el || more) return;
    const m = () => setCut(wide ? el.scrollHeight > el.clientHeight + 1 : el.scrollWidth > el.clientWidth + 1);
    m(); const ro = new ResizeObserver(m); ro.observe(el); return () => ro.disconnect();
  }, [note.body, more, mode, wide]);
  const canMore = wide ? false : (multi || cut);       // PC 는 펼치기 대신 크게 보기
  const zoom = wide && onZoom;
  // 댓글·완료는 폰에서도 크게 보기 창으로(2026-12-11 사용자 요청 — 알림을 눌러 뜨는 창과 같은 곳). 폰에서 본문을 누르면 접기/펼치기는 그대로.
  const pop = onZoom ? f => onZoom(note, f) : null;
  // PC: 카드 빈 곳·본문을 누르면 크게 보기(버튼·링크·입력칸은 제외, 글자를 드래그해 고르는 중이면 열지 않음)
  const cardClick = e => { if (!zoom || mode) return; if (e.target.closest('button, a, input, textarea, [role=menu]')) return; if (String(window.getSelection?.() || '')) return; onZoom(note); };
  const toggle = e => { if (e.target.closest('a')) return; if (canMore) setMore(m => !m); };
  const run = async fn => { setBusy(true); const ok = await fn(); setBusy(false); if (ok) setMode(null); };
  const saveEdit = () => { const b = cleanBody(draft); if (!b || b.length > MAX_BODY) return; if (b === note.body) { setMode(null); return; } run(() => onEdit(note, b)); };
  const last = comments[comments.length - 1];
  const priv = isPrivate(note);

  return (
    <article onClick={cardClick} className={`card${priv ? ' priv' : ''}${isNew ? ' new' : ''}${more || mode || showCmt ? ' open' : ''}${menu ? ' menu-on' : ''}${zoom ? ' zoomable' : ''}${wide && cut ? ' cut' : ''}`} style={member?.color ? { '--pc':member.color } : null} aria-label={priv ? '개인 포스트잇(나만 보기)' : `${member?.name || '알 수 없음'}의 포스트잇`}>
      {mode === 'edit' ? (
        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
          <textarea ref={editRef} className="field" value={draft} autoFocus aria-label="포스트잇 수정"
            onChange={e => setDraft(e.target.value)} {...editMent.bind}
            onKeyDown={e => { if (editMent.key(e)) return; if (e.key === 'Escape') setMode(null); if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !isComposingKey(e)) { e.preventDefault(); saveEdit(); } }} />
          <div style={{ display:'flex', gap:6, justifyContent:'flex-end', alignItems:'center' }}>
            <span className="fpn-edit-hint" style={{ marginRight:'auto' }}>⌘/Ctrl + Enter 저장 · Esc 취소</span>
            <button type="button" className="mini" onClick={() => setMode(null)}>취소</button>
            <button type="button" className="mini on" disabled={busy || !cleanBody(draft) || draft.length > MAX_BODY} onClick={saveEdit}>저장</button>
          </div>
          {editMent.popup}
        </div>
      ) : (
        <div className={`line${more ? ' open' : ''}`}>
          {more
            ? <div className="body" onClick={toggle}><Linked text={note.body} /></div>
            : <div ref={lineRef} className={`body ${wide ? 'sq' : 'one'}`} onClick={toggle} style={canMore ? { cursor:'pointer' } : null}><Linked text={wide ? note.body : firstLine} /></div>}
          {canMore && <button type="button" className="chev" aria-expanded={more} aria-label={more ? '접기' : '펼치기'} onClick={() => setMore(m => !m)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
              style={{ transform: more ? 'rotate(180deg)' : 'none', transition:'transform .15s' }}><path d="M6 9l6 6 6-6" /></svg></button>}
        </div>
      )}

      {/* 댓글 미리보기(마지막 한 줄): PC 는 늘, 폰은 펼쳤을 때만(접힌 카드는 본문 한 줄 + 아래 줄만). [댓글] 누르면 전체 + 입력 */}
      {showCmt ? (
        <Comments list={comments} memberOf={memberOf} userId={userId} now={now} autoFocus mention={!priv}
          onAdd={b => onComment(note, b)} onRemove={onUncomment} />
      ) : (wide || more) && last && (
        <button type="button" className="cmt-peek" onClick={() => pop ? pop('comment') : setShowCmt(true)} aria-label={`댓글 ${comments.length}개 보기`}>
          <span className="nm">{memberOf(last.created_by)?.name || '알 수 없음'}</span>
          <span className="txt">{last.body}</span>
          {comments.length > 1 && <span className="more">+{comments.length - 1}</span>}
        </button>
      )}

      {mode === 'close' && (
        <div className="panel">
          <ResolveRow value={draft} onChange={setDraft} busy={busy} autoFocus onEsc={() => setMode(null)} onDone={() => run(() => onClose(note, 'done', draft))} />
          <div style={{ display:'flex', justifyContent:'flex-end' }}>
            <button type="button" className="tlink" onClick={() => setMode(null)}>취소</button>
          </div>
        </div>
      )}

      <div className="foot">
        <div className="meta">
          {/* 나만 보기는 늘 내 것 — 이름 대신 자물쇠로 '남에게 안 보임'을 알린다 */}
          {priv ? <span className="lock"><LockIcon />개인</span> : <><Avatar m={member} /><span className="nm">{member?.name || '알 수 없음'}</span></>}
          <span aria-hidden="true">·</span>
          {/* 오래 붙어 있으면 날짜 대신 'N일째'(한 줄 유지, 날짜는 title) */}
          <time dateTime={note.created_at} title={new Date(note.created_at).toLocaleString('ko-KR', { timeZone:'Asia/Seoul' })}
            className={age.stale && !note.pinned ? 'stale' : undefined}>{age.stale && !note.pinned ? `${age.days}일째` : age.label}</time>
          {isNew ? <span className="newdot">· 새 글</span> : newComment && <span className="newdot">· 새 댓글</span>}
        </div>
        {mode !== 'edit' && (
          <div className="acts">
            <button type="button" className={`mini${showCmt ? ' on' : ''}`} aria-expanded={pop ? undefined : showCmt} onClick={() => pop ? pop('comment') : setShowCmt(v => !v)}>
              댓글{comments.length ? <span style={{ fontVariantNumeric:'tabular-nums', marginLeft:4 }}>{comments.length}</span> : null}</button>
            {!note.pinned && mode !== 'close' && <button type="button" className="mini" onClick={() => pop ? pop('resolve') : (setDraft(''), setMode('close'))}>완료</button>}
            {(
              <div ref={menuRef} style={{ position:'relative' }}>
                <button type="button" className="icon" aria-label="더 보기" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(o => !o)}><DotsIcon /></button>
                {menu && (
                  <div className="menu" role="menu">
                    {mine && <button type="button" role="menuitem" onClick={() => { setMenu(false); setDraft(note.body); setMode('edit'); }}>수정</button>}
                    {mine && <button type="button" role="menuitem" onClick={() => { setMenu(false); onPin(note, !note.pinned); }}>{note.pinned ? '고정 해제' : '고정'}</button>}
                    {mine && <VisItem note={note} comments={comments} onVisibility={onVisibility} done={() => setMenu(false)} />}
                    <button type="button" role="menuitem" className="danger" onClick={() => { setMenu(false); onDelete(note); }}>삭제</button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

// ───────── 크게 보기 (PC) ─────────
// 카드를 누르면 가운데에 크게 띄워 읽고·댓글·완료·수정을 한 곳에서. 폰은 카드에서 바로(한 줄 카드 + 펼치기).
// 한 장만 본다(옆 포스트잇으로 넘기기 없음 — 12-10 사용자 요청). Esc·X·바깥 누르기로 닫기(쓰던 글이 있으면 바깥 누르기로는 안 닫힘).
function NoteModal({ note, member, mine, comments, memberOf, userId, now, focus, onExit,
  onClose, onEdit, onPin, onDelete, onComment, onUncomment, onVisibility }) {
  const [res, setRes] = useStateN('');
  const [edit, setEdit] = useStateN(null);          // null | 고치는 중인 본문
  const [busy, setBusy] = useStateN(false);
  const [menu, setMenu] = useStateN(false);
  const dirty = useRefN(false);
  const resRef = useRefN(null), boxRef = useRefN(null), scrollRef = useRefN(null);
  const editRef = useAutoGrow(edit ?? '', 420);
  const editMent = useMention(edit ?? '', setEdit, editRef, edit !== null && !isPrivate(note));
  const toBottom = useRefN(false);   // 내가 댓글을 달면 목록 끝(새 댓글)으로 굴린다
  dirty.current = !!(res.trim() || edit !== null);
  // 다른 포스트잇으로 넘어가면 입력을 비운다
  useEffectN(() => { setRes(''); setEdit(null); setMenu(false); }, [note?.id]);
  useEffectN(() => {
    const prev = document.activeElement;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; prev?.focus?.(); };
  }, []);
  useEffectN(() => {
    if (focus === 'resolve') resRef.current?.focus({ preventScroll:true });
    else if (focus === 'comment') boxRef.current?.querySelector('input[aria-label="댓글"]')?.focus({ preventScroll:true });
    else boxRef.current?.focus({ preventScroll:true });
  }, [note?.id, focus]);
  useEffectN(() => {
    const k = e => {
      // 언급 고르는 창이 떠 있으면 Esc 는 그 창만 닫는다(입력칸의 onKeyDown 이 처리)
      if (e.key === 'Escape' && document.querySelector('.fpn-ment')) return;
      if (e.key === 'Escape') { e.stopPropagation(); if (menu) setMenu(false); else if (edit !== null) setEdit(null); else onExit(); }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [menu, edit, onExit]);

  useEffectN(() => { if (toBottom.current) { toBottom.current = false; scrollRef.current?.scrollTo({ top:scrollRef.current.scrollHeight, behavior:'smooth' }); } }, [comments.length]);
  const edge = useScrollEdges(scrollRef, [note?.id, edit !== null, comments.length, note?.status, note?.deleted_at]);

  if (!note) return null;
  const age = noteAge(note.created_at, now);
  const priv = isPrivate(note);
  const gone = note.deleted_at ? `${memberOf(note.deleted_by)?.name || '다른 사람'}님이 지웠어요.`
    : note.status !== 'open' ? (note.closed_by && note.closed_by !== userId ? `${memberOf(note.closed_by)?.name || '다른 사람'}님이 완료했어요.` : '완료됐어요.') : null;
  const run = async fn => { setBusy(true); const ok = await fn(); setBusy(false); return ok; };
  const done = async () => { if (await run(() => onClose(note, 'done', res))) onExit(); };
  const saveEdit = async () => { const b = cleanBody(edit || ''); if (!b || b.length > MAX_BODY) return; if (b === note.body) { setEdit(null); return; } if (await run(() => onEdit(note, b))) setEdit(null); };

  return (
    <div className="fpm-back fpn-zoom" onMouseDown={e => { if (e.target === e.currentTarget && !dirty.current) onExit(); }}>
      <div ref={boxRef} tabIndex={-1} className={`fpm zoom split${priv ? ' priv' : ''}`} role="dialog" aria-modal="true" aria-label={priv ? '개인 포스트잇(나만 보기)' : `${member?.name || '알 수 없음'}의 포스트잇`}
        style={member?.color ? { '--pc':member.color } : null}>
        <div className="zoom-head">
          {priv ? <span className="lock"><LockIcon size={15} />개인</span> : <><Avatar m={member} size={26} /><span className="nm">{member?.name || '알 수 없음'}</span></>}
          <time dateTime={note.created_at} title={new Date(note.created_at).toLocaleString('ko-KR', { timeZone:'Asia/Seoul' })}>· {age.label}</time>
          {age.stale && !note.pinned && <span className="stale">· {age.days}일째</span>}
          {note.pinned && <span className="pill">고정</span>}
          <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:2 }}>
            {!gone && (
              <div style={{ position:'relative' }}>
                <button type="button" className="icon" aria-label="더 보기" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(o => !o)}><DotsIcon /></button>
                {menu && (
                  <div className="menu" role="menu">
                    {mine && <button type="button" role="menuitem" onClick={() => { setMenu(false); setEdit(note.body); }}>수정</button>}
                    {mine && <button type="button" role="menuitem" onClick={() => { setMenu(false); onPin(note, !note.pinned); }}>{note.pinned ? '고정 해제' : '고정'}</button>}
                    {mine && <VisItem note={note} comments={comments} onVisibility={onVisibility} done={() => setMenu(false)} />}
                    <button type="button" role="menuitem" className="danger" onClick={async () => { setMenu(false); if (await onDelete(note)) onExit(); }}>삭제</button>
                  </div>
                )}
              </div>
            )}
            <button type="button" className="fpm-x" style={{ marginLeft:0 }} onClick={onExit} aria-label="닫기" title="닫기 (Esc)">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
          </div>
        </div>

        {/* 가운데 칸만 굴린다(2026-12-11 사용자 제보: 본문이 아주 길면 댓글·결론 입력 줄이 본문 위에 겹쳐 떴다 —
            세로 flex 안의 본문 상자가 창 높이에 맞춰 줄어들고 글자는 그 밖으로 넘쳐 그려졌다).
            머리줄(이름·⋯·X)은 위에, 댓글·결론 입력 줄(또는 수정의 저장·취소)은 아래에 붙여 두고, 본문·댓글 목록만 그 사이에서 굴린다. */}
        <div ref={scrollRef} className={`zoom-scroll${edge.up ? ' up' : ''}${edge.down ? ' down' : ''}`}>
          {edit !== null ? (
            <textarea ref={editRef} className="field zoom-edit" value={edit} autoFocus aria-label="포스트잇 수정" onChange={e => setEdit(e.target.value)} {...editMent.bind}
              onKeyDown={e => { if (editMent.key(e)) return; if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !isComposingKey(e)) { e.preventDefault(); saveEdit(); } }} />
          ) : <div className="zoom-body"><Linked text={note.body} /></div>}
          {editMent.popup}

          {gone && <div className="zoom-gone">{gone}{note.resolution ? <> 결론: {note.resolution}</> : null}</div>}

          {comments.length > 0 && (
            <div className="zoom-cmts">
              <div className="zoom-sec">댓글 {comments.length}</div>
              <Comments part="list" list={comments} memberOf={memberOf} userId={userId} now={now} readOnly={!!gone} onRemove={onUncomment} />
            </div>
          )}
        </div>

        {edit !== null ? (
          <div className={`zoom-foot${edge.down ? ' more' : ''}`}>
            <div style={{ display:'flex', gap:6, justifyContent:'flex-end', alignItems:'center' }}>
              <span className="fpn-edit-hint" style={{ marginRight:'auto' }}>⌘/Ctrl + Enter 저장 · Esc 취소</span>
              <button type="button" className="mini" onClick={() => setEdit(null)}>취소</button>
              <button type="button" className="mini on" disabled={busy || !cleanBody(edit) || edit.length > MAX_BODY} onClick={saveEdit}>저장</button>
            </div>
          </div>
        ) : !gone && (
          <div className={`zoom-foot${edge.down ? ' more' : ''}`}>
            <Comments part="form" list={comments} memberOf={memberOf} userId={userId} now={now} mention={!priv}
              onAdd={async b => { toBottom.current = true; const ok = await onComment(note, b); if (!ok) toBottom.current = false; return ok; }} />
            {!note.pinned && <ResolveRow big inputRef={resRef} value={res} onChange={setRes} busy={busy} onDone={done} />}
          </div>
        )}
      </div>
    </div>
  );
}

// ───────── 모아 보기 (회의) ─────────
function MeetingMode({ notes, commentsOf, memberOf, me, now, onClose, onExit, meetingId }) {
  const byId = useMemoN(() => new Map(notes.map(n => [n.id, n])), [notes]);
  const startedAt = useRefN(new Date().toISOString());
  const [queue, setQueue] = useStateN(() => meetingQueue(notes));
  const [i, setI] = useStateN(0);
  const [res, setRes] = useStateN('');
  const [busy, setBusy] = useStateN(false);
  const [tally, setTally] = useStateN({ done:0, dropped:0, later:[] });
  const boxRef = useRefN(null), inputRef = useRefN(null), scrollRef = useRefN(null);

  // 보는 중에 새로 붙은 메모는 뒤에 이어 붙인다
  useEffectN(() => {
    const fresh = meetingQueue(notes).filter(id => !queue.includes(id) && (byId.get(id)?.created_at || '') >= startedAt.current);
    if (fresh.length) setQueue(q => [...q, ...fresh]);
  }, [notes]);
  useEffectN(() => {
    const prev = document.activeElement;
    const k = e => { if (e.key === 'Escape') { e.stopPropagation(); onExit(); } };
    window.addEventListener('keydown', k, true);
    document.body.style.overflow = 'hidden';
    // 폰 자판에 시트가 가려지지 않게 맞추는 것은 keyboard.mjs 가 모든 창에 공통으로 한다
    return () => { window.removeEventListener('keydown', k, true); document.body.style.overflow = ''; prev?.focus?.(); };
  }, []);
  // 결론 칸은 PC 만 자동 포커스 — 폰에서 매 장마다 자판이 올라오면 내용·버튼이 가려진다
  useEffectN(() => { setRes(''); if (scrollRef.current) scrollRef.current.scrollTop = 0; if (!coarse()) inputRef.current?.focus({ preventScroll:true }); }, [i]);

  const id = queue[i], note = id ? byId.get(id) : null, finished = i >= queue.length;
  const goneBy = note && (note.deleted_at || note.status !== 'open') ? note : null;   // 다른 사람이 먼저 정리했거나 적은 사람이 지움
  const edge = useScrollEdges(scrollRef, [i, finished, !!goneBy, note ? commentsOf(note.id).length : 0, queue.length]);
  const act = async (status) => {
    if (busy || !note) return;
    setBusy(true);
    const ok = await onClose(note, status, res, { quiet:true, meetingId: await meetingId?.() });
    setBusy(false);
    if (!ok) return;
    setTally(t => ({ ...t, [status]: t[status] + 1 }));
    setI(x => x + 1);
  };
  // [다음 ›]: 아무것도 바꾸지 않고 넘기기만 한다(포스트잇은 그대로 붙어 있음). 끝 화면에서 '넘긴 것'으로 다시 볼 수 있게 적어 둔다.
  const later = () => { setTally(t => t.later.includes(id) ? t : ({ ...t, later:[...t.later, id] })); setI(x => x + 1); };
  const skipped = tally.later.filter(x => byId.get(x)?.status === 'open' && !byId.get(x)?.deleted_at);
  const pct = queue.length ? Math.round(Math.min(i, queue.length) / queue.length * 100) : 100;
  const author = note ? memberOf(note.created_by) : null;
  const age = note ? noteAge(note.created_at, now) : null;
  const btnBase = { padding:'.7rem 1.1rem', borderRadius:10, fontSize:'.95rem', cursor:'pointer', whiteSpace:'nowrap' };

  return (
    <div className="fpm-back fpn-zoom fpn-meet">
      {/* 크게 보기와 같은 종이: 지금 장을 적은 사람 색으로 물들고 위에 띠. 끝 화면은 무채색 */}
      <div ref={boxRef} className="fpm zoom split" role="dialog" aria-modal="true" aria-label="모아 보기"
        style={!finished && author?.color ? { '--pc':author.color } : null}>
        <div className="zoom-head">
          {!finished && note ? (<>
            <Avatar m={author} size={26} />
            <span className="nm">{author?.name || '알 수 없음'}</span>
            <time dateTime={note.created_at}>· {age.label}</time>
            {age.stale && <span className="stale">· {age.days}일째</span>}
          </>) : <span className="nm" style={{ fontSize:'1rem' }}>모아 보기</span>}
          <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:6 }}>
            {!finished && <span className="meet-count">모아 보기 <b>{i + 1}</b> / {queue.length}</span>}
            <button type="button" className="fpm-x" style={{ marginLeft:0 }} onClick={onExit} aria-label="모아 보기 닫기" title="닫기 (Esc)">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
          </div>
        </div>
        <div className="bar" aria-hidden="true"><i style={{ width:`${pct}%` }} /></div>

        {finished ? (<>
          <div ref={scrollRef} className={`zoom-scroll${edge.up ? ' up' : ''}${edge.down ? ' down' : ''}`} style={{ gap:14, paddingTop:8 }}>
            <div style={{ fontSize:'1.25rem', fontWeight:700 }}>{queue.length ? '다 봤어요' : '모아 볼 포스트잇이 없어요'}</div>
            {queue.length > 0 && <div style={{ color:'var(--text2)', fontVariantNumeric:'tabular-nums' }}>
              완료 {tally.done} · 넘긴 것 {skipped.length}</div>}
            {skipped.length > 0 && (
              <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                <div style={{ fontSize:'.8rem', color:'var(--text2)', fontWeight:600 }}>넘긴 것 · 그대로 붙어 있어요</div>
                {skipped.map(lid => { const n = byId.get(lid); return n && (
                  <div key={lid} style={{ fontSize:'.9rem', padding:'8px 10px', borderRadius:8, background:'var(--surface2)', overflowWrap:'anywhere', wordBreak:'keep-all' }}>{n.body.split('\n')[0]}</div>); })}
              </div>
            )}
          </div>
          <div className={`zoom-foot${edge.down ? ' more' : ''}`}>
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              {skipped.length > 0 && <button type="button" style={{ ...btnBase, border:'1px solid var(--border)', background:'transparent', color:'var(--text)' }}
                onClick={() => { setQueue(skipped); setTally({ done:0, dropped:0, later:[] }); setI(0); }}>넘긴 것 다시 보기</button>}
              <button type="button" autoFocus style={{ ...btnBase, border:'none', background:'var(--accent)', color:'#fff', fontWeight:600 }} onClick={onExit}>닫기</button>
            </div>
          </div>
        </>) : !note ? (
          // 보는 중에 적은 사람이 나만 보기로 바꾸면 이 장은 더는 내려오지 않는다
          <>
            <div className="zoom-gone">적은 사람이 개인 메모로 바꿔 더는 볼 수 없어요.</div>
            <div className="acts"><div className="sp" /><button type="button" className="btn-primary" onClick={() => setI(x => x + 1)}>다음 ›</button></div>
          </>
        ) : (
          <>
            {/* 크게 보기와 같이 본문·댓글만 굴리고 결론·다음 줄은 아래에 붙여 둔다(긴 본문에 입력 줄이 겹치던 문제, 2026-12-11) */}
            <div ref={scrollRef} className={`zoom-scroll${edge.up ? ' up' : ''}${edge.down ? ' down' : ''}`}>
              <div className="zoom-body"><Linked text={note.body} /></div>
              {commentsOf(note.id).length > 0 && (
                <div className="zoom-cmts">
                  <div className="zoom-sec">댓글 {commentsOf(note.id).length}</div>
                  <Comments list={commentsOf(note.id)} memberOf={memberOf} userId={me} now={now} readOnly />
                </div>
              )}
              {goneBy && (
                <div className="zoom-gone">
                  {goneBy.deleted_at ? `${memberOf(goneBy.deleted_by)?.name || '다른 사람'}님이 지웠어요.`
                    : goneBy.closed_by && goneBy.closed_by !== me ? `${memberOf(goneBy.closed_by)?.name || '다른 사람'}님이 먼저 완료했어요.` : '이미 완료됐어요.'}
                  {goneBy.resolution && <div style={{ marginTop:4, color:'var(--text)' }}>결론: {goneBy.resolution}</div>}
                </div>
              )}
            </div>
            <div className={`zoom-foot${edge.down ? ' more' : ''}`}>
            {!goneBy && <ResolveRow big inputRef={inputRef} value={res} onChange={setRes} busy={busy} onDone={() => act('done')} />}
            <div className="acts">
              {i > 0 && <button type="button" className="sub back" onClick={() => setI(x => x - 1)}>‹ 이전</button>}
              <div className="sp" />
              {goneBy ? (
                <button type="button" className="btn-primary" onClick={() => setI(x => x + 1)}>다음 ›</button>
              ) : (<>
                <button type="button" className="sub" disabled={busy} onClick={later}>다음 ›</button>
              </>)}
            </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ───────── 탭의 새 글 수 ─────────
// 지난번 포스트잇 화면을 본 뒤 남이 붙인(팀에 공유한, 아직 붙어 있는) 것의 수. 남의 나만 보기는 DB가 내주지 않는다. 포스트잇 화면에 있는 동안은 0.
//   폰 홈 화면 앱은 캘린더로 열리므로, 탭에 수가 없으면 새 글을 알 길이 없다 (2026-12-10 사용성 검토)
export function useNotesBadge(sb, userId, enabled, onNotes) {
  const [n, setN] = useStateN(0);
  useEffectN(() => {
    if (!enabled || !sb || !userId) return;
    if (onNotes) { setN(0); return; }
    let alive = true, t = null;
    const count = async () => {
      let seen = null; try { seen = localStorage.getItem(SEEN_KEY(userId)); } catch {}
      const { data, error } = await sb.from(T).select('id').is('deleted_at', null).eq('status', 'open').neq('created_by', userId).gte('shared_at', seen || '1970-01-01T00:00:00Z').limit(100);
      if (alive && !error) setN((data || []).length);   // 표가 없거나(마이그레이션 전) 실패하면 표시하지 않는다
    };
    count();
    const ch = sb.channel(`notes-badge-${Math.random().toString(36).slice(2, 10)}`)
      .on('postgres_changes', { event:'*', schema:'public', table:T }, () => { clearTimeout(t); t = setTimeout(count, 400); });
    ch.subscribe();
    const vis = () => { if (!document.hidden) count(); };
    document.addEventListener('visibilitychange', vis);
    return () => { alive = false; clearTimeout(t); sb.removeChannel(ch); document.removeEventListener('visibilitychange', vis); };
  }, [sb, userId, enabled, onNotes]);
  return n;
}

// ───────── 화면 ─────────
export function NotesPage({ supabase: sb, teamMembers, userId, toast }) {
  const [notes, setNotes] = useStateN(null);
  const [comments, setComments] = useStateN([]);
  const [setupNeeded, setSetupNeeded] = useStateN(false);
  const [loadErr, setLoadErr] = useStateN(null);
  const [view, setView] = useStateN('open');
  const [scope, setScope] = useStateN('team');      // 'team' 공유 | 'private' 개인 — 열 때마다 공유부터
  const [who, setWho] = useStateN('');
  const [meeting, setMeeting0] = useStateN(false);
  // 모아 보기는 방문 기록에 한 칸 넣어 둔다 — 폰의 뒤로 가기(제스처·버튼)가 워크룸을 떠나지 않고 모아 보기만 닫게
  const setMeeting = on => {
    if (on) { try { history.pushState({ ...(history.state || {}), fpnMeeting:1 }, ''); } catch {} setMeeting0(true); }
    else if (history.state?.fpnMeeting) history.back(); else setMeeting0(false);
  };
  useEffectN(() => { const pop = () => { if (!history.state?.fpnMeeting) setMeeting0(false); }; window.addEventListener('popstate', pop); return () => window.removeEventListener('popstate', pop); }, []);
  const [fClosed, setFClosed] = useStateN(NO_FILTER);
  const [fTrash, setFTrash] = useStateN(NO_FILTER);
  // 모아 보기 한 번 = team_note_meetings 한 줄(알림 묶기, 2026-12-11). 첫 완료 때 만들고 닫을 때 끝냄 표시.
  //   만들기에 실패하면 모아 보기 없이 완료한다(그러면 알림이 한 건씩 간다).
  //   열려 있는 동안 1분마다(그리고 화면에 돌아올 때) '진행 중'을 남긴다 — 서버는 이것이 5분 끊기거나 끝냄 표시가 있어야 알림을 보낸다
  //   (한 장을 오래 이야기해도 쪼개지지 않게, 앱을 그냥 꺼도 가게). 판단은 supabase/functions/calendar-push/notes.ts.
  const meetRef = useRefN(null);                     // Promise<id|null> | null
  const meetingId = useCallbackN(() => (meetRef.current ||= sb.from('team_note_meetings').insert({}).select('id').single()
    .then(({ data, error }) => { if (error) { console.warn('모아 보기 기록 실패:', error); return null; } return data.id; })), [sb]);
  const endMeeting = useCallbackN(() => { const pr = meetRef.current; meetRef.current = null;
    pr?.then(id => id && sb.from('team_note_meetings').update({ ended_at:new Date().toISOString() }).eq('id', id).then(({ error }) => { if (error) console.warn('모아 보기 끝냄 실패:', error); })); }, [sb]);
  useEffectN(() => { if (!meeting) endMeeting(); }, [meeting]);
  useEffectN(() => {
    if (!meeting) return;
    const ping = () => meetRef.current?.then(id => id && sb.from('team_note_meetings').update({ alive_at:new Date().toISOString() }).eq('id', id)
      .then(({ error }) => { if (error) console.warn('모아 보기 진행 표시 실패:', error); }));
    const vis = () => { if (document.visibilityState === 'visible') ping(); };
    const iv = setInterval(ping, 60_000);
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', vis); };
  }, [meeting, sb]);
  useEffectN(() => { window.addEventListener('pagehide', endMeeting); return () => { window.removeEventListener('pagehide', endMeeting); endMeeting(); }; }, [endMeeting]);
  const [zoom, setZoom0] = useStateN(null);          // { id, focus }
  const setZoom = z => {
    if (z) { if (!history.state?.fpnZoom) { try { history.pushState({ ...(history.state || {}), fpnZoom:1 }, ''); } catch {} } setZoom0(z); }
    else if (history.state?.fpnZoom) history.back(); else setZoom0(null);
  };
  useEffectN(() => { const pop = () => { if (!history.state?.fpnZoom) setZoom0(null); }; window.addEventListener('popstate', pop); return () => window.removeEventListener('popstate', pop); }, []);
  const [pinOpen, setPinOpen0] = useStateN(() => { try { const v = localStorage.getItem('fp_notes_pin_open'); return v === null ? !matchMedia('(max-width: 640px)').matches : v === '1'; } catch { return true; } });
  const setPinOpen = v => { setPinOpen0(v); try { localStorage.setItem('fp_notes_pin_open', v ? '1' : '0'); } catch {} };
  // 아래로 내려 입력칸이 안 보이면 '붙이기' 버튼을 띄운다(폰) — 누르면 맨 위 입력칸으로
  const composerRef = useRefN(null);
  const [composerOff, setComposerOff] = useStateN(false);
  useEffectN(() => { const el = composerRef.current; if (!el || typeof IntersectionObserver !== 'function') return;
    const io = new IntersectionObserver(([e]) => setComposerOff(!e.isIntersecting), { threshold:0 }); io.observe(el); return () => io.disconnect(); }, [notes === null]);
  const [undo, setUndo] = useStateN(null);          // { text, fn }
  const [now, setNow] = useStateN(() => new Date());
  const undoT = useRefN(null);
  // '새 글' 표시: 지난번 이 화면을 연 뒤 남이 붙인 것. 처음 여는 사람에게는 표시하지 않는다.
  const seenBefore = useRefN((() => { try { return localStorage.getItem(SEEN_KEY(userId)) || null; } catch { return null; } })());
  useEffectN(() => { const mark = () => { try { localStorage.setItem(SEEN_KEY(userId), new Date().toISOString()); } catch {} };
    mark(); window.addEventListener('pagehide', mark); return () => { mark(); window.removeEventListener('pagehide', mark); }; }, [userId]);

  const memberOf = useCallbackN(uid => teamMembers.find(m => m.user_id === uid) || null, [teamMembers]);
  const mentionCtx = useMemoN(() => ({
    names: teamMembers.map(m => m.name).filter(Boolean),
    pick: teamMembers.filter(m => m.user_id && m.is_active !== false && m.user_id !== userId && m.name),
    myName: teamMembers.find(m => m.user_id === userId)?.name || null,
  }), [teamMembers, userId]);

  const load = useCallbackN(async () => {
    // 붙어 있는 것은 전부, 정리된 것은 최근 300장까지
    const [a, b, c, d] = await Promise.all([
      sb.from(T).select('*').is('deleted_at', null).eq('status', 'open').order('created_at', { ascending:false }).limit(1000),
      sb.from(T).select('*').is('deleted_at', null).neq('status', 'open').order('closed_at', { ascending:false }).limit(CLOSED_LIMIT),
      sb.from(TC).select('*').is('deleted_at', null).order('created_at', { ascending:true }).limit(3000),
      sb.from(T).select('*').not('deleted_at', 'is', null).order('deleted_at', { ascending:false }).limit(TRASH_LIMIT),
    ]);
    const e = a.error || b.error || c.error || d.error;
    if (e) {
      if (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|schema cache/i.test(e.message || '')) { setSetupNeeded(true); setNotes([]); return; }
      setLoadErr('포스트잇을 불러오지 못했어요. 네트워크를 확인하고 새로고침해 주세요.'); console.warn('포스트잇 읽기 실패:', e); return;
    }
    setLoadErr(null); setNotes([...a.data, ...b.data, ...d.data]); setComments(c.data);
  }, [sb]);

  useEffectN(() => {
    load();
    // 여러 명이 같이 볼 때 바로 반영(잇단 이벤트는 묶어서 한 번 읽기)
    let t = null, broken = false;
    const ch = sb.channel(`notes-${Math.random().toString(36).slice(2, 10)}`)
      .on('postgres_changes', { event:'*', schema:'public', table:T }, () => { clearTimeout(t); t = setTimeout(load, 200); })
      .on('postgres_changes', { event:'*', schema:'public', table:TC }, () => { clearTimeout(t); t = setTimeout(load, 200); });
    ch.subscribe(s => { if (s === 'SUBSCRIBED') { if (broken) load(); broken = false; } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') broken = true; });
    // 앱으로 돌아오면(폰 홈 화면 앱은 숨으면 연결이 멈춤) 1분 넘게 숨어 있었을 때 다시 읽기
    let hiddenAt = 0;
    const vis = () => { if (document.hidden) { hiddenAt = Date.now(); return; } if (hiddenAt && Date.now() - hiddenAt > 60000) load(); setNow(new Date()); };
    document.addEventListener('visibilitychange', vis);
    const tick = setInterval(() => setNow(new Date()), 60000);
    return () => { clearTimeout(t); sb.removeChannel(ch); document.removeEventListener('visibilitychange', vis); clearInterval(tick); clearTimeout(undoT.current); };
  }, [sb, load]);

  const patchLocal = row => setNotes(ns => ns && (ns.some(n => n.id === row.id) ? ns.map(n => n.id === row.id ? row : n) : [row, ...ns]));
  const showUndo = (text, fn) => { clearTimeout(undoT.current); setUndo({ text, fn }); undoT.current = setTimeout(() => setUndo(null), 6000); };
  const fail = (what, e) => { console.warn(what, e); toast?.(e?.code === '42501' ? '적은 사람만 할 수 있어요' : `${what}. 다시 시도해 주세요.`, 'error'); return false; };

  const add = async (body, priv = scope === 'private') => {
    const { data, error } = await sb.from(T).insert(priv ? { body, visibility:'private' } : { body }).select();
    if (error || !data?.[0]) return fail('붙이지 못했어요', error);
    patchLocal(data[0]); setView('open');
    if (who && data[0].created_by !== who) setWho('');   // 남을 골라 보던 중이면 방금 붙인 것이 보이게
    return true;
  };
  // 공개 범위 바꾸기(적은 사람만, 팀→나만은 남 댓글 없을 때만 — DB 트리거가 다시 막는다)
  const setVisibility = async (note, visibility) => {
    const { data, error } = await sb.from(T).update({ visibility }).eq('id', note.id).select();
    if (error || !data?.[0]) {
      if (error?.code === '42501' && visibility === 'private') { toast?.('다른 사람 댓글이 있어 개인으로 바꿀 수 없어요', 'error'); load(); return false; }
      return fail('공개 범위를 바꾸지 못했어요', error);
    }
    patchLocal(data[0]);
    showUndo(visibility === 'team' ? '공유 탭으로 옮겼어요' : '개인 탭으로 옮겼어요', () => setVisibility(data[0], visibility === 'team' ? 'private' : 'team'));
    return true;
  };
  const edit = async (note, body) => {
    const { data, error } = await sb.from(T).update({ body }).eq('id', note.id).select();
    if (error || !data?.[0]) return fail('수정하지 못했어요', error);
    patchLocal(data[0]); return true;
  };
  const pin = async (note, pinned) => {
    const { data, error } = await sb.from(T).update({ pinned }).eq('id', note.id).select();
    if (error || !data?.[0]) return fail('고정을 바꾸지 못했어요', error);
    patchLocal(data[0]); toast?.(pinned ? '고정했어요' : '고정을 해제했어요', 'info'); return true;
  };
  const del = async note => {
    const { data, error } = await sb.from(T).update({ deleted_at:new Date().toISOString() }).eq('id', note.id).select();
    if (error || !data?.[0]) return fail('삭제하지 못했어요', error);
    patchLocal(data[0]);
    showUndo('휴지통으로 옮겼어요', async () => { const r = await sb.from(T).update({ deleted_at:null }).eq('id', note.id).select(); if (r.error || !r.data?.[0]) return fail('되돌리지 못했어요', r.error); patchLocal(r.data[0]); });
    return true;
  };
  // 완료: 아직 붙어 있을 때만 — 같은 회의에서 두 사람이 동시에 눌러도 먼저 누른 쪽만 남는다
  const close = async (note, status, resolution, { quiet, meetingId } = {}) => {
    const r = (resolution || '').trim().slice(0, MAX_RESOLUTION) || null;
    const { data, error } = await sb.from(T).update(meetingId ? { status, resolution:r, meeting_id:meetingId } : { status, resolution:r }).eq('id', note.id).eq('status', 'open').select();
    if (error) return fail('닫지 못했어요', error);
    if (!data?.[0]) {
      const { data:cur } = await sb.from(T).select('*').eq('id', note.id).maybeSingle();
      if (cur) patchLocal(cur);
      else setNotes(ns => ns && ns.filter(n => n.id !== note.id));   // 적은 사람이 나만 보기로 바꿔 더는 안 보임
      if (!quiet) toast?.(!cur ? '더는 볼 수 없는 포스트잇이에요' : cur.status !== 'open' ? '이미 완료된 포스트잇이에요' : '이미 지워진 포스트잇이에요', 'info');
      return false;
    }
    patchLocal(data[0]);
    if (!quiet) showUndo('완료했어요', () => reopen(data[0]));
    return true;
  };
  const comment = async (note, body) => {
    const { data, error } = await sb.from(TC).insert({ note_id:note.id, body:body.slice(0, MAX_COMMENT) }).select();
    if (error || !data?.[0]) return fail('댓글을 달지 못했어요', error);
    setComments(cs => cs.some(c => c.id === data[0].id) ? cs : [...cs, data[0]]); return true;
  };
  const uncomment = async c => {
    const { error } = await sb.from(TC).update({ deleted_at:new Date().toISOString() }).eq('id', c.id).select();
    if (error) return fail('댓글을 지우지 못했어요', error);
    setComments(cs => cs.filter(x => x.id !== c.id));
    showUndo('댓글을 삭제했어요', async () => { const r = await sb.from(TC).update({ deleted_at:null }).eq('id', c.id).select(); if (r.error || !r.data?.[0]) return fail('되돌리지 못했어요', r.error); setComments(cs => [...cs, r.data[0]]); });
    return true;
  };
  // 휴지통에서 복구: 적은 사람만(DB 트리거가 막음). 지우기 전 상태(붙어 있음/완료)로 돌아간다.
  const restore = async note => {
    const { data, error } = await sb.from(T).update({ deleted_at:null }).eq('id', note.id).select();
    if (error || !data?.[0]) return fail('복구하지 못했어요', error);
    patchLocal(data[0]); toast?.(data[0].status === 'open' ? '복구했어요 · 붙어 있는 것으로 돌아갔어요' : '복구했어요 · 정리된 것으로 돌아갔어요', 'info'); return true;
  };
  const reopen = async note => {
    const { data, error } = await sb.from(T).update({ status:'open' }).eq('id', note.id).select();
    if (error || !data?.[0]) return fail('다시 붙이지 못했어요', error);
    patchLocal(data[0]); return true;
  };

  // 지금 보드(공유/개인)의 것만. 모아 보기는 공유 보드에서만 연다.
  const inScope = useCallbackN(n => isPrivate(n) === (scope === 'private'), [scope]);
  const live = useMemoN(() => (notes || []).filter(n => !n.deleted_at && inScope(n)), [notes, inScope]);
  const [link, setLink] = useStateN(null);
  useEffectN(() => {
    const read = () => { const m = location.hash.match(/^#notes\?(.+)$/); if (!m) return;
      const q = new URLSearchParams(m[1]); setLink({ n:q.get('n'), v:q.get('v'), t:Date.now() });
      try { history.replaceState(history.state, '', location.pathname + location.search + '#notes'); } catch {} };
    read(); window.addEventListener('hashchange', read); return () => window.removeEventListener('hashchange', read);
  }, []);
  useEffectN(() => {
    if (!link || !notes) return;
    setLink(null); setWho(''); setMeeting0(false);
    const n = link.n && notes.find(x => x.id === link.n);
    if (n) { setScope(isPrivate(n) ? 'private' : 'team'); setView(n.deleted_at ? 'trash' : n.status === 'open' ? 'open' : 'closed'); setZoom({ id:n.id }); }
    else { setScope('team'); setView(link.v === 'closed' ? 'closed' : 'open'); if (link.n) toast?.('볼 수 없는 포스트잇이에요', 'info'); }
  }, [link, notes]);
  const cmap = useMemoN(() => commentsByNote(comments), [comments]);
  const NONE = useMemoN(() => [], []);
  const commentsOf = useCallbackN(id => cmap.get(id) || NONE, [cmap, NONE]);
  const board = useMemoN(() => boardOf(live), [live]);
  const queueN = useMemoN(() => meetingQueue(live).length, [live]);
  const groups = useMemoN(() => closedGroups(live), [live]);
  // 찾기의 '이름': 적은 사람 + 완료한 사람(정리된 것에 완료한 사람이 보이므로 그 이름으로도 찾아진다)
  //   휴지통은 완료한 사람을 보여 주지 않으므로 적은 사람만(보이지 않는 이름으로 걸리면 왜 나왔는지 알 수 없다)
  const namesOf = useCallbackN(n => [memberOf(n.created_by)?.name].filter(Boolean), [teamMembers]);
  const namesClosed = useCallbackN(n => [memberOf(n.created_by)?.name, n.closed_by ? memberOf(n.closed_by)?.name : null].filter(Boolean), [teamMembers]);
  const closedAll = useMemoN(() => live.filter(n => n.status !== 'open'), [live]);
  const groupsF = useMemoN(() => closedGroups(filterNotes(closedAll, fClosed, { dateKey:'closed_at', now, commentsOf, namesOf:namesClosed })), [closedAll, fClosed, now, commentsOf, namesClosed]);
  const trash = useMemoN(() => (notes || []).filter(n => n.deleted_at && inScope(n)).sort((x, y) => y.deleted_at.localeCompare(x.deleted_at)), [notes, inScope]);
  const trashF = useMemoN(() => filterNotes(trash, fTrash, { dateKey:'deleted_at', now, commentsOf, namesOf }), [trash, fTrash, now, commentsOf, namesOf]);
  const openCount = board.pinned.length + board.loose.length;
  // 사람 고르기: 지금 화면(붙어 있음/정리됨)에서 적은 사람 수
  const counts = useMemoN(() => {
    const c = {}; (view === 'open' ? [...board.pinned, ...board.loose] : view === 'trash' ? trash : groups.flatMap(g => g.items)).forEach(n => { c[n.created_by] = (c[n.created_by] || 0) + 1; }); return c;
  }, [view, board, groups, trash]);
  const byWho = n => !who || n.created_by === who;
  const people = teamMembers.filter(m => m.user_id && (m.is_active !== false || counts[m.user_id]));
  const priv = scope === 'private';
  const isNew = n => !!seenBefore.current && n.created_by !== userId && !isPrivate(n) && sharedAt(n) > seenBefore.current;

  if (!notes && !loadErr) return <div className="fpn" aria-busy="true" style={{ color:'var(--text2)', padding:'2rem 0' }}><style>{NOTES_CSS}</style>불러오는 중…</div>;

  const card = n => <NoteCard key={n.id} note={n} member={memberOf(n.created_by)} mine={isMine(n, userId)} isNew={isNew(n)} now={now}
    comments={commentsOf(n.id)} newComment={hasNewComment(commentsOf(n.id), seenBefore.current, userId)} memberOf={memberOf} userId={userId}
    onClose={close} onEdit={edit} onPin={pin} onDelete={del} onComment={comment} onUncomment={uncomment} onVisibility={setVisibility}
    onZoom={(note, focus) => setZoom({ id:note.id, focus })} />;
  const pinned = board.pinned.filter(byWho), loose = board.loose.filter(byWho);
  const zNote = zoom ? (notes || []).find(n => n.id === zoom.id) : null;

  return (
    <MentionCtx.Provider value={mentionCtx}>
    <div className="fpn fade-in" style={{ display:'flex', flexDirection:'column', gap:16 }}>
      <style>{NOTES_CSS}</style>
      {setupNeeded && <div role="alert" style={{ padding:'12px 14px', borderRadius:10, border:'1px solid var(--border)', background:'var(--surface2)', fontSize:'.9rem' }}>
        포스트잇 DB가 아직 준비되지 않았어요. 관리자가 마이그레이션(20261210120000_team_notes)을 적용하면 쓸 수 있어요.</div>}
      {loadErr && <div role="alert" style={{ padding:'12px 14px', borderRadius:10, border:'1px solid var(--red)', color:'var(--red)', fontSize:'.9rem', display:'flex', gap:10, alignItems:'center' }}>
        {loadErr}<button type="button" className="mini" onClick={load}>다시 불러오기</button></div>}

      <div className="scope" role="tablist" aria-label="공유 / 개인">
        {[['team', '공유'], ['private', '개인']].map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={scope === k} title={k === 'team' ? '팀원 모두가 보는 포스트잇' : '나만 보는 포스트잇'}
            onClick={() => { if (scope === k) return; setScope(k); setWho(''); }}>{k === 'private' && <LockIcon size={15} />}{label}</button>))}
      </div>

      {!setupNeeded && <div ref={composerRef}><Composer key={scope} priv={priv} onSubmit={add} /></div>}

      <div className="tools" style={{ display:'flex', alignItems:'center', gap:10, flexWrap:'wrap' }}>
        <div className="seg" role="group" aria-label="보기">
          <button type="button" aria-pressed={view === 'open'} onClick={() => setView('open')}>붙어 있는 것 <span style={{ fontVariantNumeric:'tabular-nums', opacity:.75 }}>{openCount}</span></button>
          <button type="button" aria-pressed={view !== 'open'} onClick={() => setView('closed')}>정리된 것</button>
        </div>
        {!priv && people.length > 1 && (
          <div className="hscroll who" role="group" aria-label="적은 사람" style={{ gap:6, minWidth:0, flex:'1 1 auto' }}>
            <button type="button" className="chip all" aria-pressed={!who} onClick={() => setWho('')}>모두</button>
            {people.map(m => (
              <button key={m.id} type="button" className="chip" aria-pressed={who === m.user_id} onClick={() => setWho(w => w === m.user_id ? '' : m.user_id)}>
                <Avatar m={m} size={18} />{m.name}{counts[m.user_id] ? <span style={{ fontVariantNumeric:'tabular-nums', opacity:.7 }}>{counts[m.user_id]}</span> : null}
              </button>))}
          </div>
        )}
        {view === 'open' && !priv && (
          <button type="button" onClick={() => setMeeting(true)} disabled={!queueN}
            title={queueN ? '고정·개인이 아닌 포스트잇을 오래된 것부터 한 장씩 봐요' : '모아 볼 포스트잇이 없어요'}
            style={{ marginLeft:'auto', padding:'.42rem .9rem', borderRadius:9, border:'1px solid color-mix(in srgb, var(--accent) 60%, var(--border))',
              background:'color-mix(in srgb, var(--accent) 10%, transparent)', color:'var(--accent2)', fontWeight:600, fontSize:'.88rem',
              cursor: queueN ? 'pointer' : 'default', opacity: queueN ? 1 : .5, whiteSpace:'nowrap' }}>
            모아 보기
          </button>
        )}
        {/* 휴지통: 정리된 것을 볼 때 이 줄 오른쪽 끝(붙어 있는 것일 때 모아 보기 자리). 프로젝트 탭 🗑 과 같은 모양 (2026-12-11 사용자 요청) */}
        {view !== 'open' && (
          <button type="button" className="trashbtn" aria-pressed={view === 'trash'} onClick={() => setView(v => v === 'trash' ? 'closed' : 'trash')}
            title={`휴지통${trash.length ? ` ${trash.length}개` : ''} · 지운 포스트잇 복구`} aria-label={`휴지통${trash.length ? ` ${trash.length}개` : ''}`}>🗑</button>
        )}
      </div>

      {view === 'open' ? (
        <>
          {pinned.length > 0 && (
            <section aria-label="고정">
              <button type="button" className="pinhead" aria-expanded={pinOpen} onClick={() => setPinOpen(!pinOpen)}>
                <PinIcon /> 고정 {pinned.length}
                <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
                  style={{ transform: pinOpen ? 'rotate(180deg)' : 'none', transition:'transform .15s', marginLeft:2 }}><path d="M6 9l6 6 6-6" /></svg>
              </button>
              {pinOpen && <div className="grid">{pinned.map(card)}</div>}
            </section>
          )}
          <section aria-label="붙어 있는 포스트잇">
            {pinned.length > 0 && loose.length > 0 && <h3 className="sec">붙어 있는 것</h3>}
            {loose.length > 0 ? <div className="grid">{loose.map(card)}</div> : (
              <div style={{ padding:'2.5rem 1rem', textAlign:'center', color:'var(--text2)', fontSize:'.92rem', lineHeight:1.7 }}>
                {priv ? <>개인 포스트잇이 없어요.<br />여기 적은 것은 나만 봐요.</> : who ? '이 사람이 붙인 포스트잇이 없어요.' : <>붙어 있는 포스트잇이 없어요.<br />얘기할 게 생기면 위에 한 줄 적어 두세요.</>}
              </div>
            )}
          </section>
        </>
      ) : view === 'trash' ? (
        <section className="closed" aria-label="휴지통">
          <div className="trashhead">
            <button type="button" className="tlink" onClick={() => setView('closed')}>‹ 정리된 것</button>
            <h3 className="sec" style={{ margin:0 }}>휴지통</h3>
          </div>
          {trash.length > 0 && <ListFilter value={fTrash} onChange={setFTrash} dateLabel="지운 날" found={trashF.filter(byWho).length} capped={trash.length >= TRASH_LIMIT ? TRASH_LIMIT : 0} />}
          {trashF.filter(byWho).length === 0 ? (
            <div style={{ padding:'2.5rem 1rem', textAlign:'center', color:'var(--text2)', fontSize:'.92rem' }}>{trash.length ? '조건에 맞는 포스트잇이 없어요.' : '지운 포스트잇이 없어요.'}</div>
          ) : (
            <div style={{ background:'var(--surface)', border:'1px solid var(--border)', borderRadius:12, padding:'0 14px' }}>
              {trashF.filter(byWho).map(n => { const a = memberOf(n.created_by), dBy = memberOf(n.deleted_by || n.updated_by); return (
                <div key={n.id} className="closed-row">
                  <Avatar m={a} size={22} />
                  <div style={{ flex:1, minWidth:0, display:'flex', flexDirection:'column', gap:4 }}>
                    <ClampBody text={n.body} full={!!fTrash.q?.trim()} style={{ fontSize:'.95rem', color:'var(--text2)' }} />
                    <div className="meta" style={{ flexWrap:'wrap' }}>
                      <span className="pill">{n.status === 'open' ? '붙어 있던 것' : '정리된 것'}</span>
                      <span>{a?.name || '알 수 없음'} 적음</span>
                      <span>· {dBy?.name || '알 수 없음'} 삭제 {noteAge(n.deleted_at, now).label}</span>
                    </div>
                  </div>
                  <div className="rowacts">
                    <button type="button" className="mini" onClick={() => restore(n)}>복구</button>
                  </div>
                </div>); })}
            </div>
          )}
        </section>
      ) : (
        <>
        <div className="trashhead" style={{ alignItems:'flex-start' }}>
          {closedAll.length > 0 ? <ListFilter value={fClosed} onChange={setFClosed} dateLabel="완료한 날" found={groupsF.reduce((s, g) => s + g.items.filter(byWho).length, 0)} capped={closedAll.length >= CLOSED_LIMIT ? CLOSED_LIMIT : 0} /> : <div style={{ flex:1 }} />}
        </div>
        {groupsF.length === 0 ? (
          <div style={{ padding:'2.5rem 1rem', textAlign:'center', color:'var(--text2)', fontSize:'.92rem' }}>{closedAll.length ? '조건에 맞는 포스트잇이 없어요.' : '아직 정리한 포스트잇이 없어요.'}</div>
        ) : groupsF.map(g => {
          const items = g.items.filter(byWho); if (!items.length) return null;
          return (
            <section key={g.date} className="closed" aria-label={dayHeading(g.date, now)}>
              <h3 className="sec">{dayHeading(g.date, now)}</h3>
              <div style={{ background:'var(--surface)', border:'1px solid var(--border)', borderRadius:12, padding:'0 14px' }}>
                {items.map(n => {
                  // 왼쪽 동그라미 = 적은 사람(카드 색과 같은 기준). 아래 줄·결론 배지 = 완료한 사람(2026-12-11 사용자 요청: '○○ 적음' 대신 누가 완료했는지).
                  //   결론은 완료할 때만 적히고(다시 붙이면 지워짐) 완료한 사람은 DB 트리거가 적으므로 결론 쓴 사람 = 완료한 사람이다.
                  //   개인 보드는 전부 내 것이라 이름을 붙이지 않는다.
                  const a = memberOf(n.created_by), c = !priv && n.closed_by ? memberOf(n.closed_by) : null;
                  return (
                  <div key={n.id} className="closed-row">
                    <span title={priv ? undefined : `${a?.name || '알 수 없음'} 적음`} style={{ display:'inline-flex' }}><Avatar m={a} size={22} /></span>
                    <div style={{ flex:1, minWidth:0, display:'flex', flexDirection:'column', gap:4 }}>
                      <ClampBody text={n.body} full={!!fClosed.q?.trim()} style={{ fontSize:'.95rem', color: n.status === 'dropped' ? 'var(--text2)' : 'var(--text)' }} />
                      {n.resolution && (
                        <div className="res">
                          {c && <span className="by" role="img" title={`${c.name} 작성`} aria-label={`${c.name} 작성`}><Avatar m={c} size={20} /></span>}
                          <span className="res-t">{n.resolution}</span>
                        </div>)}
                      {commentsOf(n.id).length > 0 && <ClosedComments list={commentsOf(n.id)} memberOf={memberOf} userId={userId} now={now} />}
                      <div className="meta" style={{ flexWrap:'wrap' }}>
                        {/* '완료' 알약은 뺌 — 이 목록은 거의 다 완료라 '완료 · ○○ 완료'로 겹쳤다. 옛 '필요 없음'만 알약으로 구분 */}
                        {n.status === 'dropped' && <span className="pill">{STATUS_LABEL.dropped}</span>}
                        <span>{c ? <><b className="who-done">{c.name}</b> {n.status === 'dropped' ? '닫음' : '완료'}</> : n.status === 'dropped' ? '닫음' : '완료'} · <time dateTime={n.closed_at}>{kstTime(n.closed_at)}</time></span>
                      </div>
                    </div>
                    <div className="rowacts">
                      <button type="button" className="mini" onClick={() => reopen(n)}>다시 붙이기</button>
                      <button type="button" className="mini" onClick={() => del(n)}>삭제</button>
                    </div>
                  </div>); })}
              </div>
            </section>);
        })}
        </>
      )}

      {/* 화면 고정 요소는 body 로 — .fade-in 의 transform 이 position:fixed 기준을 이 상자로 바꿔 폰에서 시트 아래가 잘렸다 */}
      {zNote && ReactDOM.createPortal(<NoteModal note={zNote} member={memberOf(zNote.created_by)} mine={isMine(zNote, userId)} comments={commentsOf(zNote.id)}
        memberOf={memberOf} userId={userId} now={now} focus={zoom.focus}
        onExit={() => setZoom(null)} onClose={close} onEdit={edit} onPin={pin} onDelete={del} onComment={comment} onUncomment={uncomment} onVisibility={setVisibility} />, document.body)}
      {meeting && ReactDOM.createPortal(<MeetingMode notes={notes} commentsOf={commentsOf} memberOf={memberOf} me={userId} now={now} onClose={close} meetingId={meetingId} onExit={() => setMeeting(false)} />, document.body)}
      {composerOff && !undo && !meeting && !setupNeeded && matchMedia('(max-width: 640px)').matches && ReactDOM.createPortal(
        <button type="button" className="fpn-fab" onClick={() => { const t = composerRef.current?.querySelector('textarea'); t?.focus({ preventScroll:true }); composerRef.current?.scrollIntoView({ behavior:'smooth', block:'center' }); }}>＋ 붙이기</button>, document.body)}
      {undo && ReactDOM.createPortal(<div className="fpn-undo" role="status">{undo.text}<button type="button" onClick={() => { const f = undo.fn; clearTimeout(undoT.current); setUndo(null); f(); }}>되돌리기</button></div>, document.body)}
    </div>
    </MentionCtx.Provider>
  );
}
