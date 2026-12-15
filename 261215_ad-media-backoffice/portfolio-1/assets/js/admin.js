/* 관리자 화면: 수집 현황 · 매체 계정 전체 · 사용자·권한 · 지표·매체 설정 */
(function (W) {
  'use strict';
  var D = W.D, U = W.U, $ = U.$, $$ = U.$$, esc = U.esc;
  var NAV = [
    { id: 'jobs', name: '수집 현황', icon: 'clock' }, { id: 'media-accounts', name: '매체 계정 전체', icon: 'layers' },
    { id: 'users', name: '사용자·권한', icon: 'users' }, { id: 'settings', name: '지표·매체 설정', icon: 'sliders' }
  ];
  if (U.loggedOut()) { D.sset('session', { out: true, back: 'admin.html' + (location.hash || '#/jobs') }); location.replace('index.html#/login'); return; }
  var shellOn = false;
  function ensureShell() { if (!shellOn) { U.shell({ page: 'admin', nav: NAV, sectionTitle: '최근 실패 작업' }); shellOn = true; } sideFails(); }
  function sideFails() {
    var f = D.jobs().filter(function (j) { return j.status === 'failed'; });
    $('#sb-sub').innerHTML = f.length ? f.slice(0, 3).map(function (j) { var a = D.account(j.acc); return '<a class="sb-item" href="#/jobs/' + j.id + '"><span class="label">' + D.MEDIA_NAME[a.media] + ' ' + a.acct + '</span></a>'; }).join('') : '<p class="sb-heading" style="color:var(--muted-strong)">실패 작업 없음</p>';
  }
  function view(screen, html) { var v = $('#view'); v.innerHTML = '<div data-screen="' + screen + '">' + html + '</div>'; return v.firstChild; }
  function person(p, sub) {
    var av = p.img ? '<img class="av24" src="' + p.img + '" alt="">' : '<span class="av24" style="display:inline-flex;align-items:center;justify-content:center;background:#e4e4e7;font-size:11px;font-weight:600" aria-hidden="true">' + esc(p.name.slice(0, 1)) + '</span>';
    return '<span class="who">' + av + (sub ? '<span class="two"><span>' + esc(p.name) + '</span><small>' + esc(sub) + '</small></span>' : esc(p.name)) + '</span>';
  }
  function denied() {
    view('denied', '<h1 class="h1">관리자 화면에 들어갈 권한이 없습니다</h1><p class="sub" style="margin-top:8px;font-size:14px">현재 역할: ' + D.ROLE_NAME[D.myRole()] + '. 관리자 역할이 있는 계정만 수집 현황·계정 전체·권한·설정을 볼 수 있습니다.</p><div style="margin-top:24px"><a class="btn btn-dark" href="index.html#/dashboard">운영 화면으로</a></div>');
  }
  function adminOnly(fn) { return function (a) { ensureShell(); if (!D.isAdmin()) { U.setNav(''); denied(); return; } fn(a); }; }

  /* ── A1 수집 현황 ───────────── */
  var RUNS = [['2026.12.15', '2026.12.15 06:00 실행 (12.14 데이터)'], ['2026.12.14', '2026.12.14 06:00 실행 (12.13 데이터)'], ['2026.12.13', '2026.12.13 06:00 실행 (12.12 데이터)']];
  function pastJobs(run) {
    var off = run === '2026.12.14' ? 1 : 2;
    return D.accounts().filter(function (a) { return !a.fresh && a.enabled; }).map(function (a, i) {
      var s = (a.acct.length * 7 + i * 13 + off * 5) % 60;
      return { id: 'p' + off + a.id, acc: a.id, start: '06:00:' + D.pad(4 + i), rows: 700 + ((i + 3) * 389 * (off + 1)) % 2400, dur: (30 + s) + '초', status: 'success', manual: run === '2026.12.14' && a.id === 'a9', note: run === '2026.12.14' && a.id === 'a9' ? '1차 실패 → 06:31 자동 재시도 성공' : '' };
    });
  }
  function jobs(args) {
    U.setNav('jobs');
    var run = '2026.12.15', filter = 'all';
    var root = view('jobs',
      '<div class="title-row" style="align-items:flex-end"><div><h1 class="h1">수집 현황</h1><p class="sub" style="margin-top:4px" data-next-run></p></div><div class="actions">' +
      U.select('id="run-pick" data-run-date', RUNS, run, '실행 날짜') + '<button type="button" class="btn btn-dark" data-primary>' + U.ico('refresh', 'ico-16') + '<span data-retry-all-label>실패 건 재수집</span></button></div></div>' +
      '<div class="stats" data-summary-host></div>' +
      '<section class="sec"><div class="sec-head"><div><h2 class="h2">계정별 수집 작업</h2><p class="sub" data-run-sub></p></div><div class="ctrls">' + U.select('id="job-filter" data-job-filter', [['all', '전체 상태'], ['failed', '실패'], ['running', '진행 중'], ['waiting', '수집 대기'], ['success', '성공']], 'all', '상태') + '</div></div><div data-jobs-table></div></section>');
    function list() { return run === '2026.12.15' ? D.jobs() : pastJobs(run); }
    function render() {
      var js = list(), cnt = { success: 0, failed: 0, running: 0, waiting: 0 }, enabled = D.accounts().filter(function (a) { return a.enabled; }).length;
      js.forEach(function (j) { cnt[j.status]++; });
      $('[data-next-run]', root).textContent = '매일 ' + D.schedule().time + ' 전일자 수집 · 다음 실행 ' + D.nextRun() + ' · 대상 ' + enabled + '개 계정';
      $('[data-summary-host]', root).innerHTML = [['success', '성공'], ['failed', '실패'], ['running', '진행 중'], ['waiting', '수집 대기']].map(function (s) {
        return '<div data-stat-cell><hr class="hr"><div class="stat-name">' + s[1] + '</div><div class="stat-val"><span data-summary="' + s[0] + '">' + cnt[s[0]] + '</span><span style="font-size:14px;font-weight:500;color:var(--muted)"> 건</span></div><div class="stat-foot"><span class="muted">작업 ' + js.length + '건 중</span></div></div>';
      }).join('');
      $('[data-run-sub]', root).textContent = RUNS.filter(function (r) { return r[0] === run; })[0][1] + ' · 계정마다 작업 1건';
      var pb = $('[data-primary]', root); pb.disabled = !cnt.failed; $('[data-retry-all-label]', root).textContent = '실패 건 재수집' + (cnt.failed ? ' (' + cnt.failed + ')' : '');
      var rows = js.filter(function (j) { return filter === 'all' || j.status === filter; });
      var host = $('[data-jobs-table]', root);
      if (!rows.length) { host.innerHTML = '<div class="empty" style="border-top:1px solid var(--line);margin-top:16px"><p class="h2">' + ({ failed: '실패한 작업이 없습니다', running: '진행 중인 작업이 없습니다', waiting: '대기 중인 작업이 없습니다', success: '성공한 작업이 없습니다' })[filter] + '</p><p>' + RUNS.filter(function (r) { return r[0] === run; })[0][1] + ' 기준입니다.</p><button type="button" class="btn" data-clear>전체 상태 보기</button></div>'; $('[data-clear]', host).addEventListener('click', function () { filter = 'all'; $('[data-job-filter]', root).value = 'all'; render(); }); return; }
      host.innerHTML = '<div class="tbl-wrap"><div class="tbl-in"><table><thead><tr><th>계정 ID</th><th>매체</th><th>상태</th><th><span class="sr">작업</span></th><th>마케터</th><th>고객사</th><th>실행 시각</th><th class="r">건수</th><th class="r">소요</th></tr></thead><tbody>' +
        rows.map(function (j) {
          var a = D.account(j.acc); if (!a) return '';
          var c = D.client(a.client), sub = j.status === 'failed' ? j.err : j.status === 'waiting' ? j.err : j.status === 'running' ? '재수집 진행 중' : j.note || (j.manual ? '수동 재수집 ' + j.start.slice(0, 5) : '');
          return '<tr data-job-row="' + j.id + '" data-status="' + j.status + '"><td style="font-weight:500">' + a.acct + '</td><td>' + D.MEDIA_NAME[a.media] + '</td>' +
            '<td><span class="two" style="white-space:normal;min-width:200px;max-width:280px">' + U.status(j.status) + (sub ? '<small style="margin-top:4px">' + esc(sub) + '</small>' : '') + '</span></td>' +
            '<td>' + (j.status === 'failed' ? '<button type="button" class="btn btn-sm" data-retry="' + j.id + '">' + U.ico('refresh', 'ico-16') + '재수집</button>' : '<span class="muted">—</span>') + '</td>' +
            '<td>' + person(D.PEOPLE[a.owner]) + '</td><td><span class="who"><img class="av24" src="' + c.img + '" alt="">' + c.name + '</span></td><td class="dim">' + (j.start === '—' ? '—' : run + ' ' + j.start) + '</td><td class="r">' + (j.rows ? D.int(j.rows) : '—') + '</td><td class="r dim">' + j.dur + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';
      $$('[data-retry]', host).forEach(function (b) { b.addEventListener('click', function () { confirmRetry([b.getAttribute('data-retry')], again); }); });
    }
    function again() { if (document.contains(root)) render(); }
    render();
    $('[data-run-date]', root).addEventListener('change', function () { run = this.value; render(); });
    $('[data-job-filter]', root).addEventListener('change', function () { filter = this.value; render(); });
    $('[data-primary]', root).addEventListener('click', function () { var ids = D.jobs().filter(function (j) { return j.status === 'failed'; }).map(function (j) { return j.id; }); if (ids.length) confirmRetry(ids, again); });
  }
  /* 재수집 확인 → 진행 → 성공 (수집 현황·작업 상세 공용) */
  function confirmRetry(ids, after) {
    var js = D.jobs().filter(function (j) { return ids.indexOf(j.id) >= 0; });
    var body = js.length === 1 ? (function (j) { var a = D.account(j.acc); return '<dl class="dl"><dt>계정 ID</dt><dd><span class="nowrap">' + a.acct + '</span> <span class="nowrap">(' + D.MEDIA_NAME[a.media] + ')</span></dd><dt>마케터 · 고객사</dt><dd>' + D.PEOPLE[a.owner].name + ' · ' + D.client(a.client).name + '</dd><dt>대상 데이터</dt><dd>' + D.DATA_DAY + ' (전일자)</dd><dt>실패 원인</dt><dd>' + esc(j.err) + '</dd><dt>예상 소요</dt><dd>약 40초</dd></dl>'; })(js[0])
      : '<dl class="dl">' + js.map(function (j) { var a = D.account(j.acc); return '<dt>' + D.MEDIA_NAME[a.media] + ' ' + a.acct + '</dt><dd>' + esc(j.err) + '</dd>'; }).join('') + '</dl>';
    U.confirm({ title: js.length === 1 ? '이 작업을 다시 수집할까요?' : '실패한 작업 ' + js.length + '건을 다시 수집할까요?', desc: '매체에서 ' + D.DATA_DAY + ' 데이터를 다시 받아 대시보드와 보고서에 반영합니다.', body: body, ok: '재수집 시작', okAttr: 'data-retry-confirm', onOk: function () { doRetry(ids, after); } });
  }
  function doRetry(ids, after) {
    var js = D.jobs(); js.forEach(function (j) { if (ids.indexOf(j.id) >= 0) { j.status = 'running'; j.failedAt = j.failedAt || j.start; j.failedErr = j.failedErr || j.err; } }); D.save('jobs', js); after(); sideFails();
    setTimeout(function () {
      var now = D.nowHM(), total = 0, js2 = D.jobs();
      js2.forEach(function (j) { if (ids.indexOf(j.id) >= 0) { j.status = 'success'; j.manual = true; j.start = now + ':' + D.pad(10 + ids.indexOf(j.id) * 3); j.rows = 900 + (j.id.length * 211 + ids.indexOf(j.id) * 377) % 1500; j.dur = (36 + ids.indexOf(j.id) * 5) + '초'; total += j.rows; } });
      D.save('jobs', js2); D.save('lastCollect', '2026.12.15 ' + now);
      after(); sideFails();
      U.toast('재수집 완료 · ' + ids.length + '건 성공, ' + D.int(total) + '행 반영');
    }, 1200);
  }

  /* ── A1 작업 상세 (사이드바 '최근 실패 작업'에서 진입) ───────────── */
  function jobDetail(id) {
    U.setNav('jobs');
    var root = view('job', '');
    function render() {
      var j = D.jobs().filter(function (x) { return x.id === id; })[0];
      $$('#sb-sub a').forEach(function (a) { if (a.getAttribute('href') === '#/jobs/' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      if (!j || !D.account(j.acc)) { root.innerHTML = '<a class="back" href="#/jobs">' + U.ico('chevL', 'ico-16') + '수집 현황으로</a><div class="empty"><p class="h2">작업 기록이 없습니다</p><p>초기화되었거나 오늘 실행에 없는 작업입니다.</p><a class="btn" href="#/jobs">수집 현황 보기</a></div>'; return; }
      var a = D.account(j.acc), c = D.client(a.client), p = D.PEOPLE[a.owner], m = D.MEDIA_NAME[a.media];
      var failedAt = j.failedAt || j.start, err = j.failedErr || j.err;
      var state = j.status === 'failed' ? '수집 실패' : j.status === 'running' ? '재수집 중' : j.status === 'success' ? '수집 완료' : '수집 대기';
      var tries = [
        ['2026.12.14 06:00:' + D.pad(4 + (a.acct.length % 9)), '정기 수집', 'success', '2026.12.13 데이터 ' + D.int(800 + a.acct.length * 97) + '건'],
        ['2026.12.15 ' + failedAt, '정기 수집', 'failed', err],
        ['2026.12.15 06:31:' + failedAt.slice(-2), '자동 재시도', 'failed', err]
      ];
      if (j.status === 'running') tries.push(['2026.12.15 ' + D.nowHM(), '수동 재수집', 'running', '매체에서 ' + D.DATA_DAY + ' 데이터 받는 중']);
      if (j.status === 'success' && j.manual) tries.push(['2026.12.15 ' + j.start, '수동 재수집', 'success', D.DATA_DAY + ' 데이터 ' + D.int(j.rows) + '건 · ' + j.dur]);
      var cause = j.status === 'failed' ? '<div class="job-cause" role="status">' + U.ico('alert', 'ico-16') + '<div><b>실패 원인</b>' + esc(err) + '. 원인을 해결한 뒤 재수집하면 ' + D.DATA_DAY + ' 데이터를 다시 받습니다.</div></div>'
        : j.status === 'running' ? '<div class="job-cause run" role="status">' + U.ico('refresh', 'ico-16') + '<div><b>재수집 진행 중</b>약 40초 걸립니다. 다른 화면으로 가도 계속됩니다.</div></div>'
        : '<div class="job-cause ok" role="status">' + U.ico('ok', 'ico-16') + '<div><b>재수집 완료</b>' + D.DATA_DAY + ' 데이터 ' + D.int(j.rows || 0) + '건을 받아 대시보드·보고서에 반영했습니다.</div></div>';
      root.innerHTML = '<a class="back" href="#/jobs" data-back-jobs>' + U.ico('chevL', 'ico-16') + '수집 현황으로</a>' +
        '<div class="job-head"><div><div class="job-title"><h1 class="h1">' + m + ' ' + a.acct + ' ' + state + '</h1>' + U.status(j.status) + '</div>' +
        '<p class="detail-meta">' + c.name + ' · 담당 ' + p.name + ' · 2026.12.15 06:00 실행 (' + D.DATA_DAY + ' 데이터)</p></div>' +
        '<div class="actions" style="display:flex;gap:16px"><a class="btn" href="#/media-accounts">매체 계정 전체</a><button type="button" class="btn btn-dark" data-primary data-job-retry' + (j.status === 'failed' ? '' : ' disabled') + '>' + U.ico('refresh', 'ico-16') + '재수집</button></div></div>' +
        cause +
        '<section class="sec"><h2 class="h2">시도 기록</h2><div class="tbl-wrap"><div class="tbl-in"><table data-job-tries><thead><tr><th>시각</th><th>구분</th><th>결과</th><th>내용</th></tr></thead><tbody>' +
        tries.map(function (t) { return '<tr><td class="dim">' + t[0] + '</td><td>' + t[1] + '</td><td>' + U.status(t[2]) + '</td><td>' + esc(t[3]) + '</td></tr>'; }).join('') + '</tbody></table></div></div></section>' +
        '<section class="sec"><h2 class="h2">계정 정보</h2><dl class="dl"><dt>매체 · 계정 ID</dt><dd>' + m + ' · ' + a.acct + '</dd><dt>고객사</dt><dd><span class="who"><img class="av24" src="' + c.img + '" alt="">' + c.name + '</span></dd><dt>등록 마케터</dt><dd>' + person(p, p.team) + '</dd><dt>수집 사용</dt><dd>' + (a.enabled ? '사용' : '중지') + '</dd><dt>다음 정기 수집</dt><dd>' + D.nextRun() + '</dd></dl></section>';
      var rb = $('[data-job-retry]', root);
      rb && rb.addEventListener('click', function () { confirmRetry([id], again); });
    }
    function again() { if (document.contains(root)) render(); }
    render();
  }

  /* ── A2 매체 계정 전체 ───────────── */
  function mediaAccounts() {
    U.setNav('media-accounts');
    var who = 'all', closed = {};
    var root = view('media-accounts',
      '<div class="title-row"><div><h1 class="h1">매체 계정 전체</h1><p class="sub" style="margin-top:4px" data-ma-sub></p></div><div class="actions">' +
      U.select('id="ma-who" data-marketer-filter', [['all', '전체 마케터']].concat(Object.keys(D.PEOPLE).filter(function (k) { return k !== 'lee'; }).map(function (k) { return [k, D.PEOPLE[k].name]; })), 'all', '마케터') +
      '<button type="button" class="btn btn-dark" data-primary>' + U.ico('down', 'ico-16') + '목록 내려받기</button></div></div><div data-ma-table style="margin-top:16px"></div>');
    function render() {
      var accs = D.accounts(), jobs = D.jobs();
      $('[data-ma-sub]', root).textContent = '마케터 ' + Object.keys(accs.reduce(function (o, a) { o[a.owner] = 1; return o; }, {})).length + '명 · 계정 ' + accs.length + '개 · 수집 사용 ' + accs.filter(function (a) { return a.enabled; }).length + '개 · 마케터별로 묶음';
      var owners = Object.keys(D.PEOPLE).filter(function (k) { return (who === 'all' || who === k) && accs.some(function (a) { return a.owner === k; }); });
      $('[data-ma-table]', root).innerHTML = '<div class="tbl-wrap"><div class="tbl-in"><table><thead><tr><th>마케터 · 계정 ID</th><th>매체</th><th>고객사</th><th>등록일</th><th>마지막 수집</th><th>수집 사용</th></tr></thead><tbody>' +
        owners.map(function (k) {
          var p = D.PEOPLE[k], mine = accs.filter(function (a) { return a.owner === k; }), on = mine.filter(function (a) { return a.enabled; }).length;
          return '<tr class="group"><td colspan="6"><span class="who" style="gap:16px">' +
            '<button type="button" class="icon-btn" style="margin:-10px -8px -10px -12px" data-group="' + k + '" aria-expanded="' + !closed[k] + '" aria-label="' + p.name + ' 계정 ' + (closed[k] ? '펼치기' : '접기') + '">' + U.ico(closed[k] ? 'chevD' : 'chevU', 'ico-16') + '</button>' +
            person(p, p.team) + '<span class="badge">계정 ' + mine.length + '개 · 사용 ' + on + '</span></span></td></tr>' +
            (closed[k] ? '' : mine.map(function (a) {
              var c = D.client(a.client), j = jobs.filter(function (x) { return x.acc === a.id; })[0];
              var last = j && j.status === 'success' ? '2026.12.15 ' + j.start.slice(0, 5) : j && j.status === 'failed' ? '2026.12.14 06:01' : '—';
              return '<tr data-ma-row="' + a.id + '"><td style="padding-left:48px">' + a.acct + '</td><td>' + D.MEDIA_NAME[a.media] + '</td><td><span class="who"><img class="av24" src="' + c.img + '" alt="">' + c.name + '</span></td><td class="dim">' + a.since + '</td><td class="dim"><span class="who">' + last + (j && j.status === 'failed' ? U.status('failed') : '') + '</span></td>' +
                '<td><span class="switch-wrap"><button type="button" class="switch" role="switch" aria-checked="' + a.enabled + '" data-toggle="' + a.id + '" aria-label="' + a.acct + ' 수집 사용"><span class="track"></span></button><span class="switch-text">' + (a.enabled ? '사용' : '중지') + '</span></span></td></tr>';
            }).join(''));
        }).join('') + '</tbody></table></div></div>';
      $$('[data-group]', root).forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-group'); closed[k] = !closed[k]; render(); $('[data-group="' + k + '"]', root).focus(); }); });
      $$('[data-toggle]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-toggle'), a = D.account(id);
          var set = function (v) { var all = D.accounts(); all.forEach(function (x) { if (x.id === id) x.enabled = v; }); D.save('accounts', all); render(); var nb = $('[data-toggle="' + id + '"]', root); nb && nb.focus(); };
          if (a.enabled) U.confirm({ title: '이 계정의 수집을 끌까요?', desc: a.acct + ' (' + D.MEDIA_NAME[a.media] + ', ' + D.PEOPLE[a.owner].name + ') — 내일부터 이 계정을 수집하지 않습니다. 이미 모은 데이터는 남습니다.', ok: '수집 끄기', onOk: function () { set(false); U.toast('수집을 껐습니다 · 다음 실행 대상 ' + D.accounts().filter(function (x) { return x.enabled; }).length + '개'); } });
          else { set(true); U.toast('수집을 켰습니다 · ' + D.nextRun() + '부터 수집'); }
        });
      });
    }
    render();
    $('[data-marketer-filter]', root).addEventListener('change', function () { who = this.value; render(); });
    $('[data-primary]', root).addEventListener('click', function () {
      var rows = [['마케터', '매체', '계정 ID', '고객사', '등록일', '수집 사용']].concat(D.accounts().map(function (a) { return [D.PEOPLE[a.owner].name, D.MEDIA_NAME[a.media], a.acct, D.client(a.client).name, a.since, a.enabled ? '사용' : '중지']; }));
      var blob = new Blob(['﻿' + rows.map(function (r) { return r.join(','); }).join('\n')], { type: 'text/csv' }), link = document.createElement('a');
      link.href = URL.createObjectURL(blob); link.download = '매체계정_2026-12-15.csv'; document.body.appendChild(link); link.click(); link.remove();
      U.toast('목록을 내려받았습니다 · 계정 ' + D.accounts().length + '개 (CSV)');
    });
  }

  /* ── A3 사용자·권한: 사용자 표 + 역할별 메뉴 접근 표, 아래 고정 저장 줄 ───── */
  function allUsers(r) { return Object.keys(D.PEOPLE).map(function (k) { return D.PEOPLE[k]; }).concat(r.added || []); }
  function users() {
    U.setNav('users');
    var saved = D.roles(), draft = D.clone(saved);
    var root = view('users',
      '<div class="title-row"><div><h1 class="h1">사용자·권한</h1><p class="sub" style="margin-top:4px">Zitadel 그룹과 동기화됨 2026.12.15 06:10 · 역할은 이 화면에서 바꿉니다</p></div><div class="actions"><button type="button" class="btn btn-dark" data-primary>' + U.ico('plus', 'ico-16') + '사용자 추가</button></div></div>' +
      '<div data-users-body></div><div class="save-bar"><p class="dirty" data-dirty aria-live="polite"></p><div class="save-btns"><button type="button" class="btn btn-plain" data-roles-reset>되돌리기</button><button type="button" class="btn btn-dark" data-roles-save>변경 저장</button></div></div>');
    function roleSel(u) { return U.select('id="role-' + u.id + '" data-role-select data-user="' + u.id + '"', [['admin', '관리자'], ['marketer', '마케터'], ['viewer', '열람자']], draft.users[u.id], u.name + ' 역할'); }
    function menuCheck(role, m, only) { return U.checkbox('data-access="' + role + ':' + m.id + '"' + (role === 'admin' ? ' disabled' : ''), draft.access[role].indexOf(m.id) >= 0, D.ROLE_NAME[role] + ' · ' + m.name, only); }
    function menusOf(role) { return D.MENUS.filter(function (m) { return draft.access[role].indexOf(m.id) >= 0; }); }
    function render() {
      var us = allUsers(draft), body = $('[data-users-body]', root), roles = ['admin', 'marketer', 'viewer'];
      var group = function (page, label) {
        return '<tr class="group"><th scope="rowgroup" colspan="4" style="text-align:left;color:var(--ink)">' + label + '</th></tr>' +
          D.MENUS.filter(function (m) { return m.page === page; }).map(function (m) { return '<tr><td>' + m.name + '</td>' + roles.map(function (r) { return '<td>' + menuCheck(r, m, true) + '</td>'; }).join('') + '</tr>'; }).join('');
      };
      body.innerHTML = '<section style="margin-top:32px"><h2 class="h2">사용자 ' + us.length + '명</h2><p class="sub m-only" style="margin-top:4px">표를 옆으로 밀면 아이디·소속·마지막 접속이 보입니다.</p><div class="tbl-wrap"><div class="tbl-in"><table class="users-tbl"><colgroup><col style="width:22%"><col style="width:22%"><col style="width:18%"><col style="width:18%"><col style="width:20%"></colgroup><thead><tr><th>사용자</th><th>역할</th><th>그룹웨어 아이디</th><th>소속</th><th>마지막 접속</th></tr></thead><tbody>' +
        us.map(function (u) { return '<tr><td>' + person(u) + '</td><td>' + roleSel(u) + '</td><td class="dim">' + u.login + '</td><td class="dim">' + u.team + '</td><td class="dim">' + (u.last || '—') + '</td></tr>'; }).join('') + '</tbody></table></div></div></section>' +
        '<section class="sec"><h2 class="h2">역할별 메뉴 접근</h2><p class="sub">관리자는 모든 메뉴에 들어갈 수 있습니다(고정).</p><div class="tbl-wrap"><div class="tbl-in"><table class="matrix"><thead><tr><th>메뉴</th>' + roles.map(function (r) { return '<th>' + D.ROLE_NAME[r] + '</th>'; }).join('') + '</tr></thead><tbody>' +
        group('index', '운영 화면') + group('admin', '관리자 화면') + '</tbody></table></div></div></section>';
      $$('[data-role-select]', body).forEach(function (s) { s.addEventListener('change', function () { draft.users[s.getAttribute('data-user')] = s.value; dirty(); }); });
      $$('[data-access]', body).forEach(function (c) { c.addEventListener('change', function () { var p = c.getAttribute('data-access').split(':'), arr = draft.access[p[0]]; if (c.checked) { if (arr.indexOf(p[1]) < 0) arr.push(p[1]); } else draft.access[p[0]] = arr.filter(function (x) { return x !== p[1]; }); dirty(); }); });
      dirty();
    }
    function dirty() {
      var n = 0, s = D.roles();
      Object.keys(draft.users).forEach(function (k) { if (s.users[k] !== draft.users[k]) n++; });
      ['marketer', 'viewer'].forEach(function (r) { D.MENUS.forEach(function (m) { if ((s.access[r].indexOf(m.id) >= 0) !== (draft.access[r].indexOf(m.id) >= 0)) n++; }); });
      n += (draft.added || []).length - (s.added || []).length;
      $('[data-dirty]', root).innerHTML = n ? U.ico('alert', 'ico-16') + '<span>저장하지 않은 변경 ' + n + '건</span>' : '<span>저장된 상태입니다</span>';
      $('[data-dirty]', root).classList.toggle('on', !!n);
    }
    render();
    $('[data-roles-reset]', root).addEventListener('click', function () { draft = D.clone(D.roles()); render(); U.toast('저장된 값으로 되돌렸습니다'); });
    $('[data-roles-save]', root).addEventListener('click', function () {
      var doSave = function () { D.save('roles', draft); saved = D.clone(draft); dirty(); U.toast('역할과 메뉴 접근을 저장했습니다'); if (draft.users[D.ME] !== 'admin') setTimeout(function () { location.href = 'index.html#/dashboard'; }, 900); };
      if (draft.users[D.ME] !== 'admin' && saved.users[D.ME] === 'admin') U.confirm({ title: '내 역할을 바꿀까요?', desc: '윤서진(나)의 역할을 ‘' + D.ROLE_NAME[draft.users[D.ME]] + '’로 바꾸면 관리자 화면에 더 이상 들어갈 수 없습니다. 저장하면 운영 화면으로 이동합니다.', ok: '바꾸고 저장', onOk: doSave });
      else doSave();
    });
    $('[data-primary]', root).addEventListener('click', function () {
      var dlg = U.modal('<h2 class="modal-title" id="dlg-t">사용자 추가</h2><p class="modal-desc">그룹웨어(Zitadel)에 있는 사내 계정을 이 서비스 사용자로 추가합니다.</p><div class="modal-body">' +
        '<div class="field"><label class="label" for="nu-login">그룹웨어 아이디</label><span class="ctl" style="display:flex"><input id="nu-login" placeholder="예: jw.han" autocomplete="off"></span><p class="err" data-e1></p></div>' +
        '<div class="field"><label class="label" for="nu-name">이름</label><span class="ctl" style="display:flex"><input id="nu-name" placeholder="예: 한지원"></span><p class="err" data-e2></p></div>' +
        '<div class="field"><label class="label" for="nu-role">역할</label>' + U.select('id="nu-role"', [['marketer', '마케터'], ['viewer', '열람자'], ['admin', '관리자']], 'marketer') + '</div></div>' +
        '<div class="modal-actions"><button class="btn btn-plain" type="button" data-close>취소</button><button class="btn btn-dark" type="button" data-add>추가</button></div>');
      $$('input', dlg).forEach(function (i, n) { i.addEventListener('input', function () { $(n ? '[data-e2]' : '[data-e1]', dlg).innerHTML = ''; i.parentNode.classList.remove('invalid'); }); });
      $('[data-add]', dlg).addEventListener('click', function () {
        var l = $('#nu-login', dlg), n = $('#nu-name', dlg), ok = true, all = allUsers(draft);
        if (!/^[a-z]{1,3}\.[a-z]{2,20}$/.test(l.value.trim())) { ok = false; l.parentNode.classList.add('invalid'); $('[data-e1]', dlg).innerHTML = U.ico('alert', 'ico-16') + '<span>그룹웨어 아이디 형식(영문 이니셜.성, 예: jw.han)으로 입력하세요.</span>'; }
        else if (all.some(function (u) { return u.login === l.value.trim(); })) { ok = false; l.parentNode.classList.add('invalid'); $('[data-e1]', dlg).innerHTML = U.ico('alert', 'ico-16') + '<span>이미 등록된 사용자입니다.</span>'; }
        if (!n.value.trim()) { ok = false; n.parentNode.classList.add('invalid'); $('[data-e2]', dlg).innerHTML = U.ico('alert', 'ico-16') + '<span>이름을 입력하세요.</span>'; }
        if (!ok) return;
        var id = 'u' + Date.now().toString(36);
        draft.added = (draft.added || []).concat([{ id: id, name: n.value.trim(), login: l.value.trim(), team: '퍼포먼스 2팀', last: '' }]);
        draft.users[id] = $('#nu-role', dlg).value;
        U.closeModal(true); render(); U.toast(n.value.trim() + ' 님을 추가했습니다 · 변경 저장을 누르면 반영됩니다');
      });
    });
  }

  /* ── A4 지표·매체 설정 ───────────── */
  function settings() {
    U.setNav('settings');
    var sch = D.schedule(), media = D.media(), metrics = D.metrics();
    var root = view('settings', '<div class="wrap-narrow"><div class="title-row"><h1 class="h1">지표·매체 설정</h1><div class="actions"><button type="button" class="btn btn-dark" data-primary>변경 저장</button></div></div><hr class="hr" style="margin-top:24px"><div data-set-body></div>' +
      '<hr class="hr-soft"><div class="modal-actions" style="margin-top:24px"><button type="button" class="btn btn-plain" data-revert>되돌리기</button><button type="button" class="btn btn-dark" data-save>변경 저장</button></div></div>');
    function render() {
      $('[data-set-body]', root).innerHTML =
        '<section class="set-row"><div><h2 class="h2">수집 일정</h2><p class="sub">매일 이 시각에 전날 00:00~23:59 데이터를 매체 계정 단위로 모읍니다.</p></div><div class="set-body">' +
        '<div class="field"><label class="label" for="st-time" style="font-size:14px">실행 시각</label>' + U.select('id="st-time" data-schedule-time', [['05:00', '매일 05:00'], ['06:00', '매일 06:00'], ['07:00', '매일 07:00'], ['08:00', '매일 08:00']], sch.time) + '<p class="hint" data-next>다음 실행 ' + '2026.12.16 ' + sch.time + '</p></div>' +
        '<div class="field" style="margin-top:0"><label class="label" for="st-mail" style="font-size:14px">실패 알림 받을 메일</label><span class="ctl" style="display:flex"><input id="st-mail" type="email" value="data-ops@solgil.example"></span><p class="err" data-mail-err></p></div>' +
        U.checkbox('data-auto-retry', sch.autoRetry, '실패하면 30분 뒤 한 번 자동 재시도') + '</div></section>' +
        '<section class="set-row"><div><h2 class="h2">매체 연결</h2><p class="sub">광고 매체 API 연결 상태입니다. 새 매체는 수집 어댑터를 붙여 추가합니다.</p></div><div class="set-body"><div>' +
        media.map(function (m) {
          return '<div class="member"><span class="two"><span style="font-weight:500">' + esc(m.name) + '</span><small>' + esc(m.api) + (m.status === 'ok' ? ' · 점검 ' + m.checked : ' · ' + esc(m.note || '설정 초안')) + '</small></span><span class="who" style="gap:8px">' +
            (m.status === 'ok' ? '<span class="badge b-ok">' + U.ico('ok', 'ico-16') + '연결됨</span>' : '<span class="badge b-wait">' + U.ico('wait', 'ico-16') + '연결 준비</span>') +
            '<button type="button" class="btn btn-sm" data-ping="' + m.id + '">' + (m.status === 'ok' ? '연결 점검' : '설정 보기') + '</button></span></div>';
        }).join('') + '</div><div><button type="button" class="btn" data-add-media>' + U.ico('plus', 'ico-16') + '매체 추가</button></div></div></section>' +
        '<section class="set-row"><div><h2 class="h2">지표 정의</h2><p class="sub">고객사 분석과 보고서가 쓰는 내부 기준 지표 10개입니다. 계산식은 착수 후 귀사 자료로 맞춥니다.</p></div><div class="set-body"><div>' +
        metrics.map(function (m) {
          return '<div class="member"><span class="two" style="white-space:normal"><span style="font-weight:500">' + m.name + ' <span class="muted" style="font-weight:400">(' + m.unit + ')</span></span><small>' + esc(m.formula) + '</small></span>' + U.select('id="dp-' + m.id + '" data-dp="' + m.id + '"', [['0', '소수 0자리'], ['1', '소수 1자리'], ['2', '소수 2자리']], m.dp, m.name + ' 표시 자릿수') + '</div>';
        }).join('') + '</div></div></section>';
      $('[data-schedule-time]', root).addEventListener('change', function () { sch.time = this.value; $('[data-next]', root).textContent = '다음 실행 2026.12.16 ' + sch.time + ' (저장하면 적용)'; });
      $('[data-auto-retry]', root).addEventListener('change', function () { sch.autoRetry = this.checked; });
      var mail = $('#st-mail', root);
      mail.addEventListener('input', function () { if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail.value)) { $('[data-mail-err]', root).innerHTML = ''; mail.parentNode.classList.remove('invalid'); } });
      $$('[data-dp]', root).forEach(function (s) { s.addEventListener('change', function () { metrics.forEach(function (m) { if (m.id === s.getAttribute('data-dp')) m.dp = +s.value; }); }); });
      $$('[data-ping]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          var m = media.filter(function (x) { return x.id === b.getAttribute('data-ping'); })[0];
          if (m.status !== 'ok') { U.modal('<h2 class="modal-title" id="dlg-t">' + esc(m.name) + ' 연결 설정</h2><dl class="dl"><dt>수집 방식</dt><dd>' + esc(m.api) + '</dd><dt>상태</dt><dd>연결 준비 — 인증 정보 등록 후 시험 수집</dd><dt>메모</dt><dd>' + esc(m.note || '—') + '</dd></dl><div class="modal-actions"><button class="btn btn-dark" type="button" data-close>닫기</button></div>'); return; }
          b.disabled = true; b.textContent = '점검 중…';
          setTimeout(function () { m.checked = '2026.12.15 ' + D.nowHM(); D.save('media', media); render(); U.toast(m.name + ' 연결 정상 · 응답 0.4초'); }, 600);
        });
      });
      $('[data-add-media]', root).addEventListener('click', addMedia);
    }
    function addMedia() {
      var dlg = U.modal('<h2 class="modal-title" id="dlg-t">매체 추가</h2><p class="modal-desc">새 매체의 수집 어댑터 설정 초안을 만듭니다. 인증 정보를 등록하면 시험 수집 후 연결됩니다.</p><div class="modal-body">' +
        '<div class="field"><label class="label" for="nm-name">매체 이름</label><span class="ctl" style="display:flex"><input id="nm-name" placeholder="예: 카카오모먼트"></span><p class="err" data-e></p></div>' +
        '<div class="field"><label class="label" for="nm-way">수집 방식</label>' + U.select('id="nm-way"', [['API', '매체 API'], ['CSV', '파일 업로드(CSV)']], 'API') + '</div>' +
        '<div class="field"><label class="label" for="nm-note">메모</label><span class="ctl" style="display:flex"><input id="nm-note" placeholder="예: 2027년 1분기 연동 예정"></span></div></div>' +
        '<div class="modal-actions"><button class="btn btn-plain" type="button" data-close>취소</button><button class="btn btn-dark" type="button" data-ok>초안 저장</button></div>');
      var nm = $('#nm-name', dlg);
      nm.addEventListener('input', function () { $('[data-e]', dlg).innerHTML = ''; nm.parentNode.classList.remove('invalid'); });
      $('[data-ok]', dlg).addEventListener('click', function () {
        if (!nm.value.trim()) { nm.parentNode.classList.add('invalid'); $('[data-e]', dlg).innerHTML = U.ico('alert', 'ico-16') + '<span>매체 이름을 입력하세요.</span>'; nm.focus(); return; }
        media.push({ id: 'x' + Date.now().toString(36), name: nm.value.trim(), api: $('#nm-way', dlg).value === 'API' ? '매체 API' : '파일 업로드(CSV)', status: 'ready', note: $('#nm-note', dlg).value.trim() });
        D.save('media', media); U.closeModal(true); render(); U.toast('매체 설정 초안을 저장했습니다 · 연결 준비');
      });
    }
    function save() {
      var mail = $('#st-mail', root);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail.value)) { mail.parentNode.classList.add('invalid'); $('[data-mail-err]', root).innerHTML = U.ico('alert', 'ico-16') + '<span>메일 주소 형식이 아닙니다.</span>'; mail.focus(); return; }
      D.save('schedule', sch); D.save('metrics', metrics); render(); U.toast('설정을 저장했습니다 · 다음 실행 ' + D.nextRun());
    }
    render();
    $('[data-primary]', root).addEventListener('click', save);
    $('[data-save]', root).addEventListener('click', save);
    $('[data-revert]', root).addEventListener('click', function () { sch = D.schedule(); media = D.media(); metrics = D.metrics(); render(); U.toast('저장된 설정으로 되돌렸습니다'); });
  }

  U.router({ jobs: adminOnly(function (a) { if (a && a[0]) jobDetail(a[0]); else jobs(a || []); }), 'media-accounts': adminOnly(mediaAccounts), users: adminOnly(users), settings: adminOnly(settings) }, 'jobs');
  U.initReset('#/jobs');
})(window);
