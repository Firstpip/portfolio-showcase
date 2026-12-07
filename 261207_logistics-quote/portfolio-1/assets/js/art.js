/* 이미지 자리 — assets-plan.md 목록대로 AI 생성한 webp(assets/img/<파일명>.webp)를 넣는다. */
(function (root) {
  'use strict';
  function img(name, label, cls, eager) {
    return '<div class="art ' + cls + '" data-img="' + name + '">' +
      '<img class="art-fill" src="assets/img/' + name + '.webp" alt="' + label + '"' + (eager ? '' : ' loading="lazy"') + ' decoding="async"></div>';
  }
  root.Art = {
    heroSea: function () { return img('hero-sea', '', 'art-hero', true); },
    footerWave: function () { return img('footer-wave', '', 'art-wave'); },
    loginPort: function () { return img('login-port', '해 질 녘 컨테이너 터미널을 바라보는 물류 담당자', 'art-login', true); },
    dispatchTruck: function () { return img('dispatch-truck', '도로를 달리는 흰색 5톤 윙바디 화물차', 'art-truck'); },
    trackingVessel: function () { return img('tracking-vessel', '바다 위를 지나는 컨테이너선', 'art-vessel'); },
    packingDocs: function () { return img('packing-docs', '상자 위에 놓인 패킹리스트 서류와 태블릿', 'art-docs'); }
  };
})(window);
