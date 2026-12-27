\set ON_ERROR_STOP on

BEGIN;

-- T154 (RED — Dados SQL/RLS): Diretório unificado Consultores (AMB-08, AMB-09, FR-035C a FR-035G)
-- Executa em banco já populado sem assumir totais globais e reverte tudo com ROLLBACK.

DO $$
DECLARE
    v_issuer_a_sub uuid := '00000000-0000-4000-8000-00000000d101';
    v_issuer_b_sub uuid := '00000000-0000-4000-8000-00000000d102';
    v_basic_c_sub  uuid := '00000000-0000-4000-8000-00000000d103';
    v_non_cons_sub uuid := '00000000-0000-4000-8000-00000000d104';
    v_accepted_sub uuid := '00000000-0000-4000-8000-00000000d105';

    v_issuer_a_id uuid;
    v_issuer_b_id uuid;
    v_basic_c_id  uuid;
    v_non_cons_id uuid;
    v_accepted_id uuid;

    v_inv_old_id   uuid := '00000000-0000-4000-8000-00000000d301';
    v_inv_pend_id  uuid := '00000000-0000-4000-8000-00000000d302';
    v_inv_other_id uuid := '00000000-0000-4000-8000-00000000d303';

    v_list jsonb;
    v_page2 jsonb;
    v_item jsonb;
    v_detail jsonb;
    v_matching_count integer;
BEGIN
    IF to_regprocedure('public.list_authorized_consultant_directory(text,integer,integer)') IS NULL THEN
        RAISE EXCEPTION 'Expected RPC public.list_authorized_consultant_directory(text,integer,integer) to exist';
    END IF;

    IF to_regprocedure('public.get_authorized_consultant_directory_detail(text)') IS NULL THEN
        RAISE EXCEPTION 'Expected RPC public.get_authorized_consultant_directory_detail(text) to exist';
    END IF;

    IF has_function_privilege(
        'anon',
        'public.list_authorized_consultant_directory(text,integer,integer)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION 'anon must not execute list_authorized_consultant_directory';
    END IF;

    IF NOT has_function_privilege(
        'authenticated',
        'public.list_authorized_consultant_directory(text,integer,integer)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION 'authenticated must be able to execute list_authorized_consultant_directory';
    END IF;

    IF has_function_privilege(
        'anon',
        'public.get_authorized_consultant_directory_detail(text)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION 'anon must not execute get_authorized_consultant_directory_detail';
    END IF;

    IF NOT has_function_privilege(
        'authenticated',
        'public.get_authorized_consultant_directory_detail(text)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION 'authenticated must be able to execute get_authorized_consultant_directory_detail';
    END IF;

    -- Dados sintéticos isolados (sem criar segunda origem de inclusion_permission)
    INSERT INTO public."identity" (auth_subject, email, display_name, status)
    VALUES
        (v_issuer_a_sub::text, 'dir.issuer.a@vsm.invalid', 'Emissor A Sintético', 'active'),
        (v_issuer_b_sub::text, 'dir.issuer.b@vsm.invalid', 'Emissor B Sintético', 'active'),
        (v_basic_c_sub::text,  'dir.basic.c@vsm.invalid',  'Consultor Básico C Sintético', 'active'),
        (v_non_cons_sub::text, 'dir.noncons.d@vsm.invalid', 'Não Consultor D Sintético', 'active');

    SELECT id INTO v_issuer_a_id FROM public."identity" WHERE auth_subject = v_issuer_a_sub::text;
    SELECT id INTO v_issuer_b_id FROM public."identity" WHERE auth_subject = v_issuer_b_sub::text;
    SELECT id INTO v_basic_c_id  FROM public."identity" WHERE auth_subject = v_basic_c_sub::text;
    SELECT id INTO v_non_cons_id FROM public."identity" WHERE auth_subject = v_non_cons_sub::text;

    INSERT INTO public.consultant_registration (identity_id, status)
    VALUES
        (v_issuer_a_id, 'active'),
        (v_issuer_b_id, 'active'),
        (v_basic_c_id,  'active');

    -- Concede permissão de inclusão a partir de um titular existente ou sem criar segunda origem
    INSERT INTO public.inclusion_permission (identity_id, status, current_grantor_id)
    VALUES
        (v_issuer_a_id, 'active', v_issuer_b_id),
        (v_issuer_b_id, 'active', v_issuer_a_id);

    INSERT INTO public.platform_invitation (
        id,
        issuer_identity_id,
        invited_email,
        token_hash,
        status,
        expires_at,
        revoked_at,
        created_at
    )
    VALUES
        (
            v_inv_old_id,
            v_issuer_a_id,
            'mesmo.email@vsm.invalid',
            repeat('a', 64),
            'revoked',
            now() + interval '24 hours',
            now() - interval '1 hour',
            now() - interval '2 hours'
        ),
        (
            v_inv_pend_id,
            v_issuer_a_id,
            'mesmo.email@vsm.invalid',
            repeat('b', 64),
            'pending',
            now() + interval '48 hours',
            NULL,
            now() - interval '10 minutes'
        ),
        (
            v_inv_other_id,
            v_issuer_b_id,
            'outro.emissor@vsm.invalid',
            repeat('c', 64),
            'pending',
            now() + interval '48 hours',
            NULL,
            now() - interval '5 minutes'
        );

    -- 1. Não-consultor autenticado deve ser negado com insufficient_privilege
    PERFORM set_config('request.jwt.claim.sub', v_non_cons_sub::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
    SET LOCAL ROLE authenticated;

    BEGIN
        v_list := public.list_authorized_consultant_directory(NULL, 1, 20);
        RAISE EXCEPTION 'Non-consultant must be denied from list_authorized_consultant_directory';
    EXCEPTION
        WHEN insufficient_privilege THEN
            NULL;
    END;

    BEGIN
        v_detail := public.get_authorized_consultant_directory_detail('consultant:' || v_issuer_a_id::text);
        RAISE EXCEPTION 'Non-consultant must be denied from get_authorized_consultant_directory_detail';
    EXCEPTION
        WHEN insufficient_privilege THEN
            NULL;
    END;

    -- 2. Consultor básico (sem inclusion_permission) vê apenas cadastrados, sem e-mail nem convites
    PERFORM set_config('request.jwt.claim.sub', v_basic_c_sub::text, true);
    v_list := public.list_authorized_consultant_directory(NULL, 1, 100);

    IF (v_list -> 'status_counts' ->> 'invite_pending')::int IS DISTINCT FROM 0
       OR (v_list -> 'status_counts' ->> 'invite_revoked')::int IS DISTINCT FROM 0
       OR (v_list -> 'status_counts' ->> 'invite_expired')::int IS DISTINCT FROM 0 THEN
        RAISE EXCEPTION 'Basic consultant must see 0 invite counts in status_counts: %', v_list -> 'status_counts';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM jsonb_array_elements(v_list -> 'items') elem
        WHERE (elem ->> 'entry_kind') IS DISTINCT FROM 'consultant'
    ) THEN
        RAISE EXCEPTION 'Basic consultant must only see consultant entries';
    END IF;

    SELECT elem INTO v_item
    FROM jsonb_array_elements(v_list -> 'items') elem
    WHERE elem ->> 'identity_id' = v_issuer_a_id::text;

    IF v_item IS NULL
       OR (v_item ->> 'email') IS NOT NULL
       OR (v_item ->> 'latest_invitation_id') IS NOT NULL THEN
        RAISE EXCEPTION 'Basic consultant must not see email or invitation metadata of another consultant: %', v_item;
    END IF;

    BEGIN
        v_detail := public.get_authorized_consultant_directory_detail('invite:' || v_inv_pend_id::text);
        IF v_detail IS NOT NULL THEN
            RAISE EXCEPTION 'Basic consultant must not receive detail for invitation entry';
        END IF;
    EXCEPTION
        WHEN insufficient_privilege THEN
            NULL;
    END;

    -- 3. Emissor A consolida 2 convites distintos do mesmo e-mail em 1 entrada, não vê convite do Emissor B,
    --    valida paginação e acessa detalhe pela chave antiga (v_inv_old_id) antes e após aceite
    PERFORM set_config('request.jwt.claim.sub', v_issuer_a_sub::text, true);
    v_list := public.list_authorized_consultant_directory(NULL, 1, 100);

    SELECT count(*) INTO v_matching_count
    FROM jsonb_array_elements(v_list -> 'items') elem
    WHERE elem ->> 'email' = 'mesmo.email@vsm.invalid';

    IF v_matching_count IS DISTINCT FROM 1 THEN
        RAISE EXCEPTION 'Expected exactly 1 consolidated entry for mesmo.email@vsm.invalid, got %', v_matching_count;
    END IF;

    SELECT elem INTO v_item
    FROM jsonb_array_elements(v_list -> 'items') elem
    WHERE elem ->> 'email' = 'mesmo.email@vsm.invalid';

    IF (v_item ->> 'authorized_invitation_count')::int IS DISTINCT FROM 2
       OR (v_item ->> 'current_status') IS DISTINCT FROM 'invite_pending' THEN
        RAISE EXCEPTION 'Expected authorized_invitation_count=2 and current_status=invite_pending, got %', v_item;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM jsonb_array_elements(v_list -> 'items') elem
        WHERE elem ->> 'email' = 'outro.emissor@vsm.invalid'
    ) THEN
        RAISE EXCEPTION 'Issuer A must not see Issuer B invited_person';
    END IF;

    -- Paginação: page_size=1 deve retornar 1 item e has_more=true quando total > 1
    v_page2 := public.list_authorized_consultant_directory(NULL, 2, 1);
    IF (v_page2 ->> 'page')::int IS DISTINCT FROM 2
       OR (v_page2 ->> 'page_size')::int IS DISTINCT FROM 1
       OR jsonb_array_length(v_page2 -> 'items') IS DISTINCT FROM 1 THEN
        RAISE EXCEPTION 'Pagination page=2 page_size=1 failed: %', v_page2;
    END IF;

    -- Negativa cruzada: Emissor A não pode ver detalhe do convite do Emissor B
    BEGIN
        v_detail := public.get_authorized_consultant_directory_detail('invite:' || v_inv_other_id::text);
        IF v_detail IS NOT NULL THEN
            RAISE EXCEPTION 'Issuer A must be denied detail access to Issuer B invitation';
        END IF;
    EXCEPTION
        WHEN insufficient_privilege THEN
            NULL;
    END;

    -- Detalhe pela chave antiga (v_inv_old_id) ANTES do aceite
    v_detail := public.get_authorized_consultant_directory_detail('invite:' || v_inv_old_id::text);
    IF v_detail IS NULL
       OR jsonb_array_length(v_detail -> 'invitation_history') IS DISTINCT FROM 2 THEN
        RAISE EXCEPTION 'Expected 2 invitations in invitation_history before acceptance: %', v_detail;
    END IF;

    -- Simula aceite do convite pendente usando invited_identity_id (schema real)
    RESET ROLE;
    INSERT INTO public."identity" (auth_subject, email, display_name, status)
    VALUES (v_accepted_sub::text, 'mesmo.email@vsm.invalid', 'Convidado Aceito Sintético', 'active')
    RETURNING id INTO v_accepted_id;

    INSERT INTO public.consultant_registration (identity_id, status)
    VALUES (v_accepted_id, 'active');

    UPDATE public.platform_invitation
    SET status = 'accepted',
        accepted_at = now(),
        invited_identity_id = v_accepted_id
    WHERE id = v_inv_pend_id;

    -- Detalhe pela chave antiga (v_inv_old_id) APÓS o aceite continua resolvendo para o consultor
    PERFORM set_config('request.jwt.claim.sub', v_issuer_a_sub::text, true);
    SET LOCAL ROLE authenticated;
    v_detail := public.get_authorized_consultant_directory_detail('invite:' || v_inv_old_id::text);

    IF (v_detail -> 'summary' ->> 'entry_kind') IS DISTINCT FROM 'consultant'
       OR (v_detail -> 'summary' ->> 'identity_id') IS DISTINCT FROM v_accepted_id::text
       OR (v_detail -> 'summary' ->> 'current_status') IS DISTINCT FROM 'consultant_active'
       OR jsonb_array_length(v_detail -> 'invitation_history') IS DISTINCT FROM 2 THEN
        RAISE EXCEPTION 'Old invite key must resolve to accepted consultant with full authorized invitation_history: %', v_detail;
    END IF;
END
$$;

SELECT 'Consultants directory RLS and projection tests passed' AS result;

ROLLBACK;
