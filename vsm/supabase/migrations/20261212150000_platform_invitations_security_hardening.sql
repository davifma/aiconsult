-- Revisão de segurança da Entrega 4.1 / 4.1A (Constituição 1.4.0 — Camada de Dados):
-- H1: impedir bypass de vinculação de e-mail por SQL NULL three-valued logic (IS DISTINCT FROM)
-- H2: revogar SELECT direto de token_hash em platform_invitation e exigir inclusion_permission ativa na policy RLS
-- M1: impedir reativação silenciosa de consultor desativado e corrupção silenciosa em cadastro deleted
-- L1: remover UPDATE morto revertido por RAISE EXCEPTION em invitation_expired
-- L2: serializar accept_platform_invitation com create_platform_invitation via advisory lock por e-mail

REVOKE SELECT ON TABLE public.platform_invitation FROM authenticated;

GRANT SELECT (
    id,
    issuer_identity_id,
    invited_email,
    invited_identity_id,
    status,
    expires_at,
    created_at,
    accepted_at,
    revoked_at,
    revoked_by_identity_id
) ON TABLE public.platform_invitation TO authenticated;

DROP POLICY IF EXISTS platform_invitation_select_issuer ON public.platform_invitation;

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
            JOIN public.inclusion_permission ip
              ON ip.identity_id = i.id
             AND ip.status = 'active'
            WHERE i.id = platform_invitation.issuer_identity_id
              AND i.auth_subject = (SELECT auth.uid()::text)
              AND i.status = 'active'
        )
    );

CREATE OR REPLACE FUNCTION public.revoke_platform_invitation(p_invitation_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_issuer_id uuid := public._require_inclusion_permission_identity_id();
    v_inv public.platform_invitation%ROWTYPE;
    v_now timestamptz := now();
BEGIN
    IF p_invitation_id IS NULL THEN
        RAISE EXCEPTION 'invalid_invitation_id'
            USING ERRCODE = '22023';
    END IF;

    SELECT *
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
        RAISE EXCEPTION 'invitation_expired'
            USING ERRCODE = '23505';
    END IF;

    UPDATE public.platform_invitation
    SET status = 'revoked',
        revoked_at = v_now,
        revoked_by_identity_id = v_issuer_id
    WHERE id = v_inv.id
    RETURNING * INTO v_inv;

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
    v_existing_reg_status text;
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

    -- H1: rejeita identidades sem e-mail antes de qualquer comparação/lock
    IF v_identity.email IS NULL OR v_identity.email = '' THEN
        RAISE EXCEPTION 'invitation_recipient_mismatch'
            USING ERRCODE = '42501';
    END IF;

    -- L2: serializa aceite com emissão concorrente para o mesmo e-mail (ordem sem deadlock)
    PERFORM pg_catalog.pg_advisory_xact_lock(20261211, pg_catalog.hashtext(v_identity.email));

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
        RAISE EXCEPTION 'invitation_expired'
            USING ERRCODE = '23505';
    END IF;

    IF v_identity.email IS DISTINCT FROM v_inv.invited_email THEN
        RAISE EXCEPTION 'invitation_recipient_mismatch'
            USING ERRCODE = '42501';
    END IF;

    -- M1: impedir reativação silenciosa de desativados e corrupção silenciosa em registros deleted
    SELECT cr.status
    INTO v_existing_reg_status
    FROM public.consultant_registration cr
    WHERE cr.identity_id = v_identity.id
    FOR UPDATE;

    IF v_existing_reg_status = 'active' THEN
        RAISE EXCEPTION 'already_active_consultant'
            USING ERRCODE = '23505';
    END IF;

    IF v_existing_reg_status = 'deactivated' THEN
        RAISE EXCEPTION 'deactivated_consultant_requires_reactivation'
            USING ERRCODE = '23505';
    END IF;

    IF v_existing_reg_status IS NOT NULL THEN
        RAISE EXCEPTION 'consultant_registration_unavailable'
            USING ERRCODE = '42501';
    END IF;

    UPDATE public.platform_invitation
    SET status = 'accepted',
        accepted_at = v_now,
        invited_identity_id = v_identity.id
    WHERE id = v_inv.id;

    -- Insere apenas o cadastro de consultor ativo (FR-009, FR-010).
    -- Não concede clientes, jornadas (AC13) nem permissão adicional (FR-007-02).
    INSERT INTO public.consultant_registration (identity_id, status)
    VALUES (v_identity.id, 'active');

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
