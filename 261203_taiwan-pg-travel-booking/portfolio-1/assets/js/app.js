/* 사용자 화면 공통: 언어·통화, 라우터, 헤더·바닥글, 채팅 상담, 날짜 달력 */
(function (root) {
  'use strict';
  var UI = root.UI, Store = root.Store, esc = UI.esc;
  var LANG_IDX = { ko: 0, 'zh-TW': 1, en: 2, ja: 3 };
  var LANG_NAME = { ko: '한국어', 'zh-TW': '繁體中文', en: 'English', ja: '日本語' };
  var CURS = ['TWD', 'KRW', 'USD', 'JPY'];

  function S() { return Store.state(); }
  function lang() { return S().prefs.lang || 'ko'; }
  function LI() { return LANG_IDX[lang()] || 0; }
  function T(ko, zh, en, ja) { return [ko, zh, en, ja][LI()]; }
  function L(arr) { return arr ? arr[LI()] : ''; }
  function cur() { return S().prefs.currency || 'TWD'; }
  function price(twd, c) { return UI.moneyFromTWD(twd, c || cur()); }
  function fd(iso, o) { return UI.fdate(iso, lang(), o); }
  function fmt(s, o) { return String(s).replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }

  var REGIONS = {
    all: ['대만 전체', '台灣全區', 'All of Taiwan', '台湾全域'],
    north: ['타이베이·북부', '台北·北部', 'Taipei & North', '台北・北部'],
    east: ['화롄·동부', '花蓮·東部', 'Hualien & East', '花蓮・東部'],
    central: ['중부(일월담·아리산)', '中部（日月潭·阿里山）', 'Central (Sun Moon Lake, Alishan)', '中部（日月潭・阿里山）'],
    south: ['남부(타이난·가오슝·컨딩)', '南部（台南·高雄·墾丁）', 'South (Tainan, Kaohsiung, Kenting)', '南部（台南・高雄・墾丁）']
  };
  var PLACES = {
    taipei: ['타이베이', '台北', 'Taipei', '台北'], jiufen: ['지우펀', '九份', 'Jiufen', '九份'], hualien: ['화롄', '花蓮', 'Hualien', '花蓮'],
    sunmoonlake: ['일월담', '日月潭', 'Sun Moon Lake', '日月潭'], alishan: ['아리산', '阿里山', 'Alishan', '阿里山'], kenting: ['컨딩', '墾丁', 'Kenting', '墾丁'],
    tainan: ['타이난', '台南', 'Tainan', '台南'], kaohsiung: ['가오슝', '高雄', 'Kaohsiung', '高雄']
  };
  function durLabel(p) {
    if (!p.days) return fmt(T('{n}시간', '{n} 小時', '{n} hours', '{n}時間'), { n: p.hours });
    return fmt(T('{n}일', '{n} 天', '{n} days', '{n}日間'), { n: p.days });
  }

  // ── 라우터 ─────────────────────────────
  function parseHash() {
    var h = location.hash.replace(/^#\/?/, '');
    var qi = h.indexOf('?'), path = qi >= 0 ? h.slice(0, qi) : h, qs = qi >= 0 ? h.slice(qi + 1) : '';
    var q = {};
    qs.split('&').forEach(function (kv) { if (!kv) return; var a = kv.split('='); q[decodeURIComponent(a[0])] = decodeURIComponent((a[1] || '').replace(/\+/g, ' ')); });
    return { parts: path.split('/').filter(Boolean), q: q, raw: h };
  }
  function qs(o) {
    var a = []; Object.keys(o).forEach(function (k) { if (o[k] !== '' && o[k] != null && o[k] !== false) a.push(encodeURIComponent(k) + '=' + encodeURIComponent(o[k])); });
    return a.length ? '?' + a.join('&') : '';
  }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }

  var current = null;
  function render(opt) {
    opt = opt || {};
    closeLangMenu(); closeMobileNav();
    var r = parseHash();
    var P = root.Pages, page = null, name = r.parts[0] || '';
    if (name === '') page = P.home(r);
    else if (name === 'search') page = P.list(r);
    else if (name === 'trip' && r.parts[1]) page = P.detail(r, r.parts[1]);
    else if (name === 'book' && r.parts[1]) page = P.book(r, r.parts[1]);
    else if (name === 'done' && r.parts[1]) page = P.done(r, r.parts[1]);
    else if (name === 'bookings') page = P.bookings(r);
    else if (name === 'about') page = P.about(r);
    if (!page) { location.replace(location.pathname + location.search + '#/'); return; }
    if (current && current.unmount) current.unmount();
    current = page;
    document.documentElement.lang = lang();
    document.title = (page.title ? page.title + ' | ' : '') + 'Tidewind Travel';
    document.body.classList.remove('has-bar');
    document.getElementById('site-header').innerHTML = headerHTML(name !== '');
    // 이전 화면의 이벤트 리스너가 쌓이지 않도록 main 요소를 새것으로 바꾼다.
    var old = document.getElementById('main'), main = old.cloneNode(false); old.parentNode.replaceChild(main, old);
    main.innerHTML = page.html;
    document.getElementById('site-footer').innerHTML = footerHTML();
    var sn = document.getElementById('subnav'); sn.innerHTML = ''; sn.className = 'subnav';
    if (page.mount) page.mount(main);
    if (!opt.keepScroll) root.scrollTo(0, 0);
    if (page.after) page.after();
    renderChat();
  }

  // ── 헤더 ─────────────────────────────
  function headerHTML(inner) {
    var saved = (S().prefs.saved || []).length;
    return '<div class="bar">' +
      '<a class="logo" href="#/" aria-label="Tidewind Travel ' + T('홈', '首頁', 'home', 'ホーム') + '">' + UI.LOGO + '<span>Tidewind</span></a>' +
      '<nav class="nav" aria-label="' + T('주 메뉴', '主選單', 'Main menu', 'メインメニュー') + '">' +
        '<a href="#/search?region=all&view=dest">' + T('여행지', '目的地', 'Destinations', '旅行先') + '</a>' +
        '<a href="#/search?style=small-group">' + T('여행 방식', '旅遊方式', 'Ways to travel', '旅のスタイル') + '</a>' +
        '<a href="#/search?deals=1">' + T('특가', '優惠', 'Deals', 'セール') + '</a>' +
        '<a href="#/about">' + T('회사 소개', '關於我們', 'About', '会社案内') + '</a>' +
      '</nav>' +
      '<div class="hdr-right">' +
        (inner ? '<form class="hdr-search only-d" role="search" data-act="hdr-search"><input type="search" name="q" aria-label="' + T('여행 검색', '搜尋行程', 'Search trips', '旅行を検索') + '" placeholder="' + T('검색', '搜尋', 'Search', '検索') + '"><button class="icon-btn" type="submit" aria-label="' + T('검색', '搜尋', 'Search', '検索') + '"><span class="ic-search" aria-hidden="true"></span></button></form>' : '') +
        '<a class="icon-btn only-d" href="#/search?saved=1" aria-label="' + T('찜한 여행', '收藏的行程', 'Saved trips', 'お気に入り') + (saved ? ' ' + saved : '') + '"><span class="ic-heart" aria-hidden="true"></span></a>' +
        '<a class="icon-btn only-d" href="#/bookings" aria-label="' + T('내 예약', '我的訂單', 'My bookings', '予約一覧') + '"><span class="ic-user" aria-hidden="true"></span></a>' +
        '<button type="button" class="icon-btn only-d" data-act="chat-open" aria-label="' + T('전화·채팅 상담', '電話與線上諮詢', 'Call or chat with us', '電話・チャット相談') + '"><span class="ic-phone-call" aria-hidden="true"></span></button>' +
        '<span class="hdr-sep only-d" aria-hidden="true"></span>' +
        '<button type="button" class="lang-btn only-d" data-testid="lang-button" data-act="lang-menu" aria-haspopup="true" aria-expanded="false"><span class="ic-globe" aria-hidden="true"></span>' + LANG_NAME[lang()] + ' · ' + cur() + '</button>' +
        '<button type="button" class="chat-launcher" data-testid="chat-launcher" data-act="chat-toggle" aria-label="' + T('채팅 상담 열기', '開啟線上諮詢', 'Open chat support', 'チャット相談を開く') + '"><span class="ic-comment-alt" aria-hidden="true"></span>' + (Store.liveChat() && Store.liveChat().status === 'waiting' ? '<span class="dot" aria-hidden="true"></span>' : '') + '</button>' +
        '<button type="button" class="icon-btn only-m" data-act="mnav" aria-label="' + T('메뉴', '選單', 'Menu', 'メニュー') + '" aria-expanded="false"><span class="ic-menu-burger" aria-hidden="true"></span></button>' +
      '</div></div>';
  }
  function langMenuHTML() {
    return '<div class="lang-menu" role="menu" id="lang-menu" aria-label="' + T('언어와 통화', '語言與幣別', 'Language and currency', '言語と通貨') + '">' +
      '<div class="grp">' + T('언어', '語言', 'Language', '言語') + '</div>' +
      UI.LANGS.map(function (l) { return '<button type="button" role="menuitemradio" aria-checked="' + (l === lang()) + '" data-lang="' + l + '" lang="' + l + '">' + LANG_NAME[l] + '<span class="ic-check tick" aria-hidden="true"></span></button>'; }).join('') +
      '<div class="grp">' + T('표시 통화', '顯示幣別', 'Display currency', '表示通貨') + '</div>' +
      CURS.map(function (c) { return '<button type="button" role="menuitemradio" aria-checked="' + (c === cur()) + '" data-cur="' + c + '">' + c + '<span class="ic-check tick" aria-hidden="true"></span></button>'; }).join('') +
      '</div>';
  }
  function closeLangMenu() { var m = document.getElementById('lang-menu'); if (m) m.remove(); var b = document.querySelector('[data-act=lang-menu]'); if (b) b.setAttribute('aria-expanded', 'false'); }
  function mnavHTML() {
    return '<div class="mnav" id="mnav">' +
      '<form role="search" data-act="hdr-search" class="field" style="margin-top:12px"><label for="m-q">' + T('여행 검색', '搜尋行程', 'Search trips', '旅行を検索') + '</label><div style="display:flex;gap:8px"><input class="inp" id="m-q" name="q" type="search" placeholder="' + T('어디로 떠나세요?', '想去哪裡？', 'Where to?', 'どこへ行きますか？') + '"><button class="btn btn-primary" type="submit">' + T('검색', '搜尋', 'Search', '検索') + '</button></div></form>' +
      '<a href="#/search?region=all&view=dest">' + T('여행지', '目的地', 'Destinations', '旅行先') + '<span class="ic-angle-small-right" aria-hidden="true"></span></a>' +
      '<a href="#/search?style=small-group">' + T('여행 방식', '旅遊方式', 'Ways to travel', '旅のスタイル') + '<span class="ic-angle-small-right" aria-hidden="true"></span></a>' +
      '<a href="#/search?deals=1">' + T('특가', '優惠', 'Deals', 'セール') + '<span class="ic-angle-small-right" aria-hidden="true"></span></a>' +
      '<a href="#/about">' + T('회사 소개', '關於我們', 'About', '会社案内') + '<span class="ic-angle-small-right" aria-hidden="true"></span></a>' +
      '<a href="#/bookings">' + T('내 예약', '我的訂單', 'My bookings', '予約一覧') + '<span class="ic-angle-small-right" aria-hidden="true"></span></a>' +
      '<a href="#/search?saved=1">' + T('찜한 여행', '收藏的行程', 'Saved trips', 'お気に入り') + '<span class="ic-angle-small-right" aria-hidden="true"></span></a>' +
      '<div class="field"><label for="m-lang">' + T('언어', '語言', 'Language', '言語') + '</label><select class="sel" id="m-lang" data-act="set-lang">' + UI.LANGS.map(function (l) { return '<option value="' + l + '"' + (l === lang() ? ' selected' : '') + '>' + LANG_NAME[l] + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="m-cur">' + T('표시 통화', '顯示幣別', 'Display currency', '表示通貨') + '</label><select class="sel" id="m-cur" data-act="set-cur">' + CURS.map(function (c) { return '<option' + (c === cur() ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
      '</div>';
  }
  function closeMobileNav() { var m = document.getElementById('mnav'); if (m) m.remove(); var b = document.querySelector('[data-act=mnav]'); if (b) { b.setAttribute('aria-expanded', 'false'); b.innerHTML = '<span class="ic-menu-burger" aria-hidden="true"></span>'; } }

  function setLang(l) { if (UI.LANGS.indexOf(l) < 0) return; S().prefs.lang = l; Store.commit(); render({ keepScroll: true }); }
  function setCur(c) { if (CURS.indexOf(c) < 0) return; S().prefs.currency = c; Store.commit(); render({ keepScroll: true }); }

  // ── 바닥글 ─────────────────────────────
  function footerHTML() {
    return '<div class="wrap-f"><div class="ft-grid">' +
      '<div class="ft-left">' +
        '<div class="field"><label for="lang-select">' + T('언어', '語言', 'Language', '言語') + ' · Language</label><select class="sel" id="lang-select" data-act="set-lang">' + UI.LANGS.map(function (l) { return '<option value="' + l + '"' + (l === lang() ? ' selected' : '') + ' lang="' + l + '">' + LANG_NAME[l] + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="currency-select">' + T('표시 통화', '顯示幣別', 'Display currency', '表示通貨') + '</label><select class="sel" id="currency-select" data-act="set-cur">' + CURS.map(function (c) { return '<option value="' + c + '"' + (c === cur() ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
        '<p>' + T('첫 예약 TWD 500 할인 쿠폰을 받아 보세요.', '領取首次訂購 TWD 500 折價券。', 'Get TWD 500 off your first booking.', '初回予約 TWD 500 割引クーポンをどうぞ。') + '</p>' +
        '<button type="button" class="btn btn-ink" data-act="coupon-jump">' + T('쿠폰 받기', '領取折價券', 'Get my coupon', 'クーポンを受け取る') + '</button>' +
      '</div>' +
      '<div class="ft-cols">' +
        '<div><h3>' + T('예약', '預訂', 'Booking', '予約') + '</h3><a href="#/bookings">' + T('내 예약', '我的訂單', 'My bookings', '予約一覧') + '</a><a href="#/search?region=all">' + T('전체 여행', '所有行程', 'All trips', 'すべての旅行') + '</a><a href="#/search?deals=1">' + T('특가 여행', '優惠行程', 'Deals', 'セール') + '</a><a href="#/about">' + T('예약·환불 규정', '預訂與退款規定', 'Booking & refund policy', '予約・返金規定') + '</a></div>' +
        '<div><h3>' + T('회사', '公司', 'Company', '会社') + '</h3><a href="#/about">' + T('회사 소개', '關於我們', 'About us', '会社案内') + '</a><a href="#/about">' + T('여행 이야기', '旅行故事', 'Travel stories', '旅のストーリー') + '</a><a href="#/about">' + T('개인정보 보호', '隱私權保護', 'Privacy', 'プライバシー') + '</a></div>' +
        '<div><h3>' + T('문의', '聯絡我們', 'Contact', 'お問い合わせ') + '</h3><button type="button" data-act="chat-open">' + T('채팅 상담', '線上諮詢', 'Live chat', 'チャット相談') + '</button><a href="#/search?region=all&focus=faq">' + T('자주 묻는 질문', '常見問題', 'FAQ', 'よくある質問') + '</a><a href="#/search?region=all&focus=reviews">' + T('여행 후기', '旅客評價', 'Reviews', '旅行レビュー') + '</a></div>' +
        '<div><h3>' + T('운영', '營運', 'Operations', '運営') + '</h3><a href="admin.html#/dashboard" data-testid="footer-admin">' + T('관리자', '管理後台', 'Admin', '管理者') + '</a></div>' +
      '</div></div>' +
      '<div class="ft-bottom"><div class="ft-biz"><b>Tidewind Travel · 潮風旅行社 (' + T('가상 회사', '虛構公司', 'fictional company', '架空の会社') + ')</b><br>' +
        T('대만 사업자 · 등록번호 00000000(샘플) · 타이베이시', '台灣登記 · 統一編號 00000000（範例）· 台北市', 'Registered in Taiwan · No. 00000000 (sample) · Taipei', '台湾登録 · 登録番号 00000000（サンプル）· 台北市') + '</div>' +
        '<div class="social" aria-label="' + T('소셜 미디어(표시용)', '社群媒體（展示）', 'Social media (display only)', 'SNS（表示のみ）') + '"><span class="icb-facebook" aria-hidden="true"></span><span class="icb-instagram" aria-hidden="true"></span><span class="icb-youtube" aria-hidden="true"></span><span class="icb-twitter-alt" aria-hidden="true"></span></div></div>' +
      '<div class="ft-legal"><span class="demo-mark">' + T('시연용 프로토타입 · 샘플 데이터', '展示用原型 · 範例資料', 'Demo prototype · Sample data', 'デモ用プロトタイプ · サンプルデータ') + '</span>' +
        '<span>' + T('결제는 실제로 이루어지지 않습니다', '不會實際付款', 'No real payments are made', '実際の決済は行われません') + '</span>' +
        '<span>Icons: Flaticon Uicons (flaticon.com)</span><span>Fonts: Montserrat, Pretendard(DemoKit Sans KR) — OFL</span><span>© 2026 Tidewind Travel</span></div>' +
      '</div>';
  }

  // ── 채팅 상담 ─────────────────────────────
  var chatOpen = false, typing = false;
  var QUICK = [
    { k: 'pay', t: ['결제 수단 문의', '付款方式諮詢', 'Payment methods', '支払い方法について'] },
    { k: 'refund', t: ['환불 규정', '退款規定', 'Refund policy', '返金規定'] },
    { k: 'confirm', t: ['출발 확정 여부', '是否確定出團', 'Is my departure confirmed?', '催行は確定？'] },
    { k: 'agent', t: ['상담원 연결', '轉接客服人員', 'Talk to an agent', 'オペレーターに接続'] }
  ];
  function botReply(k) {
    var R = {
      greet: ['안녕하세요, Tidewind 상담입니다. 무엇을 도와드릴까요? 아래 질문을 누르거나 직접 입력해 주세요.', '您好，這裡是 Tidewind 客服。請點選下方問題或直接輸入。', 'Hi, this is Tidewind support. Tap a question below or type your own.', 'こんにちは、Tidewind サポートです。下の質問を選ぶか、直接入力してください。'],
      pay: ['LINE Pay, 해외 발행 카드, 대만 국내 카드로 결제할 수 있습니다. 해외 발행 카드는 TWD·KRW·USD·JPY 중 결제 통화를 고를 수 있고, 결제 전에 통화별 금액을 보여 드립니다. LINE Pay는 TWD로 결제됩니다.', '可使用 LINE Pay、海外發行信用卡、台灣國內卡付款。海外發行卡可選擇 TWD·KRW·USD·JPY 付款幣別，付款前會顯示各幣別金額。LINE Pay 以 TWD 付款。', 'You can pay with LINE Pay, an overseas-issued card or a Taiwan domestic card. Overseas cards can pay in TWD, KRW, USD or JPY, and we show the amount in each currency before you pay. LINE Pay is charged in TWD.', 'LINE Pay、海外発行カード、台湾国内カードでお支払いいただけます。海外発行カードは TWD・KRW・USD・JPY から決済通貨を選べ、決済前に通貨別の金額を表示します。LINE Pay は TWD で決済されます。'],
      refund: ['출발 30일 전까지 전액 환불, 29~15일 전 50% 환불, 14일 이내는 환불이 어렵습니다. 부분 환불도 가능하며 결제한 수단·통화로 돌려드립니다.', '出發前 30 天以上全額退款，29–15 天退 50%，14 天內恕不退款。可部分退款，將退回原付款方式與幣別。', 'Full refund up to 30 days before departure, 50% from 29 to 15 days, and no refund within 14 days. Partial refunds go back to the original payment method and currency.', '出発30日前まで全額、29〜15日前は50%返金、14日以内は返金できません。一部返金も可能で、お支払いの方法・通貨で返金します。'],
      confirm: ['최소 출발 인원 4명이 모이면 출발이 확정되고, 확정되면 이메일과 내 예약 화면에 표시됩니다. 출발 21일 전까지 확정 여부를 알려 드립니다.', '報名滿 4 人即確定出團，確定後會以電子郵件通知並顯示於「我的訂單」。最晚於出發前 21 天通知。', 'A departure is confirmed once 4 travellers have booked. We email you and show it in My bookings, at the latest 21 days before departure.', '最少催行人数4名に達すると催行確定となり、メールと予約一覧でお知らせします。出発21日前までにご連絡します。'],
      agent: ['상담원 연결을 요청했습니다. 상담원 운영 시간은 09:00–21:00(GMT+8)이며 평균 2분 안에 답변드립니다.', '已為您轉接客服人員。服務時間為 09:00–21:00（GMT+8），平均 2 分鐘內回覆。', 'We\'ve asked an agent to join. Agents are available 09:00–21:00 (GMT+8) and usually reply within 2 minutes.', 'オペレーターへの接続をリクエストしました。対応時間は 09:00–21:00（GMT+8）で、平均2分以内に返信します。'],
      other: ['문의 감사합니다. 자동 응답으로 답하기 어려운 내용이라 상담원에게 전달했습니다. 잠시만 기다려 주세요.', '感謝您的詢問。此問題已轉交客服人員，請稍候。', 'Thanks for your message. I\'ve passed it to an agent — please hold on a moment.', 'お問い合わせありがとうございます。担当者に引き継ぎましたので、少々お待ちください。']
    };
    return L(R[k] || R.other);
  }
  function classify(text) {
    var t = text.toLowerCase();
    if (/결제|카드|line|付款|刷卡|pay|card|支払|決済|カード/.test(t)) return 'pay';
    if (/환불|취소|退款|取消|refund|cancel|返金|キャンセル/.test(t)) return 'refund';
    if (/확정|출발|出團|確定|confirm|depart|催行|確定/.test(t)) return 'confirm';
    if (/상담원|사람|客服|agent|human|オペレーター|担当/.test(t)) return 'agent';
    return 'other';
  }
  function chatHTML() {
    var c = Store.liveChat(), msgs = c ? c.messages : [];
    var waiting = c && c.status === 'waiting' && msgs.some(function (m) { return m.from === 'sys'; });
    return '<section class="chat-panel" data-testid="chat-panel" role="dialog" aria-modal="false" aria-labelledby="chat-title">' +
      '<div class="chat-h"><span class="av" aria-hidden="true">' + UI.LOGO.replace('fill="currentColor"', 'fill="#EB0000"') + '</span><div class="tt"><b id="chat-title">Tidewind ' + T('상담', '客服', 'support', 'サポート') + '</b><small>' + T('평균 응답 2분 · 상담원 09:00–21:00 (GMT+8)', '平均 2 分鐘回覆 · 客服 09:00–21:00 (GMT+8)', 'Avg. reply 2 min · Agents 09:00–21:00 (GMT+8)', '平均返信2分 · 対応 09:00–21:00 (GMT+8)') + '</small>' +
        (waiting ? '<span class="chat-st"><i aria-hidden="true"></i>' + T('상담원 연결 대기 중', '等待客服人員接聽', 'Waiting for an agent', 'オペレーター接続待ち') + '</span>' : '') + '</div>' +
        '<button type="button" class="icon-btn" data-act="chat-close" aria-label="' + T('상담 닫기', '關閉', 'Close chat', '閉じる') + '"><span class="ic-cross" aria-hidden="true"></span></button></div>' +
      '<div class="chat-body" id="chat-body" aria-live="polite">' +
        '<div class="msg bot" data-testid="chat-msg-bot">' + esc(botReply('greet')) + '</div>' +
        msgs.map(function (m) {
          if (m.from === 'sys') return '<div class="msg sys">' + esc(m.text) + '</div>';
          if (m.from === 'staff') return '<div class="msg bot staff" data-testid="chat-msg-staff"><b class="who">' + T('상담원', '客服人員', 'Agent', 'オペレーター') + '</b>' + esc(m.text) + '</div>';
          return '<div class="msg ' + (m.from === 'user' ? 'user' : 'bot') + '"' + (m.from === 'bot' ? ' data-testid="chat-msg-bot"' : '') + '>' + esc(m.text) + '</div>';
        }).join('') +
        (typing ? '<div class="typing" aria-label="' + T('입력 중', '輸入中', 'Typing', '入力中') + '"><i></i><i></i><i></i></div>' : '') +
      '</div>' +
      '<div class="chat-quick">' + QUICK.map(function (q) { return '<button type="button" data-testid="chat-quick" data-q="' + q.k + '"><span>' + esc(L(q.t)) + '</span></button>'; }).join('') + '</div>' +
      '<form class="chat-in" data-act="chat-send"><label class="sr-only" for="chat-input">' + T('메시지 입력', '輸入訊息', 'Type a message', 'メッセージを入力') + '</label><input class="inp" id="chat-input" autocomplete="off" placeholder="' + T('메시지를 입력하세요', '請輸入訊息', 'Type a message', 'メッセージを入力') + '"><button class="icon-btn" type="submit" data-testid="chat-send" aria-label="' + T('보내기', '傳送', 'Send', '送信') + '"><span class="ic-paper-plane" aria-hidden="true"></span></button></form>' +
      '</section>';
  }
  function renderChat(focusInput) {
    var host = document.getElementById('chat-root');
    host.innerHTML = chatOpen ? chatHTML() : '';
    var l = document.querySelector('[data-testid=chat-launcher]');
    if (l) { l.setAttribute('aria-expanded', String(chatOpen)); l.innerHTML = chatOpen ? '<span class="ic-cross" aria-hidden="true"></span>' : '<span class="ic-comment-alt" aria-hidden="true"></span>'; l.setAttribute('aria-label', chatOpen ? T('상담 닫기', '關閉', 'Close chat', '閉じる') : T('채팅 상담 열기', '開啟線上諮詢', 'Open chat support', 'チャット相談を開く')); }
    var b = document.getElementById('chat-body'); if (b) b.scrollTop = b.scrollHeight;
    if (chatOpen && focusInput) { var i = document.getElementById('chat-input'); if (i) i.focus(); }
  }
  function openChat() { chatOpen = true; renderChat(true); }
  function closeChat() { chatOpen = false; renderChat(); var l = document.querySelector('[data-testid=chat-launcher]'); if (l) l.focus(); }
  function ask(text, key) {
    if (typing) return;
    Store.addChat({ from: 'user', text: text, lang: lang() });
    typing = true; renderChat();
    setTimeout(function () {
      var k = key || classify(text);
      Store.addChat({ from: 'bot', text: botReply(k), lang: lang() });
      if (k === 'agent' || k === 'other') Store.addChat({ from: 'sys', text: T('상담원 연결 대기 중', '等待客服人員接聽', 'Waiting for an agent', 'オペレーター接続待ち'), lang: lang(), agent: true });
      typing = false; renderChat(true);
    }, 450);
  }

  // ── 날짜 달력(월/날짜 탭, 범위 선택) ─────────────────────────────
  var DP = null;
  function ymAdd(ym, n) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + String(m + 1).padStart(2, '0'); }
  function lastDay(ym) { return new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate(); }
  function dpLabel(v) {
    if (!v || (!v.from && !v.month)) return '';
    if (v.month) return UI.fmonth(v.month, lang());
    if (v.from === v.to || !v.to) return fd(v.from, { wd: false });
    return fd(v.from, { wd: false }) + ' – ' + fd(v.to, { wd: false, year: v.from.slice(0, 4) !== v.to.slice(0, 4) });
  }
  function openDatePicker(o) {
    closeDatePicker();
    var mobile = root.matchMedia('(max-width: 767px)').matches;
    DP = { o: o, tab: o.tab || 'months', v: JSON.parse(JSON.stringify(o.value || {})), start: '2026-12', prev: document.activeElement };
    if (DP.v.from) DP.start = DP.v.from.slice(0, 7) > '2027-10' ? '2027-10' : DP.v.from.slice(0, 7);
    var scrim = document.createElement('div'); scrim.className = 'dp-scrim'; scrim.id = 'dp-scrim';
    scrim.addEventListener('mousedown', closeDatePicker);
    var el = document.createElement('div'); el.className = 'dp'; el.id = 'dp';
    el.setAttribute('data-testid', 'date-picker'); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', T('여행 날짜', '旅遊日期', 'Travel dates', '旅行日'));
    document.body.appendChild(scrim); document.body.appendChild(el);
    if (!mobile) {
      var r = o.anchor.getBoundingClientRect();
      var left = Math.max(16, Math.min(r.left + r.width / 2 - 383, root.innerWidth - 766 - 16));
      el.style.left = left + 'px'; el.style.top = (r.bottom + root.scrollY + 12) + 'px';
    }
    drawDP();
    el.addEventListener('click', onDPClick);
    document.addEventListener('keydown', onDPKey, true);
    setTimeout(function () { var f = el.querySelector('.seg [aria-selected=true]'); if (f) f.focus(); }, 0);
  }
  function closeDatePicker() {
    if (!DP) return;
    document.removeEventListener('keydown', onDPKey, true);
    var a = document.getElementById('dp'), b = document.getElementById('dp-scrim'); if (a) a.remove(); if (b) b.remove();
    var prev = DP.prev; DP = null; if (prev && prev.focus && document.contains(prev)) prev.focus();
  }
  function onDPKey(e) {
    if (!DP) return;
    if (e.key === 'Escape') { e.preventDefault(); closeDatePicker(); }
    if (e.key === 'Tab') {
      var f = document.getElementById('dp').querySelectorAll('button:not([disabled])'); if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  }
  function monthGrid(ym) {
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7), first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), n = lastDay(ym);
    var lead = (first + 6) % 7, cells = '';
    for (var i = 0; i < lead; i++) cells += '<span aria-hidden="true"></span>';
    var v = DP.v, from = v.from, to = v.to || v.from;
    for (var d = 1; d <= n; d++) {
      var iso = ym + '-' + String(d).padStart(2, '0');
      var past = iso < Store.TODAY, cls = 'cal-day';
      if (iso === Store.TODAY) cls += ' today';
      if (from && iso >= from && iso <= to) cls += ' in';
      if (from && iso === from) cls += ' s';
      if (from && iso === to) cls += ' e';
      cells += '<button type="button" class="' + cls + '" data-testid="cal-day" data-day="' + iso + '"' + (past ? ' disabled' : '') + ' aria-label="' + esc(fd(iso)) + '" aria-pressed="' + (from && iso >= from && iso <= to ? 'true' : 'false') + '"><span>' + String(d).padStart(2, '0') + '</span></button>';
    }
    return '<div><div class="dp-mh">' + UI.fmonth(ym, lang()) + '</div><div class="dp-days">' + cells + '</div></div>';
  }
  function drawDP() {
    var el = document.getElementById('dp'); if (!el) return;
    var mobile = root.matchMedia('(max-width: 767px)').matches;
    var wd = (UI.WD[lang()] || UI.WD.ko); wd = wd.slice(1).concat(wd[0]);
    var wdRow = '<div class="dp-wd" aria-hidden="true">' + wd.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div>';
    var body;
    if (DP.tab === 'months') {
      var ms = []; for (var i = 0; i < 12; i++) ms.push(ymAdd('2026-12', i));
      body = '<div class="dp-months">' + ms.map(function (ym) {
        var on = DP.v.month === ym;
        return '<button type="button" data-month="' + ym + '" aria-pressed="' + on + '">' + UI.fmonthShort(+ym.slice(5, 7), lang()) + '<small>' + ym.slice(0, 4) + '</small></button>';
      }).join('') + '</div>';
    } else if (mobile) {
      body = wdRow + [0, 1, 2, 3].map(function (i) { return monthGrid(ymAdd('2026-12', i)); }).join('');
    } else {
      body = '<div class="dp-cal"><button type="button" class="dp-nav prev" data-nav="-1" aria-label="' + T('이전 달', '上個月', 'Previous month', '前の月') + '"' + (DP.start <= '2026-12' ? ' disabled' : '') + '><span class="ic-angle-small-left" aria-hidden="true"></span></button>' +
        '<div>' + monthGrid(DP.start).replace('<div class="dp-days">', wdRow + '<div class="dp-days">') + '</div>' +
        '<div>' + monthGrid(ymAdd(DP.start, 1)).replace('<div class="dp-days">', wdRow + '<div class="dp-days">') + '</div>' +
        '<button type="button" class="dp-nav next" data-nav="1" aria-label="' + T('다음 달', '下個月', 'Next month', '次の月') + '"' + (DP.start >= '2027-10' ? ' disabled' : '') + '><span class="ic-angle-small-right" aria-hidden="true"></span></button></div>';
    }
    var has = DP.v.from || DP.v.month;
    el.innerHTML = '<div class="dp-head"><div class="dp-title"><h2>' + T('여행 날짜', '旅遊日期', 'Travel dates', '旅行日') + '</h2><button type="button" class="icon-btn" data-dp="close" aria-label="' + T('닫기', '關閉', 'Close', '閉じる') + '"><span class="ic-cross" aria-hidden="true"></span></button></div>' +
      '<div class="seg" role="tablist"><button type="button" role="tab" data-tab="months" aria-selected="' + (DP.tab === 'months') + '"><span>' + T('월', '月份', 'Months', '月') + '</span></button><button type="button" role="tab" data-tab="days" data-testid="date-tab-days" aria-selected="' + (DP.tab === 'days') + '"><span>' + T('날짜', '日期', 'Dates', '日付') + '</span></button></div>' +
      '<div class="dp-sub">' + T('월 또는 기간을 선택하세요', '請選擇月份或日期區間', 'Select a month or a date range', '月または期間を選択してください') + '</div></div>' +
      '<div class="dp-body">' + body + '</div>' +
      '<div class="dp-foot"><span class="sum">' + (has ? esc(dpLabel(DP.v)) : '') + '</span><div class="r"><button type="button" class="btn btn-clear" data-dp="clear"' + (has ? '' : ' disabled') + '>' + T('날짜 지우기', '清除日期', 'Clear dates', '日付をクリア') + '</button><button type="button" class="btn btn-ink" data-dp="apply" data-testid="date-apply">' + T('적용', '套用', 'Apply', '適用') + '</button></div></div>';
  }
  function onDPClick(e) {
    var t = e.target.closest('button'); if (!t || !DP) return;
    if (t.dataset.tab) { DP.tab = t.dataset.tab; drawDP(); var f = document.querySelector('#dp [data-tab=' + DP.tab + ']'); if (f) f.focus(); return; }
    if (t.dataset.nav) { DP.start = ymAdd(DP.start, +t.dataset.nav); drawDP(); return; }
    if (t.dataset.month) { var ym = t.dataset.month; DP.v = DP.v.month === ym ? {} : { month: ym, from: ym + '-01', to: ym + '-' + lastDay(ym) }; drawDP(); return; }
    if (t.dataset.day) {
      var d = t.dataset.day, v = DP.v;
      if (!v.from || v.month || (v.from && v.to && v.to !== v.from) || d < v.from) DP.v = { from: d, to: d };
      else DP.v = { from: v.from, to: d };
      drawDP(); var b = document.querySelector('#dp [data-day="' + d + '"]'); if (b) b.focus(); return;
    }
    if (t.dataset.dp === 'close') closeDatePicker();
    if (t.dataset.dp === 'clear') { DP.v = {}; drawDP(); }
    if (t.dataset.dp === 'apply') { var cb = DP.o.onApply, v2 = DP.v; closeDatePicker(); cb(v2.from || v2.month ? v2 : null); }
  }

  // ── 전역 이벤트 ─────────────────────────────
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    var m = document.getElementById('lang-menu');
    if (m && !e.target.closest('#lang-menu') && !(t && t.dataset.act === 'lang-menu')) closeLangMenu();
    if (!t) {
      var lb = e.target.closest('#lang-menu button'); if (lb) { if (lb.dataset.lang) setLang(lb.dataset.lang); else if (lb.dataset.cur) setCur(lb.dataset.cur); }
      var q = e.target.closest('[data-q]'); if (q) { var it = QUICK.filter(function (x) { return x.k === q.dataset.q; })[0]; ask(L(it.t), it.k); }
      return;
    }
    var a = t.dataset.act;
    if (a === 'lang-menu') {
      if (document.getElementById('lang-menu')) { closeLangMenu(); return; }
      document.getElementById('site-header').insertAdjacentHTML('beforeend', langMenuHTML());
      t.setAttribute('aria-expanded', 'true');
      var first = document.querySelector('#lang-menu [aria-checked=true]'); if (first) first.focus();
    } else if (a === 'mnav') {
      if (document.getElementById('mnav')) { closeMobileNav(); return; }
      document.body.insertAdjacentHTML('beforeend', mnavHTML());
      t.setAttribute('aria-expanded', 'true'); t.innerHTML = '<span class="ic-cross" aria-hidden="true"></span>';
    } else if (a === 'chat-toggle') { if (chatOpen) closeChat(); else openChat(); }
    else if (a === 'chat-open') { closeMobileNav(); openChat(); }
    else if (a === 'chat-close') closeChat();
    else if (a === 'coupon-jump') { var c = document.getElementById('coupon-name'); if (c) { c.scrollIntoView({ block: 'center' }); c.focus(); } else go('#/search?region=all&focus=coupon'); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target.closest('[data-act]'); if (!t) return;
    if (t.dataset.act === 'set-lang') setLang(t.value);
    if (t.dataset.act === 'set-cur') setCur(t.value);
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest('form[data-act]'); if (!f) return;
    e.preventDefault();
    if (f.dataset.act === 'hdr-search') { var v = f.q.value.trim(); go('#/search' + qs({ region: 'all', q: v })); }
    if (f.dataset.act === 'chat-send') { var i = document.getElementById('chat-input'); var tx = i.value.trim(); if (tx) { i.value = ''; ask(tx); } }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (document.getElementById('lang-menu')) { closeLangMenu(); var b = document.querySelector('[data-act=lang-menu]'); if (b) b.focus(); }
      else if (document.getElementById('mnav')) closeMobileNav();
      else if (chatOpen && !document.querySelector('.scrim')) closeChat();
    }
  });
  root.addEventListener('hashchange', function () { closeDatePicker(); render(); });
  root.onStoreChange = function () { render({ keepScroll: true }); };

  function boot() {
    document.documentElement.lang = lang();
    root.DemoKit && root.DemoKit.reset({
      position: 'bottom-left',
      confirm: '시연 데이터를 처음 상태로 되돌릴까요? (새 예약·환불·가격 변경이 지워집니다)',
      onReset: function () { localStorage.removeItem(Store.KEY); location.hash = '#/'; location.reload(); }
    });
    render();
  }

  root.App = {
    T: T, L: L, lang: lang, cur: cur, price: price, fd: fd, fmt: fmt, esc: esc, go: go, qs: qs, render: render,
    REGIONS: REGIONS, PLACES: PLACES, durLabel: durLabel, LANG_NAME: LANG_NAME,
    openChat: openChat, openDatePicker: openDatePicker, dpLabel: dpLabel, parseHash: parseHash, boot: boot
  };
})(window);
