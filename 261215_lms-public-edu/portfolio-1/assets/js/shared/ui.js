/* 공용 화면 도구: 글자 이스케이프, 표기, 아이콘, 입력 칸, 시트/모달, 토스트, 이벤트 위임, 파일 만들기. */
(function (root) {
  'use strict';
  var S = root.S, DATA = S.data, D = S.date;
  var esc = S.esc = function (s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  /* 조사 고르기: S.josa('보통', '로') → '보통으로'. 짝은 을/를 이/가 은/는 와/과 으로/로 중 하나.
     마지막 글자의 소리로 정한다. 닫는 따옴표·괄호는 건너뛰고, 숫자는 읽는 소리, 영문은 글자 이름(소문자 낱말은 m·n·l만 받침) */
  S.tail = function (w) {   // 0 받침 없음, 1 받침, 2 ㄹ 받침
    var t = String(w).replace(/[\s)\]}'"’”〉》」』.,!?~…]+$/, ''), c = t.slice(-1), n = c.charCodeAt(0);
    if (/\d:\d\d$/.test(t)) return /:00$/.test(t) ? 0 : 1;   // 시각: 7:00은 '시', 7:30은 '분'
    if (n >= 0xAC00 && n <= 0xD7A3) { var k = (n - 0xAC00) % 28; return k === 8 ? 2 : k ? 1 : 0; }
    if (/\d/.test(c)) return [1, 2, 0, 1, 0, 0, 1, 2, 2, 0][+c];
    if (/[LR]/.test(c) || c === 'l') return 2;
    return /[MNmn]/.test(c) ? 1 : 0;
  };
  S.josa = function (w, pair) {
    var k = S.tail(w), p = { '을/를': '을를', '이/가': '이가', '은/는': '은는', '와/과': '과와' }[pair];
    return w + (p ? p[k ? 0 : 1] : k === 1 ? '으로' : '로');
  };
  S.eq = function (t) { return t.replace(/ × 100/g, '\u00a0×\u00a0100').replace(/(\d) ([×÷]) (?=\d)/g, '$1\u00a0$2\u00a0').replace(/ ([×÷=−+]) /g, ' $1\u00a0').replace(/(처음|나중) 값/g, '$1\u00a0값'); };   // 식은 연산 기호 앞에서만 줄을 바꾼다
  S.api.snh = function (k) { return esc(S.api.sn(k)); };   // HTML에 바로 넣는 과목 이름
  var WD = '월화수목금토일';
  var F = S.fmt = {
    won: function (n) { return n.toLocaleString('ko-KR') + '원'; },
    n: function (n) { return n.toLocaleString('ko-KR'); },
    md: function (d) { var p = d.split('-'); return (p[0] === '2026' ? '' : p[0] + '년 ') + (+p[1]) + '월 ' + (+p[2]) + '일'; },
    mdShort: function (d) { var p = d.split('-'); return (+p[1]) + '월 ' + (+p[2]) + '일'; },
    mdw: function (d) { return F.md(d) + ' ' + WD[D.dow(d)] + '요일'; },
    ymd: function (d) { var p = d.split('-'); return p[0] + '년 ' + (+p[1]) + '월 ' + (+p[2]) + '일'; },
    range: function (a, b) { var x = a.split('-'), y = b.split('-'); return F.mdShort(a) + '~' + (x[1] === y[1] ? (+y[2]) + '일' : F.mdShort(b)); },
    time: function (t) { var p = t.split(':'), h = +p[0]; return (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + p[1]; },
    dt: function (s) { if (!s) return '—'; var p = s.split(' '); return F.md(p[0]) + (p[1] ? ' ' + F.time(p[1]) : ''); },
    ago: function (s) { var p = s.split(' '), n = D.diff(p[0], DATA.TODAY); return n === 0 ? F.time(p[1]) : n === 1 ? '어제' : F.md(p[0]); },
    dur: function (m) { var h = Math.floor(m / 60), r = Math.round(m % 60); return (h ? h + '시간' : '') + (h && r ? ' ' : '') + (r || !h ? r + '분' : ''); },
    h: function (h) { return h + '시간'; },
    month: function (m) { return (+m.split('-')[1]) + '월'; },
    wd: function (i) { return WD[i]; },
    clock: function (s) { return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0'); }
  };
  var I = {
    home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', route: 'M6 5v14M6 7h9l3 3-3 3H6', play: 'M8 5l11 7-11 7z', edit: 'M5 19h4L19 9l-4-4L5 15zM13 7l4 4', menu: 'M4 7h16M4 12h16M4 17h16', bell: 'M6 17v-6a6 6 0 0112 0v6l1 1H5zM10 21h4',
    user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 20c1-4 4-5 8-5s7 1 8 5', x: 'M5 5l14 14M19 5L5 19', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7', up: 'M5 15l7-7 7 7', check: 'M5 12l5 5 9-10', calendar: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8 15l2.5 2 4-4',
    flag: 'M6 21V4h12l-3 4 3 4H6', trend: 'M3 17l6-6 4 4 8-9M15 6h6v6', mark: 'M7 4h10v16l-5-4-5 4z', list: 'M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1', eyeoff: 'M4 4l16 16M9 6.500A9 9 0 0121 12a12 12 0 01-2.500 3.500M6 8a12 12 0 00-3 4c2 4 5 6 9 6 1.200 0 2.300-.2 3.300-.6M10 10a3 3 0 004 4',
    eye: 'M3 12c2-4 5-6 9-6s7 2 9 6c-2 4-5 6-9 6s-7-2-9-6zM12 15a3 3 0 100-6 3 3 0 000 6z', alert: 'M12 4l9 16H3zM12 10v4M12 17v.5', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', users: 'M9 11a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM2 20c1-4 3-5 7-5s6 1 7 5M16 4a3.500 3.500 0 010 7M18 15c2 .6 3.400 2 4 5',
    card: 'M3 6h18v12H3zM3 10h18M7 15h4', file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', chart: 'M4 20h16M7 20v-7M12 20V6M17 20v-10', clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2', building: 'M5 21V4h9v17M14 10h5v11M3 21h18M8 8h3M8 12h3M8 16h3', chat: 'M4 5h16v11H10l-5 4v-4H4z',
    help: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.500 9.500a2.500 2.500 0 115 0c0 1.500-2.500 2-2.500 3.500M12 16.500v.5', send: 'M4 12l16-8-5 16-3-6z', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3', search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5', link: 'M10 14a4 4 0 005.500 0l3-3a4 4 0 00-5.500-5.500L12 6.500M14 10a4 4 0 00-5.500 0l-3 3A4 4 0 0011 18.500l1-1', down2: 'M12 4v11M7 11l5 5 5-5M5 20h14',
    plus: 'M12 5v14M5 12h14', pause: 'M8 5v14M16 5v14', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', book: 'M4 5h6l2 2 2-2h6v14h-6l-2 2-2-2H4zM12 7v13', out: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4', pin: 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7', fwd: 'M4 6l7 6-7 6zM13 6l7 6-7 6z', rew: 'M20 6l-7 6 7 6zM11 6l-7 6 7 6z', phone: 'M6 3h4l1 5-2.500 2a12 12 0 005.500 5.500l2-2.500 5 1v4c-8 2-17-7-15-15z'
  };
  S.icon = function (n, cls) { return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + I[n] + '"/></svg>'; };

  /* ---------- 입력 칸 ---------- */
  // o: {name, label, type, value, opts:[[값,글자]], hint, testid, rows, attrs}
  S.field = function (o) {
    var id = 'f-' + o.name, a = ' id="' + id + '" name="' + o.name + '"' + (o.testid ? ' data-testid="' + o.testid + '"' : '') + ' aria-describedby="' + id + '-e"' + (o.attrs || ''), v = o.value === undefined ? '' : o.value, c;
    if (o.type === 'select') c = '<span class="sel"><select' + a + '>' + o.opts.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(v) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select>' + S.icon('down') + '</span>';
    else if (o.type === 'textarea') c = '<textarea' + a + ' rows="' + (o.rows || 4) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + esc(v) + '</textarea>';
    else c = '<input type="' + (o.type || 'text') + '"' + a + ' value="' + esc(v) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + ' autocomplete="off">';
    return '<div class="field"><label for="' + id + '">' + esc(o.label) + '</label>' + c + '<p class="err" id="' + id + '-e" data-err="' + o.name + '">' + (o.hint ? '<span class="hint">' + esc(o.hint) + '</span>' : '') + '</p></div>';
  };
  // 파일 고르기: 눌리는 곳은 진짜 input, 보이는 것은 단추
  S.filePick = function (o) { return '<span class="filepick btn line">' + S.icon('file') + esc(o.label) + '<input type="file" id="' + o.id + '" data-change="' + o.change + '"' + (o.accept ? ' accept="' + o.accept + '"' : '') + ' aria-label="' + esc(o.label) + '"></span>'; };
  S.check = function (o) { return '<label class="checkline"><input type="checkbox" name="' + o.name + '"' + (o.on ? ' checked' : '') + (o.off ? ' disabled' : '') + '><span>' + esc(o.label) + '</span>' + (o.tag ? '<span class="tag">' + o.tag + '</span>' : '') + '</label>'; };
  S.formOf = function (el) { return el.closest('[data-form]'); };
  S.values = function (form) { var o = {}; form.querySelectorAll('[name]').forEach(function (e) { if (e.type === 'checkbox') o[e.name] = e.checked; else if (e.type === 'radio') { if (e.checked) o[e.name] = e.value; } else o[e.name] = e.value.trim(); }); return o; };
  S.errors = function (form, errs) {   // {name: 문구}. 있으면 표시하고 true
    var first = null;
    form.querySelectorAll('[data-err]').forEach(function (p) {
      var k = p.getAttribute('data-err'), inp = form.querySelector('[name="' + k + '"]');
      if (errs[k]) { if (!p.dataset.hint) p.dataset.hint = p.innerHTML || ' '; p.innerHTML = '<span class="bad">' + S.icon('alert') + esc(errs[k]) + '</span>'; if (inp) { inp.setAttribute('aria-invalid', 'true'); first = first || inp; } }
      else if (p.dataset.hint) { p.innerHTML = p.dataset.hint; delete p.dataset.hint; if (inp) inp.removeAttribute('aria-invalid'); }
    });
    if (first) first.focus();
    return !!first || Object.keys(errs).length > 0;
  };

  /* ---------- 실행기: 앱과 관리자가 같이 쓴다 ---------- */
  var R = S.run = { ui: {}, acts: {}, live: {}, layerHost: null, opener: null, route: '', params: [] };
  R.go = function (r) { if (location.hash === '#/' + r) R.paint(); else location.hash = '#/' + r; };
  R.parse = function () { return decodeURIComponent(location.hash.replace(/^#\/?/, '')); };
  var keyOf = function (e) { return e && (e.id ? '#' + e.id : e.getAttribute && e.getAttribute('data-k') ? '[data-k="' + e.getAttribute('data-k') + '"]' : e.getAttribute && e.getAttribute('data-testid') ? '[data-testid="' + e.getAttribute('data-testid') + '"]' : e.getAttribute && e.getAttribute('data-act') ? '[data-act="' + e.getAttribute('data-act') + '"]' + ['data-id', 'data-s'].map(function (k) { var v = e.getAttribute(k); return v === null ? '' : '[' + k + '="' + CSS.escape(v) + '"]'; }).join('') : null); };
  // 다시 그린 뒤에도 초점과 커서 위치를 되돌린다
  R.keep = function (fn) {
    var a = document.activeElement, k = a && a !== document.body ? keyOf(a) : null, sel = null;
    try { sel = a && a.selectionStart; } catch (e) { sel = null; }
    fn();
    if (k) { var n = document.querySelector(k); if (n && n !== document.activeElement) { n.focus({ preventScroll: true }); if (typeof sel === 'number' && n.setSelectionRange) try { n.setSelectionRange(sel, sel); } catch (e) { /* 숫자 칸 */ } } }
  };
  // 다시 그려도 쓰던 글은 남긴다. 저장 뒤 비우려면 R.fresh = true
  R.snap = function (el) { var o = {}; if (R.fresh) return o; el.querySelectorAll('[data-form] [name]').forEach(function (e) { if (!e.hasAttribute('data-change') && !e.hasAttribute('data-live') && e.type !== 'hidden') o[e.name] = e.type === 'checkbox' ? e.checked : e.value; }); return o; };
  R.unsnap = function (el, o) { R.fresh = false; Object.keys(o).forEach(function (k) { var e = el.querySelector('[data-form] [name="' + k + '"]'); if (e) { if (e.type === 'checkbox') e.checked = o[k]; else e.value = o[k]; } }); };
  R.start = function (host) {
    R.layerHost = host;
    document.addEventListener('click', function (ev) {
      var el = ev.target.closest('[data-act]'); if (!el || el.disabled) return;
      if (el.tagName === 'A' && (ev.metaKey || ev.ctrlKey)) return;
      var f = R.acts[el.getAttribute('data-act')]; if (f) { if (el.tagName === 'A') ev.preventDefault(); f(el.dataset, el, ev); }
    });
    document.addEventListener('submit', function (ev) { ev.preventDefault(); var b = ev.target.querySelector('[data-submit]'); if (b && !b.disabled) b.click(); });
    document.addEventListener('input', function (ev) {
      var f = ev.target.closest('[data-form]');
      if (f && ev.target.name) { var p = f.querySelector('[data-err="' + ev.target.name + '"]'); if (p && p.dataset.hint) { p.innerHTML = p.dataset.hint; delete p.dataset.hint; ev.target.removeAttribute('aria-invalid'); } }
      var l = ev.target.getAttribute('data-live'); if (l && R.live[l]) R.live[l](ev.target);
    });
    document.addEventListener('change', function (ev) { var l = ev.target.getAttribute('data-change'); if (l && R.live[l]) R.live[l](ev.target); });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && host.querySelector('.sheet')) { S.close(); return; }
      if (ev.key === 'Tab') { var s = host.querySelector('.sheet'); if (!s) return; var f = [].filter.call(s.querySelectorAll('a[href],button:not([disabled]),input,select,textarea'), function (x) { return x.offsetParent; }); if (!f.length) return; var i = f.indexOf(document.activeElement); if (ev.shiftKey && i <= 0) { ev.preventDefault(); f[f.length - 1].focus(); } else if (!ev.shiftKey && i === f.length - 1) { ev.preventDefault(); f[0].focus(); } }
      var g = ev.target.closest && ev.target.closest('[role=radiogroup]');
      if (g && /^Arrow/.test(ev.key) && ev.target.getAttribute('role') === 'radio') { var rs = [].slice.call(g.querySelectorAll('[role=radio]')), j = rs.indexOf(ev.target) + (/Down|Right/.test(ev.key) ? 1 : -1); ev.preventDefault(); rs[(j + rs.length) % rs.length].focus(); }
    });
    host.addEventListener('mousedown', function (ev) { if (ev.target.classList.contains('dim')) S.close(); });
  };

  /* 시트(앱)·모달(관리자). html 안의 단추는 data-act로 처리 */
  S.sheet = function (o) {
    S.hush(); var h = R.layerHost; if (!h.querySelector('.sheet')) R.opener = keyOf(document.activeElement);
    h.innerHTML = '<div class="dim"><div class="sheet ' + (o.cls || '') + '" role="dialog" aria-modal="true" aria-labelledby="sheet-t" data-form><div class="sheet-h"><h2 id="sheet-t" tabindex="-1">' + esc(o.title) + '</h2><button type="button" class="iconbtn" data-act="close" aria-label="닫기">' + S.icon('x') + '</button></div><div class="sheet-b">' + o.body + '</div>' + (o.foot ? '<div class="sheet-f">' + o.foot + '</div>' : '') + '</div></div>';
    R.onClose = o.onClose || null;
    h.querySelector('#sheet-t').focus({ preventScroll: true });
  };
  S.close = function () { var h = R.layerHost; if (!h.innerHTML) return; h.innerHTML = ''; if (R.onClose) { var f = R.onClose; R.onClose = null; f(); } if (R.opener) { var n = document.querySelector(R.opener); if (n) n.focus({ preventScroll: true }); R.opener = null; } };
  R.acts.close = function () { S.close(); };
  S.confirm = function (o) {
    R.onOk = o.onOk;
    S.sheet({ title: o.title, cls: 'small', body: (o.box ? '<div class="softbox">' + o.box + '</div>' : '') + '<ul class="dots">' + (o.lines || []).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>',
      foot: '<button type="button" class="btn line" data-act="close">' + (o.cancel || '취소') + '</button><button type="button" class="btn" data-act="confirm-ok"' + (o.testid ? ' data-testid="' + o.testid + '"' : '') + '>' + esc(o.ok) + '</button>' });
  };
  R.acts['confirm-ok'] = function () { var f = R.onOk; S.close(); if (f) f(); };
  /* 알림: 시트가 열리거나 화면이 바뀌면 닫는다. 화면을 옮기며 띄운 알림은 새 화면의 것으로 본다 */
  var tt = null, at = '';
  S.hush = function (moved) { if (moved && at === location.hash) return; clearTimeout(tt); document.getElementById('toast').innerHTML = ''; };
  S.toast = function (text, act) {
    var t = document.getElementById('toast'), bar = document.getElementById('bottom'); clearTimeout(tt); at = location.hash;
    if (bar) { var top = document.querySelector('.nextq') || bar; t.style.bottom = Math.max(14, bar.parentNode.getBoundingClientRect().bottom - Math.min(top.getBoundingClientRect().top, bar.getBoundingClientRect().top)) + 14 + 'px'; }   // 아래 탭·단추 위에 띄운다
    t.innerHTML = '<div class="toast"><span>' + esc(text) + '</span>' + (act ? '<button type="button" data-act="' + act.act + '"' + (act.id ? ' data-id="' + act.id + '"' : '') + '>' + esc(act.label) + '</button>' : '') + '</div>';
    tt = setTimeout(function () { t.innerHTML = ''; }, 4500);
  };

  /* ---------- 파일 ---------- */
  S.download = function (name, blob) { var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000); };
  S.csv = function (name, rows) { S.download(name, new Blob(['﻿' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' })); };
  /* 자료 한 쪽을 캔버스에 그린다. 1쪽은 요점, 2쪽부터는 강의 순서대로 쓰는 정리 노트. 워터마크는 모든 쪽에 찍는다 */
  S.page = function (mat, who, no) {
    var c = document.createElement('canvas'); c.width = 1240; c.height = 1754; var x = c.getContext('2d'), ff = '"DemoKit Sans KR",sans-serif', D = S.data;
    var put = function (font, color, t, px, py) { x.font = font + ' ' + ff; x.fillStyle = color; x.fillText(t, px, py); };
    var list = function (items, y) { items.forEach(function (t, i) { put('700 34px', '#3C3C3C', i + 1 + '.', 110, y); x.font = '400 34px ' + ff; var line = ''; t.split(' ').forEach(function (w) { if (line && x.measureText(line + w).width > 920) { x.fillText(line, 170, y); y += 56; line = ''; } line += w + ' '; }); x.fillText(line, 170, y); y += 84; }); return y; };
    var box = function (t, y, n) { put('700 30px', '#1A1A1A', t, 110, y); x.fillStyle = '#DADADA'; for (var i = 1; i <= n; i++) x.fillRect(110, y + 16 + i * 64, 1020, 2); return y + n * 64 + 96; };
    x.fillStyle = '#fff'; x.fillRect(0, 0, 1240, 1754); put('600 28px', '#585858', S.api.sn(mat.subj) + (no > 1 ? ' · ' + mat.title : ''), 110, 160);
    var L = S.api.lectures(mat.subj), l = L.length ? L[(no - 2) % L.length] : { title: '정리 노트', pos: 0 };
    put('700 ' + (no > 1 ? 48 : 60) + 'px', '#1A1A1A', no > 1 ? (l.pos ? l.pos + '강 ' : '') + l.title : mat.title, 110, 240); x.fillStyle = '#1465FF'; x.fillRect(110, 280, 1020, 5);
    if (no === 1) { var y = list(mat.body, 380); if (y < 1300) box('덧붙일 내용', y + 50, Math.floor((1560 - y) / 64) - 1); }
    else { var k = D.NOTES[l.id] ? list(D.NOTES[l.id], 380) + 30 : 380; k = box('핵심 정리', k, k > 400 ? 3 : 5); k = box('예제 풀이', k, Math.floor((1640 - k - 340) / 64)); box('다시 볼 것', k, 2); }
    x.save(); x.globalAlpha = 0.16; x.fillStyle = '#1125AC'; x.font = '700 40px ' + ff; x.translate(620, 877); x.rotate(-Math.PI / 6);
    x.textAlign = 'center'; for (var r = -7; r <= 7; r++) for (var cx = -1; cx <= 1; cx++) x.fillText(who, cx * 780 + (r % 2 ? 390 : 0), r * 190); x.restore();
    x.textAlign = 'left'; put('400 24px', '#585858', who, 110, 1690); x.textAlign = 'right'; x.fillText(no + ' / ' + mat.pages + '쪽', 1130, 1690);
    return c;
  };
  /* 쪽마다 JPEG 한 장을 담은 PDF. 화면이 멈추지 않게 한 쪽씩 그린다 */
  S.pdf = function (mat, who, done) {
    var parts = [], len = 0, off = [], n = mat.pages, enc = function (s) { var u = new Uint8Array(s.length); for (var k = 0; k < s.length; k++) u[k] = s.charCodeAt(k); return u; };
    var put = function (d) { if (typeof d === 'string') d = enc(d); parts.push(d); len += d.length; }, obj = function (i, s) { off[i] = len; put(i + ' 0 obj\n' + s + '\nendobj\n'); };
    var draw = 'q 595 0 0 842 0 0 cm /I Do Q', kids = []; for (var i = 0; i < n; i++) kids.push(4 + i * 2 + ' 0 R');
    put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Kids[' + kids.join(' ') + ']/Count ' + n + '>>'); obj(3, '<</Length ' + draw.length + '>>\nstream\n' + draw + '\nendstream');
    (function page(p) {
      if (p > n) {
        var xr = len, N = off.length, t = 'xref\n0 ' + N + '\n0000000000 65535 f \n'; for (var q = 1; q < N; q++) t += String(off[q]).padStart(10, '0') + ' 00000 n \n';
        put(t + 'trailer<</Size ' + N + '/Root 1 0 R>>\nstartxref\n' + xr + '\n%%EOF'); return done(new Blob(parts, { type: 'application/pdf' }));
      }
      var c = S.page(mat, who, p), bin = atob(c.toDataURL('image/jpeg', 0.75).split(',')[1]), id = 4 + (p - 1) * 2;
      obj(id, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ' + (id + 1) + ' 0 R>>>>/Contents 3 0 R>>');
      off[id + 1] = len; put(id + 1 + ' 0 obj\n<</Type/XObject/Subtype/Image/Width ' + c.width + '/Height ' + c.height + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + bin.length + '>>\nstream\n'); put(bin); put('\nendstream\nendobj\n');
      setTimeout(function () { page(p + 1); }, 0);
    })(1);
  };
})(window);
