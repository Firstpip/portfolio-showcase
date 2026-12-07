/* 다온검수 — 검수 앱(index.html). 해시 라우팅, 상태는 localStorage(w159921.v1, 관리자와 공유). */
(function (W) {
  'use strict';
  var D = W.D, I = D.icon, esc = D.esc;
  var root = document.getElementById('app');
  var filter = 'all';
  var cam = null;          // { id, kind, phase, photo }
  var clock = null;
  var firstRender = true;
  var PUBLIC = { login: 1, privacy: 1, terms: 1, sources: 1 };

  function S() { return D.load(); }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }
  function perm() { var p = S().perms[D.ME.id]; return p && p.on; }

  function parse() {
    var h = (location.hash || '#/').replace(/^#/, '');
    var parts = h.split('?')[0].split('/').filter(Boolean);
    if (!parts.length) return { name: 'list' };
    if (parts[0] === 'po' && parts[1]) {
      if (!parts[2]) return { name: 'detail', id: parts[1] };
      if (parts[2] === 'photo' && (parts[3] === 'item' || parts[3] === 'invoice') && !parts[4]) return { name: 'camera', id: parts[1], kind: parts[3] };
      if (parts[2] === 'inspect' && !parts[3]) return { name: 'inspect', id: parts[1] };
      if (parts[2] === 'confirm' && !parts[3]) return { name: 'confirm', id: parts[1] };
      if (parts[2] === 'done' && !parts[3]) return { name: 'done', id: parts[1] };
    }
    if (parts[0] === 'certs' && !parts[2]) return parts[1] ? { name: 'certDetail', cert: decodeURIComponent(parts[1]) } : { name: 'certs' };
    if (parts.length === 1 && { alerts: 1, me: 1, login: 1, privacy: 1, terms: 1, sources: 1 }[parts[0]]) return { name: parts[0] };
    return { name: 'notfound' };
  }

  // ───────── 화면 틀 ─────────
  var NAV = [
    { key: 'inspect', href: '#/', label: '검수', off: 'clipboard-list-check', on: 's-clipboard-list-check' },
    { key: 'certs', href: '#/certs', label: '확인서', off: 'file-signature', on: 's-file-signature' },
    { key: 'alerts', href: '#/alerts', label: '알림', off: 'bell', on: 's-bell' },
    { key: 'me', href: '#/me', label: '내 정보', off: 'user', on: 's-user' }
  ];
  function navKey(r) {
    if (r.name === 'certs' || r.name === 'certDetail') return 'certs';
    if (r.name === 'alerts') return 'alerts';
    if (r.name === 'me') return 'me';
    if (r.name === 'list' || r.name === 'detail' || r.name === 'camera' || r.name === 'inspect' || r.name === 'confirm' || r.name === 'done') return 'inspect';
    return '';
  }
  function header(r, logged) {
    var unread = S().alerts.filter(function (a) { return !a.read; }).length;
    var nk = navKey(r);
    var h = '<header class="hd" data-testid="app-header"><div class="hd-inner">' +
      '<a class="logo" href="#/" aria-label="다온검수 처음으로">' + D.logoMark() + '<span class="logo-text"><b>다온검수</b><small>가온연구관리원 물품 검수</small></span></a>';
    if (logged) {
      h += '<div class="hd-actions"><span class="hd-org">가온연구관리원 · ' + esc(D.ME.dept) + '</span>' +
        '<a class="hd-btn account" href="#/me" data-testid="account-name" aria-label="내 정보: 김지윤">' + I('circle-user') + '<span>' + esc(D.ME.name) + '</span></a></div>';
    }
    h += '</div>';
    if (logged) {
      h += '<nav class="main-nav" data-testid="main-nav" aria-label="주 메뉴"><ul>' + NAV.map(function (n) {
        return '<li><a href="' + n.href + '" data-testid="nav-' + n.key + '"' + (nk === n.key ? ' aria-current="page"' : '') + '>' +
          I(n.off, 'ico-off') + I(n.on, 'ico-on') + '<span>' + n.label + '</span>' +
          (n.key === 'alerts' && unread ? '<span class="nav-count" aria-label="읽지 않은 알림 ' + unread + '건">' + unread + '</span>' : '') + '</a></li>';
      }).join('') + '</ul></nav>';
    }
    return h + '</header>';
  }

  function steps(cur, id) {
    var r = D.ins(id), ph = r.photos || {};
    var done = [!!ph.item, !!ph.invoice, !!r.signature && r.status !== 'pending' && allChecked(r), r.status === 'sent'];
    var names = ['물품 사진', '거래명세서', '납품 확인·서명', '확인서 전송'];
    return '<ol class="steps" data-testid="step-indicator" aria-label="검수 단계">' + names.map(function (n, i) {
      var cls = (i === cur ? 'active' : done[i] ? 'done' : '');
      return '<li class="' + cls + '"' + (i === cur ? ' aria-current="step"' : '') + '><span class="dot">' + (cls === 'done' ? I('check') : '') + '</span>' +
        '<i class="step-num" data-testid="step-num">' + (i + 1) + '단계</i><span class="step-title" data-testid="step-title">' + n + '</span>' +
        '<span class="sr-only">' + (cls === 'done' ? ' 완료' : i === cur ? ' 현재 단계' : ' 대기') + '</span></li>';
    }).join('') + '</ol>';
  }
  function allChecked(r) { var c = r.checks || {}; return !!(c.qty && c.condition && c.spec); }

  function screen(name, inner) { return '<section data-testid="screen" data-screen="' + name + '">' + inner + '</section>'; }
  function title(t, extra) { return '<h1 class="page-title" data-testid="page-title" tabindex="-1">' + t + '</h1>' + (extra || ''); }

  // ───────── 검수 목록 ─────────
  function vList() {
    var s = S();
    var counts = { all: 0, pending: 0, progress: 0, failed: 0, sent: 0 };
    D.RMS.forEach(function (p) { counts.all++; counts[D.stage(p.id).key]++; });
    var chips = [['all', '전체'], ['pending', '검수 대기'], ['progress', '진행 중'], ['failed', '전송 실패'], ['sent', '전송 완료']];
    var list = D.RMS.filter(function (p) { return filter === 'all' || D.stage(p.id).key === filter; });
    var html = title('검수할 구매건') +
      '<div class="page-desc" data-testid="page-desc"><p>RMS에서 불러온 구매건이에요. 구매정보는 다시 입력하지 않아요.</p>' +
      '<div class="meta"><span>마지막 동기화 <b data-testid="sync-time">' + D.fMD(s.lastSync) + '</b></span>' +
      '<button type="button" class="btn text" data-act="sync">' + I('refresh', 's16') + '새로고침</button></div></div>' +
      '<div class="chips" data-testid="status-chips" role="group" aria-label="상태로 거르기">' + chips.map(function (c) {
        return '<button type="button" class="chip" data-filter="' + c[0] + '" aria-pressed="' + (filter === c[0]) + '">' + c[1] + ' <span class="n">' + counts[c[0]] + '</span></button>';
      }).join('') + '</div>';
    if (!list.length) {
      html += '<div class="empty" data-testid="empty">' + I('list') + '<p>해당 상태의 구매건이 없어요</p><button type="button" class="btn tertiary medium" data-filter="all">전체 보기</button></div>';
    } else {
      html += '<ul class="po-list" data-testid="po-list">' + list.map(card).join('') + '</ul>';
    }
    return screen('inspect-list', html);
  }
  function card(p) {
    var st = D.stage(p.id), r = D.ins(p.id);
    var btn;
    if (st.key === 'sent') btn = '<a class="btn secondary" data-testid="po-open" href="#/certs/' + r.certNo + '">확인서 보기</a>';
    else if (st.key === 'failed') btn = '<a class="btn secondary" data-testid="po-open" href="#/po/' + p.id + '/confirm">다시 전송</a>';
    else btn = '<a class="btn secondary" data-testid="po-open" href="#/po/' + p.id + '">' + (st.key === 'pending' ? '검수하기' : '이어서 검수') + '</a>';
    return '<li class="card" data-testid="po-card" data-po="' + p.id + '">' +
      '<div class="card-badges">' + D.badge(st) + '</div>' +
      '<h2 class="card-title" data-testid="po-title">' + esc(p.name) + '</h2>' +
      '<p class="card-desc" data-testid="po-desc">' + esc(p.supplier) + ' · ' + esc(p.project) + '</p>' +
      '<dl class="kv"><dt>구매번호</dt><dd>' + p.id + '</dd><dt>금액</dt><dd>' + D.won(p.amount) + '</dd><dt>수량</dt><dd>' + p.qty + '개</dd><dt>납품일</dt><dd>' + D.fDate(p.delivery) + '</dd></dl>' +
      (st.key === 'failed' ? '<p class="card-note">' + I('exclamation') + '<span>RMS 응답 지연 — 다시 전송이 필요해요</span></p>' : '') +
      (st.key === 'sent' ? '<p class="card-note" style="color:var(--success-text)">' + I('check') + '<span>' + D.fMD(r.sentAt) + ' 확인서 전송 · ' + r.rmsReceipt + '</span></p>' : '') +
      '<div class="card-foot">' + btn + '</div>' +
      '<div class="card-tags"><span class="tag">#' + p.projectNo + '</span><span class="tag">#' + esc(p.requester) + ' 요청</span></div></li>';
  }

  // ───────── 구매건 상세 ─────────
  function vDetail(id) {
    var p = D.byId(id); if (!p) return vNotFound();
    var r = D.ins(id), st = D.stage(id), ph = r.photos || {};
    var cur = !ph.item ? 0 : !ph.invoice ? 1 : r.status === 'sent' ? 3 : r.status === 'failed' ? 3 : 2;
    var html = '<a class="back" data-testid="back" href="#/">' + I('angle-left', 's20') + '검수 목록</a>' +
      '<div class="title-row">' + title(esc(p.name)) + D.badge(st) + '</div>' + steps(cur, id) +
      '<h2 class="sec-title" style="margin-top:0">RMS 구매정보</h2>' +
      '<dl class="info-list">' +
      row('구매번호', p.id) + row('과제', esc(p.project) + ' (' + p.projectNo + ')') + row('품명', esc(p.name)) + row('규격', esc(p.spec)) +
      row('수량', p.qty + '개') + row('단가', D.won(p.unit)) + '<div><dt>금액</dt><dd class="amount" data-testid="rms-amount">' + D.won(p.amount) + '</dd></div>' +
      row('공급업체', esc(p.supplier)) + row('납품일', D.fDate(p.delivery)) + row('구매 요청자', esc(p.requester) + ' (' + D.ME.dept + ')') + '</dl>' +
      '<p class="lock-note">' + I('lock') + 'RMS에서 불러온 값이에요(수정 불가)</p>' +
      '<h2 class="sec-title">증빙 사진</h2>' + captureBox(p, r, 'item') + captureBox(p, r, 'invoice');
    var bar;
    if (r.status === 'sent') bar = '<a class="btn tertiary" href="#/">목록으로</a><a class="btn primary" href="#/certs/' + r.certNo + '">확인서 보기</a>';
    else if (r.status === 'failed') bar = '<a class="btn tertiary" href="#/">목록으로</a><a class="btn primary" href="#/po/' + id + '/confirm">확인서 다시 전송</a>';
    else {
      var ok = perm();
      bar = '<a class="btn tertiary" href="#/">목록으로</a><button type="button" class="btn primary" data-testid="start-inspection" data-act="start"' + (ok ? '' : ' disabled aria-describedby="start-reason"') + '>' + (st.key === 'pending' ? '검수 시작' : '이어서 검수') + '</button>';
      if (!ok) bar = '<p class="action-reason" id="start-reason">' + I('lock') + '검수 권한이 없어요. 관리자에게 요청하세요</p><div class="inner">' + bar + '</div>';
    }
    if (bar.indexOf('class="inner"') < 0) bar = '<div class="inner">' + bar + '</div>';
    return screen('po-detail', html + '<div class="action-bar">' + bar + '</div>');
  }
  function row(k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; }
  function captureBox(p, r, kind) {
    var ph = (r.photos || {})[kind];
    var name = kind === 'item' ? '① 물품 사진' : '② 거래명세서';
    var h = '<section class="capture-box" data-testid="capture-box" data-kind="' + kind + '"><div class="capture-head"><h3>' + name + '</h3>' +
      (ph ? '<p class="count"><em>1장</em> / 최대 3장</p>' : '<span class="badge gray">필수</span>') + '</div>';
    if (!ph) {
      h += '<div class="capture-drop" data-testid="capture-drop"><p>앱에서 직접 촬영한 사진만 등록돼요<br>(갤러리 불가)</p>' +
        '<button type="button" class="btn primary medium" data-testid="capture-open" data-act="open-cam" data-kind="' + kind + '"' + (perm() && r.status !== 'sent' ? '' : ' disabled') + '>' + I('camera') + '촬영하기</button></div>';
    } else {
      h += '<div class="captured">' + D.shot(ph, p.id, 'mini') + '<div class="meta">' +
        '<span><span class="badge success">' + I('shield-check') + '원본 보호됨</span></span>' +
        '<span class="muted">' + D.fDT(ph.takenAt) + ' 촬영</span><span class="muted">지문 <span class="hash">' + ph.hash + '</span></span>' +
        (r.status === 'sent' || r.status === 'failed' ? '' : '<span><button type="button" class="btn tertiary small" data-act="retake-box" data-kind="' + kind + '">다시 찍기</button></span>') + '</div></div>';
    }
    return h + '</section>';
  }

  // ───────── 카메라 · 미리보기 ─────────
  function vCamera(id, kind) {
    var p = D.byId(id); if (!p) return vNotFound();
    if (!cam || cam.id !== id || cam.kind !== kind) cam = { id: id, kind: kind, phase: 'live', photo: null, flash: false };
    var n = kind === 'item' ? 1 : 2, nm = kind === 'item' ? '물품 사진' : '거래명세서';
    var top = '<div class="cam-top"><button type="button" class="icon-btn" data-act="cam-close" aria-label="촬영 닫기">' + I('cross') + '</button>';
    if (cam.phase === 'preview') {
      var ph = cam.photo;
      return screen('camera', '<div class="camera" data-testid="camera-view" data-kind="' + kind + '" data-phase="preview">' + top +
        '<h1 data-testid="page-title" tabindex="-1">' + nm + ' 확인 ' + n + '/2</h1></div>' +
        '<div data-testid="photo-preview"><div class="viewfinder"><img src="' + D.IMG + ph.img + '" alt="방금 찍은 ' + nm + '">' + D.watermark(ph, id) + '</div>' +
        '<div class="preview-sheet"><h2>찍은 사진을 확인해 주세요</h2>' +
        '<div class="protect"><span class="badge success">' + I('shield-check') + '원본 보호됨</span><span class="small muted">원본 지문 <span class="hash">' + ph.hash + '</span></span></div>' +
        '<dl class="meta-list">' + mrow('촬영 일시', D.fDateW(ph.takenAt) + ' ' + D.fTime(ph.takenAt, true)) + mrow('촬영 위치', esc(ph.addr)) +
        mrow('위경도', ph.lat.toFixed(5) + ', ' + ph.lng.toFixed(5) + ' (±' + ph.acc + 'm)') + mrow('구매번호', id) + mrow('촬영자', esc(ph.by)) + '</dl>' +
        '<p class="help">' + I('lock') + '원본은 편집·자르기를 할 수 없어요. 바꾸려면 다시 찍어 주세요.</p>' +
        (kind === 'invoice' ? ocrPanel(p) : '') + '</div>' +
        '<div class="action-bar on-dark"><div class="inner"><button type="button" class="btn tertiary" data-testid="retake" data-act="retake">다시 찍기</button>' +
        '<button type="button" class="btn primary" data-testid="use-photo" data-act="use-photo">이 사진 사용</button></div></div></div></div>');
    }
    var live = { takenAt: new Date(), addr: D.LOC.addr, lat: D.LOC.lat, lng: D.LOC.lng, acc: D.LOC.acc, by: D.ME.name };
    return screen('camera', '<div class="camera" data-testid="camera-view" data-kind="' + kind + '" data-phase="live">' + top +
      '<h1 data-testid="page-title" tabindex="-1">' + nm + ' 촬영 ' + n + '/2</h1>' +
      '<button type="button" class="cam-loc" data-act="loc">' + I('marker', 's16') + '위치 확인됨 ±8m</button></div>' +
      '<p class="cam-guide">' + (kind === 'item' ? '물품 전체가 보이게 찍어 주세요' : '명세서 전체가 보이게 찍어 주세요') + '</p>' +
      '<div class="viewfinder"><img src="' + D.IMG + (kind === 'item' ? p.itemImg : p.invImg) + '" alt="카메라 화면: ' + esc(p.name) + ' ' + nm + '"><div class="grid"></div>' +
      D.watermark(live, id, true) + '<div class="flash"></div></div>' +
      '<div class="cam-bar"><button type="button" class="gallery-locked" data-testid="gallery-locked" data-act="gallery" aria-label="갤러리 불가: 앱에서 직접 촬영한 사진만 등록할 수 있어요">' + I('lock') + '<span>갤러리 불가</span></button>' +
      '<button type="button" class="shutter" data-testid="shutter" data-act="shutter" aria-label="촬영"><span></span></button>' +
      '<button type="button" class="cam-flash" data-act="flash" aria-pressed="' + cam.flash + '">' + I('bolt') + '<span>플래시 ' + (cam.flash ? '켬' : '끔') + '</span></button></div></div>');
  }
  function mrow(k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; }
  function ocrPanel(p) {
    return '<details class="ocr" data-testid="ocr-panel"><summary>글자 인식 결과 (선택 기능)' + I('angle-down', 's20') + '</summary><div class="ocr-body">' +
      '<table><tbody><tr><th>품명</th><td>' + esc(p.name) + ' <span class="badge success">' + I('check') + 'RMS와 일치</span></td></tr>' +
      '<tr><th>수량</th><td>' + p.qty + '개 <span class="badge success">' + I('check') + 'RMS와 일치</span></td></tr>' +
      '<tr><th>금액</th><td>' + D.won(p.amount) + ' <span class="badge success">' + I('check') + 'RMS와 일치</span></td></tr></tbody></table>' +
      '<p class="help">' + I('info') + '선택 기능이에요. 포함하면 수량·금액을 확인서에 함께 적어요.</p></div></details>';
  }

  // ───────── 납품 확인 · 서명 ─────────
  function vInspect(id) {
    var p = D.byId(id); if (!p) return vNotFound();
    var r = D.ins(id), ph = r.photos || {}, c = r.checks || {};
    var html = '<a class="back" data-testid="back" href="#/po/' + id + '">' + I('angle-left', 's20') + '구매건 정보</a>' +
      '<div class="title-row">' + title('납품 확인·서명') + '</div>' + steps(2, id) +
      '<form data-testid="inspect-form" novalidate onsubmit="return false">' +
      '<h2 class="sec-title sm" style="margin-top:0">촬영한 사진</h2><div class="thumbs">' +
      '<figure>' + D.shot(ph.item, id, 'thumb') + '<figcaption>① 물품 사진</figcaption></figure>' +
      '<figure>' + D.shot(ph.invoice, id, 'thumb') + '<figcaption>② 거래명세서</figcaption></figure></div>' +
      '<h2 class="sec-title sm">확인 항목</h2><div class="checks" role="group" aria-label="납품 확인 항목">' +
      chk('qty', '수량이 구매 수량(' + p.qty + '개)과 같아요', c.qty) + chk('condition', '외관에 파손·결함이 없어요', c.condition) +
      chk('spec', '규격이 구매정보(' + esc(p.spec.split(' ')[0]) + ')와 같아요', c.spec) + '</div>' +
      '<h2 class="sec-title sm">인수자 확인</h2>' +
      '<div class="field"><label class="field-label" for="receiver" data-testid="receiver-label">인수자</label>' +
      '<input id="receiver" class="input" type="text" readonly value="' + esc(D.ME.name) + ' (' + esc(D.ME.dept) + ')" data-testid="receiver-name">' +
      '<p class="help">' + I('info') + '로그인한 본인이 인수자로 기록돼요</p></div>' +
      '<div class="field"><label class="field-label" for="note">검수 의견 (선택)</label>' +
      '<textarea id="note" class="textarea" data-testid="note-field" placeholder="특이사항이 있으면 적어 주세요(선택)" maxlength="200">' + esc(r.note || '') + '</textarea></div>' +
      '<h2 class="sec-title sm">전자서명</h2>' +
      '<div class="sign-pad' + (r.signature ? ' signed' : '') + '" data-testid="sign-pad" role="img" aria-label="서명판: 손가락이나 마우스로 서명해 주세요"><canvas></canvas>' +
      '<span class="sign-line"></span><span class="sign-ph">이 칸에 서명해 주세요</span><span class="sign-pad-end" data-testid="sign-pad-end" aria-hidden="true">' + I('cross', 's16') + '</span></div>' +
      '<div class="sign-tools"><p class="sign-state' + (r.signature ? ' ok' : '') + '" data-sign-state aria-live="polite">' + (r.signature ? I('check-circle', 's16') + '서명했어요' : '서명 전이에요') + '</p>' +
      '<button type="button" class="btn tertiary small" data-testid="sign-clear" data-act="sign-clear">서명 지우기</button></div></form>';
    return screen('inspect', html + '<div class="action-bar"><p class="action-reason" data-reason aria-live="polite">' + reasonText(r) + '</p><div class="inner">' +
      '<a class="btn tertiary" data-testid="back-step" href="#/po/' + id + '">이전</a>' +
      '<button type="button" class="btn primary" data-testid="to-confirm" data-act="to-confirm">확인서 확인</button></div></div>');
  }
  function chk(k, label, on) {
    return '<label class="check" data-testid="check-' + k + '"><input type="checkbox" name="' + k + '"' + (on ? ' checked' : '') + '><span class="box" aria-hidden="true">' + I('check') + '</span><span>' + label + '</span></label>';
  }
  function reasonText(r) {
    var c = r.checks || {}, left = ['qty', 'condition', 'spec'].filter(function (k) { return !c[k]; }).length;
    if (!left && r.signature) return I('check-circle') + '준비됐어요. 확인서를 확인한 뒤 전송해요';
    var t = [];
    if (left) t.push('확인 항목 ' + left + '개');
    if (!r.signature) t.push('서명');
    return I('info') + t.join('와 ') + '이 남았어요';
  }

  // ───────── 확인서 문서 ─────────
  function docBody(id, opt) {
    var p = D.byId(id), r = D.ins(id), ph = r.photos || {};
    var rowsPh = ['item', 'invoice'].map(function (k) {
      var x = ph[k]; if (!x) return '';
      return '<tr><th scope="row">' + (k === 'item' ? '물품 사진' : '거래명세서') + '</th><td class="nowrap">' + D.fDT(x.takenAt) + '</td><td>' + esc(x.addr) + '<br><span class="xsmall">' + x.lat.toFixed(5) + ', ' + x.lng.toFixed(5) + '</span></td><td class="hash">' + x.hash + '</td></tr>';
    }).join('');
    return '<div class="doc-head"><h2>물품 검수 완료 확인서</h2><p>확인서 번호 ' + (r.certNo ? '<b>' + r.certNo + '</b>' : '전송 시 발급') + ' · 발행 가온연구관리원</p></div>' +
      '<h3>구매정보 (RMS)</h3><div class="table-wrap"><table class="tbl"><tbody>' +
      '<tr><th scope="row">구매번호</th><td>' + p.id + '</td></tr><tr><th scope="row">과제</th><td>' + esc(p.project) + ' (' + p.projectNo + ')</td></tr>' +
      '<tr><th scope="row">품명·규격</th><td>' + esc(p.name) + ' · ' + esc(p.spec) + '</td></tr><tr><th scope="row">수량·금액</th><td>' + p.qty + '개 · ' + D.won(p.amount) + '</td></tr>' +
      '<tr><th scope="row">공급업체</th><td>' + esc(p.supplier) + '</td></tr><tr><th scope="row">납품일</th><td>' + D.fDate(p.delivery) + '</td></tr></tbody></table></div>' +
      '<h3>확인 결과</h3>' +
      '<p class="doc-check">' + I('check-circle') + '수량 일치 (' + p.qty + '개)</p><p class="doc-check">' + I('check-circle') + '외관 이상 없음</p><p class="doc-check">' + I('check-circle') + '규격 일치 (' + esc(p.spec.split(' ')[0]) + ')</p>' +
      (r.note ? '<p class="small muted" style="margin-top:4px">검수 의견: ' + esc(r.note) + '</p>' : '') +
      '<h3>인수자 확인·서명</h3><div class="doc-sign"><div><b>' + esc(D.ME.name) + '</b> (' + esc(D.ME.dept) + ')<br><span class="small muted">서명 ' + (r.signedAt ? D.fDT(r.signedAt) : D.fDT(new Date())) + '</span></div>' +
      (r.signature ? '<img class="sigimg" src="' + r.signature + '" alt="인수자 서명">' : '') + '</div>' +
      '<h3>증빙 사진 정보</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>구분</th><th>촬영 일시</th><th>위치</th><th>원본 지문</th></tr></thead><tbody>' + rowsPh + '</tbody></table></div>' +
      '<p class="help">' + I('info') + '사진 파일은 확인서에 포함되지 않아요(검수 서버 보관).</p>';
  }

  function vConfirm(id) {
    var p = D.byId(id); if (!p) return vNotFound();
    var r = D.ins(id);
    var failed = r.status === 'failed';
    var html = '<a class="back" data-testid="back" href="#/po/' + id + '/inspect">' + I('angle-left', 's20') + '납품 확인</a>' +
      '<div class="title-row">' + title('확인서 확인') + '</div>' + steps(3, id) +
      (failed ? '<div class="alert danger" role="alert">' + I('exclamation') + '<div><b>지난 전송이 실패했어요</b><br>' + D.fMD(r.failedAt) + ' · ' + esc(r.failReason) + '<br>내용은 그대로 두고 다시 전송할 수 있어요.</div></div>' : '') +
      '<article class="doc" data-testid="cert-preview" aria-label="검수 완료 확인서 미리보기">' + docBody(id) + '</article>' +
      '<div class="alert info" style="margin-top:24px">' + I('info') + '<div><b>RMS에는 이 확인서만 전송돼요.</b> 사진 원본은 검수 서버에 보관돼요.</div></div>';
    return screen('confirm', html + '<div class="action-bar"><div class="inner">' +
      '<a class="btn tertiary" data-testid="back-step" href="#/po/' + id + '/inspect">이전</a>' +
      '<button type="button" class="btn primary" data-testid="send-cert" data-act="send">' + (failed ? I('refresh') + '다시 전송' : 'RMS로 확인서 전송') + '</button></div></div>');
  }
  function vSending() {
    return screen('sending', '<div class="sending" role="status"><div class="spinner" aria-hidden="true"></div><p>RMS로 확인서를 보내는 중이에요…</p><p class="small muted">사진은 보내지 않고 확인서만 보내요</p></div>');
  }

  function vDone(id) {
    var p = D.byId(id); if (!p) return vNotFound();
    var r = D.ins(id), ph = r.photos;
    var html = '<div data-testid="send-done" data-state="sent"><div class="done-hero"><div class="ok">' + I('check') + '</div>' +
      title('확인서를 RMS로 보냈어요') + '<p>검수가 끝났어요. 목록과 관리자 화면에 바로 반영돼요.</p></div>' +
      '<dl class="receipt"><div><dt>확인서 번호</dt><dd data-testid="cert-no">' + r.certNo + '</dd></div><div><dt>RMS 접수번호</dt><dd data-testid="rms-receipt">' + r.rmsReceipt + '</dd></div>' +
      '<div><dt>전송 일시</dt><dd>' + D.fDT(r.sentAt) + '</dd></div><div><dt>구매건</dt><dd>' + esc(p.name) + '<br><span class="small muted">' + p.id + '</span></dd></div></dl>' +
      '<h2 class="sec-title sm">증빙 사진 <span class="small muted" style="font-weight:400">(검수 서버 보관 · RMS 미전송)</span></h2><div class="thumbs">' +
      '<figure>' + D.shot(ph.item, id, 'thumb') + '<figcaption>① 물품 사진</figcaption></figure>' +
      '<figure>' + D.shot(ph.invoice, id, 'thumb') + '<figcaption>② 거래명세서</figcaption></figure></div></div>';
    return screen('done', html + '<div class="action-bar"><div class="inner"><a class="btn tertiary" href="#/certs/' + r.certNo + '">확인서 보기</a>' +
      '<a class="btn primary" data-testid="back-to-list" href="#/">목록으로</a></div></div>');
  }

  // ───────── 확인서 탭 ─────────
  function sentList() {
    return D.RMS.map(function (p) { return { p: p, r: D.ins(p.id) }; }).filter(function (x) { return x.r.status === 'sent'; })
      .sort(function (a, b) { return a.r.sentAt < b.r.sentAt ? 1 : -1; });
  }
  function vCerts() {
    var now = new Date(), ym = now.getFullYear() + '-' + D.pad(now.getMonth() + 1);
    var all = sentList(), month = all.filter(function (x) { return x.r.sentAt.slice(0, 7) === ym; });
    var sum = month.reduce(function (s, x) { return s + x.p.amount; }, 0);
    var failed = D.RMS.filter(function (p) { return D.ins(p.id).status === 'failed'; });
    var html = title('검수 완료 확인서') +
      '<dl class="stat-box" data-testid="cert-stats"><div><dt>' + (now.getMonth() + 1) + '월 전송</dt><dd>' + month.length + '<small>건</small></dd></div>' +
      '<div><dt>' + (now.getMonth() + 1) + '월 전송 금액 합계</dt><dd>' + sum.toLocaleString('ko-KR') + '<small>원</small></dd></div></dl>' +
      failed.map(function (p) { return '<div class="alert danger">' + I('exclamation') + '<div><b>전송하지 못한 확인서가 있어요</b><br>' + esc(p.name) + ' (' + p.id + ')<br><a href="#/po/' + p.id + '/confirm" class="btn text" style="padding-left:0;color:inherit">다시 전송하러 가기</a></div></div>'; }).join('') +
      '<h2 class="sec-title sm" style="margin-top:0">전송한 확인서 ' + all.length + '건</h2>';
    if (!all.length) html += '<div class="empty">' + I('document') + '<p>아직 전송한 확인서가 없어요</p><a class="btn tertiary medium" href="#/">검수할 구매건 보기</a></div>';
    else html += '<ul class="doc-rows" data-testid="cert-list">' + all.map(function (x) {
      return '<li class="doc-row" data-cert="' + x.r.certNo + '"><span class="doc-ico">' + I('document') + '</span><div>' +
        '<h3>' + x.r.certNo + ' <span class="badge success">' + I('check') + 'RMS 전송 완료</span></h3>' +
        '<p class="sub">' + esc(x.p.name) + ' · ' + x.p.id + '</p>' +
        '<dl class="kv"><dt>RMS 접수번호</dt><dd>' + x.r.rmsReceipt + '</dd><dt>전송 일시</dt><dd>' + D.fDT(x.r.sentAt) + '</dd><dt>금액</dt><dd>' + D.won(x.p.amount) + '</dd></dl></div>' +
        '<div class="row-act"><a class="btn secondary medium" href="#/certs/' + x.r.certNo + '">확인서 보기</a></div></li>';
    }).join('') + '</ul>';
    return screen('certs', html);
  }
  function vCertDetail(no) {
    var hit = null;
    D.RMS.forEach(function (p) { if (D.ins(p.id).certNo === no) hit = p; });
    if (!hit) return vNotFound();
    var r = D.ins(hit.id);
    var html = '<a class="back" data-testid="back" href="#/certs">' + I('angle-left', 's20') + '확인서 목록</a>' +
      '<div class="title-row">' + title('확인서 보기') + '<span class="badge success">' + I('check') + 'RMS 전송 완료</span></div>' +
      '<dl class="receipt"><div><dt>RMS 접수번호</dt><dd>' + r.rmsReceipt + '</dd></div><div><dt>전송 일시</dt><dd>' + D.fDT(r.sentAt) + '</dd></div></dl>' +
      '<article class="doc" data-testid="cert-doc">' + docBody(hit.id) + '</article>';
    return screen('cert-detail', html);
  }

  // ───────── 알림 ─────────
  function vAlerts() {
    var al = S().alerts.slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var groups = [];
    al.forEach(function (a) { var k = D.fDateW(a.at); var g = groups[groups.length - 1]; if (!g || g.k !== k) groups.push(g = { k: k, items: [] }); g.items.push(a); });
    var html = title('알림') + '<p class="muted" style="margin:-8px 0 24px">검수 결과와 권한 변경을 알려 드려요. 누르면 해당 화면으로 가요.</p>';
    if (!al.length) html += '<div class="empty">' + I('bell') + '<p>새 알림이 없어요</p></div>';
    html += '<div data-testid="alert-list">' + groups.map(function (g) {
      return '<section class="alert-group"><h2>' + g.k + '</h2><ul>' + g.items.map(function (a) {
        var ic = a.kind === 'success' ? 'check' : a.kind === 'danger' ? 'exclamation' : 'shield-check';
        return '<li><a class="alert-item" href="' + a.href + '" data-alert="' + a.id + '"><span class="a-ico ' + a.kind + '">' + I(ic, 's20') + '</span>' +
          '<span class="a-txt"' + (a.read ? '' : ' style="font-weight:700"') + '>' + esc(a.text) + '<span class="a-time">' + D.fTime(a.at) + '</span></span>' +
          (a.read ? '<span></span>' : '<span class="unread-txt"><span class="unread" style="margin:0" aria-hidden="true"></span>새 알림</span>') + '</a></li>';
      }).join('') + '</ul></section>';
    }).join('') + '</div>';
    return screen('alerts', html);
  }

  // ───────── 내 정보 ─────────
  function vMe() {
    var s = S(), pm = s.perms[D.ME.id];
    var html = title('내 정보') +
      '<div class="profile"><span class="avatar">' + I('user') + '</span><div><b>' + esc(D.ME.name) + '</b><p class="sub">' + D.ME.org + ' ' + D.ME.dept + ' · ' + D.ME.role + '</p></div></div>' +
      '<dl class="info-list" style="border-top:0">' + row('사용자 ID', D.ME.id) + row('인증 수단', esc(s.session.method || '간편인증') + ' <span class="small muted">(최근 로그인 ' + D.fMD(s.session.at) + ')</span>') + '</dl>' +
      '<h2 class="sec-title sm">검수 권한</h2>' +
      (pm.on ? '' : '<div class="alert danger" role="alert">' + I('exclamation') + '<div><b>검수 권한이 없어요.</b> 검수를 시작할 수 없어요. 구매지원팀에 요청해 주세요.</div></div>') +
      '<div class="table-wrap"><table class="tbl flush" data-testid="my-perm"><tbody>' +
      '<tr><th scope="row">검수 가능 여부</th><td>' + (pm.on ? '<span class="badge success">' + I('check') + '검수 가능</span>' : '<span class="badge danger">' + I('exclamation') + '권한 없음</span>') + '</td></tr>' +
      '<tr><th scope="row">검수 범위</th><td>' + esc(pm.scope) + (pm.scope === '소속 과제' ? ' (RS-2026-00412 외 1건)' : '') + '</td></tr>' +
      '<tr><th scope="row">부여자</th><td>구매지원팀 ' + esc(pm.by) + '</td></tr><tr><th scope="row">최근 변경</th><td>' + D.fDT(pm.at) + '</td></tr></tbody></table></div>' +
      '<h2 class="sec-title sm">보안 안내</h2><ul class="bullets"><li>위치는 촬영하는 순간에만 기록해요.</li><li>검수 사진은 앱 전용 저장소에 보관되고 휴대폰 갤러리에 저장되지 않아요.</li><li>RMS에는 검수 완료 확인서만 전송돼요. 사진 원본은 검수 서버에 보관돼요.</li></ul>' +
      '<h2 class="sec-title sm">앱 정보</h2><nav aria-label="앱 정보" data-testid="site-footer"><ul class="app-menu">' +
      menuRow('admin.html#/', 'building', '관리자 화면 (구매지원팀)', 'footer-admin-link') + menuRow('#/privacy', 'shield-check', '개인정보 처리방침') +
      menuRow('#/terms', 'document', '이용약관') + menuRow('#/sources', 'info', '자료 출처') + '</ul></nav>' +
      '<div style="margin-top:32px"><button type="button" class="btn tertiary me-logout" data-testid="logout" data-act="logout">' + I('sign-out-alt') + '로그아웃</button></div>' +
      '<p class="app-note">가온연구관리원(가상) · 구매지원팀 000-0000-0000 (샘플)</p><p class="app-note" data-testid="demo-label">© 2026 가온연구관리원 · 시연용 프로토타입 · 샘플 데이터</p>';
    return screen('me', html);
  }

  function menuRow(href, ico, label, tid) {
    return '<li><a href="' + href + '"' + (tid ? ' data-testid="' + tid + '"' : '') + '><span class="l">' + I(ico) + label + '</span>' + I('angle-right') + '</a></li>';
  }

  // ───────── 로그인 ─────────
  function vLogin() {
    var M = [['간편인증', 'mobile-notch', 'login-simple'], ['공동·금융인증서', 'id-badge', ''], ['휴대폰 본인확인', 'fingerprint', '']];
    var html = '<p class="eyebrow">가온연구관리원 검수 앱 로그인</p>' + title('어떤 방법으로 본인 인증할까요?') +
      '<p class="muted" style="font-size:1.9rem">검수 앱은 본인 인증 후 사용할 수 있어요.<br>평소 쓰는 인증 방법 하나를 골라 주세요.</p>' +
      '<div class="login-methods" data-testid="login-methods">' + M.map(function (m) {
        return '<button type="button" class="login-btn" data-act="login" data-method="' + m[0] + '"' + (m[2] ? ' data-testid="' + m[2] + '"' : '') + '><span class="l">' + I(m[1]) + '<span><b>' + m[0] + '</b>으로 로그인</span></span>' + I('angle-right', 's20') + '</button>';
      }).join('') + '</div>' +
      '<p class="help" style="margin-top:24px">' + I('info') + '로그인하면 이 기기에서 검수 사진을 찍을 수 있어요.</p>' +
      '<nav class="login-links" aria-label="약관"><a href="#/privacy">개인정보 처리방침</a><a href="#/terms">이용약관</a><a href="#/sources">자료 출처</a></nav>' +
      '<p class="app-note" data-testid="demo-label">© 2026 가온연구관리원 · 시연용 프로토타입 · 샘플 데이터</p>';
    return screen('login', html);
  }

  function vStatic(kind) {
    var T = {
      privacy: ['개인정보 처리방침', '<h2>1. 처리하는 개인정보</h2><p>이름, 소속, 사용자 ID, 본인 인증 결과, 촬영 위치(촬영 순간에 한함), 전자서명 이미지.</p><h2>2. 처리 목적</h2><p>연구비 구매 물품의 검수 증빙과 검수 완료 확인서 발급.</p><h2>3. 보관 기간</h2><p>관련 규정에 따른 증빙 보관 기간 동안 보관 후 파기합니다(보관 기간은 관련 규정에 따라 확정).</p>'],
      terms: ['이용약관', '<h2>제1조 목적</h2><p>이 약관은 다온검수 앱의 이용 조건과 절차를 정합니다.</p><h2>제2조 이용 대상</h2><p>가온연구관리원이 검수 권한을 부여한 구성원.</p><h2>제3조 증빙 사진</h2><p>검수 사진은 앱에서 직접 촬영한 사진만 등록할 수 있으며, 원본은 수정할 수 없습니다.</p>'],
      sources: ['자료 출처', '<h2>화면 디자인</h2><p>본 데모 화면은 행정안전부 \'범정부 UI/UX 디자인시스템(KRDS)\'(공공누리 제1유형, www.krds.go.kr)을 이용했습니다.</p><h2>서체</h2><p>DemoKit Sans KR — Pretendard(SIL Open Font License 1.1)의 글자 축소·이름 변경판.</p><h2>아이콘</h2><p>Uicons by Flaticon (www.flaticon.com/uicons).</p><h2>사진</h2><p>촬영 장면 사진은 AI(FLUX.2 klein 4B)로 새로 만든 이미지이며 실제 물품·장소가 아닙니다.</p><h2>데이터</h2><p>기관·앱·업체·과제·주소·사람 이름은 모두 가상입니다.</p>']
    }[kind];
    var backTo = S().session.loggedIn ? '#/me' : '#/login';
    return screen(kind, '<a class="back" data-testid="back" href="' + backTo + '">' + I('angle-left', 's20') + (backTo === '#/me' ? '내 정보' : '로그인') + '</a>' + title(T[0]) + '<div class="prose">' + T[1] + '</div>');
  }
  function vNotFound() {
    return screen('notfound', title('페이지를 찾을 수 없어요') + '<p class="muted" style="margin-bottom:24px">주소가 바뀌었거나 없는 화면이에요.</p><a class="btn primary" href="#/">검수 목록으로</a>');
  }

  // ───────── 렌더 ─────────
  function render() {
    var s = S(), r = parse();
    var logged = s.session.loggedIn;
    if (!logged && !PUBLIC[r.name]) { sessionStorage.setItem('w159921.next', location.hash || '#/'); location.replace('#/login'); return; }
    if (r.name === 'login') logged = false;   // 로그인 화면은 언제나 로그아웃 상태 모양(세션은 인증 완료 때 갱신)
    // 흐름 안전장치
    if (r.id && D.byId(r.id)) {
      var x = D.ins(r.id), ph = x.photos || {};
      if (r.name === 'camera' || r.name === 'inspect') {
        if (x.status === 'sent') { location.replace('#/po/' + r.id + '/done'); return; }
        if (x.status === 'failed') { location.replace('#/po/' + r.id + '/confirm'); return; }
        if (!perm()) { D.toast('검수 권한이 없어요. 관리자에게 요청하세요', 'lock'); location.replace('#/me'); return; }
      }
      if (r.name === 'inspect' && !(ph.item && ph.invoice)) { location.replace('#/po/' + r.id + '/photo/' + (ph.item ? 'invoice' : 'item')); return; }
      if (r.name === 'confirm' && x.status !== 'failed' && x.status !== 'sent' && !(allChecked(x) && x.signature)) { location.replace('#/po/' + r.id + '/inspect'); return; }
      if (r.name === 'confirm' && x.status === 'sent') { location.replace('#/po/' + r.id + '/done'); return; }
      if (r.name === 'done' && x.status !== 'sent') { location.replace('#/po/' + r.id + '/confirm'); return; }
    }
    if (r.name !== 'camera') cam = null;
    clearInterval(clock); clock = null;
    D.closeSheet();

    var V = { list: vList, detail: function () { return vDetail(r.id); }, camera: function () { return vCamera(r.id, r.kind); }, inspect: function () { return vInspect(r.id); },
      confirm: function () { return vConfirm(r.id); }, done: function () { return vDone(r.id); }, certs: vCerts, certDetail: function () { return vCertDetail(r.cert); },
      alerts: vAlerts, me: vMe, login: vLogin, privacy: function () { return vStatic('privacy'); }, terms: function () { return vStatic('terms'); },
      sources: function () { return vStatic('sources'); }, notfound: vNotFound };
    var body = V[r.name]();
    var flow = { detail: 1, camera: 1, inspect: 1, confirm: 1, done: 1 }[r.name] && body.indexOf('data-screen="notfound"') < 0;
    var cls = document.body.classList;
    cls.toggle('is-flow', !!flow);
    cls.toggle('has-actionbar', !!flow && !(r.name === 'camera' && cam && cam.phase === 'live'));
    cls.toggle('has-tabbar', logged && !flow);
    cls.toggle('no-tabbar', !logged || !!flow);
    cls.toggle('is-camera', r.name === 'camera');
    cls.toggle('hide-reset-m', r.name !== 'me' && r.name !== 'login');

    root.innerHTML = header(r, logged) + '<main id="main"><div class="content" data-testid="content">' + body + '</div></main>';
    var t = root.querySelector('[data-testid=page-title]');
    document.title = (t ? t.textContent : '다온검수') + ' | 다온검수';
    if (!firstRender) { D.scrollTop(); if (t) t.focus({ preventScroll: true }); }
    D.nowrapCodes(root);
    firstRender = false;
    after(r);
  }

  function after(r) {
    if (r.name === 'camera' && cam && cam.phase === 'live') {
      clock = setInterval(function () {
        var el = document.querySelector('.wm[data-live] .wm-time'); if (!el) return;
        var now = new Date(); el.textContent = D.fTime(now, true);
        el.nextElementSibling.textContent = D.fDateW(now);
      }, 1000);
    }
    if (r.name === 'inspect') initSignPad(r.id);
  }

  // ───────── 서명판 ─────────
  function initSignPad(id) {
    var pad = document.querySelector('[data-testid=sign-pad]'); if (!pad) return;
    var cv = pad.querySelector('canvas'), ctx = cv.getContext('2d');
    var dpr = W.devicePixelRatio || 1, rect = pad.getBoundingClientRect();
    cv.width = Math.round(rect.width * dpr); cv.height = Math.round(rect.height * dpr);
    ctx.scale(dpr, dpr); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1E2124';
    var r = D.ins(id);
    if (r.signature) { var im = new Image(); im.onload = function () { ctx.drawImage(im, 0, 0, rect.width, rect.height); }; im.src = r.signature; }
    var drawing = false, last = null, total = r.signature ? 999 : 0;
    function pt(e) { var b = pad.getBoundingClientRect(); return { x: (e.clientX - b.left) * rect.width / (b.width || 1), y: (e.clientY - b.top) * rect.height / (b.height || 1) }; }   // r3: 틀 축소(zoom)가 서명 뒤에 바뀌어도 획 위치를 처음 그린 크기에 맞춘다
    pad.addEventListener('pointerdown', function (e) {
      drawing = true; last = pt(e); try { pad.setPointerCapture(e.pointerId); } catch (er) { /* 무시 */ }
      ctx.beginPath(); ctx.arc(last.x, last.y, 1.2, 0, Math.PI * 2); ctx.fillStyle = '#1E2124'; ctx.fill(); e.preventDefault();
    });
    pad.addEventListener('pointermove', function (e) {
      if (!drawing) return; var p = pt(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      total += Math.hypot(p.x - last.x, p.y - last.y); last = p;
    });
    function end() {
      if (!drawing) return; drawing = false;
      if (total >= 40) {
        var x = D.ins(id); x.signature = cv.toDataURL('image/png'); x.signedAt = D.iso(); D.save();
        pad.classList.add('signed'); pad.style.borderColor = '';
        var st = document.querySelector('[data-sign-state]'); st.className = 'sign-state ok'; st.innerHTML = I('check-circle', 's16') + '서명했어요';
        updReason(id);
      }
    }
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end); pad.addEventListener('lostpointercapture', end);
    pad._clear = function () { ctx.clearRect(0, 0, rect.width, rect.height); total = 0; };
  }
  function updReason(id) { var el = document.querySelector('[data-reason]'); if (el) el.innerHTML = reasonText(D.ins(id)); }

  // ───────── 동작 ─────────
  function nextStep(id) { var ph = D.ins(id).photos || {}; return !ph.item ? '#/po/' + id + '/photo/item' : !ph.invoice ? '#/po/' + id + '/photo/invoice' : '#/po/' + id + '/inspect'; }

  root.addEventListener('click', function (e) {
    var f = e.target.closest('[data-filter]');
    if (f) { filter = f.getAttribute('data-filter'); render(); var c = document.querySelector('.chip[data-filter="' + filter + '"]'); if (c) c.focus(); return; }
    var al = e.target.closest('[data-alert]');
    if (al) { var s0 = S(); s0.alerts.forEach(function (a) { if (a.id === al.getAttribute('data-alert')) a.read = true; }); D.save(); }
    var a = e.target.closest('[data-act]'); if (!a || a.disabled) return;
    var act = a.getAttribute('data-act'), r = parse(), s = S();
    if (act === 'logout') {
      s.session.loggedIn = false; D.save(); sessionStorage.removeItem('w159921.next'); location.hash = '#/login'; D.toast('로그아웃했어요', 'sign-out-alt');
    } else if (act === 'login') {
      var m = a.getAttribute('data-method');
      D.sheet({ testid: 'auth-sheet', title: m + ' 요청을 보냈어요', okTestid: 'auth-complete', ok: '인증 완료', cancel: '취소',
        body: '<p>' + (m === '간편인증' ? '휴대폰의 인증 앱에서 요청을 확인해 주세요.' : m === '공동·금융인증서' ? '인증서 선택 창에서 인증서를 고르고 비밀번호를 입력해 주세요.' : '휴대폰으로 받은 인증번호를 확인해 주세요.') + '</p><p>인증을 마쳤으면 [인증 완료]를 눌러 주세요. (샘플 인증)</p>',
        onOk: function () {
          var st = S(); st.session = { loggedIn: true, user: D.ME.id, method: m, at: D.iso() }; D.save();
          var next = sessionStorage.getItem('w159921.next') || '#/'; sessionStorage.removeItem('w159921.next');
          if (/^admin\.html/.test(next)) { location.href = next; return; }
          location.hash = next === '#/login' ? '#/' : next; D.toast(D.ME.name + '님, 로그인했어요', 'check');
        } });
    } else if (act === 'sync') {
      s.lastSync = D.iso(); s.calls.unshift({ at: s.lastSync, type: '조회', target: '구매건 ' + D.RMS.length + '건', ok: true, ms: 286 }); D.save();
      var el = document.querySelector('[data-testid=sync-time]'); if (el) el.textContent = D.fMD(s.lastSync);
      D.toast('RMS 구매정보를 다시 불러왔어요 (' + D.RMS.length + '건)', 'refresh');
    } else if (act === 'start') {
      go(nextStep(r.id));
    } else if (act === 'open-cam') {
      go('#/po/' + r.id + '/photo/' + a.getAttribute('data-kind'));
    } else if (act === 'retake-box') {
      var k = a.getAttribute('data-kind');
      D.sheet({ title: '이 사진을 지우고 다시 찍을까요?', body: '<p>지운 사진은 되돌릴 수 없어요.</p>', cancel: '취소', ok: '다시 찍기', onOk: function () {
        var x = D.ins(r.id); delete x.photos[k]; D.save(); go('#/po/' + r.id + '/photo/' + k);
      } });
    } else if (act === 'gallery') {
      D.toast('검수 사진은 앱에서 직접 찍은 사진만 등록할 수 있어요', 'lock');
    } else if (act === 'flash') {
      cam.flash = !cam.flash; a.setAttribute('aria-pressed', cam.flash); a.querySelector('span').textContent = '플래시 ' + (cam.flash ? '켬' : '끔');
    } else if (act === 'loc') {
      D.sheet({ title: '촬영 위치', cancel: '닫기', ok: '위치 다시 확인',
        body: '<p><b style="color:var(--text)">위치 확인됨 (±8m)</b><br>' + D.LOC.addr + '</p><p>실내에서 위치를 찾지 못하면 카메라 위에 아래 안내가 뜨고, 사유를 적은 뒤 위치 없이 촬영할 수 있어요.</p>' +
          '<p class="locwarn" style="border-radius:8px;margin-top:12px">' + I('triangle-warning', 's20') + '위치를 확인할 수 없어요</p>',
        onOk: function () { D.toast('위치를 다시 확인했어요 (±8m)', 'marker'); } });
    } else if (act === 'shutter') {
      if (a.dataset.busy) return; a.dataset.busy = '1';
      var p = D.byId(r.id), now = new Date();
      var ph = { kind: r.kind, img: r.kind === 'item' ? p.itemImg : p.invImg, takenAt: D.iso(now), lat: D.LOC.lat, lng: D.LOC.lng, acc: D.LOC.acc, addr: D.LOC.addr, by: D.ME.name };
      var fl = document.querySelector('.viewfinder .flash'); if (fl) fl.classList.add('on');
      D.fingerprint([ph.img, r.id, ph.kind, ph.takenAt, ph.lat, ph.lng].join('|')).then(function (h) {
        ph.hash = h;
        setTimeout(function () { cam.phase = 'preview'; cam.photo = ph; render(); }, 140);
      });
    } else if (act === 'retake') {
      D.sheet({ title: '이 사진을 지우고 다시 찍을까요?', body: '<p>방금 찍은 사진은 저장되지 않아요.</p>', cancel: '취소', ok: '다시 찍기', onOk: function () { cam.phase = 'live'; cam.photo = null; render(); } });
    } else if (act === 'use-photo') {
      var x = D.ins(r.id); x.photos = x.photos || {}; x.photos[r.kind] = cam.photo;
      if (x.status === 'pending') x.status = 'progress'; D.save();
      cam = null; go(nextStep(r.id));
    } else if (act === 'cam-close') {
      D.sheet({ title: '검수를 멈출까요?', body: '<p>찍은 사진은 저장돼요. 나중에 이어서 할 수 있어요.</p>', cancel: '계속하기', ok: '나가기', onOk: function () { cam = null; go('#/po/' + r.id); } });
    } else if (act === 'sign-clear') {
      var pad = document.querySelector('[data-testid=sign-pad]'); if (pad && pad._clear) pad._clear();
      pad.classList.remove('signed');
      var y = D.ins(r.id); delete y.signature; delete y.signedAt; D.save();
      var st2 = document.querySelector('[data-sign-state]'); st2.className = 'sign-state'; st2.textContent = '서명 전이에요';
      updReason(r.id);
    } else if (act === 'to-confirm') {
      var z = D.ins(r.id);
      if (allChecked(z) && z.signature) { go('#/po/' + r.id + '/confirm'); return; }
      ['qty', 'condition', 'spec'].forEach(function (k) { var row = document.querySelector('[data-testid=check-' + k + ']'); if (row && !(z.checks || {})[k]) row.style.borderColor = 'var(--danger)'; });
      if (!z.signature) { var sp = document.querySelector('[data-testid=sign-pad]'); sp.style.borderColor = 'var(--danger)'; var ss = document.querySelector('[data-sign-state]'); ss.style.color = 'var(--danger-text)'; ss.innerHTML = I('exclamation', 's16') + '서명이 필요해요'; }
      var firstBad = document.querySelector('.check:not(:has(input:checked))') || document.querySelector('[data-testid=sign-pad]:not(.signed)');
      if (firstBad) firstBad.scrollIntoView({ block: 'center' });
      D.toast(document.querySelector('[data-reason]').textContent, 'info');
    } else if (act === 'send') {
      var id = r.id;
      a.disabled = true;
      var content = document.querySelector('[data-testid=content]'); content.innerHTML = vSending();
      document.body.classList.remove('has-actionbar');
      setTimeout(function () {
        var st = S(), q = D.ins(id), now = D.iso(), dt = now.slice(0, 10).replace(/-/g, '');
        q.status = 'sent'; q.certNo = 'CF-' + dt + '-' + ('000' + st.seq.cert++).slice(-4); q.rmsReceipt = 'RMS-R-' + (st.seq.rms++); q.sentAt = now;
        delete q.failedAt; delete q.failReason;
        var p = D.byId(id);
        st.alerts.push({ id: 'a' + Date.now(), at: now, kind: 'success', text: id + ' ' + p.name + ' 확인서를 RMS로 보냈어요', href: '#/certs/' + q.certNo, read: false });
        st.calls.unshift({ at: now, type: '전송', target: id + ' 확인서', ok: true, ms: 380 + Math.round(Math.random() * 120) });
        D.save(); go('#/po/' + id + '/done');
      }, 1200);
    }
  });
  root.addEventListener('change', function (e) {
    var r = parse();
    if (e.target.matches('.check input')) {
      var x = D.ins(r.id); x.checks = x.checks || {}; x.checks[e.target.name] = e.target.checked; D.save();
      e.target.closest('.check').style.borderColor = '';
      updReason(r.id);
    }
  });
  root.addEventListener('input', function (e) {
    if (e.target.matches('[data-testid=note-field]')) { var x = D.ins(parse().id); x.note = e.target.value; D.save(); }
  });
  root.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('is-camera') && !document.getElementById('sheet')) {
      var b = document.querySelector('[data-act=cam-close]'); if (b) b.click();
    }
  });

  W.App = { render: render };
  W.addEventListener('hashchange', render);
  render();
  D.resetDemo();
})(window);
