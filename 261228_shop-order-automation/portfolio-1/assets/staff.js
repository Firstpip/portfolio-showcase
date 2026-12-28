/* 담당자 화면(index.html): 홈·주문 수집·검수 대기·검수 상세·출고 양식·이력·운영 매뉴얼 */
(function (root) {
  'use strict';
  var HG = root.HG, App = root.App, esc = App.esc, n = App.n, won = App.won, btn = App.btn, CH = App.CH;
  var PER = 20;

  function head(title, right, sub, crumb) {
    return (crumb ? '<p class="crumb">' + crumb + '</p>' : '') + '<div class="page-head"><h1>' + esc(title) + '</h1>' + (right ? '<div class="head-act" style="display:flex;gap:8px">' + right + '</div>' : '') + '</div>' + (sub ? '<p class="page-sub">' + sub + '</p>' : '');
  }
  function me() { return App.user().id; }
  function deltaChip(cur, prev, unit, invert) {
    var d = unit === '분' ? Math.round(cur) - Math.round(prev) : cur - prev; if (!isFinite(d)) return '';
    var up = invert ? d < 0 : d > 0;
    var txt = (d > 0 ? '+' : d < 0 ? '−' : '±') + (unit === '%p' ? Math.abs(d * 100).toFixed(1) + '%p' : unit === '분' ? Math.abs(Math.round(d)) + '분' : n(Math.abs(d)) + (unit || ''));
    return '<span class="delta ' + (d === 0 ? '' : up ? 'up' : 'down') + '">' + txt + '</span>';
  }
  function barRow(label, v, max, suffix, gray) {
    var w = max ? Math.min(100, v / max * 100) : 0;
    return '<div class="bar-row"><div class="top"><span>' + esc(label) + '</span><span class="v num">' + n(v) + '<span>/' + n(max) + (suffix || '') + '</span></span></div><div class="track' + (gray ? ' gray' : '') + '"><i style="width:' + w.toFixed(1) + '%"></i></div></div>';
  }

  /* ================= 홈 ================= */
  var homeCmp = 'week';
  function home() {
    var s = HG.homeStats();
    var days = HG.dayList(22, 28), prev = HG.dayList(15, 21);
    var cur = HG.dailySeries(days), pr = HG.dailySeries(prev);
    var a = HG.accuracy(22, 28), ap = HG.accuracy(15, 21);
    var reviewTotal = s.pending + s.reviewed;
    var sc = HG.schedule(), nextBatch = sc.next;
    var html = head('오늘 처리 현황 · ' + HG.fmtDay(28) + ' (' + HG.weekday(28) + ')') +
      '<dl class="grid3 mt40">' +
      '<div data-metric="collected"><div class="stat-head"><dt>수집</dt>' + deltaChip(s.collected, s.yCollected, '건') + '</div>' +
        '<dd class="stat-val"><span data-value="' + s.collected + '">' + n(s.collected) + '건</span><span class="desc">어제 ' + n(s.yCollected) + '건</span></dd>' +
        '<dd class="bars">' + barRow('고도몰', s.godo, s.collected, '') + barRow('스마트스토어', s.smartstore, s.collected, '') +
        '<div class="bar-row"><div class="top"><span>자동 수집 회차 · 마지막 ' + (s.lastBatch ? HG.fmtTime(s.lastBatch.at) : '—') + (sc.manual ? ' · 수동 ' + sc.manual + '회' : '') + '</span><span class="v num">' + sc.autoDone + '<span>/' + sc.total + '회</span></span></div><div class="track"><i style="width:' + Math.min(100, sc.autoDone / sc.total * 100).toFixed(1) + '%"></i></div></div></dd>' +
        '<dd class="note">다음 자동 수집 ' + nextBatch + '. <a class="link" href="#/collect">주문 수집 기록</a></dd></div>' +
      '<div data-metric="pending" data-value="' + s.pending + '"><div class="stat-head"><dt>처리</dt><span class="delta">자동확정 ' + App.pct(s.autoRate) + '</span></div>' +
        '<dd class="stat-val"><span data-value="' + s.pending + '">검수 대기 ' + n(s.pending) + '건</span><span class="desc">AI 분류 결과</span></dd>' +
        '<dd class="bars">' + barRow('자동확정', s.auto, s.collected, '') + barRow('검수 대기', s.pending, s.collected, '') + barRow('검수 확정', s.reviewed, reviewTotal, '') + '</dd>' +
        '<dd class="note">사유별로 거르고 한 건씩 확정합니다. <a class="link" href="#/review">검수 대기로 이동</a></dd></div>' +
      '<div data-metric="targets"><div class="stat-head"><dt>출고</dt><span class="delta">포장 순서 정렬</span></div>' +
        '<dd class="stat-val"><span data-value="' + s.targets + '">양식 대상 ' + n(s.targets) + '건</span><span class="desc">오늘 확정 주문</span></dd>' +
        '<dd class="bars">' + barRow('송장 양식', s.forms.invoice, s.targets, '') + barRow('물류사 양식', s.forms.logistics, s.targets, '') + barRow('채널 발송처리', s.forms.ship, s.targets, '') + '</dd>' +
        '<dd class="note">검수 확정분도 양식 대상에 바로 들어갑니다. <a class="link" href="#/export">출고 양식 만들기</a></dd></div>' +
      '</dl>' +
      '<h2 class="sec-title mt72">최근 7일 추이</h2>' +
      '<div class="rangebar"><span class="datebox"><i class="i i-cal" aria-hidden="true"></i>' + HG.fmtDay(22) + ' – ' + HG.fmtDay(28) + '</span><span class="lbl">비교</span>' +
      '<span class="selwrap"><select data-act="cmp" aria-label="비교 기간"><option value="week"' + (homeCmp === 'week' ? ' selected' : '') + '>지난주(2026.12.15 – 12.21)</option><option value="none"' + (homeCmp === 'none' ? ' selected' : '') + '>비교 안 함</option></select></span></div>' +
      '<div class="grid3 mt40">' +
      chartCard('수집 건수', n(a.total) + '건', '지난주 ' + n(ap.total) + '건', deltaChip(a.total, ap.total, '건'), cur.map(function (x) { return x.n; }), pr.map(function (x) { return x.n; }), true) +
      chartCard('자동확정률', App.pct(a.autoRate), '지난주 ' + App.pct(ap.autoRate), deltaChip(a.autoRate, ap.autoRate, '%p'), cur.map(function (x) { return x.rate == null ? null : x.rate * 100; }), pr.map(function (x) { return x.rate * 100; })) +
      chartCard('평균 검수 처리시간', Math.round(a.avg) + '분', '지난주 ' + Math.round(ap.avg) + '분', deltaChip(a.avg, ap.avg, '분', true), cur.map(function (x) { return x.avg; }), pr.map(function (x) { return x.avg; })) +
      '</div>' +
      '<div class="page-head mt64"><h2 class="sec-title h2">검수 대기 먼저 볼 5건</h2><a class="link" href="#/review">전체 ' + s.pending + '건 보기<i class="i i-right" aria-hidden="true"></i></a></div>' +
      shortTable(HG.pendingList().slice(0, 5));
    return { title: '홈', html: html, mount: function (el) {
      var sel = el.querySelector('[data-act=cmp]');
      sel.addEventListener('change', function () { homeCmp = sel.value; App.rerender(); });
    } };
  }
  function chartCard(label, val, from, chip, vals, cmp, zero) {
    return '<div class="chart-card"><div class="chart-head"><span class="stat-head"><span class="lbl">' + esc(label) + '</span></span>' + (homeCmp === 'week' ? chip : '') + '</div>' +
      '<div class="vals"><span class="stat-val" style="margin:0"><span style="font-size:20px;line-height:28px;color:#111827" class="num">' + val + '</span></span>' + (homeCmp === 'week' ? '<span class="from">' + from + '</span>' : '') + '</div>' +
      '<div class="chart">' + App.lineChart(vals, homeCmp === 'week' ? cmp : null, { label: label + ' 7일 추이', zero: zero }) + '</div>' +
      '<div class="chart-axis"><span>2026.12.22</span><span>2026.12.28</span></div></div>';
  }
  function shortTable(list) {
    if (!list.length) return '<div class="empty" style="margin-top:12px"><p>오늘 검수할 주문을 모두 처리했습니다</p><p class="hint"><a class="link" href="#/export">출고 양식 만들기</a></p></div>';
    return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>주문번호</th><th>채널</th><th>예외 사유</th><th>상품 요약</th><th class="r">금액</th><th>수집 시각</th><th>담당</th></tr></thead><tbody>' +
      list.map(function (o) { return '<tr><td><a class="oid" href="#/review/' + o.id + '" data-open-order>' + o.id + '</a></td><td>' + CH[o.channel] + '</td><td>' + App.excBadge(o) + '</td><td class="ellip">' + esc(App.productSummary(o, 'raw')) + '</td><td class="r">' + won(o.total) + '</td><td class="t">' + HG.fmt(o.collected_at) + '</td><td>' + esc(HG.nameOf(o.assignee)) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }

  /* ================= 주문 수집 ================= */
  function collect() {
    var t = HG.today(), canEdit = App.can('edit');
    function chRow(ch) {
      var os = t.filter(function (o) { return o.channel === ch; }), au = os.filter(function (o) { return o.ai.decision === 'auto'; }).length;
      var fail = HG.state.batches.filter(function (b) { return b.result !== 'ok' && b.failChannel === ch; })[0];
      var last = HG.state.batches.filter(function (b) { return b.result === 'ok' && b.channelCounts[ch]; }).sort(function (a, b) { return b.at - a.at; })[0];
      return '<li><div class="grow"><div class="nm">' + (ch === 'godo' ? '고도몰' : '네이버 스마트스토어') + ' ' + App.badge('연결됨', 'ok') + (fail && fail.result === 'fail' ? ' ' + App.badge((HG.dayOf(fail.at) === 27 ? '어제 ' : HG.fmtDay(HG.dayOf(fail.at)) + ' ') + HG.fmtTime(fail.at) + ' 실패', 'err') : '') + '</div>' +
        '<p class="ds">' + (ch === 'godo' ? '쇼핑몰 주문 API' : '커머스 API') + ' · 마지막 수집 ' + (last ? HG.fmt(last.at) : '—') + '</p>' +
        '<div class="track mini-track"><i style="width:' + (os.length ? au / os.length * 100 : 0).toFixed(1) + '%"></i></div><div class="mini-foot num"><span>자동확정 ' + au + '건</span><span>검수 필요 ' + (os.length - au) + '건</span></div></div>' +
        '<span class="val">' + os.length + '건</span></li>';
    }
    var batches = HG.state.batches.slice().sort(function (a, b) { return b.at - a.at; }).slice(0, 8);
    var rows = batches.map(function (b) {
      var os = b.orderIds.map(HG.order), au = os.filter(function (o) { return o.ai.decision === 'auto'; }).length;
      if (b.result !== 'ok') {
        return '<li><div class="grow"><div class="nm">' + HG.fmt(b.at) + ' 수집 ' + (b.result === 'fail' ? App.badge('실패', 'err') : App.badge('다시 수집 완료', 'ok')) + '</div>' +
          '<p class="ds">' + esc(b.failText) + (b.result === 'recovered' ? ' → ' + HG.fmt(b.recoveredAt) + ' 인증 갱신 후 다시 수집, 새 주문 0건(다음 회차에 포함됨)' : ' · 그동안 주문은 채널 관리자에서 수작업 양식으로 받습니다') + '</p></div>' +
          (b.result === 'fail' ? '<div style="display:flex;gap:8px;align-items:center"><a class="link" href="#/manual">수작업 전환 절차</a>' + btn('다시 수집', { sm: true, ic: 'refresh', act: 'retry', attrs: ' data-batch="' + b.id + '"', disabled: !canEdit }) + '</div>' : '') + '</li>';
      }
      return '<li><div class="grow"><div class="nm">' + HG.fmt(b.at) + ' 수집 ' + App.badge(b.manual ? '수동 수집' : '자동 수집', b.manual ? '' : 'plain') + '</div>' +
        '<p class="ds num">고도몰 ' + b.channelCounts.godo + ' · 스마트스토어 ' + b.channelCounts.smartstore + ' · 자동확정 ' + au + ' · 검수 필요 ' + (os.length - au) + '</p></div>' +
        '<div style="display:flex;gap:16px;align-items:center"><span class="val">' + os.length + '건</span>' + btn('원본 보기', { sm: true, href: '#/collect/' + b.id }) + '</div></li>';
    }).join('');
    var html = head('주문 수집', btn('지금 수집', { primary: true, ic: 'refresh', act: 'collect', action: 'primary', disabled: !canEdit })) +
      (!canEdit ? '<p class="hint" style="margin-top:8px">조회 권한은 수집을 실행할 수 없습니다</p>' : '') +
      '<div class="callout"><b>자동 수집 하루 ' + HG.schedule().total + '회(' + HG.schedule().hours.join('·') + ') · 다음 수집 ' + HG.schedule().next + '</b><p>수집한 주문은 매핑 규칙으로 가공한 뒤 AI가 자동확정과 검수 필요로 나눕니다. <a class="link" href="#/manual">수집 실패 시 수작업 전환 절차<i class="i i-ext" aria-hidden="true"></i></a></p></div>' +
      '<section class="two"><div class="lead"><h2>연동 채널</h2><p>두 채널 주문을 같은 형식으로 모읍니다. 막대는 오늘 수집분 중 자동확정 비율입니다.</p></div>' +
      '<ul class="rows">' + chRow('godo') + chRow('smartstore') + '<li class="total"><span class="nm">오늘 합계</span><span class="val">' + t.length + '건</span></li></ul></section>' +
      '<section class="two"><div class="lead"><h2>수집 기록</h2><p>회차마다 채널 원본과 가공 결과를 따로 보관합니다. [원본 보기]에서 두 값을 탭으로 비교합니다.</p></div><ul class="rows">' + rows + '</ul></section>';
    return { title: '주문 수집', html: html, mount: function (el) {
      var cb = el.querySelector('[data-act=collect]');
      cb.addEventListener('click', function () {
        if (cb.getAttribute('aria-disabled') === 'true') return;
        cb.setAttribute('aria-disabled', 'true'); cb.classList.add('spin'); cb.querySelector('[data-visual]').lastChild.textContent = '수집 중…';
        setTimeout(function () {
          var r = HG.collectNow(me());
          App.toast(r.total + '건 수집 · 자동확정 ' + r.auto + '건 · 검수 필요 ' + r.review + '건');
          App.rerender();
        }, 1200);
      });
      el.querySelectorAll('[data-act=retry]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.getAttribute('aria-disabled') === 'true') return;
          b.classList.add('spin'); b.setAttribute('aria-disabled', 'true');
          setTimeout(function () { HG.retryFailed(b.dataset.batch, me()); App.toast('스마트스토어 인증을 갱신하고 다시 수집했습니다 · 새 주문 0건'); App.rerender(); }, 1000);
        });
      });
    } };
  }
  var batchTab = 'raw', batchPage = 1;
  function batchView(m) {
    var b = HG.state.batches.filter(function (x) { return x.id === m[1]; })[0];
    if (!b || b.result !== 'ok') return null;
    var os = b.orderIds.map(HG.order), pages = Math.max(1, Math.ceil(os.length / PER));
    if (batchPage > pages) batchPage = 1;
    var list = os.slice((batchPage - 1) * PER, batchPage * PER);
    var thead, rows;
    if (batchTab === 'raw') {
      thead = '<th>주문번호</th><th>채널</th><th>채널 상품명</th><th>옵션명</th><th class="r">수량</th><th class="r">금액</th><th>주문메모</th><th>주문 일시</th>';
      rows = list.map(function (o) { var l = o.raw.lines[0]; return '<tr><td class="strong t">' + o.id + '</td><td>' + CH[o.channel] + '</td><td class="ellip">' + esc(l.pname) + (o.raw.lines.length > 1 ? ' 외 ' + (o.raw.lines.length - 1) : '') + '</td><td class="ellip">' + esc(l.option || '—') + '</td><td class="r">' + l.qty + '</td><td class="r">' + won(o.total) + '</td><td class="ellip">' + esc(o.raw.memo || '—') + '</td><td class="t">' + HG.fmt(o.ordered_at) + '</td></tr>'; }).join('');
    } else {
      thead = '<th>주문번호</th><th>출고 상품명</th><th>SKU</th><th class="r">출고 수량</th><th>메모 반영</th><th>매핑 규칙</th><th>AI 판정</th>';
      rows = list.map(function (o) { var l = o.processed.lines[0]; return '<tr><td class="strong t">' + o.id + '</td><td class="ellip">' + esc(l.out) + (o.processed.lines.length > 1 ? ' 외 ' + (o.processed.lines.length - 1) : '') + '</td><td class="t">' + l.sku + '</td><td class="r">' + esc(App.shipQty(o)) + '</td><td class="ellip">' + esc(o.processed.memoApplied || '—') + '</td><td class="t">' + (l.rule || '—') + '</td><td>' + (o.ai.decision === 'auto' ? App.badge('자동확정', 'ok') : App.badge(HG.excType(o.ai.type).name, HG.excType(o.ai.type).tone)) + '</td></tr>'; }).join('');
    }
    var html = head(HG.fmt(b.at) + ' 수집 · ' + os.length + '건', btn('주문 수집으로', { sm: true, ic: 'left', href: '#/collect' }), '고도몰 ' + b.channelCounts.godo + '건 · 스마트스토어 ' + b.channelCounts.smartstore + '건 — 채널에서 받은 그대로의 값(원본)과 규칙·AI로 정리한 값(가공)을 따로 보관합니다.', '<a class="link" href="#/collect" style="min-height:0">주문 수집</a> <i class="i i-right" aria-hidden="true"></i> 수집 회차') +
      '<div class="tabs" role="tablist" aria-label="원본·가공"><button type="button" role="tab" aria-selected="' + (batchTab === 'raw') + '" data-tab="raw">원본</button><button type="button" role="tab" aria-selected="' + (batchTab === 'proc') + '" data-tab="proc">가공</button></div>' +
      '<div class="tbl-wrap" role="tabpanel"><table class="tbl" data-list><thead><tr>' + thead + '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="tbl-foot"><span>' + (batchTab === 'raw' ? '채널 원본 필드' : '가공 필드 · 출고 수량 = 주문 수량 × 규격 안 개수') + '</span>' + App.pager(batchPage, PER, os.length) + '</div>';
    return { title: '수집 회차', crumb: '수집 회차', html: html, mount: function (el) {
      el.querySelectorAll('[data-tab]').forEach(function (t) { t.addEventListener('click', function () { batchTab = t.dataset.tab; App.rerender(); }); });
      el.querySelectorAll('[data-page]').forEach(function (p) { p.addEventListener('click', function () { if (p.getAttribute('aria-disabled') === 'true') return; batchPage = +p.dataset.page; App.rerender(); }); });
    } };
  }

  /* ================= 검수 대기 ================= */
  var rv = { type: [], channel: [], who: [], q: '', page: 1, sel: {}, cols: { qty: true, amount: true, time: true } };
  function rvFiltered() {
    var q = rv.q.trim();
    return HG.pendingList().filter(function (o) {
      if (rv.type.length && rv.type.indexOf(o.status === 'held' ? 'held' : o.ai.type) < 0) return false;
      if (rv.channel.length && rv.channel.indexOf(o.channel) < 0) return false;
      if (rv.who.length && rv.who.indexOf(o.assignee) < 0) return false;
      if (q && o.id.indexOf(q) < 0 && (o.raw.recipient || '').indexOf(q) < 0) return false;
      return true;
    });
  }
  function chipHtml(key, label, values, nameFn) {
    var on = values.length > 0;
    return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-filter="' + key + '" aria-haspopup="menu" aria-expanded="false"><span data-visual><i class="i ' + (on ? 'i-x' : 'i-plus') + '" aria-hidden="true"></i>' + esc(label) + (on ? ': <b>' + esc(values.length > 1 ? nameFn(values[0]) + ' 외 ' + (values.length - 1) : nameFn(values[0])) + '</b>' : '') + '<i class="i i-down caret" aria-hidden="true"></i></span></button>';
  }
  function typeName(k) { return k === 'held' ? '보류' : HG.excType(k).name; }
  function review() {
    var all = HG.pendingList(), list = rvFiltered();
    var pages = Math.max(1, Math.ceil(list.length / PER)); if (rv.page > pages) rv.page = pages;
    var pageList = list.slice((rv.page - 1) * PER, rv.page * PER);
    Object.keys(rv.sel).forEach(function (id) { var o = HG.order(id); if (!o || (o.status !== 'needs_review' && o.status !== 'held')) delete rv.sel[id]; });
    var selN = Object.keys(rv.sel).length, anyFilter = rv.type.length || rv.channel.length || rv.who.length || rv.q;
    var c = rv.cols;
    var html = head('검수 대기 ' + all.length + '건') +
      '<div class="toolbar">' + chipHtml('type', '예외 유형', rv.type, typeName) + chipHtml('channel', '채널', rv.channel, function (k) { return CH[k]; }) + chipHtml('who', '담당자', rv.who, HG.nameOf) +
      '<label class="search" data-search><i class="i i-search" aria-hidden="true"></i><span class="sr">주문번호·수령인 검색</span><input type="search" placeholder="주문번호·수령인" value="' + esc(rv.q) + '"></label>' +
      (anyFilter ? btn('필터 지우기', { sm: true, ghost: true, act: 'clear' }) : '') +
      '<span class="grow"></span>' + btn('엑셀 내려받기', { sm: true, ic: 'download', act: 'csv' }) + btn('열 보기', { sm: true, ic: 'cols', act: 'cols', cls: 'hide-m', attrs: ' aria-haspopup="menu" aria-expanded="false"' }) + '</div>';
    var allChecked = pageList.length && pageList.every(function (o) { return rv.sel[o.id]; }), some = pageList.some(function (o) { return rv.sel[o.id]; });
    if (!list.length) {
      html += '<div class="empty" style="margin-top:12px">' + (all.length ? '<p>조건에 맞는 주문이 없습니다</p><p class="hint">필터나 검색어를 바꿔 보세요.</p>' + btn('필터 지우기', { act: 'clear' }) : '<p>오늘 검수할 주문을 모두 처리했습니다</p><p class="hint"><a class="link" href="#/export">출고 양식 만들기</a></p>') + '</div>';
    } else {
      html += '<div class="tbl-wrap"><table class="tbl rv-tbl" data-list data-list-mobile><thead><tr><th class="cbx">' + App.chk('data-all' + (allChecked ? ' checked' : ''), '이 쪽 전체 선택') + '</th><th>' + '<span>주문번호</span></th><th>채널</th><th>예외 사유</th><th>상품 요약</th>' + (c.qty ? '<th class="r">출고 수량</th>' : '') + (c.amount ? '<th class="r">금액</th>' : '') + (c.time ? '<th>수집 시각</th>' : '') + '<th class="act"><span class="sr">더보기</span></th></tr></thead><tbody>' +
        pageList.map(function (o) {
          var s = !!rv.sel[o.id];
          return '<tr data-id="' + o.id + '"' + (s ? ' class="sel"' : '') + '><td class="cbx">' + App.chk('data-row="' + o.id + '"' + (s ? ' checked' : ''), o.id + ' 선택') + '</td><td class="c-id"><a class="oid" href="#/review/' + o.id + '" data-open-order>' + o.id + '</a></td><td class="c-ch">' + CH[o.channel] + '</td><td class="c-badge">' + App.excBadge(o) + '</td><td class="ellip c-prod">' + esc(App.productSummary(o, 'raw')) + '</td>' +
            (c.qty ? '<td class="r c-qty">' + esc(App.shipQty(o)) + '</td>' : '') + (c.amount ? '<td class="r c-amt">' + won(o.total) + '</td>' : '') + (c.time ? '<td class="t c-time">' + HG.fmt(o.collected_at) + '<span class="m-who"> · ' + esc(HG.nameOf(o.assignee)) + '</span></td>' : '') +
            '<td class="act c-act">' + btn('', { sm: true, icon: true, ghost: true, ic: 'dots', aria: o.id + ' 더보기', act: 'more', attrs: ' data-id="' + o.id + '" aria-haspopup="menu" aria-expanded="false"' }) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="tbl-foot"><span class="num">' + selN + ' / ' + list.length + '건 선택</span>' + App.pager(rv.page, PER, list.length) + '</div>';
    }
    var blocked = Object.keys(rv.sel).map(HG.order).filter(function (o) { return o.ai.type === 'address' || o.ai.type === 'missing'; }).length;
    var canEdit = App.can('edit');
    html += '<div class="actionbar" role="toolbar" aria-label="선택한 주문 동작"' + (selN ? '' : ' hidden') + '><span class="cnt">' + selN + '건 선택</span><span class="sep"></span>' +
      '<button type="button" data-act="bulk"' + (blocked || !canEdit ? ' aria-disabled="true"' : '') + '><i class="i i-check" aria-hidden="true"></i>일괄 확정</button>' + (blocked ? '<span class="why">주소 오류·필수값 누락 ' + blocked + '건은 한 건씩 확정</span>' : !canEdit ? '<span class="why">조회 권한은 확정할 수 없습니다</span>' : '') +
      '<button type="button" data-act="assign"' + (canEdit ? '' : ' aria-disabled="true"') + '><i class="i i-user" aria-hidden="true"></i>담당 지정</button><span class="sep"></span><button type="button" data-act="unsel">선택 해제 <kbd>ESC</kbd></button></div>';
    return { title: '검수 대기', html: html, mount: function (el) { mountReview(el, list, pageList); } };
  }
  function mountReview(el, list, pageList) {
    function re() { App.rerender(); }
    el.querySelectorAll('[data-filter]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var key = chip.dataset.filter, opts;
        if (key === 'type') opts = HG.EXC_TYPES.map(function (t) { return [t.key, t.name]; }).concat([['held', '보류']]);
        if (key === 'channel') opts = [['godo', '고도몰'], ['smartstore', '스마트스토어']];
        if (key === 'who') opts = HG.state.accounts.filter(function (a) { return a.role !== 'viewer'; }).map(function (a) { return [a.id, a.name]; });
        var all = HG.pendingList();
        var html = opts.map(function (op) {
          var cnt = all.filter(function (o) { return key === 'type' ? (o.status === 'held' ? 'held' : o.ai.type) === op[0] : key === 'channel' ? o.channel === op[0] : o.assignee === op[0]; }).length;
          return '<label><input type="checkbox" value="' + op[0] + '"' + (rv[key].indexOf(op[0]) > -1 ? ' checked' : '') + '><span style="flex:1">' + esc(op[1]) + '</span><span class="num" style="color:#6B7280;font-size:12px">' + cnt + '</span></label>';
        }).join('') + (rv[key].length ? '<div class="menu-sep"></div><button type="button" data-clear>이 필터 지우기</button>' : '');
        App.popover(chip, html, function (e, m) {
          if (e.type === 'change') { var v = e.target.value, a = rv[key], i = a.indexOf(v); if (e.target.checked && i < 0) a.push(v); if (!e.target.checked && i > -1) a.splice(i, 1); rv.page = 1; App.closePop(); re(); setTimeout(function () { var c = document.querySelector('[data-filter=' + key + ']'); if (c) c.focus(); }, 0); }
          if (e.type === 'click' && e.target.closest('[data-clear]')) { rv[key] = []; rv.page = 1; App.closePop(); re(); }
        });
      });
    });
    var si = el.querySelector('[data-search] input');
    si.addEventListener('input', function () { rv.q = si.value; rv.page = 1; var pos = si.selectionStart; re(); var n2 = document.querySelector('[data-search] input'); n2.focus(); try { n2.setSelectionRange(pos, pos); } catch (e) { /* type=search */ } });
    el.querySelectorAll('[data-act=clear]').forEach(function (b) { b.addEventListener('click', function () { rv.type = []; rv.channel = []; rv.who = []; rv.q = ''; rv.page = 1; re(); }); });
    el.querySelector('[data-act=csv]').addEventListener('click', function () {
      var rows = [['주문번호', '채널', '예외 사유', '상품 요약', '출고 수량', '금액', '수집 시각', '담당']].concat(list.map(function (o) { return [o.id, CH[o.channel], o.status === 'held' ? '보류' : HG.excType(o.ai.type).name, App.productSummary(o, 'raw'), App.shipQty(o), o.total, HG.fmt(o.collected_at), HG.nameOf(o.assignee)]; }));
      App.download('검수대기_' + HG.ymd(28) + '.csv', rows); App.toast('검수대기_' + HG.ymd(28) + '.csv · ' + list.length + '행 내려받기', { icon: 'download' });
    });
    el.querySelector('[data-act=cols]').addEventListener('click', function (e) {
      var b = e.currentTarget;
      App.popover(b, [['qty', '출고 수량'], ['amount', '금액'], ['time', '수집 시각']].map(function (c) { return '<label><input type="checkbox" value="' + c[0] + '"' + (rv.cols[c[0]] ? ' checked' : '') + '>' + c[1] + '</label>'; }).join(''), function (ev) { if (ev.type === 'change') { rv.cols[ev.target.value] = ev.target.checked; App.closePop(); re(); } }, 'right');
    });
    el.querySelectorAll('[data-page]').forEach(function (p) { p.addEventListener('click', function () { if (p.getAttribute('aria-disabled') === 'true') return; rv.page = +p.dataset.page; re(); }); });
    var allBox = el.querySelector('[data-all]');
    if (allBox) {
      allBox.indeterminate = !allBox.checked && pageList.some(function (o) { return rv.sel[o.id]; });
      allBox.addEventListener('change', function () { pageList.forEach(function (o) { if (allBox.checked) rv.sel[o.id] = 1; else delete rv.sel[o.id]; }); refreshSel(el); });
    }
    el.querySelectorAll('[data-row]').forEach(function (cb) { cb.addEventListener('change', function () { if (cb.checked) rv.sel[cb.dataset.row] = 1; else delete rv.sel[cb.dataset.row]; refreshSel(el, pageList); }); });
    el.querySelectorAll('[data-act=more]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.id;
        App.popover(b, '<a href="#/review/' + id + '" role="menuitem"><i class="i i-eye" aria-hidden="true"></i>열기</a><button type="button" data-m="assign" role="menuitem"' + (App.can('edit') ? '' : ' aria-disabled="true"') + '><i class="i i-user" aria-hidden="true"></i>담당 지정</button>', function (e) {
          if (e.target.closest('[data-m=assign]') && App.can('edit')) { App.closePop(); assignDialog([id]); }
        }, 'right');
      });
    });
    var bar = el.querySelector('.actionbar');
    bar.querySelector('[data-act=unsel]').addEventListener('click', function () { rv.sel = {}; re(); });
    bar.querySelector('[data-act=assign]').addEventListener('click', function (e) { if (e.currentTarget.getAttribute('aria-disabled') === 'true') return; assignDialog(Object.keys(rv.sel)); });
    bar.querySelector('[data-act=bulk]').addEventListener('click', function (e) {
      if (e.currentTarget.getAttribute('aria-disabled') === 'true') return;
      var ids = Object.keys(rv.sel);
      App.dialog({ title: ids.length + '건을 확정합니다', desc: 'AI 판단 그대로 확정하고 출고 양식 대상에 넣습니다. 확정 기록은 이력에 남습니다.', okLabel: ids.length + '건 확정', onOk: function () {
        ids.forEach(function (id) { HG.confirmOrder(id, me()); }); rv.sel = {}; re();
        App.toast(ids.length + '건 확정했습니다 · 검수 대기 ' + HG.pendingList().length + '건 남음', { state: 'confirmed' });
      } });
    });
    document.onkeydown = function (e) { if (e.key === 'Escape' && Object.keys(rv.sel).length && !document.querySelector('.overlay') && location.hash.indexOf('#/review') === 0 && location.hash.split('/').length === 2) { rv.sel = {}; re(); } };
  }
  function refreshSel(el) {
    // 표 좌표를 바꾸지 않고 선택 표시·동작 줄만 갱신하려고 다시 그린 뒤 스크롤 위치를 유지한다
    var y = scrollY; App.rerender(); scrollTo(0, y);
  }
  function assignDialog(ids) {
    var opts = HG.state.accounts.filter(function (a) { return a.role !== 'viewer' && a.active; }).map(function (a) { return '<option value="' + a.id + '">' + esc(a.name) + ' · ' + App.ROLE[a.role] + '</option>'; }).join('');
    App.dialog({ title: '담당 지정 · ' + ids.length + '건', body: '<div class="field"><label for="as-who">담당자</label><select class="select" id="as-who" name="who">' + opts + '</select></div>', okLabel: '지정', onOk: function (f) {
      HG.assign(ids, f.who.value, me()); rv.sel = {}; App.rerender(); App.toast(ids.length + '건 담당을 ' + HG.nameOf(f.who.value) + '(으)로 지정했습니다');
    } });
  }

  /* ================= 검수 상세 ================= */
  function hopeOptions(cur) {
    var o = '';
    for (var d = 29; d <= 34; d++) o += '<option value="' + d + '"' + (d === cur ? ' selected' : '') + '>' + HG.fmtDay(d) + ' (' + HG.weekday(d) + ')' + (d === 32 ? ' 휴무' : '') + '</option>';
    if (cur < 29 || cur > 34) o = '<option value="' + cur + '" selected>' + HG.fmtDay(cur) + ' (주문일 이전)</option>' + o;
    return o;
  }
  function detailModel(o) {
    var list = HG.pendingList(), idx = list.indexOf(o);
    var t = HG.excType(o.ai.type);
    var pack = o.processed.lines.map(function (l) { return HG.state.packing.indexOf(HG.CAT_GROUP[HG.SKU[l.sku].product.cat]); });
    var groups = []; pack.slice().sort().forEach(function (g) { var nm = HG.PACKING.filter(function (p) { return p.key === HG.state.packing[g]; })[0].name; if (groups.indexOf(nm) < 0) groups.push(nm); });
    var err = {}; o.processed.errors.forEach(function (e) { err[e.field] = e.text; });
    var memoChanged = o.ai.type === 'memo';
    return {
      o: o, t: t, idx: idx, total: list.length, prev: idx > 0 ? list[idx - 1].id : null, next: idx > -1 && idx < list.length - 1 ? list[idx + 1].id : null,
      packGroups: groups, err: err, editable: (o.status === 'needs_review' || o.status === 'held') && App.can('edit'),
      rows: [
        { key: 'product', label: '상품·옵션', raw: o.raw.lines.map(function (l) { return esc(l.pname) + (l.option ? ' · ' + esc(l.option) : ''); }).join('<br>'),
          ai: o.processed.lines.map(function (l) { return esc(l.out) + ' <span class="muted num code">' + l.sku + '</span>' + (l.changed ? ' <span class="chg">변경</span>' : ''); }).join('<br>'),
          changed: o.processed.lines.some(function (l) { return l.changed; }) || o.raw.lines.some(function (l) { return HG.SKU[l.sku].product.parts; }) },
        { key: 'qty', label: '수량', raw: o.raw.lines.map(function (l) { return l.qty + '개 × ' + won(l.price); }).join('<br>'),
          ai: o.processed.lines.map(function (l) { return l.shipQty + l.unit + (l.changed && /→/.test(l.changed) && /[0-9]+(박스|포)/.test(l.changed) ? ' <span class="chg">변경</span>' : ''); }).join('<br>'), changed: o.processed.lines.some(function (l) { return l.changed && /(박스|포)/.test(l.changed); }) || o.processed.lines.length !== o.raw.lines.length },
        { key: 'memo', label: '주문메모', raw: o.raw.memo ? '“' + esc(o.raw.memo) + '”' : '<span class="muted">없음</span>', ai: o.processed.memoApplied ? esc(o.processed.memoApplied) + (memoChanged ? ' <span class="chg">변경</span>' : '') : '<span class="muted">반영할 내용 없음</span>', changed: memoChanged },
        { key: 'recipient', label: '수령인·연락처', raw: (o.raw.recipient ? esc(o.raw.recipient) : '<span class="miss">수령인 없음</span>') + ' · ' + (o.raw.phone ? '<span class="num">' + o.raw.phone + '</span>' : '<span class="miss">연락처 없음</span>'), ai: err.phone || err.recipient ? '<span class="errv">' + esc(err.phone || err.recipient) + '</span>' : '<span class="okv">확인됨 · AI에 보내지 않음</span>', changed: !!(err.phone || err.recipient), error: !!(err.phone || err.recipient) },
        { key: 'address', label: '배송지', raw: esc(o.raw.address.trim() || '—'), ai: err.address ? '<span class="errv">' + esc(err.address) + '</span>' : '<span class="okv">형식 확인됨 · AI에 보내지 않음</span>', changed: !!err.address, error: !!err.address },
        { key: 'hope', label: '배송 희망일', raw: '<span class="num">' + HG.fmtDay(o.raw.hope) + '</span>', ai: err.hope ? '<span class="errv">' + esc(err.hope) + '</span>' : '<span class="okv">출고 가능</span>', changed: !!err.hope, error: !!err.hope },
        { key: 'pack', label: '포장 순서', raw: '<span class="muted">—</span>', ai: groups.map(function (g, i) { return (i + 1) + '. ' + esc(g); }).join('<br>'), changed: false }
      ]
    };
  }
  App.detailModel = detailModel;
  App.hopeOptions = hopeOptions;
  // 편집 칸(배치와 무관하게 같은 data-edit 이름을 쓴다)
  App.editFields = function (M, opt) {
    opt = opt || {};
    var o = M.o, dis = M.editable ? '' : ' disabled';
    var skuOpts = function (cur) { return Object.keys(HG.SKU).filter(function (k) { return k !== 'ST-NT3'; }).map(function (k) { return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + esc(HG.SKU[k].out) + '</option>'; }).join(''); };
    var lines = o.processed.lines.map(function (l, i) {
      return '<div class="edit-line"><div class="field"><label for="e-sku-' + i + '">출고 상품 ' + (o.processed.lines.length > 1 ? (i + 1) : '') + '</label><select class="select" id="e-sku-' + i + '" data-edit="sku" data-i="' + i + '"' + dis + '>' + skuOpts(l.sku) + '</select></div>' +
        '<div class="field"><label for="e-qty-' + i + '">출고 수량(' + esc(l.unit) + ')</label><input class="input num" id="e-qty-' + i + '" type="number" min="1" max="99" inputmode="numeric" data-edit="qty" data-i="' + i + '" value="' + l.shipQty + '"' + dis + '></div></div>';
    }).join('');
    var memo = '<div class="field"><label for="e-memo">출고 메모</label><input class="input" id="e-memo" type="text" data-edit="memo" value="' + esc(o.processed.memoApplied) + '" placeholder="포장·배송 요청"' + dis + '></div>';
    var extra = '';
    if (M.err.address) extra += '<div class="field"><label for="e-address">배송지 보완</label><input class="input" id="e-address" type="text" data-edit="address" value="' + esc(o.raw.address.trim()) + '" aria-invalid="true" aria-describedby="e-address-e"' + dis + '><p class="err-text" id="e-address-e"><i class="i i-excl" aria-hidden="true"></i>' + esc(M.err.address) + ' — 상세주소까지 입력하세요</p></div>';
    if (M.err.phone) extra += '<div class="field"><label for="e-phone">연락처</label><input class="input num" id="e-phone" type="tel" data-edit="phone" value="" placeholder="010-0000-0000" aria-invalid="true" aria-describedby="e-phone-e"' + dis + '><p class="err-text" id="e-phone-e"><i class="i i-excl" aria-hidden="true"></i>연락처가 비어 있습니다 — 채널 주문서에서 확인해 입력하세요</p></div>';
    if (M.err.recipient) extra += '<div class="field"><label for="e-recipient">수령인</label><input class="input" id="e-recipient" type="text" data-edit="recipient" value="" placeholder="이름" aria-invalid="true" aria-describedby="e-recipient-e"' + dis + '><p class="err-text" id="e-recipient-e"><i class="i i-excl" aria-hidden="true"></i>수령인이 비어 있습니다</p></div>';
    if (M.err.hope) extra += '<div class="field"><label for="e-hope">배송 희망일</label><select class="select" id="e-hope" data-edit="hope"' + dis + '>' + hopeOptions(o.raw.hope) + '</select><p class="err-text" id="e-hope-e"><i class="i i-excl" aria-hidden="true"></i>' + esc(M.err.hope) + '</p></div>';
    return (opt.extraFirst ? extra + lines + memo : lines + memo + extra);
  };
  App.detailActions = function (M) {
    var reason = !App.can('edit') ? '조회 권한은 확정할 수 없습니다' : '';
    return '<div class="detail-actions"><p class="hint" data-why aria-live="polite">' + esc(reason) + '</p><div class="btns">' +
      btn('보류', { act: 'hold', disabled: !M.editable }) + btn('수정 후 확정', { action: 'edit-confirm', disabled: true }) + btn('확정', { primary: true, action: 'confirm', disabled: !M.editable }) + '</div></div>';
  };
  App.detailHead = function (M, back) {
    var o = M.o;
    return '<p class="crumb"><a class="link crumb-link" href="' + (back || '#/review') + '">검수 대기</a> <i class="i i-right" aria-hidden="true"></i> 검수 상세</p>' +
      '<div class="page-head"><h1 class="num">' + o.id + '</h1><div class="pos num">' + (M.idx > -1 ? '<span>' + (M.idx + 1) + ' / ' + M.total + '</span>' : '') +
      btn('', { sm: true, icon: true, ic: 'left', aria: '이전 검수 주문', href: M.prev ? '#/review/' + M.prev : null, disabled: !M.prev }) + btn('', { sm: true, icon: true, ic: 'right', aria: '다음 검수 주문', href: M.next ? '#/review/' + M.next : null, disabled: !M.next }) + '</div></div>' +
      '<div class="meta-line">' + App.badge(CH[o.channel], 'plain') + App.excBadge(o) + (o.status === 'held' ? '<span>보류 사유: ' + esc(o.holdReason || '') + '</span>' : '') + (o.status === 'confirmed' ? App.badge('확정', 'ok') : '') + '<span>담당 ' + esc(HG.nameOf(o.assignee)) + '</span><span class="num">수집 ' + HG.fmt(o.collected_at) + '</span><span class="num">AI 판단 ' + HG.fmt(o.ai_at) + '</span><span class="num">결제 ' + won(o.total) + '</span></div>' +
      (App.justDone && App.justDone.next === o.id ? '<p class="done-line" role="status"><i class="i i-check" aria-hidden="true"></i><span>주문 <span class="num">' + esc(App.justDone.id) + '</span> ' + esc(App.justDone.label) + ' · 다음 주문으로 넘어왔습니다</span><b class="num">검수 대기 ' + App.justDone.left + '건 남음</b></p>' : '');
  };
  App.aiSent = function (M) {
    var o = M.o;
    return '<ul class="sent">' + o.ai.input.map(function (x) { return '<li><i class="i i-check" aria-hidden="true"></i>' + esc(x) + '</li>'; }).join('') + o.ai.excluded.map(function (x) { return '<li class="ex"><i class="i i-x" aria-hidden="true"></i>' + esc(x) + ' <span>전송 제외</span></li>'; }).join('') + '</ul>';
  };
  App.aiReason = function (M) {
    var o = M.o;
    return '<p class="reason">' + esc(o.ai.reason) + '</p><p class="conf num">신뢰도 ' + Math.round(o.ai.confidence * 100) + '% · ' + (M.t ? esc(M.t.name) + ' 기준 검수 필요' : '자동확정') + '</p>';
  };

  // 편집·확정 동작 연결
  function bindDetail(el, M) {
    var o = M.o;
    var why = el.querySelector('[data-why]'), bConfirm = el.querySelector('[data-action=confirm]'), bEdit = el.querySelector('[data-action=edit-confirm]'), bHold = el.querySelector('[data-act=hold]');
    function collect() {
      var edits = [], blocking = 0;
      el.querySelectorAll('[data-edit]').forEach(function (inp) {
        var k = inp.dataset.edit, i = +inp.dataset.i, v = inp.value.trim();
        if (k === 'sku' && v !== o.processed.lines[i].sku) edits.push({ field: '출고 상품', before: o.processed.lines[i].out, after: HG.SKU[v].out, apply: (function (ii, vv) { return function (oo) { oo.processed.lines[ii].sku = vv; oo.processed.lines[ii].out = HG.SKU[vv].out; oo.processed.lines[ii].unit = HG.SKU[vv].unit; }; })(i, v) });
        if (k === 'qty' && +v !== o.processed.lines[i].shipQty && +v > 0) edits.push({ field: '출고 수량', before: o.processed.lines[i].out + ' ' + o.processed.lines[i].shipQty + o.processed.lines[i].unit, after: o.processed.lines[i].out + ' ' + v + o.processed.lines[i].unit, apply: (function (ii, vv) { return function (oo) { oo.processed.lines[ii].shipQty = +vv; }; })(i, v) });
        if (k === 'memo' && v !== o.processed.memoApplied) edits.push({ field: '출고 메모', before: o.processed.memoApplied || '(없음)', after: v || '(없음)', apply: function (oo) { oo.processed.memoApplied = v; } });
        if (k === 'address') { var okA = v.length >= 12 && v !== o.raw.address.trim() && /\d/.test(v.split(' ').slice(-1)[0] + v) && /(호|층|동|상가)/.test(v.slice(o.raw.address.trim().length)) ; if (!okA) blocking++; setErr(inp, !okA); if (v !== o.raw.address.trim()) edits.push({ field: '배송지', before: o.raw.address.trim(), after: v, apply: function (oo) { oo.raw.address = v; } }); }
        if (k === 'phone') { var okP = /^01[016789]-?\d{3,4}-?\d{4}$/.test(v); if (!okP) blocking++; setErr(inp, !okP); if (v) edits.push({ field: '연락처', before: '(비어 있음)', after: v, apply: function (oo) { oo.raw.phone = v; } }); }
        if (k === 'recipient') { var okR = v.length >= 2; if (!okR) blocking++; setErr(inp, !okR); if (v) edits.push({ field: '수령인', before: '(비어 있음)', after: v, apply: function (oo) { oo.raw.recipient = v; } }); }
        if (k === 'hope') { var d = +v, okH = d >= 29 && d <= 34 && d !== 32; setErr(inp, !okH, true); if (d !== o.raw.hope) edits.push({ field: '배송 희망일', before: HG.fmtDay(o.raw.hope), after: HG.fmtDay(d), apply: function (oo) { oo.raw.hope = d; } }); }
      });
      return { edits: edits, blocking: blocking };
    }
    function setErr(inp, bad, soft) {
      inp.setAttribute('aria-invalid', bad ? 'true' : 'false');
      var e = document.getElementById(inp.id + '-e'); if (!e) return;
      if (!bad) e.innerHTML = ''; else if (!e.innerHTML) e.innerHTML = '<i class="i i-excl" aria-hidden="true"></i>' + (soft ? '출고할 수 없는 날짜입니다' : '값을 확인하세요');
    }
    function sync() {
      if (!M.editable) return;
      var c = collect();
      el.querySelectorAll('.edit-line .field, .field').forEach(function () {});
      var hasEdit = c.edits.length > 0;
      var dis1 = hasEdit || c.blocking > 0, dis2 = !hasEdit || c.blocking > 0;
      bConfirm.setAttribute('aria-disabled', dis1 ? 'true' : 'false');
      bEdit.setAttribute('aria-disabled', dis2 ? 'true' : 'false');
      bConfirm.classList.toggle('primary', !hasEdit); bEdit.classList.toggle('primary', hasEdit);
      why.textContent = c.blocking ? '빨간 칸을 채우면 확정할 수 있습니다' : hasEdit ? '고친 값 ' + c.edits.length + '개 — [수정 후 확정]으로 저장합니다' : '';
      el.querySelectorAll('[data-edit]').forEach(function (inp) { inp.closest('.field').classList.toggle('dirty', c.edits.some(function () { return false; })); });
      return c;
    }
    el.addEventListener('input', function (e) { if (e.target.matches('[data-edit]')) sync(); });
    el.addEventListener('change', function (e) { if (e.target.matches('[data-edit]')) sync(); });
    sync();
    function after(e, label) {
      var nextId = M.next || (HG.pendingList()[0] && HG.pendingList()[0].id);
      App.justDone = { id: o.id, label: label, left: HG.pendingList().length, next: nextId };
      App.toast('주문 ' + o.id + ' ' + label + ' · 검수 대기 ' + HG.pendingList().length + '건 남음', { state: 'confirmed', ms: 6000, action: { label: '되돌리기', fn: function () { App.justDone = null; HG.undoConfirm(o.id, me()); App.toast('확정을 되돌렸습니다 · ' + o.id + ' 검수 대기로 복귀'); location.hash = '#/review/' + o.id; App.rerender(); } } });
      location.hash = nextId ? '#/review/' + nextId : '#/review';
    }
    if (bConfirm) bConfirm.addEventListener('click', function () {
      if (bConfirm.getAttribute('aria-disabled') === 'true') return;
      var e = HG.confirmOrder(o.id, me()); if (e) after(e, '확정했습니다');
    });
    if (bEdit) bEdit.addEventListener('click', function () {
      if (bEdit.getAttribute('aria-disabled') === 'true') return;
      var c = collect(); if (!c.edits.length || c.blocking) return;
      var e = HG.confirmOrder(o.id, me(), c.edits); if (e) after(e, '수정 후 확정했습니다');
    });
    if (bHold) bHold.addEventListener('click', function () {
      if (bHold.getAttribute('aria-disabled') === 'true') return;
      App.dialog({ title: '보류 · ' + o.id, desc: '보류한 주문은 검수 대기 목록 맨 아래로 갑니다.', body: '<div class="field"><label for="hd-r">보류 사유</label><input class="input" id="hd-r" name="r" type="text" value="고객에게 요청 내용 확인 중"><p class="err-text" id="hd-r-e"></p></div>', okLabel: '보류', onOk: function (f) {
        if (!f.r.value.trim()) { document.getElementById('hd-r-e').textContent = '사유를 입력하세요'; return false; }
        HG.holdOrder(o.id, me(), f.r.value.trim()); if (M.next) App.justDone = { id: o.id, label: '보류했습니다', left: HG.pendingList().length, next: M.next }; App.toast(o.id + ' 보류 — 검수 대기 맨 아래로 옮겼습니다'); location.hash = M.next ? '#/review/' + M.next : '#/review';
      } });
    });
  }
  App.bindDetail = bindDetail;

  function detail(m, q) {
    var o = HG.order(decodeURIComponent(m[1]));
    if (!o) return null;
    var M = detailModel(o);
    var view = detailView(M);
    return { title: '검수 상세 ' + o.id, crumb: o.id, html: view.html, mount: function (el) { bindDetail(el, M); } };
  }
  // 검수 상세 배치: 같은 행에 원본|AI 판단을 놓는 비교 표(좁은 폭에서는 행마다 원본 → AI로 쌓음) + 아래 고정 동작 줄
  function detailView(M) {
    var rows = M.rows.map(function (r) {
      return '<tr class="' + (r.changed ? 'changed' : '') + (r.error ? ' error' : '') + '"><th scope="row">' + esc(r.label) + (r.changed ? '<span class="sr"> (차이 있음)</span>' : '') + '</th><td class="wrap" data-l="원본"><div class="v">' + r.raw + '</div></td><td class="wrap" data-l="AI 판단"><div class="v">' + r.ai + '</div></td></tr>';
    }).join('');
    var html = App.detailHead(M) +
      '<section data-compare class="cmp1" aria-label="원본 주문과 AI 판단 비교"><div class="tbl-wrap"><table class="tbl cmp-tbl"><colgroup><col style="width:160px"><col><col></colgroup><thead><tr><th>항목</th><th>원본 주문 · ' + App.CH[M.o.channel] + '</th><th>AI 판단 · 가공 결과</th></tr></thead><tbody>' + rows + '</tbody></table></div></section>' +
      '<section class="two"><div class="lead"><h2>판단 근거</h2>' + App.aiReason(M) + '</div><div><p class="field-label">AI에 보낸 항목</p>' + App.aiSent(M) + '</div></section>' +
      '<section class="two edit-sec"><div class="lead"><h2>값 고치기</h2><p>AI 판단과 다르게 출고해야 할 때만 고칩니다. 고친 값은 이력에 수정 전·후로 남습니다.</p></div><div class="form-grid edit-grid">' + App.editFields(M, { extraFirst: true }) + '</div></section>' +
      '<div class="sticky-actions">' + App.detailActions(M) + '</div>';
    return { html: html };
  }

  /* ================= 출고 양식 ================= */
  var COURIER = '두레택배';
  var FORMS = {
    invoice: { name: HG.FORM_META.invoice.name, desc: '택배 송장 출력용 — 기존 엑셀·구글 시트 양식과 같은 열 순서', cols: ['포장 순번', '주문번호', '수령인', '연락처', '주소', '출고 상품(수량)', '배송 메모'],
      rows: function (list) { return list.map(function (o) { return [o._pack, o.id, o.raw.recipient, o.raw.phone, o.raw.address, o.processed.lines.map(function (l) { return l.out + ' ' + App.lineQty(l); }).join(' + '), [o.raw.memo, o.processed.memoApplied !== '배송 메모로 전달' ? o.processed.memoApplied : ''].filter(Boolean).join(' / ')]; }); } },
    logistics: { name: HG.FORM_META.logistics.name, desc: '물류사(3PL) 출고 요청 — 상품 줄 단위, SKU·포장 그룹 포함', cols: ['출고번호', '주문번호', 'SKU', '품목명', '출고 수량', '단위', '포장 그룹', '수령인', '주소'],
      rows: function (list) { var out = [], k = 0; list.forEach(function (o) { o.processed.lines.forEach(function (l) { k++; out.push(['S' + HG.ymd(28) + '-' + ('00' + k).slice(-3), o.id, l.sku, l.out, l.shipQty, l.unit, HG.PACKING.filter(function (p) { return p.key === HG.CAT_GROUP[HG.SKU[l.sku].product.cat]; })[0].name, o.raw.recipient, o.raw.address]); }); }); return out; } },
    ship_godo: { name: HG.FORM_META.ship_godo.name, channel: 'godo', desc: '고도몰 관리자 일괄 발송처리 업로드 양식', cols: ['주문번호', '택배사', '송장번호', '발송일'],
      rows: function (list) { return list.filter(function (o) { return o.channel === 'godo'; }).map(function (o) { return [o.id, COURIER, o.tracking || '', HG.fmtDay(28)]; }); } },
    ship_smartstore: { name: HG.FORM_META.ship_smartstore.name, channel: 'smartstore', desc: '스마트스토어 판매자센터 엑셀 일괄 발송 양식', cols: ['상품주문번호', '배송방법', '택배사', '송장번호'],
      rows: function (list) { return list.filter(function (o) { return o.channel === 'smartstore'; }).map(function (o) { return [o.id.replace('HG-', '') + '01', '택배', COURIER, o.tracking || '']; }); } }
  };
  App.FORMS = FORMS;
  App.exportModel = function (key) {
    var f = FORMS[key], list = HG.exportTargets(), rows = f.rows(list);
    var logs = HG.state.exports.filter(function (e) { return HG.dayOf(e.at) === 28 || HG.dayOf(e.at) === 27; }).sort(function (a, b) { return b.at - a.at; }).slice(0, 6);
    var g = list.filter(function (o) { return o.channel === 'godo'; }).length;
    return { key: key, f: f, list: list, rows: rows, logs: logs, godo: g, smartstore: list.length - g, needsTracking: !!f.channel && list.some(function (o) { return !o.tracking; }) };
  };
  App.previewTable = function (X, max) {
    max = max || 12;
    return '<div class="tbl-wrap"><table class="tbl" data-list><thead><tr>' + X.f.cols.map(function (c, i) { return '<th' + ((c === '수량' || c === '출고 수량' || c === '포장 순번') ? ' class="r"' : '') + '>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (X.rows.length ? X.rows.slice(0, max).map(function (r) { return '<tr>' + r.map(function (v, i) { var c = X.f.cols[i]; var mw = { '주소': 210, '출고 상품(수량)': 250, '배송 메모': 150, '품목명': 220 }[c];
            var cls = (c === '수량' || c === '출고 수량' || c === '포장 순번') ? ' class="r"' : mw ? ' class="ellip" style="max-width:' + mw + 'px" title="' + esc(v) + '"' : /번호|SKU|연락처|발송일/.test(c) ? ' class="t"' : ''; return '<td' + cls + '>' + (v === '' ? '<span class="muted">—</span>' : esc(v)) + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + X.f.cols.length + '" class="muted">대상 주문이 없습니다</td></tr>') +
      '</tbody></table></div><p class="hint" style="margin-top:8px">' + (X.rows.length > max ? '미리보기 ' + max + '행 / 전체 ' + X.rows.length + '행 — 내려받으면 전체가 들어갑니다' : '전체 ' + X.rows.length + '행') + '</p>';
  };
  App.exportLogs = function (X) {
    if (!X.logs.length) return '<p class="hint">아직 만든 양식이 없습니다</p>';
    return '<ul class="rows ex-logs">' + X.logs.map(function (e) { var nw = App.justMade === e.id; return '<li' + (nw ? ' class="new" data-new' : '') + '><div class="grow"><div class="nm">' + esc(e.label) + ' ' + (e.file ? App.badge('파일', 'plain') : App.badge('구글 시트', 'ok')) + (nw ? ' ' + App.badge('방금 만듦', 'warn') : '') + '</div><p class="ds num">' + HG.fmt(e.at) + ' · ' + esc(HG.nameOf(e.actor)) + (e.file ? ' · ' + esc(e.file) : '') + '</p></div><span class="val">' + e.rows + '행</span></li>'; }).join('') + '</ul>';
  };
  App.doDownload = function (X) {
    if (!App.can('edit')) return;
    var round = HG.state.exports.filter(function (e) { return HG.dayOf(e.at) === 28 && e.form === X.key && e.file; }).length + 1;
    var file = HG.formFile(X.key, 28, round);
    App.download(file, [X.f.cols].concat(X.rows));
    var form = X.key.indexOf('ship_') === 0 ? 'ship' : X.key;
    App.justMade = HG.markForm(form, X.f.channel || '', me(), X.rows.length, X.f.name, file).id;
    App.toast(file + ' · ' + X.rows.length + '행 내려받기', { icon: 'download' });
    App.rerender();
  };
  App.doSheet = function (X, btnEl) {
    if (!App.can('edit')) return;
    btnEl.setAttribute('aria-disabled', 'true'); btnEl.querySelector('[data-visual]').innerHTML = '<span class="spinner" style="border-color:rgba(17,24,39,.2);border-top-color:#111827"></span>시트에 보내는 중…';
    setTimeout(function () {
      var e = HG.markForm('invoice', '', me(), X.rows.length, '송장 시트(구글 시트)', ''); App.justMade = e.id;
      HG.state.sheet = { at: e.at, rows: X.rows.length }; HG.save();
      App.toast('시트 반영 완료 · ' + X.rows.length + '행 · ' + HG.fmtTime(e.at));
      App.rerender();
    }, 1000);
  };
  // 출고 양식 배치: 밑줄 탭(양식별 행 수) → 선택 양식 제목 줄과 동작 → 미리보기 표 → 생성 기록
  function exportView(X) {
    var can = App.can('edit');
    var tabs = [['invoice', '송장(엑셀·구글 시트)', '송장'], ['logistics', '물류사', '물류사'], ['ship_godo', '발송처리 · 고도몰', '발송 · 고도몰'], ['ship_smartstore', '발송처리 · 스마트스토어', '발송 · 스마트스토어']];
    var today = HG.state.exports.filter(function (e) { return HG.dayOf(e.at) === 28 && e.form === X.key; }).sort(function (a, b) { return b.at - a.at; });
    var lastFile = today.filter(function (e) { return e.file; })[0], lastSheet = today.filter(function (e) { return !e.file; })[0];
    var st = [];
    if (X.key === 'invoice') st.push(lastSheet ? '<span><i class="i i-check" aria-hidden="true"></i>구글 시트 반영 <span class="num">' + HG.fmtTime(lastSheet.at) + ' · ' + lastSheet.rows + '행</span></span>' : '<span>구글 시트 오늘 반영 전</span>');
    st.push(lastFile ? '<span><i class="i i-check" aria-hidden="true"></i>마지막 내려받기 <span class="num">' + HG.fmtTime(lastFile.at) + ' · ' + esc(lastFile.file) + '</span></span>' : '<span>오늘 내려받기 전</span>');
    var html = '<div class="page-head"><h1>출고 양식</h1></div>' +
      '<div class="tabs ex-tabs" role="tablist" aria-label="양식 종류">' + tabs.map(function (t) { var n = FORMS[t[0]].rows(X.list).length; return '<button type="button" role="tab" data-form="' + t[0] + '" aria-selected="' + (X.key === t[0]) + '"><span class="tl">' + t[1] + '</span><span class="ts">' + t[2] + '</span><span class="cnt num" aria-label="' + n + '행">' + n + '</span></button>'; }).join('') + '</div>' +
      '<div class="ex-head"><div class="grow"><h2 class="h2">' + esc(X.f.name) + ' <span class="num">· ' + X.rows.length + '행</span></h2>' +
      '<p class="ex-sub">' + esc(X.f.desc) + '</p><p class="ex-sub num">대상 ' + X.list.length + '건(고도몰 ' + X.godo + ' · 스마트스토어 ' + X.smartstore + ') · 열 ' + X.f.cols.length + '개 · 포장 기준 순서로 정렬</p>' +
      (X.needsTracking ? '<p class="warnline"><i class="i i-info" aria-hidden="true"></i>송장 양식을 먼저 내려받으면 송장번호가 채워집니다</p>' : '') + '</div>' +
      '<div class="ex-side"><div class="ex-act">' + (X.key === 'invoice' ? btn('구글 시트로 보내기', { act: 'sheet', ic: 'sheet', disabled: !can || !X.rows.length }) : '') + btn('내려받기', { primary: true, act: 'download', ic: 'download', disabled: !can || !X.rows.length }) + '</div>' +
      '<p class="ex-state" data-export-state aria-live="polite">' + st.join('') + '</p>' + (!can ? '<p class="hint">조회 권한은 양식을 만들 수 없습니다</p>' : '') + '</div></div>' +
      App.previewTable(X) +
      '<section class="two" style="margin-top:40px"><div class="lead"><h2>생성 기록</h2><p>오늘과 어제 만든 양식입니다. 같은 날 다시 만들면 차수가 올라갑니다.</p></div>' + App.exportLogs(X) + '</section>';
    return { html: html };
  }
  var exportKey = 'invoice';
  App.exportKey = function (k) { if (k) exportKey = k; return exportKey; };
  function exportPage() {
    var X = App.exportModel(exportKey);
    var view = exportView(X);
    return { title: '출고 양식', html: view.html, mount: function (el) {
      el.querySelectorAll('[data-form]').forEach(function (b) {
        if (b.tagName === 'SELECT' || b.tagName === 'INPUT') b.addEventListener('change', function () { exportKey = b.value; App.rerender(); });
        else b.addEventListener('click', function () { exportKey = b.dataset.form; App.rerender(); });
      });
      var d = el.querySelector('[data-act=download]'); if (d) d.addEventListener('click', function () { if (d.getAttribute('aria-disabled') !== 'true') App.doDownload(X); });
      var s = el.querySelector('[data-act=sheet]'); if (s) s.addEventListener('click', function () { if (s.getAttribute('aria-disabled') !== 'true') App.doSheet(X, s); });
    } };
  }

  /* ================= 이력 ================= */
  var hs = { type: [], who: [], period: ['7d'], q: '', page: 1 };
  var ACT = { auto: ['자동확정', 'ok'], confirm: ['확정', 'ok'], edit: ['수정 후 확정', 'warn'], hold: ['보류', ''], assign: ['담당 지정', 'plain'], rule: ['규칙 변경', 'plain'], export: ['내려받기', 'plain'], undo: ['되돌림', ''] };
  var PERIOD = { today: '오늘', '7d': '최근 7일', all: '전체' };
  function hsFiltered() {
    var p = hs.period[0] || 'all', q = hs.q.trim();
    return HG.historySorted().filter(function (e) {
      var d = HG.dayOf(e.at);
      if (p === 'today' && d !== 28) return false;
      if (p === '7d' && d < 22) return false;
      if (hs.type.length && hs.type.indexOf(e.type) < 0) return false;
      if (hs.who.length && hs.who.indexOf(e.actor) < 0) return false;
      if (q && (e.orderId || '').indexOf(q) < 0 && (e.text || '').indexOf(q) < 0) return false;
      return true;
    });
  }
  function histText(e) {
    if (e.type === 'edit') return '<span class="muted">' + esc(e.field) + ':</span> <s>' + esc(e.before) + '</s> → <b style="font-weight:500;color:#111827">' + esc(e.after) + '</b>' + (e.text && e.text !== '수정 후 확정' ? ' <span class="muted">· ' + esc(e.text) + '</span>' : '');
    return esc(e.text);
  }
  function history() {
    var list = hsFiltered(), pages = Math.max(1, Math.ceil(list.length / PER)); if (hs.page > pages) hs.page = pages;
    var pageList = list.slice((hs.page - 1) * PER, hs.page * PER);
    var actors = [['ai', 'AI 자동확정']].concat(HG.state.accounts.map(function (a) { return [a.id, a.name]; }));
    var html = head('이력') +
      '<div class="toolbar">' + hChip('type', '행위', hs.type, function (k) { return ACT[k][0]; }) + hChip('who', '처리자', hs.who, HG.nameOf) + hChip('period', '기간', hs.period, function (k) { return PERIOD[k]; }) +
      '<label class="search" data-search><i class="i i-search" aria-hidden="true"></i><span class="sr">주문번호·내용 검색</span><input type="search" placeholder="주문번호·내용" value="' + esc(hs.q) + '"></label><span class="grow"></span>' + btn('엑셀 내려받기', { sm: true, ic: 'download', act: 'csv' }) + '</div>' +
      (list.length ? '<div class="tbl-wrap"><table class="tbl" data-list><thead><tr><th>시각</th><th>행위</th><th>주문번호</th><th>채널</th><th>처리자</th><th>내용(수정 전 → 후)</th></tr></thead><tbody>' +
        pageList.map(function (e) {
          var a = ACT[e.type] || [e.type, ''];
          return '<tr><td class="t">' + HG.fmt(e.at) + '</td><td><span class="badge ' + a[1] + '" data-badge data-action-type="' + e.type + '">' + a[0] + '</span></td><td>' + (e.orderId ? (HG.order(e.orderId) && (HG.order(e.orderId).status === 'needs_review' || HG.order(e.orderId).status === 'held') ? '<a class="oid" href="#/review/' + e.orderId + '">' + e.orderId + '</a>' : '<span class="strong t">' + e.orderId + '</span>') : '<span class="muted">' + (e.count ? e.count + '건' : '—') + '</span>') + '</td><td>' + (e.channel ? CH[e.channel] : '<span class="muted">—</span>') + '</td><td>' + esc(HG.nameOf(e.actor)) + '</td><td class="ellip" style="max-width:420px" title="' + esc((e.before ? e.before + ' → ' + e.after + ' · ' : '') + e.text) + '">' + histText(e) + '</td></tr>';
        }).join('') + '</tbody></table></div><div class="tbl-foot"><span>시각 최신순 · 확정·수정 기록은 지울 수 없습니다</span>' + App.pager(hs.page, PER, list.length) + '</div>'
        : '<div class="empty" style="margin-top:12px"><p>조건에 맞는 기록이 없습니다</p>' + btn('필터 지우기', { act: 'clear' }) + '</div>');
    return { title: '이력', html: html, mount: function (el) {
      var opts = { type: Object.keys(ACT).map(function (k) { return [k, ACT[k][0]]; }), who: actors, period: Object.keys(PERIOD).map(function (k) { return [k, PERIOD[k]]; }) };
      el.querySelectorAll('[data-filter]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          var key = chip.dataset.filter, single = key === 'period';
          App.popover(chip, opts[key].map(function (op) { return '<label><input type="' + (single ? 'radio' : 'checkbox') + '" name="pf" value="' + op[0] + '"' + (hs[key].indexOf(op[0]) > -1 ? ' checked' : '') + '>' + esc(op[1]) + '</label>'; }).join(''), function (e) {
            if (e.type !== 'change') return;
            var v = e.target.value; if (single) hs[key] = [v]; else { var i = hs[key].indexOf(v); if (e.target.checked && i < 0) hs[key].push(v); if (!e.target.checked && i > -1) hs[key].splice(i, 1); }
            hs.page = 1; App.closePop(); App.rerender();
          });
        });
      });
      var si = el.querySelector('[data-search] input');
      si.addEventListener('input', function () { hs.q = si.value; hs.page = 1; App.rerender(); var n2 = document.querySelector('[data-search] input'); n2.focus(); });
      el.querySelectorAll('[data-page]').forEach(function (p) { p.addEventListener('click', function () { if (p.getAttribute('aria-disabled') === 'true') return; hs.page = +p.dataset.page; App.rerender(); }); });
      var cl = el.querySelector('[data-act=clear]'); if (cl) cl.addEventListener('click', function () { hs = { type: [], who: [], period: ['all'], q: '', page: 1 }; App.rerender(); });
      el.querySelector('[data-act=csv]').addEventListener('click', function () {
        var rows = [['시각', '행위', '주문번호', '채널', '처리자', '항목', '수정 전', '수정 후', '내용']].concat(list.map(function (e) { return [HG.fmt(e.at), (ACT[e.type] || [e.type])[0], e.orderId || '', e.channel ? CH[e.channel] : '', HG.nameOf(e.actor), e.field || '', e.before || '', e.after || '', e.text || '']; }));
        var file = '검수이력_' + HG.ymd(28) + '.csv';
        App.download(file, rows); App.toast(file + ' · ' + list.length + '행 내려받기', { icon: 'download' });
      });
    } };
  }
  function hChip(key, label, values, nameFn) {
    var on = values.length > 0 && !(key === 'period' && false);
    return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-filter="' + key + '" aria-haspopup="menu" aria-expanded="false"><span data-visual><i class="i ' + (on ? 'i-cal' : 'i-plus') + '" aria-hidden="true"></i>' + esc(label) + (on ? ': <b>' + esc(values.length > 1 ? nameFn(values[0]) + ' 외 ' + (values.length - 1) : nameFn(values[0])) + '</b>' : '') + '<i class="i i-down caret" aria-hidden="true"></i></span></button>';
  }

  /* ================= 운영 매뉴얼 ================= */
  function manual() {
    var html = head('운영 매뉴얼', '', '채널 수집이나 시트 연계가 멈췄을 때 출고를 이어 가는 절차입니다.') +
      '<section class="two" style="margin-top:12px"><div class="lead"><h2>장애 시 수작업 전환</h2><p>자동 수집이 실패하면 수집 기록에 빨간 \'실패\' 배지가 붙습니다. 그 회차 주문은 아래 순서로 받습니다.</p></div><ol class="steps">' +
      [['실패 회차 확인', '주문 수집 › 수집 기록에서 실패 사유를 봅니다. 인증 만료면 [다시 수집]을 한 번 누릅니다.'],
       ['채널 관리자에서 주문 내려받기', '고도몰 관리자 › 주문 리스트, 스마트스토어 판매자센터 › 발주 확인에서 해당 시간대 주문을 엑셀로 받습니다.'],
       ['수작업 주문 양식에 붙여 넣기', '아래 \'수작업 주문 양식\' 열 순서대로 붙여 넣고 담당자가 메모·주소를 직접 확인합니다.'],
       ['출고 양식 만들기', '양식 파일을 출고 담당에게 넘기고, 복구 후 자동 수집이 같은 주문을 다시 가져오면 주문번호로 중복을 지웁니다.']].map(function (s, i) { return '<li><span class="no">' + (i + 1) + '</span><div><b>' + s[0] + '</b><p>' + s[1] + '</p></div></li>'; }).join('') +
      '</ol></section>' +
      '<section class="two"><div class="lead"><h2>양식 위치</h2><p>수작업 때 쓰는 빈 양식입니다. 열 순서가 출고 양식과 같습니다.</p></div><ul class="rows">' +
      '<li><div class="grow"><div class="nm">수작업 주문 양식</div><p class="ds">주문번호·채널·상품·옵션·수량·메모·수령인·연락처·주소·희망일</p></div>' + btn('내려받기', { sm: true, ic: 'download', act: 'tpl', attrs: ' data-tpl="manual"' }) + '</li>' +
      '<li><div class="grow"><div class="nm">송장 양식(빈 양식)</div><p class="ds">출고 양식 › 송장과 같은 7열</p></div>' + btn('내려받기', { sm: true, ic: 'download', act: 'tpl', attrs: ' data-tpl="invoice"' }) + '</li></ul></section>' +
      '<section class="two"><div class="lead"><h2>구글 시트 반영이 안 될 때</h2><p>시트 권한이 바뀌면 반영이 멈춥니다.</p></div><div><p>출고 양식 › [내려받기]로 같은 열의 엑셀 파일을 받아 시트에 직접 붙여 넣습니다. 생성 기록에 \'파일\'로 남아 어느 회차를 수작업으로 넣었는지 이력에서 확인할 수 있습니다.</p></div></section>';
    return { title: '운영 매뉴얼', html: html, mount: function (el) {
      el.querySelectorAll('[data-act=tpl]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.dataset.tpl === 'manual') App.download('수작업주문양식.csv', [['주문번호', '채널', '상품명', '옵션명', '수량', '주문메모', '수령인', '연락처', '주소', '배송 희망일']]);
          else App.download('송장양식_빈양식.csv', [FORMS.invoice.cols]);
          App.toast('양식을 내려받았습니다', { icon: 'download' });
        });
      });
    } };
  }

  root.HG_STAFF = { home: home, collect: collect, batchView: batchView, review: review, detail: detail, exportPage: exportPage, history: history, manual: manual };
})(window);
