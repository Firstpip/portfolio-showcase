/* 앱 껍데기: 틀, 주소 이동, 머리띠·하단 탭, 시트·확인 창·알림 막대.
 *  App.screen(이름, (인자[], ui) => ({title, head:'home'|'sub'|'none'|html, body, foot:'tabs'|html, cls, login:true, after(el)}))  이름은 '#/이름/인자/인자'
 *  App.act(이름, (el, data, event) => …)  [data-act=이름] 을 눌렀을 때.  App.change(이름, …)  [data-change=이름] 의 값이 바뀔 때, App.input 은 치는 동안
 *  App.ui  화면별로 남겨 둘 값(새로고침하면 사라짐).  App.render()  App.go('#/…')  App.back()
 *  App.sheet({title, body, foot?}) 또는 App.sheet(() => ({…})) (저장될 때마다 다시 그림)  App.close()  App.confirm(문구, {ok, cancel}) → Promise<bool>
 *  App.toast(문구)  App.done(결과) 저장 함수의 반환을 알림 막대로 띄우고 ok 를 돌려줌  App.need() 로그인 확인(없으면 로그인 화면으로)
 *  조각: App.ic(이름, 클래스) · App.esc · App.card(상품, {rank, why}) · App.empty(문구, 주소, 단추) · App.ck(선택자 속성, 켬) · App.two([{…}]) */
(function () {
'use strict';
const $ = (s, r) => (r || document).querySelector(s); const frame = $('#frame'), screen = $('#screen'), head = $('#head'), scroll = $('#scroll'), foot = $('#foot'), layer = $('#layer'), toastEl = $('#toast');
const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IC = {
  back: '<path d="M15 4.5 7.5 12l7.5 7.5"/>', next: '<path d="m9 4.5 7.5 7.5L9 19.5"/>', down: '<path d="m5 9 7 7 7-7"/>', home: '<path d="M2.8 11.4 12 3.6l9.2 7.8M5.6 9.2v11.2h3.9v-5.6h5v5.6h3.9V9.2"/>', homef: '<path class="fillable" d="M4.5 10.2v10.3h5v-6h5v6h5V10.2L12 3.8z"/>', search: '<circle cx="10.5" cy="10.5" r="6.7"/><path d="m15.6 15.6 5 5"/>',
  bell: '<path d="M5 17.5h14l-1.6-2.4V10a5.4 5.4 0 0 0-10.8 0v5.1zM10 20.3h4M12 4.4V2.9"/>', bag: '<path d="M4.8 8h14.4v12.5H4.8zM8.6 10.5V7a3.4 3.4 0 0 1 6.8 0v3.5"/>', menu: '<path d="M3.5 5h17M3.5 12h17M3.5 19h17"/>', hanger: '<path class="fillable" d="M12 10.2 3 16.6c-.8.6-.4 1.9.6 1.9h16.8c1 0 1.4-1.3.6-1.9z"/><path d="M12 10.2V8.6a2.3 2.3 0 1 0-2.3-2.3"/>',
  heart: '<path class="fillable" d="M12 20.2 4.2 12.3a4.7 4.7 0 0 1 0-6.7 4.7 4.7 0 0 1 6.7 0L12 6.7l1.1-1.1a4.7 4.7 0 0 1 6.7 0 4.7 4.7 0 0 1 0 6.7z"/>', me: '<circle class="fillable" cx="12" cy="7.6" r="4.2"/><path class="fillable" d="M3.8 20.5v-2.7a3 3 0 0 1 3-3h10.4a3 3 0 0 1 3 3v2.7z"/>', share: '<path d="M12 15V3.2M8 6.8l4-3.9 4 3.9M7.8 10.2H4.5v10.3h15V10.2h-3.3"/>', x: '<path d="m5 5 14 14M19 5 5 19"/>', check: '<path d="m4 12.5 5.2 5.2L20 6.8"/>', plus: '<path d="M12 3v18M3 12h18"/>', minus: '<path d="M3 12h18"/>', set: '<path d="M3 7h10M19 7h2M3 17h3M12 17h9"/><circle cx="16" cy="7" r="2.7"/><circle cx="9" cy="17" r="2.7"/>', ticket: '<path d="M3 6.5h18v3.6a1.9 1.9 0 0 0 0 3.8v3.6H3v-3.6a1.9 1.9 0 0 0 0-3.8zM14.5 9v1.6M14.5 13.4V15"/>', coin: '<circle cx="12" cy="12" r="8.6"/><path d="M8.2 15.4V8.8l3.8 4.6 3.8-4.6v6.6"/>', get: '<path d="M12 4v11M7.5 10.8 12 15.2l4.5-4.4M5 19.5h14"/>'
};
const ic = (n, c) => `<svg class="ic ${c || ''}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

/* 틀 크기 */
function fit() { if (innerWidth < 600) { frame.style.cssText = ''; return; } const h = Math.min(932, innerHeight - 32), small = h - 20 < 640; frame.style.setProperty('--fh', (small ? 660 : h) + 'px'); frame.style.setProperty('--fs', small ? (innerHeight - 32) / 660 : 1); }
addEventListener('resize', fit); fit();

/* 바뀐 부분만 고친다: 사진 깜빡임·입력값·초점·가로 스크롤을 지킨다 */
function morph(a, b) {
  const A = [...a.childNodes], B = [...b.childNodes]; const key = (n) => n.nodeType === 1 ? n.tagName + (n.dataset.key || '') : n.nodeType;
  let i = 0; for (; i < B.length; i++) { const x = A[i], y = B[i]; if (!x) { a.appendChild(y); continue; } if (key(x) !== key(y)) { a.replaceChild(y, x); continue; } if (x.nodeType !== 1) { if (x.data !== y.data) x.data = y.data; continue; } for (const t of [...x.attributes]) if (!y.hasAttribute(t.name)) x.removeAttribute(t.name); for (const t of y.attributes) if (x.getAttribute(t.name) !== t.value) { x.setAttribute(t.name, t.value); if (t.name === 'value' && x !== document.activeElement) x.value = t.value; } if (x.tagName === 'INPUT' && /checkbox|radio/.test(x.type) && !x.name) x.checked = y.hasAttribute('checked'); if (!('keep' in x.dataset)) morph(x, y); if (x.tagName === 'SELECT') x.value = (y.querySelector('option[selected]') || y.options[0] || {}).value; }
  for (; i < A.length; i++) A[i].remove();
}
const put = (el, html, fresh) => { if (fresh) { el.innerHTML = html; return; } const t = document.createElement(el.tagName); t.innerHTML = html; morph(el, t); };

const S = {}, ACT = {}, CHG = {}, INP = {}; const App = window.App = { ui: {}, S, ic, esc, $, scroll, screen: (n, f) => { S[n] = f; }, act: (n, f) => { ACT[n] = f; }, change: (n, f) => { CHG[n] = f; }, input: (n, f) => { INP[n] = f; } };
/* 조각 */
const won = HS.fmt.won;
/* 가격 표기는 모두 이 함수로: 109,000원(취소선) 10% 98,100원 */
App.priceHtml = (p, n) => (p.sale ? `<s>${won(p.price * (n || 1))}</s> <em>${p.off}%</em> ` : '') + won(p.now * (n || 1));
App.heart = (p) => { const u = HS.user(), on = u && HS.isWish(u.id, p.id); return `<button class="heart" data-act="wish" data-pid="${p.id}" data-testid="wish-toggle" aria-pressed="${!!on}" aria-label="${esc(p.name)} 찜">${ic('heart')}</button>`; };
App.card = (p, o) => { o = o || {}; return `<div class="pc" data-testid="product-card" data-key="${p.id}"><a href="#/product/${p.id}"><div class="ph"><img src="${HS.img(p.img)}" alt="${esc(p.name)}" width="174" height="263">${o.rank ? `<span class="rk num">${o.rank}</span>` : ''}</div><div class="sw" style="background:${p.color.hex}" title="${esc(p.color.name)}"></div><p class="br">${esc(HS.catName(p.cat))}</p><p class="nm">${esc(p.name)}</p><p class="pr num" data-testid="product-price">${App.priceHtml(p)}</p>${o.why ? `<p class="why" data-testid="reason-text">${esc(o.why)}</p>` : ''}</a>${App.heart(p)}</div>`; };
App.empty = (t, href, label) => `<div class="empty"><p>${t}</p>${href ? `<a href="${href}">${label}</a>` : ''}</div>`;
App.ck = (attr, on, label, dis) => `<span class="ck"><input type="checkbox" ${attr} ${on ? 'checked' : ''} ${dis ? 'disabled' : ''} aria-label="${esc(label)}"><i>${ic('check')}</i></span>`;
App.two = (l) => `<div class="two" role="tablist">${l.map((x) => `<button role="tab" aria-selected="${!!x.on}" data-act="${x.act}" data-v="${x.v}" ${x.testid ? `data-testid="${x.testid}"` : ''}>${x.label}</button>`).join('')}</div>`;

/* 머리띠·하단 탭 */
const badge = (n) => n ? `<span class="n num">${n > 99 ? '99' : n}</span>` : '';
App.bagBtn = () => { const u = HS.user(), n = u ? HS.cartView(u.id).lines.length : 0; return `<a class="hi" href="#/cart" data-testid="header-cart" aria-label="장바구니 ${n}개">${ic('bag', 'w28')}${badge(n)}</a>`; };
App.backBtn = () => `<button class="hi" data-act="back" data-testid="header-back" aria-label="뒤로">${ic('back', 'w30')}</button>`;
App.homeBtn = () => `<a class="hi" href="#/home" data-testid="header-home" aria-label="홈">${ic('home', 'w30')}</a>`;
const TOP = [['home', '홈'], ['new', '신상품'], ['best', '베스트'], ['exhibitions', '기획전'], ['events', '이벤트'], ['coupons', '혜택']];
const TAB = [['home', '홈', 'homef'], ['category', '카테고리', 'menu'], ['recommend', '추천', 'hanger'], ['wish', '위시리스트', 'heart'], ['my', '마이', 'me']];
const homeHead = () => { const u = HS.user(), n = u ? HS.unread(u.id) : 0, ben = u && HS.unread(u.id, 'benefit');
  return `<header class="home dark"><a class="logo" href="#/home" aria-label="하늬울 홈">HANUIL</a><div class="acct">${u ? `<a href="#/my" data-testid="account-name">${esc(u.name)}님</a><button data-act="logout" data-testid="logout">로그아웃</button>` : '<a href="#/login" data-testid="account-name">로그인</a>'}</div><a class="hi" href="#/search" data-testid="header-search" aria-label="검색">${ic('search', 'w28')}</a><a class="hi" href="#/noti" data-testid="header-noti" aria-label="알림함, 안 읽음 ${n}개">${ic('bell', 'w28')}${n ? `<span class="n num" data-testid="noti-badge">${n}</span>` : ''}</a>${App.bagBtn()}</header><nav class="toptabs hs dark" aria-label="쇼핑 메뉴">${TOP.map(([k, t]) => `<a href="#/${k}" data-testid="top-${k}" ${k === 'home' ? 'aria-current="page"' : ''}><span>${t}${k === 'coupons' && ben ? '<i></i><b class="vh"> 안 읽은 혜택 있음</b>' : ''}</span></a>`).join('')}</nav>`; };
const subHead = (t, vis) => `<header class="sub">${App.backBtn()}${App.homeBtn()}<h1 class="t ${vis === false ? 'vh' : ''}" data-testid="screen-title">${esc(t)}</h1><div class="r"><a class="hi" href="#/search" data-testid="header-search" aria-label="검색">${ic('search', 'w28')}</a>${App.bagBtn()}</div></header>`; App.subHead = subHead;
const tabs = (cur) => `<nav class="tabs" data-testid="bottom-tabs" aria-label="앱 메뉴">${TAB.map(([k, t, i]) => `<a href="#/${k}" data-testid="tab-${k}" ${cur === k ? 'aria-current="page"' : ''}>${ic(i)}<span>${t}</span></a>`).join('')}</nav>`;

App.tabsHtml = tabs;
/* 주소 이동 */
const dec = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
const parse = () => { const h = dec(location.hash || '#/home').replace(/^#\/?/, '').split('?')[0].split('/'); return { name: h[0] || 'home', args: h.slice(1) }; };
let stack = [], pos = {}, cur = '', after = null;
function render(fresh) {
  const r = parse(), f = S[r.name]; let v = f && f(r.args, App.ui); if (v && v.login && !HS.user()) { App.ui.next = location.hash; location.replace('#/login'); return; } if (v && v.redirect) { location.replace(v.redirect); return; }
  if (!v) v = { title: '없는 화면', body: App.empty('페이지를 찾을 수 없습니다', '#/home', '홈으로'), foot: 'tabs' };
  put(head, v.head === 'home' ? homeHead() : v.head === 'none' ? '' : v.head && v.head !== 'sub' ? v.head : subHead(v.title), fresh); put(scroll, v.body, fresh); put(foot, v.foot === 'tabs' ? tabs(v.tab || r.name) : v.foot || '', fresh); scroll.className = v.cls || ''; document.title = (v.title ? v.title + ' · ' : '') + '하늬울'; after = v.after; if (after) after(scroll, fresh);
}
App.render = () => render(false);
function route() { const h = location.hash || '#/home'; if (h === cur) return; if (cur) pos[cur] = scroll.scrollTop; const back = stack[stack.length - 2] === h; if (back) stack.pop(); else stack.push(h); cur = h; App.ui.err = null; App.close(); render(true); scroll.scrollTop = back ? pos[h] || 0 : 0; scroll.dispatchEvent(new Event('scroll')); if (started) scroll.focus({ preventScroll: true }); }
App.go = (h) => { if (location.hash === h) App.render(); else location.hash = h; }; App.back = () => { if (stack.length > 1) history.back(); else location.replace('#/home'); };
addEventListener('hashchange', route);
let queued = false; HS.on(() => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; render(false); if (sheetFn) drawSheet(); }); });

/* 시트·확인 창 */
let sheetFn = null, opener = null, resolve = null;
function drawSheet(fresh) { const s = sheetFn(); if (!s) return App.close(); put(layer, `<button class="scrim" data-act="close" aria-label="닫기" tabindex="-1"></button><section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(s.title)}" tabindex="-1"><div class="hd"><h2>${esc(s.title)}</h2><button class="hi" data-act="close" aria-label="닫기" data-testid="sheet-close">${ic('x')}</button></div><div class="bd">${s.body}</div>${s.foot || ''}</section>`, fresh); }
const inert = (on) => [head, scroll, foot].forEach((e) => { e.inert = on; });
App.sheet = (f) => { const open = !!$('.sheet', layer); if (!layer.firstChild) opener = document.activeElement; sheetFn = typeof f === 'function' ? f : () => f; drawSheet(!open); if (open) return; quietToast(); inert(true); const d = $('.sheet', layer); if (d) d.focus({ preventScroll: true }); };
App.close = () => { if (resolve) { const r = resolve; resolve = null; r(false); } sheetFn = null; if (!layer.firstChild) return; layer.innerHTML = ''; inert(false); if (opener && opener.isConnected) opener.focus({ preventScroll: true }); opener = null; };
App.confirm = (t, o) => new Promise((r) => { o = o || {}; App.close(); opener = document.activeElement; layer.innerHTML = `<div class="scrim"></div><section class="modal" role="alertdialog" aria-modal="true" aria-label="확인"><p>${esc(t)}</p><div><button data-act="close" data-testid="confirm-cancel">${o.cancel || '아니요'}</button><button data-act="yes" data-testid="confirm-ok">${o.ok || '확인'}</button></div></section>`; inert(true); quietToast(); resolve = r; $('[data-act=yes]', layer).focus({ preventScroll: true }); });
/* 알림 막대: 화면 아래에서 위로 올라가며 단추를 가리지 않는 첫 자리에 놓는다 */
function placeToast() { const d = toastEl.firstChild; if (!d) return; const scr = toastEl.parentElement, B = scr.getBoundingClientRect(), k = B.height / scr.offsetHeight || 1, top0 = layer.firstChild ? layer : scr, rs = [...top0.querySelectorAll('button:not(.scrim),.big,.obtn,input,select,.bar,.cbar,.tabs,header')].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.bottom > B.top && r.top < B.bottom); const h = d.offsetHeight, w = d.offsetWidth * k, x1 = B.left + (B.width - w) / 2, x2 = x1 + w; let y = 74; for (let b = 74; b < scr.offsetHeight - h - 60; b += 8) { const lo = B.bottom - b * k, hi = lo - h * k; if (!rs.some((r) => r.left < x2 && r.right > x1 && r.top < lo + 6 && r.bottom > hi - 6)) { y = b; break; } } toastEl.style.cssText = `bottom:${y}px`; }
let tt = 0, tAt = 0; App.toast = (t) => { if (!t) return; clearTimeout(tt); tAt = Date.now(); toastEl.innerHTML = `<div data-testid="toast">${esc(t)}</div>`; placeToast(); setTimeout(placeToast, 50); /* 화면이 바뀐 뒤 한 번 더 */ tt = setTimeout(() => { toastEl.innerHTML = ''; }, 2600); }; /* 시트·확인 창이 열리면 앞서 떠 있던 알림 막대는 지운다(같은 조작에서 띄운 막대는 창 단추를 피해 다시 놓는다) */
const quietToast = () => { if (!toastEl.firstChild) return; if (Date.now() - tAt < 400) { placeToast(); setTimeout(placeToast, 50); return; } clearTimeout(tt); toastEl.innerHTML = ''; };
App.done = (r) => { if (r && r.message) App.toast(r.message); if (r && r.code === 'login') App.need(); return !!(r && r.ok); };
App.need = () => { const u = HS.user(); if (!u) { App.ui.next = location.hash; App.toast('로그인이 필요해요'); App.go('#/login'); } return u; };

/* 입력 칸: 고치면 오류가 바로 사라진다 */
App.fld = (n, label, o) => { o = o || {}; const e = App.ui.err && App.ui.err[n]; return `<div class="fd"><label for="f-${n}">${label}</label><input id="f-${n}" name="${n}" type="${o.type || 'text'}" value="${esc(o.v || '')}" placeholder="${esc(o.ph || '')}" ${o.mode ? `inputmode="${o.mode}"` : ''} autocomplete="${o.ac || 'off'}" data-input="fld" ${o.t ? `data-testid="${o.t}"` : ''} ${e ? `aria-invalid="true" aria-describedby="e-${n}"` : ''}>${e ? `<p class="er" id="e-${n}" data-testid="error-${n}">${esc(e)}</p>` : ''}</div>`; };
App.err = (n) => { const e = App.ui.err && App.ui.err[n]; return e ? `<p class="er" data-testid="error-${n}">${esc(e)}</p>` : ''; };
App.fail = (r) => { App.ui.err = r.errors || {}; App.render(); const x = $('[aria-invalid],.er', scroll); if (x) { x.scrollIntoView({ block: 'center' }); if (x.focus && x.tagName === 'INPUT') x.focus({ preventScroll: true }); } };
INP.fld = (t) => { if (App.ui.err && App.ui.err[t.name]) { delete App.ui.err[t.name]; App.render(); } };
App.form = (el) => Object.fromEntries([...el.querySelectorAll('[name]')].map((i) => [i.name, i.type === 'checkbox' ? i.checked : i.value]));
App.sw = (on, label, attr) => `<button class="sw2" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" ${attr}><i></i></button>`;
ACT.back = App.back; ACT.close = App.close; ACT.yes = () => { const r = resolve; resolve = null; App.close(); r && r(true); }; ACT.go = (e, d) => App.go(d.href);
ACT.wish = (e, d) => { const u = App.need(); if (u) App.done(HS.toggleWish(u.id, d.pid)); };
ACT.logout = async () => { HS.logout(); App.toast('로그아웃했습니다'); App.ui.next = null; App.go('#/login'); };
document.addEventListener('click', (e) => { const t = e.target.closest('[data-act]'); if (!t || t.disabled) return; const f = ACT[t.dataset.act]; if (f) { if (t.tagName === 'A') e.preventDefault(); f(t, t.dataset, e); } });
document.addEventListener('change', (e) => { const t = e.target.closest('[data-change]'); if (t && CHG[t.dataset.change]) CHG[t.dataset.change](t, t.dataset, e); });
document.addEventListener('input', (e) => { const t = e.target.closest('[data-input]'); if (t && INP[t.dataset.input]) INP[t.dataset.input](t, t.dataset, e); });
document.addEventListener('submit', (e) => { e.preventDefault(); const f = ACT[e.target.dataset.submit]; if (f) f(e.target, e.target.dataset, e); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && layer.firstChild) { e.preventDefault(); App.close(); } if (e.key === 'Tab' && layer.firstChild) { const l = [...layer.querySelectorAll('button:not([tabindex="-1"]):not(:disabled),a,input,select')]; const i = l.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); l[l.length - 1].focus(); } else if (!e.shiftKey && i === l.length - 1) { e.preventDefault(); l[0].focus(); } } });

/* 시작: 스플래시 뒤 첫 화면 */
let started = false;
App.start = () => { const s = document.createElement('div'); s.className = 'splash'; s.dataset.testid = 'splash'; s.innerHTML = `<b>HANUIL</b><p>${esc(HS.appCfg().splash)}</p>`; screen.appendChild(s); if (!location.hash || location.hash === '#/' || location.hash === '#') history.replaceState(null, '', '#/home'); route(); started = true; setTimeout(() => { s.classList.add('out'); setTimeout(() => s.remove(), matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 200); }, 800); };
document.addEventListener('DOMContentLoaded', App.start);
})();
