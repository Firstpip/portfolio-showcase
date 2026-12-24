/* 모아영수 — 관리자 PC 화면 */
(function () {
  'use strict';
  var M = window.Moa, F = window.MoaFiles, esc = M.esc, won = M.won, num = M.num;
  M.ACTION.edit = '정보 수정';
  var app = document.getElementById('app');
  var S = M.load();
  var dirty = false, lastHash = location.hash, skipGuard = false;
  var RS = { tab: 'all', m: '2026-12', basis: 'submitted', group: '', type: '', warn: false, q: '', page: 1, size: 20, sort: 'date', dir: -1, sel: {}, sumOpen: false, method: '', showMethod: false };
  try { Object.assign(RS, JSON.parse(sessionStorage.getItem('moa.rs') || '{}')); RS.sel = {}; } catch (e) { /* */ }
  var ES = null;
  var zoom = { z: 1, rot: 0 };
  var editMode = false;
  var openSecs = { ocr: true, sub: true, hist: true };

  function viewer() { return M.person(S.adminView) || M.person('a-root'); }
  function isSuper() { return viewer().role === 'super'; }
  function scopeG() { return isSuper() ? S.groups.map(function (g) { return g.id; }) : [viewer().groupId]; }
  function inScope(r) { return scopeG().indexOf(r.groupId) >= 0; }
  function save() { M.save(); }
  function chip(st) { return '<span class="chip ' + st + '">' + M.STATUS[st] + '</span>'; }
  function dotDate(v) { return String(v || '').replace(/-/g, '.'); }
  function isoDate(t) { var m = String(t.value).trim().match(/^(\d{4})[.\-\/ ]?(\d{1,2})[.\-\/ ]?(\d{1,2})$/); if (!m) return null; var d = new Date(+m[1], +m[2] - 1, +m[3]); if (d.getMonth() !== +m[2] - 1) return null; var v = m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2); if ((t.dataset.min && v < t.dataset.min) || (t.dataset.max && v > t.dataset.max)) return null; return v; }
  function toast(msg, icn) { document.querySelectorAll('.toast').forEach(function (t) { t.remove(); }); var t = document.createElement('div'); t.className = 'toast'; t.dataset.t = Date.now(); t.setAttribute('role', 'status'); t.innerHTML = ico(icn || 'check', 's16') + esc(msg); document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3000); }
  function btn(label, opt) { opt = opt || {}; return '<button class="b ' + (opt.cls || '') + '"' + (opt.attrs || '') + (opt.disabled ? ' disabled' : '') + '><span class="f">' + (opt.icon ? ico(opt.icon) : '') + label + '</span></button>'; }
  function sel(name, options, value, attrs) { return '<span class="fld sel"><select ' + (attrs || '') + ' aria-label="' + name + '">' + options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></span>'; }
  function pct(a, b) { return b ? Math.round(a / b * 1000) / 10 : 0; }

  /* ---------- 틀 ---------- */
  function sidebar(cur) {
    var v = viewer(), sup = isSuper();
    var pend = S.receipts.filter(function (r) { return inScope(r) && r.status === 'pending'; }).length;
    function item(key, href, icon, label, extra, sub) { return '<a class="nav-i' + (sub ? ' sub' : '') + '" data-nav="' + key + '" href="' + href + '"' + (cur === key ? ' aria-current="page"' : '') + '>' + (sub ? '' : ico(icon)) + label + (extra || '') + '</a>'; }
    return '<aside class="side" data-role="sidebar"><div class="side-acc"><button class="acc-btn" data-action="acc-menu" aria-haspopup="menu" aria-expanded="false"><b>' + esc(v.name) + ico('caret', 's16') + '</b><span>' + (sup ? '나눔이음 복지재단 · 총괄 관리자' : esc(M.group(v.groupId).name) + ' · 그룹 관리자') + '</span></button>' +
      '<button class="icon-btn" data-action="collapse" aria-label="사이드바 접기">' + ico('panel', 's16') + '</button></div>' +
      '<nav class="side-nav" aria-label="관리자 메뉴">' +
      '<button class="nav-i" data-action="alerts">' + ico('bell') + '알림<span class="cnt">' + S.receipts.filter(function (r) { return inScope(r) && r.status === 'pending' && r.warnings && r.warnings.length; }).length + '</span></button><hr>' +
      item('dashboard', '#/dashboard', 'grid', '대시보드') +
      item('review', '#/review', 'inbox', '검수함', '<span class="cnt num">' + pend + '</span>') +
      item('export', '#/export', 'export', '내보내기') +
      (sup ? '<div class="nav-grp">' + ico('folder') + '기준 정보' + ico('up') + '</div>' +
        item('groups', '#/groups', '', '그룹·계정', '', true) + item('rules', '#/rules', '', '검증 규칙', '', true) + item('tax', '#/tax', '', '세율', '', true) +
        item('logs', '#/logs', 'shield', '접근 로그') : '') +
      '<hr></nav><div class="side-foot"><button data-action="help">' + ico('help') + '도움말</button><a data-link="user" href="index.html">' + ico('user') + '사용자 화면</a></div></aside>';
  }
  function frame(cur, body, panel) {
    return '<div class="layout">' + sidebar(cur) + '<main class="main">' + body + '<div class="foot-a">시연용 프로토타입 · 샘플 데이터</div></main>' + (panel || '') + '</div>';
  }
  function titleTabs(tabs) { // [[label, href, current]]
    return '<div class="ttabs">' + tabs.map(function (t, i) {
      return (i ? '<span class="sep" aria-hidden="true"></span>' : '') + (t[2] ? '<h1 data-role="page-title">' + esc(t[0]) + '</h1>' : '<a href="' + t[1] + '">' + esc(t[0]) + '</a>');
    }).join('') + '</div>';
  }

  /* ---------- 라우터 ---------- */
  function parseHash() { var h = location.hash || '#/dashboard'; var s = h.slice(1).split('?'); return { parts: s[0].split('/').filter(Boolean), q: new URLSearchParams(s[1] || '') }; }
  function render() {
    document.querySelectorAll('.toast').forEach(function (x) { if (Date.now() - (+x.dataset.t || 0) > 400) x.remove(); });
    S = M.load();
    var r = parseHash(), p = r.parts[0] || 'dashboard';
    if (!S.session.admin && p !== 'login') { location.replace('#/login'); return; }
    if (!isSuper() && ['groups', 'rules', 'tax', 'logs'].indexOf(p) >= 0) { location.replace('#/dashboard'); return; }
    document.querySelectorAll('.modal-bg,.zoom-full,.pop').forEach(function (x) { x.remove(); });
    var html;
    switch (p) {
      case 'login': html = viewLogin(); break;
      case 'review': html = viewReview(r); break;
      case 'export': html = viewExport(); break;
      case 'groups': html = viewGroups(r.q); break;
      case 'rules': html = viewRules(); break;
      case 'tax': html = viewTax(); break;
      case 'logs': html = viewLogs(r.q); break;
      default: html = viewDashboard(r.q);
    }
    var ae = document.activeElement; if (ae && ae.dataset && ae.dataset.date && app.contains(ae)) { window.__rendering = true; ae.blur(); window.__rendering = false; }
    app.innerHTML = html;
    if (p !== 'review' || !r.parts[1]) window.scrollTo(0, p === 'review' ? (+sessionStorage.getItem('moa.rscroll') || 0) : 0);
    var selRow = document.querySelector('tr.row.sel'); if (selRow && r.parts[1]) { var rb = selRow.getBoundingClientRect(); if (rb.top < 0 || rb.bottom > innerHeight) selRow.scrollIntoView({ block: 'center' }); }
    document.body.setAttribute('data-page', p);
  }
  window.addEventListener('hashchange', function () {
    if (skipGuard) { skipGuard = false; lastHash = location.hash; return; }
    if (dirty) { var target = location.hash; skipGuard = true; location.hash = lastHash; ask('저장하지 않고 떠날까요?', '바꾼 내용이 저장되지 않아요.', '저장하지 않고 떠나기', function () { dirty = false; draft = null; location.hash = target; }, true); return; }
    if (dirty) { dirty = false; draft = null; }
    if ((lastHash || '').indexOf('#/review') === 0 && !/^#\/review\/./.test(lastHash || '')) sessionStorage.setItem('moa.rscroll', String(window.scrollY));
    lastHash = location.hash; render();
  });

  /* ---------- M1 대시보드 ---------- */
  function periodRange(pr, q) {
    if (pr === 'm12') return ['2026-12-01', '2026-12-31', '12월', 1 / 3];
    if (pr === 'm11') return ['2026-11-01', '2026-11-30', '11월', 1 / 3];
    if (pr === 'm10') return ['2026-10-01', '2026-10-31', '10월', 1 / 3];
    if (pr === 'custom') { var f = q.get('from') || '2026-12-01', t = q.get('to') || '2026-12-24'; var days = (M.parse(t + 'T00:00') - M.parse(f + 'T00:00')) / 864e5 + 1; return [f, t, f.slice(5).replace('-', '.') + '~' + t.slice(5).replace('-', '.'), Math.min(1, days / 92)]; }
    return ['2026-10-01', '2026-12-31', '4분기', 1];
  }
  function viewDashboard(q) {
    var tab = q.get('tab') || 'group', pr = q.get('p') || 'q4', gsel = q.get('g') || '', hideZero = q.get('z') === '1', sort = q.get('s') || 'rate';
    var rg = periodRange(pr, q), from = rg[0], to = rg[1], ratio = rg[3];
    var groups = S.groups.filter(function (g) { return scopeG().indexOf(g.id) >= 0 && (!gsel || g.id === gsel) && (!hideZero || g.budget > 0); });
    var gids = groups.map(function (g) { return g.id; });
    var recs = S.receipts.filter(function (r) { return gids.indexOf(r.groupId) >= 0 && r.status !== 'deleted'; });
    var inP = recs.filter(function (r) { return r.usedAt.slice(0, 10) >= from && r.usedAt.slice(0, 10) <= to; });
    var spentAll = 0, budAll = 0;
    var rows = groups.map(function (g) {
      var sp = M.spent(g.id, from, to), bud = Math.round(g.budget * ratio / 10) * 10;
      spentAll += sp; budAll += bud;
      var mem = S.users.filter(function (u) { return u.groupId === g.id; }).length;
      var pend = recs.filter(function (r) { return r.groupId === g.id && r.status === 'pending'; }).length;
      return { g: g, sp: sp, bud: bud, rate: pct(sp, bud), mem: mem, pend: pend };
    });
    rows.sort(function (a, b) { return sort === 'name' ? a.g.name.localeCompare(b.g.name) : sort === 'pend' ? b.pend - a.pend : b.rate - a.rate; });
    var pendAll = recs.filter(function (r) { return r.status === 'pending'; }).length;
    var revAll = recs.filter(function (r) { return r.status === 'revise'; });
    // 전월 대비(12월 1~24일 vs 11월 1~24일, 승인 기준)
    var appr = function (f, t) { return recs.filter(function (r) { return r.status === 'approved' && r.usedAt.slice(0, 10) >= f && r.usedAt.slice(0, 10) <= t; }).reduce(function (s, r) { return s + r.total; }, 0); };
    var dec = appr('2026-12-01', '2026-12-24'), nov = appr('2026-11-01', '2026-11-24');
    var mom = nov ? Math.round((dec - nov) / nov * 1000) / 10 : 0;
    function qs(o) { var p = { tab: tab, p: pr, g: gsel, z: hideZero ? '1' : '', s: sort, from: q.get('from') || '', to: q.get('to') || '' }; Object.assign(p, o); return '#/dashboard?' + Object.keys(p).filter(function (k) { return p[k]; }).map(function (k) { return k + '=' + encodeURIComponent(p[k]); }).join('&'); }
    var body = '<div class="ph">' + titleTabs([['대시보드', '#/dashboard', true]]) + '<div class="ph-act">' + btn('엑셀 내려받기', { icon: 'download', attrs: ' data-action="dash-csv"' }) + '</div></div>' +
      '<div class="stabs-a" style="margin-top:12px"><nav role="tablist" aria-label="보기"><a role="tab" href="' + qs({ tab: 'group' }) + '" aria-selected="' + (tab === 'group') + '">그룹별</a><a role="tab" href="' + qs({ tab: 'type' }) + '" aria-selected="' + (tab === 'type') + '">지출 유형별</a></nav></div>' +
      '<div class="wrap"><div style="display:flex;align-items:center;justify-content:space-between;margin-top:16px;gap:8px;flex-wrap:wrap"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
      sel('기간', [['q4', '이번 분기 (10~12월)'], ['m12', '2026년 12월'], ['m11', '2026년 11월'], ['m10', '2026년 10월'], ['custom', '직접 입력']], pr, 'data-dash="p"') +
      (pr === 'custom' ? '<span class="fld"><input type="text" class="date-in" data-date="1" inputmode="numeric" maxlength="10" placeholder="YYYY.MM.DD" data-dash="from" value="' + dotDate(from) + '" data-min="2026-10-01" data-max="2026-12-31" aria-label="시작일"></span><span>~</span><span class="fld"><input type="text" class="date-in" data-date="1" inputmode="numeric" maxlength="10" placeholder="YYYY.MM.DD" data-dash="to" value="' + dotDate(to) + '" data-min="2026-10-01" data-max="2026-12-31" aria-label="종료일"></span>' : '') +
      (isSuper() ? sel('그룹', [['', '전체 그룹 ' + S.groups.length + '개']].concat(S.groups.map(function (g) { return [g.id, g.name]; })), gsel, 'data-dash="g"') : '') +
      '</div><label style="display:inline-flex;align-items:center;gap:4px;font-size:14px;color:var(--ink-2)"><span class="sw"><input type="checkbox" data-dash="z"' + (hideZero ? ' checked' : '') + ' aria-label="예산 없는 그룹 제외"><i></i></span>예산 없는 그룹 제외</label></div>' +
      '<div class="cards2"><div><div class="lbl">' + rg[2] + ' 총 집행액 <span style="font-size:13px;color:var(--muted)">(승인 기준)</span></div><div class="val num">' + num(spentAll) + '원 <small>예산 대비 ' + pct(spentAll, budAll).toFixed(1) + '%</small></div><div class="sub2 num">예산 ' + num(budAll) + '원 · 12월 승인액 전월 같은 기간 대비 ' + (mom >= 0 ? '+' : '') + mom.toFixed(1) + '%</div></div>' +
      '<a href="#/review?status=pending" data-action="go-pending"><div class="lbl">검수 대기</div><div class="val num">' + pendAll + '건' + ico('next') + '</div><div class="sub2 num">보완 요청 ' + revAll.length + '건 · 경고 있는 대기 ' + recs.filter(function (r) { return r.status === 'pending' && r.warnings && r.warnings.length; }).length + '건</div></a></div>';
    if (tab === 'type') {
      var types = M.TYPES.map(function (t) {
        var rs = inP.filter(function (r) { return r.type === t; }), ap = rs.filter(function (r) { return r.status === 'approved'; });
        return { t: t, n: rs.length, ap: ap.reduce(function (s, r) { return s + r.total; }, 0), apn: ap.length, w: rs.filter(function (r) { return r.warnings && r.warnings.length; }).length, wh: ap.reduce(function (s, r) { return s + (r.withholding || 0); }, 0) };
      });
      var tot = types.reduce(function (s, x) { return s + x.ap; }, 0);
      body += '<div class="card"><div class="card-h"><h2>지출 유형별 집행</h2></div><div class="tbl-wrap" style="margin-top:16px"><table class="t"><thead><tr><th class="first">지출 유형</th><th class="r">제출 건수</th><th class="r">승인 건수</th><th class="r">승인 합계</th><th style="width:280px">비중</th><th class="r">원천세</th><th class="r last">경고 건수</th></tr></thead><tbody>' +
        types.map(function (x) { var p = pct(x.ap, tot); return '<tr><td class="first">' + x.t + '</td><td class="r num">' + x.n + '건</td><td class="r num">' + x.apn + '건</td><td class="r num">' + won(x.ap) + '</td><td><div class="rate"><div class="track"><i style="width:' + p + '%"></i></div><span class="num">' + p.toFixed(1) + '%</span></div></td><td class="r num">' + (x.wh ? won(x.wh) : '-') + '</td><td class="r num last">' + x.w + '건</td></tr>'; }).join('') +
        '</tbody></table></div></div>';
    } else {
      body += '<div class="card"><div class="card-h"><h2>그룹별 집행률</h2>' + sel('정렬', [['rate', '집행률 높은 순'], ['pend', '검수 대기 많은 순'], ['name', '이름순']], sort, 'data-dash="s"') + '</div>' +
        (revAll.length ? '<div class="infobox"><b>' + ico('infoFill') + '보완 요청에 답하지 않은 영수증이 ' + revAll.length + '건 있어요</b><p>사용자에게 다시 알려 주거나 검수함에서 사유를 확인해 보세요. 답이 늦으면 집행률이 실제보다 낮게 보여요.</p><div style="display:flex;gap:8px">' + btn('미응답자 알림 보내기', { attrs: ' data-action="nudge"' }) + '<a class="b" href="#/review?status=revise"><span class="f">검수함에서 보기</span></a></div></div>' : '<div style="height:16px"></div>') +
        '<div class="tbl-wrap"><table class="t"><colgroup><col style="width:270px"><col style="width:110px"><col style="width:70px"><col style="width:140px"><col style="width:140px"><col><col style="width:96px"><col style="width:60px"></colgroup><thead><tr><th class="first">그룹</th><th>그룹 관리자</th><th class="r">인원</th><th class="r">예산' + (ratio < 1 ? '(기간 환산)' : '') + '</th><th class="r">집행액</th><th>집행률</th><th class="r">검수 대기</th><th></th></tr></thead><tbody>' +
        rows.map(function (x) {
          var over = x.rate >= 90;
          return '<tr class="row" data-role="group-row" data-href="#/review?group=' + x.g.id + '"><td class="first"><a class="cell-link" href="#/review?group=' + x.g.id + '" style="text-decoration:none;font-weight:600">' + esc(x.g.name) + '</a></td><td>' + esc(M.person(x.g.managerId).name) + '</td><td class="r num">' + x.mem + '명</td><td class="r num">' + (x.bud ? num(x.bud) : '<span class="muted">예산 없음</span>') + '</td><td class="r num">' + num(x.sp) + '</td>' +
            '<td><div class="rate"><div class="track" role="img" aria-label="집행률 ' + x.rate.toFixed(1) + '%"><i class="' + (over ? 'over' : '') + '" style="width:' + Math.min(100, x.rate) + '%"></i></div><span class="num' + (over ? ' over' : '') + '">' + x.rate.toFixed(1) + '%</span>' + (over ? '<span class="chip warn">90% 넘음</span>' : '') + '</div></td><td class="r num">' + (x.pend ? '<b>' + x.pend + '건</b>' : '<span class="muted">0건</span>') + '</td><td class="c muted">' + ico('next', 's16') + '</td></tr>';
        }).join('') + '<tr><td class="first" style="font-weight:700">합계</td><td></td><td class="r num">' + rows.reduce(function (s, x) { return s + x.mem; }, 0) + '명</td><td class="r num" style="font-weight:700">' + num(budAll) + '</td><td class="r num" style="font-weight:700">' + num(spentAll) + '</td><td><b class="num">' + pct(spentAll, budAll).toFixed(1) + '%</b></td><td class="r num" style="font-weight:700">' + rows.reduce(function (s, x) { return s + x.pend; }, 0) + '건</td><td></td></tr></tbody></table></div></div>';
    }
    body += '</div>';
    return frame('dashboard', body);
  }

  /* ---------- M2 검수함 ---------- */
  function persistRS() { var c = Object.assign({}, RS); delete c.sel; sessionStorage.setItem('moa.rs', JSON.stringify(c)); }
  function baseRows() {
    var q = RS.q.trim().toLowerCase();
    return S.receipts.filter(function (r) {
      if (!inScope(r) || r.status === 'deleted') return false;
      var d = RS.basis === 'submitted' ? r.submittedAt : r.usedAt;
      if (RS.m !== 'all' && d.slice(0, 7) !== RS.m) return false;
      if (RS.group && r.groupId !== RS.group) return false;
      if (RS.type && r.type !== RS.type) return false;
      if (RS.method && r.method !== RS.method) return false;
      if (RS.warn && !(r.warnings && r.warnings.length)) return false;
      if (q) { var u = M.person(r.userId); var hay = (r.merchant + ' ' + u.name + ' ' + (r.memo || '') + ' ' + (r.purpose || '') + ' ' + r.total).toLowerCase(); if (hay.indexOf(q) < 0 && String(r.total).indexOf(q.replace(/[^0-9]/g, '') || '@') < 0) return false; }
      return true;
    });
  }
  function filteredRows() {
    var rows = baseRows().filter(function (r) { return RS.tab === 'all' || r.status === RS.tab; });
    var key = RS.sort;
    rows.sort(function (a, b) {
      var x, y;
      if (key === 'amount') { x = a.total; y = b.total; }
      else if (key === 'merchant') { x = a.merchant; y = b.merchant; }
      else if (key === 'status') { x = a.status; y = b.status; }
      else { x = RS.basis === 'submitted' ? a.submittedAt : a.usedAt; y = RS.basis === 'submitted' ? b.submittedAt : b.usedAt; }
      return (x < y ? -1 : x > y ? 1 : 0) * RS.dir;
    });
    return rows;
  }
  function monthLabel(m) { return m === 'all' ? '전체 기간' : m.slice(0, 4) + '년 ' + (+m.slice(5)) + '월'; }
  function viewReview(r) {
    var q = r.q;
    if (q.get('group') != null || q.get('status') != null) {
      RS.group = q.get('group') || ''; RS.tab = q.get('status') || 'all'; RS.m = q.get('group') ? 'all' : (q.get('status') ? 'all' : RS.m); RS.page = 1; persistRS();
      history.replaceState(null, '', '#/review'); lastHash = '#/review';
    }
    if (q.get('view') === 'history') return viewHistory(q);
    var openId = r.parts[1];
    var base = baseRows();
    var counts = { all: base.length }; ['pending', 'revise', 'approved', 'rejected'].forEach(function (s) { counts[s] = base.filter(function (x) { return x.status === s; }).length; });
    var rows = filteredRows();
    var pages = Math.max(1, Math.ceil(rows.length / RS.size)); if (RS.page > pages) RS.page = pages;
    if (openId) { var ix = rows.findIndex(function (x) { return x.id === openId; }); if (ix >= 0) RS.page = Math.floor(ix / RS.size) + 1; }
    var pageRows = rows.slice((RS.page - 1) * RS.size, RS.page * RS.size);
    var sum = rows.reduce(function (s, x) { return s + x.total; }, 0), wh = rows.reduce(function (s, x) { return s + (x.withholding || 0); }, 0);
    var pageSum = pageRows.reduce(function (s, x) { return s + x.total; }, 0);
    var selIds = Object.keys(RS.sel).filter(function (k) { return RS.sel[k]; });
    var months = ['all', '2026-10', '2026-11', '2026-12'], mi = months.indexOf(RS.m);
    function th(label, key, cls) { var on = RS.sort === key; return '<th class="' + (cls || '') + '"><button class="sort" data-action="sort" data-key="' + key + '"' + (on ? ' aria-sort="' + (RS.dir < 0 ? 'descending' : 'ascending') + '"' : '') + '>' + label + ico(on ? (RS.dir < 0 ? 'down' : 'up') : 'swap', 's16') + '</button></th>'; }
    var tabs = [['all', '전체'], ['pending', '검수 대기'], ['revise', '보완 요청'], ['approved', '승인'], ['rejected', '반려']];
    var body = '<div class="ph">' + titleTabs([['검수', '#/review', true], ['처리 이력', '#/review?view=history']]) +
      '<div class="ph-act">' + btn('엑셀 내려받기', { icon: 'download', attrs: ' data-action="list-csv"' }) + btn('', { cls: 'icon', icon: 'more', attrs: ' data-action="list-more" aria-label="더 보기"' }) + '</div></div>' +
      '<div class="stabs-a"><nav role="tablist" aria-label="처리 상태">' + tabs.map(function (t) { return '<button role="tab" data-action="tab" data-tab="' + t[0] + '" aria-selected="' + (RS.tab === t[0]) + '">' + t[1] + '<span class="badge">' + counts[t[0]] + '</span></button>'; }).join('') + '</nav>' +
      '<div class="right"><span class="fld sel" style="height:44px"><select data-rs="basis" aria-label="날짜 기준" style="border:0"><option value="submitted"' + (RS.basis === 'submitted' ? ' selected' : '') + '>제출일로 보기</option><option value="used"' + (RS.basis === 'used' ? ' selected' : '') + '>사용일로 보기</option></select></span><span class="vsep"></span>' + btn('', { cls: 'ghost icon', icon: 'sliders', attrs: ' data-action="cols" aria-label="열 설정"' }) + '</div></div>' +
      '<div class="filters"><span class="fld search">' + ico('search') + '<input type="search" data-rs="q" placeholder="가맹점, 사용자, 메모, 금액으로 검색" value="' + esc(RS.q) + '" aria-label="검색"></span><span class="vsep"></span>' +
      '<span class="month"><button data-action="month" data-d="-1" aria-label="이전 달"' + (mi > 1 ? '' : ' disabled') + '>' + ico('back', 's16') + '</button><b class="num">' + monthLabel(RS.m) + '</b><button data-action="month" data-d="1" aria-label="다음 달"' + (mi > 0 && mi < 3 ? '' : ' disabled') + '>' + ico('next', 's16') + '</button></span>' +
      (isSuper() ? sel('그룹', [['', '전체 그룹']].concat(S.groups.map(function (g) { return [g.id, g.name]; })), RS.group, 'data-rs="group"') : '') +
      sel('지출 유형', [['', '지출 유형']].concat(M.TYPES.map(function (t) { return [t, t]; })), RS.type, 'data-rs="type"') +
      (RS.showMethod ? sel('결제 수단', [['', '결제 수단'], ['법인카드', '법인카드'], ['개인 카드(정산)', '개인 카드(정산)'], ['현금', '현금'], ['계좌 이체', '계좌 이체']], RS.method, 'data-rs="method"') : '') +
      '<button class="togglebtn" data-action="warn" aria-pressed="' + RS.warn + '"><span>' + ico('alert') + '경고만</span></button>' +
      (RS.showMethod ? '' : '<button class="addf" data-action="add-filter">' + ico('plus', 's16') + '필터 추가</button>') + '</div>' +
      (selIds.length ? '<div class="sumline" style="background:var(--row-sel)"><b class="num">' + selIds.length + '건 선택</b><span class="num">합계 ' + won(selIds.reduce(function (s, id) { var x = M.receipt(id); return s + (x ? x.total : 0); }, 0)) + '</span>' + btn('선택 승인', { cls: 'primary sm', attrs: ' data-action="bulk-approve"' }) + btn('선택 해제', { cls: 'sm', attrs: ' data-action="bulk-clear"' }) + '<span class="kbd-hint">경고가 있는 건은 상세에서 확인한 뒤 처리돼요</span></div>' :
        '<div class="sumline"><span>총 합계</span><b class="num">' + won(sum) + '</b><span class="vsep"></span><span>원천세</span><b class="num">' + won(wh) + '</b><button class="linkbtn" data-action="sum-open" aria-expanded="' + RS.sumOpen + '">' + (RS.sumOpen ? '접기' : '펼쳐보기') + '</button></div>') +
      (RS.sumOpen && !selIds.length ? '<div class="sumdetail">' + M.TYPES.map(function (t) { var rs = rows.filter(function (x) { return x.type === t; }); return '<span>' + t + ' ' + rs.length + '건<b class="num">' + won(rs.reduce(function (s, x) { return s + x.total; }, 0)) + '</b></span>'; }).join('') + '<span>공급가액<b class="num">' + won(rows.reduce(function (s, x) { return s + x.supply; }, 0)) + '</b></span><span>부가세<b class="num">' + won(rows.reduce(function (s, x) { return s + x.vat; }, 0)) + '</b></span></div>' : '') +
      '<div class="tbl-wrap"><table class="t" style="' + (openId ? 'width:1180px' : '') + '"><colgroup><col style="width:56px"><col style="width:52px"><col style="width:96px"><col style="width:150px"><col style="width:' + (RS.hideGroup ? 0 : 168) + 'px"><col><col style="width:120px"><col style="width:92px"><col style="width:92px"><col style="width:92px"></colgroup>' +
      '<thead><tr><th style="padding-left:20px"><span class="cb"><input type="checkbox" data-action="check-all" aria-label="이 쪽 전체 선택"' + (pageRows.length && pageRows.every(function (x) { return RS.sel[x.id]; }) ? ' checked' : '') + '><i></i></span></th><th>경고</th>' + th('상태', 'status') + th(RS.basis === 'submitted' ? '제출일시' : '사용일시', 'date') + '<th>' + (RS.hideGroup ? '' : '그룹') + '</th>' + th('가맹점', 'merchant') + th('금액', 'amount', 'r') + '<th>지출 유형</th><th>사용자</th><th class="c" style="border-left:1px solid var(--line-soft)">처리</th></tr></thead><tbody>' +
      (pageRows.length ? pageRows.map(function (x) {
        var w = x.warnings && x.warnings.length, u = M.person(x.userId);
        var act;
        if (x.status === 'pending' && !w) act = '<button class="b primary sm" data-action="approve" data-id="' + x.id + '" aria-label="' + esc(x.merchant) + ' 승인"><span class="f">승인</span></button>';
        else if (x.status === 'pending') act = '<button class="b line-dark sm" data-action="open" data-id="' + x.id + '" aria-label="' + esc(x.merchant) + ' 검토"><span class="f">검토</span></button>';
        else if (x.status === 'revise') act = '<span class="done-txt">보완 대기</span>';
        else act = '<span class="done-txt">완료</span>';
        var d = RS.basis === 'submitted' ? x.submittedAt : x.usedAt;
        return '<tr class="row' + (x.id === openId ? ' sel' : '') + '" tabindex="0" data-role="review-row" data-id="' + x.id + '" data-merchant="' + esc(x.merchant) + '" data-status="' + x.status + '">' +
          '<td style="padding-left:20px"><span class="cb"><input type="checkbox" data-action="check" data-id="' + x.id + '" aria-label="' + esc(x.merchant) + ' 선택"' + (RS.sel[x.id] ? ' checked' : '') + '><i></i></span></td>' +
          '<td>' + (w ? '<span class="warn-ico" title="' + esc(x.warnings.map(function (v) { return v.label; }).join(', ')) + '">' + ico('alert') + '<span class="sr">경고 ' + esc(x.warnings.map(function (v) { return v.label; }).join(', ')) + '</span></span>' : '') + '</td>' +
          '<td>' + chip(x.status) + '</td><td class="num">' + M.dt(d) + '</td><td>' + (RS.hideGroup ? '' : esc(M.group(x.groupId).name)) + '</td>' +
          '<td>' + esc(x.merchant) + (x.memo || x.purpose ? '<span class="memo-ico" title="' + esc(x.purpose || x.memo) + '">' + ico('chat', 's16') + '</span>' : '') + '</td>' +
          '<td class="r num" style="font-weight:600">' + won(x.total) + '</td><td>' + x.type + '</td><td>' + esc(u.name) + '</td><td class="act">' + act + '</td></tr>';
      }).join('') : '<tr class="empty-row"><td colspan="10"><b>조건에 맞는 영수증이 없어요</b>검색어나 필터를 바꿔 보세요<br>' + btn('필터 초기화', { attrs: ' data-action="reset-filter"' }) + '</td></tr>') +
      '</tbody></table></div>' +
      '<div class="pager"><div class="pg"><button data-action="page" data-p="1" aria-label="첫 쪽"' + (RS.page > 1 ? '' : ' disabled') + '>' + ico('back', 's16') + ico('back', 's16') + '</button><button data-action="page" data-p="' + (RS.page - 1) + '" aria-label="이전 쪽"' + (RS.page > 1 ? '' : ' disabled') + '>' + ico('back', 's16') + '</button><span class="cur num">' + RS.page + '</span><span class="num">/ ' + pages + '쪽</span><button data-action="page" data-p="' + (RS.page + 1) + '" aria-label="다음 쪽"' + (RS.page < pages ? '' : ' disabled') + '>' + ico('next', 's16') + '</button><button data-action="page" data-p="' + pages + '" aria-label="마지막 쪽"' + (RS.page < pages ? '' : ' disabled') + '>' + ico('next', 's16') + ico('next', 's16') + '</button></div>' +
      '<div style="display:flex;align-items:center;gap:12px"><span class="num">' + (rows.length ? ((RS.page - 1) * RS.size + 1) + '-' + ((RS.page - 1) * RS.size + pageRows.length) : 0) + '개 (합계 ' + won(pageSum) + ') / 총 ' + rows.length + '개</span>' + sel('쪽당 개수', [[20, '20개씩 보기'], [50, '50개씩 보기'], [100, '100개씩 보기']], RS.size, 'data-rs="size"') + '</div></div>';
    var panel = openId ? detailPanel(M.receipt(openId), rows) : '';
    return frame('review', body, panel);
  }
  function viewHistory(q) {
    var page = +(q.get('page') || 1);
    var ev = [];
    S.receipts.forEach(function (r) { if (!inScope(r)) return; r.history.forEach(function (h) { if (h.action !== 'submit') ev.push({ h: h, r: r }); }); });
    ev.sort(function (a, b) { return a.h.at < b.h.at ? 1 : -1; });
    var size = 20, pages = Math.max(1, Math.ceil(ev.length / size)); page = Math.min(page, pages);
    var list = ev.slice((page - 1) * size, page * size);
    var body = '<div class="ph">' + titleTabs([['검수', '#/review'], ['처리 이력', '#/review?view=history', true]]) + '<div class="ph-act">' + btn('엑셀 내려받기', { icon: 'download', attrs: ' data-action="hist-csv"' }) + '</div></div>' +
      '<div class="sumline" style="margin-top:16px"><span>처리 기록</span><b class="num">' + ev.length + '건</b><span class="kbd-hint">승인·보완 요청·반려·다시 제출·삭제를 처리자와 시각으로 남겨요. 기록은 지워지지 않아요.</span></div>' +
      '<div class="tbl-wrap"><table class="t"><colgroup><col style="width:190px"><col style="width:110px"><col style="width:130px"><col style="width:200px"><col style="width:120px"><col style="width:180px"><col></colgroup><thead><tr><th class="first">처리 시각</th><th>처리</th><th>처리자</th><th>가맹점</th><th class="r">금액</th><th>그룹</th><th>사유·메모</th></tr></thead><tbody>' +
      list.map(function (e) { var p = M.person(e.h.by) || {}; var st = { approve: 'approved', revise: 'revise', reject: 'rejected', resubmit: 'pending', delete: 'deleted', edit: 'pending' }[e.h.action] || 'pending'; return '<tr class="row" tabindex="0" data-href="#/review/' + e.r.id + '"><td class="first num">' + M.dtFull(e.h.at) + '</td><td><span class="chip ' + st + '">' + M.ACTION[e.h.action] + '</span></td><td>' + esc(p.name || '-') + (p.role ? '<span class="sub">' + (p.role === 'super' ? '총괄' : '그룹') + '</span>' : '<span class="sub">사용자</span>') + '</td><td>' + esc(e.r.merchant) + '</td><td class="r num">' + won(e.r.total) + '</td><td>' + esc(M.group(e.r.groupId).name) + '</td><td class="muted" title="' + esc(e.h.note || '') + '">' + esc(e.h.note || '-') + '</td></tr>'; }).join('') +
      '</tbody></table></div><div class="pager"><div class="pg"><a class="b ghost icon" href="#/review?view=history&page=' + Math.max(1, page - 1) + '" aria-label="이전 쪽"><span class="f">' + ico('back', 's16') + '</span></a><span class="cur num">' + page + '</span><span class="num">/ ' + pages + '쪽</span><a class="b ghost icon" href="#/review?view=history&page=' + Math.min(pages, page + 1) + '" aria-label="다음 쪽"><span class="f">' + ico('next', 's16') + '</span></a></div><span class="num">총 ' + ev.length + '건</span></div>';
    return frame('review', body);
  }

  /* ---------- M3 검수 상세 창 ---------- */
  function detailPanel(r, rows) {
    if (!r || !inScope(r)) return '';
    var ix = rows.findIndex(function (x) { return x.id === r.id; });
    var prev = ix > 0 ? rows[ix - 1] : null, next = ix >= 0 && ix < rows.length - 1 ? rows[ix + 1] : null;
    var u = M.person(r.userId), g = M.group(r.groupId);
    var pending = r.status === 'pending';
    var corrected = r.corrected || [];
    function tag(f) { return (r.adminEdited || []).indexOf(f) >= 0 ? '<span class="tag fix">관리자 수정</span>' : corrected.indexOf(f) >= 0 ? '<span class="tag fix">사용자 보정</span>' : (r.ocr && r.ocr[f] === false ? '<span class="tag fix">미인식</span>' : '<span class="tag auto">자동 인식</span>'); }
    var warns = (r.warnings || []).map(function (w) { return '<span class="chip warn">' + ico('alert', 's16') + esc(w.label) + '</span>'; }).join(' ');
    var last = r.history[r.history.length - 1], lp = M.person(last.by) || {};
    function sec(key, title, content, right) { var open = openSecs[key]; return '<div class="pd-band"></div><section class="pd-sec"><button class="sh" data-action="sec" data-key="' + key + '" aria-expanded="' + open + '"><span style="display:flex;align-items:center;gap:16px">' + title + (right || '') + '</span>' + ico(open ? 'up' : 'down') + '</button>' + (open ? '<div class="shc">' + content + '</div>' : '') + '</section>'; }
    var ocr = editMode ?
      '<div class="pd-kv"><span>가맹점</span><input data-edit="merchant" value="' + esc(r.merchant) + '" aria-label="가맹점"></div><div class="pd-kv"><span>사용일시</span><input type="datetime-local" data-edit="usedAt" value="' + r.usedAt + '" aria-label="사용일시"></div><div class="pd-kv"><span>합계</span><input data-edit="total" inputmode="numeric" value="' + r.total + '" aria-label="합계"></div><div style="display:flex;gap:8px;margin-top:8px">' + btn('저장', { cls: 'primary sm', attrs: ' data-action="edit-save"' }) + btn('취소', { cls: 'sm', attrs: ' data-action="edit-cancel"' }) + '</div>' :
      '<div class="pd-kv"><span>가맹점</span><span>' + esc(r.merchant) + tag('merchant') + '</span></div>' +
      '<div class="pd-kv"><span>사용일시</span><span class="num">' + M.dtFull(r.usedAt) + tag('usedAt') + '</span></div>' +
      '<div class="pd-kv"><span>합계</span><span class="num">' + won(r.total) + tag('total') + '</span></div>' +
      (r.type === '강사료' ? '' : '<div class="pd-kv"><span>공급가액 · 부가세</span><span class="num">' + won(r.supply) + ' · ' + won(r.vat) + (r.taxFree ? ' (면세)' : '') + '</span></div>') +
      '<div class="pd-kv"><span>결제 수단</span><span>' + esc(r.method) + '</span></div><div class="pd-kv"><span>사업자번호</span><span class="num">' + esc(r.bizNo) + '</span></div>';
    var sub = '<div class="pd-kv"><span>지출 유형</span><span>' + r.type + (warns ? ' ' + warns : '') + '</span></div>' +
      ((r.type === '식비' || r.type === '회의비') ? '<div class="pd-kv"><span>인원</span><span class="num">' + r.headcount + '명 · 1인 ' + won(Math.round(r.total / Math.max(1, r.headcount))) + '</span></div>' : '') +
      (r.type === '강사료' ? '<div class="pd-kv"><span>지급액</span><span class="num">' + won(r.total) + '</span></div><div class="pd-kv"><span>원천세</span><span class="num">' + won(r.withholding) + ' (' + (r.income === 'other' ? '기타소득' : '사업소득') + ' ' + r.rate + '%)</span></div><div class="pd-kv"><span>실지급액</span><span class="num" style="font-weight:700">' + won(r.net) + '</span></div>' : '') +
      '<div class="pd-kv"><span>사용 목적</span><span>' + esc(r.purpose || '-') + '</span></div><div class="pd-kv"><span>사용자</span><span>' + esc(u.name) + ' · ' + esc(g.name) + '</span></div><div class="pd-kv"><span>제출</span><span class="num">' + M.dtFull(r.submittedAt) + '</span></div><div class="pd-kv"><span>메모</span><span>' + esc(r.memo || '-') + '</span></div>';
    var hist = '<ol class="hist">' + r.history.slice().reverse().map(function (h) { var p = M.person(h.by) || {}; return '<li><span><span class="chip ' + ({ approve: 'approved', revise: 'revise', reject: 'rejected', delete: 'deleted' }[h.action] || 'pending') + '">' + M.ACTION[h.action] + '</span></span><span><b style="font-weight:600">' + esc(p.name || '-') + '</b> <span class="t num">' + M.dtFull(h.at) + (p.role ? ' · ' + (p.role === 'super' ? '총괄 관리자' : '그룹 관리자') : ' · 사용자') + '</span>' + (h.note ? '<p>' + esc(h.note) + '</p>' : '') + '</span></li>'; }).join('') + '</ol>' +
      '<div class="memo"><label class="sr" for="memo-in">메모</label><textarea id="memo-in" maxlength="500" placeholder="처리 메모를 남기면 이력에 함께 기록돼요" data-action="memo-input"></textarea><div class="cnt"><span id="memo-cnt">0/500</span>' + btn('메모 남기기', { cls: 'sm', attrs: ' data-action="memo-save"' }) + '</div></div>';
    return '<aside class="panel" data-role="detail-panel" aria-label="검수 상세"><div class="panel-top"><div class="grp">' + btn('', { cls: 'ghost icon', icon: 'up', attrs: ' data-action="nav" data-id="' + (prev ? prev.id : '') + '" aria-label="이전 건"' + (prev ? '' : ' disabled') }) + btn('', { cls: 'ghost icon', icon: 'down', attrs: ' data-action="nav" data-id="' + (next ? next.id : '') + '" aria-label="다음 건"' + (next ? '' : ' disabled') }) + '<span class="kbd-hint num" style="margin-left:4px">' + (ix + 1) + ' / ' + rows.length + '</span></div>' +
      '<div class="grp">' + btn('수정', { cls: 'ghost', icon: 'pencil', attrs: ' data-action="edit"' }) + '<span class="vsep"></span>' + btn('', { cls: 'ghost icon', icon: 'x', attrs: ' data-action="close-panel" aria-label="닫기"' }) + '</div></div>' +
      '<div class="panel-body"><div class="pd-head"><div class="when num">' + M.dtFull(r.usedAt) + ' · ' + r.id + '</div><div class="hero"><b>' + esc(r.merchant) + '</b><span class="bar-sep"></span><b class="num">' + won(r.total) + '</b>' + chip(r.status) + '</div></div>' +
      '<div class="orig" data-role="original"><div class="orig-view" id="orig-view">' + M.receiptFigure(r, { style: 'transform:scale(' + zoom.z + ') rotate(' + zoom.rot + 'deg)' }) + '</div><div class="orig-bar"><span>영수증 원본 · ' + Math.round(zoom.z * 100) + '%</span><div class="grp">' +
      btn('', { cls: 'ghost icon', icon: 'zoomOut', attrs: ' data-action="zoom-out" aria-label="축소"' + (zoom.z <= 1 ? ' disabled' : '') }) + btn('', { cls: 'ghost icon', icon: 'zoomIn', attrs: ' data-action="zoom-in" aria-label="확대"' + (zoom.z >= 3 ? ' disabled' : '') }) + btn('', { cls: 'ghost icon', icon: 'rotate', attrs: ' data-action="rotate" aria-label="회전"' }) + btn('원본 보기', { cls: 'ghost', icon: 'expand', attrs: ' data-action="full"' }) + '</div></div></div>' +
      sec('ocr', '인식 정보', ocr) + sec('sub', '제출 정보', sub) + sec('hist', '처리 이력', hist, '<span class="badge">' + r.history.length + '</span>') + '<div style="height:16px"></div></div>' +
      '<div class="panel-foot">' + btn('반려', { cls: 'lg danger', attrs: ' data-action="reject" data-id="' + r.id + '"', disabled: !pending }) + btn('보완 요청', { cls: 'lg', attrs: ' data-action="revise" data-id="' + r.id + '"', disabled: !pending }) + btn('승인', { cls: 'lg primary', attrs: ' data-action="approve" data-id="' + r.id + '"', disabled: !pending }) +
      (!pending ? '<p class="note num">' + (r.status === 'revise' ? '사용자가 다시 제출하면 처리할 수 있어요 · ' : '처리 완료 · ') + M.ACTION[last.action] + ' ' + M.dtFull(last.at) + ' ' + esc(lp.name || '') + '</p>' : '') + '</div></aside>';
  }
  function process(id, action, note) {
    var r = M.receipt(id); if (!r || r.status !== 'pending') return;
    var t = M.now(), v = viewer();
    r.history.push({ at: t, by: v.id, action: action, note: note || undefined });
    if (action === 'approve') r.status = 'approved';
    if (action === 'revise') { r.status = 'revise'; r.reviseNote = note; }
    if (action === 'reject') r.status = 'rejected';
    S.logs.unshift({ at: t, by: v.id, action: M.ACTION[action], target: r.id + ' ' + r.merchant, ip: M.ipOf(v.id) });
    save();
  }
  function afterProcess(id, label) {
    var rows = filteredRows();
    var ix = rows.findIndex(function (x) { return x.id === id; });
    var nextP = null;
    for (var i = (ix < 0 ? 0 : ix + 1); i < rows.length; i++) if (rows[i].status === 'pending') { nextP = rows[i]; break; }
    if (!nextP) for (var j = 0; j < rows.length; j++) if (rows[j].status === 'pending') { nextP = rows[j]; break; }
    zoom = { z: 1, rot: 0 }; editMode = false;
    if (nextP) { toast(label + ' · 다음 검수 대기 건을 열었어요'); location.hash = '#/review/' + nextP.id; }
    else { toast(label + ' · 검수 대기 건을 모두 처리했어요'); render(); }
  }
  function reasonModal(id, action) {
    var r = M.receipt(id);
    var title = action === 'revise' ? '보완 요청' : '반려';
    var quick = action === 'revise' ? ['합계 부분이 잘려 있어요. 전체가 보이게 다시 찍어 주세요.', '사용 목적을 구체적으로 적어 주세요(참석자 포함).', '참석 인원을 적어 주세요.', '카드 매출전표를 첨부해 주세요.'] : ['같은 영수증이 이미 제출되어 있어요(중복).', '그룹 사업과 관련 없는 지출이에요.', '지원 대상이 아닌 품목이에요.'];
    modal('<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><div class="modal-h"><h2 id="mt">' + title + ' — ' + esc(r.merchant) + ' ' + won(r.total) + '</h2>' + btn('', { cls: 'ghost icon', icon: 'x', attrs: ' data-action="modal-close" aria-label="닫기"' }) + '</div>' +
      '<div class="modal-b"><label class="l" for="reason">사유 (필수)</label><textarea class="in" id="reason" maxlength="300" placeholder="사용자에게 보여요. 무엇을 고치면 되는지 적어 주세요"></textarea><div class="err" id="reason-err" hidden>사유를 적어 주세요</div><div class="quick">' + quick.map(function (q) { return '<button data-action="quick" data-text="' + esc(q) + '"><span>' + esc(q) + '</span></button>'; }).join('') + '</div></div>' +
      '<div class="modal-f">' + btn('취소', { attrs: ' data-action="modal-close"' }) + btn(title + ' 보내기', { cls: 'primary', attrs: ' data-action="reason-ok" data-id="' + id + '" data-kind="' + action + '"' }) + '</div></div>');
  }
  var confirmCb = null;
  function ask(title, body, okLabel, cb, danger) { // 제품 확인 창(브라우저 기본 confirm 대신)
    confirmCb = cb;
    modal('<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="mt" aria-describedby="md" style="width:420px"><div class="modal-h"><h2 id="mt">' + esc(title) + '</h2>' + btn('', { cls: 'ghost icon', icon: 'x', attrs: ' data-action="modal-close" aria-label="닫기"' }) + '</div>' +
      '<div class="modal-b"><p id="md" style="margin:0;color:var(--ink-2);line-height:1.6">' + esc(body) + '</p></div>' +
      '<div class="modal-f">' + btn('취소', { attrs: ' data-action="modal-close"' }) + btn(okLabel, { cls: danger ? 'danger' : 'primary', attrs: ' data-action="confirm-ok"' }) + '</div></div>');
    var ok = document.querySelector('[data-action=confirm-ok]'); if (ok) ok.focus();
  }
  function modal(html) { closeModal(); var d = document.createElement('div'); d.className = 'modal-bg'; d.innerHTML = html; document.body.appendChild(d); var f = d.querySelector('textarea,input,select,.b.primary'); if (f) f.focus(); }
  function closeModal() { document.querySelectorAll('.modal-bg,.zoom-full').forEach(function (x) { x.remove(); }); }

  /* ---------- M4 내보내기 ---------- */
  function initES() {
    if (ES) return ES;
    ES = { groups: scopeG().slice(), from: '2026-12-01', to: '2026-12-24', status: 'approved', format: 'csv', gq: '', busy: false };
    return ES;
  }
  function exportRows() {
    var e = initES();
    return S.receipts.filter(function (r) { return e.groups.indexOf(r.groupId) >= 0 && r.usedAt.slice(0, 10) >= e.from && r.usedAt.slice(0, 10) <= e.to && (e.status === 'all' ? (r.status === 'approved' || r.status === 'pending') : r.status === e.status); })
      .sort(function (a, b) { return a.groupId < b.groupId ? -1 : a.groupId > b.groupId ? 1 : (a.usedAt < b.usedAt ? -1 : 1); });
  }
  function condText(ex) {
    var gs = ex.groupIds.length === S.groups.length ? '전체 그룹' : ex.groupIds.length === 1 ? M.group(ex.groupIds[0]).name : M.group(ex.groupIds[0]).name + ' 외 ' + (ex.groupIds.length - 1) + '개';
    return gs + ' · ' + ex.from.slice(2).replace(/-/g, '.') + '~' + ex.to.slice(2).replace(/-/g, '.') + ' · ' + (ex.status === 'approved' ? '승인' : '승인+검수 대기');
  }
  var FMT = { csv: 'CSV (엑셀 호환)', xlsx: 'XLSX', pdf: '증빙 PDF' };
  function historyTable() {
    var list = S.exports.filter(function (x) { return isSuper() || x.groupIds.every(function (g) { return scopeG().indexOf(g) >= 0; }); });
    return '<div class="tbl-wrap"><table class="t m4-hist"><colgroup><col class="c-time"><col><col class="c-fmt"><col class="c-cnt"><col class="c-amt"><col class="c-file"></colgroup><thead><tr><th class="first">만든 시각 · 만든 사람</th><th>조건</th><th>형식</th><th class="r">건수</th><th class="r">금액</th><th class="c">파일</th></tr></thead><tbody>' +
      (list.length ? list.map(function (x) { return '<tr data-role="export-row"><td class="first num">' + M.dtFull(x.at) + '<span class="sub">' + esc(M.person(x.by).name) + '</span></td><td title="' + esc(condText(x)) + '">' + esc(condText(x)) + '</td><td>' + FMT[x.format] + '</td><td class="r num">' + x.count + '건</td><td class="r num">' + won(x.total) + '</td><td class="c">' + btn('다시 받기', { cls: 'sm', icon: 'download', attrs: ' data-action="redownload" data-id="' + x.id + '"' }) + '</td></tr>'; }).join('') : '<tr class="empty-row"><td colspan="6"><b>아직 내보낸 파일이 없어요</b></td></tr>') +
      '</tbody></table></div>';
  }
  function groupPicker(e, compact) {
    var all = scopeG();
    var gs = S.groups.filter(function (g) { return all.indexOf(g.id) >= 0 && (!e.gq || g.name.indexOf(e.gq) >= 0); });
    return '<div class="gp' + (compact ? ' compact' : '') + '"><div class="gp-h"><label class="cbl"><span class="cb"><input type="checkbox" data-action="eg-all"' + (e.groups.length === all.length ? ' checked' : '') + ' aria-label="그룹 전체 선택"><i></i></span>전체 선택 <span class="muted num">(' + e.groups.length + '/' + all.length + ')</span></label>' + (all.length > 1 ? '<span class="fld search" style="margin-left:auto">' + ico('search') + '<input type="search" data-es="gq" value="' + esc(e.gq) + '" placeholder="그룹 이름 검색" aria-label="그룹 검색" style="width:150px"></span>' : '') + '</div>' +
      '<div class="gp-list">' + gs.map(function (g) { return '<label class="cbl"><span class="cb"><input type="checkbox" data-action="eg" data-id="' + g.id + '"' + (e.groups.indexOf(g.id) >= 0 ? ' checked' : '') + ' aria-label="' + esc(g.name) + '"><i></i></span>' + esc(g.name) + '</label>'; }).join('') + '</div></div>';
  }
  function periodCtl(e) {
    var quick = [['2026-12-01', '2026-12-24', '이번 달'], ['2026-11-01', '2026-11-30', '지난달'], ['2026-10-01', '2026-12-24', '이번 분기']];
    return '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span class="fld"><input type="text" class="date-in" data-date="1" inputmode="numeric" maxlength="10" placeholder="YYYY.MM.DD" data-es="from" value="' + dotDate(e.from) + '" data-min="2026-10-01" data-max="2026-12-24" aria-label="시작일"></span><span>~</span><span class="fld"><input type="text" class="date-in" data-date="1" inputmode="numeric" maxlength="10" placeholder="YYYY.MM.DD" data-es="to" value="' + dotDate(e.to) + '" data-min="2026-10-01" data-max="2026-12-24" aria-label="종료일"></span>' +
      quick.map(function (q) { var on = e.from === q[0] && e.to === q[1]; return '<button class="togglebtn seg" data-action="eq" data-f="' + q[0] + '" data-t="' + q[1] + '" aria-pressed="' + on + '"><span>' + q[2] + '</span></button>'; }).join('') + '</div>';
  }
  function formatCtl(e) {
    return '<div class="fmt" role="radiogroup" aria-label="형식">' + Object.keys(FMT).map(function (k) { return '<label class="fmt-o"><input type="radio" name="fmt" data-action="fmt" value="' + k + '"' + (e.format === k ? ' checked' : '') + '><span>' + ico(k === 'pdf' ? 'file' : 'export', 's16') + FMT[k] + '</span></label>'; }).join('') + '</div>';
  }
  function exportBtn(rows, e) {
    var dis = !rows.length || e.busy;
    return '<button class="b primary lg" data-action="export"' + (dis ? ' disabled' : '') + '><span class="f">' + ico('download') + (e.busy ? '만드는 중…' : FMT[e.format] + ' 내보내기') + '</span></button>' +
      (!rows.length ? '<p class="exp-why">조건에 맞는 영수증이 없어요. 그룹이나 기간을 넓혀 보세요.</p>' : '');
  }
  function viewExport() {
    var e = initES(), rows = exportRows();
    var sum = rows.reduce(function (s, r) { return s + r.total; }, 0), wh = rows.reduce(function (s, r) { return s + (r.withholding || 0); }, 0);
    var statusSel = sel('상태', [['approved', '승인된 건만'], ['all', '승인 + 검수 대기']], e.status, 'data-es="status"');
    var all = scopeG(), gNames = e.groups.map(function (id) { return M.group(id).name; });
    var gLabel = e.groups.length === all.length ? '전체 그룹 ' + all.length + '개' : !e.groups.length ? '그룹을 고르지 않았어요' : gNames[0] + (gNames.length > 1 ? ' 외 ' + (gNames.length - 1) + '개' : '');
    var prev = rows.slice(0, 3);
    var body = '<div class="ph">' + titleTabs([['내보내기', '#/export', true]]) + '</div>' +
      '<div class="wrap"><div class="m4-filters"><button class="fld sel" data-action="eg-pop" aria-haspopup="dialog" style="padding:0 32px 0 12px;font-size:14px"><span>' + esc(gLabel) + '</span></button>' + periodCtl(e) + statusSel + '</div>' +
      '<div class="cards2"><div><div class="lbl">내보낼 영수증</div><div class="val num">' + rows.length + '건 <small style="color:var(--ink-3)">' + won(sum) + '</small></div><div class="sub2 num">원천세 ' + won(wh) + ' · 실지급 ' + won(sum - wh) + '</div>' +
      '<div class="sub2 m4-groups" title="' + esc(gNames.join(', ')) + '">' + (e.groups.length === all.length ? '그룹 ' + all.length + '개 전체' : '그룹 ' + e.groups.length + '개: ' + esc(gNames.slice(0, 3).join(', ')) + (gNames.length > 3 ? ' 외 ' + (gNames.length - 3) + '개' : '')) + ' · ' + e.from.slice(5).replace('-', '.') + '~' + e.to.slice(5).replace('-', '.') + '</div></div>' +
      '<div><div class="lbl">파일 형식</div><div style="margin-top:8px">' + formatCtl(e) + '</div><div style="margin-top:12px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">' + exportBtn(rows, e) + '<span class="kbd-hint">' + (e.format === 'pdf' ? rows.length + '쪽 · 쪽마다 원본 사진과 요약' : (rows.length + 1) + '줄 · 기관 양식 ' + F.COLS.length + '열') + '</span></div></div></div>' +
      '<details class="m4-prev"' + (ES.prevOpen ? ' open' : '') + '><summary data-action="prev-toggle">기관 양식 열과 첫 ' + prev.length + '줄 미리보기</summary><div class="tbl-wrap"><table class="t prev"><thead><tr>' + F.COLS.map(function (c, i) { return '<th class="' + (i === 0 ? 'first' : '') + (i >= 6 && i <= 10 ? ' r' : '') + '">' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (prev.length ? prev.map(function (r, i) { return '<tr>' + F.rowOf(r, i).map(function (v, k) { return '<td class="' + (k === 0 ? 'first' : '') + (k >= 6 && k <= 10 ? ' r num' : '') + '">' + esc(typeof v === 'number' && k >= 6 ? num(v) : v) + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr class="empty-row"><td colspan="14"><b>조건에 맞는 영수증이 없어요</b></td></tr>') + '</tbody></table></div></details>' +
      '<div class="card-h" style="padding:28px 0 12px"><h2 style="font-size:17px">내보내기 이력</h2><span class="kbd-hint">만든 파일은 같은 조건으로 다시 받을 수 있어요 · 1년 보관</span></div><div class="card" style="margin-top:0">' + historyTable() + '</div></div>';
    return frame('export', body);
  }
  async function doExport(ids, fmt, recordIt) {
    var rows = ids.map(M.receipt).filter(Boolean);
    var e = initES();
    var title = recordIt ? condText({ groupIds: e.groups, from: e.from, to: e.to, status: e.status }) : '다시 받기';
    var name = '모아영수_증빙_' + e.from.replace(/-/g, '') + '-' + e.to.replace(/-/g, '') + '_' + rows.length + '건';
    var blob;
    if (fmt === 'csv') blob = F.csv(rows);
    else if (fmt === 'xlsx') blob = F.xlsx(rows, '증빙');
    else blob = await F.pdf(rows, title, function (k, n) { var b = document.querySelector('[data-action=export] .f'); if (b) b.lastChild.textContent = 'PDF 만드는 중 ' + k + '/' + n; });
    F.download(blob, name + '.' + fmt);
    return blob;
  }

  /* ---------- M5 그룹·계정 ---------- */
  function viewGroups(q) {
    var tab = q.get('tab') || 'groups';
    var body = '<div class="ph">' + titleTabs(tab === 'groups' ? [['그룹', '#/groups', true], ['계정', '#/groups?tab=accounts']] : [['그룹', '#/groups'], ['계정', '#/groups?tab=accounts', true]]) + '<div class="ph-act">' + (tab === 'groups' ? btn('그룹 추가', { cls: 'primary', icon: 'plus', attrs: ' data-action="add-group"' }) : btn('관리자 초대', { cls: 'primary', icon: 'plus', attrs: ' data-action="add-admin"' })) + '</div></div>' +
      '<div class="sumline" style="margin-top:12px;background:var(--band);margin-left:44px;margin-right:44px;border-radius:4px;padding:0 16px">' + ico('lock', 's16') + '<span>증빙 원본은 국내 리전 저장소에 5년 보관하고 매일 백업해요. 보관 기한이 지난 원본은 자동으로 지워지고 처리 이력은 남아요.</span></div>';
    if (tab === 'groups') {
      body += '<div class="tbl-wrap" style="margin-top:16px"><table class="t"><colgroup><col><col style="width:130px"><col style="width:80px"><col style="width:150px"><col style="width:300px"><col style="width:120px"><col style="width:80px"></colgroup><thead><tr><th class="first">그룹</th><th>그룹 관리자</th><th class="r">인원</th><th class="r">분기 예산</th><th>초대코드</th><th>만든 날</th><th></th></tr></thead><tbody>' +
        S.groups.map(function (g) { var mem = S.users.filter(function (u) { return u.groupId === g.id; }).length; var mg = M.person(g.managerId); return '<tr data-role="group-row"><td class="first" style="font-weight:600">' + esc(g.name) + '</td><td>' + esc(mg ? mg.name : '-') + '</td><td class="r num">' + mem + '명</td><td class="r num">' + (g.budget ? num(g.budget) + '원' : '<span class="muted">예산 없음</span>') + '</td><td><code class="num" style="font-family:inherit;font-weight:600;letter-spacing:.5px">' + g.code + '</code> ' + btn('복사', { cls: 'sm ghost', icon: 'copy', attrs: ' data-action="copy-code" data-id="' + g.id + '"' }) + btn('재발급', { cls: 'sm ghost', icon: 'rotate', attrs: ' data-action="reissue" data-id="' + g.id + '"' }) + '</td><td class="num">' + g.createdAt.replace(/-/g, '.') + '</td><td class="c">' + btn('', { cls: 'ghost icon', icon: 'pencil', attrs: ' data-action="edit-group" data-id="' + g.id + '" aria-label="' + esc(g.name) + ' 수정"' }) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    } else {
      var page = +(q.get('page') || 1), size = 20;
      var accts = S.admins.map(function (a) { return { p: a, role: a.role }; }).concat(S.users.map(function (u) { return { p: u, role: 'user' }; }));
      var pages = Math.ceil(accts.length / size); page = Math.min(Math.max(1, page), pages);
      body += '<div class="tbl-wrap" style="margin-top:16px"><table class="t"><colgroup><col style="width:180px"><col style="width:200px"><col style="width:200px"><col><col style="width:130px"></colgroup><thead><tr><th class="first">이름</th><th>로그인</th><th>권한</th><th>소속 그룹</th><th>참여일</th></tr></thead><tbody>' +
        accts.slice((page - 1) * size, page * size).map(function (a) {
          var p = a.p;
          var roleCell = a.role === 'user' ? '<span class="chip soft">사용자</span>' : sel('권한', [['super', '총괄 관리자'], ['manager', '그룹 관리자']], a.role, 'data-action="role" data-id="' + p.id + '"' + (p.id === 'a-root' ? ' disabled' : ''));
          return '<tr><td class="first" style="font-weight:600">' + esc(p.name) + '</td><td class="num">' + (p.login ? esc(p.login) : esc(p.phone)) + '</td><td>' + roleCell + '</td><td>' + (p.groupId ? esc(M.group(p.groupId).name) : '<span class="muted">전체</span>') + '</td><td class="num">' + (p.joinedAt || '').replace(/-/g, '.') + '</td></tr>';
        }).join('') + '</tbody></table></div><div class="pager"><div class="pg"><a class="b ghost icon" href="#/groups?tab=accounts&page=' + Math.max(1, page - 1) + '" aria-label="이전 쪽"><span class="f">' + ico('back', 's16') + '</span></a><span class="cur num">' + page + '</span><span class="num">/ ' + pages + '쪽</span><a class="b ghost icon" href="#/groups?tab=accounts&page=' + Math.min(pages, page + 1) + '" aria-label="다음 쪽"><span class="f">' + ico('next', 's16') + '</span></a></div><span class="num">관리자 ' + S.admins.length + '명 · 사용자 ' + S.users.length + '명</span></div>';
    }
    return frame('groups', body);
  }
  function groupModal(g) {
    var mgrs = S.admins.filter(function (a) { return a.role === 'manager'; });
    modal('<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><div class="modal-h"><h2 id="mt">' + (g ? '그룹 수정' : '그룹 추가') + '</h2>' + btn('', { cls: 'ghost icon', icon: 'x', attrs: ' data-action="modal-close" aria-label="닫기"' }) + '</div><div class="modal-b">' +
      '<label class="l" for="g-name">그룹 이름</label><input class="in" id="g-name" value="' + esc(g ? g.name : '') + '" placeholder="예: 청소년 진로 프로그램 2기"><div class="err" id="g-err" hidden>그룹 이름을 적어 주세요</div>' +
      '<label class="l" for="g-mgr">그룹 관리자</label><select class="in" id="g-mgr">' + (g ? '' : '<option value="new">새 관리자 계정 만들기</option>') + mgrs.map(function (a) { return '<option value="' + a.id + '"' + (g && g.managerId === a.id ? ' selected' : '') + '>' + esc(a.name) + ' (' + esc(M.group(a.groupId).name) + ')</option>'; }).join('') + '</select>' +
      (g ? '' : '<label class="l" for="g-mname">새 관리자 이름</label><input class="in" id="g-mname" placeholder="예: 오지현">') +
      '<label class="l" for="g-bud">분기 예산 (원)</label><input class="in num" id="g-bud" inputmode="numeric" value="' + (g ? g.budget : 3000000) + '"></div>' +
      '<div class="modal-f">' + btn('취소', { attrs: ' data-action="modal-close"' }) + btn('저장', { cls: 'primary', attrs: ' data-action="group-save" data-id="' + (g ? g.id : '') + '"' }) + '</div></div>');
  }

  /* ---------- M6 검증 규칙 / M7 세율 ---------- */
  var draft = null;
  function rulesDraft() { if (!draft || draft.kind !== 'rules') draft = { kind: 'rules', rules: JSON.parse(JSON.stringify(S.rules)) }; return draft.rules; }
  function taxDraft() { if (!draft || draft.kind !== 'tax') draft = { kind: 'tax', tax: JSON.parse(JSON.stringify(S.tax)) }; return draft.tax; }
  function ruleChips(r) {
    if (r.kind === 'time') return '<span class="cond-chip">' + ico('clock') + r.from + '~' + r.to + ' 사용</span>';
    if (r.kind === 'keyword') return r.words.map(function (w) { return '<span class="cond-chip">' + esc(w) + '</span>'; }).join('');
    return '<span class="cond-chip w">' + ico('alert') + (r.per === 'person' ? '1인 ' : '1건 ') + num(r.amount) + '원</span>';
  }
  function viewRules() {
    var rules = rulesDraft();
    var limitHits = S.receipts.filter(function (r) { return r.usedAt.slice(0, 7) === '2026-12' && r.warnings && r.warnings.some(function (w) { return w.rule === 'r-meal' || w.rule === 'r-meeting'; }); }).length;
    var body = '<div class="ph">' + titleTabs([['검증 규칙', '#/rules', true], ['세율', '#/tax']]) + '<div class="ph-act">' + btn('저장', { cls: 'primary', attrs: ' data-action="save"' + (dirty ? '' : ' aria-disabled="true"') }) + '</div></div>' +
      '<div class="stabs-a"><nav role="tablist" aria-label="규칙 종류"><button role="tab" aria-selected="true">전체 규칙<span class="badge">' + rules.length + '</span></button></nav></div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;padding:20px 44px 12px"><div style="display:flex;gap:8px;align-items:center"><span class="fld search">' + ico('search') + '<input type="search" data-action="rule-q" placeholder="규칙 이름으로 검색" aria-label="규칙 검색"></span><button class="filterchip" data-action="only-on" aria-pressed="false"><span>상태 사용중 ' + ico('x') + '</span></button></div>' +
      btn('규칙 추가', { cls: 'primary', icon: 'plus', attrs: ' data-action="add-rule"' }) + '</div>' +
      '<div class="tbl-wrap" style="padding:0 44px"><table class="t"><colgroup><col style="width:56px"><col style="width:240px"><col><col style="width:170px"><col style="width:90px"><col style="width:72px"></colgroup><thead><tr><th></th><th>규칙 이름</th><th>조건</th><th>적용 지출 유형</th><th>켜기</th><th></th></tr></thead><tbody>' +
      (limitHits ? '<tr class="notice-row"><td colspan="6"><span style="display:flex;align-items:center;gap:8px">' + ico('alert', 's16') + '이번 달 한도 규칙에 걸린 영수증이 ' + limitHits + '건 있어요.<a class="b" href="#/review?status=all" data-action="see-warn"><span class="f" style="height:30px">검수함에서 보기 ' + ico('next', 's16') + '</span></a></span></td></tr>' : '') +
      rules.map(function (r, i) { return '<tr data-role="rule-row" data-name="' + esc(r.name) + '"><td class="c drag">' + ico('grip', 's16') + '</td><td><b style="font-weight:600">' + esc(r.name) + '</b> <span class="sub">' + { time: '시간', keyword: '키워드', limit: '한도' }[r.kind] + '</span></td><td>' + ruleChips(r) + '</td><td>' + r.types.join(', ') + '</td><td><span class="sw"><input type="checkbox" data-action="rule-on" data-i="' + i + '"' + (r.on ? ' checked' : '') + ' aria-label="' + esc(r.name) + ' 켜기"><i></i></span></td><td class="c">' + btn('', { cls: 'ghost icon', icon: 'pencil', attrs: ' data-action="edit-rule" data-i="' + i + '" aria-label="' + esc(r.name) + ' 수정"' }) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' + (dirty ? '<p class="kbd-hint" style="padding:12px 44px">저장하지 않은 변경이 있어요. 저장하면 이후 제출되는 영수증부터 적용돼요.</p>' : '<p class="kbd-hint" style="padding:12px 44px">규칙은 이후 제출되는 영수증부터 적용돼요. 이미 제출된 건의 경고는 바뀌지 않아요.</p>');
    return frame('rules', body);
  }
  function ruleModal(i) {
    var rules = rulesDraft(), r = i != null ? rules[i] : { id: 'r-' + Date.now().toString(36), name: '', kind: 'limit', per: 'case', amount: 30000, types: ['식비'], on: true, from: '22:00', to: '06:00', words: [] };
    var types = ['전체'].concat(M.TYPES);
    modal('<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><div class="modal-h"><h2 id="mt">' + (i != null ? '규칙 수정' : '규칙 추가') + '</h2>' + btn('', { cls: 'ghost icon', icon: 'x', attrs: ' data-action="modal-close" aria-label="닫기"' }) + '</div><div class="modal-b">' +
      '<label class="l" for="r-name">규칙 이름</label><input class="in" id="r-name" value="' + esc(r.name) + '" placeholder="예: 교통비 1건 한도">' +
      '<label class="l" for="r-kind">종류</label><select class="in" id="r-kind" data-action="r-kind"><option value="time"' + (r.kind === 'time' ? ' selected' : '') + '>시간</option><option value="keyword"' + (r.kind === 'keyword' ? ' selected' : '') + '>키워드</option><option value="limit"' + (r.kind === 'limit' ? ' selected' : '') + '>한도</option></select>' +
      '<div id="r-fields" data-kind="' + r.kind + '">' +
      '<div class="rk time"><label class="l">사용 시간대 (이 시간에 쓰면 경고)</label><div style="display:flex;gap:8px;align-items:center"><input class="in" type="time" id="r-from" value="' + (r.from || '22:00') + '" aria-label="시작"><span>~</span><input class="in" type="time" id="r-to" value="' + (r.to || '06:00') + '" aria-label="끝"></div></div>' +
      '<div class="rk keyword"><label class="l" for="r-words">키워드 (쉼표로 구분)</label><input class="in" id="r-words" value="' + esc((r.words || []).join(', ')) + '"></div>' +
      '<div class="rk limit"><label class="l" for="r-per">기준</label><select class="in" id="r-per"><option value="case"' + (r.per !== 'person' ? ' selected' : '') + '>1건 금액</option><option value="person"' + (r.per === 'person' ? ' selected' : '') + '>1인 금액(합계 ÷ 인원)</option></select><label class="l" for="r-amount">한도 (원)</label><input class="in num" id="r-amount" inputmode="numeric" value="' + (r.amount || 0) + '"></div></div>' +
      '<label class="l" for="r-types">적용 지출 유형</label><select class="in" id="r-types">' + types.map(function (t) { return '<option' + (r.types[0] === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>' +
      '<div class="modal-f">' + (i != null ? btn('삭제', { cls: 'danger', attrs: ' data-action="rule-del" data-i="' + i + '"' }) + '<span style="flex:1"></span>' : '') + btn('취소', { attrs: ' data-action="modal-close"' }) + btn('적용', { cls: 'primary', attrs: ' data-action="rule-apply" data-i="' + (i != null ? i : '') + '"' }) + '</div></div>');
  }
  function viewTax() {
    var tax = taxDraft();
    var ex = 300000;
    var body = '<div class="ph">' + titleTabs([['검증 규칙', '#/rules'], ['세율', '#/tax', true]]) + '<div class="ph-act">' + btn('저장', { cls: 'primary', attrs: ' data-action="save"' + (dirty ? '' : ' aria-disabled="true"') }) + '</div></div>' +
      '<div class="stabs-a"><nav role="tablist" aria-label="세목"><button role="tab" aria-selected="true">원천세<span class="badge">' + tax.length + '</span></button></nav></div>' +
      '<div class="tbl-wrap" style="padding:20px 44px 0"><table class="t"><colgroup><col style="width:220px"><col style="width:140px"><col style="width:170px"><col style="width:190px"><col></colgroup><thead><tr><th>지출 유형</th><th>소득 구분</th><th>세율</th><th>적용 시작일</th><th>계산 예시 (지급액 300,000원)</th></tr></thead><tbody>' +
      tax.map(function (t, i) { var w = M.withholding(ex, +t.rate || 0); return '<tr><td style="font-weight:600">' + esc(t.type) + '</td><td>' + t.income + '</td><td><span class="fld" style="width:120px"><input class="num" data-field="tax-' + t.id + '" data-i="' + i + '" inputmode="decimal" value="' + t.rate + '" aria-label="' + t.income + ' 세율 퍼센트" style="width:90px;text-align:right"></span> %</td><td><span class="fld"><input type="text" class="date-in" data-date="1" inputmode="numeric" maxlength="10" placeholder="YYYY.MM.DD" data-tax-from="' + i + '" value="' + dotDate(t.from) + '" aria-label="' + t.income + ' 적용 시작일"></span></td><td class="num" id="tax-ex-' + i + '">원천세 ' + num(w) + '원 · 실지급액 ' + num(ex - w) + '원 <span class="sub">' + esc(t.note) + '</span></td></tr>'; }).join('') +
      '</tbody></table></div><p class="kbd-hint" style="padding:12px 44px">원천세 = 지급액 × 세율, 10원 미만 버림. 저장하면 이후 제출되는 강사료부터 적용되고, 사용자 화면의 계산에 바로 반영돼요.</p>' +
      '<div style="padding:0 44px"><div class="cards2" style="max-width:820px"><div><div class="lbl">사업소득 예시</div><div class="val num" id="tax-ex-big">' + num(ex - M.withholding(ex, +tax[0].rate || 0)) + '원</div><div class="sub2 num">지급액 300,000원 − 원천세 ' + num(M.withholding(ex, +tax[0].rate || 0)) + '원</div></div><div><div class="lbl">이번 달 강사료 원천세 합계</div><div class="val num">' + won(S.receipts.filter(function (r) { return r.type === '강사료' && r.status === 'approved' && r.usedAt.slice(0, 7) === '2026-12'; }).reduce(function (s, r) { return s + r.withholding; }, 0)) + '</div><div class="sub2">승인된 12월 강사료 기준</div></div></div></div>';
    return frame('tax', body);
  }

  /* ---------- M8 접근 로그 ---------- */
  function logsFor(q) {
    var who = q.get('who') || '', act = q.get('act') || '', per = q.get('per') || '7';
    var since = per === 'all' ? '' : M.addMin('2026-12-24T23:59', -(+per) * 1440);
    return S.logs.filter(function (l) { return (!who || l.by === who) && (!act || l.action === act) && (!since || l.at >= since); });
  }
  function viewLogs(q) {
    var who = q.get('who') || '', act = q.get('act') || '', per = q.get('per') || '7', page = +(q.get('page') || 1);
    var since = per === 'all' ? '' : M.addMin('2026-12-24T23:59', -(+per) * 1440);
    var list = logsFor(q);
    var size = 20, pages = Math.max(1, Math.ceil(list.length / size)); page = Math.min(page, pages);
    var whos = {}; S.logs.forEach(function (l) { whos[l.by] = 1; });
    var acts = {}; S.logs.forEach(function (l) { acts[l.action] = 1; });
    function qs(o) { var p = { who: who, act: act, per: per, page: '' }; Object.assign(p, o); return '#/logs?' + Object.keys(p).filter(function (k) { return p[k]; }).map(function (k) { return k + '=' + encodeURIComponent(p[k]); }).join('&'); }
    var body = '<div class="ph">' + titleTabs([['접근 로그', '#/logs', true]]) + '<div class="ph-act">' + btn('엑셀 내려받기', { icon: 'download', attrs: ' data-action="log-csv"' }) + '</div></div>' +
      '<div class="filters" style="margin-top:20px;border-top:1px solid #f0f2f4">' + sel('기간', [['7', '최근 7일'], ['30', '최근 30일'], ['all', '전체']], per, 'data-log="per"') + sel('계정', [['', '모든 계정']].concat(Object.keys(whos).map(function (id) { var p = M.person(id); return [id, p ? p.name + (p.role === 'super' ? ' (총괄)' : ' (그룹)') : id]; })), who, 'data-log="who"') + sel('행위', [['', '모든 행위']].concat(Object.keys(acts).map(function (a) { return [a, a]; })), act, 'data-log="act"') + '<span class="kbd-hint" style="margin-left:auto">로그는 수정·삭제할 수 없고 1년 보관해요</span></div>' +
      '<div class="tbl-wrap"><table class="t"><colgroup><col style="width:200px"><col style="width:160px"><col style="width:130px"><col style="width:120px"><col><col style="width:160px"></colgroup><thead><tr><th class="first">시각</th><th>계정</th><th>권한</th><th>행위</th><th>대상</th><th>IP</th></tr></thead><tbody>' +
      (list.length ? list.slice((page - 1) * size, page * size).map(function (l) { var p = M.person(l.by) || {}; return '<tr><td class="first num">' + M.dtFull(l.at) + '</td><td>' + esc(p.name || l.by) + '</td><td>' + (p.role === 'super' ? '총괄 관리자' : '그룹 관리자') + '</td><td>' + esc(l.action) + '</td><td>' + esc(l.target) + '</td><td class="num muted">' + esc(l.ip) + '</td></tr>'; }).join('') : '<tr class="empty-row"><td colspan="6"><b>조건에 맞는 기록이 없어요</b></td></tr>') +
      '</tbody></table></div><div class="pager"><div class="pg"><a class="b ghost icon" href="' + qs({ page: Math.max(1, page - 1) }) + '" aria-label="이전 쪽"><span class="f">' + ico('back', 's16') + '</span></a><span class="cur num">' + page + '</span><span class="num">/ ' + pages + '쪽</span><a class="b ghost icon" href="' + qs({ page: Math.min(pages, page + 1) }) + '" aria-label="다음 쪽"><span class="f">' + ico('next', 's16') + '</span></a></div><span class="num">총 ' + list.length + '건</span></div>';
    return frame('logs', body);
  }

  /* ---------- M0 로그인 ---------- */
  function viewLogin() {
    return '<div class="login-wrap"><div class="login-card"><div class="logo" style="font-size:20px;font-weight:700;margin-bottom:24px;color:#9aa1aa"><b style="color:var(--ink)">모아</b>영수 <span style="font-size:13px;color:var(--muted);font-weight:500">관리자</span></div><h1 data-role="page-title">관리자 로그인</h1><p>기관에서 받은 아이디로 로그인해 주세요</p>' +
      '<label for="lid">아이디</label><input id="lid" value="admin" autocomplete="username"><label for="lpw">비밀번호</label><input id="lpw" type="password" value="demo-1234" autocomplete="current-password">' +
      '<button class="b primary" data-action="login"><span class="f">로그인</span></button><p style="margin:16px 0 0;font-size:12px;color:var(--muted)">시연용 프로토타입 · 샘플 계정이 미리 채워져 있어요</p></div></div>';
  }

  /* ---------- 이벤트 ---------- */
  function go(h) { location.hash = h; }
  function rerenderKeep() { var y = window.scrollY; render(); window.scrollTo(0, y); }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.classList && t.classList.contains('modal-bg')) { closeModal(); return; }
    if (!t.closest('.pop') && !t.closest('[data-action=acc-menu],[data-action=cols],[data-action=list-more],[data-action=eg-pop]')) document.querySelectorAll('.pop,.acc-menu').forEach(function (p) { p.remove(); });
    var a = t.closest('[data-action]');
    var row = t.closest('tr.row');
    if (!a && row) { if (row.dataset.href) go(row.dataset.href); else if (row.dataset.id) { zoom = { z: 1, rot: 0 }; editMode = false; go('#/review/' + row.dataset.id); } return; }
    if (!a) return;
    if (a.hasAttribute('disabled') || a.getAttribute('aria-disabled') === 'true') return;
    var act = a.dataset.action, id = a.dataset.id, r;
    switch (act) {
      case 'acc-menu': {
        var ex = document.querySelector('.acc-menu'); if (ex) { ex.remove(); a.setAttribute('aria-expanded', 'false'); return; }
        var m = document.createElement('div'); m.className = 'acc-menu'; m.setAttribute('role', 'menu');
        var mg = M.person('a-g01');
        m.innerHTML = '<button role="menuitem" data-action="as" data-id="a-root"' + (isSuper() ? ' class="cur"' : '') + '>' + ico(isSuper() ? 'check' : 'swap') + '총괄 관리자로 보기 (' + esc(M.person('a-root').name) + ')</button><button role="menuitem" data-action="as" data-id="a-g01"' + (!isSuper() ? ' class="cur"' : '') + '>' + ico(!isSuper() ? 'check' : 'swap') + '그룹 관리자로 보기 (' + esc(mg.name) + ')</button><hr><a role="menuitem" data-link="user" href="index.html">' + ico('user') + '사용자 화면</a><button role="menuitem" data-action="logout">' + ico('logout') + '로그아웃</button>';
        document.querySelector('.side-acc').appendChild(m); a.setAttribute('aria-expanded', 'true'); m.querySelector('button').focus(); return;
      }
      case 'as': S.adminView = id; save(); ES = null; RS.group = ''; RS.sel = {}; persistRS(); toast(id === 'a-root' ? '총괄 관리자 보기로 바꿨어요' : '그룹 관리자 보기로 바꿨어요 · ' + M.group(M.person(id).groupId).name + '만 보여요'); go('#/dashboard'); render(); return;
      case 'logout': document.querySelectorAll('.acc-menu').forEach(function (x) { x.remove(); }); ask('로그아웃할까요?', '다시 들어오려면 로그인 화면에서 [로그인]을 누르면 돼요.', '로그아웃', function () { S.logs.unshift({ at: M.now(), by: S.session.admin, action: '로그아웃', target: '관리자 웹', ip: M.ipOf(S.session.admin) }); S.session.admin = null; save(); go('#/login'); }); return;
      case 'login': S.session.admin = 'a-root'; S.adminView = 'a-root'; S.logs.unshift({ at: M.now(), by: 'a-root', action: '로그인', target: '관리자 웹', ip: M.ipOf('a-root') }); save(); go('#/dashboard'); return;
      case 'collapse': document.body.classList.toggle('side-min'); toast(document.body.classList.contains('side-min') ? '사이드바를 접었어요' : '사이드바를 펼쳤어요'); return;
      case 'alerts': RS.warn = true; RS.tab = 'pending'; RS.m = 'all'; RS.page = 1; persistRS(); go('#/review'); render(); return;
      case 'help': modal('<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><div class="modal-h"><h2 id="mt">도움말</h2>' + btn('', { cls: 'ghost icon', icon: 'x', attrs: ' data-action="modal-close" aria-label="닫기"' }) + '</div><div class="modal-b" style="line-height:1.7"><b>검수 순서</b><br>검수함에서 행을 누르면 오른쪽에 원본과 인식 정보가 열려요. 승인·보완 요청·반려하면 다음 검수 대기 건이 자동으로 열려요.<br><br><b>키보드</b><br>행에서 Enter 열기 · ↑↓ 이전·다음 건 · Esc 닫기<br><br><b>내보내기</b><br>그룹·기간을 고르고 CSV·XLSX·증빙 PDF로 내려받아요. 만든 파일은 이력에서 다시 받을 수 있어요.</div><div class="modal-f">' + btn('닫기', { cls: 'primary', attrs: ' data-action="modal-close"' }) + '</div></div>'); return;
      case 'modal-close': confirmCb = null; closeModal(); return;
      case 'confirm-ok': { var cb = confirmCb; confirmCb = null; closeModal(); if (cb) cb(); return; }
      case 'go-pending': return;
      /* 대시보드 */
      case 'nudge': {
        var rv = S.receipts.filter(function (x) { return inScope(x) && x.status === 'revise'; });
        var names = {}; rv.forEach(function (x) { names[M.person(x.userId).name] = 1; });
        toast(Object.keys(names).length + '명에게 보완 요청 알림을 보냈어요'); return;
      }
      case 'dash-csv': {
        var q = parseHash().q, rg = periodRange(q.get('p') || 'q4', q);
        var lines = ['그룹,그룹 관리자,예산,집행액,집행률(%),검수 대기'].concat(S.groups.filter(function (g) { return scopeG().indexOf(g.id) >= 0; }).map(function (g) { var sp = M.spent(g.id, rg[0], rg[1]), b = Math.round(g.budget * rg[3] / 10) * 10; return [g.name, M.person(g.managerId).name, b, sp, pct(sp, b).toFixed(1), S.receipts.filter(function (x) { return x.groupId === g.id && x.status === 'pending'; }).length].join(','); }));
        F.download(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), '모아영수_그룹별_집행률_' + rg[2] + '.csv'); toast('그룹별 집행률을 CSV로 내려받았어요'); return;
      }
      /* 검수함 */
      case 'tab': RS.tab = a.dataset.tab; RS.page = 1; persistRS(); rerenderKeep(); return;
      case 'month': { var ms = ['all', '2026-10', '2026-11', '2026-12'], i = ms.indexOf(RS.m) + (+a.dataset.d); if (i >= 1 && i <= 3) { RS.m = ms[i]; RS.page = 1; persistRS(); rerenderKeep(); } return; }
      case 'warn': RS.warn = !RS.warn; RS.page = 1; persistRS(); rerenderKeep(); return;
      case 'add-filter': RS.showMethod = true; persistRS(); rerenderKeep(); return;
      case 'sum-open': RS.sumOpen = !RS.sumOpen; persistRS(); rerenderKeep(); return;
      case 'sort': if (RS.sort === a.dataset.key) RS.dir = -RS.dir; else { RS.sort = a.dataset.key; RS.dir = -1; } persistRS(); rerenderKeep(); return;
      case 'page': RS.page = +a.dataset.p; persistRS(); render(); window.scrollTo(0, 0); return;
      case 'reset-filter': Object.assign(RS, { tab: 'all', m: 'all', group: '', type: '', warn: false, q: '', method: '', page: 1 }); persistRS(); rerenderKeep(); return;
      case 'check': e.stopPropagation(); RS.sel[id] = a.checked; rerenderKeep(); return;
      case 'check-all': { var pr = filteredRows().slice((RS.page - 1) * RS.size, RS.page * RS.size); pr.forEach(function (x) { RS.sel[x.id] = a.checked; }); rerenderKeep(); return; }
      case 'bulk-clear': RS.sel = {}; rerenderKeep(); return;
      case 'bulk-approve': {
        var ids = Object.keys(RS.sel).filter(function (k) { return RS.sel[k]; });
        var ok = ids.filter(function (k) { var x = M.receipt(k); return x && x.status === 'pending' && !(x.warnings && x.warnings.length); });
        ok.forEach(function (k) { process(k, 'approve'); });
        RS.sel = {}; toast(ok.length + '건 승인했어요' + (ids.length - ok.length ? ' · ' + (ids.length - ok.length) + '건은 상태나 경고 때문에 건너뛰었어요' : '')); rerenderKeep(); return;
      }
      case 'list-csv': { var rows = filteredRows(); F.download(F.csv(rows), '모아영수_검수함_' + monthLabel(RS.m).replace(/ /g, '') + '_' + rows.length + '건.csv'); toast(rows.length + '건을 CSV로 내려받았어요'); return; }
      case 'hist-csv': {
        var ev = []; S.receipts.forEach(function (x) { if (inScope(x)) x.history.forEach(function (h) { if (h.action !== 'submit') ev.push([h.at.replace('T', ' '), M.ACTION[h.action], (M.person(h.by) || {}).name, x.id, x.merchant, x.total, M.group(x.groupId).name, (h.note || '').replace(/,/g, ' ')].join(',')); }); });
        ev.sort().reverse(); F.download(new Blob(['\ufeff처리 시각,처리,처리자,번호,가맹점,금액,그룹,사유\r\n' + ev.join('\r\n')], { type: 'text/csv;charset=utf-8' }), '모아영수_처리이력.csv'); toast('처리 이력 ' + ev.length + '건을 내려받았어요'); return;
      }
      case 'log-csv': {
        var lq = parseHash().q, ll = logsFor(lq), per2 = lq.get('per') || '7';
        var rows2 = ll.map(function (l) { var pp = M.person(l.by) || {}; return [M.dtFull(l.at), pp.name || l.by, pp.role === 'super' ? '총괄 관리자' : pp.role === 'manager' ? '그룹 관리자' : '사용자', l.action, '"' + String(l.target).replace(/"/g, '""') + '"', l.ip].join(','); });
        F.download(new Blob(['\ufeff접속 시각,이름,권한,작업,대상,IP\r\n' + rows2.join('\r\n')], { type: 'text/csv;charset=utf-8' }), '모아영수_접근로그_' + (per2 === 'all' ? '전체' : '최근' + per2 + '일') + '_' + ll.length + '건.csv');
        S.logs.unshift({ at: M.now(), by: viewer().id, action: '내보내기', target: '접근 로그 ' + ll.length + '건', ip: M.ipOf(viewer().id) }); save();
        toast('접근 로그 ' + ll.length + '건을 CSV로 내려받았어요'); rerenderKeep(); return;
      }
      case 'list-more': case 'cols': {
        var ex2 = document.querySelector('.pop'); if (ex2) { ex2.remove(); return; }
        var p = document.createElement('div'); p.className = 'pop'; var rb = a.getBoundingClientRect();
        p.style.top = (rb.bottom + window.scrollY + 4) + 'px'; p.style.left = (rb.right - 220) + 'px';
        p.innerHTML = act === 'cols' ? '<label><span class="cb" style="margin:0"><input type="checkbox" data-action="col-group"' + (RS.hideGroup ? '' : ' checked') + '><i></i></span>그룹 열 보기</label><label><span class="cb" style="margin:0"><input type="checkbox" data-action="col-method"' + (RS.showMethod ? ' checked' : '') + '><i></i></span>결제 수단 필터</label>' :
          '<a class="nav-i" href="#/review?view=history">' + ico('log') + '처리 이력 보기</a><a class="nav-i" href="#/export">' + ico('export') + '내보내기로 가기</a>';
        document.body.appendChild(p); return;
      }
      case 'col-group': RS.hideGroup = !a.checked; persistRS(); rerenderKeep(); return;
      case 'col-method': RS.showMethod = a.checked; persistRS(); rerenderKeep(); return;
      case 'open': e.stopPropagation(); zoom = { z: 1, rot: 0 }; editMode = false; go('#/review/' + id); return;
      case 'approve':
        e.stopPropagation(); r = M.receipt(id);
        if (r.warnings && r.warnings.length && !document.querySelector('[data-role=detail-panel]')) { go('#/review/' + id); return; }
        process(id, 'approve');
        if (document.querySelector('[data-role=detail-panel]') && parseHash().parts[1] === id) afterProcess(id, '승인했어요');
        else { toast(r.merchant + ' ' + won(r.total) + ' 승인했어요'); rerenderKeep(); }
        return;
      case 'revise': case 'reject': reasonModal(id, act); return;
      case 'quick': document.getElementById('reason').value = a.dataset.text; document.getElementById('reason-err').hidden = true; return;
      case 'reason-ok': {
        var note = document.getElementById('reason').value.trim();
        if (!note) { document.getElementById('reason-err').hidden = false; document.getElementById('reason').focus(); return; }
        closeModal(); process(id, a.dataset.kind, note); afterProcess(id, a.dataset.kind === 'revise' ? '보완 요청을 보냈어요' : '반려했어요'); return;
      }
      case 'nav': if (id) { zoom = { z: 1, rot: 0 }; editMode = false; go('#/review/' + id); } return;
      case 'close-panel': zoom = { z: 1, rot: 0 }; editMode = false; go('#/review'); return;
      case 'zoom-in': zoom.z = Math.min(3, zoom.z + 0.5); rerenderPanel(); return;
      case 'zoom-out': zoom.z = Math.max(1, zoom.z - 0.5); rerenderPanel(); return;
      case 'rotate': zoom.rot = (zoom.rot + 90) % 360; rerenderPanel(); return;
      case 'full': { r = M.receipt(parseHash().parts[1]); var z = document.createElement('div'); z.className = 'zoom-full'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', '영수증 원본'); z.innerHTML = M.receiptFigure(r) + '<button class="b ghost icon x" data-action="modal-close" aria-label="닫기"><span class="f" style="color:#fff">' + ico('x') + '</span></button>'; document.body.appendChild(z); z.querySelector('button').focus(); return; }
      case 'sec': openSecs[a.dataset.key] = !openSecs[a.dataset.key]; rerenderPanel(); return;
      case 'edit': editMode = !editMode; openSecs.ocr = true; rerenderPanel(); return;
      case 'edit-cancel': editMode = false; rerenderPanel(); return;
      case 'edit-save': {
        r = M.receipt(parseHash().parts[1]);
        var mm = document.querySelector('[data-edit=merchant]').value.trim(), ua = document.querySelector('[data-edit=usedAt]').value, tt = +document.querySelector('[data-edit=total]').value.replace(/[^0-9]/g, '');
        if (!mm || !ua || !tt) { toast('빈 항목이 있어요'); return; }
        var changed = [];
        if (mm !== r.merchant) changed.push('가맹점'); if (ua !== r.usedAt) changed.push('사용일시'); if (tt !== r.total) changed.push('합계');
        r.merchant = mm; r.usedAt = ua; if (tt !== r.total) { r.total = tt; r.items = [{ name: r.type === '강사료' ? r.items[0].name : '합계 금액', qty: 1, price: tt }]; M.computeAmounts(r, S.tax); }
        var fk = { '가맹점': 'merchant', '사용일시': 'usedAt', '합계': 'total' }; r.adminEdited = (r.adminEdited || []).concat(changed.map(function (c) { return fk[c]; })).filter(function (v, i, arr) { return arr.indexOf(v) === i; });
        if (changed.length) { r.history.push({ at: M.now(), by: viewer().id, action: 'edit', note: changed.join('·') + ' 수정' }); }
        editMode = false; save(); toast(changed.length ? changed.join('·') + ' 항목을 고쳤어요' : '바뀐 내용이 없어요'); rerenderKeep(); return;
      }
      case 'memo-save': {
        var tx = document.getElementById('memo-in'); if (!tx.value.trim()) { tx.focus(); return; }
        r = M.receipt(parseHash().parts[1]); r.memo = (r.memo ? r.memo + ' / ' : '') + tx.value.trim(); save(); toast('메모를 남겼어요'); rerenderPanel(); return;
      }
      /* 내보내기 */
      case 'eg': { var e1 = initES(), k = e1.groups.indexOf(id); if (a.checked && k < 0) e1.groups.push(id); if (!a.checked && k >= 0) e1.groups.splice(k, 1); rerenderKeep(); return; }
      case 'eg-all': initES().groups = a.checked ? scopeG().slice() : []; rerenderKeep(); return;
      case 'eg-pop': {
        modal('<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><div class="modal-h"><h2 id="mt">그룹 선택</h2>' + btn('', { cls: 'ghost icon', icon: 'x', attrs: ' data-action="modal-close" aria-label="닫기"' }) + '</div><div class="modal-b">' + groupPicker(initES()) + '</div><div class="modal-f">' + btn('확인', { cls: 'primary', attrs: ' data-action="eg-done"' }) + '</div></div>'); return;
      }
      case 'eg-done': closeModal(); rerenderKeep(); return;
      case 'eq': { var e2 = initES(); e2.from = a.dataset.f; e2.to = a.dataset.t; rerenderKeep(); return; }
      case 'fmt': initES().format = a.value; rerenderKeep(); return;
      case 'prev-toggle': initES().prevOpen = !a.parentNode.open; return;
      case 'export': {
        var e3 = initES(), list = exportRows(); if (!list.length || e3.busy) return;
        e3.busy = true; var btnF = a.querySelector('.f'); btnF.lastChild.textContent = '만드는 중…'; a.setAttribute('disabled', '');
        var ids2 = list.map(function (x) { return x.id; }), fmt = e3.format;
        doExport(ids2, fmt, true).then(function () {
          var t2 = M.now();
          S.exports.unshift({ id: 'E' + (S.exports.length + 1) + '-' + t2.slice(11).replace(':', ''), at: t2, by: viewer().id, groupIds: e3.groups.slice(), from: e3.from, to: e3.to, status: e3.status, format: fmt, count: list.length, total: list.reduce(function (s, x) { return s + x.total; }, 0), ids: ids2 });
          S.logs.unshift({ at: t2, by: viewer().id, action: '내보내기', target: fmt.toUpperCase() + ' ' + list.length + '건', ip: M.ipOf(viewer().id) });
          save(); e3.busy = false; toast(FMT[fmt] + ' ' + list.length + '건을 내려받았어요 · 이력에 남겼어요'); rerenderKeep();
        }).catch(function (err) { e3.busy = false; toast('파일을 만들지 못했어요. 다시 시도해 주세요'); rerenderKeep(); console.warn(err); });
        return;
      }
      case 'redownload': { var x2 = S.exports.filter(function (z) { return z.id === id; })[0]; if (!x2) return; doExport(x2.ids || [], x2.format, false).then(function () { toast('같은 조건의 파일을 다시 받았어요 (' + x2.count + '건)'); }); return; }
      /* 그룹·계정 */
      case 'add-group': groupModal(null); return;
      case 'edit-group': groupModal(M.group(id)); return;
      case 'group-save': {
        var nm = document.getElementById('g-name').value.trim(); if (!nm) { document.getElementById('g-err').hidden = false; return; }
        var bud = Math.max(0, Math.round((+document.getElementById('g-bud').value.replace(/[^0-9]/g, '') || 0) / 10000) * 10000), mgr = document.getElementById('g-mgr').value;
        if (id) { var gg = M.group(id); gg.name = nm; gg.budget = bud; gg.managerId = mgr; }
        else {
          var gid = 'g' + M.pad(S.groups.length + 1);
          if (mgr === 'new') { var nmn = (document.getElementById('g-mname').value.trim() || '새 관리자'); mgr = 'a-' + gid; S.admins.push({ id: mgr, login: 'mgr' + M.pad(S.groups.length + 1), name: nmn, role: 'manager', groupId: gid, phone: '-' }); }
          S.groups.push({ id: gid, name: nm, managerId: mgr, budget: bud, code: ('MOA' + Math.random().toString(36).slice(2, 7)).toUpperCase(), createdAt: M.now().slice(0, 10) });
        }
        S.logs.unshift({ at: M.now(), by: viewer().id, action: id ? '그룹 수정' : '그룹 추가', target: nm, ip: M.ipOf(viewer().id) });
        save(); closeModal(); toast(id ? '그룹을 수정했어요' : '\'' + nm + '\' 그룹을 추가했어요 · 대시보드에도 보여요'); rerenderKeep(); return;
      }
      case 'copy-code': { var g2 = M.group(id); try { navigator.clipboard.writeText(g2.code); } catch (x) { /* */ } toast('초대코드 ' + g2.code + '를 복사했어요'); return; }
      case 'reissue': { var g3 = M.group(id); ask('초대코드를 새로 만들까요?', '\'' + g3.name + '\'의 이전 코드는 더 이상 쓸 수 없어요. 새 코드를 그룹 사용자에게 다시 알려 주세요.', '새로 만들기', function () { g3.code = ('MOA' + Math.random().toString(36).slice(2, 7)).toUpperCase(); S.logs.unshift({ at: M.now(), by: viewer().id, action: '초대코드 재발급', target: g3.name, ip: M.ipOf(viewer().id) }); save(); toast('새 초대코드 ' + g3.code + '를 만들었어요'); rerenderKeep(); }); return; }
      case 'add-admin': toast('초대 링크를 만들었어요(샘플) · 받는 사람이 링크로 들어오면 계정이 생겨요'); return;
      /* 규칙·세율 */
      case 'rule-on': { var rs = rulesDraft(); rs[+a.dataset.i].on = a.checked; dirty = true; rerenderKeep(); return; }
      case 'add-rule': ruleModal(null); return;
      case 'edit-rule': ruleModal(+a.dataset.i); return;
      case 'rule-del': { rulesDraft().splice(+a.dataset.i, 1); dirty = true; closeModal(); rerenderKeep(); return; }
      case 'rule-apply': {
        var rs2 = rulesDraft(), ii = a.dataset.i === '' ? null : +a.dataset.i;
        var base = ii != null ? rs2[ii] : { id: 'r-' + Date.now().toString(36), on: true };
        base.name = document.getElementById('r-name').value.trim() || '새 규칙'; base.kind = document.getElementById('r-kind').value;
        base.from = document.getElementById('r-from').value; base.to = document.getElementById('r-to').value;
        base.words = document.getElementById('r-words').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        base.per = document.getElementById('r-per').value; base.amount = +document.getElementById('r-amount').value.replace(/[^0-9]/g, '') || 0;
        base.types = [document.getElementById('r-types').value];
        if (ii == null) rs2.push(base);
        dirty = true; closeModal(); rerenderKeep(); return;
      }
      case 'only-on': { var on = a.getAttribute('aria-pressed') !== 'true'; a.setAttribute('aria-pressed', on); a.querySelector('span').style.opacity = on ? '1' : '.6'; document.querySelectorAll('[data-role=rule-row]').forEach(function (tr) { tr.hidden = on && !tr.querySelector('[data-action=rule-on]').checked; }); return; }
      case 'save': {
        var pg = parseHash().parts[0];
        if (pg === 'rules') { S.rules = rulesDraft(); S.logs.unshift({ at: M.now(), by: viewer().id, action: '규칙 저장', target: S.rules.length + '개 규칙', ip: M.ipOf(viewer().id) }); }
        if (pg === 'tax') {
          var td = taxDraft(), bad = td.filter(function (x) { return !(+x.rate >= 0 && +x.rate <= 50); });
          if (bad.length) { toast('세율은 0~50 사이 숫자로 적어 주세요'); return; }
          td.forEach(function (x) { x.rate = Math.round(+x.rate * 10) / 10; }); S.tax = td; S.logs.unshift({ at: M.now(), by: viewer().id, action: '세율 저장', target: td.map(function (x) { return x.income + ' ' + x.rate + '%'; }).join(', '), ip: M.ipOf(viewer().id) });
        }
        save(); dirty = false; draft = null; toast('저장했어요 · 이후 제출되는 영수증부터 적용돼요'); rerenderKeep(); return;
      }
      case 'see-warn': RS.warn = true; RS.tab = 'all'; RS.m = '2026-12'; RS.page = 1; persistRS(); return;
    }
  });
  function rerenderPanel() { var p = document.querySelector('.panel-body'); var y = p ? p.scrollTop : 0; rerenderKeep(); var p2 = document.querySelector('.panel-body'); if (p2) p2.scrollTop = y; }
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset.rs === 'q') { RS.q = t.value; RS.page = 1; persistRS(); clearTimeout(window.__qt); window.__qt = setTimeout(function () { var pos = t.selectionStart; rerenderKeep(); var n = document.querySelector('[data-rs=q]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 250); return; }
    if (t.dataset.es === 'gq') { initES().gq = t.value; var pos2 = t.selectionStart; var inModal = !!t.closest('.modal'); if (inModal) { var mb = t.closest('.modal-b'); mb.innerHTML = groupPicker(initES()); } else rerenderKeep(); var n2 = document.querySelector('[data-es=gq]'); if (n2) { n2.focus(); n2.setSelectionRange(pos2, pos2); } return; }
    if (t.dataset.action === 'memo-input') { document.getElementById('memo-cnt').textContent = t.value.length + '/500'; return; }
    if (t.dataset.field && t.dataset.field.indexOf('tax-') === 0) { var td = taxDraft(); var i = +t.dataset.i; td[i].rate = t.value; dirty = true; var w = M.withholding(300000, +t.value || 0); document.getElementById('tax-ex-' + i).firstChild.textContent = '원천세 ' + num(w) + '원 · 실지급액 ' + num(300000 - w) + '원 '; if (i === 0) document.getElementById('tax-ex-big').textContent = num(300000 - w) + '원'; var sv = document.querySelector('[data-action=save]'); if (sv) sv.removeAttribute('aria-disabled'); return; }
    if (t.dataset.action === 'rule-q') { var qq = t.value.trim(); document.querySelectorAll('[data-role=rule-row]').forEach(function (tr) { tr.hidden = qq && tr.dataset.name.indexOf(qq) < 0; }); return; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (window.__rendering) return;
    var dv = t.value;
    if (t.dataset.date) { dv = isoDate(t); if (!dv) { t.value = t.defaultValue; toast((t.dataset.min ? dotDate(t.dataset.min) + '~' + dotDate(t.dataset.max) + ' 사이 날짜를 ' : '날짜를 ') + '2026.12.01 형식으로 입력해 주세요', 'alert'); return; } t.value = dotDate(dv); }
    if (t.dataset.rs && t.dataset.rs !== 'q') { var k = t.dataset.rs; RS[k] = k === 'size' ? +t.value : t.value; RS.page = 1; persistRS(); rerenderKeep(); return; }
    if (t.dataset.dash) {
      var q = parseHash().q, p = {}; q.forEach(function (v, k2) { p[k2] = v; });
      p[t.dataset.dash] = t.type === 'checkbox' ? (t.checked ? '1' : '') : dv;
      go('#/dashboard?' + Object.keys(p).filter(function (k2) { return p[k2]; }).map(function (k2) { return k2 + '=' + encodeURIComponent(p[k2]); }).join('&')); return;
    }
    if (t.dataset.es && t.dataset.es !== 'gq') { var e1 = initES(); e1[t.dataset.es] = dv; if (e1.from > e1.to) { var tmp = e1.from; e1.from = e1.to; e1.to = tmp; } rerenderKeep(); return; }
    if (t.dataset.log) { var q2 = parseHash().q, p2 = {}; q2.forEach(function (v, k3) { p2[k3] = v; }); p2[t.dataset.log] = t.value; delete p2.page; go('#/logs?' + Object.keys(p2).filter(function (k3) { return p2[k3]; }).map(function (k3) { return k3 + '=' + encodeURIComponent(p2[k3]); }).join('&')); return; }
    if (t.dataset.action === 'role') { var ad = M.person(t.dataset.id); ad.role = t.value; if (t.value === 'super') ad.groupId = null; else if (!ad.groupId) ad.groupId = 'g01'; S.logs.unshift({ at: M.now(), by: viewer().id, action: '권한 변경', target: ad.name + ' → ' + (t.value === 'super' ? '총괄 관리자' : '그룹 관리자'), ip: M.ipOf(viewer().id) }); save(); toast(ad.name + '님 권한을 ' + (t.value === 'super' ? '총괄 관리자' : '그룹 관리자') + '로 바꿨어요'); return; }
    if (t.dataset.taxFrom != null) { taxDraft()[+t.dataset.taxFrom].from = dv; dirty = true; var sv = document.querySelector('[data-action=save]'); if (sv) sv.removeAttribute('aria-disabled'); return; }
    if (t.dataset.action === 'r-kind') { document.getElementById('r-fields').dataset.kind = t.value; return; }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (document.querySelector('.modal-bg,.zoom-full')) { closeModal(); return; } if (document.querySelector('.pop,.acc-menu')) { document.querySelectorAll('.pop,.acc-menu').forEach(function (p) { p.remove(); }); return; } if (/^#\/review\/./.test(location.hash)) go('#/review'); return; }
    var row = e.target.closest && e.target.closest('tr.row');
    if (e.key === 'Enter' && row && e.target === row) { if (row.dataset.href) go(row.dataset.href); else go('#/review/' + row.dataset.id); return; }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && /^#\/review\/./.test(location.hash) && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) {
      var b = document.querySelectorAll('[data-action=nav]')[e.key === 'ArrowDown' ? 1 : 0]; if (b && b.dataset.id) { e.preventDefault(); go('#/review/' + b.dataset.id); }
    }
  });
  document.addEventListener('DOMContentLoaded', function () {
    if (window.DemoKit) DemoKit.reset({ position: 'bottom-left', onReset: function () { M.reset(); sessionStorage.clear(); location.hash = '#/dashboard'; location.reload(); } });
  });
  render();
})();
