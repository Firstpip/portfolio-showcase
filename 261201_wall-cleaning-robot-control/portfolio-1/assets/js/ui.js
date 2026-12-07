/* 공통 UI 도우미: 아이콘, 상태 표시, 모달, 드롭다운, 토스트, 파일 내려받기 */
(function (root) {
  'use strict';
  var ui = {};

  ui.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  ui.icon = function (name, cls) {
    var body = (root.ICONS || {})[name] || '';
    return '<svg xmlns="http://www.w3.org/2000/svg" class="icon ' + (cls || '') + '" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + '</svg>';
  };
  ui.img = function (name) { return 'assets/img/' + name + '.webp'; };
  ui.num = function (n, d) { return Number(n).toLocaleString('ko-KR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  ui.won = function (n) { return Number(Math.round(n)).toLocaleString('ko-KR') + '원'; };
  ui.initials = function (name) { return String(name).slice(-2); };

  /* 상태: 색 + 모양 + 글자 */
  ui.statusMark = function (status) {
    var s = api.STATUS[status] || api.STATUS.idle;
    return '<span class="state-mark state-' + s.shape + ' text-' + s.color + '" aria-hidden="true"></span>';
  };
  ui.statusText = function (status, attrs) {
    var s = api.STATUS[status] || api.STATUS.idle;
    return '<span class="state-label" data-testid="robot-status" data-status="' + status + '" ' + (attrs || '') + '>' + ui.statusMark(status) + '<span>' + s.label + '</span></span>';
  };
  ui.statusBadge = function (status) {
    var s = api.STATUS[status] || api.STATUS.idle;
    return '<span class="badge badge-state bg-' + (s.color === 'secondary' ? 'secondary' : s.color) + '-lt">' + ui.statusMark(status) + s.label + '</span>';
  };

  /* 토스트 */
  ui.toast = function (msg, kind) {
    var rootEl = document.getElementById('toast-root');
    var t = document.createElement('div');
    t.className = 'app-toast' + (kind ? ' app-toast-' + kind : '');
    t.innerHTML = ui.icon(kind === 'error' ? 'alert-triangle' : kind === 'info' ? 'info-circle' : 'circle-check') + '<span>' + ui.esc(msg) + '</span>';
    rootEl.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 200); }, 3200);
  };
  /* 클립보드 복사(지원하지 않는 환경은 선택 후 execCommand) */
  ui.copy = function (text, label) {
    var done = function () { ui.toast((label || '내용') + ' 복사 완료: ' + text); };
    var fallback = function () {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { /* */ } ta.remove(); done();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  };
  /* 입력 검사: 비어 있으면 오류 문구와 초점 */
  ui.require = function (m, sel, errKey, msg) {
    var f = m.querySelector(sel), v = f.value.trim(), box = m.querySelector('[data-err=' + errKey + ']');
    f.classList.toggle('is-invalid', !v); if (box) box.textContent = v ? '' : msg;
    return v ? v : null;
  };

  /* 모달 (Tabler .modal 모양) */
  var lastFocus = null;
  ui.modal = function (opts) {
    ui.closeModal(true);
    lastFocus = document.activeElement;
    var host = document.getElementById('modal-root');
    var size = opts.size ? ' modal-' + opts.size : '';
    host.innerHTML =
      '<div class="modal-backdrop fade show"></div>' +
      '<div class="modal modal-blur fade show" style="display:block" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="modal-dialog modal-dialog-centered' + size + '" role="document"><div class="modal-content' + (opts.status ? '' : '') + '">' +
      (opts.status ? '<div class="modal-status bg-' + opts.status + '"></div>' : '') +
      '<div class="modal-header"><h2 class="modal-title" id="modal-title">' + ui.esc(opts.title) + '</h2>' +
      '<button type="button" class="btn-close btn-close-44" data-close aria-label="닫기"></button></div>' +
      '<div class="modal-body">' + opts.body + '</div>' +
      (opts.footer ? '<div class="modal-footer">' + opts.footer + '</div>' : '') +
      '</div></div></div>';
    document.body.classList.add('modal-open');
    var modalEl = host.querySelector('.modal');
    modalEl.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) { e.preventDefault(); ui.closeModal(); if (opts.onCancel) opts.onCancel(); }
      else if (e.target === modalEl) { ui.closeModal(); if (opts.onCancel) opts.onCancel(); }
    });
    modalEl.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); ui.closeModal(); if (opts.onCancel) opts.onCancel(); }
      if (e.key === 'Tab') {
        var f = modalEl.querySelectorAll('button:not([disabled]),input:not([disabled]),select,textarea,a[href],[tabindex="0"]');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    if (opts.onMount) opts.onMount(modalEl);
    var focusEl = modalEl.querySelector('[autofocus]') || modalEl.querySelector('.modal-body input, .modal-body select, .modal-body textarea, .modal-footer .btn');
    if (focusEl) focusEl.focus();
    return modalEl;
  };
  ui.closeModal = function (silent) {
    var host = document.getElementById('modal-root');
    if (!host || !host.innerHTML) return;
    host.innerHTML = '';
    document.body.classList.remove('modal-open');
    if (!silent && lastFocus && document.contains(lastFocus)) lastFocus.focus();
  };
  ui.confirm = function (opts) {
    return new Promise(function (ok) {
      ui.modal({
        title: opts.title, status: opts.status || 'danger', size: 'sm',
        body: '<div class="text-center py-2">' + ui.icon(opts.icon || 'alert-triangle', 'icon-lg mb-2 text-' + (opts.status || 'danger')) + '<p class="mb-0">' + opts.body + '</p></div>',
        footer: '<div class="w-100"><div class="row g-2"><div class="col"><button type="button" class="btn w-100" data-close data-testid="confirm-cancel">취소</button></div>' +
          '<div class="col"><button type="button" class="btn btn-' + (opts.status || 'danger') + ' w-100" data-ok data-testid="confirm-ok">' + ui.esc(opts.ok || '실행') + '</button></div></div></div>',
        onCancel: function () { ok(false); },
        onMount: function (m) { m.querySelector('[data-ok]').addEventListener('click', function () { ui.closeModal(); ok(true); }); m.querySelector('[data-testid=confirm-cancel]').focus(); }
      });
    });
  };

  /* 진행률 실시간 반영: [data-progress-of=ID] 숫자, [data-progress-bar-of=ID] 막대 */
  root.addEventListener('wn:progress', function (e) {
    var d = e.detail;
    document.querySelectorAll('[data-progress-of="' + d.id + '"]').forEach(function (n) { n.textContent = d.progress + '%'; });
    document.querySelectorAll('[data-progress-bar-of="' + d.id + '"]').forEach(function (b) { b.style.width = d.progress + '%'; b.setAttribute('aria-valuenow', d.progress); });
  });

  /* 드롭다운: [data-dd] 버튼 다음 형제 .dropdown-menu */
  ui.closeDropdowns = function (except) {
    document.querySelectorAll('.dropdown-menu.show').forEach(function (m) {
      if (m === except) return;
      m.classList.remove('show');
      var b = m.parentElement.querySelector('[data-dd]'); if (b) b.setAttribute('aria-expanded', 'false');
    });
  };
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-dd]');
    if (t) {
      e.preventDefault();
      var menu = t.parentElement.querySelector('.dropdown-menu');
      var open = !menu.classList.contains('show');
      ui.closeDropdowns(menu);
      menu.classList.toggle('show', open);
      t.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { var first = menu.querySelector('a,button'); if (first && e.detail === 0) first.focus(); }
      return;
    }
    if (!e.target.closest('.dropdown-menu')) ui.closeDropdowns();
    else if (e.target.closest('.dropdown-item')) setTimeout(function () { ui.closeDropdowns(); }, 0);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var open = document.querySelector('.dropdown-menu.show');
      if (open) { var b = open.parentElement.querySelector('[data-dd]'); ui.closeDropdowns(); if (b) b.focus(); }
    }
  });

  /* 파일 내려받기 */
  ui.downloadText = function (name, text, type) {
    var blob = new Blob(['﻿' + text], { type: type || 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  ui.downloadFile = function (href, name) {
    var a = document.createElement('a'); a.href = href; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 200);
  };
  ui.csv = function (rows) { return rows.map(function (r) { return r.map(function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n'); };

  /* 작은 꺾은선(SVG) */
  ui.sparkline = function (vals, opts) {
    opts = opts || {};
    var w = opts.w || 276, h = opts.h || 40, max = Math.max.apply(null, vals), min = opts.min != null ? opts.min : Math.min.apply(null, vals);
    var step = w / (vals.length - 1);
    var pts = vals.map(function (v, i) { return [i * step, h - 2 - ((v - min) / (max - min || 1)) * (h - 4)]; });
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    var area = opts.fill ? '<path d="' + d + ' L' + w + ' ' + h + ' L0 ' + h + ' Z" fill="currentColor" opacity=".16"/>' : '';
    if (opts.second) {
      var d2 = opts.second.map(function (v, i) { return (i ? 'L' : 'M') + (i * w / (opts.second.length - 1)).toFixed(1) + ' ' + (h - 2 - ((v - min) / (max - min || 1)) * (h - 4)).toFixed(1); }).join(' ');
      area += '<path d="' + d2 + '" fill="none" stroke="#a3a3a3" stroke-width="1.5" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>';
    }
    return '<svg class="wn-spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" width="100%" height="' + h + '" role="img" aria-label="' + ui.esc(opts.label || '추이') + '">' + area + '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>' + (opts.second ? '' : '') + '</svg>';
  };
  ui.bars = function (vals, opts) {
    opts = opts || {};
    var w = opts.w || 240, h = opts.h || 40, max = Math.max.apply(null, vals) || 1, bw = w / vals.length, bmin = opts.min || 0;
    return '<svg class="wn-spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" width="100%" height="' + h + '" role="img" aria-label="' + ui.esc(opts.label || '막대') + '">' +
      vals.map(function (v, i) { var bh = Math.max(2, (v - bmin) / (max - bmin || 1) * (h - 2)); return '<rect x="' + (i * bw + bw * 0.2).toFixed(1) + '" y="' + (h - bh).toFixed(1) + '" width="' + (bw * 0.6).toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="1" fill="currentColor"/>'; }).join('') + '</svg>';
  };

  root.ui = ui;
})(window);
