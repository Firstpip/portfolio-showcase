/* 메신저(대화 · 업무 요청) · 대화방 · 업무 요청 · 전달 · 업무 메시지 */
(function (root) {
  'use strict';
  var App = root.App, Calc = Moru.Calc, Fmt = Moru.Fmt, esc = Fmt.esc, A = App.actions;

  App.roomName = function (rm, me) {
    if (rm.kind === 'dm') { var o = rm.members.filter(function (u) { return u !== me.id; })[0]; return App.ufull(o); }
    return rm.name;
  };
  function lastMsg(rm) { var ms = App.S.messages.filter(function (m) { return m.room === rm.id; }); return ms[ms.length - 1]; }
  function preview(m) {
    if (!m) return '';
    if (m.type === 'card') return '[' + m.card.kind + '] ' + m.card.title;
    if (m.type === 'task') { var k = App.S.tasks.filter(function (t) { return t.id === m.taskId; })[0]; return '[업무 요청] ' + (k ? k.title : ''); }
    if (m.type === 'photo') return (m.from !== 'erp' ? App.uname(m.from) + ': ' : '') + '사진' + (m.text ? ' · ' + m.text : '');
    if (m.type === 'file') return App.uname(m.from) + ': 파일 · ' + m.file.name;
    return App.uname(m.from) + ': ' + (m.text || '');
  }
  App.preview = preview;
  function band(at) { var d = Fmt.diffDays(at, Fmt.todayKey()); return d === 0 ? '오늘' : d <= 6 ? '이번 주' : '이전'; }

  App.route(/^\/messenger$/, function (r) {
    var me = App.me(), tab = r.q.get('tab') || 'chat', f = r.q.get('f') || 'all';
    var rooms = Calc.roomsOf(App.S, me.id), tasks = App.S.tasks.filter(function (k) { return k.from === me.id || k.to === me.id; });
    var openTasks = tasks.filter(function (k) { return k.status !== '완료'; }).length;
    var body = '';
    if (tab === 'chat') {
      var F = [['all', '전체'], ['project', '공사'], ['dm', '1:1'], ['group', '그룹'], ['dept', '부서']];
      body += '<div class="chips" role="group" aria-label="대화방 종류">' + F.map(function (x) { return '<a class="pill' + (f === x[0] ? ' on' : '') + '" href="#/messenger?f=' + x[0] + '"' + (f === x[0] ? ' aria-current="true"' : '') + '><span>' + x[1] + '</span></a>'; }).join('') + '</div>';
      var list = rooms.filter(function (rm) { return f === 'all' || rm.kind === f; }).map(function (rm) { return { rm: rm, m: lastMsg(rm) }; }).sort(function (a, b) { return (a.m ? a.m.at : '') < (b.m ? b.m.at : '') ? 1 : -1; });
      var cur = null;
      list.forEach(function (x) {
        var bd = x.m ? band(x.m.at) : '이전'; if (bd !== cur) { body += '<div class="band">' + bd + '</div>'; cur = bd; }
        var n = Calc.unreadIn(App.S, me.id, x.rm.id);
        body += '<a class="row two' + (n ? ' unread' : '') + '" href="#/room/' + x.rm.id + '" data-row="room" data-room="' + x.rm.id + '">' + (n ? '<span class="udot"></span>' : '') +
          '<span class="l1"><span class="t">' + esc(App.roomName(x.rm, me)) + (x.rm.kind !== 'dm' ? ' <span style="font-weight:400;color:#767676;font-size:14px">' + x.rm.members.length + '</span>' : '') + '</span><span class="tm">' + (x.m ? Fmt.when(x.m.at) : '') + '</span></span>' +
          '<span class="l2"><span class="s">' + esc(preview(x.m)) + '</span>' + (n ? '<span class="tag blue" aria-label="안 읽은 메시지 ' + n + '개">' + n + '</span>' : (x.rm.kind === 'project' ? '<span class="rm">공사방</span>' : '')) + '</span></a>';
      });
      if (!list.length) body += '<div class="empty">대화방이 없습니다</div>';
    } else {
      var sorted = tasks.slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; }), curb = null;
      sorted.forEach(function (k) {
        var bd = band(k.at); if (bd !== curb) { body += '<div class="band">' + bd + '</div>'; curb = bd; }
        body += taskRow(k, me);
      });
      if (!sorted.length) body += '<div class="empty">업무 요청이 없습니다</div>';
    }
    return { bar: App.bar({ title: '메신저' }) + App.tabs([['chat', '대화', Calc.unread(App.S, me.id) || null], ['tasks', '업무 요청', openTasks || null]], tab, '#/messenger?tab='),
      body: body, tab: 'messenger', fab: { action: tab === 'chat' ? 'new-room' : 'new-task', label: tab === 'chat' ? '새 대화' : '업무 요청 만들기' }, title: '메신저' };
  });
  function taskRow(k, me) {
    var st = Calc.taskState(k), rm = App.S.rooms.filter(function (x) { return x.id === k.room; })[0], mine = k.to === me.id && k.status !== '완료';
    return '<div class="row task' + (mine ? ' unread' : '') + '" data-row="task">' + (mine ? '<span class="udot"></span>' : '') +
      '<span class="l1"><button type="button" class="t" style="text-align:left;min-height:44px;margin:-11px 0" data-action="task-open" data-id="' + k.id + '">' + esc(k.title) + '</button><span class="tm">' + Fmt.when(k.at) + '</span><button type="button" class="starbtn' + (k.star ? ' on' : '') + '" data-action="toggle-star" data-id="' + k.id + '" aria-pressed="' + !!k.star + '" aria-label="중요 표시">' + icon('star', 20) + '</button></span>' +
      '<span class="l2">' + App.statusTag(st) + '<span class="s">' + esc(rm ? App.roomName(rm, me) : '') + '</span></span>' +
      '<span class="l3"><span class="m">' + esc(App.uname(k.from)) + ' → ' + esc(App.uname(k.to)) + ' · 기한 ' + (k.due === Fmt.todayKey() ? '오늘' : Fmt.md(k.due)) + '</span></span></div>';
  }
  App.taskRow = taskRow;
  A['task-open'] = function (el) {
    var k = App.S.tasks.filter(function (t) { return t.id === el.getAttribute('data-id'); })[0], me = App.me();
    var flow = ['요청', '진행', '완료'];
    App.sheet('업무 요청', '<div class="dhead" style="padding-top:12px"><div class="k">' + App.statusTag(Calc.taskState(k)) + '</div><h2>' + esc(k.title) + '</h2><div class="m">' + esc(App.ufull(k.from)) + ' → ' + esc(App.ufull(k.to)) + ' · 기한 ' + Fmt.date(k.due) + '</div></div>' +
      '<div class="field"><span class="lb">상태 바꾸기</span><div class="seg" role="group" aria-label="상태">' + flow.map(function (s) { return '<button type="button" aria-pressed="' + (k.status === s) + '" data-action="task-status" data-id="' + k.id + '" data-st="' + s + '">' + s + '</button>'; }).join('') + '</div></div>' +
      (k.room ? '<a class="row one" href="#/room/' + k.room + (k.msgId ? '?m=' + k.msgId : '') + '">' + icon('chat') + '<span class="t">대화에서 보기</span>' + icon('right', 20, 'chev') + '</a>' : ''), '');
  };
  A['task-status'] = function (el) {
    var k = App.S.tasks.filter(function (t) { return t.id === el.getAttribute('data-id'); })[0], st = el.getAttribute('data-st'), me = App.me();
    if (k.status === st) return;
    k.status = st; k.changedAt = Fmt.nowIso();
    var notifyTo = me.id === k.to ? k.from : k.to;
    App.notify(notifyTo, { kind: 'task', who: me.id, title: k.title, sub: '업무 요청 · ' + st, body: me.name + '님이 상태를 \'' + st + '\'(으)로 바꿨습니다.', link: '#/messenger?tab=tasks' });
    App.save(); App.closeSheet(); App.render(true); App.toast('상태를 \'' + st + '\'(으)로 바꿨습니다');
  };

  /* ---------- 대화방 ---------- */
  function cardHtml(m) {
    var c = m.card;
    return '<div class="card"><div class="k">' + icon(c.kind === 'ERP 알림' ? 'refresh' : c.kind === '업무 메시지' ? 'doc' : 'forward', 16) + esc(c.kind) + '</div><div class="ct">' + esc(c.title) + '</div><div class="cm">' + esc(c.meta || '') + '</div>' + (c.img ? '<img src="' + App.img(c.img) + '" alt="">' : '') +
      (c.link ? '<div class="acts"><a href="' + c.link + '">열기</a></div>' : '') + '</div>';
  }
  function taskCard(m, me) {
    var k = App.S.tasks.filter(function (t) { return t.id === m.taskId; })[0]; if (!k) return '';
    var st = Calc.taskState(k);
    return '<div class="card" data-card="task" data-task="' + k.id + '"><div class="k">' + icon('task', 16) + '업무 요청</div><div class="ct">' + esc(k.title) + '</div><div class="cm">담당 ' + esc(App.ufull(k.to)) + ' · 기한 ' + (k.due === Fmt.todayKey() ? '오늘' : Fmt.md(k.due)) + '</div><div style="margin-top:8px">' + App.statusTag(st) + '</div>' +
      '<div class="acts"><button type="button" data-action="task-open" data-id="' + k.id + '">상태 바꾸기</button></div></div>';
  }
  function msgHtml(m, prev, rm, me) {
    if (m.type === 'sys') return '<div class="sysline">' + Fmt.when(m.at) + ' ' + esc(m.text) + '</div>';
    var mine = m.from === me.id, erp = m.from === 'erp', u = erp ? null : Calc.user(App.S, m.from);
    var cont = prev && prev.from === m.from && prev.type !== 'sys' && Fmt.diffDays(prev.at, m.at) === 0 && (new Date('2000-01-01T' + m.at.slice(11)) - new Date('2000-01-01T' + prev.at.slice(11))) < 5 * 60000;
    var unreadCnt = rm.members.filter(function (x) { return m.readBy.indexOf(x) < 0; }).length;
    var blocked = u && App.S.blocked.indexOf(u.id) >= 0;
    var content;
    if (m.type === 'card') content = cardHtml(m);
    else if (m.type === 'task') content = taskCard(m, me);
    else if (m.type === 'photo') content = '<div class="pcol"><button type="button" data-action="msg-menu" data-id="' + m.id + '" aria-label="사진 메시지 메뉴 — ' + esc(m.text || '사진') + '"><img class="photo" src="' + App.img(m.img) + '" alt="' + esc(m.text || '현장 사진') + '" width="240" height="180"></button>' + (m.text ? '<div class="bub cap" data-action="msg-menu" data-id="' + m.id + '" role="button" tabindex="0">' + esc(m.text) + '</div>' : '') + '</div>';
    else if (m.type === 'file') content = '<div class="card"><div class="k">' + icon('file', 16) + '파일</div><div class="ct" style="font-size:15px">' + esc(m.file.name) + '</div><div class="cm">' + esc(m.file.size) + ' · 회사 서버 보관</div><div class="acts"><button type="button" data-action="open-file" data-name="' + esc(m.file.name) + '">내려받기</button><button type="button" data-action="msg-menu" data-id="' + m.id + '">더 보기</button></div></div>';
    else {
      var q = m.replyTo ? App.S.messages.filter(function (x) { return x.id === m.replyTo; })[0] : null;
      var men = (m.mentions || []).map(function (id) { return '<span class="mention">@' + esc(App.uname(id)) + '</span>'; }).join('');
      content = '<div class="bub" data-action="msg-menu" data-id="' + m.id + '" role="button" tabindex="0" aria-label="메시지 메뉴 열기: ' + esc((m.text || '').slice(0, 30)) + '">' + (q ? '<span class="quote">' + esc(App.uname(q.from) || 'ERP') + ' · ' + esc((q.text || q.card && q.card.title || '사진').slice(0, 40)) + '</span>' : '') + men + esc(m.text) + '</div>';
    }
    var side = '<span class="side">' + (m.status === 'failed' ? '<span>전송 실패</span>' : unreadCnt ? '<span class="rc" aria-label="안 읽은 사람 ' + unreadCnt + '명">' + unreadCnt + '</span>' : '') + '<span>' + m.at.slice(11, 16) + '</span></span>';
    var retry = m.status === 'failed' ? '<button type="button" class="linkbtn" data-action="resend" data-id="' + m.id + '" style="color:#C9372C">' + icon('refresh', 16) + '<span style="margin-left:4px">다시 보내기</span></button>' : '';
    if (mine) return '<div class="msg mine' + (m.status === 'failed' ? ' failed' : '') + '" data-row="message" data-id="' + m.id + '"><div class="col"><div class="wrapb">' + content + side + '</div>' + retry + '</div></div>';
    var name = erp ? 'ERP 알림' : u.name + (u.title ? '<small>' + esc(u.title) + (blocked ? ' · 차단됨' : '') + '</small>' : '');
    var avatar = erp ? '<span class="av av-36" style="background:#384260;color:#fff;font-size:12px">ERP</span>' : App.av(u, 36);
    return '<div class="msg' + (cont ? ' cont' : '') + '" data-row="message" data-id="' + m.id + '">' + (cont ? '' : avatar) + '<div class="col">' + (cont ? '' : '<div class="who">' + name + '</div>') + '<div class="wrapb">' + content + side + '</div></div></div>';
  }
  App.msgHtml = msgHtml;

  App.route(/^\/room\/(\w+)$/, function (r, m) {
    var me = App.me(), rm = App.S.rooms.filter(function (x) { return x.id === m[1]; })[0];
    if (App.mem.routeChanged) { App.mem.roomSearch = null; App.mem.roomSearchOpen = null; } // 방을 떠나거나 모드를 바꾸면 검색 해제
    if (!rm || rm.members.indexOf(me.id) < 0) return { bar: App.bar({ left: 'back', title: '대화', fallback: '#/messenger', right: '' }), body: '<div class="empty">이 계정으로 볼 수 없는 대화방입니다</div>', noTabbar: true };
    var changed = false;
    App.S.messages.forEach(function (x) { if (x.room === rm.id && x.readBy.indexOf(me.id) < 0) { x.readBy.push(me.id); changed = true; } });
    if (changed) App.save();
    var q = (App.mem.roomSearch && App.mem.roomSearch.room === rm.id) ? App.mem.roomSearch.q : null;
    var msgs = App.S.messages.filter(function (x) { return x.room === rm.id; });
    if (q) msgs = msgs.filter(function (x) { return ((x.text || '') + ' ' + (x.card ? x.card.title + ' ' + x.card.meta : '') + (x.file ? x.file.name : '')).indexOf(q) >= 0; });
    var html = '<div class="chat">', prev = null, prevDay = null;
    msgs.forEach(function (x) {
      var day = x.at.slice(0, 10); if (day !== prevDay) { html += '<div class="daysep">' + Fmt.date(day) + '</div>'; prevDay = day; prev = null; }
      html += msgHtml(x, prev, rm, me); prev = x;
    });
    if (q && !msgs.length) html += '<div class="empty">검색 결과가 없습니다<br>\'' + esc(q) + '\'</div>';
    html += '</div>';
    var reply = App.mem.replyTo && App.mem.replyTo.room === rm.id ? App.S.messages.filter(function (x) { return x.id === App.mem.replyTo.id; })[0] : null;
    var composer = '<div class="composer">' + (reply ? '<div class="reply-to">' + icon('reply', 18) + '<span>' + esc(App.uname(reply.from) || 'ERP') + '에게 답글: ' + esc((reply.text || (reply.card && reply.card.title) || '사진').slice(0, 30)) + '</span><button type="button" class="ibtn" data-action="reply-cancel" aria-label="답글 취소">' + icon('x', 20) + '</button></div>' : '') +
      '<div class="inrow"><label class="sr" for="msg-input">메시지</label><textarea id="msg-input" rows="1" placeholder="메시지를 입력하세요">' + esc(App.mem.draftMsg && App.mem.draftMsg.room === rm.id ? App.mem.draftMsg.text : '') + '</textarea><button type="button" class="sendbtn" data-action="send" data-room="' + rm.id + '" aria-label="보내기"><i>' + icon('send', 20) + '</i></button></div>' +
      '<div class="tools"><button type="button" class="ibtn" data-action="mention" data-room="' + rm.id + '" aria-label="멘션">' + icon('at') + '</button><button type="button" class="ibtn" data-action="pick-photo" data-room="' + rm.id + '" aria-label="사진 보내기">' + icon('camera') + '</button><button type="button" class="ibtn" data-action="pick-photo" data-room="' + rm.id + '" aria-label="앨범에서 사진">' + icon('image') + '</button><button type="button" class="ibtn" data-action="pick-file" data-room="' + rm.id + '" aria-label="파일 보내기">' + icon('folder') + '</button><button type="button" class="ibtn" data-action="work-msg" data-room="' + rm.id + '" aria-label="업무 메시지">' + icon('doc') + '</button><button type="button" class="ibtn" data-action="new-task" data-room="' + rm.id + '" aria-label="업무 요청">' + icon('task') + '</button></div></div>';
    var search = q != null || App.mem.roomSearchOpen === rm.id ? '<div class="searchbar"><label class="sr" for="room-q">대화 검색</label><input class="inp" id="room-q" type="search" placeholder="대화 내용 검색" value="' + esc(q || '') + '"><button type="button" class="txtbtn" data-action="room-search-close">닫기</button></div>' : '';
    var title = App.roomName(rm, me) + (rm.kind !== 'dm' ? ' ' + rm.members.length : '');
    return {
      bar: App.bar({ left: 'back', title: title, fallback: '#/messenger', line: true, right: '<button type="button" class="ibtn" data-action="room-search" data-room="' + rm.id + '" aria-label="대화 검색">' + icon('search') + '</button><button type="button" class="ibtn" data-action="room-info" data-room="' + rm.id + '" aria-label="대화방 정보">' + icon('more') + '</button>' }) + search,
      body: html + composer, noTabbar: true, title: App.roomName(rm, me), cls: 'room',
      after: function () {
        var ta = document.getElementById('msg-input');
        ta.addEventListener('input', function () { App.mem.draftMsg = { room: rm.id, text: ta.value }; ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; });
        ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); A.send(document.querySelector('[data-action=send]')); } });
        var qi = document.getElementById('room-q');
        if (qi) { qi.addEventListener('keydown', function (e) { if (e.key === 'Enter') { App.mem.roomSearch = { room: rm.id, q: qi.value.trim() }; if (!qi.value.trim()) App.mem.roomSearch = null; App.render(); setTimeout(function () { var n = document.getElementById('room-q'); if (n) n.focus(); }, 0); } }); if (!q) qi.focus(); }
        var target = r.q.get('m'); var el = target && document.querySelector('[data-row=message][data-id="' + target + '"]');
        if (el) { el.scrollIntoView({ block: 'center' }); el.querySelector('.bub, .card, img') && (el.querySelector('.bub, .card, img').style.outline = '2px solid #125DE6'); }
        else if (!q) App.scrollBottom();
        // 길게 누르기 → 메뉴
        var timer = null;
        document.querySelector('.chat').addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-row=message]'); if (!b) return; timer = setTimeout(function () { var t = b.querySelector('[data-action=msg-menu]'); if (t) A['msg-menu'](t); }, 550); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { document.querySelector('.chat').addEventListener(ev, function () { clearTimeout(timer); }); });
      }
    };
  });
  App.postMessage = function (roomId, msg) {
    var me = App.me(); msg.id = App.newId('m'); msg.room = roomId; msg.from = msg.from || me.id; msg.at = Fmt.nowIso(); msg.readBy = [me.id]; msg.status = App.S.settings.offlineTest ? 'failed' : 'sent';
    if (msg.status === 'failed') App.logError('메시지 전송 실패(연결 끊김) — 다시 보내기 대기');
    App.S.messages.push(msg); return msg;
  };
  A.send = function (el) {
    var ta = document.getElementById('msg-input'), text = ta.value.trim(), rid = el.getAttribute('data-room');
    if (!text) { ta.focus(); return; }
    var mentions = [], rm = App.S.rooms.filter(function (x) { return x.id === rid; })[0];
    text = text.replace(/@(\S+)/g, function (all, nm) { var u = App.S.users.filter(function (x) { return x.name === nm && rm.members.indexOf(x.id) >= 0; })[0]; if (u) { mentions.push(u.id); return ''; } return all; }).trim();
    var m = App.postMessage(rid, { type: 'text', text: text, mentions: mentions, replyTo: App.mem.replyTo && App.mem.replyTo.room === rid ? App.mem.replyTo.id : null });
    App.mem.replyTo = null; App.mem.draftMsg = null; App.save(); App.render(true); App.scrollBottom();
    if (m.status === 'failed') App.toast('연결이 끊겨 보내지 못했습니다. 다시 보내기를 누르세요');
    setTimeout(function () { var t = document.getElementById('msg-input'); if (t) t.focus(); }, 0);
  };
  A.resend = function (el) {
    var m = App.S.messages.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    m.status = 'sent'; m.at = Fmt.nowIso(); App.save(); App.render(true); App.toast('다시 보냈습니다 · 전송됨');
  };
  A['msg-menu'] = function (el) {
    var m = App.S.messages.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    App.sheet('메시지', '<button type="button" class="opt" data-action="reply" data-id="' + m.id + '">' + icon('reply') + '<span class="tx"><b>답글</b></span></button>' +
      '<button type="button" class="opt" data-action="new-task" data-room="' + m.room + '" data-msg="' + m.id + '">' + icon('task') + '<span class="tx"><b>업무 요청</b><span>담당자·기한을 정해 요청합니다</span></span></button>' +
      '<button type="button" class="opt" data-action="copy-msg" data-id="' + m.id + '">' + icon('copy') + '<span class="tx"><b>복사</b></span></button>' +
      '<button type="button" class="opt" data-action="forward" data-kind="msg" data-id="' + m.id + '">' + icon('forward') + '<span class="tx"><b>전달</b><span>다른 대화방으로 보냅니다</span></span></button>' +
      '<div class="field"><div class="hint">읽은 사람 ' + m.readBy.length + '명 · ' + m.readBy.map(App.uname).filter(Boolean).join(', ') + '</div></div>');
  };
  A.reply = function (el) { var m = App.S.messages.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; App.mem.replyTo = { room: m.room, id: m.id }; App.closeSheet(); App.render(true); App.scrollBottom(); var t = document.getElementById('msg-input'); if (t) t.focus(); };
  A['reply-cancel'] = function () { App.mem.replyTo = null; App.render(true); };
  A['copy-msg'] = function (el) { var m = App.S.messages.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; try { navigator.clipboard && navigator.clipboard.writeText(m.text || ''); } catch (e) { } App.closeSheet(); App.toast('복사했습니다'); };
  A.mention = function (el) {
    var rm = App.S.rooms.filter(function (x) { return x.id === el.getAttribute('data-room'); })[0], me = App.me();
    App.sheet('멘션할 사람', rm.members.filter(function (u) { return u !== me.id; }).map(function (u) { return '<button type="button" class="opt" data-action="mention-pick" data-name="' + esc(App.uname(u)) + '">' + App.av(Calc.user(App.S, u), 36) + '<span class="tx"><b>' + esc(App.ufull(u)) + '</b><span>' + esc(Calc.user(App.S, u).role) + '</span></span></button>'; }).join(''));
  };
  A['mention-pick'] = function (el) { App.closeSheet(); var t = document.getElementById('msg-input'); t.value = '@' + el.getAttribute('data-name') + ' ' + t.value; t.dispatchEvent(new Event('input')); t.focus(); };
  A['pick-photo'] = function (el) {
    var rid = el.getAttribute('data-room'), rm = App.S.rooms.filter(function (x) { return x.id === rid; })[0];
    var ph = App.S.photos.filter(function (p) { return !rm.projectId || p.projectId === rm.projectId; });
    if (!ph.length) ph = App.S.photos.filter(function (p) { var pr = Calc.project(App.S, p.projectId); return pr.companyId === App.co(); });
    App.sheet('최근 사진', '<div class="photogrid">' + ph.map(function (p) { return '<button type="button" data-action="send-photo" data-room="' + rid + '" data-img="' + p.img + '" data-title="' + esc(p.title) + '" aria-label="' + esc(p.title) + ' 보내기"><img src="' + App.img(p.img) + '" alt=""></button>'; }).join('') + '</div><div class="field"><div class="hint">원본 화질로 보내고 회사 서버에 보관합니다.</div></div>');
  };
  A['send-photo'] = function (el) {
    var m = App.postMessage(el.getAttribute('data-room'), { type: 'photo', img: el.getAttribute('data-img'), text: el.getAttribute('data-title') });
    App.closeSheet(); App.save(); App.render(true); App.scrollBottom(); App.toast(m.status === 'failed' ? '사진을 보내지 못했습니다. 다시 보내기를 누르세요' : '사진을 보냈습니다');
  };
  A['pick-file'] = function (el) {
    var rid = el.getAttribute('data-room');
    var fl = [['3층 천장도_수정.pdf', '1.9MB'], ['자재 반입 계획표.xlsx', '220KB'], ['검측 체크리스트.hwp', '96KB']];
    App.sheet('파일 보내기', fl.map(function (f) { return '<button type="button" class="opt" data-action="send-file" data-room="' + rid + '" data-name="' + f[0] + '" data-size="' + f[1] + '">' + icon('file') + '<span class="tx"><b>' + f[0] + '</b><span>' + f[1] + '</span></span></button>'; }).join(''));
  };
  A['send-file'] = function (el) {
    App.postMessage(el.getAttribute('data-room'), { type: 'file', file: { name: el.getAttribute('data-name'), size: el.getAttribute('data-size') } });
    App.closeSheet(); App.save(); App.render(true); App.scrollBottom(); App.toast('파일을 보냈습니다');
  };
  A['room-search'] = function (el) { App.mem.roomSearchOpen = el.getAttribute('data-room'); App.render(true); };
  A['room-search-close'] = function () { App.mem.roomSearchOpen = null; App.mem.roomSearch = null; App.render(); };
  A['room-info'] = function (el) {
    var rm = App.S.rooms.filter(function (x) { return x.id === el.getAttribute('data-room'); })[0];
    var photos = App.S.messages.filter(function (m) { return m.room === rm.id && m.type === 'photo'; });
    App.sheet(rm.kind === 'project' ? '공사방 정보' : '대화방 정보',
      (rm.kind === 'project' ? '<div class="field"><div class="hint">공사가 ERP에 등록될 때 자동으로 만들어진 방입니다. ERP 소식(출역·자재·일지·결재)이 알림 카드로 올라옵니다.</div></div>' : '') +
      '<div class="sec">구성원 ' + rm.members.length + '</div>' + rm.members.map(function (u) {
        var us = Calc.user(App.S, u), bl = App.S.blocked.indexOf(u) >= 0;
        return '<div class="opt" style="' + (bl ? 'color:#767676' : '') + '">' + App.av(us, 36) + '<span class="tx"><b style="' + (bl ? 'color:#767676;text-decoration:line-through' : '') + '">' + esc(us.name + ' ' + us.title) + '</b><span>' + esc(us.role) + '</span></span>' + (bl ? App.statusTag('차단됨') : '') + '</div>';
      }).join('') + '<div class="sec">사진 ' + photos.length + '</div><div class="photogrid">' + photos.map(function (m) { return '<div><img src="' + App.img(m.img) + '" alt="' + esc(m.text || '') + '"></div>'; }).join('') + '</div>');
  };

  /* 업무 요청 만들기 */
  A['new-task'] = function (el) {
    var me = App.me(), rid = el.getAttribute('data-room'), mid = el.getAttribute('data-msg');
    var rooms = Calc.roomsOf(App.S, me.id);
    var rm = rid ? App.S.rooms.filter(function (x) { return x.id === rid; })[0] : rooms[0];
    var msg = mid ? App.S.messages.filter(function (x) { return x.id === mid; })[0] : null;
    var title = msg ? (msg.text || '').replace(/[.。].*$/, '').replace(/ 있습니다$/, '').slice(0, 30) : '';
    if (msg && /이음부/.test(msg.text || '')) title = '1구역 천장 이음부 들뜸 확인·보수';
    var members = rm.members.filter(function (u) { return u !== me.id; });
    var dues = [['0', '오늘'], ['1', '내일'], ['2', '모레'], ['7', '다음 주']];
    App.sheet('업무 요청', (msg ? '<div class="field"><div class="hint">연결된 메시지: ' + esc(App.uname(msg.from)) + ' · ' + esc((msg.text || '사진').slice(0, 40)) + '</div></div>' : '') +
      (rid ? '' : '<div class="field"><label for="nt-room">대화방</label><select class="sel" id="nt-room">' + rooms.map(function (x) { return '<option value="' + x.id + '">' + esc(App.roomName(x, me)) + '</option>'; }).join('') + '</select></div>') +
      '<div class="field"><label for="nt-title">요청 내용</label><input class="inp" id="nt-title" value="' + esc(title) + '"><div class="errmsg" id="nt-err"></div></div>' +
      '<div class="field"><label for="nt-to">담당자</label><select class="sel" id="nt-to">' + members.map(function (u) { return '<option value="' + u + '"' + (u === 'u8' ? ' selected' : '') + '>' + esc(App.ufull(u) + ' · ' + Calc.user(App.S, u).role) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><span class="lb">기한</span><div class="seg" role="group" aria-label="기한">' + dues.map(function (d) { return '<button type="button" data-action="seg" data-group="due" data-v="' + d[0] + '" aria-pressed="' + (d[0] === '1') + '">' + d[1] + '</button>'; }).join('') + '</div></div>',
      '<button type="button" class="btn secondary" data-action="close-sheet">취소</button><button type="button" class="btn primary" data-action="new-task-save" data-room="' + (rid || '') + '" data-msg="' + (mid || '') + '">요청</button>');
  };
  A.seg = function (el) { el.parentNode.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b === el); }); };
  A['new-task-save'] = function (el) {
    var me = App.me(), t = document.getElementById('nt-title');
    if (!t.value.trim()) { t.classList.add('err'); document.getElementById('nt-err').innerHTML = icon('alert', 16) + '요청 내용을 입력하세요'; t.oninput = function () { t.classList.remove('err'); document.getElementById('nt-err').innerHTML = ''; }; t.focus(); return; }
    var rid = el.getAttribute('data-room') || document.getElementById('nt-room').value, mid = el.getAttribute('data-msg') || null;
    var due = Fmt.addDays(Fmt.todayKey(), +(document.querySelector('[data-group=due][aria-pressed=true]') || { getAttribute: function () { return '1'; } }).getAttribute('data-v'));
    var rm = App.S.rooms.filter(function (x) { return x.id === rid; })[0];
    var to = document.getElementById('nt-to') ? document.getElementById('nt-to').value : rm.members.filter(function (u) { return u !== me.id; })[0];
    if (rm.members.indexOf(to) < 0) to = rm.members.filter(function (u) { return u !== me.id; })[0];
    var k = { id: App.newId('K'), title: t.value.trim(), room: rid, msgId: mid, from: me.id, to: to, due: due, status: '요청', at: Fmt.nowIso(), projectId: rm.projectId, deptId: rm.deptId, star: false };
    App.S.tasks.push(k);
    App.postMessage(rid, { type: 'task', taskId: k.id });
    App.notify(to, { kind: 'task', who: me.id, title: k.title, sub: '업무 요청 · 기한 ' + Fmt.md(due), body: me.name + '님이 업무를 요청했습니다.', link: '#/room/' + rid });
    App.save(); App.closeSheet();
    if (location.hash.indexOf('#/room/' + rid) === 0) { App.render(true); App.scrollBottom(); } else App.go('#/room/' + rid);
    App.toast(App.uname(to) + '님에게 업무를 요청했습니다');
    App.banner('업무 요청', k.title, App.ufull(to) + '에게 보냄');
  };

  /* 새 대화 */
  A['new-room'] = function () {
    var me = App.me(), us = App.S.users.filter(function (u) { return u.companyId === me.companyId && u.id !== me.id && App.S.blocked.indexOf(u.id) < 0; });
    App.sheet('새 대화', '<div class="field"><div class="hint">같은 회사(' + esc(App.S.companies.filter(function (c) { return c.id === me.companyId; })[0].name) + ') 구성원만 보입니다.</div></div>' + us.map(function (u) {
      return '<label class="opt"><input type="checkbox" name="nr" value="' + u.id + '" style="width:20px;height:20px;accent-color:#125DE6">' + App.av(u, 36) + '<span class="tx"><b>' + esc(u.name + ' ' + u.title) + '</b><span>' + esc(u.role) + '</span></span></label>';
    }).join(''), '<button type="button" class="btn primary" data-action="new-room-save">대화 시작</button>');
  };
  A['new-room-save'] = function () {
    var me = App.me(), sel = [].slice.call(document.querySelectorAll('input[name=nr]:checked')).map(function (i) { return i.value; });
    if (!sel.length) { App.toast('대화할 사람을 고르세요'); return; }
    if (sel.length === 1) { var ex = App.S.rooms.filter(function (r) { return r.kind === 'dm' && r.members.indexOf(me.id) >= 0 && r.members.indexOf(sel[0]) >= 0; })[0]; if (ex) { App.closeSheet(); App.go('#/room/' + ex.id); return; } }
    var id = App.newId('r');
    App.S.rooms.push({ id: id, companyId: me.companyId, kind: sel.length === 1 ? 'dm' : 'group', deptId: me.deptId, name: sel.length === 1 ? '' : [me.id].concat(sel).map(App.uname).join(', '), members: [me.id].concat(sel), createdAt: Fmt.nowIso() });
    App.S.messages.push({ id: App.newId('m'), room: id, from: 'sys', type: 'sys', at: Fmt.nowIso(), text: me.name + '님이 대화방을 만들었습니다.', readBy: [me.id], status: 'sent' });
    App.save(); App.closeSheet(); App.go('#/room/' + id);
  };

  /* 업무 메시지: 받는 사람 + 관련 업무 연결 */
  A['work-msg'] = function (el) {
    var me = App.me(), rid = el.getAttribute('data-room'), rm = App.S.rooms.filter(function (x) { return x.id === rid; })[0];
    var docs = App.S.docs.filter(function (d) { return Calc.user(App.S, d.drafter).companyId === me.companyId; }).slice(-6).reverse();
    var logs = App.S.logs.filter(function (g) { return Calc.project(App.S, g.projectId).companyId === me.companyId; }).slice(-4).reverse();
    var ps = Calc.projectsOf(App.S, me.companyId);
    App.mem.wm = { rel: 'project' };
    App.sheet('업무 메시지', '<div class="field"><span class="lb">받는 사람</span>' + rm.members.filter(function (u) { return u !== me.id; }).map(function (u) { return '<label class="check"><input type="checkbox" name="wm-to" value="' + u + '" checked>' + esc(App.ufull(u)) + '</label>'; }).join('') + '</div>' +
      '<div class="field"><span class="lb">관련 업무</span><div class="seg" role="group" aria-label="관련 업무 종류"><button type="button" data-action="wm-rel" data-v="project" aria-pressed="true">공사</button><button type="button" data-action="wm-rel" data-v="log" aria-pressed="false">작업일지</button><button type="button" data-action="wm-rel" data-v="doc" aria-pressed="false">결재문서</button></div></div>' +
      '<div class="field"><label for="wm-item">항목</label><select class="sel" id="wm-item" data-project="' + esc(JSON.stringify(ps.map(function (p) { return [p.id, p.name]; }))) + '" data-log="' + esc(JSON.stringify(logs.map(function (g) { return [g.id, Fmt.md(g.date) + ' ' + Calc.project(App.S, g.projectId).short + ' 현장일지']; }))) + '" data-doc="' + esc(JSON.stringify(docs.map(function (d) { return [d.id, d.title]; }))) + '">' + ps.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="wm-text">내용</label><textarea class="ta" id="wm-text" placeholder="예: 내일 검측 전 확인 부탁드립니다"></textarea></div>',
      '<button type="button" class="btn primary" data-action="wm-send" data-room="' + rid + '">보내기</button>');
  };
  A['wm-rel'] = function (el) {
    A.seg(el); var v = el.getAttribute('data-v'), s = document.getElementById('wm-item'); App.mem.wm.rel = v;
    s.innerHTML = JSON.parse(s.getAttribute('data-' + v)).map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('');
  };
  A['wm-send'] = function (el) {
    var rid = el.getAttribute('data-room'), s = document.getElementById('wm-item'), rel = App.mem.wm.rel, id = s.value, label = s.options[s.selectedIndex] ? s.options[s.selectedIndex].text : '';
    var to = [].slice.call(document.querySelectorAll('input[name=wm-to]:checked')).map(function (i) { return App.uname(i.value); });
    var link = rel === 'project' ? '#/project/' + id : rel === 'log' ? '#/log/' + id : '#/doc/' + id;
    App.postMessage(rid, { type: 'card', card: { kind: '업무 메시지', title: document.getElementById('wm-text').value.trim() || label, meta: (rel === 'project' ? '공사' : rel === 'log' ? '작업일지' : '결재문서') + ' · ' + label + (to.length ? ' · 받는 사람 ' + to.join(', ') : ''), link: link } });
    App.save(); App.closeSheet(); App.render(true); App.scrollBottom(); App.toast('업무 메시지를 보냈습니다');
  };

  /* 전달: 일지·지출·사진·출역·문서·메시지 → 대화방 선택 → 연결 카드 */
  A.forward = function (el) {
    var me = App.me(), kind = el.getAttribute('data-kind'), id = el.getAttribute('data-id');
    App.mem.fwd = { kind: kind, id: id, img: el.getAttribute('data-img'), title: el.getAttribute('data-title') };
    var rooms = Calc.roomsOf(App.S, me.id);
    App.sheet('대화방에 전달', rooms.map(function (rm) { return '<button type="button" class="opt" data-action="forward-to" data-room="' + rm.id + '">' + icon(rm.kind === 'project' ? 'building' : rm.kind === 'dm' ? 'user' : 'users') + '<span class="tx"><b>' + esc(App.roomName(rm, me)) + '</b><span>' + ({ project: '공사방', dm: '1:1', group: '그룹', dept: '부서방' })[rm.kind] + '</span></span>' + icon('right', 20, 'chev') + '</button>'; }).join(''));
  };
  A['forward-to'] = function (el) {
    var f = App.mem.fwd, rid = el.getAttribute('data-room'), card;
    if (f.kind === 'log') { var g = App.S.logs.filter(function (x) { return x.id === f.id; })[0]; card = { kind: '현장일지 전달', title: Fmt.md(g.date) + ' ' + Calc.project(App.S, g.projectId).short + ' 현장일지', meta: g.today, link: '#/log/' + g.id }; }
    else if (f.kind === 'expense') { var e = App.S.expenses.filter(function (x) { return x.id === f.id; })[0]; card = { kind: '현장공사비 전달', title: e.title, meta: '합계 ' + Fmt.won(Calc.expenseSupply(e) + Calc.expenseVat(e)), link: '#/expenses' }; }
    else if (f.kind === 'doc') { var d = Calc.doc(App.S, f.id); card = { kind: '결재문서 전달', title: d.title, meta: d.kind + ' · ' + d.status, link: '#/doc/' + d.id }; }
    else if (f.kind === 'att') { var a = Calc.attendance(App.S, f.id); card = { kind: '출역 전달', title: Calc.project(App.S, f.id).short + ' 출역 금일 ' + a.today + '명 · 누계 ' + a.cum + '명', meta: a.rows.filter(function (r) { return r.today; }).map(function (r) { return r.trade + ' ' + r.today; }).join(' · '), link: '#/workers?p=' + f.id }; }
    else if (f.kind === 'photo') { App.postMessage(rid, { type: 'photo', img: f.img, text: f.title }); }
    else { var m = App.S.messages.filter(function (x) { return x.id === f.id; })[0]; if (m.type === 'photo') App.postMessage(rid, { type: 'photo', img: m.img, text: m.text }); else card = { kind: '전달된 메시지', title: m.text || (m.card && m.card.title) || (m.file && m.file.name) || '', meta: App.uname(m.from) || 'ERP 알림', link: m.card && m.card.link }; }
    if (card) App.postMessage(rid, { type: 'card', card: card });
    App.save(); App.closeSheet(); App.go('#/room/' + rid); App.toast('전달했습니다');
  };
})(window);
