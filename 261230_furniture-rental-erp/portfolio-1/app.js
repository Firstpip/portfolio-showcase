/* 렌트온 현장 — 배송기사·현장 물류 앱 */
(function () {
  'use strict';
  var I = window.RICONS;
  I.barcode = '<path d="M4 5v14M7 5v14M10.5 5v14M13 5v14M16.5 5v14M20 5v14"/>';
  I.camera = '<path d="M4 8h3l1.6-2.5h6.8L17 8h3v11H4z"/><circle cx="12" cy="13.2" r="3.4"/>';
  I.image = '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 2.5-2 4.5 3.5"/>';
  I.keyboard = '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h1M9.5 10h1M13 10h1M16.5 10h1M7 14h10"/>';
  I.swap = '<path d="M7 4 3.5 7.5 7 11M3.5 7.5H16M17 13l3.5 3.5L17 20M20.5 16.5H8"/>';
  I.install = '<path d="M4 20h16M6 20V9l6-4 6 4v11M10 20v-5h4v5"/>';
  I.web = '<rect x="3" y="4.5" width="18" height="13" rx="1.5"/><path d="M8.5 20.5h7M12 17.5v3"/>';
  function ic(n, c) { return '<svg class="i ' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (I[n] || '') + '</svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var S, num = RD.num, won = RD.won;
  function save() { RD.save(); }
  function maps() { return { M: RD.mapBy(S.models, 'code'), ST: RD.mapBy(S.sites, 'code'), SH: RD.mapBy(S.shipments, 'code'), A: RD.mapBy(S.assets, 'code') }; }
  function me() { return RD.user(S.appSession.userId); }
  var KIND = { in: ['입고', 'inbox'], return: ['회수', 'undo'], swap: ['교체', 'swap'], load: ['출고 상차', 'truck'], install: ['설치', 'install'], repair: ['수리', 'wrench'], count: ['재고조사', 'qr'] };
  var MODE = { out: '출고', in: '입고', return: '회수', count: '재고조사' };
  var STATUS = { avail: '가용', reserved: '예약', planned: '계약예정', rented: '렌탈', retplan: '회수예정', inspect: '검품 대기', repair: '수리', disposed: '폐기', sold: '매각' };
  var DOW = '일월화수목금토';
  function dlabel(d) { var x = new Date(d + 'T00:00:00'); return d + ' (' + DOW[x.getDay()] + ')'; }
  var clockN = 0;
  function clock() { var base = 14 * 60 + 21 + S.scans.filter(function (s) { return s.date === RD.TODAY && s.time >= '14:21'; }).length + clockN; return RD.pad(Math.floor(base / 60)) + ':' + RD.pad(base % 60); }
  function audit(target, field, from, to) { S.audit.unshift({ at: RD.TODAY + ' ' + clock(), area: '앱 스캔', target: target, field: field, from: from, to: to, by: S.appSession.userId }); }

  // ---------- 틀 크기 ----------
  function fit() {
    var root = document.documentElement, w = innerWidth, h = innerHeight;
    var framed = w >= 600; root.classList.toggle('framed', framed);
    if (!framed) return;
    var fh = Math.min(932, h - 32), scr = fh - 24, s = 1;
    if (scr < 640) { s = (h - 32) / 664; fh = 664; }
    var top = Math.max(16, (h - Math.min(932, h - 32)) / 2);
    root.style.setProperty('--fh', fh + 'px'); root.style.setProperty('--fs', s); root.style.setProperty('--ftop', top + 'px');
  }

  // ---------- 알림·시트 ----------
  var toastT;
  function toast(msg) {
    msg = String(msg).replace(/\s*\((샘플|시연)[^)]*\)/g, '');   // 시연 표기는 바닥글에만
    var old = document.getElementById('toast'); if (old) old.remove(); clearTimeout(toastT);
    var t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    holder().appendChild(t); toastT = setTimeout(function () { t.remove(); }, 2500);
  }
  function holder() { return document.documentElement.classList.contains('framed') ? document.querySelector('.screen') : document.body; }
  var lastFocus;
  function sheet(html, mount) {
    closeSheet(); lastFocus = document.activeElement;
    var ov = document.createElement('div'); ov.className = 'sheet-ov'; ov.id = 'sheet';
    ov.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh-t"><div class="grab"></div>' + html + '</div>';
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('[data-close]')) closeSheet(); });
    holder().appendChild(ov); var f = ov.querySelector('button, a, input'); if (f) f.focus();
    if (mount) mount(ov.querySelector('.sheet'));
    guard();
  }
  function closeSheet() { var s = document.getElementById('sheet'); if (s) { s.remove(); if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); } guard(); }

  // ---------- 공통 조각 ----------
  function top(title, opts) {
    opts = opts || {};
    var l = opts.back ? '<a class="ib" href="' + opts.back + '" aria-label="뒤로">' + ic('chevL') + '</a>' : opts.left || '';
    return '<header class="top"><div class="l">' + l + '</div><h1 data-ui="page-title">' + esc(title) + '</h1><div class="r">' + (opts.right || '') + '</div></header>';
  }
  function avatarBtn() { var u = me(); return '<button type="button" class="ib" data-me aria-label="내 정보 · ' + esc(u.name) + '">' + av(u) + '</button>'; }
  function siteName(code) { var s = maps().ST[code]; return s ? s.name : ''; }
  function chip(t, dark) { return '<span class="chip' + (dark ? ' dark' : '') + '">' + esc(t) + '</span>'; }
  function stHtml(t) {
    if (t.status === 'done') return '<span class="st ok">' + ic('ok', 's16') + '완료 ' + (t.doneAt || '') + '</span>';
    if (t.status === 'fail') return '<span class="st warn">' + ic('warn', 's16') + '미설치</span>';
    return '<span class="st mu">' + (t.time < '14:20' ? '진행 전' : '예정') + '</span>';
  }
  function taskPlace(t) { return t.kind === 'load' && t.place ? t.place + ' → ' + siteName(t.site) : t.site ? siteName(t.site) : t.place; }
  function taskAddr(t) { var s = maps().ST[t.site]; return t.kind === 'load' && t.place ? t.place : s ? s.addr : t.place; }
  // 사진이 없는 직원은 이름 첫 글자 원으로 그린다
  function av(u, size) { var st = size ? ' style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.4) + 'px"' : ''; return u.img ? '<img class="av" src="assets/img/' + u.img + '.webp" alt=""' + st + '>' : '<span class="av ini" aria-hidden="true"' + st + '>' + esc(u.name.slice(0, 1)) + '</span>'; }
  function myTasks() { return S.tasks.filter(function (t) { return !t.by || t.by === S.appSession.userId; }); }
  function myVehicle() { var b = me().branch; return RD.VEHICLES.filter(function (v) { return v.branch === b; })[0] || RD.VEHICLES[0]; }
  function nextTask() { return myTasks().filter(function (t) { return t.status === 'todo'; })[0]; }
  function taskRow(t, extra) {
    var k = KIND[t.kind], nx = nextTask();
    return '<li><a class="row' + (t.status === 'done' ? ' done' : '') + (nx && nx.id === t.id ? ' now' : '') + '" data-ui="list-row" href="#/task/' + t.id + '"><span class="ico">' + ic(k[1], 's28') + '</span><span class="b"><span class="m" style="margin:0 0 4px">' + chip(k[0]) + '<span class="tnum" style="font-size:14px;font-weight:600">' + t.time + '</span></span><span class="t">' + esc(taskPlace(t)) + '</span><span class="s">' + esc(t.items) + '</span></span><span class="e">' + stHtml(t) + (extra || '') + ic('chevR', 's18') + '</span></a></li>';
  }
  function counts() { var done = myTasks().filter(function (t) { return t.status !== 'todo'; }).length, scansToday = S.scans.filter(function (s) { return s.date === RD.TODAY; }).length; return { all: myTasks().length, done: done, left: myTasks().length - done, scans: scansToday }; }
  function sum4(items) { return '<div class="sum">' + items.map(function (x) { return '<div><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div></div>'; }).join('') + '</div>'; }

  // ---------- 홈: 요약 4칸 + 지금 할 일 + 남은 작업·완료 묶음 ----------
  function homePage() {
    var c = counts(), nx = nextTask(), k = nx && KIND[nx.kind];
    var rest = myTasks().filter(function (t) { return t.status === 'todo' && (!nx || t.id !== nx.id); }), done = myTasks().filter(function (t) { return t.status !== 'todo'; });
    return top('홈', { left: avatarBtn() }) + '<div class="pg">' +
      '<div class="pad hd-date">' + dlabel(RD.TODAY) + ' · ' + esc(myVehicle().name) + '</div>' +
      sum4([['오늘 작업', c.all], ['완료', c.done], ['남음', c.left], ['오늘 스캔', c.scans]]) +
      (nx ? '<div class="sh"><h2>지금 할 일</h2></div><div class="now-box"><a class="now-hd" data-ui="list-row" href="#/task/' + nx.id + '"><span class="ico">' + ic(k[1], 's28') + '</span><span class="b"><span class="m">' + chip(k[0], true) + '<b class="tnum">' + nx.time + '</b></span><span class="t">' + esc(taskPlace(nx)) + '</span><span class="s">' + esc(nx.items) + '</span><span class="s">' + esc(taskAddr(nx)) + '</span></span>' + ic('chevR', 's18') + '</a>' +
        (nx.kind === 'load' ? '<a class="btn full" data-ui="btn-primary" href="#/scan" data-mode-go="out">' + ic('barcode') + '스캔으로 상차</a>' : '<a class="btn full" data-ui="btn-primary" href="#/task/' + nx.id + '">작업 열기</a>') + '</div>' : '') +
      '<div class="sh"><h2>남은 작업<span class="n">' + rest.length + '</span></h2></div><ul class="rows" style="border-top:1px solid var(--line)">' + rest.map(function (t) { return taskRow(t); }).join('') + '</ul>' +
      '<div class="sh"><h2>완료<span class="n">' + done.length + '</span></h2><a class="more" href="#/history">처리 내역' + ic('chevR', 's16') + '</a></div><ul class="rows" style="border-top:1px solid var(--line)">' + done.map(function (t) { return taskRow(t); }).join('') + '</ul></div>';
  }

  // ---------- 작업 상세 ----------
  function dispatchOf(t) { return S.dispatches.filter(function (d) { return d.shipment === t.ref; })[0]; }
  function taskPage(id) {
    var t = S.tasks.filter(function (x) { return x.id === id; })[0]; if (!t) return notFound();
    var k = KIND[t.kind], d = dispatchOf(t), s = maps().ST[t.site];
    var act = '';
    if (t.status === 'todo') {
      if (t.kind === 'load') act = '<a class="btn full" data-ui="btn-primary" href="#/scan" data-mode-go="out">' + ic('barcode') + '스캔으로 상차</a>';
      else if (t.kind === 'install') act = '<button type="button" class="btn full" data-ui="btn-primary" data-act="install">' + ic('camera') + '설치 완료 기록</button><button type="button" class="btn sec full" data-act="noinstall">미설치</button>';
      else if (t.kind === 'in' || t.kind === 'return' || t.kind === 'count') act = '<a class="btn full" data-ui="btn-primary" href="#/scan" data-mode-go="' + t.kind + '">' + ic('barcode') + MODE[t.kind] + ' 스캔</a><button type="button" class="btn sec full" data-act="done">작업 완료</button>';
      else act = '<button type="button" class="btn full" data-ui="btn-primary" data-act="done">작업 완료</button>';
    }
    var res = d && d.result && t.kind === 'install' ? d.result : null;
    var ph = ui.photos || [];
    return top(k[0] + ' · ' + t.time, { back: '#/home' }) + '<div class="pg">' +
      '<div class="path">' + ic(k[1], 's16') + esc(t.ref) + '</div><h2 class="dname">' + esc(taskPlace(t)) + '</h2>' +
      '<div class="meta2"><div><div class="l">시각</div><div class="v tnum">' + t.time + '</div></div><div><div class="l">상태</div><div class="v">' + stHtml(t) + '</div></div><div><div class="l">고객·현장</div><div class="v">' + esc(s ? s.code : t.place) + '</div></div><div><div class="l">차량</div><div class="v">' + esc(d ? RD.vehicle(d.vehicle).name : myVehicle().name) + '</div></div></div>' +
      '<dl class="kv" style="margin-top:8px"><div><dt>주소</dt><dd>' + esc(taskAddr(t)) + '</dd></div><div><dt>품목</dt><dd>' + esc(t.items) + '</dd></div>' + (t.kind === 'load' ? '<div><dt>상차 스캔</dt><dd class="tnum">' + loadDone() + ' / 10</dd></div>' : '') + '</dl>' +
      (d && d.note ? '<div class="note">' + ic('info', 's18') + '<span>' + esc(d.note) + '</span></div>' : '') +
      (ui.installing && t.status === 'todo' ? '<div class="sh"><h2>설치 사진<span class="n">' + ph.length + ' / 3</span></h2></div><div class="photos">' + [0, 1, 2].map(function (i) { return '<button type="button" data-photo="' + i + '" aria-label="사진 ' + (i + 1) + (ph[i] ? ' 첨부됨' : ' 첨부') + '">' + (ph[i] ? '<img src="assets/img/' + ph[i] + '.webp" alt="">' : ic('camera', 's28')) + '</button>'; }).join('') + '</div><div class="actions"><button type="button" class="btn full" data-ui="btn-primary" data-act="install-save"' + (ph.length ? '' : ' disabled') + '>완료 기록 저장</button><button type="button" class="btn sec full" data-act="install-cancel">취소</button></div>' :
        (res ? '<div class="sh"><h2>완료 기록</h2></div><dl class="kv"><div><dt>결과</dt><dd>' + (res.state === 'installed' ? '<span class="st ok">' + ic('ok', 's16') + '설치 완료</span>' : '<span class="st warn">' + ic('warn', 's16') + '미설치 · ' + esc(res.reason) + '</span>') + '</dd></div><div><dt>기록 시각</dt><dd class="tnum">' + esc(res.at) + '</dd></div>' + (res.revisit ? '<div><dt>재방문일</dt><dd>' + esc(res.revisit) + '</dd></div>' : '') + '</dl>' + (res.photos && res.photos.length ? '<div class="photos" style="margin-top:12px">' + res.photos.map(function (p) { return '<button type="button" tabindex="-1" aria-hidden="true" style="border-style:solid"><img src="assets/img/' + p + '.webp" alt=""></button>'; }).join('') + '</div>' : '') + '<p class="foot">ERP 웹 배송·설치 화면에도 반영되었습니다.</p>' : '<div class="actions">' + act + '</div>')) + '</div>';
  }
  function loadDone() { var sh = maps().SH['SH-2612-044']; return sh ? sh.lines[0].scanned.length : 0; }

  // ---------- 스캔 ----------
  var ui = { mode: 'out', step: 'ready', asset: null, state: null, msg: '', photos: [] };
  function target(mode) {
    var m = maps();
    if (mode === 'out') { var sh = m.SH['SH-2612-044']; var pool = S.assets.filter(function (a) { return a.ref === 'SH-2612-044' && a.status === 'reserved'; }); return { ref: sh.code, title: '출고 ' + sh.code, sub: siteName(sh.site) + ' · ' + m.M['CH-MSH-02'].name, done: sh.lines[0].scanned.length, total: sh.lines[0].qty, next: pool[0], pool: pool }; }
    if (mode === 'in') { var po = S.purchases.filter(function (p) { return p.code === 'PO-2612-007'; })[0]; po.scanned = po.scanned || []; return { ref: po.code, title: '입고 ' + po.code, sub: '부품·가구 입고 · ' + po.lines.map(function (l) { return l.model + ' ×' + l.qty; }).join(', '), done: po.scanned.length, total: po.lines.reduce(function (s, l) { return s + l.qty; }, 0), next: null, po: po }; }
    if (mode === 'return') { var rtk = myTasks().filter(function (x) { return x.kind === 'return' && x.status === 'todo'; })[0] || myTasks().filter(function (x) { return x.kind === 'return'; })[0]; var rt = S.returns.filter(function (r) { return r.code === (rtk ? rtk.ref : 'RT-2612-009'); })[0]; var rmods = rt.lines.map(function (l) { return l.model; }); var pool2 = S.assets.filter(function (a) { return a.site === rt.site && a.status === 'retplan' && rmods.indexOf(a.model) >= 0; }); var rq = rt.lines.reduce(function (t, l) { return t + l.qty; }, 0), rd = rt.lines.reduce(function (t, l) { return t + l.returned; }, 0); return { ref: rt.code, title: '회수 ' + rt.code, sub: siteName(rt.site) + ' · ' + rt.lines.map(function (l) { return m.M[l.model].name + ' ×' + l.qty; }).join(', '), done: rd, total: rq, next: pool2[0], pool: pool2, rt: rt }; }
    var counted = S.scans.filter(function (s) { return s.mode === 'count' && s.ref === 'STK-2612-03'; }).map(function (s) { return s.asset; });
    var stk = S.stocktakes.filter(function (x) { return x.code === 'STK-2612-03'; })[0], stkM = stk.lines.map(function (l) { return l.model; });
    var pool3 = S.assets.filter(function (a) { return a.branch === stk.branch && stkM.indexOf(a.model) >= 0 && (a.status === 'avail' || a.status === 'repair' || a.status === 'inspect') && counted.indexOf(a.code) < 0; });
    return { ref: stk.code, title: '재고조사 ' + stk.code, sub: RD.BRANCHES.filter(function (b) { return b.id === stk.branch; })[0].name + ' 창고 실사', done: counted.length, total: stk.lines.reduce(function (t, l) { return t + l.book; }, 0), next: pool3[0], pool: pool3 };
  }
  function newInAsset(t) { var po = t.po, i = po.scanned.length, line = po.lines[0].qty > i ? po.lines[0] : po.lines[1]; var n = S.assets.filter(function (a) { return a.model === line.model; }).length + 1; return { code: line.model + '-' + RD.pad(n, 4), model: line.model, branch: po.branch, status: 'new', site: null, ref: po.code, inDate: RD.TODAY, hist: [] }; }
  function scanPage() {
    var t = target(ui.mode), m = maps();
    var seg = '<div class="seg" role="group" aria-label="스캔 모드">' + Object.keys(MODE).map(function (k) { return '<button type="button" data-ui="scan-mode" data-mode="' + k + '" aria-pressed="' + (ui.mode === k) + '">' + MODE[k] + '</button>'; }).join('') + '</div>';
    var tgt = '<div class="target" style="margin-top:12px"><span class="b"><div class="t">' + esc(t.title) + '</div><div class="s">' + esc(t.sub) + '</div><div class="prog" aria-hidden="true"><i style="width:' + Math.min(100, Math.round(t.done / t.total * 100)) + '%"></i></div></span><b class="tnum" style="font-size:17px">' + t.done + ' / ' + t.total + '</b></div>';
    if (ui.step === 'confirm') {
      var a = ui.asset, md = m.M[a.model];
      return top(MODE[ui.mode] + ' 자산 확인', { left: '<button type="button" class="ib" data-act="scan-back" aria-label="뒤로">' + ic('chevL') + '</button>' }) + '<div class="pg">' +
        '<div class="hero"><img src="assets/img/' + md.img + '.webp" alt="' + esc(md.name) + ' 사진"></div><div class="path">' + ic('cube', 's16') + esc(md.cat.join(' › ')) + '</div><h2 class="dname">' + esc(md.name) + '</h2>' +
        '<div class="meta2"><div><div class="l">자산코드</div><div class="v tnum">' + esc(a.code) + '</div></div><div><div class="l">현재 상태</div><div class="v">' + (a.status === 'new' ? '새 자산(입고 전)' : STATUS[a.status]) + '</div></div><div><div class="l">지점</div><div class="v">' + esc(RD.branch(a.branch).name) + '</div></div><div><div class="l">대상 건</div><div class="v">' + esc(t.ref) + '</div></div></div>' +
        '<div class="actions" style="padding-top:20px"><button type="button" class="btn full" data-ui="btn-primary" data-action="process">' + ic('ok') + MODE[ui.mode] + ' 처리</button><button type="button" class="btn sec full" data-act="scan-back">다시 스캔</button></div></div>';
    }
    if (ui.step === 'result') {
      var r = ui.state, a2 = ui.asset, md2 = a2 && m.M[a2.model];
      var head = r === 'success' ? [ic('ok', 's40'), MODE[ui.mode] + ' 처리 완료', esc(a2.code) + ' · ' + esc(md2.name)] : r === 'duplicate' ? [ic('warn', 's40'), '이미 처리한 자산입니다', esc(ui.msg)] : [ic('err', 's40'), '등록되지 않은 코드입니다', esc(ui.msg)];
      var after = '';
      if (r === 'success' && a2) {
        var stk = RD.stock(S)[a2.model];
        after = '<table class="mini" aria-label="웹 재고 반영"><thead><tr><th>' + esc(a2.model) + ' 웹 재고</th><th class="r">가용</th><th class="r">예약</th><th class="r">렌탈</th></tr></thead><tbody><tr><td>지금</td><td class="r">' + stk.available + '</td><td class="r">' + stk.reserved + '</td><td class="r"><b>' + stk.rented + '</b></td></tr></tbody></table>';
      }
      return top('스캔 결과', { left: '<button type="button" class="ib" data-act="scan-back" aria-label="스캔으로">' + ic('chevL') + '</button>' }) + '<div class="pg">' +
        '<div class="result ' + r + '" data-ui="scan-result" data-state="' + r + '"><div class="big">' + head[0] + '</div><h2>' + head[1] + '</h2><p>' + head[2] + '</p></div>' + tgt + after +
        '<div class="actions"><button type="button" class="btn full" data-ui="btn-primary" data-act="scan-back">' + ic('barcode') + '다음 자산 스캔</button>' + (a2 ? '<a class="btn sec full" data-action="view-web-stock" href="admin.html#/stock?model=' + encodeURIComponent(a2.model) + '">' + ic('web') + '웹 재고에서 보기</a>' : '<button type="button" class="btn sec full" data-act="manual">직접 입력</button>') + '</div></div>';
    }
    var list = (t.pool || []).slice(0, 10);
    return top('스캔', { right: '<a class="ib" href="#/history" aria-label="내역">' + ic('clock') + '</a>' }) + '<div class="pg">' + seg +
      '<div class="cam" aria-label="카메라 화면"><div class="frame"><i></i><i></i><i></i><i></i><span class="line"></span></div><div class="hint">QR·바코드를 틀 안에 맞추세요</div></div>' + tgt +
      '<div class="actions two"><button type="button" class="btn" data-ui="btn-primary" data-action="scan-sample">' + ic('qr') + 'QR 인식</button><button type="button" class="btn sec" data-act="manual">' + ic('keyboard') + '직접 입력</button></div>' +
      (list.length ? '<div class="sh" style="margin-top:8px"><h2>' + (ui.mode === 'count' ? '실사 대상' : '스캔 대기') + '<span class="n">' + (t.pool.length) + '</span></h2></div><ul class="rows" style="border-top:1px solid var(--line)">' + list.map(function (a) { var md = m.M[a.model]; return '<li><a class="row" data-ui="list-row" href="#/asset/' + a.code + '"><img class="ph s56" src="assets/img/' + md.img + '.webp" alt=""><span class="b"><span class="t">' + esc(a.code) + '</span><span class="s">' + esc(md.name) + ' · ' + esc(RD.branch(a.branch).name) + '</span></span><span class="e">' + chip(STATUS[a.status]) + '</span></a></li>'; }).join('') + '</ul>' : '<p class="foot">' + (ui.mode === 'in' ? '발주 ' + esc(t.ref) + '의 새 자산은 스캔할 때 코드가 붙습니다.' : '이 건의 스캔 대기 자산이 없습니다.') + '</p>') + '</div>';
  }
  function scanSample() {
    var t = target(ui.mode);
    if (ui.mode === 'in') { if (t.done >= t.total) { result('duplicate', null, t.ref + ' 입고를 모두 마쳤습니다'); return; } ui.asset = newInAsset(t); ui.step = 'confirm'; render(); return; }
    if (!t.next) { var last = S.scans.filter(function (s) { return s.ref === t.ref; })[0]; result('duplicate', last ? maps().A[last.asset] : null, (last ? last.asset + ' · ' : '') + t.ref + ' 스캔을 모두 마쳤습니다'); return; }
    ui.asset = t.next; ui.step = 'confirm'; render();
  }
  function result(state, asset, msg) { ui.step = 'result'; ui.state = state; ui.asset = asset; ui.msg = msg || ''; render(); }
  function processScan() {
    var a = ui.asset, t = target(ui.mode), from = STATUS[a.status] || '-', to;
    if (ui.mode === 'out') { a.status = 'rented'; a.hist.push([RD.TODAY, '출고', t.ref + ' 앱 출고 스캔']); maps().SH[t.ref].lines[0].scanned.push(a.code); to = '렌탈'; }
    else if (ui.mode === 'in') { a.status = 'avail'; a.hist.push([RD.TODAY, '입고', t.ref + ' 앱 입고 스캔']); S.assets.push(a); t.po.scanned.push(a.code); to = '가용'; }
    else if (ui.mode === 'return') { a.status = 'inspect'; a.site = null; a.ref = t.ref; a.hist.push([RD.TODAY, '회수', t.ref + ' 앱 회수 스캔 · 검품 대기']); var rl = S.returns.filter(function (r) { return r.code === t.ref; })[0].lines.filter(function (l) { return l.model === a.model; })[0]; if (rl) rl.returned++; to = '검품 대기'; }
    else { a.hist.push([RD.TODAY, '재고조사', t.ref + ' 실사 확인']); to = '실사 확인'; }
    var n = S.scans.length + 1;
    S.scans.unshift({ id: 'SC-' + RD.pad(n, 4), date: RD.TODAY, time: clock(), mode: ui.mode, asset: a.code, model: a.model, ref: t.ref, site: a.site || null, by: S.appSession.userId, web: true });
    audit(a.code, '상태', from, to);
    save(); result('success', a);
  }
  function manualSheet() {
    sheet('<h2 id="sh-t">코드 직접 입력</h2><p style="margin:4px 0 0;color:var(--muted);font-size:14px">' + MODE[ui.mode] + ' 모드 · 자산 라벨의 코드를 넣으세요</p><label class="field"><span>자산코드</span><input class="inp" id="mc" data-ui="input" autocomplete="off" placeholder="예: CH-MSH-02-0140" value=""></label><div class="err-msg" id="mc-e" hidden>' + ic('err', 's16') + '<span>코드를 넣으세요</span></div><div class="actions" style="padding:16px 0 0"><button type="button" class="btn full" data-ok>확인</button><button type="button" class="btn sec full" data-close>취소</button></div>', function (el) {
      var inp = el.querySelector('#mc');
      function go() {
        var v = inp.value.trim().toUpperCase(); if (!v) { el.querySelector('#mc-e').hidden = false; inp.focus(); return; }
        closeSheet(); var a = maps().A[v], t = target(ui.mode);
        if (!a) { result('unknown', null, v + ' — 라벨을 다시 확인하거나 사무실에 문의하세요'); return; }
        var dup = S.scans.some(function (s) { return s.asset === v && s.ref === t.ref; });
        if (dup) { result('duplicate', a, v + ' · ' + t.ref + ' 에서 이미 스캔했습니다'); return; }
        var okState = { out: 'reserved', return: 'retplan', count: 'avail', in: 'none' }[ui.mode];
        if (a.status !== okState) { result('duplicate', a, v + ' · 현재 ' + (STATUS[a.status] || a.status) + ' 상태라 ' + MODE[ui.mode] + ' 처리할 수 없습니다'); return; }
        ui.asset = a; ui.step = 'confirm'; render();
      }
      el.querySelector('[data-ok]').addEventListener('click', go);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    });
  }

  // ---------- 재고 ----------
  function stockPage() {
    var br = ui.branch || '', q = (ui.q || '').trim(), stk = RD.stock(S, br || null), m = maps();
    var models = S.models.filter(function (x) { return !/-[UD]$/.test(x.code) && (!q || (x.code + x.name).toUpperCase().indexOf(q.toUpperCase()) >= 0); });
    var tot = { assets: 0, avail: 0, rented: 0, models: 0 };
    S.models.forEach(function (x) { var s = stk[x.code]; tot.assets += s.total; tot.avail += s.available; tot.rented += s.rented; if (s.total && !/-[UD]$/.test(x.code)) tot.models++; });
    return top('재고', { right: '<a class="ib" href="#/scan" aria-label="스캔">' + ic('barcode') + '</a>' }) + '<div class="pg">' +
      '<div class="pad" style="display:grid;grid-template-columns:1fr 132px;gap:8px;padding-top:12px"><label class="sr" for="sq">모델 검색</label><input class="inp" id="sq" data-ui="input" type="search" placeholder="모델명·코드" value="' + esc(q) + '"><label class="sr" for="sb">지점</label><select class="inp" id="sb" style="padding:0 8px"><option value="">전체 지점</option>' + RD.BRANCHES.map(function (b) { return '<option value="' + b.id + '"' + (br === b.id ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('') + '</select></div>' +
      '<div style="margin-top:12px;border-top:1px solid var(--line)">' + sum4([['모델', tot.models], ['자산', num(tot.assets)], ['가용', num(tot.avail)], ['렌탈 중', num(tot.rented)]]) + '</div>' +
      (models.length ? '<ul class="rows">' + models.map(function (x) { var s = stk[x.code]; return '<li><a class="row" data-ui="list-row" href="#/stock/' + x.code + '"><img class="ph" src="assets/img/' + x.img + '.webp" alt=""><span class="b"><span class="t">' + esc(x.name) + '</span><span class="s">' + esc(x.code + ' · ' + x.spec) + '</span><span class="m">' + chip('가용 ' + s.available) + '<span style="font-size:14px;color:var(--muted)">렌탈 ' + s.rented + ' · 예약 ' + s.reserved + '</span></span></span>' + ic('chevR', 's18') + '</a></li>'; }).join('') + '</ul>' :
        '<div class="result" style="padding-top:40px"><p>‘' + esc(q) + '’에 맞는 모델이 없습니다</p><div class="actions"><button type="button" class="btn sec" data-act="clearq">검색어 지우기</button></div></div>') + '</div>';
  }
  function modelPage(code) {
    var m = maps(), x = m.M[code]; if (!x) return notFound();
    var stk = RD.stock(S)[code], list = S.assets.filter(function (a) { return a.model === code && a.status !== 'disposed' && a.status !== 'sold'; });
    var f = ui.af || 'all', shown = list.filter(function (a) { return f === 'all' || a.status === f; });
    return top(x.code, { back: '#/stock' }) + '<div class="pg"><div class="hero"><img src="assets/img/' + x.img + '.webp" alt="' + esc(x.name) + ' 사진"></div><div class="path">' + ic('cube', 's16') + esc(x.cat.join(' › ')) + '</div><h2 class="dname">' + esc(x.name) + '</h2>' +
      '<div class="meta2"><div><div class="l">모델코드</div><div class="v">' + esc(x.code) + '</div></div><div><div class="l">규격</div><div class="v">' + esc(x.spec) + '</div></div><div><div class="l">월 렌탈료</div><div class="v tnum">' + won(x.rent) + '</div></div><div><div class="l">포장 단위</div><div class="v">' + x.pack + '개</div></div></div>' +
      '<div class="circ"><a href="#/scan"><span class="c">' + ic('barcode') + '</span>스캔</a><button type="button" data-act="label" data-code="' + x.code + '"><span class="c">' + ic('print') + '</span>QR 라벨</button><a href="admin.html#/stock?model=' + x.code + '"><span class="c">' + ic('web') + '</span>웹 재고</a></div>' +
      '<table class="mini"><thead><tr><th>상태</th><th class="r">가용</th><th class="r">예약</th><th class="r">렌탈</th><th class="r">회수예정</th><th class="r">불용</th></tr></thead><tbody><tr><td>수량</td><td class="r">' + stk.available + '</td><td class="r">' + stk.reserved + '</td><td class="r">' + stk.rented + '</td><td class="r">' + stk.retplan + '</td><td class="r">' + stk.unusable + '</td></tr></tbody></table>' +
      '<div class="chips">' + [['all', '전체'], ['avail', '가용'], ['reserved', '예약'], ['rented', '렌탈']].map(function (c) { return '<button type="button" data-af="' + c[0] + '" aria-pressed="' + (f === c[0]) + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      '<div class="sh" style="margin-top:8px"><h2>자산<span class="n">' + shown.length + '</span></h2></div><ul class="rows" style="border-top:1px solid var(--line)">' + shown.slice(0, 30).map(function (a) { return '<li><a class="row" data-ui="list-row" href="#/asset/' + a.code + '" style="min-height:64px"><span class="b"><span class="t tnum">' + esc(a.code) + '</span><span class="s">' + esc(RD.branch(a.branch).name + (a.site ? ' · ' + siteName(a.site) : '')) + '</span></span><span class="e">' + chip(STATUS[a.status] || a.status) + '</span>' + ic('chevR', 's18') + '</a></li>'; }).join('') + '</ul>' + (shown.length > 30 ? '<p class="foot">앞 30개만 보입니다 · 전체 ' + shown.length + '개는 웹 자산관리에서</p>' : '') + '</div>';
  }
  function assetPage(code) {
    var m = maps(), a = m.A[code]; if (!a) return notFound();
    var x = m.M[a.model];
    return top(a.code, { back: '#/stock/' + a.model }) + '<div class="pg"><div class="hero"><img src="assets/img/' + x.img + '.webp" alt="' + esc(x.name) + ' 사진"></div><div class="path">' + ic('cube', 's16') + esc(x.cat.join(' › ')) + '</div><h2 class="dname">' + esc(x.name) + '</h2>' +
      '<div class="meta2"><div><div class="l">자산코드</div><div class="v tnum">' + esc(a.code) + '</div></div><div><div class="l">상태</div><div class="v">' + esc(STATUS[a.status] || a.status) + '</div></div><div><div class="l">지점</div><div class="v">' + esc(RD.branch(a.branch).name) + '</div></div><div><div class="l">현장</div><div class="v">' + esc(a.site ? siteName(a.site) : '창고') + '</div></div></div>' +
      '<div class="circ"><a href="#/scan"><span class="c">' + ic('barcode') + '</span>스캔</a><button type="button" data-act="label" data-code="' + a.code + '"><span class="c">' + ic('print') + '</span>QR 라벨</button><a href="admin.html#/assets?q=' + a.code + '"><span class="c">' + ic('web') + '</span>웹에서 보기</a></div>' +
      '<div class="sh"><h2>이동 내역<span class="n">' + RD.histOf(S, a).length + '</span></h2></div><ul class="rows" style="border-top:1px solid var(--line)">' + RD.histOf(S, a).slice().reverse().map(function (h) { return '<li><div class="row" style="cursor:default;min-height:60px"><span class="b"><span class="t" style="font-size:15px">' + esc(h[1]) + '</span><span class="s">' + esc(h[2]) + '</span></span><span class="e tnum">' + h[0] + '</span></div></li>'; }).join('') + '</ul></div>';
  }

  // ---------- 내역 ----------
  function historyPage() {
    var f = ui.hf || 'all', m = maps();
    var list = S.scans.filter(function (s) { return f === 'all' || s.mode === f; });
    var today = S.scans.filter(function (s) { return s.date === RD.TODAY; });
    var cnt = {}; Object.keys(MODE).forEach(function (k) { cnt[k] = today.filter(function (s) { return s.mode === k; }).length; });
    var h = '', last = '';
    list.forEach(function (s) {
      if (s.date !== last) { h += (last ? '</ul>' : '') + '<div class="datehead">' + (s.date === RD.TODAY ? '오늘 · ' : s.date === RD.addDays(RD.TODAY, -1) ? '어제 · ' : '') + dlabel(s.date) + '</div><ul class="rows" style="border-top:1px solid var(--line)">'; last = s.date; }
      var md = m.M[s.model];
      h += '<li><a class="row" data-ui="list-row" href="#/asset/' + s.asset + '"><img class="ph s56" src="assets/img/' + md.img + '.webp" alt=""><span class="b"><span class="m" style="margin:0 0 4px">' + chip(MODE[s.mode]) + '<span class="tnum" style="font-size:14px;font-weight:600">' + s.time + '</span></span><span class="t" style="font-size:15px">' + esc(s.asset) + '</span><span class="s">' + esc(md.name + ' · ' + (s.site ? siteName(s.site) : s.ref)) + '</span></span><span class="e">' + (s.web ? '<span class="st ok">' + ic('ok', 's16') + '웹 반영</span>' : '<span class="st warn">' + ic('warn', 's16') + '대기</span>') + '</span></a></li>';
    });
    if (last) h += '</ul>';
    return top('내역', { right: '<a class="ib" href="#/scan" aria-label="스캔">' + ic('barcode') + '</a>' }) + '<div class="pg">' +
      '<div class="sh" style="margin-top:8px"><h2>오늘 처리 합계</h2><span class="more" style="cursor:default">' + dlabel(RD.TODAY) + '</span></div>' +
      '<table class="mini" style="margin-top:0"><thead><tr>' + Object.keys(MODE).map(function (k) { return '<th>' + MODE[k] + '</th>'; }).join('') + '<th class="r">합계</th></tr></thead><tbody><tr>' + Object.keys(MODE).map(function (k) { return '<td>' + cnt[k] + '</td>'; }).join('') + '<td class="r"><b>' + today.length + '</b></td></tr></tbody></table>' +
      '<div class="chips">' + [['all', '전체 ' + S.scans.length]].concat(Object.keys(MODE).map(function (k) { return [k, MODE[k]]; })).map(function (c) { return '<button type="button" data-hfl="' + c[0] + '" aria-pressed="' + (f === c[0]) + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      (h || '<div class="result" style="padding-top:40px"><p>' + MODE[f] + ' 스캔 내역이 없습니다</p><div class="actions"><button type="button" class="btn sec" data-hfl="all">전체 보기</button></div></div>') + '</div>';
  }

  // ---------- 로그인·내 정보 ----------
  function loginPage() {
    return '<div class="login pg"><div class="logo" aria-hidden="true">R</div><h1 data-ui="page-title">렌트온 현장</h1><p>(주)세온오피스렌탈 배송·물류 앱</p>' +
      '<label class="field"><span>아이디</span><input class="inp" id="lg-id" data-ui="input" autocomplete="username" value="dm.choi"></label><label class="field"><span>비밀번호</span><input class="inp" id="lg-pw" type="password" autocomplete="current-password" value="sample-pass"></label><div class="err-msg" id="lg-e" hidden>' + ic('err', 's16') + '<span>아이디를 확인하세요 (예: dm.choi)</span></div>' +
      '<div class="actions" style="padding:24px 0 0"><button type="button" class="btn full" data-ui="btn-primary" data-act="login">로그인</button></div>' +
      '<div class="sh" style="padding:0;margin-top:16px"><h2 style="font-size:14px">계정 선택</h2></div>' + RD.USERS.filter(function (u) { return u.role === 'driver' || u.role === 'tech' || u.role === 'logistics'; }).map(function (u) { return '<button type="button" class="row" data-acct="' + u.login + '" style="padding:10px 0;min-height:60px">' + av(u) + '<span class="b"><span class="t" style="font-size:15px">' + esc(u.name) + '</span><span class="s">' + esc(RD.ROLE_NAME[u.role] + ' · ' + u.login) + '</span></span></button>'; }).join('') +
      '<p class="foot">시연용 프로토타입 · 샘플 데이터</p></div>';
  }
  function meSheet() {
    var u = me(), c = counts();
    sheet('<div style="display:flex;gap:12px;align-items:center;margin-top:8px">' + av(u, 56) + '<div><h2 id="sh-t" style="margin:0">' + esc(u.name) + '</h2><div style="color:var(--muted);font-size:14px">' + esc(RD.branch(u.branch).name + ' · ' + RD.ROLE_NAME[u.role] + ' · ' + u.login) + '</div></div></div>' +
      '<dl class="kv" style="padding:0;margin-top:12px"><div><dt>배정 차량</dt><dd>' + esc(myVehicle().name) + '</dd></div><div><dt>오늘 작업</dt><dd>' + c.done + ' / ' + c.all + ' 완료</dd></div><div><dt>오늘 스캔</dt><dd>' + c.scans + '건</dd></div></dl>' +
      '<div class="actions" style="padding:16px 0 0"><a class="btn sec full" href="admin.html#/home">' + ic('web') + 'ERP 웹 열기</a><button type="button" class="btn sec full" data-act="logout">' + ic('logout') + '로그아웃</button><button type="button" class="btn ghost full" data-close>닫기</button></div>');
  }
  function notFound() { return top('렌트온 현장', { back: '#/home' }) + '<div class="result"><p>이동할 화면이 없습니다</p><div class="actions"><a class="btn" href="#/home">홈으로</a></div></div>'; }

  // ---------- 라우터 ----------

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
  function route() { var h = location.hash.replace(/^#\/?/, ''); var p = h.split('/'); return { name: p[0] || 'home', param: p.slice(1).join('/') }; }
  function tabbar(cur) {
    var T = [['home', '홈', 'home'], ['scan', '스캔', 'barcode'], ['stock', '재고', 'cube'], ['history', '내역', 'clock']];
    return '<nav class="tabbar" data-ui="tabbar" aria-label="주 메뉴">' + T.map(function (t) { return '<a href="#/' + t[0] + '" data-tab="' + t[0] + '"' + (t[0] === 'scan' ? ' class="scan"' : '') + (cur === t[0] ? ' aria-current="page"' : '') + '>' + (t[0] === 'scan' ? '<span class="sc">' + ic('barcode', 's18') + '</span>' : ic(t[2])) + t[1] + '</a>'; }).join('') + '</nav>';
  }
  var lastRoute = '';
  function render() {
    var r = route(), html, tab = r.name;
    if (!S.appSession.loggedIn) { html = loginPage(); tab = null; }
    else if (r.name === 'home') html = homePage();
    else if (r.name === 'scan') html = scanPage();
    else if (r.name === 'stock') html = r.param ? modelPage(r.param) : stockPage();
    else if (r.name === 'asset') { html = assetPage(r.param); tab = 'stock'; }
    else if (r.name === 'history') html = historyPage();
    else if (r.name === 'task') { html = taskPage(r.param); tab = 'home'; }
    else html = notFound();
    var view = document.getElementById('view');
    var key = location.hash + '|' + ui.step;
    view.innerHTML = html; view.classList.toggle('notab', !tab);
    document.getElementById('tabs').innerHTML = tab ? tabbar(tab) : '';
    if (key !== lastRoute) { view.scrollTop = 0; if (!document.documentElement.classList.contains('framed')) window.scrollTo(0, 0); }
    lastRoute = key;
    document.title = (view.querySelector('h1') ? view.querySelector('h1').textContent + ' · ' : '') + '렌트온 현장';
    guard();
  }

  // ---------- 초기화 단추 가리기(겹치면 숨김, 구역 단위) ----------
  var resetBtn;
  function guard() {
    resetBtn = resetBtn || document.getElementById('kit-reset'); if (!resetBtn) return;
    var framed = document.documentElement.classList.contains('framed');
    document.documentElement.style.setProperty('--kit-reset-bottom', framed ? '16px' : 'calc(72px + env(safe-area-inset-bottom))');
    resetBtn.style.visibility = 'hidden';
    var r = resetBtn.getBoundingClientRect(), pad = 120, hit = !!document.getElementById('sheet');
    if (!hit) {
      var els = document.querySelectorAll('.view a, .view button, .view input, .view select, .tabbar a, .phone');
      for (var i = 0; i < els.length && !hit; i++) {
        var b = els[i].getBoundingClientRect(); if (!b.width) continue;
        if (b.left > r.right || b.right < r.left) continue;
        if (b.top - pad < r.bottom && b.bottom + pad > r.top) hit = true;
      }
    }
    resetBtn.style.visibility = hit ? 'hidden' : '';
  }

  // ---------- 이벤트 ----------
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('[data-me]')) { meSheet(); return; }
    var mg = t.closest('[data-mode-go]'); if (mg) { ui.mode = mg.dataset.modeGo; ui.step = 'ready'; }
    var sm = t.closest('[data-ui=scan-mode]'); if (sm) { ui.mode = sm.dataset.mode; ui.step = 'ready'; render(); return; }
    if (t.closest('[data-action=scan-sample]')) { scanSample(); return; }
    if (t.closest('[data-action=process]')) { processScan(); return; }
    if (t.closest('[data-tab=scan]')) { ui.step = 'ready'; }
    var a = t.closest('[data-act]'); if (!a) { var hfl = t.closest('[data-hfl]'); if (hfl) { ui.hf = hfl.dataset.hfl; render(); } var af = t.closest('[data-af]'); if (af) { ui.af = af.dataset.af; render(); } var ac = t.closest('[data-acct]'); if (ac) { document.getElementById('lg-id').value = ac.dataset.acct; } var ph = t.closest('[data-photo]'); if (ph) { var pics = ['photo-install-desks', 'photo-install-ac', 'photo-install-desks']; ui.photos[+ph.dataset.photo] = pics[+ph.dataset.photo]; ui.photos = ui.photos.filter(Boolean); render(); } return; }
    var k = a.dataset.act, r = route();
    if (k === 'scan-back') { ui.step = 'ready'; ui.asset = null; render(); }
    else if (k === 'manual') manualSheet();
    else if (k === 'clearq') { ui.q = ''; render(); }
    else if (k === 'label') toast('QR 라벨 ' + a.dataset.code + ' 을 차량 프린터로 보냈습니다');
    else if (k === 'logout') { closeSheet(); S.appSession.loggedIn = false; save(); location.hash = '#/login'; render(); }
    else if (k === 'login') { var id = document.getElementById('lg-id').value.trim(), u = RD.USERS.filter(function (x) { return x.login === id; })[0]; if (!u) { document.getElementById('lg-e').hidden = false; return; } S.appSession.userId = u.id; S.appSession.loggedIn = true; save(); location.hash = '#/home'; render(); toast(u.name + ' 님, 로그인했습니다'); }
    else if (k === 'done') { var tk = S.tasks.filter(function (x) { return x.id === r.param; })[0]; tk.status = 'done'; tk.doneAt = clock(); clockN++; save(); toast(KIND[tk.kind][0] + ' 작업을 완료했습니다'); render(); }
    else if (k === 'install') { ui.installing = true; ui.photos = []; render(); }
    else if (k === 'install-cancel') { ui.installing = false; ui.photos = []; render(); }
    else if (k === 'install-save') { var tk2 = S.tasks.filter(function (x) { return x.id === r.param; })[0], d = dispatchOf(tk2); var at = RD.TODAY + ' ' + clock(); d.result = { state: 'installed', at: at, photos: ui.photos.slice(), reason: '', revisit: '', note: '' }; tk2.status = 'done'; tk2.doneAt = clock(); clockN++; S.audit.unshift({ at: at, area: '배송·설치', target: d.shipment, field: '설치 결과', from: '-', to: '설치 완료(사진 ' + ui.photos.length + '장)', by: S.appSession.userId }); ui.installing = false; ui.photos = []; save(); toast('설치 완료를 기록했습니다 — 웹에 반영'); render(); }
    else if (k === 'noinstall') noInstallSheet(r.param);
  });
  function noInstallSheet(id) {
    var reasons = ['고객 부재', '현장 공사 중', '엘리베이터 사용 불가', '품목 불일치'], pick = null;
    sheet('<h2 id="sh-t">미설치 사유</h2><div class="chips" style="padding:12px 0 0;flex-wrap:wrap">' + reasons.map(function (x) { return '<button type="button" data-rs="' + x + '" aria-pressed="false">' + x + '</button>'; }).join('') + '</div><div class="err-msg" id="rs-e" hidden>' + ic('err', 's16') + '<span>사유를 고르세요</span></div><label class="field"><span>재방문일</span><input class="inp" type="date" id="rv" value="' + RD.addDays(RD.TODAY, 1) + '"></label><label class="field"><span>메모</span><input class="inp" id="rm" placeholder="예: 관리실 출입 등록 필요"></label><div class="actions" style="padding:16px 0 0"><button type="button" class="btn full" data-ok>저장</button><button type="button" class="btn sec full" data-close>취소</button></div>', function (el) {
      el.addEventListener('click', function (e) { var b = e.target.closest('[data-rs]'); if (b) { pick = b.dataset.rs; el.querySelectorAll('[data-rs]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); el.querySelector('#rs-e').hidden = true; } });
      el.querySelector('[data-ok]').addEventListener('click', function () {
        if (!pick) { el.querySelector('#rs-e').hidden = false; return; }
        var tk = S.tasks.filter(function (x) { return x.id === id; })[0], d = dispatchOf(tk), at = RD.TODAY + ' ' + clock();
        d.result = { state: 'notInstalled', at: at, photos: [], reason: pick, revisit: el.querySelector('#rv').value, note: el.querySelector('#rm').value };
        tk.status = 'fail'; tk.doneAt = clock(); clockN++;
        S.audit.unshift({ at: at, area: '배송·설치', target: d.shipment, field: '설치 결과', from: '-', to: '미설치 · ' + pick + ' · 재방문 ' + d.result.revisit, by: S.appSession.userId });
        save(); closeSheet(); toast('미설치 사유를 저장했습니다 — 웹 배차 보드에 표시'); render();
      });
    });
  }
  document.addEventListener('input', function (e) { if (e.target.id === 'sq') { ui.q = e.target.value; var pos = e.target.selectionStart; render(); var n = document.getElementById('sq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } } });
  document.addEventListener('change', function (e) { if (e.target.id === 'sb') { ui.branch = e.target.value; render(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
  window.addEventListener('hashchange', function () { closeSheet(); if (route().name !== 'task') { ui.installing = false; } render(); });
  window.addEventListener('resize', function () { fit(); guard(); });
  window.addEventListener('scroll', guard, { passive: true });
  window.addEventListener('storage', function (e) { if (e.key === RD.KEY) { S = RD.reload(); render(); } });

  document.addEventListener('DOMContentLoaded', function () {
    fit(); S = RD.load();
    if (!S.appSession) S.appSession = { userId: 'u09', loggedIn: true };
    document.getElementById('view').addEventListener('scroll', guard, { passive: true });
    if (window.DemoKit && DemoKit.reset) DemoKit.reset({ onReset: function () { RD.reset(); location.hash = '#/home'; location.reload(); } });
    if (!location.hash) location.replace('#/home');
    render();
    setTimeout(guard, 50);
  });
})();
