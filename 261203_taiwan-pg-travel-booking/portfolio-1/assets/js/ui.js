/* 공용 화면 도우미: 이스케이프, 금액·날짜 표기, 토스트, 모달(초점 가두기·Esc·초점 복귀) */
(function (root) {
  'use strict';
  var LANGS = ['ko', 'zh-TW', 'en', 'ja'];
  var WD = {
    ko: ['일', '월', '화', '수', '목', '금', '토'], 'zh-TW': ['日', '一', '二', '三', '四', '五', '六'],
    en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ja: ['日', '月', '火', '水', '木', '金', '土']
  };
  var MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MON_EN_L = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v, dec) { return Number(v).toLocaleString('en-US', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }); }
  function money(amount, cur) { cur = cur || 'TWD'; return cur + ' ' + num(amount, cur === 'USD' ? 2 : 0); }
  function moneyFromTWD(twd, cur) { return money(root.Store.conv(twd, cur), cur); }
  function parts(iso) { var a = String(iso).slice(0, 10).split('-').map(Number); return { y: a[0], m: a[1], d: a[2], wd: new Date(Date.UTC(a[0], a[1] - 1, a[2])).getUTCDay() }; }
  function fdate(iso, lang, o) {
    o = o || {}; var p = parts(iso), w = WD[lang] || WD.ko;
    var wd = o.wd === false ? '' : w[p.wd];
    if (lang === 'en') return (wd ? wd + ' ' : '') + p.d + ' ' + MON_EN[p.m - 1] + (o.year === false ? '' : ' ' + p.y);
    if (lang === 'ko') return (o.year === false ? '' : p.y + '년 ') + p.m + '월 ' + p.d + '일' + (wd ? ' (' + wd + ')' : '');
    return (o.year === false ? '' : p.y + '年') + p.m + '月' + p.d + '日' + (wd ? ' (' + wd + ')' : '');
  }
  function fmonth(ym, lang) {
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    if (lang === 'en') return MON_EN_L[m - 1] + ' ' + y;
    if (lang === 'ko') return y + '년 ' + m + '월';
    return y + '年' + m + '月';
  }
  function fmonthShort(m, lang) { return lang === 'en' ? MON_EN[m - 1] : (lang === 'ko' ? m + '월' : m + '月'); }

  var toastTimer = null;
  function toast(msg, opt) {
    var el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
    el.className = 'toast'; el.setAttribute('role', 'status'); el.setAttribute('data-testid', 'toast');
    el.innerHTML = '<span class="ic-check-circle" aria-hidden="true"></span><span>' + esc(msg) + '</span>';
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, (opt && opt.ms) || 2500);
  }

  // 모달: html 문자열 → 열기. 반환값 { el, close }
  function modal(html, opt) {
    opt = opt || {};
    var prev = document.activeElement;
    var scrim = document.createElement('div');
    scrim.className = 'scrim' + (opt.sheet ? ' sheet' : '') + (opt.cls ? ' ' + opt.cls : '');
    scrim.innerHTML = '<div class="modal" role="dialog" aria-modal="true"' + (opt.label ? ' aria-label="' + esc(opt.label) + '"' : '') + '>' + html + '</div>';
    document.body.appendChild(scrim);
    var box = scrim.firstChild;
    function close(v) {
      document.removeEventListener('keydown', onKey, true);
      scrim.remove();
      if (prev && prev.focus && document.contains(prev)) prev.focus();
      if (opt.onClose) opt.onClose(v);
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') {
        var f = box.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea,a[href],[tabindex="0"]');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey, true);
    scrim.addEventListener('mousedown', function (e) { if (e.target === scrim && opt.dismiss !== false) close(); });
    box.addEventListener('click', function (e) { var c = e.target.closest('[data-close]'); if (c) close(); });
    setTimeout(function () { var f = box.querySelector(opt.focus || '[autofocus],button:not([data-close]),input,select'); if (f) f.focus(); }, 0);
    return { el: box, scrim: scrim, close: close };
  }

  function confirmDlg(o) {
    return new Promise(function (resolve) {
      var m = modal('<div class="modal-h"><h2>' + esc(o.title) + '</h2></div><div class="modal-b"><p style="font-size:15px;line-height:24px">' + esc(o.body) + '</p></div>' +
        '<div class="modal-f"><button type="button" class="btn btn-outline" data-act="no">' + esc(o.no || '취소') + '</button><button type="button" class="btn ' + (o.danger ? 'btn-primary' : 'btn-ink') + '" data-act="yes">' + esc(o.yes || '확인') + '</button></div>',
      { label: o.title, onClose: function (v) { resolve(v === true); }, focus: '[data-act=no]' });
      m.el.querySelector('[data-act=yes]').onclick = function () { m.close(true); };
      m.el.querySelector('[data-act=no]').onclick = function () { m.close(false); };
    });
  }

  var LOGO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="currentColor"/><path d="M4.5 13.2c1.6-1.6 3.1-1.6 4.6 0s3.1 1.6 4.6 0 3.1-1.6 4.6 0" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/><path d="M6 16.6c1.3-1.2 2.6-1.2 3.9 0s2.6 1.2 3.9 0 2.6-1.2 3.9 0" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".75"/><path d="M12 4.6l2.3 5.2h-4.6z" fill="#fff"/></svg>';

  root.UI = { LANGS: LANGS, WD: WD, esc: esc, num: num, money: money, moneyFromTWD: moneyFromTWD, fdate: fdate, fmonth: fmonth, fmonthShort: fmonthShort, parts: parts, toast: toast, modal: modal, confirmDlg: confirmDlg, LOGO: LOGO };
})(window);
