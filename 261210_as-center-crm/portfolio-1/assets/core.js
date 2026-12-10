/* 공통: 저장소, 앱 틀(옆 메뉴·위 막대·판), 메뉴, 대화상자, 알림, 공용 업무 동작 */
(function () {
  'use strict';
  var KEY = 'w160100.v1';
  var MIN = SEED.MIN, DAY = SEED.DAY, MODELS = SEED.MODELS;
  var App = window.App = { acts: {}, routes: [], ui: {}, page: 'counselor', nav: [], lastList: null };

  /* ---------- 저장소 ---------- */
  var S;
  function load() {
    try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
    if (!S || S.version !== 1) { S = SEED.build(); save(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 공간 없음 */ } }
  load();
  App.S = function () { return S; };
  App.save = save;
  App.stamp = function () { var t = Math.max(Date.now(), (S.lastStamp || 0) + MIN); S.lastStamp = t; return t; };

  /* ---------- 표기 ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var F = App.F = {
    date: function (t) { var d = new Date(t); return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()); },
    time: function (t) { var d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); },
    dt: function (t) { return F.date(t) + ' ' + F.time(t); },
    won: function (n) { return (n || 0).toLocaleString('ko-KR') + '원'; },
    num: function (n) { return (n || 0).toLocaleString('ko-KR'); },
    mask: function (p) { if (!p) return ''; var s = p.split('-'); return s.length === 3 ? s[0] + '-****-' + s[2] : p.replace(/\d{4}$/, '****'); },
    dur: function (sec) { sec = Math.max(0, Math.round(sec || 0)); var m = Math.floor(sec / 60), s = sec % 60; return m ? m + '분 ' + s + '초' : s + '초'; },
    clock: function (sec) { sec = Math.max(0, Math.floor(sec)); return pad(Math.floor(sec / 60)) + ':' + pad(sec % 60); },
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  };
  var esc = F.esc;
  App.today0 = function () { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };

  /* ---------- 조회 ---------- */
  App.me = function () { return S.session ? App.staff(S.session.userId) : null; };
  App.isAdmin = function () { var m = App.me(); return !!m && m.role === '관리자'; };
  App.staff = function (id) { return S.staff.filter(function (s) { return s.id === id; })[0] || { id: id, name: id, photo: '', role: '' }; };
  App.cust = function (id) { return S.customers.filter(function (c) { return c.id === id; })[0]; };
  App.asById = function (id) { return S.as.filter(function (a) { return a.id === id; })[0]; };
  App.model = function (code) { return MODELS[code] || { name: '제품', group: '기타', img: '' }; };
  App.img = function (name) { return 'assets/img/' + name + '.webp'; };
  App.sameNumber = function (c) { return c ? S.customers.filter(function (x) { return x.phone === c.phone; }) : []; };
  App.tpl = function (id) { return S.templates.filter(function (t) { return t.id === id; })[0]; };
  App.tplByName = function (n) { return S.templates.filter(function (t) { return t.name === n; })[0]; };

  /* ---------- 부품 ---------- */
  var STATUS_COLOR = {
    '완료': 'lime', '확인됨': 'lime', '자동 확인': 'lime', '확인 완료': 'lime', '상담 가능': 'lime', '발송 완료': 'lime', '결제 완료': 'lime', '발송': 'lime', '로그인': 'lime', '사용': 'lime', '읽음': 'zinc',
    '실패': 'pink', '발송 실패': 'pink', '금액 불일치': 'pink', '부재중': 'pink', '기한 만료': 'pink', '로그인 실패': 'pink',
    '결제 대기': 'amber', '재확인 필요': 'amber', '자리 비움': 'amber', '확인 필요': 'amber', '처리 중': 'zinc', '통화 중': 'zinc', '새 공지': 'amber', '중요': 'amber', '수거 일정': 'amber', '대기': 'amber'
  };
  App.badge = function (text, color, attrs) { return '<span class="badge ' + (color || STATUS_COLOR[text] || 'zinc') + '" data-testid="badge"' + (attrs || '') + '>' + esc(text) + '</span>'; };
  App.stageBadge = function (a, attrs) { var t = a.done ? '발송 완료' : a.stage; return '<span class="badge ' + (a.stage === '발송' ? 'lime' : 'zinc') + '" data-testid="badge"' + (attrs || '') + '>' + esc(t) + '</span>'; };
  App.person = function (id, big) { var s = App.staff(id); return '<span class="cell-person' + (big ? ' lg' : '') + '">' + (s.photo ? '<img class="avatar round" src="' + App.img(s.photo) + '" alt="">' : '') + esc(s.name) + '</span>'; };
  App.icon = function (n, c) { return ICON(n, c); };
  App.typeBadge = function (t) { return '<span class="badge zinc" data-testid="badge">' + esc(t) + '</span>'; };

  /* 표 + 390 카드형 목록. cols: [{h, right, cls}], rows: [{href, cells, attrs, card:{title, meta, side}}] */
  App.table = function (o) {
    var h = '<div class="' + (o.cards === false ? '' : 'has-cards') + '"><div class="table-wrap"><table class="tbl"' + (o.attrs || '') + '><thead><tr>' +
      o.cols.map(function (c) { return '<th class="' + (c.right ? 'right ' : '') + (c.cls || '') + '">' + esc(c.h) + '</th>'; }).join('') + '</tr></thead><tbody>';
    if (!o.rows.length) h += '<tr><td colspan="' + o.cols.length + '">' + App.emptyHTML(o.empty) + '</td></tr>';
    o.rows.forEach(function (r) {
      h += '<tr class="' + (r.href || r.act ? 'linked ' : '') + (r.cls || '') + '"' + (r.attrs || '') + '>' + r.cells.map(function (c, i) {
        var col = o.cols[i] || {};
        var link = i === 0 && r.href ? '<a class="row-link" href="' + r.href + '" aria-label="' + esc(r.label || '열기') + '"></a>' : '';
        link = i === 0 && r.act ? '<button type="button" class="row-link" style="border:0;background:none;padding:0" data-act="' + r.act + '"' + (r.actAttrs || '') + ' aria-label="' + esc(r.label || '열기') + '"></button>' : link;
        return '<td class="' + (col.right ? 'right ' : '') + (col.tdcls || '') + '">' + link + c + '</td>';
      }).join('') + '</tr>';
      if (r.after) h += r.after;
    });
    h += '</tbody></table></div>';
    if (o.cards !== false) {
      h += '<div class="cards">' + (o.rows.length ? '' : App.emptyHTML(o.empty));
      o.rows.forEach(function (r) {
        var c = r.card || { title: r.cells[0], meta: r.cells.slice(1, 3).join(' · ') };
        var link = r.href ? '<a class="row-link" href="' + r.href + '" aria-label="' + esc(r.label || '열기') + '"></a>' : r.act ? '<button type="button" class="row-link" style="border:0;background:none;padding:0" data-act="' + r.act + '"' + (r.actAttrs || '') + ' aria-label="' + esc(r.label || '열기') + '"></button>' : '';
        h += '<div class="card-row"' + (r.cardAttrs || '') + '>' + link + '<div class="c-main"><div class="c-title">' + c.title + '</div><div class="c-meta">' + (c.meta || '') + '</div>' + (c.meta2 ? '<div class="c-meta">' + c.meta2 + '</div>' : '') + '</div>' + (c.side ? '<div class="c-side">' + c.side + '</div>' : '') + '</div>';
        if (r.cardAfter) h += r.cardAfter;
      });
      h += '</div>';
    }
    return h + '</div>';
  };
  App.emptyHTML = function (e) {
    e = e || { text: '조건에 맞는 항목이 없습니다' };
    return '<div class="empty"><div>' + esc(e.text) + '</div>' + (e.action ? '<div class="gap-actions">' + e.action + '</div>' : '') + '</div>';
  };
  App.kpi = function (label, value, meta, extra) {
    return '<div class="kpi" data-testid="kpi-card"' + (extra || '') + '><div class="k-label">' + label + '</div><div class="k-value" data-testid="kpi-value">' + value + '</div>' + (meta ? '<div class="k-meta">' + meta + '</div>' : '') + '</div>';
  };
  App.select = function (name, options, value, attrs) {
    return '<select class="select" name="' + name + '"' + (attrs || '') + '>' + options.map(function (o) {
      var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o;
      return '<option value="' + esc(v) + '"' + (String(v) === String(value) ? ' selected' : '') + '>' + esc(l) + '</option>';
    }).join('') + '</select>';
  };
  App.seg = function (act, items, value, label) {
    return '<div class="seg" role="group" aria-label="' + esc(label || '') + '">' + items.map(function (it) {
      var v = Array.isArray(it) ? it[0] : it, l = Array.isArray(it) ? it[1] : it, c = Array.isArray(it) ? it[2] : null;
      return '<button type="button" class="seg-btn" data-act="' + act + '" data-v="' + esc(v) + '" aria-pressed="' + (v === value) + '">' + esc(l) + (c != null ? ' <span class="cnt">' + c + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  };
  App.searchBox = function (act, value, ph) {
    return '<div class="input-group search">' + ICON('search', 'i16') + '<input class="input" type="search" data-testid="list-search" data-input="' + act + '" value="' + esc(value || '') + '" placeholder="' + esc(ph) + '" aria-label="' + esc(ph) + '"></div>';
  };
  App.ui_ = function (key, defaults) { if (!App.ui[key]) App.ui[key] = defaults; return App.ui[key]; };

  /* ---------- 알림 ---------- */
  App.toast = function (title, sub, err) {
    var wrap = document.querySelector('.toast-wrap');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; wrap.setAttribute('aria-live', 'polite'); document.body.appendChild(wrap); }
    var t = document.createElement('div');
    t.className = 'toast' + (err ? ' err' : ''); t.setAttribute('data-testid', 'toast'); t.setAttribute('role', 'status');
    t.innerHTML = ICON(err ? 'alertCircle' : 'checkCircle') + '<div class="tt"><b>' + esc(title) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>';
    wrap.appendChild(t); placeToasts(); setTimeout(placeToasts, 0);
    setTimeout(function () { t.remove(); }, 3600);
  };
  /* 통화 막대가 보이면 알림을 막대 아래로 내려 [통화 종료]를 가리지 않게 함 */
  function placeToasts() {
    var wrap = document.querySelector('.toast-wrap'); if (!wrap) return;
    var bar = document.querySelector('[data-testid=call-bar]'); var top = 16;
    if (bar) { var b = bar.getBoundingClientRect(); if (b.bottom > 0) top = Math.max(16, Math.round(b.bottom + 8)); }
    wrap.style.top = top + 'px';
  }
  App.placeToasts = placeToasts;
  window.addEventListener('scroll', placeToasts, { passive: true });

  /* ---------- 떠 있는 메뉴 ---------- */
  var openMenuEl = null, menuAnchor = null;
  App.closeMenu = function () {
    if (openMenuEl) { openMenuEl.remove(); openMenuEl = null; if (menuAnchor) { menuAnchor.setAttribute('aria-expanded', 'false'); } }
    document.removeEventListener('mousedown', outside, true);
  };
  function outside(e) { if (openMenuEl && !openMenuEl.contains(e.target) && !(menuAnchor && menuAnchor.contains(e.target))) App.closeMenu(); }
  /* items: [{label, icon, act, attrs, testid, sep, head, href, check}] placement: 'up' | 'down' */
  App.openMenu = function (anchor, items, placement, width) {
    if (openMenuEl && menuAnchor === anchor) { App.closeMenu(); return; }
    App.closeMenu();
    var m = document.createElement('div');
    m.className = 'menu'; m.setAttribute('role', 'menu');
    if (width) m.style.minWidth = width + 'px';
    m.innerHTML = items.map(function (it) {
      if (it.sep) return '<div class="m-sep" role="separator"></div>';
      if (it.head) return '<div class="m-head">' + it.head + '</div>';
      var inner = (it.icon ? ICON(it.icon, 'i16') : '') + '<span>' + esc(it.label) + '</span>' + (it.check ? ICON('check', 'i16 check-mark') : '');
      if (it.href) return '<a class="mi" role="menuitem" tabindex="-1" href="' + it.href + '"' + (it.testid ? ' data-testid="' + it.testid + '"' : '') + '>' + inner + '</a>';
      return '<button type="button" class="mi" role="menuitem" tabindex="-1" data-act="' + it.act + '"' + (it.attrs || '') + (it.testid ? ' data-testid="' + it.testid + '"' : '') + '>' + inner + '</button>';
    }).join('');
    document.body.appendChild(m);
    var r = anchor.getBoundingClientRect();
    var w = Math.max(m.offsetWidth, width || 0);
    var left = Math.min(Math.max(8, r.left), innerWidth - w - 8);
    if (placement === 'right') left = Math.max(8, r.right - w);
    m.style.left = left + 'px';
    if (placement === 'up') { m.style.bottom = (innerHeight - r.top + 8) + 'px'; }
    else { var top = r.bottom + 8; if (top + m.offsetHeight > innerHeight - 8) top = Math.max(8, r.top - m.offsetHeight - 8); m.style.top = top + 'px'; }
    openMenuEl = m; menuAnchor = anchor; anchor.setAttribute('aria-expanded', 'true');
    m.addEventListener('click', function (e) { if (e.target.closest('.mi')) setTimeout(App.closeMenu, 0); });
    m.addEventListener('keydown', function (e) {
      var list = [].slice.call(m.querySelectorAll('.mi')); var i = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); (list[i + 1] || list[0]).focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (list[i - 1] || list[list.length - 1]).focus(); }
      if (e.key === 'Escape') { App.closeMenu(); anchor.focus(); }
      if (e.key === 'Tab') App.closeMenu();
    });
    setTimeout(function () { document.addEventListener('mousedown', outside, true); }, 0);
    var first = m.querySelector('.mi'); if (first && App._kbd) first.focus();
    return m;
  };

  /* ---------- 대화상자 ---------- */
  var dlgStack = [];
  App.dialog = function (o) {
    App.closeMenu();
    var back = document.createElement('div');
    back.className = 'dlg-backdrop';
    back.innerHTML = '<div class="dlg' + (o.wide ? ' wide' : '') + '" role="dialog" aria-modal="true" data-testid="dialog-panel" aria-labelledby="dlg-t-' + dlgStack.length + '">' +
      '<div' + (o.innerTestid ? ' data-testid="' + o.innerTestid + '"' : '') + '><h2 id="dlg-t-' + dlgStack.length + '">' + esc(o.title) + '</h2>' + (o.desc ? '<p class="text dlg-desc">' + o.desc + '</p>' : '') +
      (o.body ? '<div class="dlg-body">' + o.body + '</div>' : '') +
      '<div class="dlg-actions">' + (o.actions || '<button type="button" class="btn btn-plain" data-close>닫기</button>') + '</div></div></div>';
    var prev = document.activeElement;
    document.body.appendChild(back);
    var h = { el: back, panel: back.querySelector('.dlg'), close: function (silent) {
      back.remove(); dlgStack.splice(dlgStack.indexOf(h), 1); syncReset();
      if (o.onClose && !silent) o.onClose();
      if (prev && prev.focus && document.contains(prev)) prev.focus();
    } };
    dlgStack.push(h);
    back.addEventListener('mousedown', function (e) { if (e.target === back && o.dismiss !== false) h.close(); });
    back.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) h.close(); });
    back.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && o.dismiss !== false) { e.stopPropagation(); h.close(); }
      if (e.key === 'Tab') {
        var f = [].slice.call(back.querySelectorAll('a[href],button:not([disabled]),input:not([type=hidden]),select,textarea')).filter(function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    if (o.onMount) o.onMount(h);
    var first = back.querySelector('[autofocus]') || back.querySelector('input:not([type=checkbox]):not([type=radio]),select,textarea') || back.querySelector('button');
    if (first) first.focus();
    syncReset();
    return h;
  };
  App.topDialog = function () { return dlgStack[dlgStack.length - 1]; };
  App.closeDialogs = function () { while (dlgStack.length) dlgStack[dlgStack.length - 1].close(true); };
  App.confirm = function (title, desc, okLabel, onOk, opts) {
    opts = opts || {};
    return App.dialog({ title: title, desc: desc, innerTestid: opts.innerTestid,
      actions: '<button type="button" class="btn btn-plain" data-close>취소</button><button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" data-ok' + (opts.okTestid ? ' data-testid="' + opts.okTestid + '"' : '') + '>' + esc(okLabel) + '</button>',
      onMount: function (h) { h.el.querySelector('[data-ok]').addEventListener('click', function () { h.close(true); onOk(); }); } });
  };
  /* 입력 오류 표시: 값을 바꾸면 즉시 지움 */
  App.fieldError = function (input, msg) {
    var f = input.closest('.field'); var e = f.querySelector('.err');
    if (!e) { e = document.createElement('div'); e.className = 'err'; f.appendChild(e); }
    e.textContent = msg; input.setAttribute('aria-invalid', 'true');
    var clear = function () { if (input.value.trim()) { e.remove(); input.removeAttribute('aria-invalid'); input.removeEventListener('input', clear); } };
    input.addEventListener('input', clear); input.focus();
  };

  /* ---------- 기록 ---------- */
  App.logView = function (cid, screen, item) {
    var me = App.me(); if (!me) return;
    S.viewLogs.unshift({ at: App.stamp(), staff: me.id, customerId: cid, screen: screen, item: item || '기본 정보' });
    if (S.viewLogs.length > 200) S.viewLogs.length = 200;
    S.recent = [cid].concat(S.recent.filter(function (x) { return x !== cid; })).slice(0, 5);
  };
  App.logLogin = function (staffId, type) {
    var i = S.staff.map(function (s) { return s.id; }).indexOf(staffId);
    S.loginLogs.unshift({ at: App.stamp(), staff: staffId, type: type, ip: '10.20.31.' + (14 + Math.max(0, i)), browser: /Edg\//.test(navigator.userAgent) ? 'Edge · ' + (navigator.platform.indexOf('Mac') >= 0 ? 'macOS' : 'Windows') : 'Chrome · ' + (navigator.platform.indexOf('Mac') >= 0 ? 'macOS' : 'Windows') });
  };

  /* ---------- 업무 동작 ---------- */
  App.fill = function (body, c, extra) {
    extra = extra || {};
    var model = extra.model || (c && c.products[0] ? c.products[0].model : '');
    return body.replace(/\{고객명\}/g, c ? c.name : '').replace(/\{모델\}/g, model ? App.model(model).name + ' ' + model : '제품')
      .replace(/\{접수번호\}/g, extra.asId || '-').replace(/\{금액\}/g, F.num(extra.amount || 0)).replace(/\{결제링크\}/g, extra.link || '');
  };
  App.sendMessage = function (o) {
    var c = App.cust(o.customerId);
    var t = o.templateId ? App.tpl(o.templateId) : null;
    var m = { id: 'MS-' + (S.nextIds.msg++), at: App.stamp(), customerId: o.customerId, phone: o.phone || (c && c.phone), kind: o.kind || (t ? t.kind : '문자'), template: t ? t.name : (o.templateName || '직접 입력'), auto: !!o.auto, result: '완료', reason: '', body: o.body || (t ? App.fill(t.body, c, o.extra) : ''), by: App.me() ? App.me().id : '' };
    S.messages.unshift(m);
    return m;
  };
  App.autoSend = function (situation, customerId, extra) {
    var rule = S.autoSend[situation];
    if (!rule || !rule.on) return null;
    return App.sendMessage({ customerId: customerId, templateId: rule.template, auto: true, extra: extra });
  };
  App.createConsult = function (o) {
    var me = App.me();
    var at = App.stamp(); var d = new Date(at);
    var key = 'CS-' + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate()) + '-';
    var id = key + String(S.consults.filter(function (x) { return x.id.indexOf(key) === 0; }).length + 1).padStart(3, '0');
    var c = { id: id, at: at, customerId: o.customerId, type: o.type, model: o.model, symptom: o.symptom, resolution: o.resolution, status: o.status, staff: me.id, memos: [], recheck: !!o.recheck, asId: null };
    if (o.memo) c.memos.push({ at: at, by: me.id, text: o.memo });
    var res = { consult: c };
    if (o.type === 'AS' && o.resolution !== '전화 안내' && o.status !== '완료') {
      var a = { id: 'AS-' + (S.nextIds.as++), customerId: o.customerId, model: o.model, stage: '접수', done: false, receivedAt: at, symptom: o.symptom, resolution: o.resolution, fee: 0, staff: me.id, history: [{ stage: '접수', at: at, text: '상담 중 AS 접수 · ' + o.resolution, by: me.id }], pickupDate: App.today0() + DAY };
      S.as.unshift(a); c.asId = a.id; res.as = a;
      res.msg = App.autoSend('접수 안내', o.customerId, { model: o.model, asId: a.id });
    }
    S.consults.unshift(c);
    save();
    return res;
  };
  App.STAGES = ['접수', '수거', '수리', '발송'];
  App.nextStageLabel = function (a) { var i = App.STAGES.indexOf(a.stage); return a.done ? null : i < 3 ? App.STAGES[i + 1] : '발송 완료'; };
  App.advanceStage = function (a) {
    var me = App.me(); var i = App.STAGES.indexOf(a.stage); var at = App.stamp(); var msg = null;
    if (i < 3) {
      a.stage = App.STAGES[i + 1];
      var txt = a.stage === '수거' ? (a.resolution === '방문 수리' ? '기사 방문 일정 확정' : '택배 수거 요청') : a.stage === '수리' ? '수리 센터 입고, 점검 시작' : '수리 완료 후 택배 발송';
      a.history.push({ stage: a.stage, at: at, text: txt, by: me.id });
      msg = App.autoSend(a.stage === '수거' ? '수거 안내' : a.stage === '발송' ? '발송 안내' : '', a.customerId, { model: a.model, asId: a.id });
    } else { a.done = true; a.history.push({ stage: '발송', at: at, text: '고객 수령 확인 · AS 종료', by: me.id }); }
    S.consults.forEach(function (c) { if (c.asId === a.id && a.stage === '발송') c.status = '완료'; });
    save();
    return msg;
  };
  App.requestPayment = function (o) {
    var me = App.me(); var c = App.cust(o.customerId);
    var n = S.nextIds.pay++; var id = 'PL-' + n;
    var p = { id: id, at: App.stamp(), customerId: o.customerId, asId: o.asId, amount: o.amount, method: '결제 링크', status: '결제 대기', paidAt: null, card: '', staff: me.id, link: 'pay.moaon-as.example/p/' + n.toString(36).toUpperCase() };
    S.payments.unshift(p);
    var a = o.asId ? App.asById(o.asId) : null; if (a) a.fee = o.amount;
    var t = App.tplByName('비용 안내');
    var rule = S.autoSend['비용 안내'];
    var msg = App.sendMessage({ customerId: o.customerId, templateId: (rule && App.tpl(rule.template) ? rule.template : t.id), auto: !!(rule && rule.on), extra: { model: a ? a.model : null, asId: o.asId, amount: o.amount, link: p.link } });
    save();
    return { pay: p, msg: msg, cust: c };
  };
  App.checkPayment = function (p) {
    if (p.status !== '결제 대기') return false;
    p.status = '결제 완료'; p.paidAt = App.stamp(); p.card = ['신한카드', '국민카드', '현대카드', '삼성카드'][p.amount % 4];
    App.autoSend('결제 완료 안내', p.customerId, { amount: p.amount, asId: p.asId });
    save();
    return true;
  };
  App.todos = function () {
    var me = App.me(); if (!me) return [];
    var list = [];
    S.consults.filter(function (c) { return c.recheck && c.staff === me.id; }).forEach(function (c) {
      list.push({ kind: '재확인 필요', text: c.symptom, cid: c.customerId, due: '오늘', href: '#/customers/' + c.customerId, key: 'rc-' + c.id });
    });
    S.payments.filter(function (p) { return p.status === '결제 대기' && p.staff === me.id; }).forEach(function (p) {
      list.push({ kind: '결제 대기', text: (p.asId || '') + ' 수리비 ' + F.won(p.amount) + ' 결제 확인', cid: p.customerId, due: F.date(p.at + 3 * DAY) + '까지', href: p.asId ? '#/as/' + p.asId : '#/payments', key: 'py-' + p.id });
    });
    S.messages.filter(function (m) { return m.result === '실패'; }).forEach(function (m) {
      list.push({ kind: '발송 실패', text: m.template + ' ' + m.kind + ' · ' + m.reason, cid: m.customerId, due: '바로', href: '#/messages', key: 'ms-' + m.id });
    });
    S.as.filter(function (a) { return a.stage === '수거' && a.staff === me.id && a.pickupDate && a.pickupDate <= App.today0(); }).forEach(function (a) {
      list.push({ kind: '수거 일정', text: a.id + ' ' + App.model(a.model).name + ' 수거 일정 확인', cid: a.customerId, due: '오늘', href: '#/as/' + a.id, key: 'as-' + a.id });
    });
    return list;
  };

  /* ---------- 라우터·앱 틀 ---------- */
  App.route = function (pattern, fn) { App.routes.push({ re: new RegExp('^' + pattern.replace(/:(\w+)/g, '([^/]+)') + '$'), fn: fn }); };
  App.go = function (hash) { if (location.hash === hash) App.render(true); else location.hash = hash; };
  App.current = function () { return ((location.hash || '#/').slice(1) || '/').split('?')[0]; };
  /* 받침에 따라 조사 고르기: App.josa('문자', '을/를') → '문자를' */
  App.josa = function (word, pair) {
    var w = String(word); var ch = w.charAt(w.length - 1); var code = ch.charCodeAt(0); var jong;
    if (code >= 0xAC00 && code <= 0xD7A3) jong = (code - 0xAC00) % 28;
    else if (/[0-9]/.test(ch)) jong = [21, 8, 0, 16, 0, 0, 1, 8, 8, 0][+ch];
    else jong = /[lmnr]$/i.test(w) ? (/[l]$/i.test(w) ? 8 : 4) : 0;
    var p = pair.split('/'); var has = jong !== 0;
    if (pair === '으로/로') return w + (has && jong !== 8 ? '으로' : '로');
    return w + (has ? p[0] : p[1]);
  };
  App.hashQuery = function (k) { var q = (location.hash.split('?')[1] || ''); var m = new RegExp('(?:^|&)' + k + '=([^&]*)').exec(q); return m ? decodeURIComponent(m[1]) : null; };

  function navItem(it, cur) {
    var current = it.match ? it.match(cur) : cur === it.path;
    var attrs = ' data-testid="' + it.testid + '"' + (current ? ' aria-current="page"' : '');
    var inner = ICON(it.icon) + '<span class="sb-label">' + esc(it.label) + '</span>' + (it.count ? '<span class="sb-count">' + it.count + '</span>' : '');
    if (it.href) return '<a class="sb-item" href="' + it.href + '"' + attrs + '>' + inner + '</a>';
    return '<button type="button" class="sb-item" data-act="' + it.act + '"' + attrs + '>' + inner + '</button>';
  }
  App.sidebarHTML = function (mobile) {
    var cur = App.current(); var me = App.me(); var cfg = App.sidebarConfig();
    var h = '<div class="sb">';
    h += '<div class="sb-head">' + (mobile ? '<div class="mnav-close" style="padding:0 0 8px"><button type="button" class="icon-btn" data-act="mnav-close" aria-label="메뉴 닫기">' + ICON('x') + '</button></div>' : '') +
      '<div class="sb-sect"><button type="button" class="sb-item" data-act="team-menu" aria-haspopup="menu" aria-expanded="false"><span class="logo">모</span><span class="sb-label">모아온 AS센터</span>' + ICON('chevDown', 'i16 chev') + '</button></div>';
    if (cfg.head && cfg.head.length) h += '<div class="sb-sect">' + cfg.head.map(function (x) { return x.html || navItem(x, cur); }).join('') + '</div>';
    h += '</div><div class="sb-body"><div class="sb-sect">' + cfg.nav.map(function (x) { return navItem(x, cur); }).join('') + '</div>';
    (cfg.sections || []).forEach(function (s) { if (!s.items.length) return; h += '<div class="sb-sect"><div class="sb-heading">' + esc(s.heading) + '</div>' + s.items.map(function (x) { return navItem(x, cur); }).join('') + '</div>'; });
    h += '<div class="sb-spacer"></div><div class="sb-sect">' + cfg.bottom.map(function (x) { return navItem(x, cur); }).join('') + '</div></div>';
    if (!mobile) {
      h += '<div class="sb-foot"><button type="button" class="sb-item sb-account" data-testid="account-menu-button" data-act="account-menu" aria-haspopup="menu" aria-expanded="false">' +
        '<img class="avatar sq" src="' + App.img(me.photo) + '" alt="" width="40" height="40" style="width:40px;height:40px">' +
        '<span class="who"><b>' + esc(me.name) + '</b><span>' + esc(me.title) + ' · ' + esc(me.status) + '</span></span>' + ICON('chevUp', 'i16 chev') + '</button></div>';
    }
    return h + '</div>';
  };
  App.footHTML = function () { return '<footer class="foot">모아온 AS센터 상담 관리 · 시연용 프로토타입 · 샘플 데이터</footer>'; };

  App.render = function (scrollTop) {
    App.closeMenu();
    var cur = App.current();
    var body = document.getElementById('app');
    if (!S.session || cur === '/login') {
      if (S.session && cur === '/login') { location.replace('#/'); return; }
      body.innerHTML = App.loginHTML();
      App.afterRender();
      return;
    }
    var view = null;
    if (App.guard) view = App.guard();
    if (!view) {
      for (var i = 0; i < App.routes.length; i++) {
        var m = App.routes[i].re.exec(cur);
        if (m) { view = App.routes[i].fn.apply(null, m.slice(1)); break; }
      }
    }
    if (!view) view = { title: '화면 없음', html: '<h1>화면을 찾지 못했습니다</h1><p class="text mt-4">주소를 확인하거나 <a class="linkish" href="#/">첫 화면</a>으로 이동하세요.</p>' };
    var me = App.me();
    var y = window.scrollY;
    body.innerHTML = '<div class="shell" data-testid="app-shell"><aside class="sidebar" data-testid="sidebar">' + App.sidebarHTML(false) + '</aside>' +
      '<div class="mainwrap"><header class="topbar"><button type="button" class="icon-btn" data-testid="mobile-menu-button" data-act="mnav-open" aria-label="메뉴 열기">' + ICON('menu') + '</button>' +
      '<button type="button" class="icon-btn" data-act="account-menu-m" aria-haspopup="menu" aria-expanded="false" aria-label="계정 메뉴 · ' + esc(me.name) + '"><img class="avatar" src="' + App.img(me.photo) + '" alt="" style="width:28px;height:28px;border-radius:6px"></button></header>' +
      '<main class="panel" data-testid="content-panel"><div class="container' + (view.narrow ? ' narrow' : '') + '" data-testid="page-container">' + (App.preContent ? App.preContent() : '') + view.html + '</div>' + App.footHTML() + '</main></div></div>';
    document.title = (view.title || '') + ' · 모아온 AS센터';
    if (view.mount) view.mount();
    App.afterRender();
    window.scrollTo(0, scrollTop ? 0 : y);
  };
  App.refresh = function () { App.render(false); };
  App.afterRender = function () { if (App.onAfterRender) App.onAfterRender(); syncReset(); placeToasts(); };

  /* 초기화 버튼: 조작 요소가 있는 구역과 겹치면 구역 단위로 숨김(짧은 틈은 합침) */
  var resetBtn = null;
  function syncReset() {
    if (!resetBtn) resetBtn = document.getElementById('kit-reset');
    if (!resetBtn) return;
    var hide = dlgStack.length > 0 || !!document.querySelector('.mnav');
    if (!hide) {
      var r = resetBtn.getBoundingClientRect();
      var top = r.top - 120, bottom = r.bottom + 120;
      var blocks = document.querySelectorAll('[data-testid=page-container] > *, .auth-form, .sb-foot');
      for (var i = 0; i < blocks.length && !hide; i++) {
        var b = blocks[i].getBoundingClientRect();
        if (!b.height || !blocks[i].querySelector('a[href],button,input,select,textarea')) continue;
        if (b.right > r.left - 8 && b.left < r.right + 8 && b.bottom > top && b.top < bottom) hide = true;
      }
    }
    resetBtn.style.visibility = hide ? 'hidden' : '';
  }
  App.syncReset = syncReset;
  window.addEventListener('scroll', syncReset, { passive: true });
  window.addEventListener('resize', syncReset);

  /* ---------- 공통 이벤트 ---------- */
  // 표 행·카드 행 아무 곳을 눌러도 그 행의 링크(첫 칸)가 실행됨. 행 안의 다른 조작 요소가 먼저.
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0) return;
    var row = e.target.closest('tr.linked, .card-row'); if (!row) return;
    if (e.target.closest('a, button, input, select, textarea, label, [role=button]')) return;
    var sel = window.getSelection && String(window.getSelection()); if (sel && sel.trim()) return;
    var link = row.querySelector('.row-link'); if (!link) return;
    if (link.tagName === 'A' && (e.metaKey || e.ctrlKey)) { window.open(link.href, '_blank'); return; }
    link.click();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab' || e.key.indexOf('Arrow') === 0) App._kbd = true; if (e.key === 'Escape') App.closeMenu(); });
  document.addEventListener('mousedown', function () { App._kbd = false; });
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var fn = App.acts[el.getAttribute('data-act')];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('input', function (e) {
    var el = e.target.closest('[data-input]');
    if (!el) return;
    var fn = App.acts[el.getAttribute('data-input')];
    if (fn) fn(el, e);
  });
  document.addEventListener('change', function (e) {
    var el = e.target.closest('[data-change]');
    if (!el) return;
    var fn = App.acts[el.getAttribute('data-change')];
    if (fn) fn(el, e);
  });
  App._navTick = 0;
  window.addEventListener('hashchange', function () { App._navTick++; App.closeDialogs(); App.closeMobileNav(); App.render(true); });

  /* 모바일 메뉴 */
  App.closeMobileNav = function () { var a = document.querySelector('.mnav'), b = document.querySelector('.mnav-backdrop'); if (a) a.remove(); if (b) b.remove(); syncReset(); };
  App.acts['mnav-open'] = function () {
    App.closeMobileNav();
    var b = document.createElement('div'); b.className = 'mnav-backdrop'; b.addEventListener('click', App.closeMobileNav);
    var p = document.createElement('nav'); p.className = 'mnav'; p.setAttribute('aria-label', '메뉴'); p.innerHTML = App.sidebarHTML(true);
    document.body.appendChild(b); document.body.appendChild(p);
    p.addEventListener('click', function (e) { if (e.target.closest('a[href]')) setTimeout(App.closeMobileNav, 0); });
    p.querySelector('[data-act=mnav-close]').focus();
    syncReset();
  };
  App.acts['mnav-close'] = function () { App.closeMobileNav(); var b = document.querySelector('[data-testid=mobile-menu-button]'); if (b) b.focus(); };

  /* 팀 단추 메뉴 */
  App.acts['team-menu'] = function (el) {
    var items = [{ head: '<b>모아온 AS센터</b>생활가전 고객센터 · 내선 200번대' }, { label: '상담 화면', icon: 'headset', href: 'index.html#/', check: App.page === 'counselor' }];
    if (App.isAdmin()) items.push({ label: '관리자 화면', icon: 'shield', href: 'admin.html#/', check: App.page === 'admin' });
    App.openMenu(el, items, 'down', 224);
  };
  /* 계정 메뉴 */
  function accountItems() {
    var me = App.me();
    var items = [{ head: '<b>' + esc(me.name) + '</b>' + esc(me.id) + ' · 내선 ' + esc(me.ext) }];
    items.push({ label: me.status === '자리 비움' ? '상담 가능으로 표시' : '자리 비움으로 표시', icon: 'dot', act: 'toggle-status', testid: 'toggle-status' });
    items.push({ label: '내 정보', icon: 'userCircle', act: 'my-info' });
    items.push({ sep: true });
    if (App.isAdmin()) items.push(App.page === 'admin' ? { label: '상담 화면', icon: 'headset', href: 'index.html#/' } : { label: '관리자 화면', icon: 'shield', href: 'admin.html#/', testid: 'menu-admin' });
    items.push({ label: '로그아웃', icon: 'logout', act: 'logout', testid: 'logout' });
    return items;
  }
  App.acts['account-menu'] = function (el) { App.openMenu(el, accountItems(), 'up', el.offsetWidth >= 200 ? 256 : 256); };
  App.acts['account-menu-m'] = function (el) { App.openMenu(el, accountItems(), 'right', 256); };
  App.acts['toggle-status'] = function () {
    var me = App.me(); me.status = me.status === '자리 비움' ? '상담 가능' : '자리 비움'; save();
    App.refresh(); App.toast(me.status === '자리 비움' ? '자리 비움으로 표시했습니다' : '상담 가능으로 표시했습니다', '관리자 화면의 상담원 상태에도 반영됩니다');
  };
  App.acts['my-info'] = function () {
    var me = App.me();
    App.dialog({ title: '내 정보', desc: '비밀번호 변경은 관리자에게 요청하세요.', body: '<dl class="dl tight"><dt>이름</dt><dd>' + esc(me.name) + '</dd><dt>아이디</dt><dd>' + esc(me.id) + '</dd><dt>권한</dt><dd>' + App.badge(me.role, 'zinc') + '</dd><dt>직함</dt><dd>' + esc(me.title) + '</dd><dt>내선</dt><dd>' + esc(me.ext) + '</dd><dt>상태</dt><dd>' + App.badge(me.status) + '</dd></dl>' });
  };
  App.acts['logout'] = function () {
    var me = App.me();
    App.logLogin(me.id, '로그아웃');
    if (S.call) S.call = null;
    S.session = null; save();
    App.closeDialogs();
    location.hash = '#/login';
    App.render(true);
  };

  /* ---------- 로그인 ---------- */
  App.loginHTML = function () {
    var pre = App.ui.loginPrefill || { id: 'sohee.yoon', pw: 'moaon2026' };
    return '<div class="auth"><main class="panel" data-testid="content-panel"><form class="auth-form" data-act-form="login" novalidate>' +
      '<div class="brand"><span class="logo lg">모</span>모아온 AS센터</div>' +
      '<h1>상담 관리 프로그램에 로그인</h1>' +
      '<div class="field"><label for="lg-id">아이디</label><input class="input" id="lg-id" name="uid" autocomplete="username" value="' + esc(pre.id) + '"></div>' +
      '<div class="field" style="margin-top:-8px"><label for="lg-pw">비밀번호</label><input class="input" id="lg-pw" name="pw" type="password" autocomplete="current-password" value="' + esc(pre.pw) + '"></div>' +
      '<div style="margin-top:-16px"><label class="check"><input type="checkbox" name="keep" checked><span class="box">' + checkSvg() + '</span><span class="lbl">로그인 상태 유지</span></label>' +
      '<p class="text" style="margin-top:4px">비밀번호를 잊었으면 관리자에게 초기화를 요청하세요.</p></div>' +
      '<button type="submit" class="btn btn-primary block" data-testid="login-submit">로그인</button>' +
      '<div><p class="text">샘플 계정으로 값 채우기</p><div class="sample-accts mt-2"><button type="button" class="btn" data-act="login-fill" data-id="sohee.yoon">윤소희 · 상담 팀장</button><button type="button" class="btn" data-act="login-fill" data-id="haeun.lee">이하은 · 상담원</button></div></div>' +
      '</form>' + App.footHTML() + '</main></div>';
  };
  function checkSvg() { return '<svg viewBox="0 0 14 14"><path d="M3 7.5l2.5 2.5L11 4"/></svg>'; }
  App.checkSvg = checkSvg;
  App.acts['login-fill'] = function (el) {
    var f = document.querySelector('.auth-form');
    f.elements.uid.value = el.getAttribute('data-id'); f.elements.pw.value = 'moaon2026';
    f.querySelector('[data-testid=login-submit]').focus();
  };
  document.addEventListener('submit', function (e) {
    var f = e.target.closest('[data-act-form=login]');
    if (!f) return;
    e.preventDefault();
    var id = f.elements.uid.value.trim(), pw = f.elements.pw.value;
    var s = S.staff.filter(function (x) { return x.id === id; })[0];
    if (!id) return App.fieldError(f.elements.uid, '아이디를 입력하세요');
    if (!s || s.pw !== pw) {
      if (s) { App.logLogin(s.id, '로그인 실패'); save(); }
      return App.fieldError(f.elements.pw, s ? '비밀번호가 맞지 않습니다' : '등록되지 않은 아이디입니다');
    }
    S.session = { userId: s.id };
    App.logLogin(s.id, '로그인');
    save();
    App.ui.loginPrefill = null;
    location.hash = '#/';
    App.render(true);
    App.toast(s.name + '님, 로그인했습니다', s.role + ' 권한 · 내선 ' + s.ext);
  });

  /* ---------- 시작 ---------- */
  App.start = function (page) {
    App.page = page;
    if (window.DemoKit && DemoKit.reset) {
      DemoKit.reset({ onReset: function () { localStorage.removeItem(KEY); location.hash = '#/'; location.reload(); } });
    }
    App.render(true);
    setTimeout(syncReset, 50);
  };
})();
