\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'identity',
    'user_locale_preference',
    'consultant_registration',
    'inclusion_permission',
    'permission_grant'
  ]
  LOOP
    IF to_regclass(format('public.%I', table_name)) IS NULL THEN
      RAISE EXCEPTION 'Expected protected table public.% to exist', table_name;
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relname = table_name
        AND c.relrowsecurity
    ) THEN
      RAISE EXCEPTION 'Row Level Security must be enabled for public.%', table_name;
    END IF;

    IF has_table_privilege('anon', format('public.%I', table_name), 'SELECT') THEN
      RAISE EXCEPTION 'Anonymous role must not read public.%', table_name;
    END IF;
  END LOOP;

  IF has_function_privilege(
    'authenticated',
    'public.bootstrap_first_consultant(uuid)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'Authenticated users must not execute the privileged bootstrap RPC';
  END IF;
END
$$;

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES (
  '00000000-0000-4000-8000-000000000201',
  'auth-trigger@example.invalid',
  '{"display_name":"Identidade sintética"}'
);

DO $$
DECLARE
  created_identity_id uuid;
BEGIN
  SELECT i.id
  INTO created_identity_id
  FROM public."identity" i
  WHERE i.auth_subject = '00000000-0000-4000-8000-000000000201'
    AND i.email = 'auth-trigger@example.invalid'
    AND i.display_name = 'Identidade sintética';

  IF created_identity_id IS NULL THEN
    RAISE EXCEPTION 'Supabase Auth signup must persist the matching identity';
  END IF;
  IF NOT EXISTS (
    SELECT 1
    FROM public.user_locale_preference
    WHERE identity_id = created_identity_id
      AND language = 'pt-BR'
  ) THEN
    RAISE EXCEPTION 'Auth signup must create the default pt-BR locale preference';
  END IF;
END
$$;

INSERT INTO public."identity" (id, auth_subject, email, display_name)
VALUES
  (
    '00000000-0000-4000-8000-000000000011',
    '00000000-0000-4000-8000-000000000101',
    'bootstrap-one@example.invalid',
    'Consultor sintético'
  ),
  (
    '00000000-0000-4000-8000-000000000012',
    '00000000-0000-4000-8000-000000000102',
    'bootstrap-two@example.invalid',
    'Outra identidade sintética'
  );

INSERT INTO public.user_locale_preference (identity_id, language)
VALUES
  ('00000000-0000-4000-8000-000000000011', 'pt-BR'),
  ('00000000-0000-4000-8000-000000000012', 'pt-BR');

SET LOCAL ROLE anon;
DO $$
BEGIN
  IF public.initial_consultant_setup_available() IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Initial consultant setup must be available before bootstrap';
  END IF;
END
$$;
RESET ROLE;

SET LOCAL ROLE service_role;
SELECT public.bootstrap_first_consultant(
  '00000000-0000-4000-8000-000000000101'
);
RESET ROLE;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.inclusion_permission
    WHERE identity_id = '00000000-0000-4000-8000-000000000011'
      AND status = 'active'
      AND current_grantor_id IS NULL
  ) THEN
    RAISE EXCEPTION 'The initial permission must be an active origin without a grantor';
  END IF;
  IF NOT EXISTS (
    SELECT 1
    FROM public.permission_grant
    WHERE grantee_identity_id = '00000000-0000-4000-8000-000000000011'
      AND permission_kind = 'inclusion_consultants'
      AND status = 'active'
      AND grantor_identity_id IS NULL
  ) THEN
    RAISE EXCEPTION 'The initial permission grant must preserve its origin';
  END IF;
END
$$;

SET LOCAL ROLE service_role;
DO $$
DECLARE
  duplicate_rejected boolean := false;
BEGIN
  BEGIN
    PERFORM public.bootstrap_first_consultant(
      '00000000-0000-4000-8000-000000000102'
    );
  EXCEPTION WHEN unique_violation THEN
    duplicate_rejected := true;
  END;

  IF NOT duplicate_rejected THEN
    RAISE EXCEPTION 'Bootstrap must reject a second consultant origin';
  END IF;
END
$$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000101',
  true
);
DO $$
DECLARE
  status jsonb;
BEGIN
  IF (SELECT count(*) FROM public."identity") <> 1 THEN
    RAISE EXCEPTION 'Authenticated identity must not read another identity';
  END IF;
  IF (SELECT count(*) FROM public.consultant_registration) <> 1 THEN
    RAISE EXCEPTION 'First consultant registration must be visible to its owner';
  END IF;
  IF (SELECT count(*) FROM public.inclusion_permission) <> 1 THEN
    RAISE EXCEPTION 'Initial permission must be visible to its owner';
  END IF;
  IF (SELECT count(*) FROM public.permission_grant) <> 1 THEN
    RAISE EXCEPTION 'Initial permission grant must be visible to its owner';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM public.inclusion_permission
    WHERE identity_id = '00000000-0000-4000-8000-000000000012'
  ) THEN
    RAISE EXCEPTION 'Another identity must not read the initial permission';
  END IF;

  status := public.current_consultant_status();
  IF status->>'is_consultant' IS DISTINCT FROM 'true'
     OR status->>'can_invite_consultants' IS DISTINCT FROM 'true'
     OR status->>'setup_available' IS DISTINCT FROM 'false' THEN
    RAISE EXCEPTION 'Consultant status must reflect the committed origin';
  END IF;
END
$$;
RESET ROLE;

ROLLBACK;
\echo 'First-consultant bootstrap, RLS and origin tests passed; all rows were rolled back.'
