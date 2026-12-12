-- Recorte 4 / Entrega 4.1 (T027 Parcela A): persistência de convites individuais
-- de plataforma para novos consultores, com RLS estrita e RPCs transacionais.
-- Garante: vinculação de identidade do destinatário (AC6), uso único, respeito a
-- validade e revogação pelo emissor autorizado (FR-009, FR-031 a FR-031B),
-- ausência de herança de clientes/jornadas (AC13) e ausência de concessão
-- automática da permissão adicional de incluir consultores (FR-007-02).

CREATE TABLE public.platform_invitation (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    issuer_identity_id uuid NOT NULL REFERENCES public."identity"(id),
    invited_email text NOT NULL
        CONSTRAINT platform_invitation_email_check
        CHECK (
            char_length(invited_email) BETWEEN 3 AND 254
            AND invited_email = lower(btrim(invited_email))
            AND invited_email LIKE '%@%.%'
        ),
    invited_identity_id uuid REFERENCES public."identity"(id),
    token_hash text NOT NULL UNIQUE
        CONSTRAINT platform_invitation_token_hash_check
        CHECK (char_length(token_hash) = 64 AND token_hash ~ '^[0-9a-f]{64}$'),
    status text NOT NULL DEFAULT 'pending'
        CONSTRAINT platform_invitation_status_check
        CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    accepted_at timestamptz,
    revoked_at timestamptz,
    revoked_by_identity_id uuid REFERENCES public."identity"(id),
    CONSTRAINT platform_invitation_expiry_after_creation_check
        CHECK (expires_at > created_at),
    CONSTRAINT platform_invitation_state_timestamps_check
        CHECK (
            (status = 'pending'  AND accepted_at IS NULL AND revoked_at IS NULL AND invited_identity_id IS NULL)
            OR (status = 'accepted' AND accepted_at IS NOT NULL AND revoked_at IS NULL AND invited_identity_id IS NOT NULL)
            OR (status = 'revoked'  AND revoked_at IS NOT NULL AND accepted_at IS NULL)
            OR (status = 'expired'  AND accepted_at IS NULL AND revoked_at IS NULL)
        )
);

CREATE INDEX platform_invitation_issuer_created_idx
    ON public.platform_invitation (issuer_identity_id, created_at DESC);

CREATE UNIQUE INDEX platform_invitation_one_pending_per_email_idx
    ON public.platform_invitation (invited_email)
    WHERE status = 'pending';

REVOKE ALL ON TABLE public.platform_invitation
    FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.platform_invitation ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.platform_invitation TO authenticated;

CREATE POLICY platform_invitation_select_issuer
    ON public.platform_invitation
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public."identity" i
            JOIN public.consultant_registration cr
              ON cr.identity_id = i.id
             AND cr.status = 'active'
            WHERE i.id = platform_invitation.issuer_identity_id
              AND i.auth_subject = (SELECT auth.uid()::text)
              AND i.status = 'active'
        )
    );

CREATE OR REPLACE FUNCTION public._require_inclusion_permission_identity_id()
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_identity_id uuid := public._require_active_consultant_identity_id();
    v_has_permission boolean;
BEGIN
    SELECT EXISTS (
        SELECT 1
        FROM public.inclusion_permission ip
        WHERE ip.identity_id = v_identity_id
          AND ip.status = 'active'
    )
    INTO v_has_permission;

    IF NOT v_has_permission THEN
        RAISE EXCEPTION 'inclusion_permission_required'
            USING ERRCODE = '42501';
    END IF;

    RETURN v_identity_id;
END
$function$;

REVOKE ALL ON FUNCTION public._require_inclusion_permission_identity_id()
    FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public._mask_email_hint(p_email text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $function$
DECLARE
    v_at integer := strpos(p_email, '@');
    v_local text;
    v_domain text;
BEGIN
    IF v_at <= 1 THEN
        RETURN '***';
    END IF;
    v_local := substring(p_email FROM 1 FOR v_at - 1);
    v_domain := substring(p_email FROM v_at + 1);
    RETURN left(v_local, 1) || '***@' || v_domain;
END
$function$;

REVOKE ALL ON FUNCTION public._mask_email_hint(text)
    FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.list_platform_invitations()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_identity_id uuid := public._require_inclusion_permission_identity_id();
    v_items jsonb;
BEGIN
    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', pi.id,
                'invited_email', pi.invited_email,
                'status', CASE
                    WHEN pi.status = 'pending' AND pi.expires_at <= now() THEN 'expired'
                    ELSE pi.status
                END,
                'expires_at', pi.expires_at,
                'created_at', pi.created_at,
                'accepted_at', pi.accepted_at,
                'revoked_at', pi.revoked_at
            )
            ORDER BY pi.created_at DESC, pi.id DESC
        ),
        '[]'::jsonb
    )
    INTO v_items
    FROM public.platform_invitation pi
    WHERE pi.issuer_identity_id = v_identity_id;

    RETURN v_items;
END
$function$;

REVOKE ALL ON FUNCTION public.list_platform_invitations() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_platform_invitations() TO authenticated;

CREATE OR REPLACE FUNCTION public.create_platform_invitation(
    p_invited_email text,
    p_token_hash text,
    p_expires_in_hours integer DEFAULT 72
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_issuer_id uuid := public._require_inclusion_permission_identity_id();
    v_email text := lower(btrim(COALESCE(p_invited_email, '')));
    v_token_hash text := lower(btrim(COALESCE(p_token_hash, '')));
    v_now timestamptz := now();
    v_expires_at timestamptz;
    v_created record;
BEGIN
    IF char_length(v_email) < 3
       OR char_length(v_email) > 254
       OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
        RAISE EXCEPTION 'invalid_invited_email'
            USING ERRCODE = '22023';
    END IF;

    IF char_length(v_token_hash) <> 64 OR v_token_hash !~ '^[0-9a-f]{64}$' THEN
        RAISE EXCEPTION 'invalid_invitation_token'
            USING ERRCODE = '22023';
    END IF;

    IF p_expires_in_hours IS NULL OR p_expires_in_hours < 1 OR p_expires_in_hours > 720 THEN
        RAISE EXCEPTION 'invalid_invitation_expiry'
            USING ERRCODE = '22023';
    END IF;

    PERFORM pg_catalog.pg_advisory_xact_lock(20261211, pg_catalog.hashtext(v_email));

    IF EXISTS (
        SELECT 1
        FROM public."identity" i
        JOIN public.consultant_registration cr
          ON cr.identity_id = i.id
         AND cr.status = 'active'
        WHERE lower(btrim(i.email)) = v_email
          AND i.status = 'active'
    ) THEN
        RAISE EXCEPTION 'already_active_consultant'
            USING ERRCODE = '23505';
    END IF;

    -- Transiciona convites pendentes já vencidos para 'expired' antes de validar unicidade.
    UPDATE public.platform_invitation
    SET status = 'expired'
    WHERE invited_email = v_email
      AND status = 'pending'
      AND expires_at <= v_now;

    IF EXISTS (
        SELECT 1
        FROM public.platform_invitation
        WHERE invited_email = v_email
          AND status = 'pending'
          AND expires_at > v_now
    ) THEN
        RAISE EXCEPTION 'duplicate_pending_invitation'
            USING ERRCODE = '23505';
    END IF;

    v_expires_at := v_now + make_interval(hours => p_expires_in_hours);

    INSERT INTO public.platform_invitation (
        issuer_identity_id,
        invited_email,
        token_hash,
        status,
        expires_at,
        created_at
    )
    VALUES (
        v_issuer_id,
        v_email,
        v_token_hash,
        'pending',
        v_expires_at,
        v_now
    )
    RETURNING id, invited_email, status, expires_at, created_at, accepted_at, revoked_at
    INTO v_created;

    RETURN jsonb_build_object(
        'id', v_created.id,
        'invited_email', v_created.invited_email,
        'status', v_created.status,
        'expires_at', v_created.expires_at,
        'created_at', v_created.created_at,
        'accepted_at', v_created.accepted_at,
        'revoked_at', v_created.revoked_at
    );
END
$function$;

REVOKE ALL ON FUNCTION public.create_platform_invitation(text, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_platform_invitation(text, text, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.revoke_platform_invitation(p_invitation_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_issuer_id uuid := public._require_inclusion_permission_identity_id();
    v_inv record;
    v_now timestamptz := now();
BEGIN
    IF p_invitation_id IS NULL THEN
        RAISE EXCEPTION 'invalid_invitation_id'
            USING ERRCODE = '22023';
    END IF;

    SELECT id, issuer_identity_id, invited_email, status, expires_at, created_at, accepted_at, revoked_at
    INTO v_inv
    FROM public.platform_invitation
    WHERE id = p_invitation_id
    FOR UPDATE;

    IF NOT FOUND OR v_inv.issuer_identity_id <> v_issuer_id THEN
        RAISE EXCEPTION 'invitation_issuer_required'
            USING ERRCODE = '42501';
    END IF;

    IF v_inv.status = 'accepted' THEN
        RAISE EXCEPTION 'invitation_already_accepted'
            USING ERRCODE = '23505';
    END IF;

    IF v_inv.status = 'revoked' THEN
        RAISE EXCEPTION 'invitation_already_revoked'
            USING ERRCODE = '23505';
    END IF;

    IF v_inv.status = 'expired' OR v_inv.expires_at <= v_now THEN
        IF v_inv.status = 'pending' THEN
            UPDATE public.platform_invitation
            SET status = 'expired'
            WHERE id = v_inv.id;
        END IF;
        RAISE EXCEPTION 'invitation_expired'
            USING ERRCODE = '23505';
    END IF;

    UPDATE public.platform_invitation
    SET status = 'revoked',
        revoked_at = v_now,
        revoked_by_identity_id = v_issuer_id
    WHERE id = v_inv.id
    RETURNING id, invited_email, status, expires_at, created_at, accepted_at, revoked_at
    INTO v_inv;

    RETURN jsonb_build_object(
        'id', v_inv.id,
        'invited_email', v_inv.invited_email,
        'status', v_inv.status,
        'expires_at', v_inv.expires_at,
        'created_at', v_inv.created_at,
        'accepted_at', v_inv.accepted_at,
        'revoked_at', v_inv.revoked_at
    );
END
$function$;

REVOKE ALL ON FUNCTION public.revoke_platform_invitation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_platform_invitation(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.preview_platform_invitation(p_token_hash text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_token_hash text := lower(btrim(COALESCE(p_token_hash, '')));
    v_inv record;
    v_effective_status text;
BEGIN
    IF char_length(v_token_hash) <> 64 OR v_token_hash !~ '^[0-9a-f]{64}$' THEN
        RETURN jsonb_build_object(
            'valid', false,
            'status', 'invalid',
            'invited_email_hint', NULL,
            'expires_at', NULL
        );
    END IF;

    SELECT invited_email, status, expires_at
    INTO v_inv
    FROM public.platform_invitation
    WHERE token_hash = v_token_hash;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'valid', false,
            'status', 'invalid',
            'invited_email_hint', NULL,
            'expires_at', NULL
        );
    END IF;

    v_effective_status := CASE
        WHEN v_inv.status = 'pending' AND v_inv.expires_at <= now() THEN 'expired'
        ELSE v_inv.status
    END;

    RETURN jsonb_build_object(
        'valid', v_effective_status = 'pending',
        'status', v_effective_status,
        'invited_email_hint', CASE
            WHEN v_effective_status = 'pending' THEN public._mask_email_hint(v_inv.invited_email)
            ELSE NULL
        END,
        'expires_at', v_inv.expires_at
    );
END
$function$;

REVOKE ALL ON FUNCTION public.preview_platform_invitation(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.preview_platform_invitation(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.accept_platform_invitation(p_token_hash text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_subject text := auth.uid()::text;
    v_token_hash text := lower(btrim(COALESCE(p_token_hash, '')));
    v_identity record;
    v_inv record;
    v_now timestamptz := now();
BEGIN
    IF v_subject IS NULL THEN
        RAISE EXCEPTION 'authentication_required'
            USING ERRCODE = '42501';
    END IF;

    IF char_length(v_token_hash) <> 64 OR v_token_hash !~ '^[0-9a-f]{64}$' THEN
        RAISE EXCEPTION 'invitation_invalid'
            USING ERRCODE = '42501';
    END IF;

    SELECT i.id, lower(btrim(i.email)) AS email
    INTO v_identity
    FROM public."identity" i
    WHERE i.auth_subject = v_subject
      AND i.status = 'active'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'identity_unavailable'
            USING ERRCODE = '42501';
    END IF;

    SELECT id, invited_email, status, expires_at
    INTO v_inv
    FROM public.platform_invitation
    WHERE token_hash = v_token_hash
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'invitation_invalid'
            USING ERRCODE = '42501';
    END IF;

    IF v_inv.status = 'accepted' THEN
        RAISE EXCEPTION 'invitation_already_accepted'
            USING ERRCODE = '23505';
    END IF;

    IF v_inv.status = 'revoked' THEN
        RAISE EXCEPTION 'invitation_revoked'
            USING ERRCODE = '23505';
    END IF;

    IF v_inv.status = 'expired' OR v_inv.expires_at <= v_now THEN
        IF v_inv.status = 'pending' THEN
            UPDATE public.platform_invitation
            SET status = 'expired'
            WHERE id = v_inv.id;
        END IF;
        RAISE EXCEPTION 'invitation_expired'
            USING ERRCODE = '23505';
    END IF;

    IF v_identity.email <> v_inv.invited_email THEN
        RAISE EXCEPTION 'invitation_recipient_mismatch'
            USING ERRCODE = '42501';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.consultant_registration cr
        WHERE cr.identity_id = v_identity.id
          AND cr.status = 'active'
    ) THEN
        RAISE EXCEPTION 'already_active_consultant'
            USING ERRCODE = '23505';
    END IF;

    UPDATE public.platform_invitation
    SET status = 'accepted',
        accepted_at = v_now,
        invited_identity_id = v_identity.id
    WHERE id = v_inv.id;

    -- Insere apenas o cadastro de consultor ativo (FR-009, FR-010).
    -- Não concede clientes, jornadas (AC13) nem permissão adicional (FR-007-02).
    INSERT INTO public.consultant_registration (identity_id, status)
    VALUES (v_identity.id, 'active')
    ON CONFLICT (identity_id) DO UPDATE
        SET status = 'active'
        WHERE public.consultant_registration.status = 'deactivated';

    RETURN jsonb_build_object(
        'status', 'accepted',
        'invitation_id', v_inv.id,
        'is_consultant', true,
        'can_invite_consultants', EXISTS (
            SELECT 1
            FROM public.inclusion_permission ip
            WHERE ip.identity_id = v_identity.id
              AND ip.status = 'active'
        )
    );
END
$function$;

REVOKE ALL ON FUNCTION public.accept_platform_invitation(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_platform_invitation(text) TO authenticated;
