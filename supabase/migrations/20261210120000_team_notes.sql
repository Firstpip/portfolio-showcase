-- 포스트잇: 팀 메모·회의 안건 + 짧은 댓글 (2026-12-10 사용자 요청)
--
-- 생각날 때 한 줄 적어 두고(누가 적었는지 남음), 팀원 모두가 보고, 수시로 모여 회의할 때 하나씩 '얘기했음'으로 닫는다.
-- 메모장 용도(공유 정보·링크)는 고정(pinned) — 회의 순서에 나오지 않고 닫을 필요도 없다.
-- 화면: dashboard/src/notes.jsx · 판단 코드: dashboard/src/notes.mjs (MAX_BODY·MAX_RESOLUTION·MAX_COMMENT 가 아래 제약과 같다)
--
-- 권한(사용자 결정 2026-12-10):
--   읽기·쓰기 = 팀원·관리자(is_staff, 다른 표와 같음).
--   본문·고정은 적은 사람만 — '누가 적었는지'가 이 기능의 핵심이라 남이 고치면 흐려진다. 트리거로 막는다.
--   삭제·복구(deleted_at)는 팀원 누구나(2026-12-10 사용자 결정) — 누가 지웠는지는 deleted_by·감사 로그에 남는다.
--   상태(얘기했음·필요 없어짐·다시 열기)와 결론 한 줄은 누구나 — 회의 진행자가 대신 닫는다.
--   지우기는 soft delete 만(DELETE 정책 없음). 변경은 모두 감사 로그(project_audit_log)에 남는다.
-- 서버(service_role)는 auth.uid() 가 없으므로 트리거 검사를 건너뛴다(정리 작업용).

CREATE TABLE IF NOT EXISTS public.team_notes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  body        text NOT NULL,
  pinned      boolean NOT NULL DEFAULT false,
  status      text NOT NULL DEFAULT 'open',
  resolution  text,
  closed_at   timestamptz,
  closed_by   uuid,
  created_by  uuid NOT NULL DEFAULT auth.uid(),
  updated_by  uuid DEFAULT auth.uid(),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz,
  deleted_by  uuid,
  CONSTRAINT team_notes_body_check CHECK (btrim(body) <> '' AND char_length(body) <= 2000),
  CONSTRAINT team_notes_status_check CHECK (status IN ('open', 'done', 'dropped')),
  CONSTRAINT team_notes_resolution_check CHECK (resolution IS NULL OR char_length(resolution) <= 500),
  CONSTRAINT team_notes_closed_check CHECK ((status = 'open') = (closed_at IS NULL))
);

COMMENT ON TABLE  public.team_notes IS '포스트잇 — 팀 메모·회의 안건 (워크룸 #notes)';
COMMENT ON COLUMN public.team_notes.pinned IS '고정 = 메모장 용도. 회의(같이 보기)에 나오지 않는다';
COMMENT ON COLUMN public.team_notes.status IS 'open 붙어 있음 | done 완료 | dropped 필요 없음';
COMMENT ON COLUMN public.team_notes.resolution IS '얘기한 결론 한 줄(선택)';

CREATE INDEX IF NOT EXISTS team_notes_live_idx ON public.team_notes (status, created_at) WHERE deleted_at IS NULL;

-- 적은 사람만 고칠 수 있는 칸 + 닫은 시각·사람 자동 기록
CREATE OR REPLACE FUNCTION public.tg_team_notes_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF uid IS NOT NULL AND NEW.created_by IS DISTINCT FROM uid THEN
      RAISE EXCEPTION '다른 사람 이름으로 적을 수 없습니다' USING ERRCODE = '42501';
    END IF;
    NEW.created_at := now();
  ELSE
    IF NEW.created_by IS DISTINCT FROM OLD.created_by OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION '적은 사람·시각은 바꿀 수 없습니다' USING ERRCODE = '42501';
    END IF;
    IF uid IS NOT NULL AND uid IS DISTINCT FROM OLD.created_by AND (
         NEW.body IS DISTINCT FROM OLD.body OR NEW.pinned IS DISTINCT FROM OLD.pinned) THEN
      RAISE EXCEPTION '내용·고정은 적은 사람만 바꿀 수 있습니다' USING ERRCODE = '42501';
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

DROP TRIGGER IF EXISTS tg_team_notes_guard ON public.team_notes;
CREATE TRIGGER tg_team_notes_guard BEFORE INSERT OR UPDATE ON public.team_notes
  FOR EACH ROW EXECUTE FUNCTION public.tg_team_notes_guard();
DROP TRIGGER IF EXISTS tg_audit_team_notes ON public.team_notes;
CREATE TRIGGER tg_audit_team_notes AFTER INSERT OR DELETE OR UPDATE ON public.team_notes
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

-- 권한: 팀원·관리자만. DELETE 정책은 두지 않는다(soft delete 만).
ALTER TABLE public.team_notes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.team_notes FROM anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.team_notes TO authenticated;
GRANT ALL ON TABLE public.team_notes TO service_role;
DROP POLICY IF EXISTS team_notes_select ON public.team_notes;
DROP POLICY IF EXISTS team_notes_insert ON public.team_notes;
DROP POLICY IF EXISTS team_notes_update ON public.team_notes;
CREATE POLICY team_notes_select ON public.team_notes FOR SELECT TO authenticated USING ((SELECT public.is_staff()));
CREATE POLICY team_notes_insert ON public.team_notes FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_staff()) AND created_by = (SELECT auth.uid()));
CREATE POLICY team_notes_update ON public.team_notes FOR UPDATE TO authenticated USING ((SELECT public.is_staff())) WITH CHECK ((SELECT public.is_staff()));

-- ───────── 댓글 (2026-12-10 사용자 요청: 메모에 짧게 의견 달기) ─────────
-- 한 줄 의견(300자). 고치기 없이 지우기만(적은 사람, soft delete) — 짧은 글이라 지우고 다시 쓰면 되고, 남의 의견이 몰래 바뀌지 않게.
-- 읽기·쓰기는 팀원·관리자. 메모가 지워지면 화면에서 같이 숨는다(행은 남김).
CREATE TABLE IF NOT EXISTS public.team_note_comments (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id     uuid NOT NULL REFERENCES public.team_notes(id) ON DELETE CASCADE,
  body        text NOT NULL,
  created_by  uuid NOT NULL DEFAULT auth.uid(),
  created_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz,
  CONSTRAINT team_note_comments_body_check CHECK (btrim(body) <> '' AND char_length(body) <= 300)
);
COMMENT ON TABLE public.team_note_comments IS '포스트잇 댓글 — 한 줄 의견, 지우기만(적은 사람)';
CREATE INDEX IF NOT EXISTS team_note_comments_note_idx ON public.team_note_comments (note_id, created_at) WHERE deleted_at IS NULL;

CREATE OR REPLACE FUNCTION public.tg_team_note_comments_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF uid IS NOT NULL AND NEW.created_by IS DISTINCT FROM uid THEN
      RAISE EXCEPTION '다른 사람 이름으로 적을 수 없습니다' USING ERRCODE = '42501';
    END IF;
    NEW.created_at := now(); NEW.deleted_at := NULL;
    RETURN NEW;
  END IF;
  -- 바꿀 수 있는 것은 지우기(deleted_at)뿐, 적은 사람만
  IF NEW.body IS DISTINCT FROM OLD.body OR NEW.note_id IS DISTINCT FROM OLD.note_id
     OR NEW.created_by IS DISTINCT FROM OLD.created_by OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION '댓글은 고칠 수 없습니다. 지우고 다시 적어 주세요' USING ERRCODE = '42501';
  END IF;
  IF uid IS NOT NULL AND uid IS DISTINCT FROM OLD.created_by THEN
    RAISE EXCEPTION '댓글은 적은 사람만 지울 수 있습니다' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.tg_team_note_comments_guard() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS tg_team_note_comments_guard ON public.team_note_comments;
CREATE TRIGGER tg_team_note_comments_guard BEFORE INSERT OR UPDATE ON public.team_note_comments
  FOR EACH ROW EXECUTE FUNCTION public.tg_team_note_comments_guard();
DROP TRIGGER IF EXISTS tg_audit_team_note_comments ON public.team_note_comments;
CREATE TRIGGER tg_audit_team_note_comments AFTER INSERT OR DELETE OR UPDATE ON public.team_note_comments
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

ALTER TABLE public.team_note_comments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.team_note_comments FROM anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.team_note_comments TO authenticated;
GRANT ALL ON TABLE public.team_note_comments TO service_role;
DROP POLICY IF EXISTS team_note_comments_select ON public.team_note_comments;
DROP POLICY IF EXISTS team_note_comments_insert ON public.team_note_comments;
DROP POLICY IF EXISTS team_note_comments_update ON public.team_note_comments;
CREATE POLICY team_note_comments_select ON public.team_note_comments FOR SELECT TO authenticated USING ((SELECT public.is_staff()));
CREATE POLICY team_note_comments_insert ON public.team_note_comments FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_staff()) AND created_by = (SELECT auth.uid()));
CREATE POLICY team_note_comments_update ON public.team_note_comments FOR UPDATE TO authenticated USING ((SELECT public.is_staff())) WITH CHECK ((SELECT public.is_staff()));

-- 회의 중 여러 사람이 같이 볼 때 바로 반영
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'team_notes') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.team_notes;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'team_note_comments') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.team_note_comments;
  END IF;
END $$;
