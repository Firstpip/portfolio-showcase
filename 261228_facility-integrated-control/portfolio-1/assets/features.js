/* 기능 구분 데이터 — 1쪽 요약 PDF(design-agent/kit/summary.js)만 읽는다. 화면에는 표시하지 않는다. 근거: requirements.md 마지막 열 */
window.FEATURES = {
  R1: { name: '원본 연결 설정(DB·API·CSV·Modbus)', kind: 'mixed' },
  R2: { name: '원본별 접속 방식·드라이버·출력 경로', kind: 'build' },
  R3: { name: '항목 매핑(단위·배율·시각·품질코드)', kind: 'mixed' },
  R4: { name: '장애 격리(원본 하나 중단 시 나머지 수집 유지)', kind: 'custom' },
  R5: { name: '미수신·지연·오류 구분 표시', kind: 'mixed' },
  R6: { name: '처리 기록(중복·과거 값·범위 밖·충돌)', kind: 'mixed' },
  R7: { name: '설비·포인트 현황과 추이', kind: 'basic' },
  R8: { name: '경보 확인·조치·해제', kind: 'basic' },
  R9: { name: '운영 이력 조회', kind: 'basic' },
  R10: { name: '공간 평면도와 설비 표식', kind: 'custom' },
  R11: { name: '역할별 접근 권한', kind: 'basic' },
  R12: { name: '로그인·로그아웃', kind: 'basic' },
  R13: { name: '단절·복구 기록', kind: 'custom' },
  R14: { name: '시험용 원본 2종 통합 검증', kind: 'build' },
  R15: { name: '배포·감시·백업·복구', kind: 'build' },
  R16: { name: '코드 검토·인수 문서·교육', kind: 'build' }
};
