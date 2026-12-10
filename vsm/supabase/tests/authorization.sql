\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'identity',
    'consultant_registration',
    'user_locale_preference'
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
  END LOOP;
END
$$;

INSERT INTO public."identity" (id, auth_subject, email, status)
VALUES
  (
    '00000000-0000-4000-8000-000000000011',
    '00000000-0000-4000-8000-000000000101',
    'rls-one@example.invalid',
    'active'
  ),
  (
    '00000000-0000-4000-8000-000000000012',
    '00000000-0000-4000-8000-000000000102',
    'rls-two@example.invalid',
    'active'
  );

INSERT INTO public.consultant_registration (id, identity_id, status)
VALUES
  (
    '00000000-0000-4000-8000-000000000021',
    '00000000-0000-4000-8000-000000000011',
    'active'
  ),
  (
    '00000000-0000-4000-8000-000000000022',
    '00000000-0000-4000-8000-000000000012',
    'active'
  );

INSERT INTO public.user_locale_preference (identity_id, language)
VALUES
  ('00000000-0000-4000-8000-000000000011', 'pt-BR'),
  ('00000000-0000-4000-8000-000000000012', 'pt-BR');

GRANT SELECT ON TABLE
  public."identity",
  public.consultant_registration,
  public.user_locale_preference
TO anon, authenticated;

SET LOCAL ROLE anon;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public."identity") THEN
    RAISE EXCEPTION 'Anonymous role must not read identity data';
  END IF;
  IF EXISTS (SELECT 1 FROM public.consultant_registration) THEN
    RAISE EXCEPTION 'Anonymous role must not read consultant registrations';
  END IF;
  IF EXISTS (SELECT 1 FROM public.user_locale_preference) THEN
    RAISE EXCEPTION 'Anonymous role must not read locale preferences';
  END IF;
END
$$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public."identity"
    WHERE auth_subject = '00000000-0000-4000-8000-000000000101'
  ) THEN
    RAISE EXCEPTION 'An authenticated identity must read its own identity';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.consultant_registration
    WHERE identity_id = '00000000-0000-4000-8000-000000000011'
  ) THEN
    RAISE EXCEPTION 'An authenticated identity must read its own consultant registration';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.user_locale_preference
    WHERE identity_id = '00000000-0000-4000-8000-000000000011'
  ) THEN
    RAISE EXCEPTION 'An authenticated identity must read its own locale preference';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public."identity"
    WHERE auth_subject = '00000000-0000-4000-8000-000000000102'
  ) THEN
    RAISE EXCEPTION 'An authenticated identity must not read another identity';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.consultant_registration
    WHERE identity_id = '00000000-0000-4000-8000-000000000012'
  ) THEN
    RAISE EXCEPTION 'An authenticated identity must not read another consultant registration';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.user_locale_preference
    WHERE identity_id = '00000000-0000-4000-8000-000000000012'
  ) THEN
    RAISE EXCEPTION 'An authenticated identity must not read another identity locale';
  END IF;
END
$$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public."identity"
    WHERE auth_subject = '00000000-0000-4000-8000-000000000101'
  ) THEN
    RAISE EXCEPTION 'Cross-identity access must be denied in both directions';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.consultant_registration
    WHERE identity_id = '00000000-0000-4000-8000-000000000011'
  ) THEN
    RAISE EXCEPTION 'Consultant registrations must be isolated by identity';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.user_locale_preference
    WHERE identity_id = '00000000-0000-4000-8000-000000000011'
  ) THEN
    RAISE EXCEPTION 'Locale preferences must be isolated by identity';
  END IF;
END
$$;
RESET ROLE;

ROLLBACK;
\echo 'RLS negative tests passed; all test rows and temporary grants were rolled back.'
