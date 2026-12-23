/* 온새미 ERP — 배차 코스 */
(function (root) {
  'use strict';
  var App = root.App, V = App.views, e = App.esc, I = App.icon;
  function S() { return App.S; }

  /* 지점: 사이드바·홈의 지점 전환(S().branch)과 같은 값. 전체 지점이면 두 지점을 함께 본다 */
  function inBr(br, regionId) { var r = App.region(regionId); var b = r ? r.branch : '인천'; return !br || br === '전체' || b === br; }
  App.branchVehicles = function (br) { return S().vehicles.filter(function (v) { return inBr(br, v.region); }); };
  App.dispatchOrders = function (date, br) {
    return S().orders.filter(function (o) { var c = App.cust(o.customer); return o.delivery === date && c && inBr(br, c.region); });
  };
  App.runDispatch = function (date) {
    var s = S(); var orders = App.dispatchOrders(date);
    var formal = orders.filter(function (o) { return o.kind === '정식'; });
    var routes = {}, unassigned = [];
    s.vehicles.forEach(function (v) { routes[v.id] = []; });
    s.regions.forEach(function (r) {
      var os = formal.filter(function (o) { return App.cust(o.customer).region === r.id; }).sort(function (a, b) { return a.customer.localeCompare(b.customer); });
      var vs = s.vehicles.filter(function (v) { return v.region === r.id; });
      if (!vs.length) { unassigned = unassigned.concat(os.map(function (o) { return o.id; })); return; }
      var total = os.reduce(function (a, o) { return a + App.amount(o); }, 0); var target = total / vs.length;
      var j = 0, load = 0;
      os.forEach(function (o) {
        var amt = App.amount(o);
        if (j < vs.length - 1 && load > 0 && (load + amt > App.limitOf(vs[j]) || load + amt / 2 > target)) { j++; load = 0; }
        routes[vs[j].id].push(o.id); load += amt;
      });
    });
    s.dispatch = { date: date, state: 'draft', routes: routes, unassigned: unassigned, lastMove: null, runAt: App.now() };
    s.orders.forEach(function (o) { if (o.delivery === date && o.kind === '정식' && o.status !== '배송 완료') o.status = '배차 대기'; });
    App.save();
  };
  App.routeLoad = function (vid) { var d = S().dispatch; return (d.routes[vid] || []).reduce(function (a, oid) { return a + App.amount(App.order(oid)); }, 0); };
  /* 지난주 같은 요일 = 차량 운행 기록(배송 완료 주문)에서 — 차량 상세와 같은 값 */
  function lastWeek(v, date) { var r = App.runOn(v.id, App.addDays(date, -7)); return r ? r.stops : 0; }

  function loadBar(v, amt) {
    var lim = App.limitOf(v); var over = amt > lim; var pct = Math.min(100, Math.round(amt / lim * 100));
    return '<div class="vh-load"><div class="bar' + (over ? ' over' : '') + '" role="img" aria-label="적재 ' + pct + '%"><i style="width:' + pct + '%"></i></div><span class="lt">' + App.won(amt) + ' / ' + App.won(lim) + '</span></div>';
  }
  function vTags(v, amt, n) {
    var d = S().dispatch; var lm = d.lastMove; var just = lm && (lm.from === v.id || lm.to === v.id);
    var over = amt > App.limitOf(v);
    return App.plainBadge(v.type) + (over ? App.badge('warn', '한도 초과') : '') + '<span class="just" data-just>' + (just ? '방금 이동' : '') + '</span>';
  }
  function stopRows(v, ids, confirmed, compact) {
    return ids.map(function (oid, i) {
      var o = App.order(oid); var c = App.cust(o.customer);
      return '<tr data-testid="stop" data-order="' + oid + '"><td class="r" style="width:48px">' + (i + 1) + '</td><td><a class="tlink" href="#/orders/' + oid + '">' + e(c.name) + '</a></td><td class="muted hide-sm">' + e(c.address) + '</td>' + (compact ? '' : '<td class="tnum muted hide-sm">' + oid + '</td>') + '<td class="r">' + App.won(App.amount(o)) + '</td>' +
        '<td class="r btncell"><button type="button" class="btn btn-outline" data-testid="stop-move" data-act="stop-move" data-order="' + oid + '" data-from="' + v.id + '"' + (confirmed ? ' disabled aria-disabled="true" title="확정 취소 후 옮길 수 있습니다"' : '') + ' aria-label="' + e(c.name) + ' 다른 차량으로 이동">이동</button></td></tr>';
    }).join('');
  }
  function stopTable(v, ids, confirmed, compact) {
    return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th class="r">순번</th><th>거래처</th><th class="hide-sm">주소</th>' + (compact ? '' : '<th class="hide-sm">주문번호</th>') + '<th class="r">주문 금액</th><th class="r"><span class="sr-only">이동</span></th></tr></thead><tbody>' + stopRows(v, ids, confirmed, compact) + '</tbody></table></div>';
  }
  function excludedSection(date, br) {
    var ex = App.dispatchOrders(date, br).filter(function (o) { return o.kind !== '정식'; });
    var pk = ex.filter(function (o) { return o.kind === '픽업'; }).length;
    return '<h2 class="h2" id="excluded-h" tabindex="-1" style="margin-top:56px">배차 제외 · 픽업 ' + pk + '건 · 퀵 ' + (ex.length - pk) + '건</h2><p class="text small" style="margin-top:4px">정식 발주가 아닌 주문은 코스에 넣지 않습니다.</p>' +
      (ex.length ? '' : '<p class="text" style="margin-top:16px">이 지점에는 픽업·퀵 요청이 없습니다.</p>') + (!ex.length ? '' : '<div class="tbl-wrap" style="margin-top:16px"><table class="tbl"><thead><tr><th>주문번호</th><th>거래처</th><th>구분</th><th>요청</th><th class="r">금액</th></tr></thead><tbody>' +
      ex.map(function (o) { var c = App.cust(o.customer); return '<tr data-testid="excluded-order"><td><a class="tlink" href="#/orders/' + o.id + '">' + o.id + '</a></td><td>' + e(c.name) + '</td><td>' + App.badge('neutral', o.kind + ' · 제외') + '</td><td class="muted">' + e(o.memo) + '</td><td class="r">' + App.won(App.amount(o)) + '</td></tr>'; }).join('') + '</tbody></table></div>');
  }

  V.dispatch = function (q) {
    var s = S(); var d = s.dispatch; var date = q.date || (d ? d.date : '2026.12.24');
    var has = d && d.date === date; var confirmed = has && d.state === 'confirmed';
    var br = s.branch || '전체'; var bvs = App.branchVehicles(br);
    var orders = App.dispatchOrders(date, br); var formal = orders.filter(function (o) { return o.kind === '정식'; });
    var stateBadge = '<span data-testid="dispatch-status" data-state="' + (confirmed ? 'confirmed' : has ? 'draft' : 'none') + '">' + (confirmed ? App.badge('ok', '배차 확정') : has ? App.badge('neutral', '확정 전 · 수정 중') : App.badge('neutral', '배차 전')) + '</span>';
    var actions = '<div class="ph-actions">' + App.sel('branch', [['전체', '전체 지점'], ['인천', '인천 본사'], ['경상', '경상 지사']], br, ' id="disp-branch" data-act="branch" aria-label="지점 선택"') + App.sel('date', [['2026.12.24', '2026.12.24 (목)'], ['2026.12.26', '2026.12.26 (토)']], date, ' id="disp-date" data-act="disp-date" aria-label="배송일"') +
      (confirmed ? '' : '<button type="button" class="btn btn-outline" data-testid="dispatch-run" data-act="dispatch-run"' + (formal.length ? '' : ' disabled aria-disabled="true"') + '>' + I('route', 'ico-16') + (has ? '다시 자동 배차' : '자동 배차') + '</button>') +
      (confirmed ? '<button type="button" class="btn btn-outline" data-testid="dispatch-unconfirm" data-act="dispatch-unconfirm">확정 취소</button>' : '<button type="button" class="btn btn-solid" data-testid="dispatch-confirm" data-act="dispatch-confirm"' + (has ? '' : ' disabled aria-disabled="true"') + '>배차 확정</button>') + '</div>';
    var head = '<div class="ph"><div><div class="dh-title"><h1 class="h1">배차 코스</h1>' + stateBadge + '</div><p class="text" style="margin-top:4px">' + App.dated(date) + ' 배송 · ' + App.addDays(date, -1).slice(5) + ' ' + App.CUTOFF + ' 주문 마감분' + (has ? ' · 자동 배차 ' + d.runAt.slice(11) : '') + ' · 권역 기준 · 1대당 금액 한도 ' + App.won(s.settings.loadLimit) + (s.settings.typeAdjust ? '(하이탑 ' + App.won(s.settings.loadLimit + s.settings.hiTopExtra) + ')' : '') + '</p></div>' + actions + '</div>';
    if (!formal.length) return head + '<div style="margin-top:40px">' + App.empty('이 날짜에 배송할 정식 주문이 아직 없습니다', '토요일 주문은 금요일 저녁에 마감됩니다. 판매·주문에서 주문을 넣으면 여기서 배차할 수 있습니다.', '<a class="btn btn-outline" href="#/orders">판매·주문으로</a>') + '</div>';
    if (!has) return head + '<div style="margin-top:40px">' + App.empty('아직 배차하지 않았습니다', '정식 주문 ' + formal.length + '건을 권역별 차량 ' + bvs.length + '대에 나눕니다. 픽업·퀵 ' + (orders.length - formal.length) + '건은 빼고 짭니다.', '<button type="button" class="btn btn-solid" data-act="dispatch-run">' + I('route', 'ico-16') + '자동 배차</button>') + '</div>' + excludedSection(date, br);

    var used = bvs.filter(function (v) { return (d.routes[v.id] || []).length; });
    var stops = used.reduce(function (a, v) { return a + d.routes[v.id].length; }, 0);
    var total = used.reduce(function (a, v) { return a + App.routeLoad(v.id); }, 0);
    var overN = bvs.filter(function (v) { return App.routeLoad(v.id) > App.limitOf(v); }).length;
    var outN = 0; used.forEach(function (x) { d.routes[x.id].forEach(function (oid) { if (App.cust(App.order(oid).customer).region !== x.region) outN++; }); });
    var lwDate = App.addDays(date, -7); var lw = bvs.reduce(function (a, v) { return a + lastWeek(v, date); }, 0);
    var assignedIds = {}; Object.keys(d.routes).forEach(function (k) { d.routes[k].forEach(function (id) { assignedIds[id] = 1; }); });
    var late = formal.filter(function (o) { return !assignedIds[o.id] && d.unassigned.indexOf(o.id) < 0; });
    var unN = d.unassigned.filter(function (id) { return formal.some(function (o) { return o.id === id; }); }).length;
    var stats = '<div class="stats" style="margin-top:32px">' +
      '<div class="stat"><div class="stat-t">운행 차량</div><div class="stat-v">' + used.length + '대</div><div class="stat-s">' + App.plainBadge('하이탑 ' + used.filter(function (v) { return v.type === '하이탑'; }).length) + App.plainBadge('정탑 ' + used.filter(function (v) { return v.type === '정탑'; }).length) + '</div></div>' +
      '<div class="stat"><div class="stat-t">정차</div><div class="stat-v">' + stops + '곳</div><div class="stat-s"><span class="muted">지난주 ' + App.dow(lwDate) + '요일(' + lwDate.slice(5) + ') ' + lw + '곳 대비 ' + (stops - lw >= 0 ? '+' : '') + (stops - lw) + '곳 · 권역 이탈 ' + outN + '건</span></div></div>' +
      '<div class="stat"><div class="stat-t">총 적재 금액</div><div class="stat-v">' + App.won(total) + '</div><div class="stat-s">' + (overN ? App.badge('warn', '한도 초과 ' + overN + '대') : App.badge('ok', '모든 차량 한도 안')) + '</div></div>' +
      '<div class="stat"><button type="button" class="stat-link stat-btn" data-testid="stat-excluded" data-act="scroll-to" data-target="excluded-h"><div class="stat-t">배차 제외</div><div class="stat-v">' + (orders.length - formal.length) + '건</div><div class="stat-s"><span class="muted">픽업·퀵 요청 · 목록 보기</span></div></button></div></div>' +
      (late.length ? '<div class="warnbox" style="margin-top:24px">' + I('excl') + '<div>배차한 뒤 들어온 주문 ' + late.length + '건이 코스에 없습니다. <button type="button" class="btn btn-outline" data-act="dispatch-run" style="margin-left:8px">다시 자동 배차</button></div></div>' : '') +
      (unN ? '<div class="warnbox" style="margin-top:24px">' + I('excl') + '<div>담당 차량이 없는 권역의 주문 ' + unN + '건이 있습니다. 차량 메뉴에서 그 권역 차량을 추가하세요.</div></div>' : '');

    var regions = s.regions.filter(function (r) { return bvs.some(function (x) { return x.region === r.id; }); });
    var sel = App._selVeh && App.veh(App._selVeh) && bvs.indexOf(App.veh(App._selVeh)) >= 0 ? App.veh(App._selVeh) : used[0] || bvs[0];
    var ids = d.routes[sel.id] || []; var amt = App.routeLoad(sel.id); var dr = App.staffOf(sel.driver);
    function vbtn(x) {
      var a = App.routeLoad(x.id); var n = (d.routes[x.id] || []).length; var over = a > App.limitOf(x);
      return '<button type="button" class="opt vopt" data-testid="vehicle-route" data-over-limit="' + over + '" data-act="veh-pick" data-id="' + x.id + '" aria-pressed="' + (x === sel) + '" aria-controls="veh-detail"><span class="vopt-1"><span><span class="o-t">' + e(x.plate) + '</span> <span class="o-s">' + x.type + ' · ' + n + '곳</span></span><span class="tnum small">' + App.won(a) + '</span></span><span class="vopt-2"><span class="bar' + (over ? ' over' : '') + '"><i style="width:' + Math.min(100, Math.round(a / App.limitOf(x) * 100)) + '%"></i></span>' + (over ? App.badge('warn', '한도 초과') : '') + '<span class="just" data-just>' + (d.lastMove && (d.lastMove.from === x.id || d.lastMove.to === x.id) ? '방금 이동' : '') + '</span></span></button>';
    }
    return head + stats +
      '<div class="twocol" style="margin-top:48px"><div><h2 class="h2">차량 ' + bvs.length + '대</h2>' +
      regions.map(function (r) { var vs = bvs.filter(function (x) { return x.region === r.id; }); return '<h3 class="vgroup">' + e(r.name) + ' <span class="muted">· ' + vs.length + '대</span></h3><div class="vlist">' + vs.map(vbtn).join('') + '</div>'; }).join('') +
      '</div><div style="min-width:0" id="veh-detail" tabindex="-1" aria-label="선택한 차량 코스"><div class="dh-title"><h2 class="h2">' + e(sel.plate) + '</h2>' + vTags(sel, amt, ids.length) + '</div>' +
      '<dl class="dl" style="margin-top:16px"><dt>권역</dt><dd>' + e(App.regionName(sel.region)) + ' · 권역 이탈 ' + ids.filter(function (oid) { return App.cust(App.order(oid).customer).region !== sel.region; }).length + '건</dd><dt>기사</dt><dd>' + e(dr ? dr.name : '미배정') + '</dd><dt>적재 금액</dt><dd style="display:block">' + loadBar(sel, amt) + '</dd><dt>지난주 같은 요일</dt><dd data-testid="dispatch-last-week">' + App.dated(App.addDays(date, -7)) + ' 정차 ' + lastWeek(sel, date) + '곳 → 이번 ' + ids.length + '곳</dd></dl>' +
      '<h3 class="h2" style="margin-top:32px">정차 순서 ' + ids.length + '곳</h3><div style="margin-top:16px">' + (ids.length ? stopTable(sel, ids, confirmed, true) : '<p class="text">이 차량에 배정된 정차지가 없습니다.</p>') + '</div></div></div>' + excludedSection(date, br);
  };

  /* ── 정차지 이동 대화상자 ─────────────── */
  App.moveDialog = function (oid, from) {
    var s = S(); var d = s.dispatch; var o = App.order(oid); var c = App.cust(o.customer); var amt = App.amount(o); var fv = App.veh(from);
    function opt(v, tid) { var cur = App.routeLoad(v.id); var after = cur + amt; var over = after > App.limitOf(v); return '<button type="button" class="opt" data-testid="' + tid + '" data-act="' + (tid === 'stop-move-target' ? 'move-to' : 'move-out') + '" data-to="' + v.id + '"><span><span class="o-t">' + e(v.plate) + '</span> <span class="o-s">' + v.type + ' · ' + e(App.regionName(v.region)) + ' · 기사 ' + e((App.staffOf(v.driver) || {}).name || '미배정') + '</span><span class="o-s tnum" style="display:block">지금 ' + App.won(cur) + ' · 옮기면 ' + App.won(after) + ' · 한도 ' + App.won(App.limitOf(v)) + '</span></span>' + (over ? App.badge('warn', '한도 초과') : App.badge('ok', '한도 안')) + '</button>'; }
    var same = s.vehicles.filter(function (v) { return v.region === fv.region && v.id !== from; });
    var fb = (App.region(fv.region) || {}).branch; /* 권역 밖이라도 같은 지점 차량만(지점 사이 이동 없음) */
    var out = s.vehicles.filter(function (v) { return v.region !== fv.region && (App.region(v.region) || {}).branch === fb; });
    App.dialog({
      title: '정차지 이동', testid: 'move-dialog',
      desc: e(c.name) + ' · ' + e(App.regionName(c.region)) + ' ' + e(c.address) + ' · 주문 ' + App.won(amt) + '<br>지금 차량 ' + e(fv.plate) + '(' + fv.type + ')',
      body: '<h3 class="h2">같은 권역 차량</h3><div style="margin-top:8px">' + (same.length ? same.map(function (v) { return opt(v, 'stop-move-target'); }).join('') : '<p class="text small" style="padding:8px 0">같은 권역에 다른 차량이 없습니다.</p>') + '</div>' +
        '<h3 class="h2" style="margin-top:24px">권역 밖 차량</h3><p class="text small">권역을 벗어나면 코스가 길어집니다. 고르면 한 번 더 확인합니다.</p><div style="margin-top:8px">' + out.map(function (v) { return opt(v, 'stop-move-outside'); }).join('') + '</div>',
      foot: '<button type="button" class="btn btn-outline" data-act="dlg-close">취소</button>'
    });
    App._move = { oid: oid, from: from };
  };
  App.doMove = function (to) {
    var s = S(); var d = s.dispatch; var m = App._move; if (!m) return;
    d.routes[m.from] = d.routes[m.from].filter(function (x) { return x !== m.oid; });
    d.routes[to].push(m.oid); d.lastMove = { oid: m.oid, from: m.from, to: to }; d.state = 'draft'; d.moved = true;
    App.save(); App.closeDialog(true); App._move = null; App.render();
    App.toast('정차지를 옮겼습니다 · ' + App.veh(m.from).plate + ' → ' + App.veh(to).plate);
    clearTimeout(App._justT); App._justT = setTimeout(function () { if (s.dispatch) s.dispatch.lastMove = null; App.save(); [].forEach.call(document.querySelectorAll('[data-just]'), function (x) { x.textContent = ''; }); }, 3000);
  };
  App.moveOutWarn = function (to) {
    var m = App._move; var o = App.order(m.oid); var c = App.cust(o.customer); var tv = App.veh(to);
    var dlg = document.querySelector('[data-testid=move-dialog] form');
    dlg.querySelector('.dlg-body').innerHTML = '<div class="warnbox" role="alert" data-testid="move-warning">' + I('excl') + '<div><strong>' + e(App.regionName(c.region)) + ' 권역 거래처를 ' + e(App.regionName(tv.region)) + ' 차량에 넣으면 권역을 벗어납니다.</strong><br>' + e(c.name) + ' → ' + e(tv.plate) + '. 그래도 옮기면 이 차량 코스에 다른 권역 정차가 1곳 생깁니다.</div></div>';
    dlg.querySelector('.dlg-foot').innerHTML = '<button type="button" class="btn btn-outline" data-act="dlg-close">취소</button><button type="button" class="btn btn-solid" data-act="move-force" data-to="' + to + '">그래도 이동</button>';
    dlg.querySelector('[data-act=dlg-close]').focus();
  };
})(window);
