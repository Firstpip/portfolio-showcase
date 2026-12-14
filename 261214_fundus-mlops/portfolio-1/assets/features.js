/* 기능 구분(요약 PDF 전용 — 화면에는 표시하지 않음). 구분은 초안이며 지원사 솔루션 기준으로 확인 필요(requirements.md 가정 A16). */
window.FEATURES = {
  F1: { name: '새 PNG 묶음 등록 → 자동 학습·평가·배포 → 상태 유지', kind: 'mixed' },
  F2: { name: '파이프라인 단계 띠·실행 상세', kind: 'custom' },
  F3: { name: '모델 버전 목록·상세·롤백', kind: 'mixed' },
  F4: { name: '성능 모니터링 그래프', kind: 'mixed' },
  F5: { name: '알림·장애 목록·재시도', kind: 'mixed' },
  F6: { name: '엣지 장비 연동·모델 동기화', kind: 'build' },
  F7: { name: '로컬 서버·외장 HDD 저장·백업', kind: 'build' },
  F8: { name: '접근 제어·암호화 키 교체', kind: 'mixed' },
  F9: { name: '실행 환경·트리거·배포 기준·구성요소 업데이트 설정', kind: 'build' },
  F10: { name: '로그인·로그아웃', kind: 'basic' },
  F11: { name: '영상별 결과·판독 메모(연구원 화면)', kind: 'custom' },
  F12: { name: '작업공간 전환', kind: 'basic' }
};
