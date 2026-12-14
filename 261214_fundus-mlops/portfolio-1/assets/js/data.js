/* 안결 — 샘플 데이터·저장·파이프라인 시뮬레이션 (두 페이지 공용)
 * 저장: localStorage 'angyeol-demo:*'. 실행의 현재 단계는 시작 시각부터 지난 시간으로 계산한다(재열기해도 같은 결과). */
(function (W) {
  'use strict';
  var NS = 'angyeol-demo:';
  function T(y, m, d, h, mi) { return new Date(y, m - 1, d, h || 0, mi || 0).getTime(); }
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  var MIN = 60000;

  /* ---------- 단계 ---------- */
  var STAGES = [
    { key: 'collect', name: '수집·검증', sec: 4, real: '약 5분' },
    { key: 'prep', name: '전처리', sec: 4, real: '약 10분' },
    { key: 'train', name: '학습', sec: 12, real: '약 1시간 10분' },
    { key: 'eval', name: '평가', sec: 4, real: '약 10분' },
    { key: 'deploy', name: '배포', sec: 4, real: '약 5분' }
  ];
  var EVAL_END = 24000, DEPLOY_MS = 4000;

  /* ---------- 영상 ---------- */
  var GRADE = ['정상', '경증 의심', '중등도 의심', '중증 의심', '증식성 의심'];
  var IMG_GRADE = { 'fundus-01': 0, 'fundus-02': 0, 'fundus-03': 0, 'fundus-04': 1, 'fundus-05': 2, 'fundus-06': 3, 'fundus-07': 0, 'fundus-08': 0, 'fundus-09': 0, 'fundus-10': 1, 'fundus-11': 0, 'fundus-12': 2 };  /* 07·08·10·11·12는 01·03·04·02·05의 좌우 반전본 */
  /* 원본과 반전본이 이웃하지 않는 순서 */
  var POOL = ['fundus-01', 'fundus-04', 'fundus-08', 'fundus-06', 'fundus-02', 'fundus-10', 'fundus-09', 'fundus-07', 'fundus-05', 'fundus-11', 'fundus-03', 'fundus-12'];
  function prob(i, g) { var base = [0.06, 0.58, 0.71, 0.83, 0.88][g]; var j = ((i * 37) % 17) / 100; return Math.min(0.97, +(base + (g === 0 ? j / 2 : j / 3)).toFixed(2)); }
  function imagesFor(prefix, n, rep) {
    var out = [], startIdx = POOL.indexOf(rep);
    for (var i = 0; i < n; i++) {
      var img = POOL[(startIdx + i) % POOL.length];
      out.push({ file: prefix + '-' + String(i + 1).padStart(3, '0') + '.png', img: img });
    }
    return out;
  }

  /* 등록 화면 샘플 묶음 */
  var SAMPLES = {
    normal: {
      key: 'normal', label: '정상 묶음 12장', desc: '병원 데이터 센터 · 2026.12.01~12.12 촬영 · PNG 14개 중 2개 제외 예시',
      files: POOL.map(function (p) { return { file: p + '.png', img: p, w: 3072, h: 2048, ok: true }; })
        .concat([{ file: 'scan-0412.jpg', img: null, ok: false, reason: 'PNG 아님' }, { file: 'fundus-03.png', img: 'fundus-03', ok: false, reason: '중복(같은 파일 이름·크기)' }])
    },
    lowq: {
      key: 'lowq', label: '저화질 묶음 8장', desc: '병원 데이터 센터 · 2026.12.08~12.12 촬영 · 노출·초점 불량 포함',
      files: [1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { var src = 'fundus-lowq-0' + (((i - 1) % 4) + 1); return { file: 'lowq-0' + i + '.png', img: src, w: 1600, h: 1200, ok: true, lowq: true }; })
    }
  };

  /* ---------- 초기 데이터 ---------- */
  var SEED = {
    models: [
      { v: 'v1.8.0', status: 'active', deployedAt: T(2026, 11, 21, 3, 52), auc: 0.912, sens: 0.904, spec: 0.872, lat: 312, images: 1761, runId: 'R-0142', batches: ['B-2026-120'] },
      { v: 'v1.7.0', status: 'standby', deployedAt: T(2026, 10, 30, 2, 48), auc: 0.905, sens: 0.897, spec: 0.866, lat: 325, images: 1747, runId: 'R-0140', batches: ['B-2026-117', 'B-2026-118'] },
      { v: 'v1.6.2', status: 'archived', deployedAt: T(2026, 9, 2, 3, 5), auc: 0.897, sens: 0.889, spec: 0.861, lat: 340, images: 1720, runId: 'R-0138', batches: [] }
    ],
    batches: [
      { id: 'B-2026-120', name: '외래 11월 3주차', count: 14, at: T(2026, 11, 20, 16, 18), status: 'reflected', version: 'v1.8.0', runId: 'R-0142', rep: 'fundus-11', period: '2026.11.16~11.20', memo: '', images: imagesFor('oc1120', 14, 'fundus-11'), modelAt: 'v1.7.0' },
      { id: 'B-2026-119', name: '망막 클리닉 11월', count: 10, at: T(2026, 11, 12, 11, 40), status: 'held', version: null, runId: 'R-0141', rep: 'fundus-09', period: '2026.11.03~11.11', memo: '', images: imagesFor('rc1112', 10, 'fundus-09'), modelAt: 'v1.7.0' },
      { id: 'B-2026-118', name: '외래 10월 5주차', count: 16, at: T(2026, 10, 29, 15, 2), status: 'reflected', version: 'v1.7.0', runId: 'R-0140', rep: 'fundus-05', period: '2026.10.26~10.29', memo: '', images: imagesFor('oc1029', 16, 'fundus-05'), modelAt: 'v1.6.2' },
      { id: 'B-2026-117', name: '검진 센터 10월', count: 11, at: T(2026, 10, 16, 10, 24), status: 'reflected', version: 'v1.7.0', runId: 'R-0140', rep: 'fundus-02', period: '2026.10.01~10.15', memo: '', images: imagesFor('hc1016', 11, 'fundus-02'), modelAt: 'v1.6.2' }
    ],
    runs: [
      { id: 'R-0142', trigger: '새 영상 14장 (묶음 B-2026-120)', batchId: 'B-2026-120', startedAt: T(2026, 11, 21, 2, 10), durs: [6, 11, 68, 9, 8], result: 'deployed', version: 'v1.8.0', metrics: { auc: 0.912, sens: 0.904, spec: 0.872 }, prev: { v: 'v1.7.0', auc: 0.905, sens: 0.897, spec: 0.866 }, epochs: 24 },
      { id: 'R-0141', trigger: '새 영상 10장 (묶음 B-2026-119)', batchId: 'B-2026-119', startedAt: T(2026, 11, 14, 1, 10), durs: [5, 10, 66, 10], result: 'held', failAt: 3, failMsg: 'AUC 0.899 — 운영 버전 v1.7.0(0.905)보다 낮음', metrics: { auc: 0.899, sens: 0.892, spec: 0.861 }, prev: { v: 'v1.7.0', auc: 0.905, sens: 0.897, spec: 0.866 }, epochs: 24 },
      { id: 'R-0140', trigger: '새 영상 27장 (묶음 B-2026-117·118)', batchId: 'B-2026-118', startedAt: T(2026, 10, 30, 1, 5), durs: [7, 12, 69, 9, 6], result: 'deployed', version: 'v1.7.0', metrics: { auc: 0.905, sens: 0.897, spec: 0.866 }, prev: { v: 'v1.6.2', auc: 0.897, sens: 0.889, spec: 0.861 }, epochs: 24 },
      { id: 'R-0139', trigger: '새 영상 11장 (묶음 B-2026-117)', batchId: 'B-2026-117', startedAt: T(2026, 10, 18, 2, 0), durs: [5, 7], result: 'failed', failAt: 1, failMsg: '저장 공간 부족 — 연구실 서버 /data 사용량 95%', epochs: 0 },
      { id: 'R-0138', trigger: '정기 재학습 (분기)', batchId: null, startedAt: T(2026, 9, 2, 1, 20), durs: [8, 13, 71, 9, 4], result: 'deployed', version: 'v1.6.2', metrics: { auc: 0.897, sens: 0.889, spec: 0.861 }, prev: { v: 'v1.5.4', auc: 0.893, sens: 0.884, spec: 0.858 }, epochs: 30 }
    ],
    alerts: (function () {
      var open = [
        { id: 'A-0031', sev: 'incident', title: '엣지 장비 2호 연결 끊김 — 모델 동기화 실패', stage: '배포', at: T(2026, 12, 14, 8, 42), device: 'EDGE-02', status: 'open', cause: '장비 네트워크 응답 없음(마지막 응답 08:37). v1.8.0 동기화를 3회 다시 시도했으나 실패', impact: '검진 센터 2층 장비가 이전 모델 v1.7.0으로 추론 중', log: [{ at: T(2026, 12, 14, 8, 42), text: '자동 재시도 3회 실패', who: '파이프라인' }] },
        { id: 'A-0030', sev: 'warn', title: '외장 HDD #2 사용량 82%', stage: '저장', at: T(2026, 12, 13, 2, 31), status: 'open', cause: '보관 기간 30일 중 백업 15회분이 쌓임', impact: '약 9일 뒤 백업 공간 부족 예상', log: [] }
      ];
      var done = [
        ['A-0029', 'info', '정기 백업 완료 · 외장 HDD #1 · 12.4GB', '저장', T(2026, 12, 13, 2, 22)],
        ['A-0028', 'warn', '추론 지연 p95 410ms (기준 400ms) — 엣지 장비 1호', '추론', T(2026, 12, 9, 14, 6)],
        ['A-0027', 'info', '구성요소 업데이트 확인 — 2개 업데이트 있음', '설정', T(2026, 12, 2, 9, 0)],
        ['A-0026', 'incident', '엣지 장비 1호 재부팅 후 연결 복구', '배포', T(2026, 11, 28, 18, 44)],
        ['A-0025', 'info', 'v1.8.0 배포 완료 · 엣지 장비 1대 동기화', '배포', T(2026, 11, 21, 3, 52)],
        ['A-0024', 'warn', '평가 기준 미달 — 실행 R-0141 배포 보류', '평가', T(2026, 11, 14, 2, 41)],
        ['A-0023', 'info', '정기 백업 완료 · 외장 HDD #2 · 11.9GB', '저장', T(2026, 11, 12, 2, 19)],
        ['A-0022', 'warn', '학습 시간 초과 경고 (1시간 20분)', '학습', T(2026, 11, 7, 3, 2)],
        ['A-0021', 'info', 'v1.7.0 배포 완료 · 엣지 장비 2대 동기화', '배포', T(2026, 10, 30, 2, 48)],
        ['A-0020', 'incident', '전처리 실패 — 저장 공간 부족(R-0139)', '전처리', T(2026, 10, 18, 2, 12)],
        ['A-0019', 'info', '연구실 서버 /data 정리 — 412GB 확보', '저장', T(2026, 10, 18, 10, 31)],
        ['A-0018', 'warn', '접근 시도 실패 5회 — 열람자 계정 잠금', '보안', T(2026, 10, 9, 21, 17)],
        ['A-0017', 'info', '암호화 키 교체 완료', '보안', T(2026, 9, 30, 9, 5)],
        ['A-0016', 'info', 'v1.6.2 배포 완료 · 엣지 장비 2대 동기화', '배포', T(2026, 9, 2, 3, 5)]
      ];
      return open.concat(done.map(function (d) { return { id: d[0], sev: d[1], title: d[2], stage: d[3], at: d[4], status: 'resolved', cause: '—', impact: '—', log: [{ at: d[4] + 37 * MIN, text: '확인 처리', who: '오태경' }] }; }));
    })(),
    devices: [
      { id: 'EDGE-01', name: '엣지 장비 1호', place: '안과 외래 판독실', ip: '10.20.4.21', state: 'online', version: 'v1.8.0', p95: 312, perMin: 41, lastAt: T(2026, 12, 14, 9, 10), cpu: 'Intel N100 (4코어, 3.4GHz)', mem: '8GB', gpu: '없음', disk: '256GB SSD (사용 38%)', os: 'Ubuntu 22.04 LTS' },
      { id: 'EDGE-02', name: '엣지 장비 2호', place: '검진 센터 2층', ip: '10.20.7.14', state: 'offline', version: 'v1.7.0', p95: 338, perMin: 0, lastAt: T(2026, 12, 14, 8, 37), cpu: 'Intel N100 (4코어, 3.4GHz)', mem: '8GB', gpu: '없음', disk: '256GB SSD (사용 44%)', os: 'Ubuntu 22.04 LTS' }
    ],
    backups: [
      { id: 'BK-0062', at: T(2026, 12, 13, 2, 0), target: '외장 HDD #1', size: '12.4GB', dur: '22분', status: 'done', kind: '정기' },
      { id: 'BK-0061', at: T(2026, 12, 12, 2, 0), target: '외장 HDD #2', size: '12.3GB', dur: '21분', status: 'done', kind: '정기' },
      { id: 'BK-0060', at: T(2026, 12, 11, 2, 0), target: '외장 HDD #1', size: '12.3GB', dur: '34분', status: 'slow', kind: '정기' },
      { id: 'BK-0059', at: T(2026, 12, 10, 2, 0), target: '외장 HDD #2', size: '12.2GB', dur: '21분', status: 'done', kind: '정기' },
      { id: 'BK-0058', at: T(2026, 12, 9, 15, 26), target: '외장 HDD #1', size: '12.2GB', dur: '20분', status: 'done', kind: '수동' },
      { id: 'BK-0057', at: T(2026, 12, 9, 2, 0), target: '외장 HDD #2', size: '12.1GB', dur: '22분', status: 'done', kind: '정기' }
    ],
    storage: { server: { used: 1438, total: 3840 }, hdd1: { used: 1182, total: 2000 }, hdd2: { used: 1641, total: 2000 }, schedule: '02:00', keep: '30', scope: { images: true, models: true, logs: true, db: false } },
    users: [
      { id: 'U1', name: '오태경', email: 'tk.oh@lab.example', role: 'admin', lastAt: T(2026, 12, 14, 9, 2), status: 'active' },
      { id: 'U2', name: '한지수', email: 'jisu.han@lab.example', role: 'researcher', lastAt: T(2026, 12, 14, 8, 51), status: 'active' },
      { id: 'U3', name: '박서윤', email: 'seoyun.park@lab.example', role: 'researcher', lastAt: T(2026, 12, 11, 17, 26), status: 'active' },
      { id: 'U4', name: '이도현', email: 'dohyun.lee@lab.example', role: 'viewer', lastAt: T(2026, 12, 3, 10, 14), status: 'active' },
      { id: 'U5', name: '최민재', email: 'minjae.choi@lab.example', role: 'researcher', lastAt: null, status: 'invited' }
    ],
    security: { atRest: 'AES-256', transit: 'TLS 1.3', keyAt: T(2026, 9, 30, 9, 5), keyId: 'kms-key-07' },
    settings: { env: 'onprem', trigger: 'count', count: 10, weekly: '일요일 01:00', minSens: '0.90', aucNotLower: true, autoDeploy: true, ch: { screen: true, email: true, messenger: false }, email: 'mlops-alert@lab.example', webhook: 'https://hooks.lab.example/angyeol', updatePolicy: 'approve', checkedAt: T(2026, 12, 2, 9, 0),
      components: [
        { name: '학습 엔진 (PyTorch)', cur: '2.5.1', latest: '2.5.1' },
        { name: '추론 런타임 (ONNX Runtime)', cur: '1.19.2', latest: '1.20.1' },
        { name: '파이프라인 실행기', cur: '0.9.4', latest: '0.9.4' },
        { name: '실험 기록 (MLflow)', cur: '2.17.0', latest: '2.18.0' }
      ] },
    account: { name: '한지수', org: '안과 영상 연구실', email: 'jisu.han@lab.example', nReflected: true, nResult: true, nWeekly: false },
    notes: {},
    workspace: '안저 분석 과제 2026'
  };

  SEED.runs.forEach(function (r) { r.env = 'onprem'; r.doneAt = r.startedAt + r.durs.reduce(function (a, b) { return a + b; }, 0) * MIN; });

  /* ---------- 저장 ---------- */
  var Store = {
    get: function (k) {
      try { var v = localStorage.getItem(NS + k); if (v != null) return JSON.parse(v); } catch (e) { /* 손상 시 초기값 */ }
      return clone(SEED[k]);
    },
    set: function (k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch (e) { /* 용량 초과 */ } },
    reset: function () { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(NS) === 0) localStorage.removeItem(k); }); try { sessionStorage.removeItem(NS + 'session'); } catch (e) { } }
  };

  /* ---------- 형식 ---------- */
  function pad(n) { return String(n).padStart(2, '0'); }
  function fmt(ts) { if (!ts) return '—'; var d = new Date(ts); return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function fmtDate(ts) { var d = new Date(ts); return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()); }
  function fmtTime(ts) { var d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function fmtTimeS(ts) { var d = new Date(ts); return fmtTime(ts) + ':' + pad(d.getSeconds()); }
  function durText(min) { if (min == null) return '—'; if (min < 1) return '1분 미만'; var h = Math.floor(min / 60), m = Math.round(min % 60); return h ? h + '시간 ' + (m ? m + '분' : '') : m + '분'; }
  function secText(s) { s = Math.max(0, Math.round(s)); return s < 60 ? s + '초' : Math.floor(s / 60) + '분 ' + (s % 60) + '초'; }
  function n3(x) { return x == null ? '—' : x.toFixed(3); }
  function delta(a, b) { var d = +(a - b).toFixed(3); return (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(3); }
  function comma(n) { return Number(n).toLocaleString('ko-KR'); }

  /* ---------- 실행 상태 계산 ---------- */
  function nextRunId(runs) { var m = 142; runs.forEach(function (r) { var n = parseInt(r.id.slice(2), 10); if (n > m) m = n; }); return 'R-' + String(m + 1).padStart(4, '0'); }
  function nextBatchId(bs) { var m = 120; bs.forEach(function (b) { var n = parseInt(b.id.split('-')[2], 10); if (n > m) m = n; }); return 'B-2026-' + (m + 1); }
  function nextVersion(models) {
    var best = [0, 0, 0];
    models.forEach(function (m) { var p = m.v.slice(1).split('.').map(Number); for (var i = 0; i < 3; i++) { if (p[i] > best[i]) { best = p; break; } if (p[i] < best[i]) break; } });
    return 'v' + best[0] + '.' + (best[1] + 1) + '.0';
  }
  function activeModel(models) { models = models || Store.get('models'); return models.filter(function (m) { return m.status === 'active'; })[0] || models[0]; }

  /* 실행 한 건의 단계 목록: [{name, st:'done'|'active'|'wait'|'fail'|'hold'|'skip'|'approve', at, dur}] */
  function stagesOf(r, now) {
    now = now || Date.now();
    if (r.kind === 'rollback') return [];
    var out = [];
    if (!r.sim) {
      var t = r.startedAt;
      for (var i = 0; i < 5; i++) {
        var d = r.durs[i];
        if (d == null) { out.push({ i: i, name: STAGES[i].name, st: r.result === 'held' && i === 4 ? 'skip' : 'skip', at: null, dur: null }); continue; }
        var st = 'done';
        if (r.result === 'failed' && i === r.failAt) st = 'fail';
        if (r.result === 'held' && i === r.failAt) st = 'hold';
        out.push({ i: i, name: STAGES[i].name, st: st, at: t, dur: durText(d), real: STAGES[i].real });
        t += d * MIN;
      }
      return out;
    }
    var el = now - r.startedAt, acc = 0;
    for (var k = 0; k < 5; k++) {
      var ms = STAGES[k].sec * 1000, s = { i: k, name: STAGES[k].name, at: null, dur: null, real: STAGES[k].real, sim: true };
      if (k < 4) {
        if (el >= acc + ms) { s.st = 'done'; s.at = r.startedAt + acc; s.dur = STAGES[k].real; }
        else if (el >= acc) { s.st = 'active'; s.at = r.startedAt + acc; s.left = (acc + ms - el) / 1000; s.pct = (el - acc) / ms; }
        else s.st = 'wait';
        if (k === 3 && s.st === 'done' && r.result === 'held') s.st = 'hold';
      } else {
        if (r.result === 'held') s.st = 'skip';
        else if (r.result === 'deployed') { s.st = 'done'; s.at = r.deployStart; s.dur = STAGES[4].real; }
        else if (r.result === 'awaiting') s.st = 'approve';
        else if (r.deployStart && now >= r.deployStart) { s.st = 'active'; s.at = r.deployStart; s.left = (r.deployStart + DEPLOY_MS - now) / 1000; s.pct = (now - r.deployStart) / DEPLOY_MS; }
        else s.st = 'wait';
      }
      out.push(s); acc += ms;
    }
    return out;
  }
  function currentStage(r, now) {
    var st = stagesOf(r, now);
    for (var i = 0; i < st.length; i++) if (st[i].st === 'active' || st[i].st === 'approve' || st[i].st === 'fail' || st[i].st === 'hold') return st[i];
    return null;
  }
  function runStatus(r) {
    if (r.kind === 'rollback') return { key: 'rollback', label: '롤백', cls: 'hold' };
    switch (r.result) {
      case 'deployed': return { key: 'deployed', label: '배포됨', cls: 'ok' };
      case 'held': return { key: 'held', label: '배포 보류', cls: 'hold' };
      case 'failed': return { key: 'failed', label: '실패', cls: 'bad' };
      case 'awaiting': return { key: 'awaiting', label: '승인 대기', cls: 'wait' };
      default: return { key: 'running', label: '진행 중', cls: 'run' };
    }
  }
  function runDuration(r, now) {
    if (r.kind === 'rollback') return '—';
    if (!r.sim) return durText(r.durs.reduce(function (a, b) { return a + b; }, 0));
    if (!r.doneAt) return '진행 중 · 실제 예상 약 1시간 40분';
    return r.result === 'held' ? '약 1시간 35분' : '약 1시간 40분';
  }
  /* 묶음 상태: waiting · training · reflected · held */
  function batchStatus(b, runs, now) {
    if (!b.runId || !b.sim) return { key: b.status, version: b.version };
    var r = (runs || Store.get('runs')).filter(function (x) { return x.id === b.runId; })[0];
    if (!r) return { key: 'waiting', version: null };
    if (r.result === 'deployed') return { key: 'reflected', version: r.version };
    if (r.result === 'held') return { key: 'held', version: null };
    var el = (now || Date.now()) - r.startedAt;
    return { key: el < 8000 ? 'waiting' : 'training', version: null };
  }
  var BATCH_LABEL = { waiting: ['학습 대기', 'wait'], training: ['학습 중', 'run'], reflected: ['학습 반영됨', 'ok'], held: ['반영 보류', 'hold'] };

  /* ---------- 시뮬레이션 진행(두 페이지 어디서든 같은 결과) ---------- */
  var listeners = [];
  function addAlert(alerts, a) {
    var m = 31; alerts.forEach(function (x) { var n = parseInt(x.id.slice(2), 10); if (n > m) m = n; });
    a.id = 'A-' + String(m + 1).padStart(4, '0'); a.log = a.log || []; alerts.unshift(a); return a;
  }
  function tick(now) {
    now = now || Date.now();
    var runs = Store.get('runs'), events = [], dirty = false, settings = null;
    runs.forEach(function (r) {
      if (!r.sim || r.result === 'deployed' || r.result === 'held') return;
      if (!r.decided && now >= r.startedAt + EVAL_END) {
        r.decided = true; dirty = true;
        settings = settings || Store.get('settings');
        if (!r.pass) {
          r.result = 'held'; r.doneAt = r.startedAt + EVAL_END;
          var al = Store.get('alerts');
          addAlert(al, { sev: 'warn', title: '평가 기준 미달 — 실행 ' + r.id + ' 배포 보류', stage: '평가', at: r.doneAt, status: 'open', runId: r.id, cause: 'AUC ' + n3(r.metrics.auc) + ' — 운영 버전 ' + r.prev.v + '(' + n3(r.prev.auc) + ')보다 낮음, 민감도 ' + n3(r.metrics.sens) + ' (기준 0.90)', impact: '운영 버전 ' + r.prev.v + ' 유지. 묶음 ' + (r.batchId || '') + ' 반영 보류' });
          Store.set('alerts', al);
          events.push({ type: 'held', run: r });
        } else if (settings.autoDeploy) { r.deployStart = r.startedAt + EVAL_END; }
        else {
          r.result = 'awaiting';
          var al2 = Store.get('alerts');
          addAlert(al2, { sev: 'info', title: '배포 승인 대기 — 실행 ' + r.id + ' (기준 통과)', stage: '배포', at: r.startedAt + EVAL_END, status: 'open', runId: r.id, cause: '설정이 \'승인 후 배포\'', impact: '승인 전까지 운영 버전 유지' });
          Store.set('alerts', al2);
          events.push({ type: 'awaiting', run: r });
        }
      }
      if (r.deployStart && r.result !== 'deployed' && now >= r.deployStart + DEPLOY_MS) {
        dirty = true; deploy(r, r.deployStart + DEPLOY_MS); events.push({ type: 'deployed', run: r });
      }
    });
    if (dirty) Store.set('runs', runs);
    /* 장애 재시도·장비 동기화·백업 진행 */
    var alerts = Store.get('alerts'), aDirty = false, devices = Store.get('devices'), dDirty = false;
    alerts.forEach(function (a) {
      if (a.retryAt && a.status === 'retrying' && now >= a.retryAt + 2000) {
        a.status = 'resolved'; a.resolvedAt = a.retryAt + 2000; a.log.unshift({ at: a.resolvedAt, text: '재시도 성공 — 복구됨', who: '오태경' }); aDirty = true;
        if (a.device) devices.forEach(function (d) { if (d.id === a.device) { d.state = 'online'; d.version = activeModel().v; d.lastAt = a.resolvedAt; d.perMin = 36; dDirty = true; } });
        events.push({ type: 'recovered', alert: a });
      }
    });
    devices.forEach(function (d) {
      if (d.syncAt && now >= d.syncAt + 1500) { d.syncAt = null; d.state = 'online'; d.version = activeModel().v; d.lastAt = now; if (!d.perMin) d.perMin = 30; if (!d.p95) d.p95 = 318; dDirty = true; events.push({ type: 'synced', device: d }); alerts.forEach(function (a) { if (a.device === d.id && a.status !== 'resolved') { a.status = 'resolved'; a.resolvedAt = now; a.log.unshift({ at: now, text: '모델 동기화로 복구됨', who: '오태경' }); aDirty = true; } }); }
      if (d.state === 'pending' && d.addedAt && now >= d.addedAt + 3000) { d.state = 'online'; d.lastAt = d.addedAt + 3000; dDirty = true; }
    });
    if (aDirty) Store.set('alerts', alerts);
    if (dDirty) Store.set('devices', devices);
    var backups = Store.get('backups'), bDirty = false;
    backups.forEach(function (b) { if (b.status === 'running' && now >= b.at + 2000) { b.status = 'done'; b.dur = '18분'; bDirty = true; events.push({ type: 'backup', backup: b }); } });
    if (bDirty) {
      Store.set('backups', backups);
      var stg = Store.get('storage'); var key = backups[0].target.indexOf('#1') > 0 ? 'hdd1' : 'hdd2'; stg[key].used = Math.min(stg[key].total, stg[key].used + 12); Store.set('storage', stg);
    }
    events.forEach(function (e) { listeners.forEach(function (fn) { fn(e); }); });
    return events;
  }
  function deploy(r, at) {
    var models = Store.get('models'), v = nextVersion(models);
    models.forEach(function (m) { if (m.status === 'active') m.status = 'standby'; });
    var prevImgs = activeModel(Store.get('models')).images;
    models.unshift({ v: v, status: 'active', deployedAt: at, auc: r.metrics.auc, sens: r.metrics.sens, spec: r.metrics.spec, lat: 305, images: prevImgs + (r.count || 0), runId: r.id, batches: r.batchId ? [r.batchId] : [] });
    Store.set('models', models);
    r.result = 'deployed'; r.version = v; r.doneAt = at;
    var devices = Store.get('devices'); devices.forEach(function (d) { if (d.state === 'online') d.version = v; }); Store.set('devices', devices);
    var al = Store.get('alerts');
    addAlert(al, { sev: 'info', title: v + ' 배포 완료 · 연결된 엣지 장비 동기화', stage: '배포', at: at, status: 'resolved', runId: r.id, cause: '평가 기준 통과(AUC ' + delta(r.metrics.auc, r.prev.auc) + ')', impact: '운영 버전 ' + r.prev.v + ' → ' + v, log: [{ at: at, text: '자동 배포', who: '파이프라인' }] });
    Store.set('alerts', al);
  }
  /* 새 실행 시작 */
  function startRun(opts) {
    var runs = Store.get('runs'), act = activeModel(), id = nextRunId(runs);
    var pass = opts.kind !== 'lowq';
    var m = opts.kind === 'lowq' ? { auc: +(act.auc - 0.009).toFixed(3), sens: +(act.sens - 0.011).toFixed(3), spec: +(act.spec - 0.004).toFixed(3) }
      : opts.kind === 'manual' ? { auc: +(act.auc + 0.002).toFixed(3), sens: +(act.sens + 0.003).toFixed(3), spec: +(act.spec + 0.001).toFixed(3) }
        : { auc: +(act.auc + 0.009).toFixed(3), sens: +(act.sens + 0.009).toFixed(3), spec: +(act.spec + 0.006).toFixed(3) };
    var r = { id: id, sim: true, env: Store.get('settings').env, kind: opts.kind, trigger: opts.trigger, batchId: opts.batchId || null, count: opts.count || 0, startedAt: opts.at || Date.now(), pass: pass, metrics: m, prev: { v: act.v, auc: act.auc, sens: act.sens, spec: act.spec }, epochs: 24 };
    runs.unshift(r); Store.set('runs', runs); return r;
  }
  function approveRun(id) {
    var runs = Store.get('runs'); runs.forEach(function (r) { if (r.id === id && r.result === 'awaiting') { r.result = null; r.deployStart = Date.now(); } }); Store.set('runs', runs);
    var al = Store.get('alerts'); al.forEach(function (a) { if (a.runId === id && a.status === 'open' && a.sev === 'info') { a.status = 'resolved'; a.log.unshift({ at: Date.now(), text: '배포 승인', who: '오태경' }); } }); Store.set('alerts', al);
  }
  function switchVersion(targetV, why) {
    var models = Store.get('models'), cur = activeModel(models);
    if (!cur || cur.v === targetV) return null;
    models.forEach(function (m) { if (m.v === cur.v) m.status = why === 'rollback' ? 'rolledback' : 'standby'; if (m.v === targetV) { m.status = 'active'; } });
    Store.set('models', models);
    var runs = Store.get('runs'), id = nextRunId(runs);
    runs.unshift({ id: id, kind: 'rollback', trigger: (why === 'rollback' ? '롤백 ' : '버전 전환 ') + cur.v + ' → ' + targetV, startedAt: Date.now(), result: 'rollback', version: targetV, durs: [] });
    Store.set('runs', runs);
    var devices = Store.get('devices'); devices.forEach(function (d) { if (d.state === 'online') d.version = targetV; }); Store.set('devices', devices);
    var al = Store.get('alerts');
    addAlert(al, { sev: 'info', title: (why === 'rollback' ? '롤백 완료 · ' : '버전 전환 · ') + cur.v + ' → ' + targetV, stage: '배포', at: Date.now(), status: 'resolved', cause: '운영자 요청', impact: '운영 버전 ' + targetV, log: [{ at: Date.now(), text: why === 'rollback' ? '롤백' : '전환', who: '오태경' }] });
    Store.set('alerts', al);
    return { from: cur.v, to: targetV };
  }

  /* ---------- 결과(영상별) ---------- */
  function resultsFor(b) {
    var notes = Store.get('notes');
    return (b.images || []).map(function (im, i) {
      var g = IMG_GRADE[im.img]; var lowq = /lowq/.test(im.img || '');
      return { i: i, file: im.file, img: im.img, thumb: im.thumb || null, grade: lowq ? null : (g == null ? 0 : g), gradeLabel: lowq ? '판독 어려움(화질)' : GRADE[g == null ? 0 : g], p: lowq ? +(0.31 + (i % 4) * 0.04).toFixed(2) : prob(i, g == null ? 0 : g), model: b.modelAt || 'v1.8.0', note: notes[b.id + '/' + im.file] || '' };
    });
  }

  /* ---------- 성능 추이(하루 단위) ---------- */
  function rnd(seed) { var x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); }
  var METRICS = { auc: { label: 'AUC', base: 0.90, fmt: n3, better: 'up' }, sens: { label: '민감도', base: 0.90, fmt: n3, better: 'up' }, spec: { label: '특이도', base: 0.85, fmt: n3, better: 'up' }, lat: { label: '추론 지연 p95', base: 400, fmt: function (x) { return Math.round(x) + 'ms'; }, better: 'down', unit: 'ms' } };
  function series(metric, days, now) {
    now = now || Date.now();
    var models = Store.get('models').slice().sort(function (a, b) { return a.deployedAt - b.deployedAt; });
    var deploys = models.filter(function (m) { return m.status !== 'rolledback' || true; });
    var start = new Date(now); start.setHours(0, 0, 0, 0); start = start.getTime() - (days - 1) * 86400000;
    var pts = [], prev = [], dates = [];
    var runs = Store.get('runs').filter(function (r) { return r.kind === 'rollback'; });
    function activeAt(t) {
      var act = null;
      deploys.forEach(function (m) { if (m.deployedAt <= t + 86399999) act = m; });
      runs.forEach(function (r) { if (r.startedAt <= t + 86399999) { var tv = r.version; models.forEach(function (m) { if (m.v === tv && (!act || r.startedAt >= act.deployedAt)) act = m; }); } });
      return act || models[0];
    }
    for (var i = 0; i < days; i++) {
      var t = start + i * 86400000, m = activeAt(t), idx = models.indexOf(m), pm = models[Math.max(0, idx - 1)];
      var age = (t - m.deployedAt) / 86400000, n = (rnd(t / 86400000 + ({ auc: 0, sens: 101, spec: 211, lat: 307 })[metric]) - 0.5);
      var base = m[metric], pb = pm[metric];
      var v, p;
      if (metric === 'lat') { v = base + n * 14 + Math.max(0, age) * 0.15; p = pb + n * 12 + 6; }
      else { v = base + n * 0.006 - Math.max(0, age) * 0.00012; p = pb + n * 0.005 - Math.max(0, age) * 0.0001; }
      pts.push(v); prev.push(p); dates.push(t);
    }
    var marks = models.filter(function (m) { return m.deployedAt >= start; }).map(function (m) { return { t: m.deployedAt, label: m.v }; });
    return { cur: pts, prev: prev, dates: dates, marks: marks, base: METRICS[metric].base };
  }
  function lossCurve(r) {
    var n = r.epochs || 24, tr = [], va = [];
    for (var i = 0; i < n; i++) { var x = i / (n - 1); tr.push(0.92 * Math.exp(-3.1 * x) + 0.16 + (rnd(i + 3) - 0.5) * 0.012); va.push(0.95 * Math.exp(-2.6 * x) + 0.21 + (rnd(i + 11) - 0.5) * 0.02 + (x > 0.8 ? (x - 0.8) * 0.05 : 0)); }
    return { tr: tr, va: va };
  }

  W.AG = {
    NS: NS, STAGES: STAGES, SAMPLES: SAMPLES, GRADE: GRADE, METRICS: METRICS, BATCH_LABEL: BATCH_LABEL, Store: Store, T: T, MIN: MIN,
    fmt: fmt, fmtDate: fmtDate, fmtTime: fmtTime, fmtTimeS: fmtTimeS, durText: durText, secText: secText, n3: n3, delta: delta, comma: comma,
    stagesOf: stagesOf, currentStage: currentStage, runStatus: runStatus, runDuration: runDuration, batchStatus: batchStatus,
    tick: tick, startRun: startRun, approveRun: approveRun, switchVersion: switchVersion, activeModel: activeModel, nextBatchId: nextBatchId,
    resultsFor: resultsFor, series: series, lossCurve: lossCurve, addAlert: addAlert,
    onEvent: function (fn) { listeners.push(fn); }
  };
})(window);
