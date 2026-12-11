/* 선 아이콘(24 격자, 선 1.6, 둥근 끝) — Flaticon Uicons regular-rounded의 굵기·모양 느낌에 맞춰 직접 그림(외부 요청 0건). */
(function (root) {
  'use strict';
  var P = {
    back: '<path d="M15 5l-7 7 7 7"/><path d="M8 12h12" opacity="0"/>',
    arrowLeft: '<path d="M20 12H4"/><path d="M10 6l-6 6 6 6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    share: '<path d="M12 15V3"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/>',
    bookmark: '<path d="M6.5 3.5h11a1 1 0 011 1v16l-6.5-4.5L5.5 20.5v-16a1 1 0 011-1z"/>',
    bookmarkFill: '<path d="M6.5 3.5h11a1 1 0 011 1v16l-6.5-4.5L5.5 20.5v-16a1 1 0 011-1z" fill="currentColor"/>',
    filter: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M8.5 21h7"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/>',
    map: '<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4z"/><path d="M9 4v14M15 6v14"/>',
    mapFill: '<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4z" fill="currentColor" fill-opacity=".18"/><path d="M9 4v14M15 6v14"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r=".6" fill="currentColor"/><circle cx="4.5" cy="12" r=".6" fill="currentColor"/><circle cx="4.5" cy="18" r=".6" fill="currentColor"/>',
    user: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5c1.3-2 3.2-3 5.5-3s4.2 1 5.5 3"/>',
    userFill: '<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity=".18"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5c1.3-2 3.2-3 5.5-3s4.2 1 5.5 3"/>',
    locate: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>',
    chevronRight: '<path d="M9 5l7 7-7 7"/>',
    chevronLeft: '<path d="M15 5l-7 7 7 7"/>',
    chevronDown: '<path d="M5 9l7 7 7-7"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="9.5" r="1.6"/><path d="M4 17l5-5 4 4 2.5-2.5L20 18"/>',
    upload: '<path d="M12 16V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 15v4a1 1 0 001 1h14a1 1 0 001-1v-4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    phone: '<path d="M6.5 3.5h3l1.5 4.5-2 1.5a11 11 0 005.5 5.5l1.5-2 4.5 1.5v3a2 2 0 01-2 2A15.5 15.5 0 014.5 5.5a2 2 0 012-2z"/>',
    edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 00-3-3L5 17v3z"/><path d="M14 8l3 3"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".7" fill="currentColor"/>',
    logout: '<path d="M14 4H6a1 1 0 00-1 1v14a1 1 0 001 1h8"/><path d="M10 12h10M16.5 8.5L20 12l-3.5 3.5"/>',
    clipboard: '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3.5h6v1"/><path d="M8.5 11l2 2 4-4M8.5 17h7"/>',
    clipboardFill: '<rect x="5" y="4.5" width="14" height="16.5" rx="2" fill="currentColor" fill-opacity=".18"/><path d="M9 4.5V3.5h6v1"/><path d="M8.5 11l2 2 4-4M8.5 17h7"/>',
    history: '<path d="M4 12a8 8 0 102.3-5.6"/><path d="M4 4v4h4"/><path d="M12 8v4.5l3 1.5"/>',
    bus: '<rect x="5" y="3.5" width="14" height="15" rx="3"/><path d="M5 11h14M8 21v-2.5M16 21v-2.5"/><circle cx="8.5" cy="15" r=".8" fill="currentColor"/><circle cx="15.5" cy="15" r=".8" fill="currentColor"/>',
    subway: '<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 10h12M8.5 20.5L10 17M15.5 20.5L14 17"/><circle cx="9.5" cy="13.5" r=".8" fill="currentColor"/><circle cx="14.5" cy="13.5" r=".8" fill="currentColor"/>',
    route: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8 18h7.5a3 3 0 000-6h-7a3 3 0 010-6H16"/>',
    wheelchair: '<circle cx="11" cy="4.5" r="1.6"/><path d="M11 7.5v6h5l2.5 5"/><path d="M11 10.5h4.5"/><path d="M8.5 10.3a5.5 5.5 0 107.6 7.2"/>',
    building: '<path d="M4 20.5h16M6 20.5V5l7-2v17.5M13 8h5v12.5"/><path d="M9 8h1M9 11.5h1M9 15h1M15.5 11.5h0.5M15.5 15h0.5"/>',
    pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0113 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>',
    text: '<path d="M4 6V4.5h11V6M9.5 4.5v15M7.5 19.5h4"/><path d="M14 12v-1h6v1M17 11v8.5M15.8 19.5h2.4"/>',
    trash: '<path d="M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 13.5h9l1-13.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 114 2c-.9.6-1.6 1.1-1.6 2.3"/><circle cx="12" cy="16.8" r=".7" fill="currentColor"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',
    walk: '<circle cx="13" cy="4.5" r="1.6"/><path d="M10 21l2-6 2.5 2.5V21M12 15l-1-5 3-2 2 3 2.5 1M11 10l-3 1.5-1 3"/>',
    /* 편의시설 픽토그램 */
    entrance: '<path d="M5 20.5V4.5h9v16"/><path d="M14 4.5l4 1.5v13l-4 1.5"/><path d="M3 20.5h18"/><circle cx="12" cy="12.5" r=".7" fill="currentColor"/>',
    path: '<path d="M3 19.5h18"/><path d="M3 19.5L21 12v7.5"/><circle cx="9" cy="8" r="1.4"/><path d="M9 10v3.2h2.6"/><path d="M7.6 11.6a2.6 2.6 0 104.2 2.6"/>',
    step: '<path d="M3 20h5v-4.5h5V11h5V6.5h3"/><path d="M3 20h18"/>',
    door: '<rect x="6" y="3.5" width="12" height="17" rx="1"/><path d="M3.5 20.5h17"/><circle cx="15" cy="12.5" r=".9" fill="currentColor"/>',
    elevator: '<rect x="4.5" y="3.5" width="15" height="17" rx="1.5"/><path d="M12 3.5v17"/><path d="M7 10l1.5-2 1.5 2M14 14l1.5 2 1.5-2"/>',
    toilet: '<circle cx="8" cy="5" r="1.5"/><path d="M8 7.8v5.2h3.5l1.8 3.8"/><path d="M8 10h3"/><path d="M6 10.4a4 4 0 105.6 5.3"/><path d="M16 4v16"/><path d="M18.5 7.5h2M18.5 12h2"/>',
    parking: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M10 16.5v-9h3a2.7 2.7 0 010 5.4h-3"/>',
    braille: '<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
    seat: '<path d="M7 4v8.5h9.5v7M7 12.5v7M7 9h7"/><path d="M5 19.5h14"/>',
    guide: '<rect x="4" y="4" width="11" height="13" rx="1.5"/><path d="M7 8h5M7 11h5M7 14h3"/><path d="M17.5 9.5a3.5 3.5 0 010 5M19.5 7.5a6.5 6.5 0 010 9"/><path d="M9.5 17v3.5"/>',
    desk: '<path d="M3 11h18M4 11v9M20 11v9M10 11v9"/><circle cx="15" cy="5.5" r="1.6"/><path d="M12.5 11v-1.5a2.5 2.5 0 015 0V11"/>',
    exterior: '<path d="M3 20.5h18M5 20.5V8l7-4.5L19 8v12.5"/><path d="M10 20.5v-5h4v5M8 11h2M14 11h2"/>',
    hall: '<path d="M4 9h16M4 14h16M4 19h16"/><path d="M6 9v10M18 9v10"/>'
  };
  function icon(name, size, cls) {
    var s = size || 24;
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[name] || P.info) + '</svg>';
  }
  /* 상태 모양: 이용 편의성(원·세모·사각) / 편의시설 상태(원+체크·사각+가위표·가로줄) */
  function levelMark(level, size) {
    var s = size || 12;
    var shape = level === 'easy' ? '<circle cx="6" cy="6" r="5.5"/>'
      : level === 'some' ? '<path d="M6 .6L11.6 11H.4z"/>'
      : '<rect x=".5" y=".5" width="11" height="11" rx="1"/>';
    return '<svg class="lm lm-' + level + '" width="' + s + '" height="' + s + '" viewBox="0 0 12 12" aria-hidden="true" focusable="false">' + shape + '</svg>';
  }
  function statusMark(st, size) {
    var s = size || 16;
    var g = st === 'fit' ? '<circle cx="8" cy="8" r="7.5" class="f"/><path d="M4.6 8.2l2.2 2.2 4.6-4.8" class="s"/>'
      : st === 'unfit' ? '<rect x=".5" y=".5" width="15" height="15" rx="2" class="f"/><path d="M5.2 5.2l5.6 5.6M10.8 5.2l-5.6 5.6" class="s"/>'
      : '<rect x=".75" y=".75" width="14.5" height="14.5" rx="7.25" class="o"/><path d="M4.5 8h7" class="d"/>';
    return '<svg class="sm sm-' + st + '" width="' + s + '" height="' + s + '" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' + g + '</svg>';
  }
  root.ICON = { icon: icon, levelMark: levelMark, statusMark: statusMark };
})(window);
