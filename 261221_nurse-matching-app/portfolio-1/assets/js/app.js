/* 닿음 방문간호 — 사용자 앱(보호자·간호사). 해시 주소: #/find #/nurse/:id #/request/:id #/request-done/:rid #/applicants #/applicant/:id
   #/requests #/my #/my/notify #/login · 간호사 #/n/home #/n/apply #/n/apply/new #/n/profile #/n/my */
(function () {
  'use strict';
  var D = Store.load();
  var esc = Store.esc, I = Icon, SPEC = Store.SPECIALTIES, DAYS = Store.DAYS;
  var app = document.getElementById('app');
  var overlay = document.getElementById('overlay');
  var view = { filters: { specialty: [], day: [], time: '', career: '' }, appFilters: { match: false, specialty: [] }, search: '', searchOpen: false, draft: null, profileDraft: null, freshSpecs: [], loginVerified: false };

  function save() { Store.save(D); }
  function nurseById(id) { return D.nurses.filter(function (n) { return n.id === id; })[0]; }
  function appById(id) { return D.applications.filter(function (a) { return a.id === id; })[0]; }
  function me() { return nurseById(D.session.nurseId); }
  function img(file, cls, alt) { return file ? '<img class="thumb ' + (cls || '') + '" src="assets/img/' + file + '.webp" alt="' + esc(alt || '') + '" width="88" height="88" loading="lazy">' : '<span class="thumb thumb-empty ' + (cls || '') + '" role="img" aria-label="사진 없음">' + I('photoEmpty', 88) + '</span>'; }
  function liked(id) { return D.likes.indexOf(id) >= 0; }

  /* ---------- 알림·시트·대화상자 ---------- */
  var toastTimer;
  function toast(msg) {
    var t = overlay.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); overlay.appendChild(t); }
    t.innerHTML = I('check', 20) + '<span>' + esc(msg) + '</span>';
    requestAnimationFrame(function () { t.classList.add('show'); });
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3000);
  }
  var lastFocus = null;
  function closeLayer() {
    var layers = overlay.querySelectorAll('.scrim, .sheet, .dialog');
    if (!layers.length) return;
    layers.forEach(function (el) { el.classList.remove('open'); });
    setTimeout(function () { layers.forEach(function (el) { el.remove(); }); }, 220);
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }
  function openLayer(kind, html, onMount) {
    closeLayerNow();
    lastFocus = document.activeElement;
    var scrim = document.createElement('div'); scrim.className = 'scrim';
    var box = document.createElement('div'); box.className = kind; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = (kind === 'sheet' ? '<div class="sheet-handle" aria-hidden="true"></div>' : '') + html;
    var h = box.querySelector('h2'); if (h) { h.id = 'layer-title'; h.tabIndex = -1; box.setAttribute('aria-labelledby', 'layer-title'); }
    scrim.addEventListener('click', closeLayer);
    overlay.appendChild(scrim); overlay.appendChild(box);
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLayer(); });
    if (onMount) onMount(box);
    requestAnimationFrame(function () { scrim.classList.add('open'); box.classList.add('open'); if (h) h.focus({ preventScroll: true }); });
    return box;
  }
  function closeLayerNow() { overlay.querySelectorAll('.scrim, .sheet, .dialog').forEach(function (el) { el.remove(); }); }
  function confirmDialog(title, text, okLabel, onOk) {
    openLayer('dialog', '<h2>' + esc(title) + '</h2><p class="dialog-text">' + esc(text) + '</p><div class="dialog-foot"><button type="button" class="btn btn-lg btn-weak" data-x="cancel">닫기</button><button type="button" class="btn btn-lg btn-dark" data-x="ok">' + esc(okLabel) + '</button></div>', function (box) {
      box.querySelector('[data-x=cancel]').onclick = closeLayer;
      box.querySelector('[data-x=ok]').onclick = function () { closeLayer(); onOk(); };
    });
  }

  /* ---------- 공통 조각 ---------- */
  function header(opt) {
    opt = opt || {};
    var acct = D.session.loggedIn ? (D.session.role === 'nurse' ? me().name : D.guardian.name) : '';
    var home = D.session.role === 'nurse' ? '#/n/home' : '#/find';
    var myHref = D.session.role === 'nurse' ? '#/n/my' : '#/my';
    return '<header class="app-header">' +
      (opt.back ? '<button type="button" class="icon-btn back" data-back aria-label="뒤로">' + I('left') + '</button>' : '') +
      '<a class="logo" href="' + (D.session.loggedIn ? home : '#/login') + '">' + Logo() + '</a><span class="spacer"></span>' +
      (D.session.loggedIn ? '<div class="h-actions">' + (D.session.role === 'guardian' ? '<button type="button" class="icon-btn" data-action="open-search" aria-label="간호사 검색">' + I('search') + '</button>' : '') +
        '<a class="account-btn" href="' + myHref + '" aria-label="내 계정 ' + esc(acct) + '"><span data-account>' + esc(acct) + '</span></a></div>' : '') +
      '</header>';
  }
  function tabbar(cur) {
    var tabs = D.session.role === 'nurse'
      ? [['home', '#/n/home', '받은 요청', 'tabInbox'], ['apply', '#/n/apply', '지원서', 'tabDoc'], ['profile', '#/n/profile', '프로필', 'tabCard'], ['my', '#/n/my', '마이', 'tabUser']]
      : [['find', '#/find', '찾기', 'tabFind'], ['applicants', '#/applicants', '지원서', 'tabDoc'], ['requests', '#/requests', '신청 내역', 'tabCal'], ['my', '#/my', '마이', 'tabUser']];
    return '<nav class="tabbar" aria-label="주 메뉴">' + tabs.map(function (t) {
      var on = t[0] === cur;
      return '<a href="' + t[1] + '" data-tab="' + t[0] + '"' + (on ? ' aria-current="page"' : '') + '>' + I(t[3] + (on ? 'On' : ''), 24) + '<span>' + t[2] + '</span></a>';
    }).join('') + '</nav>';
  }
  function statusBadge(status) {
    var m = { requested: ['신청됨', 'badge-yellow'], matched: ['매칭 확정', 'badge-green'], ended: ['종료', 'badge-gray'], cancelled: ['취소됨', 'badge-gray'] }[status] || ['', ''];
    return '<span class="badge ' + m[1] + '" data-status>' + m[0] + '</span>';
  }
  function nurseRow(n, opt) {
    opt = opt || {};
    return '<article class="nurse-row" data-id="' + n.id + '">' +
      (opt.static ? '' : '<a class="row-link" href="#/nurse/' + n.id + '" aria-label="' + esc(n.name) + ' 간호사 상세 보기"></a>') +
      '<div class="row-top"><h3>' + esc(n.name) + ' 간호사</h3>' +
      (opt.static ? '' : '<button type="button" class="like" data-like="' + n.id + '" aria-pressed="' + liked(n.id) + '" aria-label="관심 간호사' + (liked(n.id) ? ' 해제' : '') + '">' + I(liked(n.id) ? 'heartFill' : 'heart', 24) + '</button>') + '</div>' +
      '<div class="row-body"><ul class="row-info"><li>' + I('career', 16) + '<span class="num">경력 ' + n.career + '년 · ' + n.age + '세</span></li>' +
      '<li>' + I('clock', 16) + '<span class="num">' + esc(n.days) + ' · ' + esc(n.time) + '</span></li></ul>' +
      '<p class="row-meta">' + esc(n.center) + '<span class="dot"><span class="sr-only">, </span></span>' + esc(n.dong) + '<span class="dot"><span class="sr-only">, </span></span>' + esc(n.dist) + '</p>' +
      '<div class="tags">' + n.specialties.map(function (s) { return '<span class="tag">' + esc(s) + '</span>'; }).join('') + '</div></div>' +
      '<div class="row-thumb">' + img(n.photo, '', n.name + ' 간호사 사진') + '</div></article>';
  }

  /* ---------- 거르기 ---------- */
  function timeStart(t) { return parseInt(t.split(' ~ ')[0], 10); }
  function timeEnd(t) { return parseInt(t.split(' ~ ')[1], 10); }
  function filtered() {
    var f = view.filters, q = view.search.trim();
    return D.nurses.filter(function (n) {
      if (!n.active) return false;
      if (f.specialty.length && !f.specialty.some(function (s) { return n.specialties.indexOf(s) >= 0; })) return false;
      if (f.day.length) { var nd = Store.expandDays(n.days); if (!f.day.every(function (d) { return nd.indexOf(d) >= 0; })) return false; }
      if (f.time === 'am' && timeStart(n.time) > 9) return false;
      if (f.time === 'pm' && (timeEnd(n.time) < 17 || timeStart(n.time) > 13)) return false;
      if (f.time === 'eve' && timeEnd(n.time) < 20) return false;
      if (f.career && n.career < parseInt(f.career, 10)) return false;
      if (q && (n.name + n.center + n.dong + n.specialties.join('')).indexOf(q) < 0) return false;
      return true;
    });
  }
  var TIMES = { am: '오전 09:00부터', pm: '오후 13:00 ~ 17:00', eve: '저녁 20:00까지' };
  function chipLabel(key) {
    var f = view.filters;
    if (key === 'specialty') return f.specialty.length ? f.specialty[0] + (f.specialty.length > 1 ? ' 외 ' + (f.specialty.length - 1) : '') : '전문 분야';
    if (key === 'day') return f.day.length ? Store.joinDays(f.day) : '요일';
    if (key === 'time') return f.time ? { am: '오전', pm: '오후', eve: '저녁' }[f.time] : '시간';
    if (key === 'career') return f.career ? f.career + '년 이상' : '경력';
  }
  function chip(key, on, label, attr) {
    return '<button type="button" class="chip-btn" aria-pressed="' + !!on + '" aria-haspopup="dialog" ' + (attr || '') + '><span class="filter-chip" data-filter="' + key + '">' + I('check', 16, 'ic-check') + '<span>' + esc(label) + '</span>' + I('down', 16) + '</span></button>';
  }
  function filterSheet(key) {
    var f = view.filters, body = '', title = { specialty: '전문 분야', day: '요일', time: '시간', career: '경력' }[key];
    if (key === 'specialty') body = SPEC.map(function (s) { var c = D.nurses.filter(function (n) { return n.active && n.specialties.indexOf(s) >= 0; }).length; return '<label class="check-row" data-value="' + s + '"><input type="checkbox" name="v" value="' + s + '"' + (f.specialty.indexOf(s) >= 0 ? ' checked' : '') + '><span class="check-box">' + I('check', 16) + '</span>' + s + '<span class="sub num">' + c + '명</span></label>'; }).join('');
    if (key === 'day') body = '<p class="meta">고른 요일에 모두 방문할 수 있는 간호사만 보여요.</p><div class="pick-chips" style="margin-top:12px">' + DAYS.map(function (d) { return '<label class="pick day-pick" data-value="' + d + '"><input type="checkbox" name="v" value="' + d + '"' + (f.day.indexOf(d) >= 0 ? ' checked' : '') + ' aria-label="' + d + '요일"><span>' + d + '</span></label>'; }).join('') + '</div>';
    if (key === 'time') body = [['am', '오전 (09:00 이전부터 방문)'], ['pm', '오후 (13:00 ~ 17:00 방문)'], ['eve', '저녁 (20:00까지 방문)']].map(function (o) { return '<label class="check-row" data-value="' + o[0] + '"><input type="radio" name="v" value="' + o[0] + '"' + (f.time === o[0] ? ' checked' : '') + '><span class="check-box">' + I('check', 16) + '</span>' + o[1] + '</label>'; }).join('');
    if (key === 'career') body = ['5', '10', '20'].map(function (o) { return '<label class="check-row" data-value="' + o + '"><input type="radio" name="v" value="' + o + '"' + (f.career === o ? ' checked' : '') + '><span class="check-box">' + I('check', 16) + '</span>경력 ' + o + '년 이상</label>'; }).join('');
    openLayer('sheet', '<h2>' + title + '</h2><form class="sheet-body" id="filter-form">' + body + '</form><div class="sheet-foot"><button type="button" class="btn btn-lg btn-weak" data-action="clear">초기화</button><button type="button" class="btn btn-lg btn-dark" data-action="apply">적용하기</button></div>', function (box) {
      box.querySelector('[data-action=clear]').onclick = function () { box.querySelectorAll('input').forEach(function (i) { i.checked = false; }); };
      box.querySelector('[data-action=apply]').onclick = function () {
        var vals = [].slice.call(box.querySelectorAll('input:checked')).map(function (i) { return i.value; });
        if (key === 'specialty' || key === 'day') f[key] = vals; else f[key] = vals[0] || '';
        closeLayer(); render();
        var n = filtered().length;
        toast(n ? '조건에 맞는 간호사 ' + n + '명' : '조건에 맞는 간호사가 없어요');
      };
    });
  }

  /* ---------- 화면: 보호자 ---------- */
  var pages = {};
  pages.find = function () {
    var list = filtered(), f = view.filters;
    var chips = chip('specialty', f.specialty.length, chipLabel('specialty'), 'data-open="specialty"') + chip('day', f.day.length, chipLabel('day'), 'data-open="day"') + chip('time', f.time, chipLabel('time'), 'data-open="time"') + chip('career', f.career, chipLabel('career'), 'data-open="career"');
    var any = f.specialty.length || f.day.length || f.time || f.career || view.search;
    return { tab: 'find', html: header() +
      (view.searchOpen ? '<form class="search-bar" id="search-form" role="search"><label class="sr-only" for="q">간호사 이름·센터·동네</label><input class="input" id="q" name="q" value="' + esc(view.search) + '" placeholder="이름·센터·동네로 찾기" autocomplete="off"><button type="button" class="btn btn-sm btn-weak" data-action="close-search">닫기</button></form>' : '') +
      '<div class="page-head"><h1 class="page-title">상계동 근처 방문간호사</h1></div>' +
      '<div class="chip-row find-chips" role="group" aria-label="거르기">' + chips + '</div>' +
      '<div class="list" aria-live="polite">' + (list.length ? list.map(function (n) { return nurseRow(n); }).join('') :
        '<div class="empty"><p class="empty-title">조건에 맞는 간호사가 없어요</p><p class="meta">요일이나 시간 조건을 줄이면 더 많은 간호사를 볼 수 있어요.</p>' + (any ? '<button type="button" class="btn btn-sm btn-dark" data-action="clear-filters">거르기 초기화</button>' : '') + '</div>') + '</div>' };
  };
  pages.nurse = function (id) {
    var n = nurseById(id); if (!n) return pages.find();
    var received = D.requests.filter(function (r) { return r.nurseId === n.id; }).length;
    return { bar: 'action', html: header({ back: true }) +
      '<article class="detail"><div class="detail-head"><div><h1 class="page-title detail-title">' + esc(n.name) + ' 간호사</h1><p class="meta">' + esc(n.center) + '<span class="dot"><span class="sr-only">, </span></span>' + esc(n.seen) + '</p></div>' + img(n.photo, '', n.name + ' 간호사 사진') + '</div>' +
      '<hr class="divider"><ul class="info-list">' +
      '<li>' + I('spec', 16) + '<span class="info-value">' + n.specialties.map(esc).join(' · ') + '</span></li>' +
      '<li>' + I('career', 16) + '<span class="info-value num">경력 ' + n.career + '년 · ' + n.age + '세</span></li>' +
      '<li>' + I('clock', 16) + '<span class="info-value num">' + esc(n.days) + ' · ' + esc(n.time) + '</span></li>' +
      '<li>' + I('pin', 16) + '<span class="info-value">' + n.areas.map(esc).join(' · ') + ' 방문</span></li>' +
      '<li>' + I('shield', 16) + '<span class="info-value">간호사 면허 확인됨</span></li></ul>' +
      '<section class="detail-section"><h2>소개</h2><p class="body-text">' + esc(n.intro) + '</p></section>' +
      '<section class="detail-section"><h2>주요 경력</h2><ul class="career-list">' + n.history.map(function (h) { return '<li><span>' + esc(h.place) + '</span><span class="meta num">' + esc(h.period) + '</span></li>'; }).join('') + '</ul></section>' +
      '<p class="detail-stats num">후기 ' + n.reviews + '<span class="dot"><span class="sr-only">, </span></span>방문 ' + n.visits.toLocaleString('ko-KR') + '회<span class="dot"><span class="sr-only">, </span></span>받은 신청 ' + received + '건</p>' +
      '<section class="detail-section"><h2>방문 가능 지역</h2><div class="info-box area-box"><p class="info-value" style="font-weight:700">' + n.areas.map(esc).join(' · ') + '</p><p class="addr"><span>' + esc(n.center) + ' · 서울 노원구 ' + esc(n.dong) + '</span><button type="button" class="text-btn" data-copy="' + esc(n.center) + ' 서울 노원구 ' + esc(n.dong) + '">주소 복사</button></p></div>' +
      '<p class="contact-lock">' + I('shield', 16) + '연락처는 매칭이 확정된 뒤 공개돼요</p></section></article>' +
      '<div class="action-bar"><button type="button" class="like-lg" data-like="' + n.id + '" aria-pressed="' + liked(n.id) + '" aria-label="관심 간호사' + (liked(n.id) ? ' 해제' : '') + '">' + I(liked(n.id) ? 'heartFill' : 'heart', 24) + '</button>' +
      '<a class="btn btn-lg btn-dark" href="#/request/' + n.id + '" data-action="request">방문간호 신청</a></div>' };
  };

  /* 방문간호 신청 — 다안 a(펼친 폼) · b(채워 둔 요약 + 시트로 변경) · c(간호사 한 주 일정에서 고르기) */
  function slotsOf(n) {
    var s = timeStart(n.time), e = timeEnd(n.time), out = [];
    for (var h = s; h + 2 <= e; h += 2) out.push(pad(h) + ':00 ~ ' + pad(h + 2) + ':00');
    return out;
  }
  function pad(h) { return (h < 10 ? '0' : '') + h; }
  // 방문간호 신청: 지난 신청 조건으로 미리 채운 정의 목록 + 줄마다 [변경] → 원본 시트(체크 1열 + 초기화/적용하기)
  function newDraft(n) {
    var avail = Store.expandDays(n.days), pref = ['월', '수', '금'].filter(function (d) { return avail.indexOf(d) >= 0; });
    if (!pref.length) pref = avail.slice(0, 2);
    // 개인정보 제공 동의: 지난 신청(12월 14일)에서 동의한 값을 이어 받음 — 해제하면 신청을 막는다
    return { nurseId: n.id, days: pref, time: slotsOf(n)[0], address: D.guardian.recipient.address, note: '', consent: true, changed: '' };
  }
  function nurseMini(n) {
    return '<div class="mini-row">' + img(n.photo, '', n.name + ' 간호사 사진') + '<div><p class="name">' + esc(n.name) + ' 간호사</p><p class="meta num">경력 ' + n.career + '년<span class="dot"><span class="sr-only">, </span></span>' + n.specialties.map(esc).join(' · ') + '</p></div></div>';
  }
  function sumRow(key, label, value, editable) {
    return '<li' + (view.draft.changed === key ? ' class="just-changed"' : '') + '><span class="k">' + label + '</span><span class="v num" data-sum="' + key + '">' + value + '</span>' +
      (editable ? '<button type="button" class="text-btn edit-link" data-edit="' + key + '" aria-label="' + label + ' 변경">변경</button>' : '') + '</li>';
  }
  pages.request = function (id) {
    var n = nurseById(id); if (!n) return pages.find();
    if (!view.draft || view.draft.nurseId !== id) view.draft = newDraft(n);
    var d = view.draft, r = D.guardian.recipient;
    var body = '<div class="form-page"><h1 class="page-title">방문간호 신청</h1><p class="page-sub" style="margin-top:8px">지난 신청 조건으로 채워 두었어요. 바꿀 항목만 고쳐 주세요.</p>' +
      '<div class="req-nurse">' + nurseMini(n) + '</div>' +
      '<ul class="sum-rows">' +
      sumRow('recipient', '대상자', esc(r.name) + ' · ' + r.age + '세 · ' + esc(r.grade), true) +
      sumRow('days', '희망 요일', d.days.length ? Store.joinDays(d.days) : '고르지 않음', true) +
      sumRow('time', '희망 시간', esc(d.time), true) +
      sumRow('address', '방문 주소', esc(d.address), true) + '</ul>' +
      '<p class="field-error" id="days-error" aria-live="polite"></p>' +
      '<section class="form-section"><h2>요청 사항 <span class="meta" style="font-weight:400">선택</span></h2><label class="sr-only" for="note">요청 사항</label><textarea class="textarea" id="note" name="note" placeholder="예) 엘리베이터가 없는 2층이에요. 오후 방문을 원해요." maxlength="300">' + esc(d.note) + '</textarea></section>' +
      '<section class="form-section consent-section"><label class="check-row"><input type="checkbox" name="consent" value="y"' + (d.consent ? ' checked' : '') + '><span class="check-box">' + I('check', 16) + '</span>개인정보 제공에 동의해요 (필수)</label>' +
      '<p class="meta consent-text">대상자 이름·나이·주소와 요청 사항을 간호사와 센터에 전달해요. 연락처는 매칭이 확정된 뒤 서로 공개돼요. 지난 신청(12월 14일)에서 동의했어요.</p><p class="field-error" id="consent-error" aria-live="polite"></p></section></div>';
    return { bar: 'action', html: header({ back: true }) + '<form id="request-form" novalidate>' + body + '</form>' +
      '<div class="action-bar"><button type="submit" form="request-form" class="btn btn-lg btn-dark" data-action="submit-request">신청하기</button></div>' };
  };
  function readDraft(form) {
    var d = view.draft; if (!form) return d;
    var note = form.querySelector('[name=note]'); if (note) d.note = note.value;
    var c = form.querySelector('[name=consent]'); if (c) d.consent = c.checked;
    return d;
  }
  function submitRequest(form) {
    var d = readDraft(form), ok = true;
    var err = document.getElementById('days-error'), cerr = document.getElementById('consent-error');
    if (!d.days.length) { ok = false; err.innerHTML = I('warn', 16) + '희망 요일을 하나 이상 골라 주세요'; }
    if (!d.consent) { ok = false; cerr.innerHTML = I('warn', 16) + '개인정보 제공에 동의해야 신청할 수 있어요'; }
    if (!ok) { (d.days.length ? cerr : err).scrollIntoView({ block: 'center' }); return; }
    var id = 'r' + String(Date.now()).slice(-6);
    D.requests.unshift({ id: id, guardian: D.guardian.name, recipient: D.guardian.recipient.name, recipientAge: D.guardian.recipient.age, dong: '상계동', nurseId: d.nurseId, days: Store.joinDays(d.days), time: d.time, status: 'requested', nurseResponse: null, created: Store.fmtDate(Store.TODAY), note: d.note.trim(), address: d.address, mine: true });
    save(); view.draft = null;
    location.hash = '#/request-done/' + id;
  }
  pages.requestDone = function (rid) {
    var r = D.requests.filter(function (x) { return x.id === rid; })[0]; if (!r) return pages.requests();
    var n = nurseById(r.nurseId);
    return { tab: 'requests', html: header() + '<section class="done" data-state="request-done"><div class="done-mark">' + I('check', 28) + '</div>' +
      '<h1 class="page-title">신청했어요</h1><p class="page-sub">센터에서 일정을 확인하고 매칭을 확정하면 알림으로 알려 드려요. 보통 하루 안에 확정돼요.</p>' +
      '<div class="info-box"><ul class="info-list"><li>' + I('person', 16) + '<span class="info-value">' + esc(n.name) + ' 간호사 → ' + esc(r.recipient) + ' 님</span></li><li>' + I('cal', 16) + '<span class="info-value num">' + esc(r.days) + ' · ' + esc(r.time) + '</span></li><li>' + I('pin', 16) + '<span class="info-value">' + esc(r.address || D.guardian.recipient.address) + '</span></li></ul></div>' +
      '<div class="btn-row"><a class="btn btn-lg btn-dark" href="#/requests">신청 내역 보기</a><a class="btn btn-lg btn-weak" href="#/find">간호사 더 찾기</a></div></section>' };
  };

  pages.applicants = function () {
    var f = view.appFilters;
    var list = D.applications.filter(function (a) { return (!f.match || a.match) && (!f.specialty.length || f.specialty.some(function (s) { return a.specialties.indexOf(s) >= 0; })); });
    return { tab: 'applicants', html: header() + '<div class="page-head"><h1 class="page-title">우리 동네 지원 간호사</h1></div>' +
      '<div class="chip-row find-chips" role="group" aria-label="거르기">' +
      '<button type="button" class="chip-btn" aria-pressed="' + f.match + '" data-action="toggle-match"><span class="filter-chip" data-filter="match">' + I('check', 16, 'ic-check') + '<span>조건 일치만</span></span></button>' +
      chip('specialty', f.specialty.length, f.specialty.length ? f.specialty[0] + (f.specialty.length > 1 ? ' 외 ' + (f.specialty.length - 1) : '') : '전문 분야', 'data-open-app="specialty"') + '</div>' +
      '<p class="page-sub" style="padding:8px 16px 0">다른 기관에서 일하며 방문간호를 함께하려는 간호사예요. 조건 일치는 이순자 님 주소·희망 시간과 겹친다는 뜻이에요.</p>' +
      '<div class="list">' + (list.length ? list.map(applicantRow).join('') : '<div class="empty"><p class="empty-title">조건에 맞는 지원서가 없어요</p><button type="button" class="btn btn-sm btn-dark" data-action="clear-app-filters">거르기 초기화</button></div>') + '</div>' };
  };
  function intentBadge(a) {
    if (a.mine && a.status === 'linked') return '<span class="badge badge-green" data-status>' + I('check', 12) + '연결됨</span>';
    if (a.mine) return '<span class="badge badge-yellow" data-status>채용 의사 보냄</span>';
    return '';
  }
  function applicantRow(a) {
    return '<article class="applicant-row" data-id="' + a.id + '"><a class="row-link" href="#/applicant/' + a.id + '" aria-label="' + esc(a.name) + ' 간호사 지원서 보기"></a>' +
      '<div class="row-top"><h3>' + esc(a.name) + ' 간호사</h3>' + intentBadge(a) + '</div>' +
      '<div class="row-body"><ul class="row-info"><li>' + I('building', 16) + '<span>' + esc(a.workplace) + ' 근무</span></li><li>' + I('clock', 16) + '<span class="num">' + esc(a.days) + ' · ' + esc(a.time) + '</span></li></ul>' +
      '<p class="row-meta num">' + a.areas.map(esc).join('·') + ' 가능<span class="dot"><span class="sr-only">, </span></span>경력 ' + a.career + '년<span class="dot"><span class="sr-only">, </span></span>' + a.age + '세</p>' +
      '<div class="tags">' + (a.match ? '<span class="badge badge-green">' + I('check', 12) + '조건 일치</span>' : '') + a.specialties.map(function (s) { return '<span class="tag">' + esc(s) + '</span>'; }).join('') + '</div></div>' +
      '<div class="row-thumb">' + img(a.photo, '', a.name + ' 간호사 사진') + '</div></article>';
  }
  pages.applicant = function (id) {
    var a = appById(id); if (!a) return pages.applicants();
    var r = D.guardian.recipient;
    var cta = a.status === 'linked' && a.mine ? '<button type="button" class="btn btn-lg btn-dark" disabled>연결됐어요</button>'
      : a.mine ? '<button type="button" class="btn btn-lg btn-weak" data-action="cancel-intent" data-id="' + a.id + '">채용 의사 거두기</button>'
      : '<button type="button" class="btn btn-lg btn-dark" data-action="send-intent" data-id="' + a.id + '">채용 의사 보내기</button>';
    return { bar: 'action', html: header({ back: true }) + '<article class="detail"><div class="detail-head"><div><h1 class="page-title detail-title">' + esc(a.name) + ' 간호사</h1><p class="meta">지원 ' + esc(a.submitted) + '<span class="dot"><span class="sr-only">, </span></span>다른 기관 근무 중</p>' + (intentBadge(a) ? '<p style="margin-top:8px">' + intentBadge(a) + '</p>' : '') + '</div>' + img(a.photo, '', a.name + ' 간호사 사진') + '</div>' +
      '<hr class="divider"><ul class="info-list"><li>' + I('spec', 16) + '<span class="info-value">' + a.specialties.map(esc).join(' · ') + '</span></li>' +
      '<li>' + I('building', 16) + '<span class="info-value">' + esc(a.workplace) + ' 근무</span></li>' +
      '<li>' + I('career', 16) + '<span class="info-value num">경력 ' + a.career + '년 · ' + a.age + '세</span></li>' +
      '<li>' + I('clock', 16) + '<span class="info-value num">' + esc(a.days) + ' · ' + esc(a.time) + '</span></li>' +
      '<li>' + I('pin', 16) + '<span class="info-value">' + a.areas.map(esc).join(' · ') + ' 방문 가능</span></li></ul>' +
      '<section class="detail-section"><h2>우리 집 조건과 비교</h2><div class="info-box"><ul class="info-list">' +
      '<li>' + I(a.areas.indexOf('상계동') >= 0 ? 'check' : 'close', 16) + '<span class="info-value" style="font-weight:500">거주지 상계동 ' + (a.areas.indexOf('상계동') >= 0 ? '— 방문 가능 지역에 있어요' : '— 방문 가능 지역 밖이에요') + '</span></li>' +
      '<li>' + I(a.match ? 'check' : 'close', 16) + '<span class="info-value" style="font-weight:500">희망 시간 월·수·금 오후 ' + (a.match ? '— 근무 가능 시간과 겹쳐요' : '— 근무 가능 시간과 겹치지 않아요') + '</span></li></ul></div></section>' +
      '<section class="detail-section"><h2>소개</h2><p class="body-text">' + esc(a.intro) + '</p></section>' +
      '<section class="detail-section"><h2>주요 경력</h2><ul class="career-list">' + a.history.map(function (h) { return '<li><span>' + esc(h.place) + '</span><span class="meta num">' + esc(h.period) + '</span></li>'; }).join('') + '</ul></section>' +
      (a.status === 'linked' && a.mine
        ? '<section class="detail-section"><h2>연락처</h2><div class="info-box"><ul class="info-list"><li>' + I('person', 16) + '<span class="info-value num">' + esc(a.name) + ' 간호사 010-' + (3100 + parseInt(a.id.replace(/\D/g, '').slice(-2), 10) * 47) + '-' + (6200 + parseInt(a.id.replace(/\D/g, '').slice(-2), 10) * 89) + '</span></li></ul><p class="meta" style="margin-top:8px">센터가 연결을 확정해 연락처를 공개했어요. 통화로 첫 방문 일정을 정해 주세요.</p></div></section>'
        : a.status === 'linked'
        ? '<p class="contact-lock">' + I('shield', 16) + '다른 보호자와 연결된 지원서예요. 연락처는 연결된 보호자에게만 공개돼요</p>'
        : '<p class="contact-lock">' + I('shield', 16) + '연락처는 센터가 연결을 확정한 뒤 공개돼요</p>' +
          '<p class="detail-stats">채용 의사를 보내면 센터가 ' + esc(r.name) + ' 님 주소와 시간을 확인해 연결을 확정해요.</p>') + '</article>' +
      '<div class="action-bar">' + cta + '</div>' };
  };

  pages.requests = function () {
    var mine = D.requests.filter(function (r) { return r.guardian === D.guardian.name; });
    var now = mine.filter(function (r) { return r.status === 'requested' || r.status === 'matched'; });
    var past = mine.filter(function (r) { return r.status === 'ended' || r.status === 'cancelled'; });
    function row(r) {
      var n = nurseById(r.nurseId);
      var line3 = r.status === 'matched' ? '첫 방문 ' + r.firstVisit + '<span class="dot"><span class="sr-only">, </span></span>다음 방문 ' + r.nextVisit : r.status === 'ended' ? esc(r.period) : '신청 ' + r.created;
      var note = r.status === 'requested' ? (r.nurseResponse === 'accepted' ? '간호사가 수락했어요. 센터 확정을 기다리는 중이에요.' : r.nurseResponse === 'declined' ? '간호사가 이번 일정은 어렵다고 했어요. 센터가 다른 간호사를 찾고 있어요.' : '간호사와 센터가 일정을 확인하고 있어요.') : '';
      var acts = r.status === 'requested' ? '<div class="row-actions"><button type="button" class="btn btn-sm btn-line" data-action="cancel-request" data-id="' + r.id + '">신청 취소</button></div>'
        : r.status === 'matched' ? '<div class="row-actions"><button type="button" class="btn btn-sm btn-line" data-action="show-contact" data-id="' + r.id + '" aria-expanded="false">간호사 연락처 보기</button></div><p class="row-note num" data-contact="' + r.id + '" hidden>' + esc(n.name) + ' 간호사 010-' + (2000 + parseInt(n.id.slice(1), 10) * 371).toString().slice(0, 4) + '-' + (5000 + parseInt(n.id.slice(1), 10) * 113) + ' · 방문 전날 문자로 시간을 알려 드려요</p>' : '';
      return '<article class="request-row" data-id="' + r.id + '"><a class="row-link" href="#/nurse/' + n.id + '" aria-label="' + esc(n.name) + ' 간호사 보기"></a>' +
        '<div class="row-top"><h3>' + esc(n.name) + ' 간호사</h3>' + statusBadge(r.status) + '</div>' +
        '<div class="row-body" style="grid-column:1/-1"><ul class="row-info"><li>' + I('cal', 16) + '<span class="num">' + esc(r.days) + ' · ' + esc(r.time) + '</span></li><li>' + I('person', 16) + '<span>' + esc(r.recipient) + ' · ' + r.recipientAge + '세</span></li></ul>' +
        '<p class="row-meta num">' + line3 + '</p></div>' + (note ? '<p class="row-note">' + note + '</p>' : '') + acts + '</article>';
    }
    return { tab: 'requests', html: header() + '<div class="page-head"><h1 class="page-title">방문간호 신청 내역</h1><p class="page-sub">' + esc(D.guardian.recipient.name) + ' 님<span class="dot"><span class="sr-only">, </span></span>' + esc(D.guardian.recipient.grade) + '</p></div>' +
      '<div class="list-section"><h2>진행 중 <span class="num">' + now.length + '</span></h2></div><div class="list">' + (now.length ? now.map(row).join('') : '<div class="empty"><p class="empty-title">진행 중인 신청이 없어요</p><a class="btn btn-sm btn-dark" href="#/find">간호사 찾기</a></div>') + '</div>' +
      '<div class="list-section"><h2>지난 신청 <span class="num">' + past.length + '</span></h2></div><div class="list">' + (past.length ? past.map(row).join('') : '<div class="empty"><p class="meta">지난 신청이 없어요</p></div>') + '</div>' };
  };

  function myCommon(name, metaLine, extra, menu) {
    return '<div class="page-head"><h1 class="page-title">마이</h1></div>' +
      '<div class="my-account"><div><p class="name">' + esc(name) + '</p><p class="meta num">' + metaLine + '</p></div></div>' + extra +
      '<ul class="menu-list">' + menu + '<li><button type="button" data-action="logout">로그아웃' + I('right', 20) + '</button></li></ul>' +
      '<p class="app-footnote">시연용 프로토타입 · 샘플 데이터<br>닿음 방문간호</p>';
  }
  pages.my = function () {
    var r = D.guardian.recipient;
    return { tab: 'my', reset: true, html: header() + myCommon(D.guardian.name, '보호자<span class="dot"><span class="sr-only">, </span></span>' + D.guardian.phone,
      '<div class="my-block info-box"><p class="meta">돌봄 대상자</p><p style="margin-top:4px;font-weight:700">' + esc(r.name) + ' · ' + r.age + '세 · ' + esc(r.grade) + '</p><p class="muted" style="margin-top:4px;font-size:14px;line-height:20px">' + esc(r.address) + '<br>' + esc(r.note) + '</p></div>',
      '<li><button type="button" data-action="switch-role">간호사로 전환<span class="val">샘플 간호사 ' + esc(me().name) + '</span>' + I('right', 20) + '</button></li>' +
      '<li><a href="admin.html#/nurses">센터 관리자 페이지' + I('right', 20) + '</a></li>' +
      '<li><a href="#/my/notify">알림 설정<span class="val">' + ['request', 'match', 'applicant', 'night'].filter(function (k) { return D.notify[k]; }).length + '개 켜짐</span>' + I('right', 20) + '</a></li>') };
  };
  pages.notify = function () {
    var items = [['request', '신청 진행 알림', '간호사 수락·센터 확정을 알려 드려요'], ['match', '방문 하루 전 알림', '다음 방문 시간을 전날 저녁에 알려 드려요'], ['applicant', '새 지원서 알림', '조건 일치 지원서가 올라오면 알려 드려요'], ['night', '밤 시간 알림 받기', '21:00 ~ 08:00에도 알림을 받아요']];
    return { tab: D.session.role === 'nurse' ? 'my' : 'my', html: header({ back: true }) + '<div class="page-head"><h1 class="page-title">알림 설정</h1></div><form id="notify-form" style="margin-top:16px">' +
      items.map(function (it) { return '<div class="toggle-row"><div><p class="t">' + it[1] + '</p><p class="meta">' + it[2] + '</p></div><label class="switch"><input type="checkbox" name="' + it[0] + '"' + (D.notify[it[0]] ? ' checked' : '') + ' aria-label="' + it[1] + '"><span></span></label></div>'; }).join('') + '</form>' };
  };

  /* ---------- 로그인 ---------- */
  pages.login = function () {
    var role = view.loginRole || 'guardian';
    var phone = role === 'nurse' ? '010-3357-9142' : D.guardian.phone;
    return { bare: true, reset: true, html: header() + '<div class="form-page"><h1 class="page-title">로그인</h1><p class="page-sub" style="margin-top:8px">휴대폰 본인인증으로 로그인해요.</p>' +
      '<form id="login-form" novalidate style="margin-top:32px">' +
      '<div class="field"><p class="field-label" id="role-label">어떤 분으로 로그인할까요?</p><div class="seg" role="radiogroup" aria-labelledby="role-label"><label><input type="radio" name="role" value="guardian"' + (role === 'guardian' ? ' checked' : '') + '>보호자</label><label><input type="radio" name="role" value="nurse"' + (role === 'nurse' ? ' checked' : '') + '>간호사</label></div>' +
      '<p class="field-hint">' + (role === 'nurse' ? '샘플 간호사 ' + esc(me().name) + ' · ' + esc(me().center) : '샘플 보호자 ' + esc(D.guardian.name) + ' · 돌봄 대상자 ' + esc(D.guardian.recipient.name)) + '</p></div>' +
      '<div class="field"><label class="field-label" for="phone">휴대폰 번호</label><div class="input-row"><input class="input num" id="phone" name="phone" inputmode="tel" value="' + phone + '" autocomplete="tel"><button type="button" class="btn btn-lg btn-weak" data-action="send-code" style="flex:none;font-size:16px">인증번호 받기</button></div></div>' +
      '<div class="field"><label class="field-label" for="code">인증번호 6자리</label><input class="input num" id="code" name="code" inputmode="numeric" maxlength="6" placeholder="인증번호 받기를 눌러 주세요" autocomplete="one-time-code"><p class="field-error" id="code-error" aria-live="polite"></p><p class="ok-line" id="code-ok" aria-live="polite"></p></div>' +
      '<button type="submit" class="btn btn-lg btn-dark btn-block" data-action="login" style="margin-top:32px">로그인</button></form></div>' };
  };

  /* ---------- 화면: 간호사 ---------- */
  pages.nHome = function () {
    var mine = D.requests.filter(function (r) { return r.nurseId === D.session.nurseId && (r.status === 'requested' || r.status === 'matched'); });
    var pending = mine.filter(function (r) { return r.status === 'requested' && !r.nurseResponse; }).length;
    var acceptedCount = mine.filter(function (r) { return r.nurseResponse === 'accepted' || r.status === 'matched'; }).length;
    return { tab: 'home', html: header() + '<div class="page-head"><h1 class="page-title">받은 방문 요청</h1><p class="page-sub num">답을 기다리는 요청 ' + pending + '건</p></div>' +
      '<p class="week-summary num">이번 주 방문 <b>' + (me().monthVisits % 7 + acceptedCount) + '회</b> 예정<br>다음 방문 <b>12월 22일(화) 14:00 ~ 16:00</b> 상계동</p>' +
      '<div class="list">' + (mine.length ? mine.map(function (r) {
        var b = r.status === 'matched' ? '<span class="badge badge-green" data-status>매칭 확정</span>' : r.nurseResponse === 'accepted' ? '<span class="badge badge-green" data-status>' + I('check', 12) + '수락함</span>' : r.nurseResponse === 'declined' ? '<span class="badge badge-gray" data-status>거절함</span>' : '<span class="badge badge-yellow" data-status>새 요청</span>';
        return '<article class="request-row plain"><div class="row-top"><h3>' + esc(r.recipient) + ' 님 · ' + r.recipientAge + '세</h3>' + b + '</div>' +
          '<div class="row-body" style="grid-column:1/-1"><ul class="row-info"><li>' + I('pin', 16) + '<span>' + esc(r.dong) + '</span></li><li>' + I('clock', 16) + '<span class="num">' + esc(r.days) + ' · ' + esc(r.time) + '</span></li></ul>' +
          '<p class="row-meta num">보호자 ' + esc(r.guardian) + '<span class="dot"><span class="sr-only">, </span></span>신청 ' + r.created + '</p></div>' +
          (r.note ? '<p class="row-note">“' + esc(r.note) + '”</p>' : '') +
          (r.status === 'requested' && !r.nurseResponse ? '<div class="row-actions"><button type="button" class="btn btn-sm btn-weak" data-action="decline" data-id="' + r.id + '">거절</button><button type="button" class="btn btn-sm btn-dark" data-action="accept" data-id="' + r.id + '">수락</button></div>' : '') + '</article>';
      }).join('') : '<div class="empty"><p class="empty-title">받은 요청이 없어요</p><p class="meta">보호자가 신청하면 여기에 바로 보여요.</p></div>') + '</div>' };
  };
  pages.nApply = function () {
    var mine = D.myApplications.map(appById).filter(Boolean);
    return { tab: 'apply', html: header() + '<div class="page-head"><h1 class="page-title">내 지원서</h1><p class="page-sub">다른 센터 보호자에게도 경력을 보여 주고 방문 일을 더 받을 수 있어요.</p></div>' +
      '<div style="padding:24px 16px 0"><a class="btn btn-lg btn-dark btn-block" href="#/n/apply/new" data-action="new-application">' + I('plus', 20) + '지원서 작성</a></div>' +
      '<div class="list-section"><h2>제출한 지원서 <span class="num">' + mine.length + '</span></h2></div>' +
      '<div class="list">' + (mine.length ? mine.map(function (a) {
        var st = a.status === 'linked' ? '<span class="badge badge-green" data-status>연결됨</span>' : '<span class="badge badge-yellow" data-status>검토 중</span>';
        return '<article class="my-application"><div class="row-top"><h3>' + esc(a.workplace) + '</h3>' + st + '</div>' +
          '<ul class="row-info" style="margin-top:16px"><li>' + I('clock', 16) + '<span class="num">' + esc(a.days) + ' · ' + esc(a.time) + '</span></li><li>' + I('pin', 16) + '<span>' + a.areas.map(esc).join('·') + ' 가능</span></li></ul>' +
          '<p class="row-meta num">제출 ' + esc(a.submitted) + '<span class="dot"><span class="sr-only">, </span></span>보호자 채용 의사 ' + a.intents + '건</p><div class="tags" style="margin-top:8px">' + a.specialties.map(function (s) { return '<span class="tag">' + esc(s) + '</span>'; }).join('') + '</div></article>';
      }).join('') : '<div class="empty"><p class="empty-title">아직 제출한 지원서가 없어요</p><p class="meta">지원서를 올리면 센터가 검토한 뒤 보호자에게 보여 줘요.</p></div>') + '</div>' };
  };
  var AREAS = ['상계동', '중계동', '하계동', '공릉동', '월계동', '창동', '도봉동'];
  function specPicks(selected, attrName) {
    return '<div class="pick-chips" role="group" aria-label="전문 분야">' + SPEC.map(function (s) { return '<label class="pick"><input type="checkbox" name="specialty" value="' + s + '" data-specialty="' + s + '"' + (selected.indexOf(s) >= 0 ? ' checked' : '') + '><span>' + I('plus', 16, 'ic-plus') + I('check', 16, 'ic-on') + s + '</span></label>'; }).join('') + '</div>';
  }
  function dayPicks(name, selected) {
    return '<div class="pick-chips days" role="group" aria-label="가능 요일">' + DAYS.map(function (x) { return '<label class="pick day-pick"><input type="checkbox" name="' + name + '" value="' + x + '"' + (selected.indexOf(x) >= 0 ? ' checked' : '') + ' aria-label="' + x + '요일"><span>' + x + '</span></label>'; }).join('') + '</div>';
  }
  function hourSelect(name, val, label) {
    var opts = ''; for (var h = 6; h <= 22; h++) { var t = pad(h) + ':00'; opts += '<option' + (t === val ? ' selected' : '') + '>' + t + '</option>'; }
    return '<label class="sr-only" for="' + name + '">' + label + '</label><select class="select num" id="' + name + '" name="' + name + '">' + opts + '</select>';
  }
  function historyRows(list) {
    return '<ul class="history-rows" id="history">' + list.map(function (h, i) { return '<li><div class="grow"><b>' + esc(h.place) + '</b><span class="num">' + esc(h.period) + '</span></div><button type="button" class="btn btn-line btn-hist" data-del-history="' + i + '" aria-label="' + esc(h.place) + ' 경력 삭제">삭제</button></li>'; }).join('') + '</ul>' +
      '<div class="add-line"><label class="sr-only" for="h-place">근무처</label><input class="input" id="h-place" placeholder="근무처 (예: 노원새솔요양병원 병동)"><div class="input-row"><label class="sr-only" for="h-period">기간</label><input class="input num" id="h-period" placeholder="기간 (예: 2018년 4월 ~ 현재)"><button type="button" class="btn btn-line btn-hist btn-hist-add" data-action="add-history">' + I('plus', 18) + '추가</button></div><p class="field-error" id="history-error"></p></div>';
  }
  pages.nApplyNew = function () {
    var n = me();
    if (!view.appDraft) view.appDraft = { history: [{ place: n.history[n.history.length - 1].place, period: n.history[n.history.length - 1].period }] };
    return { bar: 'action', html: header({ back: true }) + '<form id="application-form" class="form-page" novalidate><h1 class="page-title">지원서 작성</h1><p class="page-sub" style="margin-top:8px">다른 센터 보호자에게 보여 줄 근무 조건과 경력을 적어 주세요.</p>' +
      '<section class="form-section"><div class="field"><label class="field-label" for="workplace">현재 근무처</label><input class="input" id="workplace" name="workplace" placeholder="예) 노원새솔요양병원 병동" autocomplete="organization"><p class="field-error" id="workplace-error" aria-live="polite"></p></div></section>' +
      '<section class="form-section"><h2>전문 분야</h2><p class="meta">여러 개 고를 수 있어요</p>' + specPicks([]) + '<p class="field-error" id="spec-error" aria-live="polite"></p></section>' +
      '<section class="form-section"><h2>주요 경력</h2>' + historyRows(view.appDraft.history) + '</section>' +
      '<section class="form-section"><h2>방문 가능 지역</h2><div class="pick-chips">' + AREAS.map(function (x) { return '<label class="pick"><input type="checkbox" name="area" value="' + x + '"' + (n.areas.indexOf(x) >= 0 ? ' checked' : '') + '><span>' + I('plus', 16, 'ic-plus') + I('check', 16, 'ic-on') + x + '</span></label>'; }).join('') + '</div></section>' +
      '<section class="form-section"><h2>가능 요일·시간</h2>' + dayPicks('days', Store.expandDays(n.days)) + '<div class="input-row" style="margin-top:12px;align-items:center">' + hourSelect('t-start', n.time.split(' ~ ')[0], '시작 시간') + '<span aria-hidden="true">~</span>' + hourSelect('t-end', n.time.split(' ~ ')[1], '끝 시간') + '</div></section>' +
      '<section class="form-section"><h2>개인정보 동의</h2><p class="consent-box" style="margin-top:12px">이름·나이·경력·근무처·가능 지역을 지원서 검토와 보호자 연결에만 써요. 연락처는 연결이 확정된 보호자에게만 공개되고, 지원을 거두면 30일 뒤 지워요.</p>' +
      '<label class="check-row" style="margin-top:8px"><input type="checkbox" name="consent" value="y"><span class="check-box">' + I('check', 16) + '</span>개인정보 수집·이용에 동의해요 (필수)</label><p class="field-error" id="consent-error" aria-live="polite"></p></section></form>' +
      '<div class="action-bar"><button type="submit" form="application-form" class="btn btn-lg btn-dark" data-action="submit-application">제출하기</button></div>' };
  };

  /* 간호사 프로필: 한 화면 폼 + 위 미리보기(보호자 목록 행 그대로). 저장 막대에 바뀐 항목 수 */
  function pDraft() {
    if (!view.profileDraft) { view.profileDraft = savedProfile(); }
    return view.profileDraft;
  }
  function savedProfile() { var n = me(); return JSON.parse(JSON.stringify({ name: n.name, age: n.age, career: n.career, specialties: n.specialties, history: n.history, days: Store.expandDays(n.days), start: n.time.split(' ~ ')[0], end: n.time.split(' ~ ')[1], intro: n.intro })); }
  function changedFields(p) {
    var s = savedProfile(), out = [];
    if (p.name !== s.name) out.push('이름'); if (p.age !== s.age) out.push('나이'); if (p.career !== s.career) out.push('경력 연수');
    if (p.specialties.slice().sort().join() !== s.specialties.slice().sort().join()) out.push('전문 분야');
    if (JSON.stringify(p.history) !== JSON.stringify(s.history)) out.push('주요 경력');
    if (p.days.join() !== s.days.join() || p.start !== s.start || p.end !== s.end) out.push('가능 시간');
    if (p.intro !== s.intro) out.push('소개');
    return out;
  }
  function previewNurse(p) {
    var n = me();
    return { id: n.id, name: p.name || '이름', age: p.age || 0, career: p.career || 0, specialties: p.specialties.length ? p.specialties : ['전문 분야 없음'], days: p.days.length ? Store.joinDays(p.days) : '요일 없음', time: p.start + ' ~ ' + p.end, center: n.center, dong: n.dong, dist: n.dist, photo: n.photo };
  }
  function previewHtml(p) {
    var html = nurseRow(previewNurse(p), { static: true }), fresh = view.freshSpecs || [];
    fresh.forEach(function (s) { html = html.replace('<span class="tag">' + esc(s) + '</span>', '<span class="tag tag-new">' + I('check', 12) + esc(s) + '<span class="sr-only"> (새로 추가)</span></span>'); });
    return html;
  }
  function dirtyText(p) { var c = changedFields(p); return c.length ? '바뀐 항목 ' + c.length + '개 · ' + c.slice(0, 2).join(', ') + (c.length > 2 ? ' 외' : '') : '바뀐 항목 없음'; }
  pages.nProfile = function () {
    var p = pDraft();
    return { tab: 'profile', bar: 'action-tabs', html: header() + '<form id="profile-form" novalidate><div class="form-page"><h1 class="page-title">내 간호사 프로필</h1>' +
      '<section class="preview-section"><p class="preview-label">보호자에게 이렇게 보여요</p><div class="preview" id="preview">' + previewHtml(p) + '</div></section>' +
      '<section class="form-section"><div class="field"><label class="field-label" for="p-name">이름</label><input class="input" id="p-name" name="name" value="' + esc(p.name) + '" autocomplete="name"><p class="field-error" id="name-error"></p></div>' +
      '<div class="input-row" style="margin-top:24px"><div style="flex:1"><label class="field-label" for="p-age">나이</label><input class="input num" id="p-age" name="age" inputmode="numeric" value="' + p.age + '"></div><div style="flex:1"><label class="field-label" for="p-career">경력 연수</label><input class="input num" id="p-career" name="career" inputmode="numeric" value="' + p.career + '"></div></div></section>' +
      '<section class="form-section"><h2>전문 분야</h2><p class="meta">보호자가 전문 분야로 간호사를 걸러 찾아요</p>' + specPicks(p.specialties) + '<p class="field-error" id="spec-error"></p></section>' +
      '<section class="form-section"><h2>주요 경력</h2>' + historyRows(p.history) + '</section>' +
      '<section class="form-section"><h2>가능 요일·시간</h2>' + dayPicks('pdays', p.days) + '<div class="input-row" style="margin-top:12px;align-items:center">' + hourSelect('p-start', p.start, '시작 시간') + '<span aria-hidden="true">~</span>' + hourSelect('p-end', p.end, '끝 시간') + '</div></section>' +
      '<section class="form-section"><h2>소개</h2><label class="sr-only" for="p-intro">소개</label><textarea class="textarea" id="p-intro" name="intro" maxlength="300">' + esc(p.intro) + '</textarea></section></div></form>' +
      '<div class="action-bar save-bar"><p class="dirty" id="dirty" aria-live="polite">' + dirtyText(p) + '</p><button type="submit" form="profile-form" class="btn btn-lg btn-dark" data-action="save-profile">저장</button></div>' };
  };
  function readProfile(form) {
    var p = pDraft(); if (!form) return p;
    var g = function (s) { return form.querySelector(s); };
    if (g('[name=name]')) p.name = g('[name=name]').value.trim();
    if (g('[name=age]')) p.age = parseInt(g('[name=age]').value, 10) || 0;
    if (g('[name=career]')) p.career = parseInt(g('[name=career]').value, 10) || 0;
    if (g('[name=specialty]')) p.specialties = [].slice.call(form.querySelectorAll('[name=specialty]:checked')).map(function (i) { return i.value; });
    if (g('[name=pdays]')) p.days = [].slice.call(form.querySelectorAll('[name=pdays]:checked')).map(function (i) { return i.value; });
    if (g('[name=p-start]')) p.start = g('[name=p-start]').value;
    if (g('[name=p-end]')) p.end = g('[name=p-end]').value;
    if (g('[name=intro]')) p.intro = g('[name=intro]').value;
    return p;
  }
  function refreshProfileUi(form) {
    var p = readProfile(form); var pv = document.getElementById('preview'); if (pv) pv.innerHTML = previewHtml(p);
    var dt = document.getElementById('dirty'); if (dt) dt.textContent = dirtyText(p);
    return p;
  }
  function saveProfile(form) {
    var p = readProfile(form), ok = true;
    if (!p.name) { ok = false; document.getElementById('name-error').innerHTML = I('warn', 16) + '이름을 적어 주세요'; }
    if (!p.specialties.length) { ok = false; document.getElementById('spec-error').innerHTML = I('warn', 16) + '전문 분야를 하나 이상 골라 주세요'; }
    if (!ok) { var first = document.querySelector('#profile-form .field-error:not(:empty)'); if (first) first.scrollIntoView({ block: 'center' }); return; }
    var n = me(), changed = changedFields(p), before = n.specialties.slice();
    n.name = p.name; n.age = p.age; n.career = p.career; n.specialties = p.specialties.slice(); n.history = JSON.parse(JSON.stringify(p.history)); n.days = p.days.length ? Store.joinDays(p.days) : n.days; n.time = p.start + ' ~ ' + p.end; n.intro = p.intro; n.seen = '방금 활동';
    save(); view.profileDraft = null;
    view.freshSpecs = p.specialties.filter(function (s) { return before.indexOf(s) < 0; });
    render(); setScroll(0);
    toast(changed.length ? '저장했어요 · ' + changed.join(', ') + ' 변경. 보호자 목록에 바로 보여요' : '프로필을 저장했어요');
  }
  pages.nMy = function () {
    var n = me();
    return { tab: 'my', reset: true, html: header() + myCommon(n.name, '간호사<span class="dot"><span class="sr-only">, </span></span>' + esc(n.center),
      '<div class="my-block info-box"><ul class="info-list"><li>' + I('shield', 16) + '<span class="info-value">간호사 면허 확인 완료</span></li><li>' + I('career', 16) + '<span class="info-value num" style="font-weight:500">경력 ' + n.career + '년 · 이번 달 방문 ' + n.monthVisits + '회</span></li><li>' + I('spec', 16) + '<span class="info-value" style="font-weight:500">' + n.specialties.map(esc).join(' · ') + '</span></li></ul></div>',
      '<li><a href="#/n/profile">내 프로필 고치기' + I('right', 20) + '</a></li>' +
      '<li><button type="button" data-action="switch-role">보호자로 전환<span class="val">샘플 보호자 ' + esc(D.guardian.name) + '</span>' + I('right', 20) + '</button></li>' +
      '<li><a href="admin.html#/nurses">센터 관리자 페이지' + I('right', 20) + '</a></li>' +
      '<li><a href="#/n/notify">알림 설정' + I('right', 20) + '</a></li>') };
  };

  /* ---------- 라우터 ---------- */
  function parse() {
    var h = location.hash.replace(/^#\/?/, '').split('/');
    return h;
  }
  function resolve() {
    var p = parse(), s = D.session;
    if (!s.loggedIn) return pages.login();
    if (p[0] === 'login') { location.replace(s.role === 'nurse' ? '#/n/home' : '#/find'); return null; }
    if (s.role === 'nurse') {
      if (p[0] !== 'n') { location.replace('#/n/home'); return null; }
      if (p[1] === 'apply' && p[2] === 'new') return pages.nApplyNew();
      if (p[1] === 'apply') return pages.nApply();
      if (p[1] === 'profile') return pages.nProfile();
      if (p[1] === 'my') return pages.nMy();
      if (p[1] === 'notify') return pages.notify();
      if (p[1] === 'home' || !p[1]) return pages.nHome();
      location.replace('#/n/home'); return null;
    }
    switch (p[0]) {
      case 'find': return pages.find();
      case 'nurse': return pages.nurse(p[1]);
      case 'request': return pages.request(p[1]);
      case 'request-done': return pages.requestDone(p[1]);
      case 'applicants': return pages.applicants();
      case 'applicant': return pages.applicant(p[1]);
      case 'requests': return pages.requests();
      case 'my': return p[1] === 'notify' ? pages.notify() : pages.my();
      default: location.replace('#/find'); return null;
    }
  }
  var lastHash = null;
  function render() {
    var page = resolve(); if (!page) return;
    var keepScroll = lastHash === location.hash;
    var y = keepScroll ? scrollTop() : 0;
    app.innerHTML = '<main class="app-main" id="main">' + page.html + '</main>' + (page.tab && page.bar !== 'action' ? tabbar(page.tab) : '');
    // 하단 고정 바는 main 밖(화면 아래 붙음)
    var bar = app.querySelector('.action-bar'); if (bar) app.appendChild(bar);
    if (page.bar === 'action-tabs' && bar) { var tb = app.querySelector('.tabbar'); if (tb) app.appendChild(tb); bar.style.bottom = '56px'; }
    overlay.setAttribute('data-bar', bar ? (page.bar === 'action-tabs' ? 'both' : 'action') : page.tab ? 'tabs' : 'none');
    document.body.classList.toggle('reset-visible', !!page.reset);
    document.body.classList.toggle('has-bar', !!bar);
    lastHash = location.hash;
    setScroll(y);
    var h1 = app.querySelector('h1');
    if (!keepScroll && h1 && document.activeElement !== document.body && !app.contains(document.activeElement)) { h1.tabIndex = -1; }
    document.title = (h1 ? h1.textContent + ' · ' : '') + '닿음 방문간호';
  }
  function scrollTop() { return isFrame() ? app.scrollTop : window.scrollY; }
  function setScroll(y) { if (isFrame()) app.scrollTop = y; else window.scrollTo(0, y); }
  function isFrame() { return window.matchMedia('(min-width: 600px)').matches; }

  /* ---------- 이벤트 ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button, a, [data-open]'); if (!t) return;
    if (t.hasAttribute('data-back')) { e.preventDefault(); if (history.length > 1) history.back(); else location.hash = D.session.role === 'nurse' ? '#/n/home' : '#/find'; return; }
    var like = t.getAttribute('data-like');
    if (like) { e.preventDefault(); e.stopPropagation(); var i = D.likes.indexOf(like); if (i >= 0) D.likes.splice(i, 1); else D.likes.push(like); save(); render(); toast(i >= 0 ? '관심 간호사에서 뺐어요' : '관심 간호사에 담았어요'); return; }
    var open = t.getAttribute('data-open'); if (open) { filterSheet(open); return; }
    if (t.getAttribute('data-open-app')) { appSpecSheet(); return; }
    if (t.hasAttribute('data-copy')) { var txt = t.getAttribute('data-copy'); if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(function () {}); toast('주소를 복사했어요'); return; }
    if (t.hasAttribute('data-edit')) { requestEdit(t.getAttribute('data-edit')); return; }
    if (t.hasAttribute('data-del-history')) { delHistory(parseInt(t.getAttribute('data-del-history'), 10)); return; }
    var act = t.getAttribute('data-action'); if (!act) return;
    switch (act) {
      case 'open-search': view.searchOpen = true; if (parse()[0] !== 'find') location.hash = '#/find'; else render(); setTimeout(function () { var q = document.getElementById('q'); if (q) q.focus(); }, 30); break;
      case 'close-search': view.searchOpen = false; view.search = ''; render(); break;
      case 'clear-filters': view.filters = { specialty: [], day: [], time: '', career: '' }; view.search = ''; view.searchOpen = false; render(); break;
      case 'toggle-match': view.appFilters.match = !view.appFilters.match; render(); break;
      case 'clear-app-filters': view.appFilters = { match: false, specialty: [] }; render(); break;
      case 'send-intent': var a = appById(t.getAttribute('data-id')); a.mine = true; a.intents += 1; if (a.status === 'new') a.status = 'intent'; save(); render(); toast('채용 의사를 보냈어요. 센터가 확인하고 연결해 드려요'); break;
      case 'cancel-intent': var a2 = appById(t.getAttribute('data-id')); confirmDialog('채용 의사를 거둘까요?', a2.name + ' 간호사에게 보낸 채용 의사가 취소돼요.', '거두기', function () { a2.mine = false; a2.intents = Math.max(0, a2.intents - 1); if (a2.status === 'intent' && !a2.intents) a2.status = 'new'; save(); render(); toast('채용 의사를 거뒀어요'); }); break;
      case 'cancel-request': var r = D.requests.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0]; var rn = nurseById(r.nurseId); confirmDialog('신청을 취소할까요?', rn.name + ' 간호사에게 보낸 ' + r.days + ' · ' + r.time + ' 신청이 취소돼요. 취소한 신청은 지난 신청에 남아요.', '신청 취소', function () { r.status = 'cancelled'; r.period = '취소 ' + Store.fmtDate(Store.TODAY); save(); render(); toast('신청을 취소했어요'); }); break;
      case 'show-contact': var c = app.querySelector('[data-contact="' + t.getAttribute('data-id') + '"]'); if (c) { c.hidden = !c.hidden; t.setAttribute('aria-expanded', String(!c.hidden)); t.textContent = c.hidden ? '간호사 연락처 보기' : '연락처 접기'; } break;
      case 'switch-role': D.session.role = D.session.role === 'nurse' ? 'guardian' : 'nurse'; save(); view.profileDraft = null; location.hash = D.session.role === 'nurse' ? '#/n/home' : '#/find'; toast(D.session.role === 'nurse' ? '간호사 ' + me().name + '(으)로 전환했어요' : '보호자 ' + D.guardian.name + '(으)로 전환했어요'); break;
      case 'logout': D.session.loggedIn = false; save(); view.loginVerified = false; view.loginRole = D.session.role; location.hash = '#/login'; render(); toast('로그아웃했어요'); break;
      case 'send-code': sendCode(); break;
      case 'accept': var q1 = D.requests.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0]; q1.nurseResponse = 'accepted'; save(); render(); toast(q1.recipient + ' 님 요청을 수락했어요. 센터가 확정하면 일정에 들어가요'); break;
      case 'decline': var q2 = D.requests.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0]; confirmDialog('이 요청을 거절할까요?', q2.recipient + ' 님 보호자에게 알리고, 센터가 다른 간호사를 찾아요.', '거절', function () { q2.nurseResponse = 'declined'; save(); render(); toast('요청을 거절했어요'); }); break;
      case 'add-history': addHistory(); break;
    }
  });
  // 바로 반영되는 입력(미리보기·오류 지우기)
  document.addEventListener('input', function (e) {
    var f = e.target.form;
    if (e.target.id === 'q') { view.search = e.target.value; var list = app.querySelector('.list'); var page = pages.find(); var tmp = document.createElement('div'); tmp.innerHTML = page.html; list.innerHTML = tmp.querySelector('.list').innerHTML; return; }
    if (f && f.id === 'request-form') { readDraft(f); if (view.draft.consent) clearErr('consent-error'); }
    if (f && f.id === 'profile-form') { view.freshSpecs = []; var p = refreshProfileUi(f); if (p.name) clearErr('name-error'); if (p.specialties.length) clearErr('spec-error'); }
    if (f && f.id === 'application-form') { if (e.target.name === 'workplace' && e.target.value.trim()) { clearErr('workplace-error'); e.target.classList.remove('invalid'); } if (e.target.name === 'specialty' && f.querySelector('[name=specialty]:checked')) clearErr('spec-error'); if (e.target.name === 'consent' && e.target.checked) clearErr('consent-error'); }
    if (f && f.id === 'login-form') { if (e.target.name === 'role') { view.loginRole = e.target.value; view.loginVerified = false; render(); } if (e.target.name === 'code') { clearErr('code-error'); } }
    if (f && f.id === 'notify-form') { D.notify[e.target.name] = e.target.checked; save(); toast(e.target.getAttribute('aria-label') + (e.target.checked ? '을 켰어요' : '을 껐어요')); }
  });
  function clearErr(id) { var el = document.getElementById(id); if (el) el.innerHTML = ''; }
  document.addEventListener('submit', function (e) {
    var f = e.target; e.preventDefault();
    if (f.id === 'request-form') submitRequest(f);
    if (f.id === 'profile-form') saveProfile(f);
    if (f.id === 'application-form') submitApplication(f);
    if (f.id === 'login-form') doLogin(f);
    if (f.id === 'search-form') { /* 입력 중 바로 거름 */ }
  });

  function requestEdit(kind) {
    var d = readDraft(document.getElementById('request-form')), n = nurseById(d.nurseId), r = D.guardian.recipient, html, title;
    var row = function (type, name, value, label, checked, dis) { return '<label class="check-row" data-value="' + esc(value) + '"><input type="' + type + '" name="' + name + '" value="' + esc(value) + '"' + (checked ? ' checked' : '') + (dis ? ' disabled' : '') + '><span class="check-box">' + I('check', 16) + '</span><span class="num"' + (dis ? ' style="color:#868B94"' : '') + '>' + label + '</span>' + (dis ? '<span class="sub">방문 안 함</span>' : '') + '</label>'; };
    if (kind === 'recipient') { title = '대상자'; html = row('checkbox', 'srec', r.name, '<b>' + esc(r.name) + '</b> · ' + r.age + '세 · ' + esc(r.grade), true); }
    if (kind === 'days') { title = '희망 요일'; var avail = Store.expandDays(n.days); html = '<p class="meta">' + esc(n.name) + ' 간호사 방문 가능: ' + esc(n.days) + '</p>' + DAYS.map(function (x) { return row('checkbox', 'sdays', x, x + '요일', d.days.indexOf(x) >= 0, avail.indexOf(x) < 0); }).join(''); }
    if (kind === 'time') { title = '희망 시간'; html = slotsOf(n).map(function (t) { return row('radio', 'stime', t, t, d.time === t); }).join(''); }
    if (kind === 'address') { title = '방문 주소'; html = '<label class="sr-only" for="s-addr">방문 주소</label><input class="input" id="s-addr" value="' + esc(d.address) + '"><p class="field-hint">초기화하면 대상자 주소로 돌아가요.</p>'; }
    openLayer('sheet', '<h2>' + title + '</h2><form class="sheet-body" id="edit-form">' + html + '</form><div class="sheet-foot"><button type="button" class="btn btn-lg btn-weak" data-x="clear">초기화</button><button type="button" class="btn btn-lg btn-dark" data-x="ok">적용하기</button></div>', function (box) {
      box.querySelector('[data-x=clear]').onclick = function () {
        if (kind === 'address') box.querySelector('#s-addr').value = r.address;
        else box.querySelectorAll('input:not([disabled])').forEach(function (i, k) { i.checked = kind === 'recipient' || (kind === 'time' && k === 0); });
      };
      box.querySelector('[data-x=ok]').onclick = function () {
        var labels = { recipient: '대상자를', days: '희망 요일을', time: '희망 시간을', address: '방문 주소를' };
        if (kind === 'address') d.address = box.querySelector('#s-addr').value.trim() || r.address;
        if (kind === 'days') d.days = [].slice.call(box.querySelectorAll('[name=sdays]:checked')).map(function (i) { return i.value; });
        if (kind === 'time') { var c = box.querySelector('[name=stime]:checked'); if (c) d.time = c.value; }
        d.changed = kind; closeLayer(); render();
        if (kind === 'days' && d.days.length) clearErr('days-error');
        toast(labels[kind] + ' 바꿨어요');
      };
    });
  }
  function appSpecSheet() {
    var f = view.appFilters;
    openLayer('sheet', '<h2>전문 분야</h2><form class="sheet-body">' + SPEC.map(function (s) { return '<label class="check-row" data-value="' + s + '"><input type="checkbox" value="' + s + '"' + (f.specialty.indexOf(s) >= 0 ? ' checked' : '') + '><span class="check-box">' + I('check', 16) + '</span>' + s + '</label>'; }).join('') + '</form><div class="sheet-foot"><button type="button" class="btn btn-lg btn-weak" data-x="clear">초기화</button><button type="button" class="btn btn-lg btn-dark" data-action="apply-app">적용하기</button></div>', function (box) {
      box.querySelector('[data-x=clear]').onclick = function () { box.querySelectorAll('input').forEach(function (i) { i.checked = false; }); };
      box.querySelector('[data-action=apply-app]').onclick = function (e) { e.stopPropagation(); f.specialty = [].slice.call(box.querySelectorAll('input:checked')).map(function (i) { return i.value; }); closeLayer(); render(); };
    });
  }
  function historyList() { return parse()[1] === 'apply' ? view.appDraft.history : pDraft().history; }
  function addHistory() {
    var pl = document.getElementById('h-place'), pe = document.getElementById('h-period'), err = document.getElementById('history-error');
    if (!pl.value.trim()) { err.innerHTML = I('warn', 16) + '근무처를 적어 주세요'; pl.classList.add('invalid'); pl.focus(); return; }
    var form = document.getElementById('profile-form'); if (form) readProfile(form);
    historyList().push({ place: pl.value.trim(), period: pe.value.trim() || '기간 미입력' });
    rerenderHistory();
    toast('경력을 추가했어요');
  }
  function delHistory(i) {
    var list = historyList(), h = list[i];
    confirmDialog('이 경력을 지울까요?', h.place + ' (' + h.period + ')', '지우기', function () { list.splice(i, 1); rerenderHistory(); toast('경력을 지웠어요'); });
  }
  function rerenderHistory() {
    var box = document.getElementById('history'); if (!box) return;
    var tmp = document.createElement('div'); tmp.innerHTML = historyRows(historyList());
    box.nextElementSibling.remove(); box.replaceWith.apply(box, [].slice.call(tmp.childNodes));
    var form = document.getElementById('profile-form'); if (form) refreshProfileUi(form);
  }
  function submitApplication(f) {
    var g = function (s) { return f.querySelector(s); }, ok = true;
    var wp = g('[name=workplace]').value.trim();
    var specs = [].slice.call(f.querySelectorAll('[name=specialty]:checked')).map(function (i) { return i.value; });
    var areas = [].slice.call(f.querySelectorAll('[name=area]:checked')).map(function (i) { return i.value; });
    var days = [].slice.call(f.querySelectorAll('[name=days]:checked')).map(function (i) { return i.value; });
    if (!wp) { ok = false; document.getElementById('workplace-error').innerHTML = I('warn', 16) + '현재 근무처를 적어 주세요'; g('[name=workplace]').classList.add('invalid'); }
    if (!specs.length) { ok = false; document.getElementById('spec-error').innerHTML = I('warn', 16) + '전문 분야를 하나 이상 골라 주세요'; }
    if (!g('[name=consent]').checked) { ok = false; document.getElementById('consent-error').innerHTML = I('warn', 16) + '동의해야 지원서를 제출할 수 있어요'; }
    if (!ok) { var first = f.querySelector('.field-error:not(:empty)'); if (first) first.scrollIntoView({ block: 'center' }); return; }
    var n = me(), id = 'a' + String(Date.now()).slice(-6);
    var time = g('[name=t-start]').value + ' ~ ' + g('[name=t-end]').value;
    var match = areas.indexOf('상계동') >= 0 && ['월', '수', '금'].some(function (d) { return days.indexOf(d) >= 0; }) && timeEnd(time) >= 15;
    D.applications.unshift({ id: id, name: n.name, age: n.age, career: n.career, workplace: wp, specialties: specs, areas: areas.length ? areas : ['상계동'], days: days.length ? Store.joinDays(days) : '협의', time: time, match: match, intents: 0, mine: false, status: 'new', photo: n.photo, submitted: Store.fmtDate(Store.TODAY), history: view.appDraft.history.slice(), intro: '' });
    D.myApplications.unshift(id); save(); view.appDraft = null;
    location.hash = '#/n/apply';
    setTimeout(function () { toast('지원서를 제출했어요. 센터가 검토한 뒤 알려 드려요'); }, 0);
  }
  function sendCode() {
    var ph = document.getElementById('phone'), code = document.getElementById('code'), ok = document.getElementById('code-ok'), er = document.getElementById('code-error');
    if (!/^01\d-?\d{3,4}-?\d{4}$/.test(ph.value.trim())) { er.innerHTML = I('warn', 16) + '휴대폰 번호를 다시 확인해 주세요'; ph.classList.add('invalid'); return; }
    ph.classList.remove('invalid'); code.value = '382915'; er.innerHTML = ''; view.loginVerified = true;
    ok.innerHTML = I('check', 16) + '인증 완료 · 문자로 받은 번호를 넣었어요';
  }
  function doLogin(f) {
    var code = f.querySelector('#code').value.trim(), er = document.getElementById('code-error');
    if (code === '000000' || (code && code !== '382915')) { er.innerHTML = I('warn', 16) + '인증번호가 맞지 않아요. 인증번호를 다시 받아 주세요'; document.getElementById('code-ok').innerHTML = ''; view.loginVerified = false; return; }
    if (!view.loginVerified || !code) { er.innerHTML = I('warn', 16) + '인증번호 받기를 먼저 눌러 주세요'; return; }
    var role = (f.querySelector('[name=role]:checked') || {}).value || 'guardian';
    D.session.loggedIn = true; D.session.role = role; save();
    location.hash = role === 'nurse' ? '#/n/home' : '#/find';
    toast((role === 'nurse' ? me().name : D.guardian.name) + ' 님, 로그인했어요');
  }

  window.addEventListener('hashchange', function () { closeLayerNow(); if (parse()[0] !== 'find') { view.searchOpen = false; } render(); });
  window.addEventListener('storage', function (e) { if (e.key === Store.KEY) { D = Store.load(); render(); } });
  window.DaheumApp = { reload: function () { D = Store.load(); render(); } };
  render();
})();
