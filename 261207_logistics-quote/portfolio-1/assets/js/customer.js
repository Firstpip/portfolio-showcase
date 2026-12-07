/* 온길 바로견적 — 고객(화주) 화면. 해시 라우팅, 상태는 Ongil(store.js)이 localStorage에 저장 */
(function () {
  'use strict';
  var O = window.Ongil, U = window.UI, A = window.Art, esc = U.esc;
  var st = O.load();
  var app = document.getElementById('app');
  function save() { O.save(st); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function mdw(iso) { var d = new Date(iso + 'T00:00:00'); return O.md(iso) + '(' + WD[d.getDay()] + ')'; }

  /* ---------- 검색 막대 상태 ---------- */
  var pop = null;            // 'origin' | 'dest' | 'load' | 'goods'
  var barErr = {};           // { origin: true, ... }
  var barMsg = null;         // { text, loading }
  var placeFilter = '';
  var aiWork = null;         // AI 인식 결과 편집본
  var pkLoading = false;

  function draft() { return st.draft; }
  function ensureLoad() {
    if (!st.draft.load) st.draft.load = { mode: 'lcl',
      lcl: { calc: 'unit', pkg: 'pallet', qty: 1, ptype: 'none', l: '', w: '', h: '', kg: '', totalCbm: '', totalKg: '', lines: [], packing: null },
      fcl: { qty: 1, ctype: '40', overweight: false, lines: [] },
      inland: { ton: '5', body: '윙바디', qty: 1 } };
    return st.draft.load;
  }
  function flatLoad(L) {
    if (!L) return null;
    var o = { mode: L.mode }; var src = L[L.mode]; for (var k in src) o[k] = src[k]; return o;
  }
  function loadReady(L) {
    if (!L) return false;
    if (L.mode === 'fcl') return +L.fcl.qty >= 1;
    if (L.mode === 'inland') return +L.inland.qty >= 1 && !inlandBlocked();
    var c = L.lcl;
    if (c.packing || c.lines.length) return true;
    if (c.calc === 'total') return +c.totalCbm > 0 && +c.totalKg > 0 && +c.qty > 0;
    return +c.qty > 0 && +c.l > 0 && +c.w > 0 && +c.h > 0 && +c.kg > 0;
  }
  function inlandBlocked() { var d = draft(); return (d.origin && !O.isKR(d.origin)) || (d.dest && !O.isKR(d.dest)); }
  function loadText() { var L = st.draft.load; return L ? O.loadSummary(flatLoad(L)) : ''; }
  function goodsText() { var g = st.draft.goods; return g && g.name ? g.name + (g.value ? ' · USD ' + Number(g.value).toLocaleString('en-US') : '') : ''; }

  function segHtml(key, label, hint, val, extraTestid) {
    return '<button type="button" class="seg' + (barErr[key] ? ' err' : '') + '" data-testid="seg-' + key + '" data-seg="' + key + '" aria-haspopup="dialog" aria-expanded="' + (pop === key) + '"' +
      (barErr[key] ? ' aria-invalid="true"' : '') + '><span class="lab">' + label + '</span><span class="val' + (val ? ' has' : '') + '"' + (extraTestid ? ' data-testid="' + extraTestid + '"' : '') + '>' + esc(val || hint) + '</span></button>';
  }
  function barHtml() {
    var d = draft();
    var ready = d.origin && d.dest && loadReady(d.load);
    return '<div class="sbar" id="sbar" data-testid="search-bar">' +
      segHtml('origin', '출발지', '어디에서 보내시나요?', d.origin ? O.pname(d.origin) : '') +
      segHtml('destination', '도착지', '어디로 보내시나요?', d.dest ? O.pname(d.dest) : '') +
      segHtml('load', '화물', '무엇을 보내시나요?', loadText(), 'seg-load-value') +
      segHtml('goods', '품목', '품목을 알려 주세요(선택)', goodsText()) +
      '<button type="button" class="ssubmit' + (ready ? ' ready' : '') + '" data-testid="search-submit" data-act="search"><i class="fi fi-search" aria-hidden="true"></i><span class="txt">견적 검색</span></button>' +
      (pop ? popHtml() : '') +
      (barMsg ? '<p class="bar-msg' + (barMsg.loading ? ' loading' : '') + '" role="' + (barMsg.loading ? 'status' : 'alert') + '">' + (barMsg.loading ? '<span class="spinner" aria-hidden="true"></span>' : '<i class="fi fi-warn" aria-hidden="true"></i>') + esc(barMsg.text) + '</p>' : '') +
      '</div>';
  }
  function renderBar(focusSel) {
    var old = $('#sbar'); if (!old) return;
    old.outerHTML = barHtml();
    placePop();
    if (focusSel) { var f = $(focusSel); if (f) f.focus({ preventScroll: true }); }
  }
  function placePop() {
    var p = $('#sbar .pop'); if (!p || !pop) return;
    var seg = $('#sbar [data-seg="' + (pop === 'dest' ? 'destination' : pop) + '"]');
    var left = Math.max(0, seg.offsetLeft + seg.offsetWidth - 548);
    p.style.left = left + 'px';
  }

  /* ---------- 팝업 ---------- */
  function popHtml() {
    if (pop === 'origin' || pop === 'dest') return placePopHtml();
    if (pop === 'load') return loadPopHtml();
    if (pop === 'goods') return goodsPopHtml();
    return '';
  }
  function closeBtn() { return '<button type="button" class="icon-btn sheet-close" data-act="pop-close" aria-label="닫기"><i class="fi fi-x" aria-hidden="true"></i></button>'; }
  function placeItems(list, cur, testid) {
    return list.map(function (p) {
      var ic = p.group === 'sea' || p.group === 'kport' ? 'fi-ship' : 'fi-marker';
      return '<button type="button" class="popt" data-testid="' + testid + '" data-code="' + p.code + '" aria-pressed="' + (cur === p.code) + '"><i class="fi ' + ic + '" aria-hidden="true"></i>' +
        '<span><span class="t">' + esc(p.name) + '</span><span class="s">' + esc(p.sub) + '</span></span><i class="fi fi-check ck" aria-hidden="true"></i></button>';
    }).join('');
  }
  function placeListHtml() {
    var isO = pop === 'origin', cur = isO ? st.draft.origin : st.draft.dest, q = placeFilter.trim();
    var out = '';
    if (!q) {
      var seen = {}, rec = [];
      st.recent.forEach(function (r) { var c = isO ? r.origin : r.dest; if (!seen[c] && O.PLACE[c]) { seen[c] = 1; rec.push(O.PLACE[c]); } });
      if (rec.length) out += '<div class="pgroup"><h3>자주 쓰는 곳</h3><div class="plist">' + placeItems(rec, cur, 'place-recent') + '</div></div>';
    }
    O.GROUPS.forEach(function (g) {
      var items = O.PLACES.filter(function (p) { return p.group === g[0] && (!q || (p.name + p.sub + p.code).toLowerCase().indexOf(q.toLowerCase()) >= 0); });
      if (items.length) out += '<div class="pgroup"><h3>' + g[1] + '</h3><div class="plist">' + placeItems(items, cur, 'place-option') + '</div></div>';
    });
    return out || '<p class="pop-empty">검색 결과가 없습니다. 항구 이름(예: 상하이)이나 시·군 이름으로 찾아 주세요.</p>';
  }
  function placePopHtml() {
    var isO = pop === 'origin';
    return '<div class="pop" role="dialog" aria-labelledby="placeHd" data-testid="place-panel">' +
      '<div class="pop-hd"><h2 id="placeHd">' + (isO ? '어디에서 보내시나요?' : '어디로 보내시나요?') + '</h2>' + closeBtn() + '</div>' +
      '<div class="pop-bd"><label class="sr-only" for="placeQ">장소 검색</label><input id="placeQ" class="inp pop-search" type="search" placeholder="항구·도시·주소 검색" value="' + esc(placeFilter) + '" data-testid="place-search" autocomplete="off">' +
      '<div id="placeList">' + placeListHtml() + '</div></div></div>';
  }
  function goodsPopHtml() {
    var g = st.draft.goods || { name: '', value: '', hs: '', safe: true };
    return '<div class="pop" role="dialog" aria-labelledby="goodsHd" data-testid="goods-panel">' +
      '<div class="pop-hd"><h2 id="goodsHd">어떤 품목인가요?</h2>' + closeBtn() + '</div>' +
      '<div class="pop-bd"><div class="field"><label class="lab" for="gName">품목명</label><input id="gName" class="inp" data-g="name" value="' + esc(g.name) + '" placeholder="예: 가구·생활용품"></div>' +
      '<div class="row2 fld-gap"><div class="field"><label class="lab" for="gVal">화물 가액 <small>(USD)</small></label><input id="gVal" class="inp" data-g="value" inputmode="numeric" value="' + esc(g.value) + '" placeholder="예: 12000"></div>' +
      '<div class="field"><label class="lab" for="gHs">HS 코드 <small>(선택)</small></label><input id="gHs" class="inp" data-g="hs" value="' + esc(g.hs) + '" placeholder="9403.60"></div></div>' +
      '<div class="fld-gap"><button type="button" class="choice" role="checkbox" aria-checked="' + (g.safe !== false) + '" data-act="goods-safe"><span class="mk"></span>위험물(DG)이 아닙니다</button></div></div>' +
      '<div class="pop-ft"><button type="button" class="btn btn-primary" data-act="goods-confirm">확인</button></div></div>';
  }
  function loadPopHtml() {
    var L = ensureLoad();
    function tab(k, ic, label) {
      return '<button type="button" class="tab" role="tab" id="lt-' + k + '" data-testid="load-tab-' + k + '" data-act="load-tab" data-mode="' + k + '" aria-selected="' + (L.mode === k) + '" aria-controls="loadBody"><i class="fi ' + ic + '" aria-hidden="true"></i>' + label + '</button>';
    }
    return '<div class="pop" role="dialog" aria-labelledby="loadHd" data-testid="load-panel">' +
      '<div class="pop-hd"><h2 id="loadHd" data-testid="load-heading">어떤 화물을 보내시나요? <i class="fi fi-info help" aria-hidden="true"></i></h2>' + closeBtn() + '</div>' +
      '<div class="tabs" role="tablist" aria-label="운송 구분">' + tab('lcl', 'fi-box', '소량 화물(LCL)') + tab('fcl', 'fi-container', '컨테이너(FCL)') + tab('inland', 'fi-truck', '국내 내륙') + '</div>' +
      '<div class="pop-bd" id="loadBody" role="tabpanel" aria-labelledby="lt-' + L.mode + '">' + loadBodyHtml() + '</div>' +
      '<div class="pop-ft">' + ((L.mode === 'lcl' && !L.lcl.packing) || L.mode === 'fcl' ? '<button type="button" class="btn btn-outline" data-act="add-line"' + (loadReadyCurrent() ? '' : ' disabled') + '><i class="fi fi-plus" aria-hidden="true"></i>화물 추가</button>' : '') +
      '<button type="button" class="btn btn-primary" data-testid="load-confirm" data-act="load-confirm"' + (loadReady(L) ? '' : ' disabled') + ' style="min-width:84px">확인</button></div></div>';
  }
  function loadReadyCurrent() {
    if (st.draft.load.mode === 'fcl') { var q = +st.draft.load.fcl.qty; return q >= 1 && q <= 20; }
    var c = st.draft.load.lcl;
    if (c.calc === 'total') return +c.totalCbm > 0 && +c.totalKg > 0 && +c.qty > 0;
    return +c.qty > 0 && +c.l > 0 && +c.w > 0 && +c.h > 0 && +c.kg > 0;
  }
  function inp(id, key, val, ph, extra) {
    return '<input id="' + id + '" class="inp" data-f="' + key + '" inputmode="decimal" value="' + esc(val) + '" placeholder="' + (ph || '') + '"' + (extra || '') + '>';
  }
  function loadBodyHtml() {
    var L = st.draft.load;
    if (L.mode === 'fcl') {
      var f = L.fcl;
      return '<div class="info-box"><i class="fi fi-info" aria-hidden="true"></i><span>컨테이너는 상·하차 도크가 있는 사업장 주소로만 운송됩니다.</span></div>' +
        ((f.lines || []).length ? '<ul class="email-list fld-gap" data-testid="fcl-lines">' + f.lines.map(function (l, i) {
          return '<li><span>' + l.qty + ' × ' + O.FCLT[l.ctype] + ' 컨테이너' + (l.overweight ? ' · 중량 초과' : '') + '</span><button type="button" class="btn btn-text btn-sm" data-act="del-line" data-i="' + i + '">삭제</button></li>'; }).join('') + '</ul>' : '') +
        '<div class="fcl-grid">' +
        '<div class="field"><label class="lab" for="fQty">수량</label>' + inp('fQty', 'fcl.qty', f.qty, '1', ' data-testid="fcl-qty" type="number" min="1" max="20"') + '</div>' +
        '<div class="field"><span class="lab" id="ctLab">컨테이너 종류</span><div class="segctl" role="group" aria-labelledby="ctLab">' +
        ['20', '40', '40HC', '45HC'].map(function (t) { return '<button type="button" class="sg" data-testid="fcl-type" data-type="' + t + '" aria-pressed="' + (f.ctype === t) + '" data-act="fcl-type"><i class="fi fi-check ck" aria-hidden="true"></i>' + O.FCLT[t] + '</button>'; }).join('') +
        '</div></div></div>' +
        '<div class="fld-gap"><button type="button" class="choice" role="checkbox" aria-checked="' + !!f.overweight + '" data-act="fcl-ow" data-testid="fcl-overweight"><span class="mk"></span>중량 초과(컨테이너당 20톤 이상)</button></div>';
    }
    if (L.mode === 'inland') {
      var n = L.inland;
      if (inlandBlocked()) return '<div class="warn-box" role="alert" data-testid="inland-error"><i class="fi fi-warn" aria-hidden="true"></i><span>국내 내륙 운송은 출발지와 도착지가 모두 국내일 때 고를 수 있습니다. 출발지·도착지에서 국내 항구나 주소를 골라 주세요.</span></div>';
      return '<div class="field"><span class="lab" id="tonLab">차량 톤수</span><div class="segctl" role="group" aria-labelledby="tonLab">' +
        ['1', '2.5', '5', '11', '25'].map(function (t) { return '<button type="button" class="sg" data-testid="inland-ton" data-ton="' + t + '" aria-pressed="' + (n.ton === t) + '" data-act="inland-ton"><i class="fi fi-check ck" aria-hidden="true"></i>' + t + '톤</button>'; }).join('') + '</div></div>' +
        '<div class="row2 fld-gap"><div class="field"><label class="lab" for="iBody">차량 형태</label><select id="iBody" class="sel" data-f="inland.body" data-testid="inland-body">' +
        ['카고', '윙바디', '탑차', '냉장·냉동'].map(function (b) { return '<option' + (n.body === b ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label class="lab" for="iQty">대수</label>' + inp('iQty', 'inland.qty', n.qty, '1', ' type="number" min="1" max="10" data-testid="inland-qty"') + '</div></div>' +
        '<p class="muted fld-gap">운임은 구간·톤수·차량 형태로 계산하고, 일반·급송·혼적 3가지로 보여 드립니다.</p>';
    }
    var c = L.lcl, out = '';
    if (pkLoading) out += '<div class="pk-row">' + A.packingDocs() + '<div class="pk-loading" role="status"><span class="spinner" aria-hidden="true"></span>패킹리스트를 읽고 있습니다</div></div>';
    else if (c.packing) {
      var boxes = c.packing.rows.reduce(function (s, r) { return s + r.qty; }, 0);
      out += '<div class="pk-row applied" data-testid="packing-applied">' + A.packingDocs() + '<div><div class="t"><i class="fi fi-check" aria-hidden="true"></i> ' + esc(c.packing.file) + ' 적용됨</div>' +
        '<div class="s">' + c.packing.rows.length + '품목 · ' + boxes + '박스 · ' + O.fmtCbm(O.cbmOf(c.packing.rows)) + ' CBM · ' + O.fmtKg(O.kgOf(c.packing.rows)) + ' kg' + (c.packing.fixed ? ' · 직접 수정 ' + c.packing.fixed + '칸' : '') + '</div>' +
        '<div class="acts"><button type="button" class="btn btn-text btn-sm" data-act="pk-review">인식 결과 다시 보기</button><button type="button" class="btn btn-text btn-sm" data-act="pk-clear">지우고 직접 입력</button></div></div></div>';
      return out;
    } else {
      out += '<div class="pk-row">' + A.packingDocs() + '<div><div class="t">패킹리스트가 있으면 올려 주세요</div><div class="s">엑셀·PDF를 AI가 읽어 품목·수량·치수·중량을 채웁니다</div>' +
        '<div class="acts"><button type="button" class="btn btn-outline btn-sm" data-act="pk-upload" style="margin-left:11px"><i class="fi fi-upload" aria-hidden="true"></i>패킹리스트 올리기</button>' +
        '<button type="button" class="btn btn-text btn-sm" data-testid="packing-sample" data-act="pk-sample">샘플 파일로 해보기</button></div></div>' +
        '<input type="file" id="pkFile" data-testid="packing-upload" accept=".xlsx,.xls,.csv,.pdf" hidden></div>';
    }
    out += '<div class="calc-row" role="radiogroup" aria-label="계산 방식">' +
      '<button type="button" class="choice" role="radio" aria-checked="' + (c.calc === 'unit') + '" data-act="lcl-calc" data-v="unit"><span class="mk"></span>단위별로 계산</button>' +
      '<button type="button" class="choice" role="radio" aria-checked="' + (c.calc === 'total') + '" data-act="lcl-calc" data-v="total"><span class="mk"></span>총량으로 계산</button></div>';
    if (c.lines.length) out += '<ul class="email-list" data-testid="lcl-lines">' + c.lines.map(function (l, i) {
      return '<li><span>' + esc(l.label) + '</span><button type="button" class="btn btn-text btn-sm" data-act="del-line" data-i="' + i + '">삭제</button></li>'; }).join('') + '</ul>';
    if (c.calc === 'total') {
      out += '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">' +
        '<div class="field"><label class="lab" for="tQty">수량(개)</label>' + inp('tQty', 'lcl.qty', c.qty, '1') + '</div>' +
        '<div class="field"><label class="lab" for="tCbm">총 부피 <small>(CBM)</small></label>' + inp('tCbm', 'lcl.totalCbm', c.totalCbm, '0.00') + '</div>' +
        '<div class="field"><label class="lab" for="tKg">총 중량 <small>(kg)</small></label>' + inp('tKg', 'lcl.totalKg', c.totalKg, '0') + '</div></div>';
      return out;
    }
    out += '<div class="row2"><div class="field"><span class="lab" id="pkgLab">포장 종류</span><div class="segctl" role="group" aria-labelledby="pkgLab">' +
      '<button type="button" class="sg" data-testid="pkg-type" data-v="pallet" aria-pressed="' + (c.pkg === 'pallet') + '" data-act="pkg"><i class="fi fi-check ck" aria-hidden="true"></i>팔레트</button>' +
      '<button type="button" class="sg" data-testid="pkg-type" data-v="box" aria-pressed="' + (c.pkg === 'box') + '" data-act="pkg"><i class="fi fi-check ck" aria-hidden="true"></i>박스·상자</button></div></div>' +
      '<div class="field"><label class="lab" for="uQty">수량</label>' + inp('uQty', 'lcl.qty', c.qty, '1', ' type="number" min="1"') + '</div></div>';
    if (c.pkg === 'pallet') out += '<div class="field fld-gap"><label class="lab" for="pType">팔레트 종류</label><select id="pType" class="sel" data-f="lcl.ptype">' +
      [['none', '팔레트(규격 미지정)'], ['t11', '1100 × 1100 mm (T11)'], ['t12', '1200 × 1000 mm (T12)']].map(function (o) { return '<option value="' + o[0] + '"' + (c.ptype === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>';
    out += '<div class="row-dim fld-gap"><div class="field" style="grid-column:1/4"><span class="lab">치수 <small>(가로×세로×높이, 개당)</small></span><div style="display:grid;grid-template-columns:1fr 1fr 1fr">' +
      '<label class="sr-only" for="dL">가로</label><input id="dL" class="inp" data-f="lcl.l" inputmode="decimal" value="' + esc(c.l) + '" placeholder="가로" style="border-radius:4px 0 0 4px / 10px 0 0 10px">' +
      '<label class="sr-only" for="dW">세로</label><input id="dW" class="inp" data-f="lcl.w" inputmode="decimal" value="' + esc(c.w) + '" placeholder="세로" style="border-radius:0;margin-left:-1px">' +
      '<label class="sr-only" for="dH">높이</label><input id="dH" class="inp" data-f="lcl.h" inputmode="decimal" value="' + esc(c.h) + '" placeholder="높이" style="border-radius:0;margin-left:-1px"></div></div>' +
      '<span class="unit">cm</span>' +
      '<div class="field kgw" style="padding-left:12px"><label class="lab" for="dKg">중량 <small>(개당)</small></label><div class="unit-wrap"><input id="dKg" class="inp" data-f="lcl.kg" inputmode="decimal" value="' + esc(c.kg) + '" placeholder="0"><span class="unit">kg</span></div></div></div>';
    return out;
  }
  function refreshLoadPanel(focusId) {
    var body = $('#loadBody'); if (!body) return;
    body.innerHTML = loadBodyHtml();
    refreshLoadSummary();
    if (focusId) { var f = document.getElementById(focusId); if (f) f.focus(); }
  }
  function refreshLoadSummary() {
    var v = $('[data-testid=seg-load-value]'); var t = loadText();
    if (v) { v.textContent = t || '무엇을 보내시나요?'; v.classList.toggle('has', !!t); }
    var c = $('[data-testid=load-confirm]'); if (c) c.disabled = !loadReady(st.draft.load);
    var a = $('[data-act=add-line]'); if (a) a.disabled = !loadReadyCurrent();
    var s = $('.ssubmit'); if (s) s.classList.toggle('ready', !!(st.draft.origin && st.draft.dest && loadReady(st.draft.load)));
  }
  function openPop(which) {
    if (pop === which) return;
    pop = which; placeFilter = '';
    if (which === 'load') ensureLoad();
    if (barErr[which === 'dest' ? 'destination' : which]) { delete barErr[which === 'dest' ? 'destination' : which]; }
    barMsg = null;
    renderBar();
    var f = which === 'origin' || which === 'dest' ? $('#placeQ') : which === 'goods' ? $('#gName') : $('#lt-' + st.draft.load.mode);
    if (f && matchMedia('(min-width: 641px)').matches) f.focus({ preventScroll: true });
    else if (f) f.focus({ preventScroll: true });
  }
  function closePop(focusSeg) {
    if (!pop) return;
    var key = pop === 'dest' ? 'destination' : pop; pop = null; save(); renderBar(focusSeg ? '[data-seg="' + key + '"]' : null);
  }

  /* ---------- AI 인식 결과 ---------- */
  var COLS = [['name', '품목', 'text'], ['pkg', '포장', 'text'], ['qty', '수량', 'num'], ['length', '가로', 'num'], ['width', '세로', 'num'], ['height', '높이', 'num'], ['weight', '중량(kg/개)', 'num']];
  function startPacking(fileName) {
    pkLoading = true; refreshLoadPanel();
    setTimeout(function () {
      pkLoading = false;
      var rows = JSON.parse(JSON.stringify(O.SAMPLE_PACKING.read));
      aiWork = { file: fileName || O.SAMPLE_PACKING.file, rows: rows, orig: JSON.parse(JSON.stringify(rows)), fixed: {}, showSrc: false };
      refreshLoadPanel(); openAi();
    }, 1200);
  }
  function aiInvalid() {
    var bad = [];
    aiWork.rows.forEach(function (r, i) { COLS.forEach(function (c) { if (c[2] === 'num' && !(+r[c[0]] > 0)) bad.push((i + 1) + '행 ' + c[1]); }); });
    return bad;
  }
  function aiTotalsHtml() {
    var bad = aiInvalid();
    var boxes = 0, cbm = 0, kg = 0;
    if (!bad.length) { aiWork.rows.forEach(function (r) { boxes += +r.qty; }); cbm = O.cbmOf(aiWork.rows.map(numRow)); kg = O.kgOf(aiWork.rows.map(numRow)); }
    return '<span>합계 <b>' + (bad.length ? '—' : boxes + '박스') + '</b></span><span>부피 <b data-testid="ai-total-cbm">' + (bad.length ? '—' : O.fmtCbm(cbm) + ' CBM') + '</b></span>' +
      '<span>중량 <b data-testid="ai-total-kg">' + (bad.length ? '—' : O.fmtKg(kg) + ' kg') + '</b></span>';
  }
  function numRow(r) { return { name: r.name, pkg: r.pkg, qty: +r.qty, length: +r.length, width: +r.width, height: +r.height, weight: +r.weight }; }
  function srcHtml() {
    var t = O.SAMPLE_PACKING.truth;
    return '<div class="ai-src" data-testid="ai-source"><h4><i class="fi fi-sheet" aria-hidden="true"></i> 원본 문서 · ' + esc(aiWork.file) + ' (샘플)</h4><table><tr><th>No</th><th>Description</th><th>CTN</th><th>L×W×H(cm)</th><th>G.W/CTN(kg)</th></tr>' +
      t.map(function (r, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.name) + '</td><td>' + r.qty + '</td><td>' + r.length + '×' + r.width + '×' + (i === 2 ? '<mark>' + r.height + '</mark>' : r.height) + '</td><td>' + (i === 1 ? '<mark>' + r.weight + '</mark>' : r.weight) + '</td></tr>'; }).join('') +
      '</table><p style="margin-top:6px">노란 칸이 AI가 다르게 읽은 값입니다. 원본은 스캔본이라 소수점·숫자가 흐릿할 수 있습니다.</p></div>';
  }
  function aiTableHtml() {
    var flagsLeft = 0;
    var body = aiWork.rows.map(function (r, i) {
      var tds = COLS.map(function (c) {
        var conf = r.conf && r.conf[c[0]], flagged = conf && conf < 80, fixed = aiWork.fixed[i + '-' + c[0]];
        if (flagged && !fixed) flagsLeft++;
        var v = r[c[0]], invalid = c[2] === 'num' && !(+v > 0);
        return '<td class="' + (flagged ? (fixed ? 'fixed' : 'flagged') : '') + '"><label class="sr-only" for="ai-' + (i + 1) + '-' + c[0] + '">' + (i + 1) + '행 ' + c[1] + '</label>' +
          '<input id="ai-' + (i + 1) + '-' + c[0] + '" class="inp" data-testid="ai-cell-' + (i + 1) + '-' + c[0] + '" data-r="' + i + '" data-c="' + c[0] + '" value="' + esc(v) + '"' + (c[2] === 'num' ? ' inputmode="decimal"' : '') + (invalid ? ' aria-invalid="true"' : '') + '>' +
          (flagged ? '<span class="ai-flag" data-testid="ai-flag" data-state="' + (fixed ? 'fixed' : 'check') + '"><i class="fi ' + (fixed ? 'fi-check' : 'fi-warn') + '" aria-hidden="true"></i>' + (fixed ? '수정됨' : '확인 필요 ' + conf + '%') + '</span>' : '<span class="slot"></span>') + '</td>';
      }).join('');
      var nr = numRow(r), ok = nr.qty > 0 && nr.length > 0 && nr.width > 0 && nr.height > 0;
      return '<tr>' + tds + '<td class="calc" data-cbm-row="' + i + '">' + (ok ? O.fmtCbm(O.cbmOf([nr])) : '—') + '</td></tr>';
    }).join('');
    return { html: '<div class="ai-tbl-wrap"><table class="ai-tbl"><colgroup><col style="width:22%"><col style="width:10%"><col style="width:9%"><col style="width:10%"><col style="width:10%"><col style="width:10%"><col style="width:16%"><col style="width:13%"></colgroup>' +
      '<thead><tr>' + COLS.map(function (c) { return '<th scope="col">' + c[1] + (['length', 'width', 'height'].indexOf(c[0]) >= 0 ? ' cm' : '') + '</th>'; }).join('') + '<th scope="col">CBM</th></tr></thead><tbody>' + body + '</tbody></table></div>', left: flagsLeft };
  }
  var aiModal = null;
  function openAi() {
    var t = aiTableHtml();
    aiModal = U.openModal('<div class="modal wide" data-testid="ai-result">' +
      '<div class="modal-hd"><div><h2>AI 인식 결과</h2><p class="sub">' + esc(aiWork.file) + ' · 3품목 인식 · 평균 신뢰도 91%</p></div><button type="button" class="icon-btn" data-close aria-label="닫기"><i class="fi fi-x" aria-hidden="true"></i></button></div>' +
      '<div class="modal-bd"><div class="ai-head"><div class="meta"><b id="aiLeft">확인 필요 ' + t.left + '칸</b> — 노란 칸은 AI가 확실하지 않은 값입니다. 원본과 비교해 고친 뒤 [결과 적용]을 눌러 주세요.' +
      '<div class="ai-legend"><span><span class="sw" aria-hidden="true"></span><i class="fi fi-warn" aria-hidden="true"></i> 확인 필요(신뢰도 80% 미만)</span><span><i class="fi fi-check" aria-hidden="true"></i> 수정됨</span></div></div>' +
      '<button type="button" class="btn btn-line btn-sm" data-act="ai-src" data-testid="ai-source-toggle" aria-pressed="' + aiWork.showSrc + '"><i class="fi fi-eye" aria-hidden="true"></i>원본 문서 보기</button></div>' +
      '<div class="ai-split' + (aiWork.showSrc ? ' with-src' : '') + '" id="aiSplit">' + (aiWork.showSrc ? srcHtml() : '') + '<div id="aiTbl">' + t.html + '</div></div>' +
      '<div class="ai-total" id="aiTotal">' + aiTotalsHtml() + '</div><p class="ai-err" id="aiErr" role="alert"></p></div>' +
      '<div class="modal-ft"><button type="button" class="btn btn-text" data-act="ai-reupload"><i class="fi fi-refresh" aria-hidden="true"></i>다시 올리기</button><span class="grow"></span>' +
      '<button type="button" class="btn btn-line" data-close>취소</button><button type="button" class="btn btn-primary" data-testid="ai-apply" data-act="ai-apply">결과 적용</button></div></div>',
      { onClose: function () { aiModal = null; } });
    var el = aiModal.el;
    el.addEventListener('input', function (e) {
      var i = e.target.getAttribute('data-r'); if (i == null) return;
      var c = e.target.getAttribute('data-c'); aiWork.rows[i][c] = e.target.value;
      var cell = e.target.parentNode, flag = cell.querySelector('[data-testid=ai-flag]');
      if (flag) {
        aiWork.fixed[i + '-' + c] = true; cell.className = 'fixed'; flag.setAttribute('data-state', 'fixed');
        flag.innerHTML = '<i class="fi fi-check" aria-hidden="true"></i>수정됨';
      }
      var col = COLS.filter(function (x) { return x[0] === c; })[0];
      if (col[2] === 'num') e.target.setAttribute('aria-invalid', String(!(+e.target.value > 0)));
      var nr = numRow(aiWork.rows[i]), cc = el.querySelector('[data-cbm-row="' + i + '"]');
      if (cc) cc.textContent = nr.qty > 0 && nr.length > 0 && nr.width > 0 && nr.height > 0 ? O.fmtCbm(O.cbmOf([nr])) : '—';
      var left = el.querySelectorAll('[data-testid=ai-flag][data-state=check]').length;
      el.querySelector('#aiLeft').textContent = left ? '확인 필요 ' + left + '칸' : '확인 필요 칸을 모두 확인했습니다';
      el.querySelector('#aiTotal').innerHTML = aiTotalsHtml();
      var bad = aiInvalid();
      el.querySelector('[data-testid=ai-apply]').disabled = !!bad.length;
      el.querySelector('#aiErr').textContent = bad.length ? bad[0] + ' 값이 숫자가 아닙니다. 0보다 큰 숫자로 고쳐 주세요.' : '';
    });
  }
  function applyAi() {
    if (aiInvalid().length) return;
    var L = ensureLoad();
    var fixedN = Object.keys(aiWork.fixed).length;
    L.mode = 'lcl'; L.lcl.packing = { file: aiWork.file, rows: aiWork.rows.map(numRow), fixed: fixedN, read: aiWork.orig };
    save(); aiModal && aiModal.close(true);
    refreshLoadPanel(); var c = $('[data-testid=load-confirm]'); if (c) c.focus({ preventScroll: true });
  }

  /* ---------- 검색 ---------- */
  function doSearch() {
    var d = draft(); barErr = {}; barMsg = null; pop = null;
    if (!d.origin) barErr.origin = true;
    if (!d.dest) barErr.destination = true;
    if (!loadReady(d.load)) barErr.load = true;
    var msg = barErr.origin ? '출발지를 선택해 주세요' : barErr.destination ? '도착지를 선택해 주세요' : barErr.load ? '화물을 입력해 주세요' : null;
    if (!msg) { msg = O.validateRoute(d.origin, d.dest, d.load.mode); if (msg) barErr[d.load.mode === 'inland' ? 'load' : 'destination'] = true; }
    if (msg) { barMsg = { text: msg }; renderBar('[data-seg="' + Object.keys(barErr)[0] + '"]'); return; }
    barMsg = { text: '운임을 계산하고 있습니다', loading: true }; renderBar();
    setTimeout(function () {
      barMsg = null;
      O.createQuote(st, flatLoad(d.load)); save();
      if (location.hash === '#/quote/result') render(); else location.hash = '#/quote/result';
    }, 700);
  }

  /* ---------- 화면 ---------- */
  function heroSub(crumbs, title, lead, extra) {
    return '<section class="hero sub" data-testid="sub-band">' + A.heroSea() + '<div class="shade"></div><div class="in">' +
      '<nav class="crumb" aria-label="현재 위치" data-testid="breadcrumb">' + crumbs.map(function (c, i) { return (i ? '<span class="sep" aria-hidden="true">›</span>' : '') + (c[1] ? '<a href="' + c[1] + '">' + esc(c[0]) + '</a>' : '<span aria-current="page">' + esc(c[0]) + '</span>'); }).join('') + '</nav>' +
      '<h1 class="page-title" data-testid="page-title" tabindex="-1">' + esc(title) + '</h1>' + (lead ? '<p class="lead">' + lead + '</p>' : '') + (extra || '') + '</div></section>';
  }
  function viewHome() {
    var qs = st.quotes, sh = st.shipments.filter(function (s) { return s.company === st.account.company; });
    var cnt = function (arr, f) { return arr.filter(f).length; };
    return '<div data-testid="page-home">' +
      '<section class="hero" data-testid="hero-band">' + A.heroSea() + '<div class="shade"></div><div class="in">' +
      '<h1 class="hero-title" data-testid="hero-title" tabindex="-1">어디로 보내시나요?</h1>' +
      '<p class="hero-sub" data-testid="hero-sub">출발지·도착지·화물만 입력하면 운임을 바로 계산해 드립니다</p>' +
      '<button type="button" class="recent-btn" data-act="recent"><i class="fi fi-clock" aria-hidden="true"></i>최근 검색</button>' + barHtml() + '</div></section>' +
      '<div class="home-main"><div class="tiles">' +
      tile('운송 현황', 'fi-ship', '예약부터 도착까지 진행 중인 화물을 단계별로 확인합니다.',
        [['예약 확정', cnt(sh, function (s) { return s.step === 0; }), 'var(--c-dot-booked)'], ['운송 중', cnt(sh, function (s) { return s.step > 0 && s.step < 4; }), 'var(--c-dot-transit)'], ['도착 완료', st.deliveredCount, 'var(--c-dot-done)']],
        '#/tracking', '화물 추적') +
      tile('견적 현황', 'fi-doc', '즉시 견적과 받은 견적서, 의뢰한 견적을 한곳에 모아 봅니다.',
        [['의뢰 접수', cnt(qs, function (q) { return q.status === '의뢰 접수'; }), 'var(--c-dot-booked)'], ['발송 완료', cnt(qs, function (q) { return q.status === '발송 완료'; }), 'var(--c-dot-transit)'], ['만료', cnt(qs, function (q) { return q.status === '만료'; }), 'var(--c-dot-done)']],
        '#/quotes', '내 견적') +
      tile('국내 배차', 'fi-truck', '평택·인천항 컨테이너 반출부터 공장 납품까지 차량을 배정해 드립니다. 화물정보망으로 차량을 찾고, 배차되면 기사 정보를 알려 드립니다.', null, '#/dispatch', '배차 의뢰') +
      '</div>' + A.footerWave() + '</div></div>';
  }
  function tile(title, ic, desc, dots, href, btn) {
    return '<article class="tile" data-testid="tile"><div class="tile-hd"><h2 class="tile-title" data-testid="tile-title">' + title + '</h2><span class="tile-ic" aria-hidden="true"><i class="fi ' + ic + '"></i></span></div>' +
      '<p class="tile-desc">' + desc + '</p><div class="tile-foot">' + (dots ? '<ul class="dots">' + dots.map(function (d) { return '<li style="--dot:' + d[2] + '">' + d[0] + ' <b>' + d[1] + '</b></li>'; }).join('') + '</ul>' : '<span></span>') +
      '<a class="btn btn-outline btn-sm" href="' + href + '">' + btn + '</a></div></article>';
  }
  function lastQuote() { return st.quotes.filter(function (q) { return q.id === st.lastQuoteId; })[0]; }
  var ICON = { direct: 'fi-ship', via: 'fi-globe', door: 'fi-truck-moving', normal: 'fi-truck', express: 'fi-fast', mixed: 'fi-box-alt' };
  function bdTable(o) {
    return '<table class="bd-tbl"><tbody>' + o.items.map(function (it) { return '<tr><td>' + esc(it[0]) + '</td><td class="r">' + O.won(it[1]) + '</td></tr>'; }).join('') +
      '<tr class="sum"><td>합계 (10원 단위 반올림, 부가세 별도)</td><td class="r">' + O.won(o.total) + '</td></tr></tbody></table>';
  }
  function viewResult() {
    var q = lastQuote(); if (!q) { location.replace('#/'); return ''; }
    var opts = q.options.map(function (o, i) {
      var sent = q.chosen === i && (q.status === '발송 완료' || q.status === '의뢰 접수');
      return '<article class="qopt card' + (i === 0 ? ' first' : '') + '" data-testid="quote-option" data-key="' + o.key + '"><div class="qopt-main"><div class="qopt-ic" aria-hidden="true"><i class="fi ' + (ICON[o.key] || 'fi-ship') + '"></i></div>' +
        '<div><h3>' + esc(o.name) + ' <span class="tag">' + esc(o.tag) + '</span></h3><p class="desc">' + (q.load.mode === 'inland' ? '' : '소요 ') + esc(o.days) + ' · ' + esc(o.desc) + '</p></div>' +
        '<div class="price"><div class="quote-total" data-testid="quote-total">' + O.won(o.total) + '</div><div class="vat">부가세 별도 · 유효기간 ' + mdw(q.validUntil) + '까지</div></div></div>' +
        '<div class="qopt-acts"><button type="button" class="btn btn-text" data-testid="quote-breakdown-toggle" data-act="bd" data-i="' + i + '" aria-expanded="false" aria-controls="bd-' + i + '">운임 내역 <i class="fi fi-down" aria-hidden="true"></i></button><span class="grow"></span>' +
        '<span class="quote-status' + (sent ? ' sent' : '') + '" data-testid="quote-status">' + (sent ? '<i class="fi fi-check" aria-hidden="true"></i>발송 완료' : '발송 전') + '</span>' +
        '<button type="button" class="btn btn-primary" data-testid="quote-email" data-act="email" data-i="' + i + '"><i class="fi fi-mail" aria-hidden="true"></i>견적서 이메일 받기</button></div>' +
        '<div class="qopt-bd" id="bd-' + i + '" hidden>' + bdTable(o) + '</div></article>';
    }).join('');
    var title = O.pshort(q.origin) + ' → ' + O.pshort(q.dest) + ' 견적';
    return '<div data-testid="page-result">' +
      '<section class="hero sub" data-testid="hero-band">' + A.heroSea() + '<div class="shade"></div><div class="in">' +
      '<nav class="crumb" aria-label="현재 위치"><a href="#/">견적 요청</a><span class="sep" aria-hidden="true">›</span><span aria-current="page">즉시 견적</span></nav>' +
      '<h1 class="page-title" data-testid="page-title" tabindex="-1" style="margin-bottom:16px">' + esc(title) + '</h1>' + barHtml() + '</div></section>' +
      '<div class="page"><div class="result-grid"><div><div class="result-sum"><h2>즉시 견적 ' + q.options.length + '건</h2><span class="muted">0.8초 만에 계산 · 운임표 ' + esc(st.rates.appliedAt) + ' 기준 · 부가세 별도</span></div>' +
      '<div class="qlist">' + opts + '</div></div>' +
      '<aside class="card side-card" aria-label="견적 정보"><h3>견적 정보</h3><dl class="kv"><dt>견적번호</dt><dd data-testid="result-quote-id">' + q.id + '</dd><dt>구간</dt><dd>' + esc(O.pname(q.origin)) + ' → ' + esc(O.pname(q.dest)) + '</dd>' +
      '<dt>화물</dt><dd>' + esc(q.summary) + '</dd>' + (q.load.packing ? '<dt>패킹리스트</dt><dd>' + esc(q.load.packing.file) + (q.load.packing.fixed ? ' (직접 수정 ' + q.load.packing.fixed + '칸)' : '') + '</dd>' : '') +
      (q.goods ? '<dt>품목</dt><dd>' + esc(q.goods) + '</dd>' : '') + '<dt>견적일</dt><dd>' + mdw(q.date) + ' ' + q.time + '</dd><dt>유효기간</dt><dd>' + mdw(q.validUntil) + '까지</dd></dl>' +
      '<p class="muted" style="margin-top:12px">견적서를 받으면 내 견적에 보관되고, 담당 직원이 확인합니다.</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><a class="btn btn-outline" href="#/quotes/' + q.id + '">내 견적에서 보기</a></div></aside></div></div></div>';
  }
  function openEmail(q, i) {
    var o = q.options[i];
    var cc = st.account.emails.filter(function (e) { return e !== st.account.email; });
    var m = U.openModal('<div class="modal wide" data-testid="email-modal"><div class="modal-hd"><div><h2>견적서 이메일 받기</h2><p class="sub">' + esc(o.name) + ' · ' + O.won(o.total) + ' (부가세 별도)</p></div><button type="button" class="icon-btn" data-close aria-label="닫기"><i class="fi fi-x" aria-hidden="true"></i></button></div>' +
      '<div class="modal-bd"><div class="field"><label class="lab" for="mailTo">받는 사람</label><input id="mailTo" class="inp" type="email" data-testid="email-to" value="' + esc(st.account.email) + '" autocomplete="email"><p class="field-err" id="mailErr"></p></div>' +
      (cc.length ? '<div><span class="lab" style="font-size:13px;font-weight:600;color:var(--c-title)">참조</span><div>' + cc.map(function (e) { return '<button type="button" class="choice" role="checkbox" aria-checked="false" data-cc="' + esc(e) + '"><span class="mk"></span>' + esc(e) + '</button>'; }).join('') + '</div></div>' : '') +
      '<div class="mail-prev" aria-label="견적서 메일 미리보기"><div class="mp-hd">' + A.heroSea() + '<div class="shade"></div><div class="in"><b>온길 바로견적 견적서 ' + q.id + '</b><span>' + esc(st.account.company) + ' ' + esc(st.account.name) + ' ' + esc(st.account.title) + '님께</span></div></div>' +
      '<div class="mp-bd"><p>요청하신 ' + esc(O.pname(q.origin)) + ' → ' + esc(O.pname(q.dest)) + ' 구간 견적서를 보내 드립니다.</p><dl class="kv" style="margin:10px 0"><dt>운송 방식</dt><dd>' + esc(o.name) + ' · ' + esc(o.days) + '</dd><dt>화물</dt><dd>' + esc(q.summary) + '</dd><dt>유효기간</dt><dd>' + mdw(q.validUntil) + '까지</dd></dl>' +
      bdTable(o) + '<p class="muted" style="margin-top:10px"><i class="fi fi-doc" aria-hidden="true"></i> 첨부: 견적서_' + q.id + '.pdf</p></div></div></div>' +
      '<div class="modal-ft"><span class="grow muted">발송 기록은 내 견적과 담당 직원 화면에 남습니다.</span><button type="button" class="btn btn-line" data-close>취소</button><button type="button" class="btn btn-primary" data-testid="email-send" data-act="send"><i class="fi fi-send" aria-hidden="true"></i>보내기</button></div></div>');
    m.el.addEventListener('click', function (e) {
      var c = e.target.closest('[data-cc]'); if (c) { c.setAttribute('aria-checked', String(c.getAttribute('aria-checked') !== 'true')); return; }
      if (!e.target.closest('[data-act=send]')) return;
      var to = $('#mailTo', m.el).value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) { $('#mailTo', m.el).setAttribute('aria-invalid', 'true'); $('#mailErr', m.el).textContent = '이메일 주소 형식이 맞지 않습니다. 예: name@company.com'; $('#mailTo', m.el).focus(); return; }
      O.sendQuoteMail(st, q, i, to); save(); m.close(true);
      render(true);
      U.toast('견적서를 보냈습니다 · ' + to);
    });
  }

  var quotesTab = '전체';
  function quoteAmount(q) { return q.chosen >= 0 ? O.won(q.options[q.chosen].total) : O.won(Math.min.apply(null, q.options.map(function (o) { return o.total; }))) + '부터'; }
  function modeLabel(m) { return m === 'fcl' ? 'FCL' : m === 'lcl' ? 'LCL' : '국내'; }
  function statusTone(s) { return { '발송 완료': 'ok', '의뢰 접수': 'info', '만료': 'off', '견적 확인': 'new' }[s] || 'off'; }
  function viewQuotes() {
    var tabs = ['전체', '발송 완료', '의뢰 접수', '만료'];
    var list = st.quotes.filter(function (q) { return quotesTab === '전체' || q.status === quotesTab; });
    var rows = list.map(function (q) {
      return '<tr class="click" tabindex="0" data-testid="quote-row" data-href="#/quotes/' + q.id + '"><td><a class="link-btn" href="#/quotes/' + q.id + '">' + q.id + '</a></td><td>' + mdw(q.date) + '</td>' +
        '<td>' + esc(O.pshort(q.origin)) + ' → ' + esc(O.pshort(q.dest)) + '</td><td>' + modeLabel(q.load.mode) + ' · ' + esc(q.summary) + '</td><td class="r num">' + quoteAmount(q) + '</td>' +
        '<td><span class="badge" data-tone="' + statusTone(q.status) + '">' + q.status + '</span></td></tr>';
    }).join('');
    return '<div data-testid="page-quotes">' + heroSub([['견적 요청', '#/'], ['내 견적']], '내 견적', '즉시 견적으로 받은 견적서와 의뢰한 견적을 모아 봅니다. 견적서는 7일 동안 유효합니다.') +
      '<div class="page"><div class="tabs" role="tablist" aria-label="견적 상태" style="margin-bottom:8px">' + tabs.map(function (t) {
        var n = st.quotes.filter(function (q) { return t === '전체' || q.status === t; }).length;
        return '<button type="button" class="tab" role="tab" aria-selected="' + (quotesTab === t) + '" data-act="qtab" data-v="' + t + '" data-testid="quotes-tab">' + t + ' <span class="cnt">' + n + '</span></button>'; }).join('') + '</div>' +
      (list.length ? '<table class="tbl qtable"><thead><tr><th scope="col">견적번호</th><th scope="col">견적일</th><th scope="col">구간</th><th scope="col">화물</th><th scope="col" class="r">운임(부가세 별도)</th><th scope="col">상태</th></tr></thead><tbody>' + rows + '</tbody></table>'
        : '<div class="empty"><p>조건에 맞는 견적이 없습니다</p><a class="btn btn-primary" href="#/">새 견적</a></div>') + '</div></div>';
  }
  function viewQuoteDetail(id) {
    var q = st.quotes.filter(function (x) { return x.id === id; })[0];
    if (!q) { location.replace('#/quotes'); return ''; }
    var ci = q.chosen >= 0 ? q.chosen : 0, o = q.options[ci];
    var expired = q.status === '만료';
    var acts = expired ? '<p class="muted">유효기간이 지난 견적입니다. 같은 조건으로 다시 검색하면 오늘 운임으로 계산합니다.</p><button type="button" class="btn btn-primary" data-act="research" data-id="' + q.id + '">같은 조건으로 다시 검색</button>'
      : (q.chosen < 0 ? '<button type="button" class="btn btn-primary" data-act="detail-email" data-id="' + q.id + '"><i class="fi fi-mail" aria-hidden="true"></i>견적서 이메일 받기</button>'
        : '<button type="button" class="btn btn-outline" data-act="preview" data-id="' + q.id + '"><i class="fi fi-doc" aria-hidden="true"></i>견적서 보기</button><button type="button" class="btn btn-outline" data-act="resend" data-id="' + q.id + '" data-testid="quote-resend"><i class="fi fi-send" aria-hidden="true"></i>재발송</button>') +
        (q.status === '의뢰 접수' ? '<p class="badge" data-tone="info" style="margin-top:8px">의뢰를 접수했습니다 · 담당 직원이 연락드립니다</p>' : '<button type="button" class="btn btn-primary" data-act="book" data-id="' + q.id + '" data-testid="quote-book">이 견적으로 의뢰</button>');
    return '<div data-testid="page-quote-detail">' + heroSub([['견적 요청', '#/'], ['내 견적', '#/quotes'], [q.id]], q.id + ' · ' + O.pshort(q.origin) + ' → ' + O.pshort(q.dest), '<span class="badge" style="color:#fff">' + q.status + '</span> · 견적일 ' + mdw(q.date) + ' · 유효기간 ' + mdw(q.validUntil) + '까지') +
      '<div class="page"><a class="btn btn-text back" href="#/quotes"><i class="fi fi-left" aria-hidden="true"></i>내 견적 목록</a><div class="result-grid" style="margin-top:8px"><div>' +
      '<h2 class="sec-title">' + (q.chosen >= 0 ? '선택한 운임' : '즉시 견적 ' + q.options.length + '건') + '</h2><div class="qlist">' +
      q.options.map(function (op, i) {
        var on = i === ci && q.chosen >= 0;
        return '<article class="qopt card' + (on ? ' first' : '') + '"><div class="qopt-main"><div class="qopt-ic" aria-hidden="true"><i class="fi ' + (ICON[op.key] || 'fi-ship') + '"></i></div><div><h3>' + esc(op.name) + (on ? ' <span class="tag"><i class="fi fi-check" aria-hidden="true"></i>&nbsp;견적서 받음</span>' : '') + '</h3><p class="desc">' + esc(op.days) + ' · ' + esc(op.desc) + '</p></div>' +
          '<div class="price"><div class="quote-total">' + O.won(op.total) + '</div><div class="vat">부가세 별도</div></div></div>' + (on || (q.chosen < 0 && i === 0) ? '<div class="qopt-bd" style="padding-top:0">' + bdTable(op) + '</div>' : '') + '</article>';
      }).join('') + '</div></div>' +
      '<aside class="card side-card"><h3>견적 정보</h3><dl class="kv"><dt>구간</dt><dd>' + esc(O.pname(q.origin)) + ' → ' + esc(O.pname(q.dest)) + '</dd><dt>운송 구분</dt><dd>' + modeLabel(q.load.mode) + '</dd><dt>화물</dt><dd>' + esc(q.summary) + '</dd>' +
      (q.goods ? '<dt>품목</dt><dd>' + esc(q.goods) + '</dd>' : '') + '<dt>받은 메일</dt><dd>' + esc(q.sentTo || '아직 받지 않음') + '</dd></dl>' +
      '<div style="display:flex;flex-direction:column;align-items:flex-start;gap:4px;margin-top:12px">' + acts + '</div></aside></div></div></div>';
  }
  function previewQuote(q) {
    var o = q.options[q.chosen];
    U.openModal('<div class="modal wide" data-testid="quote-preview"><div class="modal-hd"><h2>견적서 ' + q.id + '</h2><button type="button" class="icon-btn" data-close aria-label="닫기"><i class="fi fi-x" aria-hidden="true"></i></button></div>' +
      '<div class="modal-bd"><div class="mail-prev" style="margin-top:0"><div class="mp-hd">' + A.heroSea() + '<div class="shade"></div><div class="in"><b>온길 바로견적 견적서</b><span>' + q.id + ' · 발행 ' + mdw(q.date) + '</span></div></div>' +
      '<div class="mp-bd"><dl class="kv" style="margin-bottom:10px"><dt>받는 분</dt><dd>' + esc(st.account.company) + ' ' + esc(st.account.name) + ' ' + esc(st.account.title) + '</dd><dt>구간</dt><dd>' + esc(O.pname(q.origin)) + ' → ' + esc(O.pname(q.dest)) + '</dd><dt>운송 방식</dt><dd>' + esc(o.name) + ' · ' + esc(o.days) + '</dd><dt>화물</dt><dd>' + esc(q.summary) + '</dd><dt>유효기간</dt><dd>' + mdw(q.validUntil) + '까지</dd></dl>' + bdTable(o) + '</div></div></div>' +
      '<div class="modal-ft"><button type="button" class="btn btn-primary" data-close>닫기</button></div></div>');
  }

  function dispatchCard(d, withArt) {
    var tone = { '배차 대기': 'wait', '배정 중': 'new', '배차 완료': 'ok', '취소': 'off' }[d.status];
    var who = d.status === '배차 완료' ? '기사 ' + d.driver + ' · ' + d.plate + (d.sms ? ' · ' + d.sms : '') : d.status === '배차 대기' ? '화물정보망에서 차량을 찾고 있습니다' : d.status === '배정 중' ? '기사 응답을 기다리고 있습니다' : '의뢰를 취소했습니다';
    return '<article class="card dcard' + (withArt ? ' with-art' : '') + '" data-testid="dispatch-card" data-id="' + d.id + '">' + (withArt ? A.dispatchTruck() : '') +
      '<div><h3>' + d.id + ' · ' + esc(O.pname(d.from)) + ' → ' + esc(O.pname(d.to)) + '</h3><p class="meta">' + d.ton + '톤 ' + esc(d.body) + ' · ' + (d.qty || 1) + '대 · 상차 ' + mdw(d.at.slice(0, 10)) + ' ' + d.at.slice(11) + (d.fare ? ' · 예상 운임 ' + O.won(d.fare) : '') + '</p>' +
      '<p class="st"><span class="badge" data-tone="' + tone + '" data-testid="dispatch-status">' + d.status + '</span> <span class="muted">' + esc(who) + '</span></p></div>' +
      '<div>' + (d.status === '배차 대기' ? '<button type="button" class="btn btn-danger btn-sm" data-act="dispatch-cancel" data-id="' + d.id + '">의뢰 취소</button>' : '') + '</div></article>';
  }
  function viewDispatch() {
    var mine = st.dispatches.filter(function (d) { return d.company === st.account.company; }).sort(function (a, b) { return a.id < b.id ? 1 : -1; });
    var c = function (s) { return mine.filter(function (d) { return d.status === s; }).length; };
    return '<div data-testid="page-dispatch">' + heroSub([['견적 요청', '#/'], ['배차 의뢰']], '국내 배차 의뢰', '상·하차지와 차량을 입력하면 운임 확인 후 차량을 배정해 드립니다.',
      '<div style="margin-top:12px"><button type="button" class="btn btn-primary" data-act="dispatch-new" data-testid="dispatch-new" style="box-shadow:inset 0 0 0 1px #fff"><i class="fi fi-plus" aria-hidden="true"></i>배차 의뢰</button></div>') +
      '<div class="page"><div class="card summary-strip"><span>배차 대기 <b>' + c('배차 대기') + '</b></span><span>배정 중 <b>' + c('배정 중') + '</b></span><span>배차 완료 <b>' + c('배차 완료') + '</b></span><span class="muted">배차되면 기사 이름·차량번호를 문자와 이 화면으로 알려 드립니다</span></div>' +
      '<div class="cards">' + (mine.length ? mine.map(function (d, i) { return dispatchCard(d, i === 0); }).join('') : '<div class="empty">' + A.dispatchTruck() + '<p>아직 배차 의뢰가 없습니다</p></div>') + '</div></div></div>';
  }
  function openDispatchForm() {
    var kr = O.PLACES.filter(function (p) { return O.isKR(p.code); });
    var opt = function (sel) { return kr.map(function (p) { return '<option value="' + p.code + '"' + (p.code === sel ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join(''); };
    var dates = [1, 2, 3, 4, 5].map(function (n) { var iso = O.addDays(O.TODAY, n); return '<option value="' + iso + '">' + mdw(iso) + '</option>'; }).join('');
    var m = U.openModal('<div class="modal" data-testid="dispatch-form" style="width:min(620px,100%)"><div class="modal-hd"><h2>배차 의뢰</h2><button type="button" class="icon-btn" data-close aria-label="닫기"><i class="fi fi-x" aria-hidden="true"></i></button></div>' +
      '<div class="modal-bd"><div class="form-grid"><div class="field"><label class="lab" for="dFrom">상차지</label><select id="dFrom" class="sel">' + opt('KR-PT-POSEUNG') + '</select></div>' +
      '<div class="field"><label class="lab" for="dTo">하차지</label><select id="dTo" class="sel">' + opt('KR-CB-EUMSEONG') + '</select></div>' +
      '<div class="field"><label class="lab" for="dDate">상차일</label><select id="dDate" class="sel">' + dates + '</select></div>' +
      '<div class="field"><label class="lab" for="dTime">상차 시각</label><select id="dTime" class="sel">' + ['07:00', '08:00', '09:00', '10:00', '13:00', '15:00'].map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="field fld-gap"><span class="lab" id="dTonLab">차량 톤수</span><div class="segctl" role="group" aria-labelledby="dTonLab">' + ['1', '2.5', '5', '11', '25'].map(function (t) { return '<button type="button" class="sg" data-ton="' + t + '" aria-pressed="' + (t === '5') + '"><i class="fi fi-check ck" aria-hidden="true"></i>' + t + '톤</button>'; }).join('') + '</div></div>' +
      '<div class="form-grid fld-gap"><div class="field"><label class="lab" for="dBody">차량 형태</label><select id="dBody" class="sel">' + ['카고', '윙바디', '탑차', '냉장·냉동'].map(function (b) { return '<option' + (b === '윙바디' ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label class="lab" for="dQty">대수</label><input id="dQty" class="inp" type="number" min="1" max="10" value="1"></div></div>' +
      '<div class="field fld-gap"><label class="lab" for="dMemo">전달 사항 <small>(선택)</small></label><textarea id="dMemo" class="txa" placeholder="예: 도크 2번, 지게차 하차"></textarea></div>' +
      '<p class="field-err" id="dErr" role="alert"></p><div class="card" style="padding:12px 16px;display:flex;justify-content:space-between;align-items:center;gap:12px"><span>예상 운임 <small class="muted">(일반 배차, 부가세 별도)</small></span><b class="num" id="dFare" style="font-size:18px;color:var(--c-title)"></b></div></div>' +
      '<div class="modal-ft"><button type="button" class="btn btn-line" data-close>취소</button><button type="button" class="btn btn-primary" data-testid="dispatch-submit" data-act="dsubmit">의뢰하기</button></div></div>');
    var el = m.el, ton = '5';
    function fare() {
      var f = $('#dFrom', el).value, t = $('#dTo', el).value, q = Math.max(1, +$('#dQty', el).value || 1);
      if (f === t) { $('#dErr', el).textContent = '상차지와 하차지가 같습니다. 다른 곳을 골라 주세요.'; $('#dFare', el).textContent = '—'; return null; }
      $('#dErr', el).textContent = '';
      var v = O.calcQuote(st, f, t, { mode: 'inland', ton: ton, body: $('#dBody', el).value, qty: q })[0].total; $('#dFare', el).textContent = O.won(v); return v;
    }
    fare();
    el.addEventListener('change', fare); el.addEventListener('input', fare);
    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-ton]');
      if (t) { ton = t.getAttribute('data-ton'); $$('[data-ton]', el).forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); }); fare(); return; }
      if (!e.target.closest('[data-act=dsubmit]')) return;
      var v = fare(); if (v == null) return;
      var d = { id: O.nextId(st.dispatches, 'D-2612-'), company: st.account.company, from: $('#dFrom', el).value, to: $('#dTo', el).value, ton: ton, body: $('#dBody', el).value,
        qty: Math.max(1, +$('#dQty', el).value || 1), at: $('#dDate', el).value + ' ' + $('#dTime', el).value, status: '배차 대기', driver: '', plate: '', net: '', memo: $('#dMemo', el).value, fare: v, sms: '' };
      st.dispatches.unshift(d); save(); m.close(true); render(true); U.toast('배차 의뢰를 접수했습니다 · ' + d.id);
    });
  }

  function stepsHtml(s) {
    return '<ol class="steps" aria-label="운송 단계">' + O.STEPS.map(function (n, i) { return '<li class="' + (i <= s.step ? 'done' : '') + (i === s.step ? ' now' : '') + '">' + (i <= s.step ? '<i class="fi fi-check" aria-hidden="true"></i> ' : '') + n + '</li>'; }).join('') + '</ol>';
  }
  function shipStatus(s) { return O.STEPS[s.step] + (s.step === 0 ? '' : ' 완료') + ' · 5단계 중 ' + (s.step + 1) + '단계'; }
  function viewTracking() {
    var mine = st.shipments.filter(function (s) { return s.company === st.account.company; });
    var moving = mine.filter(function (s) { return s.step > 0 && s.step < 4; }), booked = mine.filter(function (s) { return s.step === 0; });
    var card = function (s, art) {
      return '<a class="card scard' + (art ? ' with-art' : '') + '" href="#/tracking/' + s.id + '" data-testid="shipment-card">' + (art ? A.trackingVessel() : '') + '<div><h3>' + s.id + ' · ' + esc(O.pshort(s.origin)) + ' → ' + esc(O.pshort(s.dest)) + '</h3>' +
        '<p class="muted">' + esc(s.cargo) + ' · 도착 예정 ' + mdw(s.eta) + ' · <b style="color:var(--c-title)">' + shipStatus(s) + '</b></p>' + stepsHtml(s) + '</div><i class="fi fi-right" aria-hidden="true"></i></a>';
    };
    return '<div data-testid="page-tracking">' + heroSub([['견적 요청', '#/'], ['화물 추적']], '화물 추적', '예약 확정부터 배송 완료까지 단계별로 확인합니다 · 마지막 갱신 ' + esc(st.sync.at) + ' (ELVIS 연동)') +
      '<div class="page"><div class="card summary-strip"><span>예약 확정 <b>' + booked.length + '</b></span><span>운송 중 <b>' + moving.length + '</b></span><span>도착 완료 <b>' + st.deliveredCount + '</b></span></div>' +
      '<h2 class="sec-title">운송 중</h2><div class="cards">' + (moving.length ? moving.map(function (s, i) { return card(s, i === 0); }).join('') : '<div class="empty">' + A.trackingVessel() + '<p>운송 중인 화물이 없습니다</p></div>') + '</div>' +
      '<h2 class="sec-title" style="margin-top:28px">예약 확정</h2><div class="cards">' + booked.map(function (s) { return card(s, false); }).join('') + '</div></div></div>';
  }
  function viewShipment(id) {
    var s = st.shipments.filter(function (x) { return x.id === id; })[0];
    if (!s) { location.replace('#/tracking'); return ''; }
    return '<div data-testid="page-shipment-detail">' + heroSub([['견적 요청', '#/'], ['화물 추적', '#/tracking'], [s.id]], s.id + ' · ' + O.pshort(s.origin) + ' → ' + O.pshort(s.dest), esc(s.cargo) + ' · 도착 예정 ' + mdw(s.eta)) +
      '<div class="page"><a class="btn btn-text back" href="#/tracking"><i class="fi fi-left" aria-hidden="true"></i>화물 추적 목록</a>' +
      '<div class="ship-hero" style="margin-top:8px">' + A.trackingVessel() + '<div class="cap"><b>' + shipStatus(s) + '</b><span>마지막 갱신 ' + esc(s.updated) + ' · 정보 출처 ELVIS</span></div></div>' +
      '<div class="result-grid"><div><h2 class="sec-title">운송 단계</h2><ol class="timeline">' + O.STEPS.map(function (n, i) {
        var ev = s.events.filter(function (e) { return e.step === i; })[0];
        return '<li class="' + (i <= s.step ? 'done' : 'todo') + '"><span class="ic" aria-hidden="true">' + (i <= s.step ? '<i class="fi fi-check"></i>' : i + 1) + '</span><span>' + n + (i === s.step ? ' <span class="tag">현재</span>' : '') + '</span><span class="muted num">' + (ev ? ev.at.slice(5).replace('-', '.') : '예정') + '</span></li>';
      }).join('') + '</ol></div>' +
      '<aside class="card side-card"><h3>화물 정보</h3><dl class="kv"><dt>화물번호</dt><dd>' + s.id + '</dd><dt>구간</dt><dd>' + esc(O.pname(s.origin)) + ' → ' + esc(O.pname(s.dest)) + '</dd><dt>화물</dt><dd>' + esc(s.cargo) + '</dd><dt>도착 예정</dt><dd>' + mdw(s.eta) + '</dd></dl></aside></div></div></div>';
  }
  function viewAccount() {
    var a = st.account;
    return '<div data-testid="page-account">' + heroSub([['견적 요청', '#/'], ['회사·계정 정보']], '회사·계정 정보', '견적서와 배차 알림을 받을 회사 정보와 이메일을 관리합니다.') +
      '<div class="page"><form id="acctForm" class="card" style="padding:24px;max-width:880px" novalidate><h2 class="sec-title">회사 정보</h2><div class="form-grid">' +
      fld('aCo', '상호', a.company) + fld('aBiz', '사업자번호', a.bizNo) + fld('aName', '담당자 이름', a.name) + fld('aTitle', '직함', a.title) + fld('aPhone', '연락처', a.phone) + fld('aAddr', '기본 하차지 주소', a.address) + '</div>' +
      '<h2 class="sec-title" style="margin-top:24px">견적서 받을 이메일</h2><ul class="email-list" id="emailList">' + a.emails.map(function (e, i) {
        return '<li><i class="fi fi-mail" aria-hidden="true"></i><span>' + esc(e) + (e === a.email ? ' <small class="muted">(기본)</small>' : '') + '</span>' + (e === a.email ? '' : '<button type="button" class="btn btn-text btn-sm" data-act="email-del" data-i="' + i + '">삭제</button>') + '</li>'; }).join('') + '</ul>' +
      '<div style="display:flex;gap:8px;max-width:520px;align-items:flex-start"><div class="field" style="flex:1"><label class="sr-only" for="aNewMail">추가할 이메일</label><input id="aNewMail" class="inp" type="email" placeholder="추가할 이메일 (예: team@company.com)"><p class="field-err" id="aMailErr"></p></div>' +
      '<button type="button" class="btn btn-outline" data-act="email-add" data-testid="account-email-add"><i class="fi fi-plus" aria-hidden="true"></i>추가</button></div>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;border-top:1px solid var(--c-border);padding-top:8px"><button type="button" class="btn btn-primary" data-act="account-save" data-testid="account-save">저장</button></div></form></div></div>';
  }
  function fld(id, label, v) { return '<div class="field"><label class="lab" for="' + id + '">' + label + '</label><input id="' + id + '" class="inp" value="' + esc(v) + '"></div>'; }
  function viewLogin() {
    return '<div data-testid="page-login" class="login">' + A.loginPort() + '<div class="login-form"><h1 class="page-title" data-testid="page-title" tabindex="-1">온길 바로견적 로그인</h1><p>견적 요청·견적서·배차·화물 추적을 한 계정으로 관리합니다.</p>' +
      '<form id="loginForm" novalidate><div class="field"><label class="lab" for="lEmail">이메일</label><input id="lEmail" class="inp" type="email" autocomplete="username" value="' + esc(st.account.email) + '"></div>' +
      '<div class="field"><label class="lab" for="lPw">비밀번호</label><input id="lPw" class="inp" type="password" autocomplete="current-password" value="sample-password"></div>' +
      '<p class="field-err" id="lErr" role="alert"></p><button type="submit" class="btn btn-primary btn-lg" data-testid="login-submit">로그인</button>' +
      '<p class="muted">샘플 계정이 미리 입력되어 있습니다. 실제 계정 정보는 저장하지 않습니다.</p></form></div></div>';
  }

  /* ---------- 약관 및 정책 (샘플 문서) ---------- */
  var POLICY_ORDER = ['terms', 'privacy', 'carriage'];
  var POLICY = {
    terms: { name: '이용약관', icon: 'fi-doc', ver: 'v2.1', date: '2026-12-01',
      lead: '온길 바로견적(가상) 서비스를 이용하는 조건과 견적의 효력, 회원의 의무를 정합니다.',
      summary: function () {
        var tile = function (ic, t, d) { return '<div class="pol-tile"><span class="ic"><i class="fi ' + ic + '" aria-hidden="true"></i></span><div><h3>' + t + '</h3><p>' + d + '</p></div></div>'; };
        return '<div class="pol-tiles">' + tile('fi-user', '서비스 이용 조건', '사업자 회원만 견적 요청·운송 의뢰를 할 수 있습니다. 담당자 1명당 계정 1개를 씁니다.') +
          tile('fi-clock', '즉시 견적의 효력', '발행일로부터 <b>7일간</b> 유효한 예상 금액입니다. 선적 확정 시 실제 운임이 확정됩니다.') +
          tile('fi-check', '회원의 의무', '화물 정보(품명·중량·위험물 여부)를 사실대로 입력하고 계정을 직접 관리합니다.') + '</div>';
      },
      arts: [
        ['목적', '<p>이 약관은 온길로지스(가상)가 제공하는 온길 바로견적(가상) 서비스의 이용 조건과 절차, 회사와 회원의 권리·의무를 정하는 것을 목적으로 합니다.</p>'],
        ['서비스 이용 조건', '<ol class="pol-ol"><li>서비스는 사업자등록번호를 확인한 법인·개인사업자 회원이 이용할 수 있습니다.</li><li>견적 요청·운송 의뢰·화물 추적은 로그인한 회원에게만 제공합니다.</li><li>회사는 시스템 점검 시 사전 공지 후 서비스를 일시 중단할 수 있습니다.</li></ol>'],
        ['견적의 효력', '<p>즉시 견적은 요청 시점의 운임표를 기준으로 계산한 예상 금액이며, 발행일로부터 7일간 유효합니다. 유류할증료·환율 변동분은 선적 확정 시 반영합니다.</p>'],
        ['회원의 의무', '<p>회원은 화물 정보를 사실대로 입력해야 하며, 사실과 다른 정보로 생긴 추가 비용은 회원이 부담합니다.</p>'],
        ['운송 의뢰와 취소', '<p>운송 의뢰는 담당 직원 확인 후 확정되며, 배차 전까지 취소할 수 있습니다.</p>']
      ] },
    privacy: { name: '개인정보처리방침', icon: 'fi-user', ver: 'v1.4', date: '2026-12-01',
      lead: '견적서 발송과 배차 안내에 필요한 최소한의 개인정보만 수집하고, 목적이 끝나면 파기합니다.',
      summary: function () {
        return '<div class="pol-split"><div class="pol-tbl-wrap"><table class="tbl pol-tbl"><caption class="sr-only">수집 항목과 보유 기간</caption><thead><tr><th scope="col">수집 항목</th><th scope="col">이용 목적</th><th scope="col">보유 기간</th></tr></thead><tbody>' +
          '<tr><td>담당자 이름·직함</td><td>견적서 수신인 표시</td><td>회원 탈퇴 시까지</td></tr>' +
          '<tr><td>이메일·연락처</td><td>견적서 발송, 배차·도착 알림</td><td>회원 탈퇴 시까지</td></tr>' +
          '<tr><td>상하차지 주소</td><td>내륙 배차</td><td>운송 완료 후 5년</td></tr></tbody></table></div>' +
          '<aside class="pol-officer"><h3><i class="fi fi-user" aria-hidden="true"></i>개인정보 보호책임자</h3><dl class="kv"><dt>이름</dt><dd>한도윤(가상)</dd><dt>부서</dt><dd>정보보호팀</dd><dt>연락처</dt><dd>privacy@ongil.example</dd></dl></aside></div>';
      },
      arts: [
        ['수집 항목과 방법', '<p>회사는 회원 가입과 견적 요청 화면에서 회원이 직접 입력한 정보만 수집합니다. 자동 수집 정보는 접속 기록(접속 일시·IP)에 한합니다.</p>'],
        ['처리 위탁', '<table class="tbl pol-tbl"><caption class="sr-only">처리 위탁</caption><thead><tr><th scope="col">수탁자</th><th scope="col">위탁 업무</th></tr></thead><tbody><tr><td>가상메일(주)</td><td>견적서 이메일 발송</td></tr><tr><td>가상알림(주)</td><td>배차·도착 문자 알림</td></tr></tbody></table>'],
        ['보유 기간과 파기', '<p>보유 기간이 끝난 정보는 5일 이내에 복구할 수 없는 방법으로 파기합니다.</p>'],
        ['정보주체의 권리', '<p>회원은 언제든 회사·계정 정보 화면에서 정보를 열람·정정할 수 있으며, 삭제를 요청할 수 있습니다.</p>']
      ] },
    carriage: { name: '운송약관', icon: 'fi-ship', ver: 'v3.0', date: '2026-12-01',
      lead: '해상·내륙 운송 중 화물의 책임 한도와 사고 처리 절차, 위험물 기준을 정합니다.',
      summary: function () {
        var step = function (n, t, d) { return '<li><span class="n">' + n + '</span><b>' + t + '</b><span>' + d + '</span></li>'; };
        return '<div class="pol-split carriage"><div class="pol-tbl-wrap"><table class="tbl pol-tbl"><caption class="sr-only">책임 한도</caption><thead><tr><th scope="col">구간</th><th scope="col">책임 한도</th><th scope="col">사고 통지 기한</th></tr></thead><tbody>' +
          '<tr><td><i class="fi fi-ship" aria-hidden="true"></i> 해상(LCL·FCL)</td><td class="num">포장당 666.67 SDR 또는 kg당 2 SDR 중 큰 금액</td><td>인도 후 3일</td></tr>' +
          '<tr><td><i class="fi fi-truck" aria-hidden="true"></i> 내륙(트럭)</td><td class="num">건당 3,000만 원</td><td>인도 후 14일</td></tr></tbody></table></div>' +
          '<div><h3 class="pol-h3">화물 사고 처리 절차</h3><ol class="pol-steps">' + step(1, '사고 접수', '고객센터·담당 직원') + step(2, '현장 확인', '사진·검수 기록') + step(3, '손해 산정', '보험사 협의') + step(4, '보상 지급', '30일 이내') + '</ol></div></div>';
      },
      arts: [
        ['적용 범위', '<p>이 약관은 회사가 운송 의뢰를 확정한 해상(LCL·FCL) 및 내륙 운송 화물에 적용합니다.</p>'],
        ['책임 한도', '<p>회사의 배상 책임은 위 책임 한도 표의 금액을 넘지 않습니다. 화주가 화물 가액을 미리 신고한 경우 신고 가액을 한도로 합니다.</p>'],
        ['화물 사고 처리 절차', '<p>사고를 알게 된 화주는 통지 기한 안에 알려야 하며, 회사는 접수 후 2영업일 안에 현장 확인 일정을 안내합니다.</p>'],
        ['위험물 기준', '<p>IMDG 코드 1~9급 위험물은 사전 신고와 물질안전보건자료(MSDS) 확인 후 운송합니다. 신고하지 않은 위험물은 운송을 거절할 수 있습니다.</p>']
      ] }
  };
  function viewPolicy(key) {
    var d = POLICY[key];
    var tabs = '<nav class="tabs pol-tabs" aria-label="약관 및 정책 문서" data-testid="policy-tabs">' + POLICY_ORDER.map(function (k) {
      return '<a class="tab" href="#/' + k + '"' + (k === key ? ' aria-current="page"' : '') + ' data-testid="policy-tab-' + k + '"><i class="fi ' + POLICY[k].icon + '" aria-hidden="true"></i>' + POLICY[k].name + '</a>'; }).join('') + '</nav>';
    var meta = '<p class="pol-meta" data-testid="policy-meta"><span><i class="fi fi-calendar" aria-hidden="true"></i>시행일 ' + d.date + '</span><span>버전 ' + d.ver + '</span><span class="pol-sample"><i class="fi fi-info" aria-hidden="true"></i>샘플 문서 · 온길 바로견적(가상)</span></p>';
    var toc = '<nav class="card pol-toc" aria-label="목차"><h2>목차</h2><ol>' + d.arts.map(function (a, i) {
      return '<li><button type="button" data-act="pol-jump" data-to="pol-' + key + '-' + (i + 1) + '">제' + (i + 1) + '조 ' + a[0] + '</button></li>'; }).join('') + '</ol></nav>';
    var doc = '<article class="pol-doc">' + d.arts.map(function (a, i) {
      return '<section id="pol-' + key + '-' + (i + 1) + '" tabindex="-1"><h2>제' + (i + 1) + '조 (' + a[0] + ')</h2>' + a[1] + '</section>'; }).join('') + '</article>';
    return '<div data-testid="page-policy-' + key + '" class="policy">' + heroSub([['홈', '#/'], ['약관 및 정책', '#/terms'], [d.name]], d.name, esc(d.lead)) +
      '<div class="page">' + tabs + meta + '<section class="card pol-summary" aria-label="' + d.name + ' 요약" data-testid="policy-summary">' + d.summary() + '</section>' +
      '<div class="pol-body">' + toc + doc + '</div></div></div>';
  }

  /* ---------- 라우팅 ---------- */
  var NAV = { '/': 'nav-home', '/quotes': 'nav-quotes', '/dispatch': 'nav-dispatch', '/tracking': 'nav-tracking' };
  function route() { var h = location.hash.replace(/^#/, '') || '/'; return h; }
  function render(keepScroll) {
    var r = route(), html = '', title = '견적 요청';
    if (!st.loggedIn && r !== '/login' && !POLICY[r.slice(1)]) { location.replace('#/login'); return; }
    if (st.loggedIn && r === '/login') { location.replace('#/'); return; }
    pop = null; aiModal = null;
    var m;
    if (r === '/') { html = viewHome(); }
    else if (r === '/quote/result') { html = viewResult(); title = '즉시 견적'; }
    else if (r === '/quotes') { html = viewQuotes(); title = '내 견적'; }
    else if ((m = r.match(/^\/quotes\/(.+)$/))) { html = viewQuoteDetail(decodeURIComponent(m[1])); title = '견적 상세'; }
    else if (r === '/dispatch') { html = viewDispatch(); title = '배차 의뢰'; }
    else if (r === '/tracking') { html = viewTracking(); title = '화물 추적'; }
    else if ((m = r.match(/^\/tracking\/(.+)$/))) { html = viewShipment(decodeURIComponent(m[1])); title = '화물 상세'; }
    else if (r === '/account') { html = viewAccount(); title = '회사·계정 정보'; }
    else if (r === '/login') { html = viewLogin(); title = '로그인'; }
    else if (POLICY[r.slice(1)]) { html = viewPolicy(r.slice(1)); title = POLICY[r.slice(1)].name; }
    else { location.replace('#/'); return; }
    if (!html) return;
    app.innerHTML = html;
    document.title = title + ' · 온길 바로견적';
    var base = '/' + (r.split('/')[1] || '');
    if (base === '/quote') base = '/';
    $$('[data-nav]').forEach(function (a) { if (NAV[base] === a.getAttribute('data-testid') || a.getAttribute('data-nav') === base) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.body.classList.toggle('logged-out', !st.loggedIn);
    $('#acctName').textContent = st.account.company.replace(/\(주\)|\(유\)|주식회사/g, '') + ' ' + st.account.name;
    placePop();
    if (!keepScroll) window.scrollTo(0, 0);
    U.bottomCheck();
  }
  var lastRoute = null;
  addEventListener('hashchange', function () {
    U.closeTop && (function () { while (U.stackSize()) U.closeTop(); })();
    render(); var h = $('[data-testid=page-title], [data-testid=hero-title]'); if (h && lastRoute !== null) h.focus({ preventScroll: true }); lastRoute = route();
  });

  /* ---------- 이벤트 ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var seg = t.closest('.seg');
    if (seg) { var k = seg.getAttribute('data-seg'); openPop(k === 'destination' ? 'dest' : k); return; }
    var opt = t.closest('.popt');
    if (opt) {
      var code = opt.getAttribute('data-code');
      if (pop === 'origin') { st.draft.origin = code; save(); pop = null; openPop(st.draft.dest ? 'load' : 'dest'); }
      else { st.draft.dest = code; save(); pop = null; openPop('load'); }
      return;
    }
    var a = t.closest('[data-act]'); var act = a && a.getAttribute('data-act');
    if (a && a.disabled) return;
    if (pop && !t.closest('#sbar') && !t.closest('.overlay') && !t.closest('.toast')) closePop();
    if (!act) {
      var row = t.closest('tr[data-href]'); if (row && !t.closest('a')) location.hash = row.getAttribute('data-href');
      return;
    }
    var L = st.draft.load;
    switch (act) {
      case 'pop-close': closePop(true); break;
      case 'search': doSearch(); break;
      case 'load-tab': L.mode = a.getAttribute('data-mode'); save(); renderBar('#lt-' + L.mode); break;
      case 'load-confirm': save(); closePop(true); break;
      case 'pkg': L.lcl.pkg = a.getAttribute('data-v'); save(); refreshLoadPanel(); break;
      case 'lcl-calc': L.lcl.calc = a.getAttribute('data-v'); save(); refreshLoadPanel(); break;
      case 'fcl-type': L.fcl.ctype = a.getAttribute('data-type'); save(); $$('[data-testid=fcl-type]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === a)); }); refreshLoadSummary(); break;
      case 'fcl-ow': L.fcl.overweight = !L.fcl.overweight; a.setAttribute('aria-checked', String(L.fcl.overweight)); save(); refreshLoadSummary(); break;
      case 'inland-ton': L.inland.ton = a.getAttribute('data-ton'); save(); $$('[data-testid=inland-ton]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === a)); }); refreshLoadSummary(); break;
      case 'add-line':
        if (L.mode === 'fcl') { var fc = L.fcl; fc.lines = fc.lines || []; fc.lines.push({ qty: +fc.qty || 1, ctype: fc.ctype, overweight: !!fc.overweight }); fc.qty = 1; fc.overweight = false; save(); refreshLoadPanel('fQty'); break; }
        var c = L.lcl, tt = O.lclTotals({ calc: c.calc, qty: c.qty, l: c.l, w: c.w, h: c.h, kg: c.kg, totalCbm: c.totalCbm, totalKg: c.totalKg, lines: [] });
        c.lines.push({ qty: tt.qty, cbm: tt.cbm, kg: tt.kg, label: (c.calc === 'total' ? '총량 ' : (c.pkg === 'pallet' ? '팔레트 ' : '박스 ')) + tt.qty + '개 · ' + O.fmtCbm(tt.cbm) + ' CBM · ' + O.fmtKg(tt.kg) + ' kg' });
        c.l = c.w = c.h = c.kg = c.totalCbm = c.totalKg = ''; c.qty = 1; save(); refreshLoadPanel('uQty'); break;
      case 'del-line': (L.mode === 'fcl' ? L.fcl.lines : L.lcl.lines).splice(+a.getAttribute('data-i'), 1); save(); refreshLoadPanel(); break;
      case 'pk-sample': startPacking(); break;
      case 'pk-upload': var fi = $('#pkFile'); if (fi) fi.click(); break;
      case 'pk-review':
        aiWork = { file: L.lcl.packing.file, rows: L.lcl.packing.rows.map(function (r, i) { var o = JSON.parse(JSON.stringify(r)); o.conf = (L.lcl.packing.read && L.lcl.packing.read[i] || {}).conf; return o; }), orig: L.lcl.packing.read, fixed: {}, showSrc: false };
        aiWork.rows.forEach(function (r, i) { Object.keys(r.conf || {}).forEach(function (k) { if (k !== 'all' && r.conf[k] < 80) aiWork.fixed[i + '-' + k] = true; }); });
        openAi(); break;
      case 'pk-clear': L.lcl.packing = null; save(); refreshLoadPanel(); renderBar(); break;
      case 'ai-src': aiWork.showSrc = !aiWork.showSrc; a.setAttribute('aria-pressed', String(aiWork.showSrc)); var sp = $('#aiSplit');
        sp.classList.toggle('with-src', aiWork.showSrc); var ex = sp.querySelector('.ai-src'); if (ex) ex.remove(); else sp.insertAdjacentHTML('afterbegin', srcHtml()); break;
      case 'ai-apply': applyAi(); break;
      case 'ai-reupload': aiModal && aiModal.close(true); startPacking(aiWork && aiWork.file); break;
      case 'goods-safe': a.setAttribute('aria-checked', String(a.getAttribute('aria-checked') !== 'true')); break;
      case 'goods-confirm':
        var p = $('#sbar .pop'); st.draft.goods = { name: $('#gName', p).value.trim(), value: $('#gVal', p).value.replace(/[^\d.]/g, ''), hs: $('#gHs', p).value.trim(), safe: $('[data-act=goods-safe]', p).getAttribute('aria-checked') === 'true' };
        save(); closePop(true); break;
      case 'recent': openRecent(); break;
      case 'bd':
        var open = a.getAttribute('aria-expanded') !== 'true'; a.setAttribute('aria-expanded', String(open));
        document.getElementById(a.getAttribute('aria-controls')).hidden = !open;
        a.querySelector('.fi').className = 'fi ' + (open ? 'fi-down' : 'fi-down'); a.querySelector('.fi').style.transform = open ? 'rotate(180deg)' : ''; break;
      case 'email': openEmail(lastQuote(), +a.getAttribute('data-i')); break;
      case 'detail-email': var q0 = findQ(a); openEmail(q0, 0); break;
      case 'qtab': quotesTab = a.getAttribute('data-v'); render(true); break;
      case 'preview': previewQuote(findQ(a)); break;
      case 'resend': var q1 = findQ(a); O.sendQuoteMail(st, q1, q1.chosen, st.account.email, '재발송'); save(); render(true); U.toast('견적서를 다시 보냈습니다 · ' + st.account.email); break;
      case 'book':
        var q2 = findQ(a);
        U.confirm({ title: '이 견적으로 의뢰할까요?', body: q2.id + ' · ' + q2.options[q2.chosen].name + ' ' + O.won(q2.options[q2.chosen].total) + ' (부가세 별도)로 운송을 의뢰합니다. 담당 직원이 확인 후 연락드립니다.', ok: '의뢰하기',
          onOk: function () { q2.status = '의뢰 접수'; var rq = st.requests.filter(function (r) { return r.id === q2.reqId; })[0]; if (rq) rq.status = '의뢰 확정'; save(); render(true); U.toast('의뢰를 접수했습니다 · ' + q2.id); } });
        break;
      case 'research':
        var q3 = findQ(a); st.draft = { origin: q3.origin, dest: q3.dest, goods: q3.goods ? { name: q3.goods, value: '', hs: '', safe: true } : null, load: null }; ensureLoad();
        var Lr = st.draft.load; Lr.mode = q3.load.mode; var src = q3.load; Object.keys(Lr[Lr.mode]).forEach(function (k) { if (src[k] !== undefined) Lr[Lr.mode][k] = src[k]; });
        save(); location.hash = '#/'; break;
      case 'dispatch-new': openDispatchForm(); break;
      case 'dispatch-cancel':
        var d = st.dispatches.filter(function (x) { return x.id === a.getAttribute('data-id'); })[0];
        U.confirm({ title: '배차 의뢰를 취소할까요?', body: d.id + ' · ' + O.pname(d.from) + ' → ' + O.pname(d.to) + ' 의뢰를 취소합니다. 취소한 의뢰는 되돌릴 수 없습니다.', ok: '의뢰 취소', cancel: '닫기', danger: true,
          onOk: function () { d.status = '취소'; save(); render(true); U.toast('배차 의뢰를 취소했습니다 · ' + d.id); } });
        break;
      case 'email-add':
        var v = $('#aNewMail').value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { $('#aNewMail').setAttribute('aria-invalid', 'true'); $('#aMailErr').textContent = '이메일 주소 형식이 맞지 않습니다'; return; }
        if (st.account.emails.indexOf(v) < 0) st.account.emails.push(v); collectAccount(); save(); render(true); break;
      case 'email-del': collectAccount(); st.account.emails.splice(+a.getAttribute('data-i'), 1); save(); render(true); break;
      case 'account-save': collectAccount(); save(); render(true); U.toast('회사·계정 정보를 저장했습니다'); break;
      case 'logout': st.loggedIn = false; st.draft = { origin: '', dest: '', load: null, goods: null }; save(); while (U.stackSize()) U.closeTop(); location.hash = '#/login'; break;
      case 'new-quote': st.draft = { origin: '', dest: '', load: null, goods: null }; barErr = {}; barMsg = null; save(); while (U.stackSize()) U.closeTop(); if (route() === '/') render(); else location.hash = '#/'; break;
      case 'mmenu': openMobileMenu(); break;
      case 'pol-jump': var tg = document.getElementById(a.getAttribute('data-to')); if (tg) { tg.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); tg.focus({ preventScroll: true }); } break;
    }
  });
  function findQ(a) { var id = a.getAttribute('data-id'); return st.quotes.filter(function (q) { return q.id === id; })[0]; }
  function collectAccount() {
    var a = st.account, g = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : null; };
    ['aCo:company', 'aBiz:bizNo', 'aName:name', 'aTitle:title', 'aPhone:phone', 'aAddr:address'].forEach(function (p) { var s = p.split(':'), v = g(s[0]); if (v) a[s[1]] = v; });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && pop && !U.stackSize()) { closePop(true); return; }
    if (e.key === 'Enter' && e.target.matches && e.target.matches('tr[data-href]')) location.hash = e.target.getAttribute('data-href');
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.getAttribute && e.target.getAttribute('role') === 'tab') {
      var tabs = $$('[role=tab]', e.target.parentNode), i = tabs.indexOf(e.target), n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; n.focus(); n.click();
    }
  });
  document.addEventListener('input', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-f');
    if (e.target.id === 'placeQ') { placeFilter = e.target.value; $('#placeList').innerHTML = placeListHtml(); return; }
    if (!f || !st.draft.load) return;
    var p = f.split('.'); st.draft.load[p[0]][p[1]] = e.target.value; save(); refreshLoadSummary();
  });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'pType') {
      var c = st.draft.load.lcl; c.ptype = e.target.value;
      if (c.ptype === 't11') { c.l = 110; c.w = 110; } if (c.ptype === 't12') { c.l = 120; c.w = 100; }
      save(); refreshLoadPanel('pType'); return;
    }
    if (e.target.id === 'pkFile' && e.target.files && e.target.files[0]) startPacking(e.target.files[0].name);
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'loginForm') return;
    e.preventDefault();
    var em = $('#lEmail').value.trim(), pw = $('#lPw').value;
    if (!em || !pw) { $('#lErr').textContent = '이메일과 비밀번호를 입력해 주세요'; return; }
    st.loggedIn = true; save(); location.hash = '#/'; U.toast(st.account.name + ' ' + st.account.title + '님, 다시 오신 것을 환영합니다');
  });
  addEventListener('resize', placePop);

  function openRecent() {
    var m = U.openModal('<div class="modal" data-testid="recent-sheet"><div class="modal-hd"><h2>최근 검색</h2><button type="button" class="icon-btn" data-close aria-label="닫기"><i class="fi fi-x" aria-hidden="true"></i></button></div><div class="modal-bd">' +
      st.recent.map(function (r, i) { return '<button type="button" class="popt" data-ri="' + i + '"><i class="fi fi-clock" aria-hidden="true"></i><span><span class="t">' + esc(O.pname(r.origin)) + ' → ' + esc(O.pname(r.dest)) + '</span></span></button>'; }).join('') + '</div></div>');
    m.el.addEventListener('click', function (e) { var b = e.target.closest('[data-ri]'); if (!b) return; var r = st.recent[+b.getAttribute('data-ri')]; st.draft.origin = r.origin; st.draft.dest = r.dest; save(); m.close(true); renderBar(); openPop('load'); });
  }
  function openMobileMenu() {
    var links = [['#/', '견적 요청', 'fi-search'], ['#/quotes', '내 견적', 'fi-doc'], ['#/dispatch', '배차 의뢰', 'fi-truck'], ['#/tracking', '화물 추적', 'fi-ship'], ['#/account', '회사·계정 정보', 'fi-user']];
    var cur = '/' + (route().split('/')[1] || '');
    var m = U.openModal('<div class="mnav" data-testid="mobile-menu"><div style="display:flex;justify-content:space-between;align-items:center;min-height:52px"><h2 style="font-size:16px;color:var(--c-title)">' + esc($('#acctName').textContent) + '</h2><button type="button" class="icon-btn" data-close aria-label="메뉴 닫기"><i class="fi fi-x" aria-hidden="true"></i></button></div>' +
      links.map(function (l) { return '<a href="' + l[0] + '"' + ((cur === l[0].slice(1) || (l[0] === '#/' && (cur === '/' || cur === '/quote'))) ? ' aria-current="page"' : '') + '><i class="fi ' + l[2] + '" aria-hidden="true"></i>' + l[1] + '</a>'; }).join('') +
      '<button type="button" class="mi" data-act="logout"><i class="fi fi-logout" aria-hidden="true"></i>로그아웃</button></div>', { drawer: true });
    m.el.addEventListener('click', function (e) { if (e.target.closest('a')) m.close(true); });
  }
  if (window.DemoKit && DemoKit.reset) DemoKit.reset({ onReset: function () { localStorage.removeItem(O.KEY); location.hash = '#/'; location.reload(); } });
  render(); lastRoute = route();
})();
