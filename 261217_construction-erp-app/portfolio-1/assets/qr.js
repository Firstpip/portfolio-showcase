/* 근로자용 QR 출퇴근. 현장 QR에는 공사가 정해져 있어 근로자는 이름·연락처·소속만 적는다. */
(function () {
  'use strict';
  var GS = window.GS, ic = GS.ic, esc = GS.esc, A = GS.acts, T = GS.today, view = document.getElementById('view'), edit = false;
  // 회사와 공사는 QR 주소(?co=회사&p=공사)가 정한다
  var q = new URLSearchParams(location.search), CO = q.get('co') || 'NURI01', PID = q.get('p') || 'p1', KEY = CO + '-' + PID;
  function site() { return GS.state().companies[CO]; }
  function proj() { return site() && site().projects.find(function (p) { return p.id === PID; }); }
  function digits(s) { return String(s || '').replace(/\D/g, ''); }
  function rec(w) { return w && proj().workers.find(function (x) { return digits(x.phone) === digits(w.phone) && x.name === w.name && x.date === T; }); }
  function who() { return GS.state().qrWorkers[KEY]; }
  function inCo(fn) { var s = GS.state().session, c = s.company; s.company = CO; try { return fn(); } finally { s.company = c; } }
  function hrs(a, b) { var m = b - a; return Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + m % 60 + '분' : ''); }
  function render() {
    var S = GS.state(), p = proj(); if (!p) { view.className = 'p-qr'; view.innerHTML = '<main class="mn" id="main"><div class="empty"><b>확인할 수 없는 현장 QR입니다</b><p>현장에 붙은 QR을 다시 찍어 주세요.</p></div></main>'; return; }
    var w = edit ? null : who(), r = rec(w), b, ae = document.activeElement && document.activeElement.id;
    var head = '<header class="qh">' + (p.img ? GS.img(p.img, '') : '<span class="qh-i" style="background:' + (p.color || '#5F6368') + '" aria-hidden="true">' + esc(p.short.charAt(0)) + '</span>') + '<div><small>' + esc(site().name) + '</small><h1>' + esc(p.name) + '</h1><p>' + GS.dlong(T) + ' · ' + GS.time(S.clock) + '</p></div></header>';
    if (!w && !p.vendors.length) b = '<div class="empty"><b>아직 출근을 기록할 수 없습니다</b><p>이 현장에 등록된 협력업체가 없습니다. 현장 담당자에게 알려 주세요.</p></div>';
    else if (!w) {
      b = '<form class="form" id="qf"><p class="hint">처음 한 번만 적으면 다음부터는 버튼만 누르면 됩니다.</p>' + GS.field('qr-name', '이름', '<input class="in" id="qr-name" data-testid="qr-name" autocomplete="name">', { req: 1 }) + GS.field('qr-phone', '연락처', '<input class="in" id="qr-phone" data-testid="qr-phone" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000">', { req: 1 }) +
        GS.field('qr-company', '소속', '<select class="in" id="qr-company" data-testid="qr-company"><option value="">소속 업체 고르기</option>' + GS.opts(p.vendors.map(function (v) { return [v.id, v.name + ' (' + v.trade + ')']; })) + '</select>', { req: 1 }) +
        '<div class="field"><div class="agree"><label class="ckl"><input type="checkbox" id="qr-agree" data-testid="qr-agree">출퇴근 기록을 위한 정보 수집에 동의</label><button type="button" class="tl" data-act="privacy" data-kind="qr">내용 보기</button></div><p class="err" id="qr-agree-e" role="alert"></p></div><button class="btn qb" data-testid="qr-checkin">출근 기록</button>' + (who() ? '<button type="button" class="btn line" data-act="qr-cancel">취소</button>' : '') + '</form>';
    } else if (!r) {
      b = '<section class="qm"><h2>' + esc(w.name) + ' 님</h2><p>' + esc(GS.vendor(p, w.company).name) + ' · ' + esc(w.phone) + '</p><button class="btn qb" data-act="qr-in" data-testid="qr-checkin">출근 기록</button><button class="tl" data-act="qr-other" data-testid="qr-other">다른 사람으로 기록</button></section>';
    } else {
      b = '<section class="qm" data-testid="qr-done"><p class="okl">' + ic('check') + (r.out ? '오늘 출퇴근을 모두 기록했습니다' : '출근을 기록했습니다') + '</p><h2>' + esc(w.name) + ' 님</h2><p>' + esc(inCo(function () { return GS.vendor(p, r.v).name; })) + '</p><dl class="qt"><div><dt>출근</dt><dd data-testid="qr-in-time">' + GS.time(r.in) + '</dd></div><div><dt>퇴근</dt><dd data-testid="qr-out-time"' + (r.out ? '' : ' class="no"') + '>' + (r.out ? GS.time(r.out) : '기록 전') + '</dd></div>' + (r.out ? '<div><dt>공수</dt><dd data-testid="qr-gongsu">' + r.gongsu.toFixed(1) + '<small>' + hrs(r.in, r.out) + ' 근무</small></dd></div>' : '') + '</dl>' +
        (r.out ? '<p class="hint">오늘은 더 기록할 것이 없습니다. 내일 현장 QR을 다시 찍어 주세요.</p>' : '<button class="btn qb" data-act="qr-out" data-testid="qr-checkout">퇴근 기록</button>') + '<button class="tl" data-act="qr-other" data-testid="qr-other">다른 사람으로 기록</button></section>';
    }
    view.className = 'p-qr'; view.innerHTML = '<main class="mn" id="main">' + head + '<div class="qb-w">' + b + '</div><footer class="qft"><a class="tl" href="index.html#/labor?pid=' + PID + '" data-act="to-app" data-testid="qr-to-app">현장 담당자: 출역 현황 보기' + ic('right') + '</a><button class="tl g" data-act="privacy" data-kind="qr">개인정보 처리방침</button><p>시연용 프로토타입 · 샘플 데이터</p></footer></main>';
    if (ae && document.getElementById(ae)) document.getElementById(ae).focus();
  }
  function remember(w) { S().qrWorkers[KEY] = w; edit = false; GS.save(); render(); document.getElementById('main').scrollTop = 0; window.scrollTo(0, 0); }
  function checkin(w) {
    var r = rec(w); if (r) { w.company = r.v; remember(w); GS.toast('오늘 ' + GS.time(r.in) + '에 출근한 기록이 있습니다'); return; }
    inCo(function () {
      var p = proj(), t = GS.tick(); p.workers.push({ id: GS.nid('w'), v: w.company, name: w.name, phone: w.phone, date: T, in: t, out: null, src: 'QR', gongsu: t >= 720 ? 0.5 : 1 });
      GS.postCard(PID, { kind: 'attend', name: w.name, company: GS.vendor(p, w.company).name, total: GS.labor(p).today, time: t }); alertTo('QR 출근', w.name + ' · ' + GS.vendor(p, w.company).name);
    });
    remember(w);
  }
  function S() { return GS.state(); }
  function alertTo(t, x) { if (S().push.attend) GS.co().alerts.unshift({ id: GS.nid('n'), kind: 'attend', title: t, text: x, date: T, time: S().clock, to: '/labor?pid=' + PID, pid: PID, read: false }); }
  document.addEventListener('submit', function (ev) {
    if (ev.target.id !== 'qf') return; ev.preventDefault(); var n = GS.val('qr-name'), ph = GS.val('qr-phone').replace(/[^\d]/g, ''), c = GS.val('qr-company'), bad = false, w = { name: n, phone: ph.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3'), company: c };
    if (n && ph && rec(w)) { checkin(w); return; } // 오늘 기록이 있으면 이름과 연락처만으로 이어 간다
   
    if (!document.getElementById('qr-agree').checked) bad = GS.err('qr-agree', '동의해야 출근을 기록할 수 있습니다'); if (!c) bad = GS.err('qr-company', '소속 업체를 골라 주세요'); if (!/^01\d{8,9}$/.test(ph)) bad = GS.err('qr-phone', ph ? '연락처는 010-0000-0000 형식으로 적어 주세요' : '연락처를 적어 주세요'); if (!n) bad = GS.err('qr-name', '이름을 적어 주세요'); if (bad) return;
    checkin(w);
  });
  document.addEventListener('change', function (ev) { if (ev.target.id === 'qr-agree' || ev.target.id === 'qr-company') GS.err(ev.target.id, ''); });
  A['qr-in'] = function () { checkin(who()); };
  A['qr-out'] = function () { GS.confirm({ title: '퇴근을 기록할까요?', text: '기록한 뒤에는 오늘 다시 바꿀 수 없습니다.', ok: '퇴근 기록' }, function () {
    var r = rec(who()); if (!r || r.out) { render(); return; }
    inCo(function () { S().clock = Math.max(17 * 60, S().clock + 1); r.out = S().clock; r.gongsu = r.out - r.in >= 420 ? 1 : 0.5; GS.postCard(PID, { kind: 'attend', out: true, time: S().clock, name: r.name, company: GS.vendor(proj(), r.v).name, gongsu: r.gongsu }); alertTo('QR 퇴근', r.name + ' · 공수 ' + r.gongsu.toFixed(1)); });
    GS.save(); render(); }); };
  A['qr-other'] = function () { edit = true; render(); }; A['qr-cancel'] = function () { edit = false; render(); };
  A['to-app'] = function () { S().session.company = CO; GS.save(); GS.hop('index.html#/labor?pid=' + PID); };
  A.privacy = function () { var h = inCo(function () { return GS.privacy('qr'); }); GS.sheet({ title: '개인정보 처리방침', body: h }); };
  GS.refresh = render; render();
})();
