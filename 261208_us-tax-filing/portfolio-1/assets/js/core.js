/* 퀼미어 시연 프로토타입 — 공용 모듈: 저장소(localStorage 'w160015.v1'), 샘플 데이터, 계산 규칙표, 아이콘, 화면 부품.
 * 모든 금액·환율은 샘플값(규칙표 고정)이며 세법 검증 대상이 아니다. */
(function (root) {
  'use strict';
  var KEY = 'w160015.v1';
  var Q = root.Q = {};

  /* ---------- 아이콘 (Tabler Icons 모양, MIT) ---------- */
  var P = {
    home: 'M5 12l-2 0l9 -9l9 9l-2 0|M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7|M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6',
    forms: 'M9 11l3 3l8 -8|M20 12v6a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h9',
    upload: 'M7 18a4.6 4.4 0 0 1 0 -9a5 4.5 0 0 1 11 2h1a3.5 3.5 0 0 1 0 7h-1|M9 15l3 -3l3 3|M12 12l0 9',
    calc: 'M4 5a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z|M8 8a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1v1a1 1 0 0 1 -1 1h-6a1 1 0 0 1 -1 -1z|M8 14l0 .01|M12 14l0 .01|M16 14l0 .01|M8 17l0 .01|M12 17l0 .01|M16 17l0 .01',
    card: 'M3 8a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3z|M3 10l18 0|M7 15l.01 0|M11 15l2 0',
    file: 'M14 3v4a1 1 0 0 0 1 1h4|M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z|M9 9l1 0|M9 13l6 0|M9 17l6 0',
    settings: 'M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065z|M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0',
    headset: 'M4 14v-3a8 8 0 1 1 16 0v3|M18 19c0 1.657 -2.686 3 -6 3|M4 14a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2v-3z|M15 14a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2v-3z',
    bell: 'M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6|M9 17v1a3 3 0 0 0 6 0v-1',
    chevron: 'M6 9l6 6l6 -6', chevronRight: 'M9 6l6 6l-6 6',
    menu: 'M4 6l16 0|M4 12l16 0|M4 18l16 0', x: 'M18 6l-12 12|M6 6l12 12', check: 'M5 12l5 5l10 -10', plus: 'M12 5l0 14|M5 12l14 0',
    left: 'M5 12l14 0|M5 12l6 6|M5 12l6 -6', right: 'M5 12l14 0|M13 18l6 -6|M13 6l6 6',
    download: 'M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2|M7 11l5 5l5 -5|M12 4l0 12',
    printer: 'M17 17h2a2 2 0 0 0 2 -2v-4a2 2 0 0 0 -2 -2h-14a2 2 0 0 0 -2 2v4a2 2 0 0 0 2 2h2|M17 9v-4a2 2 0 0 0 -2 -2h-6a2 2 0 0 0 -2 2v4|M7 15a2 2 0 0 1 2 -2h6a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-6a2 2 0 0 1 -2 -2z',
    search: 'M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0|M21 21l-6 -6',
    alert: 'M12 9v4|M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0z|M12 16h.01',
    alertCircle: 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0|M12 8v4|M12 16h.01',
    info: 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0|M12 9h.01|M11 12h1v4h1',
    circleCheck: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0|M9 12l2 2l4 -4',
    lock: 'M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-6z|M11 16a1 1 0 1 0 2 0a1 1 0 0 0 -2 0|M8 11v-4a4 4 0 1 1 8 0v4',
    shield: 'M11.46 20.846a12 12 0 0 1 -7.96 -14.846a12 12 0 0 0 8.5 -3a12 12 0 0 0 8.5 3a12 12 0 0 1 -.09 7.06|M15 19l2 2l4 -4',
    users: 'M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0|M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2|M16 3.13a4 4 0 0 1 0 7.75|M21 21v-2a4 4 0 0 0 -3 -3.85',
    user: 'M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0|M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2',
    clipboard: 'M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2|M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2z|M9 14l2 2l4 -4',
    list: 'M9 6l11 0|M9 12l11 0|M9 18l11 0|M5 6l0 .01|M5 12l0 .01|M5 18l0 .01',
    book: 'M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0|M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0|M3 6l0 13|M12 6l0 13|M21 6l0 13',
    chart: 'M3 13a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z|M15 9a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z|M9 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z|M4 20h14',
    activity: 'M3 12h4l3 8l4 -16l3 8h4',
    history: 'M12 8l0 4l2 2|M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5',
    refresh: 'M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4|M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4',
    trash: 'M4 7l16 0|M10 11l0 6|M14 11l0 6|M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12|M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3',
    logout: 'M14 8v-2a2 2 0 0 0 -2 -2h-7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2 -2v-2|M9 12h12l-3 -3|M18 15l3 -3',
    world: 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0|M3.6 9h16.8|M3.6 15h16.8|M11.5 3a17 17 0 0 0 0 18|M12.5 3a17 17 0 0 1 0 18',
    calendar: 'M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12z|M16 3v4|M8 3v4|M4 11h16',
    mail: 'M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10z|M3 7l9 6l9 -6',
    bank: 'M3 21l18 0|M3 10l18 0|M5 6l7 -3l7 3|M4 10l0 11|M20 10l0 11|M8 14l0 3|M12 14l0 3|M16 14l0 3',
    dollar: 'M16.7 8a3 3 0 0 0 -2.7 -2h-4a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6h-4a3 3 0 0 1 -2.7 -2|M12 3v3m0 12v3',
    sparkles: 'M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm0 -12a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm-7 12a6 6 0 0 1 6 -6a6 6 0 0 1 -6 -6a6 6 0 0 1 -6 6a6 6 0 0 1 6 6z',
    eye: 'M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0|M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6',
    edit: 'M7 7h-1a2 2 0 0 0 -2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2 -2v-1|M20.385 6.585a2.1 2.1 0 0 0 -2.97 -2.97l-8.415 8.385v3h3l8.385 -8.415z|M16 5l3 3',
    star: 'M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z',
    photo: 'M15 8h.01|M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12z|M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5|M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3',
    inbox: 'M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z|M4 13h3l3 3h4l3 -3h3',
    up: 'M12 5l0 14|M18 11l-6 -6|M6 11l6 -6', down: 'M12 5l0 14|M18 13l-6 6|M6 13l6 -6', minus: 'M5 12l14 0',
    flag: 'M5 5a5 5 0 0 1 7 0a5 5 0 0 0 7 0v9a5 5 0 0 1 -7 0a5 5 0 0 0 -7 0v-9z|M5 21v-7',
    layout: 'M4 4h6v8h-6z|M4 16h6v4h-6z|M14 12h6v8h-6z|M14 4h6v4h-6z',
    receipt: 'M5 21v-16a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v16l-3 -2l-2 2l-2 -2l-2 2l-2 -2l-3 2|M14 8h-2.5a1.5 1.5 0 0 0 0 3h1a1.5 1.5 0 0 1 0 3h-2.5m2 0v1.5m0 -9v1.5',
    send: 'M10 14l11 -11|M21 3l-6.5 18a.55 .55 0 0 1 -1 0l-3.5 -7l-7 -3.5a.55 .55 0 0 1 0 -1l18 -6.5',
    clock: 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0|M12 7v5l3 3',
    hourglass: 'M6.5 7h11|M6.5 17h11|M6 20v-2a6 6 0 1 1 12 0v2a1 1 0 0 1 -1 1h-10a1 1 0 0 1 -1 -1z|M6 4v2a6 6 0 1 0 12 0v-2a1 1 0 0 0 -1 -1h-10a1 1 0 0 0 -1 1z',
    replace: 'M3 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z|M15 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z|M21 11v-3a2 2 0 0 0 -2 -2h-6l3 3m0 -6l-3 3|M3 13v3a2 2 0 0 0 2 2h6l-3 -3m0 6l3 -3',
    keyboard: 'M2 8a2 2 0 0 1 2 -2h16a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2z|M6 10l0 .01|M10 10l0 .01|M14 10l0 .01|M18 10l0 .01|M6 14l0 .01|M18 14l0 .01|M10 14l4 .01',
    ban: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0|M5.7 5.7l12.6 12.6',
    help: 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0|M12 17l0 .01|M12 13.5a1.5 1.5 0 0 1 1 -1.5a2.6 2.6 0 1 0 -3 -4',
    terminal: 'M5 7l5 5l-5 5|M12 19l7 0',
    test: 'M9 3h6|M10 9h4|M10 3v6l-4 11a.7 .7 0 0 0 .5 1h11a.7 .7 0 0 0 .5 -1l-4 -11v-6'
  };
  Q.icon = function (name, cls) {
    var d = P[name] || P.info;
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + d.split('|').map(function (s) { return '<path d="' + s + '"/>'; }).join('') + '</svg>';
  };
  Q.logo = function () {
    return '<span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4h7l4 4v11a1 1 0 0 1 -1 1h-10a1 1 0 0 1 -1 -1v-14a1 1 0 0 1 1 -1z"/><path d="M9 13l2 2l4 -4"/></svg></span><span class="brand-word">quillmere</span>';
  };

  /* ---------- 서식 ---------- */
  Q.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  Q.num = function (n, d) { n = Number(n) || 0; return n.toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  Q.usd = function (n, cents) { var neg = n < 0; var s = '$' + Q.num(Math.abs(n), cents === false ? 0 : 2); return neg ? '−' + s : s; };
  Q.usd0 = function (n) { return Q.usd(Math.round(n), false); };
  Q.krw = function (n) { return '₩' + Q.num(n); };
  Q.parseNum = function (s) { var v = String(s == null ? '' : s).replace(/[^\d.]/g, ''); return v === '' ? null : Number(v); };
  Q.pad = function (n) { return (n < 10 ? '0' : '') + n; };
  Q.now = function () { var d = new Date(); return '2026-12-08 ' + Q.pad(d.getHours()) + ':' + Q.pad(d.getMinutes()); };
  Q.uid = function (p) { return p + '-' + Math.random().toString(36).slice(2, 7).toUpperCase(); };

  /* ---------- 규칙표(샘플) 계산 ---------- */
  var RULES = { version: '규칙 엔진 2026.1', fx: 1380, fxSrc: '미 재무부 공시 연평균 환율 형식(샘플)', fxSrcEn: 'US Treasury yearly average rate format (sample)', fxDate: '2026-12-31', std: 15000, actc: 1700, fbar: 10000, f8938Year: 200000, f8938Any: 300000 };
  Q.RULES = RULES;
  function bracketTax(t) { var tax = 0; t = Math.max(0, t); tax += Math.min(t, 11925) * 0.10; if (t > 11925) tax += (Math.min(t, 48475) - 11925) * 0.12; if (t > 48475) tax += (t - 48475) * 0.22; return Math.round(tax * 100) / 100; }
  Q.calc = function (a, year) {
    var fx = year === 2025 ? 1364 : RULES.fx;
    var inc = a.income || {};
    var wage = (inc.krWage || 0) / fx, krTax = (inc.krTax || 0) / fx, krInt = (inc.krInterest || 0) / fx;
    var usInt = inc.usInt || 0, usDiv = inc.usDiv || 0;
    var interest = krInt + usInt, total = wage + interest + usDiv;
    var taxable = Math.max(0, total - RULES.std);
    var tax = bracketTax(taxable);
    var ftc = Math.min(krTax, tax);
    var kids = (a.family && a.family.kids || []).filter(function (k) { return k.ssn !== 'no'; }).length;
    var actc = kids > 0 ? RULES.actc * Math.min(kids, 1) + (kids > 1 ? 1700 * (kids - 1) : 0) : 0;
    var r1116 = Math.round((actc - (tax - ftc)) * 100) / 100;
    var unearned = interest + usDiv;
    var r2555 = -Math.round(unearned * 0.10 * 100) / 100;
    var accts = (a.accounts && a.accounts.has === 'yes' ? a.accounts.list : []) || [];
    var maxKrw = accts.reduce(function (s, x) { return s + (Number(x.max) || 0); }, 0);
    var maxUsd = maxKrw / fx;
    var opt = a.option || '1116';
    var lines = [
      { line: '1a', item: 'Wages — 한국 급여', itemEn: 'Wages — Korean salary', amt: wage, rule: 'INC-W2F-001', src: 'Form 1040 line 1a · 외국 급여(W-2 없음)', srcEn: 'Form 1040 line 1a · foreign wages (no W-2)' },
      { line: '2b', item: 'Taxable interest — 한국 은행 + 1099-INT', itemEn: 'Taxable interest — Korean bank + 1099-INT', amt: interest, rule: 'INC-INT-002', src: 'Schedule B Part I', srcEn: 'Schedule B Part I' },
      { line: '3b', item: 'Ordinary dividends — 1099-DIV', itemEn: 'Ordinary dividends — 1099-DIV', amt: usDiv, rule: 'INC-DIV-003', src: 'Schedule B Part II', srcEn: 'Schedule B Part II' },
      { line: '9', item: 'Total income', itemEn: 'Total income', amt: total, rule: 'SUM-TOT-009', src: 'Form 1040 line 9', srcEn: 'Form 1040 line 9' },
      { line: '12', item: 'Standard deduction (MFS)', itemEn: 'Standard deduction (MFS)', amt: -RULES.std, rule: 'DED-STD-012', src: 'Form 1040 line 12 · 샘플 공제액', srcEn: 'Form 1040 line 12 · sample amount' },
      { line: '15', item: 'Taxable income', itemEn: 'Taxable income', amt: taxable, rule: 'SUM-TXI-015', src: 'Form 1040 line 15', srcEn: 'Form 1040 line 15' },
      { line: '16', item: 'Tax', itemEn: 'Tax', amt: tax, rule: 'TAX-RATE-016', src: 'Tax table(샘플 구간)', srcEn: 'Tax table (sample brackets)' },
      { line: 'S3-1', item: 'Foreign tax credit — Form 1116', itemEn: 'Foreign tax credit — Form 1116', amt: opt === '1116' ? -ftc : 0, rule: 'CRD-FTC-1116', src: 'Schedule 3 line 1 · Form 1116 Part III', srcEn: 'Schedule 3 line 1 · Form 1116 Part III' },
      { line: '28', item: 'Additional child tax credit', itemEn: 'Additional child tax credit', amt: opt === '1116' ? -actc : 0, rule: 'CRD-ACTC-8812', src: 'Schedule 8812 · 샘플 금액', srcEn: 'Schedule 8812 · sample amount' }
    ];
    var result = opt === '1116' ? r1116 : r2555;
    return { fx: fx, wage: wage, krTax: krTax, krInt: krInt, interest: interest, usDiv: usDiv, total: total, taxable: taxable, tax: tax, ftc: ftc, actc: actc, kids: kids,
      r1116: r1116, r2555: r2555, result: result, option: opt, lines: lines, accounts: accts, maxKrw: maxKrw, maxUsd: maxUsd,
      fbar: maxUsd > RULES.fbar, f8938: maxUsd > RULES.f8938Any };
  };

  /* ---------- 샘플 데이터 ---------- */
  function baseAnswers(over) {
    var a = {
      residency: { status: 'citizen', since: '2019', days: '365', country: 'KR' },
      family: { filing: 'MFS', spouse: 'yes', spouseStatus: 'nra', deps: '1', kids: [{ name: 'Kim Joy', birth: '2018', ssn: 'yes' }] },
      income: { krWage: 84000000, krTax: 9450000, krInterest: 1200000, usInt: 312, usDiv: 540, selfEmployed: 'no', rental: 'no' },
      deductions: { method: 'standard', donation: 0, education: 'no' },
      accounts: { has: 'yes', list: [{ bank: '은행 A', type: '입출금', cur: 'KRW', max: 38000000 }, { bank: '은행 B', type: '적금', cur: 'KRW', max: 42000000 }, { bank: '증권 C', type: '예수금', cur: 'KRW', max: 15000000 }] },
      option: '1116'
    };
    if (over) Object.keys(over).forEach(function (k) { a[k] = Object.assign({}, a[k], over[k]); });
    return a;
  }
  Q.baseAnswers = baseAnswers;
  function flagsFor(id) {
    if (id === 'TR-2026-0009') return [
      { id: 'F1', risk: 'high', title: 'Form 1116 외국 소득 분류와 W-2 없음', body: '외국 급여가 일반 소득(general category)으로 분류됐지만 고용주 증명이 없습니다. 분류 근거 서류를 확인하세요.', doc: '2026 Instructions for Form 1116', ver: '지침 v3 · 2026-11-02', loc: 'Part I, line 1a (샘플 위치)', check: false },
      { id: 'F2', risk: 'mid', title: '해외계좌 최고 잔액과 은행 증명 불일치', body: '인터뷰의 은행 B 최고 잔액(₩42,000,000)과 올린 잔액 증명(₩40,500,000)이 다릅니다.', doc: 'FinCEN 114 Instructions', ver: '지침 v3 · 2026-11-02', loc: 'Item 15 Maximum value (샘플 위치)', check: false },
      { id: 'F3', risk: 'low', title: '주소 형식', body: '해외 주소의 우편번호 칸이 비어 있습니다.', doc: '2026 Instructions for Form 1040', ver: '지침 v3 · 2026-11-02', loc: 'Foreign address (샘플 위치)', check: false },
      { id: 'F4', risk: 'hold', title: '근거 부족 — 보류', body: '배우자 사회보장 납부액 처리에 적용할 규칙이 지침 v3에 없습니다. AI는 판단하지 않고 EA 확인으로 넘깁니다.', doc: '—', ver: '지침 v3 · 해당 규칙 없음', loc: '—', check: false }
    ];
    return [
      { id: 'F1', risk: 'mid', title: '1099-DIV 증빙 미제출', body: '배당 $540.00이 입력값으로만 있고 1099-DIV 서류가 없습니다.', doc: '2026 Instructions for Schedule B', ver: '지침 v3 · 2026-11-02', loc: 'Part II, line 5 (샘플 위치)', check: false },
      { id: 'F2', risk: 'low', title: '주소 형식', body: '해외 주소의 도시 이름이 영문 대문자 규칙과 다릅니다.', doc: '2026 Instructions for Form 1040', ver: '지침 v3 · 2026-11-02', loc: 'Foreign address (샘플 위치)', check: false },
      { id: 'F3', risk: 'hold', title: '근거 부족 — 보류', body: '자녀의 한국 학교 교육비 처리 규칙이 지침 v3에 없습니다. AI는 판단하지 않고 EA 확인으로 넘깁니다.', doc: '—', ver: '지침 v3 · 해당 규칙 없음', loc: '—', check: false }
    ];
  }
  function mkReturn(id, name, email, year, status, plan, wait, over, extra) {
    var r = { id: id, customer: name, email: email, year: year, status: status, plan: plan, wait: wait, ea: '박지훈 EA', answers: baseAnswers(over), step: 'review', history: [], requests: [], aiFlags: flagsFor(id), aiRun: 1, aiRunAt: '2026-12-08 09:12', formCheck: null, approvedAt: null, approvedSnap: null, updated: '2026-12-07' };
    return Object.assign(r, extra || {});
  }
  Q.seed = function () {
    var R = [
      mkReturn('TR-2026-0012', '김하나', 'hana.kim@example.com', 2026, 'draft', null, '—', null, { history: [{ at: '2026-12-01 10:20', who: '김하나', what: '인터뷰 시작' }, { at: '2026-12-06 21:40', who: '김하나', what: '임시 저장 · 해외계좌 단계' }] }),
      mkReturn('TR-2026-0009', '이민호', 'minho.lee@example.com', 2026, 'review', '표준', '2일 4시간', { income: { krWage: 96000000, krTax: 12100000, krInterest: 800000, usInt: 0, usDiv: 1250 } }, { history: [{ at: '2026-12-05 14:02', who: '이민호', what: '결제 완료 · 표준 $249' }, { at: '2026-12-05 14:03', who: 'AI 검수', what: '플래그 4건(높음 1·중간 1·낮음 1·보류 1)' }] }),
      mkReturn('TR-2026-0007', '박서연', 'seoyeon.park@example.com', 2026, 'fix', '가족', '4일 1시간', null, { requests: [{ at: '2026-12-04 11:10', by: '박지훈 EA', text: '은행 B 잔액 증명서를 올려 주세요.', state: 'open' }] }),
      mkReturn('TR-2026-0005', '최유진', 'yujin.choi@example.com', 2026, 'recheck', '표준', '6시간', null, { approvedAt: '2026-12-02 16:00' }),
      mkReturn('TR-2026-0004', '정다은', 'daeun.jung@example.com', 2026, 'approved', '기본', '—', null, { approvedAt: '2026-12-03 10:30' }),
      mkReturn('TR-2026-0003', '한도윤', 'doyoon.han@example.com', 2026, 'review', '기본', '1일 2시간', null),
      mkReturn('TR-2026-0002', '오세린', 'serin.oh@example.com', 2026, 'unpaid', null, '—', null),
      mkReturn('TR-2026-0001', '윤지호', 'jiho.yoon@example.com', 2026, 'approved', '가족', '—', null, { approvedAt: '2026-11-28 15:20' }),
      mkReturn('TR-2025-0031', '김하나', 'hana.kim@example.com', 2025, 'approved', '표준', '—', { income: { krWage: 79000000, krTax: 8600000, krInterest: 950000, usInt: 280, usDiv: 410 } }, { approvedAt: '2026-04-02 11:05', history: [{ at: '2026-04-02 11:05', who: '박지훈 EA', what: '승인 완료' }] })
    ];
    R[8].approvedSnap = JSON.stringify(R[8].answers);
    R[4].approvedSnap = JSON.stringify(R[4].answers); R[7].approvedSnap = JSON.stringify(R[7].answers);
    return {
      v: 1, lang: 'ko', year: 2026,
      session: { customer: { name: '김하나', email: 'hana.kim@example.com' }, admin: { role: 'ea' } },
      mfa: { customer: false, ea: true, ops: true },
      returns: R,
      documents: [
        { id: 'D1', year: 2026, name: '2026_원천징수영수증.pdf', cat: '원천징수영수증', size: 284000, scan: 'safe', ver: 1, at: '2026-12-02 09:41', manual: false },
        { id: 'D2', year: 2026, name: '은행A_이자명세.jpg', cat: '은행 이자 명세', size: 1120000, scan: 'safe', ver: 1, at: '2026-12-02 09:44', manual: false },
        { id: 'D3', year: 2026, name: '1099-INT_2026.pdf', cat: '1099-INT', size: 96000, scan: 'safe', ver: 1, at: '2026-12-03 20:15', manual: false }
      ],
      orders: [
        { id: 'OD-26-0118', rid: 'TR-2026-0009', customer: '이민호', plan: '표준', amount: 249, pg: '결제 완료', recon: '일치', at: '2026-12-05 14:02' },
        { id: 'OD-26-0117', rid: 'TR-2026-0007', customer: '박서연', plan: '가족', amount: 329, pg: '결제 완료', recon: '일치', at: '2026-12-03 18:40' },
        { id: 'OD-26-0115', rid: 'TR-2026-0005', customer: '최유진', plan: '표준', amount: 249, pg: '결제 완료', recon: '일치', at: '2026-11-30 12:11' },
        { id: 'OD-26-0114', rid: 'TR-2026-0004', customer: '정다은', plan: '기본', amount: 149, pg: '결제 완료', recon: '일치', at: '2026-11-29 09:05' },
        { id: 'OD-26-0113', rid: 'TR-2026-0003', customer: '한도윤', plan: '기본', amount: 149, pg: '결제 완료', recon: '불일치', at: '2026-11-28 22:47' },
        { id: 'OD-26-0110', rid: 'TR-2026-0002', customer: '오세린', plan: '표준', amount: 249, pg: '실패', recon: '해당 없음', at: '2026-11-27 13:30' },
        { id: 'OD-26-0108', rid: 'TR-2026-0001', customer: '윤지호', plan: '가족', amount: 329, pg: '결제 완료', recon: '일치', at: '2026-11-25 10:02' },
        { id: 'OD-25-0412', rid: 'TR-2025-0031', customer: '김하나', plan: '표준', amount: 239, pg: '결제 완료', recon: '일치', at: '2026-03-28 19:20' }
      ],
      users: [
        { name: '김하나', email: 'hana.kim@example.com', role: '고객', mfa: false, last: '2026-12-08 09:02' },
        { name: '박지훈', email: 'jihoon.park@quillmere.example', role: 'EA', mfa: true, last: '2026-12-08 08:47' },
        { name: '이수민', email: 'sumin.lee@quillmere.example', role: '운영 관리자', mfa: true, last: '2026-12-08 08:30' },
        { name: '강태오', email: 'taeo.kang@quillmere.example', role: '시스템 관리자', mfa: true, last: '2026-12-07 18:12' },
        { name: '이민호', email: 'minho.lee@example.com', role: '고객', mfa: true, last: '2026-12-05 14:00' },
        { name: '박서연', email: 'seoyeon.park@example.com', role: '고객', mfa: false, last: '2026-12-04 21:15' }
      ],
      audit: [
        { at: '2026-12-08 08:47', who: '박지훈', role: 'EA', act: '로그인(MFA)', target: '관리자', ip: '211.36.***.12' },
        { at: '2026-12-07 17:20', who: '박지훈', role: 'EA', act: '보완 요청', target: 'TR-2026-0007', ip: '211.36.***.12' },
        { at: '2026-12-07 11:02', who: '이수민', role: '운영 관리자', act: '역할 변경', target: '강태오 → 시스템 관리자', ip: '118.235.***.40' },
        { at: '2026-12-06 15:33', who: '김하나', role: '고객', act: '증빙 올리기', target: '1099-INT_2026.pdf', ip: '121.140.***.7' },
        { at: '2026-12-05 14:02', who: '이민호', role: '고객', act: '결제', target: 'OD-26-0118', ip: '175.223.***.91' },
        { at: '2026-12-03 10:30', who: '박지훈', role: 'EA', act: '승인', target: 'TR-2026-0004', ip: '211.36.***.12' }
      ],
      guidelines: [
        { ver: 'v4', state: 'draft', by: '박지훈', at: '2026-12-07', note: '해외계좌 최고 잔액 대조 규칙 추가', test: null },
        { ver: 'v3', state: 'live', by: '박지훈', at: '2026-11-02', note: 'Form 1116 소득 분류 규칙 강화', test: '24/24 일치' },
        { ver: 'v2', state: 'archived', by: '박지훈', at: '2026-09-14', note: '초기 운영 지침', test: '20/20 일치' }
      ],
      rules: [
        { id: 'R-1116-01', text: '외국 급여는 고용주 증명이 있어야 general category로 분류', risk: 'high' },
        { id: 'R-FBAR-02', text: '해외계좌 최고 잔액은 은행 증명과 ±1% 안에서 일치', risk: 'mid' },
        { id: 'R-ADDR-03', text: '해외 주소는 영문 대문자·우편번호 포함', risk: 'low' }
      ],
      notify: { status: true, request: true, payment: true, marketing: false },
      notifications: [
        { id: 'n1', t: 'EA 코멘트', tEn: 'EA comment', d: '박지훈 EA: 1099-DIV를 올려 주시면 검수가 빨라져요.', dEn: 'Jihoon Park, EA: uploading your 1099-DIV will speed up review.', read: false },
        { id: 'n2', t: '증빙 검사 완료', tEn: 'Document scan complete', d: '1099-INT_2026.pdf — 안전, 암호화 저장됨', dEn: '1099-INT_2026.pdf — safe, stored encrypted', read: false },
        { id: 'n3', t: '임시 저장됨', tEn: 'Draft saved', d: '해외계좌 단계까지 저장했어요.', dEn: 'Saved up to the foreign accounts step.', read: true }
      ],
      todos: [
        { id: 't1', t: '인터뷰 확인 후 제출하기', tEn: 'Review and submit the interview', done: false },
        { id: 't2', t: '1099-DIV 올리기', tEn: 'Upload 1099-DIV', done: false },
        { id: 't3', t: '해외계좌 최고 잔액 입력', tEn: 'Enter max foreign account balances', done: true },
        { id: 't4', t: '자녀 SSN 확인', tEn: 'Confirm child SSN', done: true }
      ],
      inquiries: [],
      lastRunAt: '2026-12-07 21:40'
    };
  };

  /* ---------- 저장소 ---------- */
  var cache = null;
  Q.db = function () {
    if (cache) return cache;
    try { cache = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { cache = null; }
    if (!cache || cache.v !== 1) { cache = Q.seed(); Q.save(); }
    return cache;
  };
  Q.save = function () { try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { /* 저장 불가 환경 */ } };
  Q.reload = function () { cache = null; return Q.db(); };
  Q.ret = function (id) { return Q.db().returns.filter(function (r) { return r.id === id; })[0]; };
  Q.myReturn = function (year) { var y = year || Q.db().year; return Q.db().returns.filter(function (r) { return r.email === 'hana.kim@example.com' && r.year === y; })[0]; };
  Q.audit = function (who, role, act, target) { Q.db().audit.unshift({ at: Q.now(), who: who, role: role, act: act, target: target, ip: '121.140.***.7' }); };
  Q.resetKey = KEY;
  Q.installReset = function () {
    if (!root.DemoKit || !root.DemoKit.reset) return;
    var b = root.DemoKit.reset({ onReset: function () { localStorage.removeItem(KEY); location.hash = '#/'; location.reload(); } });
    function place() { var slot = document.getElementById('reset-slot'); if (slot && b.parentNode !== slot) slot.appendChild(b); }
    setTimeout(place, 0); Q._placeReset = place;
  };

  /* ---------- 상태 이름 ---------- */
  Q.STATUS = {
    draft: { ko: '작성 중', en: 'Draft', cls: 'badge-secondary', icon: 'edit' },
    unpaid: { ko: '결제 대기', en: 'Awaiting payment', cls: 'badge-warning', icon: 'card' },
    review: { ko: 'EA 검수 대기', en: 'In EA review', cls: 'badge-info', icon: 'hourglass' },
    fix: { ko: '보완 요청', en: 'Changes requested', cls: 'badge-warning', icon: 'alert' },
    approved: { ko: '승인 완료', en: 'Approved', cls: 'badge-success', icon: 'circleCheck' },
    recheck: { ko: '재검수 필요', en: 'Re-review needed', cls: 'badge-danger', icon: 'refresh' }
  };
  Q.statusBadge = function (st, lang, testid) {
    var s = Q.STATUS[st] || Q.STATUS.draft;
    return '<span class="badge status-badge ' + s.cls + '"' + (testid ? ' data-testid="' + testid + '"' : '') + '>' + Q.icon(s.icon) + (lang === 'en' ? s.en : s.ko) + '</span>';
  };
  Q.RISK = { high: { ko: '높음', cls: 'risk-high', icon: 'alertCircle' }, mid: { ko: '중간', cls: 'risk-mid', icon: 'alert' }, low: { ko: '낮음', cls: 'risk-low', icon: 'info' }, hold: { ko: '보류', cls: 'risk-hold', icon: 'hourglass' } };
  Q.riskBadge = function (r, testid) { var k = Q.RISK[r]; return '<span class="flag-risk ' + k.cls + '"' + (testid === false ? '' : ' data-testid="flag-risk"') + '>' + Q.icon(k.icon, 'icon-sm') + '위험도 ' + k.ko + '</span>'; };

  /* ---------- 화면 부품 ---------- */
  Q.$ = function (s, el) { return (el || document).querySelector(s); };
  Q.$$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  Q.toast = function (msg, kind) {
    var area = document.getElementById('toast-area');
    if (!area) { area = document.createElement('div'); area.id = 'toast-area'; area.className = 'toast-area'; area.setAttribute('role', 'status'); area.setAttribute('aria-live', 'polite'); document.body.appendChild(area); }
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || 'success');
    var ic = { success: 'circleCheck', info: 'info', error: 'alertCircle', warning: 'alert' }[kind || 'success'];
    el.innerHTML = Q.icon(ic) + '<div>' + msg + '</div>';
    area.appendChild(el);
    setTimeout(function () { el.remove(); }, 3600);
  };
  var lastFocus = null;
  Q.modal = function (opt) {
    Q.closeModal();
    lastFocus = document.activeElement;
    var bd = document.createElement('div');
    bd.className = 'backdrop' + (opt.offcanvas ? ' offcanvas-backdrop' : '');
    bd.id = 'modal-root';
    bd.innerHTML = '<div class="' + (opt.offcanvas ? 'offcanvas' : 'modal' + (opt.size ? ' ' + opt.size : '')) + '" role="dialog" aria-modal="true" aria-labelledby="modal-title"' + (opt.testid ? ' data-testid="' + opt.testid + '"' : '') + '>' +
      '<div class="modal-header"><h2 class="modal-title" id="modal-title">' + opt.title + '</h2><button type="button" class="icon-btn" data-close aria-label="' + (opt.closeLabel || '닫기') + '">' + Q.icon('x') + '</button></div>' +
      '<div class="modal-body">' + opt.body + '</div>' + (opt.footer ? '<div class="modal-footer">' + opt.footer + '</div>' : '') + '</div>';
    document.body.appendChild(bd);
    bd.addEventListener('click', function (e) {
      if (e.target === bd && !opt.static) { if (opt.onCancel) opt.onCancel(); Q.closeModal(); }
      var c = e.target.closest('[data-close]'); if (c) { if (opt.onCancel) opt.onCancel(); Q.closeModal(); }
    });
    var f = bd.querySelector('[autofocus]') || bd.querySelector('input,select,textarea,button:not([data-close])') || bd.querySelector('button');
    if (f) setTimeout(function () { f.focus(); }, 30);
    if (opt.onOpen) opt.onOpen(bd);
    return bd;
  };
  Q.closeModal = function () { var m = document.getElementById('modal-root'); if (m) { m.remove(); if (lastFocus && lastFocus.focus && document.body.contains(lastFocus)) lastFocus.focus(); } };
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var m = document.getElementById('modal-root'); if (m && !m.dataset.static) { var c = m.querySelector('[data-close]'); if (c) c.click(); return; }
      Q.$$('.dropdown.open').forEach(function (d) { d.classList.remove('open'); var t = d.querySelector('[aria-expanded]'); if (t) { t.setAttribute('aria-expanded', 'false'); t.focus(); } });
    }
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-dropdown]');
    Q.$$('.dropdown.open').forEach(function (d) { if (!t || d !== t.parentNode) { d.classList.remove('open'); var b = d.querySelector('[data-dropdown]'); if (b) b.setAttribute('aria-expanded', 'false'); } });
    if (t) { var d = t.parentNode; var open = !d.classList.contains('open'); d.classList.toggle('open', open); t.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  });

  /* ---------- 그래프(SVG) ---------- */
  Q.lineChart = function (vals, opt) {
    opt = opt || {}; var w = opt.w || 300, h = opt.h || 80, max = Math.max.apply(null, vals.concat(opt.vals2 || [])) * 1.1, min = opt.min != null ? opt.min : 0;
    function pts(v) { return v.map(function (y, i) { return (i * w / (v.length - 1)).toFixed(1) + ',' + (h - (y - min) / (max - min) * (h - 6) - 2).toFixed(1); }).join(' '); }
    var area = opt.fill ? '<polygon points="0,' + h + ' ' + pts(vals) + ' ' + w + ',' + h + '" fill="#e3eefa"/>' : '';
    var p2 = opt.vals2 ? '<polyline points="' + pts(opt.vals2) + '" fill="none" stroke="#a3a3a3" stroke-width="1.5" stroke-dasharray="4 3"/>' : '';
    return '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" style="height:' + h + 'px" role="img" aria-label="' + Q.esc(opt.label || '추이 그래프') + '">' + area + p2 + '<polyline points="' + pts(vals) + '" fill="none" stroke="#066fd1" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
  };
  Q.miniBars = function (vals, opt) {
    opt = opt || {}; var w = opt.w || 270, h = opt.h || 40, max = Math.max.apply(null, vals), bw = w / vals.length;
    return '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" style="height:' + h + 'px" role="img" aria-label="' + Q.esc(opt.label || '막대 그래프') + '">' + vals.map(function (v, i) { var bh = v / max * h; return '<rect x="' + (i * bw + bw * .2).toFixed(1) + '" y="' + (h - bh).toFixed(1) + '" width="' + (bw * .6).toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="#066fd1" rx="1"/>'; }).join('') + '</svg>';
  };
  Q.gauge = function (pct, label) {
    var r = 70, c = Math.PI * r * 1.5, off = c * (1 - pct / 100);
    return '<svg viewBox="0 0 180 160" width="180" height="160" role="img" aria-label="' + Q.esc(label + ' ' + pct + '%') + '"><g transform="rotate(135 90 90)"><circle cx="90" cy="90" r="' + r + '" fill="none" stroke="#e5e5e5" stroke-width="10" stroke-dasharray="' + c + ' 999" stroke-linecap="round"/><circle cx="90" cy="90" r="' + r + '" fill="none" stroke="#066fd1" stroke-width="10" stroke-dasharray="' + c + ' 999" stroke-dashoffset="' + off + '" stroke-linecap="round"/></g>' +
      '<text x="90" y="80" text-anchor="middle" style="font-size:14px;fill:#525252">' + Q.esc(label) + '</text><text x="90" y="112" text-anchor="middle" style="font-size:32px;font-weight:600;fill:#171717">' + pct + '%</text></svg>';
  };
  Q.barChart = function (data, opt) {
    opt = opt || {}; var w = opt.w || 600, h = opt.h || 240, pad = 56, raw = Math.max.apply(null, data.map(function (d) { return d.v; }).concat([opt.line || 0])) * 1.1 || 1, mag = Math.pow(10, Math.floor(Math.log10(raw / 4))), step = [1, 2, 2.5, 3, 5, 10].filter(function (m) { return mag > 1 || m !== 2.5; }).map(function (m) { return m * mag; }).filter(function (s) { return s * 4 >= raw; })[0], max = opt.max || step * 4, bw = (w - pad) / data.length;
    var grid = ''; for (var i = 0; i <= 4; i++) { var y = 8 + (h - 32) * i / 4; grid += '<line x1="' + pad + '" x2="' + w + '" y1="' + y + '" y2="' + y + '" stroke="#ececec" stroke-dasharray="3 3"/><text x="' + (pad - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + (opt.fmt ? opt.fmt(max * (4 - i) / 4) : Math.round(max * (4 - i) / 4)) + '</text>'; }
    var bars = data.map(function (d, i) { var bh = d.v / max * (h - 32), x = pad + i * bw + bw * .22; return '<rect x="' + x.toFixed(1) + '" y="' + (h - 24 - bh).toFixed(1) + '" width="' + (bw * .56).toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="2" fill="' + (d.c || '#066fd1') + '"><title>' + Q.esc(d.k + ' ' + (opt.fmt ? opt.fmt(d.v) : d.v)) + '</title></rect><text x="' + (x + bw * .28).toFixed(1) + '" y="' + (h - 6) + '" text-anchor="middle">' + Q.esc(d.k) + '</text>'; }).join('');
    var line = opt.line != null ? (function () { var y = h - 24 - opt.line / max * (h - 32); return '<line x1="' + pad + '" x2="' + w + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="#d33637" stroke-width="2" stroke-dasharray="6 4"/><text x="' + (w - 4) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="end" style="fill:#c42b2c;font-weight:600">' + Q.esc(opt.lineLabel || '') + '</text>'; })() : '';
    return '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" style="height:' + h + 'px" role="img" aria-label="' + Q.esc(opt.label || '막대 그래프') + '">' + grid + bars + line + '</svg>';
  };

  /* ---------- PDF(샘플 신고서) — 영문 고정(IRS 양식은 영어) ---------- */
  Q.makePdf = function (lines, title) {
    function esc(s) { return String(s).replace(/[^\x20-\x7e]/g, '-').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'); }
    var y = 800, content = 'BT /F2 18 Tf 56 ' + y + ' Td (' + esc(title) + ') Tj ET\n'; y -= 30;
    lines.forEach(function (l) {
      var bold = l.charAt(0) === '#'; var t = bold ? l.slice(1) : l;
      if (t === '---') { content += '0.8 G 56 ' + (y + 6) + ' m 540 ' + (y + 6) + ' l S 0 G\n'; y -= 12; return; }
      content += 'BT /' + (bold ? 'F2 12' : 'F1 10.5') + ' Tf 56 ' + y + ' Td (' + esc(t) + ') Tj ET\n'; y -= bold ? 20 : 16;
    });
    var objs = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
      '<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream'
    ];
    var out = '%PDF-1.4\n', offs = [];
    objs.forEach(function (o, i) { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    var x = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(function (o) { return ('0000000000' + o).slice(-10) + ' 00000 n \n'; }).join('');
    out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF';
    return new Blob([out], { type: 'application/pdf' });
  };
  Q.download = function (blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };
})(window);
