/* 조사원 모드 — 조사 목록 · 조사 입력 · 업로드 내역 · 계정 · 로그인 */
(function (root) {
  'use strict';
  var A, D, S, icon, esc, $, $$;
  var STATE_NAME = { todo: '조사 전', draft: '작성 중', done: '업로드 완료' };
  var STATE_ORDER = { draft: 0, todo: 1, done: 2 };
  var formUI = { space: 'entrance' };

  function stateMark(st) {
    var g = st === 'done' ? '<circle cx="8" cy="8" r="7.5" fill="#2E9E62"/><path d="M4.6 8.2l2.2 2.2 4.6-4.8" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
      : st === 'draft' ? '<circle cx="8" cy="8" r="7" fill="#fff" stroke="#2251D1" stroke-width="1.6"/><path d="M8 1a7 7 0 010 14z" fill="#2251D1"/>'
      : '<circle cx="8" cy="8" r="7" fill="#fff" stroke="#6C6C6C" stroke-width="1.6"/>';
    return '<svg class="svm" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">' + g + '</svg>';
  }
  function stateLabel(st) { return '<span class="sv-state sv-' + st + '">' + stateMark(st) + '<span data-survey-state>' + STATE_NAME[st] + '</span></span>'; }
  function acctBar() {
    return '<header class="acct-bar"><div class="who"><span class="av" aria-hidden="true">' + D.ACCOUNT.name.charAt(0) + '</span><span><span class="nm" style="display:block">' + D.ACCOUNT.name + ' 조사원</span><span class="tm">' + D.ACCOUNT.team + '</span></span></div>' +
      '<button type="button" class="btn-text" data-logout style="text-decoration:none;display:inline-flex;align-items:center;gap:8px">' + icon('logout', 18) + '로그아웃</button></header>';
  }
  function draftOf(id) { var d = S.drafts[id]; if (!d) d = S.drafts[id] = { judge: {}, measure: {}, memo: '', photos: [] }; return d; }
  function judgedCount(id) { var d = S.drafts[id]; return d ? Object.keys(d.judge).length : (S.surveys[id].judged || 0); }

  function surveyRow(sv, opts) {
    var st = S.surveys[sv.id];
    var right = st.state === 'done' ? '<span class="t-caption sub tnum">사진 ' + st.photos + '장 · 판정 ' + st.judged + ' / 12</span>'
      : st.state === 'draft' ? '<span class="t-caption sub tnum">판정 ' + judgedCount(sv.id) + ' / 12 · 마감 ' + sv.due + '</span>'
      : '<span class="t-caption sub tnum">마감 ' + sv.due + '</span>';
    return '<a class="place-row" href="#/survey/' + sv.id + '" data-survey-row="' + sv.id + '">' +
      '<span class="thumb">' + (sv.thumb ? '<img src="' + D.img(sv.thumb) + '" alt="">' : icon('building', 28)) + '</span>' +
      '<span class="pr-body"><span class="pr-name">' + esc(sv.name) + '</span><span class="pr-meta">' + esc(sv.addr) + ' · ' + A.distText(sv.dist) + '</span>' +
      '<span style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 12px;margin-top:8px">' + stateLabel(st.state) + right + '</span></span></a>';
  }
  function counts() {
    var c = { todo: 0, draft: 0, done: 0 };
    D.SURVEYS.forEach(function (s) { c[S.surveys[s.id].state]++; });
    return c;
  }

  /* ───────── 조사 목록 ───────── */
  var listFilter = 'all';
  function viewList() {
    var c = counts(), total = D.SURVEYS.length;
    var body;
    /* 오늘 할 일 먼저: 작성 중 → 조사 전(마감 가까운 순) → 업로드 완료 */
    var chips = [['all', '전체', total], ['draft', '작성 중', c.draft], ['todo', '조사 전', c.todo], ['done', '업로드 완료', c.done]];
    var rows = D.SURVEYS.filter(function (s) { return listFilter === 'all' || S.surveys[s.id].state === listFilter; })
      .sort(function (a, b) { var d = STATE_ORDER[S.surveys[a.id].state] - STATE_ORDER[S.surveys[b.id].state]; return d || (a.due < b.due ? -1 : a.due > b.due ? 1 : 0); });
    var emptyText = { draft: ['작성 중인 조사가 없어요', '조사 대상을 열고 판정하다 임시 저장하면 여기에 모여요.'], todo: ['남은 조사가 없어요', '배정된 곳을 모두 조사했어요.'], done: ['아직 올린 조사가 없어요', '조사 입력에서 [업로드]를 누르면 여기에 모여요.'] };
    var et = emptyText[listFilter] || ['배정된 조사 대상이 없어요', ''];
    body = '<h1 class="t-display pad" style="padding-top:16px">조사 목록</h1><p class="t-small sub pad tnum" style="margin-top:8px">이번 주 배정 ' + total + '곳 · 업로드 완료 ' + c.done + '곳 · 작성 중·마감 가까운 순</p>' +
      '<div class="chips sv-chips" role="group" aria-label="상태로 거르기">' + chips.map(function (x) {
        var on = listFilter === x[0];
        return '<button type="button" class="chip" data-sfilter="' + x[0] + '" aria-pressed="' + on + '"><span>' + (on ? icon('check', 14) : (x[0] !== 'all' ? stateMark(x[0]) : '')) + x[1] + ' <span class="tnum">' + x[2] + '</span></span></button>';
      }).join('') + '</div>' +
      (rows.length ? rows.map(function (s) { return surveyRow(s); }).join('') : '<div class="empty"><p class="t-body-strong">' + et[0] + '</p><p class="t-small sub">' + et[1] + '</p><button type="button" class="btn btn-outline" data-sfilter="all">전체 ' + total + '곳 보기</button></div>') + '<div style="height:24px"></div>';
    var html = '<div class="page" data-survey-list>' + acctBar() + '<div class="scroll">' + body + '</div>' + A.tabbar(A.SURVEY_TABS, 'survey') + '</div>';
    return {
      html: html, after: function (view) {
        bindLogout(view);
        $$('[data-sfilter]', view).forEach(function (b) { b.addEventListener('click', function () { listFilter = b.getAttribute('data-sfilter'); A.render(); var nb = $('[data-sfilter="' + listFilter + '"]'); if (nb) nb.focus(); }); });
      }
    };
  }
  function bindLogout(view) {
    var b = $('[data-logout]', view); if (!b) return;
    b.addEventListener('click', function () {
      var L = A.openLayer(A.sheet('로그아웃', '<div class="sheet-sec"><p class="t-body">' + D.ACCOUNT.name + ' 조사원 계정에서 로그아웃할까요?</p><p class="t-small sub" style="margin-top:8px">작성 중인 조사는 이 기기에 남아 있어요.</p></div>',
        '<button type="button" class="btn btn-outline" style="flex:1" data-close>취소</button><button type="button" class="btn btn-primary" style="flex:1" data-do-logout>로그아웃</button>'));
      $('[data-do-logout]', L).onclick = function () { S.loggedIn = false; A.save(); A.closeLayer(true); A.go('#/survey/login'); A.toast('로그아웃했어요'); };
    });
  }

  /* ───────── 조사 입력 (다안 A·B·C) ───────── */
  function judgeGroup(q, d) {
    var v = d.judge[q.id];
    return '<div class="judge" role="radiogroup" aria-label="' + esc(q.name) + ' 판정">' + [['fit', '적합'], ['unfit', '부적합'], ['na', '비해당']].map(function (o) {
      return '<button type="button" role="radio" data-judge-option data-q="' + q.id + '" data-value="' + o[0] + '" aria-checked="' + (v === o[0]) + '">' + A.statusMark(o[0], 14) + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function measureField(q, d) {
    if (!q.unit) return '';
    return '<div class="field"><div class="inbox" style="min-height:48px"><input inputmode="decimal" data-measure="' + q.id + '" aria-label="' + esc(q.name) + ' 측정값" placeholder="측정값" value="' + esc(d.measure[q.id] || '') + '"><span class="unit">' + q.unit + '</span></div></div>';
  }
  function qBlock(q, d, big) {
    return '<li class="q" data-q-item="' + q.id + '"><div class="q-head">' + icon(q.icon, big ? 32 : 24) + '<div><p class="' + (big ? 't-section' : 'q-name') + '">' + esc(q.name) + '</p><p class="q-rule">기준 ' + esc(q.rule) + '</p></div></div>' + judgeGroup(q, d) + measureField(q, d) + '</li>';
  }
  function photoBlock(d) {
    return '<section class="pad" style="padding-top:24px;padding-bottom:8px"><h2 class="t-sheet-section" style="margin-bottom:4px">건물 현장 사진 <span class="sub tnum">' + d.photos.length + '장</span></h2><p class="t-small sub" style="margin-bottom:12px">공간과 관계없이 이 건물 조사에 함께 올라가요. 촬영일·위치·층은 사진 정보로 자동 입력돼요</p>' +
      '<div class="photo-strip"><button type="button" class="add-photo" data-add-photo>' + icon('camera', 24) + '사진 추가</button>' +
      d.photos.map(function (ph, i) { return '<span class="pthumb"><img src="' + D.img(ph) + '" alt="현장 사진 ' + (i + 1) + '"><button type="button" class="icon-btn rm" data-rm-photo="' + i + '" aria-label="현장 사진 ' + (i + 1) + ' 빼기"><span class="disc">' + icon('close', 14) + '</span></button></span>'; }).join('') + '</div></section>';
  }
  function memoBlock(d) {
    return '<section class="pad" style="padding-top:24px;padding-bottom:24px"><h2 class="t-sheet-section" style="margin-bottom:12px">메모</h2><div class="inbox"><textarea data-memo aria-label="조사 메모" placeholder="예: 카페 출입문 이동식 경사로 상시 비치 확인">' + esc(d.memo || '') + '</textarea></div></section>';
  }
  function spaceDone(id, d) { return D.SURVEY_ITEMS.filter(function (x) { return x.space === id && d.judge[x.id]; }).length; }
  function spaceTile(s, d) {
    var qs = D.SURVEY_ITEMS.filter(function (x) { return x.space === s.id; });
    var done = spaceDone(s.id, d), full = done === qs.length;
    var bad = qs.some(function (x) { return d.judge[x.id] === 'unfit'; });
    var on = formUI.space === s.id;
    var state = full ? '<span class="sp-st sp-done">' + A.statusMark('fit', 12) + '완료</span>' : '<span class="sp-st tnum">' + done + ' / ' + qs.length + '</span>';
    return '<button type="button" class="sp-tile' + (full ? ' is-done' : '') + '" data-space="' + s.id + '" aria-pressed="' + on + '" aria-label="' + s.name + ', ' + (full ? '판정 완료' + (bad ? ', 부적합 있음' : '') : done + ' / ' + qs.length + ' 판정') + '">' +
      '<span class="sp-box">' + icon(s.icon, 24) + state + '</span><span class="sp-name">' + s.short + '</span></button>';
  }
  function viewForm(sv) {
    var d = draftOf(sv.id), n = Object.keys(d.judge).length, total = D.SURVEY_ITEMS.length;
    var head = '<div class="topbar line"><button type="button" class="icon-btn" data-form-back aria-label="뒤로">' + icon('arrowLeft', 22) + '</button><span class="tb-title">조사 입력</span>' +
      '<button type="button" class="btn-text" data-temp style="text-decoration:none">임시 저장</button></div>';
    var info = '<section class="pad" style="padding-top:20px;padding-bottom:20px"><h1 class="t-title-strong">' + esc(sv.name) + '</h1><p class="t-small sub" style="margin-top:8px">' + esc(sv.addr) + ' · ' + esc(sv.floor) + '</p>' +
      '<p class="t-small tnum" style="margin-top:4px">마감 ' + sv.due + '</p></section><div class="divider"></div>';
    var body = '', foot;
    var errLine = '<span class="err" data-up-err role="alert"' + (formUI.err && !n ? '' : ' hidden') + '>' + A.statusMark('unfit', 14) + '판정한 항목이 없어요</span>';
    var progressL = '<div class="bb-l"><span class="t-caption sub">판정</span><span class="bb-big tnum" data-judged>' + n + ' / ' + total + '</span>' + errLine + '</div>';
    var spIdx = 0;
    D.SURVEY_SPACES.forEach(function (s, k) { if (s.id === formUI.space) spIdx = k; });
    var sp = D.SURVEY_SPACES[spIdx], nextSp = D.SURVEY_SPACES[spIdx + 1];
    var qs = D.SURVEY_ITEMS.filter(function (x) { return x.space === sp.id; });
    /* 공간 고르기: 5칸 격자(가로 스크롤 없음) + 스크롤해도 위에 고정 */
    var tiles = '<nav class="sp-bar" data-sp-bar aria-label="공간 고르기"><ul class="sp-grid">' + D.SURVEY_SPACES.map(function (s) { return '<li>' + spaceTile(s, d) + '</li>'; }).join('') + '</ul></nav>';
    body = info + tiles +
      '<section class="pad" style="padding-top:24px"><div class="sp-title"><h2 class="t-sheet-section" style="font-weight:600">' + sp.name + '</h2><span class="t-small sub tnum" data-sp-count>' + spaceDone(sp.id, d) + ' / ' + qs.length + ' 판정</span></div><ul>' + qs.map(function (x) { return qBlock(x, d); }).join('') + '</ul>' +
      (nextSp ? '<button type="button" class="btn btn-outline btn-block" data-space-next="' + nextSp.id + '" style="margin:8px 0 24px">다음 공간: ' + nextSp.name + icon('chevronRight', 18) + '</button>' : '<p class="t-small sub" style="margin:8px 0 24px">마지막 공간이에요. 사진·메모를 확인하고 업로드하세요.</p>') +
      '</section><div class="divider"></div>' + photoBlock(d) + memoBlock(d);
    foot = '<div class="bottombar">' + progressL + '<button type="button" class="btn btn-primary btn-pill" data-upload>' + icon('upload', 18) + '업로드</button></div>';
    var html = '<div class="page" data-survey-form="' + sv.id + '">' + head + '<div class="scroll" data-fscroll>' + body + '</div>' + foot + '</div>';
    return { html: html, after: function (view) { bindForm(view, sv, d); } };
  }
  var dirty = false;
  function refreshCounts(view, d) {
    var n = Object.keys(d.judge).length;
    $$('[data-judged]', view).forEach(function (el) {
      if (el.classList.contains('bb-big')) el.textContent = n + ' / ' + D.SURVEY_ITEMS.length;
    });
    if (n) { formUI.err = false; $$('[data-up-err]', view).forEach(function (e) { e.hidden = true; }); }
  }
  function bindForm(view, sv, d) {
    var sc = $('[data-fscroll]', view);
    if (formUI.keepScroll != null) { sc.scrollTop = formUI.keepScroll; formUI.keepScroll = null; }
    $$('[data-judge-option]', view).forEach(function (b) {
      b.addEventListener('click', function () {
        var q = b.getAttribute('data-q'), v = b.getAttribute('data-value');
        if (d.judge[q] === v) delete d.judge[q]; else d.judge[q] = v;
        dirty = true; A.save();
        $$('[data-judge-option][data-q="' + q + '"]', view).forEach(function (x) { x.setAttribute('aria-checked', String(d.judge[q] === x.getAttribute('data-value'))); });
        refreshCounts(view, d);
        /* 공간 타일·공간 제목의 진행 표시 갱신(같은 자리에서 내용만) */
        var item = D.SURVEY_ITEMS.filter(function (x) { return x.id === q; })[0];
        var sp = D.SURVEY_SPACES.filter(function (s) { return s.id === item.space; })[0];
        var tile = $('[data-space="' + item.space + '"]', view);
        if (tile) tile.outerHTML = spaceTile(sp, d);
        bindTiles(view);
        var cnt = $('[data-sp-count]', view), total = D.SURVEY_ITEMS.filter(function (x) { return x.space === item.space; }).length;
        if (cnt) cnt.textContent = spaceDone(item.space, d) + ' / ' + total + ' 판정';
      });
    });
    $$('[data-measure]', view).forEach(function (inp) { inp.addEventListener('input', function () { d.measure[inp.getAttribute('data-measure')] = inp.value; dirty = true; A.save(); }); });
    var memo = $('[data-memo]', view); if (memo) memo.addEventListener('input', function () { d.memo = memo.value; dirty = true; A.save(); });
    $$('[data-add-photo]', view).forEach(function (b) { b.addEventListener('click', function () { openPicker(view, sv, d); }); });
    $$('[data-rm-photo]', view).forEach(function (b) { b.addEventListener('click', function () { d.photos.splice(+b.getAttribute('data-rm-photo'), 1); dirty = true; A.save(); formUI.keepScroll = sc.scrollTop; A.render(); A.toast('사진을 뺐어요'); }); });
    bindTiles(view);
    $$('[data-space-next]', view).forEach(function (b) { b.addEventListener('click', function () { switchSpace(b.getAttribute('data-space-next'), true); }); });
    $$('[data-upload]', view).forEach(function (b) { b.addEventListener('click', function () { upload(view, sv, d); }); });
    var tmp = $('[data-temp]', view); if (tmp) tmp.addEventListener('click', function () { tempSave(sv, d); A.toast('임시 저장했어요'); dirty = false; });
    $('[data-form-back]', view).addEventListener('click', function () {
      if (!dirty) { A.go('#/survey'); return; }
      var L = A.openLayer(A.sheet('작성한 내용을 임시 저장할까요?', '<div class="sheet-sec"><p class="t-body">판정 ' + Object.keys(d.judge).length + '항목 · 사진 ' + d.photos.length + '장을 작성했어요. 임시 저장하면 조사 목록에 「작성 중」으로 남아요.</p></div>',
        '<button type="button" class="btn btn-outline" style="flex:1" data-discard>저장하지 않고 나가기</button><button type="button" class="btn btn-primary" style="flex:1" data-keep>임시 저장</button>'));
      $('[data-keep]', L).onclick = function () { tempSave(sv, d); dirty = false; A.closeLayer(true); A.go('#/survey'); A.toast('임시 저장했어요'); };
      $('[data-discard]', L).onclick = function () {
        if (S.surveys[sv.id].state === 'todo') delete S.drafts[sv.id];
        A.save(); dirty = false; A.closeLayer(true); A.go('#/survey');
      };
    });
  }
  function bindTiles(view) {
    $$('[data-space]', view).forEach(function (b) {
      if (b._bound) return; b._bound = true;
      b.addEventListener('click', function () { switchSpace(b.getAttribute('data-space'), false); });
    });
  }
  /* 공간 바꾸기: 고정된 공간 줄 바로 아래로 공간 제목을 맞춘다 */
  function switchSpace(id, fromNext) {
    var sc = $('[data-fscroll]'), bar = $('[data-sp-bar]');
    var stuck = bar && sc && bar.offsetTop < sc.scrollTop + 1;
    formUI.space = id;
    var keep = sc ? sc.scrollTop : 0;
    A.render();
    var sc2 = $('[data-fscroll]'), bar2 = $('[data-sp-bar]'), title = $('.sp-title');
    if (sc2) sc2.scrollTop = (stuck || fromNext) ? Math.max(0, title.parentNode.offsetTop - bar2.offsetHeight) : keep;
    var f = fromNext ? $('.sp-title h2') : $('[data-space="' + id + '"]');
    if (f) { if (fromNext) f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
  }
  function tempSave(sv, d) {
    var st = S.surveys[sv.id];
    if (st.state !== 'done') st.state = 'draft';
    st.judged = Object.keys(d.judge).length; st.photos = d.photos.length;
    A.save();
  }
  function upload(view, sv, d) {
    var n = Object.keys(d.judge).length;
    if (!n) {
      formUI.err = true;
      $$('[data-up-err]', view).forEach(function (e) { e.hidden = false; });
      return;
    }
    var t = A.nowParts();
    S.surveys[sv.id] = { state: 'done', judged: n, photos: d.photos.length, uploadedAt: t.date + ' ' + t.time };
    S.history.unshift({ date: t.date, time: t.time, place: sv.name, photos: d.photos.length, judged: n, isNew: true });
    if (sv.place) S.surveyedOverride[sv.place] = t.date;
    delete S.drafts[sv.id];
    dirty = false; formUI.err = false; formUI.space = 'entrance';
    A.save();
    A.go('#/survey');
    A.toast(sv.name + ' 조사 자료를 올렸어요 · 사진 ' + d.photos.length + '장');
  }
  function openPicker(view, sv, d) {
    var sc = $('[data-fscroll]', view);
    var album = D.SAMPLE_PHOTOS.map(function (p) {
      var on = d.photos.indexOf(p.img) >= 0;
      return '<button type="button" data-photo-pick="' + p.id + '" aria-pressed="' + on + '" aria-label="' + esc(p.alt) + (on ? ', 추가됨' : '') + '"><img src="' + D.img(p.img) + '" alt=""><span class="pick-check">' + (on ? icon('check', 14) : '') + '</span></button>';
    }).join('');
    var L = A.openLayer(A.sheet('사진 추가', '<div class="sheet-sec"><button type="button" class="btn btn-primary btn-block" data-shoot>' + icon('camera', 20) + '사진 촬영</button>' +
      '<h2 style="margin-top:24px;margin-bottom:12px">최근 사진</h2><div class="album">' + album + '</div>' +
      '<p class="t-small sub" style="margin-top:16px">촬영일 ' + A.nowParts().date + ' · ' + esc(sv.name) + ' · 1층 — 사진 정보로 자동 입력</p></div>'));
    function add(img) {
      d.photos.push(img); dirty = true; A.save(); A.closeLayer(true);
      formUI.keepScroll = sc.scrollTop; A.render(); A.toast('사진 1장을 추가했어요');
    }
    $$('[data-photo-pick]', L).forEach(function (b) {
      b.addEventListener('click', function () {
        var p = D.SAMPLE_PHOTOS.filter(function (x) { return x.id === b.getAttribute('data-photo-pick'); })[0];
        var i = d.photos.indexOf(p.img);
        if (i >= 0) { d.photos.splice(i, 1); A.save(); b.setAttribute('aria-pressed', 'false'); $('.pick-check', b).innerHTML = ''; b.setAttribute('aria-label', p.alt); dirty = true; formUI.keepScroll = sc.scrollTop; A.toast('사진을 뺐어요'); }
        else add(p.img);
      });
    });
    $('[data-shoot]', L).addEventListener('click', function () {
      var next = D.SAMPLE_PHOTOS.filter(function (x) { return d.photos.indexOf(x.img) < 0; })[0] || D.SAMPLE_PHOTOS[0];
      add(next.img);
    });
  }

  /* ───────── 업로드 내역 ───────── */
  function viewHistory() {
    var days = [], map = {};
    S.history.forEach(function (h) { if (!map[h.date]) { map[h.date] = []; days.push(h.date); } map[h.date].push(h); });
    var html = '<div class="page" data-history>' + acctBar() + '<div class="scroll"><h1 class="t-display pad" style="padding-top:16px">업로드 내역</h1><p class="t-small sub pad tnum" style="margin-top:8px">최근 ' + S.history.length + '건 · 모두 센터 서버로 전송됨</p>' +
      days.map(function (day) {
        var rows = map[day];
        return '<section><h2 class="t-sheet-section timeline-day tnum">' + day + '</h2><ol>' + rows.map(function (h, i) {
          return '<li class="tl-row"><span class="tl-time">' + h.time + '</span><span class="tl-line" aria-hidden="true"><i></i>' + (i < rows.length - 1 ? '<b></b>' : '') + '</span><span class="tl-body"><span class="t-body-strong">' + esc(h.place) + '</span>' +
            '<span class="t-small sub tnum">사진 ' + h.photos + '장 · 판정 ' + h.judged + '항목</span><span class="sv-state sv-done" style="margin-top:2px">' + stateMark('done') + '전송됨</span></span></li>';
        }).join('') + '</ol></section>';
      }).join('') + '<div style="height:24px"></div></div>' + A.tabbar(A.SURVEY_TABS, 'history') + '</div>';
    return { html: html, after: bindLogout };
  }

  /* ───────── 계정 ───────── */
  function viewAccount() {
    var a = D.ACCOUNT;
    var html = '<div class="page" data-account><div class="scroll"><div class="page-h1"><h1 class="t-display pad" style="padding-bottom:16px">계정</h1></div>' +
      '<div class="acct-card"><div class="ac-top"><span class="av" aria-hidden="true">' + a.name.charAt(0) + '</span><div><p class="t-sheet-section" style="font-weight:600">' + a.name + '</p><p class="t-small sub">' + a.role + ' · 로그인됨</p></div></div>' +
      '<dl style="margin:0"><div class="kv"><dt>소속</dt><dd>' + a.team + '</dd></div><div class="kv"><dt>담당 지역</dt><dd>' + a.area + '</dd></div><div class="kv"><dt>권한</dt><dd>조사 등록 · 사진 업로드</dd></div><div class="kv"><dt>계정 ID</dt><dd>' + a.id + '</dd></div></dl></div>' +
      '<div class="pad" style="display:flex;flex-direction:column;gap:12px;margin-top:24px"><a class="btn btn-outline btn-block" href="#/map">' + icon('map', 18) + '이용자 화면으로</a>' +
      '<button type="button" class="btn btn-gray btn-block" data-logout style="font-weight:600">' + icon('logout', 18) + '로그아웃</button></div><div style="height:24px"></div></div>' + A.tabbar(A.SURVEY_TABS, 'account') + '</div>';
    return { html: html, after: bindLogout };
  }

  /* ───────── 로그인 ───────── */
  function viewLogin() {
    var html = '<div class="page" data-login><div class="login"><span class="org-mark" aria-hidden="true">한빛</span><h1 class="t-title-strong">조사원 로그인</h1><p class="t-small sub lg-sub">한빛 무장애정보센터 현장조사 계정</p>' +
      '<form data-login-form novalidate><div class="inbox lbl" data-f-id><label for="lg-id">조사원 ID</label><input id="lg-id" autocomplete="username" value="' + D.ACCOUNT.id + '"></div>' +
      '<p class="field-err" data-err-id hidden>' + A.statusMark('unfit', 14) + '조사원 ID를 입력해 주세요</p>' +
      '<div class="inbox lbl" data-f-pw><label for="lg-pw">비밀번호</label><input id="lg-pw" type="password" autocomplete="current-password" value="sample-pass"></div>' +
      '<p class="field-err" data-err-pw hidden>' + A.statusMark('unfit', 14) + '비밀번호를 입력해 주세요</p>' +
      '<button type="submit" class="btn btn-primary btn-block" data-login-submit>로그인</button></form>' +
      '<div style="display:flex;align-items:center;gap:12px;margin:24px 0 8px"><span style="flex:1;height:1px;background:var(--c-line)"></span><span class="t-caption sub">또는</span><span style="flex:1;height:1px;background:var(--c-line)"></span></div>' +
      '<a class="btn btn-outline btn-block" href="#/map">이용자 화면으로 돌아가기</a></div></div>';
    return {
      html: html, after: function (view) {
        var f = $('[data-login-form]', view), id = $('#lg-id', view), pw = $('#lg-pw', view);
        function check(el, box, err) { var ok = !!el.value.trim(); box.classList.toggle('err', !ok); err.hidden = ok; return ok; }
        id.addEventListener('input', function () { if (id.value.trim()) check(id, $('[data-f-id]', view), $('[data-err-id]', view)); });
        pw.addEventListener('input', function () { if (pw.value.trim()) check(pw, $('[data-f-pw]', view), $('[data-err-pw]', view)); });
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          var a = check(id, $('[data-f-id]', view), $('[data-err-id]', view)), b = check(pw, $('[data-f-pw]', view), $('[data-err-pw]', view));
          if (!a) { id.focus(); return; } if (!b) { pw.focus(); return; }
          S.loggedIn = true; A.save(); A.go('#/survey'); A.toast(D.ACCOUNT.name + ' 조사원으로 로그인했어요');
        });
      }
    };
  }

  root.SURVEY = {
    view: function (parts, api) {
      A = api; D = api.D; S = api.S; icon = api.icon; esc = api.esc; $ = api.$; $$ = api.$$;
      var sub = parts[1];
      if (sub === 'login') return viewLogin();
      if (!S.loggedIn) { location.replace('#/survey/login'); return null; }
      if (!sub) return viewList();
      if (sub === 'history') return viewHistory();
      if (sub === 'account') return viewAccount();
      var sv = D.SURVEYS.filter(function (s) { return s.id === sub; })[0];
      if (!sv) { location.replace('#/survey'); return null; }
      if (S.surveys[sv.id].state === 'done') { return viewDone(sv); }
      if (formUI.sid !== sv.id) { formUI.sid = sv.id; formUI.space = 'entrance'; dirty = false; }
      return viewForm(sv);
    }
  };
  /* 업로드 완료 대상 다시 열기: 올린 결과 확인(읽기 전용) */
  function viewDone(sv) {
    var st = S.surveys[sv.id];
    var html = '<div class="page" data-survey-done><div class="topbar line"><button type="button" class="icon-btn" data-b aria-label="뒤로">' + icon('arrowLeft', 22) + '</button><span class="tb-title">조사 결과</span><span style="width:44px"></span></div>' +
      '<div class="scroll"><section class="pad" style="padding-top:20px;padding-bottom:20px"><h1 class="t-section">' + esc(sv.name) + '</h1><p class="t-small sub" style="margin-top:8px">' + esc(sv.addr) + ' · ' + esc(sv.floor) + '</p><div style="margin-top:12px">' + stateLabel('done') + '</div></section><div class="divider"></div>' +
      '<dl class="pad" style="margin:16px 0"><div class="kv" style="border-top:0"><dt>업로드</dt><dd class="tnum">' + (st.uploadedAt || '') + '</dd></div><div class="kv"><dt>판정</dt><dd class="tnum">' + st.judged + ' / 12항목</dd></div><div class="kv"><dt>사진</dt><dd class="tnum">' + st.photos + '장</dd></div></dl>' +
      (sv.place ? '<div class="pad"><a class="btn btn-outline btn-block" href="#/place/' + sv.place + '">이용자 화면에서 보기</a></div>' : '') + '</div></div>';
    return { html: html, after: function (view) { $('[data-b]', view).addEventListener('click', function () { A.go('#/survey'); }); } };
  }
})(window);
