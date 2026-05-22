-- Teacher first-login: skip course ID + welcome after first time
ALTER TABLE public.teachers
  ADD COLUMN IF NOT EXISTS course_code_verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS onboarding_completed_at timestamptz;

ALTER TABLE public.teachers
  ADD COLUMN IF NOT EXISTS course_code_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS onboarding_completed boolean NOT NULL DEFAULT false;

-- Portal-wide audit log (teachers, admins, superadmin)
CREATE TABLE IF NOT EXISTS public.portal_audit_log (
  id bigserial PRIMARY KEY,
  actor_id text NOT NULL,
  actor_name text,
  actor_role text NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  summary text NOT NULL,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS portal_audit_log_created_at_idx
  ON public.portal_audit_log (created_at DESC);

ALTER TABLE public.portal_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS portal_audit_log_service ON public.portal_audit_log;
CREATE POLICY portal_audit_log_service ON public.portal_audit_log
  FOR ALL USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.log_portal_audit(
  p_actor_id text,
  p_actor_name text,
  p_actor_role text,
  p_action text,
  p_entity_type text,
  p_entity_id text,
  p_summary text,
  p_details jsonb DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
BEGIN
  INSERT INTO public.portal_audit_log (
    actor_id, actor_name, actor_role,
    action, entity_type, entity_id, summary, details
  )
  VALUES (
    coalesce(nullif(trim(p_actor_id), ''), 'system'),
    p_actor_name,
    coalesce(nullif(trim(p_actor_role), ''), 'system'),
    coalesce(nullif(trim(p_action), ''), 'action'),
    coalesce(nullif(trim(p_entity_type), ''), 'unknown'),
    p_entity_id,
    coalesce(nullif(trim(p_summary), ''), 'Portal action'),
    p_details
  );
END;
$$;

DROP FUNCTION IF EXISTS public.teacher_login(text, text);

CREATE OR REPLACE FUNCTION public.teacher_login(p_teacher_id text, p_password text)
RETURNS TABLE (
  teacher_id text,
  name text,
  subject_theme text,
  subject_title text,
  course_code text,
  course_code_verified boolean,
  onboarding_completed boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO public
AS $$
  SELECT
    t.teacher_id,
    t.full_name AS name,
    t.subject_theme,
    s.title AS subject_title,
    s.code AS course_code,
    t.course_code_verified,
    t.onboarding_completed
  FROM public.teachers t
  JOIN public.subjects s ON s.theme = t.subject_theme
  WHERE upper(trim(t.teacher_id)) = upper(trim(p_teacher_id))
    AND t.password = p_password
    AND t.is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.teacher_confirm_course_code(
  p_teacher_id text,
  p_course_code text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
BEGIN
  IF NOT public.teacher_verify_course_code(p_teacher_id, p_course_code) THEN
    RETURN false;
  END IF;

  UPDATE public.teachers
  SET course_code_verified = true, course_code_verified_at = now()
  WHERE upper(trim(teacher_id)) = upper(trim(p_teacher_id))
    AND course_code_verified = false;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_teacher_onboarding(p_teacher_id text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
BEGIN
  UPDATE public.teachers
  SET onboarding_completed = true, onboarding_completed_at = now()
  WHERE upper(trim(teacher_id)) = upper(trim(p_teacher_id))
    AND onboarding_completed = false;

  RETURN FOUND;
END;
$$;

DROP FUNCTION IF EXISTS public.teacher_save_recommendation(bigint, text, text);

CREATE OR REPLACE FUNCTION public.teacher_save_recommendation(
  p_admission_id bigint,
  p_subject_theme text,
  p_recommendation text,
  p_actor_id text DEFAULT NULL,
  p_actor_name text DEFAULT NULL,
  p_actor_role text DEFAULT 'teacher'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
BEGIN
  INSERT INTO public.student_recommendations (admission_id, subject_theme, recommendation, updated_at)
  VALUES (p_admission_id, p_subject_theme, coalesce(p_recommendation, ''), now())
  ON CONFLICT (admission_id, subject_theme)
  DO UPDATE SET
    recommendation = excluded.recommendation,
    updated_at = now();

  PERFORM public.log_portal_audit(
    p_actor_id,
    p_actor_name,
    p_actor_role,
    'save',
    'recommendation',
    p_admission_id::text || ':' || p_subject_theme,
    format('Saved recommendation for student %s (%s)', p_admission_id, p_subject_theme),
    jsonb_build_object(
      'admission_id', p_admission_id,
      'subject_theme', p_subject_theme,
      'recommendation_length', length(trim(coalesce(p_recommendation, '')))
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_save_student_grade(
  p_admission_id bigint,
  p_subject_theme text,
  p_component text,
  p_score numeric,
  p_changed_by text DEFAULT 'system',
  p_changed_by_name text DEFAULT NULL,
  p_changed_by_role text DEFAULT 'admin'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_old numeric;
BEGIN
  SELECT g.score INTO v_old
  FROM public.student_grades g
  WHERE g.admission_id = p_admission_id
    AND g.subject_theme = p_subject_theme
    AND g.component = p_component;

  INSERT INTO public.student_grades (admission_id, subject_theme, component, score)
  VALUES (p_admission_id, p_subject_theme, p_component, p_score)
  ON CONFLICT (admission_id, subject_theme, component)
  DO UPDATE SET score = excluded.score;

  IF v_old IS DISTINCT FROM p_score THEN
    INSERT INTO public.grade_change_log (
      admission_id, subject_theme, component,
      old_score, new_score,
      changed_by, changed_by_name, changed_by_role
    )
    VALUES (
      p_admission_id, p_subject_theme, p_component,
      v_old, p_score,
      coalesce(nullif(trim(p_changed_by), ''), 'system'),
      p_changed_by_name,
      coalesce(nullif(trim(p_changed_by_role), ''), 'admin')
    );

    PERFORM public.log_portal_audit(
      coalesce(nullif(trim(p_changed_by), ''), 'system'),
      p_changed_by_name,
      coalesce(nullif(trim(p_changed_by_role), ''), 'admin'),
      'update',
      'grade',
      p_admission_id::text || ':' || p_subject_theme || ':' || p_component,
      format(
        'Grade %s for student %s (%s): %s → %s',
        p_component,
        p_admission_id,
        p_subject_theme,
        coalesce(v_old::text, '—'),
        coalesce(p_score::text, 'NG')
      ),
      jsonb_build_object(
        'admission_id', p_admission_id,
        'subject_theme', p_subject_theme,
        'component', p_component,
        'old_score', v_old,
        'new_score', p_score
      )
    );
  END IF;
END;
$$;

DROP FUNCTION IF EXISTS public.superadmin_upsert_teacher(text, text, text, text, boolean);

CREATE OR REPLACE FUNCTION public.superadmin_upsert_teacher(
  p_teacher_id text,
  p_password text,
  p_full_name text,
  p_subject_theme text,
  p_is_active boolean DEFAULT true,
  p_actor_id text DEFAULT 'superadmin',
  p_actor_name text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.teachers
    WHERE upper(trim(teacher_id)) = upper(trim(p_teacher_id))
  ) INTO v_exists;

  INSERT INTO public.teachers (teacher_id, password, full_name, subject_theme, is_active)
  VALUES (
    upper(trim(p_teacher_id)),
    p_password,
    trim(p_full_name),
    p_subject_theme,
    coalesce(p_is_active, true)
  )
  ON CONFLICT (teacher_id) DO UPDATE SET
    password = excluded.password,
    full_name = excluded.full_name,
    subject_theme = excluded.subject_theme,
    is_active = excluded.is_active;

  PERFORM public.log_portal_audit(
    p_actor_id,
    p_actor_name,
    'superadmin',
    CASE WHEN v_exists THEN 'update' ELSE 'create' END,
    'teacher',
    upper(trim(p_teacher_id)),
    format(
      '%s teacher %s (%s)',
      CASE WHEN v_exists THEN 'Updated' ELSE 'Created' END,
      trim(p_full_name),
      upper(trim(p_teacher_id))
    ),
    jsonb_build_object(
      'teacher_id', upper(trim(p_teacher_id)),
      'subject_theme', p_subject_theme,
      'is_active', coalesce(p_is_active, true)
    )
  );
END;
$$;

DROP FUNCTION IF EXISTS public.superadmin_delete_teacher(text);

CREATE OR REPLACE FUNCTION public.superadmin_delete_teacher(
  p_teacher_id text,
  p_actor_id text DEFAULT 'superadmin',
  p_actor_name text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
BEGIN
  DELETE FROM public.teachers
  WHERE upper(trim(teacher_id)) = upper(trim(p_teacher_id));

  PERFORM public.log_portal_audit(
    p_actor_id,
    p_actor_name,
    'superadmin',
    'delete',
    'teacher',
    upper(trim(p_teacher_id)),
    format('Deleted teacher %s', upper(trim(p_teacher_id))),
    jsonb_build_object('teacher_id', upper(trim(p_teacher_id)))
  );
END;
$$;

DROP FUNCTION IF EXISTS public.superadmin_upsert_admin(text, text, text, text[], boolean);

CREATE OR REPLACE FUNCTION public.superadmin_upsert_admin(
  p_admin_id text,
  p_password text,
  p_full_name text,
  p_permissions text[],
  p_is_active boolean DEFAULT true,
  p_actor_id text DEFAULT 'superadmin',
  p_actor_name text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
DECLARE
  v_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.portal_admins
    WHERE upper(trim(admin_id)) = upper(trim(p_admin_id))
      AND is_superadmin = false
  ) INTO v_exists;

  INSERT INTO public.portal_admins (admin_id, password, full_name, permissions, is_superadmin, is_active)
  VALUES (
    upper(trim(p_admin_id)),
    p_password,
    trim(p_full_name),
    coalesce(p_permissions, '{}'),
    false,
    coalesce(p_is_active, true)
  )
  ON CONFLICT (admin_id) DO UPDATE SET
    password = excluded.password,
    full_name = excluded.full_name,
    permissions = excluded.permissions,
    is_active = excluded.is_active
  WHERE portal_admins.is_superadmin = false;

  PERFORM public.log_portal_audit(
    p_actor_id,
    p_actor_name,
    'superadmin',
    CASE WHEN v_exists THEN 'update' ELSE 'create' END,
    'admin',
    upper(trim(p_admin_id)),
    format(
      '%s admin %s (%s)',
      CASE WHEN v_exists THEN 'Updated' ELSE 'Created' END,
      trim(p_full_name),
      upper(trim(p_admin_id))
    ),
    jsonb_build_object(
      'admin_id', upper(trim(p_admin_id)),
      'permissions', coalesce(p_permissions, '{}'),
      'is_active', coalesce(p_is_active, true)
    )
  );
END;
$$;

DROP FUNCTION IF EXISTS public.superadmin_delete_admin(text);

CREATE OR REPLACE FUNCTION public.superadmin_delete_admin(
  p_admin_id text,
  p_actor_id text DEFAULT 'superadmin',
  p_actor_name text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $$
BEGIN
  DELETE FROM public.portal_admins
  WHERE upper(trim(admin_id)) = upper(trim(p_admin_id))
    AND is_superadmin = false;

  PERFORM public.log_portal_audit(
    p_actor_id,
    p_actor_name,
    'superadmin',
    'delete',
    'admin',
    upper(trim(p_admin_id)),
    format('Deleted admin %s', upper(trim(p_admin_id))),
    jsonb_build_object('admin_id', upper(trim(p_admin_id)))
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.superadmin_dashboard_stats()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO public
AS $$
  SELECT jsonb_build_object(
    'total_grade_changes', (SELECT count(*)::int FROM public.grade_change_log),
    'changes_last_7_days', (
      SELECT count(*)::int FROM public.grade_change_log
      WHERE created_at >= now() - interval '7 days'
    ),
    'active_teachers', (SELECT count(*)::int FROM public.teachers WHERE is_active = true),
    'recommendations_written', (
      SELECT count(*)::int FROM public.student_recommendations
      WHERE length(trim(recommendation)) > 0
    ),
    'portal_actions', (SELECT count(*)::int FROM public.portal_audit_log),
    'portal_actions_last_7_days', (
      SELECT count(*)::int FROM public.portal_audit_log
      WHERE created_at >= now() - interval '7 days'
    ),
    'by_role', (
      SELECT coalesce(jsonb_object_agg(changed_by_role, cnt), '{}'::jsonb)
      FROM (
        SELECT changed_by_role, count(*)::int AS cnt
        FROM public.grade_change_log
        GROUP BY changed_by_role
      ) r
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.superadmin_list_portal_activity(p_limit int DEFAULT 40)
RETURNS TABLE (
  id bigint,
  actor_id text,
  actor_name text,
  actor_role text,
  action text,
  entity_type text,
  entity_id text,
  summary text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO public
AS $$
  SELECT
    l.id,
    l.actor_id,
    l.actor_name,
    l.actor_role,
    l.action,
    l.entity_type,
    l.entity_id,
    l.summary,
    l.created_at
  FROM public.portal_audit_log l
  ORDER BY l.created_at DESC
  LIMIT greatest(1, least(coalesce(p_limit, 40), 200));
$$;

GRANT EXECUTE ON FUNCTION public.log_portal_audit(text, text, text, text, text, text, text, jsonb) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.teacher_confirm_course_code(text, text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.complete_teacher_onboarding(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.teacher_save_recommendation(bigint, text, text, text, text, text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.superadmin_list_portal_activity(int) TO anon, authenticated, service_role;
