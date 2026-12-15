/* 새김라이브 — 두 페이지가 함께 쓰는 화면 조각: 로그인, 404, 플레이어, 채팅, 녹화본 처리 */
(function (root) {
  'use strict';
  var D = root.Demo, U = root.UI, esc = U.esc, icon = U.icon, $ = U.$, $$ = U.$$, F = D.fmt;

  /* 녹화 처리 완료 시각이 지난 녹화본은 완료로 바꾼다(페이지를 옮겨도 이어짐) */
  function settleRecordings() {
    var list = D.recordings(), changed = false;
    list.forEach(function (r) { if (r.status === 'processing' && Date.now() >= (r.readyAt || 0)) { r.status = 'ready'; changed = true; } });
    if (changed) D.saveRecordings(list);
    return list;
  }

  /* '로그인 상태 유지'를 끄고 로그인했으면 브라우저 탭을 닫은 뒤 다시 열 때 로그아웃된다 */
  (function () {
    var s = D.Store.get('session'), ch = false;
    ['user', 'admin'].forEach(function (k) { if (s[k] && s[k + 'Once'] && !sessionStorage.getItem(D.P + 'once.' + k)) { s[k] = false; ch = true; } });
    if (ch) D.Store.set('session', s);
  })();
  function login(cfg) {
    var s = D.Store.get('session'), PW = 'demo1234';
    document.getElementById('app').innerHTML =
      '<div class="auth"><main class="auth-panel" data-testid="content-panel"><form class="auth-form" data-testid="login-form" novalidate>' +
      '<span class="brand">' + U.LOGO + '새김라이브</span>' +
      '<h1 class="h1" data-testid="page-title">계정에 로그인</h1>' +
      '<div style="position:relative"><label class="label" for="lg-email">이메일</label><input class="input" id="lg-email" type="email" autocomplete="username" value="' + esc(cfg.email) + '" aria-describedby="lg-err"></div>' +
      '<div style="position:relative"><label class="label" for="lg-pw">비밀번호</label><input class="input" id="lg-pw" type="password" autocomplete="current-password" value="' + PW + '" aria-describedby="lg-err"><p class="err" id="lg-err" role="alert" style="position:absolute;left:0;top:100%;margin-top:4px"></p></div>' +
      '<div class="auth-row">' + U.check('keep', '로그인 상태 유지', true) + '</div>' +
      '<button class="btn btn-primary wide" type="submit" data-testid="login-submit">로그인</button>' +
      '<p class="text">샘플 계정: ' + esc(cfg.email) + ' / ' + PW + (s[cfg.key] ? ' · 지금 로그인되어 있습니다. <a class="inline-link" href="' + (cfg.home || '#/') + '">돌아가기</a>' : '') + '</p>' +
      '</form></main></div>';
    var em = $('#lg-email'), pw = $('#lg-pw');
    function err(msg, bad) { $('#lg-err').innerHTML = msg ? icon('alert', 's16') + msg : ''; [em, pw].forEach(function (x) { if (bad.indexOf(x) >= 0) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid'); }); if (bad[0]) bad[bad.length - 1].focus(); }
    $('.auth-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var miss = [em, pw].filter(function (x) { return !x.value.trim(); });
      if (miss.length) return err('이메일과 비밀번호를 입력하세요', miss);
      if (em.value.trim().toLowerCase() !== cfg.email || pw.value !== PW) return err('이메일 또는 비밀번호가 맞지 않습니다', [em, pw]);
      var ss = D.Store.get('session'); ss[cfg.key] = true;
      ss[cfg.key + 'Once'] = !$('[name=keep]').checked; sessionStorage.setItem(D.P + 'once.' + cfg.key, '1');
      D.Store.set('session', ss);
      location.hash = sessionStorage.getItem(D.P + 'return.' + cfg.key) || '#/';
      U.toast(cfg.name + '님, 로그인했습니다');
    });
    [em, pw].forEach(function (x) { x.addEventListener('input', function () { err('', []); }); });
  }
  function logout(key) {
    var s = D.Store.get('session'); s[key] = false; D.Store.set('session', s);
    location.hash = '#/login';
  }
  /* 로그인이 필요한 화면: 라우터가 지금 주소를 기억해 두므로 로그인하면 이 화면으로 돌아온다 */
  function needLogin(key) {
    if (D.Store.get('session')[key]) return false;
    location.replace('#/login');
    return true;
  }

  /* ---------- 플레이어 ---------- */
  function cover(tid) { return '<div class="p-off"><div>' + U.LOGO + '<span>' + esc(D.tenant(tid).name) + '</span></div></div>'; }
  /* 방송에 정해 둔 시청 방식이 '자동'일 때만 시청자가 고를 수 있다 */
  function modeOf(b) { return b.mode === 'auto' || !b.mode ? D.Store.get('viewerPrefs').mode : b.mode; }
  function livePlayer(b) {
    var mode = modeOf(b);
    var img = b.img ? '<img src="' + D.img(b.img) + '" alt="' + esc(b.title) + ' 방송 화면">' : cover(b.tenant);
    var top, bar = '', over = '';
    if (b.status === 'live') {
      top = '<span class="p-chip live" data-testid="live-badge">LIVE</span><span class="p-chip" id="p-viewers">' + icon('users', 's16') + '시청 ' + F.num(b.viewers) + '명</span><span class="p-chip" id="p-delay">' + D.MODE[mode] + ' · ' + D.MODE_DELAY[mode] + '</span>';
      bar = '<div class="p-bar"><button type="button" class="icon-btn" data-p="play" aria-label="일시정지">' + icon('pause') + '</button>' +
        '<button type="button" class="icon-btn" data-p="mute" aria-label="음소거">' + icon('vol') + '</button>' +
        '<span class="p-txt" id="p-time">' + F.clock(D.elapsed(b)) + '</span><span class="grow"></span>' +
        '<button type="button" class="icon-btn" data-p="full" aria-label="전체 화면">' + icon('full') + '</button></div>';
    } else if (b.status === 'scheduled') {
      top = '<span class="p-chip">' + icon('cal', 's16') + '예정</span>';
      over = '<div class="p-cover"><div><b>' + F.dt(b.start) + ' 시작</b><span>방송이 시작되면 이 화면에서 바로 재생됩니다</span></div></div>';
    } else {
      var r = settleRecordings().filter(function (x) { return x.bcId === b.id; })[0], open = r && r.status === 'ready' && r.visibility !== 'private';
      var msg = open ? '녹화본을 다시보기에서 볼 수 있습니다' : r && r.status !== 'ready' ? '녹화본을 처리하고 있습니다' : r ? '녹화본은 비공개입니다' : b.record === false ? '녹화하지 않은 방송입니다' : '올라온 녹화본이 없습니다';
      top = '<span class="p-chip">종료</span>';
      over = '<div class="p-cover"><div><b>방송이 끝났습니다</b><span>' + msg + '</span>' + (open ? '<a class="btn btn-outline" href="#/replays/' + r.id + '">다시보기 보기</a>' : '') + '</div></div>';
    }
    return '<div class="player" data-testid="player" id="player">' + img + over + '<div class="p-top">' + top + '</div>' + bar + '</div>';
  }
  function setMode(mode, root) {
    var p = D.Store.get('viewerPrefs'); p.mode = mode; D.Store.set('viewerPrefs', p);
    var d = $('#p-delay'); if (d) d.textContent = D.MODE[mode] + ' · ' + D.MODE_DELAY[mode];
    $$('[data-mode]', root).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-mode') === mode); });
    U.toast('시청 방식을 ' + D.MODE[mode] + '(으)로 바꿨습니다 · ' + D.MODE_DELAY[mode]);
  }
  function bindLivePlayer(b) {
    var p = $('#player'); if (!p) return;
    var paused = false, muted = false;
    p.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-p]'); if (!btn) return;
      var k = btn.getAttribute('data-p');
      if (k === 'play') {
        paused = !paused;
        btn.innerHTML = icon(paused ? 'play' : 'pause'); btn.setAttribute('aria-label', paused ? '재생' : '일시정지');
        var c = $('.p-cover.pause', p);
        if (paused && !c) { c = document.createElement('div'); c.className = 'p-cover pause'; c.innerHTML = '<div><b>일시정지됨</b><span>다시 재생하면 실시간 위치로 이어집니다</span></div>'; p.insertBefore(c, $('.p-top', p)); }
        if (!paused && c) c.remove();
      }
      if (k === 'mute') { muted = !muted; btn.innerHTML = icon(muted ? 'mute' : 'vol'); btn.setAttribute('aria-label', muted ? '소리 켜기' : '음소거'); U.toast(muted ? '소리를 껐습니다' : '소리를 켰습니다'); }
      if (k === 'full') { try { if (document.fullscreenElement) document.exitFullscreen(); else if (p.requestFullscreen) p.requestFullscreen().catch(function () {}); } catch (err) { /* 무시 */ } }
    });
    U.every(1000, function () {
      var t = $('#p-time'); if (t) t.textContent = F.clock(D.elapsed(D.bc(b.id) || b));
    });
  }

  /* ---------- 채팅 ---------- */
  function msgHtml(m) {
    return '<li class="msg' + (m.mine ? ' mine' : '') + '"><span class="tm">' + esc(m.t) + '</span>' + (m.host ? '<span class="badge b-zinc role">강사</span>' : '') + '<span class="who">' + esc(m.name) + '</span><span class="tx">' + esc(m.text) + '</span>' + '</li>';
  }
  function noticeHtml(c, canPin) {
    if (c.notice) {
      return '<div class="notice" id="notice">' + icon('pin') + '<div class="n-body"><b>고정 공지</b><span id="notice-text">' + esc(c.notice) + '</span></div>' +
        (canPin ? '<div class="n-acts"><button type="button" class="btn btn-plain" data-n="edit">변경</button><button type="button" class="btn btn-plain" data-n="off">해제</button></div>' : '') + '</div>';
    }
    return canPin ? '<div class="notice" id="notice">' + icon('pin') + '<div class="n-body"><b>고정 공지 없음</b><span class="muted">채팅 맨 위에 공지를 고정할 수 있습니다</span></div><div class="n-acts"><button type="button" class="btn btn-plain" data-n="edit">공지 고정</button></div></div>' : '<div id="notice" hidden></div>';
  }
  function chatPanel(b, opts) {
    opts = opts || {};
    var c = D.chat(b.id), sess = D.Store.get('session');
    var canChat = sess.user || D.settings(b.tenant).chatWho === 'all';
    var form = b.status !== 'live' ? '<div class="chat-form"><p class="text">' + (b.status === 'scheduled' ? '방송이 시작되면 채팅을 쓸 수 있습니다' : '방송이 끝나 채팅이 닫혔습니다') + '</p></div>'
        : !canChat ? '<div class="chat-form"><p class="text">로그인한 회원만 채팅할 수 있습니다. <a class="inline-link" href="#/login">로그인</a></p></div>'
      : '<form class="chat-form" id="chat-form" autocomplete="off"><div class="line"><label class="sr-only" for="chat-in">채팅 메시지</label><input class="input" id="chat-in" data-testid="chat-input" maxlength="200" placeholder="메시지 보내기"><button type="submit" class="btn btn-primary" id="chat-send" disabled>보내기</button></div><p class="err info" id="chat-note" role="status"></p></form>';
    return '<section class="chat" aria-label="채팅" id="chat">' +
      '<div class="chat-head"><h2 class="h2">' + (opts.title || '채팅') + '</h2><span class="meta" id="chat-count">메시지 ' + F.num(c.messages.length) + '건</span></div>' +
      noticeHtml(c, opts.canPin) +
      '<ul class="chat-log" id="chat-log" role="log" aria-live="polite" aria-label="채팅 메시지" tabindex="0">' + (c.messages.length ? c.messages.map(msgHtml).join('') : '<li class="empty-li" id="chat-empty">' + (b.status === 'scheduled' ? '방송이 시작되면 시청자 메시지가 여기에 보입니다' : '아직 메시지가 없습니다') + '</li>') + '</ul>' +
      form + '</section>';
  }
  function bindChat(b, opts) {
    opts = opts || {};
    var log = $('#chat-log'); if (!log) return;
    log.scrollTop = log.scrollHeight;
    function refreshCount() { var c = D.chat(b.id); var n = $('#chat-count'); if (n) n.textContent = '메시지 ' + F.num(c.messages.length) + '건'; }
    function append(m) {
      var atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
      var em = $('#chat-empty'); if (em) em.remove();
      log.insertAdjacentHTML('beforeend', msgHtml(m));
      if (atBottom || m.mine) log.scrollTop = log.scrollHeight;
      refreshCount();
    }
    var form = $('#chat-form');
    if (form) {
      var inp = $('#chat-in'), send = $('#chat-send'), note = $('#chat-note');
      inp.addEventListener('input', function () { send.disabled = !inp.value.trim(); });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = inp.value.trim(); if (!v) return;
        var r = D.mask(v, D.banned(b.tenant));
        var m = { t: D.nowLocal(), off: Math.round(D.elapsed(D.bc(b.id) || b)), name: opts.me, text: r.text, mine: true, masked: r.masked, host: !!opts.host };
        var c = D.chat(b.id); c.messages.push(m); D.saveChat(b.id, c);
        append(m);
        inp.value = ''; send.disabled = true;
        note.textContent = r.masked ? '금지어가 포함되어 일부가 ***로 가려졌습니다' : '';
        inp.focus();
      });
    }
    var nb = $('#chat');
    nb.addEventListener('click', function (e) {
      var a = e.target.closest('[data-n]'); if (!a) return;
      var k = a.getAttribute('data-n'), c = D.chat(b.id);
      if (k === 'off') {
        c.notice = null; D.saveChat(b.id, c); $('#notice').outerHTML = noticeHtml(c, true); U.toast('공지 고정을 해제했습니다');
      } else if (k === 'edit') {
        $('#notice').outerHTML = '<form class="notice" id="notice">' + icon('pin') + '<div class="n-body"><label class="sr-only" for="notice-in">고정할 공지</label><input class="input" id="notice-in" maxlength="80" value="' + esc(c.notice || '') + '" placeholder="고정할 공지를 입력하세요"></div><div class="n-acts"><button type="submit" class="btn btn-plain">고정</button><button type="button" class="btn btn-plain" data-n="cancel">취소</button></div></form>';
        var fi = $('#notice-in'); fi.focus();
        $('#notice').addEventListener('submit', function (ev) {
          ev.preventDefault(); var v = fi.value.trim(); if (!v) { fi.setAttribute('aria-invalid', 'true'); return; }
          var cc = D.chat(b.id); cc.notice = v; D.saveChat(b.id, cc); $('#notice').outerHTML = noticeHtml(cc, true); U.toast('공지를 채팅 맨 위에 고정했습니다');
        });
      } else if (k === 'cancel') {
        $('#notice').outerHTML = noticeHtml(c, true);
      }
    });
    if (b.status === 'live' && b.visibility !== 'private') {   // 비공개 방송에는 다른 시청자가 없다
      U.every(opts.interval || 4500, function () {
        var c = D.chat(b.id), pool = D.INCOMING[b.id] || D.INCOMING._default;
        c.cursor = c.cursor || 0;
        if (c.cursor >= pool.length) return;
        var r = D.mask(pool[c.cursor], D.banned(b.tenant));
        var m = { t: D.nowLocal(), off: Math.round(D.elapsed(D.bc(b.id) || b)), name: D.NAMES[(c.cursor * 5 + b.id.length) % D.NAMES.length], text: r.text, masked: r.masked };
        c.cursor++; c.messages.push(m); D.saveChat(b.id, c); append(m);
        var bb = D.bc(b.id); if (bb && bb.status === 'live') { var nv = Math.min(bb.capacity, bb.viewers + 1 + (c.cursor % 3)); bb = D.updateBc(b.id, { viewers: nv, peak: Math.max(bb.peak || 0, nv) }); var pv = $('#p-viewers'); if (pv) pv.innerHTML = icon('users', 's16') + '시청 ' + F.num(bb.viewers) + '명'; }
      });
    }
  }

  function notFound(home, label) {
    return '<div class="nf"><h1 class="h1" data-testid="page-title">페이지를 찾을 수 없습니다</h1><p class="text" style="margin-top:8px">주소가 바뀌었거나 삭제된 화면입니다.</p><a class="btn btn-primary" href="' + home + '">' + label + '</a></div>';
  }

  /* 녹화본의 채팅 기록 = 그 방송에서 오간 채팅 전체(재생 위치 off 포함, 녹화 길이를 넘지 않게) */
  function recChat(r) {
    return D.chat(r.bcId).messages.map(function (m) { return { off: Math.max(0, Math.min(r.dur, m.off || 0)), name: m.name, text: m.text, host: m.host, mine: m.mine, masked: m.masked }; })
      .sort(function (a, b) { return a.off - b.off; });
  }
  /* 녹화본의 평균 시청 시간은 그 방송의 집계와 같은 값 */
  function recAvg(r) { var s = D.session(D.bc(r.bcId)); return s ? s.avg : r.avgWatch || 0; }

  root.Common = { settleRecordings: settleRecordings, login: login, logout: logout, needLogin: needLogin, livePlayer: livePlayer, bindLivePlayer: bindLivePlayer, modeOf: modeOf, cover: cover, recAvg: recAvg, setMode: setMode, chatPanel: chatPanel, bindChat: bindChat, msgHtml: msgHtml, notFound: notFound, recChat: recChat };
})(window);
