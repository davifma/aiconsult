-- Procedimento transacional verificável e auditável de revogação ou exclusão completa
-- de conta na Experimentação Online Restrita (T149 / NFR-017F).
--
-- USO SEGURO (somente pelo responsável pelo produto em ambiente autorizado):
--   psql -X -v ON_ERROR_STOP=1 \
--        -v target_auth_subject='<UUID-DO-AUTH-USER>' \
--        -v action_mode='delete' \
--        -f vsm/scripts/publication/revoke_or_delete_restricted_account.sql
--
-- Modos suportados para :action_mode:
--   'revoke' -> revoga imediatamente acesso, permissões e convites pendentes preservando histórico
--   'delete' -> revoga e remove integralmente os dados pessoais da conta no PostgreSQL
--               (executar em seguida a exclusão do usuário no Supabase Auth)
--
-- Proteção contra perda de administração: bloqueia a operação se a conta for o ÚNICO
-- consultor ativo com permissão ativa de incluir consultores.

BEGIN;

SELECT set_config('vsm.target_auth_subject', :'target_auth_subject', true);
SELECT set_config('vsm.action_mode', :'action_mode', true);

DO $$
DECLARE
    v_subject text := current_setting('vsm.target_auth_subject', false);
    v_mode text := lower(btrim(current_setting('vsm.action_mode', false)));
    v_identity_id uuid;
    v_email text;
    v_other_inclusion_holders integer;
    v_revoked_invites integer := 0;
    v_deleted_invites integer := 0;
    v_deleted_participations integer := 0;
    v_deleted_clients_links integer := 0;
    v_remaining_identity integer := 0;
BEGIN
    IF v_mode NOT IN ('revoke', 'delete') THEN
        RAISE EXCEPTION 'Invalid action_mode: %. Use revoke or delete.', v_mode;
    END IF;

    SELECT id, email
    INTO v_identity_id, v_email
    FROM public."identity"
    WHERE auth_subject = v_subject
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Target identity not found for auth_subject %', v_subject;
    END IF;

    -- Guarda de continuidade: impede deixar a plataforma sem nenhum titular ativo de inclusão
    IF EXISTS (
        SELECT 1
        FROM public.inclusion_permission ip
        WHERE ip.identity_id = v_identity_id
          AND ip.status = 'active'
    ) THEN
        SELECT count(*)
        INTO v_other_inclusion_holders
        FROM public.inclusion_permission ip
        JOIN public."identity" i ON i.id = ip.identity_id
        JOIN public.consultant_registration cr ON cr.identity_id = ip.identity_id
        WHERE ip.identity_id <> v_identity_id
          AND ip.status = 'active'
          AND i.status = 'active'
          AND cr.status = 'active';

        IF v_other_inclusion_holders = 0 THEN
            RAISE EXCEPTION 'Operation blocked: target is the last active inclusion_permission holder.';
        END IF;
    END IF;

    -- 1. Revoga convites pendentes emitidos pela conta
    UPDATE public.platform_invitation
    SET status = 'revoked',
        revoked_at = now(),
        revoked_by_identity_id = v_identity_id
    WHERE issuer_identity_id = v_identity_id
      AND status = 'pending';
    GET DIAGNOSTICS v_revoked_invites = ROW_COUNT;

    IF v_mode = 'revoke' THEN
        UPDATE public.inclusion_permission
        SET status = 'revoked',
            revoked_at = now()
        WHERE identity_id = v_identity_id
          AND status = 'active';

        UPDATE public.consultant_registration
        SET status = 'deactivated'
        WHERE identity_id = v_identity_id
          AND status = 'active';

        UPDATE public."identity"
        SET status = 'deactivated'
        WHERE id = v_identity_id;

        RAISE NOTICE 'AUDIT_SUMMARY mode=revoke identity_id=% revoked_pending_invites=% remaining_identity_rows=1',
            v_identity_id, v_revoked_invites;
        RETURN;
    END IF;

    -- 2. Modo 'delete': exclusão completa no PostgreSQL respeitando FKs
    DELETE FROM public.participation
    WHERE identity_id = v_identity_id;
    GET DIAGNOSTICS v_deleted_participations = ROW_COUNT;

    DELETE FROM public.client_consultant
    WHERE identity_id = v_identity_id;
    GET DIAGNOSTICS v_deleted_clients_links = ROW_COUNT;

    UPDATE public.platform_invitation
    SET revoked_by_identity_id = NULL
    WHERE revoked_by_identity_id = v_identity_id;

    DELETE FROM public.platform_invitation
    WHERE issuer_identity_id = v_identity_id
       OR invited_identity_id = v_identity_id
       OR (v_email IS NOT NULL AND invited_email = lower(btrim(v_email)));
    GET DIAGNOSTICS v_deleted_invites = ROW_COUNT;

    UPDATE public.inclusion_permission
    SET current_grantor_id = NULL
    WHERE current_grantor_id = v_identity_id;

    DELETE FROM public.inclusion_permission
    WHERE identity_id = v_identity_id;

    DELETE FROM public.consultant_registration
    WHERE identity_id = v_identity_id;

    DELETE FROM public.user_locale_preference
    WHERE identity_id = v_identity_id;

    DELETE FROM public."identity"
    WHERE id = v_identity_id;

    SELECT count(*)
    INTO v_remaining_identity
    FROM public."identity"
    WHERE id = v_identity_id OR auth_subject = v_subject;

    IF v_remaining_identity <> 0 THEN
        RAISE EXCEPTION 'Deletion verification failed: remaining identity rows = %', v_remaining_identity;
    END IF;

    RAISE NOTICE 'AUDIT_SUMMARY mode=delete identity_id=% deleted_participations=% deleted_client_links=% deleted_invites=% remaining_identity_rows=0',
        v_identity_id, v_deleted_participations, v_deleted_clients_links, v_deleted_invites;
END
$$;

COMMIT;
