/* 메신저 PC 버전 — 휴대폰 앱과 같은 기록 한 벌(localStorage)을 읽고 쓴다. 대화 목록 · 대화 · 정보 패널. */
(function () {
  'use strict';
  var App = window.App, Calc = Moru.Calc, Fmt = Moru.Fmt, esc = Fmt.esc, Store = Moru.Store;
  var cur = null, filter = 'all', q = '', replyTo = null;
  function S() { return App.S; }
  function toast(msg) { var L = document.getElementById('layer'); L.innerHTML = '<div class="toast" role="status"><span>' + esc(msg) + '</span></div>'; setTimeout(function () { L.innerHTML = ''; }, 2500); }
  function appLinks(h) { return h.replace(/href="#\//g, 'href="index.html#/'); }

  function render(keepScroll) {
    var me = App.me(), rooms = Calc.roomsOf(S(), me.id);
    if (!cur || !rooms.some(function (r) { return r.id === cur; })) cur = null;
    var unread = Calc.unread(S(), me.id);
    var rail = '<nav class="rail" aria-label="메뉴"><div class="logo" aria-hidden="true">M</div>' +
      '<a href="pc.html" aria-current="page" aria-label="메신저' + (unread ? ', 안 읽음 ' + unread : '') + '">' + icon('chat') + (unread ? '<span class="badge">' + unread + '</span>' : '') + '</a>' +
      '<a href="index.html#/docs" aria-label="결재·문서함(휴대폰 앱 화면)">' + icon('approve') + '</a>' +
      '<span class="sp"></span><a href="index.html" aria-label="휴대폰 앱">' + icon('home') + '</a></nav>';
    var F = [['all', '전체'], ['project', '공사'], ['dm', '1:1'], ['group', '그룹'], ['dept', '부서']];
    var list = rooms.filter(function (r) { return filter === 'all' || r.kind === filter; }).map(function (r) { var ms = S().messages.filter(function (m) { return m.room === r.id; }); return { r: r, m: ms[ms.length - 1] }; })
      .filter(function (x) { return !q || App.roomName(x.r, me).indexOf(q) >= 0 || S().messages.some(function (m) { return m.room === x.r.id && (m.text || '').indexOf(q) >= 0; }); })
      .sort(function (a, b) { return (a.m ? a.m.at : '') < (b.m ? b.m.at : '') ? 1 : -1; });
    var co = S().companies.filter(function (c) { return c.id === me.companyId; })[0];
    var lst = '<section class="lst"><header><h1>메신저</h1><span style="font-size:13px;color:#555">' + esc(co.short + ' · ' + me.name) + '</span></header>' +
      '<div class="searchbar"><label class="sr" for="pc-q">대화 검색</label><input class="inp" id="pc-q" type="search" placeholder="대화방·메시지 검색" value="' + esc(q) + '"></div>' +
      '<div class="chips" style="padding-left:16px">' + F.map(function (x) { return '<button type="button" class="pill' + (filter === x[0] ? ' on' : '') + '" data-act="filter" data-v="' + x[0] + '" aria-pressed="' + (filter === x[0]) + '"><span>' + x[1] + '</span></button>'; }).join('') + '</div>' +
      '<div class="scroll">' + (list.length ? list.map(function (x) {
        var n = Calc.unreadIn(S(), me.id, x.r.id);
        return '<button type="button" class="row two' + (n ? ' unread' : '') + '" data-room="' + x.r.id + '" data-act="room"' + (cur === x.r.id ? ' aria-current="true"' : '') + '>' + (n ? '<span class="udot"></span>' : '') +
          '<span class="l1"><span class="t">' + esc(App.roomName(x.r, me)) + '</span><span class="tm">' + (x.m ? Fmt.when(x.m.at) : '') + '</span></span><span class="l2"><span class="s">' + esc(App.preview(x.m)) + '</span>' + (n ? '<span class="tag blue">' + n + '</span>' : '') + '</span></button>';
      }).join('') : '<div class="empty">검색 결과가 없습니다</div>') + '</div><div class="foot">시연용 프로토타입 · 샘플 데이터</div></section>';
    var conv, info = '';
    if (!cur) conv = '<section class="conv"><div class="empty-conv">왼쪽에서 대화방을 고르세요</div></section>';
    else {
      var rm = S().rooms.filter(function (r) { return r.id === cur; })[0], changed = false;
      S().messages.forEach(function (m) { if (m.room === rm.id && m.readBy.indexOf(me.id) < 0) { m.readBy.push(me.id); changed = true; } });
      if (changed) App.save();
      var msgs = S().messages.filter(function (m) { return m.room === rm.id; }), html = '', prev = null, day = null;
      msgs.forEach(function (m) { var d = m.at.slice(0, 10); if (d !== day) { html += '<p class="daysep">' + Fmt.date(d) + '</p>'; day = d; prev = null; } html += App.msgHtml(m, prev, rm, me); prev = m; });
      var rq = replyTo ? S().messages.filter(function (m) { return m.id === replyTo; })[0] : null;
      conv = '<section class="conv"><header><h2>' + esc(App.roomName(rm, me)) + (rm.kind !== 'dm' ? ' <span style="font-weight:400;color:#767676">' + rm.members.length + '</span>' : '') + '</h2>' + (rm.projectId ? '<a class="txtbtn accent" href="index.html#/project/' + rm.projectId + '" style="font-size:14px">공사 보기</a>' : '') + '</header>' +
        '<div class="scroll" id="pc-scroll"><div class="chat">' + appLinks(html) + '</div></div>' +
        '<div class="composer">' + (rq ? '<div class="reply-to">' + icon('reply', 18) + '<span>' + esc(App.uname(rq.from) || 'ERP') + '에게 답글: ' + esc((rq.text || (rq.card && rq.card.title) || '사진').slice(0, 40)) + '</span><button type="button" class="ibtn" data-act="reply-cancel" aria-label="답글 취소">' + icon('x', 20) + '</button></div>' : '') +
        '<div class="inrow"><label class="sr" for="pc-input">메시지</label><textarea id="pc-input" rows="2" placeholder="메시지를 입력하세요 (Enter 보내기, Shift+Enter 줄바꿈)"></textarea><button type="button" class="sendbtn" data-action="pc-send" aria-label="보내기"><i>' + icon('send', 20) + '</i></button></div>' +
        '<div class="tools" style="justify-content:flex-start;gap:4px"><button type="button" class="ibtn" data-act="file" aria-label="파일 첨부">' + icon('clip') + '</button><button type="button" class="ibtn" data-act="photo" aria-label="사진 첨부">' + icon('image') + '</button></div></div></section>';
      var photos = msgs.filter(function (m) { return m.type === 'photo'; }).slice(-6);
      var tasks = S().tasks.filter(function (k) { return k.room === rm.id; });
      info = '<aside class="info"><header>대화방 정보</header><div class="scroll"><div class="band">구성원 ' + rm.members.length + '</div>' + rm.members.map(function (u) { var us = Calc.user(S(), u), bl = S().blocked.indexOf(u) >= 0; return '<div class="mem">' + App.av(us, 32) + '<span style="flex:1;min-width:0"><b style="' + (bl ? 'color:#767676;text-decoration:line-through' : '') + '">' + esc(us.name + ' ' + us.title) + '</b><br><span>' + esc(us.role) + '</span></span>' + (bl ? App.statusTag('차단됨') : '') + '</div>'; }).join('') +
        '<div class="band">사진 ' + photos.length + '</div><div class="photogrid">' + photos.map(function (m) { return '<div><img src="' + App.img(m.img) + '" alt="' + esc(m.text || '') + '"></div>'; }).join('') + '</div>' +
        '<div class="band">업무 요청 ' + tasks.length + '</div>' + tasks.map(function (k) { return '<div class="row two" style="padding-left:20px"><span class="l1"><span class="t" style="font-size:15px">' + esc(k.title) + '</span>' + App.statusTag(Calc.taskState(k)) + '</span><span class="l2"><span class="m">' + esc(App.uname(k.to)) + ' · 기한 ' + Fmt.md(k.due) + '</span></span></div>'; }).join('') + '</div></aside>';
    }
    var y = document.getElementById('pc-scroll') ? document.getElementById('pc-scroll').scrollTop : 0;
    document.getElementById('pc').innerHTML = rail + lst + conv + info;
    // PC에서는 말풍선 메뉴 대신 '답글'로 동작
    document.querySelectorAll('#pc [data-action=msg-menu]').forEach(function (b) { b.setAttribute('data-act', 'reply'); b.removeAttribute('data-action'); b.setAttribute('aria-label', '이 메시지에 답글'); });
    document.querySelectorAll('#pc [data-action=task-open]').forEach(function (b) { b.setAttribute('data-act', 'task-next'); b.removeAttribute('data-action'); b.textContent = '다음 상태로'; });
    document.querySelectorAll('#pc [data-action=open-file], #pc [data-action=resend]').forEach(function (b) { b.setAttribute('data-act', b.getAttribute('data-action')); b.removeAttribute('data-action'); });
    var sc = document.getElementById('pc-scroll'); if (sc) sc.scrollTop = keepScroll ? y : sc.scrollHeight;
    var ta = document.getElementById('pc-input');
    if (ta) ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
    var qi = document.getElementById('pc-q'); qi.addEventListener('keydown', function (e) { if (e.key === 'Enter') { q = qi.value.trim(); render(); document.getElementById('pc-q').focus(); } });
  }
  function send() {
    var ta = document.getElementById('pc-input'), t = ta.value.trim(); if (!t) { ta.focus(); return; }
    var m = App.postMessage(cur, { type: 'text', text: t, replyTo: replyTo }); replyTo = null; App.save(); render();
    if (m.status === 'failed') toast('연결이 끊겨 보내지 못했습니다. 다시 보내기를 누르세요');
    document.getElementById('pc-input').focus();
  }
  var A = {
    room: function (el) { cur = el.getAttribute('data-room'); replyTo = null; render(); },
    filter: function (el) { filter = el.getAttribute('data-v'); render(); },
    reply: function (el) { replyTo = el.getAttribute('data-id'); render(true); document.getElementById('pc-input').focus(); },
    'reply-cancel': function () { replyTo = null; render(true); },
    'task-next': function (el) { var k = S().tasks.filter(function (t) { return t.id === el.getAttribute('data-id'); })[0]; k.status = k.status === '요청' ? '진행' : '완료'; App.save(); render(true); toast('업무 요청 상태: ' + k.status); },
    'open-file': function (el) { toast(el.getAttribute('data-name') + ' 파일을 내려받았습니다'); },
    resend: function (el) { var m = S().messages.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; m.status = 'sent'; App.save(); render(true); toast('다시 보냈습니다'); },
    file: function () { App.postMessage(cur, { type: 'file', file: { name: '3층 천장도_수정본.pdf', size: '1.9MB' } }); App.save(); render(); toast('파일을 보냈습니다'); },
    photo: function () { var rm = S().rooms.filter(function (r) { return r.id === cur; })[0]; var p = S().photos.filter(function (x) { return x.projectId === rm.projectId; })[0] || S().photos.filter(function (x) { return Calc.project(S(), x.projectId).companyId === App.co(); })[0]; App.postMessage(cur, { type: 'photo', img: p.img, text: p.title }); App.save(); render(); toast('사진을 보냈습니다'); }
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-action=pc-send]'); if (a) { e.preventDefault(); send(); return; }
    var el = e.target.closest('[data-act]'); if (el && A[el.getAttribute('data-act')]) { e.preventDefault(); A[el.getAttribute('data-act')](el); }
  });
  document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-act]')) { e.preventDefault(); e.target.click(); } });
  addEventListener('storage', function (e) { if (e.key === Store.key) { App.S = Store.load(); render(true); } });
  if (window.DemoKit) DemoKit.reset({ onReset: function () { Store.reset(); location.reload(); } });
  render();
})();
