/* 서비스·고객센터 화면 — 조립PC 견적(계산·호환성 공통, 배치는 screens/builder.js), 출장접수, AS 현황 조회, 고객센터·공지·이용후기·상품문의·FAQ */
(function () {
  'use strict';
  var CNC = window.CNC, D = window.CNC_DATA, S = window.CNC_STORE;
  var esc = CNC.esc, icon = CNC.icon, P = CNC.pages, A = CNC.actions, B = D.builder;

  // ================= 조립PC 견적 =================
  function part(k, id) { return (B.parts[k] || []).filter(function (x) { return x.id === id; })[0]; }
  CNC.bdPart = part;
  CNC.bdState = function () {
    var st = S.get();
    if (!st.builderDraft) { st.builderDraft = { pick: Object.assign({}, B.presets[1].pick), preset: 'gaming', open: 'cpu' }; S.commit(); }
    return st.builderDraft;
  };
  CNC.bdCalc = function (pick) {
    var list = B.steps.map(function (s) { return { step: s, part: part(s.key, pick[s.key]) }; });
    var total = 0, watt = 60;
    list.forEach(function (x) { if (x.part) { total += x.part.price; watt += x.part.watt || 0; } });
    var need = Math.ceil((watt * 1.4) / 50) * 50;
    var cpu = part('cpu', pick.cpu), board = part('board', pick.board), ram = part('ram', pick.ram), psu = part('psu', pick.psu);
    var checks = [];
    if (cpu && board) checks.push(cpu.socket === board.socket ? { ok: true, t: 'CPU·메인보드 소켓 ' + cpu.socket + ' 일치' } : { ok: false, k: 'board', t: 'CPU 소켓(' + cpu.socket + ')과 메인보드 소켓(' + board.socket + ')이 맞지 않습니다' });
    if (ram && board) checks.push(ram.memType === board.memType && (!cpu || cpu.mem.indexOf(ram.memType) >= 0) ? { ok: true, t: '메모리 규격 ' + ram.memType + ' 일치' } : { ok: false, k: 'ram', t: '메모리(' + ram.memType + ')가 메인보드 규격(' + board.memType + ')과 맞지 않습니다' });
    if (psu) checks.push(psu.cap >= need ? { ok: true, t: '파워 ' + psu.cap + 'W ≥ 권장 ' + need + 'W' } : { ok: false, k: 'psu', t: '파워 ' + psu.cap + 'W가 권장 용량 ' + need + 'W보다 작습니다' });
    var missing = list.filter(function (x) { return !x.part; }).map(function (x) { return x.step.label; });
    var warns = checks.filter(function (c) { return !c.ok; });
    return { list: list, total: total, watt: watt, need: need, checks: checks, warns: warns, missing: missing, ok: !missing.length && !warns.length };
  };
  CNC.bdCheckHtml = function (c) {
    if (c.missing.length) return '<p class="hint">' + icon('info') + ' ' + c.missing.join(', ') + '을(를) 고르면 호환성을 확인합니다.</p>';
    return '<ul class="stack-s" style="gap:4px" aria-label="호환성 확인 결과">' + c.checks.map(function (x) {
      return '<li style="display:flex;gap:8px;align-items:flex-start;font-size:13px;' + (x.ok ? '' : 'color:var(--c-error);font-weight:700') + '">' + icon(x.ok ? 'check' : 'triangle-warning') + '<span>' + (x.ok ? '' : '맞지 않음: ') + esc(x.t) + '</span></li>';
    }).join('') + '</ul>';
  };
  CNC.bdWarnBox = function (c) {
    if (!c.warns.length) return '';
    return '<div class="note-yellow" role="alert" style="margin-bottom:16px"><span class="ic">' + icon('triangle-warning') + '</span><span class="tx">호환되지 않는 부품이 ' + c.warns.length + '개 있습니다<ul>' + c.warns.map(function (w) { return '<li><a href="#bd-' + w.k + '" data-action="bd-open" data-k="' + w.k + '">' + esc(w.t) + '</a></li>'; }).join('') + '</ul></span></div>';
  };
  CNC.bdPartThumb = function (p, k, size) {
    size = size || 64;
    var step = B.steps.filter(function (s) { return s.key === k; })[0];
    return '<span style="width:' + size + 'px;height:' + Math.round(size * 0.75) + 'px;display:grid;place-items:center;background:#F4F4F4;border-radius:4px;flex:none">' + (p && p.img ? '<img src="assets/img/' + p.img + '.webp" alt="" style="width:90%;height:90%;object-fit:contain">' : icon((p && p.icon) || step.icon, '') ) + '</span>';
  };
  CNC.bdButtons = function (c, block) {
    var b = block ? ' btn-block' : '';
    return CNC.btn('견적 저장', { cls: 'btn-outline btn-l' + b, action: 'bd-save', icon: 'document', attrs: c.missing.length ? ' disabled' : '' }) +
      CNC.btn('장바구니 담기', { cls: 'btn-primary btn-l' + b, action: 'bd-cart', icon: 'shopping-cart', attrs: c.ok ? '' : ' disabled aria-describedby="bd-why"' }) +
      (c.ok ? '' : '<p class="hint" id="bd-why" style="width:100%">' + (c.missing.length ? '부품을 모두 고르면 담을 수 있습니다.' : '호환되지 않는 부품을 바꾸면 담을 수 있습니다.') + '</p>');
  };
  P.builder = function (r) {
    if (r.query.load) { var q = S.get().quotes.filter(function (x) { return x.no === r.query.load; })[0]; if (q) { var d = CNC.bdState(); d.pick = Object.assign({}, q.pick); d.preset = ''; S.commit(); } }
    if (r.query.preset) { var pr = B.presets.filter(function (x) { return x.key === r.query.preset; })[0]; if (pr) { var d0 = CNC.bdState(); d0.pick = Object.assign({}, pr.pick); d0.preset = pr.key; d0.open = 'cpu'; S.commit(); } return { redirect: '#/pc-builder' }; }
    var d = CNC.bdState(), c = CNC.bdCalc(d.pick);
    var ctx = { d: d, c: c, B: B };
    return { title: '조립PC 견적', html: CNC.variant('builder')(ctx), body: 'no-tabbar bd-page' };
  };
  A['bd-pick'] = function (el) {
    var d = CNC.bdState(); var k = el.getAttribute('data-k'); d.pick[k] = el.getAttribute('data-id'); d.preset = '';
    var idx = B.steps.findIndex(function (s) { return s.key === k; });
    if (el.getAttribute('data-next') && idx < B.steps.length - 1) d.open = B.steps[idx + 1].key;
    S.commit(); CNC.refresh();
  };
  CNC.changes['bd-pick'] = function (el) { var d = CNC.bdState(); d.pick[el.getAttribute('data-k')] = el.value; d.preset = ''; S.commit(); CNC.refresh(); };
  A['bd-open'] = function (el) { var d = CNC.bdState(); var k = el.getAttribute('data-k'); d.open = d.open === k && el.getAttribute('data-toggle') ? '' : k; S.commit(); CNC.refresh(); var t = document.getElementById('bd-' + k); if (t) t.scrollIntoView({ block: 'nearest' }); };
  A['bd-preset'] = function (el) { var p = B.presets.filter(function (x) { return x.key === el.getAttribute('data-p'); })[0]; var d = CNC.bdState(); d.pick = Object.assign({}, p.pick); d.preset = p.key; S.commit(); CNC.refresh(); CNC.toast(p.name + ' 추천 구성을 불러왔습니다'); };
  CNC.changes['bd-preset'] = function (el) { A['bd-preset']({ getAttribute: function () { return el.value; } }); };
  A['bd-clear'] = function () { var d = CNC.bdState(); d.pick = {}; d.preset = ''; d.open = 'cpu'; S.commit(); CNC.refresh(); };
  function saveQuote(pick) {
    var c = CNC.bdCalc(pick), st = S.get();
    var no = 'Q' + S.fmtDate(new Date()).replace(/\./g, '').slice(2) + String(Math.floor(100 + Math.random() * 899));
    var q = { no: no, date: S.fmtDate(new Date()), pick: Object.assign({}, pick), total: c.total, watt: c.watt, ok: c.ok, warn: c.warns.length, names: c.list.map(function (x) { return x.part ? x.part.name : ''; }).filter(Boolean) };
    st.quotes.push(q); S.commit(); return q;
  }
  function quoteToCart(q) {
    var st = S.get(); var key = 'quote|' + q.no;
    if (!st.cart.some(function (c) { return c.key === key; })) st.cart.push({ key: key, quote: q.no, name: '조립PC 견적 ' + q.no, opt: '부품 ' + q.names.length + '개 · 조립·검수 포함', price: q.total, qty: 1, checked: true });
    S.commit();
  }
  A['bd-save'] = function (el) {
    if (el.disabled) return;
    var q = saveQuote(CNC.bdState().pick);
    CNC.modal({ title: '견적을 저장했습니다', body: '<p>견적번호 <b class="num">' + q.no + '</b> · 합계 <b class="num">' + CNC.won(q.total) + '</b></p><p class="muted" style="margin-top:8px">마이페이지 견적함에서 언제든 다시 열 수 있습니다.' + (q.ok ? '' : ' 호환성 경고 ' + q.warn + '건이 함께 저장됐습니다.') + '</p>',
      foot: CNC.btn('계속 고르기', { cls: 'btn-ghost btn-l', action: 'modal-close' }) + CNC.btn('견적함 보기', { href: '#/mypage/quotes', cls: 'btn-dark btn-l', attrs: ' data-autofocus' }) });
  };
  A['bd-cart'] = function (el) {
    if (el.disabled) return;
    var q = saveQuote(CNC.bdState().pick); quoteToCart(q); CNC.refreshHeaderOnly();
    CNC.modal({ title: '장바구니에 담았습니다', body: '<div class="added"><span class="ph"><img src="assets/img/promo-pc-builder.webp" alt=""></span><div><b>조립PC 견적 ' + q.no + '</b><span class="muted">부품 ' + q.names.length + '개 · 조립·검수 포함</span><br><span class="num">' + CNC.won(q.total) + '</span></div></div>',
      foot: CNC.btn('계속 고르기', { cls: 'btn-ghost btn-l', action: 'modal-close' }) + CNC.btn('장바구니로', { cls: 'btn-primary btn-l', action: 'go-cart', attrs: ' data-autofocus' }) });
  };
  A['quote-load'] = function (el) { CNC.go('#/pc-builder?load=' + el.getAttribute('data-no')); };
  A['quote-cart'] = function (el) { if (el.disabled) return; var q = S.get().quotes.filter(function (x) { return x.no === el.getAttribute('data-no'); })[0]; quoteToCart(q); CNC.refreshHeaderOnly(); CNC.toast('견적을 장바구니에 담았습니다'); };

  // ================= 출장접수 =================
  function svcHead(active, title, crumbs, img, alt, text) {
    return '<section class="svc-head"><div class="wrap"><div>' + CNC.crumbs(crumbs) + '<h1>' + title + '</h1><p>' + text + '</p>' +
      '<nav class="svc-tabs chip-row" aria-label="출장·AS 메뉴"><a class="chip" href="#/service/visit"' + (active === 'visit' ? ' aria-current="page"' : '') + '><span class="btn-face">출장접수</span></a><a class="chip" href="#/service/as"' + (active === 'as' ? ' aria-current="page"' : '') + '><span class="btn-face">AS 현황 조회</span></a></nav></div>' +
      '<div class="pic"><img src="assets/img/' + img + '.webp" alt="' + alt + '"></div></div></section>';
  }
  function visitState() {
    var v = CNC.view.visit;
    if (!v) v = CNC.view.visit = { kind: 'install', cat: '', model: '', symptom: '', date: '', slot: '', phone: D.user.phone, agree: false, e: {} };
    return v;
  }
  function nextDays() {
    var out = [], d = new Date(); d.setHours(0, 0, 0, 0);
    for (var i = 1; out.length < 14; i++) { var x = new Date(d); x.setDate(d.getDate() + i); out.push(x); }
    return out;
  }
  P.visit = function () {
    var v = visitState(), e = v.e, st = S.get();
    var kinds = [['install', 'tools', '설치', '모니터·PC·주변기기'], ['check', 'shield-check', '점검', '느려짐·소음·발열'], ['repair', 'wrench-simple', '수리', '고장·부품 교체']];
    var days = nextDays();
    var wk = ['일', '월', '화', '수', '목', '금', '토'];
    var err = function (k) { return e[k] ? '<p class="err" id="vs-' + k + '-e">' + icon('exclamation') + e[k] + '</p>' : ''; };
    var inv = function (k) { return e[k] ? ' aria-invalid="true" aria-describedby="vs-' + k + '-e"' : ''; };
    var form = '<form class="stack" data-submit="visit" novalidate>' +
      (Object.keys(e).length ? '<div class="note-yellow" role="alert" tabindex="-1" id="vs-sum"><span class="ic">' + icon('exclamation') + '</span><span class="tx">입력하지 않은 항목이 ' + Object.keys(e).length + '개 있습니다<ul>' + Object.keys(e).map(function (k) { return '<li>' + e[k] + '</li>'; }).join('') + '</ul></span></div>' : '') +
      '<section class="panel"><h2>1. 서비스 종류</h2><fieldset style="border:0;margin:0;padding:0"><legend class="sr-only">서비스 종류</legend><div class="kind-cards">' + kinds.map(function (k) { return '<label class="opt-card"><input type="radio" name="kind" value="' + k[0] + '" data-change="vs-kind"' + (v.kind === k[0] ? ' checked' : '') + '>' + icon(k[1]) + '<b>' + k[2] + '</b><span class="sub">' + k[3] + '</span></label>'; }).join('') + '</div></fieldset>' +
        '<p class="hint" style="margin-top:8px">' + (v.kind === 'install' ? '설치 1회 25,000원 · 코어앤칩에서 산 제품은 모니터 설치 무료' : v.kind === 'check' ? '점검은 무료 · 수리가 필요하면 견적을 먼저 안내드립니다' : '보증 기간 안의 제품 불량은 무상 · 부품비·공임 별도') + '</p></section>' +
      '<section class="panel"><h2>2. 제품과 증상</h2><div class="stack">' +
        '<div class="field"><label for="vs-cat">제품 분류</label><select class="select" id="vs-cat" data-change="vs-f" data-f="cat"' + inv('cat') + '><option value="">선택하세요</option>' + ['노트북', '데스크톱', '모니터', 'PC부품', '키보드·마우스', '주변기기'].map(function (x) { return '<option' + (v.cat === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>' + err('cat') + '</div>' +
        '<div class="field"><label for="vs-model">모델명 <span class="muted" style="font-weight:400">(모르면 비워 두세요)</span></label><input class="input" id="vs-model" value="' + esc(v.model) + '" placeholder="예: 하이렌 27 QHD 165Hz 모니터" data-input="vs-t" data-f="model"></div>' +
        '<div class="field"><label for="vs-symptom">' + (v.kind === 'install' ? '요청 내용' : '증상') + '</label><textarea class="textarea" id="vs-symptom" maxlength="300" placeholder="' + (v.kind === 'install' ? '예: 모니터암에 27인치 모니터 2대 설치' : '예: 전원은 켜지는데 화면이 나오지 않음') + '" data-input="vs-t" data-f="symptom"' + inv('symptom') + '>' + esc(v.symptom) + '</textarea>' + err('symptom') + '</div></div></section>' +
      '<section class="panel"><h2>3. 방문 주소·일정</h2><div class="stack">' +
        '<div class="addr-card" style="border:1px solid #BDBDBD;border-radius:8px;padding:12px 16px;display:flex;justify-content:space-between;gap:12px;align-items:center"><div><b>' + esc(st.address.label) + '</b> · ' + esc(st.address.line1) + ' ' + esc(st.address.line2) + '</div><a class="btn btn-outline" href="#/mypage/address"><span class="btn-face">배송지 관리</span></a></div>' +
        '<fieldset style="border:0;margin:0;padding:0"><legend class="field-label" style="margin-bottom:8px">희망 날짜 <span class="muted" style="font-weight:400">(일요일 휴무)</span></legend><div class="date-cards">' + days.map(function (x) {
          var val = S.fmtDate(x), sun = x.getDay() === 0;
          return '<label class="opt-card"><input type="radio" name="date" value="' + val + '" data-change="vs-date"' + (v.date === val ? ' checked' : '') + (sun ? ' disabled' : '') + '><span class="sub">' + (x.getMonth() + 1) + '월 ' + wk[x.getDay()] + '</span><b>' + x.getDate() + '</b>' + (sun ? '<span class="sub">휴무</span>' : '') + '</label>';
        }).join('') + '</div>' + err('date') + '</fieldset>' +
        '<fieldset style="border:0;margin:0;padding:0"><legend class="field-label" style="margin-bottom:8px">시간대</legend><div class="slot-cards">' + [['am', '오전', '09:00–12:00'], ['pm', '오후', '13:00–18:00']].map(function (s) { return '<label class="opt-card" style="min-height:64px"><input type="radio" name="slot" value="' + s[0] + '" data-change="vs-slot"' + (v.slot === s[0] ? ' checked' : '') + '><b>' + s[1] + '</b><span class="sub num">' + s[2] + '</span></label>'; }).join('') + '</div>' + err('slot') + '</fieldset>' +
        '<div class="field"><label for="vs-phone">연락처</label><input class="input num" id="vs-phone" type="tel" value="' + esc(v.phone) + '" data-input="vs-t" data-f="phone"' + inv('phone') + '>' + err('phone') + '</div>' +
        '<label class="chk-row" for="vs-agree"><input class="chk" type="checkbox" id="vs-agree" data-change="vs-agree"' + (v.agree ? ' checked' : '') + inv('agree') + '><span>[필수] 방문 서비스를 위한 개인정보 수집·이용에 동의합니다</span></label>' + err('agree') +
      '</div></section></form>';
    var kindLbl = { install: '설치', check: '점검', repair: '수리' }[v.kind];
    var side = '<aside class="sum-box" aria-labelledby="vs-sum-t"><h2 id="vs-sum-t">접수 내용</h2><dl><dt>서비스</dt><dd>' + kindLbl + '</dd><dt>제품</dt><dd>' + (v.cat || '–') + '</dd><dt>방문일</dt><dd class="num">' + (v.date || '–') + '</dd><dt>시간대</dt><dd>' + (v.slot === 'am' ? '오전' : v.slot === 'pm' ? '오후' : '–') + '</dd><dt>예상 비용</dt><dd>' + (v.kind === 'install' ? '25,000원' : v.kind === 'check' ? '무료' : '방문 후 견적') + '</dd></dl>' +
      CNC.btn('출장 접수하기', { cls: 'btn-primary btn-xl btn-block', action: 'visit-submit' }) + '<p class="free-note">접수 후 기사님이 하루 전에 전화로 방문 시간을 확인합니다.</p></aside>';
    var html = svcHead('visit', '출장접수', [['홈', '#/'], ['출장·AS', '#/service/visit'], ['출장접수']], 'promo-visit', '기사가 거실 책상에 모니터를 설치하는 모습', '설치·점검·수리 기사님이 집이나 사무실로 찾아갑니다. 희망 날짜와 시간대를 고르면 접수 번호로 진행 상태를 확인할 수 있어요.') +
      '<section class="svc-body gray"><div class="wrap svc-grid">' + form + side + '</div></section>';
    return { title: '출장접수', html: html };
  };
  function clearErr(k) { var v = visitState(); if (v.e[k]) { delete v.e[k]; CNC.refresh(); } }
  // 선택 카드·동의는 화면을 다시 그리지 않고 요약·안내·오류만 바꾼다(선택한 입력이 그대로 남도록)
  function vsSoft() {
    var v = visitState(), tmp = document.createElement('div'); tmp.innerHTML = P.visit().html;
    [['main aside.sum-box', 'aside.sum-box'], ['main .kind-cards + p.hint', '.kind-cards + p.hint'], ['main label[for=vs-symptom]', 'label[for=vs-symptom]']].forEach(function (x) {
      var o = document.querySelector(x[0]), n = tmp.querySelector(x[1]); if (o && n) o.replaceWith(n);
    });
    var sy = document.getElementById('vs-symptom'), nsy = tmp.querySelector('#vs-symptom'); if (sy && nsy) sy.placeholder = nsy.placeholder;
    ['cat', 'date', 'slot', 'agree', 'symptom', 'phone'].forEach(function (k) { if (!v.e[k]) { var er = document.getElementById('vs-' + k + '-e'); if (er) er.remove(); document.querySelectorAll('[aria-describedby="vs-' + k + '-e"]').forEach(function (x) { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); }); } });
    var sum = document.getElementById('vs-sum');
    if (sum) { if (!Object.keys(v.e).length) sum.remove(); else { var ns = tmp.querySelector('#vs-sum'); if (ns) sum.replaceWith(ns); } }
  }
  CNC.changes['vs-kind'] = function (el) { visitState().kind = el.value; vsSoft(); };
  CNC.changes['vs-f'] = function (el) { visitState()[el.getAttribute('data-f')] = el.value; delete visitState().e[el.getAttribute('data-f')]; vsSoft(); };
  CNC.inputs['vs-t'] = function (el) {
    var v = visitState(), k = el.getAttribute('data-f'); v[k] = el.value;
    if (v.e[k] && ((k === 'symptom' && el.value.trim().length >= 5) || (k === 'phone' && /^01\d-?\d{3,4}-?\d{4}$/.test(el.value.trim())))) { delete v.e[k]; el.removeAttribute('aria-invalid'); var er = document.getElementById('vs-' + k + '-e'); if (er) er.remove(); }
  };
  CNC.changes['vs-date'] = function (el) { visitState().date = el.value; delete visitState().e.date; vsSoft(); };
  CNC.changes['vs-slot'] = function (el) { visitState().slot = el.value; delete visitState().e.slot; vsSoft(); };
  CNC.changes['vs-agree'] = function (el) { visitState().agree = el.checked; if (el.checked) delete visitState().e.agree; vsSoft(); };
  CNC.submits.visit = function () { A['visit-submit'](); };
  A['visit-submit'] = function () {
    var v = visitState(), e = v.e = {};
    if (!v.cat) e.cat = '제품 분류를 선택해 주세요.';
    if (v.symptom.trim().length < 5) e.symptom = (v.kind === 'install' ? '요청 내용' : '증상') + '을 5자 이상 적어 주세요.';
    if (!v.date) e.date = '희망 날짜를 골라 주세요.';
    if (!v.slot) e.slot = '시간대를 골라 주세요.';
    if (!/^01\d-?\d{3,4}-?\d{4}$/.test(v.phone.trim())) e.phone = '연락처를 010-0000-0000 형식으로 입력해 주세요.';
    if (!v.agree) e.agree = '개인정보 수집·이용에 동의해 주세요.';
    if (Object.keys(e).length) { CNC.refresh(); var s = document.getElementById('vs-sum'); if (s) { s.scrollIntoView({ block: 'center' }); s.focus({ preventScroll: true }); } return; }
    var st = S.get();
    var no = 'AS' + S.fmtDate(new Date()).replace(/\./g, '').slice(2) + String(Math.floor(1000 + Math.random() * 8999));
    st.visits.unshift({ no: no, date: S.fmtDate(new Date()), ts: Date.now(), kind: { install: '설치', check: '점검', repair: '수리' }[v.kind], product: v.model || v.cat, symptom: v.symptom, stage: 0, tech: '배정 중', eta: v.date, addr: st.address.line1 + ' ' + st.address.line2, slot: v.slot === 'am' ? '오전 (09:00–12:00)' : '오후 (13:00–18:00)', mine: true, fresh: true });
    S.commit(); CNC.view.visit = null; CNC.go('#/service/visit/done/' + no);
  };
  P.visitDone = function (r, no) {
    var x = S.get().visits.filter(function (a) { return a.no === no; })[0]; if (!x) return P.notFound(r);
    var html = CNC.crumbs([['홈', '#/'], ['출장·AS', '#/service/visit'], ['접수 완료']]) +
      '<div class="panel" style="max-width:800px;margin-top:8px"><div class="result-hero"><span class="ok">' + icon('check') + '</span><h1 class="page-title">출장 접수가 완료되었습니다</h1></div>' +
      '<dl class="kv" style="margin-top:16px"><dt>접수번호</dt><dd>' + x.no + '</dd><dt>서비스</dt><dd>' + x.kind + ' · ' + esc(x.product) + '</dd><dt>방문 예정</dt><dd>' + x.eta + ' ' + x.slot + '</dd><dt>주소</dt><dd>' + esc(x.addr) + '</dd><dt>상태</dt><dd>접수 완료 · 기사 배정 중</dd></dl>' +
      '<h2 style="font-size:16px;margin-top:24px">다음 절차</h2><ol style="list-style:decimal;padding-left:20px;margin-top:8px"><li>담당 기사님이 배정되면 문자로 알려 드립니다.</li><li>방문 하루 전 기사님이 전화로 시간을 확인합니다.</li><li>진행 상태는 AS 현황 조회에서 접수번호로 볼 수 있습니다.</li></ol>' +
      '<div class="inline" style="margin-top:24px">' + CNC.btn('AS 현황 조회', { href: '#/service/as?no=' + x.no, cls: 'btn-dark btn-l' }) + CNC.btn('메인으로', { href: '#/', cls: 'btn-outline btn-l' }) + '</div></div>';
    return { title: '출장 접수 완료', html: '<div class="wrap form-page">' + html + '</div>' };
  };

  // ================= AS 현황 조회 =================
  function asCard(x) {
    var steps = D.asStages;
    return '<article class="as-card"><div class="top"><div><b>' + x.no + '</b> ' + (x.fresh ? '<span class="new-flag">새 접수</span>' : '') + '<p class="muted" style="font-size:13px">' + x.date + ' 접수 · ' + x.kind + ' · ' + esc(x.product) + '</p></div><span class="ord-status ' + (x.stage >= 3 ? 'st-done' : x.stage === 0 ? 'st-pay' : 'st-prep') + '">' + steps[x.stage] + (x.stage >= 3 ? '' : ' 단계') + '</span></div>' +
      '<ol class="track" aria-label="AS 진행 단계">' + steps.map(function (s, i) { return '<li class="' + (i <= x.stage ? 'done' : '') + (i === x.stage ? ' cur' : '') + '"' + (i === x.stage ? ' aria-current="step"' : '') + '><span class="d">' + icon(i <= x.stage ? 'check' : ['document', 'calendar', 'tools', 'home'][i]) + '</span>' + s + '</li>'; }).join('') + '</ol>' +
      '<dl class="kv" style="margin-top:16px;grid-template-columns:110px 1fr"><dt>증상·요청</dt><dd style="font-weight:400">' + esc(x.symptom) + '</dd><dt>담당</dt><dd>' + esc(x.tech) + '</dd><dt>' + (x.stage >= 3 ? '완료일' : '방문·출고 예정') + '</dt><dd>' + x.eta + (x.stage >= 3 ? '' : ' · ' + x.slot) + '</dd></dl></article>';
  }
  P.as = function (r) {
    var st = S.get(), q = (r.query.no || '').trim().toUpperCase();
    var found = q ? st.visits.filter(function (x) { return x.no === q; })[0] : null;
    var res = '';
    if (q) res = found ? '<h2 class="sec-title" style="margin:24px 0 12px">조회 결과</h2>' + asCard(found) : '<div class="note-yellow" role="alert" style="margin-top:24px"><span class="ic">' + icon('exclamation') + '</span><span class="tx">조회 결과가 없습니다<ul><li>접수번호 "' + esc(q) + '"를 다시 확인해 주세요. 예: AS2612110042</li></ul></span></div>';
    var mine = st.user ? '<h2 class="sec-title" style="margin:32px 0 12px">내 접수 내역 <span class="muted num">' + st.visits.length + '건</span></h2>' + st.visits.map(asCard).join('') : '<p class="muted" style="margin-top:24px">로그인하면 내 접수 내역이 자동으로 보입니다. <a class="link" href="#/login">로그인</a></p>';
    var html = svcHead('as', 'AS 현황 조회', [['홈', '#/'], ['출장·AS', '#/service/visit'], ['AS 현황 조회']], 'as-repair', '서비스센터 작업대에서 노트북 하판을 열고 수리하는 손', '접수번호로 수리·점검 진행 단계를 확인하세요. 접수 → 입고·방문 예정 → 점검·수리 → 출고·방문 완료 순서로 진행됩니다.') +
      '<section class="svc-body gray"><div class="wrap" style="max-width:960px"><form class="panel" data-submit="as-find" style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:end" role="search"><div class="field"><label for="as-no">접수번호</label><input class="input num" id="as-no" name="no" value="' + esc(q) + '" placeholder="예: AS2612110042" autocomplete="off"></div>' + CNC.btn('조회', { cls: 'btn-dark btn-l', type: 'submit' }) + '</form>' + res + mine + '</div></section>';
    return { title: 'AS 현황 조회', html: html };
  };
  CNC.submits['as-find'] = function (f) { CNC.go('#/service/as' + CNC.qs({ no: f.no.value.trim() })); };

  // ================= 고객센터 =================
  function csShell(active, title, body, crumbs) {
    var tabs = [['home', '고객센터 홈', '#/cs'], ['notice', '공지사항', '#/cs/notice'], ['reviews', '이용후기', '#/cs/reviews'], ['qna', '상품문의', '#/cs/qna'], ['faq', '자주 묻는 질문', '#/cs/faq']];
    var cr = active === 'home' ? [['홈', '#/'], ['고객센터']] : [['홈', '#/'], ['고객센터', '#/cs']].concat(crumbs || [[title]]);
    return '<div class="wrap" style="padding:8px 0 64px">' + CNC.crumbs(cr) +
      '<h1 class="page-title" style="margin:4px 0 16px">' + title + '</h1><nav class="cs-tabs" aria-label="고객센터 메뉴">' + tabs.map(function (t) { return '<a href="' + t[2] + '"' + (t[0] === active ? ' aria-current="page"' : '') + '>' + t[1] + '</a>'; }).join('') + '</nav>' + body + '</div>';
  }
  P.cs = function () {
    var body = '<form class="panel" data-submit="faq-find" role="search" style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:end;background:var(--c-surface);border:0"><div class="field"><label for="cs-q">무엇을 도와드릴까요?</label><input class="input" id="cs-q" name="q" placeholder="예: 반품, 출장, 배송비"></div>' + CNC.btn('찾기', { cls: 'btn-dark btn-l', type: 'submit' }) + '</form>' +
      '<h2 class="sec-title" style="margin:32px 0 16px">자주 찾는 서비스</h2>' + CNC.svcTiles() +
      '<div class="info-split cs-split"><section><div class="sec-head"><h2>최근 공지</h2><a class="link-plain" href="#/cs/notice">전체 보기 ' + icon('arrow-right') + '</a></div><ul class="notice-box" style="display:block;padding:8px 16px">' + D.notices.slice(0, 4).map(function (n) { return '<li><a href="#/cs/notice/' + n.id + '"><span class="t">' + esc(n.title) + '</span><span class="d">' + S.fmtDate(D.daysAgo(n.date)) + '</span></a></li>'; }).join('') + '</ul></section>' +
      '<section><div class="sec-head"><h2>자주 묻는 질문</h2><a class="link-plain" href="#/cs/faq">전체 보기 ' + icon('arrow-right') + '</a></div><div class="faq">' + D.faqs.slice(0, 4).map(faqItem).join('') + '</div></section></div>' +
      '<div class="panel" style="margin-top:32px;display:flex;gap:24px;flex-wrap:wrap;align-items:center;justify-content:space-between"><div><b style="font-size:18px">' + icon('headset') + ' 1588-0000</b><p class="muted">평일 09:00–18:00 · 점심 12:00–13:00 · 주말·공휴일 휴무</p></div>' + CNC.btn('1:1 상품문의 모아보기', { href: '#/cs/qna', cls: 'btn-outline btn-l' }) + '</div>';
    return { title: '고객센터', html: csShell('home', '고객센터', body, []) };
  };
  function faqItem(f) { return '<details><summary><span class="q">Q</span><span class="cat">' + f[0] + '</span><span>' + esc(f[1]) + '</span>' + icon('angle-small-down') + '</summary><p class="a">' + esc(f[2]) + '</p></details>'; }
  CNC.submits['faq-find'] = function (f) { CNC.go('#/cs/faq' + CNC.qs({ q: f.q.value.trim() })); };
  P.notice = function (r) {
    var cat = r.query.cat || '', page = Number(r.query.page || 1), per = 5;
    var list = D.notices.filter(function (n) { return !cat || n.cat === cat; });
    var pages = Math.max(1, Math.ceil(list.length / per)); page = Math.min(page, pages);
    var cats = ['', '배송', '서비스', '교환/반품', '이벤트', '시스템'];
    var body = '<div class="chip-row" style="margin-bottom:12px">' + cats.map(function (c) { return '<a class="chip" href="#/cs/notice' + CNC.qs({ cat: c }) + '"' + (cat === c ? ' aria-current="page"' : '') + '><span class="btn-face">' + (c || '전체') + '</span></a>'; }).join('') + '</div>' +
      '<table class="tbl"><thead><tr><th scope="col" style="width:110px">분류</th><th scope="col">제목</th><th scope="col" style="width:120px">등록일</th></tr></thead><tbody>' +
      list.slice((page - 1) * per, page * per).map(function (n) { return '<tr><td><span class="cat-label' + (n.pin ? ' pin' : '') + '">' + (n.pin ? '중요' : n.cat) + '</span></td><td><a class="t" href="#/cs/notice/' + n.id + '">' + esc(n.title) + '</a></td><td class="num muted">' + S.fmtDate(D.daysAgo(n.date)) + '</td></tr>'; }).join('') +
      (list.length ? '' : '<tr><td colspan="3">이 분류의 공지가 없습니다.</td></tr>') + '</tbody></table>' +
      '<div class="pager" role="navigation" aria-label="페이지">' + Array.from({ length: pages }, function (_, i) { return '<button type="button" data-action="goto" data-h="#/cs/notice' + CNC.qs({ cat: cat, page: i + 1 }) + '"' + (page === i + 1 ? ' aria-current="page"' : '') + ' aria-label="' + (i + 1) + '페이지">' + (i + 1) + '</button>'; }).join('') + '</div>';
    return { title: '공지사항', html: csShell('notice', '공지사항', body) };
  };
  A.goto = function (el) { CNC.go(el.getAttribute('data-h')); };
  P.noticeDetail = function (r, id) {
    var i = D.notices.findIndex(function (n) { return n.id === id; }); if (i < 0) return P.notFound(r);
    var n = D.notices[i], prev = D.notices[i + 1], next = D.notices[i - 1];
    var body = '<article class="notice-detail panel" style="border:0;padding:0"><div class="meta" style="margin-top:8px"><span class="cat-label">' + n.cat + '</span><span class="num">' + S.fmtDate(D.daysAgo(n.date)) + '</span><span>코어앤칩 고객센터</span></div>' +
      '<div class="body">' + n.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div></article>' +
      '<ul class="prevnext">' + (next ? '<li><a href="#/cs/notice/' + next.id + '"><span>다음 글</span>' + esc(next.title) + '</a></li>' : '') + (prev ? '<li><a href="#/cs/notice/' + prev.id + '"><span>이전 글</span>' + esc(prev.title) + '</a></li>' : '') + '</ul>' +
      '<p style="margin-top:16px">' + CNC.btn('목록으로', { href: '#/cs/notice', cls: 'btn-outline' }) + '</p>';
    return { title: n.title, html: csShell('notice', esc(n.title), body, [['공지사항', '#/cs/notice'], [n.cat]]) };
  };
  P.cs_reviews = function (r) {
    var cat = r.query.cat || '';
    var all = [];
    D.products.forEach(function (p) { if (cat && p.cat !== cat) return; S.reviewsOf(p.id).slice(0, 3).forEach(function (x) { all.push({ p: p, x: x }); }); });
    all.sort(function (a, b) { return b.x.ts - a.x.ts; });
    var body = '<div class="chip-row" style="margin-bottom:12px"><a class="chip" href="#/cs/reviews"' + (!cat ? ' aria-current="page"' : '') + '><span class="btn-face">전체</span></a>' + D.categories.map(function (c) { return '<a class="chip" href="#/cs/reviews?cat=' + c.slug + '"' + (cat === c.slug ? ' aria-current="page"' : '') + '><span class="btn-face">' + c.name + '</span></a>'; }).join('') + '</div>' +
      '<ul class="rv-list" style="margin:0;border:1px solid #EEE">' + all.slice(0, 16).map(function (a) {
        return '<li style="display:grid;grid-template-columns:96px 1fr;gap:16px"><a href="#/product/' + a.p.id + '?tab=reviews" style="height:72px;display:grid;place-items:center;background:#F7F7F7;border-radius:4px" aria-label="' + esc(a.p.name) + '"><img src="' + a.p.imgSrc + '" alt="" style="height:60px;object-fit:contain"></a><div><div class="top">' + CNC.stars(a.x.stars) + '<span>' + a.x.who + '</span><span>' + a.x.date + '</span>' + (a.x.mine ? '<span class="new-flag">내 후기</span>' : '') + '</div><h3>' + esc(a.x.title) + '</h3><p>' + esc(a.x.text) + '</p><a class="link-plain" href="#/product/' + a.p.id + '?tab=reviews">' + esc(a.p.name) + ' ' + icon('arrow-right') + '</a></div></li>';
      }).join('') + '</ul>';
    return { title: '이용후기', html: csShell('reviews', '이용후기', body) };
  };
  P.cs_qna = function (r) {
    var stF = r.query.st || '';
    var all = [];
    D.products.forEach(function (p) { S.qnaOf(p.id).slice(0, 2).forEach(function (x) { all.push({ p: p, x: x }); }); });
    all.sort(function (a, b) { return b.x.ts - a.x.ts; });
    if (stF) all = all.filter(function (a) { return stF === 'done' ? a.x.answer : !a.x.answer; });
    var body = '<div class="chip-row" style="margin-bottom:12px">' + [['', '전체'], ['wait', '답변 대기'], ['done', '답변 완료']].map(function (t) { return '<a class="chip" href="#/cs/qna' + CNC.qs({ st: t[0] }) + '"' + (stF === t[0] ? ' aria-current="page"' : '') + '><span class="btn-face">' + t[1] + '</span></a>'; }).join('') + '</div>' +
      '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th scope="col">상태</th><th scope="col">상품</th><th scope="col">문의</th><th scope="col">작성자</th><th scope="col">등록일</th></tr></thead><tbody>' + all.slice(0, 20).map(function (a) {
        var hidden = a.x.secret && !a.x.mine;
        return '<tr><td><span class="ord-status ' + (a.x.answer ? 'st-ship' : 'st-prep') + '">' + (a.x.answer ? '답변 완료' : '답변 대기') + '</span></td><td><a class="t" href="#/product/' + a.p.id + '?tab=qna">' + esc(a.p.name) + '</a></td><td>' + (a.x.secret ? icon('lock') + ' ' : '') + esc(hidden ? '비밀글입니다' : a.x.title) + '</td><td class="muted">' + a.x.who + '</td><td class="num muted">' + a.x.date + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    return { title: '상품문의', html: csShell('qna', '상품문의', body) };
  };
  P.cs_faq = function (r) {
    var q = (r.query.q || '').trim(), cat = r.query.cat || '';
    var cats = ['', '주문/결제', '배송', '취소/반품/교환', '조립PC', '출장·AS', '회원'];
    var list = D.faqs.filter(function (f) { return (!cat || f[0] === cat) && (!q || (f[1] + f[2]).indexOf(q) >= 0 || q.split(/\s+/).some(function (w) { return w && (f[1] + f[2]).indexOf(w) >= 0; })); });
    var body = '<form class="inline" data-submit="faq-find" role="search" style="margin-bottom:12px"><label class="sr-only" for="faq-q">질문 검색</label><input class="input" id="faq-q" name="q" value="' + esc(q) + '" placeholder="예: 반품" style="max-width:360px">' + CNC.btn('찾기', { cls: 'btn-dark btn-l', type: 'submit' }) + '</form>' +
      '<div class="chip-row" style="margin-bottom:12px">' + cats.map(function (c) { return '<a class="chip" href="#/cs/faq' + CNC.qs({ cat: c }) + '"' + (cat === c && !q ? ' aria-current="page"' : '') + '><span class="btn-face">' + (c || '전체') + '</span></a>'; }).join('') + '</div>' +
      (list.length ? '<div class="faq">' + list.map(faqItem).join('') + '</div>' : '<div class="empty"><h2>"' + esc(q) + '"에 맞는 질문이 없습니다</h2><p>다른 낱말로 찾거나 상품문의로 남겨 주세요.</p><div class="chip-row">' + CNC.btn('전체 질문 보기', { href: '#/cs/faq', cls: 'btn-outline' }) + '</div></div>');
    return { title: '자주 묻는 질문', html: csShell('faq', '자주 묻는 질문', body) };
  };
})();
