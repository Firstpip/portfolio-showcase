/* 하늬울 공유 데이터·계산·규칙. 앱(index.html)과 관리자(admin.html)가 함께 쓴다. 전역 `HS`. 저장 키 `hanuil.v1`.
 *
 * ── 쓰는 법 ───────────────────────────────────────────────────────────────
 *  읽기 함수는 언제나 최신 값을 돌려준다(돌려받은 객체를 직접 고치지 말 것). 바꾸는 일은 아래 '바꾸기' 함수로만 한다.
 *  HS.on(fn) → 해제 함수. 이 창의 저장과 다른 창의 저장(storage 이벤트) 모두에서 fn({remote:true|false})를 부른다. 화면은 여기서 다시 그린다.
 *  바꾸기 함수의 반환은 {ok:true, message, ...} 또는 {ok:false, errors:{칸:문구}, message, code}. message 는 그대로 알림 막대에 쓸 수 있다.
 *  날짜 'YYYY-MM-DD', 시각까지 'YYYY-MM-DD HH:mm'. 기준 시각은 HS.NOW(2026-12-16 14:20) 고정.
 *
 * ── 상수 ─────────────────────────────────────────────────────────────────
 *  NOW TODAY DATA_START('2025-10-01') · CATS[{id,name,subs,desc,img}] · GRADES[] · ORDER_STATES[] · PAYS[{id,name,app}] · COURIERS[]
 *  NOTI_TYPES[{id,name}] (new restock price benefit event delivery cart) · CLAIM_REASONS{cancel,exchange,return}
 *  ROLES[{id,name,desc,menus[]}] (menus 는 nav-<이름>의 이름) · SOURCES[{id,name,scope}]
 *  TARGET_TYPES[{id,name,options()→[{v,label}]}] 7종 · VARS[{key:'{상품명}',testid:'var-product',label}]
 *  IMAGES[{file,label}] 푸시·상품·프로모션에 고를 수 있는 사진. 경로는 HS.img(file) → 'assets/img/<file>.webp'
 *  LINKS[{v:'#/exhibitions',label}] 푸시 연결 링크 선택지
 *
 * ── 표기 fmt ─────────────────────────────────────────────────────────────
 *  fmt.won(n)'241,100원' · num(n) · pct(a,b,자리=1)'12.3%' 분모 0이면 '—' · date(s)'2026.12.16' · dt(s)'2026.12.16 14:20'
 *  fmt.phone(m)·email(m) 가린 값 · fmt.josa(말,'과/와') → '재킷과' · fmt.delta(now,prev) → {text:'+3.2%',dir:'up|down|same|none'}
 *
 * ── 상품 ─────────────────────────────────────────────────────────────────
 *  products({cat,status,q}?)→[product]  product(id)
 *    product={id,name,cat,sub,price,sale|null,now(실제 판매가),color:{name,hex},img,code,status:'판매중'|'판매 예정'|'판매 중지',openAt,createdAt,sizes:[{s,q}],
 *             off(할인율%),stock(합),mat,desc,care,table,reviews[]}
 *  soldOut(pid,size)  applicants(pid,size)→신청 중인 회원 수  rank('sale'|'view',cat?)→[{product,n}]
 *  search({q,cat,sort:'추천순'|'판매순'|'신상품순'|'낮은 가격순'|'높은 가격순',min?,max?})→[product]
 *  saveProduct(id,{name,price,sale,status,stock:{S:5},desc}) → {…,fired:[{rule,ruleName,sent,reason,counts}]}  message 예 '재입고 알림 23명에게 보냈습니다'
 *  addProduct({name,cat,sub,price,sale,img,color,sizes:[{s,q}],status,openAt}) → {product,fired}   launchProduct(id) → {fired}
 *
 * ── 회원 ─────────────────────────────────────────────────────────────────
 *  members()→1,200명+가입자  member(id)
 *    member={id,name,email,phone,grade,joined,interests[],ch:'앱'|'웹',os|null,firstLogin|null,consent:{marketing,new,restock,price,benefit,event,delivery,cart},
 *            consentHistory:[{at,what,to:true|false,ch}],cart:[{key,pid,size,qty,at,sel}],wish:[{pid,price,at}],coupons:[{iid,cid,at,until,used|null}],
 *            mileage,expiring:{amt,date}|null,restock:[{pid,size,at,sent|null}],addresses[],recent[pid],device}
 *  customers({q,grade,ch:'all'|'web'|'app',consent:'yes'|'no',interest,sort:'joined'|'spent'|'last'|'name',page,size})→{rows,total,page,pages,byCh:{all,web,app}}
 *      rows 는 회원 + {spent,orders,lastBuy,lastSeen}   memberStats(id)→{spent,orders,lastBuy,lastSeen}
 *  setGrade(id,grade)  memberOrders(id)  memberPushes(id)→[{at,title,type,ok,reach,click,read}]  mileageLog(id)→[{at,kind:'적립|지급|사용|소멸|환급',amt,memo}]
 *  revealPhone(id)→{phone}(열람 기록을 남김)  accessLog(memberId?)→[{at,staff,memberId,what}]
 *
 * ── 주문 ─────────────────────────────────────────────────────────────────
 *  orders({ch,state,q,from,to,memberId,page,size}?)→ 인자 없으면 전체 배열(최신순), 있으면 {rows,total,pages,page,sum,byState:{상태:수},byCh:{all,web,app}}
 *  order(id)={id,memberId,ch,at,items:[{pid,name,size,qty,price,amt}],goods,applied:[{cid,name,kind,amount,line}],discount,mileage,ship,total,pay,state,
 *             invoice:{co,no}|null,addr,claim:{type,typeName,reason,items,refund,at,state}|null,refund,push|null}   net(o)=결제−환불
 *  track(id)→{steps:[{name,at,done,cur}],cur,logs:[{at,place,text}]}   claimable(id)→{cancel,exchange,return,why}
 *  placeOrder({memberId,lines,auto,manual,mileage,pay,addressId})→{order} | {ok:false,code:'soldout',line,message}
 *  claim(orderId,{type,reason,items:[{i,qty,toSize}]})→{refund}   refundOf(orderId,items)
 *  saveOrder(id,{state,invoice:{co,no}}) 상태가 바뀌면 배송 알림   approveClaim(id)
 *
 * ── 쿠폰·마일리지 ─────────────────────────────────────────────────────────
 *  coupons()→정의[{id,name,kind:'item'|'cart'|'solo',appOnly,type:'rate'|'amount',value,max,min,cats,from,to,issue:'download'|'auto'|'admin',on}]  coupon(id)  couponText(c)
 *  held(memberId)→[{…보유,coupon,left(남은 일수),state:'사용 가능'|'사용 완료'|'만료'}]   gettable(memberId)→[coupon]
 *  quote({memberId,lines:[{key,pid,size,qty}],auto,manual:{items:{key:cid},cart:cid},mileage,ch:'app'})
 *      →{goods,applied,itemDiscount,cartDiscount,discount,mileage,maxMileage,ship,total,combos,next:{total,applied,diff}|null,unusable:[{cid,coupon,reason}],usable:[cid]}
 *  couponPrice(memberId,pid)→{price,applied}
 *  issueCoupon(cid,memberId,via?)  중복이면 {ok:false,code:'dup',message:'이미 받은 쿠폰이에요'}   issueCouponTo(cid,conds)→{issued,dup,fired}
 *  addCoupon({name,kind,appOnly,type,value,max,min,cats,from,to,issue})  setCouponOn(id,bool)  couponUse()→[{coupon,issued,used,rate}] 전체 기간
 *  giveMileage(memberId,amount,memo,expires?)   mileageGivings()→관리자 지급 기록
 *
 * ── 푸시 ─────────────────────────────────────────────────────────────────
 *  audience(conds,{dedupe,title,link,type})→{matched,noapp,refused,limited,dup,sent,ids}  matched−noapp−refused−limited−dup=sent. dup 은 최근 24시간에 제목과 연결 화면(link)이 모두 같은 푸시를 받은 회원. conds=[{type,value}] 모두 만족
 *  pushes({state,q,kind}?)→[{id,kind:'manual'|'auto'|'test',ruleId,type,title,body,img,link,at,state:'예약'|'발송 완료'|'취소됨',conds,dedupe,counts,sent,ok,fail,reach,click,buy,revenue,live}]  push(id)
 *  checkPush(draft,{date,time}?)→errors   sendPush({title,body,img,link,type,conds,dedupe},'now'|'later'|'test',{date,time})→{push,counts}
 *      금지 시간이면 {ok:false,code:'quiet',next:'2026-12-17 08:00'}   updatePush(id,patch)  cancelPush(id)
 *  limits()→{count,from,to}  saveLimits({count,from,to})
 *
 * ── 자동화 ───────────────────────────────────────────────────────────────
 *  rules()→7개 [{id,name,on,type,ad,delay,repeat,target,exclude[],min?,title,body,img,history:[{at,staff,text}]}]  rule(id)
 *  RULE_META[id]={when,delayLabel,delayUnit,timed(지금 조건 확인 가능),repeats[{v,label}],targets[{v,label}],excludes[{v,label}],vars[]}
 *  ruleSentence(rule)  ruleSent30(id)  toggleRule(id,on)  saveRule(id,patch)→errors 가능  render(text,ctx)  sampleCtx(ruleId)→미리보기 변수 값(+img)
 *  rulePreview(id,draft?)→audience 와 같은 다섯 값(지금 대상)   runRule(id)→{sent,counts,reason} (cart·expire·mileage)   autoLog(ruleId?)→[{at,ruleId,text,sent}]
 *      자동화의 dup 은 '이미 보냄'(counts.done=true, 그중 주기가 남아 다음 때를 기다리는 수 counts.later): 규칙·회원·대상(쿠폰·소멸분·상품·옵션·장바구니 상품)별 발송 기록(샘플 알림·오늘 자동 발송 포함)이 주기(repeat) 횟수에 이른 회원.
 *      두 번째부터는 주기 이름대로(장바구니: 지난 알림 뒤 발송 시점만큼, 쿠폰: 만료 전날, 마일리지: 소멸 7일 전, 같은 날 두 번 없음)
 *
 * ── 성과 ─────────────────────────────────────────────────────────────────
 *  range('7'|'30'|'90'|'custom',{from,to})→{from,to,days}   compare(range,'prev'|'year'|'none')→{from,to,days}|null(비교 자료 없음이면 {missing:true})
 *  stats.perf(r)→{sent,ok,fail,reach,click,buy,revenue,consent:{app,yes,no},series:[{date,sent,ok,fail,reach,click,buy,revenue,yes,app}]}
 *  stats.campaigns(r)→[{id,title,kind,type,at,sent,ok,reach,click,buy,revenue}] (자동화는 규칙별 한 줄)
 *  stats.retention(r)→{buyers,repeat,restock:{sent,click,buy,revenue},install,storeVisit,members,appMembers,web:{orders,revenue},app:{…},total:{…},issued,used,
 *                       coupons:[{coupon,issued,used}],series:[{date,web,app,total,orders,install,storeVisit,issued,used,buyers,repeat}]}
 *  stats.behavior(r,'ga4'|'firebase'|'naver')→{pv,visitor,new,return,session,bounce,inflow:[{path,session,order}],funnel:[{name,n}],active:{day,week,month},
 *                       series:[{date,pv,visitor,new,return,session,bounce,view,cart,buy,day,week,month}],cohort:[{from,to,size,keep:[수|null]}]}
 *
 * ── 운영 ─────────────────────────────────────────────────────────────────
 *  promos({kind:'exhibition'|'event',ch:'app'|'web',when:'now'|'past'}?)→[{id,kind,title,desc,img,from,to,channel:'all'|'app'|'web',pids,body,state:'진행 중'|'예정'|'종료'}]  promo(id)
 *  addPromo(data)  savePromo(id,patch)  joinEvent(memberId,id)  joined(memberId,id)
 *  appCfg()→{firstCoupon,firstCouponId,latest,notes[],notice,splash}  saveAppCfg(patch)   device()→{version,later}
 *  staff()→[{id,name,email,role}]  addStaff({name,email,role})  setRole(id,role)  removeStaff(id)  adminUser()→staff|null  adminLogin(email,pw)  adminSwitch(id)  adminLogout()  can(menu)
 *  syncItems()→8개[{id,name,at,result,count}]  syncRun()  syncLog()→[{at,item,text,result:'정상'|'막음'}]  syncMember(id)→[{name,web,app,match,ch,at}]  sources()→[{id,name,connected,at}]  checkSource(id)
 *
 * ── 앱 계정 ──────────────────────────────────────────────────────────────
 *  user()→member|null  login(email,pw)  social('kakao'|'naver'|'apple')→{first,couponMessage}  logout()  signup({name,email,password,phone,agree,marketing,interests})  otherDevice()
 *  addCart(mid,pid,size,qty)  setCart(mid,key,{qty,size,sel})  selectAll(mid,bool)  removeCart(mid,keys)  cartView(mid)→{lines:[{…,product,amt,sold,left}],goods,count,selected,allSel}
 *  toggleWish(mid,pid)→{on}  wishView(mid)→[{product,was,now,drop,at}]  addRecent(mid,pid)  setInterests(mid,ids)  applyRestock(mid,pid,size)  cancelRestock(mid,pid,size)
 *  setConsent(mid,{키:bool},ch)  saveAddress(mid,addr)  removeAddress(mid,id)  recommend(mid,'interest'|'order'|'recent'|'wish')→[{product,text}]
 *  notis(mid,type?)→최신순  unread(mid,type?)  openNoti(id)→link  readAll(mid,type?)
 *  checkout()→{src,lines,auto,manual,mileage,pay,addressId}|null  setCheckout(obj|null)   addSearch(q)  searches()→{recent[],popular[{q,products}]}
 *  updateApp()  laterUpdate()   reset()
 *  그 밖: isWish(mid,pid) hasRestock(mid,pid,size) condText(쿠폰) condLabel(조건) titleOf(주문) qty(pid,size) removeSearch(q) catName(id) dayStr(n) toDay(s)
 *  시작 비밀번호: 앱 회원과 관리자 직원 모두 hanuil2026! · 앱 jiwoo.han@hanuil.example · 관리자 seojin.yun@hanuil.example
 */
(function (root) {
'use strict';
const KEY = 'hanuil.v1', VER = 1;
const DATA_START = '2025-10-01', TODAY = '2026-12-16', NOW = '2026-12-16 14:20', TIME = '14:20';
const MS = 864e5, T0 = Date.UTC(2025, 9, 1);
const toDay = (s) => Math.round((Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) - T0) / MS);
const p2 = (n) => String(n).padStart(2, '0');
const dayStr = (d) => { const x = new Date(T0 + d * MS); return x.getUTCFullYear() + '-' + p2(x.getUTCMonth() + 1) + '-' + p2(x.getUTCDate()); };
const LAST = toDay(TODAY), DAYS = LAST + 1;
const addMin = (s, m) => { const x = new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13), +s.slice(14, 16)) + m * 6e4); return x.toISOString().slice(0, 16).replace('T', ' '); };
const hoursAgo = (s) => (Date.UTC(2026, 11, 16, 14, 20) - Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13) || 0, +s.slice(14, 16) || 0)) / 36e5;
const daysTo = (d) => toDay(d) - LAST;
/* 씨앗 난수 */
const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const h2 = (a, b) => { let t = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(b + 0x7F4A7C15 | 0, 0xC2B2AE35); t ^= t >>> 15; t = Math.imul(t, 0x2C1B3C6D); t ^= t >>> 12; t = Math.imul(t, 0x297A2D39); t ^= t >>> 15; return (t >>> 0) / 4294967296; };
const strH = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) | 0; return h; };
const clone = (o) => JSON.parse(JSON.stringify(o));
const sum = (a, f) => a.reduce((x, y) => x + f(y), 0);

/* ───────── 상수 ───────── */
const CATS = [
  { id: 'outer', name: '아우터', img: 'p-puffer', subs: ['코트', '패딩', '재킷'], desc: '한겨울 기온에 맞춘 울 코트와 가벼운 충전재 패딩' },
  { id: 'knit', name: '니트', img: 'p-cardigan', subs: ['터틀넥', '카디건'], desc: '겹쳐 입기 좋은 두께의 램스울과 케이블 조직' },
  { id: 'shirt', name: '셔츠·블라우스', img: 'p-blouse', subs: ['셔츠', '블라우스'], desc: '니트 안에 받쳐 입는 옥스퍼드와 새틴' },
  { id: 'pants', name: '팬츠', img: 'p-denim', subs: ['슬랙스', '데님'], desc: '허리는 맞고 밑단은 여유 있는 두 가지 실루엣' },
  { id: 'skirt', name: '스커트·원피스', img: 'p-pleats', subs: ['스커트', '원피스'], desc: '무릎 아래로 떨어지는 길이의 스커트와 원피스' },
  { id: 'acc', name: '가방·신발·소품', img: 'p-boots', subs: ['가방', '신발', '머플러'], desc: '매일 드는 가방, 비 오는 날 신는 부츠' }
];
const catName = (id) => (CATS.find((c) => c.id === id) || {}).name || '';
const GRADES = ['WELCOME', 'SILVER', 'GOLD', 'VIP'], EARN = { WELCOME: .01, SILVER: .015, GOLD: .02, VIP: .03 };
const ORDER_STATES = ['출고 대기', '배송 중', '배송 완료', '취소 완료', '교환 신청', '교환 완료', '반품 신청', '반품 완료'];
const PAYS = [{ id: 'card', name: '신용·체크카드' }, { id: 'kakaopay', name: '카카오페이', app: true }, { id: 'naverpay', name: '네이버페이', app: true }, { id: 'tosspay', name: '토스페이', app: true }];
const COURIERS = ['한길택배', '새벽길로지스'];
const NOTI_TYPES = [{ id: 'new', name: '신상품' }, { id: 'restock', name: '재입고' }, { id: 'price', name: '가격 변동' }, { id: 'benefit', name: '혜택' }, { id: 'event', name: '이벤트' }, { id: 'delivery', name: '배송' }, { id: 'cart', name: '장바구니' }];
const CLAIM_REASONS = { cancel: ['단순 변심', '사이즈를 잘못 선택함', '다른 상품으로 다시 주문'], exchange: ['사이즈가 작음', '사이즈가 큼', '상품에 이상이 있음'], return: ['단순 변심', '화면과 색이 다름', '사이즈가 맞지 않음', '상품에 이상이 있음'] };
const CLAIM_NAME = { cancel: '취소', exchange: '교환', return: '반품' };
const ALLM = ['performance', 'retention', 'behavior', 'push', 'automation', 'customers', 'products', 'orders', 'benefits', 'promotions', 'app', 'sync', 'roles'];
const ROLES = [
  { id: 'owner', name: '최고 관리자', desc: '모든 메뉴와 직원 권한', menus: ALLM },
  { id: 'marketing', name: '마케팅', desc: '성과, 푸시, 자동화, 혜택, 프로모션', menus: ['performance', 'retention', 'behavior', 'push', 'automation', 'customers', 'benefits', 'promotions', 'app'] },
  { id: 'product', name: '상품 운영', desc: '상품, 재고, 주문, 동기화', menus: ['products', 'orders', 'promotions', 'sync'] },
  { id: 'cs', name: '상담', desc: '고객과 주문 조회·처리', menus: ['customers', 'orders', 'benefits'] }
];
const SOURCES = [{ id: 'ga4', name: 'GA4', scope: '웹 + 앱' }, { id: 'firebase', name: 'Firebase Analytics', scope: '앱' }, { id: 'naver', name: '네이버 애널리틱스', scope: '웹' }];
const IMAGES = [['home-coat', '카멜 코트 화보'], ['home-knit', '네이비 카디건 화보'], ['exh-gift', '머플러와 선물 상자'], ['exh-tailor', '울 슬랙스 화보'], ['event-snow', '눈 오는 거리'], ['event-care', '접어 둔 니트'], ['recommend-look', '니트와 슬랙스 화보'],
  ['p-coat', '카멜 울 롱 코트'], ['p-puffer', '블랙 퀼팅 숏 패딩'], ['p-tweed', '아이보리 트위드 재킷'], ['p-cable', '오트밀 케이블 니트'], ['p-cardigan', '네이비 카디건'], ['p-oxford', '옥스퍼드 셔츠'], ['p-blouse', '크림 블라우스'], ['p-slacks', '차콜 슬랙스'], ['p-denim', '인디고 데님'], ['p-pleats', '플리츠 스커트'], ['p-dress', '버건디 원피스'], ['p-bag', '토프 버킷백'], ['p-boots', '첼시 부츠'], ['p-scarf', '딥그린 머플러']].map(([file, label]) => ({ file, label }));
const img = (f) => !f ? '' : /^(data:|assets\/)/.test(f) ? f : 'assets/img/' + f + '.webp';
const VARS = [{ key: '{상품명}', testid: 'var-product', label: '상품명' }, { key: '{고객명}', testid: 'var-customer', label: '고객명' }, { key: '{쿠폰명}', testid: 'var-coupon', label: '쿠폰명' }, { key: '{만료일}', testid: 'var-expire', label: '만료일' }];

/* ───────── 상품 씨앗 ───────── */
const S3 = (a, b, c) => [{ s: 'S', q: a }, { s: 'M', q: b }, { s: 'L', q: c }], F1 = (q) => [{ s: 'FREE', q }];
const P = (id, name, cat, sub, price, color, hex, im, code, sizes, w, views, createdAt, o) => Object.assign({ id, name, cat, sub, price, sale: null, color: { name: color, hex }, img: im, code, sizes, w, views, createdAt, openAt: createdAt, status: '판매중' }, o);
const seedProducts = () => [
  P('camel-coat', '카멜 울 롱 코트', 'outer', '코트', 389000, '카멜', '#b98a55', 'p-coat', 'HNO26W101', S3(6, 9, 4), 7, 5120, '2026-10-08'),
  P('quilted-puffer', '블랙 퀼팅 숏 패딩', 'outer', '패딩', 259000, '블랙', '#1d1d1f', 'p-puffer', 'HNO26W114', S3(11, 14, 8), 11, 4380, '2026-11-05'),
  P('tweed-jacket', '아이보리 트위드 재킷', 'outer', '재킷', 298000, '아이보리', '#ece5d3', 'p-tweed', 'HNO26W122', S3(0, 3, 7), 8, 6240, '2026-11-19'),
  P('cable-knit', '오트밀 케이블 터틀넥 니트', 'knit', '터틀넥', 139000, '오트밀', '#c9b08c', 'p-cable', 'HNK26W203', S3(13, 18, 9), 14, 5870, '2026-10-15'),
  P('lambswool-cardigan', '네이비 램스울 카디건', 'knit', '카디건', 149000, '네이비', '#1e2547', 'p-cardigan', 'HNK26W211', S3(5, 0, 6), 9, 3410, '2026-10-15'),
  P('oxford-shirt', '스카이블루 옥스퍼드 셔츠', 'shirt', '셔츠', 89000, '스카이블루', '#bfd5ea', 'p-oxford', 'HNB26F305', S3(16, 22, 15), 10, 2860, '2026-09-03'),
  P('satin-blouse', '크림 새틴 블라우스', 'shirt', '블라우스', 109000, '크림', '#f0e8cf', 'p-blouse', 'HNB26F318', S3(8, 12, 5), 6, 2390, '2026-09-17', { sale: 98100 }),
  P('wool-slacks', '차콜 와이드 울 슬랙스', 'pants', '슬랙스', 158000, '차콜', '#4c4d50', 'p-slacks', 'HNP26W402', S3(10, 13, 7), 12, 4020, '2026-10-22'),
  P('indigo-denim', '인디고 스트레이트 데님', 'pants', '데님', 119000, '인디고', '#232d4b', 'p-denim', 'HNP26F409', S3(14, 17, 11), 8, 2710, '2026-09-10'),
  P('pleats-skirt', '그레이 플리츠 미디 스커트', 'skirt', '스커트', 128000, '그레이', '#85868b', 'p-pleats', 'HNS26W501', S3(9, 8, 4), 6, 2240, '2026-11-12'),
  P('knit-dress', '버건디 니트 원피스', 'skirt', '원피스', 189000, '버건디', '#5a1a2b', 'p-dress', 'HNS26W513', S3(12, 15, 8), 0, 1930, '2026-12-11', { status: '판매 예정', openAt: '2026-12-18' }),
  P('bucket-bag', '토프 레더 버킷백', 'acc', '가방', 219000, '토프', '#8f7f70', 'p-bag', 'HNA26W602', F1(9), 7, 4760, '2026-11-26'),
  P('chelsea-boots', '브라운 레더 첼시 부츠', 'acc', '신발', 239000, '브라운', '#4a2319', 'p-boots', 'HNA26W611', [{ s: '240', q: 6 }, { s: '250', q: 1 }, { s: '260', q: 4 }], 5, 3150, '2026-11-26'),
  P('wool-scarf', '딥그린 울 머플러', 'acc', '머플러', 79000, '딥그린', '#173d2c', 'p-scarf', 'HNA26W620', F1(21), 10, 2980, '2026-12-03')
];
const R = (stars, who, size, at, text) => ({ stars, who, size, at, text });
/* 바뀌지 않는 상세 설명 */
const PX = {
  'camel-coat': { mat: '울 90%, 캐시미어 10%', desc: '한 줄 단추에 노치 칼라를 단 롱 코트입니다. 어깨는 자연스럽게 떨어지고 무릎 아래까지 덮습니다.', care: '드라이클리닝', reviews: [R(5, '김**', 'M', '2026-12-04', '키 165에 M 입었는데 종아리 중간까지 와요. 안에 니트 두 겹 입어도 팔이 안 낍니다.'), R(4, '오**', 'S', '2026-11-21', '색이 사진보다 아주 조금 진해요. 무게는 있는 편.')] },
  'quilted-puffer': { mat: '겉감 나일론 100%, 충전재 재생 폴리에스터 100%', desc: '허리선에서 끝나는 짧은 패딩입니다. 목을 세워 잠그면 머플러 없이도 바람을 막아 줍니다.', care: '30℃ 손세탁', reviews: [R(5, '박**', 'L', '2026-12-09', '출퇴근용으로 샀어요. 지하철에서 덥지 않을 정도로 가볍습니다.'), R(5, '정**', 'M', '2026-11-30', '지퍼가 부드러워요.'), R(3, '최**', 'S', '2026-11-18', '생각보다 길이가 짧아서 긴 상의랑은 안 어울려요.')] },
  'tweed-jacket': { mat: '면 46%, 울 32%, 폴리에스터 22%', desc: '둥근 목선에 단추 네 개를 단 짧은 재킷입니다. 안감이 매끄러워 블라우스 위에 걸쳐도 밀리지 않습니다.', care: '드라이클리닝', reviews: [R(5, '윤**', 'S', '2026-12-07', '하객룩으로 입고 데님이랑도 입어요. S는 금방 빠지더라고요.'), R(4, '한**', 'M', '2026-12-01', '실밥이 하나 나와 있었는데 교환까지 할 정도는 아니었어요.')] },
  'cable-knit': { mat: '울 70%, 나일론 30%', desc: '굵은 케이블을 앞뒤로 넣은 터틀넥 니트입니다. 목은 한 번 접어 입는 높이입니다.', care: '울 세제 손세탁', reviews: [R(5, '이**', 'M', '2026-12-10', '목이 안 따가워요. 접으면 턱 바로 아래까지 옵니다.'), R(4, '장**', 'L', '2026-11-27', '넉넉하게 입으려고 L로 갔더니 소매가 손등을 덮네요.')] },
  'lambswool-cardigan': { mat: '램스울 100%', desc: '깊은 브이넥에 단추 다섯 개를 단 카디건입니다. 셔츠 위에 단독으로 입거나 코트 안에 겹쳐 입습니다.', care: '울 세제 손세탁', reviews: [R(5, '임**', 'S', '2026-11-25', '남편이랑 같이 입어요.'), R(4, '강**', 'M', '2026-11-14', '보풀은 조금 생깁니다. 브러시로 정리하면 괜찮아요.')] },
  'oxford-shirt': { mat: '면 100%', desc: '도톰한 옥스퍼드 원단의 단추 깃 셔츠입니다. 빨수록 부드러워집니다.', care: '40℃ 세탁기', reviews: [R(5, '신**', 'M', '2026-11-29', '다림질 안 해도 크게 안 구겨져요.'), R(5, '서**', 'L', '2026-10-31', '두 번째 구매.')] },
  'satin-blouse': { mat: '폴리에스터 94%, 폴리우레탄 6%', desc: '목에서 묶는 얇은 끈이 달린 새틴 블라우스입니다. 끈을 풀면 브이넥으로 입을 수 있습니다.', care: '30℃ 손세탁', reviews: [R(4, '황**', 'S', '2026-11-22', '살짝 비쳐서 안에 누드톤 입었어요. 광택은 은은합니다.'), R(5, '안**', 'M', '2026-11-03', '리본 길이가 적당해요.')] },
  'wool-slacks': { mat: '울 98%, 폴리우레탄 2%', desc: '앞주름 두 개로 폭을 낸 와이드 슬랙스입니다. 허리 안쪽에 밴드를 넣어 앉았을 때 편합니다.', care: '드라이클리닝', reviews: [R(5, '송**', 'S', '2026-12-08', '160인데 수선 없이 굽 3cm 신으면 맞아요.'), R(4, '전**', 'M', '2026-11-26', '먼지가 좀 붙는 편이라 돌돌이 필수예요.')] },
  'indigo-denim': { mat: '면 99%, 폴리우레탄 1%', desc: '허벅지부터 밑단까지 일자로 떨어지는 생지 느낌의 데님입니다.', care: '찬물 단독 세탁', reviews: [R(4, '홍**', 'M', '2026-11-19', '처음 두 번은 물 빠짐 있어요. 핏은 마음에 듭니다.')] },
  'pleats-skirt': { mat: '폴리에스터 68%, 레이온 29%, 폴리우레탄 3%', desc: '허리부터 좁게 주름을 잡은 미디 스커트입니다. 의자에 오래 앉아도 주름이 남습니다.', care: '30℃ 손세탁', reviews: [R(5, '문**', 'S', '2026-12-02', '부츠랑 입으려고 샀는데 길이가 딱이에요.'), R(4, '배**', 'M', '2026-11-24', '허리가 정사이즈보다 조금 작아요.')] },
  'knit-dress': { mat: '울 60%, 비스코스 40%', desc: '허리선을 살짝 잡은 긴 소매 니트 원피스입니다. 안감이 있어 한 장으로 입어도 비치지 않습니다.', care: '울 세제 손세탁', reviews: [] },
  'bucket-bag': { mat: '소가죽 100%', desc: '손잡이를 어깨에 걸 수 있는 길이로 만든 버킷백입니다. 13인치 노트북은 들어가지 않습니다.', care: '마른 천으로 닦기', reviews: [R(5, '조**', 'FREE', '2026-12-11', '장지갑, 텀블러, 파우치 넣고도 남아요.'), R(4, '유**', 'FREE', '2026-12-05', '가죽이 부드러운 대신 내려놓으면 옆으로 조금 기웁니다.')] },
  'chelsea-boots': { mat: '겉가죽 소가죽, 밑창 고무', desc: '발목 양옆에 밴드를 넣은 첼시 부츠입니다. 굽 높이는 3cm입니다.', care: '가죽 크림으로 관리', reviews: [R(5, '권**', '240', '2026-12-06', '발볼 넓은 편인데 정사이즈로 편해요.'), R(4, '남**', '260', '2026-11-30', '첫 주는 뒤꿈치가 조금 쓸렸어요.')] },
  'wool-scarf': { mat: '울 100%', desc: '길이 190cm, 폭 35cm의 술 달린 머플러입니다. 두 번 감아도 앞이 허전하지 않습니다.', care: '드라이클리닝', reviews: [R(5, '노**', 'FREE', '2026-12-12', '아버지 선물로 골랐는데 색이 무난해서 좋아하세요.'), R(5, '하**', 'FREE', '2026-12-08', '폭이 넓어서 무릎담요로도 써요.')] }
};
const TABLES = {
  outer: [['', '어깨', '가슴', '총장'], ['S', '40', '98', '112'], ['M', '41.5', '102', '114'], ['L', '43', '106', '116']], short: [['', '어깨', '가슴', '총장'], ['S', '39', '96', '54'], ['M', '40.5', '100', '55.5'], ['L', '42', '104', '57']],
  knit: [['', '어깨', '가슴', '총장'], ['S', '43', '100', '58'], ['M', '45', '104', '60'], ['L', '47', '108', '62']], shirt: [['', '어깨', '가슴', '총장'], ['S', '41', '98', '68'], ['M', '42.5', '102', '70'], ['L', '44', '106', '72']],
  pants: [['', '허리', '엉덩이', '총장'], ['S', '66', '96', '101'], ['M', '70', '100', '102'], ['L', '74', '104', '103']], skirt: [['', '허리', '엉덩이', '총장'], ['S', '64', '94', '78'], ['M', '68', '98', '79'], ['L', '72', '102', '80']],
  '원피스': [['', '어깨', '가슴', '총장'], ['S', '37', '88', '116'], ['M', '38.5', '92', '118'], ['L', '40', '96', '120']], '가방': [['', '가로', '세로', '바닥 폭'], ['FREE', '24', '26', '15']],
  '신발': [['', '굽', '발목 높이', '발볼'], ['240', '3', '15', '9.2'], ['250', '3', '15.5', '9.5'], ['260', '3', '16', '9.8']], '머플러': [['', '길이', '폭', '술'], ['FREE', '190', '35', '8']]
};
const tableOf = (p) => TABLES[p.sub] || (['패딩', '재킷'].includes(p.sub) ? TABLES.short : TABLES[p.cat]) || null;

/* ───────── 쿠폰·프로모션·규칙 씨앗 ───────── */
const C = (id, name, kind, type, value, max, min, cats, o) => Object.assign({ id, name, kind, type, value, max, min, cats, appOnly: false, from: '2026-11-01', to: '2026-12-31', issue: 'download', on: true }, o);
const seedCoupons = () => [
  C('c-app-first', '앱 첫 로그인 15%', 'cart', 'rate', 15, 30000, 100000, null, { appOnly: true, issue: 'auto', from: '2025-10-01', to: '2027-01-31' }),
  C('c-web-20k', '웹·앱 2만 원', 'cart', 'amount', 20000, null, 200000, null, { from: '2025-10-01' }),
  C('c-knit-10', '니트 10%', 'item', 'rate', 10, null, 0, ['knit'], { from: '2025-10-01' }),
  C('c-pants-12k', '팬츠 12,000원', 'item', 'amount', 12000, null, 150000, ['pants'], { from: '2025-10-01' }),
  C('c-outer-10', '아우터 10%', 'item', 'rate', 10, null, 200000, ['outer'], { from: '2025-10-01' }),
  C('c-solo-18', '겨울 단독 18%', 'solo', 'rate', 18, 60000, 0, null, { from: '2026-12-01', to: '2026-12-19' }),
  C('c-acc-8k', '앱 전용 소품 8,000원', 'item', 'amount', 8000, null, 70000, ['acc'], { appOnly: true, from: '2026-12-01' })
];
const seedPromos = () => [
  { id: 'gift', kind: 'exhibition', title: '연말에 건네기 좋은 것', desc: '머플러, 가방, 그리고 포장까지', img: 'exh-gift', from: '2026-12-10', to: '2026-12-31', channel: 'all', pids: ['wool-scarf', 'bucket-bag', 'cable-knit', 'chelsea-boots'], body: '10만 원 이상 주문하면 선물 상자에 담아 보내 드립니다. 12월 22일 오후 2시 전 주문까지 성탄절 전에 도착합니다.' },
  { id: 'tailor', kind: 'exhibition', title: '울 슬랙스와 옥스퍼드', desc: '출근길에 바로 입는 두 벌 조합', img: 'exh-tailor', from: '2026-12-01', to: '2027-01-15', channel: 'all', pids: ['wool-slacks', 'oxford-shirt', 'satin-blouse', 'pleats-skirt'], body: '위아래를 한 벌씩만 바꿔도 다르게 보이는 조합을 골랐습니다.' },
  { id: 'web-knit', kind: 'exhibition', title: '니트 예약 주문', desc: '웹에서만 받는 추가 생산 예약', img: 'home-knit', from: '2026-12-05', to: '2026-12-28', channel: 'web', pids: ['lambswool-cardigan', 'cable-knit'], body: '' },
  { id: 'coat-early', kind: 'exhibition', title: '먼저 보는 겨울 코트', desc: '10월에 나온 울 코트 이야기', img: 'home-coat', from: '2026-10-08', to: '2026-11-15', channel: 'all', pids: ['camel-coat'], body: '울 90%에 캐시미어를 섞은 원단으로 만든 첫 코트입니다.' },
  { id: 'snow', kind: 'event', title: '첫눈 오는 날, 패딩 한 벌', desc: '하루 한 번 출석하고 응모하세요', img: 'event-snow', from: '2026-12-08', to: '2026-12-27', channel: 'all', pids: ['quilted-puffer'], body: '참여한 분 가운데 5명에게 블랙 퀼팅 숏 패딩을 드립니다. 발표는 12월 30일 알림함으로 합니다.', prize: 'draw' },
  { id: 'care', kind: 'event', title: '니트 오래 입는 법 배우기', desc: '보관법 읽고 마일리지 1,000원 받기', img: 'event-care', from: '2026-12-01', to: '2026-12-31', channel: 'app', pids: ['cable-knit', 'lambswool-cardigan'], body: '세탁, 건조, 보관 세 단계를 읽고 참여하면 마일리지 1,000원을 바로 드립니다.', prize: 'mileage' },
  { id: 'denim-fit', kind: 'event', title: '데님 길이 투표', desc: '다음 시즌 밑단 길이를 골라 주세요', img: 'p-denim', from: '2026-10-20', to: '2026-11-10', channel: 'all', pids: ['indigo-denim'], body: '1,284명이 참여했고 101cm가 가장 많은 표를 받았습니다.', prize: 'vote' }
];
const seedRules = () => [
  { id: 'new', name: '신상품', on: true, type: 'new', ad: true, delay: 0, repeat: '1', target: 'interest', exclude: ['bought'], title: '새로 나온 {상품명}', body: '{고객명}님이 고른 분류에 신상품이 들어왔어요. 사이즈가 모두 있을 때 확인해 보세요.', img: 'product' },
  { id: 'restock', name: '재입고', on: true, type: 'restock', ad: false, delay: 0, repeat: '1', target: 'option', exclude: ['bought'], title: '{상품명} 재입고', body: '기다리던 {옵션} 사이즈가 다시 들어왔어요.', img: 'product' },
  { id: 'price', name: '가격 변동', on: true, type: 'price', ad: false, delay: 0, repeat: '1', target: 'wish', exclude: ['small'], min: 5, title: '찜한 {상품명} 가격이 내려갔어요', body: '{이전가격} → {현재가격}', img: 'product' },
  { id: 'coupon', name: '쿠폰 발급', on: true, type: 'benefit', ad: false, delay: 0, repeat: '1', target: 'received', exclude: [], title: '{쿠폰명} 쿠폰이 도착했어요', body: '{만료일}까지 쓸 수 있어요.', img: 'none' },
  { id: 'expire', name: '쿠폰 만료', on: true, type: 'benefit', ad: false, delay: 3, repeat: '1', target: 'unused', exclude: ['used'], title: '{쿠폰명} 쿠폰이 곧 만료돼요', body: '{고객명}님, {만료일}까지만 쓸 수 있어요.', img: 'none' },
  { id: 'mileage', name: '마일리지 소멸', on: true, type: 'benefit', ad: false, delay: 30, repeat: '1', target: 'expiring', exclude: ['zero'], title: '사라지는 마일리지 {마일리지}', body: '{만료일}에 소멸돼요. 다음 주문에서 먼저 써 보세요.', img: 'none' },
  { id: 'cart', name: '장바구니', on: true, type: 'cart', ad: true, delay: 24, repeat: '2', target: 'hascart', exclude: ['bought', 'deleted', 'soldout'], title: '장바구니에 {상품명}이 남아 있어요', body: '{고객명}님이 담은 사이즈는 아직 살 수 있어요.', img: 'product' }
].map((r) => Object.assign(r, { history: [{ at: '2026-11-02 10:12', staff: '윤서진', text: '규칙을 만들고 켰습니다' }] }));
const one = [{ v: '1', label: '한 번만' }];
const RULE_META = {
  new: { when: '관심 분류의 상품이 판매를 시작하면', delayLabel: '판매 시작 뒤', delayUnit: '시간', repeats: one, targets: [{ v: 'interest', label: '그 분류를 관심으로 고른 회원' }, { v: 'interest30', label: '그중 최근 30일 안에 접속한 회원' }], excludes: [{ v: 'bought', label: '그 상품을 이미 산 회원' }], vars: ['{상품명}', '{고객명}'] },
  restock: { when: '품절이던 옵션에 재고가 들어오면', delayLabel: '재고 저장 뒤', delayUnit: '시간', repeats: one, targets: [{ v: 'option', label: '그 옵션을 신청한 회원' }, { v: 'product', label: '같은 상품을 신청한 회원 모두' }], excludes: [{ v: 'bought', label: '그 상품을 이미 산 회원' }], vars: ['{상품명}', '{고객명}', '{옵션}'] },
  price: { when: '찜한 상품의 판매가가 내려가면', delayLabel: '가격 저장 뒤', delayUnit: '시간', repeats: one, targets: [{ v: 'wish', label: '그 상품을 찜한 회원' }, { v: 'wishcart', label: '찜했거나 장바구니에 담은 회원' }], excludes: [{ v: 'small', label: '인하율이 기준보다 작은 경우' }, { v: 'bought', label: '그 상품을 이미 산 회원' }], extra: { key: 'min', label: '인하율 기준', unit: '%' }, vars: ['{상품명}', '{고객명}', '{이전가격}', '{현재가격}'] },
  coupon: { when: '쿠폰이 발급되면', delayLabel: '발급 뒤', delayUnit: '시간', repeats: one, targets: [{ v: 'received', label: '쿠폰을 받은 회원' }, { v: 'received30', label: '그중 최근 30일 안에 접속한 회원' }], excludes: [{ v: 'appfirst', label: '앱 첫 로그인 쿠폰' }], vars: ['{쿠폰명}', '{고객명}', '{만료일}'] },
  expire: { when: '쓰지 않은 쿠폰의 만료일이 다가오면', delayLabel: '만료 전', delayUnit: '일', timed: true, repeats: [{ v: '1', label: '한 번만' }, { v: '2', label: '두 번(만료 전날 한 번 더)' }], targets: [{ v: 'unused', label: '쓰지 않은 쿠폰이 있는 회원' }, { v: 'unusedtop', label: '그중 GOLD·VIP 회원' }], excludes: [{ v: 'used', label: '이미 쓴 쿠폰' }], vars: ['{쿠폰명}', '{고객명}', '{만료일}'] },
  mileage: { when: '마일리지 소멸일이 다가오면', delayLabel: '소멸 전', delayUnit: '일', timed: true, repeats: [{ v: '1', label: '한 번만' }, { v: '2', label: '두 번(소멸 7일 전 한 번 더)' }], targets: [{ v: 'expiring', label: '소멸 예정 마일리지가 있는 회원' }, { v: 'expiring1000', label: '그중 1,000 이상 남은 회원' }], excludes: [{ v: 'zero', label: '소멸 예정이 0인 회원' }], vars: ['{마일리지}', '{고객명}', '{만료일}'] },
  cart: { when: '담은 상품을 사지 않고 시간이 지나면', delayLabel: '담은 뒤', delayUnit: '시간', timed: true, repeats: [{ v: '1', label: '한 번만' }, { v: '2', label: '최대 두 번' }, { v: '3', label: '최대 세 번' }], targets: [{ v: 'hascart', label: '장바구니에 상품이 있는 회원' }, { v: 'hascart10', label: '그중 10만 원 넘게 담은 회원' }], excludes: [{ v: 'bought', label: '담은 뒤 구매한 회원' }, { v: 'deleted', label: '장바구니에서 지운 상품' }, { v: 'soldout', label: '품절된 상품만 남은 회원' }], vars: ['{상품명}', '{고객명}'] }
};
const LINKS = [{ v: '#/exhibitions', label: '기획전' }, { v: '#/exhibition/gift', label: '기획전 · 연말 선물' }, { v: '#/exhibition/tailor', label: '기획전 · 울 슬랙스와 옥스퍼드' }, { v: '#/events', label: '이벤트' }, { v: '#/event/snow', label: '이벤트 · 첫눈' }, { v: '#/new', label: '신상품' }, { v: '#/best', label: '베스트' }, { v: '#/coupons', label: '쿠폰' }, { v: '#/product/bucket-bag', label: '상품 · 토프 레더 버킷백' }, { v: '#/product/camel-coat', label: '상품 · 카멜 울 롱 코트' }];

/* ───────── 초기 저장값 ───────── */
const ad1 = { id: 'a1', label: '집', name: '한지우', phone: '010-0427-3816', zip: '04071', road: '서울 마포구 성지길 42', detail: '302호', main: true };
const N = (n, type, sub, at, title, body, im, link, read) => ({ id: 'n' + n, mid: 1, type, sub, at, title, body, img: im, link, read, seq: n });
const fresh = () => ({
  v: VER, rev: 1, seq: 100, appUser: 1, adminUser: 's1', accounts: [1],
  products: seedProducts(), coupons: seedCoupons(), promos: seedPromos(), rules: seedRules(), limits: { count: 2, from: '21:00', to: '08:00' },
  mp: {}, newMembers: [], op: {}, orders: [], today: {}, gives: [], joins: {}, access: [{ at: '2026-12-15 16:41', staff: '문태오', memberId: 37, what: '전화번호' }, { at: '2026-12-14 11:08', staff: '문태오', memberId: 212, what: '전화번호' }],
  pushes: [
    { id: 'ps1', kind: 'manual', type: 'event', title: '주말 이틀, 부츠 무료 교환', body: '사이즈가 맞지 않으면 배송비 없이 바꿔 드려요.', img: 'p-boots', link: '#/product/chelsea-boots', at: '2026-12-19 10:00', state: '예약', conds: [{ type: 'interest', value: 'acc' }], dedupe: true, by: '윤서진' },
    { id: 'ps2', kind: 'manual', type: 'event', title: '성탄절 전 도착, 22일 2시까지', body: '선물 상자 포장은 10만 원 이상 주문에 함께 나가요.', img: 'exh-gift', link: '#/exhibition/gift', at: '2026-12-21 18:30', state: '예약', conds: [], dedupe: true, by: '윤서진' },
    { id: 'ps3', kind: 'manual', type: 'event', title: '12월 마지막 주 니트 정리', body: '겹쳐 입기 좋은 두께만 골랐어요.', img: 'event-care', link: '#/best', at: '2026-12-28 11:00', state: '취소됨', conds: [{ type: 'grade', value: 'GOLD' }], dedupe: true, by: '강유나' }
  ],
  notis: [
    N(14, 'benefit', 'expire', '2026-12-16 09:30', '겨울 단독 18% 쿠폰이 곧 만료돼요', '한지우님, 2026.12.19까지만 쓸 수 있어요.', null, '#/coupons', false),
    N(13, 'delivery', 'ship', '2026-12-14 18:22', '상품이 출발했어요', '스카이블루 옥스퍼드 셔츠 외 1건, 한길택배 582416730925', 'p-oxford', '#/order/H261213-9001/track', false),
    N(12, 'cart', 'cart', '2026-12-15 11:05', '장바구니에 차콜 와이드 울 슬랙스가 남아 있어요', '한지우님이 담은 S 사이즈는 아직 살 수 있어요.', 'p-slacks', '#/cart', false),
    N(11, 'new', 'new', '2026-12-11 10:00', '12월 18일에 나오는 버건디 니트 원피스', '고른 분류의 다음 상품을 먼저 보여 드려요.', 'p-dress', '#/product/knit-dress', false),
    N(10, 'benefit', 'earn', '2026-12-12 15:10', '마일리지 4,180원이 적립됐어요', '블랙 퀼팅 숏 패딩 주문이 배송 완료됐어요.', null, '#/mileage', true),
    N(9, 'event', 'event', '2026-12-08 10:00', '첫눈 오는 날, 패딩 한 벌', '하루 한 번 출석하고 응모하세요.', 'event-snow', '#/event/snow', true),
    N(8, 'benefit', 'issue', '2026-12-05 09:00', '니트 10% 쿠폰이 도착했어요', '2026.12.31까지 쓸 수 있어요.', null, '#/coupons', true),
    N(7, 'benefit', 'give', '2026-12-01 10:00', 'GOLD 등급 마일리지 5,000원을 드렸어요', '12월 등급 혜택이에요.', null, '#/mileage', true),
    N(6, 'price', 'price', '2026-11-30 14:00', '찜한 크림 새틴 블라우스 가격이 내려갔어요', '109,000원 → 98,100원', 'p-blouse', '#/product/satin-blouse', true),
    N(5, 'restock', 'restock', '2026-11-27 11:40', '오트밀 케이블 터틀넥 니트 재입고', '기다리던 M 사이즈가 다시 들어왔어요.', 'p-cable', '#/product/cable-knit', true),
    N(4, 'benefit', 'vanish', '2026-12-15 10:00', '사라지는 마일리지 3,200원', '2027.01.14에 소멸돼요. 다음 주문에서 먼저 써 보세요.', null, '#/mileage', true)
  ],
  autoLog: [{ at: '2026-12-16 09:30', ruleId: 'expire', text: '조건에 맞는 회원에게 보냈습니다', sent: null }],
  cfg: { firstCoupon: true, firstCouponId: 'c-app-first', latest: '1.1.0', notes: ['알림함에서 종류별로 볼 수 있어요', '주문서에서 쿠폰 조합을 비교해 보여 줘요', '재입고 신청 목록에서 바로 취소할 수 있어요'], notice: true, splash: '천천히 고른 옷' },
  dev: { version: '1.0.0', later: null },
  staff: [{ id: 's1', name: '윤서진', email: 'seojin.yun@hanuil.example', role: 'owner' }, { id: 's2', name: '강유나', email: 'yuna.kang@hanuil.example', role: 'marketing' }, { id: 's3', name: '백도현', email: 'dohyun.baek@hanuil.example', role: 'product' }, { id: 's4', name: '문태오', email: 'taeo.moon@hanuil.example', role: 'cs' }],
  sync: { product: '14:18', option: '14:18', stock: '14:19', price: '14:12', sale: '14:12', order: '14:19', pay: '14:19', member: '14:16' },
  syncLog: [
    { at: '2026-12-16 14:19:42', item: '재고', text: '네이비 램스울 카디건 S 6개 → 5개', result: '정상' }, { at: '2026-12-16 14:19:41', item: '주문', text: '웹 주문 1건을 앱 주문 내역에 반영', result: '정상' },
    { at: '2026-12-16 14:16:08', item: '회원', text: '웹에서 바뀐 배송지 1건 반영', result: '정상' }, { at: '2026-12-16 13:52:30', item: '재고', text: '재고 부족으로 주문 막음 · 네이비 램스울 카디건 M', result: '막음' }, { at: '2026-12-16 12:03:15', item: '가격', text: '크림 새틴 블라우스 할인가 98,100원 유지 확인', result: '정상' }
  ],
  src: { ga4: '14:05', firebase: '14:08', naver: '13:50' }, ck: null, recentQ: ['울 코트', '부츠'], click: null, pw: {}
});

/* ───────── 회원 씨앗 ───────── */
const SUR = '김김김김김이이이이박박박최최정정강조윤장임한오서신권황안송전홍유고문양손배백허남심노하곽성차주우구민류나진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모남궁'.slice(0, 74).split('');
const GIV = '서연 seoyeon,민서 minseo,지우 jiwoo,하은 haeun,수빈 subin,예린 yerin,지민 jimin,채원 chaewon,유진 yujin,다은 daeun,소영 soyoung,은지 eunji,혜진 hyejin,미경 mikyung,정아 junga,보라 bora,나연 nayeon,세희 sehee,현주 hyunju,가영 gayoung,아름 areum,선미 sunmi,윤아 yoona,시은 sieun,주희 juhee,태린 taerin,연수 yeonsu,해린 haerin,도연 doyeon,규리 gyuri,민준 minjun,도윤 doyun,현우 hyunwoo,준호 junho,성민 sungmin,재현 jaehyun,우진 woojin,동건 donggun,승재 seungjae,태훈 taehoon,진석 jinseok,상우 sangwoo,영호 youngho,건우 gunwoo,한결 hangyeol,정환 junghwan,시원 siwon,기범 kibum'.split(',').map((s) => s.split(' '));
const ROADS = ['서울 성동구 연무장길', '서울 송파구 오금로', '경기 성남시 분당구 정자일로', '부산 수영구 광남로', '대구 수성구 들안로', '인천 연수구 해돋이로', '대전 유성구 대학로', '광주 서구 상무중앙로', '경기 수원시 영통구 청명로', '서울 은평구 진관2로', '강원 춘천시 안마산로', '전북 전주시 완산구 홍산로'];
const TYPES = NOTI_TYPES.map((t) => t.id);
const G = {}; /* 씨앗 자료 */
function build() {
  const r = rng(160160), rr = (a, b) => a + Math.floor(r() * (b - a + 1)), pick = (a) => a[Math.floor(r() * a.length)];
  const prods = seedProducts(), sellable = prods.filter((p) => p.w), pmap = Object.fromEntries(prods.map((p) => [p.id, p]));
  const cdefs = Object.fromEntries(seedCoupons().map((c) => [c.id, c]));
  const wt = []; sellable.forEach((p) => { for (let i = 0; i < p.w; i++) wt.push(p); });
  const M = [], O = []; const tier = [];
  for (let id = 1; id <= 1200; id++) {
    const x = r(), t = x < .045 ? 3 : x < .19 ? 2 : x < .87 ? 1 : 0; tier[id] = t;
    const [gn, ge] = pick(GIV), sn = pick(SUR);
    const old = r() < .66, jd = old ? -rr(1, 960) : rr(0, LAST);
    const wantApp = r() < [.42, .58, .74, .9][t];
    let inst = null; if (wantApp) inst = old || jd < 0 ? Math.min(LAST, Math.floor(Math.pow(r(), .8) * DAYS)) : (r() < .7 ? jd : rr(jd, LAST));
    const os = r() < .52 ? 'iOS' : 'Android';
    const interests = []; const k = rr(1, 3); while (interests.length < k) { const c = pick(CATS).id; if (!interests.includes(c)) interests.push(c); }
    const consent = { marketing: r() < .79 }; TYPES.forEach((y) => consent[y] = r() < .95); consent.delivery = true;
    const jl = dayStr(jd), hist = [];
    if (inst !== null) { const first = r() < .84 ? true : consent.marketing; hist.push({ at: dayStr(inst) + ' ' + p2(rr(8, 21)) + ':' + p2(rr(0, 59)), what: '광고성 알림', to: first, ch: '앱' }); if (first !== consent.marketing) hist.push({ at: dayStr(rr(inst, LAST - 1 < inst ? inst : LAST - 1)) + ' ' + p2(rr(22, 23)) + ':' + p2(rr(0, 59)), what: '광고성 알림', to: consent.marketing, ch: r() < .8 ? '앱' : '웹' }); } else hist.push({ at: jl + ' 13:' + p2(rr(0, 59)), what: '광고성 알림', to: consent.marketing, ch: '웹' });
    const m = { id, name: sn + gn, email: ge + rr(11, 989) + '@example.com', phone: '010-0' + rr(100, 999) + '-' + rr(1000, 9999), joined: jl, jd, interests, os: inst === null ? null : os, inst, firstLogin: inst === null ? null : dayStr(inst), ch: inst === null ? '웹' : '앱', consent, consentHistory: hist.reverse(), cart: [], wish: [], coupons: [], mileage: 0, expiring: null, restock: [], recent: [], addresses: [], device: inst === null ? null : os + ' 휴대폰', act: [.05, .1, .2, .34][t] * (inst === null ? .55 : 1.15), prev: jd < -40 && r() < [.02, .12, .4, .7][t] };
    M.push(m);
    /* 주문 */
    const n = id === 1 ? 0 : t === 3 ? rr(6, 12) : t === 2 ? rr(2, 5) : t === 1 ? (r() < .8 ? 1 : 2) : 0; const s0 = Math.max(0, jd);
    for (let i = 0; i < n; i++) {
      const day = Math.min(LAST, s0 + Math.floor(Math.pow(r(), .82) * (DAYS - s0))); const items = []; const c = r() < .36 ? 2 : 1;
      while (items.length < c) { const p = pick(wt); if (items.some((y) => y.pid === p.id)) break; const s = pick(p.sizes).s; const q = r() < .05 ? 2 : 1; items.push({ pid: p.id, name: p.name, size: s, qty: q, price: p.sale || p.price, amt: (p.sale || p.price) * q }); }
      const ch = inst !== null && inst <= day && r() < .66 ? 'app' : 'web';
      O.push({ memberId: id, ch, day, hm: day === LAST ? rr(0, 13) : Math.floor(8 + Math.pow(r(), .8) * 15.9), mi: rr(0, 59), items, r1: r(), r2: r(), r3: r(), pay: pick(ch === 'app' ? ['kakaopay', 'naverpay', 'card', 'tosspay', 'card'] : ['card', 'card', 'naverpay', 'kakaopay']) });
    }
    /* 장바구니·찜·쿠폰·마일리지 */
    if (id === 1) continue;
    const add = (arr, p0, max, f) => { if (r() < p0) { const c2 = rr(1, max); for (let i = 0; i < c2; i++) { const p = r() < .03 ? pmap['knit-dress'] : pick(wt); if (!arr.some((y) => y.pid === p.id)) arr.push(f(p)); } } };
    const lo = Math.max(jd, LAST - 60), ago = () => { const d = dayStr(rr(lo, LAST - 1 < lo ? lo : LAST - 1)), h = rr(8, 22), t = p2(rr(0, 59)), s = d + ' ' + p2(h) + ':' + t; return s > NOW ? d + ' ' + p2(8 + h % 6) + ':' + t : s; }; /* 오늘 가입한 회원도 기준 시각 전에 */
    add(m.cart, [.12, .22, .34, .45][t], 2, (p) => { const s = pick(p.sizes); return p.id === 'knit-dress' ? { key: 'wool-scarf:FREE', pid: 'wool-scarf', size: 'FREE', qty: 1, at: ago(), sel: true } : { key: p.id + ':' + s.s, pid: p.id, size: s.s, qty: 1, at: ago(), sel: true }; });
    m.cart = m.cart.filter((y, i) => m.cart.findIndex((z) => z.key === y.key) === i);
    add(m.wish, [.2, .38, .55, .7][t], 4, (p) => ({ pid: p.id, price: p.price === 109000 ? 98100 : p.price, at: ago() }));
    ['c-web-20k', 'c-knit-10', 'c-pants-12k', 'c-outer-10', 'c-solo-18', 'c-acc-8k'].forEach((cid) => { if (r() < .2 && (!cdefs[cid].appOnly || inst !== null)) m.coupons.push({ iid: id + cid, cid, at: '2026-12-0' + rr(1, 9), until: cdefs[cid].to, used: null }); });
    if (inst !== null && r() < .5) m.coupons.push({ iid: id + 'c-app-first', cid: 'c-app-first', at: dayStr(inst), until: '2027-01-31', used: null });
    m.mileage = r() < .25 ? 0 : rr(4, 260) * 100 + pick([0, 0, 20, 50, 80]); if (m.mileage && r() < .22) m.expiring = { amt: Math.min(m.mileage, rr(3, 48) * 100), date: dayStr(LAST + rr(6, 75)) };
    m.addresses = [{ id: 'a1', label: '집', name: m.name, phone: m.phone, zip: String(rr(1000, 63000)).padStart(5, '0'), road: pick(ROADS) + ' ' + rr(3, 188), detail: rr(1, 12) + '0' + rr(1, 8) + '호', main: true }];
    if (inst !== null && r() < .045) m.restock.push({ pid: 'tweed-jacket', size: 'S', at: ago(), sent: null });
    else if (inst !== null && r() < .025) m.restock.push({ pid: 'lambswool-cardigan', size: 'M', at: ago(), sent: null });
  }
  /* 1번 회원 = 앱의 한지우 */
  const j = M[0];
  Object.assign(j, { name: '한지우', email: 'jiwoo.han@hanuil.example', phone: '010-0427-3816', grade: 'GOLD', joined: '2024-03-11', jd: toDay('2024-03-11'), interests: ['outer', 'knit', 'skirt'], os: 'iOS', inst: toDay('2026-02-03'), firstLogin: '2026-02-03', ch: '앱', device: 'iOS 휴대폰', act: .5, prev: true,
    consentHistory: [{ at: '2026-02-03 20:14', what: '광고성 알림', to: true, ch: '앱' }, { at: '2024-03-11 09:32', what: '광고성 알림', to: false, ch: '웹' }],
    cart: [{ key: 'cable-knit:M', pid: 'cable-knit', size: 'M', qty: 1, at: '2026-12-15 10:12', sel: true }, { key: 'wool-slacks:S', pid: 'wool-slacks', size: 'S', qty: 1, at: '2026-12-14 10:58', sel: true }],
    wish: [{ pid: 'bucket-bag', price: 219000, at: '2026-12-09 21:40' }, { pid: 'camel-coat', price: 389000, at: '2026-12-02 22:15' }, { pid: 'wool-scarf', price: 79000, at: '2026-11-28 12:30' }],
    coupons: [['c-app-first', '2026-02-03', '2027-01-31'], ['c-knit-10', '2026-12-05', '2026-12-31'], ['c-pants-12k', '2026-12-05', '2026-12-31'], ['c-outer-10', '2026-12-05', '2026-12-31'], ['c-solo-18', '2026-12-01', '2026-12-19']].map(([cid, at, until]) => ({ iid: '1' + cid, cid, at, until, used: null })),
    mileage: 12400, expiring: { amt: 3200, date: '2027-01-14' }, recent: ['camel-coat', 'chelsea-boots', 'lambswool-cardigan'], addresses: [ad1, { id: 'a2', label: '회사', name: '한지우', phone: '010-0427-3816', zip: '04766', road: '서울 성동구 왕십리로 83', detail: '6층', main: false }], restock: [] });
  TYPES.forEach((y) => j.consent[y] = true); j.consent.marketing = true;
  /* 간편 로그인 계정: 웹만 쓰던 회원(네이버)과 Apple */
  [1, 2].forEach((i) => { const m = M[i]; Object.assign(m, { name: ['서민재', '윤가람'][i - 1], email: ['minjae.seo@example.com', 'garam.yoon@example.com'][i - 1], inst: null, firstLogin: null, os: null, ch: '웹', device: null, coupons: [], restock: [], act: .05, joined: ['2025-06-17', '2026-08-29'][i - 1], jd: toDay(['2025-06-17', '2026-08-29'][i - 1]) }); m.addresses[0].name = m.name; m.consentHistory = [{ at: m.joined + ' 13:05', what: '광고성 알림', to: true, ch: '웹' }]; m.consent.marketing = true; });
  /* 주문 마무리: 번호·할인·상태 */
  const bad = new Set([2, 3]); const list = O.filter((o) => !(bad.has(o.memberId) && (o.ch === 'app' || o.day < M[o.memberId - 1].jd)));
  list.sort((a, b) => a.day - b.day || a.hm - b.hm || a.mi - b.mi || a.memberId - b.memberId);
  const usedC = {}, backC = {}; let dn = 0, pd = -1; /* 회원별 쓴 쿠폰·취소로 돌려받은 쿠폰 */
  const out = list.map((o) => {
    if (o.day !== pd) { pd = o.day; dn = 0; } dn++;
    const ds = dayStr(o.day), goods = sum(o.items, (y) => y.amt), applied = []; let left = goods;
    const z = h2(o.memberId, o.day * 7 + 3), void0 = z < .035, mb = M[o.memberId - 1], mine = usedC[mb.id] = usedC[mb.id] || {}, now1 = {};
    const can = (cid) => { const c = cdefs[cid]; return !bad.has(mb.id) && !mine[cid] && !now1[cid] && ds >= c.from && ds <= c.to && (!c.appOnly || o.ch === 'app'); };
    const put1 = (cid, base, y) => { const a = can(cid) ? amount(cdefs[cid], base) : 0; if (!a) return; applied.push({ cid, name: cdefs[cid].name, kind: cdefs[cid].kind, amount: a, line: y ? y.pid + ':' + y.size : null }); left -= a; now1[cid] = 1; };
    if (o.r1 < .3) o.items.forEach((y) => { const cid = { knit: 'c-knit-10', pants: 'c-pants-12k', outer: 'c-outer-10' }[pmap[y.pid].cat]; if (cid) put1(cid, y.amt, y); });
    if (o.r1 < .6) o.items.forEach((y) => { if (pmap[y.pid].cat === 'acc') put1('c-acc-8k', y.amt, y); });
    if (o.r1 > .74) put1('c-solo-18', left);
    if (!now1['c-solo-18']) { if (o.ch === 'app' && o.day - mb.inst <= 60 && o.r2 < .75) put1('c-app-first', left); if (!now1['c-app-first'] && o.r2 < .22) put1('c-web-20k', left); }
    Object.keys(now1).forEach((cid) => { if (void0) (backC[mb.id] = backC[mb.id] || {})[cid] = o.day; else mine[cid] = { id: null, day: o.day, o }; });
    const mil = o.r3 < .15 ? Math.min(Math.floor(o.r3 * 400) * 100, left) : 0, ship = left >= 50000 ? 0 : 3000, total = left - mil + ship, age = LAST - o.day;
    let state = age <= 1 ? '출고 대기' : age <= 3 ? '배송 중' : '배송 완료', cl = null, refund = 0;
    const mk = (type, st) => ({ type, typeName: CLAIM_NAME[type], reason: CLAIM_REASONS[type][Math.floor(z * 1e4) % 3], items: [{ i: 0, qty: o.items[0].qty, toSize: type === 'exchange' ? pmap[o.items[0].pid].sizes[0].s : null }], refund: 0, at: dayStr(Math.min(LAST, o.day + (type === 'cancel' ? 0 : 6))) + ' ' + p2(Math.min(23, o.hm + (age ? 1 : 0))) + ':' + p2(o.mi), state: st });
    if (void0) { state = '취소 완료'; cl = mk('cancel', '승인'); refund = cl.refund = total; }
    else if (age > 12 && z < .06) { state = '반품 완료'; cl = mk('return', '승인'); refund = cl.refund = shareOf(total - ship, goods, o.items[0].amt); }
    else if (age > 12 && z < .075) { state = '교환 완료'; cl = mk('exchange', '승인'); }
    else if (age > 6 && age <= 12 && z < .10) { state = '반품 신청'; cl = mk('return', '신청'); cl.refund = shareOf(total - ship, goods, o.items[0].amt); }
    else if (age > 6 && age <= 12 && z < .15) { state = '교환 신청'; cl = mk('exchange', '신청'); }
    const rec = { id: 'H' + ds.slice(2).replace(/-/g, '') + '-' + String(1000 + dn * 7 % 9000).padStart(4, '0').slice(-4), memberId: o.memberId, ch: o.ch, at: ds + ' ' + p2(o.hm) + ':' + p2(o.mi), items: o.items, goods, applied, discount: sum(applied, (y) => y.amount), mileage: mil, ship, total, pay: o.pay, state, invoice: age > 1 && state !== '취소 완료' ? { co: COURIERS[0], no: '58' + String(Math.floor(h2(o.memberId, o.day) * 1e10)).padStart(10, '0') } : null, addr: M[o.memberId - 1].addresses[0], claim: cl, refund, push: null, inflow: h2(o.memberId, o.day + 999) };
    Object.values(mine).forEach((u) => { if (u.o === o) u.id = rec.id; }); return rec;
  });
  /* 보유 쿠폰: 쓴 쿠폰은 주문 번호와 함께, 안 쓴 쿠폰은 받은 날과 함께 회원에게 남긴다. 발급·사용 집계는 모두 이 기록을 센다 */
  M.forEach((m) => {
    if (m.id === 1 || bad.has(m.id)) return; const mine = usedC[m.id] || {}, back = backC[m.id] || {}, free = new Set(m.coupons.map((h) => h.cid).concat(Object.keys(back))); if (m.inst !== null) free.add('c-app-first'); Object.keys(mine).forEach((cid) => free.delete(cid));
    const at = (cid, day) => { if (cid === 'c-app-first') return m.firstLogin; const lo = Math.max(0, m.jd, toDay(cdefs[cid].from), cdefs[cid].appOnly ? m.inst : 0), q = h2(m.id, 4100 + strH(cid) % 89); return dayStr(Math.max(lo, day === undefined ? LAST - 1 - Math.floor(Math.pow(q, cdefs[cid].from < '2026-12' ? 1.5 : .7) * (LAST - lo)) : day)); };
    m.coupons = Object.keys(cdefs).filter((cid) => mine[cid] || free.has(cid)).map((cid) => ({ iid: m.id + cid, cid, at: at(cid, mine[cid] ? mine[cid].day : back[cid]), until: cdefs[cid].to, used: mine[cid] ? mine[cid].id : null }));
  });
  const JO = (id, at, pids, state, o) => { const items = pids.map(([pid, size]) => { const p = pmap[pid]; return { pid, name: p.name, size, qty: 1, price: p.sale || p.price, amt: p.sale || p.price }; }); const goods = sum(items, (y) => y.amt); return Object.assign({ id, memberId: 1, ch: 'app', at, items, goods, applied: [], discount: 0, mileage: 0, ship: 0, total: goods, pay: 'card', state, invoice: null, addr: ad1, claim: null, refund: 0, push: null, inflow: .9 }, o); };
  out.push(JO('H261215-9002', '2026-12-15 21:36', [['pleats-skirt', 'S']], '출고 대기', { pay: 'kakaopay' }), JO('H261213-9001', '2026-12-13 12:48', [['oxford-shirt', 'S'], ['indigo-denim', 'S']], '배송 중', { invoice: { co: COURIERS[0], no: '582416730925' }, ch: 'web', pickedAt: '2026-12-14 17:35', shippedAt: '2026-12-14 18:22' }),
    JO('H261209-9003', '2026-12-09 20:05', [['quilted-puffer', 'S']], '배송 완료', { invoice: { co: COURIERS[0], no: '582409118364' }, mileage: 50000, total: 209000, pay: 'naverpay', deliveredAt: '2026-12-12 15:08' }), JO('H261118-9004', '2026-11-18 19:22', [['satin-blouse', 'S']], '취소 완료', { refund: 98100, claim: { type: 'cancel', typeName: '취소', reason: '사이즈를 잘못 선택함', items: [{ i: 0, qty: 1, toSize: null }], refund: 98100, at: '2026-11-18 19:40', state: '승인' } }));
  out.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
  const spent = {}; out.forEach((o) => spent[o.memberId] = (spent[o.memberId] || 0) + o.total - o.refund);
  M.forEach((m) => { if (m.id === 1) return; const s = (spent[m.id] || 0) * (m.prev ? 1.5 : 1); m.grade = s >= 1500000 ? 'VIP' : s >= 650000 ? 'GOLD' : s >= 260000 ? 'SILVER' : 'WELCOME'; });
  /* 방문: 회원 × 날짜 */
  const V = new Uint8Array(1200 * DAYS); const buyDay = new Set(out.map((o) => o.memberId * 1000 + toDay(o.at)));
  for (let i = 0; i < 1200; i++) { const m = M[i], s = Math.max(0, m.jd); for (let d = s; d < DAYS; d++) { const wd = (d + 3) % 7, since = m.inst !== null && d >= m.inst ? d - m.inst : 99; const p = m.act * (wd > 4 ? 1.18 : .95) * (since < 60 ? 1 + 1.3 * Math.exp(-since / 12) : 1) * (d === LAST ? .72 : 1); if (d === m.inst || h2(m.id, d) < p || buyDay.has(m.id * 1000 + d)) V[i * DAYS + d] = 1; } }
  V[LAST] = 1;
  /* 날짜별 앱 설치·동의 회원 수 */
  const app = new Array(DAYS).fill(0), yes = new Array(DAYS).fill(0);
  M.forEach((m) => { if (m.inst === null) return; for (let d = m.inst; d < DAYS; d++) { app[d]++; if (agreeOn(m, d)) yes[d]++; } });
  /* 발송 기록 */
  const CAMP = [[[10, 11], '#/product/camel-coat', 'p-coat', '울 코트, 미리 입어 본 사람들', '키별 착용 길이를 정리했어요.'], [[10, 11, 12], '#/best', 'p-cable', '이번 주 가장 많이 나간 니트', '순위는 매일 아침에 바뀌어요.'], [[11], '#/new', 'p-puffer', '숏 패딩이 나왔어요', '허리선에서 끝나는 길이예요.'], [[12], '#/exhibition/gift', 'exh-gift', '연말에 건네기 좋은 것', '선물 상자 포장까지 함께 골라 보세요.'], [[12, 1], '#/event/snow', 'event-snow', '첫눈 오는 날 응모하기', '하루 한 번 출석하면 돼요.'],
    [[1, 2], '#/best', 'p-slacks', '겨울 바지 마지막 입고', '울 슬랙스는 이번 달까지만 만들어요.'], [[1, 2], '#/coupons', null, '새해 쿠폰이 들어왔어요', '이번 주말까지 쓸 수 있어요.'], [[3, 4], '#/product/oxford-shirt', 'p-oxford', '셔츠 한 장으로 나가는 날', '옥스퍼드 원단이 두 가지 색으로 나왔어요.'], [[3, 4, 5], '#/new', 'p-pleats', '봄 스커트 길이 고르기', '무릎 아래 두 가지 길이를 비교했어요.'], [[5, 6], '#/product/indigo-denim', 'p-denim', '데님 밑단, 자르지 않아도', '기장이 세 가지예요.'],
    [[6, 7, 8], '#/best', 'p-blouse', '에어컨 아래 걸칠 블라우스', '얇지만 비치지 않는 원단이에요.'], [[7, 8], '#/coupons', null, '여름 정리 쿠폰 도착', '12만 원부터 쓸 수 있어요.'], [[8, 9], '#/new', 'p-cardigan', '아침저녁에 입는 카디건', '첫 가을 상품을 먼저 보여 드려요.'], [[9, 10], '#/exhibitions', 'exh-tailor', '다시 출근하는 옷', '울 슬랙스와 셔츠 네 벌 조합.'], [[9, 10, 11], '#/product/bucket-bag', 'p-bag', '가을 가방은 하나면 충분해요', '매일 드는 크기로 만들었어요.'], [[2, 3, 4, 5, 6, 7, 8], '#/events', 'event-care', '니트 넣어 두기 전에', '보관법을 읽고 마일리지를 받아 가세요.']];
  const LINES = { 'camel-coat': ['코트 안에 무엇을 입을까', '카멜 코트, 남은 사이즈 확인', '무릎 아래까지 덮는 길이'], 'quilted-puffer': ['출근길 영하 7도, 숏 패딩', '지하철에서 덥지 않은 패딩', '블랙 패딩 M, 얼마 안 남았어요'], 'tweed-jacket': ['하객 자리에 한 벌', '트위드 재킷과 데님', '단추를 모두 채워 입는 재킷'], 'cable-knit': ['목이 따갑지 않은 터틀넥', '케이블 니트, 어떤 바지와 입을까', '접어 입는 높이로 짰어요'], 'lambswool-cardigan': ['셔츠 위에 카디건 하나', '둘이 같이 입는 네이비 카디건', '램스울 카디건 보풀 관리'],
    'oxford-shirt': ['다림질 없이 입는 셔츠', '월요일 아침 셔츠 고르기', '빨수록 부드러운 옥스퍼드'], 'satin-blouse': ['끈을 풀면 브이넥이 돼요', '크림 블라우스 안에 입는 법', '저녁 약속에 새틴 한 장'], 'wool-slacks': ['앉아도 편한 허리', '슬랙스 길이, 굽 높이별로', '주름이 남는 바지'], 'indigo-denim': ['첫 세탁은 찬물에 따로', '일자 데님 다시 들어왔어요', '셔츠를 넣어 입는 데님'], 'pleats-skirt': ['주름이 펴지지 않는 스커트', '부츠 위로 떨어지는 길이', '미디 스커트, 키별 착용 사진'], 'bucket-bag': ['텀블러까지 들어가는 가방', '어깨에 걸리는 손잡이 길이', '토프색은 어디에나 맞아요'], 'chelsea-boots': ['비 오는 날 신는 부츠', '발볼이 넓다면 이렇게 고르세요', '첼시 부츠 첫 주 길들이기'], 'wool-scarf': ['두 번 감아도 남는 길이', '선물로 많이 고른 머플러', '무릎담요로도 쓰는 폭'] };
  Object.entries(LINES).forEach(([pid, l]) => { const p = pmap[pid], mo = p.cat === 'outer' || p.cat === 'knit' || pid === 'wool-scarf' ? [10, 11, 12, 1, 2] : p.cat === 'acc' ? [9, 10, 11, 12, 1, 2, 3] : [3, 4, 5, 6, 7, 8, 9, 10, 11]; l.forEach((t) => CAMP.push([mo, '#/product/' + pid, p.img, t, p.name + '의 착용 정보를 정리했어요.'])); });
  const S = []; let cn = 0; const used = {};
  const put = (o, base, d) => { const q = h2(strH(o.id), 5); o.day = d; o.sent = Math.max(1, Math.round(base)); o.b = [.972 + q * .02, .9 + h2(strH(o.id), 6) * .06, .07 + h2(strH(o.id), 7) * .13]; o.buy0 = 0; S.push(o); };
  const autoShare = { new: .045, restock: .014, price: .018, coupon: .024, expire: .012, mileage: .007, cart: .042 }, boost = { restock: 2.1, price: 1.7, cart: 1.6, new: 1.2, coupon: 1.4, expire: 1.3, mileage: 1.1 };
  for (let d = 0; d < DAYS; d++) {
    const ds = dayStr(d), wd = (d + 3) % 7, mo = +ds.slice(5, 7);
    if (d < LAST) Object.keys(autoShare).forEach((k, i) => { if (k === 'new' && h2(d, 71) > .22) return; const n = yes[d] * autoShare[k] * (.5 + h2(d, 80 + i)); if (n < .6) return; put({ id: 'a' + d + k, kind: 'auto', ruleId: k, type: k === 'coupon' || k === 'expire' || k === 'mileage' ? 'benefit' : k, at: ds + ' 10:00', boost: boost[k] }, n, d); });
    if ((wd === 1 || wd === 4 || (wd === 6 && h2(d, 9) < .35)) && d < LAST - 1) { const pool = CAMP.filter((c) => c[0].includes(mo)); const c = pool.slice().sort((a, b) => (used[a[3]] || 0) - (used[b[3]] || 0) || h2(strH(a[3]), d) - h2(strH(b[3]), d))[0]; used[c[3]] = d + 1; cn++; put({ id: 'c' + cn, kind: 'manual', type: c[1] === '#/coupons' ? 'benefit' : c[1] === '#/new' ? 'new' : 'event', title: c[3], body: c[4], img: c[2], link: c[1], at: ds + ' ' + ['11:00', '12:10', '18:30', '19:40'][Math.floor(h2(d, 14) * 4)], boost: 1, conds: [], dedupe: true }, yes[d] * (.45 + h2(d, 15) * .5), d); }
  }
  /* 어제 저녁·오늘 아침 푸시는 받은 회원을 특정한다(중복·한도 계산용) */
  const okm = (m) => m.id > 3 && m.inst !== null && m.consent.marketing; G.gift = new Set(); G.morning = new Set(); G.autoToday = {};
  M.forEach((m) => { if (!okm(m)) return; if (m.consent.event && h2(m.id, 3001) < .31) G.gift.add(m.id); if (m.consent.event && h2(m.id, 3002) < .3) G.morning.add(m.id); if (h2(m.id, 3003) < .13) G.autoToday[m.id] = ['cart', 'coupon', 'price', 'expire', 'restock', 'cart'][Math.floor(h2(m.id, 3004) * 6)]; });
  put({ id: 'cgift', kind: 'manual', type: 'event', title: '선물 포장, 22일까지 받아요', body: '10만 원 이상 주문하면 선물 상자에 담아 드려요.', img: 'exh-gift', link: '#/exhibition/gift', at: '2026-12-15 18:00', boost: 1, conds: [{ type: 'interest', value: 'acc' }], dedupe: true, ids: G.gift }, G.gift.size, LAST - 1);
  put({ id: 'cmorn', kind: 'manual', type: 'event', title: '수요일 출석, 세 번째 도장', body: '첫눈 이벤트 출석을 이어 가세요.', img: 'event-snow', link: '#/event/snow', at: '2026-12-16 10:00', boost: 1, conds: [{ type: 'wish', value: 'any' }], dedupe: true, ids: G.morning }, G.morning.size, LAST);
  /* 쿠폰 만료는 오늘 09:30 자동 확인에서, 그때 만료 3일 안의 쿠폰이 있고 받을 수 있던 회원 모두에게 나갔다 */
  G.exp0 = new Set(M.filter((m) => m.inst !== null && m.consent.benefit !== false && m.coupons.some((h) => !h.used && daysTo(h.until) >= 0 && daysTo(h.until) <= 3)).map((m) => m.id)); Object.keys(G.autoToday).forEach((k) => { if (G.autoToday[k] === 'expire') delete G.autoToday[k]; });
  put({ id: 'a' + LAST + 'expire', kind: 'auto', ruleId: 'expire', type: 'benefit', at: TODAY + ' 09:30', boost: boost.expire, ids: G.exp0 }, G.exp0.size, LAST);
  const at = {}; Object.values(G.autoToday).forEach((k) => at[k] = (at[k] || 0) + 1); Object.keys(at).forEach((k) => put({ id: 'a' + LAST + k, kind: 'auto', ruleId: k, type: k === 'coupon' || k === 'expire' ? 'benefit' : k, at: TODAY + ' 10:00', boost: boost[k] }, at[k], LAST));
  /* 앱 주문의 절반쯤은 그날 푸시에서 왔다 */
  const byDay = {}; S.forEach((s) => (byDay[s.day] = byDay[s.day] || []).push(s));
  out.forEach((o) => { if (o.ch !== 'app' || o.memberId === 1) return; const d = toDay(o.at), l = byDay[d]; if (!l || h2(o.memberId, d + 55) > .46) return; const w = l.map((s) => s.sent * s.boost), tot = sum(w, (y) => y); let k = h2(o.memberId, d + 56) * tot, i = 0; while (k > w[i] && i < l.length - 1) k -= w[i++]; if (l[i].buy0 < l[i].sent * .5) { o.push = l[i].id; l[i].buy0++; } });
  S.forEach((s) => { const min = s.buy0; s.click = Math.min(s.sent, Math.max(Math.round(s.sent * s.b[2] * Math.min(1.8, s.boost)), min + (min ? Math.round(min * .8) : 0))); s.reach = Math.min(s.sent, Math.max(Math.round(s.sent * s.b[0] * s.b[1]), s.click)); s.ok = Math.min(s.sent, Math.max(Math.round(s.sent * s.b[0]), s.reach)); s.state = '발송 완료'; s.by = s.kind === 'manual' ? (h2(strH(s.id), 1) < .6 ? '강유나' : '윤서진') : '자동'; });
  Object.assign(G, { M, O: out, V, app, yes, S, prevW: M.map((m) => m.prev) });
}
function agreeOn(m, d) { const l = m.consentHistory; for (let i = 0; i < l.length; i++) if (l[i].what === '광고성 알림' && toDay(l[i].at) <= d) return l[i].to; return false; }
function amount(c, base) { if (base < (c.min || 0)) return 0; const a = c.type === 'rate' ? Math.floor(base * c.value / 100) : c.value; return Math.min(a, c.max || Infinity, base); }
function shareOf(paid, goods, amt) { return goods ? Math.floor(paid * amt / goods) : 0; }

/* ───────── 저장 ───────── */
let st = null, raw = null, cache = {}; const subs = new Set(); const LS = root.localStorage;
function valid(o) { return o && o.v === VER && Array.isArray(o.products) && o.products.length && o.products.every((p) => p && p.id && Array.isArray(p.sizes)) && Array.isArray(o.notis) && Array.isArray(o.orders) && Array.isArray(o.rules) && o.rules.length === 7 && Array.isArray(o.coupons) && Array.isArray(o.pushes) && Array.isArray(o.promos) && Array.isArray(o.staff) && o.mp && o.op && o.cfg && o.limits && Array.isArray(o.newMembers); }
function load() { let s = null; try { s = LS.getItem(KEY); } catch (e) { } if (st && s === raw) return; let o = null; if (s) { try { o = JSON.parse(s); } catch (e) { } } if (valid(o)) { st = o; raw = s; } else { st = fresh(); raw = null; if (s) save(); } cache = {}; }
function save() {
  const w = () => { raw = JSON.stringify(st); LS.setItem(KEY, raw); };
  try { w(); } catch (e) { st.pushes.forEach((p) => { if (p.state === '발송 완료') delete p.ids; }); st.syncLog = st.syncLog.slice(0, 20); st.autoLog = st.autoLog.slice(0, 20); st.notis = st.notis.slice(0, 60); try { w(); } catch (e2) { raw = null; } }
}
const emit = (remote) => subs.forEach((f) => { f({ remote }); });
let depth = 0;
function tx(fn) { if (depth) return fn(); load(); depth++; let r; const before = JSON.stringify(st); try { r = fn(); } catch (e) { st = JSON.parse(before); cache = {}; throw e; } finally { depth--; } if (r && r.ok === false && !r.keep) { st = JSON.parse(before); cache = {}; return r; } st.rev++; cache = {}; save(); emit(false); return r; }
const memo = (k, f) => { load(); return k in cache ? cache[k] : (cache[k] = f()); };
const ok = (message, o) => Object.assign({ ok: true, message }, o), no = (message, o) => Object.assign({ ok: false, message }, o);
const seq = () => ++st.seq; const stamp = () => { const s = st.seq; return NOW.slice(0, 11) + p2(14 + Math.floor((1200 + s - 100) / 3600)) + ':' + p2(Math.floor((1200 + s - 100) / 60) % 60) + ':' + p2((s - 100) % 60); };
const slog = (item, text, result) => { seq(); st.syncLog.unshift({ at: stamp(), item, text, result: result || '정상' }); st.syncLog = st.syncLog.slice(0, 80); const k = { '상품': 'product', '옵션': 'option', '재고': 'stock', '가격': 'price', '할인': 'sale', '주문': 'order', '결제': 'pay', '회원': 'member' }[item]; if (k) st.sync[k] = TIME; };
const who = () => { const s = st.staff.find((x) => x.id === st.adminUser); return s ? s.name : '시스템'; };

/* ───────── 표기 ───────── */
const num = (n) => Math.round(n).toLocaleString('ko-KR'); const won = (n) => num(n) + '원';
/* 받침: 0 없음, 8 ㄹ, 그 밖은 있음. 닫는 따옴표·괄호는 건너뛰고 숫자와 영문은 읽는 소리로 본다 */
const jong = (w) => { const t = String(w).replace(/[\s'"’”」』)\]}>.,!?·]+$/, ''), c = t.slice(-1), k = c.charCodeAt(0); if (k >= 0xAC00 && k <= 0xD7A3) return (k - 0xAC00) % 28; if (/\d/.test(c)) { return { 0: 21, 1: 8, 3: 16, 6: 1, 7: 8, 8: 8 }[c] || 0; } if (/[a-z]/i.test(c)) { if (/l$/i.test(t)) return 8; if (/(m|n|ng|welcome)$/i.test(t)) return 16; if (/[a-z][aeiou][bckpt]$/.test(t)) return 1; } return 0; };
const josa = (w, pair) => { const [a, b] = pair.split('/'), f = jong(w); return w + (f && !(a === '으로' && f === 8) ? a : b); };
const fmt = { num, won, josa, date: (s) => s ? s.slice(0, 10).replace(/-/g, '.') : '—', dt: (s) => s ? s.slice(0, 10).replace(/-/g, '.') + ' ' + s.slice(11, 16) : '—', pct: (a, b, n = 1) => b ? (a / b * 100).toFixed(n) + '%' : '—', phone: (m) => m.phone.replace(/^(\d+)-(\d+)-/, '$1-****-'), email: (m) => m.email.replace(/^(.{2})[^@]*/, '$1****'), delta: (n, p) => p === null || p === undefined || !isFinite(p) || !isFinite(n) ? { text: '—', dir: 'none' } : !p ? { text: n ? '새로 생김' : '0.0%', dir: n ? 'up' : 'same' } : ((x) => ({ text: (x > 0 ? '+' : '') + x.toFixed(1) + '%', dir: x > 0.049 ? 'up' : x < -0.049 ? 'down' : 'same' }))((n - p) / p * 100) };

/* ───────── 상품 ───────── */
const wrapP = (p) => { const now = p.sale || p.price, x = PX[p.id] || {}; return Object.assign({}, p, { now, off: p.sale ? Math.round((1 - p.sale / p.price) * 100) : 0, stock: sum(p.sizes, (s) => s.q), mat: p.mat || x.mat || '혼용률은 상품 라벨에 표기', desc: p.desc || x.desc || '', care: x.care || '라벨의 세탁 기호 참고', reviews: x.reviews || [], table: tableOf(p) }); };
const allP = () => memo('p', () => st.products.map(wrapP));
const product = (id) => allP().find((p) => p.id === id) || null;
const products = (f) => { let l = allP(); if (f) { if (f.cat && f.cat !== 'all') l = l.filter((p) => p.cat === f.cat); if (f.status) l = l.filter((p) => p.status === f.status); if (f.q) l = l.filter((p) => hit(p, f.q)); } return l; };
const qty = (pid, s) => { const p = product(pid), z = p && p.sizes.find((y) => y.s === s); return z ? z.q : 0; };
const soldOut = (pid, s) => qty(pid, s) < 1;
const norm = (s) => s.toLowerCase().replace(/\s+/g, '');
const hit = (p, q) => { const t = norm([p.name, catName(p.cat), p.sub, p.color.name, p.mat, p.code].join(' ')); return q.trim().split(/\s+/).every((w) => t.includes(norm(w))); };
const sold30 = () => memo('s30', () => { const m = {}; orders().forEach((o) => { if (o.state === '취소 완료' || toDay(o.at) < LAST - 29) return; o.items.forEach((i) => m[i.pid] = (m[i.pid] || 0) + i.qty); }); return m; });
const rank = (by, cat) => { const s = sold30(); return products({ cat }).filter((p) => p.status === '판매중').map((p) => ({ product: p, n: by === 'view' ? (p.views || 0) : s[p.id] || 0 })).sort((a, b) => b.n - a.n || (a.product.id < b.product.id ? -1 : 1)); };
const search = (f) => { const s = sold30(); let l = products({ cat: f.cat, q: f.q }).filter((p) => p.status !== '판매 중지'); if (f.min) l = l.filter((p) => p.now >= f.min); if (f.max) l = l.filter((p) => p.now <= f.max); const k = { '판매순': (a, b) => (s[b.id] || 0) - (s[a.id] || 0), '신상품순': (a, b) => a.createdAt < b.createdAt ? 1 : -1, '낮은 가격순': (a, b) => a.now - b.now, '높은 가격순': (a, b) => b.now - a.now }[f.sort]; return k ? l.slice().sort(k) : l.slice().sort((a, b) => (b.views || 0) - (a.views || 0)); };
const applicants = (pid, size) => members().filter((m) => m.restock.some((r) => r.pid === pid && (!size || r.size === size) && !r.sent)).length;
const posInt = (v) => { const n = typeof v === 'number' ? v : Number(String(v).replace(/[,\s원]/g, '')); return String(v).trim() !== '' && Number.isInteger(n) && n >= 0 ? n : null; };
function saveProduct(id, patch) {
  return tx(() => {
    const p = st.products.find((x) => x.id === id); if (!p) return no('상품을 찾지 못했습니다', { errors: {} }); const er = {}, fired = []; const was = p.sale || p.price, wasState = p.status;
    if ('name' in patch && !String(patch.name).trim()) er.name = '상품명을 입력해 주세요';
    const price = 'price' in patch ? posInt(patch.price) : p.price; if (!price) er.price = '판매가를 1원 이상으로 입력해 주세요';
    let sale = p.sale; if ('sale' in patch) { if (patch.sale === null || String(patch.sale).trim() === '') sale = null; else { sale = posInt(patch.sale); if (!sale) er.sale = '할인가를 숫자로 입력해 주세요'; } } if (sale && price && sale >= price) er.sale = '할인가는 판매가보다 낮아야 합니다';
    const q = {}; Object.entries(patch.stock || {}).forEach(([s, v]) => { const n = posInt(v); if (n === null) er['stock-' + s] = '재고는 0 이상의 숫자로 입력해 주세요'; else q[s] = n; });
    if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er });
    if ('name' in patch && patch.name.trim() !== p.name) { p.name = patch.name.trim(); slog('상품', `상품명을 ${josa(`'${p.name}'`, '으로/로')} 바꿈`); }
    ['desc', 'img', 'cat', 'sub', 'openAt', 'color'].forEach((k) => { if (k in patch) p[k] = patch[k]; });
    if (price !== p.price) { slog('가격', `${p.name} ${won(p.price)} → ${won(price)}`); p.price = price; } if (sale !== p.sale) { slog('할인', sale ? `${p.name} 할인가 ${won(sale)}` : `${p.name} 할인 끝`); p.sale = sale; }
    if (patch.status && patch.status !== p.status) { p.status = patch.status; slog('상품', `${p.name} ${p.status}`); if (wasState === '판매 예정' && p.status === '판매중') { p.openAt = TODAY; cache = {}; fired.push(fireNew(p)); } }
    cache = {}; fired.push(...setStock(p, q, wasState !== p.status));
    const now = p.sale || p.price; cache = {}; if (now < was && p.status === '판매중') fired.push(firePrice(p, was, now));
    return ok(fireMsg(fired) || '상품 정보를 저장했습니다', { product: product(id), fired });
  });
}
/* 재고 변경과 재입고 알림 */
function setStock(p, q, reopened) { const fired = []; p.sizes.forEach((z) => { const b = z.q, n = z.s in q ? q[z.s] : b; if (n !== b) { z.q = n; slog('재고', `${p.name} ${z.s} ${b}개 → ${n}개`); } if (p.status === '판매중' && n > 0 && (b === 0 || reopened)) { cache = {}; if (applicants(p.id, z.s)) fired.push(fireRestock(p, z.s)); } }); return fired; }
const fireMsg = (l) => { const m = l.filter((f) => f.sent || f.reason); return m.map((f) => f.sent ? `${f.ruleName} 알림 ${num(f.sent)}명에게 보냈습니다` : `${f.ruleName} 알림은 보내지 않았습니다 · ${f.reason}`).join(', '); };
function addProduct(d) {
  return tx(() => {
    const er = {}; if (!String(d.name || '').trim()) er.name = '상품명을 입력해 주세요'; const price = posInt(d.price); if (!price) er.price = '판매가를 1원 이상으로 입력해 주세요'; if (!d.cat) er.cat = '분류를 선택해 주세요'; let sale = null; if (d.sale) { sale = posInt(d.sale); if (!sale || sale >= price) er.sale = '할인가는 판매가보다 낮아야 합니다'; }
    const sizes = (d.sizes && d.sizes.length ? d.sizes : S3(10, 10, 10)).map((z) => ({ s: z.s, q: posInt(z.q) === null ? -1 : posInt(z.q) })); sizes.forEach((z) => { if (z.q < 0) er['stock-' + z.s] = '재고는 0 이상의 숫자로 입력해 주세요'; }); if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er });
    const n = seq(), c = CATS.find((x) => x.id === d.cat), status = d.status || '판매중'; const p = { id: 'p' + n, name: d.name.trim(), cat: d.cat, sub: d.sub || c.subs[0], price, sale, color: d.color || { name: '기본', hex: '#8a8a8a' }, img: d.img || c.img, code: 'HN' + d.cat[0].toUpperCase() + '26W' + (600 + n), sizes, w: 1, views: 0, createdAt: TODAY, openAt: status === '판매 예정' ? d.openAt || '2026-12-23' : TODAY, status, desc: d.desc || '', mat: d.mat || '' };
    st.products.unshift(p); slog('상품', `${p.name} 등록`); cache = {}; const fired = status === '판매중' ? [fireNew(p)] : []; return ok(fireMsg(fired) ? '상품을 등록했습니다 · ' + fireMsg(fired) : '상품을 등록했습니다', { product: product(p.id), fired });
  });
}
const launchProduct = (id) => saveProduct(id, { status: '판매중' });

/* ───────── 회원 ───────── */
const members = () => memo('m', () => G.M.map((m) => st.mp[m.id] ? Object.assign({}, m, st.mp[m.id]) : m).concat(st.newMembers.map((m) => st.mp[m.id] ? Object.assign({}, m, st.mp[m.id]) : m)));
const member = (id) => members()[id - 1] || null;
const pm = (id, o) => { st.mp[id] = Object.assign(st.mp[id] || {}, o); delete cache.m; delete cache.last; };
/* 최근 접속은 방문 기록과 주문·신청·장바구니·찜·동의 가운데 가장 늦은 때 */
const orderAct = () => memo('oa', () => { const a = {}; orders().forEach((o) => { const t = o.claim && o.claim.at > o.at ? o.claim.at : o.at; if (!a[o.memberId] || t > a[o.memberId]) a[o.memberId] = t; }); return a; });
const visitDay = (m) => { if (m.id > 1200 || st.accounts.includes(m.id)) return LAST; const o = (m.id - 1) * DAYS; for (let d = LAST; d >= 0; d--) if (G.V[o + d]) return d; return Math.max(0, m.jd); };
const lastSeenAt = (m) => { const d = visitDay(m); let t = dayStr(d) + ' ' + p2(d === LAST ? 7 + m.id % 7 : 9 + m.id % 13) + ':' + p2(m.id * 7 % 60); const up = (x) => { if (x && x > t) t = x; }; up(orderAct()[m.id]); [m.cart, m.wish, m.restock, m.consentHistory].forEach((l) => l.forEach((x) => up(x.at))); return t; };
const lastSeenDay = (m) => toDay(lastSeenAt(m).slice(0, 10));
const statsAll = () => memo('ms', () => { const a = {}; orders().forEach((o) => { if (o.state === '취소 완료') return; const x = a[o.memberId] = a[o.memberId] || { spent: 0, orders: 0, lastBuy: null }; x.spent += net(o); x.orders++; if (!x.lastBuy) x.lastBuy = o.at; }); return a; });
const memberStats = (id) => { const m = member(id); return Object.assign({ spent: 0, orders: 0, lastBuy: null }, statsAll()[id], { lastSeen: lastSeenAt(m) }); };
function customers(f) {
  f = f || {}; let l = members().slice(); const q = norm(f.q || ''); if (q) l = l.filter((m) => norm(m.name).includes(q) || m.email.toLowerCase().includes(q) || m.phone.replace(/-/g, '').includes(q.replace(/-/g, '')) || String(m.id) === q);
  if (f.grade && f.grade !== 'all') l = l.filter((m) => m.grade === f.grade); if (f.interest && f.interest !== 'all') l = l.filter((m) => m.interests.includes(f.interest)); if (f.consent === 'yes') l = l.filter((m) => m.consent.marketing); if (f.consent === 'no') l = l.filter((m) => !m.consent.marketing);
  const byCh = { all: l.length, app: l.filter((m) => m.ch === '앱').length }; byCh.web = byCh.all - byCh.app; if (f.ch === 'web') l = l.filter((m) => m.ch === '웹'); if (f.ch === 'app') l = l.filter((m) => m.ch === '앱');
  const s = statsAll(), g = (m, k) => (s[m.id] || {})[k] || 0; const so = f.sort || 'joined'; l.sort(so === 'spent' ? (a, b) => g(b, 'spent') - g(a, 'spent') : so === 'last' ? (a, b) => String(g(b, 'lastBuy') || '').localeCompare(String(g(a, 'lastBuy') || '')) : so === 'name' ? (a, b) => a.name.localeCompare(b.name, 'ko') : (a, b) => (b.seq || 0) - (a.seq || 0) || (a.joined < b.joined ? 1 : a.joined > b.joined ? -1 : b.id - a.id));
  return page(l, f, (m) => Object.assign({}, m, memberStats(m.id)), { byCh });
}
const page = (l, f, map, o) => { const size = f.size || 20, pages = Math.max(1, Math.ceil(l.length / size)), pg = Math.min(Math.max(1, f.page || 1), pages); return Object.assign({ rows: l.slice((pg - 1) * size, pg * size).map(map || ((x) => x)), all: l, total: l.length, page: pg, pages, size }, o); };
const setGrade = (id, g) => tx(() => { const m = member(id); if (!m || !GRADES.includes(g)) return no('등급을 선택해 주세요', { errors: { grade: '등급을 선택해 주세요' } }); pm(id, { grade: g }); slog('회원', `${m.name} 등급 ${m.grade} → ${g}`); return ok(`등급을 ${josa(g, '으로/로')} 저장했습니다`); });
const memberOrders = (id) => orders().filter((o) => o.memberId === id);
function memberPushes(id) {
  const m = member(id), l = []; if (!m || (m.firstLogin === null)) return l; const r30 = pushes().filter((p) => p.state === '발송 완료');
  r30.forEach((p) => { if (p.live) { if (!(p.ids || []).includes(id)) return; const n = st.notis.find((x) => x.mid === id && x.pushId === p.id); l.push({ at: p.at, title: n ? n.title : p.title, type: p.type, ok: true, reach: !!(n && n.read), click: !!(n && n.read), seq: p.seq }); } });
  if (id <= 1200) G.S.forEach((s) => { if (s.day < LAST - 45 || s.day < (m.inst === null ? 1e9 : m.inst)) return; let got; if (s.ids) got = s.ids.has(id); else if (s.day === LAST) got = G.autoToday[id] === s.ruleId; else got = agreeOn(m, s.day) && h2(id, strH(s.id)) < s.sent / Math.max(1, G.yes[s.day]); if (!got) return; const a = h2(id + 7, strH(s.id)); const okk = a < .985, re = okk && a < .92, n = s.kind === 'auto' ? RULE_NAME[s.ruleId] + ' 자동 알림' : s.title; l.push({ at: s.at, title: n, type: s.type, ok: okk, reach: re, click: re && h2(id + 11, strH(s.id)) < s.click / Math.max(1, s.reach) }); });
  if (id === 1) st.notis.filter((n) => n.mid === 1 && !n.pushId && n.seq < 100).forEach((n) => l.push({ at: n.at, title: n.title, type: n.type, ok: true, reach: true, click: n.read })); return l.sort((a, b) => (b.seq || 0) - (a.seq || 0) || (a.at < b.at ? 1 : -1)).filter((x, i, a) => a.findIndex((y) => y.at === x.at && y.title === x.title) === i);
}
const RULE_NAME = { new: '신상품', restock: '재입고', price: '가격 변동', coupon: '쿠폰 발급', expire: '쿠폰 만료', mileage: '마일리지 소멸', cart: '장바구니' };
function mileageLog(id) { const m = member(id); if (!m) return []; const live = (st.mp[id] || {}).mlog || []; let seed; if (id === 1) seed = [{ at: '2026-12-12 15:10', kind: '적립', amt: 4180, memo: '블랙 퀼팅 숏 패딩 구매' }, { at: '2026-12-09 20:05', kind: '사용', amt: -50000, memo: '주문 H261209-9003' }, { at: '2026-12-01 10:00', kind: '지급', amt: 5000, memo: 'GOLD 등급 혜택' }, { at: '2026-11-14 00:00', kind: '소멸', amt: -1500, memo: '유효 기간 지남' }, { at: '2026-01-14 11:20', kind: '적립', amt: 3200, memo: '웹 주문 구매 적립' }, { at: '2025-12-31 10:00', kind: '지급', amt: 51520, memo: '2025년 이전 잔액' }]; else { const b = G.M[id - 1] ? G.M[id - 1].mileage : 0; seed = b ? [{ at: '2026-11-03 10:00', kind: '적립', amt: b - Math.floor(b / 300) * 100, memo: '구매 적립' }, { at: '2026-10-01 10:00', kind: '지급', amt: Math.floor(b / 300) * 100, memo: '등급 혜택' }].filter((x) => x.amt) : []; } return live.concat(seed); }
const addM = (id, kind, amt, memo, exp) => { const m = member(id), o = { mileage: m.mileage + amt, mlog: [{ at: NOW, kind, amt, memo }].concat((st.mp[id] || {}).mlog || []) }; if (amt < 0 && m.expiring) { const left = m.expiring.amt + amt; o.expiring = left > 0 ? { amt: left, date: m.expiring.date } : null; } if (exp && !m.expiring) o.expiring = { amt, date: exp }; pm(id, o); };
const revealPhone = (id) => tx(() => { const m = member(id); seq(); st.access.unshift({ at: stamp().slice(0, 19), staff: who(), memberId: id, what: '전화번호' }); st.access = st.access.slice(0, 100); return ok('열람 기록을 남겼습니다', { phone: m.phone }); });
const accessLog = (id) => { load(); return id ? st.access.filter((a) => a.memberId === id) : st.access.slice(); };

/* ───────── 주문 ───────── */
const net = (o) => o.total - (o.refund || 0);
const allO = () => memo('o', () => { const a = G.O.map((o) => st.op[o.id] ? Object.assign({}, o, st.op[o.id]) : o).reverse(); return st.orders.concat(a); });
function orders(f) {
  if (!f) return allO(); let l = allO(); if (f.memberId) l = l.filter((o) => o.memberId === f.memberId); if (f.from) l = l.filter((o) => o.at.slice(0, 10) >= f.from); if (f.to) l = l.filter((o) => o.at.slice(0, 10) <= f.to); if (f.q) { const q = norm(f.q); l = l.filter((o) => norm(o.id).includes(q) || norm(member(o.memberId).name).includes(q) || o.items.some((i) => norm(i.name).includes(q))); }
  const byCh = { all: l.length, app: l.filter((o) => o.ch === 'app').length }; byCh.web = byCh.all - byCh.app; if (f.ch && f.ch !== 'all') l = l.filter((o) => o.ch === f.ch); const byState = {}; ORDER_STATES.forEach((s) => byState[s] = 0); l.forEach((o) => byState[o.state]++); const base = l.length; if (f.state && f.state !== 'all') l = l.filter((o) => o.state === f.state); return page(l, f, null, { byState, byCh, base, sum: sum(l, net) });
}
const order = (id) => allO().find((o) => o.id === id) || null;
const setO = (id, o) => { const i = st.orders.findIndex((x) => x.id === id); if (i >= 0) Object.assign(st.orders[i], o); else st.op[id] = Object.assign(st.op[id] || {}, o); ['o', 'ms', 's30'].forEach((k) => delete cache[k]); };
function track(id) {
  const o = order(id); if (!o) return null; const t = o.at, ship = o.shippedAt || addMin(t, 60 * 22), pick1 = o.pickedAt, names = ['결제 완료', '출고 대기', '택배사 인수', '배송 중', '배송 완료']; const s = o.claim && o.claim.state === '신청' ? '배송 완료' : o.state; const cur = s === '출고 대기' ? 1 : s === '배송 중' ? 3 : s === '취소 완료' ? 0 : 4;
  const live = !!o.shippedAt, cl = (x) => x > NOW ? NOW : x; const at = [t, cl(addMin(t, 9)), cl(pick1 || (live ? ship : addMin(ship, 150))), cl(live ? ship : addMin(ship, 690)), cl(o.deliveredAt || addMin(ship, 60 * 26))]; const hub = ['이천 물류센터', '옥천 허브', o.addr.road.split(' ').slice(0, 2).join(' ') + ' 집배점'];
  const logs = [{ at: at[0], place: '하늬울', text: '결제를 확인했습니다' }]; if (cur >= 1) logs.push({ at: at[1], place: hub[0], text: '상품을 포장하고 있습니다' }); if (cur >= 2) logs.push({ at: at[2], place: hub[0], text: '택배사가 상품을 받았습니다' }); if (cur >= 3) logs.push({ at: at[3], place: hub[live ? 0 : 1], text: '도착 지역으로 이동하고 있습니다' }); if (cur >= 4) logs.push({ at: at[4], place: hub[2], text: '배송을 마쳤습니다' });
  return { steps: names.map((name, i) => ({ name, at: i <= cur ? at[i] : null, done: i < cur, cur: i === cur })), cur, logs: logs.reverse(), invoice: o.invoice };
}
function claimable(id) { const o = order(id), n = { cancel: false, exchange: false, return: false, why: '' }; if (!o) return n; if (o.state === '출고 대기') return Object.assign(n, { cancel: true }); if (o.state === '배송 중') return Object.assign(n, { why: '배송이 끝나면 교환·반품을 신청할 수 있어요' }); if (o.state === '배송 완료') { if (toDay(o.deliveredAt || track(id).steps[4].at) >= LAST - 7) return Object.assign(n, { exchange: true, return: true }); return Object.assign(n, { why: '배송 완료 뒤 7일이 지났어요' }); } return Object.assign(n, { why: o.claim ? `${fmt.date(o.claim.at)}에 ${o.claim.typeName}${o.claim.state === '신청' ? '을 신청했어요' : o.claim.type === 'cancel' ? '했어요' : '을 마쳤어요'}`.replace('취소을', '취소를') : '' }); }
const refundOf = (id, items) => { const o = order(id), amt = sum(items, (x) => o.items[x.i].price * x.qty); return shareOf(o.total - o.ship, o.goods, amt); };
function backCoupons(o) { const m = member(o.memberId); pm(m.id, { coupons: m.coupons.map((c) => c.used === o.id ? Object.assign({}, c, { used: null }) : c) }); }
function claim(id, d) {
  return tx(() => {
    const o = order(id), can = claimable(id), er = {}; if (!o || !can[d.type]) return no(can.why || '신청할 수 없는 상태예요', { errors: {} }); if (!d.reason) er.reason = '사유를 선택해 주세요'; const items = d.type === 'cancel' ? o.items.map((x, i) => ({ i, qty: x.qty, toSize: null })) : (d.items || []).filter((x) => x.qty > 0); if (!items.length) er.items = '상품을 선택해 주세요';
    if (d.type === 'exchange') items.forEach((x) => { if (!x.toSize) er.toSize = '바꿀 사이즈를 선택해 주세요'; else if (x.toSize === o.items[x.i].size) er.toSize = '지금과 다른 사이즈를 선택해 주세요'; else if (qty(o.items[x.i].pid, x.toSize) < x.qty) er.toSize = '선택한 사이즈는 품절이에요'; }); if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er });
    const refund = d.type === 'cancel' ? o.total : d.type === 'return' ? refundOf(id, items) : 0; const cl = { type: d.type, typeName: CLAIM_NAME[d.type], reason: d.reason, items, refund, at: NOW, state: d.type === 'cancel' ? '승인' : '신청' };
    if (d.type === 'cancel') { setO(id, { state: '취소 완료', claim: cl, refund: o.total }); o.items.forEach((x) => stockBack(x.pid, x.size, x.qty)); backCoupons(o); if (o.mileage) addM(o.memberId, '환급', o.mileage, '주문 취소 ' + id); slog('주문', `${id} 취소, 재고 되돌림`); slog('결제', `${id} ${won(o.total)} 환불`); } else { setO(id, { state: CLAIM_NAME[d.type] + ' 신청', claim: cl }); slog('주문', `${id} ${CLAIM_NAME[d.type]} 신청`); }
    return ok(d.type === 'cancel' ? '주문을 취소했습니다' : `${josa(CLAIM_NAME[d.type], '을/를')} 신청했습니다`, { refund, order: order(id) });
  });
}
function stockBack(pid, size, n) { const p = st.products.find((x) => x.id === pid), z = p && p.sizes.find((x) => x.s === size); if (z) setStock(p, { [size]: z.q + n }); }
function approveClaim(id) {
  return tx(() => {
    const o = order(id), c = o && o.claim; if (!c || c.state !== '신청') return no('승인할 신청이 없습니다'); if (c.type === 'exchange') { for (const x of c.items) { const it = o.items[x.i]; if (qty(it.pid, x.toSize) < x.qty) return no(`${it.name} ${x.toSize} 재고가 없어 승인할 수 없습니다`); } }
    c.items.forEach((x) => { const it = o.items[x.i]; stockBack(it.pid, it.size, x.qty); if (c.type === 'exchange') { const p = st.products.find((y) => y.id === it.pid), z = p.sizes.find((y) => y.s === x.toSize); setStock(p, { [x.toSize]: z.q - x.qty }); } });
    const items = c.type === 'exchange' ? o.items.map((it, i) => { const x = c.items.find((y) => y.i === i); return x && x.qty === it.qty ? Object.assign({}, it, { size: x.toSize }) : it; }) : o.items; setO(id, { state: c.typeName + ' 완료', claim: Object.assign({}, c, { state: '승인', doneAt: NOW }), refund: c.type === 'return' ? c.refund : 0, items }); slog('주문', `${id} ${c.typeName} 승인`); if (c.refund) slog('결제', `${id} ${won(c.refund)} 환불`);
    direct(o.memberId, { type: 'delivery', sub: 'claim', title: `${josa(c.typeName, '이/가')} 승인됐어요`, body: c.refund ? `${won(c.refund)}을 결제 수단으로 돌려드려요.` : `${o.items[c.items[0].i].name} ${c.items[0].toSize} 사이즈를 보내 드릴게요.`, img: imgOf(o.items[0].pid), link: '#/order/' + id }); return ok(`${josa(c.typeName, '을/를')} 승인했습니다`, { order: order(id) });
  });
}
const imgOf = (pid) => (product(pid) || {}).img || null; const titleOf = (o) => o.items[0].name + (o.items.length > 1 ? ` 외 ${o.items.length - 1}건` : '');
function saveOrder(id, d) {
  return tx(() => {
    const o = order(id); if (!o) return no('주문을 찾지 못했습니다'); const s = d.state || o.state, inv = d.invoice && String(d.invoice.no || '').trim() ? { co: d.invoice.co || COURIERS[0], no: String(d.invoice.no).trim() } : o.invoice, er = {};
    if (inv && !/^[\d-]{8,16}$/.test(inv.no)) er.invoice = '송장 번호는 숫자 8~16자리로 입력해 주세요'; if (s === '배송 중' && !inv) er.invoice = '송장 번호를 입력해 주세요'; if (s !== o.state && !['출고 대기', '배송 중', '배송 완료'].includes(o.state)) er.state = '취소·교환·반품 주문은 신청 승인으로 처리합니다'; if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er });
    const ch = { invoice: inv, state: s }; if (s !== o.state && s === '배송 중') { ch.shippedAt = NOW; ch.pickedAt = null; ch.deliveredAt = null; } if (s !== o.state && s === '배송 완료') { ch.deliveredAt = NOW; if (!o.shippedAt) ch.shippedAt = NOW; } if (s === '출고 대기') { ch.shippedAt = null; ch.deliveredAt = null; } setO(id, ch); let note = '';
    if (s !== o.state) { slog('주문', `${id} ${o.state} → ${s}`); const M = { '배송 중': ['상품이 출발했어요', `${titleOf(o)}, ${inv && inv.co} ${inv && inv.no}`], '배송 완료': ['상품이 도착했어요', `${titleOf(o)}. 교환·반품은 7일 안에 신청할 수 있어요.`], '출고 대기': ['출고 일정이 바뀌었어요', `${titleOf(o)}. 출발하면 다시 알려 드릴게요.`] }[s]; const sent = direct(o.memberId, { type: 'delivery', sub: s, title: M[0], body: M[1], img: imgOf(o.items[0].pid), link: `#/order/${id}/track` }); note = sent ? ' · 배송 알림을 보냈습니다' : ''; if (s === '배송 완료' && !o.earned) { const a = Math.floor(o.total * EARN[member(o.memberId).grade]); addM(o.memberId, '적립', a, titleOf(o) + ' 구매'); setO(id, { earned: a }); direct(o.memberId, { type: 'benefit', sub: 'earn', title: `마일리지 ${won(a)}이 적립됐어요`, body: `${titleOf(o)} 주문이 배송 완료됐어요.`, img: null, link: '#/mileage' }); } }
    return ok('주문을 저장했습니다' + note, { order: order(id) });
  });
}

/* ───────── 쿠폰 계산 ───────── */
const coupons = () => { load(); return st.coupons.slice(); }; const coupon = (id) => { load(); return st.coupons.find((c) => c.id === id) || null; };
const couponText = (c) => (c.type === 'rate' ? c.value + '%' : won(c.value)) + (c.max ? `, 최대 ${won(c.max)}` : '') ;
const condText = (c) => [(c.cats && c.cats.length ? c.cats.map(catName).join('·') : '전체 상품'), c.min ? `${won(c.min)} 이상` : '금액 조건 없음', c.kind === 'solo' ? '다른 쿠폰과 함께 쓸 수 없음' : c.kind === 'cart' ? '주문마다 1장' : '상품마다 1장'].join(' · ');
const held = (mid) => { const m = member(mid); return m ? m.coupons.map((h) => { const c = coupon(h.cid); if (!c) return null; const left = daysTo(h.until); return Object.assign({}, h, { coupon: c, left, state: h.used ? '사용 완료' : left < 0 || !c.on ? '만료' : '사용 가능' }); }).filter(Boolean) : []; };
const gettable = (mid) => { const m = member(mid); return coupons().filter((c) => c.on && c.issue === 'download' && c.from <= TODAY && c.to >= TODAY && !(m && m.coupons.some((h) => h.cid === c.id))); };
const inCat = (c, p) => !c.cats || !c.cats.length || c.cats.includes(p.cat);
function quote(q) {
  const ch = q.ch || 'app', L = q.lines.map((l) => { const p = product(l.pid); return { key: l.key || l.pid + ':' + l.size, p, amt: p.now * l.qty, qty: l.qty, size: l.size }; }), goods = sum(L, (l) => l.amt);
  const H = q.memberId ? held(q.memberId).filter((h) => h.state === '사용 가능').map((h) => h.coupon).filter((c, i, a) => a.indexOf(c) === i) : []; const why = {};
  const usable = H.filter((c) => { if (c.from > TODAY) { why[c.id] = `${fmt.date(c.from)}부터 쓸 수 있어요`; return false; } if (c.appOnly && ch !== 'app') { why[c.id] = '앱에서만 쓸 수 있어요'; return false; } if (c.kind === 'item') { const t = L.filter((l) => inCat(c, l.p)); if (!t.length) { why[c.id] = `${c.cats.map(catName).join('·')} 상품에만 쓸 수 있어요`; return false; } if (!t.some((l) => amount(c, l.amt))) { why[c.id] = `${c.cats ? c.cats.map(catName).join('·') + ' ' : ''}상품 금액 ${won(c.min)}부터 쓸 수 있어요`; return false; } return true; } const base = c.cats && c.cats.length ? sum(L.filter((l) => inCat(c, l.p)), (l) => l.amt) : goods; if (c.cats && c.cats.length && !base) { why[c.id] = `${c.cats.map(catName).join('·')} 상품에만 쓸 수 있어요`; return false; } if (base < (c.min || 0)) { why[c.id] = `${won(c.min)} 이상 주문에 쓸 수 있어요`; return false; } return true; });
  const items = usable.filter((c) => c.kind === 'item'), carts = usable.filter((c) => c.kind === 'cart'), solos = usable.filter((c) => c.kind === 'solo'); const res = [];
  const fin = (ap) => { const d = sum(ap, (a) => a.amount), left = goods - d; res.push({ applied: ap, discount: d, left, ship: !goods || left >= 50000 ? 0 : 3000 }); };
  const ent = (c, l, a) => ({ cid: c.id, name: c.name, kind: c.kind, line: l ? l.key : null, product: l ? l.p.name : null, amount: a });
  const baseOf = (c, ap) => sum(L.filter((l) => inCat(c, l.p)), (l) => l.amt - sum(ap.filter((a) => a.line === l.key), (a) => a.amount));
  const closeCart = (ap) => { fin(ap); carts.forEach((c) => { const a = amount(c, baseOf(c, ap)); if (a) fin(ap.concat(ent(c, null, a))); }); };
  const rec = (i, ap, u) => { if (i === L.length) return closeCart(ap); rec(i + 1, ap, u); items.forEach((c) => { if (u.has(c.id) || !inCat(c, L[i].p)) return; const a = amount(c, L[i].amt); if (!a) return; u.add(c.id); rec(i + 1, ap.concat(ent(c, L[i], a)), u); u.delete(c.id); }); };
  if (goods) { rec(0, [], new Set()); solos.forEach((c) => { const a = amount(c, baseOf(c, [])); if (a) fin([ent(c, null, a)]); }); } else fin([]);
  res.sort((a, b) => a.left + a.ship - b.left - b.ship || b.applied.length - a.applied.length); let pickd = res[0];
  if (q.auto === false) { const m = q.manual || {}, ap = []; const s = m.cart && solos.find((c) => c.id === m.cart); if (s) ap.push(ent(s, null, amount(s, baseOf(s, [])))); else { const u = new Set(); L.forEach((l) => { const c = items.find((x) => x.id === (m.items || {})[l.key]); if (c && !u.has(c.id) && inCat(c, l.p)) { const a = amount(c, l.amt); if (a) { u.add(c.id); ap.push(ent(c, l, a)); } } }); const c = carts.find((x) => x.id === m.cart); if (c) { const a = amount(c, baseOf(c, ap)); if (a) ap.push(ent(c, null, a)); } } res.length && fin(ap); pickd = res.pop(); }
  const mem = q.memberId ? member(q.memberId) : null, pay = pickd.left, maxM = mem ? Math.min(mem.mileage, pay) : 0, mil = Math.min(Math.max(0, Math.floor(q.mileage || 0)), maxM), total = pay - mil + pickd.ship; const other = res.find((x) => x.left + x.ship > res[0].left + res[0].ship);
  H.forEach((c) => { if (why[c.id] || pickd.applied.some((a) => a.cid === c.id)) return; const soloOn = pickd.applied.some((a) => a.kind === 'solo'); why[c.id] = soloOn ? '단독 쿠폰과 함께 쓸 수 없어요' : c.kind === 'solo' && pickd.applied.length ? '다른 쿠폰과 함께 쓸 수 없어요' : c.kind === 'cart' && pickd.applied.some((a) => a.kind === 'cart') ? '장바구니 쿠폰은 주문마다 1장이에요' : q.auto === false ? '' : '이 조합보다 할인이 적어요'; });
  return { goods, count: sum(L, (l) => l.qty), applied: pickd.applied, itemDiscount: sum(pickd.applied.filter((a) => a.line), (a) => a.amount), cartDiscount: sum(pickd.applied.filter((a) => !a.line), (a) => a.amount), discount: pickd.discount, mileage: mil, maxMileage: maxM, ship: pickd.ship, total, combos: res.length, best: res[0] ? res[0].left + res[0].ship : 0, next: other ? { total: other.left + other.ship, applied: other.applied, diff: other.left + other.ship - res[0].left - res[0].ship } : null, unusable: H.filter((c) => why[c.id] && !pickd.applied.some((a) => a.cid === c.id)).map((c) => ({ cid: c.id, coupon: c, reason: why[c.id], can: usable.includes(c) })), usable: usable.map((c) => c.id) };
}
const couponPrice = (mid, pid) => { const p = product(pid); if (!p || !mid) return { price: p ? p.now : 0, applied: [] }; const s = p.sizes[0].s, q = quote({ memberId: mid, lines: [{ pid, size: s, qty: 1 }], auto: true }); return { price: p.now - q.discount, applied: q.applied }; };
function giveC(cid, mid, via) { const c = coupon(cid), m = member(mid); if (!c || !m) return 'none'; if (m.coupons.some((h) => h.cid === cid)) return 'dup'; pm(mid, { coupons: [{ iid: mid + cid, cid, at: TODAY, until: c.to, used: null, via: via || '앱' }].concat(m.coupons) }); return 'ok'; }
const issueCoupon = (cid, mid, via) => tx(() => { const r = giveC(cid, mid, via); if (r === 'dup') return no('이미 받은 쿠폰이에요', { code: 'dup' }); if (r === 'none') return no('받을 수 없는 쿠폰이에요'); const fired = [fireCoupon(cid, [mid])]; return ok('쿠폰을 받았습니다', { fired }); });
const issueCouponTo = (cid, conds) => tx(() => { const c = coupon(cid), l = match(conds || []), got = []; let dup = 0; l.forEach((m) => { if (c.appOnly && m.ch !== '앱') return; const r = giveC(cid, m.id, '관리자'); r === 'ok' ? got.push(m.id) : dup++; }); slog('할인', `${c.name} 쿠폰 ${num(got.length)}명에게 발급`); const fired = got.length ? [fireCoupon(cid, got)] : []; return ok(`${num(got.length)}명에게 쿠폰을 발급했습니다`, { issued: got.length, dup, fired }); });
function addCoupon(d) {
  return tx(() => {
    const er = {}; if (!String(d.name || '').trim()) er.name = '쿠폰명을 입력해 주세요'; const v = posInt(d.value); if (!v) er.value = '할인 값을 입력해 주세요'; else if (d.type === 'rate' && v > 90) er.value = '할인율은 90% 이하로 입력해 주세요'; const from = d.from || TODAY, to = d.to; if (!to) er.to = '종료일을 선택해 주세요'; else if (to < from) er.to = '종료일은 시작일보다 뒤여야 합니다'; else if (to < TODAY) er.to = '오늘 이후의 종료일을 선택해 주세요'; if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er });
    const c = { id: 'c' + seq(), name: d.name.trim(), kind: d.kind || 'cart', type: d.type || 'rate', value: v, max: posInt(d.max || '') || null, min: posInt(d.min || '') || 0, cats: d.cats && d.cats.length ? d.cats : d.kind === 'item' ? CATS.map((x) => x.id) : null, appOnly: !!d.appOnly, from, to, issue: d.issue || 'download', on: true, createdAt: TODAY }; st.coupons.unshift(c); slog('할인', `${c.name} 쿠폰 등록`); return ok('쿠폰을 등록했습니다', { coupon: c });
  });
}
const setCouponOn = (id, on) => tx(() => { const c = st.coupons.find((x) => x.id === id); c.on = !!on; return ok(on ? '쿠폰을 다시 열었습니다' : '쿠폰 사용을 멈췄습니다'); });
const couponUse = () => couponRows({ from: DATA_START, to: TODAY });
const giveMileage = (mid, amt, memo, exp) => tx(() => { const n = posInt(amt), m = member(mid), er = {}; if (!m) er.member = '회원을 선택해 주세요'; if (!n) er.amount = '지급할 마일리지를 1 이상으로 입력해 주세요'; else if (n > 1000000) er.amount = '한 번에 1,000,000까지 지급할 수 있습니다'; if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er }); addM(mid, '지급', n, memo || '관리자 지급', exp); st.gives.unshift({ at: NOW, memberId: mid, name: m.name, amt: n, memo: memo || '관리자 지급', staff: who(), seq: seq() }); slog('회원', `${m.name} 마일리지 ${won(n)} 지급`); direct(mid, { type: 'benefit', sub: 'give', title: `마일리지 ${won(n)}을 드렸어요`, body: memo || '마일리지 내역에서 확인해 보세요.', img: null, link: '#/mileage' }); return ok(`${m.name}님에게 마일리지 ${won(n)}을 지급했습니다`); });
const mileageGivings = () => { load(); return st.gives.concat([{ at: '2026-12-01 10:00', memberId: 1, name: '한지우', amt: 5000, memo: 'GOLD 등급 혜택', staff: '강유나' }]); };

/* ───────── 주문하기 ───────── */
function placeOrder(d) {
  return tx(() => {
    const m = member(d.memberId); if (!m) return no('로그인이 필요해요', { code: 'login' }); if (!d.lines.length) return no('주문할 상품이 없어요', { code: 'empty' });
    for (const l of d.lines) { const p = product(l.pid), left = qty(l.pid, l.size); if (!p || p.status !== '판매중' || left < l.qty) { slog('재고', `재고 부족으로 주문 막음 · ${p ? p.name : l.pid} ${l.size}`, '막음'); return no(left < 1 || !p || p.status !== '판매중' ? '방금 품절되어 결제하지 않았습니다' : `남은 수량이 ${left}개라 결제하지 않았습니다`, { code: 'soldout', line: l, left, keep: true }); } }
    const addr = m.addresses.find((a) => a.id === d.addressId) || m.addresses[0]; if (!addr) return no('배송지를 입력해 주세요', { code: 'address', errors: { address: '배송지를 입력해 주세요' } }); if (!d.pay) return no('결제 수단을 선택해 주세요', { code: 'pay', errors: { pay: '결제 수단을 선택해 주세요' } });
    const q = quote(d), n = seq(), id = 'H261216-' + (9100 + n - 100); const items = d.lines.map((l) => { const p = product(l.pid); return { pid: p.id, name: p.name, size: l.size, qty: l.qty, price: p.now, amt: p.now * l.qty }; }); const push = st.click && st.click.mid === m.id && st.pushes.some((p) => p.id === st.click.id) ? st.click.id : null;
    const o = { id, memberId: m.id, ch: 'app', at: NOW, items, goods: q.goods, applied: q.applied, discount: q.discount, mileage: q.mileage, ship: q.ship, total: q.total, pay: d.pay, state: '출고 대기', invoice: null, addr, claim: null, refund: 0, push, inflow: push ? -1 : .9, seq: n };
    d.lines.forEach((l) => { const p = st.products.find((x) => x.id === l.pid), z = p.sizes.find((x) => x.s === l.size); z.q -= l.qty; slog('재고', `${p.name} ${l.size} ${z.q + l.qty}개 → ${z.q}개`); }); st.orders.unshift(o);
    const keys = d.lines.map((l) => l.pid + ':' + l.size); pm(m.id, { coupons: m.coupons.map((h) => !h.used && q.applied.some((a) => a.cid === h.cid) ? Object.assign({}, h, { used: id }) : h), cart: m.cart.filter((c) => !keys.includes(c.key)), cartSent: 0 }); if (q.mileage) addM(m.id, '사용', -q.mileage, '주문 ' + id);
    if (push) { const p = st.pushes.find((x) => x.id === push); p.buy++; p.revenue += q.total; st.click = null; } slog('주문', `앱 주문 ${id} 등록`); slog('결제', `${id} ${won(q.total)} 승인`); st.ck = null; return ok('주문이 완료되었습니다', { order: o });
  });
}

/* ───────── 푸시 대상과 발송 ───────── */
const boughtBy = () => memo('bb', () => { const b = {}; allO().forEach((o) => { if (o.state === '취소 완료') return; const x = b[o.memberId] = b[o.memberId] || {}; o.items.forEach((i) => { if (!x[i.pid]) x[i.pid] = o.at; }); }); return b; });
const opt = (l) => l.map(([v, label]) => ({ v, label })); const pOpt = () => allP().map((p) => ({ v: p.id, label: p.name }));
const TARGET_TYPES = [
  { id: 'grade', name: '회원 등급', options: () => opt(GRADES.map((g) => [g, g])), test: (m, v) => m.grade === v }, { id: 'interest', name: '관심 카테고리', options: () => CATS.map((c) => ({ v: c.id, label: c.name })), test: (m, v) => m.interests.includes(v) },
  { id: 'bought', name: '구매 이력', options: () => [{ v: 'any', label: '한 번이라도 구매' }].concat(CATS.map((c) => ({ v: c.id, label: c.name + ' 구매' })), pOpt()), test: (m, v) => { const b = boughtBy()[m.id]; if (!b) return false; if (v === 'any') return true; return CATS.some((c) => c.id === v) ? Object.keys(b).some((p) => (product(p) || {}).cat === v) : !!b[v]; } },
  { id: 'nobuy', name: '미구매 기간', options: () => opt([['30', '30일 넘게 구매 없음'], ['60', '60일 넘게 구매 없음'], ['90', '90일 넘게 구매 없음'], ['180', '180일 넘게 구매 없음']]), test: (m, v) => { const l = (statsAll()[m.id] || {}).lastBuy; return !l || LAST - toDay(l) > +v; } },
  { id: 'cart', name: '장바구니', options: () => [{ v: 'any', label: '담은 상품 있음' }].concat(pOpt()), test: (m, v) => v === 'any' ? m.cart.length > 0 : m.cart.some((c) => c.pid === v) }, { id: 'wish', name: '위시리스트', options: () => [{ v: 'any', label: '찜한 상품 있음' }].concat(pOpt()), test: (m, v) => v === 'any' ? m.wish.length > 0 : m.wish.some((c) => c.pid === v) },
  { id: 'coupon', name: '쿠폰 보유', options: () => [{ v: 'any', label: '쓸 수 있는 쿠폰 있음' }, { v: 'none', label: '쓸 수 있는 쿠폰 없음' }].concat(coupons().map((c) => ({ v: c.id, label: c.name }))), test: (m, v) => { const l = m.coupons.filter((h) => !h.used && daysTo(h.until) >= 0); return v === 'any' ? l.length > 0 : v === 'none' ? !l.length : l.some((h) => h.cid === v); } }
];
const match = (conds) => { const t = (conds || []).map((c) => [TARGET_TYPES.find((x) => x.id === c.type), c.value]).filter((x) => x[0] && x[1]); return members().filter((m) => t.every(([a, v]) => a.test(m, v))); };
const condLabel = (c) => { const t = TARGET_TYPES.find((x) => x.id === c.type); if (!t) return ''; const o = t.options().find((x) => x.v === c.value); return `${t.name}: ${o ? o.label : '선택 전'}`; };
const got = (m) => (G.morning.has(m.id) ? 1 : 0) + (G.autoToday[m.id] === 'cart' ? 1 : 0) + (st.today[m.id] || 0);
function narrow(l, o) {
  const c = { matched: l.length, noapp: 0, refused: 0, limited: 0, dup: 0, sent: 0, ids: [] }; let seen = null;
  if (o.dedupe) { seen = new Set(); if (!o.key && (o.link === '#/exhibition/gift' && o.title === '선물 포장, 22일까지 받아요')) G.gift.forEach((i) => seen.add(i)); if (!o.key && (o.link === '#/event/snow' && o.title === '수요일 출석, 세 번째 도장')) G.morning.forEach((i) => seen.add(i)); st.pushes.forEach((p) => { if (p.state === '발송 완료' && p.kind !== 'test' && p.ids && p.id !== o.id && (o.key ? p.key === o.key : !p.key && p.title === o.title && p.link === o.link)) p.ids.forEach((i) => seen.add(i)); }); }
  if (o.done) Object.assign(c, { done: true, later: 0 }); l.forEach((m) => { if (o.done && o.done(m)) { if (o.later(m)) c.later++; return c.dup++; } if (m.firstLogin === null) return c.noapp++; if ((o.ad !== false && !m.consent.marketing) || (o.type && m.consent[o.type] === false)) return c.refused++; if (o.ad !== false && got(m) >= st.limits.count) return c.limited++; if (seen && seen.has(m.id)) return c.dup++; c.sent++; c.ids.push(m.id); }); return c;
}
const audience = (conds, o) => { load(); return narrow(match(conds), Object.assign({ dedupe: true, ad: true, type: 'event' }, o)); };
const quiet = (hm) => { const { from, to } = st.limits; return from === to ? false : from < to ? hm >= from && hm < to : hm >= from || hm < to; };
const nextOpen = (at) => { const d = at.slice(0, 10), hm = at.slice(11, 16), { to } = st.limits; return (hm < to ? d : dayStr(toDay(d) + 1)) + ' ' + to; };
/* 앱에 로그인한 적이 있는 계정의 알림함에만 실제로 쌓는다 */
function deliver(ids, p, text) { const s = new Set(ids); st.accounts.forEach((mid) => { if (!s.has(mid)) return; const t = text ? text(member(mid)) : p; const n = seq(); st.notis.unshift({ id: 'n' + n, mid, type: p.type, sub: p.sub || p.ruleId || 'push', at: NOW, title: t.title, body: t.body, img: t.img === undefined ? p.img : t.img, link: t.link || p.link, read: false, seq: n, pushId: p.id }); }); }
function direct(mid, p) { const m = member(mid); if (m.firstLogin === null || m.consent[p.type] === false || !st.accounts.includes(mid)) return false; const n = seq(); st.notis.unshift(Object.assign({ id: 'n' + n, mid, at: NOW, read: false, seq: n, pushId: null }, p)); return true; }
function record(p, c, text) { const n = seq(); const f = Math.round(c.sent * .014); Object.assign(p, { id: 'p' + n, seq: n, at: NOW, state: '발송 완료', live: true, counts: { matched: c.matched, noapp: c.noapp, refused: c.refused, limited: c.limited, dup: c.dup, sent: c.sent, done: c.done, later: c.later }, sent: c.sent, ok: c.sent - f, fail: f, reach: 0, click: 0, buy: 0, revenue: 0, ids: c.ids }); st.pushes.unshift(p); if (p.ad !== false) c.ids.forEach((i) => st.today[i] = (st.today[i] || 0) + 1); deliver(c.ids, p, text); return p; }
function checkPush(d, when) { load(); const er = {}; const t = String(d.title || '').trim(), b = String(d.body || '').trim(); if (!t) er.title = '제목을 입력해 주세요'; else if (t.length > 40) er.title = '제목은 40자까지 쓸 수 있습니다'; if (!b) er.body = '본문을 입력해 주세요'; else if (b.length > 120) er.body = '본문은 120자까지 쓸 수 있습니다'; if (!d.link) er.link = '연결할 화면을 선택해 주세요'; if ((d.conds || []).some((c) => !c.value)) er.conds = '조건의 값을 선택해 주세요'; if (when) { const at = `${when.date || ''} ${when.time || ''}`; if (!/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(at)) er.when = '날짜와 시각을 선택해 주세요'; else if (at <= NOW) er.when = '지금 이후의 시각을 선택해 주세요'; else if (quiet(when.time)) er.when = `${st.limits.from}~${st.limits.to}에는 보내지 않습니다. ${fmt.dt(nextOpen(at))} 이후로 선택해 주세요`; } return er; }
function sendPush(d, mode, when) {
  return tx(() => {
    const er = checkPush(d, mode === 'later' ? when || {} : null); if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er }); const base = { kind: 'manual', type: d.type || 'event', title: d.title.trim(), body: d.body.trim(), img: d.img || null, link: d.link, conds: clone(d.conds || []), dedupe: d.dedupe !== false, by: who() };
    if (mode === 'test') { const n = seq(), m = member(1); const p = Object.assign(base, { kind: 'test', ad: false }); record(p, { matched: 1, noapp: 0, refused: 0, limited: 0, dup: 0, sent: 1, ids: [1] }, null); return ok(`${m.name}님에게 테스트로 보냈습니다`, { push: p, counts: p.counts }); }
    if (mode === 'later') { const p = Object.assign(base, { id: 'p' + seq(), seq: st.seq, at: `${when.date} ${when.time}`, state: '예약' }); st.pushes.unshift(p); return ok(`${fmt.dt(p.at)}에 보내도록 예약했습니다`, { push: wrapPush(p) }); }
    if (quiet(TIME)) return no(`${st.limits.from}~${st.limits.to}에는 보내지 않습니다`, { code: 'quiet', next: nextOpen(NOW) }); const c = narrow(match(base.conds), base); if (!c.sent) return no('보낼 수 있는 회원이 없습니다', { code: 'empty', counts: c }); record(base, c, null); return ok(`${num(c.sent)}명에게 보냈습니다`, { push: wrapPush(base), counts: c });
  });
}
const updatePush = (id, d) => tx(() => { const p = st.pushes.find((x) => x.id === id); if (!p || p.state !== '예약') return no('이미 보냈거나 취소한 푸시는 고칠 수 없습니다'); const n = Object.assign({}, p, d); const w = { date: d.date || p.at.slice(0, 10), time: d.time || p.at.slice(11) }; const er = checkPush(n, w); if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er });['title', 'body', 'img', 'link', 'conds', 'dedupe', 'type'].forEach((k) => { if (k in d) p[k] = d[k]; }); p.at = w.date + ' ' + w.time; return ok(`예약 시각을 ${josa(fmt.dt(p.at), '으로/로')} 바꿨습니다`, { push: wrapPush(p) }); });
const cancelPush = (id) => tx(() => { const p = st.pushes.find((x) => x.id === id); if (!p || p.state !== '예약') return no('예약된 푸시만 취소할 수 있습니다'); p.state = '취소됨'; return ok('예약을 취소했습니다'); });
const pushSales = () => memo('psale', () => { const m = {}; allO().forEach((o) => { if (!o.push || o.state === '취소 완료') return; const x = m[o.push] = m[o.push] || { buy: 0, revenue: 0 }; x.buy++; x.revenue += net(o); }); return m; });
const wrapPush = (p) => { const s = pushSales()[p.id] || { buy: 0, revenue: 0 }; const o = Object.assign({}, p, p.state === '발송 완료' ? { fail: p.sent - p.ok, buy: s.buy, revenue: s.revenue } : { counts: p.state === '예약' && p.kind !== 'auto' ? narrow(match(p.conds), p) : p.counts || null }); if (o.ids instanceof Set) o.ids = [...o.ids]; return o; };
const pushes = (f) => { const l = memo('pl', () => { const seeds = G.S.filter((s) => s.kind === 'manual').sort((a, b) => a.at < b.at ? 1 : -1).map(wrapPush); const lv = st.pushes.map(wrapPush), w = (s) => s === '예약' ? 0 : 1; return lv.filter((p) => p.state === '예약').sort((a, b) => a.at < b.at ? -1 : 1).concat(lv.filter((p) => p.state !== '예약').concat(seeds).sort((a, b) => w(a.state) - w(b.state) || (a.live ? b.live ? b.seq - a.seq : -1 : b.live ? 1 : a.at.slice(0, 10) > TODAY ? 1 : a.at < b.at ? 1 : -1))); }); if (!f) return l; return l.filter((p) => (!f.state || f.state === 'all' || p.state === f.state) && (!f.kind || f.kind === 'all' || p.kind === f.kind) && (!f.q || norm(p.title).includes(norm(f.q)))); };
const push = (id) => { const p = pushes().find((x) => x.id === id); return p || null; };
/* 발송 금지 시간을 앱 문장으로: '밤 9시부터 아침 8시까지' */
const hourText = (t) => { const h = +t.slice(0, 2), m = +t.slice(3), n = h < 6 ? '새벽' : h < 9 ? '아침' : h < 12 ? '오전' : h === 12 ? '낮' : h < 18 ? '오후' : h < 21 ? '저녁' : '밤'; return `${h ? n : '밤'} ${h % 12 || 12}시${m ? ` ${m}분` : ''}`; };
const quietText = () => { load(); const { from, to } = st.limits; return from === to ? '' : `${hourText(from)}부터 ${hourText(to)}까지`; };
const limits = () => { load(); return Object.assign({}, st.limits); };
const saveLimits = (d) => tx(() => { const n = posInt(d.count), er = {}; if (!n || n > 10) er.count = '하루 1~10회 사이로 입력해 주세요'; if (!/^\d\d:\d\d$/.test(d.from || '')) er.from = '시작 시각을 선택해 주세요'; if (!/^\d\d:\d\d$/.test(d.to || '')) er.to = '끝 시각을 선택해 주세요'; if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er }); st.limits = { count: n, from: d.from, to: d.to }; return ok('발송 제한을 저장했습니다'); });

/* ───────── 자동화 ───────── */
const rules = () => { load(); return st.rules.map((r) => Object.assign({}, r)); }; const rule = (id) => rules().find((r) => r.id === id) || null;
const JP = ['이/가', '은/는', '을/를', '과/와', '으로/로', '이에요/예요', '이라/라'], JF = {}; JP.forEach((p) => { const [a, b] = p.split('/'); [a, b, `${a}(${b})`, `${b}(${a})`].forEach((x) => JF[x] = p); }); JF['(으)로'] = '으로/로'; JF['(이)라'] = '이라/라';
const JR = new RegExp('\\{([^}]+)\\}(?:(' + Object.keys(JF).sort((a, b) => b.length - a.length).map((x) => x.replace(/[()]/g, '\\$&')).join('|') + ')(?=\\s|$|[,.!?]))?', 'g');
const render = (t, c) => String(t || '').replace(JR, (a, k, j) => { if (!(k in c) || c[k] === undefined || c[k] === null) return a; const v = String(c[k]); return j ? josa(v, JF[j]) : v; });
const ctxP = (p, o) => Object.assign({ '상품명': p.name, '옵션': p.sizes[0].s, img: p.img, link: '#/product/' + p.id }, o);
const ctxC = (c, until) => ({ '쿠폰명': c.name, '만료일': fmt.date(until || c.to), link: '#/coupons' });
const sampleCtx = (id) => { const p = product(id === 'restock' ? 'tweed-jacket' : id === 'new' ? 'knit-dress' : id === 'price' ? 'bucket-bag' : 'cable-knit') || allP()[0]; const c = coupon('c-solo-18') || st.coupons[0]; return Object.assign(ctxP(p), ctxC(c), { '고객명': member(1).name, '이전가격': won(p.price), '현재가격': won(p.sale || Math.floor(p.price * .9)), '마일리지': '3,200원' }, id === 'mileage' ? { '만료일': '2027.01.14' } : {}, { img: ['new', 'restock', 'price', 'cart'].includes(id) ? p.img : null }); };
const alog = (id, text, sent) => { st.autoLog.unshift({ at: NOW, ruleId: id, text, sent: sent || 0, seq: seq() }); st.autoLog = st.autoLog.slice(0, 80); };
const recent30 = (m) => LAST - lastSeenDay(m) <= 30;
/* 자동 알림 발송 기록 — 규칙·회원·대상(쿠폰·소멸분·상품·옵션·장바구니 상품)마다 [보낸 횟수, 마지막 시각].
   샘플 알림함(한지우)과 오늘 아침 자동 발송(씨앗)도 같은 기록으로 센다. 주기(한 번만·최대 N번)는 이 기록으로 적용한다 */
const sent0 = () => G.sent0 || (G.sent0 = (() => {
  const s = {}, add = (k, mid, at) => { (s[k] = s[k] || {})[mid] = [1, at]; }, m1 = G.M[0];
  m1.coupons.forEach((h) => { if (h.cid === 'c-knit-10') add('coupon|' + h.cid, 1, '2026-12-05 09:00'); });
  m1.cart.forEach((c) => { if (c.pid === 'wool-slacks') add(`cart|${c.key}@${c.at}`, 1, '2026-12-15 11:05'); }); add('price|satin-blouse@98100', 1, '2026-11-30 14:00');
  G.M.forEach((m) => { m.restock.forEach((x) => { if (x.sent) add(`restock|${x.pid}:${x.size}@${x.at}`, m.id, x.sent); }); const k = G.autoToday[m.id];
    if (G.exp0.has(m.id)) m.coupons.forEach((h) => { if (!h.used && daysTo(h.until) >= 0 && daysTo(h.until) <= 3) add(`expire|${h.cid}@${h.until}`, m.id, TODAY + ' 09:30'); });
    /* 마일리지 소멸은 날마다 10:00 확인 — 소멸 30일 전이 된 날 받을 수 있던 회원에게 나갔다(한지우: 12.15 10:00) */
    const e = m.expiring; if (e && e.amt > 0 && m.inst !== null && m.inst <= toDay(e.date) - 30 && m.consent.benefit !== false && daysTo(e.date) >= 0 && daysTo(e.date) <= 30) add('mileage|' + e.date, m.id, dayStr(toDay(e.date) - 30) + ' 10:00');
    if (k === 'cart') { const c = m.cart.find((x) => hoursAgo(x.at) >= 24 + 4 + 20 / 60); if (c) add(`cart|${c.key}@${c.at}`, m.id, TODAY + ' 10:00'); } });
  return s; })());
const sentOf = (k, mid) => { const a = (sent0()[k] || {})[mid], b = ((st.sent || {})[k] || {})[mid]; return a || b ? [(a ? a[0] : 0) + (b ? b[0] : 0), b ? b[1] : a[1]] : null; };
const markSent = (k, mid) => { const o = (st.sent = st.sent || {})[k] = st.sent[k] || {}; o[mid] = [(o[mid] ? o[mid][0] : 0) + 1, NOW]; };
/* 두 번째부터는 주기 이름대로: 장바구니는 지난 알림 뒤 발송 시점만큼 지나서, 쿠폰은 만료 전날, 마일리지는 소멸 7일 전(같은 날 두 번은 없음) */
const AGAIN = { cart: (t, at, r) => hoursAgo(at) >= r.delay, expire: (t, at) => at.slice(0, 10) < TODAY && daysTo(t.until) <= 1, mileage: (t, at) => at.slice(0, 10) < TODAY && daysTo(t.date) <= 7 };
const canSend = (id, r, t, s) => !s || (s[0] < +r.repeat && !!AGAIN[id] && AGAIN[id](t, s[1], r));
const nb = (r, m, pid) => !(r.exclude.includes('bought') && bought(m, pid));
/* 규칙별 대상: 회원 m 의 대상 목록(비면 조건 밖). p 가 없으면 '지금 대상' 미리보기용으로 전부 */
const TG = {
  new: (m, r, p) => m.interests.includes(p.cat) && (r.target !== 'interest30' || recent30(m)) && nb(r, m, p.id) ? [{ k: 'new|' + p.id }] : [],
  restock: (m, r, p, s) => m.restock.filter((x) => (!p || (x.pid === p.id && (r.target === 'product' || x.size === s))) && nb(r, m, x.pid)).map((x) => ({ k: `restock|${x.pid}:${x.size}@${x.n || x.at}`, was: x.sent, x })),
  price: (m, r, p, b) => m.wish.map((w) => w.pid).concat(r.target === 'wishcart' ? m.cart.map((c) => c.pid) : []).filter((pid, i, a) => a.indexOf(pid) === i && (!p || pid === p.id) && nb(r, m, pid)).map((pid) => ({ k: `price|${pid}@${p ? b : (product(pid) || {}).now}` })),
  coupon: (m, r, cid) => r.target !== 'received30' || recent30(m) ? m.coupons.filter((h) => cid ? h.cid === cid : !h.used).map((h) => ({ k: 'coupon|' + h.cid })) : [],
  expire: (m, r) => r.target === 'unusedtop' && !['GOLD', 'VIP'].includes(m.grade) ? [] : m.coupons.filter((h) => !h.used && daysTo(h.until) >= 0 && daysTo(h.until) <= r.delay && (coupon(h.cid) || {}).on).sort((a, b) => a.until < b.until ? -1 : 1).map((h) => ({ k: `expire|${h.cid}@${h.until}`, h, until: h.until })),
  mileage: (m, r) => m.expiring && m.expiring.amt > 0 && daysTo(m.expiring.date) >= 0 && daysTo(m.expiring.date) <= r.delay && (r.target !== 'expiring1000' || m.expiring.amt >= 1000) ? [{ k: 'mileage|' + m.expiring.date, date: m.expiring.date }] : [],
  cart: (m, r) => r.target === 'hascart10' && sum(m.cart, (x) => (product(x.pid) || { now: 0 }).now * x.qty) <= 100000 ? [] : m.cart.filter((c) => hoursAgo(c.at) >= r.delay && (!r.exclude.includes('soldout') || !soldOut(c.pid, c.size)) && !(r.exclude.includes('bought') && (boughtBy()[m.id] || {})[c.pid] > c.at)).map((c) => ({ k: `cart|${c.key}@${c.n || c.at}`, c }))
};
/* 조건에 맞는 회원(l)과 회원마다 이번에 보낼 대상(pick). pick 이 없으면 '이미 보냄', 그중 주기가 남아 다음 때를 기다리는 회원은 later */
function plan(id, r, pool, a, b) { const l = [], pick = {}, later = {}; (pool || members()).forEach((m) => { const ts = TG[id](m, r, a, b); if (!ts.length) return; l.push(m); const rec = ts.map((t) => sentOf(t.k, m.id) || (t.was ? [1, t.was] : null)); const wait = id === 'cart' && rec.some((x) => x && hoursAgo(x[1]) < r.delay); /* 장바구니는 회원마다 지난 알림 뒤 발송 시점만큼 쉰다 */ const ok = wait ? [] : ts.filter((t, k) => canSend(id, r, t, rec[k])); if (ok.length) pick[m.id] = Object.assign({ all: ok }, ok[0]); else if (rec.some((x) => !x || x[0] < +r.repeat)) later[m.id] = 1; }); return { l, pick, later }; }
const doneBy = (P) => ({ done: (m) => !P.pick[m.id], later: (m) => !!P.later[m.id] });
/* 규칙 하나를 실행한다: P=plan(), cx(m,대상)=변수 값 */
function fire(id, P, cx, o) {
  o = o || {}; const l = P.l, r = st.rules.find((x) => x.id === id), res = (x) => Object.assign({ rule: id, ruleName: r.name, sent: 0, reason: '', counts: null }, x); if (!r.on) { alog(id, '규칙이 꺼져 있어 보내지 않음' + (o.note ? ' · ' + o.note : '')); return res({ reason: '규칙이 꺼져 있음' }); }
  if (!l.length) { if (o.note) alog(id, '조건에 맞는 회원이 없음 · ' + o.note); return res({ reason: o.always ? '조건에 맞는 회원이 없음' : '' }); } const wait = !RULE_META[id].timed && r.delay > 0; if (!wait && quiet(TIME)) { alog(id, `발송 금지 시간(${st.limits.from}~${st.limits.to})이라 보내지 않음` + (o.note ? ' · ' + o.note : '')); return res({ reason: '발송 금지 시간' }); }
  const c = narrow(l, Object.assign({ type: r.type, ad: r.ad }, doneBy(P))); const t = (m) => { const x = Object.assign({ '고객명': m.name }, cx(m, P.pick[m.id])); return { title: render(r.title, x), body: render(r.body, x), img: r.img === 'product' ? x.img || null : r.img === 'none' ? null : r.img, link: x.link }; };
  const ex = [c.dup && `이미 보냄 ${num(c.dup)}명`, c.noapp && `앱 미설치 ${num(c.noapp)}명`, c.refused && `수신 거부 ${num(c.refused)}명`, c.limited && `하루 한도 ${num(c.limited)}명`].filter(Boolean).join(', ');
  if (!c.sent) { alog(id, `보낼 회원이 없음 (${ex})` + (o.note ? ' · ' + o.note : '')); return res({ reason: ex, counts: c }); }
  const m0 = member(c.ids[0]), s = t(m0); const rep = { kind: 'auto', ruleId: id, key: o.key, type: r.type, ad: r.ad, sub: { coupon: 'issue', expire: 'expire', mileage: 'vanish' }[id] || id, title: s.title.replace(m0.name, '{고객명}'), body: s.body.replace(m0.name, '{고객명}'), img: s.img, link: s.link, conds: [], dedupe: true, by: '자동' };
  c.ids.forEach((i) => (id === 'expire' ? P.pick[i].all : [P.pick[i]]).forEach((x) => markSent(x.k, i))); /* 쿠폰 만료는 곧 끝나는 쿠폰을 한 알림에 묶는다 */
  if (wait) { const n = seq(); st.pushes.unshift(Object.assign(rep, { id: 'p' + n, seq: n, at: addMin(NOW, r.delay * 60), state: '예약', counts: Object.assign({}, c, { ids: undefined }) })); alog(id, `${fmt.dt(addMin(NOW, r.delay * 60))}에 ${c.sent}명에게 보내도록 예약`); return res({ reason: `${fmt.dt(addMin(NOW, r.delay * 60))} 발송으로 예약`, counts: c }); }
  record(rep, c, t); alog(id, (o.note || '조건에 맞는 회원에게 보냄') + (ex ? ` (제외: ${ex})` : ''), c.sent); return res({ sent: c.sent, counts: c, ids: c.ids, pushId: rep.id });
}
const ru = (id) => st.rules.find((x) => x.id === id); const bought = (m, pid) => !!(boughtBy()[m.id] || {})[pid];
function fireNew(p) { return fire('new', plan('new', ru('new'), null, p), () => ctxP(p), { key: 'new:' + p.id, note: `${p.name} 판매 시작` }); }
function fireRestock(p, s) { const r = ru('restock'), f = fire('restock', plan('restock', r, null, p, s), () => ctxP(p, { '옵션': s }), { key: `restock:${p.id}:${s}`, note: `${p.name} ${s} 재고 입고`, always: true }); if (f.sent) f.ids.forEach((id) => { pm(id, { restock: member(id).restock.map((x) => x.pid === p.id && !x.sent && (r.target === 'product' || x.size === s) ? Object.assign({}, x, { sent: NOW }) : x) }); }); return f; }
function firePrice(p, a, b) { const r = ru('price'), off = (a - b) / a * 100; if (r.on && r.exclude.includes('small') && off < (r.min || 0)) { alog('price', `인하율 ${off.toFixed(1)}%가 기준 ${r.min}%보다 작아 보내지 않음 · ${p.name}`); return { rule: 'price', ruleName: r.name, sent: 0, reason: `인하율이 기준 ${r.min}%보다 작음`, counts: null }; } return fire('price', plan('price', r, null, p, b), () => ctxP(p, { '이전가격': won(a), '현재가격': won(b) }), { key: `price:${p.id}:${b}`, note: `${p.name} ${won(a)} → ${won(b)}` }); }
function fireCoupon(cid, ids) { const r = ru('coupon'), c = coupon(cid), pool = r.exclude.includes('appfirst') && cid === st.cfg.firstCouponId ? [] : ids.map(member); return fire('coupon', plan('coupon', r, pool, cid), () => ctxC(c), { key: 'coupon:' + cid, note: c.name + ' 발급' }); }
const RUNCX = { expire: (m, t) => Object.assign(ctxC(coupon(t.h.cid), t.h.until), t.all.length > 1 ? { '쿠폰명': `${coupon(t.h.cid).name} 외 ${t.all.length - 1}장` } : {}), mileage: (m) => ({ '마일리지': won(m.expiring.amt), '만료일': fmt.date(m.expiring.date), link: '#/mileage' }), cart: (m, t) => ctxP(product(t.c.pid), { '옵션': t.c.size, link: '#/cart' }) };
function runRule(id) { return tx(() => { if (!RUNCX[id]) return no('이 규칙은 상품이나 쿠폰이 바뀔 때 움직입니다'); const f = fire(id, plan(id, ru(id)), RUNCX[id], { key: id, always: true, note: '지금 조건 확인' }); return Object.assign(ok(f.sent ? `${num(f.sent)}명에게 보냈습니다` : `보내지 않았습니다 · ${f.reason}`), f); }); }
function rulePreview(id, d) { load(); const r = Object.assign({}, ru(id), d || {}); const P = id === 'new' ? plan('new', r, null, allP().find((p) => p.status === '판매 예정') || allP()[0]) : plan(id, r); return narrow(P.l, Object.assign({ type: r.type, ad: r.ad }, doneBy(P))); }
const label = (l, v) => (l.find((x) => x.v === v) || {}).label || '';
const ruleSentence = (r) => { const m = RULE_META[r.id], t = m.timed && r.id !== 'cart' ? `${m.delayLabel.replace(' 전', '')} ${r.delay}일 전부터` : m.timed ? `${m.delayLabel} ${r.delay}${m.delayUnit}${r.id === 'cart' ? '이 지나면' : ''}` : r.delay ? `${m.when} ${r.delay}${m.delayUnit} 뒤` : m.when; return `${t} ${label(m.targets, r.target)}에게 ${label(m.repeats, r.repeat)} 보냅니다`.replace(/\s+/g, ' '); };
const hist = (r, text) => { r.history = [{ at: NOW, staff: who(), text, seq: seq() }].concat(r.history || []).slice(0, 30); };
const toggleRule = (id, on) => tx(() => { const r = ru(id); r.on = on === undefined ? !r.on : !!on; hist(r, r.on ? '규칙을 켰습니다' : '규칙을 껐습니다'); return ok(`${r.name} 알림을 ${r.on ? '켰습니다' : '껐습니다'}`, { on: r.on }); });
function saveRule(id, d) { return tx(() => { const r = ru(id), M = RULE_META[id], er = {}; const n = 'delay' in d ? posInt(d.delay) : r.delay; if (n === null || n > 720) er.delay = `0~720 사이의 ${josa(M.delayUnit === '일' ? '일수' : '시간', '을/를')} 입력해 주세요`; else if (M.timed && !n) er.delay = '1 이상으로 입력해 주세요'; if ('title' in d && !String(d.title).trim()) er.title = '제목을 입력해 주세요'; else if ('title' in d && d.title.length > 40) er.title = '제목은 40자까지 쓸 수 있습니다'; if ('body' in d && !String(d.body).trim()) er.body = '본문을 입력해 주세요'; else if ('body' in d && d.body.length > 120) er.body = '본문은 120자까지 쓸 수 있습니다'; if ('min' in d && (posInt(d.min) === null || posInt(d.min) > 90)) er.min = '0~90 사이로 입력해 주세요'; if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er }); const ch = []; if (n !== r.delay) { ch.push(`발송 시점 ${r.delay}${M.delayUnit} → ${n}${M.delayUnit}`); r.delay = n; } if ('repeat' in d && String(d.repeat) !== r.repeat) { ch.push(`주기 ${label(M.repeats, r.repeat)} → ${label(M.repeats, String(d.repeat))}`); r.repeat = String(d.repeat); } if ('target' in d && d.target !== r.target) { ch.push(`대상을 ${josa(`'${label(M.targets, d.target)}'`, '으로/로')}`); r.target = d.target; } if ('exclude' in d && d.exclude.slice().sort().join() !== r.exclude.slice().sort().join()) { ch.push('제외 조건'); r.exclude = d.exclude.slice(); } if ('min' in d && posInt(d.min) !== r.min) { ch.push(`인하율 기준 ${r.min}% → ${posInt(d.min)}%`); r.min = posInt(d.min); } if ('title' in d && d.title.trim() !== r.title) { ch.push('제목'); r.title = d.title.trim(); } if ('body' in d && d.body.trim() !== r.body) { ch.push('본문'); r.body = d.body.trim(); } if ('img' in d && d.img !== r.img) { ch.push('이미지'); r.img = d.img; } if ('on' in d && !!d.on !== r.on) { r.on = !!d.on; ch.push(r.on ? '켬' : '끔'); } hist(r, ch.length ? ch.join(', ') + ' 변경' : '바뀐 값 없이 저장'); return ok('자동화 규칙을 저장했습니다', { rule: Object.assign({}, r) }); }); }
const ruleSent30 = (id) => sum(sends({ from: dayStr(LAST - 29), to: TODAY }).filter((s) => s.ruleId === id), (s) => s.sent); const autoLog = (id) => { load(); return st.autoLog.filter((a) => !id || a.ruleId === id).map((a) => a.sent === null ? Object.assign({}, a, { sent: sum(G.S.filter((s) => s.day === LAST && s.ruleId === a.ruleId), (s) => s.sent) }) : a); };

/* ───────── 성과 ───────── */
const range = (k, c) => { let from, to = TODAY; if (k === 'custom' && c) { from = c.from; to = c.to; if (from > to) [from, to] = [to, from]; if (from < DATA_START) from = DATA_START; if (to > TODAY) to = TODAY; if (to < from) to = from; } else from = dayStr(LAST - (+k || 30) + 1); return { from, to, days: toDay(to) - toDay(from) + 1 }; };
const compare = (r, mode) => { if (!mode || mode === 'none') return null; const n = r.days; let from, to; if (mode === 'year') { const y = (s) => { let t = (+s.slice(0, 4) - 1) + s.slice(4); return t.endsWith('02-29') ? t.slice(0, 8) + '28' : t; }; from = y(r.from); to = dayStr(toDay(from) + n - 1); } else { to = dayStr(toDay(r.from) - 1); from = dayStr(toDay(r.from) - n); } return from < DATA_START ? { from, to, days: n, missing: true } : { from, to, days: n }; };
const sends = (r) => { load(); const a = toDay(r.from), b = toDay(r.to), l = G.S.filter((s) => s.day >= a && s.day <= b); if (b >= LAST && a <= LAST) st.pushes.forEach((p) => { if (p.state === '발송 완료' && p.kind !== 'test') l.push(Object.assign({ day: LAST }, p)); }); return l; };
const FK = ['sent', 'ok', 'fail', 'reach', 'click', 'buy', 'revenue']; const zero = (o) => { FK.forEach((k) => o[k] = 0); return o; };
const addS = (o, s, z) => { o.sent += s.sent; o.ok += s.ok; o.fail += s.sent - s.ok; o.reach += s.reach; o.click += s.click; if (z) { o.buy += z.buy; o.revenue += z.revenue; } };
const consentAt = (d) => { if (d < LAST) return { app: G.app[d], yes: G.yes[d] }; const l = members().filter((m) => m.firstLogin !== null); return { app: l.length, yes: l.filter((m) => m.consent.marketing).length }; };
const daysOf = (r) => { const a = toDay(r.from), o = []; for (let i = 0; i < r.days; i++) o.push(a + i); return o; }; const mk = (k, r, f) => memo(k + r.from + r.to, f);
const stats = {
  perf: (r) => mk('pf', r, () => { const ser = {}, t = zero({}), ps = pushSales(); daysOf(r).forEach((d) => { const c = consentAt(d); ser[d] = zero({ date: dayStr(d), app: c.app, yes: c.yes }); }); sends(r).forEach((s) => { const z = ps[s.id]; addS(t, s, z); addS(ser[s.day], s, z); }); const c = consentAt(toDay(r.to)); return Object.assign(t, { consent: { app: c.app, yes: c.yes, no: c.app - c.yes }, series: Object.values(ser) }); }),
  campaigns: (r) => mk('cp', r, () => { const g = {}, ps = pushSales(); sends(r).forEach((s) => { const auto = s.kind === 'auto', k = auto ? 'rule-' + s.ruleId : s.id, o = g[k] = g[k] || zero({ id: k, title: auto ? RULE_NAME[s.ruleId] + ' 알림' : s.title, kind: s.kind, type: s.type, at: s.at, ruleId: s.ruleId || null, live: false }); if (s.at > o.at) o.at = s.at; if (s.live) o.live = true; addS(o, s, ps[s.id]); }); return Object.values(g).sort((a, b) => b.revenue - a.revenue); }),
  retention: (r) => mk('rt', r, () => {
    const a = toDay(r.from), b = toDay(r.to), ser = {}, buyers = new Set(), rep = new Set(), Z = () => ({ orders: 0, revenue: 0 }), T = { web: Z(), app: Z(), total: Z() }; daysOf(r).forEach((d) => ser[d] = { date: dayStr(d), web: 0, app: 0, total: 0, orders: 0, install: 0, storeVisit: 0, issued: 0, used: 0, bs: new Set(), rs: new Set() }); const cnt = {};
    for (let i = allO().length - 1; i >= 0; i--) { const o = allO()[i]; if (o.state === '취소 완료') continue; const d = toDay(o.at), id = o.memberId; cnt[id] = (cnt[id] === undefined ? (G.prevW[id - 1] ? 1 : 0) : cnt[id]) + 1; if (d < a || d > b) continue; const n = net(o), s = ser[d]; T[o.ch].orders++; T[o.ch].revenue += n; T.total.orders++; T.total.revenue += n; s[o.ch] += n; s.total += n; s.orders++; buyers.add(id); s.bs.add(id); if (cnt[id] > 1) { rep.add(id); s.rs.add(id); } }
    const inst = installs(); daysOf(r).forEach((d) => { ser[d].install = inst.n[d]; ser[d].storeVisit = inst.v[d]; }); const cr = couponRows(r, ser); const rs = zero({}); const ps = pushSales(); sends(r).forEach((s) => { if (s.ruleId === 'restock') addS(rs, s, ps[s.id]); }); const mem = members().filter((m) => toDay(m.joined) <= b), S = Object.values(ser).map((s) => { const o = Object.assign({}, s, { buyers: s.bs.size, repeat: s.rs.size }); delete o.bs; delete o.rs; return o; });
    return { buyers: buyers.size, repeat: rep.size, restock: rs, install: sum(S, (s) => s.install), storeVisit: sum(S, (s) => s.storeVisit), members: mem.length, appMembers: mem.filter((m) => m.firstLogin !== null && toDay(m.firstLogin) <= b).length, web: T.web, app: T.app, total: T.total, issued: sum(cr, (c) => c.issued), used: sum(cr, (c) => c.used), coupons: cr, series: S };
  }),
  behavior: (r, src) => mk('bh' + (src || 'ga4'), r, () => {
    src = src || 'ga4'; const tr = traffic(), keys = ['pv', 'new', 'return', 'session', 'bounce', 'view', 'cart', 'buy'], t = {}; keys.forEach((k) => t[k] = 0); t.visitor = 0; const S = [], inf = {}, act = actives();
    daysOf(r).forEach((d) => { const s = { date: dayStr(d) }; keys.forEach((k) => s[k] = 0);['web', 'app'].forEach((c) => { if ((src === 'naver' && c === 'app') || (src === 'firebase' && c === 'web')) return; const x = tr[d][c]; keys.forEach((k) => s[k] += x[k]); Object.entries(x.inflow).forEach(([p, n]) => { const i = inf[p] = inf[p] || { path: p, ch: c, session: 0, order: 0 }; i.session += n[0]; i.order += n[1]; }); }); s.visitor = s.new + s.return; keys.forEach((k) => t[k] += s[k]); t.visitor += s.visitor; s.day = act.day[d]; s.week = act.week[d]; s.month = act.month[d]; S.push(s); }); const e = toDay(r.to);
    return Object.assign(t, { inflow: Object.values(inf).sort((a, b) => b.session - a.session), funnel: [{ name: '상품 조회', n: t.view }, { name: '장바구니 담기', n: t.cart }, { name: '구매', n: t.buy }], active: { day: act.day[e], week: act.week[e], month: act.month[e] }, series: S, cohort: cohort(e) });
  })
};
const installs = () => memo('in', () => { const n = [], v = []; for (let d = 0; d < DAYS; d++) { n.push(h2(d, 601) < .42 ? 1 + Math.floor(h2(d, 602) * 2) : 0); } members().forEach((m) => { if (m.firstLogin) n[toDay(m.firstLogin)]++; }); for (let d = 0; d < DAYS; d++) v.push(n[d] + Math.round((2.4 + h2(d, 603) * 3.2) * (n[d] + .8))); return { n, v }; });
/* 발급 = 회원이 가진 쿠폰의 받은 날, 사용 = 취소되지 않은 주문에 적용된 쿠폰 */
function couponRows(r, ser) {
  const m = {}; st.coupons.forEach((c) => m[c.id] = { issued: 0, used: 0 }); const inR = (d) => d >= r.from && d <= r.to;
  const tick = (cid, at, k) => { const d = at.slice(0, 10); if (!m[cid] || !inR(d)) return; m[cid][k]++; if (ser) ser[toDay(d)][k]++; };
  members().forEach((x) => x.coupons.forEach((h) => tick(h.cid, h.at, 'issued'))); allO().forEach((o) => { if (o.state !== '취소 완료') o.applied.forEach((x) => tick(x.cid, o.at, 'used')); });
  return st.coupons.map((c) => ({ coupon: c, issued: m[c.id].issued, used: m[c.id].used }));
}
const traffic = () => memo('tr', () => {
  const ord = {}; allO().forEach((o) => { if (o.state === '취소 완료') return; const d = toDay(o.at); (ord[d + o.ch] = ord[d + o.ch] || []).push(o); }); const act = actives(), inst = installs(), WEB = [['네이버 검색', .31], ['인스타그램', .2], ['직접 방문', .18], ['구글 검색', .13], ['카카오톡 채널', .1], ['제휴 블로그', .08]], APP = [['앱 바로 실행', .52], ['푸시 알림', .3], ['공유 링크', .11], ['앱 안 검색 광고', .07]], T = [];
  const split = (n, W, d, os) => { const o = {}; let left = n; W.forEach(([p, w], i) => { const x = i === W.length - 1 ? left : Math.min(left, Math.round(n * w * (.85 + h2(d, 800 + i) * .3))); left -= x; o[p] = [x, 0]; }); os.forEach((q) => { let i; if (q.push) i = 1; else { let k = (q.inflow < 0 ? .1 : q.inflow), j = 0; const W2 = W.filter((x) => x[0] !== '푸시 알림'), tt = sum(W2, (x) => x[1]); k *= tt; while (j < W2.length - 1 && k > W2[j][1]) k -= W2[j++][1]; i = W.indexOf(W2[j]); } o[W[i][0]][1]++; }); Object.values(o).forEach((x) => { if (x[0] < x[1]) { const big = Object.values(o).sort((a, b) => b[0] - a[0])[0]; big[0] -= x[1] - x[0]; x[0] = x[1]; } }); return o; };
  for (let d = 0; d < DAYS; d++) { const wd = (d + 3) % 7, part = d === LAST ? .6 : 1, g = (.82 + .3 * d / DAYS) * (wd > 4 ? 1.15 : 1) * part; const mkc = (c) => { const os = ord[d + c] || [], n = os.length; let vis, nw, sr, pr, br; if (c === 'web') { vis = Math.round((290 + h2(d, 901) * 95) * g) + n; nw = Math.round(vis * (.4 + h2(d, 902) * .1)); sr = 1.16 + h2(d, 903) * .12; pr = 4.6 + h2(d, 904); br = .39 + h2(d, 905) * .08; } else { vis = Math.max(act.app[d], n); nw = Math.min(vis, inst.n[d]); sr = 1.42 + h2(d, 906) * .25; pr = 6.8 + h2(d, 907) * 1.4; br = .17 + h2(d, 908) * .07; } const session = Math.max(vis, n, Math.round(vis * sr)), view = Math.min(session, Math.max(n, Math.round(session * (c === 'web' ? .54 : .68) * (.94 + h2(d, 909) * .12)))), cart = Math.min(view, Math.max(n + Math.round(n * .4), Math.round(view * (c === 'web' ? .085 : .15) * (.85 + h2(d, 910) * .3)))); return { new: nw, return: vis - nw, session, pv: Math.round(session * pr), bounce: Math.min(session - n, Math.round(session * br)), view, cart, buy: n, inflow: split(session, c === 'web' ? WEB : APP, d, os) }; }; T.push({ web: mkc('web'), app: mkc('app') }); } return T;
});
const actives = () => memo('ac', () => { const day = [], week = [], month = [], app = [], last = new Int16Array(1200).fill(-999), extra = members().slice(1200); const on = st.accounts.filter((i) => i <= 1200 && !G.V[(i - 1) * DAYS + LAST]).map((i) => i - 1); for (let d = 0; d < DAYS; d++) { let a = 0, w = 0, m = 0, p = 0; for (let i = 0; i < 1200; i++) { if (G.V[i * DAYS + d] || (d === LAST && on.includes(i))) { last[i] = d; a++; const x = G.M[i]; if ((x.inst !== null && x.inst <= d) || (d === LAST && on.includes(i))) p++; } const g = d - last[i]; if (g < 7) w++; if (g < 30) m++; } if (d === LAST) { a += extra.length; w += extra.length; m += extra.length; p += extra.length; } day.push(a); week.push(w); month.push(m); app.push(p); } return { day, week, month, app }; });
function cohort(end) { const wk = (d) => d - (d + 2) % 7, s = wk(end), o = []; /* 월요일 시작 */ for (let k = 7; k >= 0; k--) { const a = s - k * 7; if (a < 0) continue; const ms = G.M.filter((m) => m.inst !== null && m.inst >= a && m.inst < a + 7 && m.inst <= end), keep = []; for (let w = 0; w < 8; w++) { const x = a + w * 7; if (x > end) { keep.push(null); continue; } keep.push(w === 0 ? ms.length : ms.filter((m) => { for (let d = x; d < x + 7 && d <= end; d++) if (G.V[(m.id - 1) * DAYS + d]) return true; return false; }).length); } o.push({ from: dayStr(a), to: dayStr(Math.min(end, a + 6)), size: ms.length, keep }); } return o; }

/* ───────── 프로모션·앱 관리·직원·동기화 ───────── */
const pst = (p) => p.from > TODAY ? '예정' : p.to < TODAY ? '종료' : '진행 중'; const wrapPr = (p) => Object.assign({}, p, { state: pst(p) });
const promos = (f) => { load(); f = f || {}; return st.promos.map(wrapPr).filter((p) => (!f.kind || p.kind === f.kind) && (!f.ch || p.channel === 'all' || p.channel === f.ch) && (!f.when || (f.when === 'past' ? p.state === '종료' : p.state === '진행 중'))); }; const promo = (id) => promos().find((p) => p.id === id) || null;
const chkPr = (d) => { const er = {}; if (!String(d.title || '').trim()) er.title = '제목을 입력해 주세요'; if (!d.from) er.from = '시작일을 선택해 주세요'; if (!d.to) er.to = '종료일을 선택해 주세요'; else if (d.from && d.to < d.from) er.to = '종료일은 시작일보다 뒤여야 합니다'; return er; };
const addPromo = (d) => tx(() => { const er = chkPr(d); if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er }); const p = { id: 'pr' + seq(), kind: d.kind || 'exhibition', title: d.title.trim(), desc: d.desc || '', img: d.img || 'exh-gift', from: d.from, to: d.to, channel: d.channel || 'all', pids: d.pids || [], body: d.body || d.desc || '', prize: d.kind === 'event' ? 'draw' : undefined }; st.promos.unshift(p); return ok('프로모션을 등록했습니다', { promo: wrapPr(p) }); });
const savePromo = (id, d) => tx(() => { const p = st.promos.find((x) => x.id === id); const er = chkPr(Object.assign({}, p, d)); if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er }); Object.assign(p, d); return ok('프로모션을 저장했습니다', { promo: wrapPr(p) }); });
const joined = (mid, id) => { load(); return (st.joins[mid] || []).includes(id); };
const joinEvent = (mid, id) => tx(() => { const p = st.promos.find((x) => x.id === id); if (!member(mid)) return no('로그인이 필요해요', { code: 'login' }); if (!p || pst(p) !== '진행 중') return no('지금은 참여할 수 없는 이벤트예요'); if (joined(mid, id)) return no('이미 참여했어요'); (st.joins[mid] = st.joins[mid] || []).push(id); if (p.prize === 'mileage') { addM(mid, '지급', 1000, p.title); direct(mid, { type: 'benefit', sub: 'give', title: '마일리지 1,000원을 드렸어요', body: p.title + ' 참여 혜택이에요.', img: null, link: '#/mileage' }); return ok('참여했습니다. 마일리지 1,000원을 드렸어요'); } return ok('이벤트에 참여했습니다'); });
const appCfg = () => { load(); return clone(st.cfg); }; const saveAppCfg = (d) => tx(() => { const er = {}; if ('splash' in d && !String(d.splash).trim()) er.splash = '시작 화면 문구를 입력해 주세요'; else if ('splash' in d && d.splash.length > 20) er.splash = '20자까지 쓸 수 있습니다'; if ('latest' in d && !/^\d+\.\d+\.\d+$/.test(d.latest)) er.latest = '1.1.0처럼 숫자 세 개로 입력해 주세요'; if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er }); Object.assign(st.cfg, d); if ('latest' in d) st.dev.later = null; return ok('앱 설정을 저장했습니다'); }); const device = () => { load(); return clone(st.dev); };
const updateApp = () => tx(() => { st.dev.version = st.cfg.latest; st.dev.later = null; return ok(`${st.cfg.latest} 버전으로 업데이트했습니다`); }); const laterUpdate = () => tx(() => { st.dev.later = st.cfg.latest; return ok('다음에 업데이트할게요'); });
const staff = () => { load(); return clone(st.staff); }; const adminUser = () => staff().find((s) => s.id === st.adminUser) || null; const mailOk = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || '');
const addStaff = (d) => tx(() => { const er = {}; if (!String(d.name || '').trim()) er.name = '이름을 입력해 주세요'; if (!mailOk(d.email)) er.email = '이메일 형식으로 입력해 주세요'; else if (st.staff.some((s) => s.email === d.email)) er.email = '이미 등록된 이메일입니다'; if (!ROLES.some((r) => r.id === d.role)) er.role = '권한을 선택해 주세요'; if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er }); const s = { id: 's' + seq(), name: d.name.trim(), email: d.email.trim(), role: d.role }; st.staff.push(s); return ok(`${s.name}님을 추가했습니다`, { staff: s }); });
const setRole = (id, role) => tx(() => { const s = st.staff.find((x) => x.id === id); if (s.role === 'owner' && role !== 'owner' && st.staff.filter((x) => x.role === 'owner').length < 2) return no('최고 관리자는 한 명 이상 있어야 합니다'); s.role = role; return ok(`${s.name}님의 권한을 ${josa(ROLES.find((r) => r.id === role).name, '으로/로')} 바꿨습니다`); });
const removeStaff = (id) => tx(() => { const s = st.staff.find((x) => x.id === id); if (id === st.adminUser) return no('지금 로그인한 계정은 삭제할 수 없습니다'); if (s.role === 'owner' && st.staff.filter((x) => x.role === 'owner').length < 2) return no('최고 관리자는 한 명 이상 있어야 합니다'); st.staff = st.staff.filter((x) => x.id !== id); return ok(`${s.name}님을 삭제했습니다`); });
const PW = 'hanuil2026!'; const adminLogin = (e, p) => tx(() => { const s = st.staff.find((x) => x.email === String(e || '').trim()); if (!s || p !== PW) return no('이메일 또는 비밀번호를 확인해 주세요', { errors: { password: '이메일 또는 비밀번호를 확인해 주세요' } }); st.adminUser = s.id; return ok(`${s.name}님, 로그인했습니다`); }); const adminSwitch = (id) => tx(() => { const s = st.staff.find((x) => x.id === id); st.adminUser = id; return ok(`${s.name}님 계정으로 바꿨습니다`); }); const adminLogout = () => tx(() => { st.adminUser = null; return ok('로그아웃했습니다'); });
const can = (menu) => { const u = adminUser(); return !!u && ROLES.find((r) => r.id === u.role).menus.includes(menu); };
const SY = [['product', '상품'], ['option', '옵션'], ['stock', '재고'], ['price', '가격'], ['sale', '할인'], ['order', '주문'], ['pay', '결제'], ['member', '회원']];
const syncItems = () => { load(); const t = { product: allP().length + '개', option: sum(allP(), (p) => p.sizes.length) + '개', stock: num(sum(allP(), (p) => p.stock)) + '개', price: allP().length + '개', sale: allP().filter((p) => p.sale).length + '개', order: num(allO().length) + '건', pay: num(allO().length) + '건', member: num(members().length) + '명' }; return SY.map(([id, name]) => ({ id, name, at: TODAY + ' ' + st.sync[id], result: '정상', count: t[id] })); };
const syncRun = () => tx(() => { SY.forEach(([k]) => st.sync[k] = TIME); seq(); st.syncLog.unshift({ at: stamp(), item: '전체', text: '8개 항목을 다시 맞춤, 다른 값 없음', result: '정상' }); return ok('8개 항목을 다시 동기화했습니다'); }); const syncLog = () => { load(); return st.syncLog.slice(); };
const syncMember = (id) => { const m = member(id); const live = !!st.mp[id] || id > 1200; const c = sum(m.cart, (x) => x.qty) + '개', w = m.wish.length + '개', k = held(id).filter((h) => h.state === '사용 가능').length + '장', g = won(m.mileage); const at = live ? NOW : memberStats(id).lastSeen; return [['장바구니', c], ['위시리스트', w], ['쿠폰', k], ['마일리지', g]].map(([name, v]) => ({ name, web: v, app: v, match: true, ch: m.firstLogin ? '앱' : '웹', at })); };
const sources = () => { load(); return SOURCES.map((s) => Object.assign({}, s, { connected: true, at: TODAY + ' ' + st.src[s.id] })); }; const checkSource = (id) => tx(() => { st.src[id] = TIME; return ok(`${SOURCES.find((s) => s.id === id).name} 연결됨 · ${TIME} 수집`); });

/* ───────── 앱 계정 ───────── */
const user = () => { load(); return st.appUser ? member(st.appUser) : null; };
const pwh = (s) => String(strH('hn' + s));
function enter(mid, via) { const m = member(mid); st.appUser = mid; if (!st.accounts.includes(mid)) st.accounts.push(mid); let first = false, couponMessage = ''; if (m.firstLogin === null) { first = true; const dv = 'iOS 휴대폰'; pm(mid, { firstLogin: TODAY, os: 'iOS', ch: '앱', device: dv }); cache = {}; } if (st.cfg.firstCoupon && first) { const r = giveC(st.cfg.firstCouponId, mid, '첫 로그인'); if (r === 'ok') { fireCoupon(st.cfg.firstCouponId, [mid]); couponMessage = `${coupon(st.cfg.firstCouponId).name} 쿠폰을 드렸어요`; } else if (r === 'dup') couponMessage = '이미 받은 쿠폰이에요'; } else if (m.coupons.some((h) => h.cid === st.cfg.firstCouponId)) couponMessage = '이미 받은 쿠폰이에요'; slog('회원', `${m.name} 앱 로그인`); return { first, couponMessage }; }
const login = (e, p) => tx(() => { const er = {}; if (!String(e || '').trim()) er.email = '이메일을 입력해 주세요'; if (!p) er.password = '비밀번호를 입력해 주세요'; if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er }); const m = members().find((x) => x.email.toLowerCase() === e.trim().toLowerCase()); if (!m || (st.pw[m.id] ? st.pw[m.id] !== pwh(p) : p !== PW)) return no('이메일 또는 비밀번호를 확인해 주세요', { errors: { password: '이메일 또는 비밀번호를 확인해 주세요' } }); const r = enter(m.id); return ok(r.first && r.couponMessage ? r.couponMessage : `${m.name}님, 다시 오셨네요`, r); });
const social = (k) => tx(() => { const id = { kakao: 1, naver: 2, apple: 3 }[k], r = enter(id), m = member(id); return ok(r.first && r.couponMessage ? r.couponMessage : `${m.name}님, 다시 오셨네요`, r); }); const logout = () => tx(() => { st.appUser = null; st.ck = null; return ok('로그아웃했습니다'); });
const otherDevice = () => tx(() => { const m = user(); const d = m.device === 'iOS 휴대폰' ? 'Android 휴대폰' : 'iOS 휴대폰'; pm(m.id, { device: d, os: d.split(' ')[0] }); const has = m.coupons.some((h) => h.cid === st.cfg.firstCouponId); slog('회원', `${m.name} ${d}에서 로그인`); return ok(has ? `${d}에서 로그인했습니다. 첫 로그인 쿠폰은 이미 받은 쿠폰이에요` : `${d}에서 로그인했습니다`, { device: d, couponMessage: has ? '이미 받은 쿠폰이에요' : '' }); });
function signup(d) { return tx(() => { const er = {}; if (!String(d.name || '').trim()) er.name = '이름을 입력해 주세요'; if (!mailOk(d.email)) er.email = '이메일 형식으로 입력해 주세요'; else if (members().some((m) => m.email.toLowerCase() === d.email.trim().toLowerCase())) er.email = '이미 가입한 이메일이에요'; if (String(d.password || '').length < 8) er.password = '비밀번호는 8자 이상으로 입력해 주세요'; if (!d.agree) er.agree = '필수 약관에 동의해 주세요'; if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er }); const id = members().length + 1, mk = !!d.marketing, c = { marketing: mk }; TYPES.forEach((t) => c[t] = true); st.newMembers.push({ id, seq: seq(), name: d.name.trim(), email: d.email.trim(), phone: d.phone || '010-0000-0000', grade: 'WELCOME', joined: TODAY, jd: LAST, interests: d.interests && d.interests.length ? d.interests : [], os: null, inst: LAST, firstLogin: null, ch: '앱', device: null, consent: c, consentHistory: [{ at: NOW, what: '광고성 알림', to: mk, ch: '앱' }], cart: [], wish: [], coupons: [], mileage: 0, expiring: null, restock: [], recent: [], addresses: [], act: 0, prev: false }); st.pw[id] = pwh(d.password); cache = {}; slog('회원', `${d.name.trim()} 가입`); const r = enter(id); return ok('가입이 완료되었습니다', r); }); }
const need = (mid) => member(mid) ? null : no('로그인이 필요해요', { code: 'login' });
const addCart = (mid, pid, size, n) => tx(() => { const e = need(mid); if (e) return e; const m = member(mid), p = product(pid), k = pid + ':' + size, left = qty(pid, size), c = m.cart.find((x) => x.key === k), t = (c ? c.qty : 0) + (n || 1); if (!size) return no('사이즈를 선택해 주세요', { code: 'size' }); if (p.status !== '판매중' || left < 1) return no('품절된 사이즈예요', { code: 'soldout' }); if (t > left) return no(`${size} 사이즈는 ${left}개까지 담을 수 있어요`, { code: 'max' }); pm(mid, { cart: c ? m.cart.map((x) => x.key === k ? Object.assign({}, x, { qty: t, at: NOW, sel: true, n: seq() }) : x) : [{ key: k, pid, size, qty: n || 1, at: NOW, sel: true, n: seq() }].concat(m.cart), cartSent: 0 }); return ok('장바구니에 담았습니다'); });
const setCart = (mid, key, d) => tx(() => { const m = member(mid), c = m.cart.find((x) => x.key === key); if (!c) return no('장바구니에 없는 상품이에요'); const size = d.size || c.size, q = Math.max(1, d.qty || c.qty), left = qty(c.pid, size), nk = c.pid + ':' + size; if (d.size && left < 1) return no('품절된 사이즈예요'); if ((d.qty || d.size) && q > left) return no(`${size} 사이즈는 ${left}개까지 살 수 있어요`); let l = m.cart.map((x) => x.key === key ? Object.assign({}, x, { size, key: nk, qty: q, sel: 'sel' in d ? !!d.sel : x.sel }) : x); if (nk !== key) { const same = l.filter((x) => x.key === nk); if (same.length > 1) { const t = Math.min(left, sum(same, (x) => x.qty)); l = l.filter((x, i) => x.key !== nk || l.findIndex((y) => y.key === nk) === i).map((x) => x.key === nk ? Object.assign({}, x, { qty: t }) : x); } } pm(mid, { cart: l }); return ok(d.size ? '사이즈를 바꿨습니다' : ''); });
const selectAll = (mid, on) => tx(() => { pm(mid, { cart: member(mid).cart.map((x) => Object.assign({}, x, { sel: !!on })) }); return ok(''); }); const removeCart = (mid, keys) => tx(() => { pm(mid, { cart: member(mid).cart.filter((x) => !keys.includes(x.key)) }); return ok(`${keys.length}개 상품을 삭제했습니다`); });
const cartView = (mid) => { const m = member(mid); const l = m ? m.cart.map((c) => { const p = product(c.pid), left = qty(c.pid, c.size), sold = !p || p.status !== '판매중' || left < 1; return Object.assign({}, c, { product: p, left, sold, over: !sold && left < c.qty, sel: c.sel && !sold, amt: p ? p.now * c.qty : 0 }); }) : [], s = l.filter((x) => x.sel); return { lines: l, selected: s, goods: sum(s, (x) => x.amt), count: sum(l, (x) => x.qty), allSel: l.some((x) => !x.sold) && l.filter((x) => !x.sold).every((x) => x.sel) }; };
const toggleWish = (mid, pid) => tx(() => { const e = need(mid); if (e) return e; const m = member(mid), on = !m.wish.some((w) => w.pid === pid); pm(mid, { wish: on ? [{ pid, price: product(pid).now, at: NOW }].concat(m.wish) : m.wish.filter((w) => w.pid !== pid) }); return ok(on ? '위시리스트에 담았습니다' : '위시리스트에서 뺐습니다', { on }); }); const isWish = (mid, pid) => { const m = mid && member(mid); return !!m && m.wish.some((w) => w.pid === pid); }; const wishView = (mid) => { const m = member(mid); return m ? m.wish.map((w) => { const p = product(w.pid); return p && { product: p, was: w.price, now: p.now, drop: Math.max(0, w.price - p.now), at: w.at }; }).filter(Boolean) : []; };
const addRecent = (mid, pid) => { const m = mid && member(mid); if (!m || m.recent[0] === pid) return; tx(() => { pm(mid, { recent: [pid].concat(m.recent.filter((x) => x !== pid)).slice(0, 12) }); return ok(''); }); };
const setInterests = (mid, ids) => tx(() => { if (!ids.length) return no('분류를 하나 이상 골라 주세요', { errors: { interests: '분류를 하나 이상 골라 주세요' } }); pm(mid, { interests: ids.slice() }); slog('회원', `${member(mid).name} 관심 분류 변경`); return ok('관심 카테고리를 저장했습니다'); });
const applyRestock = (mid, pid, size) => tx(() => { const e = need(mid); if (e) return e; const m = member(mid); if (!soldOut(pid, size)) return no('지금 살 수 있는 사이즈예요'); if (m.restock.some((r) => r.pid === pid && r.size === size && !r.sent)) return no('이미 신청한 사이즈예요'); pm(mid, { restock: [{ pid, size, at: NOW, sent: null, n: seq() }].concat(m.restock) }); return ok('재입고되면 알려 드릴게요'); }); const cancelRestock = (mid, pid, size) => tx(() => { pm(mid, { restock: member(mid).restock.filter((r) => !(r.pid === pid && r.size === size && !r.sent)) }); return ok('재입고 알림 신청을 취소했습니다'); }); const hasRestock = (mid, pid, size) => { const m = mid && member(mid); return !!m && m.restock.some((r) => r.pid === pid && r.size === size && !r.sent); };
const setConsent = (mid, d, ch) => tx(() => { const m = member(mid), h = []; Object.entries(d).forEach(([k, v]) => { if (m.consent[k] === !!v) return; h.push({ at: NOW, what: k === 'marketing' ? '광고성 알림' : NOTI_TYPES.find((t) => t.id === k).name + ' 알림', to: !!v, ch: ch || '앱' }); }); pm(mid, { consent: Object.assign({}, m.consent, d), consentHistory: h.concat(m.consentHistory) }); if (h.length) slog('회원', `${m.name} ${h[0].what} ${h[0].to ? '동의' : '거부'}`); return ok('알림 설정을 저장했습니다'); });
const saveAddress = (mid, a) => tx(() => { const er = {}; if (!String(a.name || '').trim()) er.name = '받는 사람을 입력해 주세요'; if (!/^01\d-?\d{3,4}-?\d{4}$/.test(a.phone || '')) er.phone = '휴대폰 번호를 확인해 주세요'; if (!String(a.road || '').trim()) er.road = '주소를 입력해 주세요'; if (Object.keys(er).length) return no(Object.values(er)[0], { errors: er }); const m = member(mid), id = a.id || 'a' + seq(), x = Object.assign({ label: '새 배송지', zip: '', detail: '' }, a, { id, main: !!a.main || !m.addresses.length }); let l = m.addresses.some((y) => y.id === id) ? m.addresses.map((y) => y.id === id ? x : y) : m.addresses.concat(x); if (x.main) l = l.map((y) => Object.assign({}, y, { main: y.id === id })); pm(mid, { addresses: l }); return ok('배송지를 저장했습니다', { id }); }); const removeAddress = (mid, id) => tx(() => { let l = member(mid).addresses.filter((a) => a.id !== id); if (l.length && !l.some((a) => a.main)) l = l.map((a, i) => Object.assign({}, a, { main: !i })); pm(mid, { addresses: l }); return ok('배송지를 삭제했습니다'); });
function recommend(mid, why) { const m = member(mid); if (!m) return []; const b = boughtBy()[mid] || {}, s = sold30(), ok2 = (p) => p.status === '판매중' && !b[p.id] && p.stock > 0, by = (l) => l.filter(ok2).sort((x, y) => (s[y.id] || 0) - (s[x.id] || 0)), out = [], add = (p, text) => { if (!out.some((o) => o.product.id === p.id)) out.push({ product: p, text }); }; const pair = { outer: ['knit', 'pants'], knit: ['pants', 'skirt'], shirt: ['pants', 'knit'], pants: ['shirt', 'knit'], skirt: ['knit', 'acc'], acc: ['outer', 'knit'] }; if (why === 'interest') { const ls = m.interests.map((c) => by(products({ cat: c })).map((p) => [p, `관심 카테고리로 고른 ${catName(c)}`])); for (let i = 0; i < 6; i++) ls.forEach((l) => l[i] && add(...l[i])); } else if (why === 'order') memberOrders(mid).filter((o) => o.state !== '취소 완료').forEach((o) => o.items.forEach((i) => { const p = product(i.pid); p && pair[p.cat].forEach((c) => by(products({ cat: c })).slice(0, 2).forEach((x) => add(x, `주문한 ${josa(p.name, '과/와')} 어울리는 ${catName(c)}`))); })); else { const src = (why === 'recent' ? m.recent : m.wish.map((w) => w.pid)); src.forEach((id) => { const p = product(id); if (!p) return; by(products({ cat: p.cat })).filter((x) => !src.includes(x.id)).slice(0, 2).forEach((x) => add(x, `${why === 'recent' ? '최근 본' : '찜한'} ${josa(p.name, '과/와')} 같은 ${catName(p.cat)}`)); }); if (out.length < 3) src.forEach((id) => { const p = product(id); p && pair[p.cat].forEach((c) => by(products({ cat: c })).filter((x) => !src.includes(x.id)).slice(0, 1).forEach((x) => add(x, `${why === 'recent' ? '최근 본' : '찜한'} ${josa(p.name, '과/와')} 어울리는 ${catName(c)}`))); }); } return out.slice(0, 8); }
const notis = (mid, type) => { load(); return st.notis.filter((n) => n.mid === mid && (!type || type === 'all' || n.type === type)).sort((a, b) => a.at === b.at ? b.seq - a.seq : a.at < b.at ? 1 : -1); }; const unread = (mid, type) => notis(mid, type).filter((n) => !n.read).length;
const openNoti = (id) => { let link = '#/noti'; tx(() => { const n = st.notis.find((x) => x.id === id); if (!n) return ok(''); link = n.link; if (!n.read) { n.read = true; const p = n.pushId && st.pushes.find((x) => x.id === n.pushId); if (p) { p.reach++; p.click++; } } if (n.pushId) st.click = { mid: n.mid, id: n.pushId }; return ok(''); }); return link; };
const readAll = (mid, type) => tx(() => { st.notis.forEach((n) => { if (n.mid === mid && !n.read && (!type || type === 'all' || n.type === type)) { n.read = true; const p = n.pushId && st.pushes.find((x) => x.id === n.pushId); if (p) p.reach++; } }); return ok('모두 읽음으로 표시했습니다'); });
const checkout = () => { load(); return st.ck ? clone(st.ck) : null; }; const setCheckout = (o) => tx(() => { st.ck = o ? clone(o) : null; return ok(''); }); const addSearch = (q) => { q = String(q).trim(); load(); if (!q || st.recentQ[0] === q) return; tx(() => { st.recentQ = [q].concat(st.recentQ.filter((x) => x !== q)).slice(0, 8); return ok(''); }); }; const removeSearch = (q) => tx(() => { st.recentQ = q ? st.recentQ.filter((x) => x !== q) : []; return ok(''); });
const POP = ['니트', '코트', '트위드', '슬랙스', '부츠', '머플러', '패딩', '버킷백', '데님', '블라우스']; const searches = () => { load(); return { recent: st.recentQ.slice(), popular: POP.map((q) => ({ q, products: search({ q }).slice(0, 3) })) }; };
const reset = () => { try { LS.removeItem(KEY); } catch (e) { } st = null; raw = null; cache = {}; load(); emit(false); };

build(); load();
if (root.addEventListener) root.addEventListener('storage', (e) => { if (e.key !== KEY && e.key !== null) return; const r = raw; load(); if (raw !== r || e.key === null) emit(true); });
const HS = { KEY, NOW, TODAY, TIME, DATA_START, CATS, catName, GRADES, ORDER_STATES, PAYS, COURIERS, NOTI_TYPES, CLAIM_REASONS, ROLES, SOURCES, TARGET_TYPES, VARS, IMAGES, LINKS, RULE_META, img, fmt, dayStr, toDay, on: (f) => { subs.add(f); return () => subs.delete(f); },
  products, product, soldOut, qty, applicants, rank, search, saveProduct, addProduct, launchProduct, members, member, customers, memberStats, setGrade, memberOrders, memberPushes, mileageLog, revealPhone, accessLog, orders, order, net, titleOf, track, claimable, claim, refundOf, saveOrder, approveClaim, placeOrder,
  coupons, coupon, couponText, condText, held, gettable, quote, couponPrice, issueCoupon, issueCouponTo, addCoupon, setCouponOn, couponUse, giveMileage, mileageGivings, audience, condLabel, pushes, push, checkPush, sendPush, updatePush, cancelPush, quietText, limits, saveLimits, rules, rule, ruleSentence, ruleSent30, toggleRule, saveRule, render, sampleCtx, rulePreview, runRule, autoLog, range, compare, stats,
  promos, promo, addPromo, savePromo, joinEvent, joined, appCfg, saveAppCfg, device, updateApp, laterUpdate, staff, addStaff, setRole, removeStaff, adminUser, adminLogin, adminSwitch, adminLogout, can, syncItems, syncRun, syncLog, syncMember, sources, checkSource,
  user, login, social, logout, signup, otherDevice, addCart, setCart, selectAll, removeCart, cartView, toggleWish, isWish, wishView, addRecent, setInterests, applyRestock, cancelRestock, hasRestock, setConsent, saveAddress, removeAddress, recommend, notis, unread, openNoti, readAll, checkout, setCheckout, addSearch, removeSearch, searches, reset };
root.HS = HS; if (typeof module !== 'undefined' && module.exports) module.exports = HS;
})(typeof window !== 'undefined' ? window : globalThis);
