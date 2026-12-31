/* 모아장부 — 사회복지시설 회계 자동화 시연(샘플 데이터, 오프라인). 상태는 localStorage 'moa.v1'. */
(function () {
  'use strict';
  var D = window.MOA_DATA, X = window.MiniXlsx;
  var KEY = 'moa.v1';
  var S; // 저장 상태
  var UI = { imp: null, val: { sel: null, tab: 'all', fixed: {} }, rec: { sel: null, tab: 'all' }, ledger: { acc: 'NH', page: 1 }, sendPage: 1, hist: { kind: '' }, prog: { q: '', sort: 'name' }, period: 'month', menu: null, lastList: '#/validate', sending: false, reconBusy: false, settingsDraft: null };

  /* ── 공통 도구 ───────────────────────────── */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function n(v) { return (Math.round(v) || 0).toLocaleString('ko-KR'); }
  function won(v) { return n(v) + '원'; }
  function ic(name, cls) { var p = window.ICONS[name] || ''; return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 ' + window.ICON_VB + ' ' + window.ICON_VB + '" aria-hidden="true"><path d="' + p + '"/></svg>'; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function nowStamp() { var d = new Date(); return D.TODAY + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function md(date) { return date.slice(0, 10); }
  function acctName(k) { return k && D.accts[k] ? D.accts[k].path[2] : ''; }
  function acctPath(k) { return k && D.accts[k] ? D.accts[k].path.join(' > ') : ''; }
  function partnerName(k) { var p = k && S.partners[k]; return p ? p.name : ''; }
  function prog(k) { return S.programs[k] || null; }
  function chip(cls, text, extra) { return '<span class="chip ' + (cls || '') + '" data-testid="chip"' + (extra || '') + '>' + text + '</span>'; }

  /* ── 상태 만들기 ───────────────────────────── */
  function seed(asOf) {
    var src = D.sourceRecords();
    var st = {
      v: 1, session: { loggedIn: true },
      files: clone(D.files), partners: clone(D.partners), programs: clone(D.programs),
      records: [], batches: [], draft: null,
      recon: { cycle: 'idle', runAt: '2026-12-18 14:05', source: '희망이음_12월1차_회계내역.xlsx', loaded: null, items: [], appliedCount: 0 },
      mappingMemory: {}, history: clone(D.history), backups: [],
      settings: { facility: D.facility.name, email: D.facility.email, orgCode: D.facility.code, moduleUrl: 'https://w4c-link.neulbom.example/api', cert: '등록됨(2027-03-31 만료)', backup: '매일 18:00', w4cVersion: D.w4cFormat.version, w4cApplied: D.w4cFormat.applied }
    };
    var files = ['F0', 'F1', 'F3'];
    if (asOf) files = files.filter(function (f) { return st.files[f].importedAt <= asOf; });
    Object.keys(st.files).forEach(function (f) { if (files.indexOf(f) < 0) st.files[f].importedAt = null; });
    st.records = src.filter(function (r) { return files.indexOf(r.file) >= 0; });
    // 12/17 전송 묶음 B-2612-1: F0 23건 모두 성공
    var f0 = st.records.filter(function (r) { return r.file === 'F0'; }).map(function (r) { return r.id; });
    if (f0.length && (!asOf || asOf >= '2026-12-17 10:20')) {
      st.batches.push({ id: 'B-2612-1', at: '2026-12-17 10:20', ids: f0, failed: [], tries: 1, state: 'done' });
      st.records.forEach(function (r) { if (r.file === 'F0') r.sent = 'B-2612-1'; });
      if (!asOf || asOf >= '2026-12-18 14:20') {
        var gas = st.records.filter(function (r) { return r.id === 'NH-2612-013'; })[0];
        st.recon.items = [
          { id: 'm1', kind: 'amount', rec: gas.id, internal: gas.outAmt, w4c: 421800, date: gas.date, desc: gas.desc, io: '지출', resolved: null },
          { id: 'm2', kind: 'w4c-only', w4c: 3200000, date: '2026-12-12', desc: '12월 시도보조금(경로식당)', io: '수입', partner: '시청 노인복지과', resolved: null }
        ];
        st.records.forEach(function (r) { if (r.file === 'F0' && r.id !== gas.id) r.applied = '2026-12-18 14:20'; });
        st.recon.appliedCount = 22;
      }
    }
    // 자동 백업 12/26~12/30 18:00
    if (!asOf) {
      ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30'].forEach(function (d) {
        st.backups.push({ id: 'BK-' + d.slice(5).replace('-', ''), at: d + ' 18:00', kind: '자동', asOf: d + ' 18:00' });
      });
      st.backups.reverse();
    }
    return st;
  }
  function load() {
    try { var t = localStorage.getItem(KEY); if (t) { S = JSON.parse(t); if (S && S.v === 1) return; } } catch (e) { /* 새로 만든다 */ }
    S = seed(); save();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('저장 공간이 부족합니다. 오래된 수동 백업을 지워 주세요.'); } }
  function log(screen, target, field, before, after, kind) {
    S.history.unshift({ at: nowStamp(), screen: screen, target: target, field: field, before: before == null || before === '' ? '(없음)' : String(before), after: after == null || after === '' ? '(없음)' : String(after), kind: kind || screen });
  }

  /* ── 계산(모든 화면 숫자는 여기서) ───────────────────── */
  function rec(id) { for (var i = 0; i < S.records.length; i++) if (S.records[i].id === id) return S.records[i]; return null; }
  function isVoucher(r) { return !!r.lines; }
  function sumDr(r) { return r.lines.reduce(function (a, l) { return a + (+l.dr || 0); }, 0); }
  function sumCr(r) { return r.lines.reduce(function (a, l) { return a + (+l.cr || 0); }, 0); }
  function diffOf(r) { return isVoucher(r) ? sumDr(r) - sumCr(r) : 0; }
  function cashIn(r) { if (!isVoucher(r)) return r.inAmt; return r.lines.filter(function (l) { return l.acct === 'A1'; }).reduce(function (a, l) { return a + (+l.dr || 0); }, 0); }
  function cashOut(r) { if (!isVoucher(r)) return r.outAmt; return r.lines.filter(function (l) { return l.acct === 'A1'; }).reduce(function (a, l) { return a + (+l.cr || 0); }, 0); }
  function amountOf(r) {
    if (!isVoucher(r)) return r.inAmt || r.outAmt;
    var main = r.lines.filter(function (l) { return !D.accts[l.acct].lineOnly; }).reduce(function (a, l) { return a + (+l.dr || 0) + (+l.cr || 0) * 0; }, 0);
    return main || sumDr(r);
  }
  function ioOf(r) { return r.acct && D.accts[r.acct] ? D.accts[r.acct].io : (r.inAmt ? '수입' : '지출'); }
  function errorsOf(r) {
    var e = [];
    if (!r.acct) e.push('acct');
    if (!r.partner) e.push('partner');
    if (isVoucher(r) && diffOf(r) !== 0) e.push('diff');
    return e;
  }
  function errText(k) { return { acct: '계정과목 없음', partner: '거래처 없음', diff: '차대 불일치' }[k]; }
  function isValid(r) { return errorsOf(r).length === 0; }
  function errorRecs(inRange) { return S.records.filter(function (r) { return !isValid(r) && (!inRange || inRange(r)); }); }
  function pendingRecs(inRange) { return S.records.filter(function (r) { return isValid(r) && (!r.sent || r.sendFail) && (!inRange || inRange(r)); }); }
  function sentRecs(inRange) { return S.records.filter(function (r) { return r.sent && !r.sendFail && (!inRange || inRange(r)); }); }
  function openItems() { return S.recon.items.filter(function (i) { return !i.resolved; }); }
  function batch(id) { return S.batches.filter(function (b) { return b.id === id; })[0]; }
  function recStatus(r) {
    if (!isValid(r)) return ['bad', '오류'];
    if (r.sendFail) return ['bad', '전송 실패', '실패'];
    if (r.applied) return ['ok', '반영됨'];
    if (r.sent) return ['', '전송됨'];
    return ['', '전송 대기', '대기'];
  }
  function ledgerRows(acc) {
    var rows = S.records.filter(function (r) { return r.acc === acc; }).slice().sort(function (a, b) { return (a.date + a.time + a.id) < (b.date + b.time + b.id) ? -1 : 1; });
    var bal = D.accounts[acc].open;
    return rows.map(function (r) {
      var i = cashIn(r), o = cashOut(r);
      if (bal != null) bal = bal + i - o;
      return { r: r, inAmt: i, outAmt: o, bal: bal };
    });
  }
  function progSpent(pk) {
    return S.records.filter(function (r) { return r.prog === pk && ioOf(r) !== '수입' && ioOf(r) !== '대체'; }).reduce(function (a, r) { return a + (isVoucher(r) ? amountOf(r) : r.outAmt); }, 0);
  }
  function fileRecs(f) { return S.records.filter(function (r) { return r.file === f; }); }
  function fundOf(r) {
    if (r.acct === 'I3') return '보조금';
    if (r.acct === 'I1' || r.acct === 'I2') return '후원금';
    if (r.prog === 'P2' || r.prog === 'P4') return '후원금';
    if (r.prog === 'P1' || r.prog === 'P3') return '보조금';
    return '자부담';
  }
  function evidOf(r) { return r.acc === 'CASH' ? '현금' : r.acc === 'TR' ? '대체' : '계좌이체'; }
  var STD_HEAD = D.w4cColumns.map(function (c) { return c[0]; });
  function stdRow(r) {
    var p = D.accts[r.acct] ? D.accts[r.acct].path : ['', '', ''];
    return [2026, r.date, ioOf(r), p[0], p[1], p[2], r.desc, partnerName(r.partner), amountOf(r), fundOf(r), evidOf(r), prog(r.prog) ? prog(r.prog).name : ''];
  }
  function download(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ── 알림·대화상자 ───────────────────────────── */
  var toastTimer;
  function toast(msg) {
    var t = document.getElementById('toast'); if (t) t.remove();
    t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.getElementById('screen').appendChild(t);
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.remove(); }, 2500);
  }
  function dialog(o) {
    closeDialog();
    var ov = document.createElement('div'); ov.className = 'overlay'; ov.id = 'overlay';
    ov.innerHTML = '<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><div class="h1" id="dlg-t">' + esc(o.title) + '</div>' +
      (o.text ? '<p>' + o.text + '</p>' : '') + (o.body || '') +
      '<div class="dacts">' + (o.noCancel ? '' : '<button type="button" class="btn btn-plain" data-dlg="cancel">' + esc(o.cancel || '취소') + '</button>') +
      '<button type="button" class="btn btn-solid" data-dlg="ok"' + (o.testid ? ' data-testid="' + o.testid + '"' : '') + '>' + esc(o.ok || '확인') + '</button></div></div>';
    document.getElementById('screen').appendChild(ov);
    var first = ov.querySelector('input,select') || ov.querySelector('[data-dlg=ok]'); first.focus();
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('[data-dlg]');
      if (e.target === ov || (b && b.dataset.dlg === 'cancel')) { closeDialog(); if (o.onCancel) o.onCancel(); return; }
      if (b && b.dataset.dlg === 'ok') { if (o.onOk && o.onOk(ov) === false) return; closeDialog(); }
    });
    ov.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeDialog(); if (o.onCancel) o.onCancel(); } });
  }
  function closeDialog() { var o = document.getElementById('overlay'); if (o) o.remove(); }

  /* ── 라우터 ───────────────────────────── */
  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    return { name: parts[0] || 'home', a: parts[1] ? decodeURIComponent(parts[1]) : null, b: parts[2] ? decodeURIComponent(parts[2]) : null };
  }
  var NAV = [
    ['home', '홈', 'home'], ['import', '가져오기', 'upload'], ['validate', '검증', 'check'], ['send', '희망이음 전송', 'send'], ['reconcile', '대조·반영', 'shuffle'],
    ['ledger', '회계 장부', 'book'], ['programs', '목적사업', 'folder'], ['history', '이력·백업', 'history'], ['settings', '설정', 'settings']
  ];
  var NAV_OF = { voucher: 'ledger' };
  var lastHash = location.hash;
  window.addEventListener('hashchange', function () {
    if (UI.imp && UI.imp.parsed && !UI.imp.done && route().name !== 'import' && !UI.leaving) {
      var target = location.hash; UI.leaving = true; history.replaceState(null, '', lastHash || '#/import'); UI.leaving = false;
      dialog({ title: '매핑을 적용하지 않았습니다', text: '이 화면을 나가면 고른 파일과 열 맞춤이 사라집니다.', ok: '나가기', cancel: '계속 맞추기', onOk: function () { UI.imp = null; location.hash = target; } });
      return;
    }
    lastHash = location.hash; UI.menu = null; render(true);
  });

  /* ── 큰 틀 ───────────────────────────── */
  function sidebar(r) {
    var cur = NAV_OF[r.name] || r.name;
    var openP = ['P1', 'P2'];
    return '<div class="sb-head" style="position:relative"><button type="button" class="sb-item" data-act="menu" data-menu="ws" aria-haspopup="menu" aria-expanded="' + (UI.menu === 'ws') + '"><span class="ws-mark">모</span><span class="ws-name">' + esc(S.settings.facility) + '</span>' + ic('down', 'ic16') + '</button>' +
      (UI.menu === 'ws' ? '<div class="menu menu-down" role="menu"><a role="menuitem" href="#/settings">' + ic('settings') + '시설 정보·설정</a><a role="menuitem" href="#/settings/link">' + ic('send') + '희망이음 연계 상태</a></div>' : '') + '</div>' +
      '<div class="sb-body"><nav aria-label="주 메뉴">' + NAV.map(function (x) {
        return '<a class="sb-item" href="#/' + x[0] + '" data-testid="nav-' + x[0] + '"' + (cur === x[0] ? ' aria-current="page"' : '') + '>' + ic(x[2]) + '<span>' + x[1] + '</span></a>';
      }).join('') + '</nav>' +
      '<div class="sb-label">진행 중 사업</div>' + openP.map(function (p) { return '<a class="sb-item" href="#/programs/' + p + '">' + esc(prog(p).name) + '</a>'; }).join('') +
      '<div class="sb-spacer"></div><button type="button" class="sb-item" data-act="help">' + ic('help') + '<span>도움말</span></button><a class="sb-item" href="#/settings/format">' + ic('sparkles') + '<span>양식 변경 내역</span></a></div>' +
      '<div class="sb-foot">' + (UI.menu === 'user' ? '<div class="menu menu-up" role="menu"><a role="menuitem" href="#/settings">' + ic('settings') + '내 설정</a><a role="menuitem" href="#/history">' + ic('history') + '내 수정 이력</a><hr><button type="button" role="menuitem" data-act="logout" data-testid="logout">' + ic('logout') + '로그아웃</button></div>' : '') +
      '<button type="button" class="user-btn" data-act="menu" data-menu="user" aria-haspopup="menu" aria-expanded="' + (UI.menu === 'user') + '"><img class="avatar" src="assets/img/avatar-accountant.webp" alt=""><span style="flex:1;min-width:0"><span class="user-name" style="display:block">' + esc(D.user.name) + '</span><span class="user-mail" style="display:block">' + esc(D.user.email) + '</span></span>' + ic('down', 'ic16') + '</button></div>';
  }
  function footer() { return '<p class="foot">시연용 프로토타입 · 샘플 데이터 · 아이콘 Uicons by Flaticon</p>'; }

  function render(scrollTop) {
    var r = route();
    var app = document.getElementById('app');
    if (!S.session.loggedIn && r.name !== 'login') { location.replace('#/login'); return; }
    app.classList.toggle('auth', r.name === 'login');
    var sb = document.getElementById('sidebar');
    sb.innerHTML = r.name === 'login' ? '' : sidebar(r);
    document.getElementById('topbar').innerHTML = r.name === 'login' ? '' : '<div class="tb-user" data-testid="topbar-user"><img class="avatar" src="assets/img/avatar-accountant.webp" alt=""><span><b>' + esc(D.user.name) + '</b> · ' + esc(D.user.role) + '</span></div><button type="button" class="btn btn-plain" data-act="logout" data-testid="topbar-logout">' + ic('logout') + '로그아웃</button>';
    var view = VIEWS[r.name] || VIEWS.home;
    var html;
    try { html = view(r); } catch (e) { console.error(e); html = '<h1>화면을 열 수 없습니다</h1><p class="text">' + esc(e.message) + '</p>'; }
    document.getElementById('panel').innerHTML = '<div class="panel-inner">' + html + '</div>' + (r.name === 'login' ? '' : footer());
    document.title = (document.querySelector('#panel h1') || {}).textContent + ' · 모아장부';
    if (scrollTop) { var m = document.getElementById('main'); m.scrollTop = 0; window.scrollTo(0, 0); }
    if (VIEWS_AFTER[r.name]) VIEWS_AFTER[r.name](r);
  }
  var VIEWS = {}, VIEWS_AFTER = {};

  /* ── 홈 ───────────────────────────── */
  VIEWS.home = function () {
    var inRange = UI.period === 'week' ? function (r) { return r.date >= '2026-12-25'; } : null;
    var errs = errorRecs(inRange), pend = pendingRecs(inRange), sent = sentRecs(inRange), open = openItems();
    var missing = errs.filter(function (r) { return errorsOf(r).indexOf('diff') < 0; }).length, unb = errs.length - missing;
    var allErr = errorRecs().length;
    var lastB = S.batches[S.batches.length - 1];
    function kpi(key, href, label, val, chipHtml, note) {
      return '<a class="stat" href="' + href + '" data-testid="kpi-' + key + '" data-count="' + val + '"><hr class="hr"><div class="stat-label" data-testid="kpi-label">' + label + '</div><div class="stat-value" data-testid="kpi-value">' + n(val) + '<small>건</small></div><div class="stat-note">' + chipHtml + '<span>' + note + '</span></div></a>';
    }
    var files = ['F0', 'F1', 'F3', 'F2'].concat(Object.keys(S.files).filter(function (k) { return /^U/.test(k); })).filter(function (f) { return S.files[f].importedAt; })
      .sort(function (a, b) { return S.files[a].importedAt < S.files[b].importedAt ? 1 : -1; });
    var rows = files.map(function (f) {
      var rs = fileRecs(f), fi = S.files[f];
      var e = rs.filter(function (x) { return !isValid(x); }).length, s = rs.filter(function (x) { return x.sent && !x.sendFail; }).length;
      var cnt = {}; rs.forEach(function (x) { cnt[x.prog] = (cnt[x.prog] || 0) + 1; });
      var ps = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; }), top = prog(ps[0]);
      var tin = rs.reduce(function (a, x) { return a + (isVoucher(x) ? 0 : x.inAmt); }, 0), tout = rs.reduce(function (a, x) { return a + (isVoucher(x) ? amountOf(x) : x.outAmt); }, 0);
      return '<tr class="link" data-href="#/validate/' + f + '"><td class="date">' + esc(fi.importedAt.slice(0, 10)) + '</td><td><a class="rowlink" href="#/validate/' + f + '" title="' + esc(fi.name) + '">' + esc(fi.label) + '</a></td>' +
        '<td><span class="cell">' + (top ? '<img class="thumb24" src="' + top.img + '" alt="">' : '') + '<span class="t">' + esc(top ? top.name : '') + (ps.length > 1 ? ' 외 ' + (ps.length - 1) : '') + '</span></span></td>' +
        '<td>' + (e ? chip('bad', '오류 ' + e) : chip('ok', '통과')) + '</td><td>' + (s === rs.length ? chip('ok', '전송됨') : s ? chip('', '일부 ' + s + '/' + rs.length) : chip('', '대기')) + '</td>' +
        '<td class="num">' + rs.length + '</td><td class="num tight" style="line-height:20px"><div>' + (tin ? '입 ' + n(tin) : '&nbsp;') + '</div><div class="muted">출 ' + n(tout) + '</div></td></tr>';
    }).join('');
    return '<div class="head-row"><h1>안녕하세요, ' + esc(D.user.name) + ' 님</h1><div class="actions"><a class="btn btn-outline" href="#/send">' + ic('send') + '희망이음 전송</a><a class="btn btn-solid" href="#/import" data-testid="primary-action">' + ic('upload') + '엑셀 올리기</a></div></div>' +
      '<div class="sub-row"><h2 class="h2">이번 달 처리 현황</h2><div style="width:200px"><label class="sr" for="period">기간</label><select id="period" class="select" data-testid="period-select" data-act="period"><option value="month"' + (UI.period === 'month' ? ' selected' : '') + '>2026년 12월</option><option value="week"' + (UI.period === 'week' ? ' selected' : '') + '>최근 7일(2026-12-25 ~ 12-31)</option></select></div></div>' +
      '<div class="stats">' +
      kpi('errors', '#/validate', '검증 오류', errs.length, errs.length ? chip('bad', '처리 필요') : chip('ok', '없음'), '누락 ' + missing + ' · 차대 불일치 ' + unb) +
      kpi('pending', '#/send', '전송 대기', pend.length, pend.length ? chip('', '검증 통과') : chip('', '오류 ' + allErr + '건 보류'), pend.length ? '희망이음으로 보낼 수 있음' : '보낼 건이 없습니다') +
      kpi('sent', lastB ? '#/send/' + lastB.id : '#/send', UI.period === 'week' ? '최근 7일 전송' : '이번 달 전송', sent.length, chip('ok', '성공'), lastB ? '마지막 전송 ' + md(lastB.at.slice(0, 10)) + ' ' + lastB.at.slice(11) : '') +
      kpi('mismatch', '#/reconcile', '대조 불일치', open.length, open.length ? chip('bad', '미처리') : chip('ok', '모두 처리'), md(S.recon.runAt.slice(0, 10)) + ' 대조 기준') +
      '</div><h2 class="h2" style="margin-top:56px">최근 가져오기</h2>' +
      '<div class="tbl-wrap"><table class="tbl"><colgroup><col style="width:12%"><col style="width:23%"><col style="width:26%"><col style="width:9%"><col style="width:9%"><col style="width:7%"><col style="width:14%"></colgroup><thead><tr><th>가져온 날짜</th><th>파일</th><th>사업</th><th>검증</th><th>전송</th><th class="num">건수</th><th class="num">입출금 합계</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  };

  /* ── 가져오기 ───────────────────────────── */
  var SAMPLE = {
    kb: { file: 'F2', cols: function () { return D.kbColumns; } },
    nh: { file: 'F1', cols: function () { return D.nhColumns; } },
    legacy: { file: 'F3', cols: function () { return D.legacyColumns; } }
  };
  function sourceOf(f) { return D.sourceRecords().filter(function (r) { return r.file === f; }); }
  function previewRowsOf(key) {
    var f = SAMPLE[key].file, src = sourceOf(f);
    if (key === 'kb') { var bal = D.accounts.KB.open; return src.map(function (r) { bal += r.inAmt - r.outAmt; return [r.date.replace(/-/g, '.'), r.time + ':' + String((+r.id.slice(-2) * 7) % 60).padStart(2, '0'), r.bankMemo, r.content, n(r.outAmt), n(r.inAmt), n(bal), '인터넷']; }); }
    if (key === 'nh') {
      var b2 = D.accounts.NH.open; // 시작 잔액은 F0 반영 뒤
      sourceOf('F0').forEach(function (r) { b2 += r.inAmt - r.outAmt; });
      return src.map(function (r) { b2 += r.inAmt - r.outAmt; return [r.date + ' ' + r.time, '인터넷뱅킹', n(r.outAmt), n(r.inAmt), n(b2), r.partner ? D.partners[r.partner].name : r.desc, '본점']; });
    }
    var out = []; src.forEach(function (r) { r.lines.forEach(function (l) { out.push([r.id, r.date, acctName(l.acct), r.desc, D.partners[r.partner].name, n(l.dr), n(l.cr)]); }); }); return out;
  }
  function parseSample(key) {
    var f = SAMPLE[key].file, fi = S.files[f], src = sourceOf(f);
    var memory = S.mappingMemory[key];
    var cols = SAMPLE[key].cols().map(function (c) { return { col: c.col, sample: c.sample, auto: c.rec, alt: c.alt, map: memory && memory[c.col] ? memory[c.col] : c.rec, remembered: !!(memory && memory[c.col]) }; });
    var tin = src.reduce(function (a, r) { return a + (isVoucher(r) ? 0 : r.inAmt); }, 0), tout = src.reduce(function (a, r) { return a + (isVoucher(r) ? amountOf(r) : r.outAmt); }, 0);
    return { key: key, file: f, fileName: fi.name, bank: fi.bank, form: fi.form, period: fi.period, rows: src.length, unit: isVoucher(src[0]) ? '전표' : '건', inSum: tin, outSum: tout, cols: cols, preview: previewRowsOf(key), dup: !!fi.importedAt, acc: fi.acc };
  }
  function pickSample(key) {
    UI.imp = { parsing: true, key: key, step: 1 };
    render();
    setTimeout(function () { UI.imp = { key: key, parsed: parseSample(key), remember: !!S.mappingMemory[key], step: 2 }; if (UI.imp.parsed.dup) UI.imp.dupAsk = true; render(); }, 300);
  }
  function applyMapping() {
    var im = UI.imp; if (!im || !im.parsed) return;
    var p = im.parsed;
    if (p.user) return applyUserFile();
    if (p.dup && im.dupAsk) { toast('먼저 다시 가져올지 정해 주세요.'); return; }
    var src = sourceOf(p.file);
    var descCol = p.cols.filter(function (c) { return c.map === 'desc'; }).map(function (c) { return c.col; });
    if (p.key === 'kb') src.forEach(function (r) { r.desc = r.work !== r.content ? r.work : descCol.indexOf('내용') >= 0 ? r.content : r.bankMemo + ' ' + r.content; });
    src.forEach(function (r) { if (r.partner && S.partners[r.partner] && !r.acct && S.partners[r.partner].acct) r.acct = S.partners[r.partner].acct; });
    // 이미 보낸 기록은 그대로 두고 나머지만 새로 읽는다
    var keep = {}; S.records.forEach(function (r) { if (r.file === p.file && r.sent) keep[r.id] = true; });
    S.records = S.records.filter(function (r) { return r.file !== p.file || keep[r.id]; }).concat(src.filter(function (r) { return !keep[r.id]; }));
    var before = S.files[p.file].importedAt;
    S.files[p.file].importedAt = nowStamp();
    if (im.remember) { var m = {}; p.cols.forEach(function (c) { m[c.col] = c.map; }); S.mappingMemory[p.key] = m; }
    var changed = p.cols.filter(function (c) { return c.map !== c.auto; });
    changed.forEach(function (c) { log('가져오기', p.fileName, '열 맞춤 · ' + c.col, fieldName(c.auto), fieldName(c.map), '가져오기'); });
    log('가져오기', p.fileName, before ? '다시 가져오기' : '가져오기', before ? before : '—', src.length - Object.keys(keep).length + p.unit, '가져오기');
    save();
    var errs = fileRecs(p.file).filter(function (r) { return !isValid(r); }).length;
    UI.imp = { done: true, file: p.file, count: src.length - Object.keys(keep).length, unit: p.unit, errs: errs, remembered: !!im.remember };
    render(true);
  }
  function fieldName(k) { var f = D.stdFields.filter(function (x) { return x[0] === k; })[0]; return f ? f[1] : k; }
  function mapSelect(c, i, extra) {
    return '<select class="select" data-act="map" data-i="' + i + '" aria-label="' + esc(c.col) + ' 열의 표준 항목"' + (extra || '') + '>' + D.stdFields.map(function (f) { return '<option value="' + f[0] + '"' + (c.map === f[0] ? ' selected' : '') + '>' + f[1] + '</option>'; }).join('') + '</select>';
  }
  function mapChip(c) {
    // 자동 추천은 표시하지 않는다. 확인이 필요한 열과 사람이 바꾼 열만 칩으로 보인다.
    if (c.alt && c.map === c.auto) return chip('bad', '확인 필요');
    if (c.alt) return chip('ok', ic('checkc') + '확인함');
    if (c.map !== c.auto) return chip('', '바꿈');
    if (c.remembered) return '<span class="small muted">기억한 양식</span>';
    return '';
  }
  function fileOptions() {
    return [['kb', 'sample-file-kb', 'F2'], ['nh', 'sample-file-nh', 'F1'], ['legacy', 'sample-file-legacy', 'F3']].map(function (x) {
      var fi = S.files[x[2]], src = sourceOf(x[2]);
      var sel = UI.imp && UI.imp.key === x[0];
      var meta = fi.bank + ' · ' + fi.period + ' · ' + src.length + (x[0] === 'legacy' ? '전표' : '건');
      var st = fi.importedAt ? chip('', md(fi.importedAt.slice(0, 10)) + ' 가져옴') : chip('ok', '새 파일');
      return '<button type="button" class="fileopt" data-act="sample" data-key="' + x[0] + '" data-testid="' + x[1] + '" aria-pressed="' + sel + '"><span class="radio-dot"></span><span class="fi">' + ic('sheet') + '</span><span class="grow"><span class="fn" style="display:block">' + esc(fi.name) + '</span><span class="fm" style="display:block">' + esc(meta) + '</span></span>' + st + '</button>';
    }).join('');
  }
  function dropZone() {
    return '<div class="drop" id="drop">' + ic('upload') + '<div style="flex:1"><div style="font-weight:500">엑셀 파일을 여기로 끌어 놓거나</div><div class="small muted" style="line-height:16px">.xlsx · .xls · .csv · 은행 거래내역, 기존 회계 전표</div></div><label class="btn btn-outline" tabindex="0" role="button" data-file-btn>파일 선택<input type="file" id="file-in" accept=".xlsx,.xls,.csv" hidden data-act="file"></label></div>' +
      '<div class="err-msg" id="file-err" role="alert">' + esc(UI.fileErr || '') + '</div>';
  }
  function dupNotice(p) {
    if (!p.dup || !UI.imp.dupAsk) return '';
    return '<div class="notice">' + ic('warn') + '<div class="grow"><b style="font-weight:600">' + md(S.files[p.file].importedAt.slice(0, 10)) + '에 가져온 파일과 같습니다.</b><div>다시 가져오면 아직 보내지 않은 행을 파일 내용으로 다시 읽습니다. 검증에서 고친 값은 처음 값으로 돌아갑니다.</div></div><div class="actbar"><button type="button" class="btn btn-outline" data-act="dup-cancel">취소</button><button type="button" class="btn btn-solid" data-act="dup-ok">다시 가져오기</button></div></div>';
  }
  function mappedPreview(p, rowsN) {
    var W = { date: 92, datetime: 140, time: 80, 'in': 96, out: 96, dr: 96, cr: 96, balance: 104, skip: 84, memo: 84, voucher: 108, acct: 96, partner: 110 };
    var cg = '<colgroup>' + p.cols.map(function (c) { var w = W[c.map]; return w ? '<col style="width:' + w + 'px">' : '<col>'; }).join('') + '</colgroup>';
    var head = p.cols.map(function (c) { return '<th title="' + esc(c.col) + '">' + esc(fieldName(c.map)) + '</th>'; }).join('');
    return '<div class="tbl-wrap"><table class="tbl dense">' + cg + '<thead><tr>' + head + '</tr></thead><tbody>' + p.preview.slice(0, rowsN).map(function (r) {
      return '<tr>' + r.map(function (v, i) { var m = p.cols[i] && p.cols[i].map; var isNum = m === 'in' || m === 'out' || m === 'balance' || m === 'dr' || m === 'cr'; return '<td class="' + (isNum ? 'num' : '') + (m === 'skip' ? ' muted' : '') + '">' + esc(v) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table></div><p class="small muted" style="margin-top:8px">맞춘 항목 이름으로 본 처음 ' + rowsN + '줄 · 전체 ' + n(p.rows) + (p.unit === '전표' ? '줄(전표 ' + n(p.rows) + '개)' : '건') + '</p>';
  }
  function stepsBar(step) {
    var names = ['파일 고르기', '열 맞추기', '가져오기 완료'];
    return '<div class="steps" role="list">' + names.map(function (nm, i) {
      var k = i + 1, cls = k < step ? ' done' : '';
      return '<span class="step' + cls + '" role="listitem"' + (k === step ? ' aria-current="step"' : '') + '><span class="n">' + (k < step || (k === 3 && step === 3) ? '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' : k) + '</span>' + nm + '</span>';
    }).join('') + '</div>';
  }
  function importDone() {
    var d = UI.imp;
    return '<div class="notice ok" style="margin-top:32px">' + ic('checkc') + '<div class="grow"><b style="font-weight:600">' + esc(S.files[d.file].name) + ' — ' + n(d.count) + d.unit + '을 가져왔습니다.</b><div>' + (d.errs ? '검증 오류 ' + d.errs + '건이 있습니다. 고친 뒤 희망이음으로 보낼 수 있습니다.' : '검증 오류가 없습니다. 지금 전송 대기는 ' + pendingRecs().length + '건입니다.') + '</div></div></div>' +
      '<dl class="dl" style="margin-top:24px"><dt>가져온 행</dt><dd>' + n(d.count) + d.unit + '</dd><dt>검증 오류</dt><dd>' + (d.errs ? chip('bad', d.errs + '건') : chip('ok', '없음')) + '</dd><dt>지금 전송 대기</dt><dd>' + n(pendingRecs().length) + '건</dd>' + (d.remembered ? '<dt>열 맞춤</dt><dd>이 은행 양식으로 기억함 — 다음부터 자동</dd>' : '') + '</dl>' +
      '<div class="actbar" style="margin-top:24px"><a class="btn btn-outline" href="#/validate/' + d.file + '">검증 결과 보기</a><a class="btn btn-solid" href="#/send">희망이음 전송으로</a><button type="button" class="btn btn-plain" data-act="imp-reset">다른 파일 가져오기</button></div>';
  }
  function applyBtn(p) { return '<button type="button" class="btn btn-solid" data-act="apply-map" data-testid="mapping-apply"' + (p && p.dup && UI.imp.dupAsk ? ' aria-disabled="true"' : '') + '>매핑 적용</button>'; }
  function rememberBox() { return '<label class="check"><input type="checkbox" data-act="remember"' + (UI.imp.remember ? ' checked' : '') + '><span class="box"></span>이 은행 양식으로 기억</label>'; }
  function parsingLine() { return '<div class="notice">' + ic('refresh') + '<div class="grow">파일을 읽는 중입니다…</div></div>'; }

  VIEWS.import = function () {
    var im = UI.imp;
    var head = '<h1>가져오기</h1>';
    if (im && im.done) return head + stepsBar(3) + importDone();
    var p = im && im.parsed;
    var step = p ? 2 : 1;
    if (step === 1) return head + stepsBar(1) + '<div style="margin-top:32px;max-width:640px"><div class="filepick">' + fileOptions() + '</div><div style="margin-top:16px">' + dropZone() + '</div></div>' + (im && im.parsing ? parsingLine() : '');
    var need = p.cols.filter(function (c) { return c.alt && c.map === c.auto; }).length;
    return head + stepsBar(2) + dupNotice(p) +
      '<div class="summary-line"><span style="display:inline-flex;gap:8px;align-items:center">' + ic('sheet') + '<b>' + esc(p.fileName) + '</b></span><span class="muted">기간 <b style="color:var(--c-text)">' + esc(p.period) + '</b></span><span class="muted">건수 <b style="color:var(--c-text)">' + n(p.rows) + p.unit + '</b></span>' +
      (p.unit === '전표' ? '<span class="muted">차변 합 <b class="num" style="color:var(--c-text)">' + won(p.outSum) + '</b></span>' : '<span class="muted">입금 <b class="num" style="color:var(--c-text)">' + won(p.inSum) + '</b></span><span class="muted">출금 <b class="num" style="color:var(--c-text)">' + won(p.outSum) + '</b></span>') + '</div>' +
      '<div class="sub-row" style="margin-top:24px;align-items:center"><div><h2 class="h2">열 맞추기</h2><p class="small muted" style="line-height:20px">' + (need ? '\'확인 필요\' 열 ' + need + '개를 확인해 주세요. 나머지는 자동으로 맞췄습니다.' : '모든 열을 맞췄습니다.') + '</p></div><div class="actbar" style="gap:16px">' + rememberBox() + '<button type="button" class="btn btn-plain" data-act="imp-reset">파일 바꾸기</button>' + applyBtn(p) + '</div></div>' +
      '<div class="tbl-wrap"><table class="tbl"><colgroup><col style="width:22%"><col style="width:26%"><col style="width:30%"><col style="width:22%"></colgroup><thead><tr><th>원본 열</th><th>예시 값</th><th>표준 항목</th><th>상태</th></tr></thead><tbody>' +
      p.cols.map(function (c, i) { return '<tr' + (c.alt && c.map === c.auto ? ' class="sel"' : '') + '><td style="font-weight:500">' + esc(c.col) + '</td><td class="muted">' + esc(c.sample) + '</td><td class="tight">' + mapSelect(c, i) + '</td><td>' + mapChip(c) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<h2 class="h2" style="margin-top:40px">미리보기</h2>' + mappedPreview(p, 5);
  };
  // 사용자가 고른 실제 파일(.xlsx/.csv) — 머리글로 열을 맞추고 선택한 계좌로 가져온다
  function guessField(h) {
    h = String(h || '');
    if (/일시/.test(h)) return 'datetime'; if (/일자|날짜|거래일/.test(h)) return 'date'; if (/시각|시간/.test(h)) return 'time';
    if (/입금|맡기신/.test(h)) return 'in'; if (/출금|찾으신|지급/.test(h)) return 'out'; if (/잔액/.test(h)) return 'balance';
    if (/거래처|받는|보낸/.test(h)) return 'partner'; if (/적요|내용|기록/.test(h)) return 'desc'; if (/계정/.test(h)) return 'acct'; return 'skip';
  }
  async function readUserFile(file) {
    UI.fileErr = '';
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) { UI.fileErr = '엑셀(.xlsx, .xls) 또는 CSV 파일만 올릴 수 있습니다.'; render(); return; }
    var rows;
    try {
      if (/\.csv$/i.test(file.name)) rows = X.readCsv(await file.text());
      else if (/\.xls$/i.test(file.name)) throw new Error('xls');
      else rows = await X.read(await file.arrayBuffer());
    } catch (e) { UI.fileErr = /xls$/i.test(file.name) ? '예전 형식(.xls)은 엑셀에서 .xlsx로 다시 저장한 뒤 올려 주세요.' : '파일을 읽지 못했습니다. 첫 줄에 열 이름이 있는 엑셀인지 확인해 주세요.'; render(); return; }
    rows = rows.filter(function (r) { return r && r.some(function (v) { return String(v || '').trim(); }); });
    if (rows.length < 2) { UI.fileErr = '열 이름 아래에 거래 행이 없습니다.'; render(); return; }
    var head = rows[0].map(function (h) { return String(h || '').trim(); });
    var cols = head.map(function (h, i) { var g = guessField(h); return { col: h || ('열 ' + (i + 1)), sample: String(rows[1][i] || ''), auto: g, map: g }; });
    UI.imp = { key: 'user', remember: false, parsed: { user: true, key: 'user', fileName: file.name, bank: '직접 고른 파일', form: file.name.split('.').pop().toUpperCase(), period: '', rows: rows.length - 1, unit: '건', inSum: 0, outSum: 0, cols: cols, preview: rows.slice(1).map(function (r) { return head.map(function (_, i) { return String(r[i] == null ? '' : r[i]); }); }), acc: 'NH', raw: rows.slice(1), dup: false } };
    recalcUser(); render();
  }
  function numOf(v) { return +String(v || '').replace(/[^0-9.-]/g, '') || 0; }
  function recalcUser() {
    var p = UI.imp.parsed, idx = {};
    p.cols.forEach(function (c, i) { idx[c.map] = i; });
    p.inSum = 0; p.outSum = 0; var dates = [];
    p.raw.forEach(function (r) { p.inSum += numOf(r[idx.in]); p.outSum += numOf(r[idx.out]); var d = r[idx.date] || r[idx.datetime]; if (d) dates.push(String(d).slice(0, 10)); });
    dates.sort(); p.period = dates.length ? dates[0] + ' ~ ' + dates[dates.length - 1] : '거래일 열을 골라 주세요';
  }
  function applyUserFile() {
    var p = UI.imp.parsed, idx = {}; p.cols.forEach(function (c, i) { idx[c.map] = i; });
    if (idx.date == null && idx.datetime == null) { toast('거래일 열을 하나 골라 주세요.'); return; }
    if (idx.in == null && idx.out == null) { toast('입금이나 출금 열을 하나 골라 주세요.'); return; }
    var fk = 'U' + (Object.keys(S.files).filter(function (k) { return /^U/.test(k); }).length + 1);
    var acc = p.acc;
    S.files[fk] = { name: p.fileName, label: p.fileName.replace(/\.[^.]+$/, '').slice(0, 18), acc: acc, bank: D.accounts[acc].name, form: p.form, period: p.period, importedAt: nowStamp() };
    var added = 0;
    p.raw.forEach(function (r, i) {
      var dRaw = String(r[idx.date] != null ? r[idx.date] : r[idx.datetime] || '');
      var m = /(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/.exec(dRaw); if (!m) return;
      var inA = numOf(r[idx.in]), outA = numOf(r[idx.out]); if (!inA && !outA) return;
      var text = [r[idx.desc], r[idx.partner]].filter(Boolean).join(' ');
      var pk = Object.keys(S.partners).filter(function (k) { return text.indexOf(S.partners[k].name.replace(/\(.*\)/, '')) >= 0; })[0] || null;
      var tm = /(\d{1,2}):(\d{2})/.exec(String(r[idx.time] || dRaw));
      S.records.push({ id: fk + '-' + String(i + 1).padStart(3, '0'), file: fk, acc: acc, row: i + 2, date: m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0'), time: tm ? tm[1].padStart(2, '0') + ':' + tm[2] : '12:00', desc: String(r[idx.desc] || text || '거래'), partner: pk, acct: pk ? S.partners[pk].acct : null, prog: pk ? S.partners[pk].prog : 'P5', inAmt: inA, outAmt: outA });
      added++;
    });
    log('가져오기', p.fileName, '가져오기', '—', added + '건', '가져오기');
    save();
    UI.imp = { done: true, file: fk, count: added, unit: '건', errs: fileRecs(fk).filter(function (x) { return !isValid(x); }).length };
    render(true);
  }
  function userFileExtras() {
    var p = UI.imp && UI.imp.parsed; if (!p || !p.user) return '';
    return '<div class="notice">' + ic('bank') + '<div class="grow">이 파일의 거래를 넣을 계좌</div><div style="width:240px"><select class="select" data-act="user-acc" aria-label="넣을 계좌">' + ['NH', 'KB', 'CASH'].map(function (a) { return '<option value="' + a + '"' + (p.acc === a ? ' selected' : '') + '>' + D.accounts[a].name + '</option>'; }).join('') + '</select></div></div>';
  }
  VIEWS_AFTER.import = function () {
    var dz = document.getElementById('drop'); if (!dz) return;
    dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('over'); });
    dz.addEventListener('dragleave', function () { dz.classList.remove('over'); });
    dz.addEventListener('drop', function (e) { e.preventDefault(); dz.classList.remove('over'); var f = e.dataTransfer.files[0]; if (f) readUserFile(f); });
    var p = UI.imp && UI.imp.parsed;
    if (p && p.user) { var host = document.querySelector('#panel .dl') || document.querySelector('#panel .summary-line') || document.querySelector('#panel .sub-row'); if (host) host.insertAdjacentHTML('afterend', userFileExtras()); }
  };

  /* ── 검증 ───────────────────────────── */
  function errorList(fileFilter) {
    return S.records.filter(function (r) { return !isValid(r) && (!fileFilter || r.file === fileFilter); })
      .sort(function (a, b) { var da = errorsOf(a).indexOf('diff') >= 0, db = errorsOf(b).indexOf('diff') >= 0; if (da !== db) return da ? 1 : -1; return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });
  }
  function errReason(r) { return errorsOf(r).map(errText).join(' · '); }
  function fixFields(r, idp) {
    var e = errorsOf(r), h = '';
    if (e.indexOf('acct') >= 0) h += '<div class="f"><label class="label" for="' + idp + '-acct">계정과목</label><select class="select" id="' + idp + '-acct" data-fix="acct" data-id="' + r.id + '"><option value="">고르세요</option>' + acctOptions('', true) + '</select><div class="err-msg"></div></div>';
    if (e.indexOf('partner') >= 0) h += '<div class="f"><label class="label" for="' + idp + '-partner">거래처</label><select class="select" id="' + idp + '-partner" data-fix="partner" data-id="' + r.id + '"><option value="">고르세요</option>' + partnerOptions('', true) + '</select><div class="err-msg"></div></div>';
    return h;
  }
  function acctOptions(sel, flowOnly) {
    var groups = {};
    Object.keys(D.accts).forEach(function (k) { var a = D.accts[k]; if (flowOnly && a.lineOnly) return; (groups[a.io] = groups[a.io] || []).push(k); });
    return Object.keys(groups).map(function (g) { return '<optgroup label="' + g + '">' + groups[g].map(function (k) { return '<option value="' + k + '"' + (sel === k ? ' selected' : '') + '>' + esc(acctPath(k)) + '</option>'; }).join('') + '</optgroup>'; }).join('');
  }
  function partnerOptions(sel, nonDonor) {
    return Object.keys(S.partners).filter(function (k) { return !nonDonor || !/개인 후원/.test(S.partners[k].type); }).map(function (k) { return '<option value="' + k + '"' + (sel === k ? ' selected' : '') + '>' + esc(S.partners[k].name) + '</option>'; }).join('');
  }
  function saveFix(id, scope) {
    var r = rec(id); if (!r) return;
    var root = scope || document;
    var ok = true;
    root.querySelectorAll('[data-fix][data-id="' + id + '"]').forEach(function (s) {
      if (!s.value) { ok = false; s.classList.add('err'); var m = s.parentNode.querySelector('.err-msg'); if (m) m.textContent = s.dataset.fix === 'acct' ? '계정과목을 골라 주세요' : '거래처를 골라 주세요'; return; }
    });
    if (!ok) return;
    root.querySelectorAll('[data-fix][data-id="' + id + '"]').forEach(function (s) {
      var f = s.dataset.fix, before = f === 'acct' ? acctPath(r[f]) : partnerName(r[f]);
      r[f] = s.value;
      if (f === 'partner' && !r.acct && S.partners[s.value].acct) r.acct = S.partners[s.value].acct;
      log('검증', r.id + ' ' + r.desc, f === 'acct' ? '계정과목' : '거래처', before, f === 'acct' ? acctPath(r.acct) : partnerName(r.partner), '검증');
      UI.val.fixed[r.id] = (f === 'acct' ? acctName(r.acct) : partnerName(r.partner));
    });
    save();
    UI.val.sel = null;
    toast(r.desc + ' — 저장했습니다. 남은 검증 오류 ' + errorRecs().length + '건');
    render();
  }
  function valEmpty() {
    return '<div class="empty"><div class="h2">모든 행이 검증을 통과했습니다</div><p class="text">필수값 누락과 차변·대변 불일치가 없습니다. 지금 전송 대기는 ' + pendingRecs().length + '건입니다.</p><a class="btn btn-solid" href="#/send" style="margin-top:16px">희망이음 전송으로</a></div>';
  }
  function errCountsLine(list) {
    var miss = list.filter(function (r) { return errorsOf(r).indexOf('diff') < 0; }).length;
    return { miss: miss, unb: list.length - miss };
  }
  VIEWS.validate = function (rt) {
    var ff = rt.a && S.files[rt.a] ? rt.a : null;
    var list = errorList(ff);
    var c = errCountsLine(list);
    var pend = pendingRecs().length;
    var head = '<div class="head-row"><div><h1>검증</h1><p class="text small" style="line-height:20px;margin-top:4px">' + (list.length ? '오류가 있는 행은 전송에서 빠집니다 · 지금 보낼 수 있는 행 ' + n(pend) + '건' : '모든 행이 통과했습니다 · 보낼 수 있는 행 ' + n(pend) + '건') + '</p></div><div class="actions"><button type="button" class="btn btn-outline" data-act="revalidate">' + ic('refresh') + '다시 검증</button><a class="btn ' + (list.length ? 'btn-outline' : 'btn-solid') + '" href="#/send">' + (list.length ? '통과한 ' + n(pend) + '건 전송' : '희망이음 전송') + '</a></div></div>' +
      (ff ? '<div class="notice">' + ic('sheet') + '<div class="grow">' + esc(S.files[ff].name) + ' 파일의 오류만 보고 있습니다.</div><a class="btn btn-plain" href="#/validate">전체 보기</a></div>' : '');
    UI.lastList = location.hash || '#/validate';
    var fixedIds = Object.keys(UI.val.fixed).filter(function (id) { var r = rec(id); return r && isValid(r) && (!ff || r.file === ff); });
    if (!list.length && !fixedIds.length) return head + valEmpty();
    var tab = UI.val.tab;
    var fixedRecs = fixedIds.map(rec).filter(function (r) { return tab !== 'diff' || isVoucher(r); }).filter(function (r) { return tab !== 'miss' || !isVoucher(r); });
    var shown = list.filter(function (r) { var d = errorsOf(r).indexOf('diff') >= 0; return tab === 'all' || (tab === 'diff' ? d : !d); });
    var tabs = '<div class="tabs" role="tablist">' + [['all', '전체', list.length], ['miss', '필수값 누락', c.miss], ['diff', '차대 불일치', c.unb]].map(function (t) { return '<button type="button" class="tab" role="tab" data-act="val-tab" data-tab="' + t[0] + '" aria-selected="' + (tab === t[0]) + '">' + t[1] + ' ' + chip('', t[2]) + '</button>'; }).join('') + '</div>';
    var rows = shown.map(function (r) {
      var sel = UI.val.sel === r.id, d = errorsOf(r).indexOf('diff') >= 0;
      var main = '<tr class="link' + (sel ? ' sel' : '') + '" data-testid="error-row" data-act="val-sel" data-id="' + r.id + '" tabindex="0" role="button" aria-expanded="' + sel + '"><td><span class="cell">' + ic(sel ? 'down' : 'right', 'ic16') + '<span class="t">' + esc(S.files[r.file].label.split(' ')[0] + ' ' + r.row + '행') + '</span></span></td><td class="date">' + r.date + '</td><td>' + esc(r.desc) + '</td><td class="num">' + won(d ? sumDr(r) : amountOf(r)) + '</td><td>' + chip('bad', esc(errReason(r))) + '</td></tr>';
      if (!sel) return main;
      var body = d ? '<div class="inline-form" style="align-items:flex-end"><div class="pair" style="grid-template-columns:repeat(3,auto);gap:0 40px"><div><div class="h">차변 합</div><div class="v num" style="text-align:left">' + won(sumDr(r)) + '</div></div><div><div class="h">대변 합</div><div class="v num" style="text-align:left">' + won(sumCr(r)) + '</div></div><div><div class="h">차액</div><div class="v num" style="text-align:left;color:var(--chip-bad-fg)">' + won(diffOf(r)) + '</div></div></div><div class="actbar" style="margin-left:auto"><a class="btn btn-solid" href="#/voucher/' + r.id + '">전표 열어 금액 고치기</a></div></div><p class="small muted" style="line-height:20px">차변과 대변이 같아지면 이 목록에서 빠집니다. 숫자 자리가 바뀐 금액이 흔한 원인입니다.</p>'
        : '<div class="inline-form" data-scope="' + r.id + '">' + fixFields(r, 'a-' + r.id) + '<div class="acts"><button type="button" class="btn btn-plain" data-act="val-sel" data-id="' + r.id + '">취소</button><button type="button" class="btn btn-solid" data-act="fix-save" data-id="' + r.id + '">저장</button></div></div>';
      return main + '<tr class="expand"><td colspan="5" style="padding:8px 16px 16px 40px">' + body + '</td></tr>';
    }).join('') + fixedRecs.map(function (r) {
      return '<tr class="link resolved" data-href="#/voucher/' + r.id + '"><td><span class="cell">' + ic('checkc', 'ic16 ok-ic') + '<span class="t">' + esc(S.files[r.file].label.split(' ')[0] + ' ' + r.row + '행') + '</span></span></td><td class="date">' + r.date + '</td><td class="muted">' + esc(r.desc) + '</td><td class="num muted">' + won(isVoucher(r) ? sumDr(r) : amountOf(r)) + '</td><td>' + chip('ok', '해결함' + (UI.val.fixed[r.id] ? ' · ' + esc(UI.val.fixed[r.id]) : '')) + '</td></tr>';
    }).join('');
    return head + tabs + '<div class="tbl-wrap"><table class="tbl"><colgroup><col style="width:20%"><col style="width:14%"><col style="width:28%"><col style="width:16%"><col style="width:22%"></colgroup><thead><tr><th>파일·행</th><th>일자</th><th>적요</th><th class="num">금액</th><th>사유</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      (!list.length ? valEmpty() : '');
  };
  /* ── 전표 상세 ───────────────────────────── */
  VIEWS.voucher = function (rt) {
    var r = rec(rt.a);
    if (!r) return '<a class="back" href="#/ledger">' + ic('left') + '회계 장부</a><h1 style="margin-top:16px">찾는 전표가 없습니다</h1><p class="text">' + esc(rt.a) + ' 전표는 아직 가져오지 않았거나 지워졌습니다.</p>';
    var draft = UI.vdraft && UI.vdraft.id === r.id ? UI.vdraft : (UI.vdraft = { id: r.id, lines: isVoucher(r) ? clone(r.lines) : null, acct: r.acct, partner: r.partner, prog: r.prog, desc: r.desc });
    var lines = draft.lines || (ioOf(r) === '수입' ? [{ acct: 'A2', dr: r.inAmt, cr: 0 }, { acct: r.acct, dr: 0, cr: r.inAmt }] : [{ acct: draft.acct, dr: r.outAmt, cr: 0 }, { acct: r.acc === 'CASH' ? 'A1' : 'A2', dr: 0, cr: r.outAmt }]);
    var dr = lines.reduce(function (a, l) { return a + (+l.dr || 0); }, 0), cr = lines.reduce(function (a, l) { return a + (+l.cr || 0); }, 0), diff = dr - cr;
    var back = /^#\/(ledger|validate|programs|send|reconcile)/.test(UI.lastList) ? UI.lastList : '#/ledger';
    var backName = { ledger: '회계 장부', validate: '검증', programs: '목적사업', send: '희망이음 전송', reconcile: '대조·반영' }[back.split('/')[1]] || '회계 장부';
    var st = recStatus(r);
    var p = prog(r.prog);
    var editable = !!draft.lines && !r.sent;
    var rowsHtml = lines.map(function (l, i) {
      var amtField = (+l.dr ? 'dr' : 'cr');
      var val = +l.dr || +l.cr || 0;
      var input = editable ? '<input class="input num" inputmode="numeric" data-act="line-amt" data-i="' + i + '" data-side="' + amtField + '" data-testid="line-amount-' + (i + 1) + '" aria-label="' + (i + 1) + '번째 줄 ' + (amtField === 'dr' ? '차변' : '대변') + ' 금액" value="' + n(val) + '" style="text-align:right">' : '<span data-testid="line-amount-' + (i + 1) + '">' + n(val) + '</span>';
      return '<tr><td>' + esc(acctPath(l.acct) || '(계정 없음)') + '</td><td class="muted">' + esc(draft.desc) + '</td><td class="num' + (editable ? ' tight' : '') + '">' + (amtField === 'dr' ? input : '') + '</td><td class="num' + (editable ? ' tight' : '') + '">' + (amtField === 'cr' ? input : '') + '</td></tr>';
    }).join('');
    return '<a class="back" href="' + back + '">' + ic('left') + backName + '</a>' +
      '<div class="head-row" style="margin-top:16px"><div><div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap"><h1>전표 ' + esc(r.id) + '</h1>' + (isVoucher(r) ? (diff ? chip('bad', '차대 불일치') : chip('ok', '차대 일치')) : '') + chip(st[0], st[1]) + '</div>' +
      '<div class="meta-row"><span class="mi">' + ic('calendar') + r.date + ' ' + r.time + '</span><span class="mi">' + ic(r.acc === 'CASH' ? 'wallet' : r.acc === 'TR' ? 'doc' : 'bank') + esc(D.accounts[r.acc].name) + '</span>' + (p ? '<span class="mi"><img class="thumb24" src="' + p.img + '" alt="">' + esc(p.name) + '</span>' : '') + '</div></div>' +
      '<div class="actions"><button type="button" class="btn btn-outline" data-act="v-revert">되돌리기</button><button type="button" class="btn btn-solid" data-act="v-save" data-testid="save-entry">저장</button></div></div>' +
      '<div class="big3"><div class="stat"><hr class="hr"><div class="stat-label">차변 합</div><div class="stat-value num" style="text-align:left" id="v-dr">' + won(dr) + '</div></div><div class="stat"><hr class="hr"><div class="stat-label">대변 합</div><div class="stat-value num" style="text-align:left" id="v-cr">' + won(cr) + '</div></div>' +
      '<div class="stat"><hr class="hr"><div class="stat-label">차액</div><div class="stat-value num" style="text-align:left;' + (diff ? 'color:var(--chip-bad-fg)' : '') + '" id="v-diff" data-testid="voucher-diff" data-amount="' + diff + '">' + won(diff) + '</div><div class="stat-note">' + (diff ? chip('bad', '맞지 않음') + '<span>차변과 대변이 같아야 보낼 수 있습니다</span>' : chip('ok', '일치') + '<span>희망이음으로 보낼 수 있습니다</span>') + '</div></div></div>' +
      '<h2 class="h2" style="margin-top:48px">분개</h2><div class="tbl-wrap"><table class="tbl"><colgroup><col style="width:36%"><col style="width:28%"><col style="width:18%"><col style="width:18%"></colgroup><thead><tr><th>계정</th><th>적요</th><th class="num">차변</th><th class="num">대변</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
      (r.sent ? '<p class="small muted" style="margin-top:8px">희망이음으로 보낸 전표라 금액은 대조·반영 화면에서 고칩니다.</p>' : '') +
      '<h2 class="h2" style="margin-top:48px">기본 정보</h2><dl class="dl">' +
      '<dt>적요</dt><dd style="padding:2px 0"><input class="input" data-act="v-field" data-f="desc" value="' + esc(draft.desc) + '" aria-label="적요"></dd>' +
      '<dt>계정과목</dt><dd style="padding:2px 0"><select class="select' + (draft.acct ? '' : ' err') + '" data-act="v-field" data-f="acct" aria-label="계정과목"><option value="">고르세요</option>' + acctOptions(draft.acct, true) + '</select></dd>' +
      '<dt>거래처</dt><dd style="padding:2px 0"><select class="select' + (draft.partner ? '' : ' err') + '" data-act="v-field" data-f="partner" aria-label="거래처"><option value="">고르세요</option>' + partnerOptions(draft.partner) + '</select></dd>' +
      '<dt>목적사업</dt><dd style="padding:2px 0"><select class="select" data-act="v-field" data-f="prog" aria-label="목적사업">' + Object.keys(S.programs).map(function (k) { return '<option value="' + k + '"' + (draft.prog === k ? ' selected' : '') + '>' + esc(S.programs[k].name) + '</option>'; }).join('') + '</select></dd></dl>' +
      '<h2 class="h2" style="margin-top:48px">원본 행</h2><dl class="dl"><dt>파일</dt><dd>' + esc(S.files[r.file] ? S.files[r.file].name : r.file) + '</dd><dt>행 번호</dt><dd>' + r.row + '</dd><dt>원본 값</dt><dd>' + esc(r.bankMemo ? r.bankMemo + ' · ' + r.content : (D.sourceRecords().filter(function (x) { return x.id === r.id; })[0] || r).desc) + '</dd>' +
      '<dt>희망이음 전송</dt><dd>' + (r.sent ? esc(r.sent) + (r.sendFail ? ' · 실패' : ' · 성공') : '아직 보내지 않음') + '</dd><dt>회계 반영</dt><dd>' + (r.applied ? esc(r.applied) : '반영 전') + '</dd></dl>';
  };
  function voucherLive() {
    var d = UI.vdraft; if (!d || !d.lines) return;
    var dr = d.lines.reduce(function (a, l) { return a + (+l.dr || 0); }, 0), cr = d.lines.reduce(function (a, l) { return a + (+l.cr || 0); }, 0), diff = dr - cr;
    var e = document.getElementById('v-diff'); if (!e) return;
    document.getElementById('v-dr').textContent = won(dr); document.getElementById('v-cr').textContent = won(cr);
    e.textContent = won(diff); e.dataset.amount = diff; e.style.color = diff ? 'var(--chip-bad-fg)' : '';
  }
  function saveVoucher() {
    var r = rec(route().a), d = UI.vdraft; if (!r || !d) return;
    var label = r.id + ' ' + r.desc;
    if (d.lines) d.lines.forEach(function (l, i) {
      var o = r.lines[i];
      if (+o.dr !== +l.dr) log('전표', label, (i + 1) + '번째 줄 차변', n(o.dr), n(l.dr), '전표');
      if (+o.cr !== +l.cr) log('전표', label, (i + 1) + '번째 줄 대변', n(o.cr), n(l.cr), '전표');
    });
    if (d.desc !== r.desc) log('전표', label, '적요', r.desc, d.desc, '전표');
    if (d.acct !== r.acct) log('전표', label, '계정과목', acctPath(r.acct), acctPath(d.acct), '전표');
    if (d.partner !== r.partner) log('전표', label, '거래처', partnerName(r.partner), partnerName(d.partner), '전표');
    if (d.prog !== r.prog) log('전표', label, '목적사업', prog(r.prog) ? prog(r.prog).name : '', prog(d.prog).name, '전표');
    if (d.lines) r.lines = clone(d.lines);
    r.desc = d.desc; r.acct = d.acct || null; r.partner = d.partner || null; r.prog = d.prog;
    if (isVoucher(r) && !diffOf(r)) UI.val.fixed[r.id] = '차액 0';
    save(); UI.vdraft = null;
    toast(isVoucher(r) && diffOf(r) ? '저장했습니다. 차액 ' + won(diffOf(r)) + '이 남아 있습니다.' : '저장했습니다. 남은 검증 오류 ' + errorRecs().length + '건');
    render();
  }

  /* ── 희망이음 전송 ───────────────────────────── */
  function sendState() {
    if (UI.sending) return 'sending';
    var last = S.batches[S.batches.length - 1];
    if (last && last.failed.length) return 'partial';
    if (!pendingRecs().length) return 'done';
    return 'ready';
  }
  var STATE_CHIP = { ready: ['', '보낼 준비'], sending: ['', '보내는 중'], partial: ['bad', '일부 실패'], done: ['ok', '완료'] };
  VIEWS.send = function (rt) {
    if (rt.a) return sendDetail(rt.a);
    UI.lastList = '#/send';
    var pend = pendingRecs(), errs = errorRecs().length, st = sendState();
    var tin = pend.filter(function (r) { return ioOf(r) === '수입'; }).reduce(function (a, r) { return a + amountOf(r); }, 0);
    var tout = pend.filter(function (r) { return ioOf(r) === '지출'; }).reduce(function (a, r) { return a + amountOf(r); }, 0);
    var ttr = pend.filter(function (r) { return ioOf(r) === '대체'; }).reduce(function (a, r) { return a + amountOf(r); }, 0);
    var draftOk = S.draft && S.draft.ids.length === pend.length;
    var html = '<div class="head-row"><h1>희망이음 전송</h1><div class="actions"><button type="button" class="btn btn-solid" data-act="make-std" data-testid="make-standard-excel"' + (pend.length ? '' : ' disabled') + '>' + ic('sheet') + '표준 엑셀 만들기</button></div></div>' +
      '<div class="summary-line"><span>전송 대기 <b>' + n(pend.length) + '건</b></span><span>수입 <b class="num">' + won(tin) + '</b></span><span>지출 <b class="num">' + won(tout) + '</b></span><span>대체 <b class="num">' + won(ttr) + '</b></span><span>오류로 제외 <a class="inline-link" href="#/validate" data-testid="send-errors-link"><b>' + errs + '건</b></a></span>' +
      '<span style="margin-left:auto" data-testid="send-state" data-state="' + st + '">' + chip(STATE_CHIP[st][0], STATE_CHIP[st][1]) + '</span></div>' +
      (!pend.length ? '<p class="text" style="margin-top:12px">보낼 건이 없습니다' + (errs ? ' — 오류 ' + errs + '건은 검증에서 고친 뒤 보낼 수 있습니다.' : '.') + '</p>' : '');
    if (UI.sending) html += '<div class="notice" style="display:block"><div>표준연계모듈로 ' + n(UI.sending) + '건을 보내는 중입니다…</div><div class="progress"><span id="send-bar"></span></div></div>';
    else if (draftOk) {
      var rows = S.draft.ids.map(rec).filter(Boolean);
      html += '<div class="sub-row" style="margin-top:40px"><div><h2 class="h2">표준 엑셀 미리보기</h2><p class="small muted" style="line-height:20px">희망이음 업로드 양식 ' + esc(S.settings.w4cVersion) + ' · 열 12개 · ' + n(rows.length) + '행 · 만든 시각 ' + esc(S.draft.at.slice(11)) + '</p></div><div class="actions" style="display:flex;gap:16px"><button type="button" class="btn btn-outline" data-act="dl-std" data-testid="download-standard">' + ic('download') + '내려받기</button><button type="button" class="btn btn-solid" data-act="send-w4c" data-testid="send-w4c">' + ic('send') + '희망이음으로 전송</button></div></div>' +
        '<div class="tbl-wrap"><table class="tbl dense"><colgroup><col style="width:13%"><col style="width:6%"><col style="width:12%"><col style="width:26%"><col style="width:13%"><col style="width:11%"><col style="width:9%"><col style="width:10%"></colgroup><thead><tr><th>회계일자</th><th>구분</th><th>목</th><th>적요</th><th>거래처</th><th class="num">금액</th><th>자금원천</th><th>증빙</th></tr></thead><tbody>' +
        rows.slice(0, 8).map(function (r) { var s = stdRow(r); return '<tr><td class="date">' + s[1] + '</td><td>' + s[2] + '</td><td>' + esc(s[5]) + '</td><td>' + esc(s[6]) + '</td><td>' + esc(s[7]) + '</td><td class="num">' + n(s[8]) + '</td><td>' + s[9] + '</td><td>' + s[10] + '</td></tr>'; }).join('') +
        '</tbody></table></div><p class="small muted" style="margin-top:8px">처음 8행 · 내려받는 파일에는 회계연도·관·항·사업명 열까지 ' + n(rows.length) + '행이 모두 들어갑니다.</p>';
    } else if (pend.length) {
      html += '<div class="empty"><div class="h2">표준 엑셀을 먼저 만듭니다</div><p class="text">검증을 통과한 ' + n(pend.length) + '건을 희망이음 업로드 양식(' + esc(S.settings.w4cVersion) + ')으로 바꿉니다. 만든 뒤 파일로 받거나 표준연계모듈로 바로 보낼 수 있습니다.</p></div>';
    }
    html += '<h2 class="h2" style="margin-top:56px">지난 전송</h2><div class="tbl-wrap"><table class="tbl"><colgroup><col style="width:18%"><col style="width:22%"><col style="width:14%"><col style="width:14%"><col style="width:14%"><col style="width:18%"></colgroup><thead><tr><th>묶음</th><th>전송 일시</th><th class="num">건수</th><th class="num">성공</th><th class="num">실패</th><th>상태</th></tr></thead><tbody>' +
      S.batches.slice().reverse().map(function (b) { return '<tr class="link" data-href="#/send/' + b.id + '"><td><a class="rowlink" href="#/send/' + b.id + '">' + b.id + '</a></td><td class="date">' + b.at + '</td><td class="num">' + b.ids.length + '</td><td class="num">' + (b.ids.length - b.failed.length) + '</td><td class="num">' + b.failed.length + '</td><td>' + (b.failed.length ? chip('bad', '실패 ' + b.failed.length + '건') : chip('ok', '완료')) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    return html;
  };
  function makeStd() {
    var pend = pendingRecs(); if (!pend.length) return;
    S.draft = { at: nowStamp(), ids: pend.map(function (r) { return r.id; }) };
    save(); toast('표준 엑셀을 만들었습니다 — ' + pend.length + '행'); render();
  }
  function stdFileFor(ids, name) {
    var rows = [STD_HEAD].concat(ids.map(rec).filter(Boolean).map(stdRow));
    download(X.write(rows, '희망이음 업로드'), name);
  }
  function nextBatchId() { return 'B-2612-' + (S.batches.length + 1); }
  function sendW4c() {
    var pend = pendingRecs(); if (!pend.length) return;
    dialog({ title: '희망이음으로 보낼까요?', text: n(pend.length) + '건을 표준연계모듈로 보냅니다. 보낸 뒤에는 금액을 이 화면에서 고칠 수 없고, 대조·반영에서 맞춥니다.', ok: '전송', testid: 'confirm-send', onOk: function () {
      var ids = pend.map(function (r) { return r.id; });
      // 이전 실패 건이 섞여 있으면 그 묶음의 재전송으로 처리하지 않고 새 묶음에 담는다
      var id = nextBatchId();
      var failIdx = Math.min(ids.length - 1, 40);
      UI.sending = ids.length; render();
      var bar = document.getElementById('send-bar'); if (bar) requestAnimationFrame(function () { bar.style.width = '100%'; });
      setTimeout(function () {
        var failed = ids.length > 3 ? [ids[failIdx]] : [];
        S.batches.forEach(function (b) { b.failed = b.failed.filter(function (f) { return ids.indexOf(f) < 0; }); });
        S.batches.push({ id: id, at: nowStamp(), ids: ids, failed: failed, tries: 1, reasons: failed.length ? { 0: '희망이음 응답 시간 초과(일시 오류)' } : {} });
        ids.forEach(function (x) { var r = rec(x); r.sent = id; r.sendFail = failed.indexOf(x) >= 0; });
        S.draft = null;
        log('희망이음 전송', '전송 묶음 ' + id, '전송', '—', (ids.length - failed.length) + '건 성공' + (failed.length ? ' · ' + failed.length + '건 실패' : ''), '전송');
        save(); UI.sending = false;
        location.hash = '#/send/' + id;
      }, 1500);
    } });
  }
  function resendFailed(id) {
    var b = batch(id); if (!b || !b.failed.length) return;
    var ids = b.failed.slice();
    UI.sending = ids.length; render();
    setTimeout(function () {
      b.failed = []; b.tries = (b.tries || 1) + 1; b.resentAt = nowStamp();
      ids.forEach(function (x) { var r = rec(x); r.sendFail = false; r.sent = id; });
      log('희망이음 전송', '전송 묶음 ' + id, '실패 건 다시 전송', ids.length + '건 실패', ids.length + '건 성공', '전송');
      save(); UI.sending = false; toast('실패한 ' + ids.length + '건을 다시 보냈습니다. 모두 성공했습니다.'); render();
    }, 1500);
  }
  function sendDetail(id) {
    var b = batch(id);
    if (!b) return '<a class="back" href="#/send">' + ic('left') + '희망이음 전송</a><h1 style="margin-top:16px">전송 묶음을 찾을 수 없습니다</h1>';
    var st = UI.sending ? 'sending' : b.failed.length ? 'partial' : 'done';
    var rows = b.ids.map(rec).filter(Boolean).sort(function (x, y) { var fx = b.failed.indexOf(x.id) >= 0, fy = b.failed.indexOf(y.id) >= 0; if (fx !== fy) return fx ? -1 : 1; return (x.date + x.time) < (y.date + y.time) ? -1 : 1; });
    var per = 20, pages = Math.ceil(rows.length / per), pg = Math.min(UI.sendPage, pages) || 1;
    var tin = rows.filter(function (r) { return ioOf(r) === '수입'; }).reduce(function (a, r) { return a + amountOf(r); }, 0);
    return '<a class="back" href="#/send">' + ic('left') + '희망이음 전송</a>' +
      '<div class="head-row" style="margin-top:16px"><div><div style="display:flex;align-items:center;gap:16px"><h1>전송 묶음 ' + esc(b.id) + '</h1><span data-testid="send-state" data-state="' + st + '">' + chip(STATE_CHIP[st][0], STATE_CHIP[st][1]) + '</span></div>' +
      '<div class="meta-row"><span class="mi">' + ic('calendar') + esc(b.at) + (b.resentAt ? ' · 다시 전송 ' + esc(b.resentAt.slice(11)) : '') + '</span><span class="mi">' + ic('send') + '표준연계모듈 · 양식 ' + esc(S.settings.w4cVersion) + '</span><span class="mi">' + ic('wallet') + '수입 ' + won(tin) + '</span></div></div>' +
      '<div class="actions"><button type="button" class="btn btn-outline" data-act="dl-batch" data-id="' + b.id + '">' + ic('download') + '표준 엑셀 내려받기</button><button type="button" class="btn btn-solid" data-act="resend" data-id="' + b.id + '" data-testid="resend-failed"' + (b.failed.length && !UI.sending ? '' : ' disabled') + '>' + ic('refresh') + '실패 건 다시 전송</button></div></div>' +
      (UI.sending ? '<div class="notice" style="display:block"><div>실패한 ' + UI.sending + '건을 다시 보내는 중입니다…</div><div class="progress"><span style="width:60%"></span></div></div>' : '') +
      '<div class="big3"><div class="stat"><hr class="hr"><div class="stat-label">전송 건수</div><div class="stat-value">' + n(b.ids.length) + '<small>건</small></div></div><div class="stat"><hr class="hr"><div class="stat-label">성공</div><div class="stat-value">' + n(b.ids.length - b.failed.length) + '<small>건</small></div></div><div class="stat"><hr class="hr"><div class="stat-label">실패</div><div class="stat-value"' + (b.failed.length ? ' style="color:var(--chip-bad-fg)"' : '') + '>' + n(b.failed.length) + '<small>건</small></div><div class="stat-note">' + (b.failed.length ? chip('bad', '다시 전송 필요') + '<span>일시 오류 — 그 건만 다시 보냅니다</span>' : chip('ok', '없음') + '<span>' + (b.tries > 1 ? '다시 전송 후 모두 성공' : '한 번에 모두 성공') + '</span>') + '</div></div></div>' +
      '<h2 class="h2" style="margin-top:48px">보낸 행</h2><div class="tbl-wrap"><table class="tbl"><colgroup><col style="width:14%"><col style="width:30%"><col style="width:18%"><col style="width:16%"><col style="width:22%"></colgroup><thead><tr><th>회계일자</th><th>적요</th><th>거래처</th><th class="num">금액</th><th>결과</th></tr></thead><tbody>' +
      rows.slice((pg - 1) * per, pg * per).map(function (r) { var f = b.failed.indexOf(r.id) >= 0; return '<tr><td class="date">' + r.date + '</td><td>' + esc(r.desc) + '</td><td>' + esc(partnerName(r.partner)) + '</td><td class="num' + (f ? ' strike' : '') + '">' + n(amountOf(r)) + '</td><td>' + (f ? chip('bad', '실패') + ' <span class="small" style="color:var(--chip-bad-fg)">응답 시간 초과</span>' : chip('ok', '성공')) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' + pager(pg, pages, 'send-page');
  }
  function pager(pg, pages, act) {
    if (pages <= 1) return '';
    var nums = ''; for (var i = 1; i <= pages; i++) nums += '<button type="button" class="btn btn-plain pg" data-act="' + act + '" data-p="' + i + '"' + (i === pg ? ' aria-current="page"' : '') + '>' + i + '</button>';
    return '<nav class="pager" aria-label="쪽 나눔"><button type="button" class="btn btn-plain" data-act="' + act + '" data-p="' + (pg - 1) + '"' + (pg <= 1 ? ' disabled' : '') + '>' + ic('left', 'ic16') + '이전</button><div class="pages">' + nums + '</div><button type="button" class="btn btn-plain" data-act="' + act + '" data-p="' + (pg + 1) + '"' + (pg >= pages ? ' disabled' : '') + '>다음' + ic('right', 'ic16') + '</button></nav>';
  }

  /* ── 대조·반영 ───────────────────────────── */
  var W4C_FILE = '희망이음_12월_회계내역_내려받기.xlsx';
  var INTERNAL_ONLY_ID = 'NH-2612-039'; // 12/22 경로식당 부식 — 희망이음 파일에 없음
  function w4cFileRows() {
    // 올리는 순간 12월 전송 기록에서 만들고, 정해 둔 세 가지 차이만 넣는다
    var rows = sentRecs().filter(function (r) { return r.id !== INTERNAL_ONLY_ID; }).map(function (r) {
      var amt = amountOf(r);
      if (r.id === 'NH-2612-013' && !S.recon.gasFixedOnW4c) amt = 421800;
      return { rec: r.id, date: r.date, desc: r.desc, io: ioOf(r), amount: amt };
    });
    if (!S.recon.subsidyAdded) rows.push({ rec: null, date: '2026-12-12', desc: '12월 시도보조금(경로식당)', io: '수입', amount: 3200000 });
    return rows;
  }
  function loadW4c() {
    var rows = w4cFileRows();
    var tin = rows.filter(function (r) { return r.io === '수입'; }).reduce(function (a, r) { return a + r.amount; }, 0);
    var tout = rows.filter(function (r) { return r.io === '지출'; }).reduce(function (a, r) { return a + r.amount; }, 0);
    var ttr = rows.filter(function (r) { return r.io === '대체'; }).reduce(function (a, r) { return a + r.amount; }, 0);
    S.recon.loaded = { name: W4C_FILE, at: nowStamp(), count: rows.length, inSum: tin, outSum: tout, trSum: ttr, rows: rows };
    S.recon.cycle = 'loaded';
    log('대조·반영', W4C_FILE, '희망이음 파일 올리기', '—', rows.length + '건', '대조');
    save(); render();
  }
  function runReconcile() {
    var L = S.recon.loaded; if (!L) return;
    UI.reconBusy = true; render();
    setTimeout(function () {
      var byRec = {}; L.rows.forEach(function (w) { if (w.rec) byRec[w.rec] = w; });
      var items = [], matched = 0, k = 0;
      sentRecs().forEach(function (r) {
        var w = byRec[r.id];
        if (!w) items.push({ id: 'm' + (++k), kind: 'internal-only', rec: r.id, internal: amountOf(r), w4c: null, date: r.date, desc: r.desc, io: ioOf(r), resolved: null });
        else if (w.amount !== amountOf(r)) items.push({ id: 'm' + (++k), kind: 'amount', rec: r.id, internal: amountOf(r), w4c: w.amount, date: r.date, desc: r.desc, io: ioOf(r), resolved: null });
        else matched++;
      });
      L.rows.filter(function (w) { return !w.rec; }).forEach(function (w) { items.push({ id: 'm' + (++k), kind: 'w4c-only', internal: null, w4c: w.amount, date: w.date, desc: w.desc, io: w.io, partner: '시청 노인복지과', resolved: null }); });
      var order = { amount: 0, 'w4c-only': 1, 'internal-only': 2 };
      items.sort(function (a, b) { return order[a.kind] - order[b.kind]; });
      S.recon.items = items; S.recon.matched = matched; S.recon.target = sentRecs().length + L.rows.filter(function (w) { return !w.rec; }).length;
      S.recon.runAt = nowStamp(); S.recon.source = L.name; S.recon.cycle = 'compared';
      log('대조·반영', '12월 대조', '대조', '—', '일치 ' + matched + ' · 불일치 ' + items.length, '대조');
      UI.rec.sel = null; UI.reconBusy = false; save(); render();
    }, 800);
  }
  var KIND = { amount: '금액 차이', 'w4c-only': '희망이음에만', 'internal-only': '내부에만' };
  var ACTIONS = {
    amount: [['bank', '통장 금액으로 맞추기', '내부 장부(통장) 금액이 맞습니다. 희망이음 쪽 금액을 고칠 목록에 올립니다.'], ['w4c', '희망이음 값 채택', '희망이음 금액으로 내부 장부를 고칩니다.']],
    'w4c-only': [['add', '내부에 추가', '희망이음에 직접 등록된 건을 내부 장부(대체전표)에 추가합니다.'], ['del', '희망이음 삭제 확인', '희망이음에서 지울 건으로 표시합니다.']],
    'internal-only': [['resend', '다시 전송 대상으로', '이 건을 전송 대기로 되돌립니다.'], ['ok', '희망이음 등록 확인', '희망이음에 따로 등록한 것을 확인했습니다.']]
  };
  function resolveItem(itemId, how) {
    var it = S.recon.items.filter(function (i) { return i.id === itemId; })[0]; if (!it || it.resolved) return;
    var act = ACTIONS[it.kind].filter(function (a) { return a[0] === how; })[0];
    var r = it.rec ? rec(it.rec) : null;
    if (it.kind === 'amount' && how === 'w4c' && r) {
      var before = amountOf(r);
      if (isVoucher(r)) { r.lines[0].dr = it.w4c; r.lines[r.lines.length - 1].cr = it.w4c; } else if (r.outAmt) r.outAmt = it.w4c; else r.inAmt = it.w4c;
      log('대조·반영', r.id + ' ' + r.desc, '금액', n(before), n(it.w4c), '대조');
    } else if (it.kind === 'amount' && how === 'bank') {
      S.recon.gasFixedOnW4c = it.rec === 'NH-2612-013';
      log('대조·반영', (r ? r.id + ' ' : '') + it.desc, '금액 차이 처리', '희망이음 ' + n(it.w4c), '통장 ' + n(it.internal) + '으로 맞춤', '대조');
    } else if (it.kind === 'w4c-only' && how === 'add') {
      var nid = 'JV-2612-' + String(S.records.filter(function (x) { return /^JV-/.test(x.id); }).length + 1).padStart(3, '0');
      S.records.push({ id: nid, file: 'F3', acc: 'TR', kind: 'transfer', row: 0, date: it.date, time: '09:00', desc: it.desc, partner: 'self', acct: 'I3', prog: 'P1', lines: [{ acct: 'A2', dr: it.w4c, cr: 0 }, { acct: 'I3', dr: 0, cr: it.w4c }], inAmt: 0, outAmt: 0, sent: 'W4C', applied: nowStamp() });
      S.recon.subsidyAdded = true;
      log('대조·반영', it.desc, '내부에 추가', '(없음)', nid + ' ' + won(it.w4c), '대조');
    } else if (it.kind === 'internal-only' && how === 'resend' && r) {
      r.sent = null; r.sendFail = false;
      log('대조·반영', r.id + ' ' + r.desc, '전송 상태', '전송됨', '전송 대기', '대조');
    } else {
      log('대조·반영', (r ? r.id + ' ' : '') + it.desc, KIND[it.kind] + ' 처리', '미처리', act[1], '대조');
    }
    it.resolved = { how: how, label: act[1], at: nowStamp() };
    UI.rec.sel = it.id; save(); toast(it.desc + ' — ' + act[1] + '. 남은 불일치 ' + openItems().length + '건'); render();
  }
  function applyLedger() {
    if (S.recon.cycle !== 'compared') return;
    var bad = {}; S.recon.items.forEach(function (i) { if (i.rec && !(i.resolved && (i.resolved.how === 'bank' || i.resolved.how === 'w4c'))) bad[i.rec] = true; });
    var cnt = 0, at = nowStamp();
    sentRecs().forEach(function (r) { if (!bad[r.id] && !r.applied) { r.applied = at; cnt++; } });
    S.recon.cycle = 'applied'; S.recon.appliedCount = sentRecs().filter(function (r) { return r.applied; }).length;
    log('대조·반영', '12월 대조', '회계 반영', '미반영', '반영됨 ' + cnt + '건 추가(누적 ' + S.recon.appliedCount + '건)', '대조');
    save(); toast('회계 장부에 ' + cnt + '건을 반영했습니다.'); render();
  }
  function reconState() { return S.recon.cycle === 'compared' ? 'compared' : S.recon.cycle === 'applied' ? 'applied' : 'idle'; }
  function itemVals(it) {
    return { internal: it.internal == null ? '없음' : won(it.internal), w4c: it.w4c == null ? '없음' : won(it.w4c), gap: it.internal != null && it.w4c != null ? won(it.w4c - it.internal) : won(it.internal || it.w4c) };
  }
  function actionButtons(it, withTestid) {
    if (it.resolved) return chip('ok', '처리함 · ' + esc(it.resolved.label));
    return ACTIONS[it.kind].map(function (a, i) { return '<button type="button" class="btn ' + (i === 0 ? 'btn-solid' : 'btn-outline') + '" data-act="resolve" data-item="' + it.id + '" data-how="' + a[0] + '"' + (i === 0 && withTestid ? ' data-testid="resolve-mismatch"' : '') + ' title="' + esc(a[2]) + '">' + esc(a[1]) + '</button>'; }).join('');
  }
  function kindChip(it) { return chip(it.resolved ? '' : 'bad', KIND[it.kind]); }
  VIEWS.reconcile = function () {
    UI.lastList = '#/reconcile';
    var st = reconState(), L = S.recon.loaded, items = S.recon.items, open = openItems();
    var head = '<div class="head-row"><h1>대조·반영</h1><div class="actions"><span data-testid="reconcile-status" data-state="' + st + '" style="align-self:center">' + (st === 'applied' ? chip('ok', '반영 완료') : st === 'compared' ? chip('', '대조 완료 · 반영 전') : chip('', '새 대조 전')) + '</span>' +
      '<button type="button" class="btn btn-solid" data-act="apply-ledger" data-testid="apply-ledger"' + (st === 'compared' ? '' : ' disabled') + '>회계에 반영</button></div></div>';
    var sst = sendState();
    var up = '<div class="sub-row" style="margin-top:32px"><h2 class="h2">희망이음 파일</h2><span class="small muted" style="display:inline-flex;gap:8px;align-items:center">12월 희망이음 전송 <span data-testid="send-state" data-state="' + sst + '">' + chip(STATE_CHIP[sst][0], STATE_CHIP[sst][1]) + '</span></span></div><div class="filepick" style="margin-top:12px;border-top:1px solid var(--c-line)">' +
      '<button type="button" class="fileopt" data-act="w4c-sample" data-testid="sample-file-w4c" aria-pressed="' + !!L + '"><span class="radio-dot"></span><span class="fi">' + ic('cdown') + '</span><span class="grow"><span class="fn" style="display:block">' + W4C_FILE + '</span><span class="fm" style="display:block">희망이음 > 회계 > 내려받기 · 12월 전송분' + (L ? ' · 올림 ' + esc(L.at.slice(11)) : '') + '</span></span>' + (L ? chip('ok', '올림') : chip('', '샘플')) + '</button></div>';
    if (L && st !== 'applied') up += '<div class="summary-line" style="margin-top:0"><span>불러온 건수 <b>' + n(L.count) + '건</b></span><span>기간 <b>2026-12-01 ~ 12-31</b></span><span>수입 <b class="num">' + won(L.inSum) + '</b></span><span>지출 <b class="num">' + won(L.outSum) + '</b></span><span>대체 <b class="num">' + won(L.trSum || 0) + '</b></span>' +
      '<button type="button" class="btn ' + (st === 'compared' ? 'btn-outline' : 'btn-solid') + '" data-act="run-recon" data-testid="run-reconcile" style="margin-left:auto">' + ic('shuffle') + (st === 'compared' ? '다시 대조' : '대조') + '</button></div>';
    else if (!L) up += '<p class="text" style="margin-top:12px">희망이음에서 내려받은 파일을 올리면 내부 장부와 한 줄씩 맞춰 봅니다.</p>';
    if (UI.reconBusy) return head + up + '<div class="notice" style="display:block"><div>내부 장부 ' + n(sentRecs().length) + '건과 희망이음 ' + n(L.count) + '건을 맞추는 중입니다…</div><div class="progress"><span style="width:70%"></span></div></div>';
    var result;
    if (st === 'idle') result = '<h2 class="h2" style="margin-top:32px">지난 대조(' + esc(S.recon.runAt) + ')에서 남은 불일치</h2>';
    else result = '<div class="sub-row" style="margin-top:32px"><h2 class="h2">대조 결과</h2><span class="small muted">대조 대상 <b style="color:var(--c-text)">' + n(S.recon.target) + '건</b> · 일치 <b style="color:var(--c-text)">' + n(S.recon.matched) + '건</b> · 미처리 ' + chip(open.length ? 'bad' : 'ok', open.length + '건') + '</span></div>';
    if (st === 'applied') result += '<div class="notice ok">' + ic('checkc') + '<div class="grow">회계 장부에 반영했습니다 — 반영됨 ' + n(S.recon.appliedCount) + '건.' + (open.length ? ' 남은 불일치는 아래에서 이어서 처리할 수 있습니다.' : '') + '</div><a class="btn btn-plain" href="#/ledger">장부 보기</a></div>';
    else if (st === 'compared' && !open.length && items.length) result += '<div class="notice ok">' + ic('checkc') + '<div class="grow">불일치 ' + items.length + '건을 모두 처리했습니다. \'회계에 반영\'을 누르면 일치한 ' + n(S.recon.matched) + '건과 처리한 건이 장부에 반영됩니다.</div></div>';
    if (!items.length) return head + up + result + '<div class="empty"><div class="h2">불일치가 없습니다</div><p class="text">희망이음과 내부 장부가 모두 맞습니다.</p></div>';
    var tab = UI.rec.tab;
    var shown = items.filter(function (i) { return tab === 'all' || i.kind === tab; });
    var tabs = '<div class="tabs" role="tablist" style="margin-top:12px">' + [['all', '전체'], ['amount', '금액 차이'], ['w4c-only', '희망이음에만'], ['internal-only', '내부에만']].map(function (t) { var c = items.filter(function (i) { return t[0] === 'all' || i.kind === t[0]; }).length; return '<button type="button" class="tab" role="tab" data-act="rec-tab" data-tab="' + t[0] + '" aria-selected="' + (tab === t[0]) + '">' + t[1] + ' ' + chip('', c) + '</button>'; }).join('') + '</div>';
    var rows = shown.map(function (it) {
      var v = itemVals(it), sel = UI.rec.sel === it.id;
      var main = '<tr class="link' + (sel ? ' sel' : '') + (it.resolved ? ' resolved' : '') + '" data-testid="mismatch-row" data-kind="' + it.kind + '" data-act="rec-sel" data-item="' + it.id + '" tabindex="0" role="button" aria-expanded="' + sel + '"><td><span class="cell">' + ic(sel ? 'down' : 'right', 'ic16') + kindChip(it) + '</span></td><td class="date">' + it.date + '</td><td>' + esc(it.desc) + '</td><td class="num">' + v.internal + '</td><td class="num">' + v.w4c + '</td><td class="num">' + (it.resolved ? chip('ok', '처리함') : it.kind === 'amount' ? v.gap : '—') + '</td></tr>';
      if (!sel) return main;
      var why = it.resolved ? '처리함 · ' + esc(it.resolved.label) + ' (' + esc(it.resolved.at.slice(11)) + ')' : (it.kind === 'amount' ? '차이 <b class="num" style="color:var(--chip-bad-fg)">' + v.gap + '</b> · ' : '') + esc(ACTIONS[it.kind][0][2]);
      return main + '<tr class="expand"><td colspan="6" style="padding:8px 16px 16px 40px"><p class="small" style="line-height:20px;margin-bottom:8px">' + why + '</p><div class="actbar">' + (it.resolved ? '' : actionButtons(it, true)) + (it.rec ? '<a class="btn btn-plain" href="#/voucher/' + it.rec + '">전표 보기</a>' : '') + '</div></td></tr>';
    }).join('');
    return head + up + result + tabs + '<div class="tbl-wrap"><table class="tbl"><colgroup><col style="width:18%"><col style="width:14%"><col style="width:27%"><col style="width:13%"><col style="width:15%"><col style="width:13%"></colgroup><thead><tr><th>종류</th><th>일자</th><th>적요</th><th class="num">내부 값</th><th class="num">희망이음 값</th><th class="num">차이</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  };
  /* ── 회계 장부 ───────────────────────────── */
  VIEWS.ledger = function (rt) {
    UI.lastList = '#/ledger';
    var progFilter = rt.a === 'prog' && S.programs[rt.b] ? rt.b : null;
    var acc = UI.ledger.acc;
    var all = ledgerRows(acc), rowsAsc = all.filter(function (x) { return !progFilter || x.r.prog === progFilter; });
    var rows = rowsAsc.slice().reverse();
    var per = 20, pages = Math.max(1, Math.ceil(rows.length / per)), pg = Math.min(UI.ledger.page, pages);
    var tin = rowsAsc.reduce(function (a, x) { return a + x.inAmt; }, 0), tout = rowsAsc.reduce(function (a, x) { return a + x.outAmt; }, 0);
    var tr = acc === 'TR';
    var tabs = '<div class="tabs" role="tablist">' + ['NH', 'KB', 'CASH', 'TR'].map(function (a) { return '<button type="button" class="tab" role="tab" data-act="ledger-acc" data-acc="' + a + '" aria-selected="' + (acc === a) + '">' + D.accounts[a].short + ' ' + chip('', S.records.filter(function (r) { return r.acc === a && (!progFilter || r.prog === progFilter); }).length) + '</button>'; }).join('') + '</div>';
    var applied = S.records.filter(function (r) { return r.acc === acc && r.applied; }).length;
    var sum = tr ? '<div class="summary-line" style="margin-top:0;border-top:0"><span>' + esc(D.accounts[acc].no) + '</span><span>차변 합 <b class="num">' + won(rowsAsc.reduce(function (a, x) { return a + sumDr(x.r); }, 0)) + '</b></span><span>반영됨 <b>' + applied + '건</b></span></div>'
      : '<div class="summary-line" style="margin-top:0;border-top:0"><span>' + esc(D.accounts[acc].no) + '</span><span>2026-12-01 잔액 <b class="num">' + won(D.accounts[acc].open) + '</b></span><span>입금 <b class="num">' + won(tin) + '</b></span><span>출금 <b class="num">' + won(tout) + '</b></span><span>현재 잔액 <b class="num">' + won(all.length ? all[all.length - 1].bal : D.accounts[acc].open) + '</b></span><span>반영됨 <b>' + applied + '건</b></span></div>';
    var body = rows.slice((pg - 1) * per, pg * per).map(function (x) {
      var r = x.r, p = prog(r.prog), st = recStatus(r);
      return '<tr class="link" data-href="#/voucher/' + r.id + '"><td class="date"><a class="rowlink" href="#/voucher/' + r.id + '" title="' + r.date + ' ' + r.time + ' · ' + r.id + '">' + md(r.date) + '</a></td><td title="' + esc(r.desc + (p ? ' · ' + p.name : '')) + '">' + esc(r.desc) + '</td><td>' + (r.acct ? esc(acctName(r.acct)) : '<span style="color:var(--chip-bad-fg)">없음</span>') + '</td><td>' + (r.partner ? esc(partnerName(r.partner)) : '<span style="color:var(--chip-bad-fg)">없음</span>') + '</td><td>' + chip(st[0], st[2] || st[1]) + '</td>' +
        (tr ? '<td class="num" data-testid="amount-cell">' + n(sumDr(r)) + '</td><td class="num" data-testid="amount-cell">' + n(sumCr(r)) + '</td><td class="num" data-testid="amount-cell"' + (diffOf(r) ? ' style="color:var(--chip-bad-fg)"' : '') + '>' + n(diffOf(r)) + '</td>'
          : '<td class="num" data-testid="amount-cell">' + (x.inAmt ? n(x.inAmt) : '') + '</td><td class="num" data-testid="amount-cell">' + (x.outAmt ? n(x.outAmt) : '') + '</td><td class="num" data-testid="amount-cell">' + n(x.bal) + '</td>') + '</tr>';
    }).join('');
    return '<div class="head-row"><h1>회계 장부</h1><div class="actions"><button type="button" class="btn btn-outline" data-act="ledger-dl">' + ic('download') + '엑셀로 내려받기</button><button type="button" class="btn btn-solid" data-act="add-voucher">전표 추가</button></div></div>' +
      (progFilter ? '<div class="notice">' + ic('folder') + '<div class="grow">' + esc(S.programs[progFilter].name) + ' 사업의 거래만 보고 있습니다.</div><a class="btn btn-plain" href="#/ledger">전체 보기</a></div>' : '') + tabs + sum +
      '<div class="tbl-wrap" style="margin-top:8px"><table class="tbl dense"><colgroup><col style="width:92px"><col><col style="width:124px"><col style="width:120px"><col style="width:64px"><col style="width:84px"><col style="width:84px"><col style="width:92px"></colgroup><thead><tr><th>일자</th><th>적요</th><th>계정</th><th>거래처</th><th>상태</th>' + (tr ? '<th class="num">차변</th><th class="num">대변</th><th class="num">차액</th>' : '<th class="num">입금</th><th class="num">출금</th><th class="num">잔액</th>') + '</tr></thead><tbody>' + (body || '<tr><td colspan="8" class="muted">' + (acc === 'KB' && !S.files.F2.importedAt ? '국민은행 후원금 12월 파일을 아직 가져오지 않았습니다. <a class="inline-link" href="#/import">가져오기로 이동</a>' : '이 계좌에 거래가 없습니다.') + '</td></tr>') + '</tbody></table></div>' + pager(pg, pages, 'ledger-page');
  };
  function addVoucher() {
    dialog({ title: '현금 전표 추가', text: '현금(시재)에서 나간 돈을 전표로 적습니다.', ok: '추가',
      body: '<div class="stack"><div><label class="label" for="nv-desc">적요</label><input class="input" id="nv-desc" value="사무실 커피·차"></div><div class="row2"><div><label class="label" for="nv-date">일자</label><input class="input" id="nv-date" type="date" value="2026-12-31" min="2026-12-01" max="2026-12-31"></div><div><label class="label" for="nv-amt">금액(원)</label><input class="input num" id="nv-amt" inputmode="numeric" value="18,600" style="text-align:right"></div></div><div class="row2"><div><label class="label" for="nv-acct">계정과목</label><select class="select" id="nv-acct">' + acctOptions('E2', true) + '</select></div><div><label class="label" for="nv-partner">거래처</label><select class="select" id="nv-partner">' + partnerOptions('bareun', true) + '</select></div></div><div class="err-msg" id="nv-err"></div></div>',
      onOk: function (ov) {
        var amt = numOf(ov.querySelector('#nv-amt').value), desc = ov.querySelector('#nv-desc').value.trim(), date = ov.querySelector('#nv-date').value;
        var cashNow = ledgerRows('CASH'); var bal = cashNow.length ? cashNow[cashNow.length - 1].bal : D.accounts.CASH.open;
        if (!desc || !amt || !/^2026-12-/.test(date)) { ov.querySelector('#nv-err').textContent = '적요·금액·12월 일자를 넣어 주세요.'; return false; }
        if (amt > bal) { ov.querySelector('#nv-err').textContent = '현재 시재 ' + won(bal) + '보다 큰 금액입니다.'; return false; }
        var nid = 'JV-2612-' + String(S.records.filter(function (x) { return /^JV-/.test(x.id); }).length + 1).padStart(3, '0');
        var acct = ov.querySelector('#nv-acct').value, partner = ov.querySelector('#nv-partner').value;
        S.records.push({ id: nid, file: 'F3', acc: 'CASH', kind: 'cash', row: 0, date: date, time: nowStamp().slice(11), desc: desc, partner: partner, acct: acct, prog: S.partners[partner].prog || 'P5', lines: [{ acct: acct, dr: amt, cr: 0 }, { acct: 'A1', dr: 0, cr: amt }], inAmt: 0, outAmt: 0 });
        log('회계 장부', nid + ' ' + desc, '전표 추가', '(없음)', won(amt), '전표');
        UI.ledger.acc = 'CASH'; UI.ledger.page = 1; save(); toast(nid + ' 전표를 추가했습니다. 전송 대기 ' + pendingRecs().length + '건'); render();
      } });
  }

  /* ── 목적사업 ───────────────────────────── */
  VIEWS.programs = function (rt) {
    if (rt.a) return programDetail(rt.a);
    UI.lastList = '#/programs';
    var q = UI.prog.q.trim();
    var keys = Object.keys(S.programs).filter(function (k) { return !q || S.programs[k].name.indexOf(q) >= 0; });
    keys.sort(function (a, b) { if (UI.prog.sort === 'spent') return progSpent(b) - progSpent(a); if (UI.prog.sort === 'left') return (S.programs[a].budget - progSpent(a)) - (S.programs[b].budget - progSpent(b)); return S.programs[a].name.localeCompare(S.programs[b].name, 'ko'); });
    var list = keys.map(function (k) {
      var p = S.programs[k], sp = progSpent(k), cnt = S.records.filter(function (r) { return r.prog === k; }).length;
      return '<li><div class="prow"><a class="prow-main" href="#/programs/' + k + '">' + (p.img ? '<img class="pthumb" data-testid="program-thumb" src="' + p.img + '" alt="">' : '<span class="pthumb ph" data-testid="program-thumb">' + esc(p.name.slice(0, 1)) + '</span>') + '<div style="min-width:0"><div class="pname">' + esc(p.name) + '</div><div class="pmeta">' + esc(p.period) + ' · ' + esc(p.fund) + '</div><div class="pnote">12월 집행 ' + won(sp) + ' / 예산 ' + won(p.budget) + ' · 거래 ' + cnt + '건</div></div></a>' +
        '<div class="prow-side">' + (p.status === '종료' ? chip('', '종료') : sp > p.budget ? chip('bad', '예산 초과') : chip('ok', '진행 중')) + '<button type="button" class="btn btn-plain btn-icon" data-act="menu" data-menu="p-' + k + '" aria-label="' + esc(p.name) + ' 더 보기" aria-haspopup="menu" aria-expanded="' + (UI.menu === 'p-' + k) + '">' + ic('dots') + '</button>' +
        (UI.menu === 'p-' + k ? '<div class="menu" role="menu" style="top:calc(100% + 4px);right:0"><a role="menuitem" href="#/programs/' + k + '">상세 보기</a><a role="menuitem" href="#/ledger/prog/' + k + '">장부에서 보기</a><button type="button" role="menuitem" data-act="prog-dl" data-k="' + k + '">거래 내려받기(.xlsx)</button></div>' : '') + '</div></div></li>';
    }).join('');
    return '<div class="head-row"><div style="flex:1"><h1>목적사업</h1><div style="display:flex;gap:16px;margin-top:16px;max-width:600px"><div class="search" style="flex:1"><label class="sr" for="psearch">사업 찾기</label>' + ic('search') + '<input class="input" id="psearch" data-testid="search" data-act="psearch" placeholder="사업 이름으로 찾기" value="' + esc(UI.prog.q) + '"></div><div style="width:160px"><label class="sr" for="psort">정렬</label><select class="select" id="psort" data-act="psort"><option value="name"' + (UI.prog.sort === 'name' ? ' selected' : '') + '>이름순</option><option value="spent"' + (UI.prog.sort === 'spent' ? ' selected' : '') + '>집행액 많은 순</option><option value="left"' + (UI.prog.sort === 'left' ? ' selected' : '') + '>잔액 적은 순</option></select></div></div></div>' +
      '<button type="button" class="btn btn-solid" data-act="add-prog" data-testid="primary-action">사업 추가</button></div>' +
      (list ? '<ul class="plist">' + list + '</ul>' : '<div class="empty"><div class="h2">\'' + esc(q) + '\'에 맞는 사업이 없습니다</div><button type="button" class="btn btn-outline" data-act="psearch-clear" style="margin-top:16px">검색어 지우기</button></div>');
  };
  function programDetail(k) {
    var p = S.programs[k];
    if (!p) return '<a class="back" href="#/programs">' + ic('left') + '목적사업</a><h1 style="margin-top:16px">사업을 찾을 수 없습니다</h1>';
    var sp = progSpent(k), rs = S.records.filter(function (r) { return r.prog === k; }).sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? 1 : -1; });
    var inSum = rs.filter(function (r) { return ioOf(r) === '수입'; }).reduce(function (a, r) { return a + amountOf(r); }, 0);
    UI.lastList = '#/programs/' + k;
    return '<a class="back" href="#/programs">' + ic('left') + '목적사업</a>' +
      '<div class="head-row" style="margin-top:16px"><div style="display:flex;gap:24px;align-items:center;flex-wrap:wrap">' + (p.img ? '<img class="pthumb" data-testid="program-thumb" src="' + p.img + '" alt="">' : '<span class="pthumb ph" data-testid="program-thumb">' + esc(p.name.slice(0, 1)) + '</span>') + '<div><div style="display:flex;align-items:center;gap:16px"><h1>' + esc(p.name) + '</h1>' + (p.status === '종료' ? chip('', '종료') : chip('ok', '진행 중')) + '</div><p class="text" style="margin-top:8px">' + esc(p.period) + ' · ' + esc(p.fund) + '</p></div></div>' +
      '<div class="actions"><button type="button" class="btn btn-outline" data-act="edit-budget" data-k="' + k + '">예산 수정</button><a class="btn btn-solid" href="#/ledger/prog/' + k + '" data-testid="primary-action">장부 보기</a></div></div>' +
      '<div class="stats three"><div class="stat"><hr class="hr"><div class="stat-label" data-testid="kpi-label">12월 예산</div><div class="stat-value num" style="text-align:left" data-testid="kpi-value">' + won(p.budget) + '</div><div class="stat-note">' + chip('', '배정') + '<span>' + esc(p.fund) + '</span></div></div>' +
      '<div class="stat"><hr class="hr"><div class="stat-label" data-testid="kpi-label">집행액</div><div class="stat-value num" style="text-align:left" data-testid="kpi-value">' + won(sp) + '</div><div class="stat-note">' + chip(sp > p.budget ? 'bad' : 'ok', Math.round(sp / p.budget * 100) + '%') + '<span>예산 대비</span></div></div>' +
      '<div class="stat"><hr class="hr"><div class="stat-label" data-testid="kpi-label">잔액</div><div class="stat-value num" style="text-align:left' + (p.budget - sp < 0 ? ';color:var(--chip-bad-fg)' : '') + '" data-testid="kpi-value">' + won(p.budget - sp) + '</div><div class="stat-note">' + chip('', '수입 ' + n(inSum)) + '<span>이 사업으로 들어온 돈</span></div></div></div>' +
      '<h2 class="h2" style="margin-top:48px">이 사업의 최근 거래</h2><div class="tbl-wrap"><table class="tbl"><colgroup><col style="width:16%"><col style="width:36%"><col style="width:16%"><col style="width:14%"><col style="width:18%"></colgroup><thead><tr><th>전표</th><th>적요</th><th>일자</th><th>상태</th><th class="num">금액</th></tr></thead><tbody>' +
      rs.slice(0, 12).map(function (r) { var st = recStatus(r); return '<tr class="link" data-href="#/voucher/' + r.id + '"><td><a class="rowlink" href="#/voucher/' + r.id + '">' + r.id + '</a></td><td>' + esc(r.desc) + '</td><td class="date">' + r.date + '</td><td>' + chip(st[0], st[1]) + '</td><td class="num">' + (ioOf(r) === '수입' ? '+' : '') + n(amountOf(r)) + '</td></tr>'; }).join('') +
      (rs.length ? '' : '<tr><td colspan="5" class="muted">아직 거래가 없습니다.</td></tr>') + '</tbody></table></div>' + (rs.length > 12 ? '<p class="small muted" style="margin-top:8px">최근 12건 · 전체 ' + rs.length + '건은 <a class="inline-link" href="#/ledger/prog/' + k + '">장부 보기</a></p>' : '');
  }

  /* ── 이력·백업 ───────────────────────────── */
  function snapshotOf() { var s = clone(S); delete s.backups; delete s.history; delete s.session; return s; }
  function backupData(b) { if (b.data) return b.data; var s = seed(b.asOf); delete s.backups; delete s.history; delete s.session; return s; }
  VIEWS.history = function () {
    var kinds = ['가져오기', '검증', '전표', '전송', '대조', '설정', '백업'];
    var per = UI.hist.period || '';
    var periods = [['', '모든 기간'], ['today', '오늘(' + D.TODAY + ')'], ['week', '최근 7일'], ['2026-12', '2026년 12월'], ['2026-11', '2026년 11월']];
    var hs = S.history.map(function (h, i) { return { h: h, i: i }; }).filter(function (x) { return (!UI.hist.kind || x.h.kind === UI.hist.kind) && histInPeriod(x.h.at, per); });
    var bks = S.backups.map(function (b) { var d = backupData(b); return { b: b, count: d.records.length, size: Math.round(JSON.stringify(d).length / 1024) }; });
    return '<div class="head-row"><h1>이력·백업</h1><div class="actions"><button type="button" class="btn btn-solid" data-act="backup-now">' + ic('cdown') + '지금 백업</button></div></div>' +
      '<div class="sub-row"><div><h2 class="h2">백업</h2><p class="text">자동 백업 ' + esc(S.settings.backup) + ' · 백업 ' + S.backups.length + '개 · 마지막 ' + esc(S.backups[0] ? S.backups[0].at : '없음') + '</p></div></div>' +
      '<div class="tbl-wrap"><table class="tbl"><colgroup><col style="width:22%"><col style="width:12%"><col style="width:14%"><col style="width:12%"><col style="width:40%"></colgroup><thead><tr><th>백업 일시</th><th>종류</th><th class="num">기록 수</th><th class="num">크기</th><th class="num">작업</th></tr></thead><tbody>' +
      bks.map(function (x) { return '<tr><td>' + esc(x.b.at) + '</td><td>' + chip(x.b.kind === '수동' ? 'ok' : '', x.b.kind) + '</td><td class="num">' + n(x.count) + '건</td><td class="num">' + n(x.size) + 'KB</td><td class="num tight"><button type="button" class="btn btn-plain" data-act="backup-dl" data-id="' + x.b.id + '">' + ic('download') + '내려받기</button> <button type="button" class="btn btn-outline" data-act="backup-restore" data-id="' + x.b.id + '">복원</button></td></tr>'; }).join('') +
      '</tbody></table></div>' +
      '<div class="sub-row" style="margin-top:56px"><div><h2 class="h2">수정 이력</h2><p class="text">고친 값은 모두 여기에 남습니다 · ' + hs.length + '건 · 행을 누르면 자세히 봅니다</p></div><div style="display:flex;gap:16px"><div style="width:180px"><label class="sr" for="hperiod">기간</label><select class="select" id="hperiod" data-act="hperiod" data-testid="history-period">' + periods.map(function (o) { return '<option value="' + o[0] + '"' + (per === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div><div style="width:160px"><label class="sr" for="hkind">종류</label><select class="select" id="hkind" data-act="hkind"><option value="">모든 종류</option>' + kinds.map(function (k) { return '<option' + (UI.hist.kind === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></div></div></div>' +
      '<div class="tbl-wrap"><table class="tbl dense" data-testid="history-table"><colgroup><col style="width:144px"><col style="width:96px"><col style="width:26%"><col style="width:13%"><col><col style="width:72px"></colgroup><thead><tr><th>일시</th><th>화면</th><th>대상</th><th>항목</th><th>이전 → 새 값</th><th>담당자</th></tr></thead><tbody>' +
      hs.slice(0, 40).map(function (x) { var h = x.h; return '<tr class="link" data-act="hist-open" data-i="' + x.i + '" tabindex="0" role="button" data-testid="history-row"><td class="date">' + esc(h.at) + '</td><td>' + esc(h.screen) + '</td><td>' + esc(h.target) + '</td><td>' + esc(h.field) + '</td><td><span class="muted">' + esc(h.before) + '</span> → ' + esc(h.after) + '</td><td>' + esc(D.user.name) + '</td></tr>'; }).join('') +
      (hs.length ? '' : '<tr><td colspan="6" class="muted">이 기간·종류의 이력이 없습니다.</td></tr>') + '</tbody></table></div>';
  };
  function histInPeriod(at, per) {
    if (!per) return true;
    var d = at.slice(0, 10);
    if (per === 'today') return d === D.TODAY;
    if (per === 'week') { var t = new Date(D.TODAY + 'T00:00:00'); t.setDate(t.getDate() - 6); return d >= t.toISOString().slice(0, 10) && d <= D.TODAY; }
    return d.slice(0, 7) === per;
  }
  function openHist(i) {
    var h = S.history[i]; if (!h) return;
    var rows = [['일시', h.at], ['사용자', D.user.name + ' · ' + D.user.role], ['화면', h.screen], ['대상', h.target], ['항목', h.field], ['이전 값', h.before], ['새 값', h.after]];
    dialog({ title: '수정 이력 자세히', body: '<dl class="dl" data-testid="history-detail">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>', ok: '닫기', noCancel: true });
  }
  function backupNow() {
    var at = nowStamp();
    S.backups.unshift({ id: 'BK-' + Date.now().toString(36), at: at, kind: '수동', data: snapshotOf() });
    log('이력·백업', '백업 ' + at, '지금 백업', '—', S.records.length + '건', '백업');
    save(); toast('지금 상태를 백업했습니다 — 기록 ' + S.records.length + '건'); render();
  }
  function restore(id) {
    var b = S.backups.filter(function (x) { return x.id === id; })[0]; if (!b) return;
    dialog({ title: b.at + ' 백업으로 복원할까요?', text: '그 시점 뒤의 가져오기·수정·전송 기록이 그 시점 상태로 돌아갑니다. 수정 이력과 백업 목록은 그대로 남고, 복원한 사실이 이력에 추가됩니다.', ok: '복원', onOk: function () {
      var d = clone(backupData(b)), keepH = S.history, keepB = S.backups;
      S = d; S.v = 1; S.session = { loggedIn: true }; S.history = keepH; S.backups = keepB;
      log('이력·백업', '백업 ' + b.at, '복원', '—', '기록 ' + S.records.length + '건', '백업');
      UI.imp = null; UI.vdraft = null; save(); toast(b.at + ' 백업으로 복원했습니다.'); render();
    } });
  }

  /* ── 설정 ───────────────────────────── */
  VIEWS.settings = function (rt) {
    var s = UI.settingsDraft || (UI.settingsDraft = clone(S.settings));
    var showMap = rt.a === 'format' || UI.showMap;
    var partnerKeys = Object.keys(S.partners).filter(function (k) { return !/개인 후원/.test(S.partners[k].type); });
    var shownP = UI.allPartners ? partnerKeys : partnerKeys.slice(0, 8);
    function sec(id, label, desc, right) { return '<section class="sec sec-gap" id="' + id + '"><div><h2 class="h2" data-testid="setting-label">' + label + '</h2><p class="text">' + desc + '</p></div><div>' + right + '</div></section>'; }
    function inp(k, label, extra) { return '<label class="sr" for="s-' + k + '">' + label + '</label><input class="input" type="text" id="s-' + k + '" data-act="sfield" data-k="' + k + '" value="' + esc(s[k]) + '"' + (extra || '') + '>'; }
    return '<h1>설정</h1><hr class="hr" style="margin-top:24px">' +
      sec('s-fac', '시설 정보', '희망이음과 백업 파일에 표시되는 시설 이름입니다.', inp('facility', '시설 이름')) + '<hr class="hr soft">' +
      sec('s-mail', '회계 담당 메일', '전송 실패·백업 알림을 받을 주소입니다.', inp('email', '회계 담당 메일')) + '<hr class="hr soft">' +
      sec('s-link', '희망이음 연계', '표준연계모듈로 보낼 때 쓰는 기관 정보입니다. 인증서가 만료되면 전송 전에 알려 줍니다.', '<div class="stack">' + inp('orgCode', '기관 코드') + inp('moduleUrl', '표준연계모듈 주소') + '<div class="actbar">' + chip('ok', '인증서 ' + esc(s.cert)) + '<button type="button" class="btn btn-plain" data-act="link-test">연결 확인</button></div></div>') + '<hr class="hr soft">' +
      sec('s-format', '희망이음 양식', '희망이음 업로드 양식이 바뀌면 열 대응표만 고쳐 반영합니다. 지난 양식으로 보낸 파일은 그대로 내려받을 수 있습니다.',
        '<div class="row2"><div><label class="label" for="s-w4cVersion">양식 버전</label><input class="input" type="text" id="s-w4cVersion" data-act="sfield" data-k="w4cVersion" value="' + esc(s.w4cVersion) + '"></div><div><label class="label" for="s-w4cApplied">적용일</label><input class="input" type="text" id="s-w4cApplied" data-act="sfield" data-k="w4cApplied" value="' + esc(s.w4cApplied) + '"></div></div><button type="button" class="btn btn-outline" data-act="toggle-map" style="margin-top:16px" aria-expanded="' + !!showMap + '">' + (showMap ? '열 대응표 접기' : '열 대응표 보기') + '</button>') +
      (showMap ? '<div class="tbl-wrap" style="margin-bottom:40px"><table class="tbl"><colgroup><col style="width:8%"><col style="width:24%"><col style="width:68%"></colgroup><thead><tr><th>열</th><th>희망이음 항목</th><th>모아장부에서 가져오는 값</th></tr></thead><tbody>' + D.w4cColumns.map(function (c, i) { return '<tr><td class="muted">' + String.fromCharCode(65 + i) + '</td><td>' + esc(c[0]) + '</td><td>' + esc(c[1]) + '</td></tr>'; }).join('') + '</tbody></table><p class="small muted" style="margin-top:8px">양식 변경 내역: 2026.07(2026-07-01) 사업명 열 추가 · 2025.12 증빙구분 값 정리</p></div>' : '') + '<hr class="hr soft">' +
      sec('s-acc', '계좌', '은행 파일을 올리면 계좌 번호로 이 목록에서 계좌를 찾습니다.', '<div class="stack" style="gap:0">' + ['NH', 'KB', 'CASH'].map(function (a) { return '<div style="display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid var(--c-line-soft)"><span>' + esc(D.accounts[a].name) + '</span><span class="muted num">' + esc(D.accounts[a].no) + '</span></div>'; }).join('') + '</div>') + '<hr class="hr soft">' +
      sec('s-partner', '거래처 기본 계정', '가져오기에서 거래처를 알아보면 이 계정과목·사업으로 채웁니다. 기본 계정이 없는 거래처는 검증에서 \'계정과목 없음\'으로 잡힙니다.',
        '<div class="stack" style="gap:8px">' + shownP.map(function (k) { var p = S.partners[k]; return '<div style="display:grid;grid-template-columns:minmax(0,1fr) 200px;gap:16px;align-items:center"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(p.name) + ' <span class="small muted">' + esc(p.type) + '</span></span><select class="select' + (p.acct ? '' : ' err') + '" data-act="partner-acct" data-k="' + k + '" aria-label="' + esc(p.name) + ' 기본 계정"><option value="">기본 계정 없음</option>' + acctOptions(p.acct, true) + '</select></div>'; }).join('') +
        '<button type="button" class="btn btn-plain" data-act="all-partners" style="justify-self:start">' + (UI.allPartners ? '접기' : '거래처 ' + partnerKeys.length + '곳 모두 보기') + '</button></div>') + '<hr class="hr soft">' +
      sec('s-backup', '자동 백업', '정한 시각에 이 기기 안에 상태를 저장합니다. 이력·백업 화면에서 복원합니다.', '<label class="sr" for="s-backup-sel">자동 백업 주기</label><select class="select" id="s-backup-sel" data-act="sfield" data-k="backup">' + ['매일 18:00', '매일 12:00·18:00', '매주 금요일 18:00', '끔'].map(function (o) { return '<option' + (s.backup === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>') +
      '<hr class="hr"><div class="actbar" style="justify-content:flex-end;gap:16px;margin-top:32px"><button type="button" class="btn btn-plain" data-act="settings-reset">되돌리기</button><button type="button" class="btn btn-solid" data-act="settings-save">변경 저장</button></div>';
  };
  VIEWS_AFTER.settings = function (rt) {
    var id = rt.a === 'format' ? 's-format' : rt.a === 'link' ? 's-link' : null;
    if (id && !UI.scrolledTo) { UI.scrolledTo = true; var el = document.getElementById(id); if (el) el.scrollIntoView({ block: 'start' }); }
  };
  var SETTING_NAMES = { facility: '시설 이름', email: '회계 담당 메일', orgCode: '기관 코드', moduleUrl: '표준연계모듈 주소', w4cVersion: '양식 버전', w4cApplied: '양식 적용일', backup: '자동 백업 주기' };

  /* ── 로그인 ───────────────────────────── */
  VIEWS.login = function () {
    return '<div class="auth-wrap"><form class="auth-form" data-act="login-form" novalidate><div class="logo"><span class="ws-mark">모</span>모아장부</div><h1>모아장부에 로그인</h1>' +
      '<div><label class="label" for="lg-id">아이디</label><input class="input" id="lg-id" autocomplete="username" value="' + esc(D.user.login) + '"><div class="err-msg" id="lg-id-err"></div></div>' +
      '<div><label class="label" for="lg-pw">비밀번호</label><input class="input" id="lg-pw" type="password" autocomplete="current-password" value="moa-sample-2026"><div class="err-msg" id="lg-pw-err"></div></div>' +
      '<div class="auth-row"><label class="check"><input type="checkbox" checked><span class="box"></span>자동 로그인</label><span class="small muted">계정은 시설 관리자가 발급합니다</span></div>' +
      '<button type="submit" class="btn btn-solid" data-testid="login-submit" style="width:100%">로그인</button><p class="text small" style="line-height:20px">샘플 계정 ' + esc(D.user.login) + ' (' + esc(D.user.name) + ', ' + esc(D.user.role) + ')</p></form></div>';
  };

  /* ── 이벤트 ───────────────────────────── */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    var inMenu = e.target.closest('.menu') || (el && el.dataset.act === 'menu');
    if (UI.menu && !inMenu) { UI.menu = null; render(); if (!el) return; }
    if (!el) {
      var tr = e.target.closest('tr[data-href]');
      if (tr && !e.target.closest('a,button,input,select')) location.hash = tr.dataset.href;
      return;
    }
    var a = el.dataset.act, r;
    switch (a) {
      case 'menu': UI.menu = UI.menu === el.dataset.menu ? null : el.dataset.menu; render(); break;
      case 'hist-open': openHist(+el.dataset.i); break;
      case 'help': dialog({ title: '도움말 — 한 달 마감 순서', body: '<ol style="margin:16px 0 0;padding-left:24px;color:var(--c-soft)"><li>가져오기: 은행·기존 회계 엑셀을 올리고 열을 맞춥니다.</li><li>검증: 계정과목·거래처가 빠진 행과 차변·대변이 다른 전표를 고칩니다.</li><li>희망이음 전송: 표준 엑셀을 만들어 내려받거나 바로 보냅니다.</li><li>대조·반영: 희망이음에서 내려받은 파일로 맞춰 보고 회계에 반영합니다.</li><li>이력·백업: 고친 기록을 확인하고 필요하면 복원합니다.</li></ol>', ok: '닫기', cancel: '가져오기로', onCancel: function () { location.hash = '#/import'; } }); break;
      case 'logout': UI.menu = null; dialog({ title: '로그아웃할까요?', text: '저장한 내용은 이 기기에 그대로 남습니다.', ok: '로그아웃', onOk: function () { S.session.loggedIn = false; save(); location.hash = '#/login'; render(); } }); break;
      case 'sample': if (!el.closest('[aria-disabled]')) { UI.fileErr = ''; pickSample(el.dataset.key); } break;
      case 'dup-ok': UI.imp.dupAsk = false; render(); break;
      case 'dup-cancel': case 'imp-reset': UI.imp = null; UI.fileErr = ''; render(); break;
      case 'apply-map': applyMapping(); break;
      case 'val-tab': UI.val.tab = el.dataset.tab; UI.val.sel = null; render(); break;
      case 'val-sel': if (e.target.closest('select,input')) break; UI.val.sel = UI.val.sel === el.dataset.id ? null : el.dataset.id; render(); break;
      case 'fix-save': saveFix(el.dataset.id, el.closest('.inline-form,section,.split') || document); break;
      case 'revalidate': toast('검증을 다시 했습니다 — 오류 ' + errorRecs().length + '건 (누락 ' + errorRecs().filter(function (x) { return errorsOf(x).indexOf('diff') < 0; }).length + ' · 차대 불일치 ' + errorRecs().filter(function (x) { return errorsOf(x).indexOf('diff') >= 0; }).length + ')'); break;
      case 'v-revert': UI.vdraft = null; render(); toast('저장하기 전 값으로 되돌렸습니다.'); break;
      case 'v-save': saveVoucher(); break;
      case 'make-std': makeStd(); break;
      case 'dl-std': if (S.draft) { stdFileFor(S.draft.ids, '희망이음_표준업로드_' + S.settings.w4cVersion + '_' + nextBatchId() + '.xlsx'); toast('표준 엑셀을 내려받았습니다 — ' + S.draft.ids.length + '행'); } break;
      case 'dl-batch': r = batch(el.dataset.id); if (r) { stdFileFor(r.ids, '희망이음_표준업로드_' + r.id + '.xlsx'); toast(r.id + ' 표준 엑셀을 내려받았습니다 — ' + r.ids.length + '행'); } break;
      case 'send-w4c': sendW4c(); break;
      case 'resend': resendFailed(el.dataset.id); break;
      case 'send-page': UI.sendPage = +el.dataset.p; render(); break;
      case 'w4c-sample': loadW4c(); break;
      case 'run-recon': runReconcile(); break;
      case 'rec-tab': UI.rec.tab = el.dataset.tab; UI.rec.sel = null; render(); break;
      case 'rec-sel': if (e.target.closest('button,a')) break; UI.rec.sel = UI.rec.sel === el.dataset.item ? null : el.dataset.item; render(); break;
      case 'resolve': resolveItem(el.dataset.item, el.dataset.how); break;
      case 'apply-ledger': applyLedger(); break;
      case 'ledger-acc': UI.ledger.acc = el.dataset.acc; UI.ledger.page = 1; render(); break;
      case 'ledger-page': UI.ledger.page = +el.dataset.p; render(); break;
      case 'ledger-dl': (function () { var rows = ledgerRows(UI.ledger.acc); download(X.write([['일자', '시각', '전표', '적요', '계정과목', '거래처', '사업', '입금', '출금', '잔액', '상태']].concat(rows.map(function (x) { var q = x.r; return [q.date, q.time, q.id, q.desc, acctPath(q.acct), partnerName(q.partner), prog(q.prog) ? prog(q.prog).name : '', x.inAmt, x.outAmt, x.bal == null ? '' : x.bal, recStatus(q)[1]]; })), '회계 장부'), '회계장부_' + D.accounts[UI.ledger.acc].short + '_2026-12.xlsx'); toast('장부를 엑셀로 내려받았습니다 — ' + rows.length + '행'); })(); break;
      case 'add-voucher': addVoucher(); break;
      case 'add-prog': dialog({ title: '사업 추가', body: '<div class="stack"><div><label class="label" for="np-name">사업 이름</label><input class="input" id="np-name" value="설맞이 어르신 나눔"></div><div><label class="label" for="np-budget">12월 예산(원)</label><input class="input num" id="np-budget" inputmode="numeric" value="1,500,000" style="text-align:right"></div><div class="err-msg" id="np-err"></div></div>', ok: '추가', onOk: function (ov) {
        var nm = ov.querySelector('#np-name').value.trim(), bg = numOf(ov.querySelector('#np-budget').value);
        if (!nm || !bg) { ov.querySelector('#np-err').textContent = '사업 이름과 예산을 넣어 주세요.'; return false; }
        var k = 'P' + (Object.keys(S.programs).length + 1);
        S.programs[k] = { name: nm, period: '2027-01-02 ~ 2027-02-10', fund: '비지정후원금', budget: bg, status: '진행 중', img: null };
        log('목적사업', nm, '사업 추가', '(없음)', '예산 ' + won(bg), '설정'); save(); toast(nm + ' 사업을 추가했습니다.'); render(); } }); break;
      case 'edit-budget': (function (k) { var p = S.programs[k]; dialog({ title: p.name + ' 예산 수정', body: '<div class="stack"><div><label class="label" for="eb">12월 예산(원)</label><input class="input num" id="eb" inputmode="numeric" value="' + n(p.budget) + '" style="text-align:right"></div><div class="err-msg" id="eb-err"></div></div>', ok: '저장', onOk: function (ov) { var v = numOf(ov.querySelector('#eb').value); if (!v) { ov.querySelector('#eb-err').textContent = '예산을 숫자로 넣어 주세요.'; return false; } log('목적사업', p.name, '12월 예산', won(p.budget), won(v), '설정'); p.budget = v; save(); toast('예산을 ' + won(v) + '으로 고쳤습니다.'); render(); } }); })(el.dataset.k); break;
      case 'prog-dl': (function (k) { var rs = S.records.filter(function (q) { return q.prog === k; }); download(X.write([STD_HEAD].concat(rs.map(stdRow)), '사업 거래'), '목적사업_' + S.programs[k].name + '_2026-12.xlsx'); UI.menu = null; toast(rs.length + '건을 내려받았습니다.'); render(); })(el.dataset.k); break;
      case 'psearch-clear': UI.prog.q = ''; render(); break;
      case 'backup-now': backupNow(); break;
      case 'backup-dl': r = S.backups.filter(function (x) { return x.id === el.dataset.id; })[0]; if (r) { download(new Blob([JSON.stringify({ app: '모아장부', facility: S.settings.facility, backupAt: r.at, kind: r.kind, data: backupData(r) }, null, 1)], { type: 'application/json' }), '모아장부_백업_' + r.at.replace(/[: ]/g, '-') + '.json'); toast(r.at + ' 백업 파일을 내려받았습니다.'); } break;
      case 'backup-restore': restore(el.dataset.id); break;
      case 'toggle-map': UI.showMap = !(UI.showMap || route().a === 'format'); if (route().a === 'format') { history.replaceState(null, '', '#/settings'); lastHash = '#/settings'; } render(); break;
      case 'all-partners': UI.allPartners = !UI.allPartners; render(); break;
      case 'link-test': toast('표준연계모듈 응답 확인 — 기관 코드 ' + UI.settingsDraft.orgCode + ' 인증 정상(샘플 응답)'); break;
      case 'settings-reset': UI.settingsDraft = null; render(); toast('저장한 값으로 되돌렸습니다.'); break;
      case 'settings-save': (function () { var d = UI.settingsDraft, c = 0; Object.keys(SETTING_NAMES).forEach(function (k) { if (d[k] !== S.settings[k]) { log('설정', SETTING_NAMES[k], SETTING_NAMES[k], S.settings[k], d[k], '설정'); c++; } }); S.settings = clone(d); save(); toast(c ? '설정 ' + c + '개를 저장했습니다.' : '바뀐 설정이 없습니다.'); render(); })(); break;
    }
  });
  document.addEventListener('change', function (e) {
    var el = e.target.closest('[data-act]'); if (!el) {
      var fx = e.target.closest('[data-fix]'); if (fx) { fx.classList.toggle('err', !fx.value); var m = fx.parentNode.querySelector('.err-msg'); if (m) m.textContent = fx.value ? '' : (fx.dataset.fix === 'acct' ? '계정과목을 골라 주세요' : '거래처를 골라 주세요'); }
      return;
    }
    var a = el.dataset.act;
    if (a === 'period') { UI.period = el.value; render(); }
    else if (a === 'map') { UI.imp.parsed.cols[+el.dataset.i].map = el.value; if (UI.imp.parsed.user) recalcUser(); render(); }
    else if (a === 'remember') { UI.imp.remember = el.checked; }
    else if (a === 'file') { if (el.files[0]) readUserFile(el.files[0]); }
    else if (a === 'user-acc') { UI.imp.parsed.acc = el.value; }
    else if (a === 'v-field') { UI.vdraft[el.dataset.f] = el.value; el.classList.toggle('err', !el.value && el.tagName === 'SELECT' && el.dataset.f !== 'prog'); }
    else if (a === 'psort') { UI.prog.sort = el.value; render(); }
    else if (a === 'hkind') { UI.hist.kind = el.value; render(); }
    else if (a === 'hperiod') { UI.hist.period = el.value; render(); }
    else if (a === 'sfield') { UI.settingsDraft[el.dataset.k] = el.value; }
    else if (a === 'partner-acct') { var p = S.partners[el.dataset.k], before = acctPath(p.acct); p.acct = el.value || null; log('설정', '거래처 ' + p.name, '기본 계정', before, acctPath(p.acct), '설정'); save(); toast(p.name + ' 기본 계정을 저장했습니다. 다음 가져오기부터 자동으로 채웁니다.'); render(); }
  });
  document.addEventListener('input', function (e) {
    var el = e.target.closest('[data-act]'); if (!el) return;
    if (el.dataset.act === 'line-amt') { var v = numOf(el.value); UI.vdraft.lines[+el.dataset.i][el.dataset.side] = v; voucherLive(); }
    else if (el.dataset.act === 'v-field' && el.tagName === 'INPUT') { UI.vdraft[el.dataset.f] = el.value; }
    else if (el.dataset.act === 'sfield' && el.tagName === 'INPUT') { UI.settingsDraft[el.dataset.k] = el.value; }
    else if (el.dataset.act === 'psearch') { UI.prog.q = el.value; clearTimeout(UI.psT); UI.psT = setTimeout(function () { var pos = el.selectionStart; render(); var ni = document.getElementById('psearch'); if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); } }, 200); }
  });
  document.addEventListener('blur', function (e) { if (e.target.dataset && e.target.dataset.act === 'line-amt') e.target.value = n(numOf(e.target.value)); }, true);
  document.addEventListener('submit', function (e) {
    if (!e.target.matches('[data-act=login-form]')) return;
    e.preventDefault();
    var id = document.getElementById('lg-id'), pw = document.getElementById('lg-pw'), ok = true;
    document.getElementById('lg-id-err').textContent = id.value.trim() ? '' : '아이디를 넣어 주세요'; id.classList.toggle('err', !id.value.trim());
    document.getElementById('lg-pw-err').textContent = pw.value ? '' : '비밀번호를 넣어 주세요'; pw.classList.toggle('err', !pw.value);
    if (!id.value.trim() || !pw.value) ok = false;
    if (!ok) return;
    S.session.loggedIn = true; save(); location.hash = '#/home';
  });
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-act],li[data-act]')) { e.preventDefault(); e.target.click(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-file-btn]')) { e.preventDefault(); document.getElementById('file-in').click(); }
    if (e.key === 'Escape' && UI.menu) { UI.menu = null; render(); }
  });

  /* ── 기기 틀 크기 맞추기 ───────────────────────────── */
  function fit() {
    var dev = document.getElementById('device'); if (!dev) return;
    if (window.innerWidth < 1300) { dev.style.transform = ''; return; }
    var s = Math.min(1, (window.innerHeight - 24) / 866, (window.innerWidth - 24) / 1226);
    dev.style.transform = s < 1 ? 'scale(' + s + ')' : '';
  }
  window.addEventListener('resize', fit);
  function clock() { var c = document.getElementById('sb-time'); if (c) c.textContent = '9:41'; }

  /* ── 시작 ───────────────────────────── */
  load();
  if (!location.hash) history.replaceState(null, '', '#/home');
  lastHash = location.hash;
  fit(); clock(); render(true);
  if (window.DemoKit && DemoKit.reset) init();
  else window.addEventListener('DOMContentLoaded', init);
  function init() {
    if (init.done || !window.DemoKit) return; init.done = true;
    DemoKit.reset({ onReset: function () { localStorage.removeItem(KEY); location.hash = '#/home'; location.reload(); } });
  }
  window.addEventListener('load', init);
  // 검수·점검용: 화면 숫자 계산 함수(화면에는 보이지 않음)
  window.__moa = { state: function () { return S; }, errorRecs: errorRecs, pendingRecs: pendingRecs, sentRecs: sentRecs, openItems: openItems, ledgerRows: ledgerRows, progSpent: progSpent, diffOf: diffOf, amountOf: amountOf, isValid: isValid };
})();
