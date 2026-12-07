/* 공용 UI 도우미: 글자 이스케이프, 알림, 모달(포커스 복귀·Esc), 확인 창, 휴대폰 초기화 버튼 위치 */
(function (root) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var toastTimer = null;
  function toast(msg) {
    var old = document.querySelector('[data-testid=toast]'); if (old) old.remove();
    var t = document.createElement('div');
    t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('data-testid', 'toast');
    t.innerHTML = '<i class="fi fi-check" aria-hidden="true"></i><span>' + esc(msg) + '</span>';
    document.body.appendChild(t);
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.remove(); }, 4000);
  }
  var stack = [];
  function openModal(html, opts) {
    opts = opts || {};
    var wrap = document.createElement('div');
    wrap.className = 'overlay' + (opts.drawer ? ' drawer-wrap' : '');
    wrap.innerHTML = html;
    var box = wrap.firstElementChild;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    var h = box.querySelector('h2'); if (h) { if (!h.id) h.id = 'dlg-' + Date.now(); box.setAttribute('aria-labelledby', h.id); }
    var entry = { wrap: wrap, ret: document.activeElement, onClose: opts.onClose, beforeClose: opts.beforeClose };
    stack.push(entry);
    document.body.appendChild(wrap);
    document.body.classList.add('has-modal');
    wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) close(entry); });
    wrap.addEventListener('click', function (e) { var c = e.target.closest('[data-close]'); if (c && wrap.contains(c)) close(entry); });
    var f = box.querySelector('[autofocus]') || box.querySelector('input:not([type=hidden]),select,textarea,button:not([data-close])') || box;
    if (f === box) box.setAttribute('tabindex', '-1');
    setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) { /* */ } }, 0);
    return { el: box, close: function (force) { close(entry, force); } };
  }
  function close(entry, force) {
    if (!entry || stack.indexOf(entry) < 0) return;
    if (!force && entry.beforeClose && entry.beforeClose() === false) return;
    stack.splice(stack.indexOf(entry), 1);
    entry.wrap.remove();
    if (!stack.length) document.body.classList.remove('has-modal');
    if (entry.onClose) entry.onClose();
    if (entry.ret && entry.ret.focus && document.contains(entry.ret)) try { entry.ret.focus({ preventScroll: true }); } catch (e) { /* */ }
  }
  function closeTop() { if (stack.length) close(stack[stack.length - 1]); }
  function confirmBox(o) {
    var m = openModal('<div class="modal" style="width:min(420px,100%)"><div class="modal-hd"><h2>' + esc(o.title) + '</h2><button type="button" class="icon-btn" data-close aria-label="닫기"><i class="fi fi-x"></i></button></div>' +
      '<div class="modal-bd"><p>' + esc(o.body) + '</p></div><div class="modal-ft"><button type="button" class="btn btn-line" data-close>' + esc(o.cancel || '취소') + '</button>' +
      '<button type="button" class="btn ' + (o.danger ? 'btn-danger' : 'btn-primary') + '" data-ok data-testid="confirm-ok">' + esc(o.ok || '확인') + '</button></div></div>');
    m.el.querySelector('[data-ok]').addEventListener('click', function () { m.close(true); o.onOk && o.onOk(); });
    return m;
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && stack.length) { e.preventDefault(); closeTop(); }
  });
  // 휴대폰: [초기화]는 바닥글의 빈 자리까지 내려왔을 때만 보인다(주 버튼과 겹치지 않게)
  function bottomCheck() {
    var el = document.scrollingElement || document.documentElement;
    var at = el.scrollTop + innerHeight >= el.scrollHeight - 80;
    document.body.classList.toggle('at-bottom', at);
  }
  addEventListener('scroll', bottomCheck, { passive: true }); addEventListener('resize', bottomCheck);
  root.UI = { esc: esc, toast: toast, openModal: openModal, closeTop: closeTop, confirm: confirmBox, bottomCheck: bottomCheck, stackSize: function () { return stack.length; } };
})(window);
