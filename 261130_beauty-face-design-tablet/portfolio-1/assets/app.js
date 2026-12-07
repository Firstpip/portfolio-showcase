/* DAON FACE 원장 앱 — 해시 라우터. 현재 화면만 DOM에 그린다(숨은 화면을 남기지 않음). */
(function () {
  'use strict';
  var DF = window.DF, Store = DF.Store, esc = DF.esc;
  var D = Store.load();
  var app = document.getElementById('app');
  var ui = { part: 'brow', splitX: 520, showMarks: true, receiving: false, analyzing: false, guideBusy: false, guideTab: 'sym',
    resultTab: 'ratio', caseId: null, caseFilter: 'all', caseQuery: '', v3show: { brow: true, lip: true }, angle: 0, newPhotoId: null };
  var view3d = null, view3dLoading = null;
  var RECEIVE_QUEUE = [
    { photo: 'kim-front', customerId: 'cu-1', kind: '정면 재촬영' },
    { photo: 'midway', customerId: 'cu-1', kind: '시술 중' },
    { photo: 'case-06', customerId: 'cu-6', kind: '정면' },
    { photo: 'case-04', customerId: 'cu-4', kind: '정면' }
  ];
  var MENU = [
    { id: 'capture', hash: '#/capture', label: '촬영·분석' },
    { id: 'consult', hash: '#/consult', label: '디자인 상담' },
    { id: 'view3d', hash: '#/3d', label: '3D 보기' },
    { id: 'guide', hash: '#/guide', label: '시술 가이드' },
    { id: 'cases', hash: '#/cases', label: '고객 케이스' }
  ];
  var ROUTES = { 'capture': 'capture', 'consult': 'consult', '3d': 'view3d', 'guide': 'guide', 'cases': 'cases', 'login': 'login' };

  function save() { Store.save(D); }
  function cur() { return D.consult.current; }
  function shop() { return D.shops.filter(function (s) { return s.id === D.session.shopId; })[0] || D.shops[0]; }
  function myStyles(part) { return D.styles.filter(function (s) { return s.ownerId === D.session.shopId && s.public !== false && (!part || s.part === part); }); }
  function customer(id) { return D.customers.filter(function (c) { return c.id === id; })[0] || { name: '고객', photo: 'kim-front' }; }
  function styleName(id) { var s = DF.findStyle(D.styles, id); return s ? s.name : (id ? '삭제된 스타일' : '선택 안 함'); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function $(s, el) { return (el || app).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || app).querySelectorAll(s)); }

  // ---------- 아이콘(직접 그린 SVG) ----------
  var IC = {
    check: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4l3 3L12.5 5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    face: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="7" ry="9" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="9.3" cy="11" r="1" fill="currentColor"/><circle cx="14.7" cy="11" r="1" fill="currentColor"/><path d="M9.5 15.5c1.5 1.1 3.5 1.1 5 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
    brow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 14c3-4 9-6 18-3" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
    lip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12c3-4 5.5-4.5 9-2.5 3.5-2 6-1.5 9 2.5-3 4.5-6 5.5-9 5.5S6 16.5 3 12z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3 12h18" stroke="currentColor" stroke-width="1.2"/></svg>',
    cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8.5 7l1.5-2.5h4L15.5 7" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="13.5" r="3.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18"><rect x="7" y="2.5" width="10" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.5 18.5h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    arrow: '<svg viewBox="0 0 16 16" aria-hidden="true" width="14" height="14"><path d="M3 8h9M8.5 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chev: '<svg viewBox="0 0 16 16" aria-hidden="true" width="14" height="14"><path d="M6 3.5l4.5 4.5L6 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  // ---------- 공통 조각 ----------
  function menubar(active) {
    var s = shop();
    return '<header class="menubar"><div class="brand"><span class="brand-mark" aria-hidden="true"></span>DAON FACE</div>' +
      '<nav class="menu" aria-label="상담 메뉴">' + MENU.map(function (m) {
        return '<a href="' + m.hash + '" data-menu="' + m.id + '" data-label="' + m.label + '"' + (m.id === active ? ' aria-current="page"' : '') + '>' + m.label + '</a>';
      }).join('') + '</nav><div class="spacer"></div>' +
      '<div class="account"><span class="account-name" data-testid="account-name"><span class="avatar" aria-hidden="true">' + esc(s.owner.slice(0, 1)) + '</span>' + esc(s.owner) + ' 원장 <small>· ' + esc(s.shop) + '</small></span>' +
      '<button type="button" class="btn-ghost" data-testid="logout" id="logout">로그아웃</button></div></header>';
  }
  function foot(extra) {
    return '<footer class="foot"><span data-testid="demo-label">시연용 프로토타입 · 샘플 데이터</span><span class="sep" aria-hidden="true"></span>' +
      '<a href="admin.html">관리자</a>' + (extra ? '<span class="sep" aria-hidden="true"></span><span>' + extra + '</span>' : '') + '</footer>';
  }
  function faceSVG(photoKey, viewBox, inner, label) {
    var P = DF.PHOTOS[photoKey];
    return '<svg class="face" viewBox="' + viewBox + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + esc(label || '고객 정면 사진') + '">' +
      '<image href="' + P.src + '" x="0" y="0" width="1000" height="1200" preserveAspectRatio="xMidYMid slice"/>' + (inner || '') + '</svg>';
  }
  function toast(msg) {
    var host = document.getElementById('toast-host');
    var t = document.createElement('div'); host.innerHTML = ''; t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    host.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }
  function modal(html, onMount) {
    closeModal();
    var back = document.createElement('div'); back.className = 'modal-back'; back.id = 'modal-back';
    back.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-h">' + html + '</div>';
    var opener = document.activeElement;
    back.addEventListener('mousedown', function (e) { if (e.target === back) closeModal(); });
    back.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
    back._opener = opener;
    document.getElementById('screen').appendChild(back);
    var first = back.querySelector('input,select,textarea,button'); if (first) first.focus();
    if (onMount) onMount(back);
    return back;
  }
  function closeModal() {
    var b = document.getElementById('modal-back'); if (!b) return;
    var op = b._opener; b.remove(); if (op && op.focus && document.body.contains(op)) op.focus();
  }

  // ---------- 라우터 ----------
  function routeId() {
    var h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return ROUTES[h] || 'capture';
  }
  function render(keepFocus) {
    var id = routeId();
    if (!D.session.loggedIn && id !== 'login') { location.replace('#/login'); return; }
    if (D.session.loggedIn && id === 'login') { location.replace('#/capture'); return; }
    if (id !== 'view3d' && view3d) { view3d.dispose(); view3d = null; }
    var focusSel = keepFocus || null, body = $('.app-body'), scroll = body ? body.scrollTop : 0, winScroll = window.scrollY;
    var html = id === 'login' ? '' : menubar(id);
    html += '<main class="app-body" id="main">' + SCREENS[id]() + '</main>';
    app.innerHTML = html;
    document.title = (id === 'login' ? '원장 로그인' : MENU.filter(function (m) { return m.id === id; })[0].label) + ' · DAON FACE';
    var lo = document.getElementById('logout');
    if (lo) lo.addEventListener('click', logout);
    if (BIND[id]) BIND[id]();
    if (keepFocus) {
      var nb = $('.app-body'); if (nb) nb.scrollTop = scroll; window.scrollTo(0, winScroll);
      var el = $(focusSel); if (el) el.focus({ preventScroll: true });
    }
  }
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
  function logout() {
    D.session.loggedIn = false; save();
    location.hash = '#/login';
  }
  window.addEventListener('hashchange', function () { closeModal(); render(); var b = $('.app-body'); if (b) b.scrollTop = 0; window.scrollTo(0, 0); });
  window.addEventListener('storage', function (e) { if (e.key === DF.KEY) { D = Store.load(); render(); } });

  var SCREENS = {}, BIND = {};

  // ================= 로그인 =================
  SCREENS.login = function () {
    var s = D.shops[0];
    return '<div class="login"><form class="login-card" id="login-form" novalidate>' +
      '<div class="brand"><span class="brand-mark" aria-hidden="true"></span>DAON FACE</div>' +
      '<h1 class="screen-title" data-testid="screen-title">원장 로그인</h1>' +
      '<p class="screen-desc">구독 계정으로 로그인하면 상담 화면이 열립니다.</p>' +
      '<label class="field" id="f-id"><span>아이디</span><input id="login-id" type="email" autocomplete="username" value="' + esc(s.loginId) + '"><em class="err" aria-live="polite"></em></label>' +
      '<label class="field" id="f-pw"><span>비밀번호</span><input id="login-pw" type="password" autocomplete="current-password" value="demo-pass"><em class="err" aria-live="polite"></em></label>' +
      '<button class="btn btn-primary" type="submit" data-testid="primary-action">로그인</button>' +
      '<p class="note">샘플 계정이 채워져 있습니다. 실제 인증은 하지 않습니다.</p>' +
      '<div class="foot"><span data-testid="demo-label">시연용 프로토타입 · 샘플 데이터</span><span class="sep" aria-hidden="true"></span><a href="admin.html">관리자</a></div>' +
      '</form></div>';
  };
  BIND.login = function () {
    $('#login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      [['#f-id', '#login-id', '아이디를 입력하세요'], ['#f-pw', '#login-pw', '비밀번호를 입력하세요']].forEach(function (f) {
        var fld = $(f[0]), v = $(f[1]).value.trim();
        fld.classList.toggle('invalid', !v); fld.querySelector('.err').textContent = v ? '' : f[2]; if (!v) ok = false;
      });
      if (!ok) return;
      D.session.loggedIn = true; D.session.shopId = 'shop-1'; save();
      location.hash = '#/capture';
      setTimeout(function () { toast(shop().owner + ' 원장님, 로그인했습니다'); }, 50);
    });
  };

  // ================= 촬영·분석 =================
  function selectedPhoto() {
    var c = D.capture; return c.photos.filter(function (p) { return p.id === c.selected; })[0] || c.photos[c.photos.length - 1];
  }
  function marksSVG(photoKey) {
    var lm = DF.PHOTOS[photoKey].lm, s = '';
    var browY = (lm.brR.h[1] + lm.brL.h[1]) / 2, a = DF.analyze(photoKey);
    var lines = [[lm.hair, '상안부 ' + a.thirds[0] + '%'], [browY, '중안부 ' + a.thirds[1] + '%'], [lm.nose, '하안부 ' + a.thirds[2] + '%'], [lm.chin, '']];
    s += '<g stroke="#fff" stroke-width="2.4" stroke-dasharray="10 8" opacity=".9">';
    lines.forEach(function (l) { s += '<line x1="170" x2="770" y1="' + l[0] + '" y2="' + l[0] + '"/>'; });
    s += '<line x1="' + lm.cx + '" x2="' + lm.cx + '" y1="' + (lm.hair - 20) + '" y2="' + (lm.chin + 20) + '"/></g>';
    lines.slice(0, 3).forEach(function (l, i) {
      var y = (l[0] + lines[i + 1][0]) / 2;
      s += '<g><rect x="782" y="' + (y - 26) + '" width="206" height="52" rx="26" fill="rgba(33,37,41,.82)"/><text x="885" y="' + (y + 11) + '" text-anchor="middle" font-size="31" font-weight="600" fill="#fff" font-family="DemoKit Sans KR, system-ui, sans-serif">' + l[1] + '</text></g>';
    });
    var pts = [lm.brR.h, lm.brR.p, lm.brR.t, lm.brL.h, lm.brL.p, lm.brL.t, lm.eyeR, lm.eyeL, lm.lip.cR, lm.lip.cL, lm.lip.ut, lm.lip.lb, [lm.cx, lm.nose]];
    s += '<g>' + pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="7" fill="#fff" stroke="#F23B77" stroke-width="4"/>'; }).join('') + '</g>';
    s += '<path d="M' + lm.brR.h + 'L' + lm.brR.p + 'L' + lm.brR.t + 'M' + lm.brL.h + 'L' + lm.brL.p + 'L' + lm.brL.t + '" fill="none" stroke="#F23B77" stroke-width="2.5" opacity=".9"/>';
    return s;
  }
  function resultRows(tab, p) {
    var a = DF.analyze(p.photo), f1 = function (v) { return v.toFixed(1); };
    var shape = a.aspect < 1.2 ? '둥근형' : a.aspect < 1.33 ? '계란형' : '긴 얼굴형';
    if (tab === 'ratio') return [
      ['얼굴', IC.face, [['얼굴 삼분할 상·중·하', a.thirds.join(' : ') + ' %'], ['얼굴 가로 : 세로', '1 : ' + a.aspect.toFixed(2)], ['얼굴형 추정', shape], ['얼굴 기울기', f1(Math.abs(a.tilt)) + '°']]],
      ['눈', IC.eye, [['동공 간 거리', '62.0mm', '환산 기준'], ['입 너비 / 동공 간', (a.mouthW / 62).toFixed(2) + ' 배']]]
    ];
    if (tab === 'browlip') return [
      ['눈썹', IC.brow, [['눈썹 산 좌우 높이 차', f1(a.peakDiff) + 'mm', a.peakHigher + '이 높음'], ['눈썹 앞머리 간격', f1(a.headGap) + 'mm'], ['눈썹 길이 오른쪽', f1(a.browLen[0]) + 'mm'], ['눈썹 길이 왼쪽', f1(a.browLen[1]) + 'mm']]],
      ['입술', IC.lip, [['입술 상·하 두께비', '1 : ' + a.lipRatio.toFixed(1)], ['입꼬리 좌우 높이 차', f1(a.cornerDiff) + 'mm'], ['입 너비', f1(a.mouthW) + 'mm']]]
    ];
    return [
      ['사진', IC.cam, [['받은 시각', '오늘 ' + p.time], ['촬영 기기', '원장 휴대폰'], ['해상도', '1000 × 1200'], ['촬영 구분', p.kind]]],
      ['고객', IC.face, [['고객', customer(p.customerId).name], ['보관', '고객 케이스와 연결']]]
    ];
  }
  SCREENS.capture = function () {
    var c = D.capture, p = selectedPhoto(), busy = ui.receiving || ui.analyzing;
    var photos = c.photos.slice().reverse().slice(0, 5);
    var tabs = [['ratio', '얼굴 비율'], ['browlip', '눈썹·입술'], ['info', '촬영 정보']];
    var rows = resultRows(ui.resultTab, p);
    return '<div class="wrap"><div class="cols"><section aria-label="받은 사진">' +
      '<div class="photo cap-photo" data-testid="photo-panel">' + faceSVG(p.photo, '0 120 1000 821', ui.showMarks && !busy ? marksSVG(p.photo) : '', customer(p.customerId).name + ' 님 ' + p.kind + ' 사진') +
      '<span class="badge-on-photo">' + esc(customer(p.customerId).name) + ' · ' + esc(p.kind) + ' · ' + esc(p.time) + '</span>' +
      '<div class="photo-toggle pills"><button type="button" class="pill" id="marks-toggle" aria-pressed="' + ui.showMarks + '"><span>기준점</span></button></div>' +
      (busy ? '<div class="scan" aria-hidden="true"></div><div class="status" role="status">' + (ui.receiving ? '원장 휴대폰에서 사진 받는 중…' : '얼굴 비율 계산 중…') + '</div>' : '') +
      '</div>' +
      '<div class="cap-actions"><span class="recv-wrap" data-testid="receive-photo"><button type="button" class="btn btn-primary" data-testid="primary-action" id="receive"' + (busy ? ' aria-disabled="true"' : '') + '>' + (ui.receiving ? '<span class="spin" aria-hidden="true"></span>받는 중…' : IC.phone + '휴대폰에서 받기') + '</button></span>' +
      '<button type="button" class="btn btn-secondary" id="reanalyze"' + (busy ? ' aria-disabled="true"' : '') + '>다시 분석</button></div>' +
      '<div class="conn"><span><span class="dot" aria-hidden="true"></span>원장 휴대폰 · QR 연결됨</span><button type="button" class="linkbtn" id="qr-open">연결 정보</button></div>' +
      '<div class="thumbs-h">오늘 받은 사진 <span class="count">' + c.photos.length + '장</span></div>' +
      '<div class="thumbs">' + photos.map(function (ph) {
        return '<button type="button" class="thumb' + (ph.id === ui.newPhotoId ? ' is-new' : '') + '" data-photo-id="' + ph.id + '" aria-pressed="' + (ph.id === c.selected) + '" aria-label="' + esc(customer(ph.customerId).name + ' ' + ph.kind + ' ' + ph.time) + '"><span class="ti"><img src="' + DF.PHOTOS[ph.photo].src + '" alt=""></span><small><b>' + esc(customer(ph.customerId).name) + '</b><br>' + esc(ph.time) + '</small></button>';
      }).join('') + '</div></section>' +
      '<section aria-labelledby="t-cap"><h1 class="screen-title" id="t-cap" data-testid="screen-title">촬영·분석</h1>' +
      '<p class="screen-desc">휴대폰으로 찍은 사진을 받아 얼굴 비율을 계산합니다</p>' +
      '<div data-testid="analysis-result"><h2 class="result-h">분석 결과 <small>mm 환산: 동공 간 거리 62mm 가정</small></h2>' +
      '<div class="tabs big result-tabs" role="tablist">' + tabs.map(function (t) {
        return '<button type="button" role="tab" class="tab" data-testid="result-tab" data-rtab="' + t[0] + '" aria-selected="' + (ui.resultTab === t[0]) + '">' + t[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="parts" role="tabpanel">' + rows.map(function (r) {
        return '<div class="part"><div class="part-cell">' + r[1] + r[0] + '</div><div class="part-rows">' + r[2].map(function (x) {
          return '<div class="rrow"><span class="rl" data-testid="result-label">' + x[0] + '</span>' + (busy ? '<span class="sk" aria-hidden="true"></span>' : '<span class="rv num" data-testid="result-value">' + x[1] + (x[2] ? '<em>' + x[2] + '</em>' : '') + '</span>') + '</div>';
        }).join('') + '</div></div>';
      }).join('') + '</div></div>' + recoBox(p, busy) +
      '</section></div>' + foot() + '</div>';
  };
  function recoBox(p, busy) {
    var a = DF.analyze(p.photo), cu = customer(p.customerId);
    var low = a.peakHigher === '왼쪽' ? '오른쪽' : '왼쪽';
    var line1 = '눈썹 산 좌우 차 ' + a.peakDiff.toFixed(1) + 'mm — ' + (a.peakDiff > 0.5 ? '디자인 상담에서 ‘' + low + '’만 골라 높이를 맞춰 보세요' : '양쪽을 같은 값으로 조절해도 됩니다');
    var line2 = '얼굴형 ' + (a.aspect < 1.2 ? '둥근형' : a.aspect < 1.33 ? '계란형' : '긴 얼굴형') + ' · 입술 두께비 1 : ' + a.lipRatio.toFixed(1) + ' — ' + (a.lipRatio < 1.3 ? '아랫입술 볼륨을 살리는 그라데이션 추천' : '자연스러운 MLBB 추천');
    return '<div class="reco"><h3>상담 추천 <small>' + esc(cu.name) + ' 님 · 분석 결과 기준</small></h3>' +
      '<ul>' + (busy ? '<li>분석이 끝나면 추천이 표시됩니다</li><li>&nbsp;</li>' : '<li>' + esc(line1) + '</li><li>' + esc(line2) + '</li>') + '</ul>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="to-consult"' + (busy ? ' aria-disabled="true"' : '') + '>이 사진으로 디자인 상담 ' + IC.arrow + '</button></div>';
  }
  BIND.capture = function () {
    $('#to-consult').addEventListener('click', function () {
      if (ui.receiving || ui.analyzing) return;
      var p = selectedPhoto(), c = cur();
      if (c.customerId !== p.customerId || c.photo !== p.photo) {
        var n = DF.defaultConsult();
        ['browStyleId', 'lipStyleId', 'brow', 'lip', 'browColor', 'lipColor', 'side'].forEach(function (k) { n[k] = c[k]; });
        n.customerId = p.customerId; n.photo = p.photo; n.fromCase = '오늘 ' + p.time + ' ' + p.kind + ' 사진';
        D.consult.current = n; save();
      }
      ui.part = 'brow'; location.hash = '#/consult';
    });
    $('#marks-toggle').addEventListener('click', function () { ui.showMarks = !ui.showMarks; render('#marks-toggle'); });
    $$('[data-rtab]').forEach(function (b) { b.addEventListener('click', function () { ui.resultTab = b.getAttribute('data-rtab'); render('[data-rtab=' + ui.resultTab + ']'); }); });
    $$('[data-photo-id]').forEach(function (b) {
      b.addEventListener('click', function () { if (ui.receiving || ui.analyzing) return; D.capture.selected = b.getAttribute('data-photo-id'); save(); runAnalyze(); });
    });
    $('#receive').addEventListener('click', receive);
    $('#reanalyze').addEventListener('click', function () { if (!ui.receiving && !ui.analyzing) runAnalyze(); });
    $('#qr-open').addEventListener('click', openQR);
  };
  function receive() {
    if (ui.receiving || ui.analyzing) return;
    closeModal();
    ui.receiving = true; render('#receive');
    setTimeout(function () {
      var q = RECEIVE_QUEUE[D.capture.received % RECEIVE_QUEUE.length];
      var ph = { id: 'ph-' + Date.now(), photo: q.photo, customerId: q.customerId, time: DF.now(), kind: q.kind };
      D.capture.photos.push(ph); D.capture.selected = ph.id; D.capture.received++; save();
      ui.receiving = false; ui.newPhotoId = ph.id;
      runAnalyze();
    }, 1200);
  }
  function runAnalyze() {
    ui.analyzing = true; if (routeId() === 'capture') render('#receive');
    setTimeout(function () { ui.analyzing = false; if (routeId() === 'capture') render('#receive'); }, 700);
  }
  function qrSVG() {
    var s = '', n = 21, seedv = 7;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      var on;
      if (finder) { var fx = x > 13 ? x - 14 : x, fy = y > 13 ? y - 14 : y; on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5); }
      else { seedv = (seedv * 73 + 41) % 101; on = seedv % 3 === 0; }
      if (on) s += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
    }
    return '<svg viewBox="-1 -1 23 23" role="img" aria-label="연결용 QR(샘플)"><rect x="-1" y="-1" width="23" height="23" fill="#fff"/><g fill="#212529">' + s + '</g></svg>';
  }
  function openQR() {
    modal('<h2 id="modal-h">휴대폰 연결 정보</h2><div class="qr">' + qrSVG() + '<div><p>원장 휴대폰의 DAON FACE 카메라에서 이 QR을 비추면 태블릿과 연결됩니다.</p><p class="note">연결된 기기: 원장 휴대폰 · 같은 매장 Wi-Fi<br>이 데모는 샘플 사진을 받습니다.</p></div></div>' +
      '<div class="acts"><button type="button" class="btn btn-quiet btn-sm" id="m-close">닫기</button><button type="button" class="btn btn-primary btn-sm" id="m-recv">샘플 사진 받기</button></div>', function (b) {
      b.querySelector('#m-close').addEventListener('click', closeModal);
      b.querySelector('#m-recv').addEventListener('click', function () { closeModal(); receive(); });
    });
  }

  // ================= 디자인 상담 =================
  function sideKeys() { var s = cur().side; return s === 'left' ? ['L'] : s === 'right' ? ['R'] : ['R', 'L']; }
  function adjVal(key) {
    var c = cur(), part = c[ui.part], ks = sideKeys();
    return Math.round(ks.reduce(function (s, k) { return s + Number(part[k][key]); }, 0) / ks.length);
  }
  function consultOverlay() {
    var c = cur(), outline = c.side === 'left' ? 'L' : c.side === 'right' ? 'R' : null;
    return DF.overlaySVG(c.photo, c, D.styles, { outlineSide: outline, brow: true, lip: true });
  }
  function consultPhotoInner() {
    var c = cur(), mode = c.mode;
    var clip = mode === 'split' ? '<clipPath id="splitclip"><rect x="' + ui.splitX + '" y="0" width="' + (1000 - ui.splitX) + '" height="1200"/></clipPath>' : '';
    return '<defs>' + clip + '</defs><g id="ov" class="ov-fade" style="opacity:' + (mode === 'before' ? 0 : 1) + '"' + (mode === 'split' ? ' clip-path="url(#splitclip)"' : '') + '>' + consultOverlay() + '</g>';
  }
  function updateOverlay() {
    var svg = $('.con-photo svg.face'); if (!svg) return;
    var old = svg.querySelector('#ov'), defs = svg.querySelector('defs');
    var tmp = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    tmp.innerHTML = consultPhotoInner();
    var nd = tmp.querySelector('defs'), ng = tmp.querySelector('#ov');
    if (defs && nd) svg.replaceChild(nd, defs);
    if (old && ng) svg.replaceChild(ng, old);
  }
  function photoTimeLabel() {
    var c = cur(); return c.fromCase ? c.fromCase : '오늘 14:02 촬영본';
  }
  SCREENS.consult = function () {
    var c = cur(), part = ui.part, list = myStyles(part), cu = customer(c.customerId);
    var selId = part === 'brow' ? c.browStyleId : c.lipStyleId;
    var colors = part === 'brow' ? DF.BROW_COLORS : DF.LIP_COLORS, colorNow = part === 'brow' ? c.browColor : c.lipColor;
    var cname = (colors.filter(function (x) { return x.hex.toLowerCase() === String(colorNow).toLowerCase(); })[0] || { name: '스타일 색' }).name;
    var labels = part === 'brow' ? ['굵기', '높이', '길이'] : ['볼륨', '입꼬리', '폭'];
    var split = c.mode === 'split';
    return '<div class="wrap"><div class="cols"><section aria-label="고객 사진">' +
      '<div class="photo con-photo" data-testid="photo-panel" id="con-photo">' + faceSVG(c.photo, '0 0 1000 1200', consultPhotoInner(), cu.name + ' 님 사진과 디자인') +
      (split ? '<span class="split-tag" style="left:12px">비포</span><span class="split-tag" style="right:12px">애프터</span><div class="split-line" id="split-line" role="slider" tabindex="0" aria-label="비포·애프터 나누는 선" aria-valuemin="10" aria-valuemax="90" aria-valuenow="' + Math.round(ui.splitX / 10) + '" style="left:' + (ui.splitX / 1000 * 100) + '%"><span aria-hidden="true">◀▶</span></div>' : '<span class="badge-on-photo">' + (c.mode === 'before' ? '비포 · 원본' : '애프터 · 디자인 적용') + '</span>') +
      '</div>' +
      '<div class="ba"><div class="seg" role="group" aria-label="비교 보기">' + [['before', '비포'], ['after', '애프터'], ['split', '나란히']].map(function (m) {
        return '<button type="button" data-testid="ba-mode" data-mode="' + m[0] + '" aria-pressed="' + (c.mode === m[0]) + '">' + m[1] + '</button>';
      }).join('') + '</div></div></section>' +
      '<section aria-labelledby="t-con"><h1 class="screen-title" id="t-con" data-testid="screen-title">디자인 상담</h1>' +
      '<p class="screen-desc">고객 <b>' + esc(cu.name) + '</b> · ' + esc(photoTimeLabel()) + '에 디자인을 입혀 봅니다</p>' +
      '<div class="tabs con-tabs" role="tablist" aria-label="시술 부위">' +
      '<button type="button" role="tab" class="tab" data-testid="part-tab" data-part="brow" aria-selected="' + (part === 'brow') + '">눈썹</button>' +
      '<button type="button" role="tab" class="tab" data-testid="part-tab" data-part="lip" aria-selected="' + (part === 'lip') + '">입술</button>' +
      '<a class="tab-side" href="#/3d">3D로 보기 ' + IC.arrow + '</a></div>' +
      '<div class="tiles" role="group" aria-label="' + (part === 'brow' ? '눈썹' : '입술') + ' 스타일 — ' + esc(shop().owner) + ' 원장 라이브러리">' + (list.length ? list.map(function (s) {
        var on = s.id === selId;
        return '<button type="button" class="tile" data-testid="style-tile" data-style-id="' + esc(s.id) + '" data-part="' + s.part + '" aria-pressed="' + on + '">' +
          '<span class="tile-box" data-testid="tile-box">' + DF.styleIcon(s) + (on ? '<span class="sel-mark" data-testid="selected-mark">' + IC.check + '</span>' : '') + (s.isNew ? '<span class="new-dot">NEW</span>' : '') + '</span>' +
          '<span class="tl">' + esc(s.name) + '</span></button>';
      }).join('') : '<p class="note">이 원장 라이브러리에 ' + (part === 'brow' ? '눈썹' : '입술') + ' 스타일이 없습니다. 본사 콘솔에서 추가하세요.</p>') + '</div>' +
      '<div class="side-row"><div class="pills" role="group" aria-label="적용 범위">' + [['left', '왼쪽'], ['both', '양쪽'], ['right', '오른쪽']].map(function (s) {
        return '<button type="button" class="pill" data-testid="side-pill" data-side="' + s[0] + '" aria-pressed="' + (c.side === s[0]) + '"><span>' + s[1] + '</span></button>';
      }).join('') + '</div><span class="hint">좌우는 고객 기준 · 고른 쪽은 점선 표시</span></div>' +
      '<div class="sliders">' + [['thickness', 'adjust-thickness'], ['arch', 'adjust-arch'], ['length', 'adjust-length']].map(function (k, i) {
        var v = adjVal(k[0]);
        return '<div class="srow"><label for="' + k[1] + '">' + labels[i] + '</label><input type="range" id="' + k[1] + '" data-testid="' + k[1] + '" data-key="' + k[0] + '" min="0" max="100" step="1" value="' + v + '" style="--p:' + v + '%"><output class="num" for="' + k[1] + '">' + v + '</output></div>';
      }).join('') + '</div>' +
      '<div class="colors" role="radiogroup" aria-label="색"><span class="cl">색</span>' + colors.map(function (x) {
        var on = x.hex.toLowerCase() === String(colorNow).toLowerCase();
        return '<button type="button" class="sw" role="radio" data-color="' + x.hex + '" aria-checked="' + on + '" aria-label="' + x.name + '" title="' + x.name + '"><i style="background:' + x.hex + '"></i></button>';
      }).join('') + '<span class="cname" id="cname">' + esc(cname) + '</span></div>' +
      '<div class="save-row"><span class="save-wrap" data-testid="consult-save"><button type="button" class="btn btn-primary" data-testid="primary-action" id="consult-save">상담 저장</button></span>' +
      '<span class="meta" id="saved-meta">' + (c.savedAt ? '마지막 저장 ' + esc(c.savedAt) : esc(cu.name) + ' 님 고객 케이스에 저장됩니다') + '</span></div>' +
      '</section></div>' + foot() + '</div>';
  };
  BIND.consult = function () {
    var c = cur();
    $$('[data-testid=part-tab]').forEach(function (b) { b.addEventListener('click', function () { ui.part = b.getAttribute('data-part'); render('[data-testid=part-tab][data-part=' + ui.part + ']'); }); });
    $$('[data-testid=style-tile]').forEach(function (b) {
      b.addEventListener('click', function () {
        var s = DF.findStyle(D.styles, b.getAttribute('data-style-id')); if (!s) return;
        var a = { thickness: s.thickness, arch: s.arch, length: s.length };
        if (s.part === 'brow') { c.browStyleId = s.id; c.browColor = s.color; c.brow = { R: clone(a), L: clone(a) }; }
        else { c.lipStyleId = s.id; c.lipColor = s.color; c.lip = { R: clone(a), L: clone(a) }; }
        if (c.mode === 'before') c.mode = 'after';
        save(); render('[data-testid=style-tile][data-style-id="' + s.id + '"]');
      });
    });
    $$('[data-testid=side-pill]').forEach(function (b) { b.addEventListener('click', function () { c.side = b.getAttribute('data-side'); save(); render('[data-testid=side-pill][data-side=' + c.side + ']'); }); });
    $$('.sliders input[type=range]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var key = inp.getAttribute('data-key'), v = Number(inp.value);
        sideKeys().forEach(function (k) { c[ui.part][k][key] = v; });
        inp.style.setProperty('--p', v + '%'); inp.nextElementSibling.textContent = v;
        if (c.mode === 'before') { c.mode = 'after'; save(); render('#' + inp.id); return; }
        updateOverlay();
      });
      inp.addEventListener('change', save);
    });
    $$('.sw').forEach(function (b) {
      b.addEventListener('click', function () {
        if (ui.part === 'brow') c.browColor = b.getAttribute('data-color'); else c.lipColor = b.getAttribute('data-color');
        if (c.mode === 'before') c.mode = 'after';
        save(); render('.sw[data-color="' + b.getAttribute('data-color') + '"]');
      });
    });
    $$('[data-testid=ba-mode]').forEach(function (b) { b.addEventListener('click', function () { c.mode = b.getAttribute('data-mode'); save(); render('[data-testid=ba-mode][data-mode=' + c.mode + ']'); }); });
    var line = $('#split-line');
    if (line) {
      var panel = $('#con-photo'), drag = false;
      var setX = function (clientX) {
        var r = panel.getBoundingClientRect(); var x = Math.max(0.1, Math.min(0.9, (clientX - r.left) / r.width));
        ui.splitX = Math.round(x * 1000); line.style.left = (x * 100) + '%'; line.setAttribute('aria-valuenow', Math.round(x * 100)); updateOverlay();
      };
      line.addEventListener('pointerdown', function (e) { drag = true; line.setPointerCapture(e.pointerId); });
      line.addEventListener('pointermove', function (e) { if (drag) setX(e.clientX); });
      line.addEventListener('pointerup', function () { drag = false; });
      line.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault();
        ui.splitX = Math.max(100, Math.min(900, ui.splitX + (e.key === 'ArrowLeft' ? -50 : 50)));
        line.style.left = (ui.splitX / 10) + '%'; line.setAttribute('aria-valuenow', Math.round(ui.splitX / 10)); updateOverlay();
      });
    }
    $('#consult-save').addEventListener('click', saveConsult);
  };
  function saveConsult() {
    var c = cur(), cu = customer(c.customerId);
    c.savedAt = DF.now();
    var design = clone(c); delete design.savedAt; delete design.fromCase;
    var memo = '디자인 상담 저장 — 눈썹 ' + styleName(c.browStyleId) + (c.lipStyleId ? ' · 입술 ' + styleName(c.lipStyleId) : '');
    var cs = { id: 'case-' + Date.now(), customerId: c.customerId, date: DF.today(), time: c.savedAt, browStyleId: c.browStyleId, lipStyleId: c.lipStyleId, design: design, status: 'consult', memo: memo, isNew: true };
    D.cases.unshift(cs); ui.caseId = cs.id; save();
    var meta = $('#saved-meta'); if (meta) meta.textContent = '마지막 저장 ' + c.savedAt;
    toast(cu.name + ' 님 케이스에 저장했습니다');
  }

  // ================= 3D 보기 =================
  function dirLabel(a) { return a === 0 ? '정면' : a < 0 ? '왼쪽으로 돌림' : '오른쪽으로 돌림'; }
  SCREENS.view3d = function () {
    var c = cur(), bs = DF.findStyle(D.styles, c.browStyleId), ls = DF.findStyle(D.styles, c.lipStyleId), a = ui.angle;
    function dtile(kind, st, label) {
      if (!st) return '<a class="dtile" href="#/consult" data-testid="design-tile" data-kind="' + kind + '"><span class="db">' + (kind === 'brow' ? IC.brow : IC.lip) + '</span><span class="dl">' + label + '</span><span class="ds">선택 안 함 · 고르기 ' + '</span></a>';
      var on = ui.v3show[kind];
      return '<button type="button" class="dtile" data-testid="design-tile" data-kind="' + kind + '" aria-pressed="' + on + '"><span class="db">' + DF.styleIcon(st) + (on ? '<span class="sel-mark">' + IC.check + '</span>' : '<span class="off">숨김</span>') + '</span><span class="dl">' + label + ' ' + IC.chev + '</span><span class="ds">' + esc(st.name) + '</span></button>';
    }
    return '<div class="wrap"><div class="v3"><section aria-labelledby="t-3d">' +
      '<h1 class="v3-title" id="t-3d" data-testid="screen-title">3D 보기</h1>' +
      '<p class="v3-desc">좌우 45°까지 돌려 디자인을 확인합니다</p>' +
      '<div class="angle-box"><span class="lbl">현재 각도</span><span class="angle-value num" data-testid="angle-value" id="angle-value">' + Math.abs(a) + '°</span><span class="angle-dir" id="angle-dir">' + dirLabel(a) + '</span></div>' +
      '<div class="quick" role="group" aria-label="각도 바로가기">' + [[-45, '좌 45°'], [0, '정면'], [45, '우 45°']].map(function (q) {
        return '<button type="button" data-angle="' + q[0] + '" data-label="' + q[1] + '" aria-pressed="' + (a === q[0]) + '">' + q[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="snaps-h">각도별 비교 <small>누르면 그 각도로 돌립니다</small></div><div class="snaps">' + [[-45, '좌 45°'], [0, '정면'], [45, '우 45°']].map(function (q) {
        return '<button type="button" class="snap" data-snap="' + q[0] + '" aria-pressed="' + (a === q[0]) + '" aria-label="' + q[1] + '로 돌리기"><span class="si"></span><small>' + q[1] + '</small></button>';
      }).join('') + '</div>' +
      '</section>' +
      '<section aria-label="3D 얼굴"><div class="stage"><div class="ring" aria-hidden="true"></div>' +
      '<div class="face3d" data-testid="face3d" id="face3d" role="img" aria-label="3D 얼굴 모델 — 끌어서 좌우로 돌리기"></div>' +
      '</div>' +
      '<div class="angle-row"><span>-45°</span><input type="range" data-testid="angle-slider" id="angle-slider" min="-45" max="45" step="1" value="' + a + '" aria-label="회전 각도" style="--p:' + ((a + 45) / 90 * 100) + '%"><span>45°</span></div><p class="stage-hint">얼굴을 좌우로 끌거나 막대를 움직여 돌려 보세요</p></section>' +
      '<section class="v3-side" aria-label="적용 디자인"><div class="cat-h">적용 디자인</div><div class="dtiles">' + dtile('brow', bs, '눈썹') + dtile('lip', ls, '입술') + '</div>' +
      '<p class="note">디자인 상담에서 고른 스타일이 모델 위에 함께 돕니다. 얼굴 모델은 범용 샘플입니다.</p>' +
      '<div class="v3sum-h">적용 값</div><dl class="v3sum" data-testid="v3-summary"><dt>고객</dt><dd>' + esc(customer(c.customerId).name) + ' 님</dd>' +
      '<dt>눈썹</dt><dd>' + (bs ? esc(bs.name) + '<br><small>' + esc(colorName(DF.BROW_COLORS, c.browColor)) + '<br>굵기 ' + c.brow.R.thickness + ' · 높이 ' + c.brow.R.arch + ' · 길이 ' + c.brow.R.length + '</small>' : '선택 안 함') + '</dd>' +
      '<dt>입술</dt><dd>' + (ls ? esc(ls.name) + '<br><small>' + esc(colorName(DF.LIP_COLORS, c.lipColor)) + '<br>볼륨 ' + c.lip.R.thickness + ' · 입꼬리 ' + c.lip.R.arch + '</small>' : '선택 안 함') + '</dd>' +
      '<dt>저장</dt><dd>' + (c.savedAt ? '오늘 ' + esc(c.savedAt) : '저장 전') + '</dd></dl>' +
      '<a class="btn btn-secondary btn-sm v3-edit" href="#/consult">디자인 상담에서 바꾸기</a></section></div>' +
      foot('3D 얼굴 모델: Lee Perry-Smith, Infinite-Realities, CC BY 3.0') + '</div>';
  };
  function setAngle(a, from) {
    a = Math.max(-45, Math.min(45, Math.round(a))); ui.angle = a;
    var v = $('#angle-value'); if (v) v.textContent = Math.abs(a) + '°';
    var d = $('#angle-dir'); if (d) d.textContent = dirLabel(a);
    var s = $('#angle-slider'); if (s && from !== 'slider') { s.value = a; } if (s) s.style.setProperty('--p', ((a + 45) / 90 * 100) + '%');
    $$('.quick button').forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-angle')) === a)); });
    $$('[data-snap]').forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-snap')) === a)); });
    if (view3d && from !== '3d') view3d.setAngle(a);
  }
  function colorName(list, hex) { var x = list.filter(function (c) { return c.hex.toLowerCase() === String(hex).toLowerCase(); })[0]; return x ? x.name : '스타일 색'; }
  function fillSnaps(ctrl) {
    if (routeId() !== 'view3d') return;
    var imgs = ctrl.snapshots([-45, 0, 45], 180);
    $$('[data-snap]').forEach(function (b, i) { var si = b.querySelector('.si'); if (si && imgs[i]) si.innerHTML = '<img src="' + imgs[i] + '" alt="">'; });
  }
  BIND.view3d = function () {
    var el = $('#face3d');
    $$('[data-snap]').forEach(function (b) { b.addEventListener('click', function () { setAngle(Number(b.getAttribute('data-snap'))); }); });
    $('#angle-slider').addEventListener('input', function (e) { setAngle(Number(e.target.value), 'slider'); });
    $$('.quick button').forEach(function (b) { b.addEventListener('click', function () { setAngle(Number(b.getAttribute('data-angle'))); }); });
    $$('button.dtile').forEach(function (b) {
      b.addEventListener('click', function () { var k = b.getAttribute('data-kind'); ui.v3show[k] = !ui.v3show[k]; render('button.dtile[data-kind=' + k + ']'); });
    });
    var opts = { angle: ui.angle, design: cur(), styles: D.styles, show: ui.v3show, onAngle: function (a) { setAngle(a, '3d'); }, onReady: fillSnaps, fallbackPhoto: DF.PHOTOS[cur().photo].src };
    if (view3d) { view3d.dispose(); view3d = null; }
    var mountNow = function (mod) { if (routeId() !== 'view3d' || !document.body.contains(el)) return; view3d = mod.mount(el, opts); };
    if (window.__view3dMod) mountNow(window.__view3dMod);
    else {
      el.innerHTML = '<canvas width="417" height="417" aria-hidden="true"></canvas><div class="loading">3D 모델 불러오는 중…</div>';
      if (!view3dLoading) view3dLoading = import('./view3d.js').then(function (m) { window.__view3dMod = m; return m; });
      view3dLoading.then(mountNow).catch(function () {
        el.innerHTML = '<div class="fallback"><p>이 기기에서는 3D를 표시할 수 없습니다</p></div>';
      });
    }
  };

  // ================= 시술 가이드 =================
  function guideState() { if (!D.guide) D.guide = { last: null }; return D.guide; }
  function guideOverlay(res, base) {
    var lm = DF.PHOTOS.midway.lm, s = '', cx = lm.cx;
    s += '<line x1="' + cx + '" x2="' + cx + '" y1="230" y2="900" stroke="#fff" stroke-width="3" stroke-dasharray="12 8"/>';
    s += '<text x="' + (cx + 10) + '" y="258" font-size="30" fill="#fff" font-weight="700" font-family="DemoKit Sans KR, system-ui, sans-serif" stroke="rgba(0,0,0,.35)" stroke-width="3" paint-order="stroke">중심선</text>';
    var yR = lm.brR.p[1], yL = lm.brL.p[1];
    s += '<line x1="200" x2="800" y1="' + yR + '" y2="' + yR + '" stroke="#5BC0FF" stroke-width="3"/>';
    s += '<line x1="200" x2="800" y1="' + yL + '" y2="' + yL + '" stroke="#FFD24A" stroke-width="3"/>';
    var target = base === 'R' ? yR : base === 'L' ? yL : (yR + yL) / 2;
    s += '<line x1="200" x2="800" y1="' + target + '" y2="' + target + '" stroke="#F23B77" stroke-width="3" stroke-dasharray="6 6"/>';
    [lm.brR, lm.brL].forEach(function (b, i) {
      var col = i === 0 ? '#5BC0FF' : '#FFD24A';
      [b.h, b.p, b.t].forEach(function (p) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="8" fill="#fff" stroke="' + col + '" stroke-width="4"/>'; });
      s += '<line x1="' + b.h[0] + '" x2="' + cx + '" y1="' + (b.h[1] + 30) + '" y2="' + (b.h[1] + 30) + '" stroke="' + col + '" stroke-width="3"/>';
    });
    var pk = res.rows[0];
    s += '<g font-family="DemoKit Sans KR, system-ui, sans-serif" font-size="30" font-weight="700"><rect x="770" y="' + (Math.min(yR, yL) - 60) + '" width="220" height="50" rx="25" fill="rgba(33,37,41,.82)"/><text x="880" y="' + (Math.min(yR, yL) - 24) + '" text-anchor="middle" fill="#fff">산 차 ' + pk.diff.toFixed(1) + 'mm</text></g>';
    s += '<g font-family="DemoKit Sans KR, system-ui, sans-serif" font-size="30" font-weight="700"><rect x="10" y="' + (yR - 25) + '" width="186" height="50" rx="25" fill="rgba(33,37,41,.82)"/><text x="103" y="' + (yR + 11) + '" text-anchor="middle" fill="#5BC0FF">오른쪽 산</text>' +
      '<rect x="10" y="' + (yL - 81) + '" width="186" height="50" rx="25" fill="rgba(33,37,41,.82)"/><text x="103" y="' + (yL - 45) + '" text-anchor="middle" fill="#FFD24A">왼쪽 산</text></g>';
    return s;
  }
  SCREENS.guide = function () {
    var g = guideState(), base = g.base || 'avg', res = g.last ? DF.symmetry('midway', base) : null, busy = ui.guideBusy;
    var rows = res ? res.rows.filter(function (r) { return r.kind === ui.guideTab; }) : [];
    function adjTxt(v) { if (Math.abs(v) < 0.005) return '유지'; return (v > 0 ? '+' : '−') + String(Math.round(Math.abs(v) * 100) / 100) + 'mm'; }
    var table = res && !busy ? '<div data-testid="sym-result" id="sym-result"><table class="symt"><thead><tr><th>항목</th><th class="r">오른쪽</th><th class="r">왼쪽</th><th class="r">차이</th><th>판정</th><th class="r">권장 조정(오/왼)</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>' + r.label + '</td><td class="r num">' + r.R.toFixed(1) + '</td><td class="r num">' + r.L.toFixed(1) + '</td><td class="r num">' + r.diff.toFixed(1) + 'mm</td><td>' +
          (r.ok ? '<span class="verdict ok"><i aria-hidden="true">✓</i>기준 이내</span>' : '<span class="verdict bad"><i aria-hidden="true">!</i>조정 필요</span>') +
          '</td><td class="r num">' + adjTxt(r.adjR) + ' / ' + adjTxt(r.adjL) + '</td></tr>';
      }).join('') + '</tbody></table><p class="sym-sum">' + esc(res.summary) + '</p><p class="note">단위 mm · ' + (ui.guideTab === 'height' ? '높이는 두 동공을 잇는 수평선에서 위로 잰 값' : '거리는 얼굴 중심선 기준') + ' · 동공 간 거리 62mm 가정 · 계산 ' + esc(g.last.time) + '</p></div>'
      : '<div class="sym-empty">' + (busy ? '<span>좌우 기준점을 찾고 계산하는 중…</span>' : '<b style="color:#212529">아직 계산하지 않았습니다</b><span>[계산하기]를 누르면 좌우 대칭과 높낮이 결과가 표시됩니다</span>') + '</div>';
    return '<div class="wrap"><div class="cols"><section aria-label="시술 중 사진">' +
      '<div class="photo con-photo" data-testid="photo-panel">' + faceSVG('midway', '0 0 1000 1200', res && !busy ? guideOverlay(res, base) : '', '시술 중 정면 사진') +
      '<span class="badge-on-photo">시술 중 촬영본 · ' + esc(g.photoTime || '14:40') + '</span>' + (busy ? '<div class="scan" aria-hidden="true"></div>' : '') + '</div>' +
      '<p class="note">파랑 = 오른쪽 · 노랑 = 왼쪽 · 분홍 점선 = 맞출 기준 높이 (고객 기준 좌우)</p></section>' +
      '<section aria-labelledby="t-guide"><h1 class="screen-title" id="t-guide" data-testid="screen-title">시술 가이드</h1>' +
      '<p class="screen-desc">시술 중 사진으로 좌우 대칭과 높낮이를 계산합니다</p>' +
      '<div class="tabs g-tabs" role="tablist"><button type="button" role="tab" class="tab" data-gtab="sym" aria-selected="' + (ui.guideTab === 'sym') + '">대칭</button><button type="button" role="tab" class="tab" data-gtab="height" aria-selected="' + (ui.guideTab === 'height') + '">높낮이</button></div>' +
      '<div class="g-base"><div class="pills" role="group" aria-label="맞출 기준" data-testid="guide-base">' + [['R', '오른쪽 기준'], ['avg', '평균'], ['L', '왼쪽 기준']].map(function (b) {
        return '<button type="button" class="pill" data-base="' + b[0] + '" aria-pressed="' + (base === b[0]) + '"><span>' + b[1] + '</span></button>';
      }).join('') + '</div><span class="hint">기준 이내: 1.0mm (길이 1.5mm)</span></div>' +
      '<div class="symbox">' + table + '</div>' +
      '<div class="g-actions"><button type="button" class="btn btn-secondary" id="g-recv">' + IC.phone + '시술 중 사진 받기</button><button type="button" class="btn btn-primary" data-testid="guide-run" id="guide-run"' + (busy ? ' aria-disabled="true"' : '') + '>' + (busy ? '<span class="spin" aria-hidden="true"></span>계산 중…' : '계산하기') + '</button></div>' +
      '<div class="refs"><h3>참고 가이드 <span class="count">본사 제공 ' + D.guides.length + '건</span></h3><ul>' + D.guides.map(function (gd) {
        return '<li><button type="button" data-guide="' + esc(gd.id) + '"><span>' + esc(gd.title) + '</span><small>' + (gd.part === 'lip' ? '입술' : '눈썹') + ' · ' + esc(gd.date) + ' ' + IC.chev + '</small></button></li>';
      }).join('') + '</ul></div></section></div>' + foot() + '</div>';
  };
  BIND.guide = function () {
    var g = guideState();
    $$('[data-gtab]').forEach(function (b) { b.addEventListener('click', function () { ui.guideTab = b.getAttribute('data-gtab'); render('[data-gtab=' + ui.guideTab + ']'); }); });
    $$('[data-base]').forEach(function (b) { b.addEventListener('click', function () { g.base = b.getAttribute('data-base'); save(); render('[data-base=' + g.base + ']'); }); });
    $('#guide-run').addEventListener('click', function () {
      if (ui.guideBusy) return; ui.guideBusy = true; render('#guide-run');
      setTimeout(function () { ui.guideBusy = false; g.last = { time: DF.now() }; save(); if (routeId() === 'guide') render('#guide-run'); }, 600);
    });
    $('#g-recv').addEventListener('click', function () {
      if (ui.guideBusy) return; ui.guideBusy = true; g.last = null; render('#g-recv');
      setTimeout(function () { ui.guideBusy = false; g.photoTime = DF.now(); save(); if (routeId() === 'guide') { render('#g-recv'); toast('시술 중 사진을 받았습니다 — [계산하기]를 누르세요'); } }, 1000);
    });
    $$('[data-guide]').forEach(function (b) {
      b.addEventListener('click', function () {
        var gd = D.guides.filter(function (x) { return x.id === b.getAttribute('data-guide'); })[0]; if (!gd) return;
        modal('<h2 id="modal-h">' + esc(gd.title) + '</h2><p class="note">' + (gd.part === 'lip' ? '입술' : '눈썹') + ' · 본사 등록 ' + esc(gd.date) + (gd.file ? ' · ' + esc(gd.file) : '') + '</p><p>' + esc(gd.desc) + '</p><div class="acts"><button type="button" class="btn btn-primary btn-sm" id="m-close">닫기</button></div>', function (m) {
          m.querySelector('#m-close').addEventListener('click', closeModal);
        });
      });
    });
  };

  // ================= 고객 케이스 =================
  function filteredCases() {
    var q = ui.caseQuery.trim();
    return D.cases.filter(function (cs) {
      if (ui.caseFilter !== 'all' && cs.status !== ui.caseFilter) return false;
      if (q && customer(cs.customerId).name.indexOf(q) < 0) return false;
      return true;
    });
  }
  function caseDesign(cs) {
    var d = cs.design ? clone(cs.design) : DF.defaultConsult();
    d.browStyleId = cs.browStyleId; d.lipStyleId = cs.lipStyleId; return d;
  }
  SCREENS.cases = function () {
    var list = filteredCases();
    if (!ui.caseId || !D.cases.some(function (c) { return c.id === ui.caseId; })) ui.caseId = D.cases[0] && D.cases[0].id;
    var sel = D.cases.filter(function (c) { return c.id === ui.caseId; })[0];
    var detail = '';
    if (sel) {
      var cu = customer(sel.customerId), pk = cu.photo, d = caseDesign(sel);
      detail = '<div class="pair"><div class="photo">' + faceSVG(pk, '0 0 1000 1200', '', cu.name + ' 비포') + '<span class="badge-on-photo">비포</span></div>' +
        '<div class="photo">' + faceSVG(pk, '0 0 1000 1200', DF.overlaySVG(pk, d, D.styles, {}), cu.name + ' 애프터') + '<span class="badge-on-photo">애프터</span></div></div>' +
        '<h2>' + esc(cu.name) + ' 님 <span class="badge ' + sel.status + '">' + (sel.status === 'done' ? '시술 완료' : '상담') + '</span></h2>' +
        '<dl><dt>날짜</dt><dd class="num">' + esc(sel.date) + (sel.time ? ' ' + esc(sel.time) : '') + '</dd><dt>눈썹</dt><dd>' + esc(styleName(sel.browStyleId)) + '</dd><dt>입술</dt><dd>' + esc(styleName(sel.lipStyleId)) + '</dd><dt>메모</dt><dd>' + esc(sel.memo || '') + '</dd></dl>' +
        '<div class="acts"><button type="button" class="btn btn-secondary" id="reopen">상담 다시 열기</button>' +
        (sel.status === 'consult' ? '<button type="button" class="btn btn-quiet" id="mark-done">시술 완료로 표시</button>' : '') + '</div>';
    }
    var rowsHtml = list.length ? list.map(function (cs) {
      var cu = customer(cs.customerId);
      return '<button type="button" class="case-row" data-testid="case-row" data-case-id="' + esc(cs.id) + '" aria-current="' + (cs.id === ui.caseId) + '">' +
        '<span class="ct"><img src="' + DF.PHOTOS[cu.photo].src + '" alt=""></span><span><span class="cn">' + esc(cu.name) + '</span><span class="cm num">' + esc(cs.date) + ' · ' + esc([cs.browStyleId ? styleName(cs.browStyleId) : '', cs.lipStyleId ? styleName(cs.lipStyleId) : ''].filter(Boolean).join(' + ') || '디자인 없음') + '</span></span>' +
        '<span>' + (cs.isNew ? '<span class="badge new">새로 저장</span> ' : '') + '<span class="badge ' + cs.status + '">' + (cs.status === 'done' ? '시술 완료' : '상담') + '</span></span></button>';
    }).join('') : '<div class="empty"><span>‘' + esc(ui.caseQuery) + '’ 고객 케이스가 없습니다</span><button type="button" class="btn btn-quiet btn-sm" id="clear-q">검색 지우기</button></div>';
    return '<div class="wrap"><div class="cols"><section class="case-detail" aria-label="케이스 상세">' + detail + '</section>' +
      '<section aria-labelledby="t-cases"><div class="list-head"><div><h1 class="screen-title" id="t-cases" data-testid="screen-title">고객 케이스</h1>' +
      '<p class="screen-desc">상담·시술 기록을 비포/애프터로 다시 봅니다</p></div>' +
      '<button type="button" class="btn btn-primary" data-testid="primary-action" id="new-case">새 케이스</button></div>' +
      '<div class="searchrow"><label class="search">' + IC.search + '<span class="sr-only">고객 이름 검색</span><input id="case-q" type="search" placeholder="고객 이름 검색" value="' + esc(ui.caseQuery) + '"></label>' +
      '<div class="pills" role="group" aria-label="상태">' + [['all', '전체'], ['consult', '상담'], ['done', '시술 완료']].map(function (f) {
        return '<button type="button" class="pill" data-filter="' + f[0] + '" aria-pressed="' + (ui.caseFilter === f[0]) + '"><span>' + f[1] + '</span></button>';
      }).join('') + '</div></div>' +
      '<div class="rows" id="case-rows">' + rowsHtml + '</div><p class="note">총 ' + D.cases.length + '건 · 표시 ' + list.length + '건</p></section></div>' + foot() + '</div>';
  };
  BIND.cases = function () {
    $$('[data-case-id]').forEach(function (b) { b.addEventListener('click', function () { ui.caseId = b.getAttribute('data-case-id'); render('[data-case-id="' + ui.caseId + '"]'); }); });
    $$('[data-filter]').forEach(function (b) { b.addEventListener('click', function () { ui.caseFilter = b.getAttribute('data-filter'); render('[data-filter=' + ui.caseFilter + ']'); }); });
    var q = $('#case-q');
    q.addEventListener('input', function () { ui.caseQuery = q.value; var pos = q.selectionStart; render('#case-q'); var nq = $('#case-q'); try { nq.setSelectionRange(pos, pos); } catch (e) { } });
    var cl = $('#clear-q'); if (cl) cl.addEventListener('click', function () { ui.caseQuery = ''; render('#case-q'); });
    var ro = $('#reopen');
    if (ro) ro.addEventListener('click', function () {
      var cs = D.cases.filter(function (c) { return c.id === ui.caseId; })[0]; if (!cs) return;
      var d = caseDesign(cs), cu = customer(cs.customerId);
      d.customerId = cs.customerId; d.photo = cu.photo; d.savedAt = null; d.fromCase = cs.date + ' 케이스'; d.mode = 'after';
      if (!d.brow) d.brow = DF.defaultConsult().brow; if (!d.lip) d.lip = DF.defaultConsult().lip;
      D.consult.current = d; save(); ui.part = 'brow';
      location.hash = '#/consult';
      setTimeout(function () { toast(cu.name + ' 님 ' + cs.date + ' 케이스를 상담 화면에 불러왔습니다'); }, 30);
    });
    var md = $('#mark-done');
    if (md) md.addEventListener('click', function () {
      var cs = D.cases.filter(function (c) { return c.id === ui.caseId; })[0]; if (!cs) return;
      cs.status = 'done'; save(); render('#reopen'); toast(customer(cs.customerId).name + ' 님 케이스를 시술 완료로 바꿨습니다');
    });
    $('#new-case').addEventListener('click', openNewCase);
  };
  function openNewCase() {
    var photoOpts = [['case-06', '윤지아 정면'], ['case-02', '이하은 정면'], ['case-03', '박미경 정면'], ['case-04', '정민준 정면'], ['case-05', '최은숙 정면'], ['kim-front', '김서연 정면']];
    modal('<h2 id="modal-h">새 케이스</h2><form id="nc-form" novalidate>' +
      '<label class="field" id="nc-f-name"><span>고객 이름 (필수)</span><input id="nc-name" autocomplete="off" placeholder="예: 홍길동"><em class="err" aria-live="polite"></em></label>' +
      '<label class="field"><span>사진</span><select id="nc-photo">' + photoOpts.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + ' (오늘 받은 사진)</option>'; }).join('') + '</select></label>' +
      '<label class="field"><span>메모</span><textarea id="nc-memo" placeholder="상담 내용"></textarea></label>' +
      '<div class="acts"><button type="button" class="btn btn-quiet btn-sm" id="nc-cancel">취소</button><button type="submit" class="btn btn-primary btn-sm" id="nc-save">등록</button></div></form>', function (m) {
      m.querySelector('#nc-cancel').addEventListener('click', closeModal);
      m.querySelector('#nc-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var name = m.querySelector('#nc-name').value.trim(), f = m.querySelector('#nc-f-name');
        if (!name) { f.classList.add('invalid'); f.querySelector('.err').textContent = '고객 이름을 입력하세요'; m.querySelector('#nc-name').focus(); return; }
        var cu = { id: 'cu-' + Date.now(), name: name, photo: m.querySelector('#nc-photo').value };
        D.customers.push(cu);
        var cs = { id: 'case-' + Date.now(), customerId: cu.id, date: DF.today(), time: DF.now(), browStyleId: null, lipStyleId: null, design: DF.defaultConsult(), status: 'consult', memo: m.querySelector('#nc-memo').value.trim() || '새 고객 등록', isNew: true };
        cs.design.browStyleId = null;
        D.cases.unshift(cs); ui.caseId = cs.id; ui.caseQuery = ''; ui.caseFilter = 'all'; save();
        closeModal(); render('[data-case-id="' + cs.id + '"]'); toast(name + ' 님 케이스를 등록했습니다');
      });
    });
  }

  // ---------- 시작 ----------
  function boot() {
    if (!location.hash) location.replace('#/capture');
    render();
    if (window.DemoKit && DemoKit.reset) {
      DemoKit.reset({ onReset: function () { Store.clear(); location.replace('index.html#/capture'); location.reload(); } });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
