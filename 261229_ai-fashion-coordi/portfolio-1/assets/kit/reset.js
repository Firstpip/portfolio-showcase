/* DemoKit.reset — 반복 시연용 초기화 버튼(오른쪽 아래에 떠 있음). 데모에 허용되는 유일한 시연 전용 UI. 의존성 없음, file:// 동작.
 *
 *   DemoKit.reset({
 *     onReset: function () { localStorage.removeItem('myDemo.v1'); location.hash = '#/'; location.reload(); },
 *     label: '초기화',                         // 버튼 글자
 *     confirm: '시연 데이터를 처음 상태로 되돌릴까요?',   // 비우면 확인 없이 바로 실행
 *     position: 'bottom-right'                 // 'bottom-right' | 'bottom-left'
 *   });
 *
 * 고정 위치라 제품 레이아웃을 밀지 않는다. 44px 이상, 키보드로 누를 수 있다. 인쇄할 때는 숨는다.
 * 제품에 아래 고정 바가 있으면 --kit-reset-bottom으로 띄우거나 position을 바꾼다.
 */
(function (root) {
  'use strict';
  var DemoKit = root.DemoKit = root.DemoKit || {};
  var CSS = '.kit-reset{position:fixed;z-index:9000;bottom:var(--kit-reset-bottom,max(16px,env(safe-area-inset-bottom)));right:16px;min-height:44px;min-width:44px;padding:0 16px;' +
    'border-radius:22px;border:1px solid rgba(0,0,0,.18);background:rgba(255,255,255,.92);color:#1b1f24;font:600 13px/1 "DemoKit Sans KR",system-ui,sans-serif;cursor:pointer;' +
    'box-shadow:0 2px 10px rgba(0,0,0,.12)}.kit-reset[data-pos="bottom-left"]{right:auto;left:16px}.kit-reset:focus-visible{outline:3px solid #1b1f24;outline-offset:2px}' +
    '@media print{.kit-reset{display:none!important}}';

  DemoKit.reset = function (opts) {
    opts = opts || {};
    if (!document.getElementById('kit-reset-style')) {
      var st = document.createElement('style'); st.id = 'kit-reset-style'; st.textContent = CSS; document.head.appendChild(st);
    }
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'kit-reset'; b.id = 'kit-reset';
    b.setAttribute('data-testid', 'reset-demo');
    b.setAttribute('data-pos', opts.position || 'bottom-right');
    b.setAttribute('aria-label', opts.ariaLabel || '시연 데이터 초기화');
    b.textContent = opts.label || '초기화';
    b.addEventListener('click', function () {
      var msg = opts.confirm === undefined ? '시연 데이터를 처음 상태로 되돌릴까요?' : opts.confirm;
      if (msg && !root.confirm(msg)) return;
      if (opts.onReset) opts.onReset();
    });
    function mount() { document.body.appendChild(b); }
    if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
    return b;
  };
})(window);
