/* 근로자 QR 출퇴근 — 앱 설치·회원가입 없이 이름·연락처·소속을 처음 한 번만 입력하고 출근·퇴근을 누른다. 기록은 ERP 출역(앱과 같은 기록 한 벌)에 들어간다. */
(function () {
  'use strict';
  var Store = Moru.Store, Calc = Moru.Calc, Fmt = Moru.Fmt, esc = Fmt.esc;
  var S = Store.load();
  var site = new URLSearchParams(location.search).get('site') || 'p1';
  var root = document.getElementById('qr-app');
  var editing = false;

  function fit() {
    var ph = document.getElementById('phone');
    if (innerWidth >= 600) { var avail = innerHeight - 32, H = Math.min(932, avail), sc = 1; if (H - 24 < 640) { H = 664; sc = avail / 664; } ph.style.setProperty('--ph', H + 'px'); ph.style.setProperty('--sc', sc); document.body.classList.toggle('scaled', sc < 1); }
    else { ph.style.removeProperty('--ph'); ph.style.removeProperty('--sc'); }
  }
  function toast(msg) {
    var L = document.getElementById('layer'); var t = document.createElement('div'); t.className = 'toast'; t.style.bottom = '16px'; t.setAttribute('role', 'status'); t.innerHTML = '<span>' + esc(msg) + '</span>'; L.innerHTML = ''; L.appendChild(t); setTimeout(function () { t.remove(); }, 2500);
  }
  function rec() { var id = S.qr.records[site + '|' + Fmt.todayKey()]; return id ? S.attendance.filter(function (a) { return a.id === id; })[0] : null; }
  function nowHM() { return Fmt.nowIso().slice(11, 16); }
  function toMin(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }

  function render() {
    var p = Calc.project(S, site);
    if (!p) { root.innerHTML = '<div class="qhead"><small>모루워크 현장 출퇴근</small><h1>현장을 찾을 수 없습니다</h1></div><div class="empty">현장 입구의 QR 코드를 다시 찍어 주세요.</div>' + foot(); return; }
    var head = '<div class="qhead"><small>모루워크 현장 출퇴근</small><h1>' + esc(p.name) + '</h1><div class="now">' + Fmt.date(Fmt.todayKey()) + ' · ' + esc(p.site) + '</div></div>';
    var w = S.qr.worker, body;
    if (!w || editing) body = form(w);
    else {
      var r = rec(), state = !r ? 'none' : r.out ? 'checked-out' : 'checked-in';
      var co = S.partners.filter(function (x) { return x.id === w.company; })[0];
      body = '<div class="who"><span class="av av-40" aria-hidden="true">' + esc(w.name.charAt(0)) + '</span><span style="flex:1;min-width:0"><b>' + esc(w.name) + '</b><span>' + esc(co ? co.name + ' · ' + co.trade : w.companyEtc) + ' · ' + esc(w.phone) + '</span></span><button type="button" class="txtbtn accent" data-action="edit" style="font-size:15px">정보 수정</button></div>' +
        '<div class="clock"><b id="clock">' + nowHM() + '</b><span>현재 시각</span></div>' +
        '<div data-state="' + state + '">' +
        (state === 'none' ? '<button type="button" class="bigbtn" data-action="checkin">출근<small>누르면 출근 시각이 ERP 출역에 기록됩니다</small></button>' : '') +
        (state === 'checked-in' ? '<div class="result" role="status">' + icon('check', 20) + '<span>출근 ' + r.in + ' · ERP 출역 전송 완료</span></div><button type="button" class="bigbtn out" data-action="checkout">퇴근<small>오늘 일을 마치면 누르세요</small></button>' : '') +
        (state === 'checked-out' ? (function () { var w = Calc.work(r.in, r.out); return '<div class="result" role="status">' + icon('check', 20) + '<span>오늘 기록 완료<br>출근 ' + r.in + ' · 퇴근 ' + r.out + '<br>근무 ' + w.hours.toFixed(1) + '시간(점심 1시간 제외) · 공수 ' + w.gongsu.toFixed(1) + '<br>ERP 출역·공수 전송 완료</span></div>'; })() : '') +
        '</div><p class="center-note" style="margin-top:16px">다른 현장으로 옮기면 그 현장의 QR을 찍으세요. 이 휴대폰에 저장한 정보로 바로 기록됩니다.</p>';
    }
    root.innerHTML = head + body + foot();
    if (!w || editing) bindForm();
  }
  function sitePartners() { var p = Calc.project(S, site); if (!p) return []; var ids = p.trades.map(function (t) { return t.partner; }); return S.partners.filter(function (x) { return ids.indexOf(x.id) >= 0; }); }
  function foot() { return '<div class="foot">이름·연락처는 출역·공수 기록에만 쓰입니다.<br>시연용 프로토타입 · 샘플 데이터</div>'; }
  function form(w) {
    w = w || {};
    return '<div class="field" style="padding-top:20px"><div class="hint" style="font-size:14px;color:#555">처음 한 번만 입력하면 다음부터는 출근·퇴근 버튼만 누르면 됩니다. 앱 설치나 회원가입이 필요 없습니다.</div></div>' +
      '<div class="field"><label for="w-name">이름</label><input class="inp" id="w-name" autocomplete="name" value="' + esc(w.name || '') + '"><div class="errmsg" id="e-name"></div></div>' +
      '<div class="field"><label for="w-phone">연락처</label><input class="inp" id="w-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000" value="' + esc(w.phone || '') + '"><div class="errmsg" id="e-phone"></div></div>' +
      '<div class="field"><label for="w-company">소속</label><select class="sel" id="w-company"><option value="">소속 업체 선택</option>' + sitePartners().map(function (x) { return '<option value="' + x.id + '"' + (w.company === x.id ? ' selected' : '') + '>' + esc(x.name + ' · ' + x.trade) + '</option>'; }).join('') + '<option value="etc"' + (w.company === 'etc' ? ' selected' : '') + '>목록에 없음(직접 입력)</option></select><div class="errmsg" id="e-company"></div></div>' +
      '<div class="field" id="etc-wrap"' + (w.company === 'etc' ? '' : ' hidden') + '><label for="w-company-etc">소속 직접 입력</label><input class="inp" id="w-company-etc" value="' + esc(w.companyEtc || '') + '"></div>' +
      '<div style="padding:16px 20px 8px 24px"><button type="button" class="btn primary wide" data-action="register">저장하고 계속</button></div>';
  }
  function bindForm() {
    ['w-name', 'w-phone', 'w-company'].forEach(function (id) {
      var el = document.getElementById(id); el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function () { el.classList.remove('err'); document.getElementById('e-' + id.slice(2)).innerHTML = ''; if (id === 'w-company') document.getElementById('etc-wrap').hidden = el.value !== 'etc'; });
    });
  }
  function err(id, msg) { var el = document.getElementById('w-' + id); el.classList.add('err'); document.getElementById('e-' + id).innerHTML = icon('alert', 16) + msg; return el; }
  var A = {
    register: function () {
      var n = document.getElementById('w-name').value.trim(), ph = document.getElementById('w-phone').value.trim(), c = document.getElementById('w-company').value, first = null;
      if (!n) first = first || err('name', '이름을 입력하세요');
      var digits = ph.replace(/\D/g, '');
      if (!/^01[016789]\d{7,8}$/.test(digits)) first = first || err('phone', '연락처 형식을 확인하세요(예: 010-1234-5678)');
      if (!c) first = first || err('company', '소속을 선택하세요');
      var etc = document.getElementById('w-company-etc').value.trim();
      if (c === 'etc' && !etc) { first = first || document.getElementById('w-company-etc'); toast('소속을 직접 입력하세요'); }
      if (first) { first.focus(); return; }
      S.qr.worker = { name: n, phone: digits.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3'), company: c, companyEtc: etc };
      editing = false; Store.save(S); render(); toast('저장했습니다. 이제 출근을 누르세요');
    },
    edit: function () { editing = true; render(); },
    checkin: function () {
      var w = S.qr.worker, co = S.partners.filter(function (x) { return x.id === w.company; })[0] || { id: 'etc', name: w.companyEtc, trade: '기타' };
      var id = 'W' + (++S.seq), t = nowHM();
      S.attendance.push({ id: id, projectId: site, date: Fmt.todayKey(), partner: co.id, trade: co.trade, name: w.name, phone: w.phone, in: t, out: null, source: 'QR' });
      S.qr.records[site + '|' + Fmt.todayKey()] = id;
      var a = Calc.attendance(S, site), p = Calc.project(S, site);
      var room = S.rooms.filter(function (r) { return r.projectId === site && r.kind === 'project'; })[0];
      if (room) S.messages.push({ id: 'm' + (++S.seq), room: room.id, from: 'erp', at: Fmt.nowIso(), type: 'card', card: { kind: 'ERP 알림', title: '출근 기록(QR) — ' + w.name, meta: co.name + ' · ' + t + ' · 금일 ' + a.today + '명 · 누계 ' + a.cum + '명', link: '#/workers?p=' + site }, readBy: [], status: 'sent' });
      S.notifications.push({ id: 'N' + (++S.seq), to: p.owner, at: Fmt.nowIso(), kind: 'erp', title: '출근 기록(QR) — ' + w.name, sub: p.name, body: co.name + ' · ' + t + ' · 금일 ' + a.today + '명', link: '#/workers?p=' + site, read: false });
      Store.save(S); render(); toast('출근 ' + t + ' · ERP 출역 전송 완료');
    },
    checkout: function () {
      var r = rec(); r.out = nowHM();
      Store.save(S); render(); toast('퇴근 ' + r.out + ' · 공수 ' + Calc.work(r.in, r.out).gongsu.toFixed(1) + ' 전송 완료');
    }
  };
  document.addEventListener('click', function (e) { var el = e.target.closest('[data-action]'); if (el && A[el.getAttribute('data-action')]) { e.preventDefault(); A[el.getAttribute('data-action')](el); } });
  addEventListener('storage', function (e) { if (e.key === Store.key) { S = Store.load(); render(); } });
  setInterval(function () { var c = document.getElementById('clock'); if (c) c.textContent = nowHM(); }, 15000);
  fit(); addEventListener('resize', fit);
  if (window.DemoKit) DemoKit.reset({ onReset: function () { Store.reset(); location.reload(); } });
  render();
})();
