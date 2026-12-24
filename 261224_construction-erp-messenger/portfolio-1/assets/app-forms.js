/* 현장일지(a·b·c안) · 일지 목록·상세 · 현장공사비 지출 · 지출 목록 · 일용직관리(출역) · 사진 등록 */
(function (root) {
  'use strict';
  var App = root.App, Calc = Moru.Calc, Fmt = Moru.Fmt, esc = Fmt.esc, A = App.actions;
  var WEATHER = ['맑음', '구름 많음', '흐림', '비', '눈'];
  var DEFAULT_WEATHER = { sky: '맑음', min: -3, max: 5, rain: 0 };

  function projOptions(sel, id) {
    var ps = Calc.projectsOf(App.S, App.co()).filter(function (p) { return p.status === '진행 중'; });
    return '<select class="sel" id="' + id + '"><option value="">공사 선택</option>' + ps.map(function (p) { return '<option value="' + p.id + '"' + (p.id === sel ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select>';
  }
  function pickProject(r) { var p = r.q.get('p'); var ok = p && Calc.project(App.S, p) && Calc.project(App.S, p).companyId === App.co(); return ok ? p : (Calc.projectsOf(App.S, App.co()).filter(function (x) { return x.status === '진행 중'; })[0] || {}).id; }

  /* ---------- 현장일지 ---------- */
  function logDraft(pid) {
    var d = App.S.drafts['log-' + pid];
    if (!d) {
      var att = Calc.attendance(App.S, pid);
      d = { pid: pid, date: Fmt.todayKey(), weather: JSON.parse(JSON.stringify(DEFAULT_WEATHER)), today: '', tomorrow: '', note: '', att: att.rows.map(function (r) { return { partner: r.partner, trade: r.trade, name: r.name, today: r.today, prev: r.prev }; }), materials: [{ kind: '입고', name: '석고보드 9.5T', qty: 120, unit: '장' }], photos: ['site-ceiling-frame', 'site-drywall'], savedAt: null };
    }
    return d;
  }
  function attTable(d, editable) {
    return '<table class="tbl"><thead><tr><th>공종 · 업체</th><th>금일</th><th>누계</th></tr></thead><tbody>' + d.att.map(function (r, i) {
      return '<tr><td>' + esc(r.trade) + '<small>' + esc(r.name) + '</small></td><td>' + (editable ? '<label class="sr" for="att-' + i + '">' + esc(r.name) + ' 금일 인원</label><input class="inp tnum" style="width:64px;height:44px;text-align:right;padding:0 8px" inputmode="numeric" id="att-' + i + '" data-att-i="' + i + '" value="' + r.today + '">' : r.today) + '</td><td data-att-cum="' + i + '">' + (r.prev + r.today) + '</td></tr>';
    }).join('') + '</tbody><tfoot><tr><td>합계</td><td id="att-today-sum">' + d.att.reduce(function (s, r) { return s + r.today; }, 0) + '</td><td id="att-cum-sum">' + d.att.reduce(function (s, r) { return s + r.prev + r.today; }, 0) + '</td></tr></tfoot></table>';
  }
  function matRows(d) {
    return d.materials.map(function (m, i) {
      return '<div class="line-item" data-mat="' + i + '"><div class="hd"><span>자재 ' + (i + 1) + '</span><button type="button" class="ibtn" data-action="mat-del" data-i="' + i + '" aria-label="자재 ' + (i + 1) + ' 삭제">' + icon('trash', 20) + '</button></div>' +
        '<div class="seg" role="group" aria-label="구분" style="margin-bottom:8px"><button type="button" data-action="mat-kind" data-i="' + i + '" data-v="발주" aria-pressed="' + (m.kind === '발주') + '">발주</button><button type="button" data-action="mat-kind" data-i="' + i + '" data-v="입고" aria-pressed="' + (m.kind === '입고') + '">입고</button></div>' +
        '<div class="grid" style="grid-template-columns:1fr 72px 64px"><label class="sr" for="mat-n-' + i + '">자재명</label><input class="inp" id="mat-n-' + i + '" data-mat-f="name" data-i="' + i + '" value="' + esc(m.name) + '" placeholder="자재명"><label class="sr" for="mat-q-' + i + '">수량</label><input class="inp tnum" id="mat-q-' + i + '" data-mat-f="qty" data-i="' + i + '" inputmode="numeric" value="' + m.qty + '" style="text-align:right"><label class="sr" for="mat-u-' + i + '">단위</label><select class="sel" id="mat-u-' + i + '" data-mat-f="unit" data-i="' + i + '" style="padding:0 24px 0 8px;background-position:right 4px center">' + ['장', '본', '개', '롤', '㎡', '톤'].map(function (u) { return '<option' + (u === m.unit ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></div></div>';
    }).join('');
  }
  function photoThumbs(d) {
    return '<div class="thumbs">' + d.photos.map(function (p) { return '<img src="' + App.img(p) + '" alt="첨부 사진">'; }).join('') + '<button type="button" data-action="log-photo">' + icon('camera', 22) + '<span>추가</span></button></div>';
  }
  function weatherFields(d) {
    return '<select class="v" id="log-weather" aria-label="날씨" style="flex:1;text-align:right;text-align-last:right">' + WEATHER.map(function (w) { return '<option' + (w === d.weather.sky ? ' selected' : '') + '>' + w + '</option>'; }).join('') + '</select>' + icon('down', 20, 'chev');
  }
  var errSlot = function (id) { return '<div class="errmsg" id="' + id + '" aria-live="polite"></div>'; };

  function logForm(d, p) {
    var att = d.att.reduce(function (s, r) { return s + r.today; }, 0), cum = d.att.reduce(function (s, r) { return s + r.prev + r.today; }, 0);
    var weather = App.mem.weatherEdit
      ? '<div class="frow"><label class="lb" for="log-weather">날씨</label>' + weatherFields(d) + '</div>'
      : '<div class="frow"><span class="lb">날씨</span><span class="v tnum">' + esc(d.weather.sky) + ' · 최저 ' + d.weather.min + '° / 최고 ' + d.weather.max + '° · 강수 ' + d.weather.rain + '%</span><button type="button" class="txtbtn accent" data-action="log-weather-edit" style="font-size:15px;margin-right:-12px">수정</button></div>';
    return '<div class="band">기본 정보</div>' +
      '<div class="frow"><span class="lb">공사</span><span class="v">' + esc(p.name) + '</span></div>' +
      '<div class="frow"><span class="lb">작성일자</span><span class="v tnum">' + Fmt.date(d.date) + '</span></div>' + weather +
      '<div class="band">공사업무</div>' +
      '<div class="field"><label for="log-today">금일 공사업무</label><textarea class="ta" id="log-today" placeholder="예: 2구역 경량 천장틀 설치">' + esc(d.today) + '</textarea>' + errSlot('err-today') + '</div>' +
      '<div class="field"><label for="log-tomorrow">명일 공사업무</label><textarea class="ta" id="log-tomorrow" placeholder="예: 2구역 석고보드 1차 붙임, 3구역 전기 배관">' + esc(d.tomorrow) + '</textarea></div>' +
      '<div class="field" style="padding-bottom:16px"><label for="log-note">특기사항</label><textarea class="ta" id="log-note" style="min-height:72px" placeholder="예: 오후 석고보드 반입 1시간 지연, 안전 지적 없음">' + esc(d.note) + '</textarea></div>' +
      '<div class="band">출역 · 자재 · 사진</div>' +
      '<button type="button" class="frow" data-action="log-expand" data-sec="att" aria-expanded="false"><span class="lb">출역</span><span class="v tnum">금일 ' + att + '명 · 누계 ' + cum + '명 (QR 자동)</span>' + icon('down', 20, 'chev') + '</button><div data-sec="att" hidden>' + attTable(d, true) + '</div>' +
      '<button type="button" class="frow" data-action="log-expand" data-sec="mat" aria-expanded="' + !!App.mem.matOpen + '"><span class="lb">자재</span><span class="v">' + (d.materials.length ? d.materials.map(function (m) { return m.kind + ' ' + (m.name || '(자재명)') + ' ' + m.qty + m.unit; }).join(', ') : '없음') + '</span>' + icon('down', 20, 'chev') + '</button><div data-sec="mat"' + (App.mem.matOpen ? '' : ' hidden') + '>' + matRows(d) + '</div>' +
      '<button type="button" class="addrow" data-action="mat-add">' + icon('plus', 20) + '자재 행 추가</button>' +
      '<button type="button" class="frow" data-action="log-expand" data-sec="photo" aria-expanded="false"><span class="lb">사진</span><span class="v">' + d.photos.length + '장</span>' + icon('down', 20, 'chev') + '</button><div data-sec="photo" hidden class="field" style="padding-bottom:16px">' + photoThumbs(d) + '</div>';
  }
  App.route(/^\/log\/new$/, function (r) {
    var pid = pickProject(r), p = Calc.project(App.S, pid);
    if (App.mem.routeChanged) { App.mem.weatherEdit = false; App.mem.matOpen = false; }
    var d = (!App.mem.routeChanged && App.mem.log && App.mem.log.pid === pid) ? App.mem.log : logDraft(pid);
    App.mem.log = d;
    var form = logForm(d, p);
    var saved = '<span id="log-saved" class="tnum" style="font-size:13px;color:#555;min-width:120px;text-align:right;padding-right:12px">' + (d.savedAt ? '임시 저장됨 ' + d.savedAt : '') + '</span>';
    return {
      bar: App.bar({ left: 'back', title: '현장일지 작성', fallback: '#/', line: true, right: saved }),
      body: '<div class="form">' + form + '</div><div class="cta"><button type="button" class="btn secondary" data-action="log-temp" style="flex:0 0 120px">임시 저장</button><button type="button" class="btn primary" data-action="save-log">저장</button></div>',
      noTabbar: true, title: '현장일지 작성', cls: 'formview',
      after: function () {
        var main = document.getElementById('main');
        main.addEventListener('input', function (e) {
          var t = e.target, d = App.mem.log;
          if (t.id === 'log-today') { d.today = t.value; if (t.value.trim()) { t.classList.remove('err'); document.getElementById('err-today').innerHTML = ''; } }
          else if (t.id === 'log-tomorrow') d.tomorrow = t.value;
          else if (t.id === 'log-note') d.note = t.value;
          else if (t.hasAttribute('data-att-i')) { var i = +t.getAttribute('data-att-i'), v = Math.max(0, parseInt(t.value.replace(/\D/g, ''), 10) || 0); d.att[i].today = v; document.querySelector('[data-att-cum="' + i + '"]').textContent = d.att[i].prev + v; document.getElementById('att-today-sum').textContent = d.att.reduce(function (s, x) { return s + x.today; }, 0); document.getElementById('att-cum-sum').textContent = d.att.reduce(function (s, x) { return s + x.prev + x.today; }, 0); }
          else if (t.hasAttribute('data-mat-f')) { var m = d.materials[+t.getAttribute('data-i')], f = t.getAttribute('data-mat-f'); m[f] = f === 'qty' ? (parseInt(t.value.replace(/\D/g, ''), 10) || 0) : t.value; }
          autosave();
        });
        main.addEventListener('change', function (e) { if (e.target.id === 'log-weather') { App.mem.log.weather.sky = e.target.value; autosave(); } if (e.target.hasAttribute('data-mat-f')) { App.mem.log.materials[+e.target.getAttribute('data-i')].unit = e.target.value; autosave(); } });
      }
    };
  });
  var asTimer = null;
  function autosave() {
    clearTimeout(asTimer);
    asTimer = setTimeout(function () { var d = App.mem.log; d.savedAt = Fmt.nowIso().slice(11, 16); App.S.drafts['log-' + d.pid] = d; App.save(); var s = document.getElementById('log-saved'); if (s) s.textContent = '임시 저장됨 ' + d.savedAt; }, 600);
  }
  A['log-temp'] = function () { var d = App.mem.log; d.savedAt = Fmt.nowIso().slice(11, 16); App.S.drafts['log-' + d.pid] = d; App.save(); var s = document.getElementById('log-saved'); if (s) s.textContent = '임시 저장됨 ' + d.savedAt; App.toast('임시 저장했습니다 · 이 기기에 보관됩니다'); };
  A['log-expand'] = function (el) { var k = el.getAttribute('data-sec'), s = document.querySelector('div[data-sec="' + k + '"]'); s.hidden = !s.hidden; el.setAttribute('aria-expanded', !s.hidden); if (k === 'mat') App.mem.matOpen = !s.hidden; };
  A['log-weather-edit'] = function () { App.mem.weatherEdit = true; App.render(true); var s = document.getElementById('log-weather'); if (s) s.focus(); };
  A['mat-add'] = function () { App.mem.log.materials.push({ kind: '발주', name: '', qty: 0, unit: '장' }); App.mem.matOpen = true; App.render(true); var i = App.mem.log.materials.length - 1; var n = document.getElementById('mat-n-' + i); if (n) n.focus(); };
  A['mat-del'] = function (el) { var i = +el.getAttribute('data-i'), m = App.mem.log.materials.splice(i, 1)[0]; App.mem.matOpen = true; App.render(true); App.toast('자재 행을 지웠습니다', function () { App.mem.log.materials.splice(i, 0, m); App.render(true); }); };
  A['mat-kind'] = function (el) { App.mem.log.materials[+el.getAttribute('data-i')].kind = el.getAttribute('data-v'); A.seg(el); autosave(); };
  A['log-photo'] = function () {
    var d = App.mem.log, ph = App.S.photos.filter(function (p) { return p.projectId === d.pid; });
    App.sheet('사진 첨부', '<div class="photogrid">' + ph.map(function (p) { var on = d.photos.indexOf(p.img) >= 0; return '<button type="button" class="' + (on ? 'on' : '') + '" data-action="log-photo-toggle" data-img="' + p.img + '" aria-pressed="' + on + '" aria-label="' + esc(p.title) + '"><img src="' + App.img(p.img) + '" alt=""><span class="chk">' + (on ? '✓' : '') + '</span></button>'; }).join('') + '</div>', '<button type="button" class="btn primary" data-action="log-photo-done">첨부</button>');
  };
  A['log-photo-toggle'] = function (el) { var on = el.getAttribute('aria-pressed') !== 'true'; el.setAttribute('aria-pressed', on); el.classList.toggle('on', on); el.querySelector('.chk').textContent = on ? '✓' : ''; };
  A['log-photo-done'] = function () { App.mem.log.photos = [].slice.call(document.querySelectorAll('[data-action=log-photo-toggle][aria-pressed=true]')).map(function (b) { return b.getAttribute('data-img'); }); App.closeSheet(); App.render(true); autosave(); };
  A['save-log'] = function () {
    var d = App.mem.log;
    if (!d.today.trim()) {
      var t = document.getElementById('log-today'); t.classList.add('err'); document.getElementById('err-today').innerHTML = icon('alert', 16) + '금일 공사업무를 입력하세요'; t.focus(); t.scrollIntoView({ block: 'center' }); return;
    }
    clearTimeout(asTimer);
    var me = App.me(), off = App.S.settings.offlineTest;
    var g = { id: App.newId('G'), projectId: d.pid, date: d.date, author: me.id, at: Fmt.nowIso(), weather: d.weather, today: d.today.trim(), tomorrow: d.tomorrow.trim(), note: d.note.trim(), materials: d.materials.filter(function (m) { return m.name; }), photos: d.photos, att: d.att, status: off ? '전송 대기' : '저장됨' };
    App.S.logs.push(g); delete App.S.drafts['log-' + d.pid]; App.mem.log = null;
    if (off) { App.logError('현장일지 저장 실패(연결 끊김) — 임시 저장 후 전송 대기'); }
    else App.erpCard(d.pid, '현장일지 등록', me.name + ' ' + me.title + ' · ' + g.today.split('\n')[0], '#/log/' + g.id);
    App.save(); App.go('#/logs/' + d.pid);
    App.toast(off ? '연결이 끊겨 임시 저장했습니다. 연결되면 다시 보냅니다' : '현장일지를 저장했습니다 · ERP 전송 완료');
  };
  App.route(/^\/logs\/(\w+)$/, function (r, m) {
    var p = Calc.project(App.S, m[1]);
    if (!p || p.companyId !== App.co()) return { bar: App.bar({ left: 'back', title: '현장일지', fallback: '#/', right: '' }), body: '<div class="empty">이 계정으로 볼 수 없는 공사입니다</div>', noTabbar: true };
    var gs = App.S.logs.filter(function (g) { return g.projectId === p.id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    return { bar: App.bar({ left: 'back', title: p.short + ' 현장일지', fallback: '#/', line: true, right: '<a class="txtbtn accent" href="#/log/new?p=' + p.id + '">쓰기</a>' }),
      body: '<div class="band">' + esc(p.name) + ' · ' + gs.length + '건</div>' + (gs.length ? gs.map(App.logRow).join('') : '<div class="empty">작성한 일지가 없습니다</div>'), tab: 'home', title: '현장일지' };
  });
  App.route(/^\/log\/(G\w+)$/, function (r, m) {
    var g = App.S.logs.filter(function (x) { return x.id === m[1]; })[0];
    if (!g) return { bar: App.bar({ left: 'back', title: '현장일지', fallback: '#/', right: '' }), body: '<div class="empty">일지가 없습니다</div>', noTabbar: true };
    var p = Calc.project(App.S, g.projectId);
    var att = g.att ? g.att : Calc.attendance(App.S, g.projectId).rows.map(function (r) { return { trade: r.trade, name: r.name, today: 0, prev: 0 }; });
    var body = '<div class="dhead"><div class="k"><span>현장일지</span>' + App.statusTag(g.status) + '</div><h2>' + Fmt.date(g.date) + ' · ' + esc(p.short) + '</h2><div class="m">' + esc(App.ufull(g.author)) + ' · ' + esc(g.weather.sky) + ' 최저 ' + g.weather.min + '° / 최고 ' + g.weather.max + '° · 강수 ' + g.weather.rain + '%</div></div>' +
      '<div class="band left"><span>금일 공사업무</span></div><div class="prose">' + esc(g.today) + '</div><div class="band left"><span>명일 공사업무</span></div><div class="prose">' + esc(g.tomorrow || '—') + '</div>' +
      (g.att ? '<div class="band left"><span>출역 현황</span></div>' + attTable({ att: att }, false) : '') +
      '<div class="band left"><span>자재 발주·입고</span></div>' + (g.materials.length ? g.materials.map(function (x) { return '<div class="kv"><span>' + esc(x.kind) + '</span><b>' + esc(x.name) + ' ' + Fmt.num(x.qty) + x.unit + '</b></div>'; }).join('') : '<div class="empty">없음</div>') +
      '<div class="band left"><span>특기사항</span></div><div class="prose">' + esc(g.note || '—') + '</div>' +
      (g.photos && g.photos.length ? '<div class="band left"><span>사진 ' + g.photos.length + '</span></div><div class="field" style="padding-bottom:16px"><div class="thumbs">' + g.photos.map(function (x) { return '<img src="' + App.img(x) + '" alt="일지 사진">'; }).join('') + '</div></div>' : '') +
      (g.status === '전송 대기' ? '<div class="cta"><button type="button" class="btn primary" data-action="log-resend" data-id="' + g.id + '">다시 보내기</button></div>' : '');
    return { bar: App.bar({ left: 'back', title: '현장일지', fallback: '#/logs/' + p.id, line: true, right: '<button type="button" class="ibtn" data-action="forward" data-kind="log" data-id="' + g.id + '" aria-label="대화방에 전달">' + icon('forward') + '</button>' }), body: body, noTabbar: true, title: '현장일지' };
  });
  A['log-resend'] = function (el) {
    var g = App.S.logs.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    if (App.S.settings.offlineTest) { App.toast('아직 연결이 끊겨 있습니다. 설정 › 네트워크 진단에서 확인하세요'); return; }
    g.status = '저장됨'; App.erpCard(g.projectId, '현장일지 등록', App.ufull(g.author) + ' · ' + g.today.split('\n')[0], '#/log/' + g.id); App.save(); App.render(true); App.toast('ERP로 다시 보냈습니다');
  };

  /* ---------- 현장공사비 지출 ---------- */
  function newExp(pid) { return { pid: pid || '', lines: [{ item: '', price: '', qty: '', unit: '' }], attach: [], account: '', pay: 'card', payRef: 'card-3021', vat: null, vatManual: false, errors: {} }; }
  var UNITS = ['식', '개', '장', '본', '매', '박스', '회', '톤', '㎡', '갑'];
  function supplyOf(x) { return x.lines.reduce(function (s, l) { return s + (+l.price || 0) * (+l.qty || 0); }, 0); }
  function vatOf(x) { return x.vatManual ? (+x.vat || 0) : Math.round(supplyOf(x) * 0.1); }
  function expLines(x) {
    return x.lines.map(function (l, i) {
      var n = i + 1, e = x.errors['l' + n] || {};
      return '<div class="line-item" data-line="' + n + '"><div class="hd"><span>지출 ' + n + '</span>' + (x.lines.length > 1 ? '<button type="button" class="ibtn" data-action="del-line" data-i="' + i + '" aria-label="지출 ' + n + ' 삭제">' + icon('trash', 20) + '</button>' : '') + '</div>' +
        '<label class="sr" for="ei-' + n + '">품목</label><input class="inp" id="ei-' + n + '" data-field="item" data-i="' + i + '" placeholder="품목 (예: 현장 폐기물 반출)" value="' + esc(l.item) + '" list="exp-catalog">' +
        '<div class="grid" style="grid-template-columns:1fr 80px 76px"><div><label class="sr" for="ep-' + n + '">단가</label><input class="inp tnum' + (e.price ? ' err' : '') + '" id="ep-' + n + '" data-field="unit-price" data-i="' + i + '" inputmode="numeric" placeholder="단가(원)" value="' + (l.price === '' ? '' : Fmt.num(l.price)) + '" style="text-align:right"><div class="errmsg" data-err="p' + n + '">' + (e.price ? icon('alert', 16) + e.price : '') + '</div></div>' +
        '<div><label class="sr" for="eq-' + n + '">수량</label><input class="inp tnum' + (e.qty ? ' err' : '') + '" id="eq-' + n + '" data-field="qty" data-i="' + i + '" inputmode="numeric" placeholder="수량" value="' + l.qty + '" style="text-align:right"><div class="errmsg" data-err="q' + n + '">' + (e.qty ? icon('alert', 16) + e.qty : '') + '</div></div>' +
        '<div><label class="sr" for="eu-' + n + '">단위</label><select class="sel" id="eu-' + n + '" data-field="unit" data-i="' + i + '" style="padding:0 24px 0 10px;background-position:right 4px center">' + UNITS.map(function (u) { return '<option' + ((l.unit || '식') === u ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="amt"><span>금액 = 단가 × 수량</span><b data-field="amount" data-i="' + i + '">' + Fmt.won((+l.price || 0) * (+l.qty || 0)) + '</b></div></div>';
    }).join('');
  }
  App.route(/^\/expense\/new$/, function (r) {
    var me = App.me();
    if (!App.mem.exp || App.mem.routeChanged) { App.mem.exp = App.mem.exp && !App.mem.routeChanged ? App.mem.exp : newExp(r.q.get('p') && Calc.project(App.S, r.q.get('p')) && Calc.project(App.S, r.q.get('p')).companyId === App.co() ? r.q.get('p') : ''); }
    App.mem.routeChanged = false;
    var x = App.mem.exp, co = App.co();
    var cards = co === 'c1' ? [['card-3021', '솔마루 법인 ****-3021'], ['card-7714', '솔마루 법인 ****-7714']] : [['card-c2', '한빛담 법인 ****-5530']];
    var accts = co === 'c1' ? [['acct-1', '솔마루 운영 계좌 ***-**-4821']] : [['acct-c2', '한빛담 운영 계좌 ***-**-1190']];
    var refs = x.pay === 'card' ? cards : accts;
    if (!refs.some(function (o) { return o[0] === x.payRef; })) x.payRef = refs[0][0];
    var sup = supplyOf(x), vat = vatOf(x);
    var approver = Calc.user(App.S, Calc.modeUser[co]['hq-pm']), recv = Calc.user(App.S, Calc.modeUser[co]['hq-general']);
    var body = '<datalist id="exp-catalog">' + App.S.catalog.map(function (c) { return '<option value="' + esc(c.item + ' ' + c.spec) + '">'; }).join('') + '</datalist>' +
      '<div class="band">공사</div><div class="field" style="padding-bottom:12px"><label for="exp-project" class="sr">공사 선택</label>' + projOptions(x.pid, 'exp-project') + '<div class="errmsg" id="err-project">' + (x.errors.project ? icon('alert', 16) + x.errors.project : '') + '</div></div>' +
      '<div class="band">지출 내역</div>' + expLines(x) + '<button type="button" class="addrow" data-action="add-line">' + icon('plus', 20) + '지출 행 추가</button>' +
      '<div class="band">결제 정보</div>' +
      '<div class="field"><label for="exp-account">계정과목</label><select class="sel" id="exp-account"><option value="">계정과목 선택</option>' + Object.keys(App.ACC).map(function (k) { return '<option value="' + k + '"' + (x.account === k ? ' selected' : '') + '>' + App.ACC[k] + '</option>'; }).join('') + '</select><div class="errmsg" id="err-account">' + (x.errors.account ? icon('alert', 16) + x.errors.account : '') + '</div></div>' +
      '<div class="field"><span class="lb">결제 수단</span><div class="seg" role="group" aria-label="결제 수단"><button type="button" data-action="pay" data-pay="account" aria-pressed="' + (x.pay === 'account') + '">계좌 이체</button><button type="button" data-action="pay" data-pay="card" aria-pressed="' + (x.pay === 'card') + '">법인카드</button></div></div>' +
      '<div class="field" style="padding-bottom:12px"><label for="exp-payref">' + (x.pay === 'card' ? '카드' : '계좌') + '</label><select class="sel" id="exp-payref">' + refs.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === x.payRef ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="band">증빙 첨부 ' + x.attach.length + '</div>' + x.attach.map(function (a, i) { return '<div class="row one">' + icon('file', 22) + '<span class="t">' + esc(a) + '</span><button type="button" class="ibtn" data-action="exp-attach-del" data-i="' + i + '" aria-label="' + esc(a) + ' 빼기">' + icon('x', 20) + '</button></div>'; }).join('') +
      '<button type="button" class="addrow" data-action="exp-attach">' + icon('camera', 20) + '영수증 사진 첨부</button>' +
      '<div class="band">합계</div><div class="sumbox">' +
      '<div class="r"><span>공급가 합계</span><b id="exp-supply">' + Fmt.won(sup) + '</b></div>' +
      '<div class="r"><label for="exp-vat">부가세 <span id="vat-mode" style="font-size:13px">' + (x.vatManual ? '(직접 수정)' : '(10% 자동)') + '</span></label><input class="vat tnum' + (x.errors.vat ? ' err' : '') + '" id="exp-vat" inputmode="numeric" value="' + Fmt.num(vat) + '"></div>' +
      '<div class="vatnote"><span class="errmsg" id="err-vat" style="margin:0">' + (x.errors.vat ? icon('alert', 16) + x.errors.vat : '') + '</span><button type="button" class="linkbtn" data-action="vat-auto" id="vat-auto"' + (x.vatManual ? '' : ' hidden') + '>자동 계산으로 되돌리기</button></div>' +
      '<div class="r total"><span>합계</span><b id="exp-total">' + Fmt.won(sup + vat) + '</b></div></div>' +
      '<div class="band">결재선</div><div class="steps"><div class="st">' + App.av(me, 40) + '<b>' + esc(me.name) + '</b><span>기안</span></div><div class="st">' + App.av(approver, 40) + '<b>' + esc(approver.name) + '</b><span>승인</span></div><div class="st">' + App.av(recv, 40) + '<b>' + esc(recv.name) + '</b><span>수신</span></div></div>' +
      '<div class="cta"><button type="button" class="btn primary" data-action="submit-expense">결재 상신</button></div>';
    return { bar: App.bar({ left: 'back', title: '현장공사비 지출 등록', fallback: '#/', line: true, right: '' }), body: body, noTabbar: true, title: '현장공사비 지출 등록',
      after: function () {
        var main = document.getElementById('main');
        main.addEventListener('input', function (e) {
          var t = e.target, x = App.mem.exp, f = t.getAttribute('data-field');
          if (f) {
            var i = +t.getAttribute('data-i'), l = x.lines[i], n = i + 1;
            if (f === 'item') l.item = t.value;
            if (f === 'unit-price' || f === 'qty') {
              var raw = t.value.replace(/[^\d]/g, ''); var v = raw === '' ? '' : parseInt(raw, 10);
              if (f === 'unit-price') { l.price = v; var pos = t.value.length - t.selectionStart; t.value = v === '' ? '' : Fmt.num(v); try { t.setSelectionRange(t.value.length - pos, t.value.length - pos); } catch (er) { } }
              else l.qty = v;
              var key = f === 'unit-price' ? 'price' : 'qty';
              if (v) { t.classList.remove('err'); var em = main.querySelector('[data-err="' + (key === 'price' ? 'p' : 'q') + n + '"]'); if (em) em.innerHTML = ''; if (x.errors['l' + n]) delete x.errors['l' + n][key]; }
              main.querySelector('[data-field=amount][data-i="' + i + '"]').textContent = Fmt.won((+l.price || 0) * (+l.qty || 0));
              refreshTotals();
            }
          }
          if (t.id === 'exp-vat') {
            var raw2 = t.value.replace(/[^\d-]/g, '');
            if (/^-/.test(raw2)) { x.errors.vat = '0원 이상 입력하세요'; t.classList.add('err'); document.getElementById('err-vat').innerHTML = icon('alert', 16) + x.errors.vat; return; }
            x.errors.vat = null; t.classList.remove('err'); document.getElementById('err-vat').innerHTML = '';
            x.vatManual = true; x.vat = parseInt(raw2 || '0', 10); t.value = Fmt.num(x.vat);
            document.getElementById('vat-mode').textContent = '(직접 수정)'; document.getElementById('vat-auto').hidden = false; refreshTotals(true);
          }
        });
        main.addEventListener('change', function (e) {
          var t = e.target, x = App.mem.exp;
          if (t.id === 'exp-project') { x.pid = t.value; if (t.value) { x.errors.project = null; document.getElementById('err-project').innerHTML = ''; t.classList.remove('err'); } }
          if (t.id === 'exp-account') { x.account = t.value; if (t.value) { x.errors.account = null; document.getElementById('err-account').innerHTML = ''; t.classList.remove('err'); } }
          if (t.id === 'exp-payref') x.payRef = t.value;
          if (t.getAttribute('data-field') === 'unit') x.lines[+t.getAttribute('data-i')].unit = t.value;
          if (t.getAttribute('data-field') === 'item') { var v = t.value.trim(), c = App.S.catalog.filter(function (k) { return k.item + ' ' + k.spec === v; })[0] || (function () { var m = App.S.catalog.filter(function (k) { return k.item === v; }); return m.length ? m[0] : null; })(); var i = +t.getAttribute('data-i'); if (c) { x.lines[i].unit = c.unit; if (!x.lines[i].price) x.lines[i].price = c.price; App.render(true); } }
        });
      } };
  });
  function refreshTotals(keepVat) {
    var x = App.mem.exp, sup = supplyOf(x), vat = vatOf(x);
    document.getElementById('exp-supply').textContent = Fmt.won(sup);
    if (!keepVat) document.getElementById('exp-vat').value = Fmt.num(vat);
    document.getElementById('exp-total').textContent = Fmt.won(sup + vat);
  }
  A['add-line'] = function () { App.mem.exp.lines.push({ item: '', price: '', qty: '', unit: '' }); App.render(true); var n = App.mem.exp.lines.length; var el = document.getElementById('ei-' + n); if (el) el.focus({ preventScroll: true }); };
  A['del-line'] = function (el) { var i = +el.getAttribute('data-i'), l = App.mem.exp.lines.splice(i, 1)[0]; App.mem.exp.errors = {}; App.render(true); App.toast('지출 ' + (i + 1) + '을(를) 지웠습니다', function () { App.mem.exp.lines.splice(i, 0, l); App.render(true); }); };
  A['exp-attach'] = function () { var x = App.mem.exp; x.attach.push('영수증_' + Fmt.todayKey().slice(5).replace('-', '') + '_' + (x.attach.length + 1) + '.jpg'); App.render(true); App.toast('영수증 사진을 첨부했습니다'); };
  A['exp-attach-del'] = function (el) { App.mem.exp.attach.splice(+el.getAttribute('data-i'), 1); App.render(true); };
  A.pay = function (el) { App.mem.exp.pay = el.getAttribute('data-pay'); App.render(true); };
  A['vat-auto'] = function () { var x = App.mem.exp; x.vatManual = false; x.vat = null; x.errors.vat = null; App.render(true); };
  A['submit-expense'] = function () {
    var x = App.mem.exp, me = App.me(), errs = {}, first = null;
    if (!x.pid) { errs.project = '공사를 선택하세요'; first = first || 'exp-project'; }
    x.lines.forEach(function (l, i) {
      var e = {}; if (!(+l.price > 0)) { e.price = '단가를 입력하세요'; first = first || 'ep-' + (i + 1); } if (!(+l.qty > 0)) { e.qty = '수량을 입력하세요'; first = first || 'eq-' + (i + 1); }
      if (e.price || e.qty) errs['l' + (i + 1)] = e;
    });
    if (!x.account) { errs.account = '계정과목을 선택하세요'; first = first || 'exp-account'; }
    if (x.errors.vat) { errs.vat = x.errors.vat; first = first || 'exp-vat'; }
    if (first) { x.errors = errs; App.render(true); var f = document.getElementById(first); if (f) { f.classList.add('err'); f.focus(); f.scrollIntoView({ block: 'center' }); } return; }
    var p = Calc.project(App.S, x.pid), co = App.co();
    var lines = x.lines.map(function (l) { return { item: l.item || '현장 지출', unit: l.unit || '식', price: +l.price, qty: +l.qty }; }); // 단위는 입력·선택한 그대로
    var sup = supplyOf(x), vat = vatOf(x);
    var eid = App.newId('E'), did = App.newId('D');
    var title = p.short + ' ' + (lines[0].item.replace(/\(.*\)/, '')) + (lines.length > 1 ? ' 외 ' + (lines.length - 1) + '건' : '') + '(' + Fmt.won(sup) + ' + 부가세 ' + Fmt.won(vat) + ')';
    App.S.expenses.push({ id: eid, projectId: p.id, user: me.id, at: Fmt.nowIso(), title: title.replace(/\(.*$/, ''), account: x.account, pay: x.pay, payRef: x.payRef, docId: did, lines: lines, vat: vat, vatManual: x.vatManual, status: '결재 중' });
    var approver = Calc.modeUser[co]['hq-pm'], recv = Calc.modeUser[co]['hq-general'];
    App.S.docs.push({ id: did, title: title, kind: '현장공사비 지출', projectId: p.id, drafter: me.id, at: Fmt.nowIso(), status: '진행 중',
      line: [{ u: me.id, kind: 'draft', st: 'done', at: Fmt.nowIso(), comment: '' }, { u: approver, kind: 'approve', st: 'wait', at: null, comment: '' }], refs: [], recv: [{ u: recv, opened: false }], attach: x.attach.slice(), body: { expense: eid } });
    App.notify(approver, { kind: 'doc', who: me.id, title: title, sub: '현장공사비 지출 · 승인 요청', body: me.name + ' ' + me.title + '이(가) 결재를 요청했습니다.', link: '#/doc/' + did, action: 'open' });
    App.erpCard(p.id, '결재 상신 — 현장공사비 지출', title + ' · ' + me.name, '#/doc/' + did);
    App.mem.exp = null; App.save(); App.go('#/expenses');
    App.toast('결재를 상신했습니다 · ' + App.ufull(approver));
    App.banner('결재 요청', title, App.ufull(approver) + '에게 보냄', '#/doc/' + did);
  };
  App.expenseRow = function (e) {
    var d = Calc.doc(App.S, e.docId), st = d ? (d.status === '진행 중' ? '결재 중' : d.status) : '저장됨';
    return '<div class="row two" data-row="expense"><span class="l1"><span class="t">' + esc(e.title) + '</span><span class="tm">' + Fmt.when(e.at) + '</span></span><span class="l2"><span class="s tnum">' + Fmt.won(Calc.expenseSupply(e)) + ' + 부가세 ' + Fmt.won(Calc.expenseVat(e)) + ' = ' + Fmt.won(Calc.expenseSupply(e) + Calc.expenseVat(e)) + '</span>' + App.statusTag(st) + '</span>' +
      '<a href="#/doc/' + e.docId + '" style="position:absolute;inset:0" aria-label="' + esc(e.title) + ' 결재 문서 열기"></a></div>';
  };
  App.route(/^\/expenses$/, function (r) {
    var me = App.me(), list = App.S.expenses.filter(function (e) { var p = Calc.project(App.S, e.projectId); return p.companyId === me.companyId; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    var body = '<div class="band">현장공사비 지출 ' + list.length + '건</div>' + (list.length ? list.map(App.expenseRow).join('') : '<div class="empty">지출 내역이 없습니다</div>');
    return { bar: App.bar({ title: '현장공사비' }), body: body, tab: 'home', fab: { action: 'go-expense', label: '지출 등록' }, title: '현장공사비' };
  });
  A['go-expense'] = function () { App.go('#/expense/new'); };

  /* ---------- 일용직관리(출역) ---------- */
  App.route(/^\/workers$/, function (r) {
    var pid = pickProject(r), p = Calc.project(App.S, pid), a = Calc.attendance(App.S, pid), t = Fmt.todayKey();
    var today = App.S.attendance.filter(function (x) { return x.projectId === pid && x.date === t; }).sort(function (x, y) { return x.in < y.in ? 1 : -1; });
    var ps = Calc.projectsOf(App.S, App.co()).filter(function (x) { return x.status === '진행 중'; });
    var body = '<div class="field" style="padding-bottom:12px"><label for="w-project" class="sr">공사</label><select class="sel" id="w-project">' + ps.map(function (x) { return '<option value="' + x.id + '"' + (x.id === pid ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="kpis" style="padding-top:8px;padding-bottom:16px;border-bottom:1px solid #E8E8E8"><span class="kpi"><b data-att="today-total">' + a.today + '</b><span>금일 출역(명)</span></span><span class="kpi"><b data-att="cum-total">' + a.cum + '</b><span>누계(명)</span></span><span class="kpi"><b>' + today.filter(function (x) { return x.out; }).length + '</b><span>퇴근 기록</span></span></div>' +
      '<div class="band">공종·협력업체별 출역</div>' + (a.rows.length ? '<table class="tbl"><thead><tr><th>공종 · 업체</th><th>금일</th><th>전일까지</th><th>누계</th></tr></thead><tbody>' + a.rows.map(function (x) { return '<tr><td>' + esc(x.trade) + '<small>' + esc(x.name) + '</small></td><td>' + x.today + '</td><td>' + x.prev + '</td><td>' + x.cum + '</td></tr>'; }).join('') + '</tbody><tfoot><tr><td>합계</td><td>' + a.today + '</td><td>' + a.prev + '</td><td>' + a.cum + '</td></tr></tfoot></table>' : '<div class="empty">출역 기록이 없습니다</div>') +
      '<div class="band">오늘 출근 기록 ' + today.length + '</div>' + today.map(function (x) {
        var g = x.out ? Calc.work(x.in, x.out).gongsu : null;
        return '<div class="row two"><span class="l1"><span class="t">' + esc(x.name) + '</span><span class="tm">' + x.in + (x.out ? ' ~ ' + x.out : '') + '</span></span><span class="l2"><span class="s">' + esc(App.S.partners.filter(function (pt) { return pt.id === x.partner; })[0].name) + ' · ' + esc(x.trade) + (x.phone ? ' · ' + esc(x.phone) : '') + '</span><span class="rm">' + (x.out ? '공수 ' + g.toFixed(1) : 'QR 출근') + '</span></span></div>';
      }).join('') +
      '<div style="display:flex;gap:8px;padding:16px 20px 16px 24px"><button type="button" class="btn secondary" data-action="forward" data-kind="att" data-id="' + pid + '" style="flex:1">대화방에 전달</button><button type="button" class="btn primary" data-action="att-send" style="flex:1">ERP 출역 확정</button></div>';
    return { bar: App.bar({ title: '일용직관리' }), body: body, tab: 'home', title: '일용직관리',
      after: function () { document.getElementById('w-project').addEventListener('change', function () { App.go('#/workers?p=' + this.value); }); } };
  });
  function toMin(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }
  A['att-send'] = function () { App.toast('오늘 출역을 ERP 출역·공수에 확정했습니다'); };

  /* ---------- 사진 등록 ---------- */
  App.route(/^\/photos\/new$/, function (r) {
    var pid = pickProject(r), p = Calc.project(App.S, pid);
    var pool = { p1: ['site-ceiling-frame', 'site-drywall', 'site-electrical', 'site-material-delivery', 'site-morning-meeting', 'site-defect'], p2: ['site-cafe-steel', 'site-cafe-slab'], p3: ['site-apt-tile', 'site-apt-floor'] }[pid] || [];
    var sel = App.mem.photoSel && App.mem.photoSel.pid === pid ? App.mem.photoSel.list : []; App.mem.photoSel = { pid: pid, list: sel };
    var trades = p.trades.map(function (t) { return t.name; }).concat(['공통']);
    var body = '<div class="frow"><span class="lb">공사</span><span class="v">' + esc(p.name) + '</span></div>' +
      '<div class="band">휴대폰 사진 · ' + sel.length + '장 선택</div><div class="photogrid">' + pool.map(function (img, i) { var on = sel.indexOf(img) >= 0; return '<button type="button" class="' + (on ? 'on' : '') + '" data-action="photo-pick" data-img="' + img + '" aria-pressed="' + on + '" aria-label="사진 ' + (i + 1) + '"><img src="' + App.img(img) + '" alt=""><span class="chk">' + (on ? sel.indexOf(img) + 1 : '') + '</span></button>'; }).join('') + '</div>' +
      '<div class="field"><label for="ph-trade">공종</label><select class="sel" id="ph-trade">' + trades.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field" style="padding-bottom:16px"><label for="ph-memo">설명</label><input class="inp" id="ph-memo" placeholder="예: 2구역 천장틀 설치"><div class="errmsg" id="ph-err"></div></div>' +
      '<div class="cta"><button type="button" class="btn primary" data-action="photo-save" data-p="' + pid + '"' + (sel.length ? '' : ' disabled') + '>' + (sel.length ? sel.length + '장 등록' : '사진을 고르세요') + '</button></div>';
    return { bar: App.bar({ left: 'back', title: '사진 등록', fallback: '#/', line: true, right: '' }), body: body, noTabbar: true, title: '사진 등록' };
  });
  A['photo-pick'] = function (el) {
    var img = el.getAttribute('data-img'), s = App.mem.photoSel.list, i = s.indexOf(img);
    if (i >= 0) s.splice(i, 1); else s.push(img); App.render(true);
  };
  A['photo-save'] = function (el) {
    var pid = el.getAttribute('data-p'), me = App.me(), memo = document.getElementById('ph-memo').value.trim() || '현장 사진', tr = document.getElementById('ph-trade').value;
    App.mem.photoSel.list.forEach(function (img, i) { App.S.photos.push({ id: App.newId('P'), projectId: pid, img: img, title: memo + (App.mem.photoSel.list.length > 1 ? ' ' + (i + 1) : ''), by: me.id, at: Fmt.nowIso(), trade: tr }); });
    App.erpCard(pid, '사진 ' + App.mem.photoSel.list.length + '장 등록', memo + ' · ' + tr + ' · ' + me.name, '#/project/' + pid + '?tab=files&f=%EC%82%AC%EC%A7%84', App.mem.photoSel.list[0]);
    App.mem.photoSel = null; App.save(); App.go('#/project/' + pid + '?tab=files&f=' + encodeURIComponent('사진')); App.toast('사진을 등록했습니다 · 공사 자료에 저장');
  };
})(window);
