\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['journey', 'participation']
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
-- Consultor A (c011): ativo COM inclusion_permission, administra Cliente Alpha
-- Consultor B (c012): ativo SEM inclusion_permission, administra Cliente Beta; será associado apenas à Jornada Alpha 1
-- Consultor C (c013): ativo COM inclusion_permission, sem vínculo com Cliente Alpha nem suas jornadas
-- Participante G (c014): identidade sem cadastro de consultor, perfil Governança ativo na Jornada Alpha 1
-- Participante O (c015): identidade COM cadastro de consultor na plataforma, perfil Operacional ativo na Jornada Alpha 1 (FR-020)
-- Pendente P (c016): identidade com participação pendente na Jornada Alpha 1 (sem acesso)
INSERT INTO public."identity" (id, auth_subject, email, display_name, status)
VALUES
  ('00000000-0000-4000-8000-00000000c011', '00000000-0000-4000-8000-00000000c111', 'consultant-a-journeys@example.invalid', 'Consultor A Jornadas', 'active'),
  ('00000000-0000-4000-8000-00000000c012', '00000000-0000-4000-8000-00000000c112', 'consultant-b-journeys@example.invalid', 'Consultor B Jornadas', 'active'),
  ('00000000-0000-4000-8000-00000000c013', '00000000-0000-4000-8000-00000000c113', 'consultant-c-journeys@example.invalid', 'Consultor C Jornadas', 'active'),
  ('00000000-0000-4000-8000-00000000c014', '00000000-0000-4000-8000-00000000c114', 'governance-g-journeys@example.invalid', 'Governança G Sintética', 'active'),
  ('00000000-0000-4000-8000-00000000c015', '00000000-0000-4000-8000-00000000c115', 'operational-o-journeys@example.invalid', 'Operacional O Sintético', 'active'),
  ('00000000-0000-4000-8000-00000000c016', '00000000-0000-4000-8000-00000000c116', 'pending-p-journeys@example.invalid', 'Pendente P Sintético', 'active');

INSERT INTO public.consultant_registration (id, identity_id, status)
VALUES
  ('00000000-0000-4000-8000-00000000c211', '00000000-0000-4000-8000-00000000c011', 'active'),
  ('00000000-0000-4000-8000-00000000c212', '00000000-0000-4000-8000-00000000c012', 'active'),
  ('00000000-0000-4000-8000-00000000c213', '00000000-0000-4000-8000-00000000c013', 'active'),
  ('00000000-0000-4000-8000-00000000c215', '00000000-0000-4000-8000-00000000c015', 'active');

INSERT INTO public.inclusion_permission (identity_id, status, current_grantor_id)
VALUES
  ('00000000-0000-4000-8000-00000000c011', 'active', NULL),
  ('00000000-0000-4000-8000-00000000c013', 'active', '00000000-0000-4000-8000-00000000c011');

-- Consultor A cria Cliente Alpha e duas jornadas sem participantes de Governança ou Operacional (FR-015, FR-016A, FR-016B, AC15, AC38)
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000c111', true);

DO $$
DECLARE
  alpha_client jsonb;
  alpha_client_id uuid;
  j1 jsonb;
  j2 jsonb;
  j1_id uuid;
  j2_id uuid;
  listed jsonb;
  invalid_rejected boolean := false;
BEGIN
  alpha_client := public.create_authorized_client('Cliente Alpha Jornadas');
  alpha_client_id := (alpha_client ->> 'id')::uuid;

  j1 := public.create_authorized_journey(alpha_client_id, 'Jornada Alpha 1', 'Mapeamento inicial do fluxo comercial');
  j2 := public.create_authorized_journey(alpha_client_id, 'Jornada Alpha 2', '');
  j1_id := (j1 ->> 'id')::uuid;
  j2_id := (j2 ->> 'id')::uuid;

  IF (j1 ->> 'client_id')::uuid IS DISTINCT FROM alpha_client_id
     OR j1 ->> 'name' IS DISTINCT FROM 'Jornada Alpha 1'
     OR j1 ->> 'description' IS DISTINCT FROM 'Mapeamento inicial do fluxo comercial'
     OR j1 ->> 'status' IS DISTINCT FROM 'active' THEN
    RAISE EXCEPTION 'Created journey 1 payload did not match expected fields';
  END IF;

  IF (j2 ->> 'client_id')::uuid IS DISTINCT FROM alpha_client_id
     OR j2 ->> 'name' IS DISTINCT FROM 'Jornada Alpha 2'
     OR j2 ->> 'description' IS DISTINCT FROM '' THEN
    RAISE EXCEPTION 'Created journey 2 payload did not match expected fields';
  END IF;

  -- Consultor A deve visualizar ambas as jornadas do mesmo cliente
  listed := public.list_authorized_journeys(alpha_client_id);
  IF jsonb_array_length(listed) <> 2 THEN
    RAISE EXCEPTION 'Consultant A must see both journeys of Cliente Alpha';
  END IF;

  -- Nome em branco deve ser rejeitado
  BEGIN
    PERFORM public.create_authorized_journey(alpha_client_id, '   ', 'Inválida');
  EXCEPTION WHEN invalid_parameter_value THEN
    invalid_rejected := true;
  END;
  IF NOT invalid_rejected THEN
    RAISE EXCEPTION 'Blank journey name must be rejected';
  END IF;

  -- Status inválido deve ser rejeitado
  invalid_rejected := false;
  BEGIN
    PERFORM public.update_authorized_journey(j1_id, NULL, NULL, 'archived');
  EXCEPTION WHEN invalid_parameter_value THEN
    invalid_rejected := true;
  END;
  IF NOT invalid_rejected THEN
    RAISE EXCEPTION 'Invalid journey status must be rejected';
  END IF;

  PERFORM set_config('vsm.test_alpha_client_id', alpha_client_id::text, true);
  PERFORM set_config('vsm.test_j1_id', j1_id::text, true);
  PERFORM set_config('vsm.test_j2_id', j2_id::text, true);
END
$$;
RESET ROLE;

-- Verifica que o consultor criador foi associado automaticamente à jornada (sem participantes Governança/Operacional obrigatórios)
DO $$
DECLARE
  j1_id uuid := current_setting('vsm.test_j1_id')::uuid;
  j2_id uuid := current_setting('vsm.test_j2_id')::uuid;
  duplicate_rejected boolean := false;
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.participation
    WHERE identity_id = '00000000-0000-4000-8000-00000000c011'
      AND journey_id = j1_id
      AND profile = 'consultoria'
      AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'Creator consultant must be associated with journey 1 as active consultoria';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.participation
    WHERE journey_id IN (j1_id, j2_id)
      AND profile IN ('governanca', 'operacional')
  ) THEN
    RAISE EXCEPTION 'Governance or operational participants must not be auto-created on journey creation';
  END IF;

  -- Restrição única para participação ativa duplicada (identidade + jornada + perfil)
  BEGIN
    INSERT INTO public.participation (identity_id, journey_id, profile, status)
    VALUES ('00000000-0000-4000-8000-00000000c011', j1_id, 'consultoria', 'active');
  EXCEPTION WHEN unique_violation THEN
    duplicate_rejected := true;
  END;
  IF NOT duplicate_rejected THEN
    RAISE EXCEPTION 'Duplicate active participation for same identity, journey and profile must fail';
  END IF;

  -- Associa Consultor B (consultoria), Governança G, Operacional O (que também é consultor na plataforma) e Pendente P somente à Jornada Alpha 1
  INSERT INTO public.participation (identity_id, journey_id, profile, status)
  VALUES
    ('00000000-0000-4000-8000-00000000c012', j1_id, 'consultoria', 'active'),
    ('00000000-0000-4000-8000-00000000c014', j1_id, 'governanca', 'active'),
    ('00000000-0000-4000-8000-00000000c015', j1_id, 'operacional', 'active'),
    ('00000000-0000-4000-8000-00000000c016', j1_id, 'governanca', 'pending');
END
$$;

-- Consultor B (não criador, associado à Jornada Alpha 1): igualdade administrativa na Jornada 1, SEM acesso lateral à Jornada 2 nem ao Cliente Alpha (FR-016C, FR-016D, AC15, AC23, AC35-AC37)
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000c112', true);

DO $$
DECLARE
  alpha_client_id uuid := current_setting('vsm.test_alpha_client_id')::uuid;
  j1_id uuid := current_setting('vsm.test_j1_id')::uuid;
  j2_id uuid := current_setting('vsm.test_j2_id')::uuid;
  fetched jsonb;
  updated jsonb;
  listed jsonb;
  denied boolean := false;
BEGIN
  -- Consultor B administra Jornada Alpha 1 com direitos iguais ao criador
  fetched := public.get_authorized_journey(j1_id);
  IF (fetched ->> 'id')::uuid IS DISTINCT FROM j1_id THEN
    RAISE EXCEPTION 'Associated non-creator consultant B must consult journey 1';
  END IF;

  updated := public.update_authorized_journey(j1_id, 'Jornada Alpha 1 Editada por B', 'Descrição atualizada por B', 'inactive');
  IF updated ->> 'name' IS DISTINCT FROM 'Jornada Alpha 1 Editada por B'
     OR updated ->> 'description' IS DISTINCT FROM 'Descrição atualizada por B'
     OR updated ->> 'status' IS DISTINCT FROM 'inactive' THEN
    RAISE EXCEPTION 'Associated non-creator consultant B must have equal admin update rights on journey 1';
  END IF;

  -- Consultor B vê somente Jornada Alpha 1 na listagem (NÃO Jornada Alpha 2 do mesmo cliente)
  listed := public.list_authorized_journeys(alpha_client_id);
  IF jsonb_array_length(listed) <> 1
     OR (listed -> 0 ->> 'id')::uuid IS DISTINCT FROM j1_id THEN
    RAISE EXCEPTION 'Consultant B must list only journey 1, not journey 2 of the same client';
  END IF;

  -- RLS não deve vazar Jornada Alpha 2
  IF EXISTS (SELECT 1 FROM public.journey WHERE id = j2_id) THEN
    RAISE EXCEPTION 'RLS leaked journey 2 to consultant B';
  END IF;

  -- Consulta/edição direta à Jornada Alpha 2 deve ser negada
  BEGIN
    PERFORM public.get_authorized_journey(j2_id);
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Consultant B must not read journey 2 of the same client';
  END IF;

  denied := false;
  BEGIN
    PERFORM public.update_authorized_journey(j2_id, 'Invasão Lateral', NULL, NULL);
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Consultant B must not update journey 2 of the same client';
  END IF;

  -- Associação à Jornada 1 NÃO concede direito de criar novas jornadas no Cliente Alpha
  denied := false;
  BEGIN
    PERFORM public.create_authorized_journey(alpha_client_id, 'Jornada Lateral Indevida', '');
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Journey association must not grant lateral client creation rights';
  END IF;
END
$$;
RESET ROLE;

-- Consultor C (mesmo COM permissão adicional de incluir consultores) NÃO acessa Cliente Alpha nem suas jornadas
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000c113', true);

DO $$
DECLARE
  alpha_client_id uuid := current_setting('vsm.test_alpha_client_id')::uuid;
  j1_id uuid := current_setting('vsm.test_j1_id')::uuid;
  denied boolean := false;
BEGIN
  IF EXISTS (SELECT 1 FROM public.journey WHERE id = j1_id) THEN
    RAISE EXCEPTION 'RLS leaked journey 1 to consultant C with inclusion_permission';
  END IF;

  BEGIN
    PERFORM public.list_authorized_journeys(alpha_client_id);
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Consultant C with inclusion_permission must not list journeys of unauthorized client';
  END IF;

  denied := false;
  BEGIN
    PERFORM public.create_authorized_journey(alpha_client_id, 'Jornada Indevida C', '');
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Consultant C with inclusion_permission must not create journey on unauthorized client';
  END IF;

  denied := false;
  BEGIN
    PERFORM public.get_authorized_journey(j1_id);
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Consultant C with inclusion_permission must not consult unauthorized journey';
  END IF;
END
$$;
RESET ROLE;

-- Participante Governança G: vê Jornada 1 via RLS (sua participação), NÃO vê Jornada 2, NÃO administra Jornada 1
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000c114', true);

DO $$
DECLARE
  j1_id uuid := current_setting('vsm.test_j1_id')::uuid;
  j2_id uuid := current_setting('vsm.test_j2_id')::uuid;
  denied boolean := false;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.journey WHERE id = j1_id) THEN
    RAISE EXCEPTION 'Active Governance participant must read own journey via RLS';
  END IF;

  IF EXISTS (SELECT 1 FROM public.journey WHERE id = j2_id) THEN
    RAISE EXCEPTION 'Governance participant must not see another journey of the same client';
  END IF;

  BEGIN
    PERFORM public.update_authorized_journey(j1_id, 'Tentativa Governança', NULL, NULL);
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Governance participant must not administer journey';
  END IF;
END
$$;
RESET ROLE;

-- Participante Operacional O (também cadastrado como consultor na plataforma — FR-020): vê Jornada 1 como participante, NÃO administra Jornada 1
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000c115', true);

DO $$
DECLARE
  j1_id uuid := current_setting('vsm.test_j1_id')::uuid;
  j2_id uuid := current_setting('vsm.test_j2_id')::uuid;
  denied boolean := false;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.journey WHERE id = j1_id) THEN
    RAISE EXCEPTION 'Active Operational participant must read own journey via RLS';
  END IF;

  IF EXISTS (SELECT 1 FROM public.journey WHERE id = j2_id) THEN
    RAISE EXCEPTION 'Operational participant must not see another journey of the same client';
  END IF;

  BEGIN
    PERFORM public.update_authorized_journey(j1_id, 'Tentativa Operacional', NULL, NULL);
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Platform consultant with Operational profile in journey 1 must not administer journey 1';
  END IF;
END
$$;
RESET ROLE;

-- Pendente P (status='pending'): não acessa Jornada 1 via RLS
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000c116', true);

DO $$
DECLARE
  j1_id uuid := current_setting('vsm.test_j1_id')::uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM public.journey WHERE id = j1_id) THEN
    RAISE EXCEPTION 'Pending participant must not read protected journey via RLS';
  END IF;
END
$$;
RESET ROLE;

ROLLBACK;
\echo 'Journey isolation, equal administration and RLS tests passed; all synthetic rows were rolled back.'
