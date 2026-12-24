/* 공사 목록 · 공사 상세(현황 a·b·c안 / 공사비 / 일지 / 자료) · 현장 QR · 일정 */
(function (root) {
  'use strict';
  var App = root.App, Calc = Moru.Calc, Fmt = Moru.Fmt, esc = Fmt.esc, A = App.actions;

  /* ---------- 공사 목록 ---------- */
  App.route(/^\/projects$/, function (r) {
    var me = App.me(), tab = r.q.get('tab') || 'ing';
    var all = Calc.projectsOf(App.S, me.companyId);
    var list = all.filter(function (p) { return tab === 'all' || (tab === 'ing' ? p.status === '진행 중' : p.status === '완료'); });
    var lastAt = function (p) { var ms = App.S.messages.filter(function (m) { var rm = App.S.rooms.filter(function (x) { return x.id === m.room; })[0]; return rm && rm.projectId === p.id; }); return ms.length ? ms[ms.length - 1].at : p.start; };
    list.sort(function (a, b) { return lastAt(a) < lastAt(b) ? 1 : -1; });
    var body = list.length ? list.map(function (p) {
      var dl = Calc.delays(p);
      return '<a class="row task" href="#/project/' + p.id + '" data-row="project"><span class="l1"><span class="t">' + esc(p.name) + '</span><span class="tm">' + Fmt.when(lastAt(p)) + '</span></span>' +
        '<span class="l2">' + (p.status === '완료' ? App.statusTag('완료') : dl ? '<span class="tag red">지연 ' + dl + '</span>' : App.statusTag('진행 중')) + '<span class="s tnum">공정률 ' + Fmt.pct(Calc.progress(p)) + ' · 예상이익률 ' + Fmt.pct(Calc.margin(App.S, p)) + '</span></span>' +
        '<span class="l3"><span class="m">담당 ' + esc(App.ufull(p.owner)) + ' · ' + Fmt.md(p.start) + ' ~ ' + Fmt.md(p.end) + '</span></span></a>';
    }).join('') : '<div class="empty">' + (tab === 'done' ? '완료된 공사가 없습니다' : '공사가 없습니다') + '</div>';
    return { bar: App.bar({ title: '공사' }) + App.tabs([['ing', '진행 중'], ['done', '완료'], ['all', '전체']], tab, '#/projects?tab='), body: body, tab: 'projects', fab: { action: 'add-project', label: '공사 추가' }, title: '공사' };
  });
  A['add-project'] = function () {
    var me = App.me(), us = App.S.users.filter(function (u) { return u.companyId === me.companyId && !u.partner; });
    App.sheet('공사 추가', '<div class="field"><label for="np-name">공사명</label><input class="inp" id="np-name" placeholder="예: 판교 테크원 4층 인테리어"><div class="errmsg" id="np-err"></div></div>' +
      '<div class="field"><label for="np-owner">공사담당</label><select class="sel" id="np-owner">' + us.map(function (u) { return '<option value="' + u.id + '"' + (u.id === me.id ? ' selected' : '') + '>' + esc(u.name + ' ' + u.title) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="np-start">착공일</label><input class="inp" type="date" id="np-start" value="' + Fmt.addDays(Fmt.todayKey(), 7) + '"></div>' +
      '<div class="field"><label for="np-end">준공 예정일</label><input class="inp" type="date" id="np-end" value="' + Fmt.addDays(Fmt.todayKey(), 67) + '"></div>' +
      '<div class="field"><div class="hint">공사를 등록하면 ERP에 저장되고 공사방이 자동으로 열립니다.</div></div>',
      '<button type="button" class="btn secondary" data-action="close-sheet">취소</button><button type="button" class="btn primary" data-action="add-project-save">등록</button>');
  };
  A['add-project-save'] = function () {
    var nm = document.getElementById('np-name');
    if (!nm.value.trim()) { nm.classList.add('err'); document.getElementById('np-err').innerHTML = icon('alert', 16) + '공사명을 입력하세요'; nm.focus(); nm.oninput = function () { nm.classList.remove('err'); document.getElementById('np-err').innerHTML = ''; }; return; }
    var me = App.me(), id = App.newId('p'), owner = document.getElementById('np-owner').value, s = document.getElementById('np-start').value, e = document.getElementById('np-end').value;
    var name = nm.value.trim();
    App.S.projects.push({ id: id, companyId: me.companyId, name: name, short: name.split(' ')[0], owner: owner, start: s, end: e, status: '진행 중', site: '', trades: [] });
    var rid = App.newId('r'); var members = [owner, me.id, Calc.modeUser[me.companyId]['hq-pm']].filter(function (v, i, a) { return a.indexOf(v) === i; });
    App.S.rooms.push({ id: rid, companyId: me.companyId, kind: 'project', projectId: id, name: name, members: members, createdAt: Fmt.nowIso() });
    App.erpCard(id, '공사가 등록되어 공사방이 열렸습니다', name + ' · 담당 ' + App.uname(owner), '#/project/' + id);
    App.save(); App.closeSheet(); App.go('#/projects'); App.toast('공사를 등록했습니다 · 공사방이 열렸습니다');
  };

  /* ---------- 공사 상세 ---------- */
  function weekDays(offset) {
    var t = Fmt.todayKey(), p = t.split('-'), dow = new Date(+p[0], +p[1] - 1, +p[2]).getDay(), mon = Fmt.addDays(t, -((dow + 6) % 7) + offset * 7);
    var out = []; for (var i = 0; i < 7; i++) out.push(Fmt.addDays(mon, i)); return out;
  }
  function actualEnd(t) { var total = Fmt.diffDays(t.start, t.end); return Fmt.addDays(t.start.slice(0, 10), Math.round(total * t.progress / 100)); }
  function kpiLine(p) {
    return '<div class="kpis" style="padding-top:16px;padding-bottom:16px;border-bottom:1px solid #E8E8E8"><span class="kpi"><b data-kpi="progress">' + Fmt.pct(Calc.progress(p)) + '</b><span>공정률</span></span><span class="kpi"><b data-kpi="margin">' + Fmt.pct(Calc.margin(App.S, p)) + '</b><span>예상이익률</span></span><span class="kpi"><b>' + Calc.delays(p) + '</b><span>지연 공종</span></span></div>';
  }
  function gapPt(t) { return Math.round((Calc.planned(t) - t.progress) * 10) / 10; }
  function statusA(p, wk) {
    var days = weekDays(wk), t = Fmt.todayKey(), WD = Moru.WEEKDAYS, ws = days[0], we = days[6];
    var ti = days.indexOf(t);
    var head = '<tr><th class="nm">공종</th>' + days.map(function (d, i) { return '<th class="' + (d === t ? 'today' : '') + '">' + WD[(i + 1) % 7] + '<br>' + d.slice(8) + '</th>'; }).join('') + '</tr>';
    var rows = p.trades.map(function (tr) {
      var late = Calc.isDelayed(tr), s0 = tr.start.slice(0, 10), e0 = tr.end.slice(0, 10), cell;
      if (e0 < ws || s0 > we) {
        cell = '<span class="gnote">' + (e0 < ws ? (tr.progress >= 100 ? '완료 · ' + Fmt.md(e0) + ' 종료' : '기간 종료 · 진행 ' + tr.progress + '%') : '예정 · ' + Fmt.md(s0) + ' 시작') + '</span>';
      } else {
        var a = Math.max(0, Fmt.diffDays(ws, s0)), z = Math.min(6, Fmt.diffDays(ws, e0));
        var total = Fmt.diffDays(s0, e0) + 1, doneDays = total * tr.progress / 100;
        var fillEnd = Math.min(z + 1, Math.max(a, Fmt.diffDays(ws, s0) + doneDays));
        var fill = Math.max(0, fillEnd - a) / (z + 1 - a) * 100;
        cell = '<span class="gbar' + (late ? ' late' : '') + '" style="left:' + (a / 7 * 100) + '%;width:' + ((z + 1 - a) / 7 * 100) + '%"><i style="width:' + fill + '%"></i></span>';
      }
      var lines = '<span class="glines" aria-hidden="true">' + days.map(function (d, i) { return '<i class="' + (i === ti ? 'today' : '') + '"></i>'; }).join('') + '</span>';
      return '<tr><td class="nm">' + esc(tr.name) + '<small class="' + (late ? 'late' : '') + '">' + tr.progress + '%' + (late ? ' · 지연' : '') + '</small></td><td class="span" colspan="7">' + lines + cell + '</td></tr>';
    }).join('');
    var label = Fmt.md(days[0]) + ' ~ ' + Fmt.md(days[6]);
    return kpiLine(p) + '<div class="weeknav"><a class="ibtn" href="#/project/' + p.id + '?wk=' + (wk - 1) + '" aria-label="이전 주">' + icon('back') + '</a><b>' + (wk === 0 ? '이번 주 · ' : '') + label + '</b><a class="ibtn" href="#/project/' + p.id + '?wk=' + (wk + 1) + '" aria-label="다음 주">' + icon('right') + '</a></div>' +
      '<table class="gantt" aria-label="주간 공정표"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table>' +
      '<div class="gantt-legend"><span><i style="background:#DCE5F7"></i>예정 기간</span><span><i style="background:#125DE6"></i>예정 기간 중 진행한 만큼</span><span><i style="background:#C9372C"></i>지연 공종의 진행</span><span>지연 = 예정보다 10%p 넘게 늦음</span></div>' +
      '<div class="band">최근 실행조정</div>' + adjList(p);
  }
  function adjList(p) {
    var list = App.S.adjustments.filter(function (a) { return a.projectId === p.id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    return list.length ? list.map(App.adjRow).join('') + '<div class="kv"><span>실행예산(승인 반영)</span><b>' + Fmt.won(Calc.execBudget(App.S, p)) + '</b></div><div class="kv"><span>계약금액</span><b>' + Fmt.won(Calc.contract(p)) + '</b></div>' : '<div class="empty">실행조정 내역이 없습니다</div>';
  }
  function costTab(p) {
    var cs = App.S.contracts.filter(function (c) { return c.projectId === p.id; });
    var tc = 0, tp = 0;
    var rows = cs.map(function (c) {
      var pt = App.S.partners.filter(function (x) { return x.id === c.partner; })[0], paid = Calc.paid(c); tc += c.amount; tp += paid;
      var chg = c.changeDocId && Calc.doc(App.S, c.changeDocId) && Calc.doc(App.S, c.changeDocId).status === '진행 중' ? '<small>변경 ' + Fmt.num(c.changeAmount) + ' 품의 중</small>' : '';
      return '<tr><td>' + esc(pt.name) + '<small>' + esc(c.trade) + ' · ' + c.pays.length + '회 지급</small></td><td>' + Fmt.num(c.amount) + chg + '</td><td>' + Fmt.num(paid) + '</td><td>' + Fmt.num(c.amount - paid) + '</td></tr>';
    }).join('');
    var adv = App.S.advances.filter(function (v) { return v.projectId === p.id; });
    var exps = App.S.expenses.filter(function (e) { return e.projectId === p.id; });
    return (cs.length ? '<div class="band">최근 지급 공사비</div><table class="tbl"><thead><tr><th>협력업체</th><th>계약</th><th>지급</th><th>미지급</th></tr></thead><tbody>' + rows + '</tbody><tfoot><tr><td>합계</td><td>' + Fmt.num(tc) + '</td><td>' + Fmt.num(tp) + '</td><td>' + Fmt.num(tc - tp) + '</td></tr></tfoot></table>' : '<div class="empty">공사비 지급 내역이 없습니다</div>') +
      '<div class="band">최근 가지급금</div>' + (adv.length ? '<table class="tbl"><thead><tr><th>받은 사람</th><th>지급</th><th>정산</th><th>잔액</th></tr></thead><tbody>' + adv.map(function (v) {
        var st = v.amount - Calc.advBalance(v);
        return '<tr><td>' + esc(App.ufull(v.user)) + '<small>' + Fmt.md(v.at) + ' 지급</small></td><td>' + Fmt.num(v.amount) + '</td><td>' + Fmt.num(st) + '</td><td>' + Fmt.num(Calc.advBalance(v)) + '</td></tr>';
      }).join('') + '</tbody></table>' : '<div class="empty">가지급금이 없습니다</div>') +
      '<div class="band">현장공사비 지출 ' + exps.length + '</div>' + exps.map(App.expenseRow).join('') +
      '<a class="addrow" href="#/expense/new?p=' + p.id + '">' + icon('plus', 20) + '지출 등록</a>';
  }
  function filesTab(p, folder) {
    var photos = App.S.photos.filter(function (x) { return x.projectId === p.id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var files = App.S.files.filter(function (x) { return x.projectId === p.id; });
    var count = folder ? (folder === '사진' ? photos.length : files.filter(function (f) { return f.folder === folder; }).length) : 3;
    var head = '<div style="display:flex;align-items:center;justify-content:space-between;height:56px;padding:0 8px 0 16px"><b style="font-size:16px;font-weight:600;color:#222">파일 목록 ' + count + '</b><button type="button" class="ibtn" data-action="files-view" aria-pressed="' + !!App.mem.filesGrid + '" aria-label="' + (App.mem.filesGrid ? '목록으로 보기' : '격자로 보기') + '">' + icon(App.mem.filesGrid ? 'doc' : 'grid', 20) + '</button></div>' +
      '<div style="display:flex;align-items:center;gap:8px;height:44px;padding:0 16px 0 8px;border-top:1px solid #E8E8E8;border-bottom:1px solid #E8E8E8;font-size:14px;color:#555">' +
      (folder ? '<a class="ibtn" href="#/project/' + p.id + '?tab=files" aria-label="상위 폴더">' + icon('up', 20) + '</a>' : '<span style="width:44px;display:inline-flex;justify-content:center;color:#999">' + icon('up', 20) + '</span>') +
      '<span aria-hidden="true" style="width:1px;height:16px;background:#CCCCCC"></span><span>' + esc(p.short) + ' 공사</span>' + (folder ? icon('right', 16) + '<span>' + esc(folder) + '</span>' : '') + '</div>';
    if (!folder) {
      var folders = [['사진', photos.length, photos[0]], ['도면', files.filter(function (f) { return f.folder === '도면'; }).length], ['문서', files.filter(function (f) { return f.folder === '문서'; }).length]];
      return head + folders.map(function (f) {
        var last = f[0] === '사진' && photos[0] ? photos[0].at : (files.filter(function (x) { return x.folder === f[0]; })[0] || {}).at;
        return '<a class="row file" href="#/project/' + p.id + '?tab=files&f=' + encodeURIComponent(f[0]) + '" data-row="file"><span class="thumb">' + '<svg width="30" height="26" viewBox="0 0 30 26" aria-hidden="true"><path d="M1 3h10l3 3h15v19H1z" fill="#F7CF63"/></svg>' + '</span>' +
          '<span class="l1"><span class="t">' + f[0] + '</span><span class="tm">' + (last ? Fmt.when(last) : '') + '</span></span><span class="l2"><span class="m">파일 ' + f[1] + '개</span></span></a>';
      }).join('');
    }
    if (folder === '사진' && App.mem.filesGrid) return head + '<div class="photogrid">' + photos.map(function (x) { return '<button type="button" data-action="view-photo" data-img="' + x.img + '" data-title="' + esc(x.title) + '" aria-label="' + esc(x.title) + '"><img src="' + App.img(x.img) + '" alt=""></button>'; }).join('') + '</div><a class="addrow" href="#/photos/new?p=' + p.id + '">' + icon('plus', 20) + '사진 등록</a>';
    if (folder === '사진') return head + photos.map(function (x) {
      return '<button type="button" class="row file" data-row="file" data-action="view-photo" data-img="' + x.img + '" data-title="' + esc(x.title) + '"><img class="thumb" src="' + App.img(x.img) + '" alt=""><span class="l1"><span class="t">' + esc(x.title) + '.jpg</span><span class="tm">' + Fmt.when(x.at) + '</span></span><span class="l2"><span class="m">' + esc(App.uname(x.by)) + ' · ' + esc(x.trade) + '</span></span></button>';
    }).join('') + '<a class="addrow" href="#/photos/new?p=' + p.id + '">' + icon('plus', 20) + '사진 등록</a>';
    return head + files.filter(function (f) { return f.folder === folder; }).map(function (f) {
      return '<button type="button" class="row file" data-row="file" data-action="open-file" data-name="' + esc(f.name) + '"><span class="thumb" style="color:#555">' + icon('file', 24) + '</span><span class="l1"><span class="t">' + esc(f.name) + '</span><span class="tm">' + Fmt.when(f.at) + '</span></span><span class="l2"><span class="m">' + esc(App.uname(f.by)) + ' · ' + f.size + '</span></span></button>';
    }).join('');
  }
  A['files-view'] = function () { App.mem.filesGrid = !App.mem.filesGrid; App.render(true); };
  A['view-photo'] = function (el) {
    App.sheet(el.getAttribute('data-title'), '<img src="' + App.img(el.getAttribute('data-img')) + '" alt="' + esc(el.getAttribute('data-title')) + '" style="display:block;width:100%;aspect-ratio:4/3;object-fit:cover">',
      '<button type="button" class="btn secondary" data-action="forward" data-kind="photo" data-img="' + el.getAttribute('data-img') + '" data-title="' + esc(el.getAttribute('data-title')) + '">대화방에 전달</button><button type="button" class="btn primary" data-action="close-sheet">닫기</button>');
  };
  App.logRow = function (g) {
    return '<a class="row two" href="#/log/' + g.id + '" data-row="log"><span class="l1"><span class="t">' + Fmt.date(g.date) + ' 현장일지</span>' + (g.status === '전송 대기' ? App.statusTag('전송 대기') : '') + '<span class="tm">' + esc(App.ufull(g.author)) + '</span></span><span class="l2"><span class="s">' + esc(g.today) + '</span></span></a>';
  };
  App.route(/^\/project\/(\w+)$/, function (r, m) {
    var p = Calc.project(App.S, m[1]);
    if (!p || p.companyId !== App.co()) return { bar: App.bar({ left: 'back', title: '공사', fallback: '#/projects', right: '' }), body: '<div class="empty">이 회사 계정에서 볼 수 없는 공사입니다</div>', noTabbar: true };
    var tab = r.q.get('tab') || 'status', wk = parseInt(r.q.get('wk') || '0', 10) || 0, body;
    if (tab === 'status') body = p.trades.length ? statusA(p, wk) : '<div class="empty">공종을 ERP에서 등록하면 공정표가 표시됩니다</div>';
    else if (tab === 'cost') body = costTab(p);
    else if (tab === 'logs') { var gs = App.S.logs.filter(function (g) { return g.projectId === p.id; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }); body = (gs.length ? gs.map(App.logRow).join('') : '<div class="empty">작성한 일지가 없습니다</div>') + '<a class="addrow" href="#/log/new?p=' + p.id + '">' + icon('plus', 20) + '현장일지 쓰기</a>'; }
    else body = filesTab(p, r.q.get('f'));
    var room = App.S.rooms.filter(function (x) { return x.projectId === p.id; })[0];
    var right = '<button type="button" class="txtbtn accent" data-action="site-qr" data-id="' + p.id + '" style="font-size:15px">' + icon('qr', 20) + '<span style="margin-left:4px">현장 QR</span></button>';
    var info = '<div style="display:flex;align-items:center;gap:8px;padding:0 8px 0 24px;min-height:44px;font-size:13px;color:#555;border-bottom:1px solid #E8E8E8"><span style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(p.name) + ' · ' + esc(App.ufull(p.owner)) + '</span>' + (room ? '<a class="linkbtn" href="#/room/' + room.id + '">' + icon('chat', 18) + '<span style="margin-left:4px">공사방</span></a>' : '') + '</div>';
    return { bar: App.bar({ left: 'back', title: p.short + ' 공사', fallback: '#/projects', right: right }) + App.tabs([['status', '현황'], ['cost', '공사비'], ['logs', '일지'], ['files', '자료']], tab, '#/project/' + p.id + '?tab='),
      body: info + '<div>' + body + '</div>', tab: 'projects', title: p.name };
  });
  App.qrSvg = function (seed) {
    var n = 25, cells = '', x = 0, s = 0; for (var i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0;
    function rnd() { s = (s * 1103515245 + 12345) >>> 0; return (s >>> 16) & 1; }
    function finder(ox, oy) { return '<rect x="' + ox + '" y="' + oy + '" width="7" height="7" fill="#111"/><rect x="' + (ox + 1) + '" y="' + (oy + 1) + '" width="5" height="5" fill="#fff"/><rect x="' + (ox + 2) + '" y="' + (oy + 2) + '" width="3" height="3" fill="#111"/>'; }
    for (var yy = 0; yy < n; yy++) for (var xx = 0; xx < n; xx++) {
      var inF = (xx < 8 && yy < 8) || (xx > n - 9 && yy < 8) || (xx < 8 && yy > n - 9);
      if (!inF && rnd()) cells += '<rect x="' + xx + '" y="' + yy + '" width="1" height="1"/>';
    }
    return '<svg viewBox="-2 -2 ' + (n + 4) + ' ' + (n + 4) + '" role="img" aria-label="현장 출퇴근 QR 코드"><rect x="-2" y="-2" width="' + (n + 4) + '" height="' + (n + 4) + '" fill="#fff"/><g fill="#111">' + cells + '</g>' + finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7) + '</svg>';
  };
  A['site-qr'] = function (el) {
    var p = Calc.project(App.S, el.getAttribute('data-id'));
    App.sheet('현장 QR', '<div class="qrbox">' + App.qrSvg('moru-' + p.id) + '</div><div class="center-note"><b style="color:#111;font-size:15px">' + esc(p.name) + '</b><br>현장 입구에 붙여 두면 근로자가 휴대폰 카메라로 찍어 출근·퇴근을 기록합니다. 앱 설치·회원가입이 필요 없습니다.</div>' +
      '<div style="padding:8px 24px 16px;display:flex;flex-direction:column;gap:8px"><a class="btn primary wide" href="qr.html?site=' + p.id + '" target="_blank" rel="noopener">근로자 출퇴근 페이지 열기</a><button type="button" class="btn secondary wide" data-action="qr-print">QR 인쇄용 파일 받기</button></div>');
  };
  A['qr-print'] = function () { App.toast('현장 QR(A4) 파일을 내려받았습니다'); };

  /* ---------- 일정 ---------- */
  App.route(/^\/schedule$/, function (r) {
    var me = App.me(), t = Fmt.todayKey(), sel = r.q.get('d') || App.mem.calSel || t; App.mem.calSel = sel;
    var ym = r.q.get('m') || sel.slice(0, 7), y = +ym.slice(0, 4), mo = +ym.slice(5, 7);
    var first = new Date(y, mo - 1, 1), start = Fmt.addDays(Fmt.todayKey(), 0); var fk = y + '-' + Fmt.pad(mo) + '-01';
    var gridStart = Fmt.addDays(fk, -first.getDay()); var lastDay = new Date(y, mo, 0).getDate(); var weeks = Math.ceil((first.getDay() + lastDay) / 7);
    var mine = App.S.schedules.filter(function (c) { return c.who.indexOf(me.id) >= 0; });
    var cells = '';
    for (var i = 0; i < weeks * 7; i++) {
      var d = Fmt.addDays(gridStart, i), evs = mine.filter(function (c) { return c.date === d; }).sort(function (a, b) { return a.time < b.time ? -1 : 1; });
      var cls = [d.slice(0, 7) !== ym ? 'out' : '', i % 7 === 0 ? 'sun' : '', i % 7 === 6 ? 'sat' : '', d === t ? 'today' : '', d === sel ? 'sel' : ''].join(' ');
      cells += '<button type="button" class="' + cls + '" data-action="cal-pick" data-d="' + d + '" aria-label="' + Fmt.date(d) + ' 일정 ' + evs.length + '건"' + (d === sel ? ' aria-pressed="true"' : '') + '><span class="d">' + (+d.slice(8)) + '</span>' +
        evs.slice(0, 2).map(function (c) { return '<span class="ev ' + (c.projectId ? 'c-' + c.projectId : 'c-d') + '">' + esc(c.title) + '</span>'; }).join('') + (evs.length > 2 ? '<span class="more">+' + (evs.length - 2) + '</span>' : '') + '</button>';
    }
    var prev = mo === 1 ? (y - 1) + '-12' : y + '-' + Fmt.pad(mo - 1), next = mo === 12 ? (y + 1) + '-01' : y + '-' + Fmt.pad(mo + 1);
    var dayList = mine.filter(function (c) { return c.date === sel; }).sort(function (a, b) { return a.time < b.time ? -1 : 1; });
    var bar = '<header class="appbar">' + App.modeBtn() +
      '<span class="sp"></span><a class="ibtn" href="#/schedule?m=' + prev + '&d=' + prev + '-01" aria-label="이전 달">' + icon('back', 20) + '</a><h1 style="position:static;flex:none;width:auto;font-size:17px;margin:0 4px" class="tnum">' + y + '.' + Fmt.pad(mo) + '</h1><a class="ibtn" href="#/schedule?m=' + next + '&d=' + next + '-01" aria-label="다음 달">' + icon('right', 20) + '</a><span class="sp"></span>' +
      '<a class="txtbtn" href="#/schedule?d=' + t + '">오늘</a></header>';
    var dow = '<div class="dow"><span class="sun">일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span class="sat">토</span></div>';
    var body = dow + '<div class="cal">' + cells + '</div><div class="band">' + Fmt.date(sel) + (sel === t ? ' · 오늘' : '') + '</div>' +
      (dayList.length ? dayList.map(function (c) {
        var p = c.projectId ? Calc.project(App.S, c.projectId) : null;
        return '<button type="button" class="sched-row" style="width:100%;text-align:left" data-action="sched-open" data-id="' + c.id + '"><span class="time">' + c.time + '</span><span class="ev ' + (c.projectId ? 'c-' + c.projectId : 'c-d') + '"><b>' + esc(c.title) + '</b><span>' + c.time + ' ~ ' + c.end + ' · ' + esc(c.place) + (p ? ' · ' + esc(p.short) : '') + '</span></span></button>';
      }).join('') : '<div class="empty">일정이 없습니다</div>');
    return { bar: bar, body: body, tab: 'schedule', fab: { action: 'add-sched', label: '일정 추가' }, title: '일정' };
  });
  A['cal-pick'] = function (el) { var d = el.getAttribute('data-d'); App.mem.calSel = d; location.hash = '#/schedule?m=' + d.slice(0, 7) + '&d=' + d; };
  A['sched-open'] = function (el) {
    var c = App.S.schedules.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    App.sheet(c.title, '<div class="kv"><span>일시</span><b>' + Fmt.date(c.date) + ' ' + c.time + ' ~ ' + c.end + '</b></div><div class="kv"><span>장소</span><b>' + esc(c.place) + '</b></div><div class="kv"><span>관련</span><b>' + esc(c.projectId ? Calc.project(App.S, c.projectId).name : App.S.depts.filter(function (d) { return d.id === c.deptId; })[0].name) + '</b></div><div class="kv"><span>참석</span><b>' + c.who.map(App.uname).join(', ') + '</b></div>',
      '<button type="button" class="btn secondary" data-action="sched-del" data-id="' + c.id + '">삭제</button><button type="button" class="btn primary" data-action="close-sheet">확인</button>');
  };
  A['sched-del'] = function (el) {
    var id = el.getAttribute('data-id'), i = App.S.schedules.findIndex(function (x) { return x.id === id; }), c = App.S.schedules[i];
    App.S.schedules.splice(i, 1); App.save(); App.closeSheet(); App.render(true);
    App.toast('일정을 삭제했습니다', function () { App.S.schedules.splice(i, 0, c); App.save(); App.render(true); });
  };
  A['add-sched'] = function () {
    var me = App.me(), ps = Calc.projectsOf(App.S, me.companyId).filter(function (p) { return p.status === '진행 중'; });
    App.sheet('일정 추가', '<div class="field"><label for="ns-title">제목</label><input class="inp" id="ns-title" placeholder="예: 판교 석고보드 검측"><div class="errmsg" id="ns-err"></div></div>' +
      '<div class="field"><label for="ns-date">날짜</label><input class="inp" type="date" id="ns-date" value="' + (App.mem.calSel || Fmt.todayKey()) + '"></div>' +
      '<div class="field" style="display:flex;gap:8px"><div style="flex:1"><label class="lb" for="ns-time" style="display:block;font-size:14px;font-weight:600;margin-bottom:8px">시작</label><input class="inp" type="time" id="ns-time" value="09:00"></div><div style="flex:1"><label class="lb" for="ns-end" style="display:block;font-size:14px;font-weight:600;margin-bottom:8px">끝</label><input class="inp" type="time" id="ns-end" value="10:00"></div></div>' +
      '<div class="field"><label for="ns-proj">관련 공사</label><select class="sel" id="ns-proj">' + ps.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="ns-place">장소</label><input class="inp" id="ns-place" value="현장"></div>',
      '<button type="button" class="btn secondary" data-action="close-sheet">취소</button><button type="button" class="btn primary" data-action="add-sched-save">추가</button>');
  };
  A['add-sched-save'] = function () {
    var t = document.getElementById('ns-title');
    if (!t.value.trim()) { t.classList.add('err'); document.getElementById('ns-err').innerHTML = icon('alert', 16) + '제목을 입력하세요'; t.oninput = function () { t.classList.remove('err'); document.getElementById('ns-err').innerHTML = ''; }; t.focus(); return; }
    var me = App.me(), d = document.getElementById('ns-date').value;
    App.S.schedules.push({ id: App.newId('C'), title: t.value.trim(), date: d, time: document.getElementById('ns-time').value, end: document.getElementById('ns-end').value, projectId: document.getElementById('ns-proj').value, who: [me.id], place: document.getElementById('ns-place').value || '현장' });
    App.save(); App.closeSheet(); App.mem.calSel = d; App.go('#/schedule?m=' + d.slice(0, 7) + '&d=' + d); App.toast('일정을 추가했습니다');
  };
})(window);
