/* 휴대폰 틀 크기: 높이 = min(932, 창 높이 - 32). 앱 화면이 640보다 낮아지면 틀 전체를 같은 비율로 줄인다. */
(function () {
  function fit() {
    var h = Math.min(932, window.innerHeight - 32), k = 1;
    if (h - 20 < 640) { k = h / 660; h = 660; }
    var s = document.documentElement.style; s.setProperty('--fh', h + 'px'); s.setProperty('--fk', k); document.documentElement.classList.toggle('short', k < 1);
  }
  fit(); window.addEventListener('resize', fit);
})();
