/* 수강생 앱 뼈대: 화면 등록, 주소(#/…) → 화면, 상단·아래 탭, 휴대폰 틀 크기. */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, DATA = S.data, esc = S.esc, icon = S.icon;
  var A = S.app = { screens: {} };
  var depth = 0, lastRoute = null, el = {};
  A.LOCKED = ['lectures', 'lecture', 'materials', 'saved', 'exams', 'exam'];
  A.chev = icon('next');

  A.head = function (title, eye, lead) { return '<div class="head">' + (eye ? '<p class="eye">' + esc(eye) + '</p>' : '') + '<h1 data-testid="screen-title" tabindex="-1">' + esc(title) + '</h1>' + (lead ? '<p class="lead">' + esc(lead) + '</p>' : '') + '</div>'; };
  A.row = function (o) {   // {to, act, id, t, s, e, icon, cls}
    var tag = o.to ? 'a' : o.act ? 'button' : 'div', at = o.to ? ' href="#/' + o.to + '"' : o.act ? ' type="button" data-act="' + o.act + '" data-id="' + esc(o.id || '') + '"' : '';
    return '<li><' + tag + ' class="row ' + (o.cls || '') + '"' + at + (o.testid ? ' data-testid="' + o.testid + '"' : '') + '>' + (o.lead || '') + '<span class="m"><span class="t"' + (o.tt ? ' data-testid="' + o.tt + '"' : '') + '>' + esc(o.t) + '</span>' + (o.s ? '<span class="s">' + esc(o.s) + '</span>' : '') + (o.more || '') + '</span>' + (o.e ? '<span class="e">' + o.e + '</span>' : '') + (o.to || o.act ? A.chev : '') + '</' + tag + '></li>';
  };
  A.rows = function (list) { return '<ul class="rows">' + list.join('') + '</ul>'; };
  A.empty = function (text, label, to, act) { return '<div class="empty"><p>' + esc(text) + '</p>' + (label ? (to ? '<a class="btn line" href="#/' + to + '">' + esc(label) + '</a>' : '<button type="button" class="btn line" data-act="' + act + '">' + esc(label) + '</button>') : '') + '</div>'; };
  A.needPlan = function (title, text) { return { title: title, html: A.head(title) + A.empty(text, '학습 계획 만들기', 'setup') }; };

  function topBar(v) {
    var a = M.acct(), t = v.top || 'sub';
    if (t === 'none') return '';
    if (t === 'main') {
      var n = a.inbox.filter(function (x) { return !x.read; }).length;
      return '<header class="top"><span class="course">' + esc(M.student(a.id).cls) + '</span><a class="iconbtn alert-n" href="#/alerts" aria-label="알림 ' + n + '개">' + icon('bell') + (n ? '<b data-testid="alert-count">' + n + '</b>' : '') + '</a><a class="iconbtn" href="#/my" aria-label="내 정보">' + icon('user') + '</a></header>';
    }
    if (t === 'close') return '<header class="top sub"><button type="button" class="iconbtn" data-act="' + (v.closeAct || 'back') + '" aria-label="닫기">' + icon('x') + '</button><span class="ttl">' + esc(v.topText || '') + '</span>' + (v.right || '') + '</header>' + (v.progress !== undefined ? '<div class="prog"><i style="width:' + v.progress + '%"></i></div>' : '');
    return '<header class="top sub"><button type="button" class="iconbtn" data-act="back" aria-label="뒤로">' + icon('back') + '</button><span class="ttl">' + esc(v.topText || '') + '</span></header>';
  }
  var TABS = [['home', '홈', 'home'], ['roadmap', '로드맵', 'route'], ['lectures', '강의', 'play'], ['exams', '시험', 'edit'], ['all', '전체', 'menu']];
  function tabs(cur) { return '<nav class="tabs" aria-label="주 메뉴">' + TABS.map(function (t) { return '<a href="#/' + t[0] + '" data-testid="tab-' + t[0] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + icon(t[2]) + t[1] + '</a>'; }).join('') + '</nav>'; }

  R.paint = function () {
    var route = R.parse() || 'home', p = route.split('/'), name = p[0], s = S.store.get(), changed = route !== lastRoute;
    if (!s.session.app && name !== 'login') { history.replaceState(null, '', location.pathname + location.search + '#/login'); route = 'login'; p = ['login']; name = 'login'; changed = route !== lastRoute; }
    if (!A.screens[name]) { history.replaceState(null, '', location.pathname + location.search + '#/home'); route = 'home'; p = ['home']; name = 'home'; changed = true; }
    if (changed) { if (A.leave) { A.leave(); A.leave = null; } if (lastRoute !== null) depth++; lastRoute = route; R.ui = {}; S.close(); S.hush(true); }
    R.route = route; R.params = p;
    var v = s.session.app && M.locked(s.session.app) && A.LOCKED.indexOf(name) >= 0 && !(name === 'exam' && p[2] === 'result') ? A.lockScreen(name) : A.screens[name](p.slice(1), R.ui);
    if (v.redirect) { history.replaceState(null, '', location.pathname + location.search + '#/' + v.redirect); return R.paint(); }
    R.keep(function () {
      var keep = changed ? {} : Object.assign(R.snap(el.scroll), R.snap(el.bottom)), y = el.scroll.scrollTop, hs = changed ? [] : [].map.call(el.scroll.querySelectorAll('.days,[data-hs]'), function (x) { return x.scrollLeft; });
      el.screen.className = 'screen' + (v.gray ? ' gray' : '') + (v.lined ? ' lined' : '');
      el.top.innerHTML = topBar(v);
      el.scroll.innerHTML = '<div data-testid="screen-body">' + v.html + '</div>';
      el.bottom.innerHTML = v.bottom || (v.tab ? tabs(v.tab) : '');
      el.scroll.scrollTop = changed ? 0 : y;
      [].forEach.call(el.scroll.querySelectorAll('.days,[data-hs]'), function (x, i) { if (hs[i] !== undefined) x.scrollLeft = hs[i]; });
      R.unsnap(el.scroll, keep); R.unsnap(el.bottom, keep);
    });
    document.body.className = 'r-' + name; foot();
    document.title = v.title + ' · 솔채 공채학습';
    if (v.after) v.after(el.scroll, changed);
    if (changed && depth) { var h = el.scroll.querySelector('h1'); if (h) h.focus({ preventScroll: true }); }
  };
  R.acts.back = function () { if (depth > 0) { depth -= 2; history.back(); } else R.go('all'); };
  R.acts.go = function (d) { R.go(d.id); };
  A.lockScreen = function (name) {
    var t = { lectures: '강의', lecture: '강의', materials: '학습 자료실', saved: '저장한 강의', exams: '시험', exam: '시험' }[name];
    return { title: t, top: { lectures: 1, exams: 1 }[name] ? 'main' : 'sub', tab: { lectures: 'lectures', exams: 'exams' }[name], lined: true,
      html: A.head(t) + '<div class="locknote"><p><b class="bad">수강료가 납부되지 않아 ' + esc(t) + ' 이용이 잠겨 있어요.</b><br>결제하면 바로 다시 열립니다. 공지, 질문, 결제는 그대로 쓸 수 있어요.</p><a class="btn" href="#/pay">청구서 보러 가기</a></div>' };
  };

  // 휴대폰 폭 전체 메뉴: 초기화 단추는 바닥글까지 내렸을 때만 보인다(메뉴 행을 덮지 않게)
  function foot() { var s = el.scroll; document.body.classList.toggle('foot-on', s.scrollTop >= s.scrollHeight - s.clientHeight - 40); }
  // 틀 높이 = min(932, 창 높이-32). 안쪽이 640보다 낮아지면 660으로 배치하고 전체를 줄인다.
  function fit() {
    var f = document.querySelector('.frame');
    if (innerWidth < 600) { f.style.cssText = ''; return; }
    var h = Math.min(932, innerHeight - 32);
    f.style.height = Math.max(660, h) + 'px'; f.style.transform = h < 660 ? 'scale(' + h / 660 + ')' : '';
    f.style.margin = h < 660 ? (h - 660) / 2 + 'px 0' : '';
  }
  A.start = function () {
    ['screen', 'top', 'scroll', 'bottom', 'layer'].forEach(function (k) { el[k] = document.getElementById(k); });
    fit(); addEventListener('resize', fit); el.scroll.addEventListener('scroll', foot, { passive: true }); addEventListener('hashchange', R.paint);
    R.start(el.layer); S.store.subscribe(R.paint);
    DemoKit.reset({ onReset: function () { S.store.reset(); location.hash = '#/home'; location.reload(); } });
    R.paint();
  };
})();
