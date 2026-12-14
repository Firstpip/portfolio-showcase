/* 안결 — 관리자(운영자) 화면 */
(function (W, D) {
  'use strict';
  var AG = W.AG, UI = W.UI, App = W.App, Store = AG.Store;
  var esc = UI.esc, icon = UI.icon, chip = UI.chip;

  var SEV = { incident: ['장애', 'bad', 'exclamation'], warn: ['경고', 'hold', 'triangle-warning'], info: ['정보', 'wait', 'info'] };
  var DEV = { online: ['정상', 'ok'], offline: ['끊김', 'bad'], pending: ['연결 대기', 'wait'], syncing: ['동기화 중', 'run'] };
  var MST = { active: ['운영 중', 'ok'], standby: ['대기 · 롤백 가능', 'wait'], archived: ['보관', 'wait'], rolledback: ['롤백됨', 'hold'] };
  var ROLE = { admin: '관리자', researcher: '연구원', viewer: '열람자' };
  function runs() { return Store.get('runs'); }
  function findRun(id) { return runs().filter(function (r) { return r.id === id; })[0]; }
  function latestRun() { return runs().filter(function (r) { return r.kind !== 'rollback'; })[0]; }
  function runChip(r) { var s = AG.runStatus(r); return chip(s.label, s.cls); }
  function envLabel(env) { return (env || Store.get('settings').env) === 'cloud' ? '클라우드(가상 서버 1대) + 엣지 장비' : '연구실 서버(온프레미스) + 엣지 장비'; }
  function openIncidents() { return Store.get('alerts').filter(function (a) { return a.status !== 'resolved' && a.sev !== 'info'; }); }
  function stIcon(st) {
    var m = { done: ['st-done', 'check'], fail: ['st-fail', 'cross-small'], hold: ['st-hold', 'exclamation'], active: ['st-active', ''], wait: ['st-wait', ''], skip: ['st-wait', ''], approve: ['st-hold', 'hourglass-end'] }[st] || ['st-wait', ''];
    return '<span class="st-ico ' + m[0] + '">' + (m[1] ? icon(m[1]) : '') + '</span>';
  }
  function curIdx(stages) { for (var i = 0; i < stages.length; i++) if (/active|fail|hold|approve/.test(stages[i].st)) return i; return stages.length - 1; }
  function stageLog(r, s) {
    var m = r.metrics || {}, p = r.prev || {};
    if (s.st === 'fail') return r.failMsg || '실패';
    if (s.st === 'hold') return r.failMsg || ('AUC ' + AG.n3(m.auc) + ' — 운영 버전 ' + p.v + '(' + AG.n3(p.auc) + ')보다 낮음 · 배포 보류');
    if (s.st === 'wait' || s.st === 'skip') return '—';
    var b = r.batchId ? (Store.get('batches').filter(function (x) { return x.id === r.batchId; })[0]) : null;
    var n = b ? b.count : (r.count || 0);
    return [
      'PNG ' + (n || '전체') + (n ? '장' : '') + ' 확인' + (b && b.excluded ? ' · 제외 ' + b.excluded + '개' : '') + ' · 체크섬 일치',
      '512×512 크기 맞춤 · 색 정규화 · 학습/검증 80:20 분할',
      s.st === 'active' ? '에폭 ' + Math.max(1, Math.floor((s.pct || 0) * (r.epochs || 24))) + '/' + (r.epochs || 24) + ' 진행 중' : '에폭 ' + (r.epochs || 24) + '/' + (r.epochs || 24) + ' · 검증 손실 0.226',
      s.st === 'active' ? '검증 세트 평가 중' : 'AUC ' + AG.n3(m.auc) + ' (' + (p.v || '이전') + ' ' + AG.n3(p.auc) + ') · 민감도 ' + AG.n3(m.sens) + ' · 기준 통과',
      s.st === 'approve' ? '설정이 ‘승인 후 배포’ — [배포 승인]을 기다림' : s.st === 'active' ? '모델 등록·엣지 장비 동기화 중' : '모델 등록 ' + (r.version || '') + ' · 연결된 엣지 장비 동기화'
    ][s.i];
  }

  /* ================= 단계 띠(다안 D2 심사 결과: 한 문장 + 5칸 가는 막대) ================= */
  function tOf(s) { return s.at ? (s.sim ? AG.fmtTimeS(s.at) : AG.fmtTime(s.at)) : ''; }
  function stText(s) {
    switch (s.st) {
      case 'done': return '완료 · ' + tOf(s) + ' · ' + s.dur;
      case 'active': return '진행 중 · ' + tOf(s) + ' 시작 · 실제 예상 ' + (s.real || '');
      case 'fail': return '실패 · ' + tOf(s);
      case 'hold': return '기준 미달 · ' + tOf(s);
      case 'approve': return '배포 승인 대기';
      case 'skip': return '건너뜀';
      default: return '대기';
    }
  }
  function headline(r, st) {
    var ci = curIdx(st), s = st[ci];
    if (st.every(function (x) { return x.st === 'done'; })) {
      var rb = runs()[0];
      if (rb && rb.kind === 'rollback' && rb.startedAt >= r.startedAt) return '모든 단계 완료 — ' + (r.version || '') + ' 배포 후 ' + rb.version + '(으)로 ' + (/^롤백/.test(rb.trigger) ? '롤백' : '전환');
      return '모든 단계 완료 — ' + (r.version || '') + ' 배포됨';
    }
    if (s.st === 'fail') return s.name + ' 단계에서 실패';
    if (s.st === 'hold') return '평가 기준 미달 — 배포 보류';
    if (s.st === 'approve') return '평가 통과 — 배포 승인 대기';
    return '지금 ' + s.name + ' 단계 (' + (ci + 1) + '/5)';
  }
  function stripView(r, st) {
    var ci = curIdx(st);
    return '<div data-testid="stage-strip" class="strip mt-4">' + st.map(function (x, i) {
      var bg = x.st === 'done' ? 'var(--ink-90)' : x.st === 'active' ? 'var(--run-fg)' : x.st === 'fail' ? 'var(--bad-fg)' : x.st === 'hold' || x.st === 'approve' ? 'var(--hold-fg)' : 'rgba(9,9,11,.1)';
      return '<div class="strip-cell"' + (i === ci ? ' data-current="true" aria-current="step"' : '') + '><span class="strip-bar" style="background:' + bg + '"></span>' +
        '<span class="row" style="gap:8px;margin-top:12px">' + stIcon(x.st) + '<b style="font-weight:' + (i === ci ? 600 : 500) + '">' + esc(x.name) + '</b></span>' +
        '<span class="small muted" style="display:block;margin-top:4px;padding-left:28px">' + esc(stText(x)) + '</span></div>';
    }).join('') + '</div>';
  }
  /* 실행 상세 단계 표 */
  function stageTable(r, st) {
    var LBL = { done: ['완료', 'ok'], active: ['진행 중', 'run'], wait: ['대기', 'wait'], fail: ['실패', 'bad'], hold: ['기준 미달', 'hold'], approve: ['승인 대기', 'hold'], skip: ['건너뜀', 'wait'] };
    return UI.table([
      { label: '단계', m: 'main', html: function (s) { return '<span class="row" style="gap:8px">' + stIcon(s.st) + (s.i + 1) + '. ' + esc(s.name) + '</span>'; } },
      { label: '상태', m: 'status', html: function (s) { var l = LBL[s.st]; return chip(l[0], l[1]); } },
      { label: '시작', cls: 'mu nw', html: function (s) { return s.at ? tOf(s) : '—'; } },
      { label: '소요', cls: 'nw', html: function (s) { return esc(s.dur || (s.st === 'active' ? '진행 중' : '—')); } },
      { label: '로그 요약', html: function (s) { return esc(stageLog(r, s)); } }
    ], st, { testid: 'stage-table', line2: function (s) { return esc(stText(s)) + ' · ' + esc(stageLog(r, s)); } });
  }
  function failNotice(r, st) {
    var f = st.filter(function (s) { return s.st === 'fail' || s.st === 'hold'; })[0];
    return f ? '<p class="notice mt-4" data-testid="fail-line">' + icon('exclamation') + '<span>' + esc(f.name) + ': ' + esc(stageLog(r, f)) + '</span><button class="btn" data-act="rerun" data-id="' + r.id + '">' + icon('refresh') + '재시도</button></p>' : '';
  }

  /* ================= 대시보드 ================= */
  var dashPeriod = '7';
  function dashboard() {
    var act = AG.activeModel(), r = latestRun(), st = AG.stagesOf(r), now = Date.now();
    var models = Store.get('models'), prev = models.filter(function (m) { return m.v !== act.v && m.deployedAt < act.deployedAt && m.status !== 'rolledback'; }).sort(function (a, b) { return b.deployedAt - a.deployedAt; })[0];
    var inc = openIncidents();
    var days = +dashPeriod, bs = Store.get('batches').filter(function (b) { return b.at >= now - days * 86400000; });
    var processed = { '7': 1284, '30': 5326, '90': 15870 }[dashPeriod] + bs.reduce(function (a, b) { return a + b.count; }, 0);
    var prevProc = { '7': 1197, '30': 5410, '90': 14932 }[dashPeriod];
    var pd = Math.round((processed - prevProc) / prevProc * 1000) / 10;
    var ser = AG.series('auc', 30);
    var stage = r ? AG.currentStage(r) : null, fail = st.filter(function (s) { return s.st === 'fail' || s.st === 'hold'; })[0];
    return '<div class="row-between"><h1 class="h1" data-testid="page-title">파이프라인 현황</h1><span class="loc">실행 위치: ' + esc(envLabel()) + '</span></div>' +
      (inc.length ? '<p class="notice" data-testid="incident-line">' + icon('exclamation') + '<span>미처리 ' + inc.length + '건 — ' + esc(inc[0].title) + ' <a class="link" href="#/alerts/' + inc[0].id + '">처리하기</a></span></p>' : '<p class="notice ok">' + icon('check-circle') + '<span>미처리 장애 없음</span></p>') +
      '<div class="row-between mt-8"><h2 class="h2">' + esc(headline(r, st)) + ' <span class="muted" style="font-weight:400">· <a class="link in" href="#/runs/' + r.id + '">실행 ' + r.id + '</a><span class="hide-m"> · ' + esc(r.trigger) + '</span></span></h2>' +
      (r.result === 'awaiting' ? '<button class="btn primary" data-act="approve" data-id="' + r.id + '">배포 승인</button>' : '') + '</div>' +
      stripView(r, st) + failNotice(r, st) +
      '<div class="row-between mt-12"><h2 class="h2">운영 지표</h2>' + UI.select('dash-period', [['7', '최근 7일'], ['30', '최근 30일'], ['90', '최근 90일']], dashPeriod, { inline: true, attrs: { 'data-change': 'dash-period', 'aria-label': '기간' } }) + '</div>' +
      '<div class="kpis">' +
      UI.kpi('운영 모델 버전', '<span data-testid="active-version" data-version="' + esc(act.v) + '">' + esc(act.v) + '</span>', '<span>' + AG.fmt(act.deployedAt) + ' 배포</span>') +
      UI.kpi('AUC', AG.n3(act.auc), prev ? chip(AG.delta(act.auc, prev.auc), act.auc >= prev.auc ? 'ok' : 'bad') + '<span>' + esc(prev.v) + ' 대비</span>' : '') +
      UI.kpi('처리 영상', AG.comma(processed) + '장', chip((pd >= 0 ? '+' : '−') + Math.abs(pd) + '%', pd >= 0 ? 'ok' : 'bad') + '<span>이전 ' + days + '일 대비</span>') +
      UI.kpi('미처리 장애', inc.length + '건', inc.length ? chip(inc.filter(function (a) { return a.sev === 'incident'; }).length + '건 장애', 'bad') + '<span>경고 ' + inc.filter(function (a) { return a.sev === 'warn'; }).length + '건</span>' : chip('정상', 'ok')) +
      '</div>' +
      '<div class="row-between mt-12"><h2 class="h2">AUC 추이 · 최근 30일</h2><div class="legend"><span><i></i>운영 버전</span><span><i class="prev"></i>이전 버전</span><span><i class="base"></i>기준 0.900</span></div></div>' +
      '<div class="mt-4">' + UI.chart({ h: 160, cur: ser.cur, prev: ser.prev, base: ser.base, baseLabel: '기준', marks: ser.marks, dates: ser.dates, xLabels: UI.dateLabels(ser.dates, 4), aria: '최근 30일 AUC 추이' }) + '</div>' +
      '<div class="row-between mt-12"><h2 class="h2">최근 파이프라인 실행</h2><a class="link small" href="#/runs">전체 보기</a></div>' + runTable(runs().slice(0, 5));
  }
  App.changes['dash-period'] = function (el) { dashPeriod = el.value; App.render({ live: true }); };

  function mini(r) {
    if (r.kind === 'rollback') return '<span class="muted">—</span>';
    var st = AG.stagesOf(r), c = AG.currentStage(r);
    var label = r.result === 'deployed' ? '배포 완료' : r.result === 'failed' ? c.name + ' 실패' : r.result === 'held' ? '평가 · 보류' : r.result === 'awaiting' ? '배포 승인 대기' : c ? c.name + ' · ' + (c.i + 1) + '/5' : '대기';
    return '<span class="row" style="gap:10px"><span class="mini" aria-hidden="true">' + st.map(function (s) { return '<i class="' + ({ done: 'd', active: 'a', fail: 'f', hold: 'h', approve: 'h' }[s.st] || '') + '"></i>'; }).join('') + '</span><span>' + esc(label) + '</span></span>';
  }
  function runTable(list) {
    return UI.table([
      { label: '실행 번호', cls: 'nw', html: function (r) { return esc(r.id); } },
      { label: '트리거', m: 'main', html: function (r) { return esc(r.trigger); } },
      { label: '시작', cls: 'mu nw', html: function (r) { return AG.fmt(r.startedAt); } },
      { label: '소요', cls: 'nw', html: function (r) { return esc(AG.runDuration(r).replace(/ \(.*\)/, '')); } },
      { label: '현재 단계', cls: 'nw', html: mini },
      { label: '결과', m: 'status', cls: 'r', html: runChip }
    ], list.map(function (r) { r.href = r.kind === 'rollback' ? '#/models' : '#/runs/' + r.id; r.label = '실행 ' + r.id + ' 열기'; r.attrs = { 'data-run': r.id }; return r; }), {
      line2: function (r) { return esc(r.id) + ' · ' + AG.fmt(r.startedAt) + ' · ' + (r.version ? esc(r.version) : AG.runStatus(r).label); }
    });
  }

  /* ================= 파이프라인 실행 ================= */
  function runList() {
    return '<div class="row-between"><h1 class="h1" data-testid="page-title">파이프라인 실행</h1><button class="btn primary" data-act="run-now" data-testid="primary-action">' + icon('play') + '지금 실행</button></div>' +
      '<p class="text mt-2">새 영상이 ' + Store.get('settings').count + '장 이상 모이면 자동으로 실행됩니다. 단계: 수집·검증 → 전처리 → 학습 → 평가 → 배포.</p>' +
      runTable(runs());
  }
  App.actions['run-now'] = function () {
    UI.dialog({ title: '지금 실행할까요?', desc: '누적된 학습 데이터 전체로 다시 학습합니다. 평가 기준을 넘으면 설정에 따라 자동 배포됩니다. (실제 예상 약 1시간 40분)', actions: [{ label: '취소', value: 'cancel', autofocus: true }, { label: '실행', value: 'ok', cls: 'primary' }] })
      .then(function (res) { if (res.value !== 'ok') return; var r = AG.startRun({ kind: 'manual', trigger: '수동 실행 — 전체 데이터 재학습' }); UI.toast('실행 ' + r.id + '을 시작했습니다.'); location.hash = '#/runs/' + r.id; });
  };
  App.actions.rerun = function (el) {
    var src = findRun(el.getAttribute('data-id'));
    var r = AG.startRun({ kind: 'manual', trigger: '재실행 (' + (src ? src.id : '') + ')' + (src && src.batchId ? ' · 묶음 ' + src.batchId : ''), batchId: null });
    UI.toast('실행 ' + r.id + '을 시작했습니다.'); location.hash = '#/runs/' + r.id;
  };
  App.actions.approve = function (el) { AG.approveRun(el.getAttribute('data-id')); UI.toast('배포를 승인했습니다. 배포 단계를 시작합니다.'); App.render({ live: true }); };

  function runDetail(id) {
    var r = findRun(id);
    if (!r || r.kind === 'rollback') return '<a class="back" href="#/runs">' + icon('angle-small-left', 'ico-16') + '파이프라인 실행</a><h1 class="h1 mt-4" data-testid="page-title">실행을 찾을 수 없습니다</h1>';
    var st = AG.stagesOf(r), m = r.metrics, p = r.prev, evalDone = st[3] && /done|hold/.test(st[3].st);
    var minSens = parseFloat(Store.get('settings').minSens);
    var pass = m && m.auc >= p.auc && m.sens >= minSens;
    var lc = r.epochs ? AG.lossCurve(r) : null, trainDone = st[2] && st[2].st === 'done';
    var verdict = !evalDone ? '<span class="muted">평가 전</span>' : pass ? chip('기준 통과', 'ok', 'check') + ' AUC가 운영 버전 이상, 민감도 ' + minSens.toFixed(2) + ' 이상' : chip('기준 미달', 'hold', 'exclamation') + ' 운영 버전 ' + esc(p.v) + ' 유지';
    return '<a class="back" href="#/runs">' + icon('angle-small-left', 'ico-16') + '파이프라인 실행</a>' +
      '<div class="detail-head mt-4"><h1 class="h1" data-testid="page-title">실행 ' + esc(r.id) + '</h1>' + runChip(r) + '</div>' +
      '<div class="meta-row"><div class="meta"><span>' + icon('layers') + esc(r.trigger) + '</span><span>' + icon('time-past') + AG.fmt(r.startedAt) + '</span><span>' + icon('hourglass-end') + esc(AG.runDuration(r)) + '</span></div>' +
      '<div class="actions"><button class="btn" data-act="rerun" data-id="' + r.id + '">' + icon('refresh') + '다시 실행</button>' +
      (r.result === 'awaiting' ? '<button class="btn primary" data-act="approve" data-id="' + r.id + '">배포 승인</button>' : r.result === 'deployed' ? '<a class="btn primary" href="#/models/' + esc(r.version) + '">' + esc(r.version) + ' 보기</a>' : '') + '</div></div>' +
      failNotice(r, st) + '<h2 class="h2 mt-12">단계</h2>' + stageTable(r, st) +
      '<h2 class="h2 mt-12">평가 결과</h2><hr class="hr mt-4">' +
      (m ? UI.dl([
        ['AUC', evalDone ? '<b>' + AG.n3(m.auc) + '</b> <span class="muted">' + esc(p.v) + ' ' + AG.n3(p.auc) + '</span> ' + chip(AG.delta(m.auc, p.auc), m.auc >= p.auc ? 'ok' : 'bad') : '—'],
        ['민감도', evalDone ? '<b>' + AG.n3(m.sens) + '</b> <span class="muted">' + esc(p.v) + ' ' + AG.n3(p.sens) + ' · 기준 ' + minSens.toFixed(2) + '</span> ' + chip(AG.delta(m.sens, p.sens), m.sens >= p.sens ? 'ok' : 'bad') : '—'],
        ['특이도', evalDone ? '<b>' + AG.n3(m.spec) + '</b> <span class="muted">' + esc(p.v) + ' ' + AG.n3(p.spec) + '</span> ' + chip(AG.delta(m.spec, p.spec), m.spec >= p.spec ? 'ok' : 'bad') : '—'],
        ['배포 판정', verdict],
        ['배포 결과', r.result === 'deployed' ? chip('배포됨', 'ok') + ' ' + esc(r.version) + ' 운영 중 전환 · ' + AG.fmt(r.doneAt || r.startedAt) : r.result === 'held' ? chip('배포 보류', 'hold') : r.result === 'awaiting' ? chip('승인 대기', 'wait') + ' [배포 승인]을 누르면 배포합니다' : r.result === 'failed' ? chip('실패', 'bad') : '<span class="muted">진행 중</span>']
      ]) : UI.dl([['평가', '<span class="muted">' + esc(r.failMsg || '평가 전 실패') + '</span>']])) +
      '<h2 class="h2 mt-12">학습 정보</h2><hr class="hr mt-4">' +
      UI.dl([
        ['학습 데이터', r.batchId ? '누적 학습 데이터 + 묶음 ' + esc(r.batchId) : '누적 학습 데이터 전체'],
        ['에폭', r.epochs ? r.epochs + '회 · 배치 32 · 학습률 0.0003' : '—'],
        ['실행 환경', esc(envLabel(r.env || 'onprem'))],
        ['손실 곡선', lc && (trainDone || !r.sim) ? '<div class="legend"><span><i></i>검증 손실</span><span><i class="prev"></i>학습 손실</span></div>' + UI.chart({ h: 140, cur: lc.va, prev: lc.tr, fmtY: function (v) { return v.toFixed(2); }, xLabels: [[0, '에폭 1'], [lc.va.length - 1, '에폭 ' + lc.va.length]], aria: '학습·검증 손실 곡선' }) : '<span class="muted">' + (r.epochs ? '학습이 끝나면 표시됩니다' : '학습 전 실패') + '</span>']
      ]);
  }

  /* ================= 모델 버전 ================= */
  var mSearch = '', mSort = 'new';
  function modelBox(v) { return '<div class="media-box"><div style="text-align:center">' + icon('cube') + '<div class="vtag">' + esc(v) + '</div></div></div>'; }
  function rollbackTarget(models) { return models.filter(function (m) { return m.status === 'standby'; }).sort(function (a, b) { return b.deployedAt - a.deployedAt; })[0]; }
  function modelList() {
    var models = Store.get('models');
    var list = models.filter(function (m) { return !mSearch || m.v.indexOf(mSearch) >= 0; }).sort(function (a, b) { return mSort === 'auc' ? b.auc - a.auc : b.deployedAt - a.deployedAt; });
    return '<h1 class="h1" data-testid="page-title">모델 버전</h1>' +
      '<div class="row mt-4" style="flex-wrap:wrap"><span style="width:420px;max-width:100%">' + UI.input('m-search', mSearch, { lead: 'search', attrs: { placeholder: '버전 검색 (예: v1.8)', 'aria-label': '버전 검색', 'data-input': 'm-search', type: 'search' } }) + '</span>' +
      UI.select('m-sort', [['new', '최신 배포순'], ['auc', 'AUC 높은순']], mSort, { inline: true, attrs: { 'data-change': 'm-sort', 'aria-label': '정렬' } }) + '</div>' +
      (list.length ? '<ul class="rows">' + list.map(function (m) {
        var s = MST[m.status] || ['—', ''];
        return '<li><div class="item"><a class="stretch" href="#/models/' + esc(m.v) + '" aria-label="' + esc(m.v) + ' 상세"></a><div class="left">' + modelBox(m.v) +
          '<div><div class="title"' + (m.status === 'active' ? ' data-testid="active-version" data-version="' + esc(m.v) + '"' : '') + '>' + esc(m.v) + '</div><div class="sub">' + AG.fmt(m.deployedAt) + ' 배포 · 학습 데이터 ' + AG.comma(m.images) + '장 · 실행 ' + esc(m.runId) + '</div>' +
          '<div class="sub">AUC <b>' + AG.n3(m.auc) + '</b> · 민감도 <b>' + AG.n3(m.sens) + '</b> · 특이도 <b>' + AG.n3(m.spec) + '</b> · 지연 p95 <b>' + m.lat + 'ms</b></div></div></div>' +
          '<div class="right">' + chip(s[0], s[1]) + '<button class="icon-btn" data-act="m-more" data-v="' + esc(m.v) + '" aria-haspopup="menu" aria-label="' + esc(m.v) + ' 더 보기">' + icon('menu-dots-vertical', 'ico-16') + '</button></div></div></li>';
      }).join('') + '</ul>' : '<div class="empty mt-8"><b>‘' + esc(mSearch) + '’와 맞는 버전이 없습니다</b><div class="mt-4"><button class="btn" data-act="m-clear">검색어 지우기</button></div></div>');
  }
  App.inputs['m-search'] = function (el) { mSearch = el.value.trim(); App.render({ live: true }); };
  App.changes['m-sort'] = function (el) { mSort = el.value; App.render({ live: true }); };
  App.actions['m-clear'] = function () { mSearch = ''; App.render({ live: true }); };
  App.actions['m-more'] = function (el) {
    var v = el.getAttribute('data-v'), models = Store.get('models'), m = models.filter(function (x) { return x.v === v; })[0], tg = rollbackTarget(models);
    var h = '<a role="menuitem" href="#/models/' + esc(v) + '">' + icon('document') + '상세 보기</a>';
    if (m.status === 'active' && tg) h += '<button role="menuitem" data-act="rollback" data-v="' + esc(v) + '">' + icon('rotate-left') + tg.v + '(으)로 롤백</button>';
    if (m.status !== 'active') h += '<button role="menuitem" data-act="promote" data-v="' + esc(v) + '">' + icon('play') + '이 버전 배포</button>';
    UI.menu(el, h, 'right');
  };
  App.actions.rollback = function () {
    UI.closeMenu();
    var models = Store.get('models'), cur = AG.activeModel(models), tg = rollbackTarget(models);
    if (!tg) { UI.toast('되돌릴 이전 버전이 없습니다.'); return; }
    UI.dialog({ title: cur.v + ' 롤백', desc: '운영 버전을 <b>' + tg.v + '</b>(으)로 되돌립니다. 연결된 엣지 장비도 ' + tg.v + '(으)로 동기화되고, 실행 기록에 롤백 행이 남습니다.', actions: [{ label: '취소', value: 'cancel', autofocus: true }, { label: tg.v + '(으)로 되돌리기', value: 'ok', cls: 'danger', attrs: { 'data-testid': 'rollback-confirm' } }] })
      .then(function (r) { if (r.value !== 'ok') return; var x = AG.switchVersion(tg.v, 'rollback'); UI.toast('롤백 완료 — ' + x.from + ' → ' + x.to + ' 운영 중'); location.hash = '#/models'; App.render({ live: true }); });
  };
  App.actions.promote = function (el) {
    UI.closeMenu(); var v = el.getAttribute('data-v'), cur = AG.activeModel();
    UI.dialog({ title: v + ' 배포', desc: '운영 버전을 ' + cur.v + '에서 <b>' + v + '</b>(으)로 바꿉니다.', actions: [{ label: '취소', value: 'cancel', autofocus: true }, { label: '배포', value: 'ok', cls: 'primary' }] })
      .then(function (r) { if (r.value !== 'ok') return; AG.switchVersion(v, 'promote'); UI.toast(v + ' 운영 중'); App.render({ live: true }); });
  };
  function modelDetail(v) {
    var models = Store.get('models'), m = models.filter(function (x) { return x.v === v; })[0];
    if (!m) return '<a class="back" href="#/models">' + icon('angle-small-left', 'ico-16') + '모델 버전</a><h1 class="h1 mt-4" data-testid="page-title">버전을 찾을 수 없습니다</h1>';
    var sorted = models.slice().sort(function (a, b) { return a.deployedAt - b.deployedAt; }), prev = sorted[sorted.indexOf(m) - 1], tg = rollbackTarget(models), s = MST[m.status];
    function ch(k) { return prev ? chip(AG.delta(m[k], prev[k]), m[k] >= prev[k] ? 'ok' : 'bad') + '<span>' + esc(prev.v) + ' 대비</span>' : '<span>첫 기록 버전</span>'; }
    var devs = Store.get('devices');
    return '<a class="back" href="#/models">' + icon('angle-small-left', 'ico-16') + '모델 버전</a>' +
      '<div class="media-head mt-4"><div class="left">' + modelBox(m.v) + '<div><div class="detail-head"><h1 class="h1" data-testid="page-title">' + esc(m.v) + '</h1>' + chip(s[0], s[1]) + '</div><p class="text mt-1">' + AG.fmt(m.deployedAt) + ' 배포 · 실행 ' + esc(m.runId) + ' · 학습 데이터 ' + AG.comma(m.images) + '장</p></div></div>' +
      '<div class="actions">' + (m.status === 'active' && tg ? '<button class="btn" data-act="rollback">' + icon('rotate-left') + tg.v + '(으)로 롤백</button>' : '') + (m.status !== 'active' ? '<button class="btn primary" data-act="promote" data-v="' + esc(m.v) + '">이 버전 배포</button>' : '<a class="btn primary" href="#/monitoring">성능 추이 보기</a>') + '</div></div>' +
      '<div class="kpis k3 mt-8">' + UI.kpi('AUC', AG.n3(m.auc), ch('auc')) + UI.kpi('민감도', AG.n3(m.sens), ch('sens')) + UI.kpi('특이도', AG.n3(m.spec), ch('spec')) + '</div>' +
      '<h2 class="h2 mt-12">학습 정보</h2><hr class="hr mt-4">' + UI.dl([['학습 실행', '<a class="link in" href="#/runs/' + esc(m.runId) + '">' + esc(m.runId) + '</a>'], ['새로 반영한 묶음', m.batches.length ? esc(m.batches.join(', ')) : '—'], ['추론 지연 p95', m.lat + 'ms (엣지 장비, GPU 없음)'], ['모델 형식', 'ONNX · 41.2MB']]) +
      '<h2 class="h2 mt-12">엣지 장비 배포 현황</h2>' +
      UI.table([
        { label: '장비', m: 'main', html: function (d) { return esc(d.name) + ' <span class="muted">' + esc(d.id) + '</span>'; } },
        { label: '위치', cls: 'mu', html: function (d) { return esc(d.place); } },
        { label: '설치 버전', html: function (d) { return esc(d.version) + (d.version === m.v ? '' : ' <span class="muted">(이 버전 아님)</span>'); } },
        { label: '연결', m: 'status', html: function (d) { var x = DEV[d.state]; return chip(x[0], x[1]); } }
      ], devs.map(function (d) { d.href = '#/devices/' + d.id; d.label = d.name + ' 열기'; return d; }), { line2: function (d) { return esc(d.place) + ' · ' + esc(d.version); } });
  }

  /* ================= 성능 모니터링(다안 D3 심사 결과: 네 지표 작은 그래프 2×2) ================= */
  var monP = '30';
  var SPAN = { auc: 0.04, sens: 0.04, spec: 0.04, lat: 160 };   /* 네 그래프 세로 폭을 같은 원칙으로 */
  function periodSeg() { return '<div class="seg" role="group" aria-label="기간">' + [['7', '7일'], ['30', '30일'], ['90', '90일']].map(function (p) { return '<button data-act="mon-p" data-v="' + p[0] + '" aria-pressed="' + (monP === p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div>'; }
  function smallChart(k) {
    var s = AG.series(k, +monP), M = AG.METRICS[k], h = W.innerWidth < 640 ? 112 : 150;
    return UI.chart({ h: h, cur: s.cur, prev: s.prev, base: s.base, baseLabel: '기준', marks: s.marks, dates: s.dates, span: SPAN[k], endLabels: ['운영', '이전'], fmtY: k === 'lat' ? function (v) { return Math.round(v) + 'ms'; } : null, xLabels: UI.dateLabels(s.dates, monP === '7' ? 4 : 4), aria: M.label + ' 최근 ' + monP + '일 추이' });
  }
  function verTable() {
    var models = Store.get('models').slice().sort(function (a, b) { return b.deployedAt - a.deployedAt; });
    return UI.table([
      { label: '버전', m: 'main', html: function (m) { return esc(m.v); } },
      { label: '배포', cls: 'mu nw', html: function (m) { return AG.fmtDate(m.deployedAt); } },
      { label: 'AUC', cls: 'r', html: function (m) { return AG.n3(m.auc); } },
      { label: '민감도', cls: 'r', html: function (m) { return AG.n3(m.sens); } },
      { label: '특이도', cls: 'r', html: function (m) { return AG.n3(m.spec); } },
      { label: '지연 p95', cls: 'r', html: function (m) { return m.lat + 'ms'; } },
      { label: '상태', m: 'status', html: function (m) { var s = MST[m.status]; return chip(s[0], s[1]); } }
    ], models.map(function (m) { m.href = '#/models/' + m.v; m.label = m.v + ' 상세'; return m; }), { line2: function (m) { return 'AUC ' + AG.n3(m.auc) + ' · 민감도 ' + AG.n3(m.sens) + ' · ' + m.lat + 'ms'; } });
  }
  function rules() {
    var s = Store.get('settings');
    return UI.dl([['AUC', '기준 0.900 아래로 3일 연속 → 경고'], ['민감도', '배포 기준 ' + esc(s.minSens) + ' 아래로 떨어지면 → 장애'], ['추론 지연 p95', '400ms 초과 1시간 지속 → 경고'], ['알림 받기', ['화면', s.ch.email ? '이메일' : null, s.ch.messenger ? '메신저' : null].filter(Boolean).join(' · ') + ' — <a class="link in" href="#/settings">설정에서 바꾸기</a>']]);
  }
  function monitoringView() {
    return '<div class="row-between"><h1 class="h1" data-testid="page-title">성능 모니터링</h1>' + periodSeg() + '</div>' +
      '<p class="text mt-1">운영 버전과 이전 버전을 매일 같은 검증 세트로 평가합니다. 칩은 ' + monP + '일 전 대비 변화 — 연두는 좋아짐(지연은 낮을수록 좋음), 분홍은 나빠짐.</p>' +
      '<div class="legend mt-4"><span><i></i>운영 버전</span><span><i class="prev"></i>이전 버전</span><span><i class="base"></i>기준선</span><span><i style="border-top:1px dashed rgba(9,9,11,.35)"></i>배포 시점</span></div>' +
      '<div class="mon-grid mt-4" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:32px 40px">' + Object.keys(AG.METRICS).map(function (k) {
        var M = AG.METRICS[k], s = AG.series(k, +monP), cur = s.cur[s.cur.length - 1], d = cur - s.cur[0], good = M.better === 'up' ? d >= 0 : d <= 0;
        var dtxt = (d >= 0 ? '+' : '−') + (k === 'lat' ? Math.abs(Math.round(d)) + 'ms' : Math.abs(d).toFixed(3));
        return '<section data-metric="' + k + '"><hr class="hr"><div class="row-between mt-4"><h2 class="h2">' + esc(M.label) + '</h2><span class="row" style="gap:8px"><b style="font-size:20px;line-height:32px;font-weight:600" class="tnum">' + M.fmt(cur) + '</b>' + chip(dtxt, good ? 'ok' : 'bad') + '</span></div><div class="mt-2">' + smallChart(k) + '</div></section>';
      }).join('') + '</div>' +
      '<h2 class="h2 mt-14">버전별 지표 비교</h2>' + verTable() +
      '<h2 class="h2 mt-14">성능 저하 알림 규칙</h2><hr class="hr mt-4">' + rules();
  }
  App.actions['mon-p'] = function (el) { monP = el.getAttribute('data-v'); App.render({ live: true }); var b = D.querySelector('[data-act=mon-p][aria-pressed=true]'); if (b) b.focus(); };

  /* ================= 알림·장애 ================= */
  var aTab = 'open';
  function alertState(a) { return a.status === 'resolved' ? chip(a.resolvedAt ? '복구됨' : '처리됨', 'ok') : a.status === 'retrying' ? chip('재시도 중', 'run') : chip('미처리', 'bad'); }
  function alertList() {
    var al = Store.get('alerts'), open = al.filter(function (a) { return a.status !== 'resolved'; }), done = al.filter(function (a) { return a.status === 'resolved'; });
    var list = aTab === 'open' ? open : done;
    return '<div class="row-between"><h1 class="h1" data-testid="page-title">알림·장애</h1><a class="btn" href="#/settings" data-testid="primary-action">' + icon('bell') + '알림 받기 설정</a></div>' +
      '<div class="tabs" role="tablist"><button class="tab" role="tab" data-act="a-tab" data-v="open" aria-selected="' + (aTab === 'open') + '">미처리 <span class="n">' + open.length + '</span></button><button class="tab" role="tab" data-act="a-tab" data-v="done" aria-selected="' + (aTab === 'done') + '">처리됨 <span class="n">' + done.length + '</span></button></div>' +
      (list.length ? UI.table([
        { label: '심각도', html: function (a) { var s = SEV[a.sev]; return chip(s[0], s[1], s[2]); } },
        { label: '내용', m: 'main', html: function (a) { return esc(a.title); } },
        { label: '발생 단계', cls: 'nw', html: function (a) { return esc(a.stage); } },
        { label: '발생 시각', cls: 'mu nw', html: function (a) { return AG.fmt(a.at); } },
        { label: '상태', m: 'status', cls: 'r', html: alertState }
      ], list.map(function (a) { a.href = '#/alerts/' + a.id; a.label = a.title; return a; }), { line2: function (a) { return SEV[a.sev][0] + ' · ' + esc(a.stage) + ' · ' + AG.fmt(a.at); } })
        : '<div class="empty mt-8"><b>' + (aTab === 'open' ? '미처리 알림이 없습니다' : '처리한 알림이 없습니다') + '</b>' + (aTab === 'open' ? '파이프라인과 엣지 장비가 모두 정상입니다.' : '') + '</div>');
  }
  App.actions['a-tab'] = function (el) { aTab = el.getAttribute('data-v'); App.render({ live: true }); var t = D.querySelector('[data-act=a-tab][aria-selected=true]'); if (t) t.focus(); };
  function alertDetail(id) {
    var a = Store.get('alerts').filter(function (x) { return x.id === id; })[0];
    if (!a) return '<a class="back" href="#/alerts">' + icon('angle-small-left', 'ico-16') + '알림·장애</a><h1 class="h1 mt-4" data-testid="page-title">알림을 찾을 수 없습니다</h1>';
    var s = SEV[a.sev], dev = a.device ? Store.get('devices').filter(function (d) { return d.id === a.device; })[0] : null;
    var acts = a.status === 'open' ? '<button class="btn" data-act="a-ack" data-id="' + a.id + '">확인 처리</button>' + (a.sev !== 'info' ? '<button class="btn primary" data-act="a-retry" data-id="' + a.id + '">' + icon('refresh') + '재시도</button>' : '')
      : a.status === 'retrying' ? '<button class="btn primary" disabled>' + icon('refresh') + '재시도 중…</button>' : '';
    return '<a class="back" href="#/alerts">' + icon('angle-small-left', 'ico-16') + '알림·장애</a>' +
      '<div class="detail-head mt-4"><h1 class="h1" data-testid="page-title">' + esc(a.title) + '</h1>' + chip(s[0], s[1], s[2]) + alertState(a) + '</div>' +
      '<div class="meta-row"><div class="meta"><span>' + icon('bell') + esc(a.id) + '</span><span>' + icon('workflow') + esc(a.stage) + ' 단계</span><span>' + icon('time-past') + AG.fmt(a.at) + '</span></div><div class="actions">' + acts + '</div></div>' +
      '<h2 class="h2 mt-12">원인과 영향</h2><hr class="hr mt-4">' +
      UI.dl([['원인', esc(a.cause)], ['영향', esc(a.impact)], ['관련 장비', dev ? '<a class="link in" href="#/devices/' + dev.id + '">' + esc(dev.name) + ' · ' + esc(dev.place) + '</a> ' + chip(DEV[dev.state][0], DEV[dev.state][1]) : '—'], ['관련 실행', a.runId ? '<a class="link in" href="#/runs/' + esc(a.runId) + '">' + esc(a.runId) + '</a>' : '—'], ['알림 발송', '화면 · 이메일(mlops-alert@lab.example) 발송됨(샘플)']]) +
      '<h2 class="h2 mt-12">처리 기록</h2>' +
      (a.log.length ? UI.table([
        { label: '시각', cls: 'mu nw', html: function (l) { return AG.fmt(l.at); } },
        { label: '내용', m: 'main', html: function (l) { return esc(l.text); } },
        { label: '처리자', m: 'status', html: function (l) { return esc(l.who); } }
      ], a.log, { line2: function (l) { return AG.fmt(l.at); } }) : '<p class="text mt-4">아직 처리 기록이 없습니다.</p>');
  }
  function updAlert(id, fn) { var al = Store.get('alerts'); al.forEach(function (a) { if (a.id === id) fn(a); }); Store.set('alerts', al); }
  App.actions['a-retry'] = function (el) { var id = el.getAttribute('data-id'); updAlert(id, function (a) { a.status = 'retrying'; a.retryAt = Date.now(); a.log.unshift({ at: Date.now(), text: '재시도 요청' + (a.device ? ' — 장비 재연결·모델 동기화' : ''), who: '오태경' }); }); UI.toast(id + ' 재시도 중…'); App.render({ live: true }); };
  App.actions['a-ack'] = function (el) { var id = el.getAttribute('data-id'); updAlert(id, function (a) { a.status = 'resolved'; a.log.unshift({ at: Date.now(), text: '확인 처리', who: '오태경' }); }); UI.toast(id + ' 확인 처리했습니다.'); App.render({ live: true }); };

  /* ================= 엣지 장비 ================= */
  function devState(d) { var x = DEV[d.syncAt ? 'syncing' : d.state]; return chip(x[0], x[1]); }
  function deviceList() {
    var ds = Store.get('devices'), act = AG.activeModel();
    var ok = ds.filter(function (d) { return d.state === 'online'; }).length, off = ds.filter(function (d) { return d.state === 'offline'; }).length, need = ds.filter(function (d) { return d.version !== act.v; }).length;
    return '<div class="row-between"><h1 class="h1" data-testid="page-title">엣지 장비</h1><button class="btn primary" data-act="dev-add" data-testid="primary-action">' + icon('microchip') + '장비 추가</button></div>' +
      '<p class="text mt-2">' + (Store.get('settings').env === 'cloud' ? '클라우드에서 학습하고, 판독실 엣지 장비에서 추론합니다.' : '연구실 서버에서 학습하고, GPU 없는 엣지 장비에서 추론합니다.') + ' 운영 버전 ' + esc(act.v) + '.</p>' +
      '<div class="kpis k3 mt-8">' + UI.kpi('정상', ok + '대', '<span>전체 ' + ds.length + '대</span>') + UI.kpi('끊김', off + '대', off ? chip('확인 필요', 'bad') : chip('없음', 'ok')) + UI.kpi('동기화 필요', need + '대', '<span>운영 버전과 다름</span>') + '</div>' +
      '<h2 class="h2 mt-12">장비 목록</h2>' +
      UI.table([
        { label: '장비', m: 'main', html: function (d) { return esc(d.name) + ' <span class="muted">' + esc(d.id) + '</span>'; } },
        { label: '위치', cls: 'mu', html: function (d) { return esc(d.place); } },
        { label: '연결 상태', m: 'status', html: devState },
        { label: '모델 버전', cls: 'nw', html: function (d) { return esc(d.version) + (d.version !== act.v ? ' ' + chip('동기화 필요', 'hold') : ''); } },
        { label: '지연 p95', cls: 'r', html: function (d) { return d.state === 'online' && d.p95 ? d.p95 + 'ms' : '—'; } },
        { label: '마지막 연결', cls: 'mu nw r', html: function (d) { return AG.fmt(d.lastAt); } }
      ], ds.map(function (d) { d.href = '#/devices/' + d.id; d.label = d.name + ' 열기'; return d; }), { line2: function (d) { return esc(d.place) + ' · ' + esc(d.version) + ' · ' + AG.fmt(d.lastAt); } });
  }
  App.actions['dev-add'] = function () {
    UI.dialog({
      title: '장비 추가', desc: '같은 연구실 네트워크의 엣지 장비를 등록합니다. 연결되면 운영 버전 모델을 내려받을 수 있습니다.',
      body: '<div class="field"><label class="label" for="dv-name">장비 이름</label>' + UI.input('dv-name', '엣지 장비 ' + (Store.get('devices').length + 1) + '호') + '</div><div class="field"><label class="label" for="dv-place">위치</label>' + UI.input('dv-place', '', { attrs: { placeholder: '예: 안과 외래 3진료실' } }) + '<div class="field-err" id="dv-place-err"></div></div>' +
        '<div class="field"><label class="label" for="dv-ip">IP 주소</label>' + UI.input('dv-ip', '10.20.', { attrs: { inputmode: 'decimal' } }) + '<div class="field-err" id="dv-ip-err"></div></div>',
      actions: [{ label: '취소', value: 'cancel' }, { label: '추가', value: 'ok', cls: 'primary' }],
      validate: function (d) {
        var ok = true, place = d.querySelector('#dv-place').value.trim(), ip = d.querySelector('#dv-ip').value.trim();
        d.querySelector('#dv-place-err').textContent = place ? '' : '위치를 입력하세요.'; if (!place) ok = false;
        var ipOk = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(ip) && ip.split('.').every(function (n) { return +n <= 255; });
        d.querySelector('#dv-ip-err').textContent = ipOk ? '' : 'IP 주소 형식을 확인하세요 (예: 10.20.4.30).'; if (!ipOk) ok = false;
        return ok;
      },
      onOpen: function (d) { ['dv-place', 'dv-ip'].forEach(function (k) { d.querySelector('#' + k).addEventListener('input', function () { d.querySelector('#' + k + '-err').textContent = ''; }); }); },
      collect: function (d) { return { name: d.querySelector('#dv-name').value.trim(), place: d.querySelector('#dv-place').value.trim(), ip: d.querySelector('#dv-ip').value.trim() }; }
    }).then(function (r) {
      if (r.value !== 'ok') return;
      var ds = Store.get('devices'), n = ds.length + 1, id = 'EDGE-' + String(n).padStart(2, '0');
      ds.push({ id: id, name: r.data.name || '엣지 장비 ' + n + '호', place: r.data.place, ip: r.data.ip, state: 'pending', addedAt: Date.now(), version: '—', p95: null, perMin: 0, lastAt: null, cpu: 'Intel N100 (4코어, 3.4GHz)', mem: '8GB', gpu: '없음', disk: '256GB SSD (사용 3%)', os: 'Ubuntu 22.04 LTS' });
      Store.set('devices', ds); UI.toast(id + ' 추가 — 연결을 기다리는 중'); App.render({ live: true });
    });
  };
  function deviceDetail(id) {
    var d = Store.get('devices').filter(function (x) { return x.id === id; })[0], act = AG.activeModel();
    if (!d) return '<a class="back" href="#/devices">' + icon('angle-small-left', 'ico-16') + '엣지 장비</a><h1 class="h1 mt-4" data-testid="page-title">장비를 찾을 수 없습니다</h1>';
    return '<a class="back" href="#/devices">' + icon('angle-small-left', 'ico-16') + '엣지 장비</a>' +
      '<div class="detail-head mt-4"><h1 class="h1" data-testid="page-title">' + esc(d.name) + ' · ' + esc(d.place) + '</h1>' + devState(d) + '</div>' +
      '<div class="meta-row"><div class="meta"><span>' + icon('microchip') + esc(d.id) + '</span><span>' + icon('workflow') + esc(d.ip) + '</span><span>' + icon('time-past') + '마지막 연결 ' + AG.fmt(d.lastAt) + '</span></div>' +
      '<div class="actions"><button class="btn" data-act="dev-ping" data-id="' + d.id + '">연결 확인</button><button class="btn primary" data-act="dev-sync" data-id="' + d.id + '"' + (d.syncAt ? ' disabled' : '') + '>' + icon('refresh') + (d.syncAt ? '동기화 중…' : '모델 동기화') + '</button></div></div>' +
      '<h2 class="h2 mt-12">추론</h2><hr class="hr mt-4">' + UI.dl([['설치된 모델', esc(d.version) + (d.version !== act.v ? ' ' + chip('운영 버전 ' + act.v + '과 다름', 'hold') : ' ' + chip('운영 버전과 같음', 'ok'))], ['추론 지연 p95', d.state === 'online' && d.p95 ? d.p95 + 'ms (기준 400ms)' : '—'], ['분당 처리', d.state === 'online' ? d.perMin + '장' : '—'], ['추론 방식', 'CPU 전용 · ONNX Runtime · 영상 1장씩']]) +
      '<h2 class="h2 mt-12">사양</h2><hr class="hr mt-4">' + UI.dl([['CPU', esc(d.cpu)], ['메모리', esc(d.mem)], ['GPU', esc(d.gpu) + ' — 낮은 사양에서 추론하도록 모델을 경량화(ONNX 8비트)'], ['저장 공간', esc(d.disk)], ['운영체제', esc(d.os)]]);
  }
  App.actions['dev-sync'] = function (el) { var id = el.getAttribute('data-id'), ds = Store.get('devices'); ds.forEach(function (d) { if (d.id === id) d.syncAt = Date.now(); }); Store.set('devices', ds); UI.toast(id + ' 모델 동기화 시작'); App.render({ live: true }); };
  App.actions['dev-ping'] = function (el) { var id = el.getAttribute('data-id'), d = Store.get('devices').filter(function (x) { return x.id === id; })[0]; UI.toast(d.state === 'online' ? id + ' 응답 18ms' : id + ' 응답 없음 — [모델 동기화]로 재연결을 시도하세요'); };

  /* ================= 저장·백업 ================= */
  function storage() {
    var s = Store.get('storage'), bk = Store.get('backups');
    function bar(label, v) { var p = Math.round(v.used / v.total * 100); return '<div class="mt-4"><div class="row-between" style="align-items:baseline"><span class="label">' + label + '</span><span class="small tnum">' + AG.comma(v.used) + ' / ' + AG.comma(v.total) + 'GB · <b>' + p + '%</b></span></div><div class="bar mt-2' + (p >= 80 ? ' warn' : '') + '" role="img" aria-label="' + label + ' 사용 ' + p + '%"><i style="width:' + p + '%"></i></div>' + (p >= 80 ? '<p class="small mt-1" style="color:var(--hold-fg)">80% 넘음 — 보관 기간을 줄이거나 디스크를 바꾸세요</p>' : '') + '</div>'; }
    function sec(t, d, ctl) { return '<section class="set-sec"><div><h2 class="h2">' + esc(t) + '</h2><p class="text">' + esc(d) + '</p></div><div>' + ctl + '</div></section>'; }
    return '<form id="stg-form" novalidate><h1 class="h1" data-testid="page-title">저장·백업</h1><hr class="hr sp-sm">' +
      sec('저장소 용량', '학습 영상·모델·로그는 연구실 서버에, 백업은 외장 HDD 2개에 번갈아 저장합니다.', '<div style="margin-top:-16px">' + bar('연구실 서버 /data', s.server) + bar('외장 HDD #1', s.hdd1) + bar('외장 HDD #2', s.hdd2) + '</div>') + '<hr class="hr soft sp">' +
      sec('백업 일정', '매일 같은 시각에 자동 백업합니다.', UI.select('st-time', [['01:00', '매일 01:00'], ['02:00', '매일 02:00'], ['03:00', '매일 03:00']], s.schedule) + '<p class="help mt-1">다음 백업 ' + nextBackup(s.schedule) + ' · 외장 HDD ' + (bk[0] && bk[0].target.indexOf('#1') > 0 ? '#2' : '#1') + '</p>') + '<hr class="hr soft sp">' +
      sec('보관 기간', '기간이 지난 백업은 자동으로 지웁니다.', UI.select('st-keep', [['14', '14일'], ['30', '30일'], ['60', '60일']], s.keep)) + '<hr class="hr soft sp">' +
      sec('백업 대상', '선택한 구역만 백업합니다.', UI.checkbox('st-images', s.scope.images, '안저 영상 (PNG)') + UI.checkbox('st-models', s.scope.models, '모델 파일·버전 기록') + UI.checkbox('st-logs', s.scope.logs, '파이프라인 로그') + UI.checkbox('st-db', s.scope.db, '설정 데이터베이스')) +
      '<hr class="hr soft sp"><div class="set-actions"><button type="button" class="btn plain" data-act="stg-revert">되돌리기</button><button type="submit" class="btn primary">저장</button></div></form>' +
      '<div class="row-between mt-14"><h2 class="h2">백업 기록</h2><button class="btn" data-act="backup-now">' + icon('database') + '지금 백업</button></div>' +
      UI.table([
        { label: '시작', cls: 'nw', html: function (b) { return AG.fmt(b.at); } },
        { label: '대상', m: 'main', html: function (b) { return esc(b.target) + ' <span class="muted">· ' + esc(b.kind) + '</span>'; } },
        { label: '크기', cls: 'r', html: function (b) { return esc(b.size); } },
        { label: '소요', cls: 'r', html: function (b) { return b.status === 'running' ? '—' : esc(b.dur); } },
        { label: '상태', m: 'status', cls: 'r', html: function (b) { return b.status === 'running' ? chip('진행 중', 'run') : b.status === 'slow' ? chip('완료 · 지연', 'hold') : chip('완료', 'ok'); } }
      ], bk.slice(0, 8), { line2: function (b) { return AG.fmt(b.at) + ' · ' + esc(b.size); } });
  }
  function nextBackup(t) { var d = new Date(), h = +t.slice(0, 2); var n = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, 0); if (n <= d) n = new Date(n.getTime() + 86400000); return AG.fmt(n.getTime()); }
  function storageAfter(view) {
    view.querySelector('#stg-form').addEventListener('submit', function (e) {
      e.preventDefault(); var s = Store.get('storage');
      s.schedule = D.getElementById('st-time').value; s.keep = D.getElementById('st-keep').value;
      s.scope = { images: D.getElementById('st-images').checked, models: D.getElementById('st-models').checked, logs: D.getElementById('st-logs').checked, db: D.getElementById('st-db').checked };
      Store.set('storage', s); UI.toast('백업 설정을 저장했습니다 — 매일 ' + s.schedule + ', 보관 ' + s.keep + '일'); App.render({ live: true });
    });
  }
  App.actions['stg-revert'] = function () { App.render({ live: true }); UI.toast('저장하지 않은 변경을 되돌렸습니다.'); };
  App.actions['backup-now'] = function () {
    var bk = Store.get('backups'); if (bk[0] && bk[0].status === 'running') { UI.toast('이미 백업 중입니다.'); return; }
    var n = parseInt(bk[0].id.slice(3), 10) + 1, tgt = bk[0].target.indexOf('#1') > 0 ? '외장 HDD #2' : '외장 HDD #1';
    bk.unshift({ id: 'BK-' + String(n).padStart(4, '0'), at: Date.now(), target: tgt, size: '12.4GB', dur: '', status: 'running', kind: '수동' });
    Store.set('backups', bk); UI.toast('백업 시작 — ' + tgt); App.render({ live: true });
  };

  /* ================= 접근 제어 ================= */
  function access() {
    var us = Store.get('users'), sec = Store.get('security');
    var PERM = [['영상 등록', 1, 1, 0], ['결과 보기·판독 메모', 1, 1, 1], ['파이프라인 실행·배포 승인', 1, 0, 0], ['모델 롤백', 1, 0, 0], ['장비·저장·백업 관리', 1, 0, 0], ['사용자·권한 관리', 1, 0, 0]];
    function yes(v) { return v ? '<span class="nw">' + icon('check', 'ico-12') + ' 허용</span>' : '<span class="muted nw">— 없음</span>'; }
    return '<div class="row-between"><h1 class="h1" data-testid="page-title">접근 제어</h1><button class="btn primary" data-act="invite" data-testid="primary-action">' + icon('users-alt') + '사용자 초대</button></div>' +
      '<p class="text mt-2">역할에 따라 할 수 있는 일이 정해집니다. 모든 접속은 기록됩니다.</p>' +
      UI.table([
        { label: '사용자', m: 'main', html: function (u) { return '<span class="with-thumb"><span class="avatar sm">' + esc(u.name.slice(0, 1)) + '</span><span>' + esc(u.name) + ' <span class="muted">' + esc(u.email) + '</span></span></span>'; } },
        { label: '역할', cls: 'tight', html: function (u) { return '<span class="lift" style="display:block;width:132px">' + UI.select('role-' + u.id, [['admin', '관리자'], ['researcher', '연구원'], ['viewer', '열람자']], u.role, { attrs: { 'data-change': 'role', 'data-id': u.id, 'aria-label': u.name + ' 역할' } }) + '</span>'; } },
        { label: '최근 접속', cls: 'mu nw', html: function (u) { return u.lastAt ? AG.fmt(u.lastAt) : '—'; } },
        { label: '상태', m: 'status', html: function (u) { return u.status === 'invited' ? chip('초대됨', 'wait') : chip('사용 중', 'ok'); } },
        { label: '', cls: 'r tight', html: function (u) { return u.id === 'U1' ? '' : '<span class="lift"><button class="icon-btn" data-act="u-more" data-id="' + u.id + '" aria-haspopup="menu" aria-label="' + esc(u.name) + ' 더 보기">' + icon('menu-dots-vertical', 'ico-16') + '</button></span>'; } }
      ], us, { testid: 'user-table', line2: function (u) { return ROLE[u.role] + ' · ' + esc(u.email); } }) +
      '<h2 class="h2 mt-12">역할별 권한</h2>' +
      '<div class="tbl-wrap"><table class="tbl" data-testid="perm-table"><thead><tr><th>권한</th><th>관리자</th><th>연구원</th><th>열람자</th></tr></thead><tbody>' + PERM.map(function (p) { return '<tr><td>' + esc(p[0]) + '</td><td>' + yes(p[1]) + '</td><td>' + yes(p[2]) + '</td><td>' + yes(p[3]) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="row-between mt-12"><h2 class="h2">암호화</h2><button class="btn" data-act="rotate-key">' + icon('key') + '암호화 키 지금 교체</button></div><hr class="hr mt-4">' +
      UI.dl([['저장 데이터', chip('사용 중', 'ok') + ' ' + esc(sec.atRest) + ' — 영상·모델·로그'], ['전송 구간', chip('사용 중', 'ok') + ' ' + esc(sec.transit) + ' — 엣지 장비·브라우저 연결'], ['암호화 키', esc(sec.keyId) + ' · 마지막 교체 ' + AG.fmt(sec.keyAt) + ' · 90일마다 교체 권장']]);
  }
  App.changes.role = function (el) { var id = el.getAttribute('data-id'), us = Store.get('users'), name = ''; us.forEach(function (u) { if (u.id === id) { u.role = el.value; name = u.name; } }); Store.set('users', us); UI.toast(name + ' 역할을 ' + ROLE[el.value] + '(으)로 바꿨습니다.'); };
  App.actions.invite = function () {
    UI.dialog({
      title: '사용자 초대', desc: '초대 메일을 받은 사람이 비밀번호를 정하면 계정이 열립니다.',
      body: '<div class="field"><label class="label" for="iv-email">이메일</label>' + UI.input('iv-email', '', { attrs: { type: 'email', placeholder: 'name@lab.example' } }) + '<div class="field-err" id="iv-err"></div></div><div class="field"><label class="label" for="iv-role">역할</label>' + UI.select('iv-role', [['researcher', '연구원'], ['viewer', '열람자'], ['admin', '관리자']], 'researcher') + '</div>',
      actions: [{ label: '취소', value: 'cancel' }, { label: '초대', value: 'ok', cls: 'primary' }],
      validate: function (d) { var v = d.querySelector('#iv-email').value.trim(), ok = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v); d.querySelector('#iv-err').textContent = ok ? '' : '이메일 형식을 확인하세요.'; return ok; },
      onOpen: function (d) { d.querySelector('#iv-email').addEventListener('input', function () { d.querySelector('#iv-err').textContent = ''; }); },
      collect: function (d) { return { email: d.querySelector('#iv-email').value.trim(), role: d.querySelector('#iv-role').value }; }
    }).then(function (r) {
      if (r.value !== 'ok') return;
      var us = Store.get('users'), n = us.length + 1; us.push({ id: 'U' + Date.now(), name: r.data.email.split('@')[0], email: r.data.email, role: r.data.role, lastAt: null, status: 'invited' });
      Store.set('users', us); UI.toast(r.data.email + ' 초대 메일을 보냈습니다(샘플).'); App.render({ live: true });
    });
  };
  App.actions['u-more'] = function (el) { UI.menu(el, '<button role="menuitem" data-act="u-del" data-id="' + el.getAttribute('data-id') + '">' + icon('cross-circle') + '사용자 삭제</button>', 'right'); };
  App.actions['u-del'] = function (el) {
    UI.closeMenu(); var id = el.getAttribute('data-id'), u = Store.get('users').filter(function (x) { return x.id === id; })[0];
    UI.dialog({ title: u.name + ' 삭제', desc: '이 사용자는 더 이상 로그인할 수 없습니다. 등록한 묶음과 메모는 남습니다.', actions: [{ label: '취소', value: 'cancel', autofocus: true }, { label: '삭제', value: 'ok', cls: 'danger' }] })
      .then(function (r) { if (r.value !== 'ok') return; Store.set('users', Store.get('users').filter(function (x) { return x.id !== id; })); UI.toast(u.name + ' 삭제했습니다.'); App.render({ live: true }); });
  };
  App.actions['rotate-key'] = function () {
    UI.dialog({ title: '암호화 키 교체', desc: '새 키로 저장 데이터를 다시 암호화합니다. 진행 중에도 서비스는 멈추지 않습니다.', actions: [{ label: '취소', value: 'cancel', autofocus: true }, { label: '지금 교체', value: 'ok', cls: 'primary' }] })
      .then(function (r) { if (r.value !== 'ok') return; var s = Store.get('security'); s.keyAt = Date.now(); s.keyId = 'kms-key-' + String(parseInt(s.keyId.split('-')[2], 10) + 1).padStart(2, '0'); Store.set('security', s); UI.toast('암호화 키를 교체했습니다 — ' + s.keyId); App.render({ live: true }); });
  };

  /* ================= 설정 ================= */
  function settings() {
    var s = Store.get('settings');
    function sec(t, d, ctl) { return '<section class="set-sec"><div><h2 class="h2">' + esc(t) + '</h2><p class="text">' + esc(d) + '</p></div><div>' + ctl + '</div></section>'; }
    return '<form id="set-form" novalidate><h1 class="h1" data-testid="page-title">설정</h1><hr class="hr sp-sm">' +
      sec('실행 환경', '학습과 추론을 어디에서 할지 고릅니다. 바꾸면 이후 실행과 대시보드의 실행 위치 표기에 반영됩니다.', '<div role="radiogroup" aria-label="실행 환경">' + UI.radio('env', 'onprem', s.env === 'onprem', '온프레미스', '연구실 서버 1대 + 엣지 장비') + UI.radio('env', 'cloud', s.env === 'cloud', '클라우드', '가상 서버에서 학습 + 엣지 장비에서 추론') + '</div>') + '<hr class="hr soft sp">' +
      sec('학습 트리거', '새 영상이 들어오면 자동으로 학습을 시작합니다.', '<div role="radiogroup" aria-label="학습 트리거">' + UI.radio('trig', 'count', s.trigger === 'count', '새 영상이 정한 장수 이상 모이면') + UI.radio('trig', 'weekly', s.trigger === 'weekly', '매주 ' + s.weekly) + '</div><label class="label mt-2" for="set-count">기준 장수</label>' + UI.input('set-count', s.count, { attrs: { type: 'number', min: 1, max: 500, 'data-input': 'set-clear' } }) + '<div class="field-err" id="set-count-err"></div>') + '<hr class="hr soft sp">' +
      sec('배포 기준', '평가가 이 기준을 넘어야 새 버전을 배포합니다.', UI.checkbox('set-auc', s.aucNotLower, 'AUC가 운영 버전보다 낮지 않음') + '<label class="label mt-2" for="set-sens">최소 민감도</label>' + UI.input('set-sens', s.minSens, { attrs: { inputmode: 'decimal', 'data-input': 'set-clear' } }) + '<div class="field-err" id="set-sens-err"></div>') + '<hr class="hr soft sp">' +
      sec('자동 배포', '끄면 기준을 넘은 실행도 [배포 승인]을 눌러야 배포됩니다.', UI.toggle('set-auto', s.autoDeploy, '기준 통과 시 자동 배포')) + '<hr class="hr soft sp">' +
      sec('알림 받기', '장애·경고·배포 결과를 받을 곳을 고르세요.', UI.checkbox('ch-screen', s.ch.screen, '화면 알림') + UI.checkbox('ch-email', s.ch.email, '이메일') + UI.input('set-email', s.email, { attrs: { type: 'email', 'aria-label': '알림 받을 이메일' } }) + '<div class="mt-2">' + UI.checkbox('ch-msg', s.ch.messenger, '메신저(웹훅)') + '</div>' + UI.input('set-hook', s.webhook, { attrs: { 'aria-label': '웹훅 주소' } }) + '<div class="mt-2"><button type="button" class="btn" data-act="test-alert">' + icon('bell') + '시험 알림 보내기</button></div>') + '<hr class="hr soft sp">' +
      sec('구성요소 업데이트', '파이프라인 소프트웨어의 업데이트 방식을 정합니다. 마지막 확인 ' + AG.fmt(s.checkedAt) + '.', '<div role="radiogroup" aria-label="업데이트 방식">' + UI.radio('upd', 'auto', s.updatePolicy === 'auto', '자동 업데이트', '보안 업데이트는 바로, 나머지는 주말 새벽') + UI.radio('upd', 'approve', s.updatePolicy === 'approve', '승인 후 업데이트') + '</div>' +
        '<table class="tbl mt-2" data-testid="comp-table"><thead><tr><th>구성요소</th><th>현재</th><th>최신</th></tr></thead><tbody>' + s.components.map(function (c) { return '<tr><td>' + esc(c.name) + '</td><td class="nw">' + esc(c.cur) + '</td><td class="nw">' + (c.cur === c.latest ? chip('최신', 'ok') : esc(c.latest) + ' ' + chip('업데이트 있음', 'hold')) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<div class="row mt-2" style="gap:12px;flex-wrap:wrap"><button type="button" class="btn" data-act="upd-check">업데이트 확인</button>' + (s.components.some(function (c) { return c.cur !== c.latest; }) ? '<button type="button" class="btn" data-act="upd-now">지금 업데이트</button>' : '') + '</div>') +
      '<hr class="hr soft sp"><div class="set-actions"><button type="button" class="btn plain" data-act="set-revert">되돌리기</button><button type="submit" class="btn primary" data-testid="settings-save">저장</button></div></form>';
  }
  function settingsAfter(view) {
    view.querySelector('#set-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var s = Store.get('settings'), f = view.querySelector('#set-form'), bad = false;
      var cnt = parseInt(D.getElementById('set-count').value, 10), sens = parseFloat(D.getElementById('set-sens').value);
      if (!(cnt >= 1 && cnt <= 500)) { D.getElementById('set-count-err').textContent = '1~500 사이 숫자를 넣으세요.'; bad = true; }
      if (!(sens > 0 && sens < 1)) { D.getElementById('set-sens-err').textContent = '0과 1 사이 값(예: 0.90)을 넣으세요.'; bad = true; }
      if (bad) return;
      var envBefore = s.env;
      s.env = f.querySelector('input[name=env]:checked').value; s.trigger = f.querySelector('input[name=trig]:checked').value; s.count = cnt; s.minSens = sens.toFixed(2);
      s.aucNotLower = D.getElementById('set-auc').checked; s.autoDeploy = D.getElementById('set-auto').checked;
      s.ch = { screen: D.getElementById('ch-screen').checked, email: D.getElementById('ch-email').checked, messenger: D.getElementById('ch-msg').checked };
      s.email = D.getElementById('set-email').value.trim(); s.webhook = D.getElementById('set-hook').value.trim(); s.updatePolicy = f.querySelector('input[name=upd]:checked').value;
      Store.set('settings', s);
      UI.toast('설정을 저장했습니다' + (envBefore !== s.env ? ' — 실행 환경: ' + (s.env === 'cloud' ? '클라우드' : '온프레미스') : '') + (s.autoDeploy ? '' : ' · 자동 배포 꺼짐'));
      App.render({ live: true });
    });
  }
  App.inputs['set-clear'] = function (el) { var e = D.getElementById(el.id + '-err'); if (e) e.textContent = ''; };
  App.actions['set-revert'] = function () { App.render({ live: true }); UI.toast('저장하지 않은 변경을 되돌렸습니다.'); };
  App.actions['test-alert'] = function () {
    var s = Store.get('settings'), ch = ['화면', s.ch.email ? '이메일' : null, s.ch.messenger ? '메신저' : null].filter(Boolean).join('·');
    var al = Store.get('alerts'); AG.addAlert(al, { sev: 'info', title: '시험 알림 — ' + ch + ' 발송됨(샘플)', stage: '설정', at: Date.now(), status: 'open', cause: '설정 화면에서 시험 발송', impact: '없음' }); Store.set('alerts', al);
    UI.toast('시험 알림을 보냈습니다 — 알림·장애에서 확인하세요.'); App.render({ live: true });
  };
  App.actions['upd-check'] = function () { var s = Store.get('settings'); s.checkedAt = Date.now(); Store.set('settings', s); var n = s.components.filter(function (c) { return c.cur !== c.latest; }).length; UI.toast(n ? '업데이트 ' + n + '개 있음' : '모든 구성요소가 최신입니다.'); App.render({ live: true }); };
  App.actions['upd-now'] = function () {
    UI.dialog({ title: '구성요소 업데이트', desc: '업데이트가 있는 구성요소를 최신 버전으로 바꿉니다. 진행 중인 실행은 끝난 뒤 적용됩니다.', actions: [{ label: '취소', value: 'cancel', autofocus: true }, { label: '업데이트', value: 'ok', cls: 'primary' }] })
      .then(function (r) { if (r.value !== 'ok') return; var s = Store.get('settings'); s.components.forEach(function (c) { c.cur = c.latest; }); s.checkedAt = Date.now(); Store.set('settings', s); UI.toast('구성요소를 최신으로 업데이트했습니다.'); App.render({ live: true }); });
  };

  /* ---------- 시작 ---------- */
  App.start({
    page: 'admin', label: '관리자 콘솔', home: '/dashboard',
    user: { name: '오태경', initial: '오', role: '관리자', email: 'tk.oh@lab.example' },
    nav: [
      { items: [
        { label: '대시보드', href: '/dashboard', screen: 'dashboard', icon: 'apps' },
        { label: '파이프라인 실행', href: '/runs', screen: 'runs', icon: 'workflow' },
        { label: '모델 버전', href: '/models', screen: 'models', icon: 'cube' },
        { label: '성능 모니터링', href: '/monitoring', screen: 'monitoring', icon: 'chart-line-up' }
      ] },
      { heading: '운영', items: [
        { label: '알림·장애', href: '/alerts', screen: 'alerts', icon: 'bell', count: function () { var n = Store.get('alerts').filter(function (a) { return a.status !== 'resolved'; }).length; return n ? n + '건' : ''; } },
        { label: '엣지 장비', href: '/devices', screen: 'devices', icon: 'microchip' },
        { label: '저장·백업', href: '/storage', screen: 'storage', icon: 'database' }
      ] },
      { heading: '보안·환경', items: [
        { label: '접근 제어', href: '/access', screen: 'access', icon: 'lock' },
        { label: '설정', href: '/settings', screen: 'settings', icon: 'settings' }
      ] }
    ],
    shortcuts: function () {
      var items = [];
      runs().filter(function (r) { return r.sim && !/deployed|held/.test(r.result || ''); }).slice(0, 2).forEach(function (r) { var c = AG.currentStage(r); items.push({ href: '/runs/' + r.id, label: '실행 ' + r.id, sub: c ? c.name + ' · ' + (c.i + 1) + '/5' : '진행 중' }); });
      openIncidents().slice(0, Math.max(0, 2 - items.length)).forEach(function (a) { items.push({ href: '/alerts/' + a.id, label: a.title.split(' — ')[0], sub: a.id + ' · ' + SEV[a.sev][0] }); });
      return { heading: '진행 중', empty: '진행 중인 작업 없음', items: items };
    },
    help: [['대시보드', '파이프라인 단계(수집·검증 → 전처리 → 학습 → 평가 → 배포), 운영 지표, 최근 실행'], ['모델 버전', '버전별 지표와 롤백'], ['알림·장애', '미처리 장애의 원인·영향과 재시도']],
    routes: [
      { pat: /^\/login$/, screen: 'login' },
      { pat: /^\/dashboard$/, screen: 'dashboard', title: '대시보드', render: dashboard, live: true },
      { pat: /^\/runs$/, screen: 'runs', title: '파이프라인 실행', render: runList, live: true },
      { pat: /^\/runs\/([^/]+)$/, screen: 'run-detail', nav: 'runs', title: function (id) { return '실행 ' + id; }, render: runDetail, live: true },
      { pat: /^\/models$/, screen: 'models', title: '모델 버전', render: modelList, live: true },
      { pat: /^\/models\/([^/]+)$/, screen: 'model-detail', nav: 'models', title: function (v) { return v; }, render: modelDetail, live: true },
      { pat: /^\/monitoring$/, screen: 'monitoring', title: '성능 모니터링', render: monitoringView, live: true },
      { pat: /^\/alerts$/, screen: 'alerts', title: '알림·장애', render: alertList, live: true },
      { pat: /^\/alerts\/([^/]+)$/, screen: 'alert-detail', nav: 'alerts', title: function (id) { return id; }, render: alertDetail, live: true },
      { pat: /^\/devices$/, screen: 'devices', title: '엣지 장비', render: deviceList, live: true },
      { pat: /^\/devices\/([^/]+)$/, screen: 'device-detail', nav: 'devices', title: function (id) { return id; }, render: deviceDetail, live: true },
      { pat: /^\/storage$/, screen: 'storage', title: '저장·백업', render: storage, after: storageAfter, narrow: true, live: true },
      { pat: /^\/access$/, screen: 'access', title: '접근 제어', render: access, live: true },
      { pat: /^\/settings$/, screen: 'settings', title: '설정', render: settings, after: settingsAfter, narrow: true }
    ]
  });
})(window, document);
