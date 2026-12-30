/* 렌트온 ERP — 재고관리 화면 */
(function () {
  'use strict';
  var A = window.APP, P = A.PAGES, ic = A.icon, esc = A.esc, num = A.num, won = A.won;
  function st() { return A.st(); }

  // ---------- 재고현황 ----------
  P.stock = function (r) {
    var S = st(), m = A.maps(), role = S.session.role;
    var fixed = role === 'branch' ? S.session.branch : null;
    var br = fixed || r.qs.branch || A._stockBranch || '';
    var stock = RD.stock(S, br || null);
    var models = S.models.filter(function (x) { return stock[x.code].total > 0; });
    var sel = r.qs.model;
    var cols = [
      { key: 'model', label: '모델', cell: function (x) { return '<span class="cell-img">' + A.thumb(x.code, m.M) + A.link('#/stock?model=' + x.code + (br ? '&branch=' + br : ''), x.code, true) + '</span>'; } },
      { key: 'name', label: '품명', cls: 'ell', cell: function (x) { return esc(x.name); } },
      { key: 'available', label: '가용', cls: 'r', cell: function (x) { return String(stock[x.code].available); } },
      { key: 'reserved', label: '예약', cls: 'r', cell: function (x) { return String(stock[x.code].reserved); } },
      { key: 'planned', label: '계약예정', cls: 'r', cell: function (x) { return String(stock[x.code].planned); } },
      { key: 'rented', label: '렌탈', cls: 'r', cell: function (x) { return String(stock[x.code].rented); } },
      { key: 'retplan', label: '회수예정', cls: 'r', cell: function (x) { return String(stock[x.code].retplan); } },
      { key: 'unusable', label: '불용', cls: 'r', cell: function (x) { return String(stock[x.code].unusable); } },
      { key: 'safety', label: '안전재고 DOC · MOQ', cell: function (x) { var s = stock[x.code], d = RD.dailyOut(S, x.code), doc = d ? Math.round(s.available / d) : null, moq = x.pack * 5; return (s.available < moq ? A.badge('OOS', 'neg', 'warn') : A.badge('정상', 'pos')) + ' <span class="dim">' + (doc === null ? '출고 없음' : doc + '일') + ' · ' + moq + '</span>'; } }];
    var assetsHtml = '';
    if (sel && m.M[sel]) {
      var as = S.assets.filter(function (a) { return a.model === sel && a.status !== 'disposed' && a.status !== 'sold' && (!br || a.branch === br); });
      var STN = { avail: ['가용', 'pos'], reserved: ['예약', 'info'], planned: ['계약예정', 'info'], rented: ['렌탈', ''], retplan: ['회수예정', 'warn'], repair: ['불용 · 수리', 'neg'], inspect: ['불용 · 검수 대기', 'neg'] };
      assetsHtml = '<div class="sec-head mt48"><h2 class="h2" data-ui="section-title">자산 목록 · ' + esc(sel + ' ' + m.M[sel].name) + ' <span class="muted" style="font-weight:500">' + as.length + '개</span></h2><a class="more" href="#/stock' + (br ? '?branch=' + br : '') + '">' + ic('x', 's16') + '닫기</a></div><div class="mt16">' + A.table('stock-assets', [
        { label: '자산코드', cell: function (a) { return A.link('#/assets?code=' + a.code, a.code); } }, { label: '지점', cell: function (a) { return esc(A.bshort(a.branch)); } }, { label: '상태', cell: function (a) { var s = STN[a.status] || [a.status, '']; return A.badge(s[0], s[1]); } },
        { label: '현장', cell: function (a) { return a.site ? A.site(a.site) : '<span class="dim">창고</span>'; } }, { label: '최근 이력', cls: 'ell', cell: function (a) { var hh = RD.histOf(S, a), h = hh[hh.length - 1]; return h ? '<span class="dim">' + esc(h[0] + ' ' + h[1] + ' · ' + h[2]) + '</span>' : ''; } }], as.sort(function (a, b) { var o = ['avail', 'reserved', 'planned', 'rented', 'retplan', 'repair', 'inspect']; return o.indexOf(a.status) - o.indexOf(b.status); }), { main: false, per: 10 }) + '</div>';
    }
    A.onMount(function (root) {
      root.querySelectorAll('[data-br]').forEach(function (b) { b.addEventListener('click', function () { A._stockBranch = b.dataset.br; location.hash = '#/stock' + (b.dataset.br ? '?branch=' + b.dataset.br : ''); }); });
      root.querySelector('[data-qr]').addEventListener('click', function () { var list = A.assets(function (a) { return a.status === 'avail' && (!sel || a.model === sel) && (!br || a.branch === br); }).slice(0, 12); A.doc('QR 라벨 (' + list.length + '장)', '<div class="doc" style="aspect-ratio:auto"><div class="labels">' + list.map(function (a) { return '<div class="lb">' + A.qrSvg(a.code) + '<div><b>' + a.code + '</b><br>' + esc(m.M[a.model].name) + '<br>(주)세온오피스렌탈</div></div>'; }).join('') + '</div></div>'); });
    });
    var tabs = [['', '전체']].concat(RD.BRANCHES.map(function (b) { return [b.id, b.short]; })).filter(function (t) { return !fixed || t[0] === fixed; });   // 지점 역할은 본인 지점 단추만
    return { title: '재고현황', html: A.head('재고현황', { fav: 'stock', actions: '<button type="button" class="btn sec" data-qr>' + ic('qr') + 'QR 라벨</button><a class="btn" data-ui="btn-primary" href="#/purchases">' + ic('cart') + '부족분 구매</a>' }) +
      '<div class="row mt24" style="justify-content:space-between"><div class="seg" role="group" aria-label="지점">' + tabs.map(function (t) { return '<button type="button" data-br="' + t[0] + '" aria-pressed="' + (br === t[0]) + '"' + (fixed && t[0] !== fixed ? ' disabled' : '') + '>' + t[1] + '</button>'; }).join('') + '</div><span class="muted" style="font-size:12px">OOS = 가용 &lt; MOQ(포장 단위 × 5) · DOC = 가용 ÷ 최근 90일 일평균 출고</span></div>' +
      (sel && m.M[sel] ? (function () { var x = stock[sel], sc = S.scans.filter(function (z) { return z.model === sel && z.date === RD.TODAY; })[0]; return '<div class="warnbox info mt16" data-ui="model-focus">' + ic('info') + '<span><b>' + esc(sel + ' ' + m.M[sel].name) + '</b> · 가용 ' + x.available + ' · 예약 ' + x.reserved + ' · 렌탈 ' + x.rented + (sc ? ' — 최근 앱 스캔 ' + sc.time + ' ' + esc(sc.asset) + ' (' + ({ out: '출고', in: '입고', return: '회수', count: '재고조사' }[sc.mode]) + ', ' + esc(A.uname(sc.by)) + ')' : '') + '</span></div>'; })() : '') +
      '<div class="mt16">' + A.table('stock', cols, models, { nopage: true, rowAttrs: function (x) { return 'data-ui="stock-row" data-model="' + x.code + '"' + (x.code === sel ? ' class="sel"' : ''); } }) + '</div>' + assetsHtml };
  };
  // QR 격자(자산코드 해시로 만든 무늬)
  A.qrSvg = function (code) {
    var h = 0; for (var i = 0; i < code.length; i++) h = (h * 31 + code.charCodeAt(i)) >>> 0;
    var cells = ''; for (var y = 0; y < 21; y++) for (var x = 0; x < 21; x++) { var fin = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13); var on = fin ? ((x % 6 === 0 || y % 6 === 0 || (x > 1 && x < 5 && y > 1 && y < 5)) || (x > 13 && (x === 14 || x === 20 || y === 0 || y === 6 || (x > 15 && x < 19 && y > 1 && y < 5))) || (y > 13 && (y === 14 || y === 20 || x === 0 || x === 6 || (x > 1 && x < 5 && y > 15 && y < 19)))) : ((h >>> ((x * 7 + y * 3) % 31)) & 1) ^ ((x * y) % 3 === 0 ? 1 : 0); if (on) cells += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>'; }
    return '<svg class="qr" viewBox="0 0 21 21" aria-label="QR ' + esc(code) + '">' + cells + '</svg>';
  };

  // ---------- 입·출고 일정 ----------
  var calView = 'month', calMonth = '2026-12', calDay = RD.TODAY;
  function events(S) {
    var m = A.maps(), ev = [];
    S.shipments.forEach(function (s) { if (!A.inScope(s.branch)) return; ev.push({ date: s.date, kind: '출고', text: m.S[s.site].name, ref: s.code, href: '#/shipments/' + s.code, obj: s, type: 'ship' }); var d = S.dispatches.filter(function (x) { return x.shipment === s.code; })[0]; if (d && s.kind === 'out') ev.push({ date: d.result && d.result.at ? d.result.at.slice(0, 10) : d.date, kind: '설치', text: m.S[s.site].name, ref: s.code, href: '#/dispatch', type: 'inst' }); });
    S.returns.forEach(function (r) { if (!A.inScope(r.branch) || r.kind === 'extend') return; ev.push({ date: r.date, kind: '회수', text: m.S[r.site].name, ref: r.code, href: '#/returns', obj: r, type: 'ret' }); });
    S.purchases.forEach(function (p) { if (!A.inScope(p.branch) || p.status === 'canceled') return; ev.push({ date: p.receivedAt || p.eta, kind: '입고', text: m.V[p.vendor].name, ref: p.code, href: '#/receiving', obj: p, type: 'po' }); });
    return ev.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }
  P.schedule = function () {
    var S = st(), ev = events(S), body = '';
    if (calView === 'month') {
      var first = calMonth + '-01', start = RD.addDays(first, -new Date(first + 'T00:00:00Z').getUTCDay()), cells = '';
      ['일', '월', '화', '수', '목', '금', '토'].forEach(function (d) { cells += '<div class="dh">' + d + '</div>'; });
      for (var i = 0; i < 42; i++) {
        var d = RD.addDays(start, i), list = ev.filter(function (e) { return e.date === d; });
        if (i === 35 && d.slice(0, 7) !== calMonth) break;
        cells += '<div class="d' + (d.slice(0, 7) !== calMonth ? ' out' : '') + (d === RD.TODAY ? ' today' : '') + '"><span class="n">' + (+d.slice(8)) + '</span>' + list.slice(0, 2).map(function (e) { return '<button type="button" class="ev" data-ev="' + e.type + ':' + e.ref + '" title="' + esc(e.kind + ' ' + e.ref + ' ' + e.text) + '"><b>' + e.kind + '</b><span>' + esc(e.text) + '</span></button>'; }).join('') + (list.length > 2 ? '<button type="button" class="ev" data-dayv="' + d + '" style="background:none;color:var(--muted-strong)">+' + (list.length - 2) + '건 더 보기</button>' : '') + '</div>';
      }
      body = '<div class="cal mt16" data-ui="table">' + cells + '</div>';
    } else if (calView === 'day') {
      var dl = ev.filter(function (e) { return e.date === calDay; });
      body = '<div class="row mt16"><button type="button" class="iconbtn" data-dd="-1" aria-label="전날">' + ic('chevL') + '</button><b>' + RD.md(calDay) + '</b><button type="button" class="iconbtn" data-dd="1" aria-label="다음날">' + ic('chevR') + '</button></div><ul class="list mt16">' + (dl.length ? dl.map(function (e) { return '<li><button type="button" data-ev="' + e.type + ':' + e.ref + '"><span class="badge">' + e.kind + '</span><span class="grow"><span class="l1" style="display:block">' + esc(e.text) + '</span><span class="l2">' + esc(e.ref) + '</span></span>' + ic('chevR', 's16') + '</button></li>'; }).join('') : '<li><div class="li muted">이날 일정이 없습니다</div></li>') + '</ul>';
    } else {
      body = '<div class="mt16">' + A.table('sched', [{ label: '날짜', cell: function (e) { return e.date + ' (' + RD.dow(e.date) + ')'; } }, { label: '구분', cell: function (e) { return A.badge(e.kind, e.kind === '출고' ? 'info' : e.kind === '회수' ? 'warn' : e.kind === '입고' ? 'pos' : ''); } }, { label: '번호', cell: function (e) { return A.link(e.href, e.ref); } }, { label: '현장·거래처', cls: 'ell', cell: function (e) { return esc(e.text); } }, { label: '<span class="sr">변경</span>', cls: 'r', cell: function (e) { return e.type === 'inst' ? '' : '<button type="button" class="btn plain" data-ev="' + e.type + ':' + e.ref + '">날짜 변경</button>'; } }], ev.filter(function (e) { return e.date.slice(0, 7) === calMonth; })) + '</div>';
    }
    A.onMount(function (root) {
      root.querySelectorAll('[data-cv]').forEach(function (b) { b.addEventListener('click', function () { calView = b.dataset.cv; A.rerender(); }); });
      root.querySelectorAll('[data-cm]').forEach(function (b) { b.addEventListener('click', function () { calMonth = RD.addMonths(calMonth + '-01', +b.dataset.cm).slice(0, 7); A.rerender(); }); });
      root.addEventListener('click', function (e) {
        var dd = e.target.closest('[data-dd]'); if (dd) { calDay = RD.addDays(calDay, +dd.dataset.dd); A.rerender(); return; }
        var dv = e.target.closest('[data-dayv]'); if (dv) { calDay = dv.dataset.dayv; calView = 'day'; A.rerender(); return; }
        var b = e.target.closest('[data-ev]'); if (!b) return;
        var p = b.dataset.ev.split(':'), type = p[0], ref = p.slice(1).join(':');
        if (type === 'inst') { location.hash = '#/dispatch'; return; }
        moveDialog(type, ref);
      });
    });
    return { title: '입·출고 일정', html: A.head('입·출고 일정', { fav: 'schedule' }) +
      '<div class="row mt24" style="justify-content:space-between"><div class="row"><button type="button" class="iconbtn" data-cm="-1" aria-label="이전 달">' + ic('chevL') + '</button><h2 class="h2" data-ui="section-title" style="min-width:110px;text-align:center">' + calMonth + '</h2><button type="button" class="iconbtn" data-cm="1" aria-label="다음 달">' + ic('chevR') + '</button></div><div class="seg" role="group" aria-label="보기">' + [['month', '월'], ['day', '일'], ['list', '리스트']].map(function (v) { return '<button type="button" data-cv="' + v[0] + '" aria-pressed="' + (calView === v[0]) + '">' + v[1] + '</button>'; }).join('') + '</div></div>' +
      '<p class="desc mt8">일정을 누르면 날짜를 바꿀 수 있습니다. 바뀐 날짜는 출고·배차·기사 앱 일정에 함께 반영됩니다.</p>' + body };
  };
  function moveDialog(type, ref) {
    var S = st(), obj = type === 'ship' ? S.shipments.filter(function (x) { return x.code === ref; })[0] : type === 'ret' ? S.returns.filter(function (x) { return x.code === ref; })[0] : S.purchases.filter(function (x) { return x.code === ref; })[0];
    if (!obj) return;
    var cur = type === 'po' ? (obj.receivedAt || obj.eta) : obj.date, done = obj.status === 'done' || obj.status === 'received';
    A.dialog('<h2 class="dt" id="dlg-t">' + esc(ref) + ' 날짜 변경</h2><p class="dd">' + (done ? '이미 처리된 건이라 날짜를 바꿀 수 없습니다.' : '바꾸면 관련 화면(출고·배차·기사 앱 일정)에 함께 반영됩니다.') + '</p><label class="mt24" style="display:block;font-weight:500">날짜<input class="input mt8" type="date" id="mv" value="' + cur + '"' + (done ? ' disabled' : '') + '></label><p class="errmsg" id="mv-err" hidden></p><div class="da"><button type="button" class="btn sec" data-close>닫기</button>' + (done ? '' : '<button type="button" class="btn" data-ok>변경</button>') + '</div>', {
      mount: function (d) { var ok = d.querySelector('[data-ok]'); if (ok) ok.addEventListener('click', function () {
        var nv = d.querySelector('#mv').value; if (nv <= RD.TODAY) { var e = d.querySelector('#mv-err'); e.hidden = false; e.innerHTML = ic('warn', 's16') + '오늘 이후 날짜를 고르세요.'; return; }
        if (type === 'ship') { obj.date = nv; S.dispatches.forEach(function (x) { if (x.shipment === obj.code) x.date = nv; }); }
        else if (type === 'ret') obj.date = nv; else obj.eta = nv;
        A.audit('입·출고 일정', ref, '날짜', cur, nv); A.save(); A.closeDialog(); A.toast(ref + ' 날짜를 ' + nv + '(으)로 바꿨습니다 — 관련 화면에 반영'); A.rerender();
      }); }
    });
  }

  // ---------- 입고·교체출고 ----------
  P.receiving = function (r) {
    var S = st(), m = A.maps(), tab = r.qs.tab || 'in';
    var waits = [];
    S.returns.forEach(function (x) { if (x.status === 'planned' && x.kind !== 'extend' && A.inScope(x.branch)) waits.push({ id: x.code, type: 'ret', t: '회수 입고 · ' + m.S[x.site].name, s: x.code + ' · ' + x.date + ' · ' + x.lines.map(function (l) { return l.model + ' ×' + l.qty; }).join(', '), obj: x }); });
    S.purchases.forEach(function (p) { if (p.status === 'ordered' && A.inScope(p.branch)) waits.push({ id: p.code, type: 'po', t: '구매 입고 · ' + m.V[p.vendor].name, s: p.code + ' · 도착 예정 ' + p.eta + ' · ' + p.lines.map(function (l) { return l.model + ' ×' + (l.qty - (l.got || 0)); }).join(', '), obj: p }); });
    var sel = waits.filter(function (w) { return w.id === (r.qs.id || A._recvSel); })[0] || waits[0];
    var right = '';
    if (tab === 'in' && sel) {
      if (sel.type === 'ret') {
        var as = S.assets.filter(function (a) { return a.site === sel.obj.site && a.status === 'retplan' && sel.obj.lines.some(function (l) { return l.model === a.model; }); });
        var scanned = S.scans.filter(function (s) { return s.mode === 'return' && s.ref === sel.id; }).map(function (s) { return s.asset; });
        var nOk = as.filter(function (a) { return scanned.indexOf(a.code) >= 0; }).length;
        right = '<h2 class="h2" data-ui="section-title">' + esc(sel.t) + '</h2><p class="desc">' + esc(sel.s) + ' · 실물 QR·자산코드를 확인한 자산만 입고할 수 있습니다.</p><div class="mt16">' + A.table('recv-as', [
          { label: '자산코드', cell: function (a) { return esc(a.code); } }, { label: '모델', cell: function (a) { return esc(m.M[a.model].name); } },
          { label: '확인', cell: function (a) { return scanned.indexOf(a.code) >= 0 ? A.badge('스캔 확인', 'pos', 'ok') : A.badge('미확인', 'warn', 'warn'); } },
          { label: '<span class="sr">스캔</span>', cls: 'r', cell: function (a) { return scanned.indexOf(a.code) >= 0 ? '' : '<button type="button" class="btn plain" data-scan="' + a.code + '">' + ic('qr') + 'QR 스캔</button>'; } }], as, { main: false, nopage: true, count: false, empty: '이 회수 건의 자산이 아직 회수 예정 상태가 아닙니다' }) + '</div>' +
          '<div class="warnbox mt16" data-ui="block-reason" hidden>' + ic('warn') + '<span>미확인 자산은 입고할 수 없습니다. 현장 앱 회수 스캔 또는 QR 스캔으로 먼저 확인하세요.</span></div>' +
          '<div class="form-actions mt24"><span class="muted grow">확인 ' + nOk + ' / ' + as.length + '</span><button type="button" class="btn sec" data-doc>' + ic('print') + '회수 확인서</button><button type="button" class="btn" data-ui="btn-primary" data-recv="ret">확인된 ' + nOk + '개 입고 처리</button></div>';
        A.onMount(function (root) {
          root.addEventListener('click', function (e) {
            var sc = e.target.closest('[data-scan]'); if (sc) { var a = S.assets.filter(function (x) { return x.code === sc.dataset.scan; })[0]; S.scans.unshift({ id: 'SC-W' + S.scans.length, date: RD.TODAY, time: A.clock(), mode: 'return', asset: a.code, model: a.model, ref: sel.id, site: a.site, by: S.session.userId, web: true }); A.save(); A.toast(a.code + ' 확인'); A.rerender(); return; }
            if (e.target.closest('[data-doc]')) { A.doc('회수 확인서', '<div class="doc"><h3>회 수 확 인 서</h3><p>' + esc(sel.id + ' · ' + m.S[sel.obj.site].name) + '</p><table><tr><th>자산코드</th><th>확인</th></tr>' + as.map(function (a) { return '<tr><td>' + a.code + '</td><td>' + (scanned.indexOf(a.code) >= 0 ? '확인' : '') + '</td></tr>'; }).join('') + '</table></div>'); return; }
            if (e.target.closest('[data-recv=ret]')) {
              if (nOk < as.length) { root.querySelector('[data-ui=block-reason]').hidden = false; if (!nOk) return; }
              as.filter(function (a) { return scanned.indexOf(a.code) >= 0; }).forEach(function (a) { a.status = 'inspect'; a.site = null; a.ref = sel.id; a.hist.push([RD.TODAY, '회수 입고', sel.id]); S.inspections.push({ code: 'IN-2612-' + RD.pad(S.inspections.length + 1, 3), ret: sel.id, asset: a.code, model: a.model, result: null, date: '', photo: '', fault: false, note: '', by: '', branch: a.branch }); sel.obj.lines.forEach(function (l) { if (l.model === a.model) l.returned++; }); });
              if (sel.obj.lines.every(function (l) { return l.returned >= l.qty; })) { sel.obj.status = 'done'; sel.obj.confirmFile = sel.id + '_회수확인서.pdf'; }
              A.audit('입고', sel.id, '회수 입고', '-', nOk + '개'); A.save(); A.toast('확인된 ' + nOk + '개를 입고했습니다 — 검품·검수 대기'); A.rerender();
            }
          });
        });
      } else {
        var p = sel.obj;
        right = '<h2 class="h2" data-ui="section-title">' + esc(sel.t) + '</h2><p class="desc">' + esc(p.code) + ' · 일부 수량만 먼저 입고할 수 있습니다.</p><div class="mt16"><table class="tbl"><thead><tr><th>모델</th><th class="r">발주</th><th class="r">입고됨</th><th class="r">이번 입고</th></tr></thead><tbody>' + p.lines.map(function (l, i) { return '<tr><td><span class="cell-img">' + A.thumb(l.model, m.M) + esc(l.model) + '</span></td><td class="r">' + l.qty + '</td><td class="r">' + (l.got || 0) + '</td><td class="r"><input class="input" style="width:110px;margin-left:auto;text-align:right" type="number" min="0" max="' + (l.qty - (l.got || 0)) + '" step="' + m.M[l.model].pack + '" value="' + (l.qty - (l.got || 0)) + '" data-pi="' + i + '" aria-label="' + esc(l.model) + ' 이번 입고 수량"></td></tr>'; }).join('') + '</tbody></table></div><div class="form-actions mt24"><button type="button" class="btn" data-ui="btn-primary" data-recv="po">입고 처리</button></div>';
        A.onMount(function (root) {
          root.querySelector('[data-recv=po]').addEventListener('click', function () {
            var tot = 0;
            root.querySelectorAll('[data-pi]').forEach(function (inp) { var l = p.lines[+inp.dataset.pi], q = Math.min(l.qty - (l.got || 0), Math.max(0, parseInt(inp.value, 10) || 0)); for (var k = 0; k < q; k++) { var n = S.assets.filter(function (a) { return a.model === l.model || a.model.indexOf(l.model + '-') === 0; }).length + 1; S.assets.push({ code: l.model + '-' + RD.pad(n + 200, 4), model: l.model, branch: p.branch, status: 'avail', site: null, ref: p.code, inDate: RD.TODAY, hist: [[RD.TODAY, '입고', p.code + ' 구매 입고']] }); } l.got = (l.got || 0) + q; tot += q; });
            if (!tot) { A.toast('입고 수량을 넣으세요', 'err'); return; }
            if (p.lines.every(function (l) { return (l.got || 0) >= l.qty; })) { p.status = 'received'; p.receivedAt = RD.TODAY; }
            A.audit('입고', p.code, '구매 입고', '-', tot + '개'); A.save(); A.toast(tot + '개를 입고했습니다 — 재고현황 가용에 반영'); A.rerender();
          });
        });
      }
    }
    var swaps = S.shipments.filter(function (s) { return s.kind === 'swap' && A.inScope(s.branch); });
    if (tab === 'swap') {
      right = '<h2 class="h2" data-ui="section-title">교체 접수</h2><p class="desc">고장·불량 자산을 회수하고 같은 모델 또는 다른 모델로 교체 출고합니다. 여러 개를 한 번에 접수할 수 있습니다.</p><div class="mt16">' + A.table('swaps', [{ label: '교체 출고', cell: function (s) { return A.link('#/shipments/' + s.code, s.code); } }, { label: '현장', cell: function (s) { return A.site(s.site); } }, { label: '품목', cell: function (s) { return esc(s.lines.map(function (l) { return l.model + ' ×' + l.qty; }).join(', ')); } }, { label: '날짜', cls: 'dim', cell: function (s) { return s.date; } }, { label: '상태', cell: function (s) { return s.canceled ? A.badge('취소', '') : A.shipBadge(s); } }, { label: '<span class="sr">취소</span>', cls: 'r', cell: function (s) { return s.status === 'planned' && !s.canceled ? '<button type="button" class="btn danger" data-cancel="' + s.code + '">교체 취소</button>' : ''; } }], swaps, { main: false, nopage: true, count: false }) + '</div><div class="form-actions mt24"><button type="button" class="btn" data-ui="btn-primary" data-newswap>교체 접수</button></div>';
      A.onMount(function (root) {
        root.addEventListener('click', function (e) {
          var c = e.target.closest('[data-cancel]'); if (c) { var s = m.SH[c.dataset.cancel]; A.confirm('교체를 취소할까요?', s.code + ' 교체 출고와 짝이 되는 회수 지시가 함께 취소됩니다.', '교체 취소', function () { s.canceled = true; s.status = 'done'; S.assets.forEach(function (a) { if (a.ref === s.code && a.status === 'reserved') { a.status = 'avail'; a.ref = null; a.site = null; } }); A.audit('교체', s.code, '상태', '접수', '취소'); A.save(); A.toast('교체를 취소했습니다'); A.rerender(); }, true); return; }
          if (e.target.closest('[data-newswap]')) swapDialog();
        });
      });
    }
    function swapDialog() {
      var cs = S.contracts.filter(function (c) { return c.pay === 'rent' && A.inScope(c.branch) && S.assets.some(function (a) { return a.site === c.site && a.status === 'rented'; }); });
      A.dialog('<h2 class="dt" id="dlg-t">교체 접수</h2><div class="mt24" style="display:grid;gap:16px"><label style="font-weight:500">계약<select class="select mt8" id="sw-c">' + cs.map(function (c) { return '<option value="' + c.code + '">' + esc(c.code + ' · ' + m.S[c.site].name) + '</option>'; }).join('') + '</select></label><div style="display:grid;grid-template-columns:2fr 1fr;gap:16px"><label style="font-weight:500">회수 모델<select class="select mt8" id="sw-m">' + S.models.filter(function (x) { return x.grade === 'N'; }).map(function (x) { return '<option>' + x.code + '</option>'; }).join('') + '</select></label><label style="font-weight:500">수량<input class="input mt8" id="sw-q" type="number" min="1" value="1"></label></div><label style="font-weight:500">교체 출고 모델(다른 모델 가능)<select class="select mt8" id="sw-to">' + S.models.map(function (x) { return '<option>' + x.code + '</option>'; }).join('') + '</select></label></div><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>접수</button></div>', {
        mount: function (d) { d.querySelector('#sw-c').addEventListener('change', function () { }); d.querySelector('[data-ok]').addEventListener('click', function () { var c = m.K[d.querySelector('#sw-c').value], q = parseInt(d.querySelector('#sw-q').value, 10) || 1, to = d.querySelector('#sw-to').value, from = d.querySelector('#sw-m').value; var code = 'SH-2612-' + RD.pad(70 + S.shipments.length, 3), rt = 'RT-2612-' + RD.pad(S.seq.returnOrder++, 3), dt = RD.addDays(RD.TODAY, 2); S.shipments.push({ code: code, contract: c.code, site: c.site, branch: c.branch, date: dt, kind: 'swap', rev: 1, status: 'planned', lines: [{ model: to, qty: q, scanned: [] }], doneAt: '', modelChanges: from !== to ? [{ from: from, to: to, at: RD.TODAY }] : [] }); S.returns.push({ code: rt, contract: c.code, site: c.site, branch: c.branch, kind: 'part', date: dt, time: '10:00', driver: 'u07', status: 'planned', lines: [{ model: from, qty: q, returned: 0, lost: 0 }], extendMonths: 0, extendAmount: 0, penalty: 0, regDate: RD.TODAY, confirmFile: '', prevDriver: null }); A.audit('교체', code, '접수', '-', from + ' ×' + q + ' → ' + to); A.save(); A.closeDialog(); A.toast('교체를 접수했습니다 — ' + code + ' / ' + rt); A.rerender(); }); }
      });
    }
    A.onMount(function (root) { root.querySelectorAll('[data-sel]').forEach(function (b) { b.addEventListener('click', function () { A._recvSel = b.dataset.sel; location.hash = '#/receiving'; A.rerender(); }); }); });
    return { title: '입고·교체출고', html: A.head('입고·교체출고', { fav: 'receiving' }) +
      '<div class="tabs mt24" role="tablist"><a role="tab" href="#/receiving" aria-selected="' + (tab === 'in') + '">입고 <span class="cnt">' + waits.length + '</span></a><a role="tab" href="#/receiving?tab=swap" aria-selected="' + (tab === 'swap') + '">교체 접수 <span class="cnt">' + swaps.length + '</span></a></div>' +
      '<div class="split mt24"><section><h2 class="h2">도착 대기 <span class="muted" style="font-weight:500">' + waits.length + '건</span></h2><ul class="list mt16">' + waits.map(function (w) { return '<li><button type="button" data-sel="' + w.id + '"' + (tab === 'in' && sel === w ? ' aria-current="true"' : '') + '><span class="badge ' + (w.type === 'ret' ? 'warn' : 'pos') + '">' + (w.type === 'ret' ? '회수' : '구매') + '</span><span class="grow"><span class="l1" style="display:block">' + esc(w.t) + '</span><span class="l2">' + esc(w.s) + '</span></span></button></li>'; }).join('') + '</ul></section><section>' + (right || '<p class="desc">도착 대기 건이 없습니다.</p>') + '</section></div>' };
  };

  // ---------- 구매 ----------
  P.purchases = function () {
    var S = st(), m = A.maps(), cost = A.canCost();
    var sg = S.shortages.filter(function (x) { return x.status === 'open' && A.inScope(m.S[x.site].branch); });
    var vendorOf = function (code) { var c = m.M[code].cat; return c[2] === '파티션' || c[2] === '캐비닛' ? 'V-05' : c[0] === '사무가구' ? 'V-01' : c[0] === 'OA기기' ? 'V-02' : c[0] === '냉난방기' ? 'V-03' : 'V-04'; };
    var pos = S.purchases.filter(function (p) { return A.inScope(p.branch); }).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    A.onMount(function (root) {
      root.addEventListener('click', function (e) {
        if (e.target.closest('[data-bulk]')) {
          var ids = [].slice.call(root.querySelectorAll('[data-sg]:checked')).map(function (x) { return x.dataset.sg; });
          if (!ids.length) { A.toast('부족분을 하나 이상 고르세요', 'err'); return; }
          var by = {}; ids.forEach(function (id) { var x = S.shortages.filter(function (s) { return s.id === id; })[0], v = vendorOf(x.model); by[v] = by[v] || []; by[v].push(x); });
          var made = [];
          Object.keys(by).forEach(function (v) { var code = 'PO-2612-' + RD.pad(S.seq.purchase++, 3), lines = {}; by[v].forEach(function (x) { var md = m.M[x.model], q = Math.ceil(x.qty / md.pack) * md.pack; lines[x.model] = (lines[x.model] || 0) + q; x.status = 'ordered'; x.po = code; }); S.purchases.push({ code: code, vendor: v, date: RD.TODAY, lines: Object.keys(lines).map(function (k) { return { model: k, qty: lines[k], cost: m.M[k].cost }; }), status: 'ordered', branch: 'HQ', by: S.session.userId, eta: RD.addDays(RD.TODAY, 7), receivedAt: '' }); var amt = 0; Object.keys(lines).forEach(function (k) { amt += lines[k] * m.M[k].cost; }); S.expenses.push({ code: 'EX-2612-' + RD.pad(S.expenses.length + 1, 3), kind: '구매', vendor: v, month: '2026-12', date: RD.TODAY, amount: amt, branch: 'HQ', owner: S.session.userId, payments: [], site: null, ref: code, memo: Object.keys(lines).map(function (k) { return k + ' ×' + lines[k]; }).join(', ') }); made.push(code); });
          A.audit('구매', made.join(', '), '부족분 모아서 구매', '-', ids.length + '건'); A.save(); A.toast(made.join(', ') + ' 구매를 등록했습니다'); A.rerender(); return;
        }
        var c = e.target.closest('[data-pcancel]'); if (c) { var p = S.purchases.filter(function (x) { return x.code === c.dataset.pcancel; })[0]; A.confirm(p.code + ' 구매를 취소할까요?', '구매처에 취소 요청이 가고 지출 행이 함께 지워집니다.', '구매 취소', function () { p.status = 'canceled'; S.expenses = S.expenses.filter(function (x) { return x.ref !== p.code; }); S.shortages.forEach(function (x) { if (x.po === p.code) { x.status = 'open'; delete x.po; } }); A.audit('구매', p.code, '상태', '발주', '취소'); A.save(); A.toast('구매를 취소했습니다'); A.rerender(); }, true); return; }
        var ed = e.target.closest('[data-pedit]'); if (ed) { poDialog(S.purchases.filter(function (x) { return x.code === ed.dataset.pedit; })[0]); return; }
        if (e.target.closest('[data-newpo]')) poDialog(null);
      });
    });
    function poDialog(p) {
      var l = p ? p.lines[0] : { model: 'CH-MSH-02', qty: 10 };
      A.dialog('<h2 class="dt" id="dlg-t">' + (p ? p.code + ' 수정' : '구매 등록') + '</h2><div class="mt24" style="display:grid;gap:16px"><div class="seg" role="group" aria-label="구분"><button type="button" aria-pressed="true" data-pk="model">모델</button><button type="button" aria-pressed="false" data-pk="part">구성품</button></div><label style="font-weight:500" id="po-ml">모델<select class="select mt8" id="po-m">' + S.models.filter(function (x) { return x.grade === 'N'; }).map(function (x) { return '<option' + (x.code === l.model ? ' selected' : '') + '>' + x.code + '</option>'; }).join('') + '</select></label><label style="font-weight:500" id="po-pl" hidden>구성품<input class="input mt8" id="po-p" value="메시 의자 바퀴(5개 1세트)"></label><label style="font-weight:500">수량<input class="input mt8" id="po-q" type="number" min="1" value="' + l.qty + '"></label></div><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>저장</button></div>', {
        mount: function (d) {
          var kind = 'model';
          d.querySelectorAll('[data-pk]').forEach(function (b) { b.addEventListener('click', function () { kind = b.dataset.pk; d.querySelectorAll('[data-pk]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); d.querySelector('#po-ml').hidden = kind !== 'model'; d.querySelector('#po-pl').hidden = kind === 'model'; }); });
          d.querySelector('[data-ok]').addEventListener('click', function () {
            var q = parseInt(d.querySelector('#po-q').value, 10) || 0, md = kind === 'model' ? m.M[d.querySelector('#po-m').value] : null;
            if (md && q % md.pack) { A.toast(md.cat[2] + '는 ' + md.pack + '개 단위입니다', 'err'); return; }
            if (p) { var old = p.lines[0].qty; p.lines[0].qty = q; A.audit('구매', p.code, '수량', old, q); }
            else { var code = 'PO-2612-' + RD.pad(S.seq.purchase++, 3); S.purchases.push({ code: code, vendor: md ? vendorOf(md.code) : 'V-01', date: RD.TODAY, lines: [md ? { model: md.code, qty: q, cost: md.cost } : { model: 'CH-MSH-02', part: d.querySelector('#po-p').value, qty: q, cost: 12000 }], status: 'ordered', branch: S.session.role === 'branch' ? S.session.branch : 'HQ', by: S.session.userId, eta: RD.addDays(RD.TODAY, 7), receivedAt: '' }); A.audit('구매', code, '등록', '-', (md ? md.code : '구성품') + ' ×' + q); }
            A.save(); A.closeDialog(); A.toast('구매를 저장했습니다'); A.rerender();
          });
        }
      });
    }
    return { title: '구매', html: A.head('구매', { fav: 'purchases', actions: '<button type="button" class="btn" data-ui="btn-primary" data-newpo>' + ic('plus') + '구매 등록</button>' }) +
      '<div class="sec-head mt32"><h2 class="h2" data-ui="section-title">부족분 <span class="muted" style="font-weight:500">' + sg.length + '건</span></h2><button type="button" class="btn sec" data-bulk>' + ic('cart') + '모아서 구매</button></div><p class="desc">재고 예약 때 가용보다 많이 잡힌 수량입니다. 골라서 구매처별로 한 번에 발주합니다(포장 단위로 올림).</p><div class="mt16">' + A.table('shortage', [
        { label: '<span class="sr">선택</span>', cell: function (x) { return '<input type="checkbox" class="chk" data-sg="' + x.id + '" aria-label="' + esc(x.model) + ' 선택" checked>'; } },
        { label: '모델', cell: function (x) { return '<span class="cell-img">' + A.thumb(x.model, m.M) + esc(x.model) + '</span>'; } }, { label: '품명', cell: function (x) { return esc(m.M[x.model].name); } },
        { label: '부족 수량', cls: 'r', cell: function (x) { return A.badge('부족 ' + x.qty, 'neg', 'warn'); } }, { label: '관련 현장', cell: function (x) { return A.site(x.site); } }, { label: '견적', cell: function (x) { return A.link('#/quotes/' + x.quote, x.quote); } }, { label: '발생일', cls: 'dim', cell: function (x) { return x.date; } }, { label: '구매처', cell: function (x) { return esc(m.V[vendorOf(x.model)].name); } }], sg, { main: true, nopage: true, count: false, empty: '부족분이 없습니다' }) + '</div>' +
      '<h2 class="h2 mt48">구매 내역</h2><div class="mt16">' + A.table('po', [
        { label: '구매번호', cell: function (p) { return esc(p.code); } }, { label: '구매처', cell: function (p) { return esc(m.V[p.vendor].name); } },
        { label: '품목', cls: 'ell', cell: function (p) { return esc(p.lines.map(function (l) { return (l.part || l.model) + ' ×' + l.qty; }).join(', ')); } },
        { label: '금액(원)', cls: 'r', hide: !cost, cell: function (p) { var s = 0; p.lines.forEach(function (l) { s += l.cost * l.qty; }); return num(s); } },
        { label: '발주일', cls: 'dim', cell: function (p) { return p.date; } }, { label: '입고', cls: 'dim', cell: function (p) { return p.receivedAt || p.eta + ' 예정'; } },
        { label: '상태', cell: function (p) { return p.status === 'received' ? A.badge('입고 완료', 'pos', 'ok') : p.status === 'canceled' ? A.badge('취소', '') : A.badge('발주', 'info'); } },
        { label: '<span class="sr">동작</span>', cls: 'r', cell: function (p) { return p.status === 'ordered' ? '<span class="act"><button type="button" class="btn plain" data-pedit="' + p.code + '">수정</button><button type="button" class="btn danger" data-pcancel="' + p.code + '">취소</button></span>' : ''; } }], pos, { main: false }) + '</div>' };
  };

  // ---------- 모델·카테고리 ----------
  P.models = function (r) {
    if (r.param) return modelDetail(r);
    var S = st(), m = A.maps(), stock = RD.stock(S, A.branchScope());
    var catSel = r.qs.cat || '', q = (A._modelQ || '').toLowerCase(), sort = A._modelSort || 'code';
    var tree = {}; RD.CATS.forEach(function (c) { tree[c[0]] = tree[c[0]] || {}; tree[c[0]][c[1]] = tree[c[0]][c[1]] || []; tree[c[0]][c[1]].push(c[2]); });
    var list = S.models.filter(function (x) { return (!catSel || x.cat.indexOf(catSel) >= 0) && (!q || (x.code + x.name).toLowerCase().indexOf(q) >= 0); });
    list.sort(function (a, b) { return sort === 'avail' ? stock[a.code].available - stock[b.code].available : a.code < b.code ? -1 : 1; });
    var treeHtml = '<ul class="list"><li><a href="#/models"' + (!catSel ? ' aria-current="true"' : '') + '><span class="grow l1">전체</span><span class="muted">' + S.models.length + '</span></a></li>' + Object.keys(tree).map(function (big) {
      var cnt = S.models.filter(function (x) { return x.cat[0] === big; }).length;
      return '<li><a href="#/models?cat=' + encodeURIComponent(big) + '"' + (catSel === big ? ' aria-current="true"' : '') + '><span class="grow l1">' + esc(big) + '</span><span class="muted">' + cnt + '</span></a></li>' + Object.keys(tree[big]).map(function (mid) {
        return '<li><a href="#/models?cat=' + encodeURIComponent(mid) + '" style="padding-left:24px;min-height:44px"' + (catSel === mid ? ' aria-current="true"' : '') + '><span class="grow" style="font-size:14px">' + esc(mid) + '</span><span class="muted" style="font-size:12px">' + tree[big][mid].map(esc).join('·') + '</span></a></li>';
      }).join('');
    }).join('') + '</ul>';
    A.onMount(function (root) {
      var inp = root.querySelector('#md-q'); inp.addEventListener('change', function () { A._modelQ = inp.value; A.rerender(); });
      root.querySelector('#md-sort').addEventListener('change', function (e) { A._modelSort = e.target.value; A.rerender(); });
      root.addEventListener('click', function (e) {
        if (e.target.closest('[data-addm]')) addModel();
        if (e.target.closest('[data-xls]')) xlsDialog();
      });
    });
    function addModel() {
      A.dialog('<h2 class="dt" id="dlg-t">모델 추가</h2><p class="dd">분류와 규격을 넣으면 모델코드와 단가가 규칙대로 정해집니다.</p><div class="mt24" style="display:grid;gap:16px"><label style="font-weight:500">분류(소)<select class="select mt8" id="am-c">' + RD.CATS.map(function (c) { return '<option>' + esc(c[2]) + '</option>'; }).join('') + '</select></label><label style="font-weight:500">규격 값<input class="input mt8" id="am-v" type="number" value="200"></label><p id="am-prev" class="muted"></p></div><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>저장</button></div>', {
        mount: function (d) {
          function prev() { var small = d.querySelector('#am-c').value, base = S.models.filter(function (x) { return x.cat[2] === small && x.grade === 'N'; })[0], v = parseFloat(d.querySelector('#am-v').value) || 0; var code = base.code.replace(/[\d]+$/, String(v).replace('.', '')).replace(/-\d+D$/, '-' + v + 'D'); var rent = RD.r100(v * base.unitVal + base.add); d.querySelector('#am-prev').textContent = '모델코드 ' + code + ' · 월 렌탈료 ' + won(rent) + ' (규격 ' + v + ' × ' + num(base.unitVal) + (base.add ? ' + ' + num(base.add) : '') + ')'; return { code: code, base: base, v: v, rent: rent }; }
          d.querySelector('#am-c').addEventListener('change', prev); d.querySelector('#am-v').addEventListener('input', prev); prev();
          d.querySelector('[data-ok]').addEventListener('click', function () { var x = prev(); if (m.M[x.code]) { A.toast('이미 있는 모델코드입니다', 'err'); return; } var lump = RD.r1000(x.rent * 24 * 0.9); S.models.push({ code: x.code, name: x.base.cat[2] + ' ' + x.v, cat: x.base.cat, spec: x.base.spec.replace(/[\d,.]+/, num(x.v)), specVal: x.v, unitVal: x.base.unitVal, add: x.base.add, pack: x.base.pack, img: x.base.img, grade: 'N', base: x.code, rent: x.rent, lump: lump, cost: RD.r1000(lump * 0.6) }); A.audit('모델', x.code, '등록', '-', '신규'); A.save(); A.closeDialog(); A.toast(x.code + ' 모델을 추가했습니다'); A.rerender(); });
        }
      });
    }
    function xlsDialog() {
      A.dialog('<h2 class="dt" id="dlg-t">품목·자산 엑셀 업로드</h2><p class="dd">「품목_자산_202612.xlsx」를 읽은 결과입니다.</p><div class="mt16">' + A.table('xls', [{ label: '시트', cell: function (x) { return x[0]; } }, { label: '읽은 행', cls: 'r', cell: function (x) { return x[1]; } }, { label: '반영', cell: function (x) { return x[2]; } }], [['품목', 3, '기존 모델 단가 확인(변경 없음)'], ['자산', 12, 'PO-2612-006 MN-27 6개 중복 → 건너뜀, 6개 입고 대기로 등록']], { main: false, nopage: true, count: false }) + '</div><div class="da"><button type="button" class="btn sec" data-close>닫기</button><button type="button" class="btn" data-ok>반영</button></div>', { mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { A.closeDialog(); A.toast('엑셀 업로드 결과를 반영했습니다'); }); } });
    }
    return { title: '모델·카테고리', html: A.head('모델·카테고리', { fav: 'models' }) +
      '<div class="row mt16"><div class="search grow" style="max-width:420px">' + ic('search') + '<input class="input" id="md-q" data-ui="input" placeholder="모델코드·품명 검색" value="' + esc(A._modelQ || '') + '"></div><select class="select" id="md-sort" style="width:160px" aria-label="정렬"><option value="code"' + (sort === 'code' ? ' selected' : '') + '>코드순</option><option value="avail"' + (sort === 'avail' ? ' selected' : '') + '>가용 적은 순</option></select><span class="grow"></span><button type="button" class="btn sec" data-xls>' + ic('upload') + '엑셀 업로드</button><button type="button" class="btn" data-ui="btn-primary" data-addm>' + ic('plus') + '모델 추가</button></div>' +
      '<div class="split s260 mt32"><nav aria-label="분류">' + treeHtml + '</nav><ul class="ilist">' + list.map(function (x) { var s = stock[x.code], moq = x.pack * 5; return '<li><img class="thumb" data-ui="thumb" src="assets/img/' + x.img + '.webp" alt=""><div class="grow"><div class="t"><a href="#/models/' + x.code + '">' + esc(x.name) + '</a></div><div class="m">' + esc(x.code + ' · ' + x.spec + ' · ' + x.cat.join(' › ') + ' · 포장 ' + x.pack + '개') + '</div><div class="m2">가용 ' + s.available + ' / 전체 ' + s.total + ' · 월 렌탈료 ' + won(x.rent) + '</div></div><div class="end">' + (x.grade !== 'N' ? A.badge(x.grade === 'U' ? '중고' : '감가', '') : '') + (s.available < moq ? A.badge('가용 부족', 'neg', 'warn') : A.badge('정상', 'pos')) + '<a class="iconbtn" href="#/models/' + x.code + '" aria-label="' + esc(x.code) + ' 상세">' + ic('dots') + '</a></div></li>'; }).join('') + '</ul></div>' };
  };
  var SETS = { '일반 책상': ['상판', '철제 다리 2', '케이블 트레이'], '메시 의자': ['좌판', '등판', '팔걸이 2', '바퀴 5'], '고급 의자': ['좌판', '등판', '헤드레스트', '팔걸이 2', '바퀴 5'], '복합기': ['본체', '급지대 2단', '토너 4색'], '스탠드 냉난방기': ['실내기', '실외기', '배관 5m'], '노트북': ['본체', '어댑터', '가방'] };
  function modelDetail(r) {
    var S = st(), m = A.maps(), x = m.M[r.param];
    if (!x) return { title: '모델', html: A.head('모델', { back: ['#/models', '모델·카테고리'] }) + '<p class="desc mt16">모델이 없습니다.</p>' };
    var s = RD.stock(S, A.branchScope())[x.code];
    return { title: x.code, html: '<a class="back" href="#/models">' + ic('chevL', 's16') + '모델·카테고리</a><div class="row mt16" style="gap:24px;align-items:center;flex-wrap:nowrap"><img class="thumb" data-ui="thumb" src="assets/img/' + x.img + '.webp" alt="" style="width:128px;height:85px;border-radius:8px;object-fit:cover"><div class="grow"><div class="row"><h1 class="h1" data-ui="page-title">' + esc(x.name) + '</h1>' + (x.grade !== 'N' ? A.badge(x.grade === 'U' ? '중고' : '감가', '') : A.badge('신품', 'pos')) + '</div><div class="meta mt4"><span><b>' + x.code + '</b></span><span>' + esc(x.cat.join(' › ')) + '</span><span>' + esc(x.spec) + '</span></div></div><a class="btn sec" href="#/stock?model=' + x.code + '">재고현황에서 보기</a><a class="btn" data-ui="btn-primary" href="#/purchases">구매 등록</a></div>' +
      '<div class="stats c3 mt40"><div class="stat"><hr class="hr"><div class="stat-label">가용</div><div class="stat-value" data-ui="stat-value">' + s.available + '개</div><div class="stat-foot">전체 ' + s.total + '개 · MOQ ' + x.pack * 5 + '</div></div><div class="stat"><hr class="hr"><div class="stat-label">렌탈 중</div><div class="stat-value" data-ui="stat-value">' + (s.rented + s.retplan) + '개</div><div class="stat-foot">회수예정 ' + s.retplan + '개 포함</div></div><div class="stat"><hr class="hr"><div class="stat-label">월 렌탈료</div><div class="stat-value" data-ui="stat-value">' + won(x.rent) + '</div><div class="stat-foot">일시납 ' + won(x.lump) + '</div></div></div>' +
      '<h2 class="h2 mt56" data-ui="section-title">모델 정보</h2><dl class="dl mt16"><dt data-ui="dl-term">단가 규칙</dt><dd>' + (x.grade === 'N' ? '규격 ' + x.specVal + ' × ' + num(x.unitVal) + '원' + (x.add ? ' + ' + num(x.add) + '원' : '') : '신품(' + x.base + ') × ' + (x.grade === 'U' ? '0.8' : '0.65')) + '</dd><dt data-ui="dl-term">포장·최소 단위</dt><dd>' + x.pack + '개</dd><dt data-ui="dl-term">SET 구성품</dt><dd>' + esc((SETS[x.cat[2]] || ['본체']).join(' · ')) + '</dd>' + (A.canCost() ? '<dt data-ui="dl-term">원가(취득가)</dt><dd>' + won(x.cost) + ' · 월 감가 ' + won(Math.round(x.cost / 36)) + '</dd>' : '') + '<dt data-ui="dl-term">구매처</dt><dd>' + esc(S.vendors.filter(function (v) { return v.items.indexOf(x.cat[2].replace(' 냉난방기', '').replace('일반 ', '')) >= 0; }).map(function (v) { return v.name; }).join(', ') || '-') + '</dd></dl>' };
  }

  // ---------- 검품·검수 ----------
  P.inspections = function (r) {
    var S = st(), m = A.maps();
    var rets = []; S.inspections.forEach(function (i) { if (A.inScope(i.branch) && rets.indexOf(i.ret) < 0) rets.push(i.ret); });
    rets.sort().reverse();
    var pendRet = rets.filter(function (rc) { return S.inspections.some(function (i) { return i.ret === rc && !i.result; }); })[0];
    var sel = r.qs.ret || A._inspRet || pendRet || rets[0];
    var rows = S.inspections.filter(function (i) { return i.ret === sel; });
    var draft = A._inspDraft = A._inspDraft && A._inspDraft.ret === sel ? A._inspDraft : { ret: sel, v: {} };
    var RES = ['정상', '중고', '감가', '고장', '폐기'];
    A.onMount(function (root) {
      root.querySelectorAll('[data-ret]').forEach(function (b) { b.addEventListener('click', function () { A._inspRet = b.dataset.ret; A.rerender(); }); });
      root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-res]'); if (b) { var p = b.dataset.res.split('|'); draft.v[p[0]] = draft.v[p[0]] || {}; draft.v[p[0]].result = p[1]; A.rerender(); return; }
        var ph = e.target.closest('[data-photo]'); if (ph) { draft.v[ph.dataset.photo] = draft.v[ph.dataset.photo] || {}; draft.v[ph.dataset.photo].photo = 'photo-inspection-scuff'; A.toast('검수 사진을 첨부했습니다'); A.rerender(); return; }
        if (e.target.closest('[data-allok]')) { rows.forEach(function (i) { if (!i.result) { draft.v[i.code] = draft.v[i.code] || {}; draft.v[i.code].result = draft.v[i.code].result || '정상'; } }); A.rerender(); return; }
        if (e.target.closest('[data-isave]')) save(root);
        var un = e.target.closest('[data-undo]'); if (un) { var it = S.inspections.filter(function (i) { return i.code === un.dataset.undo; })[0]; A.confirm('검수를 취소할까요?', it.asset + ' 결과(' + it.result + ')를 지우고 검수 대기로 돌립니다.', '검수 취소', function () { var a = S.assets.filter(function (x) { return x.code === it.asset; })[0]; if (a && a.status === 'avail') a.status = 'inspect'; A.audit('검품·검수', it.asset, '결과', it.result, '검수 취소'); it.result = null; A.save(); A.toast('검수를 취소했습니다'); A.rerender(); }, true); }
      });
      root.querySelectorAll('[data-fault]').forEach(function (c) { c.addEventListener('change', function () { draft.v[c.dataset.fault] = draft.v[c.dataset.fault] || {}; draft.v[c.dataset.fault].fault = c.checked; }); });
    });
    function save(root) {
      var n = 0;
      rows.forEach(function (i) {
        var dv = draft.v[i.code]; if (!dv || !dv.result || i.result) return;
        var a = S.assets.filter(function (x) { return x.code === i.asset; })[0]; if (!a) return;
        i.result = dv.result; i.date = RD.TODAY; i.by = S.session.userId; i.photo = dv.photo || i.photo; i.fault = !!dv.fault; n++;
        a.hist.push([RD.TODAY, '검수', dv.result]);
        if (dv.result === '정상') a.status = 'avail';
        if (dv.result === '중고' || dv.result === '감가') { var nm = i.model + (dv.result === '중고' ? '-U' : '-D'); if (m.M[nm]) { var old = a.code, cnt = S.assets.filter(function (x) { return x.model === nm; }).length + 1; a.code = nm + '-' + RD.pad(cnt + 100, 4); a.model = nm; a.hist.push([RD.TODAY, '모델코드 변경', old + ' → ' + a.code + ' (' + dv.result + ')']); i.asset = a.code; } a.status = 'avail'; }
        if (dv.result === '고장') { a.status = 'repair'; S.repairs.push({ code: 'RP-2612-' + RD.pad(S.seq.repair++, 3), asset: a.code, model: a.model, site: null, branch: a.branch, date: RD.TODAY, tech: null, status: '접수', cost: 0, visit: false, symptom: '회수 검수 고장', doneDate: '' }); }
        if (dv.result === '폐기') { a.status = 'disposed'; S.disposals.push({ code: 'DP-2612-' + RD.pad(S.seq.disposal++, 3), asset: a.code, model: a.model, kind: '폐기', date: RD.TODAY, branch: a.branch, reason: '회수 검수 폐기', amount: 0, cost: m.M[a.model].cost, penalty: 0, site: null }); }
        if (dv.fault) { var ret = S.returns.filter(function (x) { return x.code === i.ret; })[0], c = m.K[ret.contract], pen = Math.round(m.M[i.model].cost * 0.3); S.billing.push({ code: 'BL-' + c.code + '-F' + RD.pad(S.billing.length, 3), contract: c.code, round: 0, month: '2026-12', date: RD.TODAY, amount: pen, status: 'confirmed', kind: 'penalty', payments: [], invoice: null, note: i.asset + ' 고객 과실 변상금' }); }
        A.audit('검품·검수', i.asset, '결과', '-', dv.result + (dv.fault ? ' · 고객 과실' : ''));
      });
      if (!n) { A.toast('결과를 고른 자산이 없습니다', 'err'); return; }
      A._inspDraft = null; A.save(); A.toast(n + '개 검수 결과를 저장했습니다'); A.rerender();
    }
    return { title: '검품·검수', html: A.head('검품·검수', { fav: 'inspections' }) +
      '<div class="row mt24" style="justify-content:space-between"><div class="seg" role="group" aria-label="회수 건">' + rets.map(function (rc) { var pend = S.inspections.filter(function (i) { return i.ret === rc && !i.result; }).length; return '<button type="button" data-ret="' + rc + '" aria-pressed="' + (rc === sel) + '">' + rc + (pend ? ' <span class="cnt">대기 ' + pend + '</span>' : '') + '</button>'; }).join('') + '</div></div>' +
      '<p class="desc mt8">' + esc(sel) + ' · 회수 신품을 중고·감가로 바꾸면 모델코드가 바뀌고, 고객 과실은 변상금 매출로 등록됩니다. 수량이 많은 건은 행을 나눠 일부만 먼저 검수할 수 있습니다.</p>' +
      '<div class="mt16">' + A.table('insp', [
        { label: '자산코드', cell: function (i) { return A.link('#/assets?code=' + i.asset, i.asset); } }, { label: '모델', cell: function (i) { return esc(i.model); } },
        { label: '결과', cell: function (i) { if (i.result) return A.badge(i.result, i.result === '정상' ? 'pos' : i.result === '고장' || i.result === '폐기' ? 'neg' : 'warn', i.result === '정상' ? 'ok' : null); var cur = (draft.v[i.code] || {}).result; return '<div class="seg sm" role="group" aria-label="' + esc(i.asset) + ' 결과">' + RES.map(function (x) { return '<button type="button" data-res="' + i.code + '|' + x + '" aria-pressed="' + (cur === x) + '">' + x + '</button>'; }).join('') + '</div>'; } },
        { label: '사진', cell: function (i) { var p = i.photo || (draft.v[i.code] || {}).photo; return p ? '<img class="photo" src="assets/img/' + p + '.webp" alt="검수 사진">' : (!i.result && i.model.indexOf('CH-MSH-02') === 0 ? '<button type="button" class="btn plain" data-photo="' + i.code + '">' + ic('plus') + '사진</button>' : '<span class="dim">사진 없음</span>'); } },
        { label: '고객 과실', cell: function (i) { return i.result ? (i.fault ? A.badge('과실', 'neg') : '<span class="dim">-</span>') : '<input type="checkbox" class="chk" data-fault="' + i.code + '" aria-label="고객 과실"' + ((draft.v[i.code] || {}).fault ? ' checked' : '') + '>'; } },
        { label: '메모', cls: 'ell', cell: function (i) { return '<span class="dim">' + esc(i.note || '-') + '</span>'; } },
        { label: '<span class="sr">동작</span>', cls: 'r', cell: function (i) { return i.result === '정상' ? '<button type="button" class="btn plain" data-undo="' + i.code + '">검수 취소</button>' : ''; } }], rows, { nopage: true, count: false }) + '</div>' +
      (rows.some(function (i) { return !i.result; }) ? '<div class="form-actions mt24"><button type="button" class="btn sec" data-allok>남은 자산 일괄 정상</button><button type="button" class="btn" data-ui="btn-primary" data-isave>검수 저장</button></div>' : '') };
  };

  // ---------- 고장·수리 ----------
  P.repairs = function () {
    var S = st(), m = A.maps(), cols = ['접수', '기사 배정', '수리 중', '완료'];
    var list = S.repairs.filter(function (x) { return A.inScope(x.branch); });
    A.onMount(function (root) {
      root.addEventListener('click', function (e) {
        var b = e.target.closest('[data-rp]'); if (b) { repairDialog(S.repairs.filter(function (x) { return x.code === b.dataset.rp; })[0]); return; }
        if (e.target.closest('[data-newrp]')) newRepair();
      });
    });
    function repairDialog(x) {
      var next = { '접수': '기사 배정', '기사 배정': '수리 중', '수리 중': '완료' }[x.status];
      var techs = RD.USERS.filter(function (u) { return u.role === 'tech' || u.role === 'logistics'; });
      A.dialog('<h2 class="dt" id="dlg-t">' + esc(x.code) + ' · ' + esc(x.model) + '</h2><p class="dd">' + esc(x.symptom) + '</p><dl class="dl narrow mt24"><dt>자산</dt><dd>' + esc(x.asset) + '</dd><dt>위치</dt><dd>' + (x.site ? esc(m.S[x.site].name) + ' (방문 수리)' : '창고') + '</dd><dt>접수일</dt><dd>' + x.date + '</dd><dt>상태</dt><dd>' + esc(x.status) + (x.tech ? ' · ' + esc(A.uname(x.tech)) : '') + '</dd>' + (x.cost ? '<dt>수리비</dt><dd>' + won(x.cost) + ' (지출 연결)</dd>' : '') + '</dl>' +
        (next === '기사 배정' ? '<label class="mt16" style="display:block;font-weight:500">' + (x.visit ? '방문 수리 기사' : '수리 담당') + '<select class="select mt8" id="rp-t">' + techs.map(function (u) { return '<option value="' + u.id + '">' + esc(u.name + ' · ' + RD.ROLE_NAME[u.role]) + '</option>'; }).join('') + '</select></label>' : '') +
        (next === '완료' ? '<label class="mt16" style="display:block;font-weight:500">수리비(원)<input class="input mt8" id="rp-c" inputmode="numeric" value="45,000"></label>' : '') +
        '<div class="da"><button type="button" class="btn sec" data-close>닫기</button>' + (next ? '<button type="button" class="btn" data-ok>' + next + '(으)로</button>' : '') + '</div>', {
        mount: function (d) { var ok = d.querySelector('[data-ok]'); if (ok) ok.addEventListener('click', function () {
          var prev = x.status; x.status = next;
          if (next === '기사 배정') x.tech = d.querySelector('#rp-t').value;
          if (next === '완료') { x.cost = parseInt(d.querySelector('#rp-c').value.replace(/[^\d]/g, ''), 10) || 0; x.doneDate = RD.TODAY; var a = S.assets.filter(function (y) { return y.code === x.asset; })[0]; if (a && a.status === 'repair') a.status = 'avail'; if (a) a.hist.push([RD.TODAY, '수리 완료', x.code]); S.expenses.push({ code: 'EX-2612-' + RD.pad(S.expenses.length + 1, 3), kind: '수리', vendor: m.M[x.model].cat[0] === '냉난방기' ? 'V-03' : 'V-02', month: '2026-12', date: RD.TODAY, amount: x.cost, branch: x.branch, owner: S.session.userId, payments: [], site: x.site, ref: x.code, memo: x.model + ' ' + x.symptom }); }
          A.audit('고장·수리', x.code, '상태', prev, next); A.save(); A.closeDialog(); A.toast(x.code + ' — ' + next + (next === '완료' ? ' · 지출에 수리비 행을 만들었습니다' : '')); A.rerender();
        }); }
      });
    }
    function newRepair() {
      A.dialog('<h2 class="dt" id="dlg-t">고장 접수</h2><div class="mt24" style="display:grid;gap:16px"><label style="font-weight:500">자산코드<input class="input mt8" id="nr-a" value="CH-MSH-02-0011"></label><label style="font-weight:500">증상<input class="input mt8" id="nr-s" value="높이 조절 레버 고장"></label><label class="chkline"><input type="checkbox" class="chk" id="nr-v">방문 수리(현장)</label></div><p class="errmsg" id="nr-err" hidden></p><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>접수</button></div>', {
        mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { var a = A.asset(d.querySelector('#nr-a').value); if (!a) { var e = d.querySelector('#nr-err'); e.hidden = false; e.innerHTML = ic('warn', 's16') + '등록되지 않은 자산코드입니다.'; return; } var code = 'RP-2612-' + RD.pad(S.seq.repair++, 3); S.repairs.push({ code: code, asset: a.code, model: a.model, site: a.site, branch: a.branch, date: RD.TODAY, tech: null, status: '접수', cost: 0, visit: d.querySelector('#nr-v').checked || !!a.site, symptom: d.querySelector('#nr-s').value, doneDate: '' }); if (a.status === 'avail') a.status = 'repair'; a.hist.push([RD.TODAY, '고장 접수', code]); A.audit('고장·수리', code, '상태', '-', '접수'); A.save(); A.closeDialog(); A.toast(code + ' 고장을 접수했습니다'); A.rerender(); }); }
      });
    }
    return { title: '고장·수리', html: A.head('고장·수리', { fav: 'repairs', actions: '<button type="button" class="btn" data-ui="btn-primary" data-newrp>' + ic('plus') + '고장 접수</button>' }) + '<p class="desc mt8">행을 누르면 다음 단계로 넘깁니다. 수리 완료 때 넣은 수리비는 지출(수리)로 연결됩니다.</p>' +
      '<div class="board mt24" data-ui="table">' + cols.map(function (c) { var l = list.filter(function (x) { return x.status === c; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }); return '<section><div class="col-h"><h2 class="h2" data-ui="section-title">' + c + ' <span class="muted" style="font-weight:500">' + l.length + '</span></h2></div>' + l.map(function (x) { return '<button type="button" class="card-row" data-rp="' + x.code + '"><div class="row" style="justify-content:space-between"><span class="t">' + esc(x.model) + '</span><span class="s">' + x.date.slice(5) + '</span></div><div class="s">' + esc(x.code + ' · ' + x.symptom) + '</div><div class="s">' + (x.site ? esc(m.S[x.site].name) + ' · 방문' : '창고') + (x.tech ? ' · ' + esc(A.uname(x.tech)) : '') + (x.cost ? ' · ' + won(x.cost) : '') + '</div></button>'; }).join('') + '</section>'; }).join('') + '</div>' };
  };

  // ---------- 매각·폐기 ----------
  P.disposals = function (r) {
    var S = st(), m = A.maps(), list = S.disposals.filter(function (x) { return A.inScope(x.branch); }).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var sel = list.filter(function (x) { return x.code === (r.qs.id || A._dispSel); })[0] || list[0];
    var KB = { '매각': 'info', '폐기': '', '망실': 'warn', '분실': 'neg' };
    A.onMount(function (root) {
      root.addEventListener('click', function (e) {
        var row = e.target.closest('[data-dsel]'); if (row) { A._dispSel = row.dataset.dsel; A.rerender(); return; }
        if (e.target.closest('[data-newd]')) newDisp();
        var dc = e.target.closest('[data-ddoc]'); if (dc) A.doc(dc.dataset.ddoc === 'q' ? '매각 견적서' : '판매 계약서', '<div class="doc"><h3>' + (dc.dataset.ddoc === 'q' ? '매 각 견 적 서' : '판 매 계 약 서') + '</h3><p>' + esc(sel.code + ' · ' + sel.asset + ' · ' + m.M[sel.model].name) + '</p><p>매각 금액 ' + won(sel.amount) + ' (부가세 별도)</p></div>');
      });
    });
    function newDisp() {
      A.dialog('<h2 class="dt" id="dlg-t">매각·폐기 등록</h2><div class="mt24" style="display:grid;gap:16px"><label style="font-weight:500">자산코드<input class="input mt8" id="nd-a" value="SD-20-0004"></label><div class="seg" role="group" aria-label="구분">' + ['매각', '폐기', '망실', '분실'].map(function (k, i) { return '<button type="button" data-dk="' + k + '" aria-pressed="' + (i === 3) + '">' + k + '</button>'; }).join('') + '</div><label style="font-weight:500">매각 금액(원, 매각일 때)<input class="input mt8" id="nd-m" inputmode="numeric" value="0"></label><label style="font-weight:500">사유<input class="input mt8" id="nd-r" value="현장 이전 중 분실"></label></div><p class="errmsg" id="nd-err" hidden></p><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>등록</button></div>', {
        mount: function (d) {
          var kind = '분실';
          d.querySelectorAll('[data-dk]').forEach(function (b) { b.addEventListener('click', function () { kind = b.dataset.dk; d.querySelectorAll('[data-dk]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }); });
          d.querySelector('[data-ok]').addEventListener('click', function () {
            var a = A.asset(d.querySelector('#nd-a').value); if (a && a.status === 'disposed') a = null;
            if (!a) { var e = d.querySelector('#nd-err'); e.hidden = false; e.innerHTML = ic('warn', 's16') + '등록되지 않았거나 이미 처리된 자산입니다.'; return; }
            var code = 'DP-2612-' + RD.pad(S.seq.disposal++, 3), amt = parseInt(d.querySelector('#nd-m').value.replace(/[^\d]/g, ''), 10) || 0;
            S.disposals.push({ code: code, asset: a.code, model: a.model, kind: kind, date: RD.TODAY, branch: a.branch, reason: d.querySelector('#nd-r').value, amount: kind === '매각' ? amt : 0, cost: m.M[a.model].cost, penalty: 0, site: a.site });
            a.status = 'disposed'; a.hist.push([RD.TODAY, kind, code]);
            if (kind === '매각') S.billing.push({ code: 'BL-SALE-' + code.slice(3), contract: null, sale: code, branch: a.branch, round: 0, month: '2026-12', date: RD.TODAY, amount: amt, status: 'confirmed', kind: 'sale', payments: [], invoice: null, note: a.model + ' 중고 매각' });
            A.audit('매각·폐기', code, '구분', '-', kind); A._dispSel = code; A.save(); A.closeDialog(); A.toast(code + ' 등록 — ' + (kind === '매각' ? '매출에 매각 행 연결' : '메인 자산 손실에 반영')); A.rerender();
          });
        }
      });
    }
    var linked = sel && sel.kind === '매각' ? S.billing.filter(function (b) { return b.sale === sel.code; })[0] : null;
    return { title: '매각·폐기', html: A.head('매각·폐기', { fav: 'disposals', actions: '<button type="button" class="btn" data-ui="btn-primary" data-newd>' + ic('plus') + '등록</button>' }) +
      '<div class="split wide-l mt32"><section>' + A.table('disp', [
        { label: '구분', cell: function (x) { return A.badge(x.kind, KB[x.kind]); } }, { label: '자산', cell: function (x) { return '<button type="button" class="lk plain" data-dsel="' + x.code + '">' + esc(x.asset) + '</button>'; } },
        { label: '사유', cls: 'ell', cell: function (x) { return esc(x.reason); } }, { label: '금액(원)', cls: 'r', cell: function (x) { return x.kind === '매각' ? num(x.amount) : (A.canCost() ? '<span class="dim">원가 ' + num(x.cost) + '</span>' : '-'); } }, { label: '날짜', cls: 'dim', cell: function (x) { return x.date; } }], list, { rowAttrs: function (x) { return 'class="click' + (x === sel ? ' sel' : '') + '"'; } }) + '</section>' +
      (sel ? '<section><h2 class="h2" data-ui="section-title">' + esc(sel.code) + ' ' + A.badge(sel.kind, KB[sel.kind]) + '</h2><dl class="dl narrow mt16"><dt data-ui="dl-term">자산</dt><dd>' + A.link('#/assets?code=' + sel.asset, sel.asset) + '</dd><dt data-ui="dl-term">모델</dt><dd>' + esc(m.M[sel.model].name) + '</dd><dt data-ui="dl-term">지점</dt><dd>' + esc(A.bname(sel.branch)) + '</dd><dt data-ui="dl-term">날짜</dt><dd>' + sel.date + '</dd><dt data-ui="dl-term">사유</dt><dd>' + esc(sel.reason) + '</dd>' + (sel.site ? '<dt data-ui="dl-term">현장</dt><dd>' + A.site(sel.site) + '</dd>' : '') + (sel.kind === '매각' ? '<dt data-ui="dl-term">매각 금액</dt><dd>' + won(sel.amount) + '</dd><dt data-ui="dl-term">매출 연결</dt><dd>' + (linked ? esc(linked.code) : '-') + '</dd>' : '') + (sel.penalty ? '<dt data-ui="dl-term">변상금</dt><dd>' + won(sel.penalty) + '</dd>' : '') + (A.canCost() ? '<dt data-ui="dl-term">원가</dt><dd>' + won(sel.cost) + '</dd>' : '') + '</dl>' + (sel.kind === '매각' ? '<div class="row mt24"><button type="button" class="btn sec" data-ddoc="q">' + ic('print') + '매각 견적서</button><button type="button" class="btn sec" data-ddoc="c">' + ic('print') + '판매 계약서</button></div>' : '') + '</section>' : '') + '</div>' };
  };

  // ---------- 자산관리 ----------
  P.assets = function (r) {
    // 기본 자산: 보이는 범위(지점) 안에서 이력이 가장 긴 회수·검수 자산(중고 전환 자산 우선)
    var S = st(), m = A.maps(), mine = A.assets(function (x) { return x.status !== 'disposed'; });
    var score = function (x) { return (x.model === 'CH-MSH-02-U' ? 50 : 0) + (x.hist.some(function (h) { return h[1] === '모델코드 변경'; }) ? 100 : 0) + (x.hist.some(function (h) { return h[1] === '검수'; }) ? 10 : 0) + x.hist.length; };
    var defA = mine.slice().sort(function (p, q) { return score(q) - score(p); })[0], defU = defA ? defA.code : '';
    var code = (r.qs.code || (A._assetCode && A.asset(A._assetCode) ? A._assetCode : '') || defU).toUpperCase();
    var a = A.asset(code);
    var STN = { avail: '가용', reserved: '예약', planned: '계약예정', rented: '렌탈', retplan: '회수예정', repair: '불용 · 수리', inspect: '불용 · 검수 대기', disposed: '매각·폐기', sold: '판매' };
    var timeline = '';
    if (a) { var days = {}; RD.histOf(S, a).slice().reverse().forEach(function (h) { (days[h[0]] = days[h[0]] || []).push(h); }); timeline = Object.keys(days).map(function (d) { return '<div class="datehead">' + RD.md(d) + '</div><ul class="list">' + days[d].map(function (h) { return '<li><div class="li" style="cursor:default"><span class="badge">' + esc(h[1]) + '</span><span class="grow">' + esc(h[2]) + '</span></div></li>'; }).join('') + '</ul>'; }).join(''); }
    var recent = S.audit.filter(function (x) { return x.area === '검품·검수' || x.area === '자산'; }).slice(0, 5);
    A.onMount(function (root) {
      var f = root.querySelector('#as-form'); f.addEventListener('submit', function (e) { e.preventDefault(); A._assetCode = f.q.value.trim(); location.hash = '#/assets?code=' + encodeURIComponent(A._assetCode); });
      var b = root.querySelector('[data-mc]'); if (b) b.addEventListener('click', function () {
        var fam = S.models.filter(function (x) { return x.base === m.M[a.model].base && x.code !== a.model; });
        A.dialog('<h2 class="dt" id="dlg-t">모델코드 변경</h2><p class="dd">' + esc(a.code) + ' · 신품·중고·감가 사이에서 바꾸면 자산코드가 새로 붙고 이력이 남습니다.</p><label class="mt24" style="display:block;font-weight:500">바꿀 모델<select class="select mt8" id="mc-to">' + (fam.length ? fam.map(function (x) { return '<option value="' + x.code + '">' + esc(x.code + ' · ' + x.name) + '</option>'; }).join('') : '<option value="">바꿀 수 있는 등급 모델이 없습니다</option>') + '</select></label><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok' + (fam.length ? '' : ' disabled') + '>변경</button></div>', {
          mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { var to = d.querySelector('#mc-to').value, old = a.code, n = S.assets.filter(function (x) { return x.model === to; }).length + 1; a.code = to + '-' + RD.pad(n + 100, 4); a.model = to; a.hist.push([RD.TODAY, '모델코드 변경', old + ' → ' + a.code]); A.audit('자산', old, '모델코드', old, a.code); A._assetCode = a.code; A.save(); A.closeDialog(); A.toast('모델코드를 바꿨습니다 — ' + a.code); location.hash = '#/assets?code=' + a.code; }); }
        });
      });
    });
    return { title: '자산관리', html: A.head('자산관리', { fav: 'assets' }) +
      '<form id="as-form" class="mt32" style="max-width:640px;margin-left:auto;margin-right:auto"><label style="display:block;font-weight:600;text-align:center">자산코드로 찾기</label><div class="row mt12" style="flex-wrap:nowrap"><div class="search grow">' + ic('qr') + '<input class="input" name="q" data-ui="input" value="' + esc(a ? a.code : code) + '" placeholder="예: CH-MSH-02-0001" style="min-height:48px;font-size:16px"></div><button class="btn" data-ui="btn-primary" type="submit" style="min-height:48px">찾기</button></div></form>' +
      (a ? '<div class="split half mt40"><section><div class="sec-head"><h2 class="h2" data-ui="section-title">' + esc(a.code) + '</h2><button type="button" class="btn sec" data-mc>모델코드 변경</button></div><dl class="dl narrow mt16"><dt data-ui="dl-term">모델</dt><dd><span class="cell-img">' + A.thumb(a.model, m.M) + esc(a.model + ' · ' + m.M[a.model].name) + '</span></dd><dt data-ui="dl-term">상태</dt><dd>' + A.badge(STN[a.status] || a.status, a.status === 'avail' ? 'pos' : a.status === 'rented' ? '' : 'warn') + '</dd><dt data-ui="dl-term">지점</dt><dd>' + esc(A.bname(a.branch)) + '</dd><dt data-ui="dl-term">현장</dt><dd>' + (a.site ? A.site(a.site) + ' ' + esc(m.S[a.site].name) : '창고') + '</dd><dt data-ui="dl-term">입고일</dt><dd>' + a.inDate + '</dd>' + (A.canCost() ? '<dt data-ui="dl-term">원가</dt><dd>' + won(m.M[a.model].cost) + '</dd>' : '') + '<dt data-ui="dl-term">QR</dt><dd>' + A.qrSvg(a.code) + '</dd></dl></section><section><h2 class="h2">이력</h2>' + timeline + '</section></div>' : '<p class="desc mt24" style="text-align:center">‘' + esc(code) + '’ 자산이 없습니다. 자산코드를 다시 확인하세요.</p>') +
      '<h2 class="h2 mt48">최근 모델코드·상태 변경</h2><div class="mt16">' + A.table('as-recent', [{ label: '시각', cls: 'dim', cell: function (x) { return x.at; } }, { label: '대상', cell: function (x) { return esc(x.target); } }, { label: '항목', cell: function (x) { return esc(x.field); } }, { label: '이전 → 바꾼 값', cell: function (x) { return esc(x.from + ' → ' + x.to); } }, { label: '처리자', cell: function (x) { return esc(A.uname(x.by)); } }], recent, { main: false, nopage: true, count: false }) + '</div>' };
  };

  // ---------- 재고조사 ----------
  P.stocktakes = function (r) {
    var S = st(), m = A.maps(), list = S.stocktakes.filter(function (x) { return A.inScope(x.branch); }).slice().reverse();
    var sel = list.filter(function (x) { return x.code === (r.qs.id || A._stkSel); })[0] || list.filter(function (x) { return x.status === 'progress'; })[0] || list[0];
    var book = 0, counted = 0; sel.lines.forEach(function (l) { book += l.book; counted += l.counted; });
    A.onMount(function (root) {
      root.querySelectorAll('[data-stk]').forEach(function (b) { b.addEventListener('click', function () { A._stkSel = b.dataset.stk; A.rerender(); }); });
      var fin = root.querySelector('[data-stkdone]'); if (fin) fin.addEventListener('click', function () { A.confirm('재고조사를 마칠까요?', '장부와 실물 차이(' + (counted - book) + '개)가 확정되고 차이 행은 조정 대상으로 남습니다.', '조사 완료', function () { sel.status = 'done'; A.audit('재고조사', sel.code, '상태', '진행 중', '완료'); A.save(); A.toast(sel.code + ' 재고조사를 마쳤습니다'); A.rerender(); }); });
      root.querySelector('[data-newstk]').addEventListener('click', function () {
        A.dialog('<h2 class="dt" id="dlg-t">조사 계획 만들기</h2><div class="mt24" style="display:grid;gap:16px"><label style="font-weight:500">지점<select class="select mt8" id="ns-b">' + RD.BRANCHES.filter(function (b) { return A.inScope(b.id); }).map(function (b) { return '<option value="' + b.id + '">' + esc(b.name) + '</option>'; }).join('') + '</select></label><label style="font-weight:500">조사일<input class="input mt8" type="date" id="ns-d" value="' + RD.addDays(RD.TODAY, 2) + '"></label><p class="muted">대상: 그 지점 창고에 있는 모든 모델(장부 수량 자동)</p></div><div class="da"><button type="button" class="btn sec" data-close>취소</button><button type="button" class="btn" data-ok>계획 만들기</button></div>', {
          mount: function (d) { d.querySelector('[data-ok]').addEventListener('click', function () { var b = d.querySelector('#ns-b').value, code = 'STK-2612-' + RD.pad(S.seq.stocktake++, 2), st2 = RD.stock(S, b); var lines = S.models.filter(function (x) { return st2[x.code].available + st2[x.code].unusable > 0; }).slice(0, 8).map(function (x) { return { model: x.code, book: st2[x.code].available + st2[x.code].unusable, counted: 0, scanned: [] }; }); S.stocktakes.push({ code: code, branch: b, date: d.querySelector('#ns-d').value, status: 'progress', by: S.session.userId, lines: lines }); A._stkSel = code; A.audit('재고조사', code, '계획', '-', A.bname(b)); A.save(); A.closeDialog(); A.toast(code + ' 계획을 만들었습니다 — 현장 앱 재고조사 모드로 실사'); A.rerender(); }); }
        });
      });
    });
    return { title: '재고조사', html: A.head('재고조사', { fav: 'stocktakes', actions: '<button type="button" class="btn" data-ui="btn-primary" data-newstk>' + ic('plus') + '조사 계획</button>' }) +
      '<div class="split mt32"><section><h2 class="h2">조사 계획</h2><ul class="list mt16">' + list.map(function (x) { var b = 0, c = 0; x.lines.forEach(function (l) { b += l.book; c += l.counted; }); return '<li><button type="button" data-stk="' + x.code + '"' + (x === sel ? ' aria-current="true"' : '') + '><span class="grow"><span class="l1" style="display:block">' + esc(x.code + ' · ' + A.bname(x.branch)) + '</span><span class="l2">' + x.date + ' · 실사 ' + c + ' / ' + b + '</span></span>' + (x.status === 'done' ? A.badge('완료', 'pos', 'ok') : A.badge('진행 중', 'info')) + '</button></li>'; }).join('') + '</ul></section>' +
      '<section><div class="sec-head"><h2 class="h2" data-ui="section-title">' + esc(sel.code + ' · ' + A.bname(sel.branch)) + '</h2>' + (sel.status === 'progress' ? '<button type="button" class="btn sec" data-stkdone>조사 완료</button>' : '') + '</div>' +
      '<div class="row mt16" style="flex-wrap:nowrap"><span class="muted" style="white-space:nowrap">실사 ' + counted + ' / ' + book + '</span><div class="prog grow"><i style="width:' + Math.min(100, counted / (book || 1) * 100).toFixed(1) + '%"></i></div></div>' +
      '<div class="mt16">' + A.table('stk', [
        { label: '모델', cell: function (l) { return '<span class="cell-img">' + A.thumb(l.model, m.M) + esc(l.model) + '</span>'; } }, { label: '품명', cls: 'ell', cell: function (l) { return esc(m.M[l.model].name); } },
        { label: '장부', cls: 'r', cell: function (l) { return l.book; } }, { label: '실물', cls: 'r', cell: function (l) { return l.counted; } },
        { label: '차이', cls: 'r', cell: function (l) { var d = l.counted - l.book; if (sel.status === 'progress' && d < 0) return A.badge('남음 ' + (-d), ''); return d === 0 ? A.badge('일치', 'pos', 'ok') : A.badge((d > 0 ? '+' : '−') + Math.abs(d), d > 0 ? 'info' : 'neg', 'warn'); } }], sel.lines, { nopage: true, count: false }) + '</div>' +
      (sel.status === 'progress' ? '<p class="desc mt16">현장 앱 [스캔] → 재고조사 모드로 자산 QR을 찍으면 실물 수량이 바로 올라갑니다.</p>' : '') + '</section></div>' };
  };

  // ---------- 판매량 조회 ----------
  P['sales-volume'] = function () {
    var S = st(), m = A.maps(), unit = A._svUnit || 'week';
    var outs = []; S.shipments.forEach(function (s) { if (s.status !== 'done' || !A.inScope(s.branch)) return; var c = m.K[s.contract]; s.lines.forEach(function (l) { outs.push({ date: s.date, model: l.model, qty: l.qty, sale: c.pay === 'lump' }); }); });
    S.disposals.forEach(function (d) { if (d.kind === '매각' && A.inScope(d.branch)) outs.push({ date: d.date, model: d.model, qty: 1, sale: true }); });
    var buckets = [];
    if (unit === 'day') for (var i = 13; i >= 0; i--) { var d = RD.addDays(RD.TODAY, -i); buckets.push({ k: d, f: function (x, dd) { return x.date === dd; }.bind(null), a: d }); }
    else if (unit === 'week') for (var w = 11; w >= 0; w--) { var e = RD.addDays(RD.TODAY, -w * 7), s0 = RD.addDays(e, -6); buckets.push({ k: s0, a: [s0, e] }); }
    else for (var mo = 11; mo >= 0; mo--) { var mm = RD.addMonths('2026-12-01', -mo).slice(0, 7); buckets.push({ k: mm, a: mm }); }
    buckets.forEach(function (b) { b.rent = 0; b.sale = 0; outs.forEach(function (x) { var hit = unit === 'day' ? x.date === b.a : unit === 'week' ? x.date >= b.a[0] && x.date <= b.a[1] : x.date.slice(0, 7) === b.a; if (hit) b[x.sale ? 'sale' : 'rent'] += x.qty; }); });
    var max = Math.max.apply(null, buckets.map(function (b) { return b.rent + b.sale; })) || 1;
    var cat = {}; outs.forEach(function (x) { if (x.date < '2026-01-01') return; var k = m.M[x.model].cat[1]; cat[k] = cat[k] || { rent: 0, sale: 0, big: m.M[x.model].cat[0] }; cat[k][x.sale ? 'sale' : 'rent'] += x.qty; });
    var days = RD.diffDays(RD.TODAY, '2026-01-01') + 1;
    A.onMount(function (root) { root.querySelectorAll('[data-sv]').forEach(function (b) { b.addEventListener('click', function () { A._svUnit = b.dataset.sv; A.rerender(); }); }); });
    var uLabel = { day: '일', week: '주', month: '월' }[unit];
    return { title: '판매량 조회', html: A.head('판매량 조회', { fav: 'sales-volume' }) +
      '<div class="row mt24" style="justify-content:space-between"><div class="seg" role="group" aria-label="평균 단위">' + [['day', '일'], ['week', '주'], ['month', '월']].map(function (u) { return '<button type="button" data-sv="' + u[0] + '" aria-pressed="' + (unit === u[0]) + '">' + u[1] + '</button>'; }).join('') + '</div><span class="legend"><span><i style="background:#3f3f46"></i>렌탈 출고</span><span><i style="background:#a1a1aa"></i>판매</span></span></div>' +
      '<h2 class="h2 mt24" data-ui="section-title">' + uLabel + '별 출고 수량 (최근 ' + buckets.length + uLabel + ')</h2><div class="bars mt16" style="height:200px">' + buckets.map(function (b) { return '<div class="bc"><div class="pair" style="flex-direction:column;justify-content:flex-end;align-items:center;gap:2px"><div class="b" style="width:60%;max-width:28px;background:#a1a1aa;border-radius:4px 4px 0 0;height:' + (b.sale / max * 100).toFixed(1) + '%" title="판매 ' + b.sale + '개"></div><div class="b one" style="height:' + (b.rent / max * 100).toFixed(1) + '%;border-radius:' + (b.sale ? '0' : '4px 4px 0 0') + '" title="렌탈 ' + b.rent + '개"></div></div></div>'; }).join('') + '</div><div class="bars-x">' + buckets.map(function (b) { return '<span>' + b.k + '<br><b style="color:var(--text);font-weight:500">' + (b.rent + b.sale) + '</b></span>'; }).join('') + '</div>' +
      '<h2 class="h2 mt48">분류별 평균 (2026년, ' + days + '일 기준)</h2><div class="mt16">' + A.table('sv', [{ label: '대분류', cls: 'dim', cell: function (x) { return esc(x[1].big); } }, { label: '중분류', cell: function (x) { return esc(x[0]); } }, { label: '렌탈 출고 누계', cls: 'r', cell: function (x) { return num(x[1].rent); } }, { label: '판매 누계', cls: 'r', cell: function (x) { return num(x[1].sale); } }, { label: '일평균', cls: 'r', cell: function (x) { var v = ((x[1].rent + x[1].sale) / days).toFixed(2); return unit === 'day' ? '<b>' + v + '</b>' : v; } }, { label: '주평균', cls: 'r', cell: function (x) { var v = ((x[1].rent + x[1].sale) / days * 7).toFixed(1); return unit === 'week' ? '<b>' + v + '</b>' : v; } }, { label: '월평균', cls: 'r', cell: function (x) { var v = ((x[1].rent + x[1].sale) / 12).toFixed(1); return unit === 'month' ? '<b>' + v + '</b>' : v; } }], Object.keys(cat).map(function (k) { return [k, cat[k]]; }), { nopage: true, count: false }) + '</div>' };
  };

  // ---------- 원가표·단가표 ----------
  P['price-tables'] = function () {
    var S = st(), m = A.maps(), basis = A._ptDate || RD.TODAY, t = RD.tableFor(basis);
    var rows = S.models.slice();
    var val = RD.stockValue(S);
    A.onMount(function (root) {
      root.querySelector('#pt-d').addEventListener('change', function (e) { A._ptDate = e.target.value; A.rerender(); });
      root.querySelectorAll('[data-pt]').forEach(function (b) { b.addEventListener('click', function () { A._ptDate = b.dataset.pt; A.rerender(); }); });
      root.querySelector('[data-close-m]').addEventListener('click', function () { var done = S.closings.some(function (c) { return c.month === '2026-12'; }); if (done) { A.toast('2026년 12월은 이미 마감했습니다', 'err'); return; } A.confirm('2026년 12월을 마감할까요?', '월말 재고자산 ' + won(val) + '이 저장되고 12월 단가·원가가 잠깁니다.', '월 마감 저장', function () { S.closings.push({ month: '2026-12', value: val, at: RD.TODAY + ' ' + A.clock(), by: S.session.userId }); A.audit('월 마감', '2026-12', '상태', '열림', '마감'); A.save(); A.toast('2026년 12월 마감을 저장했습니다'); A.rerender(); }); });
      root.querySelector('[data-ptx]').addEventListener('click', function () { A.dialog('<h2 class="dt" id="dlg-t">단가표 엑셀 업로드</h2><p class="dd">「단가표_2027-01-01.xlsx」를 읽었습니다: 모델 27건, 바뀐 단가 0건. 적용일 2027-01-01로 저장하면 기준일 조회에 나타납니다.</p><div class="da"><button type="button" class="btn sec" data-close>닫기</button></div>'); });
    });
    return { title: '원가표·단가표', html: A.head('원가표·단가표', { fav: 'price-tables', actions: '<button type="button" class="btn sec" data-ptx>' + ic('upload') + '엑셀 업로드</button>' }) +
      '<div class="split mt32"><section><h2 class="h2">적용일 이력</h2><ul class="list mt16">' + RD.PRICE_TABLES.slice().reverse().map(function (p) { return '<li><button type="button" data-pt="' + p.date + '"' + (p === t ? ' aria-current="true"' : '') + '><span class="grow"><span class="l1" style="display:block">' + p.date + ' 적용</span><span class="l2">' + esc(p.note) + ' · 기준 단위당 값 × ' + p.k + '</span></span>' + (p === RD.tableFor(RD.TODAY) ? A.badge('현재', 'pos') : '') + '</button></li>'; }).join('') + '</ul></section>' +
      '<section><div class="sec-head"><h2 class="h2" data-ui="section-title">기준일 단가</h2><label class="row" style="gap:8px;font-size:14px">기준일<input class="input" type="date" id="pt-d" data-ui="input" value="' + basis + '" style="width:170px"></label></div><p class="desc">' + basis + ' 기준 → ' + t.date + ' 판 적용</p><div class="mt16">' + A.table('pt', [
        { label: '모델', cell: function (x) { return esc(x.code); } }, { label: '규격', cls: 'dim', cell: function (x) { return esc(x.spec); } },
        { label: '월 렌탈료(원)', cls: 'r', cell: function (x) { return num(RD.tablePrice(x, t.k)); } }, { label: '일시납가(원)', cls: 'r', cell: function (x) { return num(RD.r1000(RD.tablePrice(x, t.k) * 24 * 0.9)); } },
        { label: '원가(원)', cls: 'r', cell: function (x) { return num(x.cost); } }, { label: '월 감가(원)', cls: 'r', cell: function (x) { return num(Math.round(x.cost / 36)); } }], rows) + '</div>' +
      '<div class="sec-head mt48"><h2 class="h2">월 마감</h2><button type="button" class="btn" data-ui="btn-primary" data-close-m>월 마감 저장</button></div><dl class="dl narrow mt16"><dt data-ui="dl-term">2026-12 월말 재고자산</dt><dd>' + won(val) + ' <span class="muted">(보유 자산 원가 × 0.7, 감가 반영)</span></dd>' + S.closings.slice().reverse().map(function (c) { return '<dt data-ui="dl-term">' + c.month + ' 마감</dt><dd>' + won(c.value) + ' · ' + esc(c.at) + ' · ' + esc(A.uname(c.by)) + '</dd>'; }).join('') + '</dl></section></div>' };
  };
})();
