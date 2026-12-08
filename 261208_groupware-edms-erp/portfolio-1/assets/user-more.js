/* 사용자 화면 ② — 메일, 메신저, 일정, 자원예약, 게시판, 조직도, 인사·급여, AI 도우미, 앱 메뉴 화면, 내 설정 */
(function (root) {
  'use strict';
  var App = root.App, Store = root.Store, P = Store.PEOPLE, ORG = Store.ORG;
  var esc = App.esc, won = App.won, ic = App.ic, av = App.av, cb = App.cb;
  function S() { return Store.S; }
  var nowTime = App.nowTime;
  function hm() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  // ═════════ 메일(원본 Inbox 그대로) ═════════
  var MBOX = [['inbox', 'inbox', '받은메일함'], ['star', 'star', '중요'], ['scheduled', 'clock', '예약'], ['draft', 'file', '임시보관'], ['sent', 'send', '보낸메일함'], ['trash', 'trash', '휴지통'], ['spam', 'alert-octagon', '스팸메일함']];
  var LABELS = [['cert', '인증', 'bg-info'], ['edu', '교육', 'bg-warning'], ['work', '업무', 'bg-success'], ['ext', '외부기관', 'bg-primary'], ['notice', '공지', 'bg-danger']];
  function mails(box) {
    var it = S().mail.items;
    if (box === 'star') return it.filter(function (m) { return m.star && m.box === 'inbox'; });
    if (box.indexOf('label-') === 0) return it.filter(function (m) { return m.label === box.slice(6) && m.box === 'inbox'; });
    return it.filter(function (m) { return m.box === box; });
  }
  function mailSide(box) {
    var cnt = { inbox: mails('inbox').filter(function (m) { return m.unread; }).length, draft: mails('draft').length, spam: mails('spam').length };
    return '<div><button type="button" class="btn btn-primary d-none d-sm-block w-100" data-action="mail-compose">' + ic('pencil') + '메일 쓰기</button></div>' +
      '<div class="mt-3 nav nav-vertical nav-pills">' + MBOX.map(function (b) { return App.navPill(b[0] === 'inbox' ? '#/mail' : '#/mail/' + b[0], b[1], b[2], cnt[b[0]], box === b[0]); }).join('') + '</div>' +
      '<div class="mt-4"><h6 class="subheader">라벨</h6><div class="mt-2 nav nav-vertical nav-pills">' + LABELS.map(function (l) { return '<a href="#/mail/label-' + l[0] + '" class="nav-link' + (box === 'label-' + l[0] ? ' active' : '') + '"><span class="badge ' + l[2] + ' me-2"></span><span class="bold-reserve" data-text="' + l[1] + '"><span>' + l[1] + '</span></span></a>'; }).join('') + '</div></div>' +
      '<div class="mt-5"><h6 class="subheader">용량</h6><div class="progress my-2"><div class="progress-bar" style="width:46%" role="progressbar" aria-label="메일 용량 46%"></div></div><p class="text-muted mb-0">4.6GB (46%) / 10GB 사용</p></div>';
  }
  function mailRow(m, box) {
    var lab = LABELS.filter(function (l) { return l[0] === m.label; })[0];
    return '<div class="list-group-item mail-row' + (m.unread ? ' unread' : '') + '" data-row data-mail="' + m.id + '"><div class="row align-items-center g-2">' +
      '<div class="col-auto">' + cb({ label: m.subject + ' 선택', attrs: ' data-mpick="' + m.id + '"' }) + '</div>' +
      '<div class="col-auto"><button type="button" class="t44 justify-content-center border-0 bg-transparent p-0 ' + (m.star ? 'text-yellow' : 'text-secondary') + '" data-action="mail-star" data-id="' + m.id + '" aria-label="' + (m.star ? '중요 해제' : '중요 표시') + '" aria-pressed="' + !!m.star + '">' + ic(m.star ? 'star-filled' : 'star') + '</button></div>' +
      '<div class="col-3 col-lg-2 text-truncate"><span class="sender">' + esc(box === 'sent' || box === 'draft' || box === 'scheduled' ? '받는 사람: ' + (m.to || '—') : m.from) + '</span></div>' +
      '<div class="col text-truncate"><a href="#/mail/read/' + m.id + '" class="link-row text-body"><span class="text-truncate"><span class="subject">' + esc(m.subject) + '</span><span class="text-secondary"> – ' + esc(m.preview) + '</span></span></a></div>' +
      (m.recalled ? '<div class="col-auto"><span class="badge bg-secondary-lt">회수됨</span></div>' : '') +
      (box === 'sent' && !m.recalled ? '<div class="col-auto"><button type="button" class="btn btn-sm" data-action="mail-recall" data-id="' + m.id + '">회수</button></div>' : '') +
      (box === 'spam' ? '<div class="col-auto"><button type="button" class="btn btn-sm" data-action="mail-notspam" data-id="' + m.id + '">스팸 아님</button></div>' : '') +
      (lab ? '<div class="col-auto d-none d-lg-block"><span class="badge ' + lab[2] + '" title="' + lab[1] + '" aria-label="' + lab[1] + '"></span></div>' : '') +
      '<div class="col-auto text-secondary text-end">' + m.date + '</div></div></div>';
  }
  function mailToolbar() {
    return '<div class="card-body"><div class="d-flex flex-wrap align-items-center gap-2">' + App.sideToggle.replace('함 목록 열기', '메일함 목록 열기') +
      '<div class="btn-group" role="group"><button type="button" class="btn btn-icon" aria-label="보관" title="보관" data-action="mail-bulk" data-op="보관">' + ic('archive') + '</button><button type="button" class="btn btn-icon" aria-label="스팸 신고" title="스팸 신고" data-action="mail-bulk" data-op="스팸 신고">' + ic('alert-octagon') + '</button><button type="button" class="btn btn-icon" aria-label="삭제" title="삭제" data-action="mail-bulk" data-op="삭제">' + ic('trash') + '</button></div>' +
      '<div class="btn-group" role="group"><button type="button" class="btn dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" aria-label="폴더로 이동">' + ic('folder') + '</button><div class="dropdown-menu"><span class="dropdown-header">이동</span><button type="button" class="dropdown-item" data-action="mail-bulk" data-op="보관함으로 이동">보관함</button><button type="button" class="dropdown-item" data-action="mail-bulk" data-op="아카이브로 이동">아카이브(5년 보관)</button></div></div>' +
      '<div class="btn-group" role="group"><button type="button" class="btn dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" aria-label="라벨 붙이기">' + ic('tag') + '</button><div class="dropdown-menu"><span class="dropdown-header">라벨</span>' + LABELS.map(function (l) { return '<button type="button" class="dropdown-item" data-action="mail-bulk" data-op="라벨 ' + l[1] + '">' + l[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="btn-group ms-auto" role="group"><button type="button" class="btn dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">' + ic('dots') + '더보기</button><div class="dropdown-menu dropdown-menu-end"><button type="button" class="dropdown-item" data-action="mail-readall">모두 읽음</button><a class="dropdown-item" href="#/settings/away">부재 응답 설정</a></div></div>' +
      '</div></div>';
  }
  function mailPage(box, readId) {
    var s = S(), list;
    var away = s.mail.outOfOffice ? '<div class="alert alert-info mx-3" role="status">' + ic('plane-departure', 'me-1') + '부재 응답 켜짐 · ' + esc(s.mail.awayMsg || '12월 24일까지 부재 중입니다.') + ' <a href="#/settings/away" class="t44 ms-2">설정</a></div>' : '';
    if (readId) {
      var m = s.mail.items.filter(function (x) { return x.id === readId; })[0];
      if (!m) return mailPage('inbox');
      if (m.unread) { m.unread = false; App.save(); }
      list = '<div class="card-body"><div class="d-flex flex-wrap align-items-center gap-2">' + App.sideToggle + '<a href="#/mail' + (m.box === 'inbox' ? '' : '/' + m.box) + '" class="btn">' + ic('arrow-left') + '목록</a><button type="button" class="btn" data-action="mail-compose" data-re="' + m.id + '">' + ic('arrow-back-up') + '답장</button><button type="button" class="btn" data-action="mail-bulk" data-op="삭제">' + ic('trash') + '삭제</button></div></div>' +
        '<div class="card-body border-top"><h2 class="mb-1">' + esc(m.subject) + '</h2><div class="text-secondary mb-3">' + esc(m.from) + ' · ' + m.date + '</div><p>' + esc(m.preview) + '</p>' +
        (m.id === 'm1' ? '<p>붙임 파일을 확인하시고 준비 서류를 1월 15일까지 제출해 주시기 바랍니다.</p><div class="d-flex gap-2 flex-wrap"><button type="button" class="btn" data-action="attach-view" data-name="2027 정기심사 일정표.pdf">' + ic('paperclip') + '2027 정기심사 일정표.pdf</button><button type="button" class="btn" data-action="attach-view" data-name="준비 서류 목록.hwp">' + ic('paperclip') + '준비 서류 목록.hwp</button></div>' : '') + '</div>';
    } else {
      var ms = mails(box);
      list = mailToolbar() + away + '<div class="card-body p-0"><div class="list-group list-group-flush list-group-hoverable">' + (ms.length ? ms.map(function (m) { return mailRow(m, box); }).join('') : '<div class="list-group-item"><div class="empty py-4"><p class="empty-title">메일이 없습니다</p></div></div>') + '</div></div>';
    }
    var cb0 = readId ? null : MBOX.filter(function (x) { return x[0] === box; })[0], lb0 = readId ? null : LABELS.filter(function (l) { return 'label-' + l[0] === box; })[0];
    var crumb = '<ol class="breadcrumb" aria-label="현재 위치" data-testid="mail-crumbs"><li class="breadcrumb-item"><a href="#/mail" class="t44">' + (lb0 ? '라벨' : '메일함') + '</a></li><li class="breadcrumb-item active" aria-current="page"><span class="t44">' + (readId ? '메일 읽기' : lb0 ? lb0[1] : cb0 ? cb0[2] : '') + '</span></li></ol>';
    return { html: App.page({ title: App.L('mail', '메일'), sub: crumb }, App.twoPane(mailSide(readId ? 'inbox' : box), list, '메일함')), nav: 'mail', title: '메일' };
  }
  App.route(/^\/mail$/, function () { return mailPage('inbox'); });
  App.route(/^\/mail\/read\/([a-z0-9]+)$/, function (id) { return mailPage(null, id); });
  App.route(/^\/mail\/([a-z-]+)$/, function (b) { return mailPage(b); });
  App.action('mail-star', function (el) { var m = S().mail.items.filter(function (x) { return x.id === el.dataset.id; })[0]; m.star = !m.star; App.save(); App.render(); });
  App.action('mail-recall', function (el) { var m = S().mail.items.filter(function (x) { return x.id === el.dataset.id; })[0]; m.recalled = true; App.save(); App.render(); App.toast('메일을 회수했습니다(받는 사람이 아직 읽지 않음).'); });
  App.action('mail-notspam', function (el) { var m = S().mail.items.filter(function (x) { return x.id === el.dataset.id; })[0]; m.box = 'inbox'; m.label = 'ext'; var it = S().mail.items; it.splice(it.indexOf(m), 1); it.unshift(m); App.save(); App.render(); App.toast('받은메일함으로 옮겼습니다.'); });
  App.action('mail-readall', function () { S().mail.items.forEach(function (m) { m.unread = false; }); App.save(); App.render(); App.toast('모두 읽음으로 표시했습니다.'); });
  App.action('mail-bulk', function (el) {
    var ids = Array.prototype.map.call(document.querySelectorAll('[data-mpick]:checked'), function (x) { return x.dataset.mpick; });
    var rid = (location.hash.match(/read\/([a-z0-9]+)/) || [])[1]; if (rid) ids = [rid];
    if (!ids.length) return App.toast('메일을 먼저 선택하세요.', 'error');
    var op = el.dataset.op;
    S().mail.items.forEach(function (m) { if (ids.indexOf(m.id) >= 0) { if (op === '삭제') m.box = 'trash'; else if (op === '스팸 신고') m.box = 'spam'; else if (op.indexOf('라벨') === 0) m.label = LABELS.filter(function (l) { return 'label ' + l[1] === op.replace('라벨', 'label'); }).map(function (l) { return l[0]; })[0] || m.label; else if (op.indexOf('이동') > 0 || op === '보관') m.box = 'archive'; } });
    App.save(); if (rid) App.go('#/mail'); else App.render(); App.toast(ids.length + '통: ' + op);
  });
  App.action('mail-compose', function (el) {
    var re = el.dataset.re ? S().mail.items.filter(function (x) { return x.id === el.dataset.re; })[0] : null;
    var to = el.dataset.to || (re ? re.from : '');
    App.modal({ title: re ? '답장' : '새 메일', guard: true, body:
      '<div class="mb-3"><label class="form-label required" for="mc-to">받는 사람</label><input type="text" class="form-control" id="mc-to" value="' + esc(to) + '" placeholder="이름 또는 메일 주소"><div class="invalid-feedback">받는 사람을 입력하세요</div></div>' +
      '<div class="mb-3"><label class="form-label" for="mc-subject">제목</label><input type="text" class="form-control" id="mc-subject" value="' + (re ? 'RE: ' + esc(re.subject) : '') + '"></div>' +
      '<div class="mb-3"><label class="form-label" for="mc-body">내용</label><textarea class="form-control" id="mc-body" rows="5"></textarea></div>' +
      '<div class="d-flex flex-wrap gap-2"><button type="button" class="btn btn-sm" data-action="mc-attach">' + ic('folder') + '드라이브 링크 첨부</button><span class="text-secondary small align-self-center" id="mc-att">대용량 첨부 2GB까지 · 링크는 권한대로 열람</span></div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="mail-send">' + ic('send') + '보내기</button>' });
  });
  App.action('mc-attach', function () { document.getElementById('mc-att').textContent = '첨부: 2027 예산안_경영지원팀.hwp (드라이브 링크)'; });
  App.action('mail-send', function () {
    var to = document.getElementById('mc-to'); if (!to.value.trim()) { to.classList.add('is-invalid'); to.focus(); return; }
    var subj = document.getElementById('mc-subject').value.trim() || '(제목 없음)';
    S().mail.items.unshift({ id: 'n' + Date.now().toString(36), box: 'sent', from: '김서연', to: to.value.trim(), subject: subj, preview: document.getElementById('mc-body').value.slice(0, 40) || '(내용 없음)', date: '12월 8일', unread: false });
    App.save(); App.forceClose(); App.go('#/mail/sent'); App.toast('메일을 보냈습니다. 보낸메일함에서 회수할 수 있습니다.');
  });
  App.action('mail-to', function (el) { el.dataset.to = el.dataset.to || ''; App.actions['mail-compose'](el); });

  // ═════════ 메신저(원본 Chat) ═════════
  function chatPage(roomId, ai) {
    var s = S(), rooms = s.chat.rooms, cur = rooms.filter(function (r) { return r.id === roomId; })[0] || rooms[0];
    var q = (App.ui.chatQ || '').trim(), shown = q ? rooms.filter(function (r) { return r.name.indexOf(q) >= 0 || r.last.indexOf(q) >= 0; }) : rooms;
    var left = '<div class="col-12 col-lg-5 col-xl-3 border-end d-flex flex-column" data-pane="side"><div class="card-header d-none d-md-block"><div class="input-icon"><span class="input-icon-addon">' + ic('search') + '</span><input type="text" class="form-control" placeholder="대화 검색" aria-label="대화 검색" value="' + esc(q) + '" data-input="chat-search"></div></div>' +
      '<div class="card-body p-0 scrollable flex-fill"><div class="nav flex-column nav-pills">' +
      shown.map(function (r) { return '<a href="#/messenger/' + r.id + '" class="nav-link text-start mw-100 p-3' + (r.id === cur.id ? ' active' : '') + '"' + (r.id === cur.id ? ' aria-current="page"' : '') + '><div class="row align-items-center flex-fill"><div class="col-auto">' + App.avImg(r.img) + '</div><div class="col text-body"><div>' + esc(r.name) + '</div><div class="text-secondary text-truncate w-100">' + esc(r.last) + '</div></div></div></a>'; }).join('') +
      (shown.length ? '' : '<div class="p-3 text-secondary">조건에 맞는 대화가 없습니다</div>') + '</div></div></div>';
    var bubbles = cur.msgs.map(function (m) {
      var me = m.by === 'kim', p = P[m.by] || { name: m.by };
      var body = (m.file ? '<p>' + ic('paperclip', 'me-1') + esc(m.file) + ' <span class="text-secondary">(드라이브 링크)</span></p>' : '<p>' + esc(m.text) + '</p>') +
        (m.card ? '<div class="chat-card"><div class="small text-secondary">결재 요청</div><div class="fw-medium">' + esc(m.card.doc) + ' ' + esc(m.card.title) + '</div><div class="text-secondary">' + esc(m.card.amount) + ' · 위임전결: 팀장 전결</div><a href="#/approval/doc/' + m.card.doc + '" class="btn btn-sm btn-primary mt-2">결재 문서 열기</a></div>' : '');
      var bubble = '<div class="chat-bubble' + (me ? ' chat-bubble-me' : '') + '"><div class="chat-bubble-title"><div class="row"><div class="col chat-bubble-author">' + esc(p.name) + '</div><div class="col-auto chat-bubble-date">' + m.t + '</div></div></div><div class="chat-bubble-body">' + body + '</div></div>';
      return me ? '<div><div class="row align-items-end justify-content-end"><div class="col col-lg-6">' + bubble + '</div><div class="col-auto">' + av(m.by) + '</div></div></div>'
        : '<div><div class="row align-items-end"><div class="col-auto">' + av(m.by) + '</div><div class="col col-lg-6">' + bubble + '</div></div></div>';
    }).join('');
    var right = '<div class="col-12 col-lg-7 col-xl-9 d-flex flex-column"><div class="card-body scrollable" style="min-height:520px"><div class="chat"><div class="chat-bubbles" id="chat-bubbles">' + bubbles + '</div></div></div>' +
      '<div class="card-footer"><form data-submit="chat-send" data-room="' + cur.id + '"><div class="input-group input-group-flat"><input type="text" class="form-control" autocomplete="off" placeholder="메시지 입력" aria-label="메시지 입력" id="chat-input">' +
      '<span class="input-group-text"><button type="button" class="link-secondary t44 justify-content-center border-0 bg-transparent" data-action="chat-file" data-room="' + cur.id + '" aria-label="드라이브 파일 보내기" title="드라이브 파일 보내기">' + ic('paperclip') + '</button><button type="submit" class="link-primary t44 justify-content-center border-0 bg-transparent" aria-label="보내기" title="보내기">' + ic('send') + '</button></span></div></form></div></div>';
    var crumb = '<ol class="breadcrumb" aria-label="현재 위치" data-testid="chat-crumbs"><li class="breadcrumb-item"><a href="#/messenger" class="t44">대화</a></li><li class="breadcrumb-item active" aria-current="page"><span class="t44">' + esc(cur.name) + '</span></li></ol>';
    return { html: App.page({ title: App.L('messenger', '메신저'), sub: crumb }, '<div class="card"><div class="row g-0 flex-fill">' + left + right + '</div></div>'), nav: 'messenger', title: '메신저',
      after: function () { var b = document.querySelector('.chat-bubbles'); if (b && b.parentNode.parentNode.scrollHeight > 600) b.parentNode.parentNode.scrollTop = 99999; } };
  }
  App.route(/^\/messenger$/, function () { return chatPage('r1'); });
  App.route(/^\/messenger\/(r\d+)$/, function (r) { return chatPage(r); });
  App.action('chat-search', function (el) { App.ui.chatQ = el.value; App.render(); var n = document.querySelector('[data-input=chat-search]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } });
  App.action('chat-send', function (form) {
    var inp = form.querySelector('#chat-input'), t = inp.value.trim(); if (!t) { inp.focus(); return; }
    var r = S().chat.rooms.filter(function (x) { return x.id === form.dataset.room; })[0];
    r.msgs.push({ by: 'kim', t: hm(), text: t }); r.last = '나: ' + t; r.time = hm(); App.save(); App.render();
    var n = document.getElementById('chat-input'); if (n) n.focus();
  });
  App.action('chat-file', function (el) {
    var r = S().chat.rooms.filter(function (x) { return x.id === el.dataset.room; })[0];
    r.msgs.push({ by: 'kim', t: hm(), file: '2027 예산안_경영지원팀.hwp' }); r.last = '나: 파일 2027 예산안_경영지원팀.hwp'; App.save(); App.render(); App.toast('드라이브 파일 링크를 보냈습니다(권한대로 열람).');
  });
  App.action('chat-open', function (el) { App.go('#/messenger/' + el.dataset.room); });

  // ═════════ 일정(원본 Fullcalendar) ═════════
  var TYPES = [['personal', '개인', 'ev'], ['dept', '부서', 'ev dept'], ['share', '공유', 'ev share']];
  App.route(/^\/calendar$/, function () {
    var s = S(), mOff = App.ui.calOff || 0, ym = [2026, 12 + mOff], y = ym[0] + Math.floor((ym[1] - 1) / 12), mo = ((ym[1] - 1) % 12 + 12) % 12 + 1;
    var first = new Date(y, mo - 1, 1).getDay(), days = new Date(y, mo, 0).getDate(), prevDays = new Date(y, mo - 1, 0).getDate();
    var cells = [], i;
    for (i = 0; i < first; i++) cells.push({ d: prevDays - first + 1 + i, other: true });
    for (i = 1; i <= days; i++) cells.push({ d: i });
    while (cells.length % 7) cells.push({ d: cells.length - days - first + 1, other: true });
    var evs = (y === 2026 && mo === 12) ? s.cal.events.filter(function (e) { return s.cal.show[e.type]; }) : [];
    var rows = '';
    for (i = 0; i < cells.length; i += 7) {
      rows += '<tr>' + cells.slice(i, i + 7).map(function (c) {
        var today = !c.other && y === 2026 && mo === 12 && c.d === 8;
        var es = c.other ? [] : evs.filter(function (e) { return e.d === c.d; });
        return '<td class="' + (today ? 'today' : '') + (c.other ? ' other' : '') + '">' + (c.other ? '<div class="day"><span class="num">' + c.d + '</span></div>' :
          '<button type="button" class="day" data-action="cal-day" data-d="' + c.d + '" aria-label="' + mo + '월 ' + c.d + '일' + (es.length ? ' 일정 ' + es.length + '건' : '') + '"><span class="num">' + c.d + '</span>' +
          es.map(function (e) { return '<span class="' + TYPES.filter(function (t) { return t[0] === e.type; })[0][2] + '"><b>' + esc(e.t) + '</b>' + esc(e.title) + (e.zoom ? ' · 화상' : '') + '</span>'; }).join('') + '</button>') + '</td>';
      }).join('') + '</tr>';
    }
    var html = App.page({ title: App.L('calendar', '일정'), actions: '<button type="button" class="btn btn-primary" data-action="cal-add" data-d="8">' + ic('plus') + '<span class="btn-label">일정 추가</span></button>' },
      '<div class="card"><div class="card-body"><h2 class="card-title">캘린더</h2><div class="d-flex flex-wrap gap-2 mb-3" role="group" aria-label="표시할 캘린더">' +
      TYPES.map(function (t) { return '<label class="btn cover-label' + (s.cal.show[t[0]] ? ' btn-outline-primary active' : '') + '" style="min-height:44px"><input type="checkbox" class="cover-input" aria-label="' + t[1] + ' 캘린더" data-change="cal-toggle" data-type="' + t[0] + '"' + (s.cal.show[t[0]] ? ' checked' : '') + '>' + ic(s.cal.show[t[0]] ? 'square-check' : 'square') + t[1] + ' 캘린더</label>'; }).join('') + '</div>' +
      '<div class="d-flex align-items-center mb-3"><h2 class="h2 m-0" data-testid="cal-month">' + y + '년 ' + mo + '월</h2><div class="ms-auto d-flex gap-2"><button type="button" class="btn" data-action="cal-nav" data-v="0">오늘</button><div class="btn-group"><button type="button" class="btn btn-icon" data-action="cal-nav" data-v="' + (mOff - 1) + '" aria-label="이전 달">' + ic('chevron-left') + '</button><button type="button" class="btn btn-icon" data-action="cal-nav" data-v="' + (mOff + 1) + '" aria-label="다음 달">' + ic('chevron-right') + '</button></div></div></div>' +
      '<div class="table-responsive"><table class="cal" aria-label="월 달력"><thead><tr>' + ['일', '월', '화', '수', '목', '금', '토'].map(function (d) { return '<th>' + d + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div></div></div>');
    return { html: html, nav: 'calendar', title: '일정' };
  });
  App.action('cal-nav', function (el) { App.ui.calOff = +el.dataset.v; App.render(); });
  App.action('cal-toggle', function (el) { S().cal.show[el.dataset.type] = el.checked; App.save(); App.render(); });
  App.action('cal-day', function (el) {
    var d = +el.dataset.d, es = S().cal.events.filter(function (e) { return e.d === d; });
    App.modal({ title: '12월 ' + d + '일 일정', body: (es.length ? '<div class="list-group list-group-flush mb-3">' + es.map(function (e) { return '<div class="list-group-item px-0"><div class="row"><div class="col-auto text-secondary" style="width:56px">' + e.t + '</div><div class="col"><div>' + esc(e.title) + '</div><div class="small text-secondary">' + TYPES.filter(function (t) { return t[0] === e.type; })[0][1] + ' 캘린더' + (e.zoom ? ' · Zoom 회의 링크(샘플): zoom.example/j/882' + (13000 + e.id * 7) : '') + '</div></div></div></div>'; }).join('') + '</div>' : '<p class="text-secondary">등록된 일정이 없습니다.</p>'),
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">닫기</button><button type="button" class="btn btn-primary" data-action="cal-add" data-d="' + d + '">' + ic('plus') + '이 날에 일정 추가</button>' });
  });
  App.action('cal-add', function (el) {
    var d = el.dataset.d || 8; App.forceClose();
    setTimeout(function () {
      App.modal({ title: '일정 추가', guard: true, body: '<div class="mb-3"><label class="form-label required" for="ev-title">제목</label><input class="form-control" id="ev-title"><div class="invalid-feedback">제목을 입력하세요</div></div>' +
        '<div class="row g-2 mb-3"><div class="col"><label class="form-label" for="ev-date">날짜</label><input type="date" class="form-control" id="ev-date" value="2026-12-' + ('0' + d).slice(-2) + '"></div><div class="col"><label class="form-label" for="ev-time">시간</label><input type="time" class="form-control" id="ev-time" value="15:00"></div></div>' +
        '<div class="mb-3"><label class="form-label" for="ev-type">캘린더</label><select class="form-select" id="ev-type"><option value="personal">개인</option><option value="dept">부서(경영지원팀)</option><option value="share">공유</option></select></div>' +
        '<div class="check-line">' + cb({ label: '화상회의 추가(Zoom 연동)', attrs: ' id="ev-zoom"' }) + '<span>화상회의 추가 (Zoom 연동 · 링크 자동 생성)</span></div>',
        footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="cal-save">저장</button>' });
    }, 320);
  });
  App.action('cal-save', function () {
    var t = document.getElementById('ev-title'); if (!t.value.trim()) { t.classList.add('is-invalid'); t.focus(); return; }
    var s = S(), dt = document.getElementById('ev-date').value, zoom = document.getElementById('ev-zoom').checked, id = s.cal.events.length + 1;
    var ev = { id: id, d: +dt.slice(8), t: document.getElementById('ev-time').value, title: t.value.trim(), type: document.getElementById('ev-type').value, zoom: zoom };
    s.cal.events.push(ev); s.cal.show[ev.type] = true;
    if (zoom) s.meetings.push({ id: s.meetings.length + 1, title: ev.title, when: '12월 ' + ev.d + '일 ' + ev.t, host: '김서연', link: 'zoom.example/j/882' + (13000 + id * 7), tool: 'Zoom 연동' });
    App.ui.calOff = 0; App.save(); App.forceClose(); App.render(); App.toast('일정을 추가했습니다.' + (zoom ? ' Zoom 회의 링크(샘플)를 만들었습니다.' : ''));
  });

  // ═════════ 자원예약(원본 Uptime) ═════════
  var HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17];
  App.route(/^\/booking$/, function () {
    var s = S(), rooms = s.booking.rooms;
    var mine = []; rooms.forEach(function (r) { r.mine.forEach(function (h) { mine.push([r, h]); }); });
    var free = rooms.filter(function (r) { return r.busy.length + r.mine.length < 9; }).length;
    var eqFree = s.booking.equip.filter(function (e) { return e.status === '대여 가능'; }).length;
    var stat = function (label, val, icon) { return '<div class="col-sm-6 col-lg-3"><div class="card"><div class="card-body"><div class="row align-items-center"><div class="col"><h2 class="subheader mb-1">' + label + '</h2><div class="h3 m-0">' + val + '</div></div><div class="col-auto"><span class="avatar avatar-lg">' + ic(icon) + '</span></div></div></div></div></div>'; };
    var html = App.pageHeader({ lead: '<span class="avatar avatar-md bg-primary-lt">' + ic('building') + '</span>', title: App.L('booking', '자원예약'), sub: '<ul class="list-inline list-inline-dots mb-0"><li class="list-inline-item"><span class="text-green">본관 3층</span></li><li class="list-inline-item">12월 8일(화) · 09–18시</li></ul>',
      actions: '<button type="button" class="btn" data-action="book-date">' + ic('calendar') + '<span class="btn-label">날짜 변경</span></button><button type="button" class="btn btn-primary" data-action="book-new">' + ic('plus') + '<span class="btn-label">예약하기</span></button>' }) +
      '<div class="page-body"><div class="container-xl"><div class="row row-cards">' + stat('오늘 내 예약', mine.length, 'calendar-user') + stat('사용 가능 회의실', free, 'door') + stat('대여 가능 장비', eqFree, 'device-projector') + stat('이번 주 예약', mine.length + 1, 'calendar-week') +
      '<div class="col-lg-8"><div class="card h-100"><div class="card-header"><h3 class="card-title">회의실 현황</h3><div class="card-actions"><span class="status status-green"><span class="status-dot"></span>빈 시간을 눌러 바로 예약</span></div></div><div class="list-group list-group-flush">' +
      rooms.map(function (r) {
        return '<div class="list-group-item" data-room="' + r.id + '"><div class="d-flex align-items-baseline mb-2"><div class="fw-medium">' + r.name + ' <span class="text-secondary fw-normal">· ' + r.cap + '</span></div><div class="ms-auto text-secondary">' + (r.busy.length + r.mine.length) + '/9시간 예약</div></div><div class="slots">' +
          HOURS.map(function (h) {
            var lab = h + ':00';
            if (r.mine.indexOf(h) >= 0) return '<button type="button" class="slot mine" data-action="book-cancel" data-room="' + r.id + '" data-h="' + h + '" aria-label="' + r.name + ' ' + lab + ' 내 예약(취소하려면 누르기)">' + h + '시 내 예약</button>';
            if (r.busy.indexOf(h) >= 0) return '<div class="slot busy" aria-label="' + r.name + ' ' + lab + ' 예약됨">' + h + '시 예약됨</div>';
            return '<button type="button" class="slot" data-action="book-slot" data-room="' + r.id + '" data-h="' + h + '" aria-label="' + r.name + ' ' + lab + ' 빈 시간">' + h + '시</button>';
          }).join('') + '</div></div>';
      }).join('') + '</div><div class="card-footer"><div class="d-flex flex-wrap align-items-center gap-3 text-secondary"><div>09시</div><div class="mx-auto d-flex flex-wrap gap-3"><span><span class="slot-legend" style="background:var(--tblr-bg-surface-secondary)"></span>빈 시간</span><span><span class="slot-legend" style="background:repeating-linear-gradient(135deg,#e9edf2 0 3px,#f4f6f8 3px 6px)"></span>예약됨(빗금)</span><span><span class="slot-legend" style="background:var(--tblr-primary);border-color:var(--tblr-primary)"></span>내 예약</span></div><div>18시</div></div></div></div></div>' +
      '<div class="col-lg-4"><div class="card h-100"><div class="card-header"><h3 class="card-title">내 예약</h3></div><div class="list-group list-group-flush">' +
      (mine.length ? mine.map(function (x) { return '<div class="list-group-item"><div class="row align-items-center"><div class="col-auto"><span class="status-dot status-blue d-block"></span></div><div class="col"><div class="fw-medium">' + x[0].name + '</div><div class="text-secondary">12월 8일 ' + x[1] + ':00–' + (x[1] + 1) + ':00</div></div><div class="col-auto"><button type="button" class="btn btn-sm" data-action="book-cancel" data-room="' + x[0].id + '" data-h="' + x[1] + '">취소</button></div></div></div>'; }).join('') : '<div class="list-group-item text-secondary">예약이 없습니다</div>') +
      '</div><div class="card-header border-top"><h3 class="card-title">장비 대여</h3></div><div class="list-group list-group-flush">' +
      s.booking.equip.map(function (e, i) { return '<div class="list-group-item"><div class="row align-items-center"><div class="col">' + esc(e.name) + '</div><div class="col-auto">' + (e.status === '대여 가능' ? '<button type="button" class="btn btn-sm" data-action="equip-rent" data-i="' + i + '">대여</button>' : '<span class="status-text st-muted">' + e.status + '</span>') + '</div></div></div>'; }).join('') +
      '</div></div></div></div></div></div>';
    return { html: html, nav: 'booking', title: '자원예약' };
  });
  App.action('book-slot', function (el) {
    var r = S().booking.rooms.filter(function (x) { return x.id === el.dataset.room; })[0], h = +el.dataset.h;
    App.modal({ title: '회의실 예약', body: '<p><strong>' + r.name + '</strong> · 12월 8일 ' + h + ':00–' + (h + 1) + ':00</p><label class="form-label" for="bk-title">회의 제목</label><input class="form-control" id="bk-title" value="경영지원팀 업무 협의">',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="book-ok" data-room="' + r.id + '" data-h="' + h + '">예약</button>' });
  });
  App.action('book-ok', function (el) { var r = S().booking.rooms.filter(function (x) { return x.id === el.dataset.room; })[0]; r.mine.push(+el.dataset.h); App.save(); App.forceClose(); App.render(); App.toast(r.name + ' ' + el.dataset.h + '시 예약했습니다.'); });
  App.action('book-cancel', function (el) { var r = S().booking.rooms.filter(function (x) { return x.id === el.dataset.room; })[0]; r.mine.splice(r.mine.indexOf(+el.dataset.h), 1); App.save(); App.render(); App.toast(r.name + ' ' + el.dataset.h + '시 예약을 취소했습니다.'); });
  App.action('book-new', function () {
    var rooms = S().booking.rooms;
    App.modal({ title: '예약하기', body: '<div class="mb-3"><label class="form-label" for="bn-room">자원</label><select class="form-select" id="bn-room">' + rooms.map(function (r) { return '<option value="' + r.id + '">' + r.name + ' (' + r.cap + ')</option>'; }).join('') + '</select></div><div class="mb-3"><label class="form-label" for="bn-h">시간</label><select class="form-select" id="bn-h">' + HOURS.map(function (h) { return '<option value="' + h + '">' + h + ':00–' + (h + 1) + ':00</option>'; }).join('') + '</select></div><div class="invalid-feedback d-block" id="bn-err"></div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="book-new-ok">예약</button>' });
  });
  App.action('book-new-ok', function () {
    var r = S().booking.rooms.filter(function (x) { return x.id === document.getElementById('bn-room').value; })[0], h = +document.getElementById('bn-h').value;
    if (r.busy.indexOf(h) >= 0 || r.mine.indexOf(h) >= 0) { document.getElementById('bn-err').textContent = '이미 예약된 시간입니다. 다른 시간을 고르세요.'; return; }
    r.mine.push(h); App.save(); App.forceClose(); App.render(); App.toast(r.name + ' ' + h + '시 예약했습니다.');
  });
  App.action('book-date', function () { App.toast('12월 8일(오늘) 기준 현황입니다. 다른 날짜는 일정 화면에서 확인하세요.'); });
  App.action('equip-rent', function (el) { var e = S().booking.equip[+el.dataset.i]; e.status = '대여 중(내 대여)'; App.save(); App.render(); App.toast(e.name + ' 대여 신청을 완료했습니다.'); });

  // ═════════ 게시판(원본 settings 2단 + 표 카드) ═════════
  var BOARDS = [['notice', '공지사항'], ['dept', '부서 게시판'], ['free', '자유 게시판'], ['biz', '사업별 게시판'], ['archive', '자료실']];
  App.route(/^\/board(?:\/([a-z]+))?$/, function (b) {
    b = b || 'notice'; var s = S(), corp = App.ui.boardCorp || (s.session.corp === '새빛에듀서비스' ? '자회사' : '모법인');
    var posts = s.board.posts.filter(function (p) { return p.board === b && p.corp === corp; });
    var bn = BOARDS.filter(function (x) { return x[0] === b; })[0][1];
    var html = App.page({ title: App.L('board', '게시판') },
      '<div class="card"><div class="row g-0"><div class="col-12 col-md-3 border-end" data-pane="side"><div class="card-body"><h2 class="subheader">게시판</h2><nav aria-label="게시판 목록" class="list-group list-group-transparent">' +
      BOARDS.map(function (x) { return '<a href="#/board/' + x[0] + '" class="list-group-item list-group-item-action d-flex align-items-center' + (x[0] === b ? ' active' : '') + '"' + (x[0] === b ? ' aria-current="page"' : '') + '><span class="bold-reserve" data-text="' + x[1] + '"><span>' + x[1] + '</span></span></a>'; }).join('') +
      '</nav><h2 class="subheader mt-4">법인</h2><div class="d-flex flex-wrap gap-2" role="group" aria-label="법인 선택">' + ['모법인', '자회사', '중국법인'].map(function (c) { return '<button type="button" class="btn' + (c === corp ? ' btn-outline-primary active' : '') + '" aria-pressed="' + (c === corp) + '" data-action="board-corp" data-c="' + c + '">' + (c === corp ? ic('check') : '') + c + '</button>'; }).join('') + '</div><p class="text-secondary small mt-2 mb-0">법인별로 게시판이 분리되며, 게시판마다 읽기·쓰기 권한이 다릅니다.</p></div></div>' +
      '<div class="col-12 col-md-9 d-flex flex-column" data-pane="list"><div class="card-body"><div class="d-flex align-items-center mb-3"><h2 class="mb-0">' + bn + ' <span class="text-secondary fs-4">· ' + corp + '</span></h2><button type="button" class="btn btn-primary ms-auto" data-action="post-new" data-b="' + b + '">' + ic('pencil') + '글쓰기</button></div></div>' +
      '<div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th class="w-1">번호</th><th>제목</th><th class="d-none d-md-table-cell">첨부</th><th class="d-none d-sm-table-cell">작성</th><th>날짜</th><th class="d-none d-lg-table-cell">조회</th></tr></thead><tbody>' +
      (posts.length ? posts.map(function (p) { return '<tr data-row data-post="' + p.id + '"><td class="text-secondary">' + (p.pinned ? '<span class="badge bg-red-lt">필독</span>' : p.id) + '</td><td><button type="button" class="link-row text-body border-0 bg-transparent p-0 text-start" data-action="post-view" data-id="' + p.id + '">' + esc(p.title) + '</button></td><td class="d-none d-md-table-cell">' + (p.file ? '<span class="badge bg-blue-lt">' + p.file + ' 첨부</span>' : '') + '</td><td class="text-secondary d-none d-sm-table-cell">' + esc(p.author) + '</td><td class="text-secondary text-nowrap">' + p.date + '</td><td class="text-secondary d-none d-lg-table-cell">' + p.views + '</td></tr>'; }).join('')
        : '<tr><td colspan="6"><div class="empty py-4"><p class="empty-title">조건에 맞는 글이 없습니다</p><p class="empty-subtitle text-secondary">첫 글을 써 보세요.</p></div></td></tr>') +
      '</tbody></table></div></div></div></div>');
    return { html: html, nav: 'board', title: '게시판' };
  });
  App.action('board-corp', function (el) { App.ui.boardCorp = el.dataset.c; App.render(); });
  App.action('post-view', function (el) {
    var p = S().board.posts.filter(function (x) { return String(x.id) === el.dataset.id; })[0]; p.views++; App.save();
    App.modal({ title: p.title, size: 'lg', body: '<div class="text-secondary mb-3">' + esc(p.author) + ' · ' + p.date + ' · 조회 ' + p.views + '</div><p>' + (p.board === 'notice' ? '전 직원은 12월 19일까지 PC 보안 점검 프로그램을 실행하고 결과를 제출해 주시기 바랍니다. 점검 항목은 첨부 문서를 확인하세요.' : '게시글 본문(샘플)입니다.') + '</p>' +
      (p.file === 'HWP' ? '<div class="fw-medium mb-2">' + ic('file-text', 'text-azure me-1') + '첨부 미리보기 · 보안 점검 안내.hwp</div><div class="preview-box"><div class="doc-page"><h4>2026년 하반기 보안 점검 안내</h4><p>1. 점검 기간: 2026. 12. 8.(화) ~ 12. 19.(금)</p><p>2. 점검 대상: 전 임직원 업무용 PC 및 모바일 단말</p><p>3. 점검 항목: 백신 최신화, 화면보호기, 공유 폴더, USB 사용 이력</p><p class="text-secondary">— HWP 웹 미리보기 (첫 쪽) —</p></div></div>' : ''),
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">닫기</button>' });
  });
  App.action('post-new', function (el) {
    App.modal({ title: '글쓰기', size: 'lg', guard: true, body: '<div class="row g-3"><div class="col-md-6"><label class="form-label" for="pn-board">게시판</label><select class="form-select" id="pn-board">' + BOARDS.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === el.dataset.b ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div><div class="col-md-6"><label class="form-label" for="pn-corp">법인</label><select class="form-select" id="pn-corp"><option>모법인</option><option>자회사</option><option>중국법인</option></select></div>' +
      '<div class="col-12"><label class="form-label required" for="pn-title">제목</label><input class="form-control" id="pn-title"><div class="invalid-feedback">제목을 입력하세요</div></div><div class="col-12"><label class="form-label" for="pn-body">내용</label><textarea class="form-control" id="pn-body" rows="4"></textarea></div>' +
      '<div class="col-12"><div class="check-line">' + cb({ label: 'HWP 파일 첨부', attrs: ' id="pn-hwp"' }) + '<span>HWP 파일 첨부 (웹 미리보기 지원)</span></div></div></div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="post-save">등록</button>' });
  });
  App.action('post-save', function () {
    var t = document.getElementById('pn-title'); if (!t.value.trim()) { t.classList.add('is-invalid'); t.focus(); return; }
    var s = S(), b = document.getElementById('pn-board').value, c = document.getElementById('pn-corp').value;
    s.board.posts.unshift({ id: s.board.posts.length + 1, board: b, corp: c, title: t.value.trim(), file: document.getElementById('pn-hwp').checked ? 'HWP' : '', author: '김서연', date: '12월 8일', views: 0 });
    App.ui.boardCorp = c; App.save(); App.forceClose(); App.go('#/board/' + b); App.render(); App.toast('글을 등록했습니다.');
  });

  // ═════════ 조직도(원본 Users) ═════════
  var DEPT_PEOPLE = function (org) { return Object.keys(P).filter(function (k) { return P[k].org === org && k !== 'park' || (org === 'security' && k === 'park'); }); };
  App.route(/^\/org(?:\/([a-z]+))?$/, function (dept) {
    dept = dept || 'mgmt';
    var q = (App.ui.orgQ || '').trim(), keys;
    if (q) keys = Object.keys(P).filter(function (k) { var p = P[k]; return (p.name + p.dept + p.title + (p.extra || '')).indexOf(q) >= 0; });
    else keys = DEPT_PEOPLE(dept);
    var dn = (ORG.filter(function (o) { return o.id === dept; })[0] || { name: dept }).name;
    var depth = function (o) { var d = 0, x = o; while (x.parent) { d++; x = ORG.filter(function (y) { return y.id === x.parent; })[0]; } return d; };
    var tree = '<div class="card"><div class="card-body"><h3 class="card-title">부서</h3><div class="nav nav-vertical nav-pills">' + ORG.map(function (o) { return '<a href="#/org/' + o.id + '" class="nav-link' + (o.id === dept && !q ? ' active' : '') + '" style="padding-inline-start:' + (12 + depth(o) * 14) + 'px">' + ic(o.parent ? 'users' : 'building') + '<span class="bold-reserve" data-text="' + o.name + '"><span>' + o.name + '</span></span><span class="text-secondary ms-auto small">' + DEPT_PEOPLE(o.id).length + '</span></a>'; }).join('') + '</div></div></div>';
    var cards = keys.map(function (k) {
      var p = P[k], room = S().chat.rooms.filter(function (r) { return r.img === p.img && r.id !== 'r1'; })[0];
      return '<div class="col-md-6 col-xl-4"><div class="card" data-person-card="' + k + '"><div class="card-body p-4 text-center">' + av(k, 'xl', 'mb-3') + '<h2 class="m-0 mb-1">' + esc(p.name) + '</h2><div class="text-secondary">' + esc(p.dept) + ' ' + esc(p.title) + ' · 내선 ' + p.ext + '</div>' +
        '<div class="mt-3">' + (p.extra ? '<span class="badge bg-purple-lt">' + esc(p.extra) + '</span>' : '<span class="badge bg-green-lt">재직</span>') + '</div></div>' +
        '<div class="d-flex"><button type="button" class="card-btn border-0 bg-transparent" data-action="mail-to" data-to="' + esc(p.name) + '">' + ic('mail', 'me-2 text-muted') + '메일</button><button type="button" class="card-btn border-0 bg-transparent border-start" data-action="chat-open" data-room="' + (room ? room.id : 'r1') + '">' + ic('message-circle', 'me-2 text-muted') + '메신저</button></div></div></div>';
    }).join('');
    var html = App.page({ title: App.L('org', '조직도'), sub: q ? '\'' + esc(q) + '\' 검색 결과 · ' + keys.length + '명' : dn + ' · ' + keys.length + '명',
      actions: '<div class="d-flex"><input type="search" class="form-control d-inline-block me-3" style="width:12rem" placeholder="이름·부서 검색" aria-label="직원 검색" value="' + esc(q) + '" data-input="org-search"><button type="button" class="btn btn-primary" data-action="org-full">' + ic('sitemap') + '<span class="btn-label">조직도 전체보기</span></button></div>' },
      '<div class="row row-cards"><div class="col-lg-3">' + tree + '</div><div class="col-lg-9"><div class="row row-cards">' + (cards || '<div class="col-12"><div class="card"><div class="empty"><p class="empty-title">조건에 맞는 직원이 없습니다</p><div class="empty-action"><button type="button" class="btn" data-action="org-clear">검색어 지우기</button></div></div></div></div>') + '</div></div></div>');
    return { html: html, nav: 'org', title: '조직도' };
  });
  App.action('org-search', function (el) { App.ui.orgQ = el.value; App.render(); var n = document.querySelector('[data-input=org-search]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } });
  App.action('org-clear', function () { App.ui.orgQ = ''; App.render(); });
  App.action('org-full', function () {
    var node = function (id) { var o = ORG.filter(function (x) { return x.id === id; })[0], kids = ORG.filter(function (x) { return x.parent === id; }); return '<li><span class="badge bg-blue-lt">' + o.name + '</span> <span class="text-secondary small">' + DEPT_PEOPLE(id).map(function (k) { return P[k].name; }).join(', ') + '</span>' + (kids.length ? '<ul class="mt-1">' + kids.map(function (k) { return node(k.id); }).join('') + '</ul>' : '') + '</li>'; };
    App.modal({ title: '조직도 전체 · 새빛인증교육재단', size: 'lg', body: '<ul class="list-unstyled lh-lg">' + node('root') + '</ul><div class="border-top pt-2 mt-2"><ul class="list-unstyled">' + node('cn') + '</ul></div><p class="text-secondary small mb-0">hiXRP 인사 정보와 매일 08:30 자동 동기화</p>' });
  });

  // ═════════ 인사·급여(원본 CRM Dashboard) ═════════
  App.route(/^\/hr$/, function () {
    var s = S(), h = s.hr;
    var st = function (bg, icon, label, val, sub) { return '<div class="col-sm-6 col-lg-3"><div class="card card-sm"><div class="card-body p-3"><div class="row align-items-center"><div class="col-auto"><span class="' + bg + ' avatar avatar-square">' + ic(icon) + '</span></div><div class="col"><div class="subheader">' + label + '</div><div class="h3 m-0 p-0">' + val + '</div></div>' + (sub ? '<div class="col-auto"><span class="text-secondary small">' + sub + '</span></div>' : '') + '</div></div></div></div>'; };
    var html = App.page({ title: App.L('hr', '인사·급여'), sub: 'hiXRP 연동 · 마지막 동기화 08:30' },
      '<div class="row row-cards">' + st('bg-primary-lt', 'beach', '잔여 연차', h.leaveLeft + '일', '15일 중') + st('bg-azure-lt', 'calendar-minus', '사용 연차', h.leaveUsed + '일', '') + st('bg-green-lt', 'cash', '이번 달 실지급액', '3,412,000원', '11월분') + st('bg-purple-lt', 'file-certificate', '증명서 발급', h.certs.length + '건', '올해') +
      st('bg-orange-lt', 'clock-check', '근태', '정상', '12월') + st('bg-pink-lt', 'heart', '경조사 신청', (h.requests.family.length) + '건', '') + st('bg-teal-lt', 'coin', '지원금 신청', h.requests.grant.length + '건', '심사 중') + st('bg-cyan-lt', 'receipt', '환급', h.requests.refund.length + '건', '지급 예정') +
      '<div class="col-lg-7"><div class="card"><div class="card-body"><div class="d-flex"><div><div class="subheader">연차 사용 추이 (2026)</div><div class="h1 mb-0">' + h.leaveUsed + '일 사용</div></div><div class="ms-auto d-flex gap-3 text-secondary small align-self-start"><span><span class="badge bg-primary me-1"></span>올해</span><span><span class="badge bg-secondary me-1"></span>지난해</span></div></div>' +
      App.lineChart([{ vals: [0, 0, 0.5, 0.5, 0.5, 0.5, 2.5, 3, 3, 3.5, 3.5, 3.5], color: '#066fd1' }, { vals: [0, 1, 1, 2, 2, 3, 5, 6, 7, 8, 9, 10], color: '#a3a3a3', dash: true }], ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'], { max: 12, label: '연차 사용 추이' }) + '</div></div></div>' +
      '<div class="col-lg-5"><div class="card"><div class="card-header"><h3 class="card-title">빠른 실행</h3><div class="card-actions"><span class="badge bg-green-lt">SSO 인증 완료 · hiXRP</span></div></div><div class="list-group list-group-flush">' +
      [['#/hr/leave', 'beach', '연차 신청', '결재선 자동 · ERP 연차 반영'], ['#/hr/payslip', 'receipt-2', '급여명세서', '2026년 11월 · ERP 수신'], ['#/hr/cert', 'file-certificate', '증명서 발급', '재직·경력·급여·원천징수'], ['#/erp/attendance', 'clock', 'hiXRP 근태', ''], ['#/erp/family', 'heart', 'hiXRP 경조사', ''], ['#/erp/resort', 'building-cottage', 'hiXRP 리조트', ''], ['#/erp/grant', 'coin', 'hiXRP 지원금', ''], ['#/erp/refund', 'receipt', 'hiXRP 환급관리', ''], ['#/erp/stats', 'chart-bar', 'hiXRP 통계', '']]
        .map(function (x) { return '<a href="' + x[0] + '" class="list-group-item list-group-item-action d-flex align-items-center gap-2">' + ic(x[1], 'text-primary') + '<span class="fw-medium">' + x[2] + '</span><span class="text-secondary small ms-auto">' + x[3] + '</span>' + ic('chevron-right', 'text-secondary') + '</a>'; }).join('') +
      '</div></div></div>' +
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">휴가 신청 내역</h3><div class="card-actions"><a href="#/hr/leave" class="btn btn-primary btn-sm">' + ic('plus') + '연차 신청</a></div></div><div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr><th>종류</th><th>기간</th><th>일수</th><th>상태</th></tr></thead><tbody>' +
      h.leaves.map(function (l) { return '<tr data-row><td>' + l.type + '</td><td class="text-secondary">' + l.from + (l.to !== l.from ? ' ~ ' + l.to : '') + '</td><td>' + l.days + '일</td><td><span class="status-text ' + App.stClass(l.status) + '">' + l.status + '</span></td></tr>'; }).join('') + '</tbody></table></div></div></div></div>');
    return { html: html, nav: 'hr', title: '인사·급여' };
  });
  // 급여명세서(원본 Invoice)
  var PAY = { 11: { pay: [['기본급', 3600000], ['직책수당', 300000], ['식대(비과세)', 200000], ['교통보조', 100000]], ded: [['국민연금', 189000], ['건강보험', 148890], ['장기요양보험', 19280], ['고용보험', 37800], ['소득세', 348210], ['지방소득세', 34820], ['사우회비', 10000]] },
    10: { pay: [['기본급', 3600000], ['직책수당', 300000], ['식대(비과세)', 200000], ['교통보조', 100000], ['초과근무수당', 180000]], ded: [['국민연금', 189000], ['건강보험', 148890], ['장기요양보험', 19280], ['고용보험', 39420], ['소득세', 371500], ['지방소득세', 37150], ['사우회비', 10000]] } };
  App.route(/^\/hr\/payslip$/, function () {
    var m = App.ui.payM || 11, d = PAY[m], sum = function (a) { return a.reduce(function (x, y) { return x + y[1]; }, 0); }, tp = sum(d.pay), td = sum(d.ded);
    var tbl = function (title, rows, total) { return '<table class="table table-transparent table-responsive mb-4"><thead><tr><th>' + title + '</th><th class="text-end" style="width:1%">금액</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td class="text-end text-nowrap">' + won(r[1]) + '</td></tr>'; }).join('') + '<tr><td class="fw-semibold text-end">' + title + ' 합계</td><td class="fw-semibold text-end text-nowrap">' + won(total) + '</td></tr></tbody></table>'; };
    var html = App.page({ title: '급여명세서 · 2026년 ' + m + '월', actions: '<a href="#/hr" class="btn">' + ic('arrow-left') + '인사·급여</a><select class="form-select" style="width:auto" aria-label="지급 월" data-change="pay-month"><option value="11"' + (m === 11 ? ' selected' : '') + '>2026년 11월</option><option value="10"' + (m === 10 ? ' selected' : '') + '>2026년 10월</option></select><button type="button" class="btn btn-primary" data-action="print">' + ic('printer') + '인쇄</button>' },
      '<div class="card card-lg"><div class="card-body"><div class="row"><div class="col-6"><p class="h3">회사</p><address>새빛인증교육재단<br>서울특별시 OO구 OO로 12 (샘플)<br>hiXRP 급여 연동<br>지급일 2026-' + (m === 11 ? '11-25' : '10-24') + '</address></div>' +
      '<div class="col-6 text-end"><p class="h3">직원</p><address>김서연 (사번 S-2014-031)<br>경영지원팀 팀장<br>겸직: 새빛에듀서비스(별도 지급 없음)<br>seoyeon.kim@saebit.example</address></div><div class="col-12 my-5"><h2 class="h1">2026년 ' + m + '월 급여명세서</h2></div></div>' +
      '<div class="row"><div class="col-md-6">' + tbl('지급 항목', d.pay, tp) + '</div><div class="col-md-6">' + tbl('공제 항목', d.ded, td) + '</div></div>' +
      '<div class="d-flex justify-content-end align-items-baseline gap-3 border-top pt-3"><span class="fw-semibold text-uppercase">실지급액</span><span class="h1 m-0" data-testid="net-pay">' + won(tp - td) + '원</span></div>' +
      '<p class="text-secondary text-center mt-5">이 명세서는 hiXRP에서 수신한 샘플 데이터입니다.</p></div></div>');
    return { html: html, nav: 'hr', title: '급여명세서' };
  });
  App.action('pay-month', function (el) { App.ui.payM = +el.value; App.render(); });
  App.action('print', function () { App.toast('인쇄 대화상자를 열었습니다(인쇄 시 워터마크 포함).'); });
  // 증명서 발급(원본 Settings 2단)
  var CERTS = ['재직증명서', '경력증명서', '급여증명서', '원천징수영수증'];
  App.route(/^\/hr\/cert$/, function () {
    var s = S(), t = App.ui.certT || '재직증명서';
    var html = App.page({ title: '증명서 발급', actions: '<a href="#/hr" class="btn">' + ic('arrow-left') + '인사·급여</a>' },
      '<div class="card"><div class="row g-0"><div class="col-12 col-md-3 border-end" data-pane="side"><div class="card-body"><h2 class="subheader">증명서 종류</h2><nav class="list-group list-group-transparent" aria-label="증명서 종류">' +
      CERTS.map(function (c) { return '<button type="button" class="list-group-item list-group-item-action d-flex align-items-center' + (c === t ? ' active' : '') + '" data-action="cert-type" data-t="' + c + '" aria-pressed="' + (c === t) + '"><span class="bold-reserve" data-text="' + c + '"><span>' + c + '</span></span></button>'; }).join('') + '</nav><h2 class="subheader mt-4">안내</h2><p class="text-secondary">hiXRP 인사 정보로 즉시 발급되며 발급번호로 진위 확인이 가능합니다.</p></div></div>' +
      '<div class="col-12 col-md-9 d-flex flex-column"><div class="card-body"><h2 class="mb-4">' + t + ' 발급</h2><div class="row g-3"><div class="col-md"><label class="form-label" for="ct-corp">법인</label><select class="form-select" id="ct-corp"><option>새빛인증교육재단</option><option>새빛에듀서비스 (겸직)</option></select></div>' +
      '<div class="col-md"><label class="form-label required" for="ct-use">용도</label><input class="form-control" id="ct-use" value="금융기관 제출"><div class="invalid-feedback">용도를 입력하세요</div></div><div class="col-md"><label class="form-label" for="ct-n">부수</label><select class="form-select" id="ct-n"><option>1</option><option>2</option><option>3</option></select></div></div>' +
      '<h3 class="card-title mt-4">발급 이력</h3><div class="table-responsive"><table class="table table-vcenter"><thead><tr><th>발급번호</th><th>종류</th><th>법인</th><th>용도</th><th>발급일</th><th></th></tr></thead><tbody>' +
      s.hr.certs.map(function (c, i) { return '<tr data-row><td class="text-secondary">' + c.no + '</td><td>' + c.type + '</td><td>' + esc(c.corp) + '</td><td class="text-secondary">' + esc(c.use) + '</td><td class="text-secondary">' + c.date + '</td><td class="text-end"><button type="button" class="btn btn-sm" data-action="cert-view" data-i="' + i + '">PDF 보기</button></td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div class="card-footer bg-transparent mt-auto"><div class="btn-list justify-content-end"><a href="#/hr" class="btn">취소</a><button type="button" class="btn btn-primary" data-action="cert-issue" data-t="' + t + '">' + ic('file-certificate') + '발급</button></div></div></div></div></div>');
    return { html: html, nav: 'hr', title: '증명서 발급' };
  });
  App.action('cert-type', function (el) { App.ui.certT = el.dataset.t; App.render(); });
  App.action('cert-issue', function (el) {
    var u = document.getElementById('ct-use'); if (!u.value.trim()) { u.classList.add('is-invalid'); u.focus(); return; }
    var s = S(); s.hr.certs.unshift({ no: 'CT-2026-0' + (900 + s.hr.certs.length), type: el.dataset.t, corp: document.getElementById('ct-corp').value.replace(' (겸직)', ''), use: u.value.trim(), date: '2026-12-08' });
    App.save(); App.render(); App.toast(el.dataset.t + '를 발급했습니다. 발급 이력에서 PDF를 볼 수 있습니다.');
  });
  App.action('cert-view', function (el) {
    var c = S().hr.certs[+el.dataset.i];
    App.modal({ title: c.type + ' · ' + c.no, size: 'lg', body: '<div class="preview-box"><div class="doc-page"><h4>' + c.type + '</h4><p>성명: 김서연 · 소속: 경영지원팀 팀장</p><p>법인: ' + esc(c.corp) + '</p><p>용도: ' + esc(c.use) + '</p><p>위 사실을 증명합니다.  2026년 12월 8일</p><p class="text-end"><span class="stamp">새빛<br>재단</span></p></div></div>' });
  });
  // 연차 신청(원본 Settings 2단)
  var LTYPES = ['연차', '반차(오전)', '반차(오후)', '경조 휴가', '병가'];
  App.route(/^\/hr\/leave$/, function () {
    var s = S(), t = App.ui.leaveT || '연차';
    var html = App.page({ title: '연차 신청', actions: '<a href="#/hr" class="btn">' + ic('arrow-left') + '인사·급여</a>' },
      '<div class="card"><div class="row g-0"><div class="col-12 col-md-3 border-end" data-pane="side"><div class="card-body"><h2 class="subheader">휴가 종류</h2><nav class="list-group list-group-transparent" aria-label="휴가 종류">' +
      LTYPES.map(function (c) { return '<button type="button" class="list-group-item list-group-item-action d-flex align-items-center' + (c === t ? ' active' : '') + '" data-action="leave-type" data-t="' + c + '" aria-pressed="' + (c === t) + '"><span class="bold-reserve" data-text="' + c + '"><span>' + c + '</span></span></button>'; }).join('') + '</nav><h2 class="subheader mt-4">잔여</h2><p class="h2 mb-0">' + s.hr.leaveLeft + '일</p><p class="text-secondary">승인되면 hiXRP 연차에 바로 반영됩니다.</p></div></div>' +
      '<div class="col-12 col-md-9 d-flex flex-column"><div class="card-body"><h2 class="mb-4">' + t + ' 신청</h2><div class="row g-3"><div class="col-md-4"><label class="form-label" for="lv-from">시작일</label><input type="date" class="form-control" id="lv-from" value="2026-12-24"></div><div class="col-md-4"><label class="form-label" for="lv-to">종료일</label><input type="date" class="form-control" id="lv-to" value="2026-12-24"></div><div class="col-md-4"><label class="form-label" for="lv-days">일수</label><input class="form-control" id="lv-days" value="' + (t.indexOf('반차') === 0 ? '0.5' : '1') + '" inputmode="decimal"><div class="invalid-feedback">일수는 숫자로 입력하세요</div></div>' +
      '<div class="col-12"><label class="form-label" for="lv-why">사유</label><input class="form-control" id="lv-why" value="개인 사유"></div></div>' +
      '<h3 class="card-title mt-4">결재선 (자동)</h3><p>' + '<span class="badge bg-secondary-lt">기안</span> 김서연 ' + ic('chevron-right', 'text-secondary') + ' <span class="badge bg-blue-lt">결재</span> 윤서준 원장 <span class="text-secondary">(부재 시 후결)</span></p><p class="text-secondary small">복무규정 제12조 — 팀장 휴가: 원장 결재</p></div>' +
      '<div class="card-footer bg-transparent mt-auto"><div class="btn-list justify-content-end"><a href="#/hr" class="btn">취소</a><button type="button" class="btn btn-primary" data-action="leave-submit" data-t="' + t + '">' + ic('send') + '신청</button></div></div></div></div></div>');
    return { html: html, nav: 'hr', title: '연차 신청' };
  });
  App.action('leave-type', function (el) { App.ui.leaveT = el.dataset.t; App.render(); });
  App.action('leave-submit', function (el) {
    var dEl = document.getElementById('lv-days'); if (!/^\d+(\.5)?$/.test(dEl.value.trim())) { dEl.classList.add('is-invalid'); dEl.focus(); return; }
    var s = S(), from = document.getElementById('lv-from').value, to = document.getElementById('lv-to').value;
    s.hr.leaves.unshift({ type: el.dataset.t, from: from, to: to, days: +dEl.value, status: '결재 중' });
    var n = s.approval.docs.filter(function (d) { return /^AP-2026-04/.test(d.id); }).length;
    s.approval.docs.unshift({ id: App.nextDocId(), form: '휴가 신청', cat: 'leave', title: el.dataset.t + '(' + from.slice(5).replace('-', '/') + ')', drafter: 'kim', date: '2026-12-08', amount: 0, box: 'progress', status: '진행 중', items: [[el.dataset.t, from + ' ~ ' + to, 1, 0]], rule: '복무규정 제12조 — 팀장 휴가: 원장 결재', attach: [] });
    s.admin.sent.unshift({ time: nowTime(), what: '연차 연동', ref: '김서연 ' + el.dataset.t + ' 신청', result: '성공' }); s.admin.todaySent++;
    App.save(); App.go('#/hr'); App.toast('휴가를 신청했습니다. 결재 중 · 승인 시 잔여 연차에서 차감됩니다.');
  });

  // ═════════ AI 도우미(원본 Chat 2단) ═════════
  var KB = [
    { k: ['출장비', '정산'], a: '출장비는 출장 종료일로부터 7일 이내에 「출장비 정산」 양식으로 정산합니다. 100만 원 미만은 팀장 전결이며, 영수증은 전자 첨부로 갈음합니다.', cite: ['여비규정 제11조(정산)', '위임전결규정 별표1 제7호'] },
    { k: ['연차', '이월'], a: '미사용 연차는 다음 해 3월 31일까지 최대 5일 이월할 수 있으며, 이월 신청은 12월 20일까지 인사·급여 > 연차 신청에서 합니다.', cite: ['복무규정 제14조(연차 이월)'] },
    { k: ['법인카드', '한도'], a: '법인카드 1회 사용 한도는 100만 원, 월 한도는 부서별 300만 원입니다. 한도 초과 시 사전 품의가 필요합니다.', cite: ['회계규정 제22조(법인카드)'] },
    { k: ['반출', 'USB'], a: '외부 반출은 문서관리에서 「반출 신청」으로 합니다. 선결재(USB)는 팀장 승인 뒤 1회 다운로드, 후결재(메일 첨부)는 발송 후 3일 이내 사후 승인을 받습니다.', cite: ['문서 반출 규정 제4조', '정보보안 지침 제9조'] },
    { k: ['증명서', '발급'], a: '재직·경력·급여·원천징수 증명서는 인사·급여 > 증명서 발급에서 법인을 골라 즉시 발급할 수 있습니다.', cite: ['인사규정 제31조(제증명)'] }
  ];
  function answer(q) { var hit = KB.filter(function (x) { return x.k.some(function (k) { return q.indexOf(k) >= 0; }); })[0]; return hit || { a: '관련 규정을 찾지 못했습니다. 질문을 조금 더 구체적으로 적어 주세요(예: 출장비 정산 기한).', cite: [] }; }
  App.route(/^\/ai(?:\/(search))?$/, function (tab) {
    var s = S(), cur = s.ai.current;
    var left = '<div class="col-12 col-lg-5 col-xl-3 border-end d-flex flex-column" data-pane="side"><div class="card-header"><button type="button" class="btn btn-primary w-100" data-action="ai-new">' + ic('plus') + '새 대화</button></div><div class="card-body p-0 flex-fill"><div class="nav flex-column nav-pills"><div class="subheader px-3 pt-3 pb-1">지난 질문</div>' +
      s.ai.threads.map(function (t) { return '<button type="button" class="nav-link text-start mw-100 px-3 py-2" data-action="ai-ask" data-q="' + esc(t.q) + '"><div class="row align-items-center flex-fill"><div class="col-auto"><span class="avatar avatar-sm bg-primary-lt">' + ic('message-question') + '</span></div><div class="col text-body text-truncate">' + esc(t.q) + '</div></div></button>'; }).join('') + '</div></div></div>';
    var tabs = '<div class="card-header"><ul class="nav nav-tabs card-header-tabs" role="tablist"><li class="nav-item"><a href="#/ai" class="nav-link' + (!tab ? ' active' : '') + '"' + (!tab ? ' aria-current="page"' : '') + '><span class="bold-reserve" data-text="규정 Q&amp;A"><span>규정 Q&amp;A</span></span></a></li><li class="nav-item"><a href="#/ai/search" class="nav-link' + (tab ? ' active' : '') + '"' + (tab ? ' aria-current="page"' : '') + '><span class="bold-reserve" data-text="문서 검색"><span>문서 검색</span></span></a></li></ul></div>';
    var body;
    if (!tab) {
      var bub = '<div><div class="row align-items-end"><div class="col-auto"><span class="avatar bg-primary-lt">' + ic('robot') + '</span></div><div class="col col-lg-8"><div class="chat-bubble"><div class="chat-bubble-title"><div class="row"><div class="col chat-bubble-author">결온 AI</div></div></div><div class="chat-bubble-body"><p>안녕하세요, 김서연 팀장님. 사내 규정·매뉴얼을 근거로 답해 드립니다. 아래 추천 질문을 누르거나 직접 입력하세요.</p></div></div></div></div></div>' +
        cur.map(function (m) {
          if (m.me) return '<div><div class="row align-items-end justify-content-end"><div class="col col-lg-6"><div class="chat-bubble chat-bubble-me"><div class="chat-bubble-body"><p>' + esc(m.text) + '</p></div></div></div><div class="col-auto">' + av('kim') + '</div></div></div>';
          return '<div><div class="row align-items-end"><div class="col-auto"><span class="avatar bg-primary-lt">' + ic('robot') + '</span></div><div class="col col-lg-8"><div class="chat-bubble" data-ai-answer><div class="chat-bubble-title"><div class="row"><div class="col chat-bubble-author">결온 AI</div><div class="col-auto chat-bubble-date">' + m.t + '</div></div></div><div class="chat-bubble-body"><p>' + esc(m.text) + '</p>' + m.cite.map(function (c) { return '<div class="cite">' + ic('book', 'me-1 text-primary') + '근거: ' + esc(c) + ' <span class="text-secondary">· 사내 규정집_2026.pdf</span></div>'; }).join('') + '</div></div></div></div></div>';
        }).join('');
      body = '<div class="card-body scrollable" style="min-height:420px"><div class="chat"><div class="chat-bubbles">' + bub + '</div></div>' +
        '<div class="d-flex flex-wrap gap-2 mt-3" aria-label="추천 질문">' + ['연차 이월 규정', '법인카드 사용 한도', '반출 신청 절차', '증명서 발급 방법'].map(function (q) { return '<button type="button" class="btn btn-pill" data-action="ai-ask" data-q="' + q + '">' + q + '</button>'; }).join('') + '</div></div>' +
        '<div class="card-footer"><form data-submit="ai-form"><div class="input-group input-group-flat"><input type="text" class="form-control" id="ai-input" autocomplete="off" placeholder="규정에 대해 물어보세요" aria-label="질문 입력"><span class="input-group-text"><button type="submit" class="link-primary t44 justify-content-center border-0 bg-transparent" aria-label="보내기">' + ic('send') + '</button></span></div></form>' +
        '<div class="text-secondary small mt-2">' + ic('shield-lock', 'me-1') + '사내 데이터는 외부 AI 학습에 쓰이지 않습니다 · 재단 전용 서버 보관(가정)</div></div>';
    } else {
      var q = App.ui.aiQ || '', res = q ? s.drive.files.filter(function (f) { return f.name.indexOf(q) >= 0 && f.perm !== '목록'; }) : [];
      body = '<div class="card-body"><form data-submit="ai-search" class="d-flex gap-2 mb-3"><input type="search" class="form-control" id="ai-sq" value="' + esc(q) + '" placeholder="예: 예산, 심사, 계약" aria-label="문서 검색어"><button type="submit" class="btn btn-primary">' + ic('search') + '검색</button></form>' +
        (q ? (res.length ? '<div class="text-secondary mb-2">\'' + esc(q) + '\' 결과 ' + res.length + '건 · <span class="text-warning">권한 없는 문서 2건 제외됨</span></div><div class="list-group">' + res.map(function (f) { return '<div class="list-group-item"><div class="d-flex align-items-center gap-2">' + App.fileIcon(f.type) + '<span class="fw-medium">' + esc(f.name) + '</span><span class="text-secondary small ms-auto">경로: ' + esc(f.folder) + '</span></div><ul class="text-secondary small mt-2 mb-0"><li>' + esc(f.name.replace(/\..+$/, '')) + '의 핵심 내용 요약(샘플).</li><li>최근 수정 ' + f.date + ', v' + f.ver + '.</li><li>관련 결재 문서와 연결되어 있습니다.</li></ul></div>'; }).join('') + '</div>'
          : '<div class="empty"><p class="empty-title">조건에 맞는 문서가 없습니다</p><div class="empty-action"><button type="button" class="btn" data-action="ai-sclear">검색어 지우기</button></div></div>') : '<p class="text-secondary">드라이브 문서를 내 권한 범위 안에서 찾아 3줄로 요약합니다.</p>') +
        '</div><div class="card-footer text-secondary small">' + ic('shield-lock', 'me-1') + '사내 데이터는 외부 AI 학습에 쓰이지 않습니다 · 재단 전용 서버 보관(가정)</div>';
    }
    return { html: App.page({ title: App.L('ai', 'AI 도우미') }, '<div class="card"><div class="row g-0 flex-fill">' + left + '<div class="col-12 col-lg-7 col-xl-9 d-flex flex-column">' + tabs + body + '</div></div></div>'), nav: 'ai', title: 'AI 도우미' };
  });
  function ask(q) {
    var s = S(), a = answer(q); s.ai.current.push({ me: true, text: q }); s.ai.current.push({ text: a.a, cite: a.cite, t: hm() });
    if (!s.ai.threads.some(function (t) { return t.q === q; })) s.ai.threads.unshift({ id: Date.now(), q: q });
    App.save(); App.go('#/ai'); App.render();
    var b = document.querySelector('.card-body.scrollable'); if (b) b.scrollTop = 99999;
  }
  App.action('ai-ask', function (el) { ask(el.dataset.q); });
  App.action('ai-form', function (f) { var i = f.querySelector('#ai-input'); if (!i.value.trim()) { i.focus(); return; } ask(i.value.trim()); });
  App.action('ai-new', function () { S().ai.current = []; App.save(); App.go('#/ai'); App.render(); });
  App.action('ai-search', function (f) { App.ui.aiQ = f.querySelector('#ai-sq').value.trim(); App.render(); });
  App.action('ai-sclear', function () { App.ui.aiQ = ''; App.render(); });

  // ═════════ 주간 업무보고(원본 Tasks) ═════════
  App.route(/^\/weekly$/, function () {
    var s = S(), tab = App.ui.wTab || 'all';
    var list = s.work.reports.filter(function (r) { return tab === 'all' || (tab === 'mgmt' ? P[r.who] && P[r.who].org === 'mgmt' : r.who === 'kim'); });
    var col = function (key, title) {
      return '<div class="col-12 col-md-6 col-lg"><h2 class="mb-3">' + title + '</h2><div class="mb-4"><div class="row row-cards">' + list.filter(function (r) { return r.col === key; }).map(function (r) {
        return '<div class="col-12"><div class="card card-sm">' + (key === 'doing' ? '<div class="card-status-top bg-green"></div>' : '') + '<div class="card-body"><h3 class="card-title">' + esc(r.title) + '</h3>' + (r.img ? '<div class="ratio ratio-16x9 mb-3"><img src="assets/img/' + r.img + '.webp" class="rounded object-cover" alt=""></div>' : '') + '<div class="text-secondary">' + esc(r.body) + '</div>' +
          '<div class="mt-4"><div class="row align-items-center"><div class="col"><div class="avatar-list avatar-list-stacked">' + av(r.who, 'xs') + '</div><span class="small text-secondary ms-1">' + (P[r.who] || { name: '' }).name + '</span></div><div class="col-auto"><span class="text-warning small">' + ic('calendar', 'me-1') + r.date + '</span></div>' +
          (key !== 'done' && r.who === 'kim' || key === 'draft' && r.who === 'kim' ? '<div class="col-auto"><button type="button" class="btn btn-sm btn-primary" data-action="w-submit" data-id="' + r.id + '">제출</button></div>' : '') + '</div></div></div></div></div>';
      }).join('') + '</div></div></div>';
    };
    var html = App.page({ title: '주간 업무보고 · 12월 2주차', actions: '<button type="button" class="btn btn-primary" data-action="w-new">' + ic('plus') + '<span class="btn-label">보고 작성</span></button>' },
      '<ul class="nav nav-bordered mb-4" role="tablist">' + [['all', '전체'], ['mgmt', '경영지원팀'], ['mine', '내 보고']].map(function (t) { return '<li class="nav-item"><button type="button" class="nav-link' + (tab === t[0] ? ' active' : '') + '" data-action="w-tab" data-t="' + t[0] + '" aria-pressed="' + (tab === t[0]) + '"><span class="bold-reserve" data-text="' + t[1] + '"><span>' + t[1] + '</span></span></button></li>'; }).join('') + '</ul>' +
      '<div class="row">' + col('draft', '작성 전') + col('doing', '작성 중') + col('done', '제출 완료') + '</div>');
    return { html: html, nav: null, title: '주간 업무보고' };
  });
  App.action('w-tab', function (el) { App.ui.wTab = el.dataset.t; App.render(); });
  App.action('w-submit', function (el) { var r = S().work.reports.filter(function (x) { return String(x.id) === el.dataset.id; })[0]; r.col = 'done'; r.date = '12월 8일'; App.save(); App.render(); App.toast('보고를 제출했습니다. 제출 완료 열로 옮겼습니다.'); });
  App.action('w-new', function () {
    App.modal({ title: '주간 업무보고 작성', guard: true, body: '<div class="mb-3"><label class="form-label required" for="w-title">제목</label><input class="form-control" id="w-title" value="경영지원팀 12월 2주차 보고(추가)"><div class="invalid-feedback">제목을 입력하세요</div></div><div class="mb-3"><label class="form-label" for="w-body">이번 주 한 일</label><textarea class="form-control" id="w-body" rows="4">예산 집행 점검, 교육장 대관 지출결의 승인</textarea></div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="w-save">저장</button>' });
  });
  App.action('w-save', function () { var t = document.getElementById('w-title'); if (!t.value.trim()) { t.classList.add('is-invalid'); return; } var s = S(); s.work.reports.unshift({ id: Date.now(), who: 'kim', title: t.value.trim(), col: 'doing', date: '12월 12일', body: document.getElementById('w-body').value, img: null }); App.save(); App.forceClose(); App.render(); App.toast('보고를 작성 중으로 저장했습니다.'); });

  // ═════════ 설문·폼 ═════════
  App.route(/^\/survey$/, function () {
    var s = S(), sel = App.ui.svSel || 1, sv = s.work.surveys.filter(function (x) { return x.id === sel; })[0] || s.work.surveys[0];
    var total = sv.votes.reduce(function (a, b) { return a + b; }, 0);
    var html = App.page({ title: '설문·폼', actions: '<button type="button" class="btn btn-primary" data-action="sv-new">' + ic('plus') + '<span class="btn-label">설문 만들기</span></button>' },
      '<div class="row row-cards">' + s.work.surveys.map(function (x) { return '<div class="col-md-4"><div class="card card-sm' + (x.id === sv.id ? ' border-primary' : '') + '"><div class="card-body"><h3 class="card-title">' + esc(x.title) + '</h3><div class="d-flex mb-2 text-secondary"><span>응답률</span><span class="ms-auto">' + x.rate + '%</span></div><div class="progress progress-sm mb-3"><div class="progress-bar" style="width:' + x.rate + '%" role="progressbar" aria-label="응답률 ' + x.rate + '%"></div></div><div class="d-flex align-items-center"><span class="text-warning small">' + ic('calendar', 'me-1') + x.due + ' 마감</span><button type="button" class="btn btn-sm ms-auto' + (x.done ? '' : ' btn-primary') + '" data-action="sv-sel" data-id="' + x.id + '">' + (x.done ? '결과 보기' : '응답하기') + '</button></div></div></div></div>'; }).join('') +
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">' + esc(sv.title) + '</h3><div class="card-actions text-secondary">' + (sv.done ? '응답 완료' : '익명 · 1인 1회') + '</div></div><div class="card-body">' +
      (sv.done ? '<div class="bar-rows">' + sv.options.map(function (o, i) { var p = Math.round(sv.votes[i] / total * 100); return '<div class="bar-row"><div>' + esc(o) + (sv.mine === i ? ' <span class="badge bg-primary-lt">내 선택</span>' : '') + '</div><div class="progress"><div class="progress-bar" style="width:' + p + '%" role="progressbar" aria-label="' + esc(o) + ' ' + p + '%"></div></div><div class="text-end">' + sv.votes[i] + '표 (' + p + '%)</div></div>'; }).join('') + '</div>'
        : '<form data-submit="sv-answer" data-id="' + sv.id + '"><div class="form-selectgroup form-selectgroup-boxes d-flex flex-column gap-2">' + sv.options.map(function (o, i) { return '<label class="form-selectgroup-item"><input type="radio" name="sv-opt" value="' + i + '" class="form-selectgroup-input"' + (i === 0 ? ' checked' : '') + '><span class="form-selectgroup-label d-flex align-items-center p-3" style="min-height:44px"><span class="me-3"><span class="form-selectgroup-check"></span></span>' + esc(o) + '</span></label>'; }).join('') + '</div><button type="submit" class="btn btn-primary mt-3">제출</button></form>') +
      '</div></div></div></div>');
    return { html: html, nav: null, title: '설문·폼' };
  });
  App.action('sv-sel', function (el) { App.ui.svSel = +el.dataset.id; App.render(); });
  App.action('sv-answer', function (f) { var sv = S().work.surveys.filter(function (x) { return String(x.id) === f.dataset.id; })[0], i = +f.querySelector('[name=sv-opt]:checked').value; sv.votes[i]++; sv.done = true; sv.mine = i; sv.rate = Math.min(100, sv.rate + 1); App.save(); App.render(); App.toast('응답을 제출했습니다. 결과를 확인하세요.'); });
  App.action('sv-new', function () {
    App.modal({ title: '설문 만들기', guard: true, body: '<div class="mb-3"><label class="form-label required" for="sv-title">설문 제목</label><input class="form-control" id="sv-title"><div class="invalid-feedback">제목을 입력하세요</div></div><div class="mb-3"><label class="form-label" for="sv-opts">보기(줄마다 하나)</label><textarea class="form-control" id="sv-opts" rows="3">찬성\n반대\n의견 없음</textarea></div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="sv-create">만들기</button>' });
  });
  App.action('sv-create', function () { var t = document.getElementById('sv-title'); if (!t.value.trim()) { t.classList.add('is-invalid'); return; } var opts = document.getElementById('sv-opts').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); var s = S(), id = s.work.surveys.length + 1; s.work.surveys.push({ id: id, title: t.value.trim(), due: '12월 22일', rate: 0, done: false, options: opts, votes: opts.map(function () { return 0; }) }); App.ui.svSel = id; App.save(); App.forceClose(); App.render(); App.toast('설문을 만들었습니다.'); });

  // ═════════ 화상회의(원본 Uptime 지표 + 목록) ═════════
  App.route(/^\/meeting$/, function () {
    var s = S(), st = function (l, v, i) { return '<div class="col-sm-6 col-lg-3"><div class="card"><div class="card-body"><div class="row align-items-center"><div class="col"><h2 class="subheader mb-1">' + l + '</h2><div class="h3 m-0">' + v + '</div></div><div class="col-auto"><span class="avatar avatar-lg">' + ic(i) + '</span></div></div></div></div></div>'; };
    var html = App.page({ title: '화상회의', sub: 'Zoom 연동 · 자체 화상회의 병행', actions: '<button type="button" class="btn btn-primary" data-action="mt-new">' + ic('video-plus') + '<span class="btn-label">새 회의</span></button>' },
      '<div class="row row-cards">' + st('오늘 회의', s.meetings.filter(function (m) { return m.when.indexOf('12월 8일') === 0; }).length, 'video') + st('이번 주 회의', s.meetings.length, 'calendar-week') + st('녹화 보관', '12건', 'player-record') + st('평균 참석', '6명', 'users') +
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">예정 회의</h3></div><div class="list-group list-group-flush">' +
      s.meetings.map(function (m, i) { return '<div class="list-group-item" data-row><div class="row align-items-center"><div class="col-auto"><span class="avatar bg-blue-lt">' + ic('video') + '</span></div><div class="col"><div class="fw-medium">' + esc(m.title) + '</div><div class="text-secondary">' + esc(m.when) + ' · 주최 ' + esc(m.host) + ' · ' + esc(m.tool) + ' · ' + esc(m.link) + ' (샘플)</div></div><div class="col-auto"><button type="button" class="btn btn-sm" data-action="mt-join" data-i="' + i + '">' + ic('login-2') + '참여</button></div></div></div>'; }).join('') + '</div></div></div></div>');
    return { html: html, nav: null, title: '화상회의' };
  });
  App.action('mt-join', function (el) { var m = S().meetings[+el.dataset.i]; App.toast(m.title + ' — ' + m.tool + ' 회의 창을 열었습니다(샘플).'); });
  App.action('mt-new', function () {
    App.modal({ title: '새 회의', guard: true, body: '<div class="mb-3"><label class="form-label required" for="mt-title">회의 제목</label><input class="form-control" id="mt-title" value="경영지원팀 연말 정산 회의"><div class="invalid-feedback">제목을 입력하세요</div></div><div class="row g-2 mb-3"><div class="col"><label class="form-label" for="mt-date">날짜</label><input type="date" class="form-control" id="mt-date" value="2026-12-10"></div><div class="col"><label class="form-label" for="mt-time">시간</label><input type="time" class="form-control" id="mt-time" value="16:00"></div></div><label class="form-label" for="mt-tool">도구</label><select class="form-select" id="mt-tool"><option>Zoom 연동</option><option>자체 화상회의</option></select>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="mt-create">링크 만들기</button>' });
  });
  App.action('mt-create', function () { var t = document.getElementById('mt-title'); if (!t.value.trim()) { t.classList.add('is-invalid'); return; } var s = S(), tool = document.getElementById('mt-tool').value, dt = document.getElementById('mt-date').value, id = s.meetings.length + 1; s.meetings.unshift({ id: id, title: t.value.trim(), when: (+dt.slice(5, 7)) + '월 ' + (+dt.slice(8)) + '일 ' + document.getElementById('mt-time').value, host: '김서연', link: tool === 'Zoom 연동' ? 'zoom.example/j/88213' + (100 + id) : 'meet.gyeolon.example/r-' + id, tool: tool }); App.save(); App.forceClose(); App.render(); App.toast('회의 링크를 만들었습니다(샘플).'); });

  // ═════════ 좌석배치도 ═════════
  var SEATS = ['kim', 'jo', 'kang', 'moon', null, 'lee', 'han', 'choi', 'jung', null, 'hong', 'song', null, 'lim', 'yang', 'park', null, 'oh'];
  App.route(/^\/seats$/, function () {
    var sel = App.ui.seat || 'kim', p = P[sel];
    var html = App.page({ title: '좌석배치도 · 본관 3층', sub: '좌석을 누르면 자리 주인을 볼 수 있습니다' },
      '<div class="row row-cards"><div class="col-lg-8"><div class="card"><div class="card-header"><h3 class="card-title">본관 3층 · 경영지원팀 / 인증심사팀 / 경영기획원</h3></div><div class="card-body"><div class="seat-grid">' +
      SEATS.map(function (k, i) { return k ? '<button type="button" class="seat' + (k === 'kim' ? ' me' : '') + (k === sel ? ' sel' : '') + '" data-action="seat" data-k="' + k + '" aria-pressed="' + (k === sel) + '"><span class="fw-medium">' + P[k].name + '</span><span class="small text-secondary">' + P[k].dept + '</span></button>' : '<div class="seat empty">빈 좌석 ' + (i + 1) + '</div>'; }).join('') +
      '</div><div class="text-secondary small mt-3">' + ic('door', 'me-1') + '출입구는 왼쪽 아래 · 파란 테두리는 내 자리</div></div></div></div>' +
      '<div class="col-lg-4"><div class="card" data-person-card="' + sel + '"><div class="card-body p-4 text-center">' + av(sel, 'xl', 'mb-3') + '<h2 class="m-0 mb-1">' + p.name + '</h2><div class="text-secondary">' + p.dept + ' ' + p.title + '</div><div class="mt-3"><span class="badge bg-blue-lt">내선 ' + p.ext + '</span></div></div><div class="d-flex"><button type="button" class="card-btn border-0 bg-transparent" data-action="mail-to" data-to="' + p.name + '">' + ic('mail', 'me-2 text-muted') + '메일</button><a href="#/org/' + p.org + '" class="card-btn border-start">' + ic('sitemap', 'me-2 text-muted') + '조직도</a></div></div></div></div>');
    return { html: html, nav: null, title: '좌석배치도' };
  });
  App.action('seat', function (el) { App.ui.seat = el.dataset.k; App.render(); });

  // ═════════ hiXRP 바로가기 6종 ═════════
  var ERP = {
    attendance: { t: 'hiXRP 근태', icon: 'clock', stats: [['이번 달 출근', '6일'], ['지각', '0회'], ['초과근무', '3.5시간'], ['재택', '1일']], cols: ['날짜', '출근', '퇴근', '구분'], rows: [['12월 8일(화)', '08:41', '—', '정상'], ['12월 7일(월)', '08:52', '18:34', '정상'], ['12월 4일(금)', '08:47', '19:40', '초과 1.5h'], ['12월 3일(목)', '재택', '재택', '재택']], act: '출퇴근 정정 신청' },
    family: { t: 'hiXRP 경조사', icon: 'heart', stats: [['올해 신청', '0건'], ['지급 기준', '사규 제40조'], ['경조 휴가', '최대 5일'], ['화환 지원', '가능']], cols: ['구분', '대상', '지원', '비고'], rows: [['결혼(본인)', '본인', '경조금 50만 원 · 휴가 5일', ''], ['출산', '배우자', '경조금 30만 원 · 휴가 10일', ''], ['조의(부모)', '본인·배우자 부모', '경조금 50만 원 · 화환', '']], act: '경조사 신청' },
    resort: { t: 'hiXRP 리조트', icon: 'building-cottage', stats: [['보유 객실', '3곳'], ['이번 달 잔여', '7박'], ['내 신청', '0건'], ['추첨일', '매월 15일']], cols: ['리조트', '지역', '객실', '잔여'], rows: [['솔빛 리조트(샘플)', '강원 평창', '스위트 2', '3박'], ['바다향 콘도(샘플)', '부산 기장', '패밀리 1', '2박'], ['한결 휴양림(샘플)', '전남 담양', '통나무집 1', '2박']], act: '리조트 예약 신청' },
    grant: { t: 'hiXRP 지원금', icon: 'coin', stats: [['자기계발', '연 60만 원'], ['사용', '30만 원'], ['심사 중', '1건'], ['학자금', '대상 아님']], cols: ['항목', '금액', '신청일', '상태'], rows: [['자기계발 지원금', '300,000원', '2026-11-29', '심사 중'], ['건강검진 지원', '200,000원', '2026-06-10', '지급 완료']], act: '지원금 신청' },
    refund: { t: 'hiXRP 환급관리', icon: 'receipt', stats: [['환급 예정', '120,000원'], ['올해 환급', '3건'], ['평균 처리', '4일'], ['반려', '0건']], cols: ['항목', '금액', '신청일', '상태'], rows: [['교육비 환급', '120,000원', '2026-12-01', '지급 예정'], ['출장 개인 부담분', '45,000원', '2026-09-12', '지급 완료']], act: '환급 신청' },
    stats: { t: 'hiXRP 통계', icon: 'chart-bar', stats: [['재단 인원', '214명'], ['평균 근속', '7.4년'], ['연차 사용률', '62%'], ['이직률', '3.1%']], cols: ['부서', '인원', '연차 사용률', '초과근무(월)'], rows: [['경영지원팀', '8명', '58%', '6.2h'], ['인증심사팀', '24명', '64%', '9.8h'], ['교육운영팀', '31명', '61%', '7.1h'], ['정보보안팀', '6명', '70%', '5.4h']], act: '통계 내려받기' }
  };
  App.route(/^\/erp\/([a-z]+)$/, function (k) {
    var e = ERP[k]; if (!e) e = ERP.attendance;
    var rows = e.rows.concat((S().hr.erpAdds || {})[k] || []);
    var html = App.page({ title: e.t, sub: '그룹웨어에서 SSO로 연결된 hiXRP 화면입니다(샘플 데이터)', actions: '<span class="badge bg-green-lt d-inline-flex align-items-center" style="min-height:44px;padding-inline:12px">' + ic('shield-check', 'me-1') + 'SSO 인증 완료 · hiXRP</span><button type="button" class="btn btn-primary" data-action="erp-act" data-k="' + k + '">' + ic('plus') + '<span class="btn-label">' + e.act + '</span></button>' },
      '<div class="row row-cards">' + e.stats.map(function (x) { return '<div class="col-sm-6 col-lg-3"><div class="card card-sm"><div class="card-body p-3"><div class="row align-items-center"><div class="col-auto"><span class="bg-primary-lt avatar avatar-square">' + ic(e.icon) + '</span></div><div class="col"><div class="subheader">' + x[0] + '</div><div class="h3 m-0">' + x[1] + '</div></div></div></div></div></div>'; }).join('') +
      '<div class="col-12"><div class="card"><div class="card-header"><h3 class="card-title">' + e.t.replace('hiXRP ', '') + ' 내역</h3><div class="card-actions"><a href="#/hr" class="t44">인사·급여로</a></div></div><div class="table-responsive"><table class="table card-table table-vcenter"><thead><tr>' + e.cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr data-row>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div></div></div>');
    return { html: html, nav: null, title: e.t };
  });
  App.action('erp-act', function (el) {
    var k = el.dataset.k, e = ERP[k];
    if (k === 'stats') return App.toast('통계 파일(샘플)을 내려받았습니다.');
    App.modal({ title: e.act, body: '<div class="mb-3"><label class="form-label" for="erp-a">내용</label><input class="form-control" id="erp-a" value="' + { attendance: '12월 8일 퇴근 18:30 정정', family: '결혼(본인)', resort: '솔빛 리조트(샘플) 1월 17일 1박', grant: '어학 강좌 수강료', refund: '자격증 응시료' }[k] + '"></div><div class="mb-3"><label class="form-label" for="erp-b">금액·일자</label><input class="form-control" id="erp-b" value="' + { attendance: '2026-12-08', family: '2027-02-20', resort: '2027-01-17', grant: '250,000원', refund: '88,000원' }[k] + '"></div>',
      footer: '<button type="button" class="btn" data-bs-dismiss="modal">취소</button><button type="button" class="btn btn-primary" data-action="erp-save" data-k="' + k + '">신청</button>' });
  });
  App.action('erp-save', function (el) {
    var k = el.dataset.k, s = S(), a = document.getElementById('erp-a').value, b = document.getElementById('erp-b').value;
    s.hr.erpAdds = s.hr.erpAdds || {}; s.hr.erpAdds[k] = s.hr.erpAdds[k] || [];
    var row = { attendance: ['12월 8일(화)', '정정 신청', b, '승인 대기'], family: [a, '본인', b, '접수'], resort: [a, '', '1박', '추첨 대기'], grant: [a, b, '2026-12-08', '접수'], refund: [a, b, '2026-12-08', '접수'] }[k];
    s.hr.erpAdds[k].unshift(row); if (k === 'family') s.hr.requests.family.push(row); if (k === 'grant') s.hr.requests.grant.push(row);
    s.admin.sent.unshift({ time: nowTime(), what: 'hiXRP 신청 전송', ref: ERP[k].t + ' · ' + a, result: '성공' }); s.admin.todaySent++;
    App.save(); App.forceClose(); App.render(); App.toast(ERP[k].t + '에 신청했습니다(hiXRP 전송 완료).');
  });

  // ═════════ 내 설정(원본 Account Settings) ═════════
  var STABS = [['account', '내 계정'], ['notify', '알림'], ['away', '부재 응답'], ['lang', '언어'], ['device', '단말']];
  App.route(/^\/settings(?:\/([a-z]+))?$/, function (tab) {
    tab = tab || 'account'; var s = S(), me = P.kim, body;
    if (tab === 'account') body = '<h2 class="mb-4">내 계정</h2><h3 class="card-title">프로필</h3><div class="row align-items-center"><div class="col-auto">' + av('kim', 'xl') + '</div><div class="col-auto"><button type="button" class="btn" data-action="set-save" data-what="프로필 사진">사진 변경</button></div></div>' +
      '<h3 class="card-title mt-4">기본 정보</h3><div class="row g-3"><div class="col-md"><label class="form-label" for="st-name">이름</label><input class="form-control" id="st-name" value="' + me.name + '"></div><div class="col-md"><label class="form-label" for="st-dept">부서·직급</label><input class="form-control" id="st-dept" value="경영지원팀 팀장" readonly></div><div class="col-md"><label class="form-label" for="st-ext">내선</label><input class="form-control" id="st-ext" value="' + me.ext + '"></div></div>' +
      '<h3 class="card-title mt-4">메일</h3><p class="card-subtitle text-secondary">조직도와 메일 서명에 표시됩니다.</p><div class="d-flex gap-2"><input class="form-control" style="max-width:320px" value="' + me.email + '" readonly aria-label="메일 주소"><button type="button" class="btn" data-action="set-save" data-what="서명">서명 편집</button></div>' +
      '<h3 class="card-title mt-4">겸직</h3><p class="text-secondary mb-0">새빛에듀서비스 (헤더의 법인 표시에서 전환)</p>';
    else if (tab === 'notify') body = '<h2 class="mb-4">알림</h2>' + [['결재 요청', true], ['결재 완료·반려', true], ['일정 10분 전', true], ['메신저 새 메시지', true], ['게시판 필독 공지', false]].map(function (n, i) { return '<div class="check-line border-bottom py-2">' + cb({ sw: true, checked: n[1], label: n[0] + ' 알림' }) + '<span>' + n[0] + '</span></div>'; }).join('');
    else if (tab === 'away') body = '<h2 class="mb-4">부재 응답</h2><div class="check-line mb-3">' + cb({ sw: true, checked: s.mail.outOfOffice, label: '부재 응답 켜기', attrs: ' id="away-on"' }) + '<span>부재 응답 켜기</span></div><div class="row g-3"><div class="col-md-6"><label class="form-label" for="away-from">시작</label><input type="date" class="form-control" id="away-from" value="2026-12-22"></div><div class="col-md-6"><label class="form-label" for="away-to">종료</label><input type="date" class="form-control" id="away-to" value="2026-12-24"></div><div class="col-12"><label class="form-label" for="away-msg">응답 문구</label><textarea class="form-control" id="away-msg" rows="3">' + esc(s.mail.awayMsg || '12월 24일까지 부재 중입니다. 급한 업무는 조유나 차장(내선 3107)에게 연락 바랍니다.') + '</textarea></div></div>';
    else if (tab === 'lang') body = '<h2 class="mb-4">언어</h2><p class="text-secondary">메뉴와 화면 제목의 언어를 바꿉니다(본문 샘플 데이터는 한국어 유지).</p><div class="d-flex flex-wrap gap-2">' + [['ko', '한국어'], ['en', 'English'], ['ja', '日本語'], ['zh-cn', '简体中文'], ['zh-tw', '繁體中文']].map(function (l) { return '<button type="button" class="btn' + (s.session.lang === l[0] ? ' btn-outline-primary active' : '') + '" data-action="lang" data-lang="' + l[0] + '" aria-pressed="' + (s.session.lang === l[0]) + '">' + l[1] + '</button>'; }).join('') + '</div>';
    else body = '<h2 class="mb-4">단말</h2><div class="table-responsive"><table class="table table-vcenter"><thead><tr><th>단말</th><th>등록일</th><th>최근 접속</th><th>상태</th></tr></thead><tbody><tr><td>휴대폰 (iOS)</td><td class="text-secondary">2026-03-04</td><td class="text-secondary">12월 8일 08:41</td><td><span class="status-text st-done">승인됨</span></td></tr><tr><td>업무 PC (Windows)</td><td class="text-secondary">2025-01-02</td><td class="text-secondary">12월 8일 08:30</td><td><span class="status-text st-done">승인됨</span></td></tr></tbody></table></div><p class="text-secondary">분실 시 관리자에게 원격 삭제를 요청하세요(정보보안팀 내선 5201).</p>';
    var html = App.page({ title: App.L('settings', '내 설정') },
      '<div class="card"><div class="row g-0"><div class="col-12 col-md-3 border-end" data-pane="side"><div class="card-body"><h2 class="subheader">내 설정</h2><nav aria-label="설정 메뉴" class="list-group list-group-transparent">' +
      STABS.map(function (t) { return '<a href="#/settings/' + t[0] + '" class="list-group-item list-group-item-action d-flex align-items-center' + (t[0] === tab ? ' active' : '') + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '><span class="bold-reserve" data-text="' + t[1] + '"><span>' + t[1] + '</span></span></a>'; }).join('') + '</nav><h2 class="subheader mt-4">도움</h2><nav class="list-group list-group-transparent" aria-label="도움"><a href="#/help" class="list-group-item list-group-item-action">도움말</a></nav></div></div>' +
      '<div class="col-12 col-md-9 d-flex flex-column"><div class="card-body">' + body + '</div><div class="card-footer bg-transparent mt-auto"><div class="btn-list justify-content-end"><a href="#/home" class="btn">취소</a><button type="button" class="btn btn-primary" data-action="set-save" data-tab="' + tab + '">저장</button></div></div></div></div></div>');
    return { html: html, nav: null, title: '내 설정' };
  });
  App.action('set-save', function (el) {
    var s = S();
    if (el.dataset.tab === 'away') { s.mail.outOfOffice = document.getElementById('away-on').checked; s.mail.awayMsg = document.getElementById('away-msg').value; App.save(); App.render(); return App.toast(s.mail.outOfOffice ? '부재 응답을 켰습니다. 메일 화면에 표시됩니다.' : '부재 응답을 껐습니다.'); }
    App.toast((el.dataset.what || '설정') + '을(를) 저장했습니다.');
  });

  // ── 시작 ──
  App.start({
    app: 'user', me: 'kim', home: '#/home',
    nav: [
      { key: 'home', label: '홈', icon: 'home', href: '#/home' },
      { key: 'approval', label: '전자결재', icon: 'file-certificate', href: '#/approval' },
      { key: 'drive', label: '문서관리', icon: 'folder', href: '#/drive' },
      { key: 'mail', label: '메일', icon: 'mail', href: '#/mail' },
      { key: 'messenger', label: '메신저', icon: 'message-circle', href: '#/messenger' },
      { key: 'calendar', label: '일정', icon: 'calendar', href: '#/calendar' },
      { key: 'booking', label: '자원예약', icon: 'door', href: '#/booking' },
      { key: 'board', label: '게시판', icon: 'speakerphone', href: '#/board' },
      { key: 'org', label: '조직도', icon: 'sitemap', href: '#/org' },
      { key: 'hr', label: '인사·급여', icon: 'report-money', href: '#/hr' },
      { key: 'ai', label: 'AI 도우미', icon: 'sparkles', href: '#/ai' }
    ]
  });
})(window);
