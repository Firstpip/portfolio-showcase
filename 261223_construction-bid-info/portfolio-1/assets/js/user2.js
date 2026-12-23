/* 공사온 이용자 화면 — 2부: 홈·분석·알림·내 정보·로그인과 문서 화면 */
(function () {
  'use strict';
  var esc = UI.esc, I = UI.icon, $ = UI.$, $$ = UI.$$;

  /* ---------- 공통 데이터 ---------- */
  function homeData() {
    var all = GS.withScores(GS.notices());
    var fresh = all.filter(function (n) { return n.regDaysAgo === 0 && n._s >= 60; }).sort(GS.recoSort);
    var due = fresh.filter(function (n) { return n.daysLeft <= 3; });
    var watched = GS.watch().map(GS.noticeById).filter(function (n) { return n && n.status === '게시중'; });
    var wdue = watched.filter(function (n) { return n.daysLeft <= 7; }).sort(function (a, b) { return a.daysLeft - b.daysLeft; });
    var res = GS.results().filter(function (x) { return x.status === '개찰완료' && (GS.prefs().regions.indexOf(x.region) >= 0 && GS.prefs().types.indexOf(x.type) >= 0); }).slice(0, 3);
    return { fresh: fresh, due: due, watched: watched, wdue: wdue, res: res };
  }
  function savedSearches() {
    return GS.get('savedSearches', [
      { name: '경기·토목 1~50억 30일 이내', q: { regions: 'gyeonggi', types: 'civil', dl: '30d', bmin: '1', bmax: '50' } },
      { name: '서울·조경 전체', q: { regions: 'seoul', types: 'landscape' } },
      { name: '남양주시 발주 공고', q: { q: '남양주시' } }
    ]);
  }
  function ssCount(q) {
    var n = GS.notices().filter(function (x) {
      if (x.kind !== 'bid') return false;
      if (q.regions && q.regions.split(',').indexOf(x.region) < 0) return false;
      if (q.types && q.types.split(',').indexOf(x.type) < 0) return false;
      if (q.dl === '30d' && x.daysLeft > 30) return false;
      var e = x.budget / 1e8; if (q.bmin && e < +q.bmin) return false; if (q.bmax && e > +q.bmax) return false;
      if (q.q && (x.title + x.agency + x.id).indexOf(q.q) < 0) return false;
      return true;
    }).length;
    return n;
  }
  function prefText() { var p = GS.prefs(); return p.regions.map(GS.regionName).join('·') + ' · ' + p.types.map(GS.typeName).join('·') + ' · ' + p.budgetMin + '억~' + p.budgetMax + '억'; }
  function freshEmpty() { return '<div class="empty-card">' + I('megaphone') + '<h3>오늘 올라온 맞춤 공고가 없어요</h3><p>선호 조건을 넓히면 더 많은 공고를 추천받을 수 있어요.</p>' + UI.btn('선호 조건 바꾸기', { href: '#/me' }) + '</div>'; }

  /* ---------- U1 홈 — 저장소형(표 한 장 + 오른쪽 요약 열) ---------- */
  U.screens.home = function () {
    var d = homeData(), p = GS.profile();
    var title = esc(p.manager) + ' 님 맞춤 공고';
    var rows = d.fresh.map(function (n) {
      var w = GS.isWatched(n.id);
      return '<tr data-qa="reco-item"><td class="fi">' + I(n.daysLeft <= 3 ? 'hourglass-end' : 'document') + '</td>' +
        '<td class="rt" data-qa="result-item" data-id="' + n.id + '" data-region="' + n.region + '" data-type="' + n.type + '" data-budget="' + n.budget + '" data-days-left="' + n.daysLeft + '"><a class="rt-title" data-qa="result-title" href="#/notice/' + n.id + '">' + esc(n.title) + '</a>' +
        '<div class="rc-why">' + n._why.map(function (x) { return '<span class="topic" data-qa="reco-reason">' + esc(x) + '</span>'; }).join('') + '</div></td>' +
        '<td class="fd">' + esc(n.agency) + '</td><td class="fdt">' + (n.daysLeft <= 3 ? '<b style="color:var(--attention)">' + GS.daysLabel(n.daysLeft) + '</b>' : GS.daysLabel(n.daysLeft)) + '</td>' +
        '<td class="fs"><span class="amt">' + GS.fmtMoney(n.budget) + '</span><span class="m-dd small">' + GS.daysLabel(n.daysLeft) + '</span></td><td class="fw">' + U.watchBtn(n.id, w) + '</td></tr>';
    }).join('');
    var html = '<div class="wrap-1216"><div class="repo-hd"><h1 data-qa="page-title">' + title + '</h1><span class="pill">' + GS.fmtDay(GS.today) + '</span><div class="acts">' + UI.btn('선호 조건', { cls: 'sm', icon: 'settings', href: '#/me' }) + UI.btn('공고 검색', { cls: 'sm primary', icon: 'search', href: '#/search' }) + '</div></div>' +
      '<div class="repo-grid home-grid"><div class="repo-main">' +
      '<section class="doc-box home-reco" data-qa="reco-section" aria-labelledby="hr-h"><div class="doc-commit">' + I('megaphone') + '<h2 class="msg" id="hr-h">오늘 새 맞춤 공고 <span class="counter num" data-qa="fresh-count">' + d.fresh.length + '</span></h2>' +
      (d.due.length ? '<span class="small due">' + I('hourglass-end', 'attn') + '3일 안에 마감 ' + d.due.length + '건</span>' : '') +
      '<p class="cond small muted">' + esc(prefText()) + ' 기준 · <a href="#/me">바꾸기</a></p></div>' +
      (d.fresh.length ? '<table class="doc-table reco-table"><tbody>' + rows + '</tbody></table>' : freshEmpty()) +
      '<a class="box-more" href="' + U.searchHref({ regions: GS.prefs().regions.join(','), types: GS.prefs().types.join(',') }) + '">맞춤 조건으로 공고 더 보기 ' + I('angle-small-right') + '</a></section></div>' +
      '<aside class="about"><h2>내 현황</h2><ul class="stats"><li>' + I('star') + '<span>관심 공고 <b class="num">' + d.watched.length + '</b>건</span></li><li>' + I('hourglass-end') + '<span>7일 안에 마감되는 관심 공고 <b class="num">' + d.wdue.length + '</b>건</span></li><li>' + I('bell') + '<span>읽지 않은 알림 <b class="num" data-unread>' + U.unread() + '</b>건</span></li></ul><hr>' +
      '<h2>저장한 검색 조건</h2><ul class="simlist">' + savedSearches().map(function (x) { return '<li><a href="' + U.searchHref(x.q) + '"><span class="tt">' + esc(x.name) + '</span><span class="mm">게시 중 ' + GS.comma(ssCount(x.q)) + '건</span></a></li>'; }).join('') + '</ul><hr>' +
      '<h2>최근 입찰 결과</h2><ul class="simlist">' + d.res.map(function (x) { return '<li><a href="#/results/' + x.id + '"><span class="tt">' + esc(x.title) + '</span><span class="mm">' + esc(x.winner) + ' · 낙찰 <b class="num">' + GS.fmtMoney(x.winBid) + '</b></span></a></li>'; }).join('') + '</ul>' +
      '<a class="more" href="#/results">입찰 결과 전체 보기 ' + I('angle-small-right') + '</a><hr>' +
      '<a class="more" href="#/analysis">분석에서 공고 동향 보기 ' + I('angle-small-right') + '</a></aside></div></div>';
    return { title: '홈', tab: 'home', crumbs: [['홈']], html: html };
  };

  /* ---------- U5 분석 ---------- */
  var VIEWS = [['trend', '공고 동향', 'chart-histogram'], ['bidrate', '투찰률 분포', 'stats'], ['assess', '사정률 분포', 'chart-simple'], ['agency', '발주기관별', 'building'], ['bidders', '참여업체 수', 'users-alt']];
  var METRICS = [['trend:count', '공고 건수'], ['trend:amount', '공고 금액'], ['bidrate:rate', '투찰률 분포'], ['assess:assess', '사정률 분포'], ['agency:near', '하한율 근접도'], ['bidders:bidders', '참여업체 수']];
  var CMP = [['none', '없음'], ['yoy', '전년 같은 기간'], ['prev', '직전 기간']];
  function chartTitle(o) {
    return { trend: o.metric === 'amount' ? '주별 공고 금액' : '주별 공고 건수', bidrate: '투찰률 구간별 개찰 건수', assess: '사정률 구간별 개찰 건수', agency: '발주기관별 하한율 근접도', bidders: '주별 평균 참여업체 수' }[o.view];
  }
  U.screens.analysis = function (r) {
    var q = r.q, view = q.view || 'trend';
    var o = { view: view, period: q.period || '3m', type: q.type || 'civil', region: q.region || 'gyeonggi', compare: q.compare || (view === 'trend' && !q.view ? 'yoy' : q.compare || 'none') };
    o.metric = q.metric || (view === 'trend' ? 'count' : view === 'bidrate' ? 'rate' : view === 'assess' ? 'assess' : view === 'agency' ? 'near' : 'bidders');
    var tableMode = q.table === '1';
    var saved = GS.savedViews();
    var side = '<aside class="side"><nav class="side-nav" aria-label="분석 메뉴">' + VIEWS.map(function (v) {
      var cur = v[0] === view;
      return '<a href="#/analysis' + UI.qs({ view: v[0], period: o.period, type: o.type, region: o.region, compare: o.compare === 'none' ? '' : o.compare }) + '"' + (cur ? ' aria-current="page" data-qa="side-current"' : '') + '>' + I(v[2]) + v[1] + '</a>';
    }).join('') + '<hr><div class="gh">내 분석</div><a href="#/analysis?view=saved"' + (view === 'saved' ? ' aria-current="page" data-qa="side-current"' : '') + '>' + I('bookmark') + '저장한 구성<span class="counter">' + saved.length + '</span></a></nav></aside>';
    if (view === 'saved') {
      var body = '<div class="ins-hd"><h1 data-qa="page-title">저장한 구성</h1>' + UI.btn('새 구성 만들기', { cls: 'primary', icon: 'plus', href: '#/analysis' }) + '</div><p class="ins-desc muted">업무에 맞게 바꿔 저장한 분석 구성 ' + saved.length + '개 · 누르면 저장한 조건 그대로 열려요</p>' +
        (saved.length ? '<div class="list-surface" data-qa="list-surface">' + saved.map(function (s, i) {
          var vn = VIEWS.filter(function (x) { return x[0] === s.view; })[0];
          return '<div class="ls-row"><span class="st">' + I(vn[2], 'muted') + '</span><div><a class="row-title" data-qa="row-title" href="#/analysis' + UI.qs({ view: s.view, period: s.period, type: s.type, region: s.region, compare: s.compare === 'none' ? '' : s.compare, metric: s.metric }) + '">' + esc(s.name) + '</a><p class="meta">' + vn[1] + ' · ' + GS.PERIODS[s.period][0] + ' · ' + (s.type === 'all' ? '전체 공종' : GS.typeName(s.type)) + ' · ' + (s.region === 'all' ? '전국' : GS.regionName(s.region)) + (s.compare !== 'none' ? ' · 비교 ' + CMP.filter(function (c) { return c[0] === s.compare; })[0][1] : '') + '</p></div>' +
            '<div class="right">' + UI.btn('열기', { href: '#/analysis' + UI.qs({ view: s.view, period: s.period, type: s.type, region: s.region, compare: s.compare === 'none' ? '' : s.compare, metric: s.metric }) }) + UI.btn('', { cls: 'danger', icon: 'trash', attrs: 'data-delv="' + i + '" aria-label="' + esc(s.name) + ' 삭제"' }) + '</div></div>';
        }).join('') + '</div>' : '<div class="empty-card">' + I('bookmark') + '<h3>저장한 구성이 없어요</h3><p>그래프 조건을 바꾼 뒤 ‘구성 저장’을 누르면 여기에 남아요.</p>' + UI.btn('공고 동향 열기', { href: '#/analysis', cls: 'primary' }) + '</div>');
      return { title: '저장한 구성', tab: 'analysis', crumbs: [['분석', '#/analysis'], ['저장한 구성']], html: '<div class="layout-insight">' + side + '<div class="ins-main">' + body + '</div></div>',
        after: function () { $('#main').addEventListener('click', function (e) { var b = e.target.closest('[data-delv]'); if (!b) return; var i = +b.getAttribute('data-delv'), l = GS.savedViews(); UI.confirm('저장한 구성 삭제', '‘' + esc(l[i].name) + '’ 구성을 삭제할까요?').then(function (ok) { if (!ok) return; l.splice(i, 1); GS.set('views', l); U.render(); UI.toast('구성을 삭제했어요', { icon: 'trash' }); }); }); } };
    }
    var d = GS.analysis(o);
    var vname = VIEWS.filter(function (x) { return x[0] === view; })[0][1];
    var start = GS.dayOffset(-7 * GS.PERIODS[o.period][1] + 1), range = GS.fmtShort(start) + ' ~ ' + GS.fmtShort(GS.today);
    var cond = [chartTitle(o), (o.region === 'all' ? '전국' : GS.regionName(o.region)) + '·' + (o.type === 'all' ? '전체 공종' : GS.typeName(o.type)), range].join(' · ');
    var total = d.values.reduce(function (s, v) { return s + v; }, 0), ctotal = d.compare.reduce(function (s, v) { return s + v; }, 0);
    var headVal = view === 'agency' ? (total / d.values.length).toFixed(3) + '%p' : view === 'bidders' ? GS.comma(total / d.values.length) + '개사' : view === 'trend' ? UI.fmtVal(Math.round(total * 10) / 10, d.unit) : GS.comma(total) + '건';
    var headLbl = view === 'agency' ? '평균 차이' : view === 'bidders' ? '평균' : '합계';
    var q2 = function (ex) { var b2 = { view: view, period: o.period, type: o.type, region: o.region, compare: o.compare === 'none' ? '' : o.compare, metric: o.metric === ({ trend: 'count' }[view] || o.metric) && view !== 'trend' ? '' : o.metric, table: tableMode ? '1' : '' }; for (var k in ex) b2[k] = ex[k]; return '#/analysis' + UI.qs(b2); };
    var btns = [['period', '기간', Object.keys(GS.PERIODS).map(function (k) { return [k, GS.PERIODS[k][0]]; }), o.period], ['metric', '지표', METRICS, view + ':' + o.metric], ['compare', '비교', CMP, o.compare],
      ['type', '공종', [['all', '전체']].concat(GS.TYPES.slice(0, 6).map(function (t) { return [t.code, t.name]; })), o.type], ['region', '지역', [['all', '전국']].concat(GS.REGIONS.slice(0, 8).map(function (g) { return [g.code, g.name]; })), o.region]];
    var small = smallCards(o, d);
    var cmpName = CMP.filter(function (c) { return c[0] === o.compare; })[0][1];
    var body = '<div class="ins-hd">' + UI.btn('', { cls: 'mobile-sidebtn', icon: 'menu-burger', attrs: 'data-ins-menu aria-label="분석 메뉴" aria-haspopup="true" aria-expanded="false"' }).replace('class="btn mobile-sidebtn"', 'class="btn mobile-sidebtn menu-wrap-btn"') + '<h1 data-qa="page-title">' + vname + '</h1>' +
      btns.map(function (b) { var cur = b[2].filter(function (x) { return x[0] === b[3]; })[0]; return '<span class="menu-wrap">' + UI.btn('<span class="lbl">' + b[1] + ':</span> ' + esc(cur ? cur[1] : ''), { caret: true, attrs: 'data-abtn="' + b[0] + '" aria-haspopup="true" aria-expanded="false"' }) + '</span>'; }).join('') +
      UI.btn('구성 저장', { cls: 'primary', icon: 'bookmark', attrs: 'data-qa="save-view"' }) + '</div>' +
      '<p class="ins-desc" data-qa="chart-desc">' + esc(cond) + (o.compare !== 'none' ? ' · 비교: ' + cmpName : '') + '</p>' +
      '<section class="chart-card" data-qa="chart-main" aria-labelledby="ch-t"><div class="chart-hd"><div class="tt"><h2 id="ch-t">' + chartTitle(o) + '</h2><p class="ds">' + range + ' · ' + d.xLabel + ' · 세로축 ' + d.yLabel + '</p></div>' +
      '<div class="val"><div class="amt">' + headVal + '</div><div class="amt-sub">' + headLbl + (o.compare !== 'none' && view !== 'agency' ? ' · 비교 ' + (view === 'bidders' ? GS.comma(ctotal / d.compare.length) + '개사' : view === 'trend' ? UI.fmtVal(Math.round(ctotal * 10) / 10, d.unit) : GS.comma(ctotal) + '건') : '') + '</div></div>' +
      UI.btn(tableMode ? '그래프로 보기' : '표로 보기', { cls: 'sm tgl', icon: tableMode ? 'chart-histogram' : 'table-list', href: q2({ table: tableMode ? '' : '1' }) }) + '</div>' +
      (tableMode ? '<div class="tbl-wrap" style="margin-top:12px;max-height:360px;overflow:auto"><table class="tbl"><thead><tr><th>' + d.xLabel + '</th><th class="r">' + d.yLabel + '</th>' + (o.compare !== 'none' ? '<th class="r">' + cmpName + '</th><th class="r">차이</th>' : '') + '</tr></thead><tbody>' +
        d.labels.map(function (l, i) { var dv = d.values[i] - d.compare[i]; return '<tr><td>' + esc(l) + '</td><td class="r" data-qa="chart-mark">' + UI.fmtVal(d.values[i], d.unit) + '</td>' + (o.compare !== 'none' ? '<td class="r">' + UI.fmtVal(d.compare[i], d.unit) + '</td><td class="r ' + (dv >= 0 ? 'delta-up' : 'delta-dn') + '">' + (dv >= 0 ? '+' : '−') + UI.fmtVal(Math.abs(Math.round(dv * 1000) / 1000), d.unit) + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>'
        : '<div class="chart-wrap" data-chart="main"></div><div class="legend"><span><i class="' + (d.kind === 'line' ? '' : 'barl') + '"></i>' + (d.kind === 'line' ? '실선' : '막대') + ' 이번 기간</span>' + (o.compare !== 'none' ? '<span><i class="cmp"></i>점선 ' + cmpName + '</span>' : '') + '</div>') + '</section>' +
      '<h2 class="h16" style="margin:24px 0 12px">' + small.title + '</h2><div class="grid3">' + small.cards.map(function (c, i) {
        return '<div class="small-card"><div class="sc-hd"><div style="flex:1"><a class="nm" href="' + c.href + '" style="display:inline-flex;align-items:center;min-height:44px;margin:-12px 0">' + esc(c.name) + '</a><div class="sc-sub num">' + c.sub + '</div></div><span class="rank">#' + (i + 1) + '</span></div><div class="sc-chart" data-chart="s' + i + '"></div></div>';
      }).join('') + '</div>';
    return {
      title: vname, tab: 'analysis', crumbs: [['분석', '#/analysis'], [vname]], html: '<div class="layout-insight">' + side + '<div class="ins-main">' + body + '</div></div>',
      after: function () {
        var main = $('#main');
        var ch = $('[data-chart=main]');
        if (ch) { ch._draw = function () { UI.drawChart(ch, d, { height: innerWidth < 768 ? 200 : 240, compare: o.compare !== 'none', aria: cond }); }; ch._draw(); }
        small.cards.forEach(function (c, i) { var el = $('[data-chart=s' + i + ']'); el._draw = function () { UI.drawChart(el, c.data, { height: 120, small: true, aria: c.name }); el.querySelectorAll('[data-qa=chart-mark]').forEach(function (m) { m.removeAttribute('data-qa'); }); }; el._draw(); });
        main.addEventListener('click', function (e) {
          var b = e.target.closest('[data-abtn]');
          if (b) {
            var def = btns.filter(function (x) { return x[0] === b.getAttribute('data-abtn'); })[0];
            var m = UI.menu(b, '<div class="mh">' + def[1] + ' 선택</div>' + UI.menuItems(def[2], def[3]), { left: true });
            if (m) m.addEventListener('click', function (ev) {
              var it = ev.target.closest('.mi'); if (!it) return; var val = it.getAttribute('data-v'); UI.closeMenu();
              if (def[0] === 'metric') { var p = val.split(':'); location.hash = q2({ view: p[0], metric: p[1] }); }
              else { var ex = {}; ex[def[0]] = def[0] === 'compare' && val === 'none' ? 'none' : val; location.hash = q2(ex); }
            });
            return;
          }
          if (e.target.closest('[data-ins-menu]')) {
            var mb = e.target.closest('[data-ins-menu]');
            var mm = UI.menu(mb, '<div class="mh">분석 메뉴</div>' + VIEWS.map(function (v) { return '<a class="mi" href="#/analysis?view=' + v[0] + '">' + I(v[2]) + v[1] + '</a>'; }).join('') + '<hr><a class="mi" href="#/analysis?view=saved">' + I('bookmark') + '저장한 구성</a>', { left: true });
            return;
          }
          if (e.target.closest('[data-qa=save-view]')) {
            var def2 = (o.region === 'all' ? '전국' : GS.regionName(o.region)) + ' ' + (o.type === 'all' ? '전체' : GS.typeName(o.type)) + ' ' + vname;
            UI.dialog({ title: '분석 구성 저장', ok: '저장', body: '<label class="field-label" for="sv-name">구성 이름</label><label class="inp h40"><input id="sv-name" value="' + esc(def2) + '" maxlength="40"></label><p class="field-err" id="sv-err"></p><p class="field-help">' + esc(cond) + '</p>',
              validate: function (s) { var v = s.querySelector('#sv-name').value.trim(); var err = !v ? '이름을 입력해 주세요' : GS.savedViews().some(function (x) { return x.name === v; }) ? '같은 이름이 있어요' : ''; s.querySelector('#sv-err').innerHTML = err ? I('exclamation') + err : ''; s.querySelector('#sv-name').parentNode.classList.toggle('invalid', !!err); return !err; },
              collect: function (s) { return s.querySelector('#sv-name').value.trim(); }
            }).then(function (name) {
              if (!name) return;
              var l = GS.savedViews(); l.push({ id: 'v' + Date.now(), name: name, view: view, period: o.period, type: o.type, region: o.region, compare: o.compare, metric: o.metric }); GS.set('views', l);
              var c = $('.side-nav .counter'); if (c) c.textContent = l.length;
              UI.toast('‘' + esc(name) + '’ 구성을 저장했어요', { icon: 'bookmark', link: ['내 분석 보기', '#/analysis?view=saved'] });
            });
          }
        });
        main.addEventListener('input', function (e) { if (e.target.id === 'sv-name') { /* 처리: 대화 상자 */ } });
        document.addEventListener('input', function (e) { if (e.target.id === 'sv-name') { var er = $('#sv-err'); if (er && er.textContent) { er.innerHTML = ''; e.target.parentNode.classList.remove('invalid'); } } });
      }
    };
  };
  function smallCards(o, d) {
    var out = { title: '', cards: [] }, k;
    if (o.view === 'agency') {
      out.title = '기관별 낙찰률 추이';
      var idx = d.labels.map(function (l, i) { return i; }).sort(function (a, b) { return d.values[a] - d.values[b]; }).slice(0, 6);
      idx.forEach(function (i) { var s = GS.analysis({ view: 'trend', period: o.period, type: o.type, region: o.region, metric: 'count' + d.labels[i] }); out.cards.push({ name: d.labels[i], sub: '하한율 차이 ' + d.values[i].toFixed(3) + '%p · 개찰 ' + s.values.reduce(function (a, b) { return a + b; }, 0) + '건', data: s, href: '#/results' + UI.qs({ q: '기간:최근90일 기관:' + d.labels[i] }) }); });
      return out;
    }
    var types = o.type === 'all' ? GS.TYPES.slice(0, 6) : [GS.T[o.type]].concat(GS.TYPES.filter(function (t) { return t.code !== o.type; }).slice(0, 5));
    out.title = o.view === 'trend' ? '공종별 공고 동향' : o.view === 'bidders' ? '공종별 참여업체 수' : o.view === 'bidrate' ? '공종별 투찰률 분포' : '공종별 사정률 분포';
    var rows = types.map(function (t) {
      var s = GS.analysis({ view: o.view, period: o.period, type: t.code, region: o.region, metric: o.metric });
      var tot = s.values.reduce(function (a, b) { return a + b; }, 0), ctot = s.compare.reduce(function (a, b) { return a + b; }, 0);
      return { t: t, s: s, tot: tot, ctot: ctot };
    }).sort(function (a, b) { return b.tot - a.tot; });
    rows.forEach(function (r) {
      var sub;
      var up = Math.round(r.tot - r.ctot);
      if (o.view === 'trend' && o.metric !== 'amount') sub = GS.comma(r.tot) + '건 · <span class="' + (up >= 0 ? 'delta-up' : 'delta-dn') + '">' + (up >= 0 ? '+' : '−') + GS.comma(Math.abs(up)) + '건</span> 전년 대비';
      else if (o.view === 'trend') sub = GS.comma(Math.round(r.tot)) + '억 원 · <span class="' + (up >= 0 ? 'delta-up' : 'delta-dn') + '">' + (up >= 0 ? '+' : '−') + GS.comma(Math.abs(up)) + '억 원</span> 전년 대비';
      else if (o.view === 'bidders') sub = '평균 ' + GS.comma(r.tot / r.s.values.length) + '개사 · <span class="' + (up >= 0 ? 'delta-up' : 'delta-dn') + '">' + (up >= 0 ? '+' : '−') + GS.comma(Math.abs(up / r.s.values.length)) + '개사</span>';
      else { var pk = r.s.values.indexOf(Math.max.apply(null, r.s.values)); sub = '개찰 ' + GS.comma(r.tot) + '건 · 최빈 구간 ' + r.s.labels[pk] + '%'; }
      out.cards.push({ name: r.t.name, sub: sub, data: r.s, href: '#/analysis' + UI.qs({ view: o.view, period: o.period, type: r.t.code, region: o.region, compare: o.compare === 'none' ? '' : o.compare }) });
    });
    return out;
  }

  /* ---------- U6 알림 ---------- */
  U.screens.notifications = function (r) {
    var tab = r.q.t || 'unread', kind = r.q.kind || '';
    var all = GS.alerts();
    var unread = all.filter(function (a) { return !a.read; });
    var list = (tab === 'unread' ? unread : all).filter(function (a) { return !kind || a.kind === kind; }).sort(function (a, b) { return b.at - a.at; });
    var q = function (ex) { var b = { t: tab === 'unread' ? '' : tab, kind: kind }; for (var k in ex) b[k] = ex[k]; return '#/notifications' + UI.qs(b); };
    var kinds = [['', '전체 종류']].concat(Object.keys(GS.ALERT_KIND).map(function (k) { return [k, GS.ALERT_KIND[k][0]]; }));
    var cfg = GS.alertCfg();
    var html = '<div class="wrap"><div class="page-hd"><h1 data-qa="page-title">알림</h1><span class="sp"></span>' + UI.btn('알림 조건 설정', { icon: 'settings', href: '#/me?sec=alerts' }) + UI.btn('모두 읽음', { icon: 'check', attrs: 'data-readall' + (unread.length ? '' : ' disabled') }) + '</div>' +
      '<p class="lede">받는 알림: ' + [cfg.newMatch && '새 맞춤 공고', cfg.d3 && '마감 D-3', cfg.result && '결과 발표', cfg.revise && '정정'].filter(Boolean).join(' · ') + ' · 웹사이트 안 알림</p>' +
      '<div class="list-surface" data-qa="list-surface"><div class="ls-hd"><div class="states" role="tablist"><a class="state-tab" role="tab" href="' + q({ t: '' }) + '" aria-selected="' + (tab === 'unread') + '">읽지 않음 <span class="counter num">' + unread.length + '</span></a><a class="state-tab" role="tab" href="' + q({ t: 'all' }) + '" aria-selected="' + (tab === 'all') + '">전체 <span class="counter num">' + all.length + '</span></a></div>' +
      '<span class="menu-wrap">' + UI.btn('종류' + (kind ? ': ' + GS.ALERT_KIND[kind][0] : ''), { cls: 'invisible', caret: true, attrs: 'data-qa="filter-button" data-kindbtn aria-haspopup="true" aria-expanded="false"' }) + '</span></div>' +
      (list.length ? list.map(function (a) {
        var k = GS.ALERT_KIND[a.kind];
        return '<div class="ls-row" data-qa="notif-item" data-id="' + a.id + '"><span class="st" aria-label="' + k[0] + '">' + I(k[1].slice(2), a.read ? 'muted' : '') + '</span><div><p style="margin-top:12px;font-size:12px;line-height:18px;color:var(--fg-muted)">' + k[0] + ' · ' + esc(GS.alertText(a)) + '</p><a class="row-title" data-qa="row-title" style="margin-top:-6px" href="' + U.alertHref(a) + '" data-alert-open="' + a.id + '">' + esc(a.title) + '</a></div>' +
          '<div class="right"><span class="small muted num">' + GS.relTime(Math.round((Date.now() - a.at) / 60000)) + '</span>' + (a.read ? '<span class="small muted" style="min-width:56px;text-align:center">읽음</span>' : '<span class="pill accent" style="min-width:56px;justify-content:center">새 알림</span>') +
          UI.btn('', { cls: 'invisible', icon: a.read ? 'envelope' : 'check', attrs: 'data-toggle-read="' + a.id + '" aria-label="' + (a.read ? '읽지 않음으로' : '읽음으로') + ' 표시"' }) + UI.btn('', { cls: 'invisible', icon: 'trash', attrs: 'data-del-alert="' + a.id + '" aria-label="알림 삭제"' }) + '</div></div>';
      }).join('') : '<div class="ls-empty">' + I('bell') + '<h3>' + (tab === 'unread' ? '읽지 않은 알림이 없어요' : '알림이 없어요') + '</h3><p>선호 조건에 맞는 공고가 올라오면 여기에 쌓여요.</p>' + (tab === 'unread' ? UI.btn('전체 알림 보기', { href: q({ t: 'all' }) }) : UI.btn('알림 조건 설정', { href: '#/me?sec=alerts' })) + '</div>') + '</div></div>';
    return {
      title: '알림', tab: 'notifications', crumbs: [['알림']], html: html,
      after: function () {
        $('#main').addEventListener('click', function (e) {
          var b, a = GS.alerts();
          if ((b = e.target.closest('[data-kindbtn]'))) { var m = UI.menu(b, '<div class="mh">알림 종류</div>' + UI.menuItems(kinds, kind), { left: true }); if (m) m.addEventListener('click', function (ev) { var it = ev.target.closest('.mi'); if (!it) return; UI.closeMenu(); location.hash = q({ kind: it.getAttribute('data-v') }); }); return; }
          if (e.target.closest('[data-readall]')) { a.forEach(function (x) { x.read = true; }); GS.saveAlerts(a); U.render(); UI.toast('알림을 모두 읽음으로 표시했어요'); return; }
          if ((b = e.target.closest('[data-toggle-read]'))) { var id = b.getAttribute('data-toggle-read'); a.forEach(function (x) { if (x.id === id) x.read = !x.read; }); GS.saveAlerts(a); U.render(); var nb = $('[data-toggle-read="' + id + '"]') || $('[data-qa=filter-button]'); if (nb) nb.focus(); return; }
          if ((b = e.target.closest('[data-del-alert]'))) {
            var did = b.getAttribute('data-del-alert'), al = a.filter(function (x) { return x.id === did; })[0];
            UI.confirm('알림 삭제', '‘' + esc(al.title) + '’ 알림을 삭제할까요? 삭제한 알림은 되돌릴 수 없어요.').then(function (ok) { if (!ok) return; GS.saveAlerts(GS.alerts().filter(function (x) { return x.id !== did; })); U.render(); UI.toast('알림을 삭제했어요', { icon: 'trash' }); });
          }
        });
      }
    };
  };

  /* ---------- U7 내 정보 — 상자 폼 + 저장 전 추천 미리보기 ---------- */
  U.screens.me = function (r) {
    var pf = GS.profile(), pr = GS.prefs(), cfg = GS.alertCfg(), sec = r.q.sec || '';
    var regionChecks = GS.REGIONS.map(function (g) { return '<label class="ck-item"><input type="checkbox" name="pref-region" value="' + g.code + '"' + (pr.regions.indexOf(g.code) >= 0 ? ' checked' : '') + '><span class="box"></span><span class="t">' + g.name + '</span></label>'; }).join('');
    var typeChecks = GS.TYPES.map(function (t) { return '<label class="ck-item"><input type="checkbox" name="pref-type" value="' + t.code + '"' + (pr.types.indexOf(t.code) >= 0 ? ' checked' : '') + '><span class="box"></span><span class="t">' + t.name + '</span></label>'; }).join('');
    var licChecks = GS.TYPES.slice(0, 8).map(function (t) { return '<label class="ck-item"><input type="checkbox" name="lic" value="' + t.code + '"' + (pf.licenses.indexOf(t.code) >= 0 ? ' checked' : '') + '><span class="box"></span><span class="t">' + t.name + '</span></label>'; }).join('');
    var methodChecks = GS.METHODS.map(function (m) { return '<label class="ck-item"><input type="checkbox" name="pref-method" value="' + m + '"' + (pr.methods.indexOf(m) >= 0 ? ' checked' : '') + '><span class="box"></span><span class="t">' + m + '</span></label>'; }).join('');
    var alertChecks = [['newMatch', '새 맞춤 공고', '선호 조건에 맞는 공고가 올라오면'], ['d3', '마감 D-3', '관심 공고 입찰 마감 3일 전'], ['result', '결과 발표', '참여·관심 공고의 개찰 결과'], ['revise', '정정 공고', '관심 공고 내용이 바뀌면']].map(function (a) { return '<label class="ck-item" style="align-items:center"><input type="checkbox" name="al-' + a[0] + '"' + (cfg[a[0]] ? ' checked' : '') + '><span class="box"></span><span class="t">' + a[1] + ' <span class="small muted">' + a[2] + '</span></span></label>'; }).join('');
    function fld(id, label, val, o) { o = o || {}; return '<div class="fld' + (o.full ? ' full' : '') + '"><label class="field-label" for="' + id + '">' + label + (o.req ? '<span class="req" aria-hidden="true">*</span>' : '') + '</label><label class="inp h40"><input id="' + id + '" name="' + id + '" value="' + esc(val) + '"' + (o.req ? ' required aria-required="true"' : '') + (o.type ? ' type="' + o.type + '"' : '') + ' aria-describedby="' + id + '-err"></label><p class="field-err" id="' + id + '-err"></p></div>'; }
    var profileFields = fld('company', '회사명', pf.company, { req: true }) + '<div class="fld"><label class="field-label" for="bizType">사업자 구분</label>' + UI.select([['종합건설업', '종합건설업'], ['전문건설업', '전문건설업'], ['전기·통신·소방 공사업', '전기·통신·소방 공사업']], pf.bizType, { cls: 'field', attrs: 'id="bizType" name="bizType"', aria: '사업자 구분' }) + '<p class="field-err"></p></div>' +
      fld('manager', '담당자', pf.manager, { req: true }) + fld('role', '직무', pf.role) + fld('phone', '연락처', pf.phone, { type: 'tel' }) + fld('email', '이메일', pf.email, { type: 'email' }) +
      '<div class="fld full"><span class="field-label" id="lic-l">보유 면허 공종</span><div class="ck-row" role="group" aria-labelledby="lic-l">' + licChecks + '</div><p class="field-help">면허 공종이 맞는 공고는 추천 점수가 올라가요.</p></div>';
    var budgetFields = '<div class="fld full"><span class="field-label" id="bud-l">예산 범위(기초금액)</span><div class="range" style="padding:0;max-width:360px" role="group" aria-labelledby="bud-l"><label class="inp h40"><input type="number" min="0" step="0.5" id="pref-budget-min" data-qa="pref-budget-min" value="' + pr.budgetMin + '" aria-label="예산 최소(억 원)"><span class="unit">억</span></label><span class="tilde">~</span><label class="inp h40"><input type="number" min="0" step="0.5" id="pref-budget-max" data-qa="pref-budget-max" value="' + pr.budgetMax + '" aria-label="예산 최대(억 원)" aria-describedby="bud-err"><span class="unit">억</span></label></div><p class="field-err" id="bud-err"></p></div>';
    var prefFields = '<div class="fld full"><span class="field-label" id="pr-l">선호 지역 <span class="small muted" style="font-weight:400">여러 곳 선택</span></span><div class="ck-grid" role="group" aria-labelledby="pr-l" style="max-width:640px">' + regionChecks + '</div></div>' +
      '<div class="fld full"><span class="field-label" id="pt-l">선호 공종 <span class="small muted" style="font-weight:400">여러 개 선택</span></span><div class="ck-grid" role="group" aria-labelledby="pt-l" style="max-width:640px">' + typeChecks + '</div><p class="field-err" id="pt-err"></p></div>' + budgetFields +
      '<div class="fld full"><span class="field-label" id="pm-l">계약방법</span><div class="ck-row" role="group" aria-labelledby="pm-l">' + methodChecks + '</div></div>';
    var alertFields = '<div class="fld full"><div role="group" aria-label="받을 알림" style="margin:0 -8px">' + alertChecks + '</div></div><div class="fld"><label class="field-label" for="al-time">요약 알림 시각</label>' + UI.select([['07:30', '오전 7:30'], ['08:30', '오전 8:30'], ['12:00', '낮 12:00'], ['17:30', '오후 5:30']], cfg.time, { cls: 'field', attrs: 'id="al-time" name="al-time"', aria: '요약 알림 시각' }) + '</div>';
    var doneTxt = I('check-circle') + '<span>저장했어요 · 추천에 바로 반영돼요</span>';
    var crumbsSec = { profile: '프로필', prefs: '선호 조건', alerts: '알림 조건' }[sec];
    var jump = [['prefs', '선호 조건', 'bookmark'], ['profile', '프로필', 'user'], ['alerts', '알림 조건', 'bell']];
    var html = '<form class="wrap-1216" id="me-form" novalidate><div class="repo-hd me-hd"><h1 data-qa="page-title">내 정보</h1><div class="acts">' +
      '<span class="save-done" data-qa="save-done" role="status">' + doneTxt + '</span>' + UI.btn('되돌리기', { cls: 'sm', attrs: 'data-revert' }) + UI.btn('저장', { cls: 'sm primary', type: 'submit', attrs: 'data-qa="save-profile"' }) + '</div></div>' +
      '<div class="repo-grid me-grid"><div class="repo-main">' +
      '<section class="box prefbox" id="sec-prefs"><div class="box-hd"><h2>' + I('bookmark') + ' 선호 조건</h2><span class="small muted">맞는 게시 중 공고 <b class="num" id="pv-count" style="color:var(--fg)"></b></span></div><div class="box-bd"><div class="form-grid">' + prefFields + '</div></div></section>' +
      '<section class="box prefbox" id="sec-profile"><div class="box-hd"><h2>' + I('user') + ' 프로필</h2></div><div class="box-bd"><div class="form-grid">' + profileFields + '</div></div></section>' +
      '<section class="box prefbox" id="sec-alerts"><div class="box-hd"><h2>' + I('bell') + ' 알림 조건</h2></div><div class="box-bd"><div class="form-grid">' + alertFields + '</div></div></section>' +
      '<div class="save-bar">' + UI.btn('저장', { cls: 'primary', type: 'submit' }) + UI.btn('되돌리기', { attrs: 'data-revert' }) + '<span class="save-done" aria-hidden="true">' + doneTxt + '</span></div></div>' +
      '<aside class="about"><h2>바로 가기</h2><ul class="simlist jump">' + jump.map(function (x) { return '<li><a href="#/me?sec=' + x[0] + '" data-sec="' + x[0] + '"' + (sec === x[0] ? ' aria-current="page"' : '') + '>' + I(x[2]) + '<span class="tt">' + x[1] + '</span></a></li>'; }).join('') + '</ul><hr>' +
      '<h2>이 조건의 맞춤 추천</h2><p class="small muted" id="pv-sum"></p><ul class="preview-list" id="pv-list"></ul><hr><a class="more" href="#/notifications">알림 내역 보기 ' + I('angle-small-right') + '</a></aside></div></form>';
    return {
      title: '내 정보', tab: 'me', crumbs: [['내 정보', '#/me']].concat(crumbsSec ? [[crumbsSec]] : []), html: html,
      after: function () {
        var form = $('#me-form');
        if (sec) { var el = $('#sec-' + sec); if (el) setTimeout(function () { el.scrollIntoView({ block: 'start' }); }, 0); }
        function collect() {
          var g = function (n) { return $$('input[name="' + n + '"]:checked', form).map(function (x) { return x.value; }); };
          return {
            profile: { company: form.company.value.trim(), bizType: form.bizType.value, licenses: g('lic'), manager: form.manager.value.trim(), role: form.role.value.trim(), phone: form.phone.value.trim(), email: form.email.value.trim() },
            prefs: { regions: g('pref-region'), types: g('pref-type'), budgetMin: +$('#pref-budget-min').value || 0, budgetMax: +$('#pref-budget-max').value || 0, methods: g('pref-method') },
            cfg: { newMatch: form['al-newMatch'].checked, d3: form['al-d3'].checked, result: form['al-result'].checked, revise: form['al-revise'].checked, time: form['al-time'].value }
          };
        }
        function validate(c, show) {
          var errs = [];
          if (!c.profile.company) errs.push(['company', '회사명을 입력해 주세요']);
          if (!c.profile.manager) errs.push(['manager', '담당자 이름을 입력해 주세요']);
          if (c.prefs.budgetMin > c.prefs.budgetMax) errs.push(['pref-budget-max', '최대 예산이 최소 예산보다 작아요', 'bud-err']);
          if (!c.prefs.types.length) errs.push(['pt', '선호 공종을 하나 이상 골라 주세요', 'pt-err']);
          ['company-err', 'manager-err', 'bud-err', 'pt-err'].forEach(function (id) { var e = $('#' + id); if (e) e.innerHTML = ''; });
          $$('.inp.invalid', form).forEach(function (x) { x.classList.remove('invalid'); });
          if (show) errs.forEach(function (x) { var e = $('#' + (x[2] || x[0] + '-err')); if (e) e.innerHTML = I('exclamation') + x[1]; var inp = $('#' + x[0]); if (inp) inp.parentNode.classList.add('invalid'); });
          return errs;
        }
        var shown = false;
        function preview() {
          var sum = $('#pv-sum'), list = $('#pv-list'); if (!sum) return;
          var c = collect(), all = GS.notices().map(function (n) { var s = GS.score(n, c.prefs, c.profile); return { n: n, s: s.score }; }).filter(function (x) { return x.s >= 60; });
          all.sort(function (a, b) { return b.s - a.s || a.n.regDaysAgo - b.n.regDaysAgo || a.n.daysLeft - b.n.daysLeft; });
          sum.textContent = '저장하기 전에 바뀐 조건으로 미리 보여 드려요';
          var pc = $('#pv-count'); if (pc) pc.textContent = GS.comma(all.length) + '건';
          list.innerHTML = all.slice(0, 4).map(function (x) { return '<li><a href="#/notice/' + x.n.id + '"><span class="tt">' + esc(x.n.title) + '</span><span class="mm"><span>' + GS.regionName(x.n.region) + ' · ' + GS.typeName(x.n.type) + '</span><b class="num">' + GS.fmtMoney(x.n.budget) + '</b></span></a></li>'; }).join('');
        }
        preview();
        form.addEventListener('input', function () { $$('.save-done').forEach(function (x) { x.classList.remove('on'); }); if (shown) validate(collect(), true); preview(); });
        form.addEventListener('change', function () { $$('.save-done').forEach(function (x) { x.classList.remove('on'); }); if (shown) validate(collect(), true); preview(); });
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var c = collect(), errs = validate(c, true); shown = true;
          if (errs.length) { var f = $('#' + errs[0][0]) || form.querySelector('input[name=pref-type]'); if (f) f.focus(); return; }
          var before = GS.notices().filter(function (n) { return n.regDaysAgo === 0 && GS.score(n).score >= 60; }).length;
          GS.set('profile', c.profile); GS.set('prefs', c.prefs); GS.set('alertcfg', c.cfg);
          var after = GS.notices().filter(function (n) { return n.regDaysAgo === 0 && GS.score(n).score >= 60; }).length;
          $$('.save-done').forEach(function (x) { x.classList.add('on'); });
          var an = $('[data-qa=account-name]'); if (an) an.textContent = c.profile.manager;
          UI.toast('선호 조건을 저장했어요 · 오늘 새 맞춤 공고 ' + before + '건 → ' + after + '건', { link: ['홈에서 보기', '#/home'] });
        });
        form.addEventListener('click', function (e) {
          if (e.target.closest('[data-revert]')) { U.render(); UI.toast('저장한 값으로 되돌렸어요', { icon: 'refresh', ms: 3000 }); }
        });
        $$('[data-sec]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); $$('[data-sec]').forEach(function (x) { x.removeAttribute('aria-current'); }); a.setAttribute('aria-current', 'page'); var t = $('#sec-' + a.getAttribute('data-sec')); if (t) t.scrollIntoView({ block: 'start' }); var cr = $('.crumbs'); if (cr) { var cur = cr.querySelector('.cur'); var names = { profile: '프로필', prefs: '선호 조건', alerts: '알림 조건' }; if (cur && cur.textContent !== '내 정보') cur.textContent = names[a.getAttribute('data-sec')]; else if (cur) { cur.outerHTML = '<a href="#/me">내 정보</a><span class="sep" aria-hidden="true">/</span><span class="c cur" aria-current="page">' + names[a.getAttribute('data-sec')] + '</span>'; } } }); });
      }
    };
  };

  /* ---------- U8 로그인 · 가입 · 문서 ---------- */
  function authShell(inner, wide) {
    return '<div class="auth"><main class="auth-main" id="main"><a class="auth-logo" href="#/home" aria-label="공사온 처음 화면">' + UI.LOGO + '</a>' + inner + '</main>' +
      '<footer class="auth-foot"><a href="#/terms">이용약관</a><a href="#/privacy">개인정보처리방침</a><a href="#/help">도움말</a><a href="admin.html#/dashboard">관리자 페이지</a><span>시연용 프로토타입 · 샘플 데이터</span><span class="reset-slot" id="reset-slot"></span></footer></div>';
  }
  U.screens.login = function (r) {
    var next = r.q.next || '#/home';
    var html = authShell('<h1 data-qa="page-title">공사온 로그인</h1>' + (r.q.next ? '<div class="auth-form"><div class="auth-msg">' + I('info') + ' 로그아웃했어요. 다시 로그인하면 보던 화면으로 돌아가요.</div></div>' : '') +
      '<form class="auth-form" id="login-form" novalidate><div class="fld"><label class="field-label" for="login-id">이메일</label><label class="inp h40"><input id="login-id" data-qa="login-id" type="email" autocomplete="username" value="seojin.yoon@hangyeol.example"></label><p class="field-err" id="login-id-err"></p></div>' +
      '<div class="fld"><div class="lab-row"><label class="field-label" for="login-pw">비밀번호</label><a href="#/help">비밀번호 찾기</a></div><label class="inp h40"><input id="login-pw" type="password" autocomplete="current-password" value="demo-password"></label><p class="field-err" id="login-pw-err"></p></div>' +
      UI.btn('로그인', { cls: 'primary block lg', type: 'submit', attrs: 'data-qa="login-submit"' }) + '<div class="or">또는</div>' + UI.btn('간편인증으로 로그인', { cls: 'block lg', attrs: 'data-easy' }) +
      '<p class="auth-alt">공사온이 처음인가요? <a href="#/signup">회원가입</a></p></form>');
    return { bare: true, title: '로그인', html: html, after: function () {
      var f = $('#login-form');
      function go() { GS.sset('auth', null); location.replace(next.indexOf('#/login') === 0 ? '#/home' : next); }
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var id = $('#login-id').value.trim(), pw = $('#login-pw').value;
        $('#login-id-err').innerHTML = id && /@/.test(id) ? '' : I('exclamation') + '이메일을 입력해 주세요';
        $('#login-pw-err').innerHTML = pw ? '' : I('exclamation') + '비밀번호를 입력해 주세요';
        if (!id || !/@/.test(id) || !pw) return;
        go();
      });
      f.addEventListener('input', function (e) { var er = $('#' + e.target.id + '-err'); if (er && e.target.value) er.innerHTML = ''; });
      $('[data-easy]').onclick = function () { UI.dialog({ title: '간편인증', ok: '인증 완료', body: '<p>휴대폰 간편인증 앱에서 <b>공사온 로그인</b> 요청을 승인해 주세요.</p><p class="small muted" style="margin-top:8px">윤서진(한결종합건설) 계정으로 로그인돼요.</p>' }).then(function (ok) { if (ok) go(); }); };
    } };
  };
  U.screens.signup = function () {
    var html = authShell('<h1 data-qa="page-title">공사온 회원가입</h1><form class="auth-form" id="su-form" novalidate>' +
      '<div class="fld"><label class="field-label" for="su-co">회사명<span class="req" aria-hidden="true">*</span></label><label class="inp h40"><input id="su-co" required></label><p class="field-err" id="su-co-err"></p></div>' +
      '<div class="fld"><label class="field-label" for="su-em">업무용 이메일<span class="req" aria-hidden="true">*</span></label><label class="inp h40"><input id="su-em" type="email" required></label><p class="field-err" id="su-em-err"></p></div>' +
      '<div class="fld"><span class="field-label" id="su-l">보유 면허 공종</span><div class="ck-grid" role="group" aria-labelledby="su-l">' + GS.TYPES.slice(0, 6).map(function (t) { return '<label class="ck-item"><input type="checkbox" value="' + t.code + '"><span class="box"></span><span class="t">' + t.name + '</span></label>'; }).join('') + '</div></div>' +
      UI.btn('가입 신청', { cls: 'primary block lg', type: 'submit' }) + '<p class="auth-alt">이미 계정이 있나요? <a href="#/login">로그인</a></p></form><div class="auth-form" id="su-done" hidden><div class="auth-msg">' + I('check-circle') + ' <b>가입 신청이 접수됐어요.</b><p style="margin-top:8px" id="su-msg"></p></div>' + UI.btn('로그인 화면으로', { cls: 'block lg', href: '#/login' }) + '</div>');
    return { bare: true, title: '회원가입', html: html, after: function () {
      $('#su-form').addEventListener('submit', function (e) {
        e.preventDefault(); var co = $('#su-co').value.trim(), em = $('#su-em').value.trim();
        $('#su-co-err').innerHTML = co ? '' : I('exclamation') + '회사명을 입력해 주세요';
        $('#su-em-err').innerHTML = /@/.test(em) ? '' : I('exclamation') + '이메일 형식으로 입력해 주세요';
        if (!co || !/@/.test(em)) { (co ? $('#su-em') : $('#su-co')).focus(); return; }
        $('#su-form').hidden = true; $('#su-done').hidden = false; $('#su-msg').textContent = co + ' · ' + em + ' — 사업자 확인 후 1영업일 안에 메일로 알려 드려요.';
      });
      $('#su-form').addEventListener('input', function (e) { var er = $('#' + e.target.id + '-err'); if (er) er.innerHTML = ''; });
    } };
  };
  function docScreen(title, body) {
    return function () { return { bare: true, title: title, html: authShell('<div class="doc-page"><h1 data-qa="page-title" style="text-align:left">' + title + '</h1>' + body + '<p style="margin-top:24px"><a href="#/home" style="display:inline-flex;min-height:44px;align-items:center">' + I('angle-small-left') + ' 공사온으로 돌아가기</a></p></div>') }; };
  }
  U.screens.terms = docScreen('이용약관', '<p class="muted">시행일 2026년 12월 1일</p><h2>제1조 목적</h2><p>이 약관은 공사온이 제공하는 건설 공공입찰 정보 서비스의 이용 조건과 절차를 정합니다.</p><h2>제2조 서비스 내용</h2><ol><li>입찰공고 검색과 맞춤 추천</li><li>입찰 결과 조회와 분석 그래프</li><li>입찰 서류 내려받기와 알림</li></ol><h2>제3조 정보의 정확성</h2><p>공고 정보는 발주기관이 공개한 자료를 모은 것이며, 입찰 참가 전 원문 공고를 반드시 확인해야 합니다.</p>');
  U.screens.privacy = docScreen('개인정보처리방침', '<p class="muted">시행일 2026년 12월 1일</p><h2>수집하는 항목</h2><p>회사명, 담당자 이름, 업무용 이메일, 연락처, 보유 면허 공종, 선호 조건.</p><h2>이용 목적</h2><p>맞춤 공고 추천, 알림 발송, 고객 문의 응대.</p><h2>보관 기간</h2><p>회원 탈퇴 시까지 보관하고 탈퇴하면 바로 지웁니다. 법령이 정한 기록은 정해진 기간 동안 따로 보관합니다.</p>');
  U.screens.help = docScreen('도움말', '<h2>비밀번호를 잊었어요</h2><p>로그인 화면의 이메일로 재설정 링크를 보내 드려요. 회사 관리자에게 계정 초기화를 요청할 수도 있어요.</p><h2>맞춤 추천은 어떻게 정해지나요?</h2><p>선호 지역·공종이 맞으면 점수가 올라가고, 예산 범위와 보유 면허 공종이 맞으면 더 올라가요. 카드의 파란 칩이 맞은 항목이에요.</p><h2>서류가 열리지 않아요</h2><p>공고문은 PDF, 내역서는 표 파일(CSV)이에요. 엑셀이나 한셀에서 열 수 있어요.</p>');
})();
