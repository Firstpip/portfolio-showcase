/* 관리자·코치 뼈대: 메뉴, 권한에 따른 화면 열기, 로그인, 표 도구. */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, DATA = S.data, esc = S.esc, icon = S.icon;
  var N = S.admin = { screens: {} }, last = null, open = false;
  N.head = function (t, sub, acts, crumb) { return (crumb ? '<a class="crumb" href="#/' + crumb[0] + '">' + icon('back') + crumb[1] + '</a>' : '') + '<div class="ph"><div><h1 data-testid="screen-title" tabindex="-1">' + esc(t) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (acts ? '<div class="acts">' + acts + '</div>' : '') + '</div>'; };
  // cols: ['이름', '금액|num', '|act'] / rows: [[칸…]] 또는 {cls, at, c:[…]}
  N.table = function (cols, rows, cls) {
    var k = cols.map(function (c) { return c.split('|')[1] || ''; });
    return '<div class="tw"><table class="' + (cls || (cols.length > 3 ? 'cards' : '')) + '"><thead><tr>' + cols.map(function (c, i) { return '<th scope="col" class="' + k[i] + '">' + (c.split('|')[0] || '<span class="vh">' + (k[i] === 'viz' ? '그래프' : '작업') + '</span>') + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { var c = r.c || r; return '<tr class="' + (r.cls || '') + '">' + c.map(function (x, i) { return '<td class="' + k[i] + '" data-l="' + cols[i].split('|')[0] + '">' + x + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  };
  N.btn = function (label, act, o) { o = o || {}; return '<button type="button" class="btn ' + (o.cls || 'line') + '" data-act="' + act + '"' + (o.id !== undefined ? ' data-id="' + esc(o.id) + '"' : '') + (o.s ? ' data-s="' + esc(o.s) + '"' : '') + (o.testid ? ' data-testid="' + o.testid + '"' : '') + (o.view ? '' : ' data-edit') + (o.off ? ' disabled' : '') + (o.aria ? ' aria-label="' + esc(o.aria) + '"' : '') + '>' + (o.icon ? icon(o.icon) : '') + esc(label) + '</button>'; };
  N.chips = function (list, cur, act) { return '<div class="chips">' + list.map(function (x) { return '<button type="button" data-act="' + act + '" data-id="' + x[0] + '" data-k="' + act + '-' + x[0] + '" aria-pressed="' + (x[0] === cur) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>'; };
  N.pager = function (page, total, act) { var n = Math.max(1, Math.ceil(total / 20)); return '<div class="pager"><span>' + S.fmt.n(total) + '명 중 ' + (total ? (page * 20 + 1) + '~' + Math.min(total, page * 20 + 20) : 0) + '</span><button type="button" class="btn line sm" data-act="' + act + '" data-id="-1"' + (page ? '' : ' disabled') + '>이전</button><button type="button" class="btn line sm" data-act="' + act + '" data-id="1"' + (page < n - 1 ? '' : ' disabled') + '>다음</button></div>'; };
  N.save = function (label, act, id) { return '<button type="button" class="btn line" data-act="close">취소</button><button type="button" class="btn" data-submit data-act="' + act + '"' + (id !== undefined ? ' data-id="' + esc(id) + '"' : '') + '>' + label + '</button>'; };
  N.who = function () { return M.staffById(S.store.get().session.admin); };
  N.menus = function (staff) { return DATA.ADMIN_MENU.concat(DATA.COACH_MENU).map(function (g) { return [g[0], g[1].filter(function (m) { return M.perm(staff.role, m[0]) !== 'none'; })]; }).filter(function (g) { return g[1].length; }); };
  N.coachId = function () { return N.who().coach || 'seo'; };

  function side(staff, cur) {
    var m = M.metrics(), c = staff.coach, n = { risk: m.risk, missing: m.missing, qna: m.waiting, chats: S.store.get().threads.reduce(function (t, x) { return t + M.unread(x, 'admin'); }, 0), 'coach/chat': c ? S.store.get().threads.filter(function (t) { return t.coach === c; }).reduce(function (t, x) { return t + M.unread(x, 'coach'); }, 0) : 0 };
    return '<aside class="side' + (open ? ' open' : '') + '" id="side"><a class="brand" href="#/' + home(staff) + '">솔채 공채학습<small>' + (staff.role === 'coach' ? '코치 화면' : '관리자') + '</small></a><nav aria-label="주 메뉴" data-nav>' + N.menus(staff).map(function (g) { return '<h2>' + g[0] + '</h2>' + g[1].map(function (x) { return '<a href="#/' + x[0] + '" data-testid="menu-' + x[0] + '"' + (cur === x[0] ? ' aria-current="page"' : '') + '>' + icon(x[2]) + x[1] + (n[x[0]] ? '<span class="n">' + n[x[0]] + '</span>' : '') + '</a>'; }).join(''); }).join('') + '</nav><div class="me"><p><b>' + esc(staff.name) + '</b>' + DATA.ROLES[staff.role] + '</p><button type="button" class="iconbtn" data-act="logout" aria-label="로그아웃">' + icon('out') + '</button></div></aside>';
  }
  function home(staff) { var m = N.menus(staff); return m.length ? m[0][1][0][0] : 'login'; }
  N.home = home;

  R.paint = function () {
    var route = R.parse(), staff = N.who(), p = route.split('/'), name = p[0] === 'coach' ? p.slice(0, 2).join('/') : p[0], root = document.getElementById('root');
    var to = function (r) { history.replaceState(null, '', location.pathname + location.search + '#/' + r); return R.paint(); };
    if (!staff && name !== 'login') return to('login');
    if (name !== 'login' && (!N.screens[name] || M.perm(staff.role, name) === 'none')) { if (home(staff) === name) return to('login'); return to(home(staff)); }
    var changed = route !== last; if (changed) { last = route; R.ui = {}; S.close(); S.hush(true); open = false; }
    R.route = route; R.params = name.indexOf('coach/') === 0 ? p.slice(1) : p;
    var v = N.screens[name](R.params.slice(1), R.ui); if (v.redirect) return to(v.redirect);
    R.keep(function () {
      var keep = changed ? {} : R.snap(root), nav = root.querySelector('[data-nav]'), ny = nav ? nav.scrollTop : 0, y = scrollY;
      root.innerHTML = name === 'login' ? v.html : '<div class="mtop"><button type="button" class="iconbtn" data-act="nav" aria-label="메뉴 열기" aria-expanded="' + open + '">' + icon('menu') + '</button>솔채 공채학습</div><div class="shell' + (M.perm(staff.role, name) === 'view' ? ' ro' : '') + '">' + side(staff, name) + '<main class="main"><div data-testid="screen-body">' + v.html + '</div><footer class="foot"><span>시연용 프로토타입 · 샘플 데이터</span><a href="index.html#/home" data-testid="link-app">수강생 앱 열기</a></footer></main></div>';
      var nn = root.querySelector('[data-nav]'); if (nn) { nn.scrollTop = ny; var c = nn.querySelector('[aria-current=page]'); if (changed && c) { var a = c.offsetTop - nn.offsetTop; if (a < nn.scrollTop || a + 44 > nn.scrollTop + nn.clientHeight) nn.scrollTop = a - nn.clientHeight / 2; } }
      R.unsnap(root, keep); if (changed && !v.stay) scrollTo(0, 0); else scrollTo(0, y);
    });
    document.title = v.title + ' · 솔채 공채학습';
    if (v.after) v.after(root);
  };
  R.acts.nav = function () { open = !open; R.paint(); };
  R.acts.go = function (d) { R.go(d.id); };
  R.acts.logout = function () { S.confirm({ title: '로그아웃할까요?', lines: [N.who().name + ' 계정에서 나갑니다.'], ok: '로그아웃', onOk: function () { S.store.update(function (s) { s.session.admin = null; }, true); R.go('login'); } }); };

  N.screens.login = function () {
    return { title: '로그인', html: '<main class="lg"><div data-testid="screen-body"><p style="font-size:16px;font-weight:700;color:var(--ink)">솔채 공채학습</p><h1 data-testid="screen-title" tabindex="-1">관리자·코치 로그인</h1><form data-form>' + S.field({ name: 'email', label: '이메일', type: 'email', value: 'dahyun@solchae.example' }) + S.field({ name: 'pw', label: '비밀번호', type: 'password', value: 'sample-1215' }) + '<button type="button" class="btn" data-submit data-act="lg-go">로그인</button></form><h2 class="s">샘플 계정으로 들어가기</h2>' + M.staff().map(function (x) { return '<button type="button" class="acct" data-act="lg-as" data-id="' + x.id + '"' + (x.id === 'seo' ? ' data-testid="login-coach"' : '') + '><span><b>' + esc(x.name) + '</b> <span class="sub">' + DATA.ROLES[x.role] + '</span></span>' + icon('next') + '</button>'; }).join('') + '</div><footer class="foot"><span>시연용 프로토타입 · 샘플 데이터</span><a href="index.html#/home" data-testid="link-app">수강생 앱 열기</a></footer></main>' };
  };
  var enter = function (x) { S.store.update(function (s) { s.session.admin = x.id; }, true); R.go(home(x)); S.toast(x.name + ' · ' + S.josa(DATA.ROLES[x.role], '로') + ' 로그인했습니다'); };
  R.acts['lg-as'] = function (d) { enter(M.staffById(d.id)); };
  R.acts['lg-go'] = function (d, el) { var f = S.formOf(el), v = S.values(f), x = M.staff().find(function (y) { return y.email === v.email; }); if (S.errors(f, !x ? { email: '등록된 계정이 아닙니다.' } : v.pw ? {} : { pw: '비밀번호를 입력해 주세요.' })) return; enter(x); };

  N.start = function () {
    addEventListener('hashchange', R.paint); R.start(document.getElementById('layer')); S.store.subscribe(R.paint);
    DemoKit.reset({ onReset: function () { S.store.reset(); location.hash = '#/dashboard'; location.reload(); } });
    R.paint();
  };
})();
