/* 안결 — 사용자(연구원) 화면 */
(function (W, D) {
  'use strict';
  var AG = W.AG, UI = W.UI, App = W.App, Store = AG.Store;
  var esc = UI.esc, icon = UI.icon, chip = UI.chip;

  function batches() {
    var runs = Store.get('runs'), now = Date.now();
    return Store.get('batches').map(function (b) { var s = AG.batchStatus(b, runs, now); b.st = s.key; b.ver = s.version; return b; });
  }
  function statusChip(b) { var l = AG.BATCH_LABEL[b.st] || ['—', '']; return chip(l[0] + (b.st === 'reflected' && b.ver ? ' (' + b.ver + ')' : ''), l[1]); }
  function thumbSrc(b) { return b.repThumb || UI.img(b.rep); }
  function batchRowAttrs(b) { return { 'data-testid': 'batch-row', 'data-batch-name': b.name, 'data-status': b.st, 'data-batch-id': b.id }; }
  function batchTable(list) {
    return UI.table([
      { label: '묶음 번호', cls: 'nw', html: function (b) { return esc(b.id); } },
      { label: '등록일', cls: 'mu nw', html: function (b) { return AG.fmt(b.at); } },
      { label: '묶음 이름', m: 'main', html: function (b) { return '<span class="with-thumb"><img class="thumb24" src="' + thumbSrc(b) + '" alt="">' + esc(b.name) + '</span>'; } },
      { label: '장수', cls: 'r', html: function (b) { return b.count + '장'; } },
      { label: '처리 상태', m: 'status', html: statusChip },
      { label: '반영 버전', cls: 'r nw', html: function (b) { return b.ver ? esc(b.ver) : '<span class="muted">—</span>'; } }
    ], list.map(function (b) { b.href = '#/batches/' + b.id; b.label = b.name + ' 묶음 열기'; b.attrs = batchRowAttrs(b); return b; }), {
      line2: function (b) { return esc(b.id) + ' · ' + AG.fmt(b.at) + ' · ' + b.count + '장' + (b.ver ? ' · ' + esc(b.ver) : ''); }
    });
  }

  /* ---------- 홈 ---------- */
  var homePeriod = '90';
  function home() {
    var list = batches(), act = AG.activeModel(), now = Date.now();
    var inP = list.filter(function (b) { return homePeriod === 'all' || b.at >= now - (+homePeriod) * 86400000; });
    var imgs = inP.reduce(function (a, b) { return a + b.count; }, 0);
    var refl = inP.filter(function (b) { return b.st === 'reflected'; }).reduce(function (a, b) { return a + b.count; }, 0);
    var waiting = inP.filter(function (b) { return b.st === 'waiting'; }).length, training = inP.filter(function (b) { return b.st === 'training'; }).length;
    var models = Store.get('models'), prev = models.filter(function (m) { return m.status === 'standby'; }).sort(function (a, b) { return b.deployedAt - a.deployedAt; })[0];
    var pl = { '30': '최근 30일', '90': '최근 90일', all: '전체 기간' }[homePeriod];
    return '<h1 class="h1" data-testid="page-title">내 등록 묶음</h1>' +
      '<div class="row-between mt-8"><h2 class="h2">요약</h2>' + UI.select('home-period', [['30', '최근 30일'], ['90', '최근 90일'], ['all', '전체 기간']], homePeriod, { inline: true, attrs: { 'data-change': 'home-period', 'aria-label': '기간' } }) + '</div>' +
      '<div class="kpis">' +
      UI.kpi('등록 영상', AG.comma(imgs) + '장', chip('묶음 ' + inP.length + '개', '') + '<span>' + pl + '</span>') +
      UI.kpi('학습 반영', AG.comma(refl) + '장', chip((imgs ? Math.round(refl / imgs * 100) : 0) + '%', 'ok') + '<span>등록 영상 중</span>') +
      UI.kpi('처리 중', (waiting + training) + '묶음', '<span>학습 대기 ' + waiting + ' · 학습 중 ' + training + '</span>') +
      UI.kpi('지금 쓰는 모델 버전', '<span data-testid="active-version" data-version="' + esc(act.v) + '">' + esc(act.v) + '</span>', chip('AUC ' + AG.n3(act.auc) + (prev ? ' (' + AG.delta(act.auc, prev.auc) + ')' : ''), 'ok') + '<span>' + AG.fmtDate(act.deployedAt) + ' 배포</span>') +
      '</div>' +
      '<div class="row-between mt-14"><h2 class="h2">최근 묶음</h2><a class="link small" href="#/batches">전체 보기</a></div>' +
      batchTable(list.slice(0, 6));
  }
  App.changes['home-period'] = function (el) { homePeriod = el.value; App.render({ live: true }); };

  /* ---------- 영상 묶음 ---------- */
  var search = '';
  function batchList() {
    var list = batches(), s = search.trim();
    var hit = s ? list.filter(function (b) { return (b.name + ' ' + b.id).indexOf(s) >= 0; }) : list;
    return '<div class="row-between"><h1 class="h1" data-testid="page-title">영상 묶음</h1>' +
      '<div class="row" style="gap:16px;flex-wrap:wrap">' + '<span style="width:280px;max-width:100%">' + UI.input('b-search', search, { lead: 'search', attrs: { placeholder: '묶음 이름·번호 검색', 'data-input': 'b-search', 'aria-label': '묶음 검색', type: 'search' } }) + '</span>' +
      '<a class="btn primary" href="#/upload" data-testid="primary-action">' + icon('cloud-upload-alt') + '영상 등록</a></div></div>' +
      '<p class="text mt-2">병원 데이터 센터에서 받은 PNG 묶음입니다. 학습에 반영되면 반영 버전이 표시됩니다.</p>' +
      (hit.length ? batchTable(hit) : '<div class="empty mt-8"><b>검색어와 맞는 묶음이 없습니다</b>‘' + esc(s) + '’ 대신 묶음 번호(예: B-2026-120)로 찾아보세요.<div class="mt-4"><button class="btn" data-act="clear-search">검색어 지우기</button></div></div>');
  }
  App.inputs['b-search'] = function (el) { search = el.value; App.render({ live: true }); };
  App.actions['clear-search'] = function () { search = ''; App.render({ live: true }); var i = D.getElementById('b-search'); if (i) i.focus(); };

  /* ---------- 묶음 상세 ---------- */
  function findBatch(id) { return batches().filter(function (b) { return b.id === id; })[0]; }
  function batchDetail(id) {
    var b = findBatch(id);
    if (!b) return '<a class="back" href="#/batches">' + icon('angle-small-left', 'ico-16') + '영상 묶음</a><h1 class="h1 mt-4" data-testid="page-title">묶음을 찾을 수 없습니다</h1><p class="text mt-2">초기화로 삭제됐을 수 있습니다.</p>';
    var res = AG.resultsFor(b), runs = Store.get('runs'), run = runs.filter(function (r) { return r.id === b.runId; })[0];
    var cur = run ? AG.currentStage(run) : null;
    var stTxt = b.st === 'reflected' ? '학습에 반영되어 ' + b.ver + '에 포함' : b.st === 'held' ? '평가 기준 미달로 반영 보류 — 운영 버전 유지' : b.st === 'training' ? '학습 진행 중' + (cur ? ' · ' + cur.name + ' 단계' : '') : '학습 대기열 — 곧 학습이 시작됩니다';
    var flagged = res.filter(function (r) { return r.grade && r.grade >= 2; }).length;
    return '<a class="back" href="#/batches">' + icon('angle-small-left', 'ico-16') + '영상 묶음</a>' +
      '<div class="media-head mt-4"><div class="left"><img class="media-img" src="' + thumbSrc(b) + '" alt="' + esc(b.name) + ' 대표 영상">' +
      '<div><div class="detail-head"><h1 class="h1" data-testid="page-title">' + esc(b.name) + '</h1>' + statusChip(b) + '</div>' +
      '<div class="meta mt-2"><span>' + icon('layers') + esc(b.id) + '</span><span>' + icon('time-past') + AG.fmt(b.at) + '</span><span>' + icon('document') + b.count + '장</span></div></div></div>' +
      '<div class="actions"><button class="btn primary" data-act="csv" data-id="' + esc(b.id) + '">' + icon('download') + '결과 내려받기 (CSV)</button></div></div>' +
      '<h2 class="h2 mt-12">요약</h2><hr class="hr mt-4">' +
      UI.dl([
        ['처리 상태', esc(stTxt)],
        ['반영 버전', b.ver ? esc(b.ver) : '—'],
        ['출처', '병원 데이터 센터 (PNG 파일)'],
        ['촬영 기간', esc(b.period || '—')],
        ['결과를 낸 모델', esc(b.modelAt || '—') + ' <span class="muted">(등록 시점 운영 버전)</span>'],
        ['중등도 이상 의심', flagged + '장 / ' + res.length + '장'],
        ['메모', esc(b.memo || '—')]
      ]) +
      '<h2 class="h2 mt-12">영상별 결과</h2>' +
      UI.table([
        { label: '파일', m: 'main', html: function (r) { return '<span class="with-thumb">' + (r.img || r.thumb ? '<img class="thumb40" src="' + (r.thumb || UI.img(r.img)) + '" alt="">' : '') + esc(r.file) + '</span>'; } },
        { label: '의심 등급', html: function (r) { return r.grade == null ? chip(r.gradeLabel, 'hold') : r.grade >= 2 ? chip(r.gradeLabel, 'bad') : r.grade === 1 ? chip(r.gradeLabel, 'hold') : chip(r.gradeLabel, 'ok'); } },
        { label: '확률', cls: 'r', html: function (r) { return r.p.toFixed(2); } },
        { label: '결과 낸 모델', cls: 'nw', html: function (r) { return esc(r.model); } },
        { label: '판독 메모', m: 'status', cls: 'mu', html: function (r) { return r.note ? '<span style="color:var(--ink)">' + icon('document', 'ico-16') + ' 있음</span>' : '—'; } }
      ], res.map(function (r) { r.href = '#/batches/' + b.id + '/img/' + r.i; r.label = r.file + ' 결과 보기'; return r; }), {
        line2: function (r) { return esc(r.gradeLabel) + ' · 확률 ' + r.p.toFixed(2) + ' · ' + esc(r.model); }
      });
  }
  function openImage(view, id, idx) {
    var b = findBatch(id); if (!b) return;
    var r = AG.resultsFor(b)[+idx]; if (!r) return;
    UI.dialog({
      title: r.file, size: 'lg',
      body: '<div style="display:grid;grid-template-columns:minmax(0,320px) minmax(0,1fr);gap:24px" class="img-dlg">' +
        (r.img || r.thumb ? '<img src="' + (r.thumb || UI.img(r.img)) + '" alt="' + esc(r.file) + ' 안저 영상(AI 생성 샘플)" style="width:100%;aspect-ratio:1;border-radius:8px;background:#000;object-fit:cover">' : '<div class="media-box" style="width:100%;height:auto;aspect-ratio:1">' + icon('document') + '</div>') +
        '<div>' + UI.dl([['의심 등급', esc(r.gradeLabel)], ['확률', r.p.toFixed(2)], ['결과 낸 모델', esc(r.model)], ['묶음', esc(b.id)]]) +
        '<label class="label mt-4" for="note">판독 메모</label><textarea class="ta mt-2" id="note" placeholder="예: 황반 주변 출혈 재확인 필요">' + esc(r.note) + '</textarea></div></div>',
      actions: [{ label: '닫기', value: 'cancel' }, { label: '메모 저장', value: 'save', cls: 'primary' }],
      collect: function (d) { return d.querySelector('#note').value; }
    }).then(function (res) {
      if (res.value === 'save') { var notes = Store.get('notes'); notes[b.id + '/' + r.file] = res.data.trim(); Store.set('notes', notes); UI.toast('판독 메모를 저장했습니다.'); }
      location.replace('#/batches/' + b.id);
    });
  }
  App.actions.csv = function (el) {
    var b = findBatch(el.getAttribute('data-id')); if (!b) return;
    var lines = ['파일,의심 등급,확률,모델 버전,판독 메모'].concat(AG.resultsFor(b).map(function (r) { return [r.file, r.gradeLabel, r.p.toFixed(2), r.model, '"' + (r.note || '').replace(/"/g, '""') + '"'].join(','); }));
    var blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv' }), a = D.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = b.id + '-결과.csv'; D.body.appendChild(a); a.click(); a.remove();
    UI.toast(b.id + ' 결과 ' + (lines.length - 1) + '행을 내려받았습니다.');
  };

  /* ---------- 모델 버전 ---------- */
  function userModels() {
    var models = Store.get('models'), act = AG.activeModel(models), list = batches();
    var sorted = models.slice().sort(function (a, b) { return b.deployedAt - a.deployedAt; });
    var prev = sorted.filter(function (m) { return m.v !== act.v && m.deployedAt < act.deployedAt; })[0];
    function ch(k) { if (!prev) return ''; var d = act[k] - prev[k]; return chip(AG.delta(act[k], prev[k]), d >= 0 ? 'ok' : 'bad') + '<span>' + esc(prev.v) + ' 대비</span>'; }
    var mine = {}; list.forEach(function (b) { if (b.ver) (mine[b.ver] = mine[b.ver] || []).push(b.id); });
    var ST = { active: ['운영 중', 'ok'], standby: ['대기', 'wait'], archived: ['보관', 'wait'], rolledback: ['롤백됨', 'hold'] };
    return '<div class="media-head"><div class="left"><div class="media-box"><div style="text-align:center">' + icon('cube') + '<div class="vtag">' + esc(act.v) + '</div></div></div>' +
      '<div><div class="detail-head"><h1 class="h1" data-testid="page-title">지금 쓰는 모델 <span data-testid="active-version" data-version="' + esc(act.v) + '">' + esc(act.v) + '</span></h1>' + chip('운영 중', 'ok') + '</div>' +
      '<p class="text mt-1">' + AG.fmt(act.deployedAt) + ' 배포 · 학습 데이터 ' + AG.comma(act.images) + '장 · 안저 영상 의심 등급 분류(0~4)</p></div></div></div>' +
      '<div class="kpis k3 mt-8">' + UI.kpi('AUC', AG.n3(act.auc), ch('auc')) + UI.kpi('민감도', AG.n3(act.sens), ch('sens')) + UI.kpi('특이도', AG.n3(act.spec), ch('spec')) + '</div>' +
      '<h2 class="h2 mt-14">버전 변경 기록</h2>' +
      UI.table([
        { label: '버전', m: 'main', cls: 'nw', html: function (m) { return '<b style="font-weight:500">' + esc(m.v) + '</b>'; } },
        { label: '배포', cls: 'mu nw', html: function (m) { return AG.fmt(m.deployedAt); } },
        { label: '학습 데이터', cls: 'r', html: function (m) { return AG.comma(m.images) + '장'; } },
        { label: 'AUC', cls: 'r', html: function (m) { return AG.n3(m.auc); } },
        { label: '내 묶음 반영', html: function (m) { return mine[m.v] ? icon('check', 'ico-12') + ' ' + esc(mine[m.v].join(', ')) : '<span class="muted">—</span>'; } },
        { label: '상태', m: 'status', html: function (m) { var s = ST[m.status] || ['—', '']; return chip(s[0], s[1]); } }
      ], sorted, { line2: function (m) { return AG.fmt(m.deployedAt) + ' · AUC ' + AG.n3(m.auc) + (mine[m.v] ? ' · 내 묶음 ' + mine[m.v].join(', ') : ''); } });
  }

  /* ---------- 계정 ---------- */
  function account() {
    var a = Store.get('account');
    function sec(t, d, ctl) { return '<section class="set-sec"><div><h2 class="h2">' + esc(t) + '</h2><p class="text">' + esc(d) + '</p></div><div>' + ctl + '</div></section>'; }
    return '<form id="acct-form" novalidate><h1 class="h1" data-testid="page-title">계정 설정</h1><hr class="hr sp-sm">' +
      sec('이름', '관리자와 다른 연구원에게 보이는 이름입니다.', UI.input('ac-name', a.name, { attrs: { 'aria-label': '이름', 'data-input': 'ac-clear' } }) + '<div class="field-err" id="ac-name-err"></div>') + '<hr class="hr soft sp">' +
      sec('소속', '등록한 묶음의 출처 기록에 함께 남습니다.', UI.input('ac-org', a.org, { attrs: { 'aria-label': '소속' } })) + '<hr class="hr soft sp">' +
      sec('이메일 알림', '받을 알림을 고르세요.', UI.input('ac-email', a.email, { attrs: { 'aria-label': '이메일', type: 'email' } }) + '<div class="mt-2">' + UI.checkbox('ac-n1', a.nReflected, '내 묶음이 학습에 반영되면') + UI.checkbox('ac-n2', a.nResult, '영상별 결과가 준비되면') + UI.checkbox('ac-n3', a.nWeekly, '주간 요약(월요일 09:00)') + '</div>') + '<hr class="hr soft sp">' +
      sec('비밀번호 변경', '8자 이상, 영문·숫자를 함께 쓰세요.', '<label class="label" for="ac-pw1">현재 비밀번호</label>' + UI.input('ac-pw1', '', { attrs: { type: 'password', autocomplete: 'current-password' } }) + '<label class="label mt-4" for="ac-pw2">새 비밀번호</label>' + UI.input('ac-pw2', '', { attrs: { type: 'password', autocomplete: 'new-password', 'data-input': 'ac-clear' } }) + '<div class="field-err" id="ac-pw-err"></div>') +
      '<hr class="hr soft sp"><div class="set-actions"><button type="button" class="btn plain" data-act="acct-reset">되돌리기</button><button type="submit" class="btn primary">저장</button></div></form>';
  }
  function accountAfter(view) {
    view.querySelector('#acct-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = D.getElementById('ac-name').value.trim(), pw1 = D.getElementById('ac-pw1').value, pw2 = D.getElementById('ac-pw2').value, bad = false;
      if (!name) { D.getElementById('ac-name-err').textContent = '이름을 입력하세요.'; bad = true; }
      if (pw2 && (pw2.length < 8 || !/[0-9]/.test(pw2) || !/[a-zA-Z]/.test(pw2))) { D.getElementById('ac-pw-err').textContent = '새 비밀번호는 8자 이상, 영문·숫자를 함께 써야 합니다.'; bad = true; }
      if (pw2 && !pw1) { D.getElementById('ac-pw-err').textContent = '현재 비밀번호를 입력하세요.'; bad = true; }
      if (bad) return;
      Store.set('account', { name: name, org: D.getElementById('ac-org').value.trim(), email: D.getElementById('ac-email').value.trim(), nReflected: D.getElementById('ac-n1').checked, nResult: D.getElementById('ac-n2').checked, nWeekly: D.getElementById('ac-n3').checked });
      UI.toast(pw2 ? '계정 정보와 비밀번호를 저장했습니다.' : '계정 정보를 저장했습니다.');
      App.render();
    });
  }
  App.inputs['ac-clear'] = function () { var a = D.getElementById('ac-name-err'), b = D.getElementById('ac-pw-err'); if (a) a.textContent = ''; if (b) b.textContent = ''; };
  App.actions['acct-reset'] = function () { App.render(); UI.toast('저장하지 않은 변경을 되돌렸습니다.'); };

  /* ================= 영상 등록 (다안 D1) ================= */
  var UP = null;
  function upReset() { passOpen = false; UP = { sample: null, files: [], name: '', period: '', memo: '', phase: 'idle', nameErr: '', fileErr: '', done: null, timer: null }; }
  upReset();
  function validFiles() { return UP.files.filter(function (f) { return f.ok; }); }
  function pickSample(key) {
    var s = AG.SAMPLES[key]; UP.sample = key; UP.fileErr = '';
    UP.files = s.files.map(function (f) { return Object.assign({}, f); });
    if (!UP.period) UP.period = key === 'normal' ? '2026.12.01~12.12' : '2026.12.08~12.12';
  }
  function readFiles(list, done) {
    var arr = Array.prototype.slice.call(list).slice(0, 200), seen = {}, out = [], left = arr.length;
    UP.sample = null; UP.fileErr = '';
    if (!left) return done();
    arr.forEach(function (f, i) {
      var key = f.name + ':' + f.size, rec = { file: f.name, img: null, ok: true, i: i };
      out[i] = rec;
      if (!/\.png$/i.test(f.name) || (f.type && f.type !== 'image/png')) { rec.ok = false; rec.reason = 'PNG 아님'; return fin(); }
      if (seen[key]) { rec.ok = false; rec.reason = '중복(같은 파일 이름·크기)'; return fin(); }
      seen[key] = 1;
      var url = URL.createObjectURL(f), im = new Image();
      im.onload = function () {
        rec.w = im.naturalWidth; rec.h = im.naturalHeight;
        if (Math.min(rec.w, rec.h) < 512) { rec.ok = false; rec.reason = '해상도 부족(짧은 변 512px 미만)'; }
        try { var c = D.createElement('canvas'), s = 200, r = Math.min(s / rec.w, s / rec.h); c.width = Math.round(rec.w * r); c.height = Math.round(rec.h * r); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); rec.thumb = c.toDataURL('image/jpeg', 0.8); } catch (e) { }
        URL.revokeObjectURL(url); fin();
      };
      im.onerror = function () { rec.ok = false; rec.reason = '열 수 없는 파일'; URL.revokeObjectURL(url); fin(); };
      im.src = url;
    });
    function fin() { if (--left === 0) { UP.files = out; done(); } }
  }
  function fileThumb(f) { return f.thumb || (f.img ? UI.img(f.img) : null); }
  function valTable(fs) {
    return UI.table([
      { label: '파일', m: 'main', html: function (f) { var t = fileThumb(f); return '<span class="with-thumb">' + (t ? '<img class="thumb40" src="' + t + '" alt="">' : '<span class="thumb40" style="display:grid;place-items:center;background:var(--page);color:var(--muted)">' + icon('document', 'ico-16') + '</span>') + esc(f.file) + '</span>'; } },
      { label: '해상도', cls: 'mu nw', html: function (f) { return f.w ? f.w + '×' + f.h : '—'; } },
      { label: '결과', cls: 'r', html: function (f) { return f.ok ? chip('통과', 'ok', 'check') : chip('제외 · ' + f.reason, 'bad', 'cross-small'); } }
    ], fs, { testid: 'validate-table', line2: function (f) { return (f.ok ? chip('통과', 'ok', 'check') : chip('제외 · ' + f.reason, 'bad', 'cross-small')) + (f.w ? ' <span>' + f.w + '×' + f.h + '</span>' : ''); } });
  }
  /* 검증 결과: 제외 행을 먼저, 통과는 썸네일 띠로 접어 둔다(펼치면 표) */
  var passOpen = false;
  function validation() {
    if (!UP.files.length) return '<p class="text mt-4">파일을 고르거나 샘플 묶음을 누르면 파일별 검증 결과가 나옵니다.</p>';
    var bad = UP.files.filter(function (f) { return !f.ok; }), ok = validFiles();
    return (bad.length ? '<h3 class="label mt-6">제외 ' + bad.length + '개 <span class="muted" style="font-weight:400">— 이 파일 없이 등록됩니다</span></h3>' + valTable(bad) : '') +
      '<div class="row-between mt-6"><h3 class="label">통과 ' + ok.length + '개</h3><button type="button" class="btn plain" data-act="pass-toggle" aria-expanded="' + passOpen + '">' + icon(passOpen ? 'angle-small-up' : 'angle-small-down') + (passOpen ? '목록 접기' : '목록 펼치기') + '</button></div>' +
      (passOpen ? valTable(ok) : '<div class="mt-2" style="display:flex;flex-wrap:wrap;gap:4px">' + ok.map(function (f) { var t = fileThumb(f); return t ? '<img class="thumb40" src="' + t + '" alt="' + esc(f.file) + '" title="' + esc(f.file) + '">' : ''; }).join('') + '</div>');
  }
  App.actions['pass-toggle'] = function () { passOpen = !passOpen; App.render({ live: true }); var b = D.querySelector('[data-act=pass-toggle]'); if (b) b.focus(); };
  function valSummary() { var ok = validFiles().length, n = UP.files.length; return n ? '파일 ' + n + '개 중 <b>' + ok + '개 통과</b>' + (n - ok ? ' · ' + (n - ok) + '개 제외(제외한 파일 없이 등록됩니다)' : '') : '아직 고른 파일이 없습니다.'; }
  function dropZone(small) {
    return '<label class="drop" id="drop"' + (small ? ' style="min-height:96px;padding:16px"' : '') + '>' + icon('cloud-upload-alt') + '<b style="font-weight:600">PNG 파일을 여기에 놓거나 눌러서 고르세요</b><span class="small muted">안저 PNG만 · 한 번에 최대 200장 · 짧은 변 512px 이상</span>' +
      '<input type="file" id="up-file" accept="image/png" multiple aria-label="PNG 파일 고르기"></label>';
  }
  function sampleBtn(key) {
    var s = AG.SAMPLES[key], imgs = s.files.filter(function (f) { return f.img; }).slice(0, 3);
    return '<button type="button" class="sample" data-act="up-sample" data-k="' + key + '" aria-pressed="' + (UP.sample === key) + '"' + (key === 'normal' ? ' data-testid="sample-batch-normal"' : ' data-testid="sample-batch-lowq"') + '>' +
      '<span class="stack">' + imgs.map(function (f) { return '<img src="' + UI.img(f.img) + '" alt="">'; }).join('') + '</span>' +
      '<span class="grow"><b>' + esc(s.label) + '</b><small>' + esc(s.desc) + '</small></span><span class="tick">' + icon('check') + '</span></button>';
  }
  function nameField() {
    return '<div class="field"><label class="label" for="up-name">묶음 이름</label>' + UI.input('up-name', UP.name, { err: !!UP.nameErr, attrs: { 'data-testid': 'batch-name', 'data-input': 'up-name', placeholder: '예: 외래 12월 2주차', 'aria-describedby': 'up-name-err', 'aria-invalid': UP.nameErr ? 'true' : null } }) + '<div class="field-err" id="up-name-err">' + esc(UP.nameErr) + '</div></div>';
  }
  function sourceField() { return '<div class="field"><label class="sr" for="up-src">출처</label>' + UI.select('up-src', [['hdc', '병원 데이터 센터 (PNG 파일)']], 'hdc') + '<p class="help mt-1">촬영 장비와 직접 연동하지 않습니다.</p></div>'; }
  function periodField() { return '<div class="field"><label class="sr" for="up-period">촬영 기간</label>' + UI.input('up-period', UP.period, { attrs: { 'data-input': 'up-period', placeholder: '2026.12.01~12.12' } }) + '</div>'; }
  function memoField() { return '<div class="field"><label class="label" for="up-memo">메모 <span class="muted" style="font-weight:400">(선택)</span></label><textarea class="ta" id="up-memo" data-input="up-memo" rows="3" placeholder="판독·학습 담당자에게 남길 내용">' + esc(UP.memo) + '</textarea></div>'; }
  function submitRow() {
    var busy = UP.phase === 'uploading';
    return '<div class="mt-8">' + (busy ? '<div class="progress" role="progressbar" aria-label="업로드 진행" aria-valuemin="0" aria-valuemax="100"><i id="up-bar"></i></div><p class="small muted mt-2" aria-live="polite">' + validFiles().length + '장 올리는 중…</p>' : '') +
      '<div class="set-actions mt-4">' + (busy ? '<button type="button" class="btn" data-act="up-cancel">취소</button>' : '<a class="btn plain" href="#/batches">취소</a>') +
      '<button type="button" class="btn primary" data-act="up-submit" data-testid="register-submit"' + (busy ? ' disabled' : '') + '>' + icon('cloud-upload-alt') + '등록</button></div>' +
      (UP.fileErr ? '<p class="field-err" role="alert">' + esc(UP.fileErr) + '</p>' : '') + '</div>';
  }
  function doneView() {
    var d = UP.done;
    return '<h1 class="h1" data-testid="page-title">영상 등록</h1>' +
      '<div class="done-box mt-6" data-testid="register-done" role="status"><div class="row" style="gap:12px">' + chip('등록 완료', 'ok', 'check') + '<b style="font-size:16px">' + d.count + '장 등록됨 · 학습 대기열에 추가</b></div>' +
      '<p class="text mt-2">묶음 ' + esc(d.id) + ' ‘' + esc(d.name) + '’' + (d.excluded ? ' · ' + d.excluded + '개 제외' : '') + '. 새 영상이 ' + d.trigger + '장 이상 모여 자동 학습이 시작됩니다 — 수집·검증 → 전처리 → 학습 → 평가 → 배포 (실제 예상 약 1시간 40분).</p>' +
      '<div class="actions mt-6"><a class="btn primary" href="#/batches">영상 묶음에서 보기</a><a class="btn" href="#/batches/' + esc(d.id) + '">이 묶음 열기</a><button class="btn plain" data-act="up-again">다른 묶음 등록</button></div></div>';
  }
  /* 설정 화면 구성 — 896px, 왼쪽 라벨·설명 / 오른쪽 입력 (다안 D1 심사 결과) */
  function uploadForm() {
    function sec(t, d, ctl) { return '<section class="set-sec"><div><h2 class="h2">' + esc(t) + '</h2><p class="text">' + d + '</p></div><div>' + ctl + '</div></section>'; }
    return '<h1 class="h1" data-testid="page-title">영상 등록</h1><p class="text mt-1">병원 데이터 센터에서 받은 안저 PNG 묶음을 검증한 뒤 학습 대기열에 넣습니다.</p><hr class="hr sp-sm">' +
      sec('파일', '샘플 묶음을 고르거나 PNG 파일을 올리세요. 한 번에 최대 200장, 짧은 변 512px 이상.', '<div style="display:grid;gap:8px">' + sampleBtn('normal') + sampleBtn('lowq') + '</div><div class="mt-4">' + dropZone(true) + '</div>') + '<hr class="hr soft sp">' +
      sec('묶음 이름', '목록과 학습 기록에 표시됩니다.', nameField().replace('<label class="label" for="up-name">묶음 이름</label>', '<label class="sr" for="up-name">묶음 이름</label>')) + '<hr class="hr soft sp">' +
      sec('출처', '촬영 장비와 직접 연동하지 않고 병원 데이터 센터의 PNG 파일만 씁니다.', sourceField().replace('<p class="help mt-1">촬영 장비와 직접 연동하지 않습니다.</p>', '')) + '<hr class="hr soft sp">' +
      sec('촬영 기간', '결과를 볼 때 기간으로 묶음을 찾을 수 있습니다.', periodField()) + '<hr class="hr soft sp">' +
      sec('메모', '판독·학습 담당자에게 남길 내용(선택).', '<textarea class="ta" id="up-memo" aria-label="메모" data-input="up-memo" rows="3">' + esc(UP.memo) + '</textarea>') + '<hr class="hr soft sp">' +
      '<div class="row-between"><h2 class="h2">검증 결과</h2><p class="small muted" id="val-sum">' + valSummary() + '</p></div>' + validation() + submitRow();
  }
  function uploadScreen() { return UP.phase === 'done' ? doneView() : uploadForm(); }
  function uploadAfter(view) {
    var fi = view.querySelector('#up-file'), drop = view.querySelector('#drop');
    if (fi) fi.addEventListener('change', function () { readFiles(fi.files, function () { App.render({ live: true }); }); });
    if (drop) {
      ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
      ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function () { drop.classList.remove('over'); }); });
      drop.addEventListener('drop', function (e) { e.preventDefault(); readFiles(e.dataTransfer.files, function () { App.render({ live: true }); }); });
    }
    if (UP.phase === 'uploading') { var bar = view.querySelector('#up-bar'); if (bar) requestAnimationFrame(function () { requestAnimationFrame(function () { bar.style.width = '100%'; }); }); }
  }
  App.actions['up-sample'] = function (el) { pickSample(el.getAttribute('data-k')); App.render({ live: true }); };
  App.inputs['up-name'] = function (el) { UP.name = el.value; if (UP.nameErr) { UP.nameErr = ''; var e = D.getElementById('up-name-err'); if (e) e.textContent = ''; el.closest('.ctl').classList.remove('err'); el.removeAttribute('aria-invalid'); } };
  App.inputs['up-period'] = function (el) { UP.period = el.value; };
  App.inputs['up-memo'] = function (el) { UP.memo = el.value; };
  App.actions['up-again'] = function () { upReset(); App.render(); };
  App.actions['up-cancel'] = function () { clearTimeout(UP.timer); UP.phase = 'idle'; App.render({ live: true }); UI.toast('등록을 취소했습니다. 아무것도 올라가지 않았습니다.'); };
  App.actions['up-submit'] = function () {
    var nameEl = D.getElementById('up-name'); if (nameEl) UP.name = nameEl.value;
    UP.fileErr = ''; UP.nameErr = '';
    if (!validFiles().length) UP.fileErr = UP.files.length ? '통과한 파일이 없습니다. PNG 파일을 다시 고르세요.' : '파일을 고르거나 샘플 묶음을 누르세요.';
    if (!UP.name.trim()) UP.nameErr = '묶음 이름을 입력하세요.';
    if (UP.fileErr || UP.nameErr) { App.render({ live: true }); var f = D.getElementById(UP.nameErr ? 'up-name' : 'drop'); if (f) f.focus(); return; }
    UP.phase = 'uploading'; App.render({ live: true });
    UP.timer = setTimeout(function () {
      var ok = validFiles(), bs = Store.get('batches'), id = AG.nextBatchId(bs), act = AG.activeModel();
      var run = AG.startRun({ kind: UP.sample === 'lowq' ? 'lowq' : 'normal', trigger: '새 영상 ' + ok.length + '장 (묶음 ' + id + ')', batchId: id, count: ok.length });
      var b = { id: id, name: UP.name.trim(), count: ok.length, excluded: UP.files.length - ok.length, at: Date.now(), sim: true, runId: run.id, rep: ok[0].img || 'fundus-01', repThumb: ok[0].img ? null : ok[0].thumb, period: UP.period, memo: UP.memo, modelAt: act.v,
        images: ok.map(function (f) { return f.img ? { file: f.file, img: f.img } : { file: f.file, img: null, thumb: f.thumb }; }) };
      bs.unshift(b); Store.set('batches', bs);
      UP.phase = 'done'; UP.done = { id: id, name: b.name, count: ok.length, excluded: b.excluded, trigger: Store.get('settings').count };
      App.render();
    }, 1500);
  };

  /* ---------- 시작 ---------- */
  App.start({
    page: 'user', label: '연구원', home: '/home',
    user: { name: '한지수', initial: '한', role: '연구원', email: 'jisu.han@lab.example' },
    nav: [{ items: [
      { label: '홈', href: '/home', screen: 'home', icon: 'home' },
      { label: '영상 등록', href: '/upload', screen: 'upload', icon: 'cloud-upload-alt' },
      { label: '영상 묶음', href: '/batches', screen: 'batches', icon: 'layers' },
      { label: '모델 버전', href: '/models', screen: 'user-models', icon: 'cube' },
      { label: '계정 설정', href: '/account', screen: 'account', icon: 'user-gear' }
    ] }],
    shortcuts: function () { var b = batches().slice(0, 3); return { heading: '최근 등록 묶음', empty: '등록한 묶음이 없습니다', items: b.map(function (x) { return { href: '/batches/' + x.id, label: x.name, sub: x.id + ' · ' + (AG.BATCH_LABEL[x.st] || [''])[0] }; }) }; },
    help: [['홈', '내가 올린 영상 수, 학습 반영 수, 지금 쓰는 모델 버전'], ['영상 등록', 'PNG 묶음을 올리면 파일별로 검증한 뒤 학습 대기열에 넣습니다'], ['영상 묶음', '묶음별 처리 상태와 영상별 결과, 판독 메모']],
    routes: [
      { pat: /^\/login$/, screen: 'login' },
      { pat: /^\/home$/, screen: 'home', title: '홈', render: home, live: true },
      { pat: /^\/upload$/, screen: 'upload', title: '영상 등록', render: uploadScreen, after: uploadAfter, narrow: function () { return UP.phase !== 'done'; } },
      { pat: /^\/batches$/, screen: 'batches', title: '영상 묶음', render: batchList, live: true },
      { pat: /^\/batches\/([^/]+)$/, screen: 'batch-detail', nav: 'batches', title: function (id) { return id; }, render: batchDetail, live: true },
      { pat: /^\/batches\/([^/]+)\/img\/(\d+)$/, screen: 'batch-detail', nav: 'batches', title: function (id) { return id; }, render: batchDetail, after: openImage },
      { pat: /^\/models$/, screen: 'user-models', title: '모델 버전', render: userModels, live: true },
      { pat: /^\/account$/, screen: 'account', title: '계정 설정', render: account, after: accountAfter, narrow: true }
    ]
  });
  W.addEventListener('hashchange', function () { if (location.hash !== '#/upload' && UP.phase === 'done') upReset(); });
})(window, document);
