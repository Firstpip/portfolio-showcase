/* ondo shop · 고객 화면 (해시 라우터, 정적·빌드 없음) */
(function () {
  'use strict';
  var S = OD.load();
  var ui = {
    banner: 0, homePage: {}, list: { chip: 'all', shipsMine: false, hideSold: false, page: 1 }, listKey: '',
    sel: {}, selPid: null, msg: '', pdTab: 'details',
    co: { pay: null, krAddr: '', poBox: '', name: '', phone: '', errors: {}, editAddr: false, placing: false, open: null }
  };

  /* ---------- 문구 ---------- */
  function lang() { return S.settings.langs[S.prefs.lang] === false ? 'en' : S.prefs.lang; }
  function langs() { return I18N.LANGS.filter(function (l) { return S.settings.langs[l] !== false; }); }
  function t(k, v) {
    var s = (I18N.L[lang()] && I18N.L[lang()][k]) || I18N.L.en[k] || k;
    if (v) Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); });
    return s;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function cur() { return S.prefs.cur; }
  function country() { return S.prefs.country; }
  function money(minor, c) { return OD.fmt(minor, c || cur(), true); }
  function pLocal(krw) { return OD.priceLocal(S, krw, cur()); }
  function pname(p) { var s = p.sub && p.sub[lang()]; return esc(p.name) + (lang() !== 'en' && s ? ' <span class="sub-nm">' + esc(s) + '</span>' : ''); }
  function dstr(iso) { return I18N.dateStr(lang(), iso); }
  function rstr(a, b) { return I18N.rangeStr(lang(), a, b); }
  function save() { OD.save(S); }

  /* ---------- 아이콘(선 아이콘, 20px) ---------- */
  var IC = {
    pin: '<path d="M10 18s6-5.3 6-10a6 6 0 1 0-12 0c0 4.7 6 10 6 10z"/><circle cx="10" cy="8" r="2"/>',
    caret: '<path d="M5 7.5h10L10 13z" stroke-width="0" fill="currentColor"/>',
    cart: '<path d="M2 3h2.2l2 10h9.3l1.8-7H5.2"/><circle cx="7.5" cy="16.5" r="1.2"/><circle cx="14.5" cy="16.5" r="1.2"/>',
    menu: '<path d="M3 5h14M3 10h14M3 15h14"/>',
    chevR: '<path d="M8 4l6 6-6 6"/>', chevL: '<path d="M12 4l-6 6 6 6"/>', chevD: '<path d="M5 8l5 5 5-5"/>',
    close: '<path d="M5 5l10 10M15 5L5 15"/>', check: '<path d="M4 10.5l4 4 8-9"/>', minus: '<path d="M5 10h10"/>', plus: '<path d="M10 5v10M5 10h10"/>',
    search: '<circle cx="9" cy="9" r="5.5"/><path d="M13 13l4 4"/>', info: '<circle cx="10" cy="10" r="7.5"/><path d="M10 9v5M10 6.5v.1"/>',
    alert: '<circle cx="10" cy="10" r="7.5"/><path d="M10 6v5M10 13.5v.1"/>', box: '<path d="M3 6.5L10 3l7 3.5v7L10 17l-7-3.5z"/><path d="M3 6.5L10 10l7-3.5M10 10v7"/>',
    truck: '<path d="M2 5h10v8H2zM12 8h3.5L18 11v2h-6"/><circle cx="5.5" cy="14.5" r="1.5"/><circle cx="14.5" cy="14.5" r="1.5"/>',
    clip: '<rect x="5" y="4" width="10" height="13" rx="1.5"/><path d="M8 4V3h4v1"/>', trash: '<path d="M4 6h12M8 6V4h4v2M6 6l1 11h6l1-11"/>'
  };
  function ic(n, cls, sw) {
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.6) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>';
  }

  /* ---------- 라우팅 ---------- */
  function route() {
    var h = location.hash || '#/home', q = {}, path = h.slice(1), i = path.indexOf('?');
    if (i >= 0) { path.slice(i + 1).split('&').forEach(function (kv) { var a = kv.split('='); if (a[0]) q[a[0]] = decodeURIComponent(a[1] || ''); }); path = path.slice(0, i); }
    var parts = path.split('/').filter(Boolean);
    return { parts: parts, q: q, path: path };
  }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }

  /* ---------- 공통 조각 ---------- */
  function cartCount() { return S.cart.reduce(function (s, x) { return s + x.qty; }, 0); }
  function user() { return S.session.user ? OD.CUSTOMERS[S.session.user] : null; }
  function header(r) {
    var u = user(), n = cartCount(), artistId = (r.parts[0] === 'artist' && r.parts[1]) || (r.parts[0] === 'product' && OD.product(S, r.parts[1]) && OD.product(S, r.parts[1]).artist);
    var a = artistId && OD.artist(artistId);
    var langMenu = langs().map(function (l) { return '<button role="menuitemradio" aria-checked="' + (l === lang()) + '" data-act="lang" data-v="' + l + '">' + I18N.L[l].langName + (l === lang() ? ic('check', 'icon-s') : '') + '</button>'; }).join('');
    var curMenu = ['USD', 'JPY', 'CNY', 'MXN'].map(function (c) { return '<button role="menuitemradio" aria-checked="' + (c === cur()) + '" data-act="cur" data-v="' + c + '">' + c + ' ' + OD.CURRENCIES[c].sym + (c === cur() ? ic('check', 'icon-s') : '') + '</button>'; }).join('');
    return '<header class="hd" data-role="site-header"><div class="hd-row">' +
      '<div class="hd-left"><a class="logo" href="#/home" aria-label="ondo shop home"><b>ondo</b>shop</a>' +
      (a ? '<span class="hd-sep hd-d"></span><a class="hd-artist hd-d" href="#/artist/' + a.id + '/all">' + esc(a.name) + '</a>' : '') +
      '<span class="hd-sep hd-d"></span>' +
      '<div class="dd hd-d"><button class="hd-item" data-act="menu" data-v="lang" aria-haspopup="true" aria-expanded="false">' + I18N.L[lang()].langName.replace('Español', 'ES') + ic('caret', 'caret') + '</button><div class="menu" role="menu" hidden data-menu="lang">' + langMenu + '</div></div>' +
      '<span class="hd-sep hd-d"></span>' +
      '<div class="dd hd-d"><button class="hd-item" data-act="menu" data-v="cur" aria-haspopup="true" aria-expanded="false">' + cur() + ' ' + OD.CURRENCIES[cur()].sym + ic('caret', 'caret') + '</button><div class="menu" role="menu" hidden data-menu="cur">' + curMenu + '</div></div>' +
      '</div><div class="hd-right">' +
      '<button class="hd-item hd-d" data-act="country" aria-label="' + t('shipTo') + ' ' + t(country()) + '">' + ic('pin', 'icon-s') + country() + '</button><span class="hd-sep hd-d"></span>' +
      '<a class="hd-item" href="#/cart" data-role="header-cart" aria-label="' + t('cartCount', { n: n }) + '"><span class="hd-d">' + t('cart') + '</span><span class="hd-m">' + ic('cart') + '</span><span class="cart-count" data-role="header-cart-count">' + n + '</span></a>' +
      '<span class="hd-sep hd-d"></span>' +
      (u ? '<div class="dd right hd-d"><button class="hd-item" data-act="menu" data-v="acct" aria-haspopup="true" aria-expanded="false"><span data-role="account-name">' + esc(u.name.split(' ')[0]) + '</span>' + ic('caret', 'caret') + '</button><div class="menu" role="menu" hidden data-menu="acct">' +
        '<a role="menuitem" href="#/my/orders">' + t('orderHistory') + '</a><a role="menuitem" href="#/login">' + t('myAccount') + '</a><button role="menuitem" data-act="logout">' + t('logOut') + '</button></div></div>'
        : '<a class="hd-item hd-d" href="#/login">' + t('logIn') + '</a>') +
      '<span class="hd-sep hd-d"></span><a class="hd-item hd-d" href="#/help">' + t('help') + '</a>' +
      '<button class="icon-btn hd-m" data-act="mmenu" aria-label="' + t('menu') + '">' + ic('menu') + '</button>' +
      '</div></div></header>' +
      '<div class="shipbar">' + '<span style="display:flex;gap:4px;align-items:center">' + ic('pin', 'icon-s') + t('shipTo') + ' ' + t(country()) + '</span><button class="lnk" data-act="country">' + t('change') + '</button></div>';
  }
  function footer() {
    return '<footer class="ft"><div class="ft-in"><div class="ft-links">' +
      '<button data-act="info" data-v="terms">' + t('terms') + '</button><button data-act="info" data-v="privacy">' + t('privacy') + '</button>' +
      '<a href="#/help">' + t('help') + '</a><a href="admin.html#/dashboard" data-role="footer-admin">' + t('sellerAdmin') + '</a></div>' +
      '<div class="ft-brand">ondo shop</div><div class="ft-note">시연용 프로토타입 · 샘플 데이터</div></div></footer>';
  }
  function badges(p) {
    var b = [], allOut = OD.totalStock(p) === 0;
    if (p.preorder) b.push('<span class="badge badge-pre" data-role="badge">' + t('preorder') + '</span>');
    if (allOut) b.push('<span class="badge badge-neutral" data-role="badge">' + t('soldOut') + '</span>');
    else if (p.options.some(function (o) { return o.stock > 0 && o.stock <= 5; })) b.push('<span class="badge badge-low" data-role="badge">' + t('lowStock') + '</span>');
    return b.length ? '<div class="badges">' + b.join('') + '</div>' : '';
  }
  function fromPrice(p) {
    return money(pLocal(p.krw));
  }
  function card(p) {
    var out = OD.totalStock(p) === 0, n = p.options.length;
    var meta = (n > 1 ? t('versions', { n: n }) + ' · ' : '') + OD.weightRange(p);
    return '<a class="card' + (out ? ' out' : '') + '" href="#/product/' + p.id + '" data-role="product-card">' +
      '<div class="thumb" data-role="thumb"><img src="' + p.img + '" alt="" loading="lazy" width="400" height="400">' + (out ? '<span class="out-label">' + t('soldOut') + '</span>' : '') + '</div>' +
      '<div class="cap"><p class="nm" data-role="name">' + pname(p) + '</p><strong class="pr" data-role="price">' + fromPrice(p) + '</strong>' +
      '<div class="tx">' + t('inclTax') + '</div><div class="meta">' + meta + '</div>' + badges(p) + '</div></a>';
  }
  function productsOf(aid) { return S.products.filter(function (p) { return p.artist === aid && p.malls.indexOf(country()) >= 0; }); }

  /* ---------- 홈 ---------- */
  var BANNERS = [
    { pid: 'p01', img: 'assets/img/banner-lumia.webp', bg: '#5B3A8E', fg: '#FFFFFF', title: 'LUMIA [Afterglow]',
      sub: { en: '2nd mini album out now · Photobook A, B and Jewel', ja: '2ndミニアルバム発売中 · Photobook A・B・Jewel', 'zh-CN': '第二张迷你专辑现已发售 · Photobook A、B、Jewel', es: '2.º mini álbum ya disponible · Photobook A, B y Jewel' }, href: '#/product/p01' },
    { pid: 'p12', img: 'assets/img/banner-oddhour.webp', bg: '#1F3A5F', fg: '#FFFFFF', title: 'ODD HOUR Late Hours',
      sub: { en: 'Tour DVD, tote bag and keyrings', ja: 'ツアーDVD・トート・キーリング', 'zh-CN': '巡演DVD、托特包和钥匙扣', es: 'DVD de la gira, bolsa y llaveros' }, href: '#/artist/oddhour/all' },
    { pid: 'p08', img: 'assets/img/banner-seasons.webp', bg: '#C9B79C', fg: '#111111', dark: true, title: 'LUMIA 2027 Season\'s Greetings',
      sub: { en: 'Pre-order now · ships from Jan 15', ja: '予約受付中 · 1月15日から発送', 'zh-CN': '预售中 · 1月15日起发货', es: 'Preventa · se envía desde el 15 ene' }, href: '#/product/p08' }
  ];
  function pageHome() {
    var b = BANNERS[ui.banner], N = BANNERS.length;
    var nav = '<div class="banner-nav"><span class="banner-track"><i style="width:' + Math.round((ui.banner + 1) / N * 100) + '%"></i></span><span class="banner-no" style="color:' + b.fg + '">' + String(ui.banner + 1).padStart(2, '0') + '<span>|</span>' + String(N).padStart(2, '0') + '</span></div>';
    var html = '<section class="banner' + (b.dark ? ' dark' : '') + '" data-role="home-banner" style="background:' + b.bg + '" aria-roledescription="carousel" aria-label="Featured">' +
      '<div class="banner-in"><button class="banner-arrow l" data-act="banner" data-v="-1" aria-label="' + t('prev') + '"><i style="color:' + b.fg + '">' + ic('chevL') + '</i></button>' +
      '<a class="banner-photo" href="' + b.href + '" style="background:' + b.bg + '"><img src="' + b.img + '" alt="" width="367" height="275"></a>' +
      '<div class="banner-text" style="color:' + b.fg + ';--bbg:' + b.bg + '"><h2 class="banner-title">' + esc(b.title) + '</h2><div class="banner-sub">' + esc(b.sub[lang()] || b.sub.en) + '</div>' +
      nav + '</div>' + nav.replace('banner-nav', 'banner-nav m') +
      '<button class="banner-arrow r" data-act="banner" data-v="1" aria-label="' + t('next') + '"><i style="color:' + b.fg + '">' + ic('chevR') + '</i></button></div></section>';
    html += '<div class="wrap"><section class="sec"><h2 class="sec-title" data-role="section-title">' + t('recArtists') + '</h2><div class="artists">' +
      OD.ARTISTS.map(function (a) { return '<a class="artist" href="#/artist/' + a.id + '/all"><span class="artist-tile" style="background:' + a.color + '">' + esc(a.name) + '</span><span class="artist-name">' + esc(a.name) + '</span></a>'; }).join('') +
      '</div><button class="pill" data-act="artists"><span>' + ic('search', 'icon-s') + t('artistBtn') + '</span></button></section>';
    ['lumia', 'oddhour', 'seventhtide'].forEach(function (aid) {
      var a = OD.artist(aid), list = productsOf(aid), pages = Math.max(1, Math.ceil(list.length / 4)), pg = Math.min(ui.homePage[aid] || 0, pages - 1);
      html += '<section class="asec"><div class="aband" style="background:' + a.color + '"><span class="now-tag">' + t('now') + '</span><a href="#/artist/' + aid + '/all">' + esc(a.name) + ic('chevR', 'icon-s', 2.2) + '</a></div>' +
        '<div class="asec-body"><div class="grid4">' + list.slice(pg * 4, pg * 4 + 4).map(card).join('') + '</div>' +
        '<div class="pager"><button class="pg-btn" data-act="hpage" data-a="' + aid + '" data-v="-1" aria-label="' + t('prev') + '"' + (pg === 0 ? ' disabled' : '') + '>' + ic('chevL', 'icon-s') + '</button>' +
        '<span class="pg-no">' + String(pg + 1).padStart(2, '0') + '<span>|</span>' + String(pages).padStart(2, '0') + '</span>' +
        '<button class="pg-btn" data-act="hpage" data-a="' + aid + '" data-v="1" aria-label="' + t('next') + '"' + (pg >= pages - 1 ? ' disabled' : '') + '>' + ic('chevR', 'icon-s') + '</button></div></div></section>';
    });
    return html + '</div>';
  }

  /* ---------- 목록 ---------- */
  var CATS = ['all', 'album', 'merch', 'dvd'];
  function pageList(r) {
    var aid = r.parts[1], cat = CATS.indexOf(r.parts[2]) >= 0 ? r.parts[2] : 'all', a = OD.artist(aid);
    if (!a) return notFound();
    var key = aid + '/' + cat; if (ui.listKey !== key) { ui.listKey = key; ui.list.chip = 'all'; ui.list.page = 1; }
    var base = productsOf(aid).filter(function (p) { return cat === 'all' || p.cat === cat; });
    var lines = []; base.forEach(function (p) { if (lines.indexOf(p.line) < 0) lines.push(p.line); });
    var f = ui.list, items = base.filter(function (p) {
      if (f.chip !== 'all' && p.line !== f.chip) return false;
      if (f.shipsMine && p.noShip.indexOf(country()) >= 0) return false;
      if (f.hideSold && OD.totalStock(p) === 0) return false;
      return true;
    });
    var per = 15, pages = Math.max(1, Math.ceil(items.length / per)); if (f.page > pages) f.page = pages;
    var html = '<h1 class="sr">' + esc(a.name) + ' · ' + t(cat) + '</h1><nav class="cat-tabs" aria-label="Category"><div class="tabs" data-role="category-tabs">' +
      CATS.map(function (c) { return '<a class="tab" data-role="category-tab" href="#/artist/' + aid + '/' + c + '"' + (c === cat ? ' aria-current="page"' : '') + '>' + t(c) + '</a>'; }).join('') + '</div></nav>' +
      '<div class="chips" role="group" aria-label="Line">' + ['all'].concat(lines).map(function (l) {
        return '<button class="chip" data-role="filter-chip" data-act="chip" data-v="' + esc(l) + '" aria-pressed="' + (f.chip === l) + '"><span>' + (l === 'all' ? t('all') : esc(l)) + '</span></button>'; }).join('') + '</div>' +
      '<div class="gap-band"></div><div class="wrap"><div class="filters">' +
      '<label class="check"><span class="cbox"><input type="checkbox" data-act="flt" data-v="shipsMine"' + (f.shipsMine ? ' checked' : '') + '><i></i></span>' + t('shipsMine') + '</label>' +
      '<label class="check"><span class="cbox"><input type="checkbox" data-act="flt" data-v="hideSold"' + (f.hideSold ? ' checked' : '') + '><i></i></span>' + t('hideSoldOut') + '</label></div>';
    if (!items.length) html += '<div class="list-empty"><p>' + t('noMatch') + '</p><button class="btn btn-ghost" data-act="clearflt">' + t('clearFilters') + '</button></div>';
    else {
      html += '<div class="grid5">' + items.slice((f.page - 1) * per, f.page * per).map(card).join('') + '</div>';
      if (pages > 1) { html += '<div class="pager list-pager">'; for (var i = 1; i <= pages; i++) html += '<button class="pg-num" data-act="lpage" data-v="' + i + '"' + (i === f.page ? ' aria-current="page"' : '') + ' aria-label="' + t('pageOf', { n: i }) + '">' + i + '</button>'; html += '</div>'; }
    }
    return html + '</div><div style="height:80px"></div>';
  }

  /* ---------- 상세 ---------- */
  function selTotal(p) {
    var q = 0, amt = 0, g = 0;
    Object.keys(ui.sel).forEach(function (k) { var o = OD.option(p, k); if (!o) return; q += ui.sel[k]; amt += pLocal(OD.optKrw(p, o)) * ui.sel[k]; g += OD.optGrams(p, o) * ui.sel[k]; });
    return { q: q, amt: amt, g: g };
  }
  function pageProduct(r) {
    var p = OD.product(S, r.parts[1]); if (!p) return notFound();
    var a = OD.artist(p.artist);
    if (ui.selPid !== p.id) {
      ui.selPid = p.id; ui.sel = {}; ui.msg = ''; ui.pdTab = 'details';
      if (p.options.length === 1 && p.options[0].stock > 0) ui.sel[p.options[0].key] = 1;
    }
    var tot = selTotal(p), single = p.options.length === 1, noShip = p.noShip.indexOf(country()) >= 0;
    var etaItems = Object.keys(ui.sel).length ? Object.keys(ui.sel).map(function (k) { return { pid: p.id, opt: k, qty: ui.sel[k] }; }) : [{ pid: p.id, opt: p.options[0].key, qty: 1 }];
    var e = OD.eta(S, country(), etaItems, OD.TODAY, country() === 'CN' ? 'kr-forwarding' : 'intl');
    var gShown = tot.g || OD.optGrams(p, p.options[0]);
    var minKrw = Math.min.apply(null, p.options.map(function (o) { return OD.optKrw(p, o); }));
    var html = '<div class="wrap"><div class="pd"><div class="pd-photo"><img src="' + p.img + '" alt="' + esc(p.name) + '" width="626" height="626"></div><div class="pd-info">' +
      '<a class="pd-artist" href="#/artist/' + a.id + '/all">' + esc(a.name) + ic('chevR', 'icon-s', 2.2) + '</a>' +
      '<h1 class="pd-title" data-role="product-title">' + esc(p.name) + '</h1>' + (lang() !== 'en' && p.sub[lang()] ? '<div class="pd-sub">' + esc(p.sub[lang()]) + '</div>' : '') +
      '<strong class="pd-price" data-role="product-price">' + money(pLocal(p.krw)) + '</strong><div class="pd-tax">' + t('inclTaxShip') + '</div>';
    if (!single) {
      html += '<div class="vers" role="group" aria-label="' + t('chooseVersion') + '"><p class="vers-h">' + t('chooseVersion') + '</p>' + p.options.map(function (o) {
        var out = o.stock <= 0, on = !!ui.sel[o.key];
        var sl = out ? t('soldOutRow') : (o.stock <= 5 ? t('onlyLeft', { n: o.stock }) : t('inStock', { n: o.stock }));
        return '<button class="ver" data-option="' + p.id + '-' + o.key + '" data-act="ver" data-v="' + o.key + '" aria-pressed="' + on + '"' + (out ? ' aria-disabled="true"' : '') + '>' +
          '<span class="vbox">' + '<svg class="icon icon-s" viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="2.4" aria-hidden="true">' + IC.check + '</svg></span>' +
          '<span class="vname">' + esc(o.name) + '<small>' + OD.optGrams(p, o) + ' g</small></span>' +
          '<span class="vright">' + money(pLocal(OD.optKrw(p, o))) + '<small data-role="stock-label" class="' + (!out && o.stock <= 5 ? 'low' : '') + '">' + sl + '</small></span></button>';
      }).join('') + '</div>';
    }
    var keys = Object.keys(ui.sel);
    html += '<div class="sel-box">' + keys.map(function (k) {
      var o = OD.option(p, k), max = Math.min(o.stock, p.limit - (tot.q - ui.sel[k])), qv = ui.sel[k];
      return '<div class="obox" data-role="option-box"><div class="sel-top"><span>' + esc(single ? o.name.toUpperCase() : o.name) + '</span>' +
        (single ? '' : '<button class="icon-btn" data-act="unsel" data-v="' + k + '" aria-label="' + t('remove') + ' ' + esc(o.name) + '" style="margin:-12px -12px -12px 0">' + ic('close', 'icon-s') + '</button>') + '</div>' +
        '<div class="sel-bot"><div class="stepper"><button data-act="sq" data-v="' + k + '" data-d="-1" aria-label="' + t('decrease') + '"' + (qv <= 1 ? ' disabled' : '') + '>' + ic('minus', 'icon-s') + '</button>' +
        '<input type="number" inputmode="numeric" value="' + qv + '" aria-label="' + t('qty') + '" data-fk="q-' + k + '" data-act="sqin" data-v="' + k + '" min="1" max="' + max + '">' +
        '<button data-act="sq" data-v="' + k + '" data-d="1" aria-label="' + t('increase') + '"' + (qv >= max ? ' disabled' : '') + '>' + ic('plus', 'icon-s') + '</button></div>' +
        '<strong>' + money(pLocal(OD.optKrw(p, o)) * qv) + '</strong></div><div class="sel-limit">' + (qv >= max && o.stock <= p.limit ? t('onlyLeft', { n: o.stock }) : '') + '</div></div>';
    }).join('') + '</div>';
    html += '<div class="sum"><div><div class="l1">' + t('selected', { n: tot.q }) + '</div><div class="l2">' + t('upTo', { n: p.limit }) + '</div></div>' +
      '<div><div class="r1">' + money(tot.amt) + '</div><div class="r2">' + t('inclTax') + ' · ' + t('totalWeight') + ' <span data-role="sel-weight">' + tot.g + ' g</span></div></div></div>' +
      '<div class="pd-btns"><button class="btn btn-outline" data-action="add-to-cart" data-act="add"' + (noShip ? ' disabled' : '') + '>' + t('addToCart') + '</button>' +
      '<button class="btn btn-primary" data-action="buy-now" data-act="buy"' + (noShip ? ' disabled' : '') + '>' + t('buyNow') + '</button></div>' +
      '<div class="pd-msg" role="status" aria-live="polite">' + esc(ui.msg) + '</div>' +
      '<div class="pd-ship"><div class="row">' + ic('pin', 'icon-s') + '<span>' + (noShip ? t('notShipTo', { c: t(country()) }) : t('shipsToLine', { c: t(country()), d: rstr(e.from, e.to), g: gShown + ' g' })) + '</span></div>' +
      (p.preorder ? '<div class="row">' + ic('box', 'icon-s') + '<span>' + t('preShip', { d: dstr(p.preorder) }) + '</span></div>' : '') +
      '<div class="row muted">' + ic('info', 'icon-s') + '<span>' + cancelNote(p) + '</span></div></div>' +
      '</div></div></div>';
    html += '<div class="pd-tabs"><div class="tabs" role="tablist"><button class="tab" role="tab" data-act="pdtab" data-v="details" aria-selected="' + (ui.pdTab === 'details') + '">' + t('details') + '</button>' +
      '<button class="tab" role="tab" data-act="pdtab" data-v="notes" aria-selected="' + (ui.pdTab === 'notes') + '">' + t('notes') + '</button></div></div>';
    if (ui.pdTab === 'details') {
      html += '<div class="pd-body" role="tabpanel"><p>' + esc(p.desc) + '</p><table class="spec"><tbody>' +
        p.options.map(function (o) { return '<tr><th>' + esc(o.name) + '</th><td>' + money(pLocal(OD.optKrw(p, o))) + '</td><td class="num">' + OD.optGrams(p, o) + ' g</td></tr>'; }).join('') +
        '</tbody></table></div>';
    } else {
      html += '<div class="pd-body" role="tabpanel"><p>' + t('notesBody') + '</p><p>' + cancelNote(p) + '</p></div>';
    }
    return html + '<div style="height:80px"></div>';
  }
  function addSel(p) {
    var keys = Object.keys(ui.sel);
    if (!keys.length) { ui.msg = t('selectFirst'); render(); return false; }
    keys.forEach(function (k) {
      var o = OD.option(p, k), ex = S.cart.filter(function (c) { return c.pid === p.id && c.opt === k; })[0];
      if (ex) ex.qty = Math.min(o.stock, ex.qty + ui.sel[k]); else S.cart.push({ pid: p.id, opt: k, qty: ui.sel[k] });
    });
    save(); return true;
  }

  /* ---------- 장바구니 ---------- */
  function shipTypeNow() { return country() === 'CN' ? 'kr-forwarding' : 'intl'; }
  function blocked() { return S.cart.filter(function (c) { var p = OD.product(S, c.pid); return p && p.noShip.indexOf(country()) >= 0; }); }
  function summaryRows(q, opts) {
    opts = opts || {};
    var cn = shipTypeNow() === 'kr-forwarding';
    var e = OD.eta(S, country(), S.cart, OD.TODAY, shipTypeNow());
    return '<div class="srow"><span class="k">' + t('subtotal') + '</span><span class="v">' + money(q.sub, q.cur) + '</span></div>' +
      '<div class="srow"><span class="k">' + t('totalWeight') + '</span><span class="v" data-role="total-weight" data-grams="' + q.grams + '">' + t('weightLine', { g: q.grams.toLocaleString('en-US'), b: (q.band / 10).toFixed(1) }) + '</span></div>' +
      '<div class="srow"><span class="k"><span data-role="shipping-fee-label">' + (cn ? t('domShip') : t('intlShip')) + '</span><small>' + (cn ? t('flatFee') : t('byWeight', { b: (q.band / 10).toFixed(1) })) + '</small></span><span class="v" data-role="shipping-fee">' + money(q.ship, q.cur) + '</span></div>' +
      (opts.noTotal ? '' : '<div class="srow total"><span class="k">' + t('total') + '</span><span class="v" data-role="order-total">' + money(q.total, q.cur) + '</span></div>') +
      '<p class="note">' + ic('truck', 'icon-s') + t('estDelivery') + ' ' + rstr(e.from, e.to) + '</p>' +
      '<p class="note">' + ic('info', 'icon-s') + t('duties') + '</p>';
  }
  function pageCart() {
    var html = '<div class="wrap"><div class="cart-head"><h1 class="page-title" data-role="page-title">' + t('cartTitle') + '</h1></div>' +
      '<div class="cart-tabs"><div class="cart-tab" data-role="cart-tab">' + t('shipping') + '</div></div>' +
      '<div class="shiprow">' + ic('pin', 'icon-s') + '<span>' + (country() === 'CN' ? t('shipTo') + ' ' + t('fwd') : t('shipTo') + ' ' + t(country())) + '</span><button class="btn btn-sm btn-ghost" data-act="country"><span>' + t('change') + '</span></button></div>';
    if (!S.cart.length) {
      return html + '<div class="empty">' + ic('cart', '', 1.4).replace('class="icon ', 'style="width:48px;height:48px;color:#C4C4C4" class="icon ') + '<p>' + t('emptyCart') + '</p><a class="btn btn-ghost btn-big" href="#/home">' + t('goShop') + '</a></div></div>';
    }
    var q = OD.quote(S, S.cart, country(), cur(), shipTypeNow()), bl = blocked();
    html += '<div class="cart-grid"><div class="clines">' + q.lines.map(function (l, i) {
      var p = OD.product(S, l.pid), o = OD.option(p, l.opt), a = OD.artist(p.artist), max = Math.min(o.stock, p.limit), ns = p.noShip.indexOf(country()) >= 0;
      return '<div class="cline" data-role="cart-line"><a class="th" href="#/product/' + p.id + '"><img src="' + p.img + '" alt="" width="88" height="88"></a><div>' +
        '<div class="ar">' + esc(a.name) + '</div><a class="nm" href="#/product/' + p.id + '">' + pname(p) + '</a><div class="op">' + esc(o.name) + ' · ' + OD.optGrams(p, o) + ' g × ' + l.qty + '</div>' +
        '<div class="ctl"><div class="stepper"><button data-act="cq" data-v="' + i + '" data-d="-1" aria-label="' + t('decrease') + '"' + (l.qty <= 1 ? ' disabled' : '') + '>' + ic('minus', 'icon-s') + '</button>' +
        '<input type="number" value="' + l.qty + '" aria-label="' + t('qty') + '" data-fk="cq-' + i + '" data-act="cqin" data-v="' + i + '" min="1" max="' + max + '">' +
        '<button data-act="cq" data-v="' + i + '" data-d="1" aria-label="' + t('increase') + '"' + (l.qty >= max ? ' disabled' : '') + '>' + ic('plus', 'icon-s') + '</button></div>' +
        '<button class="btn btn-sm btn-ghost" data-act="crm" data-v="' + i + '"><span>' + t('remove') + '</span></button></div>' +
        (ns ? '<div class="warn">' + ic('alert', 'icon-s') + t('notShipTo', { c: t(country()) }) + '</div>' : '') +
        '</div><div class="amt"><span>' + money(l.amount) + '</span></div></div>';
    }).join('') + '</div><aside class="summary" aria-label="' + t('orderSummary') + '"><h2>' + t('orderSummary') + '</h2>' + summaryRows(q) +
      (bl.length ? '<p class="err-msg">' + ic('alert', 'icon-s') + t('cannotShipCart', { c: t(country()) }) + '</p>' : '') +
      '<button class="btn btn-primary btn-block" style="margin-top:16px" data-action="checkout" data-act="tocheckout"' + (bl.length ? ' disabled' : '') + '>' + t('checkout') + '</button></aside></div></div>';
    return html;
  }

  /* ---------- 결제 (다안: a 두 열 · b 한 열 단계 · c 줄인 단순안) ---------- */
  function pays() { return OD.COUNTRIES[country()].pays.filter(function (m) { return !S.settings.payOff[country() + '-' + m]; }); }
  function addrFor() { S.prefs.addr = S.prefs.addr || {}; return S.prefs.addr[country()] || (OD.ADDRESSES[S.session.user] && OD.ADDRESSES[S.session.user][country()]) || ''; }
  function payList(cls) {
    var ps = pays(); if (ui.co.pay && ps.indexOf(ui.co.pay) < 0) ui.co.pay = null; if (!ui.co.pay) ui.co.pay = ps[0];
    return '<div class="' + (cls || '') + '" role="radiogroup" aria-label="' + t('payment') + '">' + ps.map(function (m) {
      return '<button class="payopt" role="radio" data-pay="' + m + '" data-act="pay" data-v="' + m + '" aria-checked="' + (ui.co.pay === m) + '"' + (ui.co.placing ? ' disabled' : '') + '><span class="radio"></span><span class="pn">' + t(m) + '<small>' + t(m + 'Note') + '</small></span><span class="pmark">' + PM[m] + '</span></button>';
    }).join('') + '</div><p class="err-msg" data-error-for="pay"' + (ui.co.errors.pay ? '' : ' hidden') + '>' + ic('alert', 'icon-s') + t('payErr') + '</p>';
  }
  var PM = { card: 'VISA · MC', paypal: 'PayPal', paypay: 'PayPay', konbini: 'Konbini', alipay: '支付宝', wechat: '微信', oxxo: 'OXXO' };
  function shipBlock(compact) {
    var u = user();
    if (country() === 'CN') {
      return '<button class="shiptype" data-ship-type="kr-forwarding" data-act="shiptype" aria-pressed="true"><span class="cbox radio" style="margin:-12px -4px -12px -11px"><i style="border:6px solid #000"></i></span><span class="pn">' + t('fwd') + '<small>' + t('fwdOnly') + '</small></span></button>' +
        '<div style="margin-top:16px"><label class="field"><span class="lab">' + t('recipient') + '</span><input class="input" data-field="name" value="' + esc(ui.co.name || (u ? u.name : '')) + '" autocomplete="name"></label>' +
        '<label class="field" for="kr-address"><span class="lab">' + t('krAddr') + '</span></label><div class="paste-row"><textarea id="kr-address" class="textarea' + (ui.co.errors.krAddr ? ' err' : '') + '" data-field="kr-address" lang="ko" rows="2" aria-describedby="kr-hint" placeholder="인천광역시 중구 …">' + esc(ui.co.krAddr) + '</textarea>' +
        '<button class="btn btn-ghost" data-act="paste">' + ic('clip', 'icon-s') + t('paste') + '</button></div>' +
        '<p class="hint" id="kr-hint">' + t('krAddrHint') + '</p><p class="err-msg" data-error-for="kr-address"' + (ui.co.errors.krAddr ? '' : ' hidden') + '>' + ic('alert', 'icon-s') + t('addrErr') + '</p>' +
        '<label class="field" style="margin-top:16px"><span class="lab">' + t('poBox') + '</span><input class="input' + (ui.co.errors.poBox ? ' err' : '') + '" data-field="po-box" value="' + esc(ui.co.poBox) + '" placeholder="HZ-000000" aria-describedby="pobox-err"></label>' +
        '<p class="err-msg" id="pobox-err" data-error-for="po-box"' + (ui.co.errors.poBox ? '' : ' hidden') + ' style="margin-top:-8px">' + ic('alert', 'icon-s') + t('poBoxErr') + '</p></div>';
    }
    if (ui.co.editAddr) {
      return '<label class="field"><span class="lab">' + t('recipient') + '</span><input class="input" data-field="name" value="' + esc(ui.co.name || u.name) + '"></label>' +
        '<label class="field"><span class="lab">' + t('address') + '</span><textarea class="textarea" data-field="address" rows="2">' + esc(addrFor()) + '</textarea></label>' +
        '<button class="btn btn-ghost" data-act="saveaddr">' + t('save') + '</button>';
    }
    return '<div class="addr-card"><div><div class="who">' + esc(ui.co.name || u.name) + '</div><div class="addr">' + esc(addrFor()) + '</div><div class="t-meta" style="margin-top:4px">' + t('intlShip') + ' · ' + t(country()) + '</div></div>' +
      (compact ? '' : '<button class="btn btn-sm btn-ghost" data-act="editaddr"><span>' + t('edit') + '</span></button>') + '</div>';
  }
  function itemsBlock(q) {
    return '<div class="lineitems">' + q.lines.map(function (l) { var p = OD.product(S, l.pid), o = OD.option(p, l.opt);
      return '<div class="li"><span class="th"><img src="' + p.img + '" alt="" width="56" height="56"></span><span><div class="nm">' + esc(p.name) + '</div><div class="op">' + esc(o.name) + ' · ' + l.qty + ' · ' + OD.optGrams(p, o) * l.qty + ' g</div></span><span class="v">' + money(l.amount, q.cur) + '</span></div>'; }).join('') + '</div>';
  }
  function placeBtn(cls) {
    return '<button class="btn btn-primary ' + (cls || 'btn-block') + '" data-action="place-order" data-act="place"' + (ui.co.placing ? ' disabled aria-busy="true"' : '') + '>' + (ui.co.placing ? t('processing') : t('placeOrder')) + '</button>' +
      '<p class="note" style="justify-content:center" role="status">' + (ui.co.placing ? t('processingNote') : t('samplePay')) + '</p>';
  }
  function pageCheckout(r) {
    if (r.q.country && OD.COUNTRIES[r.q.country]) {
      var c = r.q.country; S.prefs.country = c; S.prefs.cur = OD.COUNTRIES[c].cur; S.prefs.lang = OD.COUNTRIES[c].lang; save();
      var rest = Object.keys(r.q).filter(function (k) { return k !== 'country'; }).map(function (k) { return k + '=' + r.q[k]; }).join('&');
      history.replaceState(null, '', '#/checkout' + (rest ? '?' + rest : '')); document.documentElement.lang = lang();
    }
    if (!S.session.user) { location.replace('#/login?ret=checkout'); return ''; }
    if (!S.cart.length) return pageCart();
    var q = OD.quote(S, S.cart, country(), cur(), shipTypeNow());
    var title = '<div class="cart-head"><h1 class="page-title" data-role="page-title">' + t('checkoutTitle') + '</h1></div>';
    if (blocked().length) return '<div class="wrap">' + title + '<p class="callout">' + ic('alert', 'icon-s') + t('cannotShipCart', { c: t(country()) }) + '</p><a class="btn btn-ghost" href="#/cart" style="margin-top:16px">' + t('cartTitle') + '</a></div>';
    var html = '<div class="wrap">' + title;
    html += '<div class="co-a"><div class="co-main">' +
      '<section class="sect"><div class="sect-h"><h2>' + t('shipAddr') + '</h2></div>' + shipBlock() + '</section>' +
      '<section class="sect"><div class="sect-h"><h2>' + t('payment') + '</h2></div>' + payList() + '</section>' +
      '<section class="sect"><div class="sect-h"><h2>' + t('itemsSub') + ' (' + cartCount() + ')</h2><a class="btn btn-sm btn-ghost" href="#/cart"><span>' + t('edit') + '</span></a></div>' + itemsBlock(q) + '</section>' +
      '</div><aside class="summary co-sum"><h2>' + t('orderSummary') + '</h2>' + summaryRows(q) +
      '<div class="co-pay" data-zone><div class="co-mtot"><span>' + t('total') + '</span><strong>' + money(q.total, q.cur) + '</strong></div>' + placeBtn() + '</div></aside></div>';
    return html + '</div><div style="height:80px"></div>';
  }
  function readCoFields() {
    var g = function (s) { var el = document.querySelector('[data-field="' + s + '"]'); return el ? el.value : null; };
    if (g('kr-address') !== null) ui.co.krAddr = g('kr-address');
    if (g('po-box') !== null) ui.co.poBox = g('po-box');
    if (g('name') !== null) ui.co.name = g('name');
  }
  function placeOrder() {
    if (ui.co.placing) return;
    readCoFields();
    var cn = country() === 'CN', e = {};
    if (cn && !ui.co.krAddr.trim()) e.krAddr = 1;
    if (cn && !ui.co.poBox.trim()) e.poBox = 1;
    if (!ui.co.pay) e.pay = 1;
    ui.co.errors = e;
    if (Object.keys(e).length) { render(); var f = document.querySelector('.err'); if (f) f.focus(); return; }
    ui.co.placing = true; render();
    setTimeout(function () {
      var o = OD.placeOrder(S, { country: country(), cur: cur(), pay: ui.co.pay, shipType: shipTypeNow(), name: ui.co.name, lang: lang(),
        address: cn ? ui.co.krAddr : addrFor(), poBox: cn ? ui.co.poBox : '' });
      ui.co = { pay: null, krAddr: '', poBox: '', name: '', phone: '', errors: {}, editAddr: false, placing: false };
      go('#/order/' + o.no + '/complete');
    }, 1200);
  }

  /* ---------- 주문 완료·내역·상세 ---------- */
  function findOrder(no) { return S.orders.filter(function (o) { return o.no === no; })[0]; }
  function orderItems(o) {
    return '<div class="lineitems">' + o.items.map(function (l) { var p = OD.product(S, l.pid), op = p && OD.option(p, l.opt);
      return '<div class="li"><span class="th"><img src="' + (p ? p.img : '') + '" alt="" width="56" height="56"></span><span><div class="nm">' + esc(p ? p.name : l.pid) + '</div><div class="op">' + esc(op ? op.name : l.opt) + ' · ' + l.qty + ' · ' + l.grams + ' g</div></span><span class="v">' + money(l.amount, o.cur) + '</span></div>'; }).join('') + '</div>';
  }
  function orderSums(o, noTotal) {
    var cn = o.shipType === 'kr-forwarding';
    return '<div class="srow"><span class="k">' + t('subtotal') + '</span><span class="v">' + money(o.sub, o.cur) + '</span></div>' +
      '<div class="srow"><span class="k">' + t('totalWeight') + '</span><span class="v">' + t('weightLine', { g: o.grams.toLocaleString('en-US'), b: (o.band / 10).toFixed(1) }) + '</span></div>' +
      '<div class="srow"><span class="k"><span data-role="shipping-fee-label">' + (cn ? t('domShip') : t('intlShip')) + '</span><small>' + (cn ? t('flatFee') : t('byWeight', { b: (o.band / 10).toFixed(1) })) + '</small></span><span class="v" data-role="shipping-fee">' + money(o.ship, o.cur) + '</span></div>' +
      (noTotal ? '' : '<div class="srow total"><span class="k">' + t('total') + '</span><span class="v">' + money(o.total, o.cur) + '</span></div>');
  }
  function pageComplete(r) {
    var o = findOrder(r.parts[1]); if (!o) return notFound();
    return '<div class="wrap"><div class="done" data-role="order-complete"><span class="ok-ic">' + ic('check', '', 2.4).replace('class="icon ', 'style="width:28px;height:28px" class="icon ') + '</span>' +
      '<h1 class="page-title" data-role="page-title" style="margin-top:16px">' + t('thanks') + '</h1>' +
      '<div class="keynums"><div><div class="k">' + t('orderNo') + '</div><div class="v" data-role="order-no">' + o.no + '</div></div>' +
      '<div><div class="k">' + t('paid') + '</div><div class="v">' + money(o.total, o.cur) + '</div></div>' +
      '<div><div class="k">' + t('estDelivery') + '</div><div class="v">' + rstr(o.eta.from, o.eta.to) + '</div></div></div>' +
      '<div class="done-body"><div class="srow" style="padding:16px 0 8px"><span class="k">' + t('paidWith') + '</span><span class="v">' + t(o.pay) + '</span></div>' +
      (o.shipType === 'kr-forwarding' ? '<div class="srow"><span class="k">' + t('fwd') + '</span><span class="v" lang="ko" style="white-space:normal">' + esc(o.address) + ' · ' + esc(o.poBox) + '</span></div>' : '') +
      orderItems(o) + '<div style="margin-top:8px">' + orderSums(o, true) + '</div></div>' +
      '<div class="done-btns"><a class="btn btn-ghost btn-big" href="#/my/orders/' + o.no + '">' + t('viewOrder') + '</a><a class="btn btn-primary btn-big" href="#/home">' + t('continueShop') + '</a></div></div></div><div style="height:80px"></div>';
  }
  function stLabel(s) { return t('st_' + s); }
  function pageMyOrders() {
    if (!S.session.user) { location.replace('#/login?ret=my/orders'); return ''; }
    var list = OD.ordersDesc(S).filter(function (o) { return o.cust === S.session.user; });
    return '<div class="wrap"><div class="cart-head"><h1 class="page-title" data-role="page-title">' + t('orderHistory') + '</h1></div>' +
      (list.length ? '<div class="olist">' + list.map(function (o) { var p = OD.product(S, o.items[0].pid), more = o.items.length - 1;
        return '<a class="orow" href="#/my/orders/' + o.no + '" data-role="my-order-row"><span class="th"><img src="' + p.img + '" alt="" width="64" height="64"></span><span><div class="no">' + o.no + '</div>' +
          '<div class="sub">' + dstr(o.date) + ' · ' + esc(p.name) + (more ? ' +' + more : '') + '</div><div style="margin-top:4px"><span class="stat ' + o.status + '">' + stLabel(o.status) + '</span></div></span>' +
          '<span class="amt">' + money(o.total, o.cur) + '</span><span class="chev">' + ic('chevR', 'icon-s') + '</span></a>'; }).join('') + '</div>'
        : '<div class="empty"><p>' + t('noOrders') + '</p><a class="btn btn-ghost btn-big" href="#/home">' + t('goShop') + '</a></div>') + '</div><div style="height:80px"></div>';
  }
  /* 상품 화면 취소 안내: 주문 화면과 같은 순서(몰 전체 → 예약 → 상품 예외) */
  function cancelNote(p) { return !S.settings.allowCancel ? t('cancelShop') : p.cancelable ? t('cancelOk') : p.preorder ? t('cancelNo') : t('cancelItem'); }
  function pageMyOrder(r) {
    var o = findOrder(r.parts[2]); if (!o || o.cust !== S.session.user) return notFound();
    var can = OD.canCancel(S, o), reason = '';
    if (!can) reason = { shipped: t('cannotCancelShipped'), shop: t('cancelShop'), preorder: t('cancelNo'), item: t('cancelItem') }[OD.cancelBlock(S, o)] || '';
    return '<div class="wrap"><div class="cart-head"><nav class="crumb" aria-label="breadcrumb"><a href="#/my/orders">' + t('orderHistory') + '</a>' + ic('chevR', 'icon-s') + '<span>' + o.no + '</span></nav>' +
      '<h1 class="page-title" data-role="page-title">' + t('orderTitle', { no: o.no }) + '</h1></div>' +
      '<div class="keynums"><div><div class="k">' + t('total') + '</div><div class="v">' + money(o.total, o.cur) + '</div></div>' +
      '<div><div class="k">' + t('shipFee') + '</div><div class="v">' + money(o.ship, o.cur) + '</div></div>' +
      '<div><div class="k">' + t('status') + '</div><div class="v" style="font-size:24px">' + stLabel(o.status) + '</div></div></div>' +
      '<div class="cart-grid" style="margin-top:24px"><div><section class="sect" style="padding-top:0"><div class="sect-h"><h2>' + t('itemsSub') + '</h2></div>' + orderItems(o) + '</section>' +
      '<section class="sect"><div class="sect-h"><h2>' + t('shipAddr') + '</h2></div><div class="addr-card"><div><div class="who">' + esc(o.name) + '</div><div class="addr"' + (o.shipType === 'kr-forwarding' ? ' lang="ko"' : '') + '>' + esc(o.address) + '</div>' +
      (o.poBox ? '<div class="t-meta" style="margin-top:4px">' + t('poBox') + ': ' + esc(o.poBox) + '</div>' : '') + '<div class="t-meta" style="margin-top:4px">' + (o.status === 'delivered' ? stLabel('delivered') : t('estDelivery')) + ' ' + rstr(o.eta.from, o.eta.to) + '</div></div></div></section></div>' +
      '<aside class="summary"><h2>' + t('orderSummary') + '</h2><div class="srow"><span class="k">' + t('orderDate') + '</span><span class="v">' + dstr(o.date) + '</span></div><div class="srow"><span class="k">' + t('paidWith') + '</span><span class="v">' + t(o.pay) + '</span></div>' + orderSums(o) +
      (can ? '<button class="btn btn-danger btn-block" style="margin-top:16px" data-act="reqcancel" data-v="' + o.no + '">' + t('requestCancel') + '</button><p class="note">' + ic('info', 'icon-s') + t('cancelOk') + '</p>'
        : (reason ? '<p class="callout" data-role="cancel-reason">' + ic('info', 'icon-s') + '<span>' + reason + '</span></p>' : '')) +
      '</aside></div></div><div style="height:80px"></div>';
  }

  /* ---------- 로그인·도움말 ---------- */
  function pageLogin(r) {
    var u = user();
    if (u) return '<div class="wrap"><div class="auth"><h1 class="page-title" data-role="page-title">' + t('signedInAs', { name: esc(u.name) }) + '</h1><p class="t-meta" style="margin:8px 0 24px">' + esc(u.email) + ' · ' + t(u.country) + '</p>' +
      '<a class="btn btn-ghost btn-block" href="#/my/orders">' + t('orderHistory') + '</a><button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="logout">' + t('logOut') + '</button></div></div>';
    return '<div class="wrap"><div class="auth"><h1 class="page-title" data-role="page-title">' + t('logIn') + '</h1>' + (r.q.ret ? '<p class="callout">' + ic('info', 'icon-s') + t('loginNeed') + '</p>' : '') +
      '<form data-form="login" style="margin-top:24px"><label class="field"><span class="lab">' + t('email') + '</span><input class="input" type="email" value="taylor.brooks@example.com" autocomplete="username"></label>' +
      '<label class="field"><span class="lab">' + t('password') + '</span><input class="input" type="password" value="sample-pass" autocomplete="current-password"></label>' +
      '<button class="btn btn-primary btn-block" type="submit" data-ret="' + esc(r.q.ret || '') + '">' + t('logIn') + '</button></form></div></div>';
  }
  function pageHelp() {
    var h = '<div class="wrap"><div class="cart-head"><h1 class="page-title" data-role="page-title">' + t('helpTitle') + '</h1></div><div style="max-width:800px;margin-top:24px"><h2 class="sec-title">' + t('faq') + '</h2><div class="faq">';
    for (var i = 1; i <= 6; i++) h += '<details' + (i === 1 ? ' open' : '') + '><summary>' + t('q' + i) + ic('chevD', 'icon-s') + '</summary><p>' + t('a' + i) + '</p></details>';
    return h + '</div></div></div><div style="height:80px"></div>';
  }
  function notFound() { return '<div class="wrap"><div class="empty"><p>Not available.</p><a class="btn btn-ghost btn-big" href="#/home">' + t('goShop') + '</a></div></div>'; }

  /* ---------- 모달·알림 ---------- */
  function toast(msg) {
    var w = document.querySelector('.toast-wrap'); if (!w) { w = document.createElement('div'); w.className = 'toast-wrap'; w.setAttribute('role', 'status'); w.setAttribute('aria-live', 'polite'); document.body.appendChild(w); }
    var el = document.createElement('div'); el.className = 'toast'; el.innerHTML = ic('check', 'icon-s') + esc(msg); w.appendChild(el);
    setTimeout(function () { el.remove(); }, 2500);
  }
  var lastFocus = null;
  function modal(html, opts) {
    closeModal(); lastFocus = document.activeElement;
    var b = document.createElement('div'); b.className = 'modal-back' + (opts && opts.sheet ? ' sheet' : ''); b.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' + html + '</div>';
    b.addEventListener('click', function (e) { if (e.target === b) closeModal(); });
    document.body.appendChild(b); var f = b.querySelector('[data-autofocus]') || b.querySelector('button, a, input'); if (f) f.focus();
  }
  function closeModal() { var m = document.querySelector('.modal-back'); if (m) { m.remove(); if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); } }
  function mhead(title) { return '<div class="modal-head"><h2 class="t-title">' + title + '</h2><button class="icon-btn" data-act="mclose" aria-label="' + t('closeLbl') + '">' + ic('close') + '</button></div>'; }
  function countryModal() {
    modal(mhead(t('shipCountry')) + '<div class="modal-body" role="radiogroup">' + OD.COUNTRY_ORDER.map(function (c) {
      return '<button class="copt" role="radio" data-act="setcountry" data-v="' + c + '" aria-checked="' + (c === country()) + '"' + (c === country() ? ' data-autofocus' : '') + '><span class="cc">' + c + '</span><span class="cn">' + t(c) + '</span><span class="cu">' + OD.COUNTRIES[c].cur + '</span>' + (c === country() ? ic('check', 'icon-s') : '') + '</button>';
    }).join('') + '</div>', { sheet: true });
  }
  function mobileMenu() {
    var u = user();
    modal(mhead(t('menu')) + '<div class="modal-body">' +
      '<p class="vers-h">' + t('language') + '</p><div class="chips" style="flex-wrap:wrap;padding:0">' + langs().map(function (l) { return '<button class="chip" data-act="lang" data-v="' + l + '" aria-pressed="' + (l === lang()) + '"><span>' + I18N.L[l].langName + '</span></button>'; }).join('') + '</div>' +
      '<p class="vers-h" style="margin-top:16px">' + t('currency') + '</p><div class="chips" style="flex-wrap:wrap;padding:0">' + ['USD', 'JPY', 'CNY', 'MXN'].map(function (c) { return '<button class="chip" data-act="cur" data-v="' + c + '" aria-pressed="' + (c === cur()) + '"><span>' + c + ' ' + OD.CURRENCIES[c].sym + '</span></button>'; }).join('') + '</div>' +
      '<div class="menu" style="position:static;box-shadow:none;border:0;padding:16px 0 0">' +
      '<button data-act="country">' + t('shipCountry') + '<span>' + t(country()) + '</span></button>' +
      (u ? '<a href="#/my/orders" data-act="mclose2">' + t('orderHistory') + '</a><a href="#/login" data-act="mclose2">' + esc(u.name) + '</a><button data-act="logout">' + t('logOut') + '</button>' : '<a href="#/login" data-act="mclose2">' + t('logIn') + '</a>') +
      '<a href="#/help" data-act="mclose2">' + t('help') + '</a></div></div>', { sheet: true });
  }
  function artistModal() {
    modal(mhead(t('chooseArtist')) + '<div class="modal-body">' + OD.ARTISTS.map(function (a) {
      return '<a class="copt" href="#/artist/' + a.id + '/all" data-act="mclose2"><span class="artist-tile" style="width:32px;height:32px;border-radius:8px;background:' + a.color + ';font-size:0"></span><span class="cn">' + esc(a.name) + '</span><span class="cu">' + t('items', { n: productsOf(a.id).length }) + '</span></a>';
    }).join('') + '</div>', { sheet: true });
  }

  /* ---------- 그리기 ---------- */
  function render() {
    var r = route(), fk = document.activeElement && document.activeElement.getAttribute('data-fk');
    var p = r.parts[0] || 'home', body;
    if (p === 'home') body = pageHome();
    else if (p === 'artist') body = pageList(r);
    else if (p === 'product') body = pageProduct(r);
    else if (p === 'cart') body = pageCart();
    else if (p === 'checkout') body = pageCheckout(r);
    else if (p === 'order') body = pageComplete(r);
    else if (p === 'my' && r.parts[2]) body = pageMyOrder(r);
    else if (p === 'my') body = pageMyOrders();
    else if (p === 'login') body = pageLogin(r);
    else if (p === 'help') body = pageHelp();
    else body = notFound();
    document.documentElement.lang = lang();
    document.title = 'ondo shop';
    document.getElementById('app').innerHTML = header(r) + '<main id="main">' + body + '</main>' + footer();
    if (fk) { var el = document.querySelector('[data-fk="' + fk + '"]'); if (el) el.focus(); }
    document.body.classList.toggle('has-paybar', p === 'checkout');
    resetZone();
  }
  /* 초기화 버튼: 본문 구역(구역들의 세로 범위를 하나로 합침) 위에 겹치면 숨기고, 바닥글 위에서만 보인다 */
  function resetZone() {
    var b = document.getElementById('kit-reset'); if (!b) return;
    var br = { left: window.innerWidth - 16 - b.offsetWidth, right: window.innerWidth - 16, bottom: window.innerHeight - 16 }; br.top = br.bottom - b.offsetHeight;
    var top = Infinity, bottom = -Infinity;
    document.querySelectorAll('.ft-links, main .wrap, main .banner-in, main .cat-tabs .tabs, main .chips, main .pd-tabs .tabs, [data-zone]').forEach(function (z) {
      var r = z.getBoundingClientRect(); if (!r.height || r.right <= br.left || r.left >= br.right) return;
      if (r.top < top) top = r.top; if (r.bottom > bottom) bottom = r.bottom;
    });
    var hide = bottom > br.top && top < br.bottom;
    b.style.visibility = hide ? 'hidden' : '';
  }
  window.addEventListener('scroll', resetZone, { passive: true });
  window.addEventListener('resize', resetZone);
  var lastPath = '';
  window.addEventListener('hashchange', function () {
    var r = route(); closeModal(); render();
    if (r.path !== lastPath) { window.scrollTo(0, 0); lastPath = r.path; }
  });

  /* ---------- 이벤트 ---------- */
  function closeMenus(except) { document.querySelectorAll('.menu[data-menu]').forEach(function (m) { if (m !== except) { m.hidden = true; var b = m.previousElementSibling; if (b) b.setAttribute('aria-expanded', 'false'); } }); }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!e.target.closest('.dd')) closeMenus();
    if (!el) return;
    var act = el.getAttribute('data-act'), v = el.getAttribute('data-v'), r = route(), p;
    if (el.tagName === 'INPUT') return;
    switch (act) {
      case 'menu': var m = el.parentNode.querySelector('.menu'); closeMenus(m); m.hidden = !m.hidden; el.setAttribute('aria-expanded', String(!m.hidden)); if (!m.hidden) { var f = m.querySelector('button,a'); if (f) f.focus(); } break;
      case 'lang': S.prefs.lang = v; save(); closeModal(); render(); break;
      case 'cur': S.prefs.cur = v; save(); closeModal(); render(); break;
      case 'country': closeModal(); countryModal(); break;
      case 'setcountry': S.prefs.country = v; S.prefs.cur = OD.COUNTRIES[v].cur; ui.co.pay = null; ui.co.errors = {}; save(); closeModal(); render(); toast(t('shipTo') + ' ' + t(v)); break;
      case 'mmenu': mobileMenu(); break;
      case 'mclose': closeModal(); break;
      case 'mclose2': closeModal(); break;
      case 'logout': S.session.user = null; save(); closeModal(); closeMenus(); toast(t('loggedOut')); go('#/login'); break;
      case 'info': modal(mhead(t(v)) + '<div class="modal-body"><p class="t-body">' + t(v + 'Body') + '</p></div><div class="modal-foot"><button class="btn btn-primary" data-act="mclose">' + t('closeLbl') + '</button></div>'); break;
      case 'banner': ui.banner = (ui.banner + Number(v) + BANNERS.length) % BANNERS.length; render(); var nb = document.querySelector('.banner-arrow' + (Number(v) > 0 ? '.r' : '.l')); if (nb) nb.focus(); break;
      case 'artists': artistModal(); break;
      case 'hpage': ui.homePage[el.getAttribute('data-a')] = Math.max(0, (ui.homePage[el.getAttribute('data-a')] || 0) + Number(v)); render(); break;
      case 'chip': ui.list.chip = v; ui.list.page = 1; render(); break;
      case 'clearflt': ui.list = { chip: 'all', shipsMine: false, hideSold: false, page: 1 }; render(); break;
      case 'lpage': ui.list.page = Number(v); render(); window.scrollTo(0, 0); break;
      case 'ver':
        if (el.getAttribute('aria-disabled') === 'true') return;
        p = OD.product(S, r.parts[1]);
        if (ui.sel[v]) delete ui.sel[v];
        else { var tq = selTotal(p).q; if (tq >= p.limit) { ui.msg = t('upTo', { n: p.limit }); render(); return; } ui.sel[v] = 1; }
        ui.msg = ''; render(); break;
      case 'unsel': delete ui.sel[v]; render(); break;
      case 'sq': p = OD.product(S, r.parts[1]); var o = OD.option(p, v), tot = selTotal(p), max = Math.min(o.stock, p.limit - (tot.q - ui.sel[v])); ui.sel[v] = Math.max(1, Math.min(max, ui.sel[v] + Number(el.getAttribute('data-d')))); render(); break;
      case 'pdtab': ui.pdTab = v; render(); break;
      case 'add': p = OD.product(S, r.parts[1]); if (addSel(p)) { ui.msg = ''; if (p.options.length > 1) ui.sel = {}; render(); toast(t('added')); } break;
      case 'buy': p = OD.product(S, r.parts[1]); if (addSel(p)) { ui.selPid = null; go('#/checkout'); } break;
      case 'cq': var l = S.cart[+v], pp = OD.product(S, l.pid), oo = OD.option(pp, l.opt); l.qty = Math.max(1, Math.min(Math.min(oo.stock, pp.limit), l.qty + Number(el.getAttribute('data-d')))); save(); render(); break;
      case 'crm': S.cart.splice(+v, 1); save(); render(); break;
      case 'tocheckout': go('#/checkout'); break;
      case 'pay': ui.co.pay = v; ui.co.errors.pay = 0; readCoFields(); render(); break;
      case 'shiptype': break;
      case 'editaddr': ui.co.editAddr = true; render(); break;
      case 'saveaddr': readCoFields(); var ta = document.querySelector('[data-field=address]'); S.prefs.addr = S.prefs.addr || {}; if (ta && ta.value.trim()) S.prefs.addr[country()] = ta.value.trim(); ui.co.editAddr = false; save(); render(); break;
      case 'paste':
        var tgt = document.querySelector('[data-field=kr-address]');
        if (navigator.clipboard && navigator.clipboard.readText) {
          navigator.clipboard.readText().then(function (txt) { if (txt) { tgt.value = txt; ui.co.krAddr = txt; validateField('kr-address'); toast(t('pasted')); } else { tgt.focus(); toast(t('pasteFail')); } }, function () { tgt.focus(); toast(t('pasteFail')); });
        } else { tgt.focus(); toast(t('pasteFail')); }
        break;
      case 'place': placeOrder(); break;
      case 'reqcancel':
        modal(mhead(t('cancelConfirm', { no: v })) + '<div class="modal-body"><p class="t-body">' + t('cancelConfirmBody') + '</p></div><div class="modal-foot"><button class="btn btn-ghost" data-act="mclose" data-autofocus>' + t('keepOrder') + '</button><button class="btn btn-danger" data-act="docancel" data-v="' + v + '">' + t('requestCancel') + '</button></div>');
        break;
      case 'docancel': var od = findOrder(v); od.status = 'cancelReq'; od.cancelledAt = OD.now(S); save(); closeModal(); render(); toast(t('cancelSent')); break;
    }
  });
  function validateField(f) {
    if (f === 'kr-address' && ui.co.errors.krAddr && ui.co.krAddr.trim()) { ui.co.errors.krAddr = 0; toggleErr('kr-address', false); }
    if (f === 'po-box' && ui.co.errors.poBox && ui.co.poBox.trim()) { ui.co.errors.poBox = 0; toggleErr('po-box', false); }
  }
  function toggleErr(f, on) {
    var m = document.querySelector('[data-error-for="' + f + '"]'), i = document.querySelector('[data-field="' + f + '"]');
    if (m) m.hidden = !on; if (i) i.classList.toggle('err', on);
  }
  document.addEventListener('input', function (e) {
    var el = e.target, f = el.getAttribute('data-field');
    if (f === 'kr-address') { ui.co.krAddr = el.value; validateField(f); }
    if (f === 'po-box') { ui.co.poBox = el.value; validateField(f); }
    if (f === 'name') ui.co.name = el.value;
  });
  document.addEventListener('change', function (e) {
    var el = e.target, act = el.getAttribute('data-act'), v = el.getAttribute('data-v'), r = route();
    if (act === 'flt') { ui.list[v] = el.checked; ui.list.page = 1; render(); }
    if (act === 'sqin') { var p = OD.product(S, r.parts[1]), o = OD.option(p, v), tot = selTotal(p), max = Math.min(o.stock, p.limit - (tot.q - ui.sel[v])); ui.sel[v] = Math.max(1, Math.min(max, parseInt(el.value, 10) || 1)); render(); }
    if (act === 'cqin') { var l = S.cart[+v], pp = OD.product(S, l.pid), oo = OD.option(pp, l.opt); l.qty = Math.max(1, Math.min(Math.min(oo.stock, pp.limit), parseInt(el.value, 10) || 1)); save(); render(); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target; if (f.getAttribute('data-form') !== 'login') return;
    e.preventDefault(); S.session.user = 'taylor'; save(); toast(t('welcome', { name: OD.CUSTOMERS.taylor.name }));
    var ret = f.querySelector('[data-ret]').getAttribute('data-ret'); go(ret ? '#/' + ret : '#/home');
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeModal(); closeMenus(); } });
  window.addEventListener('storage', function (e) { if (e.key === OD.KEY) { S = OD.load(); render(); } });

  if (!location.hash) history.replaceState(null, '', '#/home');
  lastPath = route().path;
  render();
  DemoKit.reset({ label: 'Reset', confirm: '', ariaLabel: 'Reset demo data', onReset: function () { OD.reset(); location.hash = '#/home'; location.reload(); } });
  resetZone();
})();
