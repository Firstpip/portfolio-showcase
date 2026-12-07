/* 다온검수 — 관리자(admin.html). 검수 앱과 같은 저장소(w159921.v1)를 읽고 쓴다. */
(function (W) {
  'use strict';
  var D = W.D, I = D.icon, esc = D.esc;
  var root = document.getElementById('app');
  var flt = { period: 'all', status: 'all' };
  var firstRender = true;
  var USERS = [
    { id: 'U-1024', name: '김지윤', dept: '바이오소재연구실', role: '연구원' },
    { id: 'U-1031', name: '이도현', dept: '나노소재연구실', role: '연구원' },
    { id: 'U-1047', name: '최하은', dept: '바이오소재연구실', role: '학생연구원' },
    { id: 'U-1052', name: '한서연', dept: '환경공학연구실', role: '박사후연구원' },
    { id: 'U-0988', name: '박서준', dept: '구매지원팀', role: '관리자' }
  ];
  var MENU = [
    { key: 'status', href: '#/', label: '전송 현황', ico: 'chart-histogram' },
    { key: 'inspections', href: '#/inspections', label: '검수 내역', ico: 'picture' },
    { key: 'users', href: '#/users', label: '사용자 권한', ico: 'users-alt' },
    { key: 'integration', href: '#/integration', label: 'RMS 연동', ico: 'plug-connection' }
  ];
  function S() { return D.load(); }

  function parse() {
    var parts = (location.hash || '#/').replace(/^#/, '').split('?')[0].split('/').filter(Boolean);
    if (!parts.length) return { name: 'status' };
    if (parts[0] === 'inspections' && !parts[2]) return parts[1] ? { name: 'inspection', id: parts[1] } : { name: 'inspections' };
    if (parts.length === 1 && (parts[0] === 'users' || parts[0] === 'integration')) return { name: parts[0] };
    return { name: 'notfound' };
  }
  function title(t, extra) { return '<div class="title-row"><h1 class="page-title" data-testid="page-title" tabindex="-1">' + t + '</h1>' + (extra || '') + '</div>'; }
  function screen(name, inner) { return '<section data-testid="screen" data-screen="' + name + '">' + inner + '</section>'; }

  function header() {
    return '<header class="hd" data-testid="app-header"><div class="hd-inner">' +
      '<a class="logo" href="#/" aria-label="다온검수 관리자 처음으로">' + D.logoMark() + '<span class="logo-text"><b>다온검수</b><small class="adm">관리자</small></span></a>' +
      '<div class="hd-actions"><span class="hd-org">가온연구관리원 · ' + D.ADMIN.dept + '</span>' +
      '<span class="hd-btn account" data-testid="account-name">' + I('circle-user') + '<span>' + D.ADMIN.name + '</span></span><span class="hd-sep" aria-hidden="true"></span>' +
      '<button type="button" class="hd-btn" data-testid="logout" data-act="logout">' + I('sign-out-alt') + '<span>로그아웃</span></button></div></div></header>';
  }
  function sideNav(key) {
    return '<nav class="side-nav" data-testid="admin-nav" aria-label="관리자 메뉴"><h2>관리자</h2><ul>' + MENU.map(function (m) {
      return '<li><a href="' + m.href + '" data-testid="adm-nav-' + m.key + '"' + (m.key === key ? ' aria-current="page"' : '') + '>' + I(m.ico) + m.label + '</a></li>';
    }).join('') + '</ul></nav>';
  }

  function records() {
    return D.RMS.map(function (p) { return { p: p, r: D.ins(p.id), st: D.stage(p.id) }; });
  }
  function sendBadge(r) {
    return r.status === 'sent' ? '<span class="badge success" data-testid="send-status">' + I('check') + '전송 완료</span>' : '<span class="badge danger" data-testid="send-status">' + I('exclamation') + '전송 실패</span>';
  }

  // 전송 현황
  function vStatus() {
    var recs = records(), today = D.iso().slice(0, 10), ym = today.slice(0, 7);
    var sent = recs.filter(function (x) { return x.r.status === 'sent'; });
    var todayN = sent.filter(function (x) { return x.r.sentAt.slice(0, 10) === today; }).length;
    var waitN = recs.filter(function (x) { return x.st.key === 'pending'; }).length;
    var progN = recs.filter(function (x) { return x.st.key === 'progress'; }).length;
    var failN = recs.filter(function (x) { return x.r.status === 'failed'; }).length;
    var monthSum = sent.filter(function (x) { return x.r.sentAt.slice(0, 7) === ym; }).reduce(function (s, x) { return s + x.p.amount; }, 0);
    var log = recs.filter(function (x) { return x.r.status === 'sent' || x.r.status === 'failed'; })
      .map(function (x) { x.at = x.r.sentAt || x.r.failedAt; return x; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var html = title('확인서 전송 현황') +
      '<div class="page-desc" data-testid="page-desc"><p>검수 완료 확인서의 RMS 전송 상태를 모아 봐요. 확인서가 RMS에 접수되면 검수 완료예요.</p>' +
      '<div class="meta"><span>' + I('check-circle', 's16') + ' RMS 연동 정상 · 최근 동기화 ' + D.fMD(S().lastSync) + '</span></div></div>' +
      '<dl class="adm-stats" data-testid="adm-stats">' +
      stat('오늘 전송', todayN, '건', 'file-signature') + stat('검수 대기', waitN, '건', 'time-past') + stat('진행 중', progN, '건', 'camera') +
      stat('전송 실패', failN, '건', 'triangle-warning', failN ? 'danger' : '') + stat((new Date().getMonth() + 1) + '월 전송 금액', monthSum.toLocaleString('ko-KR'), '원', 'receipt', 'wide') + '</dl>' +
      '<div class="sec-head"><h2 class="sec-title">RMS 전송 기록</h2><span class="small muted">최근 순 · ' + log.length + '건</span></div>' +
      '<div class="table-wrap"><table class="tbl" data-testid="send-table"><caption class="sr-only">RMS 전송 기록</caption><thead><tr><th>전송 일시</th><th>구매번호</th><th>품명</th><th>인수자</th><th>확인서 번호 · RMS 접수번호</th><th>상태</th></tr></thead><tbody>' +
      (log.length ? log.map(function (x, i) {
        return '<tr data-po="' + x.p.id + '"' + (i === 0 ? ' class="is-new"' : '') + '><td class="nowrap">' + D.fDate(x.at) + '<span class="sub-line">' + D.fTime(x.at) + '</span></td>' +
          '<td class="nowrap"><a class="cell-link" href="#/inspections/' + x.p.id + '">' + x.p.id + '</a></td><td>' + esc(x.p.name) + '</td><td class="nowrap">' + D.ME.name + '</td>' +
          '<td class="nowrap">' + (x.r.certNo || '— (미발급)') + '<span class="sub-line">' + (x.r.rmsReceipt || '접수번호 없음') + '</span></td><td class="nowrap">' + sendBadge(x.r) + '</td></tr>';
      }).join('') : '<tr><td colspan="6">아직 전송 기록이 없어요</td></tr>') + '</tbody></table></div>' +
      (failN ? '<p class="help" style="margin-top:12px">' + I('info') + '전송 실패 건은 인수자가 검수 앱에서 [다시 전송]하면 상태가 바뀌어요.</p>' : '');
    return screen('adm-status', html);
  }
  function stat(k, v, unit, ico, cls) { return '<div class="adm-stat ' + (cls || '') + '"><dt>' + I(ico) + k + '</dt><dd>' + v + '<small>' + unit + '</small></dd></div>'; }

  // 검수 내역
  function vInspections() {
    var ym = D.iso().slice(0, 7);
    var list = records().filter(function (x) { var ph = x.r.photos || {}; return ph.item || ph.invoice; })
      .filter(function (x) { return flt.status === 'all' || (flt.status === 'progress' ? x.st.key === 'progress' : x.r.status === flt.status); })
      .filter(function (x) { if (flt.period === 'all') return true; var t = (x.r.photos.item || x.r.photos.invoice).takenAt; return t.slice(0, 7) === ym; })
      .sort(function (a, b) { var ta = (a.r.photos.item || a.r.photos.invoice).takenAt, tb = (b.r.photos.item || b.r.photos.invoice).takenAt; return ta < tb ? 1 : -1; });
    var html = title('검수 내역') +
      '<div class="filters" role="group" aria-label="검수 내역 거르기"><div class="field"><label class="field-label" for="f-period">기간</label><select id="f-period" class="select small" data-flt="period">' +
      opt('all', '전체 기간', flt.period) + opt('month', '이번 달', flt.period) + '</select></div>' +
      '<div class="field"><label class="field-label" for="f-status">상태</label><select id="f-status" class="select small" data-flt="status">' +
      opt('all', '전체 상태', flt.status) + opt('progress', '검수 중', flt.status) + opt('sent', '전송 완료', flt.status) + opt('failed', '전송 실패', flt.status) + '</select></div>' +
      '<p class="small muted" style="margin-left:auto;padding-bottom:10px">' + list.length + '건</p></div>';
    if (!list.length) html += '<div class="empty" data-testid="empty">' + I('picture') + '<p>조건에 맞는 검수 내역이 없어요</p><button type="button" class="btn tertiary medium" data-act="flt-reset">조건 지우기</button></div>';
    else html += '<div class="evi-grid" data-testid="evidence-grid">' + list.map(function (x) {
      var ph = x.r.photos;
      return '<article class="evi" data-po="' + x.p.id + '"><div class="thumbs">' +
        (ph.item ? D.shot(ph.item, x.p.id, 'mini', '물품') : '<div class="shot mini"></div>') + (ph.invoice ? D.shot(ph.invoice, x.p.id, 'mini', '명세서') : '<div class="shot mini"></div>') + '</div>' +
        '<div class="card-badges" style="margin:0">' + D.badge(x.st).replace(' data-testid="po-status"', '') + (x.r.signature ? '<span class="badge info">' + I('signature') + '서명 완료</span>' : '<span class="badge gray">서명 전</span>') + '</div>' +
        '<h3>' + esc(x.p.name) + '</h3><dl class="kv"><dt>구매번호</dt><dd>' + x.p.id + '</dd><dt>인수자</dt><dd>' + D.ME.name + ' (' + D.ME.dept + ')</dd>' +
        '<dt>촬영</dt><dd>' + D.fDT((ph.item || ph.invoice).takenAt) + '<br>' + esc(D.LOC.addr) + '</dd><dt>원본 지문</dt><dd class="hash">' + (ph.item ? ph.item.hash : '—') + ' · ' + (ph.invoice ? ph.invoice.hash : '—') + '</dd></dl>' +
        '<div class="card-foot"><a class="btn secondary medium" href="#/inspections/' + x.p.id + '">증빙 상세</a></div></article>';
    }).join('') + '</div>';
    return screen('adm-inspections', html);
  }
  function opt(v, t, cur) { return '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + t + '</option>'; }

  function vInspection(id) {
    var p = D.byId(id); if (!p) return vNotFound();
    var r = D.ins(id), st = D.stage(id), ph = r.photos || {}, c = r.checks || {};
    if (!ph.item && !ph.invoice) return screen('adm-inspection', '<a class="back" data-testid="back" href="#/inspections">' + I('angle-left', 's20') + '검수 내역</a>' + title(esc(p.name), D.badge(st)) + '<div class="empty">' + I('camera') + '<p>아직 촬영한 증빙이 없어요</p></div>');
    var meta = ['item', 'invoice'].filter(function (k) { return ph[k]; }).map(function (k) {
      var x = ph[k]; return '<tr><th scope="row">' + (k === 'item' ? '물품 사진' : '거래명세서') + '</th><td class="nowrap">' + D.fDT(x.takenAt) + '</td><td>' + esc(x.addr) + '</td><td class="nowrap">' + x.lat.toFixed(5) + ', ' + x.lng.toFixed(5) + ' (±' + x.acc + 'm)</td><td class="hash">' + x.hash + '</td><td>' + esc(x.by) + '</td></tr>';
    }).join('');
    var html = '<a class="back" data-testid="back" href="#/inspections">' + I('angle-left', 's20') + '검수 내역</a>' + title(esc(p.name), D.badge(st).replace(' data-testid="po-status"', '')) +
      '<p class="muted" style="margin:-12px 0 24px">' + p.id + ' · ' + esc(p.supplier) + ' · ' + D.won(p.amount) + '</p>' +
      '<div class="photo-pair">' + (ph.item ? '<figure>' + D.shot(ph.item, id, '') + '<figcaption>① 물품 사진</figcaption></figure>' : '') + (ph.invoice ? '<figure>' + D.shot(ph.invoice, id, '') + '<figcaption>② 거래명세서</figcaption></figure>' : '') + '</div>' +
      '<h2 class="sec-title sm">촬영 메타데이터</h2><div class="table-wrap"><table class="tbl"><thead><tr><th>구분</th><th>촬영 일시</th><th>위치</th><th>위경도</th><th>원본 지문</th><th>촬영자</th></tr></thead><tbody>' + meta + '</tbody></table></div>' +
      '<h2 class="sec-title sm">납품 확인·서명</h2><div class="table-wrap"><table class="tbl"><tbody>' +
      '<tr><th scope="row">확인 항목</th><td>' + [['qty', '수량 일치'], ['condition', '외관 이상 없음'], ['spec', '규격 일치']].map(function (k) { return (c[k[0]] ? '✓ ' : '✗ ') + k[1]; }).join(' · ') + '</td></tr>' +
      '<tr><th scope="row">인수자</th><td>' + D.ME.name + ' (' + D.ME.dept + ')</td></tr>' +
      '<tr><th scope="row">서명</th><td>' + (r.signature ? '<img src="' + r.signature + '" alt="인수자 서명" style="height:64px;width:auto;max-width:220px"><span class="small">' + D.fDT(r.signedAt) + '</span>' : '서명 전') + '</td></tr>' +
      '<tr><th scope="row">확인서</th><td>' + (r.certNo ? r.certNo + ' · RMS ' + r.rmsReceipt + ' · ' + D.fDT(r.sentAt) : r.status === 'failed' ? '전송 실패 (' + esc(r.failReason) + ')' : '미발급') + '</td></tr></tbody></table></div>';
    return screen('adm-inspection', html);
  }

  // 사용자 권한
  function vUsers() {
    var s = S();
    var html = title('사용자별 검수 권한') +
      '<div class="page-desc info"><p>검수 권한을 끄면 그 사용자는 검수 앱에서 [검수 시작]을 누를 수 없어요. 바꾸면 바로 저장돼요.</p></div>' +
      '<div class="table-wrap"><table class="tbl" data-testid="perm-table"><caption class="sr-only">사용자별 검수 권한</caption><thead><tr><th>이름</th><th>검수 권한</th><th>범위</th><th>소속</th><th>역할</th><th>최근 변경</th></tr></thead><tbody>' +
      USERS.map(function (u) {
        var pm = s.perms[u.id];
        return '<tr data-user="' + u.id + '"><th scope="row" class="nowrap">' + u.name + '<br><span class="xsmall muted" style="font-weight:400">' + u.id + '</span></th>' +
          '<td class="nowrap"><label class="toggle" data-testid="perm-toggle" data-user="' + u.id + '"><input type="checkbox" role="switch" data-perm="' + u.id + '" aria-checked="' + pm.on + '"' + (pm.on ? ' checked' : '') + ' aria-label="' + u.name + ' 검수 권한"><span class="sw" aria-hidden="true"></span>' +
          '<span class="perm-state ' + (pm.on ? 'on' : 'off') + '" data-testid="perm-state" data-user="' + u.id + '">' + (pm.on ? I('check') + '검수 가능' : I('cross') + '권한 없음') + '</span></label></td>' +
          '<td><label class="sr-only" for="scope-' + u.id + '">' + u.name + ' 검수 범위</label><select id="scope-' + u.id + '" class="select small" data-scope="' + u.id + '">' + opt('소속 과제', '소속 과제', pm.scope) + opt('전체 과제', '전체 과제', pm.scope) + '</select></td><td>' + u.dept + '</td><td class="nowrap">' + u.role + '</td>' +
          '<td class="nowrap small">' + D.fDT(pm.at) + '<span class="sub-line">' + esc(pm.by) + '</span>' + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    return screen('adm-users', html);
  }

  // RMS 연동 (샘플 데이터로 동작: 연결 테스트·지금 동기화·보안 설정 변경, 상태는 w159921.v1에 저장)
  var SEC_DEF = { ip: '10.20.0.0/16', tokenH: 24, autoRenew: true, logKeep: '1년' };
  var busy = null;      // 'test' | 'sync' | null
  var newAt = null;     // 방금 추가된 호출 기록(강조)
  function sec() { var s = S(); if (!s.sec) { s.sec = { ip: SEC_DEF.ip, tokenH: SEC_DEF.tokenH, autoRenew: SEC_DEF.autoRenew, logKeep: SEC_DEF.logKeep }; } return s.sec; }
  function callResult(c) {
    if (c.ok) return '<span class="badge success">' + I('check') + '성공</span>';
    return '<span class="badge danger">' + I('exclamation') + '시간 초과</span>';
  }
  function vIntegration() {
    var s = S(), x = sec(), calls = s.calls.slice(0, 6), last = s.calls[0] || { at: s.lastSync, ms: 286 };
    var oks = s.calls.filter(function (c) { return c.ok; }).slice(0, 10);
    var avg = oks.length ? oks.reduce(function (n, c) { return n + c.ms; }, 0) / oks.length : 0;
    var html = title('RMS 연동') +
      '<div class="page-desc"><p>기관 RMS와의 조회·전송 연결 상태예요. 연결을 시험하거나 구매정보를 지금 다시 불러올 수 있어요.</p>' +
      '<div class="int-actions">' +
      '<button type="button" class="btn secondary medium" data-act="int-test" data-testid="int-test"' + (busy ? ' disabled' : '') + (busy === 'test' ? ' aria-busy="true"' : '') + '>' + (busy === 'test' ? '<span class="spin-sm" aria-hidden="true"></span>연결 확인 중…' : I('plug-connection') + '연결 테스트') + '</button>' +
      '<button type="button" class="btn tertiary medium" data-act="int-sync" data-testid="int-sync"' + (busy ? ' disabled' : '') + (busy === 'sync' ? ' aria-busy="true"' : '') + '>' + (busy === 'sync' ? '<span class="spin-sm" aria-hidden="true"></span>불러오는 중…' : I('refresh') + '지금 동기화') + '</button></div></div>' +
      '<dl class="status-card" data-testid="integration-status"><div><dt>연결 상태</dt><dd data-testid="int-state">' + (busy ? '<span class="badge gray">' + I('time-past') + '확인 중</span>' : '<span class="badge success">' + I('check') + '정상</span> API 응답') + '</dd></div>' +
      '<div><dt>최근 호출</dt><dd data-testid="int-last">' + D.fMD(last.at) + '</dd></div><div><dt>평균 응답 시간</dt><dd data-testid="int-avg">' + (avg / 1000).toFixed(1) + '초</dd></div></dl>' +
      '<p class="small muted" style="margin-bottom:8px">마지막 구매정보 동기화 <b data-testid="int-sync-time">' + D.fMD(s.lastSync) + '</b></p>' +
      '<h2 class="sec-title sm">최근 호출 기록</h2><div class="table-wrap"><table class="tbl compact" data-testid="call-table"><thead><tr><th>일시</th><th>구분 · 대상</th><th>결과 · 응답 시간</th></tr></thead><tbody>' +
      calls.map(function (c) { return '<tr' + (newAt && c.at === newAt ? ' class="is-new"' : '') + ' data-testid="call-row"><td class="nowrap">' + D.fDate(c.at) + '<span class="sub-line">' + D.fTime(c.at, true) + '</span></td><td>' + esc(c.type) + '<span class="sub-line">' + esc(c.target) + '</span></td><td class="nowrap">' + callResult(c) + '<span class="sub-line">' + (c.ms / 1000).toFixed(1) + '초</span></td></tr>'; }).join('') +
      '</tbody></table></div>' +
      '<h2 class="sec-title sm">보안 설정</h2><div class="table-wrap"><table class="tbl sec-tbl" data-testid="sec-table"><tbody>' +
      secRow('ip', '접근 허용 IP', esc(x.ip) + '<span class="sub-line">이 대역에서만 RMS를 호출해요 (샘플)</span>') +
      secRow('token', '인증 토큰 만료', x.tokenH + '시간, ' + (x.autoRenew ? '자동 갱신' : '만료 시 재발급')) +
      '<tr><th scope="row">전송 데이터</th><td>검수 완료 확인서 + 메타데이터 (사진 원본 미전송)</td><td></td></tr>' +
      secRow('log', '접근 기록', '관리자 조회·권한 변경 기록 ' + esc(x.logKeep) + ' 보관') +
      '</tbody></table></div>';
    return screen('adm-integration', html);
  }
  function secRow(k, label, val) {
    return '<tr data-sec="' + k + '"><th scope="row">' + label + '</th><td data-testid="sec-' + k + '">' + val + '</td>' +
      '<td class="sec-edit"><button type="button" class="btn tertiary small" data-act="sec-edit" data-key="' + k + '" aria-label="' + label + ' 변경">변경</button></td></tr>';
  }
  function refreshMain(focusSel) {
    var m = root.querySelector('#main'); if (!m) return;
    m.innerHTML = vIntegration(); D.nowrapCodes(m);
    if (focusSel) { var f = m.querySelector(focusSel); if (f) f.focus({ preventScroll: true }); }
  }
  function runCall(kind) {
    if (busy) return;
    busy = kind; refreshMain('[data-act=int-' + kind + ']');
    setTimeout(function () {
      var s = S(), now = D.iso(), ms;
      if (kind === 'test') {
        ms = 160 + Math.round(Math.random() * 180);
        s.calls.unshift({ at: now, type: '연결 테스트', target: 'RMS API 상태 확인', ok: true, ms: ms });
      } else {
        ms = 240 + Math.round(Math.random() * 120);
        s.lastSync = now;
        s.calls.unshift({ at: now, type: '조회', target: '구매건 ' + D.RMS.length + '건', ok: true, ms: ms });
      }
      D.save(); busy = null; newAt = now;
      if (parse().name === 'integration') refreshMain('[data-act=int-' + kind + ']');
      D.toast(kind === 'test' ? 'RMS 연결이 정상이에요 · 응답 ' + (ms / 1000).toFixed(1) + '초' : 'RMS 구매정보를 다시 불러왔어요 (' + D.RMS.length + '건)', kind === 'test' ? 'check' : 'refresh');
    }, 900);
  }
  function editSec(k, err, draft) {
    var x = sec(), body, ttl;
    if (k === 'ip') {
      ttl = '접근 허용 IP 변경';
      body = '<div class="field"><label class="field-label" for="sec-ip">허용 대역 (CIDR)</label><input id="sec-ip" class="input" type="text" inputmode="decimal" autocomplete="off" value="' + esc(draft != null ? draft : x.ip) + '"' + (err ? ' aria-invalid="true" aria-describedby="sec-ip-err" style="border-color:var(--danger)"' : '') + '>' +
        (err ? '<p class="help" id="sec-ip-err" style="color:var(--danger-text)">' + I('exclamation') + err + '</p>' : '<p class="help">' + I('info') + '예: 10.20.0.0/16</p>') + '</div>';
    } else if (k === 'token') {
      ttl = '인증 토큰 만료 변경';
      body = '<div class="field"><label class="field-label" for="sec-token">만료 시간</label><select id="sec-token" class="select">' +
        [1, 6, 12, 24, 72].map(function (h) { return '<option value="' + h + '"' + (h === x.tokenH ? ' selected' : '') + '>' + h + '시간</option>'; }).join('') + '</select></div>' +
        '<label class="check"><input type="checkbox" id="sec-renew"' + (x.autoRenew ? ' checked' : '') + '><span class="box">' + I('check') + '</span><span>만료 전에 자동으로 갱신</span></label>';
    } else {
      ttl = '접근 기록 보관 기간 변경';
      body = '<div class="field"><label class="field-label" for="sec-log">보관 기간</label><select id="sec-log" class="select">' +
        ['6개월', '1년', '3년'].map(function (v) { return '<option' + (v === x.logKeep ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select></div>';
    }
    D.sheet({ testid: 'sec-sheet', title: ttl, body: body, cancel: '취소', ok: '저장', okTestid: 'sec-save',
      onCancel: function () { var b = root.querySelector('[data-act=sec-edit][data-key=' + k + ']'); if (b) b.focus(); },
      onOk: function (dim) {
        var msg;
        if (k === 'ip') {
          var v = dim.querySelector('#sec-ip').value.trim();
          var ok = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/.exec(v);
          if (!ok || ok.slice(1, 5).some(function (n) { return +n > 255; }) || +ok[5] > 32) { editSec(k, 'IP 대역 형식이 맞지 않아요. 예: 10.20.0.0/16', v); return; }
          x.ip = v; msg = '접근 허용 IP를 ' + v + '(으)로 바꿨어요';
        } else if (k === 'token') {
          x.tokenH = +dim.querySelector('#sec-token').value; x.autoRenew = dim.querySelector('#sec-renew').checked;
          msg = '인증 토큰 만료를 ' + x.tokenH + '시간' + (x.autoRenew ? '(자동 갱신)' : '') + '으로 바꿨어요';
        } else {
          x.logKeep = dim.querySelector('#sec-log').value; msg = '접근 기록 보관 기간을 ' + x.logKeep + '으로 바꿨어요';
        }
        D.save(); newAt = null; refreshMain('[data-act=sec-edit][data-key=' + k + ']');
        var row = root.querySelector('tr[data-sec=' + k + ']'); if (row) row.classList.add('is-new');
        D.toast(msg, 'check');
      } });
    if (err) { var inp = document.getElementById('sec-ip'); if (inp) inp.focus(); }
  }
  function vNotFound() { return screen('notfound', title('페이지를 찾을 수 없어요') + '<a class="btn primary" href="#/">전송 현황으로</a>'); }

  function render() {
    var s = S();
    if (!s.session.loggedIn) { sessionStorage.setItem('w159921.next', 'admin.html' + (location.hash || '#/')); location.replace('index.html#/login'); return; }
    var r = parse();
    if (r.name !== 'integration') { newAt = null; }
    var key = r.name === 'inspection' ? 'inspections' : r.name;
    var body = { status: vStatus, inspections: vInspections, inspection: function () { return vInspection(r.id); }, users: vUsers, integration: vIntegration, notfound: vNotFound }[r.name]();
    root.innerHTML = header() + '<div class="adm-layout">' + sideNav(key) + '<main id="main" class="adm-main" data-testid="adm-content">' + body + '</main></div>' + D.footer(true);
    var t = root.querySelector('[data-testid=page-title]');
    document.title = (t ? t.textContent : '관리자') + ' | 다온검수 관리자';
    if (!firstRender) { W.scrollTo(0, 0); if (t) t.focus({ preventScroll: true }); }
    D.nowrapCodes(root);
    var cur = root.querySelector('.side-nav a[aria-current=page]'), nav = root.querySelector('.side-nav');
    if (cur && nav && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = Math.max(0, cur.offsetLeft - 16);
    firstRender = false;
  }

  root.addEventListener('click', function (e) {
    var a = e.target.closest('[data-act]'); if (!a) return;
    var act = a.getAttribute('data-act');
    if (act === 'logout') { var s = S(); s.session.loggedIn = false; D.save(); sessionStorage.removeItem('w159921.next'); location.href = 'index.html#/login'; }
    if (act === 'flt-reset') { flt = { period: 'all', status: 'all' }; render(); }
    if (act === 'int-test') runCall('test');
    if (act === 'int-sync') runCall('sync');
    if (act === 'sec-edit') editSec(a.getAttribute('data-key'));
  });
  root.addEventListener('change', function (e) {
    var t = e.target, s = S();
    if (t.matches('[data-perm]')) {
      var id = t.getAttribute('data-perm'), pm = s.perms[id];
      pm.on = t.checked; pm.at = D.iso(); pm.by = D.ADMIN.name; D.save();
      if (id === D.ME.id) s.alerts.push({ id: 'a' + Date.now(), at: pm.at, kind: pm.on ? 'info' : 'danger', text: pm.on ? '검수 권한이 부여됐어요(구매지원팀 박서준)' : '검수 권한이 해제됐어요(구매지원팀 박서준)', href: '#/me', read: false }), D.save();
      t.setAttribute('aria-checked', t.checked);
      var stEl = root.querySelector('[data-testid=perm-state][data-user="' + id + '"]');
      stEl.className = 'perm-state ' + (pm.on ? 'on' : 'off'); stEl.innerHTML = pm.on ? I('check') + '검수 가능' : I('cross') + '권한 없음';
      var cell = t.closest('tr').lastElementChild; cell.innerHTML = D.fDT(pm.at) + '<span class="sub-line">' + esc(pm.by) + '</span>';
      D.toast('권한을 바꿨어요 · ' + t.getAttribute('aria-label').replace(' 검수 권한', '') + ' ' + (pm.on ? '검수 가능' : '권한 없음'), 'check');
    } else if (t.matches('[data-scope]')) {
      var pm2 = s.perms[t.getAttribute('data-scope')]; pm2.scope = t.value; pm2.at = D.iso(); pm2.by = D.ADMIN.name; D.save();
      t.closest('tr').lastElementChild.innerHTML = D.fDT(pm2.at) + '<span class="sub-line">' + esc(pm2.by) + '</span>';
      D.toast('검수 범위를 ' + t.value + '(으)로 바꿨어요', 'check');
    } else if (t.matches('[data-flt]')) {
      flt[t.getAttribute('data-flt')] = t.value; render();
      var el = root.querySelector('[data-flt="' + t.getAttribute('data-flt') + '"]'); if (el) el.focus();
    }
  });

  W.App = { render: render };
  W.addEventListener('hashchange', render);
  render();
  D.resetDemo();
})(window);
