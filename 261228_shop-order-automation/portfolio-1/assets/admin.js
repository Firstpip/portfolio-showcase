/* 관리자 화면(admin.html): 정확도 리포트·기준정보(매핑표·포장 기준·예외 유형)·계정·권한 */
(function (root) {
  'use strict';
  var HG = root.HG, App = root.App, esc = App.esc, n = App.n, btn = App.btn, CH = App.CH, ROLE = App.ROLE;
  var PER = 20;
  function me() { return App.user().id; }
  function head(title, right, sub) { return '<div class="page-head"><h1>' + esc(title) + '</h1>' + (right || '') + '</div>' + (sub ? '<p class="page-sub">' + sub + '</p>' : ''); }
  function delta(cur, prev, unit, invert) {
    var d = unit === '분' ? Math.round(cur) - Math.round(prev) : cur - prev, up = invert ? d < 0 : d > 0;
    var t = (d > 0 ? '+' : d < 0 ? '−' : '±') + (unit === '%p' ? Math.abs(d * 100).toFixed(1) + '%p' : unit === '분' ? Math.abs(Math.round(d)) + '분' : n(Math.abs(d)) + (unit || ''));
    return '<span class="delta ' + (d === 0 ? '' : up ? 'up' : 'down') + '">' + t + '</span>';
  }
  function barRow(label, v, max, right) {
    return '<div class="bar-row"><div class="top"><span>' + esc(label) + '</span><span class="v num">' + (right || (n(v) + '<span>/' + n(max) + '</span>')) + '</span></div><div class="track"><i style="width:' + (max ? Math.min(100, v / max * 100) : 0).toFixed(1) + '%"></i></div></div>';
  }

  /* ================= 정확도 리포트 ================= */
  var cmp = 'week', casePage = 1;
  function accuracy() {
    var a = HG.accuracy(22, 28), p = HG.accuracy(15, 21);
    var cur = HG.dailySeries(HG.dayList(22, 28)), pr = HG.dailySeries(HG.dayList(15, 21));
    var list = HG.cases(22, 28), pages = Math.max(1, Math.ceil(list.length / 10)); if (casePage > pages) casePage = 1;
    var pageList = list.slice((casePage - 1) * 10, casePage * 10);
    function chart(label, val, from, chip, vals, cvals, zero) {
      return '<div class="chart-card"><div class="chart-head"><span class="lbl" style="font-weight:700;color:#111827">' + esc(label) + '</span>' + (cmp === 'week' ? chip : '') + '</div><div class="vals"><span class="num" style="font-size:20px;line-height:28px;color:#111827">' + val + '</span>' + (cmp === 'week' ? '<span class="from">' + from + '</span>' : '') + '</div>' +
        '<div class="chart">' + App.lineChart(vals, cmp === 'week' ? cvals : null, { label: label, zero: zero }) + '</div><div class="chart-axis"><span>2026.12.22</span><span>2026.12.28</span></div></div>';
    }
    var html = head('정확도 리포트', '', '기간 ' + HG.fmtDay(22) + ' – ' + HG.fmtDay(28) + ' · 모든 값은 주문·이력 기록에서 계산합니다') +
      '<dl class="grid3 mt40">' +
      '<div data-metric="autoRate"><div class="stat-head"><dt>자동확정률</dt>' + delta(a.autoRate, p.autoRate, '%p') + '</div><dd class="stat-val"><span data-value="' + (a.autoRate * 100).toFixed(1) + '">' + App.pct(a.autoRate) + '</span><span class="desc">수집 ' + a.total + '건 중 ' + a.auto + '건</span></dd>' +
        '<dd class="bars">' + barRow('고도몰', a.ch.godo.auto, a.ch.godo.total) + barRow('스마트스토어', a.ch.smartstore.auto, a.ch.smartstore.total) + '</dd><dd class="note">채널별 자동확정 / 수집 건수입니다.</dd></div>' +
      '<div data-metric="accuracy"><div class="stat-head"><dt>자동확정 정확도</dt>' + delta(a.accuracy, p.accuracy, '%p') + '</div><dd class="stat-val"><span data-value="' + (a.accuracy * 100).toFixed(1) + '">' + App.pct(a.accuracy) + '</span><span class="desc">출고 완료 ' + a.autoDone + '건 중 오분류 ' + a.mis + '건</span></dd>' +
        '<dd class="bars">' + barRow('고도몰', a.ch.godo.autoDone - a.ch.godo.mis, a.ch.godo.autoDone) + barRow('스마트스토어', a.ch.smartstore.autoDone - a.ch.smartstore.mis, a.ch.smartstore.autoDone) + '</dd><dd class="note">오늘 자동확정분은 출고 후 집계합니다. <button type="button" class="link" data-act="tocases" style="border:0;background:none;padding:0;cursor:pointer;font:inherit">오분류 사례 보기</button></dd></div>' +
      '<div data-metric="reviewRate"><div class="stat-head"><dt>검수비율</dt>' + delta(a.reviewRate, p.reviewRate, '%p', true) + '</div><dd class="stat-val"><span data-value="' + (a.reviewRate * 100).toFixed(1) + '">' + App.pct(a.reviewRate) + '</span><span class="desc">검수 ' + a.review + '건 · 확정 ' + a.reviewedDone + '건</span></dd>' +
        '<dd class="bars">' + barRow('고도몰', a.ch.godo.review, a.ch.godo.total) + barRow('스마트스토어', a.ch.smartstore.review, a.ch.smartstore.total) + '</dd><dd class="note">예외 유형 기준을 바꾸면 다음 수집부터 반영됩니다. <a class="link" href="#/master/exceptions">예외 유형 관리</a></dd></div>' +
      '</dl>' +
      '<h2 class="sec-title mt72">추이</h2><div class="rangebar"><span class="datebox"><i class="i i-cal" aria-hidden="true"></i>' + HG.fmtDay(22) + ' – ' + HG.fmtDay(28) + '</span><span class="lbl">비교</span><span class="selwrap"><select data-act="cmp" aria-label="비교 기간"><option value="week"' + (cmp === 'week' ? ' selected' : '') + '>지난주(2026.12.15 – 12.21)</option><option value="none"' + (cmp === 'none' ? ' selected' : '') + '>비교 안 함</option></select></span></div>' +
      '<div class="grid3 mt40">' +
      chart('수집 건수', n(a.total) + '건', '지난주 ' + n(p.total) + '건', delta(a.total, p.total, '건'), cur.map(function (x) { return x.n; }), pr.map(function (x) { return x.n; }), true) +
      chart('자동확정률', App.pct(a.autoRate), '지난주 ' + App.pct(p.autoRate), delta(a.autoRate, p.autoRate, '%p'), cur.map(function (x) { return x.rate * 100; }), pr.map(function (x) { return x.rate * 100; })) +
      chart('평균 처리시간', Math.round(a.avg) + '분', '지난주 ' + Math.round(p.avg) + '분', delta(a.avg, p.avg, '분', true), cur.map(function (x) { return x.avg; }), pr.map(function (x) { return x.avg; })) +
      '</div>' +
      '<div class="page-head mt64" id="cases"><h2 class="sec-title h2">오분류 사례 · ' + list.length + '건</h2></div><p class="page-sub">자동확정 뒤 담당자가 바로잡은 주문과, 검수에서 AI 판단을 고친 주문입니다. 행을 열면 AI 판단과 담당자 최종 값을 비교합니다.</p>' +
      '<div class="tbl-wrap"><table class="tbl" data-list><thead><tr><th>구분</th><th>주문번호</th><th>채널</th><th>항목</th><th>AI 판단</th><th>담당자 최종</th><th>처리자</th><th>처리 시각</th><th class="act"><span class="sr">열기</span></th></tr></thead><tbody>' +
      pageList.map(function (c) { return '<tr><td>' + (c.kind === 'mis' ? App.badge('자동확정 오류', 'err') : App.badge('검수 수정', 'warn')) + '</td><td class="strong t">' + c.o.id + '</td><td>' + CH[c.o.channel] + '</td><td>' + esc(c.field) + '</td><td class="ellip" style="max-width:170px" title="' + esc(c.ai) + '">' + esc(c.ai) + '</td><td class="ellip" style="max-width:190px;color:#111827" title="' + esc(c.final) + '">' + esc(c.final) + '</td><td>' + esc(HG.nameOf(c.by)) + '</td><td class="t">' + HG.fmt(c.at) + '</td><td class="act">' + btn('열기', { sm: true, act: 'case', attrs: ' data-id="' + c.o.id + '"' }) + '</td></tr>'; }).join('') +
      '</tbody></table></div><div class="tbl-foot"><span>오분류 → 매핑표·예외 유형 수정으로 이어집니다</span>' + App.pager(casePage, 10, list.length) + '</div>';
    return { title: '정확도 리포트', html: html, mount: function (el) {
      el.querySelector('[data-act=cmp]').addEventListener('change', function (e) { cmp = e.target.value; App.rerender(); });
      el.querySelector('[data-act=tocases]').addEventListener('click', function () { document.getElementById('cases').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
      el.querySelectorAll('[data-page]').forEach(function (b) { b.addEventListener('click', function () { if (b.getAttribute('aria-disabled') === 'true') return; casePage = +b.dataset.page; App.rerender(); document.getElementById('cases').scrollIntoView(); }); });
      el.querySelectorAll('[data-act=case]').forEach(function (b) {
        b.addEventListener('click', function () {
          var c = list.filter(function (x) { return x.o.id === b.dataset.id; })[0], o = c.o;
          App.dialog({ title: (c.kind === 'mis' ? '자동확정 오류 · ' : '검수 수정 · ') + o.id, desc: CH[o.channel] + ' · 수집 ' + HG.fmt(o.collected_at) + ' · 처리 ' + HG.nameOf(c.by), okLabel: '닫기',
            body: '<table class="tbl cmp-tbl ro" data-compare><thead><tr><th>항목</th><th>AI 판단</th><th>담당자 최종</th></tr></thead><tbody>' +
              '<tr class="changed"><th scope="row">' + esc(c.field) + '</th><td class="wrap">' + esc(c.ai) + '</td><td class="wrap"><b style="font-weight:500;color:#111827">' + esc(c.final) + '</b> <span class="chg">변경</span></td></tr>' +
              '<tr><th scope="row">주문메모</th><td class="wrap" colspan="2">' + (o.raw.memo ? '“' + esc(o.raw.memo) + '”' : '<span class="muted">없음</span>') + '</td></tr>' +
              '<tr><th scope="row">AI 근거</th><td class="wrap" colspan="2">' + esc(o.ai.reason) + ' <span class="muted num">(신뢰도 ' + Math.round(o.ai.confidence * 100) + '%)</span></td></tr>' +
              '<tr><th scope="row">원인</th><td class="wrap" colspan="2">' + esc(c.note) + '</td></tr></tbody></table>',
            mount: function (f, ov) { ov.querySelector('[data-act=cancel]').style.display = 'none'; ov.querySelector('.dialog').style.maxWidth = '640px'; } });
        });
      });
    } };
  }

  /* ================= 기준정보 ================= */
  function tabs(cur) {
    return '<div class="tabs" role="tablist" aria-label="기준정보">' + [['mapping', '매핑표'], ['packing', '포장 기준'], ['exceptions', '예외 유형']].map(function (t) {
      return '<a role="tab" href="#/master/' + t[0] + '" aria-selected="' + (cur === t[0]) + '">' + t[1] + '</a>';
    }).join('') + '</div>';
  }
  var mp = { channel: [], q: '', page: 1 };
  function mapping() {
    var q = mp.q.trim();
    var list = HG.state.rules.filter(function (r) {
      if (mp.channel.length && mp.channel.indexOf(r.channel) < 0) return false;
      if (q && (r.pname + r.option + r.sku + r.out).indexOf(q) < 0) return false;
      return true;
    });
    var pages = Math.max(1, Math.ceil(list.length / PER)); if (mp.page > pages) mp.page = pages;
    var pageList = list.slice((mp.page - 1) * PER, mp.page * PER);
    var on = mp.channel.length > 0;
    var html = head('기준정보') + tabs('mapping') +
      '<div class="toolbar"><button type="button" class="chip' + (on ? ' on' : '') + '" data-filter="channel" aria-haspopup="menu" aria-expanded="false"><span data-visual><i class="i ' + (on ? 'i-x' : 'i-plus') + '" aria-hidden="true"></i>채널' + (on ? ': <b>' + mp.channel.map(function (c) { return CH[c]; }).join(', ') + '</b>' : '') + '<i class="i i-down caret" aria-hidden="true"></i></span></button>' +
      '<label class="search" data-search><i class="i i-search" aria-hidden="true"></i><span class="sr">상품명·옵션·SKU 검색</span><input type="search" placeholder="상품명·옵션·SKU" value="' + esc(mp.q) + '"></label><span class="grow"></span>' +
      btn('규칙 추가', { primary: true, sm: true, ic: 'plus', act: 'add', action: 'primary', cls: 'sm-primary' }) + '</div>' +
      (list.length ? '<div class="tbl-wrap"><table class="tbl" data-list><thead><tr><th>규칙</th><th>채널</th><th>채널 상품명</th><th>채널 옵션명</th><th>출고 상품명</th><th>SKU</th><th class="r">수량 배수</th><th class="r">적용 건수</th><th>수정일</th></tr></thead><tbody>' +
        pageList.map(function (r) { return '<tr><td class="t muted">' + r.id + '</td><td>' + CH[r.channel] + '</td><td class="ellip" style="max-width:240px" title="' + esc(r.pname) + '">' + esc(r.pname) + '</td><td class="ellip" style="max-width:200px">' + (r.option ? esc(r.option) : '<span class="muted">옵션 없음</span>') + '</td><td class="strong ellip" style="max-width:220px">' + esc(r.out) + '</td><td class="t">' + r.sku + '</td><td class="r">×' + r.mult + '</td><td class="r">' + HG.ruleUse(r) + '</td><td class="t">' + HG.fmt(r.updated).slice(0, 10) + '</td></tr>'; }).join('') +
        '</tbody></table></div><div class="tbl-foot"><span>채널 옵션명이 바뀌면 여기서 규칙을 추가합니다 · 검수 대기 주문에 바로 다시 적용</span>' + App.pager(mp.page, PER, list.length, '개') + '</div>'
        : '<div class="empty" style="margin-top:12px"><p>조건에 맞는 규칙이 없습니다</p></div>');
    return { title: '기준정보 · 매핑표', crumb: '매핑표', html: html, mount: function (el) {
      el.querySelector('[data-filter]').addEventListener('click', function (e) {
        var b = e.currentTarget;
        App.popover(b, [['godo', '고도몰'], ['smartstore', '스마트스토어']].map(function (c) { return '<label><input type="checkbox" value="' + c[0] + '"' + (mp.channel.indexOf(c[0]) > -1 ? ' checked' : '') + '>' + c[1] + '</label>'; }).join(''), function (ev) {
          if (ev.type !== 'change') return; var v = ev.target.value, i = mp.channel.indexOf(v); if (ev.target.checked && i < 0) mp.channel.push(v); if (!ev.target.checked && i > -1) mp.channel.splice(i, 1); mp.page = 1; App.closePop(); App.rerender();
        });
      });
      var si = el.querySelector('[data-search] input');
      si.addEventListener('input', function () { mp.q = si.value; mp.page = 1; App.rerender(); document.querySelector('[data-search] input').focus(); });
      el.querySelectorAll('[data-page]').forEach(function (b) { b.addEventListener('click', function () { if (b.getAttribute('aria-disabled') === 'true') return; mp.page = +b.dataset.page; App.rerender(); }); });
      el.querySelector('[data-act=add]').addEventListener('click', addRuleDialog);
    } };
  }
  function addRuleDialog() {
    var pend = HG.pendingList(), seen = {}, sugg = [];
    pend.forEach(function (o) { o.raw.lines.forEach(function (l) { var k = o.channel + '|' + l.pname + '|' + l.option; if (!seen[k]) { seen[k] = 1; sugg.push({ ch: o.channel, pname: l.pname, option: l.option }); } }); });
    var skuOpts = Object.keys(HG.SKU).filter(function (k) { return k !== 'ST-NT3'; }).map(function (k) { return '<option value="' + k + '">' + esc(HG.SKU[k].out) + ' · ' + k + '</option>'; }).join('');
    var s0 = sugg.filter(function (x) { return x.option; })[0] || sugg[0];
    App.dialog({ title: '매핑 규칙 추가', desc: '채널 옵션명을 출고 상품으로 바꾸는 규칙입니다. 저장하면 같은 옵션의 검수 대기 주문을 다시 가공합니다.',
      body: '<div class="field"><label for="ar-ch">채널</label><select class="select" id="ar-ch" name="ch"><option value="godo"' + (s0.ch === 'godo' ? ' selected' : '') + '>고도몰</option><option value="smartstore"' + (s0.ch === 'smartstore' ? ' selected' : '') + '>스마트스토어</option></select></div>' +
        '<div class="field"><label for="ar-p">채널 상품명</label><input class="input" id="ar-p" name="pname" type="text" list="ar-pl" value="' + esc(s0.pname) + '"><datalist id="ar-pl">' + sugg.map(function (x) { return '<option value="' + esc(x.pname) + '">'; }).join('') + '</datalist></div>' +
        '<div class="field"><label for="ar-o">채널 옵션명</label><input class="input" id="ar-o" name="option" type="text" list="ar-ol" value="' + esc(s0.option) + '"><datalist id="ar-ol">' + sugg.map(function (x) { return '<option value="' + esc(x.option) + '">'; }).join('') + '</datalist><p class="err-text" id="ar-o-e"></p></div>' +
        '<div class="field"><label for="ar-s">출고 상품</label><select class="select" id="ar-s" name="sku">' + skuOpts + '</select></div>' +
        '<div class="field"><label for="ar-m">수량 배수</label><input class="input num" id="ar-m" name="mult" type="number" min="1" max="50" value="1"><p class="hint">출고 수량 = 주문 수량 × 배수</p></div>',
      okLabel: '규칙 추가',
      onOk: function (f) {
        if (!f.pname.value.trim() && !f.option.value.trim()) { document.getElementById('ar-o-e').textContent = '상품명이나 옵션명 중 하나는 입력하세요'; return false; }
        var s = HG.SKU[f.sku.value];
        var touched = HG.addRule({ channel: f.ch.value, pname: f.pname.value.trim(), option: f.option.value.trim(), sku: s.sku, out: s.out, mult: Math.max(1, +f.mult.value || 1) }, me());
        mp = { channel: [], q: '', page: 1 }; App.rerender();
        App.toast('규칙 추가 · 검수 대기 ' + touched + '건 다시 가공');
      } });
  }

  var packDraft = null, mergeDraft = null;
  function packing() {
    if (!packDraft) packDraft = HG.state.packing.slice();
    if (mergeDraft == null) mergeDraft = HG.state.merge || 'same';
    var dirty = packDraft.join() !== HG.state.packing.join() || mergeDraft !== (HG.state.merge || 'same');
    var html = head('기준정보') + tabs('packing') +
      '<section class="two"><div class="lead"><h2>포장 순서</h2><p>출고 양식 미리보기와 송장 순번이 이 순서로 정렬됩니다. 위에 있을수록 먼저 담습니다.</p></div><ul class="rows">' +
      packDraft.map(function (k, i) {
        var p = HG.PACKING.filter(function (x) { return x.key === k; })[0];
        return '<li><span class="no num" style="width:24px;color:#111827;font-weight:600">' + (i + 1) + '</span><div class="grow"><div class="nm">' + esc(p.name) + '</div><p class="ds">' + esc(p.desc) + '</p></div><div style="display:flex;gap:8px">' +
          btn('', { sm: true, icon: true, ic: 'up', aria: p.name + ' 위로', act: 'up', disabled: i === 0, attrs: ' data-i="' + i + '"' }) + btn('', { sm: true, icon: true, ic: 'down', aria: p.name + ' 아래로', act: 'down', disabled: i === packDraft.length - 1, attrs: ' data-i="' + i + '"' }) + '</div></li>';
      }).join('') + '</ul></section>' +
      '<section class="two"><div class="lead"><h2>합포장 기준</h2><p>같은 날 들어온 주문을 한 상자에 담는 조건입니다.</p></div><div><div class="field"><label for="mg">합포장</label><select class="select" id="mg" data-act="merge" style="max-width:420px"><option value="same"' + (mergeDraft === 'same' ? ' selected' : '') + '>수령인·주소·연락처가 모두 같으면 합침</option><option value="addr"' + (mergeDraft === 'addr' ? ' selected' : '') + '>주소만 같아도 합침</option><option value="off"' + (mergeDraft === 'off' ? ' selected' : '') + '>합치지 않음</option></select><p class="hint">냉동 상품은 합포장해도 아이스박스를 따로 씁니다</p></div>' +
      '<div class="form-actions">' + (dirty ? '<span class="hint" style="align-self:center">저장하지 않은 변경이 있습니다</span>' + btn('되돌리기', { act: 'revert' }) : '') + btn('저장', { primary: true, act: 'save', disabled: !dirty }) + '</div></div></section>';
    return { title: '기준정보 · 포장 기준', crumb: '포장 기준', html: html, mount: function (el) {
      el.querySelectorAll('[data-act=up],[data-act=down]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.getAttribute('aria-disabled') === 'true') return;
          var i = +b.dataset.i, j = b.dataset.act === 'up' ? i - 1 : i + 1, x = packDraft[i]; packDraft[i] = packDraft[j]; packDraft[j] = x;
          App.rerender(); var t = document.querySelector('[data-act=' + b.dataset.act + '][data-i="' + j + '"]') || document.querySelector('[data-i="' + j + '"]'); if (t) t.focus();
        });
      });
      el.querySelector('[data-act=merge]').addEventListener('change', function (e) { mergeDraft = e.target.value; App.rerender(); });
      var rv = el.querySelector('[data-act=revert]'); if (rv) rv.addEventListener('click', function () { packDraft = null; mergeDraft = null; App.rerender(); });
      el.querySelector('[data-act=save]').addEventListener('click', function (e) {
        if (e.currentTarget.getAttribute('aria-disabled') === 'true') return;
        HG.state.packing = packDraft.slice(); HG.state.merge = mergeDraft;
        HG.addHistory({ at: HG.tick(1), type: 'rule', orderId: null, channel: '', actor: me(), text: '포장 기준 순서 변경: ' + packDraft.map(function (k) { return HG.PACKING.filter(function (p) { return p.key === k; })[0].name; }).join(' → ') });
        HG.save(); packDraft = null; mergeDraft = null; App.rerender(); App.toast('포장 기준을 저장했습니다 · 출고 양식 정렬에 반영');
      });
    } };
  }

  var excDraft = null, notifyDraft = null;
  function exceptions() {
    if (!excDraft) excDraft = JSON.parse(JSON.stringify(HG.state.excTypes));
    if (!notifyDraft) notifyDraft = Object.assign({}, HG.state.notify);
    var pend = HG.pendingList();
    var dirty = JSON.stringify(excDraft) !== JSON.stringify(HG.state.excTypes) || JSON.stringify(notifyDraft) !== JSON.stringify(HG.state.notify);
    var html = head('기준정보') + tabs('exceptions') +
      '<section class="two"><div class="lead"><h2>예외 유형</h2><p>AI·규칙이 이 유형으로 판단하면 검수 대기로 보냅니다. 사유 문구는 검수 화면과 이력에 그대로 나옵니다.</p></div><div><ul class="exc-list">' +
      HG.EXC_TYPES.map(function (t, i) {
        var d = excDraft.filter(function (x) { return x.key === t.key; })[0], cnt = pend.filter(function (o) { return o.ai.type === t.key; }).length;
        return '<li><div class="exc-h"><span class="nm">' + App.badge(t.name, t.tone) + '</span><span class="hint num">현재 검수 대기 ' + cnt + '건</span></div><p class="ds">감지 조건: ' + esc(t.cond) + '</p>' +
          '<div class="field" style="margin-top:12px"><label for="ex-' + t.key + '">사유 문구</label><input class="input" id="ex-' + t.key + '" type="text" data-k="' + t.key + '" data-f="msg" value="' + esc(d.msg) + '"></div>' +
          '<div class="checkline">' + App.chk('data-k="' + t.key + '" data-f="auto" id="exa-' + t.key + '"' + (d.auto ? ' checked' : ''), t.name + ' 자동확정 허용') + '<label for="exa-' + t.key + '" class="txt">자동확정 허용 <span class="hint">— 켜면 다음 수집부터 이 유형도 자동확정합니다' + (t.key === 'missing' ? '(필수값 누락은 출고 불가라 권하지 않음)' : '') + '</span></label></div></li>';
      }).join('') + '</ul></div></section>' +
      '<section class="two"><div class="lead"><h2>알림</h2><p>담당자 메일로 보내는 알림입니다.</p></div><div><p class="field-label">운영</p><p class="hint" style="margin-top:4px">수집·검수 상태를 알려 줍니다.</p><ul class="checks" style="margin-top:12px">' +
      [['daily', '매일 08:30 검수 대기 요약'], ['failure', '수집 실패 즉시 알림'], ['weekly', '주간 정확도 리포트(월요일)']].map(function (c) { return '<li>' + App.chk('data-n="' + c[0] + '" id="nt-' + c[0] + '"' + (notifyDraft[c[0]] ? ' checked' : ''), c[1]) + '<label class="txt" for="nt-' + c[0] + '">' + c[1] + '</label></li>'; }).join('') + '</ul>' +
      '<div class="form-actions">' + (dirty ? '<span class="hint" style="align-self:center">저장하지 않은 변경이 있습니다</span>' : '') + btn('저장', { primary: true, act: 'save', disabled: !dirty }) + '</div></div></section>' +
      '<section class="two"><div class="lead"><h2>규칙 초기화</h2><p>사유 문구·자동확정 허용·알림을 처음 값으로 되돌립니다. 이력은 지워지지 않습니다.</p></div><div><div class="danger-box"><div><b>예외 유형 기준 초기화</b><p class="hint">되돌린 뒤에는 다시 저장해야 원래대로 돌아옵니다</p></div>' + btn('초기화', { danger: true, act: 'reset' }) + '</div></div></section>';
    return { title: '기준정보 · 예외 유형', crumb: '예외 유형', html: html, mount: function (el) {
      el.addEventListener('input', function (e) { var k = e.target.dataset.k; if (k && e.target.dataset.f === 'msg') { excDraft.filter(function (x) { return x.key === k; })[0].msg = e.target.value; syncSave(); } });
      el.addEventListener('change', function (e) {
        var t = e.target;
        if (t.dataset.f === 'auto') { excDraft.filter(function (x) { return x.key === t.dataset.k; })[0].auto = t.checked; syncSave(); }
        if (t.dataset.n) { notifyDraft[t.dataset.n] = t.checked; syncSave(); }
      });
      function syncSave() {
        var d = JSON.stringify(excDraft) !== JSON.stringify(HG.state.excTypes) || JSON.stringify(notifyDraft) !== JSON.stringify(HG.state.notify);
        var s = el.querySelector('[data-act=save]'); s.setAttribute('aria-disabled', d ? 'false' : 'true');
        var h = s.parentNode.querySelector('.hint'); if (d && !h) s.insertAdjacentHTML('beforebegin', '<span class="hint" style="align-self:center">저장하지 않은 변경이 있습니다</span>'); if (!d && h) h.remove();
      }
      el.querySelector('[data-act=save]').addEventListener('click', function (e) {
        if (e.currentTarget.getAttribute('aria-disabled') === 'true') return;
        var changed = excDraft.filter(function (x) { var o = HG.state.excTypes.filter(function (y) { return y.key === x.key; })[0]; return o.msg !== x.msg || o.auto !== x.auto; });
        HG.state.excTypes = JSON.parse(JSON.stringify(excDraft)); HG.state.notify = Object.assign({}, notifyDraft);
        if (changed.length) HG.addHistory({ at: HG.tick(1), type: 'rule', orderId: null, channel: '', actor: me(), text: '예외 유형 변경: ' + changed.map(function (x) { return HG.excType(x.key).name + (x.auto ? '(자동확정 허용)' : ''); }).join(', ') });
        HG.save(); excDraft = null; notifyDraft = null; App.rerender(); App.toast('예외 유형을 저장했습니다' + (changed.length ? ' · 정확도 리포트 이력에 규칙 변경으로 남음' : ''));
      });
      el.querySelector('[data-act=reset]').addEventListener('click', function () {
        App.dialog({ title: '예외 유형 기준을 초기화할까요?', desc: '사유 문구 5개와 자동확정 허용, 알림 설정이 처음 값으로 돌아갑니다.', okLabel: '초기화', danger: true, onOk: function () {
          HG.state.excTypes = HG.EXC_TYPES.map(function (t) { return { key: t.key, msg: t.msg, auto: false }; }); HG.state.notify = { daily: true, failure: true, weekly: false };
          HG.addHistory({ at: HG.tick(1), type: 'rule', orderId: null, channel: '', actor: me(), text: '예외 유형 기준 초기화' }); HG.save(); excDraft = null; notifyDraft = null; App.rerender(); App.toast('예외 유형 기준을 초기화했습니다');
        } });
      });
    } };
  }

  /* ================= 계정·권한 ================= */
  function accounts() {
    var st = HG.state;
    function roleSel(a, dis) { return '<span class="selwrap"><select data-role="' + a.id + '" aria-label="' + esc(a.name) + ' 역할"' + (dis ? ' disabled' : '') + '>' + Object.keys(ROLE).map(function (r) { return '<option value="' + r + '"' + (a.role === r ? ' selected' : '') + '>' + ROLE[r] + '</option>'; }).join('') + '</select></span>'; }
    var html = head('계정·권한') +
      '<section class="mt40"><div class="page-head" style="align-items:flex-start"><div><h2 class="sec-title h2">담당자</h2><p class="page-sub" style="margin-top:4px">관리자는 담당자를 추가하고 역할을 바꿉니다. 조회 역할은 확정·수정·수집을 할 수 없습니다.</p></div>' + btn('담당자 추가', { primary: true, ic: 'plus', act: 'add', action: 'primary' }) + '</div>' +
      '<ul class="people" style="margin-top:24px">' + st.accounts.map(function (a) {
        var self = a.id === me();
        return '<li data-user-row><span class="avatar lg">' + esc(App.initials(a.name)) + '</span><div class="who"><b>' + esc(a.name) + (self ? ' <span class="hint">(나)</span>' : '') + (a.active ? '' : ' ' + App.badge('비활성', '')) + '</b><span>' + esc(a.id) + '@harugotgan.example · ' + esc(a.title) + '</span></div>' + roleSel(a, self || !a.active) +
          btn('', { sm: true, icon: true, ghost: true, ic: 'vdots', aria: a.name + ' 더보기', act: 'more', attrs: ' data-id="' + a.id + '" aria-haspopup="menu" aria-expanded="false"', disabled: self }) + '</li>';
      }).join('') + '</ul>' + (st.accounts.some(function (a) { return a.id === me(); }) ? '<p class="hint" style="margin-top:8px">내 역할은 다른 관리자만 바꿀 수 있습니다</p>' : '') + '</section>' +
      '<section style="margin-top:48px"><h2 class="sec-title h2">초대 대기</h2><ul class="people" style="margin-top:16px">' + (st.invites.length ? st.invites.map(function (v) {
        return '<li><span class="avatar lg dashed">' + esc(App.initials(v.name)) + '</span><div class="who"><b>' + esc(v.id) + '@harugotgan.example</b><span>' + esc(v.name) + ' · ' + ROLE[v.role] + ' · ' + HG.fmt(v.sent).slice(0, 10) + ' 보냄 · 만료까지 ' + Math.max(0, 7 - (HG.TODAY - HG.dayOf(v.sent))) + '일</span></div>' + btn('다시 보내기', { sm: true, act: 'resend', attrs: ' data-id="' + v.id + '"' }) + '</li>';
      }).join('') : '<li><div class="who"><span>대기 중인 초대가 없습니다</span></div></li>') + '</ul></section>';
    return { title: '계정·권한', html: html, mount: function (el) {
      el.querySelectorAll('[data-role]').forEach(function (s) {
        s.addEventListener('change', function () {
          var a = HG.account(s.dataset.role); a.role = s.value;
          HG.addHistory({ at: HG.tick(1), type: 'rule', orderId: null, channel: '', actor: me(), text: a.name + ' 역할 변경 → ' + ROLE[a.role] });
          HG.save(); App.toast(a.name + '님 역할을 ' + ROLE[a.role] + '(으)로 저장했습니다 · 다음 로그인부터 적용');
        });
      });
      el.querySelector('[data-act=add]').addEventListener('click', function () {
        App.dialog({ title: '담당자 추가', desc: '추가하면 바로 로그인할 수 있습니다. 첫 로그인 때 비밀번호를 정합니다.',
          body: '<div class="field"><label for="ac-n">이름</label><input class="input" id="ac-n" name="nm" type="text" placeholder="예: 오수빈"><p class="err-text" id="ac-n-e"></p></div><div class="field"><label for="ac-i">아이디(메일 앞부분)</label><input class="input" id="ac-i" name="id" type="text" placeholder="예: sb.oh"><p class="err-text" id="ac-i-e"></p></div><div class="field"><label for="ac-r">역할</label><select class="select" id="ac-r" name="role"><option value="staff">담당자</option><option value="viewer">조회</option><option value="admin">관리자</option></select></div>',
          okLabel: '추가', onOk: function (f) {
            var nm = f.nm.value.trim(), id = f.id.value.trim().toLowerCase(), bad = false;
            document.getElementById('ac-n-e').textContent = nm.length < 2 ? '이름을 2자 이상 입력하세요' : '';
            document.getElementById('ac-i-e').textContent = !/^[a-z][a-z0-9.]{2,}$/.test(id) ? '영문 소문자·숫자·점으로 3자 이상' : HG.account(id) ? '이미 있는 아이디입니다' : '';
            if (nm.length < 2 || !/^[a-z][a-z0-9.]{2,}$/.test(id) || HG.account(id)) return false;
            HG.state.accounts.push({ id: id, name: nm, role: f.role.value, title: ROLE[f.role.value], active: true });
            HG.addHistory({ at: HG.tick(1), type: 'rule', orderId: null, channel: '', actor: me(), text: '담당자 추가 ' + nm + '(' + ROLE[f.role.value] + ')' });
            HG.save(); App.rerender(); App.toast(nm + '님을 ' + ROLE[f.role.value] + '(으)로 추가했습니다');
          } });
      });
      el.querySelectorAll('[data-act=more]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.getAttribute('aria-disabled') === 'true') return;
          var a = HG.account(b.dataset.id);
          App.popover(b, '<button type="button" data-m="pw" role="menuitem"><i class="i i-refresh" aria-hidden="true"></i>비밀번호 초기화 메일 보내기</button><button type="button" data-m="toggle" role="menuitem"><i class="i i-' + (a.active ? 'x' : 'check') + '" aria-hidden="true"></i>' + (a.active ? '비활성화' : '다시 활성화') + '</button>', function (e) {
            var m = e.target.closest('[data-m]'); if (!m) return; App.closePop();
            if (m.dataset.m === 'pw') App.toast(a.name + '님에게 비밀번호 초기화 메일을 보냈습니다');
            if (m.dataset.m === 'toggle') {
              if (!a.active) { a.active = true; HG.save(); App.rerender(); App.toast(a.name + '님 계정을 다시 활성화했습니다'); return; }
              App.dialog({ title: a.name + '님 계정을 비활성화할까요?', desc: '로그인할 수 없게 됩니다. 이 계정이 남긴 확정·수정 이력은 그대로 남습니다.', okLabel: '비활성화', danger: true, onOk: function () { a.active = false; HG.addHistory({ at: HG.tick(1), type: 'rule', orderId: null, channel: '', actor: me(), text: a.name + ' 계정 비활성화' }); HG.save(); App.rerender(); App.toast(a.name + '님 계정을 비활성화했습니다'); } });
            }
          }, 'right');
        });
      });
      el.querySelectorAll('[data-act=resend]').forEach(function (b) { b.addEventListener('click', function () { var v = HG.state.invites.filter(function (x) { return x.id === b.dataset.id; })[0]; v.sent = HG.tick(1); HG.save(); App.rerender(); App.toast(v.name + '님에게 초대 메일을 다시 보냈습니다 · 만료 7일'); }); });
    } };
  }

  root.HG_ADMIN = { accuracy: accuracy, mapping: mapping, packing: packing, exceptions: exceptions, accounts: accounts };
})(window);
