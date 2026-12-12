BEGIN;

DO $$
DECLARE
    v_issuer_a_sub uuid := '00000000-0000-4000-8000-00000000f101';
    v_issuer_b_sub uuid := '00000000-0000-4000-8000-00000000f102';
    v_no_perm_sub  uuid := '00000000-0000-4000-8000-00000000f103';
    v_recip_1_sub  uuid := '00000000-0000-4000-8000-00000000f104';
    v_recip_2_sub  uuid := '00000000-0000-4000-8000-00000000f105';
    v_wrong_sub    uuid := '00000000-0000-4000-8000-00000000f106';

    v_issuer_a_id uuid;
    v_issuer_b_id uuid;
    v_no_perm_id  uuid;
    v_recip_1_id  uuid;
    v_recip_2_id  uuid;
    v_wrong_id    uuid;

    v_client_a_id uuid;
    v_inv_1 jsonb;
    v_inv_1_id uuid;
    v_inv_2 jsonb;
    v_inv_2_id uuid;
    v_inv_3 jsonb;
    v_inv_3_id uuid;
    v_preview jsonb;
    v_accept jsonb;
    v_revoke jsonb;
    v_list jsonb;
    v_count integer;
    v_rls_enabled boolean;
BEGIN
    -- 1. Confirmar RLS habilitada e anon sem acesso direto
    SELECT relrowsecurity
    INTO v_rls_enabled
    FROM pg_catalog.pg_class c
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'platform_invitation';

    IF v_rls_enabled IS NOT TRUE THEN
        RAISE EXCEPTION 'RLS must be enabled on public.platform_invitation';
    END IF;

    IF has_table_privilege('anon', 'public.platform_invitation', 'SELECT') THEN
        RAISE EXCEPTION 'anon must not have SELECT privilege on public.platform_invitation';
    END IF;

    -- 2. Criar identidades sintéticas em transação revertida por ROLLBACK
    INSERT INTO public."identity" (auth_subject, email, display_name, status)
    VALUES
        (v_issuer_a_sub::text, 'issuer.a.41@vsm.invalid', 'Emissor Sintético A', 'active'),
        (v_issuer_b_sub::text, 'issuer.b.41@vsm.invalid', 'Emissor Sintético B', 'active'),
        (v_no_perm_sub::text,  'consultor.semperm.41@vsm.invalid', 'Consultor Sem Permissão', 'active'),
        (v_recip_1_sub::text,  'convidado.1.41@vsm.invalid', 'Convidado Sintético 1', 'active'),
        (v_recip_2_sub::text,  'convidado.2.41@vsm.invalid', 'Convidado Sintético 2', 'active'),
        (v_wrong_sub::text,    'terceiro.errado.41@vsm.invalid', 'Terceiro Não Convidado', 'active');

    SELECT id INTO v_issuer_a_id FROM public."identity" WHERE auth_subject = v_issuer_a_sub::text;
    SELECT id INTO v_issuer_b_id FROM public."identity" WHERE auth_subject = v_issuer_b_sub::text;
    SELECT id INTO v_no_perm_id  FROM public."identity" WHERE auth_subject = v_no_perm_sub::text;
    SELECT id INTO v_recip_1_id  FROM public."identity" WHERE auth_subject = v_recip_1_sub::text;
    SELECT id INTO v_recip_2_id  FROM public."identity" WHERE auth_subject = v_recip_2_sub::text;
    SELECT id INTO v_wrong_id    FROM public."identity" WHERE auth_subject = v_wrong_sub::text;

    INSERT INTO public.consultant_registration (identity_id, status)
    VALUES
        (v_issuer_a_id, 'active'),
        (v_issuer_b_id, 'active'),
        (v_no_perm_id,  'active');

    INSERT INTO public.inclusion_permission (identity_id, status, current_grantor_id)
    VALUES
        (v_issuer_a_id, 'active', NULL),
        (v_issuer_b_id, 'active', v_issuer_a_id);

    -- Criar cliente associado apenas ao Emissor A para comprovar ausência de herança (AC13)
    INSERT INTO public.client (name, status)
    VALUES ('Cliente Exclusivo Emissor A', 'active')
    RETURNING id INTO v_client_a_id;

    INSERT INTO public.client_consultant (client_id, identity_id)
    VALUES (v_client_a_id, v_issuer_a_id);

    -- 3. Consultor sem permissão adicional NÃO pode emitir nem listar convites (AC8)
    PERFORM set_config('request.jwt.claim.sub', v_no_perm_sub::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
    SET LOCAL ROLE authenticated;

    BEGIN
        PERFORM public.create_platform_invitation(
            'convidado.1.41@vsm.invalid',
            repeat('a', 64),
            72
        );
        RAISE EXCEPTION 'Consultant without inclusion_permission must not issue invitation';
    EXCEPTION
        WHEN insufficient_privilege THEN
            NULL;
    END;

    BEGIN
        PERFORM public.list_platform_invitations();
        RAISE EXCEPTION 'Consultant without inclusion_permission must not list invitations';
    EXCEPTION
        WHEN insufficient_privilege THEN
            NULL;
    END;

    -- 4. Emissor A (com permissão adicional) emite convite 1 para convidado.1.41@vsm.invalid (AC5)
    PERFORM set_config('request.jwt.claim.sub', v_issuer_a_sub::text, true);
    v_inv_1 := public.create_platform_invitation(
        '  Convidado.1.41@VSM.Invalid  ',
        repeat('1', 64),
        72
    );
    v_inv_1_id := (v_inv_1 ->> 'id')::uuid;

    IF (v_inv_1 ->> 'invited_email') <> 'convidado.1.41@vsm.invalid' THEN
        RAISE EXCEPTION 'Invited email must be normalized lowercase: %', v_inv_1;
    END IF;
    IF (v_inv_1 ->> 'status') <> 'pending' THEN
        RAISE EXCEPTION 'New invitation must be pending: %', v_inv_1;
    END IF;
    IF v_inv_1 ? 'token_hash' THEN
        RAISE EXCEPTION 'RPC must never expose token_hash';
    END IF;

    -- Convite pendente duplicado para mesmo e-mail deve ser rejeitado
    BEGIN
        PERFORM public.create_platform_invitation(
            'convidado.1.41@vsm.invalid',
            repeat('9', 64),
            72
        );
        RAISE EXCEPTION 'Duplicate pending invitation for same email must fail';
    EXCEPTION
        WHEN unique_violation THEN
            NULL;
    END;

    -- 5. Emissor B (mesmo com permissão adicional) NÃO vê via RLS nem pode revogar convite de A (FR-031)
    PERFORM set_config('request.jwt.claim.sub', v_issuer_b_sub::text, true);
    SELECT count(*) INTO v_count
    FROM public.platform_invitation
    WHERE id = v_inv_1_id;
    IF v_count <> 0 THEN
        RAISE EXCEPTION 'RLS must hide Issuer A invitations from Issuer B';
    END IF;

    BEGIN
        PERFORM public.revoke_platform_invitation(v_inv_1_id);
        RAISE EXCEPTION 'Non-issuer must not revoke another issuer invitation';
    EXCEPTION
        WHEN insufficient_privilege THEN
            NULL;
    END;

    -- 6. Preview público (anon) retorna estado válido com e-mail mascarado sem vazar PII completa
    RESET ROLE;
    PERFORM set_config('request.jwt.claim.sub', '', true);
    PERFORM set_config('request.jwt.claim.role', 'anon', true);
    SET LOCAL ROLE anon;

    v_preview := public.preview_platform_invitation(repeat('1', 64));
    IF (v_preview ->> 'valid')::boolean IS NOT TRUE OR (v_preview ->> 'status') <> 'pending' THEN
        RAISE EXCEPTION 'Preview of valid invitation failed: %', v_preview;
    END IF;
    IF (v_preview ->> 'invited_email_hint') = 'convidado.1.41@vsm.invalid' THEN
        RAISE EXCEPTION 'Preview must mask email for unauthenticated callers';
    END IF;

    -- 7. Destinatário errado autenticado NÃO consegue aceitar convite 1 (AC6)
    RESET ROLE;
    PERFORM set_config('request.jwt.claim.sub', v_wrong_sub::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
    SET LOCAL ROLE authenticated;

    BEGIN
        PERFORM public.accept_platform_invitation(repeat('1', 64));
        RAISE EXCEPTION 'Wrong authenticated recipient must not accept invitation';
    EXCEPTION
        WHEN insufficient_privilege THEN
            NULL;
    END;

    -- 8. Destinatário legítimo aceita convite 1 (AC6, AC7, AC13, FR-007-02)
    PERFORM set_config('request.jwt.claim.sub', v_recip_1_sub::text, true);
    v_accept := public.accept_platform_invitation(repeat('1', 64));
    IF (v_accept ->> 'status') <> 'accepted'
       OR (v_accept ->> 'is_consultant')::boolean IS NOT TRUE
       OR (v_accept ->> 'can_invite_consultants')::boolean IS NOT FALSE THEN
        RAISE EXCEPTION 'Unexpected acceptance result: %', v_accept;
    END IF;

    -- Verificar ausência de herança de clientes, jornadas e permissão adicional
    RESET ROLE;
    SELECT count(*) INTO v_count FROM public.consultant_registration
    WHERE identity_id = v_recip_1_id AND status = 'active';
    IF v_count <> 1 THEN
        RAISE EXCEPTION 'Accepted recipient must have active consultant_registration';
    END IF;

    SELECT count(*) INTO v_count FROM public.client_consultant WHERE identity_id = v_recip_1_id;
    IF v_count <> 0 THEN
        RAISE EXCEPTION 'Accepted consultant must NOT inherit clients (AC13)';
    END IF;

    SELECT count(*) INTO v_count FROM public.inclusion_permission
    WHERE identity_id = v_recip_1_id AND status = 'active';
    IF v_count <> 0 THEN
        RAISE EXCEPTION 'Accepted consultant must NOT receive inclusion_permission automatically (FR-007-02)';
    END IF;

    -- 9. Reutilização do convite já aceito deve falhar, e revogação pós-aceite também deve falhar
    PERFORM set_config('request.jwt.claim.sub', v_recip_1_sub::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
    SET LOCAL ROLE authenticated;

    BEGIN
        PERFORM public.accept_platform_invitation(repeat('1', 64));
        RAISE EXCEPTION 'Accepted invitation must not be reusable';
    EXCEPTION
        WHEN unique_violation THEN
            NULL;
    END;

    PERFORM set_config('request.jwt.claim.sub', v_issuer_a_sub::text, true);
    BEGIN
        PERFORM public.revoke_platform_invitation(v_inv_1_id);
        RAISE EXCEPTION 'Already accepted invitation must not be revocable';
    EXCEPTION
        WHEN unique_violation THEN
            NULL;
    END;

    -- 10. Revogação pelo emissor e bloqueio pós-revogação (FR-031, FR-031B)
    v_inv_2 := public.create_platform_invitation(
        'convidado.2.41@vsm.invalid',
        repeat('2', 64),
        48
    );
    v_inv_2_id := (v_inv_2 ->> 'id')::uuid;
    v_revoke := public.revoke_platform_invitation(v_inv_2_id);
    IF (v_revoke ->> 'status') <> 'revoked' THEN
        RAISE EXCEPTION 'Revocation must transition invitation to revoked: %', v_revoke;
    END IF;

    PERFORM set_config('request.jwt.claim.sub', v_recip_2_sub::text, true);
    BEGIN
        PERFORM public.accept_platform_invitation(repeat('2', 64));
        RAISE EXCEPTION 'Revoked invitation must not be accepted (FR-031B)';
    EXCEPTION
        WHEN unique_violation THEN
            NULL;
    END;

    -- 11. Emissor que perde inclusion_permission NÃO pode revogar convite pendente (FR-031A)
    PERFORM set_config('request.jwt.claim.sub', v_issuer_b_sub::text, true);
    v_inv_3 := public.create_platform_invitation(
        'convidado.2.41@vsm.invalid',
        repeat('3', 64),
        24
    );
    v_inv_3_id := (v_inv_3 ->> 'id')::uuid;

    RESET ROLE;
    UPDATE public.inclusion_permission
    SET status = 'revoked', revoked_at = now()
    WHERE identity_id = v_issuer_b_id;

    PERFORM set_config('request.jwt.claim.sub', v_issuer_b_sub::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
    SET LOCAL ROLE authenticated;

    BEGIN
        PERFORM public.revoke_platform_invitation(v_inv_3_id);
        RAISE EXCEPTION 'Issuer without active inclusion_permission must not revoke (FR-031A)';
    EXCEPTION
        WHEN insufficient_privilege THEN
            NULL;
    END;

    -- 12. Expiração impede aceitação (FR-031B) e permite reemissão para o mesmo e-mail
    RESET ROLE;
    UPDATE public.platform_invitation
    SET created_at = now() - interval '48 hours',
        expires_at = now() - interval '1 hour'
    WHERE id = v_inv_3_id;

    PERFORM set_config('request.jwt.claim.sub', v_recip_2_sub::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
    SET LOCAL ROLE authenticated;

    BEGIN
        PERFORM public.accept_platform_invitation(repeat('3', 64));
        RAISE EXCEPTION 'Expired invitation must not be accepted (FR-031B)';
    EXCEPTION
        WHEN unique_violation THEN
            NULL;
    END;

    -- Emissor A consegue emitir novo convite para convidado.2.41@vsm.invalid após expiração de inv_3
    PERFORM set_config('request.jwt.claim.sub', v_issuer_a_sub::text, true);
    PERFORM public.create_platform_invitation(
        'convidado.2.41@vsm.invalid',
        repeat('4', 64),
        24
    );

    v_list := public.list_platform_invitations();
    IF jsonb_array_length(v_list) <> 3 THEN
        RAISE EXCEPTION 'Issuer A must list exactly its 3 invitations, got %', jsonb_array_length(v_list);
    END IF;

    -- 13. Security H2: authenticated NÃO pode ler token_hash direto na tabela e ex-emissor sem inclusion_permission NÃO pode ver linhas via RLS
    IF has_column_privilege('authenticated', 'public.platform_invitation', 'token_hash', 'SELECT') THEN
        RAISE EXCEPTION 'authenticated must not have SELECT privilege on platform_invitation.token_hash (H2)';
    END IF;

    RESET ROLE;
    PERFORM set_config('request.jwt.claim.sub', v_issuer_b_sub::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
    SET LOCAL ROLE authenticated;

    SELECT count(*) INTO v_count
    FROM public.platform_invitation
    WHERE id = v_inv_3_id;
    IF v_count <> 0 THEN
        RAISE EXCEPTION 'Former issuer with revoked inclusion_permission must not SELECT platform_invitation via RLS (H2)';
    END IF;

    -- 14. Security H1: identidade ativa com email NULL NÃO pode aceitar convite de outro destinatário (NULL <> x bypass)
    RESET ROLE;
    INSERT INTO public."identity" (auth_subject, email, display_name, status)
    VALUES ('00000000-0000-4000-8000-00000000f199', NULL, 'Identidade Sem Email', 'active');

    PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000f199', true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
    SET LOCAL ROLE authenticated;

    BEGIN
        PERFORM public.accept_platform_invitation(repeat('4', 64));
        RAISE EXCEPTION 'Identity with NULL email must not bypass recipient email binding (H1)';
    EXCEPTION
        WHEN insufficient_privilege THEN
            NULL;
    END;

    -- 15. Security M1: cadastro deactivated ou deleted NÃO pode ser reativado silenciosamente via aceite de convite
    RESET ROLE;
    INSERT INTO public.consultant_registration (identity_id, status)
    VALUES (v_recip_2_id, 'deactivated');

    PERFORM set_config('request.jwt.claim.sub', v_recip_2_sub::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
    SET LOCAL ROLE authenticated;

    BEGIN
        PERFORM public.accept_platform_invitation(repeat('4', 64));
        RAISE EXCEPTION 'Deactivated consultant must not be silently reactivated via invitation acceptance (M1)';
    EXCEPTION
        WHEN unique_violation THEN
            NULL;
    END;

    RESET ROLE;
    UPDATE public.consultant_registration
    SET status = 'deleted'
    WHERE identity_id = v_recip_2_id;

    PERFORM set_config('request.jwt.claim.sub', v_recip_2_sub::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
    SET LOCAL ROLE authenticated;

    BEGIN
        PERFORM public.accept_platform_invitation(repeat('4', 64));
        RAISE EXCEPTION 'Deleted consultant registration must not accept invitation (M1)';
    EXCEPTION
        WHEN insufficient_privilege THEN
            NULL;
    END;

    -- 16. Codex P2-2: vinculação de destinatário usa e-mail atual de auth.users (rejeita e-mail antigo e aceita e-mail atualizado)
    RESET ROLE;
    INSERT INTO auth.users (id, email, raw_user_meta_data)
    VALUES (
        '00000000-0000-4000-8000-00000000f188',
        'email.antigo.p2@vsm.invalid',
        '{"display_name": "Usuario Email Atualizado"}'::jsonb
    );

    -- Atualiza e-mail em auth.users; trigger deve sincronizar public.identity.email
    UPDATE auth.users
    SET email = 'email.atual.p2@vsm.invalid'
    WHERE id = '00000000-0000-4000-8000-00000000f188';

    IF (
        SELECT lower(btrim(email))
        FROM public."identity"
        WHERE auth_subject = '00000000-0000-4000-8000-00000000f188'
    ) <> 'email.atual.p2@vsm.invalid' THEN
        RAISE EXCEPTION 'auth.users email update must synchronize public.identity.email (Codex P2-2)';
    END IF;

    -- Simula snapshot legado desatualizado em public.identity.email (antes da migration)
    UPDATE public."identity"
    SET email = 'email.antigo.p2@vsm.invalid'
    WHERE auth_subject = '00000000-0000-4000-8000-00000000f188';

    PERFORM set_config('request.jwt.claim.sub', v_issuer_a_sub::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
    SET LOCAL ROLE authenticated;

    PERFORM public.create_platform_invitation('email.antigo.p2@vsm.invalid', repeat('b', 64), 24);
    PERFORM public.create_platform_invitation('email.atual.p2@vsm.invalid', repeat('c', 64), 24);

    PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000f188', true);

    -- Convite para o e-mail antigo deve ser rejeitado mesmo com public.identity.email desatualizado
    BEGIN
        PERFORM public.accept_platform_invitation(repeat('b', 64));
        RAISE EXCEPTION 'Invitation to former email must be rejected when auth.users.email changed (Codex P2-2)';
    EXCEPTION
        WHEN insufficient_privilege THEN
            NULL;
    END;

    -- Convite para o e-mail atual em auth.users deve ser aceito e ressincronizar public.identity.email
    v_accept := public.accept_platform_invitation(repeat('c', 64));
    IF (v_accept ->> 'status') <> 'accepted' OR (v_accept ->> 'is_consultant')::boolean IS NOT TRUE THEN
        RAISE EXCEPTION 'Invitation to current auth.users email must succeed (Codex P2-2): %', v_accept;
    END IF;

    RESET ROLE;
    IF (
        SELECT lower(btrim(email))
        FROM public."identity"
        WHERE auth_subject = '00000000-0000-4000-8000-00000000f188'
    ) <> 'email.atual.p2@vsm.invalid' THEN
        RAISE EXCEPTION 'accept_platform_invitation must keep public.identity.email synchronized (Codex P2-2)';
    END IF;
END
$$;

SELECT 'Platform invitation RLS, identity binding, revocation and expiration tests passed' AS result;

ROLLBACK;
