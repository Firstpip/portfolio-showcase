/* 소개서 조립: 표지 → 브랜드 소개 → 구분지 → 작품별 2쪽 → 뒷표지 (A4 가로). 크기는 쪽 너비(cqw)에 맞춘다. */
(function () {
  'use strict';
  var MY = window.MY, e = MY.esc;
  MY.brochure = function (lang, titles, opt) {
    opt = opt || {}; var en = lang === 'en', T = function (a, b) { return en ? b : a; }, n = 0, total = 4 + titles.length * 2, b = MY.s.brochures[titles.length === 1 ? titles[0].id : 'all'] || { ver: 1, at: Date.now() };
    var pg = function (cls, body, tid) { n++; return '<section class="bp" data-page="' + n + '"' + (tid ? ' data-title="' + tid + '"' : '') + ' aria-label="' + n + ' / ' + total + '"><div class="in0 ' + cls + '">' + body + '</div>' + (/(bk|div|cv0)/.test(cls) ? '' : '<footer><span>MOONYARD RIGHTS</span><span>' + n + '</span></footer>') + '</section>'; };
    var one = titles.length === 1, out = '';
    out += pg('cv0', '<p class="bm">MOONYARD</p><h2>' + (one ? e(MY.tname(titles[0], lang)) : T('판권 소개서', 'Rights Guide')) + '</h2><p class="bs">' + T('해외 판권 소개서', 'International rights') + ' · ' + T(titles.length + '편', titles.length + (one ? ' title' : ' titles')) + '</p><p class="bv">' + T('제' + b.ver + '판 · ', 'Version ' + b.ver + ' · ') + MY.fmtD(b.at, null, lang) + '</p>' + (one ? MY.cover(titles[0], lang) : '<div class="b3">' + titles.slice(0, 3).map(function (t) { return MY.cover(t, lang); }).join('') + '</div>'));
    out += pg('br', '<img src="assets/img/brand-manuscript.webp" alt=""><div><h3>' + T('문야드는 웹소설의<br>해외 판권을 맡습니다', 'Moonyard represents<br>Korean web novels abroad') + '</h3><p>' + T('작품마다 담당자가 한 명씩 있습니다. 원고를 처음부터 끝까지 읽은 사람이 계약과 번역 검수, 출간 뒤의 일까지 함께합니다.', 'Every title has one person behind it: someone who has read it from first episode to last, and who stays with you through contract, translation and publication.') + '</p><dl><dt>' + T('판권 문의', 'Rights enquiries') + '</dt><dd>rights@moonyard.example</dd><dt>' + T('다루는 권리', 'Rights handled') + '</dt><dd>' + T('전자책 · 종이책 · 오디오북 · 웹툰 · 영상', 'E-book, print, audio, webtoon, screen') + '</dd></dl></div>');
    out += pg('div', '<h3>' + T('작품', 'Titles') + '</h3><ol>' + titles.map(function (t, i) { return '<li><span>' + e(MY.tname(t, lang)) + '</span><i>' + e(MY.authors(t, lang).join(', ')) + '</i><b>' + (4 + i * 2) + '</b></li>'; }).join('') + '</ol>' + '');
    titles.forEach(function (t) {
      var row = function (k, v, f) { return v ? '<div><dt>' + k + '</dt><dd' + (f ? ' data-field="' + f + '"' : '') + '>' + v + '</dd></div>' : ''; };
      var au = t.works.length ? t.works.map(function (w) { return w.author; }) : t.authors, k = en ? 'en' : 'ko', K = en ? 'En' : 'Ko';
      out += pg('t1', MY.cover(t, lang) + '<div class="bx"><p class="bk0">' + e(MY.sub(t.genre)[k]) + ' · ' + MY.LINES[t.line][en ? 1 : 0] + '</p><h3>' + e(MY.tname(t, lang)) + '</h3><p class="bl" data-field="logline">' + e(t['logline' + K]) + '</p><dl>' +
        row(T('작가', au.length > 1 ? 'Authors' : 'Author'), e(MY.authors(t, lang).join(', '))) + row(T('출간', 'Published'), t.year + ' · ' + MY.STATUS[t.status][en ? 1 : 0], 'status') + row(T('분량', 'Length'), MY.eps(t, lang), 'episodes') +
        row(T('에이전시', 'Agency'), MY.AGENCIES[t.agency][en ? 1 : 0]) + t.extras.map(function (x) { return row(e(x['label' + K] || x.labelKo), e(x['value' + K])); }).join('') + '</dl></div>', t.id);
      var sec = function (h, x) { return x ? '<h4>' + h + '</h4>' + x : ''; }, wide = /w0[1-5]/.test(t.id);
      out += pg('t2', '<div class="bw" style="background:' + (t.heroColor || t.color) + (t.id === 'w01' ? ';--bp:50% 38%' : '') + '">' + (wide ? '<img src="assets/img/wide-' + t.id + '.webp" alt="">' : MY.cover(t, lang)) + '</div><div class="bt" data-fit="' + t.id + '"><div>' + sec(T('줄거리', 'Synopsis'), '<p data-field="synopsis">' + e(t['synopsis' + K]) + '</p>') +
        (t.works.length ? sec(T('수록작', 'Stories'), '<ul>' + t.works.map(function (w) { return '<li><b>' + e(w[k]) + '</b> ' + e(w.author[k]) + '</li>'; }).join('') + '</ul>') : sec(T('작가 소개', 'About the author'), '<p>' + e(au.map(function (a) { return a['bio' + K]; }).join(' ')) + '</p>')) + '</div><div>' +
        sec(T('수상', 'Awards'), t.awards.map(function (a) { return '<p>' + a.year + ' ' + e(a[k]) + '</p>'; }).join('')) + sec(T('영상·웹툰화', 'Adaptations'), t.deals.map(function (a) { return '<p>' + e(a[k]) + '</p>'; }).join('')) +
        sec(T('수출', 'Territories sold'), t.exports.map(function (a) { return '<p>' + MY.COUNTRIES[a.cc][en ? 1 : 0] + ' ' + a.year + '</p>'; }).join('')) + sec(T('현지 반응', 'In the market'), t.refs.map(function (a) { return '<p>' + e(a[k]) + '</p>'; }).join('')) +
        sec(T('협의할 수 있는 지역', 'Available'), '<p>' + MY.RIGHTS.filter(function (c) { return !t.exports.some(function (x) { return x.cc === c; }); }).map(function (c) { return MY.COUNTRIES[c][en ? 1 : 0]; }).join(', ') + T(' 외', ' and other territories') + '</p>') + '</div></div>', t.id);
    });
    out += pg('bk', '<p class="bm">MOONYARD</p><h3>' + T('원고를 읽어 보시겠어요?', 'Ready to read the manuscript?') + '</h3><p>' + T('샘플 원고와 미팅은 판권 사이트에서 신청하실 수 있습니다.', 'Request a sample manuscript or book a meeting on our rights site.') + '</p><p class="bv">rights@moonyard.example</p>');
    return '<div class="brochure" data-output="brochure-' + lang + '" lang="' + lang + '">' + out + '</div>';
  };
  // 작품 둘째 쪽의 글이 쪽 높이를 넘는지 실제 높이로 잰다
  MY.measureFit = function (root) { return [].map.call(root.querySelectorAll('.bt'), function (b) { var top = b.getBoundingClientRect().top, use = [].reduce.call(b.querySelectorAll('p,li'), function (m, c) { return Math.max(m, c.getBoundingClientRect().bottom - top); }, 0), p = Math.round(use / b.clientHeight * 100); return { id: b.dataset.fit, page: +b.closest('.bp').dataset.page, over: p > 100, pct: p }; }); };
})();
