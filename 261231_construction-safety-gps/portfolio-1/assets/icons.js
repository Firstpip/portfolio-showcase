/* 인라인 SVG 아이콘(외부 요청 0). 선 아이콘은 24 격자 1.8 선, 채움 아이콘은 탭·사이드바용. */
(function (root) {
  'use strict';
  var L = {
    bell: '<path d="M6 10a6 6 0 1 1 12 0c0 4.2 1.6 6 2.4 6.8H3.6C4.4 16 6 14.2 6 10Z"/><path d="M9.8 20a2.4 2.4 0 0 0 4.4 0"/>',
    chevL: '<path d="m15 5-7 7 7 7"/>', chevR: '<path d="m9 5 7 7-7 7"/>', chevD: '<path d="m6 9 6 6 6-6"/>', chevU: '<path d="m6 15 6-6 6 6"/>',
    updown: '<path d="m8 9 4-4 4 4"/><path d="m8 15 4 4 4-4"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21Z"/><circle cx="12" cy="10" r="2.4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    shield: '<path d="M12 3.2 19 6v5.4c0 4.4-3 8-7 9.4-4-1.4-7-5-7-9.4V6l7-2.8Z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.4"/>',
    map: '<path d="M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5l-6-2Z"/><path d="M9 4.5v13M15 6.5v13"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    locate: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>',
    battery: '<rect x="2.5" y="7" width="17" height="10" rx="2.5"/><path d="M21.5 10.5v3"/><path d="M6 10.5h6v3H6z" fill="currentColor"/>',
    phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
    moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/>',
    logout: '<path d="M14 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14"/><path d="M10 12h10M16.5 8.5 20 12l-3.5 3.5"/>',
    external: '<path d="M14 4h6v6M20 4l-8.5 8.5"/><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 19.5h15"/>',
    signal: '<path d="M4 20v-3M9 20v-6M14 20v-9M19 20V5"/>',
    send: '<path d="M20.5 3.5 10 14M20.5 3.5l-6.5 17-4-6.5-6.5-4 17-6.5Z"/>',
    gap: '<path d="M4 12h4M16 12h4"/><circle cx="12" cy="12" r="1.2"/><path d="M4 7v10M20 7v10"/>',
    doc: '<path d="M6.5 3.5h7l4 4v13h-11z"/><path d="M13.5 3.5v4h4M9 12h6M9 16h6"/>',
    more: '<circle cx="12" cy="5.5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="18.5" r="1.4" fill="currentColor"/>',
    layers: '<path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8z"/><path d="m3.5 12.5 8.5 4.5 8.5-4.5"/>',
    building: '<path d="M4 20.5h16M6 20.5V5.5h8v15M14 9.5h4v11"/><path d="M9 9h2M9 12.5h2M9 16h2"/>',
    helmet: '<path d="M4 16.5a8 8 0 0 1 16 0"/><path d="M3 16.5h18v2H3zM10 8.7V6h4v2.7"/>',
    menu: '<path d="M4 8h16M4 16h16"/>',
    undo: '<path d="M9 7 4.5 11.5 9 16"/><path d="M4.5 11.5H15a4.5 4.5 0 0 1 0 9h-3"/>',
    edit: '<path d="M14.5 5.5 18.5 9.5 9 19H5v-4l9.5-9.5Z"/>'
  };
  var S = {   // 채움(탭·사이드바)
    today: '<path d="M5 3.5h14A1.5 1.5 0 0 1 20.5 5v14a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5Zm2.5 4v2h9v-2h-9Zm0 4.5v2h6v-2h-6Z" fill-rule="evenodd"/>',
    transmit: '<path d="M12 2.5a7.5 7.5 0 0 0-7.5 7.5c0 5.4 6.2 11 7 11.7a.8.8 0 0 0 1 0c.8-.7 7-6.3 7-11.7A7.5 7.5 0 0 0 12 2.5Zm0 4.7a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6Z" fill-rule="evenodd"/>',
    records: '<path d="M7 2.5a1 1 0 0 1 1 1V5h8V3.5a1 1 0 1 1 2 0V5h1A1.5 1.5 0 0 1 20.5 6.5v12.5a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V6.5A1.5 1.5 0 0 1 5 5h1V3.5a1 1 0 0 1 1-1Zm8.7 9.2-4.4 4.4-2.3-2.3-1.4 1.4 3.7 3.7 5.8-5.8-1.4-1.4ZM5.5 9h13V7h-13v2Z" fill-rule="evenodd"/>',
    me: '<path d="M12 2.5a4.75 4.75 0 1 1 0 9.5 4.75 4.75 0 0 1 0-9.5ZM3.6 20c.9-4 4.3-6.5 8.4-6.5s7.5 2.5 8.4 6.5c.1.6-.3 1-.9 1H4.5c-.6 0-1-.4-.9-1Z"/>',
    home: '<path d="M11.3 2.8a1 1 0 0 1 1.4 0l8 7.5c.6.6.2 1.7-.7 1.7H19v7.5a1.5 1.5 0 0 1-1.5 1.5H14v-5.5h-4V21H6.5A1.5 1.5 0 0 1 5 19.5V12H4c-.9 0-1.3-1.1-.7-1.7l8-7.5Z"/>',
    mapS: '<path d="M8.4 3.6a1 1 0 0 1 .8 0l5.6 2.3 5.3-2.2A1 1 0 0 1 21.5 4.6v13.1a1 1 0 0 1-.6.9l-5.7 2.4a1 1 0 0 1-.8 0L8.8 18.7l-5.3 2.2A1 1 0 0 1 2.5 20V6.8a1 1 0 0 1 .6-.9l5.3-2.3ZM9.7 6v11l4.6 1.9V7.9L9.7 6Z" fill-rule="evenodd"/>',
    clip: '<path d="M9 2.5h6a1 1 0 0 1 1 1V4h2.5A1.5 1.5 0 0 1 20 5.5v15a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 20.5v-15A1.5 1.5 0 0 1 5.5 4H8v-.5a1 1 0 0 1 1-1Zm1 2v1.5h4V4.5h-4ZM7.5 10v2h9v-2h-9Zm0 4v2h6v-2h-6Z" fill-rule="evenodd"/>',
    users: '<path d="M9 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm8 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM1.6 19.6C2.4 15.8 5.3 13.5 9 13.5s6.6 2.3 7.4 6.1c.1.6-.3 1.4-1 1.4H2.6c-.7 0-1.1-.8-1-1.4Zm16.3 1.4c.1-.4.1-.9 0-1.4-.4-2-1.3-3.6-2.6-4.8.5-.2 1.1-.3 1.7-.3 2.9 0 5 1.8 5.6 4.8.1.9-.4 1.7-1.2 1.7h-3.5Z"/>',
    userplus: '<path d="M10 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM2.6 19.6C3.4 15.8 6.3 13.5 10 13.5c1.6 0 3 .4 4.2 1.2A5.5 5.5 0 0 0 14.6 21H3.6c-.7 0-1.1-.8-1-1.4ZM19 13.5a1 1 0 0 1 1 1V16h1.5a1 1 0 1 1 0 2H20v1.5a1 1 0 1 1-2 0V18h-1.5a1 1 0 1 1 0-2H18v-1.5a1 1 0 0 1 1-1Z"/>',
    gear: '<path d="M10.3 2.5h3.4l.5 2.6c.6.2 1.2.6 1.7 1l2.5-.9 1.7 3-2 1.7a6.8 6.8 0 0 1 0 2.2l2 1.7-1.7 3-2.5-.9c-.5.4-1.1.8-1.7 1l-.5 2.6h-3.4l-.5-2.6c-.6-.2-1.2-.6-1.7-1l-2.5.9-1.7-3 2-1.7a6.8 6.8 0 0 1 0-2.2l-2-1.7 1.7-3 2.5.9c.5-.4 1.1-.8 1.7-1l.5-2.6ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" fill-rule="evenodd"/>',
    question: '<path d="M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19Zm0 13.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Zm0-10.1c-2 0-3.6 1.3-3.8 3.1l2 .3c.1-.8.8-1.4 1.8-1.4s1.7.6 1.7 1.4c0 .6-.3 1-1.2 1.6-1 .6-1.6 1.3-1.6 2.6v.4h2v-.3c0-.6.2-.9 1-1.4 1.1-.7 1.8-1.5 1.8-2.9 0-2-1.6-3.4-3.7-3.4Z" fill-rule="evenodd"/>',
    phoneS: '<path d="M8 2.5h8A2.5 2.5 0 0 1 18.5 5v14a2.5 2.5 0 0 1-2.5 2.5H8A2.5 2.5 0 0 1 5.5 19V5A2.5 2.5 0 0 1 8 2.5Zm2 15v1.5h4v-1.5h-4Z" fill-rule="evenodd"/>'
  };
  root.Icon = function (name, size, cls) {
    size = size || 24;
    if (S[name]) return '<svg class="ic ' + (cls || '') + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + S[name] + '</svg>';
    return '<svg class="ic ' + (cls || '') + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (L[name] || '') + '</svg>';
  };
  // 상태 원(앱 원본 05의 원 아이콘을 상태로 확장): empty · half · done · warn
  root.StateIcon = function (kind, size) {
    size = size || 20;
    var b = '<svg class="st st-' + kind + '" width="' + size + '" height="' + size + '" viewBox="0 0 20 20" aria-hidden="true">';
    if (kind === 'done') return b + '<circle cx="10" cy="10" r="9" fill="currentColor"/><path d="m6 10.2 2.6 2.6L14 7.4" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    if (kind === 'half') return b + '<circle cx="10" cy="10" r="8.1" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 4.2a5.8 5.8 0 0 1 0 11.6Z" fill="currentColor"/></svg>';
    if (kind === 'warn') return b + '<path d="M10 2.2 18.6 17H1.4Z" fill="currentColor"/><path d="M10 7.6v4.4M10 14.2v.2" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/></svg>';
    return b + '<circle cx="10" cy="10" r="8.1" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  };
  // 업체 모양(지도·목록) — 색 외 구분
  root.Shape = function (shape, color, size, extra) {
    size = size || 14;
    var p = {
      circle: '<circle cx="8" cy="8" r="6.2"/>', square: '<rect x="2" y="2" width="12" height="12" rx="1.5"/>',
      triangle: '<path d="M8 1.6 14.8 13.8H1.2Z"/>', diamond: '<path d="M8 1 15 8 8 15 1 8Z"/>',
      pentagon: '<path d="M8 1.3 14.8 6.2 12.2 14.3H3.8L1.2 6.2Z"/>'
    }[shape];
    return '<svg class="shape ' + (extra || '') + '" width="' + size + '" height="' + size + '" viewBox="0 0 16 16" aria-hidden="true"><g fill="' + color + '" stroke="#fff" stroke-width="1.6" stroke-linejoin="round">' + p + '</g></svg>';
  };
})(window);
