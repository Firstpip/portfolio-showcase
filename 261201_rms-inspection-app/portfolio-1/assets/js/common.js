/* 다온검수 데모 공용: 샘플 데이터(RMS 모의), 저장소(localStorage w159921.v1), 서식, 아이콘, 토스트·바텀시트, 바닥글. */
(function (W) {
  'use strict';
  var KEY = 'w159921.v1';
  var IMG = 'assets/img/';

  // RMS에서 불러온 구매건(모의 API 응답). 기관·업체·과제·주소는 모두 가상.
  var RMS = [
    { id: 'PO-2026-1187', name: '원심분리기 고정각 로터', spec: 'FA-6×50 (50mL × 6)', qty: 1, unit: 3520000, supplier: '한빛사이언스(가상)', project: '세포외소포 분리 공정 고도화', projectNo: 'RS-2026-00412', delivery: '2026-12-05', requester: '김지윤', img: 'rotor', itemImg: 'cam-item-rotor.webp', invImg: 'cam-invoice-rotor.webp' },
    { id: 'PO-2026-1192', name: '전자 피펫 단채널 세트', spec: 'EP-1000 (0.5–1000µL, 4종)', qty: 4, unit: 690000, supplier: '미르랩텍(가상)', project: '세포외소포 분리 공정 고도화', projectNo: 'RS-2026-00412', delivery: '2026-12-08', requester: '김지윤', itemImg: 'cam-item-pipette.webp', invImg: 'cam-invoice-pipette.webp' },
    { id: 'PO-2026-1203', name: '시약 보관 냉장고', spec: 'RF-700G (유리문 700L)', qty: 1, unit: 4180000, supplier: '서진메디칼(가상)', project: '바이오소재 표준물질 구축', projectNo: 'RS-2026-00387', delivery: '2026-12-04', requester: '김지윤', itemImg: 'cam-item-fridge.webp', invImg: 'cam-invoice-fridge.webp' },
    { id: 'PO-2026-1160', name: '현미경 카메라 모듈', spec: 'MC-20 (20MP, C마운트)', qty: 1, unit: 1870000, supplier: '누리옵틱스(가상)', project: '바이오소재 표준물질 구축', projectNo: 'RS-2026-00387', delivery: '2026-11-28', requester: '김지윤', itemImg: 'cam-item-microscope-cam.webp', invImg: 'cam-invoice-microscope.webp' },
    { id: 'PO-2026-1175', name: '데이터 분석용 노트북', spec: 'NB-14 (32GB / 1TB)', qty: 1, unit: 2390000, supplier: '한결정보통신(가상)', project: '세포외소포 분리 공정 고도화', projectNo: 'RS-2026-00412', delivery: '2026-11-30', requester: '김지윤', itemImg: 'cam-item-laptop.webp', invImg: 'cam-invoice-laptop.webp' }
  ];
  RMS.forEach(function (p) { p.amount = p.qty * p.unit; });

  var ME = { id: 'U-1024', name: '김지윤', org: '가온연구관리원', dept: '바이오소재연구실', role: '연구원' };
  var ADMIN = { id: 'U-0988', name: '박서준', dept: '구매지원팀' };
  var LOC = { addr: '가온시 미래로 120 바이오동 3층 (가상)', lat: 36.37412, lng: 127.36495, acc: 8 };

  function photo(po, kind, at, hash) {
    var p = byId(po);
    return { kind: kind, img: kind === 'item' ? p.itemImg : p.invImg, takenAt: at, lat: LOC.lat, lng: LOC.lng, acc: LOC.acc, addr: LOC.addr, by: ME.name, hash: hash };
  }
  var DOT_SIG = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="80" viewBox="0 0 240 80"><path d="M14 52c14-26 26-34 32-22s-10 30-2 30 18-36 30-36 2 30 12 30 14-18 24-18 6 14 16 14 18-10 30-10 22 6 40 2" fill="none" stroke="#1E2124" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>');

  function seed() {
    return {
      v: 1,
      session: { loggedIn: true, user: ME.id, method: '간편인증', at: '2026-12-06T08:52:00' },
      lastSync: '2026-12-06T09:00:00',
      seq: { cert: 42, rms: 58213 },
      sec: { ip: '10.20.0.0/16', tokenH: 24, autoRenew: true, logKeep: '1년' },
      ins: {
        'PO-2026-1187': { status: 'pending' },
        'PO-2026-1192': { status: 'pending' },
        'PO-2026-1203': { status: 'progress', photos: { item: photo('PO-2026-1203', 'item', '2026-12-05T15:12:08', 'c41e9a07'), invoice: photo('PO-2026-1203', 'invoice', '2026-12-05T15:13:41', '5b7d20fe') }, checks: {}, note: '' },
        'PO-2026-1160': { status: 'failed', photos: { item: photo('PO-2026-1160', 'item', '2026-12-01T15:48:20', '9e03b1c6'), invoice: photo('PO-2026-1160', 'invoice', '2026-12-01T15:49:02', '27fa8d51') }, checks: { qty: true, condition: true, spec: true }, note: '', signature: DOT_SIG, signedAt: '2026-12-01T16:03:10', failedAt: '2026-12-01T16:05:22', failReason: 'RMS 응답 지연(제한 시간 30초 초과)' },
        'PO-2026-1175': { status: 'sent', photos: { item: photo('PO-2026-1175', 'item', '2026-12-02T14:02:33', 'e8a15c3d'), invoice: photo('PO-2026-1175', 'invoice', '2026-12-02T14:03:10', '71c6b2a9') }, checks: { qty: true, condition: true, spec: true }, note: '충전기 포함 구성 확인', signature: DOT_SIG, signedAt: '2026-12-02T14:19:47', certNo: 'CF-20261202-0038', rmsReceipt: 'RMS-R-58190', sentAt: '2026-12-02T14:21:05' }
      },
      perms: {
        'U-1024': { on: true, scope: '소속 과제', at: '2026-11-28T10:30:00', by: '박서준' },
        'U-1031': { on: true, scope: '소속 과제', at: '2026-11-20T09:12:00', by: '박서준' },
        'U-1047': { on: false, scope: '소속 과제', at: '2026-11-15T16:40:00', by: '박서준' },
        'U-1052': { on: true, scope: '소속 과제', at: '2026-10-30T11:05:00', by: '박서준' },
        'U-0988': { on: true, scope: '전체 과제', at: '2026-09-01T09:00:00', by: '시스템' }
      },
      alerts: [
        { id: 'a3', at: '2026-12-02T14:21:05', kind: 'success', text: 'PO-2026-1175 데이터 분석용 노트북 확인서를 RMS로 보냈어요', href: '#/certs/CF-20261202-0038', read: true },
        { id: 'a2', at: '2026-12-01T16:05:22', kind: 'danger', text: 'PO-2026-1160 현미경 카메라 모듈 확인서 전송에 실패했어요. 다시 전송해 주세요', href: '#/po/PO-2026-1160/confirm', read: false },
        { id: 'a1', at: '2026-11-28T10:30:00', kind: 'info', text: '검수 권한이 부여됐어요(구매지원팀 박서준, 범위: 소속 과제)', href: '#/me', read: true }
      ],
      calls: [
        { at: '2026-12-02T14:21:05', type: '전송', target: 'PO-2026-1175 확인서', ok: true, ms: 412 },
        { at: '2026-12-01T16:05:22', type: '전송', target: 'PO-2026-1160 확인서', ok: false, ms: 30000 }
      ]
    };
  }

  var cache = null;
  function load() {
    if (cache) return cache;
    try { cache = JSON.parse(localStorage.getItem(KEY)); } catch (e) { cache = null; }
    if (!cache || cache.v !== 1) { cache = seed(); save(); }
    return cache;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { /* 저장 공간 부족 시에도 화면은 계속 */ } }
  W.addEventListener('storage', function (e) { if (e.key === KEY) { cache = null; if (W.App && W.App.render) W.App.render(); } });

  function byId(id) { for (var i = 0; i < RMS.length; i++) if (RMS[i].id === id) return RMS[i]; return null; }
  function ins(id) { var s = load(); return s.ins[id] || (s.ins[id] = { status: 'pending' }); }

  // 상태 → 배지 문자·색·아이콘 (색 외 단서: 문자 + 아이콘)
  function stage(id) {
    var r = ins(id);
    if (r.status === 'sent') return { key: 'sent', label: '전송 완료', cls: 'success', icon: 'check' };
    if (r.status === 'failed') return { key: 'failed', label: '전송 실패', cls: 'danger', icon: 'exclamation' };
    var ph = r.photos || {};
    if (ph.item && ph.invoice) return { key: 'progress', label: '검수 중', cls: 'primary', icon: 'pen' };
    if (ph.item || ph.invoice) return { key: 'progress', label: '촬영 중', cls: 'primary', icon: 'camera' };
    return { key: 'pending', label: '검수 대기', cls: 'gray', icon: null };
  }

  // 서식
  function won(n) { return n.toLocaleString('ko-KR') + '원'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function d(v) { return v instanceof Date ? v : new Date(v); }
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function fDate(v) { var x = d(v); return x.getFullYear() + '.' + pad(x.getMonth() + 1) + '.' + pad(x.getDate()); }
  function fDateW(v) { var x = d(v); return fDate(x) + ' (' + WD[x.getDay()] + ')'; }
  function fTime(v, sec) { var x = d(v); return pad(x.getHours()) + ':' + pad(x.getMinutes()) + (sec ? ':' + pad(x.getSeconds()) : ''); }
  function fDT(v) { return fDate(v) + ' ' + fTime(v); }
  function fMD(v) { var x = d(v); return (x.getMonth() + 1) + '월 ' + x.getDate() + '일 ' + fTime(x); }
  function iso(x) { x = x || new Date(); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()) + 'T' + pad(x.getHours()) + ':' + pad(x.getMinutes()) + ':' + pad(x.getSeconds()); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // 원본 지문: 이미지 경로 + 촬영 메타데이터의 SHA-256 앞 8자리 (실제 앱에서는 촬영 원본 바이트로 계산)
  function fingerprint(str) {
    if (W.crypto && W.crypto.subtle && W.TextEncoder) {
      return W.crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf).slice(0, 4), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      }).catch(function () { return fnv(str); });
    }
    return Promise.resolve(fnv(str));
  }
  function fnv(str) { var h = 0x811c9dc5; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }

  // 아이콘 (Flaticon Uicons 글리프 → SVG)
  function icon(name, cls) {
    var p = W.ICONS && W.ICONS[name];
    if (!p) return '';
    return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="' + W.ICON_VB + '" aria-hidden="true" focusable="false"><path d="' + p + '"/></svg>';
  }

  function badge(st) { return '<span class="badge ' + st.cls + '" data-testid="po-status">' + (st.icon ? icon(st.icon === 'pen' ? 'time-past' : st.icon) : '') + st.label + '</span>'; }

  // 워터마크 (촬영 일시·위치) — 사진 위 글자 층
  function watermark(ph, po, live) {
    return '<div class="wm" data-testid="watermark"' + (live ? ' data-live="1"' : '') + '>' +
      '<span class="wm-time">' + fTime(ph.takenAt, true) + '</span>' +
      '<span class="wm-line">' + fDateW(ph.takenAt) + '</span>' +
      '<span class="wm-line">' + esc(ph.addr) + '</span>' +
      '<span class="wm-line">위도 ' + ph.lat.toFixed(5) + ' · 경도 ' + ph.lng.toFixed(5) + ' · ±' + ph.acc + 'm</span>' +
      '<span class="wm-line">' + esc(po) + ' · 촬영 ' + esc(ph.by) + '</span></div>';
  }
  function shot(ph, po, cls, label) {
    return '<div class="shot ' + (cls || '') + '"><img src="' + IMG + ph.img + '" alt="' + (ph.kind === 'item' ? '물품 사진' : '거래명세서 사진') + ' (' + esc(po) + ', ' + fDT(ph.takenAt) + ' 촬영)" loading="lazy">' +
      (label ? '<span class="shot-label">' + label + '</span>' : '') + watermark(ph, po) + '</div>';
  }

  // 토스트
  var toastTimer = null;
  function toast(msg, ico) {
    var old = document.querySelector('[data-testid=toast]'); if (old) old.remove();
    var t = document.createElement('div');
    t.className = 'toast'; t.setAttribute('data-testid', 'toast'); t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
    t.innerHTML = icon(ico || 'info') + '<span>' + esc(msg) + '</span>';
    document.body.appendChild(t);
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.remove(); }, 3000);
  }

  // 바텀시트 (데스크톱은 가운데 모달)
  function sheet(o) {
    closeSheet();
    var oldToast = document.querySelector('[data-testid=toast]'); if (oldToast) oldToast.remove();
    var prev = document.activeElement;
    var dim = document.createElement('div');
    dim.className = 'sheet-dim'; dim.id = 'sheet';
    dim.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"' + (o.testid ? ' data-testid="' + o.testid + '"' : '') + '>' +
      '<div class="sheet-head"><h2 id="sheet-title">' + esc(o.title) + '</h2><button type="button" class="icon-btn" data-close aria-label="닫기">' + icon('cross') + '</button></div>' +
      '<div class="sheet-body">' + o.body + '</div>' +
      '<div class="sheet-actions">' + (o.cancel ? '<button type="button" class="btn tertiary" data-close>' + esc(o.cancel) + '</button>' : '') +
      '<button type="button" class="btn ' + (o.danger ? 'danger' : 'primary') + '" data-ok' + (o.okTestid ? ' data-testid="' + o.okTestid + '"' : '') + '>' + esc(o.ok) + '</button></div></div>';
    function close() { dim.remove(); document.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); }
    function onKey(e) {
      if (e.key === 'Escape') { close(); if (o.onCancel) o.onCancel(); }
      if (e.key === 'Tab') {
        var f = dim.querySelectorAll('button, input, textarea, select, a[href]'); if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    }
    dim.addEventListener('click', function (e) {
      if (e.target === dim || e.target.closest('[data-close]')) { close(); if (o.onCancel) o.onCancel(); }
      else if (e.target.closest('[data-ok]')) { close(); if (o.onOk) o.onOk(dim); }
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(dim);
    var okBtn = dim.querySelector('[data-ok]'); if (okBtn) okBtn.focus();
    return dim;
  }
  function closeSheet() { var s = document.getElementById('sheet'); if (s) s.remove(); }

  function logoMark() { return '<span class="logo-mark" aria-hidden="true">' + icon('check') + '</span>'; }

  function footer(isAdmin) {
    var base = isAdmin ? 'index.html' : '';
    return '<footer class="ft" data-testid="site-footer"><div class="ft-inner">' +
      '<div class="ft-logo">' + logoMark() + '<b>가온연구관리원(가상)</b></div>' +
      '<p class="ft-addr">(00000) 가온시 미래로 120 · 대표전화 000-0000-0000 (샘플)<br>평일 09:00–18:00 · 검수 앱 문의 구매지원팀</p>' +
      '<nav class="ft-links" aria-label="바닥글 메뉴">' +
      '<a class="privacy" href="' + base + '#/privacy">개인정보 처리방침</a>' +
      '<a href="' + base + '#/terms">이용약관</a>' +
      (isAdmin ? '<a href="index.html#/" data-testid="footer-user-link">검수 앱</a>' : '<a href="admin.html#/" data-testid="footer-admin-link">관리자</a>') +
      '<a href="' + base + '#/sources">자료 출처</a></nav>' +
      '<p class="ft-copy" data-testid="demo-label">© 2026 가온연구관리원 · 시연용 프로토타입 · 샘플 데이터</p>' +
      '<p class="ft-src">화면 디자인: 행정안전부 범정부 UI/UX 디자인시스템(KRDS, 공공누리 제1유형) 이용</p>' +
      '</div></footer>';
  }

  // 금액·구매번호·확인서 번호·접수번호·과제번호·규격 코드(FA-6×50 등)가 낱말 중간에서 끊기지 않게 글자 층에서만 감싼다(속성은 건드리지 않음).
  var CODE = /(PO-\d{4}-\d{4}|CF-\d{8}-\d{4}|RMS-R-\d+|RS-\d{4}-\d+|[A-Z]{2}-\d+(?:×\d+)?[A-Z]?|\d{1,3}(?:,\d{3})+원?)/;
  function nowrapCodes(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), list = [], n;
    while ((n = w.nextNode())) if (CODE.test(n.nodeValue) && !(n.parentNode.closest && n.parentNode.closest('.nw,script,style,option'))) list.push(n);
    list.forEach(function (t) {
      var parts = t.nodeValue.split(new RegExp(CODE.source, 'g')), frag = document.createDocumentFragment();
      parts.forEach(function (x, i) { if (!x) return; if (i % 2) { var s = document.createElement('span'); s.className = 'nw'; s.textContent = x; frag.appendChild(s); } else frag.appendChild(document.createTextNode(x)); });
      t.parentNode.replaceChild(frag, t);
    });
  }

  // 스크롤 영역: 휴대폰 틀(넓은 화면의 index.html)에서는 #app, 그 밖에는 문서
  function scroller() {
    var a = document.getElementById('app');
    if (a && /(auto|scroll)/.test(getComputedStyle(a).overflowY)) return a;
    return document.scrollingElement || document.documentElement;
  }
  function scrollTop() { var el = scroller(); if (el.scrollTo) el.scrollTo(0, 0); else el.scrollTop = 0; }

  function resetDemo() {
    if (!W.DemoKit || !W.DemoKit.reset) return;
    W.DemoKit.reset({ onReset: function () { localStorage.removeItem(KEY); location.hash = '#/'; location.reload(); } });
  }

  W.D = {
    KEY: KEY, IMG: IMG, RMS: RMS, ME: ME, ADMIN: ADMIN, LOC: LOC,
    load: load, save: save, byId: byId, ins: ins, stage: stage, seed: seed,
    won: won, fDate: fDate, fDateW: fDateW, fTime: fTime, fDT: fDT, fMD: fMD, iso: iso, esc: esc, pad: pad,
    fingerprint: fingerprint, icon: icon, badge: badge, watermark: watermark, shot: shot,
    toast: toast, sheet: sheet, nowrapCodes: nowrapCodes, closeSheet: closeSheet, footer: footer, logoMark: logoMark, resetDemo: resetDemo, scroller: scroller, scrollTop: scrollTop
  };
})(window);
