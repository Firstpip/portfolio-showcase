/* DAON FACE 본사 관리 콘솔 — 원장 앱과 같은 localStorage(w159927.v1)를 읽고 쓴다. */
(function () {
  'use strict';
  var DF = window.DF, Store = DF.Store, esc = DF.esc;
  var D = Store.load();
  var root = document.getElementById('admin');
  var ui = { shopId: 'shop-1', part: 'brow', editId: null, isNew: false, draft: null, error: '' };
  var MENU = [{ id: 'styles', hash: '#/styles', label: '스타일 라이브러리' }, { id: 'shops', hash: '#/shops', label: '원장 계정' }, { id: 'guides', hash: '#/guides', label: '시술 가이드 자료' }];
  function save() { Store.save(D); }
  function $(s, el) { return (el || root).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || root).querySelectorAll(s)); }
  function shopOf(id) { return D.shops.filter(function (s) { return s.id === id; })[0]; }
  function stylesOf(shopId, part) { return D.styles.filter(function (s) { return s.ownerId === shopId && (!part || s.part === part); }); }
  function routeId() { var h = (location.hash || '').replace(/^#\/?/, ''); return MENU.some(function (m) { return m.id === h; }) ? h : 'styles'; }
  function toast(msg) {
    var host = document.getElementById('toast-host'), t = document.createElement('div');
    host.innerHTML = ''; t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; host.appendChild(t);
    setTimeout(function () { t.remove(); }, 2800);
  }
  function modal(html, onMount) {
    closeModal();
    var back = document.createElement('div'); back.className = 'modal-back'; back.id = 'modal-back';
    back.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-h">' + html + '</div>';
    back._opener = document.activeElement;
    back.addEventListener('mousedown', function (e) { if (e.target === back) closeModal(); });
    back.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
    document.body.appendChild(back);
    var first = back.querySelector('input,select,textarea,button'); if (first) first.focus();
    if (onMount) onMount(back);
  }
  function closeModal() { var b = document.getElementById('modal-back'); if (!b) return; var o = b._opener; b.remove(); if (o && o.focus && document.body.contains(o)) o.focus(); }
  var STATUS = { active: '이용 중', paused: '일시 정지', ending: '해지 예정' };

  function chrome(active, body) {
    return '<div class="adm-top"><div class="brand"><span class="brand-mark" aria-hidden="true"></span>DAON FACE 본사 콘솔</div><div class="who-row"><span class="who">본사 관리자 · 김도현</span><button type="button" class="btn-ghost" data-testid="admin-logout" id="admin-logout">로그아웃</button></div></div>' +
      '<header class="adm-menu"><nav class="menu" aria-label="관리 메뉴">' + MENU.map(function (m) {
        return '<a href="' + m.hash + '" data-menu="' + m.id + '" data-label="' + m.label + '"' + (m.id === active ? ' aria-current="page"' : '') + '>' + m.label + '</a>';
      }).join('') + '</nav><div class="spacer"></div><a class="open-app" href="index.html#/consult" data-testid="open-shop-app">원장 화면 열기 <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8h9M8.5 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a></header>' +
      '<main class="awrap" id="main">' + body + '</main>' +
      '<footer class="adm-foot foot"><span data-testid="demo-label">시연용 프로토타입 · 샘플 데이터</span><span class="sep" aria-hidden="true"></span><a href="index.html#/capture">원장 앱</a></footer>';
  }
  function loginView() {
    return '<div class="login"><form class="login-card" id="adm-login-form" novalidate>' +
      '<div class="brand"><span class="brand-mark" aria-hidden="true"></span>DAON FACE 본사 콘솔</div>' +
      '<h1 class="screen-title" data-testid="screen-title">본사 관리자 로그인</h1>' +
      '<p class="screen-desc">관리자 계정으로 로그인하면 스타일 라이브러리가 열립니다.</p>' +
      '<label class="field" id="af-id"><span>아이디</span><input id="adm-login-id" type="email" autocomplete="username" value="admin@daonface.example"><em class="err" aria-live="polite"></em></label>' +
      '<label class="field" id="af-pw"><span>비밀번호</span><input id="adm-login-pw" type="password" autocomplete="current-password" value="demo-pass"><em class="err" aria-live="polite"></em></label>' +
      '<button class="btn btn-primary" type="submit" data-testid="admin-login">로그인</button>' +
      '<p class="note">샘플 계정이 채워져 있습니다. 실제 인증은 하지 않습니다.</p>' +
      '<div class="foot"><span data-testid="demo-label">시연용 프로토타입 · 샘플 데이터</span><span class="sep" aria-hidden="true"></span><a href="index.html#/capture">원장 앱</a></div>' +
      '</form></div>';
  }
  function bindLogin() {
    $('#adm-login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      [['#af-id', '#adm-login-id', '아이디를 입력하세요'], ['#af-pw', '#adm-login-pw', '비밀번호를 입력하세요']].forEach(function (f) {
        var fld = $(f[0]), v = $(f[1]).value.trim();
        fld.classList.toggle('invalid', !v); fld.querySelector('.err').textContent = v ? '' : f[2]; if (!v) ok = false;
      });
      if (!ok) return;
      D.session.adminOut = false; save();
      if (location.hash === '#/styles') render('#style-add'); else location.hash = '#/styles';
      setTimeout(function () { toast('김도현 관리자님, 로그인했습니다'); }, 50);
    });
  }
  function render(focusSel) {
    if (D.session && D.session.adminOut) {
      root.innerHTML = loginView(); document.title = '본사 관리자 로그인 · DAON FACE 본사 콘솔';
      bindLogin(); return;
    }
    var id = routeId();
    root.innerHTML = chrome(id, VIEWS[id]());
    document.title = MENU.filter(function (m) { return m.id === id; })[0].label + ' · DAON FACE 본사 콘솔';
    $('#admin-logout').addEventListener('click', function () {
      D.session.adminOut = true; save(); closeModal(); ui.isNew = false; ui.draft = null; ui.error = '';
      render('#adm-login-id'); window.scrollTo(0, 0);
    });
    if (BIND[id]) BIND[id]();
    if (focusSel) { var el = $(focusSel); if (el) el.focus({ preventScroll: true }); }
  }
  window.addEventListener('hashchange', function () { closeModal(); render(); window.scrollTo(0, 0); });
  window.addEventListener('storage', function (e) { if (e.key === DF.KEY) { D = Store.load(); render(); } });
  var VIEWS = {}, BIND = {};

  // ================= 스타일 라이브러리 =================
  function blankDraft(part) { return { id: null, name: '', part: part, shape: part === 'brow' ? 'straight' : 'gradient', thickness: 50, arch: 50, length: 50, color: part === 'brow' ? DF.BROW_COLORS[0].hex : DF.LIP_COLORS[0].hex, public: true }; }
  function ensureEdit() {
    if (ui.isNew && ui.draft) return;
    if (ui.draft && ui.editId && ui.draft.id === ui.editId && D.styles.some(function (s) { return s.id === ui.editId; })) return;
    var list = stylesOf(ui.shopId, ui.part), st = list.filter(function (s) { return s.id === ui.editId; })[0] || list[0];
    if (st) { ui.editId = st.id; ui.draft = JSON.parse(JSON.stringify(st)); ui.isNew = false; }
    else { ui.editId = null; ui.draft = null; }
  }
  function previewSVG(dr) {
    var c = DF.defaultConsult(), vb;
    if (dr.part === 'brow') { c.browStyleId = '__pv'; c.lipStyleId = null; c.brow = { R: dr, L: dr }; c.browColor = dr.color; vb = '250 250 500 200'; }
    else { c.browStyleId = null; c.lipStyleId = '__pv'; c.lip = { R: dr, L: dr }; c.lipColor = dr.color; vb = '380 600 240 96'; }
    var pv = JSON.parse(JSON.stringify(dr)); pv.id = '__pv';
    return '<svg viewBox="' + vb + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="미리보기"><image href="' + DF.PHOTOS['kim-front'].src + '" x="0" y="0" width="1000" height="1200"/>' + DF.overlaySVG('kim-front', c, [pv], {}) + '</svg>';
  }
  VIEWS.styles = function () {
    ensureEdit();
    var sh = shopOf(ui.shopId), list = stylesOf(ui.shopId, ui.part), dr = ui.draft;
    var shapes = dr && dr.part === 'lip' ? DF.LIP_SHAPES : DF.BROW_SHAPES, colors = dr && dr.part === 'lip' ? DF.LIP_COLORS : DF.BROW_COLORS;
    var panel = dr ? '<form class="panel" id="style-form" novalidate><h2>' + (ui.isNew ? '새 스타일' : '스타일 편집') + ' <small>' + esc(sh.owner) + ' 원장</small></h2>' +
      '<div class="preview" id="pv">' + previewSVG(dr) + '<span class="pv-tag">샘플 얼굴 미리보기</span></div>' +
      '<label class="field' + (ui.error ? ' invalid' : '') + '" id="f-name"><span>스타일 이름</span><input id="style-name" value="' + esc(dr.name) + '" placeholder="예: 시연 일자눈썹" autocomplete="off"' + (ui.error ? ' aria-invalid="true" aria-describedby="name-err"' : '') + '><em class="err" id="name-err" aria-live="polite">' + esc(ui.error) + '</em></label>' +
      '<div class="f2"><label class="field" style="margin-top:4px"><span>부위</span><select id="style-part"><option value="brow"' + (dr.part === 'brow' ? ' selected' : '') + '>눈썹</option><option value="lip"' + (dr.part === 'lip' ? ' selected' : '') + '>입술</option></select></label>' +
      '<label class="field" style="margin-top:4px"><span>기본 모양</span><select id="style-shape">' + shapes.map(function (s) { return '<option value="' + s.id + '"' + (dr.shape === s.id ? ' selected' : '') + '>' + s.name + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="sliders" style="margin-top:10px">' + [['thickness', dr.part === 'lip' ? '볼륨' : '굵기'], ['arch', dr.part === 'lip' ? '입꼬리' : '높이'], ['length', dr.part === 'lip' ? '폭' : '길이']].map(function (k) {
        return '<div class="srow"><label for="st-' + k[0] + '">' + k[1] + '</label><input type="range" id="st-' + k[0] + '" data-key="' + k[0] + '" min="0" max="100" value="' + dr[k[0]] + '" style="--p:' + dr[k[0]] + '%"><output class="num">' + dr[k[0]] + '</output></div>';
      }).join('') + '</div>' +
      '<div class="colors" role="radiogroup" aria-label="기본 색"><span class="cl" style="width:56px">색</span>' + colors.map(function (x) {
        return '<button type="button" class="sw" role="radio" data-color="' + x.hex + '" aria-checked="' + (x.hex.toLowerCase() === String(dr.color).toLowerCase()) + '" aria-label="' + x.name + '" title="' + x.name + '"><i style="background:' + x.hex + '"></i></button>';
      }).join('') + '</div>' +
      '<label class="checkrow"><input type="checkbox" id="style-public"' + (dr.public ? ' checked' : '') + '>원장 앱 상담 화면에 공개</label>' +
      '<div class="acts"><button type="submit" class="btn btn-primary btn-sm" data-testid="style-save" id="style-save">저장</button>' +
      (ui.isNew ? '<button type="button" class="btn btn-quiet btn-sm" id="style-cancel">취소</button>' : '<button type="button" class="btn btn-danger btn-sm" id="style-del">삭제</button>') + '</div></form>'
      : '<div class="panel"><h2>스타일 편집</h2><div class="empty"><span>아직 ' + (ui.part === 'lip' ? '입술' : '눈썹') + ' 스타일이 없습니다</span><button type="button" class="btn btn-secondary btn-sm" id="empty-add">스타일 추가</button></div></div>';
    var table = list.length ? '<table class="tbl"><thead><tr><th>모양</th><th>이름</th><th>기본값 (굵기·높이·길이)</th><th>색</th><th>공개</th><th>수정일</th></tr></thead><tbody>' + list.map(function (s) {
      return '<tr class="style-row" data-testid="style-row" data-id="' + esc(s.id) + '" aria-selected="' + (!ui.isNew && s.id === ui.editId) + '">' +
        '<td><span class="mini">' + DF.styleIcon(s) + '</span></td><td><button type="button" class="rowbtn" data-edit="' + esc(s.id) + '" style="border:0;padding:0 4px;font-weight:700;font-size:15px;color:#000">' + esc(s.name) + '</button>' + (s.isNew ? ' <span class="badge new">새로 추가</span>' : '') + '</td>' +
        '<td class="num">' + s.thickness + ' · ' + s.arch + ' · ' + s.length + '</td><td><i style="display:inline-block;width:18px;height:18px;border-radius:50%;background:' + s.color + ';vertical-align:middle;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)"></i></td>' +
        '<td>' + (s.public ? '<span class="badge active">✓ 공개</span>' : '<span class="badge ending">비공개</span>') + '</td><td class="num">' + esc(s.updatedAt) + '</td></tr>';
    }).join('') + '</tbody></table>' : '<div class="empty"><span>아직 ' + (ui.part === 'lip' ? '입술' : '눈썹') + ' 스타일이 없습니다</span></div>';
    return '<div class="ahead"><div><h1 class="screen-title" data-testid="screen-title">스타일 라이브러리</h1><p class="screen-desc">원장별 디자인 스타일을 관리합니다. 저장하면 그 원장의 상담 화면 스타일 타일에 바로 반영됩니다.</p></div>' +
      '<button type="button" class="btn btn-primary" data-testid="style-add" id="style-add">스타일 추가</button></div>' +
      '<div class="toolbar"><label class="field"><span>원장</span><select id="shop-sel">' + D.shops.map(function (s) { return '<option value="' + s.id + '"' + (s.id === ui.shopId ? ' selected' : '') + '>' + esc(s.owner) + ' 원장 · ' + esc(s.shop) + '</option>'; }).join('') + '</select></label>' +
      '<div class="tabs" role="tablist"><button type="button" role="tab" class="tab" data-ptab="brow" aria-selected="' + (ui.part === 'brow') + '">눈썹 <span class="count">' + stylesOf(ui.shopId, 'brow').length + '</span></button><button type="button" role="tab" class="tab" data-ptab="lip" aria-selected="' + (ui.part === 'lip') + '">입술 <span class="count">' + stylesOf(ui.shopId, 'lip').length + '</span></button></div></div>' +
      '<div class="acols">' + panel + '<section aria-label="스타일 목록">' + table + '</section></div>';
  };
  function startNew() { ui.isNew = true; ui.editId = null; ui.error = ''; ui.draft = blankDraft(ui.part); render('#style-name'); }
  function syncDraft() {
    var dr = ui.draft; if (!dr) return;
    var n = $('#style-name'); if (n) dr.name = n.value;
    var pb = $('#style-public'); if (pb) dr.public = pb.checked;
  }
  BIND.styles = function () {
    $('#style-add').addEventListener('click', startNew);
    var ea = $('#empty-add'); if (ea) ea.addEventListener('click', startNew);
    $('#shop-sel').addEventListener('change', function (e) { ui.shopId = e.target.value; ui.isNew = false; ui.editId = null; ui.draft = null; ui.error = ''; render('#shop-sel'); });
    $$('[data-ptab]').forEach(function (b) { b.addEventListener('click', function () { ui.part = b.getAttribute('data-ptab'); ui.isNew = false; ui.editId = null; ui.draft = null; ui.error = ''; render('[data-ptab=' + ui.part + ']'); }); });
    $$('tr.style-row').forEach(function (tr) { tr.addEventListener('click', function () { var nid = tr.getAttribute('data-id'); if (nid !== ui.editId || ui.isNew) ui.draft = null; ui.isNew = false; ui.editId = nid; ui.error = ''; render('[data-edit="' + ui.editId + '"]'); }); });
    var form = $('#style-form'); if (!form) return;
    var dr = ui.draft;
    $('#style-name').addEventListener('input', function (e) { dr.name = e.target.value; if (ui.error && dr.name.trim()) { ui.error = ''; var f = $('#f-name'); f.classList.remove('invalid'); f.querySelector('.err').textContent = ''; } });
    $('#style-part').addEventListener('change', function (e) {
      syncDraft(); var p = e.target.value; if (p === dr.part) return;
      var b = blankDraft(p); dr.part = p; dr.shape = b.shape; dr.color = b.color; render('#style-part');
    });
    $('#style-shape').addEventListener('change', function (e) { syncDraft(); dr.shape = e.target.value; $('#pv').innerHTML = previewSVG(dr) + '<span class="pv-tag">샘플 얼굴 미리보기</span>'; });
    $$('#style-form input[type=range]').forEach(function (inp) {
      inp.addEventListener('input', function () { dr[inp.getAttribute('data-key')] = Number(inp.value); inp.style.setProperty('--p', inp.value + '%'); inp.nextElementSibling.textContent = inp.value; $('#pv').innerHTML = previewSVG(dr) + '<span class="pv-tag">샘플 얼굴 미리보기</span>'; });
    });
    $$('#style-form .sw').forEach(function (b) { b.addEventListener('click', function () { syncDraft(); dr.color = b.getAttribute('data-color'); render('.sw[data-color="' + dr.color + '"]'); }); });
    $('#style-public').addEventListener('change', function (e) { dr.public = e.target.checked; });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); syncDraft();
      var name = (dr.name || '').trim(), sh = shopOf(ui.shopId);
      if (!name) { ui.error = '스타일 이름을 입력하세요'; render('#style-name'); return; }
      var stamp = DF.today();
      if (ui.isNew) {
        var st = { id: 'st-' + Date.now(), ownerId: ui.shopId, part: dr.part, name: name, shape: dr.shape, thickness: dr.thickness, arch: dr.arch, length: dr.length, color: dr.color, public: dr.public, updatedAt: stamp, isNew: true };
        D.styles.push(st); save();
        ui.isNew = false; ui.editId = st.id; ui.part = st.part; ui.error = ''; ui.draft = JSON.parse(JSON.stringify(st));
        render('[data-edit="' + st.id + '"]');
        toast('‘' + name + '’을(를) ' + sh.owner + ' 원장 라이브러리에 추가했습니다');
      } else {
        var s = D.styles.filter(function (x) { return x.id === ui.editId; })[0]; if (!s) return;
        s.name = name; s.part = dr.part; s.shape = dr.shape; s.thickness = dr.thickness; s.arch = dr.arch; s.length = dr.length; s.color = dr.color; s.public = dr.public; s.updatedAt = stamp;
        save(); ui.part = s.part; ui.draft = JSON.parse(JSON.stringify(s)); render('[data-edit="' + s.id + '"]');
        toast('‘' + name + '’ 수정 내용을 저장했습니다 — 원장 상담 화면에 반영됩니다');
      }
    });
    var cancel = $('#style-cancel'); if (cancel) cancel.addEventListener('click', function () { ui.isNew = false; ui.error = ''; ui.draft = null; render('#style-add'); });
    var del = $('#style-del');
    if (del) del.addEventListener('click', function () {
      var s = D.styles.filter(function (x) { return x.id === ui.editId; })[0]; if (!s) return;
      modal('<h2 id="modal-h">스타일을 삭제할까요?</h2><p>‘' + esc(s.name) + '’을(를) ' + esc(shopOf(s.ownerId).owner) + ' 원장 라이브러리에서 지웁니다. 이미 저장된 고객 케이스에는 이름이 ‘삭제된 스타일’로 남습니다.</p>' +
        '<div class="acts"><button type="button" class="btn btn-quiet btn-sm" id="m-cancel">취소</button><button type="button" class="btn btn-danger btn-sm" id="m-del">삭제</button></div>', function (m) {
        m.querySelector('#m-cancel').addEventListener('click', closeModal);
        m.querySelector('#m-del').addEventListener('click', function () {
          D.styles = D.styles.filter(function (x) { return x.id !== s.id; });
          var cc = D.consult.current; if (cc.browStyleId === s.id) cc.browStyleId = null; if (cc.lipStyleId === s.id) cc.lipStyleId = null;
          save(); closeModal(); ui.editId = null; ui.draft = null; render('#style-add'); toast('‘' + s.name + '’을(를) 삭제했습니다');
        });
      });
    });
  };

  // ================= 원장 계정 =================
  VIEWS.shops = function () {
    return '<div class="ahead"><div><h1 class="screen-title" data-testid="screen-title">원장 계정</h1><p class="screen-desc">구독 중인 원장 계정과 이용 상태를 관리합니다.</p></div>' +
      '<button type="button" class="btn btn-primary" id="shop-add" data-testid="primary-action">원장 추가</button></div>' +
      '<table class="tbl" style="margin-top:24px"><thead><tr><th>원장</th><th>매장</th><th>아이디</th><th>구독 상태</th><th>상태 변경</th><th>스타일 수</th><th>최근 접속</th></tr></thead><tbody>' +
      D.shops.map(function (s) {
        return '<tr data-shop="' + s.id + '"><td class="nm">' + esc(s.owner) + ' 원장' + (s.isNew ? ' <span class="badge new">새로 추가</span>' : '') + '</td><td>' + esc(s.shop) + '</td><td class="num">' + esc(s.loginId || '-') + '</td>' +
          '<td><span class="badge ' + s.status + '">' + STATUS[s.status] + '</span></td>' +
          '<td><label class="sr-only" for="st-' + s.id + '">' + esc(s.owner) + ' 구독 상태</label><select id="st-' + s.id + '">' + Object.keys(STATUS).map(function (k) { return '<option value="' + k + '"' + (k === s.status ? ' selected' : '') + '>' + STATUS[k] + '</option>'; }).join('') + '</select> <button type="button" class="rowbtn" data-save="' + s.id + '">저장</button></td>' +
          '<td class="num">' + stylesOf(s.id).length + '개</td><td class="num">' + esc(s.lastSeen || '-') + '</td></tr>';
      }).join('') + '</tbody></table><p class="note">총 ' + D.shops.length + '명 · 이용 중 ' + D.shops.filter(function (s) { return s.status === 'active'; }).length + '명</p>';
  };
  BIND.shops = function () {
    $$('[data-save]').forEach(function (b) {
      b.addEventListener('click', function () {
        var s = shopOf(b.getAttribute('data-save')), v = $('#st-' + s.id).value;
        s.status = v; save(); render('[data-save=' + s.id + ']'); toast(s.owner + ' 원장 구독 상태를 ‘' + STATUS[v] + '’(으)로 저장했습니다');
      });
    });
    $('#shop-add').addEventListener('click', function () {
      modal('<h2 id="modal-h">원장 추가</h2><form id="sf" novalidate><label class="field" id="sf-n"><span>원장 이름 (필수)</span><input id="sf-name" autocomplete="off"><em class="err" aria-live="polite"></em></label>' +
        '<label class="field"><span>매장</span><input id="sf-shop" autocomplete="off" placeholder="예: 다온뷰티 강남점"></label>' +
        '<div class="acts"><button type="button" class="btn btn-quiet btn-sm" id="sf-cancel">취소</button><button type="submit" class="btn btn-primary btn-sm">등록</button></div></form>', function (m) {
        m.querySelector('#sf-cancel').addEventListener('click', closeModal);
        m.querySelector('#sf').addEventListener('submit', function (e) {
          e.preventDefault(); var n = m.querySelector('#sf-name').value.trim();
          if (!n) { var f = m.querySelector('#sf-n'); f.classList.add('invalid'); f.querySelector('.err').textContent = '원장 이름을 입력하세요'; return; }
          var s = { id: 'shop-' + Date.now(), owner: n, shop: m.querySelector('#sf-shop').value.trim() || '매장 미입력', status: 'active', lastSeen: '-', loginId: '', isNew: true };
          D.shops.push(s); save(); closeModal(); render(); toast(n + ' 원장 계정을 등록했습니다');
        });
      });
    });
  };

  // ================= 시술 가이드 자료 =================
  VIEWS.guides = function () {
    return '<div class="ahead"><div><h1 class="screen-title" data-testid="screen-title">시술 가이드 자료</h1><p class="screen-desc">본사가 제공하는 시술 디자인 가이드입니다. 등록하면 원장 앱 시술 가이드 화면의 ‘참고 가이드’에 표시됩니다.</p></div>' +
      '<button type="button" class="btn btn-primary" id="guide-add" data-testid="primary-action">자료 등록</button></div>' +
      '<table class="tbl" style="margin-top:24px"><thead><tr><th>제목</th><th>부위</th><th>내용</th><th>파일</th><th>등록일</th></tr></thead><tbody>' +
      D.guides.map(function (g) {
        return '<tr><td class="nm" style="white-space:nowrap">' + esc(g.title) + (g.isNew ? ' <span class="badge new">새로 등록</span>' : '') + '</td><td>' + (g.part === 'lip' ? '입술' : '눈썹') + '</td><td style="max-width:460px;padding:12px 8px">' + esc(g.desc) + '</td><td class="num">' + esc(g.file || '-') + '</td><td class="num" style="white-space:nowrap">' + esc(g.date) + '</td></tr>';
      }).join('') + '</tbody></table><p class="note">총 ' + D.guides.length + '건</p>';
  };
  BIND.guides = function () {
    $('#guide-add').addEventListener('click', function () {
      modal('<h2 id="modal-h">가이드 자료 등록</h2><form id="gf" novalidate><label class="field" id="gf-t"><span>제목 (필수)</span><input id="gf-title" autocomplete="off"><em class="err" aria-live="polite"></em></label>' +
        '<label class="field"><span>부위</span><select id="gf-part"><option value="brow">눈썹</option><option value="lip">입술</option></select></label>' +
        '<label class="field"><span>내용</span><textarea id="gf-desc"></textarea></label><label class="field"><span>파일 이름</span><input id="gf-file" placeholder="예: brow-guide-v3.pdf" autocomplete="off"></label>' +
        '<div class="acts"><button type="button" class="btn btn-quiet btn-sm" id="gf-cancel">취소</button><button type="submit" class="btn btn-primary btn-sm">등록</button></div></form>', function (m) {
        m.querySelector('#gf-cancel').addEventListener('click', closeModal);
        m.querySelector('#gf').addEventListener('submit', function (e) {
          e.preventDefault(); var t = m.querySelector('#gf-title').value.trim();
          if (!t) { var f = m.querySelector('#gf-t'); f.classList.add('invalid'); f.querySelector('.err').textContent = '제목을 입력하세요'; return; }
          D.guides.unshift({ id: 'g-' + Date.now(), title: t, part: m.querySelector('#gf-part').value, desc: m.querySelector('#gf-desc').value.trim() || '내용 없음', file: m.querySelector('#gf-file').value.trim(), date: DF.today(), isNew: true });
          save(); closeModal(); render(); toast('‘' + t + '’을(를) 등록했습니다 — 원장 앱 참고 가이드에 표시됩니다');
        });
      });
    });
  };

  function boot() {
    if (!location.hash) location.replace('#/styles');
    render();
    if (window.DemoKit && DemoKit.reset) DemoKit.reset({ onReset: function () { Store.clear(); location.replace('admin.html#/styles'); location.reload(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
