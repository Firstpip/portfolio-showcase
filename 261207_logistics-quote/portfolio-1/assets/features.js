/* 기능 구분(초안 — requirements.md '기능 구분(초안)', 지원사 확인 전). 화면에는 표시하지 않고 1쪽 요약 PDF(design-agent/kit/summary.js)가 읽는다. */
window.FEATURES = {
  F1: { name: '로그인·로그아웃', kind: 'basic' },
  F2: { name: '출발지·도착지 선택', kind: 'basic' },
  F3: { name: 'LCL 직접 입력', kind: 'mixed' },
  F4: { name: '패킹리스트 AI 인식·확인·수정', kind: 'custom' },
  F5: { name: 'FCL 컨테이너 견적', kind: 'mixed' },
  F6: { name: '국내 내륙 견적', kind: 'mixed' },
  F7: { name: '즉시 견적 3안·운임 내역', kind: 'mixed' },
  F8: { name: '견적서 이메일 발송', kind: 'mixed' },
  F9: { name: '내 견적·재발송·의뢰', kind: 'basic' },
  F10: { name: '고객 배차 의뢰', kind: 'custom' },
  F11: { name: '고객 화물 추적', kind: 'build' },
  F12: { name: '회사·계정 정보', kind: 'basic' },
  F13: { name: '관리자 대시보드', kind: 'mixed' },
  F14: { name: '견적 요청 관리', kind: 'basic' },
  F15: { name: '패킹리스트 AI 인식 검수', kind: 'custom' },
  F16: { name: '배차 관리(화물정보망·기사 문자)', kind: 'build' },
  F17: { name: '관리자 화물 추적·ELVIS 동기화', kind: 'build' },
  F18: { name: '운임표 설정', kind: 'mixed' },
  F19: { name: '메일 발송 기록·재발송', kind: 'mixed' },
  F20: { name: '사용자 관리', kind: 'basic' }
};
