/* 공통 틀: 사이드바(구역 탭·메뉴)·상단 바·바닥글·해시 라우터 */
(function (W) {
  'use strict';
  var C = W.CD, icon = C.icon, esc = C.esc;

  function navItem(it, active) {
    return '<li><a href="' + it.href + '"' + (it.tid ? ' data-testid="' + it.tid + '"' : '') + (active ? ' aria-current="page"' : '') + '><span>' + icon(it.icon) + '<span>' + esc(it.label) + '</span>' +
      (it.count ? '<span class="cnt">' + it.count + '</span>' : '') + (it.isNew ? '<span class="new">새 글</span>' : '') + '</span></a></li>';
  }

  /* cfg: {brandBadge, homeHref, sections:[{key,label,items}], items, help:{label,items}, top:{search, right}, foot, active, section, acct} */
  function sidebar(cfg) {
    var h = '<a class="brand" href="' + cfg.homeHref + '" aria-label="카드다리 홈"><span class="brand-mark" aria-hidden="true"><i></i></span><span class="brand-name">카드다리</span><span class="brand-badge">' + esc(cfg.brandBadge) + '</span></a>';
    if (cfg.acct) h += cfg.acct;
    var items;
    if (cfg.sections) {
      h += '<div class="sec-tabs" role="tablist" aria-label="구역">' + cfg.sections.map(function (s) {
        return '<button role="tab" data-act="sec" data-sec="' + s.key + '" aria-selected="' + (s.key === cfg.section) + '"><span>' + esc(s.label) + '</span></button>';
      }).join('') + '</div>';
      var sec = cfg.sections.find(function (s) { return s.key === cfg.section; }) || cfg.sections[0];
      items = sec.items;
    } else items = cfg.items;
    var groups = [[]];
    items.forEach(function (it) { if (it.div) groups.push([]); else groups[groups.length - 1].push(it); });
    h += groups.map(function (g, i) { return (i ? '<div class="nav-div"></div>' : '') + '<ul class="nav">' + g.map(function (it) { return navItem(it, it.key === cfg.active); }).join('') + '</ul>'; }).join('');
    if (cfg.help) {
      h += '<div class="nav-div"></div><div class="nav-label">' + esc(cfg.help.label) + '</div><ul class="nav">' + cfg.help.items.map(function (it) { return navItem(it, it.key === cfg.active); }).join('') + '</ul>';
    }
    return h;
  }

  function mount(cfg) {
    document.body.innerHTML = '<div id="app"></div><div id="layer"></div>';
  }

  /* 라우터 */
  function parse() {
    var raw = (location.hash || '#/').slice(1);
    var q = {}, qi = raw.indexOf('?');
    if (qi >= 0) { raw.slice(qi + 1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); raw = raw.slice(0, qi); }
    var parts = raw.split('/').filter(Boolean).map(decodeURIComponent);
    return { path: '/' + parts.join('/'), parts: parts, q: q };
  }
  function go(h) { if (location.hash === h) W.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = h; }

  W.Shell = { sidebar: sidebar, parse: parse, go: go, mount: mount };
})(window);
