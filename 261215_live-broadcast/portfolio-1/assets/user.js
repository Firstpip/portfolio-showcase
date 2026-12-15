/* 새김라이브 — 사용자 화면(index.html): 라이브·시청·방송하기·다시보기·로그인 */
(function () {
  'use strict';
  var D = window.Demo, U = window.UI, C = window.Common, esc = U.esc, icon = U.icon, $ = U.$, $$ = U.$$, F = D.fmt;
  /* 지금 보는 고객사 채널. 관리자 화면에서 고른 고객사와 같고, 다른 고객사의 방송 주소를 열면 그 채널로 바뀐다 */
  var TENANT, ME;
  function setChannel(id) { if (id !== D.Store.get('tenant')) D.Store.set('tenant', id); TENANT = id; ME = D.ACCOUNTS[id]; }
  setChannel(D.tenant(D.Store.get('tenant')).id);
  /* 공개 범위 판정: 'ok' 볼 수 있음 / 'login' 로그인 필요 / 'no' 볼 수 없음 */
  function access(x, query) {
    var sess = D.Store.get('session');
    if (query.preview && sess.admin) return 'ok';
    if (x.visibility === 'public') return 'ok';
    if (!sess.user) return 'login';
    return x.visibility === 'private' && x.host !== D.ACCOUNTS[x.tenant].name ? 'no' : 'ok';
  }
  function privateNote(x, query) {
    return x.visibility !== 'private' ? '' : '<p class="text" data-testid="preview-note" style="display:flex;gap:8px;margin-top:8px">' + icon('lock') + (query.preview ? '관리자 미리보기 · ' : '') + '비공개라 시청자 목록에는 보이지 않습니다</p>';
  }
  var app = document.getElementById('app');

  function channelBcs() { return D.broadcasts().filter(function (b) { return b.tenant === TENANT; }); }
  function listed() { return channelBcs().filter(function (b) { return b.visibility !== 'private'; }); }   // 시청자 목록에는 비공개를 넣지 않는다
  function byStart(a, b) { return a.start < b.start ? -1 : 1; }
  function cfg(current) {
    var sess = D.Store.get('session');
    var up = listed().filter(function (b) { return b.status === 'scheduled'; }).sort(byStart).slice(0, 4)
      .map(function (b) { return { href: '#/watch/' + b.id, title: b.title }; });
    return {
      head: '<div class="sb-item static">' + U.LOGO + '<span class="lbl">' + esc(D.tenant(TENANT).name) + '</span></div>',
      nav: [{ id: 'live', href: '#/', icon: 'live', label: '라이브' }, { id: 'replays', href: '#/replays', icon: 'replay', label: '다시보기' }, { id: 'studio', href: '#/studio', icon: 'studio', label: '방송하기' }],
      current: current, upcoming: up,
      bottom: [{ action: 'help', icon: 'help', label: '도움말' }],
      user: sess.user ? ME : null,
      footLink: '<a href="admin.html">관리자</a>'
    };
  }
  function page(current, content) { app.innerHTML = U.layout(cfg(current), content); }

  app.addEventListener('click', function (e) {
    var a = e.target.closest('[data-action]'); if (!a) return;
    var k = a.getAttribute('data-action');
    if (k === 'drawer') U.openDrawer();
    if (k === 'help') { U.closeDrawer(); U.helpDialog(TENANT); }
    if (k === 'account') {
      U.closeDrawer();
      U.menu(a, '<a class="menu-item" role="menuitem" href="admin.html">' + U.solid('swap') + '관리자 화면</a><div class="menu-div"></div><button type="button" class="menu-item" role="menuitem" data-v="logout">' + U.solid('logout') + '로그아웃</button>',
        a.classList.contains('sb-user') ? 'above-full' : 'right', function (v) { if (v === 'logout') { C.logout('user'); U.toast('로그아웃했습니다'); } });
    }
  });

  /* ---------- 행(Events 행 목록 형식) ---------- */
  function bcRow(b, i, tid) {
    var meta2 = b.status === 'live' ? U.metas('meta2', ['시청 ' + F.num(b.viewers) + '명', '최대 ' + F.num(b.capacity) + '명'], '/') : U.metas('meta2', ['최대 ' + F.num(b.capacity) + '명', D.VIS[b.visibility]]);
    return '<li data-testid="' + tid + '"' + (tid === 'upcoming-row' ? ' data-title="' + esc(b.title) + '"' : '') + '><hr class="hr' + (i ? ' soft' : '') + '"><div class="row-in"><div class="row-l">' +
      '<a class="thumb-a" href="#/watch/' + b.id + '" tabindex="-1" aria-hidden="true">' + U.thumb(b.img, 'thumb', 'bc-thumb') + '</a>' +
      '<div class="row-t"><div class="row-title"><a href="#/watch/' + b.id + '">' + esc(b.title) + '</a></div>' +
      U.metas('meta', [F.dt(b.start), U.who(b.host)]) + meta2 +
      '<div class="only-m">' + U.statusBadge(b.status, false) + '</div></div></div>' +
      '<div class="row-r">' + U.statusBadge(b.status, false) + '</div></div></li>';
  }
  function recRow(r, i) {
    var ready = r.status === 'ready';
    var href = '#/replays/' + r.id;
    var t = ready ? '<a href="' + href + '">' + esc(r.title) + '</a>' : '<span>' + esc(r.title) + '</span>';
    return '<li data-testid="bc-row"><hr class="hr' + (i ? ' soft' : '') + '"><div class="row-in"><div class="row-l">' +
      (ready ? '<a class="thumb-a" href="' + href + '" tabindex="-1" aria-hidden="true">' + U.thumb(r.img, 'thumb', 'bc-thumb') + '</a>' : '<div class="thumb-a">' + U.thumb(r.img, 'thumb', 'bc-thumb') + '</div>') +
      '<div class="row-t"><div class="row-title">' + t + '</div>' + U.metas('meta', [F.date(r.date), U.who(r.host)]) +
      (ready ? U.metas('meta2', ['길이 ' + F.dur(r.dur), '조회 ' + F.num(r.views) + '회']) : '<div class="meta2"><span style="display:inline-flex;align-items:center;gap:8px">녹화본 처리 중 <span class="progress" aria-hidden="true"><i data-prog></i></span></span></div>') +
      '<div class="only-m">' + (ready ? U.visBadge(r.visibility) : '<span class="badge b-zinc">처리 중</span>') + '</div></div></div>' +
      '<div class="row-r">' + (ready ? U.visBadge(r.visibility) : '<span class="badge b-zinc">처리 중</span>') + '</div></div></li>';
  }
  function publicRecs() {
    return C.settleRecordings().filter(function (r) { return r.tenant === TENANT && r.visibility !== 'private'; });
  }
  function watchProcessing() {
    var bars = $$('[data-prog]'); if (!bars.length) return;
    requestAnimationFrame(function () { bars.forEach(function (b) { b.style.width = '100%'; }); });
    var pending = D.recordings().filter(function (r) { return r.status === 'processing'; });
    var wait = Math.max.apply(null, pending.map(function (r) { return (r.readyAt || 0) - Date.now(); }).concat([0]));
    U.later(wait + 100, function () { C.settleRecordings(); window.dispatchEvent(new HashChangeEvent('hashchange')); });
  }

  /* ---------- S1 라이브 ---------- */
  function live() {
    var all = listed(), bio = D.settings(TENANT).bio;
    var lv = all.filter(function (b) { return b.status === 'live'; }).sort(byStart);
    var up = all.filter(function (b) { return b.status === 'scheduled'; }).sort(byStart);
    var recs = publicRecs().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 3);
    page('live',
      '<h1 class="h1" data-testid="page-title">라이브</h1>' + (bio ? '<p class="text" id="ch-bio" style="margin-top:4px">' + esc(bio) + '</p>' : '') +
      '<section class="sec" style="margin-top:32px"><h2 class="h2" data-testid="first-content"><span data-testid="section-title">지금 방송 중</span></h2>' +
      (lv.length ? '<ul class="rows tight">' + lv.map(function (b, i) { return bcRow(b, i, 'bc-row'); }).join('') + '</ul>' : '<p class="text" style="margin-top:16px">지금 방송 중인 방송이 없습니다. 아래 예정 방송을 확인하세요.</p>') + '</section>' +
      '<section class="sec"><h2 class="h2">예정 방송</h2>' +
      (up.length ? '<ul class="rows tight">' + up.map(function (b, i) { return bcRow(b, i, 'upcoming-row'); }).join('') + '</ul>' : '<p class="text" style="margin-top:16px">예정된 방송이 없습니다.</p>') + '</section>' +
      '<section class="sec"><div class="sec-head"><h2 class="h2">최근 다시보기</h2><a class="btn btn-plain" href="#/replays">모두 보기' + icon('chevR', 's16') + '</a></div>' +
      (recs.length ? '<ul class="rows tight">' + recs.map(recRow).join('') + '</ul>' : '<p class="text" style="margin-top:16px">아직 녹화본이 없습니다. 방송을 마치면 자동으로 여기에 올라옵니다.</p>') + '</section>');
    watchProcessing();
  }

  /* ---------- S2 시청 ---------- */
  function info(b) {
    return '<dl class="dl" data-testid="detail-list"><dt>공개 범위</dt><dd>' + U.visBadge(b.visibility) + '</dd><dt>최대 시청 인원</dt><dd class="num">' + F.num(b.capacity) + '명</dd>' +
      '<dt>시청 방식</dt><dd>' + D.modeText(b) + '</dd>' +
      '<dt>다시보기</dt><dd>' + (b.record === false ? '녹화하지 않는 방송입니다' : b.status === 'ended' ? '방송 종료 뒤 녹화본으로 정리됩니다' : '방송이 끝나면 녹화본이 다시보기에 올라갑니다') + '</dd></dl>';
  }
  function watch(id, query) {
    var b = D.bc(id); if (!b) return nf();
    var can = access(b, query);
    if (can === 'no') return nf();
    setChannel(b.tenant);
    if (can === 'login') { C.needLogin('user'); return; }
    var mode = C.modeOf(b), sess = D.Store.get('session');
    var isHost = sess.user && b.host === ME.name;
    var pick = b.mode === 'auto' || !b.mode;
    var tools = (b.status === 'live' ? (pick ? '<div class="seg" role="group" aria-label="시청 방식">' + ['auto', 'low', 'hls'].map(function (k) { return '<button type="button" data-mode="' + k + '" aria-pressed="' + (mode === k) + '">' + icon('check') + D.MODE[k] + '</button>'; }).join('') + '</div>' : '<span class="text">시청 방식 · ' + D.MODE[b.mode] + '만 사용</span>') +
      '<button type="button" class="icon-btn" data-action="help" aria-label="시청 방식 안내">' + icon('help') + '</button>' : '') +
      '<span class="grow"></span><button type="button" class="btn btn-outline" data-copy-link>' + icon('link') + '<span class="lbl">링크 복사</span></button>';
    page(null, '<a class="back" href="#/">' + icon('chevL', 's16') + '라이브</a>' +
      '<div class="watch1"><div class="w-play" data-testid="first-content">' + C.livePlayer(b) + '</div>' +
      C.chatPanel(b, { canPin: isHost }) +
      '<div class="w-info"><div class="dh-tt"><h1 class="h1" data-testid="page-title">' + esc(b.title) + '</h1>' + U.statusBadge(b.status) + '</div>' +
      U.metas('dh-meta', [U.who(b.host), F.dt(b.start) + (b.status === 'live' ? ' 시작' : '')]) + privateNote(b, query) +
      '<div class="under">' + tools + '</div>' +
      (b.desc ? '<p class="text" style="margin-top:16px">' + esc(b.desc) + '</p>' : '') +
      '<div style="margin-top:24px">' + info(b) + '</div></div></div>');
    C.bindLivePlayer(b);
    C.bindChat(b, { me: sess.user ? ME.name : '비회원', host: isHost });
    $$('.seg [data-mode]').forEach(function (btn) { btn.addEventListener('click', function () { C.setMode(btn.getAttribute('data-mode'), document); }); });
    var cl = $('[data-copy-link]'); if (cl) cl.addEventListener('click', function () { U.copyText('https://live.' + TENANT + '.example/watch/' + b.id, cl); U.toast('시청 링크를 복사했습니다'); });
  }

  /* ---------- S3 방송하기(송출 스튜디오) ---------- */
  function studio() {
    if (C.needLogin('user')) return;
    var st = D.Store.get('studio');
    var cands = channelBcs().filter(function (b) { return b.status !== 'ended' && b.host === ME.name; }).sort(function (a, b) { return (a.status === 'live') - (b.status === 'live') || (a.start < b.start ? -1 : 1); });
    var b = D.bc(st.bc);
    if (!b || b.status === 'ended' || b.tenant !== TENANT || b.host !== ME.name) { b = cands.filter(function (x) { return x.status === 'scheduled'; })[0] || cands[0]; st.bc = b ? b.id : null; D.Store.set('studio', st); }
    if (!b) { page('studio', '<h1 class="h1" data-testid="page-title">방송하기</h1><p class="text" data-testid="first-content" style="margin-top:16px">' + esc(ME.name) + ' 강사에게 배정된 방송이 없습니다. 관리자에게 방송 만들기를 요청하세요.</p>'); return; }
    var isLive = b.status === 'live';
    var sel = '<div><label class="sr-only" for="st-bc">송출할 방송</label><select class="input" id="st-bc">' + cands.map(function (x) { return '<option value="' + x.id + '"' + (x.id === b.id ? ' selected' : '') + '>' + esc(x.title) + (x.status === 'live' ? ' · 방송 중' : '') + '</option>'; }).join('') + '</select></div>';
    var tabs = '<div class="tabs" role="tablist" aria-label="송출 방식"><button type="button" class="tab" role="tab" data-tab="browser" aria-selected="' + (st.tab === 'browser') + '">브라우저로 송출</button><button type="button" class="tab" role="tab" data-tab="obs" aria-selected="' + (st.tab === 'obs') + '">OBS 등 외부 프로그램</button></div>';
    var first = '<div class="st-first" data-testid="first-content"><div class="st-sel">' + sel + '</div><div class="st-tabs">' + tabs + '</div></div>';
    var head = '<div class="dh-tt"><h1 class="h1" data-testid="page-title">방송하기</h1>' + U.statusBadge(b.status) + '</div>' + U.metas('dh-meta', [esc(b.title), U.who(b.host), F.dt(b.start) + (isLive ? ' 시작' : '')]);
    var action = isLive ? '<button type="button" class="btn btn-outline danger" id="st-stop">' + icon('x') + '방송 종료</button>'
      : '<button type="button" class="btn btn-primary" id="st-start" data-testid="primary-action">' + icon('live') + '방송 시작</button>';
    var summary = isLive ? liveKpis(b) : '<dl class="dl"><dt>송출 방식</dt><dd>' + (st.tab === 'browser' ? '브라우저(설치 없음)' : '외부 프로그램 · RTMP 또는 WHIP') + '</dd><dt>시청 화면 지연</dt><dd>' + D.MODE[b.mode] + ' · ' + D.MODE_DELAY[b.mode] + '</dd><dt>녹화</dt><dd>' + (b.record !== false ? '방송을 마치면 다시보기에 자동으로 올라갑니다' : '녹화하지 않음') + '</dd></dl>';
    var html = head + first +
      '<div class="studio2"><div class="st-set">' +
      (st.tab === 'browser' ? deviceRows(st) : obsPanel(b, st)) +
      '<div class="st-go">' + action + '<span class="text">' + (isLive ? (b.visibility === 'private' ? '비공개 방송이라 관리자와 강사만 볼 수 있습니다' : '시청자에게 ' + D.MODE_DELAY[b.mode] + '로 전달되고 있습니다') : b.visibility === 'private' ? '비공개 방송이라 시청자 목록에는 나타나지 않습니다' : '미리보기를 확인한 뒤 누르면 시청 화면에 LIVE로 나타납니다') + '</span></div><p class="err" id="st-err" role="alert"></p>' +
      summary + '</div><div class="pv">' + preview(b, st) + '</div>' + C.chatPanel(b, { canPin: true, title: '채팅 미리보기' }) + '</div>';
    page('studio', html);
    bindStudio(b, st);
  }
  function preview(b, st) {
    var isLive = b.status === 'live', via = isLive ? b.via || 'browser' : st.tab;   // 방송 중에는 실제 송출 방식의 화면을 보인다
    var inner, chips = [], cam = ME.img ? 'studio-camera' : b.img, usb = st.camDev === 'usb';
    var camImg = function (alt) { return cam ? '<img class="' + (usb ? 'cam-usb' : '') + '" src="' + D.img(cam) + '" alt="' + alt + '">' : C.cover(b.tenant); };
    if (via === 'obs') {
      inner = st.obsChecks >= 2 || isLive ? camImg('외부 프로그램에서 받은 송출 화면') : '<div class="p-off"><div>' + icon('signal') + '<span>외부 프로그램 신호를 기다리는 중</span></div></div>';
    } else if (st.screen) {
      inner = '<div class="slide" role="img" aria-label="공유 중인 발표 화면"><span class="s-title"></span><span class="s-bars"><i style="height:38%"></i><i style="height:62%"></i><i style="height:48%"></i><i style="height:84%"></i><i style="height:70%"></i></span><span class="s-c1"></span><span class="s-c2"></span><span class="s-line" style="top:72%"></span><span class="s-line" style="top:78%;right:18%"></span></div>' +
        (st.cam ? '<div class="pip">' + camImg('카메라 화면') + '</div>' : '');
    } else if (st.cam) {
      inner = camImg('카메라 미리보기 · ' + CAMS[st.camDev]);
    } else {
      inner = '<div class="p-off"><div>' + icon('camOff') + '<span>카메라와 화면 공유가 모두 꺼져 있습니다</span></div></div>';
    }
    chips.push(isLive ? '<span class="p-chip live" data-testid="live-badge">LIVE</span><span class="p-chip" id="st-clock">' + F.clock(D.elapsed(b)) + '</span>' : '<span class="p-chip">미리보기 · 송출 전</span>');
    if (via === 'browser' && st.cam) chips.push('<span class="p-chip" id="pv-cam">' + CAMS[st.camDev] + '</span>');
    if (via === 'browser') chips.push('<span class="p-chip">' + (st.mic ? icon('mic', 's16') + '<span class="meter" aria-label="마이크 입력 수준"><i class="on" style="height:6px"></i><i class="on" style="height:10px"></i><i class="on" style="height:14px"></i><i style="height:10px"></i><i style="height:6px"></i></span>' : icon('micOff', 's16') + '마이크 꺼짐') + '</span>');
    return '<div class="player" data-testid="player" id="st-preview">' + inner + '<div class="p-top">' + chips.join('') + '</div></div>';
  }
  var CAMS = { builtin: '내장 카메라(HD)', usb: 'USB 카메라' };
  var DEV = [
    { k: 'cam', on: 'cam', off: 'camOff', label: '카메라' },
    { k: 'mic', on: 'mic', off: 'micOff', label: '마이크' },
    { k: 'screen', on: 'screen', off: 'screen', label: '화면 공유' }
  ];
  function deviceRows(st) {
    var rows = DEV.map(function (d) {
      var on = !!st[d.k];
      var extra = d.k === 'cam' ? '<label class="sr-only" for="st-cam">카메라 선택</label><select class="input" id="st-cam" style="max-width:280px">' + Object.keys(CAMS).map(function (c) { return '<option value="' + c + '"' + (st.camDev === c ? ' selected' : '') + '>' + CAMS[c] + '</option>'; }).join('') + '</select>'
        : d.k === 'mic' ? '<div class="mic-lv"><span class="meter lg" aria-hidden="true"><i class="' + (on ? 'on' : '') + '" style="height:6px"></i><i class="' + (on ? 'on' : '') + '" style="height:10px"></i><i class="' + (on ? 'on' : '') + '" style="height:14px"></i><i class="' + (on ? 'on' : '') + '" style="height:18px"></i><i style="height:14px"></i><i style="height:10px"></i></span>' + (on ? '입력 수준 보통 · 기본 마이크' : '마이크가 꺼져 있습니다') + '</div>'
        : '<p class="text">' + (on ? '전체 화면을 공유하고 있습니다. 카메라는 오른쪽 아래 작은 화면으로 함께 나갑니다.' : '발표 자료 창이나 전체 화면을 시청자에게 보여 줍니다') + '</p>';
      return '<div class="srow"><div class="s-name">' + icon(on ? d.on : d.off) + d.label + '</div>' +
        '<div class="sw-wrap"><span class="sw-label" aria-hidden="true">' + (on ? '켜짐' : '꺼짐') + '</span><button type="button" class="switch" role="switch" data-testid="device-toggle" data-dev="' + d.k + '" aria-pressed="' + on + '" aria-checked="' + on + '" aria-label="' + d.label + '"><span class="tr"></span></button></div>' +
        '<div class="s-extra">' + extra + '</div></div>';
    }).join('');
    return '<h2 class="h2" data-testid="section-title">송출 장치</h2><p class="text">설치 없이 브라우저에서 카메라·마이크·화면을 보냅니다.</p><div style="margin-top:8px">' + rows + '</div>';
  }
  function liveKpis(b) {
    return '<div class="kpis k3 st-kpis" style="margin-top:0">' +
      '<div><hr class="hr"><div class="kpi-l">경과 시간</div><div class="kpi-v num" id="k-el" data-testid="kpi-value">' + F.clock(D.elapsed(b)) + '</div></div>' +
      '<div><hr class="hr"><div class="kpi-l">시청자</div><div class="kpi-v num" id="k-vw">' + F.num(b.viewers) + '명</div></div>' +
      '<div><hr class="hr"><div class="kpi-l">송출 상태</div><div class="kpi-v num" id="k-br">2.8Mbps</div><div class="kpi-s"><span class="badge b-lime">양호</span>끊김 0회</div></div></div>';
  }
  function obsPanel(b, st) {
    var live = b.status === 'live', other = live && b.via !== 'obs', ok = !other && (live || st.obsChecks >= 2);
    var msg = other ? '<span class="badge b-zinc">브라우저로 송출 중</span> 외부 프로그램은 방송을 마친 뒤 쓸 수 있습니다'
      : ok ? '<span class="badge b-lime">' + icon('check', 's16') + '신호 받는 중</span> 4.5Mbps · 1920×1080 · 30fps'
      : st.obsChecks === 1 ? '<span class="badge b-pink">' + icon('alert', 's16') + '아직 신호가 없습니다</span> 송출 프로그램에서 방송 시작을 누르세요' : '<span class="badge b-zinc">연결 전</span> 위 주소와 키를 송출 프로그램에 넣으세요';
    return '<div style="margin-top:16px"><dl class="dl" data-testid="detail-list">' +
      '<dt>RTMP 서버 주소</dt><dd class="dd-flex"><span class="mono">rtmp://ingest.saegim.example/live</span><button type="button" class="btn btn-outline" data-copy="rtmp://ingest.saegim.example/live">' + icon('copy') + '<span class="lbl">복사</span></button></dd>' +
      '<dt>WHIP 주소</dt><dd class="dd-flex"><span class="mono">https://ingest.saegim.example/whip/' + b.id + '</span><button type="button" class="btn btn-outline" data-copy="https://ingest.saegim.example/whip/' + b.id + '">' + icon('copy') + '<span class="lbl">복사</span></button></dd>' +
      '<dt>송출 키</dt><dd class="dd-flex"><span class="mono" data-testid="stream-key" id="st-key">' + maskKey(b.streamKey) + '</span><button type="button" class="btn btn-outline" data-copy="' + esc(b.streamKey) + '">' + icon('copy') + '<span class="lbl">복사</span></button></dd>' +
      '<dt>권장 설정</dt><dd>1920×1080 · 30fps · 4,500kbps · 키프레임 2초</dd>' +
      '<dt>연결 상태</dt><dd class="dd-flex"><span id="obs-msg" role="status">' + msg + '</span>' + (other ? '' : '<button type="button" class="btn btn-outline" id="obs-check">' + icon('refresh') + '연결 확인</button>') + '</dd></dl></div>';
  }
  function maskKey(k) { return '••••••••••••' + String(k).slice(-4); }
  function bindStudio(b, st) {
    function save() { D.Store.set('studio', st); }
    var sel = $('#st-bc'); if (sel) sel.addEventListener('change', function () { st.bc = sel.value; st.obsChecks = 0; save(); studio(); });
    var cs = $('#st-cam'); if (cs) cs.addEventListener('change', function () { st.camDev = cs.value; save(); studio(); $('#st-cam').focus(); U.toast('카메라를 ' + CAMS[st.camDev] + '(으)로 바꿨습니다'); });
    $$('[data-tab]').forEach(function (t) { t.addEventListener('click', function () { st.tab = t.getAttribute('data-tab'); save(); studio(); var n = $('[data-tab="' + st.tab + '"]'); if (n) n.focus(); }); });
    $$('[data-dev]').forEach(function (t) {
      t.addEventListener('click', function () {
        var k = t.getAttribute('data-dev'); st[k] = !st[k]; save(); studio();
        var n = $('[data-dev="' + k + '"]'); if (n) n.focus();
        U.toast({ cam: '카메라', mic: '마이크', screen: '화면 공유' }[k] + (st[k] ? '를 켰습니다' : '를 껐습니다'));
      });
    });
    $$('[data-copy]').forEach(function (c) { c.addEventListener('click', function () { U.copyText(c.getAttribute('data-copy'), c); }); });
    var oc = $('#obs-check'); if (oc) oc.addEventListener('click', function () { st.obsChecks = Math.min(2, (st.obsChecks || 0) + 1); save(); studio(); var n = $('#obs-check'); if (n) n.focus(); });
    var start = $('#st-start');
    if (start) start.addEventListener('click', function () {
      var err = $('#st-err');
      if (st.tab === 'browser' && !st.cam && !st.screen) { err.innerHTML = icon('alert', 's16') + '카메라나 화면 공유 중 하나 이상을 켜세요'; return; }
      if (st.tab === 'obs' && st.obsChecks < 2) { err.innerHTML = icon('alert', 's16') + '송출 프로그램 신호가 확인되어야 방송을 시작할 수 있습니다 · 연결 확인을 누르세요'; return; }
      /* 예정보다 일찍 시작해도 시작 일시는 실제로 시작한 지금으로 바뀐다 */
      D.updateBc(b.id, { status: 'live', start: D.nowISO(), startedReal: Date.now(), via: st.tab, viewers: 0, peak: 0 });
      U.toast(b.visibility === 'private' ? '비공개 방송을 시작했습니다' : '방송을 시작했습니다 · 라이브 목록에 나타납니다');
      studio();
    });
    var stop = $('#st-stop');
    if (stop) stop.addEventListener('click', function () {
      U.confirmDlg('방송을 끝낼까요?', '시청자 화면이 종료 안내로 바뀝니다. ' + (b.record === false ? '자동 녹화를 꺼 둔 방송이라 녹화본은 남지 않습니다.' : '지금까지의 방송은 자동으로 녹화본이 되어 다시보기에 올라갑니다.'), '방송 종료', function () { endBroadcast(b.id); });
    });
    if (b.status === 'live') {
      U.every(1000, function () {
        var cur = D.bc(b.id); if (!cur || cur.status !== 'live') return;
        var el = $('#k-el'); if (el) el.textContent = F.clock(D.elapsed(cur));
        var ck = $('#st-clock'); if (ck) ck.textContent = F.clock(D.elapsed(cur));
      });
      U.every(2000, function () {
        var cur = D.bc(b.id); if (!cur || cur.status !== 'live') return;
        if (cur.visibility !== 'private' && cur.viewers < cur.capacity * 0.62) { var add = 3 + Math.floor(Math.random() * 7); cur = D.updateBc(b.id, { viewers: cur.viewers + add, peak: Math.max(cur.peak, cur.viewers + add) }); }
        var vw = $('#k-vw'); if (vw) vw.textContent = F.num(cur.viewers) + '명';
        var br = $('#k-br'); if (br) br.textContent = (2.6 + Math.random() * 0.5).toFixed(1) + 'Mbps';
      });
    }
    C.bindChat(b, { me: ME.name, host: true, interval: 6000 });
  }
  function endBroadcast(id) {
    var b = D.bc(id); if (!b) return;
    var secs = Math.max(Math.round(D.elapsed(b)), 61), avg = D.session(b).avg;
    D.updateBc(id, { status: 'ended', dur: secs, lastViewers: b.viewers, viewers: 0 });
    var st = D.Store.get('studio'); st.obsChecks = 0; D.Store.set('studio', st);
    if (b.record === false) { U.toast('방송을 종료했습니다 · 녹화하지 않는 방송입니다'); location.hash = '#/'; return; }
    var list = D.recordings();
    var max = list.reduce(function (m, r) { var n = Number(r.id.slice(2)); return n > m ? n : m; }, 2041);
    /* 공개 범위는 '자동 녹화 설정' 값. 비공개 방송의 녹화본은 항상 비공개 */
    var vis = b.visibility === 'private' ? 'private' : D.settings(b.tenant).recVisibility || b.visibility;
    var r = { id: 'r-' + (max + 1), tenant: b.tenant, bcId: b.id, title: b.title, host: b.host, date: D.TODAY, dur: secs, size: Math.max(0.1, Math.round(secs / 3600 * 1.3 * 10) / 10), views: 0, avgWatch: avg, visibility: vis, img: b.img, status: 'processing', readyAt: Date.now() + 2600 };
    list.unshift(r); D.saveRecordings(list);
    U.toast('방송을 종료했습니다 · 녹화본을 처리하고 있습니다');
    setTimeout(function () {
      C.settleRecordings();
      U.toast(vis === 'private' ? '녹화본을 비공개로 저장했습니다 · 목록에는 보이지 않습니다' : '녹화본이 다시보기에 올라갔습니다', { label: '다시보기 열기', onClick: function () { location.hash = '#/replays/' + r.id; } });
      if (/^#\/(replays)?$/.test(location.hash) || location.hash === '') window.dispatchEvent(new HashChangeEvent('hashchange'));
    }, 2700);
    location.hash = '#/replays';
  }

  /* ---------- S4 다시보기 ---------- */
  var replayQuery = { q: '', sort: 'new' };
  function replays() {
    var html = '<div class="ph"><div class="ph-left"><h1 class="h1" data-testid="page-title">다시보기</h1>' +
      '<div class="ph-tools" data-testid="first-content"><label class="search"><span class="sr-only">녹화본 검색</span>' + icon('search') + '<input class="input" type="search" id="rp-q" data-testid="list-search" placeholder="제목이나 강사로 찾기" value="' + esc(replayQuery.q) + '"></label>' +
      '<div><label class="sr-only" for="rp-sort">정렬</label><select class="input" id="rp-sort"><option value="new">최신순</option><option value="views">조회순</option><option value="title">제목순</option></select></div></div></div></div>' +
      '<div id="rp-list"></div>';
    page('replays', html);
    $('#rp-sort').value = replayQuery.sort;
    function draw() {
      var q = replayQuery.q.trim();
      var list = publicRecs().filter(function (r) { return !q || r.title.indexOf(q) >= 0 || r.host.indexOf(q) >= 0; });
      list.sort(function (a, b) { return replayQuery.sort === 'views' ? b.views - a.views : replayQuery.sort === 'title' ? a.title.localeCompare(b.title, 'ko') : (a.date < b.date ? 1 : a.date > b.date ? -1 : (a.id < b.id ? 1 : -1)); });
      $('#rp-list').innerHTML = list.length ? '<ul class="rows">' + list.map(recRow).join('') + '</ul>'
        : '<div class="empty"><hr class="hr" style="margin-bottom:40px"><p class="h2">' + (q ? '‘' + esc(q) + '’에 맞는 녹화본이 없습니다' : '아직 녹화본이 없습니다') + '</p><p class="text">' + (q ? '다른 낱말로 찾거나 검색어를 지우세요.' : '방송을 마치면 자동으로 여기에 올라옵니다.') + '</p>' + (q ? '<button type="button" class="btn btn-outline" id="rp-clear" style="margin-top:16px">검색어 지우기</button>' : '') + '</div>';
      var cl = $('#rp-clear'); if (cl) cl.addEventListener('click', function () { replayQuery.q = ''; $('#rp-q').value = ''; draw(); $('#rp-q').focus(); });
      watchProcessing();
    }
    $('#rp-q').addEventListener('input', function () { replayQuery.q = this.value; draw(); });
    $('#rp-sort').addEventListener('change', function () { replayQuery.sort = this.value; draw(); });
    draw();
  }

  /* ---------- S5 다시보기 재생 ---------- */
  function replay(id, query) {
    C.settleRecordings();
    var r = D.rec(id); if (!r) return nf();
    var can = access(r, query);
    if (can === 'no') return nf();
    setChannel(r.tenant);
    if (can === 'login') { C.needLogin('user'); return; }
    if (r.status !== 'ready') { page('replays', '<h1 class="h1" data-testid="page-title">' + esc(r.title) + '</h1><p class="text" style="margin-top:8px">녹화본을 처리하고 있습니다. 끝나면 이 화면에서 바로 열립니다.</p>'); U.later(Math.max(0, r.readyAt - Date.now()) + 100, function () { window.dispatchEvent(new HashChangeEvent('hashchange')); }); return; }
    var log = C.recChat(r);
    var pos = 0, playing = false;
    var player = '<div class="player" data-testid="player" id="player">' + (r.img ? '<img src="' + D.img(r.img) + '" alt="' + esc(r.title) + ' 녹화 화면">' : C.cover(r.tenant)) +
      '<div class="p-top"><span class="p-chip">' + icon('replay', 's16') + '다시보기</span><span class="p-chip">' + D.VIS[r.visibility] + '</span></div>' +
      '<div class="p-bar"><button type="button" class="icon-btn" id="rp-play" aria-label="재생">' + icon('play') + '</button>' +
      '<button type="button" class="icon-btn" id="rp-back" aria-label="10초 뒤로">' + icon('back10') + '</button><button type="button" class="icon-btn" id="rp-fwd" aria-label="10초 앞으로">' + icon('fwd10') + '</button>' +
      '<input class="seek" type="range" id="rp-seek" min="0" max="' + r.dur + '" value="0" step="1" aria-label="재생 위치">' +
      '<span class="p-txt" id="rp-time">' + F.dur(0) + ' / ' + F.dur(r.dur) + '</span>' +
      '<button type="button" class="icon-btn" data-p="full" id="rp-full" aria-label="전체 화면">' + icon('full') + '</button></div></div>';
    var logHtml = '<section class="chat" aria-label="채팅 기록"><div class="chat-head"><h2 class="h2">채팅 기록 <span class="meta num" id="rp-count" style="margin-left:4px">' + F.num(log.length) + '건</span></h2><button type="button" class="btn btn-plain" id="rp-csv">' + icon('download') + '내려받기</button></div>' +
      '<ul class="chat-log" role="list" aria-label="채팅 기록(시각을 누르면 그 위치로 이동)" tabindex="0">' + (log.length ? '' : '<li class="empty-li">이 방송에서 오간 채팅이 없습니다</li>') + log.map(function (m) {
        return '<li class="msg"><button type="button" class="btn btn-plain" data-seek="' + m.off + '" style="height:44px;margin:-10px 4px -10px -12px;font-variant-numeric:tabular-nums" aria-label="' + F.dur(m.off) + '로 이동">' + F.dur(m.off) + '</button>' + (m.host ? '<span class="badge b-zinc role">강사</span>' : '') + '<span class="who">' + esc(m.name) + '</span>' + esc(m.text) + '</li>';
      }).join('') + '</ul></section>';
    var dl = '<dl class="dl" data-testid="detail-list"><dt>길이</dt><dd class="num">' + F.dur(r.dur) + '</dd><dt>공개 범위</dt><dd>' + U.visBadge(r.visibility) + '</dd><dt>평균 시청 시간</dt><dd>' + (C.recAvg(r) ? F.mins(C.recAvg(r)) : '—') + '</dd><dt>채팅 기록</dt><dd class="num">' + F.num(log.length) + '건 · 시각을 누르면 그 위치로 이동합니다<span class="meta" style="display:block">내려받기는 ' + U.CSV_TEXT + '</span></dd></dl>';
    var back = '<a class="back" href="#/replays">' + icon('chevL', 's16') + '다시보기</a>';
    var html = back + '<div class="watch1"><div class="w-play" data-testid="first-content">' + player + '</div>' + logHtml +
      '<div class="w-info"><div class="dh-tt"><h1 class="h1" data-testid="page-title">' + esc(r.title) + '</h1>' + U.visBadge(r.visibility) + '</div>' +
      U.metas('dh-meta', [F.date(r.date), U.who(r.host), '조회 ' + F.num(r.views) + '회']) + privateNote(r, query) +
      '<section class="sec" style="margin-top:32px"><h2 class="h2" data-testid="section-title">녹화본 정보</h2><hr class="hr" style="margin-top:16px">' + dl + '</section></div></div>';
    page('replays', html);
    var seek = $('#rp-seek'), time = $('#rp-time'), play = $('#rp-play');
    function show() { seek.value = pos; seek.style.setProperty('--p', (pos / r.dur * 100) + '%'); time.textContent = F.dur(pos) + ' / ' + F.dur(r.dur); }
    function go(v) { pos = Math.max(0, Math.min(r.dur, Math.round(v))); show(); }
    play.addEventListener('click', function () { playing = !playing; play.innerHTML = icon(playing ? 'pause' : 'play'); play.setAttribute('aria-label', playing ? '일시정지' : '재생'); });
    $('#rp-back').addEventListener('click', function () { go(pos - 10); });
    $('#rp-fwd').addEventListener('click', function () { go(pos + 10); });
    seek.addEventListener('input', function () { go(Number(seek.value)); });
    $('#rp-full').addEventListener('click', function () { var p = $('#player'); try { if (document.fullscreenElement) document.exitFullscreen(); else p.requestFullscreen().catch(function () {}); } catch (e) { /* 무시 */ } });
    $$('[data-seek]').forEach(function (s) { s.addEventListener('click', function () { go(Number(s.getAttribute('data-seek'))); if (!playing) play.click(); U.toast(F.dur(pos) + ' 위치로 이동했습니다'); }); });
    $('#rp-csv').addEventListener('click', function () { U.chatCsv(r.bcId, r.id); });
    U.every(1000, function () { if (playing) { go(pos + 1); if (pos >= r.dur) play.click(); } });
    show();
  }

  function nf() { page(null, C.notFound('#/', '라이브로 가기')); }

  U.router([
    [/^\/$/, live],
    [/^\/watch\/([\w-]+)$/, function (m, q) { watch(m[0], q); }],
    [/^\/studio$/, studio],
    [/^\/replays$/, replays],
    [/^\/replays\/([\w-]+)$/, function (m, q) { replay(m[0], q); }],
    [/^\/login$/, function () { C.login({ key: 'user', email: ME.email, name: ME.name, home: '#/' }); }]
  ], nf, 'user');

  if (window.DemoKit && DemoKit.reset) DemoKit.reset({ onReset: function () { D.Store.clearAll(); sessionStorage.clear(); location.hash = '#/'; location.reload(); } });
})();
