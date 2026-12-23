/* 조립PC 견적 — 검색 결과 화면 배치를 빌림: 회색 머리 띠(제목·추천 구성 알약) → 가로 요약 띠(합계·소비전력·호환성·담기)
   → 왼쪽 패널 320 부품 종류 목록(390에서는 가로 스크롤 한 줄) + 가운데 후보 카드 + 그 아래 현재 견적 표.
   후보 카드는 같은 사진을 되풀이하지 않도록 사진은 종류 머리에 한 번만 두고 카드에는 핵심 사양을 크게 쓴다.
   390에서는 요약 띠가 화면 밖일 때 하단 고정 바(합계 + 장바구니 담기)를 둔다. */
(function () {
  'use strict';
  var CNC = window.CNC, esc = CNC.esc, icon = CNC.icon;
  CNC.screens.builder = function (x) {
    var d = x.d, c = x.c, B = x.B, open = d.open || 'cpu';
    var step = B.steps.filter(function (s) { return s.key === open; })[0];
    var chosen = 7 - c.missing.length;
    var head = '<section class="cat-hero bd-hero"><div class="wrap" style="grid-template-columns:minmax(0,1fr);padding-bottom:24px"><div>' + CNC.crumbs([['홈', '#/'], ['조립PC 견적']]) +
      '<h1>조립PC 견적</h1><p>부품을 고르면 합계와 예상 소비전력, 소켓·메모리·파워 호환성을 바로 확인합니다. 추천 구성에서 시작해 부품을 바꿔 보세요.</p>' +
      '<div class="chip-row" role="group" aria-label="추천 구성">' + B.presets.map(function (p) { var on = d.preset === p.key; return '<button class="chip" type="button" data-action="bd-preset" data-p="' + p.key + '" aria-pressed="' + on + '"><span class="btn-face">' + p.name + '</span></button>'; }).join('') + '</div></div></div></section>';
    var bar = '<div class="panel bd-bar" style="border:0" aria-label="견적 요약" data-role="buy-zone">' +
      '<div class="bd-num"><span class="muted">합계</span><b class="num nowrap" style="color:var(--c-price)">' + CNC.won(c.total) + '</b></div>' +
      '<div class="bd-num"><span class="muted">예상 소비전력</span><b class="num nowrap">' + c.watt + 'W</b><span class="muted num nowrap">권장 파워 ' + c.need + 'W</span></div>' +
      '<div class="bd-num"><span class="muted">고른 부품</span><b class="num">' + chosen + '/7</b></div>' +
      '<div>' + CNC.bdCheckHtml(c) + '</div><div class="inline bd-acts">' + CNC.bdButtons(c) + '</div></div>';
    var side = '<aside class="filters bd-types" data-role="filter-panel" aria-label="부품 종류"><h2 class="f-title">부품 종류</h2><div class="bd-type-list">' + B.steps.map(function (s, i) {
      var sel = CNC.bdPart(s.key, d.pick[s.key]); var bad = c.warns.some(function (w) { return w.k === s.key; });
      var state = bad ? '<span class="bd-st bad">' + icon('triangle-warning') + '맞지 않음</span>' : sel ? '<span class="bd-st ok">' + icon('check') + '선택</span>' : '<span class="bd-st">미선택</span>';
      return '<div class="facet" id="bd-' + s.key + '"><button type="button" class="bd-type" data-action="bd-open" data-k="' + s.key + '" aria-current="' + (open === s.key) + '"><span class="bd-type-t"><span class="lb"><span class="num">' + (i + 1) + '</span>' + s.label + '</span>' + state + '</span><span class="nm">' + (sel ? esc(sel.name) : '고르지 않음') + '</span></button></div>';
    }).join('') + '</div></aside>';
    var photo = (B.parts[open].filter(function (p) { return p.img; })[0] || {}).img;
    var grid = '<div class="results"><div class="bd-kind">' + (photo ? '<span class="ph"><img src="assets/img/' + photo + '.webp" alt=""></span>' : '<span class="ph">' + icon(step.icon) + '</span>') +
      '<div><h2 class="h">' + step.label + ' 고르기 <b class="num">' + B.parts[open].length + '개</b></h2><p class="muted">' + ({ cpu: '소켓(AX5·LX17)이 메인보드와 같아야 합니다.', board: 'CPU 소켓과 메모리 규격(DDR4·DDR5)을 확인하세요.', ram: '메인보드가 지원하는 규격만 쓸 수 있습니다.', gpu: '그래픽카드 소비전력에 따라 권장 파워가 바뀝니다.', ssd: 'M.2 NVMe 슬롯에 꽂는 SSD입니다.', psu: '정격 출력이 권장 파워 이상이어야 합니다.', 'case': '그래픽카드 길이가 케이스 허용 길이 안이어야 합니다.' }[open] || '') + '</p></div></div>' +
      '<div class="bd-cands">' + B.parts[open].map(function (p) {
        var on = d.pick[open] === p.id, sp = String(p.spec).split(' · ');
        return '<article class="bd-cand' + (on ? ' on' : '') + '"><span class="key">' + esc(sp[0]) + '</span><b class="nm">' + esc(p.name) + '</b><p class="muted sp">' + esc(sp.slice(1).join(' · ')) + '</p><div class="bottom"><span class="price">' + CNC.wonHtml(p.price) + '</span>' +
          (on ? '<span class="ord-status st-ship">선택됨</span>' : CNC.btn('선택', { action: 'bd-pick', attrs: ' data-k="' + open + '" data-id="' + p.id + '" data-next="1" aria-label="' + esc(p.name) + ' 선택"' })) + '</div></article>';
      }).join('') + '</div>' +
      '<section class="panel bd-table" style="border:0" aria-labelledby="bd-tt"><h2 id="bd-tt">현재 견적</h2><table class="tbl"><tbody>' + c.list.map(function (x) {
        return '<tr' + (x.step.key === open ? ' class="cur"' : '') + '><th scope="row">' + x.step.label + '</th><td>' + (x.part ? esc(x.part.name) : '<span class="muted">고르지 않음</span>') + '</td><td class="r num">' + (x.part ? CNC.won(x.part.price) : '–') + '</td></tr>';
      }).join('') + '<tr class="sum"><th scope="row">합계</th><td>조립·검수 포함</td><td class="r num">' + CNC.won(c.total) + '</td></tr></tbody></table></section></div>';
    return head + '<section class="listing" style="padding-top:24px"><div class="wrap">' + bar + '<div style="height:16px"></div>' + CNC.bdWarnBox(c) + '<div class="listing-grid bd-b">' + side + grid + '</div></div></section>' +
      '<div class="sticky-buy bd-sticky"><span class="p-wrap"><span class="l">합계 · 부품 ' + chosen + '/7</span><span class="p">' + CNC.won(c.total) + '</span></span>' + CNC.btn('장바구니 담기', { cls: 'btn-primary', action: 'bd-cart', attrs: c.ok ? '' : ' disabled' }) + '</div>';
  };
})();
