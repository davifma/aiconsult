CREATE OR REPLACE FUNCTION public.handle_auth_user_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    identity_id uuid;
BEGIN
    INSERT INTO public."identity" (auth_subject, email, display_name)
    VALUES (
        NEW.id::text,
        NEW.email,
        NULLIF(NEW.raw_user_meta_data ->> 'display_name', '')
    )
    ON CONFLICT (auth_subject) DO UPDATE
        SET email = EXCLUDED.email
    RETURNING id INTO identity_id;

    INSERT INTO public.user_locale_preference (identity_id, language)
    VALUES (identity_id, 'pt-BR')
    ON CONFLICT (identity_id) DO NOTHING;

    RETURN NEW;
END
$function$;

CREATE TRIGGER on_auth_user_created_identity
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_auth_user_created();

ALTER TABLE public."identity" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_locale_preference ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultant_registration ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inclusion_permission ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permission_grant ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE
    public."identity",
    public.user_locale_preference,
    public.consultant_registration,
    public.inclusion_permission,
    public.permission_grant
TO authenticated;

CREATE POLICY identity_select_own
    ON public."identity"
    FOR SELECT
    TO authenticated
    USING (auth_subject = (SELECT auth.uid()::text));

CREATE POLICY user_locale_preference_select_own
    ON public.user_locale_preference
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public."identity" i
            WHERE i.id = user_locale_preference.identity_id
              AND i.auth_subject = (SELECT auth.uid()::text)
        )
    );

CREATE POLICY consultant_registration_select_own
    ON public.consultant_registration
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public."identity" i
            WHERE i.id = consultant_registration.identity_id
              AND i.auth_subject = (SELECT auth.uid()::text)
        )
    );

CREATE POLICY inclusion_permission_select_own
    ON public.inclusion_permission
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public."identity" i
            WHERE i.id = inclusion_permission.identity_id
              AND i.auth_subject = (SELECT auth.uid()::text)
        )
    );

CREATE POLICY permission_grant_select_related
    ON public.permission_grant
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public."identity" i
            WHERE i.id = permission_grant.grantee_identity_id
              AND i.auth_subject = (SELECT auth.uid()::text)
        )
        OR EXISTS (
            SELECT 1
            FROM public."identity" i
            WHERE i.id = permission_grant.grantor_identity_id
              AND i.auth_subject = (SELECT auth.uid()::text)
        )
    );

CREATE OR REPLACE FUNCTION public.initial_consultant_setup_available()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
    SELECT NOT EXISTS (
        SELECT 1
        FROM public.consultant_registration
        WHERE status = 'active'
    )
$function$;

REVOKE ALL ON FUNCTION public.initial_consultant_setup_available() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.initial_consultant_setup_available()
    TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.current_consultant_status()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    subject text := auth.uid()::text;
    identity_record record;
BEGIN
    IF subject IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';
    END IF;

    SELECT i.id, i.email, i.display_name, i.locale
    INTO identity_record
    FROM public."identity" i
    WHERE i.auth_subject = subject
      AND i.status = 'active';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Identity is not available'
            USING ERRCODE = '42501';
    END IF;

    RETURN jsonb_build_object(
        'identity',
        jsonb_build_object(
            'id', identity_record.id,
            'email', identity_record.email,
            'display_name', identity_record.display_name,
            'locale', identity_record.locale
        ),
        'is_consultant',
        EXISTS (
            SELECT 1
            FROM public.consultant_registration cr
            WHERE cr.identity_id = identity_record.id
              AND cr.status = 'active'
        ),
        'can_invite_consultants',
        EXISTS (
            SELECT 1
            FROM public.inclusion_permission ip
            WHERE ip.identity_id = identity_record.id
              AND ip.status = 'active'
        ),
        'setup_available',
        public.initial_consultant_setup_available()
    );
END
$function$;

REVOKE ALL ON FUNCTION public.current_consultant_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_consultant_status() TO authenticated;

CREATE OR REPLACE FUNCTION public.bootstrap_first_consultant(p_auth_subject uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    identity_record record;
    registration_id uuid;
    permission_grant_id uuid;
BEGIN
    PERFORM pg_catalog.pg_advisory_xact_lock(20261210, 1);

    IF EXISTS (
        SELECT 1
        FROM public.consultant_registration
        WHERE status = 'active'
    ) THEN
        RAISE EXCEPTION 'Initial consultant setup is already complete'
            USING ERRCODE = '23505';
    END IF;

    SELECT i.id, i.auth_subject
    INTO identity_record
    FROM public."identity" i
    WHERE i.auth_subject = p_auth_subject::text
      AND i.status = 'active'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Authenticated identity is not available'
            USING ERRCODE = '42501';
    END IF;

    INSERT INTO public.consultant_registration (identity_id)
    VALUES (identity_record.id)
    RETURNING id INTO registration_id;

    INSERT INTO public.inclusion_permission (
        identity_id,
        status,
        current_grantor_id
    )
    VALUES (identity_record.id, 'active', NULL);

    INSERT INTO public.permission_grant (
        grantor_identity_id,
        grantee_identity_id,
        permission_kind,
        status
    )
    VALUES (
        NULL,
        identity_record.id,
        'inclusion_consultants',
        'active'
    )
    RETURNING id INTO permission_grant_id;

    RETURN jsonb_build_object(
        'identity_id', identity_record.id,
        'consultant_registration_id', registration_id,
        'permission_grant_id', permission_grant_id
    );
END
$function$;

REVOKE ALL ON FUNCTION public.bootstrap_first_consultant(uuid)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bootstrap_first_consultant(uuid)
    TO service_role;
