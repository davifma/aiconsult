\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['client', 'client_consultant']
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
END
$$;

-- Dados sintéticos isolados (revertidos integralmente no ROLLBACK final):
-- Consultor A: ativo COM permissão adicional de incluir consultores
-- Consultor B: ativo SEM permissão adicional de incluir consultores
-- Identidade C: autenticada SEM cadastro de consultor
INSERT INTO public."identity" (id, auth_subject, email, display_name, status)
VALUES
  (
    '00000000-0000-4000-8000-00000000c001',
    '00000000-0000-4000-8000-00000000c101',
    'consultant-a-clients@example.invalid',
    'Consultor A Sintético',
    'active'
  ),
  (
    '00000000-0000-4000-8000-00000000c002',
    '00000000-0000-4000-8000-00000000c102',
    'consultant-b-clients@example.invalid',
    'Consultor B Sintético',
    'active'
  ),
  (
    '00000000-0000-4000-8000-00000000c003',
    '00000000-0000-4000-8000-00000000c103',
    'non-consultant-clients@example.invalid',
    'Usuário Comum Sintético',
    'active'
  );

INSERT INTO public.consultant_registration (id, identity_id, status)
VALUES
  (
    '00000000-0000-4000-8000-00000000c201',
    '00000000-0000-4000-8000-00000000c001',
    'active'
  ),
  (
    '00000000-0000-4000-8000-00000000c202',
    '00000000-0000-4000-8000-00000000c002',
    'active'
  );

INSERT INTO public.inclusion_permission (identity_id, status, current_grantor_id)
VALUES ('00000000-0000-4000-8000-00000000c001', 'active', NULL);

-- Consultor B cadastra Cliente Beta
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000c102', true);

DO $$
DECLARE
  created_beta jsonb;
  beta_id uuid;
  listed jsonb;
  fetched jsonb;
  updated jsonb;
  invalid_rejected boolean := false;
BEGIN
  created_beta := public.create_authorized_client('Cliente Beta Sintético');
  beta_id := (created_beta ->> 'id')::uuid;

  IF created_beta ->> 'name' IS DISTINCT FROM 'Cliente Beta Sintético'
     OR created_beta ->> 'status' IS DISTINCT FROM 'active' THEN
    RAISE EXCEPTION 'Created client payload did not match expected fields';
  END IF;

  listed := public.list_authorized_clients();
  IF jsonb_array_length(listed) <> 1
     OR (listed -> 0 ->> 'id')::uuid IS DISTINCT FROM beta_id THEN
    RAISE EXCEPTION 'Consultant B must list only their authorized client';
  END IF;

  fetched := public.get_authorized_client(beta_id);
  IF (fetched ->> 'id')::uuid IS DISTINCT FROM beta_id THEN
    RAISE EXCEPTION 'Consultant B must consult their authorized client';
  END IF;

  updated := public.update_authorized_client(beta_id, 'Cliente Beta Atualizado', 'inactive');
  IF updated ->> 'name' IS DISTINCT FROM 'Cliente Beta Atualizado'
     OR updated ->> 'status' IS DISTINCT FROM 'inactive' THEN
    RAISE EXCEPTION 'Consultant B must update their authorized client';
  END IF;

  -- Validação de nome vazio deve falhar
  BEGIN
    PERFORM public.create_authorized_client('   ');
  EXCEPTION WHEN invalid_parameter_value THEN
    invalid_rejected := true;
  END;
  IF NOT invalid_rejected THEN
    RAISE EXCEPTION 'Blank client name must be rejected';
  END IF;

  -- Validação de status inválido deve falhar
  invalid_rejected := false;
  BEGIN
    PERFORM public.update_authorized_client(beta_id, NULL, 'archived');
  EXCEPTION WHEN invalid_parameter_value THEN
    invalid_rejected := true;
  END;
  IF NOT invalid_rejected THEN
    RAISE EXCEPTION 'Invalid client status must be rejected';
  END IF;

  -- Guarda o ID criado em setting transacional para testar isolamento cruzado
  PERFORM set_config('vsm.test_beta_client_id', beta_id::text, true);
END
$$;
RESET ROLE;

-- Consultor A (mesmo COM permissão adicional de incluir consultores) NÃO pode ver ou editar Cliente Beta
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000c101', true);

DO $$
DECLARE
  beta_id uuid := current_setting('vsm.test_beta_client_id')::uuid;
  created_alpha jsonb;
  listed jsonb;
  denied boolean := false;
BEGIN
  -- Leitura direta via RLS não deve expor o cliente de Consultor B
  IF EXISTS (SELECT 1 FROM public.client WHERE id = beta_id) THEN
    RAISE EXCEPTION 'RLS leaked Consultant B client to Consultant A';
  END IF;
  IF EXISTS (SELECT 1 FROM public.client_consultant WHERE client_id = beta_id) THEN
    RAISE EXCEPTION 'RLS leaked Consultant B authorization link to Consultant A';
  END IF;

  -- Consulta direta via RPC deve ser negada mesmo com inclusion_permission
  BEGIN
    PERFORM public.get_authorized_client(beta_id);
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Consultant A with inclusion_permission must not consult Consultant B client';
  END IF;

  -- Atualização cruzada via RPC deve ser negada
  denied := false;
  BEGIN
    PERFORM public.update_authorized_client(beta_id, 'Tentativa Cruzada', NULL);
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Consultant A with inclusion_permission must not update Consultant B client';
  END IF;

  -- Consultor A pode cadastrar e visualizar exclusivamente seu próprio cliente
  created_alpha := public.create_authorized_client('Cliente Alpha Sintético');
  listed := public.list_authorized_clients();
  IF jsonb_array_length(listed) <> 1
     OR (listed -> 0 ->> 'id') IS DISTINCT FROM (created_alpha ->> 'id') THEN
    RAISE EXCEPTION 'Consultant A must list strictly their own client';
  END IF;
END
$$;
RESET ROLE;

-- Identidade C (autenticada sem cadastro de consultor) não pode criar, listar, consultar ou atualizar clientes
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000c103', true);

DO $$
DECLARE
  beta_id uuid := current_setting('vsm.test_beta_client_id')::uuid;
  denied boolean := false;
BEGIN
  IF (SELECT count(*) FROM public.client) <> 0 THEN
    RAISE EXCEPTION 'Non-consultant authenticated user must not read any client via RLS';
  END IF;

  BEGIN
    PERFORM public.list_authorized_clients();
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Non-consultant must not list clients';
  END IF;

  denied := false;
  BEGIN
    PERFORM public.create_authorized_client('Cliente Indevido');
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Non-consultant must not create clients';
  END IF;

  denied := false;
  BEGIN
    PERFORM public.get_authorized_client(beta_id);
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Non-consultant must not consult clients';
  END IF;
END
$$;
RESET ROLE;

ROLLBACK;
\echo 'Client isolation and RLS tests passed; all synthetic rows were rolled back.'
