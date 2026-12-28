/* 시스템 관리(관리자) 화면 — admin.html */
(function (root) {
  'use strict';
  var MOA = root.MOA, UI = root.UI, esc = UI.esc;
  var R = UI.route;
  var V = function (key) { return UI.view[key] = UI.view[key] || {}; };
  var TYPES = [['db', '읽기 전용 DB 뷰', 'DB 계정으로 제공 뷰·테이블을 읽기만 합니다(PostgreSQL·MySQL·MSSQL·Oracle·SQLite)'], ['http', 'HTTP JSON API', '주기적으로 GET 요청을 보내 JSON 응답을 읽습니다'], ['csv', 'CSV 파일', 'SFTP·공유 폴더에 올라오는 CSV 파일을 읽습니다'], ['modbus', 'Modbus TCP', '게이트웨이의 레지스터를 읽기 전용으로 폴링합니다']];
  var TYPE_NAME = {}; TYPES.forEach(function (t) { TYPE_NAME[t[0]] = t[1]; });
  var DRIVER = { db: 'JDBC 호환 드라이버(읽기 전용)', http: '내장 HTTP 수집기 + JSON 경로 매핑', csv: '내장 CSV 수집기', modbus: '내장 Modbus 수집기' };
  var periodText = function (s) { return s >= 60 ? s / 60 + '분' : s + '초'; };

  function srcPoints(s) { return MOA.state.points.filter(function (p) { return p.source === s.id; }); }
  function srcItems(s) { return MOA.state.items.filter(function (i) { return i.source === s.id; }); }
  function recvLastHour(s, t) {
    var from = t - MOA.H, items = srcItems(s).filter(function (i) { return i.status === 'mapped'; }).length || 0, per = s.period * 1000;
    var gaps = (s.gaps || []).slice(); if (s.status === 'down') gaps.push({ from: s.downAt, to: t }); if (s.pausedAt) gaps.push({ from: s.pausedAt, to: t });
    if (s.lastFile) gaps.push({ from: s.lastFile, to: t });
    var covered = 0; gaps.forEach(function (g) { covered += Math.max(0, Math.min(t, g.to) - Math.max(from, g.from)); });
    var live = Math.max(0, MOA.H - covered); if (s.created) live = Math.max(0, Math.min(live, t - s.created - 5000));
    return Math.floor(live / per) * items;
  }
  UI.liveFns.srcRecv = function (id) { return MOA.fmtNum(recvLastHour(MOA.idx.sources[id], MOA.now()), 0) + '<small>건</small>'; };
  UI.liveFns.srcRecvTd = function (id) { return MOA.fmtNum(recvLastHour(MOA.idx.sources[id], MOA.now()), 0); };
  UI.liveFns.srcStatusM = function (id) { return UI.srcBadge(MOA.sourceState(MOA.idx.sources[id])); };
  UI.liveFns.srcLastLine = function (id) { var ss = MOA.sourceState(MOA.idx.sources[id]); return '마지막 수신 ' + MOA.fmtTS(ss.last); };
  function addChange(text, ref) { MOA.state.changes.push({ at: MOA.now(), by: UI.user().id, type: 'config', text: text, ref: ref }); }

  // ---------- 데이터 원본 목록 ----------
  R('/sources', function () {
    var v = V('src'), kw = (v.q || '').trim().toLowerCase(), type = v.type || 'all', t = MOA.now();
    var list = MOA.state.sources.filter(function (s) { return (type === 'all' || s.type === type) && (!kw || (s.id + s.name + s.typeName + s.conn.address).toLowerCase().indexOf(kw) >= 0); });
    var items = list.map(function (s) {
      var ss = MOA.sourceState(s, t), np = srcPoints(s).length;
      return '<li><div class="thumb-row"><div class="l"><div class="thumb"><a class="thumb-a" href="#/sources/' + s.id + '" tabindex="-1" aria-hidden="true"><span class="ph" data-m="thumb">' + UI.icon(UI.srcIcon(s)) + '</span></a></div>' +
        '<div class="info"><div class="t"><a href="#/sources/' + s.id + '">' + esc(s.id + ' ' + s.name) + '</a></div>' +
        '<div class="s1">' + esc(s.typeName) + ' <span aria-hidden="true">·</span> ' + esc(s.conn.driver) + ' <span aria-hidden="true">·</span> 주기 ' + periodText(s.period) + '</div>' +
        '<div class="s2">포인트 ' + np + ' <span aria-hidden="true">·</span> <span data-live="srcLastLine:' + s.id + '">마지막 수신 ' + MOA.fmtTS(ss.last) + '</span>' + (s.verify ? ' <span aria-hidden="true">·</span> 1차 통합 검증 대상' : '') + '</div></div></div>' +
        '<div class="r"><span data-live="srcStatusM:' + s.id + '">' + UI.srcBadge(ss) + '</span><button type="button" class="icon-btn" data-more="' + s.id + '" aria-label="' + esc(s.name) + ' 더 보기" aria-haspopup="menu" aria-expanded="false">' + UI.icon('ell') + '</button></div></div></li>';
    }).join('');
    var html = '<div class="head-row"><div style="flex:1;min-width:0"><h1>데이터 원본</h1><div class="toolbar"><div class="grow"><span class="field has-icon">' + UI.i16('search') + '<input name="q" type="search" placeholder="원본 이름·주소 검색…" value="' + esc(v.q || '') + '" aria-label="원본 검색"></span></div><div>' + UI.select('type', [['all', '모든 유형']].concat(TYPES.map(function (x) { return [x[0], x[1]]; })), type, 'aria-label="유형" data-focus="type"') + '</div></div></div>' +
      '<a class="btn primary" href="#/sources/new">' + UI.icon('plus') + '원본 추가</a></div>' +
      (list.length ? '<ul class="thumb-list">' + items + '</ul>' : '<div class="note-box" style="margin-top:40px">조건에 맞는 원본이 없습니다. <button type="button" class="text-link" data-act="clear">검색 지우기</button></div>') +
      '<p class="meta" style="margin-top:16px">원본 ' + MOA.state.sources.length + '개 · 포인트 ' + MOA.state.points.length + '개 · 원본 항목 ' + MOA.state.items.length + '개</p>';
    return { title: '데이터 원본', nav: 'sources', html: html, after: function (el) {
      var inp = el.querySelector('input[name=q]'), tm; inp.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { V('src').q = inp.value; UI.rerender(); }, 250); });
      el.querySelector('select[name=type]').addEventListener('change', function (e) { V('src').type = e.target.value; UI.rerender(); });
      var c = el.querySelector('[data-act=clear]'); if (c) c.addEventListener('click', function () { V('src').q = ''; V('src').type = 'all'; UI.rerender(); });
      UI.$$('[data-more]', el).forEach(function (b) { b.addEventListener('click', function () { var id = b.getAttribute('data-more'); UI.openMenu(b, [{ label: '상세 보기', href: '#/sources/' + id }, { label: '편집', href: '#/sources/' + id + '/edit' }, { label: '항목 매핑', href: '#/mapping?src=' + id }, { label: '수집 상태', href: '#/collection' }], 'end'); }); });
    } };
  });

  // 연결 시험(샘플 결과): 주소 형식 오류·'timeout' 포함·S4 게이트웨이는 실패
  function testConn(type, addr, s) {
    addr = (addr || '').trim();
    var bad = !addr || (type === 'http' && !/^https?:\/\/[^\s]+$/.test(addr)) || (type === 'modbus' && !/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(addr)) || (type === 'db' && !/^[\w.-]+:\d+(\/\w+)?/.test(addr)) || (type === 'csv' && !/^(sftp|smb|file):\/\//.test(addr));
    if (bad) return { ok: false, msg: '연결할 수 없습니다 — 주소 형식이 맞지 않습니다(' + { db: '호스트:포트/DB', http: 'https://…', csv: 'sftp://…', modbus: 'IP:포트' }[type] + ')' };
    if (/timeout/i.test(addr) || (s && s.status === 'down') || addr === '10.20.4.11:502') return { ok: false, msg: '연결할 수 없습니다 — ' + addr.replace(/^\w+:\/\//, '') + ' 응답 없음(5초)' };
    var n = s ? srcItems(s).length : { db: 24, http: 12, csv: 5, modbus: 4 }[type];
    var ms = 40 + (MOA.hash(addr) % 160);
    return { ok: true, msg: '연결 성공 — 응답 ' + ms + ' ms, 항목 ' + n + '개 읽음(읽기 전용 확인)' };
  }

  // ---------- 원본 상세 ----------
  R('/sources/:id', function (params) {
    if (params.id === 'new') return sourceForm(null);
    var s = MOA.idx.sources[params.id]; if (!s) return UI.notFound();
    var t = MOA.now(), ss = MOA.sourceState(s, t), v = V('srcd:' + s.id), its = srcItems(s);
    var mc = { mapped: 0, unmapped: 0, conflict: 0 }; its.forEach(function (i) { mc[i.status]++; });
    var res = v.test ? '<div class="note-box ' + (v.test.ok ? 'ok' : 'bad') + '" role="status">' + esc(v.test.msg) + (v.test.ok ? '' : ' <button type="button" class="text-link" data-act="test" style="color:inherit">다시 시험</button>') + '</div>' : '';
    var html = '<a class="back" href="#/sources">' + UI.i16('left') + '데이터 원본</a>' +
      '<div class="detail-head"><div class="title-line"><h1>' + esc(s.id + ' ' + s.name) + '</h1><span data-live="srcStatusM:' + s.id + '">' + UI.srcBadge(ss) + '</span></div>' +
      '<div class="meta-row"><div class="metas"><span class="m">' + UI.icon(UI.srcIcon(s)) + esc(s.typeName) + '</span><span class="m">' + UI.icon('clock') + '주기 ' + periodText(s.period) + '</span><span class="m num">' + UI.icon('signal') + '<span data-live="srcLastLine:' + s.id + '">마지막 수신 ' + MOA.fmtTS(ss.last) + '</span></span></div>' +
      '<div class="btn-row" data-m="detail-actions"><button type="button" class="btn" data-act="test">연결 시험</button><button type="button" class="btn primary" data-go="#/sources/' + s.id + '/edit">편집</button></div></div></div>' +
      '<div class="result-line" style="margin-top:16px" aria-live="polite">' + res + '</div>' +
      '<div class="dl-sec" style="margin-top:24px"><h2>연결</h2><hr class="hr"><dl class="dl"><dt>접속 방식</dt><dd>' + esc(s.conn.method) + '</dd><dt>드라이버</dt><dd>' + esc(s.conn.driver) + '</dd><dt>버전 · 형식</dt><dd>' + esc(s.conn.version) + '</dd><dt>주소</dt><dd class="num">' + esc(s.conn.address) + '</dd><dt>계정</dt><dd>' + esc(s.conn.account) + '</dd><dt>읽는 대상</dt><dd>' + esc(s.conn.target) + '</dd></dl></div>' +
      '<div class="dl-sec"><h2>저장</h2><hr class="hr"><dl class="dl"><dt>출력 경로</dt><dd>' + esc(s.store.out) + '</dd><dt>시간대</dt><dd>' + esc(s.store.tz) + '</dd><dt>중복 처리</dt><dd>' + esc(s.store.dup) + '</dd></dl></div>' +
      '<div class="dl-sec"><h2>수집</h2><hr class="hr"><dl class="dl"><dt>상태</dt><dd><span data-live="srcStatusM:' + s.id + '">' + UI.srcBadge(ss) + '</span> <span class="muted">' + esc(ss.note || '') + '</span></dd><dt>담당 포인트</dt><dd>' + srcPoints(s).length + '개 <a class="text-link" href="index.html#/points?src=' + s.id + '">관제 화면에서 보기</a></dd><dt>원본 항목</dt><dd>' + its.length + '개 — 매핑됨 ' + mc.mapped + ' · 미매핑 ' + mc.unmapped + ' · 충돌 ' + mc.conflict + ' <a class="text-link" href="#/mapping?src=' + s.id + '">항목 매핑</a></dd><dt>누락 구간</dt><dd>' + ((s.gaps || []).length ? s.gaps.map(function (g) { return MOA.fmtDT(g.from) + '–' + MOA.fmtT(g.to) + '(' + MOA.fmtDur(g.to - g.from) + ')'; }).join(', ') : '없음') + (s.status === 'down' ? ' · 진행 중 ' + MOA.fmtT(s.downAt) + '부터' : s.pausedAt ? ' · 진행 중 ' + MOA.fmtT(s.pausedAt) + '부터' : '') + '</dd><dt>1차 통합 검증</dt><dd>' + (s.verify ? '대상(' + esc(s.typeName) + ')' : '대상 아님') + '</dd><dt>등록</dt><dd class="num">' + MOA.fmtDT(s.since) + '</dd></dl></div>';
    return { title: s.name, nav: 'src:' + s.id, html: html, after: function (el) {
      UI.$$('[data-go]', el).forEach(function (b) { b.addEventListener('click', function () { location.hash = b.getAttribute('data-go'); }); });
      UI.$$('[data-act=test]', el).forEach(function (b) { b.addEventListener('click', function () { V('srcd:' + s.id).test = testConn(s.type, s.conn.address, s); UI.rerender(); UI.toast(V('srcd:' + s.id).test.ok ? '연결 시험 성공' : '연결 시험 실패'); }); });
    } };
  });

  // ---------- 원본 추가·편집(Settings 2열) ----------
  function sourceForm(s) {
    var v = V('sf:' + (s ? s.id : 'new'));
    if (!v.init) { v.init = true; v.d = s ? { name: s.name, type: s.type, address: s.conn.address, account: s.conn.account, target: s.conn.target, period: String(s.period), tz: /UTC/.test(s.store.tz.split('→')[0]) ? 'UTC' : 'KST', out: s.store.out.split(' ')[0] } : { name: '', type: 'http', address: '', account: '', target: '', period: '60', tz: 'KST', out: 'ts_point_value' }; v.orig = JSON.stringify(v.d); }
    var d = v.d, er = v.err || {};
    var addrPh = { db: 'bms-db.hanbit.local:5432/bms', http: 'https://meter-api.hanbit.local/api/v1/…', csv: 'sftp://env-gw.hanbit.local/inbox/*.csv', modbus: '10.20.4.11:502' }[d.type];
    var acctLab = { db: '읽기 전용 계정', http: '인증 토큰 헤더', csv: '폴더 계정', modbus: '허용 IP·유닛' }[d.type];
    var tgtLab = { db: '읽는 뷰·테이블', http: 'JSON 경로', csv: '열 이름', modbus: '레지스터 범위' }[d.type];
    var sec = function (title, desc, body) { return '<section class="form-sec"><div class="desc"><h2>' + title + '</h2><p class="text">' + desc + '</p></div><div>' + body + '</div></section><hr class="hr soft form-div">'; };
    var res = v.test ? '<div class="note-box ' + (v.test.ok ? 'ok' : 'bad') + '" role="status">' + esc(v.test.msg) + (v.test.ok ? '' : ' <button type="button" class="text-link" data-act="test" style="color:inherit">다시 시험</button>') + '</div>' : '';
    var html = '<form data-m="form" id="src-form" novalidate>' + (s ? '<a class="back" href="#/sources/' + s.id + '">' + UI.i16('left') + esc(s.name) + '</a>' : '<a class="back" href="#/sources">' + UI.i16('left') + '데이터 원본</a>') +
      '<h1 style="margin-top:16px">' + (s ? '원본 편집 — ' + esc(s.id) : '원본 추가') + '</h1><hr class="hr form-head-div">' +
      sec('원본 이름', '목록과 경보에 표시되는 이름입니다.', '<span class="field' + (er.name ? ' invalid' : '') + '"><input name="name" value="' + esc(d.name) + '" aria-label="원본 이름" placeholder="예: 급수 펌프 BMS" aria-describedby="e-name"></span><p class="err" id="e-name">' + (er.name || '') + '</p>') +
      sec('유형', '원본 시스템에 쓰기 요청을 보내지 않는 읽기 전용 방식만 지원합니다.', '<div class="opt-list" role="radiogroup" aria-label="유형">' + TYPES.map(function (x) { return UI.check('type', d.type === x[0], '<span>' + x[1] + '</span><small>' + x[2] + '</small>', 'value="' + x[0] + '"', true); }).join('') + '</div>') +
      sec('연결 정보', '드라이버: ' + esc(DRIVER[d.type]) + '. 저장 전에 [연결 시험]으로 읽기를 확인하세요.', '<div class="stack"><div><label class="label" for="f-addr">주소</label><span class="field' + (er.address ? ' invalid' : '') + '"><input id="f-addr" name="address" value="' + esc(d.address) + '" placeholder="' + esc(addrPh) + '" aria-describedby="e-addr"></span><p class="err" id="e-addr">' + (er.address || '') + '</p></div><div><label class="label" for="f-acct">' + acctLab + '</label>' + UI.input('account', d.account, 'id="f-acct"') + '</div><div><label class="label" for="f-tgt">' + tgtLab + '</label>' + UI.input('target', d.target, 'id="f-tgt"') + '</div></div>') +
      sec('수집 주기 · 시간대', '원본 시각을 어느 시간대로 읽을지 정합니다. 화면은 모두 KST로 표시합니다.', '<div class="grid2"><div><label class="label" for="f-per">수집 주기</label>' + UI.select('period', [['30', '30초'], ['60', '1분'], ['300', '5분'], ['900', '15분']], d.period, 'id="f-per"') + '</div><div><label class="label" for="f-tz">원본 시간대</label>' + UI.select('tz', [['KST', 'KST(+09:00)'], ['UTC', 'UTC']], d.tz, 'id="f-tz"') + '</div></div>') +
      sec('출력 경로', '수집한 값을 저장할 시계열 테이블입니다.', UI.input('out', d.out, 'aria-label="출력 경로"')) +
      '<div class="result-line" aria-live="polite">' + res + '</div>' +
      '<div class="btn-row end" style="margin-top:16px"><button type="button" class="btn plain" data-act="cancel">취소</button><button type="button" class="btn" data-act="test">연결 시험</button><button type="submit" class="btn primary">저장</button></div></form>';
    return { title: s ? '원본 편집' : '원본 추가', nav: s ? 'src:' + s.id : 'sources', narrow: true, html: html, after: function (el) {
      var f = el.querySelector('#src-form');
      var read = function () { d.name = f.name.value; d.address = f.address.value; d.account = f.account.value; d.target = f.target.value; d.period = f.period.value; d.tz = f.tz.value; d.out = f.out.value; var r = f.querySelector('input[name=type]:checked'); if (r) d.type = r.value; };
      f.addEventListener('input', function (e) { read(); var n = e.target.name; if (v.err && v.err[n === 'address' ? 'address' : n]) { delete v.err[n]; var fe = e.target.closest('.field'); if (fe) fe.classList.remove('invalid'); var p = el.querySelector(n === 'name' ? '#e-name' : '#e-addr'); if (p) p.textContent = ''; } });
      UI.$$('input[name=type]', f).forEach(function (r) { r.addEventListener('change', function () { read(); v.test = null; UI.rerender(); }); });
      UI.$$('[data-act=test]', el).forEach(function (b) { b.addEventListener('click', function () { read(); v.test = testConn(d.type, d.address, s && d.address === s.conn.address ? s : null); UI.rerender(); }); });
      el.querySelector('[data-act=cancel]').addEventListener('click', function () {
        read(); var back = s ? '#/sources/' + s.id : '#/sources';
        if (JSON.stringify(d) === v.orig) { delete UI.view['sf:' + (s ? s.id : 'new')]; location.hash = back; return; }
        UI.confirm({ title: '변경 내용을 버릴까요?', text: '저장하지 않은 입력은 사라집니다.', ok: '버리기', danger: true, onOk: function () { delete UI.view['sf:' + (s ? s.id : 'new')]; location.hash = back; } });
      });
      f.addEventListener('submit', function (e) {
        e.preventDefault(); read(); v.err = {};
        if (!d.name.trim()) v.err.name = '원본 이름을 입력하세요';
        if (!d.address.trim()) v.err.address = '주소를 입력하세요';
        if (v.err.name || v.err.address) { UI.rerender(); var x = el.ownerDocument.querySelector('.field.invalid input'); if (x) x.focus(); return; }
        var now = MOA.now(), tn = TYPE_NAME[d.type];
        if (s) {
          s.name = d.name.trim(); s.type = d.type; s.typeName = tn; s.period = +d.period; s.conn.address = d.address.trim(); s.conn.account = d.account; s.conn.target = d.target; s.conn.driver = s.conn.driver || DRIVER[d.type]; s.store.out = d.out;
          addChange('원본 편집 — ' + s.name + '(' + s.id + ')', { source: s.id });
        } else {
          var n = 5; while (MOA.idx.sources['S' + n]) n++;
          s = { id: 'S' + n, name: d.name.trim(), type: d.type, typeName: tn, period: +d.period, verify: false, created: now,
            conn: { method: { db: '읽기 전용 계정 + 제공 뷰 조회', http: 'HTTPS GET 폴링', csv: '폴더 정기 수신', modbus: 'Modbus TCP 폴링(읽기 전용)' }[d.type], driver: DRIVER[d.type], version: '—', address: d.address.trim(), account: d.account || '—', target: d.target || '—' },
            store: { out: d.out || 'ts_point_value', tz: '원본 ' + d.tz + ' → 저장 UTC, 표시 KST', dup: '같은 포인트·같은 측정 시각은 첫 값만 저장' }, status: 'run', since: now, pausedAt: null, gaps: [], lastFile: null };
          MOA.state.sources.push(s); MOA.reindex();
          addChange('원본 추가 — ' + s.name + '(' + s.id + ')', { source: s.id });
        }
        MOA.save(); delete UI.view['sf:' + (s.created === now ? 'new' : s.id)]; delete UI.view['sf:new'];
        UI.toast('원본을 저장했습니다'); location.hash = '#/sources';
      });
    } };
  }
  R('/sources/:id/edit', function (params) { var s = MOA.idx.sources[params.id]; return s ? sourceForm(s) : UI.notFound(); });

  // ---------- 항목 매핑 ----------
  var UNITS = { energy: ['Wh', 'kWh', 'MWh'], power: ['W', 'kW'], temp: ['℃'], ratio: ['%'], press: ['Pa', 'kPa'], pf: ['PF'], gas: ['ppm'], dust: ['µg/m³'], state: [''] };
  var RAW_GROUP = { 'Wh': 'energy', 'kWh': 'energy', 'kW': 'power', '℃×10': 'temp', '%': 'ratio', 'Pa': 'press', 'Pa×10': 'press', 'kPa': 'press', 'PF': 'pf', 'PF×100': 'pf', 'ppm': 'gas', 'µg/m³': 'dust', '0/1': 'state' };
  function suggest(it) {
    if (it.id === 'EM_B1_TOTAL_WH') return { eq: 'EQ-UG-DB1', point: 'P-UG-DB1-KWH', unit: 'kWh', scale: '0.001' };
    if (it.id === 'EM_B1_PF_X100') return { eq: 'EQ-UG-DB1', point: '', unit: 'PF', scale: '0.01' };
    if (it.status === 'conflict') { var p = MOA.idx.points[it.target]; return { eq: p.eq, point: p.id, unit: it.unit, scale: String(it.scale) }; }
    if (it.point) { var q = MOA.idx.points[it.point]; return { eq: q.eq, point: q.id, unit: it.unit, scale: String(it.scale) }; }
    return { eq: 'EQ-UG-ENV3', point: '', unit: 'µg/m³', scale: '1' };
  }
  function rawText(it) {
    if (it.rawSample != null) return MOA.fmtNum(it.rawSample, 0) + ' ' + it.rawUnit;
    var p = MOA.idx.points[it.point], ps = MOA.pointState(p); if (ps.value == null || typeof ps.value === 'string') return (ps.value || '—') + (it.rawUnit === '0/1' ? '' : '');
    var raw = ps.value / it.scale; return MOA.fmtNum(raw, it.scale < 1 ? 0 : MOA.unitDec(p)) + ' ' + it.rawUnit;
  }
  function mapStatusBadge(it) { var m = { mapped: ['ok', '매핑됨', 'ok'], unmapped: ['none', '미매핑', 'missing'], conflict: ['bad', '충돌', 'error'] }[it.status]; return '<span data-m="map-status" class="bfs">' + UI.badge(m[0], m[1], m[2]).replace('data-m="badge"', 'data-m="badge-in"') + '</span>'; }
  function targetText(it) { var pid = it.point || it.target; if (!pid) return '—'; var p = MOA.idx.points[pid], e = MOA.idx.equipment[p.eq]; return MOA.idx.sites[MOA.idx.spaces[e.space].site].short + ' ' + e.name + ' · ' + p.name; }
  function editorState(it) {
    var v = V('map:' + it.id); if (!v.d) { var sg = suggest(it); v.d = { site: MOA.eqSite(MOA.idx.equipment[sg.eq]), eq: sg.eq, point: sg.point, unit: sg.unit, scale: sg.scale, tz: it.tz, q0: 'Q-00', q1: 'Q-11', q2: 'Q-13' }; }
    return v;
  }
  function preview(it, d) {
    var sc = parseFloat(d.scale), raw = it.rawSample != null ? it.rawSample : null;
    if (raw == null) { var p = MOA.idx.points[it.point]; if (p) { var ps = MOA.pointState(p); if (typeof ps.value === 'number') raw = ps.value / it.scale; } }
    if (raw == null) return '<span class="muted">원값이 없어 미리보기를 만들 수 없습니다</span>';
    if (!isFinite(sc) || sc <= 0) return '<span style="color:var(--bad-fg)">배율은 0보다 큰 숫자여야 합니다</span>';
    var dec = MOA.UNIT_DEC[d.unit] != null ? MOA.UNIT_DEC[d.unit] : 2;
    return '원값 <b class="num">' + MOA.fmtNum(raw, raw % 1 ? 1 : 0) + ' ' + esc(it.rawUnit) + '</b> × <b class="num">' + esc(String(sc)) + '</b> = <b class="num">' + MOA.fmtNum(MOA.round(raw * sc, dec), dec) + ' ' + esc(d.unit) + '</b>';
  }
  function conflictOf(it, pid) { if (!pid) return null; var p = MOA.idx.points[pid]; return p && p.item && p.item !== it.id ? p.item : null; }
  function editorHTML(it) {
    if (!it) return '<div class="note-box" style="min-height:120px">표에서 원본 항목을 고르면 여기에서 현장·공간·설비·포인트와 단위·배율·시각·품질코드를 맞출 수 있습니다.</div>';
    var v = editorState(it), d = v.d, s = MOA.idx.sources[it.source];
    var eqs = MOA.state.equipment.filter(function (e) { return MOA.eqSite(e) === d.site; });
    if (!eqs.some(function (e) { return e.id === d.eq; })) d.eq = eqs[0].id;
    var pts = MOA.state.points.filter(function (p) { return p.eq === d.eq; });
    var grp = RAW_GROUP[it.rawUnit] || 'ratio', units = UNITS[grp];
    var conf = conflictOf(it, d.point);
    var target = '<div class="stack"><div class="grid2 ed-target"><div><label class="label" for="m-site">현장</label>' + UI.select('site', MOA.state.sites.map(function (x) { return [x.id, x.name]; }), d.site, 'id="m-site"') + '</div><div><label class="label" for="m-eq">설비(공간)</label>' + UI.select('eq', eqs.map(function (e) { return [e.id, e.name + ' — ' + MOA.idx.spaces[e.space].name]; }), d.eq, 'id="m-eq"') + '</div></div>' +
      '<div><label class="label" for="m-pt">포인트</label>' + UI.select('point', [['', '포인트 선택']].concat(pts.map(function (p) { return [p.id, p.name + (p.item && p.item !== it.id ? ' — 연결됨(' + p.item + ')' : p.item === it.id ? ' — 이 항목' : ' — 비어 있음')]; })), d.point, 'id="m-pt"') + '</div>' +
      '<p class="err" id="m-conf" role="status" style="color:var(--bad-fg)">' + (conf ? '이 포인트는 ' + esc(conf) + '와 연결되어 있습니다 — 저장하면 충돌로 보류됩니다' : '') + '</p></div>';
    var unit = '<div class="grid2"><div><label class="label" for="m-unit">표준 단위</label>' + UI.select('unit', units.map(function (u) { return [u, u || '상태값(운전/정지)']; }), d.unit, 'id="m-unit"') + '</div><div><label class="label" for="m-scale">배율</label><span class="field"><input id="m-scale" name="scale" inputmode="decimal" value="' + esc(d.scale) + '"></span></div></div>' +
      '<p class="note-box" style="margin:16px 0 0" id="m-prev" aria-live="polite">' + preview(it, d) + '</p>';
    var time = '<div class="grid2"><div><label class="label" for="m-tz">원본 측정 시각 기준</label>' + UI.select('tz', [['KST', 'KST(+09:00)'], ['UTC', 'UTC → KST 변환']], d.tz, 'id="m-tz"') + '</div><div></div></div>';
    var qual = '<table class="tbl" style="white-space:normal"><thead><tr><th>원본 품질값</th><th>표준 품질코드</th></tr></thead><tbody>' +
      [['q0', s.id === 'S1' ? 'GOOD' : s.id === 'S2' ? 'q=0' : '정상 값'], ['q1', s.id === 'S1' ? 'BAD' : s.id === 'S2' ? 'q=1' : '빈 값·예외 응답'], ['q2', '그 밖의 값']].map(function (r) {
        return '<tr><td>' + esc(r[1]) + '</td><td style="padding-top:8px;padding-bottom:8px">' + UI.select(r[0], [['Q-00', 'Q-00 정상'], ['Q-11', 'Q-11 통신 오류'], ['Q-12', 'Q-12 범위 밖'], ['Q-13', 'Q-13 의심']], d[r[0]], 'aria-label="' + esc(r[1]) + ' 대응"') + '</td></tr>';
      }).join('') + '</tbody></table>';
    var head = '<div class="ed-head"><div class="title-line" style="gap:4px 8px"><h2 style="font-size:16px">' + esc(it.id) + '</h2>' + mapStatusBadge(it).replace('data-m="map-status"', 'data-m="map-status-edit"') + '</div><p class="meta">' + esc(s.id + ' ' + s.name) + ' · 원값 예 ' + esc(rawText(it)) + '</p></div>';
    var btns = '<div class="btn-row end ed-btns">' + (it.status === 'mapped' ? '<button type="button" class="btn plain" data-action="unmap">매핑 해제</button>' : '') + (it.status === 'conflict' ? '<button type="button" class="btn" data-action="keep">기존 매핑 유지(이 항목 무시)</button>' : '') + '<button type="button" class="btn primary" data-action="save-mapping">저장</button></div>';
    var cnote = it.status === 'conflict' ? '<div class="note-box bad ed-note">' + esc(MOA.idx.points[it.target].item) + '(S1)와 같은 포인트(' + esc(targetText(it)) + ')에 연결하려다 보류되었습니다. 다른 포인트를 고르거나 기존 매핑을 유지하세요.</div>' : '';
    var sec = function (t, body) { return '<section class="ed-sec"><h3 class="h2">' + t + '</h3>' + body + '</section>'; };
    return '<div id="map-editor">' + head + btns + cnote + '<div class="ed-body">' + sec('대상', target) + sec('단위 · 배율', unit) + sec('측정 시각', time) + sec('품질코드', qual) + '</div></div>';
  }
  function bindEditor(el, it) {
    var ed = el.querySelector('#map-editor'); if (!ed || !it) return;
    var v = editorState(it), d = v.d;
    var upd = function () { el.querySelector('#m-prev').innerHTML = preview(it, d); var c = conflictOf(it, d.point); el.querySelector('#m-conf').textContent = c ? '이 포인트는 ' + c + '와 연결되어 있습니다 — 저장하면 충돌로 보류됩니다' : ''; };
    ['site', 'eq'].forEach(function (n) { ed.querySelector('select[name=' + n + ']').addEventListener('change', function (e) { d[n] = e.target.value; if (n === 'site') d.eq = ''; d.point = ''; UI.rerender(); }); });
    ed.querySelector('select[name=point]').addEventListener('change', function (e) { d.point = e.target.value; upd(); });
    ed.querySelector('select[name=unit]').addEventListener('change', function (e) { d.unit = e.target.value; upd(); });
    ed.querySelector('input[name=scale]').addEventListener('input', function (e) { d.scale = e.target.value; upd(); });
    ed.querySelector('select[name=tz]').addEventListener('change', function (e) { d.tz = e.target.value; });
    ['q0', 'q1', 'q2'].forEach(function (n) { ed.querySelector('select[name=' + n + ']').addEventListener('change', function (e) { d[n] = e.target.value; }); });
    ed.querySelector('[data-action=save-mapping]').addEventListener('click', function () {
      // 화면 값으로 한 번 더 읽는다(자동 입력 대비)
      d.point = ed.querySelector('select[name=point]').value; d.unit = ed.querySelector('select[name=unit]').value; d.scale = ed.querySelector('input[name=scale]').value;
      var sc = parseFloat(d.scale);
      if (!d.point) { el.querySelector('#m-conf').textContent = '포인트를 고르세요'; ed.querySelector('select[name=point]').focus(); return; }
      if (!isFinite(sc) || sc <= 0) { UI.toast('배율은 0보다 큰 숫자여야 합니다'); ed.querySelector('input[name=scale]').focus(); return; }
      var p = MOA.idx.points[d.point], conf = conflictOf(it, d.point);
      // 이전 연결 정리
      if (it.point && it.point !== d.point) { var old = MOA.idx.points[it.point]; if (old && old.item === it.id) old.item = null; }
      if (conf) { it.status = 'conflict'; it.target = d.point; it.point = null; MOA.state.proc.unshift({ at: MOA.now(), reason: 'conflict', source: it.source, item: it.id, text: conf + '와 같은 포인트(' + p.name + ')에 매핑 시도 — 보류' }); addChange('항목 매핑 보류(충돌) — ' + it.id, { item: it.id }); MOA.save(); UI.toast('충돌로 보류했습니다 — 처리 기록에 남김'); UI.rerender(); return; }
      it.status = 'mapped'; it.point = d.point; it.target = null; it.unit = d.unit; it.scale = sc; it.tz = d.tz; it.quality = 'Q-00/' + d.q1 + '/' + d.q2; it.mappedAt = MOA.now(); p.item = it.id;
      addChange('항목 매핑 저장 — ' + it.id + ' → ' + targetText(it) + ' (' + (d.unit || '상태값') + ', 배율 ' + sc + ')', { item: it.id });
      MOA.save(); UI.toast('매핑을 저장했습니다 — 관제 화면 ' + p.name + '에 반영됨'); UI.rerender();
    });
    var um = ed.querySelector('[data-action=unmap]');
    if (um) um.addEventListener('click', function () {
      UI.confirm({ title: '매핑을 해제할까요?', text: it.id + '와 ' + targetText(it) + '의 연결을 끊습니다. 그 포인트는 미수신(수신 기록 없음)으로 바뀝니다.', ok: '매핑 해제', danger: true, onOk: function () {
        var p = MOA.idx.points[it.point]; if (p && p.item === it.id) p.item = null; it.status = 'unmapped'; it.point = null; it.mappedAt = null; if (it.rawSample == null) it.rawSample = null;
        addChange('항목 매핑 해제 — ' + it.id, { item: it.id }); MOA.save(); UI.toast('매핑을 해제했습니다'); UI.rerender();
      } });
    });
    var kp = ed.querySelector('[data-action=keep]');
    if (kp) kp.addEventListener('click', function () { it.status = 'unmapped'; it.target = null; addChange('충돌 정리 — ' + it.id + ' 무시, 기존 매핑 유지', { item: it.id }); MOA.save(); UI.toast('기존 매핑을 유지했습니다 — 항목은 미매핑으로 둠'); UI.rerender(); });
  }
  R('/mapping', function (params, q) {
    var v = V('map'), t = MOA.now();
    if (q.src && v.srcQ !== q.src) { v.src = q.src; v.srcQ = q.src; }
    var src = v.src || 'all', f = v.f || 'all';
    var base = MOA.state.items.filter(function (i) { return src === 'all' || i.source === src; });
    var cnt = { all: base.length, mapped: 0, unmapped: 0, conflict: 0 }; base.forEach(function (i) { cnt[i.status]++; });
    var ORD = { unmapped: 0, conflict: 1, mapped: 2 };
    var list = base.filter(function (i) { return f === 'all' || i.status === f; }).sort(function (a, b) { return ORD[a.status] - ORD[b.status] || (b.mappedAt || 0) - (a.mappedAt || 0) || (a.id < b.id ? -1 : 1); });
    var per = 20, page = Math.min(v.page || 1, Math.max(1, Math.ceil(list.length / per)));
    var sel = v.sel && MOA.state.items.some(function (i) { return i.id === v.sel; }) ? MOA.state.items.find(function (i) { return i.id === v.sel; }) : null;
    var qb = function (k, label) { return '<button type="button" class="qbtn" data-f="' + k + '" aria-pressed="' + (f === k) + '"><span class="ql">' + label + '</span><span class="qv">' + cnt[k] + '</span></button>'; };
    var strip = '<div class="qstrip q4" role="group" aria-label="매핑 상태로 거르기">' + qb('all', '전체 항목') + qb('mapped', '매핑됨') + qb('unmapped', '미매핑') + qb('conflict', '충돌') + '</div>';
    var toolbar = '<div class="toolbar"><div class="fixed" style="width:240px">' + UI.select('src', [['all', '모든 원본']].concat(MOA.state.sources.map(function (s) { return [s.id, s.id + ' ' + s.name]; })), src, 'aria-label="원본" data-focus="msrc"') + '</div></div>';
    var rows = list.slice((page - 1) * per, page * per).map(function (it) {
      var on = sel && sel.id === it.id, sub = it.source + ' · ' + (it.status === 'mapped' ? '→ ' + targetText(it) : it.status === 'conflict' ? '보류: ' + targetText(it) : '연결 전 · 원값 ' + rawText(it));
      return '<tr data-mapping-row="' + esc(it.id) + '"' + (on ? ' class="sel"' : '') + ' style="cursor:pointer"><td class="cell-a"><button type="button" data-pick="' + esc(it.id) + '" aria-pressed="' + !!on + '"><span class="two-line"><span>' + esc(it.id) + '</span><span class="sub">' + esc(sub) + '</span></span></button></td><td>' + mapStatusBadge(it) + '</td></tr>';
    }).join('');
    var table = '<div class="tbl-wrap"><div class="tbl-in"><table class="tbl map-tbl"><thead><tr><th>원본 항목 · 연결</th><th>상태</th></tr></thead><tbody>' + (rows || '<tr class="empty-row"><td colspan="2">조건에 맞는 항목이 없습니다</td></tr>') + '</tbody></table></div></div>' + pagerHTML(list.length, per, page);
    // 항목 표(왼쪽 360) + 선택 항목 편집(오른쪽)
    var body = strip + toolbar + '<div class="split s-13" style="margin-top:8px"><div>' + table + '</div><div class="side-card" id="ed-wrap" style="margin-top:16px">' + editorHTML(sel) + '</div></div>';
    var html = '<div class="head-row"><h1>항목 매핑</h1><span class="stamp">원본 항목 ' + MOA.state.items.length + '개 · 포인트 ' + MOA.state.points.length + '개</span></div>' + body;
    return { title: '항목 매핑', nav: 'mapping', html: html, after: function (el) {
      UI.$$('[data-f]', el).forEach(function (b) { b.addEventListener('click', function () { V('map').f = b.getAttribute('data-f'); V('map').page = 1; UI.rerender(); }); });
      el.querySelector('select[name=src]').addEventListener('change', function (e) { V('map').src = e.target.value; V('map').page = 1; UI.rerender(); });
      // 좁은 폭에서는 편집이 표 아래에 있으므로 고른 뒤 편집으로 이동
      var pick = function (id) { V('map').sel = id; UI.rerender(); if (window.innerWidth < 1024) { var w = document.getElementById('ed-wrap'); if (w) w.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } };
      UI.$$('tr[data-mapping-row]', el).forEach(function (tr) { tr.addEventListener('click', function (ev) { if (ev.target.closest('[data-pick]')) return; pick(tr.getAttribute('data-mapping-row')); }); });
      UI.$$('[data-pick]', el).forEach(function (b) { b.addEventListener('click', function () { pick(b.getAttribute('data-pick')); }); });
      UI.$$('[data-page]', el).forEach(function (b) { b.addEventListener('click', function () { V('map').page = +b.getAttribute('data-page'); UI.rerender(); }); });
      bindEditor(el, sel);
    } };
  });
  function pagerHTML(total, per, page) {
    var n = Math.max(1, Math.ceil(total / per)); if (n <= 1) return '<div class="pager"><span class="meta">' + total + '개</span></div>';
    var b = ''; for (var i = 1; i <= n; i++) b += '<button type="button" class="btn plain pg" data-page="' + i + '"' + (i === page ? ' aria-current="page"' : '') + ' aria-label="' + i + '쪽">' + i + '</button>';
    return '<nav class="pager" aria-label="쪽 이동"><span class="meta">' + total + '개 중 ' + ((page - 1) * per + 1) + '–' + Math.min(total, page * per) + '</span><div class="pages">' + b + '</div></nav>';
  }

  // ---------- 수집 상태 ----------
  var REASON = { dup: ['중복 폐기', 'none'], late: ['과거 값', 'warn'], range: ['범위 밖 값', 'bad'], conflict: ['포인트 충돌', 'bad'], recover: ['복구·누락', 'ok'] };
  R('/collection', function (params, q) {
    var v = V('col'), t = MOA.now(), tab = q.tab === 'log' ? 'log' : (v.tab || 'status');
    if (q.tab) v.tab = q.tab === 'log' ? 'log' : 'status';
    var tb = function (k, label, n) { return '<button type="button" class="tab" role="tab" data-tab="' + k + '" aria-selected="' + (tab === k) + '">' + label + (n != null ? ' <span class="cnt">' + n + '</span>' : '') + '</button>'; };
    var body;
    if (tab === 'log') {
      var rs = v.reason || 'all', list = MOA.state.proc.filter(function (r) { return rs === 'all' || r.reason === rs; }).sort(function (a, b) { return b.at - a.at; });
      var per = 10, page = Math.min(v.page || 1, Math.max(1, Math.ceil(list.length / per)));
      body = '<div class="toolbar"><div class="fixed">' + UI.select('reason', [['all', '모든 사유']].concat(Object.keys(REASON).map(function (k) { return [k, REASON[k][0]]; })), rs, 'aria-label="사유" data-focus="reason"') + '</div></div>' +
        '<div class="tbl-wrap"><div class="tbl-in"><table class="tbl"><thead><tr><th>시각</th><th>사유</th><th>원본</th><th>원본 항목</th><th>처리</th></tr></thead><tbody>' +
        (list.slice((page - 1) * per, page * per).map(function (r) { return '<tr data-m="proc-row"><td class="num">' + MOA.fmtDT(r.at) + '</td><td>' + UI.badge(REASON[r.reason][1], REASON[r.reason][0]) + '</td><td>' + esc(r.source + ' ' + MOA.idx.sources[r.source].name) + '</td><td class="muted">' + esc(r.item) + '</td><td class="wrap">' + esc(r.text) + '</td></tr>'; }).join('') || '<tr class="empty-row"><td colspan="5">이 사유의 처리 기록이 없습니다</td></tr>') +
        '</tbody></table></div></div>' + pagerHTML(list.length, per, page);
    } else {
      var kpis = MOA.state.sources.map(function (s) { var ss = MOA.sourceState(s, t); return '<div class="stat" data-m="kpi"><div class="lab">' + esc(s.id + ' ' + s.name) + '</div><div class="val" data-m="kpi-value" data-live="srcRecv:' + s.id + '">' + MOA.fmtNum(recvLastHour(s, t), 0) + '<small>건</small></div><div class="chg"><span data-live="srcStatusM:' + s.id + '">' + UI.srcBadge(ss) + '</span><span class="muted">최근 1시간 수신</span></div></div>'; }).join('');
      var rows = MOA.state.sources.map(function (s) {
        var ss = MOA.sourceState(s, t), btn;
        if (s.pausedAt) btn = '<button type="button" class="btn primary" data-action="resume" data-src="' + s.id + '">수집 재개</button>';
        else if (s.status === 'down') btn = '<button type="button" class="btn" data-action="reconnect" data-src="' + s.id + '">다시 연결</button>';
        else btn = '<button type="button" class="btn" data-action="pause" data-src="' + s.id + '">수집 중지</button>';
        var gapN = (s.gaps || []).length + (s.status === 'down' || s.pausedAt ? 1 : 0);
        return '<tr data-source-row="' + s.id + '"><td><a class="text-link" style="text-decoration:none" href="#/sources/' + s.id + '"><span class="cell-flex">' + UI.srcCircle(s) + esc(s.id + ' ' + s.name) + '</span></a></td><td class="muted">' + esc(s.typeName) + '</td><td class="num">' + periodText(s.period) + '</td>' +
          '<td class="r num" data-m="last-received" data-live="srcLast:' + s.id + '">' + MOA.fmtTS(ss.last) + '</td><td class="r num" data-live="srcRecvTd:' + s.id + '">' + MOA.fmtNum(recvLastHour(s, t), 0) + '</td><td class="r num">' + gapN + '</td>' +
          '<td><span data-m="status" class="bfs" data-live="srcStatusM:' + s.id + '">' + UI.srcBadge(ss) + '</span></td><td class="r">' + btn + '</td></tr>';
      }).join('');
      body = '<div class="stats c4 compact">' + kpis + '</div>' +
        '<div class="sub-row" style="margin-top:56px"><h2>원본별 수집</h2><span class="meta">원본마다 따로 수집합니다 — 한 원본이 멈춰도 다른 원본은 계속 받습니다</span></div>' +
        '<div class="tbl-wrap"><div class="tbl-in"><table class="tbl"><thead><tr><th>원본</th><th>유형</th><th>주기</th><th class="r">마지막 수신</th><th class="r">최근 1시간</th><th class="r">누락 구간</th><th>상태</th><th class="r"><span class="sr">동작</span></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    }
    var html = '<div class="head-row"><h1>수집 상태</h1><span class="stamp num" data-live="clock">기준 시각 ' + MOA.fmtDT(t) + '</span></div>' +
      '<div class="tabs" role="tablist" aria-label="수집 상태 보기">' + tb('status', '수집 현황') + tb('log', '처리 기록', MOA.state.proc.length) + '</div>' + '<div style="margin-top:24px"></div>' + body;
    return { title: '수집 상태', nav: 'collection', html: html, after: function (el) {
      UI.$$('[data-tab]', el).forEach(function (b) { b.addEventListener('click', function () { V('col').tab = b.getAttribute('data-tab'); V('col').page = 1; location.hash = '#/collection' + (V('col').tab === 'log' ? '?tab=log' : ''); UI.render(true); }); });
      var r = el.querySelector('select[name=reason]'); if (r) r.addEventListener('change', function () { V('col').reason = r.value; V('col').page = 1; UI.rerender(); });
      UI.$$('[data-page]', el).forEach(function (b) { b.addEventListener('click', function () { V('col').page = +b.getAttribute('data-page'); UI.rerender(); }); });
      UI.$$('[data-action=pause]', el).forEach(function (b) {
        b.addEventListener('click', function () {
          var s = MOA.idx.sources[b.getAttribute('data-src')], n = srcPoints(s).filter(function (p) { return p.item; }).length, others = MOA.state.sources.filter(function (x) { return x.id !== s.id; }).map(function (x) { return x.id; }).join('·');
          UI.confirm({ title: s.name + ' 수집을 멈출까요?', text: '수집을 멈추면 ' + s.id + '의 포인트 ' + n + '개가 미수신으로 바뀝니다. 다른 원본(' + others + ')의 수집은 그대로 계속됩니다.', ok: '수집 중지', danger: true, onOk: function () {
            s.pausedAt = MOA.now(); s.pausedBy = UI.user().id;
            MOA.state.events.push({ at: s.pausedAt, source: s.id, by: UI.user().id, text: '수집 중지 — 점검용 일시 중지(포인트 ' + n + '개 미수신)' });
            MOA.state.proc.unshift({ at: s.pausedAt, reason: 'recover', source: s.id, item: '—', text: '누락 구간 시작 — 관리자 수집 중지' });
            MOA.save(); UI.toast(s.name + ' 수집을 멈췄습니다 — 다른 원본은 계속 수집 중'); UI.rerender();
          } });
        });
      });
      UI.$$('[data-action=resume]', el).forEach(function (b) {
        b.addEventListener('click', function () {
          var s = MOA.idx.sources[b.getAttribute('data-src')], now = MOA.now(), from = s.pausedAt, dur = MOA.fmtDur(Math.floor(now / 1000) * 1000 - Math.floor(from / 1000) * 1000);
          s.gaps = s.gaps || []; s.gaps.push({ from: from, to: now }); s.pausedAt = null; s.pausedBy = null;
          MOA.state.events.push({ at: now, source: s.id, by: UI.user().id, text: '수집 재개 — 누락 ' + dur + ' 구간(' + MOA.fmtTS(from) + '–' + MOA.fmtTS(now) + ')' });
          MOA.state.proc.unshift({ at: now, reason: 'recover', source: s.id, item: '—', text: '복구 — 누락 ' + dur + ' 구간(' + MOA.fmtTS(from) + '–' + MOA.fmtTS(now) + '), 추이 차트에 빗금으로 남김' });
          MOA.save(); UI.toast('수집을 재개했습니다 — 누락 ' + dur + ' 구간을 처리 기록에 남겼습니다'); UI.rerender();
        });
      });
      UI.$$('[data-action=reconnect]', el).forEach(function (b) { b.addEventListener('click', function () { var s = MOA.idx.sources[b.getAttribute('data-src')]; UI.toast('연결할 수 없습니다 — ' + s.conn.address + ' 응답 없음(5초). 30초마다 자동으로 다시 시도합니다'); }); });
    } };
  });

  // ---------- 권한 ----------
  R('/roles', function () {
    var v = V('roles');
    if (!v.d) v.d = { users: MOA.state.users.map(function (u) { return [u.id, u.role]; }), roles: JSON.parse(JSON.stringify(MOA.state.roles)) };
    var d = v.d, roleOf = {}; d.users.forEach(function (x) { roleOf[x[0]] = x[1]; });
    var users = MOA.state.users.map(function (u) {
      return '<div class="between" style="padding:8px 0;border-top:1px solid var(--line-soft)"><div class="cell-flex" style="gap:12px">' + UI.avatar(u, 'av40') + '<div><div style="font-size:14px;font-weight:500">' + esc(u.name) + ' <span class="muted" style="font-weight:400">' + esc(u.id) + '</span></div><div class="meta">' + esc(u.team) + '</div></div></div><div style="width:140px">' + UI.select('role-' + u.id, [['admin', '관리자'], ['ops', '운영자'], ['viewer', '조회자']], roleOf[u.id], 'aria-label="' + esc(u.name) + ' 역할" data-user="' + u.id + '"') + '</div></div>';
    }).join('');
    var perm = '<table class="tbl perm" style="white-space:normal"><thead><tr><th>메뉴</th><th class="c">관리자</th><th class="c">운영자</th><th class="c">조회자</th></tr></thead><tbody>' +
      MOA.MENUS.map(function (m) {
        return '<tr><td>' + esc(m.name) + ' <span class="meta">' + (m.page === 'ops' ? '관제' : '시스템 관리') + '</span></td>' + ['admin', 'ops', 'viewer'].map(function (r) {
          var lock = r === 'admin' && m.id === 'roles';
          return '<td class="c"' + (lock ? ' title="관리자의 권한 메뉴는 잠겨 있습니다(모든 관리자가 잠기는 것을 막음)"' : '') + '>' + UI.check('p-' + r + '-' + m.id, d.roles[r][m.id], '<span class="sr">' + esc(m.name + ' ' + MOA.ROLE_NAME[r]) + (lock ? ' — 잠김' : '') + '</span>', 'data-perm="' + r + '|' + m.id + '"' + (lock ? ' disabled' : '')) + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
    var dirty = JSON.stringify(d.users) !== JSON.stringify(MOA.state.users.map(function (u) { return [u.id, u.role]; })) || JSON.stringify(d.roles) !== JSON.stringify(MOA.state.roles);
    var html = '<form data-m="form" id="roles-form" novalidate><h1>권한</h1><hr class="hr form-head-div">' +
      '<section class="form-sec"><div class="desc"><h2>사용자</h2><p class="text">관리자는 모든 화면, 운영자는 관제 화면과 경보 처리, 조회자는 관제 화면 보기만 할 수 있습니다.</p></div><div>' + users + '</div></section>' +
      '<hr class="hr soft form-div">' +
      '<section class="form-sec"><div class="desc"><h2>역할별 메뉴 권한</h2><p class="text">끈 메뉴는 그 역할의 사이드바에서 사라지고, 주소로 열면 권한 없음 화면이 나옵니다. 관리자의 권한 메뉴는 잠겨 있습니다.</p></div><div>' + perm + '</div></section>' +
      '<hr class="hr soft form-div"><div class="btn-row end"><span class="meta" style="margin-right:auto" aria-live="polite">' + (dirty ? '저장하지 않은 변경이 있습니다' : '') + '</span><button type="button" class="btn plain" data-act="revert"' + (dirty ? '' : ' disabled') + '>되돌리기</button><button type="submit" class="btn primary">저장</button></div></form>';
    return { title: '권한', nav: 'roles', narrow: true, html: html, after: function (el) {
      var f = el.querySelector('#roles-form');
      UI.$$('select[data-user]', f).forEach(function (s) { s.addEventListener('change', function () { var x = d.users.find(function (y) { return y[0] === s.getAttribute('data-user'); }); x[1] = s.value; UI.rerender(); }); });
      UI.$$('input[data-perm]', f).forEach(function (c) { c.addEventListener('change', function () { var k = c.getAttribute('data-perm').split('|'); d.roles[k[0]][k[1]] = c.checked; UI.rerender(); }); });
      el.querySelector('[data-act=revert]').addEventListener('click', function () { delete UI.view.roles; UI.rerender(); UI.toast('저장하기 전 상태로 되돌렸습니다'); });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var n = 0;
        d.users.forEach(function (x) { var u = MOA.idx.users[x[0]]; if (u.role !== x[1]) { addChange('역할 변경 — ' + u.name + ': ' + MOA.ROLE_NAME[u.role] + ' → ' + MOA.ROLE_NAME[x[1]], { user: u.id }); u.role = x[1]; n++; } });
        if (JSON.stringify(d.roles) !== JSON.stringify(MOA.state.roles)) { MOA.state.roles = JSON.parse(JSON.stringify(d.roles)); addChange('역할별 메뉴 권한 변경', { user: UI.user().id }); n++; }
        MOA.save(); delete UI.view.roles; UI.toast(n ? '권한을 저장했습니다' : '바뀐 내용이 없습니다'); UI.rerender();
      });
    } };
  });

  R('/me', function () { return UI.meView(); });
  R('/', function () { location.replace(location.pathname + location.search + '#/sources'); return { title: '', nav: '', html: '' }; });

  document.addEventListener('DOMContentLoaded', function () { UI.start(); });
})(window);
