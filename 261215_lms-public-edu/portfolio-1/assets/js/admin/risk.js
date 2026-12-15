/* 이탈 위험 학생: 이유를 보고 조치한다 */
(function () {
  'use strict';
  var S = window.S, M = S.api, R = S.run, N = S.admin, F = S.fmt, D = S.date, esc = S.esc, icon = S.icon, DATA = S.data;
  var flt = { why: 'all', status: 'all' };
  var WHY = [['all', '전체'], ['away', '접속 없음'], ['behind', '계획보다 뒤처짐'], ['missing', '과제 미제출'], ['unpaid', '수강료 연체']];
  function list() { return M.risks().filter(function (r) { return (flt.status === 'all' || r.status === flt.status) && (flt.why === 'all' || r.why.some(function (w) { return w.k === flt.why; })); }); }
  function filters() { var all = M.risks().filter(function (r) { return flt.status === 'all' || r.status === flt.status; }), cnt = function (w) { return w[0] === 'all' ? all.length : all.filter(function (r) { return r.why.some(function (x) { return x.k === w[0]; }); }).length; }; return '<div class="tools rkf"><label class="vh" for="rk-why">위험 이유</label><select id="rk-why" class="mshow" data-change="rk-why-s">' + WHY.map(function (w) { return '<option value="' + w[0] + '"' + (flt.why === w[0] ? ' selected' : '') + '>' + (w[0] === 'all' ? '모든 이유' : w[1]) + ' ' + cnt(w) + '</option>'; }).join('') + '</select>' + N.chips(WHY.map(function (w) { return [w[0], w[1] + ' ' + cnt(w)]; }), flt.why, 'rk-why') + '<label class="vh" for="rk-st">조치 상태</label><select id="rk-st" data-change="rk-st">' + [['all', '모든 상태'], ['조치 전', '조치 전만'], ['조치 중', '조치 중만']].map(function (o) { return '<option value="' + o[0] + '"' + (flt.status === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>'; }
  R.acts['rk-why'] = function (d) { flt.why = d.id; R.paint(); };
  R.live['rk-why-s'] = function (e) { flt.why = e.value; R.paint(); };
  R.live['rk-st'] = function (e) { flt.status = e.value; R.paint(); };
  var lv = function (r) { return '<span class="lv' + (r.level === '높음' ? '' : ' mid') + '">' + r.level + '</span>'; }, why = function (r) { return '<span class="why"><span>' + r.why.map(function (w) { return '<span>' + w.t + '</span>'; }).join('') + '</span></span>'; }, stt = function (r) { return '<span class="badge ' + (r.status === '조치 전' ? 'plain' : '') + '">' + r.status + '</span>'; };
  function evidence(r) {
    var x = r.st, o = [], days = ''; for (var i = 13; i >= 0; i--) days += '<i class="' + (M.cameOn(x, i) ? '' : 'no') + '"></i>';
    var plan = 48 + (x.no.charCodeAt(6) % 7) * 2; if (plan < x.behind + 8) plan = x.behind + 12;
    o.push('<h3>' + (x.away ? x.away + '일째 접속하지 않았습니다' : '오늘 접속했습니다') + '</h3><div class="strip" aria-hidden="true">' + days + '</div><p class="stripcap"><span>12월 2일</span><span>오늘</span></p>');
    o.push('<h3>계획보다 ' + x.behind + '%p 뒤처졌습니다</h3><div class="pv"><span>계획</span><span class="tr"><i style="width:' + plan + '%"></i></span><b>' + plan + '%</b><span>실제</span><span class="tr"><i class="a" style="width:' + (plan - x.behind) + '%"></i></span><b>' + (plan - x.behind) + '%</b></div>');
    var ms = DATA.ASSIGNMENTS.filter(function (a) { return M.missing(a.id).indexOf(x.id) >= 0; });
    o.push('<h3>' + (ms.length ? '내지 않은 과제 ' + ms.length + '건' : '과제를 모두 냈습니다') + '</h3><p class="sub">' + (ms.map(function (a) { return a.title + ' (' + F.mdShort(a.due.slice(0, 10)) + ')'; }).join('<br>') || '밀린 과제가 없습니다.') + '</p>');
    if (r.unpaid) o.push('<h3>12월 수강료가 연체됐습니다</h3><p class="sub">' + F.won(DATA.FEE) + ' · 기한 11월 25일</p>');
    return '<ul class="evid">' + o.map(function (h) { return '<li>' + h + '</li>'; }).join('') + '</ul>';
  }
  function actions(r) { return '<div class="ractions">' + N.btn('알림톡 보내기', 'rk-send', { id: r.st.id, cls: 'pri', testid: 'risk-send' }) + N.btn('상담 배정', 'rk-assign', { id: r.st.id }) + N.btn('메모', 'rk-memo', { id: r.st.id }) + '</div>'; }
  function history(r) { return '<h3 class="s" style="font-size:14px;margin:24px 0 0;color:var(--ink)">조치 이력</h3>' + (r.actions.length ? '<ul class="log">' + r.actions.map(function (a) { return '<li><small>' + a.type + ' · ' + esc(a.who) + ' · ' + F.dt(a.at) + '</small><p>' + esc(a.text) + '</p></li>'; }).join('') + '</ul>' : '<p class="sub" style="padding:8px 0">아직 조치한 기록이 없습니다.</p>'); }
  var info = function (r) { return '<p class="sub">' + r.st.grade + ' · ' + r.st.no + ' · ' + r.st.phone + '</p>'; };

  /* 표 + 오른쪽 상세. 좁은 폭에서는 목록과 상세가 따로 열린다 */
  function board(id) {
    var L = list(), r = id ? M.risk(id) : L[0];
    var h = '<div class="split"><section class="' + (id ? 'mhide' : '') + '">' + filters() + (L.length ? N.table(['학생', '이유', '마지막 접속', '위험', '상태'], L.map(function (x) { return { cls: r && x.st.id === r.st.id ? 'on' : '', c: ['<a class="nm" href="#/risk/' + x.st.id + '" data-testid="risk-row-' + x.st.id + '">' + esc(x.st.name) + '</a>', why(x), '<span class="nw sub">' + (x.st.away ? x.st.away + '일 전' : '오늘') + '</span>', lv(x), stt(x)] }; }), 'rk') : empty()) + '</section>';
    if (r) h += '<aside class="panel' + (id ? '' : ' mhide') + '"><a class="crumb monly" href="#/risk">' + icon('back') + '목록</a><div style="display:flex;justify-content:space-between;align-items:center"><h2>' + esc(r.st.name) + '</h2>' + stt(r) + '</div>' + info(r) + evidence(r) + actions(r) + history(r) + '<p style="margin-top:8px"><a class="txtbtn" href="#/students/' + r.st.id + '">수강생 정보 보기</a></p></aside>';
    return h + '</div>';
  }
  function empty() { return '<div class="empty"><p>조건에 맞는 학생이 없습니다.</p>' + N.btn('전체 보기', 'rk-clear', { view: 1 }) + '</div>'; }
  R.acts['rk-clear'] = function () { flt = { why: 'all', status: 'all' }; R.paint(); };

  function text(r) {
    var k = r.why[0].k, n = r.st.name.slice(-2);
    return { away: n + '님, ' + r.st.away + '일 동안 접속이 없어 연락드려요. 이번 주는 20분짜리 강의 하나부터 다시 시작해 볼까요?', behind: n + '님, 계획보다 진도가 늦어졌어요. 페이스를 한 단계 낮추면 주마다 할 양이 줄어듭니다. 함께 조정해 볼까요?' }[k] || n + '님, 이번 주 할 일이 남아 있어요. 어려운 점이 있으면 답장해 주세요.';
  }
  N.screens.risk = function (p, ui) {
    var id = p[0];
    if (id === 'pending') { flt = { why: 'all', status: '조치 전' }; id = null; } else if (!id && !ui.init) { flt = { why: 'all', status: 'all' }; } ui.init = 1;
    if (id && !M.risk(id)) return { redirect: 'risk' };
    var all = M.risks(), b = all.filter(function (r) { return r.status === '조치 전'; }).length;
    return { title: '이탈 위험 학생', stay: !!id && innerWidth >= 900, html: N.head('이탈 위험 학생', '전체 ' + all.length + '명 · 조치 전 ' + b + '명 · 조치 중 ' + (all.length - b) + '명', N.btn('위험 기준', 'rk-rule', { view: 1 })) + board(id) };
  };
  R.acts['rk-rule'] = function () { S.sheet({ title: '위험 기준', body: N.table(['조건', '점수|num'], [['7일 이상 접속 없음', '3'], ['계획보다 20%p 이상 뒤처짐', '3'], ['과제 2건 이상 미제출', '2'], ['수강료 연체', '1']]) + '<p style="padding-top:12px">합계 5점 이상은 ‘높음’, 3~4점은 ‘주의’입니다.</p>' }); };
  R.acts['rk-send'] = function (d) { var r = M.risk(d.id); S.sheet({ title: r.st.name + '에게 알림톡 보내기', body: '<p class="sub" style="margin-bottom:12px">받는 번호 ' + r.st.phone + '</p>' + S.field({ name: 'msg', label: '보낼 문구', hint: '고친 문구 그대로 나가고 조치 이력에 남습니다.', type: 'textarea', rows: 4, value: text(r) }), foot: '<button type="button" class="btn line" data-act="close">취소</button><button type="button" class="btn" data-act="rk-send-ok" data-id="' + d.id + '" data-testid="risk-send-confirm">보내기</button>' }); };
  function sent(id, t) { M.riskAct(id, '알림톡', t); S.toast(M.nameOf(id) + '에게 보냈습니다 · 상태 ‘조치 중’'); }
  R.acts['rk-send-ok'] = function (d, el) { var f = S.formOf(el), v = S.values(f); if (S.errors(f, v.msg ? {} : { msg: '보낼 내용을 적어 주세요.' })) return; S.close(); sent(d.id, v.msg); };
  R.acts['rk-assign'] = function (d) { S.sheet({ title: '상담 배정', body: S.field({ name: 'who', label: '맡을 사람', type: 'select', opts: M.staff().filter(function (x) { return x.role !== 'coach'; }).map(function (x) { return [x.name, x.name + ' · ' + DATA.ROLES[x.role]]; }), value: '안소율' }) + '<div class="grid2">' + S.field({ name: 'date', label: '날짜', type: 'date', value: '2026-12-16', attrs: ' min="' + DATA.TODAY + '"' }) + S.field({ name: 'way', label: '방법', type: 'select', opts: [['전화 상담', '전화'], ['대면 상담', '대면'], ['화상 상담', '화상']] }) + '</div>', foot: N.save('배정', 'rk-assign-ok', d.id) }); };
  R.acts['rk-assign-ok'] = function (d, el) { var f = S.formOf(el), v = S.values(f); if (S.errors(f, v.date >= DATA.TODAY ? {} : { date: '오늘부터 고를 수 있습니다.' })) return; S.close(); M.riskAct(d.id, '상담 배정', v.who + ' · ' + F.md(v.date) + ' ' + v.way); S.toast('상담을 배정했습니다 · 상태 ‘조치 중’'); };
  R.acts['rk-memo'] = function (d) { S.sheet({ title: M.nameOf(d.id) + ' 메모', body: S.field({ name: 'msg', label: '메모', type: 'textarea', rows: 4, hint: '메모만으로는 조치 상태가 바뀌지 않습니다.' }), foot: N.save('저장', 'rk-memo-ok', d.id) }); };
  R.acts['rk-memo-ok'] = function (d, el) { var f = S.formOf(el), v = S.values(f); if (S.errors(f, v.msg ? {} : { msg: '메모를 적어 주세요.' })) return; S.close(); M.riskAct(d.id, '메모', v.msg); S.toast('메모를 남겼습니다'); };
})();
