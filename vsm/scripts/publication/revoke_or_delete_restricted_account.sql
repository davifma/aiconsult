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
    v_reassigned_journeys integer := 0;
    v_deleted_journeys integer := 0;
    v_deleted_grants integer := 0;
    v_remaining_identity integer := 0;
    v_journey_rec record;
    v_replacement_consultant_id uuid;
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

    -- 2. Modo 'delete': exclusão completa no PostgreSQL respeitando TODAS as FKs de identity
    -- 2.1. Reatribuir autoria de jornadas fictícias (FR-015/FR-017: autoria não concede privilégios exclusivos)
    --      ou remover jornada fictícia órfã caso não reste nenhum consultor ativo na plataforma
    FOR v_journey_rec IN
        SELECT j.id
        FROM public.journey j
        WHERE j.created_by_consultant_id = v_identity_id
        FOR UPDATE
    LOOP
        SELECT p.identity_id
        INTO v_replacement_consultant_id
        FROM public.participation p
        JOIN public."identity" i ON i.id = p.identity_id AND i.status = 'active'
        JOIN public.consultant_registration cr ON cr.identity_id = p.identity_id AND cr.status = 'active'
        WHERE p.journey_id = v_journey_rec.id
          AND p.identity_id <> v_identity_id
          AND p.profile = 'consultoria'
          AND p.status = 'active'
        ORDER BY p.created_at ASC
        LIMIT 1;

        IF v_replacement_consultant_id IS NULL THEN
            SELECT cr.identity_id
            INTO v_replacement_consultant_id
            FROM public.consultant_registration cr
            JOIN public."identity" i ON i.id = cr.identity_id AND i.status = 'active'
            WHERE cr.identity_id <> v_identity_id
              AND cr.status = 'active'
            ORDER BY cr.created_at ASC
            LIMIT 1;
        END IF;

        IF v_replacement_consultant_id IS NOT NULL THEN
            UPDATE public.journey
            SET created_by_consultant_id = v_replacement_consultant_id,
                updated_at = now()
            WHERE id = v_journey_rec.id;
            v_reassigned_journeys := v_reassigned_journeys + 1;
        ELSE
            DELETE FROM public.journey
            WHERE id = v_journey_rec.id;
            v_deleted_journeys := v_deleted_journeys + 1;
        END IF;
    END LOOP;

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

    -- 2.2. Tratar permission_grant sem violar permission_grant_single_active_origin
    UPDATE public.permission_grant
    SET status = 'revoked',
        revoked_at = COALESCE(revoked_at, now()),
        revoked_reason = COALESCE(revoked_reason, 'grantor_account_deleted')
    WHERE grantor_identity_id = v_identity_id
      AND status = 'active';

    UPDATE public.permission_grant
    SET grantor_identity_id = NULL
    WHERE grantor_identity_id = v_identity_id;

    UPDATE public.permission_grant
    SET cascade_root_grant_id = NULL
    WHERE cascade_root_grant_id IN (
        SELECT id
        FROM public.permission_grant
        WHERE grantee_identity_id = v_identity_id
    );

    DELETE FROM public.permission_grant
    WHERE grantee_identity_id = v_identity_id;
    GET DIAGNOSTICS v_deleted_grants = ROW_COUNT;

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

    RAISE NOTICE 'AUDIT_SUMMARY mode=delete identity_id=% deleted_participations=% deleted_client_links=% reassigned_journeys=% deleted_journeys=% deleted_invites=% deleted_grants=% remaining_identity_rows=0',
        v_identity_id, v_deleted_participations, v_deleted_clients_links, v_reassigned_journeys, v_deleted_journeys, v_deleted_invites, v_deleted_grants;
END
$$;

COMMIT;
