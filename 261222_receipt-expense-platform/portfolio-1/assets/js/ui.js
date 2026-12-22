/* 모음셈 — 공용 화면 부품: 아이콘·칩·알림·대화상자·메뉴 */
(function (root) {
  'use strict';
  var M = root.Moeum, esc = M.esc;
  var UI = root.UI = {};

  UI.icon = function (name, cls) { return '<i class="fi i-' + name + (cls ? ' ' + cls : '') + '" aria-hidden="true"></i>'; };
  UI.CHIP = { pending: 'zinc', 'needs-fix': 'yellow', approved: 'lime', rejected: 'pink', deleted: 'zinc' };
  UI.chip = function (status, extra) {
    return '<span class="badge badge-' + UI.CHIP[status] + '" data-testid="status-chip" data-status="' + status + '"' + (extra || '') + '>' + esc(M.STATUS[status]) + '</span>';
  };
  UI.badge = function (color, text) { return '<span class="badge badge-' + color + '">' + esc(text) + '</span>'; };
  UI.initials = function (g) { return '<span class="ginit" aria-hidden="true">' + esc(String(g.no || '')) + '</span>'; };

  /* 알림(토스트) — 3초. html 안에 링크를 둘 수 있다 */
  var toastEl;
  UI.toast = function (html, ms) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); document.body.appendChild(toastEl); }
    toastEl.innerHTML = html; toastEl.classList.add('on');
    clearTimeout(toastEl._t); toastEl._t = setTimeout(function () { toastEl.classList.remove('on'); }, ms || 3200);
  };

  /* 대화상자: UI.dialog({title, body, actions:[{label, kind, testid, onClick(close, root)}], onOpen}) */
  UI.dialog = function (o) {
    var prev = document.activeElement;
    var wrap = document.createElement('div');
    wrap.className = 'dlg-wrap' + (o.wide ? ' dlg-wide' : '') + (o.full ? ' dlg-full' : '');
    wrap.innerHTML = '<div class="dlg-back"></div><div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t">' +
      '<h2 class="dlg-title" id="dlg-t">' + esc(o.title) + '</h2>' + (o.desc ? '<p class="dlg-desc">' + o.desc + '</p>' : '') +
      '<div class="dlg-body">' + (o.body || '') + '</div><div class="dlg-actions"></div></div>';
    var act = wrap.querySelector('.dlg-actions');
    function close() { wrap.classList.remove('on'); document.removeEventListener('keydown', onKey); setTimeout(function () { wrap.remove(); }, 160); if (prev && prev.focus) prev.focus(); }
    (o.actions || [{ label: '닫기', kind: 'plain' }]).forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (a.kind === 'plain' ? 'btn-plain' : a.kind === 'outline' ? 'btn-outline' : 'btn-dark');
      b.textContent = a.label; if (a.testid) b.setAttribute('data-testid', a.testid);
      b.addEventListener('click', function () { if (a.onClick) { if (a.onClick(close, wrap) === false) return; } close(); });
      act.appendChild(b);
    });
    function onKey(e) {
      if (e.key === 'Escape') { close(); }
      if (e.key === 'Tab') {
        var f = wrap.querySelectorAll('button,input,select,textarea,a[href],[tabindex="0"]'); if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey);
    wrap.querySelector('.dlg-back').addEventListener('click', close);
    document.body.appendChild(wrap);
    requestAnimationFrame(function () { wrap.classList.add('on'); var f = wrap.querySelector('.dlg-body input, .dlg-body textarea, .dlg-body select') || act.lastChild; if (f) f.focus(); });
    if (o.onOpen) o.onOpen(wrap, close);
    return { close: close, el: wrap };
  };
  UI.confirm = function (title, desc, okLabel, onOk, testid) {
    return UI.dialog({ title: title, desc: desc, actions: [{ label: '취소', kind: 'plain' }, { label: okLabel, testid: testid, onClick: function () { onOk(); } }] });
  };

  /* 떠 있는 메뉴: 버튼(data-menu=id)과 메뉴(#id, role=menu). 바깥 누름·Escape로 닫음 */
  UI.closeMenus = function () {
    document.querySelectorAll('.menu.on').forEach(function (m) { m.classList.remove('on'); var b = document.querySelector('[aria-controls="' + m.id + '"]'); if (b) b.setAttribute('aria-expanded', 'false'); });
  };
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-menu]');
    if (t) {
      var m = document.getElementById(t.getAttribute('data-menu'));
      var open = m && !m.classList.contains('on');
      UI.closeMenus();
      if (open) { m.classList.add('on'); t.setAttribute('aria-expanded', 'true'); var it = m.querySelector('[role=menuitem], [role=menuitemcheckbox], input'); if (it && e.detail === 0) it.focus(); }
      e.stopPropagation(); return;
    }
    if (!e.target.closest('.menu.keep')) UI.closeMenus();
    else if (e.target.closest('[role=menuitem]')) UI.closeMenus();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') UI.closeMenus();
    var m = e.target.closest && e.target.closest('.menu.on');
    if (m && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      var items = [].slice.call(m.querySelectorAll('[role=menuitem],[role=menuitemcheckbox]')); var i = items.indexOf(e.target);
      if (items.length) { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); }
    }
  });

  /* 키보드로 행 열기: [data-href] 행에서 Enter */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var r = e.target.closest && e.target.closest('[data-href]');
    if (r && r === e.target) location.hash = r.getAttribute('data-href');
  });
  document.addEventListener('click', function (e) {
    var r = e.target.closest('[data-href]');
    if (r && !e.target.closest('a,button,input,select,textarea,label')) location.hash = r.getAttribute('data-href');
  });

  /* 선택 상자(네이티브 select + 화살표) */
  UI.select = function (attrs, options, value) {
    return '<span class="select"><select ' + attrs + '>' + options.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
    }).join('') + '</select>' + UI.icon('angle-small-down', 'sel-ico') + '</span>';
  };
  UI.reduced = function () { return root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches; };

  /* 해시 경로 */
  UI.route = function () {
    var h = location.hash.replace(/^#/, '') || '/';
    var qi = h.indexOf('?'), path = qi >= 0 ? h.slice(0, qi) : h, q = new URLSearchParams(qi >= 0 ? h.slice(qi + 1) : '');
    return { path: path, parts: path.split('/').filter(Boolean), q: q };
  };
})(window);
