/* 설정(하위 화면) · 알림 · 설계관리자 상세 · 검토 요청 · 로그인 · 검색 */
(function (root) {
  'use strict';
  var App = root.App, Calc = Moru.Calc, Fmt = Moru.Fmt, esc = Fmt.esc, A = App.actions;
  var VERSION = function () { return App.S.appVersion || '1.0.0'; };

  /* ---------- 설정 ---------- */
  App.route(/^\/settings$/, function () {
    var me = App.me(), co = App.S.companies.filter(function (c) { return c.id === me.companyId; })[0], mode = Calc.modes.filter(function (m) { return m.id === App.S.session.mode; })[0];
    function row(href, ic, t, val, act) { return (act ? '<button type="button" class="row one" data-row="setting" data-action="' + act + '">' : '<a class="row one" data-row="setting" href="' + href + '">') + icon(ic) + '<span class="t">' + t + '</span>' + (val ? '<span class="val">' + val + '</span>' : '') + icon('right', 20, 'chev') + (act ? '</button>' : '</a>'); }
    var body = '<div class="acct">' + App.av(me, 40) + '<div style="flex:1;min-width:0"><div class="nm">' + esc(me.name + ' ' + me.title) + '</div><div class="sb">' + esc(co.name + ' · ' + mode.name) + '</div></div></div>' +
      row('#/settings/notify', 'bell', '알림', App.S.settings.push ? '켜짐' : '꺼짐') +
      row('', 'switch', '회사·계정 전환', esc(co.short), 'switch-mode') +
      row('#/settings/members', 'users', '구성원 관리', App.S.blocked.length ? '차단 ' + App.S.blocked.length : '') +
      row('#/settings/pc', 'monitor', 'PC 버전') +
      row('#/settings/network', 'wifi', '네트워크 진단', App.S.settings.offlineTest ? '끊김 시험 중' : '정상') +
      row('#/settings/archive', 'archive', '대화 보관') +
      row('#/settings/about', 'info', '앱 정보', VERSION() === '1.0.0' ? '새 버전 있음' : VERSION()) +
      row('#/settings/privacy', 'shield', '개인정보 처리방침') +
      row('', 'logout', '로그아웃', '', 'logout') +
      row('', 'trash', '계정 삭제', '', 'delete-account') +
      '<div class="foot">모루워크 ' + VERSION() + ' · 시연용 프로토타입 · 샘플 데이터</div>';
    return { bar: App.bar({ title: '설정' }), body: body, tab: 'settings', title: '설정' };
  });
  function sub(title, body, extra) { return Object.assign({ bar: App.bar({ left: 'back', title: title, fallback: '#/settings', line: true, right: '' }), body: body, tab: 'settings', title: title }, extra || {}); }
  function toggleRow(id, label, desc, on) { return '<div class="frow" style="min-height:64px"><span style="flex:1;min-width:0"><label for="' + id + '" style="display:block;font-size:16px;color:#222;font-weight:500">' + label + '</label>' + (desc ? '<span style="display:block;font-size:13px;color:#767676;line-height:18px">' + desc + '</span>' : '') + '</span><span class="toggle"><input type="checkbox" role="switch" id="' + id + '" data-setting="' + id.replace('set-', '') + '"' + (on ? ' checked' : '') + '><i></i></span></div>'; }
  App.route(/^\/settings\/notify$/, function () {
    var s = App.S.settings;
    return sub('알림', toggleRow('set-push', '푸시 알림', '앱을 닫아도 휴대폰 알림으로 받습니다', s.push) + toggleRow('set-pushDocs', '결재 알림', '승인 요청·승인 완료·반려', s.pushDocs) + toggleRow('set-pushMsgs', '메시지 알림', '공사방·1:1·멘션', s.pushMsgs) +
      '<div style="padding:16px 20px 16px 24px"><button type="button" class="btn secondary wide" data-action="test-push">시험 알림 보내기</button></div>');
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t.matches || !t.matches('[data-setting]')) return;
    App.S.settings[t.getAttribute('data-setting')] = t.checked; App.save();
    App.toast((t.checked ? '켰습니다 · ' : '껐습니다 · ') + t.closest('.frow').querySelector('label').textContent);
  });
  A['test-push'] = function () { if (!App.S.settings.push) { App.toast('푸시 알림이 꺼져 있습니다'); return; } App.banner('판교 테크원 오피스 3층 리모델링', '최윤서: 실행조정 품의 확인했습니다.', '시험 알림'); };
  App.route(/^\/settings\/members$/, function () {
    var me = App.me(), us = App.S.users.filter(function (u) { return u.companyId === me.companyId; });
    return sub('구성원 관리', '<div class="band">' + esc(App.S.companies.filter(function (c) { return c.id === me.companyId; })[0].name) + ' · ' + us.length + '명</div>' + us.map(function (u) {
      var bl = App.S.blocked.indexOf(u.id) >= 0;
      return '<button type="button" class="row two avatar" data-action="member" data-id="' + u.id + '" style="height:72px">' + App.av(u, 40) + '<span class="l1"><span class="t" style="' + (bl ? 'color:#767676;text-decoration:line-through' : '') + '">' + esc(u.name + ' ' + u.title) + '</span>' + (bl ? App.statusTag('차단됨') : u.id === me.id ? '<span class="tag">나</span>' : '') + '</span><span class="l2"><span class="m">' + esc(u.role) + ' · ' + esc((App.S.depts.filter(function (d) { return d.id === u.deptId; })[0] || {}).name || '') + '</span></span></button>';
    }).join(''));
  });
  A.member = function (el) {
    var u = Calc.user(App.S, el.getAttribute('data-id')), me = App.me(), bl = App.S.blocked.indexOf(u.id) >= 0;
    if (u.id === me.id) { App.toast('본인 계정은 설정 › 계정 삭제에서 처리합니다'); return; }
    App.sheet(u.name + ' ' + u.title, '<div class="field"><div class="hint">' + (bl ? '차단을 풀면 다시 로그인하고 대화방에 참여할 수 있습니다.' : '퇴사 처리하면 로그인할 수 없고 모든 대화방에서 \'차단됨\'으로 표시됩니다. 지난 대화 기록은 회사 서버에 남습니다.') + '</div></div>',
      '<button type="button" class="btn secondary" data-action="close-sheet">취소</button><button type="button" class="btn ' + (bl ? 'primary' : 'danger') + '" style="flex:1" data-action="block-toggle" data-id="' + u.id + '">' + (bl ? '차단 해제' : '퇴사 처리·차단') + '</button>');
  };
  A['block-toggle'] = function (el) {
    var id = el.getAttribute('data-id'), i = App.S.blocked.indexOf(id);
    if (i >= 0) App.S.blocked.splice(i, 1); else App.S.blocked.push(id);
    App.save(); App.closeSheet(); App.render(true); App.toast(i >= 0 ? '차단을 해제했습니다' : App.ufull(id) + ' · 퇴사 처리했습니다(로그인 차단)');
  };
  App.route(/^\/settings\/pc$/, function () {
    return sub('PC 버전', '<div class="prose">사무실 PC 브라우저에서 같은 계정으로 로그인하면 휴대폰과 같은 대화방·업무 요청을 이어서 볼 수 있습니다. 보낸 메시지와 읽음 표시는 두 기기에 함께 반영됩니다.</div>' +
      '<div class="kv"><span>접속 주소</span><b>work.moru.example/pc</b></div><div class="kv"><span>지원 브라우저</span><b>Chrome · Edge · Safari 최신</b></div>' +
      '<div style="padding:16px 20px 16px 24px"><a class="btn primary wide" href="pc.html" target="_blank" rel="noopener">PC에서 열기</a></div>');
  });
  App.route(/^\/settings\/network$/, function () {
    var failed = App.S.messages.filter(function (m) { return m.status === 'failed'; }).length + App.S.logs.filter(function (g) { return g.status === '전송 대기'; }).length;
    return sub('네트워크 진단', '<div class="kv"><span>현재 연결</span><b>' + (App.S.settings.offlineTest ? '끊김(시험)' : 'Wi-Fi · 정상') + '</b></div><div class="kv"><span>ERP 응답</span><b>' + (App.S.settings.offlineTest ? '응답 없음' : '0.42초') + '</b></div><div class="kv"><span>보내기 대기</span><b>' + failed + '건</b></div>' +
      toggleRow('set-offlineTest', '연결 끊김 시험', '켜면 메시지는 \'전송 실패\', 일지는 \'임시 저장\'으로 처리됩니다', App.S.settings.offlineTest) +
      '<div class="band">오류 기록 ' + App.S.errors.length + '</div>' + App.S.errors.map(function (e) { return '<div class="row two"><span class="l1"><span class="t" style="font-size:15px">' + esc(e.text) + '</span></span><span class="l2"><span class="m tnum">' + Fmt.dateTime(e.at) + '</span></span></div>'; }).join('') +
      '<div style="padding:16px 20px 16px 24px"><button type="button" class="btn secondary wide" data-action="send-errors">오류 기록 보내기</button></div>');
  });
  A['send-errors'] = function () { App.toast('오류 기록 ' + App.S.errors.length + '건을 관리자에게 보냈습니다'); };
  App.route(/^\/settings\/archive$/, function () {
    var me = App.me(), co = App.S.companies.filter(function (c) { return c.id === me.companyId; })[0];
    var rooms = Calc.roomsOf(App.S, me.id), msgs = App.S.messages.filter(function (m) { return rooms.some(function (r) { return r.id === m.room; }); });
    return sub('대화 보관', '<div class="prose">대화·사진·파일은 ' + esc(co.name) + ' 전용 공간에 보관됩니다. 다른 고객사와 데이터가 섞이지 않으며, 다른 회사 계정으로 바꾸면 그 회사의 대화만 보입니다.</div>' +
      '<div class="kv"><span>보관 위치</span><b>회사 서버(고객사별 분리)</b></div><div class="kv"><span>보관 기간</span><b>퇴사 후에도 회사 정책에 따름</b></div><div class="kv"><span>내 대화방</span><b>' + rooms.length + '개</b></div><div class="kv"><span>메시지</span><b>' + Fmt.num(msgs.length) + '건</b></div>' +
      '<div style="padding:16px 20px 16px 24px"><button type="button" class="btn secondary wide" data-action="export-chat">대화 내보내기(관리자 승인)</button></div>');
  });
  A['export-chat'] = function () { App.toast('관리자에게 대화 내보내기 승인을 요청했습니다'); };
  App.route(/^\/settings\/about$/, function () {
    var v = VERSION();
    return sub('앱 정보', '<div class="kv"><span>현재 버전</span><b>' + v + '</b></div>' + (v === '1.0.0' ? '<div class="row two" style="height:auto;padding-top:14px;padding-bottom:14px"><span class="l1"><span class="t">새 버전 1.0.1이 있습니다</span>' + App.statusTag('대기') + '</span><span class="l2"><span class="s" style="white-space:normal">현장일지 사진 첨부 속도 개선, 느린 망에서 다시 보내기 안정화</span></span><button type="button" class="btn primary" style="margin-top:12px;width:100%" data-action="update-app">지금 업데이트</button></div>' : '<div class="kv"><span>업데이트</span><b>최신 버전입니다</b></div>') +
      '<a class="row one" href="#/settings/privacy">' + icon('shield') + '<span class="t">개인정보 처리방침</span>' + icon('right', 20, 'chev') + '</a>');
  });
  A['update-app'] = function (el) { el.disabled = true; el.textContent = '설치 중…'; setTimeout(function () { App.S.appVersion = '1.0.1'; App.save(); App.render(true); App.toast('1.0.1로 업데이트했습니다'); }, 700); };
  App.route(/^\/settings\/privacy$/, function () {
    return sub('개인정보 처리방침', '<div class="prose">1. 수집 항목: 이름, 연락처, 소속, 직책, 출퇴근 시각(근로자 QR), 대화 기록·첨부 파일.\n2. 이용 목적: 업무 메신저 제공, 결재·현장일지 등 ERP 업무 처리, 출역·공수 집계.\n3. 보관: 고객사별로 분리된 회사 서버에 보관하며, 계정 삭제 시 로그인 정보는 지우고 업무 기록은 회사 정책에 따라 보관합니다.\n4. 제3자 제공: 없음(법령에 따른 경우 제외).\n5. 문의: 각 고객사 관리자.</div>');
  });
  A.logout = function () {
    App.sheet('로그아웃', '<div class="field"><div class="hint">로그아웃하면 이 기기의 로그인 유지가 꺼집니다.</div></div>', '<button type="button" class="btn secondary" data-action="close-sheet">취소</button><button type="button" class="btn primary" data-action="logout-confirm">로그아웃</button>');
  };
  A['logout-confirm'] = function () { App.S.session.loggedIn = false; App.S.session.keep = false; App.save(); App.closeSheet(); location.hash = '#/login'; };
  A['delete-account'] = function () {
    App.sheet('계정 삭제', '<div class="field"><div class="hint" style="font-size:15px;color:#222;line-height:22px">계정을 삭제하면 대화 기록은 회사 서버에 남고 로그인할 수 없습니다.</div><label class="check" style="margin-top:8px"><input type="checkbox" id="del-ok">위 내용을 확인했습니다</label><div class="errmsg" id="del-err"></div></div>',
      '<button type="button" class="btn secondary" data-action="close-sheet">취소</button><button type="button" class="btn danger" style="flex:1" data-action="delete-confirm">계정 삭제</button>');
  };
  A['delete-confirm'] = function () {
    if (!document.getElementById('del-ok').checked) { document.getElementById('del-err').innerHTML = icon('alert', 16) + '확인란을 선택하세요'; document.getElementById('del-ok').onchange = function () { document.getElementById('del-err').innerHTML = ''; }; return; }
    App.S.session.loggedIn = false; App.S.session.keep = false; var uid = App.me().id; App.S.deleted = (App.S.deleted || []).concat([uid]); App.save(); App.closeSheet(); location.hash = '#/login'; setTimeout(function () { App.toast('계정을 삭제했습니다'); }, 50);
  };

  /* ---------- 알림 ---------- */
  function notifSub(n) {
    var c = n.sched && App.S.schedules.filter(function (x) { return x.id === n.sched; })[0];
    return c ? Fmt.relDay(c.date) + ' ' + c.time + ' ~ ' + c.end + ' · ' + c.place : n.sub;
  }
  App.route(/^\/notifications$/, function () {
    var me = App.me(), list = App.S.notifications.filter(function (n) { return n.to === me.id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var ICON = { doc: 'approve', msg: 'chat', erp: 'refresh', sched: 'calendar', task: 'task' };
    var body = list.length ? list.map(function (n) {
      var acts = '';
      if (n.action === 'rsvp') acts = '<div class="pill-row" style="padding:0;margin-top:4px">' + ['수락', '미정', '거절'].map(function (v) { return '<button type="button" class="pill' + (n.rsvp === v ? ' on' : '') + '" data-action="rsvp" data-id="' + n.id + '" data-v="' + v + '" aria-pressed="' + (n.rsvp === v) + '"><span>' + v + '</span></button>'; }).join('') + '</div>';
      return '<div class="stream">' + (n.read ? '' : '<span class="udot"></span>') + '<span class="circ">' + icon(ICON[n.kind] || 'bell', 22) + '</span><div class="body"><div class="hd"><b style="' + (n.read ? 'font-weight:500;color:#222' : '') + '">' + esc(n.who ? App.uname(n.who) : 'ERP 알림') + '</b><span class="tm">' + Fmt.when(n.at) + '</span></div>' +
        '<a href="' + n.link + '" data-action="notif-open" data-id="' + n.id + '" style="display:block;min-height:44px"><span class="sub" style="display:block;font-weight:600;color:#111">' + esc(n.title) + '</span><span class="sub" style="display:block;font-size:14px">' + esc(notifSub(n)) + '</span></a><div class="meta">' + esc(n.body) + '</div>' + acts + '</div></div>';
    }).join('') : '<div class="empty">알림이 없습니다</div>';
    return { bar: App.bar({ left: 'back', title: '알림', fallback: '#/', line: true, right: '<button type="button" class="txtbtn" data-action="notif-all" style="font-size:15px">모두 읽음</button>' }), body: body, tab: 'home', title: '알림' };
  });
  A['notif-open'] = function (el) { var n = App.S.notifications.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; n.read = true; App.save(); location.hash = el.getAttribute('href'); };
  A['notif-all'] = function () { var me = App.me(); App.S.notifications.forEach(function (n) { if (n.to === me.id) n.read = true; }); App.save(); App.render(true); App.toast('모두 읽음으로 표시했습니다'); };
  A.rsvp = function (el) { var n = App.S.notifications.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; n.rsvp = el.getAttribute('data-v'); n.read = true; App.save(); App.render(true); App.toast('일정 응답: ' + n.rsvp); };

  /* ---------- 설계관리자 ---------- */
  App.route(/^\/design\/([\w-]+)$/, function (r, m) {
    var d = App.S.designs.filter(function (x) { return x.id === m[1]; })[0];
    if (!d || Calc.project(App.S, d.projectId).companyId !== App.co()) return { bar: App.bar({ left: 'back', title: '설계', fallback: '#/', right: '' }), body: '<div class="empty">볼 수 없는 설계입니다</div>', noTabbar: true };
    var tab = r.q.get('tab') || 'drawings', body = '';
    var pr = Calc.designProgress(d);
    var head = '<div class="summary"><span class="l1"><span class="t">' + esc(d.title) + '</span><span class="tm" style="font-size:13px;color:#767676">마감 ' + Fmt.md(d.due) + '</span></span><span class="prog-line" style="margin-top:12px;display:flex"><span class="bar" style="flex:1"><i style="width:' + pr + '%"></i></span><b>' + Math.round(pr) + '%</b></span><span class="m" style="display:block">도면 ' + d.drawings.length + '장 · 완료 ' + d.drawings.filter(function (x) { return x.status === '완료'; }).length + ' · 협력 ' + esc(App.ufull(d.partner)) + '</span></div>';
    if (tab === 'drawings') body = d.drawings.map(function (x) { return '<button type="button" class="row file" data-row="file" data-action="view-photo" data-img="design-plan-sketch" data-title="' + esc(x.name) + '"><img class="thumb" src="' + App.img('design-plan-sketch') + '" alt=""><span class="l1"><span class="t">' + esc(x.name) + '.pdf</span>' + App.statusTag(x.status) + '</span><span class="l2"><span class="m">' + esc(App.uname(d.owner)) + ' · ' + esc(Calc.project(App.S, d.projectId).short) + '</span></span></button>'; }).join('');
    else if (tab === 'changes') body = App.S.designChanges.filter(function (x) { return x.designId === d.id; }).map(function (x) { return '<a class="row task" href="#/doc/' + x.docId + '"><span class="l1"><span class="t">' + esc(x.title) + '</span><span class="tm">' + Fmt.when(x.at) + '</span></span><span class="l2">' + App.statusTag(x.status) + '<span class="s">관련 문서 ' + x.docId + '</span></span><span class="l3"><span class="m">' + esc(App.ufull(x.by)) + '</span></span></a>'; }).join('') || '<div class="empty">설계변경이 없습니다</div>';
    else if (tab === 'reviews') body = App.S.reviews.filter(function (x) { return x.designId === d.id; }).map(function (x) { return '<a class="row task' + (x.status === '검토 요청' ? ' unread' : '') + '" href="#/review/' + x.id + '">' + (x.status === '검토 요청' ? '<span class="udot"></span>' : '') + '<span class="l1"><span class="t">' + esc(x.title) + '</span><span class="tm">' + Fmt.when(x.at) + '</span></span><span class="l2">' + App.statusTag(x.status) + '<span class="s">' + esc(x.drawing) + '</span></span><span class="l3"><span class="m">' + esc(App.ufull(x.from)) + ' · 기한 ' + (x.due === Fmt.todayKey() ? '오늘' : Fmt.md(x.due)) + '</span></span></a>'; }).join('') || '<div class="empty">검토 요청이 없습니다</div>';
    else body = d.materials.map(function (x) { return '<button type="button" class="row file" data-row="file" data-action="view-photo" data-img="' + x.img + '" data-title="' + esc(x.name) + '"><img class="thumb" src="' + App.img(x.img) + '" alt=""><span class="l1"><span class="t">' + esc(x.name) + '</span><span class="tm">' + Fmt.when(x.at) + '</span></span><span class="l2"><span class="m">설계자료 · ' + esc(App.uname(d.owner)) + '</span></span></button>'; }).join('');
    var rv = App.S.reviews.filter(function (x) { return x.designId === d.id && x.status === '검토 요청'; }).length;
    return { bar: App.bar({ left: 'back', title: '설계 · ' + Calc.project(App.S, d.projectId).short, fallback: '#/', right: '' }) + App.tabs([['drawings', '도면'], ['changes', '설계변경'], ['reviews', '검토 요청', rv || null], ['materials', '설계자료']], tab, '#/design/' + d.id + '?tab='), body: head + body, tab: 'home', title: d.title };
  });
  App.route(/^\/review\/(\w+)$/, function (r, m) {
    var x = App.S.reviews.filter(function (y) { return y.id === m[1]; })[0], d = App.S.designs.filter(function (y) { return y.id === x.designId; })[0];
    var body = '<div class="dhead"><div class="k"><span>검토 요청</span>' + App.statusTag(x.status) + '</div><h2>' + esc(x.title) + '</h2><div class="m">' + esc(App.ufull(x.from)) + ' · ' + Fmt.dateTime(x.at) + ' · 기한 ' + Fmt.date(x.due) + '</div></div>' +
      '<img src="' + App.img('design-plan-sketch') + '" alt="' + esc(x.drawing) + ' 도면" style="display:block;width:100%;aspect-ratio:4/3;object-fit:cover">' +
      '<div class="kv"><span>도면</span><b>' + esc(x.drawing) + '</b></div><div class="kv"><span>설계</span><b>' + esc(d.title) + '</b></div>' +
      (x.status === '검토 요청' ? '<div class="field" style="padding-bottom:16px"><label for="rv-comment">검토 의견</label><textarea class="ta" id="rv-comment" placeholder="예: 점검구 위치 2곳 조정 후 확정"></textarea><div class="errmsg" id="rv-err"></div></div><div class="cta"><button type="button" class="btn primary" data-action="review-done" data-id="' + x.id + '">검토 완료</button></div>' : '<div class="band left"><span>검토 의견</span></div><div class="prose">' + esc(x.comment) + '</div>');
    return { bar: App.bar({ left: 'back', title: '검토 요청', fallback: '#/design/' + d.id + '?tab=reviews', line: true, right: '' }), body: body, noTabbar: true, title: x.title };
  });
  A['review-done'] = function (el) {
    var x = App.S.reviews.filter(function (y) { return y.id === el.getAttribute('data-id'); })[0], t = document.getElementById('rv-comment');
    if (!t.value.trim()) { t.classList.add('err'); document.getElementById('rv-err').innerHTML = icon('alert', 16) + '검토 의견을 입력하세요'; t.oninput = function () { t.classList.remove('err'); document.getElementById('rv-err').innerHTML = ''; }; t.focus(); return; }
    x.status = '검토 완료'; x.comment = t.value.trim(); x.doneAt = Fmt.nowIso();
    var d = App.S.designs.filter(function (y) { return y.id === x.designId; })[0], dw = d.drawings.filter(function (y) { return y.name === x.drawing; })[0];
    if (dw && (dw.status === '검토 중' || dw.status === '수정 중')) dw.status = dw.status === '검토 중' ? '완료' : dw.status;
    App.notify(x.from, { kind: 'task', who: App.me().id, title: x.title, sub: '검토 완료', body: x.comment, link: '#/review/' + x.id });
    App.save(); App.render(true); App.toast('검토 완료 · 설계 진행률 ' + Math.round(Calc.designProgress(d)) + '%');
  };

  /* ---------- 로그인 ---------- */
  App.route(/^\/login$/, function () {
    var last = App.S.session;
    var body = '<div class="login"><div class="brand"><i>M</i>모루워크</div><p>공사관리 ERP 업무 메신저</p>' +
      '<div class="field"><label for="lg-company">회사 코드</label><input class="inp" id="lg-company" value="' + (last.companyId === 'c2' ? 'hanbit' : 'solmaru') + '" autocomplete="organization"></div>' +
      '<div class="field"><label for="lg-id">아이디</label><input class="inp" id="lg-id" value="' + (last.companyId === 'c2' ? 'smlee' : 'jwpark') + '" autocomplete="username"></div>' +
      '<div class="field"><label for="lg-pw">비밀번호</label><input class="inp" id="lg-pw" type="password" value="moru-demo" autocomplete="current-password"><div class="errmsg" id="lg-err" aria-live="polite"></div></div>' +
      '<label class="check"><input type="checkbox" id="lg-keep" checked>로그인 유지</label>' +
      '<button type="button" class="btn primary wide" style="margin-top:12px" data-action="login">로그인</button>' +
      '<button type="button" class="btn secondary wide" style="margin-top:8px" data-action="bio-login">' + icon('finger', 22) + '생체 인증으로 로그인</button>' +
      '<div id="bio-box"></div><div class="foot" style="padding-left:0;padding-right:0">시연용 프로토타입 · 샘플 데이터</div></div>';
    return { bar: '', body: body, noTabbar: true, title: '로그인' };
  });
  function loginBlock(u) {
    if (u && (App.S.deleted || []).indexOf(u.id) >= 0) return '삭제된 계정입니다. 같은 아이디로 로그인할 수 없습니다';
    if (u && App.S.blocked.indexOf(u.id) >= 0) return '퇴사 처리된 계정입니다. 관리자에게 문의하세요';
    return '';
  }
  function doLogin(company, keep, u) {
    var c = App.S.companies.filter(function (x) { return x.code === company; })[0], map = Calc.modeUser[c.id], mode = 'site';
    if (u) Object.keys(map).forEach(function (k) { if (map[k] === u.id && mode === 'site' && map.site !== u.id) mode = k; });
    App.S.session = { loggedIn: true, keep: keep, companyId: c.id, mode: mode }; App.save();
    location.hash = '#/'; setTimeout(function () { App.toast(c.name + ' · ' + App.me().name + ' ' + App.me().title + '님 환영합니다'); }, 30);
  }
  A.login = function () {
    var code = document.getElementById('lg-company').value.trim().toLowerCase(), id = document.getElementById('lg-id').value.trim(), pw = document.getElementById('lg-pw').value;
    var c = App.S.companies.filter(function (x) { return x.code === code; })[0], err = document.getElementById('lg-err');
    if (!c) { err.innerHTML = icon('alert', 16) + '회사 코드를 확인하세요'; return; }
    if (!id || !pw) { err.innerHTML = icon('alert', 16) + '아이디와 비밀번호를 입력하세요'; return; }
    var u = App.S.users.filter(function (x) { return x.companyId === c.id && x.login === id; })[0];
    if (!u) { err.innerHTML = icon('alert', 16) + '아이디 또는 비밀번호를 확인하세요'; return; }
    var why = loginBlock(u); if (why) { err.innerHTML = icon('alert', 16) + why; return; }
    doLogin(code, document.getElementById('lg-keep').checked, u);
  };
  A['bio-login'] = function () {
    if (!App.S.settings.bio) { App.toast('생체 인증이 꺼져 있습니다'); return; }
    var code = document.getElementById('lg-company').value.trim().toLowerCase() === 'hanbit' ? 'hanbit' : 'solmaru', cc = App.S.companies.filter(function (x) { return x.code === code; })[0];
    var u = App.S.users.filter(function (x) { return x.companyId === cc.id && x.login === document.getElementById('lg-id').value.trim(); })[0] || Calc.user(App.S, Calc.modeUser[cc.id].site);
    var why = loginBlock(u); if (why) { document.getElementById('lg-err').innerHTML = icon('alert', 16) + why; return; }
    var box = document.getElementById('bio-box'); box.innerHTML = '<div class="bio-ok" role="status">' + icon('finger', 40) + '<span>지문 확인 중…</span></div>';
    setTimeout(function () { box.innerHTML = '<div class="bio-ok" role="status">' + icon('check', 40) + '<span>인증되었습니다</span></div>'; }, 500);
    setTimeout(function () { doLogin(code, true, u); }, 900);
  };

  /* ---------- 검색 ---------- */
  App.route(/^\/search$/, function (r) {
    var me = App.me(), q = (r.q.get('q') || '').trim(), res = '';
    if (q) {
      var rooms = Calc.roomsOf(App.S, me.id);
      var msgs = App.S.messages.filter(function (m) { return rooms.some(function (x) { return x.id === m.room; }) && ((m.text || '') + (m.card ? m.card.title + m.card.meta : '') + (m.file ? m.file.name : '')).indexOf(q) >= 0; }).slice(-20).reverse();
      var docs = App.S.docs.filter(function (d) { return Calc.user(App.S, d.drafter).companyId === me.companyId && (d.title + d.kind).indexOf(q) >= 0; });
      var ps = Calc.projectsOf(App.S, me.companyId).filter(function (p) { return p.name.indexOf(q) >= 0; });
      var us = App.S.users.filter(function (u) { return u.companyId === me.companyId && (u.name + u.role).indexOf(q) >= 0; });
      if (ps.length) res += '<div class="band">공사 ' + ps.length + '</div>' + ps.map(function (p) { return '<a class="row one" href="#/project/' + p.id + '">' + icon('building') + '<span class="t">' + esc(p.name) + '</span>' + icon('right', 20, 'chev') + '</a>'; }).join('');
      if (docs.length) res += '<div class="band">문서 ' + docs.length + '</div>' + docs.map(function (d) { return '<a class="row two" href="#/doc/' + d.id + '"><span class="l1"><span class="t">' + esc(d.title) + '</span><span class="tm">' + Fmt.when(d.at) + '</span></span><span class="l2"><span class="s">' + esc(d.kind) + '</span>' + App.statusTag(d.status) + '</span></a>'; }).join('');
      if (msgs.length) res += '<div class="band">대화 ' + msgs.length + '</div>' + msgs.map(function (m) { var rm = App.S.rooms.filter(function (x) { return x.id === m.room; })[0]; return '<a class="row two" href="#/room/' + rm.id + '?m=' + m.id + '"><span class="l1"><span class="t">' + esc(App.roomName(rm, me)) + '</span><span class="tm">' + Fmt.when(m.at) + '</span></span><span class="l2"><span class="s">' + esc(App.preview(m)) + '</span></span></a>'; }).join('');
      if (us.length) res += '<div class="band">사람 ' + us.length + '</div>' + us.map(function (u) { return '<div class="row one">' + App.av(u, 32) + '<span class="t">' + esc(u.name + ' ' + u.title) + '</span><span class="val">' + esc(u.role) + '</span></div>'; }).join('');
      if (!res) res = '<div class="empty">검색 결과가 없습니다<br>\'' + esc(q) + '\'</div>';
    } else res = '<div class="band">최근 검색어</div>' + ['석고보드', '실행조정', '천장'].map(function (w) { return '<a class="row one" href="#/search?q=' + encodeURIComponent(w) + '">' + icon('clock') + '<span class="t">' + w + '</span></a>'; }).join('');
    return { bar: App.bar({ left: 'back', title: '검색', fallback: '#/', right: '' }) + '<div class="searchbar"><label class="sr" for="g-q">검색어</label><input class="inp" id="g-q" type="search" placeholder="공사·문서·대화·사람 검색" value="' + esc(q) + '" enterkeyhint="search"><button type="button" class="txtbtn accent" data-action="g-search">검색</button></div>',
      body: res, tab: 'home', title: '검색', after: function () { var i = document.getElementById('g-q'); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') A['g-search'](); }); if (!q) i.focus(); } };
  });
  A['g-search'] = function () { location.hash = '#/search?q=' + encodeURIComponent(document.getElementById('g-q').value.trim()); };
})(window);
