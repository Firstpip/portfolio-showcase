/* 닿음 — 인터페이스 아이콘(직접 그린 단색 SVG, 외부 요청 없음). currentColor를 따른다. */
(function (root) {
  'use strict';
  var S = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  var P = {
    search: '<circle cx="10.5" cy="10.5" r="6.5" ' + S + '/><path d="M15.5 15.5L20 20" ' + S + '/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.1A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" ' + S + '/>',
    heartFill: '<path d="M12 20s-7.5-4.6-7.5-10.1A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    down: '<path d="M6 9.5l6 6 6-6" ' + S + '/>',
    left: '<path d="M15 5l-7 7 7 7" ' + S + '/>',
    right: '<path d="M9 5l7 7-7 7" ' + S + '/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" ' + S + '/>',
    plus: '<path d="M12 5v14M5 12h14" ' + S + '/>',
    refresh: '<path d="M19 12a7 7 0 1 1-2.1-5" ' + S + '/><path d="M19 4.5V8h-3.5" ' + S + '/>',
    copy: '<rect x="8" y="8" width="11" height="11" rx="2" ' + S + '/><path d="M5 15V6a1 1 0 0 1 1-1h9" ' + S + '/>',
    warn: '<circle cx="12" cy="12" r="9" fill="currentColor"/><path d="M12 7.5v5.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="16.3" r="1.2" fill="#fff"/>',
    // 정보 줄 아이콘(원본처럼 속이 찬 원형 16)
    career: '<circle cx="12" cy="12" r="10" fill="currentColor"/><rect x="6.2" y="9.6" width="11.6" height="7" rx="1.2" fill="#fff"/><path d="M9.8 9.6V8.4a1 1 0 0 1 1-1h2.4a1 1 0 0 1 1 1v1.2" fill="none" stroke="#fff" stroke-width="1.5"/><path d="M6.2 12.6h11.6" stroke="currentColor" stroke-width="1.1"/>',
    clock: '<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M12 7v5.2l3.2 2" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    pin: '<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M12 17s-3.6-3.4-3.6-6a3.6 3.6 0 0 1 7.2 0c0 2.6-3.6 6-3.6 6z" fill="#fff"/><circle cx="12" cy="11" r="1.3" fill="currentColor"/>',
    cal: '<rect x="3" y="4.5" width="18" height="16" rx="3" fill="currentColor"/><path d="M3 9.5h18" stroke="#fff" stroke-width="1.6"/><path d="M8 3v3.5M16 3v3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    shield: '<path d="M12 2.5l8 3v6c0 5-3.6 8.6-8 10-4.4-1.4-8-5-8-10v-6z" fill="currentColor"/><path d="M8.5 12l2.5 2.5 4.5-5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    person: '<circle cx="12" cy="7.5" r="4" fill="currentColor"/><path d="M4 21c0-4.4 3.6-7.5 8-7.5s8 3.1 8 7.5z" fill="currentColor"/>',
    spec: '<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M12 7.5v9M7.5 12h9" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>',
    building: '<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M8.5 17V8h7v9M11 11h2M11 14h2" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    // 하단 탭(선 / 채움)
    tabFind: '<circle cx="10.5" cy="10.5" r="6.5" ' + S + '/><path d="M15.5 15.5L20 20" ' + S + '/>',
    tabFindOn: '<circle cx="10.5" cy="10.5" r="6.5" fill="currentColor" stroke="currentColor" stroke-width="1.8"/><path d="M15.5 15.5L20 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    tabDoc: '<path d="M6 3.5h8.5L19 8v12.5H6z" ' + S + '/><path d="M9.5 12h6M9.5 16h4" ' + S + '/>',
    tabDocOn: '<path d="M6 3.5h8.5L19 8v12.5H6z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 12h6M9.5 16h4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>',
    tabCal: '<rect x="4" y="5" width="16" height="15" rx="2.5" ' + S + '/><path d="M4 10h16M8.5 3v4M15.5 3v4" ' + S + '/>',
    tabCalOn: '<rect x="4" y="5" width="16" height="15" rx="2.5" fill="currentColor" stroke="currentColor" stroke-width="1.8"/><path d="M4 10h16" stroke="#fff" stroke-width="1.8"/><path d="M8.5 3v4M15.5 3v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    tabUser: '<circle cx="12" cy="8" r="4" ' + S + '/><path d="M4.5 20.5c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5" ' + S + '/>',
    tabUserOn: '<circle cx="12" cy="8" r="4" fill="currentColor" stroke="currentColor" stroke-width="1.8"/><path d="M4.5 20.5c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    tabInbox: '<path d="M4 13.5l2.5-8h11l2.5 8v6H4z" ' + S + '/><path d="M4 13.5h4.5l1 2h5l1-2H20" ' + S + '/>',
    tabInboxOn: '<path d="M4 13.5l2.5-8h11l2.5 8v6H4z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 13.5h4.5l1 2h5l1-2H20" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>',
    tabCard: '<rect x="3.5" y="5" width="17" height="14" rx="2.5" ' + S + '/><circle cx="9" cy="11" r="2" ' + S + '/><path d="M6.5 16c.6-1.5 1.5-2 2.5-2s1.9.5 2.5 2M14 10h3.5M14 13.5h3.5" ' + S + '/>',
    tabCardOn: '<rect x="3.5" y="5" width="17" height="14" rx="2.5" fill="currentColor" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="11" r="2" fill="#fff"/><path d="M6.5 16c.6-1.5 1.5-2 2.5-2s1.9.5 2.5 2M14 10h3.5M14 13.5h3.5" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>',
    photoEmpty: '<rect width="24" height="24" fill="#F3F4F5"/><circle cx="12" cy="9.5" r="3.6" fill="#DCDEE3"/><path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6z" fill="#DCDEE3"/>'
  };
  root.Icon = function (name, size, cls) {
    var s = size || 24;
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (P[name] || '') + '</svg>';
  };
  // 가상 브랜드 '닿음' 로고: 두 원이 맞닿은 표시 + 글자(로고 글자는 대비 기준 예외 — 장식 아닌 상표 표시)
  root.Logo = function (sub) {
    return '<svg class="logo-svg" width="' + (sub ? 132 : 76) + '" height="28" viewBox="0 0 ' + (sub ? 132 : 76) + ' 28" role="img" aria-label="닿음' + (sub ? ' ' + sub : '') + '">' +
      '<circle cx="8" cy="14" r="7" fill="#FF6600"/><circle cx="19" cy="14" r="5" fill="#FF6600" opacity=".55"/>' +
      '<text x="29" y="20.5" font-size="20" font-weight="700" fill="#FF6600" letter-spacing="-.4">닿음</text>' +
      (sub ? '<text x="75" y="20" font-size="15" font-weight="700" fill="#1A1C20" letter-spacing="-.3">' + sub + '</text>' : '') + '</svg>';
  };
})(window);
