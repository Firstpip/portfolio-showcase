-- 포스트잇: 나만 보기 / 팀 공유 (2026-12-11 사용자 요청)
--
-- 개인 메모(할 일·생각 정리)를 같은 화면에 붙여 두되 남에게는 보이지 않게 한다. 다듬은 뒤 '팀에 공유'로 넘길 수 있다.
-- 화면: dashboard/src/notes.jsx · 판단 코드: dashboard/src/notes.mjs
--
-- 규칙:
--   visibility = 'team'(기본, 지금까지와 같음) | 'private'(적은 사람만 봄).
--   '나만 보기'는 관리자(is_admin)에게도 보이지 않는다. 서버(service_role)·DB 백업에는 들어 있다.
--   바꾸기는 적은 사람만(본문·고정과 같음). 팀 → 나만 보기는 남이 단 댓글이 없을 때만
--     — 남의 의견이 그 사람 화면에서 말없이 사라지면 안 된다.
--   shared_at = 팀에 보이기 시작한 때(서버가 정함). '새 글' 표시·탭 숫자는 이 시각으로 센다
--     — 오래전에 적어 둔 개인 메모를 공유해도 팀원에게 새 글로 보이게.
--   막는 곳은 RLS(읽기·고치기), 댓글은 부모 메모가 보일 때만, 감사 로그(project_audit_log)도 같은 기준으로 가린다
--     — 감사 로그는 팀원 누구나 읽을 수 있어서 그대로 두면 남의 개인 메모 본문이 거기로 샌다.
--   실시간(postgres_changes)은 RLS 를 따르므로 남의 개인 메모 변경은 전달되지 않는다.

ALTER TABLE public.team_notes
  ADD COLUMN IF NOT EXISTS visibility text NOT NULL DEFAULT 'team',
  ADD COLUMN IF NOT EXISTS shared_at  timestamptz;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'team_notes_visibility_check') THEN
    ALTER TABLE public.team_notes ADD CONSTRAINT team_notes_visibility_check CHECK (visibility IN ('team', 'private'));
  END IF;
END $$;
COMMENT ON COLUMN public.team_notes.visibility IS 'team 팀 공유 | private 나만 보기(적은 사람만 읽음)';
COMMENT ON COLUMN public.team_notes.shared_at IS '팀에 보이기 시작한 때(나만 보기면 NULL) — 새 글 표시 기준';

-- 지금 있는 메모는 모두 팀 공유로 적었던 것
UPDATE public.team_notes SET shared_at = created_at WHERE visibility = 'team' AND shared_at IS NULL;

-- 트리거: 20261210120000 의 규칙 + 공개 범위
CREATE OR REPLACE FUNCTION public.tg_team_notes_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF uid IS NOT NULL AND NEW.created_by IS DISTINCT FROM uid THEN
      RAISE EXCEPTION '다른 사람 이름으로 적을 수 없습니다' USING ERRCODE = '42501';
    END IF;
    NEW.created_at := now();
    NEW.shared_at := CASE WHEN NEW.visibility = 'team' THEN now() END;
  ELSE
    IF NEW.created_by IS DISTINCT FROM OLD.created_by OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION '적은 사람·시각은 바꿀 수 없습니다' USING ERRCODE = '42501';
    END IF;
    IF uid IS NOT NULL AND uid IS DISTINCT FROM OLD.created_by AND (
         NEW.body IS DISTINCT FROM OLD.body OR NEW.pinned IS DISTINCT FROM OLD.pinned
         OR NEW.visibility IS DISTINCT FROM OLD.visibility) THEN
      RAISE EXCEPTION '내용·고정·공개 범위는 적은 사람만 바꿀 수 있습니다' USING ERRCODE = '42501';
    END IF;
    IF NEW.visibility IS DISTINCT FROM OLD.visibility THEN
      IF NEW.visibility = 'private' AND EXISTS (
           SELECT 1 FROM public.team_note_comments c
           WHERE c.note_id = OLD.id AND c.deleted_at IS NULL AND c.created_by IS DISTINCT FROM OLD.created_by) THEN
        RAISE EXCEPTION '다른 사람이 댓글을 단 포스트잇은 나만 보기로 바꿀 수 없습니다' USING ERRCODE = '42501';
      END IF;
      NEW.shared_at := CASE WHEN NEW.visibility = 'team' THEN now() END;
    ELSE
      NEW.shared_at := OLD.shared_at;
    END IF;
  END IF;
  -- 지운 사람은 서버가 정한다(지우면 기록, 복구하면 비움 — 이력은 감사 로그에)
  IF NEW.deleted_at IS NULL THEN
    NEW.deleted_by := NULL;
  ELSIF TG_OP = 'INSERT' OR OLD.deleted_at IS NULL THEN
    NEW.deleted_by := uid;
  ELSE
    NEW.deleted_by := OLD.deleted_by;
  END IF;
  -- 상태가 바뀌면 닫은 시각·사람을 서버가 정한다(다시 열면 결론도 비운다 — 이력은 감사 로그에)
  IF NEW.status = 'open' THEN
    NEW.closed_at := NULL; NEW.closed_by := NULL; NEW.resolution := NULL;
  ELSIF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status THEN
    NEW.closed_at := now(); NEW.closed_by := uid;
  ELSE
    NEW.closed_at := OLD.closed_at; NEW.closed_by := OLD.closed_by;
  END IF;
  NEW.updated_at := now();
  NEW.updated_by := coalesce(uid, NEW.updated_by);
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.tg_team_notes_guard() FROM PUBLIC, anon;

-- 읽기·고치기: 팀 공유이거나 내가 적은 것만
ALTER POLICY team_notes_select ON public.team_notes
  USING ((SELECT public.is_staff()) AND (visibility = 'team' OR created_by = (SELECT auth.uid())));
ALTER POLICY team_notes_update ON public.team_notes
  USING ((SELECT public.is_staff()) AND (visibility = 'team' OR created_by = (SELECT auth.uid())))
  WITH CHECK ((SELECT public.is_staff()) AND (visibility = 'team' OR created_by = (SELECT auth.uid())));

-- 댓글: 부모 메모가 보일 때만(아래 EXISTS 는 부른 사람의 team_notes RLS 를 그대로 거친다)
ALTER POLICY team_note_comments_select ON public.team_note_comments
  USING ((SELECT public.is_staff()) AND EXISTS (SELECT 1 FROM public.team_notes n WHERE n.id = team_note_comments.note_id));
ALTER POLICY team_note_comments_insert ON public.team_note_comments
  WITH CHECK ((SELECT public.is_staff()) AND created_by = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.team_notes n WHERE n.id = team_note_comments.note_id));
ALTER POLICY team_note_comments_update ON public.team_note_comments
  USING ((SELECT public.is_staff()) AND EXISTS (SELECT 1 FROM public.team_notes n WHERE n.id = team_note_comments.note_id))
  WITH CHECK ((SELECT public.is_staff()) AND EXISTS (SELECT 1 FROM public.team_notes n WHERE n.id = team_note_comments.note_id));

-- 감사 로그: 남의 '나만 보기' 기록은 가린다.
--   메모 기록은 그 시점 값(after, 지운 기록이면 before)이 나만 보기이고 내가 적은 게 아니면 숨김
--     — 공유하기 전에 고친 내용도, 나만 보기로 되돌린 뒤의 내용도 남에게 안 보인다.
--   댓글 기록은 부모 메모가 지금 나에게 보일 때만.
--   이 기능 전의 메모 기록(visibility 칸 없음)은 팀 공유로 본다. 다른 표의 기록은 지금과 같다(팀원·관리자).
ALTER POLICY audit_select_authenticated ON public.project_audit_log
  USING ((SELECT public.is_staff()) AND CASE table_name
    WHEN 'team_notes' THEN NOT (coalesce(coalesce(after, before) ->> 'visibility', 'team') = 'private'
                                AND coalesce(after, before) ->> 'created_by' IS DISTINCT FROM (SELECT auth.uid())::text)
    WHEN 'team_note_comments' THEN EXISTS (SELECT 1 FROM public.team_notes n
                                           WHERE n.id::text = coalesce(after, before) ->> 'note_id')
    ELSE true END);
