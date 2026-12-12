-- Codex P2-2 (PR #5 — Camada de Dados, Constituição 1.4.0):
-- Sincroniza atualizações de auth.users.email com public."identity".email e
-- vincula accept_platform_invitation ao e-mail autenticado atual da conta no Auth.

CREATE OR REPLACE FUNCTION public.handle_auth_user_email_updated()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
    IF NEW.email IS DISTINCT FROM OLD.email THEN
        UPDATE public."identity"
        SET email = CASE
                WHEN NEW.email IS NULL OR btrim(NEW.email) = '' THEN NULL
                ELSE lower(btrim(NEW.email))
            END,
            updated_at = now()
        WHERE auth_subject = NEW.id::text;
    END IF;
    RETURN NEW;
END
$function$;

DROP TRIGGER IF EXISTS on_auth_user_updated_identity_email ON auth.users;

CREATE TRIGGER on_auth_user_updated_identity_email
AFTER UPDATE OF email ON auth.users
FOR EACH ROW
WHEN (OLD.email IS DISTINCT FROM NEW.email)
EXECUTE FUNCTION public.handle_auth_user_email_updated();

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

    -- Prioriza o e-mail autoritativo atual em auth.users quando o registro Auth existe;
    -- mantém fallback para public."identity".email em contextos sintéticos sem linha em auth.users.
    SELECT
        i.id,
        CASE
            WHEN u.id IS NOT NULL THEN lower(btrim(u.email))
            ELSE lower(btrim(i.email))
        END AS email,
        lower(btrim(i.email)) AS cached_email,
        (u.id IS NOT NULL) AS has_auth_user
    INTO v_identity
    FROM public."identity" i
    LEFT JOIN auth.users u
      ON u.id::text = i.auth_subject
    WHERE i.auth_subject = v_subject
      AND i.status = 'active'
    FOR UPDATE OF i;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'identity_unavailable'
            USING ERRCODE = '42501';
    END IF;

    -- H1 / P2-2: rejeita identidades sem e-mail atual válido antes de qualquer comparação/lock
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

    -- Ressincroniza public."identity".email se havia snapshot legado anterior à trigger
    IF v_identity.has_auth_user AND v_identity.cached_email IS DISTINCT FROM v_identity.email THEN
        UPDATE public."identity"
        SET email = v_identity.email,
            updated_at = v_now
        WHERE id = v_identity.id;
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
