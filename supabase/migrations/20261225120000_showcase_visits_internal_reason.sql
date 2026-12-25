-- 결과물 방문을 '팀'으로 뺀 이유 (2026-12-25)
--
-- 왜: 워크룸을 연 공인 IP 의 지난 방문을 기간 제한 없이 is_internal = true 로 덮어써서,
--   발주처 사무실에서 워크룸을 열면 그 발주처의 방문이 사라지고 무엇을 덮어썼는지도 알 수 없었다.
--   이제 소급은 2시간까지만 하고(showcase-view/classify.ts) 이유를 남긴다. 이 열이 생기기 전 행은 NULL(이유 모름).
-- 순서: 이 마이그레이션을 먼저 적용하고 showcase-view 를 배포한다 — 반대면 방문 저장이 실패한다.
ALTER TABLE public.showcase_visits ADD COLUMN IF NOT EXISTS internal_reason text
  CHECK (internal_reason IN ('browser', 'network', 'network_retro'));
COMMENT ON COLUMN public.showcase_visits.internal_reason IS '팀으로 뺀 이유 — browser: 팀 브라우저 표식, network: 팀 네트워크, network_retro: 네트워크 등록 직전 2시간 소급. NULL = 외부 방문 또는 2026-12-25 이전 행';
