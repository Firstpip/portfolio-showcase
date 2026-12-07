/* r3: 검수 앱 휴대폰 틀 맞춤(폭 ≥600에서만). 틀(앱 화면 + 테두리 12×2)이 창 높이 − 위아래 16px 안에 들어가게 한다.
   틀 높이(테두리 포함) = min(932, 창 높이 − 32), 즉 앱 화면 높이 = min(908, 창 높이 − 56). 그 값이 640 밑이면 앱 화면은 430×640으로 두고 틀 전체를 zoom으로 줄인다. */
(function (W) {
  'use strict';
  var GAP = 16, BORDER = 12, MAX_H = 908, MIN_H = 640;
  function fit() {
    var de = document.documentElement, st = de.style;
    if (W.innerWidth < 600) { st.removeProperty('--frame-zoom'); st.removeProperty('--frame-screen-h'); st.removeProperty('--frame-mt'); de.removeAttribute('data-frame-zoom'); return; }
    var avail = W.innerHeight - GAP * 2, screenH = Math.min(MAX_H, avail - BORDER * 2), zoom = 1;
    if (screenH < MIN_H) { zoom = avail / (MIN_H + BORDER * 2); screenH = MIN_H; }
    zoom = Math.floor(zoom * 10000) / 10000;
    var outer = (screenH + BORDER * 2) * zoom, mt = Math.max(GAP, (W.innerHeight - outer) / 2);
    st.setProperty('--frame-zoom', String(zoom));
    st.setProperty('--frame-screen-h', screenH + 'px');
    st.setProperty('--frame-mt', (Math.floor(mt / zoom * 100) / 100) + 'px');   // zoom이 body 자신의 여백에도 곱해지므로 미리 나눈다
    de.setAttribute('data-frame-zoom', String(zoom));
  }
  fit();
  W.addEventListener('resize', fit);
})(window);
