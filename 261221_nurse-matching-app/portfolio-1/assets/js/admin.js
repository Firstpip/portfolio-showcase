/* 닿음 센터 관리 — 관리자 웹. #/nurses #/applications #/requests #/subscriptions
 */
(function () {
  'use strict';
  var D = Store.load();
  var esc = Store.esc, I = Icon, SPEC = Store.SPECIALTIES, PLANS = Store.PLANS;
  var main = document.getElementById('main'), overlay = document.getElementById('overlay');
  var view = { q: '', f: { nurses: {}, applications: {}, requests: {}, subscriptions: {} } };
  function save() { Store.save(D); }
  function nurseById(id) { return D.nurses.filter(function (n) { return n.id === id; })[0]; }
  function img(file, alt) { return file ? '<img class="thumb" src="assets/img/' + file + '.webp" alt="' + esc(alt) + '" width="120" height="120" loading="lazy">' : '<span class="thumb thumb-empty" role="img" aria-label="사진 없음">' + I('photoEmpty', 120) + '</span>'; }

  /* 알림·대화상자 */
  var tt;
  function toast(msg) {
    var t = overlay.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); overlay.appendChild(t); }
    t.innerHTML = I('check', 20) + '<span>' + esc(msg) + '</span>';
    requestAnimationFrame(function () { t.classList.add('show'); });
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('show'); }, 3000);
  }
  var lastFocus;
  function closeLayer() {
    var ls = overlay.querySelectorAll('.scrim, .dialog'); ls.forEach(function (el) { el.classList.remove('open'); });
    setTimeout(function () { ls.forEach(function (el) { el.remove(); }); }, 220);
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }
  function openDialog(html, onMount, wide) {
    overlay.querySelectorAll('.scrim, .dialog').forEach(function (el) { el.remove(); });
    lastFocus = document.activeElement;
    var s = document.createElement('div'); s.className = 'scrim'; s.style.position = 'fixed'; s.onclick = closeLayer;
    var b = document.createElement('div'); b.className = 'dialog' + (wide ? ' wide' : ''); b.style.position = 'fixed'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.innerHTML = html;
    var h = b.querySelector('h2'); if (h) { h.id = 'dlg-title'; h.tabIndex = -1; b.setAttribute('aria-labelledby', 'dlg-title'); }
    b.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLayer(); });
    overlay.appendChild(s); overlay.appendChild(b);
    if (onMount) onMount(b);
    requestAnimationFrame(function () { s.classList.add('open'); b.classList.add('open'); var f = b.querySelector('input:not([type=checkbox]):not([type=radio])'); (f || h).focus(); });
  }
  function confirmDialog(title, text, ok, onOk) {
    openDialog('<h2>' + esc(title) + '</h2><p class="dialog-text">' + esc(text) + '</p><div class="dialog-foot"><button type="button" class="btn btn-lg btn-weak" data-x="no">닫기</button><button type="button" class="btn btn-lg btn-dark" data-x="ok">' + esc(ok) + '</button></div>', function (b) {
      b.querySelector('[data-x=no]').onclick = closeLayer;
      b.querySelector('[data-x=ok]').onclick = function () { closeLayer(); onOk(); };
    });
  }

  /* 공통 조각 */
  function checkRow(group, value, label, count, checked) {
    return '<label class="check-row"><input type="checkbox" data-group="' + group + '" value="' + esc(value) + '"' + (checked ? ' checked' : '') + '><span class="check-box">' + I('check', 14) + '</span>' + esc(label) + (count !== undefined ? '<span class="sub num">' + count + '</span>' : '') + '</label>';
  }
  function aside(page, groups) {
    var f = view.f[page];
    return '<aside class="admin-aside" aria-label="거르기"><div class="aside-head"><h2>필터</h2><button type="button" class="text-btn" data-action="clear-filter">' + I('refresh', 16) + '초기화</button></div>' +
      groups.map(function (g) { return '<div class="aside-group"><p>' + g.title + '</p><div class="opts">' + g.opts.map(function (o) { return checkRow(g.key, o[0], o[1], o[2], (f[g.key] || []).indexOf(o[0]) >= 0); }).join('') + '</div></div>'; }).join('') + '</aside>';
  }
  function pass(page, key, val) { var s = view.f[page][key]; if (!s || !s.length) return true; return [].concat(val).some(function (v) { return s.indexOf(v) >= 0; }); }
  function titleRow(title, sub, actions) {
    return '<div class="title-row"><h1 class="page-title">' + title + '</h1>' + (sub ? '<p class="page-sub num">' + sub + '</p>' : '') + (actions ? '<div class="title-actions">' + actions + '</div>' : '') + '</div>';
  }
  function matchQ(text) { return !view.q || text.indexOf(view.q) >= 0; }
  function count(list, fn) { return list.filter(fn).length; }

  /* 간호사 관리 */
  var pages = {};
  pages.nurses = function () {
    var all = D.nurses;
    var list = all.filter(function (n) {
      return pass('nurses', 'spec', n.specialties) && pass('nurses', 'state', n.active ? 'on' : 'off') && pass('nurses', 'org', n.center === Store.OUR ? 'our' : 'partner') && matchQ(n.name + n.center + n.specialties.join(''));
    });
    return titleRow('간호사 관리', '', '<button type="button" class="btn btn-dark" data-action="add-nurse">' + I('plus', 18) + '간호사 추가</button>') +
      '<div class="admin-body">' + aside('nurses', [
        { title: '전문 분야', key: 'spec', opts: SPEC.map(function (s) { return [s, s, count(all, function (n) { return n.specialties.indexOf(s) >= 0; })]; }) },
        { title: '활동 상태', key: 'state', opts: [['on', '활동 중', count(all, function (n) { return n.active; })], ['off', '활동 중지', count(all, function (n) { return !n.active; })]] },
        { title: '소속', key: 'org', opts: [['our', Store.OUR, count(all, function (n) { return n.center === Store.OUR; })], ['partner', '협력 센터', count(all, function (n) { return n.center !== Store.OUR; })]] }
      ]) + '<section class="admin-list" aria-label="간호사 목록">' + (list.length ? list.map(function (n) {
        return '<article class="admin-row' + (n.active ? '' : ' dim') + '" data-id="' + n.id + '"><div class="row-top"><h3>' + esc(n.name) + '</h3>' +
          (n.active ? '<span class="badge badge-green">' + I('check', 12) + '활동 중</span>' : '<span class="badge badge-gray">활동 중지</span>') + '<span class="spacer"></span>' +
          '<span class="row-btns">' + (n.active ? '<button type="button" class="btn btn-line" data-action="pause-nurse" data-id="' + n.id + '">활동 중지</button>' : '<button type="button" class="btn btn-dark" data-action="resume-nurse" data-id="' + n.id + '">활동 재개</button>') + '</span></div>' +
          '<div class="row-body"><ul class="row-info"><li>' + I('career', 16) + '<span class="num">경력 ' + n.career + '년 · ' + n.age + '세</span></li><li>' + I('clock', 16) + '<span class="num">' + esc(n.days) + ' · ' + esc(n.time) + '</span></li></ul>' +
          '<p class="row-meta num">' + esc(n.center) + '<span class="dot"><span class="sr-only">, </span></span>' + esc(n.dong) + '<span class="dot"><span class="sr-only">, </span></span>이번 달 방문 ' + n.monthVisits + '회<span class="dot"><span class="sr-only">, </span></span>후기 ' + n.reviews + '</p>' +
          '<div class="tags">' + n.specialties.map(function (s) { return '<span class="tag">' + esc(s) + '</span>'; }).join('') + '</div></div>' +
          '<div class="row-thumb">' + img(n.photo, n.name + ' 간호사 사진') + '</div></article>';
      }).join('') : empty('조건에 맞는 간호사가 없어요')) + '</section></div>';
  };
  function empty(t) { return '<div class="empty"><p class="empty-title">' + t + '</p><button type="button" class="btn btn-sm btn-dark" data-action="clear-filter">필터 초기화</button></div>'; }

  /* 지원서 검토 */
  var APP_ST = { new: ['새 지원', 'badge-yellow'], reviewed: ['검토 완료', 'badge-gray'], intent: ['채용 의사 받음', 'badge-yellow'], linked: ['연결 확정', 'badge-green'] };
  pages.applications = function () {
    var all = D.applications;
    var list = all.filter(function (a) { return pass('applications', 'st', a.status === 'reviewed' ? 'new' : a.status) && pass('applications', 'match', a.match ? 'y' : 'n') && matchQ(a.name + a.workplace + a.specialties.join('')); });
    return titleRow('지원서 검토', '') +
      '<div class="admin-body">' + aside('applications', [
        { title: '검토 상태', key: 'st', opts: [['new', '새 지원', count(all, function (a) { return a.status === 'new' || a.status === 'reviewed'; })], ['intent', '채용 의사 받음', count(all, function (a) { return a.status === 'intent'; })], ['linked', '연결 확정', count(all, function (a) { return a.status === 'linked'; })]] },
        { title: '거주지·시간', key: 'match', opts: [['y', '조건 일치', count(all, function (a) { return a.match; })], ['n', '조건 다름', count(all, function (a) { return !a.match; })]] }
      ]) + '<section class="admin-list" aria-label="지원서 목록">' + (list.length ? list.map(function (a) {
        var st = APP_ST[a.status];
        var btn = a.status === 'intent' ? '<button type="button" class="btn btn-dark" data-action="link" data-id="' + a.id + '">연결 확정</button>'
          : a.status === 'new' ? '<button type="button" class="btn btn-line" data-action="review" data-id="' + a.id + '">검토 완료</button>' : '';
        return '<article class="admin-row" data-id="' + a.id + '"><div class="row-top"><h3>' + esc(a.name) + '</h3><span class="badge ' + st[1] + '" data-status>' + (a.status === 'linked' ? I('check', 12) : '') + st[0] + (a.status === 'intent' ? ' ' + a.intents + '건' : '') + '</span><span class="spacer"></span><span class="row-btns">' + btn + '</span></div>' +
          '<div class="row-body"><ul class="row-info"><li>' + I('building', 16) + '<span>' + esc(a.workplace) + ' 근무</span></li><li>' + I('clock', 16) + '<span class="num">' + esc(a.days) + ' · ' + esc(a.time) + '</span></li></ul>' +
          '<p class="row-meta num">' + a.areas.map(esc).join('·') + ' 가능<span class="dot"><span class="sr-only">, </span></span>경력 ' + a.career + '년 · ' + a.age + '세<span class="dot"><span class="sr-only">, </span></span>지원 ' + esc(a.submitted) + (a.mine ? '<span class="dot"><span class="sr-only">, </span></span>채용 의사: 보호자 ' + esc(D.guardian.name) + '(대상자 ' + esc(D.guardian.recipient.name) + ', 상계동)' : '') + '</p>' +
          '<div class="tags">' + (a.match ? '<span class="badge badge-green">' + I('check', 12) + '조건 일치</span>' : '<span class="badge badge-gray">조건 다름</span>') + a.specialties.map(function (s) { return '<span class="tag">' + esc(s) + '</span>'; }).join('') + '</div></div>' +
          '<div class="row-thumb">' + img(a.photo, a.name + ' 간호사 사진') + '</div></article>';
      }).join('') : empty('조건에 맞는 지원서가 없어요')) + '</section></div>';
  };

  /* 방문 신청 */
  var REQ_ST = { requested: ['신청됨', 'badge-yellow'], matched: ['매칭 확정', 'badge-green'], ended: ['종료', 'badge-gray'], cancelled: ['취소됨', 'badge-gray'] };
  pages.requests = function () {
    var all = D.requests;
    var list = all.filter(function (r) { var n = nurseById(r.nurseId); return pass('requests', 'st', r.status === 'cancelled' ? 'ended' : r.status) && matchQ(r.recipient + r.guardian + n.name); });
    return titleRow('방문 신청', '') +
      '<div class="admin-body">' + aside('requests', [
        { title: '상태', key: 'st', opts: [['requested', '신청됨', count(all, function (r) { return r.status === 'requested'; })], ['matched', '매칭 확정', count(all, function (r) { return r.status === 'matched'; })], ['ended', '종료·취소', count(all, function (r) { return r.status === 'ended' || r.status === 'cancelled'; })]] }
      ]) + '<section class="admin-list" aria-label="방문 신청 목록">' + (list.length ? list.map(function (r) {
        var n = nurseById(r.nurseId), st = REQ_ST[r.status];
        var resp = r.nurseResponse === 'accepted' ? '간호사 수락' : r.nurseResponse === 'declined' ? '간호사 거절' : '간호사 응답 전';
        var line3 = r.status === 'matched' ? '첫 방문 ' + r.firstVisit + '<span class="dot"><span class="sr-only">, </span></span>다음 방문 ' + r.nextVisit : r.status === 'ended' || r.status === 'cancelled' ? esc(r.period || '') : '신청 ' + r.created + '<span class="dot"><span class="sr-only">, </span></span>' + resp;
        return '<article class="admin-row" data-id="' + r.id + '"><div class="row-top"><h3>' + esc(r.recipient) + ' 님 · ' + r.recipientAge + '세</h3><span class="badge ' + st[1] + '" data-status>' + st[0] + '</span><span class="spacer"></span><span class="row-btns">' +
          (r.status === 'requested' ? '<button type="button" class="btn btn-dark" data-action="match" data-id="' + r.id + '"' + (r.nurseResponse === 'declined' ? ' disabled' : '') + '>매칭 확정</button>' : '') + '</span></div>' +
          '<div class="row-body"><ul class="row-info"><li>' + I('person', 16) + '<span>보호자 ' + esc(r.guardian) + '<span class="dot"><span class="sr-only">, </span></span>' + esc(r.dong) + '</span></li><li>' + I('clock', 16) + '<span class="num">' + esc(r.days) + ' · ' + esc(r.time) + '</span></li></ul>' +
          '<p class="row-meta num">간호사 ' + esc(n.name) + ' (' + n.specialties.map(esc).join('·') + ')<span class="dot"><span class="sr-only">, </span></span>' + line3 + '</p></div>' +
          (r.note ? '<p class="row-note">요청 사항: ' + esc(r.note) + '</p>' : '') + '</article>';
      }).join('') : empty('조건에 맞는 신청이 없어요')) + '</section></div>';
  };

  /* 센터 구독: 결제 상태별 묶음(실패 → 예정 → 완료) + 왼쪽 열 요약·결제 상태 거르기 */
  var PAY = { paid: ['결제 완료', 'badge-green'], due: ['결제 예정', 'badge-yellow'], failed: ['결제 실패', 'badge-red'] };
  function monthly() { return D.centers.reduce(function (s, c) { return s + PLANS[c.plan].price; }, 0); }
  function payBadge(c) { var p = PAY[c.pay]; return '<span class="badge ' + p[1] + '" data-pay>' + (c.pay === 'paid' ? I('check', 12) : c.pay === 'failed' ? I('warn', 12) : '') + p[0] + '</span>'; }
  function centerRow(c) {
    var p = PLANS[c.plan];
    return '<article class="admin-row center-row" data-id="' + c.id + '"><div class="row-top"><h3>' + esc(c.name) + '</h3>' + payBadge(c) + '</div>' +
      '<div class="row-body"><ul class="row-info"><li>' + I('person', 16) + '<span class="num">센터장 ' + esc(c.owner) + ' · ' + esc(c.phone) + '</span></li><li>' + I('cal', 16) + '<span class="num">' + p.name + ' 요금제 · ' + p.limit + '</span></li></ul>' +
      '<p class="row-meta num">간호사 ' + c.nurses + '명<span class="dot"><span class="sr-only">, </span></span>다음 결제 ' + esc(c.next) + '<span class="dot"><span class="sr-only">, </span></span>구독 시작 ' + esc(c.since) + '</p>' +
      (c.pay === 'failed' ? '<p class="row-note fail-note">' + I('warn', 16) + '<span>' + esc(c.next) + ' 결제가 카드 한도 초과로 되지 않았어요. 센터장에게 문자로 알렸어요.</span></p>' : '') +
      '<div class="row-actions">' + (c.pay === 'failed' ? '<button type="button" class="btn btn-dark" data-action="retry-pay" data-id="' + c.id + '">결제 다시 시도</button>' : '') +
      '<button type="button" class="btn btn-line" data-action="change-plan" data-id="' + c.id + '">요금제 변경</button></div></div>' +
      '<div class="row-amt"><span class="k">월 구독료</span><span class="v num">' + Store.won(p.price) + '</span></div></article>';
  }
  pages.subscriptions = function () {
    var all = D.centers, total = monthly();
    var nFail = count(all, function (c) { return c.pay === 'failed'; });
    var groups = [['failed', '결제 실패', '센터장에게 알리고 다시 결제해 주세요'], ['due', '결제 예정', '다음 결제일이 7일 안에 있어요'], ['paid', '결제 완료', '']];
    var fpay = view.f.subscriptions.pay || [];
    return titleRow('센터 구독', '', '<button type="button" class="btn btn-dark" data-action="add-center">' + I('plus', 18) + '센터 추가</button>') +
      '<p class="sum-compact num">이번 달 합계 <b>' + Store.won(total) + '</b><span class="dot"><span class="sr-only">, </span></span>결제 실패 <b>' + nFail + '곳</b></p>' +
      '<div class="admin-body"><aside class="admin-aside sub-aside" aria-label="구독 요약과 거르기"><div class="aside-head"><h2>요약</h2>' + (fpay.length ? '<button type="button" class="text-btn" data-action="clear-filter">' + I('refresh', 16) + '초기화</button>' : '') + '</div>' +
      '<div class="aside-total"><p class="k">이번 달 구독료 합계</p><p class="v num" data-total="monthly">' + Store.won(total) + '</p></div>' +
      '<dl class="aside-dl num"><div><dt>구독 센터</dt><dd>' + all.length + '곳</dd></div><div><dt>기본 · 월 99,000원</dt><dd>' + count(all, function (c) { return c.plan === 'basic'; }) + '곳</dd></div><div><dt>확장 · 월 199,000원</dt><dd>' + count(all, function (c) { return c.plan === 'plus'; }) + '곳</dd></div><div><dt>구독 센터 간호사</dt><dd>' + all.reduce(function (s, c) { return s + c.nurses; }, 0) + '명</dd></div></dl>' +
      '<div class="aside-group"><p>결제 상태</p><div class="opts">' + groups.map(function (g) { return checkRow('pay', g[0], g[1], count(all, function (c) { return c.pay === g[0]; }), fpay.indexOf(g[0]) >= 0); }).join('') + '</div></div></aside>' +
      '<section class="admin-list" aria-label="센터 목록">' + groups.map(function (g) {
        if (fpay.length && fpay.indexOf(g[0]) < 0) return '';
        var rows = all.filter(function (c) { return c.pay === g[0] && matchQ(c.name + c.owner); });
        if (!rows.length) return '';
        return '<div class="group-head"><h2>' + g[1] + ' <span class="num">' + rows.length + '곳</span></h2>' + (g[2] ? '<p class="meta">' + g[2] + '</p>' : '') + '</div>' + rows.map(centerRow).join('');
      }).join('') + '</section></div>';
  };

  /* 동작 */
  function addCenter() {
    openDialog('<h2>센터 추가</h2><p class="dialog-text">구독할 방문간호센터를 등록하면 첫 결제는 오늘부터 31일 뒤에 이뤄져요.</p><form id="center-form" novalidate>' +
      '<div class="field"><label class="field-label" for="c-name">센터 이름</label><input class="input" id="c-name" name="name" autocomplete="organization"><p class="field-error" id="c-name-err"></p></div>' +
      '<div class="field"><div class="input-row"><div><label class="field-label" for="c-owner">센터장</label><input class="input" id="c-owner" name="owner" autocomplete="name"><p class="field-error" id="c-owner-err"></p></div><div><label class="field-label" for="c-phone">연락처</label><input class="input num" id="c-phone" name="phone" inputmode="tel" placeholder="02-000-0000"></div></div></div>' +
      '<div class="field"><p class="field-label">요금제</p>' + Object.keys(PLANS).map(function (k, i) { var p = PLANS[k]; return '<label class="check-row"><input type="radio" name="plan" value="' + k + '"' + (i === 0 ? ' checked' : '') + '><span class="check-box">' + I('check', 16) + '</span>' + p.name + ' · 월 ' + Store.won(p.price) + '<span class="sub">' + p.limit + '</span></label>'; }).join('') + '</div>' +
      '<div class="dialog-foot"><button type="button" class="btn btn-lg btn-weak" data-x="no">닫기</button><button type="submit" class="btn btn-lg btn-dark" data-action="save-center">추가하기</button></div></form>', function (b) {
      b.querySelector('[data-x=no]').onclick = closeLayer;
      b.querySelector('form').addEventListener('input', function (e) { var er = document.getElementById(e.target.id + '-err'); if (er && e.target.value.trim()) { er.innerHTML = ''; e.target.classList.remove('invalid'); } });
      b.querySelector('form').onsubmit = function (e) {
        e.preventDefault(); var f = e.target, ok = true;
        ['c-name', 'c-owner'].forEach(function (id) { var el = f.querySelector('#' + id); if (!el.value.trim()) { ok = false; el.classList.add('invalid'); document.getElementById(id + '-err').innerHTML = I('warn', 16) + (id === 'c-name' ? '센터 이름을 적어 주세요' : '센터장 이름을 적어 주세요'); } });
        if (!ok) return;
        var c = { id: 'c' + Date.now().toString().slice(-6), name: f.name.value.trim(), owner: f.owner.value.trim(), phone: f.phone.value.trim() || '번호 미입력', plan: f.querySelector('[name=plan]:checked').value, nurses: 0, next: '1월 21일(목)', pay: 'due', since: '2026년 12월' };
        D.centers.unshift(c); save(); closeLayer(); render();
        toast('센터를 추가했어요 · ' + c.name + '. 이번 달 구독료 합계 ' + Store.won(monthly()));
      };
    }, true);
  }
  function addNurse() {
    openDialog('<h2>간호사 추가</h2><form id="nurse-form" novalidate>' +
      '<div class="field"><div class="input-row"><div><label class="field-label" for="n-name">이름</label><input class="input" id="n-name" name="name"><p class="field-error" id="n-name-err"></p></div><div><label class="field-label" for="n-age">나이</label><input class="input num" id="n-age" name="age" inputmode="numeric"></div><div><label class="field-label" for="n-career">경력(년)</label><input class="input num" id="n-career" name="career" inputmode="numeric"></div></div></div>' +
      '<div class="field"><p class="field-label">전문 분야</p><div class="pick-chips">' + SPEC.map(function (s) { return '<label class="pick"><input type="checkbox" name="spec" value="' + s + '"><span>' + I('plus', 16, 'ic-plus') + I('check', 16, 'ic-on') + s + '</span></label>'; }).join('') + '</div><p class="field-error" id="n-spec-err"></p></div>' +
      '<div class="field"><label class="field-label" for="n-center">소속</label><select class="select" id="n-center" name="center"><option>' + Store.OUR + '</option><option>늘봄재가간호센터</option><option>푸른손방문간호</option></select></div>' +
      '<div class="dialog-foot"><button type="button" class="btn btn-lg btn-weak" data-x="no">닫기</button><button type="submit" class="btn btn-lg btn-dark" data-action="save-nurse">추가하기</button></div></form>', function (b) {
      b.querySelector('[data-x=no]').onclick = closeLayer;
      b.querySelector('form').addEventListener('input', function (e) { if (e.target.name === 'name' && e.target.value.trim()) { document.getElementById('n-name-err').innerHTML = ''; e.target.classList.remove('invalid'); } if (e.target.name === 'spec') document.getElementById('n-spec-err').innerHTML = ''; });
      b.querySelector('form').onsubmit = function (e) {
        e.preventDefault(); var f = e.target;
        var specs = [].slice.call(f.querySelectorAll('[name=spec]:checked')).map(function (i) { return i.value; }), ok = true;
        if (!f.name.value.trim()) { ok = false; f.name.classList.add('invalid'); document.getElementById('n-name-err').innerHTML = I('warn', 16) + '이름을 적어 주세요'; }
        if (!specs.length) { ok = false; document.getElementById('n-spec-err').innerHTML = I('warn', 16) + '전문 분야를 하나 이상 골라 주세요'; }
        if (!ok) return;
        var n = { id: 'n' + Date.now().toString().slice(-6), name: f.name.value.trim(), age: parseInt(f.age.value, 10) || 40, career: parseInt(f.career.value, 10) || 1, specialties: specs, center: f.center.value, dong: '상계동', dist: '1.0km', days: '월~금', time: '09:00 ~ 18:00', reviews: 0, visits: 0, monthVisits: 0, active: true, photo: '', seen: '방금 등록', areas: ['상계동'], intro: '새로 등록한 간호사예요. 프로필은 간호사가 앱에서 채워요.', history: [{ place: f.center.value, period: '2026년 12월 ~ 현재' }] };
        D.nurses.unshift(n); save(); closeLayer(); render(); toast(n.name + ' 간호사를 추가했어요. 앱 목록에도 바로 보여요');
      };
    }, true);
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    var act = t.getAttribute('data-action'), id = t.getAttribute('data-id'); if (!act) return;
    var page = current();
    if (act === 'clear-filter') { view.f[page] = {}; view.q = ''; var s = document.getElementById('admin-q'); if (s) s.value = ''; render(); }
    if (act === 'add-center') addCenter();
    if (act === 'add-nurse') addNurse();
    if (act === 'pause-nurse') { var n = nurseById(id); confirmDialog(n.name + ' 간호사 활동을 멈출까요?', '보호자 앱 목록에서 빠지고 새 신청을 받지 않아요. 진행 중인 방문은 그대로 이어져요.', '활동 중지', function () { n.active = false; save(); render(); toast(n.name + ' 간호사를 활동 중지했어요'); }); }
    if (act === 'resume-nurse') { var n2 = nurseById(id); n2.active = true; save(); render(); toast(n2.name + ' 간호사 활동을 다시 시작했어요'); }
    if (act === 'review') { var a = D.applications.filter(function (x) { return x.id === id; })[0]; a.status = 'reviewed'; save(); render(); toast(a.name + ' 간호사 지원서를 검토 완료로 바꿨어요. 보호자에게 보여요'); }
    if (act === 'link') { var a2 = D.applications.filter(function (x) { return x.id === id; })[0]; confirmDialog(a2.name + ' 간호사를 연결할까요?', (a2.mine ? '보호자 ' + D.guardian.name + '(대상자 ' + D.guardian.recipient.name + ' 님, 상계동)' : '채용 의사를 보낸 보호자') + '와 연결해요. 양쪽에 연락처가 공개돼요.', '연결 확정', function () { a2.status = 'linked'; save(); render(); toast(a2.name + ' 간호사 연결을 확정했어요'); }); }
    if (act === 'match') { var r = D.requests.filter(function (x) { return x.id === id; })[0]; var nn = nurseById(r.nurseId); var first = Store.nextDate(r.days); confirmDialog('매칭을 확정할까요?', r.recipient + ' 님 · ' + nn.name + ' 간호사 · ' + r.days + ' ' + r.time + '. 첫 방문일은 ' + first + '이에요.', '매칭 확정', function () { r.status = 'matched'; r.firstVisit = first; r.nextVisit = first; r.nurseResponse = r.nurseResponse || 'accepted'; save(); render(); toast('매칭을 확정했어요. 첫 방문 ' + first); }); }
    if (act === 'retry-pay') { var c = D.centers.filter(function (x) { return x.id === id; })[0]; c.pay = 'paid'; c.next = '1월 19일(화)'; save(); render(); toast(c.name + ' 결제가 완료됐어요 · ' + Store.won(PLANS[c.plan].price)); }
    if (act === 'change-plan') { var c2 = D.centers.filter(function (x) { return x.id === id; })[0]; openDialog('<h2>요금제 변경</h2><p class="dialog-text">' + esc(c2.name) + ' · 다음 결제일부터 바뀐 요금으로 결제돼요.</p><form id="plan-form" style="margin-top:16px">' + Object.keys(PLANS).map(function (k) { var p = PLANS[k]; return '<label class="check-row"><input type="radio" name="plan" value="' + k + '"' + (c2.plan === k ? ' checked' : '') + '><span class="check-box">' + I('check', 16) + '</span>' + p.name + ' · 월 ' + Store.won(p.price) + '<span class="sub">' + p.limit + '</span></label>'; }).join('') + '<div class="dialog-foot"><button type="button" class="btn btn-lg btn-weak" data-x="no">닫기</button><button type="submit" class="btn btn-lg btn-dark">바꾸기</button></div></form>', function (b) { b.querySelector('[data-x=no]').onclick = closeLayer; b.querySelector('form').onsubmit = function (e) { e.preventDefault(); c2.plan = e.target.querySelector('[name=plan]:checked').value; save(); closeLayer(); render(); toast(c2.name + ' 요금제를 ' + PLANS[c2.plan].name + '(으)로 바꿨어요. 합계 ' + Store.won(monthly())); }; }); }
  });
  document.addEventListener('input', function (e) {
    if (e.target.hasAttribute('data-group')) { var page = current(), g = e.target.getAttribute('data-group'); view.f[page][g] = [].slice.call(document.querySelectorAll('[data-group="' + g + '"]:checked')).map(function (i) { return i.value; }); render(); var el = document.querySelector('[data-group="' + g + '"][value="' + e.target.value + '"]'); if (el) el.focus(); }
    if (e.target.id === 'admin-q') { view.q = e.target.value.trim(); render(true); }
  });

  var MENUS = [['nurses', '간호사 관리'], ['applications', '지원서 검토'], ['requests', '방문 신청'], ['subscriptions', '센터 구독']];
  function current() { var h = location.hash.replace(/^#\/?/, '').split('/')[0]; return pages[h] ? h : 'nurses'; }
  function render(keepFocus) {
    var page = current();
    document.querySelectorAll('.admin-nav a').forEach(function (a) { if (a.getAttribute('data-menu') === page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var y = window.scrollY;
    main.innerHTML = pages[page]();
    window.scrollTo(0, y);
    document.title = MENUS.filter(function (m) { return m[0] === page; })[0][1] + ' · 닿음 센터 관리';
    void keepFocus;
  }
  window.addEventListener('hashchange', function () { if (!pages[location.hash.replace(/^#\/?/, '').split('/')[0]]) { location.replace('#/nurses'); return; } view.q = ''; var s = document.getElementById('admin-q'); if (s) s.value = ''; overlay.querySelectorAll('.scrim, .dialog').forEach(function (el) { el.remove(); }); window.scrollTo(0, 0); render(); });
  window.addEventListener('storage', function (e) { if (e.key === Store.KEY) { D = Store.load(); render(); } });
  if (!pages[location.hash.replace(/^#\/?/, '').split('/')[0]]) location.replace('#/nurses');
  render();
})();
