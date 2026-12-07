/* 이미지 자리 대체 그림(자체 제작 인라인 SVG, 글자 없음). AI 이미지 생성(assets-plan.md) 한도 초과로 미생성 —
   같은 파일명 webp를 만들면 data-img 자리에 교체할 수 있다. */
(function (root) {
  'use strict';
  function wrap(name, label, inner, cls) {
    return '<div class="art ' + (cls || '') + '" data-img="' + name + '" role="img" aria-label="' + label + '">' + inner + '</div>';
  }
  // 1 hero-sea — 위에서 본 짙은 남색 바다 + 오른쪽에 작은 컨테이너선과 물보라
  function heroSea() {
    var waves = '';
    for (var i = 0; i < 9; i++) {
      var y = 20 + i * 24, o = (0.05 + (i % 3) * 0.025).toFixed(3);
      waves += '<path d="M-20 ' + y + ' C 160 ' + (y - 10) + ', 320 ' + (y + 12) + ', 520 ' + (y + 2) + ' S 900 ' + (y - 12) + ', 1100 ' + (y + 4) + ' S 1380 ' + (y + 10) + ', 1480 ' + (y - 2) + '" stroke="#0B2F66" stroke-opacity="' + (o * 2.2).toFixed(3) + '" stroke-width="' + (1 + (i % 2)) + '" fill="none"/>';
    }
    var sea = '<svg class="art-fill" viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><radialGradient id="hsGlare" cx="0.86" cy="0.05" r="0.55"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".9"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="hsBase" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C9D8EE"/><stop offset=".6" stop-color="#DCE7F6"/><stop offset="1" stop-color="#F2F7FD"/></linearGradient></defs>' +
      '<rect width="1440" height="220" fill="url(#hsBase)"/>' + waves + '<rect width="1440" height="220" fill="url(#hsGlare)"/></svg>';
    var ship = '<svg class="art-ship" viewBox="0 0 220 90" aria-hidden="true">' +
      '<path d="M0 46 L120 30 L120 62 Z" fill="#fff" fill-opacity=".10"/><path d="M10 46 L118 36 L118 56 Z" fill="#fff" fill-opacity=".08"/>' +
      '<path d="M118 32 H196 Q214 46 196 60 H118 Z" fill="#1F2D44"/>' +
      '<g fill-opacity=".95"><rect x="124" y="36" width="12" height="8" fill="#C8553D"/><rect x="124" y="46" width="12" height="8" fill="#2F6E9E"/><rect x="138" y="36" width="12" height="8" fill="#E0A030"/>' +
      '<rect x="138" y="46" width="12" height="8" fill="#3F8F6B"/><rect x="152" y="36" width="12" height="8" fill="#2F6E9E"/><rect x="152" y="46" width="12" height="8" fill="#C8553D"/>' +
      '<rect x="166" y="36" width="12" height="8" fill="#8B98A8"/><rect x="166" y="46" width="12" height="8" fill="#E0A030"/></g>' +
      '<rect x="182" y="38" width="9" height="14" rx="2" fill="#fff"/></svg>';
    return sea + ship;
  }
  // 2 footer-wave — 흰 바탕 위 옅은 하늘색 물결이 겹겹이
  function footerWave() {
    return '<svg class="art-fill" viewBox="0 0 1440 240" preserveAspectRatio="none" aria-hidden="true"><defs>' +
      '<linearGradient id="fwFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="fwSide" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".12" stop-color="#fff" stop-opacity="0"/><stop offset=".88" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".6"/></linearGradient></defs>' +
      '<path d="M0 70 C 200 30, 380 40, 560 62 S 900 20, 1100 40 S 1340 30, 1440 10 V240 H0Z" fill="#EEF6FD"/>' +
      '<path d="M0 104 C 180 70, 420 92, 640 98 S 1000 60, 1200 84 S 1380 70, 1440 60 V240 H0Z" fill="#DDEEFB"/>' +
      '<path d="M0 150 C 240 116, 470 140, 700 136 S 1080 110, 1260 128 S 1400 132, 1440 118 V240 H0Z" fill="#CBE5F8"/>' +
      '<path d="M0 190 C 260 170, 520 184, 760 178 S 1160 164, 1440 176 V240 H0Z" fill="#E4F1FC"/>' +
      '<rect width="1440" height="240" fill="url(#fwFade)"/><rect width="1440" height="240" fill="url(#fwSide)"/></svg>';
  }
  // 3 login-port — 해 질 녘 컨테이너 터미널, 크레인, 태블릿을 든 담당자의 뒷모습
  function loginPort() {
    var stacks = '', cols = ['#C8553D', '#2F6E9E', '#E0A030', '#3F8F6B', '#8B98A8', '#5B6E8C'];
    for (var x = 0; x < 9; x++) for (var y = 0; y < 3 + (x % 3); y++) {
      stacks += '<rect x="' + (20 + x * 78) + '" y="' + (600 - y * 34) + '" width="74" height="31" fill="' + cols[(x * 2 + y) % 6] + '" fill-opacity=".85"/>' +
        '<path d="M' + (28 + x * 78) + ' ' + (604 - y * 34) + ' v23 M' + (40 + x * 78) + ' ' + (604 - y * 34) + ' v23 M' + (52 + x * 78) + ' ' + (604 - y * 34) + ' v23 M' + (64 + x * 78) + ' ' + (604 - y * 34) + ' v23 M' + (76 + x * 78) + ' ' + (604 - y * 34) + ' v23" stroke="#000" stroke-opacity=".12"/>';
    }
    function crane(x, h) {
      return '<g fill="none" stroke="#0B1F3F" stroke-width="7"><path d="M' + x + ' 640 V' + (640 - h) + ' M' + (x + 90) + ' 640 V' + (640 - h) + ' M' + (x - 70) + ' ' + (640 - h) + ' H' + (x + 230) + ' M' + x + ' ' + (640 - h + 60) + ' L' + (x + 90) + ' ' + (640 - h) + '"/></g>' +
        '<rect x="' + (x + 120) + '" y="' + (640 - h + 4) + '" width="26" height="18" fill="#0B1F3F"/><path d="M' + (x + 133) + ' ' + (640 - h + 22) + ' V' + (640 - h + 120) + '" stroke="#0B1F3F" stroke-width="2"/>';
    }
    return '<svg class="art-fill" viewBox="0 0 720 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' +
      '<linearGradient id="lpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A2552"/><stop offset=".55" stop-color="#1E5C93"/><stop offset=".78" stop-color="#4FA3C7"/><stop offset="1" stop-color="#9BD3E3"/></linearGradient>' +
      '<linearGradient id="lpGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#21324D"/><stop offset="1" stop-color="#0E1A2E"/></linearGradient></defs>' +
      '<rect width="720" height="900" fill="url(#lpSky)"/><circle cx="600" cy="150" r="44" fill="#FFE3B0" fill-opacity=".3"/>' +
      crane(80, 420) + crane(420, 470) + stacks +
      '<rect y="640" width="720" height="260" fill="url(#lpGround)"/>' +
      '<path d="M0 700 H720" stroke="#4FA3C7" stroke-opacity=".25" stroke-width="2"/>' +
      '<g transform="translate(300 560)"><path d="M10 340 C 4 250, 20 190, 60 170 L120 170 C 160 190, 176 250, 170 340 Z" fill="#14294A"/>' +
      '<rect x="42" y="168" width="96" height="70" rx="14" fill="#1C3A66"/><circle cx="90" cy="130" r="38" fill="#0D1B30"/><path d="M58 112 C 70 82, 116 82, 124 116 C 110 104, 76 100, 58 112 Z" fill="#06111F"/>' +
      '<rect x="128" y="200" width="56" height="40" rx="4" transform="rotate(-18 128 200)" fill="#7FD0F0" fill-opacity=".9"/></g></svg>';
  }
  // 4 dispatch-truck — 아침 도로 위 흰 윙바디 화물차(글자·번호판 없음)
  function dispatchTruck() {
    return '<svg class="art-fill" viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' +
      '<linearGradient id="dtSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFE8F7"/><stop offset="1" stop-color="#F3FAFE"/></linearGradient></defs>' +
      '<rect width="300" height="200" fill="url(#dtSky)"/><path d="M0 120 L60 104 L120 112 L190 96 L250 108 L300 100 V140 H0Z" fill="#B8D7E9"/>' +
      '<rect x="0" y="138" width="300" height="62" fill="#5E6B7A"/><path d="M0 170 H40 M70 170 H120 M150 170 H200 M230 170 H280" stroke="#fff" stroke-width="3"/>' +
      '<g><rect x="58" y="78" width="140" height="66" rx="3" fill="#FBFCFD" stroke="#C9D3DC"/><path d="M58 92 H198 M58 130 H198" stroke="#E1E7ED"/>' +
      '<path d="M198 96 H230 L248 118 V144 H198 Z" fill="#F4F7FA" stroke="#C9D3DC"/><path d="M204 100 H228 L241 117 H204 Z" fill="#7FB7DA"/>' +
      '<rect x="50" y="142" width="200" height="6" fill="#3C4652"/>' +
      '<g fill="#1F2630"><circle cx="86" cy="150" r="12"/><circle cx="114" cy="150" r="12"/><circle cx="226" cy="150" r="12"/></g>' +
      '<g fill="#AAB4BF"><circle cx="86" cy="150" r="5"/><circle cx="114" cy="150" r="5"/><circle cx="226" cy="150" r="5"/></g>' +
      '<rect x="244" y="126" width="6" height="6" fill="#F5C342"/></g></svg>';
  }
  // 5 tracking-vessel — 바다 위를 지나는 컨테이너선 측면
  function trackingVessel() {
    var box = '', c = ['#C8553D', '#2F6E9E', '#E0A030', '#3F8F6B', '#8B98A8', '#5B6E8C', '#2F6E9E', '#C8553D'];
    for (var x = 0; x < 16; x++) for (var y = 0; y < 3 - (x % 4 === 3 ? 1 : 0); y++) box += '<rect x="' + (470 + x * 28) + '" y="' + (128 - y * 15) + '" width="26" height="13" fill="' + c[(x + y * 3) % 8] + '"/>';
    return '<svg class="art-fill" viewBox="0 0 1200 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' +
      '<linearGradient id="tvSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6FB3DF"/><stop offset="1" stop-color="#D5ECF8"/></linearGradient>' +
      '<linearGradient id="tvSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B5A9A"/><stop offset="1" stop-color="#05387D"/></linearGradient></defs>' +
      '<rect width="1200" height="160" fill="url(#tvSky)"/><rect y="156" width="1200" height="84" fill="url(#tvSea)"/>' +
      box + '<rect x="900" y="86" width="34" height="56" fill="#F4F7FA"/><rect x="904" y="92" width="26" height="6" fill="#5E7FA3"/>' +
      '<path d="M440 142 H960 L940 178 H470 Z" fill="#23324A"/><path d="M440 142 H960 L956 150 H444 Z" fill="#C8553D"/>' +
      '<path d="M420 184 C 520 176, 840 176, 980 184" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none"/>' +
      '<path d="M0 200 C 200 192, 400 206, 600 198 S 1000 192, 1200 202" stroke="#fff" stroke-opacity=".15" stroke-width="2" fill="none"/></svg>';
  }
  // 6 packing-docs — 골판지 상자 위 표 선만 있는 서류와 태블릿
  function packingDocs() {
    return '<svg class="art-fill" viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<rect width="160" height="120" fill="#EAF4FB"/><rect y="88" width="160" height="32" fill="#C9B79C"/>' +
      '<rect x="16" y="48" width="58" height="44" fill="#C69A63"/><path d="M16 60 H74 M45 48 V60" stroke="#A77D48" stroke-width="2"/>' +
      '<rect x="66" y="58" width="56" height="34" fill="#D3A973"/><path d="M66 68 H122 M94 58 V68" stroke="#A77D48" stroke-width="2"/>' +
      '<g transform="rotate(-8 70 40)"><rect x="40" y="18" width="52" height="38" fill="#fff" stroke="#C6D2DC"/><path d="M46 26 H86 M46 32 H86 M46 38 H86 M46 44 H86 M60 22 V52 M72 22 V52" stroke="#B8C7D4" stroke-width="1"/></g>' +
      '<rect x="104" y="78" width="40" height="28" rx="3" fill="#23324A"/><rect x="107" y="81" width="34" height="22" rx="1" fill="#7FB7DA"/></svg>';
  }
  root.Art = {
    heroSea: function () { return wrap('hero-sea', '위에서 내려다본 짙은 바다와 컨테이너선', heroSea(), 'art-hero'); },
    footerWave: function () { return wrap('footer-wave', '옅은 하늘색 물결', footerWave(), 'art-wave'); },
    loginPort: function () { return wrap('login-port', '해 질 녘 컨테이너 터미널을 바라보는 물류 담당자', loginPort(), 'art-login'); },
    dispatchTruck: function () { return wrap('dispatch-truck', '도로를 달리는 흰색 5톤 윙바디 화물차', dispatchTruck(), 'art-truck'); },
    trackingVessel: function () { return wrap('tracking-vessel', '바다 위를 지나는 컨테이너선', trackingVessel(), 'art-vessel'); },
    packingDocs: function () { return wrap('packing-docs', '상자 위에 놓인 패킹리스트 서류와 태블릿', packingDocs(), 'art-docs'); }
  };
})(window);
