/* 담아올림 셀러 화면 (index.html) */
(function () {
  'use strict';
  var A = App, esc = A.esc, won = A.won, $ = A.$, $$ = A.$$;
  var db = A.load(window.SEED);
  var MK = {}; MARKETS_ALL.forEach(function (m) { MK[m.key] = m; });
  /* 연동 정상 계정이 있는 마켓만 전송·정책·상태 계산 대상 */
  function syncMarkets() {
    var okNames = db.markets.filter(function (a) { return a.state === '정상'; }).map(function (a) { return a.mk; });
    MARKETS.length = 0;
    MARKETS_ALL.forEach(function (m) { if (okNames.indexOf(m.name) >= 0) MARKETS.push(m); });
  }
  syncMarkets();
  function mkOptions(allLabel, suffix) { return [['all', allLabel]].concat(MARKETS.map(function (m) { return [m.key, m.name + (suffix || '')]; })); }

  /* ---------------- 계산 ---------------- */
  function ceil100(n) { return Math.ceil(n / 100) * 100; }
  function prod(id) { for (var i = 0; i < db.products.length; i++) if (db.products[i].id === id) return db.products[i]; return null; }
  function pol(id) { for (var i = 0; i < db.policies.length; i++) if (db.policies[i].id === id) return db.policies[i]; return null; }
  function job(id) { for (var i = 0; i < db.jobs.length; i++) if (db.jobs[i].id === id) return db.jobs[i]; return null; }
  function calc(p, cost, mk) {
    var fee = (p.fee[mk] != null ? p.fee[mk] : MK[mk].fee) / 100;
    var shipIn = p.ship === 'free' ? p.shipFee : p.ship === 'cond' ? Math.round(p.shipFee / 2) : 0;
    var base = cost + shipIn, price;
    if (p.method === 'rate') price = base / Math.max(0.05, 1 - fee - p.margin / 100);
    else price = (base + p.marginWon) / (1 - fee);
    if (price * (1 - fee) - base < p.minMargin) price = (base + p.minMargin) / (1 - fee);
    var d = (p.discount || 0) / 100;
    var sale = ceil100(price / (1 - d));
    var pay = Math.round(sale * (1 - d));
    var list = p.listUp ? ceil100(sale / (1 - p.listUp / 100)) : sale;
    var margin = Math.round(pay * (1 - fee) - base);
    return { sale: sale, pay: pay, list: list, margin: margin, rate: pay ? margin / pay * 100 : 0, fee: Math.round(pay * fee), ship: shipIn };
  }
  function marginOf(pr) { if (!pr.price) return null; var m = Math.round(pr.price * (1 - MK.ss.fee / 100) - pr.cost); return { won: m, rate: m / pr.price * 100 }; }
  function mstatus(pr) {
    var on = 0, fail = 0, stop = 0;
    MARKETS.forEach(function (m) { var s = pr.mk[m.key]; if (s === 'on') on++; if (s === 'fail') fail++; if (s === 'stop') stop++; });
    if (fail) return ['전송 실패 ' + fail, 'bad'];
    if (on) return [on + '개 마켓 판매중', 'ok'];
    if (stop) return ['판매중지', 'idle'];
    return ['미전송', 'idle'];
  }
  function bannedIn(text) { return db.banned.filter(function (b) { return text.indexOf(b.w) >= 0; }); }
  function jobFinalize(j) {
    if (j.status === '진행 중' && Date.now() >= j.finishAt) {
      var fails = j.results.filter(function (r) { return !r.ok; }).length;
      j.status = fails ? '일부 실패' : '완료';
      applyJob(j, j.results);
      A.save();
    }
    if (j.status === '재전송 중' && Date.now() >= j.finishAt) {
      var re = j.results.filter(function (r) { return !r.ok; });
      re.forEach(function (r) { r.ok = true; r.retried = true; r.code = null; });
      j.status = '완료';
      applyJob(j, re);
      A.save();
    }
  }
  function applyJob(j, rows) {
    rows.forEach(function (r) { var pr = prod(r.pid); if (!pr) return; pr.mk[r.mk] = r.ok ? (j.kind === '판매중지' ? 'stop' : 'on') : 'fail'; });
  }
  function jobCounts(j) { var ok = 0, f = 0; j.results.forEach(function (r) { if (r.ok) ok++; else f++; }); return { ok: ok, fail: f, total: j.results.length }; }
  function jobTone(s) { return s === '완료' ? 'ok' : s === '일부 실패' ? 'bad' : 'idle'; }
  db.jobs.forEach(jobFinalize);

  /* ---------------- 틀 ---------------- */
  var CFG = {
    docTitle: '담아올림', brandLabel: '담아올림',
    user: { name: db.user.name, email: db.user.email, img: 'assets/img/avatar-seller.webp' },
    footer: '<span>시연용 프로토타입 · 샘플 데이터</span><span aria-hidden="true">·</span><a href="admin.html#/members" data-testid="footer-admin-link">관리자 화면</a>',
    switcher: [
      { label: '셀러 화면', mark: true, current: true, href: 'index.html#/' },
      { label: '관리자 화면', icon: 'shield', href: 'admin.html#/members', testid: 'switch-admin' },
      '-',
      { label: '설정', icon: 'gear', href: '#/settings' }
    ],
    acctItems: [
      { label: '내 계정', icon: 'user', href: '#/settings/account' },
      { label: '구독·결제', icon: 'card', href: '#/billing' },
      '-',
      { label: '로그아웃', icon: 'logout', testid: 'logout', onClick: function () { db.auth.seller = false; A.save(); $('#root').innerHTML = ''; A.go('#/login'); } }
    ]
  };
  function navCfg() {
    CFG.nav = [
      { items: [
        { key: 'home', label: '홈', icon: 'home', href: '#/' },
        { key: 'collect', label: '상품 수집', icon: 'collect', href: '#/collect' },
        { key: 'products', label: '상품 관리', icon: 'box', href: '#/products' },
        { key: 'policies', label: '판매정책', icon: 'tag', href: '#/policies' },
        { key: 'transfer', label: '마켓 전송', icon: 'send', href: '#/transfer' },
        { key: 'templates', label: '템플릿', icon: 'doc', href: '#/templates' },
        { key: 'settings', label: '설정', icon: 'gear', href: '#/settings' },
        { key: 'support', label: '문의', icon: 'chat', href: '#/support' }
      ] },
      { heading: '바로가기', plain: true, items: [
        { key: 'queue', label: '저장 대기', href: '#/collect/queue', count: db.queue.length },
        { key: 'clicks', label: '클릭수 분석', href: '#/clicks' },
        { key: 'markets', label: '마켓 계정', href: '#/markets' },
        { key: 'recent-job', label: '최근 실패 작업 J-0412', href: '#/transfer/J-0412' }
      ] },
      { spacer: true, items: [
        { key: 'billing', label: '구독·결제', icon: 'card', href: '#/billing' },
        { key: 'guide', label: '사용 가이드', icon: 'book', href: '#/guide' }
      ] }
    ];
  }
  navCfg();
  function refreshCount() { $$('[data-nav=queue] .count').forEach(function (c) { c.textContent = db.queue.length; c.setAttribute('aria-label', db.queue.length + '건'); c.hidden = !db.queue.length; }); }
  function page(key, title, html, after, narrow) {
    if (!db.auth.seller) { A.go('#/login'); return; }
    CFG._narrow = !!narrow;
    A.page(CFG, key, title, html, after);
    refreshCount();
  }
  function on(root, sel, ev, fn) { $$(sel, root).forEach(function (el) { el.addEventListener(ev, function (e) { fn(e, el); }); }); }
  function rowNav(root) { on(root, 'tr[data-href]', 'click', function (e, tr) { if (e.target.closest('a,button,input,label,select')) return; A.go(tr.getAttribute('data-href')); }); }
  function prodCell(pr, link) {
    return '<div class="prod"><img src="' + pr.img + '" alt="" data-testid="row-thumb" loading="lazy"><span style="min-width:0">' + (link ? '<a class="rowlink" href="' + link + '"><span class="pn" title="' + esc(pr.name) + '" data-testid="product-name-' + pr.id + '">' + esc(pr.name) + '</span></a>' : '<span class="pn" title="' + esc(pr.name) + '">' + esc(pr.name) + '</span>') + '<span class="pid">' + pr.id + '</span></span></div>';
  }
  function head(title, right, extra) { return '<div class="head-row center"><h1>' + esc(title) + '</h1>' + (right ? '<div class="btns">' + right + '</div>' : '') + '</div>' + (extra || ''); }

  /* ---------------- 인증 ---------------- */
  function login(via) { db.auth.seller = true; db.auth.via = via; A.save(); $('#root').innerHTML = ''; A.go('#/'); A.toast(via === '인증' ? '이메일 인증을 마쳤습니다. 김서윤 님으로 로그인했습니다.' : via + ' 계정으로 로그인했습니다.'); }
  ['login', 'register', 'forgot', 'verify'].forEach(function (k) { A.route(new RegExp('^/' + k + '$'), function () { A.authPage(k, { onLogin: login }); }); });

  /* ---------------- U1 홈 ---------------- */
  var homePeriod = '7';
  A.route(/^\/$/, function () {
    var since = { '1': '2026.12.21', '7': '2026.12.14', '30': '2026.11.22' }[homePeriod];
    var jobs = db.jobs.filter(function (j) { jobFinalize(j); return j.at.slice(0, 10) >= since; });
    var fails = 0; jobs.forEach(function (j) { fails += jobCounts(j).fail; });
    var pending = db.products.filter(function (p) { return !p.price || mstatus(p)[0] === '미전송'; }).length;
    var collectedToday = db.collectJobs.filter(function (c) { return c.at.slice(0, 10) === A.today; }).reduce(function (s, c) { return s + c.got; }, 0);
    var stats = '<div class="stats mt16" data-testid="dashboard-stats">' +
      A.stat({ title: '저장 대기', value: db.queue.length + '건', badge: '+' + collectedToday, tone: 'ok', note: '오늘 수집', href: '#/collect/queue' }) +
      A.stat({ title: '가공 대기', value: pending + '개', badge: '미전송', tone: 'idle', note: '가격·이름 확인 필요', href: '#/products' }) +
      A.stat({ title: '전송 실패', value: fails + '건', badge: fails ? '처리 필요' : '없음', tone: fails ? 'bad' : 'ok', note: { '1': '오늘', '7': '최근 7일', '30': '최근 30일' }[homePeriod] + ' 기준', href: '#/transfer/J-0412' }) +
      A.stat({ title: 'AI 크레딧', value: String(db.credits), badge: '프로 200', tone: 'idle', note: '2027.01.18 충전', href: '#/billing' }) + '</div>';
    var rows = jobs.map(function (j) {
      var c = jobCounts(j);
      return '<tr data-href="#/transfer/' + j.id + '"><td><a class="rowlink" href="#/transfer/' + j.id + '">' + j.id + '</a></td><td class="mut num">' + j.at + '</td><td>' + j.kind + '</td><td>' + j.mks.map(function (m) { return MK[m].name; }).join(' · ') + '</td><td>' + A.badge(j.status === '완료' ? '성공 ' + c.ok : j.status === '일부 실패' ? '실패 ' + c.fail : j.status, jobTone(j.status)) + '</td><td class="r">' + j.pids.length + '개</td></tr>';
    });
    page('home', '오늘 처리할 일',
      '<h1>오늘 처리할 일</h1>' +
      '<div class="overview-row"><h2 class="h2">요약</h2><label class="sr" for="period">기간</label>' + A.select([['1', '오늘'], ['7', '최근 7일'], ['30', '최근 30일']], homePeriod, ' id="period" style="width:158px"') + '</div>' + stats +
      '<h2 class="h2 mt56">최근 전송 작업</h2><div class="mt16">' + (rows.length ? A.table(['작업번호', '시작 일시', '종류', '마켓', '결과', { t: '상품 수', cls: 'r' }], rows) : '<div class="empty">이 기간에 전송한 작업이 없습니다 · <a class="tlink" href="#/transfer">마켓 전송으로 가기</a></div>') + '</div>',
      function (pg) { $('#period', pg).addEventListener('change', function (e) { homePeriod = e.target.value; A.render(); }); rowNav(pg); });
  });

  /* ---------------- U2 상품 수집 (다안 대상) ---------------- */
  var CS = { tab: 'bulk', srcs: ['쿠팡', '네이버', '올리브영'], text: '', single: '', running: false, done: false, progress: 0, results: [], errors: [] };
  var DOM = { '쿠팡': 'coupang.com', '네이버': 'naver.com', '올리브영': 'oliveyoung.co.kr' };
  function parseLines() {
    var lines = (CS.tab === 'bulk' ? CS.text : CS.single).split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    var ok = [], errs = [];
    lines.forEach(function (l, i) {
      var src = null; Object.keys(DOM).forEach(function (k) { if (l.indexOf(DOM[k]) >= 0) src = k; });
      if (!/^https?:\/\//.test(l) || !src) errs.push((i + 1) + '번째 줄은 상품 목록 주소가 아닙니다.');
      else if (CS.srcs.indexOf(src) < 0) errs.push((i + 1) + '번째 줄은 선택하지 않은 도매처(' + src + ') 주소라 건너뜁니다.');
      else ok.push(src);
    });
    return { lines: lines, ok: ok, errs: errs };
  }
  function resultIdsFor(srcs) {
    var ids = [];
    if (CS.tab === 'single') { var s = srcs[0]; ids = [s === '올리브영' ? 'P-3003' : s === '네이버' ? 'P-3002' : 'P-3001']; return ids; }
    if (srcs.indexOf('쿠팡') >= 0 || srcs.indexOf('네이버') >= 0) ids.push('P-3001', 'P-3002');
    if (srcs.indexOf('올리브영') >= 0) ids.push('P-3003', 'P-3004');
    return ids;
  }
  function collectStart(pg) {
    var r = parseLines();
    CS.errors = r.errs;
    if (!r.lines.length) { CS.errors = ['상품 목록 주소를 한 줄 이상 입력해 주세요.']; drawCollect(pg); return; }
    if (!r.ok.length) { drawCollect(pg); return; }
    var ids = resultIdsFor(r.ok);
    CS.running = true; CS.done = false; CS.progress = 0; CS.results = []; CS.total = ids.length; CS.urlCount = r.ok.length;
    drawCollect(pg);
    var t0 = Date.now(), dur = 2000;
    clearInterval(A._timer);
    A._timer = setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / dur);
      CS.progress = Math.floor(k * ids.length);
      CS.results = ids.slice(0, CS.progress).map(function (id) { return { id: id, checked: false }; });
      if (k >= 1) {
        clearInterval(A._timer); CS.running = false; CS.done = true; CS.results = ids.map(function (id) { return { id: id, checked: false }; });
        db.collectJobs.unshift({ id: 'C-0' + (109 + db.collectJobs.length - 6), title: (CS.tab === 'bulk' ? '대량 수집 · URL ' + r.ok.length + '개' : '개별 수집 · ' + COLLECTED[ids[0]].name), at: A.now(), src: r.ok.filter(function (v, i, a) { return a.indexOf(v) === i; }).join('·'), mode: CS.tab === 'bulk' ? '대량 수집' : '개별 수집', got: ids.length, total: ids.length, status: '완료', img: IMG_OF(ids[0]), note: '결과 미리보기에서 저장 전' });
        A.save();
      }
      drawCollect(pg, true);
    }, 100);
  }
  function selectedResults() { return CS.results.filter(function (r) { return r.checked; }); }
  function saveResults(pg) {
    var sel = selectedResults(); if (!sel.length) return;
    var added = 0;
    sel.slice().reverse().forEach(function (r) {
      var c = COLLECTED[r.id];
      var existing = prod(r.id);
      if (!existing) { db.products.unshift({ id: c.id, name: c.name, src: c.src, cost: c.cost, price: null, stock: c.opts.reduce(function (s, o) { return s + o[2]; }, 0), cat: c.cat, mk: { ss: null, st: null, gm: null }, opts: c.opts.map(function (o) { return o.slice(); }), created: A.today, img: IMG_OF(c.id), policy: null }); }
      added++; r.saved = true; r.checked = false;
      db.queue = db.queue.filter(function (q) { return q !== r.id; });
    });
    if (db.collectJobs[0] && db.collectJobs[0].note === '결과 미리보기에서 저장 전') db.collectJobs[0].note = added + '건 저장';
    A.save(); refreshCount();
    A.toast(added + '개 상품을 상품 관리에 저장했습니다');
    drawCollect(pg);
  }
  function deleteResults(pg) {
    var sel = selectedResults(); if (!sel.length) return;
    A.modal({ title: '선택한 결과 ' + sel.length + '건을 삭제할까요?', desc: '결과 미리보기에서만 지워지고 상품 관리에는 영향이 없습니다. 삭제한 결과는 다시 수집해야 합니다.', ok: '삭제', danger: true, okId: 'collect-delete-confirm', onOk: function () { CS.results = CS.results.filter(function (r) { return !r.checked; }); A.toast(sel.length + '건을 결과에서 삭제했습니다'); drawCollect(pg); } });
  }
  function collectDrawer(id) {
    var c = COLLECTED[id];
    A.drawer('<div class="m-head"><div><h2 id="d-title" class="h2" style="font-size:16px">' + esc(c.name) + '</h2><p class="meta">' + c.id + ' · ' + c.src + ' 수집 항목</p></div>' + A.btn('닫기', { variant: 'plain', act: 'd-close' }) + '</div><div class="m-body"><img src="' + IMG_OF(id) + '" alt="' + esc(c.name) + ' 대표 이미지" style="width:160px;height:160px;border-radius:8px;object-fit:cover;box-shadow:0 0 0 1px rgb(9 9 11 / .05)"><dl class="dl mt16">' +
      '<dt>상품명</dt><dd>' + esc(c.name) + (bannedIn(c.name).length ? A.badge('금지어 「' + bannedIn(c.name)[0].w + '」', 'bad') : '') + '</dd><dt>카테고리</dt><dd>' + esc(c.cat) + '</dd><dt>원가</dt><dd class="num">' + won(c.cost) + '</dd><dt>원본 URL</dt><dd><span class="code">' + esc(c.url) + '</span></dd><dt>대표 이미지</dt><dd><span class="code">' + esc(IMG_OF(id).split('/').pop()) + '</span></dd>' +
      '<dt>상세 HTML</dt><dd><span class="code-box" style="width:100%">&lt;div class="detail"&gt;&lt;img src="detail_01.jpg"&gt; … (이미지 ' + c.detailImgs + '장)&lt;/div&gt;</span></dd><dt>상세 이미지 URL</dt><dd>' + c.detailImgs + '개 (detail_01.jpg ~ detail_0' + c.detailImgs + '.jpg)</dd>' +
      '<dt>옵션</dt><dd>' + c.opts.map(function (o) { return esc(o[0]) + (o[1] ? ' (+' + won(o[1]) + ')' : '') + ' · 재고 ' + o[2]; }).join('<br>') + '</dd><dt>기본정보</dt><dd>' + esc(c.info) + '</dd></dl></div>');
  }
  function resStatus(r, c) {
    var bw = bannedIn(c.name);
    return r.saved ? A.badge('저장됨', 'ok') : bw.length ? A.badge('금지어 「' + bw[0].w + '」', 'bad') : prod(r.id) ? A.badge('이미 저장됨', 'idle') : A.badge('새 상품', 'idle');
  }
  function resultList() {
    if (!CS.results.length) return '<div class="empty mt16" data-testid="collect-empty">' + (CS.running ? '수집한 상품이 차례로 여기에 나옵니다.' : 'URL을 넣고 수집을 시작하면 여기에 결과가 나옵니다.') + '</div>';
    var open = CS.results.filter(function (r) { return !r.saved; });
    var all = open.length && open.every(function (r) { return r.checked; });
    return '<div class="clist" data-testid="collect-results"><div class="crow chead"><div class="chk-cell">' + A.check({ testid: 'collect-select-all', aria: '결과 전체 선택', checked: all, attrs: ' data-act="sel-all"' + (CS.running || !open.length ? ' disabled' : '') }) + '</div><span class="cbody">전체 선택</span><span class="ccost">원가</span><span class="cst">상태</span></div>' +
      CS.results.map(function (r) {
        var c = COLLECTED[r.id];
        return '<div class="crow' + (r.checked ? ' is-sel' : '') + '" data-rid="' + r.id + '"><div class="chk-cell">' + (r.saved ? '' : A.check({ testid: 'collect-check-' + r.id, aria: c.name + ' 선택', checked: r.checked, attrs: ' data-act="sel-one"' })) + '</div><img class="cimg" src="' + IMG_OF(r.id) + '" alt=""><div class="cbody"><div class="ct"><button type="button" class="tlink" data-act="open-res">' + esc(c.name) + '</button></div><div class="cm">' + c.src + ' · ' + esc(c.cat) + ' · 옵션 ' + c.opts.length + '개 · 상세 이미지 ' + c.detailImgs + '장</div></div><div class="ccost"><span class="sr">원가 </span>' + won(c.cost) + '</div><div class="cst">' + resStatus(r, c) + '</div></div>';
      }).join('') + '</div>';
  }
  function progressBlock() {
    if (CS.running) return '<div class="mt24">' + A.progress(CS.progress, CS.total, '건 수집 중 · URL ' + CS.urlCount + '개') + '</div>';
    if (CS.done) return '<p class="mt24 meta" data-testid="collect-done">수집 완료 · ' + CS.total + '건 · ' + A.now().slice(11) + ' · 저장할 상품을 고른 뒤 [선택 저장]을 누르세요.</p>';
    return '';
  }
  function resultActions() {
    var n = selectedResults().length;
    return '<div class="btns"><span class="meta num" aria-live="polite" style="min-width:64px;text-align:right">' + n + '개 선택</span>' + A.btn('선택 삭제', { variant: 'outline', testid: 'collect-delete', disabled: !n }) + A.btn('선택 저장', { variant: 'primary', testid: 'collect-save', disabled: !n }) + '</div>';
  }
  function chipsHtml() {
    return '<div class="chips" role="group" aria-label="도매처">' + ['쿠팡', '네이버', '올리브영'].map(function (s) { return '<button type="button" class="chip" aria-pressed="' + (CS.srcs.indexOf(s) >= 0) + '" data-src="' + s + '">' + A.icon('check') + s + '</button>'; }).join('') + '</div>';
  }
  function inputHtml(rows, startBtn) {
    var n = (CS.tab === 'bulk' ? CS.text : CS.single).split('\n').filter(function (s) { return s.trim(); }).length;
    var ph = CS.tab === 'bulk' ? '한 줄에 하나씩 붙여넣기\nhttps://www.coupang.com/np/categories/…\nhttps://www.oliveyoung.co.kr/store/display/…' : 'https://www.coupang.com/vp/products/…';
    return (CS.tab === 'bulk' ? '<textarea class="ta" id="urls" data-testid="collect-urls" rows="' + (rows || 4) + '" aria-label="상품 목록 주소(여러 줄)" placeholder="' + esc(ph) + '" aria-describedby="url-err">' + esc(CS.text) + '</textarea>' : '<input class="inp" id="urls" data-testid="collect-urls" aria-label="상품 주소 하나" placeholder="' + esc(ph) + '" value="' + esc(CS.single) + '" aria-describedby="url-err">') +
      '<div class="err-text" id="url-err" aria-live="polite">' + CS.errors.map(esc).join('<br>') + '</div>' +
      '<div class="head-row center mt12"><p class="meta num"><span id="line-count">' + (CS.tab === 'bulk' ? n + '줄 입력 · 최대 50줄' : '상품 주소 1개') + '</span> · 선택한 도매처 주소만 수집합니다</p>' + (startBtn || '') + '</div>';
  }
  function tabsHtml() { return '<div class="tabs" role="tablist" aria-label="수집 방식">' + [['bulk', '대량 수집'], ['single', '개별 수집']].map(function (t) { return '<button type="button" class="tab" role="tab" aria-selected="' + (CS.tab === t[0]) + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>'; }
  function drawCollect(pg, tick) {
    if (tick && $('#res-zone', pg)) { $('#res-zone', pg).innerHTML = resultsZone(); $('#prog-zone', pg).innerHTML = progressBlock(); bindResults(pg); var sb = $('[data-testid=collect-start]', pg); if (sb) { sb.disabled = CS.running; sb.textContent = CS.running ? '수집 중…' : '수집 시작'; } return; }
    var startBtn = A.btn(CS.running ? '수집 중…' : '수집 시작', { variant: 'primary', testid: 'collect-start', disabled: CS.running });
    var hist = A.btn('수집 이력', { variant: 'outline', href: '#/collect/history', icon: 'clock' });
    var html = head('상품 수집', hist) + '<div class="mt24">' + tabsHtml() + '</div>' +
      '<div class="mt24">' + chipsHtml() + '</div>' +
      '<div class="mt16">' + inputHtml(3, startBtn) + '</div>' +
      '<div id="prog-zone">' + progressBlock() + '</div><div id="res-zone">' + resultsZone() + '</div>';
    pg.innerHTML = html;
    on(pg, '[data-tab]', 'click', function (e, b) { CS.tab = b.getAttribute('data-tab'); CS.errors = []; drawCollect(pg); });
    on(pg, '[data-src]', 'click', function (e, b) { var s = b.getAttribute('data-src'), i = CS.srcs.indexOf(s); if (i >= 0) CS.srcs.splice(i, 1); else CS.srcs.push(s); b.setAttribute('aria-pressed', i < 0); });
    var ta = $('#urls', pg);
    ta.addEventListener('input', function () {
      if (CS.tab === 'bulk') CS.text = ta.value; else CS.single = ta.value;
      if (CS.errors.length) { CS.errors = []; $('#url-err', pg).innerHTML = ''; }
      var n = ta.value.split('\n').filter(function (s) { return s.trim(); }).length;
      $('#line-count', pg).textContent = CS.tab === 'bulk' ? n + '줄 입력 · 최대 50줄' : '상품 주소 1개';
    });
    if (CS.tab === 'single') ta.addEventListener('keydown', function (e) { if (e.key === 'Enter') collectStart(pg); });
    $('[data-testid=collect-start]', pg).addEventListener('click', function () { collectStart(pg); });
    bindResults(pg);
  }
  function resultsZone() {
    return '<div class="head-row center mt24"><h2 class="h2">결과 미리보기' + (CS.results.length ? ' <span class="muted num" style="font-weight:400">' + CS.results.length + '건</span>' : '') + '</h2>' + resultActions() + '</div>' + resultList();
  }
  function bindResults(pg) {
    var zone = $('#res-zone', pg);
    on(zone, '[data-act=sel-all] ', 'change', function (e, inp) { CS.results.forEach(function (r) { if (!r.saved) r.checked = inp.checked; }); drawCollect(pg, true); });
    on(zone, '[data-act=sel-one]', 'change', function (e, inp) { var id = inp.closest('[data-rid]').getAttribute('data-rid'); CS.results.forEach(function (r) { if (r.id === id) r.checked = inp.checked; }); drawCollect(pg, true); });
    on(zone, '[data-act=open-res]', 'click', function (e, b) { collectDrawer(b.closest('[data-rid]').getAttribute('data-rid')); });
    on(zone, '.crow[data-rid]', 'click', function (e, tr) { if (e.target.closest('label,input,button')) return; collectDrawer(tr.getAttribute('data-rid')); });
    var sv = $('[data-testid=collect-save]', zone); if (sv) sv.addEventListener('click', function () { saveResults(pg); });
    var dl = $('[data-testid=collect-delete]', zone); if (dl) dl.addEventListener('click', function () { deleteResults(pg); });
  }
  A.route(/^\/collect$/, function () { page('collect', '상품 수집', '', function (pg) { drawCollect(pg); }); });

  /* ---------------- U2b 저장 대기 ---------------- */
  A.route(/^\/collect\/queue$/, function () {
    var rows = db.queue.map(function (id) {
      var c = COLLECTED[id];
      return '<div class="erow" data-qid="' + id + '"><img class="eimg" src="' + IMG_OF(id) + '" alt="" data-testid="row-thumb"><div class="ebody"><div class="et">' + esc(c.name) + '</div><div class="em1">' + c.src + ' · ' + esc(c.cat) + ' · 수집 2026.12.21 09:0' + (id === 'P-3003' || id === 'P-3004' ? '9' : '5') + '</div><div class="em2">원가 ' + won(c.cost) + ' · 옵션 ' + c.opts.length + '개</div></div><div class="eside">' + A.badge('대기', 'idle') + A.btn('저장', { variant: 'outline', act: 'q-save' }) + '</div></div>';
    });
    page('queue', '저장 대기', head('저장 대기', A.btn('전체 저장', { variant: 'primary', act: 'q-all', testid: 'page-primary', disabled: !db.queue.length })) + '<p class="meta mt8">수집했지만 아직 상품 관리에 저장하지 않은 상품입니다.</p>' +
      '<div class="elist" data-testid="queue-list">' + (rows.length ? rows.join('') : '<div class="empty">저장 대기 상품이 없습니다 · <a class="tlink" href="#/collect">상품 수집으로 가기</a></div>') + '</div>',
      function (pg) {
        function saveIds(ids) {
          ids.forEach(function (id) { var c = COLLECTED[id]; if (!prod(id)) db.products.unshift({ id: c.id, name: c.name, src: c.src, cost: c.cost, price: null, stock: c.opts.reduce(function (s, o) { return s + o[2]; }, 0), cat: c.cat, mk: { ss: null, st: null, gm: null }, opts: c.opts.map(function (o) { return o.slice(); }), created: A.today, img: IMG_OF(c.id), policy: null }); });
          db.queue = db.queue.filter(function (q) { return ids.indexOf(q) < 0; }); A.save();
          A.toast(ids.length + '개 상품을 상품 관리에 저장했습니다'); A.render();
        }
        on(pg, '[data-act=q-save]', 'click', function (e, b) { saveIds([b.closest('[data-qid]').getAttribute('data-qid')]); });
        var all = $('[data-act=q-all]', pg); if (all) all.addEventListener('click', function () { saveIds(db.queue.slice()); });
      });
  });

  /* ---------------- U3 수집 이력 ---------------- */
  var histQ = '', histSort = 'new';
  A.route(/^\/collect\/history$/, function () {
    var list = db.collectJobs.filter(function (c) { return !histQ || (c.title + c.src + c.id).indexOf(histQ) >= 0; });
    if (histSort === 'name') list = list.slice().sort(function (a, b) { return a.title.localeCompare(b.title, 'ko'); });
    if (histSort === 'count') list = list.slice().sort(function (a, b) { return b.got - a.got; });
    var rows = list.map(function (c) {
      return '<div class="erow" data-cid="' + c.id + '"><img class="eimg" src="' + c.img + '" alt="" data-testid="row-thumb"><div class="ebody"><div class="et">' + esc(c.title) + '</div><div class="em1">' + c.at + ' · ' + c.src + ' · ' + c.mode + (c.note ? ' · ' + esc(c.note) : '') + '</div><div class="em2">' + c.got + '/' + c.total + '건 수집</div></div><div class="eside">' + A.badge(c.status, c.status === '완료' ? 'ok' : c.status === '일부 실패' ? 'bad' : 'idle') + '<button type="button" class="btn plain icon" aria-label="' + esc(c.title) + ' 더 보기" aria-haspopup="menu" aria-expanded="false" data-act="more">' + A.icon('dots') + '</button></div></div>';
    });
    page('collect', '수집 이력', '<h1>수집 이력</h1><div class="toolbar" style="margin-top:16px"><div class="search">' + A.icon('search') + '<input class="inp" type="search" data-testid="list-search" placeholder="작업 이름·도매처 검색" aria-label="수집 이력 검색" value="' + esc(histQ) + '"></div>' + A.select([['new', '최근 순'], ['name', '이름 순'], ['count', '수집 건수 순']], histSort, ' id="hsort" aria-label="정렬" style="width:168px"') + '<span style="flex:1"></span>' + A.btn('새 수집', { variant: 'primary', href: '#/collect', testid: 'page-primary' }) + '</div>' +
      '<div class="elist">' + (rows.length ? rows.join('') : '<div class="empty">「' + esc(histQ) + '」 검색 결과가 없습니다 · <button type="button" class="tlink" data-act="clear">검색어 지우기</button></div>') + '</div>',
      function (pg) {
        var s = $('[data-testid=list-search]', pg);
        s.addEventListener('input', function () { histQ = s.value.trim(); var pos = s.selectionStart; A.render(); var n = $('[data-testid=list-search]'); n.focus(); n.setSelectionRange(pos, pos); });
        $('#hsort', pg).addEventListener('change', function (e) { histSort = e.target.value; A.render(); });
        var cl = $('[data-act=clear]', pg); if (cl) cl.addEventListener('click', function () { histQ = ''; A.render(); });
        on(pg, '[data-act=more]', 'click', function (e, b) {
          var id = b.closest('[data-cid]').getAttribute('data-cid');
          A.openMenu(b, [{ label: '다시 수집', icon: 'refresh', onClick: function () {
            var c = db.collectJobs.filter(function (x) { return x.id === id; })[0];
            var nj = { id: 'C-0' + (109 + db.collectJobs.length - 6), title: c.title + ' (다시 수집)', at: A.now(), src: c.src, mode: c.mode, got: 0, total: c.total, status: '진행 중', img: c.img, note: '' };
            db.collectJobs.unshift(nj); A.save(); A.render(); A.toast('「' + c.title + '」을 다시 수집합니다');
            setTimeout(function () { nj.status = '완료'; nj.got = c.got; nj.note = '변경 없음 ' + Math.max(0, c.got - 2) + '건 · 가격 변동 2건'; A.save(); if (location.hash === '#/collect/history') A.render(); }, 1500);
          } }, { label: '수집 화면 열기', icon: 'collect', href: '#/collect' }], 'right');
        });
      });
  });

  /* ---------------- U4 상품 관리 ---------------- */
  var PS = { q: '', sort: 'new', st: 'all', sel: [] };
  function snapshot(ids) { return ids.map(function (id) { return JSON.parse(JSON.stringify(prod(id))); }); }
  function restore(snap) { snap.forEach(function (s) { for (var i = 0; i < db.products.length; i++) if (db.products[i].id === s.id) db.products[i] = s; }); A.save(); A.render(); A.toast('적용 전으로 되돌렸습니다'); }
  function selProducts() { return PS.sel.map(prod).filter(Boolean); }
  function prevTable(heads, rows) { return A.table(heads, rows); }
  function bulkEdit() {
    var ps = selProducts();
    function applyName(n, f) {
      var out = n;
      if (f.find) out = out.split(f.find).join(f.rep);
      if (f.trim) out = out.replace(/\s+/g, ' ').trim();
      return f.pre + out + f.post;
    }
    function read(m) { return { pre: $('#b-pre', m).value, post: $('#b-post', m).value, find: $('#b-find', m).value, rep: $('#b-rep', m).value, trim: $('#b-trim', m).checked, cat: $('#b-cat', m).value }; }
    function prev(m) { var f = read(m); $('#b-prev', m).innerHTML = prevTable(['상품', '적용 전', '적용 후', '카테고리'], ps.map(function (p) { return '<tr><td class="mut">' + p.id + '</td><td style="white-space:normal">' + esc(p.name) + '</td><td style="white-space:normal"><b>' + esc(applyName(p.name, f)) + '</b></td><td class="mut">' + esc(f.cat || p.cat) + '</td></tr>'; })); }
    A.modal({ title: '일괄 가공 · ' + ps.length + '개 상품', desc: '적용 전후를 확인한 뒤 적용합니다. 적용 후 알림의 [되돌리기]로 원래대로 돌릴 수 있습니다.', wide: true, ok: ps.length + '개에 적용', okId: 'bulk-apply',
      body: '<div class="grid2"><div class="field"><label class="label" for="b-pre">앞에 붙일 문구</label><input class="inp" id="b-pre" data-testid="bulk-prefix" placeholder="예: [당일출고] "></div><div class="field"><label class="label" for="b-post">뒤에 붙일 문구</label><input class="inp" id="b-post" placeholder="예:  무료배송"></div>' +
        '<div class="field"><label class="label" for="b-find">찾을 문구</label><input class="inp" id="b-find" placeholder="예: 대용량"></div><div class="field"><label class="label" for="b-rep">바꿀 문구</label><input class="inp" id="b-rep" placeholder="비우면 삭제"></div>' +
        '<div class="field"><label class="label" for="b-cat">저장 카테고리 변경</label>' + A.select([['', '바꾸지 않음'], ['주방용품>조리도구', '주방용품>조리도구'], ['생활용품>세탁·수납', '생활용품>세탁·수납'], ['뷰티>스킨케어', '뷰티>스킨케어']], '', ' id="b-cat"') + '</div><div class="field" style="justify-content:flex-end">' + A.check({ label: '연속 공백 정리', checked: true, attrs: ' id="b-trim"' }) + '</div></div>' +
        '<h3 class="h2 mt24">미리보기</h3><div id="b-prev" class="mt8"></div>',
      onOpen: function (m) { prev(m); $$('input,select', m).forEach(function (i) { i.addEventListener('input', function () { prev(m); }); i.addEventListener('change', function () { prev(m); }); }); },
      onOk: function (m) {
        var f = read(m), snap = snapshot(PS.sel);
        ps.forEach(function (p) { p.name = applyName(p.name, f); if (f.cat) p.cat = f.cat; });
        A.save(); A.render(); A.toast(ps.length + '개 상품명을 가공했습니다', function () { restore(snap); });
      } });
  }
  function applyPolicy() {
    var ps = selProducts();
    function prev(m) {
      var po = pol($('[data-testid=policy-select]', m).value);
      $('#p-prev', m).innerHTML = prevTable(['상품', { t: '원가', cls: 'r' }, { t: '현재 판매가', cls: 'r' }, { t: '예상 판매가', cls: 'r' }, { t: '예상 마진', cls: 'r' }], ps.map(function (p) { var c = calc(po, p.cost, 'ss'); return '<tr><td>' + esc(p.name.length > 22 ? p.name.slice(0, 22) + '…' : p.name) + '</td><td class="r">' + won(p.cost) + '</td><td class="r mut">' + won(p.price) + '</td><td class="r"><b>' + won(c.sale) + '</b></td><td class="r">' + won(c.margin) + ' · ' + A.pct(c.rate) + '</td></tr>'; }));
      $('#p-note', m).textContent = '스마트스토어 기준 · 수수료 ' + po.fee.ss + '% · ' + (po.ship === 'free' ? '무료배송(배송비 ' + won(po.shipFee) + ' 포함)' : '배송비 별도');
    }
    A.modal({ title: '판매정책 적용 · ' + ps.length + '개 상품', desc: '정책을 고르면 마켓별 예상 판매가·마진을 계산합니다.', wide: true, ok: '적용', okId: 'policy-apply-confirm',
      body: '<div class="field"><label class="label" for="p-sel">판매정책</label>' + A.select(db.policies.map(function (p) { return [p.id, p.name]; }), 'POL-01', ' id="p-sel" data-testid="policy-select"') + '</div><p class="meta mt8" id="p-note"></p><div id="p-prev" class="mt16"></div>',
      onOpen: function (m) { prev(m); $('#p-sel', m).addEventListener('change', function () { prev(m); }); },
      onOk: function (m) {
        var po = pol($('#p-sel', m).value), snap = snapshot(PS.sel);
        ps.forEach(function (p) { p.price = calc(po, p.cost, 'ss').sale; p.policy = po.id; });
        A.save(); A.render(); A.toast('「' + po.name + '」을 ' + ps.length + '개 상품에 적용했습니다', function () { restore(snap); });
      } });
  }
  function bulkPrice() {
    var ps = selProducts();
    A.modal({ title: '가격·재고 일괄 수정 · ' + ps.length + '개 상품', ok: '적용', okId: 'price-apply',
      body: '<div class="grid2"><div class="field"><label class="label" for="bp-mode">판매가</label>' + A.select([['keep', '유지'], ['up', '% 인상'], ['down', '% 인하']], 'keep', ' id="bp-mode"') + '</div><div class="field"><label class="label" for="bp-val">비율(%)</label><div class="suffix"><input class="inp" id="bp-val" inputmode="numeric" value="5"><span class="unit">%</span></div></div>' +
        '<div class="field"><label class="label" for="bs-mode">재고</label>' + A.select([['keep', '유지'], ['set', '수량 지정']], 'keep', ' id="bs-mode"') + '</div><div class="field"><label class="label" for="bs-val">수량</label><div class="suffix"><input class="inp" id="bs-val" inputmode="numeric" value="100"><span class="unit">개</span></div></div></div>',
      onOk: function (m) {
        var snap = snapshot(PS.sel), pm = $('#bp-mode', m).value, pv = +$('#bp-val', m).value || 0, sm = $('#bs-mode', m).value, sv = +$('#bs-val', m).value || 0;
        ps.forEach(function (p) { if (p.price && pm !== 'keep') p.price = ceil100(p.price * (1 + (pm === 'up' ? pv : -pv) / 100)); if (sm === 'set') p.stock = sv; });
        A.save(); A.render(); A.toast(ps.length + '개 상품의 가격·재고를 수정했습니다', function () { restore(snap); });
      } });
  }
  function bulkDelete() {
    var ps = selProducts();
    A.modal({ title: ps.length + '개 상품을 삭제할까요?', desc: '마켓에 판매중인 상품은 삭제 후 판매중지 전송이 필요합니다. 삭제 직후 알림의 [되돌리기]로 복구할 수 있습니다.', ok: '삭제', danger: true, okId: 'delete-confirm',
      onOk: function () {
        var snapAll = JSON.parse(JSON.stringify(db.products));
        db.products = db.products.filter(function (p) { return PS.sel.indexOf(p.id) < 0; }); PS.sel = []; A.save(); A.render();
        A.toast(ps.length + '개 상품을 삭제했습니다', function () { db.products = snapAll; A.save(); A.render(); });
      } });
  }
  function sendModal(ids) {
    var ps = ids.map(prod).filter(Boolean);
    function polFor(p) { return pol(p.policy || 'POL-01') || db.policies[0]; }
    function body(mks) {
      var bw = []; ps.forEach(function (p) { bannedIn(p.name).forEach(function (b) { bw.push({ p: p, b: b }); }); });
      var banned = bw.length ? '<div class="notice mt16" data-testid="banned-line">' + A.icon('alert') + '<span>금지어 ' + bw.length + '건 검출 — ' + bw.map(function (x) { return x.p.id + ' 상품명 「' + esc(x.b.w) + '」 → 전송 시 ' + (x.b.act === '삭제' ? '삭제' : '「' + esc(x.b.rep) + '」로 치환'); }).join(', ') + '</span></div>' : '<div class="notice calm mt16" data-testid="banned-line">' + A.icon('check') + '<span>금지어 검출 없음</span></div>';
      var table = '<div class="mt16">' + A.table(['상품'].concat(mks.map(function (mk) { return { t: MK[mk].name + '<br><span class="small">판매가 · 마진</span>', cls: 'r' }; })), ps.map(function (p) { return '<tr><td>' + prodCell(p) + '</td>' + mks.map(function (mk) { var c = calc(polFor(p), p.cost, mk); return '<td class="r">' + won(c.sale) + '<br><span class="small muted">' + won(c.margin) + '</span></td>'; }).join('') + '</tr>'; })) + '</div>';
      return banned + '<div data-testid="send-preview">' + (mks.length ? table : '<div class="empty">마켓을 하나 이상 고르세요.</div>') + '</div>';
    }
    function mksOf(m) { return $$('[name=mk]:checked', m).map(function (i) { return i.value; }); }
    A.modal({ title: '마켓 전송 · ' + ps.length + '개 상품', desc: '전송 전 마켓별 예상 판매가·마진과 금지어를 확인합니다. 정책이 없는 상품은 「기본 마진 25%」로 계산합니다.', wide: true, ok: '전송 시작', okId: 'send-confirm', hint: '전송은 작업 대기열에서 차례로 처리됩니다',
      body: '<div class="grid2"><fieldset style="border:0;margin:0;padding:0"><legend class="label">마켓</legend><div class="mt8">' + MARKETS.map(function (m) { return '<div>' + A.check({ name: 'mk', value: m.key, checked: true, label: m.name }) + '</div>'; }).join('') + '</div></fieldset>' +
        '<fieldset style="border:0;margin:0;padding:0"><legend class="label">전송 종류</legend><div class="mt8">' + ['신규 등록', '정보 수정', '가격·재고 수정', '판매중지'].map(function (k, i) { return '<div>' + A.check({ radio: true, name: 'kind', value: k, checked: i === 0, label: k }) + '</div>'; }).join('') + '</div></fieldset></div><div id="s-body">' + body(MARKETS.map(function (x) { return x.key; })) + '</div>',
      onOpen: function (m) { $$('[name=mk]', m).forEach(function (i) { i.addEventListener('change', function () { $('#s-body', m).innerHTML = body(mksOf(m)); $('[data-testid=send-confirm]', m).disabled = !mksOf(m).length; }); }); },
      onOk: function (m) {
        var mks = mksOf(m); if (!mks.length) return false;
        var kind = $('[name=kind]:checked', m).value;
        var n = 413; db.jobs.forEach(function (j) { var k = +j.id.slice(2); if (k >= n) n = k + 1; });
        var id = 'J-0' + n, results = [];
        ps.forEach(function (p) { mks.forEach(function (mk) { var fail = mk === 'st' && kind !== '판매중지' && /세탁·수납/.test(p.cat); results.push({ pid: p.id, mk: mk, ok: !fail, code: fail ? 'E-CATEGORY-MAP' : null }); }); });
        db.jobs.unshift({ id: id, at: A.now(), kind: kind, mks: mks, pids: ps.map(function (p) { return p.id; }), status: '진행 중', finishAt: Date.now() + 2000, results: results, isNew: true });
        A.save(); A.go('#/transfer/' + id);
      } });
  }
  A.route(/^\/products$/, function () {
    var list = db.products.filter(function (p) {
      if (PS.q && (p.name + p.id).toLowerCase().indexOf(PS.q.toLowerCase()) < 0) return false;
      var s = mstatus(p)[0];
      if (PS.st === 'on' && s.indexOf('판매중') < 0) return false;
      if (PS.st === 'none' && s !== '미전송') return false;
      if (PS.st === 'fail' && s.indexOf('실패') < 0) return false;
      if (PS.st === 'stop' && s !== '판매중지') return false;
      return true;
    });
    if (PS.sort === 'name') list = list.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ko'); });
    if (PS.sort === 'margin') list = list.slice().sort(function (a, b) { return ((marginOf(b) || { rate: -1 }).rate) - ((marginOf(a) || { rate: -1 }).rate); });
    if (PS.sort === 'price') list = list.slice().sort(function (a, b) { return (a.price || 1e9) - (b.price || 1e9); });
    PS.sel = PS.sel.filter(function (id) { return prod(id); });
    var allSel = list.length && list.every(function (p) { return PS.sel.indexOf(p.id) >= 0; });
    var someSel = PS.sel.length && !allSel;
    var rows = list.map(function (p) {
      var ms = mstatus(p), mg = marginOf(p), sel = PS.sel.indexOf(p.id) >= 0;
      return '<tr data-href="#/products/' + p.id + '" class="' + (sel ? 'is-sel' : '') + '"><td class="chk">' + A.check({ testid: 'row-check-' + p.id, aria: p.name + ' 선택', checked: sel, attrs: ' data-id="' + p.id + '"' }) + '</td><td>' + prodCell(p, '#/products/' + p.id) + '</td><td>' + p.src + '</td><td class="r">' + won(p.cost) + '</td><td class="r">' + won(p.price) + '</td><td class="r">' + (mg ? won(mg.won) + '<span class="mut"> · ' + A.pct(mg.rate) + '</span>' : '<span class="mut">정책 미적용</span>') + '</td><td class="r">' + (p.stock ? A.n(p.stock) : '<span style="color:var(--bad)">품절</span>') + '</td><td><span class="badge ' + ms[1] + '" data-testid="market-status-' + p.id + '">' + ms[0] + '</span></td></tr>';
    });
    var bar = PS.sel.length ?
      '<div class="selbar" role="toolbar" aria-label="선택한 상품 작업"><span class="cnt" data-testid="selection-count">' + PS.sel.length + '개 선택</span>' + A.btn('선택 해제', { variant: 'plain', act: 'clear-sel' }) + '<span class="grow"></span>' + A.btn('일괄 가공', { variant: 'outline', testid: 'bulk-edit' }) + A.btn('정책 적용', { variant: 'outline', testid: 'apply-policy' }) + A.btn('가격·재고 수정', { variant: 'outline', testid: 'bulk-price' }) + A.btn('선택 삭제', { variant: 'outline', testid: 'bulk-delete' }) + A.btn('마켓 전송', { variant: 'primary', testid: 'send-markets', icon: 'send' }) + '</div>' :
      '<div class="toolbar"><div class="search">' + A.icon('search') + '<input class="inp" type="search" data-testid="list-search" placeholder="상품명·상품 ID 검색" aria-label="상품 검색" value="' + esc(PS.q) + '"></div>' + A.select([['new', '최근 수집순'], ['name', '상품명순'], ['margin', '마진율 높은순'], ['price', '판매가 낮은순']], PS.sort, ' id="psort" aria-label="정렬"') + A.select([['all', '마켓 상태 전체'], ['on', '판매중'], ['none', '미전송'], ['fail', '전송 실패'], ['stop', '판매중지']], PS.st, ' id="pst" aria-label="마켓 상태"') + '<span class="meta num" style="margin-left:auto">' + list.length + '개 상품</span></div>';
    page('products', '상품 관리', head('상품 관리', A.btn('상품 수집', { variant: 'primary', href: '#/collect', testid: 'page-primary' })) + bar +
      '<div class="mt16">' + (rows.length ? A.table([{ t: A.check({ testid: 'products-select-all', aria: '보이는 상품 전체 선택', checked: allSel, attrs: ' data-act="all"' + (someSel ? ' data-ind="1"' : '') }), cls: 'chk' }, '상품', '도매처', { t: '원가', cls: 'r' }, { t: '판매가', cls: 'r' }, { t: '마진', cls: 'r' }, { t: '재고', cls: 'r' }, '마켓 상태'], rows, ' data-testid="product-table"') : '<table class="tbl" data-testid="product-table" hidden></table><div class="empty">「' + esc(PS.q) + '」 검색 결과가 없습니다 · <button type="button" class="tlink" data-act="clear-q">검색어 지우기</button></div>') + '</div>',
      function (pg) {
        rowNav(pg);
        var ind = $('[data-ind]', pg); if (ind) ind.indeterminate = true;
        on(pg, 'input[data-id]', 'change', function (e, i) { var id = i.getAttribute('data-id'); if (i.checked) PS.sel.push(id); else PS.sel = PS.sel.filter(function (x) { return x !== id; }); A.render(); });
        on(pg, '[data-act=all]', 'change', function (e, i) { PS.sel = i.checked ? list.map(function (p) { return p.id; }) : []; A.render(); });
        on(pg, '[data-act=clear-sel]', 'click', function () { PS.sel = []; A.render(); });
        on(pg, '[data-act=clear-q]', 'click', function () { PS.q = ''; A.render(); });
        var s = $('[data-testid=list-search]', pg);
        if (s) s.addEventListener('input', function () { PS.q = s.value; var pos = s.selectionStart; A.render(); var n = $('[data-testid=list-search]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
        var so = $('#psort', pg); if (so) so.addEventListener('change', function () { PS.sort = so.value; A.render(); });
        var st = $('#pst', pg); if (st) st.addEventListener('change', function () { PS.st = st.value; A.render(); });
        var map = { 'bulk-edit': bulkEdit, 'apply-policy': applyPolicy, 'bulk-price': bulkPrice, 'bulk-delete': bulkDelete, 'send-markets': function () { sendModal(PS.sel.slice()); } };
        Object.keys(map).forEach(function (k) { var b = $('[data-testid=' + k + ']', pg); if (b) b.addEventListener('click', map[k]); });
      });
    // 렌더 뒤 window.scrollTo(0,0)을 피하려고 선택 변경 시 위치 유지
  });

  /* ---------------- 클릭수 데이터 ---------------- */
  function rnd(seed) { var x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); }
  var CLK = { 'P-2041': [418, 4.7], 'P-2043': [296, 3.9], 'P-2047': [241, 5.2], 'P-2051': [207, 4.1], 'P-2054': [188, 3.3], 'P-2049': [164, 4.4], 'P-2053': [139, 2.9], 'P-2042': [127, 3.6], 'P-2046': [96, 2.4], 'P-2044': [83, 1.9], 'P-2055': [71, 3.1], 'P-2052': [44, 2.2] };
  function clickData(pid, days, mk, offset) {
    var b = CLK[pid]; if (!b) return { imp: 0, clk: 0, series: [] };
    var pr = prod(pid); var mks = mk === 'all' ? MARKETS.map(function (m) { return m.key; }) : [mk];
    var share = { ss: .52, st: .27, gm: .21, au: .12, lo: .1, ts: .08 };
    var imp = 0, clk = 0, series = [];
    for (var d = 0; d < days; d++) {
      var day = d + (offset || 0), dayImp = 0, dayClk = 0;
      mks.forEach(function (m) { if (pr && pr.mk[m] !== 'on' && pr.mk[m] !== 'fail') return; var i = Math.round(b[0] * share[m] * (0.78 + rnd(day * 31 + pid.charCodeAt(5) + m.length) * 0.5)); dayImp += i; dayClk += Math.round(i * b[1] / 100 * (0.8 + rnd(day * 17 + pid.charCodeAt(4)) * 0.4)); });
      imp += dayImp; clk += dayClk; series.push(dayClk);
    }
    return { imp: imp, clk: clk, series: series };
  }
  var CL = { days: 30, mk: 'all' };

  /* ---------------- U5 상품 편집 ---------------- */
  var editTab = 'basic';
  A.route(/^\/products\/(P-\d+)$/, function (id) {
    var p = prod(id);
    if (!p) { page('products', '상품', '<a class="back" href="#/products" data-testid="back-link">' + A.icon('chevLeft') + '상품 관리</a><h1 class="mt16">삭제된 상품입니다</h1><p class="meta mt8">' + esc(id) + ' 상품은 목록에서 삭제되었습니다.</p>'); return; }
    var ms = mstatus(p), cd = clickData(id, 30, 'all'), prev = clickData(id, 30, 'all', 30);
    function chg(a, b) { if (!b) return ['신규', 'idle']; var r = (a - b) / b * 100; return [(r >= 0 ? '+' : '') + A.pct(r), r >= 0 ? 'ok' : 'bad']; }
    var c1 = chg(cd.imp, prev.imp), c2 = chg(cd.clk, prev.clk), ctr = cd.imp ? cd.clk / cd.imp * 100 : 0, pctr = prev.imp ? prev.clk / prev.imp * 100 : 0;
    var jobsOf = db.jobs.filter(function (j) { return j.pids.indexOf(id) >= 0; });
    var orig = COLLECTED[id] ? COLLECTED[id].name : p.name.replace(/^\[당일출고\]\s*/, '');
    var tabs = [['basic', '기본 정보'], ['price', '가격·재고'], ['opts', '옵션'], ['img', '이미지'], ['detail', '상세'], ['sent', '전송 이력'], ['hist', '원본/가공 이력']];
    var imgsFor = id === 'P-2041' ? [p.img.indexOf('ai-before') >= 0 ? IMG_OF(id) : p.img, 'assets/img/ai-before-tumbler.webp'] : [p.img];
    if (imgsFor.indexOf(p.img) < 0) imgsFor.unshift(p.img);
    imgsFor = imgsFor.filter(function (v, i, a) { return a.indexOf(v) === i; });
    var po = pol(p.policy || 'POL-01');
    var panels = {
      basic: '<div class="srow"><div><div class="s-t">상품명</div><p class="s-d">마켓에 보이는 이름입니다. 금지어는 전송 때 자동 처리됩니다.</p></div><div class="s-ctl"><input class="inp" id="e-name" value="' + esc(p.name) + '" aria-label="상품명"></div></div>' +
        '<div class="srow"><div><div class="s-t">저장 카테고리</div><p class="s-d">마켓별 카테고리는 이 값에 맞춰 연결됩니다.</p></div><div class="s-ctl"><input class="inp" id="e-cat" value="' + esc(p.cat) + '" aria-label="저장 카테고리"><dl class="dl small" style="grid-template-columns:120px 1fr"><dt>스마트스토어</dt><dd>생활/건강 > ' + esc(p.cat.split('>').pop()) + '</dd><dt>11번가</dt><dd>' + (/세탁·수납/.test(p.cat) ? '<span style="color:var(--bad)">연결 안 됨</span>' : '생활·주방 > ' + esc(p.cat.split('>').pop())) + '</dd><dt>지마켓</dt><dd>홈·리빙 > ' + esc(p.cat.split('>').pop()) + '</dd></dl></div></div>' +
        '<div class="srow"><div><div class="s-t">도매처</div><p class="s-d">수집한 곳과 원본 주소</p></div><div class="s-ctl"><span>' + p.src + ' · 수집 ' + p.created + '</span></div></div>',
      price: '<div class="srow"><div><div class="s-t">판매가</div><p class="s-d">원가 ' + won(p.cost) + ' · 적용 정책 「' + esc(po.name) + '」</p></div><div class="s-ctl"><div class="suffix"><input class="inp" id="e-price" inputmode="numeric" value="' + (p.price || '') + '" aria-label="판매가" placeholder="정책 미적용"><span class="unit">원</span></div><p class="meta" id="e-margin"></p></div></div>' +
        '<div class="srow"><div><div class="s-t">재고</div><p class="s-d">옵션이 있으면 옵션 재고의 합으로 마켓에 보냅니다.</p></div><div class="s-ctl"><div class="suffix"><input class="inp" id="e-stock" inputmode="numeric" value="' + p.stock + '" aria-label="재고"><span class="unit">개</span></div></div></div>',
      opts: '<div class="head-row center mt24"><h3 class="h2">옵션 <span class="muted" style="font-weight:400" id="opt-n">' + p.opts.length + '개</span></h3>' + A.btn('옵션 추가', { variant: 'outline', icon: 'plus', act: 'opt-add' }) + '</div><div class="mt8" id="opt-zone"></div>',
      img: '<div class="srow"><div><div class="s-t">대표 이미지</div><p class="s-d">마켓 썸네일로 쓰입니다. 1:1 정사각을 권장합니다.</p></div><div class="s-ctl"><div class="thumbs" role="group" aria-label="대표 이미지 선택">' + imgsFor.map(function (src, i) { return '<button type="button" aria-pressed="' + (src === p.img) + '" data-img="' + src + '" aria-label="이미지 ' + (i + 1) + (src === p.img ? ' (대표)' : '') + '"><img src="' + src + '" alt=""></button>'; }).join('') + '</div><p class="meta">상세 이미지 ' + (COLLECTED[id] ? COLLECTED[id].detailImgs : 6) + '장 · 저장 규칙 「' + esc(db.settings.fname) + '」 · ' + db.settings.resize + 'px 리사이즈</p></div></div>',
      detail: '<div class="srow"><div><div class="s-t">상세페이지 HTML</div><p class="s-d">템플릿의 상단·하단 문구가 앞뒤에 붙습니다.</p></div><div class="s-ctl"><textarea class="ta code" id="e-html" rows="6" aria-label="상세페이지 HTML">' + esc(p.html || '<div class="detail">\n  <h3>' + p.name + '</h3>\n  <img src="detail_01.jpg">\n  <p>도매처 상세 원문</p>\n</div>') + '</textarea></div></div>',
      sent: '<div class="mt24">' + (jobsOf.length ? A.table(['작업', '일시', '종류', '마켓별 결과'], jobsOf.map(function (j) { return '<tr data-href="#/transfer/' + j.id + '"><td><a class="rowlink" href="#/transfer/' + j.id + '">' + j.id + '</a></td><td class="mut num">' + j.at + '</td><td>' + j.kind + '</td><td>' + j.results.filter(function (r) { return r.pid === id; }).map(function (r) { return MK[r.mk].name + ' ' + A.badge(r.ok ? '성공' : r.code, r.ok ? 'ok' : 'bad'); }).join(' ') + '</td></tr>'; })) : '<div class="empty">아직 마켓에 보낸 적이 없습니다.</div>') + '</div>',
      hist: '<div class="mt24">' + A.table(['구분', '상품명', { t: '판매가', cls: 'r' }, '일시'], [
        '<tr><td>' + A.badge('원본', 'idle') + '</td><td>' + esc(orig) + '</td><td class="r mut">원가 ' + won(p.cost) + '</td><td class="mut num">' + p.created + ' 수집</td></tr>',
        '<tr><td>' + A.badge('가공본', 'idle') + '</td><td>' + esc(p.name) + '</td><td class="r">' + won(p.price) + '</td><td class="mut num">현재</td></tr>',
        '<tr><td>' + A.badge('전송본', 'ok') + '</td><td>' + esc(p.name.replace(/최저가/g, '').replace(/\s+/g, ' ').trim()) + '</td><td class="r">' + won(p.price) + '</td><td class="mut num">' + (jobsOf[0] ? jobsOf[0].at : '—') + '</td></tr>',
        '<tr><td>' + A.badge('정책', 'idle') + '</td><td>' + esc(po.name) + '</td><td class="r mut">' + (po.method === 'rate' ? '마진 ' + po.margin + '%' : '마진 ' + won(po.marginWon)) + '</td><td class="mut num">' + (p.policy ? '적용 중' : '미적용(기본값)') + '</td></tr>']) + '</div>'
    };
    page('products', p.name,
      '<a class="back" href="#/products" data-testid="back-link">' + A.icon('chevLeft') + '상품 관리</a>' +
      '<div class="head-row mt16" style="align-items:flex-end"><div class="dhead"><img src="' + p.img + '" alt="' + esc(p.name) + '" data-testid="detail-thumb" id="dthumb"><div><div class="dh-t"><h1>' + esc(p.name) + '</h1><span class="badge ' + ms[1] + '" data-testid="status-badge">' + ms[0] + '</span></div><p class="meta mt8">' + p.id + ' · ' + p.src + ' · 원가 ' + won(p.cost) + ' · 수집 ' + p.created + '</p></div></div>' +
      '<div class="btns">' + A.btn('AI 이미지 편집', { variant: 'outline', icon: 'sparkle', testid: 'ai-edit' }) + A.btn('저장', { variant: 'primary', testid: 'product-save' }) + '</div></div>' +
      '<div class="stats three mt32">' + A.stat({ title: '노출 · 30일', value: A.n(cd.imp), badge: c1[0], tone: c1[1], note: '이전 30일 대비' }) + A.stat({ title: '클릭 · 30일', value: A.n(cd.clk), badge: c2[0], tone: c2[1], note: '이전 30일 대비' }) + A.stat({ title: '클릭률', value: A.pct(ctr), badge: (ctr - pctr >= 0 ? '+' : '') + (Math.round((ctr - pctr) * 10) / 10).toFixed(1) + '%p', tone: ctr >= pctr ? 'ok' : 'bad', note: '마켓 3곳 합계' }) + '</div>' +
      '<div class="tabs mt48" role="tablist" aria-label="상품 편집">' + tabs.map(function (t) { return '<button type="button" class="tab" role="tab" id="tab-' + t[0] + '" aria-controls="tp-' + t[0] + '" aria-selected="' + (editTab === t[0]) + '" data-etab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      tabs.map(function (t) { return '<section role="tabpanel" id="tp-' + t[0] + '" aria-labelledby="tab-' + t[0] + '"' + (editTab === t[0] ? '' : ' hidden') + '>' + panels[t[0]] + '</section>'; }).join(''),
      function (pg) {
        rowNav(pg);
        var draftImg = p.img, opts = p.opts.map(function (o) { return o.slice(); });
        function drawOpts() {
          $('#opt-n', pg).textContent = opts.length + '개';
          $('#opt-zone', pg).innerHTML = opts.length ? A.table(['옵션명', { t: '추가금', cls: 'r' }, { t: '재고', cls: 'r' }, ''], opts.map(function (o, i) { return '<tr><td style="min-width:200px"><input class="inp" data-o="' + i + '" data-f="0" value="' + esc(o[0]) + '" aria-label="옵션명 ' + (i + 1) + '"></td><td class="r" style="width:160px"><div class="suffix"><input class="inp" data-o="' + i + '" data-f="1" inputmode="numeric" value="' + o[1] + '" aria-label="추가금 ' + (i + 1) + '"><span class="unit">원</span></div></td><td class="r" style="width:140px"><div class="suffix"><input class="inp" data-o="' + i + '" data-f="2" inputmode="numeric" value="' + o[2] + '" aria-label="재고 ' + (i + 1) + '"><span class="unit">개</span></div></td><td class="r">' + A.btn('삭제', { variant: 'plain', attrs: ' data-odel="' + i + '"' }) + '</td></tr>'; })) : '<div class="empty">옵션이 없는 단일 상품입니다 · [옵션 추가]로 색상·사이즈를 나눌 수 있습니다.</div>';
          on(pg, '[data-o]', 'input', function (e, i) { var k = +i.getAttribute('data-o'), f = +i.getAttribute('data-f'); opts[k][f] = f ? (+i.value.replace(/[^\d]/g, '') || 0) : i.value; });
          on(pg, '[data-odel]', 'click', function (e, b) { opts.splice(+b.getAttribute('data-odel'), 1); drawOpts(); });
        }
        drawOpts();
        on(pg, '[data-act=opt-add]', 'click', function () { opts.push(['새 옵션 ' + (opts.length + 1), 0, 0]); drawOpts(); var ins = $$('[data-f="0"]', pg); ins[ins.length - 1].focus(); });
        on(pg, '[data-etab]', 'click', function (e, b) { editTab = b.getAttribute('data-etab'); $$('[data-etab]', pg).forEach(function (x) { x.setAttribute('aria-selected', x === b); }); $$('[role=tabpanel]', pg).forEach(function (s) { s.hidden = s.id !== 'tp-' + editTab; }); });
        on(pg, '[data-img]', 'click', function (e, b) { draftImg = b.getAttribute('data-img'); $$('[data-img]', pg).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); $('#dthumb', pg).src = draftImg; });
        function margin() { var v = +$('#e-price', pg).value.replace(/[^\d]/g, ''); var mg = v ? Math.round(v * (1 - MK.ss.fee / 100) - p.cost) : null; $('#e-margin', pg).textContent = mg == null ? '판매가를 넣으면 마진을 계산합니다.' : '스마트스토어 기준 마진 ' + won(mg) + ' · ' + A.pct(mg / v * 100); }
        margin(); $('#e-price', pg).addEventListener('input', margin);
        $('[data-testid=product-save]', pg).addEventListener('click', function () {
          var nm = $('#e-name', pg).value.trim();
          if (!nm) { editTab = 'basic'; A.toast('상품명을 입력해 주세요'); return; }
          p.name = nm; p.cat = $('#e-cat', pg).value.trim() || p.cat;
          var pv = +$('#e-price', pg).value.replace(/[^\d]/g, ''); p.price = pv || null;
          p.stock = +$('#e-stock', pg).value.replace(/[^\d]/g, '') || 0;
          p.opts = opts; p.img = draftImg; p.html = $('#e-html', pg).value;
          A.save(); A.render(); A.toast('상품을 저장했습니다 · 상품 관리 목록에 반영됨');
        });
        $('[data-testid=ai-edit]', pg).addEventListener('click', function () { aiModal(p, function (src) { draftImg = src; }); });
      });
  });
  function aiModal(p, setImg) {
    var before = p.id === 'P-2041' ? 'assets/img/ai-before-tumbler.webp' : p.img;
    var after = IMG_OF(p.id);
    var m = A.modal({ title: 'AI 이미지 편집', desc: '작업마다 AI 크레딧 1이 차감됩니다. 현재 크레딧 <b class="num" id="ai-cr" style="color:var(--fg)">' + db.credits + '</b>', wide: true, ok: '실행 · 크레딧 1', okId: 'ai-run',
      body: '<fieldset style="border:0;margin:0;padding:0"><legend class="label">작업</legend><div class="chips mt8">' + A.check({ name: 'ai', value: '배경 제거', checked: true, label: '배경 제거' }) + A.check({ name: 'ai', value: '1:1 규격화', checked: true, label: '1:1 규격화' }) + A.check({ name: 'ai', value: '문구 보정', label: '이미지 속 문구 보정' }) + '</div></fieldset>' +
        '<div class="ai-pair mt24"><figure><img src="' + before + '" alt="처리 전 이미지"><figcaption>처리 전 · 원본 사진</figcaption></figure><figure id="ai-after"><div class="ph">실행하면 처리한 이미지가 여기에 나옵니다</div><figcaption>처리 후</figcaption></figure></div>',
      onOk: function (mm) {
        var okb = $('[data-testid=ai-run]', mm);
        if (okb.getAttribute('data-done')) { setImg(after); p.img = after; A.save(); A.closeModal(); A.render(); A.toast('대표 이미지를 바꿨습니다'); return false; }
        var jobs = $$('[name=ai]:checked', mm).map(function (i) { return i.value; });
        if (!jobs.length) { A.toast('작업을 하나 이상 고르세요'); return false; }
        okb.disabled = true; okb.textContent = '처리 중…';
        $('#ai-after', mm).innerHTML = '<div class="ph"><div style="width:70%">' + A.progress(0, 100, '%') + '<p class="mt8">' + jobs.join(' · ') + ' 처리 중</p></div></div><figcaption>처리 후</figcaption>';
        var t0 = Date.now();
        var iv = setInterval(function () {
          var k = Math.min(1, (Date.now() - t0) / 1200);
          var bar = $('#ai-after .prog i', mm); if (bar) bar.style.width = Math.round(k * 100) + '%';
          if (k >= 1) {
            clearInterval(iv);
            var was = db.credits; db.credits = Math.max(0, db.credits - 1); A.save();
            $('#ai-cr', mm).textContent = db.credits;
            $('#ai-after', mm).innerHTML = '<img src="' + after + '" alt="처리 후 이미지" data-testid="ai-result"><figcaption>처리 후 · ' + jobs.join(' · ') + ' · <span data-testid="ai-credit">AI 크레딧 ' + was + ' → ' + db.credits + '</span></figcaption>';
            okb.disabled = false; okb.textContent = '대표 이미지로 사용'; okb.setAttribute('data-done', '1');
          }
        }, 60);
        return false;
      } });
    return m;
  }

  /* ---------------- U6 클릭수 분석 ---------------- */
  A.route(/^\/clicks$/, function () {
    var ids = Object.keys(CLK).filter(function (id) { return prod(id); });
    var rows = ids.map(function (id) { var d = clickData(id, CL.days, CL.mk), pv = clickData(id, CL.days, CL.mk, CL.days); return { id: id, d: d, pv: pv }; }).filter(function (r) { return r.d.imp; }).sort(function (a, b) { return b.d.clk - a.d.clk; });
    var imp = 0, clk = 0, pimp = 0, pclk = 0, series = [], pseries = [];
    rows.forEach(function (r) { imp += r.d.imp; clk += r.d.clk; pimp += r.pv.imp; pclk += r.pv.clk; r.d.series.forEach(function (v, i) { series[i] = (series[i] || 0) + v; }); r.pv.series.forEach(function (v, i) { pseries[i] = (pseries[i] || 0) + v; }); });
    function ch(a, b) { var r = b ? (a - b) / b * 100 : 0; return [(r >= 0 ? '+' : '') + A.pct(r), r >= 0 ? 'ok' : 'bad']; }
    var top = rows[0] ? prod(rows[0].id) : null;
    var H = 240, max = Math.max.apply(null, series.concat(pseries).concat([1])) * 1.15;
    function chartSvg(W) {
    W = Math.max(280, Math.round(W || 1000));
    function path(s) { return s.map(function (v, i) { return (i ? 'L' : 'M') + (40 + i * (W - 60) / Math.max(1, s.length - 1)).toFixed(1) + ' ' + (H - 28 - v / max * (H - 48)).toFixed(1); }).join(' '); }
    var grid = [0, .25, .5, .75, 1].map(function (g) { var y = (H - 28 - g * (H - 48)).toFixed(1); return '<line x1="40" x2="' + (W - 20) + '" y1="' + y + '" y2="' + y + '" stroke="rgb(9 9 11 / .05)"/><text x="32" y="' + (+y + 4) + '" text-anchor="end" font-size="12" fill="#71717b">' + Math.round(max * g) + '</text>'; }).join('');
    var lbl = [0, Math.floor(series.length / 2), series.length - 1].map(function (i, k) { var d = new Date(2026, 11, 21 - (series.length - 1 - i)); return '<text x="' + (40 + i * (W - 60) / Math.max(1, series.length - 1)) + '" y="' + (H - 6) + '" text-anchor="' + ['start', 'middle', 'end'][k] + '" font-size="12" fill="#71717b">' + '2026.' + A.pad(d.getMonth() + 1) + '.' + A.pad(d.getDate()) + '</text>'; }).join('');
    return '<svg class="chart" data-testid="clicks-chart" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="일별 클릭 추이: 이번 기간 합계 ' + A.n(clk) + '회, 이전 기간 ' + A.n(pclk) + '회">' + grid + lbl + '<path d="' + path(pseries) + '" fill="none" stroke="#a1a1aa" stroke-width="1.5"/><path d="' + path(series) + '" fill="none" stroke="#09090b" stroke-width="2"/></svg>';
    }
    var c1 = ch(imp, pimp), c2 = ch(clk, pclk), ctr = imp ? clk / imp * 100 : 0, pctr = pimp ? pclk / pimp * 100 : 0;
    page('clicks', '클릭수 분석', '<div class="head-row center"><h1>클릭수 분석</h1><div class="btns"><label class="sr" for="c-days">기간</label>' + A.select([['7', '최근 7일'], ['30', '최근 30일']], CL.days, ' id="c-days" style="width:140px"') + '<label class="sr" for="c-mk">마켓</label>' + A.select(mkOptions('마켓 ' + MARKETS.length + '곳 전체'), CL.mk, ' id="c-mk" style="width:168px"') + '</div></div>' +
      '<p class="meta mt8">마켓에 올린 상품의 노출·클릭 수입니다. 매일 06:00에 마켓 통계를 가져옵니다(마지막 2026.12.21 06:00).</p>' +
      '<div class="stats mt24">' + A.stat({ title: '노출', value: A.n(imp), badge: c1[0], tone: c1[1], note: '이전 기간 대비' }) + A.stat({ title: '클릭', value: A.n(clk), badge: c2[0], tone: c2[1], note: '이전 기간 대비' }) + A.stat({ title: '클릭률', value: A.pct(ctr), badge: (ctr >= pctr ? '+' : '') + (Math.round((ctr - pctr) * 10) / 10).toFixed(1) + '%p', tone: ctr >= pctr ? 'ok' : 'bad', note: '이전 기간 대비' }) + A.stat({ attrs: top ? ' title="' + esc(top.name) + '"' : '', title: '클릭 1위 상품', value: top ? top.name : '—', badge: rows[0] ? A.n(rows[0].d.clk) + '회' : '', tone: 'idle', note: top ? top.id : '', href: top ? '#/products/' + top.id : null }) + '</div>' +
      '<div class="head-row center mt48"><h2 class="h2">일별 클릭 추이</h2><div class="legend"><span><i></i>이번 기간</span><span><i class="prev"></i>이전 기간</span></div></div>' +
      '<div class="mt16" id="chart-wrap" style="min-height:240px">' + chartSvg(1096) + '</div>' +
      '<h2 class="h2 mt48">상품별</h2><div class="mt16">' + A.table(['상품', { t: '노출', cls: 'r' }, { t: '클릭', cls: 'r' }, { t: '클릭률', cls: 'r' }, { t: '이전 대비', cls: 'r' }], rows.map(function (r) { var p = prod(r.id), c = ch(r.d.clk, r.pv.clk); return '<tr data-href="#/products/' + r.id + '"><td>' + prodCell(p, '#/products/' + r.id) + '</td><td class="r">' + A.n(r.d.imp) + '</td><td class="r">' + A.n(r.d.clk) + '</td><td class="r">' + A.pct(r.d.clk / r.d.imp * 100) + '</td><td class="r">' + A.badge(c[0], c[1]) + '</td></tr>'; })) + '</div>',
      function (pg) {
        rowNav(pg);
        var cw = $('#chart-wrap', pg); cw.innerHTML = chartSvg(cw.clientWidth);
        $('#c-days', pg).addEventListener('change', function (e) { CL.days = +e.target.value; A.render(); });
        $('#c-mk', pg).addEventListener('change', function (e) { CL.mk = e.target.value; A.render(); });
      });
  });

  /* ---------------- U7 판매정책 ---------------- */
  function polRow(p) {
    var n = db.products.filter(function (x) { return x.policy === p.id; }).length;
    return '<tr data-href="#/policies/' + p.id + '" data-policy-name="' + esc(p.name) + '"><td><a class="rowlink" href="#/policies/' + p.id + '">' + esc(p.name) + '</a></td><td>' + (p.method === 'rate' ? '정률' : '정액') + '</td><td class="r">' + (p.method === 'rate' ? p.margin + '%' : won(p.marginWon)) + '</td><td>' + (p.ship === 'free' ? '무료(' + won(p.shipFee) + ' 포함)' : p.ship === 'cond' ? '조건부' : '유료 ' + won(p.shipFee)) + '</td><td>' + p.mks.map(function (m) { return MK[m].name; }).join(' · ') + '</td><td class="r">' + n + '개</td></tr>';
  }
  A.route(/^\/policies$/, function () {
    var ex = db.policies[0], c = calc(ex, 8400, 'ss');
    page('policies', '판매정책', head('판매정책', A.btn('정책 추가', { variant: 'primary', icon: 'plus', testid: 'policy-add' })) +
      '<div class="cols mt32"><div>' + A.table(['정책 이름', '계산 방식', { t: '목표 마진', cls: 'r' }, '배송비', '적용 마켓', { t: '적용 상품', cls: 'r' }], db.policies.map(polRow), ' data-testid="policy-list"') + '</div>' +
      '<aside class="aside"><h2 class="h2">마진 계산 예시</h2><p class="meta mt8">「' + esc(ex.name) + '」 · 텀블러(원가 8,400원) · 스마트스토어</p><dl class="dl mt16"><dt>원가</dt><dd>' + won(8400) + '</dd><dt>마켓 수수료 ' + ex.fee.ss + '%</dt><dd>' + won(c.fee) + '</dd><dt>예상 판매가</dt><dd><b>' + won(c.sale) + '</b></dd><dt>표기가(할인 전)</dt><dd>' + won(c.list) + '</dd><dt>예상 마진</dt><dd>' + won(c.margin) + ' · ' + A.pct(c.rate) + '</dd></dl><p class="small muted mt16">판매가 = (원가 + 판매자 부담 배송비) ÷ (1 − 수수료율 − 목표 마진율), 최소 마진금보다 낮으면 최소 마진금 기준. 100원 단위 올림.</p></aside></div>',
      function (pg) {
        rowNav(pg);
        $('[data-testid=policy-add]', pg).addEventListener('click', function () {
          A.modal({ title: '판매정책 추가', ok: '저장', okId: 'policy-save',
            body: '<div class="field"><label class="label" for="np-name">정책 이름</label><input class="inp" id="np-name" data-testid="policy-name" placeholder="예: 스마트스토어 기본 25%" aria-describedby="np-name-err"><div class="err-text" id="np-name-err"></div></div><div class="grid2 mt16"><div class="field"><label class="label" for="np-method">계산 방식</label>' + A.select([['rate', '정률(목표 마진율)'], ['fixed', '정액(마진 금액)']], 'rate', ' id="np-method"') + '</div><div class="field"><label class="label" for="np-margin">목표 마진</label><div class="suffix"><input class="inp" id="np-margin" data-testid="policy-margin" inputmode="decimal" value="25" aria-describedby="np-m-err"><span class="unit" id="np-unit">%</span></div><div class="err-text" id="np-m-err"></div></div></div>',
            onOpen: function (m) { $('#np-method', m).addEventListener('change', function (e) { $('#np-unit', m).textContent = e.target.value === 'rate' ? '%' : '원'; $('#np-margin', m).value = e.target.value === 'rate' ? '25' : '3000'; }); $('#np-name', m).addEventListener('input', function () { $('#np-name-err', m).textContent = ''; $('#np-name', m).removeAttribute('aria-invalid'); }); },
            onOk: function (m) {
              var name = $('#np-name', m).value.trim(), mv = +$('#np-margin', m).value, method = $('#np-method', m).value;
              if (!name) { $('#np-name-err', m).textContent = '정책 이름을 입력해 주세요.'; $('#np-name', m).setAttribute('aria-invalid', 'true'); return false; }
              if (!(mv > 0) || (method === 'rate' && mv >= 80)) { $('#np-m-err', m).textContent = method === 'rate' ? '0보다 크고 80보다 작은 값을 넣어 주세요.' : '0보다 큰 금액을 넣어 주세요.'; return false; }
              var n = 5; db.policies.forEach(function (p) { var k = +p.id.slice(4); if (k >= n) n = k + 1; });
              db.policies.push({ id: 'POL-' + A.pad(n), name: name, method: method, margin: method === 'rate' ? mv : 20, marginWon: method === 'fixed' ? mv : 3000, minMargin: 3000, discount: 0, listUp: 0, ship: 'paid', shipFee: 3000, fee: MARKETS.reduce(function (o, x) { o[x.key] = x.fee; return o; }, {}), mks: MARKETS.map(function (x) { return x.key; }) });
              A.save(); A.render(); A.toast('「' + name + '」 정책을 저장했습니다');
            } });
        });
      });
  });

  /* ---------------- U7b 판매정책 편집 (다안 대상) ---------------- */
  A.route(/^\/policies\/(POL-\d+)$/, function (id) {
    var p0 = pol(id); if (!p0) { A.go('#/policies'); return; }
    var p = JSON.parse(JSON.stringify(p0));
    var sample = prod('P-2041') || db.products[0];
    function row(t, d, ctl) { return '<div class="srow"><div><div class="s-t">' + t + '</div><p class="s-d">' + d + '</p></div><div class="s-ctl">' + ctl + '</div></div>'; }
    function num(id2, val, unit, label) { var w = unit === '원'; return '<div class="suffix"><input class="inp" id="' + id2 + '" inputmode="' + (w ? 'numeric' : 'decimal') + '"' + (w ? ' data-won' : '') + ' value="' + (w ? (+val || 0).toLocaleString('ko-KR') : val) + '" aria-label="' + label + '"><span class="unit">' + unit + '</span></div>'; }
    function nv(pg, sel) { return +String($(sel, pg).value).replace(/[^0-9.]/g, '') || 0; }
    var form =
      row('정책 이름', '상품에 적용할 때 고르는 이름입니다.', '<input class="inp" id="f-name" value="' + esc(p.name) + '" aria-label="정책 이름">') +
      row('계산 방식', '정률은 판매가 대비 마진율, 정액은 상품당 마진 금액을 맞춥니다.', '<div class="chips" role="radiogroup" aria-label="계산 방식">' + A.check({ radio: true, name: 'f-method', value: 'rate', checked: p.method === 'rate', label: '정률' }) + A.check({ radio: true, name: 'f-method', value: 'fixed', checked: p.method === 'fixed', label: '정액' }) + '</div><div class="grid2"><div class="field"><span class="label">목표 마진율</span>' + num('f-margin', p.margin, '%', '목표 마진율') + '</div><div class="field"><span class="label">마진 금액(정액)</span>' + num('f-won', p.marginWon, '원', '마진 금액') + '</div></div>') +
      row('최소 마진금', '계산한 마진이 이 금액보다 작으면 이 금액을 맞춥니다.', num('f-min', p.minMargin, '원', '최소 마진금')) +
      row('할인', '즉시할인은 마켓 할인으로 표시되고, 표기가는 할인 전 가격으로 보여 줍니다.', '<div class="grid2"><div class="field"><span class="label">즉시할인</span>' + num('f-disc', p.discount, '%', '즉시할인') + '</div><div class="field"><span class="label">표기가 대비 할인</span>' + num('f-list', p.listUp, '%', '표기가 대비 할인') + '</div></div>') +
      row('배송비', '무료배송이면 배송비를 판매가에 넣어 계산합니다.', '<div class="chips" role="radiogroup" aria-label="배송비">' + [['free', '무료'], ['paid', '유료'], ['cond', '조건부 무료']].map(function (s) { return A.check({ radio: true, name: 'f-ship', value: s[0], checked: p.ship === s[0], label: s[1] }); }).join('') + '</div>' + num('f-shipfee', p.shipFee, '원', '배송비 금액')) +
      row('마켓 수수료', '마켓별 판매 수수료율입니다. 적용할 마켓만 체크합니다.', MARKETS.map(function (m) { return '<div class="grid2" style="align-items:center">' + A.check({ name: 'f-mk', value: m.key, checked: p.mks.indexOf(m.key) >= 0, label: m.name }) + num('f-fee-' + m.key, p.fee[m.key], '%', m.name + ' 수수료') + '</div>'; }).join(''));
    function read(pg) {
      p.name = $('#f-name', pg).value; p.method = $('[name=f-method]:checked', pg).value;
      p.margin = nv(pg, '#f-margin'); p.marginWon = nv(pg, '#f-won'); p.minMargin = nv(pg, '#f-min');
      p.discount = nv(pg, '#f-disc'); p.listUp = nv(pg, '#f-list'); p.ship = $('[name=f-ship]:checked', pg).value; p.shipFee = nv(pg, '#f-shipfee');
      p.mks = $$('[name=f-mk]:checked', pg).map(function (i) { return i.value; });
      MARKETS.forEach(function (m) { p.fee[m.key] = nv(pg, '#f-fee-' + m.key); });
    }
    function calcView() {
      return '<div class="stats three pcalc">' + MARKETS.map(function (m) { var c = calc(p, sample.cost, m.key), off = p.mks.indexOf(m.key) < 0; return '<div class="stat"><hr class="div"><div class="st-t">' + m.name + ' 예상 판매가' + (off ? ' · 미적용' : '') + '</div><div class="st-v">' + won(c.sale) + '</div><div class="st-c">' + A.badge('마진 ' + won(c.margin) + ' · ' + A.pct(c.rate), c.margin >= p.minMargin ? 'ok' : 'bad') + '<span class="num">수수료 ' + won(c.fee) + ' · 표기가 ' + won(c.list) + '</span></div></div>'; }).join('') + '</div>' +
        '<div class="pcalc-m">' + MARKETS.map(function (m) { var c = calc(p, sample.cost, m.key), off = p.mks.indexOf(m.key) < 0; return '<div class="pm-row"><span class="pm-n">' + m.name + (off ? ' <span class="muted">· 미적용</span>' : '') + '</span><b class="num">' + won(c.sale) + '</b><span class="pm-d num">' + A.badge('마진 ' + won(c.margin) + ' · ' + A.pct(c.rate), c.margin >= p.minMargin ? 'ok' : 'bad') + '<span>수수료 ' + won(c.fee) + '</span></span></div>'; }).join('') + '</div>';
    }
    var actions = '<div class="form-actions">' + A.btn('되돌리기', { variant: 'plain', act: 'revert' }) + A.btn('변경 사항 저장', { variant: 'primary', testid: 'policy-edit-save' }) + '</div>';
    var sampleSel = '<label class="sr" for="f-sample">계산 기준 상품</label>' + A.select(db.products.slice(0, 16).map(function (x) { var nm = x.name.length > 11 ? x.name.slice(0, 10) + '…' : x.name; return [x.id, '원가 ' + won(x.cost) + ' · ' + nm]; }), sample.id, ' id="f-sample" title="계산 기준 상품"');
    var html = '<a class="back" href="#/policies" data-testid="back-link">' + A.icon('chevLeft') + '판매정책</a>';
    html += '<div class="head-row mt16"><div><h1>' + esc(p0.name) + '</h1><p class="meta mt8">' + p0.id + ' · 적용 상품 ' + db.products.filter(function (x) { return x.policy === id; }).length + '개</p></div><div class="pol-sample">' + sampleSel + '</div></div>' +
      '<div class="calc-bar" id="calc" data-testid="policy-calc" aria-live="polite">' + calcView() + '</div><div class="mt24">' + form + '</div>' + actions;
    page('policies', p0.name, html, function (pg) {
      function upd() { read(pg); $('#calc', pg).innerHTML = calcView(); }
      $$('input', pg).forEach(function (i) { i.addEventListener('input', upd); i.addEventListener('change', upd); });
      $$('input[data-won]', pg).forEach(function (i) { i.addEventListener('blur', function () { var w = +String(i.value).replace(/[^0-9]/g, ''); i.value = (w || 0).toLocaleString('ko-KR'); }); });
      $('#f-sample', pg).addEventListener('change', function (e) { sample = prod(e.target.value); upd(); });
      $('[data-act=revert]', pg).addEventListener('click', function () { A.render(); A.toast('저장된 값으로 되돌렸습니다'); });
      $('[data-testid=policy-edit-save]', pg).addEventListener('click', function () {
        read(pg); if (!p.name.trim()) { A.toast('정책 이름을 입력해 주세요'); return; }
        for (var i = 0; i < db.policies.length; i++) if (db.policies[i].id === id) db.policies[i] = p;
        db.products.forEach(function (x) { if (x.policy === id) x.price = calc(p, x.cost, 'ss').sale; });
        A.save(); A.render(); A.toast('「' + p.name + '」을 저장했습니다 · 적용 상품 판매가 다시 계산');
      });
    });
  });

  /* ---------------- U8 마켓 전송 ---------------- */
  A.route(/^\/transfer$/, function () {
    db.jobs.forEach(jobFinalize);
    var waiting = db.products.filter(function (p) { return p.price && mstatus(p)[0] === '미전송'; }).length;
    var running = db.jobs.filter(function (j) { return /중$/.test(j.status); }).length;
    var todayFail = 0; db.jobs.forEach(function (j) { if (j.at.slice(0, 10) === A.today) todayFail += jobCounts(j).fail; });
    var rows = db.jobs.map(function (j) { var c = jobCounts(j); return '<tr data-href="#/transfer/' + j.id + '"><td><a class="rowlink" href="#/transfer/' + j.id + '">' + j.id + '</a></td><td class="mut num">' + j.at + '</td><td>' + j.kind + '</td><td>' + j.mks.map(function (m) { return MK[m].name; }).join(' · ') + '</td><td class="r">' + j.pids.length + '개</td><td class="r">' + c.ok + ' / ' + (c.fail ? '<span style="color:var(--bad)">' + c.fail + '</span>' : '0') + '</td><td>' + A.badge(j.status, jobTone(j.status)) + '</td></tr>'; });
    page('transfer', '마켓 전송', head('마켓 전송', A.btn('새 전송', { variant: 'primary', icon: 'plus', testid: 'page-primary' })) +
      '<div class="stats three mt32">' + A.stat({ title: '전송 대기 상품', value: waiting + '개', badge: '가격 있음', tone: 'idle', note: '미전송 중 정책 적용됨', href: '#/products' }) + A.stat({ title: '진행 중 작업', value: running + '건', badge: '대기열', tone: 'idle', note: '차례로 처리' }) + A.stat({ title: '오늘 실패', value: todayFail + '건', badge: todayFail ? '재전송 가능' : '없음', tone: todayFail ? 'bad' : 'ok', note: A.today }) + '</div>' +
      '<h2 class="h2 mt56">전송 작업</h2><div class="mt16">' + A.table(['작업번호', '시작 일시', '종류', '마켓', { t: '상품 수', cls: 'r' }, { t: '성공 / 실패', cls: 'r' }, '상태'], rows, ' data-testid="job-list"') + '</div>',
      function (pg) {
        rowNav(pg);
        $('[data-testid=page-primary]', pg).addEventListener('click', function () {
          var cands = db.products.slice(0, 20);
          A.modal({ title: '전송할 상품 고르기', desc: '고른 상품의 마켓별 예상 판매가를 다음 단계에서 확인합니다.', wide: true, ok: '다음', okId: 'pick-next',
            body: A.table([{ t: '', cls: 'chk' }, '상품', { t: '판매가', cls: 'r' }, '마켓 상태'], cands.map(function (p) { var ms = mstatus(p); return '<tr><td class="chk">' + A.check({ name: 'pick', value: p.id, aria: p.name + ' 선택', checked: ms[0] === '미전송' && !!p.price }) + '</td><td>' + prodCell(p) + '</td><td class="r">' + won(p.price) + '</td><td>' + A.badge(ms[0], ms[1]) + '</td></tr>'; })),
            onOk: function (m) { var ids = $$('[name=pick]:checked', m).map(function (i) { return i.value; }); if (!ids.length) { A.toast('상품을 하나 이상 고르세요'); return false; } setTimeout(function () { sendModal(ids); }, 0); } });
        });
      });
  });

  /* ---------------- U8b 전송 작업 상세 (다안 대상) ---------------- */
  A.route(/^\/transfer\/(J-\d+)$/, function (id) {
    var j = job(id);
    if (!j) { page('transfer', '전송 작업', '<a class="back" href="#/transfer" data-testid="back-link">' + A.icon('chevLeft') + '마켓 전송</a><h1 class="mt16">작업 ' + esc(id) + '이 없습니다</h1><p class="meta mt8">초기화 뒤에는 새로 만든 작업이 지워집니다.</p>'); return; }
    jobFinalize(j);
    var key = id === 'J-0412' ? 'recent-job' : 'transfer';
    page(key, '전송 작업 ' + id, '', function (pg) {
      function draw() {
        jobFinalize(j);
        var running = /중$/.test(j.status), c = jobCounts(j);
        var startMs = j.finishAt ? j.finishAt - (j.status === '재전송 중' ? 1200 : 2000) : 0;
        var prog = running ? Math.min(1, (Date.now() - startMs) / (j.status === '재전송 중' ? 1200 : 2000)) : 1;
        var totalTarget = j.status === '재전송 중' ? c.fail : c.total;
        var doneN = Math.floor(prog * totalTarget);
        var shownFail = running && j.status === '진행 중' ? '–' : String(c.fail);
        var mkNames = j.mks.map(function (m) { return MK[m].name; }).join(' · ');
        var badge = '<span class="badge ' + jobTone(j.status) + '" data-testid="status-badge"><span data-testid="job-status">' + j.status + '</span></span>';
        var btns = '<div class="btns">' + A.btn('오류 접수', { variant: 'outline', testid: 'report-error', disabled: running || !c.fail }) + A.btn('실패 건만 재전송', { variant: 'primary', icon: 'refresh', testid: 'retry-failed', disabled: running || !c.fail }) + '</div>';
        var flags = '<div aria-live="polite">' + (running ? '' : j.retried ? '<p class="meta" data-testid="job-retry-finished">실패 건 재전송까지 끝났습니다</p>' : '<p class="meta" data-testid="job-finished">전송이 끝났습니다</p>') + '</div>';
        var progBlock = running ? A.progress(doneN, totalTarget, j.status === '재전송 중' ? '건 재전송 중' : '건 전송 중', ' data-testid="job-progress"') : '';
        var sorted = j.results.slice().sort(function (a, b) { return (a.ok ? 1 : 0) - (b.ok ? 1 : 0); });
        function resBadge(r, i) { if (running && j.status === '진행 중' && i >= doneN) return A.badge('대기', 'idle'); if (running && j.status === '재전송 중' && !r.ok) return A.badge('재전송 중', 'idle'); return r.ok ? A.badge(r.retried ? '재전송 성공' : '성공', 'ok') : A.badge('실패', 'bad'); }
        function msg(r) { var p = prod(r.pid); if (r.code === 'E-CATEGORY-MAP') return '11번가 카테고리 매핑이 없습니다. 저장 카테고리 「' + esc(p ? p.cat : '') + '」에 대응하는 11번가 카테고리를 지정해 주세요.'; if (r.code === 'E-IMAGE-SIZE') return '대표 이미지가 1:1이 아닙니다(1000×750). 정사각 이미지만 등록됩니다.'; if (r.code === 'E-BANNED-WORD') return '상세페이지에 금지어 「100% 정품」이 있습니다.'; return '—'; }
        var view = running && j.status === '진행 중' ? j.results : sorted;
        var html = '<a class="back" href="#/transfer" data-testid="back-link">' + A.icon('chevLeft') + '마켓 전송</a>';
        function pc(r) { return prod(r.pid) || { name: r.pid, img: IMG_OF(r.pid), id: r.pid }; }
        function tableOf(rs) {
          return '<div class="mt16 rtable">' + A.table(['상품', '마켓', '결과', '사유 코드', '메시지'], rs.map(function (r) { var i = view.indexOf(r); return '<tr><td>' + prodCell(pc(r)) + '</td><td>' + MK[r.mk].name + '</td><td>' + resBadge(r, i) + '</td><td>' + (r.code && !r.ok ? '<span class="code">' + r.code + '</span>' : '<span class="mut">—</span>') + '</td><td style="white-space:normal;min-width:280px" class="' + (r.ok ? 'mut' : '') + '">' + (r.ok ? (r.retried ? '재전송으로 등록됨' : '마켓 상품번호 발급') : msg(r)) + '</td></tr>'; })) + '</div>' +
            '<div class="rlist mt8">' + rs.map(function (r) { var p = pc(r), i = view.indexOf(r); return '<div class="rcard"><img src="' + p.img + '" alt=""><div style="min-width:0"><div class="rc-top"><b>' + MK[r.mk].name + '</b>' + resBadge(r, i) + '</div><div style="margin-top:4px">' + esc(p.name) + '</div>' + (r.code && !r.ok ? '<div class="code mt8" style="color:var(--bad);overflow-wrap:anywhere">' + r.code + '</div><div class="small" style="margin-top:4px;overflow-wrap:anywhere">' + msg(r) + '</div>' : '') + '</div></div>'; }).join('') + '</div>';
        }
        var groups = running && j.status === '진행 중' ? [['결과', view]] : [['실패', view.filter(function (r) { return !r.ok; })], ['성공', view.filter(function (r) { return r.ok; })]];
        var resultHtml = groups.filter(function (g) { return g[1].length; }).map(function (g, gi) {
          return '<div class="head-row center ' + (gi ? 'mt40' : 'mt48') + '"><h2 class="h2">' + g[0] + ' <span class="muted num" style="font-weight:400">' + g[1].length + '건</span></h2>' + (gi === 0 ? flags : '') + '</div>' + tableOf(g[1]);
        }).join('');
        html += '<div class="dh-t mt16" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><h1>전송 작업 ' + j.id + '</h1>' + badge + '</div>' +
          '<div class="head-row center mt8"><div class="metaline meta"><span>' + A.icon('calendar') + '<span class="num">' + j.at + '</span></span><span>' + A.icon('send') + j.kind + '</span><span>' + A.icon('store') + mkNames + '</span></div>' + btns + '</div>' +
          (running ? '<div class="mt32">' + progBlock + '</div>' : '') +
          '<div class="stats three tight mt32"><div class="stat"><hr class="div"><div class="st-t">성공</div><div class="st-v num">' + (running && j.status === '진행 중' ? '–' : c.ok) + '</div><div class="st-c">' + A.badge('등록됨', 'ok') + '</div></div><div class="stat"><hr class="div"><div class="st-t">실패</div><div class="st-v num" data-testid="job-failed-count">' + shownFail + '</div><div class="st-c">' + A.badge(c.fail ? '재전송 필요' : '없음', c.fail ? 'bad' : 'ok') + '</div></div><div class="stat"><hr class="div"><div class="st-t">전송 대상</div><div class="st-v num">' + c.total + '건</div><div class="st-c"><span>상품 ' + j.pids.length + '개 × 마켓 ' + j.mks.length + '곳</span></div></div></div>' +
          '<div data-testid="job-result-table">' + resultHtml + '</div>';
        pg.innerHTML = html;
        var rb = $('[data-testid=retry-failed]', pg);
        rb.addEventListener('click', function () {
          var f = jobCounts(j).fail; if (!f) return;
          j.status = '재전송 중'; j.retried = true; j.finishAt = Date.now() + 1200; A.save(); loop(); draw();
        });
        $('[data-testid=report-error]', pg).addEventListener('click', function () {
          var fails = j.results.filter(function (r) { return !r.ok; });
          A.modal({ title: '오류 접수', desc: '실패 로그가 자동으로 첨부됩니다. 처리 상태는 [문의]에서 확인합니다.', ok: '접수', okId: 'report-confirm',
            body: '<div class="field"><label class="label" for="r-title">제목</label><input class="inp" id="r-title" value="' + j.id + ' 전송 실패 ' + fails.length + '건"></div><div class="field mt16"><label class="label" for="r-body">내용</label><textarea class="ta" id="r-body" rows="3">같은 오류가 반복되면 확인 부탁드립니다.</textarea></div><div class="mt16"><span class="label">첨부</span><div class="code-box mt8">failure-log-' + j.id + '.json · ' + fails.map(function (r) { return r.pid + '/' + MK[r.mk].name + '/' + r.code; }).join(', ') + '</div></div>',
            onOk: function (m) {
              var n = 1034; db.tickets.forEach(function (t) { var k = +t.id.slice(2); if (k >= n) n = k + 1; });
              db.tickets.unshift({ id: 'T-' + n, title: $('#r-title', m).value, type: '오류 접수', status: '접수됨', at: A.today, member: 'M-1024', body: $('#r-body', m).value, reply: '', attach: 'failure-log-' + j.id + '.json' });
              A.save(); A.toast('오류를 접수했습니다(T-' + n + ') · 문의에서 처리 상태를 볼 수 있습니다');
            } });
        });
      }
      function loop() { clearInterval(A._timer); A._timer = setInterval(function () { var was = /중$/.test(j.status); draw(); if (was && !/중$/.test(j.status)) clearInterval(A._timer); }, 120); }
      draw();
      if (/중$/.test(j.status)) loop();
    });
  });

  /* ---------------- U9 마켓 계정 ---------------- */
  /* 새로 연동된 마켓: 전송 대상에 넣고, 판매정책에 기본 수수료로 적용 */
  function linkMarket(name) {
    var m = MARKETS_ALL.filter(function (x) { return x.name === name; })[0]; if (!m) return;
    var was = MARKETS.indexOf(m) >= 0;
    syncMarkets();
    if (was) return;
    db.policies.forEach(function (p) { if (p.fee[m.key] == null) p.fee[m.key] = m.fee; if (p.mks.indexOf(m.key) < 0) p.mks.push(m.key); });
  }
  A.route(/^\/markets$/, function () {
    var rows = db.markets.map(function (a) { return '<tr data-mid="' + a.id + '"><td><b style="font-weight:500">' + a.mk + '</b></td><td>' + esc(a.acc) + '</td><td>' + esc(a.alias) + '</td><td class="code">' + a.key + '</td><td>' + A.badge(a.state, a.state === '정상' ? 'ok' : a.state === '확인 중' ? 'idle' : 'bad') + '</td><td class="mut num">' + a.checked + '</td><td class="r">' + A.btn('점검', { variant: 'outline', act: 'check' }) + '</td></tr>'; });
    page('markets', '마켓 계정', head('마켓 계정', A.btn('계정 추가', { variant: 'primary', icon: 'plus', testid: 'page-primary' })) + '<p class="meta mt8">스마트스토어·11번가·지마켓·옥션·롯데온·토스쇼핑 계정을 마켓별로 여러 개 등록할 수 있습니다. API 키는 암호화해 저장하고 화면에는 끝 4자리만 보입니다.</p>' +
      '<div class="mt24">' + A.table(['마켓', '계정 ID', '별칭', 'API 키', '연동 상태', '마지막 점검', { t: '', cls: 'r' }], rows, ' data-testid="market-accounts"') + '</div>',
      function (pg) {
        on(pg, '[data-act=check]', 'click', function (e, b) {
          var a = db.markets.filter(function (x) { return x.id === b.closest('[data-mid]').getAttribute('data-mid'); })[0];
          b.disabled = true; b.textContent = '점검 중…';
          setTimeout(function () { a.state = '정상'; a.checked = A.now(); linkMarket(a.mk); A.save(); A.render(); A.toast(a.mk + ' ' + a.acc + ' 연동 정상 · 방금 점검'); }, 900);
        });
        $('[data-testid=page-primary]', pg).addEventListener('click', function () {
          A.modal({ title: '마켓 계정 추가', ok: '저장', okId: 'market-save', desc: 'API 키는 저장할 때 암호화되고 끝 4자리만 표시됩니다.',
            body: '<div class="field"><label class="label" for="ma-mk">마켓</label>' + A.select(MARKET_NAMES, '스마트스토어', ' id="ma-mk"') + '</div><div class="grid2 mt16"><div class="field"><label class="label" for="ma-acc">계정 ID</label><input class="inp" id="ma-acc" placeholder="판매자 ID"></div><div class="field"><label class="label" for="ma-alias">별칭</label><input class="inp" id="ma-alias" placeholder="예: 2호점"></div></div><div class="field mt16"><label class="label" for="ma-key">API 키</label><input class="inp" id="ma-key" type="password" autocomplete="off" placeholder="마켓 판매자센터에서 발급"><div class="err-text" id="ma-err"></div></div>',
            onOk: function (m) {
              var acc = $('#ma-acc', m).value.trim(), key = $('#ma-key', m).value.trim();
              if (!acc || key.length < 8) { $('#ma-err', m).textContent = !acc ? '계정 ID를 입력해 주세요.' : 'API 키를 8자 이상 입력해 주세요.'; return false; }
              var na = { id: 'MA-' + (db.markets.length + 1), mk: $('#ma-mk', m).value, acc: acc, alias: $('#ma-alias', m).value.trim() || '—', key: '••••' + key.slice(-4), state: '확인 중', checked: A.now() };
              db.markets.push(na); A.save(); A.render(); A.toast(na.mk + ' 계정 ' + acc + '을 추가했습니다 · 연동을 확인합니다');
              setTimeout(function () { na.state = '정상'; na.checked = A.now(); linkMarket(na.mk); A.save(); if (location.hash === '#/markets') A.render(); A.toast(na.mk + ' ' + acc + ' 연동 정상 · API 키 확인 완료'); }, 1200);
            } });
        });
      });
  });

  /* ---------------- U10 템플릿 ---------------- */
  var tplTab = 'banned';
  A.route(/^\/templates$/, function () {
    var t = db.tpl;
    var banned = '<form class="toolbar" id="bw-form" style="margin-top:24px" novalidate><input class="inp" id="bw-w" placeholder="금지어" aria-label="금지어" style="width:220px">' + A.select([['삭제', '삭제'], ['치환', '치환']], '삭제', ' id="bw-act" aria-label="처리" style="width:120px"') + '<input class="inp" id="bw-rep" placeholder="치환어(치환일 때)" aria-label="치환어" style="width:220px">' + A.btn('추가', { variant: 'outline', icon: 'plus', type: 'submit' }) + '<span class="err-text" id="bw-err" style="margin:0"></span></form>' +
      '<div class="mt16">' + A.table(['금지어', '처리', '치환어', '최근 검출', { t: '', cls: 'r' }], db.banned.map(function (b, i) { return '<tr><td><b style="font-weight:500">' + esc(b.w) + '</b></td><td>' + A.badge(b.act, b.act === '삭제' ? 'bad' : 'idle') + '</td><td>' + (b.rep ? esc(b.rep) : '<span class="mut">—</span>') + '</td><td class="mut">' + esc(b.last) + '</td><td class="r">' + A.btn('삭제', { variant: 'plain', attrs: ' data-bdel="' + i + '"' }) + '</td></tr>'; }), ' data-testid="banned-words"') + '</div>';
    var tpl = '<div class="cols mt24"><div>' +
      '<div class="field"><label class="label" for="t-mk">적용 마켓</label>' + A.select(mkOptions('모든 마켓 공통', ' 전용'), t.mk, ' id="t-mk"') + '</div>' +
      '<div class="field mt24"><label class="label" for="t-top">상단 HTML</label><textarea class="ta code" id="t-top" rows="3">' + esc(t.top) + '</textarea></div>' +
      '<div class="field mt24"><label class="label" for="t-bottom">하단 HTML</label><textarea class="ta code" id="t-bottom" rows="3">' + esc(t.bottom) + '</textarea></div>' +
      '<div class="field mt24"><label class="label" for="t-ship">배송 안내</label><input class="inp" id="t-ship" value="' + esc(t.ship) + '"></div>' +
      '<div class="field mt24"><label class="label" for="t-ret">교환·반품 안내</label><input class="inp" id="t-ret" value="' + esc(t.ret) + '"></div>' +
      '<div class="form-actions mt32">' + A.btn('템플릿 저장', { variant: 'primary', testid: 'tpl-save' }) + '</div></div>' +
      '<aside class="aside"><h2 class="h2">미리보기</h2><p class="meta mt8">상품 상세 앞뒤에 이렇게 붙습니다.</p><div class="preview-frame mt16" id="t-prev"></div></aside></div>';
    page('templates', '템플릿', '<h1>템플릿</h1><div class="tabs mt24" role="tablist">' + [['banned', '금지어'], ['tpl', '상세페이지 템플릿']].map(function (x) { return '<button type="button" class="tab" role="tab" aria-selected="' + (tplTab === x[0]) + '" data-ttab="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' + (tplTab === 'banned' ? '<p class="meta mt16">수집·전송할 때 상품명과 상세에서 자동으로 찾아 삭제하거나 바꿉니다.</p>' + banned : tpl),
      function (pg) {
        on(pg, '[data-ttab]', 'click', function (e, b) { tplTab = b.getAttribute('data-ttab'); A.render(); });
        var f = $('#bw-form', pg);
        if (f) {
          $('#bw-w', pg).addEventListener('input', function () { $('#bw-err', pg).textContent = ''; });
          f.addEventListener('submit', function (e) {
            e.preventDefault(); var w = $('#bw-w', pg).value.trim();
            if (!w) { $('#bw-err', pg).textContent = '금지어를 입력해 주세요.'; return; }
            if (db.banned.some(function (b) { return b.w === w; })) { $('#bw-err', pg).textContent = '이미 있는 금지어입니다.'; return; }
            var hits = db.products.filter(function (p) { return p.name.indexOf(w) >= 0; }).length;
            db.banned.unshift({ w: w, act: $('#bw-act', pg).value, rep: $('#bw-act', pg).value === '치환' ? $('#bw-rep', pg).value.trim() : '', last: hits ? A.today + ' · 상품 ' + hits + '개에서 검출' : '검출 없음' });
            A.save(); A.render(); A.toast('금지어 「' + w + '」을 추가했습니다');
          });
          on(pg, '[data-bdel]', 'click', function (e, b) { var i = +b.getAttribute('data-bdel'), w = db.banned[i].w; db.banned.splice(i, 1); A.save(); A.render(); A.toast('금지어 「' + w + '」을 삭제했습니다'); });
        }
        var pv = $('#t-prev', pg);
        if (pv) {
          var upd = function () { pv.innerHTML = '<div class="pf-sec">' + $('#t-top', pg).value + '</div><div class="pf-sec muted">(상품 상세 본문)</div><div class="pf-sec">' + $('#t-bottom', pg).value + '</div><div class="pf-sec small"><b>배송</b> ' + esc($('#t-ship', pg).value) + '<br><b>교환·반품</b> ' + esc($('#t-ret', pg).value) + '</div>'; App.$$('script,iframe,object', pv).forEach(function (x) { x.remove(); }); };
          upd(); $$('textarea,input,select', pg).forEach(function (i) { i.addEventListener('input', upd); });
          $('[data-testid=tpl-save]', pg).addEventListener('click', function () { t.mk = $('#t-mk', pg).value; t.top = $('#t-top', pg).value; t.bottom = $('#t-bottom', pg).value; t.ship = $('#t-ship', pg).value; t.ret = $('#t-ret', pg).value; A.save(); A.toast('상세페이지 템플릿을 저장했습니다'); });
        }
      });
  });

  /* ---------------- U11 설정 · U11b 계정 · 보안 ---------------- */
  function settingsTabs(cur) { return '<div class="tabs mt24" role="tablist" aria-label="설정">' + [['gen', '일반', '#/settings'], ['acc', '계정', '#/settings/account'], ['sec', '보안', '#/settings/security']].map(function (t) { return '<a class="tab" role="tab" aria-selected="' + (cur === t[0]) + '" href="' + t[2] + '">' + t[1] + '</a>'; }).join('') + '</div>'; }
  A.route(/^\/settings$/, function () {
    var s = db.settings;
    page('settings', '설정', '<h1>설정</h1>' + settingsTabs('gen') +
      '<form data-testid="settings-form" id="sf" novalidate>' +
      '<div class="srow"><div><div class="s-t">기본 저장 경로</div><p class="s-d">수집한 이미지가 저장되는 폴더 규칙입니다.</p></div><div class="s-ctl"><input class="inp" id="s-path" value="' + esc(s.path) + '" aria-label="기본 저장 경로"></div></div>' +
      '<div class="srow"><div><div class="s-t">이미지 파일명 규칙</div><p class="s-d">{상품ID}, {순번}, {수집일}을 쓸 수 있습니다.</p></div><div class="s-ctl"><input class="inp" id="s-fname" value="' + esc(s.fname) + '" aria-label="이미지 파일명 규칙"><p class="small muted" id="s-fex"></p></div></div>' +
      '<div class="srow"><div><div class="s-t">리사이징</div><p class="s-d">긴 변 기준으로 줄여 저장합니다. 마켓 권장은 1000px입니다.</p></div><div class="s-ctl">' + A.select([['800', '800px'], ['1000', '1000px'], ['1200', '1200px'], ['0', '원본 유지']], s.resize, ' id="s-resize" aria-label="리사이징"') + '</div></div>' +
      '<div class="srow"><div><div class="s-t">자동 업데이트 주기</div><p class="s-d">도매처의 가격·품절 변동을 확인하는 간격입니다(프로 플랜 최소 6시간).</p></div><div class="s-ctl">' + A.select([['6', '6시간마다'], ['12', '12시간마다'], ['24', '하루 한 번']], s.interval, ' id="s-int" aria-label="자동 업데이트 주기"') + '<p class="meta" data-testid="next-check">다음 확인 ' + A.today + ' ' + s.nextCheck + '</p></div></div>' +
      '<div class="srow"><div><div class="s-t">마켓 반영</div><p class="s-d">변동을 찾았을 때 마켓에 자동으로 보낼 항목입니다.</p></div><div class="s-ctl" style="gap:0">' + A.check({ label: '가격 변동 반영', checked: s.reflectPrice, attrs: ' id="s-rp"' }) + A.check({ label: '재고 변동 반영', checked: s.reflectStock, attrs: ' id="s-rs"' }) + A.check({ label: '도매처 품절 시 판매중지 전송', checked: s.soldout, attrs: ' id="s-so"' }) + '</div></div>' +
      '<div class="form-actions">' + A.btn('되돌리기', { variant: 'plain', act: 'reset' }) + A.btn('변경 사항 저장', { variant: 'primary', type: 'submit', testid: 'settings-save' }) + '</div></form>',
      function (pg) {
        function ex() { $('#s-fex', pg).textContent = '예: ' + $('#s-fname', pg).value.replace('{상품ID}', 'P-2041').replace('{순번}', '01').replace('{수집일}', '20261202') + '.jpg'; }
        ex(); $('#s-fname', pg).addEventListener('input', ex);
        $('[data-act=reset]', pg).addEventListener('click', function () { A.render(); A.toast('저장된 설정으로 되돌렸습니다'); });
        $('#sf', pg).addEventListener('submit', function (e) {
          e.preventDefault();
          s.path = $('#s-path', pg).value; s.fname = $('#s-fname', pg).value; s.resize = $('#s-resize', pg).value; s.interval = $('#s-int', pg).value;
          s.reflectPrice = $('#s-rp', pg).checked; s.reflectStock = $('#s-rs', pg).checked; s.soldout = $('#s-so', pg).checked;
          var h = 8 + +s.interval; s.nextCheck = A.pad(h % 24) + ':00';
          A.save(); A.render(); A.toast('설정을 저장했습니다 · 다음 확인 ' + s.nextCheck);
        });
      }, true);
  });
  A.route(/^\/settings\/account$/, function () {
    var a = db.account;
    page('settings', '내 계정', '<h1>내 계정</h1><p class="meta mt8">' + esc(db.user.name) + ' · ' + esc(db.user.email) + ' · 로그인 방법과 연결 계정을 관리합니다.</p>' + settingsTabs('acc') + '<div data-testid="account-form">' +
      '<div class="srow"><div><div class="s-t">이메일</div><p class="s-d">로그인과 결제 알림에 씁니다.</p></div><div class="s-ctl"><input class="inp" value="' + esc(db.user.email) + '" aria-label="이메일" readonly></div></div>' +
      '<div class="srow"><div><div class="s-t">비밀번호 변경</div><p class="s-d">마지막 변경 <span id="pw-last">' + a.pwChanged + '</span></p></div><div class="s-ctl"><input class="inp" type="password" id="pw1" placeholder="새 비밀번호(8자 이상)" aria-label="새 비밀번호" autocomplete="new-password"><input class="inp" type="password" id="pw2" placeholder="새 비밀번호 확인" aria-label="새 비밀번호 확인" autocomplete="new-password"><div class="err-text" id="pw-err" style="margin:0"></div><div class="btns" style="justify-content:flex-end">' + A.btn('비밀번호 변경', { variant: 'outline', act: 'pw' }) + '</div></div></div>' +
      '<div class="srow"><div><div class="s-t">소셜 로그인 연결</div><p class="s-d">연결한 계정으로도 로그인할 수 있습니다.</p></div><div class="s-ctl">' + [['kakao', '카카오'], ['naver', '네이버']].map(function (k) { return '<div class="head-row center"><span>' + k[1] + ' · ' + A.badge(a[k[0]] ? '연결됨' : '연결 안 됨', a[k[0]] ? 'ok' : 'idle') + '</span>' + A.btn(a[k[0]] ? '연결 해제' : '연결', { variant: 'outline', attrs: ' data-soc="' + k[0] + '"' }) + '</div>'; }).join('') + '</div></div>' +
      '<div class="srow"><div><div class="s-t">마켓 API 키 보관</div><p class="s-d">마켓 계정의 API 키와 로그인 정보는 암호화해 저장합니다.</p></div><div class="s-ctl"><dl class="dl"><dt>저장 방식</dt><dd>암호화 저장 · 화면에는 끝 4자리만</dd><dt>등록된 키</dt><dd>' + db.markets.filter(function (m) { return m.key.indexOf('••') === 0; }).length + '개 · <a class="tlink" href="#/markets">마켓 계정</a></dd></dl></div></div></div>',
      function (pg) {
        ['#pw1', '#pw2'].forEach(function (s) { $(s, pg).addEventListener('input', function () { $('#pw-err', pg).textContent = ''; }); });
        $('[data-act=pw]', pg).addEventListener('click', function () {
          var p1 = $('#pw1', pg).value, p2 = $('#pw2', pg).value;
          if (p1.length < 8) { $('#pw-err', pg).textContent = '비밀번호는 8자 이상이어야 합니다.'; return; }
          if (p1 !== p2) { $('#pw-err', pg).textContent = '두 비밀번호가 다릅니다.'; return; }
          a.pwChanged = A.today; A.save(); A.render(); A.toast('비밀번호를 바꿨습니다');
        });
        on(pg, '[data-soc]', 'click', function (e, b) { var k = b.getAttribute('data-soc'); a[k] = !a[k]; A.save(); A.render(); A.toast((k === 'kakao' ? '카카오' : '네이버') + ' ' + (a[k] ? '연결했습니다' : '연결을 해제했습니다')); });
      }, true);
  });
  A.route(/^\/settings\/security$/, function () {
    var logs = db.loginLogs || (db.loginLogs = [['2026.12.21 08:57', '이메일', 'Chrome · macOS', '현재 기기'], ['2026.12.20 19:12', '카카오', 'Safari · iPhone', ''], ['2026.12.18 09:03', '이메일', 'Chrome · Windows', '']]);
    page('settings', '보안', '<h1>설정</h1>' + settingsTabs('sec') +
      '<div class="srow"><div><div class="s-t">로그인 기록</div><p class="s-d">모르는 기기가 있으면 모두 로그아웃하고 비밀번호를 바꾸세요.</p></div><div class="s-ctl">' + A.table(['일시', '방식', '기기'], logs.map(function (l) { return '<tr><td class="num">' + l[0] + '</td><td>' + l[1] + '</td><td>' + l[2] + (l[3] ? ' ' + A.badge(l[3], 'ok') : '') + '</td></tr>'; })) + '<div class="btns" style="justify-content:flex-end">' + A.btn('다른 기기 모두 로그아웃', { variant: 'outline', act: 'out-all' }) + '</div></div></div>' +
      '<div class="srow"><div><div class="s-t">데이터 분리</div><p class="s-d">상품·정책·마켓 계정은 회원별로 분리해 저장되며 다른 회원에게 보이지 않습니다.</p></div><div class="s-ctl"><dl class="dl"><dt>회원번호</dt><dd>' + db.user.id + '</dd><dt>통신</dt><dd>HTTPS 전 구간 암호화</dd></dl></div></div>',
      function (pg) { $('[data-act=out-all]', pg).addEventListener('click', function () { A.modal({ title: '다른 기기를 모두 로그아웃할까요?', desc: '지금 쓰는 기기만 로그인 상태로 남습니다.', ok: '로그아웃', onOk: function () { db.loginLogs = logs.slice(0, 1); A.save(); A.render(); A.toast('다른 기기 2대를 로그아웃했습니다'); } }); }); }, true);
  });

  /* ---------------- U12 구독·결제 ---------------- */
  A.route(/^\/billing$/, function () {
    var b = db.billing, pl = db.plans[b.plan], me = db.members.filter(function (m) { return m.id === db.user.id; })[0];
    if (me && me.plan !== b.plan) { b.plan = me.plan; pl = db.plans[b.plan]; }
    function usage(label, used, max, unit) { return '<div><div class="prog-row"><span>' + label + '</span><span class="num">' + A.n(used) + ' / ' + A.n(max) + unit + '</span></div><div class="prog" role="progressbar" aria-label="' + label + '" aria-valuenow="' + Math.round(used / max * 100) + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + Math.min(100, used / max * 100) + '%"></i></div></div>'; }
    page('billing', '구독·결제', '<h1>구독·결제</h1>' +
      '<div class="srow" style="margin-top:24px;border-top:1px solid var(--line)"><div><div class="s-t">현재 플랜</div><p class="s-d">결제일마다 자동 결제됩니다(정기결제).</p></div><div class="s-ctl" data-testid="plan-current"><div class="head-row center"><div><div style="display:flex;gap:12px;align-items:center"><span class="h2" style="font-size:16px">' + pl.name + '</span>' + A.badge(b.cancelled ? '해지 예정' : me && me.state === '유예 중' ? '결제 유예 중' : '이용 중', b.cancelled ? 'bad' : 'ok') + '</div><div class="meta num">' + won(pl.price) + '/월 · ' + (b.cancelled ? b.next + '까지 이용 후 무료 전환' : '다음 결제일 ' + b.next) + '</div></div>' + A.btn('플랜 변경', { variant: 'primary', testid: 'plan-change' }) + '</div></div></div>' +
      '<div class="srow"><div><div class="s-t">이번 달 사용량</div><p class="s-d">한도는 플랜마다 다르고 매달 결제일에 초기화됩니다.</p></div><div class="s-ctl">' + usage('상품 수집', db.usage.collect, pl.collect, '건') + usage('마켓 전송', db.usage.send, pl.send, '건') + usage('AI 크레딧 사용', pl.credits - Math.min(db.credits, pl.credits), pl.credits, '') + '<p class="small muted">연동 마켓 ' + pl.markets + '곳 · 자동 업데이트 최소 ' + pl.sched + '시간</p></div></div>' +
      '<div class="srow"><div><div class="s-t">결제수단</div><p class="s-d">토스페이먼츠 빌링으로 등록한 카드입니다.</p></div><div class="s-ctl"><div class="head-row center"><span class="num" data-testid="card">' + esc(b.card) + '</span>' + A.btn('결제수단 변경', { variant: 'outline', act: 'card' }) + '</div></div></div>' +
      '<div class="srow"><div><div class="s-t">결제 상태</div><p class="s-d">결제가 실패하면 알림을 보내고 3일 동안 유예합니다.</p></div><div class="s-ctl"><p>' + (me && me.state === '유예 중' ? '결제 실패 · 유예 중(3일 뒤 무료 플랜·읽기 전용 전환)' : '정상 결제 중 · 결제 성공·실패는 이메일과 화면 알림으로 보냅니다.') + '</p><p class="small muted">유예 기간이 끝나면 무료 플랜으로 바뀌고 상품 수정·전송은 읽기 전용이 됩니다.</p></div></div>' +
      '<h2 class="h2 mt40">결제 내역</h2><div class="mt16">' + A.table(['결제번호', '결제일', '플랜', { t: '금액', cls: 'r' }, '결과', { t: '', cls: 'r' }], b.pays.map(function (x, i) { return '<tr><td class="mut">' + x.id + '</td><td class="num">' + x.at + '</td><td>' + x.plan + '</td><td class="r">' + won(x.amt) + '</td><td>' + A.badge(x.ok ? '결제 완료' : '실패', x.ok ? 'ok' : 'bad') + '</td><td class="r">' + A.btn('영수증', { variant: 'plain', attrs: ' data-rc="' + i + '"' }) + '</td></tr>'; })) + '</div>' +
      '<div class="head-row center mt40" style="padding-top:24px;border-top:1px solid var(--line-row)"><div><div class="s-t" style="font-weight:600">구독 해지</div><p class="meta">해지해도 ' + b.next + '까지 지금 플랜을 쓸 수 있습니다.</p></div>' + (b.cancelled ? A.btn('해지 취소', { variant: 'outline', act: 'uncancel' }) : A.btn('구독 해지', { variant: 'outline', act: 'cancel' })) + '</div>',
      function (pg) {
        $('[data-testid=plan-change]', pg).addEventListener('click', function () {
          var keys = ['free', 'basic', 'pro', 'business'];
          A.modal({ title: '플랜 변경', desc: '올리면 바로 적용되고 남은 기간만큼 일할 계산합니다. 내리면 다음 결제일부터 적용됩니다.', wide: true, ok: '변경', okId: 'plan-confirm',
            body: A.table(['', '플랜', { t: '월 요금', cls: 'r' }, { t: '수집', cls: 'r' }, { t: '전송', cls: 'r' }, { t: '마켓', cls: 'r' }, { t: 'AI 크레딧', cls: 'r' }, { t: '업데이트', cls: 'r' }], keys.map(function (k) { var x = db.plans[k]; return '<tr><td class="chk">' + A.check({ radio: true, name: 'plan', value: k, checked: k === b.plan, aria: x.name }) + '</td><td><b style="font-weight:500">' + x.name + '</b>' + (k === b.plan ? ' ' + A.badge('현재', 'idle') : '') + '</td><td class="r">' + won(x.price) + '</td><td class="r">' + A.n(x.collect) + '건</td><td class="r">' + A.n(x.send) + '건</td><td class="r">' + x.markets + '곳</td><td class="r">' + x.credits + '</td><td class="r">' + x.sched + '시간</td></tr>'; })),
            onOk: function (m) { var k = $('[name=plan]:checked', m).value; if (k === b.plan) return; var old = db.plans[b.plan].name; b.plan = k; if (me) me.plan = k; db.audit.unshift({ at: A.now(), by: '김서윤(본인)', member: db.user.id, what: '플랜 변경 ' + old + ' → ' + db.plans[k].name }); A.save(); A.render(); A.toast('플랜을 ' + db.plans[k].name + '(으)로 바꿨습니다 · 다음 결제 ' + won(db.plans[k].price)); } });
        });
        $('[data-act=card]', pg).addEventListener('click', function () {
          A.modal({ title: '결제수단 변경', desc: '카드 정보는 PG사에만 전달되고 담아올림에는 빌링키만 저장됩니다.', ok: '등록',
            body: '<div class="field"><label class="label" for="cd-no">카드 번호</label><input class="inp num" id="cd-no" inputmode="numeric" placeholder="0000 0000 0000 0000" value="5310 2204 7719 4821"></div><div class="grid2 mt16"><div class="field"><label class="label" for="cd-ex">유효기간</label><input class="inp" id="cd-ex" placeholder="MM/YY" value="08/29"></div><div class="field"><label class="label" for="cd-bd">생년월일 6자리</label><input class="inp" id="cd-bd" inputmode="numeric" value="910304"></div></div><div class="err-text" id="cd-err"></div>',
            onOk: function (m) { var no = $('#cd-no', m).value.replace(/\D/g, ''); if (no.length < 15) { $('#cd-err', m).textContent = '카드 번호를 끝까지 입력해 주세요.'; return false; } b.card = '신용카드 •••• ' + no.slice(-4); if (me) me.card = b.card; A.save(); A.render(); A.toast('결제수단을 ' + b.card + '(으)로 바꿨습니다'); } });
        });
        on(pg, '[data-rc]', 'click', function (e, bt) { var x = b.pays[+bt.getAttribute('data-rc')]; A.modal({ title: '영수증 ' + x.id, ok: false, cancel: '닫기', body: '<dl class="dl" style="grid-template-columns:160px 1fr"><dt>상호</dt><dd>담아올림</dd><dt>구매자</dt><dd>' + db.user.name + ' (' + db.user.shop + ')</dd><dt>결제일</dt><dd>' + x.at + '</dd><dt>내용</dt><dd>' + x.plan + ' 플랜 1개월</dd><dt>공급가액</dt><dd>' + won(Math.round(x.amt / 1.1)) + '</dd><dt>부가세</dt><dd>' + won(x.amt - Math.round(x.amt / 1.1)) + '</dd><dt>합계</dt><dd><b>' + won(x.amt) + '</b></dd><dt>결제수단</dt><dd>' + esc(b.card) + '</dd></dl>' }); });
        var c = $('[data-act=cancel]', pg);
        if (c) c.addEventListener('click', function () { A.modal({ title: '구독을 해지할까요?', desc: b.next + '까지 지금 플랜을 쓰고, 그 뒤 무료 플랜(읽기 전용)으로 바뀝니다. 해지 예정 기간에는 언제든 취소할 수 있습니다.', ok: '구독 해지', danger: true, okId: 'cancel-confirm', onOk: function () { b.cancelled = true; if (me) me.state = '해지 예정'; A.save(); A.render(); A.toast(b.next + '까지 이용 후 무료 전환됩니다'); } }); });
        var u = $('[data-act=uncancel]', pg);
        if (u) u.addEventListener('click', function () { b.cancelled = false; if (me) me.state = '정상'; A.save(); A.render(); A.toast('해지를 취소했습니다'); });
      }, true);
  });

  /* ---------------- U13 문의 ---------------- */
  var supTab = 'q';
  A.route(/^\/support$/, function () {
    var mine = db.tickets.filter(function (t) { return t.member === db.user.id && (supTab === 'q' ? t.type !== '오류 접수' : t.type === '오류 접수'); });
    page('support', '문의', head('문의', A.btn('문의 작성', { variant: 'primary', icon: 'plus', testid: 'page-primary' })) +
      '<div class="tabs mt24" role="tablist">' + [['q', '내 문의'], ['err', '오류 접수']].map(function (x) { return '<button type="button" class="tab" role="tab" aria-selected="' + (supTab === x[0]) + '" data-stab="' + x[0] + '">' + x[1] + ' <span class="muted num">' + db.tickets.filter(function (t) { return t.member === db.user.id && (x[0] === 'q' ? t.type !== '오류 접수' : t.type === '오류 접수'); }).length + '</span></button>'; }).join('') + '</div>' +
      '<div class="mt16">' + A.table(['번호', '제목', '유형', '상태', '작성일'], mine.map(function (t) { return '<tr data-tid="' + t.id + '" style="cursor:pointer"><td class="mut">' + t.id + '</td><td><button type="button" class="tlink" style="text-decoration:none" data-act="open">' + esc(t.title) + '</button>' + (t.attach ? ' <span class="small muted">· 첨부 1</span>' : '') + '</td><td>' + t.type + '</td><td>' + A.badge(t.status, t.status === '완료' ? 'ok' : t.status === '접수됨' ? 'idle' : 'bad') + '</td><td class="num mut">' + t.at + '</td></tr>'; }), ' data-testid="ticket-list"') + '</div>' + (mine.length ? '' : '<div class="empty">' + (supTab === 'err' ? '접수한 오류가 없습니다 · 전송 결과 화면의 [오류 접수]로 실패 로그를 보낼 수 있습니다.' : '남긴 문의가 없습니다.') + '</div>') +
      '<p class="meta mt24">자주 묻는 질문은 <a class="tlink" href="#/guide">사용 가이드</a>에서 볼 수 있습니다.</p>',
      function (pg) {
        on(pg, '[data-stab]', 'click', function (e, b) { supTab = b.getAttribute('data-stab'); A.render(); });
        on(pg, '[data-tid]', 'click', function (e, tr) { var t = db.tickets.filter(function (x) { return x.id === tr.getAttribute('data-tid'); })[0]; A.modal({ title: t.title, ok: false, cancel: '닫기', body: '<dl class="dl" style="grid-template-columns:120px 1fr"><dt>번호</dt><dd>' + t.id + '</dd><dt>유형</dt><dd>' + t.type + '</dd><dt>상태</dt><dd>' + A.badge(t.status, t.status === '완료' ? 'ok' : 'idle') + '</dd><dt>내용</dt><dd>' + esc(t.body || '—') + '</dd>' + (t.attach ? '<dt>첨부</dt><dd class="code">' + esc(t.attach) + '</dd>' : '') + '<dt>답변</dt><dd>' + esc(t.reply || '아직 답변이 없습니다. 영업일 기준 하루 안에 답변합니다.') + '</dd></dl>' }); });
        $('[data-testid=page-primary]', pg).addEventListener('click', function () { ticketModal('문의'); });
      });
  });
  function ticketModal(type, title) {
    A.modal({ title: type === '개발 문의' ? '개발 문의·유지보수 요청' : '문의 작성', ok: '등록', okId: 'ticket-save',
      body: '<div class="field"><label class="label" for="tk-title">제목</label><input class="inp" id="tk-title" value="' + esc(title || '') + '" placeholder="한 줄로 적어 주세요"><div class="err-text" id="tk-err"></div></div><div class="field mt16"><label class="label" for="tk-type">유형</label>' + A.select(['문의', '오류 접수', '결제', '개발 문의'], type, ' id="tk-type"') + '</div><div class="field mt16"><label class="label" for="tk-body">내용</label><textarea class="ta" id="tk-body" rows="4"></textarea></div><div class="mt16">' + A.check({ label: '화면 캡처 첨부(샘플 이미지 capture-1221.png)', attrs: ' id="tk-img"' }) + '</div>',
      onOpen: function (m) { $('#tk-title', m).addEventListener('input', function () { $('#tk-err', m).textContent = ''; }); },
      onOk: function (m) {
        var t = $('#tk-title', m).value.trim(); if (!t) { $('#tk-err', m).textContent = '제목을 입력해 주세요.'; return false; }
        var n = 1034; db.tickets.forEach(function (x) { var k = +x.id.slice(2); if (k >= n) n = k + 1; });
        var ty = $('#tk-type', m).value;
        db.tickets.unshift({ id: 'T-' + n, title: t, type: ty, status: '접수됨', at: A.today, member: db.user.id, body: $('#tk-body', m).value, reply: '', attach: $('#tk-img', m).checked ? 'capture-1221.png' : '' });
        supTab = ty === '오류 접수' ? 'err' : 'q';
        A.save(); A.go('#/support'); A.toast('문의를 등록했습니다(T-' + n + ')');
      } });
  }

  /* ---------------- U14 사용 가이드 ---------------- */
  var GUIDES = [
    ['시작하기', '마켓 계정을 연결하고 첫 판매정책을 만드는 순서', '1) [마켓 계정]에서 스마트스토어·11번가·지마켓 API 키를 등록하고 [점검]으로 연동을 확인합니다. 2) [판매정책]에서 목표 마진과 배송비를 정합니다. 3) [설정]에서 이미지 저장 규칙과 자동 업데이트 주기를 고릅니다.'],
    ['상품 수집', '도매처 목록 주소로 한 번에 수집하고 골라 저장하기', '도매처 카테고리·기획전 목록 주소를 한 줄에 하나씩 붙여넣고 [수집 시작]을 누릅니다. 결과 미리보기에서 필요한 상품만 골라 [선택 저장]하면 상품 관리로 옮겨집니다. 저장하지 않은 상품은 [저장 대기]에 남습니다.'],
    ['판매정책', '마켓 수수료와 배송비까지 넣어 판매가 계산하기', '정률은 판매가 대비 마진율, 정액은 상품당 마진 금액을 맞춥니다. 최소 마진금보다 낮게 계산되면 최소 마진금을 기준으로 다시 계산합니다. 상품 관리에서 여러 상품을 골라 [정책 적용]으로 한 번에 적용합니다.'],
    ['마켓 전송', '여러 마켓에 동시에 보내고 실패만 다시 보내기', '상품을 골라 [마켓 전송]을 누르면 마켓별 예상 판매가와 금지어 검출 결과를 확인한 뒤 전송합니다. 실패한 건은 사유 코드(E-CATEGORY-MAP 등)를 보고 고친 다음 [실패 건만 재전송]을 누릅니다.']
  ];
  var FAQ = [
    ['쿠팡·네이버 수집이 막히면 어떻게 되나요?', '수집 요청 속도를 도매처별로 조절하고, 막힌 주소는 수집 이력에 실패로 남깁니다. 실패한 주소만 다시 수집할 수 있습니다.'],
    ['같은 상품을 다시 수집하면 중복되나요?', '상품 ID가 같으면 새로 만들지 않고 가격·재고 변동만 반영합니다. 결과 미리보기에 「이미 저장됨」으로 표시됩니다.'],
    ['일괄 가공을 잘못 적용했어요.', '적용 직후 알림의 [되돌리기]를 누르면 적용 전 상태로 돌아갑니다. 일괄 수정·삭제 전에는 항상 스냅샷을 남깁니다.'],
    ['결제가 실패하면 바로 못 쓰나요?', '3일 동안 유예하며 그동안은 그대로 쓸 수 있습니다. 유예가 끝나면 무료 플랜(읽기 전용)으로 바뀝니다.'],
    ['AI 크레딧은 언제 충전되나요?', '매달 결제일에 플랜 한도만큼 다시 채워집니다. 남은 크레딧은 이월되지 않습니다.']
  ];
  var guideSel = 0;
  A.route(/^\/guide$/, function () {
    page('guide', '사용 가이드', head('사용 가이드', A.btn('개발 문의·유지보수 요청', { variant: 'outline', act: 'dev' })) +
      '<div class="cols mt32"><div><h2 class="h2">자주 묻는 질문</h2><div class="mt8" data-testid="faq">' + FAQ.map(function (f) { return '<details class="faq"><summary>' + esc(f[0]) + App.icon('chevDown') + '</summary><p>' + esc(f[1]) + '</p></details>'; }).join('') + '</div></div>' +
      '<aside class="aside"><h2 class="h2">가이드</h2><ul class="mt8" style="border-top:1px solid var(--line)">' + GUIDES.map(function (g, i) { return '<li style="border-bottom:1px solid var(--line-row)"><button type="button" class="tlink" style="text-decoration:' + (i === guideSel ? 'underline' : 'none') + ';display:flex;width:100%;justify-content:space-between;min-height:48px;margin:0" data-g="' + i + '" aria-pressed="' + (i === guideSel) + '"><span>' + (i + 1) + '. ' + g[0] + '</span>' + (i === guideSel ? A.icon('check') : '') + '</button></li>'; }).join('') + '</ul><div class="mt16" aria-live="polite"><b>' + GUIDES[guideSel][1] + '</b><p class="meta mt8">' + GUIDES[guideSel][2] + '</p></div></aside></div>',
      function (pg) {
        on(pg, '[data-g]', 'click', function (e, b) { guideSel = +b.getAttribute('data-g'); A.render(); var nb = $('[data-g="' + guideSel + '"]'); if (nb) nb.focus(); });
        $('[data-act=dev]', pg).addEventListener('click', function () { ticketModal('개발 문의', '기능 추가 요청: '); });
      });
  });

  A.homeHash = '#/';
  A.start();
})();
