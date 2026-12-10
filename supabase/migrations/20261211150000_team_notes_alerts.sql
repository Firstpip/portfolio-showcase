-- 포스트잇 앱 알림 (2026-12-11 사용자 요청)
--
-- 내 포스트잇에 남이 ① 댓글을 달면 ② 완료하면 ③ 삭제하면 적은 사람에게 앱 알림(calendar-push 가 5분마다 보냄, 판단 notes.ts).
-- 모아 보기로 한꺼번에 완료한 것은 그 모아 보기가 끝난 뒤 '내 포스트잇 N건 완료' 한 번만 — 그러려면 어느 완료가 같은 모아 보기였는지 알아야 한다:
--   team_note_meetings = 모아 보기 한 번(첫 완료 때 화면이 만든다, 닫을 때 ended_at). team_notes.meeting_id = 그 모아 보기에서 완료됨.
--   화면이 열려 있는 동안 1분마다 alive_at 을 남긴다. 서버는 ended_at 이 찍혔거나 alive_at 이 5분 끊기면 끝난 것으로 본다
--   (창을 그냥 닫아 ended_at 이 안 찍혀도 가고, 한 장을 오래 이야기해도 쪼개지지 않게). 판단은 notes.ts.
-- 알림 켜기/끄기는 기기마다(push_subscriptions.notes_alerts, 기본 켬) — 캘린더 알림과 따로.

-- 1) 모아 보기 한 번
CREATE TABLE IF NOT EXISTS public.team_note_meetings (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  started_by  uuid NOT NULL DEFAULT auth.uid(),
  started_at  timestamptz NOT NULL DEFAULT now(),
  ended_at    timestamptz,
  alive_at    timestamptz NOT NULL DEFAULT now()   -- 화면이 1분마다 남기는 '진행 중'(서버 시각)
);
COMMENT ON TABLE public.team_note_meetings IS '포스트잇 모아 보기 한 번 — 그 안의 완료를 알림 한 건으로 묶는다';

CREATE OR REPLACE FUNCTION public.tg_team_note_meetings_guard() RETURNS trigger
  LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF uid IS NOT NULL AND NEW.started_by IS DISTINCT FROM uid THEN
      RAISE EXCEPTION '다른 사람 이름으로 시작할 수 없습니다' USING ERRCODE = '42501';
    END IF;
    NEW.started_at := now(); NEW.ended_at := NULL; NEW.alive_at := now();
    RETURN NEW;
  END IF;
  -- 바꿀 수 있는 것은 진행 중 표시와 끝낸 시각뿐(시작한 사람만, 서버 시각. 끝낸 시각은 한 번만, 끝난 뒤엔 진행 중 표시도 멈춤)
  IF NEW.started_by IS DISTINCT FROM OLD.started_by OR NEW.started_at IS DISTINCT FROM OLD.started_at THEN
    RAISE EXCEPTION '시작한 사람·시각은 바꿀 수 없습니다' USING ERRCODE = '42501';
  END IF;
  IF uid IS NOT NULL AND uid IS DISTINCT FROM OLD.started_by THEN
    RAISE EXCEPTION '시작한 사람만 끝낼 수 있습니다' USING ERRCODE = '42501';
  END IF;
  NEW.alive_at := CASE WHEN OLD.ended_at IS NULL AND NEW.alive_at IS DISTINCT FROM OLD.alive_at THEN now() ELSE OLD.alive_at END;
  NEW.ended_at := CASE WHEN OLD.ended_at IS NOT NULL THEN OLD.ended_at WHEN NEW.ended_at IS NOT NULL THEN now() END;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.tg_team_note_meetings_guard() FROM PUBLIC, anon;
DROP TRIGGER IF EXISTS tg_team_note_meetings_guard ON public.team_note_meetings;
CREATE TRIGGER tg_team_note_meetings_guard BEFORE INSERT OR UPDATE ON public.team_note_meetings
  FOR EACH ROW EXECUTE FUNCTION public.tg_team_note_meetings_guard();

ALTER TABLE public.team_note_meetings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.team_note_meetings FROM anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.team_note_meetings TO authenticated;
GRANT ALL ON TABLE public.team_note_meetings TO service_role;
DROP POLICY IF EXISTS team_note_meetings_select ON public.team_note_meetings;
DROP POLICY IF EXISTS team_note_meetings_insert ON public.team_note_meetings;
DROP POLICY IF EXISTS team_note_meetings_update ON public.team_note_meetings;
CREATE POLICY team_note_meetings_select ON public.team_note_meetings FOR SELECT TO authenticated USING ((SELECT public.is_staff()));
CREATE POLICY team_note_meetings_insert ON public.team_note_meetings FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_staff()) AND started_by = (SELECT auth.uid()));
CREATE POLICY team_note_meetings_update ON public.team_note_meetings FOR UPDATE TO authenticated
  USING ((SELECT public.is_staff()) AND started_by = (SELECT auth.uid()))
  WITH CHECK ((SELECT public.is_staff()) AND started_by = (SELECT auth.uid()));

-- 2) 어느 모아 보기에서 완료됐나
ALTER TABLE public.team_notes ADD COLUMN IF NOT EXISTS meeting_id uuid REFERENCES public.team_note_meetings(id) ON DELETE SET NULL;
COMMENT ON COLUMN public.team_notes.meeting_id IS '모아 보기에서 완료했으면 그 모아 보기 — 알림을 모아 보기 단위로 묶는다';
-- 서버가 최근에 닫히거나 지워진 것을 찾는다(알림 판단)
CREATE INDEX IF NOT EXISTS team_notes_closed_at_idx ON public.team_notes (closed_at) WHERE closed_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS team_notes_deleted_at_idx ON public.team_notes (deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS team_note_comments_created_idx ON public.team_note_comments (created_at);

-- 트리거: 20261211120000 의 규칙 + meeting_id(완료할 때만 받고, 다시 열면 비우고, 그 밖엔 그대로)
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
  IF NEW.deleted_at IS NULL THEN
    NEW.deleted_by := NULL;
  ELSIF TG_OP = 'INSERT' OR OLD.deleted_at IS NULL THEN
    NEW.deleted_by := uid;
  ELSE
    NEW.deleted_by := OLD.deleted_by;
  END IF;
  IF NEW.status = 'open' THEN
    NEW.closed_at := NULL; NEW.closed_by := NULL; NEW.resolution := NULL; NEW.meeting_id := NULL;
  ELSIF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status THEN
    NEW.closed_at := now(); NEW.closed_by := uid;
    -- 모아 보기는 완료한 사람이 시작한 것만(남의 모아 보기에 끼워 넣지 못하게)
    IF NEW.meeting_id IS NOT NULL AND NOT EXISTS (
         SELECT 1 FROM public.team_note_meetings m WHERE m.id = NEW.meeting_id AND (uid IS NULL OR m.started_by = uid)) THEN
      NEW.meeting_id := NULL;
    END IF;
  ELSE
    NEW.closed_at := OLD.closed_at; NEW.closed_by := OLD.closed_by; NEW.meeting_id := OLD.meeting_id;
  END IF;
  NEW.updated_at := now();
  NEW.updated_by := coalesce(uid, NEW.updated_by);
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.tg_team_notes_guard() FROM PUBLIC, anon;

-- 3) 기기별 포스트잇 알림 켜기/끄기(기본 켬). 화면이 고칠 수 있는 칸에 더한다.
ALTER TABLE public.push_subscriptions ADD COLUMN IF NOT EXISTS notes_alerts boolean NOT NULL DEFAULT true;
COMMENT ON COLUMN public.push_subscriptions.notes_alerts IS '포스트잇 알림(내 포스트잇에 남이 댓글·완료·삭제) 켜기/끄기';
GRANT UPDATE (notes_alerts) ON TABLE public.push_subscriptions TO authenticated;
