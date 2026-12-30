/* 렌트온 ERP — 틀·라우터·공통 컴포넌트 */
(function () {
  'use strict';
  var A = window.APP = {};
  var ST;
  A.st = function () { return ST; };

  // ---------- 아이콘(24 격자 실선) ----------
  var I = window.RICONS;

  A.icon = function (n, cls) { return '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (I[n] || '') + '</svg>'; };
  var ic = A.icon;

  // ---------- 도우미 ----------
  var esc = A.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  A.num = RD.num; A.won = RD.won;
  A.maps = function () {
    return { M: RD.mapBy(ST.models, 'code'), C: RD.mapBy(ST.customers, 'code'), S: RD.mapBy(ST.sites, 'code'), K: RD.mapBy(ST.contracts, 'code'), Q: RD.mapBy(ST.quotes, 'code'), SH: RD.mapBy(ST.shipments, 'code'), V: RD.mapBy(ST.vendors, 'code'), B: RD.mapBy(ST.billing, 'code') };
  };
  A.uname = function (id) { var u = RD.user(id); return u ? u.name : '-'; };
  A.bname = function (id) { var b = RD.branch(id); return b ? b.name : '-'; };
  A.bshort = function (id) { var b = RD.branch(id); return b ? b.short : '-'; };
  A.badge = function (text, kind, icon) { return '<span class="badge ' + (kind || '') + '">' + (icon ? ic(icon) : '') + esc(text) + '</span>'; };
  A.site = function (code) { return '<button type="button" class="lk" data-site="' + esc(code) + '">' + esc(code) + '</button>'; };
  A.link = function (href, text, plain) { return '<a class="lk' + (plain ? ' plain' : '') + '" href="' + href + '">' + esc(text) + '</a>'; };
  A.thumb = function (model, M) { var m = M[model]; return m ? '<img src="assets/img/' + m.img + '.webp" alt="" loading="lazy">' : ''; };
  A.avatar = function (id, sm) { var u = RD.user(id); if (!u) return ''; return u.img ? '<img class="avatar' + (sm ? ' sm' : '') + '" src="assets/img/' + u.img + '.webp" alt="">' : '<span class="avatar ini' + (sm ? ' sm' : '') + '" aria-hidden="true">' + esc(u.name.slice(0, 1)) + '</span>'; };
  A.date = function (d) { return d || '-'; };
  A.save = function () { RD.save(); };
  A.audit = function (area, target, field, from, to) { ST.audit.unshift({ at: RD.TODAY + ' ' + A.clock(), area: area, target: target, field: field, from: String(from), to: String(to), by: ST.session.userId }); };
  var tick = 0; A.clock = function () { tick++; var m = 20 + Math.min(tick, 39); return '14:' + RD.pad(m); };

  // ---------- 권한 ----------
  A.role = function () { return ST.session.role; };
  A.canCost = function () { var r = ST.session.role; return r === 'admin' || r === 'accounting'; };
  A.canEditSales = function () { return ST.session.role !== 'accounting'; };
  A.branchScope = function () { return ST.session.role === 'branch' ? ST.session.branch : (ST.session.view || null); };
  A.inScope = function (branch) { var b = A.branchScope(); return !b || branch === b; };
  // 자산 조회 공통부: 지점 역할(또는 지점 보기)에서는 본인 지점 자산만 꺼낸다
  A.assets = function (fn) { return ST.assets.filter(function (x) { return A.inScope(x.branch) && (!fn || fn(x)); }); };
  A.asset = function (code) { code = String(code || '').trim().toUpperCase(); return A.assets(function (x) { return x.code === code; })[0] || null; };
  var HIDE = { admin: [], sales: ['price-tables', 'expenses', 'admin'], logistics: ['sales', 'invoices', 'price-tables', 'expenses', 'admin'], accounting: ['admin'], branch: ['price-tables', 'admin', 'expenses'] };
  A.allowed = function (route) { return (HIDE[ST.session.role] || []).indexOf(route) < 0; };

  // ---------- 메뉴 ----------
  var GROUPS = A.GROUPS = [
    { id: 'site', label: '현장관리', items: [['quotes', '견적', 'doc'], ['contracts', '계약', 'clip'], ['shipments', '출고', 'out'], ['dispatch', '배송·설치', 'truck'], ['returns/new', '회수 지시', 'undo'], ['returns', '반납관리', 'inbox']] },
    { id: 'stock', label: '재고관리', items: [['stock', '재고현황', 'cube'], ['schedule', '입·출고 일정', 'cal'], ['receiving', '입고·교체출고', 'down'], ['models', '모델·카테고리', 'tag'], ['inspections', '검품·검수', 'badge'], ['repairs', '고장·수리', 'wrench'], ['disposals', '매각·폐기', 'trash'], ['assets', '자산관리', 'qr'], ['stocktakes', '재고조사', 'check'], ['sales-volume', '판매량 조회', 'chart'], ['price-tables', '원가표·단가표', 'won']] },
    { id: 'buy', label: '구매', items: [['purchases', '구매', 'cart'], ['vendors', '구매처', 'store']] },
    { id: 'cust', label: '고객', items: [['customers', '고객', 'users']] },
    { id: 'acct', label: '매입매출', items: [['sales', '매출', 'receipt'], ['invoices', '세금계산서', 'invoice'], ['expenses', '지출', 'card']] },
    { id: 'adm', label: '관리', items: [['admin', '권한·변경 이력', 'shield']] }];
  var LABEL = { home: '메인' }; GROUPS.forEach(function (g) { g.items.forEach(function (it) { LABEL[it[0]] = it[1]; }); });
  A.label = function (r) { return LABEL[r] || r; };
  // 상세 경로 → 사이드바에서 켤 메뉴
  var PARENT = { sites: 'quotes', 'quotes/new': 'quotes', 'customers/new': 'customers' };
  function groupOf(route) { for (var i = 0; i < GROUPS.length; i++) for (var j = 0; j < GROUPS[i].items.length; j++) if (GROUPS[i].items[j][0] === route) return GROUPS[i].id; return null; }
  var openGroups = {};

  function sidebar(cur) {
    var u = RD.user(ST.session.userId), role = ST.session.role, gid = groupOf(cur);
    if (gid && openGroups[gid] === undefined) openGroups[gid] = true;
    var favs = (ST.prefs.favorites || []).filter(function (f) { return LABEL[f] && A.allowed(f); });
    var h = '<div class="sb-head"><div class="sb-item sb-team" style="cursor:default"><span class="sb-logo" aria-hidden="true">R</span><span class="lbl">렌트온 ERP<span class="sub">(주)세온오피스렌탈 · ' + esc(role === 'branch' ? A.bname(ST.session.branch) : (ST.session.view ? A.bname(ST.session.view) : '전체 지점')) + '</span></span></div>' +
      (role === 'admin' ? '<button type="button" class="sb-item" data-act="branch-menu" aria-haspopup="true">' + ic('building') + '<span class="lbl">지점 보기: ' + esc(ST.session.view ? A.bshort(ST.session.view) : '전체') + '</span>' + ic('chevD', 'chev') + '</button>' : '') + '</div>';
    h += '<nav class="sb-body" aria-label="주 메뉴">';
    h += item('home', '메인', 'home', cur);
    h += '<div class="sb-sep"></div>';
    GROUPS.forEach(function (g) {
      var items = g.items.filter(function (it) { return A.allowed(it[0]); });
      if (!items.length) return;
      var open = !!openGroups[g.id];
      h += '<button type="button" class="sb-group" data-group="' + g.id + '" aria-expanded="' + open + '">' + esc(g.label) + ic(open ? 'chevU' : 'chevD', 's16') + '</button>';
      h += '<div class="sb-sub"' + (open ? '' : ' hidden') + '>' + items.map(function (it) { return item(it[0], it[1], it[2], cur); }).join('') + '</div>';
    });
    if (favs.length) {
      h += '<div class="sb-sep"></div><h3 class="sb-heading">즐겨찾기</h3>';
      favs.forEach(function (f) { h += '<a class="sb-item" href="#/' + f + '" data-fav-link="' + f + '"><span class="lbl">' + esc(LABEL[f]) + '</span></a>'; });
    }
    h += '<div class="sb-sep" style="flex:1"></div>';
    h += '<a class="sb-item" href="index.html#/home">' + ic('phone') + '<span class="lbl">현장 앱 열기</span></a>';
    if (A.allowed('admin')) h += '<a class="sb-item" href="#/admin?tab=audit">' + ic('clock') + '<span class="lbl">변경 이력</span></a>';
    h += '</nav>';
    h += '<div class="sb-foot"><button type="button" class="sb-item sb-user" data-act="user-menu" aria-haspopup="true" aria-expanded="false">' + A.avatar(u.id) + '<span class="lbl"><span class="nm">' + esc(u.name) + '</span><span class="rl">' + esc(RD.ROLE_NAME[role] + (role === 'branch' ? '(' + A.bshort(ST.session.branch) + ')' : '') + ' · ' + A.bname(u.branch)) + '</span></span>' + ic('chevU', 'chev') + '</button></div>';
    return h;
  }
  function item(route, label, icon, cur) {
    var on = cur === route;
    return '<a class="sb-item' + (on ? ' on' : '') + '" href="#/' + route + '" data-nav="' + route.replace('/', '-') + '"' + (on ? ' aria-current="page"' : '') + '>' + ic(icon) + '<span class="lbl">' + esc(label) + '</span></a>';
  }

  // ---------- 역할 전환 ----------
  var ROLE_USERS = [['admin', 'u01'], ['sales', 'u02'], ['logistics', 'u05'], ['accounting', 'u04'], ['branch', 'u06']];
  A.setRole = function (role) {
    var uid = ROLE_USERS.filter(function (r) { return r[0] === role; })[0][1], u = RD.user(uid);
    ST.session.role = role; ST.session.userId = uid; ST.session.branch = u.branch; ST.session.view = null;
    A.save();
    A.toast((RD.ROLE_NAME[role] + (role === 'branch' ? '(' + A.bshort(u.branch) + ')' : '')) + ' 권한으로 보는 중 — ' + u.name);
    var r = A.route().name; if (!A.allowed(r)) location.hash = '#/home'; else A.render();
  };
  function userMenu(btn) {
    closeMenus();
    var m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu');
    var h = '<div class="mh">역할 전환</div>';
    ROLE_USERS.forEach(function (r) { var u = RD.user(r[1]); h += '<button type="button" role="menuitem" data-role="' + r[0] + '">' + A.avatar(u.id, true) + esc(RD.ROLE_NAME[r[0]] + (r[0] === 'branch' ? '(대전)' : '') + ' · ' + u.name) + (ST.session.role === r[0] ? '<span class="ck">' + ic('ok', 's16') + '</span>' : '') + '</button>'; });
    h += '<hr><button type="button" role="menuitem" data-act="logout">' + ic('logout', 's16') + '로그아웃</button>';
    m.innerHTML = h; btn.parentNode.appendChild(m); btn.setAttribute('aria-expanded', 'true');
    m.querySelector('button').focus();
  }
  function branchMenu(btn) {
    closeMenus();
    var m = document.createElement('div'); m.className = 'menu'; m.style.top = 'calc(100% + 4px)'; m.style.bottom = 'auto';
    var h = '<button type="button" data-view="">전체 지점' + (!ST.session.view ? '<span class="ck">' + ic('ok', 's16') + '</span>' : '') + '</button>';
    RD.BRANCHES.forEach(function (b) { h += '<button type="button" data-view="' + b.id + '">' + esc(b.name) + (ST.session.view === b.id ? '<span class="ck">' + ic('ok', 's16') + '</span>' : '') + '</button>'; });
    m.innerHTML = h; btn.parentNode.style.position = 'relative'; btn.parentNode.appendChild(m); m.querySelector('button').focus();
  }
  function closeMenus() { document.querySelectorAll('.menu').forEach(function (m) { m.remove(); }); document.querySelectorAll('[aria-expanded=true][data-act]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); }

  // ---------- 알림·대화상자 ----------
  var toastTimer;
  A.toast = function (msg, kind) {
    msg = String(msg).replace(/\s*\((샘플|시연)[^)]*\)/g, '');   // 시연 표기는 바닥글에만 — 알림에는 넣지 않는다
    var old = document.querySelector('.toast'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
    t.innerHTML = ic(kind === 'err' ? 'warn' : 'ok', 's16') + '<span>' + esc(msg) + '</span>';
    document.body.appendChild(t); clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.remove(); }, 2500);
  };
  var lastFocus = null;
  A.dialog = function (html, opts) {
    opts = opts || {}; A.closeDialog(true);
    lastFocus = document.activeElement;
    var ov = document.createElement('div'); ov.className = 'overlay'; ov.id = 'dlg';
    ov.innerHTML = '<div class="dialog ' + (opts.size || '') + '" role="dialog" aria-modal="true"' + (opts.ui ? ' data-ui="' + opts.ui + '"' : '') + ' aria-labelledby="dlg-t"><button type="button" class="iconbtn x" data-close aria-label="닫기">' + ic('x') + '</button>' + html + '</div>';
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('[data-close]')) A.closeDialog(); });
    document.body.appendChild(ov);
    var f = ov.querySelector('[autofocus]') || ov.querySelector('.dialog input, .dialog select, .dialog button:not(.x)'); if (f) f.focus();
    if (opts.mount) opts.mount(ov.querySelector('.dialog'));
    if (typeof guard === 'function') guard();
    return ov.querySelector('.dialog');
  };
  A.closeDialog = function (silent) { var d = document.getElementById('dlg'); if (d) { d.remove(); if (!silent && lastFocus && document.contains(lastFocus)) lastFocus.focus(); } if (typeof guard === 'function') guard(); };
  A.confirm = function (title, desc, okLabel, onOk, danger) {
    A.dialog('<h2 class="dt" id="dlg-t">' + esc(title) + '</h2><p class="dd">' + esc(desc) + '</p><div class="da"><button type="button" class="btn sec" data-close>돌아가기</button><button type="button" class="btn ' + (danger ? 'danger' : '') + '" data-ok>' + esc(okLabel) + '</button></div>', {
      mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { A.closeDialog(); onOk(); }); }
    });
  };
  A.doc = function (title, body) {
    A.dialog('<h2 class="dt" id="dlg-t">' + esc(title) + '</h2><p class="dd">인쇄 미리보기 — 인쇄 단추를 누르면 PDF로 저장할 수 있습니다.</p><div class="mt24" style="max-height:60vh;overflow:auto;background:#f4f4f5;padding:16px;border-radius:8px">' + body + '</div><div class="da"><button type="button" class="btn sec" data-close>닫기</button><button type="button" class="btn" data-print>' + ic('print') + '인쇄</button></div>', { size: 'lg', mount: function (d) { d.querySelector('[data-print]').addEventListener('click', function () { window.print(); }); } });
  };

  // ---------- 표(쪽 나눔·칸 순서) ----------
  var pageState = {};
  // 말줄임 칸은 전체 문구를 title로 함께 둔다
  function ellTitle(c, r) { if (!/\bell\b/.test(c.cls || '')) return ''; var t = String(c.cell(r)).replace(/<[^>]*>/g, ''); return ' title="' + t.replace(/"/g, '&quot;') + '"'; }
  A.table = function (id, cols, rows, opts) {
    opts = opts || {};
    var order = (ST.prefs.columns || {})[ST.session.userId + ':' + id];
    if (order) { var byKey = {}; cols.forEach(function (c) { byKey[c.key] = c; }); var re = order.map(function (k) { return byKey[k]; }).filter(Boolean); cols.forEach(function (c) { if (re.indexOf(c) < 0) re.push(c); }); cols = re; }
    cols = cols.filter(function (c) { return !c.hide; });
    var per = opts.per || 15, total = rows.length, pg = Math.min(pageState[id] || 1, Math.max(1, Math.ceil(total / per)));
    var view = opts.nopage ? rows : rows.slice((pg - 1) * per, pg * per);
    var h = '<div class="tbl-wrap"><table class="tbl"' + (opts.main !== false ? ' data-ui="table"' : '') + ' data-tid="' + id + '"><thead><tr>' + cols.map(function (c) { return '<th class="' + (c.cls || '') + '"' + (c.w ? ' style="width:' + c.w + '"' : '') + '>' + c.label + '</th>'; }).join('') + '</tr></thead><tbody>';
    if (!view.length) h += '<tr class="empty-row"><td colspan="' + cols.length + '">' + (opts.empty || '표시할 내용이 없습니다') + '</td></tr>';
    view.forEach(function (r) {
      var attrs = opts.rowAttrs ? opts.rowAttrs(r) : '';
      h += '<tr ' + attrs + '>' + cols.map(function (c) { return '<td class="' + (c.cls || '') + '"' + (c.key ? ' data-col="' + c.key + '"' : '') + ellTitle(c, r) + '>' + c.cell(r) + '</td>'; }).join('') + '</tr>';
    });
    h += '</tbody>' + (opts.foot ? '<tfoot>' + opts.foot(cols) + '</tfoot>' : '') + '</table></div>';
    if (!opts.nopage && total > per) {
      var pages = Math.ceil(total / per), b = '';
      for (var i = 1; i <= pages; i++) { if (pages > 7 && i !== 1 && i !== pages && Math.abs(i - pg) > 1) { if (i === 2 || i === pages - 1) b += '<span aria-hidden="true" style="min-width:20px;text-align:center;align-self:center">…</span>'; continue; } b += '<button type="button" data-pg="' + id + ':' + i + '"' + (i === pg ? ' aria-current="page"' : '') + '>' + i + '</button>'; }
      h += '<div class="pager"><span>전체 ' + total + '건 중 ' + ((pg - 1) * per + 1) + '–' + Math.min(pg * per, total) + '</span><div class="pg"><button type="button" data-pg="' + id + ':' + (pg - 1) + '"' + (pg === 1 ? ' disabled' : '') + ' aria-label="이전 쪽">' + ic('chevL', 's16') + '</button>' + b + '<button type="button" data-pg="' + id + ':' + (pg + 1) + '"' + (pg === pages ? ' disabled' : '') + ' aria-label="다음 쪽">' + ic('chevR', 's16') + '</button></div></div>';
    } else if (opts.count !== false && total) h += '<div class="pager"><span>전체 ' + total + '건</span></div>';
    return h;
  };
  A.columnsDialog = function (id, cols) {
    var key = ST.session.userId + ':' + id, order = ((ST.prefs.columns || {})[key] || cols.map(function (c) { return c.key; })).slice();
    function draw(d) {
      d.querySelector('.cols').innerHTML = order.map(function (k, i) { var c = cols.filter(function (x) { return x.key === k; })[0]; return c ? '<li class="row" style="justify-content:space-between;border-top:1px solid var(--line-row);min-height:52px"><span>' + c.label.replace(/<[^>]+>/g, '') + '</span><span><button type="button" class="iconbtn" data-up="' + i + '" aria-label="위로"' + (i === 0 ? ' disabled' : '') + '>' + ic('chevU', 's16') + '</button><button type="button" class="iconbtn" data-dn="' + i + '" aria-label="아래로"' + (i === order.length - 1 ? ' disabled' : '') + '>' + ic('chevD', 's16') + '</button></span></li>' : ''; }).join('');
    }
    A.dialog('<h2 class="dt" id="dlg-t">칸 설정</h2><p class="dd">칸 순서를 바꾸면 ' + esc(A.uname(ST.session.userId)) + ' 님 계정에 저장됩니다.</p><ul class="cols list mt16" style="list-style:none;padding:0"></ul><div class="da"><button type="button" class="btn sec" data-reset>기본 순서</button><button type="button" class="btn" data-ok>저장</button></div>', {
      mount: function (d) {
        draw(d);
        d.addEventListener('click', function (e) {
          var u = e.target.closest('[data-up]'), dn = e.target.closest('[data-dn]');
          if (u) { var i = +u.dataset.up; order.splice(i - 1, 0, order.splice(i, 1)[0]); draw(d); }
          if (dn) { var j = +dn.dataset.dn; order.splice(j + 1, 0, order.splice(j, 1)[0]); draw(d); }
          if (e.target.closest('[data-reset]')) { order = cols.map(function (c) { return c.key; }); draw(d); }
          if (e.target.closest('[data-ok]')) { ST.prefs.columns = ST.prefs.columns || {}; ST.prefs.columns[key] = order; A.save(); A.closeDialog(); A.toast('칸 순서를 저장했습니다'); A.render(); }
        });
      }
    });
  };

  // ---------- 현장 전체 요약 창 ----------
  A.siteData = function (code) {
    var m = A.maps(), s = m.S[code]; if (!s) return null;
    var quotes = ST.quotes.filter(function (q) { return q.site === code; });
    var contracts = ST.contracts.filter(function (c) { return c.site === code; });
    var cset = contracts.map(function (c) { return c.code; });
    var ships = ST.shipments.filter(function (x) { return x.site === code; });
    var rets = ST.returns.filter(function (r) { return r.site === code; });
    var assets = ST.assets.filter(function (a) { return a.site === code && (a.status === 'rented' || a.status === 'retplan' || a.status === 'reserved'); });
    var bills = ST.billing.filter(function (b) { return cset.indexOf(b.contract) >= 0; });
    var monthly = 0; contracts.forEach(function (c) { if (c.pay === 'rent') monthly += RD.contractMonthly(c); });
    var unpaid = 0; bills.forEach(function (b) { if (b.date <= RD.TODAY) unpaid += RD.billingOf(ST, b).unpaid; });
    var rented = assets.filter(function (a) { return a.status !== 'reserved'; }).length;
    var lastQ = quotes.filter(function (q) { return q.status !== 'superseded'; }).sort(function (a, b) { return b.rev - a.rev; })[0] || quotes[0];
    if (!contracts.length && lastQ) monthly = RD.quoteTotals(lastQ).monthly;
    return { s: s, c: m.C[s.customer], quotes: quotes, contracts: contracts, ships: ships, rets: rets, assets: assets, bills: bills, monthly: monthly, unpaid: unpaid, rented: rented, lastQ: lastQ, M: m.M };
  };
  var QST = { draft: ['작성 중', ''], sent: ['발송', 'info'], won: ['계약 전환', 'pos'], superseded: ['이전 차수', ''], change: ['변경 차수', 'warn'] };
  A.quoteBadge = function (q) { var x = QST[q.status] || ['-', '']; return A.badge(x[0], x[1]); };
  A.shipBadge = function (s) { return s.status === 'done' ? A.badge('출고 완료', 'pos', 'ok') : A.badge('출고 예정', 'info'); };
  A.billBadge = function (b) { var f = RD.billingOf(ST, b); if (b.status !== 'confirmed') return A.badge('미확정', 'warn'); if (f.unpaid > 0) return A.badge('확정 · 미수', 'neg'); return A.badge('수납 완료', 'pos', 'ok'); };
  A.siteSections = function (d) {
    var M = d.M;
    var q = A.table('ss-q', [
      { label: '견적코드', cell: function (x) { return A.link('#/quotes/' + x.code, x.code); } }, { label: '차수', cell: function (x) { return RD.pad(x.rev); } },
      { label: '작성일', cell: function (x) { return x.date; }, cls: 'dim' }, { label: '월 렌탈료', cls: 'r', cell: function (x) { return A.num(RD.quoteTotals(x).monthly); } }, { label: '상태', cell: function (x) { return A.quoteBadge(x); } }], d.quotes, { main: false, nopage: true, count: false });
    var sh = A.table('ss-s', [
      { label: '출고번호', cell: function (x) { return A.link('#/shipments/' + x.code, x.code); } }, { label: '출고일', cell: function (x) { return x.date; }, cls: 'dim' },
      { label: '품목', cell: function (x) { var n = 0; x.lines.forEach(function (l) { n += l.qty; }); return x.lines.length + '종 ' + n + '개'; } }, { label: '상태', cell: function (x) { return A.shipBadge(x); } }], d.ships, { main: false, nopage: true, count: false, empty: '출고 기록이 없습니다' });
    var rt = A.table('ss-r', [
      { label: '회수번호', cell: function (x) { return esc(x.code); } }, { label: '구분', cell: function (x) { return x.kind === 'extend' ? '연장' : x.kind === 'all' ? '전량' : '부분'; } },
      { label: '회수일', cell: function (x) { return x.date; }, cls: 'dim' }, { label: '상태', cell: function (x) { return x.status === 'done' ? A.badge('입고 완료', 'pos', 'ok') : A.badge('회수 예정', 'info'); } }], d.rets, { main: false, nopage: true, count: false, empty: '회수·입고 기록이 없습니다' });
    var byModel = {}; d.assets.forEach(function (a) { var k = a.model; byModel[k] = byModel[k] || { model: k, rented: 0, retplan: 0, reserved: 0 }; byModel[k][a.status]++; });
    var as = A.table('ss-a', [
      { label: '모델', cell: function (x) { return '<span class="cell-img">' + A.thumb(x.model, M) + esc(x.model) + '</span>'; } }, { label: '렌탈', cls: 'r', cell: function (x) { return x.rented; } },
      { label: '회수예정', cls: 'r', cell: function (x) { return x.retplan; } }, { label: '출고 대기', cls: 'r', cell: function (x) { return x.reserved; } }], Object.keys(byModel).map(function (k) { return byModel[k]; }), { main: false, nopage: true, count: false, empty: '현장에 있는 자산이 없습니다' });
    var bl = A.table('ss-b', [
      { label: '회차', cell: function (x) { return x.kind === 'rent' ? x.round + '회차' : x.kind === 'lump' ? '일시납' : '변상금'; } }, { label: '청구월', cell: function (x) { return x.month; }, cls: 'dim' },
      { label: '청구액', cls: 'r', cell: function (x) { return A.num(x.amount); } }, { label: '상태', cell: function (x) { return A.billBadge(x); } }], d.bills.slice().reverse(), { main: false, nopage: true, count: false, empty: '청구 기록이 없습니다' });
    return { q: q, s: sh, r: rt, a: as, b: bl };
  };
  A.openSite = function (code) {
    var d = A.siteData(code); if (!d) return;
    if (!A.inScope(d.s.branch)) { A.toast('다른 지점 현장은 볼 수 없습니다', 'err'); return; }   // 지점 역할은 본인 지점 현장·자산만
    A.siteSummary(d);
  };
  A.closeDrawer = function () { var d = document.getElementById('drawer'); if (d) { d.remove(); if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); } };
  A.drawer = function (html, mount) {
    A.closeDrawer(); lastFocus = document.activeElement;
    var ov = document.createElement('div'); ov.className = 'drawer-ov'; ov.id = 'drawer';
    ov.innerHTML = '<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="dw-t" data-ui="site-summary"><button type="button" class="iconbtn x" data-dclose aria-label="닫기">' + ic('x') + '</button>' + html + '</aside>';
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('[data-dclose]')) A.closeDrawer(); if (e.target.closest('a[href]')) A.closeDrawer(); });
    document.body.appendChild(ov); ov.querySelector('.drawer').focus && ov.querySelector('[data-dclose]').focus(); if (typeof guard === 'function') guard();
    if (mount) mount(ov.querySelector('.drawer'));
  };

  // ---------- 통합 검색 ----------
  A.openSearch = function () {
    A.dialog('<h2 class="dt" id="dlg-t">통합 검색</h2><div class="search mt16">' + ic('search') + '<input class="input" id="gs-in" placeholder="메뉴·현장코드·견적코드·자산코드·고객명" autocomplete="off" autofocus></div><div id="gs-res" class="mt16" style="max-height:56vh;overflow:auto"></div>', {
      size: 'lg', mount: function (d) {
        var inp = d.querySelector('#gs-in'), res = d.querySelector('#gs-res');
        function run() {
          var q = inp.value.trim().toLowerCase(), m = A.maps();
          if (!q) { res.innerHTML = '<p class="muted">예: 강남, ST-2612-031, QT-2612-031-01, CH-MSH-02-0001, 누리소프트</p>'; return; }
          var groups = [
            ['메뉴', Object.keys(LABEL).filter(function (k) { return A.allowed(k) && LABEL[k].toLowerCase().indexOf(q) >= 0; }).slice(0, 6).map(function (k) { return ['#/' + k, LABEL[k], '메뉴']; })],
            ['현장', ST.sites.filter(function (s) { return A.inScope(s.branch) && (s.code.toLowerCase().indexOf(q) >= 0 || s.name.toLowerCase().indexOf(q) >= 0 || s.addr.toLowerCase().indexOf(q) >= 0 || m.C[s.customer].name.toLowerCase().indexOf(q) >= 0); }).slice(0, 6).map(function (s) { return ['site:' + s.code, s.code + ' · ' + s.name, m.C[s.customer].name + ' · ' + s.addr]; })],
            ['견적', ST.quotes.filter(function (x) { var s = m.S[x.site]; return A.inScope(s.branch) && (x.code.toLowerCase().indexOf(q) >= 0 || s.name.toLowerCase().indexOf(q) >= 0 || x.site.toLowerCase().indexOf(q) >= 0); }).slice(0, 6).map(function (x) { return ['#/quotes/' + x.code, x.code, m.S[x.site].name + ' · ' + (QST[x.status] || [''])[0]]; })],
            ['자산', ST.assets.filter(function (a) { return A.inScope(a.branch) && a.status !== 'disposed' && (a.code.toLowerCase().indexOf(q) >= 0 || (a.site || '').toLowerCase() === q); }).slice(0, 6).map(function (a) { return ['#/assets?code=' + a.code, a.code, m.M[a.model].name + ' · ' + A.bname(a.branch)]; })]];
          var any = groups.some(function (g) { return g[1].length; });
          res.innerHTML = any ? groups.filter(function (g) { return g[1].length; }).map(function (g) {
            return '<h3 class="sb-heading" style="padding:0">' + g[0] + ' <span class="muted">' + g[1].length + '</span></h3><ul class="list">' + g[1].map(function (r) { return '<li>' + (r[0].indexOf('site:') === 0 ? '<button type="button" data-site="' + esc(r[0].slice(5)) + '">' : '<a href="' + r[0] + '" data-close>') + '<span class="grow"><span class="l1" style="display:block">' + esc(r[1]) + '</span><span class="l2">' + esc(r[2]) + '</span></span>' + ic('chevR', 's16') + (r[0].indexOf('site:') === 0 ? '</button>' : '</a>') + '</li>'; }).join('') + '</ul><div class="mt16"></div>';
          }).join('') : '<p class="muted">‘' + esc(inp.value) + '’에 맞는 결과가 없습니다. 현장코드·고객명을 다시 확인하세요.</p>';
        }
        inp.addEventListener('input', run); run();
        res.addEventListener('click', function (e) { var b = e.target.closest('[data-site]'); if (b) { A.closeDialog(true); A.openSite(b.dataset.site); } });
      }
    });
  };

  // ---------- 라우터 ----------
  A.route = function () {
    var h = location.hash.replace(/^#\/?/, '') || 'home';
    var qs = {}, qi = h.indexOf('?');
    if (qi >= 0) { h.slice(qi + 1).split('&').forEach(function (p) { var kv = p.split('='); qs[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); }); h = h.slice(0, qi); }
    var parts = h.split('/');
    var name = parts[0], param = parts.slice(1).join('/');
    if ((name === 'returns' || name === 'quotes' || name === 'customers') && param === 'new') { name = name + '/new'; param = ''; }
    return { name: name, param: decodeURIComponent(param || ''), qs: qs };
  };
  A.PAGES = {};
  var mountFns = [];
  A.onMount = function (fn) { mountFns.push(fn); };

  A.render = function () {
    ST = RD.load();
    var r = A.route();
    closeMenus(); A.closeDrawer(); A.closeDialog(true);
    if (!ST.session.loggedIn || r.name === 'login') { renderLogin(); return; }
    document.body.classList.remove('login');
    var navKey = PARENT[r.name] || (r.param && GROUPS.some(function (g) { return g.items.some(function (i) { return i[0] === r.name; }); }) ? r.name : r.name);
    var page = A.PAGES[r.name], out;
    mountFns = [];
    if (!page) out = { title: '없는 화면', html: '<div class="ph"><h1 class="h1" data-ui="page-title">이동할 화면이 없습니다</h1></div><p class="desc mt16">주소를 확인하거나 메인으로 돌아가세요.</p><p class="mt24"><a class="btn sec" href="#/home">메인으로</a></p>' };
    else if (!A.allowed(r.name)) out = { title: '권한 없음', html: '<div class="ph"><h1 class="h1" data-ui="page-title">이 화면을 볼 권한이 없습니다</h1></div><p class="desc mt16">' + esc(RD.ROLE_NAME[ST.session.role]) + ' 역할에는 ' + esc(A.label(r.name)) + ' 메뉴가 열려 있지 않습니다. 관리자에게 권한을 요청하세요.</p><p class="mt24"><a class="btn sec" href="#/home">메인으로</a></p>' };
    else out = page(r);
    document.title = (out.title || '렌트온 ERP') + ' · 렌트온 ERP';
    var app = document.getElementById('app');
    parkReset();
    app.innerHTML = '<aside class="sidebar" data-ui="sidebar" id="sb">' + sidebar(navKey) + '</aside>' +
      '<main class="main"><div class="mtop"><button type="button" class="iconbtn" data-act="open-nav" aria-label="메뉴 열기">' + ic('menu') + '</button><span class="row" style="gap:4px"><button type="button" class="iconbtn" data-act="search" aria-label="통합 검색">' + ic('search') + '</button><button type="button" class="iconbtn" data-act="user-menu-m" aria-label="계정 · ' + esc(RD.user(ST.session.userId).name) + '">' + A.avatar(ST.session.userId, true) + '</button><span class="mtop-nm">' + esc(RD.user(ST.session.userId).name) + '</span><button type="button" class="iconbtn" data-act="logout" aria-label="로그아웃">' + ic('logout') + '</button></span></div>' +
      '<div class="acct"><span class="acct-u">' + A.avatar(ST.session.userId, true) + '<span>' + esc(RD.user(ST.session.userId).name) + '</span><span class="muted">' + esc(RD.ROLE_NAME[ST.session.role] + (ST.session.role === 'branch' ? '(' + A.bshort(ST.session.branch) + ')' : '')) + '</span></span><button type="button" class="acct-out" data-act="logout">' + ic('logout', 's16') + '로그아웃</button></div>' +
      '<div class="panel" data-ui="panel"><div class="wrap">' + out.html + '</div><footer class="foot"><span>렌트온 ERP · (주)세온오피스렌탈</span><span>시연용 프로토타입 · 샘플 데이터</span></footer></div></main>';
    mountFns.forEach(function (fn) { try { fn(app); } catch (e) { console.error(e); } });
    if (!A._keepScroll) window.scrollTo(0, 0);
    A._keepScroll = false;
    resetGuard();
  };
  A.rerender = function () { A._keepScroll = true; var y = window.scrollY; A.render(); window.scrollTo(0, y); };
  // 상단 공통: 제목 줄 + 통합 검색 + 동작 단추
  A.head = function (title, opts) {
    opts = opts || {};
    var fav = opts.fav ? '<button type="button" class="iconbtn" data-act="fav" data-route="' + opts.fav + '" aria-pressed="' + ((ST.prefs.favorites || []).indexOf(opts.fav) >= 0) + '" aria-label="즐겨찾기" title="즐겨찾기">' + '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" style="' + ((ST.prefs.favorites || []).indexOf(opts.fav) >= 0 ? 'fill:#18181b;stroke:#18181b' : '') + '">' + I.star + '</svg></button>' : '';
    return (opts.back ? '<a class="back" href="' + opts.back[0] + '">' + ic('chevL', 's16') + esc(opts.back[1]) + '</a>' : '') +
      '<div class="ph' + (opts.back ? ' mt8' : '') + '"><div class="ph-l"><h1 class="h1" data-ui="page-title">' + esc(title) + '</h1>' + (opts.badge || '') + fav + '</div><div class="ph-r">' + (opts.noSearch ? '' : '<div class="search gsearch no-print">' + ic('search') + '<input class="input" data-act="gsearch" placeholder="통합 검색" readonly aria-label="통합 검색 열기"><kbd>⌘K</kbd></div>') + (opts.actions || '') + '</div></div>';
  };

  // ---------- 로그인 ----------
  function renderLogin() {
    document.body.classList.add('login');
    var last = ST.session.userId || 'u01';
    var app = document.getElementById('app');
    app.innerHTML = '<main style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;background:#fff"><form class="login-f" style="width:100%;max-width:384px" novalidate>' +
      '<div class="row" style="gap:10px"><span class="sb-logo" aria-hidden="true">R</span><b>렌트온 ERP</b></div>' +
      '<h1 class="h1 mt32" data-ui="page-title">렌트온 ERP 로그인</h1>' +
      '<label class="mt32" style="display:block;font-weight:500">아이디<input class="input mt8" data-ui="input" name="id" autocomplete="username" value="' + esc(RD.user(last).login) + '"></label>' +
      '<label class="mt24" style="display:block;font-weight:500">비밀번호<input class="input mt8" type="password" name="pw" autocomplete="current-password" value="demo-1234"></label>' +
      '<p class="errmsg" id="lg-err" hidden>' + ic('warn', 's16') + '아이디를 아래 계정에서 고르세요.</p>' +
      '<div class="row mt16" style="justify-content:space-between"><label class="chkline"><input type="checkbox" class="chk" checked>로그인 유지</label></div>' +
      '<button class="btn mt16" type="submit" data-ui="btn-primary" style="width:100%">로그인</button>' +
      '<h2 class="sb-heading mt32" style="padding:0">계정 선택 (누르면 채워집니다)</h2><div class="mt8" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      ROLE_USERS.map(function (r) { var u = RD.user(r[1]); return '<button type="button" class="btn sec" data-fill="' + u.login + '" style="justify-content:flex-start">' + A.avatar(u.id, true) + esc(u.name + ' · ' + RD.ROLE_NAME[r[0]]) + '</button>'; }).join('') +
      '</div><p class="muted mt32" style="font-size:12px">시연용 프로토타입 · 샘플 데이터</p></form></main>';
    var f = app.querySelector('form');
    f.addEventListener('click', function (e) { var b = e.target.closest('[data-fill]'); if (b) { f.id.value = b.dataset.fill; f.querySelector('#lg-err').hidden = true; } });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var u = RD.USERS.filter(function (x) { return x.login === f.id.value.trim() && ROLE_USERS.some(function (r) { return r[1] === x.id; }); })[0];
      if (!u) { f.querySelector('#lg-err').hidden = false; f.id.classList.add('err'); return; }
      ST.session = { userId: u.id, role: u.role, branch: u.branch, loggedIn: true, view: null };
      A.save(); location.hash = '#/home'; A.render(); A.toast(u.name + ' 님, 로그인했습니다');
    });
    f.id.addEventListener('input', function () { f.querySelector('#lg-err').hidden = true; f.id.classList.remove('err'); });
  }
  A.logout = function () { ST.session.loggedIn = false; A.save(); location.hash = '#/login'; };


  // ---------- 날짜 입력: 브라우저 지역 형식 대신 YYYY-MM-DD 글자 입력 + 형식·범위 검사 ----------
  (function () {
    function valid(v, el) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'YYYY-MM-DD 형식으로 입력하세요';
      var d = new Date(v + 'T00:00:00'); if (isNaN(d) || d.toISOString().slice(0, 10) !== v) return '없는 날짜입니다';
      if (el.dataset.min && v < el.dataset.min) return el.dataset.min + ' 이후 날짜를 입력하세요';
      if (el.dataset.max && v > el.dataset.max) return el.dataset.max + ' 이전 날짜를 입력하세요';
      return '';
    }
    function fix(el) {
      if (el.dataset.dateText) return; el.dataset.dateText = '1';
      if (el.min) el.dataset.min = el.min; if (el.max) el.dataset.max = el.max;
      el.type = 'text'; el.setAttribute('inputmode', 'numeric'); el.setAttribute('maxlength', '10'); el.setAttribute('placeholder', 'YYYY-MM-DD'); el.setAttribute('autocomplete', 'off');
      el.addEventListener('input', function () { var v = el.value.replace(/[^\d]/g, '').slice(0, 8); var out = v.length > 6 ? v.slice(0, 4) + '-' + v.slice(4, 6) + '-' + v.slice(6) : v.length > 4 ? v.slice(0, 4) + '-' + v.slice(4) : v; if (out !== el.value) el.value = out; if (el.getAttribute('aria-invalid')) { el.removeAttribute('aria-invalid'); el.setCustomValidity(''); } });
      el.addEventListener('blur', function () { var m = el.value ? valid(el.value, el) : ''; el.setCustomValidity(m); if (m) { el.setAttribute('aria-invalid', 'true'); el.title = m; } else { el.removeAttribute('aria-invalid'); el.removeAttribute('title'); } });
    }
    function scan(root) { (root.querySelectorAll ? root : document).querySelectorAll('input[type=date]').forEach(fix); }
    new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.matches && n.matches('input[type=date]')) fix(n); else scan(n); } }); }); }).observe(document.documentElement, { childList: true, subtree: true });
    if (document.readyState !== 'loading') scan(document); else document.addEventListener('DOMContentLoaded', function () { scan(document); });
  })();
  // ---------- 초기화 단추: 겹치는 구역에서는 숨김 ----------
  var resetBtn = null;
  // 데스크톱: 초기화 단추를 사이드바 아래 비워 둔 자리로 옮긴다(사이드바가 다시 그려지기 전에는 body로 돌려 둔다)
  function parkReset() { var k = document.getElementById('kit-reset'); if (k && k.parentElement !== document.body) document.body.appendChild(k); }
  function resetGuard() {
    resetBtn = document.getElementById('kit-reset');
    if (!resetBtn) return;
    var foot = document.querySelector('.sidebar .sb-foot');
    if (innerWidth >= 1024 && foot) { if (resetBtn.parentElement !== foot) foot.insertBefore(resetBtn, foot.firstChild); }
    else parkReset();
    guard();
  }
  function guard() {
    if (!resetBtn) return;
    if (innerWidth >= 1024) { resetBtn.style.visibility = (document.getElementById('dlg') || document.getElementById('drawer')) ? 'hidden' : ''; return; }   // 데스크톱: 사이드바 전용 자리라 겹칠 일이 없다
    var r = resetBtn.getBoundingClientRect(); resetBtn.style.visibility = 'hidden';
    var blocks = document.querySelectorAll('.panel .wrap > *, .sidebar .sb-foot');
    var hit = false, pad = 120;
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i].getBoundingClientRect();
      if (!b.height) continue;
      if (b.left > r.right || b.right < r.left) continue;
      if (b.top - pad < r.bottom && b.bottom + pad > r.top) { if (blocks[i].querySelector('a,button,input,select') || blocks[i].matches('a,button')) { hit = true; break; } }
    }
    if (document.getElementById('dlg') || document.getElementById('drawer')) hit = true;
    resetBtn.style.visibility = hit ? 'hidden' : '';
  }
  window.addEventListener('scroll', guard, { passive: true }); window.addEventListener('resize', resetGuard); window.addEventListener('load', resetGuard);

  // ---------- 전역 이벤트 ----------
  document.addEventListener('click', function (e) {
    var t = e.target;
    var site = t.closest('[data-site]'); if (site && !t.closest('#gs-res')) { e.preventDefault(); A.openSite(site.dataset.site); return; }
    var g = t.closest('[data-group]'); if (g) { openGroups[g.dataset.group] = !openGroups[g.dataset.group]; var sb = document.getElementById('sb'); var scroll = sb.querySelector('.sb-body').scrollTop; parkReset(); sb.innerHTML = sidebar(PARENT[A.route().name] || A.route().name); sb.querySelector('.sb-body').scrollTop = scroll; resetGuard(); return; }
    var pg = t.closest('[data-pg]'); if (pg && !pg.disabled) { var p = pg.dataset.pg.split(':'); pageState[p[0]] = +p[1]; A.rerender(); return; }
    var act = t.closest('[data-act]');
    if (act) {
      var a = act.dataset.act;
      if (a === 'user-menu') { if (act.getAttribute('aria-expanded') === 'true') closeMenus(); else userMenu(act); return; }
      if (a === 'user-menu-m') { var sbm = document.getElementById('sb'); sbm.classList.add('open'); var scr = document.createElement('div'); scr.className = 'sb-scrim'; scr.addEventListener('click', function () { sbm.classList.remove('open'); scr.remove(); }); document.body.appendChild(scr); userMenu(sbm.querySelector('[data-act=user-menu]')); return; }
      if (a === 'branch-menu') { branchMenu(act); return; }
      if (a === 'logout') { closeMenus(); A.logout(); return; }
      if (a === 'search' || a === 'gsearch') { A.openSearch(); return; }
      if (a === 'open-nav') { var sbo = document.getElementById('sb'); sbo.classList.add('open'); var sc = document.createElement('div'); sc.className = 'sb-scrim'; sc.addEventListener('click', function () { sbo.classList.remove('open'); sc.remove(); }); document.body.appendChild(sc); var first = sbo.querySelector('a,button'); if (first) first.focus(); return; }
      if (a === 'fav') { var rt = act.dataset.route, fv = ST.prefs.favorites = ST.prefs.favorites || []; var ix = fv.indexOf(rt); if (ix >= 0) fv.splice(ix, 1); else fv.push(rt); A.save(); A.toast(ix >= 0 ? '즐겨찾기에서 뺐습니다' : '즐겨찾기에 추가했습니다'); A.rerender(); return; }
    }
    var role = t.closest('[data-role]'); if (role) { closeMenus(); var scrim = document.querySelector('.sb-scrim'); if (scrim) scrim.remove(); A.setRole(role.dataset.role); return; }
    var vw = t.closest('[data-view]'); if (vw) { ST.session.view = vw.dataset.view || null; A.save(); closeMenus(); A.toast((vw.dataset.view ? A.bname(vw.dataset.view) : '전체 지점') + ' 기준으로 보는 중'); A.render(); return; }
    if (!t.closest('.menu') && !t.closest('[data-act=user-menu]') && !t.closest('[data-act=branch-menu]')) closeMenus();
    if (t.closest('.sidebar.open a')) { document.getElementById('sb').classList.remove('open'); var s2 = document.querySelector('.sb-scrim'); if (s2) s2.remove(); }
  });
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); A.openSearch(); }
    if (e.key === 'Escape') { if (document.querySelector('.menu')) closeMenus(); else if (document.getElementById('dlg')) A.closeDialog(); else if (document.getElementById('drawer')) A.closeDrawer(); }
  });
  window.addEventListener('hashchange', function () { A.render(); });
  window.addEventListener('storage', function (e) { if (e.key === RD.KEY) { RD.reload(); A.rerender(); } });
  document.addEventListener('DOMContentLoaded', function () {
    ST = RD.load();
    if (window.DemoKit) DemoKit.reset({ onReset: function () { RD.reset(); location.hash = '#/home'; location.reload(); } });
    A.render();
  });
})();
