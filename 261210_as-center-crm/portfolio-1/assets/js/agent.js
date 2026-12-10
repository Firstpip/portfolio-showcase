/* 모아린 AS센터 — 상담원 화면(index.html). 해시 라우팅 #/dashboard … */
(function () {
  'use strict';
  var App = window.App; App.APP = 'agent';
  var db = function () { return App.db; };
  var esc = App.esc, ic = App.icon, F = App.fmt;

  /* =========================================================
   * 공통 동작: 메시지 발송, 단계 변경, 결제
   * ========================================================= */
  App.fillTpl = function (tplId, ctx) {
    var t = App.tpl(tplId); if (!t) return ctx.text || '';
    var c = App.cust(ctx.customerId) || {}; var a = ctx.asId ? App.asCase(ctx.asId) : null;
    var inv = a && a.invoice ? a.invoice : null; var amt = inv ? inv.parts + inv.labor : 0;
    var map = { '고객명': c.name || '고객', '제품명': a ? App.prod(a.model).name : (c.products && c.products[0] ? App.prod(c.products[0].model).name : '제품'),
      '접수번호': a ? a.id : '—', '금액': F.won(amt), '부품비': F.n(inv ? inv.parts : 0), '공임': F.n(inv ? inv.labor : 0),
      '결제링크': 'https://pay.moarin.example/p/' + (ctx.payId || 'P') + '7k2q', '택배사': a && a.courier ? a.courier : '모아택배', '송장번호': a && a.tracking ? a.tracking : '—', '수거일': '12/11(금) 오전 10시' };
    return t.body.replace(/#\{([^}]+)\}/g, function (m, k) { return map[k] !== undefined ? map[k] : m; });
  };
  App.sendMessage = function (o) {
    var c = App.cust(o.customerId);
    var m = { id: 'M' + App.nextSeq(), at: App.stamp(), channel: o.channel || 'alimtalk', customerId: o.customerId, templateId: o.templateId || null, kind: o.kind || 'manual',
      auto: !!o.auto, status: 'pending', reason: '', staffId: o.auto ? null : App.me().id, seq: App.db.seq, text: o.text || App.fillTpl(o.templateId, o), asId: o.asId || null, payId: o.payId || null };
    db().messages.unshift(m); App.save();
    setTimeout(function () {
      var mm = App.by(db().messages, m.id); if (!mm) return;
      var phone = o.phone || (c && c.phone) || '';
      if (!App.phoneValid(phone)) { mm.status = 'failed'; mm.reason = '번호 형식 오류(자릿수 부족)'; App.toast('발송 실패 1건', '문자·알림톡에서 번호를 확인하고 다시 보내세요', 'fail'); }
      else mm.status = 'sent';
      App.save(); App.softRefresh();
    }, o.delay === undefined ? 800 : o.delay);
    return m;
  };
  function ruleOn(trigger) { var r = db().autoRules.filter(function (x) { return x.trigger === trigger; })[0]; return r && r.on ? r : null; }
  var DEFAULT_INV = { 'WM-2410': [32000, 13000], 'RF-8600': [86000, 30000], 'AP-330': [18000, 12000], 'RV-720': [54000, 20000], 'EC-106': [22000, 12000], 'DW-1200': [42000, 25000], 'DH-160': [61000, 22000], 'VC-950': [48000, 15000] };
  App.setStage = function (a, stage, quiet) {
    if (a.stage === stage) return;
    a.stage = stage; a.history.push({ stage: stage, at: App.stamp(), by: App.me().id });
    if (stage === 'repair' && !a.invoice) { var d = DEFAULT_INV[a.model] || [30000, 15000]; a.invoice = { parts: d[0], labor: d[1] }; }
    if (stage === 'ship' && !a.tracking) { a.courier = '모아택배'; a.tracking = '6120' + a.id.slice(-4) + String(1000 + (App.db.seq % 9000)).slice(-4); }
    var k = a.consultId ? App.by(db().consults, a.consultId) : null;
    if (k) k.status = App.stageName(stage);
    App.save();
    var r = stage === 'pickup' ? ruleOn('pickup') : stage === 'ship' ? ruleOn('ship-notice') : null;
    if (r) App.sendMessage({ customerId: a.customerId, templateId: r.templateId, kind: r.trigger, auto: true, asId: a.id });
    if (!quiet) App.toast(stage === 'done' ? 'AS를 완료했습니다' : 'AS 단계를 ‘' + App.stageName(stage) + '’(으)로 바꿨습니다', r ? '자동 발송: ' + App.KIND[r.trigger] : a.id);
  };
  var approvalSeq = 0;
  function newApproval() { approvalSeq++; return approvalSeq === 1 ? '31852690' : String(52800000 + (App.db.seq * 7919) % 900000).replace(/404/g, '415'); }
  App.markPaid = function (p, via) {
    if (!p || p.status === 'paid') return;
    p.status = 'paid'; p.paidAt = App.stamp(); if (p.method === 'card') p.approval = newApproval();
    App.save();
    App.toast('결제 완료 · ' + F.won(p.amount), (via || '결제 대행 통지') + ' · 승인 번호 ' + (p.approval || '—'));
    App.softRefresh();
  };
  App.sendPayLink = function (a) {
    var amt = a.invoice.parts + a.invoice.labor;
    var p = a.payId ? App.by(db().payments, a.payId) : null;
    if (!p || p.status === 'expired') {
      p = { id: 'P' + App.nextSeq(), at: App.stamp(), customerId: a.customerId, asId: a.id, amount: amt, method: 'card', status: 'pending', approval: '', paidAt: '' };
      db().payments.unshift(p); a.payId = p.id;
    } else { p.at = App.stamp(); p.status = 'pending'; }
    App.save();
    App.sendMessage({ customerId: a.customerId, channel: 'sms', templateId: 'T4', kind: 'pay-link', auto: false, asId: a.id, payId: p.id, delay: 600 });
    var pid = p.id;
    setTimeout(function () { var pp = App.by(db().payments, pid); if (pp && pp.status === 'pending') App.markPaid(pp, '결제 대행 통지(카드)'); }, 8000);
    return p;
  };

  /* =========================================================
   * 전화(인터넷전화 연동 — 샘플 수신 1건)
   * ========================================================= */
  var SAMPLE_CALL = { phone: '010-2481-7735', customerId: 'C001' };
  function callState() { try { return JSON.parse(sessionStorage.getItem(App.CALL_KEY)) || { phase: 'none' }; } catch (e) { return { phase: 'none' }; } }
  function setCall(s) { try { sessionStorage.setItem(App.CALL_KEY, JSON.stringify(s)); } catch (e) { /* 무시 */ } App.call = s; updateWidget(); }
  App.call = callState();
  if (App.call.phase === 'ringing') App.call.phase = 'waiting';
  var tick = null;
  function widgetHtml() {
    var s = App.call, me = App.me();
    var label, icon = 'phone', state = s.phase;
    if (s.phase === 'ringing') { label = '전화 수신 중 · ' + s.phone; icon = 'phone-incoming'; }
    else if (s.phase === 'waiting') { label = '대기 중 전화 1'; icon = 'phone-incoming'; }
    else if (s.phase === 'oncall' || s.phase === 'dialing') {
      var c = App.cust(s.customerId); var sec = Math.max(0, Math.floor((Date.now() - s.startedAt) / 1000));
      label = s.phase === 'dialing' ? '발신 중 · ' + s.phone : '통화 중 ' + F.clock(sec) + ' · ' + (c ? c.name : s.phone); icon = s.phase === 'dialing' ? 'phone-outgoing' : 'phone-call';
    } else { label = '내선 ' + (me ? me.ext : '201') + ' · 수신 대기'; state = 'idle'; }
    return '<button type="button" class="call-widget" data-testid="call-widget" data-state="' + state + '" data-action="call-widget" aria-live="polite">' + (state === 'idle' ? '<span class="cw-dot" aria-hidden="true"></span>' : '') + ic(icon) + '<span class="cw-text">' + esc(label) + '</span>' + (state === 'waiting' || state === 'oncall' || state === 'dialing' ? '<span class="cw-dot" aria-hidden="true"></span>' : '') + '</button>' +
      ((s.phase === 'oncall' || s.phase === 'dialing') ? '<button type="button" class="btn btn-outline" data-action="call-end">' + ic('phone-off') + '통화 종료</button>' : '');
  }
  function updateWidget() {
    var box = document.querySelector('.cw-box'); if (box) box.innerHTML = widgetHtml();
    if ((App.call.phase === 'oncall' || App.call.phase === 'dialing') && !tick) tick = setInterval(function () {
      if (App.call.phase === 'dialing' && Date.now() - App.call.startedAt > 2000) { App.call.phase = 'oncall'; App.call.startedAt = Date.now(); setCall(App.call); return; }
      var t = document.querySelector('.cw-box .cw-text');
      if (t && (App.call.phase === 'oncall')) { var c = App.cust(App.call.customerId); t.textContent = '통화 중 ' + F.clock(Math.floor((Date.now() - App.call.startedAt) / 1000)) + ' · ' + (c ? c.name : App.call.phone); }
    }, 1000);
    if (!(App.call.phase === 'oncall' || App.call.phase === 'dialing') && tick) { clearInterval(tick); tick = null; }
  }
  function logAccess(customerId, screen) {
    var me = App.me();
    db().accessLogs.unshift({ id: 'A' + App.nextSeq(), at: App.stamp(), staffId: me.id, customerId: customerId, screen: screen, ip: '10.20.3.' + (11 + Number(me.id.slice(1))), seq: App.db.seq });
    App.save();
  }
  function ring() {
    var c = App.cust(SAMPLE_CALL.customerId);
    setCall({ phase: 'ringing', phone: SAMPLE_CALL.phone, customerId: c ? c.id : null });
    showIncoming();
    if (c) logAccess(c.id, '수신 팝업');
  }
  function showIncoming() {
    var old = document.querySelector('.incoming'); if (old) old.remove();
    var s = App.call; var c = App.cust(s.customerId);
    var el = document.createElement('section'); el.className = 'incoming'; el.setAttribute('data-testid', 'incoming-call'); el.setAttribute('role', 'region'); el.setAttribute('aria-label', '수신 전화'); el.setAttribute('aria-live', 'assertive');
    if (c) {
      var ks = App.sortDesc(db().consults.filter(function (k) { return k.customerId === c.id; }));
      var last = ks[0]; var unpaid = db().payments.filter(function (p) { return p.customerId === c.id && p.status !== 'paid'; }).reduce(function (a, p) { return a + p.amount; }, 0);
      var prods = c.products.map(function (p) { return App.prod(p.model).name + ' ' + p.model; });
      el.innerHTML = '<div class="inc-id"><div class="incoming-head"><span class="live">' + ic('phone-incoming') + '수신 전화</span><span>· 인터넷전화 내선 ' + esc(App.me().ext) + '</span></div>' +
        '<div class="incoming-num num">' + esc(s.phone) + '</div></div>' +
        '<dl class="inc-kv"><div><dt>고객</dt><dd><strong>' + esc(c.name) + '</strong> · ' + esc(c.addr.split(' ').slice(0, 2).join(' ')) + '</dd></div><div><dt>등록일</dt><dd>' + esc(c.since) + '</dd></div>' +
        '<div><dt>보유 제품</dt><dd>' + esc(prods[0] || '—') + (prods.length > 1 ? ' 외 ' + (prods.length - 1) : '') + '</dd></div>' +
        '<div><dt>최근 상담</dt><dd>' + (last ? F.md(last.at) + ' ' + esc(App.TYPE[last.type]) + ' ' + esc(last.status === '완료' && last.type === 'as' ? '발송 완료' : last.status) : '없음') + '</dd></div>' +
        '<div><dt>미결제</dt><dd>' + F.won(unpaid) + '</dd></div></dl>' +
        '<div class="incoming-actions"><button type="button" class="btn btn-primary btn-lg" data-testid="incoming-open" data-action="incoming-open">' + ic('user') + '고객 화면 열기</button><button type="button" class="btn btn-outline btn-lg" data-action="incoming-later">나중에</button></div>';
    } else {
      el.innerHTML = '<div class="inc-id"><div class="incoming-head"><span class="live">' + ic('phone-incoming') + '수신 전화</span></div><div class="incoming-num num">' + esc(s.phone) + '</div></div><p class="muted">등록되지 않은 번호</p>' +
        '<div class="incoming-actions"><button type="button" class="btn btn-primary btn-lg" data-action="customer-new" data-phone="' + esc(s.phone) + '">새 고객으로 등록</button><button type="button" class="btn btn-outline btn-lg" data-action="incoming-later">나중에</button></div>';
    }
    // 화면을 가리지 않게 머리글 바로 아래 본문 흐름에 넣는다(화면을 다시 그리면 afterRender에서 다시 넣음)
    document.body.classList.add('call-ringing');
    var host = document.querySelector('.inset > .content');
    if (host) host.parentNode.insertBefore(el, host); else document.body.appendChild(el);
  }
  App.actions['call-widget'] = function () {
    var s = App.call;
    if (s.phase === 'none') ring();
    else if (s.phase === 'waiting') { s.phase = 'ringing'; setCall(s); showIncoming(); }
    else if (s.phase === 'ringing') { var p = document.querySelector('.incoming'); if (p) p.querySelector('button').focus(); else showIncoming(); }
    else if (s.phase === 'oncall' || s.phase === 'dialing') { if (s.customerId) location.hash = '#/customers/' + s.customerId; }
    else location.hash = '#/calls';
  };
  App.actions['incoming-later'] = function () {
    var p = document.querySelector('.incoming'); if (p) p.remove(); document.body.classList.remove('call-ringing');
    App.call.phase = 'waiting'; setCall(App.call);
  };
  App.actions['incoming-open'] = function () {
    var p = document.querySelector('.incoming'); if (p) p.remove(); document.body.classList.remove('call-ringing');
    var s = App.call; s.phase = 'oncall'; s.startedAt = Date.now(); s.dir = 'in'; setCall(s);
    if (location.hash === '#/customers/' + s.customerId) App.refresh(); else location.hash = '#/customers/' + s.customerId;
  };
  App.actions['call-end'] = function () {
    var s = App.call; var sec = s.phase === 'oncall' ? Math.max(1, Math.floor((Date.now() - s.startedAt) / 1000)) : 0;
    db().calls.unshift({ id: 'L' + App.nextSeq(), at: App.stamp(), dir: s.phase === 'dialing' && !sec ? 'out' : (s.dir || 'in'), phone: s.phone, customerId: s.customerId, sec: sec, staffId: App.me().id, rec: sec > 0, seq: App.db.seq, created: true });
    App.save(); setCall({ phase: 'done' });
    App.toast('통화를 종료했습니다', '통화 기록에 저장 · ' + (sec ? F.dur(sec) + ' · 녹음 있음' : '연결 전 종료'));
    App.softRefresh();
  };
  App.actions['call-out'] = function (el) {
    var c = App.cust(el.dataset.id); if (!c) return;
    if (App.call.phase === 'oncall' || App.call.phase === 'dialing') { App.toast('통화 중입니다', '먼저 [통화 종료]를 누르세요', 'info'); return; }
    var p = document.querySelector('.incoming'); if (p) p.remove(); document.body.classList.remove('call-ringing');
    setCall({ phase: 'dialing', phone: c.phone, customerId: c.id, startedAt: Date.now(), dir: 'out' });
  };

  /* =========================================================
   * 녹음 재생 막대
   * ========================================================= */
  var player = null;
  App.actions['play-rec'] = function (el) {
    var call = App.by(db().calls, el.dataset.id); if (!call) return;
    if (player) player.close();
    var c = App.cust(call.customerId);
    var bar = document.createElement('div'); bar.className = 'player'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', '녹음 재생');
    var pos = 0, rate = 1, playing = true, total = call.sec;
    function draw() {
      bar.innerHTML = '<button type="button" class="btn btn-ghost btn-icon" data-p="toggle" aria-label="' + (playing ? '일시정지' : '재생') + '">' + ic(playing ? 'player-pause' : 'player-play') + '</button>' +
        '<div class="p-title">' + esc((c ? c.name : call.phone) + ' · ' + F.dt(call.at)) + '<span>' + (call.dir === 'out' ? '발신' : '수신') + ' 통화 녹음 · 상담원 ' + esc(App.staff(call.staffId).name) + '</span></div>' +
        '<div class="p-track" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + Math.floor(pos) + '" aria-label="재생 위치"><span style="width:' + (pos / total * 100).toFixed(1) + '%"></span></div>' +
        '<span class="p-time num">' + F.clock(Math.floor(pos)) + ' / ' + F.clock(total) + '</span>' +
        '<button type="button" class="btn btn-outline" data-p="rate" aria-label="재생 속도 ' + rate.toFixed(1) + '배">' + rate.toFixed(1) + '×</button>' +
        '<button type="button" class="btn btn-ghost btn-icon" data-p="close" aria-label="재생 막대 닫기">' + ic('x') + '</button>';
    }
    draw(); document.body.appendChild(bar); document.body.classList.add('has-player');
    var timer = setInterval(function () { if (!playing) return; pos = Math.min(total, pos + rate); if (pos >= total) playing = false; draw(); }, 1000);
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-p]'); if (!b) return;
      if (b.dataset.p === 'toggle') { playing = !playing; if (pos >= total) pos = 0; }
      if (b.dataset.p === 'rate') rate = rate === 1 ? 1.5 : 1;
      if (b.dataset.p === 'close') { player.close(); return; }
      draw(); bar.querySelector('[data-p="' + b.dataset.p + '"]').focus();
    });
    player = { close: function () { clearInterval(timer); bar.remove(); document.body.classList.remove('has-player'); player = null; } };
    bar.querySelector('[data-p="toggle"]').focus();
  };

  /* =========================================================
   * 상단 고객 검색
   * ========================================================= */
  function searchCustomers(q) {
    q = (q || '').trim(); if (!q) return [];
    var digits = q.replace(/\D/g, '');
    return db().customers.filter(function (c) {
      return (c.name.indexOf(q) >= 0) || (digits.length >= 2 && c.phone.replace(/\D/g, '').indexOf(digits) >= 0);
    }).slice(0, 8);
  }
  function bindSearch(root) {
    var inp = root.querySelector('#head-search'); if (!inp) return;
    function show() {
      var old = root.querySelector('.search-pop'); if (old) old.remove();
      var q = inp.value.trim(); if (!q) return;
      var list = searchCustomers(q);
      var pop = document.createElement('div'); pop.className = 'search-pop'; pop.id = 'search-results'; pop.setAttribute('role', 'listbox');
      pop.innerHTML = list.length ? list.map(function (c) {
        return '<button type="button" class="search-item" role="option" data-action="open-customer" data-id="' + c.id + '"><span class="cust-avatar" style="width:32px;height:32px;font-size:13px">' + esc(c.name.slice(0, 1)) + '</span><span><strong>' + esc(c.name) + '</strong>' + (c.dup ? ' <span class="badge">중복 번호</span>' : '') + '<span class="sub num">' + esc(c.phone) + ' · ' + esc(c.addr.split(' ').slice(0, 2).join(' ')) + '</span></span></button>';
      }).join('') : '<div class="empty" style="padding:20px 12px">' + ic('search') + '<strong>조건에 맞는 고객이 없습니다</strong><button type="button" class="btn btn-outline" data-action="customer-new" data-phone="' + esc(/\d{9,}/.test(q.replace(/\D/g, '')) ? App.formatPhone(q) : '') + '" data-name="' + esc(/\d/.test(q) ? '' : q) + '">' + ic('user-plus') + '새 고객으로 등록</button></div>';
      inp.closest('.head-search').appendChild(pop);
    }
    inp.addEventListener('input', show);
    inp.addEventListener('focus', show);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { var f = searchCustomers(inp.value)[0]; if (f) { e.preventDefault(); location.hash = '#/customers/' + f.id; } }
      if (e.key === 'ArrowDown') { var b = root.querySelector('.search-pop button'); if (b) { e.preventDefault(); b.focus(); } }
      if (e.key === 'Escape') { var p = root.querySelector('.search-pop'); if (p) p.remove(); }
    });
  }
  App.actions['open-customer'] = function (el) { var p = document.querySelector('.search-pop'); if (p) p.remove(); App.closeAll(); location.hash = '#/customers/' + el.dataset.id; };
  App.actions['focus-search'] = function () { var i = document.getElementById('head-search'); if (i) { i.focus(); i.select(); } };

  /* =========================================================
   * 알림 종
   * ========================================================= */
  function bellItems() {
    var fails = db().messages.filter(function (m) { return m.status === 'failed'; });
    var mism = ruleOn('mismatch') ? db().deposits.filter(function (d) { return d.status === 'mismatch'; }) : [];
    return { fails: fails, mism: mism, n: fails.length + mism.length };
  }
  App.actions.bell = function (el) {
    var b = bellItems();
    var html = '<div class="menu-label"><strong>알림 ' + b.n + '건</strong>발송 실패·입금 불일치</div><div class="menu-sep"></div>';
    b.fails.forEach(function (m) { var c = App.cust(m.customerId); html += '<a class="notif-item" role="menuitem" href="#/messages">' + ic('alert-circle') + '<span><strong>발송 실패</strong> · ' + esc(c ? c.name : '') + ' ' + esc(App.KIND[m.kind] || '') + '<span class="sub">' + esc(m.reason) + ' · ' + F.dt(m.at) + '</span></span></a>'; });
    b.mism.forEach(function (d) { html += '<a class="notif-item" role="menuitem" href="#/deposits">' + ic('alert-triangle') + '<span><strong>입금 금액 불일치</strong> · ' + esc(d.who) + ' ' + F.won(d.amount) + '<span class="sub">청구액 ' + F.won(d.claim ? d.claim.amount : 0) + ' · 관리자 확인 중</span></span></a>'; });
    if (!b.n) html += '<div class="empty" style="padding:16px">새 알림이 없습니다</div>';
    App.menu(el, html, { minWidth: 320 });
  };

  /* =========================================================
   * 오른쪽 창: 상담 등록·상세
   * ========================================================= */
  App.openConsult = function (customerId, consultId) {
    var c = App.cust(customerId); if (!c) return;
    var k = consultId ? App.by(db().consults, consultId) : null;
    var ks = App.sortDesc(db().consults.filter(function (x) { return x.customerId === c.id; }));
    var unpaid = db().payments.filter(function (p) { return p.customerId === c.id && p.status !== 'paid'; }).reduce(function (a, p) { return a + p.amount; }, 0);
    var owned = c.products.map(function (p) { return p.model; });
    var modelOpts = '<option value="">선택 안 함</option><optgroup label="보유 제품">' + owned.map(function (m) { return '<option value="' + m + '"' + (k && k.model === m ? ' selected' : '') + '>' + esc(App.prod(m).name + ' ' + m) + '</option>'; }).join('') + '</optgroup><optgroup label="그 밖의 모델">' +
      Object.keys(db().products).filter(function (m) { return owned.indexOf(m) < 0; }).map(function (m) { return '<option value="' + m + '"' + (k && k.model === m ? ' selected' : '') + '>' + esc(App.prod(m).name + ' ' + m) + '</option>'; }).join('') + '</optgroup>';
    function statusOpts(type, cur) {
      var list = type === 'as' ? (k && k.asId ? ['접수', '수거', '수리', '발송', '완료'] : ['접수']) : ['접수', '처리 중', '완료'];
      return list.map(function (s) { return '<option' + (s === cur ? ' selected' : '') + '>' + s + '</option>'; }).join('');
    }
    var a = k && k.asId ? App.asCase(k.asId) : null;
    var title = k ? '상담 상세' + (a ? ' · 접수 번호 ' + a.id : '') : '상담 등록';
    var body = '<div class="drawer-sum"><strong>' + esc(c.name) + ' · <span class="num" style="color:inherit">' + esc(c.phone) + '</span></strong><span>보유 제품 ' + c.products.length + '개 · 최근 상담 ' + (ks[0] ? F.md(ks[0].at) : '없음') + ' · 미결제 ' + F.won(unpaid) + '</span></div>' +
      '<div class="field"><label for="c-type">상담 유형<span class="req" aria-hidden="true">*</span></label><select class="select" id="c-type" aria-required="true" aria-describedby="c-type-err"' + (k ? ' disabled' : '') + '><option value="">유형 선택</option><option value="as"' + (k && k.type === 'as' ? ' selected' : '') + '>AS 접수</option><option value="order"' + (k && k.type === 'order' ? ' selected' : '') + '>주문</option><option value="general"' + (k && k.type === 'general' ? ' selected' : '') + '>일반 문의</option></select><div class="field-error" id="c-type-err"></div></div>' +
      '<div class="form-grid"><div class="field"><label for="c-model">제품 모델</label><select class="select" id="c-model">' + modelOpts + '</select></div>' +
      '<div class="field"><label for="c-status">진행 상태</label><select class="select" id="c-status"' + (a ? ' disabled' : '') + '>' + statusOpts(k ? k.type : 'as', k ? k.status : '접수') + '</select></div></div>' +
      (a ? '<p class="field-hint" style="margin-top:-8px">AS 단계는 고객 화면의 ‘진행 중 AS’에서 바꿉니다(현재 ' + esc(App.stageName(a.stage)) + ').</p>' : '') +
      '<div class="field"><label for="c-symptom">증상<span class="req" aria-hidden="true">*</span></label><textarea class="textarea" id="c-symptom" rows="2" aria-required="true" aria-describedby="c-symptom-err" placeholder="고객이 말한 증상">' + esc(k ? k.symptom : '') + '</textarea><div class="field-error" id="c-symptom-err"></div></div>' +
      '<div class="field"><label for="c-action">처리 방법</label><input class="input" id="c-action" value="' + esc(k ? k.action : '') + '" placeholder="예: 방문 수거 후 점검"></div>' +
      '<div class="field"><label for="c-memo">' + (k ? '메모 추가' : '메모') + '</label><textarea class="textarea" id="c-memo" rows="2" placeholder="다음 상담원이 알아야 할 내용"></textarea></div>' +
      '<label class="check-row"><input type="checkbox" class="check" id="c-recheck"' + (k && k.recheck ? ' checked' : '') + '>재확인 필요(현황판 ‘재확인 필요’에 표시)</label>' +
      (k && k.memos.length ? '<div class="field"><span class="label">누적 메모 ' + k.memos.length + '개</span><ul class="memo-list">' + k.memos.slice().reverse().map(function (m) { return '<li><span class="sub">' + esc(App.staff(m.by).name) + ' · ' + F.dt(m.at) + '</span>' + esc(m.text) + '</li>'; }).join('') + '</ul></div>' : '');
    App.drawer({ title: title, desc: k ? esc(F.dtFull(k.at) + ' · ' + App.TYPE_LONG[k.type] + ' · 담당 ' + App.staff(k.staffId).name) : '전화 상담 내용을 기록합니다. 저장하면 상담 목록 맨 위에 추가됩니다.', testid: 'consult-drawer', body: body,
      foot: '<button type="button" class="btn btn-primary btn-lg" data-testid="consult-save" data-role="save">저장</button><button type="button" class="btn btn-outline btn-lg" data-close>닫기</button>',
      onOpen: function (el, layer) {
        var typeSel = el.querySelector('#c-type');
        typeSel.addEventListener('change', function () { el.querySelector('#c-status').innerHTML = statusOpts(typeSel.value || 'as', '접수'); clearErr('c-type'); });
        el.querySelector('#c-symptom').addEventListener('input', function () { clearErr('c-symptom'); });
        function clearErr(id) { var f = el.querySelector('#' + id); f.removeAttribute('aria-invalid'); el.querySelector('#' + id + '-err').textContent = ''; }
        function err(id, msg) { var f = el.querySelector('#' + id); f.setAttribute('aria-invalid', 'true'); el.querySelector('#' + id + '-err').innerHTML = ic('alert-circle', 'icon-sm') + esc(msg); }
        el.querySelector('[data-role=save]').addEventListener('click', function () {
          var type = typeSel.value, sym = el.querySelector('#c-symptom').value.trim();
          var bad = false;
          if (!type) { err('c-type', '상담 유형을 고르세요'); bad = true; }
          if (!sym) { err('c-symptom', '증상을 입력하세요'); bad = true; }
          if (bad) { el.querySelector('[aria-invalid=true]').focus(); return; }
          var memo = el.querySelector('#c-memo').value.trim(), me = App.me();
          var model = el.querySelector('#c-model').value, action = el.querySelector('#c-action').value.trim(), recheck = el.querySelector('#c-recheck').checked;
          if (k) {
            k.model = model; k.symptom = sym; k.action = action; k.recheck = recheck;
            if (!a) k.status = el.querySelector('#c-status').value;
            if (memo) k.memos.push({ at: App.stamp(), by: me.id, text: memo });
            App.save(); layer.dirty = false; layer.close();
            App.toast('상담을 저장했습니다', memo ? '메모가 누적되었습니다(' + k.memos.length + '개)' : (recheck ? '재확인 필요로 표시' : c.name));
            App.state.flashId = k.id; App.refresh(); return;
          }
          var nk = { id: 'K' + App.nextSeq(), at: App.stamp(), customerId: c.id, type: type, model: model, symptom: sym, action: action, status: el.querySelector('#c-status').value || '접수',
            staffId: me.id, recheck: recheck, asId: null, memos: memo ? [{ at: App.stamp(), by: me.id, text: memo }] : [], seq: App.db.seq, created: true };
          var sub = '';
          if (type === 'as') {
            var num = 'AS-2612-' + String(210 + db().asCases.filter(function (x) { return x.created; }).length).padStart(4, '0');
            var na = { id: num, customerId: c.id, model: model || (owned[0] || ''), stage: 'receive', receivedAt: nk.at, consultId: nk.id, staffId: me.id, history: [{ stage: 'receive', at: nk.at, by: me.id }], invoice: null, payId: null, courier: '', tracking: '', created: true };
            db().asCases.unshift(na); nk.asId = num; nk.status = '접수'; sub = '진행 중 AS ' + num + ' 접수';
          }
          db().consults.unshift(nk); App.save();
          var r = type === 'as' ? ruleOn('as-received') : null;
          if (r) { App.sendMessage({ customerId: c.id, templateId: r.templateId, kind: 'as-received', auto: true, asId: nk.asId }); sub += ' · 접수 안내 자동 발송'; }
          layer.dirty = false; layer.close();
          App.toast('상담을 저장했습니다', sub || (App.TYPE_LONG[type] + ' · ' + c.name));
          App.state.custTab = 'consults'; App.state.flashId = nk.id;
          if (location.hash !== '#/customers/' + c.id) location.hash = '#/customers/' + c.id; else App.refresh();
        });
      } });
  };
  App.actions['consult-new'] = function (el) { App.openConsult(el.dataset.id); };
  App.actions['consult-open'] = function (el) { var k = App.by(db().consults, el.dataset.id); if (k) { App.openConsult(k.customerId, k.id); if (location.hash.indexOf('#/customers/') !== 0) logAccess(k.customerId, '상담 상세'); } };

  /* 빠른 상담 등록 — 고객 고르기 */
  App.actions['quick-consult'] = function () {
    var recent = App.sortDesc(db().consults).map(function (k) { return k.customerId; }).filter(function (v, i, arr) { return arr.indexOf(v) === i; }).slice(0, 5);
    function list(ids) {
      if (!ids.length) return '<div class="empty" style="padding:16px">' + ic('search') + '<strong>조건에 맞는 고객이 없습니다</strong><button type="button" class="btn btn-outline" data-action="customer-new">' + ic('user-plus') + '새 고객으로 등록</button></div>';
      return ids.map(function (id) { var c = App.cust(id); return '<button type="button" class="search-item" data-pick="' + c.id + '"><span class="cust-avatar" style="width:32px;height:32px;font-size:13px">' + esc(c.name.slice(0, 1)) + '</span><span><strong>' + esc(c.name) + '</strong><span class="sub num">' + esc(c.phone) + '</span></span></button>'; }).join('');
    }
    App.dialog({ title: '빠른 상담 등록', desc: '상담할 고객을 찾아 고르면 상담 등록 창이 열립니다.', confirmDiscard: false,
      body: '<div class="search-box"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' + window.ICONS.search + '</svg><input id="qc-q" placeholder="전화번호 또는 이름" aria-label="고객 검색" autocomplete="off" data-nodirty></div><div><div class="sub" style="margin:0 0 4px 4px" id="qc-cap">최근 상담 고객</div><div id="qc-list" role="list">' + list(recent) + '</div></div>',
      onOpen: function (el, layer) {
        var q = el.querySelector('#qc-q');
        q.addEventListener('input', function () { var r = searchCustomers(q.value).map(function (c) { return c.id; }); el.querySelector('#qc-cap').textContent = q.value.trim() ? '검색 결과 ' + r.length + '명' : '최근 상담 고객'; el.querySelector('#qc-list').innerHTML = list(q.value.trim() ? r : recent); });
        el.addEventListener('click', function (e) { var b = e.target.closest('[data-pick]'); if (!b) return; var id = b.dataset.pick; layer.close(); App.state.openConsultFor = id; if (location.hash === '#/customers/' + id) { App.state.openConsultFor = null; App.openConsult(id); } else location.hash = '#/customers/' + id; });
      } });
  };

  /* 문자·알림톡 보내기 */
  App.actions['new-message'] = function (el) {
    var fixed = el && el.dataset ? el.dataset.id : null;
    var tpls = db().templates;
    var custSel = fixed ? '<input type="hidden" id="m-cust" value="' + fixed + '"><div class="drawer-sum" style="padding-bottom:12px"><strong>' + esc(App.cust(fixed).name) + ' · ' + esc(App.cust(fixed).phone) + '</strong></div>'
      : '<div class="field"><label for="m-cust">받는 고객</label><select class="select" id="m-cust">' + db().customers.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name + ' · ' + c.phone) + '</option>'; }).join('') + '</select></div>';
    App.dialog({ title: '문자·알림톡 보내기', desc: '자주 쓰는 문구를 고르면 고객 정보가 채워집니다.', testid: 'message-dialog', wide: false,
      body: custSel + '<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="label" style="margin-bottom:8px">채널</legend><div class="radio-row"><label class="radio"><input type="radio" name="m-ch" value="alimtalk" checked>알림톡</label><label class="radio"><input type="radio" name="m-ch" value="sms">문자</label></div></fieldset>' +
        '<div class="field"><label for="m-tpl">자주 쓰는 문구</label><select class="select" id="m-tpl">' + tpls.map(function (t) { return '<option value="' + t.id + '">' + esc(t.name) + (t.review === 'approved' ? '' : ' (심사 중 — 문자만)') + '</option>'; }).join('') + '<option value="">직접 작성</option></select></div>' +
        '<div class="field"><label for="m-text">미리보기</label><textarea class="textarea" id="m-text" rows="5"></textarea><div class="field-error" id="m-err"></div></div>',
      foot: '<button type="button" class="btn btn-outline" data-close>취소</button><button type="button" class="btn btn-primary" data-role="send">' + ic('send') + '보내기</button>',
      onOpen: function (dl, layer) {
        // 문구가 필요로 하는 AS·금액·송장이 없으면 미리보기를 비우고 이유를 보여 준다(발송도 막는다)
        function pick() {
          var tid = dl.querySelector('#m-tpl').value, cid = dl.querySelector('#m-cust').value, t = App.tpl(tid);
          var act = db().asCases.filter(function (x) { return x.customerId === cid && x.stage !== 'done'; });
          var withAmt = act.filter(function (x) { return x.invoice && !x.invoice.free && (x.invoice.parts + x.invoice.labor) > 0; });
          var withTrk = act.filter(function (x) { return x.tracking; });
          var a = act[0] || null, why = '';
          if (t && (t.kind === 'as-received' || t.kind === 'pickup') && !a) why = '진행 중인 AS가 없어 ‘' + t.name + '’ 문구를 보낼 수 없습니다. 먼저 상담을 AS 접수로 저장하세요';
          else if (t && (t.kind === 'cost' || t.kind === 'pay-link')) { if (!withAmt.length) why = (a ? '수리비가 확정된 AS가 없어' : '진행 중인 AS가 없어') + ' ‘' + t.name + '’ 문구를 보낼 수 없습니다'; else a = withAmt[0]; }
          else if (t && t.kind === 'ship-notice') { if (!withTrk.length) why = '송장 번호가 입력된 AS가 없어 ‘' + t.name + '’ 문구를 보낼 수 없습니다'; else a = withTrk[0]; }
          return { tid: tid, cid: cid, a: a, why: why };
        }
        function fill() { var r = pick(); var ta = dl.querySelector('#m-text');
          ta.value = r.tid && !r.why ? App.fillTpl(r.tid, { customerId: r.cid, asId: r.a ? r.a.id : null }) : '';
          dl.querySelector('#m-err').textContent = r.why; if (r.why) ta.setAttribute('aria-invalid', 'true'); else ta.removeAttribute('aria-invalid'); }
        fill();
        dl.querySelector('#m-tpl').addEventListener('change', fill);
        var cs = dl.querySelector('select#m-cust'); if (cs) cs.addEventListener('change', fill);
        dl.querySelector('[data-role=send]').addEventListener('click', function () {
          var text = dl.querySelector('#m-text').value.trim(); var tid = dl.querySelector('#m-tpl').value; var chk = pick();
          if (chk.why) { dl.querySelector('#m-text').setAttribute('aria-invalid', 'true'); dl.querySelector('#m-err').textContent = chk.why; return; }
          if (!text) { dl.querySelector('#m-text').setAttribute('aria-invalid', 'true'); dl.querySelector('#m-err').textContent = '보낼 내용을 입력하세요'; return; }
          var ch = dl.querySelector('input[name=m-ch]:checked').value; var t = App.tpl(tid);
          if (ch === 'alimtalk' && t && t.review !== 'approved') { dl.querySelector('#m-err').textContent = '심사 중인 문구는 알림톡으로 보낼 수 없습니다. 문자로 보내세요'; return; }
          var cid = dl.querySelector('#m-cust').value;
          App.sendMessage({ customerId: cid, channel: ch, templateId: tid || null, kind: t ? t.kind : 'manual', auto: false, text: text });
          layer.dirty = false; layer.close();
          App.toast('발송을 요청했습니다', App.cust(cid).name + ' · ' + (ch === 'sms' ? '문자' : '알림톡') + ' — 결과는 문자·알림톡 내역에 표시');
          App.state.custTab = 'messages'; App.refresh();
        });
      } });
  };
  App.actions['msg-retry'] = function (el) {
    var m = App.by(db().messages, el.dataset.id); if (!m) return; var c = App.cust(m.customerId);
    App.dialog({ title: '번호 확인 후 다시 보내기', desc: esc(c.name + ' · ' + (App.KIND[m.kind] || '메시지') + ' · 실패 사유: ' + m.reason),
      body: '<div class="field"><label for="r-phone">받는 번호</label><input class="input num" id="r-phone" value="' + esc(App.phoneValid(c.phone) ? c.phone : '') + '" placeholder="010-0000-0000" inputmode="tel"><div class="field-error" id="r-err"></div></div>' +
        (App.phoneValid(c.phone) ? '' : '<p class="field-hint">고객 정보의 번호(' + esc(c.phone) + ')가 형식에 맞지 않습니다. 고객과 통화해 확인한 번호를 넣으세요. 저장하면 고객 정보도 함께 바뀝니다.</p>'),
      foot: '<button type="button" class="btn btn-outline" data-close>취소</button><button type="button" class="btn btn-primary" data-role="go">' + ic('refresh') + '다시 보내기</button>',
      onOpen: function (dl, layer) {
        dl.querySelector('[data-role=go]').addEventListener('click', function () {
          var ph = App.formatPhone(dl.querySelector('#r-phone').value.trim());
          if (!App.phoneValid(ph)) { dl.querySelector('#r-phone').setAttribute('aria-invalid', 'true'); dl.querySelector('#r-err').textContent = '휴대전화 번호 형식(010-0000-0000)으로 입력하세요'; return; }
          if (c.phone !== ph) c.phone = ph;
          m.status = 'pending'; m.reason = ''; m.at = App.stamp(); m.seq = App.nextSeq(); App.save(); layer.dirty = false; layer.close(); App.refresh();
          setTimeout(function () { m = App.by(db().messages, m.id); m.status = 'sent'; App.save(); App.toast('다시 보냈습니다', c.name + ' · 발송 완료'); App.softRefresh(); }, 800);
        });
      } });
  };

  /* 고객 등록·수정 */
  App.actions['customer-new'] = function (el) { openCustomerForm(null, el && el.dataset ? { phone: el.dataset.phone, name: el.dataset.name } : {}); };
  App.actions['customer-edit'] = function (el) { openCustomerForm(App.cust(el.dataset.id)); };
  function openCustomerForm(c, pre) {
    pre = pre || {};
    App.dialog({ title: c ? '고객 정보 수정' : '고객 등록', desc: c ? esc(c.name + ' · 고객 번호 ' + c.id) : '같은 번호가 이미 있으면 중복 번호로 표시합니다.',
      body: '<div class="form-grid"><div class="field"><label for="f-name">이름<span class="req" aria-hidden="true">*</span></label><input class="input" id="f-name" value="' + esc(c ? c.name : pre.name || '') + '"><div class="field-error" id="f-name-err"></div></div>' +
        '<div class="field"><label for="f-phone">전화번호<span class="req" aria-hidden="true">*</span></label><input class="input num" id="f-phone" inputmode="tel" placeholder="010-0000-0000" value="' + esc(c ? c.phone : pre.phone || '') + '"><div class="field-error" id="f-phone-err"></div></div></div>' +
        '<div class="field"><label for="f-addr">주소</label><input class="input" id="f-addr" value="' + esc(c ? c.addr : '') + '"></div>' +
        '<div class="field"><label for="f-memo">고객 메모</label><textarea class="textarea" id="f-memo" rows="2">' + esc(c ? c.memo : '') + '</textarea></div>',
      foot: '<button type="button" class="btn btn-outline" data-close>취소</button><button type="button" class="btn btn-primary" data-role="save">저장</button>',
      onOpen: function (dl, layer) {
        var ph = dl.querySelector('#f-phone');
        ph.addEventListener('blur', function () { ph.value = App.formatPhone(ph.value); });
        dl.querySelector('[data-role=save]').addEventListener('click', function () {
          var name = dl.querySelector('#f-name').value.trim(), phone = App.formatPhone(ph.value.trim()); var bad = false;
          ['f-name', 'f-phone'].forEach(function (id) { dl.querySelector('#' + id).removeAttribute('aria-invalid'); dl.querySelector('#' + id + '-err').textContent = ''; });
          if (!name) { dl.querySelector('#f-name').setAttribute('aria-invalid', 'true'); dl.querySelector('#f-name-err').textContent = '이름을 입력하세요'; bad = true; }
          if (!App.phoneValid(phone)) { ph.setAttribute('aria-invalid', 'true'); dl.querySelector('#f-phone-err').textContent = '010-0000-0000 형식으로 입력하세요'; bad = true; }
          if (bad) return;
          var target = c;
          if (!c) { target = { id: 'C' + String(App.nextSeq()), name: name, phone: phone, addr: '', since: App.TODAY, memo: '', dup: null, products: [], created: true, seqAdd: App.db.seq }; db().customers.unshift(target); }
          target.name = name; target.phone = phone; target.addr = dl.querySelector('#f-addr').value.trim(); target.memo = dl.querySelector('#f-memo').value.trim();
          var same = db().customers.filter(function (x) { return x !== target && x.phone === phone; });
          var note = '';
          if (same.length) { var g = same[0].dup || ('G' + App.nextSeq()); same.forEach(function (x) { x.dup = g; }); target.dup = g; note = '같은 번호 고객이 있어 ‘중복 번호’로 표시했습니다'; }
          App.save(); layer.dirty = false; layer.close();
          App.toast(c ? '고객 정보를 저장했습니다' : '고객을 등록했습니다', note || (name + ' · ' + phone));
          if (!c) location.hash = '#/customers/' + target.id; else App.refresh();
        });
      } });
  }
  App.actions['product-add'] = function (el) {
    var c = App.cust(el.dataset.id);
    App.dialog({ title: '보유 제품 추가', desc: esc(c.name + '님이 가진 제품을 등록합니다.'),
      body: '<div class="field"><label for="p-model">제품</label><select class="select" id="p-model">' + Object.keys(db().products).map(function (m) { return '<option value="' + m + '">' + esc(App.prod(m).name + ' ' + m) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="p-date">구입일</label><input class="input" id="p-date" type="date" value="2026-12-01" max="2026-12-10"></div>',
      foot: '<button type="button" class="btn btn-outline" data-close>취소</button><button type="button" class="btn btn-primary" data-role="save">추가</button>',
      onOpen: function (dl, layer) {
        dl.querySelector('[data-role=save]').addEventListener('click', function () {
          var m = dl.querySelector('#p-model').value; c.products.unshift({ model: m, bought: dl.querySelector('#p-date').value || App.TODAY, added: true });
          App.save(); layer.dirty = false; layer.close(); App.toast('보유 제품을 추가했습니다', App.prod(m).name + ' ' + m); App.refresh();
        });
      } });
  };
  App.actions['dup-compare'] = function (el) {
    var c = App.cust(el.dataset.id); var group = db().customers.filter(function (x) { return x.dup && x.dup === c.dup; });
    function card(x) {
      var n = db().consults.filter(function (k) { return k.customerId === x.id; }).length;
      return '<div class="card' + (x.primary ? ' is-primary' : '') + '"><div class="inline" style="justify-content:space-between"><strong>' + esc(x.name) + '</strong>' + (x.primary ? '<span class="badge badge-solid">' + ic('check') + '대표 고객</span>' : '<span class="badge">' + esc(x.id) + '</span>') + '</div>' +
        '<dl class="kv" style="grid-template-columns:56px 1fr"><dt>번호</dt><dd class="num">' + esc(x.phone) + '</dd><dt>주소</dt><dd>' + esc(x.addr) + '</dd><dt>등록일</dt><dd>' + esc(x.since) + '</dd><dt>제품</dt><dd>' + esc(x.products.map(function (p) { return App.prod(p.model).name; }).join(', ') || '없음') + '</dd><dt>상담</dt><dd>' + n + '건</dd></dl>' +
        '<button type="button" class="btn btn-outline btn-block" style="margin-top:12px" data-primary="' + x.id + '"' + (x.primary ? ' disabled' : '') + '>' + (x.primary ? '대표 고객으로 지정됨' : '이 고객을 대표로 지정') + '</button></div>';
    }
    App.dialog({ title: '같은 번호 고객 비교', desc: esc(c.phone + '로 ' + group.length + '명이 등록되어 있습니다. 대표 고객을 정하면 수신 전화가 그 고객으로 열립니다.'), wide: true, confirmDiscard: false,
      body: '<div class="cmp">' + group.map(card).join('') + '</div>',
      foot: '<button type="button" class="btn btn-outline" data-close>닫기</button>',
      onOpen: function (dl, layer) {
        dl.addEventListener('click', function (e) { var b = e.target.closest('[data-primary]'); if (!b) return; group.forEach(function (x) { x.primary = x.id === b.dataset.primary; }); App.save(); layer.close(); App.toast('대표 고객을 지정했습니다', App.cust(b.dataset.primary).name + ' · ' + b.dataset.primary); App.refresh(); });
      } });
  };

  /* AS 단계 */
  App.actions['as-next'] = function (el) {
    var a = App.asCase(el.dataset.id); var i = App.stageIdx(a.stage);
    App.setStage(a, i >= 3 ? 'done' : App.STAGES[i + 1].id); App.refresh();
  };
  App.changes['as-stage'] = function (el) { var a = App.asCase(el.dataset.id); App.setStage(a, el.value); App.refresh(); };
  App.actions['pay-link-send'] = function (el) {
    var a = App.asCase(el.dataset.id); var c = App.cust(a.customerId); var amt = a.invoice.parts + a.invoice.labor;
    var preview = App.fillTpl('T4', { customerId: c.id, asId: a.id, payId: 'P' + (App.db.seq + 1) });
    App.dialog({ title: '결제 링크 문자 보내기', desc: esc(c.name + ' · ' + c.phone + ' · 수리비 ' + F.won(amt)), testid: 'send-dialog', confirmDiscard: false,
      body: '<div class="field"><span class="label">보낼 문구 — 결제 링크</span><div class="preview">' + esc(preview) + '</div></div><p class="field-hint">결제가 끝나면 결제 대행 통지로 ‘결제 완료’가 자동 표시됩니다. 통지가 늦으면 [결제 확인]을 누르세요.</p>',
      foot: '<button type="button" class="btn btn-outline" data-close>취소</button><button type="button" class="btn btn-primary" data-testid="send-confirm" data-role="send">' + ic('send') + '보내기</button>',
      onOpen: function (dl, layer) {
        dl.querySelector('[data-role=send]').addEventListener('click', function () { App.sendPayLink(a); layer.close(); App.toast('결제 링크를 보냈습니다', '결제 상태: 결제 대기'); App.state.custTab = App.state.custTab || 'consults'; App.refresh(); });
      } });
  };
  App.actions['pay-check'] = function (el) { var p = App.by(db().payments, el.dataset.id); App.markPaid(p, '결제 확인'); App.refresh(); };
  App.actions['pay-resend'] = function (el) { var p = App.by(db().payments, el.dataset.id); var a = App.asCase(p.asId); if (a && a.invoice) { App.sendPayLink(a); App.toast('결제 링크를 다시 보냈습니다', '결제 대기'); App.refresh(); } };
  App.actions['ship-save'] = function (el) {
    var a = App.asCase(el.dataset.id); var box = el.closest('.as-ship');
    var no = box.querySelector('input').value.trim();
    if (!/^\d{10,13}$/.test(no.replace(/-/g, ''))) { box.querySelector('input').setAttribute('aria-invalid', 'true'); App.toast('송장 번호를 확인하세요', '숫자 10~13자리', 'fail'); return; }
    a.courier = box.querySelector('select').value; a.tracking = no; App.save(); App.toast('송장을 저장했습니다', a.courier + ' ' + no); App.refresh();
  };
  App.actions['as-open'] = function (el) { openAsDrawer(el.dataset.id); };
  function stepperHtml(a, testid) {
    var cur = App.stageIdx(a.stage);
    return '<ol class="stepper" ' + (testid ? 'data-testid="' + testid + '"' : '') + ' aria-label="AS 진행 단계">' + App.STAGES.map(function (s, i) {
      var st = i < cur ? 'is-done' : i === cur ? 'is-current' : '';
      var h = a.history.filter(function (x) { return x.stage === s.id; }).pop();
      return '<li class="step ' + st + '" ' + (testid === 'as-stepper' ? 'data-testid="as-step" ' : '') + 'data-stage="' + s.id + '"' + (i === cur ? ' aria-current="step"' : '') + '>' +
        '<span class="step-dot">' + (i < cur ? ic('check', 'icon-sm') : (i + 1)) + '</span>' +
        '<span class="step-name">' + s.name + (i < cur ? '<span class="sr-only"> 완료</span>' : '') + '</span>' +
        (i === cur ? '<span class="step-tag">현재</span>' : '<span class="step-tag-slot" aria-hidden="true"></span>') +
        '<span class="step-time">' + (h && i <= cur ? F.dt(h.at) : '') + '</span></li>';
    }).join('') + '</ol>';
  }
  function asBlock(a, opts) {
    opts = opts || {};
    var i = App.stageIdx(a.stage); var p = a.payId ? App.by(db().payments, a.payId) : null;
    var t = opts.main ? 'data-testid=' : 'data-x=';
    var next = i >= 3 ? 'AS 완료 처리' : '다음 단계로 · ' + App.STAGES[i + 1].name;
    var h = stepperHtml(a, opts.main ? 'as-stepper' : 'as-drawer-stepper');
    h += '<div class="as-actions"><button type="button" class="btn btn-primary btn-lg" ' + t + '"as-next" data-action="as-next" data-id="' + a.id + '">' + ic(i >= 3 ? 'circle-check' : 'arrow-right') + next + '</button>' +
      '<label class="sr-only" for="st-' + a.id + (opts.main ? '' : '-d') + '">단계 직접 선택</label><select class="select-sm" id="st-' + a.id + (opts.main ? '' : '-d') + '" data-change="as-stage" data-id="' + a.id + '" style="width:150px">' + App.STAGES.map(function (s) { return '<option value="' + s.id + '"' + (s.id === a.stage ? ' selected' : '') + '>단계: ' + s.name + '</option>'; }).join('') + '</select>' +
      '<span class="muted" style="margin-left:auto;font-size:13px">다음 할 일 · ' + esc(App.STAGES[i].todo) + '</span></div>';
    if (i >= 2 && a.invoice) {
      if (a.invoice.free) h += '<div class="as-pay"><div><div class="sub">수리비</div><div class="amount">0원</div><div class="sub">보증 기간 무상 수리</div></div></div>';
      else {
        var amt = a.invoice.parts + a.invoice.labor;
        var stTxt = !p ? '청구 전' : p.status === 'paid' ? '결제 완료' : p.status === 'expired' ? '링크 만료' : '결제 대기';
        var stCls = p && p.status === 'paid' ? 'paid' : 'wait';
        var stIcon = p && p.status === 'paid' ? 'circle-check-filled' : p && p.status === 'expired' ? 'alert-circle' : !p ? 'circle-dashed' : 'clock';
        var detail = p && p.status === 'paid' ? (p.method === 'card' ? '카드 · 승인 번호 ' + p.approval : '무통장 입금 확인') + ' · ' + F.dt(p.paidAt) : p && p.status === 'pending' ? (p.method === 'bank' ? '무통장 입금 대기' : '링크 발송 ' + F.dt(p.at)) : p && p.status === 'expired' ? '링크 유효 기간이 지났습니다' : '결제 링크를 보내면 결제 대기로 바뀝니다';
        h += '<div class="as-pay"><div><div class="sub">수리비</div><div class="amount num">' + F.won(amt) + '</div><div class="sub num">부품 ' + F.n(a.invoice.parts) + ' + 공임 ' + F.n(a.invoice.labor) + '</div></div>' +
          '<div><div class="sub">결제 상태</div><span class="pay-chip ' + stCls + '">' + ic(stIcon) + '<span class="pay-status" ' + (opts.main ? 'data-testid="pay-status"' : '') + '>' + stTxt + '</span></span><div class="sub" style="margin-top:2px">' + esc(detail) + '</div></div>' +
          '<div class="inline" style="margin-left:auto">' +
          (!p || p.status !== 'paid' ? '<button type="button" class="btn btn-outline" ' + t + '"pay-link-send" data-action="pay-link-send" data-id="' + a.id + '">' + ic('send') + (p ? '결제 링크 다시 보내기' : '결제 링크 문자 보내기') + '</button>' : '') +
          (p && p.status === 'pending' ? '<button type="button" class="btn btn-primary" ' + t + '"pay-check" data-action="pay-check" data-id="' + p.id + '">' + ic('credit-card') + '결제 확인</button>' : '') +
          '</div></div>';
      }
    }
    if (i === 3) {
      h += '<div class="as-ship"><div class="field"><label for="cr-' + a.id + (opts.main ? '' : 'd') + '">택배사</label><select class="select" id="cr-' + a.id + (opts.main ? '' : 'd') + '">' + ['모아택배', '누리택배', '센터 직접 배송'].map(function (x) { return '<option' + (x === a.courier ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="tk-' + a.id + (opts.main ? '' : 'd') + '">송장 번호</label><input class="input num" id="tk-' + a.id + (opts.main ? '' : 'd') + '" inputmode="numeric" value="' + esc(a.tracking) + '"></div>' +
        '<button type="button" class="btn btn-outline btn-lg" data-action="ship-save" data-id="' + a.id + '">송장 저장</button></div>';
    }
    return h;
  }
  function openAsDrawer(id) {
    var a = App.asCase(id); var c = App.cust(a.customerId);
    var hist = a.history.slice().reverse().map(function (h) { return '<li><span class="sub">' + F.dtFull(h.at) + ' · ' + esc(App.staff(h.by) ? App.staff(h.by).name : '') + '</span>' + esc(App.stageName(h.stage)) + (h.stage === 'receive' ? ' 접수' : ' 단계로 변경') + '</li>'; }).join('');
    var l = App.drawer({ title: 'AS 진행 · ' + a.id, desc: esc(c.name + ' · ' + App.prod(a.model).name + ' ' + a.model + ' · 접수 ' + F.dt(a.receivedAt)), testid: 'as-drawer', confirmDiscard: false,
      body: '<div id="as-d-body">' + asBlock(a, {}) + '</div><div class="field"><span class="label">변경 이력</span><ul class="memo-list">' + hist + '</ul></div>',
      foot: '<a class="btn btn-primary btn-lg" href="#/customers/' + c.id + '">' + ic('user') + '고객 화면 열기</a><button type="button" class="btn btn-outline btn-lg" data-close>닫기</button>' });
    l.el.querySelector('.as-actions span.muted').style.marginLeft = '0';
    l.el.addEventListener('click', function (e) { if (e.target.closest('[data-action=as-next],[data-action=ship-save],[data-action=pay-check]')) setTimeout(function () { if (document.contains(l.el)) { l.close(); openAsDrawer(id); } }, 0); });
    l.el.addEventListener('change', function (e) { if (e.target.closest('[data-change=as-stage]')) setTimeout(function () { l.close(); openAsDrawer(id); }, 0); });
  }

  /* 상세 창(키-값) */
  function detailDrawer(title, desc, rows, foot) {
    App.drawer({ title: title, desc: desc, confirmDiscard: false, body: '<dl class="kv kv-wide" style="margin:0">' + rows.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>', foot: (foot || '') + '<button type="button" class="btn btn-outline btn-lg" data-close>닫기</button>' });
  }
  function payState(p) {
    if (p.status === 'paid') return '<span class="st st-done">' + ic('circle-check-filled') + '결제 완료</span>';
    if (p.status === 'expired') return '<span class="st st-fail">' + ic('alert-circle') + '링크 만료</span>';
    return '<span class="st">' + ic('clock') + (p.method === 'bank' ? '입금 대기' : '결제 대기') + '</span>';
  }
  App.actions['pay-detail'] = function (el) {
    var p = App.by(db().payments, el.dataset.id); var c = App.cust(p.customerId);
    detailDrawer('결제 상세', esc(p.asId + ' · ' + c.name), [['요청 일시', F.dtFull(p.at)], ['고객', '<a class="link" href="#/customers/' + c.id + '">' + esc(c.name) + '</a> <span class="muted num">' + esc(c.phone) + '</span>'], ['접수 번호', esc(p.asId)], ['금액', '<strong class="num">' + F.won(p.amount) + '</strong>'], ['결제 수단', p.method === 'card' ? '카드 결제 링크' : '무통장 입금'], ['상태', payState(p)], ['승인 번호', esc(p.approval || '—')], ['결제 일시', p.paidAt ? F.dtFull(p.paidAt) : '—']],
      p.status === 'pending' && p.method === 'card' ? '<button type="button" class="btn btn-primary btn-lg" data-action="pay-check" data-id="' + p.id + '" onclick="setTimeout(function(){App.closeAll()},0)">결제 확인</button>' : '');
  };

  /* =========================================================
   * 화면
   * ========================================================= */
  var routes = {};
  function kpi(label, value, unit, badge, strong, sub, attrs) {
    return '<div class="kpi-card" data-testid="kpi-card"' + (attrs || '') + '><div class="kpi-top"><div class="kpi-label" data-testid="kpi-label">' + esc(label) + '</div><div class="kpi-badge">' + badge + '</div>' +
      '<div class="kpi-value" data-testid="kpi-value">' + value + '<small>' + esc(unit) + '</small></div></div><div class="kpi-foot"><strong>' + strong + '</strong><span>' + esc(sub) + '</span></div></div>';
  }
  function trend(up, txt) { return '<span class="badge">' + ic(up ? 'trending-up' : 'trending-down') + esc(txt) + '</span>'; }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  var CH = {
    today: { labels: ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30'], inb: [5, 9, 11, 8, 7, 6, 4, 3, 5, 7, 6, 4], miss: [0, 1, 2, 0, 1, 0, 0, 0, 1, 1, 0, 0], desc: '오늘 09시부터 30분 단위 · 수신·부재' },
    d7: { labels: ['12/4', '12/5', '12/6', '12/7', '12/8', '12/9', '12/10'], inb: [72, 78, 66, 59, 75, 72, 81], miss: [5, 7, 4, 3, 6, 5, 6], desc: '최근 7일 일별 · 수신·부재' },
    d30: (function () { var l = [], a = [], m = []; for (var i = 0; i < 30; i++) { var d = i < 20 ? '11/' + (11 + i) : '12/' + (i - 19); l.push(d); a.push(Math.round(196 + 38 * Math.sin(i * 0.9) + 21 * Math.cos(i * 2.3))); m.push(Math.round(12 + 5 * Math.sin(i * 1.7))); } a[29] = 81; m[29] = 6; return { labels: l, inb: a, miss: m, desc: '최근 30일 일별 · 수신·부재' }; })()
  };
  var CONS = { today: 0, d7: 640, d30: 2912 };

  routes.dashboard = function () {
    var period = App.state.dashPeriod || 'today';
    var created = db().consults.filter(function (k) { return k.created; }).length;
    var createdCalls = db().calls.filter(function (k) { return k.created; }).length;
    var ch = CH[period];
    var missed = sum(ch.miss), calls = sum(ch.inb) + missed + createdCalls;
    var cons = (period === 'today' ? db().kpiBase.consultsToday : CONS[period]) + created;
    var active = db().asCases.filter(function (a) { return a.stage !== 'done'; });
    var byStage = App.STAGES.map(function (s) { return active.filter(function (a) { return a.stage === s.id; }).length; });
    var pend = db().payments.filter(function (p) { return p.status === 'pending'; }).length, exp = db().payments.filter(function (p) { return p.status === 'expired'; }).length;
    var pl = { today: '오늘', d7: '최근 7일', d30: '최근 30일' }[period];
    var lists = queueLists(), cols = queueCols();
    var html = '<div class="kpi-grid" data-testid="page-first-row">' +
      kpi(pl + ' 상담', F.n(cons), '건', trend(true, period === 'today' ? '+8.6%' : '+4.1%'), '어제보다 3건 많음 ' + ic('trending-up'), 'AS 21 · 주문 9 · 일반 8 (오늘 기준)') +
      kpi(pl + ' 통화', F.n(calls), '통', trend(false, period === 'today' ? '-4.7%' : '-1.2%'), '부재 ' + missed + '통 — 회신 필요 ' + ic('trending-down'), '평균 통화 3분 12초') +
      kpi('진행 중 AS', F.n(active.length), '건', '<span class="badge">' + ic('tool') + '현재</span>', '수리 단계 ' + byStage[2] + '건이 가장 많음', '접수 ' + byStage[0] + ' · 수거 ' + byStage[1] + ' · 수리 ' + byStage[2] + ' · 발송 ' + byStage[3]) +
      kpi('확인 필요 결제', F.n(pend + exp), '건', '<span class="badge">' + ic('credit-card') + '현재</span>', '결제 대기 ' + pend + ' · 링크 만료 ' + exp, '입금 불일치는 관리자 확인') +
      '</div>' +
      '<section class="card card-pad" aria-labelledby="ch-t"><div class="card-head"><div><h2 class="card-title" id="ch-t">시간대별 통화</h2><p class="card-desc">' + esc(ch.desc) + ' <span class="legend" style="margin-left:8px"><span><i style="background:#666"></i>수신</span><span><i style="background:#111"></i>부재</span></span></p></div>' +
      '<div class="toggle-group" role="group" aria-label="기간">' + [['today', '오늘'], ['d7', '최근 7일'], ['d30', '최근 30일']].map(function (p) { return '<button type="button" class="toggle" aria-pressed="' + (period === p[0]) + '" data-action="dash-period" data-p="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div></div>' +
      '<div style="margin-top:20px">' + App.areaChart(ch.labels, [{ values: ch.inb }, { values: ch.miss }], { label: '시간대별 수신 ' + sum(ch.inb) + '통, 부재 ' + missed + '통' }) + '</div></section>' +
      '<section class="row-gap" style="gap:16px" aria-label="현재 접수 건 미리보기">' + queueBar(lists, 'intake', false) +
      App.table(cols, lists.intake, { testid: 'main-table', check: true, key: 'dash-intake', empty: '이 목록에 남은 상담이 없습니다' }) + '</section>';
    return { nav: 'dashboard', title: '현황판', crumbs: [{ label: '상담센터' }], html: html, after: function () {
      if (App.state.routeEnter && App.state.firstRoute === 'dashboard' && App.call.phase === 'none' && !App.state.callScheduled) {
        App.state.callScheduled = true;
        setTimeout(function () { if (App.call.phase === 'none' && App.db.session) ring(); }, 4000);
      }
    } };
  };
  /* 처리할 목록(현재 접수 건·내가 처리할 일·재확인 필요): 현황판 미리보기와 전용 화면 #/queue/<id>가 함께 쓴다 */
  var QUEUES = [['intake', '현재 접수 건'], ['mine', '내가 처리할 일'], ['recheck', '재확인 필요']];
  function queueLists() {
    var me = App.me(), all = App.sortDesc(db().consults);
    return {
      intake: all.filter(function (k) { return App.isToday(k.at) && k.status === '접수'; }),
      mine: all.filter(function (k) { return k.staffId === me.id && k.status !== '완료'; }),
      recheck: all.filter(function (k) { return k.recheck; })
    };
  }
  function queueCols() {
    var hidden = App.state.hiddenCols || {};
    return [
      { h: '고객', cell: function (k) { var c = App.cust(k.customerId); return '<a class="link" href="#/customers/' + c.id + '">' + esc(c.name) + '</a>'; } },
      { h: '유형', hidden: hidden.type, cell: function (k) { return App.typeBadge(k.type); } },
      { h: '상태', hidden: hidden.status, cell: function (k) { return App.statusBadge(k.status) + (k.recheck ? ' <span class="badge" title="재확인 필요">' + ic('alert-triangle') + '재확인</span>' : ''); } },
      { h: '제품 모델', hidden: hidden.model, cell: function (k) { return k.model ? esc(k.model) : '<span class="muted">—</span>'; } },
      { h: '증상', hidden: hidden.symptom, cls: 'ell', cell: function (k) { return '<span title="' + esc(k.symptom) + '">' + esc(k.symptom) + '</span>'; } },
      { h: '접수 시각', hidden: hidden.at, cell: function (k) { return '<span class="num">' + F.when(k.at) + '</span>'; } },
      { h: '담당자', hidden: hidden.staff, cell: function (k) { return '<label class="sr-only" for="as-' + k.id + '">담당자</label><select class="select-sm" id="as-' + k.id + '" data-change="assign" data-id="' + k.id + '">' + db().staff.map(function (s) { return '<option value="' + s.id + '"' + (s.id === k.staffId ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select>'; } },
      { h: '행 메뉴', hLabel: '', cls: 'cell-act', cell: function (k) { return '<button type="button" class="btn btn-ghost btn-icon" data-menu data-action="row-menu" data-id="' + k.id + '" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(App.cust(k.customerId).name) + ' 상담 메뉴">' + ic('dots-vertical') + '</button>'; } }
    ];
  }
  // 목록 전환 줄: 각 항목은 전용 화면으로 가는 링크. onQueue=true면 지금 화면을 aria-current로 표시, 현황판에서는 미리보기 중인 목록만 강조
  function queueBar(lists, cur, onQueue) {
    return '<div class="table-bar"><nav class="tabs" aria-label="처리할 목록">' + QUEUES.map(function (t) {
      var on = cur === t[0];
      return '<a class="tab' + (on ? ' is-on' : '') + '" href="#/queue/' + t[0] + '" data-testid="queue-link-' + t[0] + '"' + (on && onQueue ? ' aria-current="page"' : '') + '>' + t[1] + ' <span class="badge-count">' + lists[t[0]].length + '</span>' + (on && !onQueue ? '<span class="sr-only">(아래 미리보기, 누르면 전체 화면)</span>' : '') + '</a>';
    }).join('') + '</nav><div class="bar-actions"><button type="button" class="btn btn-outline" data-menu data-action="cols-menu" aria-haspopup="menu" aria-expanded="false">' + ic('layout-columns') + '표시 열' + ic('chevron-down', 'icon-sm') + '</button><button type="button" class="btn btn-outline" data-action="quick-consult">' + ic('plus') + '상담 등록</button></div></div>';
  }
  function countBy(rows, fn) { var m = {}; rows.forEach(function (r) { var k = fn(r); m[k] = (m[k] || 0) + 1; }); return m; }
  function topStaff(rows) {
    var m = countBy(rows, function (k) { return k.staffId; });
    return Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).map(function (id) { return App.staff(id).name + ' ' + m[id]; });
  }
  routes.queue = function (args) {
    var id = args[0]; var q = QUEUES.filter(function (t) { return t[0] === id; })[0];
    if (!q) return null;
    var lists = queueLists(), rows = lists[id], me = App.me();
    var types = countBy(rows, function (k) { return k.type; });
    var sts = countBy(rows, function (k) { return k.status; });
    var oldest = rows.slice().sort(function (a, b) { return a.at < b.at ? -1 : 1; })[0];
    var oc = oldest ? App.cust(oldest.customerId) : null;
    var typeLine = 'AS ' + (types.as || 0) + ' · 주문 ' + (types.order || 0) + ' · 일반 ' + (types.general || 0);
    var stLine = Object.keys(sts).map(function (s) { return s + ' ' + sts[s]; }).join(' · ') || '없음';
    var oldVal = oldest ? (App.isToday(oldest.at) ? F.time(oldest.at) : F.md(oldest.at)) : '—';
    var oldStrong = oldest ? esc(oc.name) + ' · ' + esc(App.TYPE[oldest.type] || '') + ' ' + ic('clock') : '해당 상담 없음';
    var oldSub = oldest ? (App.isToday(oldest.at) ? '오늘 ' + F.time(oldest.at) + ' 접수 · 먼저 연락' : '접수 후 ' + App.daysSince(oldest.at) + '일 경과') : '—';
    var cards;
    if (id === 'intake') cards = [
      kpi('현재 접수 건', F.n(rows.length), '건', '<span class="badge">' + ic('circle-dashed') + '오늘</span>', '처리를 시작하지 않은 오늘 상담', '상태가 ‘접수’인 건만 모음'),
      kpi('AS 접수', F.n(types.as || 0), '건', '<span class="badge">' + ic('tool') + '유형별</span>', '주문 ' + (types.order || 0) + ' · 일반 ' + (types.general || 0), typeLine),
      kpi('가장 오래된 접수', oldVal, '', '<span class="badge">' + ic('clock') + '대기</span>', oldStrong, oldSub),
      kpi('내 담당', F.n(rows.filter(function (k) { return k.staffId === me.id; }).length), '건', '<span class="badge">' + ic('user') + esc(me.name) + '</span>', '다른 상담원 ' + rows.filter(function (k) { return k.staffId !== me.id; }).length + '건', '담당자별 ' + (topStaff(rows).slice(0, 3).join(' · ') || '없음'))
    ];
    if (id === 'mine') cards = [
      kpi('내가 처리할 일', F.n(rows.length), '건', '<span class="badge">' + ic('user') + esc(me.name) + '</span>', '완료 전 내 담당 상담', '담당자가 나인 상담 중 ‘완료’ 제외'),
      kpi('진행 중', F.n(rows.filter(function (k) { return k.status !== '접수'; }).length), '건', '<span class="badge">' + ic('loader') + '상태별</span>', stLine, typeLine),
      kpi('가장 오래된 건', oldVal, '', '<span class="badge">' + ic('clock') + '경과</span>', oldStrong, oldSub),
      kpi('AS 연결', F.n(rows.filter(function (k) { return k.asId; }).length), '건', '<span class="badge">' + ic('tool') + 'AS</span>', '재확인 표시 ' + rows.filter(function (k) { return k.recheck; }).length + '건', 'AS 진행은 행 메뉴에서 열기')
    ];
    if (id === 'recheck') cards = [
      kpi('재확인 필요', F.n(rows.length), '건', '<span class="badge">' + ic('alert-triangle') + '표시됨</span>', '상담 저장 때 ‘재확인 필요’로 표시', '확인 후 상담 상세에서 표시 해제'),
      kpi('완료 전', F.n(rows.filter(function (k) { return k.status !== '완료'; }).length), '건', '<span class="badge">' + ic('loader') + '상태별</span>', stLine, typeLine),
      kpi('가장 오래된 표시', oldVal, '', '<span class="badge">' + ic('clock') + '경과</span>', oldStrong, oldSub),
      kpi('담당자', F.n(Object.keys(countBy(rows, function (k) { return k.staffId; })).length), '명', '<span class="badge">' + ic('users') + '담당자별</span>', '내 담당 ' + rows.filter(function (k) { return k.staffId === me.id; }).length + '건', topStaff(rows).slice(0, 3).join(' · ') || '없음')
    ];
    var html = '<div class="kpi-grid" data-testid="page-first-row" aria-label="' + q[1] + ' 요약">' + cards.join('') + '</div>' +
      '<section class="row-gap" style="gap:16px" aria-label="' + q[1] + ' 목록" data-testid="queue-' + id + '">' + queueBar(lists, id, true) +
      App.table(queueCols(), rows, { testid: 'main-table', check: true, key: 'queue-' + id, empty: '이 목록에 남은 상담이 없습니다', emptyAction: '<a class="btn btn-outline" href="#/dashboard">현황판으로</a>' }) + '</section>';
    return { nav: 'dashboard', title: q[1], crumbs: [{ label: '상담센터' }, { label: '현황판', href: '#/dashboard' }], html: html };
  };
  App.actions['dash-period'] = function (el) { App.state.dashPeriod = el.dataset.p; App.refresh(); };
  App.actions['dash-tab'] = function (el) { App.state.dashTab = el.dataset.t; App.refresh(); var t = document.querySelector('.tab[data-t="' + el.dataset.t + '"]'); if (t) t.focus(); };
  App.changes.assign = function (el) { var k = App.by(db().consults, el.dataset.id); k.staffId = el.value; App.save(); App.toast('담당자를 바꿨습니다', App.cust(k.customerId).name + ' → ' + App.staff(el.value).name); App.refresh(); };
  App.actions['row-menu'] = function (el) {
    var k = App.by(db().consults, el.dataset.id);
    App.menu(el, '<button type="button" class="menu-item" role="menuitem" data-action="consult-open" data-id="' + k.id + '">' + ic('file-text') + '상담 상세 열기</button><a class="menu-item" role="menuitem" href="#/customers/' + k.customerId + '">' + ic('user') + '고객 화면 열기</a>' +
      (k.asId ? '<button type="button" class="menu-item" role="menuitem" data-action="as-open" data-id="' + k.asId + '">' + ic('tool') + 'AS 진행 보기</button>' : '') +
      '<button type="button" class="menu-item" role="menuitem" data-action="new-message" data-id="' + k.customerId + '">' + ic('message') + '문자 보내기</button>');
  };
  App.actions['cols-menu'] = function (el) {
    var hidden = App.state.hiddenCols || {};
    App.menu(el, '<div class="menu-label">표에 보일 열</div>' + [['type', '유형'], ['status', '상태'], ['model', '제품 모델'], ['symptom', '증상'], ['at', '접수 시각'], ['staff', '담당자']].map(function (c) {
      return '<button type="button" class="menu-item" role="menuitemcheckbox" aria-checked="' + !hidden[c[0]] + '" data-action="col-toggle" data-c="' + c[0] + '">' + c[1] + '</button>';
    }).join(''));
  };
  App.actions['col-toggle'] = function (el) { var h = App.state.hiddenCols = App.state.hiddenCols || {}; h[el.dataset.c] = !h[el.dataset.c]; App.closeMenus(); App.refresh(); };

  /* 고객 목록 */
  routes.customers = function (args) {
    if (args[0]) {   // #/customers/<번호>/edit 는 고객 화면 위에 정보 수정 창을 연다(번호 대소문자 무관)
      var cid = App.cust(args[0]) ? args[0] : String(args[0]).toUpperCase();
      var v = customerView(cid);
      if (args[1] === 'edit' && App.cust(cid)) { var after0 = v.after; v.after = function (root) { if (after0) after0(root); if (App.state.routeEnter && !document.querySelector('.dialog')) setTimeout(function () { openCustomerForm(App.cust(cid)); }, 0); }; }
      return v;
    }
    var q = App.state.custQ || '', dupOnly = !!App.state.custDup;
    var rows = db().customers.filter(function (c) {
      if (dupOnly && !c.dup) return false;
      if (!q) return true; var d = q.replace(/\D/g, '');
      return c.name.indexOf(q) >= 0 || (d.length >= 2 && c.phone.replace(/\D/g, '').indexOf(d) >= 0);
    });
    var cols = [
      { h: '고객명', cell: function (c) { return '<div class="cell-stack"><a class="link" href="#/customers/' + c.id + '">' + esc(c.name) + '</a></div>'; } },
      { h: '전화번호', cell: function (c) { return '<span class="num">' + esc(c.phone) + '</span>' + (c.dup ? ' <span class="badge" title="같은 번호로 등록된 고객이 더 있음">' + ic('copy') + '중복 번호</span>' : '') + (!App.phoneValid(c.phone) ? ' <span class="st st-fail">' + ic('alert-circle') + '형식 오류</span>' : ''); } },
      { h: '주소', cls: 'ell', cell: function (c) { return '<span title="' + esc(c.addr) + '">' + esc(c.addr || '—') + '</span>'; } },
      { h: '보유 제품', cell: function (c) { return c.products.length ? esc(App.prod(c.products[0].model).name) + (c.products.length > 1 ? ' 외 ' + (c.products.length - 1) : '') : '<span class="muted">없음</span>'; } },
      { h: '최근 상담', cell: function (c) { var k = App.sortDesc(db().consults.filter(function (x) { return x.customerId === c.id; }))[0]; return k ? '<span class="num">' + F.md(k.at) + '</span> ' + App.typeBadge(k.type) : '<span class="muted">—</span>'; } },
      { h: '진행 중 AS', cell: function (c) { var n = db().asCases.filter(function (a) { return a.customerId === c.id && a.stage !== 'done'; }); return n.length ? '<span class="st">' + ic('tool') + App.stageName(n[0].stage) + '</span>' : '<span class="muted">—</span>'; } },
      { h: '등록일', cell: function (c) { return '<span class="num">' + esc(c.since) + '</span>'; } }
    ];
    var html = '<div class="table-bar" data-testid="page-first-row"><div class="search-box" style="width:300px">' + ic('search') + '<input id="cust-q" placeholder="전화번호 또는 이름으로 검색" aria-label="고객 검색" value="' + esc(q) + '"></div>' +
      '<button type="button" class="btn btn-dashed" aria-pressed="' + dupOnly + '" data-action="cust-dup">' + ic(dupOnly ? 'check' : 'plus') + '중복 번호만</button>' +
      (q || dupOnly ? '<button type="button" class="btn btn-ghost" data-action="cust-clear">조건 지우기</button>' : '') +
      '<div class="bar-actions"><button type="button" class="btn btn-outline" data-action="export-csv" data-what="customers">' + ic('download') + '엑셀 내려받기</button><button type="button" class="btn btn-primary" data-action="customer-new">' + ic('user-plus') + '고객 등록</button></div></div>' +
      App.table(cols, rows, { testid: 'main-table', key: 'cust', per: 10, unit: '명', footNote: '전체 고객 45,186명 중 샘플 ' + db().customers.length + '명', empty: '조건에 맞는 고객이 없습니다', emptyAction: '<button type="button" class="btn btn-outline" data-action="cust-clear">조건 지우기</button>', rowAttrs: function (c) { return 'data-id="' + c.id + '"'; } });
    return { nav: 'customers', title: '고객', crumbs: [{ label: '상담센터' }], html: html, after: function (root) {
      var i = root.querySelector('#cust-q'); var tm;
      i.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { App.state.custQ = i.value.trim(); App.state.pg_cust = 1; App.rerender(true); var n = document.getElementById('cust-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); });
    } };
  };
  App.actions['cust-dup'] = function () { App.state.custDup = !App.state.custDup; App.state.pg_cust = 1; App.refresh(); };
  App.actions['cust-clear'] = function () { App.state.custDup = false; App.state.custQ = ''; App.state.consFilter = {}; App.state.callDir = ''; App.state.depSt = ''; App.state.paySt = ''; App.refresh(); };

  /* 고객 통합 화면 */
  function customerView(id) {
    var c = App.cust(id);
    if (!c) return { nav: 'customers', title: '고객', crumbs: [{ label: '상담센터' }], html: '<div class="empty">' + ic('user', 'icon-lg') + '<strong>조건에 맞는 고객이 없습니다</strong><a class="btn btn-outline" href="#/customers">고객 목록으로</a></div>' };
    if (App.state.routeEnter) logAccess(c.id, '고객 통합 화면');
    var tab = App.state.custTab || 'consults';
    var ks = App.sortDesc(db().consults.filter(function (k) { return k.customerId === c.id; }));
    var cl = App.sortDesc(db().calls.filter(function (k) { return k.customerId === c.id; }));
    var ms = App.sortDesc(db().messages.filter(function (k) { return k.customerId === c.id; }));
    var ps = App.sortDesc(db().payments.filter(function (k) { return k.customerId === c.id; }));
    var active = db().asCases.filter(function (a) { return a.customerId === c.id && a.stage !== 'done'; }).sort(function (a, b) { return a.receivedAt < b.receivedAt ? 1 : -1; });
    var dupN = c.dup ? db().customers.filter(function (x) { return x.dup === c.dup && x.id !== c.id; }).length : 0;
    var unpaid = ps.filter(function (p) { return p.status !== 'paid'; }).reduce(function (a, p) { return a + p.amount; }, 0);
    var left = '<section class="card card-pad cust-card" data-testid="page-first-row" aria-label="고객 정보"><div class="cust-name"><span class="cust-avatar" aria-hidden="true">' + esc(c.name.slice(0, 1)) + '</span><div><h2 class="card-title">' + esc(c.name) + '</h2><div class="sub num">고객 번호 ' + esc(c.id) + '</div></div>' +
      '<button type="button" class="btn btn-outline" style="margin-left:auto" data-action="customer-edit" data-id="' + c.id + '">' + ic('edit') + '정보 수정</button></div>' +
      '<dl class="kv"><dt>전화번호</dt><dd class="num"><strong>' + esc(c.phone) + '</strong>' + (!App.phoneValid(c.phone) ? ' <span class="st st-fail">' + ic('alert-circle') + '형식 오류</span>' : '') + '</dd><dt>주소</dt><dd>' + esc(c.addr || '—') + '</dd><dt>등록일</dt><dd class="num">' + esc(c.since) + '</dd><dt>미결제</dt><dd class="num">' + F.won(unpaid) + '</dd><dt>메모</dt><dd>' + esc(c.memo || '—') + '</dd></dl>' +
      (c.dup ? '<div class="dup-alert" style="margin-top:16px">' + ic('copy') + '<div><strong>중복 번호</strong><div class="sub">같은 번호로 등록된 고객 ' + dupN + '명 더' + (c.primary ? ' · 이 고객이 대표' : '') + '</div><button type="button" class="link" data-testid="dup-badge" data-action="dup-compare" data-id="' + c.id + '">비교하기</button></div></div>' : '') +
      '</section>' +
      '<section class="card card-pad" aria-labelledby="prod-t"><div class="card-head"><h2 class="card-title" id="prod-t">보유 제품 <span class="badge-count">' + c.products.length + '</span></h2><button type="button" class="btn btn-ghost btn-icon" data-action="product-add" data-id="' + c.id + '" aria-label="보유 제품 추가">' + ic('plus') + '</button></div>' +
      '<ul class="prod-list">' + (c.products.length ? c.products.map(function (p) {
        var exp = Number(p.bought.slice(0, 4)) + 2 + p.bought.slice(4); var valid = exp >= App.TODAY;
        return '<li class="prod">' + App.thumb(p.model) + '<div><div class="prod-name">' + esc(App.prod(p.model).name) + ' <span class="muted" style="font-weight:400">' + esc(p.model) + '</span></div><div class="prod-meta num">구입 ' + esc(p.bought) + ' · ' + (valid ? '보증 ~' + esc(exp) : '보증 만료') + '</div></div></li>';
      }).join('') : '<li class="muted">등록된 제품이 없습니다</li>') + '</ul>' +
      '<button type="button" class="btn btn-outline btn-block" style="margin-top:8px" data-action="product-add" data-id="' + c.id + '">' + ic('plus') + '보유 제품 추가</button></section>';
    var asHtml = active.length ? active.map(function (a, i) {
      return '<section class="card as-card" aria-label="진행 중 AS ' + a.id + '"><div class="as-head"><div class="as-title">' + App.thumb(a.model, 'thumb-sm') + '<div><h2>진행 중 AS · ' + esc(a.id) + '</h2><div class="sub">' + esc(App.prod(a.model).name + ' ' + a.model) + ' · 접수 ' + F.dt(a.receivedAt) + ' · 경과 ' + App.daysSince(a.receivedAt) + '일</div></div></div>' +
        '<span class="st st-strong">' + ic('tool') + '현재 단계 ' + App.stageName(a.stage) + '</span></div>' + asBlock(a, { main: i === 0 }) + '</section>';
    }).join('') : '<section class="card as-card"><div class="as-head"><div class="as-title"><h2>진행 중 AS</h2></div><span class="st">' + ic('circle-dashed') + '없음</span></div><p class="muted" style="margin-top:8px">진행 중인 AS가 없습니다. 상담 유형을 ‘AS 접수’로 저장하면 여기에서 접수→수거→수리→발송 단계를 관리합니다.</p></section>';
    var flash = App.state.flashId; App.state.flashId = null;
    var tabs = [['consults', '상담', ks.length], ['calls', '통화', cl.length], ['messages', '문자·알림톡', ms.length], ['payments', '결제', ps.length]];
    var table = '';
    if (tab === 'consults') table = App.table([
      { h: '상담 일시', cell: function (k) { return '<button type="button" class="link num" data-action="consult-open" data-id="' + k.id + '">' + F.dt(k.at) + '</button>'; } },
      { h: '유형', cell: function (k) { return App.typeBadge(k.type); } },
      { h: '제품', cell: function (k) { return esc(k.model || '—'); } },
      { h: '증상', cls: 'ell', cell: function (k) { return '<span title="' + esc(k.symptom) + '">' + esc(k.symptom) + '</span>'; } },
      { h: '진행 상태', cell: function (k) { return App.statusBadge(k.status); } },
      { h: '메모', cls: 'ell', cell: function (k) { var m = k.memos[k.memos.length - 1]; return m ? '<span data-testid="consult-memo" title="' + esc(m.text) + '">' + esc(m.text) + '</span>' : '<span class="muted">—</span>'; } },
      { h: '재확인', cell: function (k) { return k.recheck ? '<span class="badge" data-testid="recheck-badge">' + ic('alert-triangle') + '재확인 필요</span>' : '<span class="muted">—</span>'; } },
      { h: '담당', cell: function (k) { return esc(App.staff(k.staffId).name); } }
    ], ks, { testid: 'main-table', key: 'cv-k-' + c.id, per: 8, empty: '상담 이력이 없습니다', rowAttrs: function (k) { return 'data-testid="consult-row" data-id="' + k.id + '"' + (k.id === flash ? ' class="is-new"' : ''); } });
    if (tab === 'calls') table = App.table(callCols(false), cl, { testid: 'main-table', key: 'cv-l-' + c.id, per: 8, empty: '통화 기록이 없습니다' });
    if (tab === 'messages') table = App.table(msgCols(false), ms, { testid: 'main-table', key: 'cv-m-' + c.id, per: 8, empty: '보낸 문자·알림톡이 없습니다', rowAttrs: msgAttrs });
    if (tab === 'payments') table = App.table(payCols(false), ps, { testid: 'main-table', key: 'cv-p-' + c.id, per: 8, empty: '결제 내역이 없습니다' });
    var right = asHtml + '<div class="table-bar"><div class="tabs" role="tablist" aria-label="고객 이력">' + tabs.map(function (t) { return '<button type="button" class="tab" role="tab" data-testid="tab-' + t[0] + '" aria-selected="' + (tab === t[0]) + '" data-action="cust-tab" data-t="' + t[0] + '">' + t[1] + ' <span class="badge-count">' + t[2] + '</span></button>'; }).join('') + '</div>' +
      '<div class="bar-actions"><button type="button" class="btn btn-outline" data-action="call-out" data-id="' + c.id + '">' + ic('phone') + '전화 걸기</button><button type="button" class="btn btn-outline" data-action="new-message" data-id="' + c.id + '">' + ic('message') + '문자 보내기</button><button type="button" class="btn btn-primary" data-testid="consult-new" data-action="consult-new" data-id="' + c.id + '">' + ic('plus') + '상담 등록</button></div></div>' + table;
    var html = '<div class="cust-grid" data-testid="customer-view" data-id="' + c.id + '"><div class="stack">' + left + '</div><div class="stack">' + right + '</div></div>';
    return { nav: 'customers', title: c.name, crumbs: [{ label: '고객', href: '#/customers' }], html: html, after: function () {
      if (App.state.openConsultFor === c.id) { App.state.openConsultFor = null; App.openConsult(c.id); }
    } };
  }
  App.actions['cust-tab'] = function (el) { App.state.custTab = el.dataset.t; App.refresh(); var t = document.querySelector('[data-testid="tab-' + el.dataset.t + '"]'); if (t) t.focus(); };

  function callCols(withCust) {
    var cols = [
      { h: '통화 일시', cell: function (k) { return '<span class="num">' + F.dt(k.at) + '</span>'; } },
      { h: '구분', cell: function (k) { var m = { in: ['phone-incoming', '수신', ''], out: ['phone-outgoing', '발신', ''], missed: ['phone-x', '부재', 'st-fail'] }[k.dir]; return '<span class="st ' + m[2] + '">' + ic(m[0]) + m[1] + '</span>'; } },
      { h: '전화번호', cell: function (k) { return '<span class="num">' + esc(k.phone) + '</span>'; } }
    ];
    if (withCust) cols.push({ h: '고객', cell: function (k) { var c = App.cust(k.customerId); return c ? '<a class="link" href="#/customers/' + c.id + '">' + esc(c.name) + '</a>' : '<span class="muted">미등록</span>'; } });
    cols.push({ h: '통화 시간', cell: function (k) { return '<span class="num">' + F.dur(k.sec) + '</span>'; } });
    cols.push({ h: '상담원', cell: function (k) { return esc(App.staff(k.staffId).name); } });
    cols.push({ h: '녹음', cls: 'num-r', cell: function (k) { return k.rec ? '<button type="button" class="btn btn-outline" data-action="play-rec" data-id="' + k.id + '">' + ic('player-play') + '녹음 듣기</button>' : (k.dir === 'missed' ? '<button type="button" class="btn btn-ghost" data-action="call-out" data-id="' + k.customerId + '">' + ic('phone-outgoing') + '다시 걸기</button>' : '<span class="muted">없음</span>'); } });
    return cols;
  }
  function msgAttrs(m) { return 'data-testid="msg-row" data-kind="' + esc(m.kind) + '" data-status="' + m.status + '"'; }
  function msgState(m) {
    if (m.status === 'sent') return '<span class="st st-done">' + ic('circle-check-filled') + '발송 완료</span>';
    if (m.status === 'failed') return '<span class="st st-fail" title="' + esc(m.reason) + '">' + ic('alert-circle') + '발송 실패</span>';
    return '<span class="st">' + ic('loader') + '발송 중</span>';
  }
  function msgCols(withCust) {
    var cols = [{ h: '발송 일시', cell: function (m) { return '<span class="num">' + F.dt(m.at) + '</span>'; } },
      { h: '채널', cell: function (m) { return '<span class="badge badge-muted">' + (m.channel === 'sms' ? '문자' : '알림톡') + '</span>'; } }];
    if (withCust) cols.push({ h: '고객', cell: function (m) { var c = App.cust(m.customerId); return '<a class="link" href="#/customers/' + c.id + '">' + esc(c.name) + '</a>'; } });
    cols.push({ h: '문구', cell: function (m) { return esc(App.KIND[m.kind] || '직접 작성'); } });
    cols.push({ h: '자동/수동', cell: function (m) { return m.auto ? '<span class="badge">' + ic('bolt') + '자동</span>' : '<span class="badge badge-muted">수동 · ' + esc(m.staffId ? App.staff(m.staffId).name : '') + '</span>'; } });
    cols.push({ h: '결과', cell: function (m) { return msgState(m) + (m.status === 'failed' ? '<span class="sub" style="display:inline;margin-left:6px">' + esc(m.reason) + '</span>' : ''); } });
    cols.push({ h: '조치', cls: 'num-r', cell: function (m) { return m.status === 'failed' ? '<button type="button" class="btn btn-outline" data-action="msg-retry" data-id="' + m.id + '">' + ic('refresh') + '다시 보내기</button>' : '<button type="button" class="btn btn-ghost" data-action="msg-view" data-id="' + m.id + '">내용 보기</button>'; } });
    return cols;
  }
  App.actions['msg-view'] = function (el) {
    var m = App.by(db().messages, el.dataset.id); var c = App.cust(m.customerId);
    var text = m.text || App.fillTpl(m.templateId, { customerId: m.customerId, asId: m.asId, payId: m.payId });
    detailDrawer('보낸 내용', esc(c.name + ' · ' + (m.channel === 'sms' ? '문자' : '알림톡') + ' · ' + F.dt(m.at)), [['문구', esc(App.KIND[m.kind] || '직접 작성')], ['결과', msgState(m)], ['내용', '<div class="preview">' + esc(text) + '</div>']]);
  };
  function payCols(withCust) {
    var cols = [{ h: '요청 일시', cell: function (p) { return '<button type="button" class="link num" data-action="pay-detail" data-id="' + p.id + '">' + F.dt(p.at) + '</button>'; } }];
    if (withCust) cols.push({ h: '고객', cell: function (p) { var c = App.cust(p.customerId); return '<a class="link" href="#/customers/' + c.id + '">' + esc(c.name) + '</a>'; } });
    cols.push({ h: '접수 번호', cell: function (p) { return '<span class="num">' + esc(p.asId) + '</span>'; } });
    cols.push({ h: '금액', cls: 'num-r', cell: function (p) { return '<strong class="num">' + F.won(p.amount) + '</strong>'; } });
    cols.push({ h: '결제 수단', cell: function (p) { return p.method === 'card' ? '카드 결제 링크' : '무통장 입금'; } });
    cols.push({ h: '상태', cell: payState });
    cols.push({ h: '승인 번호', cell: function (p) { return '<span class="num">' + esc(p.approval || '—') + '</span>'; } });
    cols.push({ h: '조치', cls: 'num-r', cell: function (p) {
      if (p.status === 'pending' && p.method === 'card') return '<button type="button" class="btn btn-outline" data-action="pay-check" data-id="' + p.id + '">결제 확인</button>';
      if (p.status === 'expired') return '<button type="button" class="btn btn-outline" data-action="pay-resend" data-id="' + p.id + '">' + ic('refresh') + '다시 보내기</button>';
      return '<span class="muted">—</span>';
    } });
    return cols;
  }

  /* 상담 이력 */
  routes.consults = function () {
    var f = App.state.consFilter = App.state.consFilter || {};
    var period = f.period || 'all';
    var rows = App.sortDesc(db().consults).filter(function (k) {
      if (f.types && Object.keys(f.types).some(function (t) { return f.types[t]; }) && !f.types[k.type]) return false;
      if (f.recheck && !k.recheck) return false;
      if (period === 'today' && !App.isToday(k.at)) return false;
      if (period === 'd7' && App.daysSince(k.at) > 6) return false;
      if (period === 'd30' && App.daysSince(k.at) > 29) return false;
      return true;
    });
    var types = f.types || {};
    var html = '<div class="table-bar" data-testid="page-first-row"><label class="sr-only" for="cons-period">기간</label><select class="select" id="cons-period" style="width:150px" data-change="cons-period">' + [['all', '전체 기간'], ['today', '오늘'], ['d7', '최근 7일'], ['d30', '최근 30일']].map(function (p) { return '<option value="' + p[0] + '"' + (period === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select>' +
      '<div class="chips" role="group" aria-label="상담 유형">' + [['as', 'AS'], ['order', '주문'], ['general', '일반']].map(function (t) { return '<button type="button" class="btn btn-dashed" aria-pressed="' + !!types[t[0]] + '" data-action="cons-type" data-t="' + t[0] + '">' + ic(types[t[0]] ? 'check' : 'plus') + t[1] + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="btn btn-dashed" aria-pressed="' + !!f.recheck + '" data-action="cons-recheck">' + ic(f.recheck ? 'check' : 'alert-triangle') + '재확인 필요만</button>' +
      '<div class="bar-actions"><button type="button" class="btn btn-outline" data-action="export-csv" data-what="consults">' + ic('download') + '엑셀 내려받기</button><button type="button" class="btn btn-primary" data-action="quick-consult">' + ic('plus') + '상담 등록</button></div></div>' +
      App.table([
        { h: '상담 일시', cell: function (k) { return '<button type="button" class="link num" data-action="consult-open" data-id="' + k.id + '">' + F.dt(k.at) + '</button>'; } },
        { h: '유형', cell: function (k) { return App.typeBadge(k.type); } },
        { h: '고객', cell: function (k) { var c = App.cust(k.customerId); return '<a class="link" href="#/customers/' + c.id + '">' + esc(c.name) + '</a>'; } },
        { h: '제품 모델', cell: function (k) { return esc(k.model || '—'); } },
        { h: '증상 요약', cls: 'ell', cell: function (k) { return '<span title="' + esc(k.symptom) + '">' + esc(k.symptom) + '</span>'; } },
        { h: '진행 상태', cell: function (k) { return App.statusBadge(k.status); } },
        { h: '담당', cell: function (k) { return esc(App.staff(k.staffId).name); } },
        { h: '재확인', cell: function (k) { return k.recheck ? '<span class="badge">' + ic('alert-triangle') + '재확인</span>' : '<span class="muted">—</span>'; } }
      ], rows, { testid: 'main-table', key: 'cons', per: 10, footNote: '이번 달 누적 2,912건 중 샘플', empty: '조건에 맞는 상담이 없습니다', emptyAction: '<button type="button" class="btn btn-outline" data-action="cust-clear">조건 지우기</button>' });
    return { nav: 'consults', title: '상담 이력', crumbs: [{ label: '상담센터' }], html: html };
  };
  App.changes['cons-period'] = function (el) { App.state.consFilter.period = el.value; App.state.pg_cons = 1; App.refresh(); };
  App.actions['cons-type'] = function (el) { var f = App.state.consFilter; f.types = f.types || {}; f.types[el.dataset.t] = !f.types[el.dataset.t]; App.state.pg_cons = 1; App.refresh(); };
  App.actions['cons-recheck'] = function () { App.state.consFilter.recheck = !App.state.consFilter.recheck; App.state.pg_cons = 1; App.refresh(); };

  /* AS 진행 */
  routes.as = function () {
    var active = db().asCases.filter(function (a) { return a.stage !== 'done'; }).sort(function (a, b) { return a.receivedAt < b.receivedAt ? 1 : -1; });
    var fs = App.state.asStage || '';
    var rows = fs ? active.filter(function (a) { return a.stage === fs; }) : active;
    var avg = { receive: '평균 0.4일', pickup: '평균 1.2일', repair: '평균 2.6일', ship: '평균 1.8일' };
    var html = '<div class="stage-tiles" data-testid="page-first-row" role="group" aria-label="단계별 AS">' + App.STAGES.map(function (s, i) {
      var n = active.filter(function (a) { return a.stage === s.id; }).length;
      return '<button type="button" class="stage-tile" aria-pressed="' + (fs === s.id) + '" data-action="as-filter" data-s="' + s.id + '"><span class="t-name"><span>' + (i + 1) + '단계 · ' + s.name + '</span>' + (fs === s.id ? '<span>' + ic('check', 'icon-sm') + '보는 중</span>' : '') + '</span><span class="t-num num">' + n + '<small style="font-size:16px;font-weight:500">건</small></span><span class="t-sub">' + avg[s.id] + ' · 다음 할 일 ' + s.todo + '</span></button>';
    }).join('') + '</div>' +
      '<div class="table-bar"><h2 class="section-title">' + (fs ? App.stageName(fs) + ' 단계 ' + rows.length + '건' : '진행 중 AS 전체 ' + rows.length + '건') + '</h2>' + (fs ? '<button type="button" class="btn btn-ghost" data-action="as-filter" data-s="">전체 보기</button>' : '') + '<div class="bar-actions"><button type="button" class="btn btn-outline" data-action="export-csv" data-what="as">' + ic('download') + '엑셀 내려받기</button></div></div>' +
      App.table([
        { h: '접수 번호', cell: function (a) { return '<button type="button" class="link num" data-action="as-open" data-id="' + a.id + '">' + esc(a.id) + '</button>'; } },
        { h: '고객', cell: function (a) { var c = App.cust(a.customerId); return '<a class="link" href="#/customers/' + c.id + '">' + esc(c.name) + '</a>'; } },
        { h: '제품', cell: function (a) { return '<span class="staff-cell">' + App.thumb(a.model, 'thumb-sm') + esc(App.prod(a.model).name) + '</span>'; } },
        { h: '단계', cell: function (a) { var i = App.stageIdx(a.stage); return '<span class="inline" style="gap:10px"><span class="mini-steps" aria-hidden="true">' + [0, 1, 2, 3].map(function (k) { return '<i class="' + (k < i ? 'on' : k === i ? 'cur' : '') + '"></i>'; }).join('') + '</span><strong style="font-weight:600">' + (i + 1) + '/4 ' + App.stageName(a.stage) + '</strong></span>'; } },
        { h: '경과일', cell: function (a) { var d = App.daysSince(a.receivedAt); return '<span class="num">' + d + '일</span>' + (d >= 7 ? ' <span class="st st-warn">' + ic('alert-triangle') + '지연</span>' : ''); } },
        { h: '다음 할 일', cell: function (a) { return esc(App.STAGES[App.stageIdx(a.stage)].todo); } },
        { h: '담당', cell: function (a) { return esc(App.staff(a.staffId).name); } }
      ], rows, { testid: 'main-table', key: 'as-' + fs, per: 10, empty: '이 단계의 AS가 없습니다' });
    return { nav: 'as', title: 'AS 진행', crumbs: [{ label: '상담센터' }], html: html };
  };
  App.actions['as-filter'] = function (el) { App.state.asStage = App.state.asStage === el.dataset.s ? '' : el.dataset.s; App.refresh(); };

  /* 통화 기록 */
  routes.calls = function () {
    var dir = App.state.callDir || '', period = App.state.callPeriod || 'all';
    var all = App.sortDesc(db().calls);
    var rows = all.filter(function (k) { return (!dir || k.dir === dir) && (period === 'all' || (period === 'today' ? App.isToday(k.at) : App.daysSince(k.at) <= 6)); });
    var cnt = function (d) { return all.filter(function (k) { return k.dir === d; }).length; };
    var html = '<div class="table-bar" data-testid="page-first-row"><label class="sr-only" for="call-period">기간</label><select class="select" id="call-period" style="width:150px" data-change="call-period">' + [['all', '전체 기간'], ['today', '오늘'], ['d7', '최근 7일']].map(function (p) { return '<option value="' + p[0] + '"' + (period === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select>' +
      '<div class="toggle-group" role="group" aria-label="통화 구분">' + [['', '전체'], ['in', '수신 ' + cnt('in')], ['out', '발신 ' + cnt('out')], ['missed', '부재 ' + cnt('missed')]].map(function (d) { return '<button type="button" class="toggle" aria-pressed="' + (dir === d[0]) + '" data-action="call-dir" data-d="' + d[0] + '">' + d[1] + '</button>'; }).join('') + '</div>' +
      '<span class="muted" style="font-size:13px">' + ic('info-circle', 'icon-sm') + ' 인터넷전화 연동 · 녹음은 90일 보관</span></div>' +
      App.table(callCols(true), rows, { testid: 'main-table', key: 'calls', per: 10, footNote: '오늘 통화 ' + (db().kpiBase.callsToday + db().calls.filter(function (k) { return k.created; }).length) + '통 중 샘플', empty: '조건에 맞는 통화가 없습니다' });
    return { nav: 'calls', title: '통화 기록', crumbs: [{ label: '상담센터' }], html: html };
  };
  App.changes['call-period'] = function (el) { App.state.callPeriod = el.value; App.state.pg_calls = 1; App.refresh(); };
  App.actions['call-dir'] = function (el) { App.state.callDir = el.dataset.d; App.state.pg_calls = 1; App.refresh(); };

  /* 문자·알림톡 */
  routes.messages = function () {
    var all = App.sortDesc(db().messages); var fails = all.filter(function (m) { return m.status === 'failed'; });
    var onlyFail = !!App.state.msgFail && fails.length > 0, ch = App.state.msgCh || '';
    var rows = all.filter(function (m) { return (!onlyFail || m.status === 'failed') && (!ch || m.channel === ch); });
    var html = (fails.length ? '<div class="alert alert-danger" data-testid="page-first-row" role="status">' + ic('alert-circle', 'icon-lg') + '<div class="grow"><strong>발송 실패 ' + fails.length + '건</strong> — 다시 보내기 전 번호를 확인하세요<div class="sub">실패 사유: ' + esc(fails.map(function (m) { return App.cust(m.customerId).name + ' ' + m.reason; }).join(' · ')) + '</div></div><button type="button" class="btn btn-outline" aria-pressed="' + onlyFail + '" data-action="msg-fail">' + ic(onlyFail ? 'check' : 'filter') + (onlyFail ? '실패만 보는 중' : '실패만 보기') + '</button></div>'
      : '<div class="alert" data-testid="page-first-row" role="status">' + ic('circle-check-filled', 'icon-lg') + '<div class="grow"><strong>발송 실패 없음</strong> — 모든 메시지가 발송되었습니다</div></div>') +
      '<div class="table-bar"><div class="toggle-group" role="group" aria-label="채널">' + [['', '전체 ' + all.length], ['alimtalk', '알림톡'], ['sms', '문자']].map(function (d) { return '<button type="button" class="toggle" aria-pressed="' + (ch === d[0]) + '" data-action="msg-ch" data-c="' + d[0] + '">' + d[1] + '</button>'; }).join('') + '</div>' +
      '<div class="bar-actions"><button type="button" class="btn btn-primary" data-action="new-message">' + ic('send') + '새 메시지 보내기</button></div></div>' +
      App.table(msgCols(true), rows, { testid: 'main-table', key: 'msgs', per: 10, rowAttrs: msgAttrs, empty: '조건에 맞는 메시지가 없습니다' });
    return { nav: 'messages', title: '문자·알림톡', crumbs: [{ label: '상담센터' }], html: html };
  };
  App.actions['msg-fail'] = function () { App.state.msgFail = !App.state.msgFail; App.state.pg_msgs = 1; App.refresh(); };
  App.actions['msg-ch'] = function (el) { App.state.msgCh = el.dataset.c; App.state.pg_msgs = 1; App.refresh(); };

  /* 결제 내역 */
  routes.payments = function () {
    var all = App.sortDesc(db().payments); var st = App.state.paySt || '';
    var paid = all.filter(function (p) { return p.status === 'paid' && p.paidAt.slice(0, 7) === '2026-12'; }).reduce(function (a, p) { return a + p.amount; }, 0);
    var pend = all.filter(function (p) { return p.status === 'pending'; }), exp = all.filter(function (p) { return p.status === 'expired'; });
    var rows = all.filter(function (p) { return !st || p.status === st; });
    var html = '<div class="sum-tiles" data-testid="page-first-row">' +
      '<div class="sum-tile"><span class="t-name">이번 달 결제 완료</span><span class="t-num num">' + F.won(paid) + '</span><span class="t-sub">' + all.filter(function (p) { return p.status === 'paid'; }).length + '건 · 카드 링크·무통장 합계</span></div>' +
      '<div class="sum-tile"><span class="t-name">결제 대기</span><span class="t-num num">' + pend.length + '건</span><span class="t-sub">' + F.won(pend.reduce(function (a, p) { return a + p.amount; }, 0)) + ' · 링크 발송 후 결제 전</span></div>' +
      '<div class="sum-tile"><span class="t-name">링크 만료</span><span class="t-num num">' + exp.length + '건</span><span class="t-sub">다시 보내기 필요</span></div></div>' +
      '<div class="table-bar"><div class="toggle-group" role="group" aria-label="결제 상태">' + [['', '전체'], ['paid', '결제 완료'], ['pending', '결제 대기'], ['expired', '링크 만료']].map(function (d) { return '<button type="button" class="toggle" aria-pressed="' + (st === d[0]) + '" data-action="pay-st" data-s="' + d[0] + '">' + d[1] + '</button>'; }).join('') + '</div>' +
      '<div class="bar-actions"><button type="button" class="btn btn-outline" data-action="export-csv" data-what="payments">' + ic('download') + '엑셀 내려받기</button></div></div>' +
      App.table(payCols(true), rows, { testid: 'main-table', key: 'pays', per: 10, empty: '조건에 맞는 결제가 없습니다' });
    return { nav: 'payments', title: '결제 내역', crumbs: [{ label: '결제' }], html: html };
  };
  App.actions['pay-st'] = function (el) { App.state.paySt = el.dataset.s; App.state.pg_pays = 1; App.refresh(); };

  /* 입금 내역 */
  App.depState = function (d) {
    if (d.status === 'auto') return '<span class="st st-done">' + ic('circle-check-filled') + '자동 확인</span>';
    if (d.status === 'manual') return '<span class="st st-done">' + ic('user-check') + '수동 확인</span>';
    if (d.status === 'mismatch') return '<span class="st st-fail">' + ic('alert-triangle') + '금액 불일치</span>';
    return '<span class="st st-warn">' + ic('help') + '미확인</span>';
  };
  routes.deposits = function () {
    var all = App.sortDesc(db().deposits); var st = App.state.depSt || '';
    var rows = all.filter(function (d) { return !st || d.status === st; });
    var cnt = function (s) { return all.filter(function (d) { return d.status === s; }).length; };
    var html = '<div class="info-line" data-testid="page-first-row"><span class="inline"><span class="dot dot-live" aria-hidden="true"></span><strong>은행 입금 알림 받는 중</strong><span class="muted">· 마지막 수신 ' + F.time(all[0].at) + ' · 연결 계좌 3개</span></span>' +
      '<div class="toggle-group" role="group" aria-label="확인 상태" style="margin-left:auto">' + [['', '전체 ' + all.length], ['auto', '자동 확인 ' + cnt('auto')], ['mismatch', '금액 불일치 ' + cnt('mismatch')], ['unconfirmed', '미확인 ' + cnt('unconfirmed')], ['manual', '수동 확인 ' + cnt('manual')]].map(function (d) { return '<button type="button" class="toggle" aria-pressed="' + (st === d[0]) + '" data-action="dep-st" data-s="' + d[0] + '">' + d[1] + '</button>'; }).join('') + '</div></div>' +
      App.table([
        { h: '입금 일시', cell: function (d) { return '<button type="button" class="link num" data-action="dep-detail" data-id="' + d.id + '">' + F.dt(d.at) + '</button>'; } },
        { h: '입금자명', cell: function (d) { return esc(d.who); } },
        { h: '은행', cell: function (d) { return esc(d.bank); } },
        { h: '입금액', cls: 'num-r', cell: function (d) { return '<strong class="num">' + F.won(d.amount) + '</strong>'; } },
        { h: '연결된 청구', cell: function (d) { if (!d.claim) return '<span class="muted">연결 전' + (d.guess ? ' · 추정 ' + esc(App.cust(d.guess).name) : '') + '</span>'; var c = App.cust(d.claim.customerId); return '<span class="cell-stack"><span>' + esc(d.claim.asId || d.claim.label) + ' · ' + esc(c.name) + '</span><span class="sub num">청구액 ' + F.won(d.claim.amount) + '</span></span>'; } },
        { h: '확인 상태', cell: function (d) { var diff = d.claim ? d.amount - d.claim.amount : 0; return App.depState(d) + (d.status === 'mismatch' ? ' <span class="sub" style="display:inline;color:#e7000b">차액 ' + (diff > 0 ? '+' : '') + F.n(diff) + '원</span>' : ''); } }
      ], rows, { testid: 'main-table', key: 'deps', per: 10, footNote: '불일치·미확인은 관리자가 [청구 연결]로 처리', empty: '조건에 맞는 입금이 없습니다' });
    return { nav: 'deposits', title: '입금 내역', crumbs: [{ label: '결제' }], html: html };
  };
  App.actions['dep-st'] = function (el) { App.state.depSt = el.dataset.s; App.state.pg_deps = 1; App.refresh(); };
  App.actions['dep-detail'] = function (el) {
    var d = App.by(db().deposits, el.dataset.id);
    detailDrawer('입금 상세', esc(d.who + ' · ' + d.bank), [['입금 일시', F.dtFull(d.at)], ['입금자명', esc(d.who)], ['은행', esc(d.bank)], ['입금액', '<strong class="num">' + F.won(d.amount) + '</strong>'], ['연결된 청구', d.claim ? esc((d.claim.asId || d.claim.label) + ' · ' + App.cust(d.claim.customerId).name + ' · ' + F.won(d.claim.amount)) : '연결 전'], ['확인 상태', App.depState(d)], ['처리 메모', esc(d.memo || '—')]]);
  };

  /* 공지사항 */
  routes.notices = function () {
    var me = App.me(); var all = App.sortDesc(db().notices);
    var unread = all.filter(function (n) { return n.readBy.indexOf(me.id) < 0; });
    var html = '<div class="info-line" data-testid="page-first-row">' + (unread.length ? '<span class="unread"><span class="dot" aria-hidden="true"></span>안 읽은 공지 ' + unread.length + '건</span><span class="muted">· 제목을 누르면 읽음으로 표시됩니다</span>' : '<span class="inline">' + ic('circle-check-filled') + '<strong>안 읽은 공지 0건</strong></span><span class="muted">· 모든 공지를 읽었습니다</span>') + '</div>' +
      App.table([
        { h: '제목', cell: function (n) { var un = n.readBy.indexOf(me.id) < 0; return '<span class="inline" style="gap:10px">' + (un ? '<span class="unread"><span class="dot" aria-hidden="true"></span>안 읽음</span>' : '<span class="muted" style="font-size:12px;min-width:44px">읽음</span>') + '<button type="button" class="link" data-action="notice-open" data-id="' + n.id + '" style="' + (un ? 'font-weight:600' : 'font-weight:400') + '">' + esc(n.title) + '</button></span>'; } },
        { h: '작성자', cell: function (n) { return esc(App.staff(n.author).name); } },
        { h: '대상', cell: function (n) { return esc(n.target); } },
        { h: '게시일', cell: function (n) { return '<span class="num">' + F.date(n.at) + '</span>'; } },
        { h: '중요', cell: function (n) { return n.important ? '<span class="badge badge-solid">' + ic('pin') + '중요</span>' : '<span class="muted">—</span>'; } }
      ], all, { testid: 'main-table', key: 'notices', per: 10 });
    return { nav: 'notices', title: '공지사항', crumbs: [{ label: '상담센터' }], html: html };
  };
  App.actions['notice-open'] = function (el) {
    var n = App.by(db().notices, el.dataset.id); var me = App.me(); var wasUnread = n.readBy.indexOf(me.id) < 0;
    if (wasUnread) { n.readBy.push(me.id); App.save(); }
    App.drawer({ title: n.title, desc: esc(App.staff(n.author).name + ' · ' + F.date(n.at) + ' · 대상 ' + n.target), confirmDiscard: false, body: '<div class="preview" style="font-size:14px;line-height:22px;background:#fff;padding:0">' + esc(n.body) + '</div><p class="muted" style="font-size:12px">' + ic('check', 'icon-sm') + ' 읽음으로 표시했습니다 · 읽은 직원 ' + n.readBy.length + '/' + db().staff.length + '</p>',
      foot: '<button type="button" class="btn btn-outline btn-lg" data-close>닫기</button>', onClose: function () { App.refresh(); } });
    if (wasUnread) App.toast('공지를 읽음으로 표시했습니다', n.title);
  };

  /* 엑셀(CSV) 내려받기 — 오프라인 Blob */
  App.downloadCsv = function (name, head, rows) {
    var csv = '﻿' + [head].concat(rows).map(function (r) { return r.map(function (v) { v = String(v === undefined || v === null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 100);
    App.toast('엑셀 파일을 만들었습니다', name + ' · ' + rows.length + '행');
  };
  App.actions['export-csv'] = function (el) {
    var w = el.dataset.what;
    if (w === 'customers') App.downloadCsv('고객목록_샘플.csv', ['고객번호', '이름', '전화번호', '주소', '등록일'], db().customers.map(function (c) { return [c.id, c.name, c.phone, c.addr, c.since]; }));
    if (w === 'consults') App.downloadCsv('상담이력_샘플.csv', ['상담일시', '유형', '고객', '모델', '증상', '처리', '상태', '담당'], App.sortDesc(db().consults).map(function (k) { return [F.dtFull(k.at), App.TYPE[k.type], App.cust(k.customerId).name, k.model, k.symptom, k.action, k.status, App.staff(k.staffId).name]; }));
    if (w === 'as') App.downloadCsv('AS진행_샘플.csv', ['접수번호', '고객', '모델', '단계', '접수일시'], db().asCases.filter(function (a) { return a.stage !== 'done'; }).map(function (a) { return [a.id, App.cust(a.customerId).name, a.model, App.stageName(a.stage), F.dtFull(a.receivedAt)]; }));
    if (w === 'payments') App.downloadCsv('결제내역_샘플.csv', ['요청일시', '고객', '접수번호', '금액', '수단', '상태', '승인번호'], App.sortDesc(db().payments).map(function (p) { return [F.dtFull(p.at), App.cust(p.customerId).name, p.asId, p.amount, p.method === 'card' ? '카드' : '무통장', p.status, p.approval]; }));
  };

  /* =========================================================
   * 앱 틀 설정
   * ========================================================= */
  function cfg(page) {
    var me = App.me(); var fails = db().messages.filter(function (m) { return m.status === 'failed'; }).length;
    var unread = db().notices.filter(function (n) { return n.readBy.indexOf(me.id) < 0; }).length;
    var bell = bellItems().n; var isAdmin = me.role === 'admin';
    return {
      brand: '모아린 AS센터', showAdminLink: isAdmin,
      quick: '<button type="button" class="btn btn-primary" style="flex:1;justify-content:flex-start;padding:0 10px" data-testid="primary-action" data-action="quick-consult">' + ic('circle-plus-filled') + '빠른 상담 등록</button><button type="button" class="btn btn-outline btn-icon" data-action="new-message" aria-label="새 문자 보내기">' + ic('message') + '</button>',
      groups: [
        { items: [
          { id: 'dashboard', href: '#/dashboard', icon: 'dashboard', label: '현황판' },
          { id: 'customers', href: '#/customers', icon: 'users', label: '고객' },
          { id: 'consults', href: '#/consults', icon: 'history', label: '상담 이력' },
          { id: 'as', href: '#/as', icon: 'tool', label: 'AS 진행' },
          { id: 'calls', href: '#/calls', icon: 'phone', label: '통화 기록' },
          { id: 'messages', href: '#/messages', icon: 'message', label: '문자·알림톡', count: fails || '', countLabel: '발송 실패 ' + fails + '건' }
        ] },
        { label: '결제', items: [
          { id: 'payments', href: '#/payments', icon: 'credit-card', label: '결제 내역' },
          { id: 'deposits', href: '#/deposits', icon: 'building-bank', label: '입금 내역' }
        ] },
        { label: '센터', items: [{ id: 'notices', href: '#/notices', icon: 'speakerphone', label: '공지사항', count: unread || '', countLight: true, countLabel: '안 읽은 공지 ' + unread + '건' }] }
      ],
      bottom: (isAdmin ? '<li><a class="nav-link" href="admin.html#/overview" data-testid="admin-link">' + ic('settings') + '<span>관리자 화면</span></a></li>' : '') +
        '<li><button type="button" class="nav-link" data-action="focus-search">' + ic('search') + '<span>고객 검색</span></button></li>',
      user: '<div class="sb-user">' + App.avatar(me) + '<div class="sb-user-text"><div class="sb-user-name">' + esc(me.name) + '</div><div class="sb-user-sub">내선 ' + esc(me.ext) + '</div></div>' +
        '<label class="sr-only" for="my-status">내 상태</label><select class="select-sm" id="my-status" data-change="my-status" style="width:112px">' + [['available', '상담 가능'], ['away', '자리 비움']].concat(me.status === 'oncall' ? [['oncall', '통화 중']] : []).map(function (s) { return '<option value="' + s[0] + '"' + (me.status === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></div>',
      headRight: '<div class="head-search"><div class="search-box">' + ic('search') + '<input id="head-search" type="search" placeholder="전화번호·이름 검색" aria-label="고객 검색(전화번호·이름)" autocomplete="off" aria-controls="search-results"></div></div>' +
        '<span class="cw-box inline" style="gap:4px;flex-wrap:nowrap">' + widgetHtml() + '</span>' +
        '<button type="button" class="btn btn-ghost btn-icon bell" data-menu data-action="bell" aria-haspopup="menu" aria-expanded="false" aria-label="알림 ' + bell + '건">' + ic('bell') + (bell ? '<span class="bell-count" aria-hidden="true">' + bell + '</span>' : '') + '</button>' +
        App.accountButton()
    };
  }
  App.afterRender = function () { bindSearch(document.getElementById('app')); updateWidget(); if (App.call && App.call.phase === 'ringing') { if (!document.querySelector('.incoming')) showIncoming(); } else document.body.classList.remove('call-ringing'); };

  document.addEventListener('DOMContentLoaded', function () {
    var h = (location.hash.replace(/^#\/?/, '').split('/')[0]) || 'dashboard';
    App.state.firstRoute = h;
    App.start(routes, '/dashboard', cfg);
    if (App.call.phase === 'waiting' || App.call.phase === 'oncall' || App.call.phase === 'dialing') updateWidget();
    if (window.DemoKit && DemoKit.reset) DemoKit.reset({ onReset: function () { try { localStorage.removeItem(App.KEY); sessionStorage.removeItem(App.CALL_KEY); sessionStorage.removeItem('w160100.sb'); } catch (e) { /* 무시 */ } location.hash = '#/dashboard'; location.reload(); } });
  });
})();
